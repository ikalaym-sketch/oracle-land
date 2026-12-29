/* ==========================================================================
 * 神諭之地 重製版 — 162_fx3.js
 * Version : r3.863.0  (2026-12-29)　六武器秘傳／奧義／技的特效與運鏡重做；14 張地圖改成分層（遠近縮放、建築不變形）；神社內殿與收容版同步
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.355.0  (2026-12-01)　WebGL 特效第一批：受擊邊緣光（取代染色剪影）、一閃／奧義黑白瞬間（只留紅）、重擊衝擊波、換場水墨暈染
 * 舊版    : r3.196.0  (2026-11-28)　r3.196.0：妖怪倒下散灰燼；秘傳演出時傷害改成右側累計數字
 * 舊版    : r3.189.0  (2026-11-28)　r3.189.0：秘傳招名提示改成演出的一部分（左下大字滑入＋上方黑邊中央），不再被黑邊蓋住
 * 變更    : r3.170.0 新增。特效第三版的受擊反應（先套打刀當樣板；111_katana_fx 命中時寫入 e._hf）。
 *           ・染色外光：被打的瞬間，妖怪身後多一圈武器色的輪廓光（放大 6% 的剪影），0.15 秒淡掉。
 *           ・染色閃光：身上疊一層武器色（取代純白閃）。
 *           ・壓扁回彈：被打瞬間橫向拉寬、縱向壓扁，往刀的方向位移幾個像素後彈回（頭目不壓扁）。
 *           ・效能：剪影染色只在受擊的 9 格內做，共用一張離屏畫布。
 * 依賴    : 03_actors（G.drawOni、e._fx3）、12_anim（ANIM.white）、111_katana_fx（e._hf）。
 * ========================================================================== */
