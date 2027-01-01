/* ==========================================================================
 * 神諭之地 — 347_sz_boss.js
 * 版本    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 神州頭目、友軍大招、守結界
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           3130　347_sz_boss
 *           3250　359_sz_ally
 *           3290　363_sz_defense
 * ========================================================================== */

/* ■ 347_sz_boss
 * 說明    : 鑿齒（畫面身高 2.6 個主角；交接設定 3.5 在手機橫向畫面會超出上緣）：盾撞（前方近身、擊退）、長矛三連刺（前方直線三段）、齒鑿衝鋒（低頭直線貫穿）、長矛橫掃一圈（周身兩段）、盾砸地（周身震波、震飛）。
 *           血量 50%：咆哮進入狂暴——攻擊 +25%、出招間隔縮短，加入「舉盾架勢」：架盾期間受傷 −90%，架盾時被打到 → 架勢結束時盾擊反擊（周身、擊退震飛）；
 *           沒被打 → 只收盾（玩家等他放下就好）。提示列（B.HINTS）：衝鋒、砸地、架勢顯示「該做什麼＋倒數」。
 *           特效全部用現有粒子（26 的 slashFx／impactFx／stompFx／roarFx），位置取交接的掛點（spear_tip、shield_front、tooth_tip）。
 * 素材    : a/p/bosses.json b_sz_zaochi（zc_）、b_sz_jiuying（jy_）、b_sz_xiangliu（xl_）（tools/pack_seg.py b 模式，K＝0.3，sk＝每格掛點）；半身像 a/bust/bust_zaochi／jiuying／xiangliu.webp
 * 介面    : G.BOSS.load(id).then(() => G.BOSS.start(id, { x, y, onWin }))，id＝sz_zaochi／sz_jiuying／sz_xiangliu；地圖還沒做，先由測試呼叫
 * 依賴    : 26_boss（B.reg、B.api、HINTS）、284_balance（tierOf：sz_＝外傳級 300 秒）
 */
