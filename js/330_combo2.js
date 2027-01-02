/* ==========================================================================
 * 神諭之地 — 330_combo2.js
 * 版本    : r3.891.0  (2027-01-02)　擊飛倒地與擊退煙塵；新招改成聚氣、重招改成停頓，地上紅框拿掉；修妖怪排隊不出手
 * 舊版    : r3.890.0  (2027-01-02)　妖怪在空中用受擊動作並傾斜、連段最後一下把空中的妖怪往後打飛、奧丁大廳與天京新居民三位、地圖障礙物試玩（測試頁開關）
 * 舊版    : r3.886.0  (2027-01-01)　四種結局與終章結局改成到各地實際演出、夥伴信物八件與晚上的小劇情、介面省電、第一章光柱拿掉、白丸休息一定在神社
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 普攻節奏與招式連段
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           2260　244_rhythm
 *           2960　330_combo2
 *           2970　331_movecombo
 * ========================================================================== */

/* ■ 244_rhythm
 * 說明    : ・每把武器的普攻：一段、二段（中間各段）、最後一段＝重擊（傷害 ×重擊倍率）。播放長度照下表（攻速再縮短，上限 −50%）。
 *           ・收招：重擊打完有收招間隔（不能普攻，可閃身／招式取消）；一段、二段沒接下一段時也有短收招（重擊間隔 ×0.4）。
 *           ・原本的武器播放倍率 W.RHY、野太刀連段加成 W.CMB 改由本檔決定；里歐不套用（有自己的節奏）。
 *           ・新動作圖（attack_1～3，尾段收招格）到了之後沿用同一張表。
 * 依賴    : 03_actors（H.act／H.combo／G.IN）、13_weapons（W.cur／combo）、16_growth（step 的播放倍率與攻速）
 */
G.MOD(2260, '244_rhythm', (function () {
  'use strict';
  const W = G.WPN, H = G.H, R = () => G.RPG, TK = 1000 / 60; if (!W) return;
  /* 一段、二段、重擊（秒）、重擊後收招（秒）、重擊倍率 */
  const T = { katana: [0.40, 0.40, 0.55, 0.25, 1.6], nodachi: [0.60, 0.65, 0.90, 0.45, 2.2], naginata: [0.55, 0.55, 0.80, 0.40, 1.9],
    yari: [0.45, 0.45, 0.70, 0.35, 1.8], yumi: [0.50, 0.50, 0.75, 0.35, 1.8], teppo: [0.55, 0.55, 0.90, 0.50, 2.3] };
  const leon = () => !!(G.LEON && G.LEON.on && G.LEON.on());
  const stage = () => { const wp = W.cur(), n = wp && wp.combo ? wp.combo.length : 3, i = H.combo || 0; return i >= n - 1 ? 3 : i === 0 ? 1 : 2; };
  const aspd = () => Math.min(50, ((R().S && R().S.aspd) || 0) + (G.BUFF && G.BUFF.get ? G.BUFF.get('aspd') : 0));
  W.CMB = {};
  W.RHY = new Proxy({}, { get(o, id) { const t = T[id], a = H.act; if (!t || !a || a.kind !== 'atk' || !a.T) return 1; const st = stage(), sec = st === 2 && (H.combo || 0) >= 2 && t[5] ? t[5] : t[st - 1]; return (a.T * TK / 1000) / sec; } });   /* r3.682.0：t[5]＝4 段武器第 3 段的長度 */
  /* 傷害：抵銷 16 的「放慢補傷害」，改用重擊倍率 */
  (function hg() { const GR = G.GROW; if (!GR || !GR.step) return G.WAIT(hg, 60); const s0 = GR.step; GR.step = function () { const r = s0.apply(this, arguments); const a = H.act;
      if (a && a.kind === 'atk' && a._rk && !a._rh && !leon()) { a._rh = 1; const t = T[W.curId()]; if (t) { const rk = W.RHY[W.curId()]; if (rk < 1) a.mult = (a.mult || 1) * rk; if (stage() === 3) a.mult = (a.mult || 1) * t[4]; a._stg = stage(); } }
      return r; }; })();
  /* 收招間隔 */
  let lock = 0, lkp = 0, prev = null, pst = 0;
  (function hh() { if (!G.heroStep || !G.IN) return G.WAIT(hh, 60); const hs0 = G.heroStep; G.heroStep = function () { const IN = G.IN;
      if (IN.atk && G.t < lock && !(H.act && H.act.kind === 'atk')) { IN.atk = false; lkp = 1; } else if (lkp && G.t >= lock) { lkp = 0; if (!H.act) IN.atk = true; }   /* 間隔裡按的先記著，間隔一過就出 */
      const r = hs0.apply(this, arguments); const a = H.act;
      if (prev && a !== prev) { const t = T[W.curId()];
        if (!a && t && !leon()) lock = G.t + Math.round((pst === 3 ? t[3] : t[3] * 0.4) * 60 / (1 + aspd() / 100));
        else if (a && a.kind !== 'atk') lock = 0; }
      if (a && a.kind === 'atk') { prev = a; pst = a._stg || stage(); } else prev = null;
      return r; }; })();
  G.RHYTHM = { T, lock: () => Math.max(0, lock - G.t) };
}));

/* ■ 330_combo2
 * 說明    : 第一批（共通，不換動作圖）：
 *           ・踏步在判定前：普攻的往前踏步若晚於判定，整段提前到判定前一格結束（後座不動）。
 *           ・接段點提早：非收招段可接下一段的時間點＝判定後 5 格（原本約在 60%）。
 *           ・柔性鎖定：出招時轉向 1.6 個身高內最近的敵人；敵人在刀長外時踏步距離 ×1.3（判定不變）。
 *           ・停頓分級：每把武器每段各自的停頓（主角與敵人一起停）；收招打死敵人＝0.25 秒慢動作。
 *           ・刀光（304）的停頓表同步成這張表。
 * 依賴    : 03_actors（startAct／fire 的 G.CMB2 掛鉤）、13_weapons、304_slashfx（G.SLASHFX.WPN）、09_main（G.slowT）
 */
