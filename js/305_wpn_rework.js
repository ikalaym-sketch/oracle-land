/* ==========================================================================
 * 神諭之地 — 305_wpn_rework.js
 * 版本    : r3.891.0  (2027-01-02)　擊飛倒地與擊退煙塵；新招改成聚氣、重招改成停頓，地上紅框拿掉；修妖怪排隊不出手
 * 舊版    : r3.890.0  (2027-01-02)　妖怪在空中用受擊動作並傾斜、連段最後一下把空中的妖怪往後打飛、奧丁大廳與天京新居民三位、地圖障礙物試玩（測試頁開關）
 * 舊版    : r3.884.0  (2027-01-01)　新居民、兩座橋分層、夥伴轉向一條規則、劇情排同一條隊、新台詞、舊圖移到備用分支
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 六把武器招式重做
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           2790　298_ndheavy
 *           2850　305_kat_rework
 *           2860　306_nod_rework
 *           2870　307_yari_rework
 *           2880　308_kat_lv
 *           2890　309_nag_rework
 *           2900　310_yumi_rework
 * ========================================================================== */

/* ■ 298_ndheavy
 * 說明    : 只在拿野太刀、出招式（12 招）、技、特技時生效；普攻、秘傳、奧義不動。
 *           ・範圍：判定半徑／長度 ×1.25（VX.area 只有主角招式的 c.hit 會呼叫）。
 *           ・擊退／擊飛：依招式表 KB（kb＝往外推、up＝打上天，單位＝身高），命中後當格套上。
 *           ・暴力感：每次命中（一招每段一次）加長停頓、震畫面、命中點地裂＋揚塵＋碎石＋火星。
 *           ・刀光：走 168 的招式刀光（msmear）時半徑 ×1.3、刀身 ×1.4，一律用重斬月牙（nd_slash2）＋地面竄火。
 *           ・退峰：落地多一圈震波（0.6 倍）。
 * 依賴    : 76_vfx（VX.area／s2／debris2／spark）、110_katana_hiden（G.KT.lift）、111_katana_fx（G.KF）、168_wfx（G.WFX.msmear）、13_weapons
 */
G.MOD(2790, '298_ndheavy', (function () {
  'use strict';
  const H = G.H, HH = G.FN.hh, S = G.FN.depth;
  const RK = 1.25, VK = { r: 1.3, w: 1.4 };
  /* 招式名（招式＝動作名，技／特技＝技能 id）→ kb 往外推、up 擊飛高度、hs 停頓、sh 震動 */
  const KB = G.DATA['298_ndheavy'].KB;
  const DEF = { hs: 7, sh: 3 };
  const on = () => { const A = H.act; return G.WPN.curId() === 'nodachi' && A && A.mvx && !A.mvx.norm && !A.mvx.hiden && A.kind !== 'ult' ? A : null; };
  const keyOf = A => (A.sk && KB[A.sk.id] ? A.sk.id : A.name);
  const lift = (e, h) => { if (G.KT && G.KT.lift) G.KT.lift(e, h); };
  /* 命中點：地裂＋揚塵＋碎石＋火星（一段一次） */
  function boom(x, y, big) { const VX = G.VX;
    try { VX.s2('fx_crack_' + (big ? 'l' : 'm'), { x, y, k: big ? 1.0 : 0.85, sy: 0.5, l: 'g', life: 40, a: 0.9 });
      VX.s2('fx_dust', { x, y, k: big ? 1.3 : 1.0, sy: 0.6, life: 22, a: 0.8 });
      if (VX.debris2) VX.debris2({ x, y, n: big ? 7 : 4, spd: big ? 1.2 : 0.9 });
      VX.spark({ x, y, z: 0.4 * HH() * S(y), n: big ? 14 : 8, spd: big ? 7 : 5, col: '255,190,110' });
      if (G.KF && G.KF.use && G.KF.puff) G.KF.use('ember', () => G.KF.puff(x, y, big ? 1.1 : 0.8)); } catch (x) { console.warn('ndheavy fx', x); } }
  const FOLLOW = { advancing_weight: ['back_turn', 'sinking_charge'], low_ridge: ['advancing_weight'], planted_break: ['dragging_line'] };   /* r3.714.0：配方下一手是回身／沉蓄時，推進先別把人推走（單發照舊推遠） */
  function heavy(A, hits) { const k = keyOf(A), P = KB[k] || DEF, f = A.face0 || H.face;
    let km = 1; try { if (FOLLOW[k] && A.chainK !== undefined && G.WPN.chain) { const nx = (G.WPN.chain(A.chainK) || [])[(A.seg || 0) + 1]; if (FOLLOW[k].includes(nx)) km = 0.15; } } catch (x) {}
    for (const e of hits) { if (!e || e.st === 'dead') continue; const r = e.ratio || 1, big = e.boss || e.bb || r >= 2.2;
      if (P.kb && !big) { const v = f * P.kb * km * HH() * S(e.y) / 6 / r; if (Math.abs(v) > Math.abs(e.kb || 0)) e.kb = v; }
      if (P.up && !big) lift(e, P.up); }
    const seg = A._ndSeg = (A._ndSeg || 0) + 1; if (seg > 6) return;   /* 多段招式：震動、地裂最多 6 次 */
    G.hitstop = Math.max(G.hitstop || 0, P.hs || 7); G.SC.shake = Math.max(G.SC.shake || 0, P.sh || 3);
    let sx = 0, sy = 0; for (const e of hits) { sx += e.x; sy += e.y; } boom(sx / hits.length, sy / hits.length, (P.sh || 3) >= 4); }
  /* ---------- 範圍 ×1.25＋命中後套擊退／擊飛 ---------- */
  (function hkA(n) { n = n || 0; const VX = G.VX; if (!VX || !VX.area || !G.WFX) { if (n < 300) setTimeout(() => hkA(n + 1), 60); return; }
    const a0 = VX.area; VX.area = function (o) { const A = on(); if (!A || !o || o._nd) return a0.apply(this, arguments);
      const q = Object.assign({}, o, { _nd: 1 }); if (q.r) q.r *= RK; else if (q.shape !== 'line') q.r = 1.2 * RK; if (q.len) q.len *= RK; if (q.w) q.w *= 1.1;
      const hits = a0.call(this, q); if (hits && hits.length) Promise.resolve().then(() => { try { heavy(A, hits); } catch (x) { console.warn('ndheavy', x); } });   /* c.hit 算完傷害、原本的擊退之後再套 */
      return hits; };
    /* 退峰：落地震波 */
    const tk = () => { const A = on(); if (!A || A.name !== 'retreat_peak' || A._ndQ) return; if ((H.hop || 0) > 1) { A._ndUp = 1; return; } if (A._ndUp) { A._ndQ = 1; const x = H.x, y = H.y, m = (A.mvx.mul || 1) * 0.6;
        const hs = a0.call(VX, { shape: 'circle', x, y, r: 1.3 * RK, face: H.face, _nd: 1 }); for (const e of hs) G.damageOni(e, m, true, false);
        boom(x, y, true); for (const e of hs) { if (e.st !== 'dead' && !e.boss && !e.bb) { e.kb = Math.sign(e.x - x || H.face) * 1.4 * HH() * S(e.y) / 6 / (e.ratio || 1); lift(e, 0.4); } } } };
    const fs0 = G.fxStep; if (fs0) G.fxStep = function () { const r = fs0.apply(this, arguments); try { tk(); } catch (x) {} return r; };
    /* ---------- 刀光：放大、改重斬 ---------- */
    const W = G.WFX, ms0 = W.msmear; W.msmear = function (o) { if (on() && o) o = Object.assign({}, o, { r: (o.r || 1.2) * VK.r, w: (o.w || 0.32) * VK.w, heavy: 1 }); return ms0.call(this, o); }; })();
  G.NDHEAVY = { KB, RK, VK };
}));

/* ■ 305_kat_rework
 * 依賴    : 13_weapons（G.WPN.LIST／BY／slots／lv）、170_wskill（說明寫回在前）
 */
G.MOD(2850, '305_kat_rework', (function () {
  'use strict';
(function () {
  const DROP = new Set(['special_breath', 'special_home', 'special_return', 'special_tide']);
  const MVD = { step_cut: '踏步突進橫斬，拉近距離；招式 Lv3 反手再橫斬一刀、Lv5 突進距離 +50%', diagonal_lane: '沿斜線移動到位後橫斬，大幅擊退（推搖桿上下決定方向）；招式 Lv3 斬完退回原位、Lv5 擊退更遠' };   /* r3.527.0：升級效果在 308 */
  const D10 = { sakura: '範圍 +20%，多一段迴旋斬', sakuramai: '範圍 +20%，多斬一次' };
  function boot() { const W = G.WPN; if (!W || !W.BY || !W.BY.katana || !W.LIST || !W.slots) return G.WAIT(boot, 50);
    const clean = () => { const L = W.LIST.find(x => x.id === 'katana'), B = W.BY.katana;
      for (const o of [L, B]) if (o && o.sk && o.sk.some(s => DROP.has(s.id))) o.sk = o.sk.filter(s => !DROP.has(s.id));
      if (B && B.SK) for (const id of DROP) delete B.SK[id];
      for (const o of [L, B]) if (o && o.sk) for (const s of o.sk) if (D10[s.id] && s.d10 !== D10[s.id]) s.d10 = D10[s.id]
      const MD = G.MV2 && G.MV2.D && G.MV2.D.katana; for (const id in MVD) { if (MD && MD[id] && MD[id].d !== MVD[id]) MD[id].d = MVD[id]; if (B && B.mv) for (const m of B.mv) if (m.id === id && m.d !== MVD[id]) m.d = MVD[id]; } };
    clean(); setInterval(clean, 2000);   /* 170 會定時寫回說明，這裡跟著補 */
    const s0 = W.slots; W.slots = function () { const sl = s0.apply(this, arguments);
      try { if (sl && W.curId() === 'katana') for (const k of ['A', 'B']) if (sl[k] && DROP.has(sl[k])) { sl[k] = null; const B = W.BY.katana, nx = B.sk.find(s => s.t === '技' && W.lv(s.id) >= 1 && s.id !== sl.A && s.id !== sl.B); if (nx) sl[k] = nx.id; if (G.SAVE && G.SAVE.markDirty) G.SAVE.markDirty(); } } catch (e) { console.warn('katrw', e); }
      return sl; }; }
  boot();
})();
/* ---------- r3.522.0 招式重做：踏步引刃（橫斬，Lv3 兩刀）、斜線截路（沿路線移動→橫斬大擊退，Lv3 打完退回原位、Lv5 擊退更遠）、
 *            低探（從腳前貼地放出斬風波）、回身分月（左右翻轉轉身＋雙重旋轉氣流） ---------- */
(function () {
  function boot() { const MV2 = G.MV2, KT = G.KT; if (!MV2 || !MV2.D || !MV2.D.katana || !KT || !KT.ST || !G.KF || !G.KF.smear) return G.WAIT(boot, 60);
    const D = MV2.D.katana, H = G.H, SC = G.SC, lv = () => (G.WPN.mvLv ? G.WPN.mvLv() : 1);
    const sw = (c, o) => { const O = Object.assign({ r: 1.3, w: 0.34, sq: 0.32, sw: 4, life: 13, a0: -2.6, a1: 1.0, trail: 2.4, hf: 0, lv: 'mid', arc: 2.6 }, o);   /* 橫斬：扁平大弧＋判定 */
      if (O.kt && KT.on && KT.on()) KT.kts(O.kt, H.x, H.y, O.ktf || c.f); else G.KF.smear({ x: H.x, y: H.y, cy: 0.55, f: c.f, r: O.r, sq: O.sq, rot: O.rot || 0, a0: O.a0, a1: O.a1, w: O.w * 1.2, dur: Math.max(3, O.sw), life: O.life + 4, trail: O.trail, tier: O.lv === 'heavy' ? 1 : 0, lit: 1 });   /* r3.738.0：o.kt＝打刀交接元件 */
      c.slash(Object.assign({}, O, { life: 0, shat: 0, m: 0 }));
      const hs = O.m ? (c.hit({ shape: O.shape || 'sector', r: O.hr || (O.r || 1.2) + 0.2, arc: O.arc || 2.2, m: O.m, lv: O.lv, kind: O.kind || 'cut', kb: O.kb, stun: O.stun, crit: O.crit }) || []) : []; if (KT.ktFH) KT.ktFH(c, hs, O.kfh); return hs; };
    const walk = (x, y) => SC.walkable(x, y);
    if (D.step_cut) D.step_cut.run = function (c, t) { const s = KT.ST(c), two = lv() >= 3; if (t === 1 && two) c.a.T = Math.max(c.a.T, s + 12);
      if (t >= 1 && t < s) { c.move(1.2 / (s - 1), 0); if (t % 2) c.ghost(10); }
      if (t === s) sw(c, { a0: -2.6, a1: 1.0, m: 1.7, kb: 1.0, kt: 'M01' });
      if (two && t === s + 4) sw(c, { a0: 1.0, a1: -2.6, rot: 0.08, m: 1.1, kb: 1.2, kt: 'M02' }); };   /* Lv3：反手再橫斬一刀 */
    if (D.diagonal_lane) D.diagonal_lane.run = function (c, t) { const s = KT.ST(c), m = c.a.mvx, L = lv();
      if (t === 1) { const k = c.hh; m.p0 = [H.x, H.y]; m.dy = (G.IN.my || 0) > 0.2 ? 1 : (G.IN.my || 0) < -0.2 ? -1 : (H.y > (SC.y0 + SC.y1) / 2 ? -1 : 1); if (L >= 3) c.a.T = Math.max(c.a.T, s + 16);
        let e = null, bd = 1e9; for (const q of G.E) { if (q.st === 'dead' || q.delay > 0) continue; const dx = (q.x - H.x) * c.f, d = Math.hypot(q.x - H.x, (q.y - H.y) * 1.5); if (dx > 0 && d < 2.8 * k && d < bd) { bd = d; e = q; } }
        m.tx = e ? e.x - c.f * 0.8 * k : H.x + c.f * 1.3 * k; m.ty = e ? e.y + m.dy * 0.12 * k : H.y + m.dy * 0.45 * k; }   /* 斜線停在最近敵人的斬擊距離 */
      if (t >= 2 && t < s) { const u = 1 / (s - t), nx = H.x + (m.tx - H.x) * u, ny = H.y + (m.ty - H.y) * u; if (walk(nx, ny)) { H.x = nx; H.y = ny; } if (t % 2) c.ghost(8); }   /* 沿斜線移動（不打人） */
      if (t === s) { sw(c, { a0: -2.7, a1: 1.05, r: 1.45, m: 1.8, kb: L >= 5 ? 4.2 : 2.8, lv: 'heavy', kt: 'A01', kfh: [[6, 'F07']] }); KT.dust && KT.dust(H.x + c.f * 0.6 * c.hh, H.y, 0.5, 8, 1.2); G.SC.shake = Math.max(G.SC.shake || 0, 3); }   /* 到位後橫斬＋大擊退 */
      if (L >= 3 && t > s + 3 && t <= s + 13) { const [x0, y0] = m.p0, u = 1 / (s + 14 - t), nx = H.x + (x0 - H.x) * u, ny = H.y + (y0 - H.y) * u; if (walk(nx, ny)) { H.x = nx; H.y = ny; } if (t % 2) c.ghost(8); } };   /* Lv3：退回原位 */
  }
  boot();
})();
}));

/* ■ 306_nod_rework
 * 依賴    : 304_slashfx（G.SLASHFX）、109_katana（G.KT.ST）、110（G.KT.lift）、298_ndheavy（G.NDHEAVY.KB）、13_weapons、88_rune（G.AFX）、76_vfx
 */
