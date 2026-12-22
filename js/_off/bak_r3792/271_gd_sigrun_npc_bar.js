/* ==========================================================================
 * 檔案    : js/271_gd_sigrun_npc.js
 * 版本    : r3.626  (2026-12-10)　魔獸化、外傳清怪NPC（阿斯蒙德／詩蔻蒂）、丘陵合戰希格倫主帥：頭目標準特效
 * 舊版    : r3.459.0  (2026-12-01)　卡頓修正：WebGL 上限依手機記憶體、目前武器圖頁常駐、角色圖集不建縮小備份、寬裕時不丟貼圖；希格倫依敵人等級、營火替主帥回血並跳綠字；丘陵合戰助戰（友軍頭目、命運女神、英靈降臨）傷害×2；小雷獸效果拿掉
 * 舊版    : r3.451.0  (2026-12-01)　圖集被記憶體回收後自動重載（舊參照改畫新圖）；場景必備圖集登記（G11/G12/G13 不回收、進場先載）；小型敵攻擊 75% 折扣拿掉
 * 舊版    : r3.449.0  (2026-12-05)　主帥招式改用頭目戰的動作圖與特效：三連突（sig_attack，命中格照標註）、擲槍（sig_spear_throw 出手格丟出飛槍＋刺擊特效）、
 *                                      突刺衝鋒（sig_charge，位移照動畫）、鈴花陣＝號令（sig_bell_field，英靈腳下開花）；移動 sig_run、待機 sig_idle、受傷／倒下／復活用淨化版
 * 舊版    : r3.448.0  (2026-12-05)　英靈合戰主帥：主動出擊到符文石、光槍／突刺／號令、會受傷倒下 10 秒復活、營地 70／50／30% 叫援軍、事件與閒時台詞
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
  let ask = 0; const unit = () => { const u = A.get(UK); if (!u && !ask) { ask = 1; Promise.resolve(G.BOSS && G.BOSS.load ? G.BOSS.load('gd_sigrun') : A.load(UK)).catch(() => {}).then(() => { ask = 0; }); } return u; };   /* r3.451.0：被回收後能再載（原本 ask 一直是 1） */
  if (G.MEM && G.MEM.pin) G.MEM.pin(() => SC.id === 'G11' || SC.id === 'G12' ? [UK] : []);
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
  const MAXX = 1130;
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
  const sAtk = () => { const R = G.RGWAR, W = R.W(), lv = W.lv || W.hl || 1, gd = (G.GDIFF && G.GDIFF.cur ? G.GDIFF.cur() : { atk: 1 }); return G.LVS.atk(lv) * gd.atk * 2 + ((G.RPG.S && G.RPG.S.atk) || 0) * 0.2; };   /* r3.459.0：依敵人等級（主角＋50）與新成長曲線 ×2，主角攻擊 20% */
  function init(W) { const lv = W.lv || W.hl || 1, gd = (G.GDIFF && G.GDIFF.cur ? G.GDIFF.cur() : { hp: 1 }), hp = G.LVS.hp(lv) * (G.EHP || 1) * gd.hp * 6 + (G.H.hpMax || 0) * 0.2, h = home(W);   /* r3.459.0：敵人等級 ×6＋主角生命 20% */
    wb = { W, x: h[0], y: h[1], hp, hpMax: hp, st: 'idle', face: 1, t: 0, cdT: 60, cdC: 240, cdA: 0, buff: 900, heal: 0, tg: null, a0: 0, fired: {}, call: {}, stones: W.stones.map(s => s.own), wave: W.wave, lost: 0, lostT: 0, hT: W.camp.hT, bolt: null, dash: null }; wv = W.tcd.valk || 0; }
  /* 敵人把她當目標（235 target() 讀 G.RGSIG.T） */
  G.RGSIG = { T: () => wb && wb.st !== 'down' && war() ? { x: wb.x, y: wb.y, r: 12, sig: 1, alive: () => !!wb && wb.st !== 'down', hurt: d => hurtSig(d) } : null };
  function hurtSig(d) { if (!wb || wb.st === 'down') return; wb.hp -= d * 0.6; if (wb.hp <= 0) { wb.hp = 0; act(wb, 'down'); wb.pj = null; wb.back = wb.W.t + 600; say('down', 0, 1); fx('sig_fx_light_feathers', wb.x, wb.y, false, 1); } else if (!ACT[wb.st] && wb.st !== 'rise') act(wb, 'hurt'); }
  function pickTarget(W) { const F = G.E.filter(e => e._rg && e.st !== 'dead' && !(e.delay > 0) && e.hp > 0 && e.x < MAXX + 80); if (!F.length) return null;
    const dc = e => Math.hypot(e.x - W.camp.x, (e.y - W.camp.y) * 1.4), ds = e => Math.hypot(e.x - wb.x, (e.y - wb.y) * 1.4);
    const atCamp = F.filter(e => dc(e) < 260); if (atCamp.length) return atCamp.sort((a, b) => ds(a) - ds(b))[0];
    const st = F.filter(e => e.rgS && e.rgS.own !== -1); if (st.length) return st.sort((a, b) => ds(a) - ds(b))[0];
    return F.sort((a, b) => ds(a) - ds(b))[0]; }
  function fight() { const W = war(); if (!W) { wb = null; return; } if (!wb || wb.W !== W) init(W); const b = wb; b.t++; if (b.fl > 0) b.fl--;
    if (b.pj) pjStep(b); for (let i = FXL.length - 1; i >= 0; i--) if (G.t - FXL[i].t0 > FXL[i].L) FXL.splice(i, 1);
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
    /* r3.459.0：營火也替主帥回血（同主角：營地範圍內每秒 2%，跳綠字） */ if (W.t % 60 === 0 && b.hp < b.hpMax && Math.hypot(b.x - W.camp.x, (b.y - W.camp.y) * 1.4) < HH() * 2.5 * (1 + 0.15 * ((W.cu.heal || 1) - 1))) { const v = Math.round(b.hpMax * 0.02); b.hp = Math.min(b.hpMax, b.hp + v); G.NUMS.push({ x: b.x, y: b.y - HH() * 1.3, v: '+' + v, heal: true, t: 0 }); }
    /* 營火回血 */ if (++b.heal >= 600) { b.heal = 0; for (const u of W.units) if (u.hp > 0 && Math.hypot(u.x - W.camp.x, (u.y - W.camp.y) * 1.4) < HH() * 3) u.hp = Math.min(u.hpMax, u.hp + u.hpMax * 0.08); }
    if (b.st === 'down') { if (W.t >= b.back) { const h = home(W); b.x = h[0]; b.y = h[1]; b.hp = b.hpMax; act(b, 'rise'); say('back', 0, 1); } return; }
    if (b.st === 'rise' || b.st === 'hurt') { if (G.t - b.a0 > (b.st === 'rise' ? 50 : 18)) b.st = 'idle'; return; }
    if (ACT[b.st]) return actStep(b, W);   /* 招式進行中：照動作圖播完 */
    if (W.ph !== 'wave') { const h = home(W); moveTo(b, h[0], h[1], 2); if (++b.idleT > 1800 || b.idleT === undefined) { b.idleT = 0; say('idle'); } return; }
    if (--b.buff <= 0) { b.buff = 1800; act(b, 'bell'); return; }
    if (b.t % 20 === 0 || !b.tg || b.tg.st === 'dead') b.tg = pickTarget(W); const e = b.tg;
    if (!e) { const h = home(W); moveTo(b, h[0], h[1], 2); return; }
    const d = Math.hypot(e.x - b.x, (e.y - b.y) * 1.4); b.face = Math.sign(e.x - b.x) || b.face; b.cdT--; b.cdC--; b.cdA--;
    if (d < HH() * 1.6 && Math.abs(e.y - b.y) < 40 && b.cdA <= 0) { b.cdA = 50; b.tgA = e; return act(b, 'thrust'); }   /* 三連突 */
    if (d < HH() * 3.2 && d > HH() * 1.2 && b.cdC <= 0 && Math.abs(e.y - b.y) < 50 && b.x + b.face * HH() * 3 < MAXX + 40) { b.cdC = 480; return act(b, 'charge'); }   /* 突刺衝鋒 */
    if (d < 420 && d > HH() * 1.4 && b.cdT <= 0) { b.cdT = 90; b.tgA = e; return act(b, 'throw'); }   /* 擲槍 */
    if (d > HH() * 1.4) moveTo(b, Math.min(MAXX, e.x - b.face * HH() * 1.2), e.y, 2.3); else b.mv = 0; }
  /* ---------- 招式（全部用頭目戰的動作圖與特效；命中格、事件點照美術標註） ---------- */
  const ACT = { thrust: 'sig_attack', throw: 'sig_spear_throw', charge: 'sig_charge', bell: 'sig_bell_field' }, FXL = [];
  const KS = y => HH() * 1.12 * SC.depth(y) / 200;   /* 圖上 1px → 世界（與待機同比例） */
  const clip = n => { const u = unit(); return u && u.act[n]; }, msAt = (c, i) => { let m = 0; for (let j = 0; j < i && j < c.f.length; j++) m += c.f[j][6]; return m; }, durOf = c => msAt(c, c.f.length);
  function act(b, k) { b.st = k; b.a0 = G.t; b.fired = {}; b.mv = 0; b.x0 = b.x; }
  function fx(n, x, y, flip, k) { const c = clip(n); if (c) FXL.push({ n, x, y, flip, k: k || 1, t0: G.t, L: Math.ceil(durOf(c) / TK) }); }
  function evPt(b, c, name) { const o = c.evs && c.evs[name], k = KS(b.y); return o ? [b.x + o[1] * k * b.face, b.y + o[2] * k] : [b.x + b.face * HH() * 0.6, b.y - HH() * 0.6]; }
  function frameIdx(c, ms) { let m = 0; for (let i = 0; i < c.f.length; i++) { m += c.f[i][6]; if (ms < m) return i; } return c.f.length; }
  function actStep(b, W) { const n = ACT[b.st], c = clip(n); if (!c) { b.st = 'idle'; return; } const ms = (G.t - b.a0) * TK, k = KS(b.y), fi = frameIdx(c, ms);
    const hitLane = (x0, x1, mult, big) => { for (const o of G.E) if (o._rg && o.st !== 'dead' && o.hp > 0 && o.x >= Math.min(x0, x1) - 24 && o.x <= Math.max(x0, x1) + 24 && Math.abs(o.y - b.y) < 44) G.damageOni(o, mult, big, false, { party: { face: b.face }, atk: sAtk(), crit: 10, critD: 160 }); };
    if (b.st === 'thrust') { const HS = c.hits || [2, 4, 6]; HS.forEach((h, j) => { if (fi >= h && !b.fired[h]) { b.fired[h] = 1; const p = evPt(b, c, 'thrust_' + (j + 1)); fx('sig_fx_spear_trail', p[0], p[1], b.face < 0, 0.8); if (G.BOSS && G.BOSS.thrustFx) G.BOSS.thrustFx(p[0] - b.face * HH() * 0.6, p[1], HH() * 1.2, b.face, ['#c890e8', '#fbefff', '#22122e']);   /* r3.626.0：同頭目版槍刺線 */ hitLane(b.x, b.x + b.face * HH() * 1.9, 0.9, false); } }); }
    if (b.st === 'throw' && fi >= (c.ef || 7) && !b.fired.t) { b.fired.t = 1; const p = evPt(b, c, 'spear_leaves_hand'), e = b.tgA && b.tgA.st !== 'dead' ? b.tgA : pickTarget(W); if (e) b.pj = { x: p[0], y: p[1], e, sp: 14 }; }
    if (b.st === 'charge') { const dxA = c.dx || [], dx = (dxA[Math.min(fi, dxA.length - 1)] || 0) * k * b.face, nx = Math.max(W.camp.x + 40, Math.min(MAXX + 60, b.x0 + dx)); if (SC.walkable(nx, b.y)) b.x = nx;
      if (fi >= (c.ef || 5) && !b.fired.c) { b.fired.c = 1; const p = evPt(b, c, 'dash_hit'); fx('sig_fx_spear_trail', p[0], p[1], b.face < 0, 1.1); if (G.BOSS && G.BOSS.galeFx) { G.BOSS.galeFx(b.x0, b.y, b.face, Math.abs(b.x - b.x0) / HH() + 1, ['#c890e8', '#fbefff', '#22122e'], 0.7); G.BOSS.thrustFx(p[0], p[1], HH() * 1.5, b.face, ['#c890e8', '#fbefff', '#22122e']); }   /* r3.626.0：突刺衝鋒 */ hitLane(b.x0, b.x + b.face * HH() * 1.2, 2.2, true); } }
    if (b.st === 'bell' && fi >= (c.ef || 5) && !b.fired.b) { b.fired.b = 1; W.buf.sig = W.t + 480; say('buff', 0, 1);   /* 鈴花陣＝女武神號令：英靈攻擊 +20%（8 秒），花開在附近英靈腳下 */
      const near = W.units.filter(u => u.hp > 0 && Math.hypot(u.x - b.x, (u.y - b.y) * 1.4) < HH() * 4).slice(0, 5), pts = near.length ? near.map(u => [u.x, u.y]) : [evPt(b, c, 'plant_five_bells')]; for (const q of pts) fx('sig_fx_bell_flower', q[0], q[1], false, 0.7); }
    if (ms >= durOf(c)) { b.st = 'idle'; b.x0 = b.x; } }
  function pjStep(b) { const P = b.pj, e = P.e; if (!e || e.st === 'dead') { b.pj = null; return; } const tx = e.x, ty = e.y - HH() * 0.5, dx = tx - P.x, dy = ty - P.y, d = Math.hypot(dx, dy); P.ang = Math.atan2(dy, dx);
    if (d <= P.sp) { G.damageOni(e, 2.4, false, false, { party: { face: b.face }, atk: sAtk(), crit: 10, critD: 160 }); fx('sig_fx_spear_trail', tx, ty + HH() * 0.3, dx < 0, 1); if (G.BOSS && G.BOSS.inkFx) { G.BOSS.inkFx('SL7', e.x, e.y - HH() * 0.55, HH() * 1.2, ['#c890e8', '#fbefff', '#22122e'], { life: 360, grow: 0.15 }); G.BOSS.impactFx(e.x, e.y, 0.8, ['#c890e8', '#fbefff', '#22122e']); }   /* r3.626.0：光槍命中 */ b.pj = null; return; } P.x += dx / d * P.sp; P.y += dy / d * P.sp; }
  function moveTo(b, tx, ty, sp) { tx = Math.max(b.W.camp.x + 40, Math.min(MAXX, tx)); const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy); if (d < 6) { b.mv = 0; return; } const nx = b.x + dx / d * sp, ny = b.y + dy / d * sp * 0.7;
    if (SC.walkable(nx, ny)) { b.x = nx; b.y = ny; } else if (SC.walkable(nx, b.y)) b.x = nx; b.face = Math.sign(dx) || b.face; b.mv = 1; }
  function drawBolt() { const b = wb; if (!b) return; const u = unit(); if (!u) return;
    for (const f of FXL) { const c = u.act[f.n]; if (!c) continue; const ms = (G.t - f.t0) * TK; if (ms > durOf(c)) continue; A.draw(u, A.frameAt(c, ms), f.x, f.y, KS(f.y) * f.k, f.flip, 1); }
    const P = b.pj, c = u.act.sig_spear; if (P && c) { const ctx = G.ctx; ctx.save(); ctx.translate(P.x, P.y); ctx.rotate(P.ang || 0); A.draw(u, c.f[0], 0, 0, KS(P.y), false, 1); ctx.restore(); } }
  function drawSig() { const b = wb; if (!b) return; const u = unit(); if (!u) return; let c = u.act.sig_idle, ms = G.t * TK, al = 1;
    if (b.st === 'down') { c = u.act.sig_depart; ms = (G.t - b.a0) * TK; if (!c || ms > durOf(c)) return; } else if (b.st === 'rise') { c = u.act.sig_awaken || c; ms = (G.t - b.a0) * TK; al = Math.min(1, (G.t - b.a0) / 20); }
    else if (b.st === 'hurt' && u.act.sig_hurt) { c = u.act.sig_hurt; ms = (G.t - b.a0) * TK; } else if (ACT[b.st]) { c = u.act[ACT[b.st]] || c; ms = (G.t - b.a0) * TK; } else if (b.mv) { c = u.act.sig_run || u.act.sig_walk || c; }
    if (!c) return; const s = SC.depth(b.y); A.draw(u, A.frameAt(c, ms), b.x, b.y, KS(b.y), b.face < 0, al);
    if (b.st !== 'down' && b.hp < b.hpMax) { const w = 30 * s, y = b.y - HH() * 1.25 * s - 6, ctx = G.ctx; ctx.fillStyle = 'rgba(10,8,12,.7)'; ctx.fillRect(b.x - w / 2 - 1, y - 1, w + 2, 4); ctx.fillStyle = '#f3d98a'; ctx.fillRect(b.x - w / 2, y, w * b.hp / b.hpMax, 2); } }
  (function hkF() { if (!G.fxStep) return setTimeout(hkF, 80); const f0 = G.fxStep; G.fxStep = function () { const r = f0.apply(this, arguments); try { fight(); } catch (e) { console.warn('sigrun', e); } return r; }; })();
  /* ---------- 繪製（排序層） ---------- */
  (function hk() { const OC = G.OCC; if (!OC || !OC.add) return setTimeout(hk, 80); const oa = OC.add.bind(OC);
    OC.add = function (L) { oa(L);
      if (SC.id === 'G11' && pos && show()) L.push({ y: pos[1], oc: { fn: () => draw(pos[0], pos[1], G.H.x < pos[0]) } });
      if (wb && war()) L.push({ y: wb.y, oc: { fn: () => { drawSig(); drawBolt(); } } }); }; })();
  G.GDSIG = { talk, lines };
})();
