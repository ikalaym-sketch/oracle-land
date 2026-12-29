/* ==========================================================================
 * 神諭之地 重製版 — 309_nag_rework.js
 * Version : r3.863.0  (2026-12-29)　六武器秘傳／奧義／技的特效與運鏡重做；14 張地圖改成分層（遠近縮放、建築不變形）；神社內殿與收容版同步
 * 舊版    : r3.836.0  (2026-12-24)　近戰 48 招重做 31 招（打刀 7、野太刀 7、薙刀 9、槍 8：走位、躍起、翻滾、地裂掀岩、踢擊，每把只留一招反擊）；前一招殘留的火焰、延遲爆裂不再打斷下一招；野太刀火焰跟屬性變色；長虹突貫沿路貫穿的敵人一起炸開；秘傳提示與招式名稱更新
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.633.0  (2026-12-10)　奧義修正：鐵炮百連發說明改寫＋等級越高齊射輪數越多；天地一刀 Lv5 加殘留劍陣、暴擊改 +20%、Lv3 直線斬也 +30%；大颶風 Lv5 兩道龍捲錯開＋屬性粒子；櫻花雨、天穹萬矢光柱加強並帶屬性效果
 * 舊版    : r3.632.0  (2026-12-10)　屬性刀光 v2 正式啟用：火舌／浪／雷紋／雪結晶／落葉、潑墨、各武器尺寸表、長槍槍尖、弓鐵炮命中、秘傳月牙／旋渦／地裂屬性化
 * 舊版    : r3.604.0  (2026-12-09)　薙刀刀光重整：嵐繞敵連斬、旋風薙多層迴旋、連續斬擊一刀一刀、迴旋不在腳下、刀光加長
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
    wide_leaf: '兩大步往前，一步一掃；招式 Lv3 範圍 +30%、Lv5 第二掃擊退',
    fan_sweep: '左右之字走位，連掃三下；招式 Lv3 變四下、Lv5 最後一下把敵人吹飛',
    around_diagonal: '繞著敵人走半圈，長刀一路掃過去；招式 Lv3 範圍 +30%、Lv5 繞滿一圈',
    reverse_leaf: '長柄撐地躍起，把敵人捲上半空；招式 Lv3 挑得更高、Lv5 從空中劈下把敵人砸回地面',
    low_leaf: '壓低貼地滑行，掃出一道貼地的風，敵人緩速；招式 Lv3 射程 +50%、Lv5 打中倒地',
    reverse_whirl: '連轉三圈往前推進，推著敵人走，最後一圈甩飛；招式 Lv3 範圍 +30%、Lv5 多轉一圈',
    sinking_leaf: '高高躍起翻身，帶著長刀砸下來，地面裂開；招式 Lv3 落地震波打四周、Lv5 震波把敵人震飛',
    upright_deny: '長刀撐地，雙腳離地繞著刀踢一圈，落地再補一刀；招式 Lv3 發動時減傷 +15%（30 秒）、Lv5 踢兩圈',
    wing_brace: '側身滑開並架住長柄，剛好擋下攻擊就迴旋一掃推開四周；沒擋到也會掃一刀；招式 Lv3 迴旋範圍更大、Lv5 擋下時回 10 氣力' };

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
    const LVS = c => c.a.mvx.lv || 1, MXX = MV2.mx;
    /* 身體真的轉起來：正面橫掃 → 背身 → 收刀 → 舉刀，左右翻面輪流；q＝轉到第幾圈（小數） */
    const whirl = (c, q, f0) => { const S0 = [['side', 1], ['turn', -1], ['stand', -1], ['back', 1]][Math.floor((q % 1) * 4)]; MXX.pose(c, S0[0]); H.face = f0 * S0[1]; c.body(0.06, 1.03, 0.97); };
    const UR = {
      /* 嵐：迴旋斬吸怪 → 高挑 → 落地裂地炸開（原地，不能移動） */
      skill_arashi(c, t) { const lv = LVS(c), k = c.hh, m = c.a.mvx, R = (lv >= 3 ? 3.4 : 2.6) * k, n = lv >= 5 ? 2 : 1, tE = 12 + n * 16, q = lv >= 10 ? 1.0 : lv >= 7 ? 1.2 : lv >= 5 ? 1 : lv >= 3 ? 1.04 : 0.78;
        if (t === 1) { c.a.T = tE + 26; m.f0 = c.f; }
        if (t < tE - 6 && m.f0) whirl(c, t / 9, m.f0); else if (m.f0) { H.face = m.f0; MXX.beat(c, t, [[tE, 'rise0', 'rise', 'risen', 6]]); }
        if (t < tE) { for (const e of foes(H.x, H.y, R)) { if (Math.hypot(e.x - H.x, e.y - H.y) > 0.7 * k) drag(e, H.x + Math.sign(e.x - H.x || 1) * 0.6 * k, H.y, 0.13); } }
        for (let i = 0; i < n; i++) if (t === 6 + i * 16) { for (let j = 0; j < 3; j++) c.later(j * 4, () => sweep(c, { a0: PI, a1: -PI * 1.02, r: (2.7 + i * 0.3) * (1 - j * 0.24), sq: 0.36, cy: 0.5, w: 0.5, dur: 6, trail: 3.8, solo: 0 })); c.hit({ shape: 'circle', r: 1.7, m: 0.8 * q, lv: 'mid', kind: 'cut' }); shake(3); }   /* 三圈由外往內縮，看得出在吸 */
        if (t === tE) { H.face = m.f0; c.a.face0 = m.f0; const hs = c.hit({ shape: 'circle', r: 1.9, m: 0.9 * q, lv: 'heavy', kind: 'cut', stun: 60 }) || [], up = lv >= 7 ? 2.0 : 1.5, br = lv >= 7 ? 1.5 : 1.1;
          for (const e of hs) KT.lift(e, up); sweep(c, { a0: 1.3, a1: -1.7, sq: 1.05, r: 2.5 + lv * 0.05, w: 0.8, cy: 0.8, dur: 4, hold: 260 }); stop(7); shake(5);
          m.l1 = []; m.l2 = []; onLand(c, hs, e => { const x = e.x, y = e.y, kk = K(y); boom(x, y, kk, br); m.l1.push(...(c.hit({ shape: 'circle', x, y, r: br, m: 1.0 * q, lv: 'heavy', kind: 'blunt', skip: m.l1 }) || []));   /* 敵人被吸在一起落地：每個人只吃一次裂地，不然人越多傷害越離譜 */
            if (lv >= 10) c.later(12, () => { boom(x, y, kk, br * 1.2); m.l2.push(...(c.hit({ shape: 'circle', x, y, r: br * 1.2, m: 0.8 * q, lv: 'heavy', kind: 'blunt', skip: m.l2 }) || [])); }); }, 150); } },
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
        if (t === 1) { c.a.T = 66; m.f0 = c.f; G.VX.dim(LIFE + 26, 0.72); if (MV2.ngClouds) MV2.ngClouds(LIFE + 26); }
        if (t < 40 && m.f0) whirl(c, t / 8, m.f0); else if (m.f0) { H.face = m.f0; MXX.beat(c, t, [[48, 'rise0', 'rise', 'risen', 8]]); }
        [2, 12, 22].forEach((q, i) => { if (t === q) { sweep(c, { a0: PI, a1: -PI * 1.02, r: 1.9 + i * 0.7, cy: 0.35 + i * 0.35, w: 0.5 + i * 0.15, dur: 7, trail: 3.8, solo: 0 }); shake(2 + i); G.KF.use('gale', () => G.KF.leaves(H.x, H.y, 0.5, 12, { sp: 2.4, life: 40, rx: 1.4 })); } });
        if (t === 48) { sweep(c, { a0: 1.3, a1: -1.8, sq: 1.1, r: 3.0, w: 1.1, cy: 1.0, dur: 4, hold: 300 }); shake(6); stop(6); }
        if (t !== 12) return; const P = [];
        for (let j = 0; j < nT; j++) { const p = [H.x + c.f * (1.4 + j * 1.8) * k, H.y + (nT > 1 ? (j ? 0.55 : -0.25) * k : 0)]; P.push(p); WS.N.tornado(0, 0, k, LIFE, sc, 0, { p, grow: V3() ? 1 : 0 }); if (SF.v2 && SF.v2()) SF.vortex({ pos: p, life: LIFE * 16.7, R: sc * 0.7 }); }   /* r3.633.0：兩道龍捲錯開；v2 龍捲帶該屬性粒子 */
        const tgt = j => { const L = G.E.filter(e => alive(e) && !(e.delay > 0)).sort((a, b) => Math.hypot(a.x - P[j][0], a.y - P[j][1]) - Math.hypot(b.x - P[j][0], b.y - P[j][1])); return L[j % Math.max(1, L.length)] || L[0]; };
        for (let i = 1; i <= LIFE; i++) c.later(i, () => { P.forEach((p, j) => { const e = tgt(j); if (e && i < LIFE - 10) { const sp = 0.035; p[0] += (e.x - p[0]) * sp; p[1] += (e.y - p[1]) * sp; }   /* 追敵 */
            for (const q of foes(p[0], p[1], R)) drag(q, p[0] + Math.cos(i * 0.2 + j) * 0.25 * k, p[1] + Math.sin(i * 0.2 + j) * 0.1 * k, 0.16);   /* 強力吸入中心 */
            if (i % 12 === 0) c.hit({ shape: 'circle', x: p[0], y: p[1], r: 1.3, m: 0.35, lv: 'light', kind: 'cut' }); });
          if (i === LIFE) { shake(12); stop(8); for (const p of P) { SF.free({ big: 1, ngs: 'none', x: p[0] - c.f * 1.4 * k, y: p[1], f: c.f, a0: -1.8, a1: 1.0, sq: 1.45, rot: 0, r: 3.3 * sc / 1.4, w: 1.3 * sc / 1.4, cy: 1.6, dur: 4, solo: 0, hold: 380 }); NF.shockDust(p[0], p[1], k, 1.6 * sc); }   /* 最後一刀把龍捲劈開，敵人四散 */ for (const p of P) for (const e of foes(p[0], p[1], R)) { const f = Math.random() < 0.5 ? -1 : 1; NF.fly(e, rnd(1.2, 1.8), rnd(2.4, 3.6), f); e.lzv = (e.lzv || 0); } for (const p of P) c.hit({ shape: 'circle', x: p[0], y: p[1], r: 1.8, m: 0.8, lv: 'heavy', kind: 'cut' }); } }); } };

    /* ================= 招式 ================= */
    const MX = MV2.mx;
    /* 一刀：刀光（ngs＝交接外形）＋判定；空中出刀跟著人的高度 */
    const cut = (c, ngs, o, h) => { sweep(c, Object.assign({ ngs, y: H.y - (H.hop || 0) }, o)); if (G.HIMP) G.HIMP.onSwing(c.a, 0, 'slash'); return h ? hitS(c, h) : []; };
    const petals = (c, n) => { G.KF.mine(() => G.KF.leaves(H.x + c.f * 0.7 * c.hh, H.y, 0.6, n, { sp: 1.8, life: 40, rx: 0.9 })); if (n >= 6 && SF.hasIm('ep_EA9')) FX('ep_EA9', H.x + c.f * 0.9 * c.hh, H.y - 0.6 * c.hh, { f: c.f, life: 620, s: NF.wide('ep_EA9', 1.7 * c.hh, H.y), grow: 0.3, mode: 'source-over', a: 0.85, ink: 0.3 }); };
    const sand = (c, sc) => { const x = H.x + c.f * 0.9 * c.hh; if (SF.hasIm('ep_EA5')) SF.RS('ep_EA5', x, H.y - 0.25 * c.hh, { f: c.f, s: NF.wide('ep_EA5', 1.5 * c.hh * sc, H.y), life: 520, col: '#b5a27c', mode: 'source-over', a: 0.7, ink: 0, grow: 0.3, fi: 0.05 }); NF.dust(x, H.y, c.hh, 0.7 * sc); };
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
      /* 踏浪橫薙：兩大步往前，一步一掃 */
      wide_leaf(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, R = 1.9 * (L >= 3 ? 1.3 : 1), A = 9, B = 21;
        if (t === 1) { MX.len(c, 40, 30); m.g = MX.goal(c, { gap: 0.95, D: 0.85, max: 1.5, X: 3.0, Y: 1.0 }); NF.dust(H.x, H.y, k, 0.8); } if (t === A + 4) m.g = MX.goal(c, { gap: 0.8, D: 0.7, max: 1.1, X: 3.0, Y: 1.0 });
        MX.to(c, t, 1, A - 1, m.g.x, m.g.y); MX.to(c, t, A + 4, B - 1, m.g.x, m.g.y); if (t === A + 4) NF.dust(H.x, H.y, k, 0.8); if ((t < A || t > A + 3 && t < B) && t % 3 === 0) c.ghost(8);
        MX.seg(c, t, [[1, A, 'wide_leaf', 0.05, 0.36], [A, A + 5, 'wide_leaf', 0.44, 0.62], [A + 5, B, 'sweep', 0.12, 0.4], [B, 99, 'sweep', 0.46, 1]]); c.body(t < A ? 0.1 : t < A + 5 ? 0.04 : t < B ? 0.1 : 0);
        if (t === A) { cut(c, 'M04', { a0: -2.8, a1: 1.1, r: R * 0.95, sq: 0.32, dur: 6 }, { r: R, arc: 2.9, m: 1.0, lv: 'mid' }); sand(c, 1); shake(2); }
        if (t === B) { cut(c, 'M03', { a0: 1.1, a1: -2.8, r: R * 0.95, sq: 0.32, dur: 6 }, { r: R, arc: 2.9, m: 1.2, kb: L >= 5 ? 2.4 : 0.4 }); sand(c, 1.2); stop(6); shake(4); } },
      /* 穿花舞：左右之字走位，一步一掃，落葉跟著飛；Lv3 四下、Lv5 最後一下吹飛 */
      fan_sweep(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, n = L >= 3 ? 4 : 3, S = 7, g = 7, E = S + (n - 1) * g;
        if (t === 1) { MX.len(c, E + 15, E + 6); m.y0 = H.y; NF.dust(H.x, H.y, k, 0.6); }
        for (let i = 0; i < n; i++) { const p = S + i * g, last = i === n - 1; if (t === p - 6) { const q = MX.goal(c, { gap: 0.85, D: 0.45, max: 0.75, X: 2.8, Y: 1.4 }); m.tx = q.x; m.ty = MX.okY(H.y, (q.e ? q.e.y : m.y0) + (last ? 0 : i % 2 ? 0.5 : -0.5) * k - H.y); }
          MX.to(c, t, p - 6, p - 1, m.tx, m.ty); if (t === p) { const rv = i % 2; cut(c, ['S01', 'S02', 'S01', 'M03'][i], rv ? { a0: 1.0, a1: -2.4, r: 1.7, sq: 0.42 } : { a0: -2.4, a1: 1.0, r: 1.7, sq: 0.42 }, { r: 1.85, arc: 2.9, m: 0.8, lv: last ? 'heavy' : 'mid' }).forEach(e => { if (last && L >= 5) NF.fly(e, 1.0, 2.6, c.f); }); petals(c, last ? 9 : 5); NF.dust(H.x, H.y, k, 0.6); if (last) { stop(6); shake(4); } } }
        if (t < E && t % 3 === 0) c.ghost(8); const i = Math.max(0, Math.floor((t - S) / g)), q = t < S ? t / S * 0.36 : 0.42 + ((t - S) % g) / g * 0.2; MX.seg(c, t, t < S ? [[1, S, 'fan_sweep', 0.05, 0.36]] : t < E ? [[0, 99, i % 2 ? 'sweep' : 'fan_sweep', q, q]] : [[E, 99, 'fan_sweep', 0.45, 1]]); c.body(t < E ? (i % 2 ? -0.06 : 0.08) : 0); },
      /* 迴翔斬：繞著敵人走半圈，長刀一路掃過去；Lv5 繞滿一圈 */
      around_diagonal(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, N = L >= 5 ? 2 : 1, P = 16, S = 3, E = S + N * P, R = 1.6 * (L >= 3 ? 1.3 : 1);
        if (t === 1) { MX.len(c, E + 15, E + 5); m.f0 = c.f; const e = m.e = MX.tgt(c, 3.0, 1.2, 0.3); m.cx = e ? e.x : H.x + c.f * 1.1 * k; m.cy = e ? e.y : H.y; m.rad = (e ? G.bodyX(e) : 0) + 0.95 * k; m.dir = SC.walkable(m.cx, m.cy + 0.6 * k) ? 1 : -1; NF.dust(H.x, H.y, k, 0.8); }
        if (m.e && alive(m.e)) { m.cx += (m.e.x - m.cx) * 0.3; m.cy += (m.e.y - m.cy) * 0.3; }
        if (t >= S && t <= E) { const q = (t - S) / P, a = PI - q * PI, x = m.cx + m.f0 * Math.cos(a) * m.rad, y = m.cy + m.dir * Math.sin(a) * 0.62 * k, u = t < S + 4 ? 0.45 : 0.9; if (SC.walkable(H.x + (x - H.x) * u, H.y + (y - H.y) * u)) { H.x += (x - H.x) * u; H.y += (y - H.y) * u; } if (t % 2 === 0) { c.ghost(9); NF.dust(H.x, H.y, k, 0.5); } c.turn(Math.sign(m.cx - H.x) || c.f); }
        for (let i = 0; i < N * 2; i++) if (t === S + 4 + i * 8) { cut(c, i % 2 ? 'M03' : 'M01', i % 2 ? { a0: 1.1, a1: -2.8, r: 1.6, sq: 0.34, dur: 5 } : { a0: -2.6, a1: 1.0, r: 1.6, sq: 0.34, dur: 5 }, null); sand(c, 0.8); for (const e of c.hit({ shape: 'circle', x: (H.x + m.cx) / 2, y: (H.y + m.cy) / 2, r: R, m: 0.75, lv: i === N * 2 - 1 ? 'heavy' : 'mid', kind: 'cut' }) || []) NF.sparks(e.x, e.y - 0.4 * k, k, 2, 4); shake(2); }
        if (t === E + 1) { const e = m.e; if (alive(e)) MX.face(c, e); NF.dust(H.x, H.y, k, 0.8); } MX.seg(c, t, [[1, S + 4, 'around_diagonal', 0.05, 0.36], [S + 4, E, 'around_diagonal', 0.42, 0.7], [E, 99, 'around_diagonal', 0.72, 1]]); c.body(t < E ? 0.1 : 0); },
      /* 撩天翼：長柄撐地躍起，把敵人捲上半空；Lv5 從空中劈下來砸回地面 */
      reverse_leaf(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, U = 8, top = L >= 3 ? 1.5 : 1.2, D = L >= 5 ? 32 : 29;
        if (t === 1) { MX.len(c, D + 9, D + 1); m.g = MX.goal(c, { gap: 0.75, D: 0.6, max: 1.3, X: 2.6, Y: 0.9 }); }
        MX.to(c, t, 1, U - 2, m.g.x, m.g.y); MX.jump(c, t, U, D, top); if (t > U && t < D && t % 4 === 0) c.ghost(12);
        MX.seg(c, t, [[1, U, 'reverse_leaf', 0.05, 0.36], [U, U + 8, 'reverse_leaf', 0.42, 0.7], [U + 8, D - 9, 'air', 0.2, 0.6], [D - 9, D, L >= 5 ? 'sinking_leaf' : 'fall', L >= 5 ? 0.15 : 0.2, L >= 5 ? 0.5 : 0.5], [D, 99, 'land', 0.1, 1]]); c.body(t < U ? 0.16 : t < U + 10 ? -0.22 : t < D - 6 ? -0.08 : t < D ? 0.12 : 0, 1, t < U ? 0.92 : t >= D && t < D + 5 ? 0.88 : 1);
        if (t === U) { m.up = cut(c, 'M07', { a0: 1.0, a1: -1.6, r: 1.7, sq: 0.9, rot: -0.2 }, { r: 1.85, arc: 2.2, m: 1.1 }); for (const e of m.up) KT.lift(e, L >= 3 ? 2.0 : 1.4); const x = H.x + c.f * 0.95 * k; if (SF.hasIm('ep_WI2')) FX('ep_WI2', x, H.y - 0.85 * k, { life: 620, s: NF.wide('ep_WI2', 1.25 * k, H.y), grow: 0.3, rise: 22, mode: 'lighter', a: 0.9, ink: 0.4 }); NF.shockDust(x, H.y, k, 0.6); petals(c, 7); stop(5); shake(3); }
        if (L >= 5 && t === D - 8) { cut(c, 'A05', { a0: -1.9, a1: 1.1, r: 1.7, sq: 0.95, w: 0.5 }, null); stop(6); shake(5); for (const e of m.up || []) if (alive(e)) { G.hitN(c.a, () => G.damageOni(e, 0.9 * c.mul, true, false)); e.lzv = -Math.abs(e.lzv || 0) - 26; c.later(4, () => { NF.split(e.x, e.y, K(e.y), 0.9); e.stun = Math.max(e.stun || 0, 40); }); } }
        if (t === D) { NF.dust(H.x, H.y, k, 1.0); shake(2); } },
      /* 掠地風：壓低貼地滑行，一刀掃出貼地的風 */
      low_leaf(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 11, len = 2.6 * (L >= 3 ? 1.5 : 1);
        if (t === 1) { MX.len(c, 36, 26); m.g = MX.goal(c, { gap: 0.95, D: 1.4, max: 2.1, X: 3.2, Y: 0.9 }); NF.dust(H.x, H.y, k, 0.9); }
        MX.to(c, t, 2, A + 2, m.g.x, m.g.y); if (t < A + 2) { if (t % 2 === 0) NF.dust(H.x - c.f * 0.3 * k, H.y, k, 0.5); if (t % 3 === 0) c.ghost(9); }
        MX.seg(c, t, [[1, A - 2, 'slide', 0.2, 0.6], [A - 2, A, 'low_leaf', 0.25, 0.36], [A, 99, 'low_leaf', 0.44, 1]]); c.body(t < A + 4 ? 0.1 : 0, 1.03, t < A + 4 ? 0.82 : 1);
        if (t === A) { cut(c, 'M08', { a0: -2.8, a1: 0.85, r: 1.5, sq: 0.22, cy: 0.25 }, null); const y = H.y, x0 = H.x, f = c.f; for (let i = 0; i < Math.round(len / 0.9); i++) c.later(i * 3, () => { const x = x0 + f * (0.5 + i * 0.9) * k; FX('ng_D1', x - f * 0.4 * k, y - 0.04 * k, { f, life: 420, s: 0.55, sy: 0.75, sx0: 0.35, sx1: 1.25, ax: 0, mode: 'lighter', a: 0.9, ink: 0.55 }); if (SF.hasIm('ep_EA5')) SF.RS('ep_EA5', x, y - 0.3 * k, { f, s: NF.wide('ep_EA5', 1.5 * k, y), life: 460, col: '#b5a27c', mode: 'source-over', a: 0.75, ink: 0, grow: 0.3, fi: 0.05 }); }); petals(c, 6);
          for (const e of c.hit({ shape: 'line', len, w: 0.6, m: 1.2, slow: 40, lv: 'mid', kind: 'cut' }) || []) if (L >= 5) { e.stun = Math.max(e.stun || 0, 70); KT.lift(e, 0.25); KT.tag && KT.tag(e, '倒地', '#c8f0dc'); } stop(5); shake(3); } },
      /* 旋風進：連人帶刀轉三圈往前推進，推著敵人走，最後一圈甩飛；Lv5 多轉一圈 */
      reverse_whirl(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, n = L >= 5 ? 4 : 3, S = 6, g = 8, R = 1.65 * (L >= 3 ? 1.3 : 1), E = S + (n - 1) * g;
        if (t === 1) { MX.len(c, E + 18, E + 7); m.f0 = c.f; NF.dust(H.x, H.y, k, 0.9); } const spin = t >= S - 3 && t < E + 6;
        if (t >= 2 && t < E) { c.a.face0 = m.f0; const e = MX.tgt(c, 2.4, 0.9, 0.2), far = e ? (e.x - H.x) * m.f0 / k - G.bodyX(e) / k : 9; c.move(far > 0.6 ? 0.1 : 0.05, 0); if (e) MX.lane(c, t, t, t + 8, e.y); }
        if (spin && t % 3 === 0) { m.sf = -(m.sf || m.f0); H.face = m.sf; } if (t === E + 6) c.turn(m.f0); if (t % 8 === 0 && t < E) NF.dust(H.x, H.y, k, 0.7);
        for (let i = 0; i < n; i++) if (t === S + i * g) { const last = i === n - 1; H.face = m.f0; c.a.face0 = m.f0; cut(c, ['M09', 'A06', 'M06', 'M09'][last ? 0 : i], { a0: PI, a1: -PI * 1.02, r: L >= 3 ? 1.5 : 1.3, sq: 0.38, dur: 6, life: 9, trail: 3.8 }, null); for (const e of c.hit({ shape: 'circle', r: R, m: last ? 1.2 : 0.65, lv: last ? 'heavy' : 'mid', kind: 'cut' }) || []) { if (last) NF.fly(e, 1.1, 2.8, (e.x - H.x) * m.f0 > -0.3 * k ? m.f0 : -m.f0); else if (!e.boss && !e.bb) { const nx = e.x + m.f0 * 0.4 * k; if (SC.walkable(nx, e.y)) e.x = nx; } } NF.shockDust(H.x, H.y, k, last ? 0.9 : 0.55); petals(c, 4); stop(last ? 7 : 2); shake(last ? 5 : 2); }
        MX.seg(c, t, [[1, S, 'reverse_whirl', 0.05, 0.36], [S, E, 'reverse_whirl', 0.42, 0.55], [E, 99, 'reverse_whirl', 0.46, 1]]); c.body(t < E ? 0.08 : 0); },
      /* 落鳶：高高躍起翻一圈，帶著長刀砸下來 */
      sinking_leaf(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, U = 5, D = 28;
        if (t === 1) { MX.len(c, L >= 3 ? 50 : 44, L >= 3 ? 40 : 35); m.g = MX.goal(c, { gap: 0.75, D: 1.4, max: 2.4, X: 3.2, Y: 1.0 }); NF.dust(H.x, H.y, k, 1.2); if (G.FXREAD && G.FXREAD.landPrev) G.FXREAD.landPrev(m.g.x + c.f * 0.9 * k, m.g.y, D); }
        MX.to(c, t, U, D - 2, m.g.x, m.g.y, 1); MX.jump(c, t, U, D, 1.9); if (t > U && t < D - 4) { c.inv(2); if (t % 3 === 0) c.ghost(12); } const q = MX.cl((t - U - 3) / 15);
        MX.seg(c, t, [[1, U, 'jump_start', 0.1, 0.7], [U, U + 3, 'jump_start', 0.8, 1], [U + 3, D - 5, 'sinking_leaf', 0.08, 0.26], [D - 5, D, 'sinking_leaf', 0.3, 0.42], [D, 99, 'sinking_leaf', 0.48, 1]]); c.body(t < U ? 0 : t < D - 6 ? TAU * q : t < D + 3 ? 0.18 : 0, 1, t < U ? 0.86 : t >= D && t < D + 7 ? 0.86 : 1);
        if (t === D - 2) cut(c, 'A01', { a0: -1.95, a1: 1.15, r: 1.7, sq: 0.95, rot: -0.08, w: 0.5, dur: 4 }, null);
        if (t === D) { const x = H.x + c.f * 0.9 * k, y = H.y; m.p = [x, y]; NF.split(x, y, k, 1.45); NF.shockDust(x, y, k, 1.0); NF.impact(x, y, k, 1.1); petals(c, 8); stop(9); shake(7); c.hit({ shape: 'circle', x, y, r: 1.45, m: 1.7, lv: 'heavy', kind: 'blunt' }); }
        if (L >= 3 && t === D + 6) { const [x, y] = m.p; NF.shockDust(x, y, k, 1.5); NF.chips(x, y, k, 1.3); shake(5); for (const e of c.hit({ shape: 'circle', x, y, r: 2.0, m: 0.7, lv: 'heavy', kind: 'blunt' }) || []) if (L >= 5) NF.fly(e, 1.1, 2.4, Math.sign(e.x - x) || c.f); } },
      /* 燕迴蹴：長刀撐地，雙腳離地繞著刀踢一圈，落地再補一刀；Lv5 踢兩圈 */
      upright_deny(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, N = L >= 5 ? 2 : 1, U = 6, P = 14, D = U + N * P, E = D + 5;
        if (t === 1) { MX.len(c, E + 16, E + 7); m.f0 = c.f; m.g = MX.goal(c, { gap: 0.55, D: 0.7, max: 1.5, X: 2.8, Y: 0.9 }); if (L >= 3) { G.BUFF.add('dr', 15, 1800); tag('減傷 +15%'); } NF.dust(H.x, H.y, k, 0.7); }
        MX.to(c, t, 1, U - 1, m.g.x, m.g.y); if (t === U) { m.px = H.x; m.py = H.y; NF.split(H.x + c.f * 0.2 * k, H.y, k, 0.6); }
        if (t > U && t < D) { const a = (t - U) / P * TAU, x = m.px - m.f0 * Math.sin(a) * 0.38 * k, y = m.py - (1 - Math.cos(a)) * 0.12 * k; MX.put(x, y); H.face = Math.cos(a) >= 0 ? m.f0 : -m.f0; c.hop(0.5 + Math.sin((t - U) / (D - U) * PI) * 0.15); c.body(-1.15 * (H.face === m.f0 ? 1 : 1), 1, 0.96); c.inv(2); if (t % 3 === 0) { c.ghost(11); NF.dust(m.px, m.py, k, 0.5); } } else { if (t === D) { c.hop(0); c.turn(m.f0); NF.dust(H.x, H.y, k, 0.9); } c.body(t < U ? 0.14 : 0, 1, t >= D && t < D + 4 ? 0.88 : 1); }
        for (let i = 0; i < N * 2; i++) if (t === U + 4 + i * 7) { c.a.face0 = m.f0; const f = i % 2 ? -m.f0 : m.f0; NF.bash(m.px + f * 0.8 * k, m.py, k, f, 1.35, 0.6); sweep(c, { ngs: i % 2 ? 'S02' : 'S01', x: m.px, y: m.py - 0.18 * k, f, a0: -2.6, a1: 1.0, r: 1.35, sq: 0.36, w: 0.36, dur: 5 }); if (i % 2 === 0) NF.shockDust(m.px, m.py, k, 0.6); c.hit({ shape: 'circle', x: m.px, y: m.py, r: 1.35, m: 0.6, lv: 'mid', kind: 'blunt', stun: 30 }); stop(3); shake(3); }
        if (t === E) { cut(c, 'M02', { a0: -2.4, a1: 1.0, r: 1.75, sq: 0.45 }, { r: 1.9, arc: 2.8, m: 1.3, kb: 1.6 }); sand(c, 1); stop(6); shake(4); }
        MX.seg(c, t, [[1, U, 'upright_deny', 0.05, 0.35], [U, D, 'slide', 0.3, 0.5], [D, E - 1, 'land', 0.2, 0.7], [E - 1, 99, 'wide_leaf', 0.4, 1]]); } };

