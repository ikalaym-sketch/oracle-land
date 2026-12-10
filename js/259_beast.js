/* ==========================================================================
 * 檔案    : js/259_beast.js
 * 版本    : r3.634.2  (2026-12-10)　魔獸吐息：吐息定格時嘴巴位置改用畫面上同一格計算，火流不再越噴越偏離嘴巴
 * 舊版    : r3.634.1  (2026-12-10)　魔獸吐息：嘴到火流之間補一道連續噴流（柔邊、擺動），火從嘴裡直接接出去
 * 舊版    : r3.634.0  (2026-12-10)　魔獸化火焰吐息重做：三段重複貼圖改成血紅粒子火流（錐形、越遠越寬、焰心金黃→深紅→黑煙）、開口嘴邊聚火、外緣小火舌、沿路低矮地火與焦痕、尾端翻捲、命中炸火、收火冒煙；拿掉直立營火
 * 舊版    : r3.626  (2026-12-10)　魔獸化、外傳清怪NPC（阿斯蒙德／詩蔻蒂）、丘陵合戰希格倫主帥：頭目標準特效
 * 舊版    : r3.541.0  (2026-12-06)　召喚物與分身會打訓練場叫出來的怪
 * 舊版    : r3.430.0  (2026-12-05)　火焰吐息：火從嘴巴噴到傷害範圍尾端（原本只畫一小團）
 * 說明    : 條件：阿魯卡多之劍＋閃爍的金戒指＋外觀「父親的威光」。外觀圖還沒到，外觀有登錄之前先以前兩件判定（G.BEAST.set）。
 *           一、蝙蝠圍繞：附近有敵人時，3 群血蝙蝠（第 24 批 vp_bats，0.45 倍）繞著主角飛；每 1.5 秒撲向最近的敵人（攻擊 ×0.3）。沒有敵人時淡出。
 *           二、魔獸化（裝備技，180 秒）：紅霧 0.4 秒 → 德古拉真身（第 25 批 dt_ 動作，主角身高 1.8 倍）30 秒 → 紅霧變回。
 *               斬＝爪擊（兩下，擊飛＋震地）　招式 1＝火焰吐息（前方直線 1.5 秒）　招式 2＝翼風（前方大範圍推開）　招式 3＝俯衝（往前方最近的敵人落地重擊）
 *               閃身、瞬步照常；技、奧義、裝備技鍵藏起來。變身中不會被擊退；血量照主角本身。
 *           三、德古拉特殊對話：條件成立時，王座開場、戰敗台詞換成 ASSET_NEEDS_v6 第三節（247 讀 G.BEAST.set）。
 * 依賴    : 258_rewards（vp_alucard／vp_ring）、257_eqskill（ESK）、246_vp_dracula（b_vp_dracula 圖集）、248_vp_mobs（vp_bats）、03_actors（drawHero）、04_ui
 * ========================================================================== */
