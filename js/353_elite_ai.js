/* ==========================================================================
 * 檔案    : js/353_elite_ai.js
 * 版本    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.780.0  (2026-12-16)　精英戰術（快速移動／閃避／反擊、重甲鐵壁、大型壓制）、神州世界事件 6 種＋世界頭目、山海經妖怪對話戰 9 隻＋互動 6 種
 * 舊版    : r3.779.0  (2026-12-16)　精英戰術加兩種模式：重甲「鐵壁」（間隔舉盾格擋、盾反、破防）、大型「壓制」（震地、直線衝撞、甩尾、低血狂暴）
 * 舊版    : r3.778.0  (2026-12-16)　新增：精英戰術（全部精英，本傳／外傳／終章）——快速移動、閃避、反擊
 * 說明    : 一、對象：e.elite 的一般妖怪。不套用：頭目、劍豪／道場（kg_／dj_，已有自己的劍豪 AI）、重甲類、體型很大的（ratio＞2.2）、
 *              訓練假人、合戰建物、正在放技能的（e.mv）。
 *           二、快速移動：離主角 2.6～7 身高、走路中時，每 0.1 秒 30% 判定（冷卻 5 秒）→ 衝到主角面前 1 身高（遠程類改成往後拉開）；
 *              只用原本的走路動作，加速＋殘影（原本圖的半透明殘影）＋揚塵。主角被暈時不追。
 *           三、閃避：主角開始出手（新的攻擊／技能動作）且精英在主角前方 2.2 身高內 → 依機率側閃或後跳（冷卻 4 秒），
 *              閃避中 0.3 秒打不到（e._ivT，205 的判定）；開始時身上閃白光。
 *              機率：本傳 15%、外傳 20%、終章 30%；技能／絕招算重擊，一般攻擊減半；難度每高一級 +3%。
 *           四、反擊：閃開後先試自己的妖怪技能（205 YSK.tryS）；放不出來就衝上前接普通攻擊。
 *           五、同時最多 2 隻精英在閃避／衝刺。
 *           六、重甲「鐵壁」（重甲類精英）：每 6～8 秒舉盾（先舉 0.4 秒）2.5 秒：正面受傷 −60%；舉盾中正面被打 3 下＝盾反（短衝撞擊退）；
 *              舉盾中正面吃到 2 次重擊＝破防，踉蹌 2 秒、受傷 +30%。一般攻擊打不斷；出手前多 0.5 秒預兆；血量 −10%。
 *           七、大型「壓制」（體型很大的精英）：貼身＝震地（預警圈 1 秒後爆開擊退）；中距離＝直線衝撞（地上預警線，撞到牆自己暈 1 秒）；
 *              站在牠身後＝甩尾掃擊；剩 30% 血＝狂暴（移速、出手加快，預警時間 ×0.7，冒紅光）。
 *              觸發頻率依地區：終章最頻繁，外傳次之，本傳最少（跟閃避同一套倍率）。頭目不套用。
 * 依賴    : 03_actors（oniStep／damageOni／bodyX）、12_anim（G.ANIM.draw）、205_yskill（YSK.tryS／ELFX）、VX.custom（殘影）、73_diff（GDIFF.i）
 * ========================================================================== */