for (const id of ['wide_leaf', 'fan_sweep', 'around_diagonal', 'reverse_leaf', 'low_leaf', 'reverse_whirl', 'sinking_leaf', 'upright_deny']) RUN[id] = MX.from1(RUN[id]);   /* 第 1 格才開始動 */
        /* 翼返（唯一反擊）：側身滑開並架住長柄，前 16 格接到攻擊就迴旋掃開；沒接到也會掃一刀 */
    const WB = MX.from1(function (c, t) { const m = c.a.mvx, L = lv(), k = c.hh, R = L >= 3 ? 2.1 : 1.65; m.t = t; if (t === 1) { MX.len(c, 36, 26, 0); m.y1 = MX.okY(H.y, (IN.my < -0.2 ? -1 : IN.my > 0.2 ? 1 : H.y > (SC.y0 + SC.y1) / 2 ? -1 : 1) * 0.45 * k); NF.dust(H.x, H.y, k, 0.6); }
      if (m.ctr) { const u = t - m.c0; MX.seg(c, u, [[0, 5, 'counter', 0.15, 0.4], [5, 99, 'reverse_whirl', 0.44, 1]]); if (u < 9 && u % 3 === 0) { m.sf = -(m.sf || c.f); H.face = m.sf; } if (u === 9) H.face = c.a.face0;
        if (u === 5) { cut(c, 'A03', { a0: PI, a1: -PI * 1.02, r: L >= 3 ? 1.5 : 1.3, sq: 0.38, dur: 6, life: 12, trail: 3.6 }, null); NF.shockDust(H.x, H.y, k, R / 1.6); petals(c, 9); for (const e of c.hit({ shape: 'circle', r: R, m: 2.6, lv: 'heavy', kind: 'cut', stun: 30 }) || []) e.kb = Math.sign(e.x - H.x || c.f) * 2.6 * K(e.y) / 6 / (e.ratio || 1); stop(9); shake(6); } return; }
      if (t === 17) { c.a.kind = 'skill'; H.st = 'skill'; H.guard = false; m.g = MX.goal(c, { gap: 0.9, D: 0.4, max: 1.1, X: 2.8, Y: 1.0 }); } MX.lane(c, t, 1, 8, m.y1); if (t < 9 && t % 3 === 0) c.ghost(9); if (m.g) MX.to(c, t, 17, 20, m.g.x, m.g.y);
      MX.seg(c, t, [[1, 17, 'wing_brace', 0.1, 0.55], [17, 21, 'sweep', 0.2, 0.4], [21, 99, 'sweep', 0.45, 1]]); c.body(t < 17 ? -0.08 : 0); if (t === 21) { cut(c, 'S01', { a0: -2.6, a1: 1.0, r: 1.7, sq: 0.36 }, { r: 1.85, m: 1.4, kb: 1.2 }); sand(c, 0.9); stop(4); shake(3); } });
    const WBC = function (c, e) { const m = c.a.mvx; if (m.ctr || (m.t || 0) > 16) return; m.ctr = 1; m.c0 = m.t || 1; c.a.T = m.c0 + 30; if (c.a.c) c.a.c.cx = [m.c0 + 19, m.c0 + 19]; MX.keep(c, m.c0 + 12); c.inv(22); if (e) c.turn(Math.sign(e.x - H.x) || c.f); if (lv() >= 5) { const d = G.RPG.d(); if (d) d.qi = Math.min(100, (d.qi || 0) + 10); tag('氣力 +10'); } G.KF.mine(() => G.KF.light(H.x, H.y, 1.1, 14, 0.55, 0.6)); KT.tag && KT.tag(e, '擋', '#c8f0dc'); };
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
      /* 千鳥：衝刺中橫斬兩刀 → 停下轉身（維持轉身） → 回頭再斬；Lv3 折返、Lv5 斬痕裂開、Lv7 終點迴旋挑起、Lv10 三次 */
      skill_chidori(c, t) { const lv = LVS(c), k = c.hh, m = c.a.mvx, P = lv >= 10 ? 3 : lv >= 3 ? 2 : 1, per = 26, D = 3.2;
        if (t === 1) { c.a.T = P * per + 18 + (lv >= 7 ? 12 : 0); m.sk = []; }
        for (let p = 0; p < P; p++) { const t0 = 2 + p * per;
          if (t === t0) { m.x0 = H.x; m.sk = []; }
          if (t >= t0 && t < t0 + 10) { MXX.pose(c, 'dash'); c.body(0.14, 1.04, 0.96); } else if (t >= t0 + 10 && t < t0 + per && t < P * per) MXX.beat(c, t, [[t0 + 16, 'back', 'side', 'side', 6]]);
          if (t > t0 && t <= t0 + 8) { c.move(D / 8, [0, 0.045, -0.045][p] || 0); c.inv(4); c.ghost(8); for (const e of c.hit({ shape: 'circle', r: 0.8, m: 0.6, lv: 'mid', kind: 'cut', skip: m.sk }) || []) m.sk.push(e); }
          if (t === t0 + 2) cut3(c, 'yoko', { r: 1.7, dur: 3 }); if (t === t0 + 6) cut3(c, 'gyaku', { r: 1.7, dur: 3 }); if (t === t0 + 9) MXX.trail(c, m.x0 - c.f * 0.4 * k, H.x + c.f * 0.6 * k, H.y, { cy: 0.42 + p * 0.14, hold: 420 });   /* 每次突進留一道長掃痕 */
          if (t === t0 + 12) { H.face = -H.face; c.a.face0 = H.face; c.ghost(10); }   /* 停下轉身 */
          if (t === t0 + 16) { cut3(c, 'yoko', { r: 2.0 + lv * 0.04, w: 0.6 }); hitS(c, { r: 1.9, m: 0.9 }); shake(2);
            if (lv >= 5) { const x0 = m.x0, x1 = H.x, y = H.y; for (let i = 0; i < 4; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / 4; FX('ng_E2', x, y - 0.5 * k, { life: 500, s: 0.35, mode: 'lighter', a: 0.9, ink: 0.4 }); c.later(18 + i * 3, () => { FX('ng_E3', x, y - 0.5 * k, { life: 360, s: 0.38, mode: 'lighter', a: 0.95, ink: 0.4 }); c.hit({ shape: 'circle', x, y, r: 0.8, m: 0.5, lv: 'mid', kind: 'cut' }); }); } } } }
        if (lv >= 7 && t === P * per + 6) { const big = lv >= 10 ? 1.3 : 1; ring3(c, { r: 2.1 * big, w: 0.6 }); for (const e of c.hit({ shape: 'circle', r: 1.8 * big, m: 1.0, lv: 'heavy', kind: 'cut' }) || []) KT.lift(e, 1.2); shake(4); } },
      /* 燕舞：每刀換一種（橫、逆、上撩、下劈、袈裟），一刀一刀往前；Lv5 回氣；Lv10 收尾腰高迴旋挑起 */
      skill_enbu(c, t) { const lv = LVS(c), n = 5 + (lv >= 3 ? 2 : 0) + (lv >= 7 ? 2 : 0), g = 9, SEQ = ['yoko', 'gyaku', 'up', 'down', 'kesa'], BP = { yoko: ['back', 'side', 'side'], gyaku: ['turn', 'stand', 'stand'], up: ['rise0', 'rise', 'risen'], down: ['up', 'cut', 'low'], kesa: ['up', 'cut', 'low'] }, m = c.a.mvx;
        if (t === 1) { m.bt = []; for (let i = 0; i < n; i++) m.bt.push([6 + i * g].concat(BP[SEQ[i % 5]], 4)); if (lv >= 10) m.bt.push([6 + n * g + 6, 'back', 'side', 'side', 6]); } MXX.beat(c, t, m.bt);
        if (t === 1) c.a.T = 6 + n * g + (lv >= 10 ? 22 : 8);
        if (t < 6 + n * g) c.move(0.035, 0);
        for (let i = 0; i < n; i++) if (t === 6 + i * g) { cut3(c, SEQ[i % 5], { r: 1.55 + 0.75 * i / Math.max(1, n - 1), w: 0.42 + 0.3 * i / Math.max(1, n - 1) }); const hs = hitS(c, { r: 1.8, m: 0.55, lv: 'mid' }); if (lv >= 5 && hs.length) { const d = G.RPG.d(); d.qi = Math.min(100, (d.qi || 0) + 1); } shake(1); }
        if (lv >= 10 && t === 6 + n * g + 6) { ring3(c, { r: 2.7, w: 0.8 }); sweep(c, { a0: 1.3, a1: -1.7, sq: 1.05, r: 2.4, w: 0.7, cy: 0.8, solo: 0 }); for (const e of c.hit({ shape: 'circle', r: 2.4, m: 1.2, lv: 'heavy', kind: 'cut' }) || []) KT.lift(e, 1.4); stop(6); shake(4); } },
      /* 旋風薙：迴旋兩圈（腰高最大；Lv3 加上方一道、Lv5 加下方一道，較小）→ 第二圈擊飛 → 追到敵人前面重劈 */
      skill_senpu(c, t) { const lv = LVS(c), k = c.hh, m = c.a.mvx, R = 1.8 * (lv >= 3 ? 1.3 : 1), tH = 44, n2 = lv >= 7 ? 2 : 1;
        const RG = [{ cy: 0.52, r: 1.85 }].concat(lv >= 3 ? [{ cy: 0.88, r: 1.2 }] : [], lv >= 5 ? [{ cy: 0.3, r: 1.4 }] : []);
        if (t === 1) { c.a.T = tH + n2 * 12 + 14; m.fl = []; m.f0 = c.f; m.bt = [[tH, 'jup', 'cut', 'low', 13]]; if (n2 > 1) m.bt.push([tH + 12, 'up', 'cut', 'low', 8]); }
        if (t < 30 && m.f0) whirl(c, t / 9, m.f0); else if (t >= 30) MXX.beat(c, t, m.bt); MXX.jump(c, t, 31, tH, 0.8);
        for (const t0 of [6, 20]) { RG.forEach((g, j) => { if (t === t0 + j * 2) ring3(c, { cy: g.cy, r: g.r * (t0 === 20 ? 1.08 : 1), w: j ? 0.3 : 0.42, solo: j ? 0 : 1 }); });
          if (t === t0 + 2) { const hs = c.hit({ shape: 'circle', r: R, m: 0.8, lv: 'heavy', kind: 'cut' }) || []; if (t0 === 20) for (const e of hs) { NF.fly(e, 1.0, 2.8, Math.sign(e.x - H.x) || c.f); m.fl.push(e); } shake(3); } }
        if (t === 30) { let b = null, bd = 1e9; for (const e of m.fl) if (alive(e)) { const d = Math.abs(e.x - H.x) + ((e.x - H.x) * m.f0 < 0 ? 1e5 : 0); if (d < bd) { bd = d; b = e; } } m.tg = b; H.face = m.f0; if (b) H.face = Math.sign(b.x - H.x) || H.face; c.a.face0 = H.face; }
        if (t > 30 && t <= 38 && m.tg) { const e = m.tg, tx = e.x - H.face * 0.9 * k, u = 1 / (39 - t), nx = H.x + (tx - H.x) * u, ny = H.y + (e.y - H.y) * u; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } c.ghost(8); c.inv(4); }
        for (let i = 0; i < n2; i++) if (t === tH + i * 12) { cut3(c, 'down', { a0: -2.4, a1: 1.1, r: 2.3 + i * 0.35, w: 0.95 + i * 0.2, sq: 1, cy: 0.7, hold: 260 }); const hs = hitS(c, { r: 1.8, arc: 2.2, m: 1.8, stun: lv >= 5 ? 60 : 0 }); stop(8); shake(6);
          if (lv >= 10 && i === n2 - 1) { const x = H.x + H.face * 1.0 * k; boom(x, H.y, k, 1.3); c.hit({ shape: 'circle', x, y: H.y, r: 1.4, m: 1.0, lv: 'heavy', kind: 'blunt' }); } } } };
    const apply = () => { const D = MV2.D.naginata, U = MV2.U.naginata; if (D) { for (const id in RUN) if (D[id] && D[id].run !== RUN[id]) D[id].run = RUN[id];
        { const d = D.upright_deny; if (d && (d.counter || d.kind)) { delete d.counter; d.kind = undefined; } }   /* 燕迴蹴已改成攻擊招，不留架勢 */
        const h = D.wing_brace; if (h && h.run !== WB) { h.run = WB; h.counter = WBC; h.kind = 'guard'; } }
      if (U) for (const id in UR) { const fn = (id !== 'skill_arashi' && V3() && UR3[id]) || UR[id];   /* r3.863.0 嵐：改回說明寫的做法（吸進來 → 挑起 → 落地裂開） */ if (U[id] && U[id].run !== fn) { U[id].run = fn; if (U[id].counter) U[id].counter = null; } } };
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
