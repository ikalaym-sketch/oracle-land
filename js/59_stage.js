/* ==========================================================================
 * 神諭之地 — 59_stage.js
 * 版本    : r3.893.0  (2027-01-02)　人物腳下的黃光全部拿掉；障礙物再放 16 張地圖（外傳野外、妖界、地下宮殿、竹林舊社、風口河灘、雲海石庭）
 * 舊版    : r3.892.0  (2027-01-02)　障礙物（大石、倒樹）放到 86 張地圖，怪掉的東西、要調查的東西不會被擋住；奧丁大廳、奧林匹斯神殿各 12 位士兵，站崗的擋得住人；奧丁坐上王座、宙斯坐著不再跳動；六位新居民（忒亞、卡利俄佩、蘭之助、阿濱、杜若、荷娘）；第一章赤鬼先打完才輪到其他任務；夥伴不再打空氣；看板任務的地圖分散
 * 舊版    : r3.890.0  (2027-01-02)　妖怪在空中用受擊動作並傾斜、連段最後一下把空中的妖怪往後打飛、奧丁大廳與天京新居民三位、地圖障礙物試玩（測試頁開關）
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 說明    : 劇情站位：誰出場、站哪裡、同一人只有一個
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            610　59_stage
 *            690　67_cast
 * ========================================================================== */

/* ■ 59_stage
 * 說明    : 對話登場：任何對話開始時，說話者若不在畫面上，就讓他從畫面邊走／跑到主角身旁再說話；
 *           對話結束後退場（接續對話若同一人還在說話則保留）。頭目：站在頭目出場位置；頭目倒下後的台詞站在倒下處。
 *           名稱→圖集：夥伴（PARTY.DEF）、任務 NPC（任務步驟的 u）、委託人立繪（Q.STAT）、頭目（BOSS.DEF 與其 actors）。
 * 依賴    : 05_dialog、20_npc（AMB）、26_boss、49/50_party、53_quest。
 */
