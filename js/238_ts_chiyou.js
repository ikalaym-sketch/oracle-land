/* ==========================================================================
 * 檔案    : js/238_ts_chiyou.js
 * 版本    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.624  (2026-12-10)　赫拉斯瓦爾格、希格倫、赫爾與加姆、蚩尤、八岐各頭吐息：補招式特效
 * 舊版    : r3.596.0  (2026-12-09)　修正：汐音補血改補血量最低者、拿掉綠線；白丸結界跟著主角；大型怪特效與招式範圍依體型；頭目也送回地圖中間；任務地圖戰鬥中不能返回；跳章誤觸結局旗標（城變重建期）；拿掉頭目硬邊影子；夥伴走跑大小校正；遠處妖怪會察覺並尋路過來；妖怪改以距離選目標
 * 說明    : 一段（霧戰）：全場大霧，只看得見主角身邊一圈。蚩尤在霧裡移形換位，從四面丟兵器（戟直線、斧高拋、刀輪低空彎飛），
 *              或突襲（霧裡先亮一對紅眼，接著現身雙戟連斬）。霧中另有 3 個「兄弟」影子，打了只會散成霧、過一下又聚回來，只有真身會受傷。
 *              指南車：石座上的人偶手臂永遠指著真身；主角頭上也有小手臂指路。走到指南車旁，霧變淡 5 秒。
 *           二段（60%）：霧散一半、兄弟消失；蚩尤現身近戰：雙戟連斬、牛角衝撞、召風雨（橫向暴雨：視線變暗、被風往右推）。
 *           三段（30%）：風伯雨師大暴雨不停；旱魃出現（一般敵人，熱浪會燙到主角）。打倒旱魃：停雨 8 秒 → 8～12 秒小雨漸強 → 12 秒起暴雨＋旱魃再出現，每次擊退都重跑。
 *           戰敗：跪倒大笑、化成銅鏽，霧散。
 *           第 6 場（進霧、開打前台詞）、第 7 場（石壘上的宗助國亡魂，說完化成光）→ 守濱之鐙（飾品，隨等級成長）。
 *           指南車本體與零件的圖還沒到：石座用程式畫，手臂沿用 B9 的八方向圖；圖到再換。
 * 素材    : a/p/b_ts_chiyou_*.webp（bosses.json：cy_＝本體、cy_fx_thrown_ji／axe、cy_fx_blade_wheel）、a/ts/fog_*、storm_*、eyes、arm_*
 * 依賴    : 26_boss、237_ts_story（G.TS、章節）、100_meibutsu（名物：守濱之鐙）、53_quest、221_warnfx
 * ========================================================================== */
