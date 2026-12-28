/* ==========================================================================
 * 檔案    : js/223_gd_sigrun.js
 * 版本    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.624  (2026-12-10)　赫拉斯瓦爾格、希格倫、赫爾與加姆、蚩尤、八岐各頭吐息：補招式特效
 * 舊版    : r3.589.0  (2026-12-09)　北歐外傳頭目：普攻／近身／爆發；命運三女神借北歐招（過往之風、晶絲羽、命運毒滴、命運裂地）；修正頭目爆發計時
 * 舊版    : r3.583.0  (2026-12-09)　副本、隱藏王、外傳頭目原招特效逐一對照判定範圍調整大小
 * 舊版    : r3.388.0  (2026-12-01)　補充素材接入：外傳半身像 9＋奧丁重傷／蘇爾特、名物圖示 12、裝備特效圖、指南車本體與零件、守島之碑、諸神黃昏（蘇爾特、淨化英靈兵、女武神、本陣／符文石、圖示、場地特效）
 * 說明    : 守勢：三連突（三次各判一次）、鈴花地雷（五朵，0.8 秒後各自爆開）、衝刺突擊。
 *           血量 50%（只觸發一次、說一句）：加入追蹤結晶羽（三支各自追人）、空中擲槍（落點先預警，落地留紫晶 3 秒）、悲嘆（跪地、花瓣衝擊環往外擴）。
 *           悲嘆結束 → 露出破綻 3 秒，受到傷害 ×2。
 *           血量見底：不死——覺醒（符文碎裂）→ 對阿斯蒙德說話 → 化羽離開，視為勝利。
 *           G09 傳送陣、花叢凋謝等場景物件等外傳劇情時接。測試：測試選單「外傳頭目：希格倫」。
 * 素材    : a/p/b_gd_sigrun_*.webp（bosses.json）；動作 sig_*、特效 sig_fx_*、飛行長槍 sig_spear；clip.hits＝命中格、clip.evs＝事件點（相對錨點）。
 * 依賴    : 26_boss（G.BOSS.reg／api）、222_gd_hraes（G.GDB 測試入口）
 * ========================================================================== */
