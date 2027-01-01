/* ==========================================================================
 * 神諭之地 — 27_boss_chapters.js
 * 版本    : r3.883.0  (2027-01-01)　名牌與地上的光都跟著自己的人或物件；大型物件不再比人小；人與物件不可穿越、同伴鬆散站位；新音效上線（受擊、倒下、出招、環境音）；名牌換人、音樂換場、追蹤箭、迎親隊與燈籠修正
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 章節頭目 14 位
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            270　27_boss_kappa
 *            290　29_boss_kyubi
 *            300　30_boss_raiju
 *            310　31_boss_oni
 *            320　32_boss_orochi
 *            330　33_boss_osakabe
 *            340　34_boss_shuten
 *            350　35_boss_tsuchigumo
 *            360　36_boss_watatsumi
 *            370　37_boss_izanami
 *            380　38_boss_omagatsuhi
 *            390　39_boss_ibaraki
 *            400　40_boss_doma
 *            410　41_boss_yoshitsune
 * ========================================================================== */

/* ■ 27_boss_kappa
 * 說明    : 第二章頭目「河童大將」（河灣小徑 W_R02_06），P3 原圖（原圖面向右）。
 *           ‧ 招式：張手推擠／河童連推／水砲／甲殼翻滾／漲潮／河童兵召喚／瀑布水壓／必殺・河童大相撲／無間・淵主之皿。
 *           ‧ 階段：血量 <66% 二階、<33% 三階（進場即大相撲）；無間難度且 <15% 四階。換階 2 秒無敵＋四股踏地。
 *           ‧ 頭頂之皿：受到傷害的 32% 打在皿上（皿血量＝最大血量 10%），破皿後換破皿圖、移動 ×0.7、水砲變短、不能再蓄皿。
 *           ‧ 大相撲：最多五推，推出瞬間「架勢或閃身」＝完美；三完美給 3 秒破綻、五完美 5 秒；被推中一次即中斷。
 * 依賴    : 26_boss（G.BOSS.reg／api）、03_actors（spawnOni、hurtHero）。
 */
G.MOD(270, '27_boss_kappa', (function () {
  'use strict';
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, inCircle, hit, walkTo, S, rnd, sgn, begin, TK, HH } = B.api;
  const N = 'kappataisho';
  const mouth = e => [e.x + e.face * HH() * e.size * 0.36 * SC.depth(e.y), e.y - HH() * e.size * 0.62 * SC.depth(e.y)];
  const head = e => [e.x + e.face * HH() * e.size * 0.12, e.y - HH() * e.size * 0.95 * SC.depth(e.y)];
  const spd = e => (e.broken ? 0.7 : 1) * (e.enc.v.water && H.y > 0 && e.y < e.enc.v.midY ? 1.3 : 1);
  const splash = (e, x, y, k) => fx(e, N + '_water_splash', x, y - HH() * 0.3 * (k || 1), { s: sc(e) * (k || 1) });
  function knock(e, px) { for (let i = 0; i < 6; i++) { const nx = H.x + e.face * px / 6; if (SC.walkable(nx, H.y)) H.x = nx; } }

  /* 推擠共用：預兆 tl 秒 → 推出（判定一次）；回傳 0 進行中、1 命中、2 被完美格擋、3 落空 */
  function pushStep(e, m, tl, opt) {
    const t0 = S(tl);
    if (m.t === 1) { e.face = sgn(H.x - e.x); play(e, 'push'); m.pz = lane(e.x, e.y, e.x + e.face * HH() * 1.9, e.y, HH() * 0.7, t0, opt && opt.gold ? '240,200,80' : '230,60,40'); }
    if (m.t < t0) { e.at = Math.min(e.at, 130); if (opt && opt.chase) { walkTo(e, H.x - e.face * HH() * 1.5, H.y, 1.4 * spd(e)); e.face = sgn(H.x - e.x); m.pz.x0 = e.x; m.pz.y0 = m.pz.y1 = e.y; m.pz.x1 = e.x + e.face * HH() * 1.9; } return 0; }
    if (m.t === t0) e.at = 280;
    if (m.t === t0 + 6) { const rx = (H.x - e.x) * e.face, inR = rx > -10 && rx < HH() * 2.0 && Math.abs(H.y - e.y) < 30;
      fx(e, N + '_push_impact', e.x + e.face * HH() * 1.3, e.y - HH() * 0.5, { s: sc(e) * 1.2 }); if (B.coneFx) { B.coneFx(e.x + e.face * HH() * 0.9, e.y - HH() * 0.6, e.face, HH() * 1.1, ['#3f9be0', '#e2f5ff', '#1b384a'], 0.8); B.impactFx(e.x + e.face * HH() * 1.4, e.y, 1.0, ['#9a8a5a', '#efe2c0', '#2a2010']); }   /* r3.620.0：張手推擠——掌風＋塵 */
      if (!inR) return 3;
      if (opt && opt.parry && (H.inv > 0 || (H.guard && sgn(e.x - H.x) === H.face))) { G.spawnFx('feedback_guard_a', 0, H.x + H.face * 12, H.y - HH() * 0.55, H.face, 1.6); G.hitstop = 5; SC.shake = 5; return 2; }
      if (hit(e, (opt && opt.m) || 1.3)) { knock(e, HH() * 0.9); return 1; } return 3; }
    return 0;
  }

  const MV = {
    /* 張手推擠：預兆 0.6s → 掌推（四個手勢只算一次）→ 收招 0.28s */
    push: { go(e, m) {}, step(e, m) { const r = m.r || pushStep(e, m, 0.6, { chase: 1 }); if (r && !m.r) { m.r = r; m.te = m.t; } return m.r && m.t > m.te + 44 + S(0.28); } },
    /* 河童連推：一般推 → 短推（預兆 0.3s、收招 0.12s） */
    push2: { go(e, m) { m.n = 0; }, step(e, m) {
        if (!m.r) { const r = pushStep(e, m, m.n ? 0.3 : 0.6, { chase: 1 }); if (r) { m.r = r; m.te = m.t; } return false; }
        if (m.n === 0 && m.t > m.te + 16) { m.n = 1; m.r = 0; m.t = 0; return false; }
        return m.n === 1 && m.t > m.te + 30 + S(0.12); } },
    /* 水砲：張嘴預兆 0.75s（直線危險區）→ 水柱 0.85s（判定一次）→ 收招 0.25s；破皿射程縮短 */
    spit: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'spit'); const [mx, my] = mouth(e); m.L = HH() * (e.broken ? 4.6 : 6.6); m.x0 = mx; m.y0 = e.y; lane(mx, e.y, mx + e.face * m.L, e.y, HH() * 0.55, S(0.75), '90,160,230'); },
      step(e, m) { const T = S(0.75), Bm = S(0.85);
        if (m.t < T) { e.at = Math.min(e.at, 400); return false; }
        if (m.t < T + Bm) { e.at = 560; if (m.t === T) { if (G.SFX) G.SFX.play('b03', { cl: 'elB', x: e.x, y: e.y }); const [mx, my] = mouth(e); e.enc.v.jets.push({ e, x: mx, y: my, gy: e.y, L: m.L, face: e.face, t: 0, life: Bm }); }
          if (!m.hit && m.t > T + 6 && inLane(m.x0, m.y0, m.x0 + e.face * m.L, m.y0, HH() * 0.55)) m.hit = hit(e, 1.4);
          if (m.t === T + 10) splash(e, m.x0 + e.face * m.L, e.y); return false; }
        if (m.t === T + Bm) e.at = 700; return m.t > T + Bm + S(0.25); } },
    /* 甲殼翻滾：四股預兆 0.9s → 縮殼直線翻滾（約 8 身，破皿 ×0.75 速）→ 濺水收招 0.4s */
    roll: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'shiko'); const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1;
        m.dx = dx / d; m.dy = Math.max(-0.35, Math.min(0.35, dy / d)); const L = HH() * (m.len || 8); m.sp = 10.8 * (e.broken ? 0.75 : 1);
        [m.ex, m.ey] = B.api.dashEnd(e.x, e.y, m.dx, m.dy, L); lane(e.x, e.y, m.ex, m.ey, HH() * 0.8, S(0.9)); },
      step(e, m) { const T = S(0.9);
        if (m.t < T) return false;
        if (m.t === T) play(e, 'roll', true);
        if (!m.done) { const ok = !walkTo(e, m.ex, m.ey, m.sp) && Math.hypot(m.ex - e.x, m.ey - e.y) > m.sp; if (Math.abs(m.dx) > 0.1) e.face = sgn(m.dx); if ((m.t & 3) === 0 && B.impactFx) { B.impactFx(e.x - m.dx * HH() * 0.8, e.y, 0.9, ['#9a8a5a', '#efe2c0', '#2a2010']); if (B.inkFx) B.inkFx('P3_4', e.x - m.dx * HH() * 0.5, e.y - HH() * 0.2, HH() * 0.9, ['#3f9be0', '#e2f5ff', '#1b384a'], { life: 360, sy: 0.6 }); }   /* r3.620.0：甲殼翻滾——一路揚塵濺水 */
          if (!m.hit && inCircle(e.x, e.y, HH() * 0.85)) { m.hit = hit(e, 1.5); if (m.hit) knock(e, HH() * 0.6); }
          if (!ok) { m.done = m.t; splash(e, e.x + e.face * 20, e.y, 1.2); SC.shake = 5; play(e, 'idle', true); } return false; }
        return m.t > m.done + S(0.4); } },
    /* 漲潮：四股踏地 4 下（0.5／0.45／0.45／0.5s）→ 上半場淹水 14s（升降各 2s）；主角在水裡移動變慢、河童變快 */
    tide: { go(e, m) { m.i = 0; m.nx = 0; },
      step(e, m) { const T = [0.5, 0.45, 0.45, 0.5];
        if (m.i < 4) { if (m.t === m.nx + 1) { play(e, 'shiko'); e.adur = T[m.i] * 1000; }
          if (m.t === m.nx + S(T[m.i] * 0.6)) { splash(e, e.x - e.face * 18, e.y, 0.9); SC.shake = 3 + m.i; }
          if (m.t >= m.nx + S(T[m.i])) { m.nx = m.t; m.i++; if (m.i === 4) { e.adur = 0; const v = e.enc.v; v.water = { t: 0, life: S(14) }; G.UI.toast('河水漲上來了！上半場移動變慢'); } } return false; }
        return m.t > m.nx + S(0.3); } },
    /* 河童兵召喚：四股 0.5s → 兩側濺水各叫出一隻（同時最多 2 隻）→ 收招 0.7s */
    summon: { go(e, m) { play(e, 'shiko'); },
      step(e, m) { if (m.t === S(0.5)) { const v = e.enc.v; v.minions = v.minions.filter(x => x.st !== 'dead');
          const need = 2 - v.minions.length; for (let i = 0; i < need; i++) { const x = e.x + (i ? 1 : -1) * HH() * 2.2, y = e.y + (i ? 30 : -30), p = SC.walkable(x, y) ? [x, y] : SC.snap(x, y, 'open');
            splash(e, p[0], p[1]); const k = G.spawnOni(p[0], p[1], 12, Math.max(1, e.lv - 4), i ? 'akakappa' : 'aokappa'); if (k) v.minions.push(k); } }
        return m.t > S(0.5) + S(0.7); } },
    /* 瀑布水壓：蓄力 0.3s → 主角位置依序 3 道瀑布（間隔 0.25s，各預兆 0.9s）→ 收招 1.2s */
    falls: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'spit'); m.c = []; },
      step(e, m) {
        if (m.t < S(0.3)) { e.at = Math.min(e.at, 140); return false; }
        [0, 0.25, 0.5].forEach((o, i) => { if (m.t === S(0.3 + o)) { const x = H.x + rnd(-14, 14), y = H.y + rnd(-8, 8); m.c.push({ x, y, at: m.t + S(0.9) }); circle(x, y, HH() * 0.8, S(0.9), '90,160,230'); } });
        for (const c of m.c) if (m.t === c.at) { e.enc.v.cols.push({ e, x: c.x, y: c.y, t: 0, life: 36 }); if (inCircle(c.x, c.y, HH() * 0.8)) hit(e, 1.2); }
        for (const c of m.c) if (m.t === c.at + 8) { splash(e, c.x, c.y, 1.1); SC.shake = 3; }
        return m.t > S(0.3 + 0.5 + 0.9) + S(1.2); } },
    /* 必殺・河童大相撲：土俵登場 → 鞠躬 → 最多五推（預兆首 1.2s、之後 0.9s 起）→ 結果 */
    ult: { go(e, m) { const v = e.enc.v; v.ring = { x: (e.x + H.x) / 2, y: (e.y + H.y) / 2, t: 0 }; m.ph = 0; m.n = 0; m.perfect = 0; G.UI.banner('必殺・河童大相撲', '推出瞬間「架勢」或「閃身」＝完美格擋'); play(e, 'walk', true); },
      step(e, m) { const T = [0.75, 0.62, 0.55, 0.5, 0.46];
        if (m.ph === 0) { walkTo(e, H.x + sgn(e.x - H.x) * HH() * 1.8, H.y, 1.6 * spd(e)); if (m.t > S(0.75)) { m.ph = 1; m.t0 = m.t; e.face = sgn(H.x - e.x); play(e, 'bow'); } return false; }
        if (m.ph === 1) { if (m.t > m.t0 + 50) { m.ph = 2; m.sub = { t: 0 }; } return false; }
        if (m.ph === 2) { const s = m.sub; s.t++; const tl = Math.max(m.n ? 0.9 : 1.2, T[m.n]); const r = s.r || pushStep(e, s, tl, { parry: 1, chase: 1, gold: 1, m: 2.0 });
          if (r && !s.r) { s.r = r; s.te = s.t; if (r === 2) { m.perfect++; G.NUMS.push({ x: H.x, y: H.y - HH() * 1.2, v: '完美 ' + m.perfect, gold: true, t: 0 }); } if (r === 1) { m.ph = 4; m.t0 = m.t; play(e, 'shiko'); G.UI.toast('被推出去了…'); return false; } }
          if (s.r && s.t > s.te + (s.r === 2 ? S(0.32) : 20)) { m.n++; if (m.n >= 5) { m.ph = 3; m.t0 = m.t; } else m.sub = { t: 0 }; } return false; }
        if (m.ph === 3) {   // 五推結束：完美數決定破綻
          if (m.t === m.t0 + 1) { const op = m.perfect >= 5 ? 5 : m.perfect >= 3 ? 3 : 1; m.open = S(op); play(e, 'bow'); if (m.perfect >= 3) G.UI.banner('相撲勝利', '完美 ' + m.perfect + '／5・破綻 ' + op + ' 秒');
            if (!e.broken && m.perfect >= 3) { splash(e, ...head(e), 0.9); e.spill = S(1.1); } e.open = m.open; }
          return m.t > m.t0 + m.open; }
        if (m.ph === 4) return m.t > m.t0 + 50;
        return true; },
      stop(e, m) { e.enc.v.ring = null; } },
    /* 無間・淵主之皿 逆流相撲：蓄皿 1.2s → 滿皿（減傷 80%，最多 8s）→ 金色推擠：完美格擋＝洩水＋2s 破綻；否則縮殼翻滾 → 到期洩水 1s 破綻 */
    abyss: { go(e, m) { play(e, 'shiko'); m.ph = 0; e.enc.v.aura = { t: 0 }; G.UI.toast('頭頂的皿滿水了——要找機會格擋！'); },
      step(e, m) { const v = e.enc.v;
        if (e.broken) { v.aura = null; e.shield = 0; return true; }
        if (m.ph === 0) { if (m.t > S(0.4) + S(1.2)) { m.ph = 1; m.t0 = m.t; e.shield = 0.8; m.sub = { t: 0 }; } return false; }
        if (m.ph === 1) { const s = m.sub; s.t++; const r = s.r || pushStep(e, s, 0.8, { parry: 1, chase: 1, gold: 1, m: 1.8 });
          if (r && !s.r) { s.r = r; if (r === 2) { m.ph = 3; m.t0 = m.t; m.open = S(2); } else { m.roll = { t: 0, len: 5.5 }; MV.roll.go(e, m.roll); m.ph = 2; } }
          if (m.t > m.t0 + S(8)) { m.ph = 3; m.t0 = m.t; m.open = S(1); } return false; }
        if (m.ph === 2) { m.roll.t++; if (MV.roll.step(e, m.roll)) { m.ph = 1; m.sub = { t: 0 }; play(e, 'idle', true); } if (m.t > m.t0 + S(8)) { m.ph = 3; m.t0 = m.t; m.open = S(1); } return false; }
        if (m.ph === 3) { if (m.t === m.t0 + 1) { e.shield = 0; v.aura = null; splash(e, ...head(e), 1); play(e, 'bow'); e.open = m.open; G.UI.toast('皿裡的水洩掉了！'); } return m.t > m.t0 + m.open; }
        return true; },
      stop(e) { e.shield = 0; e.enc.v.aura = null; } }
  };

  function director(enc) {
    const e = enc.units[0], v = enc.v; if (!e || e.st === 'dead') return;
    if (e.inv > 0) e.inv--; if (e.open > 0) e.open--; if (e.spill > 0) e.spill--;
    v.t++; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
    // 淹水：主角在水裡移動打 6 折
    if (v.water) { v.water.t++; if (v.water.t > v.water.life) v.water = null; }
    const wl = waterLevel(v); if (wl > 0.5 && H.y < v.midY && v.px !== undefined && !H.act) { H.x = v.px + (H.x - v.px) * 0.6; H.y = v.py + (H.y - v.py) * 0.6; }
    v.px = H.x; v.py = H.y;
    for (const j of v.jets) { if (j.nx === undefined) j.nx = B.mx ? B.mx('breath', enc.units[0], { x: j.x + j.face * HH() * 0.2, y: j.gy - HH() * 0.55, w: j.L * 1.08, f: j.face, life: Math.max(24, (j.life || 40) - j.t), gy: j.gy }, null, 'water') : false; if (!j.nx && j.t % 4 === 0 && B.inkFx) { B.inkFx('P3_6', j.x + j.face * j.L * 0.5, j.gy - HH() * 0.5, j.L * 0.9, ['#3f9be0', '#e2f5ff', '#1b384a'], { f: j.face, life: 260, sy: 0.6, a: 0.8 }); B.inkFx('P3_4', j.x + j.face * j.L, j.gy - HH() * 0.3, HH() * 1.2, ['#3f9be0', '#e2f5ff', '#1b384a'], { life: 300 }); } j.t++; }   /* r3.620.0：水砲（水色水流＋盡頭水花，不再像冰） */ v.jets = v.jets.filter(j => j.t < j.life);
    for (const c of v.cols) c.t++; v.cols = v.cols.filter(c => c.t < c.life);
    if (v.aura) v.aura.t++;
    if (v.ring) v.ring.t++;
    // 換階：2 秒無敵＋四股踏地
    const hp = e.hp / e.hpMax, ph = enc.diff >= 3 && hp < 0.15 ? 4 : hp < 0.33 ? 3 : hp < 0.66 ? 2 : 1;
    if (ph > v.ph && !e.mv) { v.ph = ph; e.inv = S(2); play(e, 'shiko'); splash(e, e.x, e.y, 1.3); SC.shake = 8; G.UI.toast(['', '', '河童大將　發怒了', '河童大將　背水一戰', '淵主之皿　覺醒'][ph]);
      if (ph === 3) v.cd.ult = S(2.2); if (ph === 4) v.cd.abyss = S(2.2); enc.cd = S(2.2); return; }
    if (e.mv || e.st === 'hurt') return;
    if (e.open > 0) { if (e.an !== 'idle') play(e, 'idle', true); return; }   // 破綻中站著挨打
    if (enc.cd > 0) { enc.cd--; const d = Math.abs(H.x - e.x); if (d > HH() * 2.4 || Math.abs(H.y - e.y) > 30) { if (e.an !== 'walk') play(e, 'walk', true); walkTo(e, H.x - sgn(H.x - e.x) * HH() * 2, H.y, 1.2 * spd(e)); } else if (e.an !== 'idle') { play(e, 'idle', true); e.face = sgn(H.x - e.x); } return; }
    const near = Math.abs(H.x - e.x) < HH() * 2.6 && Math.abs(H.y - e.y) < 34;
    let k;
    if (v.ph >= 4 && !e.broken && !(v.cd.abyss > 0)) { k = 'abyss'; v.cd.abyss = S(20); }
    else if (v.ph >= 3 && !(v.cd.ult > 0)) { k = 'ult'; v.cd.ult = S(30); }
    else { const L = near ? ['push', 'push', 'roll', 'spit'] : ['spit', 'roll', 'spit'];
      if (!v.water && !(v.cd.tide > 0)) L.push('tide', 'tide');
      if (v.ph >= 2) { L.push(near ? 'push2' : 'falls', 'falls'); if (v.minions.filter(x => x.st !== 'dead').length < 2 && !(v.cd.summon > 0)) L.push('summon'); }
      k = L[Math.floor(Math.random() * L.length)]; if (k === 'tide') v.cd.tide = S(40); if (k === 'summon') v.cd.summon = S(18); }
    begin(e, k); enc.cd = S(v.ph === 1 ? rnd(1.0, 1.6) : v.ph === 2 ? rnd(0.8, 1.3) : rnd(0.6, 1.0));
  }
  function waterLevel(v) { const w = v.water; if (!w) return 0; const r = S(2); return Math.min(1, w.t / r, (w.life - w.t) / r); }

  /* 繪製：淹水與土俵在角色下；水柱、瀑布、皿光在上 */
  function drawUnder(enc) { const v = enc.v, e = enc.units[0], u = A.get('b_kappa'); if (!u) return;
    const wl = waterLevel(v);
    if (wl > 0) { const top = v.midY - HH() * 2.6, y1 = v.midY; ctx.save(); const g = ctx.createLinearGradient(0, top, 0, y1);
      g.addColorStop(0, `rgba(60,120,170,${0.35 * wl})`); g.addColorStop(1, `rgba(90,160,210,${0.45 * wl})`); ctx.fillStyle = g; ctx.fillRect(0, top, SC.def.w, y1 - top);
      ctx.strokeStyle = `rgba(230,245,255,${0.7 * wl})`; ctx.lineWidth = 2; ctx.beginPath(); for (let x = 0; x <= SC.def.w; x += 16) ctx.lineTo(x, y1 + Math.sin(x * 0.04 + v.t * 0.08) * 3); ctx.stroke(); ctx.restore();
      const r = u.act[N + '_tide_wave']; if (r) for (let x = 60; x < SC.def.w; x += 220) { const fr = A.frameAt(Object.assign({}, r, { loop: true }), v.t * TK + x * 7); A.draw(u, fr, x, y1 + 4, sc(e) * 1.1, false, wl * 0.9); } }
    if (v.ring) { const r = u.act[N + '_dohyo']; if (r) { const fr = r.f[0], s = HH() * 5 / fr[2]; A.draw(u, fr, v.ring.x, v.ring.y + fr[3] * s * 0.35, s, false, Math.min(1, v.ring.t / 20) * 0.95); } }
  }
  function drawOver(enc) { const v = enc.v, e = enc.units[0], u = A.get('b_kappa'); if (!u || !e) return;
    const jr = u.act[N + '_water_jet'];
    for (const j of v.jets) { const fr = A.frameAt(Object.assign({}, jr, { loop: true }), 240 + (j.t * TK) % 300), h = fr[3] * sc(e) * 1.2, a = Math.min(1, (j.life - j.t) / 8, j.t / 4);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(j.x, j.y); if (j.face < 0) ctx.scale(-1, 1); ctx.drawImage(u.imgs[fr[7]], fr[0], fr[1], fr[2], fr[3], 0, -h / 2, j.L, h); ctx.restore(); }
    const cr = u.act[N + '_falls_column'];
    for (const c of v.cols) { const fr = A.frameAt(cr, c.t * TK), s = HH() * 2.6 / fr[3]; A.draw(u, fr, c.x, c.y - fr[3] * s + fr[5] * s, s, false, Math.min(1, (c.life - c.t) / 8)); }
    if (v.aura) { const r = u.act[N + '_dish_aura'], fr = A.frameAt(Object.assign({}, r, { loop: true }), v.aura.t * TK), [hx, hy] = head(e), k = Math.min(1, v.aura.t / S(1.2));
      A.draw(u, fr, hx, hy, sc(e) * (0.6 + 0.6 * k), false, 0.5 + 0.5 * k); if (e.shield) { ctx.save(); ctx.strokeStyle = 'rgba(140,210,255,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, e.y - HH() * e.size * 0.5, HH() * e.size * 0.6, HH() * e.size * 0.62, 0, 0, 6.283); ctx.stroke(); ctx.restore(); } }
    if (e.open > 0 && e.st !== 'dead') G.txt('破綻！', e.x, e.y - HH() * e.size * 1.15, 12, '#ffd76a', 'center');
  }

  B.reg('kappa', { fxK: { water_splash: 1.4 },   /* r3.582.0：原招特效逐一比對判定範圍後放大 */
    kit: { melee: { an: 'push', off: 1.0, r: 1.6, part: 'SL2', w: 2.2, P: ['#3f9be0', '#d8f2ff', '#1b384a'], m: 0.9 }, close: { an: 'roll', at: 0.3, max: 3.6, trail: 'water_drop' }, burst: { name: '河童大將　連射水砲！', seq: ['spit', 'spit', 'spit'] } },   /* r3.581.0：普攻／近身／爆發 */
    name: '河童大將', pid: 'kappa_general', sub: '河灣小徑之主', unit: 'b_kappa', foes: ['aokappa', 'akakappa'], hpK: 12, atkK: 1.6, nat: 1, dir: 'right3q', brk: 'dish_broken', map: ['W_R02_06'],
    actors: [{ id: N, name: '河童大將', pid: 'kappa_general', size: 1.6, moves: [] }], mv: MV, director, drawUnder, drawOver,
    finish(enc) { for (const k of enc.v.minions) if (k.st !== 'dead') { k.st = 'dead'; k.t = 0; } enc.v.water = null; enc.v.ring = null; },
    init(enc) { const e = enc.units[0]; e.dish = e.hpMax * 0.1; enc.v = { ph: 1, cd: {}, jets: [], cols: [], minions: [], water: null, aura: null, ring: null, t: 0, midY: e.y }; enc.cd = S(1.2); },
    onDamage(e, d, big) {
      if (e.open > 0) { if (!e.mv) e.st = 'walk'; else e.st = 'atk'; return true; }                // 破綻中（傷害 +50% 在框架計算）不硬直
      if (!e.broken) { e.dish -= d * 0.32; if (e.dish <= 0) { e.broken = 1; const [hx, hy] = head(e); fx(e, N + '_water_splash', hx, hy, { s: sc(e) }); SC.shake = 6; G.UI.toast('頭頂的皿碎了！動作變慢'); } }
      return false; } });
}));

/* ■ 29_boss_kyubi
 * 說明    : 第三章頭目「白九尾」（第三章頭目地圖 W_R03_07；原設定 W_R03_05 非本作頭目圖），P3 原圖（面向右，四足狐身）。
 *           ‧ 尾巴是獨立圖層：九條 → 血量 <66% 剩六條 → <33% 剩三條（換階不恢復）；分身數＝尾數 ÷3。
 *           ‧ 招式：狐火／九尾鞭／九尾連鞭／天狐光／幻影分身／狐火結界／魅惑／必殺・殺生石／無間・玉藻前九重。
 *           ‧ 分身：只有本體有倒影、分身不顯示血條；打中本體＝分身全散，打錯分身＝0.25 秒後爆炸。
 *           ‧ 原圖修正：奔跑第 3 格、掃尾第 3 格內含兩隻狐（切格錯誤）→ 奔跑刪該格、掃尾改用前一格。
 * 依賴    : 26_boss（G.BOSS.reg／api 與掛勾）、03_actors（hurtHero）。
 */
G.MOD(290, '29_boss_kyubi', (function () {
  'use strict';
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, inCircle, hit, walkTo, S, rnd, sgn, begin, end, TK, HH } = B.api;
  const N = 'kyubi', U = () => A.get('b_kyubi');
  const mouth = e => [e.x + e.face * HH() * e.size * 0.42 * SC.depth(e.y), e.y - HH() * e.size * 0.6 * SC.depth(e.y)];
  const tails = e => e.enc.v.tails;
  const real = G.FN.unit0;
  const smoke = (e, x, y) => B.mf(e, 'smoke', { x, y }) || fx(e, N + '_clone_smoke', x, y, { s: sc(e) * 1.1, nat: 1 });
  /* r3.294.0 人形法術：特效片段在 b_kyubi_h（kh_*，已縮 0.42，與人物同比例 → 畫的倍率＝sc(e)） */
  const HU = () => A.get('b_kyubi_h');
  const tip = e => [e.x + e.face * 117 * sc(e), 129 * sc(e)];   // 揮扇第 13 格扇尖（相對腳底）
  const seg = (r, a, ms) => { let t = ms; for (let i = a; i < a + 4; i++) { t -= r.f[i][6]; if (t < 0) return r.f[i]; } return r.f[a + 3]; };   // 起／收段（各 4 格）
  const segD = (r, a) => r.f.slice(a, a + 4).reduce((s, f) => s + f[6], 0);
  const ffire = (e, x, y, vx, vy, o) => (G.SFX && G.SFX.play('b04', { cl: 'elB', x, y }), 1) && e.enc.v.proj.push(Object.assign({ e, x, y, vx, vy, t: 0, life: S(1.6), hit: 0, fake: !!(o && o.fake) }, o || {})) && boltVf(e.enc.v.proj[e.enc.v.proj.length - 1]);

  /* ================= 招式畫面（B.mf 呼叫；圖用 431 特效庫，狐火一律青藍 ghost）=================
   * X.wr(o.r)＝剛好蓋滿紅圈的寬；X.L 等級：1 第一階段、2 第二階段起、3 修羅與無間。人形的火柱、龍捲、護盾、狐靈沿用原本的圖，只加外圍 */
  const VF = {
    /* 起手：狐火往嘴邊（人形＝扇尖）聚 */
    pre(X, o) { X.gather('b.flame', 6 + X.L * 2, o.t || 36, 1.5, { p: 'ghost' }); X.g('P24', X.s.x, X.s.y, 2.6, { p: 'ghost', life: (o.t || 36) + 6, spin: 0.012, flat: 0.45, a: 0.9 }); },
    /* 尾巴展開（鞭擊類的起手）：畫在身後 */
    tails(X, o) { X.b('bTails', X.x(-0.35), X.s.y, 2.5, { life: o.t || 40, s0: 0.35, sd: 14, lp: 9, zy: -4, a: 0.95 }); },
    /* 狐火：每顆自己帶火尾；出手噴一圈火 */
    muzzle(X, o) { X.c('FI3', o.x, o.y, 1.1, { p: 'ghost', life: 20, s0: 0.4 }); X.bits('b.flame', o.x, o.y, 8, { p: 'ghost', sp: 3.4, up: 0.5, g: -0.5 }); X.shake(2); },
    bolt(X, o) { X.c('FI1', 0, 0, o.w || 1.15, { p: 'ghost', life: o.life, s0: 0.5, fo: 8, a: o.a || 1, gl: 0.25, at: o.at, f: o.f }); },
    spark(X, o) { X.c('b.flame', o.x + X.rnd(-0.06, 0.06) * X.h, o.y + X.rnd(-0.16, 0.16) * X.h, X.rnd(0.16, 0.3), { p: 'ghost', life: 15, s0: 1, grow: -0.7, fo: 11, a: (o.a || 1) * 0.8, rot: X.rnd(-0.5, 0.5), vy: -0.5 }); },
    burst(X, o) { X.c('FI3', o.x, o.y - 0.5 * X.h, 1.5, { p: 'ghost', life: 20, s0: 0.4 }); X.bits('b.flame', o.x, o.y - 0.5 * X.h, 6, { p: 'ghost', sp: 3.4, up: 0.8, g: -0.4 }); X.shake(3); },
    /* 九尾鞭：白尾由上往下掃、第二條反向補上；二階多一條、修羅沿弧線燒起狐火 */
    whip(X, o) { const W = X.wr(o.r), y0 = o.y - 0.55 * X.h; X.c('bWhip', o.x, y0, W * 0.95, { life: 26, wipe: 'x', wd: 6, s0: 1, gl: 0.25 }); X.c('bWhip', o.x, y0, W * 0.85, { life: 24, wt: 4, sy: -1, wipe: 'x', wd: 6, s0: 1, a: 0.9 }); X.b('eTail', o.x, o.y, W * 0.8, { life: 34, wt: 2, a: 0.85 });
      X.at(5, () => { X.c('hHit', o.x + X.f * 0.5 * X.h, y0, 1.5, { life: 15 }); X.bits('b.flame', o.x, y0, 8, { p: 'ghost', sp: 3.6, up: 0.6, g: -0.3 }); X.shake(5); }); if (X.L > 1) X.c('bFox', o.x, y0 - 0.25 * X.h, W * 0.95, { life: 24, wt: 7, s0: 0.6 });
      if (X.L > 2) for (let i = 0; i < 6; i++) { const a = -1.2 + i * 0.48; X.b('FI4', o.x + X.f * Math.cos(a) * o.r * 0.7 * X.h, o.y + Math.sin(a) * o.r * 0.36 * X.h, 1.2, { p: 'ghost', life: 40, wt: 5 + i * 2 }); } },
    /* 天狐光：嘴前光球越聚越大 → 狐火光束貫穿整條紅線，盡頭爆開；修羅光束加粗 */
    charge(X, o) { X.c('b.ball', 0, 0, 0.95, { p: 'star', life: o.t, s0: 0.15, sd: o.t, fo: 3, gl: 0.4, at: o.at }); X.c('WM7', 0, 0, 1.5, { p: 'ghost', life: o.t, s0: 0.2, sd: o.t, fo: 3, spin: 0.05, at: o.at }); X.gather('b.star', 8 + X.L * 3, o.t, 1.7, { p: 'star' }); },
    beam(X, o) { const D = Math.hypot(o.x1 - o.x, o.y1 - o.y) / (X.h * X.zz), rot = Math.atan2(o.y1 - o.y, Math.abs(o.x1 - o.x) || 1), k = X.L > 2 ? 1.4 : X.L > 1 ? 1.2 : 1, a = o.fake ? 0.4 : 1, B9 = { an: 'l', f: o.x1 >= o.x ? 1 : -1, rot, a };
      X.c('fBeam', o.x, o.y, D * 1.06, Object.assign({ rc: 'ghost', life: o.life + 12, lp: 4, s0: 1, wipe: 'x', wd: 5, sy: 0.78 * k, fo: 14, gl: 0.35 }, B9)); X.c('fBeam', o.x, o.y, D * 1.02, Object.assign({ rc: 'snow', life: o.life + 8, lp: 3, s0: 1, wipe: 'x', wd: 4, sy: 0.4 * k, fo: 10, gl: 0.6 }, B9));
      X.c('b.ball', o.x, o.y, 0.8 * k, { p: 'ghost', life: o.life + 4, a: a * 0.95, s0: 0.6, fo: 8, gl: 0.5 }); X.c('lStar', o.x, o.y, 1.7 * k, { rc: 'ghost', life: o.life, a: a * 0.8, fo: 10 });
      if (o.fake) return; for (let i = 0; i < Math.floor(o.life / 9); i++) X.at(4 + i * 9, () => { const u = X.rnd(0.2, 0.95), ux = o.x + (o.x1 - o.x) * u, uy = o.y + (o.y1 - o.y) * u; X.bits('b.flame', ux, uy, 3, { p: 'ghost', sp: 3, g: 0, up: 0.4 }); X.c('FI3', o.x1, o.y1, 1.8 * k, { p: 'ghost', life: 18, rot: X.rnd(0, 6), s0: 0.5 }); X.g('WI6', ux, uy + 0.5 * X.h, 1.6, { p: 'dust', life: 18, a: 0.5, f: B9.f, flat: 0.6 }); X.shake(4); }); X.shake(7); },
    /* 分身換位的煙＋狐火；分身爆炸 */
    smoke(X, o) { for (let i = 0; i < 3; i++) X.c(i % 2 ? 'tpE1' : 'tpA2', o.x + (i - 1) * 0.42 * X.h, o.y - (i === 1 ? 1.0 : 0.5) * X.h, 1.5, { p: 'silver', life: 42, wt: i * 2, s0: 0.4, sd: 12, grow: 0.4, fo: 20 }); X.c('SP3', o.x, o.y - 0.8 * X.h, 1.2, { p: 'ghost', life: 34, vy: -0.7, s0: 0.5, a: 0.85 }); X.bits('b.flame', o.x, o.y - 0.5 * X.h, 7, { p: 'ghost', sp: 2.2, up: 1, g: -0.6 }); },
    boom(X, o) { const W = X.wr(o.r); X.c('FI3', o.x, o.y - 0.45 * X.h, W * 0.85, { p: 'ghost', life: 28, s0: 0.35 }); X.b('FI6', o.x, o.y, W * 0.9, { p: 'ghost', life: 40, wt: 3 }); X.g('ngB2', o.x, o.y, W, { p: 'ghost', life: 26, s0: 0.3, sd: 12, flat: 0.45 }); X.shake(6); },
    /* 狐火結界：八朵直立的狐火繞身往外擴 */
    ring(X, o) { for (let i = 0; i < 8; i++) X.b(i % 2 ? 'FI4' : 'FI8', 0, 0, 0.95, { p: 'ghost', life: o.life, fi: 10, fo: 16, s0: 0.4, sd: 14, zy: 2, gl: 0.15, at: t => o.at(i, t) }); X.g('MA3', X.s.x, X.s.y, 3.2, { p: 'ghost', life: 60, flat: 1, a: 0.9 }); },
    /* 魅惑：粉紅法陣鋪滿紅圈，花瓣一圈圈往外飄 */
    charm(X, o) { const W = X.wr(o.r); X.g('P24', o.x, o.y, W * 0.98, { p: 'rose', life: 80, spin: 0.01, flat: 0.45, s0: 0.3, sd: 16 }); X.g('MA6', o.x, o.y, W * 0.6, { p: 'rose', life: 74, spin: -0.04, flat: 0.45, s0: 0.3, sd: 16, a: 0.75 });
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; X.c('aPet', o.x, o.y, 1.15, { life: 66, wt: 3 + i * 2, f: Math.cos(a) < 0 ? -1 : 1, s0: 0.4, a: 0.95, at: t => { const q = o.r * (0.25 + 0.6 * Math.min(1, t / 46)), b = a + t * 0.012; return [o.x + Math.cos(b) * q * X.h, o.y - 0.4 * X.h + Math.sin(b) * q * 0.42 * X.h]; } }); } X.bits('ktU07', o.x, o.y - 0.6 * X.h, 14, { p: 'rose', sp: 5, up: 0.8, g: 0.5, sz: 2.4, lf: 1.8 }); },
    charmed(X, o) { X.bits('ktU07', o.x, o.y - 0.7 * X.h, 1, { p: 'rose', sp: 1.2, up: 0.8, g: 0.3, sz: 1.8 }); },
    /* 殺生石：石頭砸下、毒煙從石縫往外湧，全場起霧；躲進樁裡的人外面罩一層光 */
    stone(X, o) { X.b('hImp', o.x, o.y, 3.0, { life: 38 }); X.g('eCrk', o.x, o.y, 3.0, { life: 150, fo: 40 }); X.g('dShock', o.x, o.y, 3.4, { life: 50, s0: 0.3, sd: 14 }); X.shake(9); for (let i = 0; i < 9; i++) X.c('oSleep', o.x, o.y - 0.4 * X.h, 1.5, { life: 54, wt: 14 + i * 9, s0: 0.35, sd: 24, a: 0.8, grow: 0.7, fo: 26, f: i % 2 ? 1 : -1, vx: (i % 2 ? 1 : -1) * X.rnd(0.6, 1.8), vy: -X.rnd(0.1, 0.7) }); X.c('dRoar', o.x, o.y - 0.6 * X.h, 2.7, { life: 118, spin: 0.05, s0: 0.3, sd: 60, a: 0.85, fo: 14 }); },
    mist(X, o) { for (let i = 0; i < 9; i++) { const x = o.x + (i % 3 - 1) * 3.0 * X.h + X.rnd(-0.6, 0.6) * X.h, y = o.y + (Math.floor(i / 3) - 1) * 0.9 * X.h; X.c(i % 2 ? 'dMist' : 'oSleep', x, y - 0.5 * X.h, 3.3, { life: o.life, wt: i * 2, a: 0.62, fi: 14, fo: 30, s0: 0.7, sd: 26, grow: 0.15, vx: X.rnd(-0.6, 0.6), f: i % 2 ? 1 : -1 }); } },
    ward(X, o) { X.b('uBarr', o.x, o.y, X.wr(o.r) * 1.06, { life: o.life, s0: 0.5, sd: 8, gl: 0.35 }); X.g('ngB2', o.x, o.y, X.wr(o.r), { p: 'holy', life: o.life, flat: 0.45 }); },
    /* 人形：火柱外圍的地火、扇尖聚火 */
    fan(X, o) { X.c('WM7', o.x, o.y, 0.8, { p: 'ghost', life: o.t, s0: 0.2, sd: o.t, spin: 0.06, fo: 4 }); X.gather('b.flame', 7, o.t, 1.3, { p: 'ghost' }); },
    pil(X, o) { const W = X.wr(o.r); X.b('FI5', o.x, o.y, W * 1.0, { p: 'ghost', life: 44 }); X.g('eCrk', o.x, o.y, W * 0.8, { life: 70 }); X.bits('b.flame', o.x, o.y - 0.4 * X.h, 9, { p: 'ghost', sp: 3.2, up: 2.4, g: -0.4 }); if (X.L > 2) for (const d of [-1, 1]) X.b('FI4', o.x + d * o.r * 0.8 * X.h, o.y, 1.5, { p: 'ghost', life: 40, wt: 4 }); },
    /* 震開：狐火法陣炸開，九條尾巴往外一甩 */
    shock(X, o) { const W = X.wr(o.r); X.g('P24', o.x, o.y, W, { p: 'ghost', life: 46, s0: 0.3, sd: 10, flat: 0.45 }); X.g('ngB2', o.x, o.y, W * 1.05, { p: 'ghost', life: 28, s0: 0.25, sd: 14, flat: 0.45 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; X.b('FI4', o.x + Math.cos(a) * o.r * 0.72 * X.h, o.y + Math.sin(a) * o.r * 0.33 * X.h, 1.35, { p: 'ghost', life: 34, wt: 2 + i % 3 }); } X.c('bWhip', o.x, o.y - 0.5 * X.h, W * 0.8, { life: 22, spin: 0.2 }); X.bits('b.flame', o.x, o.y - 0.5 * X.h, 12, { p: 'ghost', sp: 5, g: -0.2 }); },
    /* 普攻、撲擊落地、爆發開場 */
    jab(X, o) { const W = X.wr(o.r) * 0.92, y0 = o.y - 0.55 * X.h; X.b('bTails', X.x(-0.35), X.s.y, 2.0, { life: 26, s0: 0.6, zy: -4 }); X.c('bWhip', o.x, y0, W, { life: 22, wipe: 'x', wd: 5, s0: 1, sy: o.i % 2 ? -1 : 1, gl: 0.2 }); X.at(3, () => X.bits('b.flame', o.x, y0, 5, { p: 'ghost', sp: 3, g: -0.3 })); if (o.last) X.at(3, () => { X.c('FI3', o.x + X.f * 0.3 * X.h, y0, 1.7, { p: 'ghost', life: 20 }); X.shake(4); }); },
    land(X, o) { X.b('bLand', o.x, o.y, 2.2, { life: 26 }); X.c('bNail', o.x + X.f * 0.5 * X.h, o.y - 0.5 * X.h, 1.9, { life: 20, s0: 0.7, gl: 0.2 }); X.dust(o.x, o.y, 1.8); X.bits('b.flame', o.x, o.y - 0.3 * X.h, 6, { p: 'ghost', sp: 3 }); },
    cue(X) { X.b('bTails', X.x(-0.35), X.s.y, 3.0, { life: 54, s0: 0.3, sd: 14, lp: 9, zy: -4 }); X.b('FI6', X.s.x, X.s.y, 2.6, { p: 'ghost', life: 46 }); X.c('SP3', X.s.x, X.y(1.1), 2.2, { p: 'ghost', life: 46, vy: -0.6 }); }
  };
  const mf = (e, k, o) => B.mf(e, k, o);
  /* 飛行中的狐火：圖跟著 p 走（p 結束或打中就收掉） */
  const boltVf = p => { const a = p.fake ? 0.45 : 1; p.vf = mf(p.e, 'bolt', { life: p.life, w: p.hb ? 1.5 : 1.35, a, f: p.vx < 0 ? -1 : 1, at: () => (p.t >= p.life || p.hit ? null : [p.x, p.y - (p.hb ? p.h : HH() * 0.5), Math.atan2(p.vy, Math.abs(p.vx) || 1)]) }); };

  /* ---------- 招式 ---------- */
  const MV = {
    /* 狐火：預兆 0.7s（扇形紅線）→ 本體 5 發扇形、分身各 3 發 → 收招 0.6s */
    fire: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'cast'); m.ang = Math.atan2((H.y - e.y) * 1.6, H.x - e.x); m.n = e.clone ? 3 : 5;
        for (let i = 0; i < m.n; i++) { const a = m.ang + (i - (m.n - 1) / 2) * 0.22, L = HH() * 6; lane(e.x, e.y, e.x + Math.cos(a) * L, e.y + Math.sin(a) * L / 1.6, HH() * 0.32, S(0.7), '240,170,120'); } if (!e.clone) mf(e, 'pre', { t: S(0.65) }); },
      step(e, m) { if (m.t < S(0.7)) { e.at = Math.min(e.at, 380); return false; }
        if (m.t === S(0.7)) { e.at = 420; { const [mx, my] = mouth(e); if (!e.clone) mf(e, 'muzzle', { x: mx, y: my }); } for (let i = 0; i < m.n; i++) { const a = m.ang + (i - (m.n - 1) / 2) * 0.22; ffire(e, e.x, e.y, Math.cos(a) * 5.2, Math.sin(a) * 5.2 / 1.6, { fake: e.clone && e.enc.v.tama }); } }
        return m.t > S(0.7) + S(0.6); } },
    /* r3.580.0：普攻（九尾短鞭，無地面警示）／跳撲近身／爆發（遠近型：狐火 → 跳撲 → 短鞭） */
    tail: { go() {}, step: (e, m) => B.kit.melee(e, m, { an: 'whip', off: 0.9, r: 1.7, part: 'SL2', P: ['#5aa0ff', '#dcebff', '#0c1a34'], m: 0.9, w: 2.4 }) },
    pounce: { go() {}, step: (e, m) => B.kit.close(e, m, { an: 'run', jump: 1, at: 0.32, max: 3.6, then: 'tail' }) },
    kburst: { go(e, m) { B.kit.burstCue(e, '白九尾　連擊！'); m.i = 0; m.sub = { t: 0 }; MV.fire.go(e, m.sub); },
      step(e, m) { if (m.i === 0) { m.sub.t++; if (m.sub.t < S(0.7) - 1 && m.t % 3 === 0) m.sub.t++; if (!MV.fire.step(e, m.sub)) return false; m.i = 1; m.sub = { t: 0 }; return false; }   /* 狐火預兆縮成約 0.5 秒 */
        if (m.i === 1) { m.sub.t++; const r = B.kit.close(e, m.sub, { an: 'run', jump: 1, at: 0.2, max: 4, then: '__x' }); if (e.mv && e.mv.k === '__x') { e.mv = m; m.i = 2; m.sub = { t: 0 }; } return false; }
        m.sub.t++; if (!B.kit.melee(e, m.sub, { an: 'whip', off: 0.9, r: 1.8, part: 'SL4', P: ['#5aa0ff', '#dcebff', '#0c1a34'], m: 1.1, w: 2.8, n: 2, kb: 1.6 })) return false; B.kit.breach(e, 1.8); return true; } },
    /* 九尾鞭：預兆 0.7s（前方半圓）→ 0.25s 後掃尾（判定一次）→ 收招 0.3s */
    whip: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'whip'); m.tl = m.tl || 0.7; circle(e.x + e.face * HH() * 0.9, e.y, HH() * 1.8, S(m.tl)); mf(e, 'tails', { t: S(m.tl) + 26 }); },
      step(e, m) { const T = S(m.tl);
        if (m.t < T) { e.at = Math.min(e.at, 130); return false; }
        if (m.t === T) e.at = 140;
        if (m.t === T + S(0.25)) { if (!mf(e, 'whip', { x: e.x + e.face * HH() * 0.9, y: e.y, r: 1.8 })) fx(e, N + '_whip_arc', e.x + e.face * HH() * 0.9, e.y, { s: sc(e) * 1.5, nat: 1 }); if (!e.fakeHit && inCircle(e.x + e.face * HH() * 0.9, e.y, HH() * 1.8)) hit(e, 1.3); }
        return m.t > T + S(0.25) + S(m.rec || 0.3); } },
    /* 九尾連鞭（二階）：鞭 → 快鞭 → 鞭（預兆 0.7／0.5／0.5s，快鞭收招 0.15s） */
    whip3: { go(e, m) { m.i = 0; m.sub = { t: 0, tl: 0.7 }; MV.whip.go(e, m.sub); },
      step(e, m) { m.sub.t++; if (!MV.whip.step(e, m.sub)) return false; if (++m.i >= 3) return true; m.sub = { t: 0, tl: 0.5, rec: m.i === 1 ? 0.15 : 0.3 }; MV.whip.go(e, m.sub); return false; } },
    /* 天狐光：預兆 0.95s（直線）→ 口部光束 0.9s（判定一次）→ 收招 1.0s */
    beam: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'beam'); const [mx] = mouth(e); m.x0 = mx; m.y0 = e.y;
        let dx = H.x - mx, dy = H.y - e.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy = Math.max(-0.35, Math.min(0.35, dy / d)); dx = e.face * Math.max(0.5, Math.abs(dx)); const n = Math.hypot(dx, dy); dx /= n; dy /= n;   // 只朝面向那側、上下最多約 20°
        m.L = HH() * (m.len || 8.5); m.x1 = mx + dx * m.L; m.y1 = e.y + dy * m.L; m.tl = m.tl || 0.95;
        lane(m.x0, m.y0, m.x1, m.y1, HH() * 0.55, S(m.tl), m.fake ? '230,60,40' : '230,60,40'); mf(e, 'charge', { t: S(m.tl), at: () => mouth(e) }); },
      step(e, m) { const T = S(m.tl), Bm = S(m.dur || 0.9);
        if (m.t < T) { e.at = Math.min(e.at, 400); return false; }
        if (m.t < T + Bm) { e.at = 520; if (m.t === T) { const [mx, my] = mouth(e); e.enc.v.beams.push({ e, x: mx, y: my, x1: m.x1, y1: m.y1 - (e.y - my), t: 0, life: Bm, fake: m.fake, vf: mf(e, 'beam', { x: mx, y: my, x1: m.x1, y1: m.y1 - HH() * 0.45, life: Bm, fake: m.fake }) }); }
          if (!m.fake && !m.hit && m.t > T + 4 && inLane(m.x0, m.y0, m.x1, m.y1, HH() * 0.55)) m.hit = hit(e, 1.6); return false; }
        return m.t > T + Bm + S(m.after || 1.0); } },
    /* 幻影分身：嘯聲 0.6s → 煙霧換位，分身數＝尾數÷3，持續 14s，分身每 1.6s 放狐火 */
    clone: { go(e, m) { play(e, 'cast'); },
      step(e, m) { if (m.t === S(0.6)) spawnClones(e.enc, Math.max(1, tails(e) / 3), S(14)); return m.t > S(0.9); } },
    /* 狐火結界（二階）：預兆 0.8s → 八枚狐火繞身擴張（半徑 0.6→2.9 身，4s） */
    ring: { go(e, m) { play(e, 'cast'); circle(e.x, e.y, HH() * 2.9, S(0.8), '240,170,120'); mf(e, 'pre', { t: S(0.75) }); },
      step(e, m) { if (m.t < S(0.8)) { e.at = Math.min(e.at, 380); return false; }
        if (m.t === S(0.8)) { const r = e.enc.v.ring = { e, t: 0, life: S(4), hitT: 0 }; r.vf = mf(e, 'ring', { life: S(4), at: i => { if (e.enc.v.ring !== r) return null; const R = HH() * (0.6 + Math.min(2.3, r.t / 60 * 0.78)), a = r.t * 0.05 + i * Math.PI / 4; return [e.x + Math.cos(a) * R, e.y + Math.sin(a) * R * 0.45]; } }); }
        return m.t > S(0.8) + S(0.6); } },
    /* 魅惑（二階）：長嘯預兆 0.8s（大圈）→ 圈內 2 秒移動減半、粉色花瓣（不反轉方向） → 收招 0.5s */
    charm: { go(e, m) { play(e, 'howl'); circle(e.x, e.y, HH() * 3.2, S(0.8), '240,120,200'); },
      step(e, m) { if (m.t === S(0.8)) { if (!mf(e, 'charm', { x: e.x, y: e.y, r: 3.2 })) fx(e, N + '_charm_motes', e.x, e.y - HH() * 0.4, { s: sc(e) * 2.2, nat: 1 }); if (inCircle(e.x, e.y, HH() * 3.2)) { e.enc.v.charm = S(2); G.UI.toast('被魅惑了！移動變慢'); } }
        return m.t > S(0.8) + S(0.5); } },
    /* 必殺・殺生石（三階）：長嘯 → 殺生石落地、三根淨化樁亮起 → 毒霧 2s 後覆蓋全場 2.6s；站在樁旁（半徑 0.9 身）才安全 */
    ult: { go(e, m) { play(e, 'howl'); const v = e.enc.v, c = [e.x - e.face * HH() * 1.2, e.y]; v.stone = { x: c[0], y: c[1], t: 0 }; mf(e, 'stone', { x: c[0], y: c[1] });
        v.stakes = []; for (let i = 0; i < 3; i++) { const p = SC.randSpot('open', null, v.stakes.map(s => [s.x, s.y]).concat([[H.x, H.y]]), HH() * 2.2) || [H.x + (i - 1) * HH() * 3, H.y]; v.stakes.push({ x: p[0], y: p[1], t: 0 }); }
        G.UI.banner('必殺・殺生石', '毒霧要來了——躲進淨化樁的光圈！'); },
      step(e, m) { const v = e.enc.v;
        if (m.t === S(2.0)) { v.mist = { t: 0, life: S(2.6), vf: mf(e, 'mist', { x: H.x, y: H.y, life: S(2.5) }) }; for (const s of v.stakes) mf(e, 'ward', { x: s.x, y: s.y, r: 0.9, life: S(2.5) }); }
        if (m.t === S(2.25)) { const safe = v.stakes.some(s => Math.hypot(H.x - s.x, (H.y - s.y) * 1.6) < HH() * 0.9); if (!safe) hit(e, 2.2); else G.UI.toast('淨化樁擋住了毒霧'); if (!v.mist || !v.mist.vf) for (const s of v.stakes) fx(e, N + '_ward_glow', s.x, s.y - HH() * 0.3, { s: sc(e), nat: 1 }); }
        if (m.t > S(2.0 + 2.6)) { v.stone = null; v.stakes = []; return m.t > S(5.2); } return false; },
      stop(e) { const v = e.enc.v; v.stone = null; v.stakes = []; v.mist = null; } },
    /* 無間・玉藻前九重（四階）：沒有分身就先叫 2 隻 → 狐火 → 鞭 → 天狐光 → 全部分身＋本體同時光束（只有本體是真的） */
    tamamo: { go(e, m) { m.i = 0; const v = e.enc.v; if (!v.clones.length) spawnClones(e.enc, 2, S(20)); v.tama = 1; m.sub = null; G.UI.banner('玉藻前・九重', '真身只有一隻——看倒影'); },
      step(e, m) { const v = e.enc.v, seq = v.human ? ['hbolt', 'pillar', 'hbolt', 'cp'] : ['fire', 'whip', 'beam', 'cb'];
        if (!m.sub) { const k = seq[m.i]; if (!k) { v.tama = 0; return true; } m.sub = { t: 0, k };
          if (k === 'cb') { m.sub.tl = 0.8; for (const c of v.clones) if (c.st !== 'dead') { if (c.mv) end(c); begin(c, 'beam', { tl: 0.8, len: 7.8, dur: 0.6, fake: 1, after: 0.2 }); } Object.assign(m.sub, { tl: 0.8, len: 7.8, dur: 0.6, after: 1.4 }); MV.beam.go(e, m.sub); }
          else if (k === 'cp') { for (const c of v.clones) if (c.st !== 'dead') { if (c.mv) end(c); begin(c, 'pillar', { fake: 1 }); } MV.pillar.go(e, m.sub); }
          else { if (k === 'beam') Object.assign(m.sub, { tl: 0.7 }); if (k !== 'beam') m.sub.tl = 0.55; MV[k].go(e, m.sub); } return false; }
        m.sub.t++; if ((m.sub.k === 'cb' ? MV.beam : m.sub.k === 'cp' ? MV.pillar : MV[m.sub.k]).step(e, m.sub)) { m.sub = null; m.i++; } return false; },
      stop(e) { e.enc.v.tama = 0; } },
    /* r3.294.0 狐火彈（人形）：扇尖聚火、預兆 0.6s（直線）→ 出手射出（二階起三發扇形）；命中播爆炸 */
    hbolt: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'cast'); m.n = e.clone ? 1 : tails(e) <= 6 ? 3 : 1;
        const [tx] = tip(e); m.ang = Math.atan2((H.y - e.y) * 1.6, H.x - tx); if (Math.cos(m.ang) * e.face < 0.4) m.ang = e.face > 0 ? Math.max(-1.16, Math.min(1.16, m.ang)) : (m.ang > 0 ? Math.max(1.98, m.ang) : Math.min(-1.98, m.ang));
        for (let i = 0; i < m.n; i++) { const a = m.ang + (i - (m.n - 1) / 2) * 0.24, L = HH() * 7; lane(tx, e.y, tx + Math.cos(a) * L, e.y + Math.sin(a) * L / 1.6, HH() * 0.3, S(0.6), '255,150,90'); } },
      step(e, m) { const T = S(0.6);
        if (m.t === S(0.22)) { const [tx, th] = tip(e); fx(e, 'kh_charge', tx, e.y - th); mf(e, 'fan', { x: tx, y: e.y - th, t: S(0.4) }); }
        if (m.t < T) { e.at = Math.min(e.at, 300); return false; }
        if (m.t === T + 5) { const [tx, th] = tip(e), v = 1950 * 0.42 * sc(e) / 60; if (!e.clone) mf(e, 'muzzle', { x: tx, y: e.y - th });
          for (let i = 0; i < m.n; i++) { const a = m.ang + (i - (m.n - 1) / 2) * 0.24; ffire(e, tx, e.y, Math.cos(a) * v, Math.sin(a) * v / 1.6, { hb: 1, h: th, fake: e.clone && e.enc.v.tama }); } }
        return m.t > T + S(0.55); } },
    /* r3.294.0 地湧狐火（人形）：目標腳下法陣＋紅圈 0.8s → 火柱＋貼地震波（判定一次）；二階起三處接連噴發 */
    pillar: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'cast'); const n = !m.fake && tails(e) <= 6 ? 3 : 1, o = m.fake ? rnd(-1.6, 1.6) * HH() : 0;
        m.p = []; for (let i = 0; i < n; i++) { const dx = i === 0 ? o : (i === 1 ? -1 : 1) * HH() * 1.5, p = (SC.snap && SC.snap(H.x + dx, H.y, 'open', 120)) || [H.x + dx, H.y]; m.p.push({ x: p[0], y: p[1], d: i * S(0.22) }); } },
      step(e, m) { const W = S(0.8);
        for (const p of m.p) { const t = m.t - p.d;
          if (t === 0) { circle(p.x, p.y, HH() * 0.85, W, '255,150,90'); fx(e, 'kh_sigil', p.x, p.y, { life: W }); }
          if (t === W) { fx(e, 'kh_pillar', p.x, p.y); if (!m.fake) mf(e, 'pil', { x: p.x, y: p.y, r: 0.85 }); if (!m.fake && B.pillarFx) B.pillarFx(p.x, p.y, 2.6, ['#35b4ff', '#e4f8ff', '#14303e']); }   /* r3.619.0：狐火柱（藍色高火柱） */
          if (t === W + 4) { fx(e, 'kh_burst', p.x, p.y); SC.shake = Math.max(SC.shake || 0, 3); }
          if (t === W + 5 && !m.fake && inCircle(p.x, p.y, HH() * 0.85)) hit(e, 1.4); }
        if (m.t < S(0.45)) e.at = Math.min(e.at, 300);
        return m.t > m.p[m.p.length - 1].d + W + S(0.55); } },
    /* r3.294.0 大型狐火龍捲（人形二階）：落點紅圈 0.6s → 龍捲 4.5s 緩慢追人、每 0.6s 捲一次、外緣火刃，靠近會被吸 */
    vortex: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'cast'); const p = (SC.snap && SC.snap(H.x, H.y, 'open', 160)) || [H.x, H.y]; m.x = p[0]; m.y = p[1]; circle(m.x, m.y, HH() * 0.8, S(0.6), '255,150,90'); },
      step(e, m) { if (m.t < S(0.36)) e.at = Math.min(e.at, 300);
        if (m.t === S(0.6)) e.enc.v.vort = { e, x: m.x, y: m.y, t: 0, life: S(4.5), hitT: S(0.3), shT: 0 };
        return m.t > S(1.0); } },
    /* r3.294.0 狐火護盾（人形二階）：0.19s 由腳往上包覆 → 擋 3 下或 6 秒後消散 */
    shield: { go(e, m) { play(e, 'cast'); },
      step(e, m) { if (m.t === S(0.19)) { e.enc.v.sh = { t: 0, life: S(6), hp: 3, rel: -1 }; G.UI.toast('狐火護盾——打三下就會碎'); } return m.t > S(0.86); } },
    /* r3.292.0 召喚狐靈（人形）：揮扇 → 0.31s 開召喚門 → 0.63s 狐靈現身（2 隻；只剩三尾時 3 隻） */
    summon: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'cast'); const n = tails(e) <= 3 ? 3 : 2; m.sp = [];
        for (let i = 0; i < n; i++) { const x = e.x + e.face * HH() * (1.1 + 0.4 * i), y = e.y + (i - (n - 1) / 2) * HH() * 0.9; m.sp.push((SC.snap && SC.snap(x, y, 'open', 200)) || [x, y]); } },
      step(e, m) { if (m.t < S(0.31)) { e.at = Math.min(e.at, 300); return false; }
        if (m.t === S(0.31)) { e.at = 420; for (const p of m.sp) fx(e, 'sfox_gate', p[0], p[1], { s: sc(e), nat: 1 }); }
        if (m.t === S(0.63)) for (const p of m.sp) spawnFox(e.enc, p);
        return m.t > S(1.1); } },
    /* 狐靈撲咬：咬向前方，0.233s 撕咬刀光、0.347s 命中一次；收招後身體留在撲出去的位置 */
    bite: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'bite'); m.cx = () => e.x + e.face * 160 * sc(e); },
      step(e, m) { const y = e.y - 55 * sc(e);
        if (m.t === S(0.233)) fx(e, 'sfox_slash', m.cx(), y, { s: sc(e) * 0.9, nat: 1 });
        if (m.t === S(0.347) && inCircle(m.cx(), e.y, HH() * 0.75)) hit(e, 0.8);
        if (m.t >= S(0.744)) { const nx = e.x + e.face * 71 * sc(e); if (!SC.walkable || SC.walkable(nx, e.y)) e.x = nx; return true; } return false; } }
  };

  /* ---------- 分身 ---------- */
  function spawnClones(enc, n, life) { const e = real(enc), v = enc.v; killClones(enc, true);
    const spots = []; for (let i = 0; i <= n; i++) { const a = (i / (n + 1)) * Math.PI * 2 + rnd(0, 1), p = SC.snap(H.x + Math.cos(a) * HH() * 3.2, H.y + Math.sin(a) * HH() * 1.4, 'open', 200) || [e.x, e.y]; spots.push(p); }
    spots.sort(() => Math.random() - 0.5);
    smoke(e, e.x, e.y); [e.x, e.y] = spots[0]; smoke(e, e.x, e.y); e.face = sgn(H.x - e.x);
    for (let i = 1; i <= n; i++) { const c = Object.assign({}, e, { clone: 1, x: spots[i][0], y: spots[i][1], hp: 1, hpMax: 1, mv: null, st: 'walk', nobar: 1, boss: false, fireT: S(rnd(0.6, 1.6)), t: 0, flash: 0, kb: 0, alpha: 1, idx: 10 + i });
      c.face = sgn(H.x - c.x); play(c, 'idle', true); smoke(e, c.x, c.y); v.clones.push(c); G.E.push(c); }
    e.nobar = 1; v.cloneT = life; }
  function killClones(enc, quiet) { const v = enc.v; for (const c of v.clones) { if (!quiet) smoke(real(enc), c.x, c.y); c.alpha = 0; c.st = 'dead'; } v.clones = []; real(enc).nobar = 0; v.cloneT = 0; }

  /* ---------- 狐靈（r3.292.0：人形召喚；每隻 1 下就散，最多存在 10 秒） ---------- */
  const med = a => a.slice().sort((p, q) => p - q)[a.length >> 1];
  function spawnFox(enc, p) { const e = real(enc), v = enc.v, u = A.get('b_kyubi_h'); if (!e || !u || e.st === 'dead') return; const r = u.act.sfox_idle_right3q;
    const c = Object.assign({}, e, { sfox: 1, clone: 0, unit: 'b_kyubi_h', actor: 'sfox', vh: med(r.f.map(f => f[5])), size: 0.8, ratio: 0.8, x: p[0], y: p[1], hp: 1, hpMax: 1, mv: null, st: 'walk', nobar: 1, boss: false,
      t: 0, flash: 0, kb: 0, alpha: 1, life: S(10), biteT: S(0.5), idx: 40 + v.foxes.length, atk: e.atk * 0.6 });
    c.face = sgn(H.x - c.x) || 1; play(c, 'idle', true); v.foxes.push(c); G.E.push(c); }
  function killFox(enc, f, quiet) { if (f.st === 'dead') return; f.st = 'dead'; f.alpha = 0; if (!quiet) smoke(real(enc), f.x, f.y); enc.v.foxes = enc.v.foxes.filter(x => x !== f); }
  function foxIdle(e) { const dx = H.x - e.x, dy = H.y - e.y, reach = 160 * sc(e), want = H.x - sgn(dx || 1) * reach;
    e.face = sgn(dx) || e.face;
    if (Math.abs(e.x - want) < HH() * 0.5 && Math.abs(dy) < 26) { if (--e.biteT <= 0) { e.biteT = S(1.4); begin(e, 'bite'); return true; } if (e.an !== 'idle') play(e, 'idle', true); return true; }
    if (e.an !== 'walk') play(e, 'walk', true); walkTo(e, want, H.y, 2.4); e.face = sgn(dx) || e.face; return true; }
  /* 變成人形（血量 50%）：煙霧一起，換人形圖集；血量不回 */
  function human(enc) { const e = real(enc), v = enc.v, u = A.get('b_kyubi_h'); if (!u) return false; killClones(enc, true); smoke(e, e.x, e.y);
    v.ring = null; v.beams = []; v.proj = []; v.human = 1; e.unit = 'b_kyubi_h'; e.actor = 'kyubih'; e.vh = med(u.act.kyubih_idle_right3q.f.map(f => f[5])); e.inv = S(2); play(e, 'howl');
    G.UI.banner('白九尾', '現出人形——狐靈要來了'); enc.cd = S(2); v.cd.summon = S(2.5); return true; }

  /* ---------- 指揮 ---------- */
  function director(enc) {
    const e = real(enc), v = enc.v; if (!e || e.st === 'dead') return;
    v.t++; if (e.inv > 0) e.inv--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
    if (v.charm > 0) { v.charm--; if (v.charm % 5 === 0) mf(e, 'charmed', { x: H.x, y: H.y }); if (v.px !== undefined && !H.act) { H.x = v.px + (H.x - v.px) * 0.5; H.y = v.py + (H.y - v.py) * 0.5; } } v.px = H.x; v.py = H.y;
    stepFx(enc);
    if (v.clones.length && --v.cloneT <= 0) killClones(enc);
    for (const f of v.foxes.slice()) if (--f.life <= 0) killFox(enc, f);
    if (!v.human && e.hp / e.hpMax < 0.5 && !e.mv && human(enc)) return;
    for (const x of v.boom) { x.t++; if (x.t === S(0.25)) { if (!mf(e, 'boom', { x: x.x, y: x.y, r: 1.4 })) fx(e, N + '_clone_smoke', x.x, x.y, { s: sc(e) * 1.6, nat: 1 }); if (inCircle(x.x, x.y, HH() * 1.4)) hit(e, 1.2); SC.shake = 5; } } v.boom = v.boom.filter(x => x.t <= S(0.25));
    const hp = e.hp / e.hpMax, ph = enc.diff >= 3 && hp < 0.15 ? 4 : hp < 0.33 ? 3 : hp < 0.66 ? 2 : 1;
    if (ph > v.ph && !e.mv) { v.ph = ph; e.inv = S(2); play(e, 'howl'); v.tails = ph >= 3 ? 3 : ph >= 2 ? 6 : 9; if (ph >= 2 && v.prevTails !== v.tails) { G.UI.toast(['', '', '尾巴斷了三條——剩六條', v.human ? '狐靈躁動——一次會召來三隻' : '只剩三條尾巴了', '九重之怨　覺醒'][ph]); v.prevTails = v.tails; }
      killClones(enc); if (ph === 3) v.cd.ult = S(2.4); if (ph === 4) v.cd.tama = S(2.4); enc.cd = S(2.4); return; }
    if (e.mv || e.st === 'hurt') return;
    if (enc.cd > 0) { enc.cd--; keep(e); return; }
    let k;
    if (v.ph >= 4 && !(v.cd.tama > 0)) { k = 'tamamo'; v.cd.tama = S(22); }
    else if (v.ph >= 3 && !(v.cd.ult > 0)) { k = 'ult'; v.cd.ult = S(26); }
    else if (!v.human && !(v.cd.burst > 0) && v.t > S(8)) { k = 'kburst'; v.cd.burst = S((G.GDIFF && G.GDIFF.i && G.GDIFF.i() >= 3) ? 14 : 21); }   /* r3.580.0：爆發 */
    else if (!v.human && Math.hypot(H.x - e.x, H.y - e.y) > HH() * 3.6 && !(v.cd.pounce > 0)) { k = 'pounce'; v.cd.pounce = S(5); }   /* 跳撲近身 */
    else if (!v.human && Math.abs(H.x - e.x) < HH() * 2 && Math.abs(H.y - e.y) < 40 && Math.random() < 0.55) k = 'tail';   /* 近身普攻 */
    else { const near = Math.abs(H.x - e.x) < HH() * 2.6 && Math.abs(H.y - e.y) < 40, L = v.human ? (near ? ['hbolt', 'hbolt', 'pillar'] : ['hbolt', 'pillar', 'pillar']) : near ? ['whip', 'whip', 'fire', 'beam'] : ['fire', 'beam', 'fire'];
      if (!v.clones.length && !(v.cd.clone > 0)) L.push('clone', 'clone');
      if (v.human && !v.foxes.length && !(v.cd.summon > 0)) L.push('summon', 'summon', 'summon');
      if (v.ph >= 2) { if (v.human) { if (!v.vort) L.push('vortex', 'vortex'); if (!v.sh && !(v.cd.shield > 0)) L.push('shield'); } else L.push(near ? 'whip3' : 'ring', 'ring'); if (!(v.cd.charm > 0)) L.push('charm'); }
      k = L[Math.floor(Math.random() * L.length)]; if (k === 'shield') v.cd.shield = S(16); if (k === 'clone') v.cd.clone = S(24); if (k === 'charm') v.cd.charm = S(14); if (k === 'summon') v.cd.summon = S(12); }
    begin(e, k); const br = [1.3, 1.0, 0.9, 0.75, 0.6][Math.max(0, Math.min(4, G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1))]; enc.cd = k === 'tail' || k === 'pounce' ? S(rnd(0.3, 0.5)) : k === 'kburst' ? S(0.3) : S((v.ph === 1 ? rnd(0.9, 1.4) : rnd(0.6, 1.1)) * br);   /* r3.580.0 */
  }
  function keep(e) { const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), want = HH() * 3;   // 保持中距離繞行
    if (Math.abs(d - want) > HH() * 0.8) { if (e.an !== 'run') play(e, 'run', true); const k = d > want ? 1 : -1; walkTo(e, e.x + (H.x - e.x) / d * HH() * k, e.y + (H.y - e.y) / d * HH() * k, 2.6); }
    else if (e.an !== 'idle') { play(e, 'idle', true); } if (e.an === 'idle') e.face = sgn(H.x - e.x); }
  /* 分身待機：每 1.6s 放狐火（玉藻前期間由本體指揮） */
  function idle(e) { if (e.sfox) return foxIdle(e); if (!e.clone) return false; const v = e.enc.v; if (e.an !== 'idle') play(e, 'idle', true); e.face = sgn(H.x - e.x);
    if (!v.tama && --e.fireT <= 0) { e.fireT = S(1.6); begin(e, v.human ? 'hbolt' : 'fire'); } return true; }

  /* ---------- 投射物、光束、結界、毒霧 ---------- */
  function stepFx(enc) { const v = enc.v, e = real(enc);
    for (const p of v.proj) { if (p.vf) { if (p.t % 3 === 0) mf(e, 'spark', { x: p.x, y: p.y - (p.hb ? p.h : HH() * 0.5), a: p.fake ? 0.45 : 1 }); } else if (!p.hb && p.t % 8 === 0 && B.inkFx) B.inkFx('P2_1', p.x, p.y - HH() * 0.5, HH() * 0.5, ['#35b4ff', '#e4f8ff', '#14303e'], { life: 260, rot: Math.atan2(p.vy, p.vx) + 1.57, a: p.fake ? 0.45 : 0.95 });   /* r3.619.0：狐火（藍焰） */ p.t++; p.x += p.vx; p.y += p.vy;   // 狐火會飛越障礙
      if (!p.fake && !p.hit && Math.abs(H.x - p.x) < HH() * 0.35 && Math.abs(H.y - p.y) < 20) { p.hit = hit(e, p.hb ? 1.0 : 0.9) ? 1 : 0; if (p.hit && !(G.t - (v.bst || 0) < 6)) { v.bst = G.t; mf(e, 'burst', { x: p.x, y: p.y }); } if (p.hb) { fx(e, 'kh_impact', p.x, p.y - p.h); p.t = p.life; } } }
    v.proj = v.proj.filter(p => p.t < p.life);
    for (const b of v.beams) { if (!b.vf && b.t % 3 === 0 && B.inkFx && !b.fake) { const L = Math.hypot(b.x1 - b.x, b.y1 - b.y); B.inkFx('SL6', (b.x + b.x1) / 2, (b.y + b.y1) / 2, L * 1.05, ['#9ad8ff', '#ffffff', '#14303e'], { rot: Math.atan2(b.y1 - b.y, b.x1 - b.x), life: 160, sy: 1.1, fi: 0.1 }); if (b.t % 6 === 0) B.inkFx('SL9', b.x1, b.y1, HH() * 1.2, ['#35b4ff', '#e4f8ff', '#14303e'], { life: 200 }); } b.t++; }   /* r3.619.0：天狐光（光束本體加粗＋盡頭爆光） */ v.beams = v.beams.filter(b => b.t < b.life);
    const r = v.ring; if (r) { r.t++; r.hitT--; const R = HH() * (0.6 + Math.min(2.3, r.t / 60 * 0.78)); if (!r.vf && r.t % 5 === 0 && B.inkFx) for (let i = 0; i < 2; i++) { const a = r.t * 0.08 + i * 3.14 + Math.random() * 0.5; B.inkFx('P2_1', r.e.x + Math.cos(a) * R, r.e.y + Math.sin(a) * R * 0.35 - HH() * 0.4, HH() * 0.8, ['#35b4ff', '#e4f8ff', '#14303e'], { life: 360, rise: 16 }); }   /* r3.619.0：狐火環（一圈藍焰往外擴） */
      for (let i = 0; i < 8; i++) { const a = r.t * 0.05 + i * Math.PI / 4, x = r.e.x + Math.cos(a) * R, y = r.e.y + Math.sin(a) * R * 0.45; if (r.hitT <= 0 && Math.abs(H.x - x) < HH() * 0.35 && Math.abs(H.y - y) < 18 && hit(e, 0.7)) r.hitT = 30; }
      if (r.t > r.life) v.ring = null; }
    const w = v.vort; if (w) { w.t++; w.hitT--; const d = Math.hypot(H.x - w.x, (H.y - w.y) * 1.6), on = w.t < w.life;
      if (on) { const k = 0.7 / (d || 1); if (d > 2) { const nx = w.x + (H.x - w.x) * k, ny = w.y + (H.y - w.y) * k * 0.6; if (!SC.walkable || SC.walkable(nx, ny)) { w.x = nx; w.y = ny; } }
        if (d < HH() * 2.2 && d > HH() * 0.3 && !H.act) { H.x += (w.x - H.x) * 0.012; H.y += (w.y - H.y) * 0.012; }   // 吸力
        if (w.hitT <= 0 && inCircle(w.x, w.y, HH() * 0.75)) { if (hit(e, 0.6)) w.hitT = S(0.6); }
        if (++w.shT >= S(0.224)) { w.shT = 0; const u = HU(); if (u) fx(e, 'kh_shear', w.x + rnd(-8, 8), w.y - u.act.kh_vortex.f[0][5] * sc(e) * rnd(0.25, 0.7)); } }
      const u = HU(); if (!u || w.t > w.life + segD(u.act.kh_vlife, 4) / TK) v.vort = null; }
    const sh = v.sh; if (sh) { sh.t++; if (sh.rel < 0 && sh.t > sh.life) sh.rel = 0; if (sh.rel >= 0 && ++sh.rel > 40) v.sh = null; }
    if (v.mist) { v.mist.t++; if (v.mist.t > v.mist.life) v.mist = null; }
    if (v.stone) v.stone.t++; for (const s of v.stakes) s.t++;
  }

  /* ---------- 繪製 ---------- */
  function underBody(e, fr, s, fl, a) { const u = U(); if (!u) return; const r = u.act[N + '_tail_sway']; if (!r) return; if (e.sfox) return;
    if (e.actor !== N) { refl(e, fr, s, fl, a); return; }   /* r3.292.0：人形的尾巴已經畫在人物圖裡 */
    const n = tails(e), lx = fr[2] * 0.2, ly = fr[3] * 0.4, bx = e.x + (fl ? -1 : 1) * (lx - fr[4]) * s, by = e.y - (fr[5] - ly) * s;   // 臀部（原圖面右：左側 20%、高 40%）
    for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : i / (n - 1), ang = (-75 + t * 85) * Math.PI / 180, f2 = A.frameAt(Object.assign({}, r, { loop: true }), G.t * TK + i * 110 + e.ph);
      ctx.save(); ctx.translate(bx, by); if (fl) ctx.scale(-1, 1); ctx.rotate(ang); ctx.globalAlpha = a; const k = s * 0.62;
      ctx.drawImage(u.imgs[f2[7]], f2[0], f2[1], f2[2], f2[3], -f2[4] * k, -f2[5] * k, f2[2] * k, f2[3] * k); ctx.restore(); }
    refl(e, fr, s, fl, a); }
  function refl(e, fr, s, fl, a) { const u = A.get(e.unit); if (!u || !e.enc.v.clones.length || e.clone) return; ctx.save(); ctx.globalAlpha = 0.22 * a; ctx.translate(e.x, e.y); ctx.scale(fl ? -1 : 1, -0.45); s *= fr[8] || 1;   // 本體倒影（跟本體一樣大）
      ctx.drawImage(u.imgs[fr[7]], fr[0], fr[1], fr[2], fr[3], -fr[4] * s, -fr[5] * s, fr[2] * s, fr[3] * s); ctx.restore(); }
  /* r3.762.0：殺生石跑位提示——最近的淨化樁標「往這裡」（雙框＋主角腳邊箭頭），進圈後改「已入圈」；三根都有效，不鎖方向 */
  function stakeSt(v) { let inI = -1, nI = -1, nd = 1e9; v.stakes.forEach((s, i) => { const d = Math.hypot(H.x - s.x, (H.y - s.y) * 1.6); if (d < HH() * 0.9 && inI < 0) inI = i; if (d < nd) { nd = d; nI = i; } }); return { inI, nI }; }
  function stakeRec(v, s, i, st) { if (st.inI >= 0 || i !== st.nI) return; const k = 0.5 + 0.5 * Math.sin(G.t * 0.2); ctx.save(); ctx.strokeStyle = `rgba(150,210,255,${0.55 + 0.45 * k})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(s.x, s.y, HH() * 0.9 + 6 + 3 * k, (HH() * 0.9 + 6 + 3 * k) * 0.42, 0, 0, 6.283); ctx.stroke(); ctx.restore(); }
  function heroArrow(v, st) { if (st.inI >= 0 || st.nI < 0) return; const s = v.stakes[st.nI], an = Math.atan2((s.y - H.y) * 1.6, s.x - H.x), r = HH() * 0.45; ctx.save(); ctx.translate(H.x + Math.cos(an) * r, H.y + Math.sin(an) * r * 0.42); ctx.rotate(Math.atan2(Math.sin(an) * 0.42, Math.cos(an)));
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(G.t * 0.25); ctx.fillStyle = '#9fd8ff'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-4, -8); ctx.lineTo(0, 0); ctx.lineTo(-4, 8); ctx.closePath(); ctx.fill(); ctx.restore(); }
  if (G.BOSS && G.BOSS.HINTS) { G.BOSS.HINTS['kyubi:ult'] = (e, m) => { const v = e.enc.v; if (!v.stakes.length || m.t >= S(2.25)) return null; const st = stakeSt(v); return { n: '殺生石', a: st.inI >= 0 ? '已入圈，保持位置' : '進入任一淨化樁光圈', left: S(2.25) - m.t, tot: S(2.25) }; };
    G.BOSS.CSTAT.kyubi = enc => { const sh = enc.v && enc.v.sh; return sh && sh.rel < 0 && sh.hp > 0 ? { n: '狐火護盾', a: '還能擋 ' + sh.hp + ' 下', pips: [sh.hp, 3] } : null; }; }
  function drawUnder(enc) { const v = enc.v, u = U(), e = real(enc); if (!u || !e) return;
    if (v.stone) { const r = u.act[N + '_sessho']; A.draw(u, r.f[0], v.stone.x, v.stone.y, sc(e) * 1.1, false, Math.min(1, v.stone.t / 15)); }
    if (v.stakes.length) { const st = stakeSt(v); v.stakes.forEach((s, i) => { stakeRec(v, s, i, st); G.WARNFX.mark(ctx, s.x, s.y, HH() * 0.9, HH() * 0.9 * 0.42, '255,236,170', true, i === st.inI ? '已入圈' : st.inI < 0 && i === st.nI ? '往這裡' : '安全', s.t); A.draw(u, u.act[N + '_stake'].f[0], s.x, s.y, sc(e) * 0.8, false, 1); }); heroArrow(v, st); } }
  function drawOver(enc) { const v = enc.v, u = U(), e = real(enc); if (!u || !e) return;
    const fr0 = u.act[N + '_fox_fire'];
    const hu = HU();
    if (hu) { const k = sc(e);
      const dr = (f, a) => { ctx.globalAlpha = a; ctx.drawImage(hu.imgs[f[7]], f[0], f[1], f[2], f[3], -f[4] * k, -f[5] * k, f[2] * k, f[3] * k); };
      for (const p of v.proj) if (p.hb && !p.vf) { const ang = Math.atan2(p.vy * 1.6, p.vx), a = Math.min(1, (p.life - p.t) / 10);
        ctx.save(); ctx.translate(p.x, p.y - p.h); ctx.rotate(ang); dr(A.frameAt(Object.assign({}, hu.act.kh_jet, { loop: true }), p.t * TK), a * 0.9); dr(A.frameAt(hu.act.kh_bolt, p.t * TK), a); ctx.restore(); }
      const w = v.vort; if (w) { const L = hu.act.kh_vlife, ms = w.t * TK, f0 = segD(L, 0), fr = ms < f0 ? seg(L, 0, ms) : w.t < w.life ? A.frameAt(hu.act.kh_vortex, ms - f0) : seg(L, 4, (w.t - w.life) * TK);
        A.draw(hu, fr, w.x, w.y, k, false, 1); }
      const sh = v.sh; if (sh && e.st !== 'dead') { const L = hu.act.kh_slife, ms = sh.t * TK, f0 = segD(L, 0), fr = sh.rel >= 0 ? seg(L, 4, sh.rel * TK) : ms < f0 ? seg(L, 0, ms) : A.frameAt(hu.act.kh_shield, ms - f0);
        A.draw(hu, fr, e.x, e.y, k, e.face < 0, sh.flash > 0 ? (sh.flash--, 1) : 0.95); } }
    for (const p of v.proj) { if (p.hb || p.vf) continue; const f = A.frameAt(Object.assign({}, fr0, { loop: true }), 135 + (p.t * TK) % 270), ang = Math.atan2(p.vy * 1.6, p.vx), k = sc(e) * 0.55;
      ctx.save(); ctx.translate(p.x, p.y - HH() * 0.45); ctx.rotate(ang); ctx.globalAlpha = Math.min(1, (p.life - p.t) / 10); ctx.drawImage(u.imgs[f[7]], f[0], f[1], f[2], f[3], -f[2] * k * 0.8, -f[3] * k / 2, f[2] * k, f[3] * k); ctx.restore(); }
    const br = u.act[N + '_celestial_beam'];
    for (const b of v.beams) { if (b.vf) continue; const f = A.frameAt(Object.assign({}, br, { loop: true }), 135 + (b.t * TK) % 270), L = Math.hypot(b.x1 - b.x, b.y1 - b.y), h = HH() * 0.9, a = Math.min(1, (b.life - b.t) / 8, b.t / 3);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.y1 - b.y, b.x1 - b.x)); ctx.drawImage(u.imgs[f[7]], f[0], f[1], f[2], f[3], 0, -h / 2, L, h); ctx.restore(); }
    if (v.ring && !v.ring.vf) { const r = v.ring, R = HH() * (0.6 + Math.min(2.3, r.t / 60 * 0.78)), a = Math.min(1, (r.life - r.t) / 15);
      for (let i = 0; i < 8; i++) { const ang = r.t * 0.05 + i * Math.PI / 4, x = r.e.x + Math.cos(ang) * R, y = r.e.y + Math.sin(ang) * R * 0.45, f = A.frameAt(Object.assign({}, fr0, { loop: true }), 135 + (r.t * TK + i * 60) % 270);
        A.draw(u, f, x, y - HH() * 0.3, sc(e) * 0.45, Math.sin(ang) > 0, a); } }
    if (v.mist) { const m = v.mist, a = Math.min(1, m.t / 15, (m.life - m.t) / 20), f = A.frameAt(u.act[N + '_poison_mist'], Math.min(400, m.t * TK)), s = SC.def.w / f[2] * 0.36;
      for (let x = 120; x < SC.def.w; x += f[2] * s * 0.8) for (const y of [SC.y0 + 30, (SC.y0 + SC.y1) / 2, SC.y1]) A.draw(u, f, x, y, s, false, 0.85 * a);
      { const st = stakeSt(v); v.stakes.forEach((s, i) => stakeRec(v, s, i, st)); heroArrow(v, st); }
      for (const s of v.stakes) { ctx.save(); ctx.strokeStyle = 'rgba(255,240,190,.95)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(s.x, s.y, HH() * 0.9, HH() * 0.9 * 0.42, 0, 0, 6.283); ctx.stroke(); ctx.restore(); A.draw(u, u.act[N + '_stake'].f[0], s.x, s.y, sc(e) * 0.8, false, 1); } }   // 淨化樁在毒霧上方仍看得見
    if (v.charm > 0 && G.t % 20 < 10) G.txt('魅惑', H.x, H.y - HH() * 1.2, 11, '#ff9ad5', 'center');
  }

  const DK = { fxK: { whip_arc: 1.35, charm_motes: 1.4, clone_smoke: 1.2 },   /* r3.582.0：原招特效逐一比對判定範圍後放大 */
    name: '白九尾', sub: '狐路的主人', unit: 'b_kyubi', hpK: 12, atkK: 1.6, nat: 1, dir: 'right3q', map: ['W_R03_07'], extra: ['b_kyubi_h'],
    actors: [{ id: N, name: '白九尾', size: 1.25, moves: [] }], mv: MV, vf: VF, director, idle, underBody, drawUnder, drawOver,
    init(enc) { enc.v = { ph: 1, tails: 9, cd: { clone: S(6) }, proj: [], beams: [], clones: [], foxes: [], boom: [], stakes: [], stone: null, mist: null, ring: null, charm: 0, t: 0 }; enc.cd = S(1.2); A.load('b_kyubi_h'); A.load('b_kyubi'); },
    finish(enc) { killClones(enc, true); const v = enc.v; for (const f of (v.foxes || []).slice()) killFox(enc, f, true); v.proj = []; v.beams = []; v.ring = null; v.mist = null; v.vort = null; v.sh = null; v.stone = null; v.stakes = []; },
    preDamage(e, big) { const enc = e.enc, v = enc.v; if (e.sfox) { killFox(enc, e); return true; }
      if (e.clone) { if (e.st === 'dead') return true; e.st = 'dead'; e.alpha = 0; v.clones = v.clones.filter(c => c !== e); smoke(real(enc), e.x, e.y); v.boom.push({ x: e.x, y: e.y, t: 0 }); circle(e.x, e.y, HH() * 1.4, S(0.25)); G.UI.toast('是分身！'); if (!v.clones.length) real(enc).nobar = 0; return true; }
      if (v.clones.length && !v.tama) { killClones(enc); G.UI.toast('識破真身！'); }
      const sh = v.sh, u = HU(); if (sh && sh.rel < 0 && u && sh.t * TK > segD(u.act.kh_slife, 0) * 0.6) { sh.flash = 6; if (--sh.hp <= 0) { sh.rel = 0; G.UI.toast('狐火護盾碎了！'); } return true; }   // r3.294.0 護盾擋下
      return false; } };
  DK.stage = { names: ['九尾', '白九尾'], unit: 'b_kyubi_h', cn: 'kyubih_idle_right3q', hk: 1.1, after: () => !!G.SAVE.data.flags.boss_W_R03_07 };
  B.reg('kyubi', DK);
  /* r3.292.0：人形九尾（五條大橋再戰、世界事件「狐火月夜」）：一開始就是人形，會召喚狐靈 */
  B.reg('kyubi_h', Object.assign({}, DK, { name: '白九尾・人形', sub: '五條大橋', unit: 'b_kyubi_h', hpK: 9, map: [], extra: ['b_kyubi'], actors: [{ id: 'kyubih', name: '白九尾', size: 1.25, moves: [] }],
    init(enc) { DK.init(enc); enc.v.human = 1; enc.v.cd.summon = S(3); } }));
  /* 非戰鬥場合（劇情、對話、任務標記）的九尾一律用人形，尾巴畫在人物圖裡 */
  (function st() { if (!G.QST || !G.QST.STAT) return G.WAIT(st, 100); for (const n of ['九尾', '白九尾']) G.QST.STAT[n] = ['b_kyubi_h', 1.1, 'kyubih_idle_right3q', 1]; })();
}));

/* ■ 30_boss_raiju
 * 說明    : 第四章頭目「雷獸王」（第四章頭目地圖 W_R04_07），P3 原圖（面向右，四足獸）。
 *           ‧ 場上：3 根避雷針（落雷打在附近就充電）、8 個水窪（連鎖閃電導電點）。
 *           ‧ 招式：雷爪／雷光突進／落雷／追雷雲／雷獸召喚／連鎖閃電／雷鳴咆哮（麻痺 70 格）／必殺・萬雷／無間・雷神降臨。
 *           ‧ 必殺・萬雷：要有已充電的避雷針才會放；站進針旁光圈＝安全，撐過後雷獸王反受 6% 傷害並露出破綻。
 *           ‧ 電尾可破壞（受傷的 32% 打在尾上，尾血量＝最大血量 10%）：落雷 6→3 處、連鎖 3→2 處，追雷雲不變。
 *           ‧ 原圖修正：奔跑、突進的水平錨點含位移（身體左右跳）→ 改為軀幹中心原地播放。
 * 依賴    : 26_boss（G.BOSS.reg／api 與掛勾）、03_actors（spawnOni、hurtHero）、25_walk（randSpot／snap）。
 */
G.MOD(300, '30_boss_raiju', (function () {
  'use strict';
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, hit, walkTo, S, rnd, sgn, begin, TK, HH } = B.api;
  const N = 'raijuo', U = () => A.get('b_raiju'), R = G.FN.unit0;
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const safe = v => v.rods.some(r => r.ch && !r.br && near(r.x, r.y, HH() * 1.2));
  /* 落雷：預兆 tl 秒的圈 → 雷擊＋電爆；打到主角（不在安全圈）＋讓附近避雷針充電 */
  function bolt(e, x, y, tl, o) { const v = e.enc.v; circle(x, y, HH() * 0.8, S(tl), (o && o.col) || '120,170,255'); v.bolts.push(Object.assign({ e, x, y, t: -S(tl), life: 36 }, o || {})); }
  /* 雷柱：錨點在頂端 → 依原圖高度縮放到約 3.6 個主角高、底端落在地面 */
  function boltFx(e, x, y) { const EL = G.YSK && G.YSK.ELFX; if (EL && EL.on && EL.KIND && EL.T && EL.T.ep('P1_1') && EL.KIND.strike(null, {}, EL.PAL.thunder, x, y, HH() * G.SC.depth(y) * 1.1, 0, y, 0.8) !== false) return;   /* r3.580.0：新版雷電零件 */
    const u = U(), h = u ? Math.max(...u.act[N + '_bolt'].f.map(f => f[3])) : 180, k = HH() * 3.6 / h; fx(e, N + '_bolt', x, y - h * k, { s: k }); }
  const MV = {
    /* 雷爪：預兆 0.6s → 0.25s 後三道電爪（判定一次）→ 收招 0.3s */
    claw: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'claw'); circle(e.x + e.face * HH() * 1.1, e.y, HH() * 1.5, S(0.6)); },
      step(e, m) { if (m.t < S(0.6)) { e.at = Math.min(e.at, 280); return false; }
        if (m.t === S(0.6) + S(0.25)) { fx(e, N + '_claw_slash', e.x + e.face * HH() * 1.2, e.y - HH() * 0.5, { s: sc(e) * 1.3 }); if (near(e.x + e.face * HH() * 1.1, e.y, HH() * 1.5)) hit(e, 1.3); }
        return m.t > S(0.6) + S(0.25) + S(0.3) + 10; } },
    /* r3.580.0：普攻（雷爪二連，無地面警示）／雷光衝刺步／爆發（交叉型：兩道雷光突進交叉 → 交點落雷三連） */
    rclaw: { go() {}, step: (e, m) => B.kit.melee(e, m, { an: 'claw', off: 1.1, r: 1.6, part: 'CL1', P: ['#9a68ff', '#f0e6ff', '#262040'], m: 1.0, w: 2.0 }) },
    rstep: { go() {}, step: (e, m) => B.kit.close(e, m, { an: 'dash', at: 0.25, max: 3.6, v: 30, trail: 'thunder_spark', then: 'rclaw' }) },
    xburst: { go(e, m) { B.kit.burstCue(e, '雷獸王　雷光交錯！'); m.i = 0; const a = Math.atan2(H.y - e.y, H.x - e.x); m.cx = H.x; m.cy = H.y;
        const L = HH() * 3.2; m.pts = [[m.cx - Math.cos(a + 0.7) * L, m.cy - Math.sin(a + 0.7) * L * 0.5, m.cx + Math.cos(a + 0.7) * L, m.cy + Math.sin(a + 0.7) * L * 0.5], [m.cx - Math.cos(a - 0.7) * L, m.cy - Math.sin(a - 0.7) * L * 0.5, m.cx + Math.cos(a - 0.7) * L, m.cy + Math.sin(a - 0.7) * L * 0.5]];
        for (const p of m.pts) lane(p[0], p[1], p[2], p[3], HH() * 0.7, S(0.5), '240,210,90'); },
      step(e, m) { const seg = S(0.5) + 12, k = m.t;   /* 兩段：預兆 0.5 秒 → 0.2 秒衝過（判定）；第二段緊接 */
        for (let j = 0; j < 2; j++) { const t0 = j * (seg + S(0.3)), p = m.pts[j]; if (j === 1 && k === t0) lane(p[0], p[1], p[2], p[3], HH() * 0.7, S(0.5), '240,210,90');
          if (k === t0 + S(0.5) - 1) { e.x = p[0]; e.y = p[1]; play(e, 'dash'); m.hit = 0; }
          if (k >= t0 + S(0.5) && k < t0 + seg) { const q = (k - t0 - S(0.5)) / 12; e.x = p[0] + (p[2] - p[0]) * q; e.y = p[1] + (p[3] - p[1]) * q; if (!m.hit && near(e.x, e.y, HH() * 0.9)) m.hit = hit(e, 1.2);
            const t = G.YSK && G.YSK.ELFX && G.YSK.ELFX.T; if (t && k % 2 === 0) t.pt('thunder_spark', e.x, e.y, HH(), 3, { sp: 6 }); } }
        const tb = 2 * (seg + S(0.3)); if (k === tb) for (let i = 0; i < 3; i++) bolt(e, m.cx + (i - 1) * HH() * 0.5, m.cy + (i % 2 ? 10 : -10), 0.5 + i * 0.25, { r: 1.0 });
        if (k === tb + 2) play(e, 'roar'); if (k > tb + S(1.4)) { B.kit.breach(e, 1.8); return true; } return false; } },
    /* 雷光突進：預兆 0.75s（直線約 7 身）→ 疾衝（殘影，判定一次）→ 收招 0.35s */
    dash: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'dash'); const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1; m.dx = dx / d; m.dy = Math.max(-0.35, Math.min(0.35, dy / d));
        [m.ex, m.ey] = B.api.dashEnd(e.x, e.y, m.dx, m.dy, HH() * 7); lane(e.x, e.y, m.ex, m.ey, HH() * 0.8, S(0.75), '240,210,90'); m.trail = []; },
      step(e, m) { const T = S(0.75);
        if (m.t < T) { e.at = Math.min(e.at, 300); return false; }
        if (m.t === T) { e.at = 420; fx(e, N + '_ground_impact', e.x, e.y, { s: sc(e) * 1.2 }); }
        if (!m.done) { m.trail.push([e.x, e.y]); if (m.trail.length > 5) m.trail.shift(); e.trail = m.trail; e.at = 520;
          const arrived = walkTo(e, m.ex, m.ey, 14); if (!m.hit && near(e.x, e.y, HH() * 0.9)) m.hit = hit(e, 1.5);
          if (arrived || Math.hypot(m.ex - e.x, m.ey - e.y) < 14) { m.done = m.t; e.trail = null; fx(e, N + '_ground_impact', e.x, e.y, { s: sc(e) * 1.4 }); SC.shake = 5; play(e, 'idle', true); } return false; }
        return m.t > m.done + S(0.35); },
      stop(e) { e.trail = null; } },
    /* 落雷：長嘯 0.4s → 主角周圍 6 處（斷尾 3 處）依序預兆 0.9s+0.14s×i → 落雷 → 收招 0.9s */
    rain: { go(e, m) { play(e, 'roar'); m.n = e.broken ? 3 : 6; },
      step(e, m) { if (m.t === S(0.4)) for (let i = 0; i < m.n; i++) { const p = i === 0 ? [H.x, H.y] : SC.snap(H.x + rnd(-2.6, 2.6) * HH(), H.y + rnd(-1, 1) * HH(), 'walk', 120) || [H.x, H.y]; bolt(e, p[0], p[1], 0.9 + i * 0.14); }
        return m.t > S(0.4) + S(0.9 + m.n * 0.14) + S(0.9); } },
    /* 追雷雲：長嘯 0.35s → 雷雲跟著主角（每格最多 1.5）→ 0.6s／2.0s／3.4s 各落一雷（預兆 0.5s）→ 收招 0.7s */
    cloud: { go(e, m) { play(e, 'roar'); },
      step(e, m) { const v = e.enc.v;
        if (m.t === S(0.35)) v.cloud = { x: H.x, y: H.y, t: 0, n: 0 };
        const c = v.cloud; if (c) { c.t++; const d = Math.hypot(H.x - c.x, H.y - c.y); if (d > 1) { const k = Math.min(1.5, d) / d; c.x += (H.x - c.x) * k; c.y += (H.y - c.y) * k; }
          for (const at of [0.6, 2.0, 3.4]) if (c.t === S(at - 0.5)) bolt(e, c.x, c.y, 0.5, { follow: c });
          if (c.t > S(3.4) + 30) v.cloud = null; }
        return m.t > S(0.35) + S(3.4) + S(0.7); },
      stop(e) { e.enc.v.cloud = null; } },
    /* 雷獸召喚（二階）：長嘯 → 叫出 2 隻小雷獸（困難以上 +1，場上最多 4）→ 收招 0.8s */
    summon: { go(e, m) { play(e, 'roar'); },
      step(e, m) { if (m.t === S(0.35)) { const v = e.enc.v; v.minions = v.minions.filter(k => k.st !== 'dead'); const want = Math.min(4 - v.minions.length, 2 + ((G.SAVE.data.diff && G.SAVE.data.diff.i >= 1) ? 1 : 0));
          for (let i = 0; i < want; i++) { const p = SC.snap(e.x + (i - 1) * HH() * 1.8, e.y + (i % 2 ? 30 : -30), 'open', 200) || [e.x, e.y]; boltFx(e, p[0], p[1]); fx(e, N + '_electric_burst', p[0], p[1], { s: sc(e) }); const k = G.spawnOni(p[0], p[1], 20, Math.max(1, e.lv - 4), 'enemy_raiju'); if (k) v.minions.push(k); } }
        return m.t > S(0.35) + S(0.8); } },
    /* 連鎖閃電（二階）：離主角最近的水窪＋其 4.4 身內的鄰窪（最多 3，斷尾 2）依序預兆 0.75s+0.3s×i → 導電爆裂 → 收招 0.6s */
    chain: { go(e, m) { play(e, 'roar'); const v = e.enc.v, P = v.pools.slice().sort((a, b) => Math.hypot(a.x - H.x, a.y - H.y) - Math.hypot(b.x - H.x, b.y - H.y)), f = P[0];
        m.list = [f].concat(P.slice(1).filter(p => Math.hypot(p.x - f.x, p.y - f.y) < HH() * 4.4)).slice(0, e.broken ? 2 : 3); },
      step(e, m) { if (m.t === S(0.35)) m.list.forEach((p, i) => { circle(p.x, p.y, HH() * 1.1, S(0.75 + i * 0.3), '120,200,255'); e.enc.v.bolts.push({ e, x: p.x, y: p.y, t: -S(0.75 + i * 0.3), life: 36, r: 1.1, pool: p }); });
        if (B.inkFx) m.list.forEach((p, i) => { if (p && m.t === S(0.35) + S(0.75 + i * 0.3)) { const q = i ? m.list[i - 1] : { x: e.x, y: e.y }; if (q) { B.streamFx(q.x, q.y - HH() * 0.5, p.x, p.y - HH() * 0.5, ['#9a68ff', '#f0e6ff', '#262040']); B.inkFx('P1_9', p.x, p.y, HH() * 2.2, ['#9a68ff', '#f0e6ff', '#262040'], { sy: 0.5, life: 500 }); } } });   /* r3.619.0：雷光沿雷池一路跳過去 */
        return m.t > S(0.35) + S(0.75 + m.list.length * 0.3) + S(0.6); } },
    /* 雷鳴咆哮（二階）：紫圈預兆 0.85s → 震波，圈內麻痺 70 格 → 收招 0.6s */
    roar: { go(e, m) { play(e, 'roar'); circle(e.x, e.y, HH() * 2.6, S(0.85), '170,110,240'); },
      step(e, m) { if (m.t < S(0.85)) { e.at = Math.min(e.at, 380); return false; }
        if (m.t === S(0.85)) { e.at = 420; fx(e, N + '_shock_wave', e.x, e.y, { s: sc(e) * 2.4 }); SC.shake = 6; if (near(e.x, e.y, HH() * 2.6) && H.inv <= 0) { e.enc.v.stun = 70; e.enc.v.sx = H.x; e.enc.v.sy = H.y; G.UI.toast('麻痺了！'); } }
        return m.t > S(0.85) + S(0.6); } },
    /* 必殺・萬雷（三階，需有已充電的避雷針）：全場警告＋針旁安全光圈 1.2s → 26 道落雷（每 2 格一道）→ 撐過：反受 6% 傷害＋破綻 1.5s */
    ult: { go(e, m) { play(e, 'roar'); e.enc.v.ultWarn = S(1.2); e.enc.v.ultHurt = 0; G.UI.banner('必殺・萬雷', '躲進充好電的避雷針光圈！'); },
      step(e, m) { const v = e.enc.v;
        if (m.t >= S(1.2) && m.t < S(1.2) + 52 && (m.t - S(1.2)) % 2 === 0) { const i = (m.t - S(1.2)) / 2, p = i % 5 === 0 ? [H.x, H.y] : [rnd(80, SC.def.w - 80), rnd(SC.y0, SC.y1)]; v.bolts.push({ e, x: p[0], y: p[1], t: -1, life: 30, ult: 1 }); }
        if (m.t === S(1.2) + 60) { v.ultWarn = 0; if (!v.ultHurt && H.hp > 0) { const d = Math.round(e.hpMax * 0.06); e.hp = Math.max(1, e.hp - d); e.flash = 10; G.NUMS.push({ x: e.x, y: e.y - HH() * 1.6, v: d, crit: true, t: 0 }); G.UI.toast('避雷針把雷導回去了！'); e.open = S(1.5); play(e, 'hurt'); }
          for (const r of v.rods) r.ch = 0; }
        return m.t > S(1.2) + 60 + S(1.4); },
      stop(e) { e.enc.v.ultWarn = 0; } },
    /* 無間・雷神降臨（四階）：先斷一根針 → 三波（斷尾兩波）雷暴：每波 1.2s 預告、12 道亂雷＋2 道追擊；
       斷針旁連砍 3 下可修好（0.9s 後充電）；針旁光圈安全 → 結束破綻 1s */
    raijin: { go(e, m) { play(e, 'roar'); const v = e.enc.v, ok = v.rods.filter(r => !r.br); if (ok.length) { const r = ok[Math.floor(Math.random() * ok.length)]; r.br = 1; r.ch = 0; r.rep = 0; }
        for (const r of v.rods) if (!r.br) r.ch = 1; m.w = 0; m.n = e.broken ? 2 : 3; m.t0 = 0; v.ultWarn = S(1.2); G.UI.banner('雷神降臨', '砍 3 下，修好斷掉的避雷針'); },
      step(e, m) { const v = e.enc.v, k = m.t - m.t0;
        if (k >= S(1.2) && k < S(1.2) + 28 && (k - S(1.2)) % 2 === 0) { const i = (k - S(1.2)) / 2, p = i < 2 ? [H.x + rnd(-10, 10), H.y] : [rnd(80, SC.def.w - 80), rnd(SC.y0, SC.y1)]; v.bolts.push({ e, x: p[0], y: p[1], t: -1, life: 30, ult: 1 }); }
        if (k === S(1.2) + 28) v.ultWarn = 0;
        if (k > S(1.2) + 28 + S(0.65)) { if (++m.w >= m.n) { e.open = S(1); play(e, 'hurt'); return true; } m.t0 = m.t; v.ultWarn = S(1.2); play(e, 'roar'); }
        return false; },
      stop(e) { e.enc.v.ultWarn = 0; } }
  };

  function director(enc) {
    const e = R(enc), v = enc.v; if (!e || e.st === 'dead') return;
    v.t++; if (e.inv > 0) e.inv--; if (e.open > 0) e.open--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
    if (v.stun > 0) { v.stun--; H.x = v.sx; H.y = v.sy; }
    if (v.ultWarn > 0) v.ultWarn--;
    // 落雷結算
    for (const b of v.bolts) { b.t++; if (b.follow && b.t < 0) { b.x = b.follow.x; b.y = b.follow.y; }
      if (b.t === 0) { boltFx(e, b.x, b.y); fx(e, N + '_electric_burst', b.x, b.y, { s: sc(e) * (b.r ? 1.3 : 1) });
        const rr = HH() * (b.r || 0.8); if (near(b.x, b.y, rr) && !(b.ult && safe(v))) { if (hit(e, 1.2) && b.ult) v.ultHurt = 1; }
        for (const r of v.rods) if (!r.br && Math.hypot(r.x - b.x, (r.y - b.y) * 1.6) < HH() * 1.4 && !r.ch) { r.ch = 1; G.UI.toast('避雷針充電了'); } } }
    v.bolts = v.bolts.filter(b => b.t < b.life);
    // 修針：斷針旁出手 3 次
    if (H.act && H.act !== v.lastAct) { v.lastAct = H.act; for (const r of v.rods) if (r.br && Math.hypot(H.x - r.x, (H.y - r.y) * 1.6) < HH() * 1.1) { r.rep = (r.rep || 0) + 1; fx(e, N + '_electric_burst', r.x, r.y - HH() * 0.8, { s: sc(e) * 0.6 }); if (r.rep >= 3) { r.br = 0; r.fixT = S(0.9); G.UI.toast('避雷針修好了！'); } } }
    if (!H.act) v.lastAct = null;
    for (const r of v.rods) if (r.fixT > 0 && --r.fixT === 0) r.ch = 1;
    const hp = e.hp / e.hpMax, ph = enc.diff >= 3 && hp < 0.15 ? 4 : hp < 0.33 ? 3 : hp < 0.66 ? 2 : 1;
    if (ph > v.ph && !e.mv) { v.ph = ph; e.inv = S(2); play(e, 'roar'); fx(e, N + '_shock_wave', e.x, e.y, { s: sc(e) * 2 }); SC.shake = 8; G.UI.toast(['', '', '雷獸王　怒吼', '雷獸王　雷光全開', '雷神　降臨'][ph]);
      if (ph === 3) v.cd.ult = S(2.4); if (ph === 4) v.cd.raijin = S(2.4); enc.cd = S(2.4); return; }
    if (e.mv || e.st === 'hurt') return;
    if (e.open > 0) { if (e.an !== 'idle' && e.an !== 'hurt') play(e, 'idle', true); return; }
    if (enc.cd > 0) { enc.cd--; keep(e); return; }
    const nearH = near(e.x, e.y, HH() * 2.4); let k; const dI = G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1, dist = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5);
    if (v.ph >= 4 && !(v.cd.raijin > 0)) { k = 'raijin'; v.cd.raijin = S(26); }
    else if (!(v.cd.burst > 0) && v.t > S(8)) { k = 'xburst'; v.cd.burst = S(dI >= 3 ? 14 : 21); }   /* r3.580.0：爆發 */
    else if (dist > HH() * 3.6 && !(v.cd.rstep > 0)) { k = 'rstep'; v.cd.rstep = S(4.5); }   /* 雷光衝刺步 */
    else if (dist < HH() * 2.1 && Math.random() < 0.6) k = 'rclaw';   /* 近身普攻 */
    else if (v.ph >= 3 && !(v.cd.ult > 0) && v.rods.some(r => r.ch && !r.br)) { k = 'ult'; v.cd.ult = S(22); }
    else { const L = nearH ? ['claw', 'claw', 'dash', 'rain'] : ['dash', 'rain', 'cloud'];
      if (v.ph >= 2) { L.push('chain', nearH ? 'roar' : 'chain'); if (v.minions.filter(x => x.st !== 'dead').length < 2 && !(v.cd.summon > 0)) L.push('summon'); }
      if (v.ph >= 3 && !v.rods.some(r => r.ch)) L.push('rain', 'cloud');   // 先讓針充電，才放得出萬雷
      k = L[Math.floor(Math.random() * L.length)]; if (k === 'summon') v.cd.summon = S(18); }
    begin(e, k); const br = [1.3, 1.0, 0.9, 0.75, 0.6][Math.max(0, Math.min(4, dI))]; enc.cd = k === 'rclaw' || k === 'rstep' ? S(rnd(0.3, 0.5)) : k === 'xburst' ? S(0.3) : S((v.ph === 1 ? rnd(0.9, 1.4) : rnd(0.6, 1.1)) * br);   /* r3.580.0 */
  }
  function keep(e) { const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), want = HH() * 2.6;
    if (Math.abs(d - want) > HH() * 0.8) { if (e.an !== 'run') play(e, 'run', true); const k = d > want ? 1 : -1; walkTo(e, e.x + (H.x - e.x) / d * HH() * k, e.y + (H.y - e.y) / d * HH() * k, 2.8); }
    else if (e.an !== 'idle') play(e, 'idle', true); if (e.an === 'idle') e.face = sgn(H.x - e.x); }

  /* ---------- 繪製 ---------- */
  function underBody(e, fr, s, fl, a) { const u = U(); if (!u) return;
    const tr = u.act[N + (e.broken ? '_electric_tail_broken' : '_electric_tail_intact')], f2 = A.frameAt(tr, G.t * TK + e.ph), k = s * 0.55;
    const bx = e.x + (fl ? -1 : 1) * (fr[2] * 0.14 - fr[4]) * s, by = e.y - (fr[5] - fr[3] * 0.38) * s;   // 尾根：原圖面右，左側 14%、高 38%
    ctx.save(); ctx.translate(bx, by); if (fl) ctx.scale(-1, 1); ctx.globalAlpha = a * 0.95; ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(u.imgs[f2[7]], f2[0], f2[1], f2[2], f2[3], -f2[4] * k, -f2[5] * k, f2[2] * k, f2[3] * k); ctx.restore();
    const dr = u.act[N + '_drum_ring'].f[0], dk = s * 0.5, cx = e.x + (fl ? -1 : 1) * (fr[2] * 0.42 - fr[4]) * s, cy = e.y - (fr[5] - fr[3] * 0.35) * s + dr[3] * dk * 0.45;   // 背上鼓環
    ctx.save(); ctx.globalAlpha = a; ctx.drawImage(u.imgs[dr[7]], dr[0], dr[1], dr[2], dr[3], cx - dr[4] * dk, cy - dr[5] * dk, dr[2] * dk, dr[3] * dk); ctx.restore();
    const s9 = s * (fr[8] || 1); if (e.trail) e.trail.forEach((p, i) => { ctx.save(); ctx.globalAlpha = 0.12 + i * 0.05; if (fl) { ctx.translate(p[0] * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(u.imgs[fr[7]], fr[0], fr[1], fr[2], fr[3], p[0] - fr[4] * s9, p[1] - fr[5] * s9, fr[2] * s9, fr[3] * s9); ctx.restore(); }); }
  function drawUnder(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    /* r3.364.0：水窪平常是淡淡的水面（無描邊），連鎖閃電鎖定時才亮 */
    for (const p of v.pools) { const hot = v.bolts.some(o => o.pool === p && o.t < 0), rx = HH() * 0.75, ry = HH() * 0.26; ctx.save();
      ctx.fillStyle = hot ? 'rgba(110,190,255,.38)' : 'rgba(28,52,78,.26)'; ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = `rgba(200,230,255,${hot ? 0.3 : 0.1})`; ctx.beginPath(); ctx.ellipse(p.x - rx * 0.25, p.y - ry * 0.3, rx * 0.4, ry * 0.18, -0.08, 0, 6.283); ctx.fill(); ctx.restore(); }
    if (v.ultWarn > 0) { const a = 0.18 + 0.1 * Math.sin(v.t * 0.5); ctx.save(); ctx.fillStyle = `rgba(230,70,50,${a})`; ctx.fillRect(0, SC.y0 - 40, SC.def.w, SC.y1 - SC.y0 + 80); ctx.restore(); }
    const big = e.mv && /^(ult|raijin)$/.test(e.mv.k);   /* r3.364.0：安全圈只在萬雷／雷神降臨時亮；平常針底一點微光 */
    for (const r of v.rods) { if (r.ch && !r.br) { const g = 0.75 + 0.25 * Math.sin(v.t * 0.2), R0 = big ? HH() * 1.2 : HH() * 0.4; ctx.save(); ctx.translate(r.x, r.y); ctx.scale(1, 0.42);
        const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, R0); gr.addColorStop(0, `rgba(255,236,150,${(big ? 0.42 : 0.22) * g})`); gr.addColorStop(0.75, `rgba(255,226,120,${(big ? 0.28 : 0.08) * g})`); gr.addColorStop(1, 'rgba(255,226,120,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, R0, 0, 6.283); ctx.fill();
        if (big) { ctx.strokeStyle = `rgba(255,240,170,${0.55 * g})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, R0 * 0.97, 0, 6.283); ctx.stroke(); } ctx.restore();
        if (big) G.txt('安全', r.x, r.y + HH() * 0.62, 11, '#ffe58a', 'center'); }
      const f = u.act[N + (r.br ? '_rod_broken' : '_rod')].f[0]; A.draw(u, f, r.x, r.y, sc(e) * 0.8, false, 1);
      if (r.br && r.rep) G.txt('修理 ' + r.rep + '／3', r.x, r.y - HH() * 1.8, 10, '#ffd76a', 'center'); } }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    if (v.cloud) { const f = A.frameAt(Object.assign({}, u.act[N + '_storm_cloud'], { loop: true }), v.cloud.t * TK); A.draw(u, f, v.cloud.x, v.cloud.y - HH() * 3.2, sc(e) * 1.2, false, Math.min(1, v.cloud.t / 15)); }
    if (v.stun > 0 && G.t % 16 < 9) G.txt('麻痺', H.x, H.y - HH() * 1.25, 11, '#c9a8ff', 'center');
    if (e.open > 0 && e.st !== 'dead') G.txt('破綻！', e.x, e.y - HH() * e.size * 1.2, 12, '#ffd76a', 'center'); }

  B.reg('raiju', { fxK: { claw_slash: 1.2, ground_impact: 1.8, shock_wave: 1.1 },   /* r3.582.0：原招特效逐一比對判定範圍後放大 */
    name: '雷獸王', sub: '雷原的主人', unit: 'b_raiju', foes: ['enemy_raiju'], hpK: 12, atkK: 1.6, nat: 1, dir: 'right3q', map: ['W_R04_07'],
    actors: [{ id: N, name: '雷獸王', size: 1.35, moves: [] }], mv: MV, director, underBody, drawUnder, drawOver,
    init(enc) { const e = R(enc); e.tailHp = e.hpMax * 0.1; const v = enc.v = { ph: 1, cd: {}, bolts: [], minions: [], rods: [], pools: [], cloud: null, stun: 0, ultWarn: 0, t: 0 };
      const av = [[e.x, e.y], [H.x, H.y]];
      for (let i = 0; i < 3; i++) { const p = SC.randSpot('open', null, av, HH() * 3) || [e.x + (i - 1) * HH() * 3, e.y]; av.push(p); v.rods.push({ x: p[0], y: p[1], ch: 0, br: 0 }); }
      for (let i = 0; i < 8; i++) { const p = SC.randSpot('open', null, av, HH() * 1.6); if (p) { av.push(p); v.pools.push({ x: p[0], y: p[1] }); } }
      enc.cd = S(1.2); },
    finish(enc) { const v = enc.v; for (const k of v.minions) if (k.st !== 'dead') { k.st = 'dead'; k.t = 0; } v.bolts = []; v.cloud = null; v.ultWarn = 0; v.rods = []; v.pools = []; },
    onDamage(e, d) { if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; }
      if (!e.broken) { e.tailHp -= d * 0.32; if (e.tailHp <= 0) { e.broken = 1; fx(e, N + '_electric_burst', e.x - e.face * HH() * 0.8, e.y - HH() * 0.8, { s: sc(e) * 1.2 }); SC.shake = 6; G.UI.toast('電尾斷了！落雷變少'); } }
      return false; } });
}));

/* ■ 31_boss_oni
 * 說明    : 第五章頭目「鬼王」（第五章頭目地圖 W_R05_07），P3 原圖（面向右）。
 *           ‧ 招式：金棒橫掃（斷棒＝鬼拳）／震地＋鐘乳石／鐵鍊拉扯／落石雨／小鬼召喚／金棒三連／火盆投擲／必殺・鬼王怒號／無間・百鬼召來。
 *           ‧ 金棒可破壞：受傷的 35% 打在金棒上（金棒血量＝最大血量 12%）→ 換斷棒圖，橫掃改短距鬼拳。
 *           ‧ 落石與震地留下殘骸（掩體，最多 5 個）；鬼王怒號：躲在殘骸後方（殘骸在你與鬼王之間）才安全，場上沒掩體會先砸一塊。
 *           ‧ 原圖修正：橫掃原圖只有站姿 0.69 倍 → 放大 1.45；行走 0.92 → 放大 1.08。
 * 依賴    : 26_boss（G.BOSS.reg／api 與掛勾）、03_actors（spawnOni、hurtHero）。
 */
G.MOD(310, '31_boss_oni', (function () {
  'use strict';
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, hit, walkTo, S, rnd, sgn, begin, TK, HH } = B.api;
  const N = 'oniking', U = () => A.get('b_oni'), R = G.FN.unit0;
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const imp = (e, x, y, k) => fx(e, N + '_ground_impact', x, y, { s: sc(e) * (k || 1.2) });
  /* 落物：預兆圈 tl 秒 → 落下（判定）→ 留殘骸 */
  function drop(e, x, y, tl, kind) { const v = e.enc.v; circle(x, y, HH() * 0.75, S(tl), '200,120,60'); v.falls.push({ e, x, y, t: -S(tl), kind: kind || (Math.random() < 0.5 ? 'stalactite_long' : 'falling_boulder') }); }
  function addDebris(v, x, y) { if (!SC.walkable(x, y)) return; v.debris.push({ x, y, tall: Math.random() < 0.4, t: 0 }); if (v.debris.length > 5) v.debris.shift(); }
  const covered = (e, v) => v.debris.some(d => { const dh = Math.hypot(H.x - d.x, (H.y - d.y) * 1.6), db = Math.hypot(e.x - d.x, e.y - d.y), hb = Math.hypot(e.x - H.x, e.y - H.y); return dh < HH() * 1.1 && db < hb; });

  /* 橫掃／鬼拳：預兆 → 出手 0.14s → 收招 */
  function swing(e, m, rev) {
    const br = e.broken, T = S(br ? 0.5 : (m.tl || 0.6)), rec = S(br ? 0.3 : 0.42);
    if (m.t === 1) { e.face = sgn(H.x - e.x) * (rev ? 1 : 1); play(e, br ? 'punch' : 'sweep'); if (rev) e.at = 0;
      if (br) lane(e.x, e.y, e.x + e.face * HH() * 1.95, e.y, HH() * 0.6, T); else circle(e.x + e.face * HH() * 0.9, e.y, HH() * 2.6, T); }
    if (m.t < T) { e.at = Math.min(e.at, br ? 260 : 270); return false; }
    if (m.t === T) e.at = br ? 420 : 290;
    if (m.t === T + S(0.14)) { if (br) { fx(e, N + '_ground_impact', e.x + e.face * HH() * 1.5, e.y - HH() * 0.6, { s: sc(e) * 0.8 }); if (inLane(e.x, e.y, e.x + e.face * HH() * 1.95, e.y, HH() * 0.6)) hit(e, 1.2); }
      else { fx(e, N + '_sweep_wake', e.x + e.face * HH() * 0.9, e.y - HH() * 0.5, { s: sc(e) * 1.6 }); if (near(e.x + e.face * HH() * 0.9, e.y, HH() * 2.6)) { if (hit(e, 1.4)) knock(e, HH() * 0.9); } } }
    return m.t > T + S(0.14) + rec;
  }
  function knock(e, px) { for (let i = 0; i < 6; i++) { const nx = H.x + e.face * px / 6; if (SC.walkable(nx, H.y)) H.x = nx; } }
  function slam(e, m, o) { const T = S((o && o.tl) || 0.7), fx0 = e.x + e.face * HH() * 1.2;
    if (m.t === 1) { e.face = sgn(H.x - e.x); play(e, 'slam'); circle(e.x + e.face * HH() * 1.2, e.y, HH() * 1.5, T); }
    if (m.t < T) { e.at = Math.min(e.at, 400); return false; }
    if (m.t === T) e.at = 420;
    if (m.t === T + 6) { if (!(B.crack && B.crack(fx0, e.y, 2.4))) imp(e, fx0, e.y, 1.8); else imp(e, fx0, e.y, 1.0); SC.shake = 8; if (near(fx0, e.y, HH() * 1.5)) { const c = near(fx0, e.y, HH() * 0.8); if (hit(e, 1.5) && c && B.launchHero) { if (G.knockHero) G.knockHero(fx0, e.y, 1.2); B.launchHero(0.55); } }   /* r3.579.0：新版地裂；中心震飛 */ if (!o || !o.noRock) drop(e, H.x + rnd(-20, 20), H.y + rnd(-8, 8), 1.0, 'stalactite_long'); }
    return m.t > T + 6 + S(0.5) + S(0.4); }

  /* ---------- r3.579.0：普攻（無地面警示）／衝刺步／爆發（節奏型：快、快、停、重） ---------- */
  /* 普攻：金棒短揮 1～3 下（依難度），第 1 下不擊退，收尾小擊退；起手 0.4 秒只看動作＋金棒亮光 */
  function jabHit(e, last) { const x = e.x + e.face * HH() * 1.0, k = HH() * SC.depth(e.y), Y = G.YSK && G.YSK.ELFX;
    if (Y && Y.T && Y.T.ep('SL2')) Y.T.inked('SL2', x, e.y - k * 0.7, k * 2.2, { f: e.face, life: 220, mode: 'lighter', fi: 0.05, fp: 2 }, ['#c49a5a', '#f0d9ad', '#2e2010'], 0.9); else fx(e, N + '_sweep_wake', x, e.y - HH() * 0.5, { s: sc(e) * 1.2 });
    if (near(x, e.y, HH() * 1.5) && hit(e, last ? 0.9 : 0.7) && last && G.knockHero) G.knockHero(e.x, e.y, 0.9); }
  const JN = () => { const d = G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1; return d <= 0 ? 1 : d <= 2 ? 2 : 3; };
  function jab(e, m) { if (m.t === 1) { m.n = JN(); m.i = 0; m.t0 = 1; e.face = sgn(H.x - e.x); play(e, 'sweep'); const Y = G.YSK && G.YSK.ELFX; if (Y && Y.T) Y.T.star(e.x + e.face * HH() * 0.6, e.y - HH() * e.size * 0.6, HH() * 0.9, ['#ffd27a', '#fff6d8', '#2e2010'], 260); }
    const k = m.t - m.t0, T = m.i === 0 ? S(0.4) : S(0.25);
    if (k < T) { e.at = Math.min(e.at, 270); return false; }
    if (k === T) { e.at = 290; G.hitstop = Math.max(G.hitstop || 0, 2); }
    if (k === T + 6) { m.i++; jabHit(e, m.i >= m.n); }
    if (k > T + 6 + S(m.i >= m.n ? 0.45 : 0.2)) { if (m.i >= m.n) return true; m.t0 = m.t; e.face = sgn(H.x - e.x); play(e, 'sweep'); }
    return false; }
  /* 衝刺步：0.25 秒蓄步 → 直衝到主角身前（約 3 身高），帶揚塵殘影，接普攻 */
  function rush(e, m) { if (m.t === 1) { play(e, 'walk', true); e.face = sgn(H.x - e.x); m.sx = e.x; m.sy = e.y; const d = Math.hypot(H.x - e.x, H.y - e.y), L = Math.min(HH() * 3.2, Math.max(0, d - HH() * 1.6)); m.tx = e.x + (H.x - e.x) / (d || 1) * L; m.ty = e.y + (H.y - e.y) / (d || 1) * L * 0.8; }
    if (m.t < S(0.25)) return false; const q = Math.min(1, (m.t - S(0.25)) / 10), Y = G.YSK && G.YSK.ELFX;
    const nx = m.sx + (m.tx - m.sx) * q, ny = m.sy + (m.ty - m.sy) * q; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; }
    if (m.t % 3 === 0 && Y && Y.T) Y.T.pt('wind_dust', e.x, e.y, HH() * SC.depth(e.y), 2, { sp: 3 });
    if (q >= 1) { e.mv = { k: 'jab', t: 0 }; } return false; }
  /* 爆發（節奏型）：開始閃紅光 → 橫掃（起手 0.45）→ 橫掃（0.45）→ 停 0.6 秒 → 重砸（0.5，中心震飛）→ 破綻 1.8 秒 */
  function burst(e, m) { if (m.t === 1) { m.i = 0; m.sub = { t: 0, tl: 0.45 }; e.flash = 10; const Y = G.YSK && G.YSK.ELFX; if (Y && Y.T) Y.T.star(e.x, e.y - HH() * e.size * 0.6, HH() * 1.4, ['#ff4a3a', '#ffd0c8', '#2a0806'], 300); G.UI.toast('鬼王　連擊！'); }
    if (m.i === 2) { if (++m.w > S(0.6)) { m.i = 3; m.sub = { t: 0 }; } else { if (e.an !== 'idle') play(e, 'idle', true); return false; } }
    const s2 = m.sub; s2.t++; const done = m.i < 2 ? swing(e, s2, m.i === 1) : slam(e, s2, { tl: 0.5, noRock: 1 });
    if (!done) return false; if (m.i < 2) { m.i++; m.w = 0; m.sub = { t: 0, tl: 0.45 }; return false; } e.open = S(1.8); return true; }

  const MV = {
    jab: { go() {}, step: (e, m) => jab(e, m) }, rush: { go() {}, step: (e, m) => rush(e, m) }, burst: { go() {}, step: (e, m) => burst(e, m) },
    sweep: { go() {}, step: (e, m) => swing(e, m) },
    slam: { go() {}, step: (e, m) => slam(e, m) },
    /* 鐵鍊拉扯：預兆 0.65s（直線）→ 甩鉤 0.28s → 拉中：拉到面前＋傷害；落空：收鏈 0.45s → 收招 0.35s */
    chain: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'chain'); m.L = HH() * 5.5; m.ty = H.y; lane(e.x, e.y, e.x + e.face * m.L, m.ty, HH() * 0.5, S(0.65), '200,200,210'); },
      step(e, m) { const T = S(0.65), c = S(0.28);
        if (m.t < T) { e.at = Math.min(e.at, 260); return false; }
        if (m.t <= T + c) { const k = (m.t - T) / c; m.hx = e.x + e.face * m.L * k; m.hy = e.y + (m.ty - e.y) * k; e.enc.v.hook = { e, x: m.hx, y: m.hy }; if (m.t % 2 === 0 && B.inkFx) { const L = Math.hypot(m.hx - e.x, m.hy - e.y); B.inkFx('BD9', (e.x + m.hx) / 2, (e.y + m.hy) / 2 - HH() * 0.7, Math.max(HH(), L), ['#b8b0a8', '#f4f0ea', '#1a1612'], { rot: Math.atan2(m.hy - e.y, m.hx - e.x), life: 80, sy: 0.5, mode: 'source-over' }); }   /* r3.619.0：鐵鍊甩出 */
          if (!m.caught && Math.abs(H.x - m.hx) < HH() * 0.5 && Math.abs(H.y - m.hy) < 22) { m.caught = 1; m.ct = m.t; if (hit(e, 0.8)) G.UI.toast('被鐵鍊拉過去了！'); } return false; }
        const hold = S(m.caught ? 0.5 : 0.45), k = Math.min(1, (m.t - T - c) / hold);
        m.hx += (e.x + e.face * HH() * 0.6 - m.hx) * 0.2; m.hy += (e.y - m.hy) * 0.2; e.enc.v.hook = k < 1 ? { e, x: m.hx, y: m.hy } : null;
        if (m.caught && k < 1) { const tx = e.x + e.face * HH() * 1.5; if (SC.walkable(H.x + (tx - H.x) * 0.2, H.y + (e.y - H.y) * 0.2)) { H.x += (tx - H.x) * 0.2; H.y += (e.y - H.y) * 0.2; } }
        if (k >= 1 && !m.endT) m.endT = m.t;
        return m.endT && m.t > m.endT + S(0.35); },
      stop(e) { e.enc.v.hook = null; } },
    /* 落石雨（二階）：震地 → 5 處落石（各預兆 1.0s，間隔 0.12s）→ 殘骸成掩體 */
    rocks: { go() {}, step(e, m) { if (m.t === S(0.7) + 6) for (let i = 0; i < 5; i++) { const p = i === 0 ? [H.x, H.y] : SC.snap(H.x + rnd(-3, 3) * HH(), H.y + rnd(-1.2, 1.2) * HH(), 'walk', 120) || [H.x, H.y]; drop(e, p[0], p[1], 1.0 + i * 0.12); }
        return slam(e, m, { noRock: 1 }) && m.t > S(0.7) + S(1.6); } },
    /* 小鬼召喚：預備 0.4s → 怒號 1.0s 叫出黃鬼／綠鬼各 1（場上最多 4） */
    summon: { go(e, m) { play(e, 'roar'); },
      step(e, m) { if (m.t === S(0.4)) { const v = e.enc.v; v.minions = v.minions.filter(k => k.st !== 'dead'); const n = Math.min(2, 4 - v.minions.length);
          for (let i = 0; i < n; i++) { const p = SC.snap(e.x + (i ? 1 : -1) * HH() * 1.8, e.y + (i ? 30 : -30), 'open', 200) || [e.x, e.y]; fx(e, N + '_summon_wisps', p[0], p[1], { s: sc(e) * 1.2 }); const k = G.spawnOni(p[0], p[1], 24, Math.max(1, e.lv - 4), i ? 'midorioni' : 'kioni'); if (k) v.minions.push(k); } }
        return m.t > S(1.4); } },
    /* 金棒三連（二階）：橫掃 → 回掃 → 震地（斷棒：鬼拳 ×2 → 拳震地） */
    triple: { go(e, m) { m.i = 0; m.sub = { t: 0, tl: 0.6 }; },
      step(e, m) { const s = m.sub; s.t++; const done = m.i < 2 ? swing(e, s, m.i === 1) : slam(e, s, { tl: 0.6 });
        if (!done) return false; if (++m.i >= 3) return true; m.sub = { t: 0, tl: 0.45 }; return false; } },
    /* 火盆投擲（三階）：預備 0.25s → 三個火盆（0／0.28／0.56s）飛向主角附近 → 火區 4s → 收招 0.5s */
    pots: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'chain'); },
      step(e, m) { [0, 0.28, 0.56].forEach((o, i) => { if (m.t === S(0.25 + o)) { const tx = H.x + (i - 1) * HH() * 1.4 + rnd(-12, 12), ty = H.y + rnd(-14, 14); circle(tx, ty, HH() * 0.95, S(0.6), '240,120,40'); if (G.SFX) G.SFX.play('b05', { cl: 'elB', x: e.x, y: e.y }); e.enc.v.pots.push({ e, sx: e.x + e.face * 20, sy: e.y, tx, ty, t: 0, life: S(0.6) }); } });
        return m.t > S(0.25 + 0.56) + S(0.5); } },
    /* 必殺・鬼王怒號（三階）：全場警告 1.6s（沒有掩體就先砸一塊）→ 全場震波：殘骸後方安全 → 收招 1.0s */
    ult: { go(e, m) { const v = e.enc.v; play(e, 'roar'); if (!v.debris.length) { const p = SC.snap(H.x + (e.x - H.x) * 0.5, H.y, 'open', 200) || [H.x, H.y]; drop(e, p[0], p[1], 0.8, 'falling_boulder'); }
        v.warn = S(1.6); G.UI.banner('必殺・鬼王怒號', '躲到殘骸後面！'); },
      step(e, m) { const v = e.enc.v; if (m.t < S(1.6)) { e.at = Math.min(e.at, 380); return false; }
        if (m.t === S(1.6)) { e.at = 420; v.warn = 0; fx(e, N + '_roar_wave', e.x, e.y, { s: sc(e) * 4 }); SC.shake = 12; if (covered(e, v)) G.UI.toast('殘骸擋住了怒號'); else hit(e, 2.4); }
        return m.t > S(1.6) + S(1.0); },
      stop(e) { e.enc.v.warn = 0; } },
    /* 無間・百鬼召來（四階）：三波：紫色號令環 0.8s → 叫 1 隻鬼（上限 4，最後一波黑鬼）→ 0.35s → 重擊（預兆 0.9s）→ 間隔 1.4s；直接打斷（短時間累積 0.6% 血）會讓他硬直 1.5s */
    hyakki: { go(e, m) { m.w = 0; m.t0 = 0; e.enc.v.hy = { dmg: 0 }; G.UI.banner('百鬼召來・巢主號令', '號令時打他可以打斷'); },
      step(e, m) { const v = e.enc.v, k = m.t - m.t0;
        if (k === 1) { play(e, 'roar'); circle(e.x, e.y, HH() * 2.2, S(0.8), '170,90,220'); v.hy.dmg = 0; }
        if (k < S(0.8) && v.hy.dmg > e.hpMax * 0.006) { G.UI.toast('號令被打斷了！'); play(e, 'hurt'); e.open = S(1.5); return true; }
        if (k === S(0.8)) { fx(e, N + '_roar_wave', e.x, e.y, { s: sc(e) * 2 }); v.minions = v.minions.filter(x => x.st !== 'dead'); if (v.minions.length < 4) { const p = SC.snap(e.x - e.face * HH() * 1.6, e.y + rnd(-30, 30), 'open', 200) || [e.x, e.y]; fx(e, N + '_summon_wisps', p[0], p[1], { s: sc(e) * 1.2 }); const kk = G.spawnOni(p[0], p[1], 24, Math.max(1, e.lv - 3), m.w === 2 ? 'kurooni' : ['kioni', 'midorioni'][m.w]); if (kk) v.minions.push(kk); } }
        if (k > S(0.8) + S(0.35)) { m.sub = m.sub || { t: 0, tl: 0.9 }; m.sub.t++; if (swing(e, m.sub)) { m.sub = null; if (++m.w >= 3) { e.open = S(1); return true; } m.t0 = m.t + S(1.4) - S(0.8) - S(0.35); } }
        return false; },
      stop(e) { e.enc.v.hy = null; } }
  };

  function director(enc) {
    const e = R(enc), v = enc.v; if (!e || e.st === 'dead') return;
    v.t++; if (e.inv > 0) e.inv--; if (e.open > 0) e.open--; if (v.warn > 0) v.warn--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
    for (const f of v.falls) { f.t++; if (f.t === 0) { imp(e, f.x, f.y, 1.3); SC.shake = 4; if (near(f.x, f.y, HH() * 0.75)) hit(e, 1.1); addDebris(v, f.x, f.y); } }
    v.falls = v.falls.filter(f => f.t < 12);
    for (const p of v.pots) { p.t++; if (p.t === p.life) { imp(e, p.tx, p.ty, 1); v.fires.push({ e, x: p.tx, y: p.ty, t: 0, life: S(4) }); if (B.fxNew) B.fxNew('fx_ember_burst', p.tx, p.ty, HH() * 1.8, 1); if (B.burn) B.burn(p.tx, p.ty, 0.9, S(4));   /* r3.619.0：火盆砸碎爆火＋燃燒地帶 */ if (near(p.tx, p.ty, HH() * 0.95)) hit(e, 0.9); } }
    v.pots = v.pots.filter(p => p.t < p.life + 1);
    for (const f of v.fires) { f.t++; if (f.t % 30 === 0 && near(f.x, f.y, HH() * 0.95)) hit(e, 0.25); } v.fires = v.fires.filter(f => f.t < f.life);
    for (const d of v.debris) d.t++;
    const hp = e.hp / e.hpMax, ph = enc.diff >= 3 && hp < 0.15 ? 4 : hp < 0.33 ? 3 : hp < 0.66 ? 2 : 1;
    if (ph > v.ph && !e.mv) { v.ph = ph; e.inv = S(2); play(e, 'roar'); fx(e, N + '_roar_wave', e.x, e.y, { s: sc(e) * 2 }); SC.shake = 8; G.UI.toast(['', '', '鬼王　暴怒', '鬼王　怒號震天', '百鬼之主　覺醒'][ph]);
      if (ph === 2) for (let i = 0; i < 3; i++) { const p = SC.randSpot('open', null, [[e.x, e.y], [H.x, H.y]], HH() * 2); if (p) drop(e, p[0], p[1], 0.9 + i * 0.2, 'falling_boulder'); }   // 二階：先砸 3 塊安全岩
      if (ph === 3) v.cd.ult = S(2.4); if (ph === 4) v.cd.hy = S(2.4); enc.cd = S(2.4); return; }
    if (e.mv || e.st === 'hurt') return;
    if (e.open > 0) { if (e.an !== 'idle') play(e, 'idle', true); return; }
    if (enc.cd > 0) { enc.cd--; keep(e); return; }
    const nr = near(e.x, e.y, HH() * 2.6); let k; const dI = G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1, dist = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5);
    if (v.ph >= 4 && !(v.cd.hy > 0)) { k = 'hyakki'; v.cd.hy = S(24); }
    else if (!(v.cd.burst > 0) && dist < HH() * 3.5 && enc.t > S(8)) { k = 'burst'; v.cd.burst = S(dI >= 3 ? 14 : 21); }   /* r3.579.0：爆發 */
    else if (dist > HH() * 3.4 && !(v.cd.rush > 0)) { k = 'rush'; v.cd.rush = S(4); }   /* 衝刺步近身 */
    else if (dist < HH() * 1.9 && Math.random() < 0.6) k = 'jab';   /* 近身普攻 */
    else if (v.ph >= 3 && !(v.cd.ult > 0)) { k = 'ult'; v.cd.ult = S(24); }
    else { const L = nr ? ['sweep', 'sweep', 'slam', 'chain'] : ['chain', 'chain', 'slam'];
      if (v.ph >= 2) { L.push(nr ? 'triple' : 'rocks', 'rocks'); if (v.minions.filter(x => x.st !== 'dead').length < 2 && !(v.cd.summon > 0)) L.push('summon'); }
      if (v.ph >= 3) L.push('pots', 'pots');
      k = L[Math.floor(Math.random() * L.length)]; if (k === 'summon') v.cd.summon = S(18); }
    begin(e, k); const br = [1.3, 1.0, 0.9, 0.75, 0.6][Math.max(0, Math.min(4, dI))]; enc.cd = k === 'jab' || k === 'rush' ? S(rnd(0.3, 0.5)) : k === 'burst' ? S(0.3) : S((v.ph === 1 ? rnd(1.0, 1.5) : rnd(0.7, 1.2)) * br);   /* r3.579.0：普攻後短間隔接下一招；其他招後喘息依難度 */
  }
  function keep(e) { const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), want = HH() * 2;   // 鬼王是近戰：慢慢逼近
    if (d > want) { if (e.an !== 'walk') play(e, 'walk', true); walkTo(e, H.x - sgn(H.x - e.x) * want * 0.9, H.y, 1.4); } else if (e.an !== 'idle') play(e, 'idle', true); if (e.an === 'idle') e.face = sgn(H.x - e.x); }

  /* ---------- 繪製 ---------- */
  function drawUnder(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    if (v.warn > 0) { const a = 0.16 + 0.1 * Math.sin(v.t * 0.5); ctx.save(); ctx.fillStyle = `rgba(230,70,50,${a})`; ctx.fillRect(0, SC.y0 - 40, SC.def.w, SC.y1 - SC.y0 + 80); ctx.restore();
      for (const d of v.debris) { const bx = d.x - e.x, by = d.y - e.y, L = Math.hypot(bx, by) || 1; G.WARNFX.mark(ctx, d.x + bx / L * HH() * 0.6, d.y + by / L * HH() * 0.3, HH() * 0.7, HH() * 0.3, '120,230,140', true, '安全', v.t); } }   // 安全區（殘骸後方）
    for (const f of v.fires) { const fr = A.frameAt(Object.assign({}, u.act[N + '_fire'], { loop: true }), f.t * TK), a = Math.min(1, (f.life - f.t) / 20);
      G.WARNFX.soft(ctx, f.x, f.y, HH() * 0.95, HH() * 0.4, '240,110,40', 0.26 * a); A.draw(u, fr, f.x, f.y, sc(e) * 0.7, false, a); }
    for (const d of v.debris) A.draw(u, u.act[N + (d.tall ? '_debris_tall' : '_debris_low')].f[0], d.x, d.y, sc(e) * 0.75, false, Math.min(1, d.t / 8)); }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    for (const f of v.falls) if (f.t < 0) { const fr = u.act[N + '_' + f.kind].f[0], k = Math.max(0, -f.t) / 30, s = sc(e) * 0.8; A.draw(u, fr, f.x, f.y - HH() * 4 * Math.min(1, k) + (f.kind === 'falling_boulder' ? 0 : fr[3] * s), s, false, k > 1.4 ? 0 : 1); }
    for (const p of v.pots) { const q = p.t / p.life, x = p.sx + (p.tx - p.sx) * q, y = p.sy + (p.ty - p.sy) * q - Math.sin(q * Math.PI) * HH() * 1.4; A.draw(u, u.act[N + '_fire_pot'].f[0], x, y - HH() * 0.3, sc(e) * 0.45, false, 1); }
    if (v.hook) { const h = v.hook, e2 = h.e, hx0 = e2.x + e2.face * HH() * 0.3 * e2.size, hy0 = e2.y - HH() * 0.5 * e2.size, seg = u.act[N + '_chain_segment'].f[0], L = Math.hypot(h.x - hx0, h.y - HH() * 0.5 - hy0);
      ctx.save(); ctx.translate(hx0, hy0); ctx.rotate(Math.atan2(h.y - HH() * 0.5 - hy0, h.x - hx0)); const sh = seg[3] * sc(e) * 0.4; ctx.drawImage(u.imgs[seg[7]], seg[0], seg[1], seg[2], seg[3], 0, -sh / 2, L, sh); ctx.restore();
      A.draw(u, u.act[N + '_hook'].f[0], h.x, h.y - HH() * 0.3, sc(e) * 0.45, e2.face < 0, 1); }
    if (e.open > 0 && e.st !== 'dead') G.txt('破綻！', e.x, e.y - HH() * e.size * 1.15, 12, '#ffd76a', 'center'); }

  B.reg('oni', { fxK: { sweep_wake: 1.6, ground_impact: 1.3 },   /* r3.582.0：原招特效逐一比對判定範圍後放大 */
    name: '鬼王', pid: 'oniou', sub: '鬼巢之主', unit: 'b_oni', foes: ['kioni', 'midorioni', 'kurooni'], hpK: 12, atkK: 1.6, nat: 1, dir: 'right3q', brk: 'club_broken', map: ['W_R05_07'],
    actors: [{ id: N, name: '鬼王', pid: 'oniou', size: 2.2, moves: [] }], mv: MV, director, drawUnder, drawOver,
    init(enc) { const e = R(enc); e.clubHp = e.hpMax * 0.12; enc.v = { ph: 1, cd: {}, falls: [], debris: [], pots: [], fires: [], minions: [], hook: null, warn: 0, hy: null, t: 0 }; enc.cd = S(1.2); },
    finish(enc) { const v = enc.v; for (const k of v.minions) if (k.st !== 'dead') { k.st = 'dead'; k.t = 0; } v.falls = []; v.pots = []; v.fires = []; v.hook = null; v.warn = 0; },
    onDamage(e, d) { const v = e.enc.v; if (v.hy) v.hy.dmg += d;
      if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; }
      if (!e.broken) { e.clubHp -= d * 0.35; if (e.clubHp <= 0) { e.broken = 1; fx(e, N + '_club_break', e.x + e.face * HH() * 0.5, e.y - HH() * 1.1, { s: sc(e) * 1.4 }); v.debris.push({ x: e.x + e.face * HH() * 0.9, y: e.y + 6, tall: false, t: 0, club: 1 }); SC.shake = 8; G.UI.toast('金棒斷了！'); } }
      return false; } });
}));

/* ■ 32_boss_orochi
 * 說明    : 第六章頭目「八岐大蛇」（第六章頭目地圖 W_R06_07），P3 原圖。
 *           ‧ 本體盤在場中央不移動、不受傷；八個蛇頭各自是目標（每頭血量＝總血量 1/8），砍斷全部或總血量歸零即擊敗。
 *           ‧ 一階只醒 4 頭（0／2／4／6），二階 8 頭全醒（醒來長嘯 1.6s）。
 *           ‧ 招式：咬擊（所有頭）／火息（火頭，扇形）／水砲（水頭，直線，每 0.2s）／毒息（毒頭，扇形＋殘霧 2s）／
 *                   八頭亂舞（二階，逐頭 0.32s）／必殺・八岐連咬（三階，逐頭 0.48s，白色不可格擋）／
 *                   盤身絞殺（地獄以上、二階）／無間・天叢雲劍氣（四階）。
 *           ‧ 酒甕 8 個：站在滿甕旁 2 秒打開 → 最近的醒頭過來喝 → 醉倒 6 秒（不攻擊、受傷 ×1.5）；空甕 40 秒後補滿。
 *           ‧ 斷頭再生：困難以上、二階起，斷頭 30 秒後以 40% 血量再生，每頭一次。
 *           ‧ 頸部：由本體根部到蛇頭以曲線＋原圖鱗片材質繪製；蛇頭依表情格（待機／蓄力／張口／吐息／受傷／醉／倒）切換。
 * 依賴    : 26_boss（G.BOSS.reg／api 與掛勾 drawSelf／idle／preDamage／onDamage）、03_actors（hurtHero）。
 */
G.MOD(320, '32_boss_orochi', (function () {
  'use strict';
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { fx, lane, circle, inLane, hit, S, rnd, sgn, TK, HH } = B.api;
  const N = 'orochi', U = () => A.get('b_orochi'), R = G.FN.unit0;
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const K = () => HH() / 80;                                   // 原始座標 → 遊戲（原作主角約 80）
  const EL = ['fire', 'water', 'poison', 'water', 'gold', 'poison', 'water', 'fire'];
  const ROOT = [[-145, -70], [-105, -130], [-65, -25], [-25, -150], [25, -150], [65, -25], [105, -130], [145, -70]];
  const HX = [-290, -210, -125, -80, 80, 125, 210, 290], HY = [42, -30, 76, -40, -40, 76, -30, 42], HZ = [240, 310, 220, 350, 340, 230, 300, 250];
  const EX = { idle0: 0, idle1: 1, windup: 2, open: 3, breath: 4, hurt: 5, drunk: 6, down: 7 };
  const NAME = { fire: '火', water: '水', poison: '毒', gold: '金' };
  const ready = h => h.st !== 'dead' && h.s === 'idle' && h.awake;

  /* ---------- 蛇頭狀態 ---------- */
  function home(h) { const b = h.body; return [b.x + HX[h.i] * K(), b.y + HY[h.i] * K() * 0.6]; }
  /* r3.510.1：蛇頭血池跟著本體實際最大血量（難度／巔峰等在開戰後才放大本體，原本 8 個頭砍完只掉不到 5%，困難以上只能等再生→像打不死） */
  function sync2(h) { const b = h.body, m2 = b && b.hpMax / 8; if (!m2 || h.hpMax2 === m2) return; h.hp2 = h.hpMax2 ? h.hp2 * m2 / h.hpMax2 : m2; h.hpMax2 = m2; }
  function setAct(h, s, o) { h.s = s; h.ht = 0; Object.assign(h, o || {}); }
  function stepHead(h) {
    const v = h.enc.v, [hx, hy] = home(h); h.ht++; sync2(h);
    const lift0 = HZ[h.i] * K() * 0.55, sway = Math.sin((v.t + h.i * 37) * 0.03) * 10;
    if (h.s === 'sleep') { h.tx = hx; h.ty = hy; h.tl = HH() * 0.9; h.ex = 'down'; }
    else if (h.s === 'cut') { h.tx = hx; h.ty = hy + 10; h.tl = HH() * 0.25; h.ex = 'down';
      if (h.regenOk && h.ht === S(30)) { h.hp2 = h.hpMax2 * 0.4; h.regenOk = 0; setAct(h, 'idle'); fx(h.body, N + '_regen_mist', hx, hy, { s: HH() * 2 / 250, nat: -1 }); G.UI.toast(NAME[h.el] + '頭再生了！'); } }
    else if (h.s === 'wake') { h.tx = hx; h.ty = hy; h.tl = lift0 * Math.min(1, h.ht / 60); h.ex = h.ht % 20 < 10 ? 'open' : 'windup'; if (h.ht > S(1.6)) setAct(h, 'idle'); }
    else if (h.s === 'drunk') { h.tx = hx; h.ty = hy + 6; h.tl = HH() * 0.7; h.ex = 'drunk'; if (h.ht > S(6)) setAct(h, 'idle'); }
    else if (h.s === 'drink') { const j = h.jar; h.tx = j.x - 20; h.ty = j.y; h.tl = HH() * 0.8; h.ex = 'open'; if (h.ht > S(1)) { setAct(h, 'drunk'); G.UI.toast(NAME[h.el] + '頭喝醉了！'); } }
    else if (h.s === 'idle') { h.tx = hx + sway; h.ty = hy; h.tl = lift0 + sway * 0.6; h.ex = (h.ht >> 5) % 3 === 2 ? 'idle1' : 'idle0'; }
    else if (h.s === 'bite') {   // 預兆 tl → 撲咬 10 格 → 收回 0.5s
      const T = h.tel;
      if (h.ht < T) { h.tx = hx + (h.gx - hx) * 0.2; h.ty = hy; h.tl = lift0 * 1.15; h.ex = 'windup'; }
      else if (h.ht < T + 10) { const q = (h.ht - T) / 10; h.tx = hx + (h.gx - hx) * q; h.ty = hy + (h.gy - hy) * q; h.tl = lift0 + (HH() * 0.55 - lift0) * q; h.ex = 'open';
        if (h.ht === T + 9) { fx(h.body, N + '_bite_impact', h.gx, h.gy, { s: HH() * 1.4 / 250, nat: -1 }); bitFx(h); if (near(h.gx, h.gy, HH() * 0.7)) hit(h.body, h.m || 1.2); } }
      else { h.ex = 'idle0'; h.tx += (hx - h.tx) * 0.12; h.ty += (hy - h.ty) * 0.12; h.tl += (lift0 - h.tl) * 0.12; if (h.ht > T + 10 + S(0.5)) setAct(h, 'idle'); } }
    else if (h.s === 'breath') {   // 火／毒／水：預兆 0.8s → 吐息 → 收招
      const T = S(0.8 / TKF(h)), act = h.el === 'water' ? S(0.7) : S(0.6);
      h.tx = hx; h.ty = hy; h.tl = lift0 * 0.8; h.ex = h.ht < T ? 'windup' : h.ht < T + act ? 'breath' : 'idle0';
      if (h.ht === T) { const o = { e: h.body, h, t: 0, life: act, el: h.el }; v.breaths.push(o);
        if (h.el !== 'water' && fanHit(h.x, h.y, h.ang, h.R, h.half)) hit(h.body, h.el === 'fire' ? 1.3 : 0.9);
        if (h.el === 'poison') v.res.push({ x: h.px, y: h.py, t: 0, life: S(2) });
        if (B.inkFx) { const k = HH(), c = Math.cos(h.ang), sn = Math.sin(h.ang) / 1.6;   /* r3.624.0：吐息落地層（火焰竄起／水花／毒霧），沿判定方向 */
          if (h.el === 'fire') for (let i = 0; i < 3; i++) { const r = h.R * (0.45 + i * 0.22); B.inkFx('FI4', h.x + c * r, h.y + sn * r - k * 0.3, k * (1.0 + i * 0.15), ['#ff6a1a', '#fff0b0', '#3a1008'], { life: 520 + i * 80, grow: 0.2 }); }
          else if (h.el === 'water') { const r = h.R * 0.9; B.inkFx('P3_4', h.x + c * r, h.y + sn * r - k * 0.3, k * 1.4, ['#3f9be0', '#e2f5ff', '#1b384a'], { life: 520, grow: 0.25 }); B.impactFx(h.x + c * r, h.y + sn * r, 0.7, ['#3f9be0', '#e2f5ff', '#1b384a']); }
          else if (h.el === 'poison') B.smokeFx(h.px, h.py, k * 1.1, ['#9a5ac8', '#f0d8ff', '#1e0c2a']); } }
      if (h.el === 'water' && h.ht >= T && h.ht < T + act && (h.ht - T) % 12 === 0 && inLane(h.x, h.y, h.x + Math.cos(h.ang) * h.R, h.y + Math.sin(h.ang) * h.R / 1.6, HH() * 0.45)) hit(h.body, 0.45);
      if (h.ht > T + act + S(0.5)) setAct(h, 'idle'); }
    h.x += (h.tx - h.x) * 0.25; h.y += (h.ty - h.y) * 0.25; h.lift = h.tl;
    if (h.st === 'hurt') h.ex = 'hurt';
  }
  function fanHit(x, y, ang, r, half) { const dx = H.x - x, dy = (H.y - y) * 1.6, d = Math.hypot(dx, dy); if (d > r) return false; let a = Math.atan2(dy, dx) - ang; a = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(a) < half; }
  const TKF = h => ((h.enc && h.enc.tk0) || 1) / (G.BT ? G.BT.dk() : 1);   // r3.94.0：舊手感基準 tk0 × 難度預兆係數（123_btempo）
  /* r3.584.0：撲咬落點加新版塵爆（依頭屬性上色）；金頭加地裂 */
  const ELP = { fire: ['#ff5a18', '#fff0c8', '#3a2418'], water: ['#3f9be0', '#d8f2ff', '#1b384a'], poison: ['#62d23c', '#ecffcc', '#22361a'], gold: ['#e8c050', '#fff4c8', '#3a2a08'] };
  function bitFx(h) { if (!B.stp) return; B.stp('IM7', h.gx, h.gy, HH() * 1.7, ELP[h.el] || B.QP.quake, { g: 1, lift: 0.3, life: 380, a: 0.85 }); if (h.el === 'gold' || h.m >= 1.4) B.crack(h.gx, h.gy, 1.3); }
  function bite(h, x, y, tel, m, col, nw) { tel /= TKF(h); setAct(h, 'bite', { gx: x, gy: y, tel: S(tel), m }); if (!nw) circle(x, y, HH() * 0.7, S(tel), col || (h.el === 'gold' ? '240,200,80' : '230,60,40')); }
  function breath(h) { const v = h.enc.v; h.ang = Math.atan2((H.y - h.y) * 1.6, H.x - h.x); h.px = H.x; h.py = H.y;
    const R0 = (h.el === 'water' ? 520 : h.el === 'fire' ? 320 : 280) * K() * (h.el === 'water' ? 1 : 0.9); h.bx = h.x + Math.cos(h.ang) * R0; h.by = h.y + Math.sin(h.ang) * R0 / 1.6;   // r3.33.1：吐息落點（地面）
    if (h.el === 'water') { h.R = 520 * K(); h.half = 0; lane(h.x, h.y, h.x + Math.cos(h.ang) * h.R, h.y + Math.sin(h.ang) * h.R / 1.6, HH() * 0.55, S(0.8 / TKF(h)), '90,160,230'); }
    else { h.R = (h.el === 'fire' ? 320 : 280) * K(); h.half = h.el === 'fire' ? 0.42 : 0.48; v.fans.push({ x: h.x, y: h.y, ang: h.ang, r: h.R, half: h.half, t: 0, life: S(0.8 / TKF(h)), col: h.el === 'fire' ? '240,120,40' : '170,90,200' }); }
    setAct(h, 'breath'); }

  /* ---------- 指揮 ---------- */
  function director(enc) {
    const b = R(enc), v = enc.v; if (!b || b.st === 'dead') return;
    /* r3.265.0：本體已判定倒下（fin）卻沒死＝當下那一擊被擋掉（無敵幀、援軍狀態等）→ 每 20 格補一次，最後直接倒下，不會卡在 1 血 */
    if (b.fin) { b.finT = (b.finT || 0) + 1; if (b.finT % 20 === 1) { b.inv = 0; b.hp = Math.min(b.hp, 1); G.damageOni(b, 99, true); } if (b.st !== 'dead' && b.finT > 90) { b.hp = 0; b.st = 'dead'; b.t = 0; b.mv = null; } if (b.st === 'dead') return; }
    /* r3.785.0：保險＋異常紀錄。蛇頭被別的系統當成小怪處理（判死、移出 G.E、推遠）、或沒有任何頭打得到 → 先記下當時狀態（給回報用），再修回來，不會卡關 */
    { const why = []; for (const h of v.heads) { if (h.st === 'dead' || !(h.hp > 0)) why.push(h.i + ':dead'); if (!G.E.includes(h)) why.push(h.i + ':gone'); if (!isFinite(h.hp2)) why.push(h.i + ':nan');
        const [hx, hy] = home(h); if (Math.hypot(h.x - hx, h.y - hy) > HH() * 8) why.push(h.i + ':far'); }
      const can = v.heads.some(h => !/^(sleep|cut|wake)$/.test(h.s) && h.st !== 'dead' && G.E.includes(h));
      v.noHit = can ? 0 : (v.noHit || 0) + 1; if (v.noHit === S(3)) why.push('noTarget');
      if (why.length) { oroLog(enc, why);
        for (const h of v.heads) { if (h.st === 'dead' || !(h.hp > 0)) { h.st = 'walk'; h.hp = h.hpMax = 1e9; h.t = 0; h.mv = null; } if (!G.E.includes(h)) G.E.push(h); if (!isFinite(h.hp2)) { h.hp2 = h.hpMax2 * 0.4; }
          const [hx, hy] = home(h); if (Math.hypot(h.x - hx, h.y - hy) > HH() * 8) { h.x = hx; h.y = hy; } }
        if (why.includes('noTarget')) { const h = v.heads.find(x => x.s === 'sleep') || v.heads.find(x => x.s === 'cut'); if (h) { if (h.s === 'cut') h.hp2 = h.hpMax2 * 0.4; h.awake = 1; setAct(h, 'wake'); } v.noHit = 0; } } }
    v.t++; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--; if (v.brT > 0 && --v.brT === 0 && B.kit) { B.kit.breach(b, 1.8); }   /* r3.584.0：三頭連咬後本體破綻 */
    for (const h of v.heads) stepHead(h);
    /* r3.625.0：保險：醒著的頭全斷（且不會再生）但還有頭在睡 → 叫醒，避免卡關 */
    if (v.heads.some(h => h.s === 'sleep') && v.heads.every(h => h.s === 'sleep' || (h.s === 'cut' && !h.regenOk))) for (const h of v.heads) if (h.s === 'sleep') { h.awake = 1; setAct(h, 'wake'); }
    for (const f of v.fans) f.t++; v.fans = v.fans.filter(f => f.t < f.life);
    for (const o of v.breaths) o.t++; v.breaths = v.breaths.filter(o => o.t < o.life);
    for (const r of v.res) { r.t++; if (r.t % 30 === 0 && near(r.x, r.y, 64 * K())) hit(b, 0.25); } v.res = v.res.filter(r => r.t < r.life);
    for (const q of v.queue) { q.t--; if (q.t === 0 && ready(q.h)) bite(q.h, H.x, H.y, q.tel, q.m, q.col); } v.queue = v.queue.filter(q => q.t > 0);
    // 酒甕
    for (const j of v.jars) { if (!j.full) { if (++j.rt >= S(40)) { j.full = 1; j.rt = 0; } continue; }
      if (near(j.x, j.y, HH() * 0.8)) { if (++j.st2 >= S(2)) { j.full = 0; j.st2 = 0; j.rt = 0; const hs = v.heads.filter(h => ready(h) && Math.hypot(h.x - j.x, h.y - j.y) < HH() * 6).sort((p, q) => Math.hypot(p.x - j.x, p.y - j.y) - Math.hypot(q.x - j.x, q.y - j.y));
          if (hs[0]) { setAct(hs[0], 'drink', { jar: j }); G.UI.toast('打開了酒甕——蛇頭被酒香引過來了'); } } } else j.st2 = Math.max(0, j.st2 - 2); }
    // 階段（依總血量）
    const hp = b.hp / b.hpMax, ph = enc.diff >= 3 && hp < 0.15 ? 4 : hp < 0.33 ? 3 : hp < 0.66 ? 2 : 1;
    if (ph > v.ph) { v.ph = ph; b.an = 'roar'; b.at = 0; b.aloop = false; SC.shake = 8;
      if (ph >= 2) for (const h of v.heads) if (!h.awake) { h.awake = 1; setAct(h, 'wake'); }
      G.UI.toast(['', '', '八頭全醒了！', '八岐大蛇　狂暴', '天叢雲　出鞘'][ph]); if (ph === 3) v.cd.ult = S(2); if (ph === 4) v.cd.sword = S(2); enc.cd = S(2); return; }
    if (b.an === 'roar' && b.at > 480) { b.an = 'idle'; b.aloop = true; }
    if (b.mv) return;
    if (enc.cd > 0) { enc.cd--; return; }
    const busy = v.heads.filter(h => h.s === 'bite' || h.s === 'breath').length, R0 = v.heads.filter(ready);
    if (!R0.length || busy >= (v.ph >= 2 ? 2 : 1)) return;
    if (v.ph >= 4 && !(v.cd.sword > 0)) { v.cd.sword = S(16); B.api.begin(b, 'sword'); enc.cd = S(2.4); return; }
    if (v.ph >= 3 && !(v.cd.ult > 0) && !busy) { v.cd.ult = S(20); R0.sort((p, q) => Math.hypot(p.x - H.x, p.y - H.y) - Math.hypot(q.x - H.x, q.y - H.y)).forEach((h, i) => v.queue.push({ h, t: 1 + S(0.48 * i), tel: 0.6, m: 1.5, col: '245,245,245' }));
      G.UI.banner('必殺・八岐連咬', '白色預兆不能格擋'); enc.cd = S(0.48 * R0.length + 1.2); return; }
    if (v.ph >= 2 && enc.diff >= 2 && !(v.cd.coil > 0) && near(b.x, b.y, HH() * 2.8)) { v.cd.coil = S(12); B.api.begin(b, 'coil'); enc.cd = S(1.6); return; }
    if (v.ph >= 2 && !(v.cd.sweep > 0) && R0.length >= 4 && !busy) { v.cd.sweep = S(14); R0.sort((p, q) => p.x - q.x).forEach((h, i) => v.queue.push({ h, t: 1 + S(0.32 * i), tel: 0.7, m: 1.1 })); G.UI.toast('八頭亂舞！'); enc.cd = S(0.32 * R0.length + 1.0); return; }
    /* r3.584.0：爆發「三頭連咬」（最近 3 頭、間隔 0.25 秒）→ 結束本體破綻；普攻「蛇頭快咬」（貼近某頭時，無地面警示） */
    if (!busy && R0.length >= 3 && !(v.cd.tri > 0) && v.t > S(8) && Math.hypot(H.x - b.x, (H.y - b.y) * 1.6) < HH() * 6) { v.cd.tri = S(enc.diff >= 3 ? 15 : 22);
      const L = R0.slice().sort((p, q) => Math.hypot(p.x - H.x, p.y - H.y) - Math.hypot(q.x - H.x, q.y - H.y)).slice(0, 3); L.forEach((h, i) => v.queue.push({ h, t: 1 + S(0.25 * i), tel: 0.5, m: 0.9 }));
      b.flash = 10; G.UI.toast('八岐大蛇　三頭連咬！'); enc.cd = S(0.25 * 3 + 1.0); v.brT = S(0.25 * 3 + 1.0); return; }
    { const hn = !busy && R0.find(h => Math.hypot(H.x - h.x, (H.y - h.y) * 1.6) < HH() * 1.9); if (hn && Math.random() < 0.55) { bite(hn, H.x, H.y, 0.38, 0.8, null, true); enc.cd = S(rnd(0.45, 0.75)); return; } }
    const h = R0[Math.floor(Math.random() * R0.length)], d = Math.hypot(H.x - h.x, (H.y - h.y) * 1.6);
    if (h.el !== 'gold' && (d > HH() * 2 || Math.random() < 0.45)) breath(h); else bite(h, H.x, H.y, 0.7, 1.2);
    enc.cd = S(v.ph === 1 ? rnd(0.9, 1.4) : rnd(0.5, 0.9));
  }
  /* 本體招式（框架 begin） */
  const MV = {
    /* 盤身絞殺：長嘯 → 本體周圍環形預兆 0.9s → 盤絞（判定一次＋擊退）→ 收招 0.6s */
    coil: { go(e, m) { e.an = 'roar'; e.at = 0; e.aloop = false; circle(e.x, e.y, HH() * 2.8, S(0.9), '120,200,140'); },
      step(e, m) { if (m.t === S(0.9)) { fx(e, N + '_coil_ring', e.x, e.y, { s: HH() * 6 / 255, nat: -1 }); if (B.crack) B.crack(e.x, e.y, 3.2); SC.shake = 6; if (near(e.x, e.y, HH() * 2.8)) { if (hit(e, 1.4)) { const dx = H.x - e.x; for (let i = 0; i < 6; i++) { const nx = H.x + sgn(dx) * HH() * 0.2; if (SC.walkable(nx, H.y)) H.x = nx; } } } }
        return m.t > S(0.9) + S(0.6); } },
    /* 無間・天叢雲劍氣：三道劍氣直線（扇開 ±0.35）預兆 0.9s → 劍氣（判定一次）→ 收招 0.8s */
    sword: { go(e, m) { e.an = 'roar'; e.at = 0; e.aloop = false; const a0 = Math.atan2(H.y - e.y, H.x - e.x); m.L = [-0.35, 0, 0.35].map(o => { const a = a0 + o, L = HH() * 9; return [e.x, e.y - 10, e.x + Math.cos(a) * L, e.y - 10 + Math.sin(a) * L * 0.6]; });
        for (const l of m.L) lane(l[0], l[1], l[2], l[3], HH() * 0.5, S(0.9), '240,230,160'); },
      step(e, m) { if (m.t === S(0.9)) { e.enc.v.qi = { L: m.L, t: 0 }; if (m.L.some(l => inLane(l[0], l[1], l[2], l[3], HH() * 0.5))) hit(e, 1.8); }
        if (m.t === S(0.9) + 30) e.enc.v.qi = null; return m.t > S(0.9) + S(0.8); } }
  };

  /* ---------- 繪製 ---------- */
  /* r3.33.1：脖子＝三次曲線（身體根部往上外伸 → 從頭的頸根後方順接），脖子圖沿曲線切片連續貼一次（不再每段重複整張圖），寬度由根部往頭漸細，先描深色外框 */
  function neck(h, a) { const u = U(), b = h.body, r = ROOT[h.i], k = K(), x0 = b.x + r[0] * k * 0.8, y0 = b.y + r[1] * k * 0.55, x3 = h.x, y3 = h.y - h.lift, d = h.dir || 1, pt = h.pt || 0,
      cut = h.s === 'cut', W0 = HH() * (cut ? 0.4 : 0.52), W1 = HH() * (cut ? 0.3 : 0.38),
      x1 = x0 + sgn(r[0]) * HH() * 0.3, y1 = y0 - HH() * 0.9, bx = -d * HH() * 0.7, by = HH() * 0.25, x2 = x3 + bx * Math.cos(pt) - by * Math.sin(pt) * d, y2 = y3 + by * Math.cos(pt) + bx * Math.sin(pt) * d,
      tex = u.act[N + '_neck_' + (h.el === 'gold' ? 'scale' : h.el)].f[0], img = u.imgs[tex[7]], NS = 16, u0 = 0.1, u1 = 0.9;
    const P = []; for (let i = 0; i <= NS; i++) { const t = i / NS, m = 1 - t; P.push([m * m * m * x0 + 3 * m * m * t * x1 + 3 * m * t * t * x2 + t * t * t * x3, m * m * m * y0 + 3 * m * m * t * y1 + 3 * m * t * t * y2 + t * t * t * y3]); }
    ctx.save(); ctx.globalAlpha = a; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(22,16,12,.22)';
    ctx.lineJoin = 'round'; ctx.lineWidth = (W0 + W1) / 2 + 2; ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i <= NS; i++) ctx.lineTo(P[i][0], P[i][1]); ctx.stroke();   /* r3.785.0：外框改一筆畫完（原本每段各畫一次、圓頭互相疊 → 半透明疊出一顆顆黑圓） */
    const sw = tex[2] * (u1 - u0) / NS;
    for (let i = 1; i <= NS; i++) { const [px, py] = P[i - 1], [qx, qy] = P[i], L = Math.hypot(qx - px, qy - py), w = W0 + (W1 - W0) * (i - 0.5) / NS;
      ctx.save(); ctx.translate(px, py); ctx.rotate(Math.atan2(qy - py, qx - px)); ctx.drawImage(img, tex[0] + tex[2] * u0 + sw * (i - 1), tex[1] + 1, sw, tex[3] - 2, -1, -w / 2, L + 2, w); ctx.restore(); }
    ctx.restore(); }
  function drawSelf(e) { const u = U(); if (!u) return true;
    if (!e.head) { const fr = A.frameAt(u.act[N + (e.st === 'dead' ? '_down_right3q' : e.an === 'roar' ? '_roar_right3q' : '_idle_right3q')], e.st === 'dead' ? Math.min(899, e.t * TK) : e.an === 'roar' ? e.at : G.t * TK, 0), s = HH() * 4.4 / 255;
      ctx.fillStyle = 'rgba(20,20,10,.35)'; ctx.beginPath(); ctx.ellipse(e.x, e.y, HH() * 2.3, HH() * 0.5, 0, 0, 6.283); ctx.fill();
      for (const h of e.enc.v.heads) if (HY[h.i] < 0) drawHead(h, u);   // 後排頭在本體之後
      A.draw(u, fr, e.x, e.y, s, false, e.alpha); return true; }
    if (HY[e.i] >= 0) drawHead(e, u); return true; }
  function drawHead(h, u) { const a = h.st === 'dead' ? 0 : h.s === 'cut' ? 0.85 : 1; if (!a) return;
    ctx.fillStyle = 'rgba(20,20,10,.28)'; ctx.beginPath(); ctx.ellipse(h.x, h.y, HH() * 0.45, HH() * 0.14, 0, 0, 6.283); ctx.fill();
    const r = u.act[N + '_head_' + h.el + '_right3q'], fr = r.f[EX[h.ex] || 0], s = HH() * 2.0 / 245, fl = H.x < h.x, d = h.dir = fl ? -1 : 1;
    /* 低頭：吐息／撲咬預兆時朝目標點俯角（最多 0.5 rad） */
    const aim = h.s === 'breath' && h.bx !== undefined ? [h.bx, h.by] : h.s === 'bite' && h.ht < (h.tel || 0) ? [h.gx, h.gy] : null;
    const want = aim ? Math.max(-0.15, Math.min(0.35, Math.atan2(aim[1] - (h.y - h.lift), Math.abs(aim[0] - h.x) + 1))) : 0; h.pt = (h.pt || 0) + (want - (h.pt || 0)) * 0.15;
    neck(h, a); const hx = h.x, hy = h.y - h.lift, mx = (fr[2] * 0.95 - fr[4]) * s, my = (fr[3] * 0.69 - fr[5]) * s, c = Math.cos(h.pt), sn = Math.sin(h.pt);
    h.mx = hx + d * (mx * c - my * sn); h.my = hy + mx * sn + my * c;   // 嘴的位置（給吐息用）
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(h.pt * d); A.draw(u, fr, 0, 0, s, fl, a); ctx.restore();
    if (h.flash > 0) { ctx.save(); ctx.globalAlpha = h.flash / 12; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(h.x, h.y - h.lift - HH() * 0.3, HH() * 0.4, 0, 6.283); ctx.fill(); ctx.restore(); }
    if (h.s !== 'cut' && h.s !== 'sleep') { const w = 36, y = h.y - h.lift - HH() * 0.95; ctx.fillStyle = 'rgba(10,6,6,.75)'; ctx.fillRect(h.x - w / 2 - 1, y - 1, w + 2, 5); ctx.fillStyle = h.s === 'drunk' ? '#e0a640' : G.C.red; ctx.fillRect(h.x - w / 2, y, w * Math.max(0, h.hp2) / h.hpMax2, 3); }
    if (h.s === 'drunk' && G.t % 30 < 18) G.txt('醉', h.x + 16, h.y - h.lift - HH() * 1.1, 11, '#f3c060', 'center'); }
  function drawUnder(enc) { const v = enc.v, u = U(); if (!u) return;
    const u2 = A.get('x2_boss'), cone = u2 && u2.fx && u2.fx.fx_warn_cone && B.tinted;   // r3.38.0：扇形預警用第二代素材（頂點＝蛇頭，張角依判定）
    for (const f of v.fans) { const q = f.t / f.life; ctx.save(); ctx.translate(f.x, f.y); ctx.scale(1, 1 / 1.6); ctx.fillStyle = `rgba(${f.col},${(cone ? 0.1 : 0.2) + 0.25 * q})`; ctx.strokeStyle = `rgba(${f.col},.8)`; ctx.lineWidth = 2;
      if (cone) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, f.r * q, f.ang - f.half, f.ang + f.half); ctx.closePath(); ctx.fill(); } else G.WARNFX.fan(ctx, f, f.r, f.ang - f.half, f.ang + f.half, f.col);
      if (cone) { const [c, fr] = B.tinted(u2, 'fx_warn_cone', 0, f.col), sy = f.r / fr[3], sx = sy * Math.tan(f.half) / Math.tan(0.79);
        ctx.rotate(f.ang + Math.PI / 2); ctx.scale(sx, sy); ctx.globalAlpha = 0.75 + 0.25 * Math.sin(f.t * 0.35); ctx.drawImage(c, -fr[2] / 2, -fr[3]); }
      ctx.restore(); }
    for (const r of v.res) { const fr = A.frameAt(Object.assign({}, u.act[N + '_poison_residue'], { loop: true }), r.t * TK); A.draw(u, fr, r.x, r.y, 64 * K() * 2.2 / 181, false, Math.min(1, (r.life - r.t) / 15) * 0.9); }
    for (const j of v.jars) { const fr = u.act[N + (j.full ? '_jar_full' : '_jar_empty')].f[0]; A.draw(u, fr, j.x, j.y, HH() * 0.7 / 256, false, 1);
      if (j.full && j.st2 > 0) { ctx.save(); ctx.strokeStyle = '#f3d98a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(j.x, j.y - HH() * 0.95, 9, -1.57, -1.57 + 6.283 * j.st2 / S(2)); ctx.stroke(); ctx.restore(); } } }
  /* r3.38.0：向下吐息（x2_boss）。錨點＝嘴；圖往下延伸，旋轉對準地面落點；前 30% 播起手格，之後在 3～5 格循環 */
  function down(o, mx, my, gx, gy, q, al) { if (o.el === 'poison') return false; const u = A.get('x2_boss'), n = 'boss_orochi_breath_down_' + (o.el === 'fire' ? 'fire' : 'ice'), R = u && u.fx && u.fx[n]; if (!R) return false;
    const fi = q < 0.3 ? Math.floor(q / 0.3 * 3) : 3 + Math.floor(o.t / 4) % 3, fr = R.f[Math.min(R.f.length - 1, fi)], L = Math.hypot(gx - mx, gy - my), sc = L / 830;
    ctx.save(); ctx.globalAlpha = al; ctx.globalCompositeOperation = 'lighter'; ctx.translate(mx, my); ctx.rotate(Math.atan2(gy - my, gx - mx) - Math.PI / 2); ctx.scale(sc * 1.5, sc);
    ctx.drawImage(u.imgs[fr[7] || 0], fr[0], fr[1], fr[2], fr[3], -fr[4], -fr[5], fr[2], fr[3]); ctx.restore();
    if (o.el === 'water' && o.t === 1 && G.VX && G.VX.s2) G.VX.s2('boss_orochi_breath_down_ice_frost', { x: gx, y: gy, k: 0.7, sy: 0.6, life: 6, hold: Math.round(o.life * 1.6), l: 'g', a: 0.9, fi: 0 });
    return true; }
  function drawOver(enc) { const v = enc.v, u = U(); if (!u) return;
    /* r3.33.1：吐息＝①嘴到地面的短噴流 ②貼地沿預兆方向鋪開（地面透視 1/1.6，與判定範圍一致）；粗細固定；前 30% 往前延伸、最後 25% 淡出 */
    for (const o of v.breaths) { const h = o.h, r = u.act[N + '_' + (o.el === 'water' ? 'water_beam' : o.el === 'fire' ? 'fire_breath' : 'poison_breath')], fr = A.frameAt(r, Math.min(539, o.t / o.life * 540)), img = u.imgs[fr[7]];
      const q = o.t / o.life, grow = Math.min(1, q / 0.3), al = 0.95 * (q > 0.75 ? (1 - q) / 0.25 : 1), T = HH() * (o.el === 'water' ? 0.8 : o.el === 'fire' ? 1.1 : 1.2), R = h.R || 300;
      const seg = (x, y, ang, L, th, sy, a) => { ctx.save(); ctx.translate(x, y); ctx.scale(1, sy); ctx.rotate(ang); if (Math.cos(ang) < 0) ctx.scale(1, -1); ctx.globalAlpha = a;
        ctx.beginPath(); ctx.rect(-4, -th, L * grow + 8, th * 2); ctx.clip(); ctx.scale(-1, 1); ctx.drawImage(img, fr[0], fr[1], fr[2], fr[3], -L * 1.05, -th / 2, L * 1.1, th); ctx.restore(); };
      const gx = h.x + Math.cos(h.ang) * R * 0.18, gy = h.y + Math.sin(h.ang) * R * 0.18 / 1.6, mx = h.mx !== undefined ? h.mx : h.x, my = h.my !== undefined ? h.my : h.y - h.lift;
      if (!down(o, mx, my, gx, gy, q, al)) seg(mx, my, Math.atan2(gy - my, gx - mx), Math.hypot(gx - mx, gy - my), T * 0.55, 1, al);   // ① 嘴 → 地面
      seg(gx, gy, h.ang, R * 0.82, T * 1.5, 1 / 1.6, al); }   // ② 貼地鋪開
    if (v.qi) { v.qi.t++; const fr = A.frameAt(u.act[N + '_sword_qi'], Math.min(539, v.qi.t * 18)); for (const l of v.qi.L) { const L = Math.hypot(l[2] - l[0], l[3] - l[1]); ctx.save(); ctx.translate(l[0], l[1]); ctx.rotate(Math.atan2(l[3] - l[1], l[2] - l[0])); ctx.scale(-1, 1); ctx.drawImage(u.imgs[fr[7]], fr[0], fr[1], fr[2], fr[3], -L, -HH() * 0.5, L, HH()); ctx.restore(); } } }

  B.OROCHI = { bite, breath, setAct };   // 測試用
  /* r3.785.0：異常紀錄（存檔 oroLog，最多 5 筆；測試頁「戰鬥」可看）＋頭目開打紀錄。另：同一場八岐還沒打完又被開一場（重複開打）→ 舊的整組收掉，不留沒人指揮的頭 */
  const SL = [], oroLog = (enc, why) => { try { const b = R(enc), v = enc.v, sv = G.SAVE.data, L = sv.oroLog = sv.oroLog || [];
      L.push({ at: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 19).replace('T', ' '), map: SC.id, why: why.join(','), hp: Math.round(100 * b.hp / b.hpMax), ph: v.ph, cur: B.enc === enc ? 1 : 0, bodies: G.E.filter(e => e.type === 'b_orochi' && !e.head && e.st !== 'dead').length,
        heads: v.heads.map(h => h.i + h.s[0] + (h.st === 'dead' ? 'D' : '') + (G.E.includes(h) ? '' : 'G') + Math.round(100 * h.hp2 / h.hpMax2)).join(' '), starts: SL.slice(-4).join(' / '), lv: (G.RPG.d() || {}).lv, gd: sv.gdiff === undefined ? 1 : sv.gdiff });
      if (L.length > 5) L.splice(0, L.length - 5); G.SAVE.markDirty(); } catch (x) { console.warn('oroLog', x); } };
  { const bs = B.start; B.start = function (id) { SL.push(id + '@' + SC.id + '#' + G.t); if (SL.length > 8) SL.shift(); const old = B.enc;
      if (old && !old.done && old.id === 'orochi' && old.v && old.v.heads) { try { oroLog(old, ['restart:' + id]); old.done = true; if (old.D.finish) old.D.finish(old); } catch (x) {} G.E = G.E.filter(e => !old.units.includes(e)); }
      return bs.apply(this, arguments); }; }
  B.reg('orochi', { fxK: { bite_impact: 1.4 },   /* r3.583.0：原招特效逐一比對判定範圍後放大 */
    name: '八岐大蛇', sub: '八頭八尾之主', unit: 'b_orochi', hpK: 12, atkK: 1.6, nat: 1, dir: 'right3q', map: ['W_R06_07'],
    actors: [{ id: N, name: '八岐大蛇', size: 2.4, moves: [] }], mv: MV, director, drawSelf, drawUnder, drawOver,
    idle: e => { if (e.head && e.st === 'hurt' && e.t > 12) e.st = 'walk'; return true; },
    init(enc) { const b = R(enc); const p = SC.snap(SC.def.w / 2, (SC.y0 + SC.y1) / 2 + 20, 'open', 500) || [b.x, b.y]; b.x = p[0]; b.y = p[1]; b.nobar = 1; b.face = 1; b.noRegen = 1;   /* r3.625.0：本體血＝八個頭血池總和，不吃修羅／無間的通用回血（頭有自己的再生機制），否則本體血永遠補回、睡著的頭永遠不醒 */
      const v = enc.v = { ph: 1, cd: { sweep: S(6) }, heads: [], fans: [], breaths: [], res: [], queue: [], jars: [], qi: null, t: 0 };
      for (let i = 0; i < 8; i++) { const h = Object.assign({}, b, { head: 1, i, el: EL[i], body: b, mv: null, st: 'walk', boss: false, nobar: 1, hp: 1e9, hpMax: 1e9, hpMax2: b.hpMax / 8, hp2: b.hpMax / 8, awake: [0, 2, 4, 6].includes(i), regenOk: enc.diff >= 1, idx: 20 + i, flash: 0, kb: 0 });
        h.s = h.awake ? 'idle' : 'sleep'; h.ht = 0; [h.x, h.y] = home(h); h.y += HY[i] < 0 ? 0 : 0; h.lift = HH() * 2; h.ex = 'idle0'; v.heads.push(h); G.E.push(h); }
      const av = [[b.x, b.y], [H.x, H.y]].concat(v.heads.map(h => [h.x, h.y]));
      for (let i = 0; i < 40 && v.jars.length < 8; i++) { const a = (v.jars.length / 8) * Math.PI * 2 + rnd(-0.2, 0.2), r = HH() * rnd(3.6, 5.2), q = SC.snap(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r * 0.45, 'open', 60);   // 酒甕繞本體一圈（蛇頭搆得到）
        if (q && !av.some(o => Math.hypot(o[0] - q[0], o[1] - q[1]) < HH() * 1.2)) { av.push(q); v.jars.push({ x: q[0], y: q[1], full: 1, st2: 0, rt: 0 }); } }
      enc.cd = S(1.4); },
    tkWalk: 1, tkInit(enc) { const v = enc.v; v.jars = []; for (const h of v.heads) [h.x, h.y] = home(h); }, tkCtl(enc) { const v = enc.v; v.t++; for (const h of v.heads) stepHead(h); },   /* 天下爭霸：本體會走、蛇頭跟著，沒有酒甕 */
    finish(enc) { for (const h of enc.v.heads) { h.st = 'dead'; h.alpha = 0; } G.E = G.E.filter(x => !enc.v.heads.includes(x)); enc.v.fans = []; enc.v.breaths = []; enc.v.queue = []; enc.v.res = []; },
    preDamage(e) { if (!e.head) { if (e.fin) return false; if (G.t % 20 === 0) G.UI.toast('本體太硬了——攻擊蛇頭！'); return true; }
      return e.s === 'cut' || e.s === 'sleep' || e.s === 'wake' || e.st === 'dead'; },
    onDamage(e, d) { if (!e.head) return false; const b = e.body, enc = b.enc, m = e.s === 'drunk' ? 1.5 : 1, dd = Math.round(d * m);
      if (m > 1) G.NUMS.push({ x: e.x, y: e.y - HH() * 1.4, v: '×1.5', gold: true, t: 0 });
      sync2(e); e.hp2 -= dd; b.hp -= dd; e.hp = 1e9; e.flash = 10;
      if (e.hp2 <= 0) { e.hp2 = 0; setAct(e, 'cut'); fx(b, N + '_bite_impact', e.x, e.y, { s: HH() * 1.4 / 250, nat: -1 }); G.UI.toast(NAME[e.el] + '頭被砍斷了！'); }
      if (b.hp <= 0 || enc.v.heads.every(h => h.s === 'cut' && !h.regenOk)) { b.hp = 1; b.fin = 1; G.damageOni(b, 99, true); }
      if (e.s === 'bite' || e.s === 'breath') e.st = 'walk';   // 出招中不硬直
      return true; } });
}));

/* ■ 33_boss_osakabe
 * 說明    : 第七章頭目「長壁姬」（第七章頭目地圖 W_R07_07），P3 原圖（面向右）。
 *           ‧ 招式：扇舞（三波扇形光球）／詛咒圈（減速＋持續傷害）／式神紙人（最多 5 隻）／紙門夾擊（左右紙門射針）／
 *                   影繪（二階：燭火熄滅、全場黑暗，點亮 3 根蠟燭可破）／紙人分身（二階・困難以上）／傀儡（二階・地獄以上，被絲線拉近）／
 *                   必殺・城之命數（三階：9×5 榻榻米，只有 6 格家紋安全，其餘塌落）／無間・天守炎上（四階：燭台起火延燒，站燭台旁 1 秒熄火）。
 *           ‧ 扇子可破壞：受傷的 30% 打在扇上（扇血量＝最大血量 10%），架勢擋下光球也削扇 3%；破扇後每波光球 5→3。
 *           ‧ 原圖修正：扇舞兩段原圖是站姿 1.24 倍 → 縮 0.81。
 * 依賴    : 26_boss（G.BOSS.reg／api 與掛勾）、03_actors（hurtHero）。
 */
G.MOD(330, '33_boss_osakabe', (function () {
  'use strict';
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, hit, walkTo, S, rnd, sgn, begin, end, TK, HH } = B.api;
  const N = 'osakabe', U = () => A.get('b_osakabe'), R = G.FN.unit0;
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const burst = (e, x, y, k) => fx(e, N + '_paper_burst', x, y, { s: HH() * (k || 1.2) / 250 });
  function orbs(e, x, y, n, sp, m, o) { const v = e.enc.v, a0 = Math.atan2((H.y - y) * 1.6, H.x - x);
    for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.24; v.orbs.push(Object.assign({ e, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp / 1.6, t: 0, life: S(2), m }, o || {})); } }
  function fanTel(e, x, y, n, tl) { const a0 = Math.atan2((H.y - y) * 1.6, H.x - x); for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * 0.24, L = HH() * 6; lane(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L / 1.6, HH() * 0.3, S(tl), '235,200,120'); } }

  /* 主角周圍 3 個點（120° 間隔，校正到寬敞可走處），燭台用 */
  function ring3(r) { const a0 = rnd(0, 6.28), out = []; for (let i = 0; i < 3; i++) { const a = a0 + i * 2.094, p = SC.snap(H.x + Math.cos(a) * r, H.y + Math.sin(a) * r * 0.45, 'open', 160) || SC.snap(H.x + Math.cos(a) * r * 0.5, H.y, 'walk', 300) || [H.x, H.y]; out.push(p); } return out; }
  const MV = {
    /* 扇舞：三波；每波預兆 0.55s → 5 顆光球（破扇 3 顆）→ 間隔 0.35s；收招 0.5s */
    fan: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'fan'); m.w = 0; m.t0 = 0; },
      step(e, m) { const k = m.t - m.t0, n = e.broken ? 3 : 5;
        if (k === 1) fanTel(e, e.x, e.y, n, 0.55);
        if (k === S(0.55)) { if (G.SFX) G.SFX.play('b06', { cl: 'elB', x: e.x, y: e.y }); orbs(e, e.x + e.face * 20, e.y, n, 4.6, 0.8, { fan: 1 }); if (++m.w < 3) m.t0 = m.t + S(0.35); }
        return m.w >= 3 && k > S(0.55) + S(0.5); } },
    /* 詛咒圈：抬手 → 主角位置紫圈預兆 0.8s → 詛咒霧 3s（圈內移動減半，每 0.5s 傷害） */
    curse: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'curse'); m.x = H.x; m.y = H.y; circle(m.x, m.y, HH() * 1.2, S(0.8), '160,90,200'); },
      step(e, m) { if (m.t === S(0.8)) e.enc.v.zones.push({ k: 'curse', x: m.x, y: m.y, r: HH() * 1.2, t: 0, life: S(3) }); return m.t > S(1.06); } },
    /* 式神紙人：撒紙 → 身邊冒出 3 隻紙人（場上最多 5） */
    shiki: { go(e, m) { play(e, 'shiki'); },
      step(e, m) { if (m.t === S(0.5)) { const v = e.enc.v; v.dolls = v.dolls.filter(d => d.st !== 'dead'); const n = Math.min(3, 5 - v.dolls.length);
          for (let i = 0; i < n; i++) { const p = SC.snap(e.x + (i - 1) * HH() * 1.4, e.y + (i % 2 ? 26 : -26), 'open', 200) || [e.x, e.y]; burst(e, p[0], p[1]); doll(e, p[0], p[1]); } }
        return m.t > S(1.06); } },
    /* 紙門夾擊：主角左右各立一扇紙門（預兆 0.85s 橫線）→ 兩側同時射針（判定一次）→ 收招 0.4s */
    needle: { go(e, m) { play(e, 'needle'); const v = e.enc.v; m.y = H.y; m.xs = [H.x - HH() * 3, H.x + HH() * 3]; for (const x of m.xs) v.panels.push({ x, y: m.y, t: 0, life: S(1.5) });
        lane(m.xs[0], m.y, m.xs[1], m.y, HH() * 0.45, S(0.85), '230,60,40'); },
      step(e, m) { if (m.t === S(0.85)) { if (G.SFX) G.SFX.play('b07', { cl: 'elB', x: H.x, y: H.y }); const v = e.enc.v; v.needles.push({ x0: m.xs[0], x1: m.xs[1], y: m.y, t: 0, life: 18 }); if (B.inkFx) for (const sd of [0, 1]) for (let i = 0; i < 3; i++) B.inkFx('PR7', m.xs[sd] + (sd ? -1 : 1) * HH() * (0.6 + i * 1.4), m.y - HH() * (0.4 + i * 0.12), HH() * 1.2, ['#c86ad8', '#f8e0ff', '#24102a'], { f: sd ? -1 : 1, life: 320 });   /* r3.620.0：兩側紙壁射出飛針 */ if (inLane(m.xs[0], m.y, m.xs[1], m.y, HH() * 0.45)) hit(e, 1.0); }
        return m.t > S(0.85) + S(0.4); } },
    /* 影繪（二階）：燭火熄滅 → 黑暗 9s，場上 3 座燭台；站在燭台旁 1s 點亮；全亮＝破除＋長壁姬破綻 2s；黑暗中每 1.5s 從影子射針（預兆 0.7s） */
    shadow: { go(e, m) { play(e, 'shadow'); const v = e.enc.v; v.dark = { t: 0, life: S(9) }; v.candles = [];
        for (const p of ring3(HH() * 3.4)) v.candles.push({ x: p[0], y: p[1], lit: 0, p: 0 });
        G.UI.banner('影繪', '點亮三座燭台！'); },
      step(e, m) { const v = e.enc.v; if (!v.dark) return m.t > 30;
        if (m.t % S(1.5) === 0 && m.t > 0) { const a = rnd(0, 6.28), L = HH() * 3, x0 = H.x + Math.cos(a) * L, y0 = H.y + Math.sin(a) * L * 0.45, x1 = H.x - Math.cos(a) * L, y1 = H.y - Math.sin(a) * L * 0.45;
          lane(x0, y0, x1, y1, HH() * 0.35, S(0.7), '200,200,255'); v.delayed.push({ t: S(0.7), f: () => { v.needles.push({ x0, x1, y: y0, y1, t: 0, life: 18 }); if (inLane(x0, y0, x1, y1, HH() * 0.35)) hit(e, 0.8); } }); }
        return false; },
      stop(e) { const v = e.enc.v; v.dark = null; } },
    /* 紙人分身（二階・困難以上）：煙紙 0.6s → 兩側各一具紙分身（10s，一擊即散），每 2.2s 放 3 顆光球 */
    clone: { go(e, m) { play(e, 'clone'); },
      step(e, m) { if (m.t === S(0.6)) { const v = e.enc.v; for (const s of [-1, 1]) { const p = SC.snap(H.x + s * HH() * 3.2, H.y + rnd(-20, 20), 'open', 200) || [e.x, e.y]; burst(e, p[0], p[1], 1.6); v.clones.push({ x: p[0], y: p[1], t: 0, life: S(10), cd: S(1.2) }); } }
        return m.t > S(1.06); } },
    /* 傀儡（二階・地獄以上）：絲線預兆 0.8s（圈）→ 命中：1.5s 內被拉向長壁姬（翻滾可掙脫） */
    puppet: { go(e, m) { play(e, 'puppet'); m.x = H.x; m.y = H.y; circle(m.x, m.y, HH() * 1.0, S(0.8), '200,120,220'); },
      step(e, m) { const v = e.enc.v; if (m.t === S(0.8) && B.inkFx) { B.streamFx(e.x, e.y - HH() * 1.0, m.x, m.y - HH() * 0.6, ['#c86ad8', '#f8e0ff', '#24102a']); B.inkFx('BD3', m.x, m.y - HH() * 0.6, HH() * 1.6, ['#c86ad8', '#f8e0ff', '#24102a'], { rot: 0.4, life: 900 }); B.inkFx('BD3', m.x, m.y - HH() * 0.6, HH() * 1.6, ['#c86ad8', '#f8e0ff', '#24102a'], { rot: -0.5, life: 900 }); }   /* r3.620.0：傀儡絲纏上 */
        if (m.t === S(0.8) && near(m.x, m.y, HH() * 1.0) && hit(e, 0.4)) { v.pull = S(1.5); G.UI.toast('被傀儡絲纏住了！翻滾掙脫'); } return m.t > S(1.06); } },
    /* 必殺・城之命數（三階）：9×5 榻榻米鋪滿 → 6 格家紋發光（安全）2.2s → 其餘塌落（傷害）→ 1.2s 後復原 */
    ult: { go(e, m) { play(e, 'ult'); const v = e.enc.v, W = HH() * 1.25, Hh = HH() * 0.62, x0 = H.x - W * 4.5, y0 = H.y - Hh * 2.5, safe = new Set();
        const hc = Math.max(0, Math.min(8, Math.round((H.x - x0) / W - 0.5))); while (safe.size < 6) safe.add(Math.floor(Math.random() * 45)); if (![...safe].some(i => Math.abs(i % 9 - hc) <= 3)) { safe.delete([...safe][0]); safe.add(2 * 9 + Math.min(8, hc + 2)); }
        v.grid = { x0, y0, W, Hh, safe, t: 0 }; G.UI.banner('必殺・城之命數', '站上發光的家紋！'); },
      step(e, m) { const v = e.enc.v, g = v.grid; if (!g) return true; g.t = m.t;
        if (m.t === S(2.2)) { const cx = Math.floor((H.x - g.x0) / g.W), cy = Math.floor((H.y - g.y0) / g.Hh), inG = cx >= 0 && cx < 9 && cy >= 0 && cy < 5;
          if (inG && !g.safe.has(cy * 9 + cx)) hit(e, 2.2); else if (inG) G.UI.toast('家紋守住了腳下'); SC.shake = 10; }
        if (m.t > S(2.2) + S(1.2)) { v.grid = null; return true; } return false; },
      stop(e) { e.enc.v.grid = null; } },
    /* 無間・天守炎上（四階）：三座燭台起火，火海由燭台向外延燒 8s（每 0.5s 傷害）；站燭台旁 1s 可熄滅該處 */
    fire: { go(e, m) { play(e, 'fire'); const v = e.enc.v; v.fires = [];
        for (const p of ring3(HH() * 3.6)) v.fires.push({ x: p[0], y: p[1], r: HH() * 0.6, t: 0, p: 0, out: 0 });
        G.UI.banner('天守炎上', '站在燭台旁可以滅火'); },
      step(e, m) { const v = e.enc.v; if (m.t > S(8) || v.fires.every(f => f.out)) { v.fires = []; e.open = S(1.5); return true; } return false; },
      stop(e) { e.enc.v.fires = []; } }
  };

  /* ---------- 紙人 ---------- */
  function doll(e, x, y) { const v = e.enc.v, d = Object.assign({}, e, { doll: 1, x, y, hp: Math.max(30, Math.round(e.hpMax * 0.006)), hpMax: Math.max(30, Math.round(e.hpMax * 0.006)), mv: null, st: 'walk', boss: false, nobar: 0, t: 0, ds: 'run', dt: 0, flash: 0, kb: 0, alpha: 1, idx: 30 + v.dolls.length, atk: Math.round(e.atk * 0.5) });
    v.dolls.push(d); G.E.push(d); }
  function dollStep(d) { if (d.st === 'dead') return; d.dt++;
    if (d.ds === 'run') { const dx = H.x - d.x, dy = H.y - d.y; if (Math.hypot(dx, dy * 1.4) < HH() * 0.9) { d.ds = 'atk'; d.dt = 0; d.face = sgn(dx); } else { walkTo(d, H.x - sgn(dx) * HH() * 0.6, H.y, 2.2); d.face = sgn(dx); } }
    else if (d.ds === 'atk') { if (d.dt === 30 && near(d.x + d.face * HH() * 0.5, d.y, HH() * 0.7)) hit(d, 0.5); if (d.dt > S(0.9)) { d.ds = 'run'; d.dt = 0; } } }

  /* ---------- 指揮 ---------- */
  function director(enc) {
    const e = R(enc), v = enc.v; if (!e || e.st === 'dead') return;
    v.t++; if (e.inv > 0) e.inv--; if (e.open > 0) e.open--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
    for (const d of v.dolls) dollStep(d); v.dolls = v.dolls.filter(d => !(d.st === 'dead' && d.t > 60)); G.E = G.E.filter(x => !(x.doll && x.st === 'dead' && x.t > 60));
    for (const q of v.delayed) if (--q.t === 0) q.f(); v.delayed = v.delayed.filter(q => q.t > 0);
    // 光球
    for (const o of v.orbs) { o.t++; o.x += o.vx; o.y += o.vy; if (B.ptr) B.ptr(o, e, HH() * 0.4);
      if (!o.hit && Math.abs(H.x - o.x) < HH() * 0.35 && Math.abs(H.y - o.y) < 18) { o.hit = 1; o.t = o.life;
        if (o.fan && H.guard && !e.broken) { e.fanHp -= e.hpMax * 0.03; G.UI.toast('擋下扇風，扇子受損'); breakFan(e); }
        hit(o.e, o.m); } }
    v.orbs = v.orbs.filter(o => o.t < o.life);
    for (const n of v.needles) n.t++; v.needles = v.needles.filter(n => n.t < n.life);
    for (const p of v.panels) p.t++; v.panels = v.panels.filter(p => p.t < p.life);
    // 詛咒霧（減速＋傷害）
    let slow = 0; for (const z of v.zones) { z.t++; if (near(z.x, z.y, z.r)) { slow = 1; G.HDEB && G.HDEB.set('slow', 2); if (z.t % 30 === 0) hit(e, 0.3); } } v.zones = v.zones.filter(z => z.t < z.life);
    if ((slow || v.pull > 0) && v.px !== undefined && !(H.act && H.act.kind === 'dodge')) { H.x = v.px + (H.x - v.px) * (slow ? 0.5 : 1); H.y = v.py + (H.y - v.py) * (slow ? 0.5 : 1); }
    if (v.pull > 0) { v.pull--; if (H.act && H.act.kind === 'dodge') v.pull = 0; else { const nx = H.x + (e.x - H.x) * 0.035, ny = H.y + (e.y - H.y) * 0.035; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } } }
    v.px = H.x; v.py = H.y;
    // 影繪：點燭台
    if (v.dark) { v.dark.t++; for (const c of v.candles) if (!c.lit) { if (near(c.x, c.y, HH() * 0.8)) { if (++c.p >= S(1)) { c.lit = 1; G.UI.toast('燭台點亮了'); } } else c.p = Math.max(0, c.p - 2); }
      if (v.candles.every(c => c.lit)) { v.dark = null; e.open = S(2); if (e.mv) end(e); play(e, 'hurt'); G.UI.banner('影繪破除', '長壁姬露出破綻'); }
      else if (v.dark.t > v.dark.life) { v.dark = null; if (e.mv && e.mv.k === 'shadow') end(e); } }
    // 分身
    for (const c of v.clones) { c.t++; if (--c.cd <= 0) { c.cd = S(2.2); fanTel(e, c.x, c.y, 3, 0.5); v.delayed.push({ t: S(0.5), f: () => orbs(e, c.x, c.y, 3, 4.2, 0.5) }); }
      if (H.act && Math.hypot(H.x + H.face * HH() * 0.6 - c.x, (H.y - c.y) * 1.6) < HH() * 0.8) { c.t = c.life; burst(e, c.x, c.y, 1.4); } }
    v.clones = v.clones.filter(c => c.t < c.life);
    // 天守炎上：延燒＋熄火
    for (const f of v.fires) { f.t++; if (f.out) continue; f.r = Math.min(HH() * 2.6, f.r + 0.45); if (f.t % 30 === 0 && near(f.x, f.y, f.r)) hit(e, 0.35);
      if (near(f.x, f.y, HH() * 0.6)) { if (++f.p >= S(1)) { f.out = 1; G.UI.toast('燭台的火熄了'); } } else f.p = Math.max(0, f.p - 2); }
    const hp = e.hp / e.hpMax, ph = enc.diff >= 3 && hp < 0.15 ? 4 : hp < 0.33 ? 3 : hp < 0.66 ? 2 : 1;
    if (ph > v.ph && !v.grid) { v.ph = ph; e.inv = S(2); if (e.mv) end(e); play(e, 'idle', true); fx(e, N + '_phase_shift', e.x, e.y - HH() * 0.6, { s: HH() * 1.6 / 256 }); v.zones = []; v.orbs = [];
      G.UI.toast(['', '', '燭火……熄滅吧。', '此城的命數，由我決定。', '天守，燃燒吧！'][ph]); if (ph === 2) v.cd.shadow = S(2.4); if (ph === 3) v.cd.ult = S(2.4); if (ph === 4) v.cd.fire = S(2.4); enc.cd = S(2.2); return; }
    if (e.mv || e.st === 'hurt') return;
    if (e.open > 0) { if (e.an !== 'idle') play(e, 'idle', true); return; }
    if (enc.cd > 0) { enc.cd--; keep(e); return; }
    let k;
    if (v.ph >= 4 && !(v.cd.fire > 0)) { k = 'fire'; v.cd.fire = S(22); }
    else if (v.ph >= 3 && !(v.cd.ult > 0)) { k = 'ult'; v.cd.ult = S(20); }
    else if (v.ph >= 2 && !(v.cd.shadow > 0)) { k = 'shadow'; v.cd.shadow = S(26); }
    else { const L = ['fan', 'fan', 'curse', 'needle'];
      if (v.dolls.filter(d => d.st !== 'dead').length < 3 && !(v.cd.shiki > 0)) L.push('shiki');
      if (v.ph >= 2 && enc.diff >= 1 && !v.clones.length && !(v.cd.clone > 0)) L.push('clone');
      if (v.ph >= 2 && enc.diff >= 2 && !(v.cd.puppet > 0)) L.push('puppet');
      k = L[Math.floor(Math.random() * L.length)]; if (k === 'shiki') v.cd.shiki = S(14); if (k === 'clone') v.cd.clone = S(18); if (k === 'puppet') v.cd.puppet = S(12); }
    begin(e, k); enc.cd = S(v.ph === 1 ? rnd(1.0, 1.5) : rnd(0.7, 1.1));
  }
  function keep(e) { const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), want = HH() * 3.2;   // 遠程：保持距離滑行
    if (Math.abs(d - want) > HH() * 0.9) { if (e.an !== 'glide') play(e, 'glide', true); const k = d > want ? 1 : -1; walkTo(e, e.x + (H.x - e.x) / d * HH() * k, e.y + (H.y - e.y) / d * HH() * k, 2.2); }
    else if (e.an !== 'idle') play(e, 'idle', true); e.face = sgn(H.x - e.x); }
  function breakFan(e) { if (!e.broken && e.fanHp <= 0) { e.broken = 1; burst(e, e.x + e.face * HH() * 0.3, e.y - HH() * 0.9, 1.2); SC.shake = 6; G.UI.toast('扇子破了！扇舞變弱'); } }

  /* ---------- 繪製 ---------- */
  function drawSelf(e) { if (!e.doll) return false; const u = U(); if (!u) return true;
    const n = e.st === 'dead' ? 'hurt' : e.st === 'hurt' ? 'hurt' : e.ds === 'atk' ? 'atk' : 'run', r = u.act[N + '_shiki_' + n + '_right3q'], fr = A.frameAt(n === 'run' ? Object.assign({}, r, { loop: true }) : r, n === 'atk' ? e.dt * TK : n === 'hurt' ? Math.min(599, e.t * TK) : G.t * TK + e.idx * 50), s = HH() * 0.75 / 200, a = e.st === 'dead' ? Math.max(0, 1 - e.t / 40) : 1;
    /* r3.596.0：拿掉頭目腳下的硬邊影子 */
    A.draw(u, fr, e.x, e.y, s, e.face < 0, a);
    if (e.st !== 'dead') { const w = 24, y = e.y - HH() * 0.95; ctx.fillStyle = 'rgba(10,6,6,.75)'; ctx.fillRect(e.x - w / 2, y, w, 3); ctx.fillStyle = G.C.red; ctx.fillRect(e.x - w / 2, y, w * Math.max(0, e.hp) / e.hpMax, 3); }
    return true; }
  function drawUnder(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    if (v.grid) { const g = v.grid, k = g.t / S(2.2), tt = u.act[N + '_tatami_tile'].f[0], ct = u.act[N + '_crest_tile'].f[0], ft = u.act[N + '_fallen_tile'].f[0];
      for (let i = 0; i < 45; i++) { const cx = i % 9, cy = (i / 9) | 0, x = g.x0 + cx * g.W, y = g.y0 + cy * g.Hh, safe = g.safe.has(i), f = k >= 1 && !safe ? ft : safe ? ct : tt;
        ctx.save(); ctx.globalAlpha = k >= 1 && !safe ? 0.5 : safe ? 0.9 : 0.62; ctx.drawImage(u.imgs[f[7]], f[0], f[1], f[2], f[3], x, y, g.W - 2, g.Hh - 2);
        if (safe) { const gl = u.act[N + '_crest_glow'], gf = A.frameAt(Object.assign({}, gl, { loop: true }), g.t * TK); ctx.globalAlpha = 0.85; ctx.drawImage(u.imgs[gf[7]], gf[0], gf[1], gf[2], gf[3], x + g.W * 0.2, y - g.Hh * 0.1, g.W * 0.6, g.Hh * 1.1); }
        else if (k < 1 && k > 0.4 && (g.t >> 3) % 2) { ctx.fillStyle = 'rgba(230,60,40,.25)'; ctx.fillRect(x, y, g.W - 2, g.Hh - 2); }
        ctx.restore(); } }
    for (const z of v.zones) { const fr = A.frameAt(Object.assign({}, u.act[N + '_curse_mist'], { loop: true }), z.t * TK), a = Math.min(1, z.t / 10, (z.life - z.t) / 15);
      G.WARNFX.soft(ctx, z.x, z.y, z.r, z.r * 0.42, '150,80,190', 0.28 * a); A.draw(u, fr, z.x, z.y + HH() * 0.2, z.r * 1.6 / 256, false, a * 0.9); }
    for (const f of v.fires) { if (!f.out) { G.WARNFX.soft(ctx, f.x, f.y, f.r, f.r * 0.42, '240,110,40', 0.24);
        const fr = A.frameAt(Object.assign({}, u.act[N + '_fire_field'], { loop: true }), f.t * TK); for (let i = 0; i < 6; i++) { const a = i * 1.047 + f.t * 0.01; A.draw(u, fr, f.x + Math.cos(a) * f.r * 0.7, f.y + Math.sin(a) * f.r * 0.3, f.r * 0.9 / 256, false, 0.9); } }
      A.draw(u, u.act[N + '_candle_base'].f[0], f.x, f.y, HH() * 1.4 / 256, false, 1); if (!f.out) A.draw(u, A.frameAt(Object.assign({}, u.act[N + '_candle_flame'], { loop: true }), f.t * TK), f.x, f.y - HH() * 1.32, HH() * 0.45 / 240, false, 1);
      if (f.p > 0 && !f.out) prog(f.x, f.y - HH() * 1.4, f.p / S(1)); }
    for (const p of v.panels) A.draw(u, u.act[N + '_paper_panel'].f[0], p.x, p.y, HH() * 1.0 / 103, false, Math.min(1, p.t / 8, (p.life - p.t) / 8)); }
  const prog = (x, y, q) => { ctx.save(); ctx.strokeStyle = '#f3d98a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 9, -1.57, -1.57 + 6.283 * q); ctx.stroke(); ctx.restore(); };
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    const ob = u.act[N + '_fan_orb'];
    for (const o of v.orbs) { const fr = A.frameAt(Object.assign({}, ob, { loop: true }), o.t * TK), k = HH() * 0.9 / 247; ctx.save(); ctx.translate(o.x, o.y - HH() * 0.4); ctx.rotate(Math.atan2(o.vy * 1.6, o.vx)); ctx.globalAlpha = Math.min(1, (o.life - o.t) / 10);
      ctx.drawImage(u.imgs[fr[7]], fr[0], fr[1], fr[2], fr[3], -fr[2] * k * 0.7, -fr[3] * k / 2, fr[2] * k, fr[3] * k); ctx.restore(); }
    const nd = u.act[N + '_needle'];
    for (const n of v.needles) { const fr = A.frameAt(Object.assign({}, nd, { loop: true }), n.t * TK), y1 = n.y1 === undefined ? n.y : n.y1, L = Math.hypot(n.x1 - n.x0, y1 - n.y), q = n.t / n.life;
      for (const dir of [1, -1]) { const sx = dir > 0 ? n.x0 : n.x1, sy = dir > 0 ? n.y : y1, ang = Math.atan2((dir > 0 ? y1 - n.y : n.y - y1), (dir > 0 ? n.x1 - n.x0 : n.x0 - n.x1)), d = L * 0.5 * q;
        ctx.save(); ctx.translate(sx + Math.cos(ang) * d, sy + Math.sin(ang) * d - HH() * 0.45); ctx.rotate(ang); const k = HH() * 0.9 / 256; ctx.drawImage(u.imgs[fr[7]], fr[0], fr[1], fr[2], fr[3], -fr[2] * k, -fr[3] * k / 2, fr[2] * k, fr[3] * k); ctx.restore(); } }
    for (const c of v.clones) { const fr = A.frameAt(Object.assign({}, u.act[N + '_clone_right3q'], { loop: true }), c.t * TK); A.draw(u, fr, c.x, c.y, sc(e), H.x < c.x, 0.75 * Math.min(1, (c.life - c.t) / 15)); }
    if (v.pull > 0) { ctx.save(); ctx.strokeStyle = 'rgba(230,200,255,.8)'; ctx.lineWidth = 1.2; for (const o of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(e.x + e.face * 14, e.y - HH() * 0.9); ctx.lineTo(H.x + o, H.y - HH() * 0.7); ctx.stroke(); } ctx.restore(); }
    if (v.dark) { const a = Math.min(0.82, v.dark.t / 30 * 0.82); ctx.save(); ctx.fillStyle = `rgba(8,4,14,${a})`; ctx.fillRect(-4000, -4000, 12000, 12000); ctx.restore();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const c of v.candles.concat([{ x: H.x, y: H.y, lit: 1, me: 1 }])) if (c.lit) { const g = ctx.createRadialGradient(c.x, c.y - HH() * 0.5, 4, c.x, c.y - HH() * 0.5, HH() * (c.me ? 1.1 : 2.2)); g.addColorStop(0, 'rgba(255,220,150,.35)'); g.addColorStop(1, 'rgba(255,220,150,0)'); ctx.fillStyle = g; ctx.fillRect(c.x - HH() * 2.5, c.y - HH() * 3, HH() * 5, HH() * 5); } ctx.restore();
      for (const c of v.candles) { A.draw(u, u.act[N + '_candle_base'].f[0], c.x, c.y, HH() * 1.4 / 256, false, 1); if (c.lit) A.draw(u, A.frameAt(Object.assign({}, u.act[N + '_candle_flame'], { loop: true }), v.t * TK), c.x, c.y - HH() * 1.32, HH() * 0.45 / 240, false, 1); else if (c.p > 0) prog(c.x, c.y - HH() * 1.4, c.p / S(1)); }
      const sd = u.act[N + '_shadow_darkness'], f2 = A.frameAt(Object.assign({}, sd, { loop: true }), v.t * TK); A.draw(u, f2, e.x, e.y, HH() * 2 / 254, false, 0.7); }
    if (e.open > 0 && e.st !== 'dead') G.txt('破綻！', e.x, e.y - HH() * e.size * 1.15, 12, '#ffd76a', 'center'); }

  B.OSA = { doll };   // 測試用
  B.reg('osakabe', { fxK: { paper_burst: 1.8 },   /* r3.582.0：原招特效逐一比對判定範圍後放大 */
    kit: { melee: { an: 'fan', off: 0.9, r: 1.6, part: 'SL2', w: 2.2, P: ['#a24bff', '#f3dcff', '#24143a'], m: 0.8 }, close: { an: 'glide', at: 0.3, max: 3.4 }, burst: { name: '長壁姬　紙門包圍！', seq: ['curse', 'curse', 'needle'] } },   /* r3.581.0：普攻／近身／爆發 */
    name: '長壁姬', pid: 'osakabe', sub: '天守的主人', unit: 'b_osakabe', hpK: 12, atkK: 1.6, nat: 1, dir: 'right3q', brk: 'fan_broken', map: ['W_R07_07'],
    actors: [{ id: N, name: '長壁姬', pid: 'osakabe', size: 1.15, moves: [] }], mv: MV, director, drawSelf, drawUnder, drawOver,
    idle: e => { if (e.doll) { if (e.st === 'hurt' && e.t > 12) e.st = 'walk'; return true; } return false; },
    init(enc) { const e = R(enc); e.fanHp = e.hpMax * 0.1; enc.v = { ph: 1, cd: {}, orbs: [], zones: [], needles: [], panels: [], dolls: [], clones: [], candles: [], fires: [], delayed: [], dark: null, grid: null, pull: 0, t: 0 }; enc.cd = S(1.2);
      G.UI.toast('來到天守的人類……真是好久不見了。'); },
    finish(enc) { const v = enc.v; for (const d of v.dolls) { d.st = 'dead'; d.t = 0; } v.orbs = []; v.zones = []; v.clones = []; v.dark = null; v.grid = null; v.fires = []; v.pull = 0; },
    onDamage(e, d) { if (e.doll) return false; if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; }
      if (!e.broken) { e.fanHp -= d * 0.3; breakFan(e); } return false; } });
}));

/* ■ 34_boss_shuten
 * 說明    : 第八章頭目「酒吞童子」（第八章頭目地圖 W_R08_07），P3 原圖（面向右）。
 *           ‧ 場上酒桶 4 個（三階再補 2 個，同時最多 4）：酒吞會走去喝酒（回 2% 血、醉 8 秒出招變快，共 3 次）；
 *             主角在酒桶旁出手可打破酒桶；喝酒時累積受到 3% 血量傷害會嗆到（破綻 2 秒）。
 *           ‧ 二階出現「神便鬼毒酒」壺：主角站旁 1 秒拿起 → 下次酒吞喝酒會喝到毒酒（破綻 4 秒＋5% 傷害），必殺也會被毒酒打斷。
 *           ‧ 招式：金棒連擊（三擊＋砸地）／大盃投擲（酒灘減速 5 秒）／醉拳亂步（蛇行衝撞）／飲酒／酒霧（二階）／
 *                   四天王召喚（二階，兩波，同時最多 2 隻）／必殺・鬼神大醉・業火（三階）／無間・鬼神亂舞（四階：兩輪折返醉步＋震波，踩到酒灘滑倒 2.5 秒）。
 * 依賴    : 26_boss（G.BOSS.reg／api 與掛勾）、03_actors（spawnOni、hurtHero）。
 */
G.MOD(340, '34_boss_shuten', (function () {
  'use strict';
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, fx, lane, circle, hit, walkTo, S, rnd, sgn, begin, TK, HH } = B.api;
  const N = 'shuten', U = () => A.get('b_shuten'), R = G.FN.unit0;
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const imp = (e, x, y, k) => { if (B.crack) B.crack(x, y, (k || 1.2) * 1.3); return fx(e, N + '_impact', x, y, { s: HH() * (k || 1.2) / 82 * 0.7 }); };   /* r3.581.0：加新版地裂 */
  function knock(e, px) { for (let i = 0; i < 6; i++) { const nx = H.x + sgn(H.x - e.x) * px / 6; if (SC.walkable(nx, H.y)) H.x = nx; } }
  /* 前方半圓揮擊：預兆 tl → 判定 */
  function swing(e, m, at, tl, mul, slam) { const cx = e.x + e.face * HH() * 0.8, r = HH() * (slam ? 1.3 : 1.7);
    if (m.t === at) { e.face = sgn(H.x - e.x); circle(e.x + e.face * HH() * 0.8, e.y, r, S(tl)); }
    if (m.t === at + S(tl)) { if (slam) { imp(e, cx, e.y, 1.6); SC.shake = 7; } else fx(e, N + '_swing', cx, e.y - HH() * 0.6, { s: HH() * 1.6 / 88 }); if (near(cx, e.y, r)) { if (hit(e, mul)) knock(e, HH() * 0.6); } } }
  const MV = {
    /* 金棒連擊：揮（0.5）→ 回揮（0.35）→ 再揮（0.35）→ 砸地（0.6）→ 收招 0.5s */
    combo: { go(e, m) { play(e, 'combo'); m.seq = [[1, 0.5], [S(0.7), 0.35], [S(1.25), 0.35]]; },
      step(e, m) { for (const [a, tl] of m.seq) swing(e, m, a, tl, 1.0);
        if (m.t === S(1.8)) play(e, 'slam'); swing(e, m, S(1.8), 0.6, 1.4, 1);
        if (m.t < S(1.8)) e.at = Math.min(e.at, 1100);
        return m.t > S(1.8) + S(0.6) + S(0.5); } },
    /* 大盃投擲：預兆 0.8s（落點圈）→ 酒盃落下（判定）→ 酒灘 5s（減速 30%） */
    toss: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'toss'); m.x = H.x; m.y = H.y; circle(m.x, m.y, HH() * 0.95, S(0.8), '230,160,60'); e.enc.v.cups.push({ sx: e.x + e.face * 20, sy: e.y, tx: m.x, ty: m.y, t: 0, life: S(0.8) }); },
      step(e, m) { if (m.t === S(0.8)) { fx(e, N + '_splash', m.x, m.y, { s: HH() * 1.6 / 91 }); if (near(m.x, m.y, HH() * 0.95)) hit(e, 1.0); e.enc.v.pud.push({ x: m.x, y: m.y, r: HH() * 1.1, t: 0, life: S(5) }); }
        return m.t > S(1.3); } },
    /* 醉拳亂步：預兆 0.7s（直線）→ 蛇行衝撞 1.6s（接觸每 0.5s 判定）→ 收招 0.5s */
    drunk: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'drunk', true); const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1; m.dx = dx / d; m.dy = Math.max(-0.4, Math.min(0.4, dy / d)); lane(e.x, e.y, e.x + m.dx * HH() * 6, e.y + m.dy * HH() * 6, HH() * 0.9, S(0.7)); m.cd = 0; },
      step(e, m) { if (m.t < S(0.7)) { e.at = Math.min(e.at, 140); return false; }
        if (m.t < S(2.3)) { const w = Math.sin(m.t * 0.25) * 2.2, nx = e.x + m.dx * 3.6 - m.dy * w, ny = e.y + m.dy * 3.6 + m.dx * w * 0.5; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } else m.t = S(2.3);
          if (--m.cd <= 0 && near(e.x, e.y, HH() * 0.9)) { if (hit(e, 1.2)) knock(e, HH() * 0.5); m.cd = 30; }
          if (slip(e)) return true; return false; }
        if (m.t === S(2.3)) play(e, 'idle', true); return m.t > S(2.8); } },
    /* 飲酒：走到最近的完好酒桶 → 喝 1.2s（期間受 3% 血量傷害＝嗆到）→ 回 2%、醉 8s；毒酒＝破綻 4s＋5% 傷害 */
    drink: { go(e, m) { const v = e.enc.v; m.b = v.barrels.filter(b => !b.br).sort((p, q) => Math.hypot(p.x - e.x, p.y - e.y) - Math.hypot(q.x - e.x, q.y - e.y))[0]; m.ph = 0; m.dmg = 0; play(e, 'walk', true); },
      step(e, m) { const v = e.enc.v; if (!m.b || m.b.br) return true;
        if (m.ph === 0) { if (walkTo(e, m.b.x - HH() * 0.9, m.b.y, 2.4) || m.t > S(4)) { m.ph = 1; m.t0 = m.t; e.face = 1; play(e, 'drink'); G.UI.toast('酒吞童子在喝酒——打斷他！'); } return false; }
        if (m.ph === 1) { if (m.dmg > e.hpMax * 0.03) { play(e, 'stagger'); e.open = S(2); G.UI.toast('嗆到了！'); return true; }
          if (m.t - m.t0 >= S(1.2)) { fx(e, N + '_poison', e.x + HH() * 0.2, e.y - HH() * 1.3, { s: HH() * 1.2 / 113 });
            if (v.poisonHeld) { v.poisonHeld = 0; poisoned(e); return true; }
            if (v.heal > 0) { v.heal--; const d = Math.round(e.hpMax * 0.02); e.hp = Math.min(e.hpMax, e.hp + d); G.NUMS.push({ x: e.x, y: e.y - HH() * 1.4, v: '+' + d, gold: true, t: 0 }); }
            v.drunkT = S(8); m.b.br = 1; m.b.t = 0; G.UI.toast('酒吞童子醉了——出招變快'); return true; } return false; }
        return true; } },
    /* 酒霧（二階）：吸氣 0.8s（扇形）→ 噴酒霧 3s：霧中移動亂飄＋每 0.5s 傷害 */
    mist: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'mist'); m.ang = Math.atan2((H.y - e.y) * 1.6, H.x - e.x); e.enc.v.fans.push({ x: e.x, y: e.y, ang: m.ang, r: HH() * 3.2, half: 0.5, t: 0, life: S(0.8) }); },
      step(e, m) { if (m.t === S(0.8)) for (let i = 1; i <= 3; i++) { const x = e.x + Math.cos(m.ang) * HH() * i, y = e.y + Math.sin(m.ang) * HH() * i / 1.6; e.enc.v.mists.push({ x, y, r: HH() * 0.9, t: 0, life: S(3) }); if (B.inkFx) { B.inkFx('P3_9', x, y - HH() * 0.5, HH() * 1.4, ['#7a3a98', '#c8a0d8', '#1a0a24'], { life: 3000, grow: 0.3, a: 0.4, mode: 'source-over', fi: 0.05, fp: 2 }); B.fxNew('shuten_poison', x, y, HH() * 1.4, 1); } }   /* r3.620.0：毒酒霧（紫色酒霧＋地面毒池） */
        return m.t > S(1.3); } },
    /* 四天王召喚（二階，兩波）：怒吼 → 叫出 2 隻鬼（同時最多 2） */
    summon: { go(e, m) { play(e, 'roar'); },
      step(e, m) { if (m.t === S(0.5)) { const v = e.enc.v; v.minions = v.minions.filter(k => k.st !== 'dead'); v.waves++; if (!(B.roarFx && B.roarFx(e, ['#d8402a', '#ffc0a0', '#3a0c08'], e.face))) fx(e, N + '_wave', e.x, e.y, { s: HH() * 3 / 90 });   /* r3.620.0：召喚怒吼 */
          for (let i = 0; i < 2 - v.minions.length; i++) { const p = SC.snap(e.x + (i ? 1 : -1) * HH() * 1.8, e.y + (i ? 30 : -30), 'open', 200) || [e.x, e.y]; const k = G.spawnOni(p[0], p[1], 20, Math.max(1, e.lv - 3), ['kurooni', 'shirooni', 'kioni', 'midorioni'][(v.waves * 2 + i) % 4]); if (k) v.minions.push(k); } }
        return m.t > S(1.2); } },
    /* 必殺・鬼神大醉・業火（三階）：大口灌酒 1.0s（持毒酒就會中毒中止）→ 怒吼 → 三道業火扇（各預兆 0.8s，轉向追人）→ 收招 1.0s */
    ult: { go(e, m) { play(e, 'drink'); G.UI.banner('必殺・鬼神大醉・業火', '拿著毒酒就能打斷'); m.i = 0; },
      step(e, m) { const v = e.enc.v;
        if (m.t === S(1.0)) { if (v.poisonHeld) { v.poisonHeld = 0; poisoned(e); return true; } play(e, 'roar'); }
        for (let i = 0; i < 3; i++) { const t0 = S(1.3 + i * 1.0); if (m.t === t0) { e.face = sgn(H.x - e.x); m.ang = Math.atan2((H.y - e.y) * 1.6, H.x - e.x); v.fans.push({ x: e.x, y: e.y, ang: m.ang, r: HH() * 5, half: 0.42, t: 0, life: S(0.8), col: '240,90,40' }); }
          if (m.t === t0 + S(0.8)) { v.flames.push({ x: e.x, y: e.y, ang: m.ang, r: HH() * 5, t: 0, life: 24 }); if (fanHit(e.x, e.y, m.ang, HH() * 5, 0.42)) hit(e, 1.6); } }
        return m.t > S(1.3 + 2.0) + S(0.8) + S(1.0); } },
    /* 無間・鬼神亂舞（四階）：兩輪折返醉步（各 2 趟橫越），每趟終點震波（圈）；路上踩到酒灘＝滑倒 2.5s */
    ranbu: { go(e, m) { m.n = 0; m.leg = null; G.UI.banner('鬼神亂舞', '把他引到酒灘上讓他滑倒'); },
      step(e, m) { if (!m.leg) { if (m.n >= 4) return m.t > (m.endT || 0) + S(0.8); const tx = H.x + sgn(H.x - e.x) * HH() * 2.5, ty = H.y; m.leg = { tx, ty, t: 0 }; play(e, 'drunk', true); lane(e.x, e.y, tx, ty, HH() * 0.9, S(0.6)); return false; }
        const L = m.leg; L.t++; if (L.t < S(0.6)) return false;
        const arrived = walkTo(e, L.tx, L.ty, 5.2); if ((L.t & 3) === 0 && B.impactFx) B.impactFx(e.x, e.y, 0.8, ['#d8402a', '#ffc0a0', '#3a0c08']); if (near(e.x, e.y, HH() * 0.9) && !L.hit) { L.hit = 1; if (B.slashFx) B.slashFx(H.x, H.y - HH() * 0.7, HH() * 1.8, e.face, ['#d8402a', '#ffc0a0', '#3a0c08'], 'SL7'); if (hit(e, 1.3)) knock(e, HH() * 0.6); }   /* r3.620.0：亂舞衝撞＋棍擊 */
        if (slip(e)) return true;
        if (arrived || L.t > S(2.4)) { if (!(B.stompFx && B.stompFx(e.x, e.y, 1.6, ['#d8402a', '#ffc0a0', '#3a0c08']))) fx(e, N + '_wave', e.x, e.y, { s: HH() * 3 / 90 });   /* r3.620.0：亂舞每步踏地 */ SC.shake = 6; if (near(e.x, e.y, HH() * 1.8)) hit(e, 1.0); m.leg = null; m.n++; m.endT = m.t; play(e, 'roar'); }
        return false; } }
  };
  function fanHit(x, y, ang, r, half) { const dx = H.x - x, dy = (H.y - y) * 1.6, d = Math.hypot(dx, dy); if (d > r) return false; let a = Math.atan2(dy, dx) - ang; a = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(a) < half; }
  function slip(e) { const v = e.enc.v, p = v.pud.find(p => Math.hypot(e.x - p.x, (e.y - p.y) * 1.6) < p.r * 0.8); if (!p) return false;
    p.t = p.life; play(e, 'stagger'); e.open = S(2.5); fx(e, N + '_splash', e.x, e.y, { s: HH() * 1.4 / 91 }); G.UI.toast('踩到酒灘滑倒了！'); return true; }
  function poisoned(e) { play(e, 'stagger'); e.open = S(4); const d = Math.round(e.hpMax * 0.05); e.hp = Math.max(1, e.hp - d); e.flash = 12; G.NUMS.push({ x: e.x, y: e.y - HH() * 1.6, v: d, crit: true, t: 0 }); fx(e, N + '_poison', e.x, e.y - HH() * 1.2, { s: HH() * 2 / 113 }); G.UI.banner('神便鬼毒酒', '酒吞童子中毒了！'); }

  function director(enc) {
    const e = R(enc), v = enc.v; if (!e || e.st === 'dead') return;
    v.t++; if (e.inv > 0) e.inv--; if (e.open > 0) e.open--; if (v.drunkT > 0) v.drunkT--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
    for (const c of v.cups) c.t++; v.cups = v.cups.filter(c => c.t < c.life);
    for (const f of v.fans) f.t++; v.fans = v.fans.filter(f => f.t < f.life);
    for (const f of v.flames) f.t++; v.flames = v.flames.filter(f => f.t < f.life);
    let slow = 0; for (const p of v.pud) { p.t++; if (near(p.x, p.y, p.r)) slow = 0.7; } v.pud = v.pud.filter(p => p.t < p.life);
    let woozy = 0; for (const z of v.mists) { z.t++; if (near(z.x, z.y, z.r)) { woozy = 1; if (z.t % 30 === 0) hit(e, 0.3); } } v.mists = v.mists.filter(z => z.t < z.life);
    if ((slow || woozy) && v.px !== undefined && !(H.act && H.act.kind === 'dodge')) { const k = woozy ? 0.6 : slow; H.x = v.px + (H.x - v.px) * k; H.y = v.py + (H.y - v.py) * k;
      if (woozy) { const nx = H.x + Math.sin(v.t * 0.21) * 1.4, ny = H.y + Math.cos(v.t * 0.17) * 0.7; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } } }
    v.px = H.x; v.py = H.y;
    // 打破酒桶、拿毒酒
    if (H.act && H.act !== v.lastAct) { v.lastAct = H.act; for (const b of v.barrels) if (!b.br && Math.hypot(H.x + H.face * HH() * 0.4 - b.x, (H.y - b.y) * 1.6) < HH() * 0.9) { b.br = 1; b.t = 0; fx(e, N + '_splash', b.x, b.y, { s: HH() * 1.2 / 91 }); v.pud.push({ x: b.x + 10, y: b.y + 8, r: HH() * 0.9, t: 0, life: S(6) }); G.UI.toast('酒桶打破了'); } }
    if (!H.act) v.lastAct = null;
    for (const b of v.barrels) b.t++;
    if (v.jar && !v.poisonHeld) { if (near(v.jar.x, v.jar.y, HH() * 0.8)) { if (++v.jar.p >= S(1)) { v.poisonHeld = 1; v.jar = null; G.UI.toast('拿到神便鬼毒酒——等他喝酒時就換成毒酒'); } } else v.jar.p = Math.max(0, v.jar.p - 2); }
    const hp = e.hp / e.hpMax, ph = enc.diff >= 3 && hp < 0.15 ? 4 : hp < 0.33 ? 3 : hp < 0.66 ? 2 : 1;
    if (ph > v.ph && !e.mv) { v.ph = ph; e.inv = S(2); play(e, 'roar'); fx(e, N + '_wave', e.x, e.y, { s: HH() * 3 / 90 }); SC.shake = 8; G.UI.toast(['', '', '酒吞童子　酒意上頭', '酒吞童子　鬼神大醉', '鬼神　亂舞'][ph]);
      if (ph === 2 && !v.poisonHeld && !v.jar) { const p = SC.randSpot('open', null, [[e.x, e.y], [H.x, H.y]], HH() * 3); if (p) v.jar = { x: p[0], y: p[1], p: 0 }; }
      if (ph === 3) { for (let i = 0; i < 2 && v.reserve > 0; i++) { const live = v.barrels.filter(b => !b.br); if (live.length >= 4) break; const p = SC.randSpot('open', null, v.barrels.map(b => [b.x, b.y]).concat([[e.x, e.y]]), HH() * 2); if (p) { v.barrels.push({ x: p[0], y: p[1], br: 0, t: 0 }); v.reserve--; } } v.cd.ult = S(2.4); }
      if (ph === 4) v.cd.ranbu = S(2.4); enc.cd = S(2.2); return; }
    if (e.mv || e.st === 'hurt') return;
    if (e.open > 0) { if (e.an !== 'stagger' && e.an !== 'idle') play(e, 'idle', true); return; }
    if (enc.cd > 0) { enc.cd -= v.drunkT > 0 ? 1.5 : 1; keep(e); return; }
    const nr = near(e.x, e.y, HH() * 2.2); let k;
    if (v.ph >= 4 && !(v.cd.ranbu > 0)) { k = 'ranbu'; v.cd.ranbu = S(20); }
    else if (v.ph >= 3 && !(v.cd.ult > 0)) { k = 'ult'; v.cd.ult = S(22); }
    else { const L = nr ? ['combo', 'combo', 'drunk', 'toss'] : ['toss', 'drunk', 'drunk'];
      if (v.barrels.some(b => !b.br) && !(v.cd.drink > 0) && v.drunkT <= 0) L.push('drink');
      if (v.ph >= 2) { L.push('mist'); if (v.waves < 2 && v.minions.filter(x => x.st !== 'dead').length < 2 && !(v.cd.summon > 0)) L.push('summon'); }
      k = L[Math.floor(Math.random() * L.length)]; if (k === 'drink') v.cd.drink = S(14); if (k === 'summon') v.cd.summon = S(16); }
    begin(e, k); enc.cd = S(v.ph === 1 ? rnd(1.0, 1.5) : rnd(0.7, 1.1));
  }
  function keep(e) { const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), want = HH() * 1.8;
    if (d > want) { if (e.an !== 'walk') play(e, 'walk', true); walkTo(e, H.x - sgn(H.x - e.x) * want * 0.9, H.y, 1.5); } else if (e.an !== 'idle') play(e, 'idle', true); if (e.an === 'idle') e.face = sgn(H.x - e.x); }

  /* ---------- 繪製 ---------- */
  const prog = (x, y, q) => { ctx.save(); ctx.strokeStyle = '#f3d98a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 9, -1.57, -1.57 + 6.283 * q); ctx.stroke(); ctx.restore(); };
  function drawUnder(enc) { const v = enc.v, u = U(); if (!u) return;
    for (const f of v.fans) { ctx.save(); ctx.translate(f.x, f.y); ctx.scale(1, 1 / 1.6); G.WARNFX.fan(ctx, f, f.r, f.ang - f.half, f.ang + f.half, f.col || '200,150,200'); ctx.restore(); }
    for (const p of v.pud) { const fr = u.act[N + '_puddle'].f[2], a = Math.min(1, p.t / 10, (p.life - p.t) / 20); A.draw(u, fr, p.x, p.y + p.r * 0.2, p.r * 2.2 / fr[2], false, 0.85 * a); }
    for (const z of v.mists) { const a = Math.min(1, z.t / 10, (z.life - z.t) / 15); G.WARNFX.soft(ctx, z.x, z.y, z.r, z.r * 0.45, '220,190,230', 0.3 * a);
      const fr = A.frameAt(Object.assign({}, u.act[N + '_mist'], { loop: true }), z.t * TK); A.draw(u, fr, z.x, z.y, z.r * 2 / 69, false, a * 0.9); }
    for (const b of v.barrels) { const fr = u.act[N + (b.br ? '_barrel_broken' : '_barrel')].f[0]; A.draw(u, fr, b.x, b.y, HH() * 0.75 / 256, false, b.br ? 0.8 : 1); }
    if (v.jar) { A.draw(u, u.act[N + '_poison_jar'].f[0], v.jar.x, v.jar.y, HH() * 0.7 / 256, false, 1); G.WARNFX.mark(ctx, v.jar.x, v.jar.y, HH() * 0.6, HH() * 0.22, '200,140,230', true, null, v.t); if (v.jar.p > 0) prog(v.jar.x, v.jar.y - HH() * 1.0, v.jar.p / S(1)); } }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    for (const c of v.cups) { const q = c.t / c.life, x = c.sx + (c.tx - c.sx) * q, y = c.sy + (c.ty - c.sy) * q - Math.sin(q * Math.PI) * HH() * 1.6; ctx.save(); ctx.translate(x, y - HH() * 0.4); ctx.rotate(q * 9); const f = u.act[N + '_cup'].f[0], k = HH() * 0.5 / 256; ctx.drawImage(u.imgs[f[7]], f[0], f[1], f[2], f[3], -f[2] * k / 2, -f[3] * k / 2, f[2] * k, f[3] * k); ctx.restore(); }
    const ir = u.act[N + '_inferno'];
    for (const f of v.flames) { const fr = A.frameAt(ir, Math.min(559, f.t / f.life * 560)); for (const o of [-0.25, 0, 0.25]) { ctx.save(); ctx.translate(f.x, f.y - HH() * 0.5); ctx.rotate(Math.atan2(Math.sin(f.ang + o) / 1.6, Math.cos(f.ang + o))); ctx.globalAlpha = 0.95; ctx.drawImage(u.imgs[fr[7]], fr[0], fr[1], fr[2], fr[3], 0, -HH() * 0.9, f.r, HH() * 1.8); ctx.restore(); } }
    if (v.poisonHeld) { A.draw(u, u.act[N + '_poison_jar'].f[0], H.x - H.face * 10, H.y - HH() * 1.15, HH() * 0.35 / 256, false, 1); }
    if (v.drunkT > 0 && G.t % 40 < 24) G.txt('醉', e.x + 18, e.y - HH() * e.size * 1.1, 11, '#f3c060', 'center');
    if (e.open > 0 && e.st !== 'dead') G.txt('破綻！', e.x, e.y - HH() * e.size * 1.2, 12, '#ffd76a', 'center'); }

  B.reg('shuten', { fxK: { swing: 1.15, impact: 1.1, poison: 1.3 },   /* r3.582.0：原招特效逐一比對判定範圍後放大 */
    kit: { melee: { an: 'swing', off: 1.0, r: 1.7, part: 'SL1', w: 2.4, P: ['#ff5a18', '#ffe0b0', '#3a1408'], m: 1.0 }, close: { an: 'walk', at: 0.3, max: 3.6 }, burst: { name: '酒吞童子　醉拳連擊！', seq: ['toss', 'toss', '__pause', 'combo'] } },   /* r3.581.0：普攻／近身／爆發 */
    name: '酒吞童子', pid: 'shuten', sub: '大江山之主', unit: 'b_shuten', foes: ['kurooni', 'shirooni', 'kioni', 'midorioni'], hpK: 12, atkK: 1.6, nat: 1, dir: 'right3q', map: ['W_R08_07'],
    actors: [{ id: N, name: '酒吞童子', pid: 'shuten', size: 1.4, moves: [] }], mv: MV, director, drawUnder, drawOver,
    init(enc) { const e = R(enc); const v = enc.v = { ph: 1, cd: { drink: S(5) }, barrels: [], cups: [], pud: [], mists: [], fans: [], flames: [], minions: [], jar: null, poisonHeld: 0, heal: 3, reserve: 2, waves: 0, drunkT: 0, t: 0 };
      for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.6, p = SC.snap(e.x + Math.cos(a) * HH() * 3.4, e.y + Math.sin(a) * HH() * 1.5, 'open', 160); if (p) v.barrels.push({ x: p[0], y: p[1], br: 0, t: 0 }); }
      enc.cd = S(1.2); },
    finish(enc) { const v = enc.v; for (const k of v.minions) if (k.st !== 'dead') { k.st = 'dead'; k.t = 0; } v.pud = []; v.mists = []; v.fans = []; v.flames = []; v.cups = []; },
    onDamage(e, d) { const m = e.mv; if (m && m.k === 'drink' && m.ph === 1) m.dmg += d;
      if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; } });
}));

/* ■ 35_boss_tsuchigumo
 * 說明    : 第九章頭目「土蜘蛛」（第九章頭目地圖 W_R09_07），P3 原圖（面向右）。
 *           ‧ 場上三座燭台：主角攻擊點亮的燭台＝燭火爆開（半徑內燒掉蛛網與卵；土蜘蛛在範圍內受 4% 傷害＋破綻 1.5 秒），燭台 10 秒後重燃。
 *           ‧ 招式：前腳刺擊（二階起連刺兩次）／吐絲縛身（直線，中招定身 1.2 秒）／窟頂落下（爬上窟頂→影子追人 1.6 秒→鎖定 0.6 秒→落下，落地破綻 1.2 秒）／
 *                   蛛網投擲（落點留蛛網 8 秒，網上移動減速 50%）／產卵（二階，3 顆，9 秒孵化成子蜘蛛；打兩下或燭火燒掉）／
 *                   毒牙（二階、地獄以上：撲咬＋中毒 4 秒）／必殺・千絲萬縷（三階：吹熄兩座燭台，4.5 秒後蛛絲罩滿全場；
 *                   點燃剩下那座燭台可燒斷蛛絲並讓牠破綻 4 秒）／無間・子蜘蛛大群・護卵（四階：分三批放卵、只用刺擊護卵；7 秒內全清＝失衡 4 秒）。
 *           ‧ 三階起場上多兩張不會消失的蛛網（不蓋住燭台，可被燭火燒掉）。子蜘蛛同時最多 4 隻，滿額時卵先休眠。
 * 依賴    : 26_boss（G.BOSS.reg／api 與掛勾）、03_actors（spawnOni、hurtHero）、敵人 kogumo（子蜘蛛）。
 */
G.MOD(350, '35_boss_tsuchigumo', (function () {
  'use strict';
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, fx, lane, circle, inLane, hit, walkTo, dashEnd, S, rnd, sgn, begin, TK, HH } = B.api;
  const N = 'tsuchigumo', U = () => A.get('b_tsuchigumo'), R = G.FN.unit0;
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const d2 = G.FN.dist16;
  const MAXKID = 4;
  /* 正面直線：起點身前，長 L、寬 w */
  function front(e, L) { const ang = Math.atan2((H.y - e.y) * 1.6, H.x - e.x); return { x0: e.x + e.face * HH() * 0.5, y0: e.y, x1: e.x + Math.cos(ang) * L, y1: e.y + Math.sin(ang) * L / 1.6 }; }
  const swish = (e, x, y) => fx(e, N + '_leg_swish', x, y - HH() * 0.4, { s: HH() * 1.5 / 176 });
  const MV = {
    /* 前腳刺擊：預兆 0.6s（直線）→ 刺（二階起再刺一次，重新瞄準）→ 收招 0.6s */
    stab: { go(e, m) { m.n = e.enc.v.ph >= 2 ? 2 : 1; m.i = 0; m.t0 = 0; aim(e, m); },
      step(e, m) { const k = m.t - m.t0;
        if (k === S(0.6) - S(0.39)) play(e, 'stab');
        if (k === S(0.6)) { swish(e, m.L.x1 * 0.6 + m.L.x0 * 0.4, m.L.y1 * 0.6 + m.L.y0 * 0.4); if (inLane(m.L.x0, m.L.y0, m.L.x1, m.L.y1, HH() * 0.6)) hit(e, 1.1); }
        if (k === S(0.6) + S(0.45) && ++m.i < m.n) { m.t0 = m.t; aim(e, m); }
        return m.i >= m.n && k > S(0.6) + S(0.6); } },
    /* 吐絲縛身：預兆 0.7s（直線 5 身）→ 蛛絲射出，中招＝傷害＋定身 1.2s → 收招 0.5s */
    spit: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'spit'); m.L = front(e, HH() * 5); lane(m.L.x0, m.L.y0, m.L.x1, m.L.y1, HH() * 0.9, S(0.7), '235,235,220'); },
      step(e, m) { const v = e.enc.v;
        if (m.t === S(0.7)) { { const s9 = Object.assign({ t: 0, life: 22 }, m.L); v.silks.push(s9); if (B.mx) s9.nx = B.mx('web', e, { x: s9.x0, y: s9.y0 - HH() * 0.35, x1: s9.x1, y1: s9.y1 - HH() * 0.35 }); } if (B.inkFx) { const L = m.L; B.inkFx('BD3', (L.x0 + L.x1) / 2, (L.y0 + L.y1) / 2 - HH() * 0.5, Math.hypot(L.x1 - L.x0, L.y1 - L.y0) * 1.1, ['#e8e4d8', '#ffffff', '#2a2620'], { rot: Math.atan2(L.y1 - L.y0, L.x1 - L.x0), life: 520, sy: 0.6, sx0: 0.2, sx1: 1.05 }); }   /* r3.618.0：噴出蛛絲 */ if (inLane(m.L.x0, m.L.y0, m.L.x1, m.L.y1, HH() * 0.5) && hit(e, 0.8)) bind(v, S(1.2)); }
        return m.t > S(1.2); } },
    /* 窟頂落下：爬上窟頂（0.8s，消失、無敵）→ 影子追主角 1.6s → 鎖定 0.6s（落點圈）→ 落下判定 → 落地破綻 1.2s */
    drop: { go(e, m) { play(e, 'climb'); m.ph = 0; },
      step(e, m) { const v = e.enc.v;
        if (m.ph === 0 && m.t >= S(0.78)) { m.ph = 1; m.t0 = m.t; e.hide = 1; e.nobar = 1; v.shadow = { x: e.x, y: e.y, lock: 0 }; return false; }
        if (m.ph === 1) { const s = v.shadow, k = m.t - m.t0;
          if (k < S(1.6)) { const dx = H.x - s.x, dy = H.y - s.y, d = Math.hypot(dx, dy); if (d > 3) { s.x += dx / d * Math.min(d, 4.2); s.y += dy / d * Math.min(d, 4.2) * 0.8; } }
          else if (!s.lock) { s.lock = 1; const p = SC.snap(s.x, s.y, 'walk', 160) || [e.x, e.y]; s.x = p[0]; s.y = p[1]; circle(s.x, s.y, HH() * 1.7, S(0.6), '200,80,60'); }
          if (k >= S(1.6) + S(0.6)) { m.ph = 2; e.x = s.x; e.y = s.y; e.hide = 0; e.nobar = 0; v.shadow = null; e.face = sgn(H.x - e.x) || 1; play(e, 'drop');
            fx(e, N + '_impact', e.x, e.y, { s: HH() * 3 / 256 }); if (B.stompFx) B.stompFx(e.x, e.y, 2.0); SC.shake = 8;   /* r3.618.0：落地地裂 */ if (near(e.x, e.y, HH() * 1.7)) hit(e, 1.4); e.open = S(1.2); m.t0 = m.t; }
          return false; }
        return m.ph === 2 && m.t - m.t0 > S(1.3); },
      stop(e) { e.hide = 0; e.nobar = 0; e.enc.v.shadow = null; } },
    /* 蛛網投擲：預兆 0.9s（落點圈）→ 網球落地：留蛛網 8s，落點中招＝傷害＋定身 0.8s */
    net: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'spit'); m.x = H.x; m.y = H.y; circle(m.x, m.y, HH() * 1.1, S(0.9), '235,235,220'); if (G.SFX) G.SFX.play('b08', { cl: 'elB', x: e.x, y: e.y }); e.enc.v.balls.push({ sx: e.x + e.face * HH() * 0.6, sy: e.y, tx: m.x, ty: m.y, t: 0, life: S(0.9) }); if (B.T5 && B.T5() && B.T5().ep('BD1')) { const T = B.T5(), g0 = G.t, N0 = S(0.9), sx = e.x + e.face * HH() * 0.6, sy = e.y, at = () => { const q = Math.min(1, (G.t - g0) / N0); return [sx + (m.x - sx) * q, sy + (m.y - sy) * q - HH() * (0.6 + 2.2 * q * (1 - q))]; }; T.part('BD1', sx, sy, HH() * 0.9, { life: N0 * 16.7, mode: 'source-over', col: '#f4f0e8', a: 1, at, spin: 0.04 }); } },   /* r3.618.0：網球拋出 */
      step(e, m) { const v = e.enc.v;
        if (m.t === S(0.9)) { fx(e, N + '_web', m.x, m.y, { s: HH() * 2.2 / 256 }); if (B.inkFx) B.inkFx('BD2', m.x, m.y - HH() * 0.1, HH() * 2.4, ['#e8e4d8', '#ffffff', '#2a2620'], { sy: 0.45, life: 8000, fi: 0.02, fp: 6, a: 0.9 });   /* r3.618.0：地上蛛網（留 8 秒） */ addWeb(v, m.x, m.y, S(8)); if (near(m.x, m.y, HH() * 1.1) && hit(e, 0.6)) bind(v, S(0.8)); }
        return m.t > S(1.4); } },
    /* 產卵（二階）：0.5s 時放下 3 顆卵（場上已有 3 顆就不放），9s 後孵化 */
    lay: { go(e, m) { play(e, 'lay'); },
      step(e, m) { if (m.t === S(0.5)) layEggs(e, 3, S(9), 0); return m.t > S(1.1); } },
    /* 毒牙（二階、地獄以上）：預兆 0.5s（短直線）→ 撲咬 0.3s（移動 2 身）→ 中招＝傷害＋中毒 4s → 收招 0.6s */
    bite: { go(e, m) { e.face = sgn(H.x - e.x); const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1; m.dx = dx / d; m.dy = dy / d;
        m.end = dashEnd(e.x, e.y, m.dx, m.dy * 0.7, Math.max(0, Math.min(d - HH() * e.size * 0.8, HH() * 2.6))); lane(e.x, e.y, m.end[0], m.end[1], HH() * 1.0, S(0.5), '170,90,200'); },
      step(e, m) { if (m.t === S(0.5) - S(0.26)) play(e, 'bite');
        if (m.t > S(0.5) && m.t <= S(0.8)) { const q = (m.t - S(0.5)) / S(0.3); e.x += (m.end[0] - e.x) * Math.min(1, q * 1.5); e.y += (m.end[1] - e.y) * Math.min(1, q * 1.5); }
        if (m.t === S(0.8)) { const hx = e.x + e.face * HH() * e.size * 0.7; fx(e, N + '_venom', hx, e.y - HH() * 0.3, { s: HH() * 1.6 / 256 }); if (B.biteFx) { B.biteFx(hx, e.y - HH() * 0.6, HH() * 1.4, e.face, ['#9a5ac8', '#f0dcff', '#1e0e2a']); B.fxNew('tsuchigumo_venom', hx, e.y, HH() * SC.depth(e.y) * 1.6, 1); }   /* r3.618.0：毒牙咬＋毒池 */ if (near(hx, e.y, HH() * 0.9) && hit(e, 1.2)) { e.enc.v.venom = S(4); G.UI.toast('中毒了！'); } }
        return m.t > S(1.4); } },
    /* 必殺・千絲萬縷（三階）：吹熄燭台只留 1 座 → 蛛絲由本體往外罩滿全場 4.5s → 結繭（全場傷害＋定身 1.5s）；
       期間點燃剩下的燭台＝燒斷蛛絲、破綻 4s＋受 6% 傷害 */
    ult: { go(e, m) { const v = e.enc.v; play(e, 'ultimate'); G.UI.banner('必殺・千絲萬縷', '點燃剩下的燭台！');
        const lit = v.candles.filter(c => c.lit); const keep = lit.sort((p, q) => d2(q, e) - d2(p, e))[0] || v.candles[0];
        for (const c of v.candles) { if (c !== keep) { c.lit = 0; c.re = S(14); } } keep.lit = 1; keep.re = 0; keep.hint = 1;
        v.webs = v.webs.filter(w => d2(w, keep) > HH() * 1.4 + w.r);   // 不讓蛛網封死唯一的燭台
        v.ult = { x: e.x, y: e.y, t: 0, life: S(4.5), c: keep }; },
      step(e, m) { const v = e.enc.v;
        if (m.t === S(0.8)) play(e, 'spit');
        if (!v.ult) { if (!m.burnt) { m.burnt = 1; m.t0 = m.t; } return m.t - m.t0 > S(1.0); }
        if (v.ult && m.t % 8 === 0 && B.inkFx) { const a = Math.random() * 6.283, r = HH() * (2 + m.t / S(4.5) * 5); B.inkFx('BD3', e.x + Math.cos(a) * r / 2, e.y + Math.sin(a) * r * 0.25 - HH() * 0.5, r, ['#e8e4d8', '#ffffff', '#2a2620'], { rot: Math.atan2(Math.sin(a) * 0.5, Math.cos(a)), life: 1600, sy: 0.6, sx0: 0.1, sx1: 1, a: 0.85 }); if (m.t % 32 === 0) B.inkFx('BD2', e.x + Math.cos(a) * r * 0.8, e.y + Math.sin(a) * r * 0.3, HH() * 2.2, ['#e8e4d8', '#ffffff', '#2a2620'], { sy: 0.45, life: 2600, a: 0.8 }); }   /* r3.618.0：蛛絲往外罩滿 */
        if (m.t >= S(4.5)) { const u = v.ult; v.ult = null; fx(e, N + '_cocoon', H.x, H.y, { s: HH() * 1.8 / 256 }); if (B.inkFx) { B.inkFx('BD1', H.x, H.y - HH() * 0.6, HH() * 1.6, ['#e8e4d8', '#ffffff', '#2a2620'], { life: 1500, grow: -0.2 }); B.inkFx('BD2', H.x, H.y - HH() * 0.5, HH() * 2.0, ['#e8e4d8', '#ffffff', '#2a2620'], { life: 1200 }); }   /* 結繭 */ if (hit(e, 2.0)) bind(v, S(1.5), 1); u.c.hint = 0; m.t0 = m.t; m.burnt = 1; return false; }
        return false; },
      stop(e) { const v = e.enc.v; if (v.ult) { v.ult.c.hint = 0; v.ult = null; } } },
    /* 無間・子蜘蛛大群・護卵（四階）：分三批放卵（每 1.2s 一顆，7s 孵化）→ 護卵 8s（只用刺擊）；卵在孵化前全清＝失衡 4s */
    swarm: { go(e, m) { play(e, 'guard'); G.UI.banner('子蜘蛛大群', '趁孵化前把卵全部清掉！'); e.enc.v.swarm = { eggs: [], t: 0 }; },
      step(e, m) { const v = e.enc.v; for (let i = 0; i < 3; i++) if (m.t === S(0.4 + i * 1.2)) { if (i) play(e, 'lay'); v.swarm.eggs.push(...layEggs(e, 1, S(7), 1)); }
        if (m.t === S(3.0)) v.guard = S(8);
        return m.t > S(3.2); } }
  };
  function aim(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'guard'); m.L = front(e, HH() * e.size * 1.9); lane(m.L.x0, m.L.y0, m.L.x1, m.L.y1, HH() * 1.0, S(0.6)); }
  function bind(v, t, cocoon) { v.bind = Math.max(v.bind, t); v.cocoon = cocoon ? t : 0; G.UI.toast(cocoon ? '被蛛絲結成繭了！' : '被蛛絲纏住了！'); }
  function addWeb(v, x, y, life) { const tmp = v.webs.filter(w => w.life < 1e8); if (tmp.length >= 5) v.webs.splice(v.webs.indexOf(tmp[0]), 1); v.webs.push({ x, y, r: HH() * 1.1, t: 0, life }); }
  function layEggs(e, n, hatch, sw) { const v = e.enc.v, out = [];
    for (let i = 0; i < n; i++) { if (v.eggs.filter(g => !g.dead).length >= 3 + (sw ? 3 : 0)) break;
      const a = Math.random() * 6.283, p = SC.snap(e.x + Math.cos(a) * HH() * 2.2, e.y + Math.sin(a) * HH() * 1.0, 'open', 160); if (!p) continue;
      const g = { x: p[0], y: p[1], hp: 2, t: 0, hatch, dead: 0, sw }; v.eggs.push(g); out.push(g); fx(e, N + '_egg_break', g.x, g.y - HH() * 0.2, { s: HH() * 0.9 / 256 }); }
    return out; }
  function killEgg(e, g, why) { g.dead = 1; g.t = 0; fx(e, N + '_egg_break', g.x, g.y - HH() * 0.25, { s: HH() * 1.4 / 256 }); if (why) G.UI.toast(why); }
  /* 燭火爆開：燒卵、燒網、燒土蜘蛛 */
  function ignite(e, c) { const v = e.enc.v, r = HH() * 1.9; c.lit = 0; c.re = S(10); c.hint = 0; v.burst.push({ x: c.x, y: c.y, r, t: 0, life: S(1.0) }); SC.shake = 5;
    let n = 0; for (const g of v.eggs) if (!g.dead && d2(g, c) < r) { killEgg(e, g); n++; }
    const w0 = v.webs.length; v.webs = v.webs.filter(w => d2(w, c) > r * 0.8 + w.r * 0.5);
    if (v.ult && v.ult.c === c) { v.ult = null; G.UI.banner('燒斷蛛絲', '土蜘蛛露出破綻！'); hurtBoss(e, 0.06); e.open = S(4); play(e, 'stagger'); return; }
    if (!e.hide && d2(e, c) < r + HH() * 0.6) { hurtBoss(e, 0.04); e.open = Math.max(e.open || 0, S(1.5)); G.UI.toast('燭火燒到土蜘蛛了！'); }
    else G.UI.toast(n ? '燒掉了 ' + n + ' 顆卵' : w0 > v.webs.length ? '燒掉了蛛網' : '燭火爆開'); }
  function hurtBoss(e, k) { const d = Math.round(e.hpMax * k); e.hp = Math.max(1, e.hp - d); e.flash = 12; G.NUMS.push({ x: e.x, y: e.y - HH() * 1.4, v: d, crit: true, t: 0 }); }

  function director(enc) {
    const e = R(enc), v = enc.v; if (!e || e.st === 'dead') return;
    v.t++; if (e.inv > 0) e.inv--; if (e.open > 0) e.open--; if (v.guard > 0) v.guard--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
    for (const b of v.balls) b.t++; v.balls = v.balls.filter(b => b.t < b.life);
    for (const s of v.silks) s.t++; v.silks = v.silks.filter(s => s.t < s.life);
    for (const b of v.burst) b.t++; v.burst = v.burst.filter(b => b.t < b.life);
    for (const w of v.webs) w.t++; v.webs = v.webs.filter(w => w.t < w.life);
    if (v.ult) v.ult.t++;
    // 燭台重燃
    for (const c of v.candles) if (!c.lit && c.re > 0 && --c.re <= 0) c.lit = 1;
    // 卵：孵化／休眠
    v.kids = v.kids.filter(k => k.st !== 'dead');
    for (const g of v.eggs) { g.t++; if (g.dead) continue;
      if (g.t >= g.hatch) { if (v.kids.length < MAXKID) { g.dead = 2; g.t = 0; const k = G.spawnOni(g.x, g.y, 6, Math.max(1, e.lv - 4), 'kogumo'); if (k) v.kids.push(k); } else g.t = g.hatch - 1; } }
    v.eggs = v.eggs.filter(g => !g.dead || g.t < 50);
    if (v.swarm) { const L = v.swarm.eggs; if (L.length === 3 && L.every(g => g.dead)) { const ok = L.every(g => g.dead === 1); v.swarm = null; v.guard = 0;
        if (ok) { e.open = S(4); if (e.mv) B.api.end(e); play(e, 'stagger'); G.UI.banner('清卵成功', '土蜘蛛失去平衡！'); } } }
    // 主角：定身／蛛網減速／中毒
    if (v.bind > 0) v.bind--; if (v.cocoon > 0) v.cocoon--;
    if (v.venom > 0 && --v.venom % 30 === 0) hit(e, 0.15);
    const inWeb = v.webs.some(w => near(w.x, w.y, w.r)), dodge = H.act && (H.act.kind === 'dodge' || H.act.kind === 'dash');
    if (v.px !== undefined && (v.bind > 0 || (inWeb && !dodge))) { const k = v.bind > 0 ? 0 : 0.5; H.x = v.px + (H.x - v.px) * k; H.y = v.py + (H.y - v.py) * k; }
    v.px = H.x; v.py = H.y;
    // 主角出手：打卵（兩下）、點燭台
    if (H.act && H.act !== v.lastAct && /atk|skill|ult/.test(H.act.kind)) { v.lastAct = H.act; const hx = H.x + H.face * HH() * 0.4;
      for (const g of v.eggs) if (!g.dead && Math.hypot(hx - g.x, (H.y - g.y) * 1.6) < HH() * 0.95) { g.hp--; g.flash = 8; if (g.hp <= 0) killEgg(e, g); }
      for (const c of v.candles) if (c.lit && Math.hypot(hx - c.x, (H.y - c.y) * 1.6) < HH() * 0.9) ignite(e, c); }
    if (!H.act) v.lastAct = null;
    for (const g of v.eggs) if (g.flash > 0) g.flash--;
    // 階段
    const hp = e.hp / e.hpMax, ph = enc.diff >= 3 && hp < 0.15 ? 4 : hp < 0.33 ? 3 : hp < 0.66 ? 2 : 1;
    if (ph > v.ph && !e.mv) { v.ph = ph; e.inv = S(1.5); play(e, 'guard'); SC.shake = 6; G.UI.toast(['', '', '土蜘蛛　開始產卵', '土蜘蛛　窟中結網', '子蜘蛛　大群'][ph]);
      if (ph === 2) v.cd.lay = S(1.5);
      if (ph === 3) { for (let i = 0; i < 2; i++) { const p = SC.randSpot('open', null, v.candles.map(c => [c.x, c.y]).concat([[e.x, e.y], [H.x, H.y]]), HH() * 2.6); if (p) v.webs.push({ x: p[0], y: p[1], r: HH() * 1.3, t: 0, life: 1e9 }); } v.cd.ult = S(2.4); }
      if (ph === 4) v.cd.swarm = S(2.0); enc.cd = S(2.0); return; }
    if (e.mv || e.st === 'hurt') return;
    if (e.open > 0) { if (e.an !== 'stagger' && e.an !== 'idle' && e.an !== 'drop') play(e, 'idle', true); return; }
    if (enc.cd > 0) { enc.cd--; keep(e); return; }
    const nr = near(e.x, e.y, HH() * 3.2); let k;
    if (v.guard > 0) { if (!nr) { keep(e); return; } k = 'stab'; }
    else if (v.ph >= 4 && !(v.cd.swarm > 0) && !v.swarm) { k = 'swarm'; v.cd.swarm = S(24); }
    else if (v.ph >= 3 && !(v.cd.ult > 0)) { k = 'ult'; v.cd.ult = S(22); }
    else { const L = nr ? ['stab', 'stab', 'spit', 'net'] : ['spit', 'net', 'spit'];
      if (!(v.cd.drop > 0)) L.push('drop');
      if (v.ph >= 2) { if (!(v.cd.lay > 0) && v.eggs.filter(g => !g.dead).length < 3) L.push('lay', 'lay'); if (enc.diff >= 2 && nr) L.push('bite'); }
      k = L[Math.floor(Math.random() * L.length)]; if (k === 'drop') v.cd.drop = S(9); if (k === 'lay') v.cd.lay = S(15); }
    begin(e, k); enc.cd = S(v.ph === 1 ? rnd(1.0, 1.5) : rnd(0.7, 1.1));
  }
  function keep(e) { const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), want = HH() * 2.6;
    if (d > want) { if (e.an !== 'walk') play(e, 'walk', true); walkTo(e, H.x - sgn(H.x - e.x) * want * 0.9, H.y, 1.6); } else if (e.an !== 'idle') play(e, 'idle', true); if (e.an === 'idle') e.face = sgn(H.x - e.x) || e.face; }

  /* ---------- 繪製 ---------- */
  function flat(u, fr, x, y, w, a) { const im = u.imgs[fr[7]]; if (!im) return; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(1, 0.45); const k = w / fr[2]; ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], -fr[2] * k / 2, -fr[3] * k / 2, fr[2] * k, fr[3] * k); ctx.restore(); }
  function drawUnder(enc) { const v = enc.v, u = U(); if (!u) return;
    const web = u.act[N + '_web'].f[2];
    for (const w of v.webs) flat(u, web, w.x, w.y, w.r * 2.3, Math.min(0.85, w.t / 10, (w.life - w.t) / 20));
    if (v.ult) { const q = v.ult.t / v.ult.life, r = HH() * 9 * q; G.WARNFX.soft(ctx, v.ult.x, v.ult.y, r, r * 0.42, '240,238,225', 0.14 + 0.2 * q); G.WARNFX.ring(ctx, v.ult.x, v.ult.y, r, r * 0.42, '250,250,240', 0.7, 1.6); }
    if (v.shadow) { const s = v.shadow, k = s.lock ? 1 : 0.8; G.WARNFX.soft(ctx, s.x, s.y, HH() * 1.5 * k, HH() * 0.55 * k, '20,10,10', s.lock ? 0.6 : 0.42); }
    for (const c of v.candles) { A.draw(u, u.act[N + (c.lit ? '_candle_lit' : '_candle')].f[0], c.x, c.y, HH() * 1.4 / 256, false, 1);
      if (c.hint && c.lit) { G.WARNFX.mark(ctx, c.x, c.y, HH() * 0.7, HH() * 0.26, '255,200,90', true, null, v.t); }
      if (!c.lit && c.re > 0) { ctx.save(); ctx.strokeStyle = 'rgba(255,200,120,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(c.x, c.y - HH() * 1.6, 7, -1.57, -1.57 + 6.283 * (1 - c.re / S(10))); ctx.stroke(); ctx.restore(); } }
    for (const g of v.eggs) { const n = g.dead ? '_egg_open' : g.t > g.hatch - S(3) ? '_egg_cracked' : '_egg', a = g.dead ? Math.max(0, 1 - g.t / 50) : 1;
      if (g.dead === 1) continue; A.draw(u, u.act[N + n].f[0], g.x, g.y, HH() * 0.95 / 256, false, a);
      if (g.flash > 0) { G.WARNFX.soft(ctx, g.x, g.y - HH() * 0.45, HH() * 0.42, HH() * 0.52, '255,255,255', 0.5); }
      if (!g.dead) { const q = g.t / g.hatch; ctx.save(); ctx.strokeStyle = q > 0.66 ? 'rgba(240,80,60,.9)' : 'rgba(240,220,160,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(g.x, g.y, HH() * 0.55, HH() * 0.2, 0, -1.57, -1.57 + 6.283 * q); ctx.stroke(); ctx.restore(); } } }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    const ball = u.act[N + '_net_ball'].f[0];
    for (const b of v.balls) { const q = b.t / b.life, x = b.sx + (b.tx - b.sx) * q, y = b.sy + (b.ty - b.sy) * q - Math.sin(q * Math.PI) * HH() * 1.8; A.draw(u, ball, x, y, HH() * (0.35 + 0.25 * q) / 256, false, 1); }
    const sk = u.act[N + '_silk'];
    for (const s of v.silks) { if (s.nx) continue; const fr = A.frameAt(sk, s.t / s.life * 520), L = Math.hypot(s.x1 - s.x0, s.y1 - s.y0); ctx.save(); ctx.translate(s.x0, s.y0 - HH() * 0.35); ctx.rotate(Math.atan2(s.y1 - s.y0, s.x1 - s.x0)); ctx.drawImage(u.imgs[fr[7]], fr[0], fr[1], fr[2], fr[3], 0, -HH() * 0.25, L, HH() * 0.5); ctx.restore(); }
    const fl = u.act[N + '_flame'];
    for (const b of v.burst) { const fr = A.frameAt(fl, b.t * TK * 1.6); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, q = Math.min(1, b.t / 12), x = b.x + Math.cos(a) * b.r * 0.7 * q, y = b.y + Math.sin(a) * b.r * 0.3 * q; A.draw(u, fr, x, y, HH() * 0.9 / 256, false, 1 - b.t / b.life); } }
    if (v.bind > 0) { if (v.cocoon > 0) { const fr = u.act[N + '_cocoon'].f[2]; A.draw(u, fr, H.x, H.y + HH() * 0.2, HH() * 1.3 / 256, false, 0.85); }
      else { const fr = u.act[N + '_web'].f[1]; A.draw(u, fr, H.x, H.y - HH() * 0.35, HH() * 1.0 / 256, false, 0.8); } }
    if (v.venom > 0 && G.t % 30 < 18) G.txt('毒', H.x + 14, H.y - HH() * 1.3, 11, '#c890f0', 'center');
    if (e.open > 0 && e.st !== 'dead' && !e.hide) G.txt('破綻！', e.x, e.y - HH() * e.size * 1.25, 12, '#ffd76a', 'center'); }

  B.reg('tsuchigumo', { fxK: { leg_swish: 1.5, web: 1.5, egg_break: 2.0, venom: 1.6 },   /* r3.582.0：原招特效逐一比對判定範圍後放大 */
    kit: { melee: { an: 'stab', off: 1.1, r: 1.6, part: 'TH1', w: 1.8, P: ['#a24bff', '#f3dcff', '#24143a'], m: 0.9 }, close: { an: 'walk', at: 0.28, max: 3.6 }, burst: { name: '土蜘蛛　蛛網圍困！', seq: ['net', 'net', 'stab'] } },   /* r3.581.0：普攻／近身／爆發 */
    name: '土蜘蛛', sub: '蛛窟之母', unit: 'b_tsuchigumo', foes: ['kogumo'], hpK: 12, atkK: 1.6, nat: 1, dir: 'right3q', map: ['W_R09_07'],
    actors: [{ id: N, name: '土蜘蛛', size: 1.45, moves: [] }], mv: MV, director, drawUnder, drawOver, drawSelf: e => !!e.hide,
    init(enc) { const e = R(enc); const v = enc.v = { ph: 1, cd: { drop: S(4) }, candles: [], webs: [], eggs: [], kids: [], balls: [], silks: [], burst: [], shadow: null, ult: null, swarm: null, guard: 0, bind: 0, cocoon: 0, venom: 0, t: 0 };
      for (let i = 0; i < 3; i++) { const a = i * 2.094 - 1.571, p = SC.snap(e.x - HH() * 1.0 + Math.cos(a) * HH() * 3.6, e.y + Math.sin(a) * HH() * 1.7, 'open', 160); if (p) v.candles.push({ x: p[0], y: p[1], lit: 1, re: 0, hint: 0 }); }
      enc.cd = S(1.2); },
    finish(enc) { const v = enc.v; for (const k of v.kids) if (k.st !== 'dead') { k.st = 'dead'; k.t = 0; } v.eggs = []; v.webs = []; v.balls = []; v.silks = []; v.ult = null; v.shadow = null; v.bind = 0; v.venom = 0; },
    preDamage(e) { return !!e.hide; },
    onDamage(e) { if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; } });
}));

/* ■ 36_boss_watatsumi
 * 說明    : 第十章頭目「綿津見大神」（第十章頭目地圖 W_R10_07），P3 原圖（面向右）。
 *           ‧ 場上三座高台：漲潮、大海嘯時站在高台上就安全；渦潮進不了高台。
 *           ‧ 招式：三叉戟突刺（直線突進）／龍尾橫掃（周身圈）／水柱（追主角落 3 根）／渦潮（緩慢追人、吸人；二階困難以上 2 個）／
 *                   漲潮（二階：2 秒預警後淹水 4 秒，不在高台＝減速＋持續傷害）／海蛇召喚（二階，同時最多 2 隻）／
 *                   水龍彈（二階、地獄以上：3 發追蹤彈）／必殺・大海嘯（三階：3 秒預警，海嘯橫掃全場，只有高台安全；之後破綻 2.5 秒）／
 *                   無間・海神之怒・三潮換位（四階：三波，每波標記一座高台 2 秒後水柱轟下，同時漲潮；要換到另外兩座之一。三波全躲＝破綻 5 秒，否則 3 秒）。
 * 依賴    : 26_boss（G.BOSS.reg／api 與掛勾）、03_actors（spawnOni、hurtHero）、敵人 mizuchi（海蛇）。
 */
G.MOD(360, '36_boss_watatsumi', (function () {
  'use strict';
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, fx, lane, circle, inLane, hit, walkTo, dashEnd, S, rnd, sgn, begin, TK, HH } = B.api;
  const N = 'watatsumi', U = () => A.get('b_watatsumi'), R = G.FN.unit0;
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const onPlat = v => v.plats.find(p => near(p.x, p.y, p.r));
  function knock(e, px) { for (let i = 0; i < 6; i++) { const nx = H.x + sgn(H.x - e.x) * px / 6; if (SC.walkable(nx, H.y)) H.x = nx; } }
  const MV = {
    /* 三叉戟突刺：預兆 0.7s（直線 4 身）→ 突進 0.2s（判定）→ 收招 0.6s */
    thrust: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'idle', true); const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1; m.dx = dx / d; m.dy = dy / d;
        m.end = dashEnd(e.x, e.y, m.dx, m.dy * 0.7, HH() * 2.6); m.x0 = e.x; m.y0 = e.y; m.L = [e.x, e.y, e.x + m.dx * HH() * 4, e.y + m.dy * HH() * 4 * 0.7]; lane(...m.L, HH() * 1.0, S(0.7)); },
      step(e, m) { if (m.t === S(0.7) - S(0.39)) play(e, 'thrust');
        if (m.t > S(0.7) && m.t <= S(0.9)) { const q = (m.t - S(0.7)) / S(0.2); e.x = m.x0 + (m.end[0] - m.x0) * q; e.y = m.y0 + (m.end[1] - m.y0) * q; }
        if (m.t === S(0.8)) { fx(e, N + '_thrust_wake', e.x + e.face * HH() * 0.8, e.y - HH() * 0.5, { s: HH() * 2.2 / 207 }); if (inLane(...m.L, HH() * 0.6)) hit(e, 1.2); }
        return m.t > S(0.9) + S(0.6); } },
    /* 龍尾橫掃：預兆 0.6s（周身圈）→ 掃（判定＋擊退）→ 收招 0.6s */
    sweep: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'idle', true); circle(e.x, e.y, HH() * 2.3, S(0.6)); },
      step(e, m) { if (m.t === S(0.6) - S(0.39)) play(e, 'sweep');
        if (m.t === S(0.6)) { fx(e, N + '_tail_wave', e.x + e.face * HH() * 0.6, e.y, { s: HH() * 2.6 / 256 }); if (near(e.x, e.y, HH() * 2.3) && hit(e, 1.1)) knock(e, HH() * 0.7); }
        return m.t > S(1.2); } },
    /* 水柱：每 0.5s 在主角位置標一根（預兆 0.9s）→ 共 3 根 */
    pillars: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'tide'); m.p = []; },
      step(e, m) { for (let i = 0; i < 3; i++) { if (m.t === S(0.2 + i * 0.5)) { m.p[i] = [H.x, H.y]; circle(H.x, H.y, HH() * 0.9, S(0.9), '80,160,230'); }
          if (m.t === S(1.1 + i * 0.5)) { const [x, y] = m.p[i]; if (!(B.fxNew && B.fxNew('watatsumi_pillar', x, y, HH() * G.SC.depth(y) * 2.4, 1))) fx(e, N + '_pillar', x, y, { s: HH() * 1.6 / 256 }); if (B.inkFx) { B.inkFx('P3_4', x, y - HH() * 0.3, HH() * 1.6, ['#3f9be0', '#e2f5ff', '#1b384a'], { life: 520, grow: 0.25 }); B.impactFx(x, y, 0.9, ['#3f9be0', '#e2f5ff', '#1b384a']); }   /* r3.619.0：水柱噴發 */ if (near(x, y, HH() * 0.9)) hit(e, 1.1); } }
        return m.t > S(2.4); } },
    /* 渦潮：放出渦潮（二階困難以上 2 個）→ 5s 緩慢追人、吸人、每 0.5s 傷害；進不了高台 */
    whirl: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'whirl'); },
      step(e, m) { if (m.t === S(0.45)) { const v = e.enc.v, n = v.ph >= 2 && e.enc.diff >= 1 ? 2 : 1;
          for (let i = 0; i < n; i++) { const x = (e.x + H.x) / 2 + (i ? 1 : n > 1 ? -1 : 0) * HH() * 1.4, y = (e.y + H.y) / 2 + (i ? 30 : n > 1 ? -30 : 0); v.whirls.push({ x, y, r: HH() * 1.1, t: 0, life: S(5) }); } }
        return m.t > S(1.0); } },
    /* 漲潮（二階）：2s 預警（水位上升）→ 淹水 4s */
    flood: { go(e, m) { play(e, 'tide'); G.UI.toast('漲潮了——站上高台！'); e.enc.v.tide = { t: 0, warn: S(2), life: S(6) }; },
      step(e, m) { return m.t > S(1.0); } },
    /* 海蛇召喚（二階，最多 3 波，同時最多 2 隻） */
    summon: { go(e, m) { play(e, 'summon'); },
      step(e, m) { if (m.t === S(0.5)) { const v = e.enc.v; v.kids = v.kids.filter(k => k.st !== 'dead'); v.waves++; fx(e, N + '_summon_ring', e.x, e.y, { s: HH() * 3 / 256 });
          for (let i = 0; i < 2 - v.kids.length; i++) { const p = SC.snap(e.x + (i ? 1 : -1) * HH() * 1.8, e.y + (i ? 30 : -30), 'open', 200) || [e.x, e.y]; const k = G.spawnOni(p[0], p[1], 20, Math.max(1, e.lv - 4), 'mizuchi'); if (k) v.kids.push(k); } }
        return m.t > S(1.0); } },
    /* 水龍彈（二階、地獄以上）：0.5／0.9／1.3s 各放 1 發追蹤彈，追 1.6s */
    dragon: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'dragon'); },
      step(e, m) { for (let i = 0; i < 3; i++) if (m.t === S(0.5 + i * 0.4)) { const a = Math.atan2(H.y - e.y, H.x - e.x) + (i - 1) * 0.6; e.enc.v.bolts.push({ x: e.x + e.face * HH() * 0.6, y: e.y - HH() * 0.6, a, t: 0, life: S(1.6), e }); }
        return m.t > S(1.8); } },
    /* 必殺・大海嘯（三階）：3s 預警（全場橫線）→ 海嘯 1.2s 由一側橫掃全場，不在高台＝重擊＋擊退 → 回氣破綻 2.5s */
    ult: { go(e, m) { play(e, 'ultimate'); G.UI.banner('必殺・大海嘯', '站上高台！'); const v = e.enc.v; m.side = H.x > e.x ? -1 : 1; m.cx = e.x; m.cy = e.y;
        v.wave = { t: 0, warn: S(3), life: S(4.2), side: m.side, x0: e.x + m.side * HH() * 8, x1: e.x - m.side * HH() * 8, y: e.y }; },
      step(e, m) { const v = e.enc.v;
        if (m.t === S(3)) play(e, 'tide');
        if (m.t > S(3) && v.wave && !m.hit) { const q = (m.t - S(3)) / S(1.2), wx = v.wave.x0 + (v.wave.x1 - v.wave.x0) * q;
          if (Math.abs(H.x - wx) < HH() * 1.0) { m.hit = 1; if (!onPlat(v) && hit(e, 2.2)) knock(e, HH() * 1.2); } }
        if (m.t === S(4.2)) { play(e, 'recover'); e.open = S(2.5); }
        return m.t > S(4.4); },
      stop(e) { e.enc.v.wave = null; } },
    /* 無間・海神之怒・三潮換位（四階）：三波，每波標記主角最近的高台 2s → 水柱轟下＋淹水；站另外兩座＝成功 */
    wrath: { go(e, m) { play(e, 'tide'); G.UI.banner('海神之怒', '被標記的高台會被水柱擊中——換台！'); m.i = 0; m.ok = 0; m.t0 = 0; mark(e, m); },
      step(e, m) { const v = e.enc.v, k = m.t - m.t0;
        if (k === S(2.0)) { const p = v.doom; fx(e, N + '_pillar', p.x, p.y, { s: HH() * 2.4 / 256 }); SC.shake = 5; const st = onPlat(v);
          if (st && st !== p) m.ok++; else hit(e, 1.4); v.doom = null; }
        if (k === S(2.6)) { if (++m.i < 3) { m.t0 = m.t; mark(e, m); } else { play(e, 'recover'); e.open = S(m.ok >= 3 ? 5 : 3); G.UI.toast(m.ok >= 3 ? '三潮全躲過——海神露出長破綻！' : '海神收戟'); m.end = m.t; } }
        return m.end && m.t - m.end > S(0.6); },
      stop(e) { e.enc.v.doom = null; } }
  };
  function mark(e, m) { const v = e.enc.v; const p = v.plats.slice().sort((a, b) => Math.hypot(H.x - a.x, H.y - a.y) - Math.hypot(H.x - b.x, H.y - b.y))[0];
    v.doom = p; p.dt = 0; v.tide = { t: 0, warn: S(1.6), life: S(2.6) }; if (m.i) play(e, 'tide'); }   // 標記後 1.6s 才淹水：留換台時間

  function director(enc) {
    const e = R(enc), v = enc.v; if (!e || e.st === 'dead') return;
    v.t++; if (e.inv > 0) e.inv--; if (e.open > 0) e.open--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
    if (v.doom) v.doom.dt++;
    if (v.wave) { v.wave.t++; const W = v.wave; if (W.t >= W.warn && W.t % 4 === 0 && B.inkFx) { const q = (W.t - W.warn) / (W.life - W.warn), wx = W.x0 + (W.x1 - W.x0) * q; for (let i = -2; i <= 2; i++) B.inkFx('P3_4', wx - W.side * HH() * 0.6, W.y + i * 45 + 30, HH() * 1.6, ['#3f9be0', '#e2f5ff', '#1b384a'], { life: 500, grow: 0.3, a: 0.85 }); SC.shake = Math.max(SC.shake || 0, 4); }   /* r3.619.0：海嘯浪頭濺水＋震動 */ if (v.wave.t > v.wave.life) v.wave = null; }
    // 渦潮：追人、吸人、傷害；不進高台
    for (const w of v.whirls) { w.t++; const dx = H.x - w.x, dy = H.y - w.y, d = Math.hypot(dx, dy) || 1, nx = w.x + dx / d * 0.9, ny = w.y + dy / d * 0.6;
      if (!v.plats.some(p => Math.hypot(nx - p.x, (ny - p.y) * 1.6) < p.r + w.r * 0.6) && SC.walkable(nx, ny)) { w.x = nx; w.y = ny; }
      if (near(w.x, w.y, w.r * 1.5) && !(H.act && H.act.kind === 'dodge')) { const px = H.x - dx / d * 0.7, py = H.y - dy / d * 0.45; if (SC.walkable(px, py)) { H.x = px; H.y = py; } }
      if (w.t % 30 === 0 && near(w.x, w.y, w.r)) hit(e, 0.3); }
    v.whirls = v.whirls.filter(w => w.t < w.life);
    // 水龍彈
    for (const b of v.bolts) { if (b.t % 4 === 0 && B.inkFx) B.inkFx('P3_6', b.x - Math.cos(b.a) * HH() * 0.5, b.y, HH() * 1.0, ['#3f9be0', '#e2f5ff', '#1b384a'], { rot: b.a, life: 360, a: 0.8, sy: 0.7 });   /* r3.619.0：水龍拖出浪花 */ b.t++; const want = Math.atan2(H.y - HH() * 0.4 - b.y, H.x - b.x); let da = Math.atan2(Math.sin(want - b.a), Math.cos(want - b.a)); b.a += Math.max(-0.045, Math.min(0.045, da));
      b.x += Math.cos(b.a) * 4.6; b.y += Math.sin(b.a) * 4.6 * 0.7; if (Math.hypot(H.x - b.x, (H.y - HH() * 0.4 - b.y) * 1.4) < HH() * 0.5) { b.t = b.life; if (hit(e, 1.0)) fx(e, N + '_dragon_trail', b.x, b.y, { s: HH() * 1.4 / 256 }); } }
    v.bolts = v.bolts.filter(b => b.t < b.life);
    // 漲潮
    if (v.tide) { const T = v.tide; T.t++; if (T.t >= T.life) v.tide = null;
      else if (T.t >= T.warn && !onPlat(v)) { if (v.px !== undefined && !(H.act && H.act.kind === 'dodge')) { H.x = v.px + (H.x - v.px) * 0.6; H.y = v.py + (H.y - v.py) * 0.6; } if (T.t % 30 === 0) hit(e, 0.35); } }
    v.px = H.x; v.py = H.y;
    const hp = e.hp / e.hpMax, ph = enc.diff >= 3 && hp < 0.15 ? 4 : hp < 0.33 ? 3 : hp < 0.66 ? 2 : 1;
    if (ph > v.ph && !e.mv) { v.ph = ph; e.inv = S(1.5); play(e, 'summon'); fx(e, N + '_summon_ring', e.x, e.y, { s: HH() * 3 / 256 }); SC.shake = 6; G.UI.toast(['', '', '海神　潮汐湧動', '海神　怒濤將至', '海神之怒'][ph]);
      if (ph === 2) v.cd.flood = S(2); if (ph === 3) v.cd.ult = S(2.4); if (ph === 4) v.cd.wrath = S(2.0); enc.cd = S(2.0); return; }
    if (e.mv || e.st === 'hurt') return;
    if (e.open > 0) { if (e.an !== 'recover' && e.an !== 'idle') play(e, 'idle', true); return; }
    if (enc.cd > 0) { enc.cd--; keep(e); return; }
    const nr = near(e.x, e.y, HH() * 2.6); let k;
    if (v.ph >= 4 && !(v.cd.wrath > 0)) { k = 'wrath'; v.cd.wrath = S(24); }
    else if (v.ph >= 3 && !(v.cd.ult > 0)) { k = 'ult'; v.cd.ult = S(22); }
    else { const L = nr ? ['thrust', 'sweep', 'sweep', 'pillars', 'whirl'] : ['thrust', 'thrust', 'pillars', 'whirl'];
      if (v.whirls.length) L.splice(L.indexOf('whirl'), 1);
      if (v.ph >= 2) { if (!(v.cd.flood > 0) && !v.tide) L.push('flood', 'flood'); if (v.waves < 3 && v.kids.filter(x => x.st !== 'dead').length < 2 && !(v.cd.summon > 0)) L.push('summon'); if (enc.diff >= 2) L.push('dragon'); }
      k = L[Math.floor(Math.random() * L.length)]; if (k === 'flood') v.cd.flood = S(16); if (k === 'summon') v.cd.summon = S(18); }
    begin(e, k); enc.cd = S(v.ph === 1 ? rnd(1.0, 1.5) : rnd(0.7, 1.1));
  }
  function keep(e) { const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), want = HH() * 2.2;
    if (d > want) { if (e.an !== 'glide') play(e, 'glide', true); walkTo(e, H.x - sgn(H.x - e.x) * want * 0.9, H.y, 1.7); } else if (e.an !== 'idle') play(e, 'idle', true); if (e.an === 'idle') e.face = sgn(H.x - e.x) || e.face; }

  /* ---------- 繪製 ---------- */
  function drawUnder(enc) { const v = enc.v, u = U(); if (!u) return;
    const T = v.tide; if (T) { const q = Math.min(1, T.t / T.warn), a = (T.t >= T.warn ? 0.32 : 0.1 + 0.12 * q) * Math.min(1, (T.life - T.t) / 20); ctx.save(); ctx.fillStyle = `rgba(40,110,170,${a})`; ctx.fillRect(H.x - 1600, H.y - 900, 3200, 1800); ctx.restore();
      if (T.t >= T.warn) { const fr = A.frameAt(Object.assign({}, u.act[N + '_flood'], { loop: true }), T.t * TK); for (let i = 0; i < 5; i++) A.draw(u, fr, H.x + (i - 2) * HH() * 3 + ((T.t * 0.6) % (HH() * 3)), H.y + ((i % 2) ? 40 : -50), HH() * 2.6 / 256, false, 0.55); } }
    const pf = u.act[N + '_platform'].f[0];
    for (const p of v.plats) { A.draw(u, pf, p.x, p.y, p.r * 2.5 / 256, false, 1);
      if (v.doom === p) { const q = Math.min(1, p.dt / S(2)); G.WARNFX.ring(ctx, p.x, p.y, p.r * 1.2, p.r * 0.5, '240,70,50', 0.65 + 0.35 * Math.sin(v.t * 0.4), 2.2); ctx.save(); ctx.strokeStyle = 'rgba(240,70,50,.9)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y - HH() * 0.9, 9, -1.57, -1.57 + 6.283 * q); ctx.stroke(); ctx.restore(); }
      else if ((T && T.t < T.warn) || (v.wave && v.wave.t < v.wave.warn)) G.WARNFX.mark(ctx, p.x, p.y, p.r * 1.15, p.r * 0.48, '150,230,255', true, '安全', v.t); }
    const wp = u.act[N + '_whirlpool'];
    for (const w of v.whirls) { const fr = A.frameAt(Object.assign({}, wp, { loop: true }), w.t * TK), a = Math.min(1, w.t / 10, (w.life - w.t) / 15); A.draw(u, fr, w.x, w.y, w.r * 2.4 / 256, false, a * 0.9); }
    if (v.wave && v.wave.t < v.wave.warn) { const W = v.wave, q = W.t / W.warn; ctx.save(); ctx.strokeStyle = `rgba(120,200,255,${0.4 + 0.3 * q})`; ctx.lineWidth = 3; ctx.setLineDash([14, 10]);
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(W.x0, W.y + i * 40); ctx.lineTo(W.x0 - W.side * HH() * 2 * (0.4 + q), W.y + i * 40); ctx.stroke(); } ctx.restore(); } }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    const bf = u.act[N + '_dragon_bolt'].f[0];
    for (const b of v.bolts) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a); ctx.globalAlpha = Math.min(1, (b.life - b.t) / 8); const k = HH() * 1.0 / 256; ctx.drawImage(u.imgs[bf[7]], bf[0], bf[1], bf[2], bf[3], -bf[2] * k * 0.7, -bf[3] * k / 2, bf[2] * k, bf[3] * k); ctx.restore(); }
    if (v.wave && v.wave.t >= v.wave.warn) { const W = v.wave, q = (W.t - W.warn) / (W.life - W.warn), wx = W.x0 + (W.x1 - W.x0) * q, ts = u.act[N + '_tsunami'], fr = A.frameAt(Object.assign({}, ts, { loop: true }), W.t * TK);
      for (let i = -2; i <= 2; i++) A.draw(u, fr, wx, W.y + i * 45 + 40, HH() * 3.2 / 256, W.side > 0, 0.95); }
    if (e.open > 0 && e.st !== 'dead') G.txt('破綻！', e.x, e.y - HH() * e.size * 1.15, 12, '#ffd76a', 'center'); }

  B.reg('watatsumi', { fxK: { thrust_wake: 1.8, tail_wave: 2.2, pillar: 1.7, summon_ring: 1.2 },   /* r3.582.0：原招特效逐一比對判定範圍後放大 */
    kit: { melee: { an: 'thrust', off: 1.2, r: 1.6, part: 'TH1', w: 2.2, P: ['#3f9be0', '#d8f2ff', '#1b384a'], m: 0.9 }, close: { an: 'glide', at: 0.3, max: 3.6, trail: 'water_drop' }, burst: { name: '綿津見　潮槍交錯！', seq: ['thrust', 'thrust', 'pillars'] } },   /* r3.581.0：普攻／近身／爆發 */
    name: '綿津見大神', sub: '夕潮之海神', unit: 'b_watatsumi', foes: ['mizuchi'], hpK: 12, atkK: 1.6, nat: 1, dir: 'right3q', map: ['W_R10_07'],
    actors: [{ id: N, name: '綿津見大神', size: 1.6, moves: [] }], mv: MV, director, drawUnder, drawOver,
    init(enc) { const e = R(enc); const v = enc.v = { ph: 1, cd: {}, plats: [], whirls: [], bolts: [], kids: [], tide: null, wave: null, doom: null, waves: 0, t: 0 };
      const cx = e.x - HH() * 1.4, cy = e.y;
      for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, p = SC.snap(cx + Math.cos(a) * HH() * 3.4, cy + Math.sin(a) * HH() * 1.6, 'open', 160); if (p && !v.plats.some(q => Math.hypot(q.x - p[0], q.y - p[1]) < HH() * 2)) v.plats.push({ x: p[0], y: p[1], r: HH() * 0.95, dt: 0 }); }
      for (let i = 0; v.plats.length < 3 && i < 20; i++) { const p = SC.randSpot('open', null, v.plats.map(q => [q.x, q.y]).concat([[e.x, e.y]]), HH() * 2.4); if (p) v.plats.push({ x: p[0], y: p[1], r: HH() * 0.95, dt: 0 }); }
      enc.cd = S(1.2); },
    finish(enc) { const v = enc.v; for (const k of v.kids) if (k.st !== 'dead') { k.st = 'dead'; k.t = 0; } v.whirls = []; v.bolts = []; v.tide = null; v.wave = null; v.doom = null; },
    onDamage(e) { if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; } });
}));

/* ■ 37_boss_izanami
 * 說明    : 第十一章頭目「伊邪那美」（第十一章頭目地圖 W_R11_05），P3 原圖（白衣女神，面向右）。
 *           ‧ 場上三棵桃樹：必殺時桃樹發光，站進桃光就不受千人之詛。身邊常駐三團鬼火。
 *           ‧ 招式：八雷神（由女神往主角方向連落 8 道雷）／鬼火（三團鬼火慢速追人，3 秒後重生）／黃泉之霧（主角附近 3 團霧 6 秒：減速＋持續傷害）／
 *                   醜女召喚（二階，同時最多 3 隻）／黃泉的悲嘆（二階：1.2 秒預告後檢查 3 次，面向女神＝受傷，背向就沒事）／
 *                   黃泉軍（二階、地獄以上：一列 3 隻黃泉兵）／必殺・千人之詛（三階：3.5 秒後詛咒全場，站在桃光內安全；之後破綻 2.5 秒）／
 *                   無間・黃泉比良坂・三段回眸（四階：①避開雷路 ②背向女神 ③進桃光；三段全過＝破綻 6 秒，否則 3 秒）。
 *           ‧ 頭頂提示：悲嘆時主角頭上顯示「背」（安全）／「目」（正看著女神）。
 * 依賴    : 26_boss（G.BOSS.reg／api 與掛勾）、03_actors（spawnOni、hurtHero）、敵人 shikome（醜女）、yomigun（黃泉兵）。
 */
G.MOD(370, '37_boss_izanami', (function () {
  'use strict';
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, fx, circle, hit, walkTo, S, rnd, sgn, begin, TK, HH } = B.api;
  const N = 'izanami', U = () => A.get('b_izanami'), R = G.FN.unit0;
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const looking = e => H.face === (sgn(e.x - H.x) || H.face);             // 主角正面向女神
  const inPeach = v => v.peaches.some(p => near(p.lx, p.ly, p.r));
  const bolt = (e, x, y) => { if (B.fxNew && B.fxNew('fx_sky_bolt', x, y, HH() * G.SC.depth(y) * 1.6, 1)) { if (B.impactFx) B.impactFx(x, y, 0.8, ['#9a68ff', '#f0e6ff', '#1a1030']); return null; }   /* r3.618.0：八雷神改走新版落雷（原本 P1_1 沒預載，第一輪全空） */ const EL = G.YSK && G.YSK.ELFX; if (EL && EL.on && EL.KIND && EL.T && EL.T.ep('P1_1') && EL.KIND.strike(null, {}, EL.PAL.thunder, x, y, HH() * G.SC.depth(y), 0, y, 0.7) !== false) return null; return fx(e, N + '_thunder', x, y - HH() * 1.1, { s: HH() * 2.4 / 256 }); };   /* r3.581.0：新版雷電零件 */
  const MV = {
    /* 八雷神：預兆 0.8s（8 個落點圈，往主角方向排）→ 每 0.12s 落一道雷；整招最多中一次 */
    thunder: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'thunder'); const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1; m.p = [];
        for (let i = 0; i < 8; i++) { const k = HH() * (1.2 + i * 0.85), x = e.x + dx / d * k, y = e.y + dy / d * k * 0.75; m.p.push([x, y]); circle(x, y, HH() * 0.7, S(0.8) + i * 7, '200,170,255'); } },
      step(e, m) { for (let i = 0; i < 8; i++) if (m.t === S(0.8) + i * 7) { const [x, y] = m.p[i]; bolt(e, x, y); if (!m.hit && near(x, y, HH() * 0.7) && hit(e, 1.0)) m.hit = 1; }
        return m.t > S(0.8) + 56 + S(0.5); } },
    /* 鬼火：三團鬼火射出，慢速追人 3s（碰到＝傷害）；3s 後回到女神身邊 */
    wisps: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'wisps'); },
      step(e, m) { const v = e.enc.v; if (m.t === S(0.45) && !v.wOut) { if (G.SFX) G.SFX.play('b09', { cl: 'elB', x: e.x, y: e.y }); v.wOut = S(3); for (let i = 0; i < 3; i++) { const a = v.t * 0.05 + i * 2.094; v.shots.push({ x: e.x + Math.cos(a) * HH() * 0.8, y: e.y - HH() * 0.9 + Math.sin(a) * HH() * 0.3, t: -i * 12, life: S(3) }); } }
        return m.t > S(1.0); } },
    /* 黃泉之霧：主角附近 3 團霧（預兆 0.8s）→ 6s：減速 30%＋每 0.5s 傷害 */
    mist: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'mist'); m.p = [[H.x, H.y], [H.x + HH() * 1.8, H.y + 30], [H.x - HH() * 1.8, H.y - 30]]; for (const [x, y] of m.p) circle(x, y, HH() * 1.2, S(0.8), '150,170,140'); },
      step(e, m) { if (m.t === S(0.8)) for (const [x, y] of m.p) e.enc.v.mists.push({ x, y, r: HH() * 1.2, t: 0, life: S(6) }); return m.t > S(1.2); } },
    /* 醜女召喚（二階，同時最多 3 隻） */
    summon: { go(e, m) { play(e, 'summon'); },
      step(e, m) { if (m.t === S(0.5)) { const v = e.enc.v; v.kids = v.kids.filter(k => k.st !== 'dead'); v.waves++;
          for (let i = 0; i < Math.min(2, 3 - v.kids.length); i++) { const p = SC.snap(e.x + (i ? 1 : -1) * HH() * 1.8, e.y + (i ? 30 : -30), 'open', 200) || [e.x, e.y]; fx(e, N + '_summon_gate', p[0], p[1] - HH() * 0.6, { s: HH() * 1.8 / 256 }); const k = G.spawnOni(p[0], p[1], 30, Math.max(1, e.lv - 4), 'shikome'); if (k) v.kids.push(k); } }
        return m.t > S(1.0); } },
    /* 黃泉的悲嘆（二階）：預告 1.2s → 1.2／1.7／2.2s 各檢查一次：面向女神＝受傷 */
    lament: { go(e, m) { play(e, 'lament'); G.UI.toast('黃泉的悲嘆——背向伊邪那美！'); e.enc.v.gaze = 1; },
      step(e, m) { for (const t of [1.2, 1.7, 2.2]) if (m.t === S(t)) { fx(e, N + '_lament_echo', e.x, e.y - HH() * 0.8, { s: HH() * 3.2 / 256 }); if (looking(e)) hit(e, 0.6); }
        if (m.t === S(2.3)) e.enc.v.gaze = 0; return m.t > S(2.6); },
      stop(e) { e.enc.v.gaze = 0; } },
    /* 黃泉軍（二階、地獄以上）：一列 3 隻黃泉兵（同時最多 3 隻） */
    army: { go(e, m) { play(e, 'summon'); fx(e, N + '_decree', e.x, e.y, { s: HH() * 2.4 / 256 }); },
      step(e, m) { if (m.t === S(0.6)) { const v = e.enc.v; v.army = v.army.filter(k => k.st !== 'dead');
          for (let i = 0; i < 3 - v.army.length; i++) { const p = SC.snap(H.x + sgn(e.x - H.x) * HH() * 2.6, H.y + (i - 1) * 45, 'open', 160) || [e.x, e.y]; fx(e, N + '_summon_gate', p[0], p[1] - HH() * 0.6, { s: HH() * 1.6 / 256 }); const k = G.spawnOni(p[0], p[1], 30, Math.max(1, e.lv - 5), 'yomigun'); if (k) v.army.push(k); } }
        return m.t > S(1.1); } },
    /* 必殺・千人之詛（三階）：桃樹發光 → 3.5s 後詛咒全場（不在桃光＝重擊＋詛咒減速 4s）→ 回氣破綻 2.5s */
    ult: { go(e, m) { play(e, 'ultimate'); G.UI.banner('必殺・千人之詛', '站進桃光！'); e.enc.v.light = S(3.5); },
      step(e, m) { const v = e.enc.v;
        if (m.t < S(3.5) && m.t % 20 === 0 && B.inkFx) { B.inkFx('DV1', e.x, e.y - HH() * 0.9, HH() * (1.2 + m.t / S(3.5) * 1.6), ['#9a68ff', '#f0e6ff', '#1a1030'], { life: 520, spin: 0.03 }); B.streamFx(H.x, H.y - HH() * 0.6, e.x, e.y - HH() * 0.9, ['#9a68ff', '#f0e6ff', '#1a1030'], 0.5); }   /* r3.618.0：詛咒聚氣（越來越大）＋怨念從主角被吸 */
        if (m.t === S(3.5)) { fx(e, N + '_curse', H.x, H.y - HH() * 0.6, { s: HH() * 2.4 / 256 }); if (B.inkFx) { B.inkFx('P2_5', H.x, H.y - HH() * 1.2, HH() * 1.4, ['#9a68ff', '#f0e6ff', '#1a1030'], { life: 700, rise: 20 }); B.inkFx('DV4', H.x, H.y - HH() * 0.5, HH() * 2.4, ['#9a68ff', '#f0e6ff', '#1a1030'], { life: 420 }); B.coneFx(e.x, e.y - HH() * 0.8, sgn(H.x - e.x) || 1, HH() * 1.4, ['#9a68ff', '#f0e6ff', '#1a1030'], 0.8); }   /* 詛咒落下 */ if (!inPeach(v)) { if (hit(e, 2.2)) { v.cursed = S(4); G.UI.toast('被詛咒了——行動變慢'); } } else G.UI.toast('桃光擋下了詛咒'); v.light = 0; play(e, 'recover'); e.open = S(2.5); }
        return m.t > S(3.7); },
      stop(e) { e.enc.v.light = 0; } },
    /* 無間・黃泉比良坂・三段回眸（四階） */
    hirasaka: { go(e, m) { play(e, 'hirasaka'); G.UI.banner('黃泉比良坂', '避雷 → 背向 → 入桃光'); m.ok = 0; m.seg = 0; m.t0 = 0; seg(e, m); },
      step(e, m) { const v = e.enc.v, k = m.t - m.t0;
        if (m.seg === 1 && k === S(1.6)) { for (const L of m.rows) for (let i = -4; i <= 4; i++) bolt(e, H.x + i * HH() * 1.1 + (L.y % 37), L.y); const bad = m.rows.some(L => Math.abs(H.y - L.y) < HH() * 0.35); if (bad) hit(e, 1.1); else m.ok++; nextSeg(e, m); }
        else if (m.seg === 2 && k === S(2.0)) { fx(e, N + '_lament_echo', e.x, e.y - HH() * 0.8, { s: HH() * 3.2 / 256 }); if (looking(e)) hit(e, 0.9); else m.ok++; v.gaze = 0; nextSeg(e, m); }
        else if (m.seg === 3 && k === S(2.5)) { fx(e, N + '_curse', H.x, H.y - HH() * 0.6, { s: HH() * 2.4 / 256 }); if (inPeach(v)) m.ok++; else hit(e, 1.6); v.light = 0; m.seg = 4; m.t0 = m.t;
          play(e, 'recover'); e.open = S(m.ok >= 3 ? 6 : 3); if (m.ok >= 3) { v.wPause = S(6); G.UI.toast('三段回眸全數應對——女神長回氣！'); } }
        return m.seg === 4 && k > S(0.6); },
      stop(e) { const v = e.enc.v; v.gaze = 0; v.light = 0; v.rows = null; } }
  };
  function nextSeg(e, m) { m.seg++; m.t0 = m.t; seg(e, m); }
  function seg(e, m) { const v = e.enc.v; if (m.seg === 0) m.seg = 1;
    if (m.seg === 1) { const y0 = H.y; m.rows = [{ y: y0 }, { y: y0 + (Math.random() < 0.5 ? 1 : -1) * HH() * 1.5 }]; v.rows = m.rows; play(e, 'thunder'); G.UI.toast('① 雷路——離開紫線！'); }
    if (m.seg === 2) { v.rows = null; v.gaze = 1; play(e, 'lament'); G.UI.toast('② 悲嘆——背向女神！'); }
    if (m.seg === 3) { v.light = S(2.5); play(e, 'ultimate'); G.UI.toast('③ 詛咒——進桃光！'); } }

  function director(enc) {
    const e = R(enc), v = enc.v; if (!e || e.st === 'dead') return;
    v.t++; if (e.inv > 0) e.inv--; if (e.open > 0) e.open--; if (v.light > 0) v.light--; if (v.wPause > 0) v.wPause--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
    if (v.wOut > 0) v.wOut--;
    for (const s of v.shots) { s.t++; if (s.t < 0) continue; if (s.t % 6 === 0 && B.inkFx) B.inkFx('P2_1', s.x, s.y, HH() * 0.6, ['#9a68ff', '#f0e6ff', '#1a1030'], { life: 260, rise: 14, a: 0.9 });   /* r3.618.0：鬼火（紫焰） */ const dx = H.x - s.x, dy = H.y - HH() * 0.5 - s.y, d = Math.hypot(dx, dy) || 1; s.x += dx / d * 2.6; s.y += dy / d * 2.0;
      if (d < HH() * 0.45) { s.t = s.life; hit(e, 0.8); } }
    v.shots = v.shots.filter(s => s.t < s.life);
    let slow = v.cursed > 0 ? 0.6 : 1; if (v.cursed > 0) v.cursed--;
    for (const z of v.mists) { z.t++; if (near(z.x, z.y, z.r)) { slow = Math.min(slow, 0.7); if (z.t % 30 === 0) hit(e, 0.25); } } v.mists = v.mists.filter(z => z.t < z.life);
    if (slow < 1 && v.px !== undefined && !(H.act && H.act.kind === 'dodge')) { H.x = v.px + (H.x - v.px) * slow; H.y = v.py + (H.y - v.py) * slow; }
    v.px = H.x; v.py = H.y;
    const hp = e.hp / e.hpMax, ph = enc.diff >= 3 && hp < 0.15 ? 4 : hp < 0.33 ? 3 : hp < 0.66 ? 2 : 1;
    if (ph > v.ph && !e.mv) { v.ph = ph; e.inv = S(1.5); play(e, 'lament'); fx(e, N + '_lament_echo', e.x, e.y - HH() * 0.8, { s: HH() * 3.2 / 256 }); G.UI.toast(['', '', '伊邪那美　黃泉的悲嘆', '伊邪那美　千人之詛', '黃泉比良坂'][ph]);
      if (ph === 3) v.cd.ult = S(2.4); if (ph === 4) v.cd.hirasaka = S(2.0); enc.cd = S(2.0); return; }
    if (e.mv || e.st === 'hurt') return;
    if (e.open > 0) { if (e.an !== 'recover' && e.an !== 'idle') play(e, 'idle', true); return; }
    if (enc.cd > 0) { enc.cd--; keep(e); return; }
    let k;
    if (v.ph >= 4 && !(v.cd.hirasaka > 0)) { k = 'hirasaka'; v.cd.hirasaka = S(24); }
    else if (v.ph >= 3 && !(v.cd.ult > 0)) { k = 'ult'; v.cd.ult = S(22); }
    else { const L = ['thunder', 'thunder', 'mist'];
      if (!(v.wOut > 0) && !(v.wPause > 0)) L.push('wisps', 'wisps'); if (v.mists.length) L.splice(L.indexOf('mist'), 1);
      if (v.ph >= 2) { if (!(v.cd.lament > 0)) L.push('lament', 'lament'); if (v.waves < 3 && v.kids.filter(x => x.st !== 'dead').length < 3 && !(v.cd.summon > 0)) L.push('summon');
        if (enc.diff >= 2 && !(v.cd.army > 0) && v.army.filter(x => x.st !== 'dead').length < 3) L.push('army'); }
      k = L[Math.floor(Math.random() * L.length)]; if (k === 'lament') v.cd.lament = S(10); if (k === 'summon') v.cd.summon = S(18); if (k === 'army') v.cd.army = S(20); }
    begin(e, k); enc.cd = S(v.ph === 1 ? rnd(1.0, 1.5) : rnd(0.7, 1.1));
  }
  function keep(e) { const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), want = HH() * 3.2;   // 術士：保持距離
    if (d > want * 1.25 || d < want * 0.6) { if (e.an !== 'glide') play(e, 'glide', true); const s = d < want * 0.6 ? -1 : 1; walkTo(e, H.x - sgn(H.x - e.x) * want * (s > 0 ? 0.9 : 1.2), H.y + (s > 0 ? 0 : 20), 1.6); }
    else if (e.an !== 'idle') play(e, 'idle', true); if (e.an === 'idle') e.face = sgn(H.x - e.x) || e.face; }

  /* ---------- 繪製 ---------- */
  function drawUnder(enc) { const v = enc.v, u = U(); if (!u) return;
    const mf = u.act[N + '_mist'];
    for (const z of v.mists) { const a = Math.min(1, z.t / 10, (z.life - z.t) / 15); G.WARNFX.soft(ctx, z.x, z.y, z.r, z.r * 0.45, '120,140,110', 0.3 * a);
      A.draw(u, A.frameAt(Object.assign({}, mf, { loop: true }), z.t * TK), z.x, z.y, z.r * 2.2 / 256, false, a * 0.85); }
    if (v.rows) { const al = 0.26 + 0.12 * Math.sin(v.t * 0.4); ctx.save();   /* r3.365.0：橫排預警改柔邊光帶（上下漸淡），不描硬框 */
      for (const L of v.rows) { const h = HH() * 0.22, g = ctx.createLinearGradient(0, L.y - h * 1.4, 0, L.y + h * 1.4); g.addColorStop(0, 'rgba(190,150,255,0)'); g.addColorStop(0.3, `rgba(190,150,255,${al})`); g.addColorStop(0.5, `rgba(215,185,255,${al * 1.3})`); g.addColorStop(0.7, `rgba(190,150,255,${al})`); g.addColorStop(1, 'rgba(190,150,255,0)'); ctx.fillStyle = g; ctx.fillRect(H.x - 900, L.y - h * 1.4, 1800, h * 2.8); } ctx.restore(); }
    const pl = u.act[N + '_peach_light'];
    for (const p of v.peaches) { if (v.light > 0) { A.draw(u, A.frameAt(Object.assign({}, pl, { loop: true }), v.t * TK), p.lx, p.ly, p.r * 2.4 / 256, false, 0.9);
        G.WARNFX.mark(ctx, p.lx, p.ly, p.r, p.r * 0.42, '255,190,200', true, '安全', v.t); }
      A.draw(u, u.act[N + '_peach'].f[0], p.x, p.y, HH() * 2.0 / 218, false, 1); } }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    const wf = u.act[N + '_wisp'], fr = A.frameAt(Object.assign({}, wf, { loop: true }), v.t * TK);
    if (e.st !== 'dead' && !(v.wOut > 0)) for (let i = 0; i < 3; i++) { const a = v.t * 0.05 + i * 2.094; A.draw(u, fr, e.x + Math.cos(a) * HH() * 0.8, e.y - HH() * 0.9 + Math.sin(a) * HH() * 0.3, HH() * 0.5 / 256, false, v.wPause > 0 ? 0.35 : 0.9); }
    for (const s of v.shots) if (s.t >= 0) A.draw(u, fr, s.x, s.y, HH() * 0.7 / 256, false, Math.min(1, (s.life - s.t) / 10));
    if (v.gaze) { const lk = looking(e); G.txt(lk ? '目' : '背', H.x, H.y - HH() * 1.45, 14, lk ? '#ff6a6a' : '#9cf0a0', 'center'); }
    if (v.cursed > 0 && G.t % 30 < 18) G.txt('詛', H.x + 14, H.y - HH() * 1.3, 11, '#d070e0', 'center');
    if (e.open > 0 && e.st !== 'dead') G.txt('破綻！', e.x, e.y - HH() * e.size * 1.15, 12, '#ffd76a', 'center'); }

  B.reg('izanami', { fxK: { summon_gate: 1.6, lament_echo: 1.4, decree: 1.4 },   /* r3.582.0：原招特效逐一比對判定範圍後放大 */
    kit: { melee: { an: 'curse', off: 0.9, r: 1.5, part: 'P2_3', w: 1.4, P: ['#35b4ff', '#e4f8ff', '#14303e'], m: 0.8 }, close: { an: 'glide', at: 0.35, max: 3.4 }, burst: { name: '伊邪那美　黃泉包圍！', seq: ['wisps', 'thunder'] } },   /* r3.581.0：普攻／近身／爆發 */
    name: '伊邪那美', pid: 'izanami', sub: '黃泉津大神', unit: 'b_izanami', foes: ['shikome', 'yomigun'], hpK: 12, atkK: 1.6, nat: 1, dir: 'right3q', map: ['W_R11_05'],
    actors: [{ id: N, name: '伊邪那美', pid: 'izanami', size: 1.3, moves: [] }], mv: MV, director, drawUnder, drawOver,
    init(enc) { const e = R(enc); const v = enc.v = { ph: 1, cd: { lament: S(4) }, peaches: [], mists: [], shots: [], kids: [], army: [], rows: null, gaze: 0, light: 0, cursed: 0, wOut: 0, wPause: 0, waves: 0, t: 0 };
      const cx = e.x - HH() * 1.6, cy = e.y;
      for (let i = 0; i < 3; i++) { const a = i * 2.094 + 1.0, p = SC.snap(cx + Math.cos(a) * HH() * 3.6, cy + Math.sin(a) * HH() * 1.7, 'open', 160) || SC.randSpot('open', null, v.peaches.map(q => [q.x, q.y]), HH() * 2.4);
        if (p) { const l = SC.snap(p[0], p[1] + HH() * 0.5, 'walk', 80) || p; v.peaches.push({ x: p[0], y: p[1], lx: l[0], ly: l[1], r: HH() * 1.0 }); } }
      enc.cd = S(1.2); },
    finish(enc) { const v = enc.v; for (const k of v.kids.concat(v.army)) if (k.st !== 'dead') { k.st = 'dead'; k.t = 0; } v.mists = []; v.shots = []; v.rows = null; v.gaze = 0; v.light = 0; v.cursed = 0; },
    onDamage(e) { if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; } });
  /* r3.205.0：伊邪那美的身體動畫每一格的左右對位點有誤（圖集每往右一欄就多偏 8.6 像素，三欄一輪）→ 看起來一直左右抖。
   * 圖集載入後修正一次（只修 6 格的身體動畫 *_right3q；特效圖不動），頭目戰、內殿、對話登場都一起變穩。 */
  (function fixOx() { const A = G.ANIM; if (!A || !A.load) return G.WAIT(fixOx, 50); const ld0 = A.load.bind(A); const fix = u => { if (!u || u._oxFix || !u.act) return u; u._oxFix = 1; for (const k in u.act) { const r = u.act[k]; if (!/_right3q$/.test(k) || !r || !r.f || r.f.length !== 6) continue; r.f.forEach((f, i) => { f[4] -= (i % 3) * 8.6; }); } return u; };
    A.load = function (key, json) { const p = ld0(key, json); return key === 'b_izanami' && p && p.then ? p.then(fix) : p; }; const u0 = A.get && A.get('b_izanami'); if (u0) fix(u0); })();
}));

/* ■ 38_boss_omagatsuhi
 * 說明    : 第十二章頭目「大禍津日神」（第十二章頭目地圖 W_R12_06），P3 原圖（面向右），三形態、兩段血量。
 *           ‧ 血量：第一段（面具→八手）＋第二段真身（＝第一段的 55%）。第一段打完不會死，改為褪殼變真身（清掉護盾、小怪與場上攻擊）。
 *           ‧ 面具形態（第一段 100–40%）：日蝕光束（直線）／禍津雨（主角附近 5 處）／八咫鏡（放鏡子，光束經鏡子折射打人；鏡子打兩下會碎）／
 *             袖風（前方圈＋擊退）／影武者召喚（同時最多 2 隻）／常闇（第一段 70% 以下：全場變暗＋本體 80% 減傷護盾，
 *             點亮場上 4 座火盆就解除，並破綻 3 秒；25 秒沒點完也會自然散去）。
 *           ‧ 八手覺醒（第一段 40% 以下）：多重光束（3 道扇形）／八手火雨（主角周圍 8 處）／巨手拍地（前方圈）／鏡片迴旋（4 片飛出再收回）／
 *             咆哮（周身震退）／禍津雨；無間（第一段 15% 以下）：日蝕連環（兩道光束繞本體轉 120°，先畫方向線 1.2 秒）。
 *           ‧ 真身（第二段）：三段斬（無間多一記返刃：殘影預告 0.6 秒後沿原路回砍）／突刺／躍斬（落點圈）／影步（主角背後出現的落點預告）／
 *             黑日彈（慢速，到點爆開）／架勢（金色 1.5 秒：這時打牠會被反擊，等架勢結束再打）／必殺・天岩戶閉（第二段 50% 以下：6 根暗柱依序落下＋最後本體大圈，之後破綻 3 秒）。
 * 依賴    : 26_boss（G.BOSS.reg／api 與掛勾）、03_actors（spawnOni、hurtHero）、敵人 kagemusha（影武者）。
 */
G.MOD(380, '38_boss_omagatsuhi', (function () {
  'use strict';
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play: play0, fx, lane, circle, inLane, hit, walkTo, dashEnd, S, rnd, sgn, begin, end, TK, HH } = B.api;
  const N = 'omagatsuhi', U = () => A.get('b_omagatsuhi'), R = G.FN.unit0;
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const PRE = { maga: '', magax: 'magax_', magaz: 'magaz_' };
  const play = (e, n, l) => play0(e, PRE[e.enc.v.form] + n, l);
  const toward = e => { e.face = sgn(H.x - e.x) || e.face; };
  function knock(e, px) { for (let i = 0; i < 6; i++) { const nx = H.x + sgn(H.x - e.x) * px / 6; if (SC.walkable(nx, H.y)) H.x = nx; } }
  function ray(e, ang, L) { return [e.x + Math.cos(ang) * HH() * 0.4, e.y, e.x + Math.cos(ang) * L, e.y + Math.sin(ang) * L / 1.6]; }
  const angTo = (x, y) => Math.atan2((H.y - y) * 1.6, H.x - x);
  /* 光束：預兆 tl → 判定＋畫光 */
  function beamAt(e, m, at, tl, L, w, mul) { if (m.t === at + S(tl)) { e.enc.v.beams.push({ L, w, t: 0, life: 20 }); if (inLane(...L, w * 0.6)) hit(e, mul); } }
  const MV = {
    /* —— 面具形態 —— */
    beam: { go(e, m) { toward(e); play(e, 'beam'); m.L = ray(e, angTo(e.x, e.y), HH() * 7); lane(...m.L, HH() * 0.9, S(0.9), '250,200,90'); },
      step(e, m) { beamAt(e, m, 0, 0.9, m.L, HH() * 0.9, 1.2); return m.t > S(1.4); } },
    rain: { go(e, m) { toward(e); play(e, 'rain'); m.p = [[H.x, H.y]]; for (let i = 0; i < 4; i++) { const a = Math.random() * 6.283, r = HH() * rnd(1.2, 2.6); m.p.push([H.x + Math.cos(a) * r, H.y + Math.sin(a) * r * 0.5]); }
        m.p.forEach(([x, y], i) => circle(x, y, HH() * 0.8, S(0.9) + i * 6, '150,120,200')); },
      step(e, m) { m.p.forEach(([x, y], i) => { if (m.t === S(0.9) + i * 6) { if (!(B.lanceDrop && B.lanceDrop(x, y, ['#ff5a18', '#ffe0b0', '#3a1408'], 10))) fx(e, N + '_rain', x, y - HH() * 1.0, { s: HH() * 1.0 / 99 }); else if (B.fxNew) B.fxNew('fx_ember_burst', x, y, HH() * 1.4, 1);   /* r3.619.0：火雨（火色落下＋爆焰） */ if (near(x, y, HH() * 0.8)) hit(e, 0.9); } }); return m.t > S(1.6); } },
    mirror: { go(e, m) { toward(e); play(e, 'mirror'); const v = e.enc.v;
        if (!v.mir || v.mir.br) { const a = angTo(e.x, e.y) + (Math.random() < 0.5 ? 1 : -1) * 1.1, p = SC.snap(H.x + Math.cos(a + 3.14) * HH() * 2.6, H.y + Math.sin(a + 3.14) * HH() * 1.2, 'open', 160) || [H.x + HH() * 2, H.y]; v.mir = { x: p[0], y: p[1], hp: 2, br: 0, t: 0 }; }
        const M = v.mir; m.L1 = [e.x, e.y - 2, M.x, M.y]; m.L2 = [M.x, M.y, M.x + (H.x - M.x) * 3, M.y + (H.y - M.y) * 3]; lane(...m.L1, HH() * 0.6, S(1.1), '250,200,90'); lane(...m.L2, HH() * 0.9, S(1.1), '250,200,90'); },
      step(e, m) { const M = e.enc.v.mir; if (!M || M.br) return m.t > S(0.6);
        if (m.t === S(1.1)) { fx(e, N + '_mirror_glint', M.x, M.y - HH() * 0.8, { s: HH() * 1.6 / 256 }); e.enc.v.beams.push({ L: m.L1, w: HH() * 0.6, t: 0, life: 20 }, { L: m.L2, w: HH() * 0.9, t: 0, life: 20 }); if (inLane(...m.L2, HH() * 0.55) || inLane(...m.L1, HH() * 0.4)) hit(e, 1.2); }
        return m.t > S(1.6); } },
    sweep: { go(e, m) { toward(e); play(e, 'idle', true); m.cx = e.x + e.face * HH() * 1.0; circle(m.cx, e.y, HH() * 1.6, S(0.6)); },
      step(e, m) { if (m.t === S(0.6) - S(0.28)) play(e, 'sweep');
        if (m.t === S(0.6)) { fx(e, N + '_sleeve', m.cx, e.y - HH() * 0.5, { s: HH() * 2.4 / 201 }); if (near(m.cx, e.y, HH() * 1.6) && hit(e, 1.0)) knock(e, HH() * 0.9); }
        return m.t > S(1.1); } },
    summon: { go(e, m) { play(e, e.enc.v.form === 'magax' ? 'roar' : 'summon'); },
      step(e, m) { if (m.t === S(0.5)) { const v = e.enc.v; v.kids = v.kids.filter(k => k.st !== 'dead'); v.waves++;
          for (let i = 0; i < 2 - v.kids.length; i++) { const p = SC.snap(e.x + (i ? 1 : -1) * HH() * 1.8, e.y + (i ? 30 : -30), 'open', 200) || [e.x, e.y]; fx(e, N + '_summon', p[0], p[1], { s: HH() * 1.8 / 193 }); const k = G.spawnOni(p[0], p[1], 30, Math.max(1, e.lv - 4), 'kagemusha'); if (k) v.kids.push(k); } }
        return m.t > S(1.0); } },
    /* 常闇：全場變暗＋護盾；點亮 4 座火盆解除 */
    dark: { go(e, m) { play(e, 'dark'); G.UI.banner('常闇', '點亮四座火盆驅散黑暗！'); const v = e.enc.v; for (const b of v.braz) b.lit = 0; v.dark = { t: 0, life: S(25) }; e.shield = 0.8; fx(e, N + '_transform', e.x, e.y - HH() * 0.7, { s: HH() * 2.4 / 202 }); },
      step(e, m) { return m.t > S(0.8); } },
    /* —— 八手覺醒 —— */
    beam3: { go(e, m) { toward(e); play(e, 'beam'); const a = angTo(e.x, e.y); m.L = [-0.38, 0, 0.38].map(o => ray(e, a + o, HH() * 7)); for (const L of m.L) lane(...L, HH() * 0.8, S(1.0), '250,200,90'); },
      step(e, m) { if (m.t === S(1.0)) { let h = 0; for (const L of m.L) { e.enc.v.beams.push({ L, w: HH() * 0.8, t: 0, life: 20 }); if (inLane(...L, HH() * 0.5)) h = 1; } if (h) hit(e, 1.3); } return m.t > S(1.5); } },
    volley: { go(e, m) { toward(e); play(e, 'volley'); m.p = [[H.x, H.y]]; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; m.p.push([H.x + Math.cos(a) * HH() * 1.7, H.y + Math.sin(a) * HH() * 0.8]); }
        m.p.forEach(([x, y], i) => circle(x, y, HH() * 0.7, S(0.9) + i * 5, '240,110,50')); },
      step(e, m) { m.p.forEach(([x, y], i) => { if (m.t === S(0.9) + i * 5) { fx(e, N + '_fire', x, y - HH() * 0.7, { s: HH() * 0.9 / 143 }); if (!m.hit && near(x, y, HH() * 0.7) && hit(e, 1.0)) m.hit = 1; } }); return m.t > S(1.8); } },
    slam: { go(e, m) { toward(e); play(e, 'idle', true); m.cx = e.x + e.face * HH() * 1.1; circle(m.cx, e.y, HH() * 1.8, S(0.8)); },
      step(e, m) { if (m.t === S(0.8) - S(0.3)) play(e, 'slam');
        if (m.t === S(0.8)) { fx(e, N + '_impact', m.cx, e.y, { s: HH() * 3.2 / 208 }); if (B.stompFx) B.stompFx(m.cx, e.y, 1.8, ['#8a4ac8', '#ecdcff', '#1a0e24']); SC.shake = 7;   /* r3.619.0：巨手拍地＝地裂 */ if (near(m.cx, e.y, HH() * 1.8) && hit(e, 1.4)) knock(e, HH() * 0.8); }
        return m.t > S(1.4); } },
    shard: { go(e, m) { toward(e); play(e, 'shard'); circle(e.x, e.y, HH() * 4, S(0.7), '220,220,255'); m.hit = [0, 0, 0, 0]; },
      step(e, m) { const v = e.enc.v; if (m.t < S(0.7)) return false; const q = (m.t - S(0.7)) / S(2.4); if (q >= 1) { v.shards = null; return m.t > S(3.4); }
        const r = HH() * (0.8 + 3.2 * Math.sin(Math.PI * q)); v.shards = [0, 1, 2, 3].map(i => { const a = i * 1.571 + q * 7; return [e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.45]; });
        if (m.t % 3 === 0 && B.inkFx) v.shards.forEach(([x, y], i) => B.inkFx('IC3', x, y - HH() * 0.5, HH() * 0.8, ['#8a4ac8', '#ecdcff', '#1a0e24'], { rot: q * 7 + i * 1.571, life: 160 }));   /* r3.619.0：黑曜碎片繞身旋轉 */
        v.shards.forEach(([x, y], i) => { if (!m.hit[i] && near(x, y, HH() * 0.5)) { m.hit[i] = 1; hit(e, 0.8); } }); return false; },
      stop(e) { e.enc.v.shards = null; } },
    roar: { go(e, m) { play(e, 'roar'); circle(e.x, e.y, HH() * 2.4, S(0.7)); },
      step(e, m) { if (m.t === S(0.7)) { fx(e, N + '_roar', e.x, e.y - HH() * 0.4, { s: HH() * 4 / 232 }); SC.shake = 6; if (near(e.x, e.y, HH() * 2.4) && hit(e, 0.9)) knock(e, HH() * 1.4); } return m.t > S(1.2); } },
    /* 無間・日蝕連環：方向線 1.2s → 兩道光束繞本體轉 120°（3s），在光裡每 0.5s 受傷 → 破綻 3s */
    eclipse: { go(e, m) { play(e, 'beam'); G.UI.banner('日蝕連環', '看方向線，順著光束轉的方向閃'); m.a0 = angTo(e.x, e.y) + 1.2; m.dir = Math.random() < 0.5 ? 1 : -1; m.cd = 0;
        e.enc.v.ecl = { x: e.x, y: e.y, a: m.a0, dir: m.dir, warn: 1, t: 0 }; },
      step(e, m) { const v = e.enc.v, E = v.ecl; if (!E) return true; E.t = m.t;
        if (m.t === S(1.2)) E.warn = 0;
        if (m.t > S(1.2) && m.t <= S(4.2)) { E.a = m.a0 + m.dir * 2.094 * (m.t - S(1.2)) / S(3); if (--m.cd <= 0) for (const o of [0, Math.PI]) { if (inLane(...ray(e, E.a + o, HH() * 7), HH() * 0.5)) { hit(e, 0.8); m.cd = 30; break; } } }
        if (m.t === S(4.2)) { v.ecl = null; play(e, 'idle', true); e.open = S(3); }
        return m.t > S(4.4); },
      stop(e) { e.enc.v.ecl = null; } },
    /* —— 真身 —— */
    combo: { go(e, m) { toward(e); m.i = 0; m.t0 = 0; m.ret = e.enc.diff >= 3; m.arcs = []; arc(e, m); },
      step(e, m) { const k = m.t - m.t0;
        if (m.i < 3 && k === S(0.45) - S(0.28)) play(e, 'slash' + (m.i + 1));
        if (m.i < 3 && k === S(0.45)) { fx(e, N + '_slash', m.cx, e.y - HH() * 0.6, { s: HH() * 2.0 / 210, nat: 1 }); if (B.slashFx) B.slashFx(m.cx, e.y - HH() * 0.6, HH() * 1.6, m.i % 2 ? -e.face : e.face, ['#8a4ac8', '#ecdcff', '#1a0e24'], m.i === 2 ? 'SL7' : 'SL1', m.i % 2 ? 0.4 : -0.4); if (near(m.cx, e.y, HH() * 1.35)) hit(e, m.i === 2 ? 1.3 : 0.9); m.arcs.push([m.cx, e.y]); }
        if (m.i < 3 && k === S(0.45) + S(0.15)) { if (++m.i < 3) { m.t0 = m.t; arc(e, m); } else { m.t0 = m.t; m.i = 9; if (m.ret) { e.enc.v.ghost = { x: e.x, y: e.y, face: e.face, t: 0 }; for (const [x, y] of m.arcs) circle(x, y, HH() * 1.35, S(0.6), '250,210,90'); } } }
        if (m.i === 9) { const k = m.t - m.t0; if (m.ret && k === S(0.6)) { e.enc.v.ghost = null; play(e, 'slash3'); let h = 0; for (const [x, y] of m.arcs) { fx(e, N + '_slash', x, y - HH() * 0.6, { s: HH() * 2.0 / 210 }); if (near(x, y, HH() * 1.35)) h = 1; } if (h) hit(e, 1.2); }
          if (k === (m.ret ? S(0.75) : 1)) play(e, 'recover'); return k > (m.ret ? S(1.4) : S(0.7)); }
        return false; },
      stop(e) { e.enc.v.ghost = null; } },
    thrust: { go(e, m) { toward(e); play(e, 'stance'); const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1; m.dx = dx / d; m.dy = dy / d; m.x0 = e.x; m.y0 = e.y;
        m.end = dashEnd(e.x, e.y, m.dx, m.dy * 0.7, HH() * 3.2); m.L = [e.x, e.y, e.x + m.dx * HH() * 4, e.y + m.dy * HH() * 4 * 0.7]; lane(...m.L, HH() * 0.9, S(0.6)); },
      step(e, m) { if (m.t === S(0.6) - S(0.14)) play(e, 'thrust');
        if (m.t > S(0.6) && m.t <= S(0.8)) { const q = (m.t - S(0.6)) / S(0.2); e.x = m.x0 + (m.end[0] - m.x0) * q; e.y = m.y0 + (m.end[1] - m.y0) * q; }
        if (m.t === S(0.7)) { fx(e, N + '_slash', e.x + e.face * HH() * 0.8, e.y - HH() * 0.6, { s: HH() * 1.8 / 210 }); if (B.thrustFx) B.thrustFx(e.x + e.face * HH() * 0.5, e.y - HH() * 0.6, HH() * 2.0, e.face, ['#8a4ac8', '#ecdcff', '#1a0e24']); if (inLane(...m.L, HH() * 0.55)) hit(e, 1.2); }
        return m.t > S(1.4); } },
    leap: { go(e, m) { toward(e); play(e, 'leap'); m.x0 = e.x; m.y0 = e.y; const p = SC.snap(H.x, H.y, 'walk', 120) || [H.x, H.y]; m.tx = p[0]; m.ty = p[1]; circle(m.tx, m.ty, HH() * 1.3, S(0.8)); },
      step(e, m) { if (m.t <= S(0.8)) { const q = m.t / S(0.8); e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; e.lift = Math.sin(q * Math.PI) * HH() * 1.4; }
        if (m.t === S(0.8)) { e.lift = 0; fx(e, N + '_impact', e.x, e.y, { s: HH() * 2.8 / 208 }); SC.shake = 6; if (near(e.x, e.y, HH() * 1.3)) hit(e, 1.3); play(e, 'recover'); }
        return m.t > S(1.5); },
      stop(e) { e.lift = 0; } },
    blink: { go(e, m) { play(e, 'blink'); const s = sgn(H.x - e.x) || 1, p = SC.snap(H.x + s * HH() * 1.2, H.y, 'walk', 120) || [H.x - s * HH() * 1.2, H.y]; m.tx = p[0]; m.ty = p[1];
        fx(e, N + '_summon', m.tx, m.ty, { s: HH() * 1.6 / 193 }); circle(m.tx - s * HH() * 0.9, m.ty, HH() * 1.2, S(0.75)); m.s = s; },
      step(e, m) { if (m.t === S(0.3)) { e.hide = 1; }
        if (m.t === S(0.55)) { e.hide = 0; e.x = m.tx; e.y = m.ty; e.face = -m.s; play(e, 'slash2'); }
        if (m.t === S(0.75)) { const cx = m.tx - m.s * HH() * 0.9; fx(e, N + '_slash', cx, e.y - HH() * 0.6, { s: HH() * 2.0 / 210 }); if (near(cx, e.y, HH() * 1.2)) hit(e, 1.1); }
        return m.t > S(1.3); },
      stop(e) { e.hide = 0; } },
    orb: { go(e, m) { toward(e); play(e, 'orb'); },
      step(e, m) { if (m.t === S(0.45)) { const tx = H.x, ty = H.y; circle(tx, ty, HH() * 1.4, S(1.4), '120,60,160'); e.enc.v.orbs.push({ x: e.x + e.face * HH() * 0.5, y: e.y - HH() * 0.6, sx: e.x + e.face * HH() * 0.5, sy: e.y - HH() * 0.6, tx, ty, t: 0, life: S(1.4), e }); }
        return m.t > S(1.0); } },
    stance: { go(e, m) { play(e, 'stance'); e.guard = 1; G.UI.toast('架勢——別出手！'); if (B.T5 && B.T5() && B.T5().ep('MA1')) { const T = B.T5(), at = () => e.guard ? [e.x, e.y - HH() * 0.9] : null; T.part('MA1', e.x, e.y - HH() * 0.9, HH() * 2.2, { life: 1600, mode: 'lighter', col: '#b88aff', a: 0.6, at, fi: 0.15, fp: 1.2 }); } },   /* r3.619.0：架勢護氣（紫） */
      step(e, m) { if (m.cnt && !m.done) { m.done = 1; m.t1 = m.t; e.guard = 0; toward(e); play(e, 'slash3'); circle(e.x, e.y, HH() * 1.8, S(0.25), '250,210,90'); }
        if (m.done && m.t === m.t1 + S(0.25)) { fx(e, N + '_slash', e.x + e.face * HH() * 0.6, e.y - HH() * 0.6, { s: HH() * 2.6 / 210 }); if (B.inkFx) { B.inkFx('SL4', e.x, e.y - HH() * 0.4, HH() * 3.6, ['#8a4ac8', '#ecdcff', '#1a0e24'], { sy: 0.5, life: 420 }); B.impactFx(e.x, e.y, 1.5, ['#8a4ac8', '#ecdcff', '#1a0e24']); }   /* r3.619.0：反擊一圈斬 */ if (near(e.x, e.y, HH() * 1.8)) hit(e, 1.3); }
        if (!m.done && m.t >= S(1.5)) { e.guard = 0; play(e, 'recover'); e.open = S(1.2); return true; }
        return m.done && m.t > m.t1 + S(0.8); },
      stop(e) { e.guard = 0; } },
    ult: { go(e, m) { play(e, 'ultimate'); G.UI.banner('必殺・天岩戶閉', '暗柱接連落下——最後遠離本體'); m.p = [];
        for (let i = 0; i < 6; i++) m.p.push(null); m.i = 0; },
      step(e, m) { for (let i = 0; i < 6; i++) { const t0 = S(0.5 + i * 0.45); if (m.t === t0) { m.p[i] = [H.x, H.y]; circle(H.x, H.y, HH() * 0.9, S(0.75), '110,70,150'); }
          if (m.t === t0 + S(0.75)) { const [x, y] = m.p[i]; fx(e, N + '_pillar', x, y - HH() * 0.8, { s: HH() * 1.4 / 161 }); if (near(x, y, HH() * 0.9)) hit(e, 1.0); } }
        const tb = S(0.5 + 5 * 0.45) + S(0.75); if (m.t === tb) circle(e.x, e.y, HH() * 3, S(1.0), '110,70,150');
        if (m.t === tb + S(1.0)) { fx(e, N + '_transform', e.x, e.y - HH() * 0.5, { s: HH() * 5 / 202 }); SC.shake = 9; if (near(e.x, e.y, HH() * 3)) hit(e, 2.0); play(e, 'recover'); e.open = S(3); }
        return m.t > tb + S(1.3); } }
  };
  function arc(e, m) { toward(e); m.cx = e.x + e.face * HH() * 1.0; circle(m.cx, e.y, HH() * 1.35, S(0.45), m.ret ? '250,210,90' : undefined); }

  /* 形態切換 */
  function morph(e, to) { const enc = e.enc, v = enc.v; if (e.mv) end(e); v.form = to; e.inv = S(2); enc.cd = S(2.2);
    v.dark = null; e.shield = 0; v.shards = null; v.ecl = null; v.orbs = []; v.beams = []; v.ghost = null; B.tg.length = 0;
    if (to === 'magax') { play0(e, 'awaken'); fx(e, N + '_transform', e.x, e.y - HH() * 0.7, { s: HH() * 3 / 202 }); G.UI.banner('八手覺醒', '大禍津日神'); }
    else { for (const k of v.kids) if (k.st !== 'dead') { k.st = 'dead'; k.t = 0; } v.mir = null; play0(e, 'magax_shed'); v.frag = { x: e.x, y: e.y, t: 0 }; fx(e, N + '_transform', e.x, e.y - HH() * 0.7, { s: HH() * 3.5 / 202 }); G.UI.banner('大禍津日神・真身', '第二段'); } }

  function director(enc) {
    const e = R(enc), v = enc.v; if (!e || e.st === 'dead') return;
    v.t++; if (e.inv > 0) e.inv--; if (e.open > 0) e.open--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
    if (e.an === 'hurt' && v.form !== 'maga') play(e, 'hurt');
    if (v.frag) { if (++v.frag.t > 90) v.frag = null; }
    for (const b of v.beams) b.t++; v.beams = v.beams.filter(b => b.t < b.life);
    for (const o of v.orbs) { if (o.t % 4 === 0 && B.inkFx) B.inkFx('DV1', o.x, o.y + HH() * 0.3, HH() * 0.9, ['#8a4ac8', '#ecdcff', '#1a0e24'], { life: 260, spin: 0.06, a: 0.7 }); if (o.t + 1 === o.life && B.inkFx) { B.inkFx('DV4', o.tx, o.ty - HH() * 0.4, HH() * 2.4, ['#8a4ac8', '#ecdcff', '#1a0e24'], { life: 420 }); B.impactFx(o.tx, o.ty, 1.2, ['#8a4ac8', '#ecdcff', '#1a0e24']); }   /* r3.619.0：暗球漩渦＋落地爆散 */ o.t++; const q = Math.min(1, o.t / o.life); o.x = o.sx + (o.tx - o.sx) * q; o.y = o.sy + (o.ty - o.sy) * q;
      if (o.t === o.life) { fx(e, N + '_dark_orb', o.tx, o.ty - HH() * 0.4, { s: HH() * 2.6 / 181 }); if (near(o.tx, o.ty, HH() * 1.4)) hit(e, 1.2); } }
    v.orbs = v.orbs.filter(o => o.t < o.life);
    if (v.mir) v.mir.t++;
    // 主角出手：打鏡子、點火盆
    if (H.act && H.act !== v.lastAct && /atk|skill|ult/.test(H.act.kind)) { v.lastAct = H.act; const hx = H.x + H.face * HH() * 0.4;
      if (v.mir && !v.mir.br && Math.hypot(hx - v.mir.x, (H.y - v.mir.y) * 1.6) < HH() * 0.9 && --v.mir.hp <= 0) { v.mir.br = 1; v.mir.t = 0; G.UI.toast('八咫鏡碎了'); }
      if (v.dark) for (const b of v.braz) if (!b.lit && Math.hypot(hx - b.x, (H.y - b.y) * 1.6) < HH() * 0.9) { b.lit = 1; fx(e, N + '_fire', b.x, b.y - HH() * 1.1, { s: HH() * 0.8 / 143 }); G.UI.toast('火盆 ' + v.braz.filter(x => x.lit).length + '/4'); } }
    if (!H.act) v.lastAct = null;
    if (v.mir && v.mir.br && v.mir.t > 120) v.mir = null;
    if (v.dark) { v.dark.t++; const all = v.braz.every(b => b.lit);
      if (all || v.dark.t > v.dark.life) { v.dark = null; e.shield = 0; if (all) { e.open = S(3); if (e.mv) end(e); play(e, 'hurt'); G.UI.banner('常闇散去', '大禍津日神露出破綻！'); } } }
    // 形態／階段
    const f1 = (e.hp - v.H2) / (e.hpMax - v.H2), f2 = e.hp / v.H2;
    if (v.form !== 'magaz' && e.hp <= v.H2) { e.hp = v.H2; morph(e, 'magaz'); v.ph = 5; return; }
    if (v.form === 'maga' && f1 < 0.4) { morph(e, 'magax'); v.ph = 3; return; }
    const ph = v.form === 'magaz' ? 5 : enc.diff >= 3 && f1 < 0.15 ? 4 : f1 < 0.4 ? 3 : f1 < 0.7 ? 2 : 1;
    if (ph > v.ph && !e.mv) { v.ph = ph; if (ph === 2) { v.cd.dark = 0; G.UI.toast('大禍津日神　黑日將臨'); } if (ph === 4) { v.cd.eclipse = S(1.5); G.UI.toast('日蝕連環'); } enc.cd = S(1.2); }
    if (e.mv || e.st === 'hurt') return;
    if (e.open > 0) { const id = PRE[v.form] + 'idle'; if (e.an !== id && !/hurt|recover/.test(e.an)) play(e, 'idle', true); return; }
    if (enc.cd > 0) { enc.cd--; keep(e); return; }
    const nr = near(e.x, e.y, HH() * 2.4); let k, L;
    if (v.form === 'maga') {
      if (v.ph >= 2 && !v.dark && !(v.cd.dark > 0)) { k = 'dark'; v.cd.dark = S(32); }
      else { L = nr ? ['sweep', 'sweep', 'beam', 'rain', 'mirror'] : ['beam', 'beam', 'rain', 'mirror']; if (!(v.cd.summon > 0) && v.waves < 3 && v.kids.filter(x => x.st !== 'dead').length < 2) L.push('summon'); }
    } else if (v.form === 'magax') {
      if (v.ph >= 4 && !(v.cd.eclipse > 0)) { k = 'eclipse'; v.cd.eclipse = S(20); }
      else L = nr ? ['slam', 'slam', 'roar', 'shard', 'volley', 'beam3'] : ['beam3', 'beam3', 'volley', 'shard', 'rain'];
    } else {
      if (f2 < 0.5 && !(v.cd.ult > 0)) { k = 'ult'; v.cd.ult = S(24); }
      else { L = nr ? ['combo', 'combo', 'thrust', 'blink', 'stance'] : ['thrust', 'leap', 'leap', 'blink', 'orb']; if (!(v.cd.stance > 0)) {} else L = L.filter(x => x !== 'stance'); }
    }
    if (!k) { k = L[Math.floor(Math.random() * L.length)]; if (k === 'summon') v.cd.summon = S(18); if (k === 'stance') v.cd.stance = S(10); }
    begin(e, k); enc.cd = S(v.form === 'magaz' ? rnd(0.5, 0.9) : v.ph === 1 ? rnd(1.0, 1.5) : rnd(0.7, 1.1));
  }
  function keep(e) { const v = e.enc.v, d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), want = HH() * (v.form === 'magaz' ? 1.8 : 2.6), mv = v.form === 'magaz' ? 'walk' : 'float', id = PRE[v.form] + 'idle';
    if (d > want) { if (e.an !== PRE[v.form] + mv) play(e, mv, true); walkTo(e, H.x - sgn(H.x - e.x) * want * 0.9, H.y, v.form === 'magaz' ? 2.2 : 1.6); }
    else if (e.an !== id) play(e, 'idle', true); if (e.an === id) toward(e); }

  /* ---------- 繪製 ---------- */
  function drawUnder(enc) { const v = enc.v, u = U(); if (!u) return;
    for (const b of v.braz) A.draw(u, u.act[N + (b.lit ? '_brazier_lit' : '_brazier_unlit')].f[0], b.x, b.y, HH() * 1.1 / 252, false, 1);
    if (v.dark) for (const b of v.braz) if (!b.lit) G.WARNFX.mark(ctx, b.x, b.y, HH() * 0.6, HH() * 0.24, '255,190,90', true, '點火', v.t);
    if (v.mir) A.draw(u, u.act[N + (v.mir.br ? '_mirror_broken' : '_mirror')].f[0], v.mir.x, v.mir.y, HH() * 1.3 / 256, false, v.mir.br ? Math.max(0, 1 - v.mir.t / 120) : 1);
    if (v.frag) A.draw(u, u.act[N + '_mask_fragments'].f[0], v.frag.x + 30, v.frag.y, HH() * 0.9 / 256, false, Math.max(0, 1 - v.frag.t / 90));
    const E = v.ecl; if (E) { ctx.save(); const e = R(enc);
      for (const o of [0, Math.PI]) { const L = ray(e, E.a + o, HH() * 7); if (E.warn) { ctx.strokeStyle = 'rgba(250,200,90,.7)'; ctx.setLineDash([12, 8]); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(L[0], L[1]); ctx.lineTo(L[2], L[3]); ctx.stroke();
          const a2 = E.a + o + E.dir * 0.5, L2 = ray(e, a2, HH() * 5); ctx.beginPath(); ctx.moveTo(L[0], L[1]); ctx.lineTo(L2[2], L2[3]); ctx.stroke(); } }
      ctx.restore(); } }
  function drawBeam(u, L, w, a) { const fr = u.act[N + '_beam'].f[2], len = Math.hypot(L[2] - L[0], L[3] - L[1]); ctx.save(); ctx.globalAlpha = a; ctx.translate(L[0], L[1] - HH() * 0.6); ctx.rotate(Math.atan2(L[3] - L[1], L[2] - L[0])); ctx.drawImage(u.imgs[fr[7]], fr[0], fr[1], fr[2], fr[3], 0, -w * 0.6, len, w * 1.2); ctx.restore(); }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    for (const b of v.beams) drawBeam(u, b.L, b.w, 1 - b.t / b.life);
    if (v.ecl && !v.ecl.warn) for (const o of [0, Math.PI]) drawBeam(u, ray(e, v.ecl.a + o, HH() * 7), HH() * 0.9, 0.9);
    if (v.shards) { const f = u.act[N + '_shard'].f[0]; for (const [x, y] of v.shards) A.draw(u, f, x, y - HH() * 0.4, HH() * 0.6 / 256, false, 1); }
    const of = u.act[N + '_dark_orb']; for (const o of v.orbs) A.draw(u, A.frameAt(Object.assign({}, of, { loop: true }), o.t * TK), o.x, o.y + HH() * 0.3, HH() * 0.9 / 181, false, 1);
    if (v.ghost) { const fr = B.api.frameOf(e, 'magaz_slash3', 400, false); if (fr) A.draw(u, fr, v.ghost.x, v.ghost.y, B.api.sc(e), B.api.flip(v.ghost.face, 1), 0.35); }
    if (e.guard) { ctx.save(); ctx.strokeStyle = `rgba(255,215,100,${0.6 + 0.3 * Math.sin(v.t * 0.5)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(e.x, e.y, HH() * 0.8, HH() * 0.3, 0, 0, 6.283); ctx.stroke(); ctx.restore(); G.txt('架勢', e.x, e.y - HH() * e.size * 1.2, 12, '#ffd76a', 'center'); }
    if (v.dark) { const g = ctx.createRadialGradient(H.x, H.y - HH() * 0.5, HH() * 1.6, H.x, H.y - HH() * 0.5, HH() * 4.2); g.addColorStop(0, 'rgba(5,0,10,0)'); g.addColorStop(1, 'rgba(5,0,10,0.82)');
      ctx.save(); ctx.fillStyle = g; ctx.fillRect(H.x - 1600, H.y - 900, 3200, 1800); ctx.restore();
      for (const b of v.braz) { if (b.lit) A.draw(u, u.act[N + '_brazier_lit'].f[0], b.x, b.y, HH() * 1.1 / 252, false, 1); else { ctx.save(); ctx.strokeStyle = 'rgba(255,190,90,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(b.x, b.y, HH() * 0.6, HH() * 0.24, 0, 0, 6.283); ctx.stroke(); ctx.restore(); } } }
    if (e.shield > 0 && e.st !== 'dead') G.txt('護盾', e.x, e.y - HH() * e.size * 1.3, 11, '#b090ff', 'center');
    if (e.open > 0 && e.st !== 'dead') G.txt('破綻！', e.x, e.y - HH() * e.size * 1.15, 12, '#ffd76a', 'center'); }

  B.reg('omagatsuhi', { fxK: { rain: 1.2, mirror_glint: 1.5, sleeve: 1.5, summon: 1.3, fire: 1.7, impact: 1.3, roar: 1.5 },   /* r3.582.0：原招特效逐一比對判定範圍後放大 */
    kit: { melee: e => { const f = e.enc.v.form; return f === 'magaz' ? { an: 'slash', off: 1.0, r: 1.7, part: 'SL3', w: 2.4, P: ['#a24bff', '#f3dcff', '#24143a'], m: 1.0 } : f === 'magax' ? { an: 'slam', off: 1.1, r: 1.8, part: 'IM1', w: 2.2, P: ['#a24bff', '#f3dcff', '#24143a'], m: 1.0, n: 1 } : { an: 'sweep', off: 1.0, r: 1.7, part: 'WI4', w: 2.4, P: ['#a24bff', '#f3dcff', '#24143a'], m: 0.8, n: 1 }; },
      close: e => e.enc.v.form === 'magaz' ? { an: 'leap', jump: 1, at: 0.3, max: 3.8 } : null,
      burst: { name: '大禍津日神　禍連！', seq: e => { const f = e.enc.v.form; return f === 'magaz' ? ['combo', 'thrust', 'leap'] : f === 'magax' ? ['beam3', 'slam'] : ['beam', 'rain']; } } },   /* r3.581.0：普攻／近身／爆發 */
    name: '大禍津日神', sub: '禍津日之神', unit: 'b_omagatsuhi', foes: ['kagemusha'], hpK: 18.6, atkK: 1.6, nat: 1, dir: 'right3q', map: ['W_R12_06'],
    actors: [{ id: N, name: '大禍津日神', size: 1.4, moves: [] }], mv: MV, director, drawUnder, drawOver, drawSelf: e => !!e.hide,
    init(enc) { const e = R(enc); const v = enc.v = { ph: 1, form: 'maga', H2: e.hpMax * 0.55 / 1.55, cd: { summon: S(6) }, braz: [], beams: [], orbs: [], kids: [], mir: null, dark: null, shards: null, ecl: null, ghost: null, frag: null, waves: 0, t: 0 };
      const cx = e.x - HH() * 1.4, cy = e.y;
      for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785, p = SC.snap(cx + Math.cos(a) * HH() * 3.8, cy + Math.sin(a) * HH() * 1.8, 'open', 160) || SC.randSpot('open', null, v.braz.map(b => [b.x, b.y]), HH() * 2.4); if (p) v.braz.push({ x: p[0], y: p[1], lit: 1 }); }
      enc.cd = S(1.2); },
    finish(enc) { const v = enc.v; for (const k of v.kids) if (k.st !== 'dead') { k.st = 'dead'; k.t = 0; } v.dark = null; v.orbs = []; v.beams = []; v.shards = null; v.ecl = null; v.ghost = null; },
    preDamage(e) { if (e.hide) return true; 
      if (e.guard && e.mv && e.mv.k === 'stance') { e.mv.cnt = 1; e.guard = 0; G.UI.toast('被看穿了——反擊！'); return true; }
      return false; },
    floor(e) { const v = e.enc.v; return v.form !== 'magaz' ? Math.max(1, v.H2) : null; },   // r3.265.0：第一段不會被打死——改用 26_boss 的階段鎖血（原本墊十億，連鎖命中時會殘留→打不死）；見底由 director 轉真身（幻影 H2＝負值→鎖在 1，由 159 的 4% 判定倒下）
    onDamage(e) { 
      if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; } });
}));

/* ■ 39_boss_ibaraki
 * 說明    : 第五章章中頭目「茨木童子」（雙井木橋 W_R05_03，鬼王戰前一張），P3 原圖（面向右）。
 *           ‧ 原圖尺寸不一：攻擊類片段（爪／投擲／跳／拍）已在圖集放大 1.82 倍、倒地 1.35、斷臂受傷／拍地 1.25；斷臂 0.5、老婦 0.72。
 *           ‧ 斷臂（二階進場一次）：右臂被斬下變成獨立的「鬼腕」敵人（本體血量 5%），鬼腕活著時本體受傷減半；鬼腕會爬向主角揮拳。
 *           ‧ 場上 4 根柱子：投出的鬼腕撞到柱子會停下（躲在柱子後面就安全）。
 *           ‧ 招式：鬼爪二連（完好）／單手掃（斷臂）／鬼腕投擲（直線飛出再收回，撞柱即停）／門上落擊（跳上門頂→落點圈）／
 *                   震門擊（周身震波）／腕連打（二階、鬼腕活著：鬼腕連揮 3 拳）／羅城門之雨（二階：12 秒大雨＋視野變暗）／
 *                   必殺・老婦之計（三階：變成 3 個老婦，6 秒內打中有「鬼角影子」的本尊＝破綻 3 秒；打錯＝煙霧反噬；時間到＝本尊現身大爪）／
 *                   無間・鬼腕歸來・奪臂（四階：1.2 秒預告線，鬼腕飛回本體 0.8 秒；路上打中鬼腕＝攔截、本體硬直 1.5 秒；否則接回 8 秒後再斷；鬼腕已死只剩殘影傷害）。
 * 依賴    : 26_boss（G.BOSS.reg／api 與掛勾 drawSelf／idle／preDamage／onDamage）、03_actors（hurtHero）。
 */
G.MOD(390, '39_boss_ibaraki', (function () {
  'use strict';
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, fx, lane, circle, hit, walkTo, S, rnd, sgn, begin, sc, flip, TK, HH } = B.api;
  const N = 'ibaraki', U = () => A.get('b_ibaraki'), R = G.FN.unit0;
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const toward = e => { e.face = sgn(H.x - e.x) || e.face; };
  function knock(e, px) { for (let i = 0; i < 6; i++) { const nx = H.x + sgn(H.x - e.x) * px / 6; if (SC.walkable(nx, H.y)) H.x = nx; } }
  /* 前方弧 */
  function claw(e, m, at, tl, mul) { if (m.t === at) { toward(e); m.cx = e.x + e.face * HH() * 0.9; circle(m.cx, e.y, HH() * 1.15, S(tl)); mf(e, 'pre', { t: S(tl) }); }
    if (m.t === at + S(tl)) { if (mf(e, 'claw', { x: m.cx, y: e.y, r: 1.15, i: at > 1 ? 1 : 0, br: e.broken })) { /* 新特效 */ } else { fx(e, N + '_claw_arc', m.cx, e.y - HH() * 0.6, { s: HH() * 1.8 / 54 }); if (B.clawFx) B.clawFx(m.cx, e.y - HH() * 0.6, HH() * SC.depth(e.y) * 1.6, e.face, null, e.broken ? 'CL8' : 'CL2');   /* r3.612.0：鬼爪痕（舊圖太小看不到） */ } if (near(m.cx, e.y, HH() * 1.15)) hit(e, mul); } }
  /* 投擲線段：撞柱停 */
  function throwEnd(v, x0, y0, dx, dy, L) { let ex = x0, ey = y0; for (let i = 1; i <= 30; i++) { const px = x0 + dx * L * i / 30, py = y0 + dy * L * i / 30;
      if (v.pillars.some(p => Math.hypot(px - p.x, (py - p.y) * 1.6) < HH() * 0.45) || !SC.walkable(px, py)) { return [ex, ey, 1]; } ex = px; ey = py; } return [ex, ey, 0]; }
  /* ================= 招式畫面（B.mf 呼叫；圖用 431 特效庫）=================
   * X.wr(o.r)＝剛好蓋滿紅圈的寬；X.L 等級：1 第一階段、2 第二階段起、3 修羅與無間 */
  const VF = {
    /* 起手：鬼氣往手上聚（o.t＝起手格數） */
    pre(X, o) { X.gather('b.ember', 7 + X.L * 2, o.t || 28, 1.3, { p: 'crimson' }); if (X.L > 1) X.follow('fRage', 0, 0.55, 1.7, { life: (o.t || 28) + 6, a: 0.7 }); },
    /* 鬼爪：紫金鬼爪由上抓下、第二爪反向；二階起多一道紅爪，修羅再加鬼火從地上竄起 */
    claw(X, o) { const W = X.wr(o.r), y0 = o.y - 0.6 * X.h, up = o.i ? -1 : 1; X.c(o.br ? 'bRed' : 'dClaw', o.x, y0, W * 1.02, { life: 24, s0: 0.7, sd: 5, sy: up, gl: 0.25 });
      X.at(3, () => { X.c('hHeavy', o.x + X.f * 0.25 * X.h, y0, W * 0.72, { life: 17, s0: 0.5, gl: 0.2 }); X.g('eCrk', o.x, o.y, W * 0.85, { life: 70, fo: 30 }); X.dust(o.x, o.y, W * 0.7); X.bits('b.ember', o.x, y0, 8, { p: 'crimson', sp: 4.2, up: 0.8 }); X.shake(4); });
      if (X.L > 1) X.at(6, () => X.c('bRed', o.x, y0, W * 1.15, { life: 22, s0: 0.75, sy: -up, gl: 0.3 })); if (X.L > 2) X.at(8, () => X.b('fStomp', o.x, o.y, W * 0.95, { life: 28 })); },
    /* 鬼腕飛行的尾勁、撞柱、命中 */
    fly(X, o) { X.c('FI7', 0, 0, 1.9, { p: 'crimson', life: o.life, lp: 6, s0: 0.7, gl: 0.2, at: o.at }); },
    trail(X, o) { if (o.i % 3 === 0) X.c('b.flame', o.x - o.d * 0.4 * X.h, o.y - 0.5 * X.h, 0.75, { p: 'crimson', life: 20, rot: -1.5708 * o.d, a: 0.8, s0: 1, grow: -0.6, fo: 14 }); X.bits('b.ember', o.x, o.y - 0.5 * X.h, 1, { p: 'crimson', sp: 1.6, up: 0.6 }); },
    pillar(X, o) { X.b('eBImp', o.x, o.y, 2.3, { life: 30 }); X.c('hHeavy', o.x, o.y - 0.5 * X.h, 2.0, { life: 18, f: o.d, gl: 0.3 }); X.g('eCrk', o.x, o.y, 2.0, { life: 80 }); X.bits('b.rock', o.x, o.y - 0.5 * X.h, 9, { p: 'stone', sp: 3.4, up: 1.4 }); X.shake(6); },
    /* 門上落擊：起跳塵、下墜拖影、落地地裂；二階起外圈岩刺，修羅紅焰柱 */
    leap(X, o) { X.dust(X.s.x, X.s.y, 2.2); X.g('eCrk', X.s.x, X.s.y, 1.7, { life: 60 }); X.shake(3); },
    fall(X, o) { X.c('fComet', o.x, o.y, 2.6, { life: 9, fi: 1, fo: 2, rot: 1.5708, f: 1, at: t => [o.x, o.y - (2.9 - 2.5 * Math.min(1, t / 8)) * X.h, 1.5708] }); },
    drop(X, o) { const W = X.wr(o.r); X.b('hImp', o.x, o.y, W * 0.95, { life: 38 }); X.g('eSlam', o.x, o.y, W * 1.08, { life: 34 }); X.g('eCrk', o.x, o.y, W * 1.0, { life: 100, fo: 36 }); X.b('eStomp', o.x, o.y, W * 0.9, { life: 30 }); X.bits('b.rock', o.x, o.y, 9, { p: 'stone', sp: 3.6, up: 2.2 }); X.shake(9);
      if (X.L > 1) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; X.b('hGr2', o.x + Math.cos(a) * o.r * 0.86 * X.h, o.y + Math.sin(a) * o.r * 0.38 * X.h, 1.15, { life: 32, wt: 4 + i % 4, f: Math.cos(a) < 0 ? -1 : 1 }); } if (X.L > 2) X.b('dTyr', o.x, o.y, W * 0.6, { life: 44, wt: 5 }); },
    /* 震門擊：周身地裂一圈一圈往外推 */
    quake(X, o) { const W = X.wr(o.r); if (o.nm) { X.g('eSlam', o.x, o.y, W * 0.98, { life: 26, s0: 0.35, sd: 9, a: 0.85 }); X.g('eCrk', o.x, o.y, W * 0.62, { life: 60, fo: 24, s0: 0.4, sd: 8 }); X.dust(o.x - W * 0.3 * X.h, o.y, 1.2, 1); X.dust(o.x + W * 0.3 * X.h, o.y, 1.2, 1); X.bits('b.rock', o.x, o.y, 7, { p: 'stone', sp: 3.6, up: 2.0 }); return; }   /* 普攻：只有震波和小裂痕，大岩柱留給招式 */
      X.g('eSlam', o.x, o.y, W * 1.06, { life: 40, s0: 0.35, sd: 11 }); X.g('eCrk', o.x, o.y, W * 0.95, { life: 110, fo: 40, s0: 0.4, sd: 8 }); X.b('eStomp', o.x, o.y, W * 0.72, { life: 32 });
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.4, q = o.r * 0.78 * X.h; X.at(3 + i % 3 * 2, () => X.b('eErup', o.x + Math.cos(a) * q, o.y + Math.sin(a) * q * 0.45, 1.5, { life: 30, f: Math.cos(a) < 0 ? -1 : 1 })); } X.shake(9);
      if (X.L > 1) X.at(8, () => { X.g('dShri', o.x, o.y, W * 1.0, { life: 30, s0: 0.4, sd: 14, flat: 0.45 }); X.dust(o.x, o.y, W * 0.9); }); if (X.L > 2) X.at(6, () => X.g('eGlow', o.x, o.y, W * 0.85, { life: 60, flat: 0.5 })); },
    /* 鬼腕落拳 */
    punch(X, o) { const W = X.wr(o.r); X.b('eBImp', o.x, o.y, W * 1.0, { life: 28 }); X.c('hHeavy', o.x, o.y - 0.45 * X.h, W * 0.9, { life: 15, rot: 1.2, s0: 0.5 }); X.g('eCrk', o.x, o.y, W * 0.85, { life: 60 }); X.shake(4); },
    /* 變身煙、現形、終結大爪 */
    smoke(X, o) { for (let i = 0; i < 4; i++) X.c(i % 2 ? 'tpE1' : 'tpA2', o.x + (i % 2 ? 0.42 : -0.4) * (i > 1 ? 0.6 : 1) * X.h, o.y - (i > 1 ? 1.05 : 0.5) * X.h, i > 1 ? 1.35 : 1.6, { p: 'dusk', life: 48, wt: i * 2, s0: 0.4, sd: 14, grow: 0.35, fo: 22, f: i % 2 ? -1 : 1 }); X.c('dVeil', o.x, o.y - 0.7 * X.h, 1.5, { life: 34, s0: 0.6, a: 0.8, fo: 16 }); X.bits('b.ember', o.x, o.y - 0.6 * X.h, 8, { p: 'dark', sp: 1.8, up: 1.0, g: -0.6, lf: 1.4 }); },
    reveal(X, o) { X.c('dDev', o.x, o.y - 0.7 * X.h, 3.0, { life: 44, s0: 0.5 }); X.follow('fRage', 0, 0.55, 2.3, { life: 46 }); X.bits('b.ember', o.x, o.y - 0.6 * X.h, 12, { p: 'crimson', sp: 3.4, up: 1.2 }); X.shake(4); },
    big(X, o) { const W = X.wr(o.r), y0 = o.y - 0.6 * X.h; for (let i = 0; i < 2; i++) X.c('dClaw', o.x, y0, W * 1.05, { life: 26, wt: i * 4, s0: 0.65, sy: i ? -1 : 1, gl: 0.3 }); X.at(8, () => { X.c('bRed', o.x, y0, W * 1.15, { life: 26, s0: 0.7, gl: 0.35 }); X.b('hImp', o.x, o.y, W * 0.8, { life: 34 }); X.g('eCrk', o.x, o.y, W * 1.0, { life: 100 }); X.bits('b.ember', o.x, y0, 14, { p: 'crimson', sp: 5, up: 1 }); X.shake(9); }); if (X.L > 1) X.at(10, () => X.b('fStomp', o.x, o.y, W * 1.0, { life: 30 })); },
    /* 斷臂、接臂 */
    sever(X, o) { X.c('sCrim', X.x(0.3), X.y(0.7), 2.6, { life: 24, s0: 0.6, gl: 0.3 }); X.c('dDrain', o.x, o.y - 0.4 * X.h, 2.2, { life: 34, wt: 3 }); X.bits('b.drop', X.x(0.4), X.y(0.7), 14, { p: 'blood', sp: 3.6, up: 1.8 }); X.shake(6); },
    attach(X, o) { X.follow('fRage', 0, 0.6, 2.6, { life: 60 }); X.g('dShri', X.s.x, X.s.y, 3.6, { life: 40, s0: 0.3, sd: 16, flat: 0.45 }); X.bits('b.ember', X.s.x, X.y(0.6), 14, { p: 'crimson', sp: 3.6, up: 1.4 }); X.shake(6); },
    /* 羅城門之雨：雨珠斜落、落地水花 */
    rain(X, o) { for (let i = 0; i < 11; i++) { const x = o.x + X.rnd(-5.2, 5.8) * X.h, y = o.y - X.rnd(0.8, 3.8) * X.h; X.c('b.drop', x, y, X.rnd(0.11, 0.16), { p: 'snow', f: 1, life: 14, fi: 1, fo: 2, s0: 1, sx: 0.42, sy: 3.4, gl: 0.4, rot: 0.24, vx: -0.065 * X.h, vy: 0.27 * X.h, a: 1 }); } if (o.i % 3 === 0) X.g('WA8', o.x + X.rnd(-4.5, 4.5) * X.h, o.y + X.rnd(-0.7, 0.9) * X.h, 0.55, { p: 'mist', life: 16, a: 0.75 }); },
    /* 震開：鬼氣從身上炸開 */
    shock(X, o) { const W = X.wr(o.r); X.follow('fRage', 0, 0.55, 2.8, { life: 34, s0: 0.4, sd: 8, gl: 0.2 }); X.g('dShri', o.x, o.y, W * 1.04, { life: 34, s0: 0.25, sd: 12, flat: 0.45 }); X.g('eSlam', o.x, o.y, W * 1.0, { life: 30, wt: 3, s0: 0.4, sd: 10 }); X.g('eCrk', o.x, o.y, W * 0.7, { life: 80 }); X.bits('b.ember', o.x, o.y - 0.5 * X.h, 14, { p: 'crimson', sp: 5.4, up: 1.2 }); X.dust(o.x, o.y, W * 0.7); },
    /* 普攻、跳撲落地、爆發開場 */
    jab(X, o) { const W = X.wr(o.r) * 0.86, y0 = o.y - 0.6 * X.h; X.c(X.s.broken ? 'bRed' : 'dClaw', o.x, y0, W, { life: 20, s0: 0.7, sy: o.i % 2 ? -1 : 1, gl: 0.2 }); X.dust(o.x, o.y, 1.5); if (o.last) X.at(2, () => { X.c('hHeavy', o.x + X.f * 0.3 * X.h, y0, W * 0.75, { life: 16, gl: 0.2 }); X.g('eCrk', o.x, o.y, W * 0.7, { life: 50 }); X.shake(4); }); },
    land(X, o) { X.b('hImp', o.x, o.y, 2.4, { life: 30 }); X.g('eCrk', o.x, o.y, 2.0, { life: 60 }); X.g('eSlam', o.x, o.y, 2.3, { life: 26 }); },
    cue(X) { X.follow('fRage', 0, 0.55, 2.5, { life: 46, gl: 0.2 }); X.bits('b.ember', X.s.x, X.y(0.7), 12, { p: 'crimson', sp: 3.2, up: 1.4 }); X.g('dShri', X.s.x, X.s.y, 2.8, { life: 30, s0: 0.3, sd: 12, flat: 0.45 }); }
  };
  const mf = (e, k, o) => B.mf(e, k, o);
  /* 鬼腕身上的火尾：跟著 v.fly 走；back＝第幾格起往回飛（方向相反） */
  const flyAt = (v, d, back) => t => v.fly ? [v.fly.x - (t < back ? d : -d) * HH() * 0.35, v.fly.y - HH() * 0.5, (t < back ? d : -d) < 0 ? Math.PI : 0] : null;
  const MV = {
    /* 鬼爪二連（完好）／單手掃（斷臂）：預兆 0.5s → 爪；完好再接第二爪 */
    claw: { go(e, m) { play(e, e.broken ? 'sweep' : 'claw'); },
      step(e, m) { claw(e, m, 1, 0.5, 1.0); if (!e.broken) { if (m.t === S(0.75)) play(e, 'claw'); claw(e, m, S(0.75), 0.4, 1.1); } return m.t > (e.broken ? S(1.0) : S(1.6)); } },
    /* 鬼腕投擲（完好）：預兆 0.7s（直線 6 身，撞柱即止）→ 飛出 0.4s → 停 0.3s → 收回 0.4s；途中都會打人 */
    throw: { go(e, m) { toward(e); play(e, 'throw'); const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1; m.dx = dx / d; m.dy = dy / d * 0.7;
        m.end = throwEnd(e.enc.v, e.x, e.y - 2, m.dx, m.dy, HH() * 6); lane(e.x, e.y, m.end[0], m.end[1], HH() * 0.8, S(0.7)); },
      step(e, m) { const v = e.enc.v;
        if (m.t === 2) mf(e, 'pre', { t: S(0.6) });
        if (m.t === S(0.7)) { e.broken = 1; v.fly = { x: e.x, y: e.y, t: 0 }; play(e, 'idle', true); mf(e, 'fly', { life: S(1.1), at: flyAt(v, m.end[0] < e.x ? -1 : 1, S(0.7)) }); }
        if (v.fly && m.t > S(0.7)) { const k = m.t - S(0.7), q = k < S(0.4) ? k / S(0.4) : k < S(0.7) ? 1 : Math.max(0, 1 - (k - S(0.7)) / S(0.4));
          v.fly.x = e.x + (m.end[0] - e.x) * q; v.fly.y = e.y + (m.end[1] - e.y) * q; v.fly.t++; if (q < 1 && k % 2 === 0) mf(e, 'trail', { x: v.fly.x, y: v.fly.y, d: (k < S(0.4) ? 1 : -1) * (m.dx < 0 ? -1 : 1), i: k >> 1 });
          if (!m.hit && near(v.fly.x, v.fly.y, HH() * 0.55) && hit(e, 1.1)) m.hit = 1;
          if (k === S(0.4) && m.end[2]) { if (mf(e, 'pillar', { x: m.end[0], y: m.end[1], d: m.dx < 0 ? -1 : 1 })) { /* 新特效 */ } else { if (!(B.fxNew && B.fxNew('ibaraki_ember_burst', m.end[0], m.end[1], HH() * SC.depth(m.end[1]) * 2.2, 1))) fx(e, N + '_arm_burst', m.end[0], m.end[1] - HH() * 0.4, { s: HH() * 1.4 / 9 }); if (B.impactFx) B.impactFx(m.end[0], m.end[1], 1.2);   /* r3.612.0：撞柱改新版爆炸（舊圖 9px 放大成方塊） */ } G.UI.toast('鬼腕撞上柱子'); }
          if (k >= S(1.1)) { v.fly = null; e.broken = v.severed ? 1 : 0; } }
        return m.t > S(2.0); },
      stop(e) { const v = e.enc.v; v.fly = null; e.broken = v.severed ? 1 : 0; } },
    /* 門上落擊：跳上門頂（0.6s 消失）→ 落點圈 0.8s → 落下＋震波 */
    jump: { go(e, m) { play(e, 'jump'); m.ph = 0; },
      step(e, m) { const v = e.enc.v;
        if (m.ph === 0 && m.t === S(0.45)) { m.ph = 1; e.hide = 1; m.t0 = m.t; mf(e, 'leap'); }
        if (m.ph === 1 && m.t - m.t0 === S(0.4)) { const p = SC.snap(H.x, H.y, 'walk', 120) || [H.x, H.y]; m.x = p[0]; m.y = p[1]; circle(m.x, m.y, HH() * 1.4, S(0.8), '230,90,60'); v.drop = { x: m.x, y: m.y }; }
        if (m.ph === 1 && m.t - m.t0 === S(1.2) - 8) mf(e, 'fall', { x: m.x, y: m.y });
        if (m.ph === 1 && m.t - m.t0 === S(1.2)) { m.ph = 2; e.hide = 0; v.drop = null; e.x = m.x; e.y = m.y; toward(e); play(e, 'slam'); if (!mf(e, 'drop', { x: e.x, y: e.y, r: 1.4 })) { fx(e, N + '_impact', e.x, e.y, { s: HH() * 2 / 45 }); if (B.crack) B.crack(e.x, e.y, 2.4);   /* r3.581.0 */ fx(e, N + '_shock_wave', e.x, e.y, { s: HH() * 3 / 95 }); SC.shake = 6; }
          if (near(e.x, e.y, HH() * 1.4)) hit(e, 1.3); m.t0 = m.t; }
        return m.ph === 2 && m.t - m.t0 > S(0.8); },
      stop(e) { e.hide = 0; e.enc.v.drop = null; } },
    /* 震門擊：預兆 0.7s（周身圈）→ 拍地震波（擊退） */
    slam: { go(e, m) { play(e, 'idle', true); circle(e.x, e.y, HH() * 2.0, S(0.7)); mf(e, 'pre', { t: S(0.65) }); },
      step(e, m) { if (m.t === S(0.7) - S(0.28)) play(e, 'slam');
        if (m.t === S(0.7)) { if (!mf(e, 'quake', { x: e.x, y: e.y, r: 2.0 }) && !(B.stompFx && B.stompFx(e.x, e.y, 2.0))) fx(e, N + '_shock_wave', e.x, e.y, { s: HH() * 4 / 95 }); SC.shake = 6;   /* r3.612.0：震門擊＝地裂＋碎石 */ if (near(e.x, e.y, HH() * 2.0) && hit(e, 1.0)) knock(e, HH() * 1.0); }
        return m.t > S(1.3); } },
    /* 腕連打（二階、鬼腕活著）：鬼腕連揮 3 拳（各預兆 0.5s） */
    rush: { go(e, m) { play(e, 'idle', true); const a = e.enc.v.arm; if (a) a.q = 3; G.UI.toast('鬼腕連打！'); }, step(e, m) { return m.t > S(0.6); } },
    /* 羅城門之雨（二階）：12s 大雨＋視野變暗 */
    rain: { go(e, m) { play(e, 'idle', true); e.enc.v.rain = { t: 0, life: S(12) }; G.UI.banner('羅城門之雨', '視野變暗了'); }, step(e, m) { return m.t > S(0.8); } },
    /* 必殺・老婦之計（三階） */
    ult: { go(e, m) { const v = e.enc.v; G.UI.banner('必殺・老婦之計', '找出有鬼角影子的本尊！'); if (!mf(e, 'smoke', { x: e.x, y: e.y }) && !(B.smokeFx && B.smokeFx(e.x, e.y, HH() * SC.depth(e.y) * 1.2))) fx(e, N + '_disguise_smoke', e.x, e.y - HH() * 0.5, { s: HH() * 2.4 / 95 });
        v.dis = { t: 0, life: S(6) }; e.nobar = 1; v.fakes = [];
        for (let i = 0; i < 2; i++) { const p = SC.snap(e.x + (i ? 1 : -1) * HH() * 2.6, e.y + (i ? 25 : -25), 'open', 200) || [e.x + (i ? 60 : -60), e.y];
          const f = Object.assign({}, e, { fake: 1, mv: null, st: 'walk', boss: false, nobar: 1, hp: 1e9, hpMax: 1e9, x: p[0], y: p[1], idx: 30 + i, flash: 0, kb: 0, inv: 0, wt: rnd(0, 6) });
          if (!mf(e, 'smoke', { x: f.x, y: f.y }) && !(B.smokeFx && B.smokeFx(f.x, f.y, HH() * SC.depth(f.y) * 1.2))) fx(e, N + '_disguise_smoke', f.x, f.y - HH() * 0.5, { s: HH() * 2.4 / 95 }); v.fakes.push(f); G.E.push(f); }
        // 三人互換位置（本尊不一定在中間）
        const all = [e].concat(v.fakes), ps = all.map(o => [o.x, o.y]).sort(() => Math.random() - 0.5); all.forEach((o, i) => { o.x = ps[i][0]; o.y = ps[i][1]; }); },
      step(e, m) { const v = e.enc.v;
        if (v.dis && m.t % 40 === 0) for (const o of [e].concat(v.fakes)) { o.tx = o.x + rnd(-1, 1) * HH() * 1.2; o.ty = o.y + rnd(-1, 1) * 30; }
        if (v.dis) { for (const o of [e].concat(v.fakes)) if (o.tx !== undefined) { const p = SC.snap(o.tx, o.ty, 'walk', 60); if (p) walkTo(o, p[0], p[1], 0.9); } if (m.t >= S(6)) { reveal(e, 0); m.t0 = m.t; const q = SC.snap(H.x - (sgn(H.x - e.x) || 1) * HH() * 1.1, H.y, 'walk', 120); if (q) { e.x = q[0]; e.y = q[1]; } toward(e); m.cx = e.x + e.face * HH() * 1.0; circle(m.cx, e.y, HH() * 1.6, S(0.6)); mf(e, 'pre', { t: S(0.55) }); play(e, 'idle', true); } return false; }
        if (m.t0 !== undefined) { const k = m.t - m.t0; if (k === S(0.6) - S(0.3)) play(e, e.broken ? 'sweep' : 'claw');
          if (k === S(0.6)) { if (!mf(e, 'big', { x: m.cx, y: e.y, r: 1.6 })) fx(e, N + '_claw_arc', m.cx, e.y - HH() * 0.6, { s: HH() * 2.6 / 54 }); if (near(m.cx, e.y, HH() * 1.6)) hit(e, 1.5); }
          return k > S(1.1); }
        return m.t > (m.won || 0) + S(0.3); },
      stop(e) { const v = e.enc.v; if (v.dis) reveal(e, 0, 1); } },
    /* 無間・鬼腕歸來・奪臂 */
    armback: { go(e, m) { const v = e.enc.v, a = v.arm; play(e, 'idle', true); G.UI.banner('鬼腕歸來', '在鬼腕飛回途中打中它！');
        m.sx = a && a.st !== 'dead' ? a.x : (v.armX || e.x + HH() * 3); m.sy = a && a.st !== 'dead' ? a.y : (v.armY || e.y); m.live = !!(a && a.st !== 'dead');
        lane(m.sx, m.sy, e.x, e.y, HH() * 0.9, S(1.2), m.live ? '230,90,60' : '160,160,180'); if (m.live) a.hold = 1; },
      step(e, m) { const v = e.enc.v, a = v.arm;
        if (m.t > S(1.2) && m.t <= S(2.0)) { const q = (m.t - S(1.2)) / S(0.8); v.fly = { x: m.sx + (e.x - m.sx) * q, y: m.sy + (e.y - m.sy) * q, t: m.t, echo: !m.live }; if (m.t === S(1.2) + 1) mf(e, 'fly', { life: S(0.8), at: flyAt(v, e.x < m.sx ? -1 : 1, 999) }); if (m.t % 2 === 0) mf(e, 'trail', { x: v.fly.x, y: v.fly.y, d: e.x < m.sx ? -1 : 1, i: m.t >> 1 });
          if (m.live && a) { a.x = v.fly.x; a.y = v.fly.y; a.flying = 1; if (a.cut) { v.fly = null; a.flying = 0; a.hold = 0; e.open = S(1.5); play(e, 'hurt'); G.UI.toast('攔下鬼腕了！'); return true; } }
          if (!m.hit && near(v.fly.x, v.fly.y, HH() * 0.55) && hit(e, 1.0)) m.hit = 1; }
        if (m.t === S(2.0)) { v.fly = null; mf(e, 'attach'); if (m.live && a) { a.flying = 0; a.hold = 0; a.home = 1; e.broken = 0; e.shield = 0; v.attach = S(8); G.UI.toast('鬼腕接回去了'); } }
        return m.t > S(2.4); },
      stop(e) { const v = e.enc.v; v.fly = null; if (v.arm) { v.arm.flying = 0; v.arm.hold = 0; } } }
  };
  function reveal(e, ok, quiet) { const v = e.enc.v; v.dis = null; e.nobar = 0; for (const f of v.fakes) { f.st = 'dead'; f.alpha = 0; if (!mf(e, 'smoke', { x: f.x, y: f.y }) && !(B.smokeFx && B.smokeFx(f.x, f.y, HH() * SC.depth(f.y) * 1.2))) fx(e, N + '_disguise_smoke', f.x, f.y - HH() * 0.5, { s: HH() * 2.4 / 95 }); }
    G.E = G.E.filter(x => !v.fakes.includes(x)); v.fakes = []; if (!mf(e, 'reveal', { x: e.x, y: e.y })) fx(e, N + '_reveal_glow', e.x, e.y - HH() * 0.2, { s: HH() * 2.6 / 95 });
    if (ok) { e.open = S(3); play(e, 'hurt'); if (!quiet) G.UI.banner('識破了！', '茨木童子露出破綻'); } }
  /* 斷臂 */
  function sever(e) { const v = e.enc.v; v.severed = 1; e.broken = 1; e.shield = 0.5; play(e, 'hurt'); G.UI.banner('斷臂', '鬼腕活著時本體受傷減半');
    const p = SC.snap(e.x + e.face * HH() * 1.2, e.y + 10, 'walk', 120) || [e.x, e.y]; if (!mf(e, 'sever', { x: p[0], y: p[1] })) fx(e, N + '_arm_burst', p[0], p[1] - HH() * 0.3, { s: HH() * 1.6 / 9 });
    const a = Object.assign({}, e, { arm: 1, body: e, mv: null, st: 'walk', boss: false, nobar: 0, hp: 1e9, hpMax: 1e9, hp2: Math.round(e.hpMax * 0.05), hpMax2: Math.round(e.hpMax * 0.05), x: p[0], y: p[1], idx: 40, flash: 0, kb: 0, cd: S(1.5), q: 0, pt: 0, broken: 0, shield: 0, open: 0, inv: 0 });
    v.arm = a; G.E.push(a); }
  function armStep(a) { const e = a.body, v = e.enc.v; a.t++; if (a.flash > 0) a.flash--; a.kb = 0;
    if (a.cut) { a.alpha = Math.max(0, (a.alpha || 1) - 0.03); return; }
    if (a.home) { a.x = e.x; a.y = e.y; if (v.attach > 0 && --v.attach === 0) { a.home = 0; sever0(e, a); } return; }
    if (a.hold || a.flying) return;
    if (a.pt > 0) { a.pt++; if (a.pt === S(0.5)) { if (mf(e, 'punch', { x: a.cx, y: a.y, r: 0.9 })) { /* 新特效 */ } else { fx(e, N + '_impact', a.cx, a.y, { s: HH() * 1.4 / 45 }); if (B.impactFx) { B.impactFx(a.cx, a.y, 0.9); B.clawFx(a.cx, a.y - HH() * 0.45, HH() * SC.depth(a.y) * 1.1, a.face || 1, null, 'SL7'); }   /* r3.612.0：鬼腕拳擊 */ } if (near(a.cx, a.y, HH() * 0.9)) hit(e, 0.6); a.an2 = 'punch'; a.at2 = 0; } if (a.pt > S(0.9)) { a.pt = 0; a.cd = a.q > 0 ? S(0.2) : S(2.0); } return; }
    const d = Math.hypot(H.x - a.x, (H.y - a.y) * 1.5);
    if (--a.cd <= 0 && d < HH() * 1.7) { if (a.q > 0) a.q--; a.face = sgn(H.x - a.x) || 1; a.cx = a.x + a.face * HH() * 0.6; a.pt = 1; circle(a.cx, a.y, HH() * 0.9, S(0.5)); return; }
    if (d > HH() * 0.9) { a.an2 = 'crawl'; walkTo(a, H.x - sgn(H.x - a.x) * HH() * 0.8, H.y, a.q > 0 ? 2.6 : 1.5); } else a.an2 = 'idle'; }
  function sever0(e, a) { e.broken = 1; e.shield = 0.5; a.x = e.x + e.face * HH() * 1.2; a.y = e.y + 10; a.cd = S(1.5); if (!mf(e, 'sever', { x: a.x, y: a.y })) fx(e, N + '_arm_burst', a.x, a.y - HH() * 0.3, { s: HH() * 1.6 / 9 }); G.UI.toast('鬼腕又斷開了'); }

  function director(enc) {
    const e = R(enc), v = enc.v; if (!e || e.st === 'dead') return;
    v.t++; if (e.inv > 0) e.inv--; if (e.open > 0) e.open--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
    if (v.rain) { v.rain.t++; if (v.rain.t > v.rain.life) v.rain = null; else if (mf(e, 'rain', { x: H.x, y: H.y, i: v.rain.t })) { /* 新特效 */ } else if (v.rain.t % 3 === 0 && B.rainSplash) for (let i = 0; i < 2; i++) B.rainSplash(H.x + rnd(-1, 1) * HH() * 5, H.y + rnd(-0.6, 0.6) * HH() * 1.2); }   /* r3.613.0：雨落地水花 */
    if (v.dis) v.dis.t++;
    const a = v.arm; if (a) { armStep(a); if (a.cut && !a.alpha) { G.E = G.E.filter(x => x !== a); v.armX = a.x; v.armY = a.y; v.arm = null; e.shield = 0; } }
    const hp = e.hp / e.hpMax, ph = enc.diff >= 3 && hp < 0.15 ? 4 : hp < 0.33 ? 3 : hp < 0.66 ? 2 : 1;
    if (ph > v.ph && !e.mv && !v.dis) { v.ph = ph; e.inv = S(1.2); enc.cd = S(1.6); G.UI.toast(['', '', '茨木童子　怒髮衝冠', '茨木童子　詭計', '鬼腕　歸來'][ph]);
      if (ph >= 2 && !v.severed) sever(e); if (ph === 2) v.cd.rain = S(4); if (ph === 3) v.cd.ult = S(2.4); if (ph === 4) v.cd.armback = S(2); return; }
    if (e.mv || e.st === 'hurt') return;
    if (e.open > 0) { if (e.an !== 'hurt' && e.an !== 'idle') play(e, 'idle', true); return; }
    if (enc.cd > 0) { enc.cd--; keep(e); return; }
    const nr = near(e.x, e.y, HH() * 2.0); let k;
    if (v.ph >= 4 && !(v.cd.armback > 0) && v.severed && !(v.attach > 0)) { k = 'armback'; v.cd.armback = S(20); }
    else if (v.ph >= 3 && !(v.cd.ult > 0)) { k = 'ult'; v.cd.ult = S(22); }
    else { const L = nr ? ['claw', 'claw', 'slam', 'jump'] : ['jump', 'claw'];
      if (!e.broken) L.push('throw', 'throw');
      if (v.ph >= 2) { if (!v.rain && !(v.cd.rain > 0)) L.push('rain'); if (v.arm && !v.arm.cut && !v.arm.home && !(v.cd.rush > 0)) L.push('rush'); }
      k = L[Math.floor(Math.random() * L.length)]; if (k === 'rain') v.cd.rain = S(24); if (k === 'rush') v.cd.rush = S(10); }
    begin(e, k); enc.cd = S(v.ph === 1 ? rnd(0.9, 1.4) : rnd(0.6, 1.0));
  }
  function keep(e) { const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), want = HH() * 1.6;
    if (d > want) { if (e.an !== 'walk') play(e, 'walk', true); walkTo(e, H.x - sgn(H.x - e.x) * want * 0.9, H.y, 2.0); } else if (e.an !== 'idle') play(e, 'idle', true); if (e.an === 'idle') toward(e); }

  /* ---------- 繪製 ---------- */
  function babaDraw(o, u) { const r = u.act[N + (o.moving ? '_baba_walk_right3q' : '_baba_idle_right3q')], fr = A.frameAt(Object.assign({}, r, { loop: true }), G.t * TK + (o.wt || 0) * 100); A.draw(u, fr, o.x, o.y, sc(o), flip(o.face, 1), 1); }
  function drawSelf(e) { const u = U(); if (!u) return true; const v = e.enc.v;
    if (e.arm) { if (e.home) return true; const n = e.flying ? 'arm_fly' : e.an2 === 'punch' && e.pt === 0 ? 'arm_punch' : e.pt > 0 ? 'arm_idle' : e.an2 === 'crawl' ? 'arm_crawl' : 'arm_idle', r = u.act[N + '_' + n + '_right3q'];
      const fr = A.frameAt(Object.assign({}, r, { loop: n !== 'arm_punch' }), (G.t + e.idx) * TK), s = sc(e);
      /* r3.596.0：拿掉頭目腳下的硬邊影子 */
      A.draw(u, fr, e.x, e.y - (e.flying ? HH() * 0.4 : 0), s, flip(e.face, 1), e.alpha); if (e.flash > 0) { ctx.save(); ctx.globalAlpha = e.flash / 12; A.draw(u, fr, e.x, e.y, s, flip(e.face, 1), 0.5); ctx.restore(); }
      if (!e.cut) { const w = 40, y = e.y - HH() * 0.9; ctx.fillStyle = 'rgba(10,6,6,.75)'; ctx.fillRect(e.x - w / 2 - 1, y - 1, w + 2, 5); ctx.fillStyle = G.C.red; ctx.fillRect(e.x - w / 2, y, w * Math.max(0, e.hp2) / e.hpMax2, 3); }
      return true; }
    if (e.fake || (!e.arm && v.dis)) { e.moving = e.tx !== undefined && Math.hypot(e.tx - e.x, e.ty - e.y) > 4;
      if (!e.fake) { const hs = u.act[N + (e.broken ? '_horn_shadow_arm_missing' : '_horn_shadow')].f[0]; A.draw(u, hs, e.x, e.y + 4, HH() * 1.3 / 232, flip(e.face, 1), 0.55); }
      else { /* r3.596.0：拿掉頭目腳下的硬邊影子 */ }
      babaDraw(e, u); return true; }
    return !!e.hide; }
  function drawUnder(enc) { const v = enc.v, u = U(); if (!u) return;
    for (const p of v.pillars) A.draw(u, u.act[N + '_pillar'].f[0], p.x, p.y, HH() * 2.2 / 256, false, 1);
    if (v.drop) { ctx.save(); ctx.fillStyle = 'rgba(20,10,10,.45)'; ctx.beginPath(); ctx.ellipse(v.drop.x, v.drop.y, HH() * 0.8, HH() * 0.3, 0, 0, 6.283); ctx.fill(); ctx.restore(); } }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    if (v.fly && !(v.arm && v.arm.flying)) { const r = u.act[N + '_arm_fly_right3q'], fr = A.frameAt(r, v.fly.t * TK), dir = sgn((v.fly.echo ? e.x - v.fly.x : v.fly.x - e.x)) || 1; A.draw(u, fr, v.fly.x, v.fly.y - HH() * 0.5, sc(e), flip(dir, 1), v.fly.echo ? 0.45 : 1); }
    if (v.rain && !v.dis) { const q = Math.min(1, v.rain.t / 30, (v.rain.life - v.rain.t) / 30), g = ctx.createRadialGradient(H.x, H.y - HH() * 0.5, HH() * 2, H.x, H.y - HH() * 0.5, HH() * 5);
      g.addColorStop(0, `rgba(10,12,24,${0.25 * q})`); g.addColorStop(1, `rgba(10,12,24,${0.8 * q})`);   /* r3.613.0：整體偏暗＋外圈更暗 */ ctx.save(); ctx.fillStyle = g; ctx.fillRect(H.x - 1600, H.y - 900, 3200, 1800);
      const rf = A.frameAt(Object.assign({}, u.act[N + '_rain_screen'], { loop: true }), v.rain.t * TK); ctx.globalAlpha = 0.5 * q; if (rf && u.imgs[rf[7] || 0]) for (let i = -2; i <= 2; i++) ctx.drawImage(u.imgs[rf[7] || 0], rf[0], rf[1], rf[2], rf[3], H.x + i * HH() * 4 - HH() * 2, H.y - HH() * 4, HH() * 4, HH() * 5);
      if (!(G.MFX && G.MFX.rdy())) { ctx.setTransform(1, 0, 0, 1, 0, 0); const cw = ctx.canvas.width, ch = ctx.canvas.height, L = ch * 0.07; ctx.globalAlpha = 0.5 * q; ctx.strokeStyle = '#d6e4f6'; ctx.lineWidth = Math.max(1, ch / 400); ctx.beginPath();
      for (let i = 0; i < 110; i++) { const sx = (i * 137.5 + v.rain.t * 3.1 * (1 + (i % 3) * 0.2)) % (cw + L) - L * 0.25, sy = (i * 91.3 + v.rain.t * 12 * (1 + (i % 4) * 0.15)) % (ch + L) - L; ctx.moveTo(sx, sy); ctx.lineTo(sx - L * 0.25, sy + L); } ctx.stroke(); } ctx.restore(); }   /* 螢幕座標畫雨絲，整個畫面都有 */   /* r3.613.0：斜雨絲 */
    if (v.dis) { const q = 1 - v.dis.t / v.dis.life; G.txt('老婦之計 ' + Math.ceil(q * 6), H.x, H.y - HH() * 1.5, 12, '#ffd76a', 'center'); }
    if (e.open > 0 && e.st !== 'dead') G.txt('破綻！', e.x, e.y - HH() * e.size * 1.2, 12, '#ffd76a', 'center'); }

  B.reg('ibaraki', { fxK: { arm_burst: 0.6, shock_wave: 0.75 },   /* r3.582.0：投臂爆裂過大（寬約1000）縮小、震波略縮 */
    kit: { melee: { an: 'claw', off: 1.0, r: 1.6, part: 'CL1', w: 2.0, P: ['#e2452a', '#ffd0a0', '#2a0a04'], m: 1.0 }, close: { an: 'jump', jump: 1, at: 0.3, max: 3.6 }, burst: { name: '茨木童子　鬼爪連擊！', seq: ['claw', 'claw', '__pause', 'slam'] } },   /* r3.581.0：普攻／近身／爆發 */
    name: '茨木童子', pid: 'ibaraki', sub: '羅城門之鬼', unit: 'b_ibaraki', hpK: 9, atkK: 1.4, nat: 1, dir: 'right3q', brk: 'arm_missing', map: ['W_R05_03'],
    actors: [{ id: N, name: '茨木童子', pid: 'ibaraki', size: 1.15, moves: [] }], mv: MV, vf: VF, director, drawSelf, drawUnder, drawOver,
    idle: e => { if (e.arm || e.fake) { if (e.st === 'hurt') e.st = 'walk'; return true; } return false; },
    init(enc) { const e = R(enc);
      if (SC.room(e.x, e.y) < 5) { const p = SC.snap(SC.def.w * 0.8, e.y, 'open', 500); if (p) { e.x = p[0]; e.y = p[1]; } }   // 雙井木橋中央是水：移到右側空地開打
      const v = enc.v = { ph: 1, cd: {}, pillars: [], fakes: [], arm: null, fly: null, drop: null, rain: null, dis: null, severed: 0, attach: 0, t: 0 };
      for (const k of [-4, -2.2, 2.2, 4]) { const p = SC.snap(e.x - HH() * 1.5 + k * HH(), e.y + (k > 0 ? 18 : -18), 'open', 120); if (p && !v.pillars.some(q => Math.abs(q.x - p[0]) < HH())) v.pillars.push({ x: p[0], y: p[1] }); }
      enc.cd = S(1.2); },
    finish(enc) { const v = enc.v; const L = v.fakes.concat(v.arm ? [v.arm] : []); for (const x of L) { x.st = 'dead'; x.alpha = 0; } G.E = G.E.filter(x => !L.includes(x)); v.fakes = []; v.arm = null; v.fly = null; v.rain = null; v.dis = null; },
    preDamage(e) { const v = e.enc.v; if (e.hide) return true;
      if (e.fake) { if (v.dis && !e.poof) { e.poof = 1; if (!mf(e.enc.units[0], 'smoke', { x: e.x, y: e.y }) && !(B.smokeFx && B.smokeFx(e.x, e.y, HH() * SC.depth(e.y) * 1.2))) fx(e, N + '_disguise_smoke', e.x, e.y - HH() * 0.5, { s: HH() * 2.4 / 95 }); G.UI.toast('是假的！'); hit(e.enc.units[0], 0.6); e.alpha = 0; e.st = 'dead'; v.fakes = v.fakes.filter(f => f !== e); G.E = G.E.filter(x => x !== e); } return true; }
      if (e.arm) return !!(e.cut || e.home);
      if (v.dis) { reveal(e, 1); if (e.mv) { e.mv.won = e.mv.t; } return true; }
      return false; },
    onDamage(e, d) { if (e.arm) { e.hp = 1e9; e.hp2 -= d; e.flash = 10; if (e.flying) e.cut = 1; if (e.hp2 <= 0) { e.cut = 1; e.alpha = 1; G.UI.toast('鬼腕被打倒了——本體不再減傷'); e.body.shield = 0; } e.st = 'walk'; return true; }
      if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; } });
}));

/* ■ 40_boss_doma
 * 說明    : 第十二章章中頭目「道摩 → 魔化道摩」（立約殿 W_R12_04），一場兩形態，P3 原圖（面向右）。
 *           ‧ 道摩（血量 100–50%）：敕札裁路（三道札鋒直線）／量罪踏印（落印圈，之後 2 秒印場）／紙身換位（被貼身時後撤）／
 *             近身拒斥（前方短掌）／敕令招陣（每批 2 兵、最多 2 批、同場最多 4 隻）／
 *             縛名引線（75% 以下：主角兩側立 2 枚錨札，2.2 秒內打掉任一枚就整組取消，否則中招＋定身 1.2 秒）／
 *             逆儀回流（75% 以下：場上 3 枚札 1.2 秒後回流到道摩身上，路線上的人受傷）。
 *           ‧ 魔化（50% 以下，一次）：跪地 → 魔化 → 魔化道摩（清掉兵與場上術式）。
 *           ‧ 魔化道摩：禍爪裂（前方大弧）／災輪（直線滾輪）／紙返（消失後在主角身旁出現爆開）／
 *             必殺・敕令過載（25% 以下：主角周圍 6 道敕令依序落下＋最後全身爆，之後破綻 3 秒）／
 *             無間・吞噬領域（15% 以下：以本體為中心的領域 1.9 秒擴大到 4 身，身在領域內被往中心拉＋持續傷害，之後破綻 4 秒）。
 *           ‧ 擊敗＝淨化（不致死）：魔化道摩跪地＋淨化特效。
 * 依賴    : 26_boss（G.BOSS.reg／api 與掛勾）、03_actors（spawnOni、hurtHero）、敵人 doma_spear_soldier／doma_archer／doma_shield_soldier／doma_ritualist。
 */
G.MOD(400, '40_boss_doma', (function () {
  'use strict';
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play: play0, fx, lane, circle, inLane, hit, walkTo, S, rnd, sgn, begin, end, TK, HH } = B.api;
  const N = 'doma', U = () => A.get('b_doma'), R = G.FN.unit0;
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const play = (e, n, l) => play0(e, (e.enc.v.cor ? 'c_' : '') + n, l);
  const toward = e => { e.face = sgn(H.x - e.x) || e.face; };
  const SOL = ['doma_spear_soldier', 'doma_shield_soldier', 'doma_archer', 'doma_ritualist'];
  function knock(e, px) { for (let i = 0; i < 6; i++) { const nx = H.x + sgn(H.x - e.x) * px / 6; if (SC.walkable(nx, H.y)) H.x = nx; } }
  const sfx = (e, n, x, y, w) => fx(e, n, x, y, { s: w / 256 });
  /* r3.581.0：百鬼夜行札（魔化）：3 波，每波主角周圍 3 條直路只有 1 條沒有札落下（預兆 1.1 秒）；修羅以上第 0.6 秒安全路換位一次；結束破綻 3 秒 */
  function yakoWave(e, m, i) { const lanes = [-1, 0, 1], safe = Math.floor(Math.random() * 3), cx = H.x, cy = H.y, cells = [];
    for (const L of lanes) for (const r of [-1, 0, 1]) cells.push({ L, x: cx + L * HH() * 1.9, y: cy + r * HH() * 0.55 });
    const mark = (sf, life) => cells.filter(c => c.L !== lanes[sf]).map(c => circle(c.x, c.y, HH() * 0.85, life, '170,90,230'));
    m.w = { i, safe, cells, tg: mark(safe, S(1.1)), t0: m.t }; }
  const MVX = {
    yako: { go(e, m) { play(e, 'edict_overload'); G.UI.banner('百鬼夜行札', '站在沒有符札落下的那一條路上'); m.n = 0; m.dual = (G.GDIFF && G.GDIFF.i && G.GDIFF.i() >= 3); },
      step(e, m) { const T = S(1.1);
        if (!m.w && m.t >= S(0.5)) yakoWave(e, m, m.n);
        if (!m.w) return false; const w = m.w, k = m.t - w.t0;
        if (m.dual && k === S(0.6) && w.i === 2) { for (const t of w.tg) t.life = t.t; let s2 = (w.safe + 1 + Math.floor(Math.random() * 2)) % 3; w.safe = s2; w.tg = w.cells.filter(c => c.L !== [-1, 0, 1][s2]).map(c => circle(c.x, c.y, HH() * 0.85, T - k, '200,70,240')); G.UI.toast('札路換了！'); }
        if (k === T) { const Y = G.YSK && G.YSK.ELFX && G.YSK.ELFX.T; let got = 0;
          for (const c of w.cells) { if (c.L === [-1, 0, 1][w.safe]) continue; if (Y) { Y.inked('PR1', c.x, c.y - HH() * 0.4, HH() * 0.9, { f: 1, rot: 1.4, life: 260, mode: 'lighter', fi: 0.05, fp: 2 }, ['#a24bff', '#f3dcff', '#24143a'], 1); Y.part('P2_5', c.x, c.y - HH() * 0.2, HH() * 0.5, { life: 420, col: '#d9b8ff', mode: 'lighter', a: 1, fi: 0.05 }); }
            if (!got && Math.hypot(H.x - c.x, (H.y - c.y) * 1.6) < HH() * 0.85) got = 1; }
          if (got) hit(e, 1.0); SC.shake = 5; }
        if (k > T + S(0.4)) { m.w = null; if (++m.n >= 3) { B.kit.breach(e, 3); return true; } m.t = S(0.5) - 1; }
        return false; } } };
  const MV = Object.assign(MVX, {
    /* —— 道摩 —— */
    edict: { go(e, m) { toward(e); play(e, 'edict_volley'); const a = Math.atan2((H.y - e.y) * 1.6, H.x - e.x); m.L = [-0.22, 0, 0.22].map(o => [e.x, e.y, e.x + Math.cos(a + o) * HH() * 6, e.y + Math.sin(a + o) * HH() * 6 / 1.6]);
        m.L.forEach((L, i) => lane(...L, HH() * 0.6, S(0.75) + i * 4, '230,200,120')); },
      step(e, m) { m.L.forEach((L, i) => { const t0 = S(0.75) + i * 4; if (m.t === t0) { e.enc.v.blades.push({ L, t: 0, life: 18 }); if (B.T5 && B.T5() && B.T5().ep('PR1')) { const T = B.T5(), g0 = G.t, at = () => { const q = Math.min(1, (G.t - g0) / 14); return [L[0] + (L[2] - L[0]) * q, L[1] + (L[3] - L[1]) * q - HH() * 0.6]; }; for (const [c, a, mo] of [['#24143a', 0.5, 'source-over'], ['#c89aff', 1, 'lighter']]) T.part('PR1', L[0], L[1] - HH() * 0.6, HH() * 0.9, { rot: Math.atan2(L[3] - L[1], L[2] - L[0]), life: 300, mode: mo, col: c, a, at, spin: 0.02 }); } }   /* r3.617.0：敕令符札飛出 */
          if (m.t === t0 + 9 && B.inkFx) B.inkFx('P2_5', L[0] + (L[2] - L[0]) * 0.6, L[1] + (L[3] - L[1]) * 0.6 - HH() * 0.7, HH() * 0.9, ['#a24bff', '#f3dcff', '#24143a'], { life: 360 });
          if (m.t === t0 + 9 && !m.hit && inLane(...L, HH() * 0.4)) { m.hit = 1; hit(e, 1.0); } }); return m.t > S(1.3); } },
    stamp: { go(e, m) { toward(e); play(e, 'seal_stamp'); m.x = H.x; m.y = H.y; circle(m.x, m.y, HH() * 1.3, S(0.83), '220,80,60'); },
      step(e, m) { if (m.t === S(0.83)) { sfx(e, 'shared_seal_field', m.x, m.y - HH() * 0.3, HH() * 2.8); if (B.inkFx) { B.inkFx('P2_4', m.x, m.y, HH() * 2.6, ['#a24bff', '#f3dcff', '#24143a'], { sy: 0.4, life: 1800, fi: 0.1, fp: 2 }); B.inkFx('P2_5', m.x, m.y - HH() * 0.8, HH() * 1.2, ['#a24bff', '#f3dcff', '#24143a'], { life: 600, rise: 20 }); B.inkFx('DV4', m.x, m.y - HH() * 0.4, HH() * 1.6, ['#a24bff', '#f3dcff', '#24143a'], { life: 360 }); }   /* r3.617.0：封印陣蓋下 */ e.enc.v.fields.push({ x: m.x, y: m.y, r: HH() * 1.3, t: 0, life: S(2), done: 0 }); } return m.t > S(1.2); } },
    step: { go(e, m) { play(e, 'paper_step'); sfx(e, 'shared_paper_decoy', e.x, e.y - HH() * 0.6, HH() * 1.8); if (B.inkFx) { for (let i = 0; i < 4; i++) B.inkFx('PR1', e.x + rnd(-1, 1) * HH() * 0.7, e.y - HH() * rnd(0.3, 1.2), HH() * 0.95, ['#a24bff', '#f3dcff', '#24143a'], { rot: rnd(-1, 1), life: 600, spin: rnd(-0.03, 0.03), rise: 40 }); B.smokeFx(e.x, e.y, HH() * 1.0, ['#b8a8c8', '#f4eef8', '#1c1424']); }   /* r3.617.0：紙替身散開 */ const s = sgn(e.x - H.x) || 1; m.p = SC.snap(e.x + s * HH() * 2.6, e.y + rnd(-30, 30), 'walk', 160) || [e.x, e.y]; m.x0 = e.x; m.y0 = e.y; },
      step(e, m) { if (m.t > S(0.3) && m.t <= S(0.6)) { const q = (m.t - S(0.3)) / S(0.3); e.x = m.x0 + (m.p[0] - m.x0) * q; e.y = m.y0 + (m.p[1] - m.y0) * q; } return m.t > S(0.9); } },
    refuse: { go(e, m) { toward(e); play(e, 'close_refusal'); m.cx = e.x + e.face * HH() * 0.8; circle(m.cx, e.y, HH() * 1.1, S(0.67)); },
      step(e, m) { if (m.t === S(0.67)) { if (B.inkFx) { B.inkFx('P2_3', m.cx, e.y - HH() * 0.7, HH() * 1.6, ['#a24bff', '#f3dcff', '#24143a'], { f: e.face, life: 420, grow: 0.2 }); B.coneFx(m.cx, e.y - HH() * 0.6, e.face, HH() * 0.8, ['#a24bff', '#f3dcff', '#24143a'], 0.8); B.impactFx(m.cx + e.face * HH() * 0.6, e.y, 0.9, ['#a24bff', '#f3dcff', '#24143a']); }   /* r3.617.0：拒——鬼手推出 */ if (near(m.cx, e.y, HH() * 1.1) && hit(e, 1.0)) knock(e, HH() * 1.1); } return m.t > S(1.1); } },
    summon: { go(e, m) { play(e, 'summon_order'); },
      step(e, m) { if (m.t === S(0.83)) { const v = e.enc.v; v.kids = v.kids.filter(k => k.st !== 'dead'); v.waves++;
          for (let i = 0; i < Math.min(2, 4 - v.kids.length); i++) { const p = SC.snap(e.x + (i ? 1 : -1) * HH() * 2, e.y + (i ? 30 : -30), 'open', 200) || [e.x, e.y]; sfx(e, 'shared_summon_order', p[0], p[1] - HH() * 0.7, HH() * 1.4);
            const k = G.spawnOni(p[0], p[1], 30, Math.max(1, e.lv - 4), SOL[(v.waves * 2 + i) % 4]); if (k) v.kids.push(k); } }
        return m.t > S(1.2); } },
    bind: { go(e, m) { toward(e); play(e, 'binding_lines'); const v = e.enc.v; v.anchors = [-1, 1].map(s => { const p = SC.snap(H.x + s * HH() * 1.9, H.y + s * 20, 'walk', 100) || [H.x + s * HH() * 1.9, H.y]; return { x: p[0], y: p[1], ok: 1 }; }); v.anT = 0; G.UI.toast('縛名引線——打掉任一枚錨札！'); },
      step(e, m) { const v = e.enc.v; if (!v.anchors) return m.t > S(0.6);
        if (m.t === S(2.2)) { sfx(e, 'shared_binding_threads', H.x, H.y - HH() * 0.5, HH() * 2.4); v.anchors = null; if (hit(e, 0.8)) { v.bind = S(1.2); G.UI.toast('被引線縛住了！'); } }
        return m.t > S(2.6); },
      stop(e) { e.enc.v.anchors = null; } },
    ritual: { go(e, m) { play(e, 'reverse_ritual'); m.p = []; for (let i = 0; i < 3; i++) { const a = i * 2.094 + rnd(0, 1), p = SC.snap(e.x + Math.cos(a) * HH() * 4, e.y + Math.sin(a) * HH() * 1.8, 'walk', 160); if (p) m.p.push(p); }
        for (const p of m.p) lane(p[0], p[1], e.x, e.y, HH() * 0.8, S(1.2), '170,120,230'); e.enc.v.tals = m.p.map(p => ({ x: p[0], y: p[1] })); },
      step(e, m) { if (m.t === S(1.2)) { sfx(e, 'shared_reverse_ritual', e.x, e.y - HH() * 0.6, HH() * 3); let h = 0; for (const p of m.p) if (inLane(p[0], p[1], e.x, e.y, HH() * 0.5)) h = 1; if (h) hit(e, 1.1); e.enc.v.tals = null; } return m.t > S(1.8); },
      stop(e) { e.enc.v.tals = null; } },
    /* 魔化 */
    corrupt: { go(e, m) { const v = e.enc.v; play(e, 'kneel'); e.inv = S(3); G.UI.banner('道摩', '……印，交不出去了'); for (const k of v.kids) if (k.st !== 'dead') { k.st = 'dead'; k.t = 0; } v.anchors = null; v.tals = null; v.fields = []; B.tg.length = 0; },
      step(e, m) { const v = e.enc.v; if (m.t === S(1.0)) { v.cor = 1; v.corAt = e.enc.t; play(e, 'transform'); sfx(e, 'domac_corruption_form_fx', e.x, e.y - HH() * 0.9, HH() * 2.6); SC.shake = 8; }
        if (m.t === S(1.9)) { G.UI.banner('魔化道摩', '敕令失控'); play(e, 'idle', true); } return m.t > S(2.2); } },
    /* —— 魔化道摩 —— */
    claw: { go(e, m) { toward(e); play(e, 'claw_cleave'); m.cx = e.x + e.face * HH() * 1.1; circle(m.cx, e.y, HH() * 1.6, S(0.46)); },
      step(e, m) { if (m.t === S(0.46)) { fx(e, 'domac_claw_cleave_fx', m.cx, e.y - HH() * 0.8, { s: HH() * 2.6 / 256 }); if (near(m.cx, e.y, HH() * 1.6) && hit(e, 1.3)) knock(e, HH() * 0.7); } return m.t > S(1.3); } },
    wheel: { go(e, m) { toward(e); play(e, 'calamity_wheel'); const a = Math.atan2((H.y - e.y) * 1.6, H.x - e.x); m.L = [e.x, e.y, e.x + Math.cos(a) * HH() * 7, e.y + Math.sin(a) * HH() * 7 / 1.6]; lane(...m.L, HH() * 1.2, S(0.65), '170,90,220'); },
      step(e, m) { if (m.t >= S(0.65) && m.t < S(1.45)) { const q = (m.t - S(0.65)) / S(0.8); e.enc.v.wheel = { x: m.L[0] + (m.L[2] - m.L[0]) * q, y: m.L[1] + (m.L[3] - m.L[1]) * q, t: m.t }; if ((m.t - S(0.65)) % 5 === 0 && B.inkFx) { B.inkFx('DV1', e.enc.v.wheel.x, e.enc.v.wheel.y - HH() * 0.6, HH() * 1.7, ['#a24bff', '#f3dcff', '#24143a'], { life: 300, spin: 0.05 }); B.impactFx(e.enc.v.wheel.x, e.enc.v.wheel.y, 0.6, ['#a24bff', '#f3dcff', '#24143a']); }   /* r3.617.0：災厄法輪滾過 */
          if (!m.hit && near(e.enc.v.wheel.x, e.enc.v.wheel.y, HH() * 0.8) && hit(e, 1.2)) m.hit = 1; } else e.enc.v.wheel = null;
        return m.t > S(1.75); },
      stop(e) { e.enc.v.wheel = null; } },
    ret: { go(e, m) { play(e, 'paper_return'); const s = Math.random() < 0.5 ? 1 : -1, p = SC.snap(H.x + s * HH() * 1.4, H.y, 'walk', 120) || [H.x, H.y]; m.p = p; },
      step(e, m) { if (m.t === S(0.3)) e.hide = 1; if (m.t === S(0.45)) circle(m.p[0], m.p[1], HH() * 1.7, S(0.5), '170,90,220');
        if (m.t === S(0.95)) { e.hide = 0; e.x = m.p[0]; e.y = m.p[1]; toward(e); fx(e, 'domac_paper_return_fx', e.x, e.y - HH() * 0.8, { s: HH() * 2.6 / 256 }); if (near(e.x, e.y, HH() * 1.7)) hit(e, 1.1); }
        return m.t > S(1.5); },
      stop(e) { e.hide = 0; } },
    ult: { go(e, m) { play(e, 'edict_overload'); G.UI.banner('必殺・敕令過載', '敕令連續落下——最後遠離本體'); m.p = []; },
      step(e, m) { for (let i = 0; i < 6; i++) { const t0 = S(0.3 + i * 0.32); if (m.t === t0) { m.p[i] = [H.x, H.y]; circle(H.x, H.y, HH() * 0.9, S(0.7), '230,200,120'); }
          if (m.t === t0 + S(0.7)) { const [x, y] = m.p[i]; sfx(e, 'shared_seal_field', x, y - HH() * 0.3, HH() * 2); if (near(x, y, HH() * 0.9)) hit(e, 0.9); } }
        const tb = S(0.3 + 5 * 0.32) + S(0.7); if (m.t === tb) circle(e.x, e.y, HH() * 3, S(0.8), '200,90,230');
        if (m.t === tb + S(0.8)) { fx(e, 'domac_edict_overload_fx', e.x, e.y - HH() * 0.8, { s: HH() * 5 / 256 }); SC.shake = 8; if (near(e.x, e.y, HH() * 3)) hit(e, 1.8); play(e, 'overload_recovery'); e.open = S(3); }
        return m.t > tb + S(1.1); } },
    domain: { go(e, m) { play(e, 'devouring_domain'); G.UI.banner('吞噬領域', '別被拉進中心！'); e.enc.v.dom = { x: e.x, y: e.y, r: 0, t: 0 }; },
      step(e, m) { const v = e.enc.v, D = v.dom; if (!D) return true; D.t = m.t; D.r = HH() * 4 * Math.min(1, m.t / S(1.9));
        if (m.t > S(0.3) && m.t < S(4.0) && near(D.x, D.y, D.r)) { if (!(H.act && H.act.kind === 'dodge')) { const dx = D.x - H.x, dy = D.y - H.y, d = Math.hypot(dx, dy) || 1, nx = H.x + dx / d * 0.9, ny = H.y + dy / d * 0.5; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } } if (m.t % 30 === 0) hit(e, 0.5); }
        if (m.t === S(4.0)) { v.dom = null; play(e, 'overload_recovery'); e.open = S(4); } return m.t > S(4.2); },
      stop(e) { e.enc.v.dom = null; } }
  });

  function director(enc) {
    const e = R(enc), v = enc.v; if (!e || e.st === 'dead') return;
    v.t++; if (e.inv > 0) e.inv--; if (e.open > 0) e.open--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
    if (v.cor && e.an === 'hurt') play0(e, 'c_hit');
    for (const b of v.blades) b.t++; v.blades = v.blades.filter(b => b.t < b.life);
    for (const f of v.fields) { f.t++; if (!f.done && f.t % 6 === 0 && near(f.x, f.y, f.r)) { f.done = 1; hit(e, 0.9); } } v.fields = v.fields.filter(f => f.t < f.life);
    if (v.bind > 0) { v.bind--; if (v.px !== undefined) { H.x = v.px; H.y = v.py; } }
    v.px = H.x; v.py = H.y;
    if (H.act && H.act !== v.lastAct && /atk|skill|ult/.test(H.act.kind)) { v.lastAct = H.act; const hx = H.x + H.face * HH() * 0.4;
      if (v.anchors && v.anchors.some(a => Math.hypot(hx - a.x, (H.y - a.y) * 1.6) < HH() * 0.9)) { v.anchors = null; G.UI.toast('錨札打斷——引線解除'); } }
    if (!H.act) v.lastAct = null;
    const hp = e.hp / e.hpMax;
    if (!v.cor && !v.corT && hp < 0.5) { v.corT = 1; if (e.mv) end(e); begin(e, 'corrupt'); v.ph = 3; enc.cd = S(1.0); return; }
    const ph = !v.cor ? (hp < 0.75 ? 2 : 1) : enc.diff >= 3 && hp < 0.15 ? 5 : hp < 0.25 ? 4 : 3;
    if (ph > v.ph && !e.mv) { v.ph = ph; if (ph === 2) G.UI.toast('道摩　縛名之術'); if (ph === 4) v.cd.ult = S(1.5); if (ph === 5) v.cd.domain = S(1.5); enc.cd = S(1.2); }
    if (e.mv || e.st === 'hurt') return;
    if (e.open > 0) { if (!/kneel|recovery|hit|idle/.test(e.an)) play(e, 'idle', true); return; }
    if (enc.cd > 0) { enc.cd--; keep(e); return; }
    const nr = near(e.x, e.y, HH() * 1.8); let k, L;
    if (!v.cor) { L = nr ? ['refuse', 'refuse', 'step', 'stamp'] : ['edict', 'edict', 'stamp'];
      if (v.waves < 2 && v.kids.filter(x => x.st !== 'dead').length < 3 && !(v.cd.summon > 0)) L.push('summon');
      if (v.ph >= 2) { if (!(v.cd.bind > 0)) L.push('bind'); if (!(v.cd.ritual > 0)) L.push('ritual'); } }
    else { if (v.ph >= 5 && !(v.cd.domain > 0)) { k = 'domain'; v.cd.domain = S(22); } else if (v.ph >= 4 && !(v.cd.ult > 0)) { k = 'ult'; v.cd.ult = S(20); }
      else if (!(v.cd.yako > 0) && v.corAt !== undefined && enc.t - v.corAt > S(6)) { k = 'yako'; v.cd.yako = S(32); }   /* r3.581.0：新大招 百鬼夜行札 */
      else L = nr ? ['claw', 'claw', 'ret', 'wheel'] : ['wheel', 'wheel', 'ret', 'claw']; }
    if (!k) { k = L[Math.floor(Math.random() * L.length)]; if (k === 'summon') v.cd.summon = S(16); if (k === 'bind') v.cd.bind = S(12); if (k === 'ritual') v.cd.ritual = S(12); }
    begin(e, k); enc.cd = S(v.cor ? rnd(0.6, 1.0) : v.ph === 1 ? rnd(1.0, 1.5) : rnd(0.8, 1.2));
  }
  function keep(e) { const v = e.enc.v, d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), want = HH() * (v.cor ? 1.8 : 3.0);
    if (d > want * 1.2) { if (e.an !== (v.cor ? 'c_walk' : 'walk')) play(e, 'walk', true); walkTo(e, H.x - sgn(H.x - e.x) * want, H.y, v.cor ? 2.0 : 1.5); }
    else if (e.an !== (v.cor ? 'c_idle' : 'idle')) play(e, 'idle', true); if (/idle/.test(e.an)) toward(e); }

  /* ---------- 繪製 ---------- */
  function drawUnder(enc) { const v = enc.v, u = U(); if (!u) return;
    for (const f of v.fields) { const a = Math.min(1, (f.life - f.t) / 15); G.WARNFX.soft(ctx, f.x, f.y, f.r, f.r * 0.42, '220,80,60', 0.28 * a); G.WARNFX.ring(ctx, f.x, f.y, f.r, f.r * 0.42, '240,120,80', 0.55 * a, 1.4); }
    if (v.dom) { const D = v.dom; G.WARNFX.soft(ctx, D.x, D.y, D.r, D.r * 0.42, '90,30,130', 0.32 + 0.1 * Math.sin(v.t * 0.3)); G.WARNFX.ring(ctx, D.x, D.y, D.r, D.r * 0.42, '190,110,240', 0.7, 2);
      const r = u.act.domac_devouring_domain_fx, fr = A.frameAt(Object.assign({}, r, { loop: true }), D.t * TK); A.draw(u, fr, D.x, D.y, D.r * 2.2 / 256, false, 0.7); }
    const tal = u.act.shared_summon_order.f[3];
    if (v.anchors) for (const a of v.anchors) { A.draw(u, tal, a.x, a.y, HH() * 1.2 / 250, false, 1); ctx.save(); ctx.strokeStyle = `rgba(240,210,120,${0.6 + 0.3 * Math.sin(v.t * 0.4)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a.x, a.y - HH() * 0.5); ctx.lineTo(H.x, H.y - HH() * 0.5); ctx.stroke(); ctx.restore(); }
    if (v.tals) for (const a of v.tals) A.draw(u, tal, a.x, a.y, HH() * 1.0 / 250, false, 0.9); }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    const bl = u.act.shared_paper_decoy.f[3];
    for (const b of v.blades) { const q = b.t / b.life, L = b.L, x = L[0] + (L[2] - L[0]) * q, y = L[1] + (L[3] - L[1]) * q; ctx.save(); ctx.translate(x, y - HH() * 0.5); ctx.rotate(Math.atan2(L[3] - L[1], L[2] - L[0])); const k = HH() * 0.8 / 256; ctx.drawImage(u.imgs[bl[7]], bl[0], bl[1], bl[2], bl[3], -bl[2] * k / 2, -bl[3] * k / 4, bl[2] * k, bl[3] * k / 2); ctx.restore(); }
    if (v.wheel) { const r = u.act.domac_calamity_wheel_fx, fr = A.frameAt(Object.assign({}, r, { loop: true }), v.wheel.t * TK); A.draw(u, fr, v.wheel.x, v.wheel.y - HH() * 0.2, HH() * 1.6 / 256, false, 1); }
    if (v.cor && e.st !== 'dead' && !e.hide) { const r = u.act.domac_idle_aura_fx, fr = A.frameAt(r, v.t * TK); A.draw(u, fr, e.x, e.y - HH() * 0.6, HH() * 1.3 / 196, false, 0.55); }
    if (v.bind > 0) G.txt('縛', H.x, H.y - HH() * 1.45, 13, '#f0d070', 'center');
    if (e.open > 0 && e.st !== 'dead') G.txt('破綻！', e.x, e.y - HH() * e.size * 1.15, 12, '#ffd76a', 'center'); }

  B.reg('doma', { fxK: { seal_field: 1.35, paper_decoy: 1.4, summon_order: 1.8, binding_threads: 1.5, reverse_ritual: 1.2, claw_cleave_fx: 1.7, paper_return_fx: 1.8 },   /* r3.582.0：原招特效逐一比對判定範圍後放大 */
    kit: { melee: e => e.enc.v.cor ? { an: 'claw_cleave', off: 1.1, r: 1.8, part: 'CL2', w: 2.4, P: ['#a24bff', '#f3dcff', '#24143a'], m: 1.0 } : { an: 'seal_stamp', off: 0.9, r: 1.5, part: 'SL1', w: 2.0, P: ['#a24bff', '#f3dcff', '#24143a'], m: 0.8 },
      close: e => e.enc.v.cor ? { an: 'walk', at: 0.28, max: 3.6 } : { an: 'paper_step', at: 0.3, max: 3.4 },
      burst: { name: '道摩　敕札連發！', seq: e => e.enc.v.cor ? ['claw', 'wheel', 'ret'] : ['edict', 'stamp', 'edict'] } },   /* r3.581.0：普攻／近身／爆發 */
    name: '道摩', pid: 'doma', sub: '斷印御座', unit: 'b_doma', foes: SOL, hpK: 10, atkK: 1.5, nat: 1, dir: 'x', map: ['W_R12_04'],
    actors: [{ id: N, name: '道摩', pid: 'doma', size: 1.15, moves: [] }], mv: MV, director, drawUnder, drawOver, drawSelf: e => !!e.hide,
    init(enc) { enc.v = { ph: 1, cor: 0, corT: 0, cd: { summon: S(5) }, kids: [], blades: [], fields: [], anchors: null, tals: null, wheel: null, dom: null, bind: 0, waves: 0, t: 0 }; enc.cd = S(1.2); },
    finish(enc) { const v = enc.v, e = R(enc); for (const k of v.kids) if (k.st !== 'dead') { k.st = 'dead'; k.t = 0; } v.blades = []; v.fields = []; v.anchors = null; v.tals = null; v.wheel = null; v.dom = null; v.bind = 0;
      if (e) { fx(e, 'domac_purification_fx', e.x, e.y - HH() * 0.8, { s: HH() * 2.4 / 202 }); G.UI.toast('魔化淨化了'); } },
    preDamage(e) { if (e.hide) return true; return false; },
    floor(e) { return e.enc.v.cor ? null : Math.round(e.hpMax * 0.45); },   // r3.265.0：魔化前不會被打死——改用 26_boss 的階段鎖血（原本墊十億，連鎖命中時殘留）
    onDamage(e) { 
      if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; } });
}));

/* ■ 41_boss_yoshitsune
 * 說明    : 富士山副本頭目「源義經」（D_FUJI_04 山頂鳥居），P3 原圖（面向右），兩階段（著甲／卸盔散髮）。
 *           ‧ 一階：居合斬（直線突進）／斜斬連段（兩記前方弧）／低躍斬（落點圈）／反手收刀（周身圈）／後撤（被貼身時）。
 *           ‧ 二階（50% 以下）：卸盔破甲 → 召喚四天王（全場只一次：弁慶、伊勢義盛、龜井重清、常陸坊海尊）→ 持劍祈禱回血。
 *             祈禱時本體受的傷害改打「護體氣」（本體血量 10%）；打破護體氣＝祈禱中斷、四天王立刻消散、義經破勢 2.5 秒。
 *             首次祈禱約 180 秒補滿（以起手缺血量計算），之後每次約 60 秒；再次祈禱有新護體氣，但不再召回四天王。
 *             若先補滿血：強化四天王（出手更快、傷害 ×1.3，只疊一層），義經起身一起進攻；護體氣仍可打破。
 *           ‧ 四天王：不用另外打死；各自一招（弁慶橫掃／義盛射箭／重清迴斬／海尊落印），錯開出手。
 * 依賴    : 26_boss（G.BOSS.reg、extra 圖集）、03_actors（hurtHero）；四天王圖集 b_mb_benkei／b_mb_ise／b_mb_kamei／b_mb_kaison。
 */
G.MOD(410, '41_boss_yoshitsune', (function () {
  'use strict';
  const B = G.BOSS; if (!B) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play: play0, fx, lane, circle, inLane, hit, walkTo, dashEnd, S, rnd, sgn, begin, end, sc, flip, TK, HH } = B.api;
  const N = 'yoshitsune', U = () => A.get('b_yoshitsune'), R = G.FN.unit0;
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const play = (e, n, l) => play0(e, 'p' + e.enc.v.f + '_' + n, l);
  const toward = e => { e.face = sgn(H.x - e.x) || e.face; };
  const F = n => 'fx_yoshitsune_' + n;
  const stp = (n, x, y, w, P, o) => B.stp && B.stp(n, x, y, w, P, o);
  function knock(e, px) { for (let i = 0; i < 6; i++) { const nx = H.x + sgn(H.x - e.x) * px / 6; if (SC.walkable(nx, H.y)) H.x = nx; } }
  const MV = {
    /* r3.587.0：修羅大招「八艘飛」：連續 8 次跳斬，每次落點先亮（0.5 秒），落地小地裂；跳完破綻 2.5 秒 */
    hasso: { go(e, m) { m.i = 0; m.s0 = 1; B.kit.burstCue(e, '源義經　八艘飛！'); e.inv = 0; },
      step(e, m) { const k = m.t - m.s0, W = S(m.i ? 0.5 : 0.7); if (k < 1) return false;
        if (k === 1) { const p = SC.snap(H.x + rnd(-0.4, 0.4) * HH(), H.y + rnd(-18, 18), 'walk', 120) || [H.x, H.y]; m.x0 = e.x; m.y0 = e.y; m.tx = p[0]; m.ty = p[1]; circle(m.tx, m.ty, HH() * 0.9, W, '255,230,160'); e.face = sgn(m.tx - e.x) || e.face; play(e, 'low_leap'); }
        if (k <= W) { const q = k / W; e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; e.lift = Math.sin(q * Math.PI) * HH() * 1.0; return false; }
        if (k === W + 1) { e.lift = 0; stp('SL2', e.x, e.y - HH() * 0.5, HH() * 2.2, ['#e8d8a0', '#fffbe8', '#2a2410'], { f: e.face, rot: (m.i % 2 ? 0.6 : -0.6) * e.face, life: 260 }); if (B.crack) B.crack(e.x, e.y, 0.9); SC.shake = Math.max(SC.shake || 0, 3);
          if (near(e.x, e.y, HH() * 0.9) && hit(e, m.i === 7 ? 1.3 : 0.75)) knock(e, HH() * (m.i === 7 ? 1.2 : 0.4)); }
        if (k < W + S(0.12)) return false;
        if (++m.i < 8) { m.s0 = m.t + 1; return false; }
        if (!m.br) { m.br = m.t; play(e, 'recover'); B.kit.breach(e, 2.5); e.open = S(2.5); } return m.t > m.br + S(0.3); },
      stop(e) { e.lift = 0; } },
    iai: { go(e, m) { toward(e); play(e, 'guard'); const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1; m.dx = dx / d; m.dy = dy / d; m.x0 = e.x; m.y0 = e.y;
        m.end = dashEnd(e.x, e.y, m.dx, m.dy * 0.7, HH() * 3.4); m.L = [e.x, e.y, e.x + m.dx * HH() * 4, e.y + m.dy * HH() * 4 * 0.7]; lane(...m.L, HH() * 0.9, S(0.6)); },
      step(e, m) { if (m.t === S(0.6) - S(0.28)) play(e, 'iai');
        if (m.t > S(0.6) && m.t <= S(0.75)) { const q = (m.t - S(0.6)) / S(0.15); e.x = m.x0 + (m.end[0] - m.x0) * q; e.y = m.y0 + (m.end[1] - m.y0) * q; }
        if (m.t === S(0.7)) { fx(e, F('iai_slash'), (m.x0 + e.x) / 2, e.y - HH() * 0.6, { s: HH() * 3 / 256 }); if (B.inkFx) { const L = Math.hypot(m.end[0] - m.x0, m.end[1] - m.y0) + HH(); B.inkFx('SL6', (m.x0 + m.end[0]) / 2, (m.y0 + m.end[1]) / 2 - HH() * 0.6, L * 1.1, ['#e8c060', '#fff6d8', '#2a2008'], { rot: Math.atan2((m.end[1] - m.y0), m.end[0] - m.x0), life: 420, sy: 0.5, sx0: 0.3, sx1: 1.1 }); B.inkFx('SL3', H.x, H.y - HH() * 0.6, HH() * 1.2, ['#e8c060', '#fff6d8', '#2a2008'], { life: 360 }); B.impactFx(m.x0, m.y0, 0.8, ['#e8c060', '#fff6d8', '#2a2008']); }   /* r3.618.0：居合一閃（直線刀光＋交叉斬痕） */ if (inLane(...m.L, HH() * 0.55)) hit(e, 1.3); }
        return m.t > S(1.3); } },
    combo: { go(e, m) { toward(e); play(e, 'idle', true); m.i = 0; m.t0 = 0; arc(e, m); },
      step(e, m) { const k = m.t - m.t0; if (k === S(0.45) - S(0.25)) play(e, 'diagonal_combo');
        if (k === S(0.45)) { fx(e, F('combo_streaks'), m.cx, e.y - HH() * 0.6, { s: HH() * 2.2 / 256 }); if (B.slashFx) B.slashFx(m.cx, e.y - HH() * 0.7, HH() * 1.6, m.i % 2 ? -e.face : e.face, ['#e8c060', '#fff6d8', '#2a2008'], 'SL1', m.i % 2 ? 0.55 : -0.55);   /* r3.618.0：斜斬（一來一回） */ if (near(m.cx, e.y, HH() * 1.2)) hit(e, 0.9); }
        if (k === S(0.45) + S(0.2) && ++m.i < 2) { m.t0 = m.t; arc(e, m); return false; }
        return m.i >= 2 && k > S(0.45) + S(0.5); } },
    leap: { go(e, m) { toward(e); play(e, 'low_leap'); m.x0 = e.x; m.y0 = e.y; const p = SC.snap(H.x, H.y, 'walk', 120) || [H.x, H.y]; m.tx = p[0] - sgn(H.x - e.x) * HH() * 0.3; m.ty = p[1]; circle(m.tx, m.ty, HH() * 1.2, S(0.7)); },
      step(e, m) { if (m.t <= S(0.7)) { const q = m.t / S(0.7); e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; e.lift = Math.sin(q * Math.PI) * HH() * 0.9; }
        if (m.t === S(0.7)) { e.lift = 0; fx(e, F('leap_trail'), e.x, e.y - HH() * 0.4, { s: HH() * 2.4 / 256 }); fx(e, F('step_dust'), e.x, e.y, { s: HH() * 1.6 / 256 }); if (B.slashFx) { B.slashFx(e.x + e.face * HH() * 0.3, e.y - HH() * 0.7, HH() * 1.8, e.face, ['#e8c060', '#fff6d8', '#2a2008'], 'SL7', 0); B.stompFx(e.x, e.y, 1.2); }   /* r3.618.0：躍下劈落＋地裂 */ if (near(e.x, e.y, HH() * 1.2)) hit(e, 1.2); play(e, 'recover'); }
        return m.t > S(1.3); },
      stop(e) { e.lift = 0; } },
    sheath: { go(e, m) { play(e, 'reverse_sheath'); circle(e.x, e.y, HH() * 1.7, S(0.6)); },
      step(e, m) { if (m.t === S(0.6)) { fx(e, F('sheath_flash'), e.x, e.y - HH() * 0.6, { s: HH() * 3 / 256 }); if (B.inkFx) { B.inkFx('SL4', e.x, e.y - HH() * 0.4, HH() * 3.4, ['#e8c060', '#fff6d8', '#2a2008'], { sy: 0.5, life: 420, grow: 0.15 }); B.inkFx('SL9', e.x + e.face * HH() * 0.4, e.y - HH() * 0.8, HH() * 1.2, ['#e8c060', '#fff6d8', '#2a2008'], { life: 300 }); B.impactFx(e.x, e.y, 1.3, ['#e8c060', '#fff6d8', '#2a2008']); }   /* r3.618.0：逆手納刀——一圈刀環 */ if (near(e.x, e.y, HH() * 1.7) && hit(e, 1.1)) knock(e, HH() * 0.8); } return m.t > S(1.1); } },
    back: { go(e, m) { play(e, 'backstep'); const s = sgn(e.x - H.x) || 1; m.p = SC.snap(e.x + s * HH() * 2.2, e.y, 'walk', 120) || [e.x, e.y]; m.x0 = e.x; m.y0 = e.y; fx(e, F('step_dust'), e.x, e.y, { s: HH() * 1.4 / 256 }); },
      step(e, m) { if (m.t <= S(0.35)) { const q = m.t / S(0.35); e.x = m.x0 + (m.p[0] - m.x0) * q; e.y = m.y0 + (m.p[1] - m.y0) * q; } return m.t > S(0.65); } },
    /* 二階進場：卸盔 → 召喚四天王（一次）→ 祈禱 */
    phase: { go(e, m) { play0(e, 'p1_phase_transition'); e.inv = S(1.4); fx(e, F('phase_burst'), e.x, e.y - HH() * 0.6, { s: HH() * 3.4 / 256 }); G.UI.banner('源義經', '卸盔散髮'); },
      step(e, m) { const v = e.enc.v; if (m.t === S(1.3)) { v.f = 2; play(e, 'summon'); }
        if (m.t === S(1.8) && !v.summoned) { v.summoned = 1; summon(e); }
        return m.t >= S(2.6); },
      stop(e) { const v = e.enc.v; v.f = 2; if (!v.summoned) { v.summoned = 1; summon(e); } v.wantPray = S(180); } },
    /* 祈禱中（mv＝pray_loop）：補血；破氣或補滿結束 */
    praying: { go(e, m) { play(e, 'prayer_enter'); },
      step(e, m) { const v = e.enc.v; if (m.t === S(1.1)) play(e, 'prayer_loop', true);
        if (m.t > S(1.1)) { e.hp = Math.min(e.hpMax, e.hp + v.rate); if (m.t % 30 === 0) G.NUMS.push({ x: e.x, y: e.y - HH() * 1.4, v: '+' + Math.round(v.rate * 30), gold: true, t: 0 }); }
        if (e.hp >= e.hpMax) { empower(e); return true; }   // 護體氣保留：共戰時仍可打破
        return false; },
      stop(e) { } },
    breakq: { go(e, m) { play(e, 'prayer_break'); e.open = S(2.5); }, step(e, m) { if (m.t === S(0.75)) play(e, 'stagger'); return m.t > S(0.8); } }
  };
  function arc(e, m) { toward(e); m.cx = e.x + e.face * HH() * 0.9; circle(m.cx, e.y, HH() * 1.2, S(0.45)); }
  function prayer(e, T) { const v = e.enc.v; v.rate = Math.max(0.5, (e.hpMax - e.hp) / T); v.qi = v.qiMax = Math.round(e.hpMax * 0.10); v.qiOn = 1; v.prayers++;
    fx(e, F('qi_shell_form'), e.x, e.y - HH() * 0.6, { s: HH() * 2.6 / 256 }); G.UI.toast('義經在祈禱回血——打破護體氣！'); begin(e, 'praying'); }
  function summon(e) { const v = e.enc.v; G.UI.banner('四天王', '前來助陣'); v.rets = [];
    [['benkei', 'b_mb_benkei', 'benkei'], ['ise', 'b_mb_ise', 'ise_yoshimori'], ['kamei', 'b_mb_kamei', 'kamei_shigekiyo'], ['kaison', 'b_mb_kaison', 'hitachibo_kaison']].forEach(([k, u, a], i) => {
      const ang = i * 1.571 + 0.785, p = SC.snap(e.x + Math.cos(ang) * HH() * 2.4, e.y + Math.sin(ang) * HH() * 1.1, 'walk', 160) || [e.x + (i - 1.5) * 50, e.y];
      const r = Object.assign({}, e, { ret: k, ru: u, ra: a, mv: null, st: 'walk', boss: false, nobar: 1, hp: 1e9, hpMax: 1e9, x: p[0], y: p[1], idx: 50 + i, flash: 0, kb: 0, inv: 0, cd: S(1.5 + i * 0.9), act: null, an2: 'idle', at2: 0, size: k === 'benkei' ? 1.4 : 1.1 });
      fx(e, F('summon_gate'), r.x, r.y - HH() * 0.6, { s: HH() * 2 / 256 }); v.rets.push(r); G.E.push(r); }); }
  function dismiss(e) { const v = e.enc.v; for (const r of v.rets) { fx(e, F('retainer_dismiss'), r.x, r.y - HH() * 0.6, { s: HH() * 2 / 256 }); r.st = 'dead'; r.alpha = 0; } G.E = G.E.filter(x => !v.rets.includes(x)); v.rets = []; v.emp = 0; v.acts = []; }
  function empower(e) { const v = e.enc.v; play(e, 'empower_start'); if (!v.rets.length || v.emp) return; v.emp = 1; G.UI.banner('強化四天王', '義經與四天王一起進攻');
    fx(e, F('empower_gather'), e.x, e.y - HH() * 0.8, { s: HH() * 2.4 / 256 }); for (const r of v.rets) fx(e, F('retainer_receive'), r.x, r.y - HH() * 0.6, { s: HH() * 2 / 256 }); }
  /* 四天王出手 */
  function retStep(r, e) { const v = e.enc.v; r.at2 += TK; const emp = v.emp ? 1.3 : 1;
    if (r.act) { const a = r.act; a.t++;
      if (a.t === a.hitAt) { if (a.k === 'arrow') { v.arrows.push({ L: a.L, t: 0, life: 14 }); if (inLane(...a.L, HH() * 0.45)) hit(e, 0.9 * emp); }
        else { const fxn = { benkei: 'benkei_sweep_arc', kamei: 'kamei_shigekiyo_turn_arc', kaison: 'hitachibo_kaison_dream_release' }[r.ret]; const u = A.get(r.ru); if (u && u.act[fxn]) v.rfx.push({ u: r.ru, n: fxn, x: a.x, y: a.y - HH() * 0.4, t: 0, s: HH() * 2.2 / u.act[fxn].f[1][2] });
          if (near(a.x, a.y, a.r) && hit(e, (r.ret === 'benkei' ? 1.1 : 0.9) * emp) && r.ret !== 'kaison') knock(e, HH() * 0.5); } }
      if (a.t > a.hitAt + S(0.5)) { r.act = null; r.an2 = 'idle'; r.cd = S(v.emp ? rnd(2.0, 2.6) : rnd(3.2, 4.2)); } return; }
    const d = Math.hypot(H.x - r.x, (H.y - r.y) * 1.5), want = r.ret === 'ise' ? HH() * 4 : r.ret === 'kaison' ? HH() * 3 : HH() * 1.4;
    if (--r.cd <= 0 && d < want * 1.5) { r.face = sgn(H.x - r.x) || 1; const tl = S(0.75);
      if (r.ret === 'ise') { const a = Math.atan2((H.y - r.y) * 1.6, H.x - r.x), L = [r.x, r.y, r.x + Math.cos(a) * HH() * 7, r.y + Math.sin(a) * HH() * 7 / 1.6]; lane(...L, HH() * 0.7, tl, '230,220,140'); r.act = { k: 'arrow', L, t: 0, hitAt: tl }; r.an2 = 'aim'; }
      else if (r.ret === 'kaison') { circle(H.x, H.y, HH() * 1.1, S(0.9), '160,120,220'); r.act = { k: 'seal', x: H.x, y: H.y, r: HH() * 1.1, t: 0, hitAt: S(0.9) }; r.an2 = 'seal'; }
      else { const cx = r.ret === 'benkei' ? r.x + r.face * HH() * 0.9 : r.x, rr = r.ret === 'benkei' ? HH() * 1.4 : HH() * 1.5; circle(cx, r.y, rr, tl); r.act = { k: 'melee', x: cx, y: r.y, r: rr, t: 0, hitAt: tl }; r.an2 = r.ret === 'benkei' ? 'sweep' : 'turncut'; }
      r.at2 = 0; return; }
    if (Math.abs(d - want) > HH() * 0.4) { r.an2 = 'walk'; const s = sgn(r.x - H.x) || 1; walkTo(r, H.x + s * want, H.y + (r.idx % 2 ? 26 : -26), 1.6); } else { r.an2 = 'idle'; r.face = sgn(H.x - r.x) || 1; } }

  function director(enc) {
    const e = R(enc), v = enc.v; if (!e || e.st === 'dead') return;
    v.t++; if (e.inv > 0) e.inv--; if (e.open > 0) e.open--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
    if (/^(hurt|idle|run|walk|down)$/.test(e.an)) play(e, e.an, e.aloop);
    for (const r of v.rets) retStep(r, e);
    for (const a of v.arrows) a.t++; v.arrows = v.arrows.filter(a => a.t < a.life);
    for (const f of v.rfx) f.t++; v.rfx = v.rfx.filter(f => f.t < 30);
    if (v.f === 1 && e.hp < e.hpMax * 0.5 && !e.mv) { begin(e, 'phase'); return; }
    if (v.wantPray && !e.mv) { prayer(e, v.wantPray); v.wantPray = 0; return; }
    if (e.mv || e.st === 'hurt') return;
    if (e.open > 0) { if (!/stagger|idle|break/.test(e.an)) play(e, 'idle', true); return; }
    if (enc.cd > 0) { enc.cd--; keep(e); return; }
    if (v.f === 2 && !v.qiOn && e.hp < e.hpMax * 0.85 && !(v.cd.pray > 0)) { v.cd.pray = S(30); prayer(e, S(60)); return; }
    if (v.f === 2 && enc.diff >= 3) { if (v.cd.hasso === undefined) v.cd.hasso = S(8); else if (!(v.cd.hasso > 0)) { v.cd.hasso = S(28); begin(e, 'hasso'); enc.cd = S(1.0); return; } }   /* r3.587.0 */
    const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), nr = d < HH() * 2.0;
    const L = d < HH() * 0.9 ? ['back', 'sheath', 'combo'] : nr ? ['combo', 'combo', 'sheath', 'iai'] : ['iai', 'iai', 'leap'];
    const k = L[Math.floor(Math.random() * L.length)]; begin(e, k); enc.cd = S(v.f === 1 ? rnd(0.8, 1.3) : v.rets.length ? rnd(1.2, 1.8) : rnd(0.6, 1.0));
  }
  function keep(e) { const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), want = HH() * 1.8;
    if (d > want) { if (!/run$/.test(e.an)) play(e, 'run', true); walkTo(e, H.x - sgn(H.x - e.x) * want * 0.9, H.y, 2.6); } else if (!/idle$/.test(e.an)) play(e, 'idle', true); if (/idle$/.test(e.an)) toward(e); }

  /* ---------- 繪製 ---------- */
  function drawSelf(e) { if (!e.ret) return false; const u = A.get(e.ru); if (!u) return true;
    const r = u.act[e.ra + '_' + e.an2 + '_right3q'] || u.act[e.ra + '_idle_right3q'], fr = A.frameAt(Object.assign({}, r, { loop: /idle|walk/.test(e.an2) }), e.at2), s = sc(e);
    /* r3.596.0：拿掉頭目腳下的硬邊影子 */
    ctx.save(); ctx.globalAlpha = 0.92; A.draw(u, fr, e.x, e.y, s, flip(e.face, 1), 1); ctx.restore();
    const v = e.enc.v; if (v.emp) { const g = A.get('b_yoshitsune'), n = { benkei: 'benkei_weapon_glow', ise: 'ise_arrow_glow', kamei: 'kamei_oath_glow', kaison: 'kaison_ring_glow' }[e.ret], rr = g && g.act[F(n)];
      if (rr) A.draw(g, A.frameAt(Object.assign({}, rr, { loop: true }), G.t * TK), e.x, e.y - HH() * 0.4, HH() * 1.6 / 256, false, 0.8); }
    return true; }
  function drawUnder(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    if (v.qiOn) { const r = u.act[F('heal_wisps')]; A.draw(u, A.frameAt(Object.assign({}, r, { loop: true }), v.t * TK), e.x, e.y - HH() * 0.5, HH() * 2.2 / 256, false, 0.8); } }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    for (const f of v.rfx) { const g = A.get(f.u); if (g) A.draw(g, A.frameAt(g.act[f.n], f.t * TK), f.x, f.y, f.s, false, 1 - f.t / 30); }
    const ar = A.get('b_mb_ise'); for (const a of v.arrows) { const q = a.t / a.life, L = a.L, x = L[0] + (L[2] - L[0]) * q, y = L[1] + (L[3] - L[1]) * q; const f = ar && ar.act.ise_yoshimori_arrow; if (!f) continue; const fr = f.f[0], k = HH() * 0.9 / 256;
      ctx.save(); ctx.translate(x, y - HH() * 0.7); ctx.rotate(Math.atan2(L[3] - L[1], L[2] - L[0])); ctx.drawImage(ar.imgs[fr[7]], fr[0], fr[1], fr[2], fr[3], -fr[2] * k / 2, -fr[3] * k / 2, fr[2] * k, fr[3] * k); ctx.restore(); }
    if (v.qiOn && e.st !== 'dead') { const r = u.act[F('qi_shell_form')]; A.draw(u, r.f[r.f.length - 1], e.x, e.y - HH() * 0.6, HH() * 2.4 / 256, false, 0.45);
      const w = 60, y = e.y - HH() * e.size * 1.25; ctx.fillStyle = 'rgba(10,6,6,.75)'; ctx.fillRect(e.x - w / 2 - 1, y - 1, w + 2, 6); ctx.fillStyle = '#8fd6ff'; ctx.fillRect(e.x - w / 2, y, w * v.qi / v.qiMax, 4); G.txt('護體氣', e.x, y - 6, 10, '#bfe8ff', 'center'); }
    if (e.open > 0 && e.st !== 'dead') G.txt('破綻！', e.x, e.y - HH() * e.size * 1.15, 12, '#ffd76a', 'center'); }

  B.reg('yoshitsune', { kit: { melee: e => ({ an: 'p' + e.enc.v.f + '_diagonal_combo', off: 1.0, r: 1.4, n: 2, part: 'SL2', w: 2.0, P: ['#e8d8a0', '#fffbe8', '#2a2410'], m: 0.8 }), close: e => ({ an: 'p' + e.enc.v.f + '_run', at: 0.2, max: 4.2, v: 30 }),
      burst: { name: '源義經　疾風三閃！', seq: ['iai', 'iai', 'combo'] } },   /* r3.587.0：普攻／近身／爆發 */
    fxK: { yoshitsune_iai_slash: 1.6, yoshitsune_sheath_flash: 1.5, yoshitsune_combo_streaks: 1.4 },   /* r3.583.0：原招特效逐一比對判定範圍後放大 */
    name: '源義經', pid: 'yoshitsune', sub: '山頂鳥居', unit: 'b_yoshitsune', extra: ['b_mb_benkei', 'b_mb_ise', 'b_mb_kamei', 'b_mb_kaison'], hpK: 12, atkK: 1.6, nat: 1, dir: 'right3q', map: ['D_FUJI_04'],
    actors: [{ id: N, name: '源義經', pid: 'yoshitsune', size: 1.15, moves: [] }], mv: MV, director, drawSelf, drawUnder, drawOver,
    idle: e => { if (e.ret) { if (e.st === 'hurt') e.st = 'walk'; return true; } return false; },
    init(enc) { enc.v = { f: 1, cd: {}, rets: [], arrows: [], rfx: [], acts: [], qi: 0, qiMax: 1, qiOn: 0, emp: 0, summoned: 0, prayers: 0, rate: 0, t: 0 }; enc.cd = S(1.2); },
    finish(enc) { const v = enc.v; dismissAll(v); v.qiOn = 0; v.arrows = []; },
    preDamage(e) { if (e.ret) { if (G.t % 30 === 0) G.UI.toast('打破義經的護體氣才能驅散四天王'); return true; } return false; },
    onDamage(e, d) { const v = e.enc.v;
      if (v.qiOn) { e.hp = Math.min(e.hpMax, e.hp + d); v.qi -= d; fx(e, F('qi_cracks'), e.x, e.y - HH() * 0.6, { s: HH() * 2 / 256 });
        if (v.qi <= 0) { v.qiOn = 0; fx(e, F('qi_break'), e.x, e.y - HH() * 0.6, { s: HH() * 2.8 / 256 }); dismiss(e); G.UI.banner('護體氣破碎', '四天王消散了'); if (e.mv) end(e); begin(e, 'breakq'); }
        e.st = e.mv ? 'atk' : 'walk'; return true; }
      if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; } });
  function dismissAll(v) { for (const r of v.rets) { r.st = 'dead'; r.alpha = 0; } G.E = G.E.filter(x => !v.rets.includes(x)); v.rets = []; }
  /* r3.673.0：副本頭目補魄力（依 2026-12-11_0900 計畫第三批；只用現有 ep_ 零件、GX 暗場／閃光／大地裂；擊退在 45 的 B.KBRULE） */
  const GXo = () => G.OLB && G.OLB.GX, T5x = () => B.T5 && B.T5(), kk = y => HH() * SC.depth(y);
  const wrapS = (k, fn) => { const o = MV[k]; if (!o) return; const s0 = o.step; o.step = function (e, m) { const r = s0.call(this, e, m); try { fn(e, m); } catch (x) { console.warn('fx+', k, x); } return r; }; };
  const YP = ['#e8c060', '#fff6d8', '#2a2008'];
  wrapS('hasso', (e, m) => { const k = m.t - m.s0, W = S(m.i ? 0.5 : 0.7), X = GXo(); if (k === W + 1 && X) X.cracks(e.x, e.y, m.i >= 7 ? 2.6 : 1.3, { P: YP }); if (k === W + 1 && m.i >= 7 && X) X.flash(0.25); });
  wrapS('iai', (e, m) => { const X = GXo(); if (!X) return; if (m.t === S(0.55)) X.darken(0.35, S(0.4)); if (m.t === S(0.7)) { X.flash(0.45); SC.shake = Math.max(SC.shake || 0, 7); } });
  wrapS('leap', (e, m) => { const X = GXo(); if (X && m.t === S(0.7)) { X.cracks(e.x, e.y, 2.6, { P: YP }); SC.shake = Math.max(SC.shake || 0, 8); } });
  wrapS('combo', (e, m) => { const X = GXo(); if (X && m.i >= 1 && m.t - m.t0 === S(0.45)) X.cracks(m.cx, e.y, 1.2, { P: YP }); });
  wrapS('praying', (e, m) => { const t = T5x(), k = kk(e.y); if (!t || m.t < S(1.1)) return;
    if (m.t % 40 === 0) { t.part('MA2', e.x, e.y - k * 1.2, k * 2.6, { life: 900, col: '#f0d070', mode: 'lighter', a: 0.75, ink: 0.3, rise: k * 0.6, fi: 0.2 }); t.part('DV1', e.x, e.y - k * 0.1, k * 2.4, { sy: 0.45, life: 900, col: '#e8c060', mode: 'lighter', a: 0.6, ink: 0.3, spin: 0.04, fi: 0.2 }); }
    if (m.t % 12 === 0) t.pt('fire_ember', e.x, e.y - k * 0.3, k, 3, { sp: 3, rx: 1.2 }); });
}));
