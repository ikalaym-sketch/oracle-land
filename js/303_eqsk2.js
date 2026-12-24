/* ==========================================================================
 * 檔案    : js/303_eqsk2.js
 * 版本    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.531.0  (2026-12-06)　秘傳刀光：薙刀（月牙改新刀光元件、雷改直劈、龍捲改旋渦刀風）、長槍（紫色槍氣改新刺擊元件，只有奧義保留電光）、和弓（射出的箭改普攻弓元件、光色跟勾玉）；狐之舞／金戒指分身出手畫普攻刀光
 * 舊版    : r3.513.0  (2026-12-07)　新增：裝備技改版——疾風陣、狐之舞、天門開
 * 說明    : （257 的三個裝備技改成這裡的效果；原本的風球、追蹤狐火、光柱不再出現）
 *           ・疾風陣（風切 4 件）10 秒：身法技能冷卻減半、移動速度 +10%、普攻 50% 機率多一段（重擊延後一段）　冷卻 30 秒
 *           ・狐之舞（狐火 4 件）10 秒：身邊出現 3 個分身，跟著用普攻幫打　冷卻 30 秒
 *           ・天門開（天門 4 件）10 秒：每第 10 次命中，下一擊必定會心並擊飛　冷卻 30 秒
 * 依賴    : 257_eqskill（G.ESK、SK 清單 ESK.L、win 規則：ESK.act／ON.set）、88_rune（G.RUNE.ON／dmg／near）、302_runefx（RUNE.kazeX）、
 *           03_actors（heroStep、damageOni、H.cd）、48_occlude（OCC.add 深度排序）、12_anim、13_weapons（WPN.unit／cur().combo）
 * ========================================================================== */