G.MOD(2860, '306_nod_rework', (function () {
  'use strict';
  const rnd = G.FN.rnd, TAU = 6.2832, PI = Math.PI, TK = 1000 / 60;
  const DROP = new Set(['special_backline', 'special_break', 'special_drawline', 'special_leave']);
  const MVD = G.DATA['306_nod_rework'].MVD;
  /* 擊退（kb）表：298 命中後套用；野太刀整體加大。震飛另外處理（這裡不放 up） */
  const KB = { advancing_weight: { kb: 3.4, hs: 8, sh: 4 }, side_path: { kb: 2.2, hs: 6, sh: 3 }, dawn_draw: { kb: 1.4, hs: 8, sh: 4 }, dragging_line: { kb: 1.8, hs: 6, sh: 3 },
    low_ridge: { kb: 0.6, hs: 6, sh: 3 }, back_turn: { kb: 0.3, hs: 6, sh: 4 }, retreat_peak: { kb: 0.4, hs: 7, sh: 3 }, planted_break: { kb: 0.4, hs: 9, sh: 6 },
    falling_ridge: { kb: 1.4, hs: 9, sh: 5 }, sinking_charge: { kb: 3.0, hs: 10, sh: 5 }, long_line: { kb: 0.4, hs: 6, sh: 3 }, opening_brace: { kb: 0.35, hs: 8, sh: 6 } };

  function boot() { const W = G.WPN, MV2 = G.MV2, KT = G.KT, SF = G.SLASHFX, VX = G.VX;
    if (!W || !W.BY || !W.BY.nodachi || !W.LIST || !W.slots || !MV2 || !MV2.D || !MV2.D.nodachi || !KT || !KT.ST || !SF || !SF.free || !G.KF || !G.AFX || !VX || !VX.s2 || !G.NDHEAVY || !W.unit || !G.BUFF) return G.WAIT(boot, 80);
    const H = G.H, SC = G.SC, IN = G.IN, HH = G.FN.hh, S = G.FN.depth, K = G.FN.hhAt, lv = () => (W.mvLv ? W.mvLv() : 1);
    const ndOn = () => { const A = H.act; return W.curId() === 'nodachi' && A && !(A.mvx && A.mvx.norm); };
    const stop = G.FN.hitstop, shake = G.FN.shake;
    const alive = G.FN.alive;

    /* ================= 特效元件 ================= */
    const U = y => SF.uAt(y), sc2s = (img, px, y) => px / Math.max(1, SF.imW(img) * U(y));   /* 想要的寬度（px）→ RS 的 s */
    const F_OUT = '#ff5a18', F_MID = '#ffa040', F_CORE = '#fff0c8';
    /* 火的顏色跟屬性走：無屬性、火＝橙色；水、冰、雷、風＝該屬性顏色的火 */
    const FC = { water: ['#1d5fe0', '#4fb8ff', '#d8f6ff', '#9fe4ff'], ice: ['#2f8fe8', '#86d2ff', '#e8f7ff', '#c4ecff'], thunder: ['#5a2cf0', '#9a78ff', '#dccfff', '#c9b4ff'], wind: ['#1f9e3c', '#74dc6c', '#dcfad4', '#b4f0a6'] }, FC0 = [F_OUT, F_MID, F_CORE, '#ffd08a'], fcol = () => FC[SF.curEl()] || FC0;
    /* 一團火：外焰＋內焰（錨在腳下），帶一點墨底 */
    function flame(x, y, wpx, o) { o = o || {}; const s = sc2s('nd_flame', wpx, y), h = SF.imH('nd_flame') * s * U(y), fl = Math.random() < 0.5, life = o.life || rnd(420, 620), t0 = o.t || 0, C = fcol();
      SF.RS('nd_flame', x, y - h * 0.42, { s, life, t: t0, col: C[0], mode: 'lighter', a: 0.95, ink: 0.28, rise: 10, grow: 0.15, fl, fi: 0.15 });
      SF.RS('nd_flame', x, y - h * 0.3, { s: s * 0.62, life: life * 0.8, t: t0 - 40, col: C[2], mode: 'lighter', a: 0.85, ink: 0, rise: 14, grow: 0.1, fl: !fl, fi: 0.2 }); }
    function embers(x, y, k, n, sp) { for (let j = 0; j < n; j++) { const a = -PI / 2 + rnd(-0.9, 0.9), v = rnd(1.5, sp || 4) * k / 100; SF.sprP(Math.random() < 0.25 ? 'fire_flame' : 'fire_ember', x + rnd(-0.3, 0.3) * k, y - rnd(0, 0.3) * k, Math.cos(a) * v, Math.sin(a) * v, { big: rnd(0.7, 1.3), col: elc() }); } }
    function smoke(x, y, k, sc, t) { const s = sc2s('nd_smoke', 1.6 * k * sc, y); SF.RS('nd_smoke', x, y - 0.55 * k * sc, { s, life: 1100, t: t || -120, col: '#5c4c42', mode: 'source-over', a: 0.4, ink: 0, rise: 34, grow: 0.45, fl: Math.random() < 0.5, fi: 0.25 }); }
    function scorch(x, y, k, sc, life) { const s = sc2s('nd_scorch', 1.8 * k * sc, y); SF.RS('nd_scorch', x, y - 0.05 * k, { s, sy: 0.45, life: life || 1600, col: '#24120a', mode: 'source-over', a: 0.55, ink: 0, fi: 0.05, fp: 3 }); }
    /* 爆炸：焦痕→外焰→內焰→火星→煙→火舌 */
    function burst(x, y, k, sc) { sc = sc || 1; scorch(x, y, k, sc * 1.2); flame(x, y, 1.5 * k * sc, { life: 560 }); flame(x + rnd(-0.3, 0.3) * k * sc, y + 0.05 * k, 1.0 * k * sc, { t: -70, life: 480 });
      const s = sc2s('nd_wisp', 1.2 * k * sc, y); SF.RS('nd_wisp', x, y - 0.7 * k * sc, { s, life: 520, col: fcol()[1], mode: 'lighter', a: 0.9, ink: 0.2, rise: 30, grow: 0.3, fl: Math.random() < 0.5 });
      const s2 = sc2s('nd_spark', 1.3 * k * sc, y); SF.RS('nd_spark', x, y - 0.6 * k * sc, { s: s2, life: 600, t: -60, col: fcol()[3], mode: 'lighter', a: 1, ink: 0, rise: 26, grow: 0.4 });
      embers(x, y, k, Math.round(10 * sc), 6 * sc); smoke(x, y, k, sc); }
    /* 揚塵（取代黃色塵圈） */
    function dust(x, y, k, sc) { sc = sc || 1; G.SLASHFX.fxSpr('ng_D2', x, y - 0.12 * k * sc, { f: Math.random() < 0.5 ? 1 : -1, life: 640, s: 0.42 * sc, grow: 0.45, rise: 8, mode: 'source-over', col: '#b5a27c', a: 0.5, ink: 0 });
      G.SLASHFX.fxSpr('ng_D2', x, y - 0.1 * k * sc, { f: Math.random() < 0.5 ? 1 : -1, t: -60, life: 560, s: 0.3 * sc, grow: 0.35, rise: 5, mode: 'source-over', col: '#8f8066', a: 0.4, ink: 0 }); }
    /* 碎石：元件＋飛散的碎塊 */
    function chips(x, y, k, sc) { sc = sc || 1; const s = sc2s('nd_chips', 1.1 * k * sc, y); SF.RS('nd_chips', x, y - 0.45 * k * sc, { s, life: 520, col: '#d8ccb4', mode: 'source-over', a: 0.95, ink: 0.5, rise: 22, grow: 0.5, fl: Math.random() < 0.5, fp: 2 });
      if (VX.debris2) VX.debris2({ x, y, n: Math.round(5 * sc), spd: 1.1 * sc, up: 1.4 }); }
    /* 裂地：地裂元件（亮裂縫）＋碎石＋揚塵 */
    function split(x, y, k, sc) { sc = sc || 1; if (G.SFX) G.SFX.el('earth', 'stamp', 'split', x, y); const z = sc >= 1.2 ? 'l' : sc >= 0.8 ? 'm' : 's', el = SF.curEl(), o = { x, y, size: k * 2.3 * sc, by: 'w', layer: 'g', flip: Math.random() < 0.5 };
      G.AFX.play('x2_core', 'fx_crack_' + z, Object.assign({ tpf: 90, fade: 26 }, o)); if (el === 'none' || el === 'fire') G.AFX.play('x2_core', 'fx_crack_glow_' + z, Object.assign({ tpf: 28, fade: 20, add: 1 }, o)); else VX.s2('fx_crack_glow_' + z, { x, y, k: 0.95 * sc, sy: 0.5, l: 'g', life: 30, a: 0.8, _nd: 1 });   /* 裂紋用手繪地裂圖（原本被換成細光紋，看不出地面裂開） */
      chips(x, y, k, sc); dust(x, y, k, sc * 0.9); }
    /* 掀飛的岩塊：地面隆起＋碎岩噴開＋塵浪（手繪素材 ep_EA8／IM6／IM7） */
    for (const n of ['EA5', 'EA8', 'EA9', 'IM1', 'IM6', 'IM7', 'IM8', 'WI2', 'SL6']) { const im = new Image(); im.onload = () => { SF.addIm('ep_' + n, im);
        if (n === 'EA8' || n === 'IM6') { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = im.width; c.height = im.height; g.drawImage(im, 0, 0); const D = g.getImageData(0, 0, c.width, c.height), d = D.data;
          for (let p = 0; p < d.length; p += 4) { const a = d[p + 3] / 255, q = Math.min(1, a * 1.15) * d[p] / 255; d[p] = 50 + q * 134; d[p + 1] = 38 + q * 118; d[p + 2] = 28 + q * 92; d[p + 3] = Math.min(255, Math.max(0, a - 0.05) * 5 * 255); } g.putImageData(D, 0, 0); SF.addIm('rk_' + n, c); } };   /* 岩塊：素材暗部是半透明的，疊在亮地面會看不到 → 先鋪深色岩體再疊亮面 */
      im.src = 'a/p/ep/' + n + '.webp'; }
    const has = n => SF.hasIm(n);
    function heave(x, y, k, sc) { sc = sc || 1; const fl = Math.random() < 0.5; if (has('ep_IM7')) SF.RS('ep_IM7', x, y - 0.3 * k * sc, { s: sc2s('ep_IM7', 2.5 * k * sc, y), life: 720, col: '#a8977a', mode: 'source-over', a: 0.6, ink: 0, grow: 0.45, rise: 8, fl, fi: 0.05 });
      if (has('rk_EA8')) SF.RS('rk_EA8', x, y - 0.56 * k * sc, { s: sc2s('rk_EA8', 1.7 * k * sc, y), life: 680, raw: 1, mode: 'source-over', a: 1, ink: 0, grow: 0.12, rise: 6, fl, fi: 0.05, fp: 4 });
      if (has('rk_IM6')) SF.RS('rk_IM6', x, y - 0.7 * k * sc, { s: sc2s('rk_IM6', 2.0 * k * sc, y), life: 460, raw: 1, mode: 'source-over', a: 0.95, ink: 0, grow: 0.55, rise: 34, fl: !fl, fi: 0.05, fp: 2 });
      if (VX.debris2) VX.debris2({ x, y, n: Math.round(9 * sc), spd: 1.5, up: 2.1, k: 1.3 }); dust(x, y, k, 1.3 * sc); }
    /* 重擊落點的衝擊光（跟屬性） */
    function impact(x, y, k, sc) { if (has('ep_IM1')) SF.fxSpr('ep_IM1', x, y - 0.55 * k * (sc || 1), { life: 340, s: sc2s('ep_IM1', 1.5 * k * (sc || 1), y), grow: 0.25, mode: 'lighter', a: 0.9, ink: 0.4 }); }
    /* 貫穿的衝擊錐（長槍重刺，跟屬性）；x＝錐尾 */
    function cone(x, y, k, f, sc, al) { if (has('ep_IM8')) SF.fxSpr('ep_IM8', x + f * 0.9 * k * (sc || 1), y, { f, life: 300, s: sc2s('ep_IM8', 2.2 * k * (sc || 1), y + 0.55 * k), sx0: 0.45, sx1: 1.2, mode: 'lighter', a: al || 0.8, ink: 0.35 }); }
    /* 塵浪往外推開（落地震波） */
    function shockDust(x, y, k, sc) { sc = sc || 1; for (const f of [1, -1]) if (has('ep_EA5')) SF.RS('ep_EA5', x + f * 0.5 * k * sc, y - 0.28 * k * sc, { f, s: sc2s('ep_EA5', 1.5 * k * sc, y), life: 560, col: '#b5a27c', mode: 'source-over', a: 0.75, ink: 0, grow: 0.35, drift: f * 2.5, fi: 0.05 });
      if (has('ep_IM7')) SF.RS('ep_IM7', x, y - 0.25 * k * sc, { s: sc2s('ep_IM7', 3.0 * k * sc, y), life: 620, col: '#b5a27c', mode: 'source-over', a: 0.55, ink: 0, grow: 0.6, fi: 0.05 }); }
    /* 燃燒地帶：期間內一直冒出大小不一的火、火星、煙（只有特效；傷害由呼叫端判定） */
    function field(x, y, k, R, life, d0) { d0 = d0 || 0; let nx = d0, nsm = d0 + 10; const T = d0 + life;
      G.KF.add(T + 2, 'g', (ctx, u) => { if (u < d0) return; if (u >= nx && u < T - 12) { nx = u + rnd(5, 9); const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * R * 0.85 * k, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.35;
          flame(px, py, k * rnd(0.45, 0.85) * Math.min(1.4, 0.6 + R * 0.35), { life: rnd(420, 650) }); if (Math.random() < 0.6) embers(px, py, k, 2, 3); }
        if (u >= nsm && u < T - 20) { nsm = u + 26; smoke(x + rnd(-0.5, 0.5) * R * k, y, k, 0.6 + R * 0.2, 0); } });
      for (let i = 0, n = Math.max(1, Math.round(R * 1.6)); i < n; i++) scorch(x + rnd(-0.6, 0.6) * R * k, y + rnd(-0.2, 0.2) * R * k, k, Math.min(1.6, 0.5 + R * 0.45), (T + 30) * TK); }
    /* 跟屬性走的爆炸：無屬性、火＝火焰爆炸；水、雷、冰、風＝該屬性顏色的炸裂＋屬性粒子（水花、電光、冰晶、葉片） */
    function blast(x, y, k, sc) { sc = sc || 1; const el = SF.curEl(); if (el === 'none' || el === 'fire') return burst(x, y, k, sc); const cy = y - 0.42 * k * sc;
      SF.fxSpr('fx_burst', x, cy, { life: 460, s: 0.68 * sc, rot: rnd(0, 3), sx0: 0.4, sx1: 1.15, mode: 'lighter', a: 0.95, ink: 0.5 }); SF.fxSpr('fx_burst', x, cy, { life: 280, s: 0.38 * sc, rot: rnd(0, 3), col: '#ffffff', mode: 'lighter', a: 0.85, ink: 0 });
      SF.burst(x, cy, 2.4 * sc); SF.burst(x + rnd(-0.35, 0.35) * k * sc, y - 0.2 * k * sc, 1.6 * sc); chips(x, y, k, sc); dust(x, y, k, 1.1 * sc); }
    /* 跟屬性走的火星（無屬性、火＝橙色） */
    const elc = q => { const el = SF.curEl(); return el === 'none' || el === 'fire' ? undefined : SF.ramp(q === undefined ? 0.36 : q); };
    function sparks(x, y, k, n, sp, f) { for (let j = 0; j < n; j++) { const a = f ? (f > 0 ? 0 : PI) - f * rnd(0.1, 0.9) : -PI / 2 + rnd(-0.9, 0.9), v = rnd(1.5, sp || 4) * k / 100; SF.sprP('fire_ember', x + rnd(-0.2, 0.2) * k, y - rnd(0, 0.15) * k, Math.cos(a) * v, Math.sin(a) * v, { big: rnd(0.9, 1.6), col: elc() }); } }
    /* 鈍擊（腳踢、肩撞、槍尾、槍托）：迸散碎屑＋打擊星芒，不畫刀光；y＝腳下，z＝打擊高度 */
    function bash(x, y, k, f, sc, z) { sc = sc || 1; const yy = y - (z === undefined ? 0.5 : z) * k; SF.fxSpr('tp_D3', x - f * 0.1 * k, yy, { f, ax: 0, life: 260, s: 0.42 * sc, sx0: 0.4, sx1: 1.25, mode: 'lighter', a: 0.85, ink: 0.5 }); SF.fxSpr('tp_B3', x + f * 0.1 * k, yy, { life: 200, s: 0.5 * sc, rot: rnd(0, 3), mode: 'lighter', a: 1, ink: 0.5 }); chips(x, y, k, 0.6 * sc); }
    /* 貼地往前推的浪（火浪；其他屬性＝該屬性的浪＋粒子） */
    function wave(x0, y, k, f, len) { const el = SF.curEl(), hot = el === 'none' || el === 'fire', s = sc2s('nd_streak', len * k, y), n = Math.max(3, Math.round(len / 0.42));
      SF.RS('nd_streak', x0, y - 0.18 * k, { f, s, sy: 0.8, life: 520, col: hot ? F_MID : SF.ramp(0.3), mode: 'lighter', a: 1, ink: 0.4, sx0: 0.25, sx1: 1.1, ax: 0 });
      for (let i = 0; i < n; i++) G.STORY.later(1 + i * 2, () => { const x = x0 + f * (0.35 + i * 0.42) * k; if (hot) { flame(x, y, k * (0.5 + i * 0.05), { life: 460 }); embers(x, y, k, 2, 3); } else { SF.burst(x, y - 0.2 * k, 0.55); sparks(x, y, k, 2, 3); } if (i % 2) dust(x, y, k, 0.5); }); }
    G.NDFX = { field, burst, blast, split, dust, chips, flame, embers, sparks, bash, wave, heave, impact, shockDust, cone, wide: sc2s };

    /* ================= 舊特效攔截（只在野太刀非普攻時） ================= */
    { const A0 = G.AFX.play; G.AFX.play = function (u, c, o) { if (ndOn() && o) { const x = o.x, y = o.y, k = K(y), sz = (o.size || k * 2) / k;
          try { if (c === 'fx_dust' || c === 'fx_slam_dust') { dust(x, y, k, Math.min(1.8, sz / 2.6)); return true; }
            if (c === 'fx_blast') { const d = o.delay || 0; if (d) G.KF.add(d + 1, 'o', (ctx, uu) => { if (uu >= d && !o._b) { o._b = 1; burst(x, y, k, Math.min(2, sz / 2.4)); } }); else burst(x, y, k, Math.min(2, sz / 2.4)); return true; }
            if (c === 'osakabe_fire_field') { field(x, y, k, sz / 2.3, Math.max(30, (o.loop || 1) * 20), o.delay || 0); return true; }
            if (c === 'oniking_fire') { flame(x, y, k * sz * 0.9, { t: -(o.delay || 0) * TK, life: Math.max(400, (o.loop || 1) * 24 * TK) }); return true; } } catch (e) { console.warn('ndfx', e); } }
        return A0.apply(this, arguments); };
      const S0 = VX.s2; VX.s2 = function (n, o) { if (ndOn() && o && !o._nd && n === 'fx_dust') { try { dust(o.x, o.y, K(o.y), Math.min(1.8, (o.k || 0.6) * 1.3)); return null; } catch (e) { } } return S0.apply(this, arguments); };
      const R0 = VX.ring; VX.ring = function (o) { if (ndOn() && o) { try { dust(o.x, o.y, K(o.y), Math.min(1.6, (o.r1 || 1) * 0.8)); return null; } catch (e) { } } return R0.apply(this, arguments); }; }

    /* ================= 共用 ================= */
    /* r3.739.0 o.msk＝交接圖編號：外形照交接圖，其餘照原本這一刀（304 ndShape） */
    const slash = (c, o) => SF.free(Object.assign({ x: H.x, y: H.y, f: c.f, cy: 0.55, sq: 0.35, rot: 0, r: 1.5, w: 0.42, dur: 5, life: 18, trail: 2.6, lv: 'heavy' }, o));
    const hitS = (c, o) => c.hit(Object.assign({ shape: 'sector', r: 1.6, arc: 2.6, m: 1.0, lv: 'heavy', kind: 'cut' }, o)) || [];
    /* 震飛：打上天，同時往後飛（不是直上直下） */
    const FLY = new Set();
    function fly(e, up, back, f, ex) { /* ex＝up、back 就是真正飛多高、多遠（主角身高） */ if (!alive(e) || e.boss || e.bb || (e.ratio || 1) >= 2.2) return; KT.lift && KT.lift(e, up); e._ndFly = { vx: f * back * K(e.y) / (ex ? 2 * Math.sqrt(2 * up * K(e.y) / 0.55) : 26), n: 0, ex: ex ? 1 : 0 }; e._lzm = 1e6; /* 擊飛：不管飛多高，落地一定躺下（109） */ e.kb = 0; FLY.add(e); }
    { const fs0 = G.fxStep; G.fxStep = function () { const r = fs0 ? fs0.apply(this, arguments) : undefined;
        try { for (const e of FLY) { const q = e._ndFly; if (!q || !alive(e) || q.n++ > 90) { FLY.delete(e); e._ndFly = null; continue; } if ((e.lz || 0) <= 0 && q.n > 3) { e.kb = q.ex ? 0 : q.vx * 0.6; FLY.delete(e); e._ndFly = null; dust(e.x, e.y, K(e.y), 0.7); continue; }
            const nx = e.x + q.vx; if (G.OBST) { e.kb = q.vx; if (G.OBST.slam(e, nx)) { FLY.delete(e); e._ndFly = null; continue; } e.kb = 0; } if (SC.walkable(nx, e.y)) e.x = nx; else q.vx *= -0.3; } } catch (x) { } return r; }; }
    G.NDFX.fly = fly;   /* 長槍等其他武器也用 */
    const tag = (txt, col) => G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 10, v: txt, t: 0, col: col || '#ffd9a0' });

    /* ================= 特技移除 ================= */
    const clean = () => { const L = W.LIST.find(x => x.id === 'nodachi'), B = W.BY.nodachi;
      for (const o of [L, B]) if (o && o.sk && o.sk.some(s => DROP.has(s.id))) o.sk = o.sk.filter(s => !DROP.has(s.id));
      if (B && B.SK) for (const id of DROP) delete B.SK[id];
      const MD = MV2.D.nodachi; for (const id in MVD) { if (MD[id] && MD[id].d !== MVD[id]) MD[id].d = MVD[id]; if (B && B.mv) for (const m of B.mv) if (m.id === id && m.d !== MVD[id]) m.d = MVD[id]; if (B && B.MV && B.MV[id] && B.MV[id].d !== MVD[id]) B.MV[id].d = MVD[id]; }
      Object.assign(G.NDHEAVY.KB, KB); };
    clean(); setInterval(clean, 2000);
    { const s0 = W.slots; W.slots = function () { const sl = s0.apply(this, arguments);
        try { if (sl && W.curId() === 'nodachi') for (const k of ['A', 'B']) if (sl[k] && DROP.has(sl[k])) { sl[k] = null; const B = W.BY.nodachi, nx = B.sk.find(s => s.t === '技' && W.lv(s.id) >= 1 && s.id !== sl.A && s.id !== sl.B); if (nx) sl[k] = nx.id; if (G.SAVE && G.SAVE.markDirty) G.SAVE.markDirty(); } } catch (e) { console.warn('ndrw', e); }
        return sl; }; }

    /* ================= 招式 ================= */
    const ST = c => KT.ST(c), S0 = c => { const m = c.a.mvx; if (m._s === undefined) m._s = Math.max(2, Math.min(ST(c), c.a.T - 3)); return m._s; };   /* 出手格只算一次（之後會改 T、換動作）*/
    const MX = MV2.mx;
    const RUN = {
      /* 推進重心：前衝一刀大擊退 */
      advancing_weight(c, t) { const s = S0(c), L = lv(), k = c.hh;
        if (t === 1 && L >= 5) G.BUFF.add('armor', 1, c.a.T);
        if (t < s) { c.move(0.07 * (L >= 3 ? 1.3 : 1), 0); if (t % 2) c.ghost(10); if (t % 4 === 1) dust(H.x - c.f * 0.2 * k, H.y, k, 0.45); }
        if (t === s) { slash(c, { a0: -2.6, a1: 1.0, r: 1.55, sq: 0.34, msk: 'M01' }); hitS(c, { r: 1.65, m: 1.2 }); dust(H.x + c.f * 0.9 * k, H.y, k, 0.8); } },
      /* 側路：側移橫斬；Lv3 多一刀；Lv5 留火痕 */
      side_path(c, t) { const s = S0(c), L = lv(), k = c.hh, m = c.a.mvx;
        if (t === 1) { m.dy = (IN.my || 0) < -0.2 ? -1 : (IN.my || 0) > 0.2 ? 1 : (H.y > (SC.y0 + SC.y1) / 2 ? -1 : 1); if (L >= 3) c.a.T = Math.max(c.a.T, s + 14); }
        if (t < s) { c.move(0, m.dy * 0.055); if (t % 2) c.ghost(10); }
        if (t === s) { slash(c, { a0: -2.6, a1: 1.0, r: 1.45, sq: 0.36, msk: 'M02' }); hitS(c, { r: 1.5, m: 0.95 });
          if (L >= 5) { const x = H.x + c.f * 1.0 * k, y = H.y; field(x, y, k, 0.9, 150, 0); for (let q = 1; q <= 5; q++) c.later(q * 30, () => c.hit({ shape: 'circle', x, y, r: 0.9, m: 0.15, lv: 'light', kind: 'cut' })); } }
        if (L >= 3 && t === s + 8) { slash(c, { a0: 1.0, a1: -2.6, r: 1.45, sq: 0.3, rot: 0.08, msk: 'A04' }); hitS(c, { r: 1.5, m: 0.7 }); } },
      /* 破曉衝斬：刀尖拖地往前奔，火花一路噴，衝到面前由下往上撩起 */
      dawn_draw(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 13, far = L >= 3 ? 1.3 : 1;
        if (t === 1) { MX.len(c, 34, 25); m.g = MX.goal(c, { gap: 0.75, D: 1.7 * far, max: 2.4 * far, X: 3.2 * far, Y: 1.0 }); dust(H.x, H.y, k, 1.0); }
        MX.to(c, t, 2, A - 1, m.g.x, m.g.y, 1); MX.seg(c, t, [[1, A, 'dragging_line', 0.08, 0.36], [A, 99, 'rising', 0.4, 1]]); c.body(t < A ? 0.2 : t < A + 8 ? -0.2 * (1 - (t - A) / 8) : 0, 1, t < A ? 0.95 : 1);
        if (t < A) { sparks(H.x - c.f * 0.55 * k, H.y, k, 3, 5, -c.f); if (t % 3 === 0) { dust(H.x - c.f * 0.4 * k, H.y, k, 0.55); VX.s2('fx_crack_s', { x: H.x - c.f * 0.5 * k, y: H.y, k: 0.5, sy: 0.5, l: 'g', life: 40, a: 0.7, _nd: 1 }); } if (t % 3 === 1) c.ghost(10); }
        if (t === A) { slash(c, { a0: 1.25, a1: -1.45, r: 1.6, sq: 0.9, rot: -0.25, w: 0.5, dur: 4, msk: 'M07' }); hitS(c, { r: 1.75, arc: 2.6, m: 1.6, stun: L >= 5 ? 75 : 0 }); stop(7); shake(5);
          for (let i = 0; i < 3; i++) c.later(i * 2, () => { const x = H.x + c.f * (0.8 + i * 0.5) * k; chips(x, H.y, k, 0.8); dust(x, H.y, k, 0.7); if (VX.debris2) VX.debris2({ x, y: H.y, n: 3, spd: 1.8, up: 1.7 }); }); sparks(H.x + c.f * 0.7 * k, H.y, k, 12, 8); } },
      /* 拖線：拖刀留下燃燒刀痕；Lv3 燒更久、Lv5 更寬 */
      dragging_line(c, t) { const s = S0(c), L = lv(), k = c.hh, m = c.a.mvx;
        m.pts = m.pts || [];
        if (t < s) { c.move(0.05, 0); if (t % 4 === 0) { const x = H.x + c.f * 0.85 * k; m.pts.push([x, H.y]); VX.s2('fx_crack_s', { x, y: H.y, k: 0.7, sy: 0.5, l: 'g', life: 50, a: 0.8, _nd: 1 }); embers(x, H.y, k, 3, 3); } }
        if (t === s) { slash(c, { a0: -2.4, a1: 1.05, r: 1.5, sq: 0.42, msk: 'M04' }); hitS(c, { r: 1.55, m: 1.0 }); const life = L >= 3 ? 240 : 120, R = L >= 5 ? 0.75 : 0.5;
          for (const [x, y] of m.pts) { field(x, y, k, R, life, 0); for (let q = 1; q * 20 <= life; q++) c.later(q * 20, () => c.hit({ shape: 'circle', x, y, r: R, m: 0.2, lv: 'light', kind: 'cut' })); } } },
      /* 焰掃：矮身蹬步，貼地大掃，火浪往前推；Lv3 兩道、Lv5 倒地 */
      low_ridge(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 9, B = 19;
        if (t === 1) { MX.len(c, L >= 3 ? 40 : 32, L >= 3 ? 31 : 23); m.g = MX.goal(c, { gap: 0.8, D: 0.8, max: 1.4, X: 2.6, Y: 0.9 }); dust(H.x, H.y, k, 0.7); }
        MX.to(c, t, 2, A - 1, m.g.x, m.g.y); if (L >= 3) MX.go(c, t, A + 3, B - 2, 0.25); if (t < A && t % 3 === 0) c.ghost(10);
        MX.seg(c, t, [[1, A, 'low_ridge', 0.05, 0.38], [A, L >= 3 ? A + 5 : 99, 'low_ridge', 0.45, L >= 3 ? 0.65 : 1], [A + 5, B, 'sweep', 0.1, 0.4], [B, 99, 'sweep', 0.46, 1]]); c.body(t < B + 6 ? 0.08 : 0, 1.03, t < (L >= 3 ? B : A) + 6 ? 0.86 : 1);
        const go = (id, o) => { slash(c, Object.assign({ r: 1.45, sq: 0.24, cy: 0.28, msk: id }, o)); wave(H.x + c.f * 0.2 * k, H.y, k, c.f, 2.8); const hs = c.hit({ shape: 'line', len: 2.8, w: 0.6, m: 1.1, slow: 40, lv: 'mid', kind: 'cut' }) || []; if (L >= 5) for (const e of hs) { e.stun = Math.max(e.stun || 0, 70); KT.lift && KT.lift(e, 0.25); KT.tag && KT.tag(e, '倒地', '#ffb070'); } stop(5); shake(3); };
        if (t === A) go('M05', { a0: -2.8, a1: 0.85 }); if (L >= 3 && t === B) go('A07', { a0: 0.85, a1: -2.8 }); },
      /* 滾輪斬：連人帶刀往前翻一圈，刀在身邊畫出直立的圓，翻完重重劈下；Lv5 再翻一圈 */
      back_turn(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, R = L >= 3 ? 1.75 : 1.35, N = L >= 5 ? 2 : 1, P = 15, S = 3, E = S + N * P;
        if (t === 1) { MX.len(c, E + 16, E + 7); m.g = MX.goal(c, { gap: 0.55, D: 1.5 * N, max: 1.9 * N, X: 2.6 * N, Y: 1.0 }); dust(H.x, H.y, k, 0.9); }
        MX.to(c, t, S, E - 1, m.g.x, m.g.y, 1); const u = t - S, q = (u % P) / P, roll = t >= S && t < E;
        if (roll) { c.hop(Math.sin(q * PI) * 0.6); c.body(TAU * q); c.inv(2); if (t % 3 === 0) c.ghost(11); if (u % P === 0 && u) { dust(H.x, H.y, k, 0.9); shake(3); } } else { if (t === E) c.hop(0); c.body(t < S ? 0.12 : t < E + 6 ? 0.1 : 0, 1, t < E + 6 ? 0.88 : 1); }
        MX.seg(c, t, [[1, S, 'planted_break', 0.05, 0.2], [S, E, 'planted_break', 0.3, 0.3], [E, 99, 'planted_break', 0.45, 1]]);
        if (roll && (u % P === 2 || u % P === 8)) { const hi = u % P === 2; SF.free({ x: H.x + c.f * 0.12 * k, y: H.y - H.hop, f: c.f, cy: 0.5, sq: 1, rot: 0, r: 1.0, w: 0.4, a0: hi ? -3.3 : -1.0, a1: hi ? -0.6 : 1.9, dur: 5, life: 11, trail: 2.6, lv: 'heavy' }); }   /* 刀跟著人翻：先從背後翻到頭頂，再從頭頂劈到腳前 */
        if (roll && (u % P === 5 || u % P === 11)) for (const e of c.hit({ shape: 'circle', r: R, m: 0.45, lv: 'mid', kind: 'cut' }) || []) sparks(e.x, e.y - 0.4 * k, k, 3, 5);
        if (t === E) { slash(c, { a0: -2.0, a1: 1.15, r: 1.6, sq: 0.95, rot: -0.08, w: 0.52, dur: 4, msk: 'M09' }); const x = H.x + c.f * 0.95 * k; split(x, H.y, k, 1.2); shockDust(x, H.y, k, 0.8); for (const e of c.hit({ shape: 'circle', x: H.x + c.f * 0.6 * k, y: H.y, r: R, m: 1.3, lv: 'heavy', kind: 'cut' }) || []) e.kb = c.f * 1.8 * K(e.y) / 6 / (e.ratio || 1); stop(8); shake(6); } },
      /* 退峰：邊退邊三刀，最後挑空；Lv3 更高、Lv5 砸回地面 */
      retreat_peak(c, t) { const s = S0(c), L = lv(), k = c.hh, m = c.a.mvx, B = Math.max(4, s - 4);
        if (t === 1) { m.up = []; if (L >= 5) c.a.T = Math.max(c.a.T, s + 22); }
        if (t < B) { c.move(-0.8 / B, 0); H.hop = Math.sin(t / B * PI) * 0.35 * k; } if (t === B) H.hop = 0;
        if (t === s - 8) { slash(c, { a0: -2.5, a1: 0.9, r: 1.35, sq: 0.5, rot: -0.2, lv: 'mid', msk: 'A09' }); hitS(c, { r: 1.45, m: 0.5, lv: 'mid' }); }
        if (t === s - 4) { slash(c, { a0: 0.9, a1: -2.5, r: 1.35, sq: 0.45, rot: 0.15, lv: 'mid', msk: 'A06' }); hitS(c, { r: 1.45, m: 0.5, lv: 'mid' }); }
        if (t === s) { slash(c, { a0: 1.25, a1: -1.45, r: 1.55, sq: 0.9, rot: -0.3, w: 0.48, msk: 'M07' }); m.up = hitS(c, { r: 1.6, m: 1.0 }); for (const e of m.up) KT.lift && KT.lift(e, L >= 3 ? 1.5 : 1.0); G.SLASHFX.fxSpr('ng_E3', H.x + c.f * 1.0 * k, H.y - 0.6 * k, { life: 420, s: 0.4, mode: 'lighter', a: 0.9, ink: 0.4 }); }
        if (L >= 5 && t === s + 16) { slash(c, { a0: -1.9, a1: 1.15, r: 1.6, sq: 0.9, rot: -0.1, w: 0.5, msk: 'A06' }); stop(7); shake(6);
          for (const e of m.up) if (alive(e)) { G.hitN(c.a, () => G.damageOni(e, 0.9 * c.mul, true, false)); e.lzv = -Math.abs(e.lzv || 0) - 26;   /* 先算傷害再往下砸（連段規則會把空中的敵人再托高） */ c.later(4, () => { split(e.x, e.y, K(e.y), 0.9); e.stun = Math.max(e.stun || 0, 40); }); } } },
      /* 掀岩：踏步把刀插進地裡，整個人往上一掀，岩塊帶著敵人飛起來 */
      planted_break(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 8, B = 19;
        if (t === 1) { MX.len(c, 40, 30); m.g = MX.goal(c, { gap: 0.75, D: 0.7, max: 1.4, X: 2.4, Y: 0.9 }); dust(H.x, H.y, k, 0.7); }
        MX.to(c, t, 1, A - 1, m.g.x, m.g.y); MX.seg(c, t, [[1, A, 'planted_break', 0.08, 0.4], [A, B - 1, 'planted_break', 0.5, 0.58], [B - 1, 99, 'rising', 0.36, 1]]); MX.go(c, t, B, B + 7, -0.3); if (t >= B && t <= B + 8) c.hop(Math.sin((t - B) / 8 * PI) * 0.22);
        c.body(t < A ? 0.1 : t < B ? 0.1 + 0.14 * Math.sin((t - A) * 1.4) * 0.3 + 0.1 : t < B + 9 ? -0.3 * (1 - (t - B) / 9) : 0, 1, t >= A && t < B ? 0.86 : 1);
        const x = H.x + c.f * 0.9 * k; if (t === A) { m.p = [x, H.y]; split(x, H.y, k, 0.75); c.hit({ shape: 'circle', x, y: H.y, r: 1.0, m: 0.5, lv: 'mid', kind: 'cut', stun: 30 }); stop(5); shake(3); } if (t > A && t < B && t % 3 === 0) { chips(m.p[0] + rnd(-0.3, 0.3) * k, m.p[1], k, 0.4); shake(2); }
        if (t === B) { const [px, py] = m.p; slash(c, { a0: 1.25, a1: -1.45, r: 1.6, sq: 0.9, rot: -0.2, w: 0.5, dur: 4, msk: 'M07' }); split(px + c.f * 0.2 * k, py, k, 1.7); heave(px + c.f * 0.25 * k, py, k, 1.25); c.later(4, () => heave(px + c.f * 0.95 * k, py, k, 0.85)); stop(9); shake(8);
          for (const e of c.hit({ shape: 'circle', x: px + c.f * 0.2 * k, y: py, r: 1.5, m: 1.6, lv: 'heavy', kind: 'blunt', def: L >= 3 ? 25 : 10, stun: L >= 5 ? 75 : 0 }) || []) fly(e, 1.5, 1.4, c.f); } },
      /* 落脊：躍起下劈，落地火焰；Lv3 火焰震波、Lv5 爆炸震飛 */
      falling_ridge(c, t) { const m = c.a.mvx; if (m._s === undefined) { m._o = Math.max(2, Math.min(ST(c), c.a.T - 3)); m._s = Math.max(m._o, 22); c.a.T += m._s - m._o; }   /* r3.716.0：躍起需要時間——出手格延後到 22 格，動作圖照比例放慢 */
        const s = S0(c), L = lv(), k = c.hh; c.a.animMs = (t < s ? t * m._o / s : m._o + (t - s)) * TK;
        if (t === 1 && L >= 3) c.a.T = Math.max(c.a.T, s + (L >= 5 ? 20 : 12));
        /* r3.716.0：向前躍斬——往前跳約一個身長，最高點停一下再劈落；起跳時落點地面先浮出淡淡裂紋與小塵 */
        if (t === 1) { let best = null, bd = 1e9; for (const e of G.E) { if (!e || e.st === 'dead' || e.ally) continue; const rel = (e.x - H.x) * c.f / k, dy = Math.abs(e.y - H.y) / k; if (rel > -0.2 && rel < 3.4 && dy < 0.9 && rel < bd) { bd = rel; best = e; } }
          m._D = best ? Math.max(0, Math.min(1.25, bd - 1.0)) : 1.25; }   /* 前方有敵人：跳到剛好劈中的位置，不越過頭 */
        { const D = m._D != null ? m._D : 1.25, up = 0.62, s1 = Math.max(2, Math.round(s * 0.55)), s2 = Math.max(s1 + 1, s - 3);
          if (t === 1) { m._lx = H.x + c.f * (D + 1.1) * k; m._ly = H.y; if (G.FXREAD && G.FXREAD.landPrev) G.FXREAD.landPrev(m._lx, m._ly, s); }
          if (t >= 1 && t < s) { c.move(D / (s - 1), 0); H.hop = t <= s1 ? Math.sin(t / s1 * PI / 2) * up * k : t <= s2 ? up * k * (1 - 0.06 * (t - s1) / Math.max(1, s2 - s1)) : up * k * 0.94 * Math.cos((t - s2) / Math.max(1, s - s2) * PI / 2); if (t === s1) c.ghost(10); }
          if (t === s) H.hop = 0; }
        if (t === s) { const x = H.x + c.f * 1.1 * k, y = H.y, f = c.f; slash(c, { a0: -2.0, a1: 1.15, r: 1.7, sq: 0.95, rot: -0.08, w: 0.52, dur: 4, msk: 'M09' }); stop(8); shake(6);
          c.later(2, () => { split(x, y, k, 1.4); burst(x, y, k, 1.0); }); c.hit({ shape: 'line', len: 2.3, w: 0.55, m: 1.6, lv: 'heavy', kind: 'cut' });
          if (L >= 3) c.later(9, () => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; flame(x + Math.cos(a) * 1.3 * k, y + Math.sin(a) * 0.45 * k, k * 0.6, { life: 480 }); } embers(x, y, k, 10, 6); dust(x, y, k, 1.4); c.hit({ shape: 'circle', x, y, r: 1.6, m: 0.6, lv: 'heavy', kind: 'blunt' }); shake(4); });
          if (L >= 5) c.later(17, () => { burst(x, y, k, 1.9); split(x, y, k, 1.5); stop(6); shake(8); for (const e of c.hit({ shape: 'circle', x, y, r: 2.3, m: 1.2, lv: 'heavy', kind: 'blunt' })) fly(e, 1.3, 2.6, Math.sign(e.x - x) || f); }); } },
      /* 沉步怒斬：一步一步踏地逼近，每步都震地，蓄滿 0.6 秒後重斬把人震飛；Lv3 蓄力時不會被打斷、Lv5 斬兩刀 */
      sinking_charge(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, F = 38, G2 = F + 13; if (t === 1) { MX.len(c, L >= 5 ? F + 34 : F + 22, L >= 5 ? F + 25 : F + 13); m.mode = 'ch'; m.ch = 0; }
        if (t < F) { m.ch = t; if (L >= 3) G.BUFF.add('armor', 1, 4); for (const p of [3, 14, 25]) { if (t === p) m.g = MX.goal(c, { gap: 0.8, D: 0.5, max: 0.6, X: 3.4, Y: 1.2 }); if (m.g) MX.to(c, t, p, p + 6, m.g.x, H.y + (m.g.y - H.y) * 0.5); if (t === p + 6) { const s = 0.5 + p / 60; split(H.x + c.f * 0.15 * k, H.y, k, s); shake(3 + p / 12); } }
          if (t % 2 === 0) { const a = rnd(0, TAU), r = rnd(0.9, 1.4) * k; SF.sprP('fire_ember', H.x + Math.cos(a) * r, H.y - 0.5 * k + Math.sin(a) * r * 0.5, -Math.cos(a) * r / 16, -Math.sin(a) * r * 0.5 / 16, { big: rnd(0.8, 1.3), col: elc() }); }
          if (t === F - 6) G.KF.mine(() => G.KF.light(H.x, H.y, 1.1, 16, 0.5, 0.5)); const st = [3, 14, 25].some(p => t >= p && t < p + 6); c.body(st ? 0.12 : 0.02, 1, st ? 0.96 : 0.9); MX.seg(c, t, [[1, F, 'sinking_charge', 0.04, 0.34]]); }
        else { if (t === F) m.mode = 'go'; c.body(t < F + 8 ? 0.14 : 0); MX.seg(c, t, [[F, L >= 5 ? F + 7 : 99, 'sinking_charge', 0.42, L >= 5 ? 0.62 : 1], [F + 7, G2, 'sweep', 0.1, 0.4], [G2, 99, 'sweep', 0.46, 1]]); }
        const chop = (rev, mm) => { MX.adv(c, 0.3, 0.6); slash(c, rev ? { a0: 1.0, a1: -2.6, r: 1.75, sq: 0.42, w: 0.6, rot: 0.06, msk: 'A04' } : { a0: -2.7, a1: 1.0, r: 1.9, sq: 0.4, w: 0.65, dur: 6, msk: 'M01' }); for (const e of hitS(c, { r: 2.3, arc: 2.9, m: mm })) { if (rev || L < 5) fly(e, 1.4, 3.0, c.f); else e.stun = Math.max(e.stun || 0, 40); } const x = H.x + c.f * 1.1 * k; split(x, H.y, k, 1.4); shockDust(x, H.y, k, 1.1); impact(x, H.y, k, 1.1); sparks(x, H.y, k, 10, 8); stop(10); shake(8); };
        if (t === F + 2) chop(0, 3.0); if (L >= 5 && t === G2) chop(1, 1.8); },
      /* 長虹突貫：平舉大刀往前猛衝，貫穿整排，衝到底爆開；Lv3 距離 +30%、Lv5 終點爆炸加大並震飛 */
      long_line(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 8, B = 18, D = 3.0 * (L >= 3 ? 1.3 : 1);
        if (t === 1) { MX.len(c, 42, 32); m.sk = []; const e = MX.tgt(c, D + 0.6, 0.9, 0); m.ty = e ? e.y : H.y; } MX.lane(c, t, 2, A - 1, m.ty); MX.go(c, t, 2, A - 2, -0.2);
        if (t === A) { m.x1 = H.x + c.f * D * k; SF.stab('ng_C1', H.x + c.f * 0.3 * k, H.y - 0.55 * k, c.f, (D + 0.9) * k, 0, { big: 0.85, life: 420 }); dust(H.x, H.y, k, 1.3); shake(4); } if (m.x1 !== undefined) MX.to(c, t, A, B, m.x1, H.y);
        MX.seg(c, t, [[1, A, 'long_line', 0.05, 0.34], [A, B + 2, 'long_line', 0.42, 0.55], [B + 2, 99, 'long_line', 0.55, 1]]); c.body(t < A ? -0.1 : t < B ? 0.16 : t < B + 7 ? 0.08 : 0, t >= A && t < B ? 1.04 : 1, 1);
        if (t >= A && t <= B) { c.inv(2); if (t % 2) c.ghost(10); dust(H.x - c.f * 0.4 * k, H.y, k, 0.6); sparks(H.x, H.y, k, 2, 5, -c.f); for (const e of c.hit({ shape: 'circle', x: H.x + c.f * 0.5 * k, y: H.y, r: 0.85, m: 1.6, lv: 'heavy', kind: 'pierce', stun: 30, skip: m.sk }) || []) { m.sk.push(e); stop(3); } }
        if (t === B + 2) { const x = H.x + c.f * 0.85 * k, y = H.y, s = L >= 5 ? 1.45 : 1.0; blast(x, y, k, s); split(x, y, k, 0.9 * s); stop(7); shake(L >= 5 ? 9 : 6); const hs = c.hit({ shape: 'circle', x: H.x + c.f * 0.3 * k, y, r: L >= 5 ? 2.0 : 1.5, m: 0.6, lv: 'heavy', kind: 'blunt' }) || []; let far = m.sk.filter(e => e.st !== 'dead' && !hs.includes(e)).slice(0, 6);   /* 沿路被貫穿、已經落在後面的敵人也一起炸開（距離變長時傷害才不會變少） */
          for (const e of far) { blast(e.x, e.y, k, 0.55); hs.push(...(c.hit({ shape: 'circle', x: e.x, y: e.y, r: 0.45, m: 0.6, lv: 'heavy', kind: 'blunt', skip: hs }) || [])); }
          for (const e of hs) if (L >= 5) fly(e, 1.3, 2.6, Math.sign(e.x - H.x) || c.f); else e.kb = c.f * 1.8 * K(e.y) / 6 / (e.ratio || 1); } } };
    /* 92／112 會重設招式物件：每格檢查一次，被換掉就寫回 */
    for (const id of ['dawn_draw', 'low_ridge', 'back_turn', 'planted_break', 'sinking_charge', 'long_line']) RUN[id] = MX.from1(RUN[id]);   /* 第 1 格才開始動 */
    G.NDRW = Object.assign({ opening_brace: 1 }, RUN);
    /* 鐵山返（唯一反擊）：前 16 格肩膀頂上去接招，接到＝撞開再大劈；沒接到也會往前撞出去 */
    const GRUN = function (c, t) { const m = c.a.mvx, L = lv(), k = c.hh; m.t = t; if (t < 1) return;
      if (t === 1) { MX.len(c, 36, 26, 0); if (L >= 3) { G.BUFF.add('dr', 15, 1800); tag('減傷 +15%', '#ffd9a0'); } }
      const push = (e, v, f) => { e.kb = f * v * K(e.y) / 6 / (e.ratio || 1); }, ram = (r, mm, kb) => { const x = H.x + c.f * 0.65 * k; bash(x, H.y, k, c.f, 1.3); split(x, H.y, k, 0.7); const hs = c.hit({ shape: 'circle', x, y: H.y, r, m: mm, lv: 'heavy', kind: 'blunt', stun: 40 }) || []; for (const e of hs) push(e, kb, c.f); dust(H.x, H.y, k, 1.1); stop(7); shake(6); return hs; };
      if (m.ctr) { const u = t - m.c0; MX.seg(c, u, [[0, 4, 'counter', 0.2, 0.4], [4, 13, 'planted_break', 0.05, 0.36], [13, 99, 'planted_break', 0.45, 1]]); c.body(u < 4 ? 0.3 : u < 13 ? -0.18 : u < 19 ? 0.16 : 0); MX.go(c, u, 1, 3, 0.5); MX.go(c, u, 7, 12, 0.7);
        if (u === 3) ram(1.3, 1.2, 0.9); if (u === 13) { const x = H.x + c.f * 1.0 * k; slash(c, { a0: -2.0, a1: 1.15, r: 1.7, sq: 0.95, rot: -0.08, w: 0.55, dur: 4, msk: 'M09' }); split(x, H.y, k, 1.5); heave(x, H.y, k, 1.0); impact(x, H.y, k, 1.2); for (const e of c.hit({ shape: 'circle', x, y: H.y, r: 1.6, m: 2.2, lv: 'heavy', kind: 'cut', stun: 40 }) || []) push(e, 3.0, c.f); stop(10); shake(8);
          if (L >= 5) { const y = H.y, f = c.f; c.later(7, () => { const x2 = x + f * 1.3 * k; split(x2, y, k, 1.6); heave(x2, y, k, 1.15); c.hit({ shape: 'circle', x: x2, y, r: 1.6, m: 1.1, lv: 'heavy', kind: 'blunt' }); shake(7); }); } } return; }
      if (t === 17) { c.a.kind = 'skill'; H.st = 'skill'; H.guard = false; if (!m.g) m.g = MX.goal(c, { gap: 0.5, D: 0.9, max: 1.4, X: 2.6, Y: 0.9 }); }
      MX.go(c, t, 1, 8, 0.2); if (m.g) MX.to(c, t, 17, 21, m.g.x, m.g.y); MX.seg(c, t, [[1, 17, 'opening_brace', 0.1, 0.5], [17, 23, 'counter', 0.15, 0.42], [23, 99, 'counter', 0.45, 1]]); c.body(t < 17 ? 0.08 : t < 26 ? 0.28 : 0, 1, t < 17 ? 0.94 : 1);
      if (t > 17 && t < 22 && t % 2) c.ghost(10); if (t === 22) ram(1.2, 1.4, 2.4); };
    const GCTR = function (c, e) { const m = c.a.mvx; if (m.ctr || (m.t || 0) > 16) return; m.ctr = 1; m.c0 = m.t || 1; c.a.T = m.c0 + 38; if (c.a.c) c.a.c.cx = [m.c0 + 26, m.c0 + 26]; MX.keep(c, m.c0 + 18); c.inv(24); if (e) c.turn(Math.sign(e.x - H.x) || c.f); G.KF.mine(() => G.KF.light(H.x, H.y, 1.1, 14, 0.55, 0.6)); KT.tag && KT.tag(e, '擋', '#ffcf7a'); };
    const apply = () => { const D = MV2.D && MV2.D.nodachi; if (!D) return; for (const id in RUN) if (D[id] && D[id].run !== RUN[id]) D[id].run = RUN[id];
      const g = D.opening_brace; if (g && g.run !== GRUN) { g.run = GRUN; g.counter = GCTR; g.kind = 'guard'; } };
    apply(); { const hs1 = G.heroStep; G.heroStep = function () { if (W.curId() === 'nodachi') try { apply(); } catch (e) { } return hs1.apply(this, arguments); }; }
  }
  boot();
}));

