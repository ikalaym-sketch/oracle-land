/* ==========================================================================
 * 檔案    : js/229_gd_loki.js
 * 版本    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.664.0  (2026-12-11)　北歐第四批：洛基飛刀命中炸火＋擊退、毒滴落地毒池擴散＋震飛；三女神疾風龍捲加大＋風葉、梭子貫穿光＋擊退；加姆咬擊加大＋火星；蘇爾特熔岩踩地地裂＋擊退震飛、插劍巨大地裂＋暗場、炎劍橫掃大火弧＋地裂＋擊退、世界之火橘色閃光＋震飛；閃白變暗在非頭目戰演出也能用
 * 舊版    : r3.663.0  (2026-12-11)　北歐頭目魄力：芬里爾咬／爪／裂地／斷繩（地裂、爆散、咆哮）、赫爾最後審判與冥界之門（漩渦、暗場、地裂）、鐮刀回斬、洛基分身綠焰、耶夢加得環世之勒圈線地裂、三女神羽刃冰爆／回溯漩渦／預言俯衝大地裂；各招補擊退＋震飛；閃白變暗改成全域自動（G.OLB.GX）
 * 舊版    : r3.617  (2026-12-10)　頭目特效第三批：德古拉、洛基、命運三女神、素戔嗚、道摩補上每招特效
 * 舊版    : r3.589.0  (2026-12-09)　北歐外傳頭目：普攻／近身／爆發；命運三女神借北歐招（過往之風、晶絲羽、命運毒滴、命運裂地）；修正頭目爆發計時
 * 舊版    : r3.375.0  (2026-12-04)　新增：外傳頭目 B7「洛基」（G13 世界樹頂，外傳最終戰，三段）
 * 說明    : 一段（詭計）：雙段短刀斬、三把火焰飛刀（扇射）、彈指分身（一真兩假，三人動作完全同步）。
 *           看影子分辨真假：光從左上來，真身的影子一定拖向右下；假身的影子方向不對。打假身＝被反彈少量傷害、假身消失；打中真身＝假身全散。
 *           二段（60%）：＋化為蒼蠅群追人（攻擊可打散，或甩開 4 秒）、變海豹滑行衝撞、和分身換位。
 *           三段（25%）：＋火焰纏身（走過的地上留火痕）、毒滴之洞（蛇影在頭上、毒滴鎖定預告點落下、越來越密；撐滿 12 秒或施法中打掉最大生命 15% 就結束）。
 *           戰敗：樹根把洛基拖入地底，毒蛇再次出現在頭上。測試：測試選單「外傳頭目：洛基」。
 * 素材    : a/p/b_gd_loki_*.webp（bosses.json：lk_＝真身、lks_＝劇情黑影、lk_fx_＝特效、lk_sh_＝分身投影、lk_prop_＝樹根）
 * 依賴    : 26_boss（G.BOSS.reg／api、preDamage）、222_gd_hraes（G.GDB）、221_warnfx、226_gd_fenrir（D.props 排序掛勾）
 * ========================================================================== */
'use strict';
(function () {
  const B = G.BOSS; if (!B || !B.api) return;
  const GX = () => G.OLB && G.OLB.GX, T5x = () => B.T5 && B.T5(), blow = (x, y, kb, up, dir) => { const g = GX(); if (g) g.blow(x, y, kb, up, dir); };   /* r3.663.0：神級特效／擊退震飛（251） */
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, inCircle, hit, S, sgn, begin, TK, HH } = B.api, rndA = B.api.rnd;
  const UK = 'b_gd_loki', U = () => A.get(UK), R = enc => enc.units[0];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const CL = n => { const u = U(); return u && u.act['lk_' + n]; };
  const msT = (n, fi) => { const c = CL(n); if (!c) return 30; let ms = 0; for (let i = 0; i < fi && i < c.f.length; i++) ms += c.f[i][6]; return Math.max(1, Math.round(ms / TK)); };
  const durT = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; };
  const evT = (n, j) => { const c = CL(n); return c ? msT(n, (c.evs || [c.ef])[j || 0]) : 30; };
  const fiOf = (c, ms, loop) => { if (!c) return 0; const n = c.f.length, tot = A.dur(c); let t = loop ? ms % tot : Math.min(ms, tot - 1); for (let i = 0; i < n; i++) { t -= c.f[i][6]; if (t < 0) return i; } return n - 1; };
  const WPS = 64 * 1.05 / 410, fS = (n, k) => { const c = CL(n); return c ? WPS * (k || 1) / c.k : 1; };
  const M = (x, y) => [x * 1672 / 2048, (y + 64) * 941 / 1153];   /* G13 場景稿（2048×1024，上裁 64）→ 地圖 1672×941 */
  const SLOTS = [M(698, 690), M(1063, 652), M(1442, 697)];
  const ROOTS = [['arched_root', M(415, 951), 349], ['forked_root', M(1596, 478), 282], ['knotted_root', M(1765, 843), 325]];
  const say = t => G.DLG.start([{ who: '洛基', text: t }]);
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
})();
