/* ==========================================================================
 * 檔案    : js/228_gd_hel.js
 * 版本    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.664.0  (2026-12-11)　北歐第四批：洛基飛刀命中炸火＋擊退、毒滴落地毒池擴散＋震飛；三女神疾風龍捲加大＋風葉、梭子貫穿光＋擊退；加姆咬擊加大＋火星；蘇爾特熔岩踩地地裂＋擊退震飛、插劍巨大地裂＋暗場、炎劍橫掃大火弧＋地裂＋擊退、世界之火橘色閃光＋震飛；閃白變暗在非頭目戰演出也能用
 * 舊版    : r3.663.0  (2026-12-11)　北歐頭目魄力：芬里爾咬／爪／裂地／斷繩（地裂、爆散、咆哮）、赫爾最後審判與冥界之門（漩渦、暗場、地裂）、鐮刀回斬、洛基分身綠焰、耶夢加得環世之勒圈線地裂、三女神羽刃冰爆／回溯漩渦／預言俯衝大地裂；各招補擊退＋震飛；閃白變暗改成全域自動（G.OLB.GX）
 * 舊版    : r3.624  (2026-12-10)　赫拉斯瓦爾格、希格倫、赫爾與加姆、蚩尤、八岐各頭吐息：補招式特效
 * 舊版    : r3.589.0  (2026-12-09)　北歐外傳頭目：普攻／近身／爆發；命運三女神借北歐招（過往之風、晶絲羽、命運毒滴、命運裂地）；修正頭目爆發計時
 * 說明    : 一段：冥犬加姆出戰（撲咬、連續三撲、冥火吐息），赫爾坐在骨王座上每 15 秒一次「生死審判」。
 *           二段（加姆伏地）：赫爾離座下場（冥冰鐮橫掃、亡者之手 ×5 定身 1 秒、指甲碎片扇射），審判改每 10 秒。
 *           三段（赫爾 30%）：開啟冥界之門（門半開，亡魂從門洞飛向主角，可打散）；最後的審判——地面生死兩側連換三次。
 *           生死審判：頭上出現「生」或「死」印記，地面左＝生（枯白）、右＝死（青黑）；印記和腳下那一側相同＝安全，相反＝重擊；壓在中線算前一次那側。
 *           戰敗：赫爾收鐮返座、門關上；兩人都存活。測試：測試選單「外傳頭目：赫爾與加姆」。
 * 素材    : a/p/b_gd_hel_*.webp（bosses.json：hel_／garm_＝角色、hel_fx_＝特效、hel_gate_half_open＝門片）
 * 依賴    : 26_boss（G.BOSS.reg／api、preDamage）、222_gd_hraes（G.GDB）、221_warnfx
 * ========================================================================== */
'use strict';
(function () {
  const B = G.BOSS; if (!B || !B.api) return;
  const GX = () => G.OLB && G.OLB.GX, T5x = () => B.T5 && B.T5(), blow = (x, y, kb, up, dir) => { const g = GX(); if (g) g.blow(x, y, kb, up, dir); };   /* r3.663.0：神級特效／擊退震飛（251） */
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, inCircle, hit, S, sgn, begin, TK, HH } = B.api, rndA = B.api.rnd;
  const UK = 'b_gd_hel', U = () => A.get(UK);
  const pick = a => a[Math.floor(Math.random() * a.length)];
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
  function drawOver(enc) { const v = enc.v, u = U(); if (!u) return; const { garm, hel } = units(enc);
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
      ctx.save(); ctx.fillStyle = 'rgba(20,30,40,0.25)'; ctx.beginPath(); ctx.ellipse(e.x, e.y, HH() * 0.25, HH() * 0.08, 0, 0, 6.283); ctx.fill(); ctx.restore(); } return true; }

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
})();
