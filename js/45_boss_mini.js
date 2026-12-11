/* ==========================================================================
 * 神諭之地 重製版 — 45_boss_mini.js
 * Version : r3.672.0  (2026-12-11)　三神器守護大招補魄力：神鏡光束（長光柱＋光刃、反射光同樣放大、閃金白）、百鬼咒（中央黑紫漩渦逐漸變大、魂火往上飄，時間到暗場＋大地裂＋爆開＋震飛）、千引封關（石柱破土竄出＋地裂、柱旁會被頂飛，時間到崩落＝暗場＋大地裂）
 * 舊版    : r3.671.0  (2026-12-11)　頭目擊退／震飛第一批：副本小頭目、後山試煉守護、隱藏王依招式型別（前弧擊退、周身震飛、突進擊退、落點震飛、反擊擊退＋震飛）；源義經、素戔嗚尊、安倍晴明、熊靈・爐火女神逐招擊退／震飛表
 * 舊版    : r3.623  (2026-12-10)　隱藏王（源賴光、夜天梟王、建御雷）招式命中特效
 * 舊版    : r3.622  (2026-12-10)　小頭目／試煉王／封務眾：每招專屬特效（色系、命中點）
 * 舊版    : r3.588.0  (2026-12-09)　隱藏王、試煉、副本小頭目：自動普攻與近身技；小頭目組合技；修羅無間招二連、無間三連
 * 舊版    : r3.251.0  (2026-11-28)　r3.251.0：小頭目（三兄弟等）待機調站位：起步／停下遲滯、面向主角、轉身延遲 0.2 秒（不再原地左右掉頭）
 * 變更    : r3.10.0 主角參照改為 G.BTGT（頭目依仇恨鎖定主角或夥伴；範圍招兩者都會判定）。
 * 變更    : r3.9.0 新增。副本小頭目共用招式模板＋10 隻小頭目（兩兩一組）＋晴明召喚用的頭目分身。
 *           ‧ 模板：前方弧（arc）／周身圈（ring）／直線（lane，可帶突進）／落點（drop，可連落）／扇形多線（fan）／換位（shift）／架盾後震擊（guard）。
 *           ‧ 每隻 2 個專屬招＋無間招（無間難度、血量 50% 以下：專屬招三連發→破勢 2.5 秒），沒有階段變化。
 *           ‧ 兩隻同場時錯開出手（夥伴出招中就先移動）。血量＝同等級小怪 ×5，攻擊 ×1.3。
 *           ‧ 地圖：富士山 D_FUJI_02 弁慶＋伊勢義盛／D_FUJI_03 龜井重清＋常陸坊海尊；天空浮島 D_SKY_02 白虎＋朱雀／D_SKY_03 青龍＋玄武；
 *             出雲大社 D_IZUMO_03 前鬼＋後鬼。
 *           ‧ G.BOSS.MINI.helper()：晴明隨機召喚的頭目分身（鬼王／前鬼＋後鬼／白九尾）也用同一套模板。
 * 依賴    : 26_boss（G.BOSS.reg、actor 各自 unit、api）、03_actors（hurtHero）。圖集 b_mb_*、b_oni、b_kyubi。
 * ========================================================================== */