'use strict';
(function boot() {
  if (!G.oniStep || !G.ANIM || !G.YSK || !G.SC || !G.H) return setTimeout(boot, 80);
  const H = G.H, SC = G.SC, A = G.ANIM;
  const HK = y => G.HERO_H * SC.depth(y);
  const ST = {}, st = k => { ST[k] = (ST[k] || 0) + 1; };
  const elx = (n, x, y, life, face) => { try { G.YSK.ELFX.go({ x, y, face: face || 1 }, n, x, y, { g: 1 }, life || 26); } catch (_) {} };
  const ghost = e => { const g = e._fx3; if (!g || !G.VX || !G.VX.custom) return; const [u, fr, sc] = g, x = e.x, y = e.y, fl = e.face < 0;
    G.VX.custom((q, c) => { const a = 0.45 * (1 - q.t / 14); if (a <= 0) return; c.save(); A.draw(u, fr, x, y, sc, fl, a); c.restore(); }, 14, 'o'); };
  /* 地區機率 */
  const GAIDEN = /^(G|E|O|N|D|HK)(\d|_)/;
  const baseP = () => { const id = SC.id || ''; const b = /^SZ/.test(id) ? 0.30 : GAIDEN.test(id) ? 0.20 : 0.15, di = G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1; return Math.max(0.05, b + 0.03 * (di - 1)); };
  const OK = e => !!(e && e.elite && !e.boss && !e.bb && !e.ally && !e.train && !e.kz && !e.hwObj && e.st !== 'dead' && e.hp > 0 && !/^(kg_|dj_)/.test(e.type || '') && e._fc !== 'armor' && !((e.ratio || 1) > 2.2));
  const busy = () => G.E.reduce((n, q) => n + (q._etM ? 1 : 0), 0);
  /* 開始一段移動：type＝dash／dodge；(tx,ty)＝目標點；n＝格數 */
  function go(e, type, tx, ty, n, then) { e._etM = { type, x0: e.x, y0: e.y, tx, ty, n, i: 0, then }; e.st = 'walk'; e.t = 0; e.face = Math.sign(H.x - e.x) || e.face;
    elx(type === 'dash' ? 'rush_dust' : 'drop_dust', e.x, e.y, 24, e.face); st(type); }
  function stepMv(e) { const m = e._etM; m.i++; const k = Math.min(1, m.i / m.n), ease = 1 - Math.pow(1 - k, 2);
    const nx = m.x0 + (m.tx - m.x0) * ease, ny = m.y0 + (m.ty - m.y0) * ease; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } else if (SC.walkable(nx, e.y)) e.x = nx;
    if (m.i % 3 === 1) ghost(e); if (m.i >= m.n) { e._etM = null; if (m.then) try { m.then(e); } catch (_) {} } }
  /* 反擊：先試自己的妖怪技能，放不出來就衝上前接普攻 */
  function counter(e) { e.face = Math.sign(H.x - e.x) || e.face; const d = Math.hypot(H.x - e.x, H.y - e.y) / HK(e.y);
    let ok = false; try { e._ys = 0; ok = !!G.YSK.tryS(e, d); } catch (_) {} if (ok) { st('counterSkill'); return; }
    if (d > 1.3) { const f = Math.sign(H.x - e.x) || 1; go(e, 'dash', H.x - f * HK(e.y) * 0.8, H.y, 10, q => { q.cd = 0; }); st('counterDash'); } else { e.cd = 0; st('counterAtk'); } }
  /* 一、閃避（主角開始出手時判定） */
  let lastAct = null;
  function onHeroSwing() { const a = H.act; if (!a || a === lastAct) return; lastAct = a; if (!/^(atk|skill|ult)$/.test(a.kind)) return;
    const heavy = a.kind !== 'atk' || /heavy|charge|finish|ult/.test(a.name || ''), p = baseP() * (heavy ? 1 : 0.5);
    for (const e of G.E) { if (!OK(e) || e._etM || e.mv || e.stun > 0 || e.st === 'hurt' || (e.st === 'atk' && e.atkHit)) continue; const hk = HK(e.y), dx = e.x - H.x;
      if (Math.sign(dx) !== (H.face || 1) || Math.abs(dx) > hk * 2.2 || Math.abs(e.y - H.y) > hk * 0.6) continue;
      if ((e._etDg || 0) > G.t || busy() >= 2 || Math.random() >= p) continue;
      e._etDg = G.t + 240; e._ivT = G.t + 18; e.flash = 6; const side = Math.random() < 0.5, f = Math.sign(dx) || 1;
      const tx = side ? e.x + f * hk * 0.3 : e.x + f * hk * 1.4, ty = side ? e.y + (Math.random() < 0.5 ? -1 : 1) * hk * 0.55 : e.y;
      go(e, 'dodge', tx, ty, side ? 10 : 12, q => { st('dodgeEnd'); counter(q); }); }
  }
  /* 二、快速移動（走路中判定） */
  function tryDash(e) { if (e.st !== 'walk' || e._etM || e.mv || e.stun > 0 || (H._stn || 0) > 0 || (e._etDs || 0) > G.t || busy() >= 2) return;
    const hk = HK(e.y), d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.4) / hk; if (d < 2.6 || d > 7 || Math.random() >= 0.3) return;
    e._etDs = G.t + 300; const f = Math.sign(H.x - e.x) || 1;
    if (e._fc === 'ranged') go(e, 'dash', e.x - f * hk * 1.5, e.y, 12, null);
    else go(e, 'dash', H.x - f * hk * 1.0, H.y + (e.y - H.y) * 0.3, 14, q => { q.cd = Math.min(q.cd || 0, 4); }); }
  /* 掛在妖怪每格的步驟最外層 */
  const os0 = G.oniStep; G.oniStep = function (e) {
    if (e && e._etM) { if (!OK(e) || e.st === 'dead' || e.stun > 0 || e.delay > 0) e._etM = null; else { e.t++; if (e.flash > 0) e.flash--; stepMv(e); return; } }
    const r = os0.apply(this, arguments);
    try { if (OK(e) && (e._etN = (e._etN || 0) + 1) % 6 === 0) tryDash(e); } catch (_) {}
    return r; };
  /* 主角出手偵測：每格一次（只看 H.act 是否換了一個新的） */
  let lastT = -1;
  const hs0 = G.heroStep; if (hs0) G.heroStep = function () { const r = hs0.apply(this, arguments); try { if (G.t !== lastT) { lastT = G.t; onHeroSwing(); } } catch (_) {} return r; };
  /* ---------- 六、重甲「鐵壁」與七、大型「壓制」 ---------- */
  const OKX = e => !!(e && e.elite && !e.boss && !e.bb && !e.ally && !e.train && !e.kz && !e.hwObj && e.st !== 'dead' && e.hp > 0 && !/^(kg_|dj_)/.test(e.type || ''));
  const ARM = e => OKX(e) && e._fc === 'armor' && !((e.ratio || 1) > 2.2), BIG = e => OKX(e) && (e.ratio || 1) > 2.2;
  const rate = () => Math.min(1, baseP() / 0.3);   /* 終章 1、外傳約 0.67、本傳 0.5 */
  const front = e => Math.sign(H.x - e.x) === (e.face || 1);
  const BA = () => G.BOSS && G.BOSS.api;
  const hitHero = (e, k, kb) => { try { G.hurtHero(e.atk * k, e.x); if (G.knockHero && kb) G.knockHero(e.x, e.y, kb); } catch (_) {} };
  function init(e) { if (e._etI) return; e._etI = 1; if (ARM(e)) { e.hp = e.hpMax = Math.round(e.hpMax * 0.9); e._cwu = (e._cwu || 1) * 1.35; e._gdNext = G.t + 240 + Math.random() * 180; } }
  /* 鐵壁：舉盾週期 */
  function armStep(e) { const t = G.t;
    if (e._brkT > t) return;   /* 破防踉蹌中 */
    if (e._gdUp && t >= e._gdUp) { e._gdUp = 0; e._gdT = t + 150; e._gdHits = 0; e._gdHv = 0; try { G.spawnFx('feedback_guard_a', 0, e.x + e.face * 20, e.y - HK(e.y) * 0.6, e.face, SC.depth(e.y) * 1.5); } catch (_) {} st('guard'); }
    if (e._gdT && t >= e._gdT) { e._gdT = 0; e._gdNext = t + Math.round((360 + Math.random() * 120) / rate()); }
    if (e._gdT > t) { e.cd = Math.max(e.cd || 0, 10); if (e.mv && !/^ys_/.test(e.mv.k || '')) { e.mv = null; e.st = 'walk'; } if (t % 30 === 0) elx('shield_contact', e.x + e.face * 20, e.y, 16, e.face); }   /* 舉盾中：不出手，定時冒盾光 */
    if (!e._gdT && !e._gdUp && t >= (e._gdNext || 0) && e.st !== 'hurt' && !(e.mv && /^ys_/.test(e.mv.k || '')) && !(e.stun > 0)) { e.mv = null; e.st = 'walk'; e.t = 0;   /* 到時間就收招舉盾（妖怪技能放完才舉） */ e._gdUp = t + 24; e.flash = 8; e.face = Math.sign(H.x - e.x) || e.face; elx('shield_contact', e.x + e.face * 20, e.y, 20, e.face); } }
  function bash(e) { e._gdT = 0; e._gdNext = G.t + Math.round(360 / rate()); const f = Math.sign(H.x - e.x) || e.face, hk = HK(e.y); e.face = f; st('bash');
    elx('shield_rush', e.x + f * 30, e.y, 24, f); go(e, 'dash', e.x + f * hk * 1.3, e.y + (H.y - e.y) * 0.5, 10, q => { if (Math.hypot(H.x - q.x, H.y - q.y) < HK(q.y) * 1.1) { hitHero(q, 1.3, 0.8); elx('shoulder_impact', H.x, H.y, 22, f); } }); }
  function guardBreak(e) { e._gdT = 0; e._brkT = G.t + 120; e.stun = Math.max(e.stun || 0, 120); e._gdNext = G.t + Math.round(480 / rate()); st('break');
    elx('bone_crush', e.x, e.y - HK(e.y) * 0.4, 30); try { G.spawnFx('feedback_hit_b', 0, e.x, e.y - HK(e.y) * 0.6, e.face, SC.depth(e.y) * 1.8); } catch (_) {} G.UI.toast('破防！'); }
  /* 壓制：震地／衝撞／甩尾／狂暴 */
  function bigStep(e) { const t = G.t, hk = HK(e.y), bx = G.bodyX ? G.bodyX(e) : hk * 0.5, d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.4), r = rate(), wk = e._rage ? 0.7 : 1;
    if (!e._rage && e.hp < e.hpMax * 0.3) { e._rage = 1; e.sm = 1; e._cwu = (e._cwu || 1) * 0.8; elx('eruption', e.x, e.y, 50); e.flash = 12; st('rage'); }
    if (e._rage && t % 90 === 0) elx('heat_wave', e.x, e.y - hk * 0.3, 30, e.face);
    if (e._bgAct || e._etM || e.mv || e.stun > 0 || e.st !== 'walk' || H.hp <= 0) return;
    if (d < bx + hk * 0.9 && t >= (e._bgStomp || 0) && Math.random() < 0.5 * r) { e._bgStomp = t + Math.round(360 / r); const R0 = bx + hk * 1.2, life = Math.round(60 * wk), x = e.x, y = e.y;
      e._bgAct = t + life + 10; if (BA()) BA().circle(x, y, R0, life); st('stomp');
      setLater(e, life, () => { elx('stomp_wave', x, y, 34); elx('wall_impact', x, y, 30); SC.shake = Math.max(SC.shake || 0, 8); if (Math.hypot(H.x - x, (H.y - y) * 1.6) < R0) hitHero(e, 1.4, 0.9); }); return; }
    if (d > hk * 3 && d < hk * 6.5 && t >= (e._bgCh || 0) && Math.random() < 0.25 * r) { e._bgCh = t + Math.round(480 / r); const f = Math.sign(H.x - e.x) || 1, x0 = e.x, y0 = e.y, L = Math.min(d + hk * 1.2, hk * 7),
        x1 = x0 + (H.x - x0) / d * L, y1 = y0 + (H.y - y0) / d * L * 0.7, life = Math.round(50 * wk); e.face = f; e._bgAct = t + life + 26; if (BA()) BA().lane(x0, y0, x1, y1, hk * 0.9, life); else for (let i = 1; i <= 4; i++) elx('gd_warn', x0 + (x1 - x0) * i / 4, y0 + (y1 - y0) * i / 4, life);
      st('charge'); setLater(e, life, () => { let hitOnce = 0; const ok = SC.walkable(x1, y1); go(e, 'dash', ok ? x1 : x0 + (x1 - x0) * 0.6, ok ? y1 : y0 + (y1 - y0) * 0.6, 16, q => { if (!ok) { q.stun = Math.max(q.stun || 0, 60); elx('wall_impact', q.x + f * 30, q.y, 30, f); SC.shake = Math.max(SC.shake || 0, 6); st('wallStun'); } });
        const chk = () => { if (!e._etM || hitOnce) return; if (Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < hk * 0.8) { hitOnce = 1; hitHero(e, 1.6, 1); elx('cart_crash', H.x, H.y, 26, f); } else later2(1, chk); }; later2(1, chk); }); return; }
    if (!front(e) && d < bx + hk * 1.2 && t >= (e._bgTail || 0) && Math.random() < 0.3 * r) { e._bgTail = t + Math.round(300 / r); const life = Math.round(22 * wk); e.flash = 8; e._bgAct = t + life + 8; st('tail');
      setLater(e, life, () => { e.face = Math.sign(H.x - e.x) || -e.face; elx('club_sweep', e.x + e.face * hk * 0.6, e.y, 26, e.face); if (Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < bx + hk * 1.1) hitHero(e, 1.2, 0.7); }); } }
  const later2 = (f, fn) => { f = Math.max(2, Math.round(f)); if (G.STORY && G.STORY.later) G.STORY.later(f, fn); else setTimeout(fn, f * 17); };
  const setLater = (e, f, fn) => later2(f, () => { if (e.st === 'dead' || e.hp <= 0) return; fn(); });
  /* 受擊：鐵壁的格擋、盾反、破防；一般攻擊打不斷 */
  const do0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (!e || e.st === 'dead') return do0.apply(this, arguments);
    const arm = ARM(e), st0 = e.st, t0 = e.t, mv0 = e.mv, h0 = e.hp, fr = arm && !(opt && opt.party) && front(e), gd = arm && e._gdT > G.t && fr;
    if (arm && e._brkT > G.t && G.DZ) G.DZ.add(0.3);
    const r = do0.apply(this, arguments);
    try { if (arm && e.st !== 'dead') {
        if (gd) { const dealt = Math.max(0, h0 - e.hp); e.hp = Math.min(e.hpMax, e.hp + dealt * 0.6); if (G.t % 3 === 0) try { G.spawnFx('feedback_guard_b', 0, e.x + e.face * 16, e.y - HK(e.y) * 0.55, e.face, SC.depth(e.y) * 1.2); } catch (_) {}
          e._gdHits = (e._gdHits || 0) + 1; if (big && !(opt && opt.rune)) e._gdHv = (e._gdHv || 0) + 1; st('blocked');
          if (e._gdHv >= 2) guardBreak(e); else if (e._gdHits >= 3) { e.st = 'walk'; e.t = 0; bash(e); return r; } }
        if (!big && e.st === 'hurt' && st0 !== 'hurt' && !(e._brkT > G.t)) { e.st = st0; e.t = t0; e.mv = mv0; e.kb = 0; } } } catch (_) {}
    return r; };
  const os1 = G.oniStep; G.oniStep = function (e) { if (e && e._bgAct > G.t && !e._etM && BIG(e) && !(e.stun > 0)) { e.t++; if (e.flash > 0) e.flash--; try { bigStep(e); } catch (_) {} return; }   /* 預警中站定 */
    const r = os1.apply(this, arguments);
    try { if (e && e.elite && !e._etI) init(e); if (ARM(e)) armStep(e); else if (BIG(e)) bigStep(e); } catch (x) { ST.err = String(x && x.stack || x).slice(0, 300); } return r; };
  G.ELITEAI = { ST, baseP, OK, go, counter, swing: onHeroSwing, ARM, BIG, bash, guardBreak };   /* 測試用 */
})();
