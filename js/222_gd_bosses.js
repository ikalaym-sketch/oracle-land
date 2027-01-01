/* ==========================================================================
 * 神諭之地 — 222_gd_bosses.js
 * 版本    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 北歐外傳頭目 8 位
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           2040　222_gd_hraes
 *           2050　223_gd_sigrun
 *           2060　224_gd_oslin
 *           2080　226_gd_fenrir
 *           2090　227_gd_jorm
 *           2100　228_gd_hel
 *           2110　229_gd_loki
 *           2120　230_gd_norns
 * ========================================================================== */

/* ■ 222_gd_hraes
 * 說明    : 第一階段（空中）：懸停、俯衝爪擊（腳下柔紅預警）、橫向強風（推人）、五枚羽刃（扇射）。
 *           血量 50%：落地換階（無敵）→ 第二階段（地面）：翼擊橫掃、喙啄、召喚雙旋風（慢慢追人的地面區）、天裂之翼（蓄力後全畫面暴風，躲到岩石背風處才不受傷）。
 *           血量 4%：負傷飛離（不死，視為擊退）。遮蔽岩暫用鬼王戰的殘骸圖（G03 物件圖到了再換）。
 *           測試：G.GDB.start('gd_hraes')（測試選單「外傳頭目」）。劇情入口（G02 斷橋、G03 開路）等外傳劇情實作時接。
 * 素材    : a/p/b_gd_hraes_*.webp（bosses.json）；動作 hraes_*、特效 hraes_fx_*；每格錨點＝地面點（含懸停高度），clip.ef＝事件格、clip.ev＝事件點（相對錨點）。
 * 依賴    : 26_boss（G.BOSS.reg／api）、221_warnfx（G.WARNFX.mark）、12_anim
 */
G.MOD(2040, '222_gd_hraes', (function () {
  'use strict';
  const B = G.BOSS; if (!B || !B.api) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, inCircle, hit, walkTo, S, sgn, begin, TK, HH } = B.api, rndA = B.api.rnd;
  const N = 'hraes', UK = 'b_gd_hraes', U = () => A.get(UK), R = G.FN.unit0;
  const CL = n => { const u = U(); return u && u.act[N + '_' + n]; };
  /* 事件格時間（格數）＝事件格之前所有格的毫秒加總 */
  const evT = n => { const c = CL(n); if (!c || c.ef === undefined) return 30; let ms = 0; for (let i = 0; i < c.ef; i++) ms += c.f[i][6]; return Math.max(1, Math.round(ms / TK)); };
  const durT = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; };
  /* 事件點（世界座標）：clip.ev 是相對錨點的圖內偏移，套比例與面向 */
  const evP = (e, n) => { const c = CL(n), s = sc(e); if (!c || !c.ev) return [e.x, e.y]; return [e.x + c.ev[0] * s * (e.face < 0 ? -1 : 1), e.y + c.ev[1] * s]; };
  const dxAt = (e, n, t) => { const c = CL(n); if (!c || !c.dx) return 0; let ms = t * TK, i = 0; while (i < c.f.length - 1 && ms >= c.f[i][6]) { ms -= c.f[i][6]; i++; } return c.dx[i] * sc(e); };
  const near = (x, y, r) => Math.hypot(H.x - x, (H.y - y) * 1.6) < r;
  const LINES = { summit: '繞了遠路還是來了？那就讓風來決定，誰配站在這裡。', retreat: '交易只到這裡。那個術士要的東西……會讓天空裂開。' };
  const say = t => G.DLG.start([{ who: 'gd_hraes', text: t }]);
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
}));

/* ■ 223_gd_sigrun
 * 說明    : 守勢：三連突（三次各判一次）、鈴花地雷（五朵，0.8 秒後各自爆開）、衝刺突擊。
 *           血量 50%（只觸發一次、說一句）：加入追蹤結晶羽（三支各自追人）、空中擲槍（落點先預警，落地留紫晶 3 秒）、悲嘆（跪地、花瓣衝擊環往外擴）。
 *           悲嘆結束 → 露出破綻 3 秒，受到傷害 ×2。
 *           血量見底：不死——覺醒（符文碎裂）→ 對阿斯蒙德說話 → 化羽離開，視為勝利。
 *           G09 傳送陣、花叢凋謝等場景物件等外傳劇情時接。測試：測試選單「外傳頭目：希格倫」。
 * 素材    : a/p/b_gd_sigrun_*.webp（bosses.json）；動作 sig_*、特效 sig_fx_*、飛行長槍 sig_spear；clip.hits＝命中格、clip.evs＝事件點（相對錨點）。
 * 依賴    : 26_boss（G.BOSS.reg／api）、222_gd_hraes（G.GDB 測試入口）
 */
G.MOD(2050, '223_gd_sigrun', (function () {
  'use strict';
  const B = G.BOSS; if (!B || !B.api) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, inCircle, hit, S, sgn, begin, TK, HH } = B.api, rndA = B.api.rnd;
  const N = 'sig', UK = 'b_gd_sigrun', U = () => A.get(UK), R = G.FN.unit0;
  const pick = G.FN.pick;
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
}));

/* ■ 224_gd_oslin
 * 說明    : 一、人形（100%～60%）：杖擊、召喚人造小妖（每次 3 隻、同場最多 6）、符文牢籠（腳下柔紅預警，困住 1.5 秒）、
 *              三色藥瓶（火／毒／冰，落地留同屬性地面 4 秒）、書頁扇射（5 片）。
 *           二、60%：變身（2 秒無敵，從 1.05 人高長到 2.2 人高）→ 墮落真身（60%～25%）：骨刃三連斬、躍擊（落點預警＋震波）、胸核光束（蓄力兩輪後橫向光束）。
 *           三、25%：轉向水晶打封印。20 秒內打破胸核獲勝——站在他「面向水晶那一側」（胸核正面）傷害 ×2，背後只有 ×0.3；
 *              逾時封印打開，整場重來（不扣道具）。
 *           大船、密林兩幕（劇情過場）等外傳劇情時接。測試：測試選單「外傳頭目：奧斯林」。
 * 素材    : a/p/b_gd_oslin_*.webp（bosses.json；osh_＝人形、osf_＝真身、os_fx_＝特效）、a/p/e_gd_homunculus_0.webp（enemies.json：gd_homunculus）
 * 依賴    : 26_boss（G.BOSS.reg／api）、222_gd_hraes（G.GDB 測試入口）、221_warnfx（柔光圈）
 */
