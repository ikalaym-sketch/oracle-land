/* ==========================================================================
 * 檔案    : js/337_kengo_gear.js
 * 版本    : r3.705.0  (2026-12-12)　新增：劍豪專屬裝備（第一批 3 件）——居合之鞘、鹿島之草鞋、一刀之鍔
 * 說明    : 一、比照名物：固定名稱、固定 5 條強化詞條＋2 條 Lv3 靈紋，等級＝主角等級＋難度加成；特效強度 ×(1＋等級/100)×靈紋強度。名字顯示「【劍豪】」。
 *           二、掉落（336 決鬥打贏時呼叫 G.KENGO.gear）：
 *               ・修羅以上第一次打贏：必掉完整版（固定特效＋裝備技）。之後修羅以上：改掉一件高品質一般裝備。
 *               ・修羅以下（含故事決鬥）：掉同名稀品版（沒有固定特效、沒有裝備技）。
 *           三、固定特效
 *               ・居合之鞘（護符）：站定 0.5 秒後的普攻第 1 段＝居合拔刀：必定會心、傷害 +150%，刀前一線白光。
 *               ・鹿島之草鞋（腳）：架擋或閃身後 0.3 秒內被攻擊，自動反擊身前的敵人 250%（0.5 秒一次）。
 *               ・一刀之鍔（護符）：招式連段每接一招，下一招 +12%（最多 +60%，斷招重算）。
 *           四、裝備技（走 257 的「裝」鍵；受測試頁「技能無冷卻」影響）
 *               ・卍拔（居合之鞘）15 秒：收刀蓄勢 0.6 秒（無敵）→ 前衝斬穿 3 身高，路徑上的敵人 900%。
 *               ・一之太刀（鹿島之草鞋）15 秒：架勢 0.8 秒；期間被打＝不受傷，反斬攻擊者 1200%；沒被打＝結束時斬身前 600%。
 *               ・一刀・切落（一刀之鍔）20 秒：往前直線連斬 5 刀各 240%，最後一刀 600%。
 * 存檔    : 物品 it.uq＝kg_saya／kg_waraji／kg_tsuba（完整版）；it.kgR＝稀品版；rpg.dojo.kgg[劍豪]＝已拿過完整版
 * 依賴    : 100_meibutsu（G.MEIBUTSU：UQ、make、ON）、257_eqskill（G.ESK.L）、336_kengo（G.KENGO）、331_movecombo（G.MCOMBO）、03_actors、76_vfx
 * ========================================================================== */
