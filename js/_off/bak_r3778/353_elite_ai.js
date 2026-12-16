/* ==========================================================================
 * 檔案    : js/353_elite_ai.js
 * 版本    : r3.778.0  (2026-12-16)　新增：菁英戰術（全部菁英，本傳／外傳／終章）——快速移動、閃避、反擊
 * 說明    : 一、對象：e.elite 的一般妖怪。不套用：頭目、劍豪／道場（kg_／dj_，已有自己的劍豪 AI）、重甲類、體型很大的（ratio＞2.2）、
 *              訓練假人、合戰建物、正在放技能的（e.mv）。
 *           二、快速移動：離主角 2.6～7 身高、走路中時，每 0.1 秒 30% 判定（冷卻 5 秒）→ 衝到主角面前 1 身高（遠程類改成往後拉開）；
 *              只用原本的走路動作，加速＋殘影（原本圖的半透明殘影）＋揚塵。主角被暈時不追。
 *           三、閃避：主角開始出手（新的攻擊／技能動作）且菁英在主角前方 2.2 身高內 → 依機率側閃或後跳（冷卻 4 秒），
 *              閃避中 0.3 秒打不到（e._ivT，205 的判定）；開始時身上閃白光。
 *              機率：本傳 15%、外傳 20%、終章 30%；技能／絕招算重擊，一般攻擊減半；難度每高一級 +3%。
 *           四、反擊：閃開後先試自己的妖怪技能（205 YSK.tryS）；放不出來就衝上前接普通攻擊。
 *           五、同時最多 2 隻菁英在閃避／衝刺。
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
  G.ELITEAI = { ST, baseP, OK, go, counter, swing: onHeroSwing };   /* 測試用 */
})();