G.MOD(2060, '224_gd_oslin', (function () {
  'use strict';
  const B = G.BOSS; if (!B || !B.api) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, inCircle, hit, walkTo, S, sgn, begin, TK, HH } = B.api, rndA = B.api.rnd;
  const UK = 'b_gd_oslin', U = () => A.get(UK), R = G.FN.unit0;
  const pick = G.FN.pick;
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
    seal: { go(e, m) { m.go = 1; play(e, 'walk', true); },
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
    const bm = FX('fx_beam'); if (bm && v.beam) { const b = v.beam, fr = A.frameAt(Object.assign({}, bm, { loop: true }), b.t * TK), im = u.imgs[fr[7]], a = Math.min(1, b.t / 3, (b.life - b.t) / 6);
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
}));

/* ■ 226_gd_fenrir
 * 說明    : 中央巨岩拴著三條魔繩，芬里爾只能在繩長範圍內活動（範圍外安全）。
 *           一段（三繩、半徑 270）：撲咬、前爪橫掃、嚎叫召兩隻霧狼（同場最多 4）。
 *           二段（66%：掙斷一條，半徑 465）：＋地裂爪（爪尖往前的裂痕）、迴旋古劍（直線飛出再折返）。
 *           三段（33%：掙斷剩下兩條，全島）：＋脫繩奔跑、吞天（1.5 秒預警；畫面左右各 12% 是安全帶，跑到畫面邊緣才躲得掉）。
 *           戰敗：魔繩重新綁上、拖回巨岩沉睡（不死）。測試：測試選單「外傳頭目：芬里爾」。
 * 素材    : a/p/b_gd_fenrir_*.webp（bosses.json：fen_＝本體、fen_fx_＝特效、fen_prop0＝巨岩）、a/p/e_gd_mistwolf_0.webp（enemies.json：gd_mistwolf）
 * 依賴    : 26_boss（G.BOSS.reg／api）、222_gd_hraes（G.GDB 測試入口）、221_warnfx
 */
G.MOD(2080, '226_gd_fenrir', (function () {
  'use strict';
  const B = G.BOSS; if (!B || !B.api) return;
  const GX = () => G.OLB && G.OLB.GX, T5x = () => B.T5 && B.T5(), blow = (x, y, kb, up, dir) => { const g = GX(); if (g) g.blow(x, y, kb, up, dir); };   /* r3.663.0：神級特效／擊退震飛（251） */
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, inCircle, hit, S, sgn, begin, TK, HH } = B.api, rndA = B.api.rnd;
  const UK = 'b_gd_fenrir', U = () => A.get(UK), R = G.FN.unit0;
  const pick = G.FN.pick;
  const CL = n => { const u = U(); return u && u.act['fen_' + n]; };
  const msT = (n, fi) => { const c = CL(n); if (!c) return 30; let ms = 0; for (let i = 0; i < fi && i < c.f.length; i++) ms += c.f[i][6]; return Math.max(1, Math.round(ms / TK)); };
  const durT = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; };
  const fiOf = (c, ms, loop) => { if (!c) return 0; const n = c.f.length, tot = A.dur(c); let t = loop ? ms % tot : Math.min(ms, tot - 1); for (let i = 0; i < n; i++) { t -= c.f[i][6]; if (t < 0) return i; } return n - 1; };
  const locAt = (e, n, key, i) => { const c = CL(n), s = sc(e), L = c && c[key], o = L && L[Math.min(i, L.length - 1)]; if (!o) return [e.x + e.face * HH() * 1.5, e.y - HH()]; return [e.x + o[0] * s * e.face, e.y + o[1] * s]; };
  const dxAt = (e, n, t) => { const c = CL(n); if (!c || !c.dx) return 0; return c.dx[fiOf(c, t * TK)] * sc(e); };
  const say = t => G.DLG.start([{ who: 'gd_fenrir', text: t }]);
  const LINES = { start: '又是一群拿著繩子的騙子……這次，我先咬斷你們的手。', free: '天空……我終於能吞下天空了！', defeat: '……繩子……又來了……' };
  const RAD = [270, 465, 1e9], PROP_S = 0.22083, WPS = 2 * 64 / 420;   /* 世界像素／原圖像素（肩高 420＝2 人高） */
  const fS = (n, k) => { const c = CL(n); return c ? WPS * (k || 1) / c.k : 1; };
  /* 繩長距離：以巨岩地面點為圓心，縱深壓 0.56 */
  const tdist = (v, x, y) => Math.hypot(x - v.rock.x, (y - v.rock.y) / 0.56);
  function clampT(v, e) { const r = RAD[v.ph - 1], d = tdist(v, e.x, e.y); if (d > r) { const k = r / d; e.x = v.rock.x + (e.x - v.rock.x) * k; e.y = v.rock.y + (e.y - v.rock.y) * k; }
    if (!SC.walkable(e.x, e.y)) { const p = SC.snap(e.x, e.y, 'walk', 200); if (p) { e.x = p[0]; e.y = p[1]; } } }
  const unlock = v => { v.dev = null; if (G.CAMLOOK && G.CAMLOOK.fen) G.CAMLOOK = null; };
  const wolves = () => G.E.filter(o => o._fw && o.st !== 'dead' && o.hp > 0);
  const fLen = (v, x, y, ang, L) => { let l = L; for (; l > HH(); l -= 8) { const px = x + Math.cos(ang) * l, py = y + Math.sin(ang) * l / 1.6; if (SC.walkable(px, py) && tdist(v, px, py) < RAD[v.ph - 1] + HH() * 2.5) break; } return l; };

  const MV = {
    bite: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'bite'); m.T = msT('bite', CL('bite').ef); m.L = durT('bite'); m.x0 = e.x; m.y0 = e.y;
        const c = CL('bite'), j = c.jaw[c.ef], s = sc(e); m.cx = e.x + (c.dx[c.ef] * s + j[0] * s) * e.face; m.cy = e.y + (H.y - e.y) * 0.4; circle(m.cx, m.cy, HH() * 0.95, m.T); },
      step(e, m) { e.x = m.x0 + dxAt(e, 'bite', m.t) * e.face; e.y = m.y0 + (m.cy - m.y0) * Math.min(1, m.t / m.T); clampT(e.enc.v, e);
        if (m.t === m.T) { if (B.biteFx) { B.biteFx(m.cx, m.cy - HH() * 0.5, HH() * 2.0, e.face, ['#a8c8e8', '#f0f8ff', '#18202a']); B.impactFx(m.cx, m.cy, 1.2, ['#a8c8e8', '#f0f8ff', '#18202a']); } if (inCircle(m.cx, m.cy, HH() * 0.95)) { hit(e, 1.3); blow(e.x, e.y, 2.4, 0.8, [e.face, 0]); } } return m.t >= m.L; } },   /* r3.663.0：巨口咬合＋擊飛 */
    claw: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'claw'); m.T = msT('claw', CL('claw').ef); m.L = durT('claw'); const p = locAt(e, 'claw', 'paw', CL('claw').ef);
        m.cx = p[0]; m.cy = e.y; circle(m.cx, m.cy, HH() * 1.25, m.T); },
      step(e, m) { if (m.t === m.T) { if (B.clawFx) B.clawFx(m.cx, m.cy - HH() * 0.6, HH() * 2.3, e.face, ['#a8c8e8', '#f0f8ff', '#18202a'], 'CL2'); if (B.crack) B.crack(m.cx, m.cy, 2.0); if (inCircle(m.cx, m.cy, HH() * 1.25)) { hit(e, 1.1); blow(m.cx - e.face * HH(), m.cy, 2.2, 0.5, [e.face, 0]); } } return m.t >= m.L; } },   /* r3.663.0：爪痕＋地裂＋擊退 */
    howl: { go(e, m) { play(e, 'howl'); m.T = msT('howl', CL('howl').ef); m.L = durT('howl'); },
      step(e, m) { if (m.t === m.T) { fx(e, 'fx_howl_ring', e.x, e.y, { s: fS('fx_howl_ring', 2) }); G.SC.shake = Math.max(G.SC.shake || 0, 4);
          const n = Math.min(2, 4 - wolves().length); for (let i = 0; i < n; i++) { const a = (i ? 0.6 : -0.6) + (e.face > 0 ? 0 : Math.PI), r = HH() * 2.2;
            let x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r * 0.5; const p = SC.snap(x, y, 'walk', 160); if (p) [x, y] = p;
            const o = G.spawnOni(x, y, 10 + i * 10, Math.max(1, e.lv - 6), 'gd_mistwolf'); if (o) { o._fw = 1; o.noDrop = 1; o.drop = 0; } } }
        return m.t >= m.L; } },
    rend: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'ground_rend'); m.T = msT('ground_rend', CL('ground_rend').ef); m.L = durT('ground_rend'); const p = locAt(e, 'ground_rend', 'paw', CL('ground_rend').ef);
        m.x0 = p[0]; m.y0 = e.y; m.ang = Math.atan2((H.y - e.y) * 1.6, (H.x - m.x0)); if (Math.cos(m.ang) * e.face < 0.3) m.ang = e.face > 0 ? 0 : Math.PI;
        m.len = fLen(e.enc.v, m.x0, m.y0, m.ang, HH() * 6); m.x1 = m.x0 + Math.cos(m.ang) * m.len; m.y1 = m.y0 + Math.sin(m.ang) * m.len / 1.6; lane(m.x0, m.y0, m.x1, m.y1, HH() * 0.5, m.T); },
      step(e, m) { if (m.t === m.T) { e.enc.v.cracks.push({ x: m.x0, y: m.y0, ang: m.ang, len: m.len, t: 0, life: S(1.4) }); G.SC.shake = Math.max(G.SC.shake || 0, 9); { const t = T5x(); for (let i = 0; i < 5; i++) { const q = (i + 0.6) / 5.2, f = () => B.crack && B.crack(m.x0 + (m.x1 - m.x0) * q, m.y0 + (m.y1 - m.y0) * q, 1.6 + i * 0.25); if (t && i) t.later(i * 3, f); else f(); } if (t) t.later(15, () => GX() && GX().cracks(m.x1, m.y1, 2.8, { P: ['#a8c8e8', '#f0f8ff', '#18202a'] })); }   /* r3.663.0：裂地一路裂開、尾端炸開 */ if (inLane(m.x0, m.y0, m.x1, m.y1, HH() * 0.5)) { hit(e, 1.4); blow(H.x, H.y, 1.4, 1.3, [Math.cos(m.ang), Math.sin(m.ang)]); } }
        return m.t >= m.L; } },
    sword: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'sword_throw'); const c = CL('sword_throw'); m.T = msT('sword_throw', c.ef); m.L = durT('sword_throw');
        const j = locAt(e, 'sword_throw', 'jaw', c.ef); m.jx = j[0]; m.jy = j[1]; m.gy = e.y; const a = Math.atan2((H.y - e.y) * 1.6, H.x - m.jx); m.ang = a;
        m.len = fLen(e.enc.v, m.jx, e.y, a, HH() * 6.5); lane(m.jx, e.y, m.jx + Math.cos(a) * m.len, e.y + Math.sin(a) * m.len / 1.6, HH() * 0.45, m.T, '230,120,60'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) v.sword = { e, x0: m.jx, y0: m.gy, z: m.gy - m.jy, ang: m.ang, len: m.len, t: 0, out: S(0.32), hit: [0, 0] };
        const w = v.sword; if (w && w.e === e) { const k = Math.min(m.L - m.T - 2, w.out * 2); if (m.t >= m.T + k) v.sword = null; }
        return m.t >= m.L; }, stop(e) { e.enc.v.sword = null; } },
    devour: { go(e, m) { const v = e.enc.v, V = SC.view(); e.face = sgn(H.x - e.x) || e.face; play(e, 'devour_charge', true); m.C = S(1.15); m.T = S(1.5); m.L = m.C + durT('devour');
        m.x0 = SC.cam.x - V.vw / 2; m.vw = V.vw; m.y0 = SC.cam.y - V.vh / 2; m.vh = V.vh; v.dev = m; G.CAMLOOK = { x: SC.cam.x, y: SC.cam.y, fen: 1 };   /* 預警開始鎖定畫面（鏡頭不跟，才跑得到畫面邊緣） */ G.UI.toast('吞天——跑到畫面最左或最右！'); },
      step(e, m) { const V2 = SC.view(); m.x0 = SC.cam.x - V2.vw / 2; m.vw = V2.vw; m.y0 = SC.cam.y - V2.vh / 2; m.vh = V2.vh;   /* 鏡頭鎖住中心，但縮放可能變：每格依目前畫面重算 */
        if (m.t === m.C) play(e, 'devour');
        if (m.t === m.T) { const u = (H.x - m.x0) / m.vw; G.SC.shake = Math.max(G.SC.shake || 0, 12); if (u > 0.12 && u < 0.88) { hit(e, 2.6); blow(H.x, H.y, 0, 1.6); } }
        if (m.t >= m.L) { unlock(e.enc.v); return true; } return false; }, stop(e) { unlock(e.enc.v); } },
    snap: { go(e, m) { e.inv = 9999; play(e, 'fetter_snap'); m.T = msT('fetter_snap', CL('fetter_snap').ef); m.L = durT('fetter_snap'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) { const cut = v.ph === 2 ? [2] : [0, 1]; for (const i of cut) { v.str[i] = 0; v.snaps.push({ i, t: 0 }); } G.SC.shake = Math.max(G.SC.shake || 0, 16); { const g = GX(), t = T5x(); if (g) { g.cracks(e.x, e.y, 4.6, { P: ['#a8c8e8', '#f0f8ff', '#18202a'], life: 2200 }); g.flash(0.3); } if (B.roarFx) B.roarFx(e, ['#a8c8e8', '#f0f8ff', '#18202a'], e.face); if (t) for (let i = 0; i < 3; i++) t.later(i * 4, () => t.part('EX2', e.x + (Math.random() - 0.5) * HH() * 3, e.y - HH() * (0.5 + Math.random()), HH() * 1.6, { life: 360, mode: 'lighter', col: '#e8f4ff', a: 0.85, grow: 0.5, spin: 0.02 })); if (inCircle(e.x, e.y, HH() * 3)) blow(e.x, e.y, 3.6, 1.2); }   /* r3.663.0：魔繩崩斷＝地裂＋爆散＋咆哮、近身震飛 */
          G.UI.banner(v.ph === 2 ? '魔繩斷了一條' : '魔繩全斷', v.ph === 2 ? '活動範圍變大了' : '整座島都是牠的範圍'); if (v.ph === 3) say(LINES.free); }
        if (m.t >= m.L) { e.inv = 0; return true; } return false; } }
  };

  function idle(e) { const v = e.enc.v; if (e.st === 'dead') return true; const r = RAD[v.ph - 1], fast = v.ph === 3, d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5);
    let tx = H.x - sgn(H.x - e.x) * HH() * 2.2, ty = H.y; if (tdist(v, tx, ty) > r) { const k = r / tdist(v, tx, ty) * 0.97; tx = v.rock.x + (tx - v.rock.x) * k; ty = v.rock.y + (ty - v.rock.y) * k; }
    const dd = Math.hypot(tx - e.x, (ty - e.y) * 1.4);
    if (dd > 14) { const an = fast ? 'run' : 'walk'; if (e.an !== an) play(e, an, true); B.api.walkTo(e, tx, ty, fast ? 3.4 : 1.6); clampT(v, e); }
    else if (e.an !== 'idle') play(e, 'idle', true);
    if (Math.abs(H.x - e.x) > 20 && d < HH() * 8) e.face = sgn(H.x - e.x); return true; }

  function director(enc) { const v = enc.v, e = R(enc); v.t++; if (enc.cd > 0) enc.cd--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--; fxStep(enc);
    if (!v.norock) rockPush(v);
    if (e.st === 'dead') { if (!v.slept) { v.slept = 1; v.str = [1, 1, 1]; v.sword = null; unlock(v); for (const o of wolves()) { o.hp = 0; o.st = 'dead'; } say(LINES.defeat); }
      const tx = v.rock.x + HH() * 1.6, ty = v.rock.y + HH() * 0.6; if (e.t < S(2)) { e.x += (tx - e.x) * 0.03; e.y += (ty - e.y) * 0.03; } return; }
    if (e.mv) return;
    if (v.ph === 1 && e.hp <= e.hpMax * 0.66 + 1) { v.ph = 2; begin(e, 'snap'); enc.cd = S(1); return; }
    if (v.ph === 2 && e.hp <= e.hpMax * 0.33 + 1) { v.ph = 3; begin(e, 'snap'); enc.cd = S(1); return; }
    if (enc.cd > 0) return;
    const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), reach = tdist(v, H.x, H.y) < RAD[v.ph - 1] + HH() * 2.6;
    let L = d < HH() * 2.6 ? ['bite', 'claw', 'claw'] : ['bite'];
    if (v.ph >= 2) L = L.concat(d < HH() * 2.6 ? ['rend'] : ['rend', 'sword', 'sword']);
    if (!reach && v.ph < 3) L = v.ph >= 2 ? ['sword', 'rend'] : [];
    if (!(v.cd.howl > 0) && wolves().length < 2) { L = ['howl']; v.cd.howl = S(16); }
    if (v.ph === 3 && !(v.cd.dev > 0)) { L = ['devour']; v.cd.dev = S(14); }
    if (!L.length) return; begin(e, pick(L)); enc.cd = S(v.ph === 1 ? rndA(1.0, 1.6) : rndA(0.8, 1.3)); }
  /* 巨岩：主角不能穿過岩石底部 */
  function rockPush(v) { const P = G.H, rx = HH() * 1.0, ry = HH() * 0.34, dx = (P.x - v.rock.x) / rx, dy = (P.y - (v.rock.y - ry * 0.4)) / ry, d = Math.hypot(dx, dy);
    if (d < 1 && d > 0) { P.x = v.rock.x + dx / d * rx; P.y = v.rock.y - ry * 0.4 + dy / d * ry; } }

  function fxStep(enc) { const v = enc.v, w = v.sword;
    if (w) { w.t++; const q = w.t <= w.out ? w.t / w.out : Math.max(0, 2 - w.t / w.out), x = w.x0 + Math.cos(w.ang) * w.len * q, y = w.y0 + Math.sin(w.ang) * w.len * q / 1.6, leg = w.t <= w.out ? 0 : 1;
      w.x = x; w.y = y; if (!w.hit[leg] && Math.abs(H.x - x) < HH() * 0.45 && Math.abs(H.y - y) < 18) w.hit[leg] = hit(w.e, 1.0) ? 1 : 0; }
    for (const c of v.cracks) c.t++; v.cracks = v.cracks.filter(c => c.t < c.life);
    for (const s of v.snaps) s.t++; v.snaps = v.snaps.filter(s => s.t < 24); }

  /* 魔繩：岩石鐵環 → 狼身綁點（三點依當格），拉緊循環 1–4 格、斷開 5–8 格 */
  function drawFetter(u, x0, y0, x1, y1, fr, a) { const c = CL('fx_fetter'), im = u.imgs[fr[7]]; if (!c || !im) return; const ep = c.ep[0], L0 = Math.hypot(ep[1][0] - ep[0][0], ep[1][1] - ep[0][1]) || 1, L = Math.hypot(x1 - x0, y1 - y0);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x0, y0); ctx.rotate(Math.atan2(y1 - y0, x1 - x0)); ctx.scale(L / L0, 0.7); ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], -fr[4] - ep[0][0], -fr[5] - ep[0][1], fr[2], fr[3]); ctx.restore(); }
  function ringPt(v) { return [v.rock.x + (734 - 512) * PROP_S, v.rock.y + (276 - 486) * PROP_S]; }
  function drawUnder(enc) { const v = enc.v, u = U(), e = R(enc), WF = G.WARNFX; if (!u || !e) return;
    const rc = CL('fx_rend_crack'); if (rc) for (const c of v.cracks) { const fr = A.frameAt(rc, c.t * TK), im = u.imgs[fr[7]], a = Math.min(1, (c.life - c.t) / 20); if (!im) continue;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(c.x, c.y); ctx.scale(1, 1 / 1.6); ctx.rotate(c.ang); const k = c.len / (fr[2] - fr[4]); ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], -fr[4] * k, -fr[5] * k * 0.6, fr[2] * k, fr[3] * k * 0.6); ctx.restore(); }
    if (WF && v.ph < 3 && e.st !== 'dead') { const r = RAD[v.ph - 1]; ctx.save(); ctx.globalAlpha = 0.5; WF.ring(ctx, v.rock.x, v.rock.y, r, r * 0.56, '200,170,255', 0.35, 1.5); ctx.restore(); } }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    /* 魔繩 */
    const ff = CL('fx_fetter'), c = CL(e.an), [rx, ry] = ringPt(v);
    if (ff && c && c.bind) { const i = fiOf(c, e.at, e.aloop || c.loop), bp = c.bind[Math.min(i, c.bind.length - 1)], s = sc(e);
      const taut = ff.f[(v.t >> 3) % 4];
      for (let k = 0; k < 3; k++) { const b = bp && bp[k]; if (!b) continue; const x1 = e.x + b[0] * s * e.face, y1 = e.y + b[1] * s;
        if (v.str[k]) drawFetter(u, rx, ry, x1, y1, taut, 1);
        const sn = v.snaps.find(q => q.i === k); if (sn) drawFetter(u, rx, ry, x1, y1, ff.f[4 + Math.min(3, sn.t >> 2)], 1 - sn.t / 24); } }
    /* 迴旋古劍 */
    const sw = CL('fx_spinning_sword'), w = v.sword; if (sw && w && w.x !== undefined) A.draw(u, sw.f[(w.t >> 1) % 8], w.x, w.y - w.z, fS('fx_spinning_sword', 54 / 228 * 2), false, 1);
    /* 吞天：鎖定畫面；中間 76% 是危險區，左右 12% 安全帶 */
    const m = v.dev; if (m) { const q = Math.min(1, m.t / m.T), WF = G.WARNFX, x0 = m.x0, vw = m.vw;
      ctx.save(); ctx.globalAlpha = 0.18 + 0.22 * q; ctx.fillStyle = 'rgb(150,20,30)'; ctx.fillRect(x0 + vw * 0.12, m.y0, vw * 0.76, m.vh); ctx.restore();
      if (WF) { WF.mark(ctx, x0 + vw * 0.06, H.y, vw * 0.05, HH() * 0.3, '160,230,180', true, '安全', v.t); WF.mark(ctx, x0 + vw * 0.94, H.y, vw * 0.05, HH() * 0.3, '160,230,180', true, '安全', v.t); }
      const dj = CL('fx_devour_jaw'); if (dj) { const fi = m.t < m.C ? 0 : Math.min(7, Math.floor((m.t - m.C) * TK / 88)), fr = dj.f[fi], k = vw * 0.76 / (fr[2] || 1);
        A.draw(u, fr, x0 + vw / 2, m.y0 + m.vh / 2, Math.min(k, m.vh / (fr[3] || 1)) * 1.1, false, 0.55 + 0.45 * q); } } }
  /* 巨岩：跟角色一起依地面 y 排序（掛在 48_occlude 的排序清單上；B.enc.D.props 回傳 [{y, fn}]） */
  function props(enc) { const v = enc.v, u = U(), rk = CL('prop0'); if (!u || !rk || v.norock) return [];   /* v.norock＝諸神黃昏決戰（裂空之丘沒有巨岩） */ return [{ y: v.rock.y, fn: () => A.draw(u, rk.f[0], v.rock.x, v.rock.y, PROP_S / rk.k, false, 1) }]; }
  if (G.OCC && !G.OCC._bp) { const oa = G.OCC.add.bind(G.OCC), od = G.OCC.draw.bind(G.OCC); G.OCC._bp = 1;
    G.OCC.add = function (L) { oa(L); const enc = B.enc; if (enc && enc.D.props) for (const p of enc.D.props(enc)) L.push({ y: p.y, oc: p }); };
    G.OCC.draw = function (o) { return o && o.fn ? o.fn() : od(o); }; }

  B.reg('gd_fenrir', { kit: { melee: { an: 'claw', off: 1.6, r: 2.0, n: 2, part: 'SL2', w: 3.0, P: ['#7fd0ff', '#eefaff', '#14303e'], m: 1.0, kb: 1.2 }, close: { an: 'run', at: 0.28, max: 5.0, v: 30, jump: 1, stop: 1.6 },
      burst: { name: '芬里爾　魔狼狂襲！', seq: ['bite', 'claw', 'rend'] } },   /* r3.589.0：普攻／近身／爆發 */
    name: '芬里爾', sub: '魔狼', unit: UK, foes: ['gd_mistwolf'], hpK: 16, atkK: 1.75, nat: 1, dir: 'r', gd: 1,
    actors: [{ id: 'fen', name: '芬里爾', size: 2.557, moves: [] }], mv: MV, director, drawUnder, drawOver, idle, props,
    floor: e => { const v = e.enc && e.enc.v; if (!v) return null; return v.ph === 1 ? e.hpMax * 0.66 : v.ph === 2 ? e.hpMax * 0.33 : null; },
    init(enc) { const e = R(enc), n = SC.def.nodes || {}, rk = n.rock || [836, 549]; enc.name = '魔狼 芬里爾';
      enc.v = { ph: 1, cd: { howl: S(4), dev: S(4) }, t: 0, str: [1, 1, 1], snaps: [], cracks: [], sword: null, dev: null, rock: { x: rk[0], y: rk[1] } };
      e.x = 868; e.y = 603; clampT(enc.v, e); e.face = sgn(H.x - e.x) || -1;
      G.STORY.later(30, () => say(LINES.start)); },
    tkInit(enc) { const v = enc.v; v.ph = 3; v.str = [0, 0, 0]; v.norock = 1; v.slept = 1; },   /* 天下爭霸：不拴在巨岩上（同諸神黃昏決戰） */
    finish(enc) { const v = enc.v; v.sword = null; unlock(v); v.cracks = []; for (const o of wolves()) { o.hp = 0; o.st = 'dead'; } } });

  const en0 = SC.enter.bind(SC); SC.enter = function () { if (G.CAMLOOK && G.CAMLOOK.fen) G.CAMLOOK = null; return en0.apply(SC, arguments); };
  if (G.GDB) G.GDB.L.gd_fenrir = { map: 'G14', at: [868, 603], name: '芬里爾' };
}));

/* ■ 227_gd_jorm
 * 說明    : 巨蛇頭在礁岩左右兩側海面輪流出水：先冒泡預警 → 破水 → 竄咬／三連噴毒（落地留毒池）→ 露頭 2 秒（只有這時打得到）→ 潛回。潛水時會甩尾直線拍擊。
 *           二段（60%）：＋身體拱橋（橋上兩片逆鱗，兩片都打碎＝大傷害＋暈眩 3 秒）、巨浪（從一側掃過全場：站中央高處或翻滾閃過）。
 *           三段（25%）：＋環世之勒（蛇身沿礁岩外圈收緊，圈外是禁區；時限內打碎身上兩片逆鱗＝暈眩，逾時＝全場重擊）。
 *           戰敗：咬住自己的尾巴沉回海底。測試：測試選單「外傳頭目：耶夢加得」。
 * 素材    : a/p/b_gd_jorm_*.webp（bosses.json：jor_＝頭頸／甩尾、jor_part_＝拱身／逆鱗／蛇身、jor_fx_＝特效）
 * 依賴    : 26_boss（G.BOSS.reg／api、preDamage）、222_gd_hraes（G.GDB）、221_warnfx、226_gd_fenrir（D.props 排序掛勾）
 */
