/* ==========================================================================
 * 檔案    : js/298_ndheavy.js
 * 版本    : r3.716.0  (2026-12-13)　戰鬥可讀性：落脊向前躍斬＋落點碎石預示、天弓引導光、焙烙火星、傷害數字合併外飄避鍵、位移殘影塵、多段命中分級、槍口火星、準星合攏
 * 舊版    : r3.714.0  (2026-12-12)　戰鬥第一輪：天羽羽矢標記算成功、連段長蓄快蓄、鐵砲太早／太晚＋落點、野太刀推進接招收住、薙刀車輪圈界閃避
 * 舊版    : r3.510.0  (2026-12-06)　新增：野太刀重擊感——招式／技／特技範圍 ×1.25、指定招式擊退或擊飛、命中震地與停頓、刀光放大改重斬
 * 說明    : 只在拿野太刀、出招式（12 招）、技、特技時生效；普攻、秘傳、奧義不動。
 *           ・範圍：判定半徑／長度 ×1.25（VX.area 只有主角招式的 c.hit 會呼叫）。
 *           ・擊退／擊飛：依招式表 KB（kb＝往外推、up＝打上天，單位＝身高），命中後當格套上。
 *           ・暴力感：每次命中（一招每段一次）加長停頓、震畫面、命中點地裂＋揚塵＋碎石＋火星。
 *           ・刀光：走 168 的招式刀光（msmear）時半徑 ×1.3、刀身 ×1.4，一律用重斬月牙（nd_slash2）＋地面竄火。
 *           ・退峰：落地多一圈震波（0.6 倍）。
 * 依賴    : 76_vfx（VX.area／s2／debris2／spark）、110_katana_hiden（G.KT.lift）、111_katana_fx（G.KF）、168_wfx（G.WFX.msmear）、13_weapons
 * ========================================================================== */
