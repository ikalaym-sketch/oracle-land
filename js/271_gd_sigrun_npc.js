/* ==========================================================================
 * 檔案    : js/271_gd_sigrun_npc.js
 * 版本    : r3.448.0  (2026-12-05)　英靈合戰主帥：主動出擊到符文石、光槍／突刺／號令、會受傷倒下 10 秒復活、營地 70／50／30% 叫援軍、事件與閒時台詞
 * 舊版    : r3.447.0  (2026-12-05)　英靈合戰中希格倫參戰：每 1.25 秒對營地附近最近的敵人擲光槍（約英靈 3 倍傷害），每 10 秒替營地旁的英靈回 8% 血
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
  /* ======================= r3.448.0：英靈合戰的主帥希格倫 =======================
   * 活動：營地前到符文石一帶（x ≤ MAXX），優先打「正在打營地」的 → 「去搶符文石」的 → 最近的；沒有敵人回營地前。
   * 招式：光槍投擲（中距離，約 1.2 秒一次）、突刺衝鋒（近身時，8 秒一次，穿過一排）、女武神號令（每 30 秒：英靈攻擊 +20%，8 秒，235 讀 W.buf.sig）。
   * 生命：會被打（敵人也會選她當目標），歸零化成光羽退場，10 秒後在營地重新出現。
   * 營地血量剛掉到 70%／50%／30%：各叫一隊英靈援軍（免費）。營火旁每 10 秒替英靈回 8%。
   * 台詞：開戰、每波、符文石得失、英靈大量倒下、營地被打、主角危險、巨人王、援軍、倒下、復活、閒時（同一類 20 秒內不重複，兩句之間至少 6 秒）。 */
  const MAXX = 1130, TH = 14;
  const L = { open: ['女武神們，跟著這位劍士！英靈殿的戰士，不准後退！'], wave: ['盾牆，向前！', '巨人又來了——列陣！', '別讓牠們踏進營地一步！', '英靈殿的戰士，舉起你們的劍！'],
    stoneUp: ['{n}的符文是我們的了！', '{n}拿下了，守住它！'], stoneLost: ['別讓巨人碰那塊石頭！', '{n}被搶走了——奪回來！'], lost: ['補上空位！不准後退！', '倒下的人，英靈殿會記得。繼續！'],
    camp: ['營地的火不能熄！', '回防！巨人在打營地！'], hero: ['劍士，退回火盆旁！', '人間的劍士，別逞強——回營地！'], king: ['那就是巨人的王……全軍，跟我上！'],
    call: ['英靈殿的戰士們——醒來！', '還有人能戰嗎？……很好，上！'], down: ['……我還會回來。'], back: ['光羽歸位。繼續！', '我回來了。戰線呢？'],
    buff: ['女武神號令——刀鋒向前！', '聽我的號令：一起砍！'], idle: ['冬天提前來了，但我們還站著。', '海爾吉……你也在看嗎。', '守住這裡，九個國度就還有明天。', '腳步別亂。巨人很大，但很慢。'] };
  let wb = null, wv = -1;
  const pickL = (k, n) => { const a = L[k]; return a[Math.floor(Math.random() * a.length)].replace('{n}', n || ''); };
  function say(k, n, force) { if (!wb) return; const W = wb.W, c = wb.cd || (wb.cd = {}); if (!force && ((c[k] || -1e9) > W.t - 1200 || (wb.lastSay || -1e9) > W.t - 360)) return; c[k] = W.t; wb.lastSay = W.t; wb.bub = { text: pickL(k, n), t: 0, life: 170 }; }
  function drawBub(Z) { const b = wb && wb.bub; if (!b || !war() || wb.st === 'down') return; if (++b.t > b.life) { wb.bub = null; return; } const ctx = G.ctx, s = SC.depth(wb.y), top = wb.y - HH() * 1.2 * s;
    ctx.save(); ctx.translate(wb.x, top); ctx.scale(1 / Z, 1 / Z); ctx.globalAlpha = Math.max(0, Math.min(1, b.t / 8, (b.life - b.t) / 10));
    const fs = 11 * G.FS(); ctx.font = `700 ${fs}px ${G.FONT}`; const T = G.wrap(b.text, 180), w = Math.max(...T.map(l => ctx.measureText(l).width)) + 16, h = T.length * fs * 1.4 + 10;
    ctx.fillStyle = 'rgba(250,244,230,.94)'; G.rr(-w / 2, -h - 7, w, h, 8); ctx.fill(); ctx.beginPath(); ctx.moveTo(-5, -7.5); ctx.lineTo(5, -7.5); ctx.lineTo(0, 0); ctx.fill();
    ctx.fillStyle = '#2a1c20'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; T.forEach((l, i) => ctx.fillText(l, 0, -h - 7 + 5 + fs * 0.7 + i * fs * 1.4)); ctx.restore(); }
  (function hf() { if (!G.drawFx) return setTimeout(hf, 80); const d0 = G.drawFx; G.drawFx = function (Z) { const r = d0.apply(this, arguments); try { drawBub(Z || 1); } catch (e) {} return r; }; })();
  const home = W => [W.camp.x + HH() * 1.7 * SC.depth(W.camp.y), W.camp.y + 36];
  const sAtk = () => { const R = G.RGWAR, W = R.W(), lv = W.hl || 1, gd = (G.GDIFF && G.GDIFF.cur ? G.GDIFF.cur() : { atk: 1 }); return (10 + 4 * (lv - 1)) * gd.atk * 1.5 + ((G.RPG.S && G.RPG.S.atk) || 0) * 0.1; };
  function init(W) { const lv = W.hl || 1, gd = (G.GDIFF && G.GDIFF.cur ? G.GDIFF.cur() : { hp: 1 }), hp = (70 + 30 * (lv - 1)) * (G.EHP || 1) * gd.hp * 4, h = home(W);
    wb = { W, x: h[0], y: h[1], hp, hpMax: hp, st: 'idle', face: 1, t: 0, thr: 60, chg: 240, buff: 900, heal: 0, tg: null, fl: 0, call: {}, stones: W.stones.map(s => s.own), wave: W.wave, lost: 0, lostT: 0, hT: W.camp.hT, bolt: null, dash: null }; wv = W.tcd.valk || 0; }
  /* 敵人把她當目標（235 target() 讀 G.RGSIG.T） */
  G.RGSIG = { T: () => wb && wb.st !== 'down' && war() ? { x: wb.x, y: wb.y, r: 12, sig: 1, alive: () => !!wb && wb.st !== 'down', hurt: d => hurtSig(d) } : null };
  function hurtSig(d) { if (!wb || wb.st === 'down') return; wb.hp -= d * 0.6; wb.fl = 10; if (wb.hp <= 0) { wb.hp = 0; wb.st = 'down'; wb.t = 0; wb.back = wb.W.t + 600; say('down', 0, 1); } }
  function pickTarget(W) { const F = G.E.filter(e => e._rg && e.st !== 'dead' && !(e.delay > 0) && e.hp > 0 && e.x < MAXX + 80); if (!F.length) return null;
    const dc = e => Math.hypot(e.x - W.camp.x, (e.y - W.camp.y) * 1.4), ds = e => Math.hypot(e.x - wb.x, (e.y - wb.y) * 1.4);
    const atCamp = F.filter(e => dc(e) < 260); if (atCamp.length) return atCamp.sort((a, b) => ds(a) - ds(b))[0];
    const st = F.filter(e => e.rgS && e.rgS.own !== -1); if (st.length) return st.sort((a, b) => ds(a) - ds(b))[0];
    return F.sort((a, b) => ds(a) - ds(b))[0]; }
  function fight() { const W = war(); if (!W) { wb = null; return; } if (!wb || wb.W !== W) init(W); const b = wb; b.t++; if (b.fl > 0) b.fl--;
    if (b.bolt && ++b.bolt.t > b.bolt.L) { const e = b.bolt.e; if (e && e.st !== 'dead') G.damageOni(e, 2.4, false, false, { party: { face: b.face }, atk: sAtk(), crit: 10, critD: 160 }); b.bolt = null; }
    if (b.dash && ++b.dash.t > TH) b.dash = null;
    /* 事件台詞 */
    if (W.t === 90) say('open', 0, 1);
    if (W.wave !== b.wave) { b.wave = W.wave; if (W.wave === 10) say('king', 0, 1); else if (W.wave) say('wave'); }
    W.stones.forEach((s, i) => { if (s.own !== b.stones[i]) { if (s.own === 1) say('stoneUp', s.n); else if (s.own === -1) say('stoneLost', s.n); b.stones[i] = s.own; } });
    const lost = W.lost || 0; if (lost - b.lost >= 4 && W.t - b.lostT < 300) { say('lost'); b.lost = lost; b.lostT = W.t; } else if (W.t - b.lostT >= 300) { b.lost = lost; b.lostT = W.t; }
    if (W.camp.hT !== b.hT) { b.hT = W.camp.hT; say('camp'); }
    if (G.H.hp > 0 && G.H.hp < G.H.hpMax * 0.3) say('hero');
    if ((W.tcd.valk || 0) !== wv) { wv = W.tcd.valk || 0; }
    /* 援軍 */
    const cr = W.camp.hp / W.camp.hpMax, R = G.RGWAR; for (const [th, ks] of [[0.7, ['sword']], [0.5, ['sword', 'axe']], [0.3, ['great', 'valk']]]) if (cr <= th && !b.call[th]) { b.call[th] = 1; for (const k of ks) R.dispatch(k, 1); say('call', 0, 1); }
    /* 營火回血 */ if (++b.heal >= 600) { b.heal = 0; for (const u of W.units) if (u.hp > 0 && Math.hypot(u.x - W.camp.x, (u.y - W.camp.y) * 1.4) < HH() * 3) u.hp = Math.min(u.hpMax, u.hp + u.hpMax * 0.08); }
    if (b.st === 'down') { if (W.t >= b.back) { const h = home(W); b.x = h[0]; b.y = h[1]; b.hp = b.hpMax; b.st = 'rise'; b.t = 0; say('back', 0, 1); } return; }
    if (b.st === 'rise') { if (b.t > 40) b.st = 'idle'; return; }
    if (W.ph !== 'wave') { const h = home(W); moveTo(b, h[0], h[1], 2); if (++b.idleT > 1800 || b.idleT === undefined) { b.idleT = 0; say('idle'); } return; }
    if (--b.buff <= 0) { b.buff = 1800; W.buf.sig = W.t + 480; say('buff', 0, 1); }
    if (b.t % 20 === 0 || !b.tg || b.tg.st === 'dead') b.tg = pickTarget(W); const e = b.tg;
    if (!e) { const h = home(W); moveTo(b, h[0], h[1], 2); return; }
    const d = Math.hypot(e.x - b.x, (e.y - b.y) * 1.4); b.face = Math.sign(e.x - b.x) || b.face; b.thr--; b.chg--;
    if (d < 120 && b.chg <= 0) { /* 突刺衝鋒：往前 220，路徑上的敵人都吃 */ b.chg = 480; const x1 = Math.min(MAXX, b.x + b.face * 220), y1 = b.y, hit = G.E.filter(o => o._rg && o.st !== 'dead' && o.x >= Math.min(b.x, x1) - 20 && o.x <= Math.max(b.x, x1) + 20 && Math.abs(o.y - b.y) < 40);
      for (const o of hit) G.damageOni(o, 2.2, true, false, { party: { face: b.face }, atk: sAtk(), crit: 10, critD: 160 }); b.dash = { x0: b.x, y0: b.y, x1, y1, t: 0 }; if (SC.walkable(x1, y1)) { b.x = x1; } return; }
    if (d < 380 && b.thr <= 0 && !b.bolt) { b.thr = 72; b.bolt = { e, x0: b.x, y0: b.y - HH() * 0.8, L: Math.max(8, Math.round(d / 22)), t: 0 }; return; }
    if (d > 260) moveTo(b, Math.min(MAXX, e.x - b.face * 200), e.y, 2.3); }
  function moveTo(b, tx, ty, sp) { tx = Math.max(b.W.camp.x + 40, Math.min(MAXX, tx)); const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy); if (d < 6) { b.mv = 0; return; } const nx = b.x + dx / d * sp, ny = b.y + dy / d * sp * 0.7;
    if (SC.walkable(nx, ny)) { b.x = nx; b.y = ny; } else if (SC.walkable(nx, b.y)) b.x = nx; b.face = Math.sign(dx) || b.face; b.mv = 1; }
  function drawBolt() { const b = wb && wb.bolt; if (b) { const q = b.t / b.L, e = b.e, x1 = e.x, y1 = e.y - HH() * 0.5, x = b.x0 + (x1 - b.x0) * q, y = b.y0 + (y1 - b.y0) * q, ctx = G.ctx, u = unit(), c = u && u.act.sig_spear;
      if (c) { const fr = c.f[0], ang = Math.atan2(y1 - b.y0, x1 - b.x0); ctx.save(); ctx.translate(x, y); ctx.rotate(ang); A.draw(u, fr, 0, 0, HH() * SC.depth(y) / 200 * 0.9, false, 1); ctx.restore(); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,240,190,.55)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(b.x0 + (x1 - b.x0) * Math.max(0, q - 0.25), b.y0 + (y1 - b.y0) * Math.max(0, q - 0.25)); ctx.lineTo(x, y); ctx.stroke(); ctx.restore(); }
    const D = wb && wb.dash; if (D) { const ctx = G.ctx, a = 1 - D.t / TH; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,236,170,' + (0.8 * a).toFixed(3) + ')'; ctx.lineWidth = 10 * a + 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(D.x0, D.y0 - HH() * 0.5); ctx.lineTo(D.x1, D.y1 - HH() * 0.5); ctx.stroke(); ctx.restore(); } }
  function drawSig() { const b = wb; if (!b) return; const u = unit(); if (!u) return; let c = u.act.sig_talk, ms = G.t * TK, al = 1;
    if (b.st === 'down') { c = u.act.sig_depart; ms = b.t * TK; if (!c || ms > A.dur(c)) return; } else if (b.st === 'rise') { c = u.act.sig_awaken || c; ms = b.t * TK * 2; al = Math.min(1, b.t / 20); } else if (b.fl > 0 && u.act.sig_hurt) { c = u.act.sig_hurt; ms = (10 - b.fl) * TK * 3; }
    if (!c) return; const s = SC.depth(b.y), lift = b.mv ? 6 + Math.sin(G.t * 0.2) * 3 : 0; A.draw(u, A.frameAt(c, ms), b.x, b.y - lift, HH() * 1.12 * s / 200, b.face < 0, al);
    if (b.st !== 'down' && b.hp < b.hpMax) { const w = 30 * s, y = b.y - HH() * 1.15 * s - 6, ctx = G.ctx; ctx.fillStyle = 'rgba(10,8,12,.7)'; ctx.fillRect(b.x - w / 2 - 1, y - 1, w + 2, 4); ctx.fillStyle = '#f3d98a'; ctx.fillRect(b.x - w / 2, y, w * b.hp / b.hpMax, 2); } }
  (function hkF() { if (!G.fxStep) return setTimeout(hkF, 80); const f0 = G.fxStep; G.fxStep = function () { const r = f0.apply(this, arguments); try { fight(); } catch (e) { console.warn('sigrun', e); } return r; }; })();
  /* ---------- 繪製（排序層） ---------- */
  (function hk() { const OC = G.OCC; if (!OC || !OC.add) return setTimeout(hk, 80); const oa = OC.add.bind(OC);
    OC.add = function (L) { oa(L);
      if (SC.id === 'G11' && pos && show()) L.push({ y: pos[1], oc: { fn: () => draw(pos[0], pos[1], G.H.x < pos[0]) } });
      if (wb && war()) L.push({ y: wb.y, oc: { fn: () => { drawSig(); drawBolt(); } } }); }; })();
  G.GDSIG = { talk, lines };
})();
