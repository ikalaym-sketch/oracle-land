/* ============================================================
 * 檔名    : 178_fumu2.js
 * Version : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.796.0  (2026-12-18)　道摩部下不再繼承頭目鎖血（打得死）
 * 舊版    : r3.586.0  (2026-12-09)　封務旗陣、封陣改用現有素材：軍旗＝合戰敵方旗、封札＝鳥居護符
 * 舊版    : r3.585.0  (2026-12-09)　封務眾三人：普攻、衝刺近身、新大招（影縫連斬／封務旗陣／封陣・四方，修羅版加強）
 * 舊版    : r3.579.0  (2026-12-09)　封務眾身高校正：朱鷺 1.06、玄朔 1.11、鐵藏 1.21（主角畫面高＝1.056）
 * 舊版    : r3.306.3  (2026-12-01)　台詞改用人物編號（第四批：對話陣列、台詞檔）
 * 內容    : ・單挑：月下鳥居＝鐵藏（夥伴談話做完後）、花鏡殿＝朱鷺、月下小社＝玄朔（守點打完後）。
 *             開打前說自己為什麼跟道摩，打完說退場的話。用 45 小頭目招式模板（有預兆、有破綻）。
 *           ・立約殿：道摩血量剩一半時無敵，三人衝進來一起打；三人都倒下才解除無敵。
 *             沒被寶珠吞掉＝道摩看到家臣倒下就收手（接 102 的收手）；被吞掉＝道摩連家臣都不認得，繼續打（之後照常變身）。
 *           ・被奪的玉多（魔化）：三人身上有黑氣，血量、攻擊較高，台詞也不同。
 * 存檔    : flags.fumuD_<id>（單挑打完）。
 * 依賴    : 26_boss（reg／start／api）、45_boss_mini（招式模板、helper）、177_fumu（R、meet）、40_boss_doma、102_fstory（收手）。
 * 圖集    : a/p/b_fumu_<id>.json（頁面共用 e_<id>_0／e_<id>_1）。
 * ============================================================ */
