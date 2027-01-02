/* ==========================================================================
 * 神諭之地 — 249_olympus.js
 * 版本    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.892.0  (2027-01-02)　障礙物（大石、倒樹）放到 86 張地圖，怪掉的東西、要調查的東西不會被擋住；奧丁大廳、奧林匹斯神殿各 12 位士兵，站崗的擋得住人；奧丁坐上王座、宙斯坐著不再跳動；六位新居民（忒亞、卡利俄佩、蘭之助、阿濱、杜若、荷娘）；第一章赤鬼先打完才輪到其他任務；夥伴不再打空氣；看板任務的地圖分散
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 說明    : 希臘外傳：地圖、怪、頭目、競技場、劇情
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           2310　249_ol_base
 *           2320　250_ol_mobs
 *           2330　251_ol_bosses
 *           2340　252_ol_field
 *           2350　253_ol_arena
 *           2360　254_ol_story
 * ========================================================================== */

/* ■ 249_ol_base
 * 說明    : 一、地圖：O01 克里特・迷宮之門、O02 石像之庭、O03 呂基亞火山谷（west 出口回 O04 神殿）、O04 奧林匹斯神殿（雲橋金環 ↔ O05；左下光圈回 E01）、
 *               O05 奧林匹斯競技場。劇情、魔物、頭目另批；目前從測試選單「地圖 › 外傳」進入。
 *           二、頭目結界（O01～O03）：預設封住右側約四分之一（擋路＋金色光牆循環）。G.OL.barrier(map,'dissolve') 播消散，第 8 格打開；'seal' 重新封住。
 *               每次進圖依狀態重建；尚未有劇情旗標前一律封住（ol_minotaur／ol_medusa／ol_chimera 之後預設打開）。
 *           三、石像掩體（O02）：四座近景石像依腳底 y 與角色排序；碰撞在 world.json。G.OL.hidden(sx,sy,tx,ty)＝凝視線是否被任一石像擋住（美杜莎用）。
 *           四、競技場暴雨（O05）：G.OL.storm(true／false) 切換底圖（淡入淡出）。
 * 素材    : a/ol/layers.json、a/ol/O0x_barrier_idle／dissolve.webp、O02_statue_cover_*.webp、O05_storm.webp
 * 依賴    : 02_scene（obstacles／walkable）、226（OCC 排序）、245_vp_base（路邊事件排除）
 */
G.MOD(2310, '249_ol_base', (function () {
  'use strict';
  const SC = G.SC, ctx = G.ctx, TK = 1000 / 60, F = G.FN.flags;
  let LAY = null; fetch('a/ol/layers.json?v=' + G.VER).then(r => r.json()).then(j => { LAY = j; }).catch(() => {});
  const IM = {}; const img = n => { let im = IM[n]; if (!im) { im = IM[n] = new Image(); im.src = 'a/ol/' + n + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  const L = () => LAY && LAY[SC.id];
  const DONE = { O01: 'ol_minotaur', O02: 'ol_medusa', O03: 'ol_chimera' };
  /* ---------- 結界 ---------- */
  const BR = { map: null, st: 'sealed', t0: 0, poly: null };
  function setPoly(on) { const d = SC.def; if (!d) return; if (BR.poly) { d.obstacles = d.obstacles.filter(o => o !== BR.poly); BR.poly = null; }
    if (on && L() && L().barrier) { BR.poly = L().barrier.poly.map(p => p.slice()); d.obstacles.push(BR.poly); } }
  function brReset() { BR.map = SC.id; BR.t0 = G.t; const b = L() && L().barrier; if (!b) { BR.st = 'open'; setPoly(false); return; } BR.st = F()[DONE[SC.id]] ? 'open' : 'sealed'; setPoly(BR.st !== 'open'); }
  function barrier(map, cmd) { if (SC.id !== map || !L() || !L().barrier) return false; if (cmd === 'dissolve') { if (BR.st !== 'sealed') return false; BR.st = 'dissolving'; BR.t0 = G.t; return true; }
    if (cmd === 'seal') { BR.st = 'sealed'; BR.t0 = G.t; setPoly(true); return true; } if (cmd === 'open') { BR.st = 'open'; setPoly(false); return true; } return false; }
  function brStep() { if (!LAY || !SC.def) return; if (BR.map !== SC.id) brReset();
    if (BR.st === 'dissolving') { const b = L().barrier, ms = (G.t - BR.t0) * TK, M = b.dissolve.ms; let s = 0, i = 0; for (; i < M.length; i++) { s += M[i]; if (ms < s) break; } if (i >= 7) { BR.st = 'open'; setPoly(false); } } }
  function brDraw() { const b = L() && L().barrier; if (!b || BR.st === 'open') return; const A0 = BR.st === 'sealed' ? b.idle : b.dissolve, im = img(A0.img); if (!im) return;
    const tot = A0.ms.reduce((a, c) => a + c, 0); let ms = (G.t - BR.t0) * TK; if (BR.st === 'sealed') ms %= tot; let i = 0, s = 0; for (; i < A0.ms.length - 1; i++) { s += A0.ms[i]; if (ms < s) break; }
    const r = A0.rects[i]; ctx.drawImage(im, r[0], r[1], r[2], r[3], b.pos[0] - b.anc[0], b.pos[1] - b.anc[1], r[2], r[3]); }
  /* 光牆是斜的：排序 y 取主角所在 x 對應的牆線位置 */
  const segY = b => { const [[x0, y0], [x1, y1]] = b.seg, q = Math.max(0, Math.min(1, (G.H.x - x0) / ((x1 - x0) || 1))); return y0 + (y1 - y0) * q; };
  /* ---------- 石像掩體 ---------- */
  const drawCover = c => { const im = img(c.img); if (im) ctx.drawImage(im, c.pos[0] - c.anc[0], c.pos[1] - c.anc[1], c.size[0], c.size[1]); };
  function segHit(ax, ay, bx, by, P) { const n = P.length; for (let i = 0; i < n; i++) { const [cx, cy] = P[i], [dx, dy] = P[(i + 1) % n], d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx); if (!d) continue;
      const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / d, u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return true; } return false; }
  const hidden = (sx, sy, tx, ty) => { const c = L() && L().covers; return !!(c && c.some(o => segHit(sx, sy, tx, ty, o.poly))); };
  /* ---------- 競技場暴雨 ---------- */
  const STM = { on: false, a: 0 };
  (function hkO() { const O = G.OCC; if (!O || !O.add) return G.WAIT(hkO, 80); const oa = O.add.bind(O);
    O.add = function (Ls) { oa(Ls); const l = L(); if (!l) return; if (l.covers) for (const c of l.covers) Ls.push({ y: c.pos[1], oc: { fn: () => drawCover(c) } }); if (l.barrier && BR.st !== 'open') Ls.push({ y: segY(l.barrier), oc: { fn: brDraw } }); }; })();
  const dl0 = G.drawLoot; G.drawLoot = function () { if (SC.id === 'O05') { STM.a += ((STM.on ? 1 : 0) - STM.a) * 0.04; if (STM.a > 0.01) { const im = img('O05_storm'); if (im) { ctx.save(); ctx.globalAlpha = Math.min(1, STM.a); ctx.drawImage(im, 0, 0, SC.def.w, SC.def.h); ctx.restore(); } } } return dl0.apply(this, arguments); };
  (function hkH() { if (!G.heroStep) return G.WAIT(hkH, 60); const hs0 = G.heroStep; G.heroStep = function () { try { brStep(); } catch (x) {} return hs0.apply(this, arguments); }; })();
  const en0 = SC.enter.bind(SC); SC.enter = function () { if (BR.poly && SC.def) { SC.def.obstacles = SC.def.obstacles.filter(o => o !== BR.poly); BR.poly = null; } BR.map = null; STM.on = false; STM.a = 0; return en0.apply(this, arguments); };
  /* 希臘地圖也不出日本的路邊事件 */
  (function he() { const EV = G.EV; if (!EV || !EV.enter) return G.WAIT(he, 80); const e0 = EV.enter; EV.enter = function (id) { if (/^O\d\d$/.test(id) && !(G.TK && G.TK.LIVE && G.TK.LIVE.on)) {   /* r3.826：天下爭霸的仗照常進場 */  EV.cur = null; EV.props = []; EV.wprops = []; G.NPC = G.NPC.filter(n => !n.wp); if (G.MYE && G.MYE.enter(id)) EV.cool = 1; return; }   /* r3.844.0：地圖上的妖怪（355）、堵路的東西（24）這裡也會有 */ return e0.apply(this, arguments); }; })();
  G.OL = { L: () => LAY, BR, barrier, hidden, storm: on => { STM.on = !!on; }, STM };
}));

/* ■ 250_ol_mobs
 * 說明    : 一般魔物：
 *             鷹身女妖　羽刃：三枚扇形飛刃。　　　　海妖賽蓮　誘惑之歌：持續吟唱，主角被往她身邊拉，每 0.5 秒小傷。
 *             獨眼巨人兵　擲岩：拋物線岩石，落地碎石。　　龍牙兵　方陣：附近最多 3 名舉盾一起推進，撞到擊退。
 *             半人馬弓手　跑射：橫移中連射三箭。　　　　薩堤爾　排笛：附近同伴 5 秒加速（出招間隔減半）。
 *             石化戰士　正面受到的傷害 −50%；盾擊擊退。　斯廷法利斯怪鳥　銅羽齊射：三鳥各三枚。
 *             恩普莎　火焰突進：直線衝刺，路上留火 2 秒。
 *           精英：拉米亞　尾鞭、蛇尾束縛（定身 1.2 秒＋擠壓）、幻影雙分身。
 *                 青銅巨人塔羅斯　熱抱（近身重擊＋燙傷）、踏地震波；打右腳踝（弱點）傷害加倍。
 *                 克里特公牛　連續衝撞三次；咆哮噴鼻焰。　戈爾貢姊妹　凝視（面朝她們才會被石化 1 秒；背對、躲石像後安全）、翼風推開。
 * 依賴    : 139_foeai（G.FOEAI.U／MV）、205_yskill（G.YSK.tryS）、03_actors（mv.an／_an）、249_ol_base（G.OL.hidden 掩體）
 */
G.MOD(2320, '250_ol_mobs', (function () {
  'use strict';
  const SC = G.SC, A = G.ANIM, TK = 1000 / 60, HH = G.FN.hh, S = G.FN.depth, ctx = G.ctx;
  const IS = t => /^ol_/.test(t || ''), U = () => G.FOEAI && G.FOEAI.U, unit = e => G.enemyUnit && G.enemyUnit(e.type);
  const CK = () => (G.CURFOE && G.FOERK ? G.FOERK(G.CURFOE) : 1);   /* r3.600.0：判定、預警、出招距離跟特效一起依體型放大（目前在跑的那隻） */
  const kOf = y => HH() * S(y) * CK(), scOf = (u, y) => HH() * S(y) / (u.vm || 196);
  const FXL = [], PRJ = [], ZN = [];
  function fx(u, name, x, y, o) { const r = u && u.fx && u.fx[name]; if (!r) return null; o = o || {}; { const ce = G.CURFOE, rk = ce && G.FOERK ? G.FOERK(ce) : 1; if (rk > 1 && !o._rk) o = Object.assign({}, o, { k: (o.k || 1) * rk, sc: rk, _rk: 1 }); }   /* r3.599.0：特效依體型放大 */ { const EL = G.YSK && G.YSK.ELFX; if (EL && EL.ext && EL.ext(name, x, y, o)) return null; }   /* r3.573.0：先用 Gemini 特效（205 ELFX.ext），沒接到才播舊圖 */ const it = { u, r, x, y, t: 0, life: o.life || Math.ceil(A.dur(r) / TK), loop: o.loop, flip: !!o.flip, k: o.k || 1, a: o.a || 1, rot: o.rot || 0, follow: o.follow }; FXL.push(it); return it; }
  const msTo = (c, i) => { let s = 0; for (let k = 0; k < i && k < c.f.length; k++) s += c.f[k][6]; return s; };
  const evMs = (u, an, j) => { const c = u && u.act[an]; if (!c) return 500; const h = c.hit || [Math.floor(c.f.length / 2)]; return msTo(c, h[Math.min(j || 0, h.length - 1)]); };
  const durMs = (u, an) => { const c = u && u.act[an]; return c ? A.dur(c) : 1000; };
  const setMs = (m, ms) => { m.ak = 1; m.ta = m.t - ms / TK; };
  const play = m => { if (m.t <= m.W) setMs(m, m.E * m.t / m.W); else setMs(m, Math.min(m.D, m.E + (m.t - m.W) * TK)); return m.t >= m.W + (m.D - m.E) / TK; };
  const evT = (m, j) => { const u = m.u, c = u.act[m.an], h = c.hit || []; return m.W + Math.round((msTo(c, h[j] || 0) - m.E) / TK); };   /* 第 j 個事件在第幾格 */
  const busy = o => o.mv || o.st !== 'walk' || o.delay > 0 || o.stun > 0 || o.hp <= 0 || (o._an && o._an.u > G.t);
  const relP = (e, an) => { const u = unit(e), r = u && u.act[an] && u.act[an].rel, s = scOf(u || {}, e.y); return r ? [e.x + e.face * r[0] * s, r[1] * s] : [e.x + e.face * kOf(e.y) * 0.4, kOf(e.y) * 0.6]; };
  const T = () => U().tgt(), H = G.H;
  const proj = (e, an, ang, sp, o) => { const u = unit(e), p = relP(e, an); PRJ.push(Object.assign({ e, u, x: p[0], y: e.y, z: p[1], vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp * 0.6, t: 0, life: 80, m: 0.7, r: 0.35 }, o || {})); };
  const aimA = (e, dy) => Math.atan2((T().y - e.y) / 0.6, T().x - e.x) + (dy || 0);

  const MV = {
    /* 單事件招式：時間到 → m.hit(e,m,j)；多事件依 hit 陣列 */
    ol_do: { step(e, m) { if (m.glide && m.t <= m.W) { const q = m.t / m.W; U().glide(e, m, m.sx + (m.x1 - m.sx) * q, m.sy + (m.y1 - m.sy) * q, m.L, m.W); }
        const n = (m.u.act[m.an].hit || [0]).length; for (let j = 0; j < n; j++) if (m.t === evT(m, j) && m.fn) m.fn(e, m, j);
        if (m.ch && m.t > m.W && m.t < m.W + m.ch) { setMs(m, m.E + ((m.t - m.W) * TK) % 400); if (m.tick) m.tick(e, m); return false; }
        if (m.ch && m.t >= m.W + m.ch) { const q = m.t - m.W - m.ch; setMs(m, Math.min(m.D, m.E + q * TK)); return q * TK >= m.D - m.E; }
        return play(m); } } };
  (function hkMV() { const FA = G.FOEAI; if (!FA || !FA.MV) return G.WAIT(hkMV, 60); Object.assign(FA.MV, MV); })();
  function begin(e, an, o) { const F = U(), u = unit(e), E = evMs(u, an), D = durMs(u, an), W = F.wk(e, Math.max(18, Math.round(E / TK * 1.25))); F.begin(e, 'ol_do', W, Object.assign({ E, D, u, an }, o || {})); e.mv.an = an; e.mv.ak = 1; e.mv.ta = 0; return W; }
  const hurt = (e, m, kb) => U().hurt(e, m, kb || 0);
  const inC = (x, y, r) => U().inCirc(x, y, r);

  function tryOl(e, d) { if (busy(e) || H.hp <= 0 || e.olClone) return false; const F = U(); if (!F || G.t < (e._tsCd || 0)) return false; const u = unit(e); if (!u || !u.act.skill) return false;
    const t = e.type, k = kOf(e.y), Tg = T(), cd = f => { e._tsCd = G.t + Math.round(f * (e.elite ? 0.7 : 1) * (e._haste > G.t ? 0.5 : 1)); };
    if (Math.abs(Tg.x - e.x) > 4) e.face = Math.sign(Tg.x - e.x);
    switch (t) {
      case 'ol_harpy': { if (d < 1.5 || d > 6) return false; const a0 = aimA(e), W = begin(e, 'skill', { fn: (e) => { for (const da of [-0.22, 0, 0.22]) proj(e, 'skill', a0 + da, 7, { fx: 'fx_feather_blade', m: 0.6 }); } });
        for (const da of [-0.22, 0, 0.22]) F.lane(e, e.x, e.y, e.x + Math.cos(a0 + da) * k * 6, e.y + Math.sin(a0 + da) * k * 6 * 0.6, k * 0.3, W); cd(360); return true; }
      case 'ol_siren': { if (d > 6) return false; begin(e, 'skill', { ch: 150, fn: (e) => fx(unit(e), 'fx_song_ripple', e.x, e.y - k * 0.8, { loop: 1, life: 150, k: 1.4 }), tick: (e, m) => { const dx = e.x - H.x, dy = e.y - H.y, dd = Math.hypot(dx, dy); if (dd > k * 0.9 && dd < k * 7) { const nx = H.x + dx / dd * 1.1, ny = H.y + dy / dd * 0.7; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } } if ((m.t - m.W) % 30 === 0 && dd < k * 7) G.hurtHero(e.atk * 0.15, e.x); } });
        if (!e._sirenT || G.t > e._sirenT) { e._sirenT = G.t + 900; G.UI.toast('海妖的歌聲——身體被拉過去了'); } cd(600); return true; }
      case 'ol_cyclops': { if (d < 2 || d > 7) return false; const p = SC.snap(Tg.x, Tg.y, 'walk', 60) || [Tg.x, Tg.y], W = begin(e, 'skill', { fn: (e) => { const q = relP(e, 'skill'); PRJ.push({ e, u: unit(e), k: 'arc', x0: q[0], y0: e.y, z0: q[1], x1: p[0], y1: p[1], t: 0, n: 36, h: k * 1.8, m: 1.2, r: 0.8, fx: 'fx_boulder', hitFx: 'fx_boulder_impact' }); } });
        F.circ(e, p[0], p[1], k * 0.8, W + 36); cd(480); return true; }
      case 'ol_spartoi': { if (d < 1.2 || d > 5 || G.E.some(o => o.mv && o.mv.olWall && o.st !== 'dead')) return false; const a = Math.atan2(Tg.y - e.y, Tg.x - e.x), L = k * 3;
        const team = [e].concat(G.E.filter(o => o !== e && o.type === t && !busy(o) && Math.hypot(o.x - e.x, o.y - e.y) < k * 3.5).slice(0, 2));
        team.forEach((o, i) => { const x1 = o.x + Math.cos(a) * L, y1 = o.y + Math.sin(a) * L * 0.6; o.face = Math.cos(a) < 0 ? -1 : 1; const W = begin(o, 'skill', { olWall: 1, glide: 1, sx: o.x, sy: o.y, x1, y1, L, fn: (o) => { if (inC(o.x + o.face * k * 0.4, o.y, k * 0.6)) hurt(o, 1.0, 0.8); } }); F.lane(o, o.x, o.y, x1, y1, k * 0.6, W); o._tsCd = G.t + 600 + i * 40; }); return true; }
      case 'ol_centaur': { if (d < 2.5 || d > 8) return false; const sd = Math.random() < 0.5 ? -1 : 1; begin(e, 'skill', { glide: 1, sx: e.x, sy: e.y, x1: e.x, y1: e.y + sd * k * 1.2, L: k * 1.2, fn: (e) => { proj(e, 'skill', aimA(e), 9, { fx: 'fx_arrow', m: 0.55, r: 0.3 }); } }); cd(420); return true; }
      case 'ol_satyr': { if (d > 5) return false; begin(e, 'skill', { fn: (e) => { fx(unit(e), 'fx_pipe_tune', e.x, e.y - k * 1.1, { loop: 1, life: 90 }); for (const o of G.E) if (o !== e && o.st !== 'dead' && Math.hypot(o.x - e.x, o.y - e.y) < k * 4) { o._haste = G.t + 300; o._tsCd = Math.min(o._tsCd || 0, G.t + 30); } } }); cd(720); return true; }
      case 'ol_stone_warrior': { if (d > 1.8) return false; const W = begin(e, 'skill', { fn: (e) => { if (inC(e.x + e.face * k * 0.6, e.y, k * 0.7)) hurt(e, 1.0, 1.0); } }); F.circ(e, e.x + e.face * k * 0.6, e.y, k * 0.7, W); cd(420); return true; }
      case 'ol_stymphalian': { if (d < 1.5 || d > 7) return false; const a0 = aimA(e), W = begin(e, 'skill', { fn: (e) => { const r = unit(e).act.skill, s = scOf(unit(e), e.y), mo = r.mo || [r.rel || [0, 60]], ang = (r.ang || [-13, 0, 13]).map(v => v * Math.PI / 180);
          for (const p of mo) for (const da of ang) PRJ.push({ e, u: unit(e), x: e.x + e.face * p[0] * s, y: e.y, z: p[1] * s, vx: Math.cos(a0 + da) * 7, vy: Math.sin(a0 + da) * 7 * 0.6, t: 0, life: 70, m: 0.35, r: 0.3, fx: 'fx_bronze_feather' }); } });
        F.lane(e, e.x, e.y, e.x + Math.cos(a0) * k * 6, e.y + Math.sin(a0) * k * 6 * 0.6, k * 1.0, W); cd(420); return true; }
      case 'ol_empusa': { if (d < 1.2 || d > 5) return false; const a = Math.atan2(Tg.y - e.y, Tg.x - e.x), L = k * 4, x1 = e.x + Math.cos(a) * L, y1 = e.y + Math.sin(a) * L * 0.6, W = begin(e, 'skill', { glide: 1, sx: e.x, sy: e.y, x1, y1, L, fn: (e, m) => { ZN.push({ e, x0: m.sx, y0: m.sy, x1, y1, t: 0, life: 120, m: 0.25, u: unit(e) }); } });
        F.lane(e, e.x, e.y, x1, y1, k * 0.6, W); cd(420); return true; }
      case 'ol_lamia': { if (!e._cl && e.hp < e.hpMax * 0.6 && u.act.skill2) { e._cl = 1; begin(e, 'skill2', { fn: (e) => { for (const sd of [-1, 1]) { const p = SC.snap(e.x + sd * k * 1.5, e.y, 'walk', 160); if (!p) continue; fx(unit(e), 'fx_illusion_shimmer', p[0], p[1]); const c = G.spawnOni(p[0], p[1], 10, e.lv, t); if (c) { c.olClone = G.t + 600; c.hp = c.hpMax = Math.round(e.hpMax * 0.12); c.alpha = 0.7; c._olI = 1; c._olR = 1; c._tsCd = G.t + 9999; } } } }); cd(300); return true; }
        if (d < 2.6) { const W = begin(e, 'skill', { fn: (e) => { if (inC(Tg.x, Tg.y, k * 0.9) && Math.hypot(Tg.x - e.x, Tg.y - e.y) < k * 2.8) { hurt(e, 0.6, 0); H._stn = Math.max(H._stn || 0, 72); e._bind = G.t + 72; G.UI.toast('被蛇尾纏住了'); } } }); F.circ(e, Tg.x, Tg.y, k * 0.9, W); cd(480); return true; } return false; }
      case 'ol_talos': { if (d < 1.4) { const W = begin(e, 'skill', { fn: (e) => { if (inC(e.x + e.face * k * 0.7, e.y, k * 0.8)) { hurt(e, 1.6, 0.5); ZN.push({ e, burn: 1, t: 0, life: 120, m: 0.12 }); } } }); F.circ(e, e.x + e.face * k * 0.7, e.y, k * 0.8, W); cd(420); return true; }
        if (d < 3 && u.act.skill2) { const W = begin(e, 'skill2', { fn: (e) => { fx(unit(e), 'fx_stomp_ring', e.x, e.y, { k: 1.3 }); SC.shake = Math.max(SC.shake || 0, 6); if (inC(e.x, e.y, k * 2.2)) hurt(e, 1.2, 0.9); } }); F.circ(e, e.x, e.y, k * 2.2, W); cd(540); return true; } return false; }
      case 'ol_cretan_bull': { if (d < 1.5 || d > 7) return false; const charge = (n) => { const Tg2 = T(), a = Math.atan2(Tg2.y - e.y, Tg2.x - e.x), L = k * 5, x1 = e.x + Math.cos(a) * L, y1 = e.y + Math.sin(a) * L * 0.6; e.face = Math.cos(a) < 0 ? -1 : 1;
          const W = begin(e, 'skill', { glide: 1, sx: e.x, sy: e.y, x1, y1, L, n, fn: (e, m) => { fx(unit(e), 'fx_charge_dust', e.x, e.y, { flip: e.face < 0 }); }, done: 1 }); e.mv.hitCk = 1; U().lane(e, e.x, e.y, x1, y1, k * 0.8, W); };
        e._bullN = 3; charge(3); cd(720); return true; }
      case 'ol_gorgon_sisters': { if (d < 4 && Math.random() < 0.5) { const W = begin(e, 'skill', { fn: (e) => { fx(unit(e), 'fx_gaze_cone', e.x + e.face * k * 0.4, e.y - k * 1.1, { flip: e.face < 0, k: 1.4 });
            const facing = Math.sign(e.x - H.x) === Math.sign(H.face || 1), hid = G.OL && G.OL.hidden(e.x, e.y, H.x, H.y); if (Math.hypot(H.x - e.x, H.y - e.y) < k * 7 && facing && !hid) { H._stn = Math.max(H._stn || 0, 60); fx(unit(e), 'fx_stone_crust', H.x, H.y); hurt(e, 0.3, 0); G.UI.toast('被石化了——背對牠們就不會中'); } } });
          if (!e._gzT || G.t > e._gzT) { e._gzT = G.t + 1200; G.UI.toast('戈爾貢的凝視——背對牠們，或躲到石像後面'); } cd(540); return true; }
        if (d < 3.5 && u.act.skill2) { const x1 = e.x + e.face * k * 4, W = begin(e, 'skill2', { fn: (e) => { fx(unit(e), 'fx_gorgon_gust', e.x + e.face * k * 0.4, e.y - k * 0.5, { flip: e.face < 0, k: 1.4 }); if (U().inLane(e.x, e.y, x1, e.y, k * 1.0)) hurt(e, 0.7, 1.6); } }); F.lane(e, e.x, e.y, x1, e.y, k * 1.0, W); cd(480); return true; } return false; }
    }
    return false; }
  (function hkY() { const Y = G.YSK; if (!Y || !Y.tryS) return G.WAIT(hkY, 60); const t0 = Y.tryS.bind(Y);
    Y.tryS = function (e, d) { if (e && IS(e.type)) { if (!e._olI) { e._olI = 1; e._m2 = 1e12; e._m3 = 1e12; e._tsCd = G.t + 120 + Math.random() * 180; } return tryOl(e, d); } return t0(e, d); }; })();
  /* 公牛連撞：撞完再撞（最多 3 次）；撞到主角傷害＋擊退 */
  (function hkF() { const FA = G.FOEAI; if (!FA || !FA.MV || !FA.MV.ol_do) return G.WAIT(hkF, 80); const st0 = FA.MV.ol_do.step;
    FA.MV.ol_do.step = function (e, m) { if (m.hitCk && !m.hit && m.t > m.W * 0.4 && Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < kOf(e.y) * 0.8) { m.hit = 1; U().hurt(e, 1.3, 1.2); } const r = st0.call(this, e, m);
      if (r && e.type === 'ol_cretan_bull' && --e._bullN > 0) { G.STORY.later(6, () => { if (e.st !== 'dead' && !e.mv && e.hp > 0) { const k = kOf(e.y), Tg = T(), a = Math.atan2(Tg.y - e.y, Tg.x - e.x), L = k * 5, x1 = e.x + Math.cos(a) * L, y1 = e.y + Math.sin(a) * L * 0.6; e.face = Math.cos(a) < 0 ? -1 : 1;
          const W = begin(e, 'skill', { glide: 1, sx: e.x, sy: e.y, x1, y1, L }); e.mv.hitCk = 1; U().lane(e, e.x, e.y, x1, y1, k * 0.8, W); } }); }
      return r; }; })();

  /* ============ 現身、咆哮、分身消散、加速、被動（石化戰士正面減傷、塔羅斯腳踝弱點） ============ */
  (function hkO() { if (!G.oniStep) return G.WAIT(hkO, 60); const os0 = G.oniStep;
    G.oniStep = function (e) { if (e && IS(e.type) && e.st !== 'dead' && !(e.delay > 0)) { const u = unit(e);
        if (!e._olR) { e._olR = 1; const r = u && u.act.rise; if (r) { const n = Math.ceil(A.dur(r) / TK); e._an = { n: 'rise', t0: G.t, u: G.t + n }; G.ANLOCK(e, n); if (e.elite && u.act.roar) e._olRoar = G.t + n; } }
        if (u && e._olRoar && G.t >= e._olRoar) { e._olRoar = 0; const r = u.act.roar, n = Math.ceil(A.dur(r) / TK); e._an = { n: 'roar', t0: G.t, u: G.t + n }; G.ANLOCK(e, n); SC.shake = Math.max(SC.shake || 0, 4); if (e.type === 'ol_cretan_bull') fx(u, 'fx_nostril_flame', e.x + e.face * kOf(e.y) * 0.9, e.y - kOf(e.y) * 0.7, { flip: e.face < 0 }); }
        if (e.olClone && G.t > e.olClone) { e.olClone = 0; e.hp = 0; e.st = 'dead'; e.t = 0; e.noLoot = 1; }
        if (e._bind && G.t < e._bind && G.t % 24 === 0) G.hurtHero(e.atk * 0.15, e.x); }
      return os0.apply(this, arguments); }; })();
  (function hkDm() { if (!G.damageOni || !G.BOSS) return G.WAIT(hkDm, 60); const d0 = G.damageOni; G.damageOni = function (e, mult) {
      if (e && !e.bb && e.type === 'ol_stone_warrior' && Math.sign(H.x - e.x) === e.face) arguments[1] = mult * 0.5;
      if (e && !e.bb && e.type === 'ol_talos') { const u = unit(e), c = u && u.act[e.mv && e.mv.an || 'idle'], ab = c && c.ab; let p = ab && ab[0]; if (!p && u && u.act.idle && u.act.idle.ab) p = u.act.idle.ab[0];
        if (p) { const s = scOf(u, e.y), bx = e.x + e.face * p[0] * s; if (Math.abs(H.x - bx) < kOf(e.y) * 0.9 && Math.sign(H.x - e.x) !== e.face) { arguments[1] = mult * 2; if (!e._abT || G.t > e._abT) { e._abT = G.t + 300; G.NUMS.push({ x: bx, y: e.y - kOf(e.y) * 0.3, v: '弱點！', gold: true, t: 0 }); } } } }
      return d0.apply(this, arguments); }; })();

  /* ============ 投射物、火焰地帶 ============ */
  function step() { const k = kOf(H.y);
    const c0 = G.CURFOE; for (let i = PRJ.length - 1; i >= 0; i--) { const p = PRJ[i]; G.CURFOE = p.e || null; p.t++;
      if (p.k === 'arc') { if (p.t >= p.n) { PRJ.splice(i, 1); if (Math.hypot(H.x - p.x1, (H.y - p.y1) / 0.42) < kOf(p.y1) * p.r) U().hurt(p.e, p.m, 0.5); if (p.hitFx) fx(p.u, p.hitFx, p.x1, p.y1); SC.shake = Math.max(SC.shake || 0, 5); } continue; }
      p.x += p.vx; p.y += p.vy; if (H.hp > 0 && Math.hypot(H.x - p.x, (H.y - p.y) / 0.42) < kOf(p.y) * p.r) { G.hurtHero(p.e.atk * p.m, p.x); PRJ.splice(i, 1); continue; } if (p.t > p.life || !SC.walkable(p.x, p.y)) PRJ.splice(i, 1); }
    G.CURFOE = c0;
    for (let i = ZN.length - 1; i >= 0; i--) { const z = ZN[i]; z.t++; if (z.t % 20 === 0 && H.hp > 0) { if (z.burn) G.hurtHero(z.e.atk * z.m, H.x); else { const dx = z.x1 - z.x0, dy = z.y1 - z.y0, L2 = dx * dx + dy * dy || 1, q = Math.max(0, Math.min(1, ((H.x - z.x0) * dx + (H.y - z.y0) * dy) / L2)); if (Math.hypot(H.x - (z.x0 + dx * q), (H.y - (z.y0 + dy * q)) * 1.6) < k * 0.4) G.hurtHero(z.e.atk * z.m, H.x); } } if (z.t >= z.life) ZN.splice(i, 1); }
    for (let i = FXL.length - 1; i >= 0; i--) if (++FXL[i].t >= FXL[i].life) FXL.splice(i, 1); }
  function draw() {
    for (const z of ZN) { if (z.burn || !z.u || !z.u.fx || !z.u.fx.fx_flame_trail) continue; const r = z.u.fx.fx_flame_trail, a = Math.min(1, (z.life - z.t) / 20); for (let q = 0.15; q < 1; q += 0.28) { const x = z.x0 + (z.x1 - z.x0) * q, y = z.y0 + (z.y1 - z.y0) * q; A.draw(z.u, A.frameAt({ f: r.f, loop: true }, (z.t + q * 100) * TK), x, y, scOf(z.u, y) * 0.6, z.x1 < z.x0, a); } }
    for (const p of PRJ) { const r = p.u && p.u.fx && p.u.fx[p.fx]; if (!r) continue; if (p.k === 'arc') { const q = Math.min(1, p.t / p.n), x = p.x0 + (p.x1 - p.x0) * q, y = p.y0 + (p.y1 - p.y0) * q, z = p.z0 * (1 - q) + 4 * p.h * q * (1 - q); { const EL = G.YSK && G.YSK.ELFX; if (EL && EL.prjAt && EL.prjAt(p.fx, p, x, y - z, y, p.x1 - p.x0, 0, p.t, p.n + 10, p.e)) continue; } A.draw(p.u, A.frameAt({ f: r.f, loop: true }, p.t * TK), x, y - z, scOf(p.u, y), false, 1); continue; }
      { const EL = G.YSK && G.YSK.ELFX; if (EL && EL.prjAt && EL.prjAt(p.fx, p, p.x, p.y - p.z, p.y, p.vx, p.vy, p.t, p.life, p.e)) continue; }   /* r3.573.0：弓箭（fx_arrow）不在表上 → 舊圖 */
      ctx.save(); ctx.translate(p.x, p.y - p.z); ctx.rotate(Math.atan2(p.vy, p.vx)); A.draw(p.u, A.frameAt({ f: r.f, loop: true }, p.t * TK), 0, 0, scOf(p.u, p.y), false, 1); ctx.restore(); }
    for (const it of FXL) { const fr = it.loop ? A.frameAt({ f: it.r.f, loop: true }, it.t * TK) : A.frameAt(it.r, it.t * TK); A.draw(it.u, fr, it.x, it.y, scOf(it.u, it.y) * it.k, it.flip, it.a * Math.min(1, (it.life - it.t) / 5)); } }
  (function hkH() { if (!G.heroStep) return G.WAIT(hkH, 60); const hs0 = G.heroStep; G.heroStep = function () { if (PRJ.length || FXL.length || ZN.length) { try { step(); } catch (x) { PRJ.length = 0; FXL.length = 0; ZN.length = 0; } } return hs0.apply(this, arguments); }; })();
  (function hkFx() { if (!G.drawFx) return G.WAIT(hkFx, 60); const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); if (PRJ.length || FXL.length || ZN.length) { try { draw(); } catch (x) {} } return r; }; })();
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { PRJ.length = 0; FXL.length = 0; ZN.length = 0; return en0.apply(this, arguments); }; })();
}));

