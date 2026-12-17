/* ==========================================================================
 * 檔案    : js/233_gd_scene.js
 * 版本    : r3.798.0  (2026-12-18)　終章劇情在世界樹丘陵演出時，泉邊女神先收起（不重複）
 * 舊版    : r3.487.0  (2026-12-01)　奧丁只留王座、泉邊女神大小、調查點改名
 * 舊版    : r3.485.0  (2026-12-01)　伊莎貝拉與水手常駐港口、礁石任務改海岸、合戰時女神不出現、芙蕾雅名牌
 * 舊版    : r3.482.0  (2026-12-01)　外傳：安全區標示、對話人物不再跑來跑去、女神大小、多餘台詞
 * 舊版    : r3.380.0  (2026-12-04)　新增：外傳場景演出——水晶殿的水晶與沉睡的詩蔻蒂（完整／裂開／碎片＋甦醒）、世界樹丘陵泉邊的兀兒德與薇兒丹蒂、第 22 場洛基黑影
 * 說明    : 一、G10 水晶殿：水晶分「後層玻璃、沉睡的詩蔻蒂、前層折光」三層，跟角色一起依地面 y 排序。
 *              還沒打倒奧斯林＝完整；打倒後到解封前＝裂開；解封（gd_unseal）＝碎片，詩蔻蒂播一次甦醒、落到台座上站著；到大廳後（gd_dark）就不在了。
 *           二、G12 世界樹丘陵：知道真相後（gd_truth），泉邊站著兀兒德、薇兒丹蒂（對話動作循環）。
 *           三、第 22 場：畫面壓暗，洛基的黑影現身 → 說話 → 消散（231 的劇情步驟用 G.GD_SHADOW 開關）。
 * 依賴    : 226（OCC 排序掛勾：{y, oc:{fn}}）、230（b_gd_norns：nr_crystal_*、sku_sealed／awaken／idle、urd_talk、ver_talk）、229（b_gd_loki：lks_appear／talk／vanish）
 * ========================================================================== */
'use strict';
(function () {
  const F = () => G.SAVE.data.flags, SC = G.SC, A = G.ANIM, HH = () => G.HERO_H, ctx = G.ctx, TK = 1000 / 60;
  const CR = [1390, 472], CS = 0.471 * 64 / 105;   /* 水晶：原稿以 105 px 人高擺放，換算成遊戲的 64 px 人高 */
  const med = c => { const a = c.f.map(f => f[5]).sort((p, q) => p - q); return a[a.length >> 1]; };
  const SZ = { urd: 1.08, ver: 1.04, sku: 1.1 };   /* r3.482.0：泉邊站著的女神原本比主角高 27%；跟對話、召喚同一個身高 */
  function actor(u, id, an, ms, x, y, flip, loop) { const c = u.act[id + '_' + an], idl = u.act[id + '_idle']; if (!c || !idl) return; const s = HH() * SZ[id] * SC.depth(y) / med(an === 'talk' ? c : idl);   /* r3.487.0：說話動作的格高跟待機不同（兀兒德高 8%、薇兒丹蒂矮 12%）→ 用說話動作自己的高度對齊 */
    const fr = A.frameAt(loop ? Object.assign({}, c, { loop: true }) : c, ms); A.draw(u, fr, x, y, s, flip, 1); }
  const need = k => { const u = A.get(k); if (!u && !need[k]) { need[k] = 1; Promise.resolve(A.load(k)).catch(() => {}).then(() => { need[k] = 0; }); } return u; };
  let wake = null;   /* 甦醒開始的時間 */
  (function hk() { const O = G.OCC; if (!O || !O.add) return setTimeout(hk, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); const id = SC.id, f = F();
      if (id === 'G10' && !f.gd_dark) { const u = need('b_gd_norns'); if (!u) return; const st = !f.gd_crystal ? 'intact' : !f.gd_unseal ? 'cracked' : 'shards';
        if (st !== 'shards') { const b = u.act['nr_crystal_' + st + '_back'], fr = u.act['nr_crystal_' + st + '_front'], k = CS / (b ? b.k : 0.5);
          L.push({ y: CR[1] - 2, oc: { fn: () => { if (b) A.draw(u, b.f[0], CR[0], CR[1], k, false, 1); actor(u, 'sku', 'sealed', G.t * TK, CR[0], CR[1] - (568 - 450) * CS, false, true); if (fr) A.draw(u, fr.f[0], CR[0], CR[1], k, false, 0.92); } } }); wake = null; }
        else { const sh = u.act.nr_crystal_shards; if (wake === null) wake = G.t; const ms = (G.t - wake) * TK, aw = u.act.sku_awaken, done = !aw || ms >= A.dur(aw);
          L.push({ y: CR[1] - 2, oc: { fn: () => { if (sh) A.draw(u, sh.f[0], CR[0], CR[1], CS / sh.k, false, 1); if (done) actor(u, 'sku', 'idle', G.t * TK, CR[0], CR[1], true, true); else actor(u, 'sku', 'awaken', ms, CR[0], CR[1] - (568 - 450) * CS * Math.max(0, 1 - ms / A.dur(aw)), true, false); } } }); } }
      if (id === 'G12' && f.gd_truth && !(G.SZSTORY && G.SZSTORY.scene && G.SZSTORY.scene()) && !(G.RGWAR && G.RGWAR.W && G.RGWAR.W() && !G.RGWAR.W().done)) { const u = need('b_gd_norns'); if (!u) return;   /* r3.485.0：英靈合戰中泉邊女神不畫 */
        L.push({ y: 600, oc: { fn: () => actor(u, 'urd', 'talk', G.t * TK, 320, 600, false, true) } }, { y: 614, oc: { fn: () => actor(u, 'ver', 'talk', G.t * TK + 400, 396, 614, true, true) } }); } }; })();

  /* ---------- 第 22 場：洛基黑影（畫面壓暗，黑影在畫面中央現身、說話、消散） ---------- */
  const df0 = G.drawFx; G.drawFx = function (Z) { const r = df0.apply(this, arguments); const S0 = G.GD_SHADOW; if (!S0) return r; const u = need('b_gd_loki'); if (!u) return r;
    const V = SC.view(), x0 = SC.cam.x - V.vw / 2, y0 = SC.cam.y - V.vh / 2, ms = (G.t - S0.t0) * TK, out = S0.out ? (G.t - S0.out) * TK : -1, ap = u.act.lks_appear, vn = u.act.lks_vanish, tk = u.act.lks_talk, idl = u.act.lks_idle;
    const a = out < 0 ? Math.min(1, ms / 500) : Math.max(0, 1 - out / 1300); if (a <= 0 && out > 1300) { G.GD_SHADOW = null; return r; }
    ctx.save(); ctx.globalAlpha = 0.82 * a; ctx.fillStyle = '#07050a'; ctx.fillRect(x0 - 10, y0 - 10, V.vw + 20, V.vh + 20); ctx.restore();
    const c = out >= 0 ? vn : ms < A.dur(ap) ? ap : tk, t = out >= 0 ? out : ms < A.dur(ap) ? ms : ms - A.dur(ap); if (!c || !idl) return r;
    const fr = A.frameAt(c === tk ? Object.assign({}, c, { loop: true }) : c, t), s = HH() * 1.06 * 1.7 / med(idl);
    A.draw(u, fr, SC.cam.x, SC.cam.y + V.vh * 0.28, s, false, 1); return r; };
})();
