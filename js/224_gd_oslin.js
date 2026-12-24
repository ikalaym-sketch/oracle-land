/* ==========================================================================
 * 檔案    : js/224_gd_oslin.js
 * 版本    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.589.0  (2026-12-09)　北歐外傳頭目：普攻／近身／爆發；命運三女神借北歐招（過往之風、晶絲羽、命運毒滴、命運裂地）；修正頭目爆發計時
 * 舊版    : r3.583.0  (2026-12-09)　副本、隱藏王、外傳頭目原招特效逐一對照判定範圍調整大小
 * 舊版    : r3.482.0  (2026-12-01)　外傳：安全區標示、對話人物不再跑來跑去、女神大小、多餘台詞
 * 舊版    : r3.388.0  (2026-12-01)　補充素材接入：外傳半身像 9＋奧丁重傷／蘇爾特、名物圖示 12、裝備特效圖、指南車本體與零件、守島之碑、諸神黃昏（蘇爾特、淨化英靈兵、女武神、本陣／符文石、圖示、場地特效）
 * 舊版    : r3.380.0  (2026-12-01)　外傳場景演出：水晶殿水晶三態＋詩蔻蒂沉睡／甦醒、世界樹丘陵泉邊兀兒德與薇兒丹蒂、第 22 場洛基黑影；奧斯林封印段改對準真水晶
 * 說明    : 一、人形（100%～60%）：杖擊、召喚人造小妖（每次 3 隻、同場最多 6）、符文牢籠（腳下柔紅預警，困住 1.5 秒）、
 *              三色藥瓶（火／毒／冰，落地留同屬性地面 4 秒）、書頁扇射（5 片）。
 *           二、60%：變身（2 秒無敵，從 1.05 人高長到 2.2 人高）→ 墮落真身（60%～25%）：骨刃三連斬、躍擊（落點預警＋震波）、胸核光束（蓄力兩輪後橫向光束）。
 *           三、25%：轉向水晶打封印。20 秒內打破胸核獲勝——站在他「面向水晶那一側」（胸核正面）傷害 ×2，背後只有 ×0.3；
 *              逾時封印打開，整場重來（不扣道具）。
 *           大船、密林兩幕（劇情過場）等外傳劇情時接。測試：測試選單「外傳頭目：奧斯林」。
 * 素材    : a/p/b_gd_oslin_*.webp（bosses.json；osh_＝人形、osf_＝真身、os_fx_＝特效）、a/p/e_gd_homunculus_0.webp（enemies.json：gd_homunculus）
 * 依賴    : 26_boss（G.BOSS.reg／api）、222_gd_hraes（G.GDB 測試入口）、221_warnfx（柔光圈）
 * ========================================================================== */