'use strict';
(function () {
  const MB = G.MEIBUTSU, A = G.ANIM; if (!MB || !A) return;
  const H = G.H, SC = G.SC, ctx = G.ctx, HH = () => G.HERO_H, SD = y => SC.depth(y), TK = 1000 / 60, sec = s => Math.round(s * 60);
  const on = id => !!MB.ON()[id];
  const skinOK = () => { const S2 = G.SKIN2; if (!S2 || !S2.IDS || !S2.IDS.hunter || !S2.cur) return true; return S2.cur() === 'hunter'; };   /* r3.429.0：外觀「父親的威光」＝hunter */
  const set = () => on('vp_alucard') && on('vp_ring') && skinOK();
  const UK = 'b_vp_dracula', U = () => A.get(UK), CL = n => { const u = U(); return u && u.act[n]; };
  const foes = () => G.E.filter(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && e.alpha !== 0);   /* r3.541：訓練場的怪也打 */
  const BE = G.BEAST = { set, t: 0, mv: null, mist: 0, fx: [] };
  BE.on = () => BE.t > 0;

  /* ---------- 一、蝙蝠圍繞 ---------- */
  const BAT = { L: [], a: 0, cd: 0 };
  function batStep() { const want = set() && G.mode === 'play' && !(SC.def && (SC.def.safe || SC.def.town || SC.def.hub)) && foes().some(e => Math.hypot(e.x - H.x, e.y - H.y) < HH() * 7);
    BAT.a += ((want ? 1 : 0) - BAT.a) * 0.06; if (BAT.a < 0.02) { BAT.L.length = 0; return; }
    if (!BAT.L.length) { if (G.ASSET && G.ASSET.enemies) G.ASSET.enemies(['vp_bats']); for (let i = 0; i < 3; i++) BAT.L.push({ ang: i * 2.094, st: 0, x: H.x, y: H.y, ph: i * 400 }); }
    const k = HH() * SD(H.y); if (--BAT.cd <= 0 && want) { BAT.cd = 90; const b = BAT.L.find(q => q.st === 0); let tg = null, bd = k * 5; for (const e of foes()) { const dd = Math.hypot(e.x - H.x, (e.y - H.y) * 1.4); if (dd < bd) { bd = dd; tg = e; } } if (b && tg) { b.st = 1; b.tg = tg; b.t = 0; } }
    for (const b of BAT.L) { b.ang += 0.05; const ox = H.x + Math.cos(b.ang) * k * 0.9, oy = H.y - k * 0.95 + Math.sin(b.ang) * k * 0.25;
      if (b.st === 0) { b.x += (ox - b.x) * 0.15; b.y += (oy - b.y) * 0.15; b.f = Math.cos(b.ang + 1.57) >= 0 ? 1 : -1; }
      else { const e = b.tg; b.t++; if (!e || e.st === 'dead' || b.t > 50) { b.st = 0; continue; } const tx = e.x, ty = e.y - k * 0.6; b.f = Math.sign(tx - b.x) || b.f; b.x += (tx - b.x) * 0.2; b.y += (ty - b.y) * 0.2;
        if (Math.hypot(tx - b.x, ty - b.y) < 12) { G.damageOni(e, 0.3, false, false, { rune: 1 }); b.st = 0; } } } }
  function batDraw() { if (!BAT.L.length) return; const un = G.enemyUnit && G.enemyUnit('vp_bats'); if (!un) return; const X = un.act;
    for (const b of BAT.L) { const rec = b.st ? X.attack || X.idle || X.walk : X.idle || X.walk; if (!rec) continue; const s = SD(H.y), sc = HH() * (un.ratio || 1) * s / (un.vm || un.refE || 140) * 0.45;
      A.draw(un, A.frameAt(rec, G.t * TK + b.ph), b.x, b.y + HH() * s * 0.5, sc * (rec.k || 1), b.f < 0, BAT.a); } }

  /* ---------- 二、魔獸化 ---------- */
  const SCL = () => HH() * SD(H.y) / (400 * 0.3) * 0.43;   /* 真身原圖約 3 倍主角 → 1.3 倍（r3.429.0：1.8 太大） */
  const dur = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; }, evT = (n, j) => { const c = CL(n); if (!c || !c.evs) return 10; let s = 0; for (let i = 0; i < c.evs[j] && i < c.f.length; i++) s += c.f[i][6]; return Math.max(1, Math.round(s / TK)); };
  const fxP = (n, x, y, o) => BE.fx.push(Object.assign({ n, x, y, t: 0, k: 1, face: 1 }, o || {}));
  function mouth() { const c = CL(BE.mv ? BE.mv.an : 'dt_idle'); let t = BE.mv ? BE.mv.t * TK : G.t * TK; if (c && BE.mv && BE.mv.hold) t = A.dur(c) * 0.62 + (G.t % 20) * TK * 0.5;   /* r3.634.2：吐息定格時嘴巴位置跟畫面同一格（原本照實際時間算，越後面越偏） */
    if (!c || !c.sk) return [H.x + H.face * HH() * 1.2, H.y - HH() * 1.4]; let i = 0, s = c.loop ? t % A.dur(c) : t; for (; i < c.f.length - 1; i++) { s -= c.f[i][6]; if (s < 0) break; }
    const o = c.sk[i] && c.sk[i].mouth, fs = c.f[i][8] || 1; return o ? [H.x + H.face * o[0] * fs * SCL(), H.y + o[1] * fs * SCL()] : [H.x + H.face * HH() * 1.2, H.y - HH() * 1.4]; }
  const near = (x, y, r) => foes().filter(e => Math.hypot(e.x - x, (e.y - y) * 1.4) < r);
  const inLane = (e, x0, y0, len, w, f) => { const dx = (e.x - x0) * f; return dx > -20 && dx < len && Math.abs(e.y - y0) < w; };
  const dmg = (e, m, big) => G.damageOni(e, m, big, false, { rune: 1 });
  const MV = {
    claw: { an: 'dt_claw_swipe', go(m) { m.H = [evT('dt_claw_swipe', 0), evT('dt_claw_swipe', 1)]; },
      step(m) { const k = HH() * SD(H.y); if (m.H.includes(m.t)) { const last = m.t === m.H[1], cx = H.x + H.face * k * 1.1; for (const e of near(cx, H.y, k * 1.5)) { dmg(e, last ? 2.6 : 1.8, true); e.kb = H.face * (last ? 16 : 8) / (e.ratio || 1); if (last && !e.boss && !e.bb) e.stun = Math.max(e.stun || 0, 50); }
          const BB = G.BOSS; if (BB && BB.clawFx) { BB.clawFx(cx, H.y - k * 0.75, k * (last ? 1.5 : 1.25), H.face, ['#c8203a', '#ffd0d8', '#24060c'], last ? 'CL8' : 'CL2'); if (last) BB.stompFx(cx, H.y, 1.2, ['#c8203a', '#ffd0d8', '#24060c']); }   /* r3.626.0：同頭目標準：血色爪痕＋重擊地裂 */
          if (last) { SC.shake = Math.max(SC.shake || 0, 9); if (!(BB && BB.stompFx)) fxP('fx_dive_impact', cx, H.y, { k: 0.7 }); } else if (!(BB && BB.clawFx)) fxP('fx_blood_arc', cx, H.y - k * 0.8, { face: H.face, k: 0.8 }); } } },
    breath: { an: 'dt_fire_breath', go(m) { m.T0 = evT('dt_fire_breath', 0); m.T1 = m.T0 + sec(1.5); m.L = Math.max(dur('dt_fire_breath'), m.T1 + 10); },
      step(m) { const SFb = G.SLASHFX && G.SLASHFX.breath && G.SLASHFX.v2 && G.SLASHFX.v2(); const was = m.fire; m.fire = m.t >= m.T0 && m.t < m.T1; if (was && !m.fire && SFb) G.SLASHFX.breathEnd(...mouth());   /* r3.634.0：收火冒煙 */
        if (!SFb && m.fire && m.t % 12 === 0 && G.BOSS && G.BOSS.inkFx) { const k = HH() * SD(H.y), r = k * (1.8 + Math.random() * 3.4); G.BOSS.inkFx('FI4', H.x + H.face * r, H.y - k * 0.3, k * (0.9 + r / k * 0.08), ['#ff6a1a', '#fff0b0', '#3a1008'], { life: 520, grow: 0.2 }); }   /* r3.626.0：吐息沿路竄火 */
        if (m.fire && m.t % 10 === 0) { const k = HH() * SD(H.y); for (const e of foes()) if (inLane(e, H.x, H.y, k * 5.5, 46, H.face)) { dmg(e, 0.6, false); if (G.RUNE && G.RUNE.burn) G.RUNE.burn(e); if (SFb) G.SLASHFX.breathHit(e.x, e.y - HH() * SD(e.y) * (e.ratio || 1) * 0.5); } }
        if (m.fire && m.an === 'dt_fire_breath') { const c = CL('dt_fire_breath'); if (c && m.t * TK > A.dur(c) * 0.75) m.hold = 1; } } },
    gust: { an: 'dt_wing_gust', go(m) { m.T = evT('dt_wing_gust', 0); },
      step(m) { if (m.t === m.T) { const k = HH() * SD(H.y); if (!(G.BOSS && G.BOSS.galeFx && G.BOSS.galeFx(H.x, H.y, H.face, 6, ['#c8203a', '#ffd0d8', '#24060c']))) fxP('fx_wing_gust', H.x + H.face * k * 1.2, H.y - k * 0.5, { face: H.face, k: 1.2 });   /* r3.626.0：翼風＝風壓（同德古拉頭目），不是火 */ SC.shake = Math.max(SC.shake || 0, 5);
          for (const e of foes()) if (inLane(e, H.x, H.y, k * 6, 90, H.face)) { dmg(e, 1.4, true); e.kb = H.face * 20 / (e.ratio || 1); } } } },
    dive: { an: 'dt_dive', go(m) { const k = HH() * SD(H.y); let tg = null, bd = k * 7; for (const e of foes()) { const dd = Math.hypot(e.x - H.x, (e.y - H.y) * 1.4); if (dd < bd && Math.sign(e.x - H.x) !== -H.face) { bd = dd; tg = e; } }
        const p = tg ? [tg.x - H.face * k * 0.4, tg.y] : [H.x + H.face * k * 3.5, H.y], q = (SC.snap && SC.snap(p[0], p[1], 'walk', 160)) || p; m.x0 = H.x; m.y0 = H.y; m.tx = q[0]; m.ty = q[1]; m.T = evT('dt_dive', 0); },
      step(m) { if (m.t <= m.T) { const r = m.t / m.T; H.x = m.x0 + (m.tx - m.x0) * r; H.y = m.y0 + (m.ty - m.y0) * r; }
        if (m.t === m.T) { const k = HH() * SD(H.y); if (G.BOSS && G.BOSS.stompFx) { G.BOSS.stompFx(H.x, H.y, 1.8, ['#c8203a', '#ffd0d8', '#24060c']); G.BOSS.clawFx(H.x + H.face * k * 0.4, H.y - k * 0.6, k * 1.4, H.face, ['#c8203a', '#ffd0d8', '#24060c'], 'CL8'); } else fxP('fx_dive_impact', H.x, H.y, { k: 1.1 });   /* r3.626.0：俯衝落地 */ SC.shake = Math.max(SC.shake || 0, 12); for (const e of near(H.x, H.y, k * 1.8)) { dmg(e, 3.0, true); e.kb = Math.sign(e.x - H.x || H.face) * 12 / (e.ratio || 1); } } } } };
  function start(k) { if (BE.mv) return; const M = MV[k]; const m = { k, an: M.an, t: 0, L: dur(M.an) }; M.go(m); BE.mv = m; } BE.start = start;
  function beastStep() { const IN = G.IN;
    if (BE.mist > 0) { BE.mist--; if (BE.mist === 0 && BE.pend === 'on') { BE.t = sec(30); BE.pend = null; } }
    if (!BE.on()) return; BE.t--; G.BUFF && G.BUFF.add('armor', 1, 6);
    const map = { atk: 'claw', c1: 'breath', c2: 'gust', c3: 'dive' }; for (const key in map) if (IN[key]) { IN[key] = false; if (!BE.mv && !(H.act && /dodge|dash/.test(H.act.kind || ''))) start(map[key]); }
    for (const key of ['skA', 'skB', 'ult', 'es']) IN[key] = false;
    if (BE.mv) { const m = BE.mv; if (H.act && /dodge|dash/.test(H.act.kind || '')) BE.mv = null; else { IN.mx = 0; IN.my = 0; m.t++; MV[m.k].step(m); if (m.t >= m.L) BE.mv = null; } }
    if (BE.t === 0) { BE.mist = 24; fxP('fx_red_mist', H.x, H.y - HH() * 0.6, { k: 0.9 }); if (G.BOSS && G.BOSS.smokeFx) G.BOSS.smokeFx(H.x, H.y, HH() * 1.4, ['#c8203a', '#ffd0d8', '#24060c']); BE.mv = null; G.UI.toast('變回原本的樣子'); } }
  /* 魔獸化按鍵（裝備技） */
  (function es() { const E = G.ESK; if (!E || !E.L || !E.DESC) return setTimeout(es, 80); if (E.L.some(s => s.id === 'beast')) return;
    E.L.push({ id: 'beast', n: '魔獸化', src: '吸血鬼三件', cd: 180, ok: () => set() && !BE.on(), run() { Promise.resolve(A.load(UK)).catch(() => {}); BE.mist = 24; BE.pend = 'on'; fxP('fx_red_mist', H.x, H.y - HH() * 0.6, { k: 0.9 }); if (G.BOSS && G.BOSS.smokeFx) G.BOSS.smokeFx(H.x, H.y, HH() * 1.4, ['#c8203a', '#ffd0d8', '#24060c']);   /* r3.626.0：變身血霧 */ G.UI.banner('魔獸化', '德古拉的真身——30 秒'); } });
    E.DESC.beast = '變身德古拉真身 30 秒：爪擊、火焰吐息、翼風、俯衝；不會被擊退'; })();
  /* 主角繪製：變身中畫真身 */
  (function hd() { if (!G.drawHero) return setTimeout(hd, 60); const d0 = G.drawHero; G.drawHero = function () { if (!BE.on() || !U()) return d0.apply(this, arguments);
      const m = BE.mv, n = m ? m.an : H.st === 'walk' ? 'dt_walk' : 'dt_idle', c = CL(n) || CL('dt_idle'); if (!c) return d0.apply(this, arguments);
      let t = m ? m.t * TK : G.t * TK; if (m && m.hold) { const c0 = c; t = A.dur(c0) * 0.62 + (G.t % 20) * TK * 0.5; }
      const fr = A.frameAt(c, t), s = SCL(); ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(H.x, H.y, HH() * SD(H.y) * 0.65, HH() * SD(H.y) * 0.16, 0, 0, 6.283); ctx.fill(); ctx.restore();
      A.draw(U(), fr, H.x, H.y, s, H.face < 0, 1);
      if (m && m.k === 'breath' && G.SLASHFX && G.SLASHFX.breath && G.SLASHFX.v2 && G.SLASHFX.v2()) { const p = mouth(), k = HH() * SD(H.y), pre = m.t >= m.T0 - 12 && m.t < m.T0, on = m.fire;   /* r3.634.0：血紅火流（粒子錐形）取代三段貼圖；開口前嘴邊先聚火 */
        if (on || pre) { const g = on ? 1 : (m.t - (m.T0 - 12)) / 12, r = k * (0.28 + 0.12 * g) * (0.9 + 0.1 * Math.sin(G.t * 0.7)), gr = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); gr.addColorStop(0, 'rgba(255,240,200,' + 0.9 * g + ')'); gr.addColorStop(0.4, 'rgba(255,120,50,' + 0.6 * g + ')'); gr.addColorStop(1, 'rgba(150,10,30,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 6.283); ctx.fill(); ctx.restore(); }
        if (on) { const ex = H.x + H.face * k * 5.5, ey = H.y - k * 0.05, an = Math.atan2(ey - p[1], ex - p[0]), Lj = Math.hypot(ex - p[0], ey - p[1]) * 0.34; ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(an); ctx.globalCompositeOperation = 'lighter';   /* r3.634.1：嘴到火流之間補一道連續噴流，火從嘴裡接出去 */
          for (let i = 0; i < 4; i++) { const ph = G.t * 0.9 + i * 1.7, L = Lj * (0.75 + 0.25 * Math.sin(ph)), W = k * (0.05 + 0.035 * i) * (1 + 0.25 * Math.sin(ph * 1.3)), oy = Math.sin(ph * 0.8 + i) * k * 0.05, gj = ctx.createLinearGradient(0, 0, L, 0);
            gj.addColorStop(0, 'rgba(255,245,210,' + (0.6 - i * 0.1) + ')'); gj.addColorStop(0.35, 'rgba(255,160,60,' + (0.38 - i * 0.06) + ')'); gj.addColorStop(0.75, 'rgba(210,40,40,' + (0.16 - i * 0.03) + ')'); gj.addColorStop(1, 'rgba(120,10,20,0)'); ctx.fillStyle = gj;
            ctx.beginPath(); ctx.moveTo(0, -W * 0.2); ctx.quadraticCurveTo(L * 0.6, -W * 1.3 + oy, L, oy); ctx.quadraticCurveTo(L * 0.6, W * 1.3 + oy, 0, W * 0.2); ctx.closePath(); ctx.fill(); } ctx.restore(); }
        if (on && m.bt !== G.t) { m.bt = G.t; const ex = H.x + H.face * k * 5.5, ey = H.y - k * 0.05; G.SLASHFX.breath(p[0], p[1], Math.atan2(ey - p[1], ex - p[0]), Math.hypot(ex - p[0], ey - p[1]), H.y, G.t); } }
      else if (m && m.k === 'breath' && m.fire) { const p = mouth(), cf = CL('fx_fire_breath'); if (cf) {   /* r3.430.0：火從嘴巴斜斜噴到傷害範圍尾端（5.5 個身高），分 3 段接起來、越遠越大 */
        const k = HH() * SD(H.y), ex = H.x + H.face * k * 5.5, ey = H.y - k * 0.05, dx = (ex - p[0]) * H.face, dy = ey - p[1], D = Math.hypot(dx, dy), ang = Math.atan2(dy, dx), N = 3, W0 = cf.f[0][2] || 283;
        ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(H.face, 1); ctx.rotate(ang); for (let i = 0; i < N; i++) { const sc = D / N * 1.6 / W0 * (0.85 + 0.25 * i); A.draw(U(), A.frameAt(cf, G.t * TK + i * 170), D * i / N * 0.78, 0, sc, false, 1); } ctx.restore(); } } }; })();
  /* 特效（紅霧、爪痕、翼風、落地） */
  (function fx() { if (!G.drawFx) return setTimeout(fx, 60); const f0 = G.drawFx; G.drawFx = function () { const r = f0.apply(this, arguments); try { const u = U(); batDraw(); if (!u) return r;
      for (const f of BE.fx) { const c = CL(f.n); if (!c) continue; A.draw(u, A.frameAt(c, f.t * TK), f.x, f.y, HH() * SD(f.y) / (400 * 0.3) * f.k, f.face < 0, 1); } } catch (x) {} return r; }; })();
  (function hh() { if (!G.heroStep) return setTimeout(hh, 60); const hs0 = G.heroStep; G.heroStep = function () { try { if (G.mode === 'play') { beastStep(); batStep();
        for (const f of BE.fx) f.t++; for (let i = BE.fx.length - 1; i >= 0; i--) { const c = CL(BE.fx[i].n); if (!c || BE.fx[i].t * TK > A.dur(c)) BE.fx.splice(i, 1); } } } catch (x) { console.warn('beast', x); } return hs0.apply(this, arguments); }; })();
  const en0 = SC.enter; SC.enter = function () { BE.mv = null; BE.fx.length = 0; BAT.L.length = 0; BAT.a = 0; return en0.apply(this, arguments); };
  /* 按鍵：變身中招式 1～3、斬換名稱；技／奧義／裝備技藏起來 */
  BE.labels = { atk: '爪', c1: '吐息', c2: '翼風', c3: '俯衝' };
  BE.drawBtns = function (B, round) { B.c1.label = '吐'; B.c2.label = '翼'; B.c3.label = '衝'; round(B.c1, 'c1', false, 0, '吐息', false, false, null); round(B.c2, 'c2', false, 0, '翼風', false, false, null); round(B.c3, 'c3', false, 0, '俯衝', false, false, null);
    const b = B.es; if (b) { ctx.save(); ctx.fillStyle = 'rgba(160,20,30,.75)'; G.rr(b.x - 26, b.y - 9, 52, 18, 9); ctx.fill(); G.txt(Math.ceil(BE.t / 60) + ' 秒', b.x, b.y + 0.5, 10, '#ffe0d0', 'center', G.FONT, 900); ctx.restore(); } };
  BE.start = start; BE.MV = MV; BE.BAT = BAT;
})();