/* ■ 307_yari_rework
 * 依賴    : 304_slashfx（G.SLASHFX）、306_nod_rework（G.NDFX：揚塵／裂地／震飛）、169_yarifx（G.YFX.RUN）、116_yari_fx（patch 跳過 G.YRW）、109（G.KT.ST）
 */
G.MOD(2870, '307_yari_rework', (function () {
  'use strict';
  const rnd = G.FN.rnd, PI = Math.PI, TK = 1000 / 60;
  const DROP = new Set(['special_backpierce', 'special_deny', 'special_lane', 'special_return']);
  const SKT = {
    skill_ryusei: ['一番槍', '往前突進，把撞到的敵人頂在槍尖一路推著走，接三連刺', '突進更遠；四連刺', '五連刺', '最後一刺把敵人擊飛', '連刺再 +2，最後一刺刺得更遠'],
    skill_senso: ['槍花繚亂', '原地快速連刺，前方一片槍影持續攻擊', '連擊時間更長', '攻擊距離增加', '連擊在前方扇形展開，範圍更寬', '連擊時間再延長、前方扇形更密，收尾一記重刺'],
    skill_shoryu: ['挑月', '由下往上把敵人挑起，再一記橫劈把敵人擊飛', '挑起後追加一刺', '橫劈範圍加大', '挑得更高、擊飛更遠', '擊飛後再補一記長刺'],
    skill_sorin: ['一文字', '沿直線一路貫穿，走過的路上依序炸開', '距離 +50%', '被貫穿的敵人變慢', '路上的炸開也造成傷害', '炸開變成一整排地裂'],
    ultimate_ryuga: ['天沼矛', '槍擺三下，接十連刺，最後一刺長距離穿透，連刺途中前方落下小雷', '收尾改成一道巨雷', '傷害 +25%'] };
  const MVD = G.DATA['307_yari_rework'].MVD;

  function boot() { const W = G.WPN, MV2 = G.MV2, KT = G.KT, SF = G.SLASHFX, YF = G.YFX, NF = G.NDFX;
    if (!W || !W.BY || !W.BY.yari || !W.LIST || !W.slots || !MV2 || !MV2.D || !MV2.D.yari || !KT || !KT.ST || !SF || !SF.free || !YF || !YF.RUN || !NF || !NF.fly || !W.unit || !G.BUFF) return G.WAIT(boot, 80);
    const H = G.H, SC = G.SC, IN = G.IN, HH = G.FN.hh, S = G.FN.depth, K = G.FN.hhAt, lv = () => (W.mvLv ? W.mvLv() : 1);
    const alive = G.FN.alive, stop = G.FN.hitstop, shake = G.FN.shake;
    const tag = (txt, col) => G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 10, v: txt, t: 0, col: col || '#f3e6c0' });
    const unitAct = n => { const u = W.unit(); return u && u.act && u.act[n]; };
    /* ---------- 特效：直刺（探海長刺元件）、槍影連擊、橫掃（新刀光） ---------- */
    function stab(c, len, ang, big, o) { o = o || {}; const k = c.hh; SF.stab('ng_C1', H.x + c.f * 0.2 * k, H.y - (H.hop || 0) - (o.cy || 0.55) * k, c.f, len * k, ang || 0, { big: big || 1, life: 360, yr: o.yr }); }   /* r3.741.0 o.yr＝交接圖號（外形照長槍交接，畫法走原本刀光） */   /* r3.528.0：跟刀光同一套上色 */
    function combo(c, len, ang) { const k = c.hh, y = H.y; SF.stab('yr_combo', H.x + c.f * Math.cos(ang) * 0.15 * k, y - 0.55 * k + Math.sin(ang) * 0.1 * k, c.f, len * k, ang + rnd(-0.06, 0.06), { yr: 'S02', sy: rnd(0.3, 0.42), life: 200, sx0: 0.35, noFx: Math.random() < 0.7 }); }
    const sweep = (c, o) => SF.free(Object.assign({ x: H.x, y: H.y, f: c.f, cy: 0.5, sq: 0.36, rot: 0, r: 1.6, w: 0.36, dur: 5, life: 16, trail: 2.8, lv: 'heavy' }, o));
    const line = (c, o) => c.hit(Object.assign({ shape: 'line', len: 2.0, w: 0.4, m: 1.0, lv: 'mid', kind: 'pierce' }, o)) || [];
    const ST = c => KT.ST(c), S0 = c => { const m = c.a.mvx; if (m._s === undefined) m._s = Math.max(2, Math.min(ST(c), c.a.T - 3)); return m._s; };
    const swap = (c, n) => { const m = c.a.mvx; if (!m._r) { m._r = 1; const r = unitAct(n); if (r) c.a.r = r; } };
    const nearF = (c, R) => { let b = null, bd = 1e9; for (const e of G.E) { if (!alive(e) || e.delay > 0) continue; const dx = (e.x - H.x) * c.f, d = Math.hypot(e.x - H.x, (e.y - H.y) * 1.5); if (dx > -0.2 * c.hh && d < R * c.hh && d < bd) { bd = d; b = e; } } return b; };

    /* ================= 特技移除、說明 ================= */
    const clean = () => { const L = W.LIST.find(x => x.id === 'yari'), B = W.BY.yari;
      for (const o of [L, B]) if (o && o.sk && o.sk.some(s => DROP.has(s.id))) o.sk = o.sk.filter(s => !DROP.has(s.id));
      if (B && B.SK) for (const id of DROP) delete B.SK[id];
      for (const o of [L, B]) if (o && o.sk) for (const s of o.sk) { const v = SKT[s.id]; if (!v) continue; if (s.n !== v[0]) s.n = v[0]; s.d = v[1]; s.d3 = v[2]; s.d5 = v[3]; if (v[4]) { s.d7 = v[4]; s.d10 = v[5]; } }
      const U2 = MV2.U && MV2.U.yari; if (U2) for (const k in SKT) if (U2[k] && U2[k].n !== SKT[k][0]) U2[k].n = SKT[k][0];
      const MD = MV2.D.yari; for (const id in MVD) { if (MD[id] && MD[id].d !== MVD[id]) MD[id].d = MVD[id]; if (B && B.mv) for (const m of B.mv) if (m.id === id && m.d !== MVD[id]) m.d = MVD[id]; } };
    clean(); setInterval(clean, 1000);
    { const s0 = W.slots; W.slots = function () { const sl = s0.apply(this, arguments);
        try { if (sl && W.curId() === 'yari') for (const k of ['A', 'B']) if (sl[k] && DROP.has(sl[k])) { sl[k] = null; const B = W.BY.yari, nx = B.sk.find(s => s.t === '技' && W.lv(s.id) >= 1 && s.id !== sl.A && s.id !== sl.B); if (nx) sl[k] = nx.id; if (G.SAVE && G.SAVE.markDirty) G.SAVE.markDirty(); } } catch (e) { console.warn('yrrw', e); }
        return sl; }; }

    /* ================= 技（G.YFX.RUN 由 116 每格掛上） ================= */
    const R = YF.RUN, OLD_SENSO = R.skill_senso, LV = G.FN.moveLv, MXX = MV2.mx;
    /* 奧義天沼矛：原本槍花繚亂的打法（電光不變）。Lv1＝原 Lv7、Lv3＝原 Lv10（收尾巨雷）、Lv5 傷害 +25% */
    R.ultimate_ryuga = function (c, t) { const m = c.a.mvx, L = m._ul || (m._ul = m.lv || 1); if (t <= 1 && L >= 5 && !m._mu) { m._mu = 1; c.mul *= 1.25; } m.lv = L >= 3 ? 10 : 7; try { return OLD_SENSO.call(this, c, t); } finally { m.lv = L; } };
    /* 一番槍：蓄勢 → 突進（撞到的敵人頂在槍尖一路推）→ 連刺 */
    R.skill_ryusei = function (c, t) { const lv = LV(c), k = c.hh, m = c.a.mvx, n = 3 + (lv >= 3) + (lv >= 5) + (lv >= 10 ? 2 : 0), D = lv >= 3 ? 3.2 : 2.5, t0 = 12, t1 = t0 + 12, ts = t1 + 4;
      if (t === 1) { c.a.T = ts + n * 7 + 18; m.sk = []; m.bt = [[t0, 'pull', 'stab', 'stab', 11]]; for (let i = 0; i < n; i++) m.bt.push([ts + i * 7, 'pull', i % 2 ? 'stab2' : 'stab', 'stab2', i === n - 1 ? 6 : 4]); }
      MXX.beat(c, t, m.bt); if (t >= t0 && t < t1 && (t - t0) % 4 === 0) { MXX.beam(c, 1.9, 0, { w: 0.55, hold: 60 }); NF.cone(H.x + c.f * 1.0 * k, H.y - 0.52 * k, k, c.f, 1.1, 0.5); }   /* 槍尖頂著一道錐形槍芒往前推 */
      if (t < t0 && t % 3 === 0) NF.dust(H.x - c.f * 0.2 * k, H.y, k, 0.35);
      if (t >= t0 && t < t1) { { let st = D / 12;   /* r3.832.0：推不動的（頭目、背後沒路）擋在前面 → 停在槍尖距離（0.95 個身高），不再衝到背後讓連刺落空 */
          for (const e of G.E) { if (!alive(e) || !(e.boss || e.bb || e._yrStop === c.a) || Math.abs(e.y - H.y) > k * 0.6) continue; const gap = (e.x - H.x) * c.f / k; if (gap > 0) st = Math.min(st, Math.max(0, gap - 0.95)); } if (st > 0) c.move(st, 0); } c.inv(4); if (t % 2) c.ghost(8); if (t % 3 === 0) NF.dust(H.x - c.f * 0.3 * k, H.y, k, 0.45);
        for (const e of c.hit({ shape: 'circle', x: H.x + c.f * 0.8 * k, y: H.y, r: 0.75, m: 0.6, lv: 'mid', kind: 'pierce', stun: 70, skip: m.sk })) m.sk.push(e);
        for (const e of m.sk) if (alive(e) && !e.boss && !e.bb) { const tx = H.x + c.f * (0.85 + 0.25 * (e.ratio || 1)) * k; if (SC.walkable(tx, e.y)) e.x = tx; else e._yrStop = c.a; e.y += (H.y - e.y) * 0.25; e.kb = 0; e.stun = Math.max(e.stun || 0, 40); }   /* 頂在槍尖一路推 */
        if (t === t0) stab(c, 1.3, 0, 1.1, { yr: 'S01' }); }
      for (let i = 0; i < n; i++) if (t === ts + i * 7) { const last = i === n - 1, len = last && lv >= 10 ? 3.2 : 2.0, a = last ? 0 : Math.sin(i * 1.9) * 0.12; stab(c, len * 1.1, a, last ? 1.9 : 1.3, last ? {} : { yr: 'S02' }); MXX.beam(c, last ? len + 0.9 : len + 0.3, a, { w: last ? 0.62 : 0.36, hold: last ? 280 : 70 });
        const hs = line(c, { len, ang: a, m: last ? 1.2 : 0.5, lv: last ? 'heavy' : 'light', kb: last ? 2.4 : 0 }); if (last) { stop(6); shake(5); if (lv >= 7) for (const e of hs) NF.fly(e, 1.2, 2.6, c.f); } } };
    /* 槍花繚亂：槍影連擊（只打前方）。Lv3 時間 ×1.5、Lv5 距離 ×1.5、Lv7 前方扇形、Lv10 時間再 ×1.5＋扇形更密＋收尾重刺（r3.609.0） */
    R.skill_senso = function (c, t) { const lv = LV(c), m = c.a.mvx, Dn = lv >= 10 ? 144 : lv >= 3 ? 96 : 64, len = lv >= 5 ? 3.15 : 2.1;
      const dirs = lv >= 10 ? [0, -0.3, 0.15, -0.15, 0.3] : lv >= 7 ? [0, -0.22, 0.22] : [0], t0 = 8, te = t0 + Dn;
      if (t === 1) { c.a.T = te + (lv >= 10 ? 26 : 14); m.i = 0; const r = unitAct('double_thrust'); if (r) c.a.r = r; }
      if (t < te) c.a.animMs = 150 + ((t * TK * 2.4) % 420);   /* 連刺動作循環 */
      if (t >= t0 && t < te && (t - t0) % 3 === 0) { const a = dirs[m.i++ % dirs.length]; const q = (t - t0) / Dn, sp = 0.05 + 0.24 * q; combo(c, len, a); for (let j = 0; j < (q > 0.5 ? 3 : 2); j++) combo(c, len * rnd(0.72, 1.02), a * (0.6 + 0.4 * q) + rnd(-sp, sp)); if ((t - t0) % 6 === 0) MXX.beam(c, len * rnd(0.9, 1.05), a + rnd(-sp, sp) * 0.6, { w: 0.2 + 0.12 * q, hold: 30, cy: 0.52 + rnd(-0.1, 0.1) });   /* 一大束槍影：由窄變寬、越刺越密 */
        line(c, { len, ang: a, w: 0.45, m: 0.16, lv: 'light' }); if ((t - t0) % 12 === 0) shake(1); }
      if (lv >= 10 && t === te + 6) { c.a.animMs = undefined; MXX.pose(c, 'stab'); stab(c, 4.4, 0, 2.1); MXX.beam(c, 4.8, 0, { w: 0.75, hold: 300 }); line(c, { len: 4.2, m: 1.4, lv: 'heavy', kb: 2.6 }); stop(8); shake(6); } };
    /* 挑月：上挑挑起 → 橫劈擊飛 */
    R.skill_shoryu = function (c, t) { const lv = LV(c), k = c.hh, m = c.a.mvx, hi = lv >= 7, tw = lv >= 3 ? 34 : 26;
      if (t === 1) { c.a.T = tw + 24 + (lv >= 10 ? 18 : 0); m.bt = [[11, 'rise0', 'rise', 'risen', 10]]; if (lv >= 3) m.bt.push([22, 'pull', 'stab', 'stab2', 6]); m.bt.push([tw, 'back', 'side', 'side', 9]); if (lv >= 10) m.bt.push([tw + 16, 'pull', 'stab', 'stab', 10]); } MXX.beat(c, t, m.bt);
      if (t === 11) sweep(c, { a0: 1.15, a1: -1.75, r: 2.3 + lv * 0.03, sq: 1.08, rot: 0, w: 0.72, cy: 0.8, dur: 4, hold: 240 });   /* 一道直立彎月 */
      if (t === 12) { m.up = c.hit({ shape: 'sector', r: 2.0, arc: 1.7, m: 1.1, lv: 'heavy', kind: 'cut', stun: 60 }) || []; for (const e of m.up) KT.lift && KT.lift(e, hi ? 1.6 : 1.1); G.SLASHFX.fxSpr('ng_E3', H.x + c.f * 1.1 * k, H.y - 0.7 * k, { life: 420, s: 0.42, mode: 'lighter', a: 0.9, ink: 0.4 }); shake(3); }
      if (lv >= 3 && t === 22) { stab(c, 2.2, -0.55, 1.5, { yr: 'M06' }); MXX.beam(c, 2.5, -0.55, { w: 0.42, hold: 90 }); line(c, { len: 2.0, ang: -0.55, m: 0.7, lv: 'mid' }); }
      if (t === tw) { sweep(c, { a0: -2.7, a1: 1.05, r: lv >= 5 ? 2.9 : 2.3, sq: 0.36, w: 0.8, dur: 4, hold: 240 }); stop(8); shake(6);
        for (const e of c.hit({ shape: 'sector', r: lv >= 5 ? 2.4 : 1.9, arc: 2.8, m: 1.3, lv: 'heavy', kind: 'cut' }) || []) NF.fly(e, hi ? 1.3 : 0.9, hi ? 3.2 : 2.4, c.f); }
      if (lv >= 10 && t === tw + 16) { stab(c, 3.6, 0, 1.9); MXX.beam(c, 4.0, 0, { w: 0.62, hold: 280 }); stop(5); line(c, { len: 3.4, m: 1.0, lv: 'heavy' }); shake(4); } };
    /* 一文字（取代針山）：瞄準線 → 沿直線貫穿 → 路上依序炸開 */
    R.skill_sorin = function (c, t) { const lv = LV(c), k = c.hh, m = c.a.mvx, D = 4 * (lv >= 3 ? 1.5 : 1);
      if (t === 1) { c.a.T = 66 + (lv >= 10 ? 14 : 0); m.sk = []; m.x0 = H.x; const x0 = H.x, y = H.y - 0.55 * k, f = c.f;
        if (SF.yr && G.KTSLASH !== false && G.YRMESH !== false) SF.yr('S08', x0, y, f, (D + 1.2) * k, 0, { life: 240, dur: 8 }); else G.KF.add(14, 'o', (ctx, u) => { const g = Math.min(1, u / 9); ctx.strokeStyle = 'rgba(250,244,228,' + (u > 10 ? 1 - (u - 10) / 4 : 0.85) + ')'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + f * (D + 1.2) * k * g, y); ctx.stroke(); });   /* r3.741.0 一文字路徑預示：交接 S08（原本白線） */ }
      MXX.beat(c, t, [[14, 'pull', 'stab', 'stab', 13], [40, 'stab2', 'stand', 'stand', 6]]); if (t === 26) { MXX.trail(c, m.x0 - c.f * 0.3 * k, H.x + c.f * 1.4 * k, H.y, { w: 0.5, cy: 0.5, hold: 560 }); stop(4); }   /* 一條橫跨全程的直線槍光，停一拍才炸 */
      if (t >= 14 && t <= 25) { c.move(D / 12, 0); c.inv(6); if (t % 2 === 0) c.ghost(10); if (t === 14) stab(c, 1.6, 0, 1.2, { yr: 'S01' }); if (t % 3 === 0) NF.dust(H.x - c.f * 0.3 * k, H.y, k, 0.4);
        for (const e of c.hit({ shape: 'circle', r: 0.8, m: 1.2, lv: 'mid', kind: 'pierce', skip: m.sk, slow: lv >= 5 ? 40 : 0, stun: 30 }) || []) m.sk.push(e); }
      if (t === 40) { const x1 = H.x, y0 = H.y, n = lv >= 3 ? 7 : 5; for (let i = 0; i < n; i++) { const x = m.x0 + (x1 - m.x0) * (i + 0.6) / n; c.later(i * 4, () => {
            if (lv >= 10) { NF.split(x, y0, k, 1.1); c.hit({ shape: 'circle', x, y: y0, r: 1.0, m: 0.5, lv: 'heavy', kind: 'blunt', launch: 30 }); shake(3); }
            else { G.SLASHFX.fxSpr('ng_E3', x, y0 - 0.5 * k, { life: 380, s: 0.4, mode: 'lighter', a: 0.95, ink: 0.45 }); NF.dust(x, y0, k, 0.6); if (lv >= 7) c.hit({ shape: 'circle', x, y: y0, r: 0.9, m: 0.4, lv: 'mid', kind: 'pierce' }); shake(2); } }); } } };

    /* ================= 招式 ================= */
    const MX = MV2.mx;
    /* 一刺：槍芒（外形不變）＋一道收尖的刺擊光，讓每一刺都看得清楚 */
    const poke = (c, len, ang, big, o) => { stab(c, len, ang, big, o); const k = c.hh, y = H.y - (H.hop || 0) - 0.55 * k, a = ang || 0; if (SF.hasIm('ep_SL6')) G.SLASHFX.fxSpr('ep_SL6', H.x + c.f * (0.35 + len * 0.5) * k * Math.cos(a), y + Math.sin(a) * (0.35 + len * 0.5) * k, { f: c.f, rot: a * c.f, life: 210, s: NF.wide('ep_SL6', (len + 0.2) * k, H.y), sy: 0.9 * (big || 1), sx0: 0.45, sx1: 1.08, mode: 'lighter', a: 0.8, ink: 0.35 }); };
    const RUN = {
      long_pierce(c, t) { swap(c, 'dash_attack'); const s = S0(c), L = lv(), k = c.hh, m = c.a.mvx;
        if (t <= 1 || m.tx === undefined) { const e = nearF(c, 2.8 * (L >= 3 ? 1.3 : 1)); m.tx = e ? e.x - c.f * (1.0 + 0.2 * (e.ratio || 1)) * k : H.x + c.f * 1.6 * k * (L >= 3 ? 1.3 : 1); }
        if (t < s) { const u = 1 / Math.max(1, s - t), nx = H.x + (m.tx - H.x) * u; if ((m.tx - H.x) * c.f > 0 && SC.walkable(nx, H.y)) H.x = nx; if (t % 2) c.ghost(8); }
        if (t === s) { const e = nearF(c, 3.2); let len = 2.2; if (L < 5 && e) len = Math.min(2.4, Math.abs(e.x - H.x) / k + 0.15); else if (L >= 5) len = 3.0; stab(c, len, 0, 1.2, { yr: 'M01' }); line(c, { len, m: 1.2, lv: 'heavy', kb: 2.2 }); NF.dust(H.x, H.y, k, 0.5); } },
      /* 追步連點：往前小跑，邊跑邊快刺；Lv3 五下、Lv5 最後一下必暴 */
      tip_probe(c, t) { const L = lv(), k = c.hh, n = L >= 3 ? 5 : 4, S = 5, g = 5, E = S + (n - 1) * g; if (t === 1) { MX.len(c, E + 14, E + 5); NF.dust(H.x, H.y, k, 0.6); }
        if (t < E) { MX.adv(c, 0.095, 0.95); if (t % 5 === 0) NF.dust(H.x - c.f * 0.3 * k, H.y, k, 0.4); if (t % 4 === 0) c.ghost(7); c.hop(Math.abs(Math.sin(t / 5 * PI)) * 0.05); } else c.hop(0);
        const q = t < S ? 0.1 + t / S * 0.2 : t < E ? 0.32 + ((t - S) % g) / g * 0.25 : 0.4 + (t - E) / 14 * 0.6; c.clip(t < E ? 'tip_probe' : 'thrust', q); c.body(t < E + 3 ? 0.12 : 0);
        for (let i = 0; i < n; i++) if (t === S + i * g) { const last = i === n - 1, a = [-0.07, 0.06, -0.03, 0.08, 0][i]; poke(c, last ? 2.1 : 1.8, last ? 0 : a, last ? 1.1 : 0.9, { yr: last ? 'M01' : i % 2 ? 'S02' : 'M02' }); line(c, { len: last ? 2.1 : 1.8, ang: last ? 0 : a, w: 0.6, m: last ? 0.8 : 0.4, lv: last ? 'mid' : 'light', crit: L >= 5 && last }); if (last) { stop(4); shake(2); } } },
      intercept_thrust(c, t) { swap(c, 'sweep'); const s = S0(c), L = lv(), k = c.hh, m = c.a.mvx;
        if (m.tx === undefined) { const e = nearF(c, L >= 3 ? 3.4 : 2.4); m.tx = e ? e.x - c.f * 0.8 * k : H.x; m.ty = e ? e.y : H.y; }
        if (t < s) { const u = 1 / Math.max(1, s - t), nx = H.x + (m.tx - H.x) * u, ny = H.y + (m.ty - H.y) * u; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } if (t % 2) c.ghost(8); }
        if (t === s) { const R = L >= 5 ? 2.1 : 1.6; sweep(c, { a0: -2.6, a1: 1.0, r: R * 0.95, yrs: 'M03' }); c.hit({ shape: 'sector', r: R, arc: 2.7, m: 1.2, lv: 'heavy', kind: 'cut', kb: 1.4 }); NF.dust(H.x + c.f * 0.6 * k, H.y, k, 0.6); } },
      /* 穿身雙刺：刺一槍，從敵人側邊滑過去，在背後回身再刺；Lv3 背後連刺兩下 */
      double_thrust(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 5, B = 20, C = 27;
        if (t === 1) { MX.len(c, L >= 3 ? 44 : 37, L >= 3 ? 33 : 26); m.g0 = MX.goal(c, { gap: 1.0, D: 0.3, max: 0.7, X: 2.6, Y: 0.9 }); } MX.to(c, t, 1, A - 1, m.g0.x, m.g0.y);
        if (t === A) { poke(c, 2.0, 0, 1, { yr: 'M04' }); line(c, { len: 2.0, w: 0.6, m: 0.8, lv: 'mid', stun: 40 }); stop(3); } if (t === A + 4) { m.g = MX.goal(c, { past: 0.95, D: 1.7, max: 3.0, X: 2.6, Y: 1.0 }); m.y0 = H.y; m.dy = SC.walkable(H.x + c.f * k, H.y + 0.5 * k) ? 1 : -1; }
        if (m.g && t >= A + 4 && t <= B - 4) { MX.to(c, t, A + 4, B - 4, m.g.x, m.g.y); const q = (t - A - 4) / (B - 8 - A), oy = m.dy * Math.sin(q * PI) * 0.4 * k, d = oy - (m.oy || 0); if (SC.walkable(H.x, H.y + d)) { H.y += d; m.oy = oy; } c.inv(2); if (t % 2) c.ghost(9); if (t % 3 === 0) NF.dust(H.x - c.f * 0.3 * k, H.y, k, 0.5); }
        if (t === B - 3) { c.turn(-c.f); NF.dust(H.x, H.y, k, 0.8); } c.body(t < A ? 0.06 : t < B - 3 ? 0.18 : 0.06, 1, t > A + 3 && t < B - 3 ? 0.9 : 1); MX.seg(c, t, [[1, A, 'double_thrust', 0.03, 0.18], [A, A + 4, 'double_thrust', 0.22, 0.32], [A + 4, B - 3, 'slide', 0.2, 0.7], [B - 3, B, 'thrust', 0.15, 0.36], [B, C, 'thrust', 0.42, 0.7], [C, 99, 'thrust', 0.42, 1]]);
        const back = (last) => { poke(c, 2.2, last ? 0 : -0.04, 1.2, { yr: last ? 'M01' : 'M05' }); line(c, { len: 2.2, w: 0.6, m: last && L >= 3 ? 0.9 : 1.1, lv: 'heavy', kb: last && L >= 5 ? 2.4 : 0 }); stop(5); shake(3); }; if (t === B) back(L < 3); if (L >= 3 && t === C) back(1); },
      side_gap(c, t) { const s = S0(c), L = lv(), m = c.a.mvx;
        if (m.dy === undefined) { m.dy = (IN.my || 0) < -0.2 ? -1 : (IN.my || 0) > 0.2 ? 1 : (H.y > (SC.y0 + SC.y1) / 2 ? -1 : 1); if (L >= 5) c.a.T = Math.max(c.a.T, s + 10); }
        if (t < s) { c.move(0.01, m.dy * 0.045); if (L >= 3) c.inv(3); if (t % 2) c.ghost(8); }
        if (t === s) { poke(c, 2.0, 0, 1.1, { yr: 'M05' }); line(c, { len: 2.0, w: 0.7, m: 1.1, lv: 'heavy' }); }
        if (L >= 5 && t === s + 8) { poke(c, 2.0, 0.06, 1, { yr: 'S02' }); line(c, { len: 2.0, w: 0.7, ang: 0.06, m: 0.7, lv: 'mid' }); } },
      /* 挑穗追天：挑起敵人，自己跟著躍上去追刺；Lv5 再一刺把人釘回地面 */
      rising_point(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, U = 8, D = L >= 5 ? 34 : 30, top = L >= 3 ? 1.45 : 1.15;
        if (t === 1) { MX.len(c, D + 8, D + 1); m.g = MX.goal(c, { gap: 0.95, D: 0.5, max: 1.2, X: 2.6, Y: 0.9 }); } MX.to(c, t, 1, U - 2, m.g.x, m.g.y); MX.jump(c, t, U + 1, D, top); if (t > U && t < D && t % 4 === 0) c.ghost(11);
        MX.seg(c, t, [[1, U, 'rising_point', 0.05, 0.36], [U, U + 6, 'rising_point', 0.42, 0.65], [U + 6, U + 10, 'thrust', 0.2, 0.36], [U + 10, D - 6, 'thrust', 0.42, 0.7], [D - 6, D, 'fall', 0.2, 0.5], [D, 99, 'land', 0.1, 1]]); c.body(t < U ? 0.12 : t < U + 7 ? -0.3 : t < D - 6 ? -0.25 : 0, 1, t >= D && t < D + 5 ? 0.88 : 1);
        if (t === U) { poke(c, 2.0, -0.7, 1.15, { yr: 'M01' }); m.up = line(c, { len: 2.0, ang: 0, w: 0.6, m: 0.9, lv: 'heavy', kind: 'cut' }); for (const e of m.up) KT.lift && KT.lift(e, L >= 3 ? 2.0 : 1.4); NF.dust(H.x + c.f * 0.8 * k, H.y, k, 1.0); stop(4); shake(3); }
        const air = (a, len, mm, yr) => { poke(c, len, a, 1.1, { yr }); for (const e of m.up || []) if (alive(e) && Math.abs(e.x - H.x) < 2.8 * k) { G.hitN(c.a, () => G.damageOni(e, mm * c.mul, true, false)); G.VX.impact(e, 'heavy', 'pierce'); } stop(4); shake(3); };
        if (t === U + 10) air(-0.55, 2.0, 0.6, 'M05'); if (L >= 5 && t === U + 18) { air(0.5, 2.0, 0.8, 'M01'); for (const e of m.up || []) if (alive(e)) { e.lzv = -Math.abs(e.lzv || 0) - 26; c.later(4, () => { NF.split(e.x, e.y, K(e.y), 0.9); e.stun = Math.max(e.stun || 0, 40); }); } } if (t === D) { NF.dust(H.x, H.y, k, 1.0); shake(2); } },
      /* 盤槍掃：槍身繞腰轉兩圈往前走，把周圍掃倒 */
      ground_sweep(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, R = L >= 3 ? 2.1 : 1.65, A = 8, B = 19;
        if (t === 1) { MX.len(c, 36, 26); m.f0 = c.f; } if (t < B) { MX.adv(c, 0.055, 0.7); if (t % 4 === 0) NF.dust(H.x, H.y, k, 0.55); } if (t >= A - 2 && t < B + 4 && t % 4 === 0) { m.sf = -(m.sf || m.f0); H.face = m.sf; } if (t === B + 4) c.turn(m.f0);
        const go = (id, mm) => { H.face = m.f0; c.a.face0 = m.f0; sweep(c, { a0: PI, a1: -PI * 1.02, r: L >= 3 ? 1.65 : 1.4, sq: 0.3, cy: 0.35, dur: 7, life: 18, trail: 3.6, yrs: id }); if (G.HIMP) G.HIMP.onSwing(c.a, 0, 'slash'); NF.shockDust(H.x, H.y, k, R / 2.1); for (const e of c.hit({ shape: 'circle', r: R, m: mm, lv: 'mid', kind: 'cut', slow: 40 }) || []) if (L >= 5) { e.stun = Math.max(e.stun || 0, 70); KT.lift && KT.lift(e, 0.25); KT.tag && KT.tag(e, '倒地', '#f3e6c0'); } stop(3); shake(3); };
        if (t === A) go('M07', 0.75); if (t === B) go('A09', 0.85); MX.seg(c, t, [[1, A, 'ground_sweep', 0.05, 0.36], [A, B, 'ground_sweep', 0.42, 0.58], [B, 99, 'ground_sweep', 0.46, 1]]); c.body(t < B ? 0.06 : 0, 1, t < B + 4 ? 0.95 : 1); },
      /* 天墜石突：撐竿躍上高空，槍尾朝下砸進地面；Lv5 落地震波擊退四周 */
      shaft_break(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, U = 6, D = 28;
        if (t === 1) { MX.len(c, L >= 5 ? 48 : 42, L >= 5 ? 38 : 33); m.g = MX.goal(c, { gap: 0.4, D: 1.3, max: 2.4, X: 3.2, Y: 1.0 }); if (G.FXREAD && G.FXREAD.landPrev) G.FXREAD.landPrev(m.g.x + c.f * 0.4 * k, m.g.y, D); } if (t === U - 1) { NF.dust(H.x + c.f * 0.4 * k, H.y, k, 1.2); NF.split(H.x + c.f * 0.4 * k, H.y, k, 0.5); }
        MX.to(c, t, U, D - 3, m.g.x, m.g.y); MX.jump(c, t, U, D, 2.0); if (t > U && t < D - 4) { c.inv(2); if (t % 4 === 0) c.ghost(12); }
        MX.seg(c, t, [[1, U, 'shaft_break', 0.03, 0.15], [U, U + 8, 'jump_start', 0.7, 1], [U + 8, D - 3, 'shaft_break', 0.12, 0.34], [D - 3, D, 'shaft_break', 0.36, 0.44], [D, 99, 'shaft_break', 0.5, 1]]); c.body(t < U ? 0.15 : t < U + 9 ? -0.35 : t < D - 3 ? -0.1 : t < D + 4 ? 0.1 : 0, 1, t >= D && t < D + 8 ? 0.84 : 1);
        if (t === D) { const x = H.x + c.f * 0.4 * k, y = H.y; m.p = [x, y]; NF.bash(x, y, k, c.f, 1.4, 0.15); NF.split(x, y, k, 1.55); NF.heave(x, y, k, 0.75); NF.impact(x, y, k, 1.2); stop(9); shake(8); c.hit({ shape: 'circle', x, y, r: 1.4, m: 1.7, lv: 'heavy', kind: 'blunt', def: L >= 3 ? 40 : 20 }); }
        if (L >= 5 && t === D + 6) { const [x, y] = m.p; NF.shockDust(x, y, k, 1.5); NF.chips(x, y, k, 1.3); shake(5); for (const e of c.hit({ shape: 'circle', x, y, r: 2.1, m: 0.7, lv: 'heavy', kind: 'blunt' }) || []) e.kb = Math.sign(e.x - x || c.f) * 2.6 * K(e.y) / 6 / (e.ratio || 1); } },
      /* 回馬槍：轉身假退兩步，猛然回身一記長刺貫穿整排；Lv3 假退時不會被打斷、Lv5 刺兩次 */
      focused_point(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, B = 15, C = 20, E2 = C + 11, big = 4.2;
        if (t === 1) { MX.len(c, L >= 5 ? 56 : 44, L >= 5 ? 45 : 34); m.f0 = c.f; const e = MX.tgt(c, 4.5, 1.2, 0.3); m.ty = e ? e.y : H.y; c.turn(-m.f0); } if (t < C && L >= 3) G.BUFF.add('armor', 1, 4);
        if (t >= 2 && t < B - 2) { c.move(0.095, 0); c.hop(Math.abs(Math.sin((t - 2) / 5.5 * PI)) * 0.08); if (t === 7 || t === 12) NF.dust(H.x, H.y, k, 0.7); } if (t === B - 2) c.hop(0); if (t === B) { c.turn(m.f0); NF.dust(H.x, H.y, k, 1.1); G.KF.mine(() => G.KF.light(H.x, H.y, 0.9, 12, 0.5, 0.5)); }
        MX.lane(c, t, B, C - 1, m.ty); MX.seg(c, t, [[1, B - 2, 'run', 0.05, 0.75], [B - 2, B, 'slide', 0.3, 0.5], [B, C, 'focused_point', 0.12, 0.36], [C, L >= 5 ? E2 - 4 : 99, 'focused_point', 0.42, L >= 5 ? 0.62 : 1], [E2 - 4, E2, 'thrust', 0.15, 0.36], [E2, 99, 'thrust', 0.42, 1]]); c.body(t < B ? 0.16 : t < C ? -0.16 : t < C + 8 ? 0.16 : 0, t >= C && t < C + 5 ? 1.05 : 1, 1);
        const go = (mm, a, last) => { if (last < 2) { const e = MX.tgt(c, 3.2, 1.0, 0), room = e ? Math.max(0, (e.x - H.x) * c.f / k - 0.9) : 1.1; for (let j = 1; j <= 4; j++) c.later(j, () => c.move(Math.min(1.1, room) / 4, 0)); } poke(c, big, a, 1.5, { yr: 'M01' }); NF.cone(H.x + c.f * 1.5 * k, H.y - 0.55 * k, k, c.f, 1, 0.4); const hs = line(c, { len: big, ang: a, w: 0.8, m: mm, lv: 'heavy' }); if (last) for (const e of hs) NF.fly(e, 1.2, 3.0, c.f); NF.dust(H.x, H.y, k, 1.2); stop(9); shake(7); };
        if (t === C) go(2.4, 0, L < 5 ? 1 : 0); if (L >= 5 && t === E2) go(1.5, 0.03, 2); },
      pulling_retreat(c, t) { swap(c, 'backstep'); const s = S0(c), L = lv(), k = c.hh;
        if (t === s) { const len = L >= 3 ? 3.4 : 2.3; poke(c, len, 0, 1, { yr: 'A04' }); const hs = line(c, { len, w: 0.5, m: 1.0, lv: 'mid', stun: L >= 5 ? 60 : 20 }), f = c.f;
          for (const e of hs) { if (e.boss || e.bb) continue; for (let j = 1; j <= 8; j++) c.later(j, () => { if (!alive(e)) return; const tx = H.x + f * 0.75 * k; if (SC.walkable(e.x + (tx - e.x) * 0.35, e.y)) e.x += (tx - e.x) * 0.35; e.y += (H.y - e.y) * 0.3; e.kb = 0; }); }
          for (let j = 1; j <= 6; j++) c.later(j, () => { const nx = H.x - f * 0.5 * k / 6; if (SC.walkable(nx, H.y)) H.x = nx; }); if (L >= 5) for (const e of hs) KT.tag && KT.tag(e, '暈', '#f3e6c0'); } },
      /* 撐竿越：插槍撐竿，從敵人頭頂飛過去，落地回身一刺；Lv5 再補一槍 */
      fixed_line(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, U = 6, D = 26, S = D + 6, S2 = S + 8;
        if (t === 1) { MX.len(c, L >= 5 ? S2 + 14 : S + 14, L >= 5 ? S2 + 5 : S + 5); m.g = MX.goal(c, { past: 0.95, D: 2.0, max: 3.4, X: 3.0, Y: 1.0 }); if (L >= 3) { G.BUFF.add('dr', 15, 1800); tag('減傷 +15%'); } } if (t === U - 1) { NF.dust(H.x + c.f * 0.4 * k, H.y, k, 1.2); NF.split(H.x + c.f * 0.45 * k, H.y, k, 0.55); shake(2); }
        MX.to(c, t, U, D - 1, m.g.x, m.g.y, 1); MX.jump(c, t, U, D, 1.75); if (t > U && t < D) { c.inv(2); if (t % 3 === 0) c.ghost(12); } if (t === D) { NF.dust(H.x, H.y, k, 1.1); shake(3); } if (t === D + 2) c.turn(m.g.e ? Math.sign(m.g.e.x - H.x) || -c.f : c.f);
        const q = MX.cl((t - U) / (D - U)); c.body(t < U ? 0.12 : t < D ? -0.5 + q * 0.8 - Math.sin(q * PI) * 0.6 : t < S ? 0 : 0.1, 1, t >= D && t < D + 5 ? 0.86 : 1); MX.seg(c, t, [[1, U, 'fixed_line', 0.1, 0.4], [U, D - 4, 'jump_start', 0.7, 1], [D - 4, D, 'fall', 0.2, 0.5], [D, S - 3, 'land', 0.2, 0.7], [S - 3, S, 'thrust', 0.2, 0.36], [S, L >= 5 ? S2 - 3 : 99, 'thrust', 0.42, L >= 5 ? 0.6 : 1], [S2 - 3, S2, 'thrust', 0.3, 0.38], [S2, 99, 'thrust', 0.42, 1]]);
        const go = (yr, mm, last) => { poke(c, 2.4, 0, 1.2, { yr }); line(c, { len: 2.4, w: 0.6, m: mm, lv: 'heavy', kb: last ? 1.6 : 0 }); stop(6); shake(4); }; if (t === S) go('M01', 1.8, L < 5); if (L >= 5 && t === S2) go('M04', 1.0, 1); } };