G.MOD(610, '59_stage', (function () {
  'use strict';
  const SC = G.SC, A = G.ANIM, ST = G.STAGE = { on: [], miss: {} };
  const SKIP = new Set(['蒼真', '', '旁白', '？？？', '眾人', '村人們']);
  let IDX = null;
  function build() { IDX = {};
    const put = (n, v) => { if (n && !IDX[n]) IDX[n] = v; };
    for (const [n, id] of [['小雪', 'xue'], ['阿松', 'matsu'], ['權爺', 'gen'], ['小太', 'kota'], ['鐵心', 'smith']]) if (G.D.npc && G.D.npc[id]) put(n, { k: 'npc', npc: id });
    const PD = G.PARTY && G.PARTY.DEF || {}; for (const id in PD) { const D = PD[id]; if (D && D.name && D.unit) put(D.name, { k: 'pa', id, hk: D.ratio || 1, key: () => D.unit({ id }) }); }
    const S = G.QST && G.QST.STAT || {}; for (const n in S) { const [k, hk, cn, nat] = S[n]; put(n, { k: 'an', key: typeof k === 'function' ? k : () => k, hk, cn, nat }); }
    for (const q of (G.QST && G.QST.L) || []) for (const s of [q.giver, q.after2, ...(q.steps || [])]) if (s && s.u && s.name) put(s.name, { k: 'amb', u: s.u });
    const BD = G.BOSS && G.BOSS.DEF || {}; for (const id in BD) { const d = BD[id]; for (const a of d.actors || []) if (a.name && a.unit) put(a.name, { k: 'an', key: () => a.unit, hk: HK(a.name, Math.min(1.3, a.size || 1.15)), boss: id });
      if (d.name && d.unit) for (const n of String(d.name).split(/[・（(]/)) put(n.trim(), { k: 'an', key: () => d.unit, hk: HK(n.trim(), Math.min(1.3, d.size || 1.2)), boss: id }); }
    { const U = (G.NPCD && G.NPCD.UNIT) || {}; for (const u in U) if (!/^n_a_/.test(u) && U[u][0]) put(U[u][0], { k: 'amb', u }); }   /* 城鎮的住戶：說話時用他自己的圖（原本沒查，臨時補的人會變成挑夫） */
    for (const n of Object.keys(IDX)) { const m = n.match(/^(.+?)(童子|大將|長兄|王)$/); if (m && m[1].length >= 2) put(m[1], IDX[n]); } }
  /* r3.266.1：頭目非戰鬥時的體型統一（戰後、對話、委託、妖怪村同一個數值，取妖怪村居民的設定）；原本戰後 1.20、村裡 1.10、一般對話 1.00 */
  const CANON = { '鎌鼬長兄': 1.1, '鎌鼬次兄': 1.0, '鎌鼬三弟': 0.95, '河童大將': 1.1, '九尾': 1.1, '雷獸': 1.0, '須佐之男': 1.15, '長壁姬': 1.05, '酒吞童子': 1.15, '綿津見': 1.15, '鬼王': 1.1, '道摩': 1.0 }, HK = (n, v) => CANON[n] || v;
  /* r3.266.0：名稱部分相符只認稱號差（大人、童子、東村・…），不認「部下、兵、使者、副將」——原本「道摩兵／道摩的使者」會被當成道摩本人登場 */
  const SUB = /兵|軍|使|副將|部下|手下|家臣|眾|的|之|^郎$|^娘$|^爺$|^婆$/,   /* 小太郎不是小太 */ near = (a, b) => { if (a === b) return true; if (a.length < 2 || b.length < 2) return false; const [s, l] = a.length < b.length ? [a, b] : [b, a]; if (!(l.startsWith(s) || l.endsWith(s))) return false; return !SUB.test(l.startsWith(s) ? l.slice(s.length) : l.slice(0, l.length - s.length)); };
  const find = n => { if (!IDX) build(); if (IDX[n]) return IDX[n]; for (const k in IDX) if (near(k, n)) return IDX[k]; return null; };
  /* 本圖的頭目：說話者名稱對上頭目（或其 actors）就用頭目圖集站在出場點 */
  function bossHere(n) { const B = G.BOSS, id = B && B.MAP && B.MAP[SC.id], d = id && B.DEF[id]; if (!d) return null; const hit = s => s && near(s, n);
    const sg = d.stage; if (sg && (!sg.after || sg.after()) && sg.names.some(hit)) return { k: 'an', key: () => sg.unit, hk: sg.hk || 1, cn: sg.cn, nat: 1, boss: id };   /* r3.292.0：頭目打完後在本圖說話時改用指定外觀（九尾＝人形） */
    for (const a of d.actors || []) if (hit(a.name) && a.unit) return { k: 'an', key: () => a.unit, hk: HK(a.name, Math.min(1.3, a.size || 1.15)), boss: id };
    if (String(d.name || '').split(/[・（(]/).some(x => hit(x.trim())) && d.unit) return { k: 'an', key: () => d.unit, hk: HK(n, Math.min(1.3, d.size || 1.2)), boss: id }; return null; }
  ST.isBoss = n => { try { return !!bossHere(n); } catch (e) { return false; } };   /* 這個名字就是這張圖的頭目本人嗎（18 頭目復活用） */
  const nm = o => o && (o.name || o.label || o._as || '');   /* _as＝戲裡沒寫名字、其實就是住在這裡的那個人（356） */
  const same = (a, b) => G.CAST ? G.CAST.same(a, b) : a === b;   /* r3.30.0：別名視為同一人（五平＝東村・五平） */
  const onCam = o => Math.abs(o.x - camX()) < vHalf() * 0.96, inCast = o => { const m = G.SZSTORY && G.SZSTORY.cur && G.SZSTORY.cur(); return !!(m && !m.dead && m.id === SC.id && m.C && Object.values(m.C).includes(o)); };
  function visible(n, mid) { const { vw } = SC.view ? SC.view() : { vw: 900 }, H = G.H, inV = o => o && Math.abs(o.x - H.x) < vw * 0.6;
    /* 剛才附近有妖怪、先躲開的人：輪到他說話就回來（原本只有頭像在說）。要排在最前面：有名牌的人（鐵藏）下一行就當成在場、直接回去了 */
    for (const o of G.NPC) if (o && o.evOff && o.x > -999 && same(nm(o), n)) { o.evOff = 0; if (o.hold0 !== undefined) o.hold = o.hold0; }
    try { if (G.STAGEHERE && G.STAGEHERE().some(k => same(k, n))) return true; } catch (e) {}
    if (G.AMB && G.AMB.due && G.AMB.due(n)) return true;   /* 住在這裡的人，圖還在載 */
    const here = G.NPC.find(o => same(nm(o), n) && o.x > -999);
    if (here) { if (!inScene()) callIn(here, n, mid); else if (!inV(here) && !onCam(here) && here.amb && !here.shop && !inCast(here)) { if (here.march) here.march = 0; callIn(here, n, mid); } return true; }   /* 演出中：場上的人由鏡頭去照，不搬動；不在這場戲裡、又在畫面外的人，從畫面邊走過來（原本一開口就瞬間換到主角旁邊） */   /* r3.30.0：同圖已有此人 → 不另生；站得遠就叫過來（現場戲裡的照戲的位置） */
    /* r3.484.0：本圖有「場景自己畫的人物」說話點（名牌＝名字，或「名字、名字」「名字的商店」「名字・…」）→ 視為已在場，不另外生（奧丁、芙蕾雅、各外傳常駐人物） */
    try { for (const m of (G.HUB && G.HUB.marks) || []) { if (!m || m.x <= -999 || m.kind !== 'talk' || !m.label) continue; for (const t of String(m.label).split(/[、・]/)) if (t === n || same(t, n) || t.startsWith(n + '的')) return true; } } catch (e) {}
    if (G.MALLY && G.MALLY.list.some(s => s.map === SC.id && s.st !== 'dead' && !s.szHide && s.name && same(s.name, n))) return true;   /* 同行、協戰的人就在場上：說話的就是他，不再放一個 */
    const PY = G.PARTY; if (PY && PY.list && PY.list.some(m => { const D = PY.DEF && PY.DEF[m.id]; return D && same(D.name, n) && inV(m); })) return true;
    if (G.E.some(e => e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && (isHe(e, n) || (e.name && e.name.indexOf(n) >= 0)))) return true;   /* 已經在場上打了：說話的就是他，不再放一個 */
    return false; }
  /* ---------- 說話的人都到了才開口（r3.879.0） ----------
   * 這張圖上本來就有他、可是站得遠：叫到主角旁邊來，到了對話框才出現；說完走回原來的地方。
   * 原本只叫沒開店的路人；景綱、文也、權六身上有店舖功能，人在城的另一頭就開口。
   * 走得動的人都走過來：在畫面外的，從畫面邊走進來。等太久就直接站到位，不會缺人。
   * CALL：n 誰、t 站哪裡、mid 說到一半才輪到他（不讓對話停下來等）、ok 到了、back 正在走回去；n._home 原來站哪裡 */
  const CALL = ST.calls = [];
  let TQ = []; const nextF = f => { TQ.push(f); };   /* 上場的人走路：跟遊戲的格數走（原本跟畫面更新走，手機慢的時候人還沒走到就開口了） */
  const inScene = () => !!((G.QSTAGE && G.QSTAGE.Z) || G.STORY.cut || (G.HW && G.HW.sc) || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done));
  const legs = (n, on, v) => { if (!n.amb) { n.walking = !!on; return; } if (!G.AMB || !n.un) return; G.AMB.stride(n, on, v || 1, G.HERO_H * SC.depth(n.y)); n._call = on ? 1 : 0; if (on && G.DLG.active()) n.ms += 16.7; };
  const vHalf = () => (SC.view ? SC.view().vw : 900) / 2, camX = () => (SC.cam ? SC.cam.x : G.H.x);
  /* 站的位置（以主角的身高算）：先排他來的那一邊，滿了換另一邊；不和已站著的人疊在一起 */
  const hhk = () => (G.HERO_H || 60) * SC.depth(G.H.y);
  function seat(n) { const H = G.H, W = SC.def.w, k = hhk(), s0 = n.x >= H.x ? 1 : -1, hit = (x, y, a, b) => Math.abs(a - x) < k * 0.62 && Math.abs(b - y) < k * lo; let lo = 0.95;   /* 先找左右都沒人的；真的太擠才讓前後錯開 */
    const taken = (x, y) => G.NPC.some(o => o !== n && o.name && o.x > -999 && !CALL.some(c => c.n === o) && hit(x, y, o.x, o.y)) || CALL.some(c => c.n !== n && !c.back && hit(x, y, c.t[0], c.t[1])) || ST.on.some(q => q.t && hit(x, y, q.t[0], q.t[1])) || ((G.PARTY && G.PARTY.list) || []).some(m => hit(x, y, m.x, m.y));
    for (lo of [0.95, 0.36]) for (const [sd, dx] of [[s0, 1.5], [s0, 2.25], [-s0, 1.7], [s0, 3], [-s0, 2.45], [s0, 3.7], [-s0, 3.2]]) for (const dy of lo > 0.5 ? [-0.12, -0.44, 0.24] : [-0.12, -0.44, 0.24, 0.5]) {   /* 往後站優先：太前面腳會被對話框擋住 */ const x = H.x + sd * dx * k, y = H.y + dy * k; if (x < 46 || x > W - 46) continue; const q = (SC.snap && SC.snap(x, y, 'walk', k)) || null; if (q && Math.abs(q[0] - x) < k * 0.4 && Math.abs(q[1] - y) < k * 0.4 && !taken(q[0], q[1]) && !(G.OCC && G.OCC.hid(q[0], q[1]) > 0.3)) return q; }
    const x = H.x + s0 * k * 2 < 46 || H.x + s0 * k * 2 > W - 46 ? H.x - s0 * k * 2 : H.x + s0 * k * 2; return (SC.snap && SC.snap(x, H.y, 'walk', 160)) || [x, H.y]; }
  function callIn(n, name, mid) { if (n.sit || n.follow || n._qsKeep || n._cv || n.lock || n.evOff || n.hide || (n.npc === 'xue' && SC.id !== 'hub_shrine') || (!n.amb && !n.npc) || (n.amb && (!n.un || n.an))) return;
    const H = G.H, d = Math.hypot(n.x - H.x, (n.y - H.y) * 1.4), far = hhk() * 3.3, c0 = CALL.find(c => c.n === n), ear = c0 && c0.ok && !c0.back;
    if (ear && d < far + hhk() * 2) { c0.mid = mid; return; }   /* 剛剛已經叫過來、站好了 */
    if (d <= far && !(c0 && c0.back)) { if (!c0 || c0.ok) { if (n.st === 'walk' && !n.march) n.st = 'idle'; if (!n.march) { if (ear) c0.mid = mid; return; } } else return; }
    if (n.amb && G.AMB.walks && !G.AMB.walks(n)) { const q = seat(n); n.x = q[0]; n.y = q[1]; n.st = 'idle'; n.face = H.x < n.x ? -1 : 1; fadeIn(n); return; }   /* r3.885.0：沒有走路圖的人不用滑的：在旁邊淡入 */
    if (c0 && !c0.back && !c0.ok) return; ST.walk(n, d <= far && n.march && n.tx !== undefined ? [n.tx, n.ty] : seat(n), { mid }); }
  /* 走到定點（章節開場也用）；o.stay＝到了就留在那裡，不走回去 */
  ST.walk = (n, t, o) => { o = o || {}; const old = CALL.find(c => c.n === n); if (old) CALL.splice(CALL.indexOf(old), 1); if (!n._home) n._home = { x: n.x, y: n.y, hold: n.hold, face: n.face, sid: SC.id }; const h = vHalf(), cx = camX();
    let P = G.NAVF ? G.NAVF.path(n.x, n.y, t[0], t[1]) : null;
    if (!P && G.NAVF && SC.def && SC.def.mask && SC.walkable(t[0], t[1])) { const q = from(t); n.x = q[0]; n.y = q[1]; P = G.NAVF.path(q[0], q[1], t[0], t[1]); fadeIn(n); }   /* 從他那裡走不過來（隔著水、房子）：從走得到的地方淡入，再走到位子 */
    if (Math.abs(n.x - cx) > h + 30) { const sd = n.x >= cx ? 1 : -1, x = cx + sd * (h + 26); if (P) { const p = edgeIn(n, P, cx, h + 26); if (p) { n.x = p[0]; n.y = p[1]; P = P.slice(p[2]); } } else if (x > 10 && x < SC.def.w - 10 && Math.abs(x - t[0]) < Math.abs(n.x - t[0])) { n.x = x; n.y = t[1]; } }
    n.hold = true; n.march = 0; n.st = 'idle'; if (n.alpha !== undefined && n.alpha < 1 && !n.evOff) n.alpha = 1; const c = { n, t, p: P, mid: !!o.mid, stay: o.stay, cb: o.cb, k: 0, sid: SC.id }; CALL.push(c); return c; };
  /* 沿著要走的路，最後一次從畫面外走進來的那一點：[x, y, 走到第幾個轉彎點] */
  const edgeIn = (n, P, cx, w) => { let a = [n.x, n.y], r = null; P.forEach((b, i) => { const L = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let k = 0; k <= L; k++) { const x = a[0] + (b[0] - a[0]) * k / L; if (Math.abs(x - cx) >= w) r = [x, a[1] + (b[1] - a[1]) * k / L, i]; } a = b; }); return r; };
  const seatIn = c => { c.n.x = c.t[0]; c.n.y = c.t[1]; c.ok = 1; c.n.st = 'idle'; legs(c.n, 0); if (Math.abs(G.H.x - c.n.x) > 6) c.n.face = G.H.x < c.n.x ? -1 : 1; if (c.cb) c.cb(c.n); };
  const drop1 = c => { const i = CALL.indexOf(c); if (i >= 0) CALL.splice(i, 1); if (c.n) { c.n._call = 0; c.n.walking = false; } };
  function callStep() { for (const c of CALL.slice()) { const n = c.n; if (c.sid !== SC.id || !G.NPC.includes(n) || !(n.x > -999)) { drop1(c); delete n._home; continue; } if (c.ok && !c.back) continue;
      if (c.p && c.p.length > 1 && Math.hypot(c.p[0][0] - n.x, c.p[0][1] - n.y) < 0.5) c.p.shift();   /* 照轉彎點走，不穿過房子 */
      const h = n._home, g = c.p && c.p.length ? c.p[0] : c.t, dx = g[0] - n.x, dy = g[1] - n.y, d = Math.hypot(dx, dy), v = Math.min(d, G.HERO_H * SC.depth(n.y) * 0.0172 * (c.back ? 1.5 : 2));   /* 走多快＝腳步跟得上的速度（原本比主角跑步還快，腳跟不上，看起來像飛的） */
      const last = !c.p || c.p.length < 2;
      if (c.back && ((last && d < 4) || (Math.abs(n.x - camX()) > vHalf() + 60 && Math.abs(h.x - camX()) > vHalf() + 30))) {   /* 走出畫面就直接回原位；原位在畫面裡的不行，那樣會憑空出現 */ n.x = h.x; n.y = h.y; n.hold = h.hold; n.face = h.face; n.st = 'idle'; legs(n, 0); delete n._home; drop1(c); continue; }
      const left = d + (c.p ? c.p.length * 2000 : 0); if (c.best === undefined || left < c.best - 0.5) { c.best = left; c.k = 0; }
      if ((last && d < 4) || (!c.back && ++c.k > 90)) { seatIn(c); continue; }   /* 只有真的卡住（1.5 秒沒有前進）才直接到位；走得比較遠的人讓他走完，不瞬間換位置 */
      if (d < 0.01) continue;
      if (c.p || !G.goStep(n, g[0], g[1], v)) { n.x += dx / d * v; n.y += dy / d * v; } if (Math.abs(dx) > 3) n.face = Math.sign(dx); legs(n, 1, v); } }
  /* 說完：走回原來的地方（後面還有話要他說的，留著） */
  const sendBack = ws => { for (const c of CALL.slice()) { if (c.back || c.stay || (ws && ws.some(w => same(w, nm(c.n))))) continue; const h = c.n._home; if (!h || Math.hypot(h.x - c.n.x, h.y - c.n.y) < 12) { if (h) c.n.hold = h.hold; delete c.n._home; drop1(c); continue; } c.back = 1; c.ok = 0; c.t = [h.x, h.y]; c.p = G.NAVF ? G.NAVF.path(c.n.x, c.n.y, h.x, h.y) : null; } };
  const clipOf = (u, re) => { const ks = Object.keys(u.act || {}).filter(k => re.test(k)), ok = ks.filter(k => !/arm|baba|missing|shadow|tail|fx|_to_/.test(k)); return (ok.length ? ok : ks).sort((a, b) => a.length - b.length)[0]; };
  /* 目標位置：頭目→頭目出場點／倒下處；其他→主角兩側錯開 */
  function spot(n, f, i) { const H = G.H;
    if (f.boss) { const dead = G.E.find(e => e.bb && (e.name === n || (e.name || '').indexOf(n) >= 0)); if (dead) return [dead.x, dead.y];
      const c = SC.def.nodes && SC.def.nodes.center; if (G.BOSS.MAP && G.BOSS.MAP[SC.id] === f.boss && c) { const vw = SC.view ? SC.view().vw : 900, x = Math.max(H.x - vw * 0.38, Math.min(H.x + vw * 0.38, c[0] + 160)); return (SC.snap && SC.snap(x, H.y, 'walk', 160)) || [x, H.y]; } }   /* 拉進畫面內 */
    const s0 = H.x < SC.def.w / 2 ? 1 : -1, side = i % 2 ? -s0 : s0, x0 = H.x + side * (120 + Math.floor(i / 2) * 70); let x = x0 < 60 || x0 > SC.def.w - 60 ? 2 * H.x - x0 : x0; const y = H.y + (i % 2 ? 16 : -12);
    for (let k = 0; k < 4 && (G.NPC.some(o => o.name && o.x > -999 && Math.abs(o.x - x) < 44 && Math.abs(o.y - y) < 40) || ST.on.some(q => q.t && Math.abs(q.t[0] - x) < 44 && Math.abs(q.t[1] - y) < 40)); k++) x += (x >= H.x ? 1 : -1) * 64;   // r3.41.0：不和已站著的人疊在一起
    return (SC.snap && SC.snap(x, y, 'walk', 160)) || [x, y]; }
  function from(t) { const { vw } = SC.view ? SC.view() : { vw: 900 }, side = t[0] >= G.H.x ? 1 : -1, x = Math.max(30, Math.min(SC.def.w - 30, G.H.x + side * vw * 0.55));
    const p = (SC.snap && SC.snap(x, t[1], 'walk', 260)) || t; if (!G.NAVF || !(SC.def && SC.def.mask)) return p;
    /* 那一頭跟位子隔著水或房子：換近一點、換一邊，找直直走得到的地方進場；都沒有就在位子上淡入 */
    const T = SC.walkable(t[0], t[1]) ? t : SC.snap(t[0], t[1], 'walk', 60); if (!T) return p; const ok = q => { if (!q) return 0; const r = G.NAVF.path(q[0], q[1], T[0], T[1]); return r && r.length === 1; }; if (ok(p)) return p;
    for (const r of [0.4, 0.28, 0.16]) for (const d of [side, -side]) { const q = SC.snap(t[0] + d * vw * r, t[1], 'walk', 120); if (ok(q)) return q; } return t; }
  /* 一群人的名字＝每一個人 */
  const GROUP = { '鎌鼬三兄弟': ['鎌鼬長兄', '鎌鼬次兄', '鎌鼬三弟'] }, TRIO = GROUP['鎌鼬三兄弟'];
  /* 同一個人的兩種樣子：新的樣子出現，舊的在同一個位置收掉 */
  const FORM = [['莉莉安', '芙蕾雅']];
  const GHOST = { '劍士的亡魂': 0.55 };
  const RC = {};
  const GDCN = { '兀兒德': 'urd_idle', '薇兒丹蒂': 'ver_idle', '詩蔻蒂': 'sku_idle' }, GDH = { '希格倫': 1.2, '奧斯林': 1.1, '洛基': 1.05, '兀兒德': 1.08, '薇兒丹蒂': 1.04, '詩蔻蒂': 1.1, '窟之鬼王': 1.9 };   // r3.141.0
  ST.CN = GDCN;   /* 三女神共用一張圖：各自的待機動作（站位的人也要用，不然三個都畫成兀兒德） */
  const mapBoss = f => !!(f.boss && G.BOSS && G.BOSS.MAP && G.BOSS.MAP[SC.id] === f.boss);
  /* o.at＝直接站在這裡（變身）；o.mid＝對話中途才登場：從旁邊走兩步、淡入，不讓對話停下來等 */
  const fadeIn = a => { let k = 0; const g = () => { a.alpha = Math.min(1, ++k / 16); if (k < 16) requestAnimationFrame(g); }; a.alpha = 0; g(); };
  function enter(n, f, i, op) { op = op || {}; const fb = mapBoss(f), rc = RC[n], back = !fb && !op.at && rc && rc.sid === SC.id && G.t - rc.t < 900 && Math.hypot(rc.x - G.H.x, (rc.y - G.H.y) * 1.4) < hhk() * 5, t = op.at || (back ? [rc.x, rc.y] : fb ? spot(n, f, i) : seat({ x: G.H.x + (i % 2 ? -1 : 1) * (G.H.x < SC.def.w / 2 ? 1 : -1) })), sd0 = t[0] >= G.H.x ? 1 : -1, p0 = fb || back || op.at ? t : op.mid ? ((SC.snap && SC.snap(t[0] + sd0 * 70, t[1], 'walk', 60)) || t) : from(t), sid = SC.id;   /* r3.482.0：15 秒內同一張圖剛下場的人，直接站回原位（不再從畫面邊跑過來） */
    const o = { name: n, stg: 1, sid, boss: fb, t, mid: op.mid, _up: 0 };
    if (f.k === 'amb') { if (!G.AMB) return; G.AMB.add(f.u, t[0], t[1], { name: n, hold: true }).then(a => { if (!a) return; o.a = a; if (!ST.on.includes(o)) { G.AMB.remove(a); return; } a._spk = 1; const nw = a.qnew && !(a._ref > 1);   /* 本來就站在這裡的人不重新淡入 */ if (op.mid && nw && !GHOST[n]) fadeIn(a); else a.alpha = GHOST[n] || 1; a.st = 'idle'; a.face = G.H.x < a.x ? -1 : 1; }); ST.on.push(o); return; }
    if (f.k === 'npc') { const a = o.a = { npc: f.npc, name: n, x: p0[0], y: p0[1], face: 1, walking: true, stg: 1, _spk: 1 }; G.NPC.push(a); ST.on.push(o); let k = 0;
      const go = () => { if (!ST.on.includes(o) || SC.id !== sid) return; const dx = t[0] - a.x, dy = t[1] - a.y, d = Math.hypot(dx, dy); if (d < 6 || ++k > 220) { a.walking = false; return; } const s = Math.min(d, 4.2); if (k > 90) { a.x = t[0]; a.y = t[1]; } else if (!G.goStep(a, t[0], t[1], s)) { a.x += dx / d * s; a.y += dy / d * s; } a.face = Math.sign(dx) || a.face; nextF(go); }; go(); return; }
    const key = f.key && f.key(); if (!key) { ST.miss[n] = 1; return; }
    const a = o.a = { anim: key, hk: f.boss && !fb ? 1 : f.hk || 1, nat: f.nat || 1, name: n, x: p0[0], y: p0[1], face: -1, _spk: 1 }; if (op.mid) fadeIn(a); G.NPC.push(a); ST.on.push(o);
    Promise.resolve(A.load(key)).then(u => { if (!u || !u.act) return; a.u = u; if (f.k === 'pa' && G.PARTY && G.PARTY.DEF[f.id]) { const D = G.PARTY.DEF[f.id]; a.hk = D.ratio * (u.refH || 130) / (D.refH({ id: f.id }) || 130); }
      const idle = (f.cn && u.act[f.cn]) || u.act.idle || u.act[clipOf(u, /idle|stand|wait/)] || u.act[Object.keys(u.act)[0]], mv = u.act.run || u.act.walk || u.act[clipOf(u, /run|walk|step/)] || idle;   // r3.56.0：夥伴登場用和戰鬥相同的身高基準（原本用圖集 refH → 變大）
      /* r3.482.0：外傳頭目圖集（b_gd_*）對話登場：三女神各用自己的待機（原本都拿到兀兒德）；身高照實際人形高度對齊主角（原本有的大到頭被切掉、有的偏小） */
      let idl = idle; if (/^b_(gd|ts)_/.test(key)) { const cn = GDCN[n] && u.act[GDCN[n]]; if (cn) idl = cn; let h = 0; for (const q of idl.f) h = Math.max(h, q[3] * (q[8] || 1)); if (h > 0) a.hk = (GDH[n] || 1.05) * (u.refH || 130) / h; }
      if (fb) { a.clip = idl; return; } if (mv === idle || idl !== idle) { a.x = t[0]; a.y = t[1]; a.clip = idl; if (!op.mid) fadeIn(a); return; }   /* r3.885.0：沒有走路圖：直接在位子上淡入，不滑過來 */ a.clip = idl === idle ? mv : idl; let k = 0; const air = op.mid && u.act.fall && curL && /^（[^）]*(落在|落下|降落|飛下|從天)/.test(curL.text || ''); if (air) { a.x = t[0]; a.y = t[1] - 230; a.clip = u.act.fall; let v = 2; const fl = () => { if (!ST.on.includes(o) || SC.id !== sid) return; v = Math.min(15, v + 0.9); a.y = Math.min(t[1], a.y + v); if (a.y >= t[1]) { a.clip = idl; if (G.KF && G.KF.puff) G.KF.puff(a.x, a.y, 1.6); return; } nextF(fl); }; return fl(); }   /* r3.885.0：台詞說「落在…」的人真的從上面落下來 */
      const go = () => { if (!ST.on.includes(o) || SC.id !== sid) return; const dx = t[0] - a.x, dy = t[1] - a.y, d = Math.hypot(dx, dy);
        if (d < 6 || ++k > 240) { if (d > 30) fadeIn(a); a.x = t[0]; a.y = t[1]; a.clip = idl; return; }   /* 走得到就讓他走完；真的過不去才在位子上淡入 */ const s = Math.min(d, 5); if (!G.goStep(a, t[0], t[1], s)) { a.x += dx / d * s; a.y += dy / d * s; } nextF(go); }; go(); }, () => 0); }
  /* r3.843.0：任務現場（356 S.star）用：把有專屬圖的角色（酒吞、茨木、道摩…）站在指定位置；身高算法和上面登場相同 */
  G.STAGEPUT = function (n, x, y, p) { const f = (G.CAST && G.CAST.unit(n)) || find(n), key = f && f.k !== 'amb' && f.k !== 'npc' && f.key && f.key(); if (!key) return null; const a = Object.assign({ anim: key, hk: f.hk || 1, nat: f.nat || 1, name: n, x, y, face: -1 }, p || {}); G.NPC.push(a);
    Promise.resolve(A.load(key)).then(u => { if (!u || !u.act) return; a.u = u; if (f.k === 'pa' && G.PARTY && G.PARTY.DEF[f.id]) { const D = G.PARTY.DEF[f.id]; a.hk = D.ratio * (u.refH || 130) / (D.refH({ id: f.id }) || 130); }
      const c9 = f.cn || GDCN[n], p9 = c9 && c9.replace(/idle$/, '');   /* 三女神共用一張圖：各用自己的待機、走路（原本站在任務現場時三個都是兀兒德的樣子） */
      a._idle = (c9 && u.act[c9]) || u.act.idle || u.act[clipOf(u, /idle|stand|wait/)] || u.act[Object.keys(u.act)[0]]; a._walk = (p9 && u.act[p9 + 'walk']) || (p9 && a._idle) || u.act.walk || u.act.run || u.act[clipOf(u, /walk|run|step/)] || a._idle; a.clip = a._idle; }, () => 0); return a; };
  function leave(o) { ST.on = ST.on.filter(x => x !== o); if (!o.a) return; if (o.a.x > -999) RC[o.name] = { x: o.a.x, y: o.a.y, t: G.t, sid: o.sid }; if (o.a.anim || o.a.npc) G.NPC = G.NPC.filter(x => x !== o.a); else if (G.AMB) { if (!o.a.qnew || o.a._ref > 1) o.a._spk = 0; G.AMB.remove(o.a); } }   /* 借用的路人不會被移除（67_cast） */
  function speakers(list) { const s = []; for (const L of list || []) { if (L && L.choice) for (const c of L.choice) s.push(...speakers(c.then)); else if (L && L.who && !SKIP.has(L.who) && !s.includes(L.who)) s.push(L.who); } return s; }
  /* 誰一開始就在場：第一段旁白（或選項）以前說過話的人；台詞一開頭寫著「（走進來）」這類動作的，輪到他說話才登場。
   * 其他人說到他才走出來（原本第一句就把整段會說話的人全放上來，還沒登場的人先站在那裡） */
  const COME = /^（[^）]*(走進|走來|走過來|走出|跑|衝|趕來|落在|落下|跳|飛|推開|探出|出現|現身|爬|進來|過來|回來|冒出|浮|降)/;
  function opening(list) { const out = []; let said = 0; for (const L of list || []) { if (!L) continue; if (L.choice) break; if (!L.text) continue; if (!L.who) { if (said) break; continue; } said = 1; if (SKIP.has(L.who) || out.includes(L.who)) continue; if (COME.test(L.text)) { if (out.length || ST.on.length) continue; } out.push(L.who); } return out; }
  const comes = (list, n) => { for (const L of list || []) { if (!L || !L.text) continue; if (L.who === n || (L.who && same(L.who, n))) return COME.test(L.text); if (!L.who && L.text.includes(n) && /走|跑|衝|趕|來|進|出現|現身|落/.test(L.text)) return true; } return false; };
  const joined = f => f.k === 'pa' && ((G.PARTY && G.PARTY.list) || []).some(m => m.id === f.id);   /* 在隊伍裡的本人就在旁邊；沒帶出來的夥伴要說話就走過來，說完離開（r3.879.0；原本只有半身像在說） */
  /* 外傳的隊伍台詞：沒帶夥伴時原本固定由白丸說；破關後白丸也離隊回神社，變成人不在、只有半身像在說。
   * 白丸在隊伍裡或人在神社 → 照樣由他說；都不在 → 誰都能說的句子換一直跟在旁邊的小雪說（暴雨結局她不在 → 蒼真），只有白丸會說的句子不出現（各外傳檔自己判斷） */
  G.SOLOWHO = () => { const f = G.SAVE.data.flags || {}; return f.ending === 'storm' && !f.endBreak ? '蒼真' : '小雪'; };
  G.DOGHERE = () => { const P = G.PARTY; return SC.id === 'hub_shrine' || !!P && ((P.list || []).some(m => m.id === 'shiro') || ((P.slots && P.slots()) || []).includes('shiro')); };
  const drop = a => { G.NPC = G.NPC.filter(x => x !== a); if (G.AMB) G.AMB.list = G.AMB.list.filter(x => x !== a); };
  function ensure(n, mid) { if (GROUP[n]) return GROUP[n].forEach(k => ensure(k, mid)); if (SKIP.has(n)) return;
    { const o = ST.on.find(o => same(o.name, n)); if (o) { if (!o.a || o.boss || inScene() || !(o.a.x > -900) || Math.hypot(o.a.x - G.H.x, (o.a.y - G.H.y) * 1.4) < hhk() * 5) return; leave(o); delete RC[o.name]; } }   /* 上一段話留下來的人，主角已經走遠了：重新走過來（原本留在老地方說話） */
   
    const pr = FORM.find(p => p.includes(n)), old = pr && pr.find(k => k !== n), oo = old && ST.on.find(o => o.name === old && o.a), on = oo ? oo.a : old && G.NPC.find(o => o.name === old && o.x > -999);
    if (visible(n, mid)) { if (oo) leave(oo); return; }
    const f = bossHere(n) || (G.CAST && G.CAST.unit(n)) || find(n); if (!f) { ST.miss[n] = 1; return; } if (joined(f)) return;
    enter(n, f, ST.on.length, { mid, at: on ? [on.x, on.y] : null }); if (oo) ST.on = ST.on.filter(x => x !== oo); if (on) drop(on); }
  /* 先把等一下才登場的人的圖載好 */
  const preload = ws => { for (const n of ws.flatMap(n => GROUP[n] || [n])) try { const f = (G.CAST && G.CAST.unit(n)) || find(n); if (!f) continue; if (f.k === 'amb') A.load(f.u).catch(() => {}); else if (f.key) { const k = f.key(); if (k) A.load(k).catch(() => {}); } } catch (x) {} };
  let curL = null;
  const st0 = G.DLG.start; G.DLG.start = function (list, done) { curL = null;
    try { const ws = speakers(list).flatMap(n => GROUP[n] || [n]); if (ws.filter(n => TRIO.includes(n)).length > 1) ST.trio = 1; else ST.trio = 0;
      for (const o of ST.on.slice()) if (!(ws.some(w => same(w, o.name)) || (ST.trio && TRIO.includes(o.name))) || o.sid !== SC.id) leave(o); sendBack(ws); preload(ws); { const op = opening(list); for (const n of op) ensure(n, 0); if (!inScene()) for (const n of ws) if (!op.includes(n) && !comes(list, n) && G.NPC.some(o => same(nm(o), n) && o.x > -999)) ensure(n, 0); }   /* 這張圖上本來就有的人，後面會說到話：一起先叫過來；台詞寫明他後來才走進來的，照台詞 */ if (ST.trio && opening(list).some(n => TRIO.includes(n))) TRIO.forEach(n => ensure(n, 0)); }
    catch (e) { console.warn('stage', e); }
    return st0.call(this, list, function () { const r = done && done.apply(this, arguments); G.STORY.later(150, () => { if (!G.DLG.list && !G.DLG.active()) for (const o of ST.on.slice()) if (!o.boss) leave(o); if (!G.DLG.list && !G.DLG.active()) sendBack(); });   /* r3.482.0：一段對話完 2.5 秒內接下一段 → 人留著（原本 0.4 秒就退場、下一段又跑進來） */ return r; }); };
  /* 換到新的一句：輪到誰說話，誰就登場；旁白的下一句是還沒上場的人，旁白時就先走出來 */
  const GO = /^[^，。沒]{0,16}(散去|消失|不見了|離去|離開了|走遠了?|飛走|退去|散了)/; let bye = [];   /* 旁白說他走了 → 念完這一句就退場 */
  /* 聽的人看向說話的人：隊伍裡的夥伴、這段話上場站著的人；主角在演出、過場時不動 */
  const turn = () => { const sp = SC.speaker && SC.speaker(); if (!sp || !(sp.x > -900)) return; const f = o => { if (o !== sp && Math.abs(sp.x - o.x) > 16 && Math.abs(sp.x - o.x) < 700) o.face = sp.x < o.x ? -1 : 1; }; for (const m of (G.PARTY && G.PARTY.list) || []) if (m.st !== 'down' && m.x > -900) f(m); for (const o of ST.on) if (o.a && !o.boss && o.a.x > -900 && o.a.st !== 'walk' && !o.a.lock) f(o.a); if (!G.STORY.cut && !(G.QSTAGE && G.QSTAGE.Z) && !G.H.act) f(G.H); };
  function onLine() { const D = G.DLG, L = D.list && D.list[D.i]; if (!L || L === curL) return; curL = L; if (L.who && /^？+$/.test(L.who) && COME.test(L.text || '')) { const N = D.list[D.i + 1]; if (N && N.who && !/^？/.test(N.who)) { ensure(N.who, 1); return; } }   /* r3.885.0：還不知道名字的人登場（例：颯落在鳥居上）：人在這一句就出現 */ if (L.who) turn(); for (const o of bye) if (ST.on.includes(o)) leave(o); bye = []; if (L.text && !L.who) for (const o of ST.on) { const i = L.text.indexOf(o.name); if (i >= 0 && GO.test(L.text.slice(i + o.name.length).replace(/^[^，]{0,4}化成[^，]*，/, ''))) bye.push(o); } let w = L.text && L.who; if (L.text && !L.who) for (let i = D.i + 1; i < D.list.length; i++) { const q = D.list[i]; if (!q || q.choice) break; if (q.text && q.who) { if (L.text.includes(q.who) || i === D.i + 1) w = q.who; break; } if (q.text) break; }
    if (!w) return; ensure(w, 1); if (L.who) { const c = CALL.find(c => !c.ok && !c.back && same(nm(c.n), w)); if (c) { c.now = 1; wait = Math.max(wait, 110); } }   /* 輪到他說、人還在走過來：等他走到再出對話框 */ if (ST.trio && TRIO.includes(w)) TRIO.forEach(n => ensure(n, 1)); }
  /* 交接：說話的和打鬥的（或入隊後跟著走的）是同一個人 → 打鬥的一出來，說話的就在同一刻、同一個位置收掉；只說話的人，開打時退場 */
  const isHe = (e, n) => { if ([e.name, e.elite].some(k => k && same(k, n))) return true; const k9 = n9(n); if (k9 && (k9 === 'e_' + e.type || (k9 === e.unit && e.enc && e.enc.units.length === 1))) return true;   /* 名字不同、圖是同一個人（牛若丸＝源義經） */ const B = G.BOSS && G.BOSS.enc; return !!(B && B.units && B.units.includes(e) && String(B.name || (G.BOSS.DEF[B.id] || {}).name || '').split(/[・（(]/).some(x => same(x.trim(), n))); }, n9 = n => { const f = (G.CAST && G.CAST.unit(n)) || find(n); return (f && f.key && f.key()) || ''; };
  function hand() { const P = (G.PARTY && G.PARTY.list) || [];
    /* 入隊：跟隨的出現時，直接從說話的那個位置接著走 */
    for (const m of P) { const D = G.PARTY.DEF[m.id]; if (!D || !m.r || m._hd === SC.id) continue; const o = ST.on.find(o => o.a && same(o.name, D.name)), a = o ? o.a : m._jn && G.t - m._jn < 240 && G.NPC.find(n => n.name && n.x > -900 && !n.fer && same(n.name, D.name)); if (!a) continue; m._hd = SC.id; m.x = a.x; m.y = a.y; if (a.face) m.face = a.face; if (o) leave(o); else drop(a); }
    if (!ST.on.length || G.DLG.active()) return; const B = G.BOSS && G.BOSS.enc, U = (B && !B.done && B.units) || [], L = [...new Set(G.E.concat(U))].filter(e => e && !e.ally && !e.train && e.st !== 'dead' && e.hp > 0);
    for (const o of ST.on.slice()) { const a = o.a, e = a && a.x > -900 && L.find(e => isHe(e, o.name)); if (!e) continue; const big = (e.ratio || 1) > 1.6 || (B && U.includes(e) && ((G.BOSS.DEF[B.id] || {}).size || 1) > 1.6);
      if (!big && !e._hd) { e._hd = 1; const q = (SC.snap && SC.snap(a.x, a.y, 'walk', 120)) || [a.x, a.y]; e.x = q[0]; e.y = q[1]; e.face = G.H.x < e.x ? -1 : 1; } if (e.delay > 0) e.delay = 0; if (e.alpha !== undefined) e.alpha = 1; e.cd = Math.max(e.cd || 0, 60); leave(o); }
    if (L.some(e => (e.qid || e.boss || e.bb || e._qstg || e.hwq || e.elite) && !(e.delay > 0))) for (const o of ST.on.slice()) if (!o.boss) leave(o); }
  /* 每格（對話中也跑，09_main）；沒人管的說話者（別的系統把名單收起來又放回去）一律收掉 */
  let ot = 0; ST.tick = () => { try { if (TQ.length) { const q = TQ; TQ = []; for (const f of q) f(); } if (CALL.length) callStep(); if (G.DLG.active()) { onLine(); for (const n of (G.AMB && G.AMB.list) || []) if (n.alpha < 1 && n._fa === n.alpha) n.alpha = n._fa = Math.min(1, n.alpha + 0.08); for (const n of ((G.AMB && G.AMB.list) || []).slice()) if (n.march && n.st === 'walk' && !n._call && n.x > -900) G.AMB.goOn(n); }   /* 對話中才登場的人：淡入照樣走完（路人的淡入在對話中會停住，人是透明的）；別人另外設過透明度的（亡魂）不動 */ hand(); if (++ot % 15 === 0) for (const n of G.NPC.slice()) if (n && n._spk && !ST.on.some(o => o.a === n)) { if (n.amb && !n.qnew) n._spk = 0; else drop(n); } } catch (x) { console.warn('stage tick', x); } };
  ST.clear = () => { for (const o of ST.on.slice()) leave(o); };
  /* 夥伴就在隊伍裡：標記要他站在哪裡說話，就由他本人走過去等，不另外放一個 */
  ST.lead = (name, x, y, live) => { const P = ((G.PARTY && G.PARTY.list) || []).find(m => { const D = G.PARTY.DEF[m.id]; return D && same(D.name, name) && m.st !== 'down'; }); if (!P) return null;
    const f = P.led = () => { if (!live() || SC.id !== sid) { if (P.led === f) P.led = null; return false; } if (Math.hypot(G.H.x - x, (G.H.y - y) * 1.4) > 460) return false; const dx = x - P.x, dy = y - P.y, d = Math.hypot(dx, dy); if (d < 4) { if (Math.abs(G.H.x - P.x) > 6) P.face = G.H.x < P.x ? -1 : 1; return 0; } const v = Math.min(d, 2.6 * SC.depth(P.y)); if (!G.goStep(P, x, y, v)) { P.x += dx / d * v; P.y += dy / d * v; } if (Math.abs(dx) > 4) P.face = Math.sign(dx); return 1; }, sid = SC.id; return P; };
  const en0 = SC.enter; SC.enter = function () { for (const c of CALL.slice()) { drop1(c); delete c.n._home; } for (const o of ST.on.slice()) leave(o); return en0.apply(this, arguments); };
  /* r3.27.0：頭目說完話留在原地，等真正的頭目出現才退場（避免「出現兩次」） */
  const ls0 = G.NPCLIFE.step; let tk = 0; G.NPCLIFE.step = function () { ls0(); if (++tk % 15 || !ST.on.length) return; const up = (G.BOSS && G.BOSS.enc) || G.E.some(e => e.boss && e.st !== 'dead' && e.hp > 0);
    const beat = !!G.SAVE.data.flags['boss_' + SC.id];   // r3.141.0：本圖頭目已打倒 → 說完話就退場
    for (const o of ST.on.slice()) if (o.boss && (o.sid !== SC.id || (beat && !G.DLG.active()) || (up && !G.DLG.active() && ++o._up > 8))) leave(o); };   /* 正常由 hand() 交接；頭目開打 2 秒後還對不上名字的也收掉 */
  /* r3.141.0：說話的人到位才出對話框：登場者還在載入／走位 → 對話框不畫、點擊無效、字不跑（最多 2 秒） */
  let wait = 0, more = 0, last = new Map();
  const late = c => !c.ok && !c.back && (!c.mid || c.now);
  /* 圖載好、畫得出來才算到（網路慢時人到了、圖還沒來，畫面上是空的） */
  const imgOk = n => { try { const R = G.GLR, u = n && (n.un || (n.u && n.u.act ? n.u : null)); if (!R || !R.on || !R.rdy || !u || !u.imgs) return true; const c = u.act[n.act] || (n.clip && n.clip.f ? n.clip : null) || u.act.idle, f = c && c.f && c.f[0], im = u.imgs[(f && f[7]) || 0]; return !im || R.rdy(im); } catch (x) { return true; } };
  const ready = () => { if (CALL.some(late) || CALL.some(c => !c.back && (!c.mid || c.now) && !imgOk(c.n)) || ST.on.some(o => !o.mid && o.a && !imgOk(o.a))) return false; for (const o of ST.on) { if (o.mid) continue; const a = o.a; if (!a) return false; if (a.npc) { if (a.walking) return false; continue; } if (a.amb) continue;
      if (!a.u) return false; const p = last.get(a), mv = !p || Math.abs(p[0] - a.x) > 0.5 || Math.abs(p[1] - a.y) > 0.5; last.set(a, [a.x, a.y]); if (mv) return false; } return true; };
  const D = G.DLG, ds0 = D.start; D.start = function () { const r = ds0.apply(this, arguments); last = new Map(); wait = CALL.some(late) ? 200 : ST.on.length ? 120 : 0; return r; };
  const dst0 = D.step, dt0 = D.tap, dd0 = D.draw;
  D.step = function () { if (wait === 1 && !ready() && more < 3 && ST.on.some(o => !o.mid && !o.boss && o.a && !o.a.amb && o.t && o.a.x > -900 && Math.hypot(o.a.x - o.t[0], o.a.y - o.t[1]) > 30)) { more++; wait = 60; }   /* 還在走過來：再等一下（最多三次） */
    if (wait && (--wait <= 0 || ready())) { wait = 0; more = 0; for (const c of CALL) if (late(c)) { if (Math.abs(c.n.x - camX()) < vHalf() + 20 && Math.hypot(c.t[0] - c.n.x, c.t[1] - c.n.y) > 20) { c.mid = true; c.now = 0; } else seatIn(c); }   /* 看得到、還在走的人：對話先開始，他繼續走到位子 */ for (const o of ST.on) if (!o.mid && !o.boss && o.a && !o.a.amb && o.t && o.a.x > -900) { if (Math.hypot(o.a.x - o.t[0], o.a.y - o.t[1]) > 30) { if (Math.abs(o.a.x - camX()) < vHalf() + 20) { o.mid = true; continue; } fadeIn(o.a); } o.a.x = o.t[0]; o.a.y = o.t[1]; } } if (wait) return; return dst0.apply(this, arguments); };
  D.tap = function () { if (wait) return; return dt0.apply(this, arguments); };
  D.draw = function () { if (wait) return; return dd0.apply(this, arguments); };
  ST.waiting = () => wait > 0;   /* 人還沒到齊，對話框還沒出現 */
  ST.GROUP = GROUP; ST.build = build; ST.find = n => (G.CAST && G.CAST.unit(n)) || find(n);
}));

/* ■ 67_cast
 * 說明    : 一人一實體＋委託選單。
 *           ・別名：名字一邊是另一邊的結尾／開頭（兩字以上），或「・」後半相同 → 視為同一人（五平＝東村・五平、景綱＝綾小路景綱、茨木＝茨木童子）。
 *           ・任務／劇情要加一個人到地圖時（G.AMB.add），同圖已有同名的人 → 直接借用他（不另生）；同時加兩次也只生一個。
 *             借用的路人不會被任務收掉；任務結束後恢復平常走動。
 *           ・地圖上若仍出現兩個同名的人（路人比任務晚生成）→ 每 20 幀檢查一次，合併成一個，任務標記改指向留下的那位。
 *           ・同一人身上有兩件以上委託，或他本身是店家 → 點他先出選單：各件委託（主線／支線）、商店、閒聊、離開。只有一件委託就直接進委託對話。
 * 依賴    : 20_npc（G.AMB、G.NPCD）、53_quest（Q.marks）、59_stage（ST.on）、21_shop（G.SHOP）。
 */
G.MOD(690, '67_cast', (function () {
  'use strict';
  const AM = G.AMB, Q = G.QST, SC = G.SC, D = G.NPCD; if (!AM || !Q) return;
  const core = n => String(n || '').split('・').pop();
  function same(a, b) { if (!a || !b) return false; if (a === b) return true; const x = core(a), y = core(b); if (x === y) return true;
    const [s, l] = x.length <= y.length ? [x, y] : [y, x]; return s.length >= 2 && (l.endsWith(s) || l.startsWith(s)); }
  const human = n => n && !n.an && n.x > -999;
  /* r3.307.4：同一個人＝人物編號相同；沒有編號的才比名字 */
  const pidOf = o => o && (G.ID ? G.ID.one(o.pid || G.ID.NM[o.name]) : o.pid || null);
  const samePer = (n, name, pid) => { const a = pidOf(n), b = G.ID ? G.ID.one(pid || G.ID.NM[name]) : pid || null; return a && b ? a === b : same(n.name, name); };
  const findHere = (name, pid) => AM.list.find(n => human(n) && samePer(n, name, pid));
  /* ---------- 1. 加人時借用同名者 ---------- */
  const add0 = AM.add.bind(AM), rm0 = AM.remove.bind(AM), pend = {};
  /* 每個人記住有幾方在用（_ref）：放的那一方一份，之後借他來用的各一份。收人＝只還自己那一份，最後一方放手才真的離開。
   * （原本凡是有名字的都當成任務臨時叫來的，任務借用住戶，一結束就把住戶整個刪掉：阿松、權爺、五平……做完任務就不見） */
  let dirty = 0;   /* 剛有人進場：下一格就檢查有沒有同一個人站兩個（原本 20 格才看一次、對話中不看） */
  const made = n => { if (n) { n.qnew = 1; n._ref = 1; dirty = 1; } return n; };
  const story = (name, pid) => G.NPC.find(o => o.npc && !o.stg && o.x > -999 && samePer(o, name, pid));   // r3.141.0：劇情專用人物（小雪、阿松、權爺、小太、鐵心）
  /* 現場戲的人（_qsKeep）一定自己站到戲裡的位置，不借用別處的同一人（平八在城西閒聊，工人那場就找不到他）；別處那位由 onePer 先藏起來，戲收掉再放回 */
  AM.add = function (u, x, y, o) { const name = o && o.name; if (!name || (o && (o._qsKeep || o.many))) return add0(u, x, y, o).then(made);   /* many＝同名的士兵，本來就不只一個 */
    /* 跟在身邊的人：圖還在載的時候先記名，這段時間劇情要叫同一個人，等他到了直接用他（原本以為他不在，又放一個，整段對話站兩個莉莉安） */
    if (o.follow) { const k = SC.id + '|' + core(name), w = pend[k] || Promise.resolve(), p = add0(u, x, y, o).then(made); pend[k] = Promise.all([w, p]).catch(() => 0); return p; }
    const pid = o.pid || (G.ID && G.ID.NM[name]) || null;
    if (o && o.onTalk && story(name, pid)) return Promise.resolve(null);   /* 同圖已有這位劇情人物 → 不另生（任務記號由 sync 移到他身上） */
    const k = SC.id + '|' + core(name), prev = pend[k] || Promise.resolve();
    const p = prev.then(() => { const ex = findHere(name, pid); if (ex) { attach(ex, o); if (pid && !ex.pid) ex.pid = pid; return ex; } return add0(u, x, y, o).then(made).then(n => { if (n) { if (pid) n.pid = pid; if (o.onTalk) n.onTalk = () => (o.own && !marksOf(n).length ? o.onTalk(n) : talk(n)); } return n; }); });   /* r3.844.0：own＝這個人有自己的話要說（不說路人閒聊） */
    pend[k] = p.catch(() => 0); return p; };
  function attach(n, o) { if (n.qnew) { if (!(n.borrowed > 0)) { n._ot0 = n.onTalk; n._hd0 = n.hold; n._pc0 = n.pace; } n._ref = (n._ref || 1) + 1; } n.hold = true; if (o.hold && !o.pace) n._stay = 1;   /* r3.885.0：劇情叫他站好的，用完才放他走 */ if (o.pace && !n.pace) { n.pace = 1; n.px = n.x; n.py = n.y; }   /* r3.151.3：借用的路人也在原地附近小走動 */ if (n.st === 'walk' && !o.onArrive) n.st = 'idle'; if (o.onTalk) n.onTalk = () => talk(n); if (o.onArrive) n.onArrive = o.onArrive; n.borrowed = (n.borrowed || 0) + 1; }
  AM.gone = n => rm0(n);   /* 真的離開這張圖（撤離）：住在這裡的人也收掉；下次進圖才會再回來 */
  AM.remove = function (n) { while (n && n._to) n = n._to; if (!n || n.keep) return; if (!n.qnew && n.amb) { n.borrowed = Math.max(0, (n.borrowed || 1) - 1); if (!n.borrowed) n._stay = 0; return; }
    if (n._ref > 1) { n._ref--; n.borrowed = Math.max(0, (n.borrowed || 1) - 1); if (!n.borrowed) { n._stay = 0; n.onTalk = n._ot0 || null; n.hold = !!n._hd0; n.pace = n._pc0; } return; }
    return rm0(n); };   // 借來的路人不收掉
  /* ---------- 2. 委託選單 ---------- */
  const marksOf = n => { const out = []; for (const m of Q.marks) { if (!m.q || !(m.x > -999) || !m.run) continue; if (m.n === n || ((m.pid && pidOf(n) ? m.pid === pidOf(n) : same(m.label, n.name)) && Math.hypot(m.x - n.x, m.y - n.y) < 140)) if (!out.some(o => o.q === m.q)) out.push(m); } return out; };
  function chat(n) { const t = G.AMB && G.AMB.roleLine ? G.AMB.roleLine(n) : null;   /* r3.793.0：跟路人共用同一套進度與輪播 */
    if (!t) return [{ ...G.ID.sp(n), text: '……（點點頭）' }];
    return G.AMB.cut(n, t); }
  function talk(n) { const ms = marksOf(n), later = f => [{ do: () => G.STORY.later(2, f) }];
    if (n.kzActs && ms.length && G.SHOPTALK) { G.SHOPTALK(n, { acts: n.kzActs, extra: ms.map(m => ({ label: (m.main || m.q.main ? '【主線】' : '【支線】') + m.q.title + (m.qmark === '!' ? '（委託）' : ''), then: later(() => { G.UI.near = null; m.run(); }) })) }); return; }   /* r3.797.0：孫六（軍備）有任務時一起列 */
    if (ms.length === 1 && !n.shop) { G.UI.near = null; ms[0].run(); return; }
    if (!ms.length && !n.shop) { G.DLG.start(chat(n)); return; }
    const C = ms.map(m => ({ label: (m.main || m.q.main ? '【主線】' : '【支線】') + m.q.title + (m.qmark === '!' ? '（委託）' : ''), then: later(() => { G.UI.near = null; m.run(); }) }));
    if (n.shop && G.SHOP && G.SHOPTALK) { G.SHOPTALK(n, { extra: C }); return; }   // r3.166.0：店家先聊天，委託跟店的功能一起放在選項
    if (n.shop && G.SHOP) { const ty = G.SHOP.type(n.shop); C.push({ label: ty === 'warp' ? '出陣・合戰' : '看看商品', then: later(() => ty === 'warp' && G.WARP ? G.WARP.open(n) : G.SHOP.open(n.shop, n)) }); }
    C.push({ label: '閒聊', then: later(() => G.DLG.start(chat(n))) }, { label: '離開', then: [] });
    const g = (D && D.GREET[n.role]) || ['有什麼事？']; G.DLG.start([{ ...G.ID.sp(n), text: g[Math.floor(Math.random() * g.length)] }, { choice: C }]); }
  /* ---------- 3. 每 20 幀：合併同名、歸還借用 ---------- */
  /* 兩位合成一位：指著 dup 的東西（任務記號、章節開場／回報的名牌、劇情站位、正要走過去的路）一次全部改指 keep。
   * 原本只換任務記號（Q.marks），章節開場的名牌（HUB.marks）還指著收掉的那位 → 名牌留在原地，人照樣走動 */
  const allM = () => [...new Set(Q.marks.concat((G.HUB && G.HUB.marks) || []))], calls = () => (G.STAGE && G.STAGE.calls) || [];
  const bound = n => allM().some(m => m.n === n) || calls().some(c => c.n === n && !c.back);
  function swap(dup, keep) { for (const m of allM()) { if (m.n === dup) m.n = keep; if (m._an === dup) m._an = keep; if (m.st === dup) { m.st = keep; m.x = keep.x; m.y = keep.y; } }
    if (G.STAGE) for (const s of G.STAGE.on) if (s.a === dup) s.a = keep;
    const c = calls().find(q => q.n === dup); if (c) { if (keep._qsKeep || calls().some(q => q.n === keep)) calls().splice(calls().indexOf(c), 1); else { if (!keep._home) keep._home = { x: keep.x, y: keep.y, hold: keep.hold, face: keep.face, sid: SC.id }; c.n = keep; c.p = G.NAVF ? G.NAVF.path(keep.x, keep.y, c.t[0], c.t[1]) : null; }   /* 換人接著走：從他站的地方重新找路（原本照別人的路線走，會穿過房子）；戲裡排好位置的人不叫 */ dup._call = 0; }
    if (bound(keep)) { keep.hold = true; if (keep.st === 'walk') keep.st = 'idle'; } }
  function sync() { if (!SC.id || SC.trans) return;
    for (const m of Q.marks) { if (m.n || m.st || !m.q || !(m.x > -999) || !m.run) continue; const s = story(m.label, m.pid); if (s && Math.hypot(m.x - s.x, m.y - s.y) > 8) { m.x = s.x; m.y = s.y; } }   // r3.141.0：記號移到劇情人物身上
    if (new Set(G.NPC).size !== G.NPC.length) G.NPC = [...new Set(G.NPC)];   // 同一物件放兩次
    const H = G.NPC.filter(o => o.amb && human(o) && !o.noMerge), seen = [];   /* r3.127.2：noMerge＝事件裡的同名群眾（救援士兵）不合併 */
    for (const n of H) { const k = seen.find(o => samePer(o, n.name, pidOf(n))); if (!k) { seen.push(n); continue; }
      const keep = k.qnew && !n.qnew ? n : k, dup = keep === k ? n : k; swap(dup, keep); if (dup.qnew && !keep.qnew && !dup.pace) { keep.x = dup.x; keep.y = dup.y; }   // 留下原本的路人；要他站定點的才搬過去（r3.885.0：會走動的委託人不搬，原本畫面上看得到他突然換位置）
      if (dup.onTalk) { keep.onTalk = () => talk(keep); keep.hold = true; } if (dup.pace && !keep.pace) { keep.pace = 1; keep.px = keep.x; keep.py = keep.y; }   /* r3.151.3：合併後保留原地小走動 */ if (dup.onArrive && !keep.onArrive) keep.onArrive = dup.onArrive;
      if (keep.qnew) keep._ref = (keep._ref || 1) + (dup._ref || 1); keep.borrowed = (keep.borrowed || 0) + (dup._ref || 1); dup._to = keep;   /* 併成一位：兩邊的份數加在一起 */
      rm0(dup); if (keep !== k) seen[seen.indexOf(k)] = keep; }
    // 立繪／劇情演員（不在路人名單裡的）同名重複
    const S = G.NPC.filter(o => o.anim && !o.amb && o.x > -999 && !(G.PARTY && G.PARTY.list.includes(o))), ss = [];
    for (const o of S) { const k = ss.find(x => samePer(x, o.name, pidOf(o))); if (!k) { ss.push(o); continue; } for (const m of Q.marks) if (m.st === o) { m.st = k; m.x = k.x; m.y = k.y; }   /* r3.141.0：記號跟著留下的那位（原本留在原地沒人） */ if (G.STAGE) for (const s of G.STAGE.on) if (s.a === o) s.a = k; G.NPC = G.NPC.filter(x => x !== o); }
    // 任務已不需要的借用路人：恢復走動
    for (const n of H) if (n.fer && n.ferTalk && n.onTalk !== n.ferTalk && !marksOf(n).length) n.onTalk = n.ferTalk;   /* 時雨：任務借用結束後恢復原本選單 */
    /* 章節開場、回報、邀請的人（HUB.marks）也算還有事：站好等主角，不放走 */
    for (const n of H) if (!n.qnew && !n.fer && n.onTalk && !marksOf(n).length && !(G.HUB && G.HUB.marks && G.HUB.marks.some(m => m.n === n)) && !((G.STAGE && G.STAGE.calls) || []).some(c => c.n === n && c.stay) && !(G.STAGE && G.STAGE.on.some(o => o.a === n))) { n.onTalk = null; n.hold = false; n.borrowed = 0; n._stay = 0; } }
  /* r3.366.0：同一個人（同人物編號）在地圖上只留一個——不分路人／任務生成／劇情演員。
   *  多出來的先移出畫面（記 _dupX），留下的那位消失後再放回；任務記號（委託 !、對話 ?）一律綁到留下的那位，名牌不再分兩處。 */
  const vis = o => o && o.x > -999 && !o.evOff && G.NPC.includes(o);
  function onePer() { const L = G.NPC.filter(o => o && o.name && !o.many && !o.an && !o.wisp && (!o.follow || (o._qsKeep && !o._mate)) && !(G.PARTY && G.PARTY.list.includes(o)) && (o.x > -999 || o._dupX));
    const nm = new Map(); for (const o of L) { const k = pidOf(o); if (k) nm.set(o.name, k); }   /* 沒編號的同名者，跟著有編號的那位歸成同一人 */
    const by = new Map(); for (const o of L) { const k = pidOf(o) || nm.get(o.name); if (!k) continue; (by.get(k) || by.set(k, []).get(k)).push(o); }
    const ref = o => allM().some(m => m.n === o || m.st === o) || (G.STAGE && G.STAGE.on.some(s => s.a === o));
    for (const [, g] of by) { const live = g.filter(o => !o._dupX);
      if (!live.length) { const o = g[0]; o.x = o._dupX[0]; o.y = o._dupX[1]; delete o._dupX; continue; }   /* 留下的那位不見了 → 放回一位 */
      if (live.length < 2) continue;
      const ZP = (G.QSTAGE && G.QSTAGE.Z && G.QSTAGE.Z.ppl) || [], keep = live.find(o => ZP.includes(o)) || live.find(o => o._qsKeep) || live.find(o => ref(o) && !o.amb) || live.find(ref) || live.find(o => !o.amb) || live.find(o => o.qnew) || live[0];
      for (const o of live) { if (o === keep || (o._cv && keep._cv) || (ZP.includes(o) && ZP.includes(keep))) continue;   /* 同一場戲放了兩位同名的（孩子、村民）：本來就是兩個人 */   /* 同一隊護送的人，同名也是不同人（提燈的狐有兩位） */ swap(o, keep); o._dupX = [o.x, o.y]; o.x = -5000;
        if (o.onTalk && !keep.onTalk) { keep.onTalk = () => talk(keep); keep.hold = true; } } }
    /* 對話／委託記號：綁定的人不在了或還沒綁 → 綁到地圖上同一人（記號跟著走，不會一個在人身上、一個留在原地） */
    for (const m of allM()) { if (m.kind !== 'talk' || !((m.q && m.q !== 1) || (m.n && m.n.amb)) || !(m.x > -999) || m.st) continue; if (vis(m.n)) continue;
      const k = m.pid || (G.ID && G.ID.NM[m.label]) || null; if (!k && !m.label) continue;
      const p = G.NPC.find(o => vis(o) && o.name && !o.an && samePer(o, m.label, k)); if (p) { m.n = p; [m.x, m.y] = AM.at(p); } } }
  let tk = 0; const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); if (++tk % 20 === 0 || dirty) { dirty = 0; try { sync(); } catch (e) { console.warn('cast', e); } try { onePer(); } catch (e) { console.warn('cast1', e); } } };
  /* ---------- 4. 沒有專屬圖的劇情角色：指定用哪張圖 ---------- */
  const UA = G.DATA['67_cast'].UA;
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
  const evOn = () => !!(G.EV && G.EV.cur && !G.EV.cur.done && !G.EV.cur.skip && SC.def && (SC.def.town || SC.def.safe || AM.town(SC.id) || FIGHT.test(G.EV.cur.n || '')));
  /* r3.284.0：戰鬥類世界事件在安全區／城鎮：所有人（含店家、傳送役、任務要找的人、頭目住民）直接消失；事件結束、地圖上沒有敵人 3 秒後才回來，不淡入 */
  let quietT = 0; const hostile = () => G.E.some(e => e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train);
  const ownEv = n => n.war || n._evc || n.st === 'ev' || n._def ||   /* war＝會打的士兵：有敵人時不退場，上前打（281） */ n.hwAlly || n.allyU || n.ally || n.objd || n.portal || n.valve || n._jw || n._dec || n.deco || n.hwimg || n.hwA;
  function evSync() { const ev = evOn(), fight0 = ev && FIGHT.test(G.EV.cur.n || ''), war = fight0 && SC.def && !(G.HW && (G.HW.sc || G.HW.fight));   /* r3.306.6：任何地圖的戰鬥事件都一樣：人物全部退場 */
    /* r3.367.0：城鎮／安全區只要有敵人在打（任務波次、劇情入侵、頭目，不只世界事件）→ 一樣全員退場 */
    const townish = !!(SC.def && (SC.def.safe || SC.def.town || AM.town(SC.id) || /^(hub_|T_)/.test(SC.id))), raid = townish && !(G.HW && G.HW.sc) && hostile();   /* r3.788.0：城戰防守（HW.fight，如守住避難所）也讓住民退場；HW 道具／盟友不在此列 */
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
    const B9 = !!(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done);   /* 頭目在打：住在這裡的人先離開 */
    const E = hostE(); for (const n of G.NPC) { if (n.evOff === 2 && qPer(n)) { n.evOff = 0; n.hold = n.hold0; continue; }
      if (!n.name || animal(n) || ownEv(n) || n.prop || n.k || n.seal || (n.evOff && n.evOff !== 2) || qPer(n)) continue;
      const near = (n.roam && B9) || (!n.roam || QB || E.some(e => e.qid || e.boss || e.bb)) && E.some(e => Math.hypot(e.x - n.x, (e.y - n.y) * 1.3) < (n.evOff === 2 ? 360 : 300));   /* roam＝住在章節地圖的人：平常的妖怪自己跑開（20_npc fleeStep）；任務、頭目在打才先收起來 */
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
  (function hkQ() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hkQ, 60); const e0 = G.STORY.onEnter; G.STORY.onEnter = function () { quietT = 0; return e0.apply(this, arguments); }; })();
  { const b0 = Q.busy; Q.busy = (x, y, who) => (b0 && b0(x, y, who)) || quietT > 0 || G.NPC.some(n => n.evOff && n.name && Math.hypot(n.x - x, n.y - y) < 160); }
  let tk2 = 0; const ls1 = G.NPCLIFE.step; G.NPCLIFE.step = function () { if (++tk2 % 15 === 0) try { evSync(); fieldSync(); markSync(); } catch (e) { console.warn('cast sync', e); } ls1(); };
  /* r3.307.5：對外的「同一人」：兩邊都有人物編號就比編號，否則比名字（過場演員、任務波次、小雪等都用這個） */
  const sameX = (a, b) => { const x = G.ID && G.ID.one(G.ID.NM[a]), y = G.ID && G.ID.one(G.ID.NM[b]); return x && y ? x === y : same(a, b); };
  G.CAST = { who: n => { while (n && n._to) n = n._to; return n; }, same: sameX, core, talk, marksOf, sync, unit, evOn, one: onePer };
}));

