/* ==========================================================================
 * 檔案    : js/227_gd_jorm.js
 * 版本    : r3.833.0  (2026-12-23)　天下爭霸：全武將招式特效、切換武將蒼真留場、蒼真換武器、出征統一、布陣站定、頭目走到前線；特效計數卡死修正；上色改走顯示卡
 * 舊版    : r3.663.0  (2026-12-11)　北歐頭目魄力：芬里爾咬／爪／裂地／斷繩（地裂、爆散、咆哮）、赫爾最後審判與冥界之門（漩渦、暗場、地裂）、鐮刀回斬、洛基分身綠焰、耶夢加得環世之勒圈線地裂、三女神羽刃冰爆／回溯漩渦／預言俯衝大地裂；各招補擊退＋震飛；閃白變暗改成全域自動（G.OLB.GX）
 * 舊版    : r3.589.0  (2026-12-09)　北歐外傳頭目：普攻／近身／爆發；命運三女神借北歐招（過往之風、晶絲羽、命運毒滴、命運裂地）；修正頭目爆發計時
 * 舊版    : r3.375.0  (2026-12-04)　新增：外傳頭目 B5「耶夢加得」（G15 暴風海礁岩，三段）
 * 說明    : 巨蛇頭在礁岩左右兩側海面輪流出水：先冒泡預警 → 破水 → 竄咬／三連噴毒（落地留毒池）→ 露頭 2 秒（只有這時打得到）→ 潛回。潛水時會甩尾直線拍擊。
 *           二段（60%）：＋身體拱橋（橋上兩片逆鱗，兩片都打碎＝大傷害＋暈眩 3 秒）、巨浪（從一側掃過全場：站中央高處或翻滾閃過）。
 *           三段（25%）：＋環世之勒（蛇身沿礁岩外圈收緊，圈外是禁區；時限內打碎身上兩片逆鱗＝暈眩，逾時＝全場重擊）。
 *           戰敗：咬住自己的尾巴沉回海底。測試：測試選單「外傳頭目：耶夢加得」。
 * 素材    : a/p/b_gd_jorm_*.webp（bosses.json：jor_＝頭頸／甩尾、jor_part_＝拱身／逆鱗／蛇身、jor_fx_＝特效）
 * 依賴    : 26_boss（G.BOSS.reg／api、preDamage）、222_gd_hraes（G.GDB）、221_warnfx、226_gd_fenrir（D.props 排序掛勾）
 * ========================================================================== */
'use strict';
(function () {
  const B = G.BOSS; if (!B || !B.api) return;
  const GX = () => G.OLB && G.OLB.GX, T5x = () => B.T5 && B.T5(), blow = (x, y, kb, up, dir) => { const g = GX(); if (g) g.blow(x, y, kb, up, dir); };   /* r3.663.0：神級特效／擊退震飛（251） */
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, inCircle, hit, S, sgn, begin, TK, HH } = B.api, rndA = B.api.rnd;
  const UK = 'b_gd_jorm', U = () => A.get(UK), R = enc => enc.units[0];
  const pick = a => a[Math.floor(Math.random() * a.length)];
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

  function loopFr(c, t, a, b) { const n = c.f.length; if (t < a) return c.f[t]; return c.f[a + (t - a) % (b - a + 1)]; }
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
})();
