/* ==========================================================================
 * 檔案    : js/364_foe_poise.js
 * 版本    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.814.0  (2026-12-20)　天下爭霸 F 期（情報、結局、經濟平衡、援兵、交涉、對話場景、城內生活）；UI 檢查工具與按鈕固定寬；終章頭目戰對話不再重播；守護之龍進圖位置；盟友移速／出手頻率、頭目精英擊退震飛夥伴盟友；本體對話選項固定寬、掉落名牌不重疊；常駐人物對話範圍
 * 舊版    : r3.812.0  (2026-12-19)　終章：等名額繞圈、包抄、遠程放箭都改看目前目標（盟友），不再一律衝主角；精英震開：夥伴、盟友貼身也觸發，範圍內一起震飛
 * 舊版    : r3.807.0  (2026-12-18)　新增：一般怪／精英的霸體、閃避、震開（頭目機制縮小版）
 * 說明    : 一、精英韌性（霸體）
 *              ・韌性 16 點（困難以上 ×1.3；天命破陣 10 級 ×0.7）；普攻扣 1、重擊 2.5、技能 2.5×倍率（上限 2 倍）、夥伴／盟友 0.5。
 *              ・韌性還在：任何攻擊都打不出硬直（擊退 ×0.3），暈眩時間減半；身上金色輪廓。
 *              ・韌性歸零＝破韌：倒地 1.5 秒＋破綻 3 秒（受傷 +30%），甲片碎裂；之後韌性回滿。3 秒沒被打，每秒回 20%。
 *           二、一般怪霸體
 *              ・重甲、巨體、突擊類：起手後（出招中）重擊也打不斷。
 *              ・群聚、雜兵以外的類別：2 秒內被打 3 下 → 接下來 1 秒不硬直（頂刀）。
 *           三、閃避
 *              ・精英：連續被打 4 下（間隔 1 秒內）就脫身（側閃或後跳，0.3 秒打不到），冷卻 5 秒；破韌／暈眩中不會。
 *              ・突擊類一般怪：主角在面前出手時 8% 後跳（冷卻 6 秒）。
 *           四、震開
 *              ・精英：貼身 2 秒，或 2 秒內被打 6 下 → 紅光預兆 0.4 秒（不會被打斷）→ 震開主角＋0.5 倍攻擊傷害；冷卻 8 秒（困難以上 6 秒）。
 *              ・重甲、巨體類一般怪：貼身 2 秒觸發，冷卻 12 秒（困難以上 10 秒）。天命破陣 10 級：冷卻 ×1.3。
 *           五、不套用：頭目、頭目戰小兵、合戰建物／士兵、訓練假人、劍豪／道場（kg_／dj_）、召喚物、盟友。
 * 依賴    : 03_actors（damageOni／oniStep／drawOni／hurtHero）、131_foes（e._fc 類別、e.db 易傷）、139_foeai（knockHero）、
 *           26_boss（stompFx）、324_stfx2（armorPop）、353_elite_ai（ELITEAI.go 閃避位移）、12_anim（white 剪影）。
 * ========================================================================== */
