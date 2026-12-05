/* ==========================================================================
 * 檔案    : js/286_support_hit.js
 * 版本    : r3.471.0  (2026-12-05)　新增：支援頭目、召喚英靈也會被一般敵人打
 * 說明    : ・可被打的支援：友軍頭目（妖怪村支援頭目、命運女神、劇情友軍頭目：26_boss allyStart 的 allyU 單位）、英靈降臨的 3 名英靈（257 G.EINS）。
 *           ・選目標：一般戰鬥（49 PY.targetOf）、合戰（93 pick）、丘陵合戰（235 target）——支援比原本的目標近、而且還有出手名額，就改打支援。
 *             名額照 285（支援算「其他」：近戰 2、遠程 1）。
 *           ・受傷：敵人攻擊 ×（1 − 30%）。英靈戰士第一次被打時給血量＝主角最大生命 60%，打倒就提早消失；
 *             友軍頭目血量用頭目引擎原本的（主角生命 ×3 × hpk），打倒就提前結束支援（跳提示）。
 * 依賴    : 26_boss（allyEnd）、257_eqskill（G.EINS）、49_party（targetOf／hurt）、285_slots（G.SLOT）、03_actors（T 判斷含 G.SUPT）
 * ========================================================================== */
'use strict';
(function () {
  const WR = new WeakMap();
  const isAB = n => n && n.allyU && n.hp > 0 && n.enc && !n.enc.done && G.BOSS && G.BOSS.allies && G.BOSS.allies.includes(n.enc);
  function wrap(o) { let w = WR.get(o); if (w) return w;
    w = { sup: 1, u: o, r: 16, get x() { return o.x; }, get y() { return o.y; }, get st() { return o.hp > 0 ? 'ok' : 'down'; }, alive: () => o.hp > 0 && (o._ein ? o.life > 0 : isAB(o)), hurt: (d, e) => hurt(o, d, e) };
    WR.set(o, w); return w; }
  function hurt(o, d, e) { if (!(o.hp > 0)) return false; if (o._ein && o.hpMax === undefined) o.hp = o.hpMax = Math.round((G.H.hpMax || 200) * 0.6);
    const v = Math.max(1, Math.round(d * 0.7 * (0.9 + Math.random() * 0.2))); o.hp -= v; o.flash = 8; G.NUMS.push({ x: o.x, y: o.y - G.HERO_H * 1.1 * G.SC.depth(o.y), v, t: 0, c: '#ff9a7a' });
    if (o.hp <= 0) { o.hp = 0; if (o._ein) { o.life = 0; G.UI.toast('英靈戰士倒下了'); } else if (o.enc && G.BOSS.allyEnd) { const n = o.enc.name || '支援'; G.BOSS.allyEnd(o.enc); G.UI.toast(n + ' 撐不住，退下了'); } }
    return true; }
  G.SUPT = function () { const L = []; for (const n of G.NPC || []) if (isAB(n)) L.push(wrap(n)); for (const u of G.EINS || []) { if (u.life > 0) { if (u.hpMax === undefined) u.hp = u.hpMax = Math.round((G.H.hpMax || 200) * 0.6); if (u.hp > 0) L.push(wrap(u)); } } return L; };
  const d2 = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.4);
  G.SUPT.near = function (e, than, R) { let b = null, bd = Math.min(than, R || 1e9); for (const w of G.SUPT()) { const d = d2(w, e); if (d < bd && (!G.SLOT || G.SLOT.free(e, w))) { bd = d; b = w; } } return b; };
  /* 一般戰鬥：PY.targetOf 外掛＋PY.hurt 接到支援 */
  (function hk() { const PY = G.PARTY; if (!PY || !PY.targetOf || !PY.hurt) return setTimeout(hk, 80); const t0 = PY.targetOf, h0 = PY.hurt;
    PY.targetOf = function (e) { const t = PY.list.length || (G.DECOY && G.DECOY()) ? t0.apply(this, arguments) : G.H; if (!e || e.bb || e.boss) return t; const w = G.SUPT.near(e, d2(t, e) * 0.9, 300); return w || t; };
    PY.hurt = function (P, atk, sx, src) { if (P && P.sup) return P.hurt(atk, src); return h0.apply(this, arguments); }; })();
})();
