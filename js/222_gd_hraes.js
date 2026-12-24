/* ==========================================================================
 * 檔案    : js/222_gd_hraes.js
 * 版本    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.624  (2026-12-10)　赫拉斯瓦爾格、希格倫、赫爾與加姆、蚩尤、八岐各頭吐息：補招式特效
 * 舊版    : r3.589.0  (2026-12-09)　北歐外傳頭目：普攻／近身／爆發；命運三女神借北歐招（過往之風、晶絲羽、命運毒滴、命運裂地）；修正頭目爆發計時
 * 舊版    : r3.583.0  (2026-12-09)　副本、隱藏王、外傳頭目原招特效逐一對照判定範圍調整大小
 * 舊版    : r3.370.0  (2026-12-01)　外傳頭目 奧斯林接入（G10）：人形杖擊／召喚人造小妖／符文牢籠／三色藥瓶／書頁；60% 變身墮落真身：三連斬／躍擊／胸核光束；25% 封印戰 20 秒（胸核正面×2、背面×0.3，逾時整場重來）
 * 舊版    : r3.368.0  (2026-12-04)　新增：外傳頭目 B1「赫拉斯瓦爾格・風之巨鷹」（G03 峽谷山頂）
 * 說明    : 第一階段（空中）：懸停、俯衝爪擊（腳下柔紅預警）、橫向強風（推人）、五枚羽刃（扇射）。
 *           血量 50%：落地換階（無敵）→ 第二階段（地面）：翼擊橫掃、喙啄、召喚雙旋風（慢慢追人的地面區）、天裂之翼（蓄力後全畫面暴風，躲到岩石背風處才不受傷）。
 *           血量 4%：負傷飛離（不死，視為擊退）。遮蔽岩暫用鬼王戰的殘骸圖（G03 物件圖到了再換）。
 *           測試：G.GDB.start('gd_hraes')（測試選單「外傳頭目」）。劇情入口（G02 斷橋、G03 開路）等外傳劇情實作時接。
 * 素材    : a/p/b_gd_hraes_*.webp（bosses.json）；動作 hraes_*、特效 hraes_fx_*；每格錨點＝地面點（含懸停高度），clip.ef＝事件格、clip.ev＝事件點（相對錨點）。
 * 依賴    : 26_boss（G.BOSS.reg／api）、221_warnfx（G.WARNFX.mark）、12_anim
 * ========================================================================== */