'use strict';
(function () {
  const B = G.BOSS; if (!B || !B.api) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, inCircle, hit, S, sgn, begin, TK, HH } = B.api, rndA = B.api.rnd;
  const N = 'sig', UK = 'b_gd_sigrun', U = () => A.get(UK), R = enc => enc.units[0];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const CL = n => { const u = U(); return u && u.act[N + '_' + n]; };
  const msT = (n, fi) => { const c = CL(n); if (!c) return 30; let ms = 0; for (let i = 0; i < fi && i < c.f.length; i++) ms += c.f[i][6]; return Math.max(1, Math.round(ms / TK)); };
  const durT = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; };
  const evP = (e, n, k) => { const c = CL(n), s = sc(e), o = c && c.evs && c.evs[k]; if (!o) return [e.x, e.y - HH() * 0.6]; return [e.x + o[1] * s * (e.face < 0 ? -1 : 1), e.y + o[2] * s]; };
  const L = { start: '……不准、通過。這裡的花……不能再被踩碎。', half: '好吵……誰的聲音……海爾吉？不……', end: '謝謝你們。守著一個人等待的心情……你應該最懂吧。' };
  const say = (t, who) => G.DLG.start([{ who: who || '希格倫', pid: who ? undefined : 'gd_sigrun_mark', text: t }]);   /* r3.388.0：戰鬥中＝受控半身像 */
  const spot = (x, y, r) => { for (let i = 0; i < 8; i++) { const a = Math.random() * 6.283, d = r * (0.3 + Math.random() * 0.7), p = SC.snap(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, 'walk', 60); if (p) return p; } return [x, y]; };

  const MV = {
    /* 三連突：前方長帶，三次命中各判一次 */
    thrust: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'attack'); const c = CL('attack'); m.H = (c && c.hits || [2, 4, 6]).map(i => msT('attack', i)); m.L = durT('attack');
        m.x1 = e.x + e.face * HH() * 2.3; lane(e.x, e.y, m.x1, e.y, HH() * 0.9, m.H[0], '230,90,70'); },
      step(e, m) { const i = m.H.indexOf(m.t); if (i >= 0) { fx(e, N + '_fx_spear_trail', e.x + e.face * HH() * 2.0, e.y - HH() * 0.55 + (i - 1) * 6, { s: sc(e) * 0.8 }); if (B.thrustFx) B.thrustFx(e.x + e.face * HH() * 1.0, e.y - HH() * 0.55 + (i - 1) * 6, HH() * 1.2, e.face, ['#c890e8', '#fbefff', '#22122e']);   /* r3.624.0：槍刺線 */ if (inLane(e.x, e.y, m.x1, e.y, HH() * 0.5)) hit(e, 0.7); }
        return m.t >= m.L; } },
    /* 鈴花地雷：第 6 格在主角周圍種五朵，各自 0.8 秒後爆開 */
    bell: { go(e, m) { play(e, 'bell_field'); m.T = msT('bell_field', 5); m.L = durT('bell_field'); },
      step(e, m) { if (m.t === m.T) { const v = e.enc.v; for (let i = 0; i < 5; i++) { const p = i === 0 ? [H.x, H.y] : spot(H.x, H.y, HH() * 2.4); v.bells.push({ e, x: p[0], y: p[1], t: -i * 6 }); circle(p[0], p[1], HH() * 0.75, S(0.8) + i * 6, '220,150,235'); } }
        return m.t >= m.L; } },
    /* 衝刺突擊：第 4～8 格直線衝，第 6 格命中 */
    charge: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'charge'); m.a = msT('charge', 3); m.b = msT('charge', 8); m.T = msT('charge', 5); m.L = durT('charge');
        m.x0 = e.x; m.y0 = e.y; const d = HH() * 4.2, dy = Math.max(-0.35, Math.min(0.35, (H.y - e.y) / Math.max(1, Math.abs(H.x - e.x)))); m.x1 = e.x + e.face * d; m.y1 = e.y + dy * d;
        const p = SC.snap(m.x1, m.y1, 'walk', 80); if (p) [m.x1, m.y1] = p; lane(m.x0, m.y0, m.x1, m.y1, HH() * 1.0, m.T, '230,90,70'); },
      step(e, m) { if (m.t >= m.a && m.t <= m.b) { const q = (m.t - m.a) / Math.max(1, m.b - m.a); e.x = m.x0 + (m.x1 - m.x0) * q; e.y = m.y0 + (m.y1 - m.y0) * q; }
        if (m.t === m.T) { if (B.galeFx) { B.galeFx(m.x0, m.y0, e.face, 4.2, ['#c890e8', '#fbefff', '#22122e'], 0.7); B.thrustFx(e.x + e.face * HH() * 0.6, e.y - HH() * 0.55, HH() * 1.5, e.face, ['#c890e8', '#fbefff', '#22122e']); }   /* r3.624.0：衝刺突擊 */ if (inLane(m.x0, m.y0, m.x1, m.y1, HH() * 0.55)) hit(e, 1.3); } return m.t >= m.L; } },
    /* 追蹤結晶羽：第 6 格從右翼放三支，各自轉向追人 */
    feathers: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'crystal_feathers'); m.T = msT('crystal_feathers', 5); m.L = durT('crystal_feathers'); },
      step(e, m) { if (m.t === m.T) { const p = evP(e, 'crystal_feathers', 'right_wing_fires_three'); for (let i = 0; i < 3; i++) { const a = (e.face > 0 ? 0 : Math.PI) + (i - 1) * 0.7 - 0.6; e.enc.v.shards.push({ e, x: p[0], y: e.y, z: e.y - p[1], vx: Math.cos(a) * 3.2, vy: Math.sin(a) * 3.2, t: 0, life: S(3.2) }); } }
        return m.t >= m.L; } },
    /* 空中擲槍：先標落點 → 第 8 格離手、第 10 格落地 → 地面紫晶 3 秒 → 第 12 格接回 */
    throw: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'spear_throw'); m.R = msT('spear_throw', 7); m.T = msT('spear_throw', 9); m.L = durT('spear_throw'); m.tx = H.x; m.ty = H.y; circle(m.tx, m.ty, HH() * 1.0, m.T, '200,140,235'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.R) { const p = evP(e, 'spear_throw', 'spear_leaves_hand'); v.spear = { x0: p[0], y0: p[1], x1: m.tx, y1: m.ty, t: 0, life: Math.max(2, m.T - m.R) }; }
        if (m.t === m.T) { v.spear = null; fx(e, N + '_fx_crystal_ground', m.tx, m.ty, { s: sc(e) * 0.9, life: S(3), loop: 1 }); if (B.inkFx) { B.inkFx('SL7', m.tx, m.ty - HH() * 0.55, HH() * 1.4, ['#c890e8', '#fbefff', '#22122e'], { life: 380, grow: 0.15 }); B.stompFx(m.tx, m.ty, 1.0, ['#c890e8', '#fbefff', '#22122e']); }   /* r3.624.0：擲槍落地 */ G.SC.shake = Math.max(G.SC.shake || 0, 5); if (inCircle(m.tx, m.ty, HH() * 1.0)) hit(e, 1.5); v.zones.push({ e, x: m.tx, y: m.ty, t: 0, life: S(3) }); }
        return m.t >= m.L; } },
    /* 悲嘆：鬆手跪地 → 兩輪花瓣衝擊環往外擴（環線經過才受傷）→ 破綻 3 秒（傷害 ×2） */
    lament: { go(e, m) { play(e, 'lament_start'); m.A = durT('lament_start'); m.B = m.A + durT('lament_loop') * 2; m.L = m.B + S(3); G.UI.banner('悲嘆', '花瓣衝擊環往外擴散——跳過它，再趁破綻反擊'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.A) play(e, 'lament_loop', true);
        if (m.t === m.A || m.t === m.A + durT('lament_loop')) { v.rings.push({ e, x: e.x, y: e.y, t: 0, life: S(1.3), hitT: 0 }); fx(e, N + '_fx_lament_ring', e.x, e.y, { s: sc(e) * 1.2 }); }
        if (m.t === m.B) { play(e, 'exposed', true); e.exp = S(3); G.UI.toast('破綻！傷害 ×2'); }
        return m.t >= m.L; }, stop(e) { e.exp = 0; } },
    /* 覺醒 → 對話 → 化羽離開（不死） */
    awaken: { go(e, m) { e.inv = 9999; play(e, 'awaken'); m.T = msT('awaken', 4); m.A = durT('awaken'); m.L = m.A + S(1.4) + durT('depart'); const v = e.enc.v; v.shards = []; v.bells = []; v.zones = []; v.rings = []; v.spear = null; G.CLEARFOEFX && G.CLEARFOEFX(); },
      step(e, m) { if (m.t === m.T) { const p = evP(e, 'awaken', 'rune_shatters'); fx(e, N + '_fx_rune_shatter', p[0], p[1], { s: sc(e) }); }
        if (m.t === m.A) { play(e, 'talk', true); say(L.end); }
        if (m.t === m.A + S(1.4)) { play(e, 'depart'); fx(e, N + '_fx_light_feathers', e.x, e.y - HH() * 0.6, { s: sc(e) }); }
        if (m.t >= m.L) { e.gone = 1; return true; } return false; } }
  };

  function director(enc) { const v = enc.v, e = R(enc); v.t++; if (enc.cd > 0) enc.cd--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
    if (e.exp > 0) e.exp--; fxStep(enc);
    if (e.gone && e.st !== 'dead') { e.st = 'dead'; e.hp = 0; }
    if (e.mv || e.st === 'dead' || e.gone) return;
    if (v.ph === 1 && e.hp <= e.hpMax * 0.5) { v.ph = 2; v.cd.lament = S(6); say(L.half); }
    if (e.hp <= e.hpMax * 0.02 + 1) { begin(e, 'awaken'); enc.cd = S(99); return; }
    if (enc.cd > 0) return;
    let k; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5);
    if (v.ph === 2 && !(v.cd.lament > 0)) { k = 'lament'; v.cd.lament = S(22); }
    else { const L0 = d < HH() * 2.2 ? ['thrust', 'thrust', 'bell'] : ['charge', 'bell', 'charge'];
      k = pick(v.ph === 2 ? L0.concat(['feathers', 'throw', d > HH() * 3 ? 'throw' : 'feathers']) : L0); }
    begin(e, k); enc.cd = S(v.ph === 1 ? rndA(1.1, 1.7) : rndA(0.9, 1.4)); }

  function fxStep(enc) { const v = enc.v;
    for (const b of v.bells) { b.t++; if (b.t === S(0.8)) { if (inCircle(b.x, b.y, HH() * 0.75)) hit(b.e, 0.9); b.boom = 1; } } v.bells = v.bells.filter(b => b.t < S(0.8) + 24);
    for (const s of v.shards) { s.t++; if (B.ptr) B.ptr(s, enc.units[0], s.z); const dx = H.x - s.x, dy = (H.y - s.y), L0 = Math.hypot(dx, dy) || 1, sp = 3.3, k = 0.06; s.vx += (dx / L0 * sp - s.vx) * k; s.vy += (dy / L0 * sp * 0.7 - s.vy) * k; s.x += s.vx; s.y += s.vy; s.z = Math.max(HH() * 0.5, s.z * 0.985);
      if (Math.abs(H.x - s.x) < HH() * 0.3 && Math.abs(H.y - s.y) < 16) { hit(s.e, 0.7); s.t = s.life; } } v.shards = v.shards.filter(s => s.t < s.life);
    if (v.spear) v.spear.t++;
    for (const z of v.zones) { z.t++; if (z.t % 30 === 0 && inCircle(z.x, z.y, HH() * 0.8)) hit(z.e, 0.35); } v.zones = v.zones.filter(z => z.t < z.life);
    for (const r of v.rings) { r.t++; const rad = HH() * 4.5 * r.t / r.life, d = Math.hypot(H.x - r.x, (H.y - r.y) * 1.6); if (!r.hitT && Math.abs(d - rad) < HH() * 0.3 && !(G.H.z > 6)) { r.hitT = 1; inCircle(H.x, H.y, HH()); hit(r.e, 1.1); } }
    v.rings = v.rings.filter(r => r.t < r.life); }

  function drawUnder(enc) { const v = enc.v, WF = G.WARNFX; if (!WF) return;
    for (const r of v.rings) { const q = r.t / r.life, rad = HH() * 4.5 * q; WF.ring(ctx, r.x, r.y, rad, rad * 0.42, '235,180,240', 0.8 * (1 - q), 3); } }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return; const s = sc(e);
    const fb = CL('fx_bell_flower'), fc = CL('fx_crystal_feather'), sp = CL('spear');
    if (fb) for (const b of v.bells) if (b.t >= 0) { const c = Object.assign({}, fb), ms = b.t * TK * (b.boom ? 1 : 0.55); A.draw(u, A.frameAt(c, b.boom ? 5 * 125 + (b.t - S(0.8)) * TK : Math.min(ms, 4 * 125)), b.x, b.y, s * 0.6, false, 1); }
    if (fc) for (const sh of v.shards) { const fr = A.frameAt(Object.assign({}, fc, { loop: true }), sh.t * TK); ctx.save(); ctx.translate(sh.x, sh.y - sh.z); ctx.rotate(Math.atan2(sh.vy, sh.vx)); A.draw(u, fr, 0, 0, s * 0.55, false, Math.min(1, (sh.life - sh.t) / 10)); ctx.restore();
      ctx.fillStyle = 'rgba(30,20,10,.22)'; ctx.beginPath(); ctx.ellipse(sh.x, sh.y, 8, 2.5, 0, 0, 6.283); ctx.fill(); }
    if (sp && v.spear) { const t = v.spear, q = Math.min(1, t.t / t.life), x = t.x0 + (t.x1 - t.x0) * q, y = t.y0 + (t.y1 - t.y0) * q, ang = Math.atan2(t.y1 - t.y0, t.x1 - t.x0);
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang); A.draw(u, sp.f[0], 0, 0, s, false, 1); ctx.restore(); } }

  B.reg('gd_sigrun', { kit: { melee: { an: 'attack', off: 1.1, r: 1.5, n: 2, part: 'SL2', w: 2.0, P: ['#7fd0ff', '#eefaff', '#14303e'], m: 0.8 }, close: { an: 'charge', at: 0.22, max: 4.2, v: 30 },
      burst: { name: '希格倫　女武神連槍！', seq: ['thrust', 'throw', 'thrust'] } },   /* r3.589.0：普攻／近身／爆發 */
    fxK: { fx_spear_trail: 1.8 },   /* r3.583.0：原招特效對照判定範圍放大 */
    name: '希格倫', sub: '墮落女武神', unit: UK, foes: [], hpK: 13, atkK: 1.7, nat: 1, dir: 'r', gd: 1,
    actors: [{ id: N, name: '希格倫', size: 1.15, moves: [] }], mv: MV, director, drawUnder, drawOver, drawSelf: e => !!e.gone,
    floor: e => (e.gone ? null : e.hpMax * 0.02),
    onDamage(e, d) { if (e.exp > 0 && d > 0) e.hp = Math.max(e.hpMax * 0.02, e.hp - d); return false; },   /* 破綻中：再扣一次＝×2 */
    init(enc) { enc.name = '希格倫・墮落女武神'; enc.v = { ph: 1, cd: {}, t: 0, bells: [], shards: [], zones: [], rings: [], spear: null }; G.STORY.later(30, () => say(L.start)); },
    finish(enc) { const v = enc.v; v.bells = []; v.shards = []; v.zones = []; v.rings = []; v.spear = null; } });

  if (G.GDB) G.GDB.L.gd_sigrun = { map: 'G09', at: [900, 695], name: '希格倫' };
})();
