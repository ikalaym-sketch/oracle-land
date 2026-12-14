/* ==========================================================================
 * 檔案    : js/342_body2.js
 * 版本    : r3.738.0  (2026-12-13)　打刀刀光重寫：還原到換包前，交接元件改照交接表原圖顯示（不變形、寬×1.2且不超過普攻、照表不透明度與格數），上色照普攻（墨底＋屬性漸層＋乾筆墨紋＋亮芯）；各招在原呼叫處直接換交接元件；白色動作圖斬擊（03／207）兩個出口都擋；分支提示光跟屬性色；舊檔備份 js/_off/bak_r3737
 * 舊版    : r3.723.0  (2026-12-13)　身法第四批：打刀閃身反擊改短居合＋薄線、身法中保留招式連段與秘傳配方時間（最多 24 格）、長槍落地不補步、和弓落地面向原目標、鐵砲裝填中閃避保留機會＋亮區外按＝反擊
 * 舊版    : r3.722.0  (2026-12-13)　身法修練重配：閃避強化改反擊時限／完美回氣、閃身後跳冷卻固定 20 格、衝刺追擊時限、誘餌自然消失不爆＋範圍、疾走勢蓄滿縮短、踏跳只加長後跳＋取代基礎 20%、修練頁顯示目前與下一級、送一次免費重置
 * 舊版    : r3.721.0  (2026-12-13)　身法第二批：閃身完美後 0.6 秒按普攻＝貼身反擊 ×1.8、瞬步點按停在敵後並回望／按住全距離、後跳背對敵人跳開＋往後推長跳＋落地前預按出手、分身本體直退上下由搖桿決定＋兩影分左右＋自然消失不爆
 * 舊版    : r3.719.0  (2026-12-13)　新增：三種身法（縮地、疾駆、霧隱）＋閃身／後跳／分身距離 ×1.35
 * 說明    : 身法仍是兩顆鍵，從清單裡選兩種。
 *           ・縮地：瞬間移到最近的遠程（或術士）敵人面前；沒有遠程就找最近的敵人。起點留殘影。冷卻 4 秒。
 *           ・疾駆：按住身法鍵向前疾跑（最長 1 秒，搖桿可微調上下），正面飛來的箭和彈被刀風打散。冷卻 3 秒。
 *           ・霧隱：放煙後小退半步，周圍敵人 1 秒內失去目標、不出手。冷卻 6 秒。
 *           距離：閃身、後跳、分身（kind＝dodge）的位移倍率 ×1.35；瞬步不變。
 * 依賴    : 03_actors（startAct 身法：wp.BD／H.lastBody／GROW.distMul）、16_growth、131_foes（G.EPROJ、G.FOES_ONSCR）、76_vfx、128_bunshin（載入順序在後）
 * ========================================================================== */