'use strict';
(function () {
  const B = G.BOSS; if (!B || !B.api) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, inCircle, hit, walkTo, S, sgn, begin, TK, HH } = B.api, rndA = B.api.rnd;
  const UK = 'b_gd_oslin', U = () => A.get(UK), R = enc => enc.units[0];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const CL = (e, n) => { const u = U(); return u && u.act[e.actor + '_' + n]; }, FX = n => { const u = U(); return u && u.act['os_' + n]; };
  const msT = (e, n, fi) => { const c = CL(e, n); if (!c) return 30; let ms = 0; for (let i = 0; i < fi && i < c.f.length; i++) ms += c.f[i][6]; return Math.max(1, Math.round(ms / TK)); };
  const durT = (e, n) => { const c = CL(e, n); return c ? Math.round(A.dur(c) / TK) : 30; };
  const locP = (e, n, key, i) => { const c = CL(e, n), s = sc(e), L = c && c[key], o = L && L[Math.min(i, L.length - 1)]; if (!o) return [e.x + e.face * HH() * 0.4, e.y - HH() * e.size * 0.6]; return [e.x + o[0] * s * (e.face < 0 ? -1 : 1), e.y + o[1] * s]; };
  const say = (t, who, pid) => G.DLG.start([{ who: who || '奧斯林', pid, text: t }]);   /* r3.388.0：真身台詞用墮落半身像 */
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const vhOf = k => { const c = U() && U().act[k]; if (!c) return 200; const a = c.f.map(f => f[5]).sort((p, q) => p - q); return a[a.length >> 1]; };
  const VIAL = [['fire', '240,110,40'], ['poison', '150,200,80'], ['ice', '150,210,250']];
  const homs = () => G.E.filter(o => o._osm && o.st !== 'dead' && o.hp > 0);

  const MV = {
    /* ---------- 人形 ---------- */
    staff: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'attack'); m.T = msT(e, 'attack', 4); m.L = durT(e, 'attack'); m.cx = e.x + e.face * HH() * 0.9; m.cy = e.y; circle(m.cx, m.cy, HH() * 1.0, m.T); },
      step(e, m) { if (m.t === m.T && inCircle(m.cx, m.cy, HH() * 1.0)) hit(e, 1.1); return m.t >= m.L; } },
    summon: { go(e, m) { play(e, 'skill_summon'); m.T = msT(e, 'skill_summon', 5); m.L = durT(e, 'skill_summon'); },
      step(e, m) { if (m.t === m.T) { const n = Math.min(3, 6 - homs().length); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, p = SC.snap(e.x + Math.cos(a) * HH() * 1.6, e.y + Math.sin(a) * HH() * 0.6, 'walk', 80) || [e.x, e.y];
            const o = G.spawnOni(p[0], p[1], 10 + i * 8, Math.max(1, e.lv - 6), 'gd_homunculus'); if (o) { o._osm = 1; o.noDrop = 1; o.drop = 0; } } }
        return m.t >= m.L; } },
    cage: { go(e, m) { play(e, 'skill_cage'); m.T = msT(e, 'skill_cage', 5); m.L = durT(e, 'skill_cage'); m.tx = H.x; m.ty = H.y; circle(m.tx, m.ty, HH() * 0.85, m.T, '230,90,80'); },
      step(e, m) { if (m.t === m.T) { fx(e, 'os_fx_rune_cage', m.tx, m.ty, { s: sc(e) * 0.75 }); if (near(m.tx, m.ty, HH() * 0.85) && !(G.H.inv > 0)) { const v = e.enc.v; v.root = S(1.5); v.rx = G.H.x; v.ry = G.H.y; hit(e, 0.5); G.UI.toast('被符文牢籠困住了！'); } }
        return m.t >= m.L; } },
    flask: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'skill_flask'); m.T = msT(e, 'skill_flask', 5); m.L = durT(e, 'skill_flask');
        m.pts = [[H.x, H.y]].concat([0, 1].map(() => { const a = Math.random() * 6.283; return SC.snap(H.x + Math.cos(a) * HH() * 1.8, H.y + Math.sin(a) * HH() * 0.7, 'walk', 80) || [H.x, H.y]; }));
        m.pts.forEach(p => circle(p[0], p[1], HH() * 0.9, m.T + S(0.6), '230,150,70')); },
      step(e, m) { if (m.t === m.T) { const o = locP(e, 'skill_flask', 'emitter', 5); m.pts.forEach((p, i) => e.enc.v.vials.push({ e, k: VIAL[(i + (e.enc.v.t >> 4)) % 3], x0: o[0], y0: o[1], x1: p[0], y1: p[1], t: 0, life: S(0.6) })); }
        return m.t >= m.L; } },
    pages: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'skill_pages'); m.T = msT(e, 'skill_pages', 4); m.L = durT(e, 'skill_pages'); m.ang = Math.atan2((H.y - e.y) * 1.6, H.x - e.x);
        for (const d of [-24, -12, 0, 12, 24]) { const a = m.ang + d * Math.PI / 180, L0 = HH() * 5.5; lane(e.x, e.y, e.x + Math.cos(a) * L0, e.y + Math.sin(a) * L0 / 1.6, HH() * 0.3, m.T, '200,160,240'); } },
      step(e, m) { if (m.t === m.T) { const o = locP(e, 'skill_pages', 'emitter', 4); for (const d of [-24, -12, 0, 12, 24]) { const a = m.ang + d * Math.PI / 180; e.enc.v.blades.push({ e, x: o[0], y: e.y, z: e.y - o[1], vx: Math.cos(a) * 5.4, vy: Math.sin(a) * 5.4 / 1.6, t: 0, life: 70 }); } }
        return m.t >= m.L; } },
    /* 變身：2 秒無敵；結束換成真身（演員、身高、基準） */
    transform: { go(e, m) { e.inv = 9999; play(e, 'transform'); m.L = durT(e, 'transform') + S(0.2); G.UI.banner('墮落真身', '胸核一亮就要閃開光束'); },
      step(e, m) { if (m.t >= m.L) { e.actor = 'osf'; e.size = 2.2; e.vh = vhOf('osf_idle_r'); e.inv = 0; e.enc.v.ph = 2; play(e, 'idle', true); return true; } return false; } },
    /* ---------- 真身 ---------- */
    claw: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'attack'); const c = CL(e, 'attack'); m.H = (c && c.hits || [3, 5, 7]).map(i => msT(e, 'attack', i)); m.L = durT(e, 'attack'); m.cx = e.x + e.face * HH() * 1.4; m.cy = e.y; circle(m.cx, m.cy, HH() * 1.7, m.H[0]); },
      step(e, m) { if (m.H.includes(m.t) && inCircle(m.cx, m.cy, HH() * 1.7)) hit(e, 0.8); return m.t >= m.L; } },
    leap: { go(e, m) { play(e, 'skill_leap'); m.a = msT(e, 'skill_leap', 3); m.T = msT(e, 'skill_leap', 8); m.L = durT(e, 'skill_leap'); m.x0 = e.x; m.y0 = e.y; m.tx = H.x; m.ty = H.y; e.face = sgn(m.tx - e.x) || e.face; circle(m.tx, m.ty, HH() * 1.5, m.T); },
      step(e, m) { if (m.t >= m.a && m.t <= m.T) { const q = (m.t - m.a) / Math.max(1, m.T - m.a); e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; }
        if (m.t === m.T) { fx(e, 'os_fx_shockwave', m.tx, m.ty, { s: sc(e) * 1.2 }); G.SC.shake = Math.max(G.SC.shake || 0, 8); if (inCircle(m.tx, m.ty, HH() * 1.5)) hit(e, 1.6); }
        return m.t >= m.L; } },
    beam: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'skill_beam_charge', true); m.C = durT(e, 'skill_beam_charge') * 2; m.T = m.C + msT(e, 'skill_beam_fire', 1); m.L = m.C + durT(e, 'skill_beam_fire'); m.y = e.y;
        m.x1 = e.x + e.face * HH() * 9; lane(e.x, m.y, m.x1, m.y, HH() * 1.1, m.T, '200,110,240'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.C) play(e, 'skill_beam_fire');
        if (m.t === m.T) { const o = locP(e, 'skill_beam_fire', 'emitter', 1); v.beam = { e, x: o[0], y: o[1], gy: m.y, x1: m.x1, t: 0, life: m.L - m.T }; }
        if (v.beam && m.t >= m.T && (m.t - m.T) % 15 === 0 && inLane(e.x, m.y, m.x1, m.y, HH() * 0.55)) hit(e, 0.9);
        if (m.t >= m.L) { v.beam = null; return true; } return false; }, stop(e) { e.enc.v.beam = null; } },
    /* ---------- 封印 ---------- */
    seal: { go(e, m) { const v = e.enc.v; m.go = 1; play(e, 'walk', true); },
      step(e, m) { const v = e.enc.v, c = v.crystal; if (!c) return true; const tx = c.x - HH() * 1.6, ty = c.y + HH() * 0.4;
        if (m.go) { if (walkTo(e, tx, ty, 2.4) || m.t > S(3)) { m.go = 0; m.s0 = m.t; e.face = sgn(c.x - e.x) || 1; play(e, 'seal_strike', true); } return false; }
        e.face = sgn(c.x - e.x) || 1; const per = durT(e, 'seal_strike'), k = (m.t - m.s0) % per; if (k === msT(e, 'seal_strike', 4)) { v.sealHits++; G.SC.shake = Math.max(G.SC.shake || 0, 3); }
        return false; } }
  };

  function director(enc) { const v = enc.v, e = R(enc); v.t++; if (enc.cd > 0) enc.cd--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--; fxStep(enc);
    if (v.root > 0) { v.root--; G.H.x = v.rx; G.H.y = v.ry; }
    if (e.st === 'dead') return;
    if (v.ph === 3) { if (--v.sealT <= 0) restart(enc); return; }
    if (e.mv) return;
    if (v.ph === 1 && e.hp <= e.hpMax * 0.6 + 1) { begin(e, 'transform'); enc.cd = S(1.2); return; }
    if (v.ph === 2 && !v.rm && e.hp <= e.hpMax * 0.25 + 1) { v.ph = 3; v.sealT = S(20); v.sealHits = 0; G.UI.banner('封印', '20 秒內打破胸核——站在他面向水晶那一側！'); say('封印……再一下……就能打開了。', null, 'gd_oslin_fallen'); begin(e, 'seal'); return; }
    if (enc.cd > 0) return;
    const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5); let k;
    if (v.ph === 1) { k = pick(d < HH() * 1.6 ? ['staff', 'staff', 'cage', 'flask'] : ['flask', 'pages', 'cage', 'pages']); if (!(v.cd.sum > 0) && homs().length < 4) { k = 'summon'; v.cd.sum = S(14); } }
    else { k = pick(d < HH() * 2.4 ? ['claw', 'claw', 'leap'] : ['leap', 'beam', 'leap']); if (!(v.cd.beam > 0) && Math.abs(H.y - e.y) < HH() * 0.8) { k = 'beam'; v.cd.beam = S(9); } }
    begin(e, k); enc.cd = S(v.ph === 1 ? rndA(1.1, 1.7) : rndA(0.9, 1.4)); }

  /* 逾時：封印打開，整場重來（不扣道具、不留中途狀態） */
  function restart(enc) { const e = R(enc), v = enc.v; if (e.mv && B.api.end) B.api.end(e); e.mv = null; e.actor = 'osh'; e.size = 1.05; e.vh = v.vh0; e.hp = e.hpMax; e.inv = 0; e.st = 'walk'; play(e, 'idle', true);
    for (const o of homs()) { o.hp = 0; o.st = 'dead'; } Object.assign(v, { ph: 1, cd: {}, vials: [], grounds: [], blades: [], beam: null, root: 0, sealT: 0, sealHits: 0 }); enc.cd = S(2);
    G.UI.banner('封印打開了', '時間到——再來一次'); }

  function fxStep(enc) { const v = enc.v;
    for (const p of v.vials) { p.t++; if (p.t === p.life) { const c = p.k; fx(p.e, 'os_fx_vial_' + c[0], p.x1, p.y1 - HH() * 0.2, { s: sc(p.e) * 0.6, a0: 4 }); if (inCircle(p.x1, p.y1, HH() * 0.9)) hit(p.e, 0.7); v.grounds.push({ e: p.e, k: c, x: p.x1, y: p.y1, t: 0, life: S(4) }); } }
    v.vials = v.vials.filter(p => p.t < p.life);
    for (const g of v.grounds) { g.t++; if (g.t % 30 === 0 && inCircle(g.x, g.y, HH() * 0.85)) hit(g.e, 0.3); } v.grounds = v.grounds.filter(g => g.t < g.life);
    for (const b of v.blades) { b.t++; if (B.ptr) B.ptr(b, b.e, HH() * 0.5); b.x += b.vx; b.y += b.vy; if (Math.abs(H.x - b.x) < HH() * 0.3 && Math.abs(H.y - b.y) < 16) { hit(b.e, 0.6); b.t = b.life; } } v.blades = v.blades.filter(b => b.t < b.life);
    if (v.beam) v.beam.t++; }

  function drawUnder(enc) { const v = enc.v, u = U(), WF = G.WARNFX, e = R(enc); if (!u || !e) return;
    for (const g of v.grounds) { const c = FX('fx_ground_' + g.k[0]), a = Math.min(1, g.t / 10, (g.life - g.t) / 20); if (WF) WF.soft(ctx, g.x, g.y, HH() * 0.9, HH() * 0.36, g.k[1], 0.25 * a); if (c) A.draw(u, A.frameAt(Object.assign({}, c, { loop: true }), g.t * TK), g.x, g.y, sc(e) * (e.actor === 'osh' ? 0.8 : 0.45), false, a); }
    const c = v.crystal; if (c && WF) { WF.soft(ctx, c.x, c.y + 10, HH() * 1.2, HH() * 0.4, '190,150,255', 0.3); if (v.ph === 3) WF.mark(ctx, c.x - HH() * 0.6, c.y + HH() * 0.45, HH() * 0.8, HH() * 0.3, '255,200,120', true, '胸核正面', v.t); } }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return; const s = sc(e);
    const c = v.crystal, sk = FX('fx_seal_crack'); if (c && sk) { const fi = v.ph === 3 ? Math.min(7, Math.floor((1 - v.sealT / S(20)) * 8)) : 0; A.draw(u, sk.f[fi], c.x, c.y - HH() * 1.4, 0.5, false, v.ph === 3 ? 0.95 : 0.55); }
    for (const p of v.vials) { const q = p.t / p.life, x = p.x0 + (p.x1 - p.x0) * q, y = p.y0 + (p.y1 - p.y0) * q - Math.sin(q * Math.PI) * HH() * 1.2, f = FX('fx_vial_' + p.k[0]); if (f) A.draw(u, f.f[(p.t >> 2) % 4], x, y, s * 0.5, false, 1); }
    const pb = FX('fx_page_blade'); if (pb) for (const b of v.blades) { ctx.save(); ctx.translate(b.x, b.y - b.z); ctx.rotate(Math.atan2(b.vy, b.vx)); A.draw(u, A.frameAt(Object.assign({}, pb, { loop: true }), b.t * TK), 0, 0, s * 0.5, false, Math.min(1, (b.life - b.t) / 8)); ctx.restore(); }
    const bm = FX('fx_beam'); if (bm && v.beam) { const b = v.beam, fr = A.frameAt(Object.assign({}, bm, { loop: true }), b.t * TK), L0 = Math.abs(b.x1 - b.x), im = u.imgs[fr[7]], a = Math.min(1, b.t / 3, (b.life - b.t) / 6);
      if (im) { const ty = b.gy - HH() * 0.55, ang = Math.atan2(ty - b.y, HH() * 3.2), LL = Math.abs(b.x1 - b.x) / Math.cos(ang), h = HH() * 0.95;   /* 從胸核斜射到地面那排的胸口高度（判定帶在地面） */
        ctx.save(); ctx.globalAlpha = a; ctx.translate(b.x, b.y); if (b.x1 < b.x) ctx.scale(-1, 1); ctx.rotate(ang); ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], -fr[4] * LL / fr[2], -h / 2, LL, h); ctx.restore(); } }
    if (v.ph === 3) { const t = Math.ceil(v.sealT / 60); G.txt('封印 ' + t + ' 秒', e.x, e.y - HH() * e.size * 1.15, 12, t <= 5 ? '#ff8a6a' : '#e8c8ff', 'center'); } }

  B.reg('gd_oslin', { kit: { melee: e => e.actor === 'osf' ? { an: 'attack', off: 1.4, r: 1.8, n: 2, part: 'SL2', w: 2.6, P: ['#a24bff', '#f3dcff', '#24143a'], m: 0.95 } : { an: 'attack', off: 0.9, r: 1.3, n: 1, part: 'TH1', w: 1.5, P: ['#a24bff', '#f3dcff', '#24143a'], m: 0.7, kb: 1.0 },
      close: e => e.actor === 'osf' ? { an: 'run', at: 0.25, max: 4.0, v: 26 } : null,
      burst: { name: '奧斯林　禁術連發！', seq: e => e.actor === 'osf' ? ['claw', 'leap', 'claw'] : ['flask', 'cage', 'flask'] } },   /* r3.589.0：普攻／近身／爆發 */
    fxK: { fx_rune_cage: 1.8, fx_vial_fire: 2.2, fx_vial_poison: 2.2, fx_vial_ice: 2.2 },   /* r3.583.0：原招特效對照判定範圍放大 */
    name: '奧斯林', sub: '墮落術士', unit: UK, foes: ['gd_homunculus'], hpK: 15, atkK: 1.7, nat: 1, dir: 'r', gd: 1,
    actors: [{ id: 'osh', name: '奧斯林・格雷', size: 1.05, moves: [] }], mv: MV, director, drawUnder, drawOver,
    floor: e => { const v = e.enc && e.enc.v; if (!v) return null; return v.ph === 1 ? e.hpMax * 0.6 : v.ph === 2 && !v.rm ? e.hpMax * 0.25 : null; },   /* v.rm＝世界樹丘陵再戰：沒有封印段 */
    onDamage(e, d) { const v = e.enc && e.enc.v; if (!v || v.ph !== 3 || d <= 0) return false; const front = sgn(H.x - e.x) === e.face;   /* 胸核正面 ×2、其他 ×0.3 */
      e.hp = front ? e.hp - d : Math.min(e.hpMax, e.hp + d * 0.7); if (front && Math.random() < 0.3) { const p = locP(e, 'idle', 'core', 0); fx(e, 'os_fx_core_crack', p[0], p[1], { s: sc(e) * 0.6 }); }
      if (!front && e.hp > 0 && e.st === 'dead') e.st = 'atk';
      if (e.hp <= 0) { e.hp = 0; e.st = 'dead'; e.t = 0; play(e, 'down'); say('……莉莉安……', null, 'gd_oslin_fallen'); } return false; },
    init(enc) { const e = R(enc), c = SC.def.nodes && SC.def.nodes.center || [e.x, e.y]; enc.name = '墮落術士 奧斯林・格雷';
      enc.v = { ph: 1, cd: { sum: S(3) }, t: 0, vials: [], grounds: [], blades: [], beam: null, root: 0, sealT: 0, sealHits: 0, vh0: e.vh, crystal: SC.def.nodes && SC.def.nodes.crystal ? { x: SC.def.nodes.crystal[0], y: SC.def.nodes.crystal[1] } : { x: c[0] + HH() * 2.2, y: c[1] - HH() * 0.6 } };   /* r3.380.0：水晶殿的真水晶位置（233 畫水晶與沉睡的詩蔻蒂） */
      if (SC.id === 'G10') G.STORY.later(30, () => say('你們來得正好。水晶……就差最後一道封印了。'));   /* r3.482.0：世界樹丘陵再戰不再說這句 */ },
    finish(enc) { const v = enc.v; v.vials = []; v.grounds = []; v.blades = []; v.beam = null; for (const o of homs()) { o.hp = 0; o.st = 'dead'; } } });

  if (G.GDB) G.GDB.L.gd_oslin = { map: 'G10', at: [900, 640], name: '奧斯林' };
})();