G.MOD(2960, '330_combo2', (function () {
  'use strict';
  const H = G.H, SC = G.SC;
  /* 停頓（格，60fps）：[第一段, 中段…, 收招] */
  const HST = { katana: [3, 3, 5, 10], nodachi: [6, 7, 12], naginata: [4, 4, 4, 9], yari: [3, 3, 10], yumi: [2, 2, 6], teppo: [4, 4, 12] };
  const wid = () => G.WPN.curId(), clen = () => { const wp = G.WPN.cur(); return wp && wp.combo ? wp.combo.length : 3; };
  const isFin = () => (H.combo || 0) >= clen() - 1;
  const finName = n => { const wp = G.WPN.cur(); return !!(wp && wp.combo && wp.combo[wp.combo.length - 1] === n); };   /* 出招當下 H.combo 還沒更新，用招名判斷 */
  function stopOf() { const t = HST[wid()]; if (!t) return 0; return isFin() ? t[t.length - 1] : t[Math.min(H.combo || 0, t.length - 2)]; }
  function nearest(R) { const s = SC.depth(H.y); let best = null, bd = 1e9; for (const e of G.E) { if (e.st === 'dead' || e.delay > 0 || e.ally) continue; const dx = e.x - H.x, dy = (e.y - H.y) * 1.8, d = Math.hypot(dx, dy);
      if (Math.abs(e.y - H.y) < G.HERO_H * 0.7 * s && d < R && d < bd) { bd = d; best = e; } } return best ? [best, bd] : null; }
  const CM = G.CMB2 = { on: true, HST,
    onStart(a, name, kind) { if (!CM.on || kind !== 'atk' || !a) return; const ev = a.ev && a.ev[0], at = ev && ev.at, c = a.c || {}, s = SC.depth(H.y), wi = wid(), ranged = wi === 'yumi' || wi === 'teppo';
      let mv = c.mv ? c.mv.slice() : null, cx = c.cx ? c.cx.slice() : null;
      /* 柔性鎖定 */
      const nb = nearest(G.HERO_H * s * 1.6 * (ranged ? 3 : 1)); if (nb) { const dx = nb[0].x - H.x; if (Math.abs(dx) > 4) H.face = Math.sign(dx);
        const reach = ((ev && ev.reach) || 50) * 1.4 * s; if (mv && mv[0] > 0 && nb[1] > reach * 0.8) mv[0] *= 1.3; }
      /* 踏步提前（只動往前踏，後座不動） */
      if (mv && mv[0] > 0 && at && mv[2] > at) { const d = Math.max(2, mv[2] - mv[1]); mv[2] = Math.max(2, at - 1); mv[1] = Math.max(0, mv[2] - d); }
      /* 接段點：非收招段＝判定後 5 格 */
      if (at && !finName(name)) { const c0 = Math.min(a.T - 1, at + 5); cx = [0, 1, 2].map(i => Math.min(cx && cx[i] != null ? cx[i] : a.T * 0.6, c0)); }
      if (mv || cx) a.c = Object.assign({}, c, mv ? { mv } : {}, cx ? { cx } : {}); },
    onHit(a, big, n) { if (!CM.on || !a || a.kind !== 'atk') return; const v = stopOf(); if (v) G.hitstop = Math.max(G.hitstop || 0, v);
      if (isFin()) { let kill = 0; for (const e of G.E) if ((e.hp <= 0 || e.st === 'dead') && !e._cm2k) { e._cm2k = 1; kill++; } if (kill) G.slowT = Math.max(G.slowT || 0, 15); } } };
  /* 普攻命中（時間軸 c.hit 與舊式 fire 都會走 damageOni）：停頓分級＋收招擊殺慢動作 */
  (function hk() { if (!G.damageOni || !G.WPN) return G.WAIT(hk, 80); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const r = d0.apply(this, arguments);
      try { const a = H.act; if (CM.on && a && (a.kind === 'atk' || a._cm2) && e) { const own = !(opt && opt.party) && !G.EXTD(opt), v = a._cm2 ? a._cm2.stop : stopOf(); if (own && v) G.hitstop = Math.max(G.hitstop || 0, v);   /* r3.835.0：只有主角這一下砍中才停；夥伴、追加傷害不停 */
          if (own && (a._cm2 || isFin()) && (e.hp <= 0 || e.st === 'dead') && !e._cm2k) { e._cm2k = 1; G.slowT = Math.max(G.slowT || 0, 15); }
          if (a._cm2 && a._cm2.onHit) a._cm2.onHit(e); } } catch (x) {}
      return r; }; })();
  CM.onHit = null;   /* 改由 damageOni 統一處理 */
  /* r3.832.0：和弓、鐵砲的停頓上限（09_main 每次要停之前呼叫）。連續命中時 12 格內只重停一次，其餘最多 1 格；近戰不動。
     各來源（普攻表、會心演出、箭命中、武技）會互相蓋成最大值，所以在這裡統一收，不逐一改來源。主角自己挨打的停頓不收 */
  const RCAP = { yumi: [2, 4], teppo: [3, 7] }; let hsLeft = 0, hsT = -99;
  CM.capStop = function () { const c = RCAP[wid()], n = G.hitstop; if (c && CM.on && n > hsLeft && G.t - (H._iT == null ? -99 : H._iT) > 2) {
      if (G.t - hsT < 12) G.hitstop = Math.max(hsLeft, 1); else { G.hitstop = Math.min(n, n >= 8 || (H.act && H.act.kind === 'atk' && isFin()) ? c[1] : c[0]); hsT = G.t + G.hitstop; } }
    hsLeft = Math.max(0, G.hitstop - 1); };
  /* ---------- r3.682.0 第二批：節奏對比（第二段較快、4 段武器第三段帶預備）＋收招前的預備停頓＋刀光池 ----------
     節奏表：[第一段, 中段, 收招, 收招後鎖, 收招倍率, 4 段武器第三段]（秒） */
  const RT = { katana: [0.38, 0.32, 0.80, 0, 1.6, 0.44], nodachi: [0.62, 0.55, 1.35, 0, 2.2], naginata: [0.52, 0.45, 1.20, 0, 1.9, 0.62], yari: [0.42, 0.36, 1.05, 0, 1.8], yumi: [0.48, 0.42, 1.10, 0, 1.8], teppo: [0.55, 0.48, 1.40, 0, 2.3] };
  (function rt(n) { const R = G.RHYTHM; if (!R || (n || 0) < 3) return G.WAIT(() => rt((n || 0) + 1), 400); for (const w in RT) if (R.T[w]) { R.T[w].length = 0; RT[w].forEach((v, i) => { R.T[w][i] = v; }); } })();
  /* 收招預備：近戰收招開頭定住 6 格＋刀上一點金光（讓「噠、噠、蓄——咚」成立）；射擊類由第四批處理 */
  const PRE = { katana: 6, nodachi: 8, naginata: 6, yari: 6 };
  (function hs() { if (!G.heroStep) return G.WAIT(hs, 60); const s0 = G.heroStep; G.heroStep = function () { const a = H.act;
      if (CM.on && a && a._pre > 0) { a._pre--; return; }
      return s0.apply(this, arguments); }; })();
  const so0 = CM.onStart; CM.onStart = function (a, name, kind) { so0.apply(this, arguments); if (!CM.on || kind !== 'atk' || !a || !finName(name)) return; const p = PRE[wid()]; if (!p || a._chg) return; a._pre = p;
    const T = G.BOSS && G.BOSS.T5 && G.BOSS.T5(), s = SC.depth(H.y), k = G.HERO_H * s; if (T) { T.part('P1_5', H.x + H.face * k * 0.35, H.y - k * 0.62, k * 0.55, { life: 260, col: '#ffe8a0', mode: 'lighter', a: 0.9, grow: 0.6, fi: 0.05 }); } };
  /* 刀光池（只用現有軌跡；收招固定）：野太刀加薙刀的長柄逆袈裟，讓大刀也有斜上撈的一刀 */
  (function pl() { const S = G.SLASHFX; if (!S || !S.WPN || !S.TR) return G.WAIT(pl, 200); const W = S.WPN; if (W.nodachi && S.TR.nggyaku && W.nodachi.pool.indexOf('nggyaku') < 0) W.nodachi.pool.push('nggyaku'); })();
  /* 刀光的停頓表同步 */
  (function sy() { const S = G.SLASHFX; if (!S || !S.WPN) return G.WAIT(sy, 200); const W = S.WPN;
    if (W.katana) W.katana.stop = [3, 3, 10]; if (W.nodachi) W.nodachi.stop = [6, 7, 12]; if (W.naginata) W.naginata.stop = [4, 4, 9]; if (W.yari) W.yari.stop = [3, 3, 3, 10]; })();
  /* ---------- r3.683.0 第三批：延遲分支（第二段打完停一下再按）＋收招長按蓄力 ----------
     分支：第二段自然收招後 0.07～0.45 秒內再按普攻＝分支招（連按會直接接第三段，不會進分支）
     蓄力：野太刀／長槍／和弓的收招，按住不放＝蓄力（0.33 秒一級，三級）；放開出招；滿級後 0.17 秒內放開＝完美（再 ×1.2）。蓄力中定在起手、野太刀霸體 */
  const BRT = G.DATA['330_combo2'].BRT;
  /* r3.715.0：兩種按法分成兩招——按住＝重、慢、有霸體（上面 BRT）；停頓＝快、帶位移或換方向（BRP） */
  const BRP = { katana: { clip: 'step_cut', n: '踏込', m: 1.1, stop: 5, shake: 2, quick: 1 }, nodachi: { clip: 'side_path', n: '側薙', m: 1.1, stop: 6, shake: 3, quick: 1 },
    naginata: { clip: 'gliding_wing', n: '滑翔', m: 1.0, stop: 4, shake: 2, quick: 1 }, yari: { clip: 'rising_point', n: '突き上げ', m: 1.1, stop: 5, shake: 2, quick: 1 },
    yumi: { clip: 'moving_shot', n: '移步射', m: 0.95, stop: 3, shake: 1, quick: 1 }, teppo: { clip: 'retreat_shot', n: '退步射', m: 1.1, stop: 5, shake: 2, quick: 1 } };
  const ARMOR = { katana: 1, nodachi: 1, yari: 1 };   /* 按住分支：出招中霸體 */
  const CHG = { nodachi: 1, yari: 1, yumi: 1 }, CKW = { nodachi: [1, 1.35, 1.7, 2.2], yari: [1, 1.25, 1.5, 1.8], yumi: [1, 1.3, 1.6, 2.0] }, LVT = [20, 40, 60];   /* r3.686.0：蓄力倍率依武器（模擬後回調） */
  const PAUSE = 22; const BR = { until: -1, from: -1, loops: 0, def: null }; let prevA = null, prevIdx = -1;
  /* r3.690.0 分支刀光：交給 304 的新刀光（屬性顏色照普攻規則），只用現有軌跡；出刀對齊這招第一下打中的時間 */
  const BSL = { katana: [['yoko', 1]], nodachi: [['ndyoko', 0], ['ndgyaku', 0]], naginata: [['ngmai', 0]], yari: [['ngyoko', 0]] };
  /* r3.738.0：打刀分支照交接（p.1）：居合・瞬＝拔斬 S01＋殘線 T02（交接表 0.35 透明、6 格收光）；踏込＝A06。在這一下打中前 2 格出；動作圖附帶的白色斬擊圖不放（G.KTOWN） */
  function branchSlash(a) { const S = G.SLASHFX, L = BSL[wid()]; if (!S || !S.spawnAs || !L) return; a._slx = 1; const ev = a.ev && a.ev[0], hitMs = (ev ? ev.at : 8) * 1000 / 60, f = H.face || 1;
    if (wid() === 'katana' && G.KTSLASH !== false && S.ktSpr && S.hasIm('kt_S01')) { a._kt = 1; const at = ev ? ev.at : 8, go = () => { if (H.act !== a) return; const g = H.face || 1; if (a.name === 'iai_basic') { const x = H.x, y = H.y, hh = G.HERO_H * G.SC.depth(y);   /* r3.740.0 居合・瞬「拔跡」：人順著墨跡衝到敵人面前（3 格），墨一路刷到敵人腳下，刷到時身前才出現「一」字刀光 */
          let dx = 1.6 * hh; for (const e of G.E) { if (!e || e.st === 'dead' || e.hp <= 0) continue; const ex = (e.x - x) * g; if (ex > 0.3 * hh && ex < 3.6 * hh && Math.abs(e.y - y) < 0.7 * hh) dx = Math.min(dx, Math.max(0.5 * hh, ex - 0.75 * hh)); }
          const D = dx / hh, x0 = 0.1, x1 = D + 0.65, xc = (x0 + x1) / 2, R = 30, X0 = 0.3, X1 = 2.1, xc2 = (X0 + X1) / 2, R2 = 5;
          S.brush({ id: 'X01', x, y, f: g, c: [xc, 0.05 + R, 1, 0], a0: Math.acos((x0 - xc) / R), a1: Math.acos((x1 - xc) / R), R, W: 0.34, dur: 3, hold: 320, ink: 1 });   /* 地面：純墨筆刷往敵人腳下刷過去 */
          for (let i = 1; i <= 3; i++) G.STORY.later(i, () => { if (H.act !== a) return; const nx = x + g * dx * i / 3; if (!G.SC.walkable || G.SC.walkable(nx, H.y)) H.x = nx; });
          G.STORY.later(3, () => { if (H.act !== a) return; S.brush({ id: 'X02', x: H.x, y: H.y, f: g, c: [xc2, 0.78 - R2, 1, 0], a0: -Math.acos((X0 - xc2) / R2), a1: -Math.acos((X1 - xc2) / R2), R: R2, W: 0.46, dur: 2, hold: 220, ft: 0.5 }); }); } else S.ktSpr('A06', H.x, H.y, g); }; if (at <= 2) go(); else G.STORY.later(at - 2, go); return; }
    if (wid() === 'yari' && G.KTSLASH !== false && G.YRMESH !== false && S.yr) { a._kt = 2; const at = ev ? ev.at : 8, go = () => { if (H.act !== a) return; S.yr(a.name === 'ground_sweep' ? 'A09' : 'S06', H.x, H.y, H.face || 1); }; if (at <= 2) go(); else G.STORY.later(at - 2, go); return; }   /* r3.741.0 長槍分支：橫掃 A09（前後半環）、突き上げ S06 */
    const nd = wid() === 'nodachi' && G.KTSLASH !== false && S.shape; if (nd) a._kt = 2;   /* r3.739.0 野太刀分支：旋身斬 B04／側薙 B05＋反手 A04 交接外形；動作圖附帶的白色斬擊不放（G.KTOWN） */
    L.forEach(([k, hv], i) => { const lead = S.lead(k, !!hv), go = () => { if (H.act !== a) return; const o = S.spawnAs(k, !!hv, H.x, H.y, (i % 2 && !nd ? -f : f), a.name);   /* 野太刀：反手 A04 交接圖本身就是朝前的反手，不翻面 */ if (o) { o.t = Math.max(0, lead - Math.max(0, hitMs - (i * 120))); if (nd) S.shape(o, i ? 'A04' : a.name === 'back_turn' ? 'B04' : 'B05'); } };
      const wait = Math.max(0, hitMs + i * 120 - lead); if (wait < 17) go(); else G.STORY.later(Math.round(wait / 1000 * 60), go); }); }
  (function sm() { const W = G.WFX; if (!W || !W.smear || W.smear._cm2) return G.WAIT(sm, 300); for (const nm of ['smear', 'swing', 'stab', 'spear']) { const f0 = W[nm]; if (!f0) continue; W[nm] = function () { const a = H.act; if (CM.on && a && a._slx) return {}; return f0.apply(this, arguments); }; W[nm]._cm2 = 1; } })();
  function startBranch(def, again) { const ok = G.heroStartAct(def.clip, 'skill', { mult: def.m }); const a = H.act; if (!ok || !a) return false;
    a.ev = a.ev.map(e => Object.assign({}, e, def.circle ? { shape: 'circle', reach: (e.reach || 50) * 1.15 } : {}, def.fan ? { angles: def.fan } : {}, def.kb ? { kb: def.kb } : {}));
    a._cm2 = { stop: def.stop, onHit() { SC.shake = Math.max(SC.shake || 0, def.shake || 0); } }; H.combo = 99;
    { const ev0 = a.ev && a.ev[0], at = ev0 ? ev0.at : 10, cx = (a.c && a.c.cx) || [a.T * 0.6, a.T * 0.6];   /* r3.715.0：命中後約 20 格就能閃（多圈的車輪另有圈界規則） */
      if (!def.loops) a.c = Object.assign({}, a.c, { cx: [cx[0], Math.min(cx[1] != null ? cx[1] : a.T * 0.6, at + 20)] });
      if (!def.quick && ARMOR[wid()] && G.BUFF && G.BUFF.add) G.BUFF.add('armor', 1, Math.min(a.T, at + 6));
      if (!again) { CM.lastPath = def.quick ? 'pause' : 'hold'; if (CM.onPath) try { CM.onPath(CM.lastPath); } catch (x) {} } } try { branchSlash(a); } catch (x) {} if (!again) { BR.loops = (def.loops || 1) - 1; BR.def = def;  }
    const T = G.BOSS && G.BOSS.T5 && G.BOSS.T5(), k = G.HERO_H * SC.depth(H.y); if (T && !again) T.part('P1_5', H.x, H.y - k * 0.55, k * 0.9, { life: 220, col: (G.SLASHFX && G.SLASHFX.curEl && G.SLASHFX.curEl() !== 'none' && G.SLASHFX.ramp) ? G.SLASHFX.ramp(0.3) : '#fff2c8', mode: 'lighter', a: 0.8, grow: 0.5 }); return true; }   /* 分支成立提示（r3.683）：r3.738.0 改跟勾玉屬性色 */
  const armor0 = () => { const GR = G.GROW; if (!GR || !GR.armor || GR.armor._cm2) return G.WAIT(armor0, 200); const f0 = GR.armor; GR.armor = function () { const a = H.act; if (a && a._chg && !a._chg.rel && wid() === 'nodachi') return true; return f0.apply(this, arguments); }; GR.armor._cm2 = 1; }; armor0();
  function chgFx(a, lv) { const T = G.BOSS && G.BOSS.T5 && G.BOSS.T5(), k = G.HERO_H * SC.depth(H.y), col = ['#ffd870', '#ff7040', '#ffffff'][lv - 1];
    if (T) { T.part('P1_5', H.x, H.y - k * 0.5, k * (0.7 + lv * 0.25), { life: 260, col, mode: 'lighter', a: 0.9, grow: 0.5 }); }
    SC.shake = Math.max(SC.shake || 0, lv + 1); if (G.AU && G.AU.sfx) try { G.AU.sfx('swing'); } catch (x) {} }
  CM.tk = 0; const TKc = () => CM.tk; CM.rt = 0;
  (function rs() { if (!G.step) return G.WAIT(rs, 60); const st0 = G.step; G.step = function () { CM.rt++; const IN = G.IN; if (IN && IN.atk && !CM._la) { CM.pkRp = CM.pkR || -99; CM.pkR = CM.rt; } CM._la = !!(IN && IN.atk);
      try { const a = H.act, down = !!(IN && IN.down && IN.down('atk')), mine = CM.on && CM.pkR > (BR.s1R || 0) && a && a.kind === 'atk' && ((H.combo || 0) === 0 || a === BR.s2) && BRT[wid()];   /* 按住武裝：每個畫面格都算（打中停頓也算） */
        BR.hHeld = !!(mine && down && BR.arm !== CM.pkR); BR.hT = BR.hHeld ? CM.rt - CM.pkR : 0; if (BR.hHeld && BR.hT >= 8) BR.arm = CM.pkR; } catch (x) {} return st0.apply(this, arguments); }; })();   /* r3.686.0：自己的節拍計數（跟著主角更新走；停頓、暫停時不前進），分支與裝填都用它 */
  (function hs2() { if (!G.heroStep) return G.WAIT(hs2, 60); const s0 = G.heroStep; G.heroStep = function () { const IN = G.IN, a = H.act; CM.tk++;
      if (CM.on) {
        if (BR.def && !(a && a._cm2)) { BR.def = null; BR.loops = 0; }   /* r3.686.0：分支被打斷（受擊、換圖）時清掉，避免之後分支永遠出不來 */
        /* r3.714.0：車輪等多圈分支——閃避先記住，到這一圈最後 10 格（圈與圈的交界）就退出，後面幾圈的傷害不再出 */
        BR.dgP = BR.def && a && a._cm2 && (BR.def.loops || 1) > 1 && (IN.m1 || IN.m2) ? (IN.m1 ? 'm1' : 'm2') : null;   /* 先讓原本的取消規則處理；被吃掉才記住 */
        if (BR.def && a && a._cm2 && BR.dg && H.t >= a.T - 10) { const k = BR.dg; BR.dg = null; BR.def = null; BR.loops = 0; H.act = null; H.st = 'idle'; IN[k] = true; }
        else if (!(BR.def && a && a._cm2)) BR.dg = null;
        /* 蓄力中 */
        if (a && a._chg && !a._chg.rel) { const c = a._chg; if (IN.down && IN.down('atk') && c.t < 120) { c.t++; for (let i = 0; i < 3; i++) if (c.t === LVT[i]) { c.lv = i + 1; if (c.lv === 3) c.t3 = c.t; chgFx(a, c.lv); }
            if (c.t % 6 === 0) { const T = G.BOSS && G.BOSS.T5 && G.BOSS.T5(), k = G.HERO_H * SC.depth(H.y); if (T) T.pt('fire_ember', H.x, H.y - k * 0.3, k, 2 + c.lv, { sp: 2, rx: 0.8 }); }
            IN.atk = false; return; }
          c.rel = 1; c.perfect = c.lv === 3 && c.t - c.t3 <= 10; c.mul = (CKW[wid()] || CKW.yari)[c.lv] * (c.perfect ? 1.2 : 1);   /* r3.686.0：倍率改在 damageOni 乘（時間軸命中不讀 a.mult） */
          if (wid() === 'yari' && a.c && a.c.mv) { const mv = a.c.mv.slice(); mv[0] *= 1 + 0.5 * c.lv; a.c = Object.assign({}, a.c, { mv }); }
          if (c.perfect) { G.flash = Math.max(G.flash || 0, 6); G.hitstop = Math.max(G.hitstop || 0, 4); } }
        if (a && a.name === 'sheathe' && a._cm2 && IN.atk && H.t > 10) { H.act = null; H.st = 'idle'; }   /* r3.686.0：納刀入鞘後可直接按普攻接下一輪 */
        /* r3.695.0 分支重做（依真人按法模擬）：
           ・按住：第二段那一下按住超過 8 格（點按頂多 6 格）＝武裝；第二段一打中就接分支。
           ・停頓：第二段打中後第 8～36 格內再按＝分支（四把一致，不用等動作播完）；更早按＝照常接第三段。 */
        if (IN.atk) CM.pk = TKc();
        if (a && a.kind === 'atk' && (H.combo || 0) === 0 && BR.s1 !== a) { BR.s1 = a; BR.s1Tk = TKc(); BR.s1R = CM.rt; }
        if (a && a.kind === 'atk' && (H.combo || 0) === 1 && BRT[wid()] && BR.s2 !== a) { BR.s2 = a; BR.hitTk = -1; BR.from = -1; BR.until = -1; BR.cue = 0; }
        if (a && a === BR.s2 && BR.hitTk < 0) { const ev = (a.ev && a.ev[0]) || (a.ev0 && a.ev0[0]), at = ev ? ev.at : 8; if (H.t >= at) { BR.hitTk = TKc(); const w0 = 0; BR.from = TKc() + w0; BR.until = TKc() + w0 + CM.TUNE.brW; } }
        const s2on = BR.s2 && (a === BR.s2 || !a) && BR.def === null && BRT[wid()];
        if (s2on && a === BR.s2 && BR.arm === CM.pkR && BR.arm > (BR.s1R || 0) && BR.hitTk >= 0 && !H.buf) { BR.s2 = null; BR.arm = -1; H.act = null; H.st = 'idle'; IN.atk = false; startBranch(BRT[wid()]); return; }
        if (s2on && IN.atk && !H.buf && BR.from >= 0 && TKc() >= BR.from && TKc() <= BR.until && CM.pkR - CM.pkRp >= PAUSE) { BR.s2 = null; H.act = null; H.st = 'idle'; IN.atk = false; BR.until = -1; startBranch(BRP[wid()] || BRT[wid()]); return; }
        if (s2on && !BR.cue && BR.from >= 0 && TKc() >= BR.from && TKc() <= BR.until) { BR.cue = 1; cue('ding'); }   /* r3.715.0：時間窗打開＝武器尖一點光＋輕「叮」（不再用按鍵外圈） */
        if (BR.arm === CM.pkR && BR.arm > 0 && BR._armFx !== BR.arm && H.act && H.act.kind === 'atk') { BR._armFx = BR.arm; cue('kin'); BR.flashT = TKc(); try { navigator.vibrate && navigator.vibrate(15); } catch (x) {} }   /* 按住成立＝刃上一道光＋「鏘」＋震一下 */
        if (BR.s2 && a && a !== BR.s2) BR.s2 = null;
        /* r3.695.0 收尾中按攻擊＝記住；收尾打出 10 格後（或納刀中）自動從第一段重來 */
        if (a && a.kind === 'atk' && isFin() && IN.atk && !(a._chg && !a._chg.rel)) { H._rebuf = 1; IN.atk = false; }
        if (H._rebuf && a && a.kind === 'atk' && isFin()) { const ev = (a.ev && a.ev[a.ev.length - 1]) || (a.ev0 && a.ev0[0]), at = ev ? ev.at : 10; if (H.t >= at + 10 && !(a._chg && !a._chg.rel)) { H._rebuf = 0; H.act = null; H.st = 'idle'; IN.atk = true; } }
        if (H._rebuf && a && a.name === 'sheathe' && H.t > 2) { H._rebuf = 0; H.act = null; H.st = 'idle'; IN.atk = true; }
        if (H._rebuf && !a) { H._rebuf = 0; IN.atk = true; }
        if (H._rebuf && a && a.kind !== 'atk' && a.name !== 'sheathe') H._rebuf = 0;
      }
      const r = s0.apply(this, arguments), b = H.act;
      if (CM.on) {
        if (BR.dgP && b === a && b && b._cm2) BR.dg = BR.dgP;
        if (prevA && b !== prevA) { 
          if (prevA._cm2 && BR.def) { if (BR.dg && !b) { const k = BR.dg; BR.dg = null; BR.def = null; BR.loops = 0; G.IN[k] = true; } else if (BR.loops > 0 && !b) { BR.loops--; startBranch(BR.def, 1); } else if (!b || b !== prevA) { if (BR.loops <= 0) BR.def = null; } } }
        if (b && b.kind === 'atk' && b !== prevA && isFin() && !b._cm2) { CM.lastPath = 'normal'; if (CM.onPath) try { CM.onPath('normal'); } catch (x) {} }
        if (b && b.kind === 'atk' && b !== prevA && isFin() && CHG[wid()] && !b._chg) { b._chg = { t: 0, lv: 0, rel: 0, hold: 0 }; if (!(G.IN.down && G.IN.down('atk'))) b._chg.rel = 1; else b._pre = 0; }
        prevA = H.act; prevIdx = H.act && H.act.kind === 'atk' ? (H.combo || 0) : -1; }
      return r; }; })();
  /* 蓄力收招命中：野太刀 2 級以上＝霸王斬地裂、3 級＝再大一圈＋震飛；長槍穿透停頓 */
  (function hk2() { if (!G.damageOni) return G.WAIT(hk2, 90); const d0 = G.damageOni; G.damageOni = function (e) { const a = (CM.curProj && CM.curProj.a) || H.act; if (a && a._chg && a._chg.rel && a._chg.mul > 1 && typeof arguments[1] === 'number') arguments[1] *= a._chg.mul; if (a && a._rl && typeof arguments[1] === 'number') arguments[1] *= 1.2; const r = d0.apply(this, arguments);
      try { const c = a && a._chg; if (c && c.rel && c.lv >= 1 && e && !c.fx) { c.fx = 1; const w = wid(), k = G.HERO_H * SC.depth(H.y), x = H.x + H.face * k * 0.9, GR = G.GRFX;
          if (w === 'nodachi' && c.lv >= 2 && GR) { GR.crack(x, H.y, k, c.lv >= 3 ? 1.8 : 1.3, 150); GR.boom(x, H.y, k, c.lv >= 3 ? 1.5 : 1.0, 0); SC.shake = Math.max(SC.shake || 0, c.lv >= 3 ? 10 : 7); G.hitstop = Math.max(G.hitstop || 0, c.lv >= 3 ? 14 : 12);
            if (c.lv >= 3) for (const o of G.E) if (o.st !== 'dead' && Math.hypot(o.x - x, (o.y - H.y) * 1.8) < k * 1.8) { o.kb = H.face * 6; o.air = Math.max(o.air || 0, 22); o.stun = Math.max(o.stun || 0, 22); } }
          else if (w === 'yari') { G.hitstop = Math.max(G.hitstop || 0, 10 + c.lv); }
          else if (w === 'yumi') { G.hitstop = Math.max(G.hitstop || 0, 4 + c.lv); } } } catch (x) {}
      return r; }; })();
  CM.BRT = BRT; CM.BR = BR; CM.startBranch = startBranch;   /* 測試頁用 */
  /* ---------- r3.684.0 第四批：鐵砲「據え撃ち」＋主動裝填 ----------
     收招：開頭定住 10 格架槍，槍口往前拉一條瞄準線，再重炮（停頓 12）
     裝填：收招打完出現 0.67 秒裝填條；條中金色區間按普攻＝快速裝填（下一發 ×1.2，頭上「裝填！」）；只算第一次按，區間外按＝沒有加成（r3.686.0 拿掉卡彈） */
  PRE.teppo = 10;
  const RL = { on: 0, t0: 0, dur: 40, z0: 0.5, z1: 0.72, jam: -1, nextMul: 1 };
  const pop = (v, col) => G.NUMS.push({ x: H.x, y: H.y - G.HERO_H * SC.depth(H.y) - 12, v, t: 0, col });
  (function hs3() { if (!G.heroStep) return G.WAIT(hs3, 60); const s0 = G.heroStep; G.heroStep = function () { const IN = G.IN;
      if (CM.on && wid() === 'teppo') {
        if (TKc() < RL.jam) IN.atk = false;
        else if (RL.on && H.act && (H.act.kind === 'dodge' || H.act.kind === 'dash')) RL.t0++;   /* r3.723.0：裝填中閃避／後跳＝裝填暫停，落地保留這次機會 */
        else if (RL.on && IN.atk && G.BODY2 && G.BODY2.CTR && G.BODY2.CTR.until > G.t && !(((TKc() - RL.t0) / RL.dur) >= RL.z0 && ((TKc() - RL.t0) / RL.dur) <= RL.z1)) RL.on = 0;   /* 完美閃避後亮區外按＝反擊（不吃裝填）；亮區內照算裝填 */
        else if (RL.on) { const q = (TKc() - RL.t0) / RL.dur; if (q > 1) RL.on = 0; else if (IN.atk) { RL.on = 0; RL.lastQ = q; RL.lastT = TKc(); RL.lastOk = q >= RL.z0 && q <= RL.z1;
            if (q >= RL.z0 && q <= RL.z1) { RL.nextMul = 1.2; pop('裝填！', '#ffd76a'); G.hitstop = Math.max(G.hitstop || 0, 2); if (G.AU && G.AU.sfx) try { G.AU.sfx('swing'); } catch (x) {} }
            else pop(q < RL.z0 ? '太早' : '太晚', '#a8a8a8'); } } }   /* r3.714.0：分開太早／太晚，並在裝填條上留下這次按的位置 */   /* 只算第一次按；區間外＝沒加成。按下去一定會開槍（原本這一下被裝填條吃掉，按了沒反應） */
      const a0 = H.act, r = s0.apply(this, arguments), b = H.act;
      if (CM.on && wid() === 'teppo') { if (a0 && a0.kind === 'atk' && a0._tpFin && b !== a0) { RL.on = b ? 0 : 1; RL.t0 = TKc(); } else if (b && b !== a0 && b.kind === 'atk') RL.on = 0;   /* 已經接著開下一槍就不出裝填條 */
        if (b && b.kind === 'atk' && b !== a0) { if (isFin()) b._tpFin = 1; if (RL.nextMul > 1) { RL.nextMul = 1; b._rl = 1; } } }
      return r; }; })();
  (function ud() { if (!G.UI || !G.UI.draw) return G.WAIT(ud, 80); const d0 = G.UI.draw; G.UI.draw = function () { const r = d0.apply(this, arguments);
      try { if (G.mode === 'play' && CM.on && wid() === 'teppo') { const ctx = G.ctx, s = SC.depth(H.y), p = SC.toScreen(H.x, H.y - G.HERO_H * s * 1.15, H.y), a = H.act, Z = SC.view().Z;
          if (a && a._pre > 0 && a._tpFin) { const m = SC.toScreen(H.x + H.face * G.HERO_H * s * 0.5, H.y - G.HERO_H * s * 0.55, H.y), L = G.HERO_H * s * 4.2 * Z, k = 1 - a._pre / 10;
            ctx.save(); const gr = ctx.createLinearGradient(m.x, m.y, m.x + H.face * L, m.y); gr.addColorStop(0, 'rgba(255,214,120,' + (0.9 * k) + ')'); gr.addColorStop(1, 'rgba(255,120,60,0)'); ctx.strokeStyle = gr; ctx.lineWidth = 2.2 + 1.2 * k; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x + H.face * L * (0.3 + 0.7 * k), m.y); ctx.stroke(); ctx.restore(); }
          if (!RL.on && RL.lastT != null && TKc() - RL.lastT < 36) { const w = 64, h = 7, x = p.x - w / 2, y = p.y - 8, al = 1 - (TKc() - RL.lastT) / 36; ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = 'rgba(14,10,8,.75)'; G.rr(x - 2, y - 2, w + 4, h + 4, 3); ctx.fill();
            ctx.fillStyle = 'rgba(227,194,122,.85)'; ctx.fillRect(x + w * RL.z0, y, w * (RL.z1 - RL.z0), h); ctx.fillStyle = RL.lastOk ? '#7de08a' : '#ff6b5a'; ctx.fillRect(x + w * RL.lastQ - 1.5, y - 3, 3.5, h + 6); ctx.restore(); }
          if (RL.on) { const q = Math.min(1, (TKc() - RL.t0) / RL.dur), w = 64, h = 7, x = p.x - w / 2, y = p.y - 8; ctx.save(); ctx.fillStyle = 'rgba(14,10,8,.75)'; G.rr(x - 2, y - 2, w + 4, h + 4, 3); ctx.fill();
            ctx.fillStyle = 'rgba(227,194,122,.85)'; ctx.fillRect(x + w * RL.z0, y, w * (RL.z1 - RL.z0), h); ctx.fillStyle = '#fff3d8'; ctx.fillRect(x + w * q - 1, y - 2, 2.5, h + 4);
            ctx.strokeStyle = 'rgba(227,194,122,.6)'; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, h); G.txt('裝填', x - 6, y + h / 2, 10, '#e3c27a', 'right', G.FONT_S, 700); ctx.restore(); } } } catch (x) {}
      return r; }; })();
  CM.RL = RL;
  /* ---------- r3.685.0 第五批：各武器收尾細節 ----------
     打刀：第 4 段打完自動納刀（sheathe），入鞘那一刻對身邊敵人補一次小判定＋停頓 6
     薙刀：收招（挑上）打中＝挑飛
     長槍：第一段一按兩刺（打中後 5 格再補一刺 ×0.5，停頓 2） */
  (function hs4() { if (!G.heroStep) return G.WAIT(hs4, 60); const s0 = G.heroStep; G.heroStep = function () { const a0 = H.act, r = s0.apply(this, arguments), b = H.act;
      try { if (CM.on && wid() === 'katana' && a0 && a0.kind === 'atk' && a0.name === 'combo_finish_1' && !b && !a0._sh) { a0._sh = 1;
          if (G.heroStartAct('sheathe', 'skill', { mult: 0.4 })) { const sa = H.act; sa._cm2 = { stop: 6 }; G.STORY.later(9, () => { if (H.act !== sa) return; const s = SC.depth(H.y), R = G.HERO_H * s * 1.1; let n = 0;
              for (const e of G.E) if (e.st !== 'dead' && !e.ally && Math.hypot(e.x - H.x, (e.y - H.y) * 1.8) < R) { G.damageOni(e, 0.4, false); n++; }
              if (n) { G.hitstop = Math.max(G.hitstop || 0, 6); SC.shake = Math.max(SC.shake || 0, 2); } if (G.AU && G.AU.sfx) try { G.AU.sfx('swing'); } catch (x) {} }); } } } catch (x) {}
      return r; }; })();
  (function hk5() { if (!G.damageOni) return G.WAIT(hk5, 100); const d0 = G.damageOni; G.damageOni = function (e, mult, big) { const a = H.act, r = d0.apply(this, arguments);
      try { if (CM.on && a && e && e.st !== 'dead') { const w = wid();
          if ((!a.mvx || a.mvx.norm) && (a.kind === 'atk' || a._cm2) && isFin() && !(a._cm2 && BR.loops > 0) && !(arguments[4] && arguments[4].party) && !G.EXTD(arguments[4]) && G.BLOW) G.BLOW(e);   /* 普攻第三下、分支最後一圈：打飛（331） */
          if (w === 'naginata' && a.name === 'combo_finisher_2') { e.air = Math.max(e.air || 0, 18); e.stun = Math.max(e.stun || 0, 18); }
          if (w === 'yari' && a.kind === 'atk' && a.name === 'normal_1' && !a._dj && !big) { a._dj = 1; G.STORY.later(5, () => { if (e.st !== 'dead' && e.hp > 0) { G.damageOni(e, (mult || 1) * 0.5, false); G.hitstop = Math.max(G.hitstop || 0, 2); } }); } } } catch (x) {}
      return r; }; })();
  /* ---------- r3.687.0 和弓：蓄力改用現成「拉滿瞄準」動作（full_aim）並停在拉弓進度；箭／子彈命中依射出的那一招給停頓＋火花 ---------- */
  (function hs5() { if (!G.heroStep) return G.WAIT(hs5, 60); const s0 = G.heroStep; G.heroStep = function () { const a = H.act, c = a && a._chg;
      try { if (CM.on && c && wid() === 'yumi') { const u = G.ANIM.get('w_yumi'), fa = u && u.act && u.act.full_aim;
          if (!c.rel && fa) { if (!c.r0) { c.r0 = a.r; a.r = fa; } const nat = G.ANIM.dur ? G.ANIM.dur(fa) : 600; a.animMs = Math.min(nat - 1, nat * 0.92 * Math.min(1, c.t / LVT[2])); }
          else if (c.rel && c.r0) { a.r = c.r0; c.r0 = null; delete a.animMs; } } } catch (x) {}
      return s0.apply(this, arguments); }; })();
  CM.onProj = function (p, e) { const a = p && p.a; if (!CM.on || !a || (a.kind !== 'atk' && !a._cm2)) return; const wp = G.WPN.cur(), fin = wp && wp.combo && wp.combo[wp.combo.length - 1] === a.name, c = a._chg, w = wid();
    const t = HST[w] || [2, 2, 6], v = a._cm2 ? a._cm2.stop : fin ? t[t.length - 1] + (c && c.rel ? (c.lv >= 3 ? 2 : c.lv) : 0) : t[0]; G.hitstop = Math.max(G.hitstop || 0, v);
    const T5 = G.BOSS && G.BOSS.T5 && G.BOSS.T5(), k = G.HERO_H * SC.depth(e.y); if (T5) T5.part('P1_5', e.x, e.y - k * 0.5, k * (fin ? 0.9 : 0.5), { life: 180, col: w === 'teppo' ? '#ffb070' : '#fff2c8', mode: 'lighter', a: 0.85, grow: 0.5 });
    if (fin) SC.shake = Math.max(SC.shake || 0, c && c.perfect ? 6 : 3); };
  /* ---------- r3.688.0 普攻傷害數字合併：同一隻敵人 0.3 秒內的普攻（含分支）一般傷害加成一個數字；會心、最後一擊照舊單獨跳 ---------- */
  (function hk6() { if (!G.damageOni) return G.WAIT(hk6, 110); const d0 = G.damageOni; G.damageOni = function (e) { const n0 = G.NUMS ? G.NUMS.length : 0, a = H.act, r = d0.apply(this, arguments);
      try { const N = G.NUMS; if (CM.on && e && a && (a.kind === 'atk' || a._cm2) && N && N.length === n0 + 1) { const L = N[n0]; if (typeof L.v === 'number' && !L.crit && !L.hurt && !(e.hp <= 0)) { L._e = e;
            const P = N.find(q => q !== L && q._e === e && typeof q.v === 'number' && !q.crit && q.t < 18); if (P) { P.v += L.v; P.t = Math.min(P.t, 4); P.pop = G.t; N.pop(); } } } } catch (x) {}
      return r; }; })();
  /* ---------- r3.689.0 測試頁「普攻手感調整」：手機上直接切換、當場生效（存在本機） ----------
     分支時間窗 0.30／0.45／0.60 秒；蓄力每級 0.25／0.33／0.45 秒；裝填金色區間 15％／22％／35％ */
  const TO = { brW: [18, 30, 40], lv: [15, 20, 27], zw: [0.15, 0.22, 0.35] }, TN = { brW: '分支時間窗', lv: '蓄力每級', zw: '裝填金色區間' };
  CM.TUNE = { brW: 60, lv: 20, zw: 0.22, ring: 0 }; try { Object.assign(CM.TUNE, JSON.parse(localStorage.getItem('ol_cm2tune') || '{}')); } catch (x) {} CM.TUNE.brW = Math.max(60, CM.TUNE.brW || 0);   /* r3.715.0：停頓分支時間窗 0.67→1 秒；外圈倒數預設關 */
  function applyTune() { const T = CM.TUNE; LVT[0] = T.lv; LVT[1] = T.lv * 2; LVT[2] = T.lv * 3; RL.z0 = 0.61 - T.zw / 2; RL.z1 = 0.61 + T.zw / 2; try { localStorage.setItem('ol_cm2tune', JSON.stringify(T)); } catch (x) {} }
  applyTune();
  const fmt = (k, v) => k === 'zw' ? Math.round(v * 100) + '%' : (v / 60).toFixed(2) + ' 秒';
  (function hkT2() { const I = G.ID; if (!I || !I.page) return G.WAIT(hkT2, 400); if (I.page._cm2) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'combat') return r;
      try { u.head('普攻手感調整'); u.grid(Object.keys(TO).map(key => [TN[key] + '：' + fmt(key, CM.TUNE[key]) + '（點一下換）', () => { const L = TO[key], i = L.indexOf(CM.TUNE[key]); CM.TUNE[key] = L[(i + 1) % L.length]; applyTune(); G.UI.toast(TN[key] + ' → ' + fmt(key, CM.TUNE[key])); }]), u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
      return r; }; I.page._cm2 = 1; })();
  /* ---------- r3.690.0 斬鍵外圈亮光：分支時機到了＝金色外圈脈動；按住派生時外圈依按住進度畫一圈（不出招式名） ---------- */
  (function ud2() { if (!G.UI || !G.UI.draw || !G.UI.B) return G.WAIT(ud2, 80); const d0 = G.UI.draw; G.UI.draw = function () { const r = d0.apply(this, arguments);
      try { const b = G.UI.B.atk; if (G.mode === 'play' && CM.on && b && !G.MENU.open) { const ctx = G.ctx, open = BR.s2 && (H.act === BR.s2 || !H.act) && BR.def === null && BR.from >= 0 && TKc() >= BR.from && TKc() <= BR.until && BRT[wid()], armd = BR.arm === CM.pkR && H.act && H.act.kind === 'atk' && ((H.combo || 0) === 0 || H.act === BR.s2), hp = armd ? 1 : BR.hHeld && BR.hT > 0 ? Math.min(1, BR.hT / 8) : 0;
          if (CM.TUNE.ring && (open || hp)) { const t = performance.now() / 1000, R = b.r + 6; ctx.save();
            if (open) { const left = Math.max(0, (BR.until - TKc()) / (BR.until - BR.from || 28)); ctx.globalAlpha = 0.55 + 0.35 * Math.sin(t * 18); ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3; ctx.shadowColor = '#ffcf6a'; ctx.shadowBlur = 12;
              ctx.beginPath(); ctx.arc(b.x, b.y, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); ctx.stroke(); }
            if (hp) { ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffe6a8'; ctx.lineWidth = 3.5; ctx.shadowColor = '#ffcf6a'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(b.x, b.y, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hp); ctx.stroke(); }
            ctx.restore(); } } } catch (x) {}
      return r; }; })();
  /* ---------- r3.715.0 分支提示改在角色身上：武器尖的光點（時間窗內慢慢變淡）、按住成立時刃上一道光、第三下蓄力三段刻度 ---------- */
  function cue(k) { try { const AU = G.AU, ac = AU && AU.ac; if (!ac || (AU.sfxOn && !AU.sfxOn())) return; const t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination);
      const tone = (f, d, v, ty) => { const o = ac.createOscillator(); o.type = ty || 'sine'; o.frequency.setValueAtTime(f, t); o.connect(g); o.start(t); o.stop(t + d); };
      if (k === 'ding') { g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12); tone(1760, 0.12, 0, 'sine'); }
      else { g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); tone(1250, 0.18, 0, 'triangle'); tone(1870, 0.14, 0, 'triangle'); } } catch (x) {} }
  CM.cue = cue;
  const TIP = { katana: [0.6, 0.4], nodachi: [0.8, 0.45], naginata: [0.9, 0.5], yari: [1.0, 0.5], yumi: [0.4, 0.6], teppo: [0.65, 0.55] };
  function star(ctx, x, y, r, a, col) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, '#fffbe8'); g.addColorStop(0.3, col); g.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - r * 1.5, y); ctx.lineTo(x + r * 1.5, y); ctx.moveTo(x, y - r * 1.5); ctx.lineTo(x, y + r * 1.5); ctx.stroke(); ctx.restore(); }
  (function wd() { if (!G.drawHero) return G.WAIT(wd, 80); const dh0 = G.drawHero; G.drawHero = function () { const r = dh0.apply(this, arguments);
      try { if (G.mode !== 'play' || !CM.on) return r; const ctx = G.ctx, w = wid(), tp = TIP[w] || TIP.katana, s = SC.depth(H.y), k = G.HERO_H * s, f = H.face || 1, tx = H.x + f * tp[0] * k, ty = H.y - tp[1] * k;
        const open = BR.s2 && (H.act === BR.s2 || !H.act) && BR.def === null && BR.from >= 0 && TKc() >= BR.from && TKc() <= BR.until && BRT[w];
        if (open) { const left = Math.max(0, (BR.until - TKc()) / Math.max(1, BR.until - BR.from)), pulse = 0.85 + 0.15 * Math.sin(TKc() * 0.5); star(ctx, tx, ty, k * (0.07 + 0.05 * left), (0.35 + 0.65 * left) * pulse, 'rgba(255,214,120,.9)'); }
        if (BR.flashT != null && TKc() - BR.flashT < 14) { const q = (TKc() - BR.flashT) / 14, hx = H.x + f * 0.15 * k, hy = H.y - 0.5 * k; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - q;
          const g = ctx.createLinearGradient(hx, hy, tx, ty); g.addColorStop(0, 'rgba(255,230,170,0)'); g.addColorStop(Math.min(0.95, 0.2 + q), 'rgba(255,250,225,1)'); g.addColorStop(1, 'rgba(255,214,120,.2)');
          ctx.strokeStyle = g; ctx.lineWidth = k * 0.035; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke(); ctx.restore(); star(ctx, tx, ty, k * 0.1 * (1 - q * 0.5), 1 - q, 'rgba(255,230,160,.9)'); }
        const a = H.act, c = a && a._chg; if (c && !c.rel && c.t > 3) { const bw = k * 0.6, bh = k * 0.05, bx = H.x - bw / 2, by = H.y - k * 1.28; ctx.save(); ctx.fillStyle = 'rgba(14,10,8,.7)'; G.rr(bx - 2, by - 2, bw + 4, bh + 4, 3); ctx.fill();
          for (let i = 0; i < 3; i++) { const x0 = bx + i * (bw / 3) + 1, ww = bw / 3 - 2, p = Math.max(0, Math.min(1, (c.t - (i ? LVT[i - 1] : 0)) / (LVT[i] - (i ? LVT[i - 1] : 0)))); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x0, by, ww, bh); ctx.fillStyle = ['#ffd870', '#ff9a50', '#ffffff'][i]; ctx.fillRect(x0, by, ww * p, bh); }
          if (c.lv === 3 && c.t - c.t3 <= 10) { ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2; ctx.shadowColor = '#ffcf6a'; ctx.shadowBlur = 8; ctx.strokeRect(bx - 3, by - 3, bw + 6, bh + 6); }   /* 完美放開區：金邊 */
          ctx.restore(); } } catch (x) {}
      return r; }; })();
  CM.BRP = BRP;
  /* ---------- r3.715.0 道場稽古：普攻三種路（連點／按住／停頓），每輪只顯示打出哪一路 ---------- */
  const LS = { on: 0 }, STEPS = [['normal', '先連點三下普攻。'], ['hold', '點一下，第二下壓住不放。'], ['pause', '點兩下，停半拍，再點一下。']];
  const PN = p => p === 'normal' ? '普通三段' : p === 'hold' ? '按住・' + ((BRT[wid()] || {}).n || '') : '停頓・' + ((BRP[wid()] || {}).n || '');
  CM.lesson = function (done) { LS.on = 1; LS.i = 0; LS.map = SC.id; LS.res = null; LS.resT = 0; LS.done = done; G.UI.toast && G.UI.toast('稽古開始：照上方的提示出手'); };
  const op0 = CM.onPath; CM.onPath = function (p) { if (op0) op0(p); if (!LS.on) return; LS.res = p; LS.resT = CM.rt; const want = STEPS[LS.i][0];
    if (p === want) { LS.i++; if (CM.cue) CM.cue(p === 'normal' ? 'ding' : 'kin'); if (LS.i >= STEPS.length) { LS.on = 0; const d = LS.done; G.STORY.later(50, () => { if (d) d(); }); } } };
  (function ud3() { if (!G.UI || !G.UI.draw) return G.WAIT(ud3, 80); const d0 = G.UI.draw; G.UI.draw = function () { const r = d0.apply(this, arguments);
      try { if (!LS.on && !(LS.res && CM.rt - LS.resT < 90 && LS.i >= STEPS.length)) return r; if (LS.on && SC.id !== LS.map) { LS.on = 0; return r; } if (G.mode !== 'play' || (G.MENU && G.MENU.open) || G.DLG.active()) return r;
        const st = STEPS[Math.min(LS.i, STEPS.length - 1)], two = LS.res && CM.rt - LS.resT < 150;
        G.SUMI.note(LS.on ? '稽古 ' + (LS.i + 1) + '／3　' + st[1] : '稽古完成', '#FFD678', 14, two ? '這輪：' + PN(LS.res) : '', LS.res === (STEPS[Math.max(0, LS.i - 1)] || [])[0] ? '#9BE39B' : '#F2E6CC'); } catch (x) {}
      return r; }; })();
}));