/* ■ 251_ol_bosses
 * 說明    : 米諾陶洛斯：雙斧三連（第 4／8／12 格）、衝鋒（撞到牆或場邊＝撞牆暈眩，這段受傷 +50%）、震地。血量 50% 狂暴：攻擊 +30%、
 *               出招更快、加狂暴連斬（4 下）；同時升起兩道迷宮石牆（引誘衝鋒撞牆），15 秒後沉下、之後每 25 秒再升。
 *           美杜莎：毒箭、蛇髮三連射、凝視（第 7～11 格每格判定：主角面朝她、且沒有被 O02 的石像擋住＝石化 1.5 秒＋傷害，
 *               背對或躲石像後安全）。凝視後播悲慟，這段受傷 +50%。召喚：喚醒石化戰士 2 名（最多 3 名）。
 *           奇美拉：獅身、山羊、蛇尾各自一條血、各自的動作時鐘。山羊施法（落雷、冰柱、睡眠霧）；蛇尾守背後（咬擊、毒霧、纏住甩飛）。
 *               打部位：主角揮刀的落點在山羊或蛇尾的判定框內＝傷害改打那個部位（本體只吃 30%）。部位歸零＝斷落，本體換成斷羊／斷蛇／雙斷圖組。
 *               獅身：撲擊、咬、後踢（主角在背後）、咆哮推開、睡眠中撕咬（主角被睡眠霧睡著時）；雙斷後狂奔衝撞。
 * 素材    : a/p/bosses.json b_ol_minotaur（mn_）、b_ol_medusa（md_）、b_ol_chimera（cl_／cg_／cs_／cb_ 本體、g_ 山羊、s_ 蛇尾）；每格 sk＝掛點、hb＝部位判定框
 * 依賴    : 26_boss、249_ol_base（G.OL.hidden 掩體）、250_ol_mobs（ol_stone_warrior）
 */
