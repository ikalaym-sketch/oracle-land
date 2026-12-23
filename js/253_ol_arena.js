/* ==========================================================================
 * 檔案    : js/253_ol_arena.js
 * 版本    : r3.833.0  (2026-12-23)　天下爭霸：全武將招式特效、切換武將蒼真留場、蒼真換武器、出征統一、布陣站定、頭目走到前線；特效計數卡死修正；上色改走顯示卡
 * 舊版    : r3.827.0  (2026-12-22)　挑戰者之門：挑對手改成挑戰頁
 * 舊版    : r3.663.0  (2026-12-11)　北歐頭目魄力：芬里爾咬／爪／裂地／斷繩（地裂、爆散、咆哮）、赫爾最後審判與冥界之門（漩渦、暗場、地裂）、鐮刀回斬、洛基分身綠焰、耶夢加得環世之勒圈線地裂、三女神羽刃冰爆／回溯漩渦／預言俯衝大地裂；各招補擊退＋震飛；閃白變暗改成全域自動（G.OLB.GX）
 * 舊版    : r3.662.0  (2026-12-11)　雅典娜魄力：光槍雨每標記 3 支＋地裂光爆＋震飛；突進金色速度線＋地裂＋擊退震飛；槍舞每刺光痕、末段擊退；盾擊地裂＋擊退震飛；貓頭鷹標記金色光環＋羽毛。宙斯招式補擊退／震飛（天雷、雷槍、雷踏、召雷追主角、天譴、金鷹、登場）；共用 GX.blow
 * 舊版    : r3.661.0  (2026-12-11)　宙斯特效改用現有素材：落雷 TD2＋P1_1/P1_2 補劈、雷爆 P1_8、聚雷 P1_5、雷槍 P1_4/P1_7、地面電網 P1_3/P1_9、地裂 IM5 放大（雷踏 4.6 倍）、焦痕 nd_scorch；拿掉自繪線條；保留閃白／變暗；墨底讓亮地面也看得清
 * 舊版    : r3.660.0  (2026-12-11)　宙斯魄力改造：雷槍粗雷光＋分叉＋落地雷爆、出手前手上聚雷；天雷改從上空劈下（畫面變暗＋閃白＋焦痕電紋）；雷踏地面放射電紋、擊飛加大、主角帶電；召雷三道巨雷、暴雨遠處雷閃；天譴加暗場；金鷹雷光尾跡；半血常駐電弧；王座待機不再忽大忽小並放慢淡入；共用神級特效 G.OLB.GX
 * 說明    : 競技場 O05：大門前「挑戰者之門」依序挑戰（獅子 → 斯芬克斯 → 波呂斐摩斯 → 雅典娜 → 宙斯）；全勝旗標 ol_end，之後五位都可自由重打。進度 flags.ol_ar。
 *           涅墨亞獅子：金皮減傷 50%（刀砍噴金屑）；累積傷害（4% 血量）打出破綻（armor_break 第 5～9 格循環 6 秒，全額＋30%）→ armor_restore。招式：爪擊兩連、撲擊、咆哮震波。
 *           斯芬克斯：開場伏在獅爪石台上自言自語（rest_talk）→ 起身下台開戰。爪擊、沙暴（第 6～10 格循環 5 秒，視野縮小）、翼風（推開）、俯衝。死亡化成金砂。
 *           波呂斐摩斯：獨眼弱點＝每格 eye 掛點；牠彎腰（眼睛降到劍能碰到的高度）時，從正面砍中＝打中眼睛 → 遮眼踉蹌（第 4～10 格循環），受傷 +50%。
 *               牧杖橫掃、重踏衝擊環、投石（高拋，落點預警）、擒投（第 7 格抓、第 12 格拋；被打中眼睛時放開）。
 *           雅典娜（不死，打到底播致意 yield）：長槍四連、突進、神盾格擋（第 3～7 格擋正面，擋下就盾擊反擊）、神盾凝視（同美杜莎：背對安全）、
 *               派貓頭鷹標記 3 處 → 光槍雨落在標記上。
 *           宙斯（不死，打到底播大笑 laugh）：雷擊登場、單擲雷、三連雷（高中低）、天雷（雲標記後落雷）、雷踏、喚來暴雨（O05 換暴雨底圖＋畫面上方動雲，到戰鬥結束）、
 *               血量 45% 化身金鷹：盤旋 → 俯衝三次 → 還原人形。
 *           神殿 O04：宙斯坐王座待機、雅典娜站立待機（劇情另批）。
 * 素材    : a/p/bosses.json b_ol_nemean_lion（nl_）、b_ol_sphinx（sx_）、b_ol_polyphemus（pp_）、b_ol_athena（at_＋貓頭鷹 ow_）、b_ol_zeus（zs_＋金鷹 ze_）；
 *           a/ol/sphinx_plinth.webp、a/ol/storm_0..7.webp、a/bust/bust_ol_*.webp
 * 依賴    : 26_boss、249_ol_base（G.OL.storm）、251_ol_bosses（G.OLB 共用工具）
 * ========================================================================== */
