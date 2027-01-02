/* ==========================================================================
 * 神諭之地 — 03_actors.js
 * 版本    : r3.896.0  (2027-01-03)　修練與天命重新規劃：基礎、進階、輔助、身法、天命各 10 項，舊點數退回，巔峰每級多 1 點技能點；進階頁也有圓圈；跳過鍵只在說話時出現；回到標題的確認畫面修正
 * 舊版    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.892.0  (2027-01-02)　障礙物（大石、倒樹）放到 86 張地圖，怪掉的東西、要調查的東西不會被擋住；奧丁大廳、奧林匹斯神殿各 12 位士兵，站崗的擋得住人；奧丁坐上王座、宙斯坐著不再跳動；六位新居民（忒亞、卡利俄佩、蘭之助、阿濱、杜若、荷娘）；第一章赤鬼先打完才輪到其他任務；夥伴不再打空氣；看板任務的地圖分散
 * 舊版    : r3.891.0  (2027-01-02)　擊飛倒地與擊退煙塵；新招改成聚氣、重招改成停頓，地上紅框拿掉；修妖怪排隊不出手
 * 舊版    : r3.890.0  (2027-01-02)　妖怪在空中用受擊動作並傾斜、連段最後一下把空中的妖怪往後打飛、奧丁大廳與天京新居民三位、地圖障礙物試玩（測試頁開關）
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 說明    : 角色：主角、敵人、掉落、傷害、繪製
 * ========================================================================== */

/* ■ 03_actors
 * 說明    : G.hurtHero（見下）。
 * 說明    : 角色——主角狀態機（idle／walk(run)／atk／skill／ult／dodge／dash／hurt）、敵人 AI（接近→紅圈預警→判定→硬直）、
 *           NPC、白丸協戰、掉落物、特效／數字。依賴：00_core、02_scene、12_anim、13_weapons。輸入由 04_ui 寫入 G.IN。
 *           合約單位換算：距離 ×K（1.4）＝本版世界座標；傷害倍率＝合約傷害／16（打刀普攻第 1 段＝1.0）。
 */