/* ■ 331_movecombo
 * 說明    : 讓招式一招接一招時敵人被「黏住」、連續挨打（格鬥遊戲連段感）。按鍵與冷卻不動。
 *           ・打中就能接：招式打中後 4 格即可按下一招（同鍵下一段或別的鍵）。
 *           ・連段：招式打中後 0.6 秒內再出招打中＝連段數 +1；連段中被打的敵人持續硬直。
 *           ・擊退：起手、連接招在連段中擊退 ×0.25（敵人留在刀的範圍內）；收尾招照原值。
 *           ・吸附：連段中出下一招，往被連段的敵人貼近（最多 0.8 個身高，分 5 格）。
 *           ・衝刺招撞到敵人就停（衝刺貼上，不再衝過頭揮空）：踏步引刃、推進重心、滑翼、側突、長驅。
 *           ・挑空：挑刃散勢、落脊、低葉、昇穗打中＝把敵人挑上天；空中被招式打中＝再挑一點（停空），可以一路追打。
 *           ・打飛（G.BLOW、airHit）：妖怪被打高、還沒落地前，再被打到一下就往後飛兩個多身高。站在地上的：收尾招、普攻第三下打中，而且敵人身後 1.5 個身高內有障礙物（24_obst）＝直接打去撞。同一鍵後面還有下一招時不打飛；會砸地的招照舊砸地。大隻的（體型 1.6 以上、巨體）、頭目、劍豪、合戰的兵不動。
 *           ・砸地：收尾重擊（落斬收勢、定地破、沉葉、石突）打到空中的敵人＝砸回地面＋地裂。
 *           ・越連越重：連段 3／5／8 招停頓 +1／+2／+3、震動加大；每多一招傷害 +5%（上限 +30%）；連段中打死＝慢動作。
 *           ・刻意後退的招在連段中照做，下一招自動貼回敵人；沉步怒斬連段中蓄力加快（約 0.25 秒）。弓、鐵砲不吸附、後退照做。
 * 依賴    : 03_actors（G.heroStep、H.act.mvx、canCancel 讀 a.c.cx）、77_moves（mvx、ctx.hit 先 damageOni 後設 kb）、110（G.KT.lift）、170（G.GRFX）
 */