'use strict';
(function () {
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, fx, lane, circle, inLane, hit, walkTo, dashEnd, S, rnd, sgn, begin, end, TK, HH } = B.api;
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const toward = e => { e.face = sgn(H.x - e.x) || e.face; };
  function knock(e, px) { for (let i = 0; i < 6; i++) { const nx = H.x + sgn(H.x - e.x) * px / 6; if (SC.walkable(nx, H.y)) H.x = nx; } }
  /* 招式表：t＝類型、c＝動作片段、r＝範圍（身高倍）、at＝預兆秒、m＝倍率、f＝特效、n＝連發、len＝直線長、dash＝突進、kb＝擊退 */
  const DEF = {
    benkei: { u: 'b_mb_benkei', size: 1.4, walk: 'walk', range: 1.6, moves: [{ t: 'arc', c: 'sweep', r: 1.6, at: 0.7, m: 1.2, f: 'benkei_sweep_arc', kb: 0.8 }, { t: 'ring', c: 'stamp', r: 2.0, at: 0.8, m: 1.1, f: 'benkei_stamp_dust' }, { t: 'guard', c: 'vow', r: 2.0, at: 1.6, m: 1.3, f: 'benkei_vow_pressure' }] },
    ise_yoshimori: { u: 'b_mb_ise', size: 1.1, walk: 'walk', range: 4.0, moves: [{ t: 'lane', c: 'aim', c2: 'shot_first', len: 7, w: 0.7, at: 0.8, m: 1.0, f: 'ise_yoshimori_arrow_trail', n: 2, gap: 0.5, proj: 'ise_yoshimori_arrow' }, { t: 'shift', c: 'sidestep', f: 'ise_yoshimori_sidestep_wind' }] },
    kamei_shigekiyo: { u: 'b_mb_kamei', size: 1.15, walk: 'walk', range: 1.5, moves: [{ t: 'lane', c: 'downslash', len: 2.8, w: 0.9, at: 0.6, m: 1.2, f: 'kamei_shigekiyo_downslash_streak', dash: 1 }, { t: 'ring', c: 'returncut', r: 1.6, at: 0.7, m: 1.1, f: 'kamei_shigekiyo_return_arc' }, { t: 'arc', c: 'turncut', r: 1.5, at: 0.6, m: 1.0, f: 'kamei_shigekiyo_turn_arc' }] },
    hitachibo_kaison: { u: 'b_mb_kaison', size: 1.1, walk: 'walk', range: 3.2, moves: [{ t: 'drop', c: 'staff_tap', r: 1.0, at: 0.9, m: 0.9, f: 'hitachibo_kaison_ring_cue', n: 3, gap: 0.45 }, { t: 'lane', c: 'echo', len: 6, w: 0.9, at: 0.9, m: 1.0, f: 'hitachibo_kaison_old_trace' }, { t: 'ring', c: 'seal', r: 1.8, at: 0.8, m: 0.9, f: 'hitachibo_kaison_dream_release' }] },
    byakko: { u: 'b_mb_byakko', size: 1.35, walk: 'walk', range: 1.8, moves: [{ t: 'drop', c: 'pounce', r: 1.2, at: 0.8, m: 1.2, f: 'byakko_landing_dust', jump: 1 }, { t: 'lane', c: 'rush', len: 4.5, w: 1.0, at: 0.6, m: 1.1, f: 'byakko_rush_streak', dash: 1 }, { t: 'arc', c: 'turn_claw', r: 1.5, at: 0.55, m: 1.0, f: 'byakko_claw_arc' }] },
    suzaku: { u: 'b_mb_suzaku', size: 1.3, walk: 'step', range: 3.0, moves: [{ t: 'lane', c: 'skim', len: 5, w: 1.0, at: 0.7, m: 1.1, f: 'suzaku_skim_trail', dash: 1 }, { t: 'fan', c: 'feather_cast', len: 6, w: 0.6, at: 0.8, m: 0.9, f: 'suzaku_feather_fire', n: 3 }, { t: 'ring', c: 'flare', r: 1.8, at: 0.7, m: 1.0, f: 'suzaku_ember_release' }] },
    seiryu: { u: 'b_mb_seiryu', size: 1.4, walk: 'coil_step', range: 2.4, moves: [{ t: 'lane', c: 'dragon_lance', len: 6, w: 1.0, at: 0.8, m: 1.2, f: 'seiryu_lance_wake', dash: 1 }, { t: 'arc', c: 'tail_wave', r: 1.8, at: 0.65, m: 1.0, f: 'seiryu_tail_arc', kb: 0.6 }, { t: 'ring', c: 'coil_release', r: 2.0, at: 0.8, m: 1.0, f: 'seiryu_coil_wave' }] },
    genbu: { u: 'b_mb_genbu', size: 1.45, walk: 'step', range: 1.8, moves: [{ t: 'ring', c: 'stomp', r: 2.1, at: 0.85, m: 1.2, f: 'genbu_stomp_wave' }, { t: 'lane', c: 'serpent_strike', len: 3.4, w: 0.9, at: 0.6, m: 1.0, f: 'genbu_serpent_arc' }, { t: 'guard', c: 'brace', r: 2.2, at: 1.6, m: 1.1, f: 'genbu_ward_wave' }] },
    zenki: { u: 'b_mb_zenki', size: 1.35, walk: 'walk', range: 1.6, moves: [{ t: 'arc', c: 'cleave', r: 1.5, at: 0.75, m: 1.3, f: 'zenki_cleave_slash' }, { t: 'lane', c: 'rush', len: 3.6, w: 1.0, at: 0.6, m: 1.1, f: 'zenki_rush_dust', dash: 1 }, { t: 'guard', c: 'guard', r: 1.8, at: 1.4, m: 1.1, f: 'zenki_stone_release' }] },
    goki: { u: 'b_mb_goki', size: 1.25, walk: 'step', range: 3.0, moves: [{ t: 'lane', c: 'pour', len: 5.5, w: 1.0, at: 0.8, m: 1.0, f: 'goki_water_line' }, { t: 'drop', c: 'flow', r: 1.1, at: 0.9, m: 0.9, f: 'goki_pour_arc', n: 2, gap: 0.5 }, { t: 'ring', c: 'seal', r: 1.7, at: 0.75, m: 0.9, f: 'goki_vessel_cue' }] },
    oniking: { u: 'b_oni', size: 1.5, walk: 'walk', range: 1.9, moves: [{ t: 'arc', c: 'sweep', r: 1.9, at: 0.75, m: 1.3, f: 'oniking_sweep_wake', kb: 0.8 }, { t: 'ring', c: 'slam', r: 2.0, at: 0.85, m: 1.3, f: 'oniking_ground_impact' }, { t: 'ring', c: 'roar', r: 2.4, at: 0.7, m: 0.9, f: 'oniking_roar_wave', kb: 1.2 }] },
    kyubi: { u: 'b_kyubi', size: 1.25, walk: 'run', range: 2.6, tails: 9, moves: [{ t: 'arc', c: 'whip', r: 1.6, at: 0.6, m: 1.1, f: 'kyubi_whip_arc' }, { t: 'drop', c: 'cast', r: 1.0, at: 0.8, m: 0.9, f: 'kyubi_fox_fire', n: 3, gap: 0.35 }, { t: 'lane', c: 'beam', len: 6, w: 0.9, at: 0.8, m: 1.1, f: 'kyubi_whip_arc' }] }
  };
  /* r3.36.1：天空浮島四聖獸放大（主角的 2.2～2.6 倍，才有神獸的份量）；招式範圍、突進距離 ×1.5，線寬 ×1.25，跟體型相稱。血量、傷害不變。 */
  for (const [k, sz] of [['byakko', 2.2], ['suzaku', 2.4], ['seiryu', 2.6], ['genbu', 2.4]]) { const d = DEF[k]; d.size = sz; d.range *= 1.5; for (const mv of d.moves) { if (mv.r) mv.r *= 1.5; if (mv.len) mv.len *= 1.5; if (mv.w) mv.w *= 1.25; } }
  const fxw = (e, n) => { const u = A.get(e.unit), r = u && u.act[n]; return r ? r.f[Math.min(1, r.f.length - 1)][2] : 200; };
  let GXON = 0; const fxAt = (e, n, x, y, w) => { if (n) fx(e, n, x, y, GXON ? { s: w / fxw(e, n), nat: 1, old: 1 } : { s: w / fxw(e, n), nat: 1 }); };   /* r3.622.0：有專屬新特效的招，不再套用依名稱判斷的通用替換 */
  /* 單一招式（m.s＝招式表項目） */
  const MV = {
    mini: { go(e, m) { const s = m.s; toward(e); m.at = S(s.at * 1.35);   /* r3.20.3：預兆延長 35%，留閃避時間 */ m.n = s.n || 1; m.i = 0; m.t0 = 0; play(e, idleN(e), true); prep(e, m, s); },
      step(e, m) { const s = m.s, k = m.t - m.t0;
        if (s.t === 'counter') { if (m.cnt && !m.fired) { m.fired = m.t; e.guard = 0; toward(e); play(e, s.c2 || s.c); circle(e.x, e.y, HH() * s.r, S(0.25), '250,210,90'); G.UI.toast('被看穿了——反擊！'); }
          if (m.fired) { if (m.t === m.fired + S(0.25)) { fxAt(e, s.f, e.x, e.y - HH() * 0.3, HH() * s.r * 2); gx(e, m, s); if (near(e.x, e.y, HH() * s.r)) hit(e, s.m); } return m.t > m.fired + S(0.8); }
          if (k === 1) play(e, s.c); if (k >= m.at) { e.guard = 0; e.open = S(s.post || 0.8); play(e, idleN(e), true); return true; } return false; }
        if (k === Math.max(1, m.at - S(0.35))) play(e, m.i && s.c2 ? s.c2 : s.c);
        if (m.dash && k > m.at && k <= m.at + S(0.18)) { const q = (k - m.at) / S(0.18); e.x = m.x0 + (m.end[0] - m.x0) * q; e.y = m.y0 + (m.end[1] - m.y0) * q; }
        if (m.jump && k <= m.at) { const q = k / m.at; e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; e.lift = Math.sin(q * Math.PI) * HH() * 0.9; }
        if (k === m.at) { e.lift = 0; resolve(e, m, s); if (s.t === 'guard') e.shield = 0; if (s.post && m.i + 1 >= m.n) e.open = S(s.post); }
        if (m.i + 1 < m.n && k === m.at + S(s.gap || 0.4)) { m.i++; m.t0 = m.t; prep(e, m, s); return false; }
        const done = m.i + 1 >= m.n && k > m.at + S(0.55); if (done && m.pair) { e.open = S(1.5); B.kit.breach(e, 1.5); } return done; },   /* r3.588.0：組合技結束破綻 */
      stop(e) { e.lift = 0; e.shield = 0; e.guard = 0; } },
    mugen: { go(e, m) { m.q = (e.md.mugen || [0, 1, 0]).map(i => e.md.moves[i]); if (G.GDIFF && G.GDIFF.i() === 3) m.q = m.q.slice(0, 2);   /* r3.588.0：修羅二連、無間三連 */ m.j = 0; G.UI.toast(e.name + '　無間'); beginSub(e, m); },
      step(e, m) { const sm = m.sub; sm.t++; if (MV.mini.step(e, sm)) { if (++m.j < m.q.length) beginSub(e, m); else if (!m.br) { m.br = m.t; play(e, e.md.brk || 'break'); e.open = S(2.5); } }
        return m.br && m.t - m.br > S(0.6); },
      stop(e) { e.lift = 0; e.shield = 0; } }
  };
  function beginSub(e, m) { m.sub = { k: 'mini', t: 0, s: Object.assign({}, m.q[m.j], { at: m.q[m.j].at * 0.75 }) }; MV.mini.go(e, m.sub); }
  const idleN = e => e.md && e.md.idleN ? e.md.idleN(e) : 'idle', walkN = e => e.md.walkN ? e.md.walkN(e) : e.md.walk;
  function prep(e, m, s) { const a = Math.atan2((H.y - e.y) * 1.6, H.x - e.x), Lr = HH() * (s.len || 0);
    if (s.tf && !m.i) fxAt(e, s.tf, e.x, e.y - HH() * e.size * 0.55, HH() * e.size * 1.8);
    if (s.t === 'counter') { e.guard = 1; m.at = S(s.at * 1.35);   /* r3.20.3：預兆延長 35%，留閃避時間 */ circle(e.x, e.y, HH() * 0.8, m.at, '250,210,90'); return; }
    if (s.t === 'cross') { const h = Lr / 2; m.Ls = [[H.x - h, H.y - h / 1.6, H.x + h, H.y + h / 1.6], [H.x - h, H.y + h / 1.6, H.x + h, H.y - h / 1.6]]; for (const L of m.Ls) lane(...L, HH() * s.w, m.at); return; }
    if (s.t === 'arc') { m.cx = e.x + e.face * HH() * e.size * 0.6; m.cy = e.y; circle(m.cx, m.cy, HH() * s.r, m.at); }
    else if (s.t === 'ring' || s.t === 'guard') { circle(e.x, e.y, HH() * s.r, m.at, s.t === 'guard' ? '230,200,90' : undefined); if (s.t === 'guard') { e.shield = 0.6; G.UI.toast(e.name + '架勢——減傷'); } }
    else if (s.t === 'lane') { if (!(s.same && m.L)) m.L = [e.x, e.y, e.x + Math.cos(a) * Lr, e.y + Math.sin(a) * Lr / 1.6]; lane(...m.L, HH() * s.w, m.at, s.proj ? '230,220,140' : undefined);
      if (s.dash) { m.dash = 1; m.x0 = e.x; m.y0 = e.y; const d = Math.hypot(m.L[2] - e.x, m.L[3] - e.y) || 1; m.end = dashEnd(e.x, e.y, (m.L[2] - e.x) / d, (m.L[3] - e.y) / d, Lr * 0.75); } }
    else if (s.t === 'fan') { m.Ls = [-0.35, 0, 0.35].map(o => [e.x, e.y, e.x + Math.cos(a + o) * Lr, e.y + Math.sin(a + o) * Lr / 1.6]); for (const L of m.Ls) lane(...L, HH() * s.w, m.at); }
    else if (s.t === 'drop') { const ox = s.spread ? (m.i - ((s.n || 1) - 1) / 2) * HH() * s.spread : 0, p = SC.snap((s.spread && m.i ? m.bx : H.x) + ox, s.spread && m.i ? m.by : H.y, 'walk', 100) || [H.x, H.y]; if (!m.i) { m.bx = H.x; m.by = H.y; } m.dx = p[0]; m.dy = p[1]; circle(m.dx, m.dy, HH() * s.r, m.at);
      if (s.jump) { m.jump = 1; m.x0 = e.x; m.y0 = e.y; m.tx = m.dx - sgn(H.x - e.x) * HH() * 0.2; m.ty = m.dy; } }
    else if (s.t === 'shift') { const sd = Math.random() < 0.5 ? 1 : -1, p = SC.snap(e.x + sgn(e.x - H.x) * HH() * 1.5, e.y + sd * HH() * 1.2, 'walk', 120) || [e.x, e.y]; m.dash = 1; m.x0 = e.x; m.y0 = e.y; m.end = p; m.at = S(0.3); } }
  function resolve(e, m, s) { GXON = GX[e.unit + ':' + s.c] || (GXT[e.unit] && GXT[e.unit][s.t]) ? 1 : 0; const k = e.unit === 'b_mb_benkei' || e.unit === 'b_mb_genbu' || e.unit === 'b_oni' ? 6 : 0; if (k) SC.shake = Math.max(SC.shake || 0, 4);
    if (s.t === 'arc') { fxAt(e, s.f, m.cx, m.cy - HH() * 0.5, HH() * s.r * 1.8); if (near(m.cx, m.cy, HH() * s.r)) hit(e, s.m); }
    else if (s.t === 'ring' || s.t === 'guard') { fxAt(e, s.f, e.x, e.y - HH() * 0.3, HH() * s.r * 2); if (near(e.x, e.y, HH() * s.r)) hit(e, s.m); }
    else if (s.t === 'lane') { fxAt(e, s.f, (m.L[0] + m.L[2]) / 2, (m.L[1] + m.L[3]) / 2 - HH() * 0.5, HH() * (s.len || 3) * 0.8); if (s.proj) e.enc.v.mshots = (e.enc.v.mshots || []).concat([{ L: m.L, t: 0, life: 14, u: e.unit, n: s.proj }]); if (inLane(...m.L, HH() * s.w * 0.6)) hit(e, s.m); }
    else if (s.t === 'fan' || s.t === 'cross') { let h = 0; for (const L of m.Ls) { fxAt(e, s.f, (L[0] + L[2]) / 2, (L[1] + L[3]) / 2 - HH() * 0.5, HH() * s.len * 0.7); if (inLane(...L, HH() * s.w * 0.6)) h = 1; } if (h) hit(e, s.m); }
    else if (s.t === 'drop') { fxAt(e, s.f, m.dx, m.dy - HH() * 0.3, HH() * s.r * 2); if (near(m.dx, m.dy, HH() * s.r) && hit(e, s.m) && s.bind) e.enc.v.bindT = S(s.bind); }
    else if (s.t === 'shift') fxAt(e, s.f, m.x0, m.y0, HH() * 1.6);
    gx(e, m, s); GXON = 0; }
  /* r3.622.0：小頭目每招專屬 Gemini 特效（疊在原本的專屬圖上；位置＝實際命中點，色＝頭目色） */
  const GP = { b_mb_benkei: ['#c8a070', '#fff0d0', '#241a10'], b_mb_ise: ['#d8c890', '#fffbe8', '#2a2414'], b_mb_kamei: ['#a8b4d8', '#ffffff', '#161a28'], b_mb_kaison: ['#9a88c8', '#f0e8ff', '#1c1630'],
    b_mb_byakko: ['#e0e4f0', '#ffffff', '#1c1e28'], b_mb_suzaku: ['#ff7a30', '#fff0b0', '#3a1008'], b_mb_seiryu: ['#3fb0b8', '#e0fffa', '#0c2a2c'], b_mb_genbu: ['#5a8a70', '#e0f4e8', '#10201a'],
    b_mb_zenki: ['#c07850', '#ffe8d0', '#2a1408'], b_mb_goki: ['#4a90d0', '#e8f6ff', '#0c1c30'],
    b_mb_komakin: ['#e0b040', '#fff6d0', '#2e2008'], b_mb_kinhannya: ['#b070d8', '#f6e4ff', '#22102e'], b_mb_akaorochi: ['#e04a28', '#ffe0b0', '#2e0c06'],
    b_fumu_toki: ['#8aa8d0', '#f0f6ff', '#141c2a'], b_fumu_tetsuzo: ['#c89a58', '#fff0d0', '#2a1c0c'], b_fumu_gensaku: ['#d8c070', '#fffae0', '#2a2410'] };
  const along = (L, n, cb) => { for (let i = 0; i < n; i++) { const q = (i + 0.5) / n; cb(L[0] + (L[2] - L[0]) * q, L[1] + (L[3] - L[1]) * q, i); } };
  const GX = {
    'b_mb_benkei:sweep': (e, m, s, P, k) => { B.slashFx(m.cx, m.cy - k * 0.5, k * 1.3, e.face, P, 'SL2'); B.impactFx(m.cx + e.face * k * 0.5, m.cy, 0.9, P); },
    'b_mb_benkei:stamp': (e, m, s, P, k) => B.stompFx(e.x, e.y, s.r, P),
    'b_mb_benkei:vow': (e, m, s, P, k) => { B.roarFx(e, P); B.inkFx('MA1', e.x, e.y - k * 0.5, HH() * s.r * 1.8, P, { life: 600, grow: 0.25, a: 0.6 }); },
    'b_mb_ise:aim': (e, m, s, P, k) => { B.thrustFx(m.L[0] + (m.L[2] - m.L[0]) * 0.5, m.L[1] + (m.L[3] - m.L[1]) * 0.5 - k * 0.5, k * 1.2, sgn(m.L[2] - m.L[0]) || e.face, P); B.inkFx('SL9', m.L[2], m.L[3] - k * 0.5, k * 0.8, P, { life: 240 }); },
    'b_mb_ise:sidestep': (e, m, s, P, k) => B.galeFx(m.x0, m.y0, sgn(m.end[0] - m.x0) || -e.face, 1.6, P, 0.7),
    'b_mb_kamei:downslash': (e, m, s, P, k) => { B.slashFx(m.L[2], m.L[3] - k * 0.6, k * 1.3, e.face, P, 'SL1', -1.2); B.inkFx('SL7', m.L[2], m.L[3] - k * 0.55, k * 1.4, P, { life: 380, grow: 0.15 }); B.impactFx(m.L[2], m.L[3], 0.9, P); },
    'b_mb_kamei:returncut': (e, m, s, P, k) => { B.slashFx(e.x + k * 0.6, e.y - k * 0.5, k * 1.1, 1, P, 'SL1'); B.slashFx(e.x - k * 0.6, e.y - k * 0.5, k * 1.1, -1, P, 'SL1'); B.impactFx(e.x, e.y, 0.6, P); },
    'b_mb_kamei:turncut': (e, m, s, P, k) => B.slashFx(m.cx, m.cy - k * 0.5, k * 1.2, e.face, P, 'SL2', -0.35),
    'b_mb_kaison:staff_tap': (e, m, s, P, k) => { B.inkFx('DV4', m.dx, m.dy - k * 0.3, HH() * s.r * 1.8, P, { life: 420, grow: 0.3 }); B.impactFx(m.dx, m.dy, 0.5, P); },
    'b_mb_kaison:echo': (e, m, s, P, k) => B.streamFx(m.L[0], m.L[1] - k * 0.5, m.L[2], m.L[3] - k * 0.5, P),
    'b_mb_kaison:seal': (e, m, s, P, k) => { B.inkFx('MA1', e.x, e.y - k * 0.5, HH() * s.r * 2, P, { life: 640, grow: 0.25, a: 0.8 }); B.inkFx('DV4', e.x, e.y - k * 0.4, HH() * s.r * 1.6, P, { life: 420 }); },
    'b_mb_byakko:pounce': (e, m, s, P, k) => { B.stompFx(m.dx, m.dy, s.r, P); B.clawFx(m.dx, m.dy - k * 0.5, k, e.face, P, 'CL8'); },
    'b_mb_byakko:rush': (e, m, s, P, k) => { B.galeFx(m.x0, m.y0, sgn(m.end[0] - m.x0) || e.face, Math.abs(m.end[0] - m.x0) / HH() + 1, P); B.clawFx(m.end[0] + e.face * k * 0.5, m.end[1] - k * 0.5, k, e.face, P); },
    'b_mb_byakko:turn_claw': (e, m, s, P, k) => B.clawFx(m.cx, m.cy - k * 0.5, k * 1.2, e.face, P, 'CL8'),
    'b_mb_suzaku:skim': (e, m, s, P, k) => along(m.L, 4, (x, y, i) => B.inkFx('FI4', x, y - k * 0.3, k * 0.9, P, { life: 520 + i * 60, grow: 0.2 })),
    'b_mb_suzaku:feather_cast': (e, m, s, P, k) => { for (const L of m.Ls) B.inkFx('FI8', L[2], L[3] - k * 0.3, k * 0.8, P, { life: 420, grow: 0.25 }); },
    'b_mb_suzaku:flare': (e, m, s, P, k) => { B.inkFx('EX8', e.x, e.y - k * 0.4, HH() * s.r * 1.8, P, { life: 520, grow: 0.3 }); B.impactFx(e.x, e.y, 0.8, P); },
    'b_mb_seiryu:dragon_lance': (e, m, s, P, k) => { B.streamFx(m.x0, m.y0 - k * 0.5, m.end[0], m.end[1] - k * 0.5, P); B.thrustFx(m.end[0], m.end[1] - k * 0.5, k, sgn(m.end[0] - m.x0) || e.face, P); },
    'b_mb_seiryu:tail_wave': (e, m, s, P, k) => { B.inkFx('P3_4', m.cx, m.cy - k * 0.4, HH() * s.r * 1.6, P, { life: 520, grow: 0.25 }); B.slashFx(m.cx, m.cy - k * 0.5, k * 1.2, e.face, P, 'SL2'); },
    'b_mb_seiryu:coil_release': (e, m, s, P, k) => { const R = HH() * s.r * 0.7; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6; B.inkFx('P3_4', e.x + Math.cos(a) * R, e.y + Math.sin(a) * R * 0.5 - k * 0.3, k * 1.1, P, { life: 480, grow: 0.25 }); } B.impactFx(e.x, e.y, 0.8, P); },
    'b_mb_genbu:stomp': (e, m, s, P, k) => B.stompFx(e.x, e.y, s.r, P),
    'b_mb_genbu:serpent_strike': (e, m, s, P, k) => B.biteFx(m.L[2], m.L[3] - k * 0.5, k, sgn(m.L[2] - m.L[0]) || e.face, P),
    'b_mb_genbu:brace': (e, m, s, P, k) => { B.inkFx('MA1', e.x, e.y - k * 0.5, HH() * s.r * 1.8, P, { life: 640, grow: 0.2, a: 0.75 }); B.impactFx(e.x, e.y, 0.9, P); },
    'b_mb_zenki:cleave': (e, m, s, P, k) => { B.slashFx(m.cx, m.cy - k * 0.5, k * 1.3, e.face, P, 'SL2'); B.stompFx(m.cx + e.face * k * 0.4, m.cy, 0.8, P); },
    'b_mb_zenki:rush': (e, m, s, P, k) => { B.galeFx(m.x0, m.y0, sgn(m.end[0] - m.x0) || e.face, Math.abs(m.end[0] - m.x0) / HH() + 1, P); B.impactFx(m.end[0], m.end[1], 0.8, P); },
    'b_mb_zenki:guard': (e, m, s, P, k) => B.stompFx(e.x, e.y, s.r, P),
    'b_mb_goki:pour': (e, m, s, P, k) => { B.streamFx(m.L[0], m.L[1] - k * 0.5, m.L[2], m.L[3] - k * 0.3, P); B.inkFx('P3_4', m.L[2], m.L[3] - k * 0.3, k * 1.2, P, { life: 480, grow: 0.25 }); },
    'b_mb_goki:flow': (e, m, s, P, k) => { B.inkFx('P3_4', m.dx, m.dy - k * 0.3, HH() * s.r * 1.8, P, { life: 520, grow: 0.25 }); B.impactFx(m.dx, m.dy, 0.6, P); },
    'b_mb_goki:seal': (e, m, s, P, k) => { B.inkFx('MA1', e.x, e.y - k * 0.5, HH() * s.r * 2, P, { life: 640, grow: 0.25, a: 0.8 }); B.inkFx('P3_4', e.x, e.y - k * 0.3, HH() * s.r * 1.4, P, { life: 420 }); },
    'b_mb_komakin:claw': (e, m, s, P, k) => B.clawFx(m.cx, m.cy - k * 0.5, k * 1.2, e.face, P, 'CL8'),
    'b_mb_komakin:beam': (e, m, s, P, k) => { B.streamFx(m.L[0], m.L[1] - k * 0.6, m.L[2], m.L[3] - k * 0.5, P); B.inkFx('SL9', m.L[2], m.L[3] - k * 0.5, k, P, { life: 280 }); },
    'b_mb_komakin:leap': (e, m, s, P, k) => B.stompFx(m.dx, m.dy, s.r, P),
    'b_mb_kinhannya:claw': (e, m, s, P, k) => B.clawFx(m.cx, m.cy - k * 0.5, k * 1.2, e.face, P, 'CL2'),
    'b_mb_kinhannya:blink': (e, m, s, P, k) => { B.smokeFx(m.dx, m.dy, k * 0.9, P); B.inkFx('DV4', m.dx, m.dy - k * 0.5, k * 1.4, P, { life: 360 }); },
    'b_mb_kinhannya:curse': (e, m, s, P, k) => { B.inkFx('MA1', m.dx, m.dy - k * 0.3, HH() * s.r * 2, P, { life: 640, grow: 0.2, a: 0.8 }); B.inkFx('P3_9', m.dx, m.dy - k * 0.4, HH() * s.r * 1.6, P, { life: 900, grow: 0.3, a: 0.5, mode: 'source-over' }); },
    'b_mb_akaorochi:bite': (e, m, s, P, k) => B.biteFx(m.L[2], m.L[3] - k * 0.5, k * 1.1, sgn(m.L[2] - m.L[0]) || e.face, P),
    'b_mb_akaorochi:breath': (e, m, s, P, k) => { for (const L of m.Ls) along(L, 3, (x, y, i) => B.inkFx('FI4', x, y - k * 0.3, k * (0.7 + i * 0.15), P, { life: 480 + i * 60, grow: 0.2 })); },
    'b_mb_akaorochi:sweep': (e, m, s, P, k) => { B.slashFx(m.cx, m.cy - k * 0.4, k * 1.4, e.face, P, 'SL2'); B.impactFx(m.cx + e.face * k * 0.5, m.cy, 1.0, P); },
    'b_fumu_toki:horizontal_cut': (e, m, s, P, k) => B.slashFx(m.cx, m.cy - k * 0.5, k * 1.2, e.face, P, 'SL2'),
    'b_fumu_toki:pursuit_thrust': (e, m, s, P, k) => B.thrustFx((m.L[0] + m.L[2]) / 2, (m.L[1] + m.L[3]) / 2 - k * 0.5, k * 1.2, sgn(m.L[2] - m.L[0]) || e.face, P),
    'b_fumu_toki:return_cut': (e, m, s, P, k) => { B.slashFx(e.x + k * 0.6, e.y - k * 0.5, k * 1.1, 1, P, 'SL1'); B.slashFx(e.x - k * 0.6, e.y - k * 0.5, k * 1.1, -1, P, 'SL1'); },
    'b_fumu_toki:seal_throw': (e, m, s, P, k) => { B.inkFx('DV4', m.dx, m.dy - k * 0.4, HH() * s.r * 1.8, P, { life: 420, grow: 0.3 }); B.impactFx(m.dx, m.dy, 0.6, P); },
    'b_fumu_tetsuzo:spear_thrust': (e, m, s, P, k) => { B.thrustFx((m.L[0] + m.L[2]) / 2, (m.L[1] + m.L[3]) / 2 - k * 0.5, k * 1.6, sgn(m.L[2] - m.L[0]) || e.face, P); B.inkFx('SL9', m.L[2], m.L[3] - k * 0.5, k * 0.9, P, { life: 260 }); B.impactFx(m.L[2], m.L[3], 0.5, P); },
    'b_fumu_tetsuzo:return_sweep': (e, m, s, P, k) => { B.slashFx(m.cx, m.cy - k * 0.4, k * 1.3, e.face, P, 'SL2'); B.impactFx(m.cx + e.face * k * 0.4, m.cy, 0.7, P); },
    'b_fumu_tetsuzo:flag_command': (e, m, s, P, k) => B.roarFx(e, P),
    'b_fumu_tetsuzo:guard_retreat': (e, m, s, P, k) => B.inkFx('MA1', e.x, e.y - k * 0.5, HH() * s.r * 1.8, P, { life: 600, grow: 0.2, a: 0.75 }),
    'b_fumu_gensaku:cancel_seals': (e, m, s, P, k) => { B.inkFx('DV4', m.dx, m.dy - k * 0.4, HH() * s.r * 1.8, P, { life: 420, grow: 0.3 }); B.impactFx(m.dx, m.dy, 0.5, P); },
    'b_fumu_gensaku:baton_line': (e, m, s, P, k) => B.streamFx(m.L[0], m.L[1] - k * 0.5, m.L[2], m.L[3] - k * 0.4, P),
    'b_fumu_gensaku:road_seals': (e, m, s, P, k) => { B.inkFx('DV4', m.dx, m.dy - k * 0.3, HH() * s.r * 1.6, P, { life: 420, grow: 0.3 }); B.stompFx(m.dx, m.dy, s.r * 0.7, P); },
    'b_fumu_gensaku:formation_hold': (e, m, s, P, k) => B.inkFx('MA1', e.x, e.y - k * 0.5, HH() * s.r * 1.8, P, { life: 600, grow: 0.2, a: 0.75 })
  };
  /* r3.623.0：隱藏王 13 招：依招式類型＋頭目屬性（賴光＝刀、梟王＝夜風爪羽、建御雷＝雷劍）；役小角維持原樣 */
  const end_ = (m, e) => m.end || [m.L ? m.L[2] : e.x, m.L ? m.L[3] : e.y];
  const bolt = (x, y, k) => { if (!(B.fxNew && B.fxNew('fx_sky_bolt', x, y, k * 2, 1))) B.impactFx(x, y, 0.8); };
  const GXT = {
    b_yorimitsu: { P: ['#e8e0d0', '#ffffff', '#3a1010'],
      arc: (e, m, s, P, k) => { B.slashFx(m.cx, m.cy - k * 0.5, k * Math.max(1.1, s.r * 0.9), e.face, P, m.i % 2 ? 'SL1' : 'SL2', m.i % 2 ? 0.4 : 0); if (s.r >= 1.4) B.impactFx(m.cx + e.face * k * 0.4, m.cy, 0.6, P); },
      lane: (e, m, s, P, k) => { const q = end_(m, e), f = sgn(m.L[2] - m.L[0]) || e.face; if (m.dash) { B.galeFx(m.x0, m.y0, f, Math.abs(q[0] - m.x0) / HH() + 0.6, P, 0.6); B.slashFx(q[0] + f * k * 0.4, q[1] - k * 0.5, k * 1.1, f, P, 'SL1', -0.3); } else if (s.w > 1.2) { along(m.L, 3, (x, y, i) => B.inkFx('SL2', x, y - k * 0.5, k * 1.5, P, { f, life: 380 + i * 80, grow: 0.15, sx0: 0.6, sx1: 1.1 })); B.impactFx(m.L[2], m.L[3], 0.9, P); } else { B.streamFx(m.L[0], m.L[1] - k * 0.5, m.L[2], m.L[3] - k * 0.5, P, 0.9); B.thrustFx(m.L[2] - f * k * 0.8, m.L[3] - k * 0.5, k * 1.2, f, P); } },
      counter: (e, m, s, P, k) => { B.slashFx(e.x + e.face * k * 0.5, e.y - k * 0.5, k * 1.3, e.face, P, 'SL1', 0.7); B.slashFx(e.x + e.face * k * 0.5, e.y - k * 0.5, k * 1.3, e.face, P, 'SL1', -0.7); B.impactFx(e.x + e.face * k * 0.6, e.y, 0.8, P); } },
    b_owl: { P: ['#7a86c8', '#eef0ff', '#121428'],
      arc: (e, m, s, P, k) => { B.clawFx(m.cx, m.cy - k * 0.5, k * Math.max(1.1, s.r * 0.8), e.face, P, s.r >= 2 ? 'CL8' : 'CL2'); if (s.r >= 2) B.galeFx(e.x, e.y, e.face, s.r, P, 0.7); },
      lane: (e, m, s, P, k) => { const q = end_(m, e), f = sgn(m.L[2] - m.L[0]) || e.face; if (m.dash) { B.galeFx(m.x0, m.y0, f, Math.abs(q[0] - m.x0) / HH() + 0.6, P); B.clawFx(q[0] + f * k * 0.4, q[1] - k * 0.5, k, f, P); } else along(m.L, s.w > 1.5 ? 3 : 2, (x, y, i) => B.inkFx(i % 2 ? 'WI6' : 'WI4', x, y - k * 0.5, k * (1.2 + s.w * 0.3), P, { f, life: 460, grow: 0.25, sx0: 0.6, sx1: 1.1 })); },
      fan: (e, m, s, P, k) => { for (const L of m.Ls) B.inkFx('WI6', L[2], L[3] - k * 0.5, k * 1.1, P, { f: sgn(L[2] - L[0]) || e.face, life: 420, grow: 0.25 }); },
      drop: (e, m, s, P, k) => { if (m.jump) { B.stompFx(m.dx, m.dy, s.r, P); B.clawFx(m.dx, m.dy - k * 0.5, k, e.face, P, 'CL8'); } else { B.inkFx('WI4', m.dx, m.dy - k * 0.4, HH() * s.r * 1.8, P, { life: 460, grow: 0.3 }); B.impactFx(m.dx, m.dy, 0.6, P); } },
      cross: (e, m, s, P, k) => { for (const L of m.Ls) B.streamFx(L[0], L[1] - k * 0.4, L[2], L[3] - k * 0.4, P); },
      counter: (e, m, s, P, k) => { B.clawFx(e.x + e.face * k * 0.6, e.y - k * 0.5, k * 1.3, e.face, P, 'CL8'); B.galeFx(e.x, e.y, e.face, 1.6, P, 0.7); } },
    b_takemikazuchi: { P: ['#ffd65a', '#fffbe0', '#2a2008'],
      arc: (e, m, s, P, k) => { B.slashFx(m.cx, m.cy - k * 0.5, k * Math.max(1.1, Math.min(2.4, s.r * 0.8)), e.face, P, 'SL2'); if (s.r >= 2.5) { B.stompFx(m.cx, m.cy, s.r * 0.8, P); for (let i = -1; i <= 1; i++) bolt(m.cx + i * HH() * s.r * 0.5, m.cy + i * k * 0.2, k); } else if (s.r >= 1.8) B.impactFx(m.cx + e.face * k * 0.5, m.cy, 0.8, P); },
      lane: (e, m, s, P, k) => { const q = end_(m, e), f = sgn(m.L[2] - m.L[0]) || e.face; if (m.dash) { B.galeFx(m.x0, m.y0, f, Math.abs(q[0] - m.x0) / HH() + 0.6, P, 0.6); B.slashFx(q[0] + f * k * 0.4, q[1] - k * 0.5, k * 1.1, f, P, 'SL1'); } else { B.streamFx(m.L[0], m.L[1] - k * 0.5, m.L[2], m.L[3] - k * 0.5, P); B.inkFx('SL9', m.L[2], m.L[3] - k * 0.5, k, P, { life: 260 }); } },
      drop: (e, m, s, P, k) => { bolt(m.dx, m.dy, k); B.impactFx(m.dx, m.dy, Math.min(1.2, s.r * 0.7), P); } }
  };
  function gx(e, m, s) { const T = GXT[e.unit]; if (T && T[s.t] && !GX[e.unit + ':' + s.c]) { if (!B.inkFx) return; try { T[s.t](e, m, s, T.P, HH() * Math.min(1.4, e.size || 1)); } catch (er) { B.MINI.err = er.message; } return; }
    const f = GX[e.unit + ':' + s.c]; if (!f || !B.inkFx) return; try { f(e, m, s, GP[e.unit], HH() * Math.min(1.4, e.size || 1)); } catch (er) { B.MINI.err = er.message; } }
  const MP = ['#d8c8a8', '#fff4e0', '#2a2218'];
  function autoMelee(e, L, sz) { const s = (L || []).find(s => /^(arc|ring|lane|cross)$/.test(s.t) && !s.proj && !s.jump && !s.dash) || (L || []).find(s => s.c && !/guard|counter/.test(s.t)); if (!s) return null;
    return { an: s.c, off: 0.6 + 0.4 * sz, r: 1.1 + 0.35 * sz, n: e.md.range >= 3 ? 1 : 2, at0: 0.38, at1: 0.22, part: 'SL2', w: 1.6 * Math.max(1, sz * 0.8), P: e.md.melP || MP, m: 0.75, kb: 0.9 }; }
  /* 待機：保持距離、輪流出手 */
  function idle(e) { const md = e.md; if (!md) return false; if (e.st === 'hurt') return false;
    if (e.open > 0) { if (!/idle|break|stagger|recover/.test(e.an)) play(e, idleN(e), true); return true; }
    const enc = e.enc, mates = (e.mates || enc.units).filter(u => u !== e && u.st !== 'dead'), d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), want = HH() * md.range;
    if (e.mcd > 0) e.mcd--;
    /* r3.588.0：普攻（無地面警示）／近身技：沒有自訂 kit 的小頭目、隱藏王、試煉自動產生（取目前可用招式的第一個近戰動作） */
    if (e.mcd <= 1 && !e.D.kit && !mates.some(u => u.mv)) { const sz = Math.min(2.4, e.size || 1), L0 = md.pick ? md.pick(e) : md.moves;
      if (d < HH() * (1.3 + 0.35 * sz) && Math.random() < 0.45) { e.kit = { melee: autoMelee(e, L0, sz) }; if (e.kit.melee) { begin(e, '__melee'); e.mcd = S(rnd(1.0, 1.5) * (md.cdK || 1)); return true; } }
      if (md.range < 2.6 && d > HH() * (3.4 + sz * 0.4) && G.t > (e._cc || 0) && Math.random() < 0.5) { e._cc = G.t + S(5); e.kit = { melee: autoMelee(e, L0, sz), close: { an: walkN(e), at: 0.25, max: 3.4 + sz * 0.6, v: 24, jump: L0.some(s => s.jump) ? 1 : 0, stop: 0.9 + sz * 0.3 } }; begin(e, '__close'); e.mcd = S(1.0); return true; } }
    if (e.mcd <= 0 && !mates.some(u => u.mv) && d < want * 1.6) { const L = (md.pick ? md.pick(e) : md.moves).filter(s => s.t !== 'shift' || d < HH() * 1.5); if (L.length) { const s = L[Math.floor(Math.random() * L.length)]; begin(e, 'mini', { s }); if (md.onPick) md.onPick(e, s); e.mcd = S(rnd(1.4, 2.2) * (md.cdK || 1)); return true; } }
    const side = (e.idx % 2 ? 1 : -1) * 30;
    const off = Math.abs(d - want); if (e._mv ? off > HH() * 0.15 : off > HH() * 0.7) {   /* r3.251.0：遲滯＋調站位時面向主角（原本走一步停一步、原地左右掉頭） */
      e._mv = 1; const wn = walkN(e); if (e.an !== wn) play(e, wn, true); const f0 = e.face, far = Math.abs(H.x - e.x) > HH() * 3.5; if (walkTo(e, H.x - sgn(H.x - e.x) * want, H.y + side, md.spd || 1.8)) e._mv = 0; if (!far) e.face = f0; }
    else { e._mv = 0; const iN = idleN(e); if (e.an !== iN) play(e, iN, true); }
    { const tw = Math.abs(H.x - e.x) > 12 ? sgn(H.x - e.x) : e.face; if (tw !== e.face && !(e._mv && Math.abs(H.x - e.x) > HH() * 3.5)) { if ((e._ft = (e._ft || 0) + 1) > 12) { e.face = tw; e._ft = 0; } } else e._ft = 0; }
    return true; }
  function director(enc) { const v = enc.v; v.t = (v.t || 0) + 1;
    /* r3.588.0：副本小頭目組合技（兩人同場、一般難度起）：兩人同時出各自最重的一招，預兆 ×0.9；結束各破綻 1.5 秒 */
    if (/^mb_/.test(enc.id) && enc.units.length === 2) { const L = enc.units.filter(u => u.st !== 'dead'); if (v.pc === undefined) v.pc = S(14);
      if (L.length === 2 && --v.pc <= 0 && L.every(u => !u.mv && !(u.open > 0) && u.st !== 'hurt')) { v.pc = S(enc.diff >= 3 ? 20 : 26);
        for (const u of L) { const s = u.md.moves.filter(s => !/guard|counter|shift/.test(s.t)).sort((p, q) => q.m - p.m)[0]; if (s) begin(u, 'mini', { s: Object.assign({}, s, { at: s.at * 0.9 }), pair: 1 }); }
        B.kit.burstCue(L[0], '組合技：' + L[0].name.split('・').pop() + '＋' + L[1].name.split('・').pop()); } }
    if (v.bindT > 0) { v.bindT--; if (v.px !== undefined) { H.x = v.px; H.y = v.py; } } v.px = H.x; v.py = H.y; for (const s of v.mshots || []) s.t++; v.mshots = (v.mshots || []).filter(s => s.t < s.life);
    for (const e of enc.units) { if (e.st === 'dead') continue; if (e.inv > 0) e.inv--; if (e.open > 0) e.open--; if (e.mgc > 0) e.mgc--;
      if (!(e.md && e.md.noMugen) && enc.diff >= 3 && e.hp < e.hpMax * 0.5 && !e.mv && !(e.mgc > 0) && !enc.units.some(u => u !== e && u.mv)) { e.mgc = S(20); begin(e, 'mugen'); } } }
  /* 尾巴（白九尾分身） */
  function underBody(e, fr, s, fl, a) { const md = e.md; if (!md || !md.tails) return; const u = A.get(e.unit), r = u && u.act.kyubi_tail_sway; if (!r) return;
    const bx = e.x + (fl ? -1 : 1) * (fr[2] * 0.2 - fr[4]) * s, by = e.y - (fr[5] - fr[3] * 0.4) * s;
    for (let i = 0; i < md.tails; i++) { const t = i / (md.tails - 1), ang = (-75 + t * 85) * Math.PI / 180, f2 = A.frameAt(Object.assign({}, r, { loop: true }), G.t * TK + i * 110 + e.ph);
      ctx.save(); ctx.translate(bx, by); if (fl) ctx.scale(-1, 1); ctx.rotate(ang); ctx.globalAlpha = a; const k = s * 0.62; ctx.drawImage(u.imgs[f2[7]], f2[0], f2[1], f2[2], f2[3], -f2[4] * k, -f2[5] * k, f2[2] * k, f2[3] * k); ctx.restore(); } }
  function drawOver(enc) { const v = enc.v; for (const s of v.mshots || []) { const u = A.get(s.u), r = u && u.act[s.n]; if (!r) continue; const q = s.t / s.life, L = s.L, x = L[0] + (L[2] - L[0]) * q, y = L[1] + (L[3] - L[1]) * q, fr = r.f[0], k = HH() * 0.9 / fr[2];
      ctx.save(); ctx.translate(x, y - HH() * 0.7); ctx.rotate(Math.atan2(L[3] - L[1], L[2] - L[0])); ctx.drawImage(u.imgs[fr[7]], fr[0], fr[1], fr[2], fr[3], -fr[2] * k / 2, -fr[3] * k / 2, fr[2] * k, fr[3] * k); ctx.restore(); }
    if (v.bindT > 0) G.txt('縛', H.x, H.y - HH() * 1.45, 13, '#f0d070', 'center');
    for (const e of enc.units) { if (e.guard && e.st !== 'dead') G.txt('架勢', e.x, e.y - HH() * e.size * 1.2, 12, '#ffd76a', 'center'); }
    for (const e of enc.units) if (e.open > 0 && e.st !== 'dead') G.txt('破綻！', e.x, e.y - HH() * e.size * 1.15, 12, '#ffd76a', 'center'); }

  /* 晴明召喚：頭目分身（與召喚者同一場遭遇，不另算頭目獎勵） */
  function helper(owner, id, x, y, hp) { const md = DEF[id], u = A.get(md.u); if (!u) return null; const idleR = u.act[id + '_idle_right3q'], vh = idleR.f.map(f => f[5]).sort((p, q) => p - q)[idleR.f.length >> 1];
    const D = Object.assign({}, owner.D, { mv: Object.assign({}, owner.D.mv, MV), dir: 'right3q', nat: 1, brk: null, underBody, idle: e => idle(e) });
    const h = Object.assign({}, owner, { D, actor: id, md, unit: md.u, size: md.size, vh, ratio: md.size, x, y, mv: null, st: 'walk', boss: false, hp, hpMax: hp, nobar: 0, inv: 0, open: 0, shield: 0, flash: 0, kb: 0, idx: 70 + Math.floor(Math.random() * 20), mcd: S(1.5), an: 'idle', aloop: true, at: 0, summoned: 1, name: owner.name + '・' + id });
    G.E.push(h); return h; }
  const preGuard = e => { if (e.guard && e.mv && e.mv.s && e.mv.s.t === 'counter') { e.mv.cnt = 1; return true; } return false; };
  B.MINI = { DEF, MV, helper, idle, director, drawOver, underBody, preGuard, autoMelee, GX, GP, gx };

  /* 副本小頭目（兩兩一組） */
  const reg = (key, map, sub, a, b, na, nb) => B.reg(key, { name: na + '・' + nb, sub, unit: DEF[a].u, hpK: 5, atkK: 1.3, nat: 1, dir: 'right3q', map: [map],
    actors: [{ id: a, name: na, size: DEF[a].size, unit: DEF[a].u, moves: [] }, { id: b, name: nb, size: DEF[b].size, unit: DEF[b].u, moves: [] }], mv: MV, director, underBody, drawOver,
    idle: e => idle(e), init(enc) { enc.v = { mshots: [], t: 0 }; enc.units.forEach((e, i) => { e.md = DEF[e.actor]; e.mcd = S(1.0 + i * 0.9); e.mgc = 0; }); },
    finish(enc) { enc.v.mshots = []; enc.v.bindT = 0; }, preDamage: e => preGuard(e), onDamage(e) { if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; } });
  reg('mb_fuji2', 'D_FUJI_02', '富士山・小頭目', 'benkei', 'ise_yoshimori', '武藏坊弁慶', '伊勢義盛');
  reg('mb_fuji3', 'D_FUJI_03', '富士山・小頭目', 'kamei_shigekiyo', 'hitachibo_kaison', '龜井重清', '常陸坊海尊');
  reg('mb_sky2', 'D_SKY_02', '天空浮島・小頭目', 'byakko', 'suzaku', '白虎', '朱雀');
  reg('mb_sky3', 'D_SKY_03', '天空浮島・小頭目', 'seiryu', 'genbu', '青龍', '玄武');
  reg('mb_izumo3', 'D_IZUMO_03', '出雲大社・小頭目', 'zenki', 'goki', '前鬼', '後鬼');
  /* r3.671.0：擊退／震飛規則（依 2026-12-11_0900_DUNGEON_TRIAL_BOSS_PLAN_v1 第一批）
   *   打中主角時（26_boss hit → B.onHeroHit）依招式決定 [擊退, 震飛]；霸體／架勢照 knockHero 原規則減免。同一招 0.25 秒內只觸發一次。
   *   小頭目模板（含後山試煉守護、隱藏王）：依招式型別；s.kb 舊值（身高倍）改成擊退加成。
   *   副本頭目（義經／素戔嗚／晴明／熊靈・爐火）：逐招表，未列出的依傷害倍率。 */
  const KT = { arc: [2, 0], ring: [1.5, 1.0], guard: [1.5, 1.0], lane: [2.5, 0], drop: [0, 1.2], fan: [1.2, 0], cross: [1.2, 0], counter: [3, 0.8] };
  const KBOSS = {
    yoshitsune: { hasso: [1.2, 0.6], iai: [3, 0.4], combo: [2, 0], leap: [1.5, 1.2], sheath: [2, 0.5] },
    susanoo: { thrust: [2.5, 0], wave: [2.2, 0.5], tornado: [1.5, 1.2], bolt: [1, 1.0], yakumo: [3, 1.2], storm: [2.5, 0.6] },
    seimei: { talisman: [1.2, 0], fan: [1.5, 0], crane: [1.6, 0.4], taizan: [1.5, 1.5], array: [0.8, 0.8], summon: [1, 0] },
    ezo: { dualSlam: [2, 1.4], dualFire: [1.2, 1.2], roar: [2.4, 0], bite: [2, 0], shove: [3, 0.4], charge: [3, 0.8], slam: [1.6, 1.2], bolt: [1.2, 0], sweep: [1.8, 0], pillar: [0.6, 1.3], ember: [2, 0.6], serpent: [1.5, 0.5] }
  };
  KBOSS.ezo_shadow = KBOSS.ezo_shadow2 = KBOSS.ezo;
  const kbOf = (e, m) => { const mv = e.mv, id = e.enc && e.enc.id;
    if (mv && mv.s && KT[mv.s.t]) { const k = KT[mv.s.t]; return [k[0] + (mv.s.kb || 0) * 1.5, k[1]]; }
    if (mv && mv.q && mv.q[mv.j] && KT[mv.q[mv.j].t]) return KT[mv.q[mv.j].t];   // 無間連招
    const T = KBOSS[id]; if (T) return (mv && T[mv.k]) || (m >= 1.5 ? [2.2, 0.8] : m >= 1 ? [1.6, 0] : [1, 0]);
    if (e.md || /^(mb_|h_|t_)/.test(id || '')) return m >= 1.5 ? [2.2, 0.8] : m >= 1 ? [1.6, 0] : [1, 0];
    return null; };
  let kbT = -99; const ob0 = B.onHeroHit; B.onHeroHit = function (e, m) { if (ob0) ob0(e, m); if (!e || e.ally) return; const k = B.KBRULE.kbOf(e, m); if (!k || G.playT - kbT < 15) return; kbT = G.playT;
    if (k[0] && G.knockHero) G.knockHero(e.x, e.y, k[0]); if (k[1] && B.launchHero) B.launchHero(k[1]); };
  B.KBRULE = { KT, KBOSS, kbOf };
})();