G.MOD(3130, '347_sz_boss', (function () {
  'use strict';
  const B = G.BOSS; if (!B || !B.api) return;
  const SC = G.SC, A = G.ANIM;
  const { play, circle, lane, inCircle, inLane, hit, S, sgn, begin, end, walkTo, dashEnd, sc, TK, HH } = B.api, rnd = B.api.rnd;
  const pick = G.FN.pick, kk = e => HH() * SC.depth(e.y);
  const UK = 'b_sz_zaochi', CL = n => { const u = A.get(UK); return u && u.act['zc_' + n]; };
  const tAt = (n, i) => { const c = CL(n); if (!c) return 30; let s = 0; for (let k = 0; k < i && k < c.f.length; k++) s += c.f[k][6]; return Math.max(1, Math.round(s / TK)); };
  const dur = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; };
  /* 掛點（交接的每格掛點，相對腳底、圖集像素）→ 畫面座標 */
  const sock = (e, name, n, i) => { const c = CL(n); const o = c && c.sk && c.sk[i] && c.sk[i][name]; if (!o) return null; const s = sc(e) * (c.f[i][8] || 1); return [e.x + e.face * o[0] * s, e.y + o[1] * s]; };
  const tgt = () => G.BTGT || G.H;
  const toward = e => { const T = tgt(); e.face = sgn(T.x - e.x) || e.face; };
  const P = { steel: ['#d8c8a8', '#fff4e0', '#2a2218'], blood: ['#e8402a', '#ffd0b0', '#2a0806'], earth: ['#c9a57a', '#fff0d6', '#3a2a18'] };
  const blow = (x, y, kb, up) => { if (kb && G.knockHero) G.knockHero(x, y, kb); if (up && B.launchHero) B.launchHero(up); };

  const MV = {
    /* 盾撞：前方近身一下（第 6 格），擊退 */
    shield: { go(e, m) { toward(e); play(e, 'attack1'); m.T = tAt('attack1', 5); m.L = dur('attack1'); const k = kk(e); m.cx = e.x + e.face * k * 1.5; circle(m.cx, e.y, k * 1.5, m.T); },
      step(e, m) { if (m.t === m.T) { const k = kk(e), p = sock(e, 'shield_front', 'attack1', 5) || [m.cx, e.y - k];
          if (B.impactFx) B.impactFx(p[0], e.y, 1.2, P.steel); SC.shake = Math.max(SC.shake || 0, 5); if (inCircle(m.cx, e.y, k * 1.5) && hit(e, 1.1)) blow(e.x, e.y, 1.2, 0); } return m.t >= m.L; } },
    /* 長矛三連刺：前方直線（第 5／8／11 格各判定一次） */
    thrust: { go(e, m) { toward(e); play(e, 'attack2'); m.H = [4, 7, 10].map(i => tAt('attack2', i)); m.L = dur('attack2'); const k = kk(e); m.x1 = e.x + e.face * k * 3.4; lane(e.x, e.y, m.x1, e.y, k * 0.45, m.H[0]); },
      step(e, m) { const j = m.H.indexOf(m.t); if (j >= 0) { const k = kk(e), p = sock(e, 'spear_tip', 'attack2', [4, 7, 10][j]) || [m.x1, e.y - k * 1.2];
          if (B.slashFx) B.slashFx(p[0], p[1], k * 1.4, e.face, P.steel, 'SL9', 0); if (inLane(e.x, e.y, m.x1, e.y, k * 0.45)) hit(e, j === 2 ? 0.9 : 0.6); } return m.t >= m.L; } },
    /* 齒鑿衝鋒：低頭直線衝刺（第 4～9 格移動），撞到即擊退 */
    charge: { go(e, m) { toward(e); play(e, 'skill1'); const T = tgt(), k = kk(e), dx = T.x - e.x, dy = T.y - e.y, d = Math.hypot(dx, dy) || 1; m.ux = dx / d; m.uy = dy / d * 0.6;
        [m.ex, m.ey] = dashEnd(e.x, e.y, m.ux, m.uy, k * 6.5); m.sx = e.x; m.sy = e.y; m.A = tAt('skill1', 3); m.Bt = tAt('skill1', 9); m.L = dur('skill1'); lane(e.x, e.y, m.ex, m.ey, k * 0.75, m.A); },
      step(e, m) { if (m.t > m.A && m.t <= m.Bt) { const q = (m.t - m.A) / (m.Bt - m.A), k = kk(e); e.x = m.sx + (m.ex - m.sx) * q; e.y = m.sy + (m.ey - m.sy) * q;
          if ((m.t & 3) === 0 && B.impactFx) B.impactFx(e.x - e.face * k * 0.8, e.y, 0.7, P.earth);
          if (!m.hit && inCircle(e.x + e.face * k * 0.7, e.y, k * 0.9)) { m.hit = 1; if (hit(e, 1.4)) { blow(e.x, e.y, 1.6, 0.8); const p = sock(e, 'tooth_tip', 'skill1', 6); if (B.impactFx) B.impactFx(p ? p[0] : tgt().x, tgt().y, 1.1, P.blood); } } }
        return m.t >= m.L; } },
    /* 長矛橫掃一圈：周身兩段（第 5、11 格） */
    sweep: { go(e, m) { toward(e); play(e, 'skill2'); m.H = [4, 10].map(i => tAt('skill2', i)); m.L = dur('skill2'); circle(e.x, e.y, kk(e) * 2.6, m.H[0]); },
      step(e, m) { const j = m.H.indexOf(m.t); if (j >= 0) { const k = kk(e); if (B.slashFx) B.slashFx(e.x, e.y - k * 0.8, k * 2.6, j ? -e.face : e.face, P.steel, 'SL2', j ? 0.25 : -0.2); if (B.impactFx) B.impactFx(e.x, e.y, 1.0, P.earth);
          if (inCircle(e.x, e.y, k * 2.6) && hit(e, 0.85) && j) blow(e.x, e.y, 1.0, 0); } return m.t >= m.L; } },
    /* 盾砸地：周身大震波（第 7 格），震飛 */
    slam: { go(e, m) { play(e, 'skill3'); m.T = tAt('skill3', 6); m.L = dur('skill3'); circle(e.x, e.y, kk(e) * 3.0, m.T); },
      step(e, m) { if (m.t === m.T) { const k = kk(e), p = sock(e, 'shield_front', 'skill3', 6) || [e.x + e.face * k, e.y]; if (!(B.stompFx && B.stompFx(p[0], e.y, 2.6, P.earth)) && B.impactFx) B.impactFx(p[0], e.y, 2.0, P.earth); SC.shake = 10;
          if (inCircle(e.x, e.y, k * 3.0) && hit(e, 1.3)) blow(e.x, e.y, 0.8, 1.2); } return m.t >= m.L; } },
    /* 舉盾架勢（狂暴後）：第 4～8 格架盾（受傷 −90%）；架盾時被打到 → 第 9 格盾擊反擊 */
    guard: { go(e, m) { toward(e); play(e, 'enrage'); m.G0 = tAt('enrage', 3); m.G1 = tAt('enrage', 7); m.C = tAt('enrage', 8); m.L = dur('enrage'); m.blk = 0; },
      step(e, m) { e.guard = m.t >= m.G0 && m.t < m.G1 ? 1 : 0;
        if (m.t === m.G1 - 1 && m.blk) circle(e.x, e.y, kk(e) * 2.4, m.C - m.t);
        if (m.t === m.C && m.blk) { const k = kk(e), p = sock(e, 'shield_front', 'enrage', 8) || [e.x + e.face * k, e.y]; if (B.impactFx) B.impactFx(p[0], e.y, 1.8, P.blood); if (B.roarFx) B.roarFx(e, P.blood, e.face); SC.shake = 9;
          if (inCircle(e.x, e.y, k * 2.4) && hit(e, 1.6)) blow(e.x, e.y, 1.5, 1.0); }
        return m.t >= m.L; },
      stop(e) { e.guard = 0; } },
    /* 狂暴：咆哮（第 5 格） */
    rage: { go(e, m) { play(e, 'roar'); m.T = tAt('roar', 4); m.L = dur('roar'); },
      step(e, m) { if (m.t === m.T) { const v = e.enc.v; v.rage = 1; e.atk = Math.round(e.atk * 1.25); SC.shake = 8; if (B.roarFx) B.roarFx(e, P.blood, e.face); G.UI.banner('鑿齒　狂暴', '牠舉起盾的時候別打，等盾放下'); } return m.t >= m.L; } },
    intro: { go(e, m) { toward(e); play(e, 'roar'); m.T = tAt('roar', 4); m.L = dur('roar'); }, step(e, m) { if (m.t === m.T && B.roarFx) B.roarFx(e, P.earth, e.face); return m.t >= m.L; } }
  };

  B.reg('sz_zaochi', { name: '鑿齒', sub: '十大兇獸', unit: UK, hpK: 22, atkK: 2.0, nat: 1, dir: 'r', foes: [], bust: 'bust_zaochi',
    actors: [{ id: 'zc', name: '鑿齒', size: 2.6, moves: [] }], mv: MV,
    director(enc) { const v = enc.v, e = enc.units[0]; v.t = (v.t || 0) + 1; if (enc.cd > 0) enc.cd--; if (e.st === 'dead') return;
      if (!v.intro) { v.intro = 1; begin(e, 'intro'); enc.cd = S(0.6); return; }
      if (!v.rz && e.hp <= e.hpMax * 0.5) { v.rz = 1; if (e.mv) end(e); begin(e, 'rage'); enc.cd = S(0.8); return; }
      if (e.mv || enc.cd > 0 || e.st === 'hurt') return; const T = tgt(), d = Math.hypot(T.x - e.x, (T.y - e.y) * 1.5), k = kk(e);
      let L = d < k * 2.2 ? ['shield', 'thrust', 'sweep', 'slam'] : d < k * 3.6 ? ['thrust', 'thrust', 'sweep', 'charge'] : ['charge', 'charge', 'thrust'];
      if (v.rage && d < k * 3.6 && (v.gcd || 0) <= v.t) L = L.concat(['guard', 'guard']);
      let kx = pick(L); if (kx === v.last && Math.random() < 0.6) kx = pick(L); v.last = kx; if (kx === 'guard') v.gcd = v.t + S(7);
      begin(e, kx); enc.cd = S(v.rage ? rnd(0.5, 0.9) : rnd(0.9, 1.4)); },
    onDamage(e, d) { const m = e.mv; if (e.guard && m && m.k === 'guard') { e.hp = Math.min(e.hpMax, e.hp + d * 0.9); if (!m.blk) { m.blk = 1; G.UI.toast('打在盾上了——鑿齒要反擊！'); } return true; } return false; },
    init(enc) { const e = enc.units[0]; enc.name = '十大兇獸　鑿齒'; e.face = -1; enc.v = { t: 0 }; } });

  /* ============================ 共用（九嬰、相柳） ============================ */
  const mk = (UK2, PRE) => { const cl = n => { const u = A.get(UK2); return u && u.act[PRE + '_' + n]; };
    const at = (n, i) => { const c = cl(n); if (!c) return 30; let s = 0; for (let k = 0; k < i && k < c.f.length; k++) s += c.f[k][6]; return Math.max(1, Math.round(s / TK)); };
    const du = n => { const c = cl(n); return c ? Math.round(A.dur(c) / TK) : 30; };
    const sk = (e, name, n, i) => { const c = cl(n); const o = c && c.sk && c.sk[i] && c.sk[i][name]; if (!o) return null; const s2 = sc(e) * (c.f[i][8] || 1); return [e.x + e.face * o[0] * s2, e.y + o[1] * s2]; };
    return { at, du, sk }; };
  const efx = (e, n, x, y, o, life) => { try { G.YSK.ELFX.go(e, n, x, y, o || {}, life || 50); } catch (x2) {} };
  const zoneStep = v => { for (const z of v.zones) { z.t++; if (z.t > 0 && z.t % 30 === 0 && inCircle(z.x, z.y, z.r)) hit(z.e, z.m); } v.zones = v.zones.filter(z => z.t < z.life); };

  /* ============================ 九嬰（崑崙瑤池） ============================
   * 前爪拍擊、雙首交叉咬（前方近身）；火首吐息（前方長條、紅首 1／5／9 噴火）、水首吐息（前方長條、藍首 2／6／8 噴水、擊退）、九首齊吼（周身大圈、震飛）；
   * 50% 狂暴：攻擊 +25%、加「水火同吐」（前方寬帶、紅藍首同時） */
  const JY = mk('b_sz_jiuying', 'jy'), FIRE = ['#ff5a18', '#fff0c8', '#3a2418'], WATER = ['#3f9be0', '#e2f5ff', '#1b384a'];
  const jyBreath = (e, m, an, heads, fx) => { for (const h of heads) { const p = JY.sk(e, 'mouth_' + h, an, 5) || [e.x + e.face * kk(e) * 1.5, e.y - kk(e) * 2]; efx(e, fx, p[0], Math.max(p[1], e.y - kk(e) * 0.8), { f: e.face }, 70); } };   /* 吐息貼近地面那條預警帶（嘴太高會從主角頭上飛過） */
  const JMV = {
    claw: { go(e, m) { toward(e); play(e, 'attack1'); m.T = JY.at('attack1', 5); m.L = JY.du('attack1'); const k = kk(e); m.cx = e.x + e.face * k * 1.8; circle(m.cx, e.y, k * 1.8, m.T); },
      step(e, m) { if (m.t === m.T) { const k = kk(e); if (B.slashFx) B.slashFx(m.cx, e.y - k * 0.6, k * 2.2, e.face, P.steel, 'SL2', 0.3); if (B.impactFx) B.impactFx(m.cx, e.y, 1.3, P.earth); SC.shake = 6; if (inCircle(m.cx, e.y, k * 1.8) && hit(e, 1.1)) blow(e.x, e.y, 1.2, 0); } return m.t >= m.L; } },
    cross: { go(e, m) { toward(e); play(e, 'attack2'); m.T = JY.at('attack2', 5); m.L = JY.du('attack2'); const k = kk(e); m.cx = e.x + e.face * k * 2.0; circle(m.cx, e.y, k * 2.0, m.T); },
      step(e, m) { if (m.t === m.T) { const k = kk(e); for (const h of [6, 9]) { const p = JY.sk(e, 'mouth_' + h, 'attack2', 5); if (p && B.impactFx) B.impactFx(p[0], e.y, 1.0, h === 6 ? WATER : FIRE); } if (B.slashFx) B.slashFx(m.cx, e.y - k * 0.9, k * 2.4, e.face, FIRE, 'SL3', 0); SC.shake = 6; if (inCircle(m.cx, e.y, k * 2.0)) hit(e, 1.2); } return m.t >= m.L; } },
    fire: { go(e, m) { toward(e); play(e, 'skill1'); m.T = JY.at('skill1', 5); m.L = JY.du('skill1'); const k = kk(e); m.x1 = e.x + e.face * k * 6.5; lane(e.x, e.y, m.x1, e.y, k * 0.9, m.T, '240,110,40'); },
      step(e, m) { if (m.t === m.T) { jyBreath(e, m, 'skill1', [1, 5, 9], 'firebreath'); SC.shake = 5; } if (m.t >= m.T && m.t < m.T + 36 && (m.t - m.T) % 12 === 0 && inLane(e.x, e.y, m.x1, e.y, kk(e) * 0.9)) hit(e, 0.5); return m.t >= m.L; } },
    water: { go(e, m) { toward(e); play(e, 'skill2'); m.T = JY.at('skill2', 5); m.L = JY.du('skill2'); const k = kk(e); m.x1 = e.x + e.face * k * 6.5; lane(e.x, e.y, m.x1, e.y, k * 0.9, m.T, '70,150,230'); },
      step(e, m) { if (m.t === m.T) { jyBreath(e, m, 'skill2', [2, 6, 8], 'water_jet'); SC.shake = 5; if (inLane(e.x, e.y, m.x1, e.y, kk(e) * 0.9) && hit(e, 1.3)) blow(e.x, e.y, 2.0, 0); } return m.t >= m.L; } },
    roar9: { go(e, m) { play(e, 'skill3'); m.T = JY.at('skill3', 5); m.L = JY.du('skill3'); circle(e.x, e.y, kk(e) * 3.2, m.T); },
      step(e, m) { if (m.t === m.T) { if (B.roarFx) B.roarFx(e, FIRE, e.face); if (B.stompFx) B.stompFx(e.x, e.y, 2.8, WATER); SC.shake = 10; if (inCircle(e.x, e.y, kk(e) * 3.2) && hit(e, 1.1)) blow(e.x, e.y, 0.6, 1.3); } return m.t >= m.L; } },
    both: { go(e, m) { toward(e); play(e, 'enrage'); m.T = JY.at('enrage', 6); m.L = JY.du('enrage'); const k = kk(e); m.x1 = e.x + e.face * k * 7; lane(e.x, e.y, m.x1, e.y, k * 1.4, m.T, '200,90,160'); },
      step(e, m) { if (m.t === m.T) { jyBreath(e, m, 'enrage', [1, 5, 9], 'firebreath'); jyBreath(e, m, 'enrage', [2, 6, 8], 'water_jet'); SC.shake = 10; if (inLane(e.x, e.y, m.x1, e.y, kk(e) * 1.4) && hit(e, 1.8)) blow(e.x, e.y, 2.2, 0.8); } return m.t >= m.L; } },
    rage: { go(e, m) { play(e, 'roar'); m.T = JY.at('roar', 4); m.L = JY.du('roar'); },
      step(e, m) { if (m.t === m.T) { e.enc.v.rage = 1; e.atk = Math.round(e.atk * 1.25); SC.shake = 8; if (B.roarFx) B.roarFx(e, FIRE, e.face); G.UI.banner('九嬰　狂暴', '水火同吐——看到紫色長條就往旁邊閃'); } return m.t >= m.L; } },
    intro: { go(e, m) { toward(e); play(e, 'roar'); m.T = JY.at('roar', 4); m.L = JY.du('roar'); }, step(e, m) { if (m.t === m.T && B.roarFx) B.roarFx(e, WATER, e.face); return m.t >= m.L; } } };
  B.reg('sz_jiuying', { name: '九嬰', sub: '十大兇獸', unit: 'b_sz_jiuying', hpK: 22, atkK: 2.0, nat: 1, dir: 'r', foes: [], bust: 'bust_jiuying',
    actors: [{ id: 'jy', name: '九嬰', size: 2.8, moves: [] }], mv: JMV,
    director(enc) { const v = enc.v, e = enc.units[0]; v.t = (v.t || 0) + 1; if (enc.cd > 0) enc.cd--; if (e.st === 'dead') return;
      if (!v.intro) { v.intro = 1; begin(e, 'intro'); enc.cd = S(0.6); return; }
      if (!v.rz && e.hp <= e.hpMax * 0.5) { v.rz = 1; if (e.mv) end(e); begin(e, 'rage'); enc.cd = S(0.8); return; }
      if (e.mv || enc.cd > 0 || e.st === 'hurt') return; const T = tgt(), d = Math.hypot(T.x - e.x, (T.y - e.y) * 1.5), k = kk(e);
      let L = d < k * 2.6 ? ['claw', 'cross', 'cross', 'roar9'] : ['fire', 'water', 'fire', 'water', 'roar9'];
      if (v.rage && d > k * 1.5 && (v.bcd || 0) <= v.t) L = L.concat(['both', 'both']);
      let kx = pick(L); if (kx === v.last && Math.random() < 0.6) kx = pick(L); v.last = kx; if (kx === 'both') v.bcd = v.t + S(8);
      if ((kx === 'claw' || kx === 'cross') && d > k * 2.2) { walkTo(e, T.x - sgn(T.x - e.x) * k * 1.8, T.y, 3); }
      begin(e, kx); enc.cd = S(v.rage ? rnd(0.6, 1.0) : rnd(1.0, 1.5)); },
    init(enc) { const e = enc.units[0]; enc.name = '十大兇獸　九嬰'; e.face = -1; enc.v = { t: 0 }; } });

  /* ============================ 相柳（真綠洲） ============================
   * 單首突咬（前方）、三首連咬（前方三段）、九首輪咬（九次，每次咬主角當下的位置，預兆 0.5 秒）、毒沼（主角附近 3 處毒池 4 秒）、九首齊吐（前方扇形三條）；
   * 50% 狂暴：攻擊 +25%、加「毒雨」（主角周圍 6 處落點、落地留毒池） */
  const XL = mk('b_sz_xiangliu', 'xl'), POI = ['#62d23c', '#ecffcc', '#22361a'];
  const pool = (e, x, y, r, life) => { e.enc.v.zones.push({ e, x, y, r, t: 0, life, m: 0.35 }); efx(e, 'poison_pool', x, y, { g: 1 }, life); };
  const XMV = {
    bite: { go(e, m) { toward(e); play(e, 'attack1'); m.T = XL.at('attack1', 5); m.L = XL.du('attack1'); const k = kk(e); m.x1 = e.x + e.face * k * 3.2; lane(e.x, e.y, m.x1, e.y, k * 0.6, m.T); },
      step(e, m) { if (m.t === m.T) { const p = XL.sk(e, 'mouth_5', 'attack1', 5); if (B.impactFx) B.impactFx(p ? p[0] : m.x1, e.y, 1.1, POI); if (inLane(e.x, e.y, m.x1, e.y, kk(e) * 0.6) && hit(e, 1.1)) blow(e.x, e.y, 1.0, 0); } return m.t >= m.L; } },
    bite3: { go(e, m) { toward(e); play(e, 'attack2'); m.H = [4, 7, 10].map(i => XL.at('attack2', i)); m.L = XL.du('attack2'); const k = kk(e); m.x1 = e.x + e.face * k * 3.4; lane(e.x, e.y, m.x1, e.y, k * 0.7, m.H[0]); },
      step(e, m) { const j = m.H.indexOf(m.t); if (j >= 0) { const p = XL.sk(e, 'mouth_' + [3, 6, 9][j], 'attack2', [4, 7, 10][j]); if (B.impactFx) B.impactFx(p ? p[0] : m.x1, e.y, 0.9, POI); if (inLane(e.x, e.y, m.x1, e.y, kk(e) * 0.7)) hit(e, 0.6); } return m.t >= m.L; } },
    nine: { go(e, m) { toward(e); play(e, 'skill1'); m.H = [4, 6, 8, 10, 12, 14, 16, 18, 20].map(i => XL.at('skill1', i)); m.L = XL.du('skill1'); m.P = []; },
      step(e, m) { const T = tgt(), k = kk(e); m.H.forEach((h, i) => { if (m.t === Math.max(1, h - 30)) { m.P[i] = [T.x, T.y]; circle(T.x, T.y, k * 0.85, h - m.t); } });
        const j = m.H.indexOf(m.t); if (j >= 0 && m.P[j]) { const [x, y] = m.P[j]; if (B.impactFx) B.impactFx(x, y, 0.9, POI); SC.shake = 3; if (inCircle(x, y, k * 0.85)) hit(e, 0.55); } return m.t >= m.L; } },
    swamp: { go(e, m) { play(e, 'skill2'); m.T = XL.at('skill2', 6); m.L = XL.du('skill2'); const T = tgt(), k = kk(e); m.P = [[T.x, T.y], [T.x + k * 1.6, T.y + 30], [T.x - k * 1.6, T.y - 30]]; for (const [x, y] of m.P) circle(x, y, k * 1.0, m.T, '120,200,90'); },
      step(e, m) { if (m.t === m.T) { const k = kk(e); for (const [x, y] of m.P) { pool(e, x, y, k * 1.0, S(4)); } if (m.P.some(([x, y]) => inCircle(x, y, k * 1.0))) hit(e, 0.8); } return m.t >= m.L; } },
    fan: { go(e, m) { toward(e); play(e, 'skill3'); m.T = XL.at('skill3', 6); m.L = XL.du('skill3'); const k = kk(e); m.A = [-0.4, 0, 0.4].map(a => [e.x + e.face * Math.cos(a) * k * 6, e.y + Math.sin(a) * k * 6 * 0.6]); for (const [x, y] of m.A) lane(e.x, e.y, x, y, k * 0.55, m.T, '120,200,90'); },
      step(e, m) { if (m.t === m.T) { for (const h of [2, 5, 8]) { const p = XL.sk(e, 'mouth_' + h, 'skill3', 6); if (p) efx(e, 'ox_poison', p[0], Math.max(p[1], e.y - kk(e) * 0.8), { f: e.face }, 70); } SC.shake = 6; if (m.A.some(([x, y]) => inLane(e.x, e.y, x, y, kk(e) * 0.55))) hit(e, 1.2); } return m.t >= m.L; } },
    rain: { go(e, m) { play(e, 'enrage'); m.T = XL.at('enrage', 7); m.L = XL.du('enrage'); const T = tgt(), k = kk(e); m.P = [[T.x, T.y]]; for (let i = 0; i < 5; i++) { const a = Math.random() * 6.283, r = k * rnd(1.2, 3.2); m.P.push([T.x + Math.cos(a) * r, T.y + Math.sin(a) * r * 0.5]); } for (const [x, y] of m.P) circle(x, y, k * 0.8, m.T + 20, '120,200,90'); },
      step(e, m) { if (m.t === m.T && B.roarFx) B.roarFx(e, POI, e.face); if (m.t === m.T + 20) { const k = kk(e); for (const [x, y] of m.P) { if (B.impactFx) B.impactFx(x, y, 0.8, POI); pool(e, x, y, k * 0.8, S(3)); } SC.shake = 6; if (m.P.some(([x, y]) => inCircle(x, y, k * 0.8))) hit(e, 1.0); } return m.t >= Math.max(m.L, m.T + 24); } },
    rage: { go(e, m) { play(e, 'roar'); m.T = XL.at('roar', 4); m.L = XL.du('roar'); },
      step(e, m) { if (m.t === m.T) { e.enc.v.rage = 1; e.atk = Math.round(e.atk * 1.25); SC.shake = 8; if (B.roarFx) B.roarFx(e, POI, e.face); G.UI.banner('相柳　狂暴', '毒雨——看地上的綠圈閃開，別站在毒池裡'); } return m.t >= m.L; } },
    intro: { go(e, m) { toward(e); play(e, 'roar'); m.T = XL.at('roar', 4); m.L = XL.du('roar'); }, step(e, m) { if (m.t === m.T && B.roarFx) B.roarFx(e, POI, e.face); return m.t >= m.L; } } };
  B.reg('sz_xiangliu', { name: '相柳', sub: '十大兇獸', unit: 'b_sz_xiangliu', hpK: 22, atkK: 2.0, nat: 1, dir: 'r', foes: [], bust: 'bust_xiangliu',
    actors: [{ id: 'xl', name: '相柳', size: 2.8, moves: [] }], mv: XMV,
    director(enc) { const v = enc.v, e = enc.units[0]; v.t = (v.t || 0) + 1; zoneStep(v); if (enc.cd > 0) enc.cd--; if (e.st === 'dead') { v.zones.length = 0; return; }
      if (!v.intro) { v.intro = 1; begin(e, 'intro'); enc.cd = S(0.6); return; }
      if (!v.rz && e.hp <= e.hpMax * 0.5) { v.rz = 1; if (e.mv) end(e); begin(e, 'rage'); enc.cd = S(0.8); return; }
      if (e.mv || enc.cd > 0 || e.st === 'hurt') return; const T = tgt(), d = Math.hypot(T.x - e.x, (T.y - e.y) * 1.5), k = kk(e);
      let L = d < k * 3.0 ? ['bite', 'bite3', 'bite3', 'nine', 'swamp'] : ['nine', 'fan', 'fan', 'swamp'];
      if (v.rage && (v.rcd || 0) <= v.t) L = L.concat(['rain', 'rain']);
      let kx = pick(L); if (kx === v.last && Math.random() < 0.6) kx = pick(L); v.last = kx; if (kx === 'rain') v.rcd = v.t + S(9);
      begin(e, kx); enc.cd = S(v.rage ? rnd(0.6, 1.0) : rnd(1.0, 1.5)); },
    finish(enc) { if (enc.v && enc.v.zones) enc.v.zones.length = 0; },
    init(enc) { const e = enc.units[0]; enc.name = '十大兇獸　相柳'; e.face = -1; enc.v = { t: 0, zones: [] }; } });

  /* ============================ 資料驅動頭目（大風、封豨、修蛇、四凶） ============================
   * 每招＝{ an 動作, k 種類, ev 事件格（交接 events.frame−1）, …參數 }；種類：
   *   front 前方圓（cx 距離、r 半徑）　self 周身圓　lane 前方直線（L、w）　dash 衝向主角（ev[0] 起跑、ev[末] 停；碰到即撞）
   *   aim 打主角當下位置（每個事件前 0.5 秒標圈）　gust 推開（全場風，持續推、定時小傷）　pull 吸入（把主角往嘴拉，ev[末] 咬合）
   *   （swap／grab／pull／burrow 一律對主角本人，不對夥伴）
   *   swap 與主角換位（ev[0] 換、之後的事件打周身）　grab 吞噬（ev[0] 咬住、ev[1] 傷害、ev[2] 甩出；抓不到就只咬一下）
   *   burrow 鑽地（ev[0] 入地、ev[1] 從主角腳下冒出、ev[2] 命中）　ring 盤身圍場（大圈全場傷，只有貼近本體 safe 半徑內安全）
   * m＝傷害倍率（每個事件）、kb 擊退、up 震飛、fx 特效（slash／impact／stomp／roar／或 ELFX 名稱）、pal 色盤、n＋a＝提示列（招式名＋該做什麼） */
  const PAL = { earth: P.earth, steel: P.steel, blood: P.blood, wind: ['#bfe0e8', '#ffffff', '#24343a'], poison: POI, dark: ['#8a5ad0', '#efe0ff', '#1c1028'], fire: FIRE, water: WATER,
    holy: ['#ffe9a8', '#ffffff', '#3a2a08'], thunder: ['#9fd0ff', '#ffffff', '#14203a'], jade: ['#5ce7d4', '#e8fffa', '#0a2a26'] };   /* r3.769.0：聖光（許珀里翁、撒旦白羽）、雷（夔王）、玉色（神器化身覺醒） */
  const doFx = (e, m, x, y, k) => { const c = m.c, pal = PAL[c.pal] || P.earth; for (const f of [].concat(c.fx || 'impact')) {
      if (f === 'slash') { if (B.slashFx) B.slashFx(x, y - k * 0.7, k * (c.r || 1.6) * 1.2, e.face, pal, 'SL2', 0.2); }
      else if (f === 'impact') { if (B.impactFx) B.impactFx(x, y, 1.2, pal); } else if (f === 'stomp') { if (!(B.stompFx && B.stompFx(x, y, 2.4, pal)) && B.impactFx) B.impactFx(x, y, 1.8, pal); }
      else if (f === 'roar') { if (B.roarFx) B.roarFx(e, pal, e.face); } else efx(e, f, x, y, { g: 1, f: e.face }, 60); } };
  const KD = {
    front: { go(e, m, k) { m.cx = e.x + e.face * k * (m.c.cx || 1.6); circle(m.cx, e.y, k * m.c.r, m.E[0]); }, ev(e, m, k, j) { doFx(e, m, m.cx, e.y, k); return inCircle(m.cx, e.y, k * m.c.r); } },
    self: { go(e, m, k) { circle(e.x, e.y, k * m.c.r, m.E[0]); }, ev(e, m, k) { doFx(e, m, e.x, e.y, k); return inCircle(e.x, e.y, k * m.c.r); } },
    lane: { go(e, m, k) { m.x1 = e.x + e.face * k * m.c.L; lane(e.x, e.y, m.x1, e.y, k * m.c.w, m.E[0]); }, ev(e, m, k) { doFx(e, m, (e.x + m.x1) / 2, e.y, k); return inLane(e.x, e.y, m.x1, e.y, k * m.c.w); } },
    dash: { go(e, m, k) { const T = tgt(), dx = T.x - e.x, dy = T.y - e.y, d = Math.hypot(dx, dy) || 1; [m.ex, m.ey] = dashEnd(e.x, e.y, dx / d, dy / d * 0.6, k * m.c.L); m.sx = e.x; m.sy = e.y; lane(e.x, e.y, m.ex, m.ey, k * (m.c.w || 0.8), m.E[0]); },
      step(e, m, k) { const a = m.E[0], b = m.E[m.E.length - 1]; if (m.t > a && m.t <= b) { const q = (m.t - a) / (b - a); e.x = m.sx + (m.ex - m.sx) * q; e.y = m.sy + (m.ey - m.sy) * q; if ((m.t & 3) === 0 && B.impactFx) B.impactFx(e.x - e.face * k * 0.8, e.y, 0.7, P.earth);
          if (!m.hit && inCircle(e.x + e.face * k * 0.8, e.y, k * 1.0)) { m.hit = 1; if (hit(e, m.c.m)) blow(e.x, e.y, m.c.kb || 1.4, m.c.up || 0); } } }, ev(e, m, k, j) { if (j === m.E.length - 1) doFx(e, m, e.x + e.face * k, e.y, k); return false; } },
    aim: { go(e, m, k) { m.P = []; }, step(e, m, k) { const T = tgt(); m.E.forEach((h, i) => { if (m.t === Math.max(1, h - 30)) { m.P[i] = [T.x, T.y]; circle(T.x, T.y, k * m.c.r, h - m.t); } }); },
      ev(e, m, k, j) { const p = m.P[j]; if (!p) return false; doFx(e, m, p[0], p[1], k); return inCircle(p[0], p[1], k * m.c.r); } },
    gust: { go(e, m, k) { }, step(e, m, k) { if (m.t >= m.E[0] && m.t < m.E[0] + (m.c.dur || 90)) { const T = tgt(); if (G.knockHero && (m.t & 7) === 0) G.knockHero(e.x, e.y, m.c.push || 0.5); if ((m.t - m.E[0]) % 30 === 0 && Math.random() < 0.7) efx(e, 'whirlwind', T.x, T.y, { g: 1 }, 40); } },
      ev(e, m, k) { doFx(e, m, e.x, e.y, k); return Math.hypot(tgt().x - e.x, tgt().y - e.y) < k * (m.c.r || 9); } },
    pull: { go(e, m, k) { circle(e.x + e.face * k * 1.2, e.y, k * 1.5, m.E[m.E.length - 1]); }, step(e, m, k) { const T = G.H; if (m.t < m.E[m.E.length - 1] && T.hp > 0 && !(G.H.inv > 0 && G.H.dodge)) { const dx = e.x + e.face * k * 1.2 - T.x, dy = e.y - T.y, d = Math.hypot(dx, dy) || 1; if (d > k * 0.5) { const v = Math.min(d, k * 0.045 * (m.c.pw || 1)); T.x += dx / d * v; T.y += dy / d * v * 0.6; } if ((m.t & 15) === 0) efx(e, 'inward_vortex', e.x + e.face * k * 1.2, e.y, { g: 1 }, 40); } },
      ev(e, m, k, j) { if (j < m.E.length - 1) return false; doFx(e, m, e.x + e.face * k * 1.2, e.y, k); return inCircle(e.x + e.face * k * 1.2, e.y, k * 1.5); } },
    swap: { go(e, m, k) { }, ev(e, m, k, j) { if (j === 0) { const T = G.H, x = e.x, y = e.y; efx(e, 'chaos_swap', x, y, { g: 1 }, 50); efx(e, 'chaos_swap', T.x, T.y, { g: 1 }, 50); e.x = T.x; e.y = T.y; T.x = x; T.y = y; toward(e); if (m.E.length > 1) circle(e.x, e.y, k * m.c.r, m.E[1] - m.t); return false; }
        doFx(e, m, e.x, e.y, k); return inCircle(e.x, e.y, k * m.c.r); } },
    grab: { go(e, m, k) { m.cx = e.x + e.face * k * (m.c.cx || 1.6); circle(m.cx, e.y, k * 1.1, m.E[0]); },
      step(e, m, k) { if (m.held) { const p = [e.x + e.face * k * 1.0, e.y]; G.H.x += (p[0] - G.H.x) * 0.3; G.H.y += (p[1] - G.H.y) * 0.3; G.H._stn = Math.max(G.H._stn || 0, 4); } },
      ev(e, m, k, j) { if (j === 0) { if (Math.hypot(G.H.x - m.cx, (G.H.y - e.y) * 1.5) < k * 1.1 && G.H.hp > 0) { m.held = 1; G.UI.toast('被' + (e.enc.name || '').split('　').pop() + '咬住了！連按攻擊掙脫'); } else doFx(e, m, m.cx, e.y, k); return !m.held && inCircle(m.cx, e.y, k * 1.1); }
        if (!m.held) return false; if (j === m.E.length - 1) { m.held = 0; blow(e.x, e.y, 1.8, 1.0); doFx(e, m, G.H.x, G.H.y, k); return true; } return true; } },
    burrow: { go(e, m, k) { }, step(e, m, k) { if (m.t === m.E[1] - 30) { const T = G.H; m.px = T.x; m.py = T.y; circle(T.x, T.y, k * m.c.r, 30); } },
      ev(e, m, k, j) { if (j === 0) { efx(e, 'burrow_dust', e.x, e.y, { g: 1 }, 50); return false; } if (j === 1) { if (m.px != null) { e.x = m.px; e.y = m.py; } efx(e, 'burrow_dust', e.x, e.y, { g: 1 }, 50); return false; }
        doFx(e, m, e.x, e.y, k); return inCircle(e.x, e.y, k * m.c.r); } },
    ring: { go(e, m, k) { circle(e.x, e.y, k * m.c.r, m.E[1]); circle(e.x, e.y, k * m.c.safe, m.E[1], '160,230,180').safe = 1; },   /* r3.802.0：安全圈要用 221 認得的安全色，不然一律畫成紅色 */
      ev(e, m, k, j) { if (j === 0) return false; doFx(e, m, e.x, e.y, k); const d = Math.hypot(tgt().x - e.x, (tgt().y - e.y) * 1.5); return j === 1 && d < k * m.c.r && d > k * m.c.safe; } } };
  /* ============ r3.802.0：終章頭目強化——共用特效與新招式種類 ============
   * 特效一律用現有素材：26 的 slashFx／impactFx／stompFx／crack／inkFx、251 的 GX（地裂電紋、天雷、閃白、變暗、擊飛）、ELFX 招式動畫（eruption、holy_strike…）。 */
  const GXo = () => G.OLB && G.OLB.GX, T5o = () => B.T5 && B.T5(), CST = (x, y) => ({ x, y, face: 1, mv: { k: 'scn' }, boss: 1 });   /* CST＝在某點放招式特效用的假施放者（頭目級大小） */
  const XF = {
    /* 一條地裂：沿線冒裂石（ELFX stone_crack），只在終點放一次 26 的大地裂（B.crack 很亮，同時好幾個會把畫面洗白） */
    crackLine(x0, y0, x1, y1, k, P, n) { n = n || 4; for (let i = 1; i <= n; i++) { const q = i / n, x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * q; setTimeout(() => { efx(CST(x, y), 'stone_crack', x, y, { g: 1 }, 45); if (i === n) { if (B.crack) B.crack(x, y, k * 0.9, { life: 1400 }); if (B.impactFx) B.impactFx(x, y, 0.9, P); } }, i * 40); } },
    pillar(e, x, y, k, P, n) { efx(e, n || 'eruption', x, y, { g: 1 }, 60); if (B.stompFx) B.stompFx(x, y, 1.6, P); const g = GXo(); if (g) g.cracks(x, y, 1.6, { P }); },
    /* 一次好幾根時用輕版（只有招式動畫＋地裂），避免疊加發光把畫面整片洗白 */
    pillarL(e, x, y, k, P, n, d) { setTimeout(() => { efx(e, n || 'eruption', x, y, { g: 1 }, 55); efx(CST(x, y), 'stone_crack', x, y, { g: 1 }, 45); }, (d || 0) * 16); },
    bolt(x, y, s, P) { const g = GXo(); if (g) g.godBolt(x, y, s || 1, { P, sh: 8, fl: 0.25 }); },
    ring(e, x, y, R, P) { if (B.stompFx) B.stompFx(x, y, R, P); const g = GXo(); if (g) g.cracks(x, y, R * 0.8, { P }); },
    burn(e, pts, r, life, P, n) { const k = HH() * SC.depth(pts[0][1]); for (const [x, y] of pts) B.zones.push({ k: 'burn', e, x, y, t: 0, life, r: k * r, every: 30 });   /* 地上留著燒：每 0.5 秒碰到就受傷 */
      let t = 0; const lp = () => { if (!B.enc || B.enc.done || (t += 12) > life) return; const p = pts[Math.floor(Math.random() * pts.length)]; efx(e, n || 'fire_burst', p[0] + (Math.random() - 0.5) * k * r, p[1] + (Math.random() - 0.5) * k * r * 0.5, { g: 1 }, 40); G.STORY.later(12, lp); }; lp(); } };
  Object.assign(KD, {
    /* 三道扇形直線（飛刀、鏡光） */
    fan: { go(e, m, k) { const T = tgt(), a0 = Math.atan2(T.y - e.y, T.x - e.x), sp = m.c.sp || 0.3; m.L3 = [-sp, 0, sp].map(d => [e.x + Math.cos(a0 + d) * k * m.c.L, e.y + Math.sin(a0 + d) * k * m.c.L * 0.6]); m.L3.forEach(p => lane(e.x, e.y, p[0], p[1], k * m.c.w, m.E[0])); },
      ev(e, m, k) { let h = false; for (const p of m.L3) { doFx(e, m, (e.x + p[0]) / 2, (e.y + p[1]) / 2, k); if (inLane(e.x, e.y, p[0], p[1], k * m.c.w)) h = true; } return h; } },
    /* 一圈一圈往外擴（大地翻起、琴音）：第 j 個事件打第 j 圈的環帶 */
    rings: { go(e, m, k) { m.cx = e.x; m.cy = e.y; m.c.R.forEach((r, i) => circle(e.x, e.y, k * r, m.E[i])); },
      ev(e, m, k, j) { const r = k * m.c.R[j], r0 = j ? k * m.c.R[j - 1] * 0.8 : 0, d = Math.hypot(tgt().x - m.cx, (tgt().y - m.cy) * 1.5); return d < r && d >= r0; } },
    /* 從身上往六個方向裂開（插劍熔岩） */
    radial: { go(e, m, k) { const D6 = [[1, 0], [-1, 0], [0.75, 0.45], [-0.75, 0.45], [0.75, -0.45], [-0.75, -0.45]]; m.R6 = D6.map(([dx, dy]) => [e.x + dx * k * m.c.L, e.y + dy * k * m.c.L * 0.6]); m.R6.forEach(p => lane(e.x, e.y, p[0], p[1], k * m.c.w, m.E[0])); },
      ev(e, m, k) { let h = false; for (const p of m.R6) if (inLane(e.x, e.y, p[0], p[1], k * m.c.w)) h = true; return h; } },
    /* 半場燒起來（焚世之火）：主角那一側整片，之後留著燒 */
    half: { go(e, m, k) { const T = tgt(); m.sd = T.x < e.x ? -1 : 1; m.x1 = e.x + m.sd * k * 11; lane(e.x, e.y, m.x1, e.y, k * 3.2, m.E[0]); },
      ev(e, m, k) { const pts = []; for (let i = 1; i <= 7; i++) for (const dy of [-k * 1.3, 0, k * 1.3]) pts.push([e.x + m.sd * k * 1.5 * i, e.y + dy * 0.6]); XF.burn(e, pts, 1.0, S(5), PAL.fire, 'fire_burst'); return inLane(e.x, e.y, m.x1, e.y, k * 3.2); } },
    /* 日落：畫面變暗，只有三個光圈裡安全，圈外每 0.5 秒受傷 */
    sunset: { go(e, m, k) { const T = tgt(); m.safe = [[T.x - k * 2.2, T.y], [T.x + k * 2.4, T.y + 30], [T.x, T.y - 60]].map(([x, y]) => (SC.snap && SC.snap(x, y, 'walk', 200)) || [x, y]); },
      step(e, m, k) { if (m.t < m.E[0]) return; const el = m.t - m.E[0], g = GXo(); if (el === 0 && g) g.darken(0.62, S(m.c.hold || 5)); if (el % 50 === 0) for (const [x, y] of m.safe) { circle(x, y, k * 1.15, 50, '255,236,170').safe = 1; efx(e, 'holy_glint', x, y - k * 0.3, { g: 1 }, 40); }
        if (el > 30 && el % 30 === 0) { const T = tgt(), ok = m.safe.some(([x, y]) => Math.hypot(T.x - x, (T.y - y) * 1.5) < k * 1.15); if (!ok && hit(e, 0.32)) efx(e, 'holy_strike', T.x, T.y, { g: 1 }, 40); } },
      ev(e, m, k) { return false; } },
    /* 時間回溯：撐 3 秒，期間沒被打掉 3% 血 → 回 8% 血 */
    rewind: { go(e, m, k) { m.h0 = e.hp; m.J = m.E[0] + S(m.c.hold || 3) - 2; circle(e.x, e.y, k * 1.8, m.J, '170,120,230'); efx(e, 'reverse_curse', e.x, e.y, { g: 1 }, 80); },
      step(e, m, k) { if (m.t === m.E[0]) play(e, m.c.an, true); if (m.t % 20 === 0 && m.t < m.J) efx(e, 'inward_vortex', e.x, e.y - k * 0.6, { g: 1 }, 30);
        if (m.t === m.J) { if (m.h0 - e.hp < e.hpMax * 0.03) { e.hp = Math.min(e.hpMax, e.hp + e.hpMax * 0.08); efx(e, 'holy_burst', e.x, e.y - k, { g: 1 }, 60); const g = GXo(); if (g) g.flash(0.2, '200,170,255'); G.UI.toast('時間倒回去了——傷口不見了'); }
          else { if (B.impactFx) B.impactFx(e.x, e.y, 2, PAL.dark); SC.shake = 10; G.UI.toast('打斷了！'); } } },
      ev(e, m, k) { return false; } },   /* 撐 hold 秒（播 roar 動作），期間被打掉 3% 血就算打斷 */
    /* 分身（洛基）：瞬移到三個點之一，另外兩點留殘影，殘影各丟一道飛刀 */
    split: { go(e, m, k) { const T = tgt(), P3 = [[T.x - k * 3, T.y - 20], [T.x + k * 3, T.y + 20], [T.x + (Math.random() < 0.5 ? -1 : 1) * k * 1.5, T.y - k * 1.6]].map(([x, y]) => (SC.snap && SC.snap(x, y, 'walk', 220)) || [x, y]);
        const i0 = Math.floor(Math.random() * 3); efx(e, 'rot_mist', e.x, e.y - k * 0.4, { g: 1 }, 40); e.x = P3[i0][0]; e.y = P3[i0][1]; toward(e); m.ph = P3.filter((_, i) => i !== i0); efx(e, 'dark_wave', e.x, e.y, { g: 1 }, 40);
        const u = A.get(e.unit), cl = u && (u.act.al_idle_r || u.act.al_idle), s0 = sc(e), live = m.E[m.E.length - 1] + 10;
        if (G.VX && G.VX.custom && cl) for (const p of m.ph) { const f = T.x < p[0]; let t = 0; G.VX.custom(() => { if (++t > live || !B.enc || B.enc.done) return; A.draw(u, A.frameAt(cl, G.t * TK), p[0], p[1], s0, f, 0.55); }, live); }
        for (const p of m.ph) lane(p[0], p[1], T.x, T.y, k * 0.55, m.E[0]); m.tg = [T.x, T.y]; },
      ev(e, m, k, j) { let h = false; for (const p of m.ph) { if (j === 0) { if (B.slashFx) B.slashFx((p[0] + m.tg[0]) / 2, (p[1] + m.tg[1]) / 2 - k * 0.4, k * 1.6, p[0] < m.tg[0] ? 1 : -1, PAL.dark, 'SL6'); efx(e, 'cross_cut', m.tg[0], m.tg[1] - k * 0.4, { g: 1 }, 40); if (inLane(p[0], p[1], m.tg[0], m.tg[1], k * 0.55)) h = true; }
          else efx(e, 'rot_mist', p[0], p[1] - k * 0.4, { g: 1 }, 40); } return h; } } });
  /* r3.802.0：c.gx(e, m, k, j)＝每個事件的專屬特效（地裂、火柱、光矛…照頭目配色、打在招式落點）；c.hold＝招式持續秒數（日落、回溯這種要撐一段時間的）；c.then＝接著出的下一招（連段） */
  const mkMove = (B2, c) => ({ go(e, m) { if (c.k !== 'swap') toward(e); m.c = c; play(e, c.an); m.E = c.ev.map(i => B2.at(c.an, i)); m.L = Math.max(B2.du(c.an), m.E[m.E.length - 1] + 2, c.hold ? m.E[0] + S(c.hold) : 0); KD[c.k].go(e, m, kk(e)); },
    step(e, m) { const k = kk(e), K = KD[c.k]; if (K.step) K.step(e, m, k); const j = m.E.indexOf(m.t);
      if (j >= 0) { const hitOk = K.ev(e, m, k, j); if (c.gx) try { c.gx(e, m, k, j); } catch (x) { console.warn('gx', c.an, x); } if (c.sh) SC.shake = Math.max(SC.shake || 0, c.sh); if (hitOk && hit(e, c.m)) blow(e.x, e.y, c.kb || 0, c.up || 0);
        if (c.sum && j === 0 && G.spawnOni) { const live = G.E.filter(q => q.type === c.sum.t && q.st !== 'dead').length;   /* r3.769.1：召喚小怪（芬里爾召深淵之物）：場上最多 4 隻 */
          for (let i = 0; i < Math.min(c.sum.n, 4 - live); i++) { const x = e.x + (i ? -1 : 1) * k * (1.2 + i * 0.4), y = e.y + (i % 2 ? 30 : -20), sp = (SC.snap && SC.snap(x, y, 'walk', 200)) || [x, y]; const q = G.spawnOni(sp[0], sp[1], 10, e.lv, c.sum.t); if (q) efx(q, 'dark_wave', q.x, q.y, { g: 1 }, 40); } } }
      const fin = m.t >= m.L; if (fin && c.then && e.enc && e.enc.v) e.enc.v.next = [].concat(c.then)[Math.floor(Math.random() * [].concat(c.then).length)]; return fin; },
    stop(e, m) { if (m && m.held) { m.held = 0; } } });
  const REGD = {};   /* r3.769.1：登記過的頭目定義（換階段用） */
  /* 換階段（牛魔王人形 → 大白牛、撒旦白羽 → 黑羽）：同一場戰鬥裡換成另一個頭目的圖與招式，血量補滿當作新的一條，重播登場 */
  const swapTo = (e, nid) => { const N = REGD['sz_' + nid]; if (!N) return; const enc = e.enc, u = A.get(N.unit); if (!u) return; const a0 = N.actors[0], idle = u.act[a0.id + '_idle_' + N.dir] || u.act[a0.id + '_idle'];
    enc.D = N; enc.id = 'sz_' + nid; e.D = N; e.def0 = a0; e.actor = a0.id; e.name = a0.name; e.unit = N.unit; e.type = 'b_sz_' + nid; e.size = e.ratio = a0.size;
    if (idle) e.vh = idle.f.map(f => f[5]).sort((p, q) => p - q)[idle.f.length >> 1];
    e.mv = null; e.st = 'walk'; e.hp = e.hpMax; e.flash = 0; if (N.init) N.init(enc); enc.cd = S(0.3); play(e, 'idle', true); G.UI.banner(enc.name, ''); };
  /* r3.770.0：切磋戰結束（頭目或主角先掉到三成）：直接收場，頭目播收招（loss），主角血量墊到三成 */
  const duelEnd = e => { const enc = e.enc; if (!enc || enc.done) return; if (e.mv) end(e); e.hp = Math.max(e.hp, 1); enc.done = true; enc.winT = 0; e.st = 'walk'; play(e, 'idle', true);
    B.tg.length = 0; B.zones.length = 0; B.proj.length = 0; const Hh = G.H; Hh.hp = Math.max(Hh.hp, Math.round(Hh.hpMax * 0.3)); G.UI.banner('切磋結束', ''); };
  (function hkD() { if (!G.hurtHero) return G.WAIT(hkD, 80); const h0 = G.hurtHero; G.hurtHero = function () { const r = h0.apply(this, arguments); const enc = B.enc, Hh = G.H;
      if (enc && !enc.done && enc.v && enc.v.duel && Hh.hp < Hh.hpMax * 0.3) { Hh.hp = Math.round(Hh.hpMax * 0.3); enc.v.duelEnd = 1; } return r; }; })();
  const mkBoss = (id, o) => { const B2 = mk('b_sz_' + id, o.pre), MV2 = {};
    for (const [n, c] of Object.entries(o.mv)) MV2[n] = mkMove(B2, c);
    const RA = o.rageAn || 'roar', IA = o.introAn || 'roar', RL = o.rageL || ['enrage'];   /* r3.769.0：狂暴／登場動作可換（神器化身＝phase_shift 覺醒、大白牛沒有 roar）；狂暴後追加的招式清單 */
    MV2.rage = { go(e, m) { play(e, RA); m.T = B2.at(RA, o.rageAt || 4); m.L = B2.du(RA); }, step(e, m) { if (m.t === m.T) { e.enc.v.rage = 1; e.atk = Math.round(e.atk * 1.25); SC.shake = 8; if (B.roarFx) B.roarFx(e, PAL[o.pal] || P.blood, e.face); if (o.onRage) o.onRage(e); G.UI.banner(o.name + (o.rageWord || '　狂暴'), o.rageTip); } return m.t >= m.L; } };
    MV2.intro = { go(e, m) { toward(e); play(e, IA); m.T = B2.at(IA, 4); m.L = B2.du(IA); }, step(e, m) { if (m.t === m.T && B.roarFx) B.roarFx(e, PAL[o.pal] || P.earth, e.face); return m.t >= m.L; } };
    if (o.next) MV2.phase = { go(e, m) { const nx = o.next; play(e, nx.an); m.S = B2.at(nx.an, nx.f || 6); m.L = B2.du(nx.an); e.inv = 1; G.UI.banner(o.name, nx.tip || ''); },
      step(e, m) { if (m.t === m.S) { SC.shake = 9; for (const f of [].concat(o.next.fx || 'blast')) efx(e, f, e.x, e.y, { g: 1, f: e.face }, 60); } if (m.t >= m.L) { e.inv = 0; swapTo(e, o.next.id); return true; } return false; },
      stop(e) { e.inv = 0; } };
    B.reg('sz_' + id, REGD['sz_' + id] = { name: o.name, sub: o.sub || '十大兇獸', unit: 'b_sz_' + id, hpK: o.hpK || 22, atkK: o.atkK || 2.0, nat: 1, dir: 'r', foes: o.foes || [], bust: o.bust || 'bust_' + id,
      actors: [{ id: o.pre, name: o.name, size: o.size, moves: [] }], mv: MV2,
      director(enc) { const v = enc.v, e = enc.units[0]; v.t = (v.t || 0) + 1; if (enc.cd > 0) enc.cd--; if (e.st === 'dead') return; if (o.tick) o.tick(enc, e);
        if (!v.intro) { v.intro = 1; begin(e, 'intro'); enc.cd = S(0.6); return; }
        if (o.duel && !enc.done && (e.hp <= e.hpMax * o.duel || v.duelEnd)) { duelEnd(e); return; }   /* r3.770.0：切磋戰——誰先掉到三成血就結束，雙方都不倒 */
        if (!o.duel && !v.rz && e.hp <= e.hpMax * (o.next ? o.next.at || 0.5 : 0.5)) { v.rz = 1; if (e.mv) end(e); begin(e, o.next ? 'phase' : 'rage'); enc.cd = S(0.8); return; }
        if (o.escort && !v.duel) { const es = o.escort; if (v.t % S(es.every || 18) === 0 && G.spawnOni) { const live = G.E.filter(q => q.esc === e && q.st !== 'dead' && q.hp > 0).length;   /* r3.802.0：頭目帶護衛（每隔一陣子從頭目身邊冒出幾隻，場上最多 cap 隻） */
            for (let i = 0; i < Math.min(es.n || 2, (es.cap || 6) - live); i++) { const k2 = kk(e), x = e.x + (Math.random() - 0.5) * k2 * 4, y = e.y + (Math.random() - 0.5) * 120, sp = (SC.snap && SC.snap(x, y, 'walk', 200)) || [x, y], q = G.spawnOni(sp[0], sp[1], 10 + i * 8, e.lv, pick([].concat(es.t)));
              if (q) { q.esc = e; q.hwq = 1; efx(q, es.fx || 'dark_wave', q.x, q.y, { g: 1 }, 40); } } } }
        if (v.next && !e.mv && e.st !== 'hurt') { const nx = v.next; v.next = null; begin(e, nx); enc.cd = S(v.rage ? 0.25 : 0.4); return; }   /* r3.802.0：連段：上一招收招直接接下一招 */
        if (e.mv || enc.cd > 0 || e.st === 'hurt') return; const T = tgt(), d = Math.hypot(T.x - e.x, (T.y - e.y) * 1.5), k = kk(e);
        let L = (d < k * (o.near || 2.6) ? o.close : o.far).slice(); if (v.rage && (v.ecd || 0) <= v.t) L = L.concat(RL, RL);
        let kx = pick(L); if (kx === v.last && Math.random() < 0.6) kx = pick(L); v.last = kx; if (RL.includes(kx)) v.ecd = v.t + S(8);
        begin(e, kx); enc.cd = Math.random() < 0.5 ? S(0.15) : S(v.rage ? rnd(0.5, 0.8) : rnd(0.8, 1.2)); },   /* r3.803.0：一半機率收招直接接下一招（連段） */
      onDamage: o.onDamage, init(enc) { const e = enc.units[0]; enc.name = (o.sub || '十大兇獸') + '　' + o.name; e.face = e.face || -1; enc.v = { t: 0, duel: !!o.duel }; if (o.next && B.load) B.load('sz_' + o.next.id); if (o.foes && G.ASSET) try { G.ASSET.enemies(o.foes); } catch (x) {} } });
    if (B.HINTS) for (const [n, c] of Object.entries(o.mv)) if (c.n) B.HINTS['sz_' + id + ':' + n] = (e, m) => { const end2 = m.E ? m.E[m.E.length - 1] : 0, nx = m.E ? m.E.find(t => t > m.t) : null; return nx != null ? { n: c.n, a: c.a, left: (c.k === 'aim' || c.k === 'gust' ? end2 : nx) - m.t, tot: end2, cast: e } : null; };
  };
  /* r3.766.0：黑虎寨主・屠剛（人形頭目，窮奇附身）：虎嘯＝貼身震開（防一直貼著打）；狂暴後加連斬三段 */
  mkBoss('tu_gang', G.DATA['347_sz_boss'].T);
  /* r3.771.0：沙王・赫連漠（人形頭目，旱魃麾下）：沙暴斬直線、插刀召沙鬼（最多 4 隻）、沉沙（沉進沙裡、從主角腳下冒出；sinkrise＝沉＋出兩段接起來） */
  mkBoss('helian_mo', G.DATA['347_sz_boss'].T_2);
  /* r3.771.0：壺公（煉妖壺的老人，考驗者）：杖打＋大壺撞、收（壺口吸人）、放（吐出小妖）、壺中天地（坐壺旋轉） */
  mkBoss('hugong', G.DATA['347_sz_boss'].T_3);
  /* 事件格（ev）＝交接 events.frame − 1 */
  mkBoss('dafeng', G.DATA['347_sz_boss'].T_4);
  mkBoss('fengxi', G.DATA['347_sz_boss'].T_5);
  mkBoss('xiushe', G.DATA['347_sz_boss'].T_6);
  mkBoss('taotie', G.DATA['347_sz_boss'].T_7);
  mkBoss('qiongqi', G.DATA['347_sz_boss'].T_8);
  /* 檮杌：被動硬化——每次實際受擊疊一層減傷（每層 −8%，最多 6 層）；3 秒沒被打就掉光；滿層時播一次硬化演出（不加層） */
  mkBoss('taowu', { pre: 'tw', name: '檮杌', size: 2.6, pal: 'earth', rageTip: '硬化衝撞——牠越被打越硬，停手一下讓硬化退掉', sub: '四凶', near: 2.4,
    close: ['attack1', 'attack2', 'skill3'], far: ['skill2', 'skill2', 'skill3'],
    tick(enc, e) { const v = enc.v; if (v.hs && v.t - (v.ht || 0) > S(3)) { v.hs = 0; G.UI.toast('檮杌的硬化退了'); } },
    onDamage(e, d) { const v = e.enc.v; if (!v) return false; const red = Math.min(0.48, (v.hs || 0) * 0.08); if (red) e.hp = Math.min(e.hpMax, e.hp + d * red); v.ht = v.t; if ((v.hs || 0) < 6) { v.hs = (v.hs || 0) + 1; if (v.hs === 6 && !e.mv) { begin(e, 'harden'); G.UI.toast('檮杌硬化到極限——先停手'); } } return false; },
    mv: G.DATA['347_sz_boss'].mv });
  mkBoss('hundun', G.DATA['347_sz_boss'].T_9);

  /* ============================ r3.769.0：神州補件頭目（資料驅動；事件格＝交接 events.frame − 1；特效全部用現有粒子／ELFX，不另畫線條） ============================ */
  mkBoss('kui_king', G.DATA['347_sz_boss'].T_10);
  mkBoss('chiyou_axe', G.DATA['347_sz_boss'].T_11);
  mkBoss('jiguan_chief', G.DATA['347_sz_boss'].T_12);
  /* r3.802.0：克洛諾斯強化：斜劈收割改成整排橫掃（很長很寬，只能往上下閃）、鎖鏈甩打接收割、新招「時間回溯」（撐 3 秒，沒打斷就回血）、日晷破裂兩圈地裂；帶泰坦眷屬護衛 */
  mkBoss('kronos', { pre: 'kr', name: '克洛諾斯', size: 2.8, pal: 'dark', sub: '泰坦之王', near: 2.8, bust: 'bust_kronos', hpK: 40, atkK: 2.4, rageTip: '日晷碎了——時間停住和回溯會更頻繁，回溯時一定要打斷他',
    escort: { t: ['sz_titan_fist', 'sz_titan_shield'], n: 2, every: 20, cap: 4, fx: 'dark_wave' },
    close: ['attack1', 'attack2', 'skill2', 'skill3'], far: ['attack2', 'skill1', 'skill3', 'skill4'], rageL: ['skill1', 'enrage', 'skill4'],
    mv: { attack1: { an: 'attack1', k: 'front', ev: [5], cx: 1.8, r: 2.0, m: 1.3, kb: 1.2, fx: ['slash', 'dark_wave'], pal: 'dark', gx: (e, m, k) => { if (B.slashFx) B.slashFx(m.cx, e.y - k * 0.7, k * 2.8, e.face, PAL.dark, 'SL2', 0.2); XF.crackLine(e.x, e.y, m.cx + e.face * k, e.y, k, PAL.dark, 3); } },
      attack2: { an: 'attack2', k: 'lane', ev: [4], L: 6.0, w: 0.8, m: 1.1, kb: 0.8, fx: ['gd_shadow_bind', 'impact'], pal: 'dark', n: '鎖鏈甩打', a: '往上下閃開', then: 'skill3', gx: (e, m, k) => { const g = GXo(); if (g) g.line(e.x, e.y - k * 0.5, m.x1, e.y - k * 0.4, { P: PAL.dark }); XF.crackLine(e.x, e.y, m.x1, e.y, k, PAL.dark, 4); } },
      skill1: { an: 'skill1', k: 'aim', ev: [4, 7, 10], r: 1.8, m: 0.8, fx: ['gd_rune', 'reverse_curse'], pal: 'dark', sh: 6, n: '時間停住', a: '離開腳下的圈', gx: (e, m, k, j) => { const p = m.P[j]; if (p) XF.ring(e, p[0], p[1], 1.8, PAL.dark); } },
      skill2: { an: 'skill2', k: 'grab', ev: [6, 8, 9], cx: 2.0, m: 1.3, fx: ['drain', 'impact'], pal: 'dark', n: '吞噬', a: '別站在他手邊' },
      skill3: { an: 'skill3', k: 'lane', ev: [6], L: 10, w: 1.7, m: 1.7, kb: 1.6, up: 0.8, fx: ['dark_wave', 'slash'], pal: 'dark', sh: 12, n: '收割', a: '整排都會砍到——往上或往下閃', gx: (e, m, k) => { if (B.slashFx) for (let i = 1; i <= 2; i++) setTimeout(() => B.slashFx(e.x + e.face * k * (i * 3 - 0.8), e.y - k * 0.6, k * 3.4, e.face, PAL.dark, i % 2 ? 'SL1' : 'SL2', 0.15), i * 70); XF.crackLine(e.x, e.y, m.x1, e.y, k * 1.3, PAL.dark, 6); } },
      skill4: { an: 'roar', k: 'rewind', ev: [3, 11], hold: 3.2, m: 0, fx: ['reverse_curse'], pal: 'dark', n: '時間回溯', a: '快打斷他——不然傷口會倒回去' },
      enrage: { an: 'enrage', k: 'rings', ev: [6, 9, 12], R: [1.8, 3.2, 4.6], m: 1.0, kb: 1.6, up: 0.8, fx: ['dark_wave', 'stomp_wave'], pal: 'dark', sh: 10, n: '日晷破裂', a: '地裂一圈一圈往外——等它過去', gx: (e, m, k, j) => { XF.ring(e, m.cx, m.cy, m.c.R[j], PAL.dark); if (!j) { const g = GXo(); if (g) g.darken(0.3, S(2.5)); } } } } });
  mkBoss('hyperion', { pre: 'hp', name: '許珀里翁', size: 2.8, pal: 'holy', sub: '泰坦・日之神', near: 2.6, bust: 'bust_hyperion', rageTip: '日輪狂暴——光矛和落日會連著來',
    close: ['attack1', 'attack2', 'skill3'], far: ['skill1', 'skill2', 'skill3', 'skill4'], rageL: ['skill2', 'enrage', 'skill4'],
    escort: { t: ['sz_titan_sling', 'sz_titan_fist'], n: 2, every: 22, cap: 4, fx: 'holy_glint' }, hpK: 34, atkK: 2.3,
    mv: { attack1: { an: 'attack1', k: 'lane', ev: [5], L: 4.6, w: 0.7, m: 1.3, kb: 1.0, fx: ['holy_strike', 'holy_trail'], pal: 'holy', then: 'attack2', gx: (e, m, k) => { if (B.thrustFx) B.thrustFx((e.x + m.x1) / 2, e.y - k * 0.6, k * 3, e.face, PAL.holy); XF.crackLine(e.x, e.y, m.x1, e.y, k, PAL.holy, 3); } },
      attack2: { an: 'attack2', k: 'front', ev: [4], cx: 1.5, r: 1.9, m: 1.1, kb: 1.0, fx: ['slash', 'holy_glint'], pal: 'holy', gx: (e, m, k) => { if (B.slashFx) B.slashFx(m.cx, e.y - k * 0.7, k * 2.4, e.face, PAL.holy, 'SL1'); } },
      skill1: { an: 'skill1', k: 'aim', ev: [3, 7, 11], r: 1.1, m: 0.9, fx: ['holy_strike', 'holy_burst'], pal: 'holy', n: '光矛三連投', a: '一直移動，別停下', gx: (e, m, k, j) => { const p = m.P[j]; if (p) XF.bolt(p[0], p[1], 0.9, PAL.holy); } },
      skill2: { an: 'skill2', k: 'aim', ev: [8], r: 2.4, m: 1.7, up: 1.2, fx: ['fire_burst', 'heat_wave'], pal: 'fire', sh: 12, n: '日輪落下', a: '離開腳下的大圈', gx: (e, m, k) => { const p = m.P[0]; if (!p) return; XF.ring(e, p[0], p[1], 2.4, PAL.fire); XF.burn(e, [p, [p[0] - k * 1.2, p[1]], [p[0] + k * 1.2, p[1]]], 1.0, S(3), PAL.fire); const g = GXo(); if (g) g.flash(0.2, '255,220,150'); } },
      skill3: { an: 'skill3', k: 'dash', ev: [3, 4, 8], L: 8, w: 0.9, m: 1.4, kb: 1.6, fx: ['stomp', 'holy_trail'], pal: 'holy', sh: 8, n: '衝鋒', a: '往側邊閃開，地上會燒', gx: (e, m, k, j) => { if (j === m.E.length - 1) { const pts = []; for (let i = 0; i <= 4; i++) pts.push([m.sx + (m.ex - m.sx) * i / 4, m.sy + (m.ey - m.sy) * i / 4]); XF.burn(e, pts, 0.8, S(3), PAL.holy, 'holy_strike'); } } },
      skill4: { an: 'roar', k: 'sunset', ev: [4], hold: 5.5, m: 0, fx: ['holy_burst'], pal: 'holy', n: '日落', a: '天黑了——躲進光圈裡' },
      enrage: { an: 'enrage', k: 'self', ev: [5], r: 3.6, m: 1.2, kb: 1.8, up: 1.0, fx: ['holy_burst', 'fire_wave'], pal: 'holy', sh: 10, n: '日輪爆發', a: '離開紅圈', gx: (e, m, k) => { XF.ring(e, e.x, e.y, 3.6, PAL.holy); for (let i = 0; i < 4; i++) setTimeout(() => efx(e, 'holy_strike', e.x + Math.cos(i * 1.57) * k * 2.6, e.y + Math.sin(i * 1.57) * k * 1.2, { g: 1 }, 50), i * 90); } } } });
  mkBoss('iapetus', { pre: 'ia', name: '伊阿珀托斯', size: 2.8, pal: 'earth', sub: '泰坦・槍之神', near: 2.6, bust: 'bust_iapetus', rageTip: '大地翻起——岩刺會整排冒出來，往側邊閃',
    close: ['attack1', 'attack2', 'skill3'], far: ['skill1', 'skill2', 'skill1'], rageL: ['skill3', 'enrage'],
    escort: { t: ['sz_titan_shield', 'sz_titan_fist'], n: 2, every: 22, cap: 4, fx: 'drop_dust' }, hpK: 34, atkK: 2.3,
    mv: { attack1: { an: 'attack1', k: 'lane', ev: [5], L: 4.6, w: 0.7, m: 1.3, kb: 1.0, fx: ['fk_thrust', 'impact'], pal: 'steel', then: 'attack2', gx: (e, m, k) => { if (B.thrustFx) B.thrustFx((e.x + m.x1) / 2, e.y - k * 0.6, k * 3, e.face, PAL.steel); XF.crackLine(e.x, e.y, m.x1, e.y, k, P.earth, 3); } },
      attack2: { an: 'attack2', k: 'front', ev: [4], cx: 1.5, r: 2.0, m: 1.1, kb: 1.2, fx: ['fk_sweep', 'slash'], pal: 'steel', gx: (e, m, k) => { if (B.slashFx) B.slashFx(m.cx, e.y - k * 0.6, k * 2.6, e.face, PAL.steel, 'SL2'); } },
      skill1: { an: 'skill1', k: 'lane', ev: [5, 9], L: 8, w: 0.9, m: 1.3, up: 1.0, fx: ['stone_crack', 'eruption'], pal: 'earth', sh: 9, n: '插地裂岩', a: '往上下閃開，岩刺會冒兩次', gx: (e, m, k, j) => { XF.crackLine(e.x, e.y, m.x1, e.y, k * 1.2, P.earth, 6); for (let i = 1; i <= 4; i++) efx(e, j ? 'eruption' : 'stone_crack', e.x + e.face * k * i * 1.8, e.y, { g: 1 }, 50); } },
      skill2: { an: 'skill2', k: 'aim', ev: [4, 6, 8], r: 1.3, m: 1.2, kb: 1.0, fx: ['fk_thrust', 'stone_crack'], pal: 'steel', sh: 7, n: '投槍', a: '三支槍連著落下——一直移動', gx: (e, m, k, j) => { const p = m.P[j]; if (p) { XF.pillar(e, p[0], p[1], k, P.earth, 'stone_crack'); if (B.thrustFx) B.thrustFx(p[0], p[1] - k * 0.8, k * 2, 1, PAL.steel); } } },
      skill3: { an: 'skill3', k: 'rings', ev: [5, 8, 11], R: [1.6, 3.0, 4.4], m: 1.2, up: 1.2, fx: ['eruption', 'stomp_wave'], pal: 'earth', sh: 10, n: '大地翻起', a: '一圈一圈往外翻——等圈過去再貼上去', gx: (e, m, k, j) => { XF.ring(e, m.cx, m.cy, m.c.R[j], P.earth); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + j; XF.pillarL(e, m.cx + Math.cos(a) * k * m.c.R[j], m.cy + Math.sin(a) * k * m.c.R[j] * 0.5, k, P.earth, 'eruption', i * 2); } } },
      enrage: { an: 'enrage', k: 'self', ev: [5], r: 3.2, m: 1.0, kb: 2.0, up: 1.0, fx: ['roar', 'stone_crack'], pal: 'earth', sh: 10, n: '泰坦怒吼', a: '離開紅圈', gx: (e, m, k) => { XF.ring(e, e.x, e.y, 3.2, P.earth); if (B.roarFx) B.roarFx(e, P.earth, e.face); } } } });
  /* 牛魔王（人形）：交接沒有 enrage 段 → 狂暴後追加連擊與火場；變身成大白牛（transform）留到火焰山劇情接 */
  mkBoss('niumo', G.DATA['347_sz_boss'].T_13);
  mkBoss('niumo_bull', G.DATA['347_sz_boss'].T_14);
  /* 撒旦：白羽（第一階段）／黑羽（第二、三階段＝審判）兩套圖；階段切換留到深淵劇情接，這裡先各自登記 */
  mkBoss('satan', G.DATA['347_sz_boss'].T_15);
  mkBoss('satan_fallen', G.DATA['347_sz_boss'].T_16);
  /* 器冢十大神器化身：半血覺醒（phase_shift），之後追加覺醒絕招 skill4；神器顯現圖已畫進出招格 */
  const AV = (id, name, sub, size, pal, rageTip, mv, o2) => mkBoss('av_' + id, Object.assign({ pre: 'av', name, sub, size, pal, near: 2.4, bust: 'bust_av_' + id, hpK: 24, rageAn: 'phase_shift', rageAt: 7, rageWord: '　覺醒', rageTip,
    close: ['attack1', 'attack2', 'skill3'], far: ['skill1', 'skill2', 'skill1'], rageL: ['skill4'],
    onRage: e => { efx(e, 'holy_burst', e.x, e.y, { g: 1 }, 60); }, mv: Object.assign({
      attack1: { an: 'attack1', k: 'front', ev: [5], cx: 1.4, r: 1.5, m: 1.2, kb: 0.8, fx: ['impact', 'slash'], pal },
      attack2: { an: 'attack2', k: 'front', ev: [5], cx: 1.3, r: 1.8, m: 1.1, kb: 1.0, fx: ['slash', 'impact'], pal } }, mv) }, o2 || {}));
  AV('kongtong', '印龍君', '崆峒印', 2.5, 'jade', '五印齊落——腳下的圈會接連蓋下來', G.DATA['347_sz_boss'].T_17);
  AV('shennong', '百草仙姑', '神農鼎', 2.6, 'poison', '藥鼎沸騰——毒霧會留在地上，別站在綠煙裡', G.DATA['347_sz_boss'].T_18);
  AV('fuxi', '忘弦樂君', '伏羲琴', 2.6, 'wind', '心曲——琴聲一響就退出圈外', G.DATA['347_sz_boss'].T_19);
  AV('nuwa', '補天神女', '女媧石', 2.6, 'holy', '補天——五色石會整片落下', G.DATA['347_sz_boss'].T_20);
  AV('kunlun', '鏡中人', '崑崙鏡', 2.6, 'water', '時光倒轉——他會回到幾秒前的位置', G.DATA['347_sz_boss'].T_21);
  AV('lianyao', '化妖仙翁', '煉妖壺', 2.6, 'dark', '煉妖界——會一直把你往壺口吸', G.DATA['347_sz_boss'].T_22);
  AV('haotian', '七曜神將', '昊天塔', 2.6, 'holy', '星印——七曜的光會落在你身邊', G.DATA['347_sz_boss'].T_23);
  AV('donghuang', '東皇神女', '東皇鐘', 2.6, 'steel', '吞天——鐘聲一圈一圈往外擴，貼近她才安全', G.DATA['347_sz_boss'].T_24);
  AV('pangu', '開天戰神', '盤古斧', 2.8, 'earth', '裂地——整條地面會從他腳下劈開', G.DATA['347_sz_boss'].T_25);
  AV('xuanyuan', '軒轅劍君', '軒轅劍', 2.0, 'holy', '日月分身——月劍分身會從另一邊同時出手', G.DATA['347_sz_boss'].T_26, { near: 2.0 });

  /* r3.769.1：北歐三頭目・深淵版（地淵戰場／無盡深淵用）：原本的走路、普攻沿用外傳圖（併進 b_sz_ab_* 圖集，比例已對齊），新增深淵招式 */
  /* r3.802.0：芬里爾強化：爪→咬連段、斷鎖橫掃後接撲咬、裂地整條地裂、新招「深淵吞噬」（橫衝全場再回咬）、長嚎讓畫面變暗並叫出爬行者；帶爬行者護衛 */
  mkBoss('ab_fenrir', { pre: 'af', name: '芬里爾', sub: '深淵', size: 2.4, pal: 'dark', near: 2.4, bust: 'bust_gd_fenrir_abyss', hpK: 34, atkK: 2.3, introAn: 'howl', rageAn: 'howl', foes: ['sz_abyss_crawler'],
    escort: { t: ['sz_abyss_crawler'], n: 2, every: 16, cap: 5 },
    rageTip: '深淵長嚎——會叫出爬行者，先清小的', close: ['attack1', 'attack2', 'skill2'], far: ['skill1', 'skill3', 'skill4'], rageL: ['enrage', 'skill3', 'skill4'],
    mv: { attack1: { an: 'bite', k: 'front', ev: [5], cx: 1.4, r: 1.4, m: 1.2, kb: 0.8, fx: ['impact', 'tiger_claw'], pal: 'dark', gx: (e, m, k) => { if (B.inkFx) B.inkFx('SL7', m.cx, e.y - k * 0.5, k * 1.4, PAL.dark, { life: 260 }); XF.crackLine(e.x, e.y, m.cx + e.face * k, e.y, k, PAL.dark, 2); } },
      attack2: { an: 'claw', k: 'front', ev: [4], cx: 1.3, r: 1.6, m: 1.1, fx: ['tiger_claw', 'slash'], pal: 'dark', then: 'attack1', gx: (e, m, k) => { if (B.slashFx) { B.slashFx(m.cx, e.y - k * 0.6, k * 1.8, e.face, PAL.dark, 'SL1'); B.slashFx(m.cx, e.y - k * 0.4, k * 1.6, e.face, PAL.dark, 'SL2', 0.3); } } },
      skill1: { an: 'ground_rend', k: 'lane', ev: [6], L: 7, w: 1.0, m: 1.4, up: 0.9, fx: ['stone_crack', 'dark_wave'], pal: 'dark', sh: 9, n: '裂地', a: '往上下閃開', gx: (e, m, k) => { XF.crackLine(e.x, e.y, m.x1, e.y, k * 1.2, PAL.dark, 6); const g = GXo(); if (g) g.flash(0.15, '200,170,255'); } },
      skill2: { an: 'chain_lash', k: 'self', ev: [5], r: 2.8, m: 1.2, kb: 1.6, fx: ['gd_shadow_bind', 'dark_wave'], pal: 'dark', sh: 8, n: '斷鎖橫掃', a: '離開紅圈', then: 'skill3', gx: (e, m, k) => { XF.ring(e, e.x, e.y, 2.8, PAL.dark); if (B.slashFx) for (const f of [1, -1]) B.slashFx(e.x + f * k * 1.4, e.y - k * 0.5, k * 2.4, f, PAL.dark, 'SL6'); } },
      skill3: { an: 'pounce_twice', k: 'aim', ev: [4, 11], r: 1.3, m: 1.1, kb: 0.8, fx: ['tiger_claw', 'dark_wave'], pal: 'dark', sh: 6, n: '連撲', a: '一直移動，別停下', gx: (e, m, k, j) => { const p = m.P[j]; if (p) { XF.ring(e, p[0], p[1], 1.6, PAL.dark); if (B.inkFx) B.inkFx('SL9', p[0], p[1] - k * 0.4, k * 1.2, PAL.dark, { life: 240 }); } } },
      skill4: { an: 'devour_charge', k: 'dash', ev: [2, 4, 7], L: 9, w: 1.1, m: 1.6, kb: 1.8, up: 1.0, fx: ['dark_wave', 'impact'], pal: 'dark', sh: 9, n: '深淵吞噬', a: '往側邊閃開，牠會回頭咬', then: 'attack1', gx: (e, m, k, j) => { if (j === m.E.length - 1) { XF.ring(e, e.x, e.y, 2.2, PAL.dark); const g = GXo(); if (g) g.flash(0.2, '180,140,255'); } } },
      enrage: { an: 'abyss_howl', k: 'self', ev: [6], r: 3.4, m: 0.9, kb: 1.8, fx: ['roar', 'dark_wave'], pal: 'dark', sh: 10, sum: { t: 'sz_abyss_crawler', n: 3 }, n: '深淵長嚎', a: '離開紅圈，先清爬行者', gx: (e, m, k) => { const g = GXo(); if (g) g.darken(0.4, S(3)); XF.ring(e, e.x, e.y, 3.4, PAL.dark); } } } });
  /* r3.802.0：蘇爾特強化：火劍橫掃後地上留火牆、熔岩踏地整圈地裂、劍雨變五連（落點火柱＋焦痕）、新招「插劍熔岩」（六個方向裂開）、焚世之火＝主角那半場燒起來（要跑到另一半）；帶火巨人兵護衛 */
  mkBoss('ab_surtr', { pre: 'as', name: '蘇爾特', sub: '深淵', size: 2.6, pal: 'fire', near: 2.4, bust: 'bust_gd_surtr_abyss', hpK: 36, atkK: 2.3, introAn: 'summon', rageAn: 'sword_reforge', rageAt: 10, rageWord: '　斷劍重燃',
    escort: { t: ['gd_fire_giant'], n: 1, every: 22, cap: 3, fx: 'fire_burst' },
    rageTip: '劍重新燒起來了——火柱和劍雨會連著來', close: ['attack1', 'attack2', 'skill3'], far: ['skill1', 'skill2', 'skill3'], rageL: ['enrage', 'skill1', 'skill3'],
    mv: { attack1: { an: 'sword_sweep', k: 'front', ev: [6], cx: 1.5, r: 2.2, m: 1.3, kb: 1.2, fx: ['slash', 'fire_wave'], pal: 'fire', then: ['attack2', 'skill2'],
        gx: (e, m, k) => { if (B.slashFx) B.slashFx(m.cx, e.y - k * 0.7, k * 3.0, e.face, PAL.fire, 'SL2', 0.2); const pts = [0, 1, 2].map(i => [m.cx + e.face * k * (i * 0.9 - 0.6), e.y + (i - 1) * 24]); XF.burn(e, pts, 0.9, S(3.5), PAL.fire, 'fire_burst'); } },
      attack2: { an: 'lava_stomp', k: 'self', ev: [5], r: 3.0, m: 1.2, up: 1.0, fx: ['stomp', 'eruption'], pal: 'fire', sh: 10, n: '熔岩踏地', a: '離開紅圈', gx: (e, m, k) => { XF.ring(e, e.x, e.y, 3.0, PAL.fire); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; XF.pillarL(e, e.x + Math.cos(a) * k * 2.4, e.y + Math.sin(a) * k * 1.2, k, PAL.fire, 'eruption', i * 3); } } },
      skill1: { an: 'blade_rain', k: 'aim', ev: [4, 6, 8, 10, 12], r: 1.1, m: 0.9, fx: ['fire_burst', 'heat_wave'], pal: 'fire', n: '劍雨', a: '一直移動，別停下', gx: (e, m, k, j) => { const p = m.P[j]; if (p) { XF.pillarL(e, p[0], p[1], k, PAL.fire, 'fire_burst'); if (B.impactFx) B.impactFx(p[0], p[1], 0.9, PAL.fire); const t = T5o(); if (t && t.scorch) t.scorch(p[0], p[1], k, 1.0, PAL.fire, 1600); } } },
      skill2: { an: 'magma_rise', k: 'aim', ev: [5], r: 1.9, m: 1.4, up: 1.2, fx: ['eruption', 'fire_burst'], pal: 'fire', sh: 10, n: '熔岩柱', a: '離開腳下的圈', gx: (e, m, k) => { const p = m.P[0]; if (p) { XF.pillar(e, p[0], p[1], k, PAL.fire, 'eruption'); XF.burn(e, [p], 1.4, S(3), PAL.fire, 'eruption'); } } },
      skill3: { an: 'sword_plant', k: 'radial', ev: [7], L: 6, w: 0.8, m: 1.5, up: 1.0, fx: ['fire_burst'], pal: 'fire', sh: 10, n: '插劍熔岩', a: '站到裂縫之間', gx: (e, m, k) => { m.R6.forEach((p, i) => { setTimeout(() => { efx(CST((e.x + p[0]) / 2, (e.y + p[1]) / 2), 'stone_crack', (e.x + p[0]) / 2, (e.y + p[1]) / 2, { g: 1 }, 45); efx(e, 'fire_wave', (e.x + p[0]) / 2, (e.y + p[1]) / 2, { g: 1 }, 40); }, i * 60); XF.pillarL(e, p[0], p[1], k, PAL.fire, 'eruption', 8 + i * 4); }); } },
      enrage: { an: 'world_fire', k: 'half', ev: [8], m: 1.6, kb: 1.4, up: 0.8, fx: ['fire_wave', 'heat_wave'], pal: 'fire', sh: 12, n: '焚世之火', a: '跑到另一半邊', gx: (e, m, k) => { const g = GXo(); if (g) { g.flash(0.2, '255,170,90'); g.darken(0.25, S(4)); } } } } });
  /* r3.802.0：洛基強化：飛刀改三道扇形、突刺後接雙斬、新招「分身」（瞬移＋兩個殘影各丟一刀）；狂暴後五件神器輪流發動——
   *   鼎＝落點燒起來、印＝封住（被打中定住 1 秒）、鏡＝三道光（鏡面期間打他會被反彈一成傷害）、石＝五顆落石、琴＝三圈音波；帶分身槍客的影子（深淵爬行者）護衛 */
  const LOKI_MIR = e => { e.mir = G.t + S(4); efx(e, 'holy_glint', e.x, e.y - kk(e) * 0.6, { g: 1 }, 60); };
  mkBoss('ab_loki', { pre: 'al', name: '洛基', sub: '終局', size: 1.15, pal: 'dark', near: 1.6, bust: 'bust_gd_loki_abyss', hpK: 40, atkK: 2.3, introAn: 'merge', rageAn: 'fate_burn', rageAt: 10, rageWord: '　撕開命運之線',
    escort: { t: ['sz_abyss_crawler'], n: 2, every: 20, cap: 4 },
    rageTip: '五件神器開始轉了——每一件都不一樣，看清楚再躲', close: ['attack1', 'skill3', 'skill4'], far: ['attack2', 'skill1', 'skill2', 'skill4'], rageL: ['a_ding', 'a_yin', 'a_jing', 'a_shi', 'a_qin', 'enrage'],
    onDamage: (e, d) => { if (e.mir && G.t < e.mir && G.hurtHero) { G.hurtHero(Math.max(1, d * 0.1), e.x); efx(e, 'holy_glint', G.H.x, G.H.y - kk(e) * 0.6, { g: 1 }, 30); } return false; },
    mv: { attack1: { an: 'slash', k: 'front', ev: [3, 6], cx: 0.9, r: 1.2, m: 0.8, kb: 0.5, fx: ['slash', 'cross_cut'], pal: 'dark', gx: (e, m, k, j) => { if (B.slashFx) B.slashFx(m.cx, e.y - k * 0.6, k * 1.6, e.face, PAL.dark, j ? 'SL2' : 'SL1'); } },
      attack2: { an: 'knife_throw', k: 'fan', ev: [5], L: 6, w: 0.5, sp: 0.28, m: 1.0, fx: ['cross_cut', 'fire_burst'], pal: 'fire', n: '飛刀', a: '站到刀和刀之間', gx: (e, m, k) => { for (const p of m.L3) if (B.thrustFx) B.thrustFx((e.x + p[0]) / 2, (e.y + p[1]) / 2 - k * 0.5, k * 2.2, p[0] > e.x ? 1 : -1, PAL.fire); } },
      skill1: { an: 'abyss_daggers', k: 'aim', ev: [4, 6, 8, 10], r: 0.9, m: 0.8, fx: ['dark_wave', 'cross_cut'], pal: 'dark', n: '深淵飛刀', a: '一直移動，別停下', gx: (e, m, k, j) => { const p = m.P[j]; if (p && B.inkFx) B.inkFx('SL9', p[0], p[1] - k * 0.4, k * 1.1, PAL.dark, { life: 220 }); } },
      skill2: { an: 'dash', k: 'dash', ev: [1, 5], L: 6, w: 0.7, m: 1.1, kb: 1.0, fx: ['lightning_dash', 'slash'], pal: 'dark', n: '突刺', a: '往側邊閃開', then: 'attack1' },
      skill3: { an: 'flame_aura', k: 'self', ev: [5], r: 2.3, m: 1.0, kb: 1.6, up: 0.6, fx: ['fire_burst', 'dark_wave'], pal: 'fire', n: '火焰護身', a: '離開紅圈', gx: (e, m, k) => XF.ring(e, e.x, e.y, 2.3, PAL.fire) },
      skill4: { an: 'split', k: 'split', ev: [7, 11], m: 1.1, kb: 0.8, fx: ['dark_wave'], pal: 'dark', n: '分身', a: '殘影會丟刀——看紅線閃開', then: ['skill2', 'attack2'] },
      a_ding: { an: 'flame_aura', k: 'aim', ev: [6], r: 1.8, m: 1.2, up: 0.8, fx: ['fire_burst'], pal: 'fire', sh: 8, n: '神農鼎', a: '離開腳下的圈，地上會一直燒', gx: (e, m, k) => { const p = m.P[0]; if (p) { XF.pillar(e, p[0], p[1], k, PAL.fire, 'eruption'); XF.burn(e, [p, [p[0] - k, p[1]], [p[0] + k, p[1]]], 1.0, S(4), PAL.fire); } } },
      a_yin: { an: 'fate_burn', k: 'aim', ev: [6, 10], r: 1.5, m: 0.8, fx: ['gd_rune'], pal: 'jade', n: '崆峒印', a: '被印住會定住——離開圈', gx: (e, m, k, j) => { const p = m.P[j]; if (!p) return; efx(e, 'gd_rune', p[0], p[1], { g: 1 }, 60); if (Math.hypot(G.H.x - p[0], (G.H.y - p[1]) * 1.5) < k * 1.5) G.H._stn = Math.max(G.H._stn || 0, 60); } },
      a_jing: { an: 'knife_throw', k: 'fan', ev: [5], L: 7, w: 0.6, sp: 0.4, m: 1.1, fx: ['holy_strike'], pal: 'holy', n: '崑崙鏡', a: '別打他——鏡面會反彈', gx: (e, m, k) => { LOKI_MIR(e); const g = GXo(); if (g) for (const p of m.L3) g.line(e.x, e.y - k * 0.5, p[0], p[1] - k * 0.5, { P: PAL.holy }); } },
      a_shi: { an: 'abyss_daggers', k: 'aim', ev: [4, 6, 8, 10, 12], r: 1.2, m: 0.9, up: 0.6, fx: ['bone_crush'], pal: 'earth', n: '女媧石', a: '石頭會一顆一顆落下，一直跑', gx: (e, m, k, j) => { const p = m.P[j]; if (p) { XF.pillarL(e, p[0], p[1], k, P.earth, 'bone_crush'); efx(e, 'drop_dust', p[0], p[1], { g: 1 }, 40); } } },
      a_qin: { an: 'merge', k: 'rings', ev: [5, 8, 11], R: [1.6, 3.0, 4.4], m: 0.9, kb: 1.2, fx: ['howl'], pal: 'jade', sh: 6, n: '伏羲琴', a: '音波一圈一圈往外——等圈過去再進去', gx: (e, m, k, j) => { XF.ring(e, m.cx, m.cy, m.c.R[j], PAL.jade); efx(e, 'howl', m.cx, m.cy, { g: 1 }, 40); } },
      enrage: { an: 'fate_burn', k: 'self', ev: [9], r: 3.6, m: 1.4, kb: 1.8, up: 1.0, fx: ['dark_wave', 'blast'], pal: 'dark', sh: 12, n: '命運之線', a: '離開紅圈', gx: (e, m, k) => { XF.ring(e, e.x, e.y, 3.6, PAL.dark); const g = GXo(); if (g) { g.flash(0.2, '200,160,255'); g.darken(0.3, S(2)); } } } } });

  /* r3.770.0：洛千機切磋（第五段，不信他才有）：用他的人物圖；掉到三成血就收手 */
  mkBoss('luo_duel', G.DATA['347_sz_boss'].T_27);

  /* 提示列：招式｜該做什麼｜倒數 */
  if (B.HINTS) {
    B.HINTS['sz_zaochi:charge'] = (e, m) => m.t < m.A ? { n: '齒鑿衝鋒', a: '往側邊閃開', left: m.A - m.t, tot: m.A, cast: e } : null;
    B.HINTS['sz_zaochi:slam'] = (e, m) => m.t < m.T ? { n: '盾砸地', a: '離開紅圈', left: m.T - m.t, tot: m.T, cast: e } : null;
    const H2 = (n, a, key) => (e, m) => m.t < m[key] ? { n, a, left: m[key] - m.t, tot: m[key], cast: e } : null;
    B.HINTS['sz_jiuying:fire'] = H2('火首吐息', '往側邊閃開', 'T'); B.HINTS['sz_jiuying:water'] = H2('水首吐息', '往側邊閃開', 'T');
    B.HINTS['sz_jiuying:roar9'] = H2('九首齊吼', '離開紅圈', 'T'); B.HINTS['sz_jiuying:both'] = H2('水火同吐', '往側邊閃開', 'T');
    B.HINTS['sz_xiangliu:nine'] = (e, m) => m.t < m.H[8] ? { n: '九首輪咬', a: '一直移動，別停下', left: m.H[8] - m.t, tot: m.H[8], cast: e } : null;
    B.HINTS['sz_xiangliu:swamp'] = H2('毒沼', '離開綠圈，別站在毒池裡', 'T'); B.HINTS['sz_xiangliu:fan'] = H2('九首齊吐', '站到兩條之間或繞到側邊', 'T');
    B.HINTS['sz_xiangliu:rain'] = (e, m) => m.t < m.T + 20 ? { n: '毒雨', a: '閃開地上的綠圈', left: m.T + 20 - m.t, tot: m.T + 20, cast: e } : null;
    B.HINTS['sz_zaochi:guard'] = (e, m) => m.t < m.C ? { n: '舉盾架勢', a: m.blk ? '要反擊了，快離開' : '別打盾，等牠放下', left: m.C - m.t, tot: m.C, cast: e } : null;
  }
}));