for (const id of ['tip_probe', 'double_thrust', 'rising_point', 'ground_sweep', 'shaft_break', 'focused_point', 'fixed_line']) RUN[id] = MX.from1(RUN[id]);   /* 第 1 格才開始動 */
        /* 柄返（唯一反擊）：前 16 格槍桿頂出去接招，接到就滑到側面迴旋一掃；沒接到也會掃出去 */
    const SG = MX.from1(function (c, t) { const m = c.a.mvx, L = lv(), k = c.hh, R = L >= 3 ? 2.15 : 1.7; m.t = t; if (t === 1) { MX.len(c, 36, 26, 0); NF.dust(H.x, H.y, k, 0.5); }
      if (m.ctr) { const u = t - m.c0; if (u === 1) { NF.bash(H.x + c.f * 0.6 * k, H.y, k, c.f, 1.1); m.y1 = MX.okY(H.y, (SC.walkable(H.x, H.y + 0.6 * k) ? 1 : -1) * 0.5 * k); } if (u >= 1) MX.lane(c, u, 1, 6, m.y1); MX.go(c, u, 1, 6, 0.4); if (u < 7 && u % 2) c.ghost(9); MX.seg(c, u, [[0, 7, 'counter', 0.15, 0.4], [7, 99, 'ground_sweep', 0.44, 1]]);
        if (u === 7) { sweep(c, { a0: PI, a1: -PI * 1.02, r: L >= 3 ? 1.65 : 1.4, sq: 0.38, dur: 6, life: 18, trail: 3.6, yrs: 'A09' }); if (G.HIMP) G.HIMP.onSwing(c.a, 0, 'slash'); NF.shockDust(H.x, H.y, k, R / 1.7); for (const e of c.hit({ shape: 'circle', r: R, m: 2.6, lv: 'heavy', kind: 'cut', stun: 30 }) || []) e.kb = Math.sign(e.x - H.x || c.f) * 2.6 * K(e.y) / 6 / (e.ratio || 1); stop(9); shake(6); } return; }
      if (t === 17) { c.a.kind = 'skill'; H.st = 'skill'; H.guard = false; m.g = MX.goal(c, { gap: 0.8, D: 0.4, max: 1.1, X: 2.8, Y: 1.0 }); } MX.go(c, t, 2, 8, 0.25); if (m.g) MX.to(c, t, 17, 20, m.g.x, m.g.y); MX.seg(c, t, [[1, 17, 'shaft_gate', 0.08, 0.4], [17, 21, 'sweep', 0.2, 0.4], [21, 99, 'sweep', 0.45, 1]]); c.body(t < 9 ? 0.1 : 0);
      if (t === 21) { sweep(c, { a0: -2.6, a1: 1.0, r: 1.6, yrs: 'M03' }); if (G.HIMP) G.HIMP.onSwing(c.a, 0, 'slash'); c.hit({ shape: 'sector', r: 1.8, arc: 2.7, m: 1.4, lv: 'heavy', kind: 'cut', kb: 1.2 }); NF.dust(H.x + c.f * 0.7 * k, H.y, k, 0.8); stop(4); shake(3); } });
    const SGC = function (c, e) { const m = c.a.mvx; if (m.ctr || (m.t || 0) > 16) return; m.ctr = 1; m.c0 = m.t || 1; c.a.T = m.c0 + 32; if (c.a.c) c.a.c.cx = [m.c0 + 21, m.c0 + 21]; MX.keep(c, m.c0 + 14); c.inv(22); if (e) c.turn(Math.sign(e.x - H.x) || c.f); if (lv() >= 5) { const d = G.RPG.d(); if (d) d.qi = Math.min(100, (d.qi || 0) + 10); tag('氣力 +10'); } G.KF.mine(() => G.KF.light(H.x, H.y, 1.1, 14, 0.55, 0.6)); KT.tag && KT.tag(e, '擋', '#f3e6c0'); };
    /* 秘傳（不含奧義）：169 的雷槍氣（紫色電光）改成新刺擊元件，秘傳不帶屬性 */
    { const hdOn = () => { const A = H.act; return W.curId() === 'yari' && A && A.mvx && A.mvx.hd && SF.ready(); }, Y = YF;
      const wrap = (name, alt) => { const f0 = Y[name]; if (typeof f0 !== 'function') return; Y[name] = function () { if (hdOn()) { try { return alt.apply(this, arguments); } catch (e) { } } return f0.apply(this, arguments); }; };
      const yid = len => len < 2.2 ? 'M02' : len < 3.5 ? 'M04' : 'P05';   /* r3.741.0 秘傳刺光：依長度取交接圖（點星／雙穗／御手杵） */
      wrap('thrust', o => { const f = o.face || o.f || 1, k = K(o.y), big = o.big || 1; SF.stab('ng_C1', o.x + f * 0.1 * k, o.y - (o.cy || 0.55) * k, f, (o.len || 1.8) * k * 0.95, o.ang || 0, { big: 1.1 * big, life: 320, yr: yid(o.len || 1.8) }); });
      wrap('pierce', (x, y, f, ang, big) => { SF.fxSpr('ng_E3', x, y, { life: 320, s: 0.35 * (big || 1), mode: 'lighter', a: 0.95, ink: 0.4 }); });
      wrap('spark', (x, y) => { SF.fxSpr('ng_E3', x, y, { life: 300, s: 0.3, mode: 'lighter', a: 0.9, ink: 0.35 }); });
      wrap('rise', (x, y, d, s2) => { const k = K(y); SF.stab('ng_C1', x, y, 1, 2.6 * k * (s2 || 1), -PI / 2, { big: 1.2, life: 360 }); });
      wrap('strike', (x, y, k) => { SF.stab('ng_C1', x, y - 4.5 * k, 1, 4.4 * k, PI / 2, { big: 1.3, life: 300, noFx: 1 }); SF.fxSpr('ng_E3', x, y - 0.3 * k, { life: 360, s: 0.45, mode: 'lighter', a: 0.95, ink: 0.4 }); NF.dust(x, y, k, 0.8); });
      wrap('held', () => null); wrap('guard', () => null); wrap('tb', () => null);
      const VT = G.VX.thrust; G.VX.thrust = function (o) { const mv = o && H.act && H.act.mvx && !H.act.mvx.norm && W.curId() === 'yari';   /* 招式命中後的追擊刺（點星）也走新刀光，不再是固定紫色的舊雷槍 */
        if ((hdOn() || mv) && o) { try { const f = o.face || o.f || 1, k = K(o.y), big = o.big || 1; SF.stab('ng_C1', o.x + f * 0.1 * k, o.y - (o.cy || 0.55) * k, f, (o.len || 1.8) * k, o.ang || 0, { big: 1.1 * big, life: Math.max(240, (o.life || 10) * 30), yr: yid(o.len || 1.8) }); return null; } catch (e) { } }
        const A = H.act; if (o && A && W.curId() === 'yari' && A.kind === 'ult' && SF.yr && G.KTSLASH !== false && G.YRMESH !== false) { try { A._yrn = (A._yrn || 0) + 1; const f = o.face || o.f || 1, k = K(o.y); A._ndk = 1; SF.stab('ng_C1', o.x + f * 0.1 * k, o.y - (o.cy || 0.55) * k, f, (o.len || 1.8) * k, o.ang || 0, { big: o.big || 1, life: Math.max(240, (o.life || 10) * 30), yr: A._yrn % 10 === 0 ? 'U05' : 'U04' }); return null; } catch (e) { } }   /* r3.741.0 奧義天沼矛：前九刺 U04、第十刺 U05 */
        return VT.apply(this, arguments); }; }
    G.YRW = Object.assign({ fixed_line: 1, shaft_gate: 1 }, RUN);
    const apply = () => { const D = MV2.D && MV2.D.yari; if (!D) return; for (const id in RUN) if (D[id] && D[id].run !== RUN[id]) D[id].run = RUN[id];
      { const d = D.fixed_line; if (d && (d.counter || d.kind)) { delete d.counter; d.kind = undefined; } }   /* 撐竿越已改成攻擊招，不留架勢 */
      const h = D.shaft_gate; if (h && h.run !== SG) { h.run = SG; h.counter = SGC; h.kind = 'guard'; } };
    apply(); { const hs1 = G.heroStep; G.heroStep = function () { if (W.curId() === 'yari') try { apply(); } catch (e) { } return hs1.apply(this, arguments); }; }
  }
  boot();
}));

