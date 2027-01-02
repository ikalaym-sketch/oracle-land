/* ==========================================================================
 * 神諭之地 — 342_body2.js
 * 版本    : r3.896.0  (2027-01-03)　修練與天命重新規劃：基礎、進階、輔助、身法、天命各 10 項，舊點數退回，巔峰每級多 1 點技能點；進階頁也有圓圈；跳過鍵只在說話時出現；回到標題的確認畫面修正
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 身法
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           1240　128_bunshin
 *           3080　342_body2
 * ========================================================================== */

/* ■ 128_bunshin
 * 說明    : 身法「分身」（所有武器）。
 *           ・後跳：每次距離 1.0～1.6 倍、往後上或後下隨機偏移（不會每次落在同一點）。
 *           ・落地時留下 2 個分身：一個在落點上方約一個人高、一個在下方約一個人高，左右也錯開（不排成直線）。
 *           ・分身存在 3 秒，敵人會優先攻擊分身；分身被打 1 下或時間到就爆開（80% 範圍傷害）。冷卻 8 秒。
 *           ・效能：分身只存在 G.NPC 排序清單（跟角色一起依 y 排序繪製），沒有額外迴圈；敵人選目標沿用夥伴 targetOf。
 * 依賴    : 03_actors（身法：wp.BD／startAct／H.lastBody）、13_weapons（body 清單）、16_growth（onDodge）、49_party（targetOf／hurt）、58_forge（G.DECOY）。
 */
G.MOD(1240, '128_bunshin', (function () {
  'use strict';
  const W = G.WPN, H = G.H, GR = G.GROW, PY = G.PARTY, A = G.ANIM, HH = G.FN.hh, S = G.FN.depth; if (!W || !GR) return;
  const CL = [];   // CL：場上的分身
  const rm = c => { const i = CL.indexOf(c); if (i >= 0) CL.splice(i, 1); G.NPC = G.NPC.filter(n => n !== c); };
  function puff(c) { const k = HH() * S(c.y); if (G.AFX) G.AFX.play('b_kyubi', 'kyubi_clone_smoke', { x: c.x, y: c.y + 0.1 * k, size: 1.7 * k, anc: 'b', tpf: 4, a: 0.9 }); G.FX.push({ k: 'dust', x: c.x, y: c.y, t: 0, life: 20 }); }
  function kill(c) { if (CL.indexOf(c) < 0) return; rm(c); puff(c); }   /* r3.848.0：分身被打到只化成煙，不再爆炸 */
  const clear = smoke => { for (const c of CL.slice()) { rm(c); if (smoke) puff(c); } };
  /* 幻象（342）：在這些位置留下分身，姿勢＝主角此刻的樣子 */
  function put(pts, life) { clear(); for (const [x, y, f] of pts) { const c = { bunshin: 1, st: 'decoy', x, y, face: f || H.face, t: 0, life, u: W.unit && W.unit() && W.unit().key, fr: G.heroFrame && G.heroFrame(), hp: 1, hpMax: 1, sk: G.SKIN2 && G.SKIN2.pose() }; CL.push(c); G.NPC.push(c); } }
  const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments); for (const c of CL.slice()) if (++c.t >= c.life) rm(c); return r; };
  /* 敵人優先打分身 */
  if (G.DECOY) { const dc0 = G.DECOY; G.DECOY = () => dc0() || CL[0] || null; } else G.DECOY = () => CL[0] || null;
  if (PY && PY.targetOf) { const tg0 = PY.targetOf.bind(PY); PY.targetOf = e => { let b = null, bd = 300; for (const c of CL) { const d = Math.hypot(e.x - c.x, e.y - c.y); if (d < bd) { bd = d; b = c; } } return b || tg0(e); };
    const hu0 = PY.hurt.bind(PY); PY.hurt = function (P, ...r) { if (P && P.bunshin) { kill(P); return true; } return hu0(P, ...r); }; }
  /* 畫分身：主角落地姿勢的半透明殘影（淡青） */
  const dN = G.drawNpc; G.drawNpc = function (n) { if (!n.bunshin) return dN.apply(this, arguments); const u = n.sk ? n.sk.u : n.u && A.get(n.u); if (!u || !n.fr) return;
    const s = S(n.y), k = Math.min(1, n.t / 4) * Math.min(1, (n.life - n.t) / 14) * 1.55, ctx = G.ctx;   /* r3.848.0：幻象的分身看起來跟本尊一樣清楚，最後才淡掉 */
    if (G.shE) G.shE(ctx, n.x, n.y, HH() * s * 0.22, HH() * s * 0.06, null, 0.18);
    if (n.sk) { A.draw(u, n.sk.fr, n.x, n.y, HH() * s * n.sk.k, n.face < 0, 0.55 * k); return; } A.draw(u, n.fr, n.x, n.y, HH() * s * W.actK(H.act && H.act.name) / (u.refH || 130), n.face < 0, 0.55 * k); };
  /* 換地圖清空 */
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { CL.length = 0; return en0(id); };
  G.BUNSHIN = { CL, put, clear };
}));

/* ■ 342_body2
 * 說明    : 身法 8 系（r3.848.0 重寫）。兩顆鍵各裝一系，一系裡的招用「點、再點、按住、往後推」分出來；第一招直接會，其他在戰鬥中多用就學會。
 *           ・格擋：按住格擋／反擊；按兩下、第二下按住＝超反擊；按住＋推方向＝格擋衝刺。
 *           ・衝刺：點＝衝刺；往後推＋點＝向後衝刺；按住＝幻象；衝刺中再點＝滑鏟。
 *           ・翻滾：點＝前滾翻；往後推＋點＝後滾翻；按住＝月面空翻；往後推＋按住＝後空翻。
 *           ・跳躍：點＝跳躍；按住＝大跳躍；空中再點＝兩段跳。
 *           ・瞬步：點＝瞬步（8 方向）；再點＝二連瞬步；按住＝繞背。
 *           ・縮地：點＝縮地（可推方向指定）；3 秒內再點＝連縮；按住＝脫身。
 *           ・疾驅：按住＝疾驅；衝撞、不停步＝跑的時候自動。
 *           ・霧隱：點＝霧隱；按住＝伏身；按兩下＝挑釁。
 *           完美閃避、身法天賦 7 項、劍聖的判定 +50% 也在這裡。動作用武器現有的圖擺（77 的 mvx 時間軸），不另外畫。
 * 依賴    : 03_actors（press／anyTime／air／blocked／pfo／FOEHIT）、55_wpn_v2（8 系清單、舊存檔轉換）、77_moves（mvx、MX）、128_bunshin（幻象的分身）、16_growth／180_train10（天賦等級）、25_walk
 */