/* ■ 359_sz_ally
 * 內容    : ・終章的劇情友軍（地圖友軍 MALLY：李長歌、洛千機、禽小鈴、蒙驍……）攻擊 ×1.6。
 *           ・每人一招專屬大招：附近 5 個身高內有敵人時，每 7～9 秒放一次（播技能動作＋現有特效，不另外畫線）。
 *             李長歌「青蓮劍氣」：往前三道劍氣，直線上的敵人各中一次。
 *             洛千機「赤龍穿雲」：持槍直衝穿過敵群，路上的敵人被撞飛。
 *             禽小鈴「木鳶連弩」：放出木鳶，對最多 4 隻敵人各炸一下。
 *             蒙驍「破陣槍」：橫掃一圈，周圍敵人擊退。
 *           ・招式名用頂部橫幅顯示（同一人 25 秒內不重複出橫幅，避免洗版）。
 * 依賴    : 281_mapally（G.MALLY.spawn／list）、205_yskill（ELFX 特效）、03_actors（damageOni）。
 */
G.MOD(3250, '359_sz_ally', (function () {
  'use strict';
  const H = G.H, SC = G.SC, K = G.FN.hhAt;
  const alive = e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train && (e.delay || 0) <= 0 && e.alpha !== 0;
  const efx = (n, x, y, o, life) => { try { G.YSK.ELFX.go(H, n, x, y, o || {}, life || 50); } catch (x) {} };
  const hit = (s, e, m, big) => { try { G.damageOni(e, s.ak * m * (e.bb || e.boss ? 0.15 : 1), big !== false, false, { party: { face: s.face, mally: 1, x: s.x, y: s.y, u: s.u }, atk: s.atkFn ? s.atkFn() : s.atk, crit: 15, critD: 180 }); } catch (x) {} };
  const pose = (s, a) => { const un = G.ANIM.get(s.u); if (un && un.act && un.act[a] && s.cl) { const a0 = s._atk0 || (s._atk0 = s.cl.attack); s.cl = Object.assign({}, s.cl, { attack: a }); s.st = 'atk'; s.t = 0; s.hit = 1; G.STORY.later(90, () => { if (s.cl && s.cl.attack === a) s.cl = Object.assign({}, s.cl, { attack: a0 }); }); } };   /* r3.801.0：放完招換回普攻動作（原本一放招就一直用招式動作普攻） */
  const near = (s, r) => G.E.filter(e => alive(e) && Math.hypot(e.x - s.x, (e.y - s.y) * 1.4) < r);
  const shake = v => { SC.shake = Math.max(SC.shake || 0, v); };
  const SIG = {
    '李長歌': { cd: 420, n: '青蓮劍氣', line: '「酒醒了一半。剩下一半——用劍還你們。」', run(s, L) { const k = K(s.y), f = s.face = (L[0].x > s.x ? 1 : -1); pose(s, 'skill1');
        for (let i = 0; i < 3; i++) G.STORY.later(6 + i * 7, () => { const x = s.x + f * k * (1 + i * 1.3); efx('holy_trail', x, s.y - k * 0.45, { fx: f }, 40); efx('cross_cut', x, s.y - k * 0.5, {}, 34);
          for (const e of G.E) if (alive(e) && (e.x - s.x) * f > 0 && Math.abs(e.x - s.x) < k * (2.2 + i * 1.3) && Math.abs(e.y - s.y) < k * 0.6 && !(e._lc === G.t)) { e._lc = G.t; hit(s, e, 2.2); } if (i === 2) shake(8); }); } },
    '洛千機': { cd: 480, n: '赤龍穿雲', line: '「跟上啊——別讓我一個人出風頭！」', run(s, L) { const k = K(s.y), t = L[0], f = s.face = (t.x > s.x ? 1 : -1), x0 = s.x, x1 = Math.max(60, Math.min((SC.def.w || 2000) - 60, t.x + f * k * 1.6)), y1 = t.y; pose(s, 'skill1');
        efx('fire_burst', x0, s.y, { g: 1 }, 36); for (let i = 0; i <= 10; i++) G.STORY.later(4 + i, () => { const u = i / 10, x = x0 + (x1 - x0) * u, y = s.y + (y1 - s.y) * 0.15; s.x = x; s.y = y; if (i % 3 === 0) efx('fire_wave', x, y, { g: 1, fx: f }, 34);
          for (const e of G.E) if (alive(e) && !e._luo && Math.hypot(e.x - x, (e.y - y) * 1.4) < k * 0.9) { e._luo = 1; hit(s, e, 4.5); if (!(e.boss || e.bb)) e.kb = f * k * 0.35; efx('blood_burst', e.x, e.y - k * 0.4, {}, 34); G.STORY.later(30, () => { e._luo = 0; }); } });
        G.STORY.later(16, () => { efx('lightning_strike', x1, y1, { g: 1 }, 40); shake(10); }); } },
    '禽小鈴': { cd: 480, n: '木鳶連弩', line: '「木鳶，出發！……啊，方向反了——沒事，轉回來了！」', run(s, L) { const k = K(s.y); pose(s, 'skill1'); efx('wing_gust', s.x, s.y - k * 0.5, {}, 40);
        L.slice(0, 4).forEach((e, i) => G.STORY.later(10 + i * 6, () => { if (!alive(e)) return; efx('blast', e.x, e.y - k * 0.2, { g: 1 }, 40); hit(s, e, 3); shake(5); })); } },
    /* r3.801.0：守結界的盟友 */
    '須佐之男': { cd: 460, n: '天叢雲・颶風', line: '「正面，交給我！」', run(s, L) { const k = K(s.y), f = s.face = (L[0].x > s.x ? 1 : -1); pose(s, 'susanoo_p2_overhead'); try { G.AFX.play('b_susanoo', 'fx_tornado_birth', { x: s.x + f * k * 1.4, y: s.y, size: k * 2.2, by: 'w', tpf: 3 }); } catch (x) {}
        for (let i = 0; i < 3; i++) G.STORY.later(10 + i * 8, () => { const x = s.x + f * k * (1.4 + i * 1.1); try { G.AFX.play('b_susanoo', 'fx_tornado_loop', { x, y: s.y, size: k * 2.2, by: 'w', tpf: 3 }); } catch (q) {}
          for (const e of G.E) if (alive(e) && Math.abs(e.x - x) < k * 1.1 && Math.abs(e.y - s.y) < k * 0.7 && e._su !== G.t) { e._su = G.t; hit(s, e, 2.6); if (!(e.boss || e.bb)) e.kb = f * k * 0.3; } shake(6); }); } },
    '雅典娜': { cd: 480, n: '光之槍雨', line: '「正面，我和須佐一起。」', run(s, L) { const k = K(s.y); pose(s, 'at_spear_rain');
        L.slice(0, 6).forEach((e, i) => G.STORY.later(12 + i * 5, () => { if (!alive(e)) return; try { G.AFX.play('b_ol_athena', 'fx_light_spear', { x: e.x, y: e.y, size: k * 1.8, by: 'h', anc: 'b', tpf: 3 }); } catch (q) {} hit(s, e, 2.4); efx('holy_glint', e.x, e.y - k * 0.5, {}, 30); })); G.STORY.later(30, () => shake(6)); } },
    '阿斯蒙德': { cd: 420, n: '英靈之劍', line: '「英靈殿的人，跟上！」', run(s, L) { const k = K(s.y), f = s.face = (L[0].x > s.x ? 1 : -1); pose(s, 'attack2');
        for (let i = 0; i < 2; i++) G.STORY.later(8 + i * 9, () => { const B = G.BOSS, P = ['#d84a3a', '#ffe0d0', '#2a0c08'], x = s.x + f * k * 1.1; if (B && B.slashFx) B.slashFx(x, s.y - k * 0.55, k * 1.6, f, P, i ? 'SL2' : 'SL1');
          for (const e of G.E) if (alive(e) && (e.x - s.x) * f > -10 && Math.abs(e.x - s.x) < k * 2 && Math.abs(e.y - s.y) < k * 0.6) hit(s, e, 2); shake(5); }); } },
    '屠剛': { cd: 480, n: '開山刀', line: '「還債的！往前！」', run(s) { const k = K(s.y); pose(s, 'skill1'); efx('whirlwind', s.x, s.y, { g: 1 }, 44);
        G.STORY.later(10, () => { efx('stomp_wave', s.x, s.y, { g: 1 }, 40); shake(8); for (const e of near(s, k * 2.2)) { hit(s, e, 2.8); if (!(e.boss || e.bb)) e.kb = (e.x > s.x ? 1 : -1) * k * 0.35; } }); } },
    '蒙驍': { cd: 480, n: '破陣槍', line: '「拒馬關的槍，只往前！」', run(s) { const k = K(s.y); pose(s, 'skill1'); efx('whirlwind', s.x, s.y, { g: 1 }, 44); efx('stomp_wave', s.x, s.y, { g: 1 }, 40);
        G.STORY.later(8, () => { shake(8); for (const e of near(s, k * 2.4)) { hit(s, e, 3); if (!(e.boss || e.bb)) e.kb = (e.x > s.x ? 1 : -1) * k * 0.4; } }); } } };
  /* 吸血鬼獵人：亞瑟輪流「長鞭橫掃／聖水」，塞拉「光之十字」 */
  const V = (k, n, x, y, w, o) => { try { G.AFX.play(k, n, Object.assign({ x, y, size: w, by: 'w', tpf: 3 }, o || {})); } catch (x9) {} };
  SIG['亞瑟'] = { cd: 420, n: '長鞭橫掃', line: '「退開。」', run(s, L) { const k = K(s.y), g = SIG['亞瑟'], t = L[0]; s.face = t.x > s.x ? 1 : -1; s._hw = !s._hw;
      if (s._hw) { g.n = '長鞭橫掃'; g.line = '「退開。」'; pose(s, 'skill'); for (let i = 0; i < 3; i++) G.STORY.later(12 + i * 9, () => { const f = i % 2 ? -s.face : s.face; V('n_ep_hunter_m', 'fx_whip_spark', s.x + f * k * 1.3, s.y - k * 0.5, k * 1.5, { flip: f < 0 }); shake(5); for (const e of near(s, k * 2.4)) hit(s, e, 1.3); }); return; }
      g.n = '聖水'; g.line = '「站住別動。」'; pose(s, 'throw_water'); const x = t.x, y = t.y; G.STORY.later(26, () => { V('n_ep_hunter_m', 'fx_holy_water', x, y - k * 0.2, k * 1.6); for (let i = 0; i < 4; i++) G.STORY.later(6 + i * 26, () => { V('n_ep_hunter_m', 'fx_holy_water_burn', x, y, k * 2, { anc: 'b', tpf: 4 }); for (const e of G.E) if (alive(e) && Math.hypot(e.x - x, (e.y - y) * 1.5) < k * 1.4) hit(s, e, 0.9, false); }); }); } };
  SIG['塞拉'] = { cd: 480, n: '光之十字', line: '「退開！要亮囉！」', run(s, L) { const k = K(s.y), t = L[0], x = t.x, y = t.y; s.face = x > s.x ? 1 : -1; pose(s, 'skill'); G.STORY.later(16, () => { V('n_ep_hunter_f', 'fx_holy_cross', x, y - k * 0.5, k * 2.6, { tpf: 4 }); shake(7); for (const e of G.E) if (alive(e) && Math.hypot(e.x - x, (e.y - y) * 1.5) < k * 1.8) { hit(s, e, 2.8); V('n_ep_hunter_f', 'fx_holy_hit', e.x, e.y - k * 0.5, k); } }); } };
  const BT = {};
  (function hkS() { const M = G.MALLY; if (!M || !M.spawn || !G.STORY || !G.STORY.step) return G.WAIT(hkS, 100);
    const sp0 = M.spawn; M.spawn = function (o) { if (o && SIG[o.name] && /^SZ/.test(o.map || SC.id || '')) o = Object.assign({}, o, { atkK: (o.atkK || 1) * 1.6 }); const s = sp0.call(this, o); if (s && SIG[s.name]) s._sig = G.t + 120 + Math.random() * 120; return s; };
    const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); if (G.mode !== 'play' || (G.DLG && G.DLG.active())) return;
      for (const s of M.list) { const g = SIG[s.name]; if (!g || s.map !== SC.id || s.st === 'dead' || !s._sig || G.t < s._sig) continue; const L = near(s, K(s.y) * 5).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x)); if (!L.length) { s._sig = G.t + 30; continue; }
        s._sig = G.t + g.cd + Math.random() * 120; try { g.run(s, L); } catch (x) { console.warn('szally', s.name, x); }
        if (!BT[s.name] || G.t > BT[s.name]) { BT[s.name] = G.t + 1500; G.UI.banner(s.name + '　' + g.n, g.line); } } }; })();
}));

