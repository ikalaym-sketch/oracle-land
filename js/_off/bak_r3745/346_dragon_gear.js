/* ==========================================================================
 * 檔案    : js/346_dragon_gear.js
 * 版本    : r3.747.0  (2026-12-14)　新增：守護之龍篇的裝備、素材、外觀、協戰、每日委託
 * 說明    : 一、專屬裝備（比照名物：固定名稱、固定詞條＋2 條 Lv3 靈紋；不進一般名物隨機池）
 *               ・磐守の龍鎧（身）：光劍陣（常駐）＋裝備技「巨龍吐息」。擊敗腐化巨龍取得（同時解鎖外觀「磐守龍鎧」）。
 *               ・赫灼の火繩／沙霧の濡れ注連（護符）：通道決戰後取得。宵鳴（護符）：百鬼夜行之後，找滑瓢拿。
 *           二、光劍陣：身邊浮著 3 把光劍（磐鱗片強化到 4、5 把），每 2 秒一把飛向 5 身高內最近的敵人 60%，命中後回到身邊。
 *               圖＝fx_drgear 圖集（sw_idle／sw_fly／sw_hit）。安全區不出現。
 *           三、巨龍吐息（30 秒）：身後浮現金色粒子龍影（聚合 0.72 秒）→ 吐息 3 秒共 8 段，每段 112.5%（總計 900%）→ 消散。
 *               判定＝嘴前方 6.5 身高、越遠越寬的扇形；龍影跟著主角走，方向固定在出手時。圖＝dr_emerge／dr_breath／dr_disperse＋beam。
 *           四、素材（存 rpg.drm）：磐鱗片（龍身地圖的腐化妖怪 25%）、腐化結晶（腐化人形 15%，篇章完成後各地也會掉）、百鬼燈芯（世界事件百鬼夜行通關 +3、結界守備 +2）。
 *               用途：淵音＝強化光劍陣／再鍛龍鎧；滑瓢＝百鬼燈芯換飾品。
 *           五、協戰「滑瓢＆白霙」：篇章完成後，頭目戰開始或附近 4 隻以上敵人時 20% 兩人一起現身幫打 30 秒（冷卻 4 分鐘）。
 *           六、每日委託「結界守備」：海邊找白霙，一天一次，兩波防守。
 * 存檔    : flags.dr_g1（分身飾品已給）、dr_g2（龍鎧已給）、sk_dragon（外觀）、dr_sw（光劍強化 0～2）、hk_yoi（宵鳴已拿）、hk_daily（日期）；rpg.drm={scale,cry,wick}
 * 依賴    : 100_meibutsu（UQ、make、ON）、257_eqskill（ESK.L）、176_skin2（SKIN2.IDS）、281_mapally（MALLY）、345_dragon_boss（DRB.ally）、343_hyakki、344_dragon_story、157_hubwar（startFight2）
 * ========================================================================== */