G.MOD(3080, '342_body2', (function () {
  'use strict';
  const W = G.WPN, H = G.H, SC = G.SC, GR = G.GROW, PI = Math.PI, S = G.FN.depth, K = G.FN.hhAt, rnd = G.FN.rnd;
  if (!W || !GR) return;
  /* 系 → [招, 名字, 按法, 說明]，順序＝學會的順序 */
  const SYS = G.DATA['342_body2'].SYS;
  const NAME = {}, OF = {}; for (const s in SYS) for (const m of SYS[s]) { NAME[m[0]] = m[1]; OF[m[0]] = s; }
  const TL = id => (((G.RPG && G.RPG.d && G.RPG.d().train) || {})[id] || 0);
  const alive = e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && !(e.delay > 0), onScr = e => (G.FOES_ONSCR ? G.FOES_ONSCR(e) : true), bx = e => (G.bodyX ? G.bodyX(e) : 0);
  const bigE = e => !!(e.boss || e.bb || e._fc === 'giant' || e._fc === 'armor' || (e.ratio || 1) >= 1.7), nofx = () => {};
  const NF = () => G.NDFX || { dust: nofx, fly: nofx }, held = i => { const IN = G.IN; return !!(IN && ((IN.down && IN.down('m' + (i + 1))) || (IN.keys && (i ? IN.keys.has('l') : IN.keys.has('k') || IN.keys.has('shift'))))); };
  const stick = () => { const IN = G.IN || {}, x = IN.mx || 0, y = IN.my || 0, m = Math.hypot(x, y); return m > 0.25 ? [x / m, y / m] : null; };
  const foes = () => G.E.filter(e => alive(e) && onScr(e)), dist = e => Math.hypot(e.x - H.x, (e.y - H.y) * 1.5);
  function near(R, ok) { const k = K(H.y); let b = null, bd = R * k; for (const e of foes()) { if (ok && !ok(e)) continue; const d = dist(e); if (d < bd) { bd = d; b = e; } } return b; }
  function puff(x, y, sz) { const k = K(y); if (G.AFX) G.AFX.play('b_kyubi', 'kyubi_clone_smoke', { x, y: y + 0.12 * k, size: (sz || 1.8) * k, anc: 'b', tpf: 4, a: 0.9 }); else G.FX.push({ k: 'dust', x, y, t: 0, life: 20 }); }
  const dust = (x, y, s) => NF().dust && NF().dust(x, y, K(y), s || 0.6);
  const spark = (x, y, s) => G.spawnFx && G.spawnFx('feedback_guard_a', 0, x, y, H.face || 1, S(H.y) * (s || 1.2));
  const say = (t, col) => G.NUMS.push({ x: H.x, y: H.y - K(H.y) - (H.hop || 0) - 12, v: t, t: 0, col: col || '#9fd0ff' });

  /* ---------- 學會的招（存檔 d.bart：got＝學會的、n＝每一系在戰鬥中用了幾次） ---------- */
  const NEED = 30, SURE = 60;
  function BA() { const d = G.RPG.d(); if (!d.bart) { d.bart = { got: {}, n: {} }; if (G.SAVE.data.flags && G.SAVE.data.flags.prologue) for (const id of ['bdash', 'illusion', 'broll']) d.bart.got[id] = 1;   /* 舊存檔原本就會的動作：後跳、分身、往後閃身 */ G.SAVE.markDirty && G.SAVE.markDirty(); } return d.bart; }
  const got = id => SYS[OF[id]][0][0] === id || !!BA().got[id], nextOf = s => SYS[s].find(m => !got(m[0]));
  function used(sys) { const nx = nextOf(sys); if (!nx || !G.E.some(e => alive(e) && dist(e) < 9 * K(H.y))) return; const b = BA(), n = b.n[sys] = (b.n[sys] || 0) + 1; if (n % 5 === 0) G.SAVE.markDirty && G.SAVE.markDirty();
    if (n >= SURE || (n >= NEED && Math.random() < 0.1)) { b.got[nx[0]] = 1; b.n[sys] = 0; G.SAVE.markDirty && G.SAVE.markDirty(); G.UI.banner('學會「' + nx[1] + '」', nx[2]); if (G.VX && G.VX.flash) G.VX.flash(3); G.FX.push({ k: 'lvup', x: H.x, y: H.y, t: 0, life: 30 }); } }

  /* ---------- 冷卻、天賦倍率 ---------- */
  const ck = s => 'm:' + s, FLOOR = { kiri: 240 };   /* 霧隱最短 4 秒；其他沒有下限 */
  function setCd(sys, base, fix) { const b = W.cur().BD[sys], rs = SPR.rest; if (rs && rs[0] === sys) { SPR.rest = null; H.cd[ck(sys)] = rs[1]; return; }   /* 用的是備步多存的那一次：原本的冷卻照舊走 */ const v = G.CHEAT && G.CHEAT.on.nocd ? 0 : fix ? base : Math.max(FLOOR[sys] || 6, Math.round(base * GR.dodgeMul())); H.cd[ck(sys)] = v; if (b) b.cd1 = v; }
  const lift = () => 1 + 0.03 * TL('leap');
  let RUN = 0, INV = -99, CHAIN = { n: 0, t: -999 }, LAST = null, ILL = null, FOG = { until: 0, x: 0, y: 0, lure: 0 }, HP = { d: 0, t: -99, v: 0 }, UK = -9999, SLOW = 0;
  const CTR = { until: 0, chase: 0 };
  /* 備步：n＝多存了幾次、t＝下一次還要多久、rest＝[系, 原本剩多少冷卻]；脫縛、回息、殘身的計時 */
  const SPR = { n: 0, t: 0, rest: null, max: () => (TL('spare') >= 5 ? 2 : TL('spare') ? 1 : 0), every: () => 720 - 36 * TL('spare') }; let UB = -9999, KQ = 0, PX = null;

  /* ---------- 開始一招 ---------- */
  const REC = n => { const u = W.unit(); return u && u.act && u.act[n]; };
  function begin(sys, id, i, o) { o = o || {}; const prev = H.act, wasBx = prev && prev.bx, big = RUN >= 120 && TL('sprint') >= 10; const nm = REC(o.clip) ? o.clip : 'dodge'; if (H.act && H.act.bx) leave(H.act);
    if (!G.heroStartAct(nm, o.kind || 'dodge')) return null; const a = H.act; RUN = 0; H.guard = false;
    a.bx = { sys, id, i, ph: 0, p0: 0, hs: new Set() }; a.ev = []; a.c = { cx: sys === 'guard' && id !== 'jolt' ? [999, 6] : [999, 999] }; a.beh = 'body'; a.T = o.T || 40; a.face0 = H.face; a.ox = H.x; a.oy = H.y; a.t0 = G.t; a.big = big ? 1.5 : 1; a.DM = lift() * a.big;
    a.mvx = { def: { run: (c, t) => run(a, c, t), counter: (c, e) => guardHit(a, c, e), cat: '身', T: a.T }, mul: 1, fin: false, hiden: false, hit: 1, rec: 1 };
    H.lastBody = sys; const ch = o.chain || (wasBx && wasBx.sys !== sys); if (G.t - CHAIN.t > 60) CHAIN.n = 0;
    if (ch && wasBx) { CHAIN.n++; if (TL('dash') >= 10 && CHAIN.n === 1) H.cd[ck(wasBx.sys)] = 0; } CHAIN.t = G.t;
    let inv = (o.inv === undefined ? 14 : o.inv) * a.big; if (inv) inv += 0.6 * TL('after'); if (inv && G.t - INV < 24 && !ch && !o.free) inv = Math.min(inv, 4); else if (inv) { INV = G.t; a.bx.fi = 1; }   /* fi＝這次的無敵是完整的（殘身 5 級收尾才多給） */ if (TL('unbind') >= 5 && sys !== 'guard' && G.HDEB && G.HDEB.clear) G.HDEB.clear(); if (ch && TL('dash') >= 5) inv += 6; if (inv) H.inv = Math.max(H.inv, Math.round(inv));
    if (!o.quiet) { if (sys !== 'guard') GR.onDodge(); used(sys); } LAST = { a, sys, id, t0: G.t, end: G.t + a.T, i, ox: H.x, oy: H.y, pf: 0, seen: LAST && LAST.sys === sys && o.keep ? LAST.seen : new Set() }; return a; }
  /* 換成同一次按鍵裡的另一招（按住） */
  function morph(a, t, id) { a.bx.id = id; a.bx.p0 = t; a.bx.ph = 1; if (LAST) LAST.id = id; }
  function endAt(a, t, cx) { a.T = t; a.c.cx = [cx, cx]; if (LAST) LAST.end = G.t + (t - H.t); }
  function leave(a) { if (a.bx.left) return; a.bx.left = 1; H.guard = false; if (LAST && LAST.a === a) LAST.end = G.t; const s = a.bx.sys, id = a.bx.id; if (a.bx.fi && s !== 'guard' && TL('after') >= 5) H.inv = Math.max(H.inv, 12); if (s === 'guard') setCd('guard', id === 'jolt' ? 120 : 48); }

  /* ---------- 按下身法鍵 ---------- */
  function press(i, can) { const sl = W.slots(), sys = sl.M[i], a = H.act; if (!sys || !SYS[sys] || !W.cur().BD[sys]) return true;
    if (H._stn > 0 && TL('unbind') >= 10 && G.t - UB >= 600 && breakFree(i)) return true;
    if ((a && a.kind === 'hurt') || H._stn > 0) { ukemi(i, sys); return true; }
    const L = LAST, same = L && L.sys === sys && L.i === i, live = a && a.bx && a.bx.sys === sys, soon = same && (live || G.t - L.end <= 24);
    /* 再點一下 */
    if (soon || (same && sys === 'shukuchi')) { const id = L.id;
      if (sys === 'dash' && id === 'dash' && got('slide') && (!a || live)) return !!slide(i);
      if (sys === 'guard' && got('jolt') && (!a || live) && id !== 'jolt') { if (live) leave(a); return !!begin('guard', 'jolt', i, { clip: 'guard', kind: 'guard', T: 90, inv: 0, keep: 1 }); }
      if (sys === 'jump' && live && a.bx.air && !a.bx.dj && got('djump')) { djump(a); return true; }
      if (sys === 'shunpo' && id !== 'shunpo2' && got('shunpo2') && (!a || live)) return !!begin('shunpo', 'shunpo2', i, { clip: 'shunpo', T: 24, inv: 12, free: 1 });
      if (sys === 'kiri' && id !== 'lure' && got('lure') && G.t < FOG.until && (!a || live)) { lure(); return true; }
      if (sys === 'shukuchi' && got('renshuku') && L.id !== 'dasshin' && G.t - L.t0 <= 180 && (!a || (live && a.bx.ph) || can)) { const e = pickFar(null, L.seen); if (e && L.seen.size) return !!begin('shukuchi', 'renshuku', i, { clip: 'shunpo', T: 30, inv: 16, free: 1, keep: 1 }); } }
    if (!can && a && a.bx && a.bx.sys !== sys && ready(a)) can = true; if (!can) return false; SPR.rest = null; if ((H.cd[ck(sys)] || 0) > 0) { if (SPR.n < 1) return true; SPR.n--; SPR.rest = [sys, H.cd[ck(sys)]]; H.cd[ck(sys)] = 0; }
    if (sys === 'guard') { const e = near(4), s = stick(); if (e) H.face = Math.sign(e.x - H.x) || H.face; else if (s && Math.abs(s[0]) > 0.3) H.face = Math.sign(s[0]); return !!begin('guard', got('counter') ? 'counter' : 'guard', i, { clip: 'guard', kind: 'guard', T: 200, inv: 0 }); }
    const s = stick(), e = near(4.5), dir = e ? Math.sign(e.x - H.x) || 1 : 0, back = !!(s && e && s[0] * dir < -0.35);
    if (sys === 'dash') { if (back && got('bdash')) { H.face = dir; if (begin('dash', 'bdash', i, { clip: 'backstep', T: 40, inv: 13 })) { H.act.bx.back = 1; setCd('dash', 20, 1); } } else { if (s && Math.abs(s[0]) > 0.2) H.face = Math.sign(s[0]); if (begin('dash', 'dash', i, { clip: 'jump_dash', T: 40, inv: 10 })) { H.act.bx.u = s || [H.face, 0]; setCd('dash', 20, 1); } } return true; }
    if (sys === 'roll') { const bk = back && got('broll'); if (bk) H.face = dir; else if (s && Math.abs(s[0]) > 0.2) H.face = Math.sign(s[0]); if (begin('roll', bk ? 'broll' : 'froll', i, { clip: 'dodge', T: 40, inv: 15 })) { H.act.bx.back = bk; H.act.bx.u = bk ? [-dir, s[1] * 0.6] : s || [H.face, 0]; setCd('roll', 20, 1); } return true; }
    if (sys === 'jump') { if (s && Math.abs(s[0]) > 0.2) H.face = Math.sign(s[0]); if (begin('jump', 'jump', i, { clip: 'jump_start', T: 60, inv: 8 })) { H.act.bx.u = s || [0, 0]; setCd('jump', 30, 1); } return true; }
    if (sys === 'shunpo') { if (s && Math.abs(s[0]) > 0.2) H.face = Math.sign(s[0]); if (begin('shunpo', 'shunpo', i, { clip: 'shunpo', kind: 'dash', T: 30, inv: 12 })) { H.act.bx.u = s || [H.face, 0]; setCd('shunpo', W.cur().BD.shunpo.cd); } return true; }
    if (sys === 'shukuchi') { if (begin('shukuchi', 'shukuchi', i, { clip: 'shunpo', T: 40, inv: 18 })) { H.act.bx.s = s; setCd('shukuchi', 240); } return true; }
    if (sys === 'shikku') { if (s && Math.abs(s[0]) > 0.2) H.face = Math.sign(s[0]); if (begin('shikku', 'shikku', i, { clip: 'run', T: 200, inv: 10 })) { H.act.bx.u = s || [H.face, 0]; setCd('shikku', 180); } return true; }
    if (sys === 'kiri') { if (begin('kiri', 'kiri', i, { clip: 'backstep', T: 200, inv: 14 })) { fog(); setCd('kiri', 360); } return true; }
    return true; }
  /* 連步：另一種身法可以提早接；身輕 10 級：出招中隨時中斷 */
  function ready(a) { const b = a.bx, T = b.sys === 'guard' ? 4 : !b.ph && b.sys !== 'shikku' ? 99 : (b.p0 || 0) + ((a.T > 100 ? (b.p0 || 0) + 24 : a.T) - (b.p0 || 0)) * Math.max(0.15, 0.6 - 0.045 * TL('dash')); return H.t >= T && !b.c && !b.rec && !(b.air && (b.h || 0) > 0.7); }
  function anyTime(a) { if (a.bx) { const M = W.slots().M; return !!(H.bodyBuf && H.bodyBuf.k === (M[0] === a.bx.sys ? 'm2' : 'm1') && ready(a)); }
    return TL('light') >= 10 && (a.kind === 'atk' || a.kind === 'skill') && H.t >= 2 && !(H.hop > 2); }

  /* ---------- 移動工具（方向 u、距離 D 身，先快後慢） ---------- */
  const eo = q => 1 - (1 - q) * (1 - q);
  function mv(dx, dy) { const k = K(H.y); return G.tryMove(H, dx * k, dy * k); }
  function go(a, q, t0, t1, D, u) { if (q < t0 || q > t1) return; const n = t1 - t0 + 1, d = D * (eo((q - t0 + 1) / n) - eo((q - t0) / n)); mv(u[0] * d, u[1] * d * 0.7); }
  function steer(a) { if (TL('leap') < 5) return; const s = stick(); if (s) mv(s[0] * 0.035, s[1] * 0.025); }
  function room(u, D) { const k = K(H.y); let d = D; for (const e of foes()) { const rx = (e.x - H.x) * Math.sign(u[0] || H.face) / k - bx(e) / k, dy = Math.abs(e.y + 0 - (H.y + u[1] * 0.7 * rx * k)) / k; if (Math.abs(u[0]) > 0.4 && rx > -0.1 && rx < D + 0.55 && dy < 0.6) d = Math.min(d, Math.max(0, rx - 0.5)); } return d; }
  /* 直線走得到嗎（不越過牆、河、路障）：從 (x0,y0) 往 (x1,y1) 走到走不過去為止 */
  function ray(x0, y0, x1, y1) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8)); let x = x0, y = y0; for (let i = 1; i <= n; i++) { const nx = x0 + (x1 - x0) * i / n, ny = y0 + (y1 - y0) * i / n; if (!SC.walkable(nx, ny)) break; x = nx; y = ny; } return [x, y]; }
  /* 走得到的範圍：從主角腳下往外擴（縮地、脫身的落點不會跑到路障或牆的另一邊） */
  function flood(R) { const st = 22, key = (a, b) => a * 4096 + b, x0 = H.x, y0 = H.y, seen = new Set([key(2000, 2000)]), out = [[x0, y0]], q = [[0, 0]], m = Math.ceil(R / st); for (let h = 0; h < q.length && h < 6000; h++) { const [a, b] = q[h]; for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = a + da, d = b + db; if (Math.abs(c) > m || Math.abs(d) > m) continue; const kk = key(c + 2000, d + 2000); if (seen.has(kk)) continue; seen.add(kk); const x = x0 + c * st, y = y0 + d * st; if (!SC.walkable(x, y) || !SC.walkable(x - da * st / 2, y - db * st / 2)) continue; out.push([x, y]); q.push([c, d]); } } return out; }
  const turnTo = e => { if (e && alive(e)) { H.face = Math.sign(e.x - H.x) || H.face; if (H.act) H.act.face0 = H.face; } };
  function trip(e, n) { if (bigE(e)) { e.stun = Math.max(e.stun || 0, 10); return; } e.stun = Math.max(e.stun || 0, n || 50); if (NF().fly) NF().fly(e, 0.35, 0.35, Math.sign(e.x - H.x) || 1); dust(e.x, e.y, 0.8); }
  const HOLD = 9;   /* 按住幾格算「按住」（0.15 秒） */

  /* ---------- 每格 ---------- */
  function run(a, c, t) { const b = a.bx, q = t - b.p0, k = c.hh; const R = RUNS[b.id]; if (t < 1 && b.id !== 'jolt') { c.clip(a.name, 0.02); return; } if (R) R(a, c, t, q, k, b); }
  /* 先蹲一下：放開＝點，按到 HOLD 格＝按住；沒學會按住的招就不等 */
  function wait(a, t, hid) { const b = a.bx; if (b.ph) return false; if (hid && got(hid) && held(b.i)) { if (t < HOLD) return true; morph(a, t, hid); return false; } b.ph = 1; b.p0 = t; return false; }
  const spin = (c, q, T, dir, sy) => c.body(dir * 2 * PI * eo(Math.min(1, Math.max(0, q / T))), 1, sy || 0.95);
  const RUNS = {
    /* ===== 衝刺 ===== */
    dash(a, c, t, q, k, b) { if (wait(a, t, 'illusion')) { c.clip('jump_start', 0.1 + 0.03 * t); c.body(0.1, 1, 0.94); go(a, t, 1, HOLD, 0.35, b.u); return; } if (b.id !== 'dash') return RUNS[b.id](a, c, t, t - b.p0, k, b); q = t - b.p0;
      if (!b.D) { b.D = Math.max(0.15, room(b.u, 2.7 * a.DM)); endAt(a, t + 15, t + 12); dust(H.x, H.y, 0.8); } go(a, q, 0, 10, b.D, b.u); steer(a); c.clip('jump_dash', 0.25 + 0.5 * Math.min(1, q / 12)); c.body(q < 11 ? 0.2 : 0.05, 1.03, 0.97); if (q < 11 && q % 3 === 0) c.ghost(9); if (q % 4 === 1 && q < 11) dust(H.x - H.face * 0.3 * k, H.y, 0.45); },
    bdash(a, c, t, q, k, b) { if (wait(a, t, null)) return; q = t - b.p0; if (!b.on) { b.on = 1; endAt(a, t + 16, t + 13); b.u = [-H.face, (stick() || [0, 0])[1] * 0.6]; dust(H.x, H.y, 0.8); } go(a, q, 0, 11, 2.5 * a.DM, b.u); steer(a); c.hop(q < 11 ? Math.sin(PI * q / 11) * 0.12 : 0); c.clip('backstep', 0.15 + 0.65 * Math.min(1, q / 13)); c.body(-0.12, 1, 1); if (q < 10 && q % 3 === 0) c.ghost(9); },
    slide(a, c, t, q, k, b) { if (t === 1) { endAt(a, 21, TL('leap') >= 10 ? 15 : 18); dust(H.x, H.y, 1); } go(a, t, 1, 15, 2.8 * a.DM, b.u); steer(a); c.clip('slide', 0.2 + 0.55 * Math.min(1, t / 17)); c.body(t < 16 ? -0.5 : -0.5 + 0.1 * (t - 16), 1.03, 0.82); if (t % 3 === 0 && t < 16) { dust(H.x - H.face * 0.4 * k, H.y, 0.6); c.ghost(8); }
      for (const e of foes()) if (!b.hs.has(e) && Math.abs(e.x - H.x) < 0.45 * k + bx(e) && Math.abs(e.y - H.y) < 0.5 * k) { b.hs.add(e); trip(e, 50); } if (t === 18) { const e = near(2.5); if (e) turnTo(e); } },
    illusion(a, c, t, q, k, b) { if (q === 0) { const s = stick(), P = [[-1.7, 0.22], [1.7, 0.22], [0, H.y - K(H.y) * 0.9 > SC.y0 && SC.walkable(H.x, H.y - 0.8 * k) ? -0.85 : 0.75]].map(([x, y]) => ray(H.x, H.y, H.x + x * a.DM * k, H.y + y * k)); let n = Math.floor(Math.random() * 3); if (s) { let bd = -9; P.forEach((p, j) => { const dx = p[0] - H.x, dy = p[1] - H.y, L = Math.hypot(dx, dy) || 1, v = dx / L * s[0] + dy / L * s[1]; if (v > bd) { bd = v; n = j; } }); }
          puff(H.x, H.y, 2.2); for (const p of P) puff(p[0], p[1], 1.9); const e = near(6), F = x => (e ? Math.sign(e.x - x) || 1 : H.face); H.x = P[n][0]; H.y = P[n][1]; H.face = a.face0 = F(H.x); c.clip('idle', 0.1); G.BUNSHIN.put(P.filter((p, j) => j !== n).map(p => [p[0], p[1], F(p[0])]), 66); ILL = { until: G.t + 66 }; endAt(a, t + 12, t + 6); setCd('dash', 480); }
      c.clip('backstep', 0.75 + 0.02 * q); c.body(0, 1, 0.94 + 0.005 * q); H.inv = Math.max(H.inv, 4); },
    /* ===== 翻滾 ===== */
    froll(a, c, t, q, k, b) { if (wait(a, t, b.back ? 'bflip' : 'moon')) { c.clip('jump_start', 0.08 + 0.03 * t); c.body(0.12, 1, 0.92); go(a, t, 1, HOLD, 0.25, b.u); return; } if (b.id !== 'froll' && b.id !== 'broll') return RUNS[b.id](a, c, t, t - b.p0, k, b); q = t - b.p0; const bk = b.id === 'broll', T = 15;
      if (!b.D) { b.D = bk ? 2.0 * a.DM : Math.max(0.3, room(b.u, 2.1 * a.DM)); endAt(a, t + T + 4, t + (TL('leap') >= 10 ? T - 1 : T + 2)); dust(H.x, H.y, 0.8); } go(a, q, 0, T - 1, b.D, b.u); steer(a);
      if (q < T) { c.clip('air', 0.5); spin(c, q, T, bk ? -1 : 1, 0.9); c.hop(0.05 + 0.1 * Math.sin(PI * q / T)); if (q % 3 === 0) c.ghost(8); if (q % 5 === 2) dust(H.x, H.y, 0.4); } else { c.hop(0); c.body(0, 1, 0.94); c.clip('land', 0.4 + 0.12 * (q - T)); if (q === T) turnTo(near(3)); } },
    broll(a, c, t, q, k, b) { RUNS.froll(a, c, t, q, k, b); },
    moon(a, c, t, q, k, b) { const T = 28; if (q === 0 || !b.m) { const f = H.face, e = near(3.4, e => (e.x - H.x) * f > -0.3 * k && Math.abs(e.y - H.y) < 1.1 * k), x = e ? e.x + f * (bx(e) + 0.7 * k) : H.x + f * 2.5 * a.DM * k, y = e ? e.y : H.y + ((stick() || [0, 0])[1]) * 0.5 * k; b.m = { e, to: ray(H.x, H.y, x, y), h: (1.5 + (e ? Math.max(0, (e.ratio || 1) - 1) * 0.5 : 0)) * lift(), s: [H.x, H.y] }; endAt(a, t + T + 6, t + (TL('leap') >= 10 ? T : T + 3)); setCd('roll', 90); dust(H.x, H.y, 1); }
      fly2(a, c, q, T, b.m, 1); if (q >= T * 0.5 && q <= T + 3) H.inv = Math.max(H.inv, Math.round(3 * a.big)); if (q === T) { turnTo(b.m.e || near(3)); dust(H.x, H.y, 1); } },
    bflip(a, c, t, q, k, b) { const T = 27; if (!b.m) { b.m = { to: ray(H.x, H.y, H.x - H.face * 2.9 * a.DM * k, H.y + ((stick() || [0, 0])[1]) * 0.4 * k), h: 1.3 * lift(), s: [H.x, H.y] }; endAt(a, t + T + 6, t + (TL('leap') >= 10 ? T : T + 3)); setCd('roll', 90); dust(H.x, H.y, 1); }
      fly2(a, c, q, T, b.m, -1); if (q <= T * 0.55) H.inv = Math.max(H.inv, Math.round(3 * a.big)); if (q === T) dust(H.x, H.y, 1); },
    /* ===== 跳躍 ===== */
    jump(a, c, t, q, k, b) { if (!b.ph) { if (got('hjump') && held(b.i) && t < HOLD) { c.clip('jump_start', 0.05 + 0.03 * t); c.body(0, 1.04, 0.9 - 0.012 * t); return; } const hi = got('hjump') && held(b.i) && t >= HOLD; morph(a, t, hi ? 'hjump' : 'jump'); q = 0; b.air = 1; b.J = { h0: 0, h: (hi ? 2.0 : 1.05) * lift(), T: hi ? 46 : 32, D: (hi ? 2.2 : 1.5) * a.DM, u: stick() || b.u, sp: 0 }; endAt(a, t + b.J.T + 6, t + b.J.T + (TL('leap') >= 10 ? 0 : 3)); setCd('jump', hi ? 60 : 30, 1); dust(H.x, H.y, hi ? 1.2 : 0.8); }
      q = t - b.p0; const J = b.J, p = Math.min(1, q / J.T); if (q < J.T) { const h = J.h0 * (1 - p) + J.h * 4 * p * (1 - p); b.h = h; c.hop(Math.max(0.01, h)); const d = J.D / J.T; mv(J.u[0] * d, J.u[1] * d * 0.7); steer(a); c.clip(p < 0.3 && !J.sp ? 'jump_start' : 'air', p < 0.3 && !J.sp ? 0.5 + 1.6 * p : 0.2 + 0.6 * p); if (J.sp) spin(c, q, J.T * 0.7, 1, 1); else c.body(0.12 * Math.sin(PI * 2 * p) * (J.u[0] ? 1 : 0), 1, 1); if (q % 5 === 0 && J.h > 1.5) c.ghost(8); } else { b.air = 0; b.h = 0; c.hop(0); c.body(0, 1, 0.93); c.clip('land', 0.3 + 0.1 * (q - J.T)); if (q === J.T) dust(H.x, H.y, 1); } },
    hjump(a, c, t, q, k, b) { RUNS.jump(a, c, t, q, k, b); },
    /* ===== 瞬步 ===== */
    shunpo(a, c, t, q, k, b) { if (!b.ph) { if (held(b.i) && t < 6 && b.id === 'shunpo') { c.clip('shunpo', 0.1); c.body(0.1, 1, 0.9); return; } b.far = held(b.i) && b.id === 'shunpo'; b.ph = 1; b.p0 = t; if (b.far && got('mawari')) b.id = LAST.id = 'mawari'; if (b.id === 'shunpo2') { const s = stick(), e = near(4); b.u = s || (e ? [Math.sign(e.x - H.x) || 1, 0] : [H.face, 0]); if (Math.abs(b.u[0]) > 0.2) H.face = a.face0 = Math.sign(b.u[0]); }
          const u = b.u, D = (b.far ? 3.8 : 2.1) * a.DM; let e = null, bd = 9; for (const o of foes()) { const dx = (o.x - H.x) / k, dy = (o.y - H.y) / k, al = dx * u[0] + dy * u[1], of = Math.abs(dx * -u[1] + dy * u[0]); if (al > 0.1 && al < D + 0.3 && of < 0.65 + bx(o) / k * 0.5 && al < bd) { bd = al; e = o; } } const L = b.far ? D : e ? Math.min(D + 0.8, bd + bx(e) / k + 0.5) : D, ty = e && !b.far && Math.abs(u[1]) < 0.5 ? e.y : H.y + u[1] * L * k * 0.8; b.to = ray(H.x, H.y, H.x + u[0] * L * k, ty); b.e = e; endAt(a, t + (b.far ? 17 : 13), t + (b.far ? 13 : 10)); if (b.far) setCd('shunpo', W.cur().BD.shunpo.cd * 1.3); dust(H.x, H.y, 0.9); if (G.VX && G.VX.streak) G.VX.streak({ x: H.x, y: H.y, cy: 0.55, face: H.face, ang: 0, len: 1.2, n: 4, life: 8, spread: 0.3, col: '220,235,255' }); }
      q = t - b.p0; const n = b.far ? 11 : 7; if (!b.far && b.e && alive(b.e) && q < n && Math.abs(b.u[0]) > 0.5) { const f = Math.sign(b.u[0]), x = b.e.x + f * (bx(b.e) + 0.5 * k); if ((x - b.to[0]) * f > 2) b.to = ray(H.x, H.y, x, b.to[1]); }   /* 怪被撞退了，還是要停在牠背後 */
      if (q < n) { const m = 1 / (n - q), x = H.x + (b.to[0] - H.x) * m, y = H.y + (b.to[1] - H.y) * m; if (SC.walkable(x, y)) { H.x = x; H.y = y; } c.ghost(10); c.body(0.16, 1.14, 0.94); } else c.body(0, 1, 0.96); steer(a); c.clip('shunpo', 0.25 + 0.6 * Math.min(1, q / (n + 3)));
      if (b.id === 'mawari') for (const e of foes()) if (!b.hs.has(e) && Math.abs(e.x - H.x) < 0.5 * k + bx(e) && Math.abs(e.y - H.y) < 0.65 * k) { b.hs.add(e); wrong(e, a.face0); }
      if (q === n) { const e = b.e && alive(b.e) ? b.e : near(3); if (e) { turnTo(e); CTR.chase = G.t + 30; } } },
    shunpo2(a, c, t, q, k, b) { RUNS.shunpo(a, c, t, q, k, b); }, mawari(a, c, t, q, k, b) { RUNS.shunpo(a, c, t, q, k, b); },
    /* ===== 縮地 ===== */
    shukuchi(a, c, t, q, k, b) { const ren = b.id === 'renshuku'; if (!b.ph) { if (t < (ren ? 4 : 7) || (held(b.i) && got('dasshin') && t < HOLD + 2)) { c.clip('shunpo', 0.05 + 0.02 * t); c.body(0.1, 1.02, 0.9); return; } b.ph = 1; b.p0 = t; if (held(b.i) && got('dasshin')) b.id = LAST.id = 'dasshin';
          const x0 = H.x, y0 = H.y; let to = null, e = null; if (b.id === 'dasshin') to = farSpot(); else { e = pickFar(b.s, ren ? LAST.seen : null); if (e) { LAST.seen.add(e); to = behind(e); } }
          c.ghost(18); puff(x0, y0, 1.5); if (to) { H.x = to[0]; H.y = to[1]; const U = G.KENGO && G.KENGO.U; if (e && U && U.beam) { if (U.setE) U.setE(null); U.beam(x0, y0 - 0.5 * k, H.x, H.y - 0.5 * k, 3, '230,240,255', 12); } dust(H.x, H.y, 1.1); } turnTo(e || near(9)); H.inv = Math.max(H.inv, Math.round(14 * a.big)); endAt(a, t + 11, t + 6); if (b.id === 'dasshin') setCd('shukuchi', 360); }
      q = t - b.p0; c.clip('shunpo', 0.6 + 0.035 * q); c.body(0, 1, 0.9 + 0.009 * q); },
    renshuku(a, c, t, q, k, b) { RUNS.shukuchi(a, c, t, q, k, b); }, dasshin(a, c, t, q, k, b) { RUNS.shukuchi(a, c, t, q, k, b); },
    /* ===== 疾驅 ===== */
    shikku(a, c, t, q, k, b) { if (!b.max) b.max = 60; const on = !b.off && (t <= 8 || (held(b.i) && t <= b.max)); if (!on && !b.off) { b.off = 1; b.p0 = t; endAt(a, t + 7, t + 2); } if (b.off) { c.clip('land', 0.5); c.body(-0.06, 1, 0.97); return; }
      const s = stick(); if (s) { const m = 0.22; let x = b.u[0] + (s[0] - b.u[0]) * m, y = b.u[1] + (s[1] - b.u[1]) * m, L = Math.hypot(x, y); if (L < 0.15) { x = s[0]; y = s[1]; L = 1; } b.u = [x / L, y / L]; } if (Math.abs(b.u[0]) > 0.2) { H.face = a.face0 = Math.sign(b.u[0]); }
      const v = 0.115 * a.DM; if (!mv(b.u[0] * v, b.u[1] * v * 0.7)) b.off = b.off || (b.stk = (b.stk || 0) + 1) > 6 ? (b.p0 = t, endAt(a, t + 7, t + 2), 1) : 0; c.clip('run', (t * 0.045) % 1); c.body(0.24, 1.02, 0.98); if (t % 3 === 0) c.ghost(8); if (t % 5 === 0) dust(H.x - H.face * 0.3 * k, H.y, 0.6);
      for (const P of (G.EPROJ || [])) { if (P.dead) continue; const rel = (P.x - H.x) * H.face; if (rel > -0.3 * k && rel < 1.1 * k && Math.abs(P.y - H.y) < 0.5 * k) { P.dead = 1; spark(P.x, P.y - (P.z || 0.5 * k)); more(a); } }
      if (got('ram')) for (const e of foes()) { if ((e._ramT || 0) > G.t || Math.abs(e.x - H.x) > 0.5 * k + bx(e) || Math.abs(e.y - H.y) > 0.5 * k) continue; e._ramT = G.t + 40; if (bigE(e)) { spark(e.x, e.y - 0.5 * k, 1.4); continue; } trip(e, 40); if (NF().fly) NF().fly(e, 0.6, 1.5, Math.sign(e.x - H.x) || H.face); SC.shake = Math.max(SC.shake || 0, 4); more(a); used('shikku'); } },
    /* ===== 霧隱 ===== */
    kiri(a, c, t, q, k, b) { if (t <= 9) { go(a, t, 1, 9, 0.6, [-H.face, 0]); c.clip('backstep', 0.2 + 0.05 * t); c.body(0, 1, 0.95); return; } if (!b.ph) { if (held(b.i) && got('fuse')) { morph(a, t, 'fuse'); used('kiri'); } else { b.ph = 1; endAt(a, t + 5, t + 1); } return; }
      if (b.id === 'fuse') { if (!held(b.i) || G.t >= FOG.until) { if (!b.off) { b.off = 1; endAt(a, t + 6, t + 1); } } else if ((t - b.p0) % 15 === 0 && t > b.p0) { const v = Math.round(H.hpMax * 0.0125); if (H.hp < H.hpMax) { H.hp = Math.min(H.hpMax, H.hp + v); G.NUMS.push({ x: H.x, y: H.y - 0.8 * k, v: '+' + v, t: 0, col: '#8fe08f' }); } const d = G.RPG.d(); d.qi = Math.min(100, (d.qi || 0) + 1); } c.clip('jump_start', 0.12); c.body(0.05, 1.05, 0.8); return; }
      c.clip('backstep', 0.8); c.body(0, 1, 1); },
    fuse(a, c, t, q, k, b) { RUNS.kiri(a, c, t, q, k, b); },
    /* ===== 格擋 ===== */
    guard(a, c, t, q, k, b) { if (b.c) return hitBack(a, c, t, b); if (b.rec) { c.clip('guard_break', 0.3 + 0.6 * Math.min(1, (t - b.rec) / 24)); c.body(0.08, 1, 0.97); H.guard = false; return; }
      if (t > 180) { b.rec = t; a.kind = 'dodge'; endAt(a, t + 28, t + 26); return; }
      if (!held(b.i) && t >= 10 && !b.off) { b.off = 1; endAt(a, t + 2, t); }
      const s = stick(), e = near(5); if (got('gdash') && s && !b.gd && t > 6 && t > (b.gn || 0) && held(b.i)) { b.gd = t; b.gu = s; b.gD = Math.max(0.2, room(s, 2.6 * a.DM)); if (Math.abs(s[0]) > 0.2) H.face = a.face0 = Math.sign(s[0]); dust(H.x, H.y, 0.9); used('guard'); }
      if (b.gd) { const p = t - b.gd; go(a, p, 0, 15, b.gD, b.gu); if (p % 4 === 0) { c.ghost(8); dust(H.x - H.face * 0.3 * k, H.y, 0.5); } for (const P of (G.EPROJ || [])) { if (P.dead) continue; const rel = (P.x - H.x) * H.face; if (rel > -0.3 * k && rel < 1.0 * k && Math.abs(P.y - H.y) < 0.5 * k) { P.dead = 1; spark(P.x, P.y - (P.z || 0.5 * k)); } } if (p >= 16) { b.gd = 0; b.gn = t + 24; } } else if (e && !s) turnTo(e);
      c.clip('guard', Math.min(0.55, 0.1 + 0.09 * t)); c.body(b.gd ? 0.2 : 0, 1, b.gd ? 0.95 : 0.98); H.guard = true; },
    counter(a, c, t, q, k, b) { RUNS.guard(a, c, t, q, k, b); },
    jolt(a, c, t, q, k, b) { if (b.c) return hitBack(a, c, t, b); const HD = held(b.i); if (t === 1) { const e = near(5); turnTo(e); if (G.VX && G.VX.ring) G.VX.ring({ x: H.x, y: H.y, z: 0.5, sq: 1, r0: 0.9, r1: 0.25, life: 16, col: '255,214,140', lw: 0.05 }); }
      if (!b.rec && ((!HD && t > 12) || t >= 72)) { b.rec = t; a.kind = 'dodge'; H.guard = false; endAt(a, t + 30, t + 28); } if (b.rec) { H.guard = false; c.clip('guard_break', 0.2 + 0.7 * Math.min(1, (t - b.rec) / 26)); c.body(0.1, 1, 0.96); return; }
      H.guard = true; if (t % 12 === 1) { const E = (t * 7) % 3; G.FX.push({ k: 'spark', x: H.x + H.face * (10 + E * 5), y: H.y - 0.6 * k, vx: H.face * 0.6, vy: -1.2, t: 0, life: 16 }); } c.clip('guard', 0.25 + 0.1 * Math.sin(t * 0.3)); c.body(-0.1, 1.03, 0.93); } };
  /* 空翻：從 s 到 to，最高 h；dir＝1 往前翻、−1 往後翻 */
  function fly2(a, c, q, T, m, dir) { if (q < T) { const p = (q + 1) / T, r = 1 / Math.max(1, T - q), x = H.x + (m.to[0] - H.x) * r, y = H.y + (m.to[1] - H.y) * r; if (SC.walkable(x, y)) { H.x = x; H.y = y; } steer(a); c.hop(Math.max(0.01, 4 * p * (1 - p) * m.h)); c.clip(p < 0.16 ? 'jump_start' : 'air', p < 0.16 ? 0.5 + 3 * p : 0.5); c.body(dir * 2 * PI * Math.min(1, Math.max(0, (p - 0.08) / 0.84)), 1, 1); a.bx.h = 4 * p * (1 - p) * m.h; a.bx.air = 1; if (q % 4 === 0) c.ghost(9); } else { a.bx.air = 0; c.hop(0); c.body(0, 1, 0.93); c.clip('land', 0.3 + 0.1 * (q - T)); } }
  function slide(i) { const u = H.act && H.act.bx && H.act.bx.u, s = stick(), a = begin('dash', 'slide', i, { clip: 'slide', T: 30, inv: 16, free: 1 }); if (a) { a.bx.u = s || u || [H.face, 0]; if (Math.abs(a.bx.u[0]) > 0.2) H.face = a.face0 = Math.sign(a.bx.u[0]); } return a; }
  function djump(a) { const b = a.bx, t = H.t, h = b.h || 0; b.dj = 1; b.id = 'djump'; if (LAST) { LAST.id = 'djump'; LAST.t0 = G.t; LAST.pf = 0; } b.p0 = t; b.J = { h0: h, h: 1.0 * lift(), T: 38, D: 1.8 * a.DM, u: stick() || [0, 0], sp: 1 }; if (Math.abs(b.J.u[0]) > 0.2) H.face = a.face0 = Math.sign(b.J.u[0]); endAt(a, t + 44, t + 38 + (TL('leap') >= 10 ? 0 : 3)); if (G.VX && G.VX.ring) G.VX.ring({ x: H.x, y: H.y, z: h, sq: 0.35, r0: 0.1, r1: 0.6, life: 14, col: '220,235,255', lw: 0.05 }); used('jump'); }
  RUNS.djump = RUNS.jump;
  function more(a) { if (got('nonstop') && a.bx && a.bx.max) a.bx.max = Math.min(180, a.bx.max + 30); }
  function wrong(e, f) { e.face = f; e._wrT = G.t + 40; e._wrF = f; if (!bigE(e)) e.stun = Math.max(e.stun || 0, 24); say2(e, '？'); }
  const say2 = (e, t) => G.NUMS.push({ x: e.x, y: e.y - K(e.y) * (e.ratio || 1) - 8, v: t, t: 0, col: '#ffe08a' });
  /* 縮地找誰：推了方向＝那一邊最近的；沒推＝遠程、術士優先；seen＝已經去過的不選 */
  function pickFar(s, seen) { const k = K(H.y); let b = null, bs = 1e9; for (const e of foes()) { if (seen && seen.has(e)) continue; const d = dist(e); if (d > 8 * k) continue; let v = d; if (s) { const dx = e.x - H.x, dy = e.y - H.y, L = Math.hypot(dx, dy) || 1, al = (dx * s[0] + dy * s[1]) / L; if (al < 0.3) continue; v = d * (2 - al); } else if (!(e._fc === 'ranged' || e._fc === 'spirit')) v += 8 * k; if (v < bs) { bs = v; b = e; } } return b; }
  function behind(e) { const k = K(e.y), f = e.face || Math.sign(H.x - e.x) || 1, g = bx(e) + 0.7 * k, R = flood(Math.min(1400, dist(e) + 3 * k)), pick = (x, y, lim) => { let b = null, bd = lim; for (const p of R) { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = p; } } return b; }; return pick(e.x - f * g, e.y, 0.5 * k) || pick(e.x + f * g, e.y, 0.5 * k) || pick(e.x, e.y, 2.5 * k); }
  /* 離敵人最遠的空地；避開出口（不會因為閃過去就換地圖）和地圖邊緣 */
  function exitD(x, y) { let d = 1e9; for (const p of (SC.def.portals || [])) { const L = p.line; if (Array.isArray(L)) for (const q of Array.isArray(L[0]) ? L : [[L[0], L[1]], [L[2], L[3]]]) d = Math.min(d, Math.hypot(q[0] - x, q[1] - y)); if (p.rect) d = Math.min(d, Math.hypot(Math.max(p.rect[0] - x, 0, x - p.rect[2]), Math.max(p.rect[1] - y, 0, y - p.rect[3]))); if (p.arrival) d = Math.min(d, Math.hypot(p.arrival[0] - x, p.arrival[1] - y)); } return d; }
  function farSpot() { const k = K(H.y), L = foes(), R = flood(6 * k), has = new Set(R.map(p => Math.round((p[0] - H.x) / 22) + ',' + Math.round((p[1] - H.y) / 22))); let b = null, bs = -1; for (const p of R) { if (Math.hypot(p[0] - H.x, p[1] - H.y) < 1.5 * k) continue; const a = Math.round((p[0] - H.x) / 22), c = Math.round((p[1] - H.y) / 22); let d = 1e9; for (const e of L) d = Math.min(d, Math.hypot(e.x - p[0], (e.y - p[1]) * 1.5)); if (!L.length) d = 3 * k; let v = Math.min(d, 7 * k); for (const [x, y] of [[2, 0], [-2, 0], [0, 1], [0, -1], [0, 2], [0, -2]]) if (!has.has((a + x) + ',' + (c + y))) v *= 0.86; if (exitD(p[0], p[1]) < 2.2 * k) v *= 0.15; if (v > bs) { bs = v; b = p; } } return b; }
  function fog() { const k = K(H.y); FOG = { until: G.t + 120, x: H.x, y: H.y, lure: 0 };
    for (const e of G.E) { if (!alive(e) || Math.hypot(e.x - H.x, (e.y - H.y) * 1.5) > 6.5 * k) continue; e._kiriT = FOG.until; e.cd = Math.max(e.cd || 0, 120); e._fireT = Math.max(e._fireT || 0, FOG.until); for (const m of ['_m1', '_m2', '_m3']) e[m] = Math.max(e[m] || 0, FOG.until); }
    const AF = G.AFX; if (AF) { const x = H.x, y = H.y; if (AF.pre) AF.pre(['b_kyubi', 'b_shuten']); for (const [dx, dy, d, sz] of [[0, 0.05, 0, 2.6], [-1.1, 0.1, 3, 2.2], [1.1, -0.05, 5, 2.2], [-0.5, -0.3, 9, 2.0], [0.6, 0.3, 12, 2.0], [0, -0.1, 24, 2.4], [-0.9, 0.2, 38, 2.0], [0.9, 0, 52, 2.0], [0, 0.1, 66, 2.3], [-0.6, -0.1, 82, 2.0], [0.6, 0.1, 94, 2.0]]) AF.play('b_kyubi', 'kyubi_clone_smoke', { x: x + dx * k, y: y + dy * k + 0.15 * k, size: k * sz, anc: 'b', tpf: 8, delay: d, a: 0.9, flip: dx < 0 });
      for (const [dx, dy, d, fl] of [[-1.0, 0.05, 0, 0], [1.0, -0.05, 4, 1], [0, 0.25, 16, 0], [-0.6, -0.25, 34, 1], [0.7, 0.25, 50, 0], [-0.2, -0.05, 66, 1], [0.4, 0.1, 82, 0]]) AF.play('b_shuten', 'shuten_mist', { x: x + dx * k, y: y + dy * k - 0.3 * k, size: k * rnd(2.4, 3.0), tpf: 7, delay: d, flip: !!fl }); } }
  function lure() { FOG.lure = 1; FOG.until = G.t + 120; LAST.id = 'lure'; LAST.t0 = G.t; for (const e of G.E) if (alive(e) && !e.boss && !e.bb && Math.hypot(e.x - FOG.x, (e.y - FOG.y) * 1.5) < 7 * K(H.y)) { e._kiriT = FOG.until; e._lureT = FOG.until; e._fireT = Math.max(e._fireT || 0, FOG.until); say2(e, '！'); } if (H.act && H.act.bx && H.act.bx.id !== 'lure') endAt(H.act, H.t + 4, H.t + 1); used('kiri'); }

  /* ---------- 格擋被打到 ---------- */
  const PW = { katana: [1, 2.4], nodachi: [1.3, 2.6], naginata: [1.5, 3.4], yari: [1.3, 2.3], yumi: [0.7, 2.6], teppo: [1.2, 2.4] };   /* 實測：普攻第一刀、最後一刀的倍率；反擊＝第一刀 ×2，超反擊＝最後一刀 ×4 */
  function guardHit(a, c, e) { const b = a.bx; if (b.c || b.rec) return; H.inv = Math.max(H.inv, 8); const k = K(H.y); spark(H.x + H.face * 12, H.y - 0.55 * k, 1.5); G.hitstop = Math.max(G.hitstop || 0, 4); if (LAST && !LAST.pf && G.t - a.t0 <= pfW()) { LAST.pf = 1; perfect(e); } used('guard');
    if (b.id === 'guard' || !e) { if (e && !bigE(e)) e.stun = Math.max(e.stun || 0, 14); mv(-H.face * 0.08, 0); SC.shake = Math.max(SC.shake || 0, 2); return; }
    b.c = { t0: H.t, e, J: b.id === 'jolt' }; b.gd = 0; if (b.c.J) { a.T = H.t + 40; a.c.cx = [H.t + 30, H.t + 30]; } }
  function hitBack(a, c, t, b) { const C = b.c, q = t - C.t0, k = c.hh, at = C.J ? 7 : 4; H.guard = !C.J; H.inv = Math.max(H.inv, 4); if (q === 1) { turnTo(C.e); if (C.J) { G.slowT = Math.max(G.slowT || 0, 8); c.ghost(16); } }
    c.clip('counter', C.J ? (q < at ? 0.05 + 0.04 * q : 0.35 + 0.02 * (q - at)) : 0.1 + 0.055 * q); c.body(C.J && q >= at && q < at + 8 ? 0.16 : 0, 1, 1);
    if (q === at) { const e = C.e; if (alive(e)) { const d = Math.abs(e.x - H.x) / k; if (d > 1.1 && d < 3.2) mv(H.face * Math.min(1, d - 0.9), 0); G.hitN(a, () => { const P = PW[W.curId()] || PW.katana; G.damageOni(e, C.J ? 4 * P[1] : 2 * P[0], C.J, false); }); if (e.st !== 'dead') { e.stun = Math.max(e.stun || 0, C.J ? 50 : 24); if (C.J && NF().fly) NF().fly(e, 0.9, 2.2, H.face); }
        if (G.VX && G.VX.impact) G.VX.impact(e, C.J ? 'heavy' : 'mid', 'cut'); } const KT = G.KT; if (W.curId() === 'katana' && KT && KT.on && KT.on() && KT.kts) KT.kts(C.J ? 'M03' : 'A02', H.x, H.y, H.face); else if (G.KF && G.KF.smear) G.KF.smear({ x: H.x, y: H.y, cy: 0.55, f: H.face, r: C.J ? 1.7 : 1.35, sq: 0.36, rot: 0, a0: -2.5, a1: 1.0, w: C.J ? 0.5 : 0.36, dur: 4, life: 16, trail: 2.4, tier: C.J ? 1 : 0, lit: 1 }); G.hitstop = C.J ? 10 : 6; SC.shake = C.J ? 9 : 5; }
    if (!C.J && q >= 15) { b.c = null; if (!held(b.i)) { b.off = 1; endAt(a, t + 2, t); } } }
  /* 頭目、箭、特殊招打在正面的格擋上：擋七成；學會反擊就還手 */
  function blocked(srcX) { const a = H.act, b = a && a.bx; if (!b || b.sys !== 'guard') return false; if (b.c) return true; if (G.PRJ && b.gd) { spark(H.x + H.face * 14, H.y - 0.55 * K(H.y)); return true; } if (G.PRJ) { used('guard'); return false; }
    const e = near(2.6, e => Math.sign(e.x - H.x) === H.face); const jolt = b.id === 'jolt'; guardHit(a, null, b.id === 'guard' ? null : e); return jolt && !!e; }

  /* ---------- 完美閃避 ---------- */
  function pfW() { let w = 12 + 6 * TL('dodge'); if (GR.jd().cur === 'kensei') w *= 1.5; return Math.round(w); }   /* 0.2 秒；見切每級 +0.1 秒；劍聖 ×1.5 */
  const pfo = () => (LAST && !LAST.pf && G.t - LAST.t0 <= pfW() && LAST.sys !== 'guard' ? LAST : null);
  G.FOEHIT = function (e, srcX) { const L = pfo(); if (!L) return; L.pf = 1; H.inv = Math.max(H.inv, 14); const a = H.act; if (a && a.bx && a.bx.sys === 'shikku') more(a);
    perfect(e || near(4, o => srcX === undefined || Math.abs(o.x - srcX) < 2.5 * K(H.y))); };
  function perfect(e) { const B = G.BODY, k = K(H.y), n = Math.round(36 + 3.6 * TL('counter')); if (B) B.pf++; H._pfT = G.t; H._pfU = 0;
    if (e && alive(e)) { e.stun = Math.max(e.stun || 0, e.boss || e.bb ? Math.round(n / 3) : n); e.flash = 4; const f = e.face || 1, x = e.x + f * 0.3 * k; if (!e.boss && !e.bb && SC.walkable(x, e.y)) e.x = x; }
    if (TL('counter') >= 5) for (const o of foes()) if (o !== e && dist(o) < 3.5 * k) o.stun = Math.max(o.stun || 0, o.boss || o.bb ? Math.round(n / 3) : n);
    SLOW = G.t + (TL('dodge') >= 5 ? 42 : 21); for (const s of W.slots().M) if (SYS[s]) H.cd[ck(s)] = 0; const d = G.RPG.d(); d.qi = Math.min(100, (d.qi || 0) + 15); G.BUFF.add('atk', 30, 60); CTR.until = G.t + 48;
    { const L = TL('kaiki'); if (L) H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.005 * L); if (L >= 5) KQ = G.t + 300; if (L >= 10) for (const q in H.cd) if (!/^[km]:/.test(q)) H.cd[q] = Math.max(0, H.cd[q] - 180); if (TL('spare') >= 10) { SPR.n = SPR.max(); SPR.t = 0; } }   /* 回息、備步 10 級 */
    const VX = G.VX, L = LAST, x = L ? L.ox : H.x, y = L ? L.oy : H.y; if (VX) { VX.dim && VX.dim(24, 0.4); if (VX.ghost) { const X = H.x, Y = H.y; H.x = x; H.y = y; try { VX.ghost(26); } finally { H.x = X; H.y = Y; } } } if (G.KF && G.KF.light) G.KF.light(H.x, H.y, 1.4, 20, 0.55, 0.6); flash(); say('見切'); if (G.CMB2 && G.CMB2.cue) G.CMB2.cue('kin'); G.hitstop = Math.max(G.hitstop || 0, 6); }
  function flash() { const k = K(H.y), AF = G.AFX; if (AF) AF.play('b_yoshitsune', 'fx_yoshitsune_sheath_flash', { x: H.x, y: H.y - 0.62 * k - (H.hop || 0), size: k * 1.3, add: 1, tpf: 3 }); }
  /* 在空中（高過半個身子）：地上的招、近身揮砍打不到 */
  const air = () => { const a = H.act; return !!(a && a.bx && a.bx.air && (a.bx.h || 0) > 0.5); };
  /* 受身：被打中時按身法鍵，翻身脫離；見切 10 級：剛被打中（0.05 秒內）算完美 */
  function ukemi(i, sys) { const L = TL('decoy'), stn = H._stn > 0, k = K(H.y);
    if (!stn && G.t - HP.t <= 3 && HP.d > 0 && G.TRAIN10 && G.TRAIN10.mikiri && G.TRAIN10.mikiri()) { H.hp = Math.min(H.hpMax, H.hp + HP.d); HP.d = 0; H.act = null; H.st = 'idle'; const e = near(3); if (e) H.face = Math.sign(e.x - H.x) || H.face; if (rollAway(i)) { LAST.pf = 1; perfect(e); } return; }
    if (!L || G.t - UK < 480 - 24 * L || (stn && L < 10)) return; UK = G.t; H._stn = 0; if (L >= 5 && HP.d > 0 && G.t - HP.t < 40) { H.hp = Math.min(H.hpMax, H.hp + Math.round(HP.d / 2)); HP.d = 0; } H.act = null; H.st = 'idle'; const e = near(3); if (e) H.face = Math.sign(e.x - H.x) || H.face; if (rollAway(i)) say('受身', '#bfe8ff'); }
  /* 脫縛 10 級：被抓住、定住時按身法掙脫（10 秒一次）；抓著人的敵人鬆手 */
  function breakFree(i) { UB = G.t; H._stn = 0; if (G.HDEB && G.HDEB.clear) G.HDEB.clear(); const k = K(H.y); for (const e of G.E) { const m = e.mv; if (alive(e) && !e.boss && !e.bb && m && (m.hold || m.got || m.pl || m.g) && dist(e) < 3 * k) { e.stun = Math.max(e.stun || 0, 40); e.st = 'hurt'; e.t = 0; } }
    H.act = null; H.st = 'idle'; const e = near(3); if (e) H.face = Math.sign(e.x - H.x) || H.face; const a = rollAway(i); if (a) { say('脫身', '#bfe8ff'); puff(H.x, H.y, 1.4); } return !!a; }
  function rollAway(i) { const a = begin('roll', 'broll', i, { clip: 'dodge', T: 40, inv: 22, free: 1, quiet: 1 }); if (a) { const s = stick(); a.bx.back = 1; a.bx.ph = 1; a.bx.p0 = 1; a.bx.u = s || [-H.face, 0]; } return a; }

  /* ---------- 每格：接在主角步進後面 ---------- */
  function hpSee() { if (H.hp < HP.v - 0.5) { HP.d = HP.v - H.hp; HP.t = G.t; } HP.v = H.hp; }
  let CB = null; const sync = () => { if (CB && H.act !== CB) { leave(CB); CB = null; } if (H.act && H.act.bx) CB = H.act; };   /* 身法被打斷（受傷、換招）也要收尾 */
  let pa = null; const isMelee = () => !/yumi|teppo/.test(W.curId ? W.curId() : '');
  function nearIn(f, maxK, dyK) { const k = K(H.y); let b = null, bd = 1e9; for (const e of foes()) { const rel = (e.x - H.x) * f, dy = Math.abs(e.y - H.y); if (rel < 0.1 * k || rel > maxK * k || dy > (dyK || 0.8) * k) continue; if (rel < bd) { bd = rel; b = e; } } return b; }
  (function hkH() { if (!G.heroStep || !(G.MV2 && G.MV2.mx)) return G.WAIT(hkH, 50); const s0 = G.heroStep; G.heroStep = function () { const IN = G.IN || {}, atk0 = !!IN.atk, a0 = H.act, mode = G.mode === 'play'; if (mode && G.RPG.d()) BA(); hpSee(); sync();   /* 被打中的那幾格畫面會停住，所以進來先看一次血量 */
      /* 殘身 10 級：身法中不會被抓住、吸住（外力把人拉走就拉回來） */
      if (mode && PX && H.act && H.act.bx && H.act === PX.a && TL('after') >= 10) { H._stn = 0; const d = Math.hypot(H.x - PX.x, H.y - PX.y); if (d > 0.5 && d < 2.5 * K(H.y) && SC.walkable(PX.x, PX.y)) { H.x = PX.x; H.y = PX.y; } }
      if (H._stn > 0 && mode) for (const i of [0, 1]) if (IN['m' + (i + 1)]) { IN['m' + (i + 1)] = false; press(i, true); }
      const r = s0.apply(this, arguments);
      try { const a = H.act; sync();
        hpSee();
        if (!a) { if (H.st === 'walk' && H.run) RUN = Math.min(400, RUN + 1); else if (H.st !== 'walk') RUN = 0; }
        if (ILL) { if (G.t >= ILL.until || (a && /atk|skill|ult|hurt/.test(a.kind))) { G.BUNSHIN.clear(true); ILL = null; } else H.inv = Math.max(H.inv, 3); }
        if (a && a.bx && a.bx.sys === 'guard' && atk0 && !a.bx.c && !a.bx.rec && H.t >= 6) { leave(a); H.act = null; H.st = 'idle'; H.t = 0; IN.atk = true; }   /* 格擋中按「斬」：收架出刀 */
        /* 動作中按「斬」：做完馬上出普攻 */
        if (a && a.bx && atk0 && a.bx.sys !== 'guard' && (H.t >= a.T - 8 || H.t < 2)) a.bx.atk = 1; if (a0 && a0.bx && a0.bx.atk && !a) { a0.bx.atk = 0; IN.atk = true; }
        /* 完美之後的那一刀：貼到最近的敵人面前，這一刀 ×1.8 */
        if (G.t < CTR.until && atk0 && a && a.kind === 'atk' && a !== pa && !a._ctr) { CTR.until = 0; const e = nearIn(H.face || 1, 2.5, 1.4) || nearIn(-(H.face || 1), 2.5, 1.4); if (e) { const k = K(e.y), dir = Math.sign(H.x - e.x) || -1, q = ray(H.x, H.y, e.x + dir * (0.6 * k + bx(e)), e.y); if (isMelee()) { H.x = q[0]; H.y = q[1]; } H.face = -dir; a.face0 = H.face; } a._ctr = 1; flash();
          if (W.curId() === 'katana' && G.heroStartAct('iai_basic', 'skill', { mult: 1 })) { H.act._ctr = 1; const F = G.SLASHFX; if (G.KTSLASH !== false && F && F.ktSpr && F.hasIm('kt_S01')) { const z = H.act, at = (z.ev && z.ev[0] ? z.ev[0].at : 8); z._kt = 1; G.STORY.later(Math.max(1, at - 2), () => { if (H.act === z) F.ktSpr('S01', H.x, H.y, H.face || 1); }); } else thinLine(); } }
        if (CTR.chase && G.t < CTR.chase && a && a.kind === 'atk' && a !== pa) { a._chase = 1; CTR.chase = 0; }   /* 瞬步停在背後的下一刀 ×1.2 */
        /* 身法中保留連段：招式鍵接續與秘傳配方時間暫停（每次最多 24 格） */
        if (a && a.bx) { a._cp = (a._cp || 0) + 1; if (a._cp <= 24) { if (H.chainSt && H.chainSt.win > 0) H.chainSt.win++; const M = G.MV2, hl = M.hist && M.hist[M.hist.length - 1]; if (hl && hl.tEnd) hl.tEnd++; if (H.hidenRdy && H.hidenRdy.end) H.hidenRdy.end++; } }
        /* 備步：存次數；回息 5 級：5 秒內每秒回 2 氣力 */
        if (mode) { const mx = SPR.max(); if (SPR.n > mx) SPR.n = mx; if (SPR.n < mx && ++SPR.t >= SPR.every()) { SPR.t = 0; SPR.n++; } if (G.t < KQ && G.t % 60 === 0) { const d = G.RPG.d(); d.qi = Math.min(100, (d.qi || 0) + 2); } }
        PX = H.act && H.act.bx ? { a: H.act, x: H.x, y: H.y } : null;
        pa = H.act; } catch (x) { console.warn('body', x); }
      return r; }; })();
  function thinLine() { const k = K(H.y), f = H.face || 1, y = H.y - 0.55 * k, AF = G.AFX; if (!AF) return; AF.play('b_yoshitsune', 'fx_yoshitsune_iai_slash', { x: H.x + f * 0.9 * k, y, size: k * 2.2, flip: f < 0, add: 1, tpf: 3 }); }
  (function hkDm(n) { n = n || 0; if (!G.damageOni) { if (n < 300) setTimeout(() => hkDm(n + 1), 60); return; } const d0 = G.damageOni; G.damageOni = function (e, m) { const a = H.act; if (a && (a._ctr || a._chase) && typeof m === 'number') { const L = Array.from(arguments); L[1] = m * (a._ctr ? 1.8 : 1.2); return d0.apply(this, L); } return d0.apply(this, arguments); }; })(0);
  /* 敵人這一格：霧裡找不到人、被引到霧那裡、轉錯邊、完美閃避後變慢 */
  (function hkO() { if (!G.oniStep) return G.WAIT(hkO, 80); const o0 = G.oniStep; G.oniStep = function (e) { if (!e || e.ally) return o0.apply(this, arguments);
      if (G.t < SLOW && !e.boss && !e.bb && e.st !== 'dead' && G.t % 3) return;
      if (e._kiriT && G.t < e._kiriT) { e.cd = Math.max(e.cd || 0, 2); e._fireT = Math.max(e._fireT || 0, G.t + 2);
        if (e._lureT > G.t && alive(e) && e.st !== 'atk') { const x = H.x, y = H.y, j = (e.idx || 0) % 6 / 6 * 2 * PI, k = K(FOG.y); const dx = FOG.x + Math.cos(j) * 0.55 * k - e.x, dy = FOG.y + Math.sin(j) * 0.22 * k - e.y, d = Math.hypot(dx, dy); H.x = FOG.x; H.y = FOG.y; try { o0.apply(this, arguments); if (d > 6) { const v = Math.min(d, 0.04 * k); G.tryMove(e, dx / d * v, dy / d * v); if (Math.abs(dx) > 4) e.face = Math.sign(dx); } } finally { H.x = x; H.y = y; } return; } }
      const r = o0.apply(this, arguments); if (e._wrT > G.t) e.face = e._wrF; return r; }; })();
  /* 煙霧圖：裝了霧隱或衝刺（幻象）、縮地才預載（換地圖會被清掉，每 3 秒看一次） */
  setInterval(() => { let sl = null; try { sl = W.slots(); } catch (_) {} const A = G.AFX; if (!A || !A.pre || !sl || !sl.M) return; const need = []; if (sl.M.some(m => /kiri|dash|shukuchi/.test(m)) && !A.ok('b_kyubi', 'kyubi_clone_smoke')) need.push('b_kyubi'); if (sl.M.includes('kiri') && !A.ok('b_shuten', 'shuten_mist')) need.push('b_shuten'); if (need.length) A.pre(need); }, 3000);
  { const en0 = G.STORY.onEnter; G.STORY.onEnter = function () { LAST = null; ILL = null; FOG = { until: 0, x: 0, y: 0, lure: 0 }; RUN = 0; SLOW = 0; return en0.apply(this, arguments); }; }

  /* ---------- 修練頁：目前／下一級的實際數值 ---------- */
  const fx = v => (Math.round(v * 100) / 100).toString();
  GR.tNow = function (id, lv) { const s = f => fx(f / 60) + ' 秒';
    if (id === 'dodge') return '完美判定 ' + fx(0.2 + 0.1 * lv) + ' 秒';
    if (id === 'counter') return '站不穩 ' + fx(0.6 + 0.06 * lv) + ' 秒';
    if (id === 'dash') return '動作做到 ' + Math.round(Math.max(15, 60 - 4.5 * lv)) + '% 就能接';
    if (id === 'decoy') return lv ? '冷卻 ' + fx(8 - 0.4 * lv) + ' 秒' : '';
    if (id === 'sprint') return '移動速度 +' + 2 * lv + '%';
    if (id === 'light' && GR.tLv && lv !== GR.tLv('light')) return '冷卻再 −8%';
    if (id === 'light') { const b = W.cur && W.cur(), m = GR.dodgeMul(), one = (q, n, c) => n + ' ' + s(Math.max(FLOOR[q] || 6, Math.round(c * m))); return b && b.BD ? [one('shunpo', '瞬步', b.BD.shunpo.cd), one('dash', '幻象', 480), one('kiri', '霧隱', 360)].join('、') : ''; }
    if (id === 'leap') return '距離、高度 +' + 3 * lv + '%';
    if (id === 'after') return '無敵時間 +' + fx(0.01 * lv) + ' 秒';
    if (id === 'spare') return lv ? '每 ' + fx(12 - 0.6 * lv) + ' 秒多存 1 次' : '';
    if (id === 'unbind') return '受到的傷害 −' + 2 * lv + '%';
    if (id === 'kaiki') return '回復 ' + fx(0.5 * lv) + '% 生命';
    const ef = GR.tEff ? GR.tEff(lv) : lv;
    if (id === 'potion') return lv ? '生命低於 ' + fx(30 + 3 * ef) + '% 時用藥' : '';
    if (id === 'medic') return '藥水冷卻 ' + fx(5 - 0.2 * ef) + ' 秒';
    if (id === 'kyugo') return '扶起要 ' + fx(2 - 0.1 * ef) + ' 秒';
    return ''; };
  /* 一次免費重配（r3.896.0 修練重新規劃；上一次是 r3.848.0 身法） */
  if (GR.tResetCost && GR.tReset) { const rc0 = GR.tResetCost.bind(GR), rs0 = GR.tReset.bind(GR), FL = () => (G.SAVE && G.SAVE.data && G.SAVE.data.flags) || {};
    GR.tResetCost = function () { return FL().tFree896 ? rc0() : 0; }; GR.tReset = function () { const free = !FL().tFree896; const r = rs0.apply(this, arguments); if (free) { FL().tFree896 = 1; G.SAVE.markDirty && G.SAVE.markDirty(); } return r; }; }
  G.BODY2 = { SYS, NAME, NEED, SURE, CTR, press, anyTime, air, blocked, pfo, perfect, pfW, got, nextOf, SPR, soft: () => !!(LAST && LAST.sys !== 'guard' && (G.t - LAST.end <= 60 || (H.act && H.act === LAST.a))), count: s => BA().n[s] || 0, learn: id => { BA().got[id] = 1; }, forget: () => { G.RPG.d().bart = { got: {}, n: {} }; }, last: () => LAST, get FOG() { return FOG; } };
}));