/* ■ 363_sz_defense
 * 內容    : ・結界：x=300 的一道直線（北邊谷緣到南邊亂石坡），用現有護盾特效沿線排開；敵人打到結界扣耐久，打到的地方有裂光。
 *           ・盟友（地圖友軍 MALLY）分三路＋結界前＋後方：
 *               北側谷緣：阿斯蒙德＋英靈戰士；正面大門前：須佐之男、雅典娜；南側亂石坡：李長歌（＋饒過的屠剛）＋天京兵；
 *               結界前：禽小鈴（遠程）、機關衛士、昭寧；三條路後方：命運三女神（定住敵人）。
 *           ・盟友有血量、頭上名字＋血條；敵人會主動去打離自己最近的盟友，沒有盟友在附近就去打結界（被主角打到、或主角就在旁邊時照舊打主角）。
 *           ・沒血＝退回結界裡（半透明待著），要過兩段（第 N 段倒下 → 第 N+2 段開打時回來）；士兵倒下就倒下，下一段補人。
 *           ・戰鬥中喊話（頭上冒字，不停遊戲）：上場、剩一半血、退場、回來。
 *           ・盟友大招：第 5 波須佐「八雲斬」（正面整排）、第 15 波雅典娜「神盾」（補結界、全員回血）、第 25 波三女神「命運之線」（全場定住）。
 *           ・第 6 波起：泰坦眷屬的巨石從天上砸下來（落點先有警示圈），砸到主角、盟友都會受傷。
 *           ・敵人出場：A 深淵大門（紫霧）、B 右側懸崖（落塵）、C 谷緣爬上來、D 地裂冒出（地面塵土）。
 * 介面    : G.SZDEF.begin(fight, 第幾段)、G.SZDEF.ZONES、G.SZDEF.waves(a, b)、G.SZDEF.on()
 * 依賴    : 157_hubwar（HW.startFight2：zones／batch／cap／onSpawn／onWave）、281_mapally（onDown／off／tag／scHide／noTick）、
 *           356_qstage（G.QLURE → G.LURE2）、49_party（lure.onHit）、362_sz_scnfx（G.SZFX.fx）、359_sz_ally（SIG 招式）、26_boss（slashFx）
 */