G.MOD(40, '03_actors', (function () {
  'use strict';
G.H = { x: 150, y: 650, face: 1, st: 'idle', t: 0, ms: 0, hp: 120, hpMax: 120, combo: 0, buf: false, inv: 0, vx: 0, dist: 0, dashCd: 0, hits: [], act: null, cd: {} };
G.E = []; G.FX = []; G.NUMS = []; G.NPC = []; G.PROJ = []; G.hitstop = 0; G.flash = 0;
(function () {
  const ctx = G.ctx, H = G.H, SC = G.SC, A = G.ANIM, K = 1.4, DMG0 = 16, TK = 1000 / 60, RUN_MS = 600;   // RUN_MS：持續推多久從走轉跑
  const HITFX = { cut: 'weapon_cut_a', thrust: 'weapon_thrust_a', blunt: 'weapon_blunt_a' };
  /* r3.596.0：一般妖怪離主角超過 5 個身高（或連續卡住）時，移動方向改照尋路（25_walk G.NAVF，會繞過河、牆、崖）；各種 AI 都走這裡，所以全部適用 */
  function navAdj(o, dx, dy) { if (o.cmp && G.CAMP && G.CAMP.on) return G.CAMP.nav(o, dx, dy);   /* 攻寨：牆擋住就走缺口 */ if (!G.NAVF || !o.type || o.ally || o.bb || o.boss || o.kz || o._rg || o.hwObj || o.fly) return null; const L = Math.hypot(dx, dy); if (L < 0.05) return null;
    const far = Math.hypot(H.x - o.x, H.y - o.y) > G.HERO_H * 5; if (!far && !((o._stk || 0) > 12)) return null; const toward = (H.x - o.x) * dx + (H.y - o.y) * dy > 0; if (!toward && !far) return null;
    if (!toward) return null; const f = G.NAVF.dir(o.x, o.y); return f ? [f[0] * L, f[1] * L] : null; }
  function tryMove(o, dx, dy) { if (o.tkMv && !o.act && o.st !== 'atk' && o.st !== 'skill' && o.st !== 'dash' && o.st !== 'dodge') { dx *= o.tkMv; dy *= o.tkMv; }   /* 天下爭霸・急行：只加快走路，招式位移不變 */ { const a = navAdj(o, dx, dy); if (a) { dx = a[0]; dy = a[1]; } const r = tryMove0(o, dx, dy); if (o.type) o._stk = r ? 0 : (o._stk || 0) + 1; return r; } }
  /* 推著牆走（主角、夥伴、路人）：從推的方向往兩邊一點一點偏，找前面 8 點是通的、偏最少的那個方向滑過去；擦到鋸齒的格子角就往外讓一點。
   * 每一步都還是往推的方向前進，所以不會來回抖；偏到 84 度還不通才算真的頂到牆（原本只試幾個固定角度，遇到緩坡的邊就停住） */
  function slide1(o, dx, dy, ok) { const L = Math.hypot(dx, dy); if (L < 0.05) return false; const a0 = Math.atan2(dy, dx), sg = o.sl || 1, E = SC.edge(o.x, o.y);
    for (let k = 1; k <= 8; k++) { const r = k * 0.183; for (const q of [sg, -sg]) { const a = a0 + q * r, c = Math.cos(a), n = Math.sin(a); if (!ok(o.x + c * 8, o.y + n * 8)) continue; const v = L * Math.max(0.72, Math.cos(r));
      for (const u of E ? [0, 0.8, 1.6, 2.6] : [0]) { const x = o.x + c * v + (E ? E[0] * u : 0), y = o.y + n * v + (E ? E[1] * u : 0); if (ok(x, y)) { o.x = x; o.y = y; o.sl = q; return true; } } } }
    if (Math.abs(dx) > 0.05 && ok(o.x + dx, o.y)) { o.x += dx; return true; } if (Math.abs(dy) > 0.05 && ok(o.x, o.y + dy)) { o.y += dy; return true; }
    const c = Math.cos(a0), n = Math.sin(a0); let bs = 0, bd = 99;   /* 正面頂到東西（井、柱子、牆角）：旁邊 56 點內就繞得過去，才往那邊讓；整面牆就停住，不左右晃 */
    for (const q of [sg, -sg]) for (let d = 4; d <= 56 && d < bd; d += 4) { const x = o.x - n * q * d, y = o.y + c * q * d; if (!ok(x, y)) break; if (ok(x + c * 7, y + n * 7) && ok(x + c * 14, y + n * 14)) { bd = d - (q === sg ? 8 : 0); bs = q; break; } }
    if (bs) { const v = L * 0.85, x = o.x - n * bs * v, y = o.y + c * bs * v; if (ok(x, y)) { o.x = x; o.y = y; o.sl = bs; return true; } }
    return false; }
  function tryMove0(o, dx, dy) { const nx = o.x + dx, ny = o.y + dy, big = o.bb || o.boss || (o === H && H._thru > G.t), ok = (x, y) => SC.walkable(x, y) && (big || !G.STAND.block(o.x, o.y, x, y));   /* r3.883.0：固定物件也擋（69_stand）；頭目太大，不受物件影響 */
    const sl = !o.type && SC.edge && !o.noSl; let go = ok(nx, ny);
    if (sl && o._sk > 0) { o._sk--; if (go) { const L = Math.hypot(dx, dy) || 1; if (!ok(o.x + dx / L * 7, o.y + dy / L * 7)) go = false; } }   /* 正沿著牆走：前面 7 點還是牆就繼續沿著走，不一下撞一下退（原本在橋邊會上下抖） */
    if (go) { o.x = nx; o.y = ny; return true; }
    if (sl) { const r = slide1(o, dx, dy, ok); if (r) o._sk = 6; else if (ok(nx, ny)) { o.x = nx; o.y = ny; return true; } return r; }
    if (Math.abs(dx) > 0.05 && ok(nx, o.y)) { o.x = nx; return true; } if (Math.abs(dy) > 0.05 && ok(o.x, ny)) { o.y = ny; return true; }
    const L = Math.hypot(dx, dy), a0 = Math.atan2(dy, dx); if (L > 0.3) { const sg = o.sl || 1; for (const r of [0.6 * sg, -0.6 * sg, 1.2 * sg, -1.2 * sg, 1.57 * sg, -1.57 * sg]) { const ax = o.x + Math.cos(a0 + r) * L, ay = o.y + Math.sin(a0 + r) * L; if (ok(ax, ay)) { o.x = ax; o.y = ay; o.sl = Math.sign(r); return true; } } }   /* r3.21.0：正面撞牆時沿牆滑開，不卡在矮屋／障礙角 */
    return false; }
  G.tryMove = tryMove;
  /* 人往一個地方走一步（同伴、小雪、劇情裡走動的人共用）：看得到就直走，中間隔著水、牆、房子就照路繞過去，不會硬穿。
   * warp＝跟著主角的人：真的走不到、或卡住 50 格，就到他旁邊淡入。回傳 0＝這一格沒走成（呼叫的自己決定）
   * （原本好幾個地方各寫各的：被擋住就直接往前推，道場的鬼塚、小雪會從水面上走過去） */
  let gpT = -99;   /* 上一次真的算繞路的時間：一次只讓一個人算，不在同一格擠在一起（手機會頓） */
  const gp = (o, tx, ty) => { const T = SC.walkable(tx, ty) ? [tx, ty] : SC.snap(tx, ty, 'walk', 150), p = T && G.NAVF ? G.NAVF.path(o.x, o.y, T[0], T[1]) : null; if (!p || p.length > 1) gpT = G.t; return { tx, ty, t: G.t, sc: SC.id, p, end: T && T[0] === tx && T[1] === ty }; };
  G.goStep = function (o, tx, ty, s, warp) { const k = SC.def && SC.def.mask, dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy); if (d < 0.01) return 1; const line = (x, y) => { const a = x - o.x, b = y - o.y, l = Math.hypot(a, b) || 1, v = Math.min(l, s); o.x += a / l * v; o.y += b / l * v; return 1; };
    if (k && warp && !o.fly && !SC.walkable(o.x, o.y)) { const q = SC.snap(o.x, o.y, 'walk', 60); if (q) { o.x = q[0]; o.y = q[1]; } }
    if (!k || o.qsimg || o.qsdraw || o.fly || !SC.walkable(o.x, o.y)) return line(tx, ty);   /* 沒有可走範圍的圖、東西（車、船）、會飛的；或人本來就在外面（走進來、走出去） */
    let g = o._gp; const far = !g || g.sc !== SC.id ? 1e9 : Math.hypot(g.tx - tx, g.ty - ty), age = g ? G.t - g.t : 1e9, los = g && g.p && g.p.length === 1;
    if (far > 1e8 || (los || far > 160 || Math.abs(G.t - gpT) > 4) && (far > 26 && (g.frc || age > (los ? 2 : 20)) || !g.frc && age > (los ? 10 : 90))) g = o._gp = gp(o, tx, ty);
    const fix = () => { o._gs = 0; o._gp = null; const q = SC.snap(tx, ty, 'walk', 150); if (!q) return 0; o.x = q[0]; o.y = q[1]; if (o.alpha !== undefined) o.alpha = 0.05; return 1; };
    if (g.frc) return line(tx, ty);
    if (!warp) { const w = o._gw; if (!w || w.tx !== tx || w.ty !== ty || G.t - w.t > 2) o._gw = { tx, ty, t: G.t, n: 0, x0: o.x, x1: o.x, y0: o.y, y1: o.y }; else { w.t = G.t; w.x0 = Math.min(w.x0, o.x); w.x1 = Math.max(w.x1, o.x); w.y0 = Math.min(w.y0, o.y); w.y1 = Math.max(w.y1, o.y); if (++w.n >= 40) { const go = Math.hypot(w.x1 - w.x0, w.y1 - w.y0); o._gw = null; if (d > s * 2 && go < s * 40 * 0.2) { g.frc = 1; return line(tx, ty); } } } }   /* 被人或東西擋住、只在原地左右滑（看起來有在動，其實沒前進）：40 格走不到該走的兩成，就直接走過去 */
    if (!g.p) return warp ? fix() : 0; const P = g.p; while (P.length > 1 && Math.hypot(P[0][0] - o.x, P[0][1] - o.y) < Math.max(4, s)) P.shift();
    const q = P.length === 1 ? (g.end ? [tx, ty] : P[0]) : P[0], a = q[0] - o.x, b = q[1] - o.y, l = Math.hypot(a, b); if (l < 1.5 && !g.end) return warp ? 1 : line(tx, ty);   /* 目的地在外面（走出鏡頭）：到了邊上再直走 */
    const v = Math.min(l, s), x0 = o.x, y0 = o.y; if (l > 0.01) G.tryMove(o, a / l * v, b / l * v); if (Math.hypot(o.x - x0, o.y - y0) < v * 0.25) { if ((o._gs = (o._gs || 0) + 1) > (warp ? 50 : 18)) { o._gs = 0; if (warp) return fix(); g.frc = 1; } } else { o._gs = 0; if (P.length > 1 && Math.abs(o.x - x0) > 0.4) o.face = o.x > x0 ? 1 : -1; } return 1; };   /* 繞路的時候臉朝走的方向 */
  const U = () => G.WPN.unit(), REC = n => { const u = U(); return u && u.act[n]; };
  const cheat = k => G.CHEAT && G.CHEAT.on[k];
  const lose = d => { const H = G.H, GW = G.GROW; if (cheat('god')) return Math.max(1, H.hp - 1); if (d >= H.hp && GW && GW.lastSip) GW.lastSip(d);   /* 自動服藥 5 級：會被擊倒的那一下先用藥再扣 */ return Math.max(0, H.hp - d); };   /* 測試頁「不扣血」：打到一樣算打到（受擊、擊退、震飛、中狀態、跳傷害數字都照常），只少 1 點，下一格由 72 補滿 */

  /* ---------- 動作（合約驅動） ---------- */
  function ticksOf(r) { return r.c && r.c.dur ? r.c.dur : Math.max(6, Math.round(A.dur(r) / TK)); }
  function synthEvents(r, T) {   // 沒合約的動作：以 hit 格換算時間，預設前方扇形
    if (!r.hit || !r.hit.length) return [];
    const tot = A.dur(r), out = []; for (const hi of r.hit) { let ms = 0; for (let i = 0; i < hi && i < r.f.length; i++) ms += r.f[i][6] || 66.7;
      out.push({ at: Math.round(ms / tot * T), damage: DMG0, shape: 'sector', reach: 56, arc: 1.6 }); } return out; }
  function startAct(name, kind, o) {
    const r = REC(name); if (!r) return false; if (!r._p && G.WPN.patchAct) G.WPN.patchAct(name, r); const T = ticksOf(r), hasEv = r.c && r.c.ev && r.c.ev.length;
    H.act = Object.assign({ name, r, c: r.c || null, T, ev: hasEv ? r.c.ev : (kind === 'atk' || kind === 'skill' || kind === 'ult' ? synthEvents(r, T) : []), ei: 0, kind, mult: 1, tier: 0 }, o || {});
    H.st = kind; H.t = 0; H.hits = []; H.buf = false; if (G.CMB2 && G.CMB2.onStart) try { G.CMB2.onStart(H.act, name, kind); } catch (x) { console.warn('cmb2', x); }   /* r3.681.0：普攻手感 v2（330_combo2）：踏步提前、接段點、柔性鎖定 */
    if (G.AU && (kind === 'atk' || kind === 'skill' || kind === 'ult')) G.AU.sfx(G.WPN.curId() === 'teppo' ? 'shot' : G.WPN.curId() === 'yumi' ? 'bow' : 'swing'); return true; }
  G.heroStartAct = startAct;
  function canCancel(slot) { const a = H.act; if (!a) return true; if (a.kind === 'hurt') return false; const cx = a.c && a.c.cx;
    const at = cx && cx[slot] != null ? cx[slot] : a.T * 0.6; return H.t >= at || (slot === 1 && a.kind === 'atk' && a._h1 != null && H.t > a._h1 && !!(G.GROW && G.GROW.tLv('swift') >= 10)); }   /* 快手 10 級：普攻打中後馬上能接 */

  /* r3.832.0：武技（不含招式、秘傳、奧義）第一下打中後 2 格就能用閃避、瞬步中斷；沒打中則過八成可以（太早放行會連第一下都沒出就被取消）。中斷後近戰剩下的段數作廢（_cut＝1）；弓、鐵砲已經射出去的照常炸，只是不再補射（_cut＝2）；消耗與冷卻照算 */
  const isSk = a => !!(a && a.sk && a.kind !== 'ult' && a.sk.t !== '奧義' && a.chainK == null && !(a.mvx && a.mvx.hd));   /* mvx.hiden 不能用：時間軸做的武技也帶這個記號，秘傳看 mvx.hd */
  function canDodge() { if (canCancel(1)) return true; const a = H.act; if (a && G.BODY2 && G.BODY2.anyTime(a)) return true;   /* r3.848.0：連步（身法接身法）、身輕 10 級（出招中斷） */ return isSk(a) && H.t >= (a._h1 != null ? a._h1 + 2 : a.T * 0.8); }

  /* r3.832.0：標記「這一下是哪一招打的」（HITA）與「招式本身的命中」（HITN＝1，131 據此乘武器／武技校正；觸發特效、召喚物不乘） */
  function hitN(a, fn) { const pa = G.HITA; G.HITA = a; G.HITN = 1; try { fn(); } finally { G.HITA = pa; G.HITN = 0; } }
  G.hitN = hitN;

  /* 按鍵：atk 普攻｜c1–c3 招式（組合技）｜skA skB 技／特技｜m1 m2 身法｜ult 奧義 */
  const KEYS = ['c1', 'c2', 'c3', 'skA', 'skB', 'm1', 'm2', 'ult'];
  /* r3.804.0：招式耗氣（同一招式鍵第 1／2／3 招＝8／10／12，秘傳另耗 15；防禦類免費；不夠就不能出）。招式傷害 ×1.15 補償；招式／秘傳命中不回氣；附近沒敵人時每秒回 5 */
  const QI = G.MVQI = { cost: [8, 10, 12], hiden: 15, dmg: 1.15, need: (seg, mv) => { const c = (mv && mv.k === 'guard') || cheat('qi') ? 0 : QI.cost[seg] || 0; return G.GROW && G.GROW.mvCost ? G.GROW.mvCost(seg, c) : c; },
    short() { if (G.t - (QI._t || -999) > 50) { QI._t = G.t; G.UI.toast('「氣」不足'); } },
    mvHit() { const p = G.CMB2 && G.CMB2.curProj, a = G.HITA || (p && p.a) || H.act; return !!(a && (a.kind === 'ult' || a.chainK != null || (a.mvx && a.mvx.hd) || (a.sk && a.sk.t === '奧義'))); },   /* r3.832.0：奧義命中也不回氣，武技命中照回（時間軸武技也帶 hiden 記號，所以秘傳改看 hd）；看「是哪一招打的」（箭、延遲段打中時主角可能已經在做別的動作） */
    regen(rd) { if (G.t % 30 || rd.qi >= 100) return; const near = G.E.some(e => e && !e.ally && e.st !== 'dead' && e.hp > 0 && Math.abs(e.x - H.x) < 900); if (!near) rd.qi = Math.min(100, rd.qi + 2.5); } };
  G.heroStep = function () {
    if (G.LEON && G.LEON.CUR) return;
    if (G.TK && G.TK.KZ && G.TK.KZ.pos && !G.TK.KZ.hAI) return;   /* 天下爭霸：蒼真沒上場或倒下時不動；操作別的武將時由電腦操作（431） */   /* r3.126.0：里歐招式由 145 自己步進 */
    const IN = G.IN, W = G.WPN, R = G.RPG, rd = R.d(); let mx = IN.mx, my = IN.my; const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
    H.t++; QI.regen(rd); if (H.chainSt && H.chainSt.win > 0) H.chainSt.win--; if (H.inv > 0) H.inv--; if (H.recov > 0) H.recov--; for (const k in H.cd) if (H.cd[k] > 0) H.cd[k]--;
    if (cheat('qi')) rd.qi = 100;
    const free = H.st === 'idle' || H.st === 'walk', face = () => { if (Math.abs(mx) > 0.2) H.face = Math.sign(mx); };
    const wp = W.cur(), u = U();
    if (!u) { IN.atk = false; for (const k of KEYS) IN[k] = false; return; }
    const sl = W.slots(), CD = (k, t) => { H.cd[k] = cheat('nocd') ? 0 : t; };
    if (H.bodyBuf) { if (H.act && H.act.kind === 'hurt') H.bodyBuf = null; else if (--H.bodyBuf.t < 0) H.bodyBuf = null; else if (!H.act || canDodge()) { IN[H.bodyBuf.k] = true; H.bodyBuf = null; H.chainBuf = null; } }   /* r3.720.0：身法預輸入（最多 6 格；優先於招式緩衝） */
    if (H.chainBuf && (!H.act || canCancel(1))) { IN[H.chainBuf] = true; H.chainBuf = null; }   // 招式鍵連按緩衝：出招中按下，可取消時自動接下一段
    for (const key of KEYS) { if (!IN[key]) continue; IN[key] = false;
      if (key[0] === 'c' && H.act && !canCancel(1)) { H.chainBuf = key; continue; }   // r3.71.1：任何招式鍵在出招中按下都先緩衝（原本只緩衝同一鍵，接別的鍵會被吃掉）
      /* 身法 8 系：按下＝第一招；再按、按住、往後推＝系裡的其他招（342_body2） */
      if (key === 'm1' || key === 'm2') { if (G.BODY2 && !G.BODY2.press(key === 'm1' ? 0 : 1, free || canDodge()) && H.act && H.act.kind !== 'hurt') H.bodyBuf = { k: key, t: isSk(H.act) ? 12 : 6 }; continue; }   /* r3.832.0：武技中的預輸入 6 → 12 格 */
      if (!(free || canCancel(1))) continue;
      /* 招式（組合技） */
      const T4 = W.tk4 ? W.tk4() : null; if (T4 && (key === 'skB' || (key[0] === 'c' && !T4[key]))) continue;   /* 天下爭霸：4 技能鍵 */
      if (key[0] === 'c' && !T4) { const ci = +key[1] - 1, ch = W.chain(ci), cs = H.chainSt;   // 招式鍵：連按依序出第 1→2→3 段
        let seg = cs && cs.k === ci && cs.win > 0 && cs.i < 2 && ch[cs.i + 1] ? cs.i + 1 : 0;
        const mv = wp.MV[ch[seg]]; if (!mv) continue;
        if (!W.mvOk(mv)) continue;   /* r3.402.0：鍵已隱藏，不再跳提示 */
        const ck = 'k:' + ci; if (!seg && (H.cd[ck] || 0) > 0) continue; const qc = QI.need(seg, mv); if (rd.qi < qc) { QI.short(); continue; } face();   /* r3.804.0：招式耗氣，不夠就不能出 */
        if (startAct(mv.id, mv.k === 'guard' ? 'guard' : 'skill', { mult: (G.GROW ? G.GROW.mvMul() : 1) * (seg === 2 ? 1.2 : 1) * QI.dmg, chainK: ci, seg })) { rd.qi = Math.max(0, rd.qi - (G.GROW && G.GROW.mvPay ? G.GROW.mvPay(qc) : qc)); if (G.GROW && G.GROW.onMove) G.GROW.onMove(H.act, mv, seg, qc);
          if (G.SKB && G.SKB.get(W.curId(), mv.id)) G.SKB.start(H.act, mv, W.mvLv(mv));   // 招式：有行為表就走行為引擎（判定／三階）
          if (!seg) CD(ck, Math.round(W.chainCd(ci) * (G.GROW ? G.GROW.mvCdMul() : 1)));
          H.chainSt = { k: ci, i: seg, win: H.act.T + 45 }; }   // 收招後 0.5 秒內再按＝下一段；第 3 段 ×1.2
        continue; }
      /* 技 A／技 B／奧義 */
      const s = key === 'ult' ? W.ult() : T4 && T4[key] ? wp.SK[T4[key]] : wp.SK[sl[key === 'skA' ? 'A' : 'B']];
      if (!s) continue;
      const lv = W.lv(s.id); if (!lv) continue;
      if (s.t === '奧義') { if (rd.qi < 100) { G.UI.toast('「氣」尚未集滿'); continue; } }
      else if ((H.cd[s.id] || 0) > 0 && !(G.GROW && G.GROW.spareSk && G.GROW.spareSk(s.id, 0))) continue;   /* spareSk＝武技擴展 10 級多存的那一次 */
      face();
      const md = W.mods(s, lv);
      if (startAct(W.clipOf(s, lv), s.t === '奧義' ? 'ult' : 'skill', { mult: W.mult(s, lv), tier: W.tier(lv), sk: s, md, efx: specFx(wp, s), elem: W.elemFx(s) })) { if (s.t !== '奧義' && (H.cd[s.id] || 0) > 0 && G.GROW && G.GROW.spareSk) G.GROW.spareSk(s.id, 1);
        if (s.t === '奧義') rd.qi = 0; else CD(s.id, Math.round(W.cd(s) * 60 * (md.cdr ? 0.8 : 1) * (1 - G.BUFF.get('cdr') / 100)));
        const act0 = H.act; const viaBeh = G.SKB && G.SKB.start(H.act, s, lv); if (G.GROW) G.GROW.onSkill(act0, s, key);   // 15_skill：依招式說明的專屬行為
        if (!viaBeh && md.extra) addExtra(H.act, md.extra);
        H.inv = Math.max(H.inv, s.t === '奧義' ? Math.min(H.act.T, 40) : 6); }
    }
    /* 普攻連段。招式還沒收完就按的「斬」先記著（40 格內），收完馬上出——原本會被吃掉，按了沒反應 */
    if (H.atkBuf > 0) { if (H.act && H.act.kind === 'hurt') H.atkBuf = 0; else if (free && !H.act) { IN.atk = true; H.atkBuf = 0; } else H.atkBuf--; }
    if (IN.atk && H.act && H.st !== 'atk' && H.act.kind === 'skill' && !(H.toFinish && H.act.kind === 'guard')) H.atkBuf = 40;
    if (IN.atk) { if (H.st === 'atk') H.buf = true; else if (free || (H.toFinish && H.act && H.act.kind === 'guard')) { face(); H.combo = H.toFinish ? wp.combo.length - 1 : 0; H.toFinish = 0; H._ext = 0; startAct(wp.combo[H.combo], 'atk', { mult: 1 }); } }   // 交鋒返脈極意：反擊後直接接普攻第 4 段
    IN.atk = false;
    if (H.act) actStep(mx, my, wp);
    else {
      const moving = H.st === 'walk' ? m > 0.12 : m > 0.25, sp0 = 1 + ((R.S ? R.S.spd : 0) + (G.GROW ? G.GROW.spdBonus() : 0)) / 100;
      if (moving) { H.recov = 0; if (H.st !== 'walk') { H.st = 'walk'; H.t = 0; H.run = false; H.mvT = 0; }
        if (Math.abs(mx) > 0.3) H.face = Math.sign(mx);
        // 走→跑：持續推 RUN_MS 且推過半才跑；跑中推淺（<0.3）回走；反向急轉：煞車 0.12 秒（回走，計時退到 0.48 秒）
        const ux = mx / Math.max(m, .01), uy = my / Math.max(m, .01);
        if (H.run && H.ux !== undefined && ux * H.ux + uy * H.uy < -0.5) { H.run = false; H.ms = 0; H.mvT = (RUN_MS - 120) / TK; }
        H.ux = ux; H.uy = uy; H.mvT = (H.mvT || 0) + (m > 0.5 ? 1 : 0);
        const run = H.run ? m > 0.3 : H.mvT * TK >= RUN_MS;
        if (run !== H.run) { H.run = run; H.ms = 0; if (run) G.FX.push({ k: 'dust', x: H.x - H.face * 12, y: H.y, t: 0, life: 16 }); }
        const base = run ? 3.1 : 1.0,   /* r3.416.0：跑步步幅加大（2.75→3.1），跑步動作放慢 1.25 倍 */  k = Math.min(1, m) * base * sp0 * ((SC.def && SC.def.moveK) || 1);   /* r3.286.0：場景 moveK（內殿人物放大，步幅跟著放大） */ H.dist += k; H.ms += TK * Math.max(0.5, Math.min(1.3, k / base));
        const v9 = G.STAND.slide(mx / Math.max(m, .01) * k, my / Math.max(m, .01) * k * 0.7); tryMove(H, v9[0], v9[1]); }   /* r3.883.0：碰到站著的人順著旁邊滑過去（69_stand） */
      else { if (H.st !== 'idle') { H.st = 'idle'; H.t = 0; } H.ms += TK; H.mvT = 0; H.run = false; }
    }
    G.fieldStep(); G.SKB && G.SKB.step();
    if (H.hp <= 0 && !(G.heroDown && G.heroDown())) { H.hp = H.hpMax; G.UI.banner('再站起來一次'); G.SAVE.data.flags.downs = (G.SAVE.data.flags.downs || 0) + 1; }
  };
  /* 專屬特效：武器包裡名稱含招式代號者優先（居合 iai_fx、櫻 sakura_fx、奧義 ultimate_fx…） */
  function specFx(wp, s) { const u = U(); if (!u || !u.fx) return null; const stem = s.id.replace(/^(skill_|special_|ultimate_)/, '');
    if (s.t === '奧義') { const k = 'hero_' + wp.id + '_ultimate_fx'; if (u.fx[k]) return k; }
    for (const k in u.fx) if (k.indexOf('_' + stem + '_fx') >= 0) return k; return null; }
  /* 進化／極意「多段」：在最後一擊後追加同形狀的判定 */
  function addExtra(a, n) { if (!a.ev.length) return; const last = a.ev[a.ev.length - 1]; a.ev = a.ev.slice();
    for (let i = 1; i <= n; i++) a.ev.push(Object.assign({}, last, { at: Math.min(a.T - 1, last.at + 7 * i), damage: (last.damage || DMG0) * 0.7 })); }
  function actStep(mx, my, wp) {
    const a = H.act, c = a.c, t = H.t;
    if (a.kind === 'atk' && wp.id === 'yumi' && Math.hypot(mx, my) > 0.2) tryMove(H, mx * 0.6, my * 0.42);   // r3.143.0：和弓邊走邊射
    if (a.beh) G.SKB.tick(a, mx, my);
    else if (c && c.mv) { const [dist, f0, f1, i0, i1] = c.mv; if (t >= f0 && t < f1 && f1 > f0) tryMove(H, H.face * dist * K * (a.dm != null ? a.dm : 1) / (f1 - f0), my * 0.8); if (t >= i0 && t < i1) H.inv = Math.max(H.inv, 2); }
    else if (a.kind === 'dash') tryMove(H, H.face * (t < 12 ? 7.5 : 2), my * 1.5);
    if (a.kind === 'hurt') tryMove(H, -H.face * 1.2, 0);
    if (a.kind === 'guard') H.guard = t < a.T;   // 架勢：期間受擊自動格擋反擊
    if (a.kind === 'dash') { dashHit(); if (t % 3 === 0) ghost(); }
    if (a.kind === 'ult' && t && t % 4 === 0) ghost();   /* 第 0 格還是上一個動作的姿勢（刀橫著），不留殘影 */
    while (a.ei < a.ev.length && t >= a.ev[a.ei].at) { const ev = a.ev[a.ei++]; fire(ev, a, wp, a.ei === a.ev.length); }
    if (H.act !== a) return;
    if (a.kind === 'atk' && H.buf && H.combo + 1 < wp.combo.length && canCancel(0)) { nextCombo(mx, wp); return; }
    if (t >= a.T) { if (a.kind === 'atk' && H.buf && H.combo + 1 < wp.combo.length) { nextCombo(mx, wp); return; }
      if (a.sk && a.sk.id === 'sakura') G.spawnFx('hero_katana_sakura_fall', 0, H.x, H.y - G.HERO_H * 0.6 * SC.depth(H.y), H.face, SC.depth(H.y) * 2);
      H.lastFr = heroFrame(); H.lastN = a.name; H.recov = a.kind === 'atk' || a.kind === 'dodge' || a.kind === 'dash' ? 0 : 6;   // 招式收招：停在最後一格約 0.1 秒再回待機
      H.act = null; H.guard = false; H.st = 'idle'; H.t = 0; H.ms = 0; H.buf = false; }
  }
  function nextCombo(mx, wp) { const n = H.combo + 1; if (Math.abs(mx) > 0.2) H.face = Math.sign(mx);
    if (n === wp.combo.length - 1 && n >= 1 && !H._ext && G.RUNE && G.RUNE.kazeX && G.RUNE.kazeX()) { H._ext = 1; if (startAct(wp.combo[Math.max(0, n - 2)], 'atk', { mult: 1 })) return; }   /* r3.512.0：風刃＝多一段，重擊延到下一段 */
    if (startAct(wp.combo[n], 'atk', { mult: 1 })) H.combo = n; else { H.act = null; H.st = 'idle'; } }
  function ghost() { const u = U(), fr = heroFrame(); if (u && fr) G.FX.push({ k: 'ghost', u: u.key, fr, x: H.x, y: H.y, face: H.face, s: SC.depth(H.y) * G.WPN.actK(H.act && H.act.name), t: 0, life: 14 }); }

  /* ---------- 判定 ---------- */
  function fire(ev, a, wp, last) {
    const s = SC.depth(H.y), md = a.md || {}, mult = (ev.damage || DMG0) / DMG0 * a.mult * (a.sk && wp.id === 'staff' ? 1.2 : 1);
    const big = a.kind === 'atk' ? H.combo === wp.combo.length - 1 : last, area = (md.area || 1) * (G.GROW && G.GROW.rangeK ? G.GROW.rangeK(a) : 1);
    const bp = G.WPN.bladePt(), fxS = s * (a.kind === 'atk' ? 1.6 : 1.9) * Math.sqrt(area), fx0 = bp ? bp[0] : H.x + H.face * G.HERO_H * 0.45 * s, fy0 = bp ? bp[1] : H.y - G.HERO_H * 0.52 * s;
    if (G.WPN.onFire) G.WPN.onFire(ev, a, bp);
    if (!(a._pf && a._pf.has(ev)) && !(G.KTOWN && G.KTOWN(a))) { const sf = spawnFx(a.efx || ev.effect, a.efx ? 0 : a.tier, fx0, fy0, H.face, fxS); if (bp && sf) { sf.act = a; sf.fol = 1; } }   /* r3.316.0：207 已提早放出刀光就不重放 */
    if (G.HIMP) G.HIMP.onFire(ev, a);   // 刀光：刃線錨點，跟著刀身逐格移動（無資料才放胸前）
    if (a.elem && (last || a.ei === 1)) { const rr = (ev.reach || 50) * K * s * area; spawnFx(a.elem, 0, ev.shape === 'circle' || ev.shape === 'field' ? H.x : H.x + H.face * rr * 0.6, H.y - G.HERO_H * 0.45 * s, H.face, s * 1.6 * Math.sqrt(area)); }
    if (md.heal && last) H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.08);
    if (md.wave && last) G.PROJ.push({ x: H.x + H.face * 24 * s, y: H.y, h: 34 * s, vx: H.face * 9, vy: 0, left: G.HERO_H * 6, mult: mult * 0.8, big: true, pierce: 9, hits: [], face: H.face, img: 'skill_wind_blade_a', sc: 1.6 });
    if (ev.shape === 'buff') { H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.05); return; }
    if (ev.shape === 'projectile') { const n0 = G.PROJ.length, tag = () => { if (G.PROJTAG) G.PROJTAG(n0); };   /* 名物的箭、子彈（225）：標圖、追蹤 */ if (G.WPN.shoot && G.WPN.shoot(ev, a, mult, big)) return tag(); const ang = ev.angles && ev.angles.length ? ev.angles : [0], sp = (ev.speed || 6) * K;
      for (const an of ang) G.PROJ.push({ x: H.x + H.face * 20 * s, y: H.y, h: 34 * s, vx: H.face * Math.cos(an) * sp, vy: Math.sin(an) * sp * 0.5, left: (ev.range || ev.reach || 150) * K * area,
        mult, big, pierce: (wp.id === 'yumi' && a.kind !== 'atk') || wp.id === 'yari' || md.pierce ? 3 : 1, hits: [], face: H.face, stun: md.stun,
        img: wp.id === 'teppo' ? 'projectile_bullet_a' : wp.id === 'yumi' ? 'projectile_arrow_a' : wp.id === 'ono' ? 'projectile_stone_a' : 'projectile_release_a' });
      return tag(); }
    const reach = (ev.reach || 50) * K * s * area, wdt = Math.max(26, (ev.width || 6) * K * 3) * s * Math.sqrt(area);
    let any = 0;
    for (const e of G.E) { if (e.st === 'dead' || e.delay > 0) continue;
      const dx = (e.x - H.x) * H.face, dy = e.y - H.y, ad = Math.abs(dy), bx = G.bodyX(e); let ok;
      if (ev.shape === 'circle' || ev.shape === 'field') ok = Math.hypot(e.x - H.x - H.face * (ev.cx || 0) * G.HERO_H * s, dy * 1.8) < reach + 18 + bx;
      else if (ev.shape === 'line') ok = dx > -12 - bx && dx < reach + 22 + bx && ad < wdt + bx * 0.25;
      else ok = dx > -12 - bx && dx < reach + 22 + bx && ad < Math.max(30, reach * Math.sin(Math.min(1.5, (ev.arc || 1.2) / 2)) * 0.55) + bx * 0.25;
      if (!ok && a.kind === 'atk' && G.SLHIT) try { ok = G.SLHIT(e, a); } catch (x) {}   /* r3.643.0：普攻另外用刀光實際掃過的形狀判定（含屬性外圈） */
      if (ok) { any++; if (md.pull) e.x += (H.x + H.face * 30 - e.x) * 0.5; hitN(a, () => G.damageOni(e, mult, big, md.crit && last)); if (ev.kb) e.kb = H.face * ev.kb * G.HERO_H * s / 5 / (e.ratio || 1); if (md.stun && last) e.stun = 60; hitFx(e, wp); } }
    if (md.dot && last) G.FIELDS.push({ x: ev.shape === 'circle' || ev.shape === 'field' ? H.x : H.x + H.face * reach * 0.6, y: H.y, r: Math.max(50, reach * 0.7), t: 0, life: 180, mult: mult * 0.25, fx: a.elem || 'skill_fire_ground_a' });
    if (any) { G.hitstop = big ? 6 : 3; SC.shake = big ? 7 : 3; G.WPN.gainProf(1); if (G.HIMP) G.HIMP.onHit(a, big); if (G.CMB2 && G.CMB2.onHit) try { G.CMB2.onHit(a, big, any); } catch (x) {} }
  }
  /* 持續傷害區（極意：燃燒／流血／殘留…）：每 0.5 秒對範圍內敵人造成傷害 */
  G.FIELDS = [];
  G.fieldStep = function () { if (!G.FIELDS.length) return;
    for (const f of G.FIELDS) { f.t++; if (f.t % 30 === 0) { for (const e of G.E) if (e.st !== 'dead' && e.delay <= 0 && Math.hypot(e.x - f.x, (e.y - f.y) * 1.8) < f.r) G.damageOni(e, f.mult, false);
        if (f.t % 60 === 0) spawnFx(f.fx, 0, f.x, f.y - 14, 1, SC.depth(f.y) * 1.3); } }
    G.FIELDS = G.FIELDS.filter(f => f.t < f.life); };
  function dashHit() { const wp = G.WPN.cur();
    for (const e of G.E) { if (e.st === 'dead' || e.delay > 0 || H.hits.includes(e)) continue;
      if (Math.abs(e.x - H.x) < 34 && Math.abs(e.y - H.y) < 30) { H.hits.push(e); G.damageOni(e, 1.4, true); hitFx(e, wp); G.hitstop = 4; SC.shake = 5;
 } } }
  function hitFx(e, wp) { if (G.KTOWN && G.KTOWN(H.act) && G.SLASHFX && G.SLASHFX.genHit) { G.SLASHFX.genHit(e, 'mid'); return; }   /* r3.738.0：打刀交接元件接管的動作，命中用普攻同款屬性命中 */ const s = SC.depth(e.y); spawnFx(HITFX[wp.hitfx], 0, e.x - H.face * 6, e.y - G.HERO_H * 0.5 * e.ratio * s, H.face, s * 1.4);
    for (let i = 0; i < 4; i++) G.FX.push({ k: 'spark', x: e.x - H.face * 8, y: e.y - 50 * s, vx: H.face * (1 + Math.random() * 3), vy: -1 - Math.random() * 2.5, t: 0, life: 18 }); }
  /* 圖集特效：先找武器包，再找共用包；技能等級 3／5 換 evolved／master 版。特效格的錨點＝圖片中心 → 中心放在 (x,y) */
  function spawnFx(name, tier, x, y, face, s) {
    if (!name) return; if (tier && name.endsWith('_basic')) name = name.replace(/_basic$/, tier === 2 ? '_master' : '_evolved');
    const w = U(), fc = A.get('fx_common'); let u = null, r = null;
    if (w && w.fx && w.fx[name]) { u = w; r = w.fx[name]; } else if (fc && fc.fx[name]) { u = fc; r = fc.fx[name]; }
    if (!r) return; const life = Math.max(6, Math.round(A.dur(r) / TK));
    const f = { k: 'spr', u: u.key, r, x, y, face, s, t: 0, life }; G.FX.push(f); return f;
  }
  G.spawnFx = spawnFx;
  G.projStep = function () {
    if (!G.PROJ.length) return;
    for (const p of G.PROJ) {
      if (p.home) { let best = null, bd = 1e9; const tg = p.tgt; if (tg && tg.st !== 'dead' && tg.hp > 0 && !p.hits.includes(tg)) { best = tg; bd = -1; } else if (tg) p.tgt = null; if (!best) for (const e of G.E) { if (e.st === 'dead' || e.delay > 0 || p.hits.includes(e)) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; best = e; } }
        if (best) { const sp = p.sp0 || (p.sp0 = Math.hypot(p.vx, p.vy)) || 1, dx = best.x - p.x, dy = best.y - p.y, d = Math.hypot(dx, dy) || 1; p.vx += (dx / d * sp - p.vx) * 0.15; p.vy += (dy / d * sp - p.vy) * 0.15; const v = Math.hypot(p.vx, p.vy); if (v > 0.001) { p.vx *= sp / v; p.vy *= sp / v; } p.face = Math.sign(p.vx) || p.face; } }   /* r3.190.0：轉彎維持原速 */
      p.x += p.vx; p.y += p.vy; p.left -= Math.hypot(p.vx, p.vy);
      if (p.lob) p.arc = Math.sin(Math.max(0, 1 - p.left / p.d0) * Math.PI) * 40;
      if (p.x < 0 || p.x > SC.def.w || (!p.lob && !p.bomb && p.pierce < 9 && G.OBST && G.OBST.shot(p.x, p.y, p.h))) p.left = 0;   /* 石頭擋箭、擋子彈（24_obst） */
      for (const e of G.E) { if (p.left <= 0) break; if (e.st === 'dead' || e.delay > 0 || p.hits.includes(e)) continue;
        const bx = G.bodyX(e); if (Math.abs(e.x - p.x) < 22 + bx && Math.abs(e.y - p.y) < 26 + bx * 0.25) { p.hits.push(e); if (G.CMB2) G.CMB2.curProj = p;   /* r3.687.0：普攻射出的箭／子彈命中時，讓 330 知道是哪一招射的 */
          if (p.a && G.SKB) G.SKB.hitE(e, p.a, p.raw !== undefined ? p.raw : p.mult, { big: p.big, crit: p.crit, stun: p.stun, last: p.big, ign: p.ign }); else { hitN(p.a || H.act, () => G.damageOni(e, p.mult, p.big)); if (p.stun) e.stun = 60; }
          if (p.kb) e.kb = Math.sign(p.vx || p.face) * p.kb / (e.ratio || 1); hitFx(e, G.WPN.cur()); G.hitstop = 2; if (G.CMB2) { try { G.CMB2.onProj && G.CMB2.onProj(p, e); } catch (x) {} G.CMB2.curProj = null; }
          if (p.scatter) for (let k = -1; k <= 1; k++) G.PROJ.push({ x: p.x, y: p.y, h: p.h, vx: p.vx, vy: k * 2, left: 120, mult: p.mult * 0.5, raw: (p.raw || p.mult) * 0.5, a: p.a, big: false, pierce: 1, hits: [e], face: p.face, img: p.img, sc: 1.6 });
          if (p.hits.length >= p.pierce || p.bomb) p.left = 0; } }
      if (p.left <= 0 && p.ret && !p.back) { p.back = true; p.left = p.d0; p.vx = -p.vx; p.vy = -p.vy; p.hits = []; p.face = -p.face; }   // 迴旋：回程再打一次
      if (p.left <= 0 && p.bomb && !p.done) { p.done = true; G.spawnFx('skill_fire_rim_a', 0, p.x, p.y - p.h, 1, SC.depth(p.y) * 2.2 * p.bomb / (G.HERO_H * 1.2)); SC.shake = 6;
        for (const e of G.E) if (e.st !== 'dead' && e.delay <= 0 && Math.hypot(e.x - p.x, (e.y - p.y) * 1.8) < p.bomb + 16 && p.a && G.SKB) G.SKB.hitE(e, p.a, (p.raw || p.mult) * 0.8, { big: true, last: true, stun: p.stun });
        if (p.split) for (let k = 0; k < 3; k++) G.ZONES.push({ k: 'burst', x: p.x + (k - 1) * 40, y: p.y + (k - 1) * 10, r: G.HERO_H * 0.7, t: 0, life: 12 + k * 6, m: 0.6, a: p.a, fx: 'skill_fire_ball_b' }); }
    }
    G.PROJ = G.PROJ.filter(p => p.left > 0 || (p.ret && !p.back));
  };

  /* ---------- 主角繪製 ---------- */
  function heroFrame() {
    const a = H.act, ko = G.HKO(), kr = ko && KOR(U(), ko, ''); if (kr) return kr;
    if (a) { const nat = A.dur(a.r); if (a.animMs !== undefined) return A.frameAt(a.r, Math.max(0, Math.min(nat - 1, a.animMs)), nat);   /* r3.522.0：多段技可指定播放時間（每一輪從頭播一次動作） */ if (a.beh && a.T * TK > nat * 1.4) { const ms = (H.t * TK) % nat; return A.frameAt(a.r, ms, nat); } return A.frameAt(a.r, H.t * TK, a.T * TK); }   // 長時間招式：動畫循環
    if (H.recov > 0 && H.st === 'idle' && H.lastFr) return H.lastFr;
    const r = H.st === 'walk' ? (H.run ? REC('run') || REC('walk') : REC('walk')) : REC('idle'); return r ? A.frameAt(r, H.ms) : null;
  }
  G.heroFrame = heroFrame;
  const HK = 0.957;
  G.HVK = 1.047;   /* r3.743.0 主角待機實際畫面身高 ÷ HERO_H（實測 67／64）：給「以主角身高為 1」的人物比例用 */   /* r3.579.0：主角畫面高度＝小雪 ×1.1（原本 ×1.15）；判定單位 HERO_H 不動 */
  /* 身體轉動／壓低（招式設 H.act.bd＝[轉角（朝前翻為正）, 橫縮放, 直縮放]）：只轉人，影子不轉：G.BXF＝現在的轉法（m＝沒轉過的畫布、ap＝套上轉法、r＝轉角），00 A.draw 畫影子時先回到 m */
  const turnXf = (x, fy, k, b, f, fn) => { const pv = 0.45 * k; ctx.save(); const ap = () => { ctx.translate(x, fy); ctx.scale(b[1] || 1, b[2] || 1); if (b[0]) { ctx.translate(0, -pv); ctx.rotate(b[0] * f); ctx.translate(0, pv); } ctx.translate(-x, -fy); }; G.BXF = { m: G.GLR && G.GLR.cast ? ctx.getTransform() : null, ap, r: b[0] || 0 }; ap(); try { fn(); } finally { G.BXF = null; ctx.restore(); } };
  G.bodyXf = fn => { const a = H.act, b = a && a.bd, tl = b ? 0 : H._tl || 0; return b || tl ? turnXf(H.x, H.y - (H.hop || 0), G.HERO_H * SC.depth(H.y), b || [tl], b && H.face < 0 ? -1 : 1, fn) : fn(); };
  G.TILT = (o, z, h, fn) => o._tl ? turnXf(o.x, o.y - z, h, [o._tl], 1, fn) : fn();   /* 夥伴、盟友在空中斜著 */
  /* ---------- 被打飛（主角、夥伴、盟友、妖怪同一套） ----------
   * 擊退：受擊，然後站好。擊飛：空中受擊 → 落地躺下 → 爬起來。
   * G.KOP＝空中：受擊動作停在後仰那一格，身體往被打去的方向（o._koH）斜 20～45 度（每次被打高、每次被擊飛各抽一次，不會每隻都一樣），落地轉正。
   *   up＝正在空中、ht＝打中後幾格。回傳受擊動作放到哪裡（0～1），沒有＝null。斜的角度在 o._tl（順時針為正）
   * G.KOD＝落地：落地的地方把 o._koD 設成 G.t（只有離地超過 KOD.H 個身高才算擊飛）。4 格躺平、躺到第 10 格、再 16 格爬起來；fast＝玩家已經在推搖桿，馬上起身（8 格）。
   *   回傳 ['fall', 0～1] 或 ['getup', 0～1]，沒有＝null */
  const R2045 = () => (20 + Math.random() * 25) * Math.PI / 180;
  G.KOP = (o, up, ht) => { const t = G.t; if (up) { if (!o._up0) { o._up0 = t; o._tlA = R2045(); if (o._koH) o.face = -o._koH; } if (o._ndFly && o._tlF !== o._ndFly) { o._tlF = o._ndFly; o._tlA = R2045(); }   /* 面向打過來的那邊，倒的方向才是往後仰 */ o._upT = t; o._koD = 0; } else if (o._up0 && (o._koD || t - o._upT > 14)) o._up0 = 0;
    if ((up || o._tl) && o._tlT !== t) { const n = Math.max(1, Math.min(6, t - (o._tlT === undefined ? t - 1 : o._tlT))); o._tlT = t; const to = up ? (o._koH || Math.sign(o.x - H.x) || 1) * o._tlA : 0; o._tl = (o._tl || 0) + (to - (o._tl || 0)) * (1 - Math.pow(o._koD ? 0.5 : 0.8, n)); if (!up && Math.abs(o._tl) < 0.01) o._tl = 0; }
    return !o._up0 ? null : !up ? 0.45 + 0.54 * (t - o._upT) / 14 : ht < 6 ? 0.2 + 0.25 * ht / 6 : Math.min(0.45, (t - o._up0) * 0.05); };
  /* G.KOG＝擊退（沒離地）：還在往後滑就停在後仰那一格，停下來才把受擊放完、站好。sp＝現在滑多快、t＝打中後幾格、n＝停下後幾格放完 */
  G.KOG = (o, sp, t, n) => { if (sp > 0.6) o._kbE = G.t; const d = G.t - (o._kbE === undefined ? -99 : o._kbE); return d > n ? null : d > 0 ? 0.45 + 0.54 * d / n : Math.min(0.45, 0.2 + 0.06 * t); };
  G.KOD = (o, fast) => { if (!o._koD) return null; const t = G.t, D = G.KOD, dt = t - o._koD; if (dt <= 0) o._koP = 0;
    if (o._koT !== t) { const n = Math.max(1, Math.min(6, t - (o._koT || t))); o._koT = t; if (dt > (fast ? D.F : D.L + (o._koX || 0))) o._koP = Math.min(1, (o._koP || 0) + n / (fast ? 8 : D.R)); }
    if (o._koP >= 1 || dt > 180) { o._koD = o._koP = o._koX = 0; return null; } return dt < D.F ? ['fall', 0.6 + 0.4 * dt / D.F] : ['getup', o._koP || 0]; };
  Object.assign(G.KOD, { F: 4, L: 10, R: 16, T: 26, H: 0.6 });   /* F 躺平、L 躺到、R 爬起、T 全程（不能動的格數）、H 離地幾個身高以上才倒地 */
  /* 動作圖：受擊 hurt／倒地 fall、down、knockdown／爬起來 getup、rise（人物圖集本來就有畫；沒畫的把倒地倒著放）。p＝動作名前綴 */
  const KORA = { hurt: ['hit_heavy', 'hurt', 'hit_light', 'hit'], fall: ['knockdown', 'fall', 'down', 'death'], getup: ['getup', 'rise'] };
  const KOHF = (r, k, q) => { const h = G.DATA['204_yokai'].KOH[k], n = r.f.length; return h === undefined ? null : r.f[q <= 0.45 ? Math.round(q / 0.45 * h) : Math.min(n - 1, h + Math.round((q - 0.45) / 0.54 * (n - 1 - h)))]; };
  /* 人還在空中就先把倒地、爬起來那幾頁圖載好（圖分頁、用到才載），落地時不會慢一拍 */
  const KOL = (u, rs) => { if (u && u.pg && u.pages) for (const r of rs) if (r) for (const f of r.f) if (!u.imgs[f[7] || 0]) u.pg(f[7] || 0); };
  /* KOR.fl＝這一格要左右翻過來（往後飛、頭在後面；204 LYK） */
  const KOR = G.KOR = (u, ko, p) => { KOR.fl = false; if (!u || !ko) return null; const X = u.act, key = String(u.key).replace(/_\d$/, ''), get = k => { for (const n of KORA[k]) if (X[p + n]) return X[p + n]; return null; }; let r = get(ko[0]), q = ko[1]; if (!r && ko[0] === 'getup') { r = get('fall'); q = 1 - q; } if (!r) return null;
    if (ko[0] === 'hurt') { KOL(u, [get('fall'), get('getup')]); const fh = KOHF(r, key, q); if (fh) return fh; }   /* 停在後仰最明顯的那一格（204 KOH），落地才往後播 */
    const d = A.dur(r), fr = A.frameAt(r, Math.min(0.999, q) * d, d), b = ko[0] !== 'hurt' && G.DATA['204_yokai'].LYK[key], i = b ? r.f.indexOf(fr) : 0; if (b) KOR.fl = r === get('fall') ? i >= r.f.length - b[0] : i < b[1]; return fr; };
  G.HKO = () => { const a = H.act, hu = a && a.kind === 'hurt', ok = (!a || hu) && H.hp > 0 && !H.guard, up = H._koF > 0 && ok, q = G.KOP(H, up, hu ? H.t : 99); if (!ok) { H._koD = 0; return null; }
    if (up) return ['hurt', q]; const d = G.KOD(H, H.st === 'walk'); if (d) return d; const g = q !== null ? q : hu ? G.KOG(H, H._kbM || 0, H.t, 8) : null; return g !== null && (hu || H.st === 'idle') ? ['hurt', g] : null; };
  G.hopSh = () => 1 - 0.4 * Math.min(1, (H.hop || 0) / (G.HERO_H * SC.depth(H.y)));   /* 躍得越高影子越小 */
  /* ---------- 空手 ----------
   * 城鎮、安全區、說話、演戲時不拿武器（圖集 a/p/rest_<外觀>：待機、說話；武士另有空手跑）；六把武器共用一套。
   * 其他四套外觀跑步時武器本來就收著，跑步用原本的圖；慢走原本手上拿著武器，改用同一套跑步放慢（176 clipOf）。
   * 照舊拿武器的：場上有敵人、剛出過手 1.5 秒內、野外走動、練武場、攻寨、守城、天下爭霸。戰鬥中的跑步永遠用原本拿武器的圖。
   * 顏色、身高在做圖時就對齊各外觀原本的圖；跑步的快慢跟著實際移動距離走，腳不打滑。 */
  const REST = { SK: { samurai: 1, norse: 1, hoplite: 1, hunter: 1, dragon: 1 }, sc: '', last: -999, stay: 0, ph: 0, t: 0, x: 0, y: 0, ln: null, t0: 0, end: 0, ld: NaN };
  const foeOn = scr => { for (const e of G.E) if (e && !e.ally && !e.train && e.st !== 'dead' && e.hp > 0 && (!scr || !G.FOES_ONSCR || G.FOES_ONSCR(e))) return true; return false; };
  const restOn = () => restIf() && !!A.get(restKey());
  function restKey() { const sk = (G.GROW && G.GROW.jd && G.GROW.jd().skin) || 'samurai'; return REST.SK[sk] ? 'rest_' + sk : G.SKIN2 && G.SKIN2.IDS[sk] ? '' : 'rest_samurai'; }
  function restIf() { const d = SC.def, t = G.t; if (!d || G.mode !== 'play' || (G.TK && G.TK.LIVE && G.TK.LIVE.on)) return false; if (REST.sc !== SC.id) { REST.sc = SC.id; REST.last = -999; REST.stay = 0; }
    if (H.act || H.recov > 0 || H.guard || (H.hop || 0) > 1 || (H.st !== 'idle' && H.st !== 'walk')) { REST.last = t; REST.stay = 0; return false; }
    if ((G.TRAIN && G.TRAIN.on) || (G.CAMP && G.CAMP.on) || (G.HW && G.HW.fight)) return false;
    if (G.DLG.active() || (G.QSTAGE && G.QSTAGE.Z)) { if (foeOn(1)) { REST.last = t; REST.stay = 0; } else if (G.DLG.active() || t - REST.last > 90) REST.stay = 1; return !!REST.stay; }   /* 說話、演戲：畫面上沒有敵人就空手 */
    if (d.safe || d.town || /^(hub_|T_)/.test(SC.id || '')) { if (foeOn(0)) { REST.last = t; return false; } return t - REST.last > 90; }
    if (REST.stay && H.st === 'idle') return true; REST.stay = 0; return false; }   /* 野外說完話：站著就先不拿，一走動就拿起來 */
  function restDraw() { if (G.mode !== 'play' || (G.TK && G.TK.LIVE && G.TK.LIVE.on)) return false; const t = G.t, key = restKey(); if (!key) return false;
    const u = A.get(key); if (!u && !(Math.abs(t - REST.ld) < 300)) { REST.ld = t; A.load(key).catch(() => {}); }   /* 一進遊戲就先載好；圖還沒到＝先用原本的 */
    if (!restIf() || !u || (H.st === 'walk' && !u.act.run)) return false; const s = SC.depth(H.y), RN = u.act.run, dt = t - REST.t; let c = 'idle', ms = t * TK;
    if (dt > 0) { const v = dt > 6 ? 0 : Math.hypot(H.x - REST.x, H.y - REST.y) / dt / s; REST.ph += Math.min(dt, 6) * Math.max(0.1, Math.min(0.3, v / 16.2)) * (RN ? RN.f[0][6] : 0); REST.t = t; REST.x = H.x; REST.y = H.y; }
    if (H.st === 'walk') { c = 'run'; ms = REST.ph; }
    else { const D = G.DLG, L = D.active() && D.list[D.i]; REST.ph = 0;
      if (L && L.text && SC.speaker() === H) { if (REST.ln !== L) { REST.ln = L; REST.t0 = t; REST.end = 0; } const q = (t - REST.t0) * TK, T = A.dur(u.act.talk); if (D.shown < L.text.length) REST.end = Math.ceil((q + 1) / T) * T; if (q < REST.end) { c = 'talk'; ms = q; } } else REST.ln = null; }   /* 自己說話才比手勢；字跑完、這一輪手勢做完就放下 */
    shadow(H.x, H.y, 15 * s); A.draw(u, A.frameAt(u.act[c], ms), H.x, H.y, G.HERO_H * s / u.refH, H.face < 0, 1); return true; }
  G.REST = { on: restOn, draw: restDraw };   /* on＝現在是空手 */
  /* 開始說話、開始演出：大家先站好（原本對話一開，畫面就停在跑步、揮刀、跨步的那一格）。主角、夥伴、同行的人、小雪、路人都一樣；正在被叫過來、走去定點的人照走 */
  G.STANDALL = () => { const a = H.act; if (a && !a.cin && !a.mvx && /^(atk|skill|dodge|hurt|guard)$/.test(a.kind || '')) { H.act = null; H.guard = false; H.buf = false; H.recov = 0; H.hop = 0; H.st = 'idle'; H.t = H.ms = 0; } H._koF = H._tl = H._up0 = H._koD = 0;
    if (!H.act && H.st !== 'idle') { H.st = 'idle'; H.t = H.ms = 0; } H.run = false; H.mvT = 0;
    if (G.PARTY && G.PARTY.rest) G.PARTY.rest(); for (const s of (G.MALLY && G.MALLY.list) || []) { s.mv = 0; if (s.st === 'atk') { s.st = 'idle'; s.t = 0; } } for (const n of G.NPC || []) if (n && n.walking && !n._spk && !n._call) n.walking = false; if (G.AMB && G.AMB.rest) G.AMB.rest(); };
  G.drawHero = function () { if (G.ENDING && G.ENDING.noHero) return;   /* 結局演出：這一段主角不在場 */
    if (G.TK && G.TK.KZ && G.TK.KZ.pos && !G.TK.KZ.hAI) return;   /* 天下爭霸：蒼真沒上場或倒下時不畫 */
    if (restDraw()) return;
    const u = U(); if (!u) return; const s = SC.depth(H.y), fr = heroFrame(), lf = KOR.fl;
    const ko = G.HKO(), sc = G.HERO_H * HK * s / (u.refH || 130) * G.WPN.actK(ko ? ko[0] : H.act ? H.act.cn || H.act.name : H.recov > 0 && H.lastN ? H.lastN : H.st === 'walk' ? (H.run ? 'run' : 'walk') : 'idle');   // 每招尺寸校正
    const bob = !ko && !H.act && H.st === 'walk' && !H.run ? Math.abs(Math.sin(H.ms / 200 * Math.PI)) * 2.2 * s : 0;   // 走路上下起伏（每 2 格一步）
    shadow(H.x, H.y, 15 * s * G.hopSh());
    const blink = H.inv > 0 && H.st === 'hurt' && (G.t >> 2) % 2;
    const sk = !ko && !H.act && !(H.recov > 0) && (H.st === 'idle' || H.st === 'walk') && G.GROW && G.GROW.skinUnit();   // 職業外觀：目前只有待機／走路
    if (sk) { const r = sk.act[H.st === 'walk' ? 'walk' : 'idle'] || sk.act.idle; A.draw(sk, A.frameAt(r, H.ms), H.x, H.y - (H.hop || 0) - bob, G.HERO_H * HK * s / (sk.refH || 130), H.face < 0, blink ? 0.45 : 1); }
    else if (fr) G.bodyXf(() => A.draw(u, fr, H.x, H.y - (H.hop || 0) - bob, sc, (H.face < 0) !== !!(ko && lf), blink ? 0.45 : 1));
  };

  /* ---------- 敵人（多種妖怪；赤鬼用舊圖集） ---------- */
  const SZ = { '微': 0.8, '小': 0.9, '人': 1, '大': 1.35, '巨': 1.6 }, SZX = { yokyubi: 1.1, kitsunebi: 1.1, hihi: 1.0 }   /* r3.225.0：狒狒改成一般人大小（原本算大型 1.35） */, CL = {};
  const CLS = { '微': 'chochin akachochin onichochin kitsunebi kogumo kodama', '小': 'inugami nozuchi gaki karakasa kinkasa hitotsume bamboo itsumade enemy_raiju kumohei ittan yamawaro yokyubi nekomata ubume enemy_ningyo', '大': 'akaoni kurooni aooni kioni midorioni shirooni yoioni ushioni kanakuma hoshikuma torakuma kumadoji hihi nue kasha mizuchi wani jorogumo wanyudo muraiju', '巨': 'umibozu oumibozu nurikabe' };
  for (const c in CLS) for (const t of CLS[c].split(' ')) CL[t] = c;
  const YK = () => G.YK && G.YK.ready ? G.YK : null;   /* r3.314.0：新版妖怪圖的體型、大小改看 204_yokai 編號表 */
  const cls = t => (YK() && YK().cls(t)) || CL[t] || '人';
  const ratio = t => (YK() && YK().ratio(t)) || SZX[t] || (G.ENEMY_IDX && G.ENEMY_IDX[t] && G.ENEMY_IDX[t].ratio) || SZ[cls(t)];   /* r3.362.0：外傳北歐怪在 enemies.json 自帶 ratio */
  G.EHP = 2.5;   /* r3.51.0：一般妖怪血量 ×2.5（同等級普攻約 7～12 下） */
  /* r3.450.0：等級成長曲線（敵人、合戰士兵、英靈共用）。生命：100 級前每級 +30、之後每級 +15，再 ×(1+0.002×min(L,100))；
     攻擊：(10+4(L−1)) × mA，mA 在 10 級起每級 +3%、100 級封頂 ×2.3，100 級後每級 −0.003、最低 ×1.6；防禦：100 級前 2L，之後每級 +1 */
  G.LVS = { hp: L => (L <= 100 ? 70 + 30 * (L - 1) : 3040 + 15 * (L - 100)) * (1 + 0.002 * Math.min(L, 100)),
    mA: L => L <= 100 ? Math.max(1, Math.min(2.3, 1 + 0.03 * (L - 10))) : Math.max(1.6, 2.3 - 0.003 * (L - 100)),
    atk: L => (10 + 4 * (L - 1)) * G.LVS.mA(L), def: L => L <= 100 ? 2 * L : 200 + (L - 100) };
  /* r3.49.0：圖集內個別動作畫得比走路小／大（實測身形比例），出手、受擊時大小不跳 */
  const KFIX = { kageyumi: { attack: 0.78 } };   /* r3.265.0：拿掉塗壁、僧兵、忍者、貓又的手動倍率——出手／受擊時會突然變大（塗壁 ×1.4、僧兵受擊 ×1.3）。改由 90_fix 依各動作實際身形自動對齊；只留影弓（自動判不到） */
  /* r3.298.1：新版士兵的放箭點／槍口（enemies.json shot：相對腳底的位移與出手時間比例）→ 世界座標 [x, y, 離地高, 時間比例] */
  G.shotXY = (type, x, y, face, ratio) => { const u = G.enemyUnit(type), sh = u && u.shot; if (!sh) return null; const sc = G.HERO_H * (ratio || 1) * SC.depth(y) / (u.vm || u.refE || 140); return [x + (face < 0 ? -1 : 1) * sh.dx * sc, y - sh.dy * sc, sh.dy * sc, sh.t]; };
  G.enemyUnit = type => { const u = A.get('e_' + type); if (u && !u._kf && u.act) { u._kf = 1; const F = u.v2 ? null : KFIX[type]; if (F) for (const n in F) if (u.act[n]) u.act[n].k = (u.act[n].k || 1) * F[n]; } return u; };
  /* r3.49.0：身體超出一般人形的半寬（像素）。依走路圖實際寬度×體型；一般人形＝0，塗壁／海坊主等巨大妖怪才有值 */
  G.bodyX = e => { if (!e || e.bb) return 0; const u = G.enemyUnit(e.type); let hw = 0.42;
    if (u) { if (u._hw === undefined) { const w = u.act.walk || u.act.idle, f = w && w.f[0]; u._hw = f ? f[2] * (f[8] || 1) / (u.vm || u.refE || 140) / 2 : 0.42; } hw = u._hw; }
    return Math.max(0, hw * (e.ratio || 1) * 0.85 - 0.3) * G.HERO_H * SC.depth(e.y); };
  /* r3.566：一般敵人（spawnOni 出來的：野外、事件、任務波次、精英）血量 ×0.65、攻擊 ×1.4——雜兵約 3～5 下倒、被打一下約 6～9%；頭目、合戰、友軍不受影響 */
  const FOE_HPK = 0.65, FOE_ATKK = 1.4;
  G.spawnOni = (x, y, delay, lv, type) => { lv = lv || G.SC.def.lv || 1;
    /* r3.322.0：隨機出怪只從本圖清單抽（拿掉 30% 固定赤鬼）；指定的妖怪圖還沒載好 → 先補載，這次改抽本圖已載好的，都沒有才用赤鬼 */
    const Lf = () => (G.SC.def.foes || []).filter(t => G.enemyUnit(t)), pk = L => L[Math.floor(Math.random() * L.length)];
    if (!type) { const L = Lf(); type = L.length ? pk(L) : 'akaoni'; }
    if (!G.enemyUnit(type)) { if (G.ASSET && G.ASSET.enemies) G.ASSET.enemies([type]); const L = Lf(); type = L.length ? pk(L) : 'akaoni'; }
    const r = ratio(type), c = cls(type), sm = c === '微' || c === '小', bg = c === '大' || c === '巨', hp = Math.round(G.LVS.hp(lv) * G.EHP * (bg ? 1.2 : sm ? 0.7 : 1) * FOE_HPK);
    const e = { type, ratio: r, r0: r, sm, x, y, lv, atk: Math.round(G.LVS.atk(lv) * FOE_ATKK), def: G.LVS.def(lv), face: x > G.H.x ? -1 : 1, st: 'walk', t: 0, hp, hpMax: hp, delay: delay || 0, flash: 0, kb: 0, atkHit: false, alpha: 1, cd: 60 + Math.random() * 60, ph: Math.random() * 1000, atkMs: 966 };
    G.E.push(e); return e; };
  /* r3.94.0：傷害乘區登記。增傷（inc，上限 +300%）、易傷破甲（vul，上限 +60%）由各模組 add／vuln，本體算一次後歸零。
     觸發閘 PROC(key, cd, e)：同一次出手（H.act）同一 key 只觸發 1 次；cd＝內部冷卻（格），給 e＝每個目標各自計。 */
  G.DZ = { inc: 0, vul: 0, cap: 3, vcap: 0.6, add(x) { if (x) this.inc += x; }, vuln(x) { if (x) this.vul += x; }, reset() { this.inc = 0; this.vul = 0; } };
  const PCD = {};
  G.PROC = function (key, cd, e) { const a = H.act, kk = e ? key + '#' : key;
    if (a) { const s = a._pr || (a._pr = new Set()), id = e ? kk + (e._pid || (e._pid = ++G.PROC.n)) : kk; if (s.has(id)) return false; s.add(id); }
    const box = e ? (e._pc || (e._pc = {})) : PCD; if ((box[key] || -1e9) > G.t) return false; box[key] = G.t + (cd || 0); return true; };
  G.PROC.n = 0;
  /* r3.105.0：傷害數字 1 萬以上顯示「萬」（1.2萬、35萬；1 億以上「億」） */
  G.fmtN = v => typeof v !== 'number' ? v : Math.abs(v) < 1e4 ? Math.round(v) :   /* r3.784.0：小數（倍率算出來的）一律四捨五入 */ Math.abs(v) >= 1e8 ? (v / 1e8).toFixed(Math.abs(v) < 1e9 ? 1 : 0).replace(/\.0$/, '') + '億' : (v / 1e4).toFixed(Math.abs(v) < 1e5 ? 1 : 0).replace(/\.0$/, '') + '萬';
  /* r3.835.0：追加傷害（靈紋、勾玉、地面持續、流血）——不是武器本身砍中，不觸發停格。各處停格都用這個判斷（原本地上的火每跳一次就再凍住畫面一次） */
  G.EXTD = opt => !!(opt && (opt.rune || opt.mg || opt.dot)) || !!G._bleedTick;
  G.damageOni = function (e, mult, big, forceCrit, opt) {
    if (e.st === 'dead') return;
    const pa = opt && opt.party, S0 = G.RPG.S, S = pa ? { atk: opt.atk === undefined ? S0.atk * 0.55 : opt.atk, crit: opt.crit === undefined ? 5 : opt.crit, critD: opt.critD === undefined ? 150 : opt.critD, ls: 0 } : S0,   /* 劇情裡幫忙的人沒寫攻擊力時，用主角的一半多一點（原本會算成「不是數字」，敵人打不死也不會倒） */
      BF = pa ? null : G.BUFF, nc = BF ? BF.get('nextCrit') : 0, db = e.db || {};
    const crit = forceCrit || Math.random() * 100 < S.crit + (BF ? BF.get('crit') : 0) + nc + (!pa && G.GROW && G.GROW.backCrit ? G.GROW.backCrit(e) : 0); if (nc) BF.t.nextCrit = 0;
    const Z = G.DZ, inc = Math.min(Z.cap, Z.inc), vu = Math.min(Z.vcap, ((db.vuln || 0) + (db.mark || 0)) / 100 + Z.vul); Z.inc = 0; Z.vul = 0;   // r3.94.0：5 區（攻擊／招式／增傷／會心／易傷），同區相加
    const def = e.def * (1 - ((opt && opt.ign) || 0) / 100) * (1 - (db.def || 0) / 100), up = (BF && BF.get('atk') ? (100 + (S._atkP || 0) + BF.get('atk')) / (100 + (S._atkP || 0)) : 1) * (1 + inc) * (1 + vu);
    const d = cheat('kill') ? Math.ceil(e.hp2 > 0 && e.hp >= 1e9 ? e.hp2 : e.hp) : Math.max(1, Math.round(S.atk * mult * up * (1 - def / (def + 80)) * (crit ? (S.critD + (BF ? BF.get('critD') : 0)) / 100 : 1) * (0.92 + Math.random() * 0.16)));
    /* 秒殺：八岐的蛇頭、茨木的鬼腕，hp 只是占位的十億，真正的血在 hp2。照 hp 扣會被當成小怪打死（掉錢掉裝備，本體不扣血），保險又把頭救回來 → 永遠打不完 */
    if (BF && BF.get('ls')) H.hp = Math.min(H.hpMax, H.hp + d * BF.get('ls') / 100);
    if (!pa && !(opt && (opt.rune || opt.dot || opt.mg)) && !G._bleedTick) { const a1 = G.HITA || H.act; if (a1 && a1 === H.act && a1._h1 == null) a1._h1 = H.t; }
    const rd = G.RPG.d(); if (!pa) { if (!QI.mvHit()) rd.qi = Math.min(100, rd.qi + (big ? 5 : 3));   /* r3.804.0：招式／秘傳命中不回氣 */ H.lastHit = e; if (G.PARTY) { G.PARTY.threat(e, 'hero', d); if (big) G.PARTY.onHeroBig(e); } }
    if (S.ls > 0) H.hp = Math.min(H.hpMax, H.hp + d * S.ls / 100);
    if (e.capD) e.hp -= Math.min(e.minD && !pa ? Math.max(d, e.hpMax * e.minD) : e.hOnly && pa ? 0 : d, e.hpMax * e.capD); else e.hp -= d; e.flash = 8;   /* capD：門、牆、鑼——每一下最多扣這麼多；minD：主角每一下至少扣這麼多；hOnly：只有主角打得動 */ e.kb = (pa ? pa.face : H.face) * (big ? 7 : 3.5) / e.ratio;
    if (e.spare && e.hp < 1) e.hp = 1;   /* r3.849.0：spare＝打到肯走就好，不會死（356 S.drive） */
    if (!(e.st === 'atk' && !big)) { e.st = 'hurt'; e.t = 0; }
    G.NUMS.push({ x: e.x, y: e.y - G.HERO_H * e.ratio * SC.depth(e.y) - 6, v: d, crit, t: 0 });
    if (e.hp <= 0 && e.st !== 'dead') { e.st = 'dead'; e.t = 0; G.RPG.onKill(e); G.STORY.onKill(e); }
  };
  function eRec(e, a, b, c, d) { const u = e.au || G.enemyUnit(e.type); if (!u) return null; const X = u.act; return X[a] || (b && X[b]) || (c && X[c]) || (d && X[d]) || null; }
  /* 頭目等外部招式打到主角：atk＝攻擊力（已乘倍率）；回傳是否命中 */
  G.DEFK = () => 60 + 9 * ((G.RPG && G.RPG.d().lv || 1) - 1);   // r3.53.0：防禦常數隨主角等級成長（原固定 60，後期幾乎不掉血）
  /* r3.277.2：同一格被幾隻同時打中，最多算 3 下（原本第一下之後全被無敵擋掉，圍攻只掉一下） */
  const iOK = () => H.inv <= 0 || (H._iT === G.t && (H._iN || 0) < 3), iMark = () => { if (H._iT === G.t) H._iN = (H._iN || 0) + 1; else { H._iT = G.t; H._iN = 1; } };
  G.hurtHero = function (atk, srcX) {
    if (G.BODY2 && !G.PRJ && G.BODY2.air()) return false;   /* r3.848.0：跳在空中，地上的招打不到；箭和彈照樣會中 */
    if (G.FOEHIT && H.hp > 0) G.FOEHIT(null, srcX);   /* r3.720.0：招式／飛行道具真的打到主角位置 */
    if (!iOK() || H.hp <= 0) return false; iMark();
    const df = G.RPG.S.def, dr = G.BUFF ? G.BUFF.get('dr') : 0, fr = Math.sign(srcX - H.x) === H.face, gd = H.guard && fr; if (gd && H.act && H.act.bx && G.BODY2.blocked(srcX)) { H.inv = Math.max(H.inv, 10); return false; }
    let d = Math.max(1, Math.round(atk * (1 - df / (df + G.DEFK())) * (1 - dr / 100) * (0.9 + Math.random() * 0.2) * (gd ? 0.3 : 1)));
    if (G.GROW) { G.GROW.srcX = srcX; d = G.GROW.taken(d, null); } if (G.PARTY) { d = G.PARTY.heroTaken(d, null); if (d <= 0) { H.inv = 30; return true; } } d = Math.max(1, Math.round(d));   /* r3.784.0：減傷倍率後取整數 */ H.hp = lose(d); H.inv = G.BOSS && G.BOSS.enc && !G.BOSS.enc.done ? 40 : 14; if (G.GROW) G.GROW.onHurt(d, null); G.AU && G.AU.sfx('hurt');
    if (gd) G.spawnFx('feedback_guard_a', 0, H.x + H.face * 12, H.y - G.HERO_H * 0.55 * SC.depth(H.y), H.face, SC.depth(H.y) * 1.4);
    else if (!(G.BUFF && G.BUFF.get('armor')) && !(G.GROW && G.GROW.armor()) && !(G.PARTY && G.PARTY.armorT > 0)) { H.face = Math.sign(srcX - H.x) || H.face; if (!startAct('hurt', 'hurt')) { H.act = null; H.st = 'idle'; } }
    G.NUMS.push({ x: H.x, y: H.y - G.HERO_H * SC.depth(H.y) - 6, v: d, hurt: true, t: 0 }); if (gd || !(G.REACT && G.REACT(srcX))) G.hitstop = Math.max(G.hitstop | 0, 4); G.flash = 6; return true;
  };
  /* r3.557：怪物被打到「開著的出入口」前（主角追過去會換圖）→ 傳送回地圖中間。只處理 2 秒內被打過的怪（不動從邊上進場的波次）；頭目、合戰不處理 */
  function exitGuard(e) { if (e.flash > 0) e._lh = G.t; if (!(G.t - (e._lh || -1e9) < 120) || (G.t + (e.idx || 0)) % 6) return;
    const d = SC.def; if (!d || !d.portals || e.ally || e.allyU || SC.trans || (G.WARLITE && G.WARLITE())) return;   /* r3.596.0：頭目也送回中間 */ const k = G.HERO_H * SC.depth(e.y) * 1.5;
    for (const p of d.portals) { if (SC.lock[p.id] || !G.D.scenes[p.to]) continue; let near = false;
      if (p.rect) { const [x0, y0, x1, y1] = p.rect; near = e.x > x0 - k && e.x < x1 + k && e.y > y0 - k && e.y < y1 + k; }
      else if (p.line) { const [[lx, ya], [, yb]] = p.line; near = e.y >= Math.min(ya, yb) - k && e.y <= Math.max(ya, yb) + k && (p.id === 'west' ? e.x < lx + 22 + k : e.x > lx - 22 - k); }
      if (!near) continue;
      const n = d.nodes && d.nodes.center, b = n || [d.w / 2, d.h * 0.66], q = (SC.snap && (SC.snap(b[0] + (Math.random() - 0.5) * 160, b[1] + (Math.random() - 0.5) * 60, 'open', 260) || SC.snap(b[0], b[1], 'walk', 300))) || null; if (!q) return;
      if (G.VX && G.VX.smoke) { try { G.VX.smoke({ x: e.x, y: e.y, n: 4 }); } catch (x) {} } e.x = q[0]; e.y = q[1]; e.kb = 0; if (G.VX && G.VX.smoke) { try { G.VX.smoke({ x: e.x, y: e.y, n: 4 }); } catch (x) {} } return; } }
  /* r3.564：野外有名字的 NPC（旅人、行商、任務要找的人；城鎮、安全區、動物、事件自己的人、跟隨者不算） */
  G.fieldNpcs = function () { const d = SC.def, id = SC.id || ''; if (!d || d.safe || d.town || /^(hub_|T_)/.test(id)) return [];
    return G.NPC.filter(n => n && n.name && !n.an && !(n.u && /^n_a_/.test(n.u)) && !n.prop && !n.k && !n._evc && !n.ally && !n.allyU && !n.hwAlly && !n.follow && !n.keep && !n.gone && n.x > -999).concat(((G.QST && G.QST.marks) || []).filter(m => m.q && !m.n && m.x > -900)); };   /* r3.884.0：任務要調查的點也算：怪不生在旁邊，走進來會繞開 */
  /* r3.564：NPC 保護區——2 秒內沒被打的怪走進 NPC 周圍 370 內，推回 400 外（67_cast 的 NPC 躲避半徑是 300／360，推到外面 NPC 才回得來；NPC 不會因為怪而一直躲起來、任務點得到） */
  function npcGuard(e) { if ((G.t + (e.idx || 0) * 3) % 6 || e.boss || e.bb || e.ev || e.qid || e.ally || e.train || G.t - (e._lh || -1e9) < 120) return;
    const H = G.H, L = G.fieldNpcs().filter(q => !q.roam && Math.hypot(H.x - q.x, (H.y - q.y) * 1.3) >= 400)   /* roam：會自己跑開，不用把怪移走 */, dz =   /* 主角自己在 NPC 旁邊打（400 內）就不推，照原本規則 NPC 先躲 */ (x, y) => L.some(q => Math.hypot(x - q.x, (y - q.y) * 1.3) < 370); if (!L.length || !dz(e.x, e.y)) return;
    const q = L.reduce((a, b) => Math.hypot(e.x - a.x, e.y - a.y) < Math.hypot(e.x - b.x, e.y - b.y) ? a : b), a0 = Math.atan2((e.y - q.y) * 1.3, e.x - q.x);
    for (const R of [400, 480, 600]) for (let k = 0; k < 8; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 4, nx = q.x + Math.cos(a) * R, ny = q.y + Math.sin(a) * R / 1.3;   /* 先往原方向推，不行再轉角度；要避開所有 NPC 的保護區 */
      if (SC.walkable(nx, ny) && !dz(nx, ny)) { e.x = nx; e.y = ny; e.kb = 0; return; } } }
  /* r3.627.0：頭目／小頭目貼著地圖外框（含角落）連續 1.5 秒 → 傳送回地圖中間。
     原本只有 exitGuard（只看「開著的出入口」），三女神那種沒出口的角落、邊緣完全不處理 → 一直卡在角落。
     出招中先等招式放完；連續 4 秒都在出招就直接收招傳送。固定位置的頭目（八岐本體、耶夢加得、無敵演出中）不動。 */
  const EDGE_SKIP = { orochi: 1, gd_jorm: 1 };
  function edgeGuard(e) { if ((G.t + (e.idx || 0)) % 6) return; if (!(e.bb || e.boss) || e.ally || e.allyU || e.head || e.doll || e._rg || e.inv > 999 || e.noEdge || SC.trans || (G.WARLITE && G.WARLITE())) return;
    if (e.enc && EDGE_SKIP[e.enc.id]) return; const d = SC.def; if (!d || !d.outer || !G.inPoly) { return; }
    const k = G.HERO_H * SC.depth(e.y), mx = Math.max(110, k * 1.7), my = Math.max(34, k * 0.5), io = (x, y) => G.inPoly(x, y, d.outer);
    if (io(e.x + mx, e.y) && io(e.x - mx, e.y) && io(e.x, e.y + my) && io(e.x, e.y - my)) { e._edgeT = 0; return; }
    e._edgeT = (e._edgeT || 0) + 6; if (e._edgeT < 90 || (e.mv && e._edgeT < 240)) return;
    if (e.mv && G.BOSS && G.BOSS.api && e.enc) { try { G.BOSS.api.end(e); } catch (x) { e.mv = null; } }
    const c = (d.nodes && d.nodes.center) || [d.w / 2, (SC.y0 + SC.y1) / 2], side = Math.sign(c[0] - G.H.x) || 1, tx = Math.abs(G.H.x - c[0]) < k * 1.5 ? c[0] + side * k * 1.8 : c[0];
    const q = (SC.snap && (SC.snap(tx, c[1], 'open', 300) || SC.snap(tx, c[1], 'walk', 400))) || null; if (!q) return;
    if (G.VX && G.VX.smoke) { try { G.VX.smoke({ x: e.x, y: e.y, n: 5 }); } catch (x) {} } e.x = q[0]; e.y = q[1]; e.kb = 0; e._edgeT = 0; e.face = Math.sign(G.H.x - e.x) || e.face;
    if (G.VX && G.VX.smoke) { try { G.VX.smoke({ x: e.x, y: e.y, n: 5 }); } catch (x) {} } }
  G.EGUARD = e => { if (e && e.st !== 'dead' && !(e.delay > 0) && e.hp > 0) { exitGuard(e); edgeGuard(e); npcGuard(e); } };   /* r3.564：由 285_slots 最外層的 oniStep 每格呼叫（139 等會整個接管移動，基底不一定跑得到） */
  /* 妖怪被打退的位移（一般走路、遠程、站著發呆都用這個）；撞到障礙物停下來（24_obst） */
  G.KBX = e => { if (!e.kb) return; const nx = e.x + e.kb; if (G.OBST && G.OBST.slam(e, nx)) return; if (SC.walkable(nx, e.y)) { e.x = nx; if (G.MAPFX) G.MAPFX.skid(e, e.kb, e.ratio); }   /* 往後滑：拖出煙塵 */ e.kb *= 0.8; if (Math.abs(e.kb) < 0.2) e.kb = 0; };
  G.oniStep = function (e) {
    if (e.r0 && e.ratio > e.r0 * 1.35) e.ratio = e.r0 * 1.35;   /* r3.265.0：精英放大只算一次（各處精英化各乘 1.12～1.3，疊在同一隻上會越變越大）→ 上限＝原本體型 ×1.35 */
    if (e.delay > 0) { e.delay--; return; }
    e.t++; if (e.flash > 0) e.flash--;
    G.KBX(e);
    if (e.st === 'dead') { if (e.dHold === undefined) { const r = eRec(e, 'death', 'fall'); e.dHold = r ? Math.min(60, A.dur(r) / TK) : 0; } e.alpha = Math.max(0, 1 - Math.max(0, e.t - e.dHold) / 30); return; }   /* r3.234.0：倒地停留改用 e.dHold（原本和攻擊命中停格共用 e.hold＝200，出過手的妖怪死後要等 3 秒多才淡出）；最多停 1 秒、淡出 0.5 秒 */
    if (e.st === 'hurt') { if (e.t > 20) { e.st = 'walk'; e.t = 0; } return;   /* r3.315.0：16 → 20 格，新圖受擊動作（後仰＋回正）整段播得完 */ }
    G.enemyDebStep && G.enemyDebStep(e);
    if (e.stun > 0) { e.stun--; return; }   // 暈眩／定身
    const T = G.PARTY && (G.PARTY.list.length || (G.DECOY && G.DECOY()) || (G.SUPT && G.SUPT().length) || (G.QLURE && G.QLURE(e))) ? G.PARTY.targetOf(e) : H,   /* r3.796.0：QLURE＝任務要保護的對象 */ dx = T.x - e.x, dy = T.y - e.y, rr = e.ratio / 1.38, bx = G.bodyX(e), reach = Math.max(54, 104 * Math.min(rr, 1.05)) + bx;   /* r3.49.0：出手距離＝一般距離＋身體寬度 */
    if (bx > 2 && H.hp > 0) { const ox = H.x - e.x, oy = Math.abs(H.y - e.y), lim = bx + 0.45 * G.HERO_H * SC.depth(e.y);   /* r3.49.0：主角不能走進大型妖怪身體裡，輕推到身體外 */
      if (oy < 16 + bx * 0.2 && Math.abs(ox) < lim) { const sg = Math.sign(ox) || -e.face, px = Math.min(6, lim - Math.abs(ox)); if (SC.walkable(H.x + sg * px, H.y)) H.x += sg * px; } }
    if (e.st === 'walk') {
      if (Math.abs(dx) > 4) e.face = Math.sign(dx);
      e.cd--;
      if (Math.abs(dx) < reach - 14 && Math.abs(dy) < 26 && e.cd <= 0 && (!G.SLOT || G.SLOT.ok(e, T, false))) { e.st = 'atk'; e.t = 0; e.atkHit = false; e.hold = 0; const r = eRec(e, 'attack', 'atk'); e.atkMs = Math.max(550, (r ? Math.max(600, A.dur(r)) : 966) * 1.45 * (e._cwu || 1)); return; }   /* r3.807.0：最短 0.55 秒（難度加快後仍看得到動作） */   /* r3.564：2.1 → 1.45（判定提早約三成，雜兵約 0.45～0.7 秒出手；各難度的快慢倍率照舊乘上去） */   /* r3.214.0：普攻起手再放慢（1.6 → 2.1 倍，最短約 0.6 秒才判定）；地面預警拿掉後，原本的時間來不及看動作閃 */   // r3.20.3：出手放慢 1.6 倍（預警後約 0.5～0.8 秒才判定，可閃避）
      const sp = (e.sm ? 1.25 : 1.05) /* r3.295.0 緩速改由 197_slow 整體放慢 */; let mx = Math.abs(dx) > reach * 0.68 ? Math.sign(dx) * sp : 0, my = Math.abs(dy) > 6 ? Math.sign(dy) * sp * 0.6 : 0;
      tryMove(e, mx, my);
    } else if (e.st === 'atk') {
      const ms = e.t * TK, hitMs = e.atkMs * 0.48;
      if (!e.atkHit && ms >= hitMs) { e.atkHit = true; e.hm = ms; { const fx = (T.x - e.x) * e.face, hd = fx > -10 && fx < reach && Math.abs(T.y - e.y) < 30 ? 200 : 70; e.hold = hd; e.atkMs += hd; }   /* r3.221.0：命中那一格停 0.2 秒再收招；r3.832.0：揮空只停 0.07 秒 */ SC.shake = 3 + 2 * rr; if (G.SFX) G.SFX.land(e, { basic: 1, x: e.x + e.face * 40 * rr, y: e.y }); if (G.FOEAI && G.FOEAI.meleeFx && e._fc !== 'ranged' && e._fc !== 'spirit') G.FOEAI.meleeFx(e);   /* r3.197.0：普通近戰出手時有爪痕／揮擊弧光 */
        G.FX.push({ k: 'dust', x: e.x + e.face * 60 * rr, y: e.y, t: 0, life: 20 });
        const rx = (H.x - e.x) * e.face;
        if (G.FOEHIT && T === H) { const da = G.BODY2 && G.BODY2.pfo(), ox = da ? da.ox : H.x, oy = da ? da.oy : H.y, rxo = (ox - e.x) * e.face; if ((rx > -10 && rx < reach && Math.abs(H.y - e.y) < 30) || (rxo > -10 && rxo < reach && Math.abs(oy - e.y) < 30)) G.FOEHIT(e, e.x); }   /* r3.720.0：真的會打中原位置的那一刻（完美閃避讀這個，不再讀 atkHit） */
        if (T !== H) { const px = (T.x - e.x) * e.face; if (px > -10 && px < reach && Math.abs(T.y - e.y) < 30) G.PARTY.hurt(T, e.atk, e.x, e); }
        else if (G.BODY2 && G.BODY2.air()) { }   /* r3.848.0：跳在空中，近身揮砍打不到 */
        else if (rx > -10 && rx < reach && Math.abs(H.y - e.y) < 30 && H.guard && !(H.act && H.act.bx && Math.sign(e.x - H.x) === -H.face)) {   // 架勢中：格擋＋反擊
          if (G.GROW) G.GROW.onGuard(e); if (!(G.SKB && G.SKB.counter(e))) { G.spawnFx('feedback_guard_a', 0, H.x + H.face * 12, H.y - G.HERO_H * 0.55 * SC.depth(H.y), H.face, SC.depth(H.y) * 1.4); G.damageOni(e, 2.2, true); e.stun = 40; G.hitstop = 6; SC.shake = 6; } }
        else if (rx > -10 && rx < reach && Math.abs(H.y - e.y) < 30 && iOK() && !(G.DOJO && G.DOJO.parry(e.x, e))) { iMark();   /* r3.700.0：道場心法（心眼／無刀取）可抵消 */
          const df = G.RPG.S.def, dr = G.BUFF ? G.BUFF.get('dr') : 0, d0 = Math.max(1, Math.round(e.atk * (1 - df / (df + G.DEFK())) * (1 - dr / 100) * (0.9 + Math.random() * 0.2) * (Math.sign(e.x - H.x) === -(H.face || 1) ? 1.25 : 1))),   /* r3.807.0：背擊 +25% */ d1 = G.GROW ? (G.GROW.srcX = e.x, G.GROW.taken(d0, e)) : d0, d = G.PARTY ? G.PARTY.heroTaken(d1, e) : d1; if (d <= 0) { H.inv = 30; } else { H.hp = lose(d); H.inv = e.boss || e.bb ? 40 : 14; if (G.GROW) G.GROW.onHurt(d, e);   /* r3.277.2：一般妖怪打中後的無敵 0.67 → 0.23 秒（圍攻時每隻都打得到） */ G.AU && G.AU.sfx('hurt');
          if (!(G.BUFF && G.BUFF.get('armor')) && !(G.GROW && G.GROW.armor()) && !(G.PARTY && G.PARTY.armorT > 0)) { H.face = -e.face; if (!startAct('hurt', 'hurt')) { H.act = null; H.st = 'idle'; } }   // 霸體：不被打斷
          G.NUMS.push({ x: H.x, y: H.y - G.HERO_H * SC.depth(H.y) - 6, v: d, hurt: true, t: 0 }); if (!(G.REACT && G.REACT(e.x, e))) G.hitstop = Math.max(G.hitstop | 0, 4); G.flash = 6; if (G.knockHero) G.knockHero(e.x, e.y, rr > 1.25 ? 0.7 : 0.45); } } }
      if (ms >= e.atkMs) { e.st = 'walk'; e.t = 0; e.cd = (45 + Math.random() * 45) * (e._cit || 1); }   /* r3.564：出手後冷卻 70～140 → 45～90 格 */
    }
  };
  G.oniBar = function (e) { const s = SC.depth(e.y);
    if (e.st !== 'dead' && e.hp < e.hpMax * (e.tks && !e.tkGen && !e.elite && !e.bb && G.TK && G.TK.KZ && G.TK.KZ._koD ? 0.6 : 1) && !(G.VX && G.VX.dimT > 0 && H.act && H.act.mvx && H.act.mvx.hd)) { const w = 44 * s,   /* r3.196.0：秘傳演出時不顯示妖怪血條 */ y = e.y - G.HERO_H * e.ratio * G.EDK(e) * s - 4; ctx.fillStyle = 'rgba(10,6,6,.75)'; ctx.fillRect(e.x - w / 2 - 1, y - 1, w + 2, 5);
      ctx.fillStyle = G.C.red; ctx.fillRect(e.x - w / 2, y, w * G.hpR(e), 3); if (e.fel && G.ICO) G.ICO.drawC('ico_el_' + e.fel, e.x - w / 2 - 7, y + 1, 11); }
  };
  /* r3.420.0：主角新圖放大後，一般妖怪只放大畫面 ×1.1（受擊範圍 e.ratio 不變；頭目不套用） */
  const EDT = { '大': 1.45, '巨': 1.75 };   /* r3.421.0：大型／巨型妖怪畫面最少到這個身高（主角 1.10）；分級看舊體型表 CLS（新編號表把赤鬼等列成中型 → 看起來跟主角一樣高） */
  G.EDK = e => { if (!e || e.bb || e.boss) return 1; if (/^(kg_|dj_)/.test(e.type || '')) return G.HVK; if (/^hkb?_/.test(e.type || '')) return 1;   /* r3.745.0 龍篇頭目／結晶：ratio 直接就是畫面身高 */   /* r3.743.0 道場／劍豪：身高比例以主角實際畫面身高為 1（跟地圖人物、同行者同一基準） */ const t = EDT[CL[e.type]] || EDT[cls(e.type)], r0 = e.r0 || e.ratio || 1; return t ? Math.max(1.1, t / r0) : 1.1; };
  let SZN = 0;
  /* 動作停在哪裡：q1＝最多播到這（聚氣、停頓時舉著）、q0＝至少從這裡開始（聚完直接打下去，不再舉一次）；都是整段動作的幾分之幾 */
  const QT = (r, ms, m) => m.q1 ? Math.min(ms, m.q1 * A.dur(r)) : m.q0 ? Math.max(ms, m.q0 * A.dur(r)) : ms;
  G.drawOni = function (e) {
    const u = (e.tkK && G.TK && G.TK.KZ && G.TK.KZ.foeU && G.TK.KZ.foeU(e)) || e.au || G.enemyUnit(e.type); if (!u) return;   /* 天下爭霸：敵兵用赤色調的圖 */ const s = SC.depth(e.y), sz = e.elite || e.boss || e.bb || e.au || e.ally || e.tkK ? 1 : e._sz || (e._sz = [0.92, 1.06, 0.97, 1.08, 0.94, 1.02][SZN++ % 6] + Math.random() * 0.02 - 0.01), sc0 = G.HERO_H * e.ratio * G.EDK(e) * s * sz / (u.vm || u.refE || 140), walk = eRec(e, 'walk');   /* sz：同一種妖怪每隻大小差一點（±9%，照出現順序輪流，旁邊的一定不一樣大），只影響看起來的大小；精英、頭目、同伴不變 */
    let fr, rec = walk, fl = e.face < 0;
    const ov = e.st !== 'dead' && (e.mv && e.mv.an && u.act[e.mv.an] ? [u.act[e.mv.an], QT(u.act[e.mv.an], (e.mv.t - (e.mv.ta || 0)) * TK * (e.mv.ak || 1), e.mv)] : e._an && e._an.u > G.t && u.act[e._an.n] ? [u.act[e._an.n], QT(u.act[e._an.n], (G.t - e._an.t0) * TK, e._an)] : null);   /* r3.314.0：技能、架擋、石化等專屬動作 */
    /* 被打上天、往後打飛：一路用受擊動作（後仰那一格停住，落地再回正）。原本受擊只播 20 格，人還在半空就變回走路 */
    const up = e.lz > 0 && e.st !== 'dead'; if (e.st === 'dead') e._up0 = 0; if (e._koD && (e.mv || e.st === 'atk' || (!(e.stun > 0) && e.st !== 'hurt' && e.st !== 'dead') || (e.st !== 'dead' && G.t - e._koD > 76 + (e._koX || 0)))) e._koD = 0; const kq = G.KOP(e, up, e.st === 'hurt' ? e.t : 99);
    /* 擊飛落地：躺下，暈眩剩 16 格時開始爬起來（倒地動作倒著放）；躺著時再被打還是躺著，但最久躺 1 秒就會爬起來（不會被打到一直起不來）；死了就直接從躺著那一格接下去 */
    const dr = e._koD ? eRec(e, 'death', 'fall', 'down') : null, hu = dr ? dr : kq !== null ? eRec(e, 'hit', 'hurt') : null;
    if (dr) { const D = G.KOD, n = dr.f.length, li = (G.DATA['204_yokai'].LIE || {})[e.type], l = li === undefined ? n - 1 : li, dt = G.t - e._koD; rec = dr; const ix = e.st === 'dead' ? Math.min(n - 1, l + Math.floor(e.t / 6)) : Math.round(l * (dt < D.F ? 0.6 + 0.4 * dt / D.F : Math.min(1, (e.stun || 0) / D.R, Math.max(0, (76 - dt) / D.R)))), b = G.DATA['204_yokai'].LYB[e.type]; fr = dr.f[ix]; if (b && ix > l - b) fl = !fl; }   /* 往後飛、往後倒：圖是往前趴的，躺平那幾格左右翻過來，頭才會在後面（204 LYB＝翻幾格） */
    else if (hu) { const tot = u.v2 ? 20 * TK : A.dur(hu); if (up) KOL(u, [eRec(e, 'death', 'fall', 'down')]); rec = hu; fr = KOHF(hu, e.type, kq) || A.frameAt(hu, kq * tot, tot); }
    else if (ov) { rec = ov[0]; fr = A.frameAt(rec, ov[1]); }
    else if (e.st === 'atk') { const r = eRec(e, 'attack', 'atk'); rec = r || walk; let ms = e.t * TK, tot = e.atkMs; if (e.hold && ms >= e.hm) { if (e.mv) ms = ms < e.hm + e.hold ? e.hm : ms; else { ms = ms < e.hm + e.hold ? e.hm : ms - e.hold; tot -= e.hold; } }   /* r3.221.0：命中停格 */ fr = r ? A.frameAt(r, ms, tot) : walk.f[0]; }
    else if (e.st === 'hurt') { const r = eRec(e, 'hit', 'hurt'), sp = Math.abs(e.kb || 0), q = G.KOG(e, sp, e.t, 8), tot = r ? (u.v2 ? 20 * TK : A.dur(r)) : 0; rec = r || walk; if (sp > 0.6 && e._koH === Math.sign(e.kb)) e.face = -e._koH;   /* 被打退：面向打過來的那邊 */ fr = !r ? walk.f[0] : q !== null ? KOHF(r, e.type, q) || A.frameAt(r, q * tot, tot) : A.frameAt(r, e.t * TK, u.v2 ? 20 * TK : undefined); }
    else if (e.st === 'dead') { const r = eRec(e, 'death', 'fall', 'hit', 'hurt'); rec = r || walk; fr = r ? A.frameAt(r, e.t * TK) : walk.f[0]; }
    else {}
    /* r3.509.1：是否在走改成「每個邏輯格」判斷一次，且停住 6 格以上才算站著（原本每次繪製都比，畫面更新比邏輯快或同一格畫兩次時，走路／待機每格互換 → 怪一直抖；139 推擠每格改寫 e._px 也是同一個原因） */
    if (e._pt !== G.t) { const mv = !(e._dpx === e.x && e._dpy === e.y); e._still = mv ? 0 : (e._still || 0) + 1; e._dpx = e.x; e._dpy = e.y; e._pt = G.t; }   /* 用自己的欄位：139 的推擠也會寫 e._px，共用會互相干擾 */
    if (!hu && !ov && e.st !== 'atk' && e.st !== 'hurt' && e.st !== 'dead') { const id = u.v2 && u.act.idle && (e._still || 0) >= 6; if (id) { rec = u.act.idle; fr = A.frameAt(rec, G.t * TK + e.ph); } else fr = A.frameAt(walk, G.t * TK + e.ph); }   /* r3.298.0：新士兵圖站著不動時播待機 */
    /* r3.877.0：圖分好幾頁的妖怪，換到還沒準備好的那一頁時先畫上一格（原本那幾格整隻不見） */
    let rk = rec.k || 1; if (G.GLR && G.GLR.frame && u.imgs) { if (G.GLR.rdy(u.imgs[fr[7] || 0])) { const o = e._okF || (e._okF = []); o[0] = u; o[1] = fr; o[2] = rk; } else if (e._okF && e._okF[0] === u) { fr = e._okF[1]; rk = e._okF[2]; } }
    const sc = sc0 * rk;
    shadow(e.x, e.y, 22 * s * e.ratio / 1.2); e._fx3 = [u, fr, sc]; e._sc = sc;   /* r3.170.0：給受擊染色用（162_fx3） */
    /* 在空中往被打的反方向倒（角度由 G.KOP 算），以身體中間為支點 */
    const tl = e.st === 'dead' ? 0 : e._tl || 0, ty = e.y - G.HERO_H * e.ratio * G.EDK(e) * s * 0.5; if (tl) { ctx.save(); ctx.translate(e.x, ty); ctx.rotate(tl); ctx.translate(-e.x, -ty); }
    if (G.OUTL) G.OUTL(e, u, fr, sc, fl); A.draw(u, fr, e.x, e.y, sc, fl, e.alpha); if (e._cg && e.mv && G.t - e._cg.t <= e._cg.n + 1 && G.CGLOW) G.CGLOW(e, u, fr, sc, fl);
    if (e.flash > 0 && !(G.WARLITE && G.WARLITE() && !e.boss && !e.elite)) { ctx.save(); ctx.globalAlpha = Math.min(0.5, e.flash / 14) * e.alpha;   /* r3.196.0：受擊白閃減半（原本整隻變純白） */ if (fl) { ctx.translate(e.x * 2, 0); ctx.scale(-1, 1); }
      const s9 = sc * (fr[8] || 1); A.whiteAt(u, fr, e.x - fr[4] * s9, e.y - fr[5] * s9, fr[2] * s9, fr[3] * s9); ctx.restore(); }   /* 白閃跟本體一樣大 */
    if (tl) ctx.restore();
    if (!e._nobar) G.oniBar(e);   /* r3.315.0：血條抽成函式（206 受擊後仰時血條不跟著歪） */
    if (!G.FOEAI && e.st === 'atk' && e.t * TK < e.atkMs * 0.48) { const a = 0.35 + 0.3 * Math.sin(G.t * 0.6), rr = e.ratio / 1.38, bx = G.bodyX(e); { const wx = e.x + e.face * 30, rx = 40 * (e.ratio || 1); ctx.save(); ctx.translate(wx, e.y); ctx.scale(1, 0.32); const gw = ctx.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx); gw.addColorStop(0, `rgba(255,90,60,0)`); gw.addColorStop(0.75, `rgba(255,90,60,${a * 0.7})`); gw.addColorStop(1, `rgba(255,90,60,0)`); ctx.fillStyle = gw; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 6.283); ctx.fill(); ctx.restore(); }   /* r3.196.0：舊版預警改無外框的紅色柔光 */ ctx.strokeStyle = 'rgba(0,0,0,0)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x + e.face * (56 * Math.min(rr, 1.05) * s + bx), e.y, Math.max(24, 46 * rr) * s, 14 * s, 0, 0, 6.283); ctx.stroke(); }
  };

  /* ---------- NPC（白丸：單張立繪＋呼吸起伏） ---------- */
  G.drawNpc = function (n) {
    if (n.anim) { if (!n.u || !n.clip) return; const s = SC.depth(n.y), sc = (G.partyScale && G.partyScale(n.anim, s)) || G.HERO_H * n.hk * s / (n.u.refH || 130);   /* r3.266.1：夥伴圖集的站位跟出戰同一個身高基準（原本任務站位大 38～52%） */ if (Math.abs(n.x - (n._px || n.x)) > 0.2 || Math.abs(n.y - (n._py || n.y)) > 0.2) n._mvT = G.t; n._px = n.x; n._py = n.y; if (Math.abs(G.H.x - n.x) > 6 && !(G.t - n._mvT < 10)) n.face = Math.sign(G.H.x - n.x);   /* 正在走的人看前面，停下來才轉向主角（原本走路也一直看主角，變成倒著走） */ shadow(n.x, n.y, 16 * s * n.hk); A.draw(n.u, A.frameAt(n.clip, n._cms === undefined ? G.t * 16.7 : n._cms), n.x, n.y, sc, n.face * (n.nat || 1) < 0, n.alpha === undefined ? 1 : n.alpha); return; }   // r3.18.3：頭目／夥伴委託人
    if (n.npc) {   // 圖集 NPC：f[0]＝待機、f[1]＝說話；母稿面向右
      const d = G.D.npc[n.npc], s = SC.depth(n.y), f = d.f[G.DLG.who === n.name || n.speaking ? 1 : 0], sc = G.HERO_H * d.ratio * s / d.h;
      if (n.talkTo) { if (Math.abs(n.talkTo.x - n.x) > 4) n.face = Math.sign(n.talkTo.x - n.x); }
      else if (!n.walking && Math.abs(G.H.x - n.x) > 6 && Math.hypot(G.H.x - n.x, G.H.y - n.y) < 160) n.face = Math.sign(G.H.x - n.x);
      const wb = n.walking ? Math.abs(Math.sin(G.t * 0.28)) * 3 : 0;   // 走位時上下踏步
      shadow(n.x, n.y, 13 * s * d.ratio); const br = n.walking ? 1 : 1 + Math.sin(G.t * 0.06 + n.x * 0.01) * 0.022;   // r3.151.0：劇情人物（小雪、阿松…）站著時呼吸起伏
      ctx.save(); ctx.translate(n.x, n.y); ctx.scale(1, br); ctx.translate(-n.x, -n.y); sprite(G.IMG.npc, f, n.x, n.y - wb, sc, n.face < 0, 1); ctx.restore(); return;
    }
    const s = SC.depth(n.y), img = G.IMG[n.img], h = G.HERO_H * (n.ratio || 0.78) * s, w = h * img.width / img.height, st = n.stone || 0, b = st >= 1 ? 0 : Math.sin(G.t * 0.05) * 0.8;
    shadow(n.x, n.y, w * 0.36);
    ctx.save(); if (st > 0) ctx.filter = `grayscale(${st}) brightness(${1 - st * 0.22}) contrast(${1 - st * 0.15})`;   // 石像狀態（序幕白丸）
    if (n.face < 0) { ctx.translate(n.x * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(img, n.x - w / 2, n.y - h + b + h * 0.04 - (n.hop || 0), w, h); ctx.restore();
  };

  /* ---------- 白丸協戰：每 4 秒撲咬 180px 內最近的敵人（以夥伴等級＋主角攻擊計） ---------- */
  G.shiroStep = function (n) {
    if (!n || !n.follow) return false;
    n.cd = (n.cd || 120) - 1;
    if (n.bite) { const e = n.bite.e, b = n.bite; b.t++;
      if (b.t < 14 && e.st !== 'dead') { n.x += (e.x - e.face * 6 - n.x) * 0.25; n.y += (e.y + 2 - n.y) * 0.25; n.hop = Math.sin(b.t / 14 * Math.PI) * 14; if (Math.abs(e.x - n.x) > 4) n.face = Math.sign(e.x - n.x); }
      if (b.t === 14 && e.st !== 'dead') { const lv = G.RPG.d().comp.shiro.lv; G.damageOni(e, 0.55 + lv * 0.05, false); G.FX.push({ k: 'bite', x: e.x, y: e.y - 30, t: 0, life: 12 }); }
      if (b.t >= 24) { n.bite = null; n.hop = 0; } return true; }
    if (n.cd <= 0) { let best = null, bd = 180; for (const e of G.E) { if (e.st === 'dead' || e.delay > 0) continue; const d = Math.hypot(e.x - n.x, e.y - n.y); if (d < bd) { bd = d; best = e; } }
      n.cd = best ? 240 : 30; if (best) { n.bite = { e: best, t: 0 }; return true; } }
    return false;
  };
  /* ---------- 掉落物：錢自動吸入；素材／裝備走近拾取；用不同顏色光柱標示 ---------- */
  G.lootStep = function () {
    if (!G.LOOT.length) return; const R = G.RPG, d = R.d(), GW = G.GROW, PR = GW && GW.pullR ? GW.pullR() : 0, VW = PR > 1e8 ? SC.view() : null;   /* PR＝拾取：多近的東西會自己飛過來（5 級起整個畫面） */
    for (const l of G.LOOT) { l.t++; if (l.t === 1 && G.OBST) G.OBST.drop(l); if (l.t < 24) continue;
      const dist = Math.hypot(l.x - H.x, (l.y - H.y) * 1.6);
      if (l.kind === 'gold' && dist < 130) { l.x += (H.x - l.x) * 0.18; l.y += (H.y - l.y) * 0.18; }
      else if (PR && (VW ? Math.abs(l.x - H.x) < VW.vw && Math.abs(l.y - H.y) < VW.vh : dist < PR)) { const v = Math.min(1, 9 / Math.max(1, Math.hypot(l.x - H.x, l.y - H.y))) + 0.07; l.x += (H.x - l.x) * v; l.y += (H.y - l.y) * v; }
      if (dist > 30) continue; l.got = true; if (GW && GW.onPick) GW.onPick();
      if (l.kind === 'gold') { d.gold += l.v; G.NUMS.push({ x: H.x, y: H.y - G.HERO_H - 4, v: '+' + l.v + ' 錢', gold: true, t: 0 }); }
      else if (l.kind === 'mat') { d.mats[l.id] = (d.mats[l.id] || 0) + l.n; G.UI.toast('獲得 ' + R.MATS[l.id].n + ' ×' + l.n); }
      else if (l.kind === 'item' && R.addItem(l.it)) { G.UI.toast('獲得【' + R.QUAL[l.it.q].n + '】' + R.name(l.it)); if (l.it.q >= 3) G.BANTER.trigger('loot', true); }
      G.SAVE.markDirty(); }
    G.LOOT = G.LOOT.filter(l => !l.got);
  };
  const LCOL = l => l.kind === 'gold' ? '#f3d36a' : l.kind === 'mat' ? (G.RPG.MATS[l.id] || { c: '#ccc' }).c : l.kind === 'key' ? '#c08cff' : ((l.it && G.RPG.QUAL[l.it.q]) || { c: '#ccc' }).c;
  G.drawLoot = function (Z) {
    for (const l of G.LOOT) SC.row(l.y, () => { const Z = SC.view().Z; if (G.LOOTDRAW && G.LOOTDRAW(l, Z)) return; const c = LCOL(l), b = Math.max(0, 1 - l.t / 20), y = l.y - 5 - Math.abs(Math.sin(l.t * 0.08 + l.x)) * 3 - b * 26, a = 0.55 + 0.45 * Math.sin(G.t * 0.12 + l.x);
      if (G.shE) G.shE(ctx, l.x, l.y, 7, 2.5, null, 0.3); else { ctx.fillStyle = 'rgba(30,20,10,.3)'; ctx.beginPath(); ctx.ellipse(l.x, l.y, 7, 2.5, 0, 0, 6.283); ctx.fill(); }
      if (l.kind === 'gold') { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(l.x, y, 4, 4 * Math.abs(Math.cos(G.t * 0.1 + l.x)) + 0.6, 0, 0, 6.283); ctx.fill(); return; }
      const big = l.kind === 'item' ? [16, 24, 40, 60, 80, 100][l.it.q] || 40 : 30,   /* r3.145.0：光柱依品質拉開差距 */ g = ctx.createLinearGradient(0, y - big, 0, y);
      g.addColorStop(0, c + '00'); g.addColorStop(1, c + '66'); ctx.fillStyle = g; for (let i = 0; i < 4; i++) { ctx.globalAlpha = (0.6 + 0.4 * a) * (1 - i * 0.2); ctx.fillRect(l.x - 2 - i * 2, y - big * (1 - i * 0.1), 4 + i * 4, big * (1 - i * 0.1)); } ctx.globalAlpha = 1;   /* r3.196.0：掉落光柱左右淡出（原本一條硬邊方塊） */
      /* r3.87.0：拿掉掉落物腳下的品質色圈（綠色品質掉一地時變成一堆綠圈）；品質色改由光柱＋菱形表示 */
      ctx.fillStyle = c; ctx.save(); ctx.translate(l.x, y); ctx.rotate(0.785); ctx.fillRect(-4, -4, 8, 8); ctx.restore();
      if ((l.kind === 'item' && l.it.q >= 3) || l.kind === 'key') { const lab =   /* r3.145.0：只有稀品以上顯示名字 */ l.kind === 'item' ? G.RPG.name(l.it) : l.name; SC.over(l, y - big - 6, () => {
        ctx.font = `700 ${11 * G.FS()}px ${G.FONT}`; const w = ctx.measureText(lab).width + 12; ctx.fillStyle = 'rgba(12,8,10,.75)'; G.rr(-w / 2, -10, w, 20, 10); ctx.fill();
        ctx.fillStyle = c; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 0, 1); }); } });
  };

  /* ---------- 特效／數字（上限 160 個，避免大招堆太多拖慢） ---------- */
  G.fxStep = function () {
    if (G.FX.length) { let bp; for (const f of G.FX) { f.t++; if (f.fol && H.act === f.act && (bp = bp || G.WPN.bladePt())) { f.x += (bp[0] - f.x) * 0.6; f.y += (bp[1] - f.y) * 0.6; } } G.FX = G.FX.filter(f => f.t < f.life); if (G.FX.length > 160) G.FX.splice(0, G.FX.length - 160); }
    if (G.NUMS.length) { for (const n of G.NUMS) { if (!n.t && typeof n.v === 'string' && !n._stk) { n._stk = 1; for (let k = 0; k < 6 && G.NUMS.some(o => o !== n && o._stk && o.t < 45 && Math.abs(o.x - n.x) < 90 && Math.abs(o.y - n.y) < 20); k++) n.y -= 20; }   /* 文字（掉落、獲得）同一處連續出現：往上疊，不壓在一起 */
      if (!n.t && typeof n.v === 'string' && /\d\.\d{3}/.test(n.v)) n.v = n.v.replace(/\d+\.\d{3,}/g, m => String(Math.round(+m)));   /* r3.784.0：文字裡的長小數（+12.3400000001）取整數 */ n.t++; n.y -= 0.6; } G.NUMS = G.NUMS.filter(n => n.t < 50); }
    G.projStep();
  };
  G.drawFx = function (Z) {
    const fc = A.get('fx_common');
    for (const p of G.PROJ) { if (p.petal && G.FXV) { G.FXV.petal(p, ctx); continue; } if (p.pk && G.FXV) { G.FXV.proj(p, ctx); continue; } const r = fc && fc.fx[p.img];
      const tr = p.img === 'projectile_bullet_a' ? 'rgba(255,220,140,' : p.img === 'projectile_arrow_a' ? 'rgba(240,245,255,' : null, py = p.y - p.h - (p.arc || 0);
      if (tr) { const L = Math.min(70, Math.abs(p.vx) * 6); const g = ctx.createLinearGradient(p.x - Math.sign(p.vx) * L, 0, p.x, 0); g.addColorStop(0, tr + '0)'); g.addColorStop(1, tr + '.85)');
        ctx.strokeStyle = g; ctx.lineWidth = p.img === 'projectile_bullet_a' ? 2.2 : 1.6; ctx.beginPath(); ctx.moveTo(p.x - Math.sign(p.vx) * L, py); ctx.lineTo(p.x, py); ctx.stroke(); }   // 箭／彈道殘影
      if (r) { const fr = A.frameAt(r, G.t * TK), sc = SC.depth(p.y) * G.HERO_H / 130 * (p.sc || 2.2); A.draw(fc, fr, p.x, py, sc, p.face < 0); }
      else { ctx.strokeStyle = 'rgba(255,240,200,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x - p.vx * 2, p.y - p.h); ctx.lineTo(p.x, p.y - p.h); ctx.stroke(); } }
    for (const f of G.FX) { const a = 1 - f.t / f.life;
      if (f.k === 'spr') { const u = A.get(f.u); if (!u) continue; const fr = A.frameAt(f.r, f.t * TK, f.tot), sc = f.s * G.HERO_H / 130;
        A.draw(u, fr, f.x, f.y, sc, f.face < 0, Math.min(1, a * 2.5)); if (f.glow) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; A.draw(u, fr, f.x, f.y, sc, f.face < 0, Math.min(1, a * 2.5) * f.glow); ctx.restore(); } }   /* r3.154.0：夥伴特效加一層發光 */
      else if (f.k === 'orb') { const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 10); g.addColorStop(0, `rgba(255,250,220,${a})`); g.addColorStop(1, 'rgba(255,220,120,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, 10, 0, 6.283); ctx.fill(); }
      else if (f.k === 'spark') { f.x += f.vx; f.y += f.vy; f.vy += 0.18; ctx.fillStyle = `rgba(255,${200 + (f.t * 3 | 0)},140,${a})`; ctx.fillRect(f.x, f.y, 2.4, 2.4); }
      else if (f.k === 'dust') { if (G.AFX && G.AFX.fr('x2_core', 'fx_dust', Math.min(5, Math.floor(f.t / f.life * 6)), f.x, f.y, { size: 110 + f.t * 2.5, by: 'w', a: Math.min(1, a * 1.6) })) continue;   /* r3.199.0：塵土＝手繪的塵圈（原本咖啡色半透明橢圓） */ ctx.fillStyle = `rgba(140,110,80,${a * 0.45})`; ctx.beginPath(); ctx.ellipse(f.x, f.y, 30 + f.t * 2, 8 + f.t * 0.5, 0, 0, 6.283); ctx.fill(); }
      else if (G.FXV && G.FXV[f.k]) G.FXV[f.k](f, a, ctx);
      else if (f.k === 'ghost') { if (f.lv === undefined) f.lv = (G.LEON && G.LEON.ghost && G.LEON.ghost(f)) || 0;   /* r3.201.0：換成里歐外型時，殘影也用里歐的圖（原本還是主角原樣） */ if (f.lv) { A.draw(f.lv.u, f.lv.fr, f.x, f.y, f.lv.k, f.lv.flip, a * 0.35); continue; } const u = A.get(f.u); if (u) A.draw(u, f.fr, f.x, f.y, G.HERO_H * f.s / (u.refH || 130), f.face < 0, a * 0.35); }
      else if (f.k === 'lvup') { f.x = H.x; f.y = H.y; const h = 120 * Math.min(1, f.t / 12); const g = ctx.createLinearGradient(0, f.y - h, 0, f.y); g.addColorStop(0, 'rgba(255,230,150,0)'); g.addColorStop(1, `rgba(255,230,150,${a * 0.55})`);
        ctx.fillStyle = g; ctx.fillRect(f.x - 18, f.y - h, 36, h); }
      else if (f.k === 'bite') { ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 2.5; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(f.x - 10, f.y + i * 6); ctx.lineTo(f.x + 10, f.y + i * 6 - 4); ctx.stroke(); } }
      else if (f.k === 'wind') { ctx.strokeStyle = `rgba(220,240,235,${a * 0.5})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.quadraticCurveTo(f.x + 40, f.y - 8, f.x + 90, f.y); ctx.stroke(); f.x += f.vx; }
    }
    /* r3.195.0：會心數字跟一般數字拉開——一般＝米白小字直直往上；會心＝大字、橘紅到金黃的漸層、深紅描邊、略斜、
     * 出現時從 1.9 倍「砸」下來回彈，背後一道橫向的金色斬痕與碎光，尾端加「！」；停留久一點再淡出 */
    if (!(G.DNUM && G.DNUM.draw(Z))) for (const n of G.NUMS) { const cr = !!n.crit && !n.hurt && !n.gold, a = cr ? Math.min(1, (50 - n.t) / 12) : 1 - n.t / 50, pt = n.pop != null ? G.t - n.pop : n.t, pp = Math.max(0, 1 - pt / 8);
      const s = 1 / Z * (cr ? (pt < 5 ? 1.9 - 0.9 * (pt / 5) : 1 + 0.12 * Math.max(0, 1 - (pt - 5) / 5)) : 1 + 0.35 * pp), by = cr ? n.t * 0.35 : 0;   /* 會心上升得慢（留在原地讓人看清楚） */
      ctx.save(); ctx.translate(n.x, n.y + by); ctx.scale(s, s); ctx.globalAlpha = Math.max(0, a); ctx.textAlign = 'center'; const nv = G.fmtN(n.v) + (cr ? '！' : '');
      if (cr) { ctx.rotate(-0.1); ctx.font = `900 30px ${G.FONT_S}`; const w = ctx.measureText(nv).width;
        if (pt < 10) { const q = pt / 10, L = (w * 0.5 + 26) * (0.5 + 0.5 * Math.min(1, pt / 3)), g = ctx.createLinearGradient(-L, 0, L, 0); g.addColorStop(0, 'rgba(255,210,110,0)'); g.addColorStop(0.5, 'rgba(255,236,170,' + 0.95 * (1 - q) + ')'); g.addColorStop(1, 'rgba(255,210,110,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-L, -11); ctx.quadraticCurveTo(0, -11 - 7 * (1 - q), L, -11); ctx.quadraticCurveTo(0, -11 + 7 * (1 - q), -L, -11); ctx.fill();
          ctx.fillStyle = 'rgba(255,240,190,' + (1 - q) + ')'; for (let i = 0; i < 6; i++) { const an = i * 1.05 + (n.x % 7), d = 18 + q * 26; ctx.fillRect(Math.cos(an) * d * 1.5, -11 + Math.sin(an) * d * 0.7, 2.5, 2.5); } }
        ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(70,10,6,.92)'; ctx.strokeText(nv, 0, 0); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,240,200,.9)'; ctx.strokeText(nv, 0, 0);
        const g2 = ctx.createLinearGradient(0, -26, 0, 2); g2.addColorStop(0, '#fff2b0'); g2.addColorStop(0.45, '#ffc23a'); g2.addColorStop(1, '#ff5a2a'); ctx.fillStyle = g2; ctx.fillText(nv, 0, 0); }
      else { ctx.font = `900 ${n.gold ? 13 : 18}px ${G.FONT_S}`; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,10,8,.85)'; ctx.strokeText(nv, 0, 0); ctx.fillStyle = n.gold ? '#f3d36a' : n.hurt ? '#ff8a7a' : '#fff4e0'; ctx.fillText(nv, 0, 0); }
      ctx.restore(); }
  };

  /* ---------- 小工具 ---------- */
  function sprite(img, f, x, y, sc, flip, alpha) { { let q = G.GLR && G.GLR.cast; if (q && q.gen) q = G.GLR.castOf(img.__k || img.src, x, y); if (q) G.GLR.foot(img, f, x, y, sc, flip, q, alpha); }   /* 腳底接觸陰影（219） */
    const [sx, sy, w, h, px, py] = f; ctx.save(); if (alpha !== undefined) ctx.globalAlpha = alpha;
    if (flip) { ctx.translate(x * 2, 0); ctx.scale(-1, 1); }
    ctx.drawImage(img, sx, sy, w, h, x - px * sc, y - py * sc, w * sc, h * sc); ctx.restore();
  }
  function shadow(x, y, w) { if (G.shE) return G.shE(ctx, x, y, w, w * 0.32); ctx.fillStyle = 'rgba(30,20,10,.32)'; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.32, 0, 0, 6.283); ctx.fill(); }   /* r3.353.0：改貼圖（219） */
  const L = [];
  G.RN = 0;   /* 畫面編號：每畫一次加 1（90／120Hz 手機同一格 G.t 會畫兩次，要判斷「這一次畫面」用這個，不能用 G.t） */
  G.drawWorld = function () { G.RN++; SC.ovq = []; { const t = (G.DLG.list && G.DLG.active()) || (G.VX && G.VX.dimT > 0 && G.VX.dimA > 0.6) ? 0 : 1; SC.tagA += (t - SC.tagA) * 0.16; if (Math.abs(t - SC.tagA) < 0.02) SC.tagA = t; }   /* 對話、大招壓暗背景時，名牌收起來 */
    const Z = SC.begin(), HD = G.GLR && G.GLR.hd && G.GLR.hd.on ? G.GLR : null; if (HD) HD.dimSt(); if (HD && G.OCC && G.OCC.cast) { G.OCC.near(); G.OCC.cast(); }   /* HD＝立體模型感（219）：先畫房子的影子，下面每個人報自己站哪一排 */
    if (HD) HD.zset(H.y, 3); if (!(G.VX && G.VX.dimT > 5 && G.VX.dimA >= 0.8)) SC.layer('g', () => SC.drawExits()); SC.layer('o', () => G.STORY.drawMarks()); SC.layer('g', () => { G.drawLoot(Z); if (G.PEV) G.PEV.drawZones(); }); if (HD) HD.zset(null);
    L.length = 0; { const q = SC.ovq; SC.ovq = null; for (const v of q) L.push({ y: v[0].y + 1.5, lb: v }); }   /* 互動點的名牌照站的位置排前後 */ L.push({ y: H.y, h: 1 }); if (G.SLASHFX && G.SLASHFX.back) L.push({ y: H.y - 0.5, sfb: 1 });   /* r3.738.0：刀光身後層（圓環後半圈、分層元件後片）排在主角前一層 */
    { const cull = G.TK && G.TK.LIVE && G.TK.LIVE.on, V0 = cull ? G.SC.view() : null, cx0 = G.SC.cam.x, cy0 = G.SC.cam.y; for (const e of G.E) if (e.delay <= 0 && (!cull || e.boss || e.bb || (Math.abs(e.x - cx0) < V0.vw / 2 + 220 && Math.abs(e.y - cy0) < V0.vh / 2 + 320))) L.push({ y: e.y, e }); }   /* r3.826：天下爭霸合戰：畫面外的敵人不畫 */
    for (const n of G.NPC) L.push({ y: n.y, n });
    if (G.OCC) G.OCC.add(L); if (G.PARTY) G.PARTY.add(L);
    if (G.CAMP && G.CAMP.on) G.CAMP.sortY(L);   /* 攻寨：斜牆的前後 */
    L.sort((a, b) => a.y - b.y); const dk9 = G.VX && G.VX.dimT > 5 && G.VX.dimA >= 0.8 && !(G.TK && G.TK.LIVE && G.TK.LIVE.on);   /* 秘傳、奧義把背景壓黑時，擺設、木箱、擋路的樹和屋頂遮罩也不畫（不然會亮亮地擋在太陽、主角前面） */ for (const o of L) if (dk9 && (o.n ? o.n.objd || (G.FN.isObj && G.FN.isObj(o.n)) : o.oc && !o.fx && !o.lb && (o.oc.p || o.oc.st || !o.oc.fn))) continue; else if (o.oc && o.oc.p) SC.layer('g', () => G.OCC.draw(o.oc)); /* 屋頂、樹、鳥居的遮罩是從地圖切下來的：跟地面一起變形，才會疊得準 */ else SC.row(o.ry || o.y, () => { if (HD) { const w = o.e || o.n || o.pa || (o.h ? H : null); HD.zset(o.rz || o.ry || o.y, o.fx ? 2 : w || o.sfb || (o.oc && o.oc.kzU) ? 1 : 0);   /* fx＝招式圖（431 照前後排序的那些）、kzU＝合戰的兵 */ HD.cast = w ? (!w.fly && !w.noSh ? w : null) : o.oc && o.oc.fn && !o.fx && !o.lb && o.y > 0 ? HD.rowCast(o.ry || o.y, !!o.oc.ma) : null; HD.dim(w);   /* oc.fn＝各外傳、終章自己畫的人物（宙斯、雅典娜、同伴…）：同樣有影子、邊緣光（219 castOf） */ } if (o.lb) SC.over(o.lb[0], o.lb[1], o.lb[2], o.lb[3]); else if (o.e) G.drawOni(o.e); else if (o.n) G.NTOP(o.n); else if (o.oc) G.OCC.draw(o.oc); else if (o.pa) G.PARTY.draw(o.pa); else if (o.sfb) G.SLASHFX.back(ctx); else if (!(G.TK && G.TK.KZ && G.TK.KZ.pos && !G.TK.KZ.hAI)) G.drawHero(); });   /* 操作別的武將時主角不畫（外觀模組包在外層也擋住） */
    if (HD) { HD.cast = null; HD.dim(null); HD.zset(H.y, 2); }
    SC.layer('o', () => { if (G.PEV) G.PEV.drawProj(); G.drawFx(Z); G.NPCLIFE && G.NPCLIFE.draw(Z); }); if (HD) HD.zset(null); SC.end();
    if (G.flash > 0) { ctx.fillStyle = `rgba(160,20,20,${G.flash / 30})`; ctx.fillRect(0, 0, G.LW, G.LH); }
  };
})();
}));