/* ■ 69_stand
 * 說明    : 站位：人不重疊、不能從別人身上走過去。全遊戲只在這裡算。
 *           一、TAIL：跟著主角走的人（夥伴、護送的人、小雪、道場同行）一起分配位子：三三兩兩散在身後，前後左右錯開，不排成一列；起步快慢也不同。
 *           二、SPOT：一起打同一隻怪的人分站左右、前後，不走到同一點。
 *           三、slide：主角走向站著的人 → 順著他旁邊滑過去；兩邊都沒路才放行，所以不會被卡死。
 *           四、step：還是疊到了就互相讓開。劇情、任務、店家的人不動，由走動的人讓；路人（resid）看到有人擋著、有隊伍走過來，自己走到旁邊；護送的隊伍（dodge）遇到站著的人會繞過去。
 *           五、block：大型固定物件（攤位、車、箱、井、碑、像、告示牌…）擋住去路；鳥居、燈籠架只擋柱腳。寬度從圖的底部量，存在 data/table/69_stand.json。
 *              會動的、掛著的、被人拿著的不擋；人已經在物件裡面（劇情站位、傳送）可以往外走，不會被卡住。
 *           天下爭霸、合戰、攻寨有自己的陣形，不經過這裡。
 * 依賴    : 02_scene（walkable）、20_npc（AMB）、49_party、155（小雪）、281（MALLY）、332（道場同行）；呼叫端：03（主角走路）、04（step）、20、49、149、155、281、332
 */