/* ■ 308_kat_lv
 * 依賴    : 109_katana（G.KT.ST）、305_kat_rework、304_slashfx（刀光走 KF.smear → 新刀光）、306（G.NDFX 揚塵／震飛）
 */
G.MOD(2880, '308_kat_lv', (function () {
  'use strict';
  const MVD = G.DATA['308_kat_lv'].MVD;
  function boot() { const MV2 = G.MV2, KT = G.KT, W = G.WPN, NF = G.NDFX; if (!MV2 || !MV2.D || !MV2.D.katana || !KT || !KT.ST || !G.KF || !G.KF.smear || !W || !W.BY || !W.BY.katana || !NF || !NF.fly) return G.WAIT(boot, 80);
    const H = G.H, K = G.FN.hhAt, lv = () => (W.mvLv ? W.mvLv() : 1), ST = c => KT.ST(c), PI = Math.PI;
    const alive = G.FN.alive, stop = G.FN.hitstop, shake = G.FN.shake;
    const sw = (c, o) => { const O = Object.assign({ r: 1.3, w: 0.34, sq: 0.32, sw: 4, life: 13, a0: -2.6, a1: 1.0, trail: 2.4, hf: 0, lv: 'mid', arc: 2.6 }, o);
      if (O.kt && KT.on && KT.on()) KT.kts(O.kt, H.x, H.y, O.ktf || c.f); else G.KF.smear({ x: H.x, y: H.y, cy: 0.55, f: c.f, r: O.r, sq: O.sq, rot: O.rot || 0, a0: O.a0, a1: O.a1, w: O.w * 1.2, dur: Math.max(3, O.sw), life: O.life + 4, trail: O.trail, tier: O.lv === 'heavy' ? 1 : 0, lit: 1 });   /* r3.738.0：o.kt＝打刀交接元件 */
      return c.slash(Object.assign({}, O, { life: 0, shat: 0 })) || []; };
    const kton = () => !!(KT.on && KT.on());
    const FX = (img, x, y, o) => G.SLASHFX && G.SLASHFX.fxSpr && G.SLASHFX.fxSpr(img, x, y, o);
    const S0 = c => { const m = c.a.mvx; if (m._s0 === undefined) m._s0 = ST(c); return m._s0; };
    /* ================= 重做的 7 招（r3.836.0）：每招都有身法；刀光用原本的交接外形，只換擺放位置 ================= */
    const MX = MV2.mx, TAU = PI * 2, FXS = (img, x, y, o) => G.SLASHFX.fxSpr(img, x, y, o);
    /* 一刀：刀光（id＝交接外形）＋判定；空中出刀跟著人的高度 */
    const cut = (c, id, h, f) => { f = f || c.f; const y = H.y - (H.hop || 0); if (kton()) KT.kts(id, H.x, y, f); else G.KF.smear({ x: H.x, y, cy: 0.55, f, r: 1.3, sq: 0.4, rot: 0, a0: -2.6, a1: 1.0, w: 0.4, dur: 4, life: 17, trail: 2.4, tier: 1, lit: 1 });
      if (G.HIMP) G.HIMP.onSwing(c.a, 0, 'slash'); return h ? c.hit(Object.assign({ shape: 'sector', r: 1.5, arc: 2.6, m: 1.0, lv: 'mid', kind: 'cut', face: f, kbDir: f }, h)) || [] : []; };
    const trail = (c, t, n, s) => { if (t % n === 0) NF.dust(H.x - c.f * 0.3 * c.hh, H.y, c.hh, s || 0.45); };
    /* 往前推出去的斬風波（貼地）：外形用打刀的地面斬風 */
    const wave = (c, f, len, h) => { const k = c.hh, x0 = H.x, y = H.y, n = Math.max(1, Math.round(len / 1.25)); for (let i = 0; i < n; i++) c.later(i * 3, () => { const x = x0 + f * (0.1 + i * 1.15) * k; if (kton()) KT.kts('M03', x, y, f); else FXS('ng_D1', x, y - 0.04 * k, { f, life: 420, s: 0.6, sy: 0.75, sx0: 0.35, sx1: 1.25, ax: 0, mode: 'lighter', a: 0.9, ink: 0.5 }); NF.dust(x + f * 0.8 * k, y, k, 0.5); });
      return c.hit(Object.assign({ shape: 'line', x: x0, y, len, w: 0.5, m: 1.0, lv: 'mid', kind: 'cut', face: f, kbDir: f }, h)) || []; };
    const RUN = {
      /* 潛身斬：壓低從敵人腳邊滑過去，沿路斬腿，滑到身後回身 */
      low_probe(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 13;
        if (t === 1) { MX.len(c, 28, 19); m.g = MX.goal(c, { past: L >= 3 ? 1.2 : 0.75, D: L >= 3 ? 2.85 : 1.9, max: L >= 3 ? 3.9 : 2.6, X: L >= 3 ? 3.4 : 2.4, Y: 0.9 }); m.sk = []; NF.dust(H.x, H.y, k, 0.9); }
        MX.seg(c, t, [[1, 4, 'low_probe', 0.1, 0.3], [4, A + 1, 'slide', 0.2, 0.75], [A + 1, 99, 'low_probe', 0.5, 1]]); MX.to(c, t, 2, A, m.g.x, m.g.y);
        if (t <= A) { c.body(0.1, 1.05, 0.8); c.inv(2); trail(c, t, 2, 0.45); if (t % 3 === 0) c.ghost(10); if (t >= 4) for (const e of c.hit({ shape: 'circle', r: 0.85, m: 1.0, lv: 'mid', kind: 'cut', slow: 40, stun: L >= 5 ? 60 : 0, skip: m.sk }) || []) { m.sk.push(e); NF.dust(e.x, e.y, K(e.y), 0.6); KT.tag && KT.tag(e, L >= 5 ? '暈' : '緩速', '#9fd0ff'); } } else c.body(0);
        if (t === 4) cut(c, 'M03'); if (t === 8) cut(c, 'M06'); if (t === A + 2) { NF.dust(H.x, H.y, k, 0.8); MX.face(c, m.g.e); } },
      /* 昇月斬：貼近旋身上挑，自己跟敵人一起騰空；Lv5 空中再劈一刀 */
      rising_disrupt(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, U = 7, top = L >= 3 ? 1.2 : 0.95, D = L >= 3 ? 27 : 25;
        if (t === 1) { MX.len(c, D + 8, D + 1); m.g = MX.goal(c, { gap: 0.5, D: 0.7, max: 1.3, X: 2.2, Y: 0.8 }); }
        MX.to(c, t, 1, U - 1, m.g.x, m.g.y); MX.jump(c, t, U, D, top);
        MX.seg(c, t, [[1, U, 'rising_disrupt', 0.08, 0.36], [U, U + 8, 'rising_disrupt', 0.42, 0.72], [U + 8, D - 6, 'air', 0.2, 0.6], [D - 6, D, 'fall', 0.2, 0.5], [D, 99, 'land', 0.1, 1]]);
        c.body(t < U ? 0.14 : t < U + 8 ? -0.2 : t < D ? -0.2 * (1 - (t - U - 8) / (D - U - 8)) : 0, 1, t < U ? 0.94 : t >= D && t < D + 5 ? 0.88 : 1);
        if (t === U) { m.up = cut(c, 'M04', { r: 1.5, arc: 2.4, m: 1.2, lv: 'heavy' }); for (const e of m.up) KT.lift && KT.lift(e, L >= 3 ? 1.9 : 1.3); NF.dust(H.x, H.y, k, 1.1); stop(4); shake(3); } if (t === U + 3 || t === U + 6) c.ghost(12);
        if (L >= 5 && t === U + 11) { c.clip('attack_2', 0.5); cut(c, 'A07', { r: 1.6, arc: 2.6, m: 1.1, lv: 'heavy' }); stop(5); shake(3); }
        if (t === D) { NF.dust(H.x, H.y, k, 1.0); shake(2); } },
      /* 旋步分月：踏步斬前方，再踏一步轉身斬身後；Lv5 回頭再補一刀 */
      turning_sweep(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, R = L >= 3 ? 1.95 : 1.5, A = 8, B = 18, C = 28;
        if (t === 1) { MX.len(c, L >= 5 ? 40 : 30, L >= 5 ? 32 : 22); m.f0 = c.f; m.g = MX.goal(c, { gap: 0.5, D: 0.75, max: 1.4, X: 2.6, Y: 0.9 }); NF.dust(H.x, H.y, k, 0.6); }
        MX.to(c, t, 1, A - 1, m.g.x, m.g.y); if (t === A + 1) m.g2 = MX.goal(c, { past: 0.3, D: 0.6, max: 1.3, X: 1.6, Y: 0.8 }); if (m.g2) MX.to(c, t, A + 1, B - 3, m.g2.x, m.g2.y);
        MX.seg(c, t, [[1, A, 'turning_sweep', 0.05, 0.36], [A, A + 5, 'turning_sweep', 0.42, 0.6], [A + 5, B, 'attack_2', 0.1, 0.4], [B, L >= 5 ? C - 4 : 99, 'attack_2', 0.45, 1], [C - 4, C, 'attack_1', 0.1, 0.4], [C, 99, 'attack_1', 0.45, 1]]);
        if (t === A) { cut(c, 'M01', { r: R, arc: 2.6, m: 1.0 }); NF.dust(H.x + c.f * 0.6 * k, H.y, k, 0.6); stop(3); } if (t > A && t < B - 2 && t % 3 === 0) c.ghost(8);
        if (t === B - 3) c.turn(-m.f0); if (t === B) { cut(c, 'M02', { r: R, arc: 2.8, m: 1.2, lv: 'heavy', kb: 0.6 }); NF.dust(H.x + c.f * 0.6 * k, H.y, k, 0.8); stop(4); shake(3); }
        if (L >= 5 && t === C - 3) c.turn(m.f0); if (L >= 5 && t === C) { cut(c, 'A09', { r: R, arc: 2.8, m: 1.1, lv: 'heavy' }); stop(5); shake(3); }
        c.body(t < A ? 0.08 : t < B - 3 ? 0.05 : 0); },
      /* 交錯返織：斬著穿過敵人，回身再斬著穿回來，兩刀交叉；Lv5 站定補第三刀 */
      return_weave(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, df = L >= 3 ? 30 : 15;
        if (t === 1) { MX.len(c, L >= 5 ? 42 : 31, L >= 5 ? 33 : 23); m.f0 = c.f; m.g = MX.goal(c, { past: 0.8, D: 1.6, max: 2.6, X: 2.4, Y: 0.9 }); }
        MX.to(c, t, 3, 9, m.g.x, m.g.y); if (t === 12) { c.turn(-m.f0); m.g2 = MX.goal(c, { past: 0.8, D: 1.6, max: 2.6, X: 2.4, Y: 0.9 }); } if (m.g2) MX.to(c, t, 14, 20, m.g2.x, m.g2.y);
        MX.seg(c, t, [[1, 5, 'return_weave', 0.02, 0.2], [5, 12, 'return_weave', 0.25, 0.42], [12, 16, 'return_weave', 0.45, 0.55], [16, 26, 'return_weave', 0.6, 0.85], [26, 99, 'attack_3', 0.2, 1]]);
        if (t >= 3 && t <= 9 || t >= 14 && t <= 20) { c.body(0.16); c.inv(2); if (t % 2) c.ghost(9); trail(c, t, 3, 0.4); } else c.body(0);
        if (t === 2) { cut(c, 'M07', { shape: 'line', len: 1.9, w: 0.7, back: 0.3, m: 0.9 }); stop(3); } if (t === 13) { cut(c, 'M09', { shape: 'line', len: 1.9, w: 0.7, back: 0.3, m: 1.1, lv: 'heavy', def: df }); stop(5); shake(3); }
        if (t === 23) { const e = m.g.e || m.g2.e; if (alive(e)) MX.face(c, e); else c.turn(m.f0); }
        if (L >= 5 && t === 31) { cut(c, 'A09', { r: 1.6, m: 1.3, lv: 'heavy', kb: 2.4 }); NF.dust(H.x + c.f * 0.8 * k, H.y, k, 0.9); stop(6); shake(4); } },
      /* 落月斬：躍過敵人頭頂，空中轉身劈落；空中的敵人被砸回地面 */
      downward_finish(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, U = 5, D = 23;
        if (t === 1) { MX.len(c, L >= 3 ? 44 : 38, L >= 3 ? 35 : 30); m.f0 = c.f; m.g = MX.goal(c, { past: 0.55, D: 1.3, max: 2.9, X: 2.8, Y: 0.9 }); NF.dust(H.x, H.y, k, 1.0); }
        MX.to(c, t, U, D - 1, m.g.x, m.g.y, 1); MX.jump(c, t, U, D, 1.55); if (t > U && t < D - 3) { c.inv(2); if (t % 4 === 0) c.ghost(12); }
        if (t === 14 && m.g.e) c.turn(Math.sign(m.g.e.x - m.g.x) || c.f);   /* 越過頭頂：轉身面向敵人再劈 */
        MX.seg(c, t, [[1, U, 'jump_start', 0.1, 0.7], [U, 12, 'jump_start', 0.8, 1], [12, D - 3, 'downward_finish', 0.1, 0.34], [D - 3, 99, 'downward_finish', 0.42, 1]]);
        c.body(t < U ? 0 : t < 12 ? 0.12 : t < D - 3 ? -0.22 : t < D + 2 ? 0.2 : 0, 1, t < U ? 0.88 : t >= D && t < D + 6 ? 0.88 : 1);
        if (t === D - 2) cut(c, 'M07');
        if (t === D) { const x = H.x + c.f * 0.75 * k, y = H.y; NF.split(x, y, k, 1.25); NF.shockDust(x, y, k, 0.7); NF.impact(x, y, k, 0.9); stop(8); shake(6); const air = G.E.filter(e => alive(e) && (e.lz || 0) > 4), h = { shape: 'circle', x, y, r: 1.25, m: 1.7, lv: 'heavy', kind: 'cut', stun: 45, crit: !!c.fin, def: c.fin ? 15 : undefined };
          c.hit(Object.assign({}, h, { crit: true, skip: G.E.filter(e => !air.includes(e)) })); c.hit(Object.assign({}, h, { skip: air })); m.p = [x, y]; }
        if (L >= 3 && t === D + 6) { const [x, y] = m.p; NF.shockDust(x, y, k, 1.3); NF.chips(x, y, k, 1.2); shake(5); for (const e of c.hit({ shape: 'circle', x, y, r: 1.9, m: 0.8, lv: 'heavy', kind: 'blunt' }) || []) if (L >= 5) NF.fly(e, 1.1, 2.4, Math.sign(e.x - x) || c.f); } },
      /* 幻步三閃：敵人左前、右前、正面各閃一次各斬一刀；下一擊必暴 */
      sheathed_retreat(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, P = [5, 13, 22], OFF = [[0.75, -0.55], [0.7, 0.55], [0.5, 0]];
        if (t === 1) { MX.len(c, L >= 5 ? 44 : 38, L >= 5 ? 36 : 30); m.e = MX.tgt(c, 2.8, 1.1, 0.5); m.x0 = m.e ? m.e.x - c.f * G.bodyX(m.e) : H.x + c.f * 1.2 * k; m.y0 = m.e ? m.e.y : H.y; }
        for (let i = 0; i < 3; i++) { const p = P[i]; if (t === p - 4) { const e = alive(m.e) ? m.e : (m.e = MX.tgt(c, 2.8, 1.1, 0.5)); if (e) { m.x0 = e.x - c.f * G.bodyX(e); m.y0 = e.y; } const ex = m.x0, ey = m.y0;   /* 目標中途倒下：改找旁邊的，沒有就留在原地附近（原本會退回 x＝0，飛到地圖最左邊） */ m.tx = ex - c.f * OFF[i][0] * k; m.ty = MX.okY(H.y, ey + OFF[i][1] * k - H.y); }
          MX.to(c, t, p - 4, p - 1, m.tx, m.ty); if (t >= p - 4 && t < p) { c.ghost(14); if (L >= 3) c.inv(3); }
          if (t === p) { const last = i === 2; cut(c, ['A02', 'A03', 'A01'][i], { r: 1.6, arc: 2.9, m: last ? 1.3 : 0.7, lv: last ? 'heavy' : 'mid', kb: last ? 1.0 : 0, crit: !!c.fin, def: c.fin ? 15 : undefined }); NF.dust(H.x, H.y, k, 0.6); stop(last ? 8 : 3); if (last) { G.slowT = Math.max(G.slowT || 0, 10); shake(4); G.BUFF.add('nextCrit', 100, 300); } } }
        MX.seg(c, t, [[1, 5, 'iai_basic', 0.05, 0.3], [5, 9, 'iai_basic', 0.4, 0.55], [9, 13, 'attack_2', 0.1, 0.4], [13, 18, 'attack_2', 0.45, 0.65], [18, 22, 'iai_master', 0.1, 0.35], [22, 99, 'iai_master', 0.42, 1]]); c.body(t < 22 ? 0.1 : 0);
        if (L >= 5 && t === 29) { c.clip('attack_1', 0.5); wave(c, c.f, 3.2, { m: 1.1 }); shake(3); } },
      /* 踢月翻斬：一腳踹開敵人，借力後空翻，落地揮出斬風波追過去 */
      blade_receive(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 6, U = 9, D = 23, E = 27;
        if (t === 1) { MX.len(c, L >= 5 ? 48 : 40, L >= 5 ? 40 : 32); m.g = MX.goal(c, { gap: 0.4, D: 0.8, max: 1.6, X: 2.4, Y: 0.9 }); if (L >= 3) { G.BUFF.add('dr', 15, 1800); G.NUMS.push({ x: H.x, y: H.y - K(H.y) - 10, v: '減傷 +15%', t: 0, col: '#bfe0ff' }); } NF.dust(H.x, H.y, k, 0.6); }
        MX.to(c, t, 1, A - 1, m.g.x, m.g.y); if (t >= U && t < D) { c.inv(2); if (t % 3 === 0) c.ghost(12); } MX.go(c, t, U, D - 1, -1.25); MX.jump(c, t, U, D, 1.05);
        c.body(t < A ? 0.12 : t < U ? -0.34 : t < D ? -0.34 - (TAU - 0.34) * MX.eo((t - U) / (D - U)) : 0, 1, t >= D && t < D + 4 ? 0.88 : 1);
        MX.seg(c, t, [[1, A, 'dash_attack', 0.1, 0.3], [A, U, 'backstep', 0.1, 0.25], [U, D, 'jump_start', 0.7, 1], [D, E - 2, 'land', 0.2, 0.7], [E - 2, 99, 'combo_finish_1', 0.3, 1]]);
        if (t === A) { NF.bash(H.x + c.f * 0.65 * k, H.y, k, c.f, 1); for (const e of c.hit({ shape: 'circle', x: H.x + c.f * 0.6 * k, y: H.y, r: 1.0, m: 0.7, lv: 'heavy', kind: 'blunt', kb: 1.3, stun: 40 }) || []) NF.dust(e.x, e.y, K(e.y), 0.7); stop(6); shake(4); }
        if (t === D) { NF.dust(H.x, H.y, k, 1.0); shake(2); }
        if (t === E) { cut(c, 'M01'); wave(c, c.f, 3.6, { m: 1.3, lv: 'heavy', crit: !!c.fin, def: c.fin ? 15 : undefined }); stop(3); shake(3); } if (L >= 5 && t === E + 9) { c.clip('attack_2', 0.45); cut(c, 'M02'); wave(c, c.f, 3.6, { m: 0.9 }); shake(3); } } };
    /* 每招：pre＝原本招式之前、post＝原本招式之後（同一格） */
    const X = {
      step_cut: { pre(c, t) { const s = S0(c); if (lv() >= 5 && t >= 1 && t < s) c.move(0.6 / Math.max(1, s - 1), 0); } },
      arc_step: { pre(c, t) { const s = S0(c); if (t === 1 && lv() >= 5) c.a.T = Math.max(c.a.T, s + 12); },
        post(c, t) { const s = S0(c), L = lv(), m = c.a.mvx;
          if (t === s && m.e && alive(m.e) && L >= 3) { m.e.stun = Math.max(m.e.stun || 0, 60); KT.tag && KT.tag(m.e, '暈', '#ffd76a'); }
          if (L >= 5 && t === s + 4 && m.e) { sw(c, { a0: 1.0, a1: -2.0, sq: 0.6, rot: 0.2, r: 1.25, m: 1.6, lv: 'heavy', crit: true, kt: 'M04' }); stop(5); } } },
      leaving_cut: { pre(c, t) { const s = S0(c); if (t === 1 && lv() >= 5) c.a.T = Math.max(c.a.T, s + 40); },
        post(c, t) { const s = S0(c), L = lv(), m = c.a.mvx, k = c.hh, tb = Math.min(s + 24, c.a.T - 2); if (!m.p) return; const [x, y] = m.p;
          if (L >= 3 && t === tb) { c.hit({ shape: 'ring', x, y, r: 1.5, r0: 1.0, m: 1.2, lv: 'heavy', kind: 'cut' }); NF.dust(x, y, k, 1.2); }
          if (L >= 5 && t === tb + 12) { if (kton()) KT.kts('M08', 0, 0, -c.f, { at: [x, y - 0.56 * k] }); else FX('ng_B3', x, y - 0.5 * k, { life: 420, s: 0.55, grow: 0.5, mode: 'lighter', a: 0.85, ink: 0.4, spin: 0.03 }); c.hit({ shape: 'circle', x, y, r: L >= 3 ? 1.5 : 1.0, m: 1.6, lv: 'heavy', kind: 'cut' }); NF.dust(x, y, k, 1.2); stop(4); shake(4); } } },
      open_guard: {} };
    const MINE = {}, ORIG = {}, OCTR = { f: null };
    for (const id in X) { const x = X[id]; MINE[id] = function (c, t) { if (x.pre) try { x.pre(c, t); } catch (e) { console.warn('katlv', id, e); } const o = ORIG[id], r = o ? o.call(this, c, t) : undefined; if (x.post) try { x.post(c, t); } catch (e) { console.warn('katlv', id, e); } return r; }; }
    /* 見切：Lv3 看穿時間 0.25 → 0.4 秒；Lv5 看穿後追加一刀 */
    const MYCTR = function (c, e) { const L = lv(), t0 = H.t, perfect = t0 <= (L >= 3 ? 24 : 15); if (perfect && t0 > 15) H.t = 15; let r; try { r = OCTR.f && OCTR.f.call(this, c, e); } finally { if (H.t === 15 && t0 > 15) H.t = t0; }
      if (perfect && L >= 5 && e) { c.a.T = Math.max(c.a.T, (c.a.mvx._ct = H.t) + 16); c.later(10, () => { sw(c, { a0: 1.0, a1: -2.2, sq: 0.6, r: 1.35, m: 2.0, lv: 'heavy', crit: true, stun: 30, kt: 'M04' }); stop(6); shake(4); }); } return r; };
    for (const id in RUN) RUN[id] = MX.from1(RUN[id]);
    const apply = () => { const D = MV2.D.katana; for (const id in RUN) { const d = D[id]; if (d && d.run !== RUN[id]) { d.run = RUN[id]; if (d.counter) delete d.counter; d.kind = undefined; } } for (const id in MINE) { const d = D[id]; if (!d) continue; if (d.run !== MINE[id]) { ORIG[id] = d.run; d.run = MINE[id]; } }
      const g = D.open_guard; if (g && g.counter && g.counter !== MYCTR) { OCTR.f = g.counter; g.counter = MYCTR; }
      const B = W.BY.katana; for (const id in MVD) { if (D[id] && D[id].d !== MVD[id]) D[id].d = MVD[id]; if (B && B.mv) for (const m of B.mv) if (m.id === id && m.d !== MVD[id]) m.d = MVD[id]; } };
    apply(); setInterval(() => { try { apply(); } catch (e) { } }, 1000);
    { const hs0 = G.heroStep; G.heroStep = function () { if (W.curId() === 'katana') try { apply(); } catch (e) { } return hs0.apply(this, arguments); }; }
  }
  boot();
}));

