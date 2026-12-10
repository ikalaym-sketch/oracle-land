/* ============================================================
 * 檔名    : 172_stfx.js
 * Version : r3.635.0  (2026-12-10)　狀態特效 v2：新零件組裝冰凍／燃燒（層數＝火焰大小）／冰霜（身體變色）／感電／暈眩墨圈／流血／破甲＋頭上圖示列
 * 舊版    : r3.625  (2026-12-10)　八岐大蛇無間打不死修正（本體回血計時）；頭目狀態改血條下方文字標籤
 * 舊版    : r3.433.0  (2026-12-05)　外傳怪物登場（rise）、咆哮（roar）不再畫暈眩星星
 * 舊版    : r3.267.0  (2026-11-30)　演出鎖（stun ≥ 一億，城戰腳本用）不再畫成頭上暈眩
 * 舊版    : r3.237.0  (2026-11-28)　r3.237.0：新增。敵人狀態改用手繪素材：冰凍（結冰→凍住→碎裂）、冰霜／緩速（腳下結霜＋冷霧）、暈眩（頭上繞星＋人魂）、麻痺（感電中被暈眩＝全身纏雷＋「麻痺」字）
 * 內容    : ・圖集 x2_st（a/p/x2_st.json＋一頁圖）：freeze 12 格、chill 8 格、stun 8 格（另有精英氣焰 aura_b／aura_f 由 89 使用）。
 *           ・麻痺用 x2_wn 的 yr_coil（長槍纏雷）。
 *           ・圖集第一次用到才下載；還沒載好時 on() 回傳 false，88 繼續用原本的冰殼／冰晶小點。
 *           ・短暫的硬直（暈眩 < 40 格）不畫星星，避免一直閃。
 * 依賴    : 88_rune（G.AFX、e.st2：frz 冰凍、fr 冰霜層數、sk 感電）、03_actors（e.stun）、15_skill（e.db.slow）。
 * ============================================================ */
(function () {
  'use strict';
  const ST = 'x2_st', WN = 'x2_wn', HH = () => G.HERO_H, S = y => G.SC.depth(y), AF = () => G.AFX;
  const on = () => { const F = AF(); return !!(F && F.ok(ST, 'freeze') && F.ok(ST, 'chill')); };
  const hgt = e => HH() * (e.ratio || 1) * S(e.y);
  const slowed = e => !!(e.db && e.db.slow > 0 && ((e.db.slowT || 0) > 0 || (e.slowT || 0) > 0));
  function shatter(e, h) { const F = AF(); F && F.play(ST, 'freeze', { x: e.x, y: e.y + h * 0.04, size: h * 1.3, by: 'h', anc: 'b', fr: [6, 11], tpf: 3, a: 0.95 }); }
  function draw() { const F = AF(); if (!F || !G.E || (G.STFX_V2 && G.STFX2)) return; let okv, okSv; const OK = () => okv === undefined ? (okv = on()) : okv, OKS = () => okSv === undefined ? (okSv = F.ok(ST, 'stun')) : okSv;   /* 有敵人帶狀態時才去載圖集 */
    for (const e of G.E) { const s = e.st2, m = e._sf || (e._sf = { fz: 0, st: 0, s0: 0, sd: Math.random() * 60 | 0 }), dead = e.st === 'dead', h = hgt(e);
      const frz = !!(s && s.frz > 0) && !dead;
      if ((frz || m.fz || (!dead && ((s && s.fr > 0) || slowed(e)))) && OK()) {
        if (frz) { if (!m.fz) m.fz = G.t || 1; const el = G.t - m.fz, fi = el < 12 ? Math.floor(el / 3) : 4 + Math.floor(el / 10) % 2;   /* 結冰 4 格 → 凍住 2 格循環 */
          F.fr(ST, 'freeze', fi, e.x, e.y + h * 0.04, { size: h * 1.3, by: 'h', anc: 'b', a: 0.92 }); }
        else if (m.fz) { m.fz = 0; shatter(e, h); }   /* 解凍或凍死：碎裂 */
        else if (!dead && ((s && s.fr > 0) || slowed(e))) { const n = s && s.fr > 0 ? Math.min(3, s.fr) : 1, fi = Math.floor((G.t + m.sd) / 5) % 8;   /* 冰霜／緩速：腳下結霜循環 */
          F.fr(ST, 'chill', fi, e.x, e.y + h * 0.05, { size: h * 1.05, by: 'w', anc: 'b', a: 0.5 + 0.15 * n }); } }
      /* 暈眩／麻痺 */
      const sn = !dead && !frz && e.stun > 0 && e.stun < 1e8 && !(e._an && e._an.u > G.t);   /* r3.433.0：外傳怪物登場／咆哮動作借 stun 鎖住，不是暈眩 */   /* r3.267.0：城戰演出用 stun＝十億當演出鎖，不畫暈眩 */ if (sn && !m.st) m.s0 = e.stun; m.st = sn ? 1 : 0;
      if (!sn || m.s0 < 40 || G.BOSS && G.BOSS.isBossLike && G.BOSS.isBossLike(e)) continue;   /* r3.625.0：頭目的暈眩／麻痺改在血條下方用文字標籤（26_boss），頭上不畫星星／電 */
      const fade = Math.min(1, e.stun / 12);
      if (s && s.sk > 0 && F.ok(WN, 'yr_coil')) { const fi = Math.floor((G.t + m.sd) / 3) % 4;   /* 麻痺：全身纏雷 */
        F.fr(WN, 'yr_coil', fi, e.x, e.y - h * 0.5, { size: h * 1.05, by: 'w', ang: Math.PI / 2, a: 0.9 * fade, add: 1 });
        if (G.t % 16 < 10 && G.txt) G.txt('麻痺', e.x, e.y - h * 1.18, 11, '#c9a8ff', 'center'); }
      else if (OKS()) { const fi = Math.floor((G.t + m.sd) / 4) % 8; F.fr(ST, 'stun', fi, e.x, e.y - h * 1.04, { size: h * 1.0, by: 'w', a: 0.95 * fade }); } } }   /* 暈眩：頭上繞星＋人魂 */
  const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); try { draw(); } catch (x) { console.warn('stfx', x); } return r; };
  G.STFX = { on, draw };
})();