'use strict';
(function () {
  const B = G.BOSS; if (!B || !B.api) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, inCircle, hit, walkTo, S, sgn, begin, TK, HH } = B.api, rndA = B.api.rnd;
  const N = 'hraes', UK = 'b_gd_hraes', U = () => A.get(UK), R = enc => enc.units[0];
  const CL = n => { const u = U(); return u && u.act[N + '_' + n]; };
  /* 事件格時間（格數）＝事件格之前所有格的毫秒加總 */
  const evT = n => { const c = CL(n); if (!c || c.ef === undefined) return 30; let ms = 0; for (let i = 0; i < c.ef; i++) ms += c.f[i][6]; return Math.max(1, Math.round(ms / TK)); };
  const durT = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; };
  /* 事件點（世界座標）：clip.ev 是相對錨點的圖內偏移，套比例與面向 */
  const evP = (e, n) => { const c = CL(n), s = sc(e); if (!c || !c.ev) return [e.x, e.y]; return [e.x + c.ev[0] * s * (e.face < 0 ? -1 : 1), e.y + c.ev[1] * s]; };
  const dxAt = (e, n, t) => { const c = CL(n); if (!c || !c.dx) return 0; let ms = t * TK, i = 0; while (i < c.f.length - 1 && ms >= c.f[i][6]) { ms -= c.f[i][6]; i++; } return c.dx[i] * sc(e); };
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const LINES = { summit: '繞了遠路還是來了？那就讓風來決定，誰配站在這裡。', retreat: '交易只到這裡。那個術士要的東西……會讓天空裂開。' };
  const say = t => G.DLG.start([{ who: '赫拉斯瓦爾格', text: t }]);
  /* 背風處：岩石往「遠離巨鷹」方向偏移的橢圓 */
  const lee = (v, e, r) => { const bx = r.x - e.x, by = r.y - e.y, L = Math.hypot(bx, by) || 1; return [r.x + bx / L * HH() * 0.7, r.y + by / L * HH() * 0.28]; };
  const safe = (v, e) => v.rocks.some(r => { const [x, y] = lee(v, e, r); return near(x, y, HH() * 0.75); });

  const MV = {
    /* 俯衝爪擊：鎖定主角腳下（柔紅預警）→ 第 8 格落地命中＋落塵 */
    dive: { go(e, m) { m.tx = H.x; m.ty = H.y; m.x0 = e.x; m.y0 = e.y; m.T = evT('dive'); m.L = durT('dive'); e.face = sgn(m.tx - e.x) || e.face; play(e, 'dive');
        circle(m.tx, m.ty, HH() * 1.05, m.T); },
      step(e, m) { const c = CL('dive'), last = c && c.dx ? c.dx[c.ef] || 1 : 1, q = Math.min(1, Math.max(0, dxAt(e, 'dive', m.t) / (last * sc(e))));
        e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q;
        if (m.t === m.T) { fx(e, N + '_fx_dive_impact', m.tx, m.ty, { s: sc(e) }); if (B.stompFx) { B.stompFx(m.tx, m.ty, 1.2, ['#a8d0f0', '#f4fbff', '#14202e']); B.clawFx(m.tx, m.ty - HH() * 0.5, HH() * 1.2, e.face, ['#a8d0f0', '#f4fbff', '#14202e'], 'CL8'); }   /* r3.624.0：俯衝落地爪擊＋地裂 */ G.SC.shake = Math.max(G.SC.shake || 0, 6); if (inCircle(m.tx, m.ty, HH() * 1.05)) hit(e, 1.7); }
        return m.t >= m.L; } },
    /* 橫向強風：面向主角整排強風（預警長帶）→ 第 6 格命中並把人往後推 */
    gale: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'gale'); m.T = evT('gale'); m.L = durT('gale'); const [ox, oy] = [e.x, H.y]; m.x1 = ox + e.face * HH() * 7; m.y = oy;
        lane(ox, oy, m.x1, oy, HH() * 1.6, m.T, '170,205,235'); },
      step(e, m) { if (m.t === m.T) { const p = evP(e, 'gale'); fx(e, N + '_fx_gale_wave', p[0], m.y - HH() * 0.4, { s: sc(e) * 0.9 }); if (B.galeFx) B.galeFx(p[0], m.y, e.face, 6, ['#a8d0f0', '#f4fbff', '#14202e']);   /* r3.624.0：整排強風 */
          if (inLane(e.x, m.y, m.x1, m.y, HH() * 0.8)) { hit(e, 1.0); e.enc.v.push = { dx: e.face * 3.6, t: 22 }; } }
        return m.t >= m.L; } },
    /* 五枚羽刃：第 6 格從翼尖扇射五枚（-18°～18°） */
    feathers: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'feathers'); m.T = evT('feathers'); m.L = durT('feathers');
        const p = evP(e, 'feathers'), a0 = Math.atan2((H.y - e.y) * 1.6, H.x - p[0]); m.ang = a0;
        for (const d of [-18, -9, 0, 9, 18]) { const a = a0 + d * Math.PI / 180, L = HH() * 6; lane(p[0], e.y, p[0] + Math.cos(a) * L, e.y + Math.sin(a) * L / 1.6, HH() * 0.35, m.T, '230,90,70'); } },
      step(e, m) { if (m.t === m.T) { const p = evP(e, 'feathers'); for (const d of [-18, -9, 0, 9, 18]) { const a = m.ang + d * Math.PI / 180; e.enc.v.blades.push({ e, x: p[0], y: e.y, z: e.y - p[1], vx: Math.cos(a) * 6.2, vy: Math.sin(a) * 6.2 / 1.6, t: 0, life: 70 }); } }
        return m.t >= m.L; } },
    /* 落地換階（無敵） */
    land: { go(e, m) { e.inv = 999; play(e, 'land'); m.L = durT('land'); G.UI.banner('赫拉斯瓦爾格落地了', '颳起天裂之翼時，躲到岩石後面'); },
      step(e, m) { if (m.t >= m.L) { const v = e.enc.v; v.ph = 2; e.inv = 0; e.fly = 0; v.cd.rend = S(4); return true; } return false; } },
    /* 翼擊橫掃：前方大範圍 */
    sweep: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'wing_sweep'); m.T = evT('wing_sweep'); m.L = durT('wing_sweep'); m.cx = e.x + e.face * HH() * 1.3; m.cy = e.y; circle(m.cx, m.cy, HH() * 1.9, m.T); },
      step(e, m) { if (m.t === m.T) { if (B.slashFx) { B.slashFx(m.cx, m.cy - HH() * 0.6, HH() * 2.2, e.face, ['#a8d0f0', '#f4fbff', '#14202e'], 'SL2'); B.galeFx(e.x, m.cy, e.face, 2.6, ['#a8d0f0', '#f4fbff', '#14202e'], 0.8); }   /* r3.624.0：翼擊橫掃 */ if (inCircle(m.cx, m.cy, HH() * 1.9)) hit(e, 1.4); } return m.t >= m.L; } },
    /* 喙啄：近身單點重擊 */
    peck: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'peck'); m.T = evT('peck'); m.L = durT('peck'); const p = evP(e, 'peck'); m.cx = p[0]; m.cy = e.y; circle(m.cx, m.cy, HH() * 0.9, m.T); },
      step(e, m) { if (m.t === m.T) { if (B.thrustFx) { B.thrustFx(m.cx - e.face * HH() * 0.6, m.cy - HH() * 0.5, HH() * 1.2, e.face, ['#a8d0f0', '#f4fbff', '#14202e']); B.impactFx(m.cx, m.cy, 0.9, ['#a8d0f0', '#f4fbff', '#14202e']); }   /* r3.624.0：喙啄 */ if (inCircle(m.cx, m.cy, HH() * 0.9)) hit(e, 1.6); } return m.t >= m.L; } },
    /* 召喚雙旋風：各自慢慢追人 6 秒，碰到每 0.5 秒受傷 */
    whirl: { go(e, m) { play(e, 'whirlwind'); m.T = evT('whirlwind'); m.L = durT('whirlwind'); },
      step(e, m) { if (m.t === m.T) for (const k of [-1, 1]) { const x = e.x + k * HH() * 1.8, y = e.y + k * 18; e.enc.v.whirls.push({ e, x, y, t: 0, life: S(6), sp: 0.9 + Math.random() * 0.4 }); }
        return m.t >= m.L; } },
    /* 天裂之翼：蓄力 2 秒（背風處亮「安全」）→ 第 6 格全畫面暴風，不在背風處就重傷 */
    rend: { go(e, m) { play(e, 'sky_rend_charge', true); m.C = S(2); m.T = m.C + evT('sky_rend'); m.L = m.C + durT('sky_rend'); e.enc.v.warnR = 1; G.UI.banner('天裂之翼', '躲到岩石背後（背風處）！'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.C) play(e, 'sky_rend');
        if (m.t === m.T) { v.storm = { t: 0, life: S(1.6) }; G.SC.shake = Math.max(G.SC.shake || 0, 10); if (!safe(v, e)) { inCircle(H.x, H.y, 9999); hit(e, 2.6); } else G.UI.toast('岩石擋住了暴風'); v.warnR = 0; }
        return m.t >= m.L; }, stop(e) { e.enc.v.warnR = 0; } },
    /* 負傷飛離：不死，結束時視為擊退 */
    retreat: { go(e, m) { e.inv = 9999; play(e, 'retreat'); m.L = durT('retreat'); m.x0 = e.x; e.face = 1; say(LINES.retreat); },
      step(e, m) { e.x = m.x0 + dxAt(e, 'retreat', m.t); if (m.t >= m.L) { e.gone = 1; e.st = 'dead'; e.hp = 0; return true; } return false; } }
  };

  function idle(e) { const v = e.enc.v; if (e.mv) return false;
    const want = v.ph === 1 ? 'idle_fly' : 'idle_perch'; if (e.an !== want && e.an !== 'hurt') play(e, want, true);
    if (e.an === 'hurt' && e.at > 500) play(e, want, true);
    /* 空中：與主角保持 3～4 身距、左右飄；地面：慢慢挪近到 2.4 身距 */
    const side = e.x >= H.x ? 1 : -1, tx = H.x + side * HH() * (v.ph === 1 ? 3.4 : 2.4), ty = H.y + (v.ph === 1 ? Math.sin(v.t * 0.02) * 20 : 0);
    if (Math.hypot(tx - e.x, (ty - e.y) * 1.4) > (v.ph === 1 ? 20 : 50)) walkTo(e, tx, ty, v.ph === 1 ? 2.0 : 0.9);
    if (Math.abs(H.x - e.x) > 20) e.face = sgn(H.x - e.x); return true; }

  function director(enc) { const v = enc.v, e = R(enc); v.t++; if (enc.cd > 0) enc.cd--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--;
    if (v.push && v.push.t-- > 0) { const nx = G.H.x + v.push.dx; if (SC.walkable(nx, G.H.y)) G.H.x = nx; } else v.push = null;
    if (e.gone && e.st !== 'dead') { e.st = 'dead'; e.hp = 0; }   /* 飛離結束（end() 會把狀態改回 walk）→ 視為擊退 */
    if (e.an === 'hurt' && v.ph === 2) e.an = 'hurt_ground';
    if (e.mv || e.st === 'dead' || e.gone) return;
    if (v.ph === 1 && e.hp <= e.hpMax * 0.5 + 1) { begin(e, 'land'); return; }
    if (v.ph === 2 && e.hp <= e.hpMax * 0.04 + 1) { begin(e, 'retreat'); enc.cd = S(99); return; }
    if (enc.cd > 0) return;
    let k; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5);
    if (v.ph === 1) k = rnd(d > HH() * 4 ? ['dive', 'dive', 'gale', 'feathers'] : ['dive', 'gale', 'feathers', 'feathers']);
    else if (!(v.cd.rend > 0)) { k = 'rend'; v.cd.rend = S(18); }
    else if (!(v.cd.whirl > 0) && !v.whirls.length) { k = 'whirl'; v.cd.whirl = S(12); }
    else k = rnd(d < HH() * 2.2 ? ['peck', 'peck', 'sweep'] : ['sweep', 'sweep', 'peck']);
    begin(e, k); enc.cd = S(v.ph === 1 ? rnd(1.1, 1.7) : rnd(0.9, 1.4)); }
  function rnd2(a) { return Array.isArray(a) ? a[Math.floor(Math.random() * a.length)] : a; }

  /* 投射物／旋風：每格推進（掛在 director 前） */
  function fxStep(enc) { const v = enc.v;
    for (const b of v.blades) { b.t++; if (B.ptr) B.ptr(b, b.e, HH() * 0.5); b.x += b.vx; b.y += b.vy; if (!b.hit && Math.abs(H.x - b.x) < HH() * 0.35 && Math.abs(H.y - b.y) < 16) { b.hit = 1; hit(b.e, 0.8); b.t = b.life; } }
    v.blades = v.blades.filter(b => b.t < b.life);
    for (const w of v.whirls) { w.t++; const dx = H.x - w.x, dy = H.y - w.y, L = Math.hypot(dx, dy) || 1; const nx = w.x + dx / L * w.sp, ny = w.y + dy / L * w.sp * 0.7; if (SC.walkable(nx, ny)) { w.x = nx; w.y = ny; }
      if (w.t % 30 === 0 && inCircle(w.x, w.y, HH() * 0.55)) hit(w.e, 0.45); }
    v.whirls = v.whirls.filter(w => w.t < w.life); if (v.storm && ++v.storm.t > v.storm.life) v.storm = null; }

  /* 繪製：岩石與背風標記在角色下；羽刃、旋風、暴風在上 */
  function drawUnder(enc) { const v = enc.v, e = R(enc), ou = A.get('b_oni'); if (!e) return;
    for (const r of v.rocks) { if (v.warnR && G.WARNFX) { const [x, y] = lee(v, e, r); G.WARNFX.mark(ctx, x, y, HH() * 0.75, HH() * 0.3, '170,230,200', true, '安全', v.t); }
      if (ou) { const c = ou.act['oniking_debris_' + (r.tall ? 'tall' : 'low')]; if (c) A.draw(ou, c.f[0], r.x, r.y, HH() * (r.tall ? 1.8 : 1.5) / c.f[0][5], r.fl, 1); } } }
  function drawOver(enc) { const v = enc.v, u = U(); if (!u) return;
    const fb = CL('fx_feather_blade'), fw = CL('fx_whirlwind'), fs = CL('fx_sky_rend'), e = R(enc), s = e ? sc(e) : 1;
    if (fw) for (const w of v.whirls) { const fr = A.frameAt(Object.assign({}, fw, { loop: true }), w.t * TK), a = Math.min(1, w.t / 12, (w.life - w.t) / 20); A.draw(u, fr, w.x, w.y, s * 0.9, false, a); }
    if (fb) for (const b of v.blades) { const fr = A.frameAt(Object.assign({}, fb, { loop: true }), b.t * TK); ctx.save(); ctx.translate(b.x, b.y - b.z); ctx.rotate(Math.atan2(b.vy, b.vx)); A.draw(u, fr, 0, 0, s * 0.55, false, Math.min(1, (b.life - b.t) / 8)); ctx.restore(); }
    if (fs && v.storm) { const fr = A.frameAt(Object.assign({}, fs, { loop: true }), v.storm.t * TK), q = v.storm.t / v.storm.life, a = Math.min(1, q * 6, (1 - q) * 3) * 0.95, im = u.imgs[fr[7]];
      if (im) { ctx.save(); ctx.setTransform(G.cv.width / G.LW, 0, 0, G.cv.height / G.LH, 0, 0); ctx.globalAlpha = a; const W = G.LW * 1.25, Hh = G.LH * 1.6; ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], (G.LW - W) / 2, (G.LH - Hh) / 2, W, Hh); ctx.restore(); } } }

  B.reg('gd_hraes', { kit: { melee: e => e.enc.v.ph === 2 ? { an: 'peck', off: 1.6, r: 1.9, n: 1, at0: 0.4, part: 'TH1', w: 2.6, P: ['#6fdcc0', '#e0fff6', '#0c2a22'], m: 1.0, kb: 1.2 } : null,
      burst: { name: '赫拉斯瓦爾格　狂風連擊！', seq: e => e.enc.v.ph === 2 ? ['peck', 'sweep', 'peck'] : ['dive', 'feathers', 'dive'] } },   /* r3.589.0：普攻／近身／爆發 */
    fxK: { fx_dive_impact: 1.3, fx_gale_wave: 1.5 },   /* r3.583.0：原招特效對照判定範圍放大 */
    name: '赫拉斯瓦爾格', sub: '風之巨鷹', unit: UK, foes: [], hpK: 14, atkK: 1.7, nat: 1, dir: 'r', gd: 1,
    actors: [{ id: N, name: '赫拉斯瓦爾格', size: 2.2, moves: [] }], mv: MV, director: enc => { fxStep(enc); director(enc); }, idle, drawUnder, drawOver,
    drawSelf: e => !!e.gone,
    floor: e => { const v = e.enc && e.enc.v; if (!v || e.gone) return null; return v.ph === 1 ? e.hpMax * 0.5 : e.hpMax * 0.04; },
    init(enc) { const e = R(enc); e.fly = 1; enc.name = '赫拉斯瓦爾格・風之巨鷹';
      const v = enc.v = { ph: 1, cd: {}, t: 0, blades: [], whirls: [], rocks: [], storm: null, push: null, warnR: 0 };
      A.load('b_oni').catch(() => 0);
      const cx = (e.x + H.x) / 2, cy = (e.y + H.y) / 2;   /* 遮蔽岩：圍著戰場中央三顆（畫面內就看得到） */
      [[-3.4, 0.5], [0.4, -0.75], [3.6, 0.6]].forEach(([dx, dy], i) => { const p = SC.snap(cx + dx * HH(), cy + dy * HH(), 'open', HH() * 1.5) || SC.snap(cx + dx * HH(), cy + dy * HH(), 'walk', HH() * 2); if (p) v.rocks.push({ x: p[0], y: p[1], tall: i !== 1, fl: i === 2 }); });
      G.STORY.later(30, () => say(LINES.summit)); },
    finish(enc) { const v = enc.v; v.blades = []; v.whirls = []; v.storm = null; v.warnR = 0; } });
  /* director 用的隨機挑選（B.api.rnd 是數值範圍） */
  function rnd(a, b) { return Array.isArray(a) ? rnd2(a) : rndA(a, b); }

  /* ---------- 測試入口：外傳頭目 ---------- */
  const GDB = G.GDB = G.GDB || { L: {} };
  GDB.L.gd_hraes = { map: 'G03', at: [900, 700], name: '赫拉斯瓦爾格' };
  GDB.start = GDB.start || function (id) { const d = GDB.L[id]; if (!d) return; const go = () => Promise.resolve(B.load(id)).then(() => G.ASSET && G.ASSET.enemies ? G.ASSET.enemies(B.DEF[id].foes || []) : 0).then(() => { if (SC.id !== d.map) return; for (const e of G.E) { e.hp = 0; e.st = 'dead'; }
      G.H.x = d.at[0] - G.HERO_H * 3.5; G.H.y = d.at[1]; B.start(id, { x: d.at[0], y: d.at[1], lv: Math.max(60, (G.RPG.d().lv || 1) + 2) }); });
    if (SC.id === d.map) return go(); SC.trans = { t: 0, to: d.map, at: null }; let n = 0; const iv = setInterval(() => { if (SC.id === d.map && !SC.trans) { clearInterval(iv); setTimeout(go, 300); } else if (++n > 100) clearInterval(iv); }, 150); };   /* 換場會清掉 STORY.later，改用計時器等進場 */
})();