'use strict';
(function () {
  const R = G.RPG, H = G.H, SC = G.SC, MB = G.MEIBUTSU, DJ = G.DOJO; if (!R || !MB || !DJ) return;
  const HH = () => G.HERO_H, K = y => HH() * SC.depth(y), alive = e => e && !e.ally && e.st !== 'dead' && e.hp > 0, sec = s => Math.round(s * 60), VX = () => G.VX || {};
  const GEAR = {
    kg_saya: ['居合之鞘', 'charm', null, ['crit', 'critD', 'atk', 'cdr', 'hp'], [['zan', 3], ['toki', 3]], '站定 0.5 秒後的普攻第 1 段變居合拔刀：必定會心、傷害 +150%｜裝備技「卍拔」：收刀蓄勢後前衝斬穿 3 身高，路徑 900%（15 秒）'],
    kg_waraji: ['鹿島之草鞋', 'feet', null, ['def', 'hp', 'spd', 'crit', 'critD'], [['goho', 3], ['kaze', 3]], '架擋或閃身後 0.3 秒內被攻擊，自動反擊 250%｜裝備技「一之太刀」：架勢 0.8 秒，被打＝無傷反斬 1200%，沒被打＝斬 600%（15 秒）'],
    kg_tsuba: ['一刀之鍔', 'charm', null, ['atk', 'spd', 'critD', 'crit', 'cdr'], [['zan', 3], ['ikari', 3]], '招式連段每接一招，下一招 +12%（最多 +60%）｜裝備技「一刀・切落」：直線連斬 5 刀各 240%＋最後 600%（20 秒）'] };
  const OF = { hayashizaki: 'kg_saya', bokuden: 'kg_waraji', ittosai: 'kg_tsuba' };
  for (const k in GEAR) MB.UQ[k] = GEAR[k];   /* 不放進 UK：不會被一般名物隨機抽到 */
  const nm0 = R.name.bind(R); R.name = function (it) { if (it && it.uq && GEAR[it.uq]) return '【劍豪】' + GEAR[it.uq][0]; if (it && it.kgR && GEAR[it.kgR]) return GEAR[it.kgR][0]; return nm0(it); };
  const ON = id => (MB.ON() || {})[id];
  const kOf = it => (1 + (it.lv || 1) / 100) * (it.rk || 1);

  /* ---------- 掉落 ---------- */
  const diffOff = di => [0, 0, 5, 12, 20][di || 1];
  function give(it, why) { if (!it) return; G.LOOT.push({ x: H.x + 30, y: H.y + 6, t: 0, kind: 'item', it }); G.UI.banner(why, R.name(it)); }
  function rare(id, lv) { const it = MB.make(id, lv); if (!it) return null; delete it.uq; delete it.rn; it.kgR = id; it.q = 3; it.aff = (it.aff || []).slice(0, R.QUAL[3].aff); it.bv = 1; it.rk = 1; return it; }
  G.KENGO.gear = function (kid, di) { const id = OF[kid]; if (!id) return; const o = DJ.st(), got = (o.kgg = o.kgg || {}), lv = (R.d().lv || 1) + diffOff(di);
    if (di >= 3 && !got[kid]) { got[kid] = 1; G.SAVE.markDirty(); give(MB.make(id, lv), '劍豪專屬裝備！'); return; }
    if (di >= 3) { let it = null; for (let i = 0; i < 120; i++) { it = R.roll(lv, (SC.def && SC.def.region) || 'wind'); if (it && it.q >= 4) break; } if (it && it.q < 4) it.q = 4; give(it, '劍豪的謝禮'); return; }
    give(rare(id, lv), '劍豪留下的東西'); };

  /* ---------- 固定特效 ---------- */
  let still = 0, lx = 0, ly = 0, lastDef = -99, waCd = 0;
  (function hkS() { if (!G.STORY || !G.STORY.step) return setTimeout(hkS, 80); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0();
    if (!H.act && Math.abs(H.x - lx) < 0.5 && Math.abs(H.y - ly) < 0.5) still++; else if (!H.act) still = 0; lx = H.x; ly = H.y;
    const a = H.act; if (a && !a._kgS) { a._kgS = 1; a._still = still; still = 0; }
    if (H.guard || (a && (a.kind === 'dodge' || a.kind === 'dash'))) lastDef = G.t; stepEsk(); }; })();
  (function hkD() { if (!G.damageOni) return setTimeout(hkD, 80); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
    if (!opt || !opt.party) { const a = H.act, Z = G.DZ;
      const sy = ON('kg_saya'); if (sy && a && a.kind === 'atk' && H.combo === 0 && (a._still || 0) >= 30) { fc = true; Z.add(1.5 * kOf(sy)); if (!a._iaiFx) { a._iaiFx = 1; const y = H.y - K(H.y) * 0.55; line(H.x, y, H.x + H.face * K(H.y) * 2.2, y, 4, '190,220,255', 14); } arguments[3] = true; }
      const ts = ON('kg_tsuba'), MC = G.MCOMBO; if (ts && a && a._mc && MC && MC.n > 1) Z.add(Math.min(0.6, 0.12 * (MC.n - 1)) * kOf(ts)); }
    return d0.apply(this, arguments); }; })();
  (function hkH() { if (!G.hurtHero) return setTimeout(hkH, 80); const h0 = G.hurtHero; G.hurtHero = function (atk, srcX) {
    if (ESKS.ichi) ESKS.src = srcX;
    const r = h0.apply(this, arguments); const w = ON('kg_waraji'); if (r && w && G.t - lastDef <= 18 && G.t >= waCd) { waCd = G.t + 30; counter(nearest(srcX), 2.5 * kOf(w)); } return r; }; })();
  /* 一之太刀：在扣血管線（GROW.taken）攔下——hurtHero 外層還有別的模組，放這裡最穩 */
  (function hkG() { if (!G.GROW || !G.GROW.taken) return setTimeout(hkG, 80); const t0 = G.GROW.taken; G.GROW.taken = function () { if (ESKS.ichi) { const e = nearest(ESKS.src), it = ON('kg_waraji'); ESKS.ichi = 0; ESKS.ichiT = 0; H.inv = 30; G.STORY.later(1, () => counter(e, 12 * (it ? kOf(it) : 1), '一之太刀')); return 0; } return t0.apply(this, arguments); }; })();
  function nearest(srcX) { let b = null, bd = 1e9; for (const e of G.E) { if (!alive(e)) continue; const d = Math.hypot(e.x - (srcX === undefined ? H.x : srcX), (e.y - H.y) * 1.5) + Math.abs(e.x - H.x) * 0.3; if (d < bd && Math.abs(e.x - H.x) < K(H.y) * 3) { bd = d; b = e; } } return b; }
  function counter(e, m, ban) { if (!e) return; H.face = Math.sign(e.x - H.x) || H.face; G.damageOni(e, m, true, true); arcFx(H, 1.6, '255,230,170'); G.hitstop = Math.max(G.hitstop || 0, 4); if (ban) G.UI.banner(ban, '反斬'); }

  /* ---------- 特效小工具 ---------- */
  function fx(draw, life, l) { if (VX().custom) VX().custom(draw, life, l || 'o'); }
  function line(x0, y0, x1, y1, w, col, life) { fx((q, c) => { const k = q.t / life; if (k > 1) return; const a = k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      for (const [ww, aa, cc] of [[w * 3, 0.2, col], [w * 1.5, 0.5, col], [w * 0.5, 1, '255,255,255']]) { c.strokeStyle = 'rgba(' + cc + ',' + (aa * a).toFixed(3) + ')'; c.lineWidth = ww; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); } c.restore(); }, life + 1); }
  function arcFx(o, r, col) { const f = o.face || 1, x = o.x + f * K(o.y) * 0.35, y = o.y - K(o.y) * 0.55, R0 = r * K(o.y) * 0.62; fx((q, c) => { const p = Math.min(1, q.t / 4), fade = 1 - Math.max(0, (q.t - 4) / 8); if (fade <= 0) return; c.save(); c.translate(x, y); c.scale(f, 0.5); c.globalCompositeOperation = 'lighter';
      const aa = -1.5 + 2.8 * p; for (const [w, a, cc] of [[0.3, 0.3, col], [0.12, 0.6, col], [0.05, 1, '255,255,255']]) { c.strokeStyle = 'rgba(' + cc + ',' + (a * fade).toFixed(3) + ')'; c.lineWidth = Math.max(1, R0 * w); c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, R0, Math.max(-1.5, aa - 1.6), aa); c.stroke(); } c.restore(); }, 12); }
  function ring(x, y, r0, r1, col, life) { fx((q, c) => { const k = Math.min(1, q.t / life), R1 = (r0 + (r1 - r0) * k) * K(y); c.save(); c.translate(x, y); c.scale(1, 0.32); c.strokeStyle = 'rgba(' + col + ',' + (0.8 * (1 - k * 0.5)).toFixed(3) + ')'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, Math.max(1, R1), 0, 6.283); c.stroke(); c.restore(); }, life, 'g'); }
  const inLane = (e, x0, x1, y) => e.x >= Math.min(x0, x1) - 12 && e.x <= Math.max(x0, x1) + 12 && Math.abs(e.y - y) < K(y) * 0.7;

  /* ---------- 裝備技 ---------- */
  const ESKS = { ichi: 0, ichiT: 0, q: [] };
  function stepEsk() { if (G.mode !== 'play' || G.DLG.active()) return; for (const j of ESKS.q.slice()) if (--j.t <= 0) { ESKS.q.splice(ESKS.q.indexOf(j), 1); try { j.f(); } catch (x) { console.warn('kgesk', x); } }
    if (ESKS.ichiT > 0 && --ESKS.ichiT === 0 && ESKS.ichi) { ESKS.ichi = 0; const it = ON('kg_waraji'), k = it ? kOf(it) : 1; arcFx(H, 1.9, '255,230,170'); for (const e of G.E) if (alive(e) && (e.x - H.x) * H.face > -K(H.y) * 0.3 && Math.abs(e.x - H.x) < K(H.y) * 1.9 && Math.abs(e.y - H.y) < K(H.y) * 0.7) G.damageOni(e, 6 * k, true); } }
  const later = (t, f) => ESKS.q.push({ t, f });
  const SK = [
    { id: 'kg_manji', n: '卍拔', src: '居合之鞘', cd: 15, ok: () => !!ON('kg_saya'), run() { const it = ON('kg_saya'), k = it ? kOf(it) : 1; G.UI.banner('卍拔', '收刀蓄勢'); H.inv = Math.max(H.inv || 0, 60); ring(H.x, H.y, 2.2, 0.2, '170,210,255', 36);
      later(36, () => { const x0 = H.x, f = H.face, y = H.y; let x1 = x0; for (let i = 0; i < 12; i++) { const nx = x1 + f * K(y) * 3 / 12; if (SC.walkable(nx, y)) x1 = nx; } H.x = x1; if (VX().ghost) VX().ghost(14);
        line(x0, y - K(y) * 0.55, x1, y - K(y) * 0.55, 6, '170,210,255', 20); for (const e of G.E) if (alive(e) && inLane(e, x0, x1, y)) G.damageOni(e, 9 * k, true, true);
        if (VX().flash) VX().flash(2); G.hitstop = Math.max(G.hitstop || 0, 6); G.slowT = Math.max(G.slowT || 0, 20); SC.shake = 6; }); } },
    { id: 'kg_ichi', n: '一之太刀', src: '鹿島之草鞋', cd: 15, ok: () => !!ON('kg_waraji'), run() { G.UI.banner('一之太刀', '架勢——等對方先動'); ESKS.ichi = 1; ESKS.ichiT = 48; ring(H.x, H.y, 0.3, 1.8, '230,240,255', 48); } },
    { id: 'kg_kiri', n: '一刀・切落', src: '一刀之鍔', cd: 20, ok: () => !!ON('kg_tsuba'), run() { const it = ON('kg_tsuba'), k = it ? kOf(it) : 1; G.UI.banner('一刀・切落', '直線連斬'); H.inv = Math.max(H.inv || 0, 50);
      for (let i = 0; i < 6; i++) later(1 + i * 7, () => { const f = H.face, y = H.y, x0 = H.x; let x1 = x0; for (let j = 0; j < 4; j++) { const nx = x1 + f * K(y) * 0.7 / 4; if (SC.walkable(nx, y)) x1 = nx; } H.x = x1;
        const last = i === 5, cx = x1 + f * K(y) * 0.6; if (last) { line(cx, y - K(y) * 1.3, cx, y, 5, '255,170,150', 16); if (VX().crack) VX().crack({ x: cx, y, r: 1.3, n: 9 }); SC.shake = 6; G.hitstop = 5; } else line(cx - K(y) * 0.5, y - K(y) * (0.3 + 0.4 * (i % 2)), cx + K(y) * 0.5, y - K(y) * (0.7 - 0.4 * (i % 2)), 3.5, '255,170,150', 12);
        for (const e of G.E) if (alive(e) && (e.x - x1) * f > -K(y) * 0.3 && Math.abs(e.x - x1) < K(y) * 1.5 && Math.abs(e.y - y) < K(y) * 0.7) G.damageOni(e, (last ? 6 : 2.4) * k, last, last); }); } }];
  (function reg() { const E = G.ESK; if (!E || !E.L) return setTimeout(reg, 200); for (const s of SK) if (!E.L.some(q => q.id === s.id)) E.L.push(s); })();

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page || !I.page._kg) return setTimeout(hkT, 500); if (I.page._kgg) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'tools') return r;
    try { u.grid(Object.keys(OF).map(kid => ['取得：' + GEAR[OF[kid]][0] + '（完整）', () => { const it = MB.make(OF[kid], R.d().lv || 1); if (R.addItem(it)) G.UI.toast('已放進背包：' + R.name(it)); }]), u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._kgg = 1; I.page._kg = 1; I.page._dj4 = 1; I.page._dj3 = 1; I.page._dj2 = 1; I.page._dj = 1; })();
})();
