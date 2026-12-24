/* ==========================================================================
 * 檔案    : js/246_vp_dracula.js
 * 版本    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.824.0  (2026-12-21)　天下爭霸合戰：開戰前全部載好、夥伴可操作（本傳招式）、武將招式接劇情特效、普攻三段、合戰 QA 8 項、蒼真從標題進來看不到修正
 * 舊版    : r3.617  (2026-12-10)　頭目特效第三批：德古拉、洛基、命運三女神、素戔嗚、道摩補上每招特效；r3.824 合戰 QA 8 項（德古拉轉階、頭像點擊、輸入保留、頭像列固定、夥伴可操作、招式準備中、起手武將、集中目標）
 * 舊版    : r3.592.0  (2026-12-09)　頭目元素特效全面換新：火焰（含德古拉噴火）、落雷、地裂與重擊、水、毒、冰、風、咆哮環（共 76 種舊特效）
 * 舊版    : r3.590.0  (2026-12-09)　希臘八頭目、德古拉、蚩尤、鬼：普攻／近身／爆發；斯芬克斯新大招「沙漏崩落」、宙斯新大招「天譴」
 * 舊版    : r3.392.0  (2026-12-04)　新增：外傳二頭目「德古拉」（E06 王座廳，第 25 批素材）＋王座開場＋吊燈
 * 說明    : 王座：平時德古拉坐在王座上（坐姿待機，座位鎖在椅墊 (1448,404)）；開場＝坐姿召喚（第 8 格召喚陣）→ 起身（第 4 格後解除座位鎖）→ 走下臺階到 (1418,548) 開打。
 *           一段（>60%）貴族：血刃二連斬（第 5、9 格，劍尖位置出血刃）、地獄火（第 6～8 格三發扇形 −18°／0°／+18°，落地爆焰）、斗篷消失 → 背後現身接血刃。
 *           二段（60～30%）伯爵：加上蝙蝠化（穿過主角飛到另一側）、召喚騎士（最多 2 隻）、吸血（第 5～9 格循環；循環中被打＝中斷、播受擊）。
 *           三段（30%）：人形變身 16 格 → 真身。爪擊（第 5、7 格）、火焰吐息（第 6～11 格持續）、翼風（第 7 格推開）、俯衝（鎖定落點，第 13 格落地）、
 *              血月（第 9 格：全畫面血月＋落下一盞吊燈，先左後右；落地第 7 格造成傷害並變成障礙，留到離開王座廳）。
 *           戰敗：真身 death（最後四格跪姿人形）→ 人形 defeat 化灰 → 結束。
 * 素材    : a/p/bosses.json b_vp_dracula（dr_＝人形、dt_＝真身、fx_＝特效；每格 sk＝掛點相對腳底，乘格比例）、b_vp_props（吊燈，地圖像素）、a/vp/bloodmoon_*.webp
 * 介面    : G.VPD = { throne, refight, CH, SEAT, STAND }
 * 依賴    : 26_boss、245_vp_base（G.VP.hide／show 圖層）、226（OCC 排序）
 * ========================================================================== */
