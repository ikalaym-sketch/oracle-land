/* ==========================================================================
 * 檔案    : js/271_gd_sigrun_npc.js
 * 版本    : r3.447.0  (2026-12-05)　英靈合戰中希格倫參戰：每 1.25 秒對營地附近最近的敵人擲光槍（約英靈 3 倍傷害），每 10 秒替營地旁的英靈回 8% 血
 * 舊版    : r3.444.0  (2026-12-05)　新增：希格倫（白鈴花原頭目）清醒後的 NPC
 * 說明    : ・企劃（GAIDEN_BOSS_LIST 第 4-1 節）：打倒後化成光羽回神界，之後在神界可以再見到她。
 *           ・奧丁大廳（G11）：打倒希格倫（gd_meadow）後站在大廳，跟她說話（台詞隨進度：外傳中／外傳後／諸神黃昏中／諸神黃昏後）。
 *             這張圖有劇情步驟、或奧丁說明由來（rg_m3）時先收起。
 *           ・英靈合戰（G12，合戰進行中）：站在英靈營地旁；開戰說一句、用「女武神降臨」時說一句（頭上氣泡）。
 *           ・畫法：頭目圖 b_gd_sigrun 的 sig_talk（清醒後的樣子：白翼、沒有紫色侵蝕），循環播放。
 * 依賴    : 223_gd_sigrun（b_gd_sigrun 圖）、235_rg_war（G.RGWAR）、270_gdscene（tale）、48_occlude（OCC）、20_npc（AMB.bubble）、04_hub（HUB.marks）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, A = G.ANIM, F = () => G.SAVE.data.flags, HH = () => G.HERO_H, TK = 1000 / 60, UK = 'b_gd_sigrun';
  const f = k => !!F()[k];
  let ask = 0; const unit = () => { const u = A.get(UK); if (!u && !ask) { ask = 1; Promise.resolve(G.BOSS && G.BOSS.load ? G.BOSS.load('gd_sigrun') : A.load(UK)).catch(() => { ask = 0; }); } return u; };
  function qBusy(map) { const Q = G.QST; return !!(Q && Q.L.some(q => { const s = Q.cur(q.id); return s && s.map === map; })); }
  function draw(x, y, flip) { const u = unit(); if (!u) return; const c = u.act.sig_talk || u.act.sig_idle; if (!c) return; const s = SC.depth(y), fr = A.frameAt(c, G.t * TK + x * 5);
    A.draw(u, fr, x, y, HH() * 1.12 * s / 200, flip, 1); }
  /* ---------- 奧丁大廳 ---------- */
  const P = [820, 562]; let pos = null, li = 0;
  function lines() {
    if (f('rg_end')) return ['那一戰……你的刀，很直。奧丁大人說得沒錯。', '巨人還會再來。到時候，女武神也會在你身邊。', '花原的花，今年開得特別多。'];
    if (f('rg_tale') || f('rg_raven')) return ['英靈殿的戰士們在丘陵上等你。……我也會帶著女武神一起上陣。', '冬天提前來了。這一次，我不會再被誰控制。'];
    if (f('gd_end')) return ['花原的花，又開回來了。……謝謝你們。', '海爾吉……我等的那個人，也是人類。所以我懂她。', '詩蔻蒂和那個戰士……能走在一起，真好。'];
    return ['我在這裡養傷。……胸口的符文，已經不痛了。', '那個術士經過花原的時候，我只記得一陣紫色的光。', '詩蔻蒂……拜託你們了。'];
  }
  function talk() { const L = lines(); G.DLG.start([{ who: '希格倫', text: L[(li++) % L.length] }]); }
  const show = () => SC.id === 'G11' && f('gd_meadow') && !qBusy('G11') && !(G.GDSCENE && G.GDSCENE.tale && G.GDSCENE.tale());
  setInterval(() => { try { const HB = G.HUB; if (!HB || !HB.marks || SC.trans) return; const has = HB.marks.find(m => m.id === 'gdsig');
      if (!show()) { if (has) HB.marks = HB.marks.filter(m => m !== has); pos = null; return; }
      if (!has) { pos = (SC.snap && SC.snap(P[0], P[1], 'walk', 160)) || P.slice(); HB.marks.push({ id: 'gdsig', x: pos[0], y: pos[1], label: '希格倫', kind: 'talk', main: false, lh: 1.25, run: talk }); unit(); } } catch (e) {} }, 400);
  /* ---------- 英靈合戰：營地旁 ---------- */
  const war = () => { const R = G.RGWAR, W = R && R.W && R.W(); return SC.id === 'G12' && W && !W.done ? W : null; };
  let wb = null, wv = -1;
  const say = (t, life) => { if (wb) wb.bub = { text: t, t: 0, life: life || 150 }; };   /* 合戰中一般 NPC 氣泡不跑，自己畫 */
  function drawBub(Z) { const b = wb && wb.bub; if (!b || !war()) return; if (++b.t > b.life) { wb.bub = null; return; } const ctx = G.ctx, s = SC.depth(wb.y), top = wb.y - HH() * 1.2 * s;
    ctx.save(); ctx.translate(wb.x, top); ctx.scale(1 / Z, 1 / Z); ctx.globalAlpha = Math.max(0, Math.min(1, b.t / 8, (b.life - b.t) / 10));
    const fs = 11 * G.FS(); ctx.font = `700 ${fs}px ${G.FONT}`; const L = G.wrap(b.text, 180), w = Math.max(...L.map(l => ctx.measureText(l).width)) + 16, h = L.length * fs * 1.4 + 10;
    ctx.fillStyle = 'rgba(250,244,230,.94)'; G.rr(-w / 2, -h - 7, w, h, 8); ctx.fill(); ctx.beginPath(); ctx.moveTo(-5, -7.5); ctx.lineTo(5, -7.5); ctx.lineTo(0, 0); ctx.fill();
    ctx.fillStyle = '#2a1c20'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; L.forEach((l, i) => ctx.fillText(l, 0, -h - 7 + 5 + fs * 0.7 + i * fs * 1.4)); ctx.restore(); }
  (function hf() { if (!G.drawFx) return setTimeout(hf, 80); const d0 = G.drawFx; G.drawFx = function (Z) { const r = d0.apply(this, arguments); try { drawBub(Z || 1); } catch (e) {} return r; }; })();
  setInterval(() => { try { const W = war(); if (!W) { wb = null; return; } unit();
      const s = SC.depth(W.camp.y); if (!wb || wb.W !== W) { wb = { W, x: 0, y: 0 }; wv = W.tcd.valk || 0; wb.hi = 0; }
      wb.x = W.camp.x + HH() * 1.7 * s; wb.y = W.camp.y + 36;   /* 營地右前方（營地圖前面，不被擋） */
      if (!wb.hi && W.t > 60) { wb.hi = 1; say('女武神們，跟著這位劍士！英靈殿的戰士，不准後退！', 200); }
      if ((W.tcd.valk || 0) !== wv) { wv = W.tcd.valk || 0; if (wv) say('女武神——降臨！'); }
      if (W.wave === 10 && !wb.w10) { wb.w10 = 1; say('霜巨人王……！守住營地的火！'); } } catch (e) {} }, 200);
  /* r3.447.0：參戰 */
  let sgT = 0, hlT = 0;
  function fight() { const W = war(); if (!W || !wb || W.ph !== 'wave') return; if (wb.bolt && ++wb.bolt.t > 14) wb.bolt = null;
    if (++hlT >= 600) { hlT = 0; for (const u of W.units) if (u.hp > 0 && Math.hypot(u.x - W.camp.x, (u.y - W.camp.y) * 1.4) < HH() * 3) u.hp = Math.min(u.hpMax, u.hp + u.hpMax * 0.08); }
    if (++sgT < 75) return; sgT = 0; let e = null, bd = 420;
    for (const o of G.E) { if (!o._rg || o.st === 'dead' || o.delay > 0 || !(o.hp > 0)) continue; const d = Math.hypot(o.x - wb.x, (o.y - wb.y) * 1.4); if (d < bd) { bd = d; e = o; } }
    if (!e) return; G.damageOni(e, 3, false, false, { party: { face: e.x > wb.x ? 1 : -1 }, atk: G.RPG.S.atk, crit: 10, critD: 160 });
    wb.bolt = { x0: wb.x, y0: wb.y - HH() * 0.8, x1: e.x, y1: e.y - HH() * 0.5, t: 0 }; }
  function drawBolt() { const b = wb && wb.bolt; if (!b) return; const ctx = G.ctx, a = 1 - b.t / 14; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,240,190,' + (0.9 * a).toFixed(3) + ')'; ctx.lineWidth = 4 * a + 1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(b.x0, b.y0); ctx.lineTo(b.x1, b.y1); ctx.stroke(); ctx.restore(); }
  (function hkF() { if (!G.fxStep) return setTimeout(hkF, 80); const f0 = G.fxStep; G.fxStep = function () { const r = f0.apply(this, arguments); try { fight(); } catch (e) {} return r; }; })();
  /* ---------- 繪製（排序層） ---------- */
  (function hk() { const OC = G.OCC; if (!OC || !OC.add) return setTimeout(hk, 80); const oa = OC.add.bind(OC);
    OC.add = function (L) { oa(L);
      if (SC.id === 'G11' && pos && show()) L.push({ y: pos[1], oc: { fn: () => draw(pos[0], pos[1], G.H.x < pos[0]) } });
      if (wb && war()) L.push({ y: wb.y, oc: { fn: () => { draw(wb.x, wb.y, false); drawBolt(); } } }); }; })();
  G.GDSIG = { talk, lines };
})();
