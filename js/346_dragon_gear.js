/* ==========================================================================
 * 檔案    : js/346_dragon_gear.js
 * 版本    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.797.0  (2026-12-18)　滑瓢＆白霙協戰：頭目戰必來、35%、冷卻 90 秒；百鬼借路／雪華／斷影
 * 舊版    : r3.747.0  (2026-12-14)　新增：守護之龍篇的裝備、素材、外觀、協戰、每日委託；吐息改粒子流（長 10、寬 2.5→5 身高）；光劍蓄勢／弧線拖光／刺穿折返／齊射
 * 說明    : 一、專屬裝備（比照名物：固定名稱、固定詞條＋2 條 Lv3 靈紋；不進一般名物隨機池）
 *               ・磐守の龍鎧（身）：光劍陣（常駐）＋裝備技「巨龍吐息」。擊敗腐化巨龍取得（同時解鎖外觀「磐守龍鎧」）。
 *               ・赫灼の火繩／沙霧の濡れ注連（護符）：通道決戰後取得。宵鳴（護符）：百鬼夜行之後，找滑瓢拿。
 *           二、光劍陣：背後繞圈的 3 把光劍（磐鱗片強化到 4、5 把），每 2 秒一把：蓄勢 → 弧線飛出拖光 → 刺穿 60% → 折返；每 4 輪齊射（從天上插下，光柱＋地裂，每把 100%）。
 *               圖＝fx_drgear 圖集（sw_idle／sw_fly／sw_hit）。安全區不出現。
 *           三、巨龍吐息（30 秒）：身後浮現金色粒子龍影（聚合 0.72 秒）→ 金光粒子流 3 秒共 8 段，每段 112.5%（總計 900%）→ 消散。
 *               範圍＝嘴前方 10 身高、寬 2.5→5 身高（越遠越寬）；龍影跟著主角走，方向固定在出手時。龍影＝dr_emerge／dr_breath／dr_disperse；吐息＝ELFX 寬帶粒子（dr_band_holy）。
 *           四、素材（存 rpg.drm）：磐鱗片（龍身地圖的腐化妖怪 25%）、腐化結晶（腐化人形 15%，篇章完成後各地也會掉）、百鬼燈芯（世界事件百鬼夜行通關 +3、結界守備 +2）。
 *               用途：淵音＝強化光劍陣／再鍛龍鎧；滑瓢＝百鬼燈芯換飾品。
 *           五、協戰「滑瓢＆白霙」（r3.797.0 改）：頭目戰一定來、附近 4 隻以上敵人 35%，冷卻 90 秒；每 6 秒輪流放招（百鬼借路／雪華），頭目大招打斷一次（斷影）。原：20%、冷卻 4 分鐘 秒（冷卻 4 分鐘）。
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
  const ON = id => (MB.ON() || {})[id], kOf = it => (1 + Math.min(100, it.lv || 1) / 200) * (1 + ((it.rk || 1) - 1) * 0.5);   /* r3.832.0：同 100（名物強度） */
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
    S.IDS.dragon = { n: '磐守龍鎧', key: 'sk_dragon', fac: '太刀', bust: 'bust_soma_dragon', desc: '岩灰的龍鱗鎧、龍角岩冠。', how: '擊敗腐化巨龍', lock: () => !!F().sk_dragon || cheat() }; })();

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
      if (k === 'dragon' && !f.dr_g2) { f.dr_g2 = 1; f.sk_dragon = 1; give('dr_armor'); G.UI.banner('磐守の龍鎧', '獲得外觀「磐守龍鎧」'); }
      G.SAVE.markDirty(); }; })();

  /* ======================= 光劍陣 ======================= */
  /* 待機：背後繞圈慢轉、刀尖偶爾閃光。出手：往後拉蓄勢＋刀尖閃 → 弧線高速飛出、拖金色光粒子 → 刺穿目標再折返。命中：金光碎裂＋頓幀。
   * 每 4 輪「齊射」：全部升空，依序從天上插進敵群，落點光柱＋地裂，每把 100%。 */
  const SW = { list: [], cd: 90, ld: 0, n: 0, vol: null };
  const U = () => { const u = A.get('fx_drgear'); if (u && u.ready) return u; if (!SW.ld) { SW.ld = 1; A.load('fx_drgear').catch(() => { SW.ld = 0; }); } return null; };
  const nSw = () => 3 + Math.min(2, F().dr_sw || 0);
  const quiet = () => G.mode !== 'play' || !SC.def || SC.def.safe || SC.def.town;
  const go = (n, x, y, o, life) => { try { G.YSK.ELFX.go(H, n, x, y, Object.assign({ g: 1 }, o || {}), life || 40); } catch (x) {} };
  function home(i, n) { const k = K(H.y), a = i / n * Math.PI * 2 + G.t * 0.025, cx = H.x - H.face * k * 0.35, cy = H.y - k * 1.3; return [cx + Math.cos(a) * k * 0.55, cy + Math.sin(a) * k * 0.2, Math.sin(a)]; }
  function target(x, y, not) { let b = null, bd = 1e9; for (const e of G.E) { if (!alive(e) || (not && not.includes(e))) continue; const d = Math.hypot(e.x - x, (e.y - y) * 1.4); if (d < K(H.y) * 5 && d < bd) { bd = d; b = e; } } return b; }
  const bez = (a, c, b, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * c + t * t * b;
  function hitFx(x, y, big) { go('holy_burst', x, y, {}, 30); G.hitstop = Math.max(G.hitstop || 0, big ? 4 : 2); SC.shake = Math.max(SC.shake || 0, big ? 4 : 2); }
  function swStep() { const it = ON('dr_armor'); if (!it || quiet()) { SW.list.length = 0; SW.vol = null; return; } if (!U()) return; const n = nSw(), k = K(H.y), m = kOf(it);
    while (SW.list.length < n) SW.list.push({ st: 'idle', t: 0 }); SW.list.length = n;
    SW.list.forEach((s, i) => { s.t++; const p = home(i, n);
      if (s.st === 'idle') { s.x = p[0]; s.y = p[1]; s.ang = 0; s.z = p[2]; if (Math.random() < 0.006) go('holy_glint', s.x, s.y + k * 0.42, { g: 0 }, 20); }
      else if (s.st === 'wind') { const f = s.t / 9; s.x = s.x0 - s.dx * 0.35 * k * f; s.y = s.y0 - 0.25 * k * f; if (s.t === 4) go('holy_glint', s.x, s.y + k * 0.42, {}, 20); if (s.t >= 9) { s.st = 'fly'; s.t = 0; s.x0 = s.x; s.y0 = s.y; } }
      else if (s.st === 'fly') { const e = s.e; if (alive(e)) { s.tx = e.x; s.ty = e.y - K(e.y) * 0.45; } const q = Math.min(1, s.t / 10), cx = (s.x0 + s.tx) / 2, cy = Math.min(s.y0, s.ty) - k * 1.1, ox = s.x, oy = s.y;
        s.x = bez(s.x0, cx, s.tx, q); s.y = bez(s.y0, cy, s.ty, q); s.ang = Math.atan2(s.y - oy, s.x - ox) - Math.PI / 2; go('holy_trail', s.x, s.y, {}, 12);
        if (q >= 1) { if (alive(e)) G.damageOni(e, 0.6 * m, false, false, { rune: 1 }); hitFx(s.tx, s.ty + K(s.ty) * 0.45); s.st = 'pierce'; s.t = 0; s.vx = s.x - ox; s.vy = s.y - oy; } }
      else if (s.st === 'pierce') { s.x += s.vx * 0.6; s.y += s.vy * 0.6; s.vx *= 0.8; s.vy *= 0.8; if (s.t >= 8) { s.st = 'back'; s.t = 0; } }
      else if (s.st === 'back') { const ox = s.x, oy = s.y; s.x += (p[0] - s.x) * 0.2; s.y += (p[1] - s.y) * 0.2; s.ang = s.ang * 0.8; if (s.t % 2) go('holy_trail', s.x, s.y, {}, 10); if (Math.hypot(p[0] - s.x, p[1] - s.y) < 5 || s.t > 30) { s.st = 'idle'; s.t = 0; } }
      else if (s.st === 'rise') { s.x += (s.vx0 - s.x) * 0.15; s.y += (s.vy0 - s.y) * 0.15; s.ang = Math.PI; if (s.t % 3 === 0) go('holy_trail', s.x, s.y, {}, 10); }
      else if (s.st === 'drop') { const q = Math.min(1, s.t / 6); const hy = s.ty - K(s.ty) * 0.75; s.x = s.dx0 + (s.tx - s.dx0) * q; s.y = s.dy0 + (hy - s.dy0) * q; s.ang = 0; go('holy_trail', s.x, s.y - k * 0.3, {}, 10);
        if (q >= 1) { const kk = K(s.ty); go('holy_strike', s.tx, s.ty, {}, 30); go('stone_crack', s.tx, s.ty, {}, 40); hitFx(s.tx, s.ty, 1); for (const e of G.E) if (alive(e) && Math.hypot(e.x - s.tx, (e.y - s.ty) * 1.5) < kk * 0.9) G.damageOni(e, 1.0 * m, true, false, { rune: 1 }); s.st = 'stuck'; s.t = 0; s.x = s.tx; s.y = s.ty - kk * 0.75; } }
      else if (s.st === 'stuck') { if (s.t >= 26) { s.st = 'back'; s.t = 0; } } });
    const V = SW.vol; if (V) { V.t++; for (let i = 0; i < SW.list.length; i++) { const s = SW.list[i]; if (s.st === 'rise' && V.t >= 14 + i * 6) { const e = V.tg[i % V.tg.length]; s.tx = alive(e) ? e.x + (Math.random() - 0.5) * K(e.y) * 0.4 : s.x; s.ty = alive(e) ? e.y : H.y; s.dx0 = s.tx; s.dy0 = s.ty - K(s.ty) * 3; s.x = s.dx0; s.y = s.dy0; s.st = 'drop'; s.t = 0; } } if (V.t > 14 + SW.list.length * 6 + 10) SW.vol = null; return; }
    if (--SW.cd > 0) return; SW.cd = 120; const e = target(H.x, H.y); if (!e) return; SW.n++;
    if (SW.n % 4 === 0 && SW.list.every(s => s.st === 'idle')) { const tg = []; for (let i = 0; i < SW.list.length; i++) { const t = target(H.x, H.y, tg); if (t) tg.push(t); } if (!tg.length) tg.push(e);
      SW.vol = { t: 0, tg }; SW.list.forEach((s, i) => { s.st = 'rise'; s.t = 0; s.vx0 = H.x + (i - (SW.list.length - 1) / 2) * k * 0.5; s.vy0 = H.y - k * 2.6; }); go('holy_glint', H.x, H.y - k * 2.6, {}, 30); return; }
    const s = SW.list.find(q => q.st === 'idle'); if (!s) return; s.st = 'wind'; s.t = 0; s.e = e; s.x0 = s.x; s.y0 = s.y; s.dx = Math.sign(e.x - H.x) || H.face; }
  function swDraw() { if (!SW.list.length) return; const u = U(); if (!u) return; const k = K(H.y), sc = k * 0.85 / 170, c = G.ctx, L = 170 * sc;
    for (const s of SW.list) { if (s.x === undefined) continue; c.save(); c.globalCompositeOperation = 'lighter';
      const r = s.st === 'idle' || s.st === 'stuck' ? u.act.sw_idle : s.st === 'wind' ? u.act.sw_idle : u.act.sw_fly, ms = s.st === 'idle' ? G.t * TK + SW.list.indexOf(s) * 260 : s.t * TK;
      c.translate(s.x, s.y + L * 0.5); c.rotate(s.ang || 0); A.draw(u, A.frameAt(r, ms), 0, L * 0.5, sc, false, s.st === 'idle' ? 0.8 + 0.15 * (s.z || 0) : 1); c.restore();
      if (s.st === 'stuck' && s.t < 18) { c.save(); c.globalCompositeOperation = 'lighter'; A.draw(u, A.frameAt(u.act.sw_hit, s.t * TK), s.tx, s.ty, sc * 1.3, false, 1); c.restore(); } } }

  /* ======================= 巨龍吐息（裝備技） ======================= */
  /* 金色粒子龍影（交接圖）在身後聚合 → 嘴前噴出金光粒子流：長 10 身高、寬 2.5→5 身高（越遠越寬）、3 秒 8 段共 900% → 消散 */
  const BR = { on: null };
  const EM = 43, BT = 180, DT = 36, BL = 10, BW0 = 2.5, BW1 = 5;
  function brStart() { const it = ON('dr_armor'); if (!it || !U()) return false; BR.on = { t: 0, f: H.face, k: kOf(it), n: 0 }; H.inv = Math.max(H.inv || 0, EM); G.UI.banner('巨龍吐息', ''); return true; }
  function brGeo(B) { const k = K(H.y), ds = k * 3.4 / 384, ax = H.x - B.f * k * 0.6, ay = H.y - k * 1.15; return { k, ds, ax, ay, mx: ax + B.f * 137 * ds, my: ay + 37 * ds }; }
  function brStep() { const B = BR.on; if (!B) return; if (G.mode !== 'play' || (G.DLG && G.DLG.active())) return; B.t++; const g = brGeo(B);
    if (B.t === EM + 1) { SC.shake = Math.max(SC.shake || 0, 5); go('dr_band_holy', g.mx, H.y, { f: B.f, L: BL, W0: BW0, W1: BW1, my: g.my, adv: 14 }, BT); }
    if (B.t > EM && B.t <= EM + BT && (B.t - EM) % 22 === 1 && B.n < 8) { B.n++; const L = g.k * BL, last = B.n === 8; SC.shake = Math.max(SC.shake || 0, last ? 6 : 2); let fx = 0;
      for (const e of G.E) { if (!alive(e)) continue; const dx = (e.x - g.mx) * B.f; if (dx < -g.k * 0.5 || dx > L) continue; const q = Math.max(0, dx) / L; if (Math.abs(e.y - H.y) > g.k * 0.5 * (BW0 + (BW1 - BW0) * q)) continue;
        G.damageOni(e, 1.125 * B.k, last, false, { rune: 1 }); if (fx++ < 4) go('holy_burst', e.x, e.y, {}, 25); } }
    if (B.t >= EM + BT + DT) BR.on = null; }
  function brDraw() { const B = BR.on; if (!B) return; const u = U(); if (!u) return; const g = brGeo(B), c = G.ctx, fl = B.f < 0; let r, ms;
    if (B.t <= EM) { r = u.act.dr_emerge; ms = B.t * TK; } else if (B.t <= EM + BT) { r = u.act.dr_breath; ms = (B.t - EM) * TK; } else { r = u.act.dr_disperse; ms = (B.t - EM - BT) * TK; }
    c.save(); c.globalCompositeOperation = 'lighter'; A.draw(u, A.frameAt(r, ms), g.ax, g.ay, g.ds, fl, 0.95); c.restore(); }
  DG.breath = brStart; DG._sw = SW;   /* 測試用 */
  (function regE() { const E = G.ESK; if (!E || !E.L) return setTimeout(regE, 200); if (!E.L.some(q => q.id === 'dr_breath')) E.L.push({ id: 'dr_breath', n: '巨龍吐息', src: '磐守の龍鎧', cd: 30, ok: () => !!ON('dr_armor'), pw: () => { const it = ON('dr_armor'); return it ? kOf(it) : 1; }, run() { brStart(); } }); })();
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkE, 80); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { BR.on = null; SW.list.length = 0; SW.vol = null; DUO.off(); return en0.apply(this, arguments); }; })();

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
      if (!this.list.length) return; this.until = G.t + 1800; this.cd = G.t + 5400; this.sk = G.t + 90; this.nx = 0; this.cut = 0; efx('dark_wave', H.x - H.face * k * 1.2, H.y, { g: 1 }, 50); G.UI.banner('百鬼夜行借路', '滑瓢與白霙來助陣');
      const f = F(); if (!f.dr_duoTip) { f.dr_duoTip = 1; G.SAVE.markDirty(); G.STORY.later(150, () => G.UI.toast('滑瓢「百鬼借路」：聚怪、打斷大招　白霙「雪華」：凍住敵人、全隊冰盾')); } },
    /* r3.797.0：兩人的招式（每 6 秒輪流）——滑瓢「百鬼借路」：整群拖到他面前＋重擊，頭目放大招時打斷一次；白霙「雪華」：冰柱環＋凍住 3 秒（頭目 1 秒）＋全隊冰盾 */
    nu(n) { const k = K(n.y), fx = n.x + (n.face || H.face) * k * 1.4, fy = n.y, L = G.E.filter(e => alive(e) && Math.hypot(e.x - fx, (e.y - fy) * 1.4) < k * 6);
      G.UI.banner('滑瓢　百鬼借路', '「行列要過了。……讓個路吧。」'); efx('dark_wave', n.x, n.y, { g: 1 }, 60); efx('inward_vortex', fx, fy, {}, 55);
      for (let i = 0; i < 6; i++) G.STORY.later(i * 3, () => efx('bat_swarm', fx + (Math.random() - 0.5) * k * 3, fy - k * (0.3 + Math.random() * 0.6), {}, 40));
      for (const e of L) { e._pull = { x: fx + (Math.random() - 0.5) * k * 0.8, y: fy + (Math.random() - 0.5) * k * 0.4, t: 18 }; }
      G.STORY.later(20, () => { if (G.SC) G.SC.shake = Math.max(G.SC.shake || 0, 7); efx('cross_cut', fx, fy - k * 0.4, {}, 40); efx('blood_burst', fx, fy - k * 0.3, {}, 45);
        for (const e of L) if (alive(e)) { G.damageOni(e, e.boss || e.bb ? 3 : 4.5, true, false, { rune: 1 }); e.stun = Math.max(e.stun || 0, e.boss || e.bb ? 0 : 40); } }); },
    yu(n) { const k = K(n.y), L = G.E.filter(e => alive(e) && Math.hypot(e.x - H.x, (e.y - H.y) * 1.4) < k * 6);
      G.UI.banner('白霙　雪華', '「……別動。凍著，比較不痛。」'); efx('frost_breath', n.x, n.y - k * 0.4, {}, 50);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; G.STORY.later(i * 2, () => efx('ice_spires', H.x + Math.cos(a) * k * 2.2, H.y + Math.sin(a) * k * 0.9, { g: 1 }, 48)); }
      G.STORY.later(16, () => { for (const e of L) if (alive(e)) { const s = e.st2 = e.st2 || {}, b = e.boss || e.bb; G.damageOni(e, b ? 2 : 3, true, false, { rune: 1 }); s.fr = 0; s.frz = Math.max(s.frz || 0, b ? 60 : 180); s.frzCd = G.t + 360; }
        const GR = G.GROW; if (GR && GR.st) GR.st.shield = Math.max(GR.st.shield || 0, Math.round(H.hpMax * 0.2)); efx('protective_ward', H.x, H.y, { g: 1 }, 60); G.UI.toast('冰盾：擋下最大生命 20% 的傷害'); }); },
    /* 頭目放大招（有預警範圍）→ 滑瓢從影子裡一刀斬斷，每次現身限一次 */
    cutBoss() { const B = G.BOSS, enc = B && B.enc; if (this.cut || !enc || enc.done) return; const nu = this.list[0]; if (!nu || nu.st === 'dead') return;
      const e = enc.units.find(u => u && u.st !== 'dead' && u.mv && (u.mv._big || (B.zones && B.zones.length) || (B.tg && B.tg.length))); if (!e || (e.mv.t || 0) < 8) return; this.cut = 1;
      const k = K(e.y); nu.x = e.x - (e.face || 1) * k * 0.9; nu.y = e.y + 4; efx('dark_wave', nu.x, nu.y, { g: 1 }, 40); G.STORY.later(6, () => { efx('cross_cut', e.x, e.y - k * 0.6, {}, 40); efx('blade_dance', e.x, e.y - k * 0.5, {}, 45); if (G.SC) G.SC.shake = 10; });
      e.mv = null; e.st = 'hurt'; e.t = 0; e.stun = Math.max(e.stun || 0, 90); B.zones.length = 0; B.tg.length = 0; G.damageOni(e, 4, true, true, { rune: 1 });
      G.UI.banner('滑瓢　斷影', '「那一招——借我收下了。」'); },
    step() { if (this.list.length && (G.t >= this.until || quiet())) this.off();
      if (this.list.length) { for (const e of G.E) { const p = e._pull; if (!p) continue; if (!alive(e) || --p.t <= 0) { e._pull = null; continue; } e.x += (p.x - e.x) * 0.22; e.y += (p.y - e.y) * 0.22; }
        try { this.cutBoss(); } catch (x) {} if (G.t >= this.sk) { const nu = this.list[0], yu = this.list[1], i = this.nx++ % 2, n = i ? yu : nu; this.sk = G.t + 360; if (n && n.st !== 'dead') try { i ? this.yu(n) : this.nu(n); } catch (x) { console.warn('duo sk', x); } } return; }
      if (!F().dr_done || quiet() || (G.DRB && G.DRB.on) || (G.HW && G.HW.sc) || G.HYAKKI && G.HYAKKI.on) return;
      if (++this.chk % 60) return; const k = K(H.y), enc = G.BOSS && G.BOSS.enc, boss = enc && !enc.done && !enc.ally, n = G.E.filter(e => alive(e) && Math.hypot(e.x - H.x, e.y - H.y) < k * 6).length;
      if (!this.ready()) return; if (boss && this.lastEnc !== enc) { this.lastEnc = enc; this.go(); return; }   /* 頭目戰一定來（不看冷卻） */
      if (G.t < this.cd) return; if (n >= 4 && Math.random() < 0.35) this.go(); } };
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
    sh() { G.DLG.start([{ choice: [{ label: '結界守備', then: [act(() => G.STORY.later(4, daily))] }, { label: '先不用', then: [] }] }]); },
    nu() { const f = F(), m = drm(), C = [];
      if (!f.hk_yoi) C.push({ label: '收下「宵鳴」', then: [act(() => { f.hk_yoi = 1; G.SAVE.markDirty(); give('dr_yoinari', '滑瓢的佩飾'); })] });
      for (const id in EXQ) C.push({ label: '百鬼燈芯 ' + EXQ[id] + ' 換「' + GEAR[id][0] + '」', then: [act(() => { if (m.wick < EXQ[id]) return G.UI.toast('百鬼燈芯不夠（' + m.wick + '／' + EXQ[id] + '）'); m.wick -= EXQ[id]; G.SAVE.markDirty(); give(id, '百鬼燈芯換來的'); })] });
      C.push({ label: '先不用', then: [] });
      G.DLG.start([say('hk_nurarihyon', f.hk_yoi ? '燈芯攢夠了？……行列裡還有幾件好東西。' : '這個給你。……宵鳴的月鍔，缺的那一角，是你們補上的。'), say('', '（' + mats() + '）'), { choice: C }]); } };

  /* ======================= 掛勾：每格、繪製 ======================= */
  (function hkS() { if (!G.STORY || !G.STORY.step) return setTimeout(hkS, 80); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0();
      try { const a = H.act; if (a && (a.kind === 'dodge' || a.kind === 'dash') && !a._yo) { a._yo = 1; if (ON('dr_yoinari')) yoT = G.t + 60; }
        if (G.mode === 'play' && !(G.DLG && G.DLG.active())) { swStep(); brStep(); DUO.step(); } } catch (x) { console.warn('drgear', x); } }; })();
  (function hkL() { if (!G.drawLoot || !G.drawFx) return setTimeout(hkL, 80); const dl0 = G.drawLoot; G.drawLoot = function () { const r = dl0.apply(this, arguments); try { brDraw(); } catch (x) {} return r; };
    const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); try { swDraw(); } catch (x) {} return r; }; })();

  /* ---------- 測試 ---------- */
  DG.test = k => { if (k === 'all') { for (const id in GEAR) give(id, '測試'); F().sk_dragon = 1; } else if (k === 'mats') { const m = drm(); m.scale += 100; m.cry += 50; m.wick += 50; } G.SAVE.markDirty(); };
})();