'use strict';
(function () {
  const B = G.BOSS; if (!B || !B.api) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM, F = () => G.SAVE.data.flags;
  const { play, circle, lane, inCircle, inLane, hit, S, sgn, begin, end, walkTo, TK, HH } = B.api, rndA = B.api.rnd;
  const UK = 'b_vp_dracula', PK = 'b_vp_props', U = () => A.get(UK), UP = () => A.get(PK), R = enc => enc.units[0], K = 0.3;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const SEAT = [1448, 404], STAND = [1418, 548], ARENA = [1150, 640], LOOK = { x: 1390, y: 470 };   /* 王座在畫面上方：開場時鏡頭看向王座 */
  const CL = n => { const u = U(); return u && u.act[n]; };
  const sS = y => HH() * SC.depth(y) / (400 * K);
  /* 時間：第 i 格（0 起）開始的格數；整段長度 */
  const msTo = (c, i) => { let s = 0; for (let k = 0; k < i && k < c.f.length; k++) s += c.f[k][6]; return s; };
  const tAt = (n, i) => { const c = CL(n); return c ? Math.max(1, Math.round(msTo(c, i) / TK)) : 30; };
  const dur = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; };
  const idxAt = (c, ms, loop) => { const n = c.f.length, tot = A.dur(c); let t = loop ? ms % tot : ms; if (t >= tot) return n - 1; for (let i = 0; i < n; i++) { t -= c.f[i][6]; if (t < 0) return i; } return n - 1; };
  const cn = (e, n) => e.actor + '_' + n;
  /* 掛點：目前動作、目前格 → 世界座標 */
  function sock(e, name, n, i) { n = n || cn(e, e.an); const c = CL(n); if (!c || !c.sk) return null; if (i === undefined) i = idxAt(c, e.at, e.aloop || c.loop);
    const o = c.sk[i] && c.sk[i][name]; if (!o) return null; const fs = c.f[i][8] || 1, s = sS(e.y); return [e.x + e.face * o[0] * fs * s, e.y + o[1] * fs * s]; }
  const fxP = (v, n, x, y, o) => { const f = Object.assign({ n, x, y, t: 0, face: 1, rot: 0, k: 1 }, o || {}), c = CL(n);
    if (B.fxNew && c && !f.old && B.fxNew(n, x, y, Math.max(...c.f.map(q => q[2] * (q[8] || 1))) * sS(y) * f.k * 0.8, f.face, Object.assign({}, f, { gy: y + Math.max(...c.f.map(q => (q[3] - q[5]) * (q[8] || 1))) * sS(y) * f.k * 0.92 }))) return f;   /* r3.592.0：元素特效換新版 */ v.fx.push(f); return f; };
  const IM = {}; const img = n => { let im = IM[n]; if (!im) { im = IM[n] = new Image(); im.src = 'a/vp/' + n + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  const toward = e => { e.face = sgn(H.x - e.x) || e.face; };

  /* ============================ 吊燈 ============================ */
  const CHD = { L: { floor: [559, 632], top: [559, -8], poly: [[448, 619], [481, 597], [637, 598], [672, 622], [637, 633], [481, 634]] },
    R: { floor: [1076, 648], top: [1076, -12], poly: [[959, 635], [993, 613], [1159, 614], [1195, 638], [1159, 649], [993, 650]] } };
  const CH = { L: { st: 'hang', t: 0 }, R: { st: 'hang', t: 0 } }; let OBS = [];
  function chReset() { for (const k in CH) { CH[k].st = 'hang'; CH[k].t = 0; } const d = G.D && G.D.scenes && G.D.scenes.E06; if (d) d.obstacles = d.obstacles.filter(o => !OBS.includes(o)); OBS = [];
    if (G.VP) for (const k of ['L', 'R']) G.VP.show('E06', 'chandelier_' + k + '_shadow'); }
  function chDrop(e) { const k = ['L', 'R'].find(s => CH[s].st === 'hang'); if (!k) return null; const c = CH[k]; c.st = 'fall'; c.t = 0; c.e = e; c.hit = 0;
    if (G.VP) G.VP.hide('E06', 'chandelier_' + k + '_shadow'); const u = UP(), imp = u ? Math.round(msTo(u.act[k + '_fall'], 6) / TK) : 54; circle(CHD[k].floor[0], CHD[k].floor[1], 120, imp, '220,40,40'); return k; }
  function chStep() { const u = UP(); if (!u) return; for (const k of ['L', 'R']) { const c = CH[k]; if (c.st !== 'fall') continue; c.t++; const fc = u.act[k + '_fall'], imp = Math.round(msTo(fc, 6) / TK);
      if (c.t === imp && !c.hit) { c.hit = 1; const [fx, fy] = CHD[k].floor; SC.shake = Math.max(SC.shake || 0, 9); if (c.e && inCircle(fx, fy, 120)) hit(c.e, 1.5);
        const P = CHD[k].poly.map(p => p.slice()); const d = G.D.scenes.E06; d.obstacles.push(P); OBS.push(P);
        if (G.inPoly(G.H.x, G.H.y, P)) { const p = SC.snap(G.H.x, G.H.y + 60, 'walk', 260); if (p) { G.H.x = p[0]; G.H.y = p[1]; } } }
      if (c.t >= Math.round(A.dur(fc) / TK)) { c.st = 'wreck'; c.e = null; } } }
  const chOn = () => SC.id === 'E06' && !!UP();
  /* 懸掛（畫在角色上方，取代原吊燈層）、墜落（角色上方）、殘骸（依地面 y 排序） */
  function chDrawTop() { if (!chOn()) return; const u = UP(); if (G.VP) { G.VP.hide('E06', 'chandelier_L'); G.VP.hide('E06', 'chandelier_R'); }
    for (const k of ['L', 'R']) { const c = CH[k]; if (c.st === 'hang') { const fc = u.act[k + '_hang']; A.draw(u, A.frameAt(fc, G.t * TK + (k === 'R' ? 600 : 0)), CHD[k].top[0], CHD[k].top[1], 1, false, 1); }
      else if (c.st === 'fall') { const fc = u.act[k + '_fall']; A.draw(u, A.frameAt(fc, c.t * TK), CHD[k].floor[0], CHD[k].floor[1], 1, false, 1); } } }
  (function hkO() { const O = G.OCC; if (!O || !O.add) return setTimeout(hkO, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); if (SC.id !== 'E06') return; if (!UP()) { A.load(PK); return; } const u = UP();
      for (const k of ['L', 'R']) if (CH[k].st === 'wreck') L.push({ y: CHD[k].floor[1], oc: { fn: () => A.draw(u, u.act[k + '_wreck'].f[0], CHD[k].floor[0], CHD[k].floor[1], 1, false, 1) } });
      if (TH.vis()) L.push({ y: TH.y || SEAT[1] + 40, oc: { fn: thDraw } }); }; })();
  const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); try { chDrawTop(); } catch (x) {} return r; };
  const en0 = SC.enter.bind(SC); SC.enter = function (id) { if (SC.id === 'E06') G.CAMLOOK = null; chReset(); TH.st = 'seat'; TH.t0 = G.t; TH.gone = false; if (G.VP) { G.VP.show('E06', 'chandelier_L'); G.VP.show('E06', 'chandelier_R'); } return en0.apply(this, arguments); };

  /* ============================ 王座（開場） ============================ */
  /* st：seat（坐姿待機）、summon（坐姿召喚）、rise（起身）、walk（走下臺階）；gone＝本次進場已打完 */
  const TH = { st: 'seat', t0: 0, gone: false, ax: SEAT[0], ay: SEAT[1] + 40, y: SEAT[1] + 40, cb: null, ev: null,
    vis: () => SC.id === 'E06' && !TH.gone && !(B.enc && B.enc.id === 'vp_dracula') && !!U() };
  function thClip() { return TH.st === 'seat' ? 'dr_throne_idle' : TH.st === 'summon' ? 'dr_throne_summon' : TH.st === 'rise' ? 'dr_throne_rise' : 'dr_walk'; }
  function thStep() { if (!TH.vis()) return; const n = thClip(), c = CL(n); if (!c) return; const t = G.t - TH.t0, ms = t * TK;
    if (TH.st === 'summon') { if (t === tAt(n, 7) && TH.ev) TH.ev(); if (ms >= A.dur(c)) { TH.st = 'seatwait'; } }
    if (TH.st === 'rise' && ms >= A.dur(c)) { TH.st = 'walk'; TH.t0 = G.t; TH.wx = TH.ax; TH.wy = TH.ay; }
    if (TH.st === 'walk') { const q = Math.min(1, t / 50); TH.ax = TH.wx + (STAND[0] - TH.wx) * q; TH.ay = TH.wy + (STAND[1] - TH.wy) * q; TH.y = TH.ay; if (q >= 1) { TH.st = 'done'; const cb = TH.cb; TH.cb = null; if (cb) cb(); } } }
  function thDraw() { const u = U(); if (!u) return; const st = TH.st === 'seatwait' ? 'summon' : TH.st === 'done' ? 'walk' : TH.st; const n = st === 'seat' ? 'dr_throne_idle' : st === 'summon' ? 'dr_throne_summon' : st === 'rise' ? 'dr_throne_rise' : st === 'walk' && TH.st === 'done' ? 'dr_idle' : 'dr_walk';
    const c = CL(n); if (!c) return; const ms = TH.st === 'seatwait' ? A.dur(c) - 1 : (G.t - TH.t0) * TK, i = idxAt(c, ms, c.loop), fr = c.f[i], s = sS(SEAT[1] + 40);
    const lock = n === 'dr_throne_idle' || n === 'dr_throne_summon' || (n === 'dr_throne_rise' && i <= 3);
    if (lock && c.sk[i] && c.sk[i].seat) { const o = c.sk[i].seat, fs = fr[8] || 1; TH.ax = SEAT[0] + o[0] * fs * s; TH.ay = SEAT[1] - o[1] * fs * s; TH.y = TH.ay + 30; }   /* 朝左：鏡像後座位點對到椅墊 */
    A.draw(u, fr, TH.ax, TH.ay, s, true, 1); }
  (function hkH() { if (!G.heroStep) return setTimeout(hkH, 60); const hs0 = G.heroStep; G.heroStep = function () { try { thStep(); } catch (x) {} return hs0.apply(this, arguments); }; })();
  /* 開場：召喚（第 8 格叫出 onSummon）→ 等 waitFn 成立 → 起身 → 走下臺階 → 開打 */
  TH.summon = (onSummon, cb) => { TH.st = 'summon'; TH.t0 = G.t; TH.ev = onSummon; TH.cb0 = cb; const c = CL('dr_throne_summon'); setTimeout(() => cb && cb(), c ? A.dur(c) + 50 : 1500); };
  TH.rise = cb => { TH.st = 'rise'; TH.t0 = G.t; TH.cb = cb; };
  /* 開場召喚陣（頭目戰外也要畫：地面層） */
  const SIG = TH.sig = [];
  const dl0 = G.drawLoot; G.drawLoot = function () { const u = U(), c = CL('fx_summon_sigil'); if (u && c && SC.id === 'E06') for (const g of SIG) A.draw(u, A.frameAt(c, (G.t - g.t0) * TK), g.x, g.y, sS(g.y), false, 1);
    for (let i = SIG.length - 1; i >= 0; i--) if (!c || (G.t - SIG[i].t0) * TK > A.dur(c)) SIG.splice(i, 1); return dl0.apply(this, arguments); };

  /* ============================ 招式 ============================ */
  const MV = {
    /* 血刃：逼近 → 二連斬（第 5、9 格；劍尖出血刃，繪製倍率 1.4） */
    blade: { go(e, m) { m.ap = !e.enc.v.nowalk; e.enc.v.nowalk = 0; if (m.ap) play(e, 'walk', true); else MV.blade.cut(e, m); },
      cut(e, m) { toward(e); play(e, 'blood_blade'); m.c = 1; m.t0 = m.t; const ev = CL('dr_blood_blade').evs; m.H = ev.map(i => tAt('dr_blood_blade', i)); m.L = dur('dr_blood_blade');
        m.cx = e.x + e.face * HH() * 1.0; m.cy = e.y; circle(m.cx, m.cy, HH() * 1.15, m.H[0], '230,40,60'); },
      step(e, m) { if (!m.c) { const near = Math.abs(H.x - e.x) < HH() * 1.4 && Math.abs(H.y - e.y) < 30; if (near || m.t > S(1.4) || walkTo(e, H.x - sgn(H.x - e.x) * HH() * 1.1, H.y, 2.8)) MV.blade.cut(e, m); return false; }
        const k = m.t - m.t0; if (m.H.includes(k)) { const i = CL('dr_blood_blade').evs[m.H.indexOf(k)], p = sock(e, 'tip', 'dr_blood_blade', i) || [m.cx, e.y - HH()];
          fxP(e.enc.v, 'fx_blood_arc', p[0], p[1], { face: e.face }); if (inCircle(m.cx, m.cy, HH() * 1.15)) hit(e, 1.0); }
        return k >= m.L; } },
    /* 地獄火：第 6～8 格各一發，扇角 −18°／0°／+18° */
    hellfire: { go(e, m) { toward(e); play(e, 'hellfire'); const c = CL('dr_hellfire'); m.H = c.evs.map(i => tAt('dr_hellfire', i)); m.L = dur('dr_hellfire'); m.a0 = Math.atan2((H.y - e.y) * 1.6, H.x - e.x);
        for (const d of [-18, 0, 18]) { const a = m.a0 + d * Math.PI / 180, L = HH() * 7; lane(e.x, e.y, e.x + Math.cos(a) * L, e.y + Math.sin(a) * L / 1.6, HH() * 0.4, m.H[0], '240,110,40'); } },
      step(e, m) { const j = m.H.indexOf(m.t); if (j >= 0) { const i = CL('dr_hellfire').evs[j], p = sock(e, 'rel', 'dr_hellfire', i) || [e.x + e.face * HH() * 0.5, e.y - HH()], a = m.a0 + [-18, 0, 18][j] * Math.PI / 180;
          e.enc.v.prj.push({ k: 'fire', e, x: p[0], y: e.y, z: e.y - p[1], vx: Math.cos(a) * 6.5, vy: Math.sin(a) * 6.5 / 1.6, t: 0, life: Math.round(HH() * 7 / 6.5) }); }
        return m.t >= m.L; } },
    /* 斗篷消失 → 主角背後現身 → 接血刃 */
    vanish: { go(e, m) { play(e, 'cape_vanish'); m.A = dur('dr_cape_vanish'); m.M = tAt('dr_cape_vanish', 3); m.W = m.A + S(0.45); },
      step(e, m) { const v = e.enc.v; if (m.t === m.M) { fxP(v, 'fx_red_mist', e.x, e.y - HH() * 0.6, { k: 0.8 }); if (B.smokeFx) { B.smokeFx(e.x, e.y, HH() * SC.depth(e.y) * 1.2, ['#c8203a', '#ffc8d0', '#1a0408']); B.inkFx('DV4', e.x, e.y - HH() * 0.6, HH() * 1.6, ['#c8203a', '#ffc8d0', '#1a0408'], { life: 380 }); } }   /* r3.617.0：化血霧消失 */
        if (m.t === m.A) { e.hid = 1; const sd = H.face ? -H.face : (Math.random() < 0.5 ? -1 : 1), p = SC.snap(H.x + sd * HH() * 1.3, H.y, 'walk', 160) || [H.x + sd * HH() * 1.3, H.y]; e.x = p[0]; e.y = p[1]; toward(e); }
        if (m.t === m.W) { e.hid = 0; toward(e); play(e, 'cape_appear'); fxP(v, 'fx_red_mist', e.x, e.y - HH() * 0.6, { k: 0.8 }); if (B.smokeFx) B.smokeFx(e.x, e.y, HH() * SC.depth(e.y) * 1.2, ['#c8203a', '#ffc8d0', '#1a0408']);   /* 背後現身 */ m.E = m.W + dur('dr_cape_appear'); }
        if (m.E && m.t >= m.E) { v.next = 'blade'; v.nowalk = 1; return true; } return false; }, stop(e) { e.hid = 0; } },
    /* 蝙蝠化：to_bats 末格 → 蝙蝠群穿過主角飛到另一側 → from_bats */
    bats: { go(e, m) { play(e, 'to_bats'); m.A = dur('dr_to_bats'); },
      step(e, m) { const v = e.enc.v;
        if (m.t === m.A) { e.hid = 1; const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1, L = d + HH() * 2.6; let x1 = e.x + dx / d * L, y1 = e.y + dy / d * L; const p = SC.snap(x1, y1, 'walk', 260); if (p) [x1, y1] = p;
          v.swarm = { x: e.x, y: e.y, x0: e.x, y0: e.y, x1, y1, t: 0, n: 48, hit: 0 }; if (B.inkFx) B.inkFx('DV4', e.x, e.y - HH() * 0.7, HH() * 1.8, ['#c8203a', '#ffc8d0', '#1a0408'], { life: 400 });   /* r3.617.0：炸散成蝙蝠 */ lane(e.x, e.y, x1, y1, HH() * 0.55, 10, '200,40,60'); m.B = m.t + 48; }
        if (v.swarm && m.B && m.t < m.B) { const s = v.swarm; s.t++; const q = s.t / s.n; s.x = s.x0 + (s.x1 - s.x0) * q; s.y = s.y0 + (s.y1 - s.y0) * q; e.x = s.x; e.y = s.y; if (s.t % 4 === 0 && B.inkFx) B.inkFx('BD4', s.x - (s.x1 - s.x0) / s.n * 6, s.y - HH() * 0.7, HH() * 1.5, ['#c8203a', '#ffc8d0', '#1a0408'], { f: s.x1 < s.x0 ? -1 : 1, life: 420, a: 0.75, grow: 0.2 });   /* 蝙蝠群拖出血色暗流 */ if (!s.hit && inCircle(s.x, s.y, HH() * 0.7)) s.hit = hit(e, 0.8) || 1; }
        if (m.B && m.t === m.B) { v.swarm = null; e.hid = 0; toward(e); play(e, 'from_bats'); if (B.inkFx) B.inkFx('DV4', e.x, e.y - HH() * 0.7, HH() * 1.8, ['#c8203a', '#ffc8d0', '#1a0408'], { life: 400 }); m.E = m.B + dur('dr_from_bats'); }
        return m.E && m.t >= m.E; }, stop(e) { e.hid = 0; e.enc.v.swarm = null; } },
    /* 召喚：第 8 格在主角兩側出召喚陣 → 吸血鬼騎士 */
    summon: { go(e, m) { toward(e); play(e, 'summon'); m.T = tAt('dr_summon', 7); m.L = dur('dr_summon'); },
      step(e, m) { if (m.t === m.T) { const v = e.enc.v; for (const sd of [-1, 1]) { const p = SC.snap(H.x + sd * HH() * 2.6, H.y + rndA(-20, 20), 'walk', 200); if (!p) continue; fxP(v, 'fx_summon_sigil', p[0], p[1], { under: 1 });
          const k = G.spawnOni(p[0], p[1], 24, e.lv, 'vp_knight'); if (k) k.vpSum = 1; } } return m.t >= m.L; } },
    /* 吸血：第 5～9 格循環（約 2.5 秒）；每 0.5 秒扣主角血、德古拉回血；循環中被打＝中斷 */
    drain: { go(e, m) { toward(e); play(e, 'drain'); const c = CL('dr_drain'); m.a0 = msTo(c, c.lr[0]); m.a1 = msTo(c, c.lr[1] + 1); m.L = S(2.5); m.ch = 0; },
      step(e, m) { if (!m.ch && e.at >= m.a0 && !m.done) { m.ch = 1; m.c0 = m.t; }
        if (m.ch) { if (e.at >= m.a1) e.at = m.a0 + (e.at - m.a1); const k = m.t - m.c0;
          if (k % 8 === 0 && B.streamFx) { const p = sock(e, 'palm') || [e.x + e.face * HH() * 0.5, e.y - HH() * 0.9]; B.streamFx(G.H.x, G.H.y - HH() * 0.6, p[0], p[1], ['#c8203a', '#ffc8d0', '#1a0408']); if (k % 24 === 0) B.inkFx('DV7', e.x, e.y - HH() * 0.8, HH() * 1.2, ['#c8203a', '#ffc8d0', '#1a0408'], { life: 500, rise: 30 }); }   /* r3.617.0：血絲從主角流向掌心＋回血光點 */
          if (k % 30 === 15) { if (Math.hypot(H.x - e.x, H.y - e.y) < HH() * 6 && hit(e, 0.3)) { const g = Math.round(e.hpMax * 0.012); e.hp = Math.min(e.hpMax, e.hp + g); G.NUMS.push({ x: e.x, y: e.y - HH() * 1.4, v: '+' + g, gold: true, t: 0 }); } }
          if (k >= m.L) { m.ch = 0; m.done = 1; e.at = m.a1; m.E = m.t + Math.round((A.dur(CL('dr_drain')) - m.a1) / TK); } return false; }
        return m.E && m.t >= m.E; } },
    /* 變身：人形 16 格 → 真身 */
    transform: { go(e, m) { play(e, 'transform'); m.L = dur('dr_transform'); SC.shake = 6; },
      step(e, m) { if (m.t === Math.round(m.L * 0.5)) SC.shake = 10; if (m.t >= m.L) { const v = e.enc.v; e.actor = 'dt'; e.size = 3; e.ratio = 3; e.vh = 360; v.ph = 3; v.tf = 2; G.UI.banner('德古拉　真身', '翼風會推開、俯衝會鎖定落點、血月會讓吊燈落下'); return true; } return false; } },
    /* 爪擊：逼近 → 第 5、7 格 */
    claw: { go(e, m) { play(e, 'walk', true); },
      cut(e, m) { toward(e); play(e, 'claw_swipe'); m.c = 1; m.t0 = m.t; m.H = CL('dt_claw_swipe').evs.map(i => tAt('dt_claw_swipe', i)); m.L = dur('dt_claw_swipe'); m.cx = e.x + e.face * HH() * 1.5; m.cy = e.y; circle(m.cx, m.cy, HH() * 1.7, m.H[0], '230,40,60'); },
      step(e, m) { if (!m.c) { const near = Math.abs(H.x - e.x) < HH() * 2.4 && Math.abs(H.y - e.y) < 40; if (near || m.t > S(1.6) || walkTo(e, H.x - sgn(H.x - e.x) * HH() * 1.8, H.y, 2.4)) MV.claw.cut(e, m); return false; }
        const k = m.t - m.t0; if (m.H.includes(k) && B.clawFx) B.clawFx(m.cx, m.cy - HH() * 0.8, HH() * 2.2, m.H.indexOf(k) % 2 ? -e.face : e.face, ['#c8203a', '#ffc8d0', '#1a0408'], m.H.indexOf(k) % 2 ? 'CL8' : 'CL2');   /* r3.617.0：巨爪撕裂 */
        if (m.H.includes(k) && inCircle(m.cx, m.cy, HH() * 1.7)) hit(e, 1.25); if (m.H[0] === k) SC.shake = 4; return k >= m.L; } },
    /* 火焰吐息：第 6～11 格從嘴部持續（約 2 秒），地面直線判定 */
    breath: { go(e, m) { toward(e); play(e, 'fire_breath'); const c = CL('dt_fire_breath'); m.a0 = msTo(c, c.lr[0]); m.a1 = msTo(c, c.lr[1] + 1); m.x0 = e.x + e.face * HH() * 0.9; m.x1 = e.x + e.face * HH() * 7; m.y = e.y;
        lane(m.x0, m.y, m.x1, m.y, HH() * 0.75, Math.round(m.a0 / TK), '240,100,30'); m.L = S(2); },
      step(e, m) { if (!m.on && e.at >= m.a0 && !m.done) { m.on = 1; m.c0 = m.t; m.nb = B.fxNew && B.fxNew('fx_fire_breath', m.x0, m.y, HH() * SC.depth(m.y) * 6.8, e.face, { life: m.L }); }   /* r3.592.0：噴火換新版（地面火舌一路燒過去） */
        if (m.on && m.nb && (m.t - m.c0) % 3 === 0) { const p = sock(e, 'mouth'), t5 = G.YSK && G.YSK.ELFX && G.YSK.ELFX.T; if (p && t5) { const gx = m.x0 + e.face * HH() * 0.8; for (let i = 0; i < 3; i++) { const q = Math.random(); t5.flame(p[0] + (gx - p[0]) * q, p[1] + (m.y - p[1]) * q + HH() * 0.3, HH() * SC.depth(m.y) * (0.45 + q * 0.5), ['#ff5a18', '#fff0c8', '#3a2418'], 280, 0, 0); } } }
        if (m.on) { if (e.at >= m.a1) e.at = m.a0 + (e.at - m.a1); const k = m.t - m.c0; if (k % 14 === 0 && inLane(m.x0, m.y, m.x1, m.y, HH() * 0.75)) hit(e, 0.4);
          if (k >= m.L) { m.on = 0; m.done = 1; e.at = m.a1; m.E = m.t + Math.round((A.dur(CL('dt_fire_breath')) - m.a1) / TK); } return false; }
        return m.E && m.t >= m.E; } },
    /* 翼風：第 7 格推開 */
    gust: { go(e, m) { toward(e); play(e, 'wing_gust'); m.T = tAt('dt_wing_gust', 6); m.L = dur('dt_wing_gust'); lane(e.x, e.y, e.x + e.face * HH() * 6.5, e.y, HH() * 1.1, m.T, '200,200,220'); },
      step(e, m) { if (m.t === m.T) { if (!(B.galeFx && B.galeFx(e.x + e.face * HH() * 0.3, e.y, e.face, 6.5, ['#b02040', '#ffd0d8', '#14040a'], 1.5))) fxP(e.enc.v, 'fx_wing_gust', e.x + e.face * HH() * 0.6, e.y - HH() * 0.4, { face: e.face, k: 1.3, old: 1 }); SC.shake = 5;   /* r3.617.0：翼風改風壓（原本被替換成火） */
          if (inLane(e.x, e.y, e.x + e.face * HH() * 6.5, e.y, HH() * 1.1)) { hit(e, 0.7); if (G.knockHero) G.knockHero(e.x, e.y, 2.2, [e.face, 0]); } } return m.t >= m.L; } },
    /* 俯衝：鎖定主角位置，第 13 格落地 */
    dive: { go(e, m) { play(e, 'dive'); m.T = tAt('dt_dive', 12); m.L = dur('dt_dive'); const p = SC.snap(H.x, H.y, 'walk', 120) || [H.x, H.y]; m.tx = p[0]; m.ty = p[1]; m.x0 = e.x; m.y0 = e.y; m.F = tAt('dt_dive', 4);
        circle(m.tx, m.ty, HH() * 1.6, m.T, '230,40,40'); },
      step(e, m) { if (m.t > m.F && m.t <= m.T) { const q = (m.t - m.F) / (m.T - m.F); e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; e.face = sgn(m.tx - m.x0) || e.face; }
        if (m.t === m.T) { fxP(e.enc.v, 'fx_dive_impact', m.tx, m.ty, { under: 0, k: 1.2 }); SC.shake = 12; if (inCircle(m.tx, m.ty, HH() * 1.6)) hit(e, 1.6); } return m.t >= m.L; } },
    /* 血月：第 9 格；落一盞沒落過的燈（先左後右），兩盞都落完改成主角腳下血雨 */
    moon: { go(e, m) { play(e, 'blood_moon'); m.T = tAt('dt_blood_moon', 8); m.L = dur('dt_blood_moon'); m.ck = CH.L.st === 'hang' ? 'L' : CH.R.st === 'hang' ? 'R' : null;
        if (m.ck) circle(CHD[m.ck].floor[0], CHD[m.ck].floor[1], 120, m.T, '220,40,40'); else { m.px = H.x; m.py = H.y; circle(m.px, m.py, HH() * 1.4, m.T + S(0.6), '200,20,40'); } },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) { v.moon = S(5); SC.shake = 6; if (m.ck) chDrop(e); else v.rain = { x: m.px, y: m.py, t: 0 }; }
        if (v.rain && m.t === m.T + S(0.6)) { if (inCircle(v.rain.x, v.rain.y, HH() * 1.4)) hit(e, 1.2); v.rain = null; } return m.t >= m.L + (m.ck ? 0 : S(0.6)); } },
    /* 戰敗：真身 death → 人形 defeat（化灰） */
    die: { go(e, m) { play(e, 'death'); m.L1 = dur('dt_death'); e.enc.v.prj = []; e.enc.v.swarm = null; },
      step(e, m) { if (m.t === m.L1) { e.actor = 'dr'; e.size = 1.2; e.ratio = 1.2; e.vh = 144; play(e, 'defeat'); m.L2 = m.L1 + dur('dr_defeat'); }
        if (m.L2 && m.t >= m.L2) { const v = e.enc.v; v.dead = 1; e.mv = null; e.hp = 0; e.st = 'dead'; e.t = 0; e.hid = 1; } return false; } } };

  function fxStep(enc) { const v = enc.v; for (const f of v.fx) f.t++; v.fx = v.fx.filter(f => { const c = CL(f.n); return c && (c.loop ? f.t < (f.life || 60) : f.t * TK < A.dur(c)); });
    for (const p of v.prj) { p.t++; if (B.ptr) B.ptr(p, p.e, p.z); p.x += p.vx; p.y += p.vy; p.z = Math.max(HH() * 0.45, p.z - 0.6);
      if (!p.dead && (inCircle(p.x, p.y, HH() * 0.45) || p.t >= p.life || !SC.walkable(p.x, p.y))) { p.dead = 1; if (inCircle(p.x, p.y, HH() * 0.6)) hit(p.e, 0.85); fxP(v, 'fx_hellfire_burst', p.x, p.y, { k: 0.9 }); } }
    v.prj = v.prj.filter(p => !p.dead); if (v.moon > 0) v.moon--; chStep(); }

  function director(enc) { const v = enc.v, e = R(enc); v.t++; if (enc.cd > 0) enc.cd--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--; fxStep(enc);
    if (e.st === 'dead' || v.dying || v.dead) return;
    if (v.ph === 1 && e.hp <= e.hpMax * 0.6 + 1) { v.ph = 2; v.cd.summon = 0; G.DLG.start([{ who: '德古拉', text: '哈哈哈……你的血，聞起來很不一樣。是那座東方島嶼的味道嗎？' }]); enc.cd = S(0.8); return; }
    if (v.ph === 2 && !v.tf && e.hp <= e.hpMax * 0.3 + 1) { v.tf = 1; if (e.mv) end(e); e.st = 'walk'; if (G.TK && G.TK.LIVE && G.TK.LIVE.on) { begin(e, 'transform'); enc.cd = S(99); return; }   /* r3.824：天下爭霸合戰不播對話，直接變身（不然卡在 30%） */
      G.DLG.start([{ who: '德古拉', text: '夠了。讓你們看看——什麼是「永遠」！' }], () => begin(e, 'transform')); enc.cd = S(99); return; }
    if (v.tf === 2 && enc.cd > S(50)) enc.cd = S(1);
    if (v.ph === 3 && e.hp <= 1 && !v.dying) { v.dying = 1; if (e.mv) end(e); begin(e, 'die'); return; }
    if (e.mv || enc.cd > 0 || e.st === 'hurt' || v.tf === 1) return;
    if (v.next) { const k = v.next; v.next = null; begin(e, k); enc.cd = S(0.5); return; }
    const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5); let L;
    if (v.ph < 3) { L = d < HH() * 2.4 ? ['blade', 'blade', 'vanish', 'hellfire'] : ['hellfire', 'hellfire', 'vanish', 'blade'];
      if (v.ph === 2) { if (!(v.cd.summon > 0) && G.E.filter(o => o.vpSum && o.st !== 'dead' && o.hp > 0).length < 2) { L = ['summon']; v.cd.summon = S(18); }
        else { L = L.concat(['bats', 'drain']); if (v.cd.drain > 0) L = L.filter(k => k !== 'drain'); } } }
    else { L = d < HH() * 3 ? ['claw', 'claw', 'gust', 'breath'] : ['breath', 'dive', 'dive', 'gust']; if (!(v.cd.moon > 0)) { L = ['moon']; v.cd.moon = S(15); } }
    const k = pick(L); if (k === 'drain') v.cd.drain = S(10); begin(e, k); enc.cd = S(v.ph === 3 ? rndA(0.7, 1.2) : rndA(0.9, 1.4)); }

  /* ---------- 繪製 ---------- */
  function drawFx(v, under) { const u = U(); for (const f of v.fx) { if (!!f.under !== under) continue; const c = CL(f.n); if (!c) continue; const fr = A.frameAt(c, f.t * TK), s = sS(f.y) * f.k;
      ctx.save(); ctx.translate(f.x, f.y); if (f.rot) ctx.rotate(f.rot); A.draw(u, fr, 0, 0, s, f.face < 0, 1); ctx.restore(); } }
  function drawUnder(enc) { drawFx(enc.v, true); }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    for (const p of v.prj) { const c = CL('fx_hellfire_ball'); ctx.save(); ctx.translate(p.x, p.y - p.z); ctx.rotate(Math.atan2(p.vy - 0.3, p.vx)); A.draw(u, A.frameAt(c, p.t * TK), 0, 0, sS(p.y) * 0.8, false, 1); ctx.restore(); }
    if (v.swarm) { const c = CL('fx_bat_swarm'), s = v.swarm; if (c) A.draw(u, A.frameAt(c, s.t * TK), s.x, s.y - HH() * 0.7, sS(s.y) * 1.3, s.x1 < s.x0, 1); }   /* r3.617.0：蝙蝠群放大 */
    /* 吸血光束：掌心 ↔ 主角胸口 */
    if (e.mv && e.mv.k === 'drain' && e.mv.ch) { const p = sock(e, 'palm'), c = CL('fx_drain_stream'); if (p && c) { const tx = G.H.x, ty = G.H.y - HH() * SC.depth(G.H.y) * 0.55, d = Math.hypot(tx - p[0], ty - p[1]), s = sS(e.y);
        ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(Math.atan2(ty - p[1], tx - p[0])); ctx.scale(d / (c.len * s), 1); A.draw(u, A.frameAt(c, G.t * TK), 0, 0, s, false, 1); ctx.restore(); } }
    /* 火焰吐息：嘴部 */
    if (e.mv && e.mv.k === 'breath' && e.mv.on && !e.mv.nb) { const p = sock(e, 'mouth'), c = CL('fx_fire_breath'); if (p && c) A.draw(u, A.frameAt(c, G.t * TK), p[0], p[1], sS(e.y) * 1.25, e.face < 0, 1); }
    drawFx(v, false);
    if (v.rain) { ctx.save(); ctx.globalAlpha = 0.35 + 0.25 * Math.sin(G.t * 0.4); ctx.fillStyle = '#a0101e'; ctx.beginPath(); ctx.ellipse(v.rain.x, v.rain.y, HH() * 1.4, HH() * 1.4 / 1.6, 0, 0, 6.283); ctx.fill(); ctx.restore(); }
    if (v.moon > 0) { const im = img('bloodmoon_' + (Math.floor(G.t / 36) % 4)); if (im) { const V = SC.view(), a = Math.min(1, v.moon / 30, (S(5) - v.moon + 1) / 20) * 0.58; ctx.save(); ctx.globalAlpha = a; ctx.drawImage(im, SC.cam.x - V.vw / 2, SC.cam.y - V.vh / 2, V.vw, V.vh); ctx.restore(); } } }
  function drawSelf(e) { const u = U(); if (!u) return false; if (e.hid || e.st === 'dead') return true;
    let n = e.an === 'run' ? 'walk' : e.an; let c = CL(e.actor + '_' + n); if (!c) c = CL(e.actor + '_idle'); if (!c) return true;
    const i = idxAt(c, e.at, e.aloop || c.loop), fr = c.f[i], s = sS(e.y), fl = e.face < 0, a = e.alpha;
    const big = e.actor === 'dt', hov = e.an === 'dive' ? Math.max(0.2, 1 - Math.abs(e.y - (e.mv && e.mv.ty || e.y)) / 300) : 1;
    ctx.save(); ctx.fillStyle = `rgba(0,0,0,${0.28 * hov})`; ctx.beginPath(); ctx.ellipse(e.x, e.y, HH() * (big ? 1.3 : 0.4) * SC.depth(e.y), HH() * (big ? 0.3 : 0.12) * SC.depth(e.y), 0, 0, 6.283); ctx.fill(); ctx.restore();
    A.draw(u, fr, e.x, e.y, s, fl, a);
    if (e.flash > 0) { const w = A.white(u, fr), k = s * (fr[8] || 1); ctx.save(); ctx.globalAlpha = e.flash / 10 * a; if (fl) { ctx.translate(e.x * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(w, e.x - fr[4] * k, e.y - fr[5] * k, fr[2] * k, fr[3] * k); ctx.restore(); }
    return true; }

  B.reg('vp_dracula', { kit: { melee: e => e.actor === 'dt' ? { an: 'claw_swipe', off: 1.5, r: 2.0, n: 2, part: 'SL2', w: 3.0, P: ['#c0203a', '#ffd0d8', '#2a0610'], m: 1.0 } : { an: 'blood_blade', off: 1.0, r: 1.5, n: 2, part: 'SL2', w: 2.2, P: ['#c0203a', '#ffd0d8', '#2a0610'], m: 0.8 }, close: e => e.actor === 'dt' ? null : { an: 'walk', at: 0.2, max: 4.0, v: 28 },
      burst: { name: '德古拉　血宴連擊！', seq: e => e.actor === 'dt' ? ['claw', 'gust', 'claw'] : ['blade', 'hellfire', 'blade'] } },   /* r3.590.0：普攻／近身／爆發 */
    name: '德古拉', sub: '瓦拉克古堡的主人', unit: UK, hpK: 24, atkK: 2.0, nat: 1, dir: 'r', vp: 1, foes: ['vp_knight'],
    actors: [{ id: 'dr', name: '德古拉', size: 1.2, moves: [] }], mv: MV, director, drawUnder, drawOver, drawSelf,
    idle: e => !!(e.hid || (e.enc && e.enc.v && (e.enc.v.tf === 1 || e.enc.v.dying))),
    preDamage(e) { const v = e.enc && e.enc.v; return !!(e.hid || (v && (v.dying || v.dead || (e.mv && e.mv.k === 'transform')))); },
    onDamage(e) { const m = e.mv; if (m && m.k === 'drain' && m.ch) { end(e); e.st = 'hurt'; e.t = 0; play(e, 'hurt'); G.UI.toast('吸血被打斷了'); return true; } return false; },
    floor: e => { const v = e.enc && e.enc.v; if (!v) return null; return v.ph < 3 ? e.hpMax * 0.3 : v.dead ? null : 1; },
    init(enc) { const e = R(enc); enc.name = '瓦拉克伯爵　德古拉'; e.face = -1; e.vh = 144; A.load(PK);
      enc.v = { ph: 1, t: 0, cd: { summon: S(6), moon: 0, drain: 0 }, fx: [], prj: [], swarm: null, moon: 0, rain: null, next: null, tf: 0 }; },
    finish(enc) { const v = enc.v; v.prj = []; v.swarm = null; v.rain = null; TH.gone = true; for (const o of G.E) if (o.vpSum && o.st !== 'dead') { o.hp = 0; G.damageOni(o, 99, true); } } });
  if (G.GDB) G.GDB.L.vp_dracula = { map: 'E06', at: STAND, name: '德古拉' };

  /* 直接開打（重打、測試）：起身 → 走下臺階 → 開打 */
  function fight(onWin) { return Promise.resolve(B.load('vp_dracula')).then(() => G.ASSET.enemies(['vp_knight'])).then(() => new Promise(res => { if (SC.id !== 'E06') return;
    TH.gone = false; G.CAMLOOK = { x: 1390, y: 470 }; TH.rise(() => { G.CAMLOOK = null; const lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) + 2); B.start('vp_dracula', { x: STAND[0], y: STAND[1], lv, onWin: () => { res(); onWin && onWin(); } }); }); })); }
  G.VPD = { TH, CH, SEAT, STAND, ARENA, LOOK, fight, chReset, sock };
})();