'use strict';
(function () {
  const R = G.RPG, H = G.H, SC = G.SC, A = G.ANIM, MB = G.MEIBUTSU, TK = 1000 / 60; if (!R || !MB) return;
  const F = () => G.SAVE.data.flags, K = y => G.HERO_H * SC.depth(y), alive = e => e && !e.ally && e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && !e.hkC;
  const say = (who, text) => ({ who, text }), act = fn => ({ do: fn }), cheat = () => !!(G.CHEAT && G.CHEAT.on && G.CHEAT.on.unlock);
  const efx = (n, x, y, o, life) => { try { G.YSK.ELFX.go(H, n, x, y, o || {}, life || 50); } catch (x) {} };
  const GEAR = {
    dr_armor: ['磐守の龍鎧', 'body', null, ['def', 'hp', 'hp', 'atk', 'crit'], [['goho', 3], ['shin', 3]], '光劍陣：身邊浮著光劍（3 把，磐鱗片強化到 4、5 把），每 2 秒一把飛向附近的敵人 60%｜裝備技「巨龍吐息」：身後浮現龍影，對前方吐息 3 秒共 8 段，總計 900%（30 秒）'],
    dr_kakushaku: ['赫灼の火繩', 'charm', null, ['atk', 'crit', 'critD', 'hp', 'spd'], [['en', 3], ['rai', 3]], '重擊時 25% 在目標身上炸開火焰，周圍 150%（1 秒一次）'],
    dr_sagiri: ['沙霧の濡れ注連', 'charm', null, ['hp', 'def', 'atk', 'cdr', 'crit'], [['hyo', 3], ['goho', 3]], '受到攻擊時 20% 張開水幕：3 秒內受傷 −30%（8 秒一次）'],
    dr_yoinari: ['宵鳴', 'charm', null, ['atk', 'spd', 'crit', 'critD', 'cdr'], [['kaze', 3], ['toki', 3]], '閃身後 1 秒內的下一擊 +60%；百鬼夜行中攻擊 +15%'] };
  for (const k in GEAR) MB.UQ[k] = GEAR[k];
  const TAG = { dr_kakushaku: '【八岐】', dr_sagiri: '【八岐】', dr_yoinari: '【百鬼】', dr_armor: '' };
  (function hn() { if (!R.name) return setTimeout(hn, 100); const nm0 = R.name.bind(R); R.name = function (it) { if (it && it.uq && GEAR[it.uq]) return TAG[it.uq] + GEAR[it.uq][0]; return nm0(it); }; })();
  const ON = id => (MB.ON() || {})[id], kOf = it => (1 + (it.lv || 1) / 100) * (it.rk || 1);
  const DG = G.DRGEAR = { GEAR };

  /* ---------- 圖示：龍鎧＝交接圖示；兩件分身飾品＝落下的鱗；宵鳴用部位圖示 ---------- */
  const IC = { dr_armor: 'ic_dr_armor', dr_kakushaku: 'ic_dr_kakushaku', dr_sagiri: 'ic_dr_sagiri' }, IM = {};
  const img = k => { let im = IM[k]; if (!im) { im = IM[k] = new Image(); im.src = 'a/p/' + k + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  (function hi() { if (!R.icon || !G.drawIcon) return setTimeout(hi, 100); const ic0 = R.icon, d0 = G.drawIcon;
    R.icon = it => { const n = ic0(it); return it && IC[it.uq] ? 'drrelic:' + IC[it.uq] + '|' + (n || '') : n; };
    G.drawIcon = function (k, x, y, s, a) { if (typeof k !== 'string' || !k.startsWith('drrelic:')) return d0.apply(this, arguments); const [id, fb] = k.slice(8).split('|'), im = img(id);
      if (!im) return fb ? d0.call(this, fb, x, y, s, a) : false; const c = G.ctx, a0 = c.globalAlpha; if (a !== undefined) c.globalAlpha = a0 * a; c.drawImage(im, x, y, s, s); c.globalAlpha = a0; return true; }; })();

  /* ---------- 外觀「磐守龍鎧」（戴盔版；對話半身像跟著換） ---------- */
  (function reg(n) { const S = G.SKIN2; if (!S || !S.IDS) { if ((n || 0) < 300) setTimeout(() => reg((n || 0) + 1), 60); return; }
    S.IDS.dragon = { n: '磐守龍鎧', key: 'sk_dragon', fac: '龍鎧', bust: 'bust_soma_dragon', desc: '岩灰的龍鱗鎧、龍角岩冠。換上後，任何武器都會顯示這個外觀（招式與特效不變）。', how: '擊敗腐化巨龍', lock: () => !!F().sk_dragon || cheat() }; })();

  /* ---------- 素材 ---------- */
  const MN = { scale: '磐鱗片', cry: '腐化結晶', wick: '百鬼燈芯' };
  const drm = () => { const d = R.d(); return d.drm || (d.drm = { scale: 0, cry: 0, wick: 0 }); };
  function gain(k, n, x, y) { const m = drm(); m[k] = (m[k] || 0) + n; G.SAVE.markDirty(); if (x !== undefined && G.NUMS) G.NUMS.push({ x, y, v: MN[k] + ' +' + n, t: 0 }); else G.UI.toast('獲得 ' + MN[k] + ' ×' + n); }
  DG.gain = gain; DG.wick = n => gain('wick', n);
  const mats = () => { const m = drm(); return '磐鱗片 ' + m.scale + '　腐化結晶 ' + m.cry + '　百鬼燈芯 ' + m.wick; };
  { const k0 = R.onKill.bind(R); R.onKill = function (e) { k0(e); try { if (!e || e.ally || e.hkb || e.hkC) return; const hk = /^HK_/.test(SC.id || ''), fu = /^fuka_/.test(e.type || '');
      if (hk && Math.random() < 0.25) gain('scale', 1, e.x, e.y - K(e.y) * 1.2); if (fu && (hk || F().dr_done) && Math.random() < 0.15) gain('cry', 1, e.x, e.y - K(e.y) * 1.45); } catch (x) {} }; }

  /* ---------- 給裝備 ---------- */
  function give(id, why) { const it = MB.make(id, R.d().lv || 1); if (!it) return null; if (!R.addItem(it)) G.LOOT.push({ x: H.x + 30, y: H.y + 6, t: 0, kind: 'item', it }); G.UI.banner(why || '取得裝備', R.name(it)); return it; }
  DG.give = give;
  (function hkR() { const D = G.DRAGON; if (!D) return setTimeout(hkR, 200); D.reward = k => { const f = F();
      if (k === 'twins' && !f.dr_g1) { f.dr_g1 = 1; give('dr_kakushaku'); give('dr_sagiri'); G.UI.banner('兩片濕透的鱗', '赫灼の火繩、沙霧の濡れ注連'); }
      if (k === 'dragon' && !f.dr_g2) { f.dr_g2 = 1; f.sk_dragon = 1; give('dr_armor'); G.UI.banner('磐守の龍鎧', '外觀「磐守龍鎧」可在 角色 › 職業 換上'); }
      G.SAVE.markDirty(); }; })();

  /* ======================= 光劍陣 ======================= */
  const SW = { list: [], cd: 90, ld: 0 };
  const U = () => { const u = A.get('fx_drgear'); if (u && u.ready) return u; if (!SW.ld) { SW.ld = 1; A.load('fx_drgear').catch(() => { SW.ld = 0; }); } return null; };
  const nSw = () => 3 + Math.min(2, F().dr_sw || 0);
  const quiet = () => G.mode !== 'play' || !SC.def || SC.def.safe || SC.def.town;
  function home(i, n) { const k = K(H.y), dx = (i - (n - 1) / 2) * k * 0.3, bob = Math.sin(G.t * 0.06 + i * 1.3) * k * 0.05; return [H.x - H.face * k * 0.32 + dx, H.y - k * (1.25 + 0.06 * Math.abs(i - (n - 1) / 2)) + bob]; }
  function target(x, y) { let b = null, bd = 1e9; for (const e of G.E) { if (!alive(e)) continue; const d = Math.hypot(e.x - x, (e.y - y) * 1.4); if (d < K(H.y) * 5 && d < bd) { bd = d; b = e; } } return b; }
  function swStep() { const it = ON('dr_armor'); if (!it || quiet()) { SW.list.length = 0; return; } if (!U()) return; const n = nSw();
    while (SW.list.length < n) SW.list.push({ st: 'idle', t: 0 }); SW.list.length = n;
    SW.list.forEach((s, i) => { s.t++; const p = home(i, n);
      if (s.st === 'idle') { s.x = p[0]; s.y = p[1]; }
      else if (s.st === 'fly') { const e = s.e; if (!alive(e)) { s.st = 'back'; s.t = 0; return; } s.k = Math.min(1, s.k + 1 / 12); const tx = e.x, ty = e.y - K(e.y) * 0.45; s.x = s.x0 + (tx - s.x0) * s.k; s.y = s.y0 + (ty - s.y0) * s.k; s.ang = Math.atan2(ty - s.y0, tx - s.x0) - Math.PI / 2;
        if (s.k >= 1) { G.damageOni(e, 0.6 * kOf(it), false, false, { rune: 1 }); s.st = 'hit'; s.t = 0; s.hx = tx; s.hy = ty; } }
      else if (s.st === 'hit') { if (s.t >= 22) { s.st = 'back'; s.t = 0; s.x = s.hx; s.y = s.hy; } }
      else if (s.st === 'back') { s.x += (p[0] - s.x) * 0.25; s.y += (p[1] - s.y) * 0.25; if (Math.hypot(p[0] - s.x, p[1] - s.y) < 4 || s.t > 30) { s.st = 'idle'; s.t = 0; } } });
    if (--SW.cd <= 0) { SW.cd = 120; const s = SW.list.find(q => q.st === 'idle'), e = target(H.x, H.y); if (s && e) { s.st = 'fly'; s.e = e; s.k = 0; s.t = 0; s.x0 = s.x; s.y0 = s.y; } } }
  function swDraw() { if (!SW.list.length) return; const u = U(); if (!u) return; const k = K(H.y), sc = k * 0.8 / 170, c = G.ctx;
    for (const s of SW.list) { if (s.x === undefined) continue; c.save(); c.globalCompositeOperation = 'lighter';
      if (s.st === 'hit') A.draw(u, A.frameAt(u.act.sw_hit, s.t * TK), s.hx, s.hy + 170 * sc * 0.5, sc, false, 1);
      else if (s.st === 'fly') { c.translate(s.x, s.y); c.rotate(s.ang || 0); A.draw(u, A.frameAt(u.act.sw_fly, s.t * TK), 0, 0, sc, false, 1); }
      else A.draw(u, A.frameAt(u.act.sw_idle, G.t * TK + (SW.list.indexOf(s) * 260)), s.x, s.y + 170 * sc, sc, false, 0.9);
      c.restore(); } }

  /* ======================= 巨龍吐息（裝備技） ======================= */
  const BR = { on: null };
  const EM = 43, BT = 180, DT = 36;   /* 聚合 0.72 秒、吐息 3 秒、消散 0.6 秒 */
  function brStart() { const it = ON('dr_armor'); if (!it || !U()) return false; BR.on = { t: 0, f: H.face, k: kOf(it), n: 0 }; H.inv = Math.max(H.inv || 0, EM); G.UI.banner('巨龍吐息', ''); return true; }
  function brGeo(B) { const k = K(H.y), ds = k * 3.0 / 384, ax = H.x - B.f * k * 0.55, ay = H.y - k * 1.05; return { k, ds, ax, ay, mx: ax + B.f * 137 * ds, my: ay + 37 * ds }; }
  function brStep() { const B = BR.on; if (!B) return; if (G.mode !== 'play' || (G.DLG && G.DLG.active())) return; B.t++; const g = brGeo(B);
    if (B.t > EM && B.t <= EM + BT && (B.t - EM) % 22 === 1 && B.n < 8) { B.n++; const L = g.k * 6.5, last = B.n === 8; SC.shake = Math.max(SC.shake || 0, last ? 5 : 2);
      for (const e of G.E) { if (!alive(e)) continue; const dx = (e.x - g.mx) * B.f; if (dx < -g.k * 0.4 || dx > L) continue; if (Math.abs(e.y - H.y) > g.k * (0.6 + 0.12 * Math.max(0, dx) / g.k)) continue; G.damageOni(e, 1.125 * B.k, last, false, { rune: 1 }); } }
    if (B.t >= EM + BT + DT) BR.on = null; }
  function brDraw(layer) { const B = BR.on; if (!B) return; const u = U(); if (!u) return; const g = brGeo(B), c = G.ctx, fl = B.f < 0;
    if (layer === 'g') { let r, ms; if (B.t <= EM) { r = u.act.dr_emerge; ms = B.t * TK; } else if (B.t <= EM + BT) { r = u.act.dr_breath; ms = (B.t - EM) * TK; } else { r = u.act.dr_disperse; ms = (B.t - EM - BT) * TK; }
      c.save(); c.globalCompositeOperation = 'lighter'; A.draw(u, A.frameAt(r, ms), g.ax, g.ay, g.ds, fl, 0.95); c.restore(); }
    else if (B.t > EM && B.t <= EM + BT) { const a = Math.min(1, (B.t - EM) / 6, (EM + BT - B.t) / 8); c.save(); c.globalCompositeOperation = 'lighter'; A.draw(u, A.frameAt(u.act.beam, (B.t - EM) * TK), g.mx, g.my, g.ds, fl, a); c.restore(); } }
  DG.breath = brStart;
  (function regE() { const E = G.ESK; if (!E || !E.L) return setTimeout(regE, 200); if (!E.L.some(q => q.id === 'dr_breath')) E.L.push({ id: 'dr_breath', n: '巨龍吐息', src: '磐守の龍鎧', cd: 30, ok: () => !!ON('dr_armor'), run() { brStart(); } }); })();
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkE, 80); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { BR.on = null; SW.list.length = 0; DUO.off(); return en0.apply(this, arguments); }; })();

  /* ======================= 飾品特效 ======================= */
  let kaCd = 0, saCd = 0, saT = 0, yoT = 0;
  (function hkD() { if (!G.damageOni) return setTimeout(hkD, 80); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (e && e.st !== 'dead' && !e.ally && !(opt && (opt.party || opt.rune))) { const Z = G.DZ;
        const yo = ON('dr_yoinari'); if (yo) { if (yoT > G.t) { yoT = 0; Z.add(0.6 * kOf(yo)); } if (G.HYAKKI && G.HYAKKI.on) Z.add(0.15); }
        const ka = ON('dr_kakushaku'); if (ka && big && G.t >= kaCd && Math.random() < 0.25) { kaCd = G.t + 60; const x = e.x, y = e.y, m = 1.5 * kOf(ka); G.STORY.later(4, () => { efx('fire_burst', x, y, { g: 1 }, 45); for (const q of G.E) if (alive(q) && Math.hypot(q.x - x, (q.y - y) * 1.5) < K(y) * 1.2) G.damageOni(q, m, false, false, { rune: 1 }); }); } }
      return d0.apply(this, arguments); }; })();
  (function hkG() { if (!G.GROW || !G.GROW.taken) return setTimeout(hkG, 80); const t0 = G.GROW.taken; G.GROW.taken = function () { let v = t0.apply(this, arguments);
      const sa = ON('dr_sagiri'); if (sa && v > 0) { if (saT > G.t) v = Math.round(v * 0.7); else if (G.t >= saCd && Math.random() < 0.2) { saCd = G.t + 480; saT = G.t + 180; efx('landing_splash', H.x, H.y, { g: 1 }, 50); G.UI.toast('水幕'); v = Math.round(v * 0.7); } }
      return v; }; })();

  /* ======================= 協戰：滑瓢＆白霙 ======================= */
  const DUO = { list: [], until: 0, cd: 0, chk: 0, ld: 0,
    off() { for (const s of this.list) if (s) { s.st = 'dead'; s.t = 61; s.hp = 0; } this.list = []; this.until = 0; },
    ready() { if (this.ld === 2) return true; if (!this.ld) { this.ld = 1; Promise.all([A.load('n_hk_nurarihyon'), A.load('n_hk_shirami')]).then(() => { this.ld = 2; }, () => { this.ld = 0; }); } return false; },
    go() { const D = G.DRB; if (!D || !D.ally) return; this.off(); const k = K(H.y);
      this.list = [D.ally('n_hk_nurarihyon', '滑瓢', 1.073, { x: H.x - H.face * k * 1.2, y: H.y - 20, seq: ['atk1', 'atk2', 'atk3', 'skill1', 'skill3'], fx: 'cross_cut', atkK: 2.4 }),
        D.ally('n_hk_shirami', '白霙', 0.968, { x: H.x - H.face * k * 1.2, y: H.y + 24, seq: ['atk1', 'atk2', 'atk3', 'skill1', 'skill2'], fx: 'ice_spires', atkK: 2.0 })].filter(Boolean);
      if (!this.list.length) return; this.until = G.t + 1800; this.cd = G.t + 14400; efx('dark_wave', H.x - H.face * k * 1.2, H.y, { g: 1 }, 50); G.UI.banner('百鬼夜行借路', '滑瓢與白霙來助陣'); },
    step() { if (this.list.length && (G.t >= this.until || quiet())) this.off(); if (!F().dr_done || quiet() || this.list.length || G.t < this.cd || (G.DRB && G.DRB.on) || (G.HW && G.HW.sc) || G.HYAKKI && G.HYAKKI.on) return;
      if (++this.chk % 300) return; const k = K(H.y), boss = G.BOSS && G.BOSS.enc && !G.BOSS.enc.done, n = G.E.filter(e => alive(e) && Math.hypot(e.x - H.x, e.y - H.y) < k * 6).length;
      if ((boss || n >= 4) && this.ready() && Math.random() < 0.2) this.go(); } };
  DG.duo = () => { DUO.cd = 0; DUO.ld = 0; DUO.ready(); setTimeout(() => DUO.go(), 600); };

  /* ======================= 每日委託「結界守備」 ======================= */
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function daily() { const f = F(); if (f.hk_daily === today()) return G.DLG.start([say('hk_shirami', '今天的黑霧已經退了。明天再來。')]); const N = SC.def.nodes, L = Math.max(100, R.d().lv || 1);
    G.DLG.start([say('hk_shirami', '浪又開始暗了。……一起守一次吧。')], () => { SC.lock.west = '結界還在被攻擊';
      G.HW.startFight2({ map: SC.id, title: '結界守備', sub: '別讓黑霧碰到朱柱', label: '第', from: [N.beach1, N.beach2, N.beach3], guard: { x: 548, y: 500, r: 120, name: '結界' },
        waves: [{ t: ['fuka_ashigaru', 'fuka_ryoshi', 'fuka_kikori', 'fuka_sohei'], n: 10, lv: 0 }, { t: ['fuka_kaji', 'fuka_sohei', 'kyocho', 'fuka_ashigaru'], n: 12, lv: 1, elite: '妖虎', eliteT: 'yoko_tora', eliteK: 5, eliteSub: '黑霧裡走出一隻大老虎' }],
        onWin: () => { delete SC.lock.west; f.hk_daily = today(); const ex = Math.round(60 * L), gd = Math.round(25 * L); if (R.gainExp) R.gainExp(ex); R.d().gold += gd; gain('scale', 5); gain('cry', 5); gain('wick', 2);
          G.DLG.start([say('hk_shirami', '撐住了。……辛苦了。'), say('hk_chiyomaru', '結界又亮了！')]); G.UI.banner('結界守備', '經驗 +' + ex + '　錢 +' + gd); },
        onFail: () => { delete SC.lock.west; G.DLG.start([say('hk_shirami', '退後。……結界我來補，明天再來也行。')]); } }); }); }

  DG.daily = daily;
  /* ======================= 海邊選單（篇章完成後） ======================= */
  const EXQ = { dr_kakushaku: 12, dr_sagiri: 12, dr_yoinari: 10 };
  DG.menu = {
    fu() { const f = F(), m = drm(), lvl = f.dr_sw || 0, c = 30 * (lvl + 1), C = [];
      if (lvl < 2) C.push({ label: '強化光劍陣（磐鱗片 ' + c + '）', then: [act(() => { if (m.scale < c) return G.UI.toast('磐鱗片不夠（' + m.scale + '／' + c + '）'); m.scale -= c; f.dr_sw = lvl + 1; G.SAVE.markDirty(); G.UI.banner('光劍陣', '光劍 ' + nSw() + ' 把'); })] });
      C.push({ label: '再鍛一件龍鎧（磐鱗片 20、腐化結晶 10）', then: [act(() => { if (m.scale < 20 || m.cry < 10) return G.UI.toast('素材不夠'); m.scale -= 20; m.cry -= 10; G.SAVE.markDirty(); give('dr_armor', '淵音把鱗片敲進了鎧甲'); })] });
      C.push({ label: '先不用', then: [] });
      G.DLG.start([say('hk_fuchine', '那孩子的鱗片……你帶來了嗎？'), say('', '（' + mats() + '）'), { choice: C }]); },
    sh() { G.DLG.start([{ choice: [{ label: '結界守備（每天一次）', then: [act(() => G.STORY.later(4, daily))] }, { label: '先不用', then: [] }] }]); },
    nu() { const f = F(), m = drm(), C = [];
      if (!f.hk_yoi) C.push({ label: '收下「宵鳴」', then: [act(() => { f.hk_yoi = 1; G.SAVE.markDirty(); give('dr_yoinari', '滑瓢的佩飾'); })] });
      for (const id in EXQ) C.push({ label: '百鬼燈芯 ' + EXQ[id] + ' 換「' + GEAR[id][0] + '」', then: [act(() => { if (m.wick < EXQ[id]) return G.UI.toast('百鬼燈芯不夠（' + m.wick + '／' + EXQ[id] + '）'); m.wick -= EXQ[id]; G.SAVE.markDirty(); give(id, '百鬼燈芯換來的'); })] });
      C.push({ label: '先不用', then: [] });
      G.DLG.start([say('hk_nurarihyon', f.hk_yoi ? '燈芯攢夠了？……行列裡還有幾件好東西。' : '這個給你。……宵鳴的月鍔，缺的那一角，是你們補上的。'), say('', '（' + mats() + '）'), { choice: C }]); } };

  /* ======================= 掛勾：每格、繪製 ======================= */
  (function hkS() { if (!G.STORY || !G.STORY.step) return setTimeout(hkS, 80); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0();
      try { const a = H.act; if (a && (a.kind === 'dodge' || a.kind === 'dash') && !a._yo) { a._yo = 1; if (ON('dr_yoinari')) yoT = G.t + 60; }
        if (G.mode === 'play' && !(G.DLG && G.DLG.active())) { swStep(); brStep(); DUO.step(); } } catch (x) { console.warn('drgear', x); } }; })();
  (function hkL() { if (!G.drawLoot || !G.drawFx) return setTimeout(hkL, 80); const dl0 = G.drawLoot; G.drawLoot = function () { const r = dl0.apply(this, arguments); try { brDraw('g'); } catch (x) {} return r; };
    const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); try { brDraw('o'); swDraw(); } catch (x) {} return r; }; })();

  /* ---------- 測試 ---------- */
  DG.test = k => { if (k === 'all') { for (const id in GEAR) give(id, '測試'); F().sk_dragon = 1; } else if (k === 'mats') { const m = drm(); m.scale += 100; m.cry += 50; m.wick += 50; } G.SAVE.markDirty(); };
})();