G.MOD(2970, '331_movecombo', (function () {
  'use strict';
  const H = G.H, SC = G.SC, HH = G.FN.hh, S = G.FN.depth;
  const MC = G.MCOMBO = { on: true, n: 0, last: -99, tk: 0, tg: new Set() };
  const DASH = new Set(['step_cut', 'advancing_weight', 'gliding_wing', 'side_gap', 'long_pierce']);
  const LAUNCH = { falling_ridge: 1.8 };   /* 昇月斬、撩天翼、挑穗追天：高度跟招式等級走，由招式自己挑 */
  const SLAM = new Set(['downward_finish', 'sinking_leaf', 'shaft_break']);
  const LONG = new Set(['sinking_charge']);
  const RNG = () => /yumi|teppo/.test((G.WPN && G.WPN.curId && G.WPN.curId()) || '');   /* 弓、鐵砲的招式自己會走位：不吸附貼身、後退照做 */
  const GAP = 36;   // 0.6 秒
  /* ---------- 第二批：招式追擊段（第一下打中後才接，沿用原招方向的刀幕＝新刀光＋屬性）；d＝第一下後第幾格 ---------- */
  const SL = (d, a0, a1, o) => Object.assign({ d, k: 's', a0, a1, r: 1.3, w: 0.4, sq: 1, sw: 4, life: 14, m: 0.45, lv: 'mid', arc: 2.4, kb: 0.4, hf: 2 }, o || {});
  const HT = (d, o) => Object.assign({ d, k: 'h', shape: 'circle', r: 1.2, m: 0.5, lv: 'heavy', kb: 0.5 }, o || {});
  const FU = {
    diagonal_lane: [SL(6, 1.0, -2.1, { sq: 0.8, rot: 0.25 })],                    // 斜線截路：斜下後反手斜上補一刀
    arc_step: [SL(7, -2.0, 0.9, { r: 1.35 })],                                    // 弧步：繞側再斬
    leaving_cut: [HT(7, { m: 0.45, lv: 'mid' }), HT(13, { m: 0.6 })],             // 離刃：延遲斬連爆
    side_wave: [SL(7, 1.0, -2.2, { r: 1.6, sq: 0.55, w: 0.45 })],                // 側浪：回掃
  };
  function follow(a, e) { const L = FU[idOf(a)], c = a.mvx && a.mvx.c; if (!L || !c) return; const t0 = H.t;
    a._mcMin = Math.min(a.T, t0 + L[L.length - 1].d + 4);
    for (const s of L) G.STORY.later(s.d, () => { if (H.act !== a && H.act) return; try {
      if (s.k === 's') c.slash(Object.assign({}, s, { face: s.back ? -a.face0 : a.face0, col: '255,255,255', edge: '255,255,255' }));
      else if (s.k === 'h') { const k = HH() * S(H.y), x = e && e.st !== 'dead' ? e.x : H.x + a.face0 * k; c.hit(Object.assign({}, s, { x, y: e ? e.y : H.y })); }
    } catch (x) { console.warn('mcombo fu', x); } }); }
  const isMv = a => a && a.mvx && !a.mvx.hiden && a.chainK !== undefined;
  const catOf = a => (a && a.mvx && a.mvx.def && a.mvx.def.cat) || '';
  const idOf = a => (a && a.name) || '';
  const inChain = () => MC.n > 0 && MC.tk - MC.last <= GAP;
  const canLift = e => e && e.st !== 'dead' && !e.boss && !e.bb && (e.ratio || 1) < 2.2;
  const lift = (e, h) => { if (G.KT && G.KT.lift) G.KT.lift(e, h); };
  /* f0＝往哪邊飛（沒給＝離開主角）；air＝被打到時在空中（等最後一下的那幾格裡落地了也照飛） */
  G.BLOW = (e, f0, air) => { const F = G.NDFX && G.NDFX.fly; if (!F || !canLift(e) || e.kz || e.kid || e.ally || e.train || e._fc === 'giant' || (e.ratio || 1) > 1.6 || e._ndFly || (G.TK && G.TK.LIVE && G.TK.LIVE.on)) return false; const f = f0 || Math.sign(e.x - H.x) || H.face || 1, up = air || (e.lz || 0) > 4;
    if (!up && !(G.OBST && G.OBST.back(e, f))) return false; F(e, up ? 0.45 : 0.3, 2.4, f); return true; };
  /* 打高以後、落地以前，再被打到一下就擊飛：普攻、招式、夥伴打到都算；燒傷、中毒這類附加傷害不算。
     不算的：把他打高的那一招自己後面幾下（夥伴打高的，0.4 秒內夥伴再打到不算）、會砸地的招（照舊砸回地面）。招式一次打很多下的，8 格內沒再打到才飛，不然後面幾下會落空 */
  function airHit(e, big, opt) { const P = opt && opt.party, a = P ? P.cur || P : G.HITA || H.act; if (e._ndFly || e.st === 'dead' || (P && G.t - (e._lfP || -99) < 24) || (a && (e._lfA === a || (!P && SLAM.has(idOf(a))))) || (G.LEON && G.LEON.CUR)) return;
    const f = P ? (P.x === undefined ? P.face : Math.sign(e.x - P.x)) : 0; if (P || !a || a.kind === 'atk' || (big && catOf(a) === '收')) { G.BLOW(e, f, 1); return; }
    const t = e._ahT = G.t; G.STORY.later(8, () => { if (e._ahT === t) G.BLOW(e, f, 1); }); }
  /* 指定某個技打中站在地上的妖怪時是擊飛還是擊退（330_combo2.json 的 KBS、KBL）；已經在空中的走 airHit。同一招對同一隻：擊飛只一次，擊退隔 12 格才再推一次。大隻的擊飛改成擊退；頭目、合戰不套用 */
  const KBS = G.DATA['330_combo2'].KBS, KBL = G.DATA['330_combo2'].KBL;
  function skBlow(e, opt) { const a = opt && opt.party ? null : G.HITA || H.act; if (!a || a.kind === 'atk' || a._cm2 || (a.mvx && a.mvx.hiden)) return; const q = KBL[KBS[idOf(a).replace(/_(basic|evolved|master)$/, '')]];
    if (!q || e.st === 'dead' || !(e.hp > 0) || e.boss || e.bb || e.kz || e.kid || e.ally || e.train || (G.TK && G.TK.LIVE && G.TK.LIVE.on)) return; const M = a._skM || (a._skM = new Map()), t0 = M.get(e); e._skK = G.t; if (t0 !== undefined && (q.up || G.t - t0 < 12)) return; M.set(e, G.t);
    const f = Math.sign(e.x - H.x) || H.face || 1, r = e.ratio || 1, big = e._fc === 'giant' || r > 1.6; if (q.up && !big) { G.NDFX.fly(e, q.up, q.back, f, 1); return; }
    e._koH = f; e.kb = f * (q.up ? KBL.b1.back : q.back) * HH() * S(e.y) / 5 / r; if (!big && e._fc !== 'armor' && !e.elite) { e.st = 'hurt'; e.t = 0; } }
  const more = a => { try { return !!(G.WPN.chain && (G.WPN.chain(a.chainK) || [])[(a.seg || 0) + 1]); } catch (x) { return false; } };   /* 同一鍵後面還有招：先別打飛 */
  /* ---------- 命中：連段計數、硬直、傷害加成、停頓、挑空／砸地、可提早接招 ---------- */
  (function hk() { if (!G.damageOni) return G.WAIT(hk, 100); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const up = !!e && (e.lz || 0) > 4 && e.st !== 'dead', r = comboHit.apply(this, arguments); if (e && !G.EXTD(opt)) { if (up) airHit(e, big, opt); else skBlow(e, opt); if (e._ndFly && e._ndFly.ex) e._skK = G.t; } return r; };
    function comboHit(e, mult, big, fc, opt) { const a = H.act, own = !(opt && opt.party) && !G.EXTD(opt);
      /* 上一招留下來的傷害（火痕、延遲爆裂、還在飛的箭）：記在上一招頭上，不能讓現在這招還沒出手就被接掉，也不停頓 */
      const src = G.HITA, late = MC.on && src && src !== a && isMv(src) && e && e.st !== 'dead';
      if (late) { if (!src._mc) { src._mc = { hit: 0, L: new Set() }; if (inChain()) MC.n++; else { MC.n = 1; MC.tg.clear(); } } if (typeof mult === 'number' && MC.n > 1) arguments[1] = mult * (1 + Math.min(0.3, 0.05 * (MC.n - 1)));
        const r = d0.apply(this, arguments); src._mc.hit++; MC.last = MC.tk; MC.tg.add(e); e._mcT = MC.tk; e._mcCat = catOf(src); e._mcA = src; if (!e.boss && !e.bb) e.stun = Math.max(e.stun || 0, GAP); return r; }
      if (!MC.on || !isMv(a) || !e || e.st === 'dead') return d0.apply(this, arguments);
      if (!a._mc) { a._mc = { hit: 0, L: new Set() }; if (inChain()) MC.n++; else { MC.n = 1; MC.tg.clear(); } }
      const n = MC.n; if (typeof mult === 'number' && n > 1) arguments[1] = mult * (1 + Math.min(0.3, 0.05 * (n - 1)));
      const r = d0.apply(this, arguments);
      try { a._mc.hit++; MC.last = MC.tk; MC.tg.add(e); e._mcT = MC.tk; e._mcCat = catOf(a); e._mcA = a;
        /* 提早接招：打中後 4 格 */
        if (a._mc.hit === 1) follow(a, e);
        const c = a.c || (a.c = {}), t4 = Math.max(H.t + 4, a._mcMin || 0); c.cx = a._mcMin ? [a._mcMin, a._mcMin] : [Math.min((c.cx && c.cx[0]) || a.T, t4), Math.min((c.cx && c.cx[1]) || a.T, t4)];
        /* 硬直（頭目不鎖） */
        if (!e.boss && !e.bb) e.stun = Math.max(e.stun || 0, GAP);
        /* 停頓：起 3、連 4、收 10；連段加成 */
        const cat = catOf(a), base = cat === '收' ? 10 : cat === '連' ? 4 : 3, bonus = n >= 8 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0; if (own) G.hitstop = Math.max(G.hitstop || 0, base + bonus);
        if (own) SC.shake = Math.max(SC.shake || 0, (cat === '收' ? 6 : 2) + bonus);
        /* 挑空／空中追擊／砸地 */
        const id = idOf(a), airborne = (e.lz || 0) > 4;
        if (canLift(e)) { if (LAUNCH[id] && !a._mc.L.has(e)) { a._mc.L.add(e); lift(e, LAUNCH[id]); }
          else if (SLAM.has(id) && airborne) { e.lzv = -Math.abs(e.lzv || 0) - 9; e.stun = Math.max(e.stun || 0, 40); const GR = G.GRFX, k = HH() * S(e.y); if (GR && !a._mc.slam) { a._mc.slam = 1; G.STORY.later(6, () => { try { GR.crack(e.x, e.y, k, 1.1, 120); GR.boom(e.x, e.y, k, 0.8, 0); } catch (x) {} }); } G.hitstop = Math.max(G.hitstop || 0, 12); }
          else if (airborne && cat !== '收') lift(e, 0.35 + Math.min(0.3, (e.lz || 0) / (HH() * S(e.y)) * 0.1));
          else if (cat === '收' && own && !more(a)) { const t0 = MC.tk; if (big) G.BLOW(e); else G.STORY.later(14, () => { if (e._mcT === t0) G.BLOW(e); }); } }   /* 沒有重擊的收尾招：14 格內沒再打到就是最後一下 */
        if ((e.hp <= 0 || e.st === 'dead') && n >= 3) G.slowT = Math.max(G.slowT || 0, 16);
      } catch (x) { console.warn('mcombo', x); }
      return r; }; })();
  /* ---------- 每格：吸附、衝刺貼上、後退改原地、擊退縮小、長蓄快轉 ---------- */
  (function hs() { if (!G.heroStep) return G.WAIT(hs, 60); const s0 = G.heroStep; G.heroStep = function () { MC.tk++; const a = H.act;
      if (!MC.on) return s0.apply(this, arguments);
      /* 新招開始 */
      if (isMv(a) && !a._mcs) { a._mcs = 1; const ch = inChain(), pa = MC.pa, back = !!(pa && (H.x - pa.x) * pa.f < -HH() * S(H.y) * 0.5); MC.pa = { x: H.x, f: a.face0 || H.face };   /* 上一招往後退了半個身高以上 → 這一招貼得更遠，連段不會斷 */ a._mcChain = ch; const id = idOf(a), pv = MC.prevId; MC.prevId = id;
        const PUSH = ch && pv === 'advancing_weight';   /* r3.714.0：野太刀推進後接招——先收住被推遠的敵人，再多補一步（單發推進照舊推遠） */
        if (PUSH) for (const e of MC.tg) if (e.st !== 'dead' && !e.boss && !e.bb) e.kb = (e.kb || 0) * 0.2;
        if (ch && catOf(a) !== '架') { let best = null, bd = 1e9; for (const e of MC.tg) if (e.st !== 'dead' && G.E.includes(e)) { const d = Math.abs(e.x - H.x) + Math.abs(e.y - H.y) * 1.5; if (d < bd) { bd = d; best = e; } }
          if (best && !RNG()) { const k = HH() * S(H.y), want = best.x - Math.sign(best.x - H.x || H.face) * (k * 0.4 + G.bodyX(best)), dx = want - H.x, cap = k * (PUSH ? 1.8 : back ? 2.0 : 0.8); H.face = Math.sign(best.x - H.x) || H.face; a.face0 = H.face; a._mag = { dx: Math.max(-cap, Math.min(cap, dx)) / 5, dy: Math.max(-k * 0.3, Math.min(k * 0.3, best.y - H.y)) / 5, n: 5 }; } }
        if (LONG.has(id) && ch) a._fast = 1; }
      if (a && a._mag && a._mag.n > 0) { H.x += a._mag.dx; H.y += a._mag.dy; a._mag.n--; }
      const x0 = H.x, y0 = H.y, hit0 = new Map(); for (const e of G.E) hit0.set(e, e.kb);
      let r = s0.apply(this, arguments);
      /* 長蓄力：連段中快轉到出手前 */
      if (a && a._fast && H.act === a) { const chg = () => !!(a.mvx && a.mvx.mode === 'ch');   /* r3.714.0：蓄力中 a.T 每格改成 t+30，舊條件永遠不成立 → 連段裡要等滿 3 秒；改成蓄力階段一律快轉（約 0.4 秒蓄滿） */
        if (chg() && !a._fastTag) { a._fastTag = 1; G.NUMS && G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 12, v: '快蓄', t: 0, col: '#ffd76a' }); }
        for (let i = 0; i < 2 && H.act === a && !(a._mc && a._mc.hit) && (chg() || H.t < a.T - 30); i++) s0.apply(this, arguments); }
      if (a && H.act === a && isMv(a)) { const k = HH() * S(H.y), id = idOf(a), dx = H.x - x0;
        /* 側突：側跳改成往前方最近敵人那一排靠（跳完槍頭對準），沒有敵人才照原方向側跳 */
        if (id === 'side_gap' && H.t <= 10) { let tg = null, bd = 1e9; for (const e of G.E) { if (e.st === 'dead' || e.delay > 0 || e.ally) continue; const rel = (e.x - H.x) * (a.face0 || H.face), dy = Math.abs(e.y - y0); if (rel > -k * 0.2 && rel < k * 2.6 && dy < k * 1.2 && rel + dy * 2 < bd) { bd = rel + dy * 2; tg = e; } }
          if (tg) H.y = y0 + (tg.y - y0) * 0.35; }
        /* 衝刺撞到敵人就停 */
        if (DASH.has(id) && dx * (a.face0 || H.face) > 0) for (const e of G.E) { if (e.st === 'dead' || e.delay > 0 || e.ally) continue; const f = a.face0 || H.face, rel = (e.x - H.x) * f;
          const bx = G.bodyX(e); if (Math.abs(e.y - H.y) < k * 0.5 && rel > -k * 0.2 && rel < k * 0.4 + bx && (e.x - x0) * f > 0) { H.x = e.x - f * (k * 0.4 + bx); break; } }
        /* 連段中起手／連接招擊退縮小 */
        if (catOf(a) !== '收') for (const e of G.E) if (e._mcT === MC.tk && e._mcA === a && e.kb && e.kb !== hit0.get(e)) e.kb *= 0.25; }
      return r; }; })();
  /* ---------- 直刺：長驅、側突、長虹突貫各用各的刺光圖（沒有交接外形時的替代）；走 304 上色（跟屬性） ---------- */
  const STAB = { long_pierce: 'ep_TH1', side_gap: 'ep_TH2', long_line: 'yr_beam' };
  (function fxb() { const SF = G.SLASHFX; if (!SF || !SF.addIm || !SF.stab) return G.WAIT(fxb, 80);
    for (const n of ['TH1', 'TH2']) { const im = new Image(); im.onload = () => SF.addIm('ep_' + n, im); im.src = 'a/p/ep/' + n + '.webp'; }
    const st0 = SF.stab; SF.stab = function (img, x0, y, f, L, ang, o) { const a = H.act, id = a && a.mvx && !a.mvx.hiden ? a.name : ''; if (img === 'ng_C1' && STAB[id] && SF.hasIm(STAB[id])) img = STAB[id]; return st0.call(this, img, x0, y, f, L, ang, o); };
  })();
  /* ---------- 連段數顯示：沿用既有 COMBO 墨字（G.COMBO.n 若存在就同步） ---------- */
}));
