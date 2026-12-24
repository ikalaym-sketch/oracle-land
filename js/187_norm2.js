/* ============================================================
 * 檔名    : 187_norm2.js
 * Version : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.621  (2026-12-10)　無間機制特效：封柱升起/碎裂、勾玉碎裂、斬結；形代返祓去巨圖
 * 舊版    : r3.277.2  (2026-12-01)　頭目飛行物打中、飛完或戰鬥結束就消失
 * 舊版    : r3.272.0  (2026-11-30)　受擊三級：輕受擊不打斷第二下；重擊取消還沒出的第二下；破韌／倒地整招中斷
 * 舊版    : r3.270.1  (2026-11-30)　震地的地裂改用該頭目自己的圖集（酒吞、大禍津日神原本找不到圖）
 * 舊版    : r3.270.0  (2026-11-30)　普攻 A／B 套用到全部章節頭目、其他頭目與封務眾；新增衝撞、直線光束、召喚部下（鐵藏火槍兵）、咬中纏住（土蜘蛛）；大禍津日神依型態換招
 * 內容    : ・四種出招：近身（X 斬）、飛出去（飛行物）、落下（預警圈→從上方落下→裂地碎石）、震地（腳下預警→地裂擴散→碎石噴飛）。
 *           ・二連：基本 40%，生命低於 50% 再 +30%；每下照單招傷害。
 *               近身：站定，兩下間隔約 0.7 秒，中間轉身並往前踏半步，第二下換角度（交叉成 X），收招完才能動。
 *               非近身：施放完就能動；1 秒後同一招再來一次（重新瞄準、有預警），不用再播施放動作。
 *           ・頭目在射程內超過 2.5 秒沒出招 → 強制從普攻 A／B 挑一招（只對有普攻表的頭目）。
 *           ・一般怪：普攻打完有同樣的二連機率，第二下換角度（交叉成 X），中間不移動。
 * 依賴    : 26_boss（B.api、B.enc、B.onBegin）、88_rune（G.AFX）、139_foeai（FOEAI.meleeFx）、03_actors（oniStep 的 atk 狀態）。
 * ============================================================ */