G.MOD(2090, '227_gd_jorm', (function () {
  'use strict';
  const B = G.BOSS; if (!B || !B.api) return;
  const GX = () => G.OLB && G.OLB.GX, T5x = () => B.T5 && B.T5(), blow = (x, y, kb, up, dir) => { const g = GX(); if (g) g.blow(x, y, kb, up, dir); };   /* r3.663.0：神級特效／擊退震飛（251） */
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, inCircle, hit, S, sgn, begin, TK, HH } = B.api, rndA = B.api.rnd;
  const UK = 'b_gd_jorm', U = () => A.get(UK), R = G.FN.unit0;
  const pick = G.FN.pick;
  const CL = n => { const u = U(); return u && u.act['jor_' + n]; };
  const msT = (n, fi) => { const c = CL(n); if (!c) return 30; let ms = 0; for (let i = 0; i < fi && i < c.f.length; i++) ms += c.f[i][6]; return Math.max(1, Math.round(ms / TK)); };
  const durT = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; };
  const fiOf = (c, ms, loop) => { if (!c) return 0; const n = c.f.length, tot = A.dur(c); let t = loop ? ms % tot : Math.min(ms, tot - 1); for (let i = 0; i < n; i++) { t -= c.f[i][6]; if (t < 0) return i; } return n - 1; };
  const WPS = 2.2 * 64 / 360, K = 1.1494, OX = 98.29, OY = 52.24;   /* 頭高 360＝2.2 人高；場地設計座標 960×400 → G15 */
  const DZ = (x, y) => [OX + x * K, OY + y * K];
  const fS = (n, k) => { const c = CL(n); return c ? WPS * (k || 1) / c.k : 1; };
  const say = t => G.DLG.start([{ who: '', text: t }]);
  const HIGH = [[567, 287], [605, 255], [684, 240], [755, 256], [794, 279], [736, 296], [645, 304], [595, 297]];
  const SIDE = { l: { w: DZ(68, 317), hp: [268, 336], face: 1 }, r: { w: DZ(892, 317), hp: [1032, 336], face: -1 } };
  const inHigh = (x, y) => G.inPoly(x, y, HIGH);
  const scales = () => G.E.filter(o => o.scl && !o.gone);

  /* 逆鱗（拱橋／環世之勒上的可打目標）：放進 G.E 讓主角的攻擊打得到，但不算頭目單位 */
  function mkScale(enc, id, x, y, rot) { const e0 = R(enc); const o = { type: e0.type, bb: 1, enc, D: e0.D, actor: 'jor', name: '逆鱗', unit: UK, size: 0.5, vh: e0.vh, ratio: 0.5, x, y, lv: e0.lv, atk: 1, def: 1,
      hp: 1e9, hpMax: 1e9, face: 1, st: 'walk', t: 0, at: 0, an: 'idle', aloop: true, delay: 0, flash: 0, kb: 0, alpha: 1, nobar: 1, scl: id, rot: rot || 0, idx: 9, ph: 0, brk: 0 };
    G.E.push(o); return o; }
  function clearScales() { G.E = G.E.filter(o => !o.scl); }
  function breakScale(o) { const enc = o.enc, v = enc.v, e = R(enc); if (o.gone) return; o.gone = 1; o.alpha = 0; o.st = 'dead'; G.E = G.E.filter(x => x !== o);
    fx(e, 'fx_scale_break', o.x, o.y - HH() * 0.6, { s: fS('fx_scale_break', 1.4) }); G.SC.shake = Math.max(G.SC.shake || 0, 5);
    if (!scales().length) { G.UI.toast('兩片逆鱗都碎了！'); e.hp = Math.max(e.hpMax * (v.ph === 2 ? 0.25 : 0) + 1, e.hp - e.hpMax * 0.07); e.flash = 10;
      if (v.coil) { v.coil = null; } if (v.bridge) v.bridge.down = 1; if (e.mv) B.api.end(e); begin(e, 'stun'); } else G.UI.toast('逆鱗碎了一片'); }

  const show = (e, on) => { e.alpha = on || (e.enc && e.enc.v && e.enc.v.tk) ? 1 : 0.01; };   /* alpha 0 會被 09_main 從 G.E 移除，潛水用 0.01 */
  function place(e, sd) { const v = e.enc.v; if (v.tk) { e.face = sgn(H.x - e.x) || e.face; return; } const s = SIDE[sd]; v.sd = sd; v.wx = s.w[0]; v.wy = s.w[1]; e.x = s.hp[0]; e.y = s.hp[1]; e.face = s.face; }

  const MV = {
    /* 出水攻擊一輪：冒泡 → 破水 → 咬／噴 → 露頭 2 秒 → 潛回 */
    head: { go(e, m) { const v = e.enc.v; place(e, H.x < 650 ? (Math.random() < 0.7 ? 'l' : 'r') : (Math.random() < 0.7 ? 'r' : 'l')); e.inv = 9999; show(e, 0);
        fx(e, 'fx_water_bubbles', v.wx, v.wy, { s: fS('fx_water_bubbles', 1.6), life: S(0.9) }); m.atk = Math.random() < 0.5 ? 'strike' : 'spit'; m.p = 0; m.t0 = 0; },
      step(e, m) { const v = e.enc.v, t = m.t - m.t0;
        if (m.p === 0 && t >= S(0.8)) { m.p = 1; m.t0 = m.t; show(e, 1); play(e, 'rise'); fx(e, 'fx_splash', v.wx, v.wy, { s: fS('fx_splash', 1.4) }); }
        else if (m.p === 1 && t >= durT('rise')) { m.p = 2; m.t0 = m.t; play(e, m.atk); const c = CL(m.atk); m.T = msT(m.atk, c.ef); m.L = durT(m.atk);
          if (m.atk === 'strike') { const s = v.tk ? { hp: [e.x, e.y], face: e.face } : SIDE[v.sd], dx = Math.max(-HH() * 6, Math.min(HH() * 6, H.x - s.hp[0])); m.tx = s.hp[0] + (Math.abs(dx) < HH() ? s.face * HH() * 2 : dx); m.ty = H.y; const p = SC.snap(m.tx, m.ty, 'walk', 120); if (p) [m.tx, m.ty] = p; circle(m.tx, m.ty, HH() * 1.15, m.T); }
          else { m.pts = [[H.x, H.y]].concat([0, 1].map(() => { const a = Math.random() * 6.283; return SC.snap(H.x + Math.cos(a) * HH() * 2.2, H.y + Math.sin(a) * HH() * 0.8, 'walk', 100) || [H.x, H.y]; })); m.pts.forEach(p => circle(p[0], p[1], HH() * 0.8, m.T + S(0.7), '150,210,80')); } }
        else if (m.p === 2) { if (t === m.T) { if (m.atk === 'strike') { if (inCircle(m.tx, m.ty, HH() * 1.15)) hit(e, 1.5); G.SC.shake = Math.max(G.SC.shake || 0, 5); }
            else { const mo = locW(e, 'spit', 'mouth', CL('spit').ef); m.pts.forEach((p, i) => v.globs.push({ e, x0: mo[0], y0: mo[1], x1: p[0], y1: p[1], t: 0, life: Math.round([670, 800, 570][i] / TK) })); } }
          if (t >= m.L) { m.p = 3; m.t0 = m.t; e.inv = 0; play(e, 'idle', true); } }
        else if (m.p === 3 && t >= S(2)) { m.p = 4; m.t0 = m.t; e.inv = 9999; play(e, 'sink'); }
        else if (m.p === 4 && t >= durT('sink')) { show(e, 0); fx(e, 'fx_splash', v.wx, v.wy, { s: fS('fx_splash', 1.2) }); return true; }
        return false; } },
    /* 甩尾：從主角最近的海面直線拍向礁岩 */
    tail: { go(e, m) { const v = e.enc.v; show(e, 0); e.inv = 9999; m.sx = Math.max(240, Math.min(1060, H.x + (Math.random() - 0.5) * HH() * 3)); m.sy = 432; m.tx = H.x; m.ty = H.y; if (v.tk) { m.sx = e.x; m.sy = e.y + 6; }
        const dx = m.tx - m.sx, dy = (m.ty - m.sy) * 1.6, L = Math.hypot(dx, dy) || 1, L2 = Math.max(L, HH() * 4.2); m.x1 = m.sx + dx / L * L2; m.y1 = m.sy + dy / L * L2 / 1.6;
        m.T = S(0.9) + msT('tail', CL('tail').ef); m.L = S(0.9) + durT('tail'); m.f = sgn(dx) || 1; lane(m.sx, m.sy, m.x1, m.y1, HH() * 0.55, m.T);
        fx(e, 'fx_water_bubbles', m.sx, m.sy, { s: fS('fx_water_bubbles', 1.2), life: S(0.9) }); },
      step(e, m) { const v = e.enc.v; if (m.t === S(0.9)) v.tail = { x: m.sx, y: m.sy, f: m.f, t: 0 };
        if (m.t === m.T) { fx(e, 'fx_splash', m.x1, m.y1, { s: fS('fx_splash', 0.8) }); G.SC.shake = Math.max(G.SC.shake || 0, 6); if (inLane(m.sx, m.sy, m.x1, m.y1, HH() * 0.55)) hit(e, 1.3); }
        if (m.t >= m.L) { v.tail = null; return true; } return false; }, stop(e) { e.enc.v.tail = null; } },
    /* 身體拱橋：橋上兩片逆鱗，12 秒內打碎 */
    bridge: { go(e, m) { const v = e.enc.v; show(e, 0); e.inv = 9999; v.bridge = { t: 0, life: S(12), down: 0 }; clearScales();
        [[245, 203, -28], [708, 211, 27]].forEach(([x, y, r], i) => { const p = DZ(x, y); mkScale(e.enc, 'b' + i, p[0], p[1] + 34, r); });
        fx(e, 'fx_splash', DZ(110, 341)[0], 436, { s: fS('fx_splash', 1.2) }); fx(e, 'fx_splash', DZ(850, 341)[0], 436, { s: fS('fx_splash', 1.2) }); G.UI.banner('身體拱橋', '打碎拱身上的兩片逆鱗'); },
      step(e, m) { const v = e.enc.v, b = v.bridge; if (!b) return true; b.t++; if (b.down || b.t >= b.life) { v.bridge = null; clearScales(); return true; } return false; },
      stop(e) { const v = e.enc.v; v.bridge = null; clearScales(); } },
    /* 巨浪：從一側掃過全場；站在中央高處或翻滾閃過 */
    wave: { go(e, m) { const v = e.enc.v; show(e, 0); e.inv = 9999; m.dir = H.x < 650 ? 1 : -1; m.T = S(1.2); m.L = m.T + S(2.2); circle(680, 272, HH() * 0.9, m.T, '120,220,200'); v.hiMark = m.L; G.UI.toast('巨浪來了——站上中央高處！'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) v.wave = { dir: m.dir, t: 0, life: m.L - m.T, hit: 0, e };
        if (m.t >= m.L) { v.wave = null; return true; } return false; }, stop(e) { e.enc.v.wave = null; } },
    /* 環世之勒：外圈收緊，時限內打碎兩片逆鱗 */
    coil: { go(e, m) { const v = e.enc.v; show(e, 0); e.inv = 9999; clearScales(); v.coil = { t: 0, life: S(9), hit: 0 }; [3.86415896, -0.69115038].forEach((a, i) => { const o = mkScale(e.enc, 'c' + i, 0, 0, 0); o.ang = a; });
        coilPos(v); G.UI.banner('環世之勒', '圈外是禁區——時限內打碎兩片逆鱗'); { const g = GX(), r = ring(v); if (g) { g.darken(0.3, S(1.2)); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, x = r.x + Math.cos(a) * r.rx, y = r.y + Math.sin(a) * r.ry; (T5x() ? T5x().later : (n, f) => f())(i * 3, () => g.cracks(x, y, 2.2, { P: ['#6fbf9a', '#e0fff0', '#0a2418'] })); } } G.SC.shake = Math.max(G.SC.shake || 0, 10); } },   /* r3.663.0：蛇身收圈＝圈線一路地裂 */
      step(e, m) { const v = e.enc.v, c = v.coil; if (!c) return true; c.t++; coilPos(v);
        const r = ring(v); if (c.t % 30 === 0 && !inEll(H.x, H.y, r)) hit(e, 0.5);
        if (c.t >= c.life) { G.SC.shake = Math.max(G.SC.shake || 0, 18); hit(e, 3.0); blow(H.x, H.y, 0, 1.8); { const g = GX(); if (g) { g.cracks(H.x, H.y, 3.6, { P: ['#6fbf9a', '#e0fff0', '#0a2418'] }); g.flash(0.3); } } G.UI.toast('被巨蛇勒緊了！'); v.coil = null; clearScales(); return true; } return false; },
      stop(e) { const v = e.enc.v; v.coil = null; clearScales(); } },
    /* 暈眩：頭擱在礁岩邊 3 秒（打得到） */
    stun: { go(e, m) { const v = e.enc.v; place(e, H.x < 650 ? 'l' : 'r'); show(e, 1); e.inv = 0; play(e, 'stunned', true); m.L = S(3); fx(e, 'fx_splash', v.wx, v.wy, { s: fS('fx_splash', 1.4) }); },
      step(e, m) { if (m.t >= m.L) { e.inv = 9999; play(e, 'sink'); m.sk = 1; } if (m.sk && m.t >= m.L + durT('sink')) { show(e, 0); return true; } return false; } }
  };
  function locW(e, n, key, i) { const c = CL(n), s = sc(e), v = e.enc.v, L = c && c[key], o = L && L[Math.min(i, L.length - 1)]; if (!o) return [v.wx, v.wy - HH() * 2]; return [v.wx + o[0] * s * e.face, v.wy + o[1] * s]; }
  const ring = v => { const q = v.coil ? Math.min(1, v.coil.t / v.coil.life) : 0, c = DZ(480, 257); return { x: c[0], y: c[1], rx: (453 + (295 - 453) * q) * K, ry: (151 + (87 - 151) * q) * K }; };
  const inEll = (x, y, r) => ((x - r.x) / r.rx) ** 2 + ((y - r.y) / r.ry) ** 2 < 1;
  function coilPos(v) { const r = ring(v); for (const o of scales()) if (o.ang !== undefined) { o.x = r.x + r.rx * Math.cos(o.ang); o.y = r.y + r.ry * Math.sin(o.ang); const p = SC.snap(o.x, o.y, 'walk', 200); if (p) { o.x = p[0]; o.y = p[1]; } } }

  function director(enc) { const v = enc.v, e = R(enc); v.t++; if (enc.cd > 0) enc.cd--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--; fxStep(enc);
    if (e.st === 'dead') { show(e, 1); if (!v.end) { v.end = 1; clearScales(); v.coil = v.bridge = v.wave = v.tail = null; v.globs = []; v.pools = []; say('（地面傳來最後一次震動。）'); } return; }
    if (e.mv) return;
    if (v.tk) { if (enc.cd > 0) return; begin(e, pick(['head', 'head', 'tail'])); enc.cd = S(rndA(0.8, 1.3)); return; }   /* 天下爭霸：拱橋、巨浪、環世之勒綁暴風海礁岩的座標，不放 */
    if (v.ph === 1 && e.hp <= e.hpMax * 0.6 + 1) { v.ph = 2; G.UI.banner('世界巨蛇', '牠開始用整個身體作戰'); enc.cd = S(1); }
    if (v.ph === 2 && e.hp <= e.hpMax * 0.25 + 1) { v.ph = 3; enc.cd = S(1); v.cd.coil = 0; }
    if (enc.cd > 0) return;
    let k = pick(['head', 'head', 'tail']);
    if (v.ph >= 2 && !(v.cd.bridge > 0)) { k = 'bridge'; v.cd.bridge = S(24); } else if (v.ph >= 2 && !(v.cd.wave > 0)) { k = 'wave'; v.cd.wave = S(15); }
    if (v.ph >= 3 && !(v.cd.coil > 0)) { k = 'coil'; v.cd.coil = S(26); }
    begin(e, k); enc.cd = S(k === 'head' ? rndA(0.6, 1.0) : rndA(1.0, 1.5)); }

  function fxStep(enc) { const v = enc.v;
    for (const g of v.globs) { g.t++; if (g.t === g.life) { if (inCircle(g.x1, g.y1, HH() * 0.8)) hit(g.e, 0.8); v.pools.push({ e: g.e, x: g.x1, y: g.y1, t: 0, life: S(6) }); } }
    v.globs = v.globs.filter(g => g.t < g.life);
    for (const p of v.pools) { p.t++; if (p.t % 30 === 0 && p.t < p.life - 20 && inCircle(p.x, p.y, HH() * 0.72)) hit(p.e, 0.3); } v.pools = v.pools.filter(p => p.t < p.life);
    const w = v.wave; if (w) { w.t++; const fx0 = waveX(w); if (!w.hit && Math.abs(H.x - fx0) < HH() * 0.5 && !inHigh(H.x, H.y)) w.hit = hit(w.e, 1.6) ? 1 : 0; }
    if (v.tail) v.tail.t++; }
  const waveX = w => { const q = w.t / w.life, W = SC.def.w; return w.dir > 0 ? -120 + (W + 240) * q : W + 120 - (W + 240) * q; };

  function loopFr(c, t, a, b) { if (t < a) return c.f[t]; return c.f[a + (t - a) % (b - a + 1)]; }
  function drawUnder(enc) { const v = enc.v, u = U(), e = R(enc), WF = G.WARNFX; if (!u || !e) return;
    /* 禁區（圈外）與蛇身遠半圈 */
    if (v.coil) { const r = ring(v), d = SC.def; ctx.save(); ctx.fillStyle = 'rgba(150,20,40,0.28)'; ctx.beginPath(); ctx.rect(0, 0, d.w, d.h); ctx.ellipse(r.x, r.y, r.rx, r.ry, 0, 0, 6.283, true); ctx.fill('evenodd'); ctx.restore(); drawCoil(u, r, true); }
    const pc = CL('fx_venom_pool'); if (pc) for (const p of v.pools) { const k = Math.floor(p.t * TK / 120), fr = p.t > p.life - 20 ? pc.f[6 + Math.min(1, (p.t - p.life + 20) >> 3)] : loopFr(pc, k, 2, 5); A.draw(u, fr, p.x, p.y, fS('fx_venom_pool', 0.75), false, 0.95); }
    if (WF && v.wave) WF.mark(ctx, 680, 272, HH() * 1.4, HH() * 0.5, '120,220,200', true, '高處', v.t);
    if (v.bridge) { const ab = CL('part_seg_arch'), p = DZ(480, 341); if (ab) { const fr = ab.f[0], im = u.imgs[fr[7]], sx = 994 * K / 1024 / ab.k, sy = 267 * K / 512 / ab.k, a = Math.min(1, v.bridge.t / 20);   /* 拱身：設計稿 994×267（非等比） */
      if (im) { ctx.save(); ctx.globalAlpha = 0.95 * a; ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], p[0] - fr[4] * sx, p[1] - fr[5] * sy, fr[2] * sx, fr[3] * sy); ctx.restore(); } } } }
  function drawCoil(u, r, far) { const c = CL('part_seg_coil'); if (!c) return; const fr = c.f[0], im = u.imgs[fr[7]]; if (!im) return; const N = 36;
    for (let i = 0; i < N; i++) { const a0 = i / N * 6.283, a1 = (i + 1) / N * 6.283, am = (a0 + a1) / 2; if (far !== (Math.sin(am) < 0)) continue;
      const x0 = r.x + r.rx * Math.cos(a0), y0 = r.y + r.ry * Math.sin(a0), x1 = r.x + r.rx * Math.cos(a1), y1 = r.y + r.ry * Math.sin(a1), L = Math.hypot(x1 - x0, y1 - y0);
      ctx.save(); ctx.translate((x0 + x1) / 2, (y0 + y1) / 2); ctx.rotate(Math.atan2(y1 - y0, x1 - x0)); const k = L * 1.25 / fr[2], h = HH() * 0.9; ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], -fr[2] * k / 2, -h * 0.75, fr[2] * k, h); ctx.restore(); } }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    if (v.coil) drawCoil(u, ring(v), false);
    const gc = CL('fx_venom_glob'); if (gc) for (const g of v.globs) { const q = g.t / g.life, x = g.x0 + (g.x1 - g.x0) * q, y = g.y0 + (g.y1 - g.y0) * q - Math.sin(q * Math.PI) * HH() * 1.6; A.draw(u, gc.f[(g.t >> 2) % 8], x, y, fS('fx_venom_glob', 0.9), false, 1); }
    const tc = CL('tail'); if (tc && v.tail) { const fr = A.frameAt(tc, v.tail.t * TK); A.draw(u, fr, v.tail.x, v.tail.y, WPS / tc.k * 1.3, v.tail.f < 0, 1); }
    const wc = CL('fx_tidal_wave'); if (wc && v.wave) { const w = v.wave, k = Math.floor(w.t * TK / 100), fr = w.t > w.life - 16 ? wc.f[6 + Math.min(1, (w.t - w.life + 16) >> 3)] : loopFr(wc, k, 2, 5), x = waveX(w);
      for (const y of [300, 360, 420]) A.draw(u, fr, x, y, fS('fx_tidal_wave', 0.85), w.dir < 0, 0.9); }
    if (v.coil) { const t = Math.ceil((v.coil.life - v.coil.t) / 60); G.txt('環世之勒 ' + t, 650, 200, 13, t <= 3 ? '#ff8a6a' : '#cfe8ff', 'center'); } }
  /* 頭頸畫在海面錨點（實體座標放在礁岩邊緣，近戰打得到） */
  function drawSelf(e) { const u = U(); if (!u) return true;
    if (e.scl) { const rs = CL('part_reverse_scale'); if (rs && !e.gone) { ctx.save(); ctx.translate(e.x, e.y - (e.ang === undefined ? 34 : HH() * 0.5)); ctx.rotate(e.rot * Math.PI / 180); A.draw(u, rs.f[0], 0, 0, fS('part_reverse_scale', 1.6), false, 1);
        ctx.restore(); if (e.flash > 0) e.flash--; G.WARNFX && G.WARNFX.ring(ctx, e.x, e.y, HH() * 0.45, HH() * 0.16, '255,210,120', 0.6, 1.5); } return true; }
    const v = e.enc && e.enc.v; if (!v || e.alpha < 0.02) return true; const c = CL(e.an) || CL('idle'), i = fiOf(c, e.at, e.aloop || c.loop); if (c.hid && c.hid[i]) return true;
    const fr = c.f[i], fl = B.api.flip(e.face, e.D.nat), s = sc(e); A.draw(u, fr, v.wx, v.wy, s, fl, e.alpha);
    if (v.tk && e.st !== 'dead') { const wb = CL('fx_water_bubbles'); if (wb) { const q = [0, 1, 2, 1][(G.t >> 4) % 4], w = fS('fx_water_bubbles', 2.2); A.draw(u, wb.f[Math.min(q, wb.f.length - 1)], v.wx + e.face * HH() * 0.1, v.wy + 14, w, false, 1); } }   /* 天下爭霸：陸地上從水漩裡探出頭，蓋住脖子底部的平切口 */
    if (e.flash > 0) { const w = A.white(u, fr); ctx.save(); ctx.globalAlpha = e.flash / 10; if (fl) { ctx.translate(v.wx * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(w, v.wx - fr[4] * s * (fr[8] || 1), v.wy - fr[5] * s * (fr[8] || 1), fr[2] * s * (fr[8] || 1), fr[3] * s * (fr[8] || 1)); ctx.restore(); }
    return true; }

  B.reg('gd_jorm', { kit: { burst: { name: '耶夢加得　巨蛇連擊！', seq: ['head', 'tail', 'head'] } },   /* r3.589.0：普攻／近身／爆發 */
    name: '耶夢加得', sub: '世界巨蛇', unit: UK, hpK: 17, atkK: 1.8, nat: 1, dir: 'r', gd: 1,
    actors: [{ id: 'jor', name: '耶夢加得', size: 4.797, moves: [] }], mv: MV, director, drawUnder, drawOver, drawSelf,
    tkWalk: 1, tkInit(enc) { const e = R(enc), v = enc.v; v.tk = 1; Object.defineProperty(v, 'wx', { get: () => e.x, set() {} }); Object.defineProperty(v, 'wy', { get: () => e.y, set() {} }); let iv = 0; Object.defineProperty(e, 'inv', { get: () => iv, set: q => { iv = q > 5000 ? 0 : q; }, configurable: true, enumerable: true }); e.alpha = 1; e.nobar = 0; },   /* 天下爭霸：蛇頭就在自己站的位置，一直看得到、打得到、走得動 */
    idle: e => { if (e.scl) return true; if (e.an !== 'idle' && !e.mv && e.alpha > 0) play(e, 'idle', true); return true; },
    preDamage(e) { if (e.scl) { breakScale(e); return true; } return false; },
    floor: e => { const v = e.enc && e.enc.v; if (!v) return null; return v.ph === 1 ? e.hpMax * 0.6 : v.ph === 2 ? e.hpMax * 0.25 : null; },
    init(enc) { const e = R(enc); enc.name = '世界巨蛇 耶夢加得';
      enc.v = { ph: 1, sd: 'l', wx: 0, wy: 0, cd: { bridge: S(2), wave: S(6), coil: 0 }, t: 0, globs: [], pools: [], tail: null, wave: null, bridge: null, coil: null };
      place(e, 'r'); show(e, 0); e.inv = 9999; e.nobar = 1; G.H.x = 520; G.H.y = 320; },
    finish(enc) { const v = enc.v; clearScales(); v.globs = []; v.pools = []; v.wave = v.tail = v.bridge = v.coil = null; } });

  if (G.GDB) G.GDB.L.gd_jorm = { map: 'G15', at: [760, 320], name: '耶夢加得' };
}));