(function () {
  'use strict';
  const W = G.WPN, H = G.H, SC = G.SC, GR = G.GROW, HH = () => G.HERO_H, S = y => SC.depth(y), PI = Math.PI, rnd = (a, b) => a + Math.random() * (b - a);
  if (!W || !GR) return;
  const DEFS = [
    { id: 'shukuchi', n: '縮地', a: 'shunpo', cd: 240, u: 3, d: '瞬間移到最近的遠程敵人面前（沒有遠程就找最近的敵人）' },
    { id: 'shikku', n: '疾駆', a: 'shunpo', cd: 180, u: 3, d: '按住向前疾跑（最長 1 秒），正面的箭和彈被刀風打散' },
    { id: 'kiri', n: '霧隱', a: 'backstep', cd: 360, u: 4, d: '放煙小退半步，周圍敵人 1 秒內失去目標、不出手' }];
  for (const w of W.LIST) if (w.BD) for (const d of DEFS) if (!w.BD[d.id]) { const b = Object.assign({}, d); w.body.push(b); w.BD[d.id] = b; }
  /* 距離 ×1.35（閃身、後跳、分身） */
  if (GR.distMul) { const dm0 = GR.distMul.bind(GR); GR.distMul = function (kind) { const v = dm0.apply(this, arguments); return kind === 'dodge' ? v * 1.35 : v; }; }
  const K = y => HH() * S(y);
  const alive = e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && !(e.delay > 0);
  const onScr = e => (G.FOES_ONSCR ? G.FOES_ONSCR(e) : true);
  function dust(x, y, sc) { if (G.FX) G.FX.push({ k: 'dust', x, y, t: 0, life: Math.round(18 * (sc || 1)) }); }

  /* ---------- 縮地 ---------- */
  function shukuchi(a) { const k = K(H.y); let best = null, bd = 1e9, far = false;
    for (const pass of [1, 0]) { for (const e of G.E) { if (!alive(e) || !onScr(e)) continue; const rg = e._fc === 'ranged' || e._fc === 'spirit'; if (pass && !rg) continue; const d = Math.hypot(e.x - H.x, (e.y - H.y) * 1.5); if (d < bd && d < 7 * k) { bd = d; best = e; } } if (best) break; }
    a.dm = 0; if (!best) { far = true; }
    const x0 = H.x, y0 = H.y; if (G.VX && G.VX.ghost) G.VX.ghost(18); dust(x0, y0, 1);
    if (best) { const dir = Math.sign(H.x - best.x) || -(H.face || 1), tx = best.x + dir * (0.75 * K(best.y) + (G.bodyX ? G.bodyX(best) : 0)), ty = best.y; const q = (SC.snap && SC.snap(tx, ty, 'walk', 90)) || [tx, ty];
      if (SC.walkable(q[0], q[1])) { H.x = q[0]; H.y = q[1]; } H.face = Math.sign(best.x - H.x) || H.face; a.face0 = H.face; dust(H.x, H.y, 1.2); }
    H.inv = Math.max(H.inv || 0, 18); a.T = Math.min(a.T, H.t + 8); if (best) a._lock = [H.x, H.y];
    const x1 = H.x, y1 = H.y; if (G.VX && G.VX.custom && !far) G.VX.custom((o, ctx) => { const q = o.t / 12; if (q > 1) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(x0, y0 - 0.5 * k, x1, y1 - 0.5 * k); g.addColorStop(0, 'rgba(255,240,210,0)'); g.addColorStop(1, 'rgba(255,248,230,' + (0.8 * (1 - q)) + ')');
      ctx.strokeStyle = g; ctx.lineWidth = k * 0.05 * (1 - q * 0.7); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0 - 0.5 * k); ctx.lineTo(x1, y1 - 0.5 * k); ctx.stroke(); ctx.restore(); }, 13, 'o'); }

  /* ---------- 疾駆 ---------- */
  const heldBody = () => { const IN = G.IN, sl = W.slots ? W.slots() : null; if (!sl || !IN || !IN.down) return false; const i = (sl.M || []).indexOf('shikku'); if (i < 0) return false; return IN.down('m' + (i + 1)) || (IN.keys && IN.keys.has(i ? 'l' : 'k')); };
  function shikkuStep(a) { const k = K(H.y), f = a.face0 || H.face || 1, IN = G.IN; a.dm = 0; a._sk = (a._sk || 0) + 1;
    const hold = a._sk <= 8 || (heldBody() && a._sk <= 60); if (hold) a.T = H.t + 4; else if (!a._skEnd) { a._skEnd = 1; a.T = H.t + 6; }
    if (hold) { const sp = k * 0.11, ny = H.y + (IN && IN.my ? IN.my * k * 0.03 : 0); if (G.tryMove) G.tryMove(H, f * sp, ny - H.y); else { H.x += f * sp; H.y = ny; } if (a._sk % 3 === 0 && G.VX && G.VX.ghost) G.VX.ghost(8); if (a._sk % 5 === 0) dust(H.x - f * 0.3 * k, H.y, 0.6);
      /* 刀風：正面的飛行道具打散 */
      for (const P of (G.EPROJ || [])) { if (P.dead) continue; const rel = (P.x - H.x) * f; if (rel > -0.2 * k && rel < 1.1 * k && Math.abs(P.y - H.y) < 0.45 * k) { P.dead = 1; spark(P.x, P.y - (P.z || 0.5 * k)); } } } }
  function spark(x, y) { const k = K(y); if (G.VX && G.VX.custom) G.VX.custom((o, ctx) => { const q = o.t / 12; if (q > 1) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const an = i / 6 * 6.283, L0 = 0.05 * k + 0.3 * k * q, L1 = L0 + 0.12 * k * (1 - q); ctx.strokeStyle = 'rgba(255,236,190,' + (1 - q) + ')'; ctx.lineWidth = k * 0.018; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * L0, y + Math.sin(an) * L0 * 0.8); ctx.lineTo(x + Math.cos(an) * L1, y + Math.sin(an) * L1 * 0.8); ctx.stroke(); } ctx.restore(); }, 13, 'o'); }

  /* ---------- 霧隱 ---------- */
  const FOG = { until: 0, x: 0, y: 0 };
  function kiri(a) { const k = K(H.y); a.dm = 0.35; FOG.until = G.t + 60; FOG.x = H.x; FOG.y = H.y; H.inv = Math.max(H.inv || 0, 14);
    for (const e of G.E) { if (!alive(e)) continue; if (Math.hypot(e.x - H.x, (e.y - H.y) * 1.5) > 6.5 * k) continue; e.cd = Math.max(e.cd || 0, 60); e._fireT = Math.max(e._fireT || 0, G.t + 60); for (const m of ['_m1', '_m2', '_m3']) e[m] = Math.max(e[m] || 0, G.t + 60); e._kiriT = G.t + 60; }
    if (G.VX && G.VX.smoke) G.VX.smoke({ x: H.x, y: H.y, z: k * 0.4, n: 14, r: 1.2, col: '200,200,205', life: 70 });
    if (G.VX && G.VX.custom) { const x = H.x, y = H.y, P = []; for (let i = 0; i < 9; i++) P.push([rnd(-0.9, 0.9) * k, rnd(-0.3, 0.3) * k, rnd(0.35, 0.6) * k, rnd(0, 6.28)]);
      G.VX.custom((o, ctx) => { const q = o.t / 70; if (q > 1) return; ctx.save(); for (const [dx, dy, r, ph] of P) { const rr = r * (0.7 + 0.6 * Math.min(1, q * 3)), a = 0.38 * (q < 0.15 ? q / 0.15 : 1 - (q - 0.15) / 0.85), cx = x + dx + Math.sin(o.t * 0.04 + ph) * 0.1 * k, cy = y - 0.4 * k + dy - q * 0.3 * k; const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr); g.addColorStop(0, 'rgba(222,222,228,' + a + ')'); g.addColorStop(1, 'rgba(222,222,228,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 6.283); ctx.fill(); } ctx.restore(); }, 71, 'o'); } }
  /* 霧中：敵人不出手（近戰在 03 的 e.cd、遠程在 131 的 _fireT、特殊招在 139 的 _m1～3） */
  (function hkO() { if (!G.oniStep) return setTimeout(hkO, 80); const o0 = G.oniStep; G.oniStep = function (e) { if (e && e._kiriT && G.t < e._kiriT) { e.cd = Math.max(e.cd || 0, 2); e._fireT = Math.max(e._fireT || 0, G.t + 2); } return o0.apply(this, arguments); }; })();

  /* ---------- r3.721.0 第二批：四種身法各自的專長 ---------- */
  const TL = id => (((G.RPG && G.RPG.d && G.RPG.d().train) || {})[id] || 0);
  const isMelee = () => !/yumi|teppo/.test(W.curId ? W.curId() : '');
  const keyHeld = id => { const IN = G.IN, sl = W.slots ? W.slots() : null; if (!sl || !IN || !IN.down) return false; const i = (sl.M || []).indexOf(id); if (i < 0) return false; return IN.down('m' + (i + 1)) || (IN.keys && (i ? IN.keys.has('l') : (IN.keys.has('k') || IN.keys.has('shift')))); };
  function nearIn(f, maxK, dyK) { const k = K(H.y); let best = null, bd = 1e9; for (const e of G.E) { if (!alive(e)) continue; const rel = (e.x - H.x) * f, dy = Math.abs(e.y - H.y); if (rel < 0.1 * k || rel > maxK * k || dy > (dyK || 0.8) * k) continue; if (rel < bd) { bd = rel; best = e; } } return best; }
  /* 閃身：完美後 0.6 秒內按普攻＝短反擊（貼到最近的敵人面前、這一刀 ×1.8）。提示：肩部殘影＋白閃＋「鏘」 */
  const CTR = { until: 0, armed: null };
  (function hkPf() { const B = G.BODY; if (!B || !B.perfect) return setTimeout(hkPf, 120); let pf0 = B.pf;
    setInterval(() => { if (B.pf !== pf0) { pf0 = B.pf; CTR.until = G.t + 36 + 2 * Math.min(TL('dodge'), 4); if (G.VX && G.VX.ghost) G.VX.ghost(16); flash(); if (G.CMB2 && G.CMB2.cue) G.CMB2.cue('kin'); } }, 16); })();
  function thinLine() { const k = K(H.y), f = H.face || 1, y = H.y - 0.55 * k, x0 = H.x - f * 0.3 * k; if (G.VX && G.VX.custom) G.VX.custom((o, ctx) => { const q = o.t / 10; if (q > 1) return; const x1 = H.x + f * (0.4 + 1.6 * Math.min(1, q * 2.5)) * k; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(x0, y, x1, y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,' + (1 - q) + ')'); ctx.strokeStyle = g; ctx.lineWidth = k * 0.02; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.restore(); }, 11, 'o'); }
  function flash() { const k = K(H.y), x = H.x, y = H.y - 0.62 * k; if (G.VX && G.VX.custom) G.VX.custom((o, ctx) => { const q = o.t / 10; if (q > 1) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, k * 0.6); g.addColorStop(0, 'rgba(255,255,255,' + (0.85 * (1 - q)) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, k * 0.6, 0, 6.283); ctx.fill(); ctx.restore(); }, 11, 'o'); }
  (function hkDm(n) { n = n || 0; if (!G.damageOni) { if (n < 300) setTimeout(() => hkDm(n + 1), 60); return; } const d0 = G.damageOni; G.damageOni = function (e, m) { const a = H.act; if (a && (a._ctr || a._chase) && typeof m === 'number') { const L = Array.from(arguments); L[1] = m * (a._ctr ? 1.8 : 1.2); return d0.apply(this, L); } return d0.apply(this, arguments); }; })(0);
  /* 瞬步：點按＝停在第一個敵人背後約半身並回望；按住＝全距離 */
  function shunpoStart(a) { const f = a.face0 || H.face || 1, e = nearIn(f, 2.2); a._sp = { f, e, tap: true }; }
  function shunpoStep(a) { const P = a._sp; if (!P) return; const k = K(H.y);
    if (H.t === 4) P.tap = !keyHeld('shunpo');
    if (P.tap && P.e && alive(P.e)) { const stop = P.e.x + P.f * 0.4 * K(P.e.y); if ((H.x - stop) * P.f >= 0) { if (!P.lock) { P.lock = [stop, H.y]; } H.x = P.lock[0]; } }
    if (!P.turned && P.e && alive(P.e) && (H.x - P.e.x) * P.f > 0 && (P.lock || H.t >= a.T - 2)) { P.turned = 1; H.face = Math.sign(P.e.x - H.x) || H.face; CTR.chase = G.t + 24 + 3 * Math.max(0, Math.min(TL('dash'), 9) - 5); } }
  /* 後跳：往後推＝長跳（×1.4）；落地前 6 格內按普攻＝落地立刻出手（近戰補半步） */
  function backStart(a) { const IN = G.IN, k = K(H.y); let e = null, bd = 3 * k; for (const q of G.E) { if (!alive(q)) continue; const d = Math.hypot(q.x - H.x, (q.y - H.y) * 1.5); if (d < bd) { bd = d; e = q; } }   /* 後跳：背對最近的敵人跳開 */
    if (e) { H.face = Math.sign(e.x - H.x) || H.face; a.face0 = H.face; a._tg = e; } const f = H.face || 1; if (IN && (IN.mx || 0) * f < -0.3) a.dm = (a.dm != null ? a.dm : 1) * 1.4 * (1 + (((GR.A || {}).backDist) || 0) / 100); a._bk = 1; }
  let pendAtk = null;

  /* ---------- 每格：偵測身法開始 ---------- */
  let last = null;
  let spAct = null;
  (function hkH() { if (!G.heroStep) return setTimeout(hkH, 50); const s0 = G.heroStep; G.heroStep = function () { const atk0 = !!(G.IN && G.IN.atk), aPrev = H.act; const r = s0.apply(this, arguments);
      try { const a = H.act; if (pendAtk && pendAtk !== a && !(a && a.kind === 'hurt')) { const pa = pendAtk; pendAtk = null; if (!a || a.kind !== 'dodge') { const w = W.curId ? W.curId() : '', tg = pa._tg; if (tg && alive(tg)) H.face = Math.sign(tg.x - H.x) || H.face;   /* r3.723.0：落地面向原目標（目標已死就維持面向） */
          if (isMelee() && w !== 'yari') { const k = K(H.y); if (G.tryMove) G.tryMove(H, H.face * 0.3 * k, 0); } G.IN.atk = true; } }
        if (a && a !== last && (a.kind === 'dodge' || a.kind === 'dash')) { last = a; const id = H.lastBody; a._b2 = id;
          if (id === 'shukuchi') shukuchi(a); else if (id === 'kiri') kiri(a); else if (id === 'shunpo') shunpoStart(a); else if (id === 'backstep') backStart(a); }
        if (a && a._b2 === 'shunpo') { shunpoStep(a); spAct = a; }
        if (spAct && a !== spAct) { const P = spAct._sp; spAct = null; if (P && P.e && alive(P.e) && !P.turned && (H.x - P.e.x) * P.f > 0) { P.turned = 1; H.face = Math.sign(P.e.x - H.x) || H.face; CTR.chase = G.t + 24 + 3 * Math.max(0, Math.min(TL('dash'), 9) - 5); } }
        if (a && a._b2 === 'backstep' && aPrev === a) { if (atk0 && H.t >= a.T - 6) { a._bkAtk = 1; } if (a._bkAtk) pendAtk = a; }
        /* 閃身反擊：完美後窗口內按普攻 */
        if (G.t < CTR.until && atk0 && a && a.kind === 'atk' && a !== aPrev && !a._ctr) { CTR.until = 0; const e = nearIn(H.face || 1, 2.5, 1.4) || nearIn(-(H.face || 1), 2.5, 1.4); if (e) { const k = K(e.y), dir = Math.sign(H.x - e.x) || -1, tx = e.x + dir * (0.6 * k + (G.bodyX ? G.bodyX(e) : 0)); const q = SC.walkable(tx, e.y) ? [tx, e.y] : ((SC.snap && SC.snap(tx, e.y, 'walk', 60)) || null); if (q) { H.x = q[0]; H.y = q[1]; } H.face = -dir; a.face0 = H.face; } a._ctr = 1; flash();
          if ((W.curId ? W.curId() : '') === 'katana' && G.heroStartAct && G.heroStartAct('iai_basic', 'skill', { mult: 1 })) { H.act._ctr = 1; const S = G.SLASHFX; if (G.KTSLASH !== false && S && S.ktSpr && S.hasIm('kt_S01')) { const a = H.act, at = (a.ev && a.ev[0] ? a.ev[0].at : 8); a._kt = 1; G.STORY.later(Math.max(1, at - 2), () => { if (H.act === a) S.ktSpr('S01', H.x, H.y, H.face || 1); }); } else thinLine(); } }   /* r3.738.0：有交接元件時改拔斬 S01（屬性色），不放白色細線與動作圖白斬 */   /* r3.723.0：打刀的閃身反擊＝短居合（一條薄線） */
        if (G.t < CTR.until && atk0 && a && a.kind === 'dodge') pendAtk = a;
        if (CTR.chase && G.t < CTR.chase && a && a.kind === 'atk' && a !== aPrev) { a._chase = 1; CTR.chase = 0; }   /* 瞬步穿越後的追擊：下一刀 ×1.2 */   /* 閃避中按普攻：落地就出反擊 */
        if (a && a._b2 === 'shikku') shikkuStep(a);
        /* r3.723.0：身法中保留連段——招式鍵接續與秘傳配方時間暫停（每次身法最多 24 格） */
        if (a && (a.kind === 'dodge' || a.kind === 'dash')) { a._cp = (a._cp || 0) + 1; if (a._cp <= 24) { if (H.chainSt && H.chainSt.win > 0) H.chainSt.win++; const MV = G.MV2, hl = MV && MV.hist && MV.hist[MV.hist.length - 1]; if (hl && hl.tEnd) hl.tEnd++; if (H.hidenRdy && H.hidenRdy.end) H.hidenRdy.end++; } }
        if (a && a._lock) { H.x = a._lock[0]; H.y = a._lock[1]; }
        if (!a) last = null; } catch (x) { console.warn('body2', x); }
      return r; }; })();
  /* r3.722.0：修練頁「目前／下一級」實際數值 */
  const fx = v => (Math.round(v * 100) / 100).toString();
  GR.tNow = function (id, lv) { const sec = f => fx(f / 60) + ' 秒', mid = Math.max(0, Math.min(lv, 9) - 5);
    if (id === 'dodge') return '反擊時限 ' + sec(36 + 2 * Math.min(lv, 4)) + '、完美判定 ' + (8 + (lv >= 5 ? 2 : 0)) + ' 格、完美回氣 ' + (10 + mid);
    if (id === 'dash') return '瞬步最大距離 ' + Math.round(100 + 5 * lv) + '%' + (lv >= 5 ? '、追擊時限 ' + sec(24 + 3 * mid) : '');
    if (id === 'decoy') return lv ? '誘餌 ' + sec(90 + 12 * lv) + (lv >= 6 ? '、誘敵範圍 +' + 5 * mid + '%' : '') : '';
    if (id === 'sprint') return '戰鬥移速 +' + 2 * lv + '%' + (lv >= 6 ? '、勢蓄滿 ' + fx((300 - 15 * mid) / 60) + ' 秒' : '');
    if (id === 'light' && GR.tLv && lv !== GR.tLv('light')) return '冷卻再 −8%';
    if (id === 'light') { const b = W.cur && W.cur(), m = GR.dodgeMul ? GR.dodgeMul() : 1, one = id2 => { const q = b && b.BD && b.BD[id2]; return q ? q.n + ' ' + sec(Math.max(6, Math.round(q.cd * m))) : ''; }; return [one('shunpo'), one('bunshin')].filter(Boolean).join('、') + '（目前裝備）'; }
    if (id === 'leap') return '長後跳距離 +' + 5 * lv + '%' + (lv >= 5 ? '、落地加成時限 ' + sec(80 + 3 * mid) : '');
    return ''; };
  /* 一次免費重配（身法修練改版） */
  if (GR.tResetCost && GR.tReset) { const rc0 = GR.tResetCost.bind(GR), rs0 = GR.tReset.bind(GR); const FL = () => (G.SAVE && G.SAVE.data && G.SAVE.data.flags) || {};
    GR.tResetCost = function () { return FL().tFree722 ? rc0() : 0; }; GR.tReset = function () { const free = !FL().tFree722; const r = rs0.apply(this, arguments); if (free) { FL().tFree722 = 1; G.SAVE.markDirty && G.SAVE.markDirty(); } return r; }; }
  G.BODY2 = { DEFS, FOG, CTR };
})();