G.MOD(705, '69_stand', (function () {
  'use strict';
  const SC = G.SC, H = G.H, HH = y => G.HERO_H * SC.depth(y), AX = 0.7, AY = 0.36;   /* 兩個人中心至少隔這麼多身高（橫、直） */
  const war = () => (G.TK && G.TK.LIVE && G.TK.LIVE.on) || (G.CAMP && G.CAMP.on) || (G.WARLITE && G.WARLITE());
  let T0 = -1, P = [];
  /* 場上的人：m＝1 會讓開的（夥伴、同行、友軍），0 不動的（劇情、任務、店家、居民、正在出招的） */
  function ppl() { if (T0 === G.t) return P; T0 = G.t; P = []; const PY = G.PARTY, X = G.XUE && G.XUE.o, put = (o, m, r) => P.push({ o, m, r: r || 1 });   /* r＝體型（小狐狸只占半個人的位置） */
    for (const p of (PY && PY.list) || []) if (p.st !== 'down' && !p.air) put(p, p.cur || p.led || p.tkCtl ? 0 : 1);
    for (const n of G.NPC) { if (!n || !(n.x > -900) || n.an || n.fly || n.lie || n.prop || n.wp || n.hwimg || n.qsimg || (n.deco && !n.pet) || n.objd || n.evOff || n._gone || n.gone || n.hide || n.hid || n.z > 8 || (typeof n.alpha === 'number' && n.alpha < 0.3)) continue;
      if (n.pet) { const t = String(n.pet.type || ''); if (n.a === 0 || n.moving === 2 || (!/^n_/.test(t) && !(n.pet.k > 0.8)) || (G.AMB && G.AMB.bulk(n))) continue; put(n, 0, /^n_a_/.test(t) ? Math.min(1, (n.pet.k || 0.5) * 1.1) : 1); continue; }   /* 現場戲擺出來的人 */
      if (!n.un && !n.npc && !n.anim && !n.u) continue; if (/^n_a_/.test(String(n.u || '')) && !n._cv) continue;
      put(n, n === X || n.follow || (n.djB && !n.still && !n.to && !n.pose) || (n.ally && n.def) ? 1 : 0); }
    if (G.MALLY) for (const s of G.MALLY.list) if (s.map === SC.id && s.st !== 'dead' && !s.scHide) put(s, s.off ? 0 : 1);
    return P; }
  const gap = (ax, ay, dx, dy) => Math.hypot(dx / ax, dy / ay);
  const taken = (x, y, me, k, w) => ppl().some(q => q.o !== me && !q.m && gap(AX * k * (1 + q.r) / 2, AY * k * (1 + q.r) / 2, q.o.x - x, q.o.y - y) < (w || 1));
  const hides = (x, y, me, k) => ppl().some(q => q.o !== me && !q.m && gap(0.74 * k * (1 + q.r) / 2, 0.66 * k * (1 + q.r) / 2, q.o.x - x, q.o.y - y) < 1);   /* 挑位子用：不要剛好站在別人正後面、正前面被擋住 */
  /* ---------- 一、隊伍 ---------- */
  let side = 0, sT = 0, sG = -1;
  let hvx = 0, hx9 = null, hId = '';   /* hvx＝主角左右走的速度（平滑） */
  function sideOf() { if (sG !== G.t) { const dt = G.t - sG; sG = G.t; if (!side) side = -(H.face || 1); const v = hx9 === null || hId !== SC.id || dt > 3 || Math.abs(H.x - hx9) > 40 ? 0 : H.x - hx9; hx9 = H.x; hId = SC.id; hvx += (v - hvx) * 0.2; if (Math.abs(hvx) > 0.5 && Math.sign(hvx) === side) { if (++sT > 16) { side = -side; sT = 0; } } else sT = 0; } return side; }   /* 主角真的往回走了一小段才換邊；只是原地轉身，同伴不用跑到另一邊 */
  function line() { const PY = G.PARTY, X = G.XUE && G.XUE.o, L = [];
    for (const p of (PY && PY.list) || []) if (p.st !== 'down') L.push(p); for (const n of (G.AMB && G.AMB.list) || []) if (n.follow) L.push(n);
    if (X && !X.hid && !X.safe && G.NPC.includes(X)) L.push(X); for (const n of G.NPC) if (n && n.djB && !n.still && !n.home) L.push(n); return L; }
  /* 三三兩兩跟著，不排成一列：前後、左右都錯開，每個人再有一點自己的偏差；主角往上走，他們就落在下面一點（往下走相反） */
  const FAN = [[0.86, -0.28], [1.06, 0.4], [1.76, -0.02], [2.0, 0.56], [2.16, -0.5], [2.78, 0.12]], HS = new WeakMap(), SLN = new WeakMap(); let lT = -1, hv = 0, hy0 = null; const LP = new Map();
  const own = o => { let v = HS.get(o); if (!v) { const s = String(o.id || o.name || o.k || ''); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; HS.set(o, v = [(h % 17) / 8 - 1, (h % 23) / 11 - 1, (h % 13) / 12]); } return v; };
  function lay() { if (lT === G.t) return LP; lT = G.t; LP.clear(); const k = HH(H.y), s = sideOf(), got = []; if (hy0 !== null && Math.abs(H.y - hy0) < 8) { const v = Math.max(-1, Math.min(1, (hy0 - H.y) / 1.4)); if (Math.abs(v) > 0.1 || H.st !== 'idle') hv += (v - hv) * 0.05; } hy0 = H.y;
    line().forEach((o, i) => { const w = own(o), C = [], at = (f, d, n) => C.push([H.x + d * (f[0] + 0.07 * w[0]) * k, H.y + (f[1] + 0.05 * w[1] + hv * 0.3) * k, n]), f0 = FAN[i] || [2.62 + (i - 5) * 0.62, i % 2 ? -0.3 : 0.35];
      at(f0, s, 0); at([f0[0], -f0[1]], s, 0); for (const f of FAN) at(f, s, 0); for (const r of [0.5, -0.5]) at([0.1, r], s, 1); for (const f of FAN) at(f, -s, 1);   /* 身後是牆、地圖邊：站到旁邊或前面 */
      const pv = SLN.get(o); if (pv > 0 && C[pv] && SC.walkable(C[pv][0], C[pv][1]) && !taken(C[pv][0], C[pv][1], o, k, 0.8) && G.t - (o._slT || 0) < 90) C.unshift(C[pv]);   /* 換到別的位子後至少待 1.5 秒，不會兩邊跳 */
      const q = C.find(c => SC.walkable(c[0], c[1]) && !hides(c[0], c[1], o, k) && !got.some(g => gap(AX * k, AY * k, g[0] - c[0], g[1] - c[1]) < 0.95)) || C[0]; { const i9 = C.indexOf(q); if (!(i9 === 0 && C[0] === C[(SLN.get(o) || 0) + 1]) && i9 !== (SLN.get(o) || 0)) { SLN.set(o, i9); o._slT = G.t; } } got.push(q); LP.set(o, q); }); return LP; }
  const SLOT = o => lay().get(o) || [H.x + sideOf() * 0.84 * HH(H.y), H.y + 6, 0];   /* 分到的位子（換場直接站上去用） */
  /* 換邊怎麼走（夥伴、護送的人、小雪、道場同行、合戰前線都用這個）：主角正朝他走來 → 原地讓開，等主角走過去再跟上；主角沒有朝他走 → 從上面或下面繞過去，不往回退 */
  function around(o, q, A, vx) { const rx = o.x - A.x, come = Math.abs(vx) > 0.5 && vx * rx > 0; if (q[2] || (!come && rx * (q[0] - A.x) >= 0)) return q; const k = HH(A.y), b = o.y >= A.y ? 1 : -1, ln = [b, -b].map(z => A.y + z * 0.46 * k).find(y => SC.walkable(o.x, y)) || o.y;
    if (come) return [o.x, Math.abs(rx) < 1.6 * k && Math.abs(o.y - A.y) < 0.4 * k ? ln : o.y, 0, 1]; return [q[0], Math.abs(rx) < 1.6 * k ? ln : q[1], 0]; }
  const WTT = new WeakMap(), TAIL = o => { const r = around(o, SLOT(o), H, hvx); if (r[3]) WTT.set(o, G.t); return r; };   /* WTT＝正在讓主角走過去 */
  /* ---------- 轉身：跟著走、一起打的人全部用這兩個（不自己寫 face） ----------
   * turn(o, d)＝想面向 d 的方向：連續想轉 0.17 秒才轉，轉過去 0.5 秒內不再轉回來；差很遠的轉快一點。hard＝馬上轉（出手、玩家操作）
   * head(o, dx, d)＝走路時的方向：在讓路 → 看著主角；離自己的位子很近、主角在走 → 跟主角同方向；否則看自己往哪走 */
  const TW = new WeakMap();
  function turn(o, d, hard) { const s = Math.sign(d); if (!s) return; let v = TW.get(o); if (!v) TW.set(o, v = { n: 0, l: -9, t: -99 }); if (s === o.face || !o.face) { o.face = s; v.n = 0; return; } if (hard) { o.face = s; v.t = G.t; v.n = 0; return; }
    if (v.l === G.t) return; if (G.t - v.l > 2) v.n = 0; v.l = G.t; if (++v.n >= (Math.abs(d) > HH(o.y) * 1.5 ? 4 : 10) && G.t - v.t > 30) { o.face = s; v.t = G.t; v.n = 0; } }
  const head = (o, dx, d) => { if (WTT.get(o) === G.t) turn(o, H.x - o.x); else if (Math.abs(hvx) > 0.5 && d < HH(o.y) * 0.9) turn(o, hvx); else if (Math.abs(dx) > 3) turn(o, dx); };
  const lag = o => 0.7 + 0.8 * own(o)[2];   /* TAIL 回傳 [x, y, 1＝站在旁邊或前面]；lag＝每個人起步快慢不同（倍率） */
  /* ---------- 二、打同一隻 ---------- */
  const CLM = new WeakMap(), WANT = new Map(), ROW = [0, 1, -1], RX = [1, 0.78, 1.2];   /* 前後三排，左右也錯開，才看得出是幾個人 */
  function SPOT(o, e, reach) { const k = HH(e.y); let M = CLM.get(e); if (!M) CLM.set(e, M = new Map()); for (const [q, v] of M) if (G.t - v.t > 20) M.delete(q);
    const used = i => { for (const [q, v] of M) if (q !== o && v.i === i) return true; return false; }, my = M.get(o); let best = null, bd = 1e9;
    for (let i = 0; i < 6; i++) { if (used(i)) continue; const s = i % 2 ? 1 : -1, r = ROW[i >> 1], x = e.x + s * reach * RX[i >> 1], y = e.y + 4 + r * 0.36 * k;
      let d = Math.hypot(x - o.x, (y - o.y) * 1.4) + (i >> 1) * 0.35 * k - (my && my.i === i ? 0.8 * k : 0); if (!SC.walkable(x, y)) d += 6 * k; if (gap(AX * k, AY * k, H.x - x, H.y - y) < 0.8 || taken(x, y, o, k)) d += 2.5 * k; for (const [q, v] of WANT) if (q !== o && G.t - v[2] < 20 && gap(AX * k, AY * k, v[0] - x, v[1] - y) < 0.95) d += 2.5 * k;   /* 別人要站的地方（打別隻怪也算）也避開 */
      if (d < bd) { bd = d; best = [x, y, i]; } }
    if (!best) return [e.x + (o.x < e.x ? -1 : 1) * reach, e.y + 6]; M.set(o, { i: best[2], t: G.t }); WANT.set(o, [best[0], best[1], G.t]); if (WANT.size > 24) for (const [q, v] of WANT) if (G.t - v[2] > 60) WANT.delete(q); return best; }
  /* ---------- 五、固定物件 ---------- */
  const TB = G.DATA['69_stand'].T, MV = new WeakMap(); let SO = [], sT0 = -99, sN = 0, sId = ''; const SGN = new Map();
  /* 場景自己畫的東西（外傳、守護之龍、終章的車、攤子、柱子，不是 G.NPC 裡的物件）用這個登記：G.STAND.src(put => put(圖名, x, y 底線, 倍率, 本體))
   * 圖名＝69_stand 表 OBJ 的名字（腳底範圍、大小都在表裡）；倍率＝1 就是表裡的大小，會跟著遠近縮放的給 SC.depth(y)；本體＝會移動的東西要給，正在動就不擋 */
  const BOX = [], SRC = [], src = f => { SRC.push(f); sId = ''; }, mvg = (o, x, y) => { const w = MV.get(o); if (!w || w.x !== x || w.y !== y) { MV.set(o, { x, y, t: w ? G.t : -99 }); return !!w; } return G.t - w.t < 40; },   /* 正在動的（推著走的車、漂流木）不擋 */
    feetOf = (D, x, y, e, f, o, g) => { const L = [], an = o && o.an ? Math.tan(o.an) : 0; for (const [c, r] of D.s) for (const t of an ? [-0.66, 0, 0.66] : [0]) { const q = (c * f + t * r) * e; L.push({ x: x + q, y: y - (D.u + D.d * 0.7) * e + q * an, ax: r * e * (an ? 0.42 : 1), ay: D.d * e, o, g }); } return L; },   /* o.an＝斜著放（弧度）：腳底分成三段順著斜 */
    foot = (D, x, y, e, f, o, g) => { SO.push(...feetOf(D, x, y, e, f, o, g)); },
    put = (nm, x, y, k, o) => { const D = TB.OBJ[nm]; if (!D) { G.STAND.miss[nm] = SC.id; return; } if (o && mvg(o, x, y)) return; const e = G.HERO_H * Math.abs(k || 1); BOX.push([x - D.w * e * 0.46, y - D.h * e, x + D.w * e * 0.46, y]); foot(D, x, y, e, k < 0 ? -1 : 1, o, 1); };
  const nameOf = n => { const o = n.objd || (n.nav && n.save && 'img:obj_' + (/^O\d/.test(SC.id) ? 'pray_greek' : /^E\d/.test(SC.id) ? 'pray_west' : '')) || ''; let k = o.slice(0, 4) === 'img:' ? o.slice(4) : /^obj_/.test(o) ? o : n.qsimg ? (/_objs_(obj_.+)_webp$/.exec(n.qsimg) || [])[1] : ''; return k && k.slice(0, 4) === 'obj_' ? k.slice(4) : ''; };
  function solids() { if (sId === SC.id && G.t - sT0 < 12 && sN === G.NPC.length) return SO; sId = SC.id; sT0 = G.t; sN = G.NPC.length; SO = [];
    for (const n of G.NPC) { if (!n || !(n.x > -900) || (typeof n.alpha === 'number' && n.alpha < 0.5) || n.z > 4 || n.fade || (n.m && n.m.hang) || n.noSolid) continue; const k = HH(n.y); if (n._post) { SO.push({ x: n.x, y: n.y, ax: 0.34 * k, ay: 0.24 * k, o: n, g: 1 }); continue; }   /* 站崗的士兵：誰都走不過去，逛街的人會繞開，也不會停在他身上 */ const bw = (n.an || n.pet) && G.AMB && G.AMB.bulk ? G.AMB.bulk(n) : 0; if (bw) { SO.push({ x: n.x, y: n.y - 0.05 * k, ax: bw * 0.42, ay: 0.17 * k, o: n, hero: 1 }); continue; }   /* hero＝只擋主角：別人走路、劇情走位不受影響 */
      if (n.nav && !n.broken && (n.save || /^sign_|statue|lantern|pillar/.test(n.k || '')) && !nameOf(n)) { if (n.k === 'sign_village_idle' && SC.id === 'hub_city') continue; SO.push({ x: n.x, y: n.y - 0.05 * k, ax: (n.save ? 0.26 : 0.16) * k, ay: 0.08 * k, o: n }); continue; }
      if (n.prop && /^sign_/.test(n.k || '')) { SO.push({ x: n.x, y: n.y - 0.05 * k, ax: 0.16 * k, ay: 0.07 * k, o: n }); continue; }
      if (n.wp && !n.dead) { SO.push({ x: n.x, y: n.y - 0.05 * k, ax: (/banner/.test(n.s) ? 0.08 : 0.34) * k * (n.k || 1), ay: 0.1 * k, o: n }); continue; }
      const nm = nameOf(n), D = nm && TB.OBJ[nm]; if (!D) { if (nm && G.STAND.miss) G.STAND.miss[nm] = SC.id; continue; }
      if (mvg(n, n.x, n.y)) continue;
      const e = n.qsimg ? (n.aw || (n.wk ? n.wk * k : n.w ? n.w * SC.depth(n.y) : D.w * k)) / D.w : k, f = n.qsimg && n.face < 0 ? -1 : 1; foot(D, n.x, n.y + (n.bob || 0), e, f, n); }
    BOX.length = 0; for (const f of SRC) f(put);
    for (const [key, q] of SGN) { if (G.t - q.t > 30 || q.id !== SC.id) { SGN.delete(key); continue; } SO.push(q); }
    return SO; }
  /* 大型的東西不能比人小：場景指定的寬度太小時，照表（MINH＝至少幾個主角高）放大。鳥居原圖是 3 個人高，被指定寬度縮到跟人一樣高 */
  function fitW(src, wk) { const n = (/obj_(.+?)[._]webp/.exec(String(src)) || [])[1], h = n && TB.MINH[n], D = h && TB.OBJ[n]; return D && wk ? Math.max(wk, +(h * D.w / D.h).toFixed(2)) : wk; }
  /* ---------- 名牌屬於誰（全遊戲只在這裡決定） ----------
   * 一、有綁定人（m.n）就是那個人；二、物件自己登記是這個點的（o.m === m）；三、都沒有 → 找腳邊最近的物件（照它畫出來的寬度算）。找到就記住，物件收掉才重找。
   * 名牌、地上的光、驚嘆號都放在它身上，不再用「點的座標」去猜高度 */
  function owner(m) { if (m.n) return m.n; const s9 = m.st || (m.sts && m.sts.length === 1 && m.sts[0]); if (s9 && G.NPC.includes(s9)) return s9;   /* 任務點自己放的人（站著的圖）：牌子也掛在他頭上 */ if (m._own && G.NPC.includes(m._own)) return m._own; if (G.t - (m._ownT || -99) < 20) return null; m._ownT = G.t; const k = HH(m.y); let b = null, bd = 1;
    for (const n of G.NPC) { if (!n || !(n.x > -900) || n === m) continue; if (n.m === m) { b = n; break; } if (n.m || n._dec || n._ma || n.an || !(n.qsimg || n.nav || n.wp || n.hwimg || n.prop || n._hill || n.pet)) continue;
      const nm = nameOf(n), D = nm && TB.OBJ[nm], w = n.qsimg ? (n.aw || (n.wk ? n.wk * k : n.w ? n.w * SC.depth(n.y) : D ? D.w * k : k)) : D ? D.w * k : k * 0.5, d = Math.hypot((n.x - m.x) / (w * 0.5 + k * 0.3), (n.y - m.y) / (k * 0.85)); if (d < bd) { bd = d; b = n; } }
    return (m._own = b); }
  /* 告示牌（53 G.SIGN 每次畫都會叫）：x, y＝腳底；h＝畫出來的高度 */
  function sign(x, y, h, nm) { const D = TB.SIGN[nm] || TB.SIGN.board_notice; if (D) SGN.set((x | 0) + ',' + (y | 0), { x: x + D[0] * h, y: y - 0.05 * h, ax: D[1] * h, ay: 0.07 * h, t: G.t, id: SC.id }); }
  /* 往物件裡面走才算擋；身體有寬度，所以多留 0.12 個身高 */
  const inObj = (q, x0, y0, x1, y1, k) => { const ax = q.ax + 0.12 * k, ay = q.ay + 0.05 * k, d1 = Math.hypot((x1 - q.x) / ax, (y1 - q.y) / ay); return d1 < 1 && d1 < Math.hypot((x0 - q.x) / ax, (y0 - q.y) / ay); };
  function block(x0, y0, x1, y1) { if (war()) return false; const L = solids(); if (!L.length) return false; const k = HH(y0); for (const q of L) if (!q.hero && Math.abs(x1 - q.x) < q.ax + k && Math.abs(y1 - q.y) < q.ay + k && inObj(q, x0, y0, x1, y1, k)) return true; return false; }
  /* 這一點在場景物件裡面、或太靠近（挑站的位置、放祈願石、冒出妖怪用：02 SC.room 會避開；人走過去不受影響） */
  const inside = (x, y) => { if (war()) return false; const k = HH(y); for (const q of solids()) if (q.g && Math.hypot((x - q.x) / (q.ax + 0.5 * k), (y - q.y) / (q.ay + 0.34 * k)) < 1) return true; return false; };
  /* 站在這裡，身體被前面的場景物件擋住多少（0～1）；48 OCC.hid 會一起算 */
  const veil = (x, y) => { if (war()) return 0; solids(); const k = HH(y); let n = 0; for (const up of [0.2, 0.5, 0.8]) for (const dx of [-0.14, 0.14]) { const X = x + dx * k, Y = y - up * k; if (BOX.some(b => y < b[3] - 2 && X > b[0] && X < b[2] && Y > b[1] && Y < b[3])) n++; } return n / 6; };
  /* ---------- 三、主角不穿過站著的人 ---------- */
  const BX = 0.44, BY = 0.24; let pass = 0, stk = 0;
  /* 碰到的東西一律當成橢圓：{ x, y, ax, ay }，人和物件同一套滑法 */
  const hitP = (x0, y0, x1, y1, L) => { let b = null, bd = 1; for (const q of L) { const d1 = Math.hypot((x1 - q.x) / q.ax, (y1 - q.y) / q.ay); if (d1 < bd && d1 < Math.hypot((x0 - q.x) / q.ax, (y0 - q.y) / q.ay)) { bd = d1; b = q; } } return b; };
  function slide(dx, dy) { if (war() || (!dx && !dy)) return [dx, dy]; const k0 = HH(H.y), L = [];
    if (G.t >= pass) for (const q of ppl()) if (!q.m && Math.abs(q.o.x - H.x) < k0 && Math.abs(q.o.y - H.y) < k0 * 0.7) { const k = HH(q.o.y); const z = 0.35 + 0.65 * q.r; L.push({ x: q.o.x, y: q.o.y, ax: BX * k * z, ay: BY * k * z, man: 1 }); }
    for (const q of solids()) if (Math.abs(q.x - H.x) < q.ax + k0 && Math.abs(q.y - H.y) < q.ay + k0) L.push({ x: q.x, y: q.y, ax: q.ax + 0.12 * k0, ay: q.ay + 0.05 * k0 }); if (!L.length) { stk = 0; return [dx, dy]; }
    const b = hitP(H.x, H.y, H.x + dx, H.y + dy, L); if (!b) { stk = 0; return [dx, dy]; }
    const nx = (H.x - b.x) / b.ax, ny = (H.y - b.y) / b.ay, nl = Math.hypot(nx, ny) || 1, tx = -ny / nl, ty = nx / nl, sp = Math.hypot(dx, dy), vt = dx / b.ax * tx + dy / b.ay * ty, vl = Math.hypot(dx / b.ax, dy / b.ay) || 1;
    let sg = H._sl9 && G.t - H._slT < 30 ? H._sl9 : Math.abs(vt) > 0.12 * vl ? Math.sign(vt) : ty > 0 ? 1 : -1;   /* 正對著：先挑往畫面下方那一側；選了就繞到底，那邊是牆才換邊（不然會在原地來回） */
    for (let j = 0; j < 2; j++, sg = -sg) { let vx = tx * b.ax * sg + nx / nl * b.ax * 0.15, vy = ty * b.ay * sg + ny / nl * b.ay * 0.15; const l = Math.hypot(vx, vy) || 1; vx = vx / l * sp * 0.85; vy = vy / l * sp * 0.85;
      if (SC.walkable(H.x + vx, H.y + vy) && !hitP(H.x, H.y, H.x + vx, H.y + vy, L.filter(q => q !== b))) { H._sl9 = sg; H._slT = G.t; stk = 0; return [vx, vy]; } }
    if (b.man) { pass = G.t + 40; return [dx, dy]; } if (++stk > 45) { H._thru = G.t + 60; stk = 0; } return H._thru > G.t ? [dx, dy] : [0, 0]; }   /* 兩邊都沒路：人馬上放行；物件推超過 0.75 秒也放行，不會被卡死 */
  /* ---------- 四、疊到了就讓開 ---------- */
  function step() { if (war()) return; const L = ppl(), n = L.length; if (!n) return;
    for (let i = 0; i < n; i++) { const a = L[i]; if (!a.m) continue; const k = HH(a.o.y); let px = 0, py = 0;
      for (let j = -1; j < n; j++) { if (j === i) continue; const b = j < 0 ? H : L[j].o; if (b === a.o || (j < 0 && a.o.ally === undefined && a.o.st === undefined)) continue; const dx = a.o.x - b.x, dy = a.o.y - b.y, z = (1 + (j < 0 ? 1 : L[j].r)) / 2, d = gap(AX * k * z, AY * k * z, dx, dy); if (d >= 1) continue;
        const ux = d > 0.02 ? dx / (AX * k) / d : (i + j) % 2 ? 1 : -1, uy = d > 0.02 ? dy / (AY * k) / d : 0.4, w = (1 - d) * (j >= 0 && L[j].m ? 0.5 : 1); px += ux * w * AX * k; py += uy * w * AY * k; }
      if (!px && !py) continue; const q = 0.16, mx = Math.max(-1.8, Math.min(1.8, px * q)), my = Math.max(-1.2, Math.min(1.2, py * q)); if (Math.abs(mx) + Math.abs(my) < 0.08) continue;
      if (SC.walkable(a.o.x + mx, a.o.y + my)) { a.o.x += mx; a.o.y += my; } else if (SC.walkable(a.o.x, a.o.y + my)) a.o.y += my; else if (SC.walkable(a.o.x + mx, a.o.y)) a.o.x += mx; } }
  /* ---------- 路人讓路：擋到人、有隊伍走過來 → 自己走到旁邊（一定是用走的，不會站著被推走） ---------- */
  const VEL = new WeakMap(); let yT = 0;
  function resid() { const AM = G.AMB; if (++yT % 6 || !AM || war() || G.DLG.active()) return; const L = ppl(), M = ((G.HUB && G.HUB.marks) || []).filter(m => m.x > -999 && !m.hide && !m.n), k0 = HH(H.y);
    for (const q of L) { const v = VEL.get(q.o); VEL.set(q.o, { x: q.o.x, y: q.o.y, vx: v ? (q.o.x - v.x) / 6 : 0, vy: v ? (q.o.y - v.y) / 6 : 0 }); }
    for (const n of AM.list) { if (!n || n.an || n.fly || n.shop || n.hold || n.follow || n.tk || n._qsKeep || n._cv || n._call || n.chat || n.lock || n.march || !(n.alpha > 0.3) || !(n.x > -900) || (n.st !== 'idle' && n.st !== 'act' && n.st !== 'walk') || n._yd > G.t) continue; const k = HH(n.y);
      const bad = (x, y, w) => { for (const q of L) { if (q.o === n || q.m) continue; const z = (1 + q.r) / 2; if (gap(0.86 * k * z, 0.44 * k * z, q.o.x - x, q.o.y - y) < w) return 1; const v = VEL.get(q.o); if (v && Math.hypot(v.vx, v.vy) > 0.25 && q.o.st !== 'walk') { const s = Math.hypot(v.vx, v.vy), t = ((x - q.o.x) * v.vx + (y - q.o.y) * v.vy) / s; if (t > 0 && t < k * 3 && Math.abs((x - q.o.x) * v.vy - (y - q.o.y) * v.vx) / s < k * 0.5) return 2; } }
        for (const m of M) if (gap(0.7 * k, 0.4 * k, m.x - x, m.y - y) < w) return 1; return G.STAND.block(n.x, n.y, x, y) ? 1 : 0; };
      const b = bad(n.x, n.y, 0.9); if (!b) continue; let best = null, bd = 1e9; for (const R of [1.1, 1.7, 2.4]) for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39, x = n.x + Math.cos(a) * R * k, y = n.y + Math.sin(a) * R * k * 0.62; if ((SC.room ? SC.room(x, y) < 2 : !SC.walkable(x, y)) || bad(x, y, 1.15)) continue; const d = R + (Math.hypot(x - H.x, y - H.y) < k ? 1 : 0); if (d < bd) { bd = d; best = [x, y]; } }
      if (best) { n.st = 'walk'; n.tx = best[0]; n.ty = best[1]; n._yd = G.t + 150; n._hs = b === 2 ? 1.7 : 1.2; } else n._yd = G.t + 40; } }
  /* 隊伍走過來，有人站在路上（主角、任務的人）→ 隊員自己從旁邊繞過去；回傳要走的 y */
  function dodge(n, x, y) { let o = n._dg || 0, w = 0; const k = HH(y); for (const q of [{ o: H, r: 1 }].concat(ppl())) { if (q.o === n || q.o._cv || q.m) continue; const dx = q.o.x - n.x, dy = q.o.y - y; if (Math.abs(dx) < k * 1.15 && Math.abs(dy) < k * 0.42) { w = (dy > 0 ? -1 : 1) * (k * 0.46 - Math.abs(dy) + 2); if (!SC.walkable(x, y + w)) w = -Math.sign(w) * (k * 0.46 + Math.abs(dy)); break; } }
    n._dg = o + Math.max(-0.7, Math.min(0.7, w - o)); return y + n._dg; }
  /* 剛進地圖：畫面亮起來以前先排好 */
  let mp = null, mt = 0; function tick() { resid(); if (mp !== SC.id) { mp = SC.id; mt = G.t; side = 0; } if (G.t - mt < 12) for (let i = 0; i < 6; i++) { T0 = -1; step(); } }
  const man = o => !!(o && !o.qsimg && !o.nav && !o.prop && !o.objd && (o.un || o.anim || o.npc || o.u || o.pet));   /* 是不是人（或妖怪、動物）：腳下不畫光 */
  G.STAND = { man, owner, fitW, feet: (nm, x, y, k, o) => (TB.OBJ[nm] ? feetOf(TB.OBJ[nm], x, y, G.HERO_H * Math.abs(k), k < 0 ? -1 : 1, o, 1) : []), wide: nm => (TB.OBJ[nm] || { w: 1 }).w, tall: nm => (TB.OBJ[nm] || { h: 0 }).h, re: () => { sId = ''; }, turn, head, around, SLOT, reset: () => { side = -(H.face || 1); sT = 0; lT = T0 = -1; hv = hvx = 0; hy0 = hx9 = null; }, lag, miss: {}, solids, src, inside, veil, sign, block, ppl, dodge, TAIL, SPOT, slide, step, tick, line, taken };
}));