'use strict';
(function () {
  const A = G.ANIM, ctx = G.ctx; if (!A || !A.white || !G.drawOni) return;
  const cv = document.createElement('canvas'), cx = cv.getContext('2d'), LIFE = 9;
  function tint(u, fr, col) { const w = A.white(u, fr); if (!w) return null; cv.width = fr[2]; cv.height = fr[3]; cx.globalCompositeOperation = 'source-over'; cx.drawImage(w, 0, 0, fr[2], fr[3]); cx.globalCompositeOperation = 'source-in'; cx.fillStyle = 'rgb(' + col + ')'; cx.fillRect(0, 0, fr[2], fr[3]); return cv; }
  function sil(e, im, k, al, op) { const [u, fr, sc0] = e._fx3, sc = sc0 * (fr[8] || 1), w = fr[2] * sc * k, h = fr[3] * sc * k, ox = fr[4] * sc, oy = fr[5] * sc, mx = e.x - ox + fr[2] * sc / 2, my = e.y - oy + fr[3] * sc / 2;
    ctx.save(); ctx.globalAlpha = al; ctx.globalCompositeOperation = op; if (e.face < 0) { ctx.translate(e.x * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(im, mx - w / 2, my - h / 2, w, h); ctx.restore(); }
  /* r3.176.0：鐵砲（沒有走 111 的命中轉接）也有受擊染色——主角出招中命中時補上火藥色 */
  (function hk() { const VX = G.VX; if (!VX || !VX.impact) return setTimeout(hk, 60); const im = VX.impact; VX.impact = function (e) { const r = im.apply(this, arguments);
      try { if (e && G.H.act && G.WPN.curId() === 'teppo' && !(e._hf && e._hf.t === G.t)) e._hf = { t: G.t, c: '240,128,48', pw: 1.2, d: G.H.face }; } catch (x) {} return r; }; })();
  /* r3.177.0：秘傳演出時上下出現黑邊（電影寬螢幕感），演完收回 */
  let bar = 0; const ud0 = G.UI.draw; G.UI.draw = function () { const r = ud0.apply(this, arguments); const on = G.mode === 'play' && G.H.act && (G.H.act.cin || G.H.act.mvx && (G.H.act.mvx.hd || G.H.act.mvx.ul)) ? 1 : 0; bar += (on - bar) * 0.18;
    if (bar > 0.02) { const h = 30 * bar; ctx.fillStyle = '#050406'; ctx.fillRect(0, 0, G.LW, h); ctx.fillRect(0, G.LH - h, G.LW, h); }
    /* r3.189.0：秘傳招名——原本的橫幅被上方黑邊蓋住，改成演出的一部分：發動時左下大字滑入，之後留在上方黑邊中央 */
    { const a = G.H.act, hd = G.mode === 'play' && a && a.mvx && a.mvx.hd ? a : null, B = G.UI.ban;
      if (hd && ttl.a !== hd) { ttl.a = hd; ttl.t0 = G.t; ttl.n = hd.mvx.def.n || ''; ttl.sub = ''; }
      if (B && typeof B.text === 'string' && B.text.indexOf('秘傳・') === 0 && hd) { ttl.sub = B.sub || ''; G.UI.ban = null; }
      if (hd && ttl.n) { const u = G.t - ttl.t0, LW = G.LW, LH = G.LH;
        if (bar > 0.4) { ctx.globalAlpha = Math.min(1, (bar - 0.4) * 3); G.txt('秘傳・' + ttl.n, LW / 2, 16, 12, '#e8c878', 'center', G.FONT_S, 900); ctx.globalAlpha = 1; }
        if (u < 64) { const k = Math.min(1, u / 8), e = 1 - Math.pow(1 - k, 3), al = u < 46 ? e : Math.max(0, 1 - (u - 46) / 18), x = 28 - (1 - e) * 60, y = LH - 30 - 40; ctx.save(); ctx.globalAlpha = al;
          const g = ctx.createLinearGradient(0, 0, LW * 0.5, 0); g.addColorStop(0, 'rgba(5,4,6,0.78)'); g.addColorStop(1, 'rgba(5,4,6,0)'); ctx.fillStyle = g; ctx.fillRect(0, y - 30, LW * 0.5, 62);
          ctx.fillStyle = '#e8c878'; ctx.fillRect(x, y + 17, (LW * 0.3) * e, 1.5); ctx.fillRect(x, y - 22, 3, 36);
          G.txt('秘　傳', x + 12, y - 15, 11, '#e8c878', 'left', G.FONT_S, 900); G.txt(ttl.n, x + 12, y + 5, 26, '#fff6e2', 'left', G.FONT_S, 900);
          if (ttl.sub) G.txt(ttl.sub, x + 12, y + 28, 10, '#e8c878', 'left', G.FONT, 700); ctx.restore(); } }
      else if (!hd) ttl.a = null; }
    return r; };
  const ttl = { a: null, t0: 0, n: '', sub: '' };
  /* r3.196.0：妖怪倒下時從腳邊往上散一陣灰燼與塵（原本只有整隻淡出） */
  (function ash() { if (!G.drawOni) return setTimeout(ash, 50); const d1 = G.drawOni; G.drawOni = function (e) { if (e && e.st === 'dead' && !e._ash && !e.boss && G.KF && G.KF.use) { e._ash = 1; const x = e.x, y = e.y, r = e.ratio || 1; G.STORY.later(10, () => { try { G.KF.use('lance', () => { G.KF.puff(x, y, 0.8 * r, 26); G.KF.motes(x, y, 0.3 * r, 10, { up: 1.4, sp: 0.5, life: 44, rx: 0.5 * r }); }); G.KF.use('ember', () => G.KF.embers(x, y, 0.3 * r, 5, { sp: 0.5, life: 40 })); } catch (x2) {} }); } return d1.apply(this, arguments); }; })();
  /* r3.196.0：秘傳演出時，一顆顆傷害數字改成右側一個累計數字（原本疊在一起、被黑邊蓋住） */
  const acc = { a: null, v: 0, n: 0, t: 0, crit: 0, end: 0 };
  (function accHk() { if (!G.damageOni) return setTimeout(accHk, 50); const dm1 = G.damageOni; G.damageOni = function (e) { const A = G.H.act, hd = A && A.mvx && A.mvx.hd && G.mode === 'play', hp0 = e ? e.hp : 0, n0 = G.NUMS.length, r = dm1.apply(this, arguments);
      if (hd && e && e.hp < hp0) { if (acc.a !== A) { acc.a = A; acc.v = 0; acc.n = 0; } acc.v += hp0 - Math.max(0, e.hp); acc.n++; acc.t = G.t; const nm = G.NUMS[G.NUMS.length - 1]; if (nm && nm.crit && (G.NUMS.length > n0 || nm.pop === G.t)) acc.crit = G.t; acc.end = G.t + 70;
        for (let i = G.NUMS.length - 1; i >= 0; i--) { const n = G.NUMS[i]; if (!n.hurt && !n.gold && !n.heal) G.NUMS.splice(i, 1); } }
      return r; };
    const ud1 = G.UI.draw; G.UI.draw = function () { const r = ud1.apply(this, arguments); if (!(acc.end > G.t) || !acc.n) return r; if (G.INK && G.INK.totT > acc.t) acc.end = Math.min(acc.end, G.INK.totT + 12);   /* 場上的合計砸下來了：右側收掉 */ if (G.INK && G.INK.side) G.INK.side(acc.n, acc.v, G.t - acc.t, Math.max(0, Math.min(1, (acc.end - G.t) / 14))); return r; }; })();
  const d0 = G.drawOni; G.drawOni = function (e) { const h = e && e._hf, age = h ? G.t - h.t : 99;
    if (!h || age < 0 || age >= LIFE || !e._fx3 || e.bb || e.st === 'dead') return d0.apply(this, arguments);
    const q = age / LIFE, a = (1 - q) * (1 - q) * (h.k || 1), pw = h.pw || 1, GX = G.GLFX && G.GLFX.on() ? G.GLFX : null; let im = null; if (!GX) try { im = tint(e._fx3[0], e._fx3[1], h.c); } catch (x) {}   /* r3.355.0：WebGL 時改邊緣光（220），不畫染色剪影 */
    if (im) sil(e, im, 1.06 + 0.02 * pw, 0.75 * a * (e.alpha === undefined ? 1 : e.alpha), 'source-over');
    const big = e.boss || (e.ratio || 1) > 1.6, sq = big ? 0 : 0.07 * pw * a * Math.cos(age * 0.9), dx = big ? 0 : h.d * 2.2 * pw * a;
    ctx.save(); ctx.translate(e.x + dx, e.y); ctx.scale(1 + sq, 1 - sq); ctx.translate(-e.x, -e.y);
    let r; const args = arguments, self = this; try { r = GX ? G.GLR.rim(GX.rimSet(e._fx3[0]), h.c.split(',').map(v => Math.min(1, (+v + 40) / 255)), Math.min(1, 0.9 * a * pw + 0.15), () => d0.apply(self, args)) : d0.apply(this, arguments); } finally { ctx.restore(); }
    if (im && e._fx3) { try { im = tint(e._fx3[0], e._fx3[1], h.c); sil(e, im, 1, 0.55 * a, 'lighter'); } catch (x) {} }
    return r; };
})();