(function () {
  'use strict';
  const H = G.H, SC = G.SC;
  const X2 = e => { const r = e.hp / e.hpMax; return Math.random() < 0.4 + (r < 0.5 ? 0.3 : 0); };   /* 二連機率 */
  /* ---------- 普攻表（頭目 id → 角色 id → [A, B]）：an＝動作、fx＝[圖集, 特效]、t＝類型 ---------- */
  const M = (an, u, f, t, o) => Object.assign({ an, fx: [u, f], t }, o || {}), C = 'fx_common', X = 'x2_core';
  const NA = {
    kama: { kama1: [M('spin', C, 'weapon_claw_b', 'melee'), M('storm', 'b_kama', 'kama_spin_wake', 'melee', { ring: 1 })],
      kama2: [M('throw', 'b_kama', 'kama_flying_sickle', 'proj'), M('bamboo', 'b_kama', 'kama_bamboo_impact', 'fall')] },
    kappa: { kappataisho: [M('bow', 'b_kappa', 'kappataisho_tide_wave', 'melee', { far: 1 }), M('shiko', 'b_kappa', 'kappataisho_falls_column', 'fall')] },
    kyubi: { kyubi: [M('whip', C, 'weapon_claw_a', 'melee'), M('howl', 'b_kyubi', 'kyubi_whip_arc', 'melee', { far: 1 })] },
    raiju: { raijuo: [M('claw', 'b_raiju', 'raijuo_claw_slash', 'melee'), M('dash', X, 'fx_dust', 'rush')] },
    oni: { oniking: [M('sweep', C, 'weapon_cut_b', 'melee'), M('slam', X, 'fx_crack_l', 'quake')] },
    orochi: { orochi: [M('head_fire', 'b_orochi', 'orochi_bite_impact', 'melee', { far: 1 }), M('head_water', 'b_orochi', 'orochi_water_beam', 'beam')] },
    osakabe: { osakabe: [M('fan', 'b_osakabe', 'osakabe_fan_orb', 'proj'), M('needle', 'b_osakabe', 'osakabe_needle', 'proj')] },
    shuten: { shuten: [M('combo', 'b_shuten', 'shuten_swing', 'melee'), M('slam', 'b_shuten', 'shuten_impact', 'quake')] },
    tsuchigumo: { tsuchigumo: [M('stab', 'b_tsuchigumo', 'tsuchigumo_leg_swish', 'melee'), M('bite', 'b_tsuchigumo', 'tsuchigumo_cocoon', 'melee', { bind: 48 })] },
    watatsumi: { watatsumi: [M('thrust', 'b_watatsumi', 'watatsumi_thrust_wake', 'melee', { far: 1 }), M('sweep', 'b_watatsumi', 'watatsumi_tail_wave', 'melee', { far: 1 })] },
    izanami: { izanami: [M('thunder', 'b_izanami', 'izanami_thunder', 'fall'), M('wisps', 'b_izanami', 'izanami_wisp', 'proj')] },
    omagatsuhi: { omagatsuhi: [M('sweep', 'b_omagatsuhi', 'omagatsuhi_sleeve', 'melee', { far: 1 }), M('omagatsuhi_magax_slam_right3q', 'b_omagatsuhi', 'omagatsuhi_impact', 'quake')],
      omagatsuhi_magaz: [M('omagatsuhi_magaz_slash1_right3q', 'b_omagatsuhi', 'omagatsuhi_slash', 'melee'), M('omagatsuhi_magaz_thrust_right3q', 'b_omagatsuhi', 'omagatsuhi_slash', 'melee', { far: 1 })] },
    ibaraki: { ibaraki: [M('claw', C, 'weapon_claw_a', 'melee'), M('slam', X, 'fx_crack_glow_l', 'quake')] },
    doma: { doma: [M('doma_edict_volley', C, 'skill_light_pillar_b', 'fall'), M('doma_paper_step', C, 'skill_lightning_strike_a', 'fall')] },
    yoshitsune: { yoshitsune: [M('yoshitsune_p1_diagonal_combo_right3q', C, 'weapon_cut_b', 'melee'), M('yoshitsune_p2_iai_right3q', X, 'fx_hit_pierce', 'melee', { far: 1 })] },
    susanoo: { susanoo: [M('susanoo_p2_slash2', C, 'weapon_cut_a', 'melee'), M('susanoo_p2_slash1', 'b_susanoo', 'fx_slash_horizontal', 'melee', { far: 1 })] },
    seimei: { seimei: [M('seimei_p2_fan_sweep', 'b_seimei', 'fx_fan_wave', 'melee', { far: 1 }), M('seimei_p1_talisman_cast', 'b_seimei', 'fx_talisman_bolt', 'proj')] },
    ezo: { bear: [M('bear_p1_claw_sweep', 'b_ezo', 'fx_claw_arc', 'melee')], hearth: [M('hearth_p2_hearth_sweep', 'b_ezo', 'fx_hearth_sweep', 'melee', { far: 1 })] },
    ezo_shadow: { bear: [M('bear_p1_claw_sweep', 'b_ezo', 'fx_claw_arc', 'melee')] }, ezo_shadow2: { hearth: [M('hearth_p2_hearth_sweep', 'b_ezo', 'fx_hearth_sweep', 'melee', { far: 1 })] },
    h_owl: { owl: [M('owl_O01', C, 'weapon_cut_a', 'melee'), M('owl_O13', X, 'fx_dust', 'melee')] },
    h_yorimitsu: { yorimitsu: [M('yorimitsu_R02', C, 'weapon_thrust_a', 'melee', { far: 1 }), M('yorimitsu_R04', C, 'weapon_cut_a', 'melee')] },
    h_takemikazuchi: { takemikazuchi: [M('takemikazuchi_T01', C, 'weapon_cut_a', 'melee'), M('takemikazuchi_boss_T09', C, 'weapon_cut_b', 'melee')] },
    h_enno: { enno: [M('enno_E01', C, 'projectile_release_b', 'proj'), M('enno_E13', C, 'skill_light_pillar_a', 'fall')] },
    h_chigaeshi: { chigaeshi: [M('stone_palm', 'b_chigaeshi', 'chigaeshi_boundary_press', 'melee'), M('stone_array', 'b_chigaeshi', 'chigaeshi_mugen_gate_trace', 'fall')] },
    h_katashiro: { katashiro: [M('staff_sweep', 'b_katashiro', 'katashiro_return_wave', 'melee', { far: 1 })]   /* r3.620.0：mugen_knot 是設結施法，不是橫掃；移除巨型紙刃 */ },
    fumu_gensaku: { gensaku: [M('cancel_seals', C, 'projectile_arrow_a', 'proj'), M('baton_line', C, 'weapon_cut_a', 'melee')] },
    fumu_tetsuzo: { tetsuzo: [M('flag_command', X, 'fx_muzzle', 'summon', { foe: 'ashigun', n: 2 }), M('spear_thrust', C, 'weapon_thrust_a', 'melee', { far: 1 })] },
    fumu_toki: { toki: [M('horizontal_cut', C, 'weapon_cut_a', 'melee'), M('return_cut', C, 'weapon_cut_b', 'melee')] } };
  const listOf = (enc, e) => { const T = NA[enc.id]; if (!T) return null; if (enc.id === 'omagatsuhi' && enc.v && enc.v.form === 'magaz') return T.omagatsuhi_magaz; return T[e.actor]; };
  G.NORM2 = { NA, X2 };
  const J = [];   /* 延後的第二下（非近身） */
  let A = null;   /* B.api */
  const AF = () => G.AFX;
  const S = s => Math.round(s * 60);
  const big = e => G.HERO_H * SC.depth(e.y) * (e.size || 1);
  const hk = y => G.HERO_H * SC.depth(y);
  function face(e) { if (Math.abs(H.x - e.x) > 4) e.face = Math.sign(H.x - e.x); }
  /* 共用：碎石噴飛＋揚塵＋震動 */
  /* 碎石：x2_core 的 fx_debris 是 4 種石塊（不是動畫）→ 當粒子拋出去：往外飛、拋物線落地、彈一下後淡出 */
  function debris(x, y, k, n) { n = n || 10; const F = AF(); if (G.ICO && G.ICO.burst) G.ICO.burst({ x, y }, 'fxp_rock_chip', Math.round(n / 2), { z: 0.35 });
    if (F) F.play('x2_core', 'fx_dust', { x, y, size: k * 2.2, by: 'w', sy: 0.45, tpf: 4, a: 0.7, tint: '196,168,128', layer: 'g' });   /* 貼地揚塵環（染成土色） */
    if (!F || !G.KF || !G.KF.add) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, sp = k * (0.025 + Math.random() * 0.035), vx = Math.cos(a) * sp, vy = Math.sin(a) * sp * 0.4, v0 = k * (0.05 + Math.random() * 0.05), g = k * 0.0035, fi = i % 4, sz = k * (0.12 + Math.random() * 0.12), rot = (Math.random() - 0.5) * 0.3, life = 46;
      G.KF.add(life, 'o', (c, u) => { let z = v0 * u - g * u * u / 2, bx = 0; const tl = 2 * v0 / g; if (u > tl) { const u2 = u - tl; z = Math.max(0, v0 * 0.3 * u2 - g * u2 * u2 / 2); bx = 1; }
        const px = x + vx * Math.min(u, tl * 1.3), py = y + vy * Math.min(u, tl * 1.3) - z; F.fr('x2_core', 'fx_debris', fi, px, py, { size: sz, ang: rot * Math.min(u, tl) * (bx ? 0.3 : 1), a: Math.min(1, (life - u) / 10) }); }); } }
  function crack(x, y, k, s, u) { if (AF()) AF().play(u || 'x2_core', s || 'fx_crack_m', { x, y, size: k, by: 'w', sy: 0.55, tpf: 5, hold: 20, layer: 'g' }); }
  G.NORM2.debris = (...a) => debris(...a); G.NORM2.crack = (...a) => crack(...a);
  /* ---------- 每一下的實際效果 ---------- */
  function meleeHit(e, d, second) { const k = big(e), x = e.x + e.face * k * 0.85, y = e.y - k * 0.45;
    const ang = (second ? -0.75 : 0.55) * (d.ring ? 0 : 1);   /* 第二下換角度 → 交叉成 X */
    if (G.BOSS.mf && G.BOSS.mf(e, 'jab', { x: d.ring ? e.x : e.x + e.face * k * (d.far ? 1.1 : 0.8), y: e.y, r: k * (d.far ? 1.2 : 0.95) / G.HERO_H, i: second ? 1 : 0, last: !!second, claw: /claw|bite/.test(d.fx[1]) })) { /* 新特效（頭目檔 D.vf.jab） */ } else if (AF()) AF().play(d.fx[0], d.fx[1], { x: d.ring ? e.x : x, y: d.ring ? e.y - k * 0.15 : y, size: k * (d.ring ? 2.2 : d.far ? 2.4 : 2.0), by: 'w', flip: e.face < 0, ang: e.face < 0 ? -ang : ang, tpf: 3, sy: d.ring ? 0.5 : undefined });
    const ok = d.ring ? A.inCircle(e.x, e.y, k * 1.25) : A.inCircle(e.x + e.face * k * (d.far ? 1.3 : 0.8), e.y, k * (d.far ? 1.2 : 0.95)); if (ok && A.hit(e, 1.1) && d.bind) { H._stn = Math.max(H._stn || 0, d.bind); if (AF()) AF().play(d.fx[0], d.fx[1], { x: H.x, y: H.y - hk(H.y) * 0.5, size: hk(H.y) * 1.1, by: 'h', tpf: 4, hold: d.bind - 16 }); } G.SC.shake = Math.max(G.SC.shake || 0, 3); }
  function fallAt(e, d, x, y) { const k = hk(y);
    if (AF()) AF().play(d.fx[0], d.fx[1], { x, y: y + k * 0.05, size: k * 1.9, by: 'h', anc: 'b', tpf: 3 });
    crack(x, y, k * 1.6); debris(x, y, k, 8); G.SC.shake = Math.max(G.SC.shake || 0, 5); if (A.inCircle(x, y, k * 0.9)) A.hit(e, 1.2); }
  function quakeAt(e, d, x, y) { const k = big(e);
    if (!(G.BOSS.mf && G.BOSS.mf(e, 'quake', { x, y, r: k * 1.7 / G.HERO_H, nm: 1 }))) { crack(x, y, k * 2.6, d.fx[1], d.fx[0]); setTimeout(() => crack(x + e.face * k * 0.6, y, k * 1.6, 'fx_crack_glow_m'), 120);   /* 地裂往外擴散 */
    debris(x, y, k, 16); } G.SC.shake = Math.max(G.SC.shake || 0, 8); if (A.inCircle(x, y, k * 1.7)) A.hit(e, 1.25); }
  function projFrom(e, d) { const k = big(e), sx = e.x + e.face * k * 0.6, sy = e.y - k * 0.5, tx = H.x, ty = H.y - hk(H.y) * 0.45, L = Math.hypot(tx - sx, ty - sy) || 1, sp = hk(H.y) * 0.16, life = Math.max(12, Math.min(90, Math.round(L / sp) + 8));
    const ux = (tx - sx) / L, uy = (ty - sy) / L, p = { e, x: sx, y: sy, t: 0, life, hit: 0 };
    if (AF()) AF().play(d.fx[0], d.fx[1], { at: u => { if (u > life || p.hit || p.gone) return null; return [sx + ux * sp * u, sy + uy * sp * u, 0]; }   /* r3.277.2：打中、飛完或戰鬥結束就消失（原本 loop 99 次停在終點） */, size: k * 0.9, by: 'w', flip: ux < 0, tpf: 3, loop: 99, fade: 4 });
    J.push({ k: 'proj', p, ux, uy, sp }); }
  function beamWarn(e, m) { const k = big(e), a = Math.atan2(H.y - e.y, H.x - e.x), L = k * 6; m.bx = e.x + Math.cos(a) * L; m.by = e.y + Math.sin(a) * L * 0.6; A.lane(e.x, e.y, m.bx, m.by, k * 0.6, m.W || S(0.6)); }
  function beamFire(e, d, m) { const k = big(e), ang = Math.atan2(m.by - e.y, m.bx - e.x), mx = (e.x + m.bx) / 2, my = (e.y + m.by) / 2 - k * 0.4;
    if (AF()) AF().play(d.fx[0], d.fx[1], { x: mx, y: my, size: Math.hypot(m.bx - e.x, m.by - e.y), by: 'w', ang, tpf: 3 }); if (A.inLane(e.x, e.y, m.bx, m.by, k * 0.6)) A.hit(e, 1.2); G.SC.shake = Math.max(G.SC.shake || 0, 4); }
  /* ---------- 登錄成頭目的招式 ---------- */
  function mvDef(d) {
    if (d.t === 'melee') return {
      go(e, m) { face(e); A.play(e, d.an); const k = big(e); A.circle(e.x + e.face * k * (d.ring ? 0 : 0.8), e.y, k * (d.ring ? 1.25 : d.far ? 1.2 : 0.95), S(0.55)); m.W = S(0.55); m.two = X2(e); },
      step(e, m) { if (m.t === m.W) meleeHit(e, d, 0);
        if (!m.two) return m.t >= m.W + S(0.45);
        const t2 = m.W + S(0.7); if (m.t === t2 - S(0.3)) { face(e); A.play(e, d.an); const k = big(e), nx = e.x + e.face * k * 0.3; if (SC.walkable(nx, e.y) && Math.abs(H.x - e.x) > k * 0.6) e.x = nx; }   /* 兩下中間：轉身、踏半步 */
        if (m.t === t2) meleeHit(e, d, 1); return m.t >= t2 + S(0.45); } };
    if (d.t === 'rush') return {   /* 衝撞：直線預警 → 0.3 秒衝到你原本的位置 → 揚塵 */
      go(e, m) { face(e); A.play(e, d.an); m.W = S(0.6); m.sx = e.x; m.sy = e.y; const k = big(e), L = Math.min(k * 4, Math.hypot(H.x - e.x, H.y - e.y) + k * 0.6), a = Math.atan2(H.y - e.y, H.x - e.x);
        m.x1 = e.x + Math.cos(a) * L; m.y1 = e.y + Math.sin(a) * L * 0.6; m.two = X2(e); A.lane(e.x, e.y, m.x1, m.y1, k * 0.8, m.W); },
      step(e, m) { if (m.t > m.W && m.t <= m.W + 18) { const q = (m.t - m.W) / 18, nx = m.sx + (m.x1 - m.sx) * q, ny = m.sy + (m.y1 - m.sy) * q; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; }
          if (!m.hit && A.inCircle(e.x, e.y, big(e) * 0.8)) { m.hit = 1; A.hit(e, 1.2); } }
        if (m.t === m.W + 18) { if (AF()) AF().play(d.fx[0], d.fx[1], { x: e.x, y: e.y, size: big(e) * 2, by: 'w', sy: 0.5, tpf: 4, tint: '196,168,128', layer: 'g' }); if (m.two) J.push({ k: 'again', e, d, t: S(1), warn: S(0.6) }); }
        return m.t >= m.W + 18 + S(0.4); } };
    if (d.t === 'beam') return {   /* 直線光束：預警帶 → 一出就打整條 */
      go(e, m) { face(e); A.play(e, d.an); m.W = S(0.75); m.two = X2(e); beamWarn(e, m); },
      step(e, m) { if (m.t === m.W) { beamFire(e, d, m); if (m.two) J.push({ k: 'beam', e, d, t: S(1), warn: S(0.6) }); } return m.t >= m.W + S(0.45); } };
    if (d.t === 'summon') return {   /* 召喚部下（鐵藏：火槍兵），場上最多 3 個 */
      go(e, m) { face(e); A.play(e, d.an); m.W = S(0.6); },
      step(e, m) { if (m.t === m.W) { const live = G.E.filter(o => o._sumBy === e && o.st !== 'dead').length; for (let i = 0; i < Math.min(d.n || 2, 3 - live); i++) { const k = big(e), x = e.x - e.face * k * (0.8 + i * 0.5), y = e.y + (i ? 30 : -30), o = G.spawnOni(x, y, 20, e.lv || 1, d.foe); if (o) { o._sumBy = e; o.qid = e.qid; } }
          if (AF()) AF().play(d.fx[0], d.fx[1], { x: e.x - e.face * big(e) * 0.8, y: e.y - big(e) * 0.4, size: big(e) * 0.8, by: 'w', tpf: 3 }); } return m.t >= m.W + S(0.5); } };
    if (d.t === 'proj') return {
      go(e, m) { face(e); A.play(e, d.an); m.W = S(0.5); m.two = X2(e); A.lane(e.x, e.y, H.x, H.y, hk(H.y) * 0.4, m.W); },
      step(e, m) { if (m.t === m.W) { projFrom(e, d); if (m.two) J.push({ k: 'again', e, d, t: S(1), warn: S(0.4) }); } return m.t >= m.W + S(0.35); } };
    if (d.t === 'fall') return {
      go(e, m) { face(e); A.play(e, d.an); m.W = S(0.7); m.x = H.x; m.y = H.y; m.two = X2(e); A.circle(m.x, m.y, hk(m.y) * 0.9, m.W); },
      step(e, m) { if (m.t === m.W) { fallAt(e, d, m.x, m.y); if (m.two) J.push({ k: 'again', e, d, t: S(1), warn: S(0.6) }); } return m.t >= m.W + S(0.4); } };
    if (d.t === 'quake') return {
      go(e, m) { face(e); A.play(e, d.an); m.W = S(0.7); m.two = X2(e); A.circle(e.x, e.y, big(e) * 1.7, m.W); },
      step(e, m) { if (m.t === m.W) { quakeAt(e, d, e.x, e.y); if (m.two) J.push({ k: 'again', e, d, t: S(1), warn: S(0.5) }); } return m.t >= m.W + S(0.4); } };
  }
  /* 延後第二下與飛行物（每格） */
  function tick() { const B = G.BOSS; for (const j of J) { j.t--;
      const e = j.e || (j.p && j.p.e), live = e && e.st !== 'dead' && B.enc && !B.enc.done;
      if (!live) { j.dead = 1; if (j.p) j.p.gone = 1; continue; }
      if (j.k === 'proj') { const p = j.p; p.t++; p.x += j.ux * j.sp; p.y += j.uy * j.sp; if (!p.hit && A.inCircle(p.x, p.y + hk(H.y) * 0.45, hk(H.y) * 0.5)) { p.hit = 1; A.hit(e, 1.0); } if (p.t >= p.life) j.dead = 1; continue; }
      if (j.k === 'beam') { if (j.t === j.warn) { j.m = {}; beamWarn(e, j.m); } if (j.t <= 0) { j.dead = 1; beamFire(e, j.d, j.m); } continue; }
      if (j.k === 'again') { const d = j.d;
        if (j.t === j.warn && d.t !== 'rush') { j.x = d.t === 'quake' ? e.x : H.x; j.y = d.t === 'quake' ? e.y : H.y; if (d.t === 'proj') A.lane(e.x, e.y, H.x, H.y, hk(H.y) * 0.4, j.warn); else A.circle(j.x, j.y, d.t === 'quake' ? big(e) * 1.7 : hk(j.y) * 0.9, j.warn); }
        if (j.t <= 0) { j.dead = 1; if (d.t === 'rush') { if (!e.mv) A.begin(e, 'nRush', { _d: d }); } else if (d.t === 'proj') projFrom(e, d); else if (d.t === 'fall') fallAt(e, d, j.x, j.y); else quakeAt(e, d, j.x, j.y); } } }
    for (let i = J.length - 1; i >= 0; i--) if (J[i].dead) J.splice(i, 1); }
  /* 強制出招：射程內 2.5 秒沒出招 */
  function force() { const B = G.BOSS, enc = B && B.enc; if (!enc || enc.done || G.DLG.active() || G.mode !== 'play' || !NA[enc.id]) return;
    for (const e of enc.units) { if (e.st === 'dead' || e.ally || !listOf(enc, e)) continue;
      if (e.mv || e.open > 0 || e.rec > 0 || e.stun > 0 || e.st === 'hurt' || e.dizzy) { e._idle = 0; continue; }
      const k = big(e), d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.6); if (d > k * 4.5) { e._idle = 0; continue; }
      if (++e._idle >= S(2.5)) { e._idle = 0; A.begin(e, Math.random() < 0.5 ? 'nA' : 'nB'); } } }
  const CACHE = new Map(), defOf = d => { let r = CACHE.get(d); if (!r) { r = mvDef(d); CACHE.set(d, r); } return r; };
  /* nA／nB：出招當下依頭目、角色（與型態）查表 */
  const WRAP = { nA: 0, nB: 1 }, mvW = { nRush: { go(e, m) { m._d = defOf(Object.assign({}, m._d, { _2: 1 })); m._d.go(e, m); m.two = 0; }, step(e, m) { return m._d.step(e, m); } } }; for (const k in WRAP) mvW[k] = { go(e, m) { const L = listOf(e.enc, e); const d = L && (L[WRAP[k]] || L[0]); if (!d) { m._x = 1; return; } m._d = defOf(d); return m._d.go(e, m); },
    step(e, m) { return m._x || !m._d ? true : m._d.step(e, m); } };
  (function hkB(n) { n = n || 0; const B = G.BOSS; if (!B || !B.api || !B.start || !G.fxStep) { if (n < 400) setTimeout(() => hkB(n + 1), 50); return; } A = B.api;
    const bs0 = B.start; B.start = function (id) { const enc = bs0.apply(this, arguments); try { const T = NA[id];
        if (enc && T) { const D = enc.D; D.mv = D.mv || {}; D.mv.nA = mvW.nA; D.mv.nB = mvW.nB; D.mv.nRush = mvW.nRush;
          for (const u of enc.units) if (u.def0 && u.def0.moves && !u.def0._n2 && listOf(enc, u)) { u.def0._n2 = 1; u.def0.moves = u.def0.moves.concat(['nA', 'nB']); } } }   /* 用共用派招的頭目（鎌鼬）：普攻也排進輪替 */
      catch (x) { console.warn('norm2', x); } return enc; };
    const ob0 = B.onBegin; B.onBegin = function (e, m) { if (e) e._idle = 0; return ob0 && ob0.apply(this, arguments); };
    const fs0 = G.fxStep; G.fxStep = function () { fs0.apply(this, arguments); try { if (J.length) tick(); force(); } catch (x) { console.warn('norm2 tick', x); } }; })();
  /* ======================= 受擊三級（D02） ======================= */
  /* 輕受擊：不打斷（一般怪的第二下照樣砍出來）；重擊（大招、big）：取消還沒出的第二下；破韌／倒地：整招中斷 */
  const drop = e => { for (const j of J) if (j.e === e && j.k !== 'proj') j.dead = 1; };
  (function hkDm() { if (!G.damageOni || !A) return setTimeout(hkDm, 60); const d0 = G.damageOni; G.damageOni = function (e, mult, big) {
      if (!e || e.st === 'dead') return d0.apply(this, arguments);
      const brk0 = e._brkT, mob2 = !e.bb && e._x2 && e.st === 'atk' ? { t: e.t, h: e.atkHit, ms: e.atkMs, hold: e.hold } : null;
      const r = d0.apply(this, arguments);
      if (e.bb) { const m = e.mv; if (m && m._d) { if (e._brkT !== brk0 || e.st === 'dead') { drop(e); if (e.st !== 'dead') A.end(e); } else if (big) { m.two = false; drop(e); } } else if (big || e._brkT !== brk0) drop(e); }
      else if (mob2) { if (!big && e.st === 'hurt' && e.hp > 0) { e.st = 'atk'; e.t = mob2.t; e.atkHit = mob2.h; e.atkMs = mob2.ms; e.hold = mob2.hold; }   /* 輕受擊：第二下不被打斷 */
        else if (e.st !== 'atk') e._x2 = 0; }
      return r; }; })();
  /* ======================= 一般怪：普攻二連（交叉成 X） ======================= */
  (function hkO() { if (!G.oniStep || !G.FOEAI || !G.FOEAI.meleeFx) return setTimeout(hkO, 60);
    const os0 = G.oniStep; G.oniStep = function (e) { const was = e && e.st === 'atk' && !e.mv && !e.bb && !e.boss; const r = os0.apply(this, arguments);
      if (was && e.st === 'walk' && !e.mv && e.hp > 0 && !e.ally && !e.stun) {
        if (!e._x2 && X2(e)) { e._x2 = 1; face(e); e.st = 'atk'; e.t = 0; e.atkHit = false; e.hold = 0; e.atkMs = 1400; }   /* 第二下：約 0.67 秒後判定，中間不移動 */
        else { e._x2 = 0; } }
      return r; };
    const mf0 = G.FOEAI.meleeFx; G.FOEAI.meleeFx = function (e) { if (!e || !e._x2) return mf0.apply(this, arguments); const A0 = G.AFX, p0 = A0 && A0.play;
      if (!p0) return mf0.apply(this, arguments); A0.play = function (u, n, o) { if (o && o.ang !== undefined) o = Object.assign({}, o, { ang: -(o.ang || 0) - (e.face < 0 ? -0.7 : 0.7) }); return p0.call(this, u, n, o); };
      try { return mf0.apply(this, arguments); } finally { A0.play = p0; } }; })();
})();
