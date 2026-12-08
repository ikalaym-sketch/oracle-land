/* ==========================================================================
 * 檔案    : js/313_hitfeel.js
 * 版本    : r3.538.0  (2026-12-08)　新增：打擊回饋補強（Gemini 管線規劃書第四節）
 * 說明    : 1. 插箭：和弓的箭射中後插在敵人身上 1.5 秒再淡出（每隻最多 3 支、全場 24 支）；敵人倒下就跟著淡掉。
 *           2. 最後一擊：打倒精英／頭目時，背景壓暗一瞬、敵人身後炸開一團黑墨（慢動作沿用 214）。
 *           3. 格擋：架勢擋下時，在接觸點噴出金石火花、亮一下，上方蓋一個「擋」字印（放大落下再淡出）；
 *              取代原本左上提示「格擋反擊！」與敵人頭上的小字，鏡頭微推。
 *           4. 重甲：從正面打中重甲妖怪（傷害 −30% 那種）時，改冒暗灰的鈍火花，提示要繞背。
 *           5. 鏡頭推近：頭目登場推到 1.12 倍約 1 秒；奧義第一下命中推近約 0.4 秒。
 *           ・只改畫面，不改傷害、判定。
 * 依賴    : 76_vfx（VX.impact／custom／dim／arrowShape）、77_moves（G.SKB.counter）、214_juice（G.JUICE.zT）、304_slashfx（RS）、26_boss（G.BOSS.start）、139_foeai（e._fc）
 * ========================================================================== */