'use strict';
(function () {
  const B = G.BOSS; if (!B || !B.api) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM, F = () => G.SAVE.data.flags;
  const { play, sc, lane, circle, inCircle, hit, S, sgn, begin, TK, HH } = B.api, rndA = B.api.rnd;
  const UK = 'b_ts_chiyou', U = () => A.get(UK), R = enc => enc.units[0];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const CL = n => { const u = U(); return u && u.act['cy_' + n]; };
  const msT = (n, fi) => { const c = CL(n); if (!c) return 30; let ms = 0; for (let i = 0; i < fi && i < c.f.length; i++) ms += c.f[i][6]; return Math.max(1, Math.round(ms / TK)); };
  const durT = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; };
  const evT = (n, j) => { const c = CL(n); return c ? msT(n, (c.evs || [c.ef])[j || 0]) : 30; };
  const say = (t, who) => G.DLG.start([{ who: who || '蚩尤', text: t }]);
  const CHARIOT = [330, 585], ARENA = [900, 640];
  const IMG = {}; const img = n => { let im = IMG[n]; if (!im) { im = IMG[n] = new Image(); im.src = 'a/ts/' + n + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  const preload = () => { for (const n of ['eyes', 'heat', 'chariot_idle', 'chariot_glow'].concat(['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'].map(d => 'arm_' + d), [0, 1, 2, 3, 4, 5, 6, 7].map(i => 'fog_' + i), [0, 1, 2, 3, 4, 5, 6, 7].map(i => 'storm_' + i))) img(n); };
  const relP = (e, n) => { const c = CL(n), r = c && c.rel, s = sc(e); return r ? [e.x + r[0] * s * e.face, e.y + r[1] * s] : [e.x + e.face * HH(), e.y - HH()]; };
  const fakes = () => G.E.filter(o => o.cyFake && !o.gone);

  /* ---------- 兄弟影子：放進 G.E（打得到），動作跟真身同步；被打散成霧，4 秒後在別處聚回 ---------- */
  function mkFake(enc, i) { const e = R(enc); const o = { type: e.type, bb: 1, enc, D: e.D, actor: 'cy', name: '蚩尤', unit: UK, size: e.size, vh: e.vh, ratio: e.ratio, x: e.x, y: e.y, lv: e.lv, atk: e.atk, def: 1,
      hp: 1e9, hpMax: 1e9, face: e.face, st: 'walk', t: 0, at: 0, an: 'idle', aloop: true, delay: 0, flash: 0, kb: 0, alpha: 0.01, nobar: 1, cyFake: 1, slot: i, back: 0, ph: 0, brk: 0 };
    place(o, i); G.E.push(o); return o; }
  function place(o, i) { const a = i * 2.094 + Math.random() * 1.2, r = HH() * rndA(3.2, 4.4), p = SC.snap(H.x + Math.cos(a) * r, H.y + Math.sin(a) * r * 0.45, 'walk', 200) || [H.x + r, H.y]; o.x = p[0]; o.y = p[1]; o.alpha = 0.01; o.back = 0; }
  function popFake(o) { const v = o.enc.v; v.puffs.push({ x: o.x, y: o.y, t: 0 }); o.alpha = 0.01; o.back = S(4); }
  const clearFakes = () => { for (const o of fakes()) o.gone = 1; G.E = G.E.filter(o => !o.cyFake); };

  /* ---------- 投射物：戟（直線）、斧（高拋）、刀輪（低空彎飛） ---------- */
  function throwW(e, kind) { const v = e.enc.v, n = kind === 'ji' ? 'throw_ji' : kind === 'axe' ? 'throw_axe' : 'throw_wheel', p = relP(e, n), tx = H.x, ty = H.y;
    if (kind === 'ji') { const a = Math.atan2(ty - e.y, tx - e.x), L = Math.hypot(tx - e.x, ty - e.y) + HH() * 3; v.prj.push({ k: 'ji', e, x: p[0], y: e.y, z: e.y - p[1], vx: Math.cos(a) * 10, vy: Math.sin(a) * 10, t: 0, life: Math.round(L / 10) }); }
    else if (kind === 'axe') v.prj.push({ k: 'axe', e, x0: p[0], y0: e.y, z0: e.y - p[1], x1: tx, y1: ty, t: 0, n: 42, h: HH() * 3 });
    else { const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1, side = Math.random() < 0.5 ? -1 : 1; v.prj.push({ k: 'wheel', e, x0: p[0], y0: e.y, cx: (e.x + tx) / 2 - dy / d * HH() * 2.2 * side, cy: (e.y + ty) / 2 + dx / d * HH() * 1.0 * side, x1: tx + dx / d * HH() * 1.5, y1: ty + dy / d * HH() * 0.8, t: 0, n: 52, z: HH() * 0.35 }); } }
  function prjStep(v) { for (const p of v.prj) { p.t++;
      if (p.k === 'ji') { if (B.ptr) B.ptr(p, p.e, HH() * 0.6, HH() * 1.8); p.x += p.vx; p.y += p.vy * 0.6; if (!p.hit && Math.abs(H.x - p.x) < HH() * 0.35 && Math.abs(H.y - p.y) < 18) { p.hit = 1; hit(p.e, 0.85); } }
      else if (p.k === 'axe') { if (p.t === p.n) { if (inCircle(p.x1, p.y1, HH() * 0.75)) hit(p.e, 1.1); SC.shake = Math.max(SC.shake || 0, 5); } }
      else { const q = p.t / p.n, x = (1 - q) * (1 - q) * p.x0 + 2 * (1 - q) * q * p.cx + q * q * p.x1, y = (1 - q) * (1 - q) * p.y0 + 2 * (1 - q) * q * p.cy + q * q * p.y1; p.x = x; p.y = y;
        if (!p.hit && Math.abs(H.x - x) < HH() * 0.45 && Math.abs(H.y - y) < 22) { p.hit = 1; hit(p.e, 0.9); } } }
    v.prj = v.prj.filter(p => p.t < (p.k === 'ji' ? p.life : p.n)); }

  const MV = {
    /* 霧隱：化霧 → 移到主角四周 → 現身 */
    shift: { go(e, m) { play(e, 'fog_vanish'); m.A = durT('fog_vanish'); m.L = m.A + S(0.5) + durT('fog_appear'); e.cyHid = 0; },
      step(e, m) { if ((m.t === m.A || m.t === m.A + S(0.5)) && B.smokeFx) B.smokeFx(e.x, e.y, HH() * 1.2, ['#8a8478', '#e8e4dc', '#1a1814']);   /* r3.624.0：化霧／現身煙 */
        if (m.t === m.A) { e.cyHid = 1; const a = Math.random() * 6.283, r = HH() * rndA(3.4, 4.6), p = SC.snap(H.x + Math.cos(a) * r, H.y + Math.sin(a) * r * 0.45, 'walk', 220); if (p) { e.x = p[0]; e.y = p[1]; } e.face = sgn(H.x - e.x) || e.face; }
        if (m.t === m.A + S(0.5)) { e.cyHid = 0; play(e, 'fog_appear'); } return m.t >= m.L; }, stop(e) { e.cyHid = 0; } },
    throw: { go(e, m) { const v = e.enc.v, k = m.kind || ['ji', 'axe', 'wheel'][v.ti++ % 3], n = 'throw_' + k; m.kind = k; e.face = sgn(H.x - e.x) || e.face; play(e, n); m.T = evT(n); m.L = durT(n);
        if (k === 'ji') { const a = Math.atan2(H.y - e.y, H.x - e.x), L = Math.hypot(H.x - e.x, H.y - e.y) + HH() * 3; lane(e.x, e.y, e.x + Math.cos(a) * L, e.y + Math.sin(a) * L * 0.6, HH() * 0.45, m.T, '230,140,70'); }
        else if (k === 'axe') circle(H.x, H.y, HH() * 0.75, m.T + 42, '230,140,70'); },
      step(e, m) { if (m.t === m.T) throwW(e, m.kind); return m.t >= m.L; } },
    /* 霧中突襲：化霧 → 紅眼預警 0.9 秒 → 在紅眼處現身雙戟連斬 */
    ambush: { go(e, m) { play(e, 'fog_vanish'); m.A = durT('fog_vanish'); m.W = m.A + S(0.9); },
      step(e, m) { const v = e.enc.v;
        if (m.t === m.A) { e.cyHid = 1; const s = Math.random() < 0.5 ? -1 : 1, p = SC.snap(H.x + s * HH() * 1.7, H.y + rndA(-12, 12), 'walk', 160) || [H.x + s * HH() * 1.7, H.y]; e.x = p[0]; e.y = p[1]; e.face = -s;
          v.eyes = { x: e.x, y: e.y, t: 0 }; m.cx = e.x + e.face * HH() * 0.9; m.cy = e.y; circle(m.cx, m.cy, HH() * 1.0, S(0.9) + evT('twin_slash'), '230,60,50'); }
        if (m.t === m.W) { v.eyes = null; e.cyHid = 0; play(e, 'twin_slash'); m.H = CL('twin_slash').evs.map(i => m.W + msT('twin_slash', i)); m.L = m.W + durT('twin_slash'); }
        if (m.H && m.H.includes(m.t)) { const i = m.H.indexOf(m.t); if (B.slashFx) { B.slashFx(m.cx, m.cy - HH() * 0.55, HH() * 1.3, e.face, ['#c8502a', '#ffd8b0', '#2a1008'], i % 2 ? 'SL1' : 'SL2', i % 2 ? 0.5 : -0.2); B.impactFx(m.cx, m.cy, 0.6, ['#c8502a', '#ffd8b0', '#2a1008']); }   /* r3.624.0：霧中雙戟連斬 */ if (inCircle(m.cx, m.cy, HH() * 1.0)) hit(e, 1.0); } return m.L && m.t >= m.L; }, stop(e) { e.cyHid = 0; e.enc.v.eyes = null; } },
    slash: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; m.x0 = e.x; m.y0 = e.y; m.tx = H.x - e.face * HH() * 0.9; m.ty = H.y; const p = SC.snap(m.tx, m.ty, 'walk', 120); if (p) [m.tx, m.ty] = p;
        play(e, 'twin_slash'); m.H = CL('twin_slash').evs.map(i => msT('twin_slash', i)); m.L = durT('twin_slash'); m.cx = m.tx + e.face * HH() * 0.9; m.cy = m.ty; circle(m.cx, m.cy, HH() * 1.0, m.H[0]); },
      step(e, m) { if (m.t <= m.H[0]) { const q = m.t / m.H[0]; e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; }
        if (m.H.includes(m.t)) { const i = m.H.indexOf(m.t); if (B.slashFx) { B.slashFx(m.cx, m.cy - HH() * 0.55, HH() * 1.3, e.face, ['#c8502a', '#ffd8b0', '#2a1008'], i % 2 ? 'SL1' : 'SL2', i % 2 ? 0.5 : -0.2); B.impactFx(m.cx, m.cy, 0.6, ['#c8502a', '#ffd8b0', '#2a1008']); }   /* r3.624.0：雙戟連斬 */ if (inCircle(m.cx, m.cy, HH() * 1.0)) hit(e, 1.05); } return m.t >= m.L; } },
    /* 牛角衝撞：第 4～8 格衝刺 */
    charge: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'horn_charge'); const ev = CL('horn_charge').evs; m.A = msT('horn_charge', ev[0]); m.Bt = msT('horn_charge', ev[1] + 1); m.L = durT('horn_charge') + S(0.15);
        m.x0 = e.x; m.y0 = e.y; const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1, L = Math.min(HH() * 6, d + HH() * 1.5); m.x1 = e.x + dx / d * L; m.y1 = e.y + dy / d * L; const p = SC.snap(m.x1, m.y1, 'walk', 200); if (p) [m.x1, m.y1] = p;
        lane(m.x0, m.y0, m.x1, m.y1, HH() * 0.8, m.A, '230,90,60'); },
      step(e, m) { if (m.t === m.A + 1 && B.galeFx) B.galeFx(m.x0, m.y0, sgn(m.x1 - m.x0) || e.face, Math.hypot(m.x1 - m.x0, m.y1 - m.y0) / HH(), ['#c8502a', '#ffd8b0', '#2a1008'], 0.8);   /* r3.624.0：牛角衝撞塵風 */ if (m.t === m.Bt && B.impactFx) B.impactFx(e.x + e.face * HH() * 0.5, e.y, 1.0, ['#c8502a', '#ffd8b0', '#2a1008']);
        if (m.t > m.A && m.t <= m.Bt) { const q = (m.t - m.A) / (m.Bt - m.A); e.x = m.x0 + (m.x1 - m.x0) * q; e.y = m.y0 + (m.y1 - m.y0) * q; if (!m.hit && inCircle(e.x + e.face * HH() * 0.4, e.y, HH() * 0.7)) m.hit = hit(e, 1.3) || 1; }
        return m.t >= m.L; } },
    storm: { go(e, m) { play(e, 'storm_call'); m.T = evT('storm_call'); m.L = durT('storm_call'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) { v.stormT = S(10); G.UI.banner('召風雨', '橫向暴雨：看不清、被風往旁推'); SC.shake = Math.max(SC.shake || 0, 6); } return m.t >= m.L; } } };

  function director(enc) { const v = enc.v, e = R(enc); v.t++; if (enc.cd > 0) enc.cd--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--; fxStep(enc);
    if (e.st === 'dead') return;
    /* 兄弟影子：動作同步、圍著主角飄 */
    for (const f of fakes()) { f.an = e.an; f.at = e.at; f.aloop = e.aloop; f.face = sgn(H.x - f.x) || f.face; f.t = e.t;
      if (f.back > 0) { if (--f.back === 0) place(f, f.slot); } else f.alpha = Math.min(1, f.alpha + 0.04);
      if (Math.hypot(H.x - f.x, H.y - f.y) > HH() * 5.5) place(f, f.slot); }
    if (v.ph === 1 && e.hp <= e.hpMax * 0.6 + 1) { v.ph = 2; v.fogT = 0.5; clearFakes(); if (e.mv) B.api.end(e); e.cyHid = 0; say('好！好！這才是戰！'); G.UI.banner('霧散了一半', '蚩尤現身近戰'); enc.cd = S(1.2); return; }
    if (v.ph === 2 && e.hp <= e.hpMax * 0.3 + 1) { v.ph = 3; if (e.mv) B.api.end(e); begin(e, 'storm'); v.heavy = 1; G.STORY.later(60, () => { hanbaIn(enc); G.DLG.start([{ who: '蚩尤', text: '……又是妳……黃帝的天女，魃。' }, { who: '旱魃', text: '（不說話，熱浪升起）' }]); }); enc.cd = S(1.5); return; }
    if (e.mv || enc.cd > 0) return;
    const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5); let L;
    if (v.ph === 1) L = d < HH() * 2.2 ? ['shift', 'ambush'] : ['throw', 'throw', 'shift', 'ambush'];
    else { L = d < HH() * 2.2 ? ['slash', 'slash', 'throw'] : ['charge', 'throw', 'slash']; if (!(v.cd.storm > 0) && v.ph === 2) { L = ['storm']; v.cd.storm = S(20); } }
    begin(e, pick(L)); enc.cd = S(v.ph === 1 ? rndA(0.8, 1.3) : rndA(0.6, 1.1)); }

  /* 旱魃：一般敵人（熱浪會燙到主角）；打倒＝停雨，之後再回來 */
  function hanbaIn(enc) { const v = enc.v; if (!B.enc || B.enc !== enc || R(enc).st === 'dead') return; const a = Math.random() * 6.283, p = SC.snap(H.x + Math.cos(a) * HH() * 3, H.y + Math.sin(a) * HH(), 'walk', 200) || [H.x + HH() * 3, H.y];
    const hb = G.spawnOni(p[0], p[1], 10, R(enc).lv, 'hanba'); if (hb) { hb.tsHanba = 1; hb._seenT = G.t; v.hb = hb; v.repel = -1; } }

  function fxStep(enc) { const v = enc.v, e = R(enc); prjStep(v);
    for (const s of v.puffs) s.t++; v.puffs = v.puffs.filter(s => s.t < 40); if (v.eyes) v.eyes.t++;
    /* 指南車：靠近霧變淡 5 秒 */
    if (Math.hypot(G.H.x - CHARIOT[0], G.H.y - CHARIOT[1]) < HH() * 1.6) { if (!(v.thin > 0) && v.ph === 1) G.UI.toast('指南車的人偶亮了一下——霧變淡了'); v.thin = S(5); } else if (v.thin > 0) v.thin--;
    /* 霧量 */
    const fT = e.st === 'dead' ? 0 : v.fogT * (v.thin > 0 ? 0.45 : 1); v.fog += (fT - v.fog) * 0.03;
    /* 雨 */
    if (v.stormT > 0) v.stormT--;
    let rT = 0; if (e.st !== 'dead') { if (v.ph >= 3) { if (v.repel >= 0) { const q = (G.t - v.repel) / 60; rT = q < 8 ? 0 : q < 12 ? 0.25 + 0.4 * (q - 8) / 4 : 1; if (q >= 12 && (!v.hb || v.hb.st === 'dead')) hanbaIn(enc); } else rT = 1; } else if (v.stormT > 0) rT = 0.8; }
    v.rain += (rT - v.rain) * 0.04;
    if (v.hb && v.repel < 0 && (v.hb.st === 'dead' || !(v.hb.hp > 0) || !G.E.includes(v.hb))) { v.repel = G.t; v.hb = null; G.UI.toast('擊退旱魃——雨停了'); }
    /* 暴雨阻力：風往右推 */
    if (v.rain > 0.55 && G.H.hp > 0 && !(G.H.inv > 20)) { const nx = G.H.x + 0.55 * v.rain; if (SC.walkable(nx, G.H.y)) G.H.x = nx; }
    if (e.st === 'dead' && !v.end) { v.end = 1; clearFakes(); v.prj = []; v.eyes = null; if (v.hb && v.hb.st !== 'dead') { v.hb.hp = 0; G.damageOni(v.hb, 99, true); } v.hb = null; v.repel = -2; } }

  /* ---------- 畫面層：霧（主角四周挖空）、暴雨、紅眼、指南車 ---------- */
  let OC = null, OX = null;
  function drawFog(v) { if (v.fog < 0.02) return; const V = SC.view(), x0 = SC.cam.x - V.vw / 2, y0 = SC.cam.y - V.vh / 2, cw = 320, ch = Math.max(120, Math.round(cw * V.vh / V.vw));
    if (!OC) { OC = document.createElement('canvas'); OX = OC.getContext('2d'); } if (OC.width !== cw || OC.height !== ch) { OC.width = cw; OC.height = ch; }
    const c = OX, k = cw / V.vw, A0 = Math.min(1, v.fog); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, cw, ch);
    c.fillStyle = `rgba(150,138,138,${0.78 * A0})`; c.fillRect(0, 0, cw, ch);
    const im = img('fog_' + (Math.floor(G.t / 15) % 8)); if (im) { c.globalAlpha = 0.85 * A0; const ts = 512 * k * 1.6, ox = -((G.t * 0.25 + x0 * k * 0.5) % ts), oy = -((y0 * k * 0.5) % ts); for (let x = ox - ts; x < cw; x += ts) for (let y = oy - ts; y < ch; y += ts) c.drawImage(im, x, y, ts, ts); c.globalAlpha = 1; }
    /* 主角四周挖空 */
    const hx = (G.H.x - x0) * k, hy = (G.H.y - HH() * 0.5 - y0) * k, r = HH() * (v.ph >= 2 ? 3.4 : 2.1) * (v.thin > 0 ? 1.7 : 1) * k;
    c.globalCompositeOperation = 'destination-out'; const g = c.createRadialGradient(hx, hy, r * 0.35, hx, hy, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, cw, ch);
    c.globalCompositeOperation = 'source-over'; ctx.drawImage(OC, x0 - 2, y0 - 2, V.vw + 4, V.vh + 4); }
  function drawRain(v) { if (v.rain < 0.02) return; const V = SC.view(), x0 = SC.cam.x - V.vw / 2, y0 = SC.cam.y - V.vh / 2;
    ctx.save(); ctx.fillStyle = `rgba(18,24,36,${0.32 * v.rain})`; ctx.fillRect(x0, y0, V.vw, V.vh);
    const im = img('storm_' + (Math.floor(G.t / 6) % 8)); if (im) { ctx.globalAlpha = Math.min(1, v.rain); const ts = Math.max(V.vw, V.vh) * 0.55; for (let x = x0 - ((G.t * 6) % ts); x < x0 + V.vw; x += ts) for (let y = y0; y < y0 + V.vh; y += ts) ctx.drawImage(im, x, y, ts, ts); } ctx.restore(); }
  /* 指南車（暫代）：石座＋人偶手臂；手臂朝向 tx,ty（八方向） */
  const DIRS = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  function arm(x, y, tx, ty, s, a) { const ang = Math.atan2(ty - y, tx - x), i = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8, im = img('arm_' + DIRS[i]); if (!im) return; ctx.save(); ctx.globalAlpha = a;
    ctx.globalCompositeOperation = 'lighter'; const r = 105 * s, g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.2); g.addColorStop(0, 'rgba(255,215,130,.35)'); g.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = g; ctx.fillRect(x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4);
    ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(im, x - 128 * s, y - 128 * s, 256 * s, 256 * s); ctx.restore(); }
  function drawChariot(tx, ty, glow) { const [x, y] = CHARIOT, d = SC.depth(y), k = HH() * d;
    /* r3.388.0：指南車本體圖（512 格、錨點＝兩輪接地中點 (256,480)、高 1.2 人、肩軸 (229,109)）；手臂沿用八方向圖 ×0.66 */
    const ci = img(glow > 0.6 ? 'chariot_glow' : 'chariot_idle') || img('chariot_idle');
    if (ci) { const s = k * 1.2 / 438; ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x, y, k * 0.62, k * 0.17, 0, 0, 6.283); ctx.fill(); ctx.drawImage(ci, x - 256 * s, y - 480 * s, 512 * s, 512 * s);
      if (glow) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x - 27 * s, y - 371 * s, 0, x - 27 * s, y - 371 * s, k * 0.7); g.addColorStop(0, `rgba(255,220,140,${0.25 * glow})`); g.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = g; ctx.fillRect(x - k, y - k * 2, k * 2, k * 2); }
      ctx.restore(); arm(x - 27 * s, y - 371 * s, tx, ty, s * 0.66, 1); return; }
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x, y, k * 0.55, k * 0.16, 0, 0, 6.283); ctx.fill();
    const gr = ctx.createLinearGradient(x - k * 0.4, 0, x + k * 0.4, 0); gr.addColorStop(0, '#5b4a36'); gr.addColorStop(0.5, '#8d7656'); gr.addColorStop(1, '#4c3d2c');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x - k * 0.42, y); ctx.lineTo(x + k * 0.42, y); ctx.lineTo(x + k * 0.32, y - k * 0.55); ctx.lineTo(x - k * 0.32, y - k * 0.55); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9a8460'; ctx.beginPath(); ctx.ellipse(x, y - k * 0.55, k * 0.33, k * 0.09, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#a07a3c'; ctx.fillRect(x - k * 0.05, y - k * 1.05, k * 0.1, k * 0.5); ctx.beginPath(); ctx.arc(x, y - k * 1.12, k * 0.09, 0, 6.283); ctx.fill();
    if (glow) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y - k * 0.95, 0, x, y - k * 0.95, k * 0.8); g.addColorStop(0, `rgba(255,220,140,${0.35 * glow})`); g.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = g; ctx.fillRect(x - k, y - k * 2, k * 2, k * 2); }
    ctx.restore(); arm(x, y - k * 0.95, tx, ty, k * 0.75 / 105, 1); }
  function drawUnder(enc) { }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    drawRain(v); drawFog(v);
    /* 投射物畫在霧上（看得到從霧裡飛出來） */
    for (const p of v.prj) { let x, y, z, n, rot = 0;
      if (p.k === 'ji') { x = p.x; y = p.y; z = p.z; n = 'fx_thrown_ji'; rot = Math.atan2(p.vy * 0.6, p.vx); }
      else if (p.k === 'axe') { const q = p.t / p.n; x = p.x0 + (p.x1 - p.x0) * q; y = p.y0 + (p.y1 - p.y0) * q; z = p.z0 * (1 - q) + 4 * p.h * q * (1 - q); n = 'fx_thrown_axe'; }
      else { x = p.x; y = p.y; z = p.z; n = 'fx_blade_wheel'; }
      const c = CL(n); if (!c) continue; ctx.save(); ctx.translate(x, y - z); if (rot) ctx.rotate(rot); A.draw(u, A.frameAt(c, p.t * TK), 0, 0, HH() * SC.depth(y) * 0.9 / (256 * c.k), rot ? false : p.x1 < p.x0, 1); ctx.restore(); }
    for (const s of v.puffs) { ctx.save(); ctx.globalAlpha = (1 - s.t / 40) * 0.6; const k = HH() * SC.depth(s.y), g = ctx.createRadialGradient(s.x, s.y - k * 0.8, 0, s.x, s.y - k * 0.8, k * (0.6 + s.t / 40)); g.addColorStop(0, 'rgba(200,190,190,.9)'); g.addColorStop(1, 'rgba(200,190,190,0)'); ctx.fillStyle = g; ctx.fillRect(s.x - k * 2, s.y - k * 2.5, k * 4, k * 3.5); ctx.restore(); }
    if (v.eyes) { const im = img('eyes'), k = HH() * SC.depth(v.eyes.y), a = Math.min(1, v.eyes.t / 10) * (0.75 + 0.25 * Math.sin(v.eyes.t * 0.5)); if (im) { ctx.save(); ctx.globalAlpha = a; const w = k * 1.1; ctx.drawImage(im, v.eyes.x - w / 2, v.eyes.y - k * 1.85, w, w * im.height / im.width); ctx.restore(); } }
    if (e.st !== 'dead') { drawChariot(e.x, e.y, v.thin > 0 ? 1 : 0.4);
      if (v.ph === 1) { const k = HH() * SC.depth(G.H.y); arm(G.H.x, G.H.y - k * 1.6, e.x, e.y, k * 0.5 / 105, 0.9); } }
    else drawChariot(ARENA[0], ARENA[1], 0); }
  /* 本體：霧隱中不畫；影子兄弟略淡 */
  function drawSelf(e) { const u = U(); if (!u) return false; if (e.cyHid || e.alpha < 0.02) return true; const fr = B.api.frameOf(e, e.an, e.at, e.aloop) || B.api.frameOf(e, 'idle', G.t * TK, true); if (!fr) return true;
    const s = sc(e), fl = B.api.flip(e.face, e.D.nat), a = e.st === 'dead' ? (e.t > S(3) ? Math.max(0, 1 - (e.t - S(3)) / S(1)) : 1) : e.alpha * (e.cyFake ? 0.92 : 1);
    if (e.enc.v.fog < 0.3) { ctx.save(); /* r3.596.0：拿掉頭目腳下的硬邊影子 */ ctx.restore(); }   /* 霧裡不畫影子（不然影子會透出霧） */
    A.draw(u, fr, e.x, e.y, s, fl, a); if (e.flash > 0 && !e.cyFake) { const w = A.white(u, fr), k = s * (fr[8] || 1); ctx.save(); ctx.globalAlpha = e.flash / 10 * a; if (fl) { ctx.translate(e.x * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(w, e.x - fr[4] * k, e.y - fr[5] * k, fr[2] * k, fr[3] * k); ctx.restore(); }
    return true; }

  B.reg('ts_chiyou', { kit: { melee: { an: 'twin_slash', off: 1.3, r: 1.8, n: 2, part: 'SL2', w: 2.6, P: ['#ff5a18', '#ffe0b0', '#3a1408'], m: 0.95 }, close: { an: 'run', at: 0.25, max: 4.4, v: 28 }, burst: { name: '蚩尤　兵主亂舞！', seq: ['slash', 'throw', 'slash'] } },   /* r3.590.0：普攻／近身／爆發 */
    name: '蚩尤', sub: '大陸的戰神', unit: UK, hpK: 20, atkK: 1.9, nat: 1, dir: 'r', ts: 1, foes: ['hanba'],
    actors: [{ id: 'cy', name: '蚩尤', size: 2.314, moves: [] }], mv: MV, director, drawUnder, drawOver, drawSelf,
    idle: e => { if (e.cyFake) return true; if (e.cyHid) return true; return false; },
    preDamage(e) { if (e.cyFake) { if (e.alpha > 0.3) popFake(e); return true; } if (e.cyHid) return true; return false; },
    floor: e => { const v = e.enc && e.enc.v; if (!v) return null; return v.ph === 1 ? e.hpMax * 0.6 : v.ph === 2 ? e.hpMax * 0.3 : null; },
    init(enc) { const e = R(enc); enc.name = '大陸的戰神　蚩尤'; e.face = -1; preload();
      enc.v = { ph: 1, t: 0, cd: { storm: 0 }, prj: [], puffs: [], eyes: null, fog: 1, fogT: 1, thin: 0, rain: 0, stormT: 0, heavy: 0, hb: null, repel: -2, ti: 0 };
      for (let i = 0; i < 3; i++) mkFake(enc, i); },
    finish(enc) { const v = enc.v; clearFakes(); v.prj = []; v.eyes = null; } });
  if (G.GDB) G.GDB.L.ts_chiyou = { map: 'T03', at: [900, 640], name: '蚩尤' };

  /* ---------- 平時的指南車（T03，修好後）：跟角色依地面 y 排序 ---------- */
  (function hkO() { const O = G.OCC; if (!O || !O.add) return setTimeout(hkO, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); if (SC.id === 'T03' && !hkO.p) { hkO.p = 1; preload(); } if (SC.id !== 'T03' || !F().ts_chariot || (B.enc && B.enc.id === 'ts_chiyou')) return; L.push({ y: CHARIOT[1], oc: { fn: () => drawChariot(ARENA[0], ARENA[1] - 120, 0) } }); }; })();

  /* ---------- 守濱之鐙（名物：飾品，隨等級成長） ---------- */
  (function hkMB() { const MB = G.MEIBUTSU, R0 = G.RPG; if (!MB || !MB.UQ || !R0) return setTimeout(hkMB, 80);
    MB.UQ.ts_abumi = ['守濱之鐙', 'charm', null, ['def', 'hp', 'def', 'cdr', 'hp'], [['goho', 3], ['kon', 3]], '不會被擊退；生命低於 50% 時受到的傷害 −15%'];
    const kh = G.knockHero; if (kh) G.knockHero = function () { if (MB.ON().ts_abumi) return; return kh.apply(this, arguments); };
    const hh = G.hurtHero; G.hurtHero = function (a) { if (MB.ON().ts_abumi && G.H.hp < G.H.hpMax * 0.5) arguments[0] = a * 0.85; return hh.apply(this, arguments); }; })();
  const giveAbumi = () => { const MB = G.MEIBUTSU, R0 = G.RPG; if (!MB || F().ts_abumi_got) return; const it = MB.make('ts_abumi', R0.effLv ? R0.effLv() : R0.d().lv); if (!it) return; R0.addItem(it); F().ts_abumi_got = 1; G.SAVE.markDirty(); G.UI.banner('取得　守濱之鐙', '飾品：不會被擊退、低血時減傷'); };

  /* ---------- 亡魂化光（第 7 場） ---------- */
  const FADE = []; (function hkF() { const O = G.OCC; if (!O || !O.add || !G.TS) return setTimeout(hkF, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); for (const f of FADE) if (f.map === SC.id) L.push({ y: f.y, oc: { fn: () => { const ms = (G.t - f.t0) * TK; if (ms > 1700) return; G.TS.drawGhost(f.u, f.x, f.y, 'fade', ms, f.flip, 0.95); } } }); }; })();

  /* ============================ 第 6～7 場　金田城跡 ============================ */
  const Q = G.QST; if (!Q || !Q.add) return;
  const act = Q.act, say2 = (who, text) => ({ who, text }), nar = t => ({ who: '', text: t }), 蒼 = t => say2('蒼真', t), 蚩 = t => say2('蚩尤', t), 助 = t => say2('ts_sukekuni|亡魂', t);
  const flag = k => Object.assign(act(() => { F()[k] = 1; G.SAVE.markDirty(); }), { _flag: k });   /* r3.488.0：_flag＝測試跳章補旗標用 */
  const PN = { shiro: '白丸', kuzuha: '葛葉', ibaraki: '茨木', hayate: '颯', shion: '汐音', yorimitsu: '源賴光', enno: '役小角', takemikazuchi: '建御雷' };
  const team = () => ((G.PARTY && G.PARTY.list) || []).map(P => P.id).filter(id => PN[id]);
  const moment = d => () => { const L = team().filter(i => d[i]); return (L.length ? L : G.DOGHERE() ? ['shiro'] : []).map(i => say2(PN[i], d[i])); };
  const Lx = (...a) => () => a.flatMap(x => typeof x === 'function' ? [].concat(x()) : [x]);
  const bossStep = (map, id) => ({ t: 'fn', map, text: '擊退蚩尤', run(q, done) { const D = B.DEF[id]; if (!D) { done(); return; }
      Promise.resolve(B.load(id)).then(() => G.ASSET.enemies(D.foes || [])).then(() => { if (SC.id !== map) return;
        B.start(id, { x: ARENA[0], y: ARENA[1], lv: Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) + 2), onWin: () => G.STORY.later(30, done) }); }); } });
  const WALL = [1120, 470];
  Q.add({ id: 'ts_m3', ch: 14, main: true, after: 'ts_m2', title: '金田城遺跡', desc: '人偶的手臂指著山上的石城。霧從那裡湧下來。', reward: { exp: 800, gold: 560 },
    steps: [
      { t: 'goto', map: 'T03', text: '帶著指南車進霧裡', lines: Lx(nar('（濃霧。只看得見腳邊。遠處傳來鐵器碰撞聲，像有人在數數。）'), say2('聲音', '……八十一。'), say2('聲音', '八十一個兄弟，只剩我一個了。'),
        nar('（指南車的人偶指向霧中。一對紅眼亮起。）'), 蚩('你們不是這座島的人。'), 蚩('這座城，是為了擋我們而築的。……築得好。'), 蚩('可惜，擋不住霧。'), 蒼('你要什麼？'),
        蚩('我要再打一次。打一場我贏不了的仗。'), 蚩('上一次，我輸給了一輛車。（看向指南車）……原來又是你。'), 蚩('來吧！讓我看看，這一次，車能不能救你們！')) },
      bossStep('T03', 'ts_chiyou'),
      { t: 'cut', map: 'T03', lines: [蚩('（跪地大笑）哈……哈哈……又輸了。'), 蚩('輸給一輛車、一個旱鬼、還有一群……不知道從哪裡來的劍士。'), 蚩('這座島的人，都很能守。……告訴他們，我說的。'),
        nar('（蚩尤化成青銅色的鏽，隨風散去。霧也散了。）'), flag('ts_chiyou')] },
      { t: 'talk', map: 'T03', at: WALL, u: 'n_ts_sukekuni', name: '亡魂', text: '石壘上的亡魂', lines: Lx(nar('（霧散後，石壘綿延，遠方是海。守濱武士的亡魂站在石壘上。）'), 助('霧散了。'), 助('很久以前，有人在這裡築了這道牆。六百年後，我在那片濱上死去。'), 助('……原來，都是為了同一件事。'),
        助('築牆的人，我不認得。他們也不認得我。可是，我們守的是同一片海。'),
        moment({ shiro: '不認得，也可以一起守。我和小雪也是這樣開始的。', kuzuha: '牆是冷的，可是摸起來好像有人的溫度。', ibaraki: '守了七百年，總可以休息了吧。……我是說真的。', hayate: '從這裡看出去，風一路吹到大陸。他們每天都在看那邊吧。',
          shion: '這片海，終於安靜了。', yorimitsu: '前人築牆，後人守之。我們的刀，也只是這道牆的一塊石頭。', enno: '前鬼說他要搬一塊石頭回去當紀念。後鬼揍了他。……做得好。', takemikazuchi: '這座島的天空，乾淨了。' }),
        助('多謝。'), 助('對馬，交給你們這些活著的人了。'),
        act(() => { const n = G.AMB && G.AMB.list.find(a => a.u === 'n_ts_sukekuni' || a.key === 'n_ts_sukekuni' || a.anim === 'n_ts_sukekuni'); const x = n ? n.x : WALL[0], y = n ? n.y : WALL[1]; if (n) { n._fa = 0; n.hidden = 1; } FADE.push({ map: 'T03', u: 'n_ts_sukekuni', x, y, t0: G.t, flip: G.H.x < x }); }),
        nar('（亡魂化成光，消失在海風裡。）'), act(giveAbumi), flag('ts_tsushima_end')) }] });
  G.TSCY = { CHARIOT, ARENA, giveAbumi };
})();