'use strict';
(function () {
  const B = G.BOSS, O = G.OLB; if (!B || !B.api || !O) return;
  const GX = O.GX;   /* r3.660.0：神級特效（251） */
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM, F = () => G.SAVE.data.flags;
  const { play, circle, lane, inCircle, inLane, hit, S, sgn, begin, end, walkTo, TK, HH } = B.api, rndA = B.api.rnd;
  const { kit, toward, kk, prjStep, dieMove, idxAt, msTo } = O;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const IM = {}, img = n => { let im = IM[n]; if (!im) { im = IM[n] = new Image(); im.src = 'a/ol/' + n + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  const evT = (U, n, j) => { const c = U.CL(n); return c && c.evs ? U.tAt(n, c.evs[j]) : 30; };
  /* 共用：不死神明的收場（播 clip 停最後一格） */
  const yieldMove = (U, n) => ({ go(e, m) { play(e, n); m.L = U.dur(e.actor + '_' + n); e.inv = 1; }, step(e, m) { if (m.t >= m.L) { e.enc.v.dead = 1; e.mv = null; e.hp = 0; e.st = 'dead'; e.t = 0; e.at = 1e9; e.aloop = false; } return false; } });
  const base = (U, nm, sub, unit, o) => Object.assign({ name: nm, sub, unit, nat: 1, dir: 'r', ol: 1, foes: [],
    idle: e => !!(e.enc && e.enc.v && e.enc.v.dying),
    preDamage(e) { const v = e.enc && e.enc.v; return !!(v && (v.dying || v.dead || e.inv || (e.mv && /^(intro|rest|rise)$/.test(e.mv.k)))); },
    floor: e => { const v = e.enc && e.enc.v; return v && !v.dead ? 1 : null; } }, o);
  const intro = (U, n) => ({ go(e, m) { play(e, n); m.L = U.dur(e.actor + '_' + n); }, step(e, m) { return m.t >= m.L; } });
  const endChk = (enc, e, kill) => { const v = enc.v; if (e.st === 'dead' || v.dying || v.dead) return true; if (e.hp <= 1 && !v.dying) { v.dying = 1; if (e.mv) end(e); begin(e, kill); return true; } return false; };

  /* ============================ 涅墨亞獅子 ============================ */
  const NL = kit('b_ol_nemean_lion', 0.8);
  const nlMV = {
    claw: { go(e, m) { play(e, 'walk', true); }, cut(e, m) { toward(e); play(e, 'claw_combo'); m.c = 1; m.t0 = m.t; m.H = [evT(NL, 'nl_claw_combo', 0), evT(NL, 'nl_claw_combo', 1)]; m.L = NL.dur('nl_claw_combo'); m.cx = e.x + e.face * kk(e) * 2.0; circle(m.cx, e.y, kk(e) * 1.4, m.H[0], '230,60,40'); },
      step(e, m) { const k = kk(e); if (!m.c) { if ((Math.abs(H.x - e.x) < k * 2.6 && Math.abs(H.y - e.y) < 40) || m.t > S(1.3) || walkTo(e, H.x - sgn(H.x - e.x) * k * 2.2, H.y, 2.6)) nlMV.claw.cut(e, m); return false; }
        const q = m.t - m.t0; if (m.H.includes(q) && B.clawFx) B.clawFx(m.cx, e.y - k * 0.6, k * 1.7, m.H.indexOf(q) ? -e.face : e.face, ['#d89a38', '#fff0c0', '#3a2810'], m.H.indexOf(q) ? 'CL8' : 'CL2');   /* r3.620.0：獅爪兩連 */
        if (m.H.includes(q) && inCircle(m.cx, e.y, k * 1.4)) hit(e, 1.1); return q >= m.L; } },
    pounce: { go(e, m) { toward(e); play(e, 'leap_pounce'); const c = NL.CL('nl_leap_pounce'), a = c.airborne || [3, 8]; m.J0 = NL.tAt('nl_leap_pounce', a[0]); m.T = evT(NL, 'nl_leap_pounce', 0); m.L = NL.dur('nl_leap_pounce'); m.x0 = e.x; m.y0 = e.y;
        const p = SC.snap(H.x - e.face * kk(e) * 0.6, H.y, 'walk', 160) || [H.x, H.y]; m.tx = p[0]; m.ty = p[1]; m.hx = H.x; m.hy = H.y; circle(m.hx, m.hy, kk(e) * 1.5, m.T, '230,60,40'); },
      step(e, m) { if (m.t > m.J0 && m.t <= m.T) { const q = (m.t - m.J0) / (m.T - m.J0); e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; }
        if (m.t === m.T) { NL.fxP('fx_pounce_impact', e.x, e.y, { under: 1, k: 1.2 }); if (B.stompFx) { B.stompFx(e.x + e.face * kk(e) * 0.8, e.y, 1.5, ['#d89a38', '#fff0c0', '#3a2810']); B.clawFx(m.hx, m.hy - kk(e) * 0.5, kk(e) * 1.6, e.face, ['#d89a38', '#fff0c0', '#3a2810'], 'CL8'); } SC.shake = 9; if (inCircle(m.hx, m.hy, kk(e) * 1.5)) hit(e, 1.4); } return m.t >= m.L; } },
    roar: { go(e, m) { toward(e); play(e, 'roar'); m.T = evT(NL, 'nl_roar', 0); m.L = NL.dur('nl_roar'); circle(e.x, e.y, kk(e) * 3.2, m.T, '240,200,120'); },
      step(e, m) { if (m.t === m.T) { const p = NL.sock(e, 'mouth') || [e.x + e.face * kk(e) * 2, e.y - kk(e) * 1.4]; NL.fxP('fx_roar_wave', p[0], p[1], { face: e.face, k: 1.3 }); SC.shake = 7;
          if (inCircle(e.x, e.y, kk(e) * 3.2)) { hit(e, 0.7); if (G.knockHero) G.knockHero(e.x, e.y, 2.4); } } return m.t >= m.L; } },
    brk: { go(e, m) { play(e, 'armor_break'); const c = NL.CL('nl_armor_break'), lr = c.loop_range || [4, 8]; m.a0 = msTo(c, lr[0]); m.a1 = msTo(c, lr[1] + 1); m.L = S(6); e.enc.v.broken = 1; G.UI.toast('金皮失去光澤了——全力進攻！'); SC.shake = 6; if (B.inkFx) { B.inkFx('IM6', e.x, e.y - kk(e) * 1.0, kk(e) * 2.6, ['#d89a38', '#fff0c0', '#3a2810'], { life: 700, grow: 0.3 }); B.inkFx('DV4', e.x, e.y - kk(e) * 1.0, kk(e) * 2.4, ['#d89a38', '#fff0c0', '#3a2810'], { life: 420 }); } },   /* r3.620.0：金皮碎裂（碎片噴散） */
      step(e, m) { if (m.t < m.L) { if (e.at >= m.a1) e.at = m.a0 + (e.at - m.a1); return false; } if (!m.out) { m.out = 1; e.at = m.a1; m.E = m.t + Math.round((A.dur(NL.CL('nl_armor_break')) - m.a1) / TK); } if (m.t >= m.E) { begin(e, 'rst'); } return false; } },
    rst: { go(e, m) { play(e, 'armor_restore'); m.L = NL.dur('nl_armor_restore'); e.enc.v.broken = 0; e.enc.v.poise = 0; if (B.inkFx) { B.inkFx('DV7', e.x, e.y - kk(e) * 1.0, kk(e) * 2.4, ['#d89a38', '#fff0c0', '#3a2810'], { life: 1000, rise: 40 }); B.inkFx('MA1', e.x, e.y - kk(e) * 1.0, kk(e) * 3.0, ['#d89a38', '#fff0c0', '#3a2810'], { life: 900, a: 0.6 }); } },   /* r3.620.0：金皮重新覆上（金光） */ step(e, m) { return m.t >= m.L; } },
    intro: intro(NL, 'entrance'), die: dieMove(NL) };
  B.reg('ol_nemean_lion', base(NL, '涅墨亞獅子', '刀槍不入的金獅', 'b_ol_nemean_lion', { kit: { melee: { an: 'claw_combo', off: 1.3, r: 1.8, n: 2, part: 'SL2', w: 2.6, P: ['#e8c050', '#fff4c8', '#3a2a08'], m: 0.9 }, close: { an: 'walk', at: 0.3, max: 4.4, v: 28, jump: 1, stop: 1.4 }, burst: { name: '涅墨亞獅子　金獅連爪！', seq: ['claw', 'pounce', 'claw'] } }, hpK: 22, atkK: 2.0, actors: [{ id: 'nl', name: '涅墨亞獅子', size: 2.0, moves: [] }], mv: nlMV,
    director(enc) { const v = enc.v, e = enc.units[0]; v.t++; if (enc.cd > 0) enc.cd--; NL.fxStep(); if (endChk(enc, e, 'die')) return;
      if (!v.intro) { v.intro = 1; begin(e, 'intro'); enc.cd = S(0.4); return; }
      if (e.mv || enc.cd > 0 || e.st === 'hurt') return; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), k = kk(e);
      const kx = pick(d < k * 3 ? ['claw', 'claw', 'roar'] : ['pounce', 'pounce', 'claw']); begin(e, kx); enc.cd = S(rndA(0.8, 1.3)); },
    drawUnder() { NL.fxDraw(true); }, drawOver() { NL.fxDraw(false); }, drawSelf(e) { return !!NL.drawBody(e, 1.0); },
    onDamage(e, d) { const v = e.enc.v; if (v.broken) { e.hp = Math.max(1, e.hp - d * 0.3); return false; }
      e.hp = Math.min(e.hpMax, e.hp + d * 0.5);   /* r3.437.0：金皮 75% → 50%、破綻 4 → 6 秒、破綻追加 20% → 30%、破綻門檻 7% → 4%（原本打很久像一直補血） */ v.poise = (v.poise || 0) + d; if (G.t - (v.spk || 0) > 8) { v.spk = G.t; const p = NL.sock(e, 'hide') || [e.x, e.y - kk(e)]; NL.fxP('fx_hide_spark', p[0], p[1], { k: 0.9 }); }
      if (!v.tip) { v.tip = 1; G.UI.toast('金色的毛皮刀槍不入——連續砍出破綻'); }
      if (v.poise >= e.hpMax * 0.04 && !(e.mv && /^(brk|rst|intro|die)$/.test(e.mv.k))) { if (e.mv) end(e); begin(e, 'brk'); } return false; },
    init(enc) { const e = enc.units[0]; enc.name = '刀槍不入的金獅　涅墨亞獅子'; e.face = 1; e.vh = 200; enc.v = { t: 0, prj: [], poise: 0 }; } }));

  /* ============================ 斯芬克斯 ============================ */
  const stp = (n, x, y, w, P, o) => B.stp && B.stp(n, x, y, w, P, o), T5 = () => G.YSK && G.YSK.ELFX && G.YSK.ELFX.on && G.YSK.ELFX.T, EL5 = () => G.YSK && G.YSK.ELFX;
  const SDP = ['#d8b070', '#fff0d0', '#3a2a14'], THP = ['#8fb8ff', '#f0f6ff', '#141c3a'];
  const SX = kit('b_ol_sphinx', 0.85), PL = { x: 844, y: 372, on: 0 };
  const plDraw = () => { if (!PL.on || SC.id !== 'O05') return; const im = img('sphinx_plinth'); if (!im) return; const s = 3.9 * HH() * SC.depth(PL.y) / 400; ctx.drawImage(im, PL.x - 192 * s, PL.y - 180 * s, 384 * s, 192 * s); };
  const plMount = () => { const s = 3.9 * HH() * SC.depth(PL.y) / 400; return [PL.x, PL.y - 108 * s]; };
  const sxMV = {
    rest: { go(e, m) { play(e, 'rest_talk', true); e.x = PL.x; e.y = PL.y + 2; e.face = 1; e.enc.v.up = PL.y - plMount()[1]; }, step(e, m) { return false; } },
    rise: { go(e, m) { play(e, 'rise'); m.L = SX.dur('sx_rise'); m.x0 = e.x; m.y0 = e.y; m.u0 = e.enc.v.up || 0; m.tx = e.x; m.ty = e.y + kk(e) * 1.2; },
      step(e, m) { const q = Math.min(1, m.t / m.L), v = e.enc.v; e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; v.up = m.u0 * (1 - q) * (1 - q); if (m.t >= m.L) { v.up = 0; PL.on = 0; if (B.stompFx) B.stompFx(e.x, e.y, 1.6, ['#c8a060', '#fff0c8', '#3a2810']); return true; } return false; } },   /* r3.616.0：落地揚沙 */
    /* r3.590.0：大招「沙漏崩落」（取代謎題）：以主角為中心切 8 塊，除了「安全那一塊」其餘依序塌陷；每 0.9 秒安全塊往旁邊移一格，跟著走就能躲。
     * 一般 4 波；修羅以上 6 波，第 4 波安全塊一次跳兩格。結束破綻 2 秒 */
    hourglass: { go(e, m) { play(e, 'sandstorm'); B.kit.burstCue(e, '斯芬克斯　沙漏崩落！'); m.cx = H.x; m.cy = H.y; m.n = e.enc.diff >= 3 ? 6 : 4; m.i = -1; m.s = Math.floor(Math.random() * 8); m.dir = Math.random() < 0.5 ? 1 : -1; const t5 = T5(); if (t5) t5.ep('IM7'); },
      spots(m) { const R = [HH() * 1.15, HH() * 2.35], L = [[m.cx, m.cy, -1]]; for (let k = 0; k < 8; k++) { const a = k * 0.785 + 0.39; for (const r of R) L.push([m.cx + Math.cos(a) * r, m.cy + Math.sin(a) * r / 1.6, k]); } return L; },
      step(e, m) { const W = S(0.9), q = m.t - S(0.5); if (q < 0) return false; const i = Math.floor(q / W), k = q % W;
        if (i >= m.n) { if (!m.br) { m.br = 1; play(e, 'idle', true); B.kit.breach(e, 2.0); e.open = S(2.0); } return q > m.n * W + S(0.3); }
        if (k === 0) { m.i = i; if (i > 0) m.s = (m.s + m.dir * (m.n === 6 && i === 3 ? 2 : 1) + 8) % 8; for (const p of sxMV.hourglass.spots(m)) if (p[2] !== m.s) circle(p[0], p[1], HH() * 0.72, W - 2, '220,170,90');
          const a = m.s * 0.785 + 0.39; circle(m.cx + Math.cos(a) * HH() * 1.75, m.cy + Math.sin(a) * HH() * 1.75 / 1.6, HH() * 0.95, W - 2, '255,255,255');   /* r3.594.0：安全塊＝藍色安全圈 */ if (i === 0) G.UI.toast('沙地在塌——跟著不亮的那一塊走！'); }
        if (k === W - 2) { let h = 0; for (const p of sxMV.hourglass.spots(m)) if (p[2] !== m.s) { stp('IM7', p[0], p[1], HH() * 1.5, SDP, { g: 1, lift: 0.25, life: 380, a: 0.8 }); if (inCircle(p[0], p[1], HH() * 0.72)) h = 1; } SC.shake = Math.max(SC.shake || 0, 4); if (h) hit(e, 0.9); }
        return false; } },
    claw: { go(e, m) { play(e, 'walk', true); }, cut(e, m) { toward(e); play(e, 'claw'); m.c = 1; m.t0 = m.t; m.T = evT(SX, 'sx_claw', 0); m.L = SX.dur('sx_claw'); m.cx = e.x + e.face * kk(e) * 1.9; circle(m.cx, e.y, kk(e) * 1.3, m.T, '230,60,40'); },
      step(e, m) { const k = kk(e); if (!m.c) { if ((Math.abs(H.x - e.x) < k * 2.4 && Math.abs(H.y - e.y) < 40) || m.t > S(1.2) || walkTo(e, H.x - sgn(H.x - e.x) * k * 2.0, H.y, 2.6)) sxMV.claw.cut(e, m); return false; }
        const q = m.t - m.t0; if (q === m.T && B.clawFx) B.clawFx(m.cx, e.y - k * 0.55, k * 1.5, e.face, ['#c8a060', '#fff0c8', '#3a2810'], 'CL2');   /* r3.616.0：獅爪 */
        if (q === m.T && inCircle(m.cx, e.y, k * 1.3)) hit(e, 1.15); return q >= m.L; } },
    sand: { go(e, m) { play(e, 'sandstorm'); const c = SX.CL('sx_sandstorm'), lr = c.loop_range || [5, 9]; m.T = evT(SX, 'sx_sandstorm', 0); m.a0 = msTo(c, lr[0]); m.a1 = msTo(c, lr[1] + 1); m.L = m.T + S(5); },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) { v.sand = 1; G.UI.toast('沙暴——看不清四周'); } if (m.t > m.T && m.t < m.L) { if (e.at >= m.a1) e.at = m.a0 + (e.at - m.a1); if (m.t % 40 === 0) SX.fxP('fx_sandstorm', e.x, e.y, { k: 1.6 }); if (m.t % 60 === 0 && inCircle(e.x, e.y, kk(e) * 4)) hit(e, 0.25); return false; }
        if (m.t >= m.L && !m.out) { m.out = 1; v.sand = 0; e.at = m.a1; m.E = m.t + Math.round((A.dur(SX.CL('sx_sandstorm')) - m.a1) / TK); } return m.out && m.t >= m.E; }, stop(e) { e.enc.v.sand = 0; } },
    gale: { go(e, m) { toward(e); play(e, 'wing_gale'); m.T = evT(SX, 'sx_wing_gale', 0); m.L = SX.dur('sx_wing_gale'); lane(e.x, e.y, e.x + e.face * kk(e) * 6, e.y, kk(e) * 1.3, m.T, '230,200,140'); },
      step(e, m) { if (m.t === m.T) { if (!(B.galeFx && B.galeFx(e.x + e.face * kk(e) * 0.8, e.y, e.face, 6, ['#c8a060', '#fff0c8', '#3a2810']))) SX.fxP('fx_wing_gale', e.x + e.face * kk(e) * 2.5, e.y - kk(e) * 0.6, { face: e.face, k: 1.3 });   /* r3.616.0：翼風三道 */ if (inLane(e.x, e.y, e.x + e.face * kk(e) * 6, e.y, kk(e) * 1.3)) { hit(e, 0.8); if (G.knockHero) G.knockHero(e.x, e.y, 2.8, [e.face, 0]); } } return m.t >= m.L; } },
    dive: { go(e, m) { toward(e); play(e, 'dive_strike'); const c = SX.CL('sx_dive_strike'), a = c.airborne || [2, 7]; m.J0 = SX.tAt('sx_dive_strike', a[0]); m.J1 = SX.tAt('sx_dive_strike', 9); m.T = evT(SX, 'sx_dive_strike', 0); m.L = SX.dur('sx_dive_strike'); m.x0 = e.x; m.y0 = e.y; m.hx = H.x; m.hy = H.y;
        const p = SC.snap(H.x - e.face * kk(e) * 1.5, H.y, 'walk', 160) || [H.x, H.y]; m.tx = p[0]; m.ty = p[1]; circle(m.hx, m.hy, kk(e) * 1.4, m.T, '230,60,40'); },
      step(e, m) { if (m.t > m.J0 && m.t <= m.J1) { const q = (m.t - m.J0) / (m.J1 - m.J0); e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; } if (m.t === m.T) { SC.shake = 8; if (B.stompFx) { B.stompFx(m.tx + e.face * kk(e) * 0.8, m.ty, 1.4, ['#c8a060', '#fff0c8', '#3a2810']); B.clawFx(m.hx, m.hy - kk(e) * 0.5, kk(e) * 1.5, e.face, ['#c8a060', '#fff0c8', '#3a2810'], 'CL8'); } if (inCircle(m.hx, m.hy, kk(e) * 1.4)) hit(e, 1.35); } return m.t >= m.L; } },   /* r3.616.0：俯衝落地＋爪 */
    die: { go(e, m) { e.enc.v.sand = 0; play(e, 'death'); m.T = evT(SX, 'sx_death', 0); m.L = SX.dur('sx_death'); }, step(e, m) { if (m.t === m.T) SX.fxP('fx_sand_dissolve', e.x, e.y - kk(e) * 0.6, { k: 1.4 }); if (m.t >= m.L) { e.enc.v.dead = 1; e.mv = null; e.hp = 0; e.st = 'dead'; e.t = 0; e.at = 1e9; e.aloop = false; e.gone = 1; } return false; } } };
  B.reg('ol_sphinx', base(SX, '斯芬克斯', '謎語的守門者', 'b_ol_sphinx', { kit: { melee: { an: 'claw', off: 1.2, r: 1.7, n: 2, part: 'SL2', w: 2.4, P: ['#d8b070', '#fff0d0', '#3a2a14'], m: 0.85 }, close: { an: 'walk', at: 0.28, max: 4.4, v: 28, jump: 1, stop: 1.3 }, burst: { name: '斯芬克斯　風沙連擊！', seq: ['claw', 'dive', 'gale'] } }, hpK: 22, atkK: 2.0, actors: [{ id: 'sx', name: '斯芬克斯', size: 1.6, moves: [] }], mv: sxMV,
    director(enc) { const v = enc.v, e = enc.units[0]; v.t++; if (enc.cd > 0) enc.cd--; SX.fxStep(); if (endChk(enc, e, 'die')) return;
      if (!v.intro && G.TK && G.TK.LIVE && G.TK.LIVE.on) { v.intro = 1; v.talked = 1; return; }   /* 天下爭霸不演開場對話：直接能打（原本一直坐著等對話，整場不動） */
      if (!v.intro) { v.intro = 1; begin(e, 'rest'); G.CAMLOOK = { x: PL.x, y: PL.y - 40 }; G.STORY.later(30, () => G.DLG.start([say('#ol_sphinx|斯芬克斯', '早上四隻腳，中午兩隻腳，晚上三隻腳……'), say('#ol_sphinx|斯芬克斯', '從前，每個走過我面前的旅人，我都會問這一題。答不出來的，就留下來陪我。'),
          say('#ol_sphinx|斯芬克斯', '後來，有個人答出來了。……之後，就再也沒有人來了。'), say('#ol_sphinx_fight|斯芬克斯', '（睜開眼睛，看著你）你呢？你走到晚上的時候，還會拿著那把劍嗎？'), say('#ol_sphinx_fight|斯芬克斯', '……算了。不用回答。用劍告訴我就好。')], () => { v.talked = 1; G.CAMLOOK = null; })); return; }
      if (e.mv && e.mv.k === 'rest' && v.talked) { end(e); begin(e, 'rise'); enc.cd = S(0.3); return; }
      if (e.mv || enc.cd > 0 || e.st === 'hurt') return; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), k = kk(e); if (v.t > S(12) && !(v.hgCd > v.t)) { v.hgCd = v.t + S(enc.diff >= 3 ? 24 : 30); begin(e, 'hourglass'); enc.cd = S(1.0); return; }   /* r3.590.0 */
      let L = d < k * 2.8 ? ['claw', 'claw', 'gale'] : ['dive', 'gale', 'claw'];
      if (!(v.sandCd > v.t)) { L = ['sand']; v.sandCd = v.t + S(e.hp < e.hpMax * 0.5 ? 14 : 20); } begin(e, pick(L)); enc.cd = S(rndA(0.8, 1.3)); },
    drawUnder(enc) { plDraw(); SX.fxDraw(true); },
    drawOver(enc) { SX.fxDraw(false); const v = enc.v; v.sa = (v.sa || 0) + ((v.sand ? 1 : 0) - (v.sa || 0)) * 0.05; if (v.sa > 0.02) { const { vw, vh } = SC.view(), x0 = SC.cam.x - vw / 2, y0 = SC.cam.y - vh / 2, hx = G.H.x, hy = G.H.y - HH() * 0.5;
        const g = ctx.createRadialGradient(hx, hy, HH() * 0.9, hx, hy, HH() * 3.2); g.addColorStop(0, 'rgba(190,150,90,0)'); g.addColorStop(1, 'rgba(170,130,75,' + ((G.TK && G.TK.LIVE && G.TK.LIVE.on ? 0.3 : 0.92) * v.sa).toFixed(3) + ')'); ctx.save(); ctx.fillStyle = g; ctx.fillRect(x0, y0, vw, vh); ctx.restore(); } },
    drawSelf(e) { if (e.gone) return true; const up = e.enc.v.up || 0; if (!up) return !!SX.drawBody(e, 0.9); ctx.save(); ctx.translate(0, -up); SX.drawBody(e, 0); ctx.restore(); return true; },
    init(enc) { const e = enc.units[0]; enc.name = '謎語的守門者　斯芬克斯'; e.face = 1; e.vh = 170; PL.on = 1; enc.v = { t: 0, prj: [] }; },
    finish(enc) { PL.on = 0; enc.v.sand = 0; G.CAMLOOK = null; } }));

  /* ============================ 波呂斐摩斯 ============================ */
  const PP = kit('b_ol_polyphemus', 0.8);
  const ppMV = {
    sweep: { go(e, m) { play(e, 'walk', true); }, cut(e, m) { toward(e); play(e, 'staff_sweep'); m.c = 1; m.t0 = m.t; m.T = evT(PP, 'pp_staff_sweep', 0); m.L = PP.dur('pp_staff_sweep'); m.cx = e.x + e.face * kk(e) * 2.6; lane(e.x, e.y, e.x + e.face * kk(e) * 4.2, e.y, kk(e) * 1.1, m.T, '230,60,40'); },
      step(e, m) { const k = kk(e); if (!m.c) { if ((Math.abs(H.x - e.x) < k * 3.6 && Math.abs(H.y - e.y) < 50) || m.t > S(1.4) || walkTo(e, H.x - sgn(H.x - e.x) * k * 3, H.y, 2.2)) ppMV.sweep.cut(e, m); return false; }
        const q = m.t - m.t0; if (q === m.T && B.slashFx) { B.slashFx(e.x + e.face * k * 2.4, e.y - k * 0.6, k * 3.0, e.face, null, 'SL2', 0.08); B.impactFx(e.x + e.face * k * 3.4, e.y, 1.3); }   /* r3.616.0：巨棒橫掃弧＋掃地塵 */
        if (q === m.T && inLane(e.x, e.y, e.x + e.face * k * 4.2, e.y, k * 1.1)) { hit(e, 1.2); if (G.knockHero) G.knockHero(e.x, e.y, 1.8, [e.face, 0]); } return q >= m.L; } },
    stomp: { go(e, m) { play(e, 'stomp'); m.T = evT(PP, 'pp_stomp', 0); m.L = PP.dur('pp_stomp'); circle(e.x, e.y, kk(e) * 2.8, m.T, '230,60,40'); },
      step(e, m) { if (m.t === m.T) { if (!(B.stompFx && B.stompFx(e.x + e.face * kk(e) * 0.5, e.y, 2.8))) PP.fxP('fx_stomp_ring', e.x, e.y, { under: 1, k: 1.4 }); SC.shake = 10;   /* r3.616.0：巨人踏地 */ if (inCircle(e.x, e.y, kk(e) * 2.8)) hit(e, 1.25); } return m.t >= m.L; } },
    throw: { go(e, m) { toward(e); play(e, 'boulder_throw'); m.T = evT(PP, 'pp_boulder_throw', 0); m.L = PP.dur('pp_boulder_throw'); m.hx = H.x; m.hy = H.y; m.fl = 48; circle(m.hx, m.hy, kk(e) * 1.3, m.T + m.fl, '230,120,40'); },
      step(e, m) { if (m.t === m.T) { const p = PP.sock(e, 'release') || [e.x, e.y - kk(e) * 2.5]; e.enc.v.prj.push({ e, x0: p[0], y0: p[1], x: p[0], y: p[1], tx: m.hx, ty: m.hy, t: 0, life: m.fl }); } return m.t >= m.L; } },
    grab: { go(e, m) { toward(e); play(e, 'grab_toss'); m.G = evT(PP, 'pp_grab_toss', 0); m.T = evT(PP, 'pp_grab_toss', 1); m.L = PP.dur('pp_grab_toss'); m.cx = e.x + e.face * kk(e) * 1.8; circle(m.cx, e.y, kk(e) * 1.2, m.G, '230,60,40'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.G && B.clawFx) B.clawFx(m.cx, e.y - kk(e) * 0.6, kk(e) * 1.6, e.face, null, 'CL1');   /* r3.616.0：巨手抓下 */
        if (m.t === m.G && inCircle(m.cx, e.y, kk(e) * 1.2)) { v.held = 1; G.UI.toast('被抓住了！'); }
        if (v.held && m.t > m.G && m.t < m.T) { G.H._stn = Math.max(G.H._stn || 0, 4); const p = PP.sock(e, 'hand'); if (p) { G.H.x = p[0]; G.H.y = e.y + 2; } }
        if (m.t === m.T && v.held) { v.held = 0; G.H._stn = 0; const p = SC.snap(e.x + e.face * kk(e) * 3.5, e.y, 'walk', 200); if (p) { G.H.x = p[0]; G.H.y = p[1]; } if (B.stompFx) B.stompFx(G.H.x, G.H.y, 1.2); hit(e, 1.5); SC.shake = 8; } return m.t >= m.L; },   /* r3.616.0：被摔落地 */
      stop(e) { const v = e.enc.v; if (v.held) { v.held = 0; G.H._stn = 0; } } },
    stun: { go(e, m) { play(e, 'eye_stun'); const c = PP.CL('pp_eye_stun'), lr = c.loop_range || [3, 9]; m.a0 = msTo(c, lr[0]); m.a1 = msTo(c, lr[1] + 1); m.L = S(3.2); e.vuln = 1; },
      step(e, m) { if (m.t < m.L) { if (e.at >= m.a1) e.at = m.a0 + (e.at - m.a1); if (m.t % 14 === 0 && B.dazeFx) { const y = eyeAt(e); B.dazeFx(e, kk(e), y ? [y.x, y.y] : null); } return false; } if (!m.out) { m.out = 1; e.at = m.a1; m.E = m.t + Math.round((A.dur(PP.CL('pp_eye_stun')) - m.a1) / TK); } return m.t >= m.E; }, stop(e) { e.vuln = 0; } },
    intro: intro(PP, 'entrance'), die: dieMove(PP) };
  /* 眼睛：目前格的 eye 掛點（世界座標＋離地高） */
  function eyeAt(e) { const n = e.actor + '_' + (e.an === 'run' ? 'walk' : e.an), c = PP.CL(n); if (!c || !c.sk) return null; const i = idxAt(c, e.at, e.aloop || c.loop), o = c.sk[i] && c.sk[i].eye; if (!o) return null; const s = PP.sS(e.y) * (c.f[i][8] || 1);
    return { x: e.x + e.face * o[0] * s, y: e.y + o[1] * s, h: -o[1] * s, ok: o[3] && o[4] }; }
  B.reg('ol_polyphemus', base(PP, '波呂斐摩斯', '獨眼的牧羊巨人', 'b_ol_polyphemus', { kit: { melee: { an: 'staff_sweep', off: 1.8, r: 2.2, n: 1, part: 'SL2', w: 3.2, P: ['#d8c8a8', '#fff4e0', '#2a2218'], m: 1.0, at0: 0.5, kb: 1.4 }, burst: { name: '波呂斐摩斯　巨人亂打！', seq: ['sweep', 'stomp', 'sweep'] } }, hpK: 24, atkK: 2.1, actors: [{ id: 'pp', name: '波呂斐摩斯', size: 2.6, moves: [] }], mv: ppMV,
    director(enc) { const v = enc.v, e = enc.units[0]; v.t++; if (enc.cd > 0) enc.cd--; PP.fxStep();
      for (const p of v.prj) { p.t++; const q = p.t / p.life; p.x = p.x0 + (p.tx - p.x0) * q; p.y = p.y0 + (p.ty - p.y0) * q - Math.sin(Math.PI * q) * kk(e) * 3; if (p.t >= p.life) { p.dead = 1; PP.fxP('fx_boulder_impact', p.tx, p.ty, { k: 1.2 }); SC.shake = 6; if (inCircle(p.tx, p.ty, kk(e) * 1.3)) hit(e, 1.3); } }
      v.prj = v.prj.filter(p => !p.dead);
      if (endChk(enc, e, 'die')) { if (v.held) { v.held = 0; G.H._stn = 0; } return; }
      if (!v.intro) { v.intro = 1; begin(e, 'intro'); enc.cd = S(0.4); return; }
      if (e.mv || enc.cd > 0 || e.st === 'hurt') return; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), k = kk(e);
      begin(e, pick(d < k * 3.2 ? ['sweep', 'stomp', 'grab', 'sweep'] : ['throw', 'throw', 'sweep'])); enc.cd = S(rndA(0.9, 1.4)); },
    drawUnder() { PP.fxDraw(true); },
    drawOver(enc) { const u = PP.U(), c = PP.CL('fx_boulder'); if (c) for (const p of enc.v.prj) A.draw(u, A.frameAt(c, p.t * TK), p.x, p.y, PP.sS(p.ty), false, 1); PP.fxDraw(false); },
    drawSelf(e) { return !!PP.drawBody(e, 1.3); },
    /* 正面砍中低下來的眼睛＝弱點 */
    onDamage(e, d) { const v = e.enc.v, Hh = G.H, k = kk(e); if (e.vuln) { e.hp = Math.max(1, e.hp - d * 0.5); return false; }
      const ey = eyeAt(e); if (!ey || !ey.ok || (v.eyeCd || 0) > G.t || (e.mv && /^(intro|die)$/.test(e.mv.k))) return false;
      const front = sgn(Hh.x - e.x) === e.face && Math.abs(Hh.x - ey.x) < k * 2.2;
      if (front && ey.h < k * 1.8) { v.eyeCd = G.t + S(5); PP.fxP('fx_eye_hit', ey.x, ey.y, { k: 1.1 }); e.hp = Math.max(1, e.hp - d * 1.5); SC.shake = 8; G.UI.toast('打中獨眼了！');
        for (const p of v.prj) if (p.t < 2) p.dead = 1; if (e.mv) end(e); begin(e, 'stun'); }
      else if (!v.tip && v.t > S(6)) { v.tip = 1; G.UI.toast('牠彎腰的時候，獨眼就在劍下'); } return false; },
    init(enc) { const e = enc.units[0]; enc.name = '獨眼的牧羊巨人　波呂斐摩斯'; e.face = 1; e.vh = 260; enc.v = { t: 0, prj: [] }; },
    finish(enc) { if (enc.v.held) { enc.v.held = 0; G.H._stn = 0; } } }));

  /* ============================ 雅典娜 ============================ */
  const AT = kit('b_ol_athena', 1.0), OWL = { on: 0 }, ATP = ['#ffd468', '#fffbe6', '#46381a'];
  /* r3.662.0：雅典娜魄力：光槍雨每個標記 3 支、落地地裂＋光爆、震飛；突進金色光軌、擊退；槍舞每刺光痕、末段擊退；盾擊擊退＋震飛、地裂；貓頭鷹標記金色光陣＋羽毛（全用現有素材） */
  const T5a = () => B.T5 && B.T5();
  const owlDraw = () => { if (!OWL.on) return; const c = AT.CL(OWL.an); if (!c) return; A.draw(AT.U(), A.frameAt(c, (G.t - OWL.t0) * TK), OWL.x, OWL.y, AT.sS(OWL.gy || OWL.y) * 1.1, OWL.face < 0, 1); };
  function owlStep(enc) { const v = enc.v; if (!OWL.on) return; const k = HH(); OWL.t++;
    if (OWL.st === 'go') { const tx = G.H.x, ty = G.H.y - k * 2.2, dx = tx - OWL.x, dy = ty - OWL.y, d = Math.hypot(dx, dy); OWL.face = sgn(dx) || OWL.face; if (d < 8) { OWL.st = 'mark'; OWL.an = 'ow_hover_mark'; OWL.t0 = G.t; OWL.n = 0; OWL.mt = 0; } else { OWL.x += dx / d * 7; OWL.y += dy / d * 7; } }
    else if (OWL.st === 'mark') { OWL.x += (G.H.x - OWL.x) * 0.05; OWL.y += (G.H.y - k * 2.2 - OWL.y) * 0.05; OWL.gy = G.H.y; if (++OWL.mt % 40 === 1) { v.marks.push({ x: G.H.x, y: G.H.y, t: 0 }); AT.fxP('fx_mark_ring', G.H.x, G.H.y, { under: 1, loop: 1, life: S(6) }); { const t = T5a(), k2 = HH() * SC.depth(G.H.y); if (t) { t.rs('ym_E1', G.H.x, G.H.y, k2 * 1.3, { sy: 0.4, life: 5800, col: '#ffd468', mode: 'lighter', a: 0.8, fi: 0.05, fp: 2, spin: 0.01 }); t.ring(G.H.x, G.H.y, k2, 1.3, ATP, 900); t.part('PR3', G.H.x + k2 * 0.4, G.H.y - k2 * 1.8, k2 * 1.0, { life: 1400, mode: 'lighter', col: '#f4e8c8', a: 0.85, rise: -40, spin: 0.01, fi: 0.1 }); t.part('WI3', G.H.x, G.H.y - k2 * 1.6, k2 * 1.2, { life: 900, mode: 'lighter', col: '#f4e8c8', a: 0.8, rise: -30, grow: 0.3 }); } } if (++OWL.n >= 3) { OWL.st = 'off'; OWL.an = 'ow_fly'; OWL.t0 = G.t; } } }
    else if (OWL.st === 'off') { OWL.x += OWL.face * 6; OWL.y -= 4; if (OWL.t > 120) OWL.on = 0; } }
  const atMV = {
    combo: { go(e, m) { play(e, 'walk', true); }, cut(e, m) { toward(e); play(e, 'spear_combo'); m.c = 1; m.t0 = m.t; const c = AT.CL('at_spear_combo'); m.H = (c.evs || [3, 6, 9, 12]).map(i => AT.tAt('at_spear_combo', i)); m.L = AT.dur('at_spear_combo'); lane(e.x, e.y, e.x + e.face * kk(e) * 2.6, e.y, kk(e) * 0.5, m.H[0], '230,60,40'); },
      step(e, m) { const k = kk(e); if (!m.c) { if ((Math.abs(H.x - e.x) < k * 2.2 && Math.abs(H.y - e.y) < 34) || m.t > S(1.2) || walkTo(e, H.x - sgn(H.x - e.x) * k * 1.8, H.y, 3.0)) atMV.combo.cut(e, m); return false; }
        const q = m.t - m.t0, j = m.H.indexOf(q); if (j >= 0) { const p = AT.sock(e, 'spear_tip') || [e.x + e.face * k * 1.6, e.y - k * 0.6]; AT.fxP('fx_spear_thrust', p[0], p[1], { face: e.face }); if (B.thrustFx) B.thrustFx(p[0], p[1], k * (j === m.H.length - 1 ? 1.5 : 1.1), e.face, ['#ffd468', '#fffbe6', '#46381a']);   /* r3.616.0：槍刺光 */ const t = T5a(); if (t) { t.part('SL6', p[0] + e.face * k * 0.6, p[1], k * (j === m.H.length - 1 ? 2.6 : 1.8), { rot: e.face < 0 ? Math.PI : 0, life: 220, mode: 'lighter', col: '#ffd468', a: 0.95, sy: 0.6, fi: 0.02, grow: 0.15 }); t.pt('fire_ember', p[0], p[1], k, 3, { sp: 5 }); }
        if (inLane(e.x, e.y, e.x + e.face * k * 2.6, e.y, k * 0.6)) { const last = j === m.H.length - 1; hit(e, j === 3 ? 1.1 : 0.75); GX.blow(e.x, e.y, last ? 2.4 : 0.6, last ? 0.6 : 0, [e.face, 0]); } } return q >= m.L; } },
    lunge: { go(e, m) { toward(e); play(e, 'spear_lunge'); m.D0 = evT(AT, 'at_spear_lunge', 0); m.T = evT(AT, 'at_spear_lunge', 1); m.L = AT.dur('at_spear_lunge'); m.x0 = e.x; m.y0 = e.y; const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1, L = Math.min(d, kk(e) * 5);
        m.tx = e.x + dx / d * (L - kk(e) * 0.8); m.ty = e.y + dy / d * (L - kk(e) * 0.8) * 0.7; lane(e.x, e.y, m.tx + e.face * kk(e), m.ty, kk(e) * 0.6, m.T, '230,60,40'); },
      step(e, m) { if (m.t > m.D0 && m.t <= m.T) { const q = (m.t - m.D0) / (m.T - m.D0), nx = m.x0 + (m.tx - m.x0) * q, ny = m.y0 + (m.ty - m.y0) * q; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } if ((m.t & 3) === 0 && B.impactFx) B.impactFx(e.x - e.face * kk(e) * 0.6, e.y, 0.6, ['#ffd468', '#fffbe6', '#46381a']); if ((m.t & 1) === 0) { const t = T5a(); if (t) t.part('TH2', e.x - e.face * kk(e) * 0.9, e.y - kk(e) * 0.6, kk(e) * 2.4, { rot: Math.atan2(m.ty - m.y0, m.tx - m.x0), life: 260, mode: 'lighter', col: '#ffd468', a: 0.85, sy: 0.8, fi: 0.02, fl: e.face < 0 }); } }
        if (m.t === m.T) { const p = AT.sock(e, 'spear_tip') || [e.x + e.face * kk(e) * 1.6, e.y - kk(e) * 0.6]; AT.fxP('fx_spear_thrust', p[0], p[1], { face: e.face, k: 1.3 }); if (B.thrustFx) { B.thrustFx(p[0], p[1], kk(e) * 2.0, e.face, ['#ffd468', '#fffbe6', '#46381a']); B.coneFx(p[0], p[1], e.face, kk(e) * 0.6, ['#ffd468', '#fffbe6', '#46381a'], 0.7); }   /* r3.616.0：突進長刺＋破風 */ GX.cracks(p[0], e.y, 1.4, { P: ATP }); if (inLane(m.x0, m.y0, e.x + e.face * kk(e) * 1.5, e.y, kk(e) * 0.7)) { hit(e, 1.3); GX.blow(e.x, e.y, 3.2, 0.7, [m.tx - m.x0, m.ty - m.y0]); } } return m.t >= m.L; } },
    guard: { go(e, m) { toward(e); play(e, 'aegis_guard'); const c = AT.CL('at_aegis_guard'), lr = c.loop_range || [2, 6]; m.B0 = AT.tAt('at_aegis_guard', lr[0]); m.a0 = msTo(c, lr[0]); m.a1 = msTo(c, lr[1] + 1); m.L = m.B0 + S(1.8); },
      step(e, m) { e.guard = m.t >= m.B0 && m.t < m.L; if (e.guard && (m.t - m.B0) % 18 === 0 && B.T5 && B.T5() && B.T5().ep('MA1')) { const t = B.T5(), kb = kk(e), at = () => [e.x + e.face * kb * 0.35, e.y - kb * 0.6]; t.part('MA1', at()[0], at()[1], kb * 1.6, { life: 600, mode: 'lighter', col: '#ffd468', a: 0.55, at, fi: 0.25, fp: 1.4 }); }   /* r3.616.0：神盾護壁（金色結界跟著） */
        if (m.t < m.L) { if (m.t > m.B0 && e.at >= m.a1) e.at = m.a0 + (e.at - m.a1); return false; } e.guard = 0; if (!m.out) { m.out = 1; e.at = m.a1; m.E = m.t + Math.round((A.dur(AT.CL('at_aegis_guard')) - m.a1) / TK); } return m.t >= m.E; }, stop(e) { e.guard = 0; } },
    counter: { go(e, m) { toward(e); play(e, 'aegis_counter'); m.T = evT(AT, 'at_aegis_counter', 0); m.L = AT.dur('at_aegis_counter'); },
      step(e, m) { if (m.t === m.T) { const p = AT.sock(e, 'aegis_face') || [e.x + e.face * kk(e) * 0.8, e.y - kk(e) * 0.7]; AT.fxP('fx_aegis_block', p[0], p[1], { face: e.face }); if (B.coneFx) { B.coneFx(p[0], p[1], e.face, kk(e), ['#ffd468', '#fffbe6', '#46381a']); B.impactFx(e.x + e.face * kk(e) * 1.2, e.y, 1.0, ['#ffd468', '#fffbe6', '#46381a']); }   /* r3.616.0：盾擊衝波 */ GX.cracks(e.x + e.face * kk(e) * 1.2, e.y, 1.8, { P: ATP }); GX.flash(0.15); if (inCircle(e.x + e.face * kk(e) * 1.1, e.y, kk(e) * 1.1)) { hit(e, 1.0); GX.blow(e.x, e.y, 3.0, 1.0, [e.face, 0]); } } return m.t >= m.L; } },
    gaze: { go(e, m) { toward(e); play(e, 'aegis_gaze'); m.F = [6, 7, 8, 9].map(i => AT.tAt('at_aegis_gaze', i)); m.L = AT.dur('at_aegis_gaze'); G.UI.toast('神盾的凝視——背對她！'); },
      step(e, m) { if (m.F.includes(m.t)) { const p = AT.sock(e, 'aegis_face', 'at_aegis_gaze', m.F.indexOf(m.t) + 6) || [e.x, e.y - kk(e)]; AT.fxP('fx_aegis_gaze', p[0], p[1], { face: e.face, k: 1.2 }); if (B.coneFx) B.coneFx(p[0], p[1], e.face, kk(e) * 1.6, ['#9ad870', '#f0ffd8', '#1a2a10'], 0.8);   /* r3.616.0：石化凝視光錐（綠） */
          const facing = Math.sign(e.x - G.H.x) === Math.sign(G.H.face || 1); if (!m.done && facing && Math.hypot(G.H.x - e.x, G.H.y - e.y) < kk(e) * 8) { m.done = 1; G.H._stn = Math.max(G.H._stn || 0, 80); hit(e, 0.8); G.UI.toast('被神盾石化了！'); } } return m.t >= m.L; } },
    owl: { go(e, m) { play(e, 'owl_scout'); m.T = evT(AT, 'at_owl_scout', 0); m.L = AT.dur('at_owl_scout'); },
      step(e, m) { if (m.t === m.T) { const p = AT.sock(e, 'shield_rim') || [e.x, e.y - kk(e)]; if (B.T5 && B.T5() && B.T5().ep('WI3')) B.T5().part('WI3', p[0], p[1], kk(e) * 1.4, { life: 520, mode: 'lighter', col: '#f4e8c8', a: 0.9, grow: 0.4 });   /* r3.616.0：貓頭鷹起飛羽毛 */ Object.assign(OWL, { on: 1, st: 'go', x: p[0], y: p[1], gy: e.y, face: e.face, an: 'ow_fly', t0: G.t, t: 0 }); } return m.t >= m.L; } },
    rain: { go(e, m) { play(e, 'spear_rain'); m.T = evT(AT, 'at_spear_rain', 0); m.L = AT.dur('at_spear_rain'); m.M = e.enc.v.marks.splice(0); for (const k of m.M) circle(k.x, k.y, kk(e) * 1.1, m.T + 26, '255,230,140'); },
      step(e, m) { if (m.t === m.T) for (const k of m.M) for (let i = 0; i < 3; i++) { const dx = i ? (i === 1 ? -1 : 1) * kk(e) * 0.45 : 0, dy = i ? 10 : 0, lf = 26 + i * 7; e.enc.v.prj.push({ x: k.x + dx, y: k.y + dy, t: 0, life: lf, main: !i }); if (B.lanceDrop) B.lanceDrop(k.x + dx, k.y + dy, ATP, lf); } return m.t >= m.L; } },   /* r3.616.0：光槍從天而降 */
    intro: { go(e, m) { play(e, 'entrance'); m.L = AT.dur('at_entrance'); m.P = evT(AT, 'at_entrance', 1); m.O = evT(AT, 'at_entrance', 2); },
      step(e, m) { if (m.t === m.P) Object.assign(OWL, { on: 1, st: 'perch', an: 'ow_land', t0: G.t, t: 0 }); if (OWL.on && OWL.st === 'perch') { const p = AT.sock(e, 'shield_rim') || [e.x, e.y - kk(e)]; OWL.x = p[0]; OWL.y = p[1]; OWL.gy = e.y; OWL.face = e.face; }
        if (m.t === m.O) { OWL.st = 'off'; OWL.an = 'ow_fly'; OWL.t0 = G.t; OWL.t = 0; } return m.t >= m.L; } },
    die: yieldMove(AT, 'yield') };
  B.reg('ol_athena', base(AT, '雅典娜', '智慧與戰爭的女神', 'b_ol_athena', { kit: { melee: { an: 'spear_combo', off: 1.1, r: 1.5, n: 2, part: 'TH1', w: 2.2, P: ['#e8c050', '#fff4c8', '#3a2a08'], m: 0.85 }, close: { an: 'walk', at: 0.2, max: 4.2, v: 30 }, burst: { name: '雅典娜　戰神槍舞！', seq: ['combo', 'lunge', 'combo'] } }, hpK: 26, atkK: 2.1, actors: [{ id: 'at', name: '雅典娜', size: 1.15, moves: [] }], mv: atMV,
    director(enc) { const v = enc.v, e = enc.units[0]; v.t++; if (enc.cd > 0) enc.cd--; AT.fxStep(); owlStep(enc);
      for (const p of v.prj) { p.t++; if (p.t === p.life) { AT.fxP('fx_light_spear', p.x, p.y, { k: p.main ? 1.3 : 0.9 }); const t = T5a(), k = kk(e); GX.cracks(p.x, p.y, p.main ? 2.2 : 1.3, { P: ATP }); if (t) { t.part('EX2', p.x, p.y - k * 0.5, k * (p.main ? 1.9 : 1.2), { life: 320, mode: 'lighter', col: '#ffe8a0', a: 0.85, grow: 0.5, fi: 0.02, spin: 0.01 }); t.scorch(p.x, p.y, k, p.main ? 1.1 : 0.7, ATP, 1500); } if (p.main) GX.flash(0.18); SC.shake = Math.max(SC.shake || 0, p.main ? 9 : 5);
        if (!v.rh && inCircle(p.x, p.y, kk(e) * 1.1)) { v.rh = 1; hit(e, 1.1); GX.blow(p.x, p.y, 1.6, 1.3); } p.dead = 1; } } if (!v.prj.length) v.rh = 0; v.prj = v.prj.filter(p => !p.dead);
      if (endChk(enc, e, 'die')) { OWL.on = 0; v.marks.length = 0; return; }
      if (!v.intro) { v.intro = 1; begin(e, 'intro'); enc.cd = S(0.4); return; }
      if (e.mv || enc.cd > 0 || e.st === 'hurt') return; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), k = kk(e); let L = d < k * 2.4 ? ['combo', 'combo', 'guard', 'lunge'] : ['lunge', 'lunge', 'combo'];
      if (v.marks.length >= 3 && !OWL.on) L = ['rain']; else if (!(v.owlCd > v.t) && !OWL.on) { L = ['owl']; v.owlCd = v.t + S(16); } else if (!(v.gzCd > v.t) && v.t > S(8)) { L = ['gaze']; v.gzCd = v.t + S(13); }
      begin(e, pick(L)); enc.cd = S(rndA(0.6, 1.1)); },
    drawUnder() { AT.fxDraw(true); }, drawOver() { AT.fxDraw(false); owlDraw(); }, drawSelf(e) { return !!AT.drawBody(e, 0.45); },
    /* 神盾格擋：正面打到 → 不受傷、盾擊反擊；背後照常 */
    onDamage(e, d) { if (!e.guard) return false; if (sgn(G.H.x - e.x) !== e.face) return false; e.hp = Math.min(e.hpMax, e.hp + d); const p = AT.sock(e, 'aegis_face') || [e.x + e.face * kk(e) * 0.6, e.y - kk(e) * 0.7]; AT.fxP('fx_aegis_block', p[0], p[1], { face: e.face });
      if (!e.enc.v.tipG) { e.enc.v.tipG = 1; G.UI.toast('神盾擋下了——繞到背後'); } e.guard = 0; end(e); begin(e, 'counter'); return false; },
    init(enc) { GX.pre(); const e = enc.units[0]; enc.name = '智慧與戰爭的女神　雅典娜'; e.face = 1; e.vh = 135; OWL.on = 0; enc.v = { t: 0, prj: [], marks: [], gzCd: S(10) }; },
    finish() { OWL.on = 0; GX.reset(); } }));

  /* ============================ 宙斯 ============================ */
  const ZS = kit('b_ol_zeus', 1.0), STORM = { on: 0 };
  /* r3.660.0：宙斯魄力：出手前手上聚雷；雷槍拖粗雷光、落地雷爆＋電紋＋焦痕；天雷改從上空劈下；雷踏地面放射電紋、擊飛加大 */
  const hand = e => ZS.sock(e, 'release') || [e.x + e.face * kk(e) * 0.6, e.y - kk(e) * 1.2];
  const chargeHand = (e, m, T) => GX.charge(() => (e.mv === m && m.t < T ? hand(e) : null), T + 2, kk(e) * 0.42);
  const boltHit = (x, y, k) => { GX.cracks(x, y, 1.8, { P: ['#ffd468', '#fffbe6', '#46381a'] }); const T = B.T5 && B.T5(); if (T) { T.part('P1_8', x, y - k * 0.3, k * 1.2, { life: 240, col: '#fff2c0', mode: 'lighter', a: 1, grow: 0.5, spin: 0.03 }); T.scorch(x, y, k, 0.9, ['#ffd468', '#fffbe6', '#46381a'], 1400); } GX.flash(0.22); SC.shake = Math.max(SC.shake || 0, 8); };
  const stormOn = on => { STORM.on = on; if (G.OL) G.OL.storm(!!on); };
  const zsMV = {
    /* r3.590.0：大招「天譴」：雷網依序落下——三道橫線 → 三道直線 → 交叉兩道（每波預兆 0.9 秒）；修羅以上最後追加一次金鷹俯衝。結束破綻 2 秒 */
    judge: { go(e, m) { play(e, 'storm_call'); B.kit.burstCue(e, '宙斯　天譴！'); m.cx = H.x; m.cy = H.y; m.w = 0; const R = HH() * 4.2, g = HH() * 1.3;
        m.W = [[-1, 0, 1].map(o => [m.cx - R, m.cy + o * g * 0.6, m.cx + R, m.cy + o * g * 0.6]), [-1, 0, 1].map(o => [m.cx + o * g * 1.3, m.cy - R * 0.6, m.cx + o * g * 1.3, m.cy + R * 0.6]),
          [[m.cx - R * 0.8, m.cy - R * 0.48, m.cx + R * 0.8, m.cy + R * 0.48], [m.cx - R * 0.8, m.cy + R * 0.48, m.cx + R * 0.8, m.cy - R * 0.48]]]; },
      step(e, m) { const W = S(0.9), G0 = S(0.4); for (let w = 0; w < 3; w++) { const t0 = S(0.4) + w * (W + G0);
          if (m.t === t0) { for (const L of m.W[w]) lane(...L, HH() * 0.45, W, '110,160,255'); if (w === 0) { play(e, 'sky_strike'); GX.darken(0.4, S(0.4) + 3 * (W + G0)); } }
          if (m.t === t0 + W) { const EL = EL5(); let h = 0; for (const L of m.W[w]) { for (let i = 0; i <= 4; i++) { const x = L[0] + (L[2] - L[0]) * i / 4, y = L[1] + (L[3] - L[1]) * i / 4; if (EL && EL.KIND && EL.on) EL.KIND.strike(null, {}, THP, x, y, HH() * SC.depth(y) * 0.7, 30, y, 0.6); } GX.line(L[0], L[1], L[2], L[3], { n: 'P1_4', th: HH() * 0.9, life: 300, P: ['#8fb8ff', '#f0f6ff', '#141c3a'] }); if (inLane(...L, HH() * 0.45)) h = 1; } GX.flash(0.3, '220,230,255'); SC.shake = 10; if (h) { hit(e, 1.0); GX.blow(H.x, H.y, 0, 1.0); } } }
        const end = S(0.4) + 3 * (W + G0); if (m.t === end) { if (e.enc.diff >= 3) e.enc.v.wantEagle = 1; else { B.kit.breach(e, 2.0); e.open = S(2.0); } } return m.t > end; } },
    bolt: { go(e, m) { toward(e); play(e, 'bolt_throw'); m.T = evT(ZS, 'zs_bolt_throw', 0); m.L = ZS.dur('zs_bolt_throw'); m.a = Math.atan2((H.y - e.y) / 0.6, H.x - e.x); lane(e.x, e.y, e.x + Math.cos(m.a) * kk(e) * 8, e.y + Math.sin(m.a) * kk(e) * 8 * 0.6, kk(e) * 0.4, m.T, '255,230,120'); chargeHand(e, m, m.T); },
      step(e, m) { if (m.t === m.T) zsBolt(e, m.a, 0); return m.t >= m.L; } },
    triple: { go(e, m) { toward(e); play(e, 'bolt_triple'); m.H = [0, 1, 2].map(j => evT(ZS, 'zs_bolt_triple', j)); m.L = ZS.dur('zs_bolt_triple'); m.a = Math.atan2((H.y - e.y) / 0.6, H.x - e.x); chargeHand(e, m, m.H[0]); },
      step(e, m) { const j = m.H.indexOf(m.t); if (j >= 0) zsBolt(e, m.a + [-0.22, 0, 0.22][j] * (e.face < 0 ? -1 : 1), 0); return m.t >= m.L; } },
    sky: { go(e, m) { play(e, 'sky_strike'); m.T = evT(ZS, 'zs_sky_strike', 1); m.L = ZS.dur('zs_sky_strike'); m.M = [[H.x, H.y]]; for (let i = 0; i < 2; i++) { const p = SC.snap(H.x + rndA(-1, 1) * kk(e) * 2.5, H.y + rndA(-1, 1) * 50, 'walk', 120); if (p) m.M.push(p); }
        for (const [x, y] of m.M) { circle(x, y, kk(e) * 1.1, m.T, '255,230,120'); ZS.fxP('fx_mark_cloud', x, y - kk(e) * 2.6, { k: 1.0 }); } },
      step(e, m) { if (m.t === m.T - 10) GX.darken(0.3, 22); if (m.t === m.T) { m.M.forEach(([x, y], i) => { GX.godBolt(x, y, 1.15, { fl: i ? 0 : 0.25, sh: 12, noEl: i > 0 }); if (inCircle(x, y, kk(e) * 1.1)) { hit(e, 1.3); GX.blow(x, y, 1.8, 1.2); }  }); } return m.t >= m.L; } },
    stomp: { go(e, m) { play(e, 'thunder_stomp'); m.T = evT(ZS, 'zs_thunder_stomp', 0); GX.charge(() => (e.mv === m && m.t < m.T ? [e.x, e.y - kk(e) * 0.2] : null), m.T + 2, kk(e) * 0.8, ['#8fb8ff', '#f0f6ff', '#141c3a']); m.L = ZS.dur('zs_thunder_stomp'); circle(e.x, e.y, kk(e) * 2.6, m.T, '255,230,120'); },
      step(e, m) { if (m.t === m.T) { if (B.stompFx && B.stompFx(e.x, e.y, 2.6, ['#ffd468', '#fffbe6', '#46381a'])) { B.inkFx('P1_3', e.x, e.y - kk(e) * 0.3, kk(e) * 2.4, ['#ffd468', '#fffbe6', '#46381a'], { life: 420, sy: 0.7 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; B.T5().pt('thunder_spark', e.x + Math.cos(a) * kk(e) * 1.8, e.y + Math.sin(a) * kk(e) * 0.6, kk(e), 4, { sp: 6 }); } } else ZS.fxP('fx_thunder_ring', e.x, e.y, { under: 1, k: 1.3 }); SC.shake = 8;   /* r3.618.0：雷霆踏地＝地裂＋落地電爆＋電火花 */ GX.cracks(e.x, e.y, 4.6, { P: ['#ffd468', '#fffbe6', '#46381a'], life: 2000 }); const T = B.T5 && B.T5(); if (T) T.later(6, () => GX.cracks(e.x + e.face * kk(e) * 1.2, e.y + 6, 3.0, { P: ['#8fb8ff', '#f0f6ff', '#141c3a'] })); GX.flash(0.3); SC.shake = 16;
        if (inCircle(e.x, e.y, kk(e) * 2.6)) { hit(e, 1.2); GX.blow(e.x, e.y, 3.2, 1.5); GX.charge(() => [H.x, H.y - HH() * 0.5], S(0.6), HH() * 0.45, ['#8fb8ff', '#f0f6ff', '#141c3a']); } } return m.t >= m.L; } },
    storm: { go(e, m) { play(e, 'storm_call'); m.T = evT(ZS, 'zs_storm_call', 0); m.L = ZS.dur('zs_storm_call'); m.P = [[e.x - 2.4 * kk(e), e.y + 24], [H.x, H.y], [e.x + 2.4 * kk(e), e.y + 24]]; for (const [x, y] of m.P) circle(x, y, kk(e) * 1.3, m.T, '255,230,120'); },   /* r3.661.1：三道巨雷（中間那道追主角），打中擊退＋震飛 */ step(e, m) { if (m.t < m.T && m.t % 6 === 0 && B.inkFx) B.inkFx('P1_9', e.x, e.y - kk(e) * 1.2, kk(e) * (1 + m.t / m.T * 1.5), ['#ffd468', '#fffbe6', '#46381a'], { life: 300 });   /* r3.618.0：聚雷 */
      if (m.t === 1) GX.darken(0.5, m.T + 12); if (m.t === m.T) { m.P.forEach(([x, y], i) => { GX.godBolt(x, y, 1.5, { fl: i === 1 ? 0.35 : 0, sh: 16, noEl: i !== 1 }); if (inCircle(x, y, kk(e) * 1.3)) { hit(e, 1.2); GX.blow(x, y, 2.2, 1.5); } }); if (B.roarFx) B.roarFx(e, ['#ffd468', '#fffbe6', '#46381a'], e.face); }   /* 召雷：三道天雷＋雷鳴 */
      if (m.t === m.T) { stormOn(1); SC.shake = 10; G.UI.banner('雷雲籠罩了競技場', '落雷變多了'); } return m.t >= m.L; } },
    /* 金鷹：變身 → 盤旋 → 俯衝 ×3 → 還原 */
    eagle: { go(e, m) { play(e, 'eagle_form'); m.ph = 'form'; m.L = ZS.dur('zs_eagle_form'); m.n = 0; },
      step(e, m) { const k = kk(e), v = e.enc.v;
        if (m.ph === 'form') { if (m.t >= m.L) { const p = ZS.sock(e, 'form_center', 'zs_eagle_form', ZS.CL('zs_eagle_form').f.length - 1) || [e.x, e.y - k * 1.6]; v.lift = e.y - p[1]; e.ea = 'ze_fly'; e.eat0 = G.t; m.ph = 'fly'; m.t1 = m.t; } return false; }
        if (m.ph === 'fly') { v.lift += (k * 2.0 - v.lift) * 0.06; walkTo(e, H.x - sgn(H.x - e.x) * k * 3.5, H.y, 4.5); if (m.t - m.t1 > S(1.1)) { toward(e); e.ea = 'ze_dive'; e.eat0 = G.t; m.ph = 'dive'; m.t1 = m.t; m.D0 = evT(ZS, 'ze_dive', 0); m.T = evT(ZS, 'ze_dive', 1); m.D = ZS.dur('ze_dive');
            m.x0 = e.x; m.y0 = e.y; m.l0 = v.lift; const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1; m.tx = e.x + dx / d * (d + k); m.ty = e.y + dy / d * (d + k) * 0.7; lane(e.x, e.y, m.tx, m.ty, k * 0.8, m.T, '255,220,120'); } return false; }
        if (m.ph === 'dive') { const q = m.t - m.t1; if (q > m.D0 && q <= m.T) { const r = (q - m.D0) / (m.T - m.D0), nx = m.x0 + (m.tx - m.x0) * r, ny = m.y0 + (m.ty - m.y0) * r; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } v.lift = m.l0 + (k * 0.5 - m.l0) * r; if (q % 3 === 0) ZS.fxP('fx_eagle_trail', e.x, e.y - v.lift, { face: e.face }); if (m.px != null && q % 3 === 0) GX.line(m.px, m.py, e.x, e.y - v.lift, { th: k * 0.6, life: 260, one: 1 }); if (q % 3 === 0) { m.px = e.x; m.py = e.y - v.lift; } }
          if (q === m.T) { m.px = null; boltHit(e.x, e.y, k); if (inLane(m.x0, m.y0, e.x, e.y, k * 0.9)) { hit(e, 1.35); GX.blow(e.x, e.y, 2.5, 0.8, [m.tx - m.x0, m.ty - m.y0]); } } if (q >= m.D) { if (++m.n >= 3) { e.ea = 'ze_return'; e.eat0 = G.t; m.ph = 'ret'; m.t1 = m.t; m.D = ZS.dur('ze_return'); const c = ZS.CL('ze_return'), o = c.sk && c.sk[c.f.length - 1] && c.sk[c.f.length - 1].feet; m.l0 = v.lift; m.lf = o ? o[1] * ZS.sS(e.y) : k * 0.8; }
            else { e.ea = 'ze_rise'; e.eat0 = G.t; m.ph = 'fly'; m.t1 = m.t - S(0.5); } } return false; }
        if (m.ph === 'ret') { const q = m.t - m.t1; v.lift = m.l0 + (m.lf - m.l0) * Math.min(1, q / (m.D * 0.6)); if (q >= m.D) { e.ea = null; v.lift = 0; return true; } return false; } return false; },
      stop(e) { e.ea = null; e.enc.v.lift = 0; } },
    intro: { go(e, m) { play(e, 'entrance'); m.T = evT(ZS, 'zs_entrance', 0); m.L = ZS.dur('zs_entrance'); }, step(e, m) { if (m.t === m.T) { GX.godBolt(e.x, e.y, 1.8, { fl: 0.6, sh: 18 }); GX.darken(0.35, S(0.8)); if (inCircle(e.x, e.y, kk(e) * 2.5)) GX.blow(e.x, e.y, 3.0, 1.0); } return m.t >= m.L; } },
    die: { go(e, m) { e.ea = null; e.enc.v.lift = 0; stormOn(0); yieldMove(ZS, 'laugh').go(e, m); }, step(e, m) { return yieldMove(ZS, 'laugh').step(e, m); } } };
  function zsBolt(e, a, z) { const p = ZS.sock(e, 'release') || [e.x + e.face * kk(e) * 0.6, e.y - kk(e) * 1.2]; const q = { e, x: p[0], y: e.y, z: e.y - p[1], vx: Math.cos(a) * 9, vy: Math.sin(a) * 9 * 0.6, t: 0, life: 80, m: 1.0, hitFx: 'fx_bolt_hit' }; e.enc.v.prj.push(q);
    if (B.T5 && B.T5() && B.T5().ep('SL6')) { const T = B.T5(), at = () => q.dead ? null : [q.x - q.vx * 2, q.y - q.z], r = Math.atan2(q.vy, q.vx), k = kk(e); T.part('SL6', q.x, q.y - q.z, k * 2.2, { rot: r, life: 1300, mode: 'lighter', col: '#ffd468', a: 1, at, sy: 0.6, fi: 0.02, fp: 6 }); T.part('SL6', q.x, q.y - q.z, k * 1.6, { rot: r, life: 1300, mode: 'lighter', col: '#ffffff', a: 0.8, at, sy: 0.35, fi: 0.02, fp: 6 }); T.part('P1_4', q.x, q.y - q.z, k * 2.4, { rot: r, life: 1300, mode: 'lighter', col: '#ffd468', a: 0.95, at, sy: 0.9, fi: 0.02, fp: 2 }); T.part('P1_7', q.x, q.y - q.z, k * 2.0, { rot: r, life: 1300, mode: 'lighter', col: '#fffbe6', a: 0.9, at, sy: 0.8, fi: 0.02, fp: 2, fl: 1 }); } }   /* r3.661.0：雷槍本體加 P1_4／P1_7 橫雷，跟著槍飛 */   /* r3.618.0：雷霆槍拖出金色電光 */
  B.reg('ol_zeus', base(ZS, '宙斯', '眾神之父', 'b_ol_zeus', { kit: { melee: { an: 'thunder_stomp', off: 0.6, r: 1.7, n: 1, part: 'TH1', w: 2.4, P: ['#8fb8ff', '#f0f6ff', '#141c3a'], m: 0.9, at0: 0.45, kb: 1.3 }, burst: { name: '宙斯　雷霆連擲！', seq: ['bolt', 'triple', 'bolt'] } }, hpK: 30, atkK: 2.2, actors: [{ id: 'zs', name: '宙斯', size: 1.6, moves: [] }], mv: zsMV,
    director(enc) { const v = enc.v, e = enc.units[0]; v.t++; if (enc.cd > 0) enc.cd--; ZS.fxStep(); const P0 = v.prj.slice(); prjStep(v, ZS.fxP);
      for (const p of P0) { const k = kk(e), sp = Math.hypot(p.vx, p.vy) || 1, hx = p.x, hy = p.y - p.z; if (!v.prj.includes(p)) { boltHit(p.x, p.y, k); if (inCircle(p.x, p.y, HH() * 0.5)) GX.blow(p.x - p.vx, p.y - p.vy, 2.0, 0.5, [p.vx, p.vy]); continue; }
      }   /* 雷槍消失處雷爆（雷光本體見 zsBolt） */
      if (e.st !== 'dead' && e.hp < e.hpMax * 0.5 && v.t % 10 === 0 && !e.ea) { const k = kk(e), a = Math.random() * 6.283; const x0 = e.x + Math.cos(a) * k * 0.45, y0 = e.y - k * (0.4 + Math.random() * 1.3); GX.line(x0, y0, x0 + Math.cos(a + 1.6) * k * 0.6, y0 + Math.sin(a + 1.6) * k * 0.6, { n: 'P1_7', th: k * 0.3, life: 180, one: 1 }); }   /* 半血以下身上常駐電弧 */
      if (STORM.on && v.t >= (v.thn || 0)) { v.thn = v.t + S(3 + Math.random() * 2); const V = SC.view(), x = SC.cam.x + (Math.random() - 0.5) * V.vw * 0.8, y0 = SC.cam.y - V.vh / 2; GX.line(x, y0, x + (Math.random() - 0.5) * 60, y0 + V.vh * (0.25 + Math.random() * 0.15), { n: Math.random() < 0.5 ? 'P1_2' : 'P1_1', life: 280, a: 0.75, P: ['#a8b8f0', '#f0f6ff', '#141c3a'] }); GX.flash(0.18, '210,220,255'); }   /* 暴雨：遠處雷閃 */
      if (endChk(enc, e, 'die')) return;
      if (!v.intro) { v.intro = 1; begin(e, 'intro'); enc.cd = S(0.4); return; }
      if (e.mv || enc.cd > 0 || e.st === 'hurt') return; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), k = kk(e); let L = d < k * 2.4 ? ['stomp', 'bolt', 'sky'] : ['bolt', 'triple', 'sky', 'bolt'];
      if (v.wantEagle) { v.wantEagle = 0; begin(e, 'eagle'); enc.cd = S(0.5); return; }
      if (v.t > S(14) && !(v.jgCd > v.t)) { v.jgCd = v.t + S(enc.diff >= 3 ? 26 : 32); begin(e, 'judge'); enc.cd = S(1.0); return; }   /* r3.590.0 天譴 */
      if (!STORM.on && e.hp < e.hpMax * 0.7) L = ['storm']; else if (!v.eg && e.hp < e.hpMax * 0.45) { v.eg = 1; v.egCd = v.t + S(22); L = ['eagle']; } else if (v.eg && v.egCd < v.t) { v.egCd = v.t + S(22); L = ['eagle']; }
      if (STORM.on && L[0] === 'bolt' && Math.random() < 0.4) L = ['sky']; begin(e, pick(L)); enc.cd = S(STORM.on ? rndA(0.5, 0.9) : rndA(0.8, 1.2)); },
    drawUnder() { ZS.fxDraw(true); },
    drawOver(enc) { const u = ZS.U(), c = ZS.CL('fx_bolt'); if (c) for (const p of enc.v.prj) { ctx.save(); ctx.translate(p.x, p.y - p.z); ctx.rotate(Math.atan2(p.vy, p.vx)); A.draw(u, A.frameAt(c, p.t * TK), 0, 0, ZS.sS(p.y), false, 1); ctx.restore(); } ZS.fxDraw(false);
      if (STORM.on) { const im = img('storm_' + (Math.floor(G.t * TK / 175) % 8)); if (im) { const { vw } = SC.view(), { vh } = SC.view(); ctx.drawImage(im, SC.cam.x - vw / 2, SC.cam.y - vh / 2, vw, vw * 192 / 1024); } } },
    drawSelf(e) { const v = e.enc.v; if (e.ea) { const c = ZS.CL(e.ea); if (!c) return true; const y = e.y - (v.lift || 0); ctx.save(); /* r3.596.0：拿掉頭目腳下的硬邊影子 */ ctx.restore();
        A.draw(ZS.U(), A.frameAt(c, (G.t - e.eat0) * TK), e.x, y, ZS.sS(e.y), e.face < 0, e.alpha); return true; } return !!ZS.drawBody(e, 0.5); },
    init(enc) { GX.pre(); const e = enc.units[0]; enc.name = '眾神之父　宙斯'; e.face = 1; e.vh = 180; stormOn(0); enc.v = { t: 0, prj: [], lift: 0 }; },
    finish(enc) { stormOn(0); GX.reset(); for (const u of enc.units) u.ea = null; } }));
  /* 離開 O05：暴雨、石台、貓頭鷹一律清掉 */
  const en0 = SC.enter.bind(SC); SC.enter = function () { STORM.on = 0; PL.on = 0; OWL.on = 0; return en0.apply(this, arguments); };

  /* ============================ 競技場挑戰 ============================ */
  const say = (who, text) => { const m = /^#(\w+)\|(.+)$/.exec(who); return m ? { who: m[2], pid: m[1], text } : { who, text }; }, nar = t => ({ who: '', text: t });
  const PN = { shiro: '白丸', kuzuha: '葛葉', ibaraki: '茨木', hayate: '颯', shion: '汐音', yorimitsu: '源賴光', enno: '役小角', takemikazuchi: '建御雷' };
  const KM = { shiro: '打贏神了。……回去小雪會不會不相信。', kuzuha: '宙斯大人笑起來……好像普通的爺爺。', ibaraki: '雷是滿痛的。……我收回剛剛說他是普通老頭子的話。', hayate: '雷雲散了。雲海的那邊，可以看到好多座島。',
    shion: '雅典娜大人說「為了別人而揮的劍」……我好像有一點懂了。', yorimitsu: '神亦以武相交。此戰，無愧。', enno: '前鬼說下次要挑戰宙斯。後鬼已經在幫他寫遺書了。', takemikazuchi: '（與宙斯對視，兩人同時點頭）……雷神之間，不需要多說。' };
  const moment = () => { const L = ((G.PARTY && G.PARTY.list) || []).map(P => P.id).filter(i => KM[i]); return (L.length ? L : ['shiro']).map(i => say(PN[i], KM[i])); };
  const AR = [
    { id: 'ol_nemean_lion', nm: '涅墨亞獅子', at: 'gate', pre: () => [nar('（看台上的座位都是空的。雲在頭頂翻滾。）'), nar('（挑戰者之門打開，一頭金色的巨獅慢慢走了出來。）')], post: () => [nar('（金獅伏下頭，把下巴擱在前爪上。像是終於可以睡了。）')] },
    { id: 'ol_sphinx', nm: '斯芬克斯', at: 'gate', pre: () => [nar('（大門前，一座獅爪石台。上面伏著一個人面獅身的影子。）')], post: () => [nar('（她化成金色的沙，被風吹散。）')] },
    { id: 'ol_polyphemus', nm: '波呂斐摩斯', at: 'gate', pre: () => [nar('（地面震動。一個拄著松木牧杖的獨眼巨人，彎腰鑽過大門。）')], post: () => [nar('（巨人仰躺在地上，松木牧杖滾到一邊。）')] },
    { id: 'ol_athena', nm: '雅典娜', at: 'gate', pre: () => [say('#ol_athena|雅典娜', '（走進競技場）接下來是我。'), say('#ol_athena_battle|雅典娜', '（放下頭盔的護頰）別手下留情。……我也不會。')],
      post: () => [say('#ol_athena|雅典娜', '（推起頭盔，槍尖點地，微笑）……很好。你的劍，是為了別人而揮的。')] },
    { id: 'ol_zeus', nm: '宙斯', at: 'center', pre: () => [nar('（雷擊落在競技場中央。）')], mid: () => [say('#ol_zeus|宙斯', '（從閃光裡站起來。雷雲籠罩整個競技場）最後一個。'), say('#ol_zeus|宙斯', '讓我看看，凡人能走到多遠。')],
      post: () => [say('#ol_zeus_laugh|宙斯', '……哈。'), say('#ol_zeus_laugh|宙斯', '（仰頭大笑，拍大腿）哈哈哈哈！好！好久沒有這麼痛快了！'), say('#ol_zeus_laugh|宙斯', '（指著你）凡人的劍士。你贏了。……這座競技場，隨時歡迎你回來。')].concat(moment(), [say('#ol_athena|雅典娜', '謝謝你，東方的劍士。奧林匹斯的大門，永遠為你開著。')]) } ];
  const busy = () => (B.enc && !B.enc.done) || G.DLG.active() || SC.trans;
  function fight(i) { const c = AR[i]; if (busy()) return; const nd = SC.def.nodes, gt = [844, 400], ac = nd.arena_center || [830, 564];
    Promise.resolve(B.load(c.id)).then(() => { if (SC.id !== 'O05') return; G.DLG.start(c.pre(), () => { const p = c.at === 'center' ? ac : gt; const lv = Math.max(124, ((G.RPG && G.RPG.d().lv) || 1) + 3);
        const enc = B.start(c.id, { x: p[0], y: p[1], lv, onWin: () => { const f = F(); if ((f.ol_ar || 0) <= i) f.ol_ar = i + 1; let fin = false; if (i === 4 && !f.ol_end) { f.ol_end = true; fin = true; } G.SAVE.markDirty();
            G.STORY.later(50, () => G.DLG.start(c.post(), () => { if (fin) G.UI.banner('外傳　奧林匹斯的召喚　完', '競技場的頭目都可以自由重打'); else if (i < 4 && !f.ol_end) G.STORY.later(30, next); })); } });   /* r3.511.0：贏了直接在場上問要不要打下一場 */
        if (enc && c.mid) G.STORY.later(S(2.2), () => { if (B.enc === enc && !enc.done) G.DLG.start(c.mid()); }); }); }); }
  function next() { const f = F(), n = f.ol_ar || 0; if (busy() || SC.id !== 'O05' || f.ol_end || n > 4) return;
    G.DLG.start([nar('（看台上響起雷聲。挑戰者之門又打開了。）'), { choice: [{ label: '繼續：第 ' + (n + 1) + ' 戰　' + AR[n].nm, then: [{ do: () => G.STORY.later(10, () => fight(n)) }] }, { label: '先休息（之後找雅典娜再戰）', then: [] }] }]); }
  function menu() { const f = F(), n = f.ol_ar || 0; if (busy()) return; const go = i => ({ do: () => G.STORY.later(10, () => fight(i)) });
    if (f.ol_end) { if (G.INKP && G.INKP.olympus) G.INKP.olympus(); return; }   /* r3.827.0：挑對手改成挑戰頁（451） */
    const i = Math.min(n, 4); G.DLG.start([nar('（挑戰者之門。第 ' + (i + 1) + ' 戰：' + AR[i].nm + '。）'), { choice: [{ label: '挑戰', then: [go(i)] }, { label: '再準備一下', then: [] }] }]); }
  /* 大門前的互動點 */
  /* r3.443.0：不再放「挑戰者之門」字牌 → 改跟神殿的雅典娜說話選挑戰（254 呼叫 G.OLAR.go：傳到競技場後開戰選單） */
  G.OLAR = { menu, go(i) { const run = () => (i === undefined ? menu() : fight(i)); if (SC.id === 'O05') return run(); SC.trans = { t: 0, to: 'O05', at: [700, 640] }; const w = n => setTimeout(() => { if (SC.id === 'O05' && !SC.trans && !busy()) run(); else if (n < 60) w(n + 1); }, 300); w(0); } };   /* STORY.later 換圖會清掉 → 用 setTimeout */

  /* ============================ 神殿 O04：神明待機 ============================ */
  /* r3.398.0：說話時自動換說話動作；T4.rise＝起身（t_rise → 站立 t_stand_talk，站位 1030,394） */
  const NRM = new Map(), nrm = (c, on) => { if (!on) return c.f.map(() => 1); let r = NRM.get(c); if (r) return r; const a = c.f.map(f => Math.sqrt(f[2] * f[3])), m = a.slice().sort((p, q) => p - q)[a.length >> 1]; r = a.map(v => m / v); NRM.set(c, r); return r; };
  const T4 = { rise: 0, stand: 0 }, spk = () => { const D = G.DLG; if (!D.active() || !D.list) return ''; const L = D.list[D.i]; return (L && L.who) || ''; };
  (function hkO() { const Oc = G.OCC; if (!Oc || !Oc.add) return setTimeout(hkO, 80); const oa = Oc.add.bind(Oc); Oc.add = function (L) { oa(L); if (SC.id !== 'O04') return;
      if (!ZS.U() && !T4.lz) { T4.lz = 1; Promise.resolve(A.load('b_ol_zeus')).catch(() => {}); } if (!AT.U() && !T4.la) { T4.la = 1; Promise.resolve(A.load('b_ol_athena')).catch(() => {}); }
      const w = spk(), sz = 0.18 / (ZS.K() || 1), sa = 0.18 / (AT.K() || 1);
      if (ZS.U()) { let n, ms; const rL = ZS.CL('zs_t_rise'), rd = rL ? A.dur(rL) : 1400, rt = T4.rise ? (G.t - T4.rise) * TK : -1;
        if (T4.rise && rt < rd) { n = 'zs_t_rise'; ms = rt; } else if (T4.rise || T4.stand) { n = 'zs_t_stand_talk'; ms = w === '宙斯' ? G.t * TK : 0; } else { n = w === '宙斯' ? 'zs_t_throne_talk' : 'zs_t_throne'; ms = G.t * TK; }
        /* r3.660.0：王座待機原圖每格大小差到 10%（看起來一縮一放）→ 依面積正規化成中位數、以座位為準縮放；待機放慢成每格 420ms 並和下一格交叉淡入 */
        const c = ZS.CL(n); if (c) L.push({ y: 394, oc: { fn: () => { const idle = n === 'zs_t_throne', nk = nrm(c, idle), one = (i, a) => { const fr = c.f[i], o = c.sk && c.sk[i] && c.sk[i].seat, g = nk[i], q = sz * (fr[8] || 1) * g;
            let x = 1030, y = 394; if (o) { x = 1028 - o[0] * q; y = 325 - o[1] * q; if (n === 'zs_t_rise') { const r = Math.min(1, ms / rd); x += (1030 - x) * r; y += (394 - y) * r; } } A.draw(ZS.U(), fr, x, y, sz * g, false, a); };
          if (idle) { const per = 420, u = (G.t * TK) / per, i = Math.floor(u) % c.f.length, j = (i + 1) % c.f.length, f = u - Math.floor(u), e2 = f * f * (3 - 2 * f); one(i, 1); if (e2 > 0.02) one(j, e2); }
          else one(idxAt(c, ms, c.loop), 1); } } }); }
      const ca = AT.CL(w === '雅典娜' ? 'at_t_talk' : 'at_t_stand'); if (ca) L.push({ y: 394, oc: { fn: () => { const i = idxAt(ca, G.t * TK, true); A.draw(AT.U(), ca.f[i], 1134, 394, sa, true, 1); } } }); }; })();
  const en1 = SC.enter.bind(SC); SC.enter = function () { T4.rise = 0; T4.stand = 0; return en1.apply(this, arguments); };

  /* 半身像 */
  (function bn() { const D = G.DLG; if (!D || !D.BN) return setTimeout(bn, 60); Object.assign(D.BN, { '米諾陶洛斯': 'ol_minotaur', '美杜莎': 'ol_medusa', '奇美拉': 'ol_chimera', '涅墨亞獅子': 'ol_nemean_lion', '斯芬克斯': 'ol_sphinx', '波呂斐摩斯': 'ol_polyphemus', '雅典娜': 'ol_athena', '宙斯': 'ol_zeus' }); })();
  if (G.GDB) for (const [id, nm] of [['ol_nemean_lion', '涅墨亞獅子'], ['ol_sphinx', '斯芬克斯'], ['ol_polyphemus', '波呂斐摩斯'], ['ol_athena', '雅典娜'], ['ol_zeus', '宙斯']]) G.GDB.L[id] = { map: 'O05', at: [830, 564], name: nm };
  G.OLA = { AR, fight, menu, STORM, PL, OWL, eyeAt, T4 };
})();