/* ■ 228_gd_hel
 * 說明    : 一段：冥犬加姆出戰（撲咬、連續三撲、冥火吐息），赫爾坐在骨王座上每 15 秒一次「生死審判」。
 *           二段（加姆伏地）：赫爾離座下場（冥冰鐮橫掃、亡者之手 ×5 定身 1 秒、指甲碎片扇射），審判改每 10 秒。
 *           三段（赫爾 30%）：開啟冥界之門（門半開，亡魂從門洞飛向主角，可打散）；最後的審判——地面生死兩側連換三次。
 *           生死審判：頭上出現「生」或「死」印記，地面左＝生（枯白）、右＝死（青黑）；印記和腳下那一側相同＝安全，相反＝重擊；壓在中線算前一次那側。
 *           戰敗：赫爾收鐮返座、門關上；兩人都存活。測試：測試選單「外傳頭目：赫爾與加姆」。
 * 素材    : a/p/b_gd_hel_*.webp（bosses.json：hel_／garm_＝角色、hel_fx_＝特效、hel_gate_half_open＝門片）
 * 依賴    : 26_boss（G.BOSS.reg／api、preDamage）、222_gd_hraes（G.GDB）、221_warnfx
 */
G.MOD(2100, '228_gd_hel', (function () {
  'use strict';
  const B = G.BOSS; if (!B || !B.api) return;
  const GX = () => G.OLB && G.OLB.GX, T5x = () => B.T5 && B.T5(), blow = (x, y, kb, up, dir) => { const g = GX(); if (g) g.blow(x, y, kb, up, dir); };   /* r3.663.0：神級特效／擊退震飛（251） */
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, inCircle, hit, S, sgn, begin, TK, HH } = B.api, rndA = B.api.rnd;
  const UK = 'b_gd_hel', U = () => A.get(UK);
  const pick = G.FN.pick;
  const CL = n => { const u = U(); return u && u.act[n]; };
  const msT = (n, fi) => { const c = CL(n); if (!c) return 30; let ms = 0; for (let i = 0; i < fi && i < c.f.length; i++) ms += c.f[i][6]; return Math.max(1, Math.round(ms / TK)); };
  const durT = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; };
  const evT = (n, j) => { const c = CL(n); return c ? msT(n, (c.evs || [c.ef])[j || 0]) : 30; };
  const fS = (n, w) => { const c = CL(n); return c ? w / c.k : 1; };   /* w＝世界像素／原圖像素 */
  const loc = (e, n, key, i) => { const c = CL(e.actor + '_' + n), s = sc(e), L = c && c[key], o = L && L[Math.min(i, L.length - 1)]; if (!o) return [e.x + e.face * HH() * 0.8, e.y - HH() * 0.6]; return [e.x + o[0] * s * e.face, e.y + o[1] * s]; };
  const K = 64 / 116; let SPLIT = 1024 * K, GATE = [684 * K, 33 * K], SOUL0 = [1018 * K, 365 * K], THRONE = [1024 * K, 656 * K];   /* r3.826：天下爭霸改成跟著赫爾的位置 */
  const TKON = () => !!(G.TK && G.TK.LIVE && G.TK.LIVE.on);
  const say = (t, who) => G.DLG.start([{ who: who || '赫爾', text: t }]);
  const LINES = { intro: '活著的人，不該走到這裡。……還是說，你們想留下來？', down: '好孩子，休息吧。接下來，由我來審判。', yield: '……規則就是規則。走吧，趁我還願意遵守它。' };
  const units = enc => ({ garm: enc.units.find(u => u.actor === 'garm'), hel: enc.units.find(u => u.actor === 'hel') });
  const souls = () => G.E.filter(o => o.soul && !o.gone);
  /* 審判：玩家腳下是哪一側（中線沿用上一次） */
  function sideOf(v) { const d = H.x - SPLIT; if (Math.abs(d) > 6) v.lastSide = (d < 0) === (v.flip === 0) ? 'life' : 'death'; return v.lastSide; }

  const MV = {
    /* ---------- 加姆 ---------- */
    bite: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'bite'); m.T = evT('garm_bite'); m.L = durT('garm_bite'); m.x0 = e.x; m.y0 = e.y;
        m.tx = H.x - e.face * HH() * 0.4; m.ty = H.y; const p = loc(e, 'bite', 'muzzle', CL('garm_bite').ef); m.cx = m.tx + (p[0] - e.x) * 0.5; m.cy = m.ty; circle(m.cx, m.cy, HH() * 0.9, m.T); },
      step(e, m) { if (m.t <= m.T) { const q = m.t / m.T; e.x = m.x0 + (m.tx - m.x0) * q * 0.8; e.y = m.y0 + (m.ty - m.y0) * q * 0.8; }
        if (m.t === m.T) { if (B.biteFx) { B.biteFx(m.cx, m.cy - HH() * 0.5, HH() * 1.9, e.face, ['#e06a30', '#ffe0b0', '#2a0c06']); B.impactFx(m.cx, m.cy, 1.1, ['#e06a30', '#ffe0b0', '#2a0c06']); const t = T5x(); if (t) t.part('FI3', m.cx, m.cy - HH() * 0.5, HH() * 1.4, { life: 360, mode: 'lighter', col: '#ff8a3a', a: 0.8, grow: 0.4, rise: 14 }); }   /* r3.664.0：咬擊加大＋火星 */   /* r3.624.0：加姆咬擊 */ if (inCircle(m.cx, m.cy, HH() * 0.9)) { hit(e, 1.2); blow(m.cx - e.face * HH(), m.cy, 2.0, 0.6, [e.face, 0]); } } return m.t >= m.L; } },
    pounce: { go(e, m) { play(e, 'triple_pounce'); const c = CL('garm_triple_pounce'); m.H = c.evs.map(i => msT('garm_triple_pounce', i)); m.L = durT('garm_triple_pounce'); m.i = 0; aim(e, m); },
      step(e, m) { const T0 = m.i ? m.H[m.i - 1] : 0, T1 = m.H[m.i]; if (T1 !== undefined && m.t <= T1) { const q = (m.t - T0) / Math.max(1, T1 - T0); e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; }
        if (m.t === T1) { G.SC.shake = Math.max(G.SC.shake || 0, 4); if (B.stompFx) { B.stompFx(m.tx, m.ty, 0.9, ['#e06a30', '#ffe0b0', '#2a0c06']); B.clawFx(m.tx, m.ty - HH() * 0.5, HH() * 1.1, e.face, ['#e06a30', '#ffe0b0', '#2a0c06'], 'CL8'); }   /* r3.624.0：三連撲落地 */ if (inCircle(m.tx, m.ty, HH() * 0.95)) { hit(e, 1.0); blow(m.tx, m.ty, m.i === 2 ? 2.4 : 0.8, m.i === 2 ? 1.0 : 0.3); } if (++m.i < 3) aim(e, m); }
        return m.t >= m.L; } },
    breath: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'fire_breath'); m.T = evT('garm_fire_breath'); m.H = S(1.6); m.L = m.T + m.H + S(0.4);
        const p = loc(e, 'fire_breath', 'muzzle', CL('garm_fire_breath').ef); m.mx = p[0]; m.my = p[1]; m.x1 = e.x + e.face * HH() * 4.6; lane(m.mx, e.y, m.x1, e.y, HH() * 0.7, m.T, '240,120,60'); },
      step(e, m) { const v = e.enc.v, c = CL('garm_fire_breath');
        if (m.t >= m.T && m.t < m.T + m.H) { const lr = c.lr, ms = c.f.slice(0, lr[0]).reduce((a, f) => a + f[6], 0), span = c.f.slice(lr[0], lr[1] + 1).reduce((a, f) => a + f[6], 0); e.at = ms + ((m.t - m.T) * TK) % span;
          if (!v.breath) v.breath = { e, x: m.mx, y: m.my, gy: e.y, f: e.face, t: 0 }; if ((m.t - m.T) % 20 === 0 && inLane(m.mx, e.y, m.x1, e.y, HH() * 0.7)) hit(e, 0.45); }
        if (m.t === m.T + m.H) { v.breath && (v.breath.end = 1); e.at = c.f.slice(0, 8).reduce((a, f) => a + f[6], 0); }
        if (m.t >= m.L) { v.breath = null; return true; } return false; }, stop(e) { e.enc.v.breath = null; } },
    /* ---------- 赫爾 ---------- */
    judge: { go(e, m) { const v = e.enc.v, seat = v.ph === 1; play(e, seat ? 'throne_cast' : 'judgment'); m.T = evT(seat ? 'hel_throne_cast' : 'hel_judgment'); m.L = durT(seat ? 'hel_throne_cast' : 'hel_judgment'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) { v.mark = { k: Math.random() < 0.5 ? 'life' : 'death', t: 0, T: S(2.2), e }; G.UI.toast(v.mark.k === 'life' ? '生之印——站到「生」那一側（枯白）' : '死之印——站到「死」那一側（青黑）'); }
        return m.t >= m.L; } },
    final: { go(e, m) { play(e, 'judgment'); m.T = evT('hel_judgment'); m.L = durT('hel_judgment'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) { v.mark = null; v.fj = { k: Math.random() < 0.5 ? 'life' : 'death', n: 0, t: 0, W: S(1.4), e }; G.UI.banner('最後的審判', '生死兩側連換三次');
          { const g = GX(), t = T5x(); if (g) { g.darken(0.5, S(4.6)); g.flash(0.2, '200,230,255'); g.cracks(e.x, e.y, 3.6, { P: ['#4a8a9a', '#c8f0ff', '#061418'] }); } if (t) { t.part('DV1', e.x, e.y - HH() * 1.2, HH() * 4.2, { life: 4200, mode: 'lighter', col: '#6ab8c8', a: 0.55, spin: -0.012, grow: 0.15, fi: 0.15 }); t.part('DV1', e.x, e.y - HH() * 1.2, HH() * 2.6, { life: 4200, mode: 'lighter', col: '#e8f8ff', a: 0.45, spin: 0.02, fi: 0.2, fl: 1 }); } if (B.roarFx) B.roarFx(e, ['#4a8a9a', '#c8f0ff', '#061418'], e.face); } }   /* r3.663.0：審判開庭＝冥界漩渦＋暗場＋地裂 */
        return m.t >= m.L; } },
    descend: { go(e, m) { e.inv = 9999; play(e, 'descend'); m.L = durT('hel_descend'); m.x0 = e.x; m.y0 = e.y; const n = SC.def.nodes.hel; m.tx = n[0]; m.ty = n[1]; },
      step(e, m) { const q = Math.min(1, m.t / m.L); e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; if (m.t >= m.L) { e.inv = 0; e.enc.v.seat = 0; e.nobar = 0; return true; } return false; } },
    scythe: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'scythe'); m.T = evT('hel_scythe'); m.L = durT('hel_scythe'); const p = loc(e, 'scythe', 'blade', CL('hel_scythe').ef);
        m.cx = (e.x + p[0]) / 2 + e.face * HH() * 0.3; m.cy = e.y; m.r = Math.max(HH() * 1.2, Math.abs(p[0] - e.x) * 0.8); circle(m.cx, m.cy, m.r, m.T, '150,210,255'); },
      step(e, m) { if (m.t === m.T) { if (B.slashFx) { B.slashFx(m.cx, m.cy - HH() * 0.6, Math.max(HH() * 1.6, m.r * 1.1), e.face, ['#9ac8e8', '#eef8ff', '#101822'], 'SL2'); B.impactFx(m.cx + e.face * m.r * 0.4, m.cy, 0.8, ['#9ac8e8', '#eef8ff', '#101822']); const t = T5x(); if (t) t.later(4, () => B.slashFx(m.cx + e.face * HH() * 0.3, m.cy - HH() * 0.5, Math.max(HH() * 2.2, m.r * 1.5), -e.face, ['#9ac8e8', '#eef8ff', '#101822'], 'SL4', 0.4)); if (B.crack) B.crack(m.cx + e.face * m.r * 0.6, m.cy, 1.8); }   /* r3.624.0：赫爾鐮刀；r3.663.0 加回斬大弧＋地裂 */ if (inCircle(m.cx, m.cy, m.r)) { hit(e, 1.3); blow(e.x, e.y, 2.6, 0.7, [e.face, 0]); } } return m.t >= m.L; } },
    hands: { go(e, m) { play(e, 'hands'); m.T = evT('hel_hands') + S(0.3); m.L = Math.max(durT('hel_hands'), m.T + S(0.8));
        m.pts = [[H.x, H.y]]; for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + Math.random() * 0.6, r = HH() * rndA(1.2, 2.2); m.pts.push(SC.snap(H.x + Math.cos(a) * r, H.y + Math.sin(a) * r * 0.5, 'walk', 90) || [H.x, H.y]); }
        m.pts.forEach(p => circle(p[0], p[1], HH() * 0.6, m.T, '150,140,200')); },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) { let got = 0; for (const p of m.pts) { fx(e, 'hel_fx_dead_hand', p[0], p[1], { s: fS('hel_fx_dead_hand', 0.32) }); if (B.impactFx) B.impactFx(p[0], p[1], 0.6, ['#9ac8e8', '#eef8ff', '#101822']);   /* r3.624.0：地面破土 */ if (!got && inCircle(p[0], p[1], HH() * 0.6)) { got = 1; hit(e, 0.5); if (!(G.H.inv > 0)) { v.root = S(1); v.rx = G.H.x; v.ry = G.H.y; G.UI.toast('被亡者之手抓住了！'); } } } }
        return m.t >= m.L; } },
    nails: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'nails'); m.T = evT('hel_nails'); m.L = durT('hel_nails'); m.ang = Math.atan2((H.y - e.y) * 1.6, H.x - e.x);
        for (const d of [-30, -15, 0, 15, 30]) { const a = m.ang + d * Math.PI / 180, L0 = HH() * 5.5; lane(e.x, e.y, e.x + Math.cos(a) * L0, e.y + Math.sin(a) * L0 / 1.6, HH() * 0.28, m.T, '170,200,230'); } },
      step(e, m) { if (m.t === m.T) for (const d of [-30, -15, 0, 15, 30]) { const a = m.ang + d * Math.PI / 180; e.enc.v.nails.push({ e, x: e.x, y: e.y, z: HH() * 0.7, vx: Math.cos(a) * 5.2, vy: Math.sin(a) * 5.2 / 1.6, a, t: 0, life: 75 }); }
        return m.t >= m.L; } },
    gate: { go(e, m) { e.inv = 9999; play(e, 'open_gate'); m.T = evT('hel_open_gate'); m.L = durT('hel_open_gate'); G.UI.banner('冥界之門', '亡魂從門裡飛出來——打散它們'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) { v.gate = 1; G.SC.shake = Math.max(G.SC.shake || 0, 14); const g = GX(), t = T5x(), gx = SOUL0[0], gy = SOUL0[1] + HH() * 2.6; if (g) { g.darken(0.4, S(1.6)); g.cracks(gx, gy, 4.2, { P: ['#4a8a9a', '#c8f0ff', '#061418'], life: 2400 }); } if (t) { t.part('DV1', gx, gy - HH() * 1.4, HH() * 4.6, { life: 2600, mode: 'lighter', col: '#4ab0c0', a: 0.7, spin: 0.015, grow: 0.25, fi: 0.08 }); t.part('MA2', gx, gy - HH() * 0.9, HH() * 3.2, { life: 1800, mode: 'lighter', col: '#a8e8ff', a: 0.75, grow: 0.2, fi: 0.05 }); for (let i = 0; i < 4; i++) t.later(i * 5, () => t.part('EX3', gx + (Math.random() - 0.5) * HH() * 2.5, gy - HH() * (0.3 + Math.random() * 1.2), HH() * 1.4, { life: 420, mode: 'lighter', col: '#88d8e8', a: 0.7, grow: 0.5 })); } if (inCircle(gx, gy, HH() * 3)) blow(gx, gy, 3.2, 1.3); }   /* r3.663.0：冥門開啟＝地裂＋冥火漩渦＋亡魂爆散、門前震飛 */ if (m.t >= m.L) { e.inv = 0; return true; } return false; } }
  };
  function aim(e, m) { m.x0 = e.x; m.y0 = e.y; const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1, L = Math.min(d, HH() * 2.6); m.tx = e.x + dx / d * L; m.ty = e.y + dy / d * L;
    const p = SC.snap(m.tx, m.ty, 'walk', 80); if (p) [m.tx, m.ty] = p; e.face = sgn(dx) || e.face; circle(m.tx, m.ty, HH() * 0.95, (m.H[m.i] - (m.i ? m.H[m.i - 1] : 0)) || 20); }

  /* 亡魂：放進 G.E 讓攻擊打得到（不算頭目單位） */
  function mkSoul(enc) { const h = units(enc).hel; const o = { type: h.type, bb: 1, enc, D: h.D, actor: 'hel', name: '亡魂', unit: UK, size: 0.6, vh: h.vh, ratio: 0.5, x: SOUL0[0], y: SOUL0[1] + HH() * 2.6, lv: h.lv, atk: h.atk, def: 1,
      hp: 1e9, hpMax: 1e9, face: 1, st: 'walk', t: 0, at: 0, an: 'idle', aloop: true, delay: 0, flash: 0, kb: 0, alpha: 1, nobar: 1, soul: 1, z: HH() * 2.6, idx: 9, ph: 0, brk: 0 };
    G.E.push(o); return o; }
  function killSoul(o, burst) { if (o.gone) return; o.gone = 1; o.alpha = 0; o.st = 'dead'; G.E = G.E.filter(x => x !== o); const v = o.enc.v; v.puffs.push({ x: o.x, y: o.y - o.z, t: 0 }); }
  const clearSouls = () => { for (const o of souls()) { o.gone = 1; } G.E = G.E.filter(o => !o.soul); };

  /* r3.826：天下爭霸（合戰）版：不用王座、生死兩側、冥門（那些綁在 G16 的場地），赫爾、加姆各自用近身、遠距的招 */
  function tkDirector(enc) { const v = enc.v; v.t++; if (enc.cd > 0) { enc.cd--; return; } const { garm, hel } = units(enc), d = e => Math.hypot(H.x - e.x, (H.y - e.y) * 1.5);
    for (const e of [garm, hel]) { if (!e || e.st === 'dead' || e.mv || e.hp <= 0) continue; if (e.enc && e.enc.tkCtl === e) continue;
      const near = d(e) < HH() * 1.8; begin(e, e.actor === 'garm' ? (near ? pick(['bite', 'bite', 'breath']) : pick(['pounce', 'breath'])) : (near ? pick(['scythe', 'scythe', 'hands']) : pick(['nails', 'hands']))); enc.cd = S(rndA(1.0, 1.6)); return; } }
  function director(enc) { if (enc.v && enc.v.tk) return tkDirector(enc); const v = enc.v, { garm, hel } = units(enc); v.t++; if (enc.cd > 0) enc.cd--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--; fxStep(enc);
    if (v.root > 0) { v.root--; G.H.x = v.rx; G.H.y = v.ry; }
    if (v.seat) { hel.x = THRONE[0]; hel.y = THRONE[1]; hel.face = 1; }   /* 坐在王座上：釘在王座腳點（不被分離推開） */
    if (hel.st === 'dead') return;
    if (v.ph === 1 && garm.st === 'dead') { v.ph = 2; v.mark = null; enc.cd = S(1.5); G.STORY.later(20, () => say(LINES.down)); begin(hel, 'descend'); v.jT = S(10); return; }
    if (v.ph === 2 && !hel.mv && hel.hp <= hel.hpMax * 0.3 + 1) { v.ph = 3; v.mark = null; begin(hel, 'gate'); v.cd.fj = S(4); return; }
    /* 審判計時（赫爾空著就施放） */
    if (!hel.mv && !v.mark && !v.fj) { if (v.ph === 3 && !(v.cd.fj > 0)) { begin(hel, 'final'); v.cd.fj = S(20); v.jT = S(10); return; } if (--v.jT <= 0 && v.ph < 3) { begin(hel, 'judge'); v.jT = S(v.ph === 1 ? 15 : 10); return; } }
    if (v.ph === 3 && v.gate && !(v.cd.soul > 0) && souls().length < 3) { mkSoul(enc); v.cd.soul = S(3.5); }
    if (enc.cd > 0) return;
    const d = e => Math.hypot(H.x - e.x, (H.y - e.y) * 1.5);
    if (v.ph === 1) { if (garm.mv) return; begin(garm, d(garm) < HH() * 1.8 ? pick(['bite', 'bite', 'breath']) : pick(['pounce', 'breath', 'pounce'])); enc.cd = S(rndA(1.0, 1.6)); return; }
    if (hel.mv) return; begin(hel, d(hel) < HH() * 1.8 ? pick(['scythe', 'scythe', 'hands']) : pick(['nails', 'hands', 'nails'])); enc.cd = S(rndA(1.0, 1.5)); }

  function fxStep(enc) { const v = enc.v;
    for (const n of v.nails) { n.t++; if (B.ptr) B.ptr(n, n.e, HH() * 0.5); n.x += n.vx; n.y += n.vy; if (Math.abs(H.x - n.x) < HH() * 0.28 && Math.abs(H.y - n.y) < 16) { hit(n.e, 0.6); n.t = n.life; } } v.nails = v.nails.filter(n => n.t < n.life);
    const mk = v.mark; if (mk) { mk.t++; if (mk.t === mk.T) { const ok = sideOf(v) === mk.k; v.flash = { ok, t: 0 }; if (!ok) { hit(mk.e, 2.2); G.SC.shake = Math.max(G.SC.shake || 0, 8); } } if (mk.t >= mk.T + 20) v.mark = null; }
    const f = v.fj; if (f) { f.t++; if (f.t === f.W) { v.flip ^= 1; const ok = sideOf(v) === f.k; v.flash = { ok, t: 0 }; if (!ok) { hit(f.e, 1.6); G.SC.shake = Math.max(G.SC.shake || 0, 7); }
        if (++f.n >= 3) { v.fj = null; v.flip = 0; } else f.t = 0; } }
    if (v.flash && ++v.flash.t > 30) v.flash = null;
    for (const o of souls()) { o.t++; const dx = H.x - o.x, dy = H.y - o.y, d = Math.hypot(dx, dy) || 1, sp = 1.6; o.x += dx / d * sp; o.y += dy / d * sp * 0.8; o.z = Math.max(HH() * 0.7, o.z - 0.6);
      if (d < HH() * 0.4) { hit(units(o.enc).hel, 0.6); killSoul(o); } else if (o.t > S(12)) killSoul(o); }
    for (const p of v.puffs) p.t++; v.puffs = v.puffs.filter(p => p.t < 24);
    if (v.breath) v.breath.t++; }

  function drawUnder(enc) { const v = enc.v, u = U(), WF = G.WARNFX; if (!u) return;
    if (v.gate) { const g = CL('hel_gate_half_open'); if (g) A.draw(u, g.f[0], GATE[0], GATE[1], (K / g.k), false, 1); }
    /* 生死分色（審判期間）：左生右死；最後的審判每次換邊 */
    const on = v.mark || v.fj; if (on) { const fd = CL('hel_fx_floor_divide'); if (fd) { const fr = fd.f[Math.min(4, Math.floor(v.t / 6) % 4 + 3)], im = u.imgs[fr[7]], W = 1110, sx = W / (1024 * fd.k), sy = (549 - 375) / (512 * fd.k) * 1.1;
        const pre = v.fj && v.fj.t > v.fj.W * 0.45 && (v.t >> 3) % 2, fl = v.flip ^ (pre ? 1 : 0);
        if (im) { ctx.save(); ctx.globalAlpha = 0.65; ctx.translate(SPLIT, 462); if (fl) ctx.scale(-1, 1); ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], -fr[4] * sx, -fr[5] * sy, fr[2] * sx, fr[3] * sy); ctx.restore(); } }
      if (WF) { const L = v.flip ? '死' : '生', Rr = v.flip ? '生' : '死'; G.txt(L, SPLIT - 260, 400, 16, v.flip ? '#9fd0e0' : '#f4efe0', 'center'); G.txt(Rr, SPLIT + 260, 400, 16, v.flip ? '#f4efe0' : '#9fd0e0', 'center'); } } }
  function drawOver(enc) { const v = enc.v, u = U(); if (!u) return; const { hel } = units(enc);
    /* 頭上印記 */
    const mk = v.mark || v.fj; if (mk) { const c = CL('hel_fx_judgment_' + mk.k); if (c) { const fi = Math.min(4, (v.t >> 2)), fr = c.f[v.flash ? Math.min(7, 5 + (v.flash.t >> 3)) : fi]; A.draw(u, fr, G.H.x, G.H.y - HH() * 1.55, fS('hel_fx_judgment_' + mk.k, 0.22), false, 1); }
      const T = v.mark ? Math.ceil((v.mark.T - v.mark.t) / 60) : Math.ceil((v.fj.W - v.fj.t) / 60); if (T > 0) G.txt((mk.k === 'life' ? '生' : '死') + ' ' + T, G.H.x, G.H.y - HH() * 2.15, 12, mk.k === 'life' ? '#f4efe0' : '#9fd0e0', 'center'); }
    if (v.flash) G.txt(v.flash.ok ? '審判：安全' : '審判：錯邊！', G.H.x, G.H.y - HH() * 2.4, 13, v.flash.ok ? '#bfe8c0' : '#ff8a6a', 'center');
    /* 冥火吐息 */
    const b = v.breath, bc = CL('hel_fx_underfire_breath'); if (b && bc) { const lr = bc.lr, k = Math.floor(b.t * TK / 100), fi = b.end ? 7 : k < lr[0] ? k : lr[0] + (k - lr[0]) % (lr[1] - lr[0] + 1); A.draw(u, bc.f[fi], b.x, b.y, fS('hel_fx_underfire_breath', 0.42), b.f < 0, 1); }
    const nc = CL('hel_fx_nail_shard'); if (nc) for (const n of v.nails) { ctx.save(); ctx.translate(n.x, n.y - n.z); ctx.rotate(Math.atan2(n.vy, n.vx)); A.draw(u, nc.f[(n.t >> 2) % 8], 0, 0, fS('hel_fx_nail_shard', 0.2), false, Math.min(1, (n.life - n.t) / 8)); ctx.restore(); }
    const so = CL('hel_fx_soul'); if (so) for (const p of v.puffs) A.draw(u, so.f[5 + Math.min(2, p.t >> 3)], p.x, p.y, fS('hel_fx_soul', 0.3), false, 1 - p.t / 24); }
  function drawSelf(e) { const v0 = e.enc && e.enc.v;
    if (!e.soul && e.actor === 'hel' && e.st === 'dead' && v0) { if (!v0.end) { v0.end = 1; clearSouls(); v0.mark = v0.fj = v0.breath = null; v0.nails = []; say(LINES.yield); }   /* 收鐮返座：勝負流程中 director 不再跑，改在繪製時推進 */
      e.x += (THRONE[0] - e.x) * 0.05; e.y += (THRONE[1] - e.y) * 0.05; e.face = 1; if (e.t > S(2.2)) v0.gate = 0; return false; }
    if (!e.soul) return false; const u = U(), so = CL('hel_fx_soul'); if (u && so && !e.gone) { A.draw(u, so.f[1 + ((e.t >> 3) % 4)], e.x, e.y - e.z, fS('hel_fx_soul', 0.3), e.x > H.x, 1);
      if (G.shE) G.shE(ctx, e.x, e.y, HH() * 0.25, HH() * 0.08, null, 0.25); } return true; }

  B.reg('gd_hel', { kit: { melee: e => e.actor === 'garm' ? { an: 'bite', off: 1.3, r: 1.7, n: 2, part: 'SL2', w: 2.4, P: ['#ff5a18', '#ffe0b0', '#3a1408'], m: 0.9 } : { an: 'scythe', off: 1.1, r: 1.6, n: 1, at0: 0.45, part: 'SL2', w: 2.4, P: ['#7fd0ff', '#eefaff', '#14303e'], m: 1.0, kb: 1.2 },
      close: e => e.actor === 'garm' ? { an: 'run', at: 0.25, max: 4.6, v: 30, jump: 1, stop: 1.3 } : null,
      burst: { name: '赫爾與加姆　冥界連擊！', seq: e => e.actor === 'garm' ? ['bite', 'pounce', 'bite'] : ['nails', 'hands', 'nails'] } },   /* r3.589.0：普攻／近身／爆發 */
    name: '赫爾與加姆', sub: '冥界女王', unit: UK, hpK: 9, atkK: 1.8, nat: 1, dir: 'r', gd: 1,
    actors: [{ id: 'garm', name: '加姆', size: 1.853, moves: [] }, { id: 'hel', name: '赫爾', size: 1.3, moves: [] }], mv: MV, director, drawUnder, drawOver, drawSelf,
    idle: e => { if (e.soul) return true; const v = e.enc && e.enc.v; if (e.actor === 'hel' && v && v.seat) { if (e.an !== 'throne_idle') play(e, 'throne_idle', true); e.face = 1; e.x = THRONE[0]; e.y = THRONE[1]; return true; } return false; },
    preDamage(e) { if (e.soul) { killSoul(e); return true; } return false; },
    floor: e => { const v = e.enc && e.enc.v; if (!v || v.tk || e.actor !== 'hel') return null; return v.ph < 3 ? e.hpMax * 0.3 : null; },
    init(enc) { const { garm, hel } = units(enc), n = SC.def.nodes || {}; enc.name = '冥界女王 赫爾';
      if (TKON() || !n.garm) { enc.v = { tk: 1, ph: 2, seat: 0, t: 0, cd: { soul: 0, fj: 0 }, jT: 0, mark: null, fj: null, flip: 0, lastSide: 'life', flash: null, nails: [], puffs: [], breath: null, root: 0, gate: 0 };   /* 天下爭霸：場地不是 G16 */
        if (hel) { hel.inv = 0; hel.nobar = 0; SPLIT = hel.x; THRONE = [hel.x, hel.y]; SOUL0 = [hel.x, hel.y - 161]; GATE = [hel.x - 188, hel.y - 344]; play(hel, 'idle', true); }
        if (garm && hel) { const p = SC.snap ? SC.snap(hel.x + HH() * 1.4 * (hel.face || 1), hel.y, 'walk', 300) : null; if (p) { garm.x = p[0]; garm.y = p[1]; } garm.face = hel.face || 1; } return; }
      enc.v = { ph: 1, seat: 1, t: 0, cd: { soul: 0, fj: 0 }, jT: S(6), mark: null, fj: null, flip: 0, lastSide: 'life', flash: null, nails: [], puffs: [], breath: null, root: 0, gate: 0 };
      hel.x = THRONE[0]; hel.y = THRONE[1]; hel.inv = 9999; hel.nobar = 1; hel.hp = hel.hpMax = hel.hpMax * 1.6; play(hel, 'throne_idle', true); garm.x = n.garm[0]; garm.y = n.garm[1]; garm.face = 1;
      G.STORY.later(30, () => say(LINES.intro)); },
    finish(enc) { const v = enc.v; clearSouls(); v.mark = v.fj = v.breath = null; v.nails = []; v.root = 0; } });

  if (G.GDB) G.GDB.L.gd_hel = { map: 'G16', at: [700, 470], name: '赫爾與加姆' };
}));