G.MOD(2330, '251_ol_bosses', (function () {
  'use strict';
  const B = G.BOSS; if (!B || !B.api) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, circle, lane, inCircle, inLane, hit, S, sgn, begin, end, walkTo, TK, HH } = B.api, rndA = B.api.rnd;
  const pick = G.FN.pick;
  const msTo = (c, i) => { let s = 0; for (let k = 0; k < i && k < c.f.length; k++) s += c.f[k][6]; return s; };
  const idxAt = (c, ms, loop) => { const n = c.f.length, tot = A.dur(c); let t = loop ? ms % tot : ms; if (t >= tot) return n - 1; for (let i = 0; i < n; i++) { t -= c.f[i][6]; if (t < 0) return i; } return n - 1; };
  /* 每位頭目的共用工具 */
  function kit(UK, SM) { SM = SM || 1; const U = () => A.get(UK), CL = n => { const u = U(); return u && u.act[n]; }, K = () => (U() && U().K) || 0.3;
    const sS = y => SM * HH() * SC.depth(y) / (400 * K()), tAt = (n, i) => { const c = CL(n); return c ? Math.max(1, Math.round(msTo(c, i) / TK)) : 30; }, dur = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; };
    /* 天下爭霸上場時（431 設 e._bz＝看得到的身高是主角的幾倍）：本體畫成那個大小；劇情模式沒有 _bz，照原樣 */
    const bz = e => { if (!e._bz) return 1; if (e._bk) return e._bk; const c = CL(e.actor + '_idle'); if (!c) return 1; const h = c.f.map(f => f[5] * (f[8] || 1)).sort((a, b) => a - b)[c.f.length >> 1]; return (e._bk = h > 0 ? e._bz * 400 * K() / (h * SM) : 1); };
    const sock = (e, name, n, i, x, y, face) => { const c = CL(n); if (!c || !c.sk) return null; if (i === undefined) i = idxAt(c, e.at, e.aloop || c.loop); const o = c.sk[i] && c.sk[i][name]; if (!o) return null; const fs = c.f[i][8] || 1, s = sS(e.y) * bz(e), f = face || e.face; return [(x === undefined ? e.x : x) + f * o[0] * fs * s, (y === undefined ? e.y : y) + o[1] * fs * s]; };
    const fxs = [], fxP = (n, x, y, o) => { const c = CL(n); if (B.fxNew && c && !(o && o.old) && B.fxNew(n, x, y, Math.max(...c.f.map(q => q[2] * (q[8] || 1))) * sS(y) * ((o && o.k) || 1) * 0.8, (o && o.face) || 1, Object.assign({}, o, { gy: y + Math.max(...c.f.map(q => (q[3] - q[5]) * (q[8] || 1))) * sS(y) * ((o && o.k) || 1) * 0.92 }))) return;   /* r3.592.0：元素特效換新版 */
      fxs.push(Object.assign({ n, x, y, t: 0, face: 1, k: 1, rot: 0 }, o || {})); };
    const fxStep = () => { for (const f of fxs) f.t++; for (let i = fxs.length - 1; i >= 0; i--) { const c = CL(fxs[i].n); if (!c || (c.loop ? fxs[i].t > (fxs[i].life || 60) : fxs[i].t * TK > A.dur(c))) fxs.splice(i, 1); } };
    const fxDraw = under => { const u = U(); for (const f of fxs) { if (!!f.under !== !!under) continue; const c = CL(f.n); if (!c) continue; ctx.save(); ctx.translate(f.x, f.y); if (f.rot) ctx.rotate(f.rot); A.draw(u, A.frameAt(c, f.t * TK), 0, 0, sS(f.y) * f.k, f.face < 0, 1); ctx.restore(); } };
    function drawBody(e, shadowW) { const u = U(); if (!u) return false; if (e.hid || (e.st === 'dead' && e.gone)) return true; let n = e.an === 'run' ? 'walk' : e.an, c = CL(e.actor + '_' + n); if (!c) c = CL(e.actor + '_idle'); if (!c) return true;
      const i = idxAt(c, e.at, e.aloop || c.loop), fr = c.f[i], s = sS(e.y) * bz(e), fl = e.face < 0, a = e.alpha;
      ctx.save(); /* r3.596.0：拿掉頭目腳下的硬邊影子 */ ctx.restore();
      A.draw(u, fr, e.x, e.y, s, fl, a); if (e.flash > 0) { const w = A.white(u, fr), k = s * (fr[8] || 1); ctx.save(); ctx.globalAlpha = e.flash / 10 * a; if (fl) { ctx.translate(e.x * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(w, e.x - fr[4] * k, e.y - fr[5] * k, fr[2] * k, fr[3] * k); ctx.restore(); } return { c, i, s }; }
    return { U, CL, K, sS, bS: e => sS(e.y) * bz(e), tAt, dur, sock, fxs, fxP, fxStep, fxDraw, drawBody }; }
  const toward = e => { e.face = sgn(H.x - e.x) || e.face; };
  const kk = e => HH() * SC.depth(e.y);
  const prjStep = (v, fxP) => { for (const p of v.prj) { p.t++; if (B.ptr) B.ptr(p, p.e, p.z === undefined ? HH() * 0.5 : p.z); p.x += p.vx; p.y += p.vy; if (!p.dead && inCircle(p.x, p.y, HH() * 0.4)) { p.dead = 1; hit(p.e, p.m); if (p.hitFx) fxP(p.hitFx, p.x, p.y); if (p.onHit && B.inkFx) { B.inkFx('P3_4', p.x, p.y - HH() * 0.5, HH() * 1.0, ['#62d23c', '#ecffcc', '#22361a'], { life: 380 }); B.impactFx(p.x, p.y, 0.6, ['#62d23c', '#ecffcc', '#22361a']); } } if (p.t > p.life || !SC.walkable(p.x, p.y)) p.dead = 1; } v.prj = v.prj.filter(p => !p.dead); };
  /* 死亡：播完 death 停在指定格（不交給框架的 down） */
  function dieMove(name, hold) { return { go(e, m) { play(e, 'death'); m.L = name.dur(e.actor + '_death'); },
    step(e, m) { if (m.t >= m.L) { e.enc.v.dead = 1; e.mv = null; e.hp = 0; e.st = 'dead'; e.t = 0; e.at = 1e9; e.aloop = false; } return false; } }; }

  /* ============================ 米諾陶洛斯 ============================ */
  const MN = kit('b_ol_minotaur', 0.85), WALLS = [];
  function wallUp(enc) { const e = enc.units[0], cx = SC.def.nodes.arena_center || [846, 630], k = kk(e);
    for (const [dx, dy] of [[-3.2, -0.9], [2.6, 1.0]]) { const x = cx[0] + dx * k, y = cx[1] + dy * k, w = k * 1.6; if (B.stompFx) B.stompFx(x, y, 1.0); const P = [[x - w / 2, y - 8], [x + w / 2, y - 8], [x + w / 2, y + 8], [x - w / 2, y + 8]]; SC.def.obstacles.push(P); WALLS.push({ x, y, P, t: 0, st: 'rise' }); }
    MN.fxs.length; SC.shake = Math.max(SC.shake || 0, 6); G.UI.toast('迷宮的石牆升起來了——引牠撞牆'); }
  function wallDown() { for (const w of WALLS) { w.st = 'sink'; w.t = 0; SC.def.obstacles = SC.def.obstacles.filter(o => o !== w.P); } }
  const mnMV = {
    combo: { go(e, m) { play(e, 'walk', true); },
      cut(e, m, n) { toward(e); play(e, n); m.c = n; m.t0 = m.t; const c = MN.CL('mn_' + n); m.H = (c.evs || [3, 7, 11]).map(i => MN.tAt('mn_' + n, i)); m.L = MN.dur('mn_' + n); const k = kk(e); m.cx = e.x + e.face * k * 1.6; m.cy = e.y; circle(m.cx, m.cy, k * 1.7, m.H[0], '230,60,40'); },
      step(e, m) { const k = kk(e); if (!m.c) { if ((Math.abs(H.x - e.x) < k * 2.2 && Math.abs(H.y - e.y) < 40) || m.t > S(1.4) || walkTo(e, H.x - sgn(H.x - e.x) * k * 1.8, H.y, 2.6)) mnMV.combo.cut(e, m, m.berserk ? 'berserk_slash' : 'axe_combo'); return false; }
        const q = m.t - m.t0, j = m.H.indexOf(q); if (j >= 0) { const c = MN.CL('mn_' + m.c), ev = c.evs[j], side = c.sk[ev] && (j % 2 ? 'axe_left_tip' : 'axe_right_tip'), p = MN.sock(e, side, 'mn_' + m.c, ev) || [m.cx, e.y - k];
          MN.fxP('fx_axe_arc', p[0], p[1], { face: e.face, k: 1.2 }); if (B.slashFx) { B.slashFx(m.cx, m.cy - k * 0.8, k * 1.9, j % 2 ? -e.face : e.face, m.berserk ? ['#e8402a', '#ffd0b0', '#2a0806'] : null, j % 2 ? 'SL2' : 'SL1', j % 2 ? 0.25 : -0.2); B.impactFx(m.cx, m.cy, 1.0); }   /* r3.616.0：巨斧斬弧＋落點塵 */
          if (inCircle(m.cx, m.cy, k * 1.7)) hit(e, m.berserk ? 1.0 : 1.15); }
        return q >= m.L; } },
    charge: { go(e, m) { toward(e); play(e, 'charge'); const c = MN.CL('mn_charge'), k = kk(e); m.A = MN.tAt('mn_charge', 3); m.Bt = MN.tAt('mn_charge', 9); m.L = MN.dur('mn_charge');
        const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1; m.ux = dx / d; m.uy = dy / d * 0.7; m.x0 = e.x; m.y0 = e.y; lane(e.x, e.y, e.x + m.ux * k * 7, e.y + m.uy * k * 7, k * 0.9, m.A, '230,90,60'); },
      step(e, m) { const k = kk(e); if (m.t > m.A && m.t <= m.Bt && !m.wall) { const sp = k * 7 / (m.Bt - m.A), nx = e.x + m.ux * sp, ny = e.y + m.uy * sp;
          if (!SC.walkable(nx + m.ux * k * 0.8, ny)) { m.wall = 1; if (B.stompFx) B.stompFx(e.x + m.ux * k * 0.9, e.y, 1.5); begin(e, 'stun'); SC.shake = 10; return false; } e.x = nx; e.y = ny; if ((m.t & 3) === 0 && B.impactFx) B.impactFx(e.x - m.ux * k * 0.8, e.y, 0.8);   /* r3.616.0：衝鋒塵浪、撞牆碎石 */
          if (!m.hit && inCircle(e.x + e.face * k * 0.6, e.y, k * 0.9)) { m.hit = hit(e, 1.4) || 1; if (B.impactFx) B.impactFx(H.x, H.y, 1.0); } }
        return m.t >= m.L; } },
    stun: { go(e, m) { play(e, 'wall_stun'); const c = MN.CL('mn_wall_stun'); m.a0 = msTo(c, 3); m.a1 = msTo(c, 8); m.L = S(2.2); e.vuln = 1; G.UI.toast('撞牆了！趁現在'); },
      step(e, m) { if (m.t < m.L) { if (e.at >= m.a1) e.at = m.a0 + (e.at - m.a1); if (m.t % 14 === 0 && B.dazeFx) { const c = MN.CL('mn_wall_stun'), f = c && c.f[idxAt(c, e.at, false)]; B.dazeFx(e, kk(e), f ? [e.x, e.y - f[5] * (f[8] || 1) * MN.bS(e) * 0.9] : null); }   /* 星星繞在頭頂（用畫面上的實際高度） */ return false; } if (!m.out) { m.out = 1; e.at = m.a1; m.E = m.t + Math.round((A.dur(MN.CL('mn_wall_stun')) - m.a1) / TK); } return m.t >= m.E; }, stop(e) { e.vuln = 0; } },
    slam: { go(e, m) { play(e, 'ground_slam'); m.T = MN.tAt('mn_ground_slam', 7); m.L = MN.dur('mn_ground_slam'); circle(e.x, e.y, kk(e) * 2.3, m.T, '230,60,40'); },
      step(e, m) { if (m.t === m.T) { if (!(B.stompFx && B.stompFx(e.x + e.face * kk(e) * 0.6, e.y, 2.3))) MN.fxP('fx_slam_crack', e.x, e.y, { under: 1, k: 1.3 }); SC.shake = 9;   /* r3.616.0：砸地＝大地裂＋碎石 */ if (inCircle(e.x, e.y, kk(e) * 2.3)) hit(e, 1.3); } return m.t >= m.L; } },
    frenzy: { go(e, m) { play(e, 'frenzy'); m.T = MN.tAt('mn_frenzy', 7); m.L = MN.dur('mn_frenzy'); }, step(e, m) { if (m.t === m.T) { const v = e.enc.v; v.berserk = 1; e.atk = Math.round(e.atk * 1.3); SC.shake = 8; if (B.roarFx) B.roarFx(e, ['#e8402a', '#ffd0b0', '#2a0806'], e.face); wallUp(e.enc);   /* r3.616.0：狂暴怒吼 */ v.wallT = S(15); G.UI.banner('米諾陶洛斯　狂暴', '攻擊更快、更痛；引牠撞上石牆'); } return m.t >= m.L; } },
    intro: { go(e, m) { play(e, 'entrance'); m.L = MN.dur('mn_entrance'); }, step(e, m) { return m.t >= m.L; } },
    die: dieMove(MN) };
  B.reg('ol_minotaur', { kit: { melee: { an: 'axe_combo', off: 1.4, r: 1.9, n: 2, part: 'SL2', w: 2.8, P: ['#d8c8a8', '#fff4e0', '#2a2218'], m: 0.95, kb: 1.2 }, close: { an: 'walk', at: 0.3, max: 4.0, v: 24 }, burst: { name: '米諾陶洛斯　狂斧三連！', seq: ['combo', 'slam', 'combo'] } },   /* r3.590.0：普攻／近身／爆發 */
    name: '米諾陶洛斯', sub: '迷宮的囚徒', unit: 'b_ol_minotaur', hpK: 22, atkK: 2.0, nat: 1, dir: 'r', ol: 1, foes: [],
    actors: [{ id: 'mn', name: '米諾陶洛斯', size: 2.4, moves: [] }], mv: mnMV,
    director(enc) { const v = enc.v, e = enc.units[0]; v.t++; if (enc.cd > 0) enc.cd--; MN.fxStep();
      for (const w of WALLS) w.t++; for (let i = WALLS.length - 1; i >= 0; i--) if (WALLS[i].st === 'sink' && WALLS[i].t > 50) WALLS.splice(i, 1);
      if (v.berserk && v.wallT > 0 && --v.wallT === 0) { wallDown(); v.wallCd = S(25); } if (v.berserk && v.wallCd > 0 && --v.wallCd === 0) { wallUp(enc); v.wallT = S(15); }
      if (e.st === 'dead' || v.dying || v.dead) return; if (e.hp <= 1 && !v.dying) { v.dying = 1; wallDown(); if (e.mv) end(e); begin(e, 'die'); return; }
      if (!v.intro) { v.intro = 1; begin(e, 'intro'); enc.cd = S(0.5); return; }
      if (!v.berserk && !v.fz && e.hp <= e.hpMax * 0.5) { v.fz = 1; if (e.mv) end(e); begin(e, 'frenzy'); enc.cd = S(0.6); return; }
      if (e.mv || enc.cd > 0 || e.st === 'hurt') return; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), k = kk(e);
      const L = d < k * 2.6 ? ['combo', 'combo', 'slam'] : ['charge', 'charge', 'combo']; const kx = pick(L); begin(e, kx, kx === 'combo' ? { berserk: v.berserk } : undefined); enc.cd = S(v.berserk ? rndA(0.5, 0.9) : rndA(0.9, 1.4)); },
    drawUnder(enc) { MN.fxDraw(true); const u = MN.U(), cr = MN.CL('fx_wall_rise'), cs = MN.CL('fx_wall_sink'); },
    drawOver(enc) { MN.fxDraw(false); },
    drawSelf(e) { return !!MN.drawBody(e, 1.0); },
    idle: e => !!(e.enc && e.enc.v && e.enc.v.dying),
    preDamage(e) { const v = e.enc && e.enc.v; return !!(v && (v.dying || v.dead || (e.mv && e.mv.k === 'intro'))); },
    onDamage(e, d) { if (e.vuln) { e.hp = Math.max(1, e.hp - d * 0.5); } return false; },
    floor: e => { const v = e.enc && e.enc.v; return v && !v.dead ? 1 : null; },
    init(enc) { const e = enc.units[0]; enc.name = '迷宮的囚徒　米諾陶洛斯'; e.face = -1; e.vh = 120 * 2.4; WALLS.length = 0; enc.v = { t: 0, prj: [] }; },
    finish() { wallDown(); } });
  /* 石牆：依 y 排序畫（升起／停住／沉下） */
  (function hkO() { const O = G.OCC; if (!O || !O.add) return G.WAIT(hkO, 80); const oa = O.add.bind(O); O.add = function (L) { oa(L); if (SC.id !== 'O01' || !WALLS.length) return; const u = MN.U(); if (!u) return;
      for (const w of WALLS) L.push({ y: w.y, oc: { fn: () => { const c = MN.CL(w.st === 'sink' ? 'fx_wall_sink' : 'fx_wall_rise'); if (!c) return; const fr = w.st === 'rise' && w.t * TK >= A.dur(c) ? c.f[c.f.length - 1] : A.frameAt(c, w.t * TK); A.draw(u, fr, w.x, w.y, MN.sS(w.y) * 1.1, false, 1); } } }); }; })();

  /* ============================ 美杜莎 ============================ */
  const MD = kit('b_ol_medusa');
  const mdArrow = (e, p, ang, o) => { const q = Object.assign({ e, x: p[0], y: e.y, z: e.y - p[1], vx: Math.cos(ang) * 7.5, vy: Math.sin(ang) * 7.5 * 0.6, t: 0, life: 90, m: 0.8, rot: ang }, o || {}); e.enc.v.prj.push(q);
    if (B.T5 && B.T5() && B.T5().ep('PR5') && B.T5().ep('SL6')) { const T = B.T5(), at = () => q.dead ? null : [q.x, q.y - q.z], r = Math.atan2(q.vy, q.vx), k = kk(e);   /* r3.618.0：毒箭（箭身＋綠色拖光），命中濺毒 */
      T.part('SL6', q.x, q.y - q.z, k * 1.6, { rot: r, life: 1500, mode: 'lighter', col: '#7bd860', a: 0.85, at, sy: 0.5, fi: 0.02, fp: 6 }); T.part('PR5', q.x, q.y - q.z, k * 0.9, { rot: r, life: 1500, mode: 'source-over', col: '#d8e8c8', a: 1, at, fi: 0.02, fp: 6 }); }
    q.onHit = 1; return q; };
  const mdMV = {
    bow: { go(e, m) { toward(e); play(e, 'bow_shot'); m.T = MD.tAt('md_bow_shot', 5); m.L = MD.dur('md_bow_shot'); m.a = Math.atan2((H.y - e.y) / 0.6, H.x - e.x); lane(e.x, e.y, e.x + Math.cos(m.a) * kk(e) * 7, e.y + Math.sin(m.a) * kk(e) * 7 * 0.6, kk(e) * 0.35, m.T, '120,200,90'); },
      step(e, m) { if (m.t === m.T) { const p = MD.sock(e, 'bow', 'md_bow_shot', 5) || [e.x, e.y - kk(e)]; mdArrow(e, p, m.a, { m: 0.9 }); } return m.t >= m.L; } },
    volley: { go(e, m) { toward(e); play(e, 'snake_volley'); m.T = MD.tAt('md_snake_volley', 6); m.L = MD.dur('md_snake_volley'); m.a = Math.atan2((H.y - e.y) / 0.6, H.x - e.x); for (const da of [-0.25, 0, 0.25]) lane(e.x, e.y, e.x + Math.cos(m.a + da) * kk(e) * 7, e.y + Math.sin(m.a + da) * kk(e) * 7 * 0.6, kk(e) * 0.3, m.T, '120,200,90'); },
      step(e, m) { if (m.t === m.T) ['snake_1', 'snake_2', 'snake_3'].forEach((sn, i) => { const p = MD.sock(e, sn, 'md_snake_volley', 6) || [e.x, e.y - kk(e)]; mdArrow(e, p, m.a + [-0.25, 0, 0.25][i], { m: 0.6 }); }); return m.t >= m.L; } },
    gaze: { go(e, m) { toward(e); play(e, 'gaze'); const c = MD.CL('md_gaze'); m.F = [6, 7, 8, 9, 10].map(i => MD.tAt('md_gaze', i)); m.L = MD.dur('md_gaze'); m.done = 0;
        if (!e.enc.v.hint) { e.enc.v.hint = 1; G.UI.banner('美杜莎的凝視', '背對她，或躲到石像後面'); } else G.UI.toast('凝視——背對她或躲到石像後面'); },
      step(e, m) { if (m.F.includes(m.t)) { const p = MD.sock(e, 'eye', 'md_gaze', m.F.indexOf(m.t) + 6) || [e.x, e.y - kk(e) * 1.2]; MD.fxP('fx_gaze_cone', p[0], p[1], { face: e.face, k: 1.3 });
          const facing = Math.sign(e.x - G.H.x) === Math.sign(G.H.face || 1), hid = G.OL && G.OL.hidden(e.x, e.y, G.H.x, G.H.y);
          if (!m.done && facing && !hid && Math.hypot(G.H.x - e.x, G.H.y - e.y) < kk(e) * 9) { m.done = 1; G.H._stn = Math.max(G.H._stn || 0, 90); MD.fxP('fx_petrify', G.H.x, G.H.y); hit(e, 0.9); G.UI.toast('被石化了！'); } }
        if (m.t >= m.L) { begin(e, 'sorrow'); return false; } return false; } },
    sorrow: { go(e, m) { play(e, 'sorrow'); m.L = MD.dur('md_sorrow'); e.vuln = 1; }, step(e, m) { if (m.t % 18 === 0 && B.inkFx) B.inkFx('SP7', e.x + (Math.random() - 0.5) * kk(e) * 0.6, e.y - kk(e) * 0.9, kk(e) * 1.4, ['#6aa078', '#e0f0e4', '#101c14'], { life: 900, rise: 40, a: 0.8 }); return m.t >= m.L; },   /* r3.618.0：悲嘆——青灰哀煙升起（破綻期） */ stop(e) { e.vuln = 0; } },
    summon: { go(e, m) { play(e, 'summon_statues'); m.T = MD.tAt('md_summon_statues', 7); m.L = MD.dur('md_summon_statues'); },
      step(e, m) { if (m.t === m.T) { const n = G.E.filter(o => o.olSum && o.st !== 'dead' && o.hp > 0).length; const L = (G.OL && G.OL.L() && G.OL.L().O02 && G.OL.L().O02.covers) || []; let c = 0;
          for (const cv of L) { if (n + c >= 3 || c >= 2) break; const p = SC.snap(cv.pos[0] + 30, cv.pos[1] + 20, 'walk', 120); if (!p) continue; const o = G.spawnOni(p[0], p[1], 10, e.lv, 'ol_stone_warrior'); if (o) { o.olSum = 1; c++; } } } return m.t >= m.L; } },
    intro: { go(e, m) { play(e, 'entrance'); m.L = MD.dur('md_entrance'); }, step(e, m) { return m.t >= m.L; } },
    die: dieMove(MD) };
  B.reg('ol_medusa', { kit: { burst: { name: '美杜莎　蛇髮連射！', seq: ['bow', 'volley', 'bow'] } },   /* r3.590.0：普攻／近身／爆發 */
    name: '美杜莎', sub: '石像之庭的女主人', unit: 'b_ol_medusa', hpK: 20, atkK: 1.9, nat: 1, dir: 'r', ol: 1, foes: ['ol_stone_warrior'],
    actors: [{ id: 'md', name: '美杜莎', size: 1.3, moves: [] }], mv: mdMV,
    director(enc) { const v = enc.v, e = enc.units[0]; v.t++; if (enc.cd > 0) enc.cd--; MD.fxStep(); prjStep(v, MD.fxP); for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
      if (e.st === 'dead' || v.dying || v.dead) return; if (e.hp <= 1 && !v.dying) { v.dying = 1; if (e.mv) end(e); begin(e, 'die'); return; }
      if (!v.intro) { v.intro = 1; begin(e, 'intro'); enc.cd = S(0.5); return; }
      if (e.mv || enc.cd > 0 || e.st === 'hurt') return; let L = ['bow', 'volley', 'bow'];
      if (!(v.cd.gaze > 0)) { L = ['gaze']; v.cd.gaze = S(e.hp < e.hpMax * 0.5 ? 9 : 13); } else if (!(v.cd.sum > 0) && e.hp < e.hpMax * 0.75) { L = ['summon']; v.cd.sum = S(22); }
      begin(e, pick(L)); enc.cd = S(rndA(0.9, 1.4)); },
    drawUnder() { MD.fxDraw(true); },
    drawOver(enc) { const u = MD.U(); for (const p of enc.v.prj) { const c = MD.CL('fx_venom_arrow'); if (!c) continue; ctx.save(); ctx.translate(p.x, p.y - p.z); ctx.rotate(Math.atan2(p.vy, p.vx)); A.draw(u, A.frameAt(c, p.t * TK), 0, 0, MD.sS(p.y), false, 1); ctx.restore(); } MD.fxDraw(false); },
    drawSelf(e) { return !!MD.drawBody(e, 0.32); },
    idle: e => !!(e.enc && e.enc.v && e.enc.v.dying),
    preDamage(e) { const v = e.enc && e.enc.v; return !!(v && (v.dying || v.dead || (e.mv && e.mv.k === 'intro'))); },
    onDamage(e, d) { if (e.vuln) e.hp = Math.max(1, e.hp - d * 0.5); return false; },
    floor: e => { const v = e.enc && e.enc.v; return v && !v.dead ? 1 : null; },
    init(enc) { const e = enc.units[0]; enc.name = '石像之庭的女主人　美杜莎'; e.face = -1; e.vh = 156; enc.v = { t: 0, prj: [], cd: { gaze: S(5), sum: 0 } }; },
    finish() { for (const o of G.E) if (o.olSum && o.st !== 'dead') { o.hp = 0; G.damageOni(o, 99, true); } } });

  /* ============================ 奇美拉 ============================ */
  const CH = kit('b_ol_chimera', 0.75);
  const bodyPre = v => v.goat.alive && v.serp.alive ? 'cl' : !v.goat.alive && v.serp.alive ? 'cg' : v.goat.alive ? 'cs' : 'cb';
  const pset = (P, an) => { P.an = an; P.t0 = G.t; };
  const pClip = P => CH.CL(P.an), pDone = P => { const c = pClip(P); return !c || c.loop ? false : (G.t - P.t0) * TK >= A.dur(c); };
  /* 部位掛點（本體目前格的 goat_mount／serpent_mount）＋判定框（世界座標） */
  function mountOf(e, key) { const sk = (key === 'serp' ? 'serpent' : key) + '_mount'; return CH.sock(e, sk, e.actor + '_' + (e.an === 'run' ? 'walk' : e.an)) || CH.sock(e, sk, 'cl_idle', 0); }   /* r3.614.0：蛇尾掛點名是 serpent_mount（原本找 serp_mount 找不到 → 蛇尾不畫、也打不到） */
  function partBox(e, P, key) { const c = pClip(P), M = mountOf(e, key); if (!c || !c.hb || !M) return null; const i = idxAt(c, (G.t - P.t0) * TK, c.loop); let b = c.hb[i]; if (!b) return null;
    if (key === 'serp') { const f = c.f[i]; b = [Math.min(b[0], -f[4]), Math.min(b[1], -f[5]), Math.max(b[2], f[2] - f[4]), Math.max(b[3], f[3] - f[5])]; }   /* r3.614.0：蛇尾判定原本只框蛇頭（36×27、在背上高處，揮刀碰不到）→ 改框整條蛇尾 */ const s = CH.bS(e) * (c.f[i][8] || 1), xs = [M[0] + e.face * b[0] * s, M[0] + e.face * b[2] * s];
    return [Math.min(...xs), M[1] + b[1] * s, Math.max(...xs), M[1] + b[3] * s]; }
  B._chPB = (e, key) => partBox(e, e.enc.v[key], key);   /* 測試用 */
  function sever(e, key) { const v = e.enc.v, P = v[key]; P.alive = false; P.dying = 1; pset(P, key === 'goat' ? 'g_severed' : 's_severed'); e.actor = bodyPre(v); SC.shake = 8;
    G.UI.banner(key === 'goat' ? '山羊頭斷落' : '蛇尾斷落', !v.goat.alive && !v.serp.alive ? '奇美拉發狂了' : '另一個部位還在'); if (key === 'serp' && v.held) { v.held = 0; G.H._stn = 0; } }
  const chMV = {
    pounce: { go(e, m) { toward(e); play(e, 'pounce'); m.T = CH.tAt(e.actor + '_pounce', 8); m.J0 = CH.tAt(e.actor + '_pounce', 3); m.L = CH.dur(e.actor + '_pounce'); m.x0 = e.x; m.y0 = e.y;
        const p = SC.snap(H.x - e.face * kk(e) * 1.2, H.y, 'walk', 160) || [H.x, H.y]; m.tx = p[0]; m.ty = p[1]; circle(H.x, H.y, kk(e) * 1.4, m.T, '230,60,40'); m.hx = H.x; m.hy = H.y; },
      step(e, m) { if (m.t > m.J0 && m.t <= m.T) { const q = (m.t - m.J0) / (m.T - m.J0); e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; } if (m.t === m.T) { SC.shake = 8; if (B.stompFx) { B.stompFx(m.tx, m.ty, 1.3); B.clawFx(m.tx + e.face * kk(e) * 0.6, m.ty - kk(e) * 0.5, kk(e) * 1.2, e.face, null, 'CL2'); }   /* r3.612.0：落地地裂＋爪痕 */
          if (inCircle(m.hx, m.hy, kk(e) * 1.4)) hit(e, 1.4); } return m.t >= m.L; } },
    bite: { go(e, m) { play(e, 'walk', true); }, cut(e, m) { toward(e); play(e, 'bite'); m.c = 1; m.t0 = m.t; m.T = CH.tAt(e.actor + '_bite', 5); m.L = CH.dur(e.actor + '_bite'); m.cx = e.x + e.face * kk(e) * 2.2; circle(m.cx, e.y, kk(e) * 1.2, m.T, '230,60,40'); },
      step(e, m) { if (!m.c) { if ((Math.abs(H.x - e.x) < kk(e) * 2.8 && Math.abs(H.y - e.y) < 40) || m.t > S(1.3) || walkTo(e, H.x - sgn(H.x - e.x) * kk(e) * 2.4, H.y, 2.4)) chMV.bite.cut(e, m); return false; }
        const q = m.t - m.t0; if (q === m.T) { if (B.biteFx) B.biteFx(m.cx, e.y - kk(e) * 0.55, kk(e) * 1.3, e.face); if (inCircle(m.cx, e.y, kk(e) * 1.2)) hit(e, 1.2); } return q >= m.L; } },   /* r3.612.0：咬合 */
    kick: { go(e, m) { play(e, 'back_kick'); m.T = CH.tAt(e.actor + '_back_kick', 5); m.L = CH.dur(e.actor + '_back_kick'); m.cx = e.x - e.face * kk(e) * 2.2; circle(m.cx, e.y, kk(e) * 1.2, m.T, '230,60,40'); },
      step(e, m) { if (m.t === m.T && B.impactFx) { B.impactFx(m.cx, e.y, 1.1); B.clawFx(m.cx, e.y - kk(e) * 0.35, kk(e) * 1.1, -e.face, null, 'CL5'); }   /* r3.612.0：後踢塵爆（不再是白色地爆） */
        if (m.t === m.T && inCircle(m.cx, e.y, kk(e) * 1.2)) { hit(e, 1.2); if (G.knockHero) G.knockHero(e.x, e.y, 1.6); } return m.t >= m.L; } },
    roar: { go(e, m) { toward(e); play(e, 'roar_knockback'); m.T = CH.tAt(e.actor + '_roar_knockback', 6); m.L = CH.dur(e.actor + '_roar_knockback'); lane(e.x, e.y, e.x + e.face * kk(e) * 6, e.y, kk(e) * 1.2, m.T, '220,200,160'); },
      step(e, m) { if (m.t === m.T) { const p = CH.sock(e, 'mouth') || [e.x + e.face * kk(e) * 2, e.y - kk(e) * 1.5]; CH.fxP('fx_roar_wave', p[0], e.y - kk(e) * 0.8, { face: e.face, k: 1.2 }); SC.shake = 6;
          if (inLane(e.x, e.y, e.x + e.face * kk(e) * 6, e.y, kk(e) * 1.2)) { hit(e, 0.8); if (G.knockHero) G.knockHero(e.x, e.y, 2.2, [e.face, 0]); } } return m.t >= m.L; } },
    maul: { go(e, m) { toward(e); e.x = G.H.x - e.face * kk(e) * 2; play(e, 'sleep_maul'); m.H = [5, 8].map(i => CH.tAt(e.actor + '_sleep_maul', i)); m.L = CH.dur(e.actor + '_sleep_maul'); },
      step(e, m) { if (m.H.includes(m.t) && B.clawFx) B.clawFx(e.x + e.face * kk(e) * 2, e.y - kk(e) * 0.6, kk(e) * 1.4, m.t === m.H[0] ? e.face : -e.face, null, m.t === m.H[0] ? 'CL8' : 'CL2');   /* r3.612.0：兩下撕抓 */
        if (m.H.includes(m.t) && inCircle(e.x + e.face * kk(e) * 2, e.y, kk(e) * 1.3)) hit(e, 1.3); return m.t >= m.L; } },
    rampage: { go(e, m) { toward(e); play(e, 'last_rampage', true); m.x0 = e.x; m.y0 = e.y; const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1; m.ux = dx / d; m.uy = dy / d * 0.7; m.L = S(1.1); lane(e.x, e.y, e.x + m.ux * kk(e) * 8, e.y + m.uy * kk(e) * 8, kk(e) * 1.0, S(0.5), '230,60,40'); },
      step(e, m) { if (m.t > S(0.5) && m.t < m.L) { const sp = kk(e) * 8 / (m.L - S(0.5)), nx = e.x + m.ux * sp, ny = e.y + m.uy * sp; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } if ((m.t & 7) === 0 && B.impactFx) B.impactFx(e.x - m.ux * kk(e) * 0.8, e.y, 0.8);   /* r3.612.0：狂奔塵浪 */ if (!m.hit && inCircle(e.x + e.face * kk(e), e.y, kk(e) * 1.2)) m.hit = hit(e, 1.5) || 1; } return m.t >= m.L; } },
    intro: { go(e, m) { play(e, 'entrance'); m.L = CH.dur('cl_entrance'); }, step(e, m) { return m.t >= m.L; } },
    die: dieMove(CH) };
  /* 山羊、蛇尾的 AI（各自的時鐘） */
  function partsStep(enc) { const v = enc.v, e = enc.units[0], k = kk(e); if (e.st === 'dead') return;
    const g = v.goat, s = v.serp;
    if (g.alive && !v.dying) { if (pDone(g)) pset(g, 'g_idle');
      if (g.an === 'g_idle' && --g.cd <= 0) { const opt = ['g_cast_lightning', 'g_cast_ice'].concat(G.H._stn > 0 ? [] : ['g_cast_sleep']), an = pick(opt); pset(g, an); g.cd = S(rndA(4.5, 6.5)); g.tx = G.H.x; g.ty = G.H.y; g.fired = 0;
        const T = Math.round(msTo(CH.CL(an), an === 'g_cast_sleep' ? 8 : 7) / TK); g.T = T; circle(g.tx, g.ty, k * (an === 'g_cast_sleep' ? 1.3 : 0.9), T, an === 'g_cast_ice' ? '120,190,255' : an === 'g_cast_sleep' ? '200,170,255' : '255,230,120'); }
      if (g.an !== 'g_idle' && !g.fired && g.T && G.t - g.t0 >= g.T && /cast/.test(g.an)) { g.fired = 1;
        if (g.an === 'g_cast_lightning') { CH.fxP('fx_lightning', g.tx, g.ty, { k: 1.1 }); if (inCircle(g.tx, g.ty, k * 0.9)) hit(e, 1.0); }
        else if (g.an === 'g_cast_ice') { CH.fxP('fx_ice_spike', g.tx, g.ty, { k: 1.1 }); if (inCircle(g.tx, g.ty, k * 0.9)) { hit(e, 0.9); } }
        else { CH.fxP('fx_sleep_mist', g.tx, g.ty - k * 0.4, { k: 1.4 }); if (inCircle(g.tx, g.ty, k * 1.3)) { G.H._stn = Math.max(G.H._stn || 0, S(2)); v.sleep = G.t + S(2); G.UI.toast('睡著了——快醒醒！'); } } } }
    else if (g.dying && pDone(g)) g.dying = 0;
    if (s.alive && !v.dying) { if (pDone(s)) { if (s.an === 's_grab_throw' && v.held) { v.held = 0; } pset(s, 's_idle'); }
      const behind = Math.sign(G.H.x - e.x) === -e.face && Math.abs(G.H.x - e.x) < k * 4 && Math.abs(G.H.y - e.y) < 50;
      if (s.an === 's_idle' && --s.cd <= 0 && behind) { const an = pick(['s_strike', 's_strike', 's_miasma', 's_grab_throw']); pset(s, an); s.cd = S(rndA(2.5, 4)); s.fired = []; s.hx = e.x - e.face * k * 2.6; circle(s.hx, e.y, k * 1.1, Math.round(msTo(CH.CL(an), an === 's_miasma' ? 6 : 5) / TK), '150,220,100'); }
      const c = pClip(s), tt = G.t - s.t0; if (c && c.evs && s.fired) c.evs.forEach((i, j) => { const T = Math.round(msTo(c, i) / TK); if (tt === T && !s.fired[j]) { s.fired[j] = 1;
          if (s.an === 's_strike' && B.biteFx) B.biteFx(s.hx, e.y - k * 0.6, k * 1.2, -e.face, ['#7bc96f', '#e6ffd0', '#14280c']);   /* r3.614.0：蛇咬（綠） */
          if (s.an === 's_strike' && inCircle(s.hx, e.y, k * 1.1)) hit(e, 1.0);
          if (s.an === 's_miasma') { CH.fxP('fx_miasma', s.hx, e.y, { loop: 1, life: S(3), under: 1 }); v.mi = { x: s.hx, y: e.y, t: S(3) }; }
          if (s.an === 's_grab_throw') { if (j === 0 && inCircle(s.hx, e.y, k * 1.1)) { v.held = 1; G.H._stn = Math.max(G.H._stn || 0, S(1)); G.UI.toast('被蛇尾纏住了'); } if (j === 1 && v.held) { v.held = 0; hit(e, 1.2); if (B.impactFx) B.impactFx(G.H.x, G.H.y, 1.0); if (G.knockHero) G.knockHero(e.x, e.y, 2.5, [e.face, 0]); } } } }); }
    else if (s.dying && pDone(s)) s.dying = 0;
    if (v.mi && v.mi.t > 0) { v.mi.t--; if (v.mi.t % 30 === 0 && inCircle(v.mi.x, v.mi.y, k * 1.2)) hit(e, 0.3); } }
  function drawPart(e, P, key) { const c = pClip(P); if (!c) return; if (!P.alive && !P.dying && !P.rest) return; const M = mountOf(e, key); if (!M) return; const i = idxAt(c, (G.t - P.t0) * TK, c.loop); A.draw(CH.U(), c.f[i], M[0], M[1], CH.bS(e), e.face < 0, e.alpha);
    if (P.flash > 0) { P.flash--; const fr = c.f[i], w = A.white(CH.U(), fr), s2 = CH.bS(e) * (fr[8] || 1); ctx.save(); ctx.globalAlpha = P.flash / 8; if (e.face < 0) { ctx.translate(M[0] * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(w, M[0] - fr[4] * s2, M[1] - fr[5] * s2, fr[2] * s2, fr[3] * s2); ctx.restore(); } }
  B.reg('ol_chimera', { kit: { melee: { an: 'bite', off: 1.4, r: 1.8, n: 2, part: 'SL2', w: 2.6, P: ['#ff5a18', '#ffe0b0', '#3a1408'], m: 0.9 }, close: { an: 'walk', at: 0.3, max: 4.4, v: 28, jump: 1, stop: 1.4 }, burst: { name: '奇美拉　三頭亂咬！', seq: ['bite', 'pounce', 'kick'] } },   /* r3.590.0：普攻／近身／爆發 */
    name: '奇美拉', sub: '呂基亞的三頭獸', unit: 'b_ol_chimera', hpK: 24, atkK: 2.0, nat: 1, dir: 'r', ol: 1, foes: [],
    actors: [{ id: 'cl', name: '奇美拉', size: 2.2, moves: [] }], mv: chMV,
    director(enc) { const v = enc.v, e = enc.units[0]; v.t++; if (enc.cd > 0) enc.cd--; CH.fxStep(); partsStep(enc);
      if (e.st === 'dead' || v.dying || v.dead) return; if (e.hp <= 1 && !v.dying) { v.dying = 1; if (e.mv) end(e); for (const P of [v.goat, v.serp]) if (P.alive) { pset(P, P === v.goat ? 'g_death_rest' : 's_death_rest'); P.rest = 1; } begin(e, 'die'); return; }
      if (!v.intro) { v.intro = 1; begin(e, 'intro'); enc.cd = S(0.5); return; }
      if (e.mv || enc.cd > 0 || e.st === 'hurt') return; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), k = kk(e), behind = Math.sign(H.x - e.x) === -e.face && Math.abs(H.x - e.x) < k * 3;
      let L; if (v.sleep > G.t) L = ['maul']; else if (!v.goat.alive && !v.serp.alive) L = d > k * 2.5 ? ['rampage', 'rampage', 'pounce'] : ['bite', 'roar', 'rampage'];
      else L = behind && !v.serp.alive ? ['kick'] : behind ? ['kick', 'roar'] : d > k * 3.5 ? ['pounce', 'pounce', 'roar'] : ['bite', 'bite', 'roar', 'pounce'];
      begin(e, pick(L)); enc.cd = S(!v.goat.alive && !v.serp.alive ? rndA(0.5, 0.9) : rndA(0.9, 1.4)); },
    drawUnder() { CH.fxDraw(true); },
    drawOver(enc) { CH.fxDraw(false); },
    drawSelf(e) { const v = e.enc.v; if (e.hid) return true; const r = CH.drawBody(e, 1.2); if (!r) return false; const parts = [['serp', v.serp], ['goat', v.goat]].sort((a, b) => ((pClip(a[1]) || {}).z || [1])[0] - ((pClip(b[1]) || {}).z || [1])[0]);
      for (const [key, P] of parts) drawPart(e, P, key); return true; },
    idle: e => !!(e.enc && e.enc.v && e.enc.v.dying),
    preDamage(e) { const v = e.enc && e.enc.v; return !!(v && (v.dying || v.dead || (e.mv && e.mv.k === 'intro'))); },
    /* 部位：主角揮刀的落點在判定框內 → 傷害改打部位（本體只吃 30%） */
    onDamage(e, d) { const v = e.enc.v, Hh = G.H, k = kk(e), px = Hh.x + (Hh.face || 1) * k * 0.9, py = Hh.y - k * 0.7;
      for (const [key, P] of [['goat', v.goat], ['serp', v.serp]]) { if (!P.alive) continue; const b = partBox(e, P, key); if (b && px >= b[0] - k * 0.3 && px <= b[2] + k * 0.3 && py >= b[1] - k * 0.5 && py <= b[3] + k * 0.5) {
          e.hp = Math.min(e.hpMax, e.hp + d * 0.7); P.hp -= d; P.flash = 6; if (P.an === (key === 'goat' ? 'g_idle' : 's_idle')) pset(P, key === 'goat' ? 'g_hurt' : 's_hurt'); if (P.hp <= 0) sever(e, key); return false; } }
      return false; },
    floor: e => { const v = e.enc && e.enc.v; return v && !v.dead ? 1 : null; },
    init(enc) { const e = enc.units[0]; enc.name = '呂基亞的三頭獸　奇美拉'; e.face = -1; e.vh = 120 * 2.2; const ph = e.hpMax * 0.28;
      enc.v = { t: 0, prj: [], goat: { alive: true, hp: ph, hpMax: ph, an: 'g_idle', t0: G.t, cd: S(3) }, serp: { alive: true, hp: ph, hpMax: ph, an: 's_idle', t0: G.t, cd: S(2) }, sleep: 0 }; },
    finish(enc) { if (enc.v.held) G.H._stn = 0; } });
  /* 部位血條：排在頭目血條下方（26_boss 畫） */
  B.PARTS = B.PARTS || {}; B.PARTS.ol_chimera = enc => { const v = enc.v || {}; return [['山羊', v.goat], ['蛇尾', v.serp]].filter(q => q[1]).map(([n, P]) => ({ n: n + (P.alive ? '' : '（斷）'), v: P.hp / P.hpMax, dead: !P.alive })); };

  if (G.GDB) { G.GDB.L.ol_minotaur = { map: 'O01', at: [846, 630], name: '米諾陶洛斯' }; G.GDB.L.ol_medusa = { map: 'O02', at: [828, 648], name: '美杜莎' }; G.GDB.L.ol_chimera = { map: 'O03', at: [834, 612], name: '奇美拉' }; }
  /* ---------- r3.661.0：神級特效 GX——全部用現有素材（ep_ 零件：TD1/TD2 落雷、P1_1/P1_2 雷枝、P1_3/P1_9 地面電網、P1_4/P1_7 橫雷、P1_5 電球、P1_6 雷雲、P1_8 雷爆；
   *   IM5 地裂（B.crack）、nd_scorch 焦痕、thunder_spark 粒子）；只有畫面閃白／變暗是整片蓋色。動畫：分段補劈、閃爍、擴散、殘光淡出 ---------- */
  const GX = { fl: 0, flC: '255,250,230', dim: 0, dimT: 0, CH: [] };
  const TH0 = ['#8fb8ff', '#f0f6ff', '#141c3a'], GOLD = ['#ffd468', '#fffbe6', '#46381a'];
  const T5x = () => B.T5 && B.T5(), R2 = G.FN.rnd;
  /* 一道雷（沿 x0,y0 → x1,y1）：直式素材（TD/P1_1/P1_2）轉到線的方向；外光＋亮核兩層、微微變粗，3～5 格後翻面補劈一次＝閃爍 */
  function bolt(t, n, x0, y0, x1, y1, w, P, o) { o = o || {}; const L = Math.hypot(x1 - x0, y1 - y0) || 1, vert = /^(TD|P1_[12])/.test(n), rot = Math.atan2(y1 - y0, x1 - x0) - (vert ? Math.PI / 2 : 0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, fl = Math.random() < 0.5, r = SFw(n);
    const px = vert ? L * r : L, sy = vert ? 1 : Math.min(1.6, (o.th || w || L * 0.2) / (L / r)), base = Object.assign({ rot, fl, mode: 'lighter', fi: 0.02, fp: 2, life: o.life || 300, sy }, vert ? { sx0: 0.55, sx1: 0.75 } : { grow: 0.08 });
    t.part(n, cx, cy, px * 1.04, Object.assign({}, base, { mode: 'source-over', col: P[2], a: 0.55 * (o.a || 1), sy: sy * 1.15, fp: 3 }));   /* 墨底：亮地面上也看得清（同 26_boss inkPart） */
    t.part(n, cx, cy, px, Object.assign({}, base, { col: P[0], a: 0.9 * (o.a || 1) }));
    t.part(n, cx, cy, px * 0.92, Object.assign({}, base, { col: P[1], a: 0.8 * (o.a || 1), life: base.life * 0.7, sy: sy * 0.7 }));
    if (!o.one) t.later(3 + (Math.random() * 3 | 0), () => t.part(n, cx + R2(-0.04, 0.04) * L, cy, px * 0.96, Object.assign({}, base, { fl: !fl, col: P[1], a: 0.75 * (o.a || 1), life: base.life * 0.55 }))); }
  const SFw = n => { const F = G.SLASHFX; return F ? F.imW('ep_' + n) / Math.max(1, F.imH('ep_' + n)) : 0.6; };
  GX.flash = (a, col) => { GX.fl = Math.max(GX.fl, a); GX.flC = col || '255,250,230'; };
  GX.darken = (a, t) => { if (G.TK && G.TK.LIVE && G.TK.LIVE.on) { a = Math.min(a, 0.2); t = Math.min(t, 60); }   /* 天下爭霸好幾位武將一起打：不能為一個人的招把整個戰場壓暗 */ GX.dim = Math.max(GX.dimT > 0 ? GX.dim : 0, a); GX.dimT = Math.max(GX.dimT, t); };
  /* 地裂＋電網：IM5 地裂放大（R＝身高倍數），上面鋪 P1_9／P1_3 電網擴散、雷火花往上噴 */
  GX.cracks = (x, y, R, o) => { o = o || {}; const t = T5x(), k = HH() * SC.depth(y), P = o.P || TH0; if (B.crack) B.crack(x, y, R, { life: o.life || 1600 }); if (!t) return;
    t.part('P1_9', x, y, k * R * 1.2, { sy: 0.42, life: 420, col: P[0], mode: 'lighter', a: 0.7, grow: 0.45, fi: 0.03, fp: 2, fl: Math.random() < 0.5 });
    t.later(3, () => t.part('P1_3', x, y - k * 0.05, k * R * 0.9, { sy: 0.5, life: 320, col: P[1], mode: 'lighter', a: 0.6, grow: 0.3, fi: 0.03, fl: Math.random() < 0.5 }));
    t.later(7, () => t.part('P1_9', x, y, k * R * 1.5, { sy: 0.36, life: 300, col: P[0], mode: 'lighter', a: 0.35, grow: 0.25, fp: 2 }));
    t.pt('thunder_spark', x, y, k, Math.round(6 + R * 2), { sp: 8, rx: R * 0.6 }); };
  /* 天雷：雷雲閃一下 → TD2 主雷由上往下拉長劈下 → P1_2／P1_1 補劈兩次 → P1_8 落點雷爆 → 地裂電網、焦痕、閃白、震動（有元素特效就再疊原本的元素落雷） */
  GX.godBolt = (x, y, s, o) => { o = o || {}; const t = T5x(), k = HH() * SC.depth(y) * (s || 1), P = o.P || TH0;
    if (!t) { if (o.fb) o.fb(x, y); GX.flash(o.fl == null ? 0.35 : o.fl); SC.shake = Math.max(SC.shake || 0, o.sh || 10); return; }
    const top = y - k * 6.5; t.part('P1_6', x, top + k * 0.3, k * 2.6, { life: 520, col: '#7a88b8', mode: 'lighter', a: 0.35, grow: 0.12, fi: 0.1 });
    bolt(t, 'TD2', x + R2(-0.2, 0.2) * k, top, x, y, k, P, { life: 460 });
    t.later(4, () => bolt(t, 'P1_2', x + R2(-0.5, 0.5) * k, top + k, x + R2(-0.15, 0.15) * k, y, k, P, { life: 320, a: 0.85, one: 1 }));
    t.later(9, () => bolt(t, 'P1_1', x + R2(-0.3, 0.3) * k, top + k * 0.5, x, y, k, P, { life: 260, a: 0.7, one: 1 }));
    t.part('P1_8', x, y - k * 0.35, k * 1.2, { life: 240, col: P[0], mode: 'lighter', a: 0.75, grow: 0.5, fi: 0.02, spin: 0.02 });
    t.part('P1_5', x, y - k * 0.2, k * 0.9, { life: 320, col: P[0], mode: 'lighter', a: 0.6, grow: 0.3, fi: 0.02 });
    GX.cracks(x, y, o.R || 2.4 * (s || 1), { P }); t.scorch(x, y, k, 1.4, P, 1800);
    const EL = G.YSK && G.YSK.ELFX; if (EL && EL.KIND && EL.on && !o.noEl) EL.KIND.strike(null, {}, P, x, y, k * 0.7, 30, y, 0.9);
    GX.flash(o.fl == null ? 0.35 : o.fl); SC.shake = Math.max(SC.shake || 0, o.sh || 10); };
  /* 橫雷（雷槍、天譴雷線、俯衝尾跡）：P1_4／P1_7 沿線方向 */
  GX.line = (x0, y0, x1, y1, o) => { const t = T5x(); if (!t) return; o = o || {}; bolt(t, o.n || (Math.random() < 0.5 ? 'P1_4' : 'P1_7'), x0, y0, x1, y1, 0, o.P || GOLD, o); };
  /* 聚雷：P1_5 電球跟著 fn() 位置由小變大、一直轉；雷火花往外噴。fn 回 null＝結束 */
  GX.charge = (fn, life, r, P) => { const t = T5x(); if (!t) return; P = P || GOLD; const c = { t: 0, life, fn, r, P }; GX.CH.push(c);
    const at = () => (c.t < c.life ? c.fn() : null); t.part('P1_5', 0, 0, r * 2.2, { at, life: life * 1000 / 60 + 80, col: P[0], mode: 'lighter', a: 0.95, grow: 0.6, spin: 0.05, fi: 0.05 });
    t.part('P1_8', 0, 0, r * 1.6, { at, life: life * 1000 / 60 + 80, col: P[1], mode: 'lighter', a: 0.6, grow: 0.8, spin: -0.04, fi: 0.3 }); };
  GX.step = () => { const t = T5x(); for (const c of GX.CH) { c.t++; if (t && c.t % 5 === 0 && c.t < c.life) { const p = c.fn(); if (p) t.pt('thunder_spark', p[0], p[1], c.r * 2, 2, { sp: 5, rx: 0.3 }); else c.t = c.life; } } GX.CH = GX.CH.filter(c => c.t < c.life);
    GX.fl *= 0.82; if (GX.fl < 0.02) GX.fl = 0; if (GX.dimT > 0 && --GX.dimT === 0) GX.dim = 0; };
  /* 擊退＋震飛：kb＝擊退身高數、up＝震飛高度（身高數），dir＝[dx,dy] 指定方向；只在打中時呼叫 */
  GX.blow = (x, y, kb, up, dir) => { if (kb && G.knockHero) G.knockHero(x, y, kb, dir); if (up && B.launchHero) B.launchHero(up); };
  GX.pre = () => { const t = T5x(); if (t) for (const n of ['TD1', 'TD2', 'P1_1', 'P1_2', 'P1_3', 'P1_4', 'P1_5', 'P1_6', 'P1_7', 'P1_8', 'P1_9', 'IM5', 'IM6', 'IM7']) t.ep(n); };   /* 素材先載，第一次出招才不會缺圖 */
  GX.reset = () => { GX.CH.length = 0; GX.dimT = 0; GX.dim = 0; GX.fl = 0; };
  /* 畫面閃白／變暗：螢幕座標、畫在世界之後介面之前；GX.step 每格自動跑（不用各頭目呼叫） */
  GX.drawScreen = () => { if (!GX.fl && !GX.dimT) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const W = ctx.canvas.width, Hh = ctx.canvas.height;
    if (GX.dimT) { ctx.fillStyle = `rgba(8,10,24,${GX.dim * Math.min(1, GX.dimT / 8)})`; ctx.fillRect(0, 0, W, Hh); } if (GX.fl) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(${GX.flC},${GX.fl})`; ctx.fillRect(0, 0, W, Hh); } ctx.restore(); };
  (function hkGX() { if (!G.drawWorld || !G.STORY || !G.STORY.step) return G.WAIT(hkGX, 60); const w0 = G.drawWorld; G.drawWorld = function () { const r = w0.apply(this, arguments); try { GX.drawScreen(); } catch (e) {} return r; };
    const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); try { if (G.mode === 'play') GX.step(); const E = B.enc; if (E && !E.done) GX._rs = 0; else if (E && E.done && !GX._rs) { GX._rs = 1; GX.reset(); }   /* 頭目戰結束時清一次（非頭目戰的演出，如蘇爾特，也能用） */ } catch (e) {} }; })();
  G.OLB = { MN, MD, CH, WALLS, sever, partBox, kit, toward, kk, prjStep, dieMove, idxAt, msTo, GX };
}));

/* ■ 252_ol_field
 * 說明    : 頭目未打倒：進圖 → 第 1、2 波一般魔物 → 第 3 波＋精英 → 結界消散 → 頭目登場台詞 → 開打 → 勝利台詞、旗標 ol_minotaur／ol_medusa／ol_chimera。
 *           已打倒：一般自動出怪（35% 帶精英）；結界保持打開。E01：鷹身女妖、賽蓮、獨眼巨人＋精英拉米亞。
 * 依賴    : 249_ol_base（G.OL.barrier）、250_ol_mobs、251_ol_bosses、26_boss
 */
G.MOD(2340, '252_ol_field', (function () {
  'use strict';
  const SC = G.SC, F = G.FN.flags, say = G.FN.say, nar = G.FN.nar, any = t => (G.OLS && G.OLS.any ? G.OLS.any(t) : say('shiro', t));
  const P = {
    O01: { lv: 112, foes: ['ol_spartoi', 'ol_centaur'], elite: ['ol_talos', '青銅巨人塔羅斯'], boss: 'ol_minotaur', flag: 'ol_minotaur', nm: '米諾陶洛斯',
      in: '牆上的斧頭記號……兩邊都有刃。',
      pre: () => G.LN('252_ol_field.1'),
      post: () => [...G.LN('252_ol_field.2'), any('牠最後一直看著門外面。……牠只是想出去吧。'), ...G.LN('252_ol_field.3')] },
    O02: { lv: 116, foes: ['ol_centaur', 'ol_satyr', 'ol_stone_warrior'], elite: ['ol_gorgon_sisters', '戈爾貢姊妹'], boss: 'ol_medusa', flag: 'ol_medusa', nm: '美杜莎',
      in: '這些石像……表情都好害怕。是真的人。',
      pre: () => G.LN('252_ol_field.4'),
      post: () => G.LN('252_ol_field.5'), after: () => statues() },
    O03: { lv: 120, foes: ['ol_stymphalian', 'ol_empusa', 'ol_harpy', 'ol_cyclops'], elite: ['ol_cyclops', '獨眼巨人隊長'], boss: 'ol_chimera', flag: 'ol_chimera', nm: '奇美拉',
      in: '好燙……地上在冒火。',
      pre: () => G.LN('252_ol_field.6'),
      post: () => [...G.LN('252_ol_field.7'), any('三個頭，三種吼聲……最後一起安靜了。')] },
    E01: { lv: 108, foes: ['ol_harpy', 'ol_siren', 'ol_cyclops'], elite: ['ol_lamia', '拉米亞'] } };
  const Q = G.QST, OBJ = G.FN.objImg, HK = G.FN.hhAt, SCN = (run, done) => (G.QSTAGE ? G.QSTAGE.scene({ map: SC.id, done }, run) : done());
  const PRE = {
    /* 迷宮：地上有一條褪色的紅線，斷掉的時候看另一頭在哪裡 */
    O01: cb => SCN(S => { let L = []; const X = [[420, 500, '左邊的石階'], [760, 486, '中間的窄道'], [1050, 490, '右邊的拱門']], put = (...P) => { L.forEach(n => S.drop(n)); L = P.map(([x, y, f]) => S.prop(OBJ('red_cord'), x, y, { wk: 0.6, face: f || 1 })); };
        const W = [[0, [[610, 610], [480, 530]], G.LN('252_ol_field.8')], [1, [[830, 640], [770, 520, -1]], null], [2, [[620, 640, -1], [1010, 524]], G.LN('252_ol_field.9')]].map(([o, P, l]) => ({ P: X.map(([x, y, nm], j) => [x, y, nm, j === o]), set: () => put(...P), L: l }));
        G.H.x = 700; G.H.y = 720; S.forks(W, { start: [700, 720], wrong: () => G.LN('252_ol_field.10') }, () => { put(); S.end(); }); }, cb),
    /* 火山谷：先打開三個水閘，把火澆小 */
    O03: cb => SCN(S => { const P = [[260, 560], [700, 450], [900, 780]], AN = [['n_a_deer', 462, 589, 1.0, 62], ['n_a_rabbit', 532, 592, 0.32, 40], ['n_a_rabbit', 486, 593, 0.32, 60], ['n_a_deer', 508, 590, 0.72, 60]].map(([t, x, y, k, z], i) => S.pet(t, x, y, k, { ph: i * 300, face: i % 2 ? -1 : 1, z, noSh: 1 })); S.prop(OBJ('mossy_boulder'), 484, 588, { wk: 2.2 }); let n = 0; const hop = (a, x, y, v) => { a.act = a.pet.type === 'n_a_rabbit' ? 'run' : 'walk'; a.face = x < a.x ? -1 : 1; const z0 = a.z || 0; let u = 0; if (z0) { a.noSh = 0; const f = S.every(() => { u = Math.min(1, u + 0.05); a.z = z0 * (1 - u * u); if (u >= 1) { a.z = 0; S.off(f); } }); } S.go(a, x, y, () => { a.act = 'idle'; }, v); };
        /* 沒澆熄的地方一直在燒 */
        S.every(() => { if (S.t % 12) return; [[380, 640], [600, 640], [430, 480], [560, 490], [800, 600], [860, 690], [340, 700]].forEach(([x, y], i) => { if (n > i % 3) return; S.fx('fx_common', 'skill_fire_ground_a', { x: x + Math.random() * 30, y: y + Math.random() * 14, size: HK(y) * 1.2, by: 'w', anc: 'b', tpf: 4, add: 1, a: 0.85 }); if (Math.hypot(G.H.x - x, (G.H.y - y) * 1.5) < HK(y) * 0.7 && S.t % 36 === 0 && G.hurtHero) try { G.hurtHero(Math.round(G.H.hpMax * 0.03), x); } catch (e) {} }); });
        S.say(G.LN('252_ol_field.11'), () => P.forEach(([x, y], i) => { S.prop(OBJ('sluice_windlass'), x, y, { wk: 1.0 }); S.pt('w' + i, x, y + 14, '水閘', () => { S.rm('w' + i); S.fight('守著水閘的鳥妖', [{ t: ['ol_stymphalian', 'ol_harpy'], n: 3 }], () => { n++; for (let j = 0; j < 7; j++) S.later(j * 6, () => { const a = x + (484 - x) * j / 6, b = y + (600 - y) * j / 6; S.fx('b_kappa', 'kappataisho_tide_wave', { x: a, y: b, size: HK(b) * 1.8, by: 'w', anc: 'b', tpf: 4 }); S.fx('x2_core', 'fx_smoke', { x: a, y: b - 20, size: HK(b) * 2, by: 'w', tpf: 6, a: 0.8, tint: '235,240,245' }); });
              G.UI.toast('水閘　' + n + '／3'); if (n < 3) return; S.cam(484, 560); S.later(40, () => hop(AN[3], 600, 664, 2.6)); S.later(100, () => S.say(Q.Lx(nar('（水沖過熔岩，冒出一整片白煙。小鹿第一個跳了下來。）'), Q.ifp('kuzuha', '……兔子剛才，是不是站在鹿的頭上？')), () => { S.cam(); [3, 1, 2, 0].forEach((k, j) => S.later(j * 12, () => hop(AN[k], -60, AN[k].y + 60, 2.8))); S.later(70, () => S.end()); })); }); }, { obj: null, free: 1 }); })); }, cb) };
  /* 石像之庭：照美杜莎說的，找出三個還救得回來的人 */
  function statues() { if (G.AFX) G.AFX.pre(['b_ol_polyphemus']);   /* 石像碎開用的碎石圖，先載好 */ SCN(S => { S.here('美杜莎', '士兵', '婦人', '年輕人'); const 美 = t => say('ol_medusa', t), md = S.star('美杜莎', 1040, 600, { face: -1 }), ST9 = '#8f8e8a'; let ask = 0; S.every(() => { const n = md.n; if (n && n.u && !n._k) { n._k = 1; n.clip = n._idle = n.u.act.md_sorrow || n._idle; } });
      const G9 = [['a', 300, 700, () => S.prop(OBJ('petrified_soldier'), 300, 700, { wk: 0.95 }), '舉盾的士兵', 0, 'tk_gr_shield', G.LN('252_ol_field.12')], ['b', 560, 560, () => S.prop(OBJ('petrified_woman'), 560, 560, { wk: 0.95 }), '提籃子的婦人', 1, 'n_ep_flower', G.LN('252_ol_field.13')], ['c', 760, 770, () => S.pet('n_ep_marco', 760, 770, 1, { dye: ST9, fz: 0, act: 'talk', noSh: 1 }), '拿著花的年輕人', 2, 'n_ep_marco', G.LN('252_ol_field.14')],
        ['d', 180, 560, () => S.pet('n_ep_guard', 180, 560, 1, { dye: ST9, fz: 0, noSh: 1 }), '抱頭的守衛', -1], ['e', 700, 480, () => S.pet('n_ep_nun', 700, 480, 1, { dye: ST9, fz: 0, noSh: 1 }), '低頭的女人', -1], ['f', 460, 800, () => S.pet('n_ep_fisher', 460, 800, 1, { dye: ST9, fz: 0, noSh: 1, face: -1 }), '轉身的漁夫', -1]];
      S.prop(OBJ('flower_bed_bloom'), 788, 778, { wk: 0.3 });
      const HINT = ['一個舉著盾。他不是在擋我，是在擋後面的人。', '一個提著籃子。她是來送麵包的。', '還有一個，在笑。只有他是笑著的。'], O = {};
      const next = () => { if (ask >= 3) return S.later(20, () => { S.cam(); S.end(); }); S.say([美(HINT[ask])]); };
      S.say(G.LN('252_ol_field.15'), () => { G9.forEach(([id, x, y, mk, nm, o, u, L]) => { O[id] = mk(); S.pt(id, x, y + 10, nm, () => { if (o !== ask) return S.say(o < 0 ? G.LN('252_ol_field.16') : G.LN('252_ol_field.17')); S.rm(id); const kk = HK(y); S.fx('b_ol_polyphemus', 'fx_boulder_impact', { x, y: y + 4, size: kk * 2.1, by: 'w', anc: 'b', tpf: 4, tint: 'stone' }); S.smoke(x, y, 1.5); S.drop(O[id]); S.pet(u, x, y, 1, { face: 1040 > x ? 1 : -1 }); S.later(24, () => S.say(L, () => { ask++; next(); })); }, { obj: null, free: 1 }); }); next(); }); }, () => {}); }
  const ST = { map: null, wave: 0, mobs: [], busy: 0 };
  const lvOf = c => G.GDLV ? (SC.def.lv || c.lv) : Math.max(c.lv, ((G.RPG && G.RPG.d().lv) || 1));   /* r3.429.0：外傳等級改由 265 換算 */
  function elite(c, x, y) { const e = G.spawnOni(x, y, 30, lvOf(c) + 2, c.elite[0]); if (!e) return null; e.elite = c.elite[1]; e.hp = e.hpMax = e.hpMax * 3; if (c.elite[0] === 'ol_cyclops') { e.ratio = (e.ratio || 1) * 1.25; e.atk = Math.round(e.atk * 1.3); } return e; }
  function wave(c, n, withElite) { const d = SC.def, cx = d.nodes.center; ST.mobs = [];
    for (let i = 0, tries = 0; i < n && tries < 200; tries++) { const x = 160 + Math.random() * (1150 - 160), y = SC.y0 + Math.random() * (SC.y1 - SC.y0);
      if (!SC.walkable(x, y) || Math.hypot(x - G.H.x, y - G.H.y) < 240) continue; const e = G.spawnOni(x, y, 30 + i * 40, lvOf(c) + Math.floor(Math.random() * 3), c.foes[i % c.foes.length]); if (e) ST.mobs.push(e); i++; }
    if (withElite) { const p = SC.snap(cx[0] + 160, cx[1], 'walk', 160) || cx; const e = elite(c, p[0], p[1]); if (e) ST.mobs.push(e); }
    G.UI.toast(withElite ? '最後一波——' + c.elite[1] + '出現了' : '第 ' + ST.wave + ' 波'); }
  const alive = () => ST.mobs.some(e => G.E.includes(e) && e.st !== 'dead' && e.hp > 0);
  function step() { const id = SC.id, c = P[id]; if (ST.map !== id || !ST.ready || !c || !c.boss || ST.busy || F()[c.flag]) return; if (G.DLG.active() || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done)) return;
    if (ST.wave > 0 && alive()) return;
    if (ST.wave === 0 && c.in && !ST.said) { ST.said = 1; ST.busy = 1; G.DLG.start([any(c.in)], () => { ST.busy = 0; }); return; }
    if (ST.wave === 0 && PRE[id] && !ST.pre) { ST.busy = 1; PRE[id](() => { ST.pre = 1; ST.busy = 0; }); return; }   /* 迷宮的岔路、火山谷的水閘：走完才輪到守門的怪物 */
    const WN = PRE[id] ? 1 : 3; if (ST.wave < WN) { ST.wave++; wave(c, ST.wave === 1 && WN > 1 ? 4 : 5, ST.wave === WN); return; }
    ST.busy = 1; G.OL.barrier(id, 'dissolve'); G.UI.banner('結界消散了', '前方傳來' + c.nm + '的氣息'); G.STORY.later(90, () => bossIn(id)); }
  function bossIn(id) { const c = P[id], B = G.BOSS; if (SC.id !== id) { ST.busy = 0; return; }
    Promise.resolve(B.load(c.boss)).then(() => G.ASSET.enemies(c.boss === 'ol_medusa' ? ['ol_stone_warrior'] : [])).then(() => { if (SC.id !== id) { ST.busy = 0; return; }
      const a = SC.def.nodes.arena_center; G.CAMLOOK = { x: a[0], y: a[1] - 40 };
      G.DLG.start(c.pre(), () => { G.CAMLOOK = null; const enc = B.start(c.boss, { x: a[0] + 120, y: a[1], lv: lvOf(c) + 3, sub: c.nm === '奇美拉' ? '呂基亞的三頭獸' : undefined,
          onWin: () => { F()[c.flag] = true; G.SAVE.markDirty(); ST.busy = 0; G.STORY.later(40, () => G.DLG.start(c.post(), () => { if (G.OLS && G.OLS.chk) G.OLS.chk(); if (G.QST && G.QST.build) G.QST.build(); if (c.after && SC.id === id) c.after(); })); } });
        if (!enc) ST.busy = 0; }); }); }
  /* 進圖 */
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); ST.map = id; ST.wave = 0; ST.mobs = []; ST.busy = 0; ST.ready = 0; ST.said = 0; ST.pre = 0; const c = P[id]; if (!c) return;
    G.ASSET.enemies(c.foes.concat([c.elite[0]]));
    G.STORY.later(60, () => { if (SC.id !== id) return; const t0 = G.t, wait = () => { if (SC.id !== id) return; if (!c.foes.every(k => G.enemyUnit(k)) && G.t - t0 < 600) return G.STORY.later(20, wait);
        const QS = G.QST; if (QS && QS.L.some(q => { const s = QS.cur(q.id); return s && s.map === id && s.t !== 'fn'; })) return;   /* 任務步驟在這張圖：交給任務 */
        ST.ready = 1;
        if (!c.boss || F()[c.flag]) { const d = SC.def; d.foes = c.foes; d.safe = false; d.spawn = [3, 5]; d.lv = c.lv; SC.autoSpawn(); if (Math.random() < 0.35 && !(G.QSTAGE && G.QSTAGE.Z && G.QSTAGE.Z.q0)) { const p = d.nodes.center; elite(c, p[0] + 200, p[1]); } return; }
        SC.def.lv = c.lv; SC.def.spawn = null; SC.def.safe = false; ST.wave = 0; step(); };
      wait(); }); };
  (function hk() { if (!G.heroStep) return G.WAIT(hk, 60); const hs0 = G.heroStep; G.heroStep = function () { try { if ((G.t & 15) === 0) step(); } catch (x) {} return hs0.apply(this, arguments); }; })();
  G.OLF = { P, ST, step, bossIn };
}));

/* ■ 253_ol_arena
 * 說明    : 競技場 O05：大門前「挑戰者之門」依序挑戰（獅子 → 斯芬克斯 → 波呂斐摩斯 → 雅典娜 → 宙斯）；全勝旗標 ol_end，之後五位都可自由重打。進度 flags.ol_ar。
 *           涅墨亞獅子：金皮減傷 50%（刀砍噴金屑）；累積傷害（4% 血量）打出破綻（armor_break 第 5～9 格循環 6 秒，全額＋30%）→ armor_restore。招式：爪擊兩連、撲擊、咆哮震波。
 *           斯芬克斯：開場伏在獅爪石台上自言自語（rest_talk）→ 起身下台開戰。爪擊、沙暴（第 6～10 格循環 5 秒，視野縮小）、翼風（推開）、俯衝。死亡化成金砂。
 *           波呂斐摩斯：獨眼弱點＝每格 eye 掛點；牠彎腰（眼睛降到劍能碰到的高度）時，從正面砍中＝打中眼睛 → 遮眼踉蹌（第 4～10 格循環），受傷 +50%。
 *               牧杖橫掃、重踏衝擊環、投石（高拋，落點預警）、擒投（第 7 格抓、第 12 格拋；被打中眼睛時放開）。
 *           雅典娜（不死，打到底播致意 yield）：長槍四連、突進、神盾格擋（第 3～7 格擋正面，擋下就盾擊反擊）、神盾凝視（同美杜莎：背對安全）、
 *               派貓頭鷹標記 3 處 → 光槍雨落在標記上。
 *           宙斯（不死，打到底播大笑 laugh）：雷擊登場、單擲雷、三連雷（高中低）、天雷（雲標記後落雷）、雷踏、喚來暴雨（O05 換暴雨底圖＋畫面上方動雲，到戰鬥結束）、
 *               血量 45% 化身金鷹：盤旋 → 俯衝三次 → 還原人形。
 *           神殿 O04：宙斯坐王座待機、雅典娜站立待機（劇情另批）。
 * 素材    : a/p/bosses.json b_ol_nemean_lion（nl_）、b_ol_sphinx（sx_）、b_ol_polyphemus（pp_）、b_ol_athena（at_＋貓頭鷹 ow_）、b_ol_zeus（zs_＋金鷹 ze_）；
 *           a/ol/sphinx_plinth.webp、a/ol/storm_0..7.webp、a/bust/bust_ol_*.webp
 * 依賴    : 26_boss、249_ol_base（G.OL.storm）、251_ol_bosses（G.OLB 共用工具）
 */
G.MOD(2350, '253_ol_arena', (function () {
  'use strict';
  const B = G.BOSS, O = G.OLB; if (!B || !B.api || !O) return;
  const GX = O.GX;   /* r3.660.0：神級特效（251） */
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM, F = G.FN.flags;
  const { play, circle, lane, inCircle, inLane, hit, S, sgn, begin, end, walkTo, TK, HH } = B.api, rndA = B.api.rnd;
  const { kit, toward, kk, prjStep, dieMove, idxAt, msTo } = O;
  const pick = G.FN.pick;
  const IM = {}, img = n => { let im = IM[n]; if (!im) { im = IM[n] = new Image(); im.src = 'a/ol/' + n + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  const evT = (U, n, j) => { const c = U.CL(n); return c && c.evs ? U.tAt(n, c.evs[j]) : 30; };
  /* 共用：不死神明的收場（播 clip 停最後一格） */
  const yieldMove = (U, n) => ({ go(e, m) { play(e, n); m.L = U.dur(e.actor + '_' + n); e.inv = 1; }, step(e, m) { if (m.t >= m.L) { e.enc.v.dead = 1; e.mv = null; e.hp = 0; e.st = 'dead'; e.t = 0; e.at = 1e9; e.aloop = false; } return false; } });
  const base = (U, nm, sub, unit, o) => Object.assign({ name: nm, sub, unit, nat: 1, dir: 'r', ol: 1, foes: [],
    idle: e => !!(e.enc && e.enc.v && e.enc.v.dying),
    preDamage(e) { const v = e.enc && e.enc.v; return !!(v && (v.dying || v.dead || e.inv || (e.mv && /^(intro|rest|rise)$/.test(e.mv.k)))); },
    floor: e => { const v = e.enc && e.enc.v; return v && !v.dead ? 1 : null; } }, o);
  const intro = (U, n) => ({ go(e, m) { play(e, n); m.L = U.dur(e.actor + '_' + n); }, step(e, m) { return m.t >= m.L; } });
  const endChk = (enc, e, kill) => { const v = enc.v; if (e.st === 'dead' || v.dying || v.dead) return true; if (e.hp <= 1 && !v.dying) { v.dying = 1; if (e.mv) end(e); begin(e, kill); return true; } return false; };

  /* ============================ 涅墨亞獅子 ============================ */
  const NL = kit('b_ol_nemean_lion', 0.8);
  const nlMV = {
    claw: { go(e, m) { play(e, 'walk', true); }, cut(e, m) { toward(e); play(e, 'claw_combo'); m.c = 1; m.t0 = m.t; m.H = [evT(NL, 'nl_claw_combo', 0), evT(NL, 'nl_claw_combo', 1)]; m.L = NL.dur('nl_claw_combo'); m.cx = e.x + e.face * kk(e) * 2.0; circle(m.cx, e.y, kk(e) * 1.4, m.H[0], '230,60,40'); },
      step(e, m) { const k = kk(e); if (!m.c) { if ((Math.abs(H.x - e.x) < k * 2.6 && Math.abs(H.y - e.y) < 40) || m.t > S(1.3) || walkTo(e, H.x - sgn(H.x - e.x) * k * 2.2, H.y, 2.6)) nlMV.claw.cut(e, m); return false; }
        const q = m.t - m.t0; if (m.H.includes(q) && B.clawFx) B.clawFx(m.cx, e.y - k * 0.6, k * 1.7, m.H.indexOf(q) ? -e.face : e.face, ['#d89a38', '#fff0c0', '#3a2810'], m.H.indexOf(q) ? 'CL8' : 'CL2');   /* r3.620.0：獅爪兩連 */
        if (m.H.includes(q) && inCircle(m.cx, e.y, k * 1.4)) hit(e, 1.1); return q >= m.L; } },
    pounce: { go(e, m) { toward(e); play(e, 'leap_pounce'); const c = NL.CL('nl_leap_pounce'), a = c.airborne || [3, 8]; m.J0 = NL.tAt('nl_leap_pounce', a[0]); m.T = evT(NL, 'nl_leap_pounce', 0); m.L = NL.dur('nl_leap_pounce'); m.x0 = e.x; m.y0 = e.y;
        const p = SC.snap(H.x - e.face * kk(e) * 0.6, H.y, 'walk', 160) || [H.x, H.y]; m.tx = p[0]; m.ty = p[1]; m.hx = H.x; m.hy = H.y; circle(m.hx, m.hy, kk(e) * 1.5, m.T, '230,60,40'); },
      step(e, m) { if (m.t > m.J0 && m.t <= m.T) { const q = (m.t - m.J0) / (m.T - m.J0); e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; }
        if (m.t === m.T) { NL.fxP('fx_pounce_impact', e.x, e.y, { under: 1, k: 1.2 }); if (B.stompFx) { B.stompFx(e.x + e.face * kk(e) * 0.8, e.y, 1.5, ['#d89a38', '#fff0c0', '#3a2810']); B.clawFx(m.hx, m.hy - kk(e) * 0.5, kk(e) * 1.6, e.face, ['#d89a38', '#fff0c0', '#3a2810'], 'CL8'); } SC.shake = 9; if (inCircle(m.hx, m.hy, kk(e) * 1.5)) hit(e, 1.4); } return m.t >= m.L; } },
    roar: { go(e, m) { toward(e); play(e, 'roar'); m.T = evT(NL, 'nl_roar', 0); m.L = NL.dur('nl_roar'); circle(e.x, e.y, kk(e) * 3.2, m.T, '240,200,120'); },
      step(e, m) { if (m.t === m.T) { const p = NL.sock(e, 'mouth') || [e.x + e.face * kk(e) * 2, e.y - kk(e) * 1.4]; NL.fxP('fx_roar_wave', p[0], p[1], { face: e.face, k: 1.3 }); SC.shake = 7;
          if (inCircle(e.x, e.y, kk(e) * 3.2)) { hit(e, 0.7); if (G.knockHero) G.knockHero(e.x, e.y, 2.4); } } return m.t >= m.L; } },
    brk: { go(e, m) { play(e, 'armor_break'); const c = NL.CL('nl_armor_break'), lr = c.loop_range || [4, 8]; m.a0 = msTo(c, lr[0]); m.a1 = msTo(c, lr[1] + 1); m.L = S(6); e.enc.v.broken = 1; G.UI.toast('金皮失去光澤了——全力進攻！'); SC.shake = 6; if (B.inkFx) { B.inkFx('IM6', e.x, e.y - kk(e) * 1.0, kk(e) * 2.6, ['#d89a38', '#fff0c0', '#3a2810'], { life: 700, grow: 0.3 }); B.inkFx('DV4', e.x, e.y - kk(e) * 1.0, kk(e) * 2.4, ['#d89a38', '#fff0c0', '#3a2810'], { life: 420 }); } },   /* r3.620.0：金皮碎裂（碎片噴散） */
      step(e, m) { if (m.t < m.L) { if (e.at >= m.a1) e.at = m.a0 + (e.at - m.a1); return false; } if (!m.out) { m.out = 1; e.at = m.a1; m.E = m.t + Math.round((A.dur(NL.CL('nl_armor_break')) - m.a1) / TK); } if (m.t >= m.E) { begin(e, 'rst'); } return false; } },
    rst: { go(e, m) { play(e, 'armor_restore'); m.L = NL.dur('nl_armor_restore'); e.enc.v.broken = 0; e.enc.v.poise = 0; if (B.inkFx) { B.inkFx('DV7', e.x, e.y - kk(e) * 1.0, kk(e) * 2.4, ['#d89a38', '#fff0c0', '#3a2810'], { life: 1000, rise: 40 }); B.inkFx('MA1', e.x, e.y - kk(e) * 1.0, kk(e) * 3.0, ['#d89a38', '#fff0c0', '#3a2810'], { life: 900, a: 0.6 }); } },   /* r3.620.0：金皮重新覆上（金光） */ step(e, m) { return m.t >= m.L; } },
    intro: intro(NL, 'entrance'), die: dieMove(NL) };
  B.reg('ol_nemean_lion', base(NL, '涅墨亞獅子', '刀槍不入的金獅', 'b_ol_nemean_lion', { kit: { melee: { an: 'claw_combo', off: 1.3, r: 1.8, n: 2, part: 'SL2', w: 2.6, P: ['#e8c050', '#fff4c8', '#3a2a08'], m: 0.9 }, close: { an: 'walk', at: 0.3, max: 4.4, v: 28, jump: 1, stop: 1.4 }, burst: { name: '涅墨亞獅子　金獅連爪！', seq: ['claw', 'pounce', 'claw'] } }, hpK: 22, atkK: 2.0, actors: [{ id: 'nl', name: '涅墨亞獅子', size: 2.0, moves: [] }], mv: nlMV,
    director(enc) { const v = enc.v, e = enc.units[0]; v.t++; if (enc.cd > 0) enc.cd--; NL.fxStep(); if (endChk(enc, e, 'die')) return;
      if (!v.intro) { v.intro = 1; begin(e, 'intro'); enc.cd = S(0.4); return; }
      if (e.mv || enc.cd > 0 || e.st === 'hurt') return; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), k = kk(e);
      const kx = pick(d < k * 3 ? ['claw', 'claw', 'roar'] : ['pounce', 'pounce', 'claw']); begin(e, kx); enc.cd = S(rndA(0.8, 1.3)); },
    drawUnder() { NL.fxDraw(true); }, drawOver() { NL.fxDraw(false); }, drawSelf(e) { return !!NL.drawBody(e, 1.0); },
    onDamage(e, d) { const v = e.enc.v; if (v.broken) { e.hp = Math.max(1, e.hp - d * 0.3); return false; }
      e.hp = Math.min(e.hpMax, e.hp + d * 0.5);   /* r3.437.0：金皮 75% → 50%、破綻 4 → 6 秒、破綻追加 20% → 30%、破綻門檻 7% → 4%（原本打很久像一直補血） */ v.poise = (v.poise || 0) + d; if (G.t - (v.spk || 0) > 8) { v.spk = G.t; const p = NL.sock(e, 'hide') || [e.x, e.y - kk(e)]; NL.fxP('fx_hide_spark', p[0], p[1], { k: 0.9 }); }
      if (!v.tip) { v.tip = 1; G.UI.toast('金色的毛皮刀槍不入——連續砍出破綻'); }
      if (v.poise >= e.hpMax * 0.04 && !(e.mv && /^(brk|rst|intro|die)$/.test(e.mv.k))) { if (e.mv) end(e); begin(e, 'brk'); } return false; },
    init(enc) { const e = enc.units[0]; enc.name = '刀槍不入的金獅　涅墨亞獅子'; e.face = 1; e.vh = 200; enc.v = { t: 0, prj: [], poise: 0 }; } }));

  /* ============================ 斯芬克斯 ============================ */
  const stp = (n, x, y, w, P, o) => B.stp && B.stp(n, x, y, w, P, o), T5 = () => G.YSK && G.YSK.ELFX && G.YSK.ELFX.on && G.YSK.ELFX.T, EL5 = () => G.YSK && G.YSK.ELFX;
  const SDP = ['#d8b070', '#fff0d0', '#3a2a14'], THP = ['#8fb8ff', '#f0f6ff', '#141c3a'];
  const SX = kit('b_ol_sphinx', 0.85), PL = { x: 844, y: 372, on: 0 };
  const plDraw = () => { if (!PL.on || SC.id !== 'O05') return; const im = img('sphinx_plinth'); if (!im) return; const s = 3.9 * HH() * SC.depth(PL.y) / 400; ctx.drawImage(im, PL.x - 192 * s, PL.y - 180 * s, 384 * s, 192 * s); };
  const plMount = () => { const s = 3.9 * HH() * SC.depth(PL.y) / 400; return [PL.x, PL.y - 108 * s]; };
  const sxMV = {
    rest: { go(e, m) { play(e, 'rest_talk', true); e.x = PL.x; e.y = PL.y + 2; e.face = 1; e.enc.v.up = PL.y - plMount()[1]; }, step(e, m) { return false; } },
    rise: { go(e, m) { play(e, 'rise'); m.L = SX.dur('sx_rise'); m.x0 = e.x; m.y0 = e.y; m.u0 = e.enc.v.up || 0; m.tx = e.x; m.ty = e.y + kk(e) * 1.2; },
      step(e, m) { const q = Math.min(1, m.t / m.L), v = e.enc.v; e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; v.up = m.u0 * (1 - q) * (1 - q); if (m.t >= m.L) { v.up = 0; PL.on = 0; if (B.stompFx) B.stompFx(e.x, e.y, 1.6, ['#c8a060', '#fff0c8', '#3a2810']); return true; } return false; } },   /* r3.616.0：落地揚沙 */
    /* r3.590.0：大招「沙漏崩落」（取代謎題）：以主角為中心切 8 塊，除了「安全那一塊」其餘依序塌陷；每 0.9 秒安全塊往旁邊移一格，跟著走就能躲。
     * 一般 4 波；修羅以上 6 波，第 4 波安全塊一次跳兩格。結束破綻 2 秒 */
    hourglass: { go(e, m) { play(e, 'sandstorm'); B.kit.burstCue(e, '斯芬克斯　沙漏崩落！'); m.cx = H.x; m.cy = H.y; m.n = e.enc.diff >= 3 ? 6 : 4; m.i = -1; m.s = Math.floor(Math.random() * 8); m.dir = Math.random() < 0.5 ? 1 : -1; const t5 = T5(); if (t5) t5.ep('IM7'); },
      spots(m) { const R = [HH() * 1.15, HH() * 2.35], L = [[m.cx, m.cy, -1]]; for (let k = 0; k < 8; k++) { const a = k * 0.785 + 0.39; for (const r of R) L.push([m.cx + Math.cos(a) * r, m.cy + Math.sin(a) * r / 1.6, k]); } return L; },
      step(e, m) { const W = S(0.9), q = m.t - S(0.5); if (q < 0) return false; const i = Math.floor(q / W), k = q % W;
        if (i >= m.n) { if (!m.br) { m.br = 1; play(e, 'idle', true); B.kit.breach(e, 2.0); e.open = S(2.0); } return q > m.n * W + S(0.3); }
        if (k === 0) { m.i = i; if (i > 0) m.s = (m.s + m.dir * (m.n === 6 && i === 3 ? 2 : 1) + 8) % 8; for (const p of sxMV.hourglass.spots(m)) if (p[2] !== m.s) circle(p[0], p[1], HH() * 0.72, W - 2, '220,170,90');
          const a = m.s * 0.785 + 0.39; circle(m.cx + Math.cos(a) * HH() * 1.75, m.cy + Math.sin(a) * HH() * 1.75 / 1.6, HH() * 0.95, W - 2, '255,255,255');   /* r3.594.0：安全塊＝藍色安全圈 */ if (i === 0) G.UI.toast('沙地在塌——跟著不亮的那一塊走！'); }
        if (k === W - 2) { let h = 0; for (const p of sxMV.hourglass.spots(m)) if (p[2] !== m.s) { stp('IM7', p[0], p[1], HH() * 1.5, SDP, { g: 1, lift: 0.25, life: 380, a: 0.8 }); if (inCircle(p[0], p[1], HH() * 0.72)) h = 1; } SC.shake = Math.max(SC.shake || 0, 4); if (h) hit(e, 0.9); }
        return false; } },
    claw: { go(e, m) { play(e, 'walk', true); }, cut(e, m) { toward(e); play(e, 'claw'); m.c = 1; m.t0 = m.t; m.T = evT(SX, 'sx_claw', 0); m.L = SX.dur('sx_claw'); m.cx = e.x + e.face * kk(e) * 1.9; circle(m.cx, e.y, kk(e) * 1.3, m.T, '230,60,40'); },
      step(e, m) { const k = kk(e); if (!m.c) { if ((Math.abs(H.x - e.x) < k * 2.4 && Math.abs(H.y - e.y) < 40) || m.t > S(1.2) || walkTo(e, H.x - sgn(H.x - e.x) * k * 2.0, H.y, 2.6)) sxMV.claw.cut(e, m); return false; }
        const q = m.t - m.t0; if (q === m.T && B.clawFx) B.clawFx(m.cx, e.y - k * 0.55, k * 1.5, e.face, ['#c8a060', '#fff0c8', '#3a2810'], 'CL2');   /* r3.616.0：獅爪 */
        if (q === m.T && inCircle(m.cx, e.y, k * 1.3)) hit(e, 1.15); return q >= m.L; } },
    sand: { go(e, m) { play(e, 'sandstorm'); const c = SX.CL('sx_sandstorm'), lr = c.loop_range || [5, 9]; m.T = evT(SX, 'sx_sandstorm', 0); m.a0 = msTo(c, lr[0]); m.a1 = msTo(c, lr[1] + 1); m.L = m.T + S(5); },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) { v.sand = 1; G.UI.toast('沙暴——看不清四周'); } if (m.t > m.T && m.t < m.L) { if (e.at >= m.a1) e.at = m.a0 + (e.at - m.a1); if (m.t % 40 === 0) SX.fxP('fx_sandstorm', e.x, e.y, { k: 1.6 }); if (m.t % 60 === 0 && inCircle(e.x, e.y, kk(e) * 4)) hit(e, 0.25); return false; }
        if (m.t >= m.L && !m.out) { m.out = 1; v.sand = 0; e.at = m.a1; m.E = m.t + Math.round((A.dur(SX.CL('sx_sandstorm')) - m.a1) / TK); } return m.out && m.t >= m.E; }, stop(e) { e.enc.v.sand = 0; } },
    gale: { go(e, m) { toward(e); play(e, 'wing_gale'); m.T = evT(SX, 'sx_wing_gale', 0); m.L = SX.dur('sx_wing_gale'); lane(e.x, e.y, e.x + e.face * kk(e) * 6, e.y, kk(e) * 1.3, m.T, '230,200,140'); },
      step(e, m) { if (m.t === m.T) { if (!(B.galeFx && B.galeFx(e.x + e.face * kk(e) * 0.8, e.y, e.face, 6, ['#c8a060', '#fff0c8', '#3a2810']))) SX.fxP('fx_wing_gale', e.x + e.face * kk(e) * 2.5, e.y - kk(e) * 0.6, { face: e.face, k: 1.3 });   /* r3.616.0：翼風三道 */ if (inLane(e.x, e.y, e.x + e.face * kk(e) * 6, e.y, kk(e) * 1.3)) { hit(e, 0.8); if (G.knockHero) G.knockHero(e.x, e.y, 2.8, [e.face, 0]); } } return m.t >= m.L; } },
    dive: { go(e, m) { toward(e); play(e, 'dive_strike'); const c = SX.CL('sx_dive_strike'), a = c.airborne || [2, 7]; m.J0 = SX.tAt('sx_dive_strike', a[0]); m.J1 = SX.tAt('sx_dive_strike', 9); m.T = evT(SX, 'sx_dive_strike', 0); m.L = SX.dur('sx_dive_strike'); m.x0 = e.x; m.y0 = e.y; m.hx = H.x; m.hy = H.y;
        const p = SC.snap(H.x - e.face * kk(e) * 1.5, H.y, 'walk', 160) || [H.x, H.y]; m.tx = p[0]; m.ty = p[1]; circle(m.hx, m.hy, kk(e) * 1.4, m.T, '230,60,40'); },
      step(e, m) { if (m.t > m.J0 && m.t <= m.J1) { const q = (m.t - m.J0) / (m.J1 - m.J0); e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; } if (m.t === m.T) { SC.shake = 8; if (B.stompFx) { B.stompFx(m.tx + e.face * kk(e) * 0.8, m.ty, 1.4, ['#c8a060', '#fff0c8', '#3a2810']); B.clawFx(m.hx, m.hy - kk(e) * 0.5, kk(e) * 1.5, e.face, ['#c8a060', '#fff0c8', '#3a2810'], 'CL8'); } if (inCircle(m.hx, m.hy, kk(e) * 1.4)) hit(e, 1.35); } return m.t >= m.L; } },   /* r3.616.0：俯衝落地＋爪 */
    die: { go(e, m) { e.enc.v.sand = 0; play(e, 'death'); m.T = evT(SX, 'sx_death', 0); m.L = SX.dur('sx_death'); }, step(e, m) { if (m.t === m.T) SX.fxP('fx_sand_dissolve', e.x, e.y - kk(e) * 0.6, { k: 1.4 }); if (m.t >= m.L) { e.enc.v.dead = 1; e.mv = null; e.hp = 0; e.st = 'dead'; e.t = 0; e.at = 1e9; e.aloop = false; e.gone = 1; } return false; } } };
  B.reg('ol_sphinx', base(SX, '斯芬克斯', '謎語的守門者', 'b_ol_sphinx', { kit: { melee: { an: 'claw', off: 1.2, r: 1.7, n: 2, part: 'SL2', w: 2.4, P: ['#d8b070', '#fff0d0', '#3a2a14'], m: 0.85 }, close: { an: 'walk', at: 0.28, max: 4.4, v: 28, jump: 1, stop: 1.3 }, burst: { name: '斯芬克斯　風沙連擊！', seq: ['claw', 'dive', 'gale'] } }, hpK: 22, atkK: 2.0, actors: [{ id: 'sx', name: '斯芬克斯', size: 1.6, moves: [] }], mv: sxMV,
    director(enc) { const v = enc.v, e = enc.units[0]; v.t++; if (enc.cd > 0) enc.cd--; SX.fxStep(); if (endChk(enc, e, 'die')) return;
      if (!v.intro && G.TK && G.TK.LIVE && G.TK.LIVE.on) { v.intro = 1; v.talked = 1; return; }   /* 天下爭霸不演開場對話：直接能打（原本一直坐著等對話，整場不動） */
      if (!v.intro) { v.intro = 1; begin(e, 'rest'); G.CAMLOOK = { x: PL.x, y: PL.y - 40 }; G.STORY.later(30, () => G.DLG.start([say('#ol_sphinx|斯芬克斯', '早上四隻腳，中午兩隻腳，晚上三隻腳……'), say('#ol_sphinx|斯芬克斯', '從前，每個走過我面前的旅人，我都會問這一題。答不出來的，就留下來陪我。'),
          say('#ol_sphinx|斯芬克斯', '後來，有個人答出來了。……之後，就再也沒有人來了。'), say('#ol_sphinx_fight|斯芬克斯', '（睜開眼睛，看著你）你呢？你走到晚上的時候，還會拿著那把劍嗎？'), say('#ol_sphinx_fight|斯芬克斯', '……算了。不用回答。用劍告訴我就好。')], () => { v.talked = 1; G.CAMLOOK = null; })); return; }
      if (e.mv && e.mv.k === 'rest' && v.talked) { end(e); begin(e, 'rise'); enc.cd = S(0.3); return; }
      if (e.mv || enc.cd > 0 || e.st === 'hurt') return; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), k = kk(e); if (v.t > S(12) && !(v.hgCd > v.t)) { v.hgCd = v.t + S(enc.diff >= 3 ? 24 : 30); begin(e, 'hourglass'); enc.cd = S(1.0); return; }   /* r3.590.0 */
      let L = d < k * 2.8 ? ['claw', 'claw', 'gale'] : ['dive', 'gale', 'claw'];
      if (!(v.sandCd > v.t)) { L = ['sand']; v.sandCd = v.t + S(e.hp < e.hpMax * 0.5 ? 14 : 20); } begin(e, pick(L)); enc.cd = S(rndA(0.8, 1.3)); },
    drawUnder(enc) { plDraw(); SX.fxDraw(true); },
    drawOver(enc) { SX.fxDraw(false); const v = enc.v; v.sa = (v.sa || 0) + ((v.sand ? 1 : 0) - (v.sa || 0)) * 0.05; if (v.sa > 0.02) { const { vw, vh } = SC.view(), x0 = SC.cam.x - vw / 2, y0 = SC.cam.y - vh / 2, hx = G.H.x, hy = G.H.y - HH() * 0.5;
        const g = ctx.createRadialGradient(hx, hy, HH() * 0.9, hx, hy, HH() * 3.2); g.addColorStop(0, 'rgba(190,150,90,0)'); g.addColorStop(1, 'rgba(170,130,75,' + ((G.TK && G.TK.LIVE && G.TK.LIVE.on ? 0.3 : 0.92) * v.sa).toFixed(3) + ')'); ctx.save(); ctx.fillStyle = g; ctx.fillRect(x0, y0, vw, vh); ctx.restore(); } },
    drawSelf(e) { if (e.gone) return true; const up = e.enc.v.up || 0; if (!up) return !!SX.drawBody(e, 0.9); ctx.save(); ctx.translate(0, -up); SX.drawBody(e, 0); ctx.restore(); return true; },
    init(enc) { const e = enc.units[0]; enc.name = '謎語的守門者　斯芬克斯'; e.face = 1; e.vh = 170; PL.on = 1; enc.v = { t: 0, prj: [] }; },
    finish(enc) { PL.on = 0; enc.v.sand = 0; G.CAMLOOK = null; } }));

  /* ============================ 波呂斐摩斯 ============================ */
  const PP = kit('b_ol_polyphemus', 0.8);
  const ppMV = {
    sweep: { go(e, m) { play(e, 'walk', true); }, cut(e, m) { toward(e); play(e, 'staff_sweep'); m.c = 1; m.t0 = m.t; m.T = evT(PP, 'pp_staff_sweep', 0); m.L = PP.dur('pp_staff_sweep'); m.cx = e.x + e.face * kk(e) * 2.6; lane(e.x, e.y, e.x + e.face * kk(e) * 4.2, e.y, kk(e) * 1.1, m.T, '230,60,40'); },
      step(e, m) { const k = kk(e); if (!m.c) { if ((Math.abs(H.x - e.x) < k * 3.6 && Math.abs(H.y - e.y) < 50) || m.t > S(1.4) || walkTo(e, H.x - sgn(H.x - e.x) * k * 3, H.y, 2.2)) ppMV.sweep.cut(e, m); return false; }
        const q = m.t - m.t0; if (q === m.T && B.slashFx) { B.slashFx(e.x + e.face * k * 2.4, e.y - k * 0.6, k * 3.0, e.face, null, 'SL2', 0.08); B.impactFx(e.x + e.face * k * 3.4, e.y, 1.3); }   /* r3.616.0：巨棒橫掃弧＋掃地塵 */
        if (q === m.T && inLane(e.x, e.y, e.x + e.face * k * 4.2, e.y, k * 1.1)) { hit(e, 1.2); if (G.knockHero) G.knockHero(e.x, e.y, 1.8, [e.face, 0]); } return q >= m.L; } },
    stomp: { go(e, m) { play(e, 'stomp'); m.T = evT(PP, 'pp_stomp', 0); m.L = PP.dur('pp_stomp'); circle(e.x, e.y, kk(e) * 2.8, m.T, '230,60,40'); },
      step(e, m) { if (m.t === m.T) { if (!(B.stompFx && B.stompFx(e.x + e.face * kk(e) * 0.5, e.y, 2.8))) PP.fxP('fx_stomp_ring', e.x, e.y, { under: 1, k: 1.4 }); SC.shake = 10;   /* r3.616.0：巨人踏地 */ if (inCircle(e.x, e.y, kk(e) * 2.8)) hit(e, 1.25); } return m.t >= m.L; } },
    throw: { go(e, m) { toward(e); play(e, 'boulder_throw'); m.T = evT(PP, 'pp_boulder_throw', 0); m.L = PP.dur('pp_boulder_throw'); m.hx = H.x; m.hy = H.y; m.fl = 48; circle(m.hx, m.hy, kk(e) * 1.3, m.T + m.fl, '230,120,40'); },
      step(e, m) { if (m.t === m.T) { const p = PP.sock(e, 'release') || [e.x, e.y - kk(e) * 2.5]; e.enc.v.prj.push({ e, x0: p[0], y0: p[1], x: p[0], y: p[1], tx: m.hx, ty: m.hy, t: 0, life: m.fl }); } return m.t >= m.L; } },
    grab: { go(e, m) { toward(e); play(e, 'grab_toss'); m.G = evT(PP, 'pp_grab_toss', 0); m.T = evT(PP, 'pp_grab_toss', 1); m.L = PP.dur('pp_grab_toss'); m.cx = e.x + e.face * kk(e) * 1.8; circle(m.cx, e.y, kk(e) * 1.2, m.G, '230,60,40'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.G && B.clawFx) B.clawFx(m.cx, e.y - kk(e) * 0.6, kk(e) * 1.6, e.face, null, 'CL1');   /* r3.616.0：巨手抓下 */
        if (m.t === m.G && inCircle(m.cx, e.y, kk(e) * 1.2)) { v.held = 1; G.UI.toast('被抓住了！'); }
        if (v.held && m.t > m.G && m.t < m.T) { G.H._stn = Math.max(G.H._stn || 0, 4); const p = PP.sock(e, 'hand'); if (p) { G.H.x = p[0]; G.H.y = e.y + 2; } }
        if (m.t === m.T && v.held) { v.held = 0; G.H._stn = 0; const p = SC.snap(e.x + e.face * kk(e) * 3.5, e.y, 'walk', 200); if (p) { G.H.x = p[0]; G.H.y = p[1]; } if (B.stompFx) B.stompFx(G.H.x, G.H.y, 1.2); hit(e, 1.5); SC.shake = 8; } return m.t >= m.L; },   /* r3.616.0：被摔落地 */
      stop(e) { const v = e.enc.v; if (v.held) { v.held = 0; G.H._stn = 0; } } },
    stun: { go(e, m) { play(e, 'eye_stun'); const c = PP.CL('pp_eye_stun'), lr = c.loop_range || [3, 9]; m.a0 = msTo(c, lr[0]); m.a1 = msTo(c, lr[1] + 1); m.L = S(3.2); e.vuln = 1; },
      step(e, m) { if (m.t < m.L) { if (e.at >= m.a1) e.at = m.a0 + (e.at - m.a1); if (m.t % 14 === 0 && B.dazeFx) { const y = eyeAt(e); B.dazeFx(e, kk(e), y ? [y.x, y.y] : null); } return false; } if (!m.out) { m.out = 1; e.at = m.a1; m.E = m.t + Math.round((A.dur(PP.CL('pp_eye_stun')) - m.a1) / TK); } return m.t >= m.E; }, stop(e) { e.vuln = 0; } },
    intro: intro(PP, 'entrance'), die: dieMove(PP) };
  /* 眼睛：目前格的 eye 掛點（世界座標＋離地高） */
  function eyeAt(e) { const n = e.actor + '_' + (e.an === 'run' ? 'walk' : e.an), c = PP.CL(n); if (!c || !c.sk) return null; const i = idxAt(c, e.at, e.aloop || c.loop), o = c.sk[i] && c.sk[i].eye; if (!o) return null; const s = PP.bS(e) * (c.f[i][8] || 1);
    return { x: e.x + e.face * o[0] * s, y: e.y + o[1] * s, h: -o[1] * s, ok: o[3] && o[4] }; }
  B.reg('ol_polyphemus', base(PP, '波呂斐摩斯', '獨眼的牧羊巨人', 'b_ol_polyphemus', { kit: { melee: { an: 'staff_sweep', off: 1.8, r: 2.2, n: 1, part: 'SL2', w: 3.2, P: ['#d8c8a8', '#fff4e0', '#2a2218'], m: 1.0, at0: 0.5, kb: 1.4 }, burst: { name: '波呂斐摩斯　巨人亂打！', seq: ['sweep', 'stomp', 'sweep'] } }, hpK: 24, atkK: 2.1, actors: [{ id: 'pp', name: '波呂斐摩斯', size: 2.6, moves: [] }], mv: ppMV,
    director(enc) { const v = enc.v, e = enc.units[0]; v.t++; if (enc.cd > 0) enc.cd--; PP.fxStep();
      for (const p of v.prj) { p.t++; const q = p.t / p.life; p.x = p.x0 + (p.tx - p.x0) * q; p.y = p.y0 + (p.ty - p.y0) * q - Math.sin(Math.PI * q) * kk(e) * 3; if (p.t >= p.life) { p.dead = 1; PP.fxP('fx_boulder_impact', p.tx, p.ty, { k: 1.2 }); SC.shake = 6; if (inCircle(p.tx, p.ty, kk(e) * 1.3)) hit(e, 1.3); } }
      v.prj = v.prj.filter(p => !p.dead);
      if (endChk(enc, e, 'die')) { if (v.held) { v.held = 0; G.H._stn = 0; } return; }
      if (!v.intro) { v.intro = 1; begin(e, 'intro'); enc.cd = S(0.4); return; }
      if (e.mv || enc.cd > 0 || e.st === 'hurt') return; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), k = kk(e);
      begin(e, pick(d < k * 3.2 ? ['sweep', 'stomp', 'grab', 'sweep'] : ['throw', 'throw', 'sweep'])); enc.cd = S(rndA(0.9, 1.4)); },
    drawUnder() { PP.fxDraw(true); },
    drawOver(enc) { const u = PP.U(), c = PP.CL('fx_boulder'); if (c) for (const p of enc.v.prj) A.draw(u, A.frameAt(c, p.t * TK), p.x, p.y, PP.sS(p.ty), false, 1); PP.fxDraw(false); },
    drawSelf(e) { return !!PP.drawBody(e, 1.3); },
    /* 正面砍中低下來的眼睛＝弱點 */
    onDamage(e, d) { const v = e.enc.v, Hh = G.H, k = kk(e); if (e.vuln) { e.hp = Math.max(1, e.hp - d * 0.5); return false; }
      const ey = eyeAt(e); if (!ey || !ey.ok || (v.eyeCd || 0) > G.t || (e.mv && /^(intro|die)$/.test(e.mv.k))) return false;
      const front = sgn(Hh.x - e.x) === e.face && Math.abs(Hh.x - ey.x) < k * 2.2;
      if (front && ey.h < k * 1.8) { v.eyeCd = G.t + S(5); PP.fxP('fx_eye_hit', ey.x, ey.y, { k: 1.1 }); e.hp = Math.max(1, e.hp - d * 1.5); SC.shake = 8; G.UI.toast('打中獨眼了！');
        for (const p of v.prj) if (p.t < 2) p.dead = 1; if (e.mv) end(e); begin(e, 'stun'); }
      else if (!v.tip && v.t > S(6)) { v.tip = 1; G.UI.toast('牠彎腰的時候，獨眼就在劍下'); } return false; },
    init(enc) { const e = enc.units[0]; enc.name = '獨眼的牧羊巨人　波呂斐摩斯'; e.face = 1; e.vh = 260; enc.v = { t: 0, prj: [] }; },
    finish(enc) { if (enc.v.held) { enc.v.held = 0; G.H._stn = 0; } } }));

  /* ============================ 雅典娜 ============================ */
  const AT = kit('b_ol_athena', 1.0), OWL = { on: 0 }, ATP = ['#ffd468', '#fffbe6', '#46381a'];
  /* r3.662.0：雅典娜魄力：光槍雨每個標記 3 支、落地地裂＋光爆、震飛；突進金色光軌、擊退；槍舞每刺光痕、末段擊退；盾擊擊退＋震飛、地裂；貓頭鷹標記金色光陣＋羽毛（全用現有素材） */
  const T5a = () => B.T5 && B.T5();
  const owlDraw = () => { if (!OWL.on) return; const c = AT.CL(OWL.an); if (!c) return; A.draw(AT.U(), A.frameAt(c, (G.t - OWL.t0) * TK), OWL.x, OWL.y, AT.sS(OWL.gy || OWL.y) * 1.1, OWL.face < 0, 1); };
  function owlStep(enc) { const v = enc.v; if (!OWL.on) return; const k = HH(); OWL.t++;
    if (OWL.st === 'go') { const tx = G.H.x, ty = G.H.y - k * 2.2, dx = tx - OWL.x, dy = ty - OWL.y, d = Math.hypot(dx, dy); OWL.face = sgn(dx) || OWL.face; if (d < 8) { OWL.st = 'mark'; OWL.an = 'ow_hover_mark'; OWL.t0 = G.t; OWL.n = 0; OWL.mt = 0; } else { OWL.x += dx / d * 7; OWL.y += dy / d * 7; } }
    else if (OWL.st === 'mark') { OWL.x += (G.H.x - OWL.x) * 0.05; OWL.y += (G.H.y - k * 2.2 - OWL.y) * 0.05; OWL.gy = G.H.y; if (++OWL.mt % 40 === 1) { v.marks.push({ x: G.H.x, y: G.H.y, t: 0 }); AT.fxP('fx_mark_ring', G.H.x, G.H.y, { under: 1, loop: 1, life: S(6) }); { const t = T5a(), k2 = HH() * SC.depth(G.H.y); if (t) { t.rs('ym_E1', G.H.x, G.H.y, k2 * 1.3, { sy: 0.4, life: 5800, col: '#ffd468', mode: 'lighter', a: 0.8, fi: 0.05, fp: 2, spin: 0.01 }); t.ring(G.H.x, G.H.y, k2, 1.3, ATP, 900); t.part('PR3', G.H.x + k2 * 0.4, G.H.y - k2 * 1.8, k2 * 1.0, { life: 1400, mode: 'lighter', col: '#f4e8c8', a: 0.85, rise: -40, spin: 0.01, fi: 0.1 }); t.part('WI3', G.H.x, G.H.y - k2 * 1.6, k2 * 1.2, { life: 900, mode: 'lighter', col: '#f4e8c8', a: 0.8, rise: -30, grow: 0.3 }); } } if (++OWL.n >= 3) { OWL.st = 'off'; OWL.an = 'ow_fly'; OWL.t0 = G.t; } } }
    else if (OWL.st === 'off') { OWL.x += OWL.face * 6; OWL.y -= 4; if (OWL.t > 120) OWL.on = 0; } }
  const atMV = {
    combo: { go(e, m) { play(e, 'walk', true); }, cut(e, m) { toward(e); play(e, 'spear_combo'); m.c = 1; m.t0 = m.t; const c = AT.CL('at_spear_combo'); m.H = (c.evs || [3, 6, 9, 12]).map(i => AT.tAt('at_spear_combo', i)); m.L = AT.dur('at_spear_combo'); lane(e.x, e.y, e.x + e.face * kk(e) * 2.6, e.y, kk(e) * 0.5, m.H[0], '230,60,40'); },
      step(e, m) { const k = kk(e); if (!m.c) { if ((Math.abs(H.x - e.x) < k * 2.2 && Math.abs(H.y - e.y) < 34) || m.t > S(1.2) || walkTo(e, H.x - sgn(H.x - e.x) * k * 1.8, H.y, 3.0)) atMV.combo.cut(e, m); return false; }
        const q = m.t - m.t0, j = m.H.indexOf(q); if (j >= 0) { const p = AT.sock(e, 'spear_tip') || [e.x + e.face * k * 1.6, e.y - k * 0.6]; AT.fxP('fx_spear_thrust', p[0], p[1], { face: e.face }); if (B.thrustFx) B.thrustFx(p[0], p[1], k * (j === m.H.length - 1 ? 1.5 : 1.1), e.face, ['#ffd468', '#fffbe6', '#46381a']);   /* r3.616.0：槍刺光 */ const t = T5a(); if (t) { t.part('SL6', p[0] + e.face * k * 0.6, p[1], k * (j === m.H.length - 1 ? 2.6 : 1.8), { rot: e.face < 0 ? Math.PI : 0, life: 220, mode: 'lighter', col: '#ffd468', a: 0.95, sy: 0.6, fi: 0.02, grow: 0.15 }); t.pt('fire_ember', p[0], p[1], k, 3, { sp: 5 }); }
        if (inLane(e.x, e.y, e.x + e.face * k * 2.6, e.y, k * 0.6)) { const last = j === m.H.length - 1; hit(e, j === 3 ? 1.1 : 0.75); GX.blow(e.x, e.y, last ? 2.4 : 0.6, last ? 0.6 : 0, [e.face, 0]); } } return q >= m.L; } },
    lunge: { go(e, m) { toward(e); play(e, 'spear_lunge'); m.D0 = evT(AT, 'at_spear_lunge', 0); m.T = evT(AT, 'at_spear_lunge', 1); m.L = AT.dur('at_spear_lunge'); m.x0 = e.x; m.y0 = e.y; const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1, L = Math.min(d, kk(e) * 5);
        m.tx = e.x + dx / d * (L - kk(e) * 0.8); m.ty = e.y + dy / d * (L - kk(e) * 0.8) * 0.7; lane(e.x, e.y, m.tx + e.face * kk(e), m.ty, kk(e) * 0.6, m.T, '230,60,40'); },
      step(e, m) { if (m.t > m.D0 && m.t <= m.T) { const q = (m.t - m.D0) / (m.T - m.D0), nx = m.x0 + (m.tx - m.x0) * q, ny = m.y0 + (m.ty - m.y0) * q; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } if ((m.t & 3) === 0 && B.impactFx) B.impactFx(e.x - e.face * kk(e) * 0.6, e.y, 0.6, ['#ffd468', '#fffbe6', '#46381a']); if ((m.t & 1) === 0) { const t = T5a(); if (t) t.part('TH2', e.x - e.face * kk(e) * 0.9, e.y - kk(e) * 0.6, kk(e) * 2.4, { rot: Math.atan2(m.ty - m.y0, m.tx - m.x0), life: 260, mode: 'lighter', col: '#ffd468', a: 0.85, sy: 0.8, fi: 0.02, fl: e.face < 0 }); } }
        if (m.t === m.T) { const p = AT.sock(e, 'spear_tip') || [e.x + e.face * kk(e) * 1.6, e.y - kk(e) * 0.6]; AT.fxP('fx_spear_thrust', p[0], p[1], { face: e.face, k: 1.3 }); if (B.thrustFx) { B.thrustFx(p[0], p[1], kk(e) * 2.0, e.face, ['#ffd468', '#fffbe6', '#46381a']); B.coneFx(p[0], p[1], e.face, kk(e) * 0.6, ['#ffd468', '#fffbe6', '#46381a'], 0.7); }   /* r3.616.0：突進長刺＋破風 */ GX.cracks(p[0], e.y, 1.4, { P: ATP }); if (inLane(m.x0, m.y0, e.x + e.face * kk(e) * 1.5, e.y, kk(e) * 0.7)) { hit(e, 1.3); GX.blow(e.x, e.y, 3.2, 0.7, [m.tx - m.x0, m.ty - m.y0]); } } return m.t >= m.L; } },
    guard: { go(e, m) { toward(e); play(e, 'aegis_guard'); const c = AT.CL('at_aegis_guard'), lr = c.loop_range || [2, 6]; m.B0 = AT.tAt('at_aegis_guard', lr[0]); m.a0 = msTo(c, lr[0]); m.a1 = msTo(c, lr[1] + 1); m.L = m.B0 + S(1.8); },
      step(e, m) { e.guard = m.t >= m.B0 && m.t < m.L; if (e.guard && (m.t - m.B0) % 18 === 0 && B.T5 && B.T5() && B.T5().ep('MA1')) { const t = B.T5(), kb = kk(e), at = () => [e.x + e.face * kb * 0.35, e.y - kb * 0.6]; t.part('MA1', at()[0], at()[1], kb * 1.6, { life: 600, mode: 'lighter', col: '#ffd468', a: 0.55, at, fi: 0.25, fp: 1.4 }); }   /* r3.616.0：神盾護壁（金色結界跟著） */
        if (m.t < m.L) { if (m.t > m.B0 && e.at >= m.a1) e.at = m.a0 + (e.at - m.a1); return false; } e.guard = 0; if (!m.out) { m.out = 1; e.at = m.a1; m.E = m.t + Math.round((A.dur(AT.CL('at_aegis_guard')) - m.a1) / TK); } return m.t >= m.E; }, stop(e) { e.guard = 0; } },
    counter: { go(e, m) { toward(e); play(e, 'aegis_counter'); m.T = evT(AT, 'at_aegis_counter', 0); m.L = AT.dur('at_aegis_counter'); },
      step(e, m) { if (m.t === m.T) { const p = AT.sock(e, 'aegis_face') || [e.x + e.face * kk(e) * 0.8, e.y - kk(e) * 0.7]; AT.fxP('fx_aegis_block', p[0], p[1], { face: e.face }); if (B.coneFx) { B.coneFx(p[0], p[1], e.face, kk(e), ['#ffd468', '#fffbe6', '#46381a']); B.impactFx(e.x + e.face * kk(e) * 1.2, e.y, 1.0, ['#ffd468', '#fffbe6', '#46381a']); }   /* r3.616.0：盾擊衝波 */ GX.cracks(e.x + e.face * kk(e) * 1.2, e.y, 1.8, { P: ATP }); GX.flash(0.15); if (inCircle(e.x + e.face * kk(e) * 1.1, e.y, kk(e) * 1.1)) { hit(e, 1.0); GX.blow(e.x, e.y, 3.0, 1.0, [e.face, 0]); } } return m.t >= m.L; } },
    gaze: { go(e, m) { toward(e); play(e, 'aegis_gaze'); m.F = [6, 7, 8, 9].map(i => AT.tAt('at_aegis_gaze', i)); m.L = AT.dur('at_aegis_gaze'); G.UI.toast('神盾的凝視——背對她！'); },
      step(e, m) { if (m.F.includes(m.t)) { const p = AT.sock(e, 'aegis_face', 'at_aegis_gaze', m.F.indexOf(m.t) + 6) || [e.x, e.y - kk(e)]; AT.fxP('fx_aegis_gaze', p[0], p[1], { face: e.face, k: 1.2 }); if (B.coneFx) B.coneFx(p[0], p[1], e.face, kk(e) * 1.6, ['#9ad870', '#f0ffd8', '#1a2a10'], 0.8);   /* r3.616.0：石化凝視光錐（綠） */
          const facing = Math.sign(e.x - G.H.x) === Math.sign(G.H.face || 1); if (!m.done && facing && Math.hypot(G.H.x - e.x, G.H.y - e.y) < kk(e) * 8) { m.done = 1; G.H._stn = Math.max(G.H._stn || 0, 80); hit(e, 0.8); G.UI.toast('被神盾石化了！'); } } return m.t >= m.L; } },
    owl: { go(e, m) { play(e, 'owl_scout'); m.T = evT(AT, 'at_owl_scout', 0); m.L = AT.dur('at_owl_scout'); },
      step(e, m) { if (m.t === m.T) { const p = AT.sock(e, 'shield_rim') || [e.x, e.y - kk(e)]; if (B.T5 && B.T5() && B.T5().ep('WI3')) B.T5().part('WI3', p[0], p[1], kk(e) * 1.4, { life: 520, mode: 'lighter', col: '#f4e8c8', a: 0.9, grow: 0.4 });   /* r3.616.0：貓頭鷹起飛羽毛 */ Object.assign(OWL, { on: 1, st: 'go', x: p[0], y: p[1], gy: e.y, face: e.face, an: 'ow_fly', t0: G.t, t: 0 }); } return m.t >= m.L; } },
    rain: { go(e, m) { play(e, 'spear_rain'); m.T = evT(AT, 'at_spear_rain', 0); m.L = AT.dur('at_spear_rain'); m.M = e.enc.v.marks.splice(0); for (const k of m.M) circle(k.x, k.y, kk(e) * 1.1, m.T + 26, '255,230,140'); },
      step(e, m) { if (m.t === m.T) for (const k of m.M) for (let i = 0; i < 3; i++) { const dx = i ? (i === 1 ? -1 : 1) * kk(e) * 0.45 : 0, dy = i ? 10 : 0, lf = 26 + i * 7; e.enc.v.prj.push({ x: k.x + dx, y: k.y + dy, t: 0, life: lf, main: !i }); if (B.lanceDrop) B.lanceDrop(k.x + dx, k.y + dy, ATP, lf); } return m.t >= m.L; } },   /* r3.616.0：光槍從天而降 */
    intro: { go(e, m) { play(e, 'entrance'); m.L = AT.dur('at_entrance'); m.P = evT(AT, 'at_entrance', 1); m.O = evT(AT, 'at_entrance', 2); },
      step(e, m) { if (m.t === m.P) Object.assign(OWL, { on: 1, st: 'perch', an: 'ow_land', t0: G.t, t: 0 }); if (OWL.on && OWL.st === 'perch') { const p = AT.sock(e, 'shield_rim') || [e.x, e.y - kk(e)]; OWL.x = p[0]; OWL.y = p[1]; OWL.gy = e.y; OWL.face = e.face; }
        if (m.t === m.O) { OWL.st = 'off'; OWL.an = 'ow_fly'; OWL.t0 = G.t; OWL.t = 0; } return m.t >= m.L; } },
    die: yieldMove(AT, 'yield') };
  B.reg('ol_athena', base(AT, '雅典娜', '智慧與戰爭的女神', 'b_ol_athena', { kit: { melee: { an: 'spear_combo', off: 1.1, r: 1.5, n: 2, part: 'TH1', w: 2.2, P: ['#e8c050', '#fff4c8', '#3a2a08'], m: 0.85 }, close: { an: 'walk', at: 0.2, max: 4.2, v: 30 }, burst: { name: '雅典娜　戰神槍舞！', seq: ['combo', 'lunge', 'combo'] } }, hpK: 26, atkK: 2.1, actors: [{ id: 'at', name: '雅典娜', size: 1.15, moves: [] }], mv: atMV,
    director(enc) { const v = enc.v, e = enc.units[0]; v.t++; if (enc.cd > 0) enc.cd--; AT.fxStep(); owlStep(enc);
      for (const p of v.prj) { p.t++; if (p.t === p.life) { AT.fxP('fx_light_spear', p.x, p.y, { k: p.main ? 1.3 : 0.9 }); const t = T5a(), k = kk(e); GX.cracks(p.x, p.y, p.main ? 2.2 : 1.3, { P: ATP }); if (t) { t.part('EX2', p.x, p.y - k * 0.5, k * (p.main ? 1.9 : 1.2), { life: 320, mode: 'lighter', col: '#ffe8a0', a: 0.85, grow: 0.5, fi: 0.02, spin: 0.01 }); t.scorch(p.x, p.y, k, p.main ? 1.1 : 0.7, ATP, 1500); } if (p.main) GX.flash(0.18); SC.shake = Math.max(SC.shake || 0, p.main ? 9 : 5);
        if (!v.rh && inCircle(p.x, p.y, kk(e) * 1.1)) { v.rh = 1; hit(e, 1.1); GX.blow(p.x, p.y, 1.6, 1.3); } p.dead = 1; } } if (!v.prj.length) v.rh = 0; v.prj = v.prj.filter(p => !p.dead);
      if (endChk(enc, e, 'die')) { OWL.on = 0; v.marks.length = 0; return; }
      if (!v.intro) { v.intro = 1; begin(e, 'intro'); enc.cd = S(0.4); return; }
      if (e.mv || enc.cd > 0 || e.st === 'hurt') return; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), k = kk(e); let L = d < k * 2.4 ? ['combo', 'combo', 'guard', 'lunge'] : ['lunge', 'lunge', 'combo'];
      if (v.marks.length >= 3 && !OWL.on) L = ['rain']; else if (!(v.owlCd > v.t) && !OWL.on) { L = ['owl']; v.owlCd = v.t + S(16); } else if (!(v.gzCd > v.t) && v.t > S(8)) { L = ['gaze']; v.gzCd = v.t + S(13); }
      begin(e, pick(L)); enc.cd = S(rndA(0.6, 1.1)); },
    drawUnder() { AT.fxDraw(true); }, drawOver() { AT.fxDraw(false); owlDraw(); }, drawSelf(e) { return !!AT.drawBody(e, 0.45); },
    /* 神盾格擋：正面打到 → 不受傷、盾擊反擊；背後照常 */
    onDamage(e, d) { if (!e.guard) return false; if (sgn(G.H.x - e.x) !== e.face) return false; e.hp = Math.min(e.hpMax, e.hp + d); const p = AT.sock(e, 'aegis_face') || [e.x + e.face * kk(e) * 0.6, e.y - kk(e) * 0.7]; AT.fxP('fx_aegis_block', p[0], p[1], { face: e.face });
      if (!e.enc.v.tipG) { e.enc.v.tipG = 1; G.UI.toast('神盾擋下了——繞到背後'); } e.guard = 0; end(e); begin(e, 'counter'); return false; },
    init(enc) { GX.pre(); const e = enc.units[0]; enc.name = '智慧與戰爭的女神　雅典娜'; e.face = 1; e.vh = 135; OWL.on = 0; enc.v = { t: 0, prj: [], marks: [], gzCd: S(10) }; },
    finish() { OWL.on = 0; GX.reset(); } }));

  /* ============================ 宙斯 ============================ */
  const ZS = kit('b_ol_zeus', 1.0), STORM = { on: 0 };
  /* r3.660.0：宙斯魄力：出手前手上聚雷；雷槍拖粗雷光、落地雷爆＋電紋＋焦痕；天雷改從上空劈下；雷踏地面放射電紋、擊飛加大 */
  const hand = e => ZS.sock(e, 'release') || [e.x + e.face * kk(e) * 0.6, e.y - kk(e) * 1.2];
  const chargeHand = (e, m, T) => GX.charge(() => (e.mv === m && m.t < T ? hand(e) : null), T + 2, kk(e) * 0.42);
  const boltHit = (x, y, k) => { GX.cracks(x, y, 1.8, { P: ['#ffd468', '#fffbe6', '#46381a'] }); const T = B.T5 && B.T5(); if (T) { T.part('P1_8', x, y - k * 0.3, k * 1.2, { life: 240, col: '#fff2c0', mode: 'lighter', a: 1, grow: 0.5, spin: 0.03 }); T.scorch(x, y, k, 0.9, ['#ffd468', '#fffbe6', '#46381a'], 1400); } GX.flash(0.22); SC.shake = Math.max(SC.shake || 0, 8); };
  const stormOn = on => { STORM.on = on; if (G.OL) G.OL.storm(!!on); };
  const zsMV = {
    /* r3.590.0：大招「天譴」：雷網依序落下——三道橫線 → 三道直線 → 交叉兩道（每波預兆 0.9 秒）；修羅以上最後追加一次金鷹俯衝。結束破綻 2 秒 */
    judge: { go(e, m) { play(e, 'storm_call'); B.kit.burstCue(e, '宙斯　天譴！'); m.cx = H.x; m.cy = H.y; m.w = 0; const R = HH() * 4.2, g = HH() * 1.3;
        m.W = [[-1, 0, 1].map(o => [m.cx - R, m.cy + o * g * 0.6, m.cx + R, m.cy + o * g * 0.6]), [-1, 0, 1].map(o => [m.cx + o * g * 1.3, m.cy - R * 0.6, m.cx + o * g * 1.3, m.cy + R * 0.6]),
          [[m.cx - R * 0.8, m.cy - R * 0.48, m.cx + R * 0.8, m.cy + R * 0.48], [m.cx - R * 0.8, m.cy + R * 0.48, m.cx + R * 0.8, m.cy - R * 0.48]]]; },
      step(e, m) { const W = S(0.9), G0 = S(0.4); for (let w = 0; w < 3; w++) { const t0 = S(0.4) + w * (W + G0);
          if (m.t === t0) { for (const L of m.W[w]) lane(...L, HH() * 0.45, W, '110,160,255'); if (w === 0) { play(e, 'sky_strike'); GX.darken(0.4, S(0.4) + 3 * (W + G0)); } }
          if (m.t === t0 + W) { const EL = EL5(); let h = 0; for (const L of m.W[w]) { for (let i = 0; i <= 4; i++) { const x = L[0] + (L[2] - L[0]) * i / 4, y = L[1] + (L[3] - L[1]) * i / 4; if (EL && EL.KIND && EL.on) EL.KIND.strike(null, {}, THP, x, y, HH() * SC.depth(y) * 0.7, 30, y, 0.6); } GX.line(L[0], L[1], L[2], L[3], { n: 'P1_4', th: HH() * 0.9, life: 300, P: ['#8fb8ff', '#f0f6ff', '#141c3a'] }); if (inLane(...L, HH() * 0.45)) h = 1; } GX.flash(0.3, '220,230,255'); SC.shake = 10; if (h) { hit(e, 1.0); GX.blow(H.x, H.y, 0, 1.0); } } }
        const end = S(0.4) + 3 * (W + G0); if (m.t === end) { if (e.enc.diff >= 3) e.enc.v.wantEagle = 1; else { B.kit.breach(e, 2.0); e.open = S(2.0); } } return m.t > end; } },
    bolt: { go(e, m) { toward(e); play(e, 'bolt_throw'); m.T = evT(ZS, 'zs_bolt_throw', 0); m.L = ZS.dur('zs_bolt_throw'); m.a = Math.atan2((H.y - e.y) / 0.6, H.x - e.x); lane(e.x, e.y, e.x + Math.cos(m.a) * kk(e) * 8, e.y + Math.sin(m.a) * kk(e) * 8 * 0.6, kk(e) * 0.4, m.T, '255,230,120'); chargeHand(e, m, m.T); },
      step(e, m) { if (m.t === m.T) zsBolt(e, m.a, 0); return m.t >= m.L; } },
    triple: { go(e, m) { toward(e); play(e, 'bolt_triple'); m.H = [0, 1, 2].map(j => evT(ZS, 'zs_bolt_triple', j)); m.L = ZS.dur('zs_bolt_triple'); m.a = Math.atan2((H.y - e.y) / 0.6, H.x - e.x); chargeHand(e, m, m.H[0]); },
      step(e, m) { const j = m.H.indexOf(m.t); if (j >= 0) zsBolt(e, m.a + [-0.22, 0, 0.22][j] * (e.face < 0 ? -1 : 1), 0); return m.t >= m.L; } },
    sky: { go(e, m) { play(e, 'sky_strike'); m.T = evT(ZS, 'zs_sky_strike', 1); m.L = ZS.dur('zs_sky_strike'); m.M = [[H.x, H.y]]; for (let i = 0; i < 2; i++) { const p = SC.snap(H.x + rndA(-1, 1) * kk(e) * 2.5, H.y + rndA(-1, 1) * 50, 'walk', 120); if (p) m.M.push(p); }
        for (const [x, y] of m.M) { circle(x, y, kk(e) * 1.1, m.T, '255,230,120'); ZS.fxP('fx_mark_cloud', x, y - kk(e) * 2.6, { k: 1.0 }); } },
      step(e, m) { if (m.t === m.T - 10) GX.darken(0.3, 22); if (m.t === m.T) { m.M.forEach(([x, y], i) => { GX.godBolt(x, y, 1.15, { fl: i ? 0 : 0.25, sh: 12, noEl: i > 0 }); if (inCircle(x, y, kk(e) * 1.1)) { hit(e, 1.3); GX.blow(x, y, 1.8, 1.2); }  }); } return m.t >= m.L; } },
    stomp: { go(e, m) { play(e, 'thunder_stomp'); m.T = evT(ZS, 'zs_thunder_stomp', 0); GX.charge(() => (e.mv === m && m.t < m.T ? [e.x, e.y - kk(e) * 0.2] : null), m.T + 2, kk(e) * 0.8, ['#8fb8ff', '#f0f6ff', '#141c3a']); m.L = ZS.dur('zs_thunder_stomp'); circle(e.x, e.y, kk(e) * 2.6, m.T, '255,230,120'); },
      step(e, m) { if (m.t === m.T) { if (B.stompFx && B.stompFx(e.x, e.y, 2.6, ['#ffd468', '#fffbe6', '#46381a'])) { B.inkFx('P1_3', e.x, e.y - kk(e) * 0.3, kk(e) * 2.4, ['#ffd468', '#fffbe6', '#46381a'], { life: 420, sy: 0.7 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; B.T5().pt('thunder_spark', e.x + Math.cos(a) * kk(e) * 1.8, e.y + Math.sin(a) * kk(e) * 0.6, kk(e), 4, { sp: 6 }); } } else ZS.fxP('fx_thunder_ring', e.x, e.y, { under: 1, k: 1.3 }); SC.shake = 8;   /* r3.618.0：雷霆踏地＝地裂＋落地電爆＋電火花 */ GX.cracks(e.x, e.y, 4.6, { P: ['#ffd468', '#fffbe6', '#46381a'], life: 2000 }); const T = B.T5 && B.T5(); if (T) T.later(6, () => GX.cracks(e.x + e.face * kk(e) * 1.2, e.y + 6, 3.0, { P: ['#8fb8ff', '#f0f6ff', '#141c3a'] })); GX.flash(0.3); SC.shake = 16;
        if (inCircle(e.x, e.y, kk(e) * 2.6)) { hit(e, 1.2); GX.blow(e.x, e.y, 3.2, 1.5); GX.charge(() => [H.x, H.y - HH() * 0.5], S(0.6), HH() * 0.45, ['#8fb8ff', '#f0f6ff', '#141c3a']); } } return m.t >= m.L; } },
    storm: { go(e, m) { play(e, 'storm_call'); m.T = evT(ZS, 'zs_storm_call', 0); m.L = ZS.dur('zs_storm_call'); m.P = [[e.x - 2.4 * kk(e), e.y + 24], [H.x, H.y], [e.x + 2.4 * kk(e), e.y + 24]]; for (const [x, y] of m.P) circle(x, y, kk(e) * 1.3, m.T, '255,230,120'); },   /* r3.661.1：三道巨雷（中間那道追主角），打中擊退＋震飛 */ step(e, m) { if (m.t < m.T && m.t % 6 === 0 && B.inkFx) B.inkFx('P1_9', e.x, e.y - kk(e) * 1.2, kk(e) * (1 + m.t / m.T * 1.5), ['#ffd468', '#fffbe6', '#46381a'], { life: 300 });   /* r3.618.0：聚雷 */
      if (m.t === 1) GX.darken(0.5, m.T + 12); if (m.t === m.T) { m.P.forEach(([x, y], i) => { GX.godBolt(x, y, 1.5, { fl: i === 1 ? 0.35 : 0, sh: 16, noEl: i !== 1 }); if (inCircle(x, y, kk(e) * 1.3)) { hit(e, 1.2); GX.blow(x, y, 2.2, 1.5); } }); if (B.roarFx) B.roarFx(e, ['#ffd468', '#fffbe6', '#46381a'], e.face); }   /* 召雷：三道天雷＋雷鳴 */
      if (m.t === m.T) { stormOn(1); SC.shake = 10; G.UI.banner('雷雲籠罩了競技場', '落雷變多了'); } return m.t >= m.L; } },
    /* 金鷹：變身 → 盤旋 → 俯衝 ×3 → 還原 */
    eagle: { go(e, m) { play(e, 'eagle_form'); m.ph = 'form'; m.L = ZS.dur('zs_eagle_form'); m.n = 0; },
      step(e, m) { const k = kk(e), v = e.enc.v;
        if (m.ph === 'form') { if (m.t >= m.L) { const p = ZS.sock(e, 'form_center', 'zs_eagle_form', ZS.CL('zs_eagle_form').f.length - 1) || [e.x, e.y - k * 1.6]; v.lift = e.y - p[1]; e.ea = 'ze_fly'; e.eat0 = G.t; m.ph = 'fly'; m.t1 = m.t; } return false; }
        if (m.ph === 'fly') { v.lift += (k * 2.0 - v.lift) * 0.06; walkTo(e, H.x - sgn(H.x - e.x) * k * 3.5, H.y, 4.5); if (m.t - m.t1 > S(1.1)) { toward(e); e.ea = 'ze_dive'; e.eat0 = G.t; m.ph = 'dive'; m.t1 = m.t; m.D0 = evT(ZS, 'ze_dive', 0); m.T = evT(ZS, 'ze_dive', 1); m.D = ZS.dur('ze_dive');
            m.x0 = e.x; m.y0 = e.y; m.l0 = v.lift; const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1; m.tx = e.x + dx / d * (d + k); m.ty = e.y + dy / d * (d + k) * 0.7; lane(e.x, e.y, m.tx, m.ty, k * 0.8, m.T, '255,220,120'); } return false; }
        if (m.ph === 'dive') { const q = m.t - m.t1; if (q > m.D0 && q <= m.T) { const r = (q - m.D0) / (m.T - m.D0), nx = m.x0 + (m.tx - m.x0) * r, ny = m.y0 + (m.ty - m.y0) * r; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } v.lift = m.l0 + (k * 0.5 - m.l0) * r; if (q % 3 === 0) ZS.fxP('fx_eagle_trail', e.x, e.y - v.lift, { face: e.face }); if (m.px != null && q % 3 === 0) GX.line(m.px, m.py, e.x, e.y - v.lift, { th: k * 0.6, life: 260, one: 1 }); if (q % 3 === 0) { m.px = e.x; m.py = e.y - v.lift; } }
          if (q === m.T) { m.px = null; boltHit(e.x, e.y, k); if (inLane(m.x0, m.y0, e.x, e.y, k * 0.9)) { hit(e, 1.35); GX.blow(e.x, e.y, 2.5, 0.8, [m.tx - m.x0, m.ty - m.y0]); } } if (q >= m.D) { if (++m.n >= 3) { e.ea = 'ze_return'; e.eat0 = G.t; m.ph = 'ret'; m.t1 = m.t; m.D = ZS.dur('ze_return'); const c = ZS.CL('ze_return'), o = c.sk && c.sk[c.f.length - 1] && c.sk[c.f.length - 1].feet; m.l0 = v.lift; m.lf = o ? o[1] * ZS.sS(e.y) : k * 0.8; }
            else { e.ea = 'ze_rise'; e.eat0 = G.t; m.ph = 'fly'; m.t1 = m.t - S(0.5); } } return false; }
        if (m.ph === 'ret') { const q = m.t - m.t1; v.lift = m.l0 + (m.lf - m.l0) * Math.min(1, q / (m.D * 0.6)); if (q >= m.D) { e.ea = null; v.lift = 0; return true; } return false; } return false; },
      stop(e) { e.ea = null; e.enc.v.lift = 0; } },
    intro: { go(e, m) { play(e, 'entrance'); m.T = evT(ZS, 'zs_entrance', 0); m.L = ZS.dur('zs_entrance'); }, step(e, m) { if (m.t === m.T) { GX.godBolt(e.x, e.y, 1.8, { fl: 0.6, sh: 18 }); GX.darken(0.35, S(0.8)); if (inCircle(e.x, e.y, kk(e) * 2.5)) GX.blow(e.x, e.y, 3.0, 1.0); } return m.t >= m.L; } },
    die: { go(e, m) { e.ea = null; e.enc.v.lift = 0; stormOn(0); yieldMove(ZS, 'laugh').go(e, m); }, step(e, m) { return yieldMove(ZS, 'laugh').step(e, m); } } };
  function zsBolt(e, a, z) { const p = ZS.sock(e, 'release') || [e.x + e.face * kk(e) * 0.6, e.y - kk(e) * 1.2]; const q = { e, x: p[0], y: e.y, z: e.y - p[1], vx: Math.cos(a) * 9, vy: Math.sin(a) * 9 * 0.6, t: 0, life: 80, m: 1.0, hitFx: 'fx_bolt_hit' }; e.enc.v.prj.push(q);
    if (B.T5 && B.T5() && B.T5().ep('SL6')) { const T = B.T5(), at = () => q.dead ? null : [q.x - q.vx * 2, q.y - q.z], r = Math.atan2(q.vy, q.vx), k = kk(e); T.part('SL6', q.x, q.y - q.z, k * 2.2, { rot: r, life: 1300, mode: 'lighter', col: '#ffd468', a: 1, at, sy: 0.6, fi: 0.02, fp: 6 }); T.part('SL6', q.x, q.y - q.z, k * 1.6, { rot: r, life: 1300, mode: 'lighter', col: '#ffffff', a: 0.8, at, sy: 0.35, fi: 0.02, fp: 6 }); T.part('P1_4', q.x, q.y - q.z, k * 2.4, { rot: r, life: 1300, mode: 'lighter', col: '#ffd468', a: 0.95, at, sy: 0.9, fi: 0.02, fp: 2 }); T.part('P1_7', q.x, q.y - q.z, k * 2.0, { rot: r, life: 1300, mode: 'lighter', col: '#fffbe6', a: 0.9, at, sy: 0.8, fi: 0.02, fp: 2, fl: 1 }); } }   /* r3.661.0：雷槍本體加 P1_4／P1_7 橫雷，跟著槍飛 */   /* r3.618.0：雷霆槍拖出金色電光 */
  B.reg('ol_zeus', base(ZS, '宙斯', '眾神之父', 'b_ol_zeus', { kit: { melee: { an: 'thunder_stomp', off: 0.6, r: 1.7, n: 1, part: 'TH1', w: 2.4, P: ['#8fb8ff', '#f0f6ff', '#141c3a'], m: 0.9, at0: 0.45, kb: 1.3 }, burst: { name: '宙斯　雷霆連擲！', seq: ['bolt', 'triple', 'bolt'] } }, hpK: 30, atkK: 2.2, actors: [{ id: 'zs', name: '宙斯', size: 1.6, moves: [] }], mv: zsMV,
    director(enc) { const v = enc.v, e = enc.units[0]; v.t++; if (enc.cd > 0) enc.cd--; ZS.fxStep(); const P0 = v.prj.slice(); prjStep(v, ZS.fxP);
      for (const p of P0) { const k = kk(e); if (!v.prj.includes(p)) { boltHit(p.x, p.y, k); if (inCircle(p.x, p.y, HH() * 0.5)) GX.blow(p.x - p.vx, p.y - p.vy, 2.0, 0.5, [p.vx, p.vy]); continue; }
      }   /* 雷槍消失處雷爆（雷光本體見 zsBolt） */
      if (e.st !== 'dead' && e.hp < e.hpMax * 0.5 && v.t % 10 === 0 && !e.ea) { const k = kk(e), a = Math.random() * 6.283; const x0 = e.x + Math.cos(a) * k * 0.45, y0 = e.y - k * (0.4 + Math.random() * 1.3); GX.line(x0, y0, x0 + Math.cos(a + 1.6) * k * 0.6, y0 + Math.sin(a + 1.6) * k * 0.6, { n: 'P1_7', th: k * 0.3, life: 180, one: 1 }); }   /* 半血以下身上常駐電弧 */
      if (STORM.on && v.t >= (v.thn || 0)) { v.thn = v.t + S(3 + Math.random() * 2); const V = SC.view(), x = SC.cam.x + (Math.random() - 0.5) * V.vw * 0.8, y0 = SC.cam.y - V.vh / 2; GX.line(x, y0, x + (Math.random() - 0.5) * 60, y0 + V.vh * (0.25 + Math.random() * 0.15), { n: Math.random() < 0.5 ? 'P1_2' : 'P1_1', life: 280, a: 0.75, P: ['#a8b8f0', '#f0f6ff', '#141c3a'] }); GX.flash(0.18, '210,220,255'); }   /* 暴雨：遠處雷閃 */
      if (endChk(enc, e, 'die')) return;
      if (!v.intro) { v.intro = 1; begin(e, 'intro'); enc.cd = S(0.4); return; }
      if (e.mv || enc.cd > 0 || e.st === 'hurt') return; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), k = kk(e); let L = d < k * 2.4 ? ['stomp', 'bolt', 'sky'] : ['bolt', 'triple', 'sky', 'bolt'];
      if (v.wantEagle) { v.wantEagle = 0; begin(e, 'eagle'); enc.cd = S(0.5); return; }
      if (v.t > S(14) && !(v.jgCd > v.t)) { v.jgCd = v.t + S(enc.diff >= 3 ? 26 : 32); begin(e, 'judge'); enc.cd = S(1.0); return; }   /* r3.590.0 天譴 */
      if (!STORM.on && e.hp < e.hpMax * 0.7) L = ['storm']; else if (!v.eg && e.hp < e.hpMax * 0.45) { v.eg = 1; v.egCd = v.t + S(22); L = ['eagle']; } else if (v.eg && v.egCd < v.t) { v.egCd = v.t + S(22); L = ['eagle']; }
      if (STORM.on && L[0] === 'bolt' && Math.random() < 0.4) L = ['sky']; begin(e, pick(L)); enc.cd = S(STORM.on ? rndA(0.5, 0.9) : rndA(0.8, 1.2)); },
    drawUnder() { ZS.fxDraw(true); },
    drawOver(enc) { const u = ZS.U(), c = ZS.CL('fx_bolt'); if (c) for (const p of enc.v.prj) { ctx.save(); ctx.translate(p.x, p.y - p.z); ctx.rotate(Math.atan2(p.vy, p.vx)); A.draw(u, A.frameAt(c, p.t * TK), 0, 0, ZS.sS(p.y), false, 1); ctx.restore(); } ZS.fxDraw(false);
      if (STORM.on) { const im = img('storm_' + (Math.floor(G.t * TK / 175) % 8)); if (im) { const { vw } = SC.view(), { vh } = SC.view(); ctx.drawImage(im, SC.cam.x - vw / 2, SC.cam.y - vh / 2, vw, vw * 192 / 1024); } } },
    drawSelf(e) { const v = e.enc.v; if (e.ea) { const c = ZS.CL(e.ea); if (!c) return true; const y = e.y - (v.lift || 0); ctx.save(); /* r3.596.0：拿掉頭目腳下的硬邊影子 */ ctx.restore();
        A.draw(ZS.U(), A.frameAt(c, (G.t - e.eat0) * TK), e.x, y, ZS.sS(e.y), e.face < 0, e.alpha); return true; } return !!ZS.drawBody(e, 0.5); },
    init(enc) { GX.pre(); const e = enc.units[0]; enc.name = '眾神之父　宙斯'; e.face = 1; e.vh = 180; stormOn(0); enc.v = { t: 0, prj: [], lift: 0 }; },
    finish(enc) { stormOn(0); GX.reset(); for (const u of enc.units) u.ea = null; } }));
  /* 離開 O05：暴雨、石台、貓頭鷹一律清掉 */
  const en0 = SC.enter.bind(SC); SC.enter = function () { STORM.on = 0; PL.on = 0; OWL.on = 0; return en0.apply(this, arguments); };

  /* ============================ 競技場挑戰 ============================ */
  const say = (who, text) => { const m = /^#(\w+)\|(.+)$/.exec(who); return m ? { who: m[2], pid: m[1], text } : { who, text }; }, nar = G.FN.nar;
  const PN = { shiro: '白丸', kuzuha: '葛葉', ibaraki: '茨木', hayate: '颯', shion: '汐音', yorimitsu: '源賴光', enno: '役小角', takemikazuchi: '建御雷' };
  const KM = { get shiro() { const f = G.SAVE.data.flags || {}; return f.ending === 'storm' && !f.endBreak ? '打贏神了。……小雪在的話，一定會嚇一跳。' : '打贏神了。……小雪，妳都看到了吧。'; },   /* 小雪在外傳一直跟在旁邊（暴雨結局除外）；原本寫成她留在神社 */
    kuzuha: '宙斯大人笑起來……好像普通的爺爺。', ibaraki: '雷是滿痛的。……我收回剛剛說他是普通老頭子的話。', hayate: '雷雲散了。雲海的那邊，可以看到好多座島。',
    shion: '雅典娜大人說「為了別人而揮的劍」……我好像有一點懂了。', yorimitsu: '神亦以武相交。此戰，無愧。', enno: '前鬼說下次要挑戰宙斯。後鬼已經在幫他寫遺書了。', takemikazuchi: '（與宙斯對視，兩人同時點頭）……雷神之間，不需要多說。' };
  const moment = () => { const L = ((G.PARTY && G.PARTY.list) || []).map(P => P.id).filter(i => KM[i]); return (L.length ? L : G.DOGHERE() ? ['shiro'] : []).map(i => say(PN[i], KM[i])); };
  const AR = [
    { id: 'ol_nemean_lion', nm: '涅墨亞獅子', at: 'gate', pre: () => G.LN('ol_nemean_lion.1'), post: () => G.LN('ol_nemean_lion.2') },
    { id: 'ol_sphinx', nm: '斯芬克斯', at: 'gate', pre: () => G.LN('ol_sphinx.1'), post: () => G.LN('ol_sphinx.2') },
    { id: 'ol_polyphemus', nm: '波呂斐摩斯', at: 'gate', pre: () => G.LN('ol_polyphemus.1'), post: () => G.LN('ol_polyphemus.2') },
    { id: 'ol_athena', nm: '雅典娜', at: 'gate', pre: () => [say('#ol_athena|雅典娜', '（走進競技場）接下來是我。'), say('#ol_athena_battle|雅典娜', '（放下頭盔的護頰）別手下留情。……我也不會。')],
      post: () => [say('#ol_athena|雅典娜', '（推起頭盔，槍尖點地，微笑）……很好。你的劍，是為了別人而揮的。')] },
    { id: 'ol_zeus', nm: '宙斯', at: 'center', pre: () => G.LN('ol_zeus.1'), mid: () => [say('#ol_zeus|宙斯', '（從閃光裡站起來。雷雲籠罩整個競技場）最後一個。'), say('#ol_zeus|宙斯', '讓我看看，凡人能走到多遠。')],
      post: () => [say('#ol_zeus_laugh|宙斯', '……哈。'), say('#ol_zeus_laugh|宙斯', '（仰頭大笑，拍大腿）哈哈哈哈！好！好久沒有這麼痛快了！'), say('#ol_zeus_laugh|宙斯', '（指著你）凡人的劍士。你贏了。……這座競技場，隨時歡迎你回來。')].concat(moment(), [say('#ol_athena|雅典娜', '謝謝你，東方的劍士。奧林匹斯的大門，永遠為你開著。')]) } ];
  const busy = () => (B.enc && !B.enc.done) || G.DLG.active() || SC.trans;
  function fight(i) { const c = AR[i]; if (busy()) return; const nd = SC.def.nodes, gt = [844, 400], ac = nd.arena_center || [830, 564];
    Promise.resolve(B.load(c.id)).then(() => { if (SC.id !== 'O05') return; G.DLG.start(c.pre(), () => { const p = c.at === 'center' ? ac : gt; const lv = Math.max(124, ((G.RPG && G.RPG.d().lv) || 1) + 3);
        const enc = B.start(c.id, { x: p[0], y: p[1], lv, onWin: () => { const f = F(); if ((f.ol_ar || 0) <= i) f.ol_ar = i + 1; let fin = false; if (i === 4 && !f.ol_end) { f.ol_end = true; fin = true; } G.SAVE.markDirty();
            G.STORY.later(50, () => G.DLG.start(c.post(), () => { if (fin) G.UI.banner('外傳　奧林匹斯的召喚　完', '競技場的頭目都可以自由重打'); else if (i < 4 && !f.ol_end) G.STORY.later(30, next); })); } });   /* r3.511.0：贏了直接在場上問要不要打下一場 */
        if (enc && c.mid) G.STORY.later(S(2.2), () => { if (B.enc === enc && !enc.done) G.DLG.start(c.mid()); }); }); }); }
  function next() { const f = F(), n = f.ol_ar || 0; if (busy() || SC.id !== 'O05' || f.ol_end || n > 4) return;
    G.DLG.start([...G.LN('253_ol_arena.1'), { choice: [{ label: '繼續：第 ' + (n + 1) + ' 戰　' + AR[n].nm, then: [{ do: () => G.STORY.later(10, () => fight(n)) }] }, { label: '先休息', then: [] }] }]); }
  function menu() { const f = F(), n = f.ol_ar || 0; if (busy()) return; const go = i => ({ do: () => G.STORY.later(10, () => fight(i)) });
    if (f.ol_end) { if (G.INKP && G.INKP.olympus) G.INKP.olympus(); return; }   /* r3.827.0：挑對手改成挑戰頁（451） */
    const i = Math.min(n, 4); G.DLG.start([nar('（挑戰者之門。第 ' + (i + 1) + ' 戰：' + AR[i].nm + '。）'), { choice: [{ label: '挑戰', then: [go(i)] }, { label: '再準備一下', then: [] }] }]); }
  /* 大門前的互動點 */
  /* r3.443.0：不再放「挑戰者之門」字牌 → 改跟神殿的雅典娜說話選挑戰（254 呼叫 G.OLAR.go：傳到競技場後開戰選單） */
  G.OLAR = { menu, go(i) { const run = () => (i === undefined ? menu() : fight(i)); if (SC.id === 'O05') return run(); SC.trans = { t: 0, to: 'O05', at: [700, 640] }; const w = n => setTimeout(() => { if (SC.id === 'O05' && !SC.trans && !busy()) run(); else if (n < 60) w(n + 1); }, 300); w(0); } };   /* STORY.later 換圖會清掉 → 用 setTimeout */

  /* ============================ 神殿 O04：神明待機 ============================ */
  /* r3.398.0：說話時自動換說話動作；T4.rise＝起身（t_rise → 站立 t_stand_talk，站位 1030,394） */
  /* r3.888.0：宙斯、雅典娜都是居民（跟本傳同一套）：宙斯坐在王座上，T4.rise＝起身（演出裡設成現在的 G.t），起身後站著；雅典娜在附近走動 */
  const T4 = { rise: 0, stand: 0 }, O4 = [{ m: 'O04', id: 'olzeus', u: 'n_ol_zeu', name: '宙斯', x: 1030, y: 394, sit: 'throne', face: 1, at: [1030, 452], tag: 0, ok: () => true },
    { m: 'O04', id: 'ol_athena', u: 'n_ol_ath', name: '雅典娜', x: 1134, y: 410, R: 170, face: -1, tag: () => !!G.FN.flags().ol_temple, main: () => !G.FN.flags().ol_arena, ok: () => true, run: () => G.OLA.athena() },
    { m: 'O04', id: 'olpriest', u: 'n_ol_priestess', name: '忒亞', x: 1215, y: 500, R: 300, ex: ['pray', 'pour'], ok: () => !!G.FN.flags().ol_temple, run: () => day('忒亞') }, { m: 'O04', id: 'olmuse', u: 'n_ol_muse', name: '卡利俄佩', x: 760, y: 560, R: 360, ex: ['play', 'write'], ok: () => !!G.FN.flags().ol_temple, run: () => day('卡利俄佩') }];   /* 女祭司、繆思女神：跟宙斯見過面以後，在神殿裡走動 */
  /* 神殿的衛兵：站崗 8 位（臺上、臺下左右對稱），另外 4 位在神殿裡走動；跟宙斯見過面以後才有 */
  { const gd9 = (id, u, x, y, o) => O4.push(Object.assign({ m: 'O04', id: 'olgd' + id, u, name: '神殿衛兵', pid: 'ol_guard', x, y, tag: 0, many: 1, ok: () => !!G.FN.flags().ol_temple }, o)), PS = { sit: 'idle', post: 1, noAct: 1 };
    [['spear', 115, 424], ['shield', 230, 438], ['heavy', 200, 560], ['spear', 350, 610]].forEach(([k, d, y], i) => [1, -1].forEach(s => gd9('p' + i + (s > 0 ? 'l' : 'r'), 'tk_gr_' + k, 1030 - s * d, y, Object.assign({ face: s }, PS))));
    [['scout', 560, 700], ['spear', 1180, 680], ['heavy', 900, 740], ['shield', 1420, 700]].forEach(([k, x, y], i) => gd9('w' + i, 'tk_gr_' + k, x, y, { R: 420 })); }
  const day = nm => { const d = G.AMB.dayLine(G.AMB.list.find(n => n.name === nm) || { name: nm }); if (d) G.DLG.start(d); };
  G.AMB.folk(() => G.AMB.roster(O4));
  G.AMB.folk(() => { const n = O4[0].n; if (SC.id !== 'O04' || !n) return; if (T4.stand && n.sit) { G.AMB.up(n); n._stay = 1; } else if (T4.rise && n.sit === 'throne') { G.AMB.up(n); G.AMB.sit(n, 'rise', 1); T4._r = G.t; } else if (n.sit === 'rise' && G.t - T4._r > A.dur(n.un.act.rise) / TK) { G.AMB.up(n); n._stay = 1; } });
  const en1 = SC.enter.bind(SC); SC.enter = function () { T4.rise = 0; T4.stand = 0; return en1.apply(this, arguments); };

  /* 半身像 */
  (function bn() { const D = G.DLG; if (!D || !D.BN) return G.WAIT(bn, 60); Object.assign(D.BN, { '米諾陶洛斯': 'ol_minotaur', '美杜莎': 'ol_medusa', '奇美拉': 'ol_chimera', '涅墨亞獅子': 'ol_nemean_lion', '斯芬克斯': 'ol_sphinx', '波呂斐摩斯': 'ol_polyphemus', '雅典娜': 'ol_athena', '宙斯': 'ol_zeus', '忒亞': 'ol_priestess', '卡利俄佩': 'ol_muse' }); })();
  if (G.GDB) for (const [id, nm] of [['ol_nemean_lion', '涅墨亞獅子'], ['ol_sphinx', '斯芬克斯'], ['ol_polyphemus', '波呂斐摩斯'], ['ol_athena', '雅典娜'], ['ol_zeus', '宙斯']]) G.GDB.L[id] = { map: 'O05', at: [830, 564], name: nm };
  G.OLA = { AR, fight, menu, STORM, PL, OWL, eyeAt, T4 };
}));

/* ■ 254_ol_story
 * 說明    : 第 1 場　神石：ol_stone_seen 後，在 E01 打倒希臘系怪物（ol_*）有 20% 掉神石（精英必掉），連續 8 隻沒掉必掉；計數 flags.ol_stone、保底 flags.ol_pity。
 *               第一次拿到有隊伍台詞；巨石調查顯示 n／12，第 6 顆起有「……再近一點。」。
 *           第 2 場　神石 12／12 時調查巨石 → 巨石裂開、光陣（ol_gate）。之後巨石處是金色光陣，點了前往 O04。
 *           第 3 場　第一次進 O04（ol_gate、未 ol_temple）：宙斯、雅典娜登場，重點時刻 J → ol_temple。說話的人自動換說話動作。
 *           第 4 場　找雅典娜出發：迷宮之門 O01／石像之庭 O02／火山谷 O03（252 的三波 → 頭目）。
 *           第 5 場　三處都平息後找雅典娜回報：宙斯起身（t_rise）→ ol_arena，打開雲之橋（O04 → O05）。
 *           第 6 場　競技場（253）：五連戰 → ol_end。
 *           任務頁：ol_m1～ol_m5（主線、第 16 組），步驟用 fn ＋ 本檔的互動點推進（Q.next）。
 *           雲之橋在 ol_arena 前鎖住；O01～O03 只能由雅典娜送過去。
 * 旗標    : ol_stone_seen → ol_stone（計數）→ ol_gate → ol_temple → ol_minotaur／ol_medusa／ol_chimera → ol_arena → ol_end
 * 依賴    : 53_quest、52_hub、05_dialog、249_ol_base、252_ol_field、253_ol_arena（G.OLA.T4）
 */
G.MOD(2360, '254_ol_story', (function () {
  'use strict';
  const Q = G.QST; if (!Q) return;
  const F = G.FN.flags, SC = G.SC, ctx = G.ctx;
  const say = G.FN.say, nar = G.FN.nar, 雅 = t => say('sz_athena', t);
  const PN = { shiro: '白丸', kuzuha: '葛葉', ibaraki: '茨木', hayate: '颯', shion: '汐音', yorimitsu: '源賴光', enno: '役小角', takemikazuchi: '建御雷' };
  const team = () => ((G.PARTY && G.PARTY.list) || []).map(P => P.id).filter(id => PN[id]);
  const any = t => { const L = team(); return say(L.length ? PN[L[0]] : G.DOGHERE() ? '白丸' : G.SOLOWHO(), t); };
  const moment = d => { const L = team().filter(i => d[i]); return (L.length ? L : G.DOGHERE() ? ['shiro'] : []).map(i => say(PN[i], d[i])); };
  const flag = k => ({ do: () => { F()[k] = true; G.SAVE.markDirty(); }, _flag: k });   /* r3.488.0：_flag＝測試跳章補旗標用 */
  const go = (to, at) => { SC.trans = { t: 0, to, at: at || null }; };
  const stones = () => F().ol_stone || 0, FIELD = ['ol_minotaur', 'ol_medusa', 'ol_chimera'], fieldN = () => FIELD.filter(k => F()[k]).length;
  const next = id => { if (Q.cur(id)) Q.next(id); };

  /* ---------- 章節（第 16 組） ---------- */
  const OLM = ['O04', 'O01', 'O02', 'O03', 'O05'];
  (function hn() { const HB = G.HUB; if (!HB || !HB.chName || !HB.maxCh) return G.WAIT(hn, 80);
    const c0 = HB.chName, o0 = HB.open, ids0 = HB.ids, f0 = HB.firstOf, ch0 = HB.chOf, m0 = HB.maxCh;
    HB.chName = c => c === 16 ? '外傳　奧林匹斯的召喚' : c0(c); HB.open = c => c === 16 ? !!F().ol_stone_seen : o0(c);
    HB.ids = c => c === 16 ? OLM.filter(i => i === 'O04' ? F().ol_gate : i === 'O05' ? F().ol_arena : F().ol_temple) : ids0(c); HB.firstOf = c => c === 16 ? 'O04' : f0(c);
    HB.chOf = id => OLM.includes(id) ? 16 : ch0(id); HB.maxCh = () => F().ol_stone_seen ? Math.max(16, m0()) : m0(); })();

  /* ---------- 任務 ---------- */
  const ATH = { map: 'O04', who: '雅典娜', at: [1134, 410] };   /* 三地、回報、競技場都找她 */
  Q.add({ id: 'ol_m1', ch: 16, main: true, after: 'vp_m1', need: () => !!F().ol_stone_seen, title: '石頭的聲音', desc: '無名之島沙灘中央的巨石，像在呼喚誰。', reward: { exp: 900, gold: 600 },
    steps: [{ t: 'fn', map: 'E01', spawnOk: 1, get text() { return stones() >= 6 ? '把神石放到沙灘中央的巨石旁邊' : '在無名之島找神石　' + stones() + '／6'; }, run() {}, aim: () => { const b = SC.def.nodes && SC.def.nodes.boulder || [1120, 710]; if (stones() >= 6) return { map: 'E01', at: b, label: '巨石' }; const h = HID.filter((o, i) => !((F().ol_hs || 0) & (1 << i))).sort((a, c) => Math.hypot(a[0] - G.H.x, a[1] - G.H.y) - Math.hypot(c[0] - G.H.x, c[1] - G.H.y))[0]; return h ? { map: 'E01', at: h, label: h[2] } : { map: 'E01', any: 1 }; } }] });
  Q.add({ id: 'ol_m2', ch: 16, main: true, after: 'ol_m1', title: '奧林匹斯', desc: '巨石裂開，裡面是發著金光的圓形陣。', reward: { exp: 900, gold: 600 },
    steps: [{ t: 'fn', map: 'O04', text: '走進光陣，前往奧林匹斯神殿', run() {}, aim: () => (SC.id === 'O04' ? { map: 'O04' } : { map: 'E01', at: SC.id === 'E01' && SC.def.nodes.boulder || [1120, 710], label: '金色的光陣' }) }] });
  Q.add({ id: 'ol_m3', ch: 16, main: true, after: 'ol_m2', title: '三地討伐', desc: '平息失控的怪物：迷宮之門、石像之庭、呂基亞火山谷。', reward: { exp: 1500, gold: 900 },
    steps: [{ t: 'fn', map: 'O04', get text() { return '平息三地　' + fieldN() + '／3'; }, run() {}, aim: () => { const d = FD.find(k => k[0] === SC.id && !F()[k[2]]); return d ? { map: d[0], any: 1 } : ATH; } }] });
  Q.add({ id: 'ol_m4', ch: 16, main: true, after: 'ol_m3', title: '回報', desc: '三處都平息了。回神殿告訴雅典娜。', reward: { exp: 900, gold: 600 },
    steps: [{ t: 'fn', map: 'O04', text: '回神殿向雅典娜回報', run() {}, aim: () => ATH }] });
  Q.add({ id: 'ol_m5', ch: 16, main: true, after: 'ol_m4', title: '眾神的競技場', desc: '從前，英雄們在那裡向眾神證明自己。', reward: { exp: 2000, gold: 1200 },
    steps: [{ t: 'fn', map: 'O05', get text() { return '競技場挑戰　' + Math.min(5, F().ol_ar || 0) + '／5'; }, run() {}, aim: () => (SC.id === 'O05' && G.BOSS.enc && !G.BOSS.enc.done ? { map: 'O05', any: 1 } : ATH) }] });
  /* r3.511.0：這條線的旗標寫在任務外面（巨石、神殿、雲之橋、競技場）→ 宣告每個任務完成時成立的旗標，給測試跳章補上 */
  { const SET = { ol_m1: ['ol_stone_seen', 'ol_stone=6', 'ol_gate'], ol_m2: ['ol_temple'], ol_m3: ['ol_minotaur', 'ol_medusa', 'ol_chimera'], ol_m4: ['ol_arena'], ol_m5: ['ol_ar=5', 'ol_end'] };
    for (const k in SET) if (Q.by[k]) Q.by[k].sets = SET[k]; }
  /* 旗標補推進（讀舊檔、測試選單直接給旗標時也會跟上） */
  function chk() { const f = F(); if (f.ol_gate) next('ol_m1'); if (f.ol_temple) next('ol_m2'); if (fieldN() >= 3) next('ol_m3'); if (f.ol_arena) next('ol_m4'); if (f.ol_end) next('ol_m5'); }
  setInterval(() => { try { if (!G.DLG.active()) chk(); } catch (x) {} }, 1500);

  /* ---------- 第 1 場　神石掉落 ---------- */
  /* 六顆神石：三顆打倒島上的怪物會掉，三顆藏在島上（ol_hs＝藏的拿了哪幾顆）；舊存檔已經撿到的算在前三顆 */
  const hidN = () => [1, 2, 4].filter(b => (F().ol_hs || 0) & b).length, dropN = () => (F().ol_dn === undefined ? Math.max(0, Math.min(3, stones() - hidN())) : F().ol_dn);
  const HID = [[238, 632, '海妖的巢', '（巨大的骨頭中間，鋪著海草和羽毛。最底下，有東西在發光。）', ['ol_siren', 'ol_harpy']], [372, 414, '破船裡', '（船艙裡堆著腐爛的木桶。一顆白色的小石頭，卡在船板縫裡。）', null], [1120, 372, '倒下的石像後面', '（石像的後腦勺裂了一個洞。洞裡，一顆小石頭亮著。）', ['ol_cyclops']]];
  function hideMark(i) { const h = HID[i]; const take = () => { const f = F(); f.ol_hs = (f.ol_hs || 0) | (1 << i); f.ol_stone = Math.min(6, stones() + 1); G.SAVE.markDirty(); G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'ol_hid' + i); SPK.push({ x: h[0], y: h[1] - 20, t: 0 }); G.UI.toast('找到神石　' + f.ol_stone + '／6'); };
    if (h[4] && G.MEV && G.MEV.fight) return G.DLG.start([nar(h[3])], () => G.MEV.fight(i === 0 ? '巢的主人回來了' : '石像後面有東西', [{ t: h[4], n: i === 0 ? 4 : 2 }], take)); G.DLG.start([nar(h[3])], take); }
  const DROPMAP = { E01: 1, O01: 1, O02: 1, O03: 1 };
  (function hk() { const ST = G.STORY; if (!ST || !ST.onKill) return G.WAIT(hk, 80); const k0 = ST.onKill.bind(ST); ST.onKill = function (e) { k0(e); try { drop(e); } catch (x) {} }; })();
  function drop(e) { const f = F(); if (!e || !/^ol_/.test(e.type || '') || !DROPMAP[SC.id] || !f.ol_stone_seen || f.ol_gate || stones() >= 6 || dropN() >= 3) return;
    f.ol_pity = (f.ol_pity || 0) + 1; if (!(e.elite || Math.random() < 0.2 || f.ol_pity >= 8)) return;   /* r3.435.0：3%／保底 40 → 20%／保底 8，精英必掉 */
    f.ol_pity = 0; f.ol_dn = dropN() + 1; f.ol_stone = stones() + 1; G.SAVE.markDirty(); SPK.push({ x: e.x, y: e.y - 20, t: 0 });
    G.UI.toast('撿到發著微光的白色小石頭——神石 ' + f.ol_stone + '／6');
    if (!f.ol_stone1) { f.ol_stone1 = true; G.STORY.later(40, () => G.DLG.start([any('這塊石頭……跟沙灘上那顆大石頭的聲音一樣。')])); } }
  const SPK = [];
  const dl0 = G.drawLoot; G.drawLoot = function () { const r = dl0.apply(this, arguments);
    for (const p of SPK) { p.t++; const a = Math.max(0, 1 - p.t / 70), y = p.y - p.t * 0.5; ctx.save(); ctx.globalAlpha = a; const g = ctx.createRadialGradient(p.x, y, 0, p.x, y, 18); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, y, 18, 0, 6.283); ctx.fill(); ctx.restore(); }
    for (let i = SPK.length - 1; i >= 0; i--) if (SPK[i].t > 70) SPK.splice(i, 1);
    if (SC.id === 'E01' && F().ol_gate) { const b = SC.def.nodes.boulder || [1120, 710], k = 1 + Math.sin(G.t * 0.06) * 0.08; ctx.save(); const g = ctx.createRadialGradient(b[0], b[1], 4, b[0], b[1], 90 * k);
      g.addColorStop(0, 'rgba(255,236,160,.85)'); g.addColorStop(0.6, 'rgba(255,214,110,.35)'); g.addColorStop(1, 'rgba(255,200,90,0)'); ctx.fillStyle = g; ctx.scale(1, 0.42); ctx.beginPath(); ctx.arc(b[0], b[1] / 0.42, 90 * k, 0, 6.283); ctx.fill(); ctx.restore(); }
    return r; };

  /* ---------- 第 1～2 場　巨石 ---------- */
  const VO = ['……聽得到嗎？', '我叫了很久。', '已經沒有人，抬頭看我們了。', '牢籠的鎖，一個一個鬆了。', '我走不開。所以……請你來。'];
  function boulder() { const f = F(), n = Math.min(6, stones()), p0 = f.ol_put || 0;
    if (f.ol_gate) { G.DLG.start([...G.LN('254_ol_story.1'), { choice: [{ label: '走進光裡', then: [{ do: () => go('O04', [270, 760]) }] }, { label: '留下', then: [] }] }]); return; }
    const L = []; for (let i = p0; i < n; i++) { L.push(nar('（把一顆神石放進凹槽。巨石亮了一下。）'), { do: () => { f.ol_put = i + 1; G.SAVE.markDirty(); } }); if (VO[i]) L.push(say('聲音', VO[i])); }
    if (n >= 6) { G.DLG.start(L.concat([...G.LN('254_ol_story.2'), any('……又被叫去神的地方了。我們是不是太好用了？'), flag('ol_gate')]), () => { SC.shake = 8; next('ol_m1'); G.UI.banner('巨石裂開了', '光陣通往奧林匹斯'); }); return; }
    if (!L.length) L.push(nar('（巨石上刻著看不懂的文字。底下有六個凹槽。）'), n ? nar('（還有凹槽是空的。）') : nar('（石頭裡傳來很微弱的聲音。）'));
    G.DLG.start(L); }
  (function hk() { const HB = G.HUB; if (!HB || !HB.marks) return G.WAIT(hk, 100); setInterval(() => { try {
      if (SC.id === 'E01' && F().vp_island && F().ol_stone_seen && !HB.marks.some(m => m.id === 'ol_boulder')) { const b = SC.def.nodes.boulder || [1120, 710]; HB.marks.push({ id: 'ol_boulder', x: b[0], y: b[1] - 10, get label() { return F().ol_gate ? '金色的光陣' : '沙灘中央的巨石'; }, kind: 'look', main: !F().ol_gate, run: boulder }); }
      if (SC.id === 'E01' && F().vp_island && F().ol_stone_seen && !F().ol_gate && stones() < 6) HID.forEach((h, i) => { const id = 'ol_hid' + i; if (!((F().ol_hs || 0) & (1 << i)) && !HB.marks.some(m => m.id === id)) HB.marks.push({ id, x: h[0], y: h[1], label: h[2], kind: 'look', objk: null, main: false, run: () => { if (!G.DLG.active()) hideMark(i); } }); });
    } catch (x) {} }, 700); })();

  /* ---------- 第 3 場　奧林匹斯神殿 ---------- */
  const J = { shiro: '神也會累。……我懂。', kuzuha: '好、好高……雲在腳下面……我不要往下看……', ibaraki: '眾神之父？看起來跟一般的老頭子差不多嘛。', hayate: '這裡的風，是從世界的每一個方向吹來的。',
    shion: '那位女神大人……眼睛好溫柔，可是拿著長槍的手，一點都沒有在抖。', yorimitsu: '（向宙斯一禮）異國之神。受託之事，必定完成。', enno: '前鬼想坐那個空的王座。我叫他坐了。……宙斯好像沒發現。', takemikazuchi: '……同樣是雷，我們的不太一樣。（宙斯看了你們這邊一眼）' };
  function temple() { G.CAMLOOK = { x: 1080, y: 420 };
    G.DLG.start(G.LN('254_ol_story.3').concat(moment(J), [
      ...G.LN('254_ol_story.4'), flag('ol_temple')]), () => { G.CAMLOOK = null; next('ol_m2'); G.UI.banner('迷宮之門・石像之庭・呂基亞火山谷', '找雅典娜出發'); }); }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id);
    if (id === 'O04') { SC.lock.portal = F().ol_arena ? null : '雲之橋還被雲封著。'; if (F().ol_gate && !F().ol_temple) G.STORY.later(50, () => { if (SC.id === 'O04' && !G.DLG.active()) temple(); }); } };

  /* ---------- 第 4～5 場　雅典娜 ---------- */
  const FD = [['O01', '克里特・迷宮之門', 'ol_minotaur'], ['O02', '石像之庭', 'ol_medusa'], ['O03', '呂基亞火山谷', 'ol_chimera']];
  /* r3.827.0：競技場對手、三處地方改到挑戰頁（451 IP.olympus），對話只留三個選項 */
  const trips = () => [{ label: F().ol_arena || F().ol_end ? '挑選對手' : '要去的地方', then: [{ do: () => G.STORY.later(2, () => G.INKP.olympus(!(F().ol_arena || F().ol_end))) }] }, { label: '兌換', then: [{ do: () => G.ITEMS && G.ITEMS.shopOL() }] }, { label: '離開', then: [] }];
  function report() { const T4 = G.OLA && G.OLA.T4; G.CAMLOOK = { x: 1080, y: 420 };
    G.DLG.start([...G.LN('254_ol_story.5'),
      { do: () => { if (T4) T4.rise = G.t; } }, ...G.LN('254_ol_story.6'), flag('ol_arena')], () => { G.CAMLOOK = null; SC.lock.portal = null; next('ol_m4'); G.UI.banner('雲之橋打開了', '左上的金環通往奧林匹斯競技場'); }); }
  const ATN = { name: '雅典娜' }; G.OLA.athena = () => athena(); function athena() { const f = F();
    if (f.ol_temple && fieldN() >= 3 && !f.ol_arena) { report(); return; }
    const d9 = Math.random() < 0.7 ? G.AMB.dayLine(ATN) : null;   /* 平常去找她：先聊幾句再問要去哪裡 */
    if (f.ol_end) { G.DLG.start([...(d9 || G.LN('254_ol_story.7')), { choice: trips() }]); return; }
    if (f.ol_arena) { G.DLG.start([...(d9 || G.LN('254_ol_story.8')), { choice: trips() }]); return; }
    G.DLG.start([雅(fieldN() ? '還剩 ' + (3 - fieldN()) + ' 處。要去哪裡？' : '三個地方，順序隨你們。要去哪裡？'), { choice: trips() }]); }

  /* 神殿裡的宙斯、雅典娜由 253 直接畫在原位：對話登場（59_stage）不要另外叫他們走出來 */
  const ds0 = G.DLG.start; G.DLG.start = function () { const r = ds0.apply(this, arguments); const ST = G.STAGE;
    if (SC.id === 'O04' && ST && ST.on) for (const o of ST.on.slice()) if (/^(宙斯|雅典娜)$/.test(o.name || '')) { ST.on = ST.on.filter(x => x !== o); const a = o.a; if (a) { if (a.anim || a.npc) G.NPC = G.NPC.filter(x => x !== a); else if (G.AMB) G.AMB.remove(a); } }
    return r; };
  G.OLS = { FD, go, any, chk, stones, boulder, athena, temple, report };
}));