'use strict';
(function () {
  const H = G.H, SC = G.SC, A = G.ANIM, HH = () => G.HERO_H, K = y => HH() * SC.depth(y);
  const di = () => (G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1), fate = id => (G.PEAK && G.PEAK.fl ? G.PEAK.fl(id) : 0), brk = () => (fate('breaker') >= 10 ? 0.7 : 1);
  const OKF = e => !!(e && !e.boss && !e.bb && !e.ally && !e.train && !e.kz && !e.hwObj && !e._summ && !e._rg && e.st !== 'dead' && e.hp > 0 && !/^(kg_|dj_)/.test(e.type || ''));
  const ARMC = c => c === 'armor' || c === 'giant' || c === 'assault', TOPC = c => !!c && c !== 'swarm' && c !== 'grunt', PUSHC = c => c === 'armor' || c === 'giant';
  const dist = e => Math.hypot(H.x - e.x, (H.y - e.y) * 1.6);
  const pop = (e, v, col) => G.NUMS.push({ x: e.x, y: e.y - K(e.y) * (e.ratio || 1) - 18, v, t: 0, col });
  const ST = { brk: 0, esc: 0, back: 0, push: 0, sa: 0, bk: 0 };   /* 測試統計 */
  const elx = (n, x, y, life, face) => { try { G.YSK.ELFX.go({ x, y, face: face || 1 }, n, x, y, { g: 1 }, life || 26); } catch (_) {} };   /* 同 353 */

  /* ---------- 一、精英韌性 ---------- */
  function ptInit(e) { if (e._pqm) return; e._pqm = Math.round(16 * (di() >= 2 ? 1.3 : 1) * brk() * 10) / 10; e._pq = e._pqm; e._pqHit = 0; }
  const intact = e => e.elite && e._pqm > 0 && !(e._pbT > G.t);
  function hitVal(big, mult, opt) { if (opt && (opt.party || opt.mg)) return 0.5; const a = H.act; if (a && (a.kind === 'skill' || a.kind === 'ult')) return 2.5 * Math.min(2, Math.max(0.5, mult || 1)); return big ? 2.5 : 1; }
  function breakPt(e) { ST.brk++; e._pbT = G.t + 90; e.stun = Math.max(e.stun || 0, 90); e._psn = e.stun; e._ccRaw = 1; e.st = 'hurt'; e.t = 0; e._pushT = 0; e._pm = null;
    e.db = e.db || {}; e.db.vuln = Math.max(e.db.vuln || 0, 30); e.db.vulnT = Math.max(e.db.vulnT || 0, 180); e._pq = e._pqm;
    pop(e, '破韌', '#ffd36a'); if (G.STFX2 && G.STFX2.armorPop) try { G.STFX2.armorPop(e, false); } catch (_) {} SC.shake = Math.max(SC.shake || 0, 4); G.hitstop = Math.max(G.hitstop || 0, 4); }

  /* ---------- 受擊：霸體、頂刀、連擊計數 ---------- */
  const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (!OKF(e)) return d0.apply(this, arguments);
    const st0 = e.st, t0 = e.t, mv0 = e.mv, r = d0.apply(this, arguments);
    try { if (e.st === 'dead' || e.hp <= 0) return r; const c = e._fc, t = G.t, hero = !(opt && (opt.party || opt.mg));
      e._hq = (e._hq || []).filter(x => t - x < 120); e._hq.push(t); if (hero) { e._chain = t - (e._chLast || -999) < 60 ? (e._chain || 0) + 1 : 1; e._chLast = t; }
      let keep = false;
      if (e.elite) { ptInit(e); if (!(e._pbT > t)) { e._pq -= hitVal(big, mult, opt); e._pqHit = t; if (e._pq <= 0) breakPt(e); else keep = true; } }
      else { if (ARMC(c) && st0 === 'atk') keep = true; if (TOPC(c)) { if (e._saT > t) keep = true; else if (e._hq.length >= 3) { e._saT = t + 60; e._hq = []; keep = true; ST.sa++; } } }
      if (e._pushT > t) keep = true;   /* 震開預兆中不會被打斷 */
      if (keep && e.st === 'hurt' && st0 !== 'hurt') { e.st = st0; e.t = t0; e.mv = mv0; if (e.kb) e.kb *= 0.3; }
      if (e.elite && hero && e._chain >= 4 && !(e._escT > t) && !(e._pbT > t) && !(e.stun > 0) && !(e._pushT > t)) escape(e);
    } catch (x) { ST.err = String(x && x.stack || x).slice(0, 300); }
    return r; };

  /* ---------- 二、閃避位移 ---------- */
  function move(e, tx, ty, n) { if (!SC.walkable(tx, ty)) { if (SC.walkable(tx, e.y)) ty = e.y; else return false; } e._pm = { x0: e.x, y0: e.y, tx, ty, n, i: 0 }; e.st = 'walk'; e.t = 0; e._ivT = G.t + Math.min(n, 18); e.flash = 6; return true; }
  function escape(e) { const k = K(e.y), f = Math.sign(e.x - H.x) || 1, side = Math.random() < 0.5;
    const tx = side ? e.x + f * k * 0.4 : e.x + f * k * 1.5, ty = side ? e.y + (Math.random() < 0.5 ? -1 : 1) * k * 0.6 : e.y;
    if (move(e, tx, ty, side ? 10 : 12)) { e._escT = G.t + 300; e._chain = 0; ST.esc++; elx('drop_dust', e.x, e.y, 24, e.face); } }
  let lastAct = null;
  function swing() { const a = H.act; if (!a || a === lastAct) return; lastAct = a; if (!/^(atk|skill|ult)$/.test(a.kind)) return;
    for (const e of G.E) { if (!OKF(e) || e.elite || e._fc !== 'assault' || e._pm || e.stun > 0 || e.st === 'atk' || (e._bkT || 0) > G.t) continue;
      const k = K(e.y), dx = e.x - H.x; if (Math.sign(dx) !== (H.face || 1) || Math.abs(dx) > k * 2 || Math.abs(e.y - H.y) > k * 0.6) continue;
      if (Math.random() >= 0.08 * brk()) continue; e._bkT = G.t + 360; if (move(e, e.x + (Math.sign(dx) || 1) * k * 1.2, e.y, 12)) ST.back++; } }

  /* ---------- 三、震開 ---------- */
  function pushCd(e) { const hard = di() >= 2; return Math.round((e.elite ? (hard ? 360 : 480) : (hard ? 600 : 720)) / brk()); }
  function pushTick(e) { const t = G.t, c = e._fc; if (!(e.elite || PUSHC(c))) return;
    if (e._pushT) { if (t < e._pushT) return; e._pushT = 0; doPush(e); return; }
    if ((e._puCd || 0) > t || e.stun > 0 || e._pm || (e._pbT > t)) { e._ct = 0; return; }
    const rr = (G.bodyX ? G.bodyX(e) : 0) + K(e.y) * 0.9, near = dist(e) < rr || allies().some(o => Math.hypot(o.x - e.x, (o.y - e.y) * 1.6) < rr);   /* 夥伴、盟友貼身也算 */ e._ct = near ? (e._ct || 0) + 1 : Math.max(0, (e._ct || 0) - 2);
    const many = e.elite && (e._hq || []).filter(x => t - x < 120).length >= 6;
    if (e._ct >= 120 || many) { e._pushT = t + 24; e._ct = 0; e._hq = []; e.st = 'walk'; e.t = 0; e.face = Math.sign(H.x - e.x) || e.face; } }
  function doPush(e) { const k = K(e.y), R = (G.bodyX ? G.bodyX(e) : 0) + k * 1.6; e._puCd = G.t + pushCd(e); ST.push++;
    const B = G.BOSS; try { if (!(B && B.stompFx && B.stompFx(e.x, e.y, R))) elx('rush_dust', e.x, e.y, 30, e.face); } catch (_) {}
    SC.shake = Math.max(SC.shake || 0, 7);
    if (dist(e) < R) { const hit = G.hurtHero(e.atk * 0.5, e.x); if (hit !== false && G.knockHero) G.knockHero(e.x, e.y, 2.4); }
    for (const o of allies()) { if (Math.hypot(o.x - e.x, (o.y - e.y) * 1.6) >= R) continue; if (G.MALLY && G.MALLY.list.includes(o)) G.MALLY.hurt(o, e.atk * 0.25); else if (G.PARTY && G.PARTY.hurt) G.PARTY.hurt(o, e.atk * 0.5, e.x, e); if (G.knockAlly) { o._kbG = 0; G.knockAlly(o, e.x, e.y, 2.4, 0.5); } } }
  const allies = () => (G.PARTY ? G.PARTY.list.filter(P => P.st !== 'down') : []).concat(G.MALLY ? G.MALLY.list.filter(s => s.map === SC.id && s.st !== 'dead' && !s.off) : []);

  /* ---------- 四、包抄 ---------- */
  const FLP = [0.15, 0.3, 0.5, 0.7, 0.7], RNG = c => c === 'ranged' || c === 'spirit';
  function flank(e) { const t = G.t; if (e.elite || RNG(e._fc) || e.st !== 'walk' || e.stun > 0 || H.hp <= 0) { e._flk = 0; return false; }
    if (G.PARTY && G.PARTY.targetOf && (G.PARTY.list.length || (G.QLURE && G.QLURE(e))) && G.PARTY.targetOf(e) !== H) { e._flk = 0; return false; }   /* r3.812.0：目標是終章盟友／任務保護對象時不包抄主角 */
    const k = K(e.y), d = dist(e) / k;
    if (!e._flk) { if (d > 3.2 || (e._flkN || 0) > t) return false; e._flkN = t + 150;
      const n = G.E.reduce((c, o) => c + (o !== e && OKF(o) && !RNG(o._fc) && dist(o) < k * 3.2 ? 1 : 0), 0);
      if (n < 1 || Math.random() >= FLP[di()]) return false; e._flk = 1; e._flkEnd = t + 150; e._flkS = Math.random() < 0.5 ? -1 : 1; ST.flk = (ST.flk || 0) + 1; }
    const back = Math.sign(e.x - H.x) === -(H.face || 1); if (back || t > e._flkEnd) { e._flk = 0; return false; }   /* 已經在背後（或逾時）→ 交回原本的近戰 */
    const tx = H.x - (H.face || 1) * k * 0.7, ty = H.y + e._flkS * k * (Math.abs(e.x - H.x) > k * 0.5 ? 0.55 : 0), dx = tx - e.x, dy = ty - e.y, L = Math.hypot(dx, dy) || 1, sp = 1.5 * SC.depth(e.y) * (e._csp || 1);
    const nx = e.x + dx / L * sp, ny = e.y + dy / L * sp * 0.7; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } else { e._flk = 0; return false; }
    e.face = Math.sign(dx) || e.face; e.t++; if (e.cd > 0) e.cd--; if (e.flash > 0) e.flash--; return true; }

  /* ---------- 每格 ---------- */
  const os0 = G.oniStep; G.oniStep = function (e) { if (!OKF(e)) return os0.apply(this, arguments);
    try { if (e.elite) { ptInit(e); if (e._pq < e._pqm && !(e._pbT > G.t) && G.t - (e._pqHit || 0) > 180 && G.t % 30 === 0) e._pq = Math.min(e._pqm, e._pq + e._pqm * 0.1);
        if (e.stun > 0 && e.stun < 1e8 && e.stun > (e._psn || 0) + 1 && intact(e)) e.stun = Math.ceil(e.stun * 0.5); }   /* 暈眩減半（新上的暈眩才算） */
      if (e._pm) { const m = e._pm; m.i++; const q = Math.min(1, m.i / m.n), ez = 1 - Math.pow(1 - q, 2), nx = m.x0 + (m.tx - m.x0) * ez, ny = m.y0 + (m.ty - m.y0) * ez;
        if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } if (m.i >= m.n) { e._pm = null; e.cd = Math.min(e.cd || 0, 10); } e.t++; if (e.flash > 0) e.flash--; e._psn = e.stun || 0; return; }
      if (e._pushT > G.t) { e.t++; if (e.flash > 0) e.flash--; e.face = Math.sign(H.x - e.x) || e.face; e._psn = e.stun || 0; return; }   /* 預兆：站定 */
      pushTick(e);
      /* 假動作：修羅以上 20% 出手時停頓 0.25 秒（起手到一半定住） */
      if (e.st === 'atk' && e._pst4 !== 'atk') e._dly = di() >= 3 && Math.random() < 0.2 ? 15 : 0; e._pst4 = e.st;
      if (e.st === 'atk' && e._dly > 0 && !e.atkHit && e.t * (1000 / 60) >= (e.atkMs || 0) * 0.3) { e._dly--; if (e.flash > 0) e.flash--; e._psn = e.stun || 0; return; }
      /* 包抄：近戰一般怪出手前有機率繞到主角背後（附近要有 2 隻以上近戰） */
      if (flank(e)) { e._psn = e.stun || 0; return; }
    } catch (x) { ST.err = String(x && x.stack || x).slice(0, 300); }
    const r = os0.apply(this, arguments); e._psn = e.stun || 0; return r; };
  /* 背擊：一般怪／精英近戰從背後打中 +25%（架勢本來就只擋正面） */
  let MEL = null; const os1 = G.oniStep; G.oniStep = function (e) { MEL = OKF(e) ? e : null; try { return os1.apply(this, arguments); } finally { MEL = null; } };
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { if (MEL && srcX !== undefined && Math.sign(srcX - H.x) === -(H.face || 1)) { atk *= 1.25; ST.bk++; } return hh0.call(this, atk, srcX); };
  (function hk() { if (!G.heroStep) return setTimeout(hk, 60); const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments); try { swing(); } catch (_) {} return r; }; })();

  /* ---------- 輪廓：霸體金色、震開預兆紅色（剪影染色，快取） ---------- */
  const TC = new Map();
  function tint(w, col, P) { const key = col + P; let m = TC.get(w); if (!m) { if (TC.size > 160) TC.clear(); TC.set(w, m = {}); } if (m[key]) return m[key];   /* 一次做好「上下左右各偏 P 的染色剪影」（P＝原圖像素），之後每格只畫 1 次 */
    const c = document.createElement('canvas'); c.width = w.width + P * 2; c.height = w.height + P * 2; const x = c.getContext('2d');
    for (const [dx, dy] of [[0, P], [P * 2, P], [P, 0], [P, P * 2], [P * 0.3, P * 0.3], [P * 1.7, P * 1.7], [P * 0.3, P * 1.7], [P * 1.7, P * 0.3]]) x.drawImage(w, dx, dy); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return (m[key] = c); }
  function rim(e, col, a) { const f3 = e._fx3; if (!f3 || !A || !A.white) return; const [u, fr, sc0] = f3, sc = sc0 * (fr[8] || 1); const w = A.white(u, fr); if (!w || w.width < 2) return; const ctx = G.ctx, k = fr[2] * sc / w.width, P = Math.max(1, Math.min(12, Math.round(2.5 / k))), t = tint(w, col, P), Ps = P * k;   /* 螢幕上約 2.5px */
    ctx.save(); ctx.globalAlpha = a * (e.alpha === undefined ? 1 : e.alpha); if (e.face < 0) { ctx.translate(e.x * 2, 0); ctx.scale(-1, 1); }
    ctx.drawImage(t, e.x - fr[4] * sc - Ps, e.y - fr[5] * sc - Ps, fr[2] * sc + Ps * 2, fr[3] * sc + Ps * 2); ctx.restore(); }
  (function hd() { if (!G.drawOni) return setTimeout(hd, 60); const dr0 = G.drawOni; G.drawOni = function (e) { try { if (OKF(e) && e.st !== 'dead') {
        if (e._pushT > G.t) rim(e, '#ff4a3a', 0.55 + 0.35 * Math.sin(G.t * 0.8));
        else if (intact(e) || e._saT > G.t || (ARMC(e._fc) && !e.elite && e.st === 'atk')) rim(e, '#ffd36a', e.elite ? 0.5 : 0.4); } } catch (_) {}
      return dr0.apply(this, arguments); }; })();

  G.FOEPOISE = { ST, intact, ptInit, escape, doPush };
})();