/* ■ 229_gd_loki
 * 說明    : 一段（詭計）：雙段短刀斬、三把火焰飛刀（扇射）、彈指分身（一真兩假，三人動作完全同步）。
 *           看影子分辨真假：光從左上來，真身的影子一定拖向右下；假身的影子方向不對。打假身＝被反彈少量傷害、假身消失；打中真身＝假身全散。
 *           二段（60%）：＋化為蒼蠅群追人（攻擊可打散，或甩開 4 秒）、變海豹滑行衝撞、和分身換位。
 *           三段（25%）：＋火焰纏身（走過的地上留火痕）、毒滴之洞（蛇影在頭上、毒滴鎖定預告點落下、越來越密；撐滿 12 秒或施法中打掉最大生命 15% 就結束）。
 *           戰敗：樹根把洛基拖入地底，毒蛇再次出現在頭上。測試：測試選單「外傳頭目：洛基」。
 * 素材    : a/p/b_gd_loki_*.webp（bosses.json：lk_＝真身、lks_＝劇情黑影、lk_fx_＝特效、lk_sh_＝分身投影、lk_prop_＝樹根）
 * 依賴    : 26_boss（G.BOSS.reg／api、preDamage）、222_gd_hraes（G.GDB）、221_warnfx、226_gd_fenrir（D.props 排序掛勾）
 */
