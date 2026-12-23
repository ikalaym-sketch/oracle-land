/* ==========================================================================
 * 神諭之地 重製版 — 309_nag_rework.js
 * Version : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.633.0  (2026-12-10)　奧義修正：鐵炮百連發說明改寫＋等級越高齊射輪數越多；天地一刀 Lv5 加殘留劍陣、暴擊改 +20%、Lv3 直線斬也 +30%；大颶風 Lv5 兩道龍捲錯開＋屬性粒子；櫻花雨、天穹萬矢光柱加強並帶屬性效果
 * 舊版    : r3.632.0  (2026-12-10)　屬性刀光 v2 正式啟用：火舌／浪／雷紋／雪結晶／落葉、潑墨、各武器尺寸表、長槍槍尖、弓鐵炮命中、秘傳月牙／旋渦／地裂屬性化
 * 舊版    : r3.604.0  (2026-12-09)　薙刀刀光重整：嵐繞敵連斬、旋風薙多層迴旋、連續斬擊一刀一刀、迴旋不在腳下、刀光加長
 * 舊版    : r3.531.0  (2026-12-06)　秘傳刀光：薙刀（月牙改新刀光元件、雷改直劈、龍捲改旋渦刀風）、長槍（紫色槍氣改新刺擊元件，只有奧義保留電光）、和弓（射出的箭改普攻弓元件、光色跟勾玉）；狐之舞／金戒指分身出手畫普攻刀光
 * 舊版    : r3.529.0  (2026-12-08)　新增。薙刀重整：
 *           ・移除四個特技（環流回刃、雙向斷陣、引群開路、立架截飛）。
 *           ・奧義大颶風：改成立架的龍捲（更大），會追敵人、把附近敵人強力吸進中心，消失時把敵人往隨機方向擊飛。保留風的特效。
 *           ・技：嵐（普攻迴旋斬吸怪→高挑→落地裂地炸開，不能邊走邊轉）、千鳥（拿掉風）、燕舞（Lv10 真的挑起）、
 *                 旋風薙（普攻迴旋斬兩圈擊飛→移到被擊飛的敵人前面補重劈）。除了奧義都沒有風的特效。
 *           ・12 招重做＋招式 Lv3／Lv5＋說明（5 招共用的動作換掉）。
 *           ・打刀千本櫻：追蹤的花瓣畫出來（原本有追蹤判定但看不到）。
 * 依賴    : 304_slashfx（free／spawnK／stab）、306（G.NDFX）、170_wskill（G.WSK.N.tornado）、109（G.KT.ST／lift）
 * ========================================================================== */
