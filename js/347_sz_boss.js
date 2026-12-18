/* ==========================================================================
 * 檔案    : js/347_sz_boss.js
 * 版本    : r3.803.0  (2026-12-18)　全頭目：霸體（招式不打出硬直）、破綻依難度 4～2 秒並照時間結束（修破韌後永遠破綻）、貼身 3 秒或連打就震開（冷卻 8 秒）、出招間隔依難度縮短、剩兩成五血拚命；終章頭目一半機率連段
 * 舊版    : r3.802.0  (2026-12-18)　終章頭目強化：芬里爾、蘇爾特、洛基、許珀里翁、伊阿珀托斯、克洛諾斯每招專屬特效＋新招（吞噬、插劍熔岩、焚世半場、分身、五神器、日落、回溯、收割）、連段、護衛；赫爾亡者之手＋生死審判；安全圈顏色修正
 * 舊版    : r3.772.0  (2026-12-16)　終章・神州大陸：第四段～尾聲、墨家、萬人大陣、通關後（器冢、鎮妖塔、牛魔王、撒旦）、地圖事件；Chara02/03 人物與赫連漠、壺公頭目；SZV2 敵人 6 種、地圖狀態、湖心亭、八卦台
 * 舊版    : r3.771.0  (2026-12-16)　Chara02／03 人物接入：赫連漠、壺公正式頭目（赫連漠沉沙＝沉＋出、召沙鬼；壺公收／放／壺中天地）
 * 舊版    : r3.770.0  (2026-12-16)　切磋戰（掉到三成血就收手、雙方都不倒）；洛千機切磋（第五段，不信他才有）
 * 舊版    : r3.769.1  (2026-12-16)　牛魔王半血變大白牛、撒旦半血白羽轉黑羽（同一場換圖換招、血量補滿）；北歐三頭目深淵版（芬里爾召爬行者、蘇爾特斷劍重燃、洛基命運之線）
 * 說明    : 鑿齒（畫面身高 2.6 個主角；交接設定 3.5 在手機橫向畫面會超出上緣）：盾撞（前方近身、擊退）、長矛三連刺（前方直線三段）、齒鑿衝鋒（低頭直線貫穿）、長矛橫掃一圈（周身兩段）、盾砸地（周身震波、震飛）。
 *           血量 50%：咆哮進入狂暴——攻擊 +25%、出招間隔縮短，加入「舉盾架勢」：架盾期間受傷 −90%，架盾時被打到 → 架勢結束時盾擊反擊（周身、擊退震飛）；
 *           沒被打 → 只收盾（玩家等他放下就好）。提示列（B.HINTS）：衝鋒、砸地、架勢顯示「該做什麼＋倒數」。
 *           特效全部用現有粒子（26 的 slashFx／impactFx／stompFx／roarFx），位置取交接的掛點（spear_tip、shield_front、tooth_tip）。
 * 素材    : a/p/bosses.json b_sz_zaochi（zc_）、b_sz_jiuying（jy_）、b_sz_xiangliu（xl_）（tools/pack_seg.py b 模式，K＝0.3，sk＝每格掛點）；半身像 a/bust/bust_zaochi／jiuying／xiangliu.webp
 * 介面    : G.BOSS.load(id).then(() => G.BOSS.start(id, { x, y, onWin }))，id＝sz_zaochi／sz_jiuying／sz_xiangliu；地圖還沒做，先由測試呼叫
 * 依賴    : 26_boss（B.reg、B.api、HINTS）、284_balance（tierOf：sz_＝外傳級 300 秒）
 * ========================================================================== */