'use strict';
(function () {
  const H = G.H, HH = () => G.HERO_H, S = y => G.SC.depth(y);
  const RK = 1.25, VK = { r: 1.3, w: 1.4 };
  /* 招式名（招式＝動作名，技／特技＝技能 id）→ kb 往外推、up 擊飛高度、hs 停頓、sh 震動 */
  const KB = {
    advancing_weight: { kb: 1.6, hs: 7, sh: 3 }, side_path: { kb: 1.3, hs: 6, sh: 2 }, dawn_draw: { up: 0.7, hs: 7, sh: 3 },
    dragging_line: { kb: 1.0, hs: 6, sh: 2 }, low_ridge: { up: 0.9, hs: 7, sh: 3 }, back_turn: { kb: 2.0, hs: 8, sh: 4 },
    retreat_peak: { kb: 1.8, up: 0.5, hs: 8, sh: 4, quake: 1 }, planted_break: { kb: 2.4, up: 0.5, hs: 9, sh: 5 },
    falling_ridge: { kb: 2.0, up: 0.8, hs: 9, sh: 5 }, sinking_charge: { kb: 2.6, hs: 10, sh: 5 }, long_line: { kb: 1.4, hs: 7, sh: 3 },
    opening_brace: { kb: 2.4, up: 0.6, hs: 10, sh: 6 },
    special_backline: { kb: 2.2, hs: 9, sh: 4 }, special_break: { kb: 2.0, up: 0.4, hs: 9, sh: 4 }, special_drawline: { kb: 1.6, hs: 8, sh: 3 }, special_leave: { kb: 2.0, hs: 8, sh: 4 } };
  const DEF = { hs: 7, sh: 3 };
  const on = () => { const A = H.act; return G.WPN.curId() === 'nodachi' && A && A.mvx && !A.mvx.norm && !A.mvx.hiden && A.kind !== 'ult' ? A : null; };
  const keyOf = A => (A.sk && KB[A.sk.id] ? A.sk.id : A.name);
  const lift = (e, h) => { if (G.KT && G.KT.lift) G.KT.lift(e, h); };
  /* 命中點：地裂＋揚塵＋碎石＋火星（一段一次） */
  function boom(x, y, big) { const VX = G.VX;
    try { VX.s2('fx_crack_' + (big ? 'l' : 'm'), { x, y, k: big ? 1.0 : 0.85, sy: 0.5, l: 'g', life: 40, a: 0.9 });
      VX.s2('fx_dust', { x, y, k: big ? 1.3 : 1.0, sy: 0.6, life: 22, a: 0.8 });
      if (VX.debris2) VX.debris2({ x, y, n: big ? 7 : 4, spd: big ? 1.2 : 0.9 });
      VX.spark({ x, y, z: 0.4 * HH() * S(y), n: big ? 14 : 8, spd: big ? 7 : 5, col: '255,190,110' });
      if (G.KF && G.KF.use && G.KF.puff) G.KF.use('ember', () => G.KF.puff(x, y, big ? 1.1 : 0.8)); } catch (x) { console.warn('ndheavy fx', x); } }
  const FOLLOW = { advancing_weight: ['back_turn', 'sinking_charge'], low_ridge: ['advancing_weight'], planted_break: ['dragging_line'] };   /* r3.714.0：配方下一手是回身／沉蓄時，推進先別把人推走（單發照舊推遠） */
  function heavy(A, hits) { const k = keyOf(A), P = KB[k] || DEF, f = A.face0 || H.face;
    let km = 1; try { if (FOLLOW[k] && A.chainK !== undefined && G.WPN.chain) { const nx = (G.WPN.chain(A.chainK) || [])[(A.seg || 0) + 1]; if (FOLLOW[k].includes(nx)) km = 0.15; } } catch (x) {}
    for (const e of hits) { if (!e || e.st === 'dead') continue; const r = e.ratio || 1, big = e.boss || e.bb || r >= 2.2;
      if (P.kb && !big) { const v = f * P.kb * km * HH() * S(e.y) / 6 / r; if (Math.abs(v) > Math.abs(e.kb || 0)) e.kb = v; }
      if (P.up && !big) lift(e, P.up); }
    const seg = A._ndSeg = (A._ndSeg || 0) + 1; if (seg > 6) return;   /* 多段招式：震動、地裂最多 6 次 */
    G.hitstop = Math.max(G.hitstop || 0, P.hs || 7); G.SC.shake = Math.max(G.SC.shake || 0, P.sh || 3);
    let sx = 0, sy = 0; for (const e of hits) { sx += e.x; sy += e.y; } boom(sx / hits.length, sy / hits.length, (P.sh || 3) >= 4); }
  /* ---------- 範圍 ×1.25＋命中後套擊退／擊飛 ---------- */
  (function hkA(n) { n = n || 0; const VX = G.VX; if (!VX || !VX.area || !G.WFX) { if (n < 300) setTimeout(() => hkA(n + 1), 60); return; }
    const a0 = VX.area; VX.area = function (o) { const A = on(); if (!A || !o || o._nd) return a0.apply(this, arguments);
      const q = Object.assign({}, o, { _nd: 1 }); if (q.r) q.r *= RK; else if (q.shape !== 'line') q.r = 1.2 * RK; if (q.len) q.len *= RK; if (q.w) q.w *= 1.1;
      const hits = a0.call(this, q); if (hits && hits.length) Promise.resolve().then(() => { try { heavy(A, hits); } catch (x) { console.warn('ndheavy', x); } });   /* c.hit 算完傷害、原本的擊退之後再套 */
      return hits; };
    /* 退峰：落地震波 */
    const tk = () => { const A = on(); if (!A || A.name !== 'retreat_peak' || A._ndQ) return; if ((H.hop || 0) > 1) { A._ndUp = 1; return; } if (A._ndUp) { A._ndQ = 1; const x = H.x, y = H.y, m = (A.mvx.mul || 1) * 0.6;
        const hs = a0.call(VX, { shape: 'circle', x, y, r: 1.3 * RK, face: H.face, _nd: 1 }); for (const e of hs) G.damageOni(e, m, true, false);
        boom(x, y, true); for (const e of hs) { if (e.st !== 'dead' && !e.boss && !e.bb) { e.kb = Math.sign(e.x - x || H.face) * 1.4 * HH() * S(e.y) / 6 / (e.ratio || 1); lift(e, 0.4); } } } };
    const fs0 = G.fxStep; if (fs0) G.fxStep = function () { const r = fs0.apply(this, arguments); try { tk(); } catch (x) {} return r; };
    /* ---------- 刀光：放大、改重斬 ---------- */
    const W = G.WFX, ms0 = W.msmear; W.msmear = function (o) { if (on() && o) o = Object.assign({}, o, { r: (o.r || 1.2) * VK.r, w: (o.w || 0.32) * VK.w, heavy: 1 }); return ms0.call(this, o); }; })();
  G.NDHEAVY = { KB, RK, VK };
})();