G.MOD(2110, '229_gd_loki', (function () {
  'use strict';
  const B = G.BOSS; if (!B || !B.api) return;
  const GX = () => G.OLB && G.OLB.GX, T5x = () => B.T5 && B.T5(), blow = (x, y, kb, up, dir) => { const g = GX(); if (g) g.blow(x, y, kb, up, dir); };   /* r3.663.0：神級特效／擊退震飛（251） */
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, lane, circle, inCircle, hit, S, sgn, begin, TK, HH } = B.api, rndA = B.api.rnd;
  const UK = 'b_gd_loki', U = () => A.get(UK), R = G.FN.unit0;
  const pick = G.FN.pick;
  const CL = n => { const u = U(); return u && u.act['lk_' + n]; };
  const msT = (n, fi) => { const c = CL(n); if (!c) return 30; let ms = 0; for (let i = 0; i < fi && i < c.f.length; i++) ms += c.f[i][6]; return Math.max(1, Math.round(ms / TK)); };
  const durT = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; };
  const evT = (n, j) => { const c = CL(n); return c ? msT(n, (c.evs || [c.ef])[j || 0]) : 30; };
  const fiOf = (c, ms, loop) => { if (!c) return 0; const n = c.f.length, tot = A.dur(c); let t = loop ? ms % tot : Math.min(ms, tot - 1); for (let i = 0; i < n; i++) { t -= c.f[i][6]; if (t < 0) return i; } return n - 1; };
  const WPS = 64 * 1.05 / 410, fS = (n, k) => { const c = CL(n); return c ? WPS * (k || 1) / c.k : 1; };
  const M = (x, y) => [x * 1672 / 2048, (y + 64) * 941 / 1153];   /* G13 場景稿（2048×1024，上裁 64）→ 地圖 1672×941 */
  const SLOTS = [M(698, 690), M(1063, 652), M(1442, 697)];
  const ROOTS = [['arched_root', M(415, 951), 349], ['forked_root', M(1596, 478), 282], ['knotted_root', M(1765, 843), 325]];
  const say = t => G.DLG.start([{ who: 'gd_loki', text: t }]);
  const LINES = { reveal: '玩夠了？好啊，那就換我認真一點。', broken: '哎呀，被看穿了。你比那個術士聰明多了。', defeat: '……又是繩子。你們這些傢伙，就不能換點新花樣嗎？' };
  const fakes = () => G.E.filter(o => o.fake && !o.gone);
  const relP = (e, n, i) => { const c = CL(n), s = sc(e), L = c && c.rel, o = L && L[Math.min(i, L.length - 1)]; if (!o) return [e.x + e.face * HH() * 0.5, e.y - HH() * 0.6]; return [e.x + o[0] * s * e.face, e.y + o[1] * s]; };

  /* 分身：放進 G.E（打得到），動作每格照抄真身 */
  function mkFake(enc, x, y, role) { const e = R(enc); const o = { type: e.type, bb: 1, enc, D: e.D, actor: 'lk', name: '洛基', unit: UK, size: e.size, vh: e.vh, ratio: e.ratio, x, y, lv: e.lv, atk: e.atk, def: 1,
      hp: 1e9, hpMax: 1e9, face: e.face, st: 'walk', t: 0, at: e.at, an: e.an, aloop: e.aloop, delay: 0, flash: 0, kb: 0, alpha: 1, nobar: 1, fake: 1, role, idx: 9, ph: 0, brk: 0 };
    G.E.push(o); return o; }
  function popFake(o, reflect) { if (o.gone) return; o.gone = 1; o.alpha = 0; o.st = 'dead'; G.E = G.E.filter(x => x !== o); const v = o.enc.v; v.smokes.push({ x: o.x, y: o.y, t: 0 });
    if (reflect && !v.refl) { v.refl = S(0.4); G.hurtHero(R(o.enc).atk * 0.35, o.x); G.UI.toast('是假身——被反彈了！'); } if (!fakes().length && reflect) say(LINES.broken); }
  const clearFakes = () => { for (const o of fakes()) { o.gone = 1; } G.E = G.E.filter(o => !o.fake); };

  const MV = {
    slash: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'slash'); m.H = CL('slash').evs.map(i => msT('slash', i)); m.L = durT('slash'); m.x0 = e.x; m.tx = H.x - e.face * HH() * 0.5;
        m.cx = m.tx + e.face * HH() * 0.5; m.cy = H.y; m.y0 = e.y; circle(m.cx, m.cy, HH() * 0.95, m.H[0]); },
      step(e, m) { if (m.t <= m.H[0]) { const q = m.t / m.H[0]; e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.cy - m.y0) * q; }
        if (m.H.includes(m.t) && B.slashFx) { const j = m.H.indexOf(m.t); B.slashFx(m.cx, m.cy - HH() * 0.6, HH() * 1.5, j % 2 ? -e.face : e.face, ['#ff7a2a', '#ffe0b0', '#2a1004'], j % 2 ? 'SL2' : 'SL1', j % 2 ? 0.3 : -0.3); }   /* r3.617.0：火刃斬 */
        if (m.H.includes(m.t) && inCircle(m.cx, m.cy, HH() * 0.95)) { const last = m.t === m.H[m.H.length - 1]; hit(e, 0.9); blow(e.x, e.y, last ? 2.2 : 0.6, last ? 0.6 : 0, [e.face, 0]); } return m.t >= m.L; } },
    knives: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'knife_throw'); m.T = evT('knife_throw'); m.L = durT('knife_throw'); m.ang = Math.atan2((H.y - e.y) * 1.6, H.x - e.x);
        for (const d of [-16, 0, 16]) { const a = m.ang + d * Math.PI / 180, L0 = HH() * 6; lane(e.x, e.y, e.x + Math.cos(a) * L0, e.y + Math.sin(a) * L0 / 1.6, HH() * 0.3, m.T, '240,140,60'); } },
      step(e, m) { if (m.t === m.T) { const p = relP(e, 'knife_throw', CL('knife_throw').ef); for (const o of [e].concat(fakes())) { const an = o === e ? m.ang : Math.atan2((H.y - o.y) * 1.6, H.x - o.x); for (const d of [-16, 0, 16]) { const a = an + d * Math.PI / 180; e.enc.v.knives.push({ e, x: o.x, y: o.y, z: e.y - p[1], vx: Math.cos(a) * 6, vy: Math.sin(a) * 6 / 1.6, t: 0, life: 70, nf: o !== e }); } } }
        return m.t >= m.L; } },
    split: { go(e, m) { play(e, 'split'); m.T = evT('split'); m.L = durT('split'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) { clearFakes(); const sl = SLOTS.map(p => SC.snap(p[0], p[1], 'walk', 160) || p), ri = Math.floor(Math.random() * 3), roles = ['false_left', 'false_back'];
          for (const p of sl) { v.smokes.push({ x: p[0], y: p[1], t: 0 }); const t = T5x(); if (t) { t.part('FI3', p[0], p[1] - HH() * 0.6, HH() * 1.8, { life: 520, mode: 'lighter', col: '#7ad86a', a: 0.85, grow: 0.4, rise: 20, fi: 0.03 }); t.part('EX3', p[0], p[1] - HH() * 0.4, HH() * 1.3, { life: 380, mode: 'lighter', col: '#c8ffb0', a: 0.7, grow: 0.5 }); t.pt('fire_ember', p[0], p[1], HH(), 6, { sp: 6 }); } } { const g = GX(); if (g) g.flash(0.15, '200,255,190'); }   /* r3.663.0：分身＝三處綠焰爆開 */ let k = 0; sl.forEach((p, i) => { if (i === ri) { e.x = p[0]; e.y = p[1]; } else mkFake(e.enc, p[0], p[1], roles[k++]); });
          v.fakeT = S(12); e.face = sgn(H.x - e.x) || e.face; G.UI.toast('三個洛基——看影子拖向哪裡'); }
        return m.t >= m.L; } },
    flies: { go(e, m) { play(e, 'to_flies'); m.A = durT('to_flies'); m.L = m.A + S(4); m.p = 0; },
      step(e, m) { const v = e.enc.v; if (m.t === m.A) { m.p = 1; v.swarm = { t: 0 }; }
        if (m.p === 1) { v.swarm.t++; const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1; e.x += dx / d * 2.3; e.y += dy / d * 1.6; e.face = sgn(dx) || e.face;
          if (d < HH() * 0.6 && v.swarm.t % 30 === 0) hit(e, 0.55); if (m.t >= m.L || v.swarm.sc) { m.p = 2; m.t2 = m.t; v.swarm.out = v.swarm.t; play(e, 'from_flies'); } }
        if (m.p === 2) { if (v.swarm && v.swarm.t - v.swarm.out > 24) v.swarm = null; else if (v.swarm) v.swarm.t++; if (m.t - m.t2 >= durT('from_flies')) { v.swarm = null; return true; } }
        return false; }, stop(e) { e.enc.v.swarm = null; } },
    seal: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'to_seal'); m.A = durT('to_seal'); m.x0 = e.x; m.y0 = e.y; const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1, L = Math.max(d + HH() * 2, HH() * 5);
        m.tx = e.x + dx / d * L; m.ty = e.y + dy / d * L; const p = SC.snap(m.tx, m.ty, 'walk', 300); if (p) [m.tx, m.ty] = p; m.T = m.A + S(0.9); m.L = m.T + durT('from_seal'); lane(e.x, e.y, m.tx, m.ty, HH() * 0.5, m.A, '120,170,230'); },
      step(e, m) { if (m.t === m.A) play(e, 'seal_slide', true); if (m.t > m.A && m.t <= m.T) { const q = (m.t - m.A) / (m.T - m.A); e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; if ((m.t & 3) === 0 && B.inkFx) { B.inkFx('P3_4', e.x, e.y - HH() * 0.25, HH() * 1.1, ['#5a9ad8', '#e8f6ff', '#0c1a2a'], { life: 420, sy: 0.7, grow: 0.3 }); B.impactFx(e.x - (m.tx - m.x0) / Math.max(1, m.T - m.A) * 4, e.y, 0.6, ['#78a8d8', '#e8f4ff', '#0c1a2a']); }   /* r3.617.0：海豹滑行水花 */
          if (!m.hit && inCircle(e.x, e.y, HH() * 0.6)) { m.hit = hit(e, 1.2) || 1; blow(e.x, e.y, 3.0, 1.0, [m.tx - m.x0, m.ty - m.y0]); if (B.impactFx) B.impactFx(H.x, H.y, 1.0, ['#78a8d8', '#e8f4ff', '#0c1a2a']); } }
        if (m.t === m.T) play(e, 'from_seal'); return m.t >= m.L; } },
    swap: { go(e, m) { const f = pick(fakes()); m.L = S(0.5); if (!f) return; const v = e.enc.v; v.smokes.push({ x: e.x, y: e.y, t: 0 }, { x: f.x, y: f.y, t: 0 }); [e.x, f.x] = [f.x, e.x]; [e.y, f.y] = [f.y, e.y]; G.UI.toast('換位了！'); },
      step(e, m) { return m.t >= m.L; } },
    aura: { go(e, m) { play(e, 'flame_aura'); m.T = evT('flame_aura'); m.L = durT('flame_aura'); },
      step(e, m) { if (m.t === m.T) { e.enc.v.aura = 1; G.UI.banner('火焰纏身', '他走過的地方會留下火痕'); } return m.t >= m.L; } },
    venom: { go(e, m) { play(e, 'venom_call'); m.T = evT('venom_call'); m.L = durT('venom_call'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) { v.venom = { t: 0, hp0: e.hp, next: S(0.6), drops: [] }; G.UI.banner('毒滴之洞', '頭上的蛇在滴毒——撐住，或趁機猛攻'); }
        if (m.t >= m.L) { play(e, 'idle', true); return !v.venom; } return false; }, stop(e) { const v = e.enc.v; if (v.venom) v.venom = null; } }
  };

  function director(enc) { const v = enc.v, e = R(enc); v.t++; if (enc.cd > 0) enc.cd--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--; if (v.refl > 0) v.refl--; fxStep(enc);
    if (e.st === 'dead') return;
    for (const f of fakes()) { f.an = e.an; f.at = e.at; f.aloop = e.aloop; f.face = e.face; f.t = e.t; }   /* 三人同幀、同面向 */
    if (v.fakeT > 0 && --v.fakeT === 0) { for (const f of fakes()) popFake(f); }
    if (v.ph === 1 && e.hp <= e.hpMax * 0.6 + 1) { v.ph = 2; G.UI.banner('變形', '蒼蠅群、海豹、換位'); }
    if (v.ph === 2 && e.hp <= e.hpMax * 0.25 + 1) { v.ph = 3; if (e.mv && e.mv.k !== 'venom') B.api.end(e); begin(e, 'aura'); enc.cd = S(1.2); v.cd.venom = S(5); return; }
    if (e.mv || enc.cd > 0 || v.venom) return;
    const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5); let L = d < HH() * 1.8 ? ['slash', 'slash', 'knives'] : ['knives', 'knives', 'slash'];
    if (fakes().length) L = v.ph >= 2 ? ['knives', 'knives', 'swap'] : ['knives'];   /* 分身期間站定丟飛刀（不暴露真身） */
    if (!(v.cd.split > 0) && !fakes().length) { L = ['split']; v.cd.split = S(18); }
    else if (v.ph >= 2 && !fakes().length) L = L.concat(['flies', 'seal']);
    if (v.ph >= 3 && !(v.cd.venom > 0)) { L = ['venom']; v.cd.venom = S(22); }
    begin(e, pick(L)); enc.cd = S(rndA(0.9, 1.4)); }

  function fxStep(enc) { const v = enc.v, e = R(enc);
    for (const k of v.knives) { k.t++; if (k.t === 1 && B.T5 && B.T5() && B.T5().ep('SL6')) { const t = B.T5(), at = () => [k.x - k.vx * 3, k.y - k.z]; t.part('SL6', k.x, k.y - k.z, HH() * 1.3, { rot: Math.atan2(k.vy, k.vx), life: k.life * 16.7, mode: 'lighter', col: '#ff8a3a', a: k.nf ? 0.5 : 0.95, at, sy: 0.6, fi: 0.05, fp: 4 }); }   /* r3.617.0：飛刀拖焰 */ k.x += k.vx; k.y += k.vy; if (Math.abs(H.x - k.x) < HH() * 0.3 && Math.abs(H.y - k.y) < 16) { if (!k.nf) { hit(k.e, 0.7); blow(k.x - k.vx, k.y - k.vy, 1.2, 0, [k.vx, k.vy]); if (B.impactFx) B.impactFx(H.x, H.y, 0.8, ['#ff7a2a', '#ffe0b0', '#2a1004']); const t = T5x(); if (t) t.part('FI3', H.x, H.y - HH() * 0.6, HH() * 1.2, { life: 320, mode: 'lighter', col: '#ff9a4a', a: 0.85, grow: 0.4, rise: 16 }); } k.t = k.life; } }   /* r3.664.0：飛刀命中炸火、擊退 */   /* 假身的飛刀只有樣子 */ v.knives = v.knives.filter(k => k.t < k.life);
    for (const s of v.smokes) { if (s.t === 0 && B.smokeFx) B.smokeFx(s.x, s.y, HH() * SC.depth(s.y) * 1.1, ['#5aa060', '#e0f8d8', '#0c1a0c']); s.t++; }   /* r3.617.0：分身／換位煙 */ v.smokes = v.smokes.filter(s => s.t < 36);
    /* 火痕：纏身時每走一段留一塊，各自計時 */
    if (v.aura && e.st !== 'dead') { const last = v.trail[v.trail.length - 1]; if (!last || Math.hypot(e.x - last.x, e.y - last.y) > HH() * 0.6) v.trail.push({ x: e.x, y: e.y, t: 0, life: S(4), e }); }
    for (const f of v.trail) { f.t++; if (f.t % 30 === 0 && inCircle(f.x, f.y, HH() * 0.45)) hit(f.e, 0.3); } v.trail = v.trail.filter(f => f.t < f.life);
    const w = v.venom; if (w) { w.t++; const dmg = w.hp0 - e.hp;
      if (w.t >= S(12) || dmg >= e.hpMax * 0.15 || e.st === 'dead') { v.venom = null; G.UI.toast(dmg >= e.hpMax * 0.15 ? '打斷了毒滴之洞！' : '毒滴停了'); }
      else { if (--w.next <= 0) { const q = Math.min(1, w.t / S(12)); w.next = Math.round((1250 + (430 - 1250) * q) / TK); const a = Math.random() * 6.283, r = Math.random() < 0.5 ? 0 : HH() * rndA(0.6, 2);
          const p = SC.snap(H.x + Math.cos(a) * r, H.y + Math.sin(a) * r * 0.5, 'walk', 80) || [H.x, H.y]; w.drops.push({ x: p[0], y: p[1], t: 0, W: Math.round(850 / TK), F: Math.round(380 / TK) }); }
        for (const d of w.drops) { d.t++; if (d.t === d.W + d.F) { if (inCircle(d.x, d.y, HH() * 0.55)) { hit(e, 0.7); blow(d.x, d.y, 0.8, 0.5); } { const EL = G.YSK && G.YSK.ELFX; if (EL && EL.KIND && EL.on) EL.KIND.pool(null, { p: 'poison' }, ['#62d23c', '#ecffcc', '#22361a'], d.x, d.y, HH() * SC.depth(d.y), S(1.6), d.y, 0.6); const t = T5x(); if (t) t.part('P3_4', d.x, d.y - HH() * 0.3, HH() * 0.9, { life: 360, mode: 'lighter', col: '#8ae86a', a: 0.8, grow: 0.5, sy: 0.8 }); }   /* r3.664.0：毒滴落地＝毒池擴散＋濺起 */ v.splash.push({ x: d.x, y: d.y, t: 0 }); if (B.fxNew) B.fxNew('fx_venom_splash', d.x, d.y, HH() * SC.depth(d.y) * 1.2, 1); }   /* r3.617.0：毒滴落地成毒池 */ } w.drops = w.drops.filter(d => d.t < d.W + d.F); } }
    for (const s of v.splash) s.t++; v.splash = v.splash.filter(s => s.t < 30);
    if (e.st === 'dead' && !v.end) { v.end = 1; clearFakes(); v.venom = null; v.aura = 0; v.swarm = null; v.knives = []; say(LINES.defeat); } }

  function drawUnder(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    const tr = CL('fx_fire_trail'); if (tr) for (const f of v.trail) { const k = Math.floor(f.t * TK / 100), fi = k < 2 ? k : f.t > f.life - 16 ? 7 : 2 + (k - 2) % 4; A.draw(u, tr.f[fi], f.x, f.y, fS('fx_fire_trail', 0.55), false, Math.min(1, (f.life - f.t) / 20)); }
    const wn = CL('fx_venom_warning'); if (v.venom && wn) for (const d of v.venom.drops) A.draw(u, wn.f[Math.min(7, Math.floor(d.t / d.W * 8))], d.x, d.y, fS('fx_venom_warning', 0.9), false, 0.95);
    /* 投影：光從左上，真身影子拖向右下；假身影子方向不同（看這個分辨） */
    if (e.st !== 'dead' && e.alpha > 0.5 && !v.swarm) { drawShadow(u, e, 'real'); for (const f of fakes()) drawShadow(u, f, f.role); } }
  function drawShadow(u, e, role) { const c = CL('sh_' + role + '_' + (e.face < 0 ? 'l' : 'r')), id = CL('idle'); if (!c || !id) return; const i = e.an === 'idle' ? fiOf(id, e.at, true) : (G.t >> 3) % 8;
    A.draw(u, c.f[i % c.f.length], e.x, e.y, WPS / c.k * SC.depth(e.y), false, 0.8); }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    const kc = CL('fx_flame_knife'); if (kc) for (const k of v.knives) { ctx.save(); ctx.translate(k.x, k.y - k.z); ctx.rotate(Math.atan2(k.vy, k.vx)); A.draw(u, kc.f[(k.t >> 2) % 8], 0, 0, fS('fx_flame_knife', 0.8), false, Math.min(1, (k.life - k.t) / 8)); ctx.restore(); }
    const sm = CL('fx_split_smoke'); if (sm) for (const s of v.smokes) A.draw(u, sm.f[Math.min(7, s.t >> 2)], s.x, s.y - HH() * 0.5, fS('fx_split_smoke', 0.9), false, 1);
    const sw = CL('fx_fly_swarm'); if (sw && v.swarm) { const k = v.swarm.out !== undefined ? 5 + Math.min(2, (v.swarm.t - v.swarm.out) >> 3) : (v.swarm.t >> 3) % 5; A.draw(u, sw.f[k], e.x, e.y - HH() * 0.5, fS('fx_fly_swarm', 1.0), e.face < 0, 1); }
    const au = CL('fx_flame_aura'); if (au && v.aura && e.st !== 'dead' && !v.swarm) { const k = Math.floor(v.t * TK / 100); A.draw(u, au.f[k < 2 ? k : 2 + (k - 2) % 4], e.x, e.y, fS('fx_flame_aura', 1.0), e.face < 0, 0.9); }
    const ss = CL('fx_serpent_shadow'); if (ss && (v.venom || (e.st === 'dead' && v.end))) A.draw(u, ss.f[(v.t >> 3) % 8], v.venom ? H.x : e.x, (v.venom ? H.y : e.y) - HH() * 2.5, fS('fx_serpent_shadow', 0.8), false, 0.85);
    const dr = CL('fx_venom_drop'); if (v.venom && dr) for (const d of v.venom.drops) if (d.t > d.W) { const q = (d.t - d.W) / d.F; A.draw(u, dr.f[Math.min(7, Math.floor(q * 8))], d.x, d.y - HH() * 3 * (1 - q), fS('fx_venom_drop', 0.9), false, 1); }
    const sp = CL('fx_venom_splash'); if (sp) for (const s of v.splash) A.draw(u, sp.f[Math.min(7, s.t >> 2)], s.x, s.y, fS('fx_venom_splash', 1.0), false, 1);
    if (v.venom) { const t = Math.ceil((S(12) - v.venom.t) / 60), pct = Math.min(100, Math.round((v.venom.hp0 - e.hp) / (e.hpMax * 0.15) * 100)); G.txt('毒滴 ' + t + ' 秒・打斷 ' + pct + '%', e.x, e.y - HH() * 1.7, 11, '#b8f0a0', 'center'); }
    /* 敗北：樹根纏住、拖入地底 */
    if (e.st === 'dead') { const rb = CL('fx_roots_bind'); if (rb) A.draw(u, rb.f[Math.min(7, e.t >> 3)], e.x, e.y, fS('fx_roots_bind', 1.0), false, 1); } }
  /* 自己畫本體：不畫通用的圓影（影子方向就是分辨真假的線索），蟲群期間人形隱藏 */
  function drawSelf(e) { const v = e.enc && e.enc.v, u = U(); if (!v || !u) return false; if (v.swarm && !e.fake) return true; if (e.alpha < 0.02) return true;
    const fr = B.api.frameOf(e, e.an, e.at, e.aloop) || B.api.frameOf(e, 'idle', G.t * TK, true); if (!fr) return true; const s = sc(e), fl = B.api.flip(e.face, e.D.nat), a = e.st === 'dead' ? Math.max(0, 1 - e.t / S(2.4)) : e.alpha;
    A.draw(u, fr, e.x, e.y, s, fl, a); if (e.flash > 0 && !e.fake) { const w = A.white(u, fr), k = s * (fr[8] || 1); ctx.save(); ctx.globalAlpha = e.flash / 10 * a; if (fl) { ctx.translate(e.x * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(w, e.x - fr[4] * k, e.y - fr[5] * k, fr[2] * k, fr[3] * k); ctx.restore(); }
    return true; }
  function props(enc) { const u = U(); if (!u) return []; return ROOTS.map(([n, p, w]) => { const c = CL('prop_' + n); return c && { y: p[1], fn: () => A.draw(u, c.f[0], p[0], p[1], w * 1672 / 2048 / 512 / c.k, false, 1) }; }).filter(Boolean); }

  B.reg('gd_loki', { kit: { melee: { an: 'slash', off: 1.0, r: 1.5, n: 2, part: 'SL2', w: 2.0, P: ['#62d23c', '#ecffcc', '#22361a'], m: 0.8 }, close: { an: 'dash', at: 0.18, max: 4.4, v: 32 },
      burst: { name: '洛基　詭計三連！', seq: ['knives', 'slash', 'knives'] } },   /* r3.589.0：普攻／近身／爆發 */
    name: '洛基', sub: '詭計之神', unit: UK, hpK: 18, atkK: 1.85, nat: 1, dir: 'r', gd: 1,
    actors: [{ id: 'lk', name: '洛基', size: 1.06, moves: [] }], mv: MV, director, drawUnder, drawOver, drawSelf, props,
    idle: e => { if (e.fake) return true; if (fakes().length) { if (e.an !== 'idle') play(e, 'idle', true); if (Math.abs(H.x - e.x) > 20) e.face = sgn(H.x - e.x); return true; } return false; },   /* 有分身時真身也站定（三人同步） */
    preDamage(e) { const v = e.enc && e.enc.v; if (e.fake) { popFake(e, true); return true; }
      if (v && v.swarm && v.swarm.out === undefined) { v.swarm.sc = 1; G.UI.toast('打散蟲群了'); return true; }
      if (fakes().length) { for (const f of fakes()) popFake(f); G.UI.toast('打中真身——幻象散了'); } return false; },
    floor: e => { const v = e.enc && e.enc.v; if (!v) return null; return v.ph === 1 ? e.hpMax * 0.6 : v.ph === 2 ? e.hpMax * 0.25 : null; },
    init(enc) { const e = R(enc); enc.name = '詭計之神 洛基'; const p = SLOTS[1]; e.x = p[0]; e.y = p[1]; e.face = -1;
      enc.v = { ph: 1, t: 0, cd: { split: S(3), venom: 0 }, knives: [], smokes: [], trail: [], splash: [], aura: 0, swarm: null, venom: null, fakeT: 0, refl: 0 };
      G.STORY.later(30, () => say(LINES.reveal)); },
    finish(enc) { const v = enc.v; clearFakes(); v.knives = []; v.venom = null; v.aura = 0; v.swarm = null; v.trail = []; } });

  if (G.GDB) G.GDB.L.gd_loki = { map: 'G13', at: [868, 584], name: '洛基' };
}));