'use strict';
(function () {
  const B = G.BOSS; if (!B || !B.api) return;
  const SC = G.SC, A = G.ANIM, H = G.BTGT || G.H;
  const { play, circle, lane, inCircle, inLane, hit, S, sgn, begin, end, walkTo, dashEnd, sc, TK, HH } = B.api, rnd = B.api.rnd;
  const pick = L => L[(Math.random() * L.length) | 0], kk = e => HH() * SC.depth(e.y);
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
    actors: [{ id: 'jy', name: '九嬰', size: 3.0, moves: [] }], mv: JMV,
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
    actors: [{ id: 'xl', name: '相柳', size: 3.3, moves: [] }], mv: XMV,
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
  (function hkD() { if (!G.hurtHero) return setTimeout(hkD, 80); const h0 = G.hurtHero; G.hurtHero = function () { const r = h0.apply(this, arguments); const enc = B.enc, Hh = G.H;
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
  mkBoss('tu_gang', { pre: 'tg', name: '屠剛', size: 1.3, pal: 'steel', rageTip: '連斬三段——第一刀之後還有兩刀，別急著貼上去', sub: '黑虎寨主', near: 1.9, bust: 'bust_sz_tu_gang_possessed', hpK: 16,
    close: ['attack1', 'attack2', 'attack3', 'skill2'], far: ['skill1', 'attack3', 'skill1'],
    mv: { attack1: { an: 'attack1', k: 'front', ev: [4], cx: 1.2, r: 1.2, m: 1.0, fx: 'slash', pal: 'steel' },
      attack2: { an: 'attack2', k: 'front', ev: [4], cx: 1.2, r: 1.3, m: 1.1, kb: 0.5, up: 0.8, fx: 'slash', pal: 'steel' },
      attack3: { an: 'attack3', k: 'front', ev: [7], cx: 1.4, r: 1.5, m: 1.4, kb: 1.2, fx: ['slash', 'impact'], pal: 'steel', sh: 5 },
      skill1: { an: 'skill1', k: 'lane', ev: [7], L: 4.0, w: 0.9, m: 1.5, kb: 1.4, fx: ['slash', 'stomp'], pal: 'steel', sh: 7, n: '猛虎劈', a: '往上下閃開' },
      skill2: { an: 'roar', k: 'self', ev: [7], r: 2.4, m: 0.8, kb: 2.2, fx: ['roar', 'stomp'], pal: 'blood', sh: 6, n: '虎嘯', a: '離開紅圈' },
      enrage: { an: 'enrage', k: 'front', ev: [3, 6, 9], cx: 1.3, r: 1.4, m: 0.8, kb: 0.6, fx: 'slash', pal: 'blood', n: '連斬', a: '退開，等三刀砍完' } } });
  /* r3.771.0：沙王・赫連漠（人形頭目，旱魃麾下）：沙暴斬直線、插刀召沙鬼（最多 4 隻）、沉沙（沉進沙裡、從主角腳下冒出；sinkrise＝沉＋出兩段接起來） */
  mkBoss('helian_mo', { pre: 'hl', name: '赫連漠', size: 1.33, pal: 'earth', sub: '沙王', near: 1.9, bust: 'bust_sz_helian_mo', hpK: 16, foes: ['sz_shagui_blade'], rageAn: 'skill2',
    rageTip: '沉沙——他沉進沙裡，會從你腳下冒出來，一直移動', close: ['attack1', 'attack2', 'attack3', 'skill1'], far: ['skill1', 'skill2', 'skill3'], rageL: ['skill3'],
    mv: { attack1: { an: 'attack1', k: 'front', ev: [4], cx: 1.2, r: 1.2, m: 1.0, fx: 'slash', pal: 'earth' },
      attack2: { an: 'attack2', k: 'front', ev: [4], cx: 1.2, r: 1.3, m: 1.1, kb: 0.5, fx: 'slash', pal: 'earth' },
      attack3: { an: 'attack3', k: 'front', ev: [6], cx: 1.4, r: 1.5, m: 1.3, kb: 1.0, fx: ['slash', 'impact'], pal: 'earth', sh: 5 },
      skill1: { an: 'skill1', k: 'lane', ev: [7], L: 4.2, w: 0.9, m: 1.5, kb: 1.2, fx: ['slash', 'stomp'], pal: 'earth', sh: 7, n: '沙暴斬', a: '往上下閃開' },
      skill2: { an: 'skill2', k: 'self', ev: [5], r: 1.8, m: 0.6, kb: 1.6, fx: ['stomp', 'roar'], pal: 'earth', sh: 5, sum: { t: 'sz_shagui_blade', n: 2 }, n: '召沙鬼', a: '離開紅圈，先清沙鬼' },
      skill3: { an: 'sinkrise', k: 'burrow', ev: [8, 11, 15], r: 1.4, m: 1.4, up: 0.8, fx: 'stomp', pal: 'earth', sh: 6, n: '沉沙', a: '一直移動' } } });
  /* r3.771.0：壺公（煉妖壺的老人，考驗者）：杖打＋大壺撞、收（壺口吸人）、放（吐出小妖）、壺中天地（坐壺旋轉） */
  mkBoss('hugong', { pre: 'hg', name: '壺公', size: 0.96, pal: 'jade', sub: '煉妖壺', near: 1.8, bust: 'bust_hugong', hpK: 14, foes: ['sz_huashe'], rageAn: 'skill3',
    rageTip: '壺中天地——坐上壺頂轉起來，離開紅圈', close: ['attack1', 'attack2', 'attack3', 'skill3'], far: ['skill1', 'skill2', 'skill1'], rageL: ['skill3'],
    mv: { attack1: { an: 'attack1', k: 'front', ev: [4], cx: 1.0, r: 1.1, m: 0.9, fx: 'impact', pal: 'jade' },
      attack2: { an: 'attack2', k: 'front', ev: [4], cx: 1.1, r: 1.2, m: 1.0, kb: 0.6, fx: 'impact', pal: 'jade' },
      attack3: { an: 'attack3', k: 'front', ev: [6], cx: 1.3, r: 1.4, m: 1.2, kb: 1.0, fx: ['impact', 'stomp'], pal: 'jade', sh: 4 },
      skill1: { an: 'skill1', k: 'pull', ev: [5, 10], pw: 0.8, m: 1.2, kb: 1.4, fx: ['inward_vortex', 'impact'], pal: 'dark', n: '收', a: '往外跑，別被吸進壺口' },
      skill2: { an: 'skill2', k: 'self', ev: [6], r: 1.5, m: 0.5, kb: 1.2, fx: ['dark_wave'], pal: 'dark', sum: { t: 'sz_huashe', n: 2 }, n: '放', a: '先清吐出來的妖' },
      skill3: { an: 'skill3', k: 'self', ev: [4, 8], r: 2.0, m: 0.8, kb: 1.0, fx: ['spin_gust', 'impact'], pal: 'jade', sh: 4, n: '壺中天地', a: '離開紅圈' } } });
  /* 事件格（ev）＝交接 events.frame − 1 */
  mkBoss('dafeng', { pre: 'df', name: '大風', size: 3.0, pal: 'wind', rageTip: '全場強風——逆著風往牠身邊靠', near: 2.6,
    close: ['attack1', 'attack2', 'skill1', 'skill3'], far: ['skill2', 'skill2', 'skill3', 'skill1'],
    mv: { attack1: { an: 'attack1', k: 'front', ev: [5], cx: 1.7, r: 1.7, m: 1.1, kb: 1.0, fx: 'slash', pal: 'steel' },
      attack2: { an: 'attack2', k: 'front', ev: [5], cx: 1.4, r: 2.0, m: 1.0, kb: 1.6, fx: ['wing_gust', 'impact'], pal: 'wind' },
      skill1: { an: 'skill1', k: 'self', ev: [6], r: 3.4, m: 0.8, kb: 2.6, fx: ['whirlwind', 'stomp'], pal: 'wind', sh: 6, n: '振翅颶風', a: '離開紅圈' },
      skill2: { an: 'skill2', k: 'dash', ev: [3, 7], L: 6.5, w: 0.9, m: 1.4, kb: 1.4, up: 0.8, fx: 'stomp', pal: 'wind', sh: 8, n: '高空俯衝', a: '往側邊閃開' },
      skill3: { an: 'skill3', k: 'aim', ev: [6, 9, 11], r: 0.9, m: 0.7, up: 0.9, fx: 'whirlwind', pal: 'wind', n: '召龍捲', a: '一直移動，別停下' },
      enrage: { an: 'enrage', k: 'gust', ev: [5], dur: 100, push: 0.6, r: 3.0, m: 0.9, fx: ['roar', 'whirlwind'], pal: 'wind', sh: 8, n: '全場強風', a: '逆著風往牠身邊靠' } } });
  mkBoss('fengxi', { pre: 'fx', name: '封豨', size: 2.6, pal: 'earth', rageTip: '連續衝鋒兩次——第一次閃開後別放鬆', sub: '十大兇獸', near: 2.4,
    close: ['attack1', 'attack2', 'skill2', 'skill3'], far: ['skill1', 'skill1', 'skill2'],
    mv: { attack1: { an: 'attack1', k: 'front', ev: [5], cx: 1.6, r: 1.6, m: 1.1, up: 1.0, fx: 'slash', pal: 'steel' },
      attack2: { an: 'attack2', k: 'front', ev: [5], cx: 1.4, r: 1.6, m: 1.2, kb: 0.8, fx: 'stomp', sh: 5 },
      skill1: { an: 'skill1', k: 'dash', ev: [4, 6, 9], L: 7, w: 0.9, m: 1.5, kb: 1.8, fx: 'stomp', sh: 8, n: '長距離衝鋒', a: '往側邊閃開' },
      skill2: { an: 'skill2', k: 'self', ev: [6], r: 3.2, m: 1.3, up: 1.2, fx: ['stomp', 'stomp_wave'], sh: 10, n: '人立踏地', a: '離開紅圈' },
      skill3: { an: 'skill3', k: 'front', ev: [3, 6, 8], cx: 1.6, r: 1.6, m: 0.6, up: 0.6, fx: 'slash', pal: 'steel' },
      enrage: { an: 'enrage', k: 'dash', ev: [4, 9], L: 8, w: 1.0, m: 1.7, kb: 2.0, up: 0.8, fx: 'stomp', sh: 9, n: '連續衝鋒', a: '往側邊閃開' } } });
  mkBoss('xiushe', { pre: 'xs', name: '修蛇', size: 3.6, pal: 'poison', rageTip: '牠會鑽進地底——看到腳下的紅圈立刻跑開', near: 3.0,
    close: ['attack1', 'attack2', 'skill1', 'skill3', 'skill2'], far: ['skill3', 'skill2', 'attack1'],
    mv: { attack1: { an: 'attack1', k: 'lane', ev: [5], L: 4.0, w: 0.8, m: 1.2, kb: 1.0, fx: 'impact', pal: 'poison' },
      attack2: { an: 'attack2', k: 'self', ev: [5], r: 2.8, m: 1.0, kb: 1.4, fx: ['tail_dust', 'impact'] },
      skill1: { an: 'skill1', k: 'grab', ev: [6, 8, 10], cx: 1.8, m: 0.8, fx: 'impact', pal: 'poison', n: '吞噬', a: '別站在牠嘴前' },
      skill2: { an: 'skill2', k: 'ring', ev: [4, 6, 10], r: 5.0, safe: 1.6, m: 1.2, fx: ['stomp', 'poison_pool'], pal: 'poison', sh: 8, n: '盤身圍場', a: '貼到牠身邊（綠圈內）' },
      skill3: { an: 'skill3', k: 'lane', ev: [6], L: 5.5, w: 1.1, m: 1.3, up: 1.0, fx: ['stomp', 'stone_crack'], sh: 8, n: '甩尾掀地', a: '往側邊閃開' },
      enrage: { an: 'enrage', k: 'burrow', ev: [2, 6, 8], r: 1.4, m: 1.7, up: 1.4, fx: 'stomp', sh: 10, n: '鑽地突現', a: '看腳下紅圈，立刻跑開' } } });
  mkBoss('taotie', { pre: 'tt', name: '饕餮', size: 2.6, pal: 'dark', rageTip: '吸入接連咬——被拉近時往反方向跑', sub: '四凶', near: 2.4,
    close: ['attack1', 'attack2', 'skill2', 'skill3'], far: ['skill1', 'skill1', 'skill2'],
    mv: { attack1: { an: 'attack1', k: 'front', ev: [4], cx: 1.6, r: 1.6, m: 1.2, kb: 0.8, fx: 'impact', pal: 'dark' },
      attack2: { an: 'attack2', k: 'front', ev: [5], cx: 1.5, r: 1.5, m: 1.2, fx: 'impact', pal: 'dark' },
      skill1: { an: 'skill1', k: 'pull', ev: [7, 11], pw: 1.0, m: 1.5, kb: 1.4, fx: 'impact', pal: 'dark', n: '吸入漩渦', a: '往反方向跑' },
      skill2: { an: 'skill2', k: 'pull', ev: [4, 8], pw: 0.8, m: 1.3, kb: 1.0, fx: 'impact', pal: 'dark', n: '吸入後咬合', a: '往反方向跑' },
      skill3: { an: 'skill3', k: 'front', ev: [3, 6, 9], cx: 1.6, r: 1.6, m: 0.6, fx: 'impact', pal: 'dark' },
      enrage: { an: 'enrage', k: 'pull', ev: [3, 6, 9], pw: 1.3, m: 0.9, kb: 1.2, fx: ['impact', 'inward_vortex'], pal: 'dark', sh: 6, n: '吸入連咬', a: '往反方向跑' } } });
  mkBoss('qiongqi', { pre: 'qq', name: '窮奇', size: 2.6, pal: 'blood', rageTip: '振翅連撲——落點會跟著你', sub: '四凶', near: 2.4,
    close: ['attack1', 'attack2', 'skill2', 'skill3'], far: ['skill1', 'skill3', 'attack2'],
    mv: { attack1: { an: 'attack1', k: 'front', ev: [4], cx: 1.6, r: 1.5, m: 1.1, fx: 'slash', pal: 'blood' },
      attack2: { an: 'attack2', k: 'front', ev: [5], cx: 1.8, r: 1.7, m: 1.2, kb: 0.8, fx: ['slash', 'impact'], pal: 'blood' },
      skill1: { an: 'skill1', k: 'aim', ev: [7, 9], r: 1.2, m: 0.9, kb: 1.0, fx: ['wing_gust', 'impact'], pal: 'blood', sh: 6, n: '振翅俯衝', a: '一直移動，別停下' },
      skill2: { an: 'skill2', k: 'self', ev: [6], r: 3.0, m: 1.1, kb: 1.6, fx: ['wing_gust', 'stomp'], pal: 'wind', sh: 7, n: '雙翼下壓', a: '離開紅圈' },
      skill3: { an: 'skill3', k: 'aim', ev: [4, 8], r: 1.1, m: 0.9, fx: ['wing_gust', 'slash'], pal: 'blood', n: '翼風追撲', a: '一直移動，別停下' },
      enrage: { an: 'enrage', k: 'aim', ev: [2, 4, 9], r: 1.2, m: 0.9, kb: 0.8, fx: ['wing_gust', 'impact'], pal: 'blood', sh: 6, n: '振翅連撲', a: '一直移動，別停下' } } });
  /* 檮杌：被動硬化——每次實際受擊疊一層減傷（每層 −8%，最多 6 層）；3 秒沒被打就掉光；滿層時播一次硬化演出（不加層） */
  mkBoss('taowu', { pre: 'tw', name: '檮杌', size: 2.6, pal: 'earth', rageTip: '硬化衝撞——牠越被打越硬，停手一下讓硬化退掉', sub: '四凶', near: 2.4,
    close: ['attack1', 'attack2', 'skill3'], far: ['skill2', 'skill2', 'skill3'],
    tick(enc, e) { const v = enc.v; if (v.hs && v.t - (v.ht || 0) > S(3)) { v.hs = 0; G.UI.toast('檮杌的硬化退了'); } },
    onDamage(e, d) { const v = e.enc.v; if (!v) return false; const red = Math.min(0.48, (v.hs || 0) * 0.08); if (red) e.hp = Math.min(e.hpMax, e.hp + d * red); v.ht = v.t; if ((v.hs || 0) < 6) { v.hs = (v.hs || 0) + 1; if (v.hs === 6 && !e.mv) { begin(e, 'harden'); G.UI.toast('檮杌硬化到極限——先停手'); } } return false; },
    mv: { attack1: { an: 'attack1', k: 'front', ev: [4], cx: 1.6, r: 1.6, m: 1.2, kb: 1.0, fx: 'impact' },
      attack2: { an: 'attack2', k: 'front', ev: [5], cx: 1.6, r: 1.6, m: 1.1, up: 1.0, fx: 'impact' },
      harden: { an: 'skill1', k: 'self', ev: [7], r: 0.01, m: 0, fx: 'stone_crack' },
      skill2: { an: 'skill2', k: 'dash', ev: [4, 6, 9], L: 6, w: 0.9, m: 1.4, kb: 1.6, fx: 'stomp', sh: 8, n: '壓肩衝撞', a: '往側邊閃開' },
      skill3: { an: 'skill3', k: 'front', ev: [4, 8], cx: 1.6, r: 1.7, m: 0.8, kb: 0.8, fx: 'impact' },
      enrage: { an: 'enrage', k: 'dash', ev: [3, 6, 9], L: 7, w: 1.0, m: 1.6, kb: 1.8, up: 0.6, fx: ['stomp', 'stone_crack'], sh: 9, n: '硬化衝撞', a: '往側邊閃開' } } });
  mkBoss('hundun', { pre: 'hd', name: '混沌', size: 2.6, pal: 'blood', rageTip: '換位亂流——被換到牠身邊後立刻跑開', sub: '四凶', near: 2.4,
    close: ['attack1', 'attack2', 'skill2', 'skill3'], far: ['skill1', 'skill3', 'skill1'],
    mv: { attack1: { an: 'attack1', k: 'front', ev: [4], cx: 1.5, r: 1.6, m: 1.2, kb: 1.0, fx: 'impact' },
      attack2: { an: 'attack2', k: 'front', ev: [5], cx: 1.4, r: 1.8, m: 1.1, up: 0.8, fx: 'impact' },
      skill1: { an: 'skill1', k: 'swap', ev: [7], r: 1.6, m: 0, fx: 'chaos_swap', n: '混亂換位', a: '注意你的位置被換走' },
      skill2: { an: 'skill2', k: 'self', ev: [6], r: 3.0, m: 1.1, kb: 1.4, fx: ['whirlwind', 'stomp'], pal: 'wind', sh: 7, n: '四翼亂流', a: '離開紅圈' },
      skill3: { an: 'skill3', k: 'swap', ev: [4, 8], r: 1.8, m: 1.3, kb: 1.2, fx: ['chaos_swap', 'impact'], n: '換位撞擊', a: '換位後立刻跑開' },
      enrage: { an: 'enrage', k: 'swap', ev: [4, 7, 9], r: 2.6, m: 0.9, kb: 1.4, fx: ['whirlwind', 'impact'], pal: 'wind', sh: 8, n: '換位亂流', a: '換位後立刻跑開' } } });

  /* ============================ r3.769.0：神州補件頭目（資料驅動；事件格＝交接 events.frame − 1；特效全部用現有粒子／ELFX，不另畫線條） ============================ */
  mkBoss('kui_king', { pre: 'kk', name: '夔王', size: 3.0, pal: 'thunder', sub: '守護巨獸', near: 2.6, bust: 'bust_kui_king', rageTip: '擊腹如鼓——雷會連續落在你腳下，一直移動',
    close: ['attack1', 'attack2', 'skill1', 'skill3'], far: ['skill2', 'skill1', 'skill3'],
    mv: { attack1: { an: 'attack1', k: 'front', ev: [5], cx: 1.6, r: 1.5, m: 1.2, kb: 1.2, fx: ['impact', 'kick_impact'], pal: 'steel', sh: 5 },
      attack2: { an: 'attack2', k: 'self', ev: [6], r: 2.6, m: 1.1, up: 0.8, fx: ['stomp', 'stomp_wave'], pal: 'earth', sh: 8, n: '單足踏地', a: '離開紅圈' },
      skill1: { an: 'skill1', k: 'lane', ev: [4], L: 5.0, w: 1.2, m: 1.3, kb: 1.4, fx: ['thunder_call', 'thunderbolt'], pal: 'thunder', sh: 6, n: '雷吼', a: '往上下閃開' },
      skill2: { an: 'skill2', k: 'aim', ev: [5, 10, 15], r: 1.4, m: 1.0, up: 0.8, fx: ['stomp', 'stomp_wave'], pal: 'earth', sh: 8, n: '連跳三次', a: '一直移動，別停下' },
      skill3: { an: 'skill3', k: 'aim', ev: [3, 8], r: 1.1, m: 0.9, fx: ['lightning_strike', 'thunderbolt'], pal: 'thunder', n: '擊腹如鼓', a: '一直移動，別停下' },
      enrage: { an: 'enrage', k: 'self', ev: [8], r: 3.6, m: 1.2, kb: 1.8, fx: ['thunder_call', 'stomp_wave'], pal: 'thunder', sh: 10, n: '狂雷', a: '離開紅圈' } } });
  mkBoss('chiyou_axe', { pre: 'ca', name: '蚩尤', size: 2.2, pal: 'blood', sub: '盤古斧', near: 2.0, bust: 'bust_chiyou_axe', hpK: 26, rageTip: '混沌劈——他會消失再出現在你身邊，看到殘影立刻跑開',
    close: ['attack1', 'attack2', 'skill2', 'skill3'], far: ['skill1', 'skill1', 'skill4'], rageL: ['skill4', 'enrage'],
    mv: { attack1: { an: 'attack1', k: 'front', ev: [5], cx: 1.3, r: 1.4, m: 1.2, kb: 0.8, fx: ['slash', 'fk_chop'], pal: 'blood' },
      attack2: { an: 'attack2', k: 'front', ev: [5], cx: 1.1, r: 1.8, m: 1.1, kb: 1.0, fx: ['slash', 'fk_sweep'], pal: 'blood' },
      skill1: { an: 'skill1', k: 'lane', ev: [6], L: 5.5, w: 1.0, m: 1.6, kb: 1.4, fx: ['stone_crack', 'fk_chop'], pal: 'earth', sh: 9, n: '開天一斧', a: '往上下閃開' },
      skill2: { an: 'skill2', k: 'self', ev: [4, 9, 14], r: 2.1, m: 0.7, kb: 0.6, fx: ['spin_gust', 'slash'], pal: 'blood', n: '斧旋三連', a: '退開，等三圈轉完' },
      skill3: { an: 'skill3', k: 'self', ev: [8], r: 3.2, m: 1.4, up: 1.2, fx: ['stone_crack', 'stomp_wave'], pal: 'earth', sh: 10, n: '天地分', a: '離開紅圈' },
      skill4: { an: 'skill4', k: 'swap', ev: [5, 8], r: 1.8, m: 1.5, kb: 1.4, fx: ['chaos_swap', 'fk_chop'], pal: 'dark', n: '混沌劈', a: '換位後立刻跑開' },
      enrage: { an: 'enrage', k: 'self', ev: [7], r: 3.0, m: 1.0, kb: 2.0, fx: ['roar', 'blood_burst'], pal: 'blood', sh: 8, n: '戰神怒吼', a: '離開紅圈' } } });
  mkBoss('jiguan_chief', { pre: 'jc', name: '機關衛士・首', size: 3.0, pal: 'steel', sub: '機關城', near: 2.6, bust: 'bust_jiguan_chief', rageTip: '外殼脫落——動作變快，胸口的爐火噴得更遠',
    close: ['attack1', 'attack2', 'skill1', 'skill3'], far: ['skill2', 'skill3', 'skill2'], rageL: ['skill2', 'skill1'],
    mv: { attack1: { an: 'attack1', k: 'front', ev: [5], cx: 1.6, r: 1.5, m: 1.3, kb: 1.0, fx: ['fk_hammer', 'impact'], pal: 'steel', sh: 6 },
      attack2: { an: 'attack2', k: 'front', ev: [4], cx: 1.4, r: 1.9, m: 1.1, kb: 0.8, fx: ['fk_sweep', 'slash'], pal: 'steel' },
      skill1: { an: 'skill1', k: 'self', ev: [3, 9], r: 2.4, m: 0.9, kb: 1.0, fx: ['spin_gust', 'impact'], pal: 'steel', sh: 5, n: '四臂旋轉', a: '離開紅圈' },
      skill2: { an: 'skill2', k: 'lane', ev: [4, 6, 8, 10], L: 4.6, w: 1.0, m: 0.6, fx: ['fire_wave', 'heat_wave'], pal: 'fire', n: '開爐噴火', a: '往上下閃開' },
      skill3: { an: 'skill3', k: 'grab', ev: [6, 7, 8], cx: 2.6, m: 0.9, fx: ['impact', 'coil_pressure'], pal: 'steel', n: '鎖鏈抓人', a: '別站在牠正前方' },
      enrage: { an: 'enrage', k: 'self', ev: [5], r: 3.0, m: 1.0, kb: 1.6, fx: ['blast', 'fire_burst'], pal: 'fire', sh: 9, n: '外殼炸開', a: '離開紅圈' } } });
  /* r3.802.0：克洛諾斯強化：斜劈收割改成整排橫掃（很長很寬，只能往上下閃）、鎖鏈甩打接收割、新招「時間回溯」（撐 3 秒，沒打斷就回血）、日晷破裂兩圈地裂；帶泰坦眷屬護衛 */
  mkBoss('kronos', { pre: 'kr', name: '克洛諾斯', size: 3.6, pal: 'dark', sub: '泰坦之王', near: 2.8, bust: 'bust_kronos', hpK: 40, atkK: 2.4, rageTip: '日晷碎了——時間停住和回溯會更頻繁，回溯時一定要打斷他',
    escort: { t: ['sz_titan_fist', 'sz_titan_shield'], n: 2, every: 20, cap: 4, fx: 'dark_wave' },
    close: ['attack1', 'attack2', 'skill2', 'skill3'], far: ['attack2', 'skill1', 'skill3', 'skill4'], rageL: ['skill1', 'enrage', 'skill4'],
    mv: { attack1: { an: 'attack1', k: 'front', ev: [5], cx: 1.8, r: 2.0, m: 1.3, kb: 1.2, fx: ['slash', 'dark_wave'], pal: 'dark', gx: (e, m, k) => { if (B.slashFx) B.slashFx(m.cx, e.y - k * 0.7, k * 2.8, e.face, PAL.dark, 'SL2', 0.2); XF.crackLine(e.x, e.y, m.cx + e.face * k, e.y, k, PAL.dark, 3); } },
      attack2: { an: 'attack2', k: 'lane', ev: [4], L: 6.0, w: 0.8, m: 1.1, kb: 0.8, fx: ['gd_shadow_bind', 'impact'], pal: 'dark', n: '鎖鏈甩打', a: '往上下閃開', then: 'skill3', gx: (e, m, k) => { const g = GXo(); if (g) g.line(e.x, e.y - k * 0.5, m.x1, e.y - k * 0.4, { P: PAL.dark }); XF.crackLine(e.x, e.y, m.x1, e.y, k, PAL.dark, 4); } },
      skill1: { an: 'skill1', k: 'aim', ev: [4, 7, 10], r: 1.8, m: 0.8, fx: ['gd_rune', 'reverse_curse'], pal: 'dark', sh: 6, n: '時間停住', a: '離開腳下的圈', gx: (e, m, k, j) => { const p = m.P[j]; if (p) XF.ring(e, p[0], p[1], 1.8, PAL.dark); } },
      skill2: { an: 'skill2', k: 'grab', ev: [6, 8, 9], cx: 2.0, m: 1.3, fx: ['drain', 'impact'], pal: 'dark', n: '吞噬', a: '別站在他手邊' },
      skill3: { an: 'skill3', k: 'lane', ev: [6], L: 10, w: 1.7, m: 1.7, kb: 1.6, up: 0.8, fx: ['dark_wave', 'slash'], pal: 'dark', sh: 12, n: '收割', a: '整排都會砍到——往上或往下閃', gx: (e, m, k) => { if (B.slashFx) for (let i = 1; i <= 2; i++) setTimeout(() => B.slashFx(e.x + e.face * k * (i * 3 - 0.8), e.y - k * 0.6, k * 3.4, e.face, PAL.dark, i % 2 ? 'SL1' : 'SL2', 0.15), i * 70); XF.crackLine(e.x, e.y, m.x1, e.y, k * 1.3, PAL.dark, 6); } },
      skill4: { an: 'roar', k: 'rewind', ev: [3, 11], hold: 3.2, m: 0, fx: ['reverse_curse'], pal: 'dark', n: '時間回溯', a: '快打斷他——不然傷口會倒回去' },
      enrage: { an: 'enrage', k: 'rings', ev: [6, 9, 12], R: [1.8, 3.2, 4.6], m: 1.0, kb: 1.6, up: 0.8, fx: ['dark_wave', 'stomp_wave'], pal: 'dark', sh: 10, n: '日晷破裂', a: '地裂一圈一圈往外——等它過去', gx: (e, m, k, j) => { XF.ring(e, m.cx, m.cy, m.c.R[j], PAL.dark); if (!j) { const g = GXo(); if (g) g.darken(0.3, S(2.5)); } } } } });
  mkBoss('hyperion', { pre: 'hp', name: '許珀里翁', size: 3.0, pal: 'holy', sub: '泰坦・日之神', near: 2.6, bust: 'bust_hyperion', rageTip: '日輪狂暴——光矛和落日會連著來',
    close: ['attack1', 'attack2', 'skill3'], far: ['skill1', 'skill2', 'skill3', 'skill4'], rageL: ['skill2', 'enrage', 'skill4'],
    escort: { t: ['sz_titan_sling', 'sz_titan_fist'], n: 2, every: 22, cap: 4, fx: 'holy_glint' }, hpK: 34, atkK: 2.3,
    mv: { attack1: { an: 'attack1', k: 'lane', ev: [5], L: 4.6, w: 0.7, m: 1.3, kb: 1.0, fx: ['holy_strike', 'holy_trail'], pal: 'holy', then: 'attack2', gx: (e, m, k) => { if (B.thrustFx) B.thrustFx((e.x + m.x1) / 2, e.y - k * 0.6, k * 3, e.face, PAL.holy); XF.crackLine(e.x, e.y, m.x1, e.y, k, PAL.holy, 3); } },
      attack2: { an: 'attack2', k: 'front', ev: [4], cx: 1.5, r: 1.9, m: 1.1, kb: 1.0, fx: ['slash', 'holy_glint'], pal: 'holy', gx: (e, m, k) => { if (B.slashFx) B.slashFx(m.cx, e.y - k * 0.7, k * 2.4, e.face, PAL.holy, 'SL1'); } },
      skill1: { an: 'skill1', k: 'aim', ev: [3, 7, 11], r: 1.1, m: 0.9, fx: ['holy_strike', 'holy_burst'], pal: 'holy', n: '光矛三連投', a: '一直移動，別停下', gx: (e, m, k, j) => { const p = m.P[j]; if (p) XF.bolt(p[0], p[1], 0.9, PAL.holy); } },
      skill2: { an: 'skill2', k: 'aim', ev: [8], r: 2.4, m: 1.7, up: 1.2, fx: ['fire_burst', 'heat_wave'], pal: 'fire', sh: 12, n: '日輪落下', a: '離開腳下的大圈', gx: (e, m, k) => { const p = m.P[0]; if (!p) return; XF.ring(e, p[0], p[1], 2.4, PAL.fire); XF.burn(e, [p, [p[0] - k * 1.2, p[1]], [p[0] + k * 1.2, p[1]]], 1.0, S(3), PAL.fire); const g = GXo(); if (g) g.flash(0.2, '255,220,150'); } },
      skill3: { an: 'skill3', k: 'dash', ev: [3, 4, 8], L: 8, w: 0.9, m: 1.4, kb: 1.6, fx: ['stomp', 'holy_trail'], pal: 'holy', sh: 8, n: '衝鋒', a: '往側邊閃開，地上會燒', gx: (e, m, k, j) => { if (j === m.E.length - 1) { const pts = []; for (let i = 0; i <= 4; i++) pts.push([m.sx + (m.ex - m.sx) * i / 4, m.sy + (m.ey - m.sy) * i / 4]); XF.burn(e, pts, 0.8, S(3), PAL.holy, 'holy_strike'); } } },
      skill4: { an: 'roar', k: 'sunset', ev: [4], hold: 5.5, m: 0, fx: ['holy_burst'], pal: 'holy', n: '日落', a: '天黑了——躲進光圈裡' },
      enrage: { an: 'enrage', k: 'self', ev: [5], r: 3.6, m: 1.2, kb: 1.8, up: 1.0, fx: ['holy_burst', 'fire_wave'], pal: 'holy', sh: 10, n: '日輪爆發', a: '離開紅圈', gx: (e, m, k) => { XF.ring(e, e.x, e.y, 3.6, PAL.holy); for (let i = 0; i < 4; i++) setTimeout(() => efx(e, 'holy_strike', e.x + Math.cos(i * 1.57) * k * 2.6, e.y + Math.sin(i * 1.57) * k * 1.2, { g: 1 }, 50), i * 90); } } } });
  mkBoss('iapetus', { pre: 'ia', name: '伊阿珀托斯', size: 3.0, pal: 'earth', sub: '泰坦・槍之神', near: 2.6, bust: 'bust_iapetus', rageTip: '大地翻起——岩刺會整排冒出來，往側邊閃',
    close: ['attack1', 'attack2', 'skill3'], far: ['skill1', 'skill2', 'skill1'], rageL: ['skill3', 'enrage'],
    escort: { t: ['sz_titan_shield', 'sz_titan_fist'], n: 2, every: 22, cap: 4, fx: 'drop_dust' }, hpK: 34, atkK: 2.3,
    mv: { attack1: { an: 'attack1', k: 'lane', ev: [5], L: 4.6, w: 0.7, m: 1.3, kb: 1.0, fx: ['fk_thrust', 'impact'], pal: 'steel', then: 'attack2', gx: (e, m, k) => { if (B.thrustFx) B.thrustFx((e.x + m.x1) / 2, e.y - k * 0.6, k * 3, e.face, PAL.steel); XF.crackLine(e.x, e.y, m.x1, e.y, k, P.earth, 3); } },
      attack2: { an: 'attack2', k: 'front', ev: [4], cx: 1.5, r: 2.0, m: 1.1, kb: 1.2, fx: ['fk_sweep', 'slash'], pal: 'steel', gx: (e, m, k) => { if (B.slashFx) B.slashFx(m.cx, e.y - k * 0.6, k * 2.6, e.face, PAL.steel, 'SL2'); } },
      skill1: { an: 'skill1', k: 'lane', ev: [5, 9], L: 8, w: 0.9, m: 1.3, up: 1.0, fx: ['stone_crack', 'eruption'], pal: 'earth', sh: 9, n: '插地裂岩', a: '往上下閃開，岩刺會冒兩次', gx: (e, m, k, j) => { XF.crackLine(e.x, e.y, m.x1, e.y, k * 1.2, P.earth, 6); for (let i = 1; i <= 4; i++) efx(e, j ? 'eruption' : 'stone_crack', e.x + e.face * k * i * 1.8, e.y, { g: 1 }, 50); } },
      skill2: { an: 'skill2', k: 'aim', ev: [4, 6, 8], r: 1.3, m: 1.2, kb: 1.0, fx: ['fk_thrust', 'stone_crack'], pal: 'steel', sh: 7, n: '投槍', a: '三支槍連著落下——一直移動', gx: (e, m, k, j) => { const p = m.P[j]; if (p) { XF.pillar(e, p[0], p[1], k, P.earth, 'stone_crack'); if (B.thrustFx) B.thrustFx(p[0], p[1] - k * 0.8, k * 2, 1, PAL.steel); } } },
      skill3: { an: 'skill3', k: 'rings', ev: [5, 8, 11], R: [1.6, 3.0, 4.4], m: 1.2, up: 1.2, fx: ['eruption', 'stomp_wave'], pal: 'earth', sh: 10, n: '大地翻起', a: '一圈一圈往外翻——等圈過去再貼上去', gx: (e, m, k, j) => { XF.ring(e, m.cx, m.cy, m.c.R[j], P.earth); for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + j; XF.pillarL(e, m.cx + Math.cos(a) * k * m.c.R[j], m.cy + Math.sin(a) * k * m.c.R[j] * 0.5, k, P.earth, 'eruption', i * 2); } } },
      enrage: { an: 'enrage', k: 'self', ev: [5], r: 3.2, m: 1.0, kb: 2.0, up: 1.0, fx: ['roar', 'stone_crack'], pal: 'earth', sh: 10, n: '泰坦怒吼', a: '離開紅圈', gx: (e, m, k) => { XF.ring(e, e.x, e.y, 3.2, P.earth); if (B.roarFx) B.roarFx(e, P.earth, e.face); } } } });
  /* 牛魔王（人形）：交接沒有 enrage 段 → 狂暴後追加連擊與火場；變身成大白牛（transform）留到火焰山劇情接 */
  mkBoss('niumo', { pre: 'nm', name: '牛魔王', size: 2.6, pal: 'fire', sub: '平天大聖', near: 2.2, bust: 'bust_niumo', hpK: 24, rageTip: '混鐵棍連擊——三下打完才能貼上去',
    next: { id: 'niumo_bull', at: 0.5, an: 'transform', f: 12, fx: ['fire_burst', 'heat_wave'], tip: '現出原形' },   /* r3.769.1：半血變身成大白牛（同一場，血量補滿成第二條） */
    close: ['attack1', 'attack2', 'skill1'], far: ['skill2', 'skill3', 'skill2'], rageL: ['skill1', 'skill3'],
    mv: { attack1: { an: 'attack1', k: 'front', ev: [5], cx: 1.4, r: 1.8, m: 1.2, kb: 1.0, fx: ['club_sweep', 'slash'], pal: 'steel' },
      attack2: { an: 'attack2', k: 'front', ev: [6], cx: 1.5, r: 1.6, m: 1.4, up: 1.0, fx: ['stomp', 'stone_crack'], pal: 'earth', sh: 7 },
      skill1: { an: 'skill1', k: 'front', ev: [3, 7, 12], cx: 1.4, r: 1.7, m: 0.7, kb: 0.6, fx: ['club_sweep', 'impact'], pal: 'steel', n: '混鐵棍連擊', a: '退開，等三下打完' },
      skill2: { an: 'skill2', k: 'lane', ev: [5, 7, 9], L: 5.0, w: 1.0, m: 0.6, fx: ['fire_wave', 'firebreath'], pal: 'fire', n: '噴火', a: '往上下閃開' },
      skill3: { an: 'skill3', k: 'aim', ev: [6], r: 1.6, m: 1.3, kb: 0.8, fx: ['drop_dust', 'eruption'], pal: 'earth', sh: 8, n: '落石', a: '離開腳下的圈' } } });
  mkBoss('niumo_bull', { pre: 'nb', name: '大白牛', size: 3.6, pal: 'fire', sub: '牛魔王・真身', near: 3.0, bust: 'bust_niumo_bull', hpK: 28, introAn: 'stomp', rageTip: '火場——整片地都在燒，看準空檔衝過去',
    close: ['stomp', 'horn_toss', 'fire_breath'], far: ['charge', 'fire_breath', 'charge'], rageL: ['enrage', 'charge'],
    mv: { stomp: { an: 'stomp', k: 'self', ev: [7], r: 3.2, m: 1.4, up: 1.0, fx: ['stomp', 'stomp_wave'], pal: 'earth', sh: 10, n: '踏地', a: '離開紅圈' },
      horn_toss: { an: 'horn_toss', k: 'front', ev: [6], cx: 1.8, r: 1.7, m: 1.3, up: 1.6, fx: ['impact', 'shoulder_impact'], pal: 'steel', sh: 6 },
      fire_breath: { an: 'fire_breath', k: 'lane', ev: [5, 7, 9, 11], L: 5.5, w: 1.2, m: 0.6, fx: ['firebreath', 'fire_wave'], pal: 'fire', n: '噴火', a: '往上下閃開' },
      charge: { an: 'charge', k: 'dash', ev: [0, 7], L: 7.5, w: 1.1, m: 1.6, kb: 2.0, fx: ['rush_dust', 'stomp'], pal: 'earth', sh: 8, n: '衝撞', a: '往側邊閃開' },
      enrage: { an: 'enrage', k: 'self', ev: [5, 10], r: 4.0, m: 0.9, kb: 1.2, fx: ['fire_burst', 'heat_wave'], pal: 'fire', sh: 10, n: '火場', a: '離開紅圈' } } });
  /* 撒旦：白羽（第一階段）／黑羽（第二、三階段＝審判）兩套圖；階段切換留到深淵劇情接，這裡先各自登記 */
  mkBoss('satan', { pre: 'st', name: '撒旦', size: 3.6, pal: 'holy', sub: '白羽', near: 2.8, bust: 'bust_satan', hpK: 28, rageAn: 'phase_shift', rageAt: 11, rageWord: '　羽色轉黑', rageTip: '翅膀燒黑了——羽刃會更密',
    next: { id: 'satan_fallen', at: 0.5, an: 'phase_shift', f: 12, fx: ['dark_wave', 'blast'], tip: '羽色轉黑' },   /* r3.769.1：三階段＝白羽 → 黑羽（半血換圖）→ 黑羽半血後加「審判」 */
    close: ['attack1', 'attack2', 'skill1'], far: ['skill1', 'skill1', 'attack2'], rageL: ['skill1'],
    mv: { attack1: { an: 'attack1', k: 'front', ev: [6], cx: 1.6, r: 1.8, m: 1.3, kb: 0.8, fx: ['slash', 'holy_glint'], pal: 'holy' },
      attack2: { an: 'attack2', k: 'front', ev: [7], cx: 1.6, r: 2.2, m: 1.1, kb: 1.6, fx: ['wing_gust', 'holy_burst'], pal: 'holy', sh: 6 },
      skill1: { an: 'skill1', k: 'aim', ev: [4, 7, 10], r: 1.0, m: 0.8, fx: ['holy_strike', 'holy_glint'], pal: 'holy', n: '羽刃', a: '一直移動，別停下' } } });
  mkBoss('satan_fallen', { pre: 'sf', name: '撒旦', size: 3.6, pal: 'dark', sub: '黑羽', near: 2.8, bust: 'bust_satan_fallen', hpK: 30, rageTip: '審判——貼到他身邊（綠圈內）才躲得掉',
    close: ['attack1', 'attack2', 'skill2'], far: ['skill2', 'skill3', 'skill3'], rageL: ['skill4', 'enrage'],
    mv: { attack1: { an: 'attack1', k: 'front', ev: [6], cx: 1.6, r: 1.8, m: 1.4, kb: 0.8, fx: ['slash', 'dark_wave'], pal: 'dark' },
      attack2: { an: 'attack2', k: 'front', ev: [7], cx: 1.6, r: 2.2, m: 1.2, kb: 1.6, fx: ['wing_gust', 'dark_wave'], pal: 'dark', sh: 6 },
      skill2: { an: 'skill2', k: 'aim', ev: [5, 7], r: 1.4, m: 1.0, fx: ['dark_wave', 'gd_shadow_bind'], pal: 'dark', n: '深淵之門', a: '一直移動，別停下' },
      skill3: { an: 'skill3', k: 'aim', ev: [11], r: 2.6, m: 1.8, kb: 1.4, fx: ['blast', 'dark_wave'], pal: 'dark', sh: 10, n: '黑日', a: '離開腳下的大圈' },
      skill4: { an: 'skill4', k: 'ring', ev: [3, 9], r: 6.0, safe: 1.8, m: 1.6, fx: ['holy_burst', 'dark_wave'], pal: 'dark', sh: 12, n: '審判', a: '貼到他身邊（綠圈內）' },
      enrage: { an: 'enrage', k: 'self', ev: [5], r: 3.4, m: 1.0, kb: 1.8, fx: ['roar', 'dark_wave'], pal: 'dark', sh: 9, n: '墮天怒吼', a: '離開紅圈' } } });
  /* 器冢十大神器化身：半血覺醒（phase_shift），之後追加覺醒絕招 skill4；神器顯現圖已畫進出招格 */
  const AV = (id, name, sub, size, pal, rageTip, mv, o2) => mkBoss('av_' + id, Object.assign({ pre: 'av', name, sub, size, pal, near: 2.4, bust: 'bust_av_' + id, hpK: 24, rageAn: 'phase_shift', rageAt: 7, rageWord: '　覺醒', rageTip,
    close: ['attack1', 'attack2', 'skill3'], far: ['skill1', 'skill2', 'skill1'], rageL: ['skill4'],
    onRage: e => { efx(e, 'holy_burst', e.x, e.y, { g: 1 }, 60); }, mv: Object.assign({
      attack1: { an: 'attack1', k: 'front', ev: [5], cx: 1.4, r: 1.5, m: 1.2, kb: 0.8, fx: ['impact', 'slash'], pal },
      attack2: { an: 'attack2', k: 'front', ev: [5], cx: 1.3, r: 1.8, m: 1.1, kb: 1.0, fx: ['slash', 'impact'], pal } }, mv) }, o2 || {}));
  AV('kongtong', '印龍君', '崆峒印', 2.5, 'jade', '五印齊落——腳下的圈會接連蓋下來', {
    skill1: { an: 'skill1', k: 'aim', ev: [6], r: 1.4, m: 1.4, up: 0.8, fx: ['stomp', 'gd_rune'], pal: 'jade', sh: 7, n: '落印', a: '離開腳下的圈' },
    skill2: { an: 'skill2', k: 'lane', ev: [6], L: 5.5, w: 1.0, m: 1.3, kb: 1.2, fx: ['water_jet', 'waterspout'], pal: 'water', n: '龍息', a: '往上下閃開' },
    skill3: { an: 'skill3', k: 'front', ev: [5], cx: 1.4, r: 1.7, m: 1.3, kb: 1.4, fx: ['impact', 'stomp_wave'], pal: 'jade' },
    skill4: { an: 'skill4', k: 'aim', ev: [8], r: 2.4, m: 1.8, up: 1.0, fx: ['stomp_wave', 'gd_rune', 'stone_crack'], pal: 'jade', sh: 12, n: '鎮山五印', a: '離開腳下的大圈' } });
  AV('shennong', '百草仙姑', '神農鼎', 2.6, 'poison', '藥鼎沸騰——毒霧會留在地上，別站在綠煙裡', {
    skill1: { an: 'skill1', k: 'self', ev: [6], r: 3.0, m: 0.8, fx: ['rot_mist', 'poison_pool'], pal: 'poison', n: '毒霧', a: '離開紅圈' },
    skill2: { an: 'skill2', k: 'aim', ev: [8], r: 1.3, m: 1.1, fx: ['bamboo_spikes', 'regrowth'], pal: 'poison', n: '藤蔓', a: '離開腳下的圈' },
    skill3: { an: 'skill3', k: 'aim', ev: [7], r: 1.6, m: 1.5, up: 1.0, fx: ['stomp', 'toad_venom'], pal: 'poison', sh: 8, n: '鼎落', a: '離開腳下的圈' },
    skill4: { an: 'skill4', k: 'self', ev: [8], r: 4.0, m: 1.2, fx: ['shrine_heal', 'rot_mist'], pal: 'poison', sh: 6, n: '百草煉藥', a: '離開紅圈' } });
  AV('fuxi', '忘弦樂君', '伏羲琴', 2.6, 'wind', '心曲——琴聲一響就退出圈外', {
    skill1: { an: 'skill1', k: 'lane', ev: [4], L: 5.5, w: 1.1, m: 1.1, kb: 1.4, fx: ['silence_cry', 'spin_gust'], pal: 'wind', n: '音波', a: '往上下閃開' },
    skill2: { an: 'skill2', k: 'aim', ev: [6], r: 1.5, m: 1.0, fx: ['hair_snare', 'gd_rune'], pal: 'wind', n: '弦網', a: '離開腳下的圈' },
    skill3: { an: 'skill3', k: 'self', ev: [5], r: 3.2, m: 1.2, kb: 1.6, fx: ['gd_rune', 'whirlwind'], pal: 'wind', sh: 6, n: '八卦和弦', a: '離開紅圈' },
    skill4: { an: 'skill4', k: 'ring', ev: [3, 6], r: 5.5, safe: 1.6, m: 1.5, fx: ['wail', 'spin_gust'], pal: 'wind', sh: 8, n: '心曲', a: '貼到樂君身邊（綠圈內）' } });
  AV('nuwa', '補天神女', '女媧石', 2.6, 'holy', '補天——五色石會整片落下', {
    skill1: { an: 'skill1', k: 'aim', ev: [6], r: 1.3, m: 1.2, up: 0.8, fx: ['drop_dust', 'holy_burst'], pal: 'holy', sh: 6, n: '天石', a: '離開腳下的圈' },
    skill2: { an: 'skill2', k: 'lane', ev: [8], L: 6.0, w: 0.8, m: 1.4, kb: 1.0, fx: ['holy_trail', 'holy_strike'], pal: 'holy', n: '五色光', a: '往上下閃開' },
    skill3: { an: 'skill3', k: 'front', ev: [7], cx: 1.6, r: 1.8, m: 1.0, kb: 2.0, fx: ['stone_skin', 'stomp_wave'], pal: 'earth', n: '石壁', a: '退開' },
    skill4: { an: 'skill4', k: 'aim', ev: [8], r: 2.6, m: 1.8, up: 1.0, fx: ['holy_burst', 'drop_dust', 'stone_crack'], pal: 'holy', sh: 12, n: '補天', a: '離開腳下的大圈' } });
  AV('kunlun', '鏡中人', '崑崙鏡', 2.6, 'water', '時光倒轉——他會回到幾秒前的位置', {
    skill1: { an: 'skill1', k: 'lane', ev: [4], L: 5.5, w: 0.8, m: 1.2, kb: 1.0, fx: ['holy_glint', 'cross_cut'], pal: 'water', n: '鏡刃', a: '往上下閃開' },
    skill2: { an: 'skill2', k: 'swap', ev: [6, 9], r: 1.8, m: 1.2, kb: 1.2, fx: ['chaos_swap', 'holy_glint'], pal: 'water', n: '鏡步', a: '換位後立刻跑開' },
    skill3: { an: 'skill3', k: 'self', ev: [7], r: 3.0, m: 1.3, kb: 1.4, fx: ['shield_contact', 'blast'], pal: 'water', sh: 8, n: '鏡碎', a: '離開紅圈' },
    skill4: { an: 'skill4', k: 'swap', ev: [6, 10], r: 2.6, m: 1.5, kb: 1.6, fx: ['reverse_curse', 'chaos_swap'], pal: 'water', sh: 8, n: '時光倒轉', a: '換位後立刻跑開' } });
  AV('lianyao', '化妖仙翁', '煉妖壺', 2.6, 'dark', '煉妖界——會一直把你往壺口吸', {
    skill1: { an: 'skill1', k: 'pull', ev: [4, 8], pw: 1.0, m: 1.3, kb: 1.4, fx: ['inward_vortex', 'impact'], pal: 'dark', n: '吸入', a: '往反方向跑' },
    skill2: { an: 'skill2', k: 'aim', ev: [6], r: 1.4, m: 1.1, fx: ['grudge_fire', 'dark_wave'], pal: 'dark', n: '吐妖', a: '離開腳下的圈' },
    skill3: { an: 'skill3', k: 'dash', ev: [3, 5, 9], L: 6, w: 1.0, m: 1.4, kb: 1.6, fx: ['rush_dust', 'impact'], pal: 'earth', sh: 7, n: '滾壺', a: '往側邊閃開' },
    skill4: { an: 'skill4', k: 'pull', ev: [4, 8], pw: 1.4, m: 1.6, kb: 1.8, fx: ['inward_vortex', 'dark_wave'], pal: 'dark', sh: 8, n: '煉妖界', a: '往反方向跑' } });
  AV('haotian', '七曜神將', '昊天塔', 2.6, 'holy', '星印——七曜的光會落在你身邊', {
    skill1: { an: 'skill1', k: 'aim', ev: [6], r: 1.6, m: 1.6, up: 1.0, fx: ['stomp', 'stone_crack'], pal: 'earth', sh: 9, n: '塔落', a: '離開腳下的圈' },
    skill2: { an: 'skill2', k: 'lane', ev: [6], L: 5.5, w: 0.8, m: 1.2, kb: 1.0, fx: ['cross_cut', 'holy_glint'], pal: 'holy', n: '簷刃', a: '往上下閃開' },
    skill3: { an: 'skill3', k: 'aim', ev: [7], r: 1.2, m: 1.0, fx: ['holy_strike', 'holy_burst'], pal: 'holy', n: '星珠', a: '離開腳下的圈' },
    skill4: { an: 'skill4', k: 'aim', ev: [8], r: 2.6, m: 1.8, up: 1.0, fx: ['holy_burst', 'lightning_strike'], pal: 'holy', sh: 12, n: '七曜星印', a: '離開腳下的大圈' } });
  AV('donghuang', '東皇神女', '東皇鐘', 2.6, 'steel', '吞天——鐘聲一圈一圈往外擴，貼近她才安全', {
    skill1: { an: 'skill1', k: 'self', ev: [4], r: 3.2, m: 1.1, kb: 2.0, fx: ['stomp_wave', 'silence_cry'], pal: 'steel', sh: 7, n: '鐘波', a: '離開紅圈' },
    skill2: { an: 'skill2', k: 'self', ev: [6], r: 1.6, m: 0.8, kb: 2.4, fx: ['protective_ward', 'shield_contact'], pal: 'steel', n: '鐘罩', a: '退開' },
    skill3: { an: 'skill3', k: 'dash', ev: [3, 5, 9], L: 6, w: 1.0, m: 1.4, kb: 1.8, fx: ['shield_rush', 'stomp'], pal: 'steel', sh: 7, n: '撞鐘', a: '往側邊閃開' },
    skill4: { an: 'skill4', k: 'ring', ev: [3, 8], r: 6.0, safe: 1.6, m: 1.7, fx: ['stomp_wave', 'blast'], pal: 'steel', sh: 12, n: '吞天', a: '貼到她身邊（綠圈內）' } });
  AV('pangu', '開天戰神', '盤古斧', 2.8, 'earth', '裂地——整條地面會從他腳下劈開', {
    skill1: { an: 'skill1', k: 'lane', ev: [6], L: 5.5, w: 1.1, m: 1.6, kb: 1.4, fx: ['fk_chop', 'stone_crack'], pal: 'earth', sh: 9, n: '開天', a: '往上下閃開' },
    skill2: { an: 'skill2', k: 'self', ev: [6], r: 3.0, m: 0.9, fx: ['leaf_smoke', 'dark_wave'], pal: 'dark', n: '混沌霧', a: '離開紅圈' },
    skill3: { an: 'skill3', k: 'aim', ev: [5], r: 1.4, m: 1.3, kb: 1.0, fx: ['spin_gust', 'fk_sweep'], pal: 'steel', n: '飛斧', a: '離開腳下的圈' },
    skill4: { an: 'skill4', k: 'lane', ev: [8], L: 8.0, w: 1.4, m: 2.0, up: 1.2, fx: ['eruption', 'stone_crack', 'stomp_wave'], pal: 'earth', sh: 14, n: '裂地', a: '往上下閃開' } });
  AV('xuanyuan', '軒轅劍君', '軒轅劍', 2.0, 'holy', '日月分身——月劍分身會從另一邊同時出手', {
    attack1: { an: 'attack1', k: 'front', ev: [3, 6, 9], cx: 1.2, r: 1.4, m: 0.6, kb: 0.4, fx: ['slash', 'cross_cut'], pal: 'holy', n: '三段連斬', a: '退開，等三刀砍完' },
    attack2: { an: 'attack2', k: 'dash', ev: [3, 5, 7], L: 5, w: 0.8, m: 1.2, kb: 1.0, fx: ['lightning_dash', 'slash'], pal: 'holy', n: '突進', a: '往側邊閃開' },
    skill1: { an: 'skill1', k: 'dash', ev: [2, 4, 8], L: 6, w: 0.8, m: 1.3, kb: 1.2, fx: ['holy_trail', 'cross_cut'], pal: 'holy', n: '穿步', a: '往側邊閃開' },
    skill2: { an: 'skill2', k: 'lane', ev: [6], L: 6.0, w: 0.9, m: 1.4, kb: 1.2, fx: ['holy_trail', 'holy_strike'], pal: 'holy', n: '劍氣', a: '往上下閃開' },
    skill3: { an: 'skill3', k: 'front', ev: [5], cx: 1.5, r: 2.2, m: 1.3, kb: 1.6, fx: ['blade_dance', 'slash'], pal: 'holy', sh: 6 },
    skill4: { an: 'skill4', k: 'swap', ev: [6, 9], r: 2.4, m: 1.7, kb: 1.6, fx: ['holy_glint', 'cross_cut'], pal: 'holy', sh: 9, n: '日月分身', a: '換位後立刻跑開' } }, { near: 2.0 });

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
  mkBoss('luo_duel', { pre: 'ld', name: '洛千機', sub: '切磋', size: 1.0, pal: 'blood', near: 1.6, bust: 'bust_luo_qianji', hpK: 6, atkK: 0.9, duel: 0.3, introAn: 'roar',
    close: ['attack1', 'attack2', 'attack3', 'skill2'], far: ['skill1', 'skill3', 'attack3'],
    mv: { attack1: { an: 'atk1', k: 'front', ev: [4], cx: 1.0, r: 1.0, m: 0.8, fx: 'slash', pal: 'blood' },
      attack2: { an: 'atk2', k: 'front', ev: [4], cx: 1.0, r: 1.1, m: 0.8, kb: 0.4, fx: 'slash', pal: 'blood' },
      attack3: { an: 'atk3', k: 'lane', ev: [6], L: 2.6, w: 0.5, m: 1.0, kb: 0.8, fx: ['fk_thrust', 'impact'], pal: 'steel' },
      skill1: { an: 'skill1', k: 'lane', ev: [6], L: 3.6, w: 0.6, m: 1.1, kb: 1.0, fx: ['fk_thrust', 'fire_burst'], pal: 'fire', n: '龍頭突刺', a: '往上下閃開' },
      skill2: { an: 'skill2', k: 'self', ev: [5, 7, 8], r: 1.6, m: 0.5, kb: 0.4, fx: ['spin_gust', 'slash'], pal: 'blood', n: '紅纓連掃', a: '退開' },
      skill3: { an: 'skill3', k: 'aim', ev: [9], r: 1.0, m: 1.2, up: 0.8, fx: ['stomp', 'fire_burst'], pal: 'fire', n: '落槍', a: '離開腳下的圈' } } });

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
})();