G.MOD(3290, '363_sz_defense', (function () {
  'use strict';
  const H = G.H, SC = G.SC, K = G.FN.hhAt, A = G.ANIM, F = () => G.SAVE.data.flags || (G.SAVE.data.flags = {});
  const MAP = 'SZ39', BX = 300, LANE = { N: 540, C: 690, S: 830 };
  const fx = (n, x, y, life) => { try { G.SZFX && G.SZFX.fx(n, x, y, {}, life || 50); } catch (e) {} };
  const wfx = (n, x, y, life) => { try { G.YSK.ELFX.go({ x, y, face: 1, mv: { k: 'scn' } }, n, x, y, { g: 1 }, life || 50); } catch (e) {} };   /* 一般大小的施放者＝特效比演出用的小 */
  const afx = (at, c, o) => { try { G.AFX && G.AFX.play(at, c, o); } catch (e) {} };
  const alive = e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train && (e.delay || 0) <= 0 && e.alpha !== 0;
    const D = { on: 0, ci: 0, f: null, allies: [], rockT: 0, visT: 0, hitT: 0 };

  /* ---------- 出現區 ---------- */
  const ZONES = { A: [860, 470, 1060, 520], B: [1400, 560, 1520, 860], C: [420, 456, 760, 486], D: [720, 840, 1260, 885] };
  const ZSET = [['A', 'B'], ['A', 'C', 'D'], ['B', 'D'], ['A', 'B', 'C'], ['C', 'D', 'B'], ['A', 'D']];
  function waves(a, b, WT) { const out = []; for (let w = a; w <= b; w++) { const zs = ZSET[w % ZSET.length].map(k => ZONES[k]);
      out.push({ t: WT(w), n: Math.min(30, 12 + Math.round(w * 0.62)), lv: Math.floor(w / 6), zones: zs, batch: w < 5 ? 2 : 3, gap: 200,
        elite: w % 3 === 0 ? (w < 12 ? '冰巨人隊長' : w < 22 ? '火巨人隊長' : '泰坦眷屬・重盾') : null, eliteT: w < 12 ? 'gd_frost_giant' : w < 22 ? 'gd_fire_giant' : 'sz_titan_shield', eliteK: 4, eliteSub: '從深谷爬上來了' }); }
    return out; }
  function onSpawn(x, y, e) { const k = K(y); if (y < 500 && x > 800 && x < 1100) fx('rot_mist', x, y - k * 0.3, 50); else if (x > 1380) fx('drop_dust', x, y, 40); else if (y < 500) { fx('drop_dust', x, y, 40); fx('press_dust', x, y, 40); } else fx('press_dust', x, y, 45); }

  /* ---------- 盟友 ---------- */
  const B5 = (s, e, k, P, n) => { const B = G.BOSS; if (!B || !B.slashFx) return; B.slashFx(e.x - s.face * k * 0.2, e.y - k * 0.55, k * 1.2, s.face, P, n || (Math.random() < 0.5 ? 'SL1' : 'SL2')); B.impactFx && B.impactFx(e.x, e.y, 0.6, P); };
  const T5 = (s, e, k, P) => { const B = G.BOSS; if (!B || !B.thrustFx) return; B.thrustFx(e.x - s.face * k * 0.7, e.y - k * 0.55, k * 1.3, s.face, P); };
  const ROSTER = () => [
    { name: '阿斯蒙德', u: 'n_gd_asmund', lane: 'N', at: [650, LANE.N], fitH: 1.08, hpK: 6, atkK: 2.6, cl: { idle: 'idle', walk: 'run', attack: 'attack', hurt: 'hurt' }, hfx: (s, e, k) => B5(s, e, k, ['#d84a3a', '#ffe0d0', '#2a0c08']), tag: 1,
      bark: ['英靈殿的人，跟上！', '……還站得住。', '抱歉……北邊，先交給你們。', '我回來了。北邊，換我。'] },
    { name: '英靈戰士', u: 'gd_einherjar_sword', lane: 'N', at: [600, LANE.N - 34], hpK: 2, atkK: 1.2, soldier: 1 },
    { name: '英靈戰士', u: 'gd_einherjar_sword', lane: 'N', at: [600, LANE.N + 40], hpK: 2, atkK: 1.2, soldier: 1 },
    { name: '須佐之男', u: 'b_susanoo', lane: 'C', at: [670, LANE.C], fitH: 1.22, hpK: 9, atkK: 3.2, cl: { idle: 'susanoo_p1_idle', walk: 'susanoo_p1_walk', attack: 'susanoo_p2_slash2', hurt: 'susanoo_p1_hurt' }, hfx: (s, e, k) => B5(s, e, k, ['#7ab8ff', '#eaf6ff', '#0c1a30'], 'SL2'), tag: 1, tagH: 1.45,
      bark: ['正面，交給我！', '哈……這才像話。', '……母親，我退一下。', '正面，還是我的。'] },
    { name: '雅典娜', u: 'b_ol_athena', lane: 'C', at: [610, LANE.C - 46], fitH: 1.18, hpK: 8, atkK: 2.8, cl: { idle: 'at_idle', walk: 'at_walk', attack: 'at_spear_combo', hurt: 'at_hurt' }, hfx: (s, e, k) => T5(s, e, k, ['#e8c050', '#fff4c8', '#3a2a08']), tag: 1, tagH: 1.4,
      bark: ['正面，我和須佐一起。', '……盾還在。', '我退一步……正面，撐住。', '回來了。這次，不讓。'] },
    { name: '李長歌', u: 'n_sz_li_changge', lane: 'S', at: [650, LANE.S], hk: 0.96, hpK: 6, atkK: 2.6, cl: { idle: 'idle', walk: 'run', attack: 'atk1', hurt: 'hurt' }, tag: 1,
      bark: ['這一劍……我好像練過很多次。', '酒……要是有酒就好了。', '南邊……誰來頂一下。', '劍還在手上。走。'] },
    { name: '屠剛', u: 'n_sz_tu_gang', lane: 'S', at: [600, LANE.S + 36], hk: 1.02, hpK: 6, atkK: 2.4, cl: { idle: 'idle', walk: 'run', attack: 'atk1', hurt: 'hurt' }, tag: 1, need: () => F().sz_tugang === 'spare',
      bark: ['還債的！往前！', '這點傷，黑虎寨的時候天天有。', '……老子先退，別讓他們過去！', '債還沒還完！'] },
    { name: '亞瑟', u: 'n_ep_hunter_m', lane: 'N', at: [600, LANE.N + 24], hpK: 6, atkK: 2.4, cl: { idle: 'idle', walk: 'run', attack: 'attack', hurt: 'hurt' }, hfx: (s, e, k) => G.VHUN['亞瑟'].hfx(s, e, k), tag: 1, need: () => !!F().vh_rec,
      bark: ['左邊，我來。', '……大衣又破了。', '塞拉，換妳。我綁個繃帶。', '回來了。她說要活著回去。'] },
    { name: '塞拉', u: 'n_ep_hunter_f', lane: 'C', at: [420, LANE.C - 30], hk: 0.96, hpK: 4, atkK: 2, rg: 1, leash: 6, cl: { idle: 'idle', walk: 'run', attack: 'attack', hurt: 'hurt' }, hfx: (s, e, k) => G.VHUN['塞拉'].hfx(s, e, k), tag: 1, need: () => !!F().vh_rec,
      bark: ['你們先走，我掩護！', '好痛……沒事！', '我先退一下！……有沒有人有糰子？', '吃飽了！再來！'] },
    { name: '天京兵', u: 'n_sz_frontier_soldier', lane: 'S', at: [590, LANE.S - 40], hpK: 1.8, atkK: 1.1, cl: { idle: 'idle', walk: 'run', attack: 'atk1', hurt: 'hurt' }, soldier: 1 },
    { name: '天京兵', u: 'n_sz_frontier_soldier', lane: 'S', at: [560, LANE.S + 50], hpK: 1.8, atkK: 1.1, cl: { idle: 'idle', walk: 'run', attack: 'atk2', hurt: 'hurt' }, soldier: 1 },
    { name: '禽小鈴', u: 'n_sz_qin_xiaoling', lane: 'C', at: [380, LANE.C + 20], hk: 0.86, hpK: 4, atkK: 2, rg: 1, leash: 6, cl: { idle: 'idle', walk: 'walk', attack: 'atk1', hurt: 'idle' }, tag: 1,
      bark: ['木鳶，出發！', '衛士的肩膀在晃！', '我、我先下去修一下！', '修好了！再來！'] },
    { name: '機關衛士', u: 'sz_jiguan_guard', lane: 'N', at: [390, LANE.N + 10], hpK: 3.5, atkK: 1.3, soldier: 1, leash: 3.5, need: () => !!F().mo_vow },
    { name: '機關衛士', u: 'sz_jiguan_guard', lane: 'C', at: [400, LANE.C - 50], hpK: 3.5, atkK: 1.3, soldier: 1, leash: 3.5, need: () => !!F().mo_vow },
    { name: '機關衛士', u: 'sz_jiguan_guard', lane: 'S', at: [390, LANE.S + 10], hpK: 3.5, atkK: 1.3, soldier: 1, leash: 3.5, need: () => !!F().mo_vow },   /* 墨家立誓（墨家支線）才有 */
    { name: '昭寧公主', u: 'n_sz_zhaoning', lane: 'C', at: [340, LANE.C + 70], hk: 0.9, hpK: 4, atkK: 0.4, rg: 1, leash: 3, cl: { idle: 'idle', walk: 'walk', attack: 'point', hurt: 'idle' }, tag: 1,
      bark: ['天京的兵，跟上！', '不准退！……我也不退！', '……我回結界裡，你們撐住！', '我回來了！天京的兵，都還在嗎！'] },
    { name: '兀兒德', u: 'b_gd_norns', lane: 'N', at: [480, LANE.N - 10], fitH: 1.1, hpK: 5, atkK: 1.8, cl: { idle: 'urd_idle', walk: 'urd_walk', attack: 'urd_lash', hurt: 'urd_hurt' }, tag: 1, norn: 1,
      bark: ['線，往那邊去。', '……線被扯斷了一根。', '我……先退回光裡。', '線，重新接好了。'] },
    { name: '薇兒丹蒂', u: 'b_gd_norns', lane: 'C', at: [480, LANE.C + 10], fitH: 1.1, hpK: 5, atkK: 1.8, cl: { idle: 'ver_idle', walk: 'ver_walk', attack: 'ver_shuttle', hurt: 'ver_hurt' }, tag: 1, norn: 1,
      bark: ['此刻……正面最亂。我去。', '……線在發燙。', '我們……先退回光裡。', '此刻，我回來了。'] },
    { name: '詩蔻蒂', u: 'b_gd_norns', lane: 'S', at: [480, LANE.S - 10], fitH: 1.1, hpK: 5, atkK: 2, cl: { idle: 'sku_idle', walk: 'sku_walk', attack: 'sku_thrust', hurt: 'sku_hurt' }, hfx: (s, e, k) => T5(s, e, k, ['#9ac0e8', '#f4faff', '#121a28']), tag: 1, norn: 1,
      bark: ['未來……我自己去看。', '……線被扯斷了一根。', '我先退……阿斯蒙德，別亂來。', '我回來了。……還活著吧？'] } ];
  const BENCH = { N: [190, LANE.N], C: [200, LANE.C], S: [190, LANE.S] };
  const PRE = ['n_ep_hunter_m', 'n_ep_hunter_f', 'b_susanoo', 'b_ol_athena', 'b_gd_norns', 'n_gd_asmund', 'n_sz_li_changge', 'n_sz_tu_gang', 'n_sz_frontier_soldier', 'n_sz_qin_xiaoling', 'n_sz_zhaoning'];

  /* 頭上冒字（跟地圖 NPC 的泡泡同一套畫法；代理物件跟著盟友移動） */
  function bark(s, i) { const c = s._c; if (!c || !c.bark || !c.bark[i] || !G.AMB || !G.AMB.bubs) return; const B = G.AMB.bubs; for (let j = B.length - 1; j >= 0; j--) if (B[j].n && B[j].n._ally === s) B.splice(j, 1);
    if (B.filter(b => b.n && b.n._ally).length >= 3) B.splice(B.findIndex(b => b.n && b.n._ally), 1);
    const n = { _ally: s, get x() { return s.x; }, get y() { return s.y; }, r: (c.tagH || 1.25) + 0.12, un: { refH: 1 } }; B.push({ n, text: c.bark[i], t: 0, life: 140 + c.bark[i].length * 7 }); }

  /* 數值照地圖等級（跟同等級敵人同一套成長曲線，不看主角等級：主角很強或很弱都不會讓盟友一碰就倒／打不動） */
  const AHP = 0.35, AAT = 1.2, AIN = 1.3;   /* r3.806.0：盟友血量／攻擊／受傷倍率（實測：主角不動時，一波約 40 秒清完，有名號的盟友約 2 波會退場一次） */
  function spawnOne(c) { const M = G.MALLY; if (!M) return null; const q = (SC.snap && SC.snap(c.at[0], c.at[1], 'walk', 160)) || c.at, lv = Math.max(SC.def.lv || 150, (G.RPG && G.RPG.d().lv) || 1);
    const pk = (G.RPG && G.RPG.d().pk) || 0, PF = 1.2 * (1 + 0.017 * pk);   /* r3.806.0：敵人血量跟巔峰拉高（284），盟友攻擊同步；盟友血量 ×AHP 讓受傷看得出來 */
    const s = M.spawn({ map: MAP, u: c.u, x: q[0], y: q[1], lv, hpK: c.hpK * AHP, atkK: c.atkK * 1.8 * AAT * PF, ak: 1, rg: !!c.rg, leash: K(q[1]) * (c.leash || 5), name: c.name, hk: c.hk || 1, fitH: c.fitH || 0, cl: c.cl || null, hfx: c.hfx || null, face: 1 });
    if (!s) return null; s._c = c; s.lure = 1; s.noTick = 1; s.scHide = 1; s.tag = c.tag ? 1 : 0; s.tagH = c.tagH || 1.22 * (c.hk || 1); s.home = q.slice(); s.lane = c.lane;
    s.onHit = (atk, src) => { if (s.off || s.st === 'dead') return; M.hurt(s, Math.max(1, atk * AIN * (0.85 + Math.random() * 0.3))); if (!s._half && s.hp < s.hpMax * 0.5 && s.tag) { s._half = 1; bark(s, 1); } };
    s.onDown = s2 => { if (c.soldier) { s2.hp = 0; s2.st = 'dead'; s2.t = 0; return; } s2.off = 1; s2.back = D.ci + 2; s2.tg = null; const b = BENCH[c.lane]; s2.hx = b[0] + (Math.random() - 0.5) * 40; s2.hy = b[1] + (Math.random() - 0.5) * 40; bark(s2, 2); fx('rot_mist', s2.x, s2.y - K(s2.y) * 0.4, 40);
      const o = F().szdef || (F().szdef = {}); o[c.name] = s2.back; };
    return s; }
  function begin(f, ci) { if (SC.id !== MAP) return; D.on = 1; D.ci = ci; D.f = f; f.onSpawn = onSpawn; f.onWave = onWave; f.cap = 24; f.guard = Object.assign(f.guard || {}, { r: 0, name: '女媧伏羲的結界' });
    PRE.forEach(k => { if (!A.get(k)) A.load(k).catch(() => {}); }); if (G.ASSET && G.ASSET.enemies) G.ASSET.enemies(['gd_einherjar_sword', 'sz_jiguan_guard']);
    const M = G.MALLY, back = F().szdef || {}, first = !D.allies.some(s => M.list.includes(s));
    D.allies = D.allies.filter(s => M.list.includes(s) && s.map === MAP && s.st !== 'dead');
    ROSTER().forEach((c, i) => { if (c.need && !c.need()) return; let s = D.allies.find(a => a._c.name === c.name && a._c.at[1] === c.at[1]);
      if (!s) { if (!c.soldier && back[c.name] && ci < back[c.name]) { s = spawnOne(c); if (!s) return; s.off = 1; s.back = back[c.name]; const b = BENCH[c.lane]; s.x = s.hx = b[0]; s.y = s.hy = b[1]; D.allies.push(s); return; }
        s = spawnOne(c); if (!s) return; D.allies.push(s); if (first && c.tag) G.STORY.later(30 + i * 25, () => bark(s, 0)); return; }
      if (s.off && ci >= s.back) { s.off = 0; s.hp = s.hpMax; s._half = 0; s.hx = s.home[0]; s.hy = s.home[1]; delete back[c.name]; G.STORY.later(20 + i * 10, () => bark(s, 3)); fx('holy_glint', s.x, s.y - K(s.y) * 0.6, 40); }
      else if (!s.off) s.hp = Math.min(s.hpMax, s.hp + s.hpMax * 0.35); });   /* 段落之間喘口氣：回三成五 */ }

  /* ---------- 敵人鎖定：盟友 → 結界（主角在旁邊／被主角打過就照舊打主角） ---------- */
  const ALS = () => SC.id === MAP ? D.allies : (G.MALLY ? G.MALLY.list.filter(s => s.map === SC.id && !s.scHide0) : []);   /* r3.809.0：終章所有地圖的地圖盟友都算 */
  const lureOK = s => { if (!s.onHit) { s.lure = 1; s.noTick = 1; s.onHit = atk => { if (!s.off && s.st !== 'dead' && G.MALLY) G.MALLY.hurt(s, Math.max(1, atk * AIN * (0.85 + Math.random() * 0.3))); }; } return s; };
  G.LURE2 = e => { if (!/^SZ/.test(SC.id || '') || e.ally || e.bb || e.boss) return null; const AL = ALS(); if (!AL.length) return null; const k = K(e.y), dh = H.hp > 0 ? Math.hypot(H.x - e.x, (H.y - e.y) * 1.4) : 1e9;   /* r3.808.0：跟本傳一樣打最近的（主角或盟友），不再被主角打過就只追主角 */
    if (e._ltT > G.t && e._lt !== undefined) { const c = e._lt; if (c === null || (c && !c.off && c.st !== 'dead' && c.hp > 0)) return c; }   /* 每 0.5 秒重選一次，避免目標來回跳 */
    let best = null, bd = 1e9; for (const s of AL) { if (s.off || s.st === 'dead' || s.hp <= 0 || s.map !== SC.id) continue; const d = Math.hypot(s.x - e.x, (s.y - e.y) * 1.4); if (d < bd) { bd = d; best = s; } }
    e._ltT = G.t + 30; if (best && bd < dh) return (e._lt = lureOK(best)); if (dh < k * 4 || SC.id !== MAP || !D.on || !e.hwq) return (e._lt = null);
    const t = e._bt || (e._bt = { lure: 1, x: BX, y: e.y, onHit: atk => barrierHit(e, atk) }); t.x = BX + K(e.y) * 0.25; t.y = e.y; return (e._lt = t); };
  function barrierHit(e, atk) { const f = D.f; if (!f || G.HW.fight !== f) return; f.dur -= (e.elite ? 1.4 : 0.5); const k = K(e.y);
    if (G.t - D.hitT > 12) { D.hitT = G.t; wfx('kick_impact', BX + 10, e.y - k * 0.5, 30); BAR.hit(e.y); SC.shake = Math.max(SC.shake || 0, 2); } }

  /* ---------- 盟友大招 ---------- */
  const inLane = (y0, r) => G.E.filter(e => alive(e) && Math.abs(e.y - y0) < r && e.x > BX);
  const hit = (s, e, m) => { try { G.damageOni(e, m * (e.bb || e.boss ? 0.15 : 1), true, false, { party: { face: 1, mally: 1 }, atk: s ? s.atk : (G.LVS ? G.LVS.atk(SC.def.lv || 150) * 2 : 500), crit: 10, critD: 160 }); } catch (x) {} };
  const who = n => D.allies.find(s => s._c && s._c.name === n && !s.off && s.st !== 'dead');
  function onWave(w, f) {
    if (w === 5) G.STORY.later(300, () => { const s = who('須佐之男'); if (!s || !D.on) return; s._c.bark && bark(s, 0); const L = inLane(LANE.C, 150), k = K(LANE.C);
      afx('b_susanoo', 'fx_wind_gather', { x: s.x, y: s.y, size: k * 2, by: 'w', tpf: 3 }); G.STORY.later(30, () => { for (let i = 0; i < 4; i++) G.STORY.later(i * 6, () => afx('b_susanoo', 'fx_wave_fan', { x: s.x + (i + 1) * k * 1.6, y: LANE.C, size: k * 2.6, by: 'w', tpf: 3 })); SC.shake = 10; G.flash = 6;
        L.forEach((e, j) => G.STORY.later(6 + j * 2, () => { hit(s, e, 4.5); fx('cross_cut', e.x, e.y - k * 0.5, 35); })); }); });
    if (w === 15) G.STORY.later(240, () => { const s = who('雅典娜'); if (!s || !D.on) return; bark(s, 0); f.dur = Math.min(100, f.dur + 25);
      for (const y of [500, 600, 700, 800, 870]) afx('b_ol_athena', 'fx_aegis_block', { x: BX, y, size: K(y) * 1.8, by: 'w', tpf: 4 });
      for (const a of D.allies) if (!a.off && a.st !== 'dead') { a.hp = Math.min(a.hpMax, a.hp + a.hpMax * 0.5); fx('shrine_heal', a.x, a.y, 40); } G.H.hp = Math.min(G.H.hpMax, G.H.hp + G.H.hpMax * 0.3); });
    if (w === 25) G.STORY.later(260, () => { const N = D.allies.filter(s => s._c && s._c.norn && !s.off && s.st !== 'dead'); if (!N.length || !D.on) return; bark(N[0], 0); G.flash = 8;
      const L = G.E.filter(alive).slice(0, 24); L.forEach((e, j) => G.STORY.later(j * 2, () => { e.stun = Math.max(e.stun || 0, 240); afx('b_gd_norns', 'nr_fx_gold_thread', { x: e.x, y: e.y - K(e.y) * 0.5, size: K(e.y) * 1.6, by: 'w', tpf: 3 }); hit(N[0], e, 1.6); })); });
    if (w >= 6) D.rockT = Math.min(D.rockT || 600, 420); }

  /* ---------- 巨石（第 6 波起） ---------- */
  function rock() { const pool = [H].concat(D.allies.filter(s => !s.off && s.st !== 'dead')), t = pool[Math.floor(Math.random() * pool.length)]; if (!t) return; const x = t.x + (Math.random() - 0.5) * 60, y = t.y + (Math.random() - 0.5) * 30, k = K(y);
    afx('b_susanoo', 'fx_lightning_warning', { x, y, size: k * 1.7, by: 'w', tpf: 6, layer: 'g' });
    G.STORY.later(66, () => { if (SC.id !== MAP) return; fx('bone_crush', x, y - k * 0.2, 45); fx('drop_dust', x, y, 45); fx('press_dust', x, y, 45); SC.shake = Math.max(SC.shake || 0, 8);
      if (Math.hypot(H.x - x, (H.y - y) * 1.6) < k * 0.95) G.hurtHero && G.hurtHero(Math.max(40, (G.LVS ? G.LVS.atk(150) : 400) * 1.3), x);
      for (const s of D.allies) if (!s.off && s.st !== 'dead' && Math.hypot(s.x - x, (s.y - y) * 1.6) < k * 0.95) G.MALLY.hurt(s, s.hpMax * 0.2);
      for (const e of G.E) if (alive(e) && Math.hypot(e.x - x, (e.y - y) * 1.6) < k * 0.95) hit(null, e, 1.2); }); }

  /* ---------- 每格 ---------- */
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); try { tick(); } catch (e) { console.warn('szdef', e); } };
  function tick() { const f = G.HW && G.HW.fight; if (!D.on) return; if (SC.id !== MAP) { D.on = 0; D.allies = []; return; } if (!f || f !== D.f) { if (!f) D.f = null; return; }
    for (const e of G.E) { if (!e.hwq) continue; if (e._hp0 !== undefined && e.hp < e._hp0 && Math.hypot(H.x - e.x, (H.y - e.y) * 1.4) < K(e.y) * 2.4) e._hAgg = 180; else if (e._hAgg > 0) e._hAgg--; e._hp0 = e.hp; }
    if (G.t - D.visT >= 40) { D.visT = G.t; wfx('holy_glint', BX + (Math.random() - 0.5) * 20, 480 + Math.random() * 400, 40); }   /* r3.804.0：光牆改正式圖（BAR），只留零星光點 */
    if (f.w >= 5 && --D.rockT <= 0) { D.rockT = 600 + Math.random() * 300; rock(); } }
  /* ---------- 結界光牆（r3.804.0 正式圖：七段、待機／受擊／碎裂／低耐久裂紋；加亮疊加） ---------- */
  const SY = [470, 538, 607, 675, 743, 812, 880], BI = {}, bim = n => { let i = BI[n]; if (!i) { i = BI[n] = new Image(); i.src = 'a/sz/fx/fx_sz_barrier_' + n + '.webp?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; };
  const AN = { idle: [160, 160, 160, 160, 160, 160], hit: [60, 60, 80, 100, 120], crack: [120, 160, 160, 160], fracture: [1] }, AL = { idle: 0.22, hit: 0.5, crack: 0.5, fracture: 0.36 };
  const fr = (a, ms) => { const L = AN[a]; let t = 0; for (let i = 0; i < L.length; i++) { t += L[i]; if (ms < t) return i; } return -1; };   /* -1＝播完 */
  const BAR = { seg: SY.map(() => ({ a: 'idle', t0: 0, gone: 0, inT: 0 })), shT: 0 };
  const sh = () => SC.id === MAP && ((F().sz18_bar && !F().sz_abyss) || D.on);
  const near = y => { let b = 0; for (let i = 1; i < 7; i++) if (Math.abs(SY[i] - y) < Math.abs(SY[b] - y)) b = i; return b; };
  const ms = () => G.t * 1000 / 60;
  BAR.up = () => { F().sz18_bar = 1; G.SAVE.markDirty(); BAR.seg.forEach((g, i) => { g.a = 'idle'; g.gone = 0; g.inT = G.t + i * 5; }); BAR.shT = 0; ['idle', 'hit', 'crack', 'fracture'].forEach(bim); };
  BAR.hit = y => { const g = BAR.seg[near(y)]; if (!g.gone && g.a === 'idle') { g.a = 'hit'; g.t0 = ms(); } };
  BAR.crack = (y, hold) => { const g = BAR.seg[near(y)]; if (g.gone) return; g.a = 'crack'; g.t0 = ms(); if (hold) g.gone = G.t + 36 + hold; };   /* hold＞0：破洞（隱藏該段 hold 格後補回） */
  BAR.shatter = () => { F().sz18_bar = 0; G.SAVE.markDirty(); BAR.shT = ms(); BAR.seg.forEach(g => { g.a = 'crack'; g.t0 = BAR.shT; g.gone = 0; }); };
  function drawSeg(i) { const g = BAR.seg[i], y = SY[i], k = K(y), sc = 2.2 * k / 610, w = 256 * 2 * sc, h = 384 * 2 * sc, c = G.ctx, now = ms();
    if (g.inT > G.t) return; const fin = Math.min(1, (G.t - g.inT) / 20);
    if (BAR.shT) { const f = fr('crack', now - BAR.shT); if (f < 0 || f >= 3) return; one(c, 'crack', f, y, w, h, AL.crack); return; }   /* 全碎：第四格＝待機原樣，不播，直接移除 */
    if (g.gone > G.t && g.a !== 'crack') return;
    let a = g.a, f = a === 'idle' ? -1 : fr(a, now - g.t0);
    if (a !== 'idle' && (f < 0 || (a === 'crack' && f === 3 && g.gone > G.t))) { if (g.gone > G.t) return; g.a = a = 'idle'; }   /* 播完回待機；破洞中隱藏 */
    if (a === 'idle') f = Math.floor((now / 160 + i) % 6);
    one(c, a, f, y, w, h, AL[a] * fin);
    if (a === 'idle' && D.f && D.f.dur < 30) one(c, 'fracture', 0, y, w, h, AL.fracture * fin); }
  function one(c, a, f, y, w, h, al) { const im = bim(a); if (!im) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = al; c.drawImage(im, f * 256, 0, 256, 384, BX - w / 2, y - h * 700 / 768, w, h); c.restore(); }
  (function hk() { const OC = G.OCC; if (!OC || !OC.add) return G.WAIT(hk, 80); const oa = OC.add.bind(OC);
    OC.add = function (Ls) { oa(Ls); try { if (!sh() && !BAR.shT) return; if (BAR.shT && ms() - BAR.shT > 600) { if (SC.id !== MAP || F().sz_abyss) return; BAR.shT = 0; } if (SC.id !== MAP) return; for (let i = 0; i < 7; i++) { const j = i; Ls.push({ y: SY[j] + 1, oc: { fn: () => drawSeg(j) } }); } } catch (e) {} }; })();
  G.SZBAR = BAR;
  G.SZDEF = { begin, waves, ZONES, on: () => D.on, D };
}));