/* ■ 230_gd_norns
 * 說明    : 兀兒德（過去）：金線鞭擊、往昔之影（在你 3 秒前的位置出現你的殘影砍一刀）、回溯（第一位姊妹倒下 15 秒後，兀兒德還在＝倒下的姊妹回復 50% 血，一場一次）。
 *           薇兒丹蒂（現在）：梭子投擲、此刻之網（踩到移動減半）、牽絲（金線連住還活著的姊妹，受傷 ×0.6；打斷任一條線＝整組失效 6 秒）。
 *           詩蔻蒂（未來）：雙段連刺、預言（標記你的位置，2 秒後從天俯衝砸在標記點——移開就躲得掉）。
 *           任一人倒下，其餘兩人出招加快（×1.3）。三人全倒才算通關。測試：測試選單「外傳頭目：命運三女神」。
 *           奧丁對話開戰、試煉代幣、芙蕾雅商店等外傳收尾劇情時接。
 * 素材    : a/p/b_gd_norns_*.webp（bosses.json：urd_／ver_／sku_＝三女神、nr_fx_＝特效、nr_prop_＝G11 王座／渡鴉／商店、nr_crystal_＝G10 水晶）
 * 依賴    : 26_boss（G.BOSS.reg／api、preDamage）、222_gd_hraes（G.GDB）、226_gd_fenrir（D.props 排序掛勾）、221_warnfx
 */
