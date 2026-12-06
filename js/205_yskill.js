/* ==========================================================================
 * 檔案    : js/205_yskill.js
 * 版本    : r3.509.3  (2026-12-06)　骨堆重組：計時改用自己的欄位（被 210 狂暴歸零）、沒開始播 1.5 秒就直接重組
 * 舊版    : r3.509.2  (2026-12-06)　骷髏骨堆重組：被打斷或沒動作時不再卡在打不死
 * 舊版    : r3.383.0  (2026-12-01)　外傳對馬・壹岐篇第一批：元軍怨靈兵三種（盾槍陣／三人齊射／震天雷）、宗助國與平景隆亡魂、第1～5場與第8～10場；修正骷髏兵骨堆重組丟錯
 * 舊版    : r3.325.0  (2026-12-01)　妖怪第 5 批新圖（Y081～Y100 西方）、新招式與被動；訓練場改成一般挑戰／挑戰不明妖氣（整場西方或中國妖怪）再選難度
 * 舊版    : r3.321.0  (2026-12-01)　妖怪第 3 批新圖（20 種＋換色、6 種新妖怪）、主角異常狀態、新招式；修正火車火焰地帶沒畫出來
 * 舊版    : r3.318.0  (2026-12-01)　妖怪第 2 批新圖（21 種＋換色、輪入道 Y101）、新招式：跳撲、舉盾反擊、骨堆重組、塗壁起身
 * 舊版    : r3.314.0  (2026-12-02)　新版妖怪圖（第 1 批 20 種）的專屬技能、特效、特殊動作
 * 說明    : 1. 技能：每種造型一招（企劃表的「技能」），播新圖的 skill／summon 動作，觸發格對齊判定，特效照 animation.json 的事件（位置、方向）。
 *              招式種類：melee 前方範圍（可多段）、spin／nova 自身周圍、beam 正前方直線、charge 衝刺（可留火）、proj 投射物、ground 目標腳下、
 *              blink 化煙瞬移到背後、grab 抱住吸血、summon 召喚、explode 自爆、stone 石化減傷、ward 同伴減傷結界。
 *              參數表 SK（以造型編號為鍵）；要改單一隻用 G.YK.OVR，例 G.YK.OVR.kodama = { sk: { root: 90 } }（只蓋寫到的欄位）。
 *           2. 普攻事件：影巫女擲符、式神紙刃在命中格飛出（純特效）。
 *           3. 特殊動作：鎧鬼正面受擊時播架擋；石狛犬石化時播石化循環；餓鬼抱住時播抱住循環。
 *           4. 小紙人（式神召喚）：最多同時 4 隻、10 秒後自己消散、不掉寶。
 *           ・效能：技能只在出手時建立物件；特效清單、投射物各一份，換圖清空；每隻怪每次只查一次參數表（快取在 e._ysk）。
 * 依賴    : 139_foeai（tryMove 呼叫 tryS；G.FOEAI.U 的 begin／finish／circ／lane／hurt…）、204_yokai（YK）、03_actors（drawOni 的 e.mv.an／e._an、e._sc）、12_anim（ANIM.draw）
 * ========================================================================== */