/* ■ 309_nag_rework
 * 依賴    : 304_slashfx（free／spawnK／stab）、306（G.NDFX）、170_wskill（G.WSK.N.tornado）、109（G.KT.ST／lift）
 */
G.MOD(2890, '309_nag_rework', (function () {
  'use strict';
  const rnd = G.FN.rnd, TAU = 6.2832, PI = Math.PI;
  const DROP = new Set(['special_current', 'special_double', 'special_openpath', 'special_upright']);
  const SKT = G.DATA['309_nag_rework'].SKT;
  const MVD = G.DATA['309_nag_rework'].MVD;

  function boot() { const W = G.WPN, MV2 = G.MV2, KT = G.KT, SF = G.SLASHFX, NF = G.NDFX, WS = G.WSK;
    if (!W || !W.BY || !W.BY.naginata || !W.LIST || !W.slots || !MV2 || !MV2.D || !MV2.D.naginata || !MV2.U || !MV2.U.naginata || !KT || !KT.ST || !KT.lift || !SF || !SF.spawnK || !NF || !NF.fly || !WS || !WS.N || !W.unit || !G.BUFF) return G.WAIT(boot, 80);
    const H = G.H, SC = G.SC, IN = G.IN, HH = G.FN.hh, S = G.FN.depth, K = G.FN.hhAt, lv = () => (W.mvLv ? W.mvLv() : 1);
    const alive = G.FN.alive, stop = G.FN.hitstop, shake = G.FN.shake;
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
    const LVS = G.FN.moveLv, MXX = MV2.mx;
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
      skill_enbu(c, t) { const lv = LVS(c), n = 5 + (lv >= 3 ? 2 : 0) + (lv >= 7 ? 2 : 0), g = 8;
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
  function petals() { if (!G.KF || !G.KF.add || !G.PROJ || !G.SAKFX) return G.WAIT(petals, 200); const TAU = 6.2832;
    const draw = (ctx, p, now) => { const s = G.SC.depth(p.y), k = G.HERO_H * s, x = p.x, y = p.y - (p.h || k * 0.6); p._tr = p._tr || []; p._tr.push([x, y]); if (p._tr.length > 7) p._tr.shift();
      ctx.save(); ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < p._tr.length; i++) { const [tx, ty] = p._tr[i], a = (i + 1) / p._tr.length; if (i % 2) G.SAKFX.petal(ctx, tx, ty, k * 0.07 * a, i + now * 0.01, 0.5 * a, i); }
      for (let j = 0; j < 6; j++) { const an = now * 0.012 + j * TAU / 9 + (p._sd || (p._sd = Math.random() * 9)), r = k * (0.13 + 0.07 * Math.sin(now * 0.02 + j)), px = x + Math.cos(an) * r, py = y + Math.sin(an) * r * 0.6;
        G.SAKFX.petal(ctx, px, py, k * 0.062, an * 1.7, 0.95, j); }
      ctx.restore(); };
    let end = 0; setInterval(() => { if (!G.WPN || G.WPN.curId() !== 'katana' || !G.PROJ.some(p => p.petal)) return; const nw = G.KF.now ? G.KF.now() : 0; if (end > nw + 5) return; end = nw + 40;
      G.KF.add(40, 'o', ctx => { const t = performance.now(); for (const p of G.PROJ) if (p.petal) { try { ctx.save(); draw(ctx, p, t); ctx.restore(); } catch (e) { } } }); }, 120); }
  petals();
}));

/* ■ 310_yumi_rework
 * 依賴    : 304_slashfx（rShot／rCharge／rFire）、306（G.NDFX）、109（G.KT）、13_weapons
 */
G.MOD(2900, '310_yumi_rework', (function () {
  'use strict';
  const rnd = G.FN.rnd, PI = Math.PI;
  const DROP = new Set(['special_backshot', 'special_fan', 'special_marked', 'special_tracking']);
  const SKT = {
    skill_bakuretsu: ['爆裂矢', '射出一箭，命中時爆炸', '爆炸範圍 +30%', '爆炸後再分裂出小爆炸', '爆炸範圍再 +30%', '爆炸後再炸一次'],
    skill_sanrenya: ['破壞矢', '蓄力射出一支箭，箭飛過的地方地面依序炸裂', '炸裂範圍 +30%', '箭貫穿所有敵人', '炸裂變兩排', '箭的終點大爆炸'],
    skill_tsuikon: ['追魂矢', '蓄力射出一箭擊退敵人，再往後跳開，射出三支追魂矢追蹤敵人', '追魂矢 5 支', '被追魂矢射中的敵人受傷 +20%（6 秒）', '追魂矢 7 支', '追魂矢命中時炸開'] };
  const MVD = G.DATA['310_yumi_rework'].MVD;

  function boot() { const W = G.WPN, MV2 = G.MV2, KT = G.KT, SF = G.SLASHFX, NF = G.NDFX;
    if (!W || !W.BY || !W.BY.yumi || !W.LIST || !W.slots || !MV2 || !MV2.D || !MV2.D.yumi || !MV2.U || !MV2.U.yumi || !KT || !KT.ST || !SF || !SF.rShot || !NF || !NF.fly || !W.unit || !G.BUFF) return G.WAIT(boot, 80);
    const H = G.H, SC = G.SC, IN = G.IN, HH = G.FN.hh, S = G.FN.depth, K = G.FN.hhAt, lv = () => (W.mvLv ? W.mvLv() : 1);
    const alive = G.FN.alive, stop = G.FN.hitstop, shake = G.FN.shake;
    const tag = (txt, col) => G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 10, v: txt, t: 0, col: col || '#ffe9b8' });
    const unitAct = n => { const u = W.unit(); return u && u.act && u.act[n]; };
    const foes = () => G.E.filter(e => alive(e) && !(e.delay > 0) && !e.ally);
    const nearN = (c, n, R) => foes().filter(e => Math.hypot(e.x - H.x, (e.y - H.y) * 1.5) < (R || 9) * c.hh).sort((a, b) => Math.hypot(a.x - H.x, a.y - H.y) - Math.hypot(b.x - H.x, b.y - H.y)).slice(0, n);
    /* 一箭：si 0 輕／1 中／2 重 */
    G.YMRW = 1;   /* 115 不再替招式疊舊特效 */
    const shot = (c, o, si, dz) => { SF.rFire(c.a); return SF.rShot(c, si === 2 ? 'bigarrow' : 'arrow', Object.assign({ m: 1.0, spd: si === 2 ? 0.6 : 0.45, range: si === 2 ? 11 : 9, lv: si === 2 ? 'heavy' : 'mid' }, o), si || 0, dz); };
    const charge = c => SF.rCharge(c.a);
    const markE = (e, v) => { e.db = e.db || {}; e.db.mark = Math.max(e.db.mark || 0, v); e.db.markT = 360; KT.tag && KT.tag(e, '標記', '#ff8a7a'); };
    /* r3.863.0：爆炸用手繪爆炸圖（有屬性＝該屬性的光爆），白色那團縮小 */
    const boom = (x, y, k, sc) => { const el = SF.curEl(), hot = (el === 'none' || el === 'fire') && G.GRFX; if (hot) G.GRFX.boom(x, y, k, sc * 0.95); else SF.burst(x, y - 0.4 * k, 1.5 * sc); SF.fxSpr('fx_burst', x, y - 0.35 * k, { life: hot ? 200 : 380, s: (hot ? 0.3 : 0.55) * sc, mode: 'lighter', a: hot ? 0.7 : 0.95, ink: hot ? 0 : 0.45 }); G.KF.mine(() => G.KF.light(x, y, 1.4 * sc, 18, 0.8, 0.5)); NF.dust(x, y, k, 0.8 * sc); NF.chips(x, y, k, 0.8 * sc); shake(3); };

    /* ================= 特技移除、說明 ================= */
    const clean = () => { const L = W.LIST.find(x => x.id === 'yumi'), B = W.BY.yumi;
      for (const o of [L, B]) if (o && o.sk && o.sk.some(s => DROP.has(s.id))) o.sk = o.sk.filter(s => !DROP.has(s.id));
      if (B && B.SK) for (const id of DROP) delete B.SK[id];
      for (const o of [L, B]) if (o && o.sk) for (const s of o.sk) { const v = SKT[s.id]; if (!v) continue; if (s.n !== v[0]) s.n = v[0]; if (s.d !== v[1]) { s.d = v[1]; s.d3 = v[2]; s.d5 = v[3]; s.d7 = v[4]; s.d10 = v[5]; } }
      const U = MV2.U.yumi; for (const k in SKT) if (U[k] && U[k].n !== SKT[k][0]) U[k].n = SKT[k][0];
      const MD = MV2.D.yumi; for (const id in MVD) { if (MD[id] && MD[id].d !== MVD[id]) MD[id].d = MVD[id]; if (B && B.mv) for (const m of B.mv) if (m.id === id && m.d !== MVD[id]) m.d = MVD[id]; } };
    clean(); setInterval(clean, 1000);
    { const s0 = W.slots; W.slots = function () { const sl = s0.apply(this, arguments);
        try { if (sl && W.curId() === 'yumi') for (const k of ['A', 'B']) if (sl[k] && DROP.has(sl[k])) { sl[k] = null; const B = W.BY.yumi, nx = B.sk.find(s => s.t === '技' && W.lv(s.id) >= 1 && s.id !== sl.A && s.id !== sl.B); if (nx) sl[k] = nx.id; if (G.SAVE && G.SAVE.markDirty) G.SAVE.markDirty(); } } catch (e) { console.warn('ymrw', e); }
        return sl; }; }

    /* ================= 技 ================= */
    const LVS = G.FN.moveLv;
    const UR = {
      /* 爆裂矢：命中爆炸；Lv3 範圍、Lv5 分裂、Lv7 再大、Lv10 再炸一次 */
      skill_bakuretsu(c, t) { const lv = LVS(c), R = 1.2 * (lv >= 3 ? 1.3 : 1) * (lv >= 7 ? 1.3 : 1);
        if (t === 2) charge(c); if (t !== 12) return;
        const ex = (x, y) => { const k = K(y); boom(x, y, k, R / 1.2); c.hit({ shape: 'circle', x, y, r: R, m: 1.8, lv: 'heavy', kind: 'blunt' });
          if (lv >= 5) for (let i = 0; i < 3; i++) c.later(6 + i * 4, () => { const xx = x + rnd(-1, 1) * k, yy = y + rnd(-0.4, 0.4) * k; boom(xx, yy, k, 0.55); c.hit({ shape: 'circle', x: xx, y: yy, r: R * 0.55, m: 0.5, lv: 'mid', kind: 'blunt' }); });
          if (lv >= 10) c.later(16, () => { stop(5); shake(6); boom(x, y, k, R / 0.8); c.hit({ shape: 'circle', x, y, r: R, m: 1.2, lv: 'heavy', kind: 'blunt' }); }); };
        let done = 0; shot(c, { m: 0.4, onHit: e => { if (!done) { done = 1; ex(e.x, e.y); } }, onEnd: q => { if (!done) { done = 1; ex(q.x, q.y); } } }, 1); },
      /* 破壞矢：蓄力 → 一箭，飛過的地面依序炸裂 */
      skill_sanrenya(c, t) { const lv = LVS(c), R = 0.8 * (lv >= 3 ? 1.3 : 1);
        if (t === 1) { c.a.T = 50; const r = unitAct('charge'); if (r) c.a.r = r; }
        if (t === 2 || t === 12) charge(c);
        if (t === 22) { const r = unitAct('release'); if (r) c.a.r = r; c.a.animMs = undefined;   /* r3.537：裂地改成野太刀同款——沿箭道一格一格往前裂開（地裂元件＋碎石＋揚塵） */
          shot(c, { m: 1.6, pierce: lv >= 5 ? 99 : 4, spd: 0.55, range: 10, st: 1 }, 2); stop(6); shake(5); const M = MV2.mx; for (let i = 0; i < 3; i++) c.later(i * 3, () => M.trail(c, H.x + c.f * (0.6 + i * 1.6) * c.hh, H.x + c.f * (3.4 + i * 1.6) * c.hh, H.y, { cy: 0.62, w: 0.42, sq: 0.03, hold: 170 }));   /* 箭後面拖一道長光尾 */
          const k = c.hh, x0 = H.x, y0 = H.y, f = c.f, n = 10, rows = lv >= 7 ? [-0.35, 0.35] : [0], sk = [];
          for (let i = 0; i < n; i++) c.later(2 + i * 2, () => { const x = x0 + f * (0.9 + i * 0.62) * k; for (const dy of rows) { const y = y0 + dy * k; if (!SC.walkable(x, y)) continue; NF.split(x, y, k, (0.75 + i * 0.06) * (lv >= 3 ? 1.3 : 1)); for (const e of c.hit({ shape: 'circle', x, y, r: R, m: 0.45, lv: 'mid', kind: 'blunt', skip: sk })) sk.push(e); } if (i % 2 === 0) shake(3);
              if (i === n - 1 && lv >= 10) { const ex = x, k2 = K(y0); NF.split(ex, y0, k2, 1.5); boom(ex, y0, k2, 1.8); c.hit({ shape: 'circle', x: ex, y: y0, r: 1.8, m: 1.6, lv: 'heavy', kind: 'blunt' }); stop(6); shake(7); } }); } },
      /* 追魂矢：蓄力擊退箭 → 後跳 → 多支追魂矢 */
      skill_tsuikon(c, t) { const lv = LVS(c), n = lv >= 7 ? 7 : lv >= 3 ? 5 : 3;
        if (t === 1) { c.a.T = 64; const r = unitAct('charge'); if (r) c.a.r = r; }
        if (t === 2) charge(c);
        if (t === 16) { const r = unitAct('release'); if (r) c.a.r = r; shot(c, { m: 1.2, kb: 2.0, lv: 'heavy' }, 1); stop(4); }
        if (t === 26) { const r = unitAct('backstep'); if (r) c.a.r = r; }
        if (t > 26 && t <= 36) { c.move(-0.12, 0); c.inv(4); if (t % 2) c.ghost(8); }
        if (t === 40) { const r = unitAct('release'); if (r) c.a.r = r; charge(c); }
        if (t === 46) { const T = nearN(c, n, 10); for (let i = 0; i < n; i++) { const tg = T.length ? T[i % T.length] : null; c.later(i * 2, () => { const p = shot(c, { m: 0.55, home: tg, turn: 0.16, ang: (i - (n - 1) / 2) * 0.2, spd: 0.4, range: 11, lv: 'mid',
              onHit: e => { if (lv >= 5) markE(e, 20); if (lv >= 10) { boom(e.x, e.y, K(e.y), 0.6); c.hit({ shape: 'circle', x: e.x, y: e.y, r: 0.8, m: 0.4, lv: 'mid', kind: 'blunt' }); } } }, 0); if (p) for (let j = 1; j < 60; j++) c.later(j, () => { if (!p.dead) G.KF.mine(() => { const kk = K(p.y); G.KF.glint(p.x, p.y, (p.z || 0) / kk, 0.24, 14); G.KF.motes(p.x, p.y, (p.z || 0) / kk, 1, { sp: 0.15, life: 20 }); }); }); }); } } } };   /* 每支拖一條光尾 */

    /* ================= 招式（12 招）：每招都帶身法；命中寬度用 hw 指定，箭的外形不變 ================= */
    const MX = MV2.mx, HW = [0.6, 0.6, 0.9], TAU = 6.2832, len = (c, T, cx, kp) => { c.a.T = T; if (c.a.c) c.a.c.cx = [cx, cx]; MX.keep(c, kp === undefined ? cx - 2 : kp); };
    const relOf = n => { const r = unitAct(n), ev = r && r.c && r.c.ev && r.c.ev[0], d = r && r.c && r.c.dur; return ev && d ? Math.max(0.2, Math.min(0.8, ev.at / d)) : 0.45; };
    const muz2 = c => (W.muzzle && W.muzzle()) || [H.x + c.f * 0.42 * c.hh, H.y - (H.hop || 0) - 0.68 * c.hh];
    /* 一箭：si 0 輕／1 中／2 重（巨箭）；空中射出會先壓到胸口高度再平飛 */
    const arrow = (c, o, si) => { si = si || 0; o = Object.assign({ m: 1.0, spd: si === 2 ? 0.62 : 0.48, range: si === 2 ? 11 : 9, lv: si === 2 ? 'heavy' : 'mid', pierce: 2, hw: HW[si] }, o); if (o.w) { o.ang = Math.asin(Math.max(-0.95, Math.min(0.95, o.w / 1.1))); delete o.w; }
      const M = o.at || muz2(c); delete o.at; o.from = [(M[0] - H.x) * c.f / c.hh, (H.y - M[1]) / c.hh]; if ((H.hop || 0) > 6) { o.fall = o.fall || 0.2; o.zf = 0.5; }
      SF.rFire(c.a, M, si); return SF.rShot(c, si === 2 ? 'bigarrow' : 'arrow', o, si); };
    const draw = c => SF.rCharge(c.a, muz2(c));
    const fr = (c, d) => [H.x + c.f * d * c.hh, H.y];
    const trail = (c, t, n, sc) => { if (t % n === 0) NF.dust(H.x - c.f * 0.35 * c.hh, H.y, c.hh, sc || 0.4); };
    const leaves = (z, n) => { try { G.KF.mine(() => G.KF.leaves(H.x, H.y, z || 0.5, n || 7, { sp: 1.6, life: 32, rx: 0.7 })); } catch (x) { } };
    const gust = (c, s) => SF.fxSpr('fx_gust', H.x - c.f * 0.5 * c.hh, H.y - (H.hop || 0) - 0.5 * c.hh, { f: c.f, life: 240, s: (s || 0.55) * 1.5, sx0: 0.5, sx1: 1.4, mode: 'lighter', a: 0.8, ink: 0.3 });
    const ring = (x, y, s) => SF.fxSpr('ym_E1', x, y, { life: 420, s: s || 0.8, sx0: 0.4, sx1: 1.25, sy: 0.75, mode: 'lighter', a: 0.8, ink: 0.4 });
    const spk = () => { const el = SF.curEl(); return el === 'none' || el === 'fire' ? undefined : SF.ramp(0.36); };   /* 蓄力火星的顏色：有屬性就跟屬性 */
    const slowE = e => { e.db = e.db || {}; e.db.slow = 40; e.slowT = 150; };

    const RUN = {
      /* 側閃雙矢：閃到敵人那一排，途中一箭、站定再一箭 */
      moving_shot(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 12; if (t === 1) { len(c, L >= 5 ? 38 : 32, L >= 5 ? 28 : 22); const e = MX.tgt(c, 9, 1.7, 0); let d = e ? e.y - H.y : (IN.my || 0) * 0.8 * k; m.y0 = H.y; if (Math.abs(d) < 0.3 * k) { const up = Math.abs(MX.okY(H.y, -0.55 * k) - H.y), dn = Math.abs(MX.okY(H.y, 0.55 * k) - H.y); d = ((IN.my || 0) < -0.2 || up > dn ? -1 : 1) * 0.55 * k; } m.y1 = MX.okY(H.y, Math.max(-1.6 * k, Math.min(1.6 * k, d))); m.s = Math.sign(m.y1 - H.y) || 1; leaves(0.3, 6); NF.dust(H.x, H.y, k, 0.7); }
        if (t <= A) { const ny = m.y0 + (m.y1 - m.y0) * MX.eo(t / A); if (SC.walkable(H.x, ny)) H.y = ny; c.hop(Math.sin(t / A * PI) * 0.2); c.body(0.16 * m.s * Math.sin(t / A * PI)); if (L >= 3) c.inv(3); if (t === 3 || t === 7) c.ghost(12); } else c.body(t >= 16 && t < 22 ? -0.07 * (1 - (t - 16) / 6) : 0); if (t === A + 1) { c.hop(0); NF.dust(H.x, H.y, k, 0.55); }
        MX.seg(c, t, [[1, 9, 'dash_attack', 0.15, 0.5], [9, 16, 'dash_attack', 0.5, 0.42], [16, 99, 'dash_attack', 0.5, 1]]); if (t === 5 || t === 12) draw(c);
        if (t === 9) arrow(c, { m: 0.6 }, 0); if (t === 16) arrow(c, { m: 0.8 }, 1); if (L >= 5 && t === 22) arrow(c, { m: 0.6 }, 1); },
      /* 疾走連矢：往前跑，邊跑邊射 */
      quick_shot(c, t) { const L = lv(), k = c.hh, n = L >= 3 ? 4 : 3, s = 6, g = 7, E = s + (n - 1) * g; if (t === 1) { len(c, E + 13, E + 6); NF.dust(H.x, H.y, k, 0.8); }
        if (t <= E) { MX.adv(c, 0.085, 1.0); c.hop(Math.abs(Math.sin(t / g * PI)) * 0.07); c.body(0.1); if (t % 4 === 0) NF.dust(H.x - c.f * 0.3 * k, H.y, k, 0.4); if (t % 9 === 2) gust(c, 0.5); } else { c.hop(0); c.body(0); }
        const q = ((t - s + g * 4) % g) / g; MX.seg(c, t, [[1, s, 'dash_attack', 0.1, 0.42], [s, E + 1, 'dash_attack', 0.5 - 0.12 * q, 0.5 - 0.12 * q], [E + 1, 99, 'dash_attack', 0.52, 1]]);
        for (let i = 0; i < n; i++) if (t === s + i * g) arrow(c, { m: 0.55, w: (i % 2 ? 0.12 : -0.12), crit: L >= 5 && i === n - 1 }, i === n - 1 ? 1 : 0); },
      /* 後翻射：往後空翻，最高點放箭 */
      covered_step(c, t) { const L = lv(), k = c.hh, A = 21, D = 1.55 * (L >= 3 ? 1.5 : 1); if (t === 1) { len(c, 38, 26); leaves(0.4, 8); NF.dust(H.x, H.y, k, 1.0); }
        MX.go(c, t, 1, A - 2, -D); if (t < A) { c.hop(Math.sin(t / A * PI) * 1.0); c.inv(3); } if (t <= 11) c.body(-TAU * MX.eo(t / 11), 1, 0.95); else c.body(t < 13 ? 0.1 : t < A ? -0.12 : 0, 1, t >= A && t < A + 5 ? 0.9 : 1);
        MX.seg(c, t, [[1, 10, 'backstep', 0.35, 0.5], [10, 13, 'jump_start', 0.8, 1], [13, A, 'jump_start', 1, 1], [A, 99, 'land', 0.15, 1]]); if (t === 9) draw(c);
        if (t === 13) { arrow(c, { m: 1.2, fall: 0.24 }, 1); stop(3); gust(c, 0.6); if (L >= 5) { G.BUFF.add('nextCrit', 100, 300); tag('下一擊必暴'); } } if (t === A) { c.hop(0); NF.dust(H.x, H.y, k, 1.0); shake(2); } },
      /* 繞背追矢：弧線繞到敵人側後方，放出追蹤箭 */
      follow_shot(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 15; if (t === 1) { len(c, 36, 25); const e = m.e = MX.tgt(c, 3.2, 1.3, 0.2); m.x0 = H.x; m.y0 = H.y; m.f0 = c.f; if (e) { m.R = 1.15 * k + G.bodyX(e); m.d = SC.walkable(e.x, e.y + 0.7 * k) && !(IN.my < -0.2 && SC.walkable(e.x, e.y - 0.7 * k)) ? 1 : -1; } else m.d = SC.walkable(H.x, H.y + 0.6 * k) ? 1 : -1; leaves(0.4, 6); NF.dust(H.x, H.y, k, 0.7); }
        if (t <= A) { const q = MX.eo(t / A); if (m.e) { const e = m.e, w = Math.min(1, t / 6), th = q * 2.25, px = e.x - m.f0 * m.R * Math.cos(th), py = e.y + m.d * m.R * 0.62 * Math.sin(th); MX.put(m.x0 + (px - m.x0) * w, m.y0 + (py - m.y0) * w); } else MX.put(m.x0 + m.f0 * 1.5 * k * q, m.y0 + m.d * Math.sin(q * PI) * 0.6 * k);
          c.body(0.14, 1, 0.94); if (t % 3 === 0) c.ghost(12); trail(c, t, 4, 0.45); if (t % 5 === 1) gust(c, 0.45); c.inv(2); } else c.body(t >= 18 && t < 25 ? -0.08 * (1 - (t - 18) / 7) : 0);
        if (t === A + 1 && m.e) c.turn(Math.sign(m.e.x - H.x) || -m.f0); const r = m.r0 || (m.r0 = relOf('normal_2')); MX.seg(c, t, [[1, A + 1, 'slide', 0.35, 0.6], [A + 1, 18, 'normal_2', r * 0.6, r], [18, 99, 'normal_2', r, 1]]); if (t === 13) draw(c);
        if (t === 18) { const T = nearN(c, 3, 9), n = L >= 3 ? 2 : 1; for (let i = 0; i < n; i++) arrow(c, { m: 1.0, home: (i === 0 && m.e && alive(m.e) ? m.e : T.filter(q => q !== m.e)[0]) || m.e || T[0] || null, turn: 0.16, ang: i ? -0.2 : 0.12, onHit: e => { if (L >= 5) markE(e, 20); } }, 1); stop(2); } },
      /* 換步扇矢：往上一步放三箭、往下一步再放三箭，蓋住整片 */
      fan_release(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, n = L >= 3 ? 5 : 3, gap = L >= 3 ? 0.24 : 0.36; if (t === 1) { len(c, 38, 26); m.y0 = H.y; m.up = MX.okY(H.y, -0.5 * k); m.dn = MX.okY(H.y, 0.5 * k); NF.dust(H.x, H.y, k, 0.6); leaves(0.3, 4); }
        if (t <= 6) { MX.lane(c, t, 1, 6, m.up); c.hop(Math.sin(t / 7 * PI) * 0.16); c.body(-0.1); } if (t >= 9 && t <= 16) { MX.lane(c, t, 9, 16, m.dn); c.hop(Math.sin((t - 8) / 9 * PI) * 0.2); c.body(0.12); if (t === 12) c.ghost(12); } if (t === 7 || t === 17) { c.hop(0); c.body(-0.05); NF.dust(H.x, H.y, k, 0.6); } if (t >= 21 && t <= 28) { MX.lane(c, t, 21, 28, m.y0); c.body(0); }
        const r = m.r0 || (m.r0 = relOf('sweep')); MX.seg(c, t, [[1, 8, 'sweep', r * 0.5, r], [8, 12, 'sweep', r, r + 0.12], [12, 18, 'sweep', r * 0.55, r], [18, 99, 'sweep', r, 1]]); if (t === 3 || t === 13) draw(c);
        if (t === 7 || t === 17) { for (let i = 0; i < n; i++) arrow(c, { m: L >= 3 ? 0.27 : 0.4, w: (i - (n - 1) / 2) * gap, hw: 0.36, kb: L >= 5 ? 1.6 : 0 }, 0); stop(2); } },
      /* 滑地散矢：貼地滑過敵人身旁，轉身貼身放箭 */
      spread_shot(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 13, n = L >= 3 ? 7 : 5; if (t === 1) { len(c, 36, 25); const e = m.e = MX.tgt(c, 2.9, 0.9, 0); m.D = e ? (e.x - H.x) * c.f / k + 0.8 + G.bodyX(e) / k : 1.8; m.x0 = H.x; m.ya = H.y; m.yb = e ? e.y + (SC.walkable(e.x, e.y + 0.22 * k) ? 0.22 : 0) * k : H.y; NF.dust(H.x, H.y, k, 0.9); }
        if (t <= A) { const q = MX.eo(t / A); MX.put(m.x0 + c.f * m.D * k * q, m.ya + (m.yb - m.ya) * q); c.body(-0.3, 1.04, 0.8); trail(c, t, 2, 0.55); if (t % 4 === 1) NF.chips(H.x, H.y, k, 0.3); c.inv(3); if (t === 5 || t === 9) c.ghost(10); }
        else c.body(t < 17 ? 0.05 : t < 24 ? -0.12 * (1 - (t - 17) / 7) : 0, 1, t < 17 ? 0.92 : 1);
        if (t === 6) for (const e of c.hit({ shape: 'line', x: m.x0, y: m.ya, len: m.D, w: 0.5, m: 0.3, lv: 'light', kind: 'blunt', kb: 0 }) || []) NF.dust(e.x, e.y, K(e.y), 0.5);
        if (t === A + 1 && m.e) c.turn(Math.sign(m.e.x - H.x) || -c.f); const r = m.r0 || (m.r0 = relOf('multi')); MX.seg(c, t, [[1, A + 1, 'slide', 0.45, 0.62], [A + 1, 17, 'multi', r * 0.6, r], [17, 99, 'multi', r, 1]]); if (t === 14) draw(c);
        if (t === 17) { for (let i = 0; i < n; i++) arrow(c, { m: 0.3, w: (i - (n - 1) / 2) * (1.5 / n), hw: 0.34, range: 4, spd: 0.55, pierce: 1, onHit: L >= 5 ? slowE : undefined }, i === (n >> 1) ? 1 : 0); const [x, y] = fr(c, 0.9); SF.fxSpr('ym_D2', H.x + c.f * 0.4 * k, H.y - 0.6 * k, { f: c.f, ax: 0, life: 320, s: 0.8, sx0: 0.4, sx1: 1.2, mode: 'lighter', a: 0.75, ink: 0.5 }); NF.dust(x, y, k, 0.8); stop(3); shake(3); } },
      /* 踏敵標矢：踩著敵人躍起，在空中往下釘一箭並標記 */
      mark_aim(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, A = 8, B = 28; if (t === 1) { len(c, 42, 31); const e = m.e = MX.tgt(c, 3.0, 1.0, 0); m.x0 = H.x; m.y0 = H.y; m.h1 = e ? Math.min(1.25, 0.85 * (e.ratio || 1)) : 0.55; m.tx = e ? e.x - c.f * 0.1 * k : H.x + c.f * 0.5 * k; m.ty = e ? Math.min(e.y + 2, SC.y1 || 1e9) : H.y; NF.dust(H.x, H.y, k, 0.9); }
        if (t <= A) { const q = t / A; MX.put(m.x0 + (m.tx - m.x0) * q, m.y0 + (m.ty - m.y0) * q); c.hop(m.h1 * q + Math.sin(q * PI) * 0.35); c.inv(3); }
        else if (t < B) { const q = (t - A) / (B - A); c.hop(m.h1 * (1 - q) + Math.sin(q * PI) * 0.95 * (m.e ? 1 : 0.7)); c.inv(2); if (t <= A + 14) c.move(-0.07, 0); if (t % 4 === 0 && t < 20) c.ghost(12); }
        c.body(t <= A ? 0.12 : t < 15 ? -0.2 : t < 20 ? 0.42 : t < B ? 0.42 * (1 - (t - 20) / (B - 20)) : 0, 1, (t > A && t < A + 3) || (t >= B && t < B + 5) ? 0.9 : 1); MX.seg(c, t, [[1, A, 'jump_start', 0.1, 0.6], [A, 17, 'jump_start', 0.6, 1], [17, B, 'jump_start', 1, 1], [B, 99, 'land', 0.15, 1]]);
        if (t === A && m.e && alive(m.e)) { const e = m.e; SF.fxSpr('tp_B3', H.x, H.y - H.hop, { life: 180, s: 0.4, mode: 'lighter', a: 1, ink: 0.4 }); ring(e.x, e.y - H.hop * 0.9, 0.5); c.hit({ shape: 'circle', x: e.x, y: e.y, r: 0.45, m: 0.45, lv: 'mid', kind: 'blunt', kb: 0 }); NF.dust(e.x, e.y, K(e.y), 0.8); stop(5); shake(3); } if (t === 14) draw(c);
        if (t === 18) { const e = m.e && alive(m.e) ? m.e : null, x = e ? e.x : H.x + c.f * 1.7 * k, y = e ? e.y : H.y, kk = K(y); if (e) c.turn(Math.sign(e.x - H.x) || c.f); const M = [H.x + c.f * 0.35 * k, H.y - H.hop - 0.55 * k], dx = x - M[0], dy = y - 0.12 * kk - M[1]; SF.rFire(c.a, M, 1); SF.stab('ng_C1', M[0], M[1], c.f, Math.hypot(dx, dy), Math.atan2(dy, dx * c.f), { big: 1.5, life: 280, noFx: 1 });
          c.later(2, () => { NF.split(x, y, kk, 0.85); SF.fxSpr('ym_C3', x, y - 0.35 * kk, { life: 260, s: 0.45, mode: 'lighter', a: 0.95, ink: 0.4 }); const hs = c.hit({ shape: 'circle', x, y, r: 0.85, m: 0.9, lv: 'heavy', kind: 'arrow' }) || []; hs.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)); const T = hs.slice(0, L >= 3 ? 2 : 1); if (L >= 3 && T.length === 1) { const o = nearN(c, 4, 9).find(q => q !== T[0]); if (o) T.push(o); }
            for (const q of T) { markE(q, L >= 5 ? 30 : 20); SF.fxSpr('ym_E2', q.x, q.y - 0.3 * K(q.y), { life: 500, s: 0.35, mode: 'lighter', a: 0.8, ink: 0.3 }); } stop(5); shake(5); }); }
        if (t === B) { c.hop(0); NF.dust(H.x, H.y, k, 0.9); shake(2); } },
      /* 突進貫矢：壓低前衝，急停踩裂地面，長箭貫穿六人 */
      piercing_shot(c, t) { const L = lv(), k = c.hh, r = c.a.mvx.r0 || (c.a.mvx.r0 = relOf('thrust')); if (t === 1) { len(c, 40, 29); NF.dust(H.x, H.y, k, 1.0); }
        if (t <= 10) { const a = MX.eo((t - 1) / 10), b = MX.eo(t / 10); MX.adv(c, 2.0 * (b - a), 1.1); c.body(0.24, 1.03, 0.9); if (t % 3 === 0) c.ghost(12); trail(c, t, 2, 0.5); if (t === 4) gust(c, 0.7); c.inv(2); } else c.body(t < 17 ? -0.08 : t < 27 ? -0.16 * (1 - (t - 17) / 10) : 0, 1, t < 14 ? 0.9 : 1);
        MX.seg(c, t, [[1, 11, 'slide', 0.35, 0.6], [11, 17, 'thrust', r * 0.55, r], [17, 99, 'thrust', r, 1]]); if (t === 11) { const [x, y] = fr(c, 0.35); NF.split(x, y, k, 0.7); NF.dust(x, y, k, 0.9); shake(4); draw(c); } if (t === 14) draw(c); MX.go(c, t, 18, 24, -0.35);
        if (t === 17) { arrow(c, { m: 1.6, pierce: 6, range: 11, def: L >= 3 ? 30 : 15, hw: L >= 5 ? 1.2 : 0.9 }, 2); G.KF.mine(() => G.KF.qi({ x: H.x + c.f * 5.2 * k, y: H.y, z: 0.66, ang: 0, len: 10, w: 0.05, dur: 2, life: 14, motes: 4 })); stop(6); shake(5); } },
      /* 躍空滿弦：躍上半空拉滿半秒，巨箭命中爆開，後座力把人推回地面 */
      full_aim(c, t) { const L = lv(), k = c.hh, m = c.a.mvx, U0 = 10, F = 37, B = 52, up = 1.3; if (t === 1) { len(c, 66, 54); m.mode = 'ch'; m.ch = 0; m.fl = F; NF.dust(H.x, H.y, k, 1.2); NF.chips(H.x, H.y, k, 0.6); leaves(0.3, 8); }
        if (t <= U0) { c.hop(up * MX.eo(t / U0)); MX.go(c, t, 1, U0, -0.35); if (t === 4 || t === 8) c.ghost(12); } else if (t <= F) c.hop(up + Math.sin((t - U0) * 0.22) * 0.03); else if (t < B) { const q = (t - F) / (B - F); c.hop(up * (1 - q * q)); MX.go(c, t, F + 1, B - 1, -1.3); }
        if (t < F) { m.ch = t; if (L >= 3) G.BUFF.add('armor', 1, 4); if (t > U0 && t % 7 === 0) draw(c); if (t > U0 && t % 2 === 0) { const M = muz2(c), a = rnd(0, TAU), R = rnd(0.4, 0.8) * k; SF.sprP('fire_ember', M[0] + Math.cos(a) * R, M[1] + Math.sin(a) * R, -Math.cos(a) * R / 12, -Math.sin(a) * R / 12, { big: rnd(0.35, 0.6), life: 200, col: spk() }); } } else m.mode = 'go';
        const r = m.r0 || (m.r0 = relOf('thrust')); MX.seg(c, t, [[1, 9, 'jump_start', 0.2, 1], [9, F, 'jump_start', 1, 1], [F, B, 'backstep', 0.5, 0.6], [B, 99, 'land', 0.15, 1]]); c.body(t <= U0 ? -0.1 : t < F ? 0.1 : t < B ? -0.4 * (1 - (t - F) / (B - F)) : 0, 1, t >= B && t < B + 6 ? 0.86 : 1);
        const go = (mm, big) => { let ex = 0; const M = muz2(c); arrow(c, { m: mm, pierce: 99, range: 16, spd: 0.75, fall: 0.26, onHit: e => { NF.fly(e, 1.2, 2.6, c.f); if (big && !ex) { ex = 1; const x = e.x, y = e.y, kk = K(y); NF.split(x, y, kk, 1.35); boom(x, y, kk, 1.5); ring(x, y, 1.1); c.hit({ shape: 'circle', x, y, r: 1.3, m: 0.6, lv: 'heavy', kind: 'blunt', skip: [e] }); shake(8); } } }, 2);
          SF.fxSpr('ym_C2', M[0], M[1], { f: c.f, rot: PI / 2, life: 340, s: big ? 0.9 : 0.6, sx0: 0.4, sx1: 1.5, mode: 'lighter', a: 0.9, ink: 0.4 }); stop(big ? 8 : 5); shake(big ? 6 : 3); };
        if (t === F) go(2.2, 1); if (L >= 5 && t === F + 7) go(1.3, 0); if (t === B) { c.hop(0); NF.split(H.x, H.y, k, 0.8); NF.dust(H.x, H.y, k, 1.3); shake(4); } },
      /* 迴身弓掃：踏前轉身，弓身掃開一圈，再補一支擊退箭 */
      denial_shot(c, t) { const L = lv(), k = c.hh, r = c.a.mvx.r0 || (c.a.mvx.r0 = relOf('counter')); if (t === 1) { len(c, 36, 26); NF.dust(H.x, H.y, k, 0.8); leaves(0.4, 6); }
        if (t <= 11) { MX.adv(c, 0.075, 0.5); const s = Math.cos(t / 11 * TAU); c.body(0.06, Math.abs(s) < 0.2 ? (s < 0 ? -0.2 : 0.2) : s, 0.96); } else c.body(t >= 19 && t < 26 ? -0.1 * (1 - (t - 19) / 7) : 0); MX.seg(c, t, [[1, 12, 'sweep', 0.35, 0.6], [12, 19, 'counter', r * 0.5, r], [19, 99, 'counter', r, 1]]);
        if (t === 3) { SF.free({ x: H.x, y: H.y, f: c.f, hold: 20, a0: -2.6, a1: 3.65, r: 1.5, w: 0.36, sq: 0.3, cy: 0.5, dur: 8, life: 12, lv: 'heavy' }); ring(H.x, H.y, 0.95); }
        if (t === 7) { for (const e of c.hit({ shape: 'circle', r: 1.55, m: 0.8, lv: 'mid', kind: 'blunt', kb: 0.8 }) || []) NF.chips(e.x, e.y, K(e.y), 0.5); NF.dust(H.x + c.f * 0.7 * k, H.y, k, 0.9); shake(4); } if (t === 13) draw(c);
        if (t === 19) { arrow(c, { m: 1.1, kb: L >= 3 ? 3.6 : 2.4, stun: L >= 5 ? 60 : 0, pierce: 3, hw: 0.75, onHit: e => { NF.dust(e.x, e.y, K(e.y), 0.9); NF.chips(e.x, e.y, K(e.y), 0.6); } }, 1); MX.go(c, 1, 1, 1, -0.12); stop(4); shake(4); } },
      /* 撲滾低矢：往前撲滾，起身貼地射出，一路揚塵，打腳緩速 */
      lower_retreat(c, t) { const L = lv(), k = c.hh, A = 13; if (t === 1) { len(c, L >= 5 ? 40 : 34, L >= 5 ? 29 : 23); NF.dust(H.x, H.y, k, 0.9); }
        if (t <= A) { const a = MX.eo((t - 1) / A), b = MX.eo(t / A); MX.adv(c, 1.7 * (b - a), 0.75); c.hop(Math.sin(t / A * PI) * 0.14); c.body(TAU * b, 1, 0.84); trail(c, t, 3, 0.5); c.inv(L >= 3 ? 5 : t < 9 ? 3 : 0); } else c.body(0, 1, t < 22 ? 0.92 : 1); if (t === A + 1) c.hop(0);
        MX.seg(c, t, [[1, A + 1, 'getup', 0.45, 0.6], [A + 1, 99, 'land', 0.3, 1]]); if (t === 14) draw(c);
        const low = m => { arrow(c, { m, at: [H.x + c.f * 0.45 * k, H.y - 0.27 * k], pierce: 3, hw: 0.75, onHit: e => { slowE(e); NF.dust(e.x, e.y, K(e.y), 0.6); } }, 1); const x0 = H.x, y0 = H.y, f = c.f; for (let i = 0; i < 6; i++) c.later(1 + i * 2, () => { const x = x0 + f * (1 + i * 0.95) * k; if (SC.walkable(x, y0)) NF.dust(x, y0, k, 0.55); }); stop(3); shake(3); };
        if (t === 17) low(1.5); if (L >= 5 && t === 24) low(1.0); } };
    /* 閃身返矢（唯一反擊）：側身讓開；被打＝閃到敵人背後回射，沒被打也會射 */
    const SFC = function (c, t) { const m = c.a.mvx, L = lv(), k = c.hh; m.t = t;
      if (t === 1) { len(c, 32, 22, 0); m.mode = 'hold'; m.y0 = H.y; const up = MX.okY(H.y, -0.45 * k), dn = MX.okY(H.y, 0.45 * k); m.y1 = (IN.my || 0) < -0.2 || Math.abs(dn - H.y) < Math.abs(up - H.y) ? up : dn; m.s = Math.sign(m.y1 - H.y) || 1; NF.dust(H.x, H.y, k, 0.6); leaves(0.5, 5); if (L >= 3) { G.BUFF.add('dr', 15, 1800); tag('減傷 +15%'); } }
      if (m.mode === 'ctr') { const u = t - m.c0; MX.seg(c, u, [[0, 9, 'shunpo', 0.6, 1], [9, 99, 'release', 0.05, 1]]); c.body(u < 8 ? -0.12 : u < 18 ? -0.16 * (1 - (u - 8) / 10) : 0, 1, u < 6 ? 0.9 : 1); MX.go(c, u, 1, 6, -0.3); if (u === 4) draw(c);
        if (u === 9 || (L >= 5 && u === 17)) { arrow(c, { m: u === 9 ? 2.0 : 1.2, crit: u === 9, kb: 1.6, pierce: 6 }, 2); stop(u === 9 ? 8 : 4); shake(5); } return; }
      if (t === 17) { c.a.kind = 'skill'; H.st = 'skill'; H.guard = false; }   /* 接招時機只有前 16 格 */
      if (t <= 8) { MX.lane(c, t, 1, 8, m.y1); c.body(0.16 * m.s * Math.sin(t / 8 * PI)); if (t === 3 || t === 6) c.ghost(12); } else c.body(0); const r = m.r0 || (m.r0 = relOf('counter')); MX.seg(c, t, [[1, 9, 'dodge', 0.3, 0.7], [9, 17, 'counter', r * 0.5, r], [17, 99, 'counter', r, 1]]); if (t === 12) draw(c);
      if (t === 17) { arrow(c, { m: 1.0 }, 1); c.move(-0.08, 0); stop(2); } };
    const SFCC = function (c, e) { const m = c.a.mvx, k = c.hh; if (m.mode === 'ctr' || (m.t || 0) > 16) return; m.mode = 'ctr'; m.c0 = m.t || 1; c.a.T = m.c0 + 36; if (c.a.c) c.a.c.cx = [m.c0 + 24, m.c0 + 24]; MX.keep(c, m.c0 + 12); c.inv(26); c.ghost(20); leaves(0.6, 12); gust(c, 0.8);
      if (e) { const s = Math.sign(e.x - H.x) || c.f, bx = e.x + s * (1.0 * k + G.bodyX(e)); if (Math.abs(e.x - H.x) < 4 * k && SC.walkable(bx, e.y)) { H.x = bx; H.y = e.y; } c.turn(Math.sign(e.x - H.x) || c.f); } NF.dust(H.x, H.y, k, 0.8); G.KF.mine(() => G.KF.light(H.x, H.y, 1.0, 14, 0.5, 0.6)); KT.tag && KT.tag(e, '閃', '#ffe9b8'); };

    const LN = { quick_shot: 5, covered_step: 10, piercing_shot: 10, full_aim: 10, denial_shot: 10 };   /* 出手前對準敵人那一排的格數 */
    for (const id in RUN) RUN[id] = MX.from1(RUN[id], LN[id]); const SF1 = MX.from1(SFC);
    /* 秘傳：射出的箭改用普攻同一套弓元件（屬性換色）；奧義不動 */
    const hdWrap = (fn) => { if (fn.__ymh) return fn; const w = function (c, t) { const sh = c.shoot; const rep = function (k, o) { c.shoot = sh; try { const big = /big|giant|huge/.test(k) || (o && (o.r || 0) > 1.2); return SF.rShot(c, k, o || {}, big ? 2 : 1); } finally { c.shoot = rep; } };
        c.shoot = rep; try { return fn.call(this, c, t); } finally { c.shoot = sh; } }; w.__ymh = 1; w.__wrp = fn.__wrp; w.__raw = fn; return w; };   /* r3.832.0：帶上 __wrp／__raw，115 才不會再包一層 */
    const apply = () => { const D = MV2.D.yumi, U = MV2.U.yumi; const HD = MV2.HD.yumi; if (HD) for (const h of HD) if (h.run && !h.run.__ymh) h.run = hdWrap(h.run); if (D) { for (const id in RUN) if (D[id] && D[id].run !== RUN[id]) D[id].run = RUN[id];
        const g = D.steady_focus; if (g && g.run !== SF1) { g.run = SF1; g.counter = SFCC; g.kind = 'guard'; g.noHit = 0; } }
      if (U) for (const id in UR) if (U[id] && U[id].run !== UR[id]) U[id].run = UR[id]; };
    apply(); { const hs1 = G.heroStep; G.heroStep = function () { if (W.curId() === 'yumi') try { apply(); } catch (e) { } return hs1.apply(this, arguments); }; }
  }
  boot();
}));