'use strict';
(function () {
  const rnd = (a, b) => a + Math.random() * (b - a), TAU = 6.2832, PI = Math.PI, TK = 1000 / 60;
  const DROP = new Set(['special_current', 'special_double', 'special_openpath', 'special_upright']);
  const SKT = {
    skill_arashi: ['嵐', '原地使出迴旋斬，把範圍內的敵人吸過來，再高高挑起；敵人落地時地面裂開炸開', '吸引範圍加大', '迴旋兩圈', '挑得更高、裂地範圍加大', '落地後再炸開一次'],
    skill_chidori: ['千鳥', '高速突進穿過敵人，停下時回身一掃', '折返再突進一次', '路上留下斬痕，稍後裂開造成傷害', '終點迴旋一圈把敵人挑起', '突進三次，終點迴旋變大'],
    skill_enbu: ['燕舞', '五段舞斬，邊斬邊往前', '段數 +2', '每段命中回 1 氣力', '段數再 +2', '收尾迴旋一圈把敵人挑起'],
    skill_senpu: ['旋風薙', '迴旋斬兩圈把敵人擊飛，再移到被擊飛的敵人前面補一記重劈', '迴旋範圍 +30%', '重劈打中暈眩 1 秒', '重劈變兩下', '重劈落地裂開炸開'],
    ultimate_daikufu: ['大颶風', '召喚巨大龍捲，追著敵人移動，把附近敵人強力吸進中心持續絞殺；龍捲消失時把敵人往四面八方擊飛', '龍捲更大、持續更久', '再多一道龍捲'] };
  const MVD = {
    gliding_wing: '滑步前衝一斬；招式 Lv3 距離 +30%、Lv5 穿過時沿路全斬中',
    side_wave: '側移後斜斬（推搖桿上下決定方向）；招式 Lv3 側移時無敵、Lv5 落點再掃一刀',
    retreat_swallow: '往後跳開時順勢一斬；招式 Lv3 後跳距離 +50%、Lv5 落地放出貼地斬風波',
    wide_leaf: '一記長距離大橫掃；招式 Lv3 範圍 +30%、Lv5 擊退',
    fan_sweep: '前方扇形連掃兩下；招式 Lv3 變三下、Lv5 最後一下把敵人吹飛',
    around_diagonal: '斜斬繞身一圈，前後都打到；招式 Lv3 範圍 +30%、Lv5 多繞一圈',
    reverse_leaf: '逆袈裟上撩，把敵人挑起；招式 Lv3 挑得更高、Lv5 追加下劈把敵人砸回地面',
    low_leaf: '貼地放出斬風波，敵人緩速；招式 Lv3 射程 +50%、Lv5 打中倒地',
    reverse_whirl: '轉身大迴旋，一刀掃過四周；招式 Lv3 範圍 +30%、Lv5 多轉一圈',
    sinking_leaf: '躍起往下劈，碎石飛濺；招式 Lv3 落地震波打四周、Lv5 震波把敵人震飛',
    upright_deny: '按下後不按其他鍵、不移動就一直架著；被打中反擊一掃並大幅擊退；招式 Lv3 進入架勢時減傷 +15%（30 秒）、Lv5 架勢中可移動',
    wing_brace: '架起長柄擋住攻擊，擋下後迴旋一掃推開四周；招式 Lv3 迴旋範圍更大、Lv5 擋下時回 10 氣力' };

  function boot() { const W = G.WPN, MV2 = G.MV2, KT = G.KT, SF = G.SLASHFX, NF = G.NDFX, WS = G.WSK;
    if (!W || !W.BY || !W.BY.naginata || !W.LIST || !W.slots || !MV2 || !MV2.D || !MV2.D.naginata || !MV2.U || !MV2.U.naginata || !KT || !KT.ST || !KT.lift || !SF || !SF.spawnK || !NF || !NF.fly || !WS || !WS.N || !W.unit || !G.BUFF) return setTimeout(boot, 80);
    const H = G.H, SC = G.SC, IN = G.IN, HH = () => G.HERO_H, S = y => SC.depth(y), K = y => HH() * S(y), lv = () => (W.mvLv ? W.mvLv() : 1);
    const alive = e => e && e.st !== 'dead' && e.hp > 0, stop = n => { G.hitstop = Math.max(G.hitstop || 0, n); }, shake = n => { SC.shake = Math.max(SC.shake || 0, n); };
    const tag = (txt, col) => G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 10, v: txt, t: 0, col: col || '#c8f0dc' });
    const unitAct = n => { const u = W.unit(); return u && u.act && u.act[n]; };
    const FX = (img, x, y, o) => SF.fxSpr(img, x, y, o);
    const V3 = () => G.NG3 !== false;   /* r3.604.0：薙刀 v3 試看開關（預設關閉；測試頁或試看錄影才開） */
    const sweep = (c, o) => { const q = Object.assign({ x: H.x, y: H.y, f: c.f, cy: 0.5, sq: 0.36, rot: 0, r: 1.7, w: 0.4, dur: 5, life: 18, trail: 3.0, lv: 'heavy' }, o);
      if (V3()) { q.r *= 1.18; if (q.solo === undefined) q.solo = 1; if (Math.abs(q.a1 - q.a0) > 5.5) { q.mai = 1; q.cy = Math.max(0.45, q.cy); q.sq = Math.min(q.sq, 0.17); } }   /* 壓扁：前緣不會掉到腳下 */   /* v3：刀光放到刀尖之外；整圈＝腰高迴旋、後半圈在身後 */
      return SF.free(q); };
    const hitS = (c, o) => c.hit(Object.assign({ shape: 'sector', r: 1.8, arc: 2.7, m: 1.0, lv: 'heavy', kind: 'cut' }, o)) || [];
    const spin = (c, big) => { if (V3()) return sweep(c, { a0: PI, a1: -PI * 1.02, r: big ? 1.9 : 1.75, sq: 0.36, dur: 7, life: 20, trail: 3.8 }); SF.spawnK('ngmai', H.x, H.y, c.f, !!big); FX('ng_B2', H.x, H.y - 0.05 * c.hh, { life: 520, s: 0.66, sy: 0.55, grow: 0.25, mode: 'lighter', a: 0.8, ink: 0.4, spin: 0.02 }); };   /* 普攻的全周圓舞 */
    const drag = (e, x, y, s) => { if (!alive(e) || e.boss || e.bb) return; const nx = e.x + (x - e.x) * s, ny = e.y + (y - e.y) * s; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } e.kb = 0; };
    const foes = (x, y, R) => G.E.filter(e => alive(e) && !(e.delay > 0) && Math.hypot(e.x - x, (e.y - y) * 2) < R);
    const boom = (x, y, k, sc) => { NF.split(x, y, k, sc); FX('fx_burst', x, y - 0.35 * k, { life: 380, s: 0.6 * sc, mode: 'lighter', a: 0.9, ink: 0.45 }); NF.chips(x, y, k, sc); shake(4); };   /* 裂地炸開（無屬性） */
    const S0 = c => { const m = c.a.mvx; if (m._s === undefined) m._s = Math.max(2, Math.min(KT.ST(c), c.a.T - 3)); return m._s; };
    const swap = (c, n) => { const m = c.a.mvx; if (!m._r) { m._r = 1; const r = unitAct(n); if (r) c.a.r = r; } };
    let OTH = 0; { const hs0 = G.heroStep; G.heroStep = function () { OTH = !!(IN.atk || IN.skA || IN.skB || IN.ult || IN.c1 || IN.c2 || IN.c3 || IN.m1 || IN.m2); return hs0.apply(this, arguments); }; }
    const moving = () => Math.abs(IN.mx || 0) + Math.abs(IN.my || 0) > 0.2;
    /* 落地偵測：被挑起的敵人回到地面時呼叫 fn */
    const onLand = (c, list, fn, max) => { const st = new Map(); for (const e of list) st.set(e, 0); for (let i = 1; i <= (max || 120); i++) c.later(i, () => { for (const [e, s] of st) { if (s === 2) continue; if (!alive(e)) { st.set(e, 2); continue; } const z = e.lz || 0; if (s === 0 && z > 4) st.set(e, 1); else if (s === 1 && z <= 0.5) { st.set(e, 2); fn(e); } } }); };

    /* ================= 特技移除、說明 ================= */
    const clean = () => { const L = W.LIST.find(x => x.id === 'naginata'), B = W.BY.naginata;
      for (const o of [L, B]) if (o && o.sk && o.sk.some(s => DROP.has(s.id))) o.sk = o.sk.filter(s => !DROP.has(s.id));
      if (B && B.SK) for (const id of DROP) delete B.SK[id];
      for (const o of [L, B]) if (o && o.sk) for (const s of o.sk) { const v = SKT[s.id]; if (!v) continue; if (s.n !== v[0]) s.n = v[0]; s.d = v[1]; s.d3 = v[2]; s.d5 = v[3]; if (v[4]) { s.d7 = v[4]; s.d10 = v[5]; } }
      const MD = MV2.D.naginata; for (const id in MVD) { if (MD[id] && MD[id].d !== MVD[id]) MD[id].d = MVD[id]; if (B && B.mv) for (const m of B.mv) if (m.id === id && m.d !== MVD[id]) m.d = MVD[id]; } };
    clean(); setInterval(clean, 500);
    { const s0 = W.slots; W.slots = function () { const sl = s0.apply(this, arguments);
        try { if (sl && W.curId() === 'naginata') for (const k of ['A', 'B']) if (sl[k] && DROP.has(sl[k])) { sl[k] = null; const B = W.BY.naginata, nx = B.sk.find(s => s.t === '技' && W.lv(s.id) >= 1 && s.id !== sl.A && s.id !== sl.B); if (nx) sl[k] = nx.id; if (G.SAVE && G.SAVE.markDirty) G.SAVE.markDirty(); } } catch (e) { console.warn('ngrw', e); }
        return sl; }; }

    /* ================= 技、奧義 ================= */
    const LVS = c => c.a.mvx.lv || 1;
    const UR = {
      /* 嵐：迴旋斬吸怪 → 高挑 → 落地裂地炸開（原地，不能移動） */
      skill_arashi(c, t) { const lv = LVS(c), k = c.hh, m = c.a.mvx, R = (lv >= 3 ? 3.4 : 2.6) * k, n = lv >= 5 ? 2 : 1, tE = 8 + n * 16;
        if (t === 1) { c.a.T = tE + 22; m.f0 = H.face; const r = unitAct('sweep'); if (r) c.a.r = r; }
        if (t < tE) { if (t % 3 === 0) { H.face = -H.face; c.a.face0 = H.face; } for (const e of foes(H.x, H.y, R)) { if (Math.hypot(e.x - H.x, e.y - H.y) > 0.7 * k) drag(e, H.x + Math.sign(e.x - H.x || 1) * 0.6 * k, H.y, 0.13); } }
        for (let i = 0; i < n; i++) if (t === 6 + i * 16) { spin(c, i === n - 1); c.hit({ shape: 'circle', r: 1.7, m: 0.8, lv: 'mid', kind: 'cut' }); shake(2); }
        if (t === tE) { H.face = m.f0; c.a.face0 = m.f0; const hs = c.hit({ shape: 'circle', r: 1.9, m: 0.9, lv: 'heavy', kind: 'cut', stun: 60 }) || [], up = lv >= 7 ? 2.0 : 1.5, br = lv >= 7 ? 1.5 : 1.1;
          for (const e of hs) KT.lift(e, up); FX('ng_E3', H.x, H.y - 0.8 * k, { life: 420, s: 0.5, mode: 'lighter', a: 0.9, ink: 0.4 }); stop(6); shake(4);
          onLand(c, hs, e => { const x = e.x, y = e.y, kk = K(y); boom(x, y, kk, br); c.hit({ shape: 'circle', x, y, r: br, m: 1.0, lv: 'heavy', kind: 'blunt' });
            if (lv >= 10) c.later(12, () => { boom(x, y, kk, br * 1.2); c.hit({ shape: 'circle', x, y, r: br * 1.2, m: 0.8, lv: 'heavy', kind: 'blunt' }); }); }, 150); } },
      /* 千鳥：突進穿過 → 回身一掃；Lv3 折返、Lv5 斬痕裂開、Lv7 終點迴旋挑起、Lv10 三次 */
      skill_chidori(c, t) { const lv = LVS(c), k = c.hh, m = c.a.mvx, P = lv >= 10 ? 3 : lv >= 3 ? 2 : 1, per = 22, D = 3.2;
        if (t === 1) { c.a.T = P * per + 18 + (lv >= 7 ? 12 : 0); m.sk = []; }
        for (let p = 0; p < P; p++) { const t0 = 2 + p * per;
          if (t === t0) { if (p) { H.face = -H.face; c.a.face0 = H.face; } m.x0 = H.x; m.sk = []; const r = unitAct('dash_attack'); if (r) c.a.r = r; }
          if (t > t0 && t <= t0 + 8) { c.move(D / 8, 0); c.inv(4); c.ghost(8); for (const e of c.hit({ shape: 'circle', r: 0.8, m: 0.6, lv: 'mid', kind: 'cut', skip: m.sk }) || []) m.sk.push(e); }
          if (t === t0 + 12) { H.face = -H.face; c.a.face0 = H.face; sweep(c, { a0: -2.6, a1: 1.0, r: 1.6 }); hitS(c, { r: 1.7, m: 0.9 }); H.face = -H.face; c.a.face0 = H.face;
            if (lv >= 5) { const x0 = m.x0, x1 = H.x, y = H.y; for (let i = 0; i < 4; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / 4; FX('ng_E2', x, y - 0.5 * k, { life: 500, s: 0.35, mode: 'lighter', a: 0.9, ink: 0.4 }); c.later(18 + i * 3, () => { FX('ng_E3', x, y - 0.5 * k, { life: 360, s: 0.38, mode: 'lighter', a: 0.95, ink: 0.4 }); c.hit({ shape: 'circle', x, y, r: 0.8, m: 0.5, lv: 'mid', kind: 'cut' }); }); } } } }
        if (lv >= 7 && t === P * per + 6) { const big = lv >= 10 ? 1.3 : 1; sweep(c, { a0: PI, a1: -PI * 1.02, r: 1.6 * big, sq: 0.38, dur: 7, trail: 3.6 }); for (const e of c.hit({ shape: 'circle', r: 1.8 * big, m: 1.0, lv: 'heavy', kind: 'cut' }) || []) KT.lift(e, 1.2); shake(4); } },
      /* 燕舞：舞斬邊斬邊前進；Lv5 命中回氣；Lv10 收尾迴旋挑起 */
      skill_enbu(c, t) { const lv = LVS(c), k = c.hh, n = 5 + (lv >= 3 ? 2 : 0) + (lv >= 7 ? 2 : 0), g = 8;
        if (t === 1) c.a.T = 6 + n * g + (lv >= 10 ? 20 : 8);
        if (t < 6 + n * g) c.move(0.035, 0);
        for (let i = 0; i < n; i++) if (t === 6 + i * g) { const up = i % 2 === 0; sweep(c, up ? { a0: -2.4, a1: 0.9, r: 1.5, sq: 0.6, rot: -0.25, w: 0.36 } : { a0: 1.0, a1: -2.2, r: 1.5, sq: 0.6, rot: 0.25, w: 0.36 });
          const hs = hitS(c, { r: 1.6, m: 0.55, lv: 'mid' }); if (lv >= 5 && hs.length) { const d = G.RPG.d(); d.qi = Math.min(100, (d.qi || 0) + 1); } }
        if (lv >= 10 && t === 6 + n * g + 4) { spin(c, true); for (const e of c.hit({ shape: 'circle', r: 2.4, m: 1.2, lv: 'heavy', kind: 'cut' }) || []) KT.lift(e, 1.4); stop(6); shake(4); } },
      /* 旋風薙：迴旋斬兩圈擊飛 → 移到被擊飛的敵人前面 → 重劈 */
      skill_senpu(c, t) { const lv = LVS(c), k = c.hh, m = c.a.mvx, R = 1.8 * (lv >= 3 ? 1.3 : 1), tH = 44, n2 = lv >= 7 ? 2 : 1;
        if (t === 1) { c.a.T = tH + n2 * 12 + 14; m.fl = []; m.f0 = c.f; const r = unitAct('sweep'); if (r) c.a.r = r; }
        for (const t0 of [6, 20]) if (t === t0) { spin(c, t0 === 20); const hs = c.hit({ shape: 'circle', r: R, m: 0.8, lv: 'heavy', kind: 'cut' }) || []; if (t0 === 20) for (const e of hs) { NF.fly(e, 1.0, 2.8, Math.sign(e.x - H.x) || c.f); m.fl.push(e); } shake(3); }
        if (t === 30) { let b = null, bd = 1e9; for (const e of m.fl) if (alive(e)) { const d = Math.abs(e.x - H.x) + ((e.x - H.x) * m.f0 < 0 ? 1e5 : 0); if (d < bd) { bd = d; b = e; } }   /* 優先追前方被擊飛的 */ m.tg = b; if (b) { H.face = Math.sign(b.x - H.x) || H.face; c.a.face0 = H.face; } const r = unitAct('slam'); if (r) c.a.r = r; }
        if (t > 30 && t <= 38 && m.tg) { const e = m.tg, tx = e.x - H.face * 0.9 * k, u = 1 / (39 - t), nx = H.x + (tx - H.x) * u, ny = H.y + (e.y - H.y) * u; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } c.ghost(8); c.inv(4); }
        for (let i = 0; i < n2; i++) if (t === tH + i * 12) { sweep(c, { a0: -2.0, a1: 1.15, r: 1.8, sq: 0.95, rot: -0.08, w: 0.55, dur: 4 }); const hs = hitS(c, { r: 1.8, arc: 2.2, m: 1.8, stun: lv >= 5 ? 60 : 0 }); stop(8); shake(6);
          if (lv >= 10 && i === n2 - 1) { const x = H.x + H.face * 1.0 * k; boom(x, H.y, k, 1.3); c.hit({ shape: 'circle', x, y: H.y, r: 1.4, m: 1.0, lv: 'heavy', kind: 'blunt' }); } } },
      /* 奧義大颶風：龍捲追敵、強力吸入、消失時隨機方向擊飛（保留風） */
      ultimate_daikufu(c, t) { const lv = LVS(c), k = c.hh, m = c.a.mvx, nT = lv >= 5 ? 2 : 1, LIFE = lv >= 3 ? 210 : 160, sc = lv >= 3 ? 1.7 : 1.4, R = (lv >= 3 ? 3.8 : 3.0) * k;
        if (t === 1) { c.a.T = 40; }
        if (t !== 12) return; const P = [];
        for (let j = 0; j < nT; j++) { const p = [H.x + c.f * (1.4 + j * 1.8) * k, H.y + (nT > 1 ? (j ? 0.55 : -0.25) * k : 0)]; P.push(p); WS.N.tornado(0, 0, k, LIFE, sc, 0, { p, grow: V3() ? 1 : 0 }); if (SF.v2 && SF.v2()) SF.vortex({ pos: p, life: LIFE * 16.7, R: sc * 0.7 }); }   /* r3.633.0：兩道龍捲錯開；v2 龍捲帶該屬性粒子 */
        const tgt = j => { const L = G.E.filter(e => alive(e) && !(e.delay > 0)).sort((a, b) => Math.hypot(a.x - P[j][0], a.y - P[j][1]) - Math.hypot(b.x - P[j][0], b.y - P[j][1])); return L[j % Math.max(1, L.length)] || L[0]; };
        for (let i = 1; i <= LIFE; i++) c.later(i, () => { P.forEach((p, j) => { const e = tgt(j); if (e && i < LIFE - 10) { const sp = 0.035; p[0] += (e.x - p[0]) * sp; p[1] += (e.y - p[1]) * sp; }   /* 追敵 */
            for (const q of foes(p[0], p[1], R)) drag(q, p[0] + Math.cos(i * 0.2 + j) * 0.25 * k, p[1] + Math.sin(i * 0.2 + j) * 0.1 * k, 0.16);   /* 強力吸入中心 */
            if (i % 12 === 0) c.hit({ shape: 'circle', x: p[0], y: p[1], r: 1.3, m: 0.35, lv: 'light', kind: 'cut' }); });
          if (i === LIFE) { shake(8); for (const p of P) for (const e of foes(p[0], p[1], R)) { const f = Math.random() < 0.5 ? -1 : 1; NF.fly(e, rnd(1.2, 1.8), rnd(2.4, 3.6), f); e.lzv = (e.lzv || 0); } for (const p of P) c.hit({ shape: 'circle', x: p[0], y: p[1], r: 1.8, m: 0.8, lv: 'heavy', kind: 'cut' }); } }); } };

    /* ================= 招式 ================= */
    const RUN = {
      gliding_wing(c, t) { const s = S0(c), L = lv(), m = c.a.mvx; m.sk = m.sk || [];
        if (t < s) { c.move(0.09 * (L >= 3 ? 1.3 : 1), 0); if (t % 2) c.ghost(8); if (L >= 5) for (const e of c.hit({ shape: 'circle', r: 0.8, m: 0.5, lv: 'mid', kind: 'cut', skip: m.sk }) || []) m.sk.push(e); }
        if (t === s) { sweep(c, { a0: -2.6, a1: 1.0, r: 1.7 }); hitS(c, { r: 1.8, m: 1.1 }); NF.dust(H.x, H.y, c.hh, 0.5); } },
      side_wave(c, t) { swap(c, 'slide'); const s = S0(c), L = lv(), m = c.a.mvx;
        if (m.dy === undefined) { m.dy = (IN.my || 0) < -0.2 ? -1 : (IN.my || 0) > 0.2 ? 1 : (H.y > (SC.y0 + SC.y1) / 2 ? -1 : 1); if (L >= 5) c.a.T = Math.max(c.a.T, s + 12); }
        if (t < s) { c.move(0.01, m.dy * 0.05); if (L >= 3) c.inv(3); if (t % 2) c.ghost(8); }
        if (t === s) { sweep(c, { a0: -2.2, a1: 1.0, r: 1.6, sq: 0.8, rot: -0.3 }); hitS(c, { r: 1.7, m: 1.0 }); }
        if (L >= 5 && t === s + 9) { sweep(c, { a0: 1.0, a1: -2.6, r: 1.6, sq: 0.34 }); hitS(c, { r: 1.7, m: 0.7, lv: 'mid' }); } },
      retreat_swallow(c, t) { swap(c, 'backstep'); const s = S0(c), L = lv(), k = c.hh; if (t === 1 && L >= 5) c.a.T = Math.max(c.a.T, s + 10);
        if (t === 1) c.a.T = Math.max(c.a.T, s + 10 + (L >= 5 ? 8 : 0));
        if (t < s) c.move(-0.02, 0); if (t > s && t <= s + 8) { c.move(-0.09 * (L >= 3 ? 1.5 : 1), 0); if (t % 2) c.ghost(8); }   /* 先斬、再往後跳開 */
        if (t === s) { sweep(c, V3() ? { a0: -2.5, a1: 1.0, r: 1.6, sq: 0.34, cy: 0.42 } : { a0: -2.4, a1: 1.0, r: 1.6, sq: 0.5 }); hitS(c, { r: 1.7, m: 1.0 }); }   /* v3：刀光降到腰高 */
        if (L >= 5 && t === s + 10) { FX('ng_D1', H.x + c.f * 0.2 * k, H.y - 0.04 * k, { f: c.f, life: 460, s: 0.62, sy: 0.75, sx0: 0.35, sx1: 1.25, ax: 0, mode: 'lighter', a: 0.9, ink: 0.5 }); c.hit({ shape: 'line', len: 2.6, w: 0.45, m: 0.8, lv: 'mid', kind: 'cut' }); } },
      wide_leaf(c, t) { swap(c, 'sweep'); const s = S0(c), L = lv(), R = 1.9 * (L >= 3 ? 1.3 : 1);
        if (t === s) { sweep(c, { a0: -2.8, a1: 1.1, r: R * 0.95, sq: 0.32, dur: 6 }); hitS(c, { r: R, arc: 2.9, m: 1.2, kb: L >= 5 ? 2.4 : 0 }); NF.dust(H.x + c.f * 0.8 * c.hh, H.y, c.hh, 0.7); } },
      fan_sweep(c, t) { const s = S0(c), L = lv(), n = L >= 3 ? 3 : 2; if (t === 1) c.a.T = Math.max(c.a.T, s + (n - 1) * 7 + 8);
        for (let i = 0; i < n; i++) if (t === s + i * 7) { const last = i === n - 1; sweep(c, i % 2 ? { a0: 1.0, a1: -2.4, r: 1.7, sq: 0.45 } : { a0: -2.4, a1: 1.0, r: 1.7, sq: 0.45 }); const hs = hitS(c, { r: 1.8, m: 0.8, lv: last ? 'heavy' : 'mid' }); if (last && L >= 5) for (const e of hs) NF.fly(e, 1.0, 2.6, c.f); } },
      around_diagonal(c, t) { swap(c, 'multi'); const s = S0(c), L = lv(), R = 1.6 * (L >= 3 ? 1.3 : 1); if (t === 1 && L >= 5) c.a.T = Math.max(c.a.T, s + 12);
        const go = () => { sweep(c, { a0: PI, a1: -PI * 1.02, r: R * 0.92, sq: 0.55, rot: -0.3, dur: 7, trail: 3.6 }); c.hit({ shape: 'circle', r: R, m: 1.0, lv: 'heavy', kind: 'cut' }); shake(2); };
        if (t === s) go(); if (L >= 5 && t === s + 10) go(); },
      reverse_leaf(c, t) { const s = S0(c), L = lv(), m = c.a.mvx; if (t === 1 && L >= 5) c.a.T = Math.max(c.a.T, s + 18);
        if (t === s) { sweep(c, { a0: 1.0, a1: -1.6, r: 1.7, sq: 0.9, rot: -0.2 }); m.up = hitS(c, { r: 1.8, arc: 2.0, m: 1.1 }); for (const e of m.up) KT.lift(e, L >= 3 ? 1.5 : 1.0); FX('ng_E3', H.x + c.f * 1.0 * c.hh, H.y - 0.7 * c.hh, { life: 400, s: 0.4, mode: 'lighter', a: 0.9, ink: 0.4 }); }
        if (L >= 5 && t === s + 14 && m.up) { sweep(c, { a0: -1.9, a1: 1.1, r: 1.7, sq: 0.95, w: 0.5 }); stop(6); shake(5); for (const e of m.up) if (alive(e)) { e.lzv = -Math.abs(e.lzv || 0) - 26; G.hitN(c.a, () => G.damageOni(e, 0.9 * c.mul, true, false)); c.later(4, () => NF.dust(e.x, e.y, K(e.y), 0.7)); } } },
      low_leaf(c, t) { const s = S0(c), L = lv(), k = c.hh, len = 2.0 * (L >= 3 ? 1.5 : 1);
        if (t === s) { sweep(c, { a0: -2.8, a1: 0.85, r: 1.5, sq: 0.22, cy: 0.25 }); FX('ng_D1', H.x + c.f * 0.15 * k, H.y - 0.04 * k, { f: c.f, life: 460, s: 0.62 * len / 2, sy: 0.75, sx0: 0.35, sx1: 1.25, ax: 0, mode: 'lighter', a: 0.9, ink: 0.55 }); FX('ng_D2', H.x + c.f * 0.9 * k, H.y - 0.08 * k, { f: c.f, t: -40, life: 600, s: 0.5, grow: 0.4, rise: 8, mode: 'source-over', col: '#b5a27c', a: 0.5, ink: 0 });
          for (const e of c.hit({ shape: 'line', len, w: 0.42, m: 1.2, slow: 40, lv: 'mid', kind: 'cut' }) || []) if (L >= 5) { e.stun = Math.max(e.stun || 0, 70); KT.lift(e, 0.25); KT.tag && KT.tag(e, '倒地', '#c8f0dc'); } } },
      reverse_whirl(c, t) { swap(c, 'sweep'); const s = S0(c), L = lv(), m = c.a.mvx, R = 1.7 * (L >= 3 ? 1.3 : 1), k = c.hh;
        if (t === 1) { m.f0 = H.face; if (L >= 5) c.a.T = Math.max(c.a.T, s + 12); if (!V3()) FX('ng_B2', H.x, H.y - 0.05 * k, { life: 560, s: 0.62 * R / 1.7, sy: 0.55, grow: 0.25, mode: 'lighter', a: 0.85, ink: 0.45, spin: 0.02 }); }
        if (t > 1 && t < s && t % 3 === 0) { H.face = -H.face; c.a.face0 = H.face; }
        const go = mm => { H.face = m.f0; c.a.face0 = m.f0; sweep(c, { a0: PI, a1: -PI * 1.02, r: R * 0.92, sq: 0.38, dur: 7, life: 20, trail: 3.8 }); c.hit({ shape: 'circle', r: R, m: mm, lv: 'heavy', kind: 'cut' }); if (!V3()) FX('ng_B3', H.x, H.y - 0.5 * k, { life: 460, s: 0.5 * R / 1.7, grow: 0.5, mode: 'lighter', a: 0.8, ink: 0.4, spin: -0.02 }); NF.dust(H.x, H.y, k, R / 1.4); shake(3); };
        if (t === s) go(1.4); if (L >= 5 && t === s + 10) go(1.0); },
      sinking_leaf(c, t) { const s = S0(c), L = lv(), k = c.hh; if (t === 1 && L >= 3) c.a.T = Math.max(c.a.T, s + 10);
        if (t === s) { const x = H.x + c.f * 0.9 * k, y = H.y; sweep(c, { a0: -1.95, a1: 1.15, r: 1.7, sq: 0.95, rot: -0.08, w: 0.5, dur: 4 }); NF.split(x, y, k, 1.2); stop(7); shake(5); c.hit({ shape: 'circle', x, y, r: 1.3, m: 1.6, lv: 'heavy', kind: 'blunt' });
          if (L >= 3) c.later(6, () => { NF.dust(x, y, k, 1.5); NF.chips(x, y, k, 1.2); for (const e of c.hit({ shape: 'circle', x, y, r: 1.9, m: 0.7, lv: 'heavy', kind: 'blunt' }) || []) if (L >= 5) NF.fly(e, 1.1, 2.4, Math.sign(e.x - x) || c.f); shake(4); }); } } };

    /* 立架拒：蓄勢架（不按鍵不移動維持）→ 被打反擊一掃；翼架：短架 → 擋下迴旋一掃 */
    const UD = function (c, t) { const m = c.a.mvx, L = lv(); m.t = t;
      if (!m.mode) { m.mode = 'hold'; const r = unitAct('guard'); if (r) c.a.r = r; if (L >= 3) { G.BUFF.add('dr', 15, 1800); tag('減傷 +15%'); } }
      if (m.mode === 'hold') { const mv = moving(); if (t > 4 && (OTH || (mv && L < 5))) { c.a.T = t; c.a.animMs = undefined; return; }
        c.a.T = t + 12; const nat = (c.a.r && G.ANIM && G.ANIM.dur) ? G.ANIM.dur(c.a.r) : 600; c.a.animMs = Math.min(nat - 1, t * TK);
        if (mv && L >= 5) { const sp = K(H.y) * 0.025, nx = H.x + (IN.mx || 0) * sp, ny = H.y + (IN.my || 0) * sp * 0.6; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } if (Math.abs(IN.mx || 0) > 0.2) { H.face = Math.sign(IN.mx); c.a.face0 = H.face; } } return; }
      if (m.mode === 'ctr') { const u = t - m.c0; c.a.animMs = u * TK; if (u === 8) { sweep(c, { a0: -2.7, a1: 1.05, r: 1.8, sq: 0.36, w: 0.46 }); hitS(c, { r: 1.9, arc: 2.8, m: 1.7, kb: 3.0, stun: 30 }); stop(8); shake(5); } } };
    const UDC = function (c, e) { const m = c.a.mvx; if (m.mode === 'ctr') return; m.mode = 'ctr'; m.c0 = m.t || 1; const r = unitAct('counter'); if (r) c.a.r = r; c.a.T = m.c0 + 30; KT.tag && KT.tag(e, '返', '#c8f0dc'); };
    const WB = function (c, t) { const m = c.a.mvx; if (!m.init) { m.init = 1; c.a.T = Math.max(c.a.T, 54); } if (m.mode === 'ctr') { const u = t - m.c0, L = lv(), R = L >= 3 ? 2.1 : 1.6;
        if (u === 4) { sweep(c, { a0: PI, a1: -PI * 1.02, r: R * 0.92, sq: 0.38, dur: 6, life: 18, trail: 3.6 }); NF.dust(H.x, H.y, c.hh, R / 1.4); for (const e of c.hit({ shape: 'circle', r: R, m: 1.4, lv: 'heavy', kind: 'cut' }) || []) e.kb = Math.sign(e.x - H.x || c.f) * 2.4 * K(e.y) / 6 / (e.ratio || 1); stop(6); shake(4); } } };
    const WBC = function (c, e) { const m = c.a.mvx; if (m.mode === 'ctr') return; m.mode = 'ctr'; m.c0 = H.t || 1; c.a.T = Math.max(c.a.T, m.c0 + 22); if (lv() >= 5) { const d = G.RPG.d(); if (d) d.qi = Math.min(100, (d.qi || 0) + 10); tag('氣 +10'); } KT.tag && KT.tag(e, '受', '#c8f0dc'); };

    /* 秘傳（不含奧義）：雷改成新刀光直劈、龍捲改成旋渦刀風（秘傳也不帶屬性） */
    const hdOn = () => { const A = H.act; return W.curId() === 'naginata' && A && A.mvx && A.mvx.hd; };
    { const B0 = G.KF.bolt; G.KF.bolt = function (x0, y0, x1, y1) { if (hdOn() && SF.ready()) { const L = Math.hypot(x1 - x0, y1 - y0); SF.stab('ng_C1', x0, y0, 1, L, Math.atan2(y1 - y0, x1 - x0), { big: 1.2, life: 300, noFx: 1 }); FX('ng_E3', x1, y1, { life: 320, s: 0.4, mode: 'lighter', a: 0.9, ink: 0.4 }); return; } return B0.apply(this, arguments); };
      const P0 = G.AFX.play; G.AFX.play = function (u, cl, o) { if (hdOn() && typeof cl === 'string' && cl.indexOf('fx_tornado') === 0 && o && SF.ready()) { const k = K(o.y), n = Math.max(1, Math.round((o.loop || 1) * 2));
          if (SF.v2 && SF.v2()) { SF.vortex({ x: o.x, y: o.y, life: n * 520, R: 1.1 }); NF.dust(o.x, o.y, k, 1.0); return true; }   /* v2：龍捲旋渦改成該屬性粒子 */
          for (let i = 0; i < n; i++) { FX('ng_B3', o.x, o.y - 0.7 * k, { t: -i * 180, life: 520, s: 0.75, grow: 0.35, mode: 'lighter', a: 0.85, ink: 0.45, spin: 0.03 }); FX('ng_B2', o.x, o.y - 0.05 * k, { t: -i * 180, life: 520, s: 0.7, sy: 0.55, grow: 0.3, mode: 'lighter', a: 0.75, ink: 0.4, spin: -0.02 }); } NF.dust(o.x, o.y, k, 1.0); return true; }
        return P0.apply(this, arguments); }; }
    /* ================= r3.604.0：v3 技（嵐／千鳥／燕舞／旋風薙），V3() 開啟時取代 UR ================= */
    const SH3 = { yoko: { a0: -2.6, a1: 1.05, sq: 0.36, cy: 0.55 }, gyaku: { a0: 1.05, a1: -2.6, sq: 0.36, cy: 0.55 }, up: { a0: 1.3, a1: -1.5, sq: 0.85, rot: -0.2, cy: 0.55, w: 0.42 },
      down: { a0: -1.95, a1: 1.15, sq: 0.95, rot: -0.08, w: 0.5, dur: 4 }, kesa: { a0: -2.3, a1: 0.95, sq: 0.6, rot: 0.3, cy: 0.6 } };
    const cut3 = (c, n, o) => sweep(c, Object.assign({ r: 1.75 }, SH3[n], o || {}));
    const ring3 = (c, o) => sweep(c, Object.assign({ a0: PI, a1: -PI * 1.02, r: 1.75, sq: 0.36, cy: 0.5, dur: 7, life: 20, trail: 3.8 }, o || {}));
    const UR3 = {
      /* 嵐：繞著目標敵人一圈，每個位置面向敵人揮一刀（程式控制移動）；Lv1 3 刀、Lv3 4、Lv5 5、Lv7 6、Lv10 8；不挑起 */
      skill_arashi(c, t) { const lv = LVS(c), k = c.hh, m = c.a.mvx, n = lv >= 10 ? 8 : lv >= 7 ? 6 : lv >= 5 ? 5 : lv >= 3 ? 4 : 3, g = 11;
        if (t === 1) { c.a.T = 4 + n * g + 10; let b = null, bd = 1e9; for (const e of G.E) { if (!alive(e) || e.delay > 0) continue; const d = Math.hypot(e.x - H.x, (e.y - H.y) * 2); if (d < 4.2 * k && d < bd) { bd = d; b = e; } }
          m.tg = b; m.cx = b ? b.x : H.x + H.face * 1.3 * k; m.cy = b ? b.y : H.y; m.a0 = Math.atan2((H.y - m.cy) * 2.4, H.x - m.cx); const r = unitAct('sweep'); if (r) c.a.r = r; }
        if (m.tg && alive(m.tg)) { m.cx = m.tg.x; m.cy = m.tg.y; }
        for (let i = 0; i < n; i++) { const t0 = 4 + i * g;
          if (t > t0 - 5 && t <= t0) { const a = m.a0 + i / n * 2 * PI, tx = m.cx + Math.cos(a) * 1.25 * k, ty = m.cy + Math.sin(a) * 0.42 * k, u = 1 / (t0 - t + 1), nx = H.x + (tx - H.x) * u, ny = H.y + (ty - H.y) * u; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } c.ghost(8); c.inv(4); }
          if (t === t0) { H.face = Math.sign(m.cx - H.x) || H.face; c.a.face0 = H.face; const last = i === n - 1; cut3(c, i % 2 ? 'gyaku' : 'yoko', { r: 1.5, dur: 4 }); hitS(c, { r: 1.9, arc: 2.6, m: 0.7, lv: last ? 'heavy' : 'mid' }); if (last) { stop(5); shake(4); } else shake(1); } } },
      /* 千鳥：衝刺中橫斬兩刀 → 停下轉身（維持轉身） → 回頭再斬；Lv3 折返、Lv5 斬痕裂開、Lv7 終點迴旋挑起、Lv10 三次 */
      skill_chidori(c, t) { const lv = LVS(c), k = c.hh, m = c.a.mvx, P = lv >= 10 ? 3 : lv >= 3 ? 2 : 1, per = 26, D = 3.2;
        if (t === 1) { c.a.T = P * per + 18 + (lv >= 7 ? 12 : 0); m.sk = []; }
        for (let p = 0; p < P; p++) { const t0 = 2 + p * per;
          if (t === t0) { m.x0 = H.x; m.sk = []; const r = unitAct('dash_attack'); if (r) c.a.r = r; }
          if (t > t0 && t <= t0 + 8) { c.move(D / 8, 0); c.inv(4); c.ghost(8); for (const e of c.hit({ shape: 'circle', r: 0.8, m: 0.6, lv: 'mid', kind: 'cut', skip: m.sk }) || []) m.sk.push(e); }
          if (t === t0 + 2) cut3(c, 'yoko', { r: 1.45, dur: 3 }); if (t === t0 + 6) cut3(c, 'gyaku', { r: 1.45, dur: 3 });
          if (t === t0 + 12) { H.face = -H.face; c.a.face0 = H.face; c.ghost(10); }   /* 停下轉身 */
          if (t === t0 + 16) { cut3(c, 'yoko'); hitS(c, { r: 1.9, m: 0.9 }); shake(2);
            if (lv >= 5) { const x0 = m.x0, x1 = H.x, y = H.y; for (let i = 0; i < 4; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / 4; FX('ng_E2', x, y - 0.5 * k, { life: 500, s: 0.35, mode: 'lighter', a: 0.9, ink: 0.4 }); c.later(18 + i * 3, () => { FX('ng_E3', x, y - 0.5 * k, { life: 360, s: 0.38, mode: 'lighter', a: 0.95, ink: 0.4 }); c.hit({ shape: 'circle', x, y, r: 0.8, m: 0.5, lv: 'mid', kind: 'cut' }); }); } } } }
        if (lv >= 7 && t === P * per + 6) { const big = lv >= 10 ? 1.3 : 1; ring3(c, { r: 1.6 * big }); for (const e of c.hit({ shape: 'circle', r: 1.8 * big, m: 1.0, lv: 'heavy', kind: 'cut' }) || []) KT.lift(e, 1.2); shake(4); } },
      /* 燕舞：每刀換一種（橫、逆、上撩、下劈、袈裟），一刀一刀往前；Lv5 回氣；Lv10 收尾腰高迴旋挑起 */
      skill_enbu(c, t) { const lv = LVS(c), n = 5 + (lv >= 3 ? 2 : 0) + (lv >= 7 ? 2 : 0), g = 9, SEQ = ['yoko', 'gyaku', 'up', 'down', 'kesa'];
        if (t === 1) c.a.T = 6 + n * g + (lv >= 10 ? 22 : 8);
        if (t < 6 + n * g) c.move(0.035, 0);
        for (let i = 0; i < n; i++) if (t === 6 + i * g) { cut3(c, SEQ[i % 5], { r: 1.6 }); const hs = hitS(c, { r: 1.8, m: 0.55, lv: 'mid' }); if (lv >= 5 && hs.length) { const d = G.RPG.d(); d.qi = Math.min(100, (d.qi || 0) + 1); } shake(1); }
        if (lv >= 10 && t === 6 + n * g + 6) { ring3(c, { r: 1.95 }); for (const e of c.hit({ shape: 'circle', r: 2.4, m: 1.2, lv: 'heavy', kind: 'cut' }) || []) KT.lift(e, 1.4); stop(6); shake(4); } },
      /* 旋風薙：迴旋兩圈（腰高最大；Lv3 加上方一道、Lv5 加下方一道，較小）→ 第二圈擊飛 → 追到敵人前面重劈 */
      skill_senpu(c, t) { const lv = LVS(c), k = c.hh, m = c.a.mvx, R = 1.8 * (lv >= 3 ? 1.3 : 1), tH = 44, n2 = lv >= 7 ? 2 : 1;
        const RG = [{ cy: 0.52, r: 1.85 }].concat(lv >= 3 ? [{ cy: 0.88, r: 1.2 }] : [], lv >= 5 ? [{ cy: 0.3, r: 1.4 }] : []);
        if (t === 1) { c.a.T = tH + n2 * 12 + 14; m.fl = []; m.f0 = c.f; const r = unitAct('sweep'); if (r) c.a.r = r; }
        for (const t0 of [6, 20]) { RG.forEach((g, j) => { if (t === t0 + j * 2) ring3(c, { cy: g.cy, r: g.r * (t0 === 20 ? 1.08 : 1), w: j ? 0.3 : 0.42, solo: j ? 0 : 1 }); });
          if (t === t0 + 2) { const hs = c.hit({ shape: 'circle', r: R, m: 0.8, lv: 'heavy', kind: 'cut' }) || []; if (t0 === 20) for (const e of hs) { NF.fly(e, 1.0, 2.8, Math.sign(e.x - H.x) || c.f); m.fl.push(e); } shake(3); } }
        if (t === 30) { let b = null, bd = 1e9; for (const e of m.fl) if (alive(e)) { const d = Math.abs(e.x - H.x) + ((e.x - H.x) * m.f0 < 0 ? 1e5 : 0); if (d < bd) { bd = d; b = e; } } m.tg = b; if (b) { H.face = Math.sign(b.x - H.x) || H.face; c.a.face0 = H.face; } const r = unitAct('slam'); if (r) c.a.r = r; }
        if (t > 30 && t <= 38 && m.tg) { const e = m.tg, tx = e.x - H.face * 0.9 * k, u = 1 / (39 - t), nx = H.x + (tx - H.x) * u, ny = H.y + (e.y - H.y) * u; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } c.ghost(8); c.inv(4); }
        for (let i = 0; i < n2; i++) if (t === tH + i * 12) { cut3(c, 'down'); const hs = hitS(c, { r: 1.8, arc: 2.2, m: 1.8, stun: lv >= 5 ? 60 : 0 }); stop(8); shake(6);
          if (lv >= 10 && i === n2 - 1) { const x = H.x + H.face * 1.0 * k; boom(x, H.y, k, 1.3); c.hit({ shape: 'circle', x, y: H.y, r: 1.4, m: 1.0, lv: 'heavy', kind: 'blunt' }); } } } };
    const apply = () => { const D = MV2.D.naginata, U = MV2.U.naginata; if (D) { for (const id in RUN) if (D[id] && D[id].run !== RUN[id]) D[id].run = RUN[id];
        const g = D.upright_deny; if (g && g.run !== UD) { g.run = UD; g.counter = UDC; g.kind = 'guard'; } const h = D.wing_brace; if (h && h.run !== WB) { h.run = WB; h.counter = WBC; h.kind = 'guard'; } }
      if (U) for (const id in UR) { const fn = (V3() && UR3[id]) || UR[id]; if (U[id] && U[id].run !== fn) { U[id].run = fn; if (U[id].counter) U[id].counter = null; } } };
    apply(); { const hs1 = G.heroStep; G.heroStep = function () { if (W.curId() === 'naginata') try { apply(); } catch (e) { } return hs1.apply(this, arguments); }; }
  }
  boot();

  /* ---------- 打刀千本櫻：追蹤花瓣畫出來（原本只有判定，看不到花瓣往敵人飛） ---------- */
  function petals() { if (!G.KF || !G.KF.add || !G.PROJ) return setTimeout(petals, 200); const TAU = 6.2832;
    const draw = (ctx, p, now) => { const s = G.SC.depth(p.y), k = G.HERO_H * s, x = p.x, y = p.y - (p.h || k * 0.6); p._tr = p._tr || []; p._tr.push([x, y]); if (p._tr.length > 7) p._tr.shift();
      ctx.save(); ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < p._tr.length; i++) { const [tx, ty] = p._tr[i], a = (i + 1) / p._tr.length; ctx.globalAlpha = 0.4 * a; ctx.fillStyle = '#ffc3d8'; ctx.beginPath(); ctx.arc(tx, ty, k * 0.08 * a, 0, TAU); ctx.fill(); }
      for (let j = 0; j < 9; j++) { const an = now * 0.012 + j * TAU / 9 + (p._sd || (p._sd = Math.random() * 9)), r = k * (0.13 + 0.07 * Math.sin(now * 0.02 + j)), px = x + Math.cos(an) * r, py = y + Math.sin(an) * r * 0.6;
        ctx.save(); ctx.globalAlpha = 0.95; ctx.translate(px, py); ctx.rotate(an * 1.7); ctx.fillStyle = j % 2 ? '#ff9fc0' : '#ffd9e6'; ctx.beginPath(); ctx.ellipse(0, 0, k * 0.07, k * 0.034, 0, 0, TAU); ctx.fill(); ctx.restore(); }
      ctx.restore(); };
    let end = 0; setInterval(() => { if (!G.WPN || G.WPN.curId() !== 'katana' || !G.PROJ.some(p => p.petal)) return; const nw = G.KF.now ? G.KF.now() : 0; if (end > nw + 5) return; end = nw + 40;
      G.KF.add(40, 'o', ctx => { const t = performance.now(); for (const p of G.PROJ) if (p.petal) { try { ctx.save(); draw(ctx, p, t); ctx.restore(); } catch (e) { } } }); }, 120); }
  petals();
})();