(function () {
  'use strict';
  const SC = G.SC, A = G.ANIM, TK = 1000 / 60, HH = () => G.HERO_H, S = y => SC.depth(y), rnd = (a, b) => a + Math.random() * (b - a);
  const U = () => G.FOEAI && G.FOEAI.U, YK = () => G.YK;
  /* 招式參數（距離、半徑以「主角身高」為單位；m＝攻擊倍率；cd＝冷卻格數；W＝起手格數；rng＝出招距離） */
  const SK = {
    Y001: { k: 'melee', W: 40, r: 0.8, m: 0.8, kb: 0.35, cd: 420, rng: [0, 1.6] },
    Y002: { k: 'charge', W: 42, L: 1.8, m: 1.2, kb: 0.9, stn: 24, cd: 480, rng: [0.8, 3] },
    Y003: { k: 'proj', W: 36, m: 0.6, sp: 0.06, cd: 420, rng: [1.2, 6] },
    Y004: { k: 'charge', W: 36, L: 3, m: 0.9, kb: 0.5, cd: 420, rng: [1.2, 4.5] },
    Y005: { k: 'ground', W: 54, r: 0.6, m: 0.7, root: 75, cd: 540, rng: [1, 6] },
    Y006: { k: 'grab', W: 30, r: 0.5, m: 0.3, n: 3, heal: 0.6, hold: 72, cd: 540, rng: [0, 1.4] },
    Y007: { k: 'beam', W: 40, L: 2.8, m: 1.1, kb: 1, cd: 450, rng: [0.8, 3] },
    Y008: { k: 'blink', W: 34, r: 0.6, m: 1.1, cd: 480, rng: [1, 4] },
    Y009: { k: 'spin', W: 40, r: 0.95, m: 1.2, kb: 0.4, cd: 450, rng: [0, 1.5] },
    Y010: { k: 'nova', W: 48, r: 1.7, m: 0.5, stn: 54, cd: 600, rng: [0, 2.2] },
    Y011: { k: 'proj', W: 34, m: 0.75, sp: 0.07, cd: 420, rng: [1.2, 6] },
    Y012: { k: 'proj', W: 36, m: 0.6, sp: 0.075, cd: 480, rng: [1.2, 6] },
    Y013: { k: 'summon', W: 40, n: 2, max: 4, cd: 720, rng: [1, 7] },
    Y014: { k: 'explode', W: 50, r: 1.0, m: 1.8, cd: 600, rng: [0, 1.2] },
    Y015: { k: 'stone', W: 30, dur: 180, dr: 0.7, cd: 720, rng: [0, 3] },
    Y016: { k: 'charge', W: 44, L: 4, m: 1.1, kb: 0.6, trail: 1, cd: 540, rng: [1.5, 5] },
    Y017: { k: 'ground', W: 50, r: 0.55, m: 1.4, cd: 480, rng: [1.2, 6] },
    Y018: { k: 'ward', W: 40, r: 3, dr: 0.4, dur: 300, cd: 720, rng: [0, 8] },
    Y019: { k: 'nova', W: 50, r: 1.7, m: 1.2, kb: 0.7, cd: 540, rng: [0, 2] },
    Y020: { k: 'ground', W: 48, r: 0.75, m: 1.4, cd: 480, rng: [1, 6] },
    /* r3.318.0：第 2 批 */
    Y021: { k: 'charge', W: 40, L: 4, m: 1.2, kb: 0.6, cd: 480, rng: [1.5, 5] },
    Y022: { k: 'beam', W: 44, L: 1.6, w: 0.9, m: 0.4, stn: 60, cd: 600, rng: [0, 1.8] },
    Y023: { k: 'beam', W: 46, L: 2.4, w: 0.6, m: 0.8, stn: 60, cd: 540, rng: [1, 2.6] },
    Y024: { k: 'charge', W: 38, L: 4.2, m: 1.3, kb: 0.5, cd: 480, rng: [1.5, 5] },
    Y025: { k: 'melee', W: 54, r: 1.25, cx: 1.1, m: 1.6, kb: 0.8, cd: 600, rng: [0, 2.2] },
    Y026: { k: 'proj', W: 44, m: 0.5, sp: 0.06, root: 75, cd: 600, rng: [1.5, 7] },
    Y027: { k: 'proj', W: 34, m: 0.6, sp: 0.07, cd: 420, rng: [1.2, 5] },
    Y028: { k: 'proj', W: 36, m: 0.55, sp: 0.08, cd: 450, rng: [1.5, 7] },
    Y029: { k: 'grab', W: 40, r: 0.7, cx: 1.2, m: 0.3, n: 3, heal: 0.6, hold: 72, cd: 600, rng: [0.8, 2.2] },
    Y030: { k: 'leap', W: 40, r: 0.9, m: 1.2, kb: 0.6, cd: 480, rng: [1.5, 5] },
    Y031: { k: 'nova', W: 50, r: 1.5, m: 1.1, kb: 0.8, cd: 540, rng: [0, 2] },
    Y032: { k: 'beam', W: 50, L: 3.2, w: 0.9, m: 1.0, kb: 1.3, cd: 540, rng: [0.5, 3.2] },
    Y033: { k: 'grab', W: 34, r: 0.55, m: 0.45, n: 2, heal: 0, hold: 50, cd: 540, rng: [0, 1.4] },
    Y034: { k: 'charge', W: 36, L: 4, m: 1.2, kb: 0.7, cd: 450, rng: [1.5, 5] },
    Y035: { k: 'collapse', W: 1, dur: 180, hp: 0.4 },
    Y036: { k: 'counter', W: 40, r: 0.9, m: 1.3, kb: 0.6, cd: 420, rng: [0, 1.8] },
    Y037: { k: 'beam', W: 44, L: 2.6, w: 0.8, m: 0.7, kb: 1.6, cd: 480, rng: [0.8, 3] },
    Y038: { k: 'leap', W: 42, r: 0.7, m: 1.2, kb: 0.5, cd: 480, rng: [1.5, 5.5] },
    Y039: { k: 'leap', W: 44, r: 0.6, m: 1.4, kb: 0.6, cd: 480, rng: [1.8, 6] },
    Y040: { k: 'nova', W: 46, r: 1.3, m: 1.0, stn: 36, cd: 540, rng: [0, 1.8] },
    Y101: { k: 'leap', W: 46, r: 0.9, m: 1.3, kb: 0.7, wave: 3, cd: 540, rng: [1.2, 4.5] } };
  const conf = e => { if (e._ysk !== undefined) return e._ysk; const Y = YK(); let c = null;
    if (Y && Y.isNew(e.type)) { const i = Y.of(e.type), b = i && !i.summon && SK[i.d.code]; if (b) c = Object.assign({}, b, Y.skill(e.type) || {}); }
    return (e._ysk = c); };
  /* ---------- 特效（新圖自帶，畫在同一張圖集裡） ---------- */
  const FXL = [], PRJ = [], ZN = [];
  const unitOf = e => G.enemyUnit && G.enemyUnit(e.type);
  const fxK = (e, u) => (e._sc || HH() * (e.ratio || 1) * S(e.y) / (u.vm || 140)) * (u.ps || 0.5) / 0.5;   /* 特效像素＝角色畫布像素（特效圖縮 0.5 存） */
  const sock = (e, d) => { const s = e._sc || 0.5; return [e.x + e.face * d[0] * s, e.y - d[1] * s]; };
  function fx(e, name, x, y, o) { const u = unitOf(e); if (!u || !u.fx || !u.fx[name]) return null; o = o || {}; const r = u.fx[name];
    const it = { e, u, r, x, y, t: 0, sc: fxK(e, u) * (o.k || 1), flip: o.flip !== undefined ? o.flip : e.face < 0, at: o.at, body: o.body, life: o.life || Math.ceil(A.dur(r) / TK), loop: o.loop, a: o.a === undefined ? 1 : o.a };
    FXL.push(it); return it; }
  function drawFx(it) { const fr = it.loop ? A.frameAt({ f: it.r.f, loop: true }, it.t * TK) : A.frameAt(it.r, it.t * TK), p = it.at ? it.at() : [it.x, it.y]; if (!p) return;
    const a = it.a * Math.min(1, (it.life - it.t) / 6); A.draw(it.u, fr, p[0], p[1], it.sc, it.flip, a); }
  /* 事件：fx 放在施放者身上（caster）、腳下（caster_ground）、目標腳下（target_ground） */
  function evFx(e, ev, tx, ty) { if (ev.t !== 'fx') return; const u = unitOf(e); if (!u || !u.fx || !u.fx[ev.fx]) return;
    const sp = ev.sp || 'caster', r = u.fx[ev.fx];
    if (r.sp === 'projectile') return shoot(e, ev, tx, ty, 0);
    if (sp === 'target_ground') return fx(e, ev.fx, tx, ty);
    if (sp === 'above_target' || sp === 'target_body') { const k = HH() * S(ty); return fx(e, ev.fx, tx, ty - k * (sp === 'above_target' ? 1.6 : 0.5)); }   /* r3.321.0 */
    if (sp === 'impact_ground') return fx(e, ev.fx, ev.ix !== undefined ? ev.ix : tx, ev.iy !== undefined ? ev.iy : ty);
    let [x, y] = sp === 'caster_ground' ? [e.x, e.y] : sock(e, ev.d || [0, 0]); if (ev.wo) { x += e.face * ev.wo[0] * (e._sc || 0.5); y -= ev.wo[1] * (e._sc || 0.5); }
    if (ev.lock || sp === 'caster_ground') return fx(e, ev.fx, x, y);
    return fx(e, ev.fx, x, y, { body: 1, at: () => e.st === 'dead' ? null : sock(e, ev.d || [0, 0]) }); }
  /* 投射物：從插槽飛出，鎖定出手當下的方向，打中目標 m 倍攻擊（m＝0：純特效，飛 1.6 個身高就淡出） */
  function shoot(e, ev, tx, ty, m) { const u = unitOf(e); if (!u) return; const r = u.fx[ev.fx], [x, y0] = sock(e, ev.d || [0, 0]), z = Math.max(0, e.y - y0), k = HH() * S(e.y), a = Math.atan2((ty - e.y), (tx - e.x)) + (ev.ang || 0) * Math.PI / 180 * (tx < e.x ? -1 : 1);
    PRJ.push({ e, u, r, x, y: e.y, z, vx: Math.cos(a), vy: Math.sin(a) * 0.6, sp: k * (m ? (conf(e) || {}).sp || 0.065 : 0.09), t: 0, life: m ? 150 : Math.round(1.6 / 0.09), m, root: m ? (conf(e) || {}).root || 0 : 0, sc: fxK(e, u) }); }
  function prjStep() { for (let i = PRJ.length - 1; i >= 0; i--) { const p = PRJ[i]; p.t++; p.x += p.vx * p.sp; p.y += p.vy * p.sp; const k = HH() * S(p.y);
      if (p.m) { const T = G.H; if (T.hp > 0 && Math.abs(T.x - p.x) < k * 0.3 && Math.abs(T.y - p.y) < 22) { const h0 = T.hp; G.hurtHero(p.e.atk * p.m, p.x); if (p.root && T.hp < h0) T._stn = Math.max(T._stn || 0, p.root); PRJ.splice(i, 1); continue; }
        const P = G.PARTY && G.PARTY.list; if (P) for (const q of P) if (q.hp > 0 && q.st !== 'down' && Math.abs(q.x - p.x) < k * 0.3 && Math.abs(q.y - p.y) < 22) { G.PARTY.hurt(q, p.e.atk * p.m, p.x, p.e); p.t = p.life; break; } }
      if (p.t >= p.life || !SC.walkable(p.x, p.y)) PRJ.splice(i, 1); } }
  function prjDraw() { for (const p of PRJ) { const fr = A.frameAt({ f: p.r.f, loop: true }, p.t * TK), a = Math.min(1, (p.life - p.t) / 8); A.draw(p.u, fr, p.x, p.y - p.z, p.sc, p.vx < 0, a); } }
  /* 火焰地帶（火車衝刺留下）：每 0.5 秒判一次 */
  function znStep() { for (let i = ZN.length - 1; i >= 0; i--) { const z = ZN[i]; z.t++; if (z.t % 30 === 15 && Math.hypot(G.H.x - z.x, (G.H.y - z.y) / 0.42) < z.rr) G.hurtHero(z.e.atk * z.m, z.x);   /* r3.321.0：半徑改 rr（原本跟特效 r 撞名，火焰地帶畫不出來） */ if (z.t >= z.life) ZN.splice(i, 1); } }
  function znDraw() { for (const z of ZN) { const fr = z.r.f[Math.floor(z.t / 5) % z.r.f.length], a = Math.min(1, z.t / 6, (z.life - z.t) / 20) * 0.9; A.draw(z.u, fr, z.x, z.y, z.sc, z.flip, a); } }
  /* ---------- 招式 ---------- */
  const k0 = e => HH() * S(e.y);
  function startMv(e, c, k, an, o) { const F = U(); if (!F) return false; const u = unitOf(e), rec = u && u.act[an]; if (!rec) return false;
    const Wf = F.wk(e, c.W || 40), trg = rec.trgMs || (rec.hitMs && rec.hitMs[0]) || A.dur(rec) * 0.5, ak = trg / Math.max(1, Wf * TK);
    F.begin(e, 'ys_' + k, Wf, o); const m = e.mv; m.an = an; m.ak = ak; m.c = c; m.rec = rec; m.end = Wf + Math.ceil((A.dur(rec) - trg) / TK / ak) + 4; m.tx = F.tgt().x; m.ty = F.tgt().y; m.evi = 0; m.hi = 0; return true; }
  /* 這一格要觸發的事件／命中段（換算成招式時間） */
  function ticks(e, m) { const at = ms => Math.round(ms / TK / m.ak), R = m.rec, out = { ev: [], hit: 0 };
    const EV = R.ev || []; while (m.evi < EV.length && m.t >= at(EV[m.evi].ms)) out.ev.push(EV[m.evi++]);
    const HM = R.hitMs || [R.trgMs || 0]; while (m.hi < HM.length && m.t >= at(HM[m.hi])) { out.hit++; m.hi++; } return out; }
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
        if (T.hit && !m.hold && inC(e.x + e.face * k * (m.c.cx || 0.5), e.y, k * m.c.r) && tgt() === G.H && G.H.hp > 0) { m.hold = m.t; const ug = unitOf(e); if (ug && ug.act.grab) { m.an = 'grab'; m.ak = 1; } stunH(m.c.hold); for (const v of T.ev) evFx(e, v, m.tx, m.ty); }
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
    /* 舉盾反擊：架擋窗內幾乎不受傷，被打到就強化反擊 */
    counter: { start(e, c) { if (!startMv(e, c, 'counter', 'skill')) return false; const m = e.mv, R = m.rec, gw = R.gw || [2, 5], at = i => Math.round(((R.f.slice(0, i).reduce((a, f) => a + f[6], 0)) / TK) / m.ak); m.g0 = at(gw[0]); m.g1 = at(gw[1] + 1); U().circ(e, e.x + e.face * k0(e) * 0.7, e.y, k0(e) * c.r, m.W); e._ua = 1; return true; },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty); if (m.t === m.g0) { e._dr = 0.9; e._drT = G.t + (m.g1 - m.g0); e._par = 0; }
        if (T.hit && !m.hit) { m.hit = 1; if (inC(e.x + e.face * k0(e) * 0.7, e.y, k0(e) * m.c.r)) hurt(e, m.c, e._par ? 1.5 : 1); }
        if (m.t > m.end) { e._ua = 0; return true; } return false; } },
    /* 散成骨堆（被動）：第一次被打倒時改成倒散，3 秒後重組、回 40% 血；每隻一次 */
    collapse: { start() { return false; },
      step(e, m) { if (!m.c0) { m.c0 = 1; m.an = 'skill'; m.ak = 1; }
        const u = unitOf(e), R = u.act.skill, tr = Math.ceil((R.trgMs || 0) / TK), hold = tr + m.c.dur;
        if (m.t >= hold && !m.ra) { m.ra = m.t; m.an = 'reassemble'; m.ak = 1; m.ta = m.t; }
        if (m.ra) { const ms = (m.t - m.ra) * TK; if (u.act.reassemble && ms < A.dur(u.act.reassemble)) { m.an = 'reassemble'; m.ta = m.ra; } else { e.hp = Math.max(e.hp, Math.round(e.hpMax * m.c.hp)); e._ivT = 0; e._ua = 0; return true; } }
        return false; } },
    ward: { start(e, c) { return startMv(e, c, 'ward', 'skill'); },
      step(e, m) { const T = ticks(e, m); for (const v of T.ev) evFx(e, v, m.tx, m.ty);
        if (T.hit && !m.w) { m.w = 1; const k = k0(e); for (const o of G.E) if (o.st !== 'dead' && !o.bb && Math.hypot(o.x - e.x, (o.y - e.y) * 1.6) < k * m.c.r) { o._dr = Math.max(o._drT > G.t ? o._dr || 0 : 0, m.c.dr); o._drT = G.t + m.c.dur; } } return m.t > m.end; } } };
  /* 招式 → 139 的招式表（139 每格呼叫 MV[k].step） */
  /* 招式結束後接續動作（塗壁倒下後起身：起身期間不動） */
  const NOAUTO = { burrow: 1, erupt: 1, grow: 1, idle: 1, crawl: 1, despawn: 1, skill: 1, split: 1, transform: 1, petrify: 1 };   /* r3.325.0：212 自己接 */   /* 這些接續由 210 自己處理 */
  const nextAct = (e, m) => { const R = m.rec, u = unitOf(e); if (!R || !R.next || NOAUTO[R.next] || !u || !u.act[R.next] || m.nx) return; m.nx = 1; const n = Math.ceil(A.dur(u.act[R.next]) / TK); e._an = { n: R.next, t0: G.t, u: G.t + n }; e.stun = Math.max(e.stun || 0, n); };
  (function reg() { const F = G.FOEAI; if (!F || !F.MV || !F.U) return setTimeout(reg, 50); for (const k in KIND) { const st = KIND[k].step; F.MV['ys_' + k] = { step(e, m) { const r = st(e, m); if (r) nextAct(e, m); return r; } }; } })();
  let lastS = 0;
  const YSK = G.YSK = { SK, KIND, FXL, PRJ, ZN, fx, I: { startMv, ticks, evFx, inC, hurt, stunH, k0, unitOf, fxK, conf, shoot, sock, nextAct, tgt },   /* r3.321.0：給 210 用 */
    tryS(e, d) { if (e.mv || e.st !== 'walk' || e.delay > 0 || e.stun > 0) return false; const c = conf(e); if (!c || !KIND[c.k]) return false;
      if (e._ys === undefined) { e._ys = G.t + rnd(150, 330); return false; } if (G.t < e._ys || G.t - lastS < 20) return false;
      if (!c.rng || d < c.rng[0] || d > c.rng[1]) return false; let ok = false;   /* r3.383.0：骨堆重組（Y035）沒有出招距離，原本這裡會丟錯 */ try { ok = KIND[c.k].start(e, c); } catch (x) { console.warn('yskill', e.type, x); }
      if (ok) { lastS = G.t; e._ys = G.t + c.cd * (e.elite ? 0.6 : 1) + rnd(0, 120); } else e._ys = G.t + 30; return ok; } };
  /* ---------- 每格：特效計時、投射物、火焰地帶；小紙人消散 ---------- */
  (function hkH() { if (!G.heroStep) return setTimeout(hkH, 50); const hs0 = G.heroStep; G.heroStep = function () {
      for (let i = FXL.length - 1; i >= 0; i--) { const it = FXL[i]; if (++it.t >= it.life) FXL.splice(i, 1); }
      if (PRJ.length) prjStep(); if (ZN.length) znStep(); return hs0.apply(this, arguments); }; })();
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { FXL.length = 0; PRJ.length = 0; ZN.length = 0; return en0.apply(this, arguments); }; })();
  /* 畫：地面／投射物在角色底下（跟 139 的預警同一層）；身上的特效跟著施放者畫在他前面 */
  (function hkD() { if (!G.drawLoot || !G.drawOni) return setTimeout(hkD, 50); const d0 = G.drawLoot; G.drawLoot = function () { const r = d0.apply(this, arguments);
      try { if (ZN.length) znDraw(); for (const it of FXL) if (!it.body) drawFx(it); if (PRJ.length) prjDraw(); } catch (x) {} return r; };
    const dw = G.drawOni; G.drawOni = function (e) { const r = dw.apply(this, arguments); if (FXL.length) try { for (const it of FXL) if (it.body && it.e === e) drawFx(it); } catch (x) {} return r; }; })();
  /* ---------- 受傷：石化／結界減傷、不被打斷；鎧鬼正面架擋 ---------- */
  (function hkDm() { if (!G.damageOni || !G.FOES) return setTimeout(hkDm, 50); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (!e || e.st === 'dead') return d0.apply(this, arguments);
      if (e._ivT > G.t) return;   /* 骨堆中：打不到 */
      if (e._ua && e.mv && e.mv.k === 'ys_counter' && e._drT > G.t) e._par = 1;   /* 黃泉兵架擋窗內被打 → 反擊加強 */
      const cc = !e._ra && !e.bb && !e.boss && conf(e), u0 = cc && cc.k === 'collapse' ? unitOf(e) : null, col = !!(u0 && u0.act && u0.act.skill && U()); if (col) e.hp += 1e9;   /* r3.509.2：沒有倒散動作的圖不走骨堆（原本會卡在 1 血、打不到） */
      if (col) { let r; try { r = d0.call(this, e, mult, big, fc, opt); } finally { e.hp -= 1e9; }
        if (e.hp <= 0) { e._ra = 1; e._clT = G.t; e.hp = 1; e._ivT = G.t + 9999; e.flash = 0; const F = U(), u = unitOf(e); if (F && u && u.act.skill) { e.mv = null; F.begin(e, 'ys_collapse', 1); const m = e.mv; m.c = cc; m.rec = u.act.skill; m.an = 'skill'; m.ak = 1; e._ua = 1; } }
        return r; }
      const dr = e._drT > G.t ? e._dr || 0 : 0, keep = e._ua && e.mv ? [e.st, e.t, e.mv] : null; const r = d0.call(this, e, mult * (1 - dr), big, fc, opt);
      if (keep && e.hp > 0) { e.st = keep[0]; e.t = keep[1]; e.mv = keep[2]; e.kb = 0; }
      else if (e.hp > 0 && !e.mv && e._fc === 'armor') { const u = unitOf(e), src = (opt && opt.party) || G.H; if (u && u.act.guard && Math.sign(src.x - e.x) === e.face && !(e._an && e._an.u > G.t)) e._an = { n: 'guard', t0: G.t, u: G.t + Math.ceil(A.dur(u.act.guard) / TK) }; }
      return r; }; })();
  /* r3.509.2：骨堆保險——倒散途中被別的動作打斷（被定身、被換招、被推擠清掉 mv），或超過 8 秒還沒重組完、或 1.5 秒都沒開始播（訓練場的怪不一定走招式步進）→ 直接重組；計時欄位用 _clT（_raT 是 210 狂暴用的），不再永遠打不到 */
  (function hkSt() { if (!G.fxStep) return setTimeout(hkSt, 50); const s0 = G.fxStep; G.fxStep = function () { const r = s0.apply(this, arguments); for (const e of G.E || []) {   /* 掛在每格都會跑的 fxStep（訓練場等地方怪的步進不一定走 oniStep） */
      if (e && e._ra === 1 && e._ivT > G.t && e.st !== 'dead' && (!(e.mv && e.mv.k === 'ys_collapse') || G.t - (e._clT || G.t) > 480 || (!(e.mv.t > 0) && G.t - (e._clT || G.t) > 90))) { e._ra = 2; e._ivT = 0; e._ua = 0; if (e.mv && e.mv.k === 'ys_collapse') e.mv = null; const c = conf(e); e.hp = Math.max(1, Math.min(e.hpMax, Math.max(e.hp, Math.round(e.hpMax * ((c && c.hp) || 0.4))))); } }
      return r; }; })();
  /* ---------- 普攻事件（擲符、紙刃）、小紙人壽命、不掉寶 ---------- */
  (function hkO() { if (!G.oniStep) return setTimeout(hkO, 50); const os0 = G.oniStep; G.oniStep = function (e) {
      if (e && e.ysm && e.st !== 'dead' && G.t > e.die) { e.hp = 0; e.st = 'dead'; e.t = 0; }
      const r = os0.apply(this, arguments);
      if (e && e.st === 'atk' && !e.mv && e.atkHit && !e._aev) { e._aev = 1; const u = unitOf(e), R = u && u.v2 && u.y2 && u.act.attack; if (R && R.ev) { const T = U() ? U().tgt() : G.H; for (const v of R.ev) evFx(e, v, T.x, T.y); } }
      else if (e && e.st !== 'atk') e._aev = 0; return r; }; })();
  (function hkK() { const R = G.RPG; if (!R || !R.onKill) return setTimeout(hkK, 80); const k0 = R.onKill.bind(R); R.onKill = function (e) { if (e && e.noLoot) return; return k0(e); }; })();
})();