'use strict';
(function () {
  const H = G.H, A = G.ANIM, ctx = G.ctx, HH = () => G.HERO_H, SD = y => G.SC.depth(y), sec = s => Math.round(s * 60), TK = 1000 / 60;
  const CL = [];   /* 狐之舞分身 */
  function start(k, s, end) { const E = G.ESK, O = G.RUNE.ON; E.act[k] = sec(s); O.set[k] = 1; E.end = E.end || {}; E.end[k] = end || null; }
  const banner = (a, b) => G.UI.banner(a, b);
  const DEF = {
    wind: { n: '疾風陣', cd: 30, run() { banner('疾風陣', '身法冷卻減半・普攻多一段'); start('wind2', 10); if (G.ESK.vf) G.ESK.vf('wind', 'on'); if (G.BUFF) G.BUFF.add('mspd', 10, sec(10)); } },
    foxfire: { n: '狐之舞', cd: 30, run() { banner('狐之舞', '三個分身一起出手'); CL.length = 0; if (G.ESK.vf) G.ESK.vf('foxfire', 'on');
      for (let i = 0; i < 3; i++) CL.push({ i, x: H.x, y: H.y, ox: [-1.1, 1.1, 0][i], oy: [-14, -14, 22][i], f: H.face, t: 0, k: 0, ms: 0, cd: 10 + i * 8, tg: null, a: 0 });
      start('fox2', 10, () => { for (const c of CL) c.out = 1; }); } },
    tenmon: { n: '天門開', cd: 30, run() { banner('天門開', '第 10 次命中必會心並擊飛'); tenN = 0; tenLift = 0; if (G.ESK.vf) G.ESK.vf('tenmon', 'on'); start('ten2', 10, () => { tenLift = 0; }); } } };
  /* 換掉 257 清單裡的三項（名稱、冷卻、效果） */
  (function hk(n) { n = n || 0; const E = G.ESK; if (!E || !E.L || !E.L.length || !G.RUNE || !G.RUNE.ON) { if (n < 300) setTimeout(() => hk(n + 1), 80); return; }
    for (const s of E.L) { const d = DEF[s.id]; if (!d) continue; s.n = d.n; s.cd = d.cd; s.run = d.run; }
    if (E.DESC) Object.assign(E.DESC, { wind: '10 秒：身法技能冷卻減半、移動速度 +10%、普攻 50% 機率多一段（重擊延後一段）', foxfire: '10 秒：身邊出現 3 個分身，跟著用普攻幫打', tenmon: '10 秒：每第 10 次命中，下一擊必定會心並擊飛' }); })();

  /* ---------- 疾風陣：身法冷卻減半、普攻多一段 50% ---------- */
  (function hkK(n) { n = n || 0; const RU = G.RUNE; if (!RU || !RU.kazeX) { if (n < 300) setTimeout(() => hkK(n + 1), 80); return; }
    const k0 = RU.kazeX; RU.kazeX = () => (RU.ON.set.wind2 && Math.random() < 0.5) || k0(); })();

  /* ---------- 天門開 ---------- */
  let tenN = 0, tenLift = 0;
  (function hkD() { if (!G.damageOni || !G.RUNE) return setTimeout(hkD, 80); const d0 = G.damageOni;
    G.damageOni = function (e, m, big, fc, opt) { const on = G.RUNE.ON.set.ten2, hero = on && e && e.st !== 'dead' && !(opt && (opt.party || opt.rune || opt.dot || opt.mg)) && !G._bleedTick, n0 = G.NUMS.length;
      const r = d0.apply(this, arguments);
      if (hero) { const nm = G.NUMS[G.NUMS.length - 1], crit = G.NUMS.length > n0 && nm && nm.crit;
        if (tenLift && crit) { tenLift = 0; if (!e.boss && !e.bb && G.KT && G.KT.lift) G.KT.lift(e, 1.1); if (!(G.ESK.vf && G.ESK.vf('tenmon', 'up', { x: e.x, y: e.y }))) try { G.VX.glow && G.VX.glow({ x: e.x, y: e.y, r: 1.3, col: '255,240,190', life: 18 }); G.VX.spark({ x: e.x, y: e.y, z: HH() * 0.5, n: 12, spd: 6, col: '255,235,170' }); } catch (x) {} G.SC.shake = Math.max(G.SC.shake || 0, 4); }
        else if (++tenN % 10 === 0 && G.BUFF) { G.BUFF.add('nextCrit', 100, 300); tenLift = 1; if (G.ESK.vf) G.ESK.vf('tenmon', 'rdy'); } }
      return r; }; })();

  /* ---------- 步進：疾風陣冷卻、狐之舞分身 ---------- */
  const near = (x, y, r) => { let b = null, bd = r; for (const e of G.E) { if (e.st === 'dead' || e.hp <= 0 || e.ally || e.alpha === 0) continue; const d = Math.hypot(e.x - x, (e.y - y) * 1.4); if (d < bd) { bd = d; b = e; } } return b; };
  function stepClones() { const W = G.WPN, u = W && W.unit && W.unit(), combo = (W && W.cur && W.cur().combo) || [], k = HH() * SD(H.y);
    for (let j = CL.length - 1; j >= 0; j--) { const c = CL[j]; c.t++;
      if (c.out) { c.a -= 0.06; if (c.a <= 0) CL.splice(j, 1); continue; } c.a = Math.min(0.62, c.a + 0.05);
      if (!c.tg || c.tg.st === 'dead' || c.tg.hp <= 0) c.tg = near(H.x, H.y, k * 4.5);
      const hx = H.x + c.ox * k, hy = H.y + c.oy, tx = c.tg ? c.tg.x - Math.sign(c.tg.x - hx || 1) * k * 0.7 : hx, ty = c.tg ? c.tg.y + c.oy * 0.4 : hy;
      if (!c.atk) { c.x += (tx - c.x) * 0.12; c.y += (ty - c.y) * 0.12; if (c.tg) c.f = Math.sign(c.tg.x - c.x) || c.f; else c.f = H.face; }
      if (c.atk) { c.ms += TK; const rec = u && u.act[c.atk]; const T = rec ? A.dur(rec) : 400;
        if (!c.hit && c.ms >= T * 0.45) { c.hit = 1; const big = c.k % combo.length === combo.length - 1; let n = 0; try { if (G.SLASHFX && G.SLASHFX.cloneFx) G.SLASHFX.cloneFx(c.x, c.y, c.f, c.k); } catch (x) {}   /* r3.531.0：分身出手畫普攻刀光 */
          for (const e of G.E) { if (e.st === 'dead' || e.hp <= 0 || e.ally) continue; const dx = (e.x - c.x) * c.f; if (dx > -k * 0.2 && dx < k * 1.3 && Math.abs(e.y - c.y) < k * 0.5) { G.RUNE.dmg(e, big ? 0.7 : 0.4, big); if (++n >= 3) break; } } }
        if (c.ms >= T) { c.atk = null; c.k++; c.cd = 6; } }
      else if (--c.cd <= 0 && c.tg && Math.hypot(c.tg.x - c.x, (c.tg.y - c.y) * 1.4) < k * 1.5 && combo.length) { c.atk = combo[c.k % combo.length]; c.ms = 0; c.hit = 0; } } }
  (function hkS() { if (!G.heroStep || !G.ESK) return setTimeout(hkS, 80); const s0 = G.heroStep;
    G.heroStep = function () { const r = s0.apply(this, arguments); try { const O = G.RUNE && G.RUNE.ON;
        if (O && O.set.wind2) for (const ck in H.cd) if (ck.indexOf('m:') === 0 && H.cd[ck] > 0) H.cd[ck]--;   /* 身法冷卻減半 */
        if (CL.length) stepClones(); } catch (x) { console.warn('eqsk2', x); } return r; }; })();
  /* 換圖：分身、效果清掉 */
  (function hkE() { const SC = G.SC; if (!SC.enter || !G.RUNE) return setTimeout(hkE, 80); const e0 = SC.enter;
    SC.enter = function () { CL.length = 0; tenLift = 0; const O = G.RUNE.ON; for (const k of ['wind2', 'fox2', 'ten2']) delete O.set[k]; return e0.apply(this, arguments); }; })();
  /* ---------- 繪製分身（跟主角同一套圖，半透明、帶淡金邊光） ---------- */
  function drawC(c) { const W = G.WPN, u = W && W.unit && W.unit(); if (!u) return; const rec = (c.atk && u.act[c.atk]) || u.act.idle; if (!rec) return;
    const fr = c.atk ? A.frameAt(rec, Math.min(c.ms, A.dur(rec) - 1)) : A.frameAt(rec, (G.t * TK + c.i * 300) % A.dur(rec)); if (!fr) return;
    const s = HH() * SD(c.y) / (u.refH || 130) * ((W.actK && c.atk) ? W.actK(c.atk) || 1 : 1);
    ctx.save(); ctx.globalAlpha = c.a * 0.5; ctx.fillStyle = 'rgba(255,190,110,.5)'; ctx.beginPath(); ctx.ellipse(c.x, c.y, HH() * 0.26, HH() * 0.08, 0, 0, 6.283); ctx.fill(); ctx.restore();
    ctx.save(); ctx.globalAlpha = c.a; ctx.filter = 'sepia(.6) saturate(1.6) hue-rotate(-12deg) brightness(1.15)'; A.draw(u, fr, c.x, c.y, s, c.f < 0, 1); ctx.restore(); }
  (function hkO() { const O = G.OCC; if (!O || !O.add) return setTimeout(hkO, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); for (const c of CL) L.push({ y: c.y, oc: { fn: () => drawC(c) } }); }; })();
  G.EQSK2 = { CL, DEF };
})();