'use strict';
(function () {
  const H = G.H, SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y), K = y => HH() * S(y), rnd = (a, b) => a + Math.random() * (b - a);
  const alive = e => e && e.st !== 'dead' && e.hp > 0;
  let hold = 0, holdZ = 0; const zoomHold = (z, n) => { if (z >= holdZ || hold <= 0) { holdZ = z; hold = Math.max(hold, n); } };
  /* ---------- 1. 插箭 ---------- */
  let NST = 0;
  function stick(e) { if (!alive(e) || NST >= 24 || (e._stk || 0) >= 3) return; e._stk = (e._stk || 0) + 1; NST++;
    const dir = Math.sign(e.x - H.x) || H.face || 1, k = K(e.y), rz = (e.ratio || 1), oz = rz * k * rnd(0.38, 0.72), bx = G.bodyX ? G.bodyX(e) : k * 0.2, ox = -dir * Math.max(k * 0.08, bx * rnd(0.5, 0.8)), tilt = rnd(-0.22, 0.22), L = k * 0.42, life = 90; let gone = 0;
    G.VX.custom((o, ctx) => { const a = Math.min(1, (o.life - o.t) / 24) * (gone ? Math.max(0, 1 - (o.t - gone) / 10) : 1); if (a <= 0) return; const kk = K(e.y);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(e.x + ox * kk / k, e.y - oz * kk / k - (e.lz || 0)); ctx.rotate((dir > 0 ? 0 : Math.PI) + tilt); try { G.VX.arrowShape(L * kk / k, kk * 0.025, '255,240,200', false); } catch (x) { } ctx.restore(); },
      life, 'o', { step: (o) => { if (!gone && !alive(e)) gone = o.t || 1; if (o.t >= o.life - 1) { NST = Math.max(0, NST - 1); e._stk = Math.max(0, (e._stk || 1) - 1); } } }); }
  (function hkI() { if (!G.VX || !G.VX.impact || !G.VX.arrowShape) return setTimeout(hkI, 80); const i0 = G.VX.impact;
    G.VX.impact = function (e, lv, kind) { try { if (kind === 'arrow' && G.WPN.curId && G.WPN.curId() === 'yumi' && G.mode === 'play') stick(e); } catch (x) { } return i0.apply(this, arguments); }; })();
  /* ---------- 2／4／5. 命中時：最後一擊、重甲鈍火花、奧義推近 ---------- */
  let INK = null; (function ld() { if (!G.ASSET || !G.ASSET.img) return setTimeout(ld, 120); G.ASSET.img('ink_fx', 'a/ui/ink_fx.webp').then(im => { INK = im; }).catch(() => { }); })();
  function inkKill(e) { const x = e.x, y = e.y, k = K(y), rz = e.ratio || 1; if (G.VX.dim) G.VX.dim(14, 0.55);
    G.VX.custom((o, ctx) => { if (!INK) return; const q = o.t / o.life, a = (q < 0.15 ? q / 0.15 : 1 - (q - 0.15) / 0.85) * 0.9, s = k * rz * (1.1 + 0.5 * Math.min(1, o.t / 6));
      ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.translate(x, y - k * rz * 0.5); ctx.rotate(o.r || (o.r = rnd(-0.5, 0.5))); ctx.drawImage(INK, 0, 0, 230, 209, -s, -s * 0.9, s * 2, s * 1.8); ctx.restore(); }, 34, 'g'); }
  function dullSpark(e) { const k = K(e.y), dir = Math.sign(H.x - e.x) || 1, x = e.x + dir * k * 0.25, y = e.y - (e.ratio || 1) * k * 0.55, SF = G.SLASHFX;
    if (SF && SF.RS && SF.ready && SF.ready()) { SF.RS('tp_B3', x, y, { f: dir, life: 170, s: 0.26, rot: rnd(0, 3), col: '#8e8a86', mode: 'source-over', a: 0.95 }); SF.RS('tp_E3', x, y + k * 0.05, { f: dir, life: 360, s: 0.18, mode: 'source-over', col: '#4a4642', a: 0.6 }); }
    if (G.VX.spark) G.VX.spark({ x, y: e.y, z: (e.ratio || 1) * k * 0.55, n: 5, spd: 3, g: 0.25, life: 12, col: '150,146,140' }); }
  (function hkD() { if (!G.damageOni || !G.JUICE) return setTimeout(hkD, 80); const d0 = G.damageOni;
    G.damageOni = function (e, mult, big, fc, opt) { const h0 = e ? e.hp : 0, r = d0.apply(this, arguments);
      try { if (e && !e.ally && G.mode === 'play' && !(opt && (opt.party || opt.rune))) {
          if (h0 > 0 && e.hp <= 0 && (e.elite || e.boss || e.bb) && !e._ink) { e._ink = 1; inkKill(e); }
          if (e._fc === 'armor' && e.hp > 0 && Math.sign(H.x - e.x) === e.face && (e._dsT || 0) < G.t) { e._dsT = G.t + 10; dullSpark(e); }
          const A = H.act; if (A && A.kind === 'ult' && !(A.mvx && A.mvx.hd) && !A._zp) { A._zp = 1; zoomHold(0.1, 24); } } } catch (x) { }
      return r; }; })();
  /* ---------- 3. 格擋 ---------- */
  function guardFx(e) { const k = K(H.y), dir = e ? (Math.sign(e.x - H.x) || H.face) : H.face, x = H.x + dir * k * 0.42, y = H.y - k * 0.6, SF = G.SLASHFX;
    if (SF && SF.RS && SF.ready && SF.ready()) { SF.RS('tp_B1', x, y, { f: dir, life: 120, s: 0.6, col: '#fff2c8', a: 1, fi: 0.01 }); SF.RS('tp_B1', x, y, { f: dir, life: 180, s: 1.0, col: '#ffd27a', a: 0.6, fi: 0.01 });
      for (let i = 0; i < 3; i++) SF.RS('tp_B3', x + dir * k * rnd(0.05, 0.2), y + k * rnd(-0.15, 0.15), { f: dir, life: rnd(140, 220), s: rnd(0.18, 0.3), rot: rnd(0, 3), col: '#ffe6a8', a: 1 }); }
    if (G.VX.spark) G.VX.spark({ x, y: H.y, z: k * 0.6, n: 10, spd: 5, g: 0.2, life: 14, col: '255,225,160' });
    const sx = x, sy = y - k * 0.55;   /* 「擋」字印：落下放大→定住→淡出 */
    G.VX.custom((o, ctx) => { const t = o.t, p = Math.min(1, t / 6), sc = 1.7 - 0.7 * (1 - Math.pow(1 - p, 3)), a = t < 6 ? p : Math.max(0, 1 - (t - 34) / 16), fs = k * 0.34 * sc;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(sx, sy); ctx.rotate(-0.08); ctx.font = '900 ' + Math.round(fs) + 'px ' + (G.FONT || 'serif'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineWidth = fs * 0.16; ctx.strokeStyle = 'rgba(28,20,14,0.85)'; ctx.strokeText('擋', 0, 0); ctx.fillStyle = '#ffe3a0'; ctx.fillText('擋', 0, 0);
      if (t < 6) { ctx.globalAlpha = a * (1 - p) * 0.8; ctx.fillStyle = '#ffffff'; ctx.fillText('擋', 0, 0); } ctx.restore(); }, 50, 'o');
    zoomHold(0.05, 10); }
  (function hkC() { if (!G.SKB || !G.SKB.counter) return setTimeout(hkC, 80); const c0 = G.SKB.counter;
    G.SKB.counter = function (e) { const UI = G.UI, KT = G.KT, t0 = UI && UI.toast, g0 = KT && KT.tag; let r;
      if (UI) UI.toast = function (m) { if (m === '格擋反擊！') return; return t0.apply(this, arguments); };
      if (KT && g0) KT.tag = function (q, txt) { if (txt === '擋') return; return g0.apply(this, arguments); };
      try { r = c0.apply(this, arguments); } finally { if (UI) UI.toast = t0; if (KT && g0) KT.tag = g0; }
      if (r) try { guardFx(e); } catch (x) { } return r; }; })();
  /* ---------- 5. 頭目登場推近 ---------- */
  (function hkB() { if (!G.BOSS || !G.BOSS.start) return setTimeout(hkB, 100); const b0 = G.BOSS.start;
    G.BOSS.start = function () { const r = b0.apply(this, arguments); try { zoomHold(0.12, 60); } catch (x) { } return r; }; })();
  (function hs() { if (!G.heroStep) return setTimeout(hs, 60); const s0 = G.heroStep; G.heroStep = function () { const r = s0.apply(this, arguments);
      if (hold > 0 && G.JUICE) { hold--; G.JUICE.zT = Math.max(G.JUICE.zT || 0, holdZ); } else holdZ = 0; return r; }; })();
  G.HITFEEL = { stick, guardFx, inkKill, dullSpark, zoomHold };
})();