(function () {
  'use strict';
  const B = G.BOSS, Q = G.QST, SC = G.SC, F = () => G.SAVE.data.flags; if (!B || !B.MINI || !Q) return;
  const MN = B.MINI, { S, play, HH } = B.api, say = (who, text) => ({ who, text }), nar = t => say('', t), mark = () => { G.SAVE.markDirty && G.SAVE.markDirty(); };
  const majin = () => !!(G.JW && G.JW.count().majin);
  /* ---------- 招式（45 模板）：t 類型、c 動作、r／len 範圍（身高倍）、at 預兆秒、m 倍率 ---------- */
  const MD = {
    toki: { u: 'b_fumu_toki', size: 1.06, walk: 'run', range: 1.6, spd: 2.4, cdK: 0.8, moves: [
      { t: 'arc', c: 'horizontal_cut', r: 1.5, at: 0.5, m: 1.1 }, { t: 'lane', c: 'pursuit_thrust', len: 3.6, w: 0.8, at: 0.55, m: 1.2, dash: 1 },
      { t: 'ring', c: 'return_cut', r: 1.4, at: 0.55, m: 1.0 }, { t: 'drop', c: 'seal_throw', r: 0.9, at: 0.75, m: 0.9, n: 2, gap: 0.35, bind: 0.6 }] },
    tetsuzo: { u: 'b_fumu_tetsuzo', size: 1.21, walk: 'walk', range: 1.8, spd: 1.6, moves: [
      { t: 'lane', c: 'spear_thrust', len: 3.0, w: 0.8, at: 0.65, m: 1.3 }, { t: 'arc', c: 'return_sweep', r: 1.8, at: 0.7, m: 1.2, kb: 0.8 },
      { t: 'ring', c: 'flag_command', r: 2.0, at: 0.9, m: 1.0, call: 1 }, { t: 'guard', c: 'guard_retreat', r: 1.4, at: 0.9, m: 1.0, post: 0.8 }] },
    gensaku: { u: 'b_fumu_gensaku', size: 1.11, walk: 'walk', range: 3.0, spd: 1.6, moves: [
      { t: 'drop', c: 'cancel_seals', r: 0.9, at: 0.8, m: 0.9, n: 3, gap: 0.4 }, { t: 'lane', c: 'baton_line', len: 4.2, w: 0.7, at: 0.7, m: 1.1 },
      { t: 'drop', c: 'road_seals', r: 1.2, at: 0.9, m: 0.9, bind: 1.2 }, { t: 'guard', c: 'formation_hold', r: 1.5, at: 1.0, m: 1.0, post: 0.9 }] } };
  for (const k in MD) { MD[k].noMugen = 1; MD[k].idleN = () => 'idle'; MD[k].onPick = (e, s) => { if (s.call) call(e); }; MN.DEF[k] = MD[k]; }
  /* 鐵藏揮旗：叫 2 名道摩兵 */
  function call(e) { const L = ['doma_soldier', 'doma_spear_soldier'].filter(t => G.ENEMY_IDX && G.ENEMY_IDX[t]); if (!L.length) return; if (G.E.filter(x => x._fumuCall && x.st !== 'dead').length >= 4) return;
    G.ASSET.enemies(L).then(() => { for (let i = 0; i < 2; i++) { const p = SC.snap(e.x + (i ? 1 : -1) * HH() * 1.5, e.y + (i ? 30 : -30), 'open', 200) || [e.x, e.y]; const s = G.spawnOni(p[0], p[1], 30 + i * 10, Math.max(1, e.lv - 2), L[i % L.length]); if (s) s._fumuCall = 1; } }); }
  /* ---------- r3.585.0：普攻（無地面警示）、衝刺近身、新大招（一般／修羅） ----------
   * 朱鷺「影縫連斬」：3 段突進斬（修羅以上 5 段，最後一段從主角背後）；結束破綻 2 秒
   * 鐵藏「封務旗陣」：插軍旗（修羅以上兩支、拉開距離）；旗立著＝鐵藏減傷 50%＋每 7 秒叫兵，打倒旗才解
   * 玄朔「封陣・四方」：主角四周 4 張封札連成網（修羅以上八方、8 張），網內移動變慢＋持續傷害；打掉一半封札解除 */
  const { lane, circle, inLane, hit, sgn, rnd, begin, dashEnd, chestY } = B.api, H = G.BTGT, dI = () => (G.GDIFF ? G.GDIFF.i() : 1);
  const WP = ['#6fdcc0', '#e0fff6', '#0c2a22'], SP = ['#a24bff', '#f3dcff', '#24143a'], QP = ['#c49a5a', '#f0d9ad', '#2e2010'];
  const KIT = {
    toki: { melee: { an: 'horizontal_cut', off: 0.9, r: 1.4, n: 2, at0: 0.32, at1: 0.18, part: 'SL2', w: 1.8, P: WP, m: 0.7 }, close: { an: 'run', at: 0.18, max: 4.2, v: 30 } },
    tetsuzo: { melee: { an: 'spear_thrust', off: 1.2, r: 1.5, n: 1, at0: 0.45, part: 'TH1', w: 2.0, P: QP, m: 0.9, kb: 1.2 }, close: { an: 'run', at: 0.3, max: 3.4, v: 22 } },
    gensaku: { melee: { an: 'cancel_seals', off: 0.8, r: 1.3, n: 1, at0: 0.35, part: 'TH1', w: 1.4, P: SP, m: 0.6, kb: 1.0 } } };
  const ULT = { toki: 'kage', tetsuzo: 'flag', gensaku: 'net' }, ULTN = { kage: '影縫連斬', flag: '封務旗陣', net: '封陣・四方' };
  let PROPS = [], NETS = [];
  const stp = (n, x, y, w, P, o) => B.stp && B.stp(n, x, y, w, P, o);
  /* 可被打倒的場上物（軍旗／封札）：沿用頭目單位（有血、可被打），不會動、自己畫 */
  function prop(owner, kind, x, y, hp) { const D = Object.assign({}, owner.D, { mv: {}, idle: p => { p.x = p.px; p.y = p.py; p.st = 'walk'; return true; }, drawSelf: drawProp, preDamage: null, onDamage: null, floor: null, kit: null, underBody: null });
    const p = Object.assign({}, owner, { D, actor: kind, kind, own: owner, px: x, py: y, x, y, mv: null, st: 'walk', boss: false, hp, hpMax: hp, nobar: 1, inv: 0, open: 0, shield: 0, flash: 0, kb: 0, idx: 90, an: 'idle', aloop: true, at: 0, summoned: 1, prop: 1, mates: [], _vulnT: 0, t0: G.t, name: kind === 'flag' ? '封務軍旗' : '封札', md: null });
    G.E.push(p); PROPS.push(p); return p; }
  let OF = null; const ofuda = () => { if (!OF) { OF = new Image(); OF.src = 'a/p/objs/obj_ofuda.webp?v=' + G.VER; } return OF.complete && OF.naturalWidth ? OF : null; };
  function drawProp(p) { const c = G.ctx, k = HH() * SC.depth(p.y), a = p.st === 'dead' ? Math.max(0, 1 - p.t / 20) : 1; if (a <= 0) return true; const fl = p.flash > 0 ? p.flash / 12 : 0; c.save(); c.globalAlpha = a;
    c.fillStyle = 'rgba(20,14,10,.3)'; c.beginPath(); c.ellipse(p.x, p.y, k * 0.35, k * 0.1, 0, 0, 6.283); c.fill();
    const VX = G.VX; let drawn = false;   /* r3.586.0：用現有素材：軍旗＝合戰敵方旗（x2_war war_banner_enemy，4 格飄動）、封札＝鳥居護符（objs/obj_ofuda）；素材未載入時才用程式畫 */
    if (p.kind === 'flag' && VX && VX.draw2) { if (fl) c.filter = 'brightness(1.8)'; drawn = VX.draw2(c, 'war_banner_enemy', Math.floor(G.t / 9) % 4, p.x, p.y, 1.75 * 160 / 354); c.filter = 'none'; }
    else if (p.kind === 'seal') { const im = ofuda(); if (im) { const y = p.y - k * (0.95 + Math.sin(G.t * 0.07 + p.px) * 0.08), h = k * 0.7, w = h * im.naturalWidth / im.naturalHeight;
        c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(p.x, y, 0, p.x, y, k * 0.6); g.addColorStop(0, 'rgba(180,110,255,.5)'); g.addColorStop(1, 'rgba(120,60,220,0)'); c.fillStyle = g; c.beginPath(); c.arc(p.x, y, k * 0.6, 0, 6.283); c.fill(); c.globalCompositeOperation = 'source-over';
        if (fl) c.filter = 'brightness(1.8)'; c.drawImage(im, p.x - w / 2, y - h / 2, w, h); c.filter = 'none'; drawn = true; } }
    if (drawn) {}
    else if (p.kind === 'flag') { const top = p.y - k * 2.3, w = Math.sin(G.t * 0.08) * k * 0.05;
      c.strokeStyle = '#3a2618'; c.lineWidth = Math.max(2, k * 0.07); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x, top); c.stroke();
      c.fillStyle = fl ? '#ffb0a0' : '#9c2226'; c.beginPath(); c.moveTo(p.x, top + k * 0.05); c.lineTo(p.x + k * 0.62 + w, top + k * 0.1); c.lineTo(p.x + k * 0.6 - w, top + k * 1.15); c.lineTo(p.x, top + k * 1.1); c.closePath(); c.fill();
      c.strokeStyle = '#2a0c0c'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#f3e6c8'; c.beginPath(); c.arc(p.x + k * 0.31, top + k * 0.6, k * 0.2, 0, 6.283); c.fill();
      c.fillStyle = '#6a1010'; c.font = 'bold ' + Math.round(k * 0.26) + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('封', p.x + k * 0.31, top + k * 0.62); }
    else { const y = p.y - k * (0.9 + Math.sin(G.t * 0.07 + p.px) * 0.08), w = k * 0.3, h = k * 0.62;
      c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(p.x, y, 0, p.x, y, k * 0.6); g.addColorStop(0, 'rgba(180,110,255,.55)'); g.addColorStop(1, 'rgba(120,60,220,0)'); c.fillStyle = g; c.beginPath(); c.arc(p.x, y, k * 0.6, 0, 6.283); c.fill(); c.globalCompositeOperation = 'source-over';
      c.fillStyle = fl ? '#fff' : '#efe2c0'; c.fillRect(p.x - w / 2, y - h / 2, w, h); c.strokeStyle = '#8a2a2a'; c.lineWidth = 1.5; c.strokeRect(p.x - w / 2, y - h / 2, w, h);
      c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(p.x - w * 0.25, y - h * 0.32 + i * h * 0.2); c.lineTo(p.x + w * 0.25, y - h * 0.3 + i * h * 0.2); } c.moveTo(p.x, y - h * 0.4); c.lineTo(p.x, y + h * 0.4); c.stroke(); }
    if (p.st !== 'dead') { const bw = k * 0.7, by = p.y - k * (p.kind === 'flag' ? 1.9 : 1.45); c.fillStyle = 'rgba(10,6,6,.75)'; c.fillRect(p.x - bw / 2 - 1, by - 1, bw + 2, 5); c.fillStyle = '#e0a640'; c.fillRect(p.x - bw / 2, by, bw * Math.max(0, p.hp / p.hpMax), 3); }
    c.restore(); return true; }
  const FMV = Object.assign({}, MN.MV, {
    kage: { go(e, m) { m.n = dI() >= 3 ? 5 : 3; m.i = 0; m.s0 = 1; m.ph = 0; B.kit.burstCue(e, '朱鷺　' + ULTN.kage + '！'); e.shield = 0; },
      step(e, m) { const k = m.t - m.s0, W = S(m.i ? 0.42 : 0.6), D = S(0.16);
        if (k === 1) { const back = m.n === 5 && m.i === 4; if (back) { const hf = (G.H.face || 1), p = SC.snap(H.x - hf * HH() * 2.2, H.y, 'walk', 120); if (p) { stp('WI2', e.x, e.y - HH() * 0.6, HH() * 1.4, WP, { life: 300 }); e.x = p[0]; e.y = p[1]; } }
          const d = Math.hypot(H.x - e.x, H.y - e.y) || 1, dx = (H.x - e.x) / d, dy = (H.y - e.y) / d, L = d + HH() * 1.6; m.x0 = e.x; m.y0 = e.y; [m.ex, m.ey] = dashEnd(e.x, e.y, dx, dy, L);
          m.L = [e.x, e.y, m.ex, m.ey]; lane(...m.L, HH() * 0.45, W, '200,240,230'); e.face = sgn(dx) || e.face; play(e, 'pursuit_thrust'); m.hit = 0; }
        if (k < W) { e.at = Math.min(e.at, 160); return false; }
        if (k <= W + D) { const q = (k - W) / D; e.x = m.x0 + (m.ex - m.x0) * q; e.y = m.y0 + (m.ey - m.y0) * q; if (k % 2 === 0) stp('SL2', e.x, e.y - HH() * 0.5, HH() * 1.6, WP, { f: e.face, life: 220 }); 
          if (!m.hit && inLane(...m.L, HH() * 0.45) && Math.hypot(H.x - e.x, H.y - e.y) < HH() * 1.2) { m.hit = 1; if (hit(e, m.i + 1 === m.n ? 1.2 : 0.8) && G.knockHero) G.knockHero(e.x, e.y, m.i + 1 === m.n ? 1.4 : 0.6); } return false; }
        if (k < W + D + S(0.12)) return false;
        if (++m.i < m.n) { m.s0 = m.t + 1; return false; }
        if (!m.br) { m.br = m.t; play(e, 'idle', true); B.kit.breach(e, 2.0); e.open = S(2.0); } return m.t > m.br + S(0.3); } },
    flag: { go(e, m) { play(e, 'flag_command'); B.kit.burstCue(e, '鐵藏　' + ULTN.flag + '！'); if (G.VX && G.VX.x2) G.VX.x2('x2_war'); const two = dI() >= 3;
        const bk = sgn(H.x - e.x) || 1; m.pts = (two ? [-1, 1] : [1]).map(s => SC.snap(two ? e.x + s * HH() * 3.0 : e.x + bk * HH() * 0.9, e.y + (two ? s * 24 : HH() * 0.5), 'walk', 160) || [e.x + s * 60, e.y]);
        for (const p of m.pts) circle(p[0], p[1], HH() * 0.7, S(0.8), '230,200,90'); },
      step(e, m) { if (m.t === S(0.8)) { const hp = Math.round(e.hpMax * 0.07); for (const p of m.pts) { const f = prop(e, 'flag', p[0], p[1], hp); stp('IM7', p[0], p[1], HH() * 1.6, QP, { g: 1, lift: 0.3, life: 360 }); if (B.crack) B.crack(p[0], p[1], 1.0); f.callT = S(3); }
          SC.shake = Math.max(SC.shake || 0, 4); call(e); G.UI.toast('軍旗立起：鐵藏減傷、還會叫兵——打倒軍旗！'); }
        return m.t > S(1.3); } },
    net: { go(e, m) { play(e, 'road_seals'); B.kit.burstCue(e, '玄朔　' + (dI() >= 3 ? '封陣・八方' : ULTN.net) + '！'); ofuda(); const n = dI() >= 3 ? 8 : 4, R = HH() * (n > 4 ? 2.4 : 2.1); m.cx = H.x; m.cy = H.y;
        m.pts = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (n === 4 ? 0.785 : 0); m.pts.push(SC.snap(m.cx + Math.cos(a) * R, m.cy + Math.sin(a) * R / 1.6, 'walk', 80) || [m.cx + Math.cos(a) * R, m.cy + Math.sin(a) * R / 1.6]); }
        for (const p of m.pts) circle(p[0], p[1], HH() * 0.45, S(1.0), '180,120,255'); },
      step(e, m) { if (m.t === S(1.0)) { const hp = Math.round(e.hpMax * (m.pts.length > 4 ? 0.025 : 0.035)), L = m.pts.map(p => prop(e, 'seal', p[0], p[1], hp));
          NETS.push({ own: e, L, need: Math.ceil(L.length / 2), t: 0, life: S(12) }); for (const p of m.pts) stp('P2_5', p[0], p[1] - HH() * 0.9, HH() * 0.8, SP, { life: 500 });
          G.UI.toast('封札連成網：網內移動變慢——打掉一半的封札！'); }
        return m.t > S(1.4); } } });
  /* 每格：普攻／近身／大招的選擇（在 45 模板待機之前） */
  function fIdle(e) { const md = e.md; if (!md || e.st === 'hurt' || e.open > 0 || e.mv) return false; const k = e.actor || e.fumuK, mates = (e.mates || e.enc.units).filter(u => u !== e && u.st !== 'dead');
    if (mates.some(u => u.mv) || !(e.mcd <= 1)) return false; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), c = e._fc || (e._fc = { ult: G.t + S(9), close: 0 });
    const ultBusy = (k === 'tetsuzo' && PROPS.some(p => p.own === e && p.st !== 'dead')) || (k === 'gensaku' && NETS.some(n => n.own === e));
    if (ULT[k] && G.t > c.ult && !ultBusy && d < HH() * 6 && !mates.some(u => u._ulting)) { c.ult = G.t + S(dI() >= 3 ? 16 : 22); e._ulting = 1; begin(e, ULT[k]); e.mcd = S(1.6); return true; }
    const kt = KIT[k]; if (!kt) return false;
    if (kt.close && d > HH() * 3.6 && G.t > c.close && Math.random() < 0.5) { c.close = G.t + S(5); begin(e, '__close'); e.mcd = S(1.0); return true; }
    if (kt.melee && d < HH() * 2.0 && Math.random() < 0.5) { begin(e, '__melee'); e.mcd = S(rnd(1.0, 1.5) * (md.cdK || 1)); return true; }
    return false; }
  /* 場上物、封網的每格處理（單挑與立約殿亂入共用） */
  function fTick() { const enc = B.enc; if (!enc) { if (PROPS.length) { for (const p of PROPS) { p.st = 'dead'; } G.E = G.E.filter(x => !PROPS.includes(x)); PROPS = []; NETS = []; } return; }
    for (const u of G.E) if (u._ulting && !u.mv) u._ulting = 0;
    for (const p of PROPS) { if (p.flash > 0) p.flash--; if (p.st === 'dead') { if (!p._gone) { p._gone = 1; p.t = 0; stp('IM7', p.x, p.y, HH() * 1.4, p.kind === 'flag' ? QP : SP, { g: 1, lift: 0.3, life: 360 }); } else p.t++; continue; }
      if (p.own.st === 'dead') { p.hp = 0; p.st = 'dead'; continue; }
      if (p.kind === 'flag' && --p.callT <= 0) { p.callT = S(7); call(p.own); } }
    for (const e of new Set(PROPS.filter(p => p.kind === 'flag').map(p => p.own))) { const on = PROPS.some(p => p.own === e && p.kind === 'flag' && p.st !== 'dead');
      if (on) { e.shield = Math.max(e.shield || 0, 0.5); e._fsh = 1; if (G.t % 40 === 0) stp('P2_4', e.x, e.y, HH() * 1.8, ['#e8c050', '#fff4c8', '#3a2a08'], { sy: 0.42, life: 700, a: 0.6 }); }
      else if (e._fsh) { e._fsh = 0; if (!(e.mv && e.mv.s && e.mv.s.t === 'guard')) e.shield = 0; G.UI.toast('軍旗倒了——鐵藏的守勢破了！'); B.kit.breach(e, 1.5); e.open = S(1.5); } }
    for (const n of NETS) { n.t++; const L = n.L.filter(p => p.st !== 'dead'); if (n.L.length - L.length >= n.need || n.t > n.life || n.own.st === 'dead') { n.done = 1; for (const p of n.L) if (p.st !== 'dead') { p.hp = 0; p.st = 'dead'; }
        if (n.t <= n.life && n.own.st !== 'dead') { G.UI.toast('封網破了！'); B.kit.breach(n.own, 1.5); n.own.open = S(1.5); } continue; }
      n.poly = L.map(p => [p.x, p.y]); if (L.length >= 3 && inPoly(H.x, H.y, n.poly)) { if (n.px !== undefined) { H.x = n.px + (H.x - n.px) * 0.5; H.y = n.py + (H.y - n.py) * 0.5; } if (n.t % 36 === 0) hit(n.own, 0.25); }
      n.px = H.x; n.py = H.y; }
    NETS = NETS.filter(n => !n.done); PROPS = PROPS.filter(p => !(p.st === 'dead' && p.t > 24)); G.E = G.E.filter(x => !x.prop || PROPS.includes(x)); }
  function inPoly(x, y, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  function drawNet() { const c = G.ctx; for (const n of NETS) { if (!n.poly || n.poly.length < 2) continue; const P = n.poly;
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(140,80,230,' + (0.12 + 0.05 * Math.sin(n.t * 0.15)) + ')'; c.strokeStyle = 'rgba(200,150,255,.75)'; c.lineWidth = 3;
      c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); c.stroke(); c.restore(); } }
  const NM = { toki: '朱鷺', tetsuzo: '鐵藏', gensaku: '玄朔' };
  { const k0 = G.RPG && G.RPG.onKill; if (k0) G.RPG.onKill = function (e) { if (e && e.prop) return; return k0.apply(this, arguments); }; }   /* 軍旗／封札被打倒不給經驗、掉落 */
  { const dl0 = G.drawLoot; G.drawLoot = function () { const r = dl0.apply(this, arguments); try { drawNet(); } catch (x) {} return r; }; }   /* 封網畫在地面層（單挑、亂入共用） */
  for (const k in MD) B.reg('fumu_' + k, { name: '封務眾・' + NM[k], sub: '道摩的家臣', unit: MD[k].u, hpK: 4, atkK: 1.3, nat: 1, dir: 'right3q', map: [],
    actors: [{ id: k, name: NM[k], size: MD[k].size, unit: MD[k].u, moves: [] }], mv: FMV, kit: KIT[k], director: MN.director, drawOver: MN.drawOver,
    idle: e => fIdle(e) || MN.idle(e), init(enc) { ofuda(); if (G.VX && G.VX.x2) G.VX.x2('x2_war'); enc.v = { mshots: [], t: 0 }; enc.units.forEach(e => { e.md = MD[e.actor]; e.mcd = S(1.2); e.mgc = 0; }); },
    finish(enc) { enc.v.mshots = []; enc.v.bindT = 0; for (const x of G.E) if (x._fumuCall && x.st !== 'dead') { x.hp = 0; x.st = 'dead'; } },
    preDamage: e => MN.preGuard(e), onDamage(e) { if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; } });
  /* ---------- 單挑台詞 ---------- */
  const DUEL = {
    tetsuzo: { map: 'W_R12_01', ok: () => Q.isDone('c12_m1'),
      pre: [['', '（月下鳥居下，鐵藏把軍旗往地上一插。）'], ['tetsuzo', '劍士！就在這裡分個高下！立約殿門前太窄，老子的槍施展不開！'], ['soma', '……你為什麼要跟著道摩？'],
        ['tetsuzo', '為什麼？哈！十二年前，北邊鬧饑荒。領主把米倉封了，說那是神社的祭米，一粒都不准動。'], ['tetsuzo', '我娘餓死在倉門口。……整村的人，連名字都沒人記，就那樣被埋了。'],
        ['tetsuzo', '是主上一刀劈開了倉門。他說：「餓死的人，也有名字。」'], ['tetsuzo', '老子不懂什麼寶珠、什麼守珠者。主上說要讓誰都不被忘記——那老子就替他扛這面旗！'],
        ['shiro', '……他不是壞人。只是嗓門太大。'], ['tetsuzo', '少囉嗦！來！']],
      post: [['tetsuzo', '……哈、哈……好槍法……不對，是好刀。'], ['tetsuzo', '劍士，老子輸了。可是主上那裡，老子還是會去。……那是老子的命。'], ['xue', '……你娘的名字，叫什麼？'],
        ['tetsuzo', '（愣了一下）……阿芳。'], ['xue', '阿芳。我記住了。'], ['', '（鐵藏低下頭，扛起軍旗，往立約殿的方向走了。）']] },
    toki: { map: 'W_R12_02', ok: () => Q.isDone('c12_m1'),
      pre: [['', '（花鏡殿的鏡子裡，一道紅影從這面跳到那面。）'], ['toki', '慢吞吞的。等你們等到鏡子都看膩了。'], ['soma', '朱鷺。妳為什麼替道摩做事？'],
        ['toki', '「替」？說得好像我是他養的狗。……我是自己要跟的。'], ['toki', '我小時候在一座山寺長大。寺裡養了十幾個女孩，沒有名字，只有號碼——等哪一代巫女被寶珠吞掉，就拿去補位。'],
        ['toki', '我是七號。'], ['xue', '……「器」的候補……'], ['toki', '對，就是妳那個位子的備用品。主上燒了那座寺，把我們一個一個背出來，還給了我名字。'],
        ['toki', '他說，等他當上守珠者，世上就再也不需要備用品了。……妳懂嗎？他要承擔的，也有我們那一份。'], ['shiro', '……所以妳才一直替他搶玉。'],
        ['toki', '少廢話。打贏我，再來跟我說什麼「一起分擔」。']],
      post: [['toki', '……嘖。被你追上了。'], ['toki', '（她看著小雪）妳……真的不怕被忘記？'], ['xue', '怕。可是我有名字，也有記得我的人。……七號那些女孩，也會有。'],
        ['toki', '……哼。說得好聽。'], ['', '（紅影一閃，鏡子裡只剩下你們。地上留著一片朱鷺的羽毛。）']] },
    gensaku: { map: 'W_R12_03', ok: () => Q.isDone('c12_m3'),
      pre: [['', '（月下小社的石燈旁，玄朔不知道什麼時候，已經站在那裡了。）'], ['gensaku', '……'], ['soma', '你是來攔我們的？'], ['gensaku', '……封務眾，本是神社的封印役。'],
        ['gensaku', '三百年前，族人守的是一位巫女。……名字，族裡沒有一個人記得。'], ['gensaku', '只有主上記得。'], ['shiro', '……雪。'], ['gensaku', '（他第一次抬起眼睛）……是。雪大人。'],
        ['gensaku', '族人守了三百年的封，卻不知道在守誰。是主上告訴我們的。……此恩，以命還。'], ['xue', '那你更該知道——道摩這樣做，他自己也會被忘記。'], ['gensaku', '……知道。所以，由我們記。'], ['gensaku', '……請。']],
      post: [['gensaku', '……雪大人的劍士。果然。'], ['gensaku', '（他把一張泛黃的舊符放在地上）族裡最後一張，雪大人親手寫的封符。……給你們。'], ['xue', '……這是，雪的字。'],
        ['gensaku', '主上……就拜託了。'], ['', '（玄朔轉身，往立約殿走去。）']] } };
  const T = A => A.map(l => say(l[0], l[1]));
  /* ---------- 觸發：進圖、這張圖沒有進行中的劇情時 ---------- */
  let busy = null;
  const storyHere = id => { const qs = G.SAVE.data.qs || {}; return Q.L.some(q => { const s = qs[q.id], st = s && !s.done && q.steps[s.s]; return st && st.map === id; }); };
  function want(id) { if (!F().ch12 || F().boss_W_R12_04 || (G.SAVE.data.qs && G.SAVE.data.qs.c12_m4 && G.SAVE.data.qs.c12_m4.done)) return null;
    for (const k in DUEL) { const d = DUEL[k]; if (d.map === id && !F()['fumuD_' + k] && d.ok()) return k; } return null; }
  function tryDuel(n) { n = n || 0; const id = SC.id, k = want(id); if (!k || busy) return; if (n > 300) return;
    if (G.DLG.active() || B.enc || storyHere(id) || (G.EV && G.EV.cur && !G.EV.cur.done) || SC.trans) return G.STORY.later(40, () => { if (SC.id === id) tryDuel(n + 1); });
    busy = k; const d = DUEL[k], L = T(d.pre); if (majin()) L.splice(L.length - 1, 0, say('shiro', '小心。他身上……也有寶珠的黑氣。'));
    if (G.FUMU) { const s = F().fumuSeen || (F().fumuSeen = {}); s[k] = 1; }
    B.load('fumu_' + k).then(() => { if (SC.id !== id) { busy = null; return; } G.DLG.start(L, () => start(k, id)); }, () => { busy = null; }); }
  function start(k, id) { if (SC.id !== id) { busy = null; return; } const n = (SC.def.nodes && SC.def.nodes.center) || [G.H.x + 200, G.H.y], mj = majin();
    const enc = B.start('fumu_' + k, { x: G.H.x + (G.H.x < n[0] ? 1 : -1) * HH() * 3.2, y: G.H.y, lv: Math.max(SC.def.lv || 1, G.RPG.d().lv || 1) + 2, sub: mj ? '寶珠的黑氣纏在身上' : '道摩的家臣',
      onWin: () => { F()['fumuD_' + k] = 1; mark(); busy = null; G.STORY.later(30, () => G.DLG.start(T(DUEL[k].post))); } });
    if (!enc) { busy = null; return; } if (mj) for (const e of enc.units) { e.hp = e.hpMax = Math.round(e.hpMax * 1.25); e.atk = Math.round(e.atk * 1.2); e.dk = 1; } }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); busy = null; G.STORY.later(90, () => { if (SC.id === id) tryDuel(); }); return r; };
  /* 敗北後重進圖：B.enc 被清掉、busy 釋放 */
  /* ---------- 立約殿：道摩半血，三人亂入 ---------- */
  const IN = {
    tetsuzo: { met: '主上！鐵藏，來遲了！', new: '主上！封務眾鐵藏，參上！', down: '……主上……旗……還立著嗎……' },
    toki: { met: '說好了不原諒你們的。……主上，我來了。', new: '主上，別一個人逞強。', down: '……主上……七號……沒有被忘記……' },
    gensaku: { met: '……主上。', new: '……封務眾玄朔，參上。', down: '……雪大人……主上……就……' } };
  let RUSH = null;
  function rush(enc, dm) { const ks = ['tetsuzo', 'toki', 'gensaku'].filter(k => G.ENEMY_IDX && G.ENEMY_IDX[k]), mj = !!enc.majin; if (!ks.length) return;
    RUSH = { enc, dm, hs: [], done: 0, t: 0, mj }; dm.inv = 1e9; if (dm.mv) { try { B.api.end(dm); } catch (x) {} }
    Promise.all(ks.map(k => B.load('fumu_' + k))).then(() => { if (!RUSH || RUSH.enc !== B.enc) return;
      const hp = Math.round(dm.hpMax * (mj ? 0.11 : 0.09));
      /* r3.796.0：家臣由 MN.helper 從道摩複製，原本連道摩的階段鎖血 D.floor（血量 45% 以下鎖住）也繼承 → 三人永遠打不死、道摩永遠無敵。floor 清掉。 */
      ks.forEach((k, i) => { const p = SC.snap(G.H.x + (i - 1) * HH() * 2.6, G.H.y + [-40, 50, -10][i], 'open', 300) || [G.H.x + (i - 1) * 90, G.H.y]; const h = MN.helper(dm, k, p[0], p[1], hp); if (!h) return;
        h.D = Object.assign({}, h.D, { floor: null, mv: Object.assign({}, h.D.mv, FMV), kit: KIT[k], idle: e => fIdle(e) || MN.idle(e), onDamage(e) { if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; }, preDamage: e => MN.preGuard(e) });
        h.name = NM[k]; h.atk = Math.round(dm.atk * (mj ? 0.75 : 0.6)); h.fumuK = k; h.mcd = S(1.5 + i * 0.8); h.face = G.H.x < h.x ? -1 : 1; RUSH.hs.push(h); });
      RUSH.hs.forEach(h => { h.mates = RUSH.hs; });
      const L = [nar('（立約殿的門被撞開。三道身影擋在道摩身前。）')];
      for (const h of RUSH.hs) L.push(say(h.name, F()['fumuD_' + h.fumuK] ? IN[h.fumuK].met : IN[h.fumuK].new));
      const unseen = RUSH.hs.filter(h => !F()['fumuD_' + h.fumuK]); if (unseen.length) L.push(say('shiro', unseen.map(h => h.name).join('、') + '……路上沒交過手的，也來了。'));
      if (mj) L.push(say('doma', '……你們……是誰……？'), say('toki', '主上……！'), say('shiro', '他連自己的家臣都不認得了……先讓他們倒下，道摩的黑氣才會散開！'));
      else L.push(say('doma', '退下！這是我一個人的事！'), say('tetsuzo', '不退！主上的事，就是我們的事！'), say('shiro', '道摩被他們護住了——先讓他們三個倒下！'));
      G.UI.banner('封務眾　亂入', '道摩無敵：先擊倒三名家臣'); G.DLG.start(L); }); }
  function step() { const enc = B.enc; if (RUSH && RUSH.enc !== enc) { for (const h of RUSH.hs) { h.st = 'dead'; h.alpha = 0; } G.E = G.E.filter(x => !RUSH.hs.includes(x)); RUSH = null; }
    if (!enc || enc.id !== 'doma' || SC.id !== 'W_R12_04' || enc.done) return; const dm = enc.units[0]; if (!dm || dm.st === 'dead') return;
    if (!RUSH && !enc._fumu && dm.hp < dm.hpMax * 0.55) { enc._fumu = 1; rush(enc, dm); return; }
    if (!RUSH || RUSH.done) return; RUSH.t++; dm.inv = 1e9; enc.cd = Math.max(enc.cd || 0, 30);   /* 家臣在場時道摩不出招，只站著 */
    for (const h of RUSH.hs) { if (h.inv > 0 && h.inv < 1e8) h.inv--; if (h.open > 0) h.open--; if (h.st === 'dead' && !h._dn) { h._dn = 1; G.UI.toast(h.name + '：「' + IN[h.fumuK].down + '」'); } if (h.st === 'dead' && h.t > 60) h.alpha = Math.max(0, h.alpha - 0.04); }
    if (RUSH.hs.length && RUSH.hs.every(h => h.st === 'dead')) { RUSH.done = 1; dm.inv = S(0.5); const mj = RUSH.mj;
      const L = mj ? [nar('（三人倒在道摩腳邊。纏在道摩身上的黑氣，散開了一角。）'), say('doma', '……吵……死……'), say('shiro', '黑氣散開了——現在！')]
        : [nar('（三人倒在道摩腳邊，還是一個一個撐著站起來，擋在他前面。）'), say('doma', '……鐵藏、朱鷺、玄朔。'), say('doma', '夠了。……夠了。'),
          nar('（道摩把手放在鐵藏的肩上，把他輕輕推回身後。）'), say('doma', '我說要讓誰都不被忘記。……卻差點讓你們替我被忘記。')];
      G.STORY.later(50, () => { G.DLG.start(L, () => { if (!mj && dm.st !== 'dead' && dm.hp >= dm.hpMax * 0.5) dm.hp = Math.round(dm.hpMax * 0.49); }); }); } }   /* 沒被吞掉：把血壓到一半以下 → 102 的收手接手 */
  /* 一刀把血打穿一半（102 會直接收手）：先卡在 55%，交給亂入 */
  const dg0 = G.damageOni; G.damageOni = function (e) { const r = dg0.apply(this, arguments); try { const enc = e && e.bb && e.enc;
      if (enc && enc.id === 'doma' && !enc._fumu && SC.id === 'W_R12_04' && e === enc.units[0] && e.st !== 'dead' && e.hp < e.hpMax * 0.55) { e.hp = Math.ceil(e.hpMax * 0.55); enc._fumu = 1; rush(enc, e); } } catch (x) { console.warn(x); } return r; };
  const fs0 = G.fxStep; G.fxStep = function () { fs0(); try { step(); } catch (x) { console.warn('fumu rush', x); } try { fTick(); } catch (x) { console.warn('fumu tick', x); } };
  G.FUMU2 = { MD, DUEL, want, tryDuel, rush: () => RUSH, props: () => PROPS, nets: () => NETS };
})();