G.MOD(2120, '230_gd_norns', (function () {
  'use strict';
  const B = G.BOSS; if (!B || !B.api) return;
  const GX = () => G.OLB && G.OLB.GX, T5x = () => B.T5 && B.T5(), blow = (x, y, kb, up, dir) => { const g = GX(); if (g) g.blow(x, y, kb, up, dir); };   /* r3.663.0：神級特效／擊退震飛（251） */
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, inCircle, hit, S, sgn, begin, TK, HH } = B.api, rndA = B.api.rnd;
  const UK = 'b_gd_norns', U = () => A.get(UK);
  const pick = G.FN.pick;
  const CL = n => { const u = U(); return u && u.act[n]; };
  const msT = (n, fi) => { const c = CL(n); if (!c) return 30; let ms = 0; for (let i = 0; i < fi && i < c.f.length; i++) ms += c.f[i][6]; return Math.max(1, Math.round(ms / TK)); };
  const durT = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; };
  const evT = (n, j) => { const c = CL(n); return c ? msT(n, (c.evs || [c.ef])[j || 0]) : 30; };
  const fiOf = (c, ms, loop) => { if (!c) return 0; const n = c.f.length, tot = A.dur(c); let t = loop ? ms % tot : Math.min(ms, tot - 1); for (let i = 0; i < n; i++) { t -= c.f[i][6]; if (t < 0) return i; } return n - 1; };
  const fS = (n, w) => { const c = CL(n); return c ? w / c.k : 1; };
  const FEET = { urd: [588, 599], ver: [1080, 605], sku: [823, 780] };
  const PROPS = [['odin_throne', 1470, 468], ['raven_perch', 1247, 486], ['freya_shop', 415, 478]];
  const say = (who, t) => G.DLG.start([{ who, text: t }]);
  const live = enc => enc.units.filter(u => u.st !== 'dead');
  const by = (enc, id) => enc.units.find(u => u.actor === id);
  /* 腕點（世界座標；面向左時鏡射） */
  const wrist = (e, key) => { const c = CL(e.actor + '_' + e.an) || CL(e.actor + '_idle'), L = c && (c[key || 'wrist'] || c.wrist), i = fiOf(c, e.at, e.aloop || c.loop), o = L && L[Math.min(i, L.length - 1)], s = sc(e);
    return o ? [e.x + o[0] * s * e.face, e.y + o[1] * s] : [e.x + e.face * HH() * 0.3, e.y - HH() * 0.6]; };
  const proxies = () => G.E.filter(o => o.lnk && !o.gone);

  const stp = (n, x, y, w, P, o) => B.stp && B.stp(n, x, y, w, P, o), T5 = () => G.YSK && G.YSK.ELFX && G.YSK.ELFX.on && G.YSK.ELFX.T;
  const WP = ['#6fdcc0', '#e0fff6', '#0c2a22'], IP = ['#7fd0ff', '#eefaff', '#14303e'], GP = ['#62d23c', '#ecffcc', '#22361a'];
  const MV = {
    /* ---------- r3.589.0：借北歐其他頭目的招（用女神自己的動作＋新版特效） ---------- */
    /* 兀兒德・過往之風（借赫拉斯瓦爾格「強風」）：寬直線預兆 0.8 秒 → 強風把主角往外推 2 身＋小傷 */
    gale: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'lash'); m.a = Math.atan2(H.y - e.y, H.x - e.x); m.L = [e.x, e.y, e.x + Math.cos(m.a) * HH() * 7, e.y + Math.sin(m.a) * HH() * 7 * 0.6]; lane(...m.L, HH() * 1.2, S(0.8), '150,230,210'); },
      step(e, m) { if (m.t === S(0.8)) { for (let i = 1; i <= 5; i++) stp('WI2', m.L[0] + (m.L[2] - m.L[0]) * i / 5.5, m.L[1] + (m.L[3] - m.L[1]) * i / 5.5 - HH() * 0.6, HH() * (1.4 + i * 0.15), WP, { life: 560, t: -i * 40 }); if (B.galeFx) B.galeFx(m.L[0], m.L[1], Math.sign(m.L[2] - m.L[0]) || 1, Math.hypot(m.L[2] - m.L[0], m.L[3] - m.L[1]), WP); { const t = T5x(); if (t) for (let i = 0; i < 6; i++) t.later(i * 3, () => t.pt('wind_leaf', m.L[0] + (m.L[2] - m.L[0]) * Math.random(), m.L[1] + (m.L[3] - m.L[1]) * Math.random(), HH(), 3, { sp: 8 })); }   /* r3.664.0：龍捲加大、風葉 */
          if (inLane(...m.L, HH() * 1.2)) { hit(e, 0.6); blow(e.x, e.y, 3.2, 0.9, [Math.cos(m.a), Math.sin(m.a)]); } }
        return m.t > S(1.3); } },
    /* 薇兒丹蒂・晶絲羽（借希格倫「水晶羽」）：五道扇形細線預兆 0.7 秒 → 冰晶羽刃 */
    feathers: { go(e, m) { const t5 = T5(); if (t5) t5.ep('IC3'); e.face = sgn(H.x - e.x) || e.face; play(e, 'shuttle'); const a0 = Math.atan2(H.y - e.y, H.x - e.x); m.Ls = [-0.5, -0.25, 0, 0.25, 0.5].map(o => [e.x, e.y, e.x + Math.cos(a0 + o) * HH() * 5.5, e.y + Math.sin(a0 + o) * HH() * 5.5 * 0.6]);
        for (const L of m.Ls) lane(...L, HH() * 0.3, S(0.7), '170,220,255'); },
      step(e, m) { if (m.t === S(0.7)) { let h = 0; for (const L of m.Ls) { for (let i = 1; i <= 3; i++) stp('IC3', L[0] + (L[2] - L[0]) * i / 3.3, L[1] + (L[3] - L[1]) * i / 3.3 - HH() * 0.3, HH() * 0.7, IP, { life: 300, t: -i * 30 }); if (inLane(...L, HH() * 0.3)) h = 1; } if (h) { hit(e, 0.9); blow(e.x, e.y, 1.8, 0.5); } for (const L of m.Ls) { const t = T5x(); if (t) t.part('IC3', L[2], L[3] - HH() * 0.3, HH() * 1.4, { life: 360, mode: 'lighter', col: '#cfeaff', a: 0.9, grow: 0.4, rot: Math.atan2(L[3] - L[1], L[2] - L[0]), fi: 0.03 }); } }
        return m.t > S(1.2); } },   /* r3.663.0：羽刃加大、射程端冰晶爆開、擊退 */
    /* 薇兒丹蒂・命運毒滴（借洛基「毒滴」）：主角附近依序 3 個落點 → 新版毒池 */
    venom: { go(e, m) { play(e, 'web'); m.P = []; },
      step(e, m) { for (let i = 0; i < 3; i++) { const t0 = S(0.2 + i * 0.35); if (m.t === t0) { const p = SC.snap(H.x + (i - 1) * HH() * 0.6, H.y + (i % 2 ? 20 : -15), 'walk', 80) || [H.x, H.y]; m.P[i] = p; circle(p[0], p[1], HH() * 0.8, S(0.8), '120,220,90'); }
          if (m.t === t0 + S(0.8)) { const p = m.P[i], EL = G.YSK && G.YSK.ELFX; if (EL && EL.KIND && T5()) EL.KIND.pool(null, { p: 'poison' }, GP, p[0], p[1], HH() * SC.depth(p[1]), S(2), p[1], 0.8); if (inCircle(p[0], p[1], HH() * 0.8)) hit(e, 0.7); } }
        return m.t > S(0.9 + 0.8 + 0.2); } },
    /* 詩蔻蒂・命運裂地（借芬里爾「裂地」）：直線預兆 0.8 秒 → 地裂由近到遠依序裂開 */
    rend: { go(e, m) { const t5 = T5(); if (t5) { t5.ep('IM5'); t5.ep('IM7'); } e.face = sgn(H.x - e.x) || e.face; play(e, 'thrust'); const a = Math.atan2(H.y - e.y, H.x - e.x); m.L = [e.x, e.y, e.x + Math.cos(a) * HH() * 6.5, e.y + Math.sin(a) * HH() * 6.5 * 0.6]; lane(...m.L, HH() * 0.7, S(0.8), '220,180,120'); },
      step(e, m) { for (let i = 0; i < 5; i++) if (m.t === S(0.8) + i * 4) { const q = (i + 0.7) / 5.3; if (B.crack) B.crack(m.L[0] + (m.L[2] - m.L[0]) * q, m.L[1] + (m.L[3] - m.L[1]) * q, 1.2); SC.shake = Math.max(SC.shake || 0, 3); }
        if (m.t === S(0.8) + 8 && inLane(...m.L, HH() * 0.7)) { hit(e, 1.1); blow(H.x, H.y, 1.2, 1.3); } return m.t > S(1.4); } },
    /* ---------- 兀兒德 ---------- */
    lash: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'lash'); m.T = evT('urd_lash'); m.L = durT('urd_lash'); m.ang = Math.atan2((H.y - e.y) * 1.6, H.x - e.x); m.len = HH() * 3.6;
        m.x1 = e.x + Math.cos(m.ang) * m.len; m.y1 = e.y + Math.sin(m.ang) * m.len / 1.6; lane(e.x, e.y, m.x1, m.y1, HH() * 0.4, m.T, '240,200,110'); },
      step(e, m) { if (m.t === m.T) { const w = wrist(e); e.enc.v.threads.push({ x: w[0], y: w[1], ang: Math.atan2(m.y1 - e.y, m.x1 - e.x), len: m.len, t: 0 }); if (B.inkFx) { const a = Math.atan2(m.y1 - w[1] + HH() * 0.5, m.x1 - w[0]); B.inkFx('BD3', (w[0] + m.x1) / 2, (w[1] + m.y1 - HH() * 0.5) / 2, m.len * 1.05, ['#e8b84a', '#fff4d0', '#3a2a0a'], { rot: a, life: 380, sy: 0.5, sx0: 0.2, sx1: 1.05 }); B.impactFx(m.x1, m.y1, 0.8, ['#e8b84a', '#fff4d0', '#3a2a0a']); }   /* r3.617.0：命運金線鞭 */ if (inLane(e.x, e.y, m.x1, m.y1, HH() * 0.4)) { hit(e, 1.0); blow(e.x, e.y, 2.4, 0.4, [Math.cos(m.ang), Math.sin(m.ang)]); } }
        return m.t >= m.L; } },
    echo: { go(e, m) { play(e, 'echo'); m.T = evT('urd_echo'); m.L = durT('urd_echo'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) { const p = v.hist[0]; if (p) { const cx = p.x + p.face * HH() * 0.6; v.echoes.push({ e, x: p.x, y: p.y, face: p.face, cx, cy: p.y, t: 0, T: S(0.6) }); circle(cx, p.y, HH() * 0.95, S(0.6), '240,210,140'); } }
        return m.t >= m.L; } },
    rewind: { go(e, m) { e.inv = 9999; play(e, 'rewind'); m.T = evT('urd_rewind'); m.L = durT('urd_rewind'); G.UI.banner('回溯', '兀兒德要把倒下的姊妹拉回來'); },
      step(e, m) { if (m.t === m.T) { { const t = T5x(), g = GX(); if (t) { t.part('DV1', e.x, e.y - HH() * 1.0, HH() * 3.0, { life: 1400, mode: 'lighter', col: '#e8b84a', a: 0.7, spin: -0.02, grow: -0.25, fi: 0.1 }); t.part('DV1', e.x, e.y - HH() * 1.0, HH() * 2.0, { life: 1400, mode: 'lighter', col: '#fff4d0', a: 0.5, spin: 0.03, grow: -0.3, fi: 0.15, fl: 1 }); } if (g) { g.darken(0.25, S(1)); g.flash(0.18, '255,240,200'); } }   /* r3.663.0：回溯一定有時光漩渦（逆轉縮小） */ for (const u of e.enc.units) if (u !== e && u.st === 'dead') { u.st = 'walk'; u.hp = u.hpMax * 0.5; u.t = 0; u.alpha = 1; u.mv = null; play(u, 'idle', true); fx(u, 'nr_fx_rewind', u.x, u.y - HH() * 0.5, { s: fS('nr_fx_rewind', 0.25) }); if (B.inkFx) { B.inkFx('DV1', u.x, u.y - HH() * 0.6, HH() * 1.8, ['#e8b84a', '#fff4d0', '#3a2a0a'], { life: 900, spin: -0.006, grow: -0.3 }); B.streamFx(e.x, e.y - HH() * 0.8, u.x, u.y - HH() * 0.8, ['#e8b84a', '#fff4d0', '#3a2a0a']); } }   /* r3.617.0：時光倒流金漩＋金線拉回 */
          say('gd_urd', '過去還沒有結束。'); }
        if (m.t >= m.L) { e.inv = 0; return true; } return false; } },
    /* ---------- 薇兒丹蒂 ---------- */
    shuttle: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'shuttle'); m.T = evT('ver_shuttle'); m.L = durT('ver_shuttle'); m.ang = Math.atan2((H.y - e.y) * 1.6, H.x - e.x);
        lane(e.x, e.y, e.x + Math.cos(m.ang) * HH() * 6, e.y + Math.sin(m.ang) * HH() * 6 / 1.6, HH() * 0.3, m.T, '200,170,240'); },
      step(e, m) { if (m.t === m.T) { const w = wrist(e); e.enc.v.shots.push({ e, x: e.x, y: e.y, z: e.y - w[1], vx: Math.cos(m.ang) * 6, vy: Math.sin(m.ang) * 6 / 1.6, t: 0, life: 70 }); }
        return m.t >= m.L; } },
    web: { go(e, m) { play(e, 'web'); m.T = evT('ver_web'); m.L = durT('ver_web'); m.x = H.x; m.y = H.y; circle(m.x, m.y, HH() * 1.15, m.T, '190,170,240'); },
      step(e, m) { if (m.t === m.T) e.enc.v.webs.push({ x: m.x, y: m.y, t: 0, life: S(6) }); return m.t >= m.L; } },
    link: { go(e, m) { play(e, 'link', true); m.L = S(1.2); },
      step(e, m) { if (m.t === S(0.6)) { const v = e.enc.v; if (B.streamFx) { const L = e.enc.units.filter(u => u.st !== 'dead'); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) B.streamFx(L[i].x, L[i].y - HH() * 0.8, L[j].x, L[j].y - HH() * 0.8, ['#e8b84a', '#fff4d0', '#3a2a0a']); }   /* r3.617.0：牽絲金光 */ v.link = { off: 0, t: 0 }; G.UI.toast('牽絲——打斷金線才能正常傷到她們'); } return m.t >= m.L; } },
    /* ---------- 詩蔻蒂 ---------- */
    thrust: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'thrust'); m.H = (CL('sku_thrust').evs || [3, 6]).map(i => msT('sku_thrust', i)); m.L = durT('sku_thrust'); m.x0 = e.x; m.y0 = e.y;
        m.tx = H.x - e.face * HH() * 1.1; m.ty = H.y; m.cx = H.x; m.cy = H.y; circle(m.cx, m.cy, HH() * 0.9, m.H[0]); },
      step(e, m) { if (m.t <= m.H[0]) { const q = m.t / m.H[0]; e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; }
        if (m.t < m.H[0] && (m.t & 3) === 0 && B.impactFx) B.impactFx(e.x - e.face * HH() * 0.4, e.y, 0.5, ['#8ab8e8', '#f0f8ff', '#10202e']);
        if (m.H.includes(m.t)) { const p = wrist(e, 'tip'); if (B.thrustFx) B.thrustFx(p[0], p[1], HH() * 1.3, e.face, ['#8ab8e8', '#f0f8ff', '#10202e']);   /* r3.617.0：銀槍刺光＋突進塵 */ if (inCircle((p[0] + m.cx) / 2, m.cy, HH() * 0.9)) { hit(e, 0.8); blow(e.x, e.y, m.t === m.H[m.H.length - 1] ? 2.4 : 0.6, 0, [e.face, 0]); } } return m.t >= m.L; } },
    /* 預言：第 7 格鎖定落點；俯衝第 9 格剛好在 2 秒後打到 */
    prophecy: { go(e, m) { play(e, 'prophecy'); m.T = evT('sku_prophecy'); m.L0 = durT('sku_prophecy'); m.p = 0; },
      step(e, m) { const v = e.enc.v;
        if (m.t === m.T) { m.mx = H.x; m.my = H.y; m.hitAt = m.t + S(2); v.marks.push({ x: m.mx, y: m.my, t: 0, life: S(2.2) }); m.dv = msT('sku_dive', CL('sku_dive').ef); m.go = m.hitAt - m.dv; }
        if (m.mx !== undefined && m.p === 0 && m.t >= Math.max(m.go, m.L0)) { m.p = 1; m.t1 = m.t; m.x0 = e.x; m.y0 = e.y; e.face = sgn(m.mx - e.x) || e.face; play(e, 'dive'); }
        if (m.p === 1) { const q = Math.min(1, (m.t - m.t1) / Math.max(1, m.hitAt - m.t1)); e.x = m.x0 + (m.mx - m.x0) * q; e.y = m.y0 + (m.my - m.y0) * q;
          if (m.t === m.hitAt) { fx(e, 'nr_fx_skuld_dive', m.mx, m.my, { s: fS('nr_fx_skuld_dive', 0.45) }); G.SC.shake = Math.max(G.SC.shake || 0, 14); { const g = GX(); if (g) { g.cracks(m.mx, m.my, 3.4, { P: ['#8ab8e8', '#f0f8ff', '#10202e'] }); g.flash(0.25, '220,235,255'); } } if (inCircle(m.mx, m.my, HH() * 1.2)) { hit(e, 1.6); blow(m.mx, m.my, 2.4, 1.6); } }   /* r3.663.0：預言俯衝＝大地裂＋震飛 */
          if (m.t >= m.t1 + durT('sku_dive')) return true; }
        return false; } }
  };
  const KIT = { urd: ['lash', 'lash', 'echo', 'gale'], ver: ['shuttle', 'web', 'shuttle', 'feathers', 'venom'], sku: ['thrust', 'thrust', 'prophecy', 'rend'] };   /* r3.589.0：加入借來的招 */

  function director(enc) { const v = enc.v; v.t++; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--; if (enc.cd > 0) enc.cd--;
    /* 主角 3 秒軌跡（往昔之影用） */
    v.hist.push({ x: G.H.x, y: G.H.y, face: G.H.face }); if (v.hist.length > S(3)) v.hist.shift();
    /* 此刻之網：網內移動減半 */
    if (v.webs.some(w => Math.hypot(G.H.x - w.x, (G.H.y - w.y) * 1.6) < HH() * 1.15) && v.px !== undefined) { G.H.x = v.px + (G.H.x - v.px) * 0.5; G.H.y = v.py + (G.H.y - v.py) * 0.5; } v.px = G.H.x; v.py = G.H.y;
    fxStep(enc); linkStep(enc);
    const L = live(enc), ur = by(enc, 'urd'), down = enc.units.filter(u => u.st === 'dead');
    if (down.length && !v.rwUsed && ur.st !== 'dead') { if (v.rwT === undefined) { v.rwT = S(15); G.UI.toast('15 秒內打倒兀兒德，不然她會把姊妹拉回來'); } else if (--v.rwT <= 0 && !ur.mv) { v.rwUsed = 1; begin(ur, 'rewind'); return; } }
    const fast = down.length ? 1 / 1.3 : 1;   /* 有人倒下：其餘出招加快 */
    if (down.length && !v.enr) { v.enr = 1; G.UI.toast('剩下的女神加快了'); }
    if (enc.cd > 0) return;
    for (const e of L) { if (e.mv || v.cd[e.actor] > 0) continue; let k = pick(KIT[e.actor]);
      if (e.actor === 'urd' && k === 'echo' && v.hist.length < S(3)) k = 'lash';
      if (e.actor === 'ver' && !v.link && !(v.cd.link > 0) && L.length > 1) { k = 'link'; v.cd.link = S(20); }
      const far = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5) > HH() * 3.2; if (e.actor === 'sku' && far && k === 'thrust') k = 'prophecy';
      begin(e, k); v.cd[e.actor] = Math.round(S(rndA(2.4, 3.6)) * fast); enc.cd = Math.round(S(0.7) * fast); return; } }

  /* 牽絲：還活著的姊妹之間連線；線的中點放可打目標，打到＝整組斷 6 秒 */
  function segs(enc) { const L = live(enc), ver = by(enc, 'ver'); if (ver.st === 'dead' || L.length < 2) return []; return L.length === 3 ? [[L[0], L[1]], [L[1], L[2]], [L[2], L[0]]] : [[L[0], L[1]]]; }
  function linkStep(enc) { const v = enc.v, k = v.link; if (!k) { clearLnk(); return; } k.t++; const sg = segs(enc);
    if (!sg.length) { v.link = null; clearLnk(); return; }
    if (k.off > 0) { clearLnk(); if (--k.off === 0) { k.t = 0; G.UI.toast('金線又連上了'); } return; }
    const P = proxies(); while (P.length < sg.length) P.push(mkLnk(enc)); while (P.length > sg.length) { const o = P.pop(); o.gone = 1; G.E = G.E.filter(x => x !== o); }
    sg.forEach(([a, b], i) => { const p = P[i], wa = wrist(a), wb = wrist(b); p.x = (a.x + b.x) / 2; p.y = (a.y + b.y) / 2; p.wa = wa; p.wb = wb; }); }
  function mkLnk(enc) { const e0 = enc.units[0]; const o = { type: e0.type, bb: 1, enc, D: e0.D, actor: 'ver', name: '金線', unit: UK, size: 0.4, vh: e0.vh, ratio: 0.4, x: e0.x, y: e0.y, lv: e0.lv, atk: 1, def: 1,
      hp: 1e9, hpMax: 1e9, face: 1, st: 'walk', t: 0, at: 0, an: 'idle', aloop: true, delay: 0, flash: 0, kb: 0, alpha: 1, nobar: 1, lnk: 1, idx: 9, ph: 0, brk: 0 }; G.E.push(o); return o; }
  function clearLnk() { if (!proxies().length) return; for (const o of proxies()) o.gone = 1; G.E = G.E.filter(o => !o.lnk); }
  function snap(enc) { const v = enc.v; if (!v.link || v.link.off > 0) return; const sg = segs(enc); v.snaps = sg.map(([a, b]) => ({ a: wrist(a), b: wrist(b), t: 0 })); v.link.off = S(6); clearLnk(); G.UI.toast('金線斷了！6 秒內正常傷害'); }

  function fxStep(enc) { const v = enc.v;
    for (const s of v.shots) { s.t++; if (s.t === 1 && B.T5 && B.T5() && B.T5().ep('SL6')) { const t = B.T5(), at = () => [s.x - s.vx * 3, s.y - s.z]; t.part('SL6', s.x, s.y - s.z, HH() * 1.8, { rot: Math.atan2(s.vy, s.vx), life: s.life * 16.7, mode: 'lighter', col: '#c8a0ff', a: 1, at, sy: 0.6, fi: 0.05, fp: 4 }); }   /* r3.617.0：梭子拖紫光 */ s.x += s.vx; s.y += s.vy; if (Math.abs(H.x - s.x) < HH() * 0.3 && Math.abs(H.y - s.y) < 16) { hit(s.e, 0.8); blow(s.x - s.vx, s.y - s.vy, 2.0, 0.4, [s.vx, s.vy]); if (B.thrustFx) B.thrustFx(H.x, H.y - HH() * 0.5, HH() * 1.4, Math.sign(s.vx) || 1, ['#c8a0ff', '#f4ecff', '#1c1030']); s.t = s.life; } }   /* r3.664.0：梭子貫穿光＋擊退 */ v.shots = v.shots.filter(s => s.t < s.life);
    for (const w of v.webs) w.t++; v.webs = v.webs.filter(w => w.t < w.life);
    for (const m of v.marks) m.t++; v.marks = v.marks.filter(m => m.t < m.life);
    for (const t of v.threads) t.t++; v.threads = v.threads.filter(t => t.t < 32);
    for (const s of v.snaps) s.t++; v.snaps = v.snaps.filter(s => s.t < 20);
    for (const c of v.echoes) { c.t++; if (c.t === c.T && inCircle(c.cx, c.cy, HH() * 0.95)) hit(c.e, 1.0); } v.echoes = v.echoes.filter(c => c.t < c.T + 14); }

  function drawUnder(enc) { const v = enc.v, u = U(); if (!u) return;
    const wc = CL('nr_fx_web'); if (wc) for (const w of v.webs) A.draw(u, wc.f[(w.t >> 3) % 8], w.x, w.y, fS('nr_fx_web', 0.3), false, Math.min(1, w.t / 10, (w.life - w.t) / 20));
    const mc = CL('nr_fx_prophecy_mark'); if (mc) for (const m of v.marks) A.draw(u, mc.f[Math.min(7, Math.floor(m.t / S(2) * 8))], m.x, m.y, fS('nr_fx_prophecy_mark', 0.6), false, 1); }
  function line(u, c, fr, a, b, al) { const im = u.imgs[fr[7]]; if (!im) return; const ep = c.k * 1012, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    ctx.save(); ctx.globalAlpha = al; ctx.translate(a[0], a[1]); ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); ctx.scale(L / ep, 0.6); ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], -fr[4], -fr[5], fr[2], fr[3]); ctx.restore(); }
  function drawOver(enc) { const v = enc.v, u = U(); if (!u) return;
    const lc = CL('nr_fx_link_thread'); if (lc && v.link && !(v.link.off > 0)) for (const p of proxies()) if (p.wa) line(u, lc, lc.f[(v.t >> 3) % 8], p.wa, p.wb, 0.95);
    const sn = CL('nr_fx_link_snap'); if (sn) for (const s of v.snaps) line(u, sn, sn.f[Math.min(3, s.t >> 2)], s.a, s.b, 1 - s.t / 20);
    const gt = CL('nr_fx_gold_thread'); if (gt) for (const t of v.threads) { const fr = gt.f[Math.min(7, t.t >> 2)], im = u.imgs[fr[7]]; if (!im) continue; ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.ang); const k = t.len / (fr[2] - fr[4]); ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], -fr[4] * k, -fr[5] * 0.8, fr[2] * k, fr[3] * 0.8); ctx.restore(); }
    const sp = CL('ver_part_shuttle'); if (sp) for (const s of v.shots) { ctx.save(); ctx.translate(s.x, s.y - s.z); ctx.rotate(Math.atan2(s.vy, s.vx) + s.t * 0.3); A.draw(u, sp.f[0], 0, 0, fS('ver_part_shuttle', 0.12), false, 1); ctx.restore(); }
    const ec = CL('nr_fx_past_echo'); if (ec) for (const c of v.echoes) A.draw(u, ec.f[Math.min(7, Math.floor(c.t / (c.T + 14) * 8))], c.x, c.y, fS('nr_fx_past_echo', 0.27), c.face < 0, 0.9);
    if (v.rwT !== undefined && !v.rwUsed && by(enc, 'urd').st !== 'dead') { const t = Math.ceil(v.rwT / 60), ur = by(enc, 'urd'); G.txt('回溯 ' + t, ur.x, ur.y - HH() * 1.55, 12, t <= 5 ? '#ff8a6a' : '#f0d890', 'center'); } }
  function drawSelf(e) { return !!e.lnk; }
  function props(enc) { const u = U(); if (!u || SC.id !== 'G11') return []; return PROPS.map(([n, x, y]) => { const c = CL('nr_prop_' + n); return c && { y, fn: () => A.draw(u, c.f[0], x, y, 0.471 / c.k, false, 1) }; }).filter(Boolean); }

  B.reg('gd_norns', { kit: { melee: e => ({ urd: { an: 'lash', off: 1.0, r: 1.5, n: 1, part: 'SL2', w: 2.0, P: ['#e8c050', '#fff4c8', '#3a2a08'], m: 0.8 }, ver: { an: 'link', off: 0.9, r: 1.3, n: 1, part: 'TH1', w: 1.6, P: ['#a24bff', '#f3dcff', '#24143a'], m: 0.7, kb: 1.0 }, sku: { an: 'thrust', off: 1.1, r: 1.5, n: 2, part: 'TH1', w: 2.0, P: ['#7fd0ff', '#eefaff', '#14303e'], m: 0.8 } })[e.actor],
      close: e => e.actor === 'sku' ? { an: 'run', at: 0.22, max: 4.0, v: 28 } : null,
      burst: { name: '命運三女神　命運交織！', seq: e => ({ urd: ['lash', 'gale', 'lash'], ver: ['shuttle', 'feathers', 'shuttle'], sku: ['thrust', 'rend', 'thrust'] })[e.actor] } },   /* r3.589.0：普攻／近身／爆發 */
    name: '命運三女神', sub: '兀兒德・薇兒丹蒂・詩蔻蒂', unit: UK, hpK: 6, atkK: 1.8, nat: 1, dir: 'r', gd: 1,
    actors: [{ id: 'urd', name: '兀兒德', size: 1.274, moves: [] }, { id: 'ver', name: '薇兒丹蒂', size: 1.192, moves: [] }, { id: 'sku', name: '詩蔻蒂', size: 1.294, moves: [] }],
    mv: MV, director, drawUnder, drawOver, drawSelf, props, idle: e => !!e.lnk,
    preDamage(e) { if (e.lnk) { snap(e.enc); return true; } return false; },
    onDamage(e, d) { const v = e.enc && e.enc.v; if (v && v.link && !(v.link.off > 0) && d > 0 && e.hp > 0) e.hp = Math.min(e.hpMax, e.hp + d * 0.4); return false; },   /* 牽絲：受傷 ×0.6 */
    init(enc) { for (const e of enc.units) { const p = FEET[e.actor]; e.x = p[0]; e.y = p[1]; e.face = sgn(G.H.x - e.x) || -1; }
      enc.v = { t: 0, cd: { urd: S(1.5), ver: S(2.5), sku: S(3.5), link: S(6) }, hist: [], webs: [], marks: [], shots: [], threads: [], echoes: [], snaps: [], link: null };
      G.STORY.later(30, () => G.DLG.start(G.LN('gd_norns.1'))); },
    finish(enc) { const v = enc.v; clearLnk(); v.link = null; v.webs = []; v.shots = []; v.marks = []; v.echoes = []; } });

  G.NORNS = { MV, fxStep, drawOver, drawUnder, CL, U };   /* 232：諾倫之線的助戰女神共用招式與繪製 */
  if (G.GDB) G.GDB.L.gd_norns = { map: 'G11', at: [823, 700], name: '命運三女神' };
}));
