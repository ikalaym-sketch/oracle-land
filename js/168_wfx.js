/* ==========================================================================
 * 神諭之地 — 168_wfx.js
 * 版本    : r3.896.0  (2027-01-03)　修練與天命重新規劃：基礎、進階、輔助、身法、天命各 10 項，舊點數退回，巔峰每級多 1 點技能點；進階頁也有圓圈；跳過鍵只在說話時出現；回到標題的確認畫面修正
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 近戰普攻特效、武技與狀態特效
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           1510　162_fx3
 *           1540　168_wfx
 *           1560　170_wskill
 *           1580　172_stfx
 *           2940　324_stfx2
 * ========================================================================== */

/* ■ 162_fx3
 * 說明    : 特效第三版的受擊反應（先套打刀當樣板；111_katana_fx 命中時寫入 e._hf）。
 *           ・染色外光：被打的瞬間，妖怪身後多一圈武器色的輪廓光（放大 6% 的剪影），0.15 秒淡掉。
 *           ・染色閃光：身上疊一層武器色（取代純白閃）。
 *           ・壓扁回彈：被打瞬間橫向拉寬、縱向壓扁，往刀的方向位移幾個像素後彈回（頭目不壓扁）。
 *           ・效能：剪影染色只在受擊的 9 格內做，共用一張離屏畫布。
 * 依賴    : 03_actors（G.drawOni、e._fx3）、12_anim（ANIM.white）、111_katana_fx（e._hf）。
 */
G.MOD(1510, '162_fx3', (function () {
  'use strict';
  const A = G.ANIM, ctx = G.ctx; if (!A || !A.white || !G.drawOni) return;
  const cv = document.createElement('canvas'), cx = cv.getContext('2d'), LIFE = 9;
  function tint(u, fr, col) { const w = A.white(u, fr); if (!w) return null; cv.width = fr[2]; cv.height = fr[3]; cx.globalCompositeOperation = 'source-over'; cx.drawImage(w, 0, 0, fr[2], fr[3]); cx.globalCompositeOperation = 'source-in'; cx.fillStyle = 'rgb(' + col + ')'; cx.fillRect(0, 0, fr[2], fr[3]); return cv; }
  function sil(e, im, k, al, op) { const [u, fr, sc0] = e._fx3, sc = sc0 * (fr[8] || 1), w = fr[2] * sc * k, h = fr[3] * sc * k, ox = fr[4] * sc, oy = fr[5] * sc, mx = e.x - ox + fr[2] * sc / 2, my = e.y - oy + fr[3] * sc / 2;
    ctx.save(); ctx.globalAlpha = al; ctx.globalCompositeOperation = op; if (e.face < 0) { ctx.translate(e.x * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(im, mx - w / 2, my - h / 2, w, h); ctx.restore(); }
  /* r3.176.0：鐵砲（沒有走 111 的命中轉接）也有受擊染色——主角出招中命中時補上火藥色 */
  (function hk() { const VX = G.VX; if (!VX || !VX.impact) return G.WAIT(hk, 60); const im = VX.impact; VX.impact = function (e) { const r = im.apply(this, arguments);
      try { if (e && G.H.act && G.WPN.curId() === 'teppo' && !(e._hf && e._hf.t === G.t)) e._hf = { t: G.t, c: '240,128,48', pw: 1.2, d: G.H.face }; } catch (x) {} return r; }; })();
  /* r3.177.0：秘傳演出時上下出現黑邊（電影寬螢幕感），演完收回 */
  let bar = 0; const ud0 = G.UI.draw; G.UI.draw = function () { const on = G.mode === 'play' && G.H.act && (G.H.act.cin || G.H.act.mvx && (G.H.act.mvx.hd || G.H.act.mvx.ul)) ? 1 : 0; bar += (on - bar) * 0.18;
    if (bar > 0.02) { const h = 30 * bar; ctx.fillStyle = '#050406'; ctx.fillRect(0, 0, G.LW, h); ctx.fillRect(0, G.LH - h, G.LW, h); }
    const r = ud0.apply(this, arguments);   /* 黑邊畫在血條、按鍵下面，不會把字切掉 */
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
  (function ash() { if (!G.drawOni) return G.WAIT(ash, 50); const d1 = G.drawOni; G.drawOni = function (e) { if (e && e.st === 'dead' && !e._ash && !e.boss && G.KF && G.KF.use) { e._ash = 1; const x = e.x, y = e.y, r = e.ratio || 1; G.STORY.later(10, () => { try { G.KF.use('lance', () => { G.KF.puff(x, y, 0.8 * r, 26); G.KF.motes(x, y, 0.3 * r, 10, { up: 1.4, sp: 0.5, life: 44, rx: 0.5 * r }); }); G.KF.use('ember', () => G.KF.embers(x, y, 0.3 * r, 5, { sp: 0.5, life: 40 })); } catch (x2) {} }); } return d1.apply(this, arguments); }; })();
  /* r3.196.0：秘傳演出時，一顆顆傷害數字改成右側一個累計數字（原本疊在一起、被黑邊蓋住） */
  const acc = { a: null, v: 0, n: 0, t: 0, crit: 0, end: 0 };
  (function accHk() { if (!G.damageOni) return G.WAIT(accHk, 50); const dm1 = G.damageOni; G.damageOni = function (e) { const A = G.H.act, hd = A && A.mvx && A.mvx.hd && G.mode === 'play', hp0 = e ? e.hp : 0, n0 = G.NUMS.length, r = dm1.apply(this, arguments);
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
}));

/* ■ 168_wfx
 * 內容    : 打刀／野太刀／薙刀／長槍的普攻特效：
 *           ・軌跡＝每段普攻各自設計的弧線，寬度等於刀身（外緣實、往握柄漸淡），不描邊、沒有白芯。
 *           ・距離依武器：打刀 1.3、野太刀 1.85、薙刀 2.05、長槍 2.0 個身高（判定距離同步調整，見 55_wpn_v2）。
 *           ・主題粒子：打刀＝水（水片＋水珠）、野太刀＝火（寬窄高矮不一、會擺動的火舌＋火星）、
 *             薙刀＝風與葉（葉片、桿影、柄尾軌跡）、長槍＝紫電（槍尖細光、速度線、流線、短電光、人影殘像、往前滑一步）。
 *           ・命中：各主題的小碎光；敵人整隻染色調淡。
 *           只接管「普攻」；招式、技、特技、秘傳仍走 111／116 原本的畫法。
 * 依賴    : 111_katana_fx（G.KF.K／add）、116_yari_fx、03_actors、13_weapons。由 111 的 smear／stab、116 的 spear／swing 入口轉進來。
 */
G.MOD(1540, '168_wfx', (function () {
  'use strict';
G.WFX = (function () {
  const TAU = 6.2832, rnd = G.FN.rnd, K = y => G.KF.K(y), add = function () { return G.KF.add.apply(G.KF, arguments); }, wid = () => G.WPN.curId();
  /* 每把武器：色、刀身佔半徑的比例（in＝內緣）、攻擊距離 R（身高倍數）、普攻各段的弧（a0→a1、壓扁 sq、傾斜 rot） */
  const WP = G.DATA['168_wfx'].WP;
  /* r3.237.0：野太刀／長槍的手繪普攻素材（圖集 x2_wn，第一次揮刀才下載；還沒載好那一下用原本的程式畫法） */
  const W2 = 'x2_wn', AF = () => G.AFX, wn = c => { const F = AF(); return !!(F && F.ok(W2, c)); }, wp = (c, o) => { const F = AF(); return !!(F && F.play(W2, c, o)); };
  const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 2.4);
  const stepOf = () => { const n = (G.H.act && G.H.act.name) || ''; const m = /(\d)\D*$/.exec(n); return /finisher_2/.test(n) && wid() === 'naginata' ? 2 : /finish|fin/.test(n) ? 3 : m ? Math.min(2, Math.max(0, +m[1] - 1)) : -1; };
  function band(ctx, P, h, t, Rin, Rout, col, hi, A) { const N = 20, sp = h - t; if (Math.abs(sp) < 0.03) return;
    for (let i = 0; i < N; i++) { const q0 = i / N, q1 = (i + 1) / N, a0 = t + sp * q0, a1 = t + sp * q1, nar = q => q > 0.86 ? (q - 0.86) / 0.14 : 0, ri0 = Rin + (Rout - Rin) * nar(q0) * 0.9, ri1 = Rin + (Rout - Rin) * nar(q1) * 0.9;
      const o0 = P(a0, Rout), o1 = P(a1, Rout), i0 = P(a0, ri0), i1 = P(a1, ri1), am = (a0 + a1) / 2, gi = P(am, Rin), go = P(am, Rout), al = A * (0.06 + 0.94 * Math.pow(q1, 1.5));
      const g = ctx.createLinearGradient(gi[0], gi[1], go[0], go[1]); g.addColorStop(0, 'rgba(' + col + ',0)'); g.addColorStop(0.6, 'rgba(' + col + ',' + al * 0.32 + ')'); g.addColorStop(1, 'rgba(' + col + ',' + al + ')');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(o0[0], o0[1]); ctx.lineTo(o1[0], o1[1]); ctx.lineTo(i1[0], i1[1]); ctx.lineTo(i0[0], i0[1]); ctx.closePath(); ctx.fill();
      if (q0 > 0.5) { ctx.strokeStyle = 'rgba(' + hi + ',' + al * (q1 - 0.5) * 1.8 + ')'; ctx.lineWidth = Math.max(0.7, (Rout - Rin) * 0.05); ctx.beginPath(); ctx.moveTo(o0[0], o0[1]); ctx.lineTo(o1[0], o1[1]); ctx.stroke(); } } }
  function leaf(ctx, x, y, r, s, col, a) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * 0.55, s, 0); ctx.quadraticCurveTo(0, s * 0.55, -s, 0); ctx.fill(); ctx.restore(); }
  function part(ctx, l, x, y, v, a, k, f) { const s = l.s * k; ctx.save();
    if (l.k === 'flame') { const lifeQ = 1 - a, grow = Math.min(1, v / 4), H0 = s * l.ht * grow * (1 - lifeQ * 0.35), W0 = s * l.wd * (1 - lifeQ * 0.5), N = 9, Lp = [], Rp = [], lean = l.lean * (1 - lifeQ * 0.6);
      ctx.translate(x, y); for (let i = 0; i <= N; i++) { const q = i / N, wave = Math.sin(q * l.wl - v * l.fq * 1.4 + l.ph) * s * l.sw * q * q, cx2 = -l.tv[0] * H0 * lean * q * q + wave, cy2 = -H0 * q - l.tv[1] * H0 * lean * 0.4 * q * q, wq = W0 * 0.5 * (q < 0.22 ? 0.55 + q / 0.22 * 0.45 : Math.pow(1 - (q - 0.22) / 0.78, 1.25)) * (1 + 0.18 * Math.sin(q * 7 + v * l.fq * 2 + l.ph));
        Lp.push([cx2 - wq, cy2]); Rp.push([cx2 + wq, cy2]); }
      const tip = [(Lp[N][0] + Rp[N][0]) / 2, Lp[N][1]], g = ctx.createLinearGradient(0, 0, tip[0], tip[1]); g.addColorStop(0, 'rgba(255,226,146,' + a * 0.95 + ')'); g.addColorStop(0.45, 'rgba(250,142,54,' + a * 0.9 + ')'); g.addColorStop(0.85, 'rgba(196,60,26,' + a * 0.55 + ')'); g.addColorStop(1, 'rgba(150,40,20,0)'); ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(Lp[0][0], Lp[0][1]); for (let i = 1; i <= N; i++) ctx.lineTo(Lp[i][0], Lp[i][1]); for (let i = N; i >= 0; i--) ctx.lineTo(Rp[i][0], Rp[i][1]); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,246,206,' + a * 0.65 + ')'; ctx.beginPath(); ctx.moveTo(Lp[0][0] * 0.5, 0); for (let i = 1; i <= 5; i++) ctx.lineTo((Lp[i][0] * 0.45 + Rp[i][0] * 0.55 + Lp[i][0]) / 2, Lp[i][1]); for (let i = 5; i >= 0; i--) ctx.lineTo((Rp[i][0] + Lp[i][0] * 0.55 + Rp[i][0] * 0.45) / 2, Rp[i][1]); ctx.closePath(); ctx.fill(); }
    else if (l.k === 'dot') { ctx.globalAlpha = a; ctx.fillStyle = l.c; ctx.fillRect(x, y, s * 2.2, s); }
    else if (l.k === 'drop') { const vx = l.tv[0] * l.vx * 1.5 + l.ov[0] * l.out, vy = l.tv[1] * l.vx * 1.5 + l.ov[1] * l.out + 0.08 * v, ang = Math.atan2(vy, vx), st = 1 + Math.min(1.6, Math.hypot(vx, vy) * 0.5); ctx.translate(x, y); ctx.rotate(ang);
      ctx.globalAlpha = a * 0.55; ctx.fillStyle = 'rgb(120,176,226)'; ctx.beginPath(); ctx.moveTo(s * 0.6, 0); ctx.quadraticCurveTo(0, -s * 0.5, -s * 1.2 * st, 0); ctx.quadraticCurveTo(0, s * 0.5, s * 0.6, 0); ctx.fill();
      ctx.globalAlpha = a * 0.9; ctx.fillStyle = 'rgb(190,224,248)'; ctx.beginPath(); ctx.moveTo(s * 0.55, 0); ctx.quadraticCurveTo(0, -s * 0.36, -s * 0.8 * st, 0); ctx.quadraticCurveTo(0, s * 0.28, s * 0.55, 0); ctx.fill();
      ctx.globalAlpha = a; ctx.fillStyle = 'rgb(246,252,255)'; ctx.beginPath(); ctx.ellipse(s * 0.2, -s * 0.1, s * 0.2, s * 0.09, 0, 0, TAU); ctx.fill(); }
    else if (l.k === 'spike') { const grow = Math.min(1, v / 3), h = s * grow, w = s * 0.2, oa = Math.atan2(l.ov[1], l.ov[0]) + l.tilt, sh = a < 0.35 ? (0.35 - a) / 0.35 : 0; ctx.translate(x + l.ov[0] * sh * s * 0.6, y + l.ov[1] * sh * s * 0.6 + sh * sh * s); ctx.rotate(oa); const al = Math.min(1, a * 2.2);
      ctx.globalAlpha = al * 0.92; ctx.fillStyle = 'rgb(214,236,250)'; ctx.beginPath(); ctx.moveTo(-h * 0.25, -w); ctx.lineTo(h, 0); ctx.lineTo(-h * 0.25, w); ctx.lineTo(-h * 0.4, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgb(128,180,228)'; ctx.beginPath(); ctx.moveTo(-h * 0.25, w); ctx.lineTo(h, 0); ctx.lineTo(-h * 0.4, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(250,254,255,' + al + ')'; ctx.lineWidth = Math.max(0.7, s * 0.03); ctx.beginPath(); ctx.moveTo(-h * 0.4, 0); ctx.lineTo(h, 0); ctx.stroke(); }
    else if (l.k === 'ice') { ctx.translate(x, y); ctx.rotate(l.r0 + l.sp * v); ctx.globalAlpha = a * 0.9; ctx.fillStyle = 'rgb(206,232,250)'; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.38, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.38, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(130,180,226,' + a * 0.8 + ')'; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.38, 0); ctx.lineTo(0, s); ctx.closePath(); ctx.fill(); }
    else if (l.k === 'bolt') bolt(ctx, x, y, s, l.seed + Math.floor(v / 2) * 7.3, a);
    else leaf(ctx, x, y, (l.r0 || 0) + (l.sp || 0) * v, s, l.c, a * 0.9);
    ctx.restore(); }
  /* 小電光：折線，紫邊淡芯 */
  function bolt(ctx, x, y, s, seed, a, dir) { const r = i => { const t = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return t - Math.floor(t); }, ang = dir === undefined ? r(0) * TAU : dir + (r(0) - 0.5) * 0.5, n = 6, pts = [[x, y]]; let px = x, py = y;
    for (let i = 1; i <= n; i++) { const d = s / n, aa = ang + (r(i) - 0.5) * 2.1; px += Math.cos(aa) * d; py += Math.sin(aa) * d * 0.85; pts.push([px, py]); }
    const br = [pts[3]]; { let bx = pts[3][0], by = pts[3][1]; const ba = ang + (r(9) < 0.5 ? 1 : -1) * rnd(0.6, 1.1); for (let i = 1; i <= 3; i++) { const aa = ba + (r(10 + i) - 0.5) * 1.6; bx += Math.cos(aa) * s / 8; by += Math.sin(aa) * s / 8; br.push([bx, by]); } }
    const line = (P2, lw, col) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'miter'; ctx.lineCap = 'butt'; ctx.beginPath(); P2.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); };
    line(pts, Math.min(3.6, Math.max(2, s * 0.09)), 'rgba(96,60,200,' + a * 0.5 + ')'); line(pts, Math.min(2.2, Math.max(1.2, s * 0.05)), 'rgba(168,130,246,' + a * 0.95 + ')'); line(pts, Math.min(1.1, Math.max(0.6, s * 0.022)), 'rgba(250,246,255,' + a + ')');
    line(br, Math.max(1.4, s * 0.05), 'rgba(168,130,246,' + a * 0.85 + ')'); line(br, Math.max(0.6, s * 0.02), 'rgba(250,246,255,' + a * 0.9 + ')'); }
  /* 風線：短的、兩頭尖的流線，沿槍桿往前流，各自弧度不同 */
  function streak(ctx, x0, y0, len, bend, w, col, a, f) { const N = 12; for (let i = 0; i < N; i++) { const q0 = i / N, q1 = (i + 1) / N, yb = q => bend * Math.sin(q * Math.PI) + bend * 0.35 * Math.sin(q * TAU), lw = w * Math.sin(Math.PI * (q0 + q1) / 2); if (lw < 0.3) continue;
      ctx.strokeStyle = 'rgba(' + col + ',' + a * (0.35 + 0.65 * q1) + ')'; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0 + f * len * q0, y0 + yb(q0)); ctx.lineTo(x0 + f * len * q1, y0 + yb(q1)); ctx.stroke(); } }
  function arc(o, Rk0) { const w = WP[wid()] || WP.katana, st = o.free ? -1 : stepOf(), pre = st >= 0 && w.seq[st] ? w.seq[st] : null,   /* r3.230.0：o.free＝技／特技用，不套普攻的弧，可自訂 dur */ y = o.y, k = K(y), f = o.f || o.face || 1;
    const a0 = pre ? pre[0] : o.a0, a1 = pre ? pre[1] : o.a1, sq = pre ? pre[2] : (o.sq === undefined ? 0.6 : o.sq), rot = pre ? pre[3] : (o.rot || 0), Rk = pre ? w.R * (st === 3 ? 1.08 : 1) : Math.max(Rk0, w.R * 0.8), dur = o.free && o.dur ? o.dur : w.dur + (st === 3 ? 1 : 0), cs = Math.cos(rot), sn = Math.sin(rot);
    const span = a1 - a0, tl = Math.min(Math.abs(span), 2.3) * Math.sign(span), L = [], wk = wid();
    if (wk === 'naginata') { for (let i = 0; i < 8; i++) { const big = Math.random() < 0.3; L.push({ q: rnd(0.25, 1), rr: rnd(0.75, 1.02), vx: rnd(1.0, 2.4), out: rnd(0.2, 0.9), sp: rnd(-0.35, 0.35), r0: rnd(0, TAU), s: big ? rnd(0.15, 0.19) : rnd(0.1, 0.13), c: Math.random() < 0.3 ? '#e3d38c' : Math.random() < 0.5 ? '#8fc48a' : '#a9cf9e', k: 'leafT', life: rnd(22, 34) }); }   /* r3.236.0：葉片沿刀弧被甩出去 */
      for (let i = 0; i < 5; i++) L.push({ q: 1, rr: 1, ph: i / 5 * TAU, sp: rnd(0.25, 0.4), r0: rnd(0, TAU), s: rnd(0.1, 0.13), c: i % 2 ? '#8fc48a' : '#c9dfa6', k: 'swirl', life: 30, late: 2 }); }   /* 收刀時刀尖留一小團旋轉的葉子 */
    if (wk === 'nodachi') { for (let i = 0; i < 8; i++) { const big = Math.random(); L.push({ q: 0.18 + i / 8 * 0.8 + rnd(-0.04, 0.04), rr: rnd(0.5, 1), vx: rnd(0.0, 0.25), vy: rnd(-0.5, -0.15), s: 0.14 + 0.24 * big, wd: rnd(0.5, 1.25), ht: rnd(0.75, 1.7), ph: rnd(0, TAU), sw: rnd(0.25, 0.75), fq: rnd(0.45, 1.2), wl: rnd(1.6, 3.4), lean: rnd(0.5, 1.4), k: 'flame', life: rnd(14, 26) }); }
      for (let i = 0; i < 4; i++) L.push({ q: rnd(0.5, 1), rr: rnd(0.7, 1), vx: rnd(0.8, 2.0), vy: rnd(-1.2, 0.2), s: rnd(0.016, 0.03), c: Math.random() < 0.5 ? '#ffd28a' : '#ff9a4a', k: 'dot', life: 16 }); }
    if (wk === 'katana') { const ice = false; for (let i = 0; i < (ice ? 5 : 10); i++) { const big = Math.random(); L.push({ q: rnd(0.25, 1), rr: rnd(0.8, 1.02), vx: rnd(0.6, 2.4), vy: rnd(-1.3, 0.2), s: 0.045 + 0.13 * big * big, k: 'drop', life: rnd(14, 24), out: rnd(0.3, 1.4) }); }
      if (ice) { for (let i = 0; i < 9; i++) L.push({ q: 0.12 + i / 9 * 0.86 + rnd(-0.03, 0.03), rr: 1, vx: 0, vy: 0, s: rnd(0.16, 0.34), tilt: rnd(-0.35, 0.35), k: 'spike', life: rnd(18, 26), stay: 1 }); for (let i = 0; i < 6; i++) L.push({ q: rnd(0.3, 1), rr: rnd(0.85, 1), vx: rnd(0.3, 1.2), vy: rnd(-0.9, -0.1), s: rnd(0.05, 0.085), r0: rnd(0, TAU), sp: rnd(-0.35, 0.35), k: 'ice', life: rnd(18, 26), late: 8 }); } }
    if (wk === 'yari') for (let i = 0; i < 3; i++) L.push({ q: rnd(0.4, 1), rr: rnd(0.8, 1.05), vx: 0, vy: 0, s: rnd(0.16, 0.3), seed: Math.random() * 1e3, k: 'bolt', life: rnd(5, 8) });
    const spr = wk === 'nodachi' ? Math.abs(span) < 3.5 && wn('nd_slash') : wk === 'yari' ? wn('yr_bolt2') : false;
    const ring = wk === 'nodachi' && !spr && Math.abs(span) >= 3.5 && wn('nd_ring');   /* r3.237.0：大車輪等轉一圈的招式＝手繪火環 */
    if (ring) { const R = Rk * k, at = u2 => [o.follow ? G.H.x : o.x, y - (o.cy === undefined ? 0.55 : o.cy) * k, 0], tp = Math.max(1, Math.round(dur / 6));
      wp('nd_ring', { at, size: R * 2.15, by: 'w', fr: [0, 5], tpf: tp, flip: span * f < 0, fade: 1 }); wp('nd_ring', { at: u2 => at(u2 + 6 * tp), size: R * 2.15, by: 'w', fr: [6, 7], tpf: 3, delay: 6 * tp, flip: span * f < 0 }); }
    if (spr) { const R = Rk * k, cy0 = y - (o.cy === undefined ? 0.55 : o.cy) * k, sg = Math.sign(span) || 1, P0 = (a, r) => { const lx = Math.cos(a) * r, ly = Math.sin(a) * r * sq; return [o.x + (lx * cs - ly * sn) * f, cy0 + (lx * sn + ly * cs)]; };
      const tan = (a, r) => { const e1 = P0(a - 0.08 * sg, r), e2 = P0(a + 0.08 * sg, r); return [e2[0] - e1[0], e2[1] - e1[1]]; };
      for (let i = L.length - 1; i >= 0; i--) if (L[i].k === (wk === 'nodachi' ? 'flame' : 'bolt')) L.splice(i, 1);
      if (wk === 'nodachi') { const heavy = st === 3 || !!o.heavy, rr = R * 0.72, s2 = Math.min(Math.abs(span), 2.6), E0 = P0(a1 - sg * s2, rr), E1 = P0(a1, rr), Mid = P0(a1 - sg * s2 / 2, rr), M = [(E0[0] + E1[0]) / 2 * 0.65 + Mid[0] * 0.35, (E0[1] + E1[1]) / 2 * 0.65 + Mid[1] * 0.35], T = [E1[0] - E0[0], E1[1] - E0[1]], cr = T[0] * (Mid[1] - M[1]) - T[1] * (Mid[0] - M[0]), ch = Math.hypot(T[0], T[1]), sz = Math.max(1.35 * k, Math.min(2.2 * k, ch * 1.2)), ar = Math.max(-0.75, Math.min(0.75, Math.atan2(T[1], Math.abs(T[0])))), hx = Math.sign(T[0]) || f, fr0 = (M[0] - o.x) * f + Math.cos(ar) * sz * 0.48, need = R * 0.92 - fr0;
        if (need > 0) M[0] += f * need;   /* 刀光前緣推到判定距離附近（約 0.92 倍），看起來打得到的地方＝實際打得到的地方 */
        wp(heavy ? 'nd_slash2' : 'nd_slash', { x: M[0], y: M[1], size: sz, by: 'w', ang: hx > 0 ? ar : Math.PI - ar, sy: cr < 0 ? -1 : 1, tpf: 4, hold: 2 });   /* 角度限制在水平上下 43° 內，避免變成一條直線 */   /* 月牙刀光：前緣白金、尾端燒成火邊 */
        const n = heavy ? 4 : st === 1 ? 2 : 3, wide = heavy || st === 1;
        for (let i = 0; i < n; i++) { const q = 0.3 + 0.6 * i / Math.max(1, n - 1), b = heavy ? [o.x + f * k * (0.55 + 0.32 * i), y] : P0(a0 + span * q, R * rnd(0.6, 0.9));
          wp(wide ? 'fl_wide' : 'fl_tongue', { x: b[0], y: b[1], size: k * (wide ? 0.6 : 0.42), by: wide ? 'w' : 'h', anc: 'b', tpf: 3, delay: Math.round(dur * q * 0.8) + 2, flip: Math.random() < 0.5 }); } }   /* 火舌（第四段：地面竄起一排寬火） */
      else for (const q of [0.45, 0.75, 1]) { const b = P0(a0 + span * q, R * 0.95), T = tan(a0 + span * q, R);
        wp('yr_bolt2', { x: b[0], y: b[1], size: k * 0.75, by: 'w', ang: Math.atan2(T[1], T[0]), sy: Math.random() < 0.5 ? -1 : 1, tpf: 2, delay: Math.round(dur * q * 0.8) }); } }   /* 長槍橫掃：沿槍尖弧線貼短雷光 */
    add(dur + 40, 'o', (ctx, u) => { const cx = o.follow ? G.H.x : o.x, cy = y - (o.cy === undefined ? 0.55 : o.cy) * k, R = Rk * k;
      const P = (a, r) => { const lx = Math.cos(a) * r, ly = Math.sin(a) * r * sq; return [cx + (lx * cs - ly * sn) * f, cy + (lx * sn + ly * cs)]; };
      const hq = ease(u / dur), h = a0 + span * hq, fade = u > dur ? Math.max(0, 1 - (u - dur) / 9) : 1, tt = u > dur ? h - tl * fade : h - tl * Math.min(1, hq * 1.5), t = span > 0 ? Math.max(a0, tt) : Math.min(a0, tt);
      if (fade > 0) { const iceK = false; if (!(spr && wk === 'nodachi') && !ring) band(ctx, P, h, t, R * w.in, R, iceK ? '208,236,252' : w.c, w.hi, w.A * (0.3 + 0.7 * fade));
        if (wk === 'katana' && !iceK) { const N = 26, sp2 = h - t; ctx.fillStyle = 'rgba(150,200,240,' + 0.55 * fade + ')'; ctx.beginPath(); for (let i2 = 0; i2 <= N; i2++) { const q = i2 / N, aa = t + sp2 * q, wv = 1 + (0.035 + 0.05 * q) * Math.sin(q * 17 + u * 0.9) + 0.03 * Math.sin(q * 41 - u * 1.3), p2 = P(aa, R * (1.0 + 0.07 * q) * wv); i2 ? ctx.lineTo(p2[0], p2[1]) : ctx.moveTo(p2[0], p2[1]); } for (let i2 = N; i2 >= 0; i2--) { const q = i2 / N, p2 = P(t + sp2 * q, R * 0.97); ctx.lineTo(p2[0], p2[1]); } ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(244,252,255,' + 0.8 * fade + ')'; ctx.lineWidth = Math.max(0.8, k * 0.014); ctx.beginPath(); for (let i2 = Math.floor(N * 0.45); i2 <= N; i2++) { const q = i2 / N, aa = t + sp2 * q, wv = 1 + (0.035 + 0.05 * q) * Math.sin(q * 17 + u * 0.9) + 0.03 * Math.sin(q * 41 - u * 1.3), p2 = P(aa, R * (1.0 + 0.07 * q) * wv); i2 > Math.floor(N * 0.45) ? ctx.lineTo(p2[0], p2[1]) : ctx.moveTo(p2[0], p2[1]); } ctx.stroke(); }
        if (w.pole) { const P2 = (a, r) => P(a + Math.PI, r * 0.38); band(ctx, P2, h, span > 0 ? Math.max(a0, h - tl * 0.5) : Math.min(a0, h - tl * 0.5), R * 0.86, R, w.c, w.hi, w.A * 0.3 * fade);
          const hp = P(h, R * 0.7), hb = P(h + Math.PI, R * 0.38); ctx.strokeStyle = 'rgba(' + w.c + ',' + 0.25 * fade + ')'; ctx.lineWidth = Math.max(0.8, k * 0.012); ctx.beginPath(); ctx.moveTo(hp[0], hp[1]); ctx.lineTo(hb[0], hb[1]); ctx.stroke(); } }
      for (const l of L) { const born = dur * l.q * 0.8 + (l.late || 0); if (u < born) continue; const v = u - born, a = Math.max(0, 1 - v / (l.life || 26)); if (a <= 0) continue; const ang = a0 + span * l.q, b = P(ang, R * (l.rr || 1));
        if (!l.tv) { const b2 = P(ang + 0.06 * Math.sign(span), R * (l.rr || 1)), c0 = P(ang, 0), tl2 = Math.hypot(b2[0] - b[0], b2[1] - b[1]) || 1, ol = Math.hypot(b[0] - c0[0], b[1] - c0[1]) || 1; l.tv = [(b2[0] - b[0]) / tl2, (b2[1] - b[1]) / tl2]; l.ov = [(b[0] - c0[0]) / ol, (b[1] - c0[1]) / ol]; }
        if (l.k === 'leafT') { const d = v * (1 - v / 90) * k / 60; leaf(ctx, b[0] + (l.tv[0] * l.vx * 1.4 + l.ov[0] * l.out) * d, b[1] + (l.tv[1] * l.vx * 1.4 + l.ov[1] * l.out) * d + 0.012 * v * v, l.r0 + l.sp * v, l.s * k, l.c, a * 0.95); continue; }
        if (l.k === 'swirl') { const an = l.ph + l.sp * v, r = k * (0.18 + 0.12 * Math.sin(v * 0.2)); leaf(ctx, b[0] + Math.cos(an) * r, b[1] + Math.sin(an) * r * 0.45 - v * 0.012 * k, an + l.r0, l.s * k, l.c, a * 0.9); continue; }
        if (l.k === 'drop') part(ctx, l, b[0] + (l.tv[0] * l.vx * 1.5 + l.ov[0] * l.out) * v, b[1] + (l.tv[1] * l.vx * 1.5 + l.ov[1] * l.out) * v + 0.04 * v * v, v, a, k, f);
        else if (l.stay) part(ctx, l, b[0], b[1], v, a, k, f);
        else part(ctx, l, b[0] + f * l.vx * v * 1.4, b[1] + l.vy * v + (l.k === 'flame' ? 0 : 0.03 * v * v), v, a, k, f); } }); }
  /* ---------- 長槍四種 ---------- */
  const ghost = () => { try { const u = G.WPN.unit(), fr = G.heroFrame(); if (u && fr) G.FX.push({ k: 'ghost', u: u.key, fr, x: G.H.x, y: G.H.y, face: G.H.face, s: G.SC.depth(G.H.y) * G.WPN.actK(G.H.act && G.H.act.name), t: 0, life: 9 }); } catch (e) { } };
  const slide = (f, k, n, d) => { let sl = n; const go = () => { if (sl-- > 0) { const nx = G.H.x + f * d * k; if (G.SC.walkable(nx, G.H.y)) G.H.x = nx; G.STORY.later(1, go); } }; go(); };
  function thrust(o) { const w = WP.yari, f = o.face || o.f || 1, y = o.y, k = K(y), reach = Math.max(o.len || 1.8, w.R) * k, hx = o.x + f * 0.1 * k, hy = y - (o.cy || 0.55) * k;
    if (!o.ns) { ghost(); slide(f, k, 3, 0.08); }   /* r3.235.0：招式呼叫時不額外往前滑（招式自己有位移） */
    const SL = []; for (let i = 0; i < 4; i++) SL.push({ dy: rnd(-0.6, 0.3) * k, x0: rnd(-0.3, 0.5) * k, len: rnd(0.4, 0.9) * k, sp: rnd(0.18, 0.3) * k, t0: i * 0.8 });
    const WL = [], nW = 3 + (Math.random() < 0.5 ? 1 : 0); for (let i = 0; i < nW; i++) WL.push({ t0: i * 1.1, p0: rnd(0.02, 0.28), len: rnd(0.55, 0.95) * k, sp: rnd(0.2, 0.32) * k, dy: rnd(-0.16, 0.16) * k, bend: rnd(0.05, 0.13) * k * (Math.random() < 0.5 ? -1 : 1), w: rnd(0.022, 0.034) * k, life: rnd(8, 11) });
    const BL = []; for (let i = 0; i < 4; i++) BL.push({ t0: 1 + i * 0.8, p: rnd(0.75, 1.04), dy: rnd(-0.1, 0.1) * k, s: rnd(0.16, 0.3) * k, seed: Math.random() * 1e3, life: rnd(6, 10) }); const SB = Math.random() * 1e3;
    const D = []; for (let i = 0; i < 4; i++) D.push({ vx: rnd(0.5, 1.6), vy: rnd(-0.8, -0.2), s: rnd(0.03, 0.05) });
    const spr = wn('yr_bolt'); if (spr) { WL.length = 0; BL.length = 0;   /* r3.237.0：手繪雷光取代程式畫的折線 */
      wp('yr_coil', { x: hx + f * reach * 0.3, y: hy, size: reach * 0.7, by: 'w', flip: f < 0, tpf: 2, a: 0.85 });
      wp('yr_bolt', { x: hx + f * reach, y: hy, size: reach * 1.05, by: 'w', anc: [0.04, 0.5], flip: f > 0, tpf: 2, hold: 1, delay: 1 }); }
    add(20, 'o', (ctx, u) => { const ex = ease(u / 2), tx = hx + f * reach * ex, a = u < 4 ? 1 : Math.max(0, 1 - (u - 4) / 6);
      for (const d of D) { const al = Math.max(0, 1 - u / 16) * 0.4; ctx.fillStyle = 'rgba(190,172,150,' + al + ')'; ctx.beginPath(); ctx.arc(o.x - f * d.vx * u * 1.2, y + d.vy * u * 0.6, d.s * k * (1 + u / 10), 0, TAU); ctx.fill(); }
      for (const s2 of SL) { const v = u - s2.t0; if (v < 0 || v > 6) continue; const al = (1 - v / 6) * 0.6, x1 = hx - f * (s2.x0 + s2.sp * v), x2 = x1 - f * s2.len, g = ctx.createLinearGradient(x1, 0, x2, 0); g.addColorStop(0, 'rgba(' + w.c + ',' + al + ')'); g.addColorStop(1, 'rgba(' + w.c + ',0)'); ctx.fillStyle = g; ctx.fillRect(Math.min(x1, x2), hy + s2.dy, Math.abs(x2 - x1), Math.max(1.2, k * 0.02)); }
      for (const l of WL) { const v = u - l.t0; if (v < 0 || v > l.life) continue; const al = Math.sin(Math.PI * Math.min(1, v / l.life)) * 0.8; streak(ctx, hx + f * (reach * l.p0 + l.sp * v), hy + l.dy, l.len, l.bend * (1 - v / l.life * 0.4), l.w, w.c, al, f); }
      if (a > 0) { const g = ctx.createLinearGradient(tx - f * 1.3 * k, 0, tx, 0); g.addColorStop(0, 'rgba(' + w.ac + ',0)'); g.addColorStop(0.6, 'rgba(' + w.c + ',' + 0.7 * a + ')'); g.addColorStop(1, 'rgba(' + w.hi + ',' + 0.95 * a + ')'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(tx - f * 1.3 * k, hy); ctx.lineTo(tx - f * 0.2 * k, hy - 0.045 * k); ctx.lineTo(tx, hy); ctx.lineTo(tx - f * 0.2 * k, hy + 0.045 * k); ctx.closePath(); ctx.fill();
        if (u >= 1 && u < 6) { const s3 = k * 0.26 * (1 - Math.abs(u - 3) / 3.2); ctx.fillStyle = 'rgb(' + w.hi + ')'; ctx.beginPath(); ctx.moveTo(tx - s3, hy); ctx.quadraticCurveTo(tx, hy, tx, hy - s3 * 0.5); ctx.quadraticCurveTo(tx, hy, tx + s3, hy); ctx.quadraticCurveTo(tx, hy, tx, hy + s3 * 0.5); ctx.quadraticCurveTo(tx, hy, tx - s3, hy); ctx.fill(); } }
      if (!spr && u >= 1 && u < 4) bolt(ctx, hx + f * reach * 0.55, hy, reach * 0.42, SB + Math.floor(u / 2) * 3.1, (1 - (u - 1) / 3) * 0.8, f > 0 ? 0 : Math.PI);
      for (const b of BL) { const v = u - b.t0; if (v < 0 || v > b.life) continue; bolt(ctx, hx + f * reach * b.p, hy + b.dy, b.s, b.seed + Math.floor(v / 2) * 7.3, 1 - v / b.life); } }); }
  /* 命中：各武器主題的小碎光（取代原本整片的冰晶狀爆開） */
  function hit(e, z, pw) { const wk = wid(), w = WP[wk]; if (!w || !e) return false; const k = K(e.y), x = e.x, y = e.y - z * k - (e.lz || 0), f = G.H.face, n = Math.min(7, 3 + Math.round(pw * 1.5)), L = [];
    for (let i = 0; i < n; i++) { const a = (f > 0 ? 0 : Math.PI) + rnd(-1.1, 1.1), sp = rnd(1.2, 3.2);
      if (wk === 'nodachi') L.push(i < 2 ? { k: 'flame', s: rnd(0.12, 0.26), wd: rnd(0.5, 1.2), ht: rnd(0.7, 1.4), ph: rnd(0, TAU), sw: rnd(0.2, 0.6), fq: rnd(0.5, 1.2), wl: rnd(1.6, 3.2), lean: rnd(0.4, 1), vx: rnd(-0.3, 0.3), vy: rnd(-0.5, -0.1), life: rnd(12, 20), tv: [-f, 0], ov: [f, 0] } : { k: 'dot', s: rnd(0.016, 0.03), c: Math.random() < 0.5 ? '#ffd28a' : '#ff9a4a', vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.6, life: 16 });
      else if (wk === 'katana') L.push({ k: 'drop', s: rnd(0.04, 0.1), vx: 1, out: 0, tv: [Math.cos(a) * sp * 0.66, Math.sin(a) * sp * 0.66 - 0.5], ov: [0, 0], life: rnd(12, 18) });
      else if (wk === 'yari') L.push(i < 3 ? { k: 'bolt', s: rnd(0.16, 0.3), seed: Math.random() * 1e3, vx: 0, vy: 0, life: rnd(5, 8), dx: rnd(-0.15, 0.25) * k * f, dy: rnd(-0.2, 0.2) * k } : { k: 'dot', s: rnd(0.014, 0.024), c: Math.random() < 0.5 ? '#e8dcff' : '#a886f6', vx: Math.cos(a) * sp * 1.3, vy: Math.sin(a) * sp, life: 12 });
      else L.push({ s: rnd(0.045, 0.075), c: Math.random() < 0.3 ? '#e3d38c' : '#a9cf9e', r0: rnd(0, TAU), sp: rnd(-0.3, 0.3), vx: Math.cos(a) * sp * 0.8, vy: Math.sin(a) * sp * 0.6 - 0.5, life: rnd(18, 28) }); }
    const hs = wk === 'nodachi' ? 'fire_hit' : wk === 'yari' ? 'yr_hit' : null;   /* r3.237.0：野太刀／長槍命中改用手繪爆光 */
    if (hs && G.t - (hit.t || -9) > 3) hit.n = 0; if (hs && hit.n < 2 && wn(hs) && wp(hs, { x, y, size: k * (wk === 'nodachi' ? 0.5 : 0.45) * (0.85 + 0.15 * Math.min(2, pw)), tpf: 2, ang: rnd(-0.4, 0.4) }) && (hit.n++, hit.t = G.t, 1)) for (let i = L.length - 1; i >= 0; i--) if (L[i].k === 'flame' || L[i].k === 'bolt') L.splice(i, 1);
    add(30, 'o', (ctx, u) => { for (const l of L) { const a = Math.max(0, 1 - u / l.life); if (a <= 0) continue;
        if (l.k === 'drop') part(ctx, l, x + l.tv[0] * 1.5 * u, y + l.tv[1] * 1.5 * u + 0.04 * u * u, u, a, k, f);
        else if (l.k === 'bolt') part(ctx, l, x + l.dx, y + l.dy, u, a, k, f);
        else part(ctx, l, x + (l.k === 'flame' ? l.vx * u : l.vx * u * 1.2), y + l.vy * u + (l.k === 'flame' ? 0 : 0.04 * u * u), u, a, k, f); } }); return true; }
  const norm = () => { const A = G.H.act; return !!(A && A.mvx && A.mvx.norm && WP[wid()]); };
  /* r3.232.0：招式（12 招）也用普攻的新軌跡（秘傳不變）——主角正在出的動作不是普攻、也不是技／特技／奧義，且是打刀／野太刀／薙刀 */
  const isMv = () => { const A = G.H.act, w = wid(); if (!A || !A.mvx || A.mvx.norm || A.mvx.hiden || !WP[w]) return false; const U = G.MV2 && G.MV2.U && G.MV2.U[w]; if (U) for (const k in U) if (U[k] === A.mvx.def) return false; return true; };
  /* r3.249.0：秘傳與奧義（櫻花亂舞除外）的刀光也改用普攻畫法 */
  let hdT = -1e9, hdW = null; const hdx = () => { const A = G.H.act, w = wid(); if (A && /sakura/.test(A.name || '')) { hdT = -1e9; return false; } if (A && A.mvx && (A.mvx.hd || A.kind === 'ult') && WP[w]) { hdT = G.t; hdW = w; return true; } return hdW === w && G.t - hdT < 70; };   /* 收招後延遲出現的爆發（1 秒內）也算 */
  const mvy = () => wid() === 'yari' && (isMv() || hdx());   /* r3.235.0：長槍的招式也用普攻的突刺與槍擺 */
  const mv = o => { const A = G.H.act, w = wid(); if (hdx()) return w !== 'yari'; if (!A || !A.mvx || A.mvx.norm || A.mvx.hiden || !WP[w] || w === 'yari') return false; if (o && !o.follow && Math.abs((o.x || 0) - G.H.x) > K(G.H.y) * 1.2) return false;   /* 秘傳維持原樣；r3.235.0：邊移動邊揮的招式（反旋）也算 */ const U = G.MV2 && G.MV2.U && G.MV2.U[w]; if (U) for (const k in U) if (U[k] === A.mvx.def) return false; return true; };
  const msmear = o => arc(Object.assign({}, o, { free: 1, dur: Math.max(3, Math.min(8, o.dur || 4)), sq: o.sq === undefined ? 0.6 : o.sq }), o.r || 1.2);
  /* r3.235.0：打刀的水突刺（低探）：細長、前尖後細的水刃，外層一圈晃動的水膜，刀尖噴出水珠、點出一圈水紋 */
  function wstab(o) { const w = WP.katana, f = o.f || o.face || 1, y = o.y, k = K(y), reach = (o.len || 1.6) * k * 1.05, hx = o.x + f * 0.15 * k, hy = y - (o.cy === undefined ? 0.5 : o.cy) * k, life = 18, sd = Math.random() * 1e3;
    const DR = []; for (let i = 0; i < 9; i++) { const big = Math.random(); DR.push({ t0: rnd(1, 4), vx: rnd(0.8, 2.6), vy: rnd(-1.2, 0.2), s: 0.04 + 0.08 * big * big, life: rnd(12, 20) }); }
    add(life + 20, 'o', (ctx, u) => { const ex = ease(u / 2.2), L = reach * ex, a = u < 6 ? 1 : Math.max(0, 1 - (u - 6) / (life - 6)), tx = hx + f * L;
      if (a > 0) { const N = 22, wid0 = 0.075 * k, wob = q => 1 + (0.08 + 0.12 * q) * Math.sin(q * 13 + u * 1.1 + sd) + 0.05 * Math.sin(q * 31 - u * 1.5);
        ctx.fillStyle = 'rgba(150,200,240,' + 0.5 * a + ')'; ctx.beginPath(); for (let i = 0; i <= N; i++) { const q = i / N, x = hx + f * L * q, h = wid0 * 1.7 * (1 - q * 0.85) * wob(q); i ? ctx.lineTo(x, hy - h) : ctx.moveTo(x, hy - h); } for (let i = N; i >= 0; i--) { const q = i / N, x = hx + f * L * q, h = wid0 * 1.5 * (1 - q * 0.85) * wob(q + 0.3); ctx.lineTo(x, hy + h); } ctx.closePath(); ctx.fill();
        const g = ctx.createLinearGradient(hx, 0, tx, 0); g.addColorStop(0, 'rgba(' + w.c + ',0)'); g.addColorStop(0.45, 'rgba(' + w.c + ',' + 0.8 * a + ')'); g.addColorStop(1, 'rgba(' + w.hi + ',' + a + ')'); ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(hx, hy - wid0 * 0.55); ctx.quadraticCurveTo(hx + f * L * 0.7, hy - wid0 * 0.75, tx, hy); ctx.quadraticCurveTo(hx + f * L * 0.7, hy + wid0 * 0.7, hx, hy + wid0 * 0.5); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(246,252,255,' + 0.85 * a + ')'; ctx.lineWidth = Math.max(0.8, k * 0.012); ctx.beginPath(); ctx.moveTo(hx + f * L * 0.35, hy - wid0 * 0.3); ctx.quadraticCurveTo(hx + f * L * 0.8, hy - wid0 * 0.35, tx, hy); ctx.stroke(); }
      if (u >= 2 && u < 16) { const q = (u - 2) / 14; ctx.save(); ctx.translate(hx + f * reach, hy); ctx.scale(0.45, 1); ctx.strokeStyle = 'rgba(200,232,252,' + 0.8 * (1 - q) + ')'; ctx.lineWidth = Math.max(1, k * 0.03 * (1 - q)); ctx.beginPath(); ctx.arc(0, 0, k * (0.1 + 0.3 * q), 0, TAU); ctx.stroke(); ctx.restore(); }
      for (const d of DR) { const v = u - d.t0; if (v < 0 || v > d.life) continue; const al = 1 - v / d.life, l = { s: d.s, tv: [f, 0], ov: [0, -1], vx: d.vx, out: -d.vy, k: 'drop' }; part(ctx, l, hx + f * reach + f * d.vx * v * 1.6, hy + d.vy * v + 0.05 * v * v, v, al, k, f); } }); }
  return { norm, mv, mvy, hdx, wstab, msmear, hit, WP, arc, smear: o => arc(o, o.r || 1.2), swing: o => arc(Object.assign({}, o, { sq: o.sq || 1 }), o.R || 1.7), spear: thrust, stab: o => thrust(Object.assign({ len: (o.len || o.r || 1.3) }, o)) };
})();
}));

/* ■ 170_wskill
 * 內容    : 三把武器共 23 招（千本櫻、櫻花亂舞與各奧義不動）：
 *           ・每招分「起手 → 主攻 → 停頓 → 收招」，時間單位 1/60 秒；Lv1／3／5／7／10 各有畫面看得到的加強。
 *           ・揮砍的弧線沿用普攻定案的畫法（168_wfx 的 arc，o.free）。
 *           ・主體是武器的斬擊（大刀光、多段數、照武器的距離打）；素材只當點綴，每招最多一種。
 *           ・現成素材：水＝p_shion_fx（water_wave、glide_water）；
 *             地面＝x2_core（fx_crack_s／m／l＋glow 地裂、fx_blast 地面爆炸、fx_dust 塵圈）、b_ezo（fx_slam_dust 揚塵）、
 *             b_osakabe（osakabe_fire_field 地面火帶）＋b_oni（oniking_fire 火堆）＝燃燒帶；
 *             風＝b_susanoo（fx_tornado_birth／loop／end 龍捲、fx_wind_gather、fx_wind_path、fx_wind_ribbons）。
 *             再加程式畫的葉片、水珠、火星（大小、速度、壽命各不同）。
 *           ・立架截飛改成放龍捲（不再是架勢，沒有擋遠程與反擊）。
 *           ・圖集：拿到該武器時依序載入，持續標記使用中。
 *           ・說明文字（含 Lv7、Lv10）與冷卻（技 5 秒、特技 9 秒）由這裡寫回武器資料。
 * 依賴    : 168_wfx（G.WFX.arc）、111_katana_fx（G.KF）、88_rune（G.AFX）、12_anim、77_moves（腳本的 c）、G.BUFF。
 *           掛在 NPCLIFE.step 最後面，把 MV2.U[武器][招] 的 run／counter 換成這裡的。
 */
G.MOD(1560, '170_wskill', (function () {
  'use strict';
G.WSK = (function () {
  const TAU = 6.2832, rnd = G.FN.rnd, K = y => G.KF.K(y), add = function () { return G.KF.add.apply(G.KF, arguments); };
  const AF = () => G.AFX, H = G.H, alive = e => e && e.st !== 'dead', shake = v => { G.SC.shake = Math.max(G.SC.shake || 0, v); }, stop = G.FN.hitstop;
  const LV = G.FN.moveLv, ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 2.4);
  const sp = (u, cl, x, y, size, o) => AF().play(u, cl, Object.assign({ x, y, size }, o || {}));
  const arc = (c, o) => G.WFX.arc(Object.assign({ x: c.x, y: c.y, f: c.f, free: 1 }, o), o.r || 1.4);
  const say = (t, kk) => G.NUMS.push({ x: H.x, y: H.y - 1.25 * kk, v: t, t: 0, pop: G.t, txt: 1 });
  const foes = (x, y, R) => G.E.filter(e => alive(e) && Math.hypot(e.x - x, (e.y - y) * 2) < R);
  const drag = (e, x, y, s) => { if (e.boss || e.bb) return; const nx = e.x + (x - e.x) * s, ny = e.y + (y - e.y) * s; if (G.SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } };
  /* 粒子：leaf 葉片／drop 水珠／ember 火星。每顆大小、速度、壽命、起始時間都不同 */
  const COL = { leaf: ['#a9cf9e', '#c9dfa6', '#e3d38c', '#8fbf8c'], ember: ['#ffe2a0', '#ffb45a', '#ff8a3a'] };
  function pts(kind, x, y, k, n, o) { o = o || {}; const P = [], life = o.life || 28, stag = o.stag === undefined ? 5 : o.stag;
    for (let i = 0; i < n; i++) { const a = o.dir === undefined ? rnd(0, TAU) : o.dir + rnd(-1, 1) * (o.spread === undefined ? 0.5 : o.spread), v = rnd(0.45, 1.15) * (o.sp || 2) * k / 60;
      P.push({ vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - (o.up || 0) * k / 60, s: Math.random() < 0.25 ? rnd(1.3, 1.9) : rnd(0.55, 1.1), r0: rnd(0, TAU), w: rnd(-0.3, 0.3), t0: rnd(0, stag), life: rnd(0.55, 1) * life, ox: rnd(-1, 1) * (o.rx || 0) * k, oy: rnd(-1, 1) * (o.ry || 0) * k, ci: Math.floor(Math.random() * 4), orb: o.orb ? rnd(0.6, 1) * o.orb * k : 0, oa: rnd(0, TAU), os: rnd(0.12, 0.22) * (o.spin || 1) }); }
    const g = kind === 'drop' ? 0.05 : kind === 'ember' ? -0.012 : 0.006;
    add(life + stag + 2, o.layer || 'o', (ctx, u) => { const cx = o.follow ? H.x + (o.fx || 0) : x, cy = o.follow ? H.y + (o.fy || 0) : y;
      for (const p of P) { const v = u - p.t0; if (v < 0 || v > p.life) continue; const a = 1 - Math.pow(v / p.life, 2); let px, py, vx = p.vx, vy = p.vy + g * v;
        if (p.orb) { const an = p.oa + p.os * v, r = p.orb * (o.inward ? 1 - 0.8 * v / p.life : 0.5 + 0.5 * v / p.life); px = cx + Math.cos(an) * r; py = cy + p.oy + Math.sin(an) * r * 0.36 - (o.up || 0) * k / 60 * v; vx = -Math.sin(an); vy = Math.cos(an) * 0.36; }
        else { px = cx + p.ox + p.vx * v; py = cy + p.oy + p.vy * v + g * v * v * 0.5; }
        ctx.save(); ctx.translate(px, py);
        if (kind === 'leaf') { const s = k * 0.075 * p.s; ctx.rotate(p.r0 + p.w * v); ctx.globalAlpha = a * 0.92; ctx.fillStyle = COL.leaf[p.ci]; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * 0.55, s, 0); ctx.quadraticCurveTo(0, s * 0.55, -s, 0); ctx.fill(); ctx.strokeStyle = 'rgba(70,110,70,' + a * 0.5 + ')'; ctx.lineWidth = Math.max(0.5, s * 0.08); ctx.beginPath(); ctx.moveTo(-s * 0.8, 0); ctx.lineTo(s * 0.8, 0); ctx.stroke(); }
        else if (kind === 'drop') { const s = k * 0.06 * p.s, st = 1 + Math.min(1.6, Math.hypot(vx, vy) * 0.5); ctx.rotate(Math.atan2(vy, vx)); ctx.globalAlpha = a * 0.6; ctx.fillStyle = 'rgb(120,176,226)'; ctx.beginPath(); ctx.moveTo(s * 0.6, 0); ctx.quadraticCurveTo(0, -s * 0.5, -s * 1.2 * st, 0); ctx.quadraticCurveTo(0, s * 0.5, s * 0.6, 0); ctx.fill();
          ctx.globalAlpha = a * 0.95; ctx.fillStyle = 'rgb(200,230,250)'; ctx.beginPath(); ctx.moveTo(s * 0.55, 0); ctx.quadraticCurveTo(0, -s * 0.34, -s * 0.8 * st, 0); ctx.quadraticCurveTo(0, s * 0.26, s * 0.55, 0); ctx.fill(); ctx.fillStyle = 'rgb(248,253,255)'; ctx.beginPath(); ctx.ellipse(s * 0.2, -s * 0.1, s * 0.2, s * 0.09, 0, 0, TAU); ctx.fill(); }
        else { const s = k * 0.03 * p.s; ctx.rotate(p.r0); ctx.globalAlpha = a; ctx.fillStyle = COL.ember[p.ci % 3]; ctx.beginPath(); ctx.moveTo(0, -s * 1.5); ctx.lineTo(s * 0.7, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.7, 0); ctx.closePath(); ctx.fill(); }
        ctx.restore(); } }); }
  /* 飛行物：沿直線飛，每格判定一次；o={x,y,f,dist,dur,r,m,lv,kind,kb,launch,slow,d0,vis(px,py,i),end(px,py),back}。c.later 排程，招式結束後照常跑 */
  function fly(c, o) { const k = K(o.y), sk = [], dur = o.dur || 16, d0 = o.d0 || 0, tot = o.back ? dur * 2 : dur;
    for (let i = 0; i <= tot; i++) c.later(d0 + i, () => { const q = i <= dur ? i / dur : 2 - i / dur; if (i === dur && o.back) sk.length = 0; const px = o.x + o.f * o.dist * k * q, py = o.y + (o.dy || 0) * k * q; if (o.vis) o.vis(px, py, i);
      if (o.m) c.hit({ shape: 'circle', x: px, y: py, r: o.r || 0.7, m: o.m, lv: o.lv || 'mid', kind: o.kind || 'cut', kb: o.kb, launch: o.launch, slow: o.slow, skip: sk }).forEach(e => sk.push(e)); if (i === tot && o.end) o.end(px, py); });
    return [o.x + o.f * o.dist * k, o.y + (o.dy || 0) * k]; }
  const flyPos = (o, u) => { const k = K(o.y), dur = o.dur || 16, v = u, q = v <= dur ? v / dur : o.back ? 2 - v / dur : 1; return [o.x + o.f * o.dist * k * q, o.y + (o.dy || 0) * k * q]; };
  /* ---------- 水 ---------- */
  const W = {
    gather(x, y, k, life, sc) { sp('p_shion_fx', 'glide_water', x, y, k * 2.0 * (sc || 1), { by: 'w', tpf: Math.max(2, Math.round(life / 8)), layer: 'g' }); pts('drop', x, y - 0.5 * k, k, 8, { orb: 0.9 * (sc || 1), inward: 1, up: 0.6, life: life + 4, stag: life * 0.6 }); },
    /* 水環：手繪漣漪＋兩圈往外擴的水紋（漣漪本身很細，在淺色地面上要補強） */
    ring(x, y, k, sc, d0) { sc = sc || 1; d0 = d0 || 0; sp('p_shion_fx', 'glide_water', x, y, k * 2.6 * sc, { by: 'w', tpf: 3, layer: 'g', delay: d0 }); add(d0 + 26, 'g', (ctx, u) => { const v = u - d0; if (v < 0) return; ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.4); for (let j = 0; j < 2; j++) { const q = Math.min(1, (v - j * 6) / 20); if (q <= 0) continue; ctx.strokeStyle = 'rgba(' + (j ? '150,205,240' : '225,244,255') + ',' + 0.8 * (1 - q) + ')'; ctx.lineWidth = Math.max(1, k * (0.06 - 0.04 * q)); ctx.beginPath(); ctx.arc(0, 0, k * (0.4 + 1.0 * q) * sc, 0, TAU); ctx.stroke(); } ctx.restore(); }); },
    splash(x, y, k, sc, d0) { sc = sc || 1; sp('p_shion_fx', 'water_hit', x, y - 0.45 * k * sc, k * 2.2 * sc * rnd(0.9, 1.15), { tpf: 3, delay: d0 || 0, flip: Math.random() < 0.5 }); G.STORY.later(d0 || 0, () => pts('drop', x, y - 0.5 * k, k, Math.round(7 * sc + 3), { sp: 3.2 * sc, up: 1.6, life: 30 })); },
    column(x, y, k, sc, d0) { sc = sc || 1; sp('b_kappa', 'kappataisho_water_splash', x, y - 0.75 * k * sc, k * 1.9 * sc * rnd(0.85, 1.2), { by: 'h', tpf: 4, delay: d0 || 0, flip: Math.random() < 0.5 }); sp('p_shion_fx', 'glide_water', x, y, k * 2.2 * sc, { by: 'w', tpf: 3, layer: 'g', delay: d0 || 0 }); G.STORY.later((d0 || 0) + 2, () => pts('drop', x, y - 0.3 * k, k, Math.round(8 * sc), { dir: -Math.PI / 2, spread: 0.7, sp: 4 * sc, life: 34 })); },
    /* 浪：手繪浪頭往前推；回傳終點 */
    wave(c, o) { const k = K(o.y), dur = o.dur || 18, sc = o.sc || 1, f = o.f; sp('p_shion_fx', 'water_wave', o.x, o.y, k * 1.8 * sc, { by: 'h', tpf: Math.max(2, Math.round((o.back ? dur * 2 : dur) / 8)), delay: o.d0 || 0, flip: f < 0, at: u => { const p = flyPos(o, u); return [p[0], p[1] - 0.6 * k * sc]; } });
      return fly(c, Object.assign({ r: 0.8 * sc, kind: 'cut', vis: (px, py, i) => { if (i % 3 === 0) pts('drop', px - f * 0.3 * k, py - 0.5 * k, k, 2, { dir: f > 0 ? Math.PI * 1.2 : -0.2 * Math.PI, sp: 2, up: 0.8, life: 22, stag: 1 }); } }, o)); },
    tide(x, y, f, k, sc, d0, dist) { const o = { x, y, f, dist: dist || 1.4, dur: 14 }; sp('b_kappa', 'kappataisho_tide_wave', x, y, k * 2.4 * (sc || 1), { by: 'w', anc: 'b', tpf: 3, delay: d0 || 0, flip: f < 0, at: u => { const p = flyPos(o, u); return [p[0], p[1] + 0.08 * k]; } }); } };
  /* ---------- 火 ---------- */
  const F = {
    gather(x, y, k, life, sc) { sp('b_ezo', 'fx_heat_embers', x, y + 0.1 * k, k * 2.2 * (sc || 1), { by: 'w', anc: 'b', tpf: Math.max(2, Math.round(life / 4)) }); pts('ember', x, y - 0.2 * k, k, 10, { orb: 0.8 * (sc || 1), inward: 1, up: 1.4, life: life + 6, stag: life * 0.7 }); },
    pillar(x, y, k, sc, d0) { sc = sc || 1; const h = k * rnd(2.6, 3.6) * sc; sp('b_ezo', 'fx_fire_pillar', x, y + 0.1 * k, h, { by: 'h', anc: 'b', tpf: 5, delay: d0 || 0, flip: Math.random() < 0.5 }); sp('b_ezo', 'fx_heat_embers', x, y + 0.12 * k, k * 1.9 * sc, { by: 'w', anc: 'b', tpf: 5, delay: (d0 || 0) + 2 });
      G.STORY.later((d0 || 0) + 3, () => { pts('ember', x, y - 0.3 * k, k, Math.round(6 * sc + 3), { dir: -Math.PI / 2, spread: 0.6, sp: 3.4 * sc, life: 36 }); if (sc >= 1) shake(3 * sc); }); },
    blast(x, y, k, sc, d0) { sc = sc || 1; sp('b_ezo', 'fx_firebolt_hit', x, y, k * 2.4 * sc * rnd(0.9, 1.15), { tpf: 4, delay: d0 || 0, flip: Math.random() < 0.5 }); sp('p_ibaraki_fx', 'flame_contact', x, y, k * 2.0 * sc, { tpf: 3, delay: (d0 || 0) + 1, ang: rnd(0, TAU) });
      G.STORY.later(d0 || 0, () => { pts('ember', x, y, k, Math.round(8 * sc + 4), { sp: 4 * sc, up: 0.8, life: 34 }); shake(4 * sc); }); },
    swoosh(x, y, f, k, sc, d0, ang) { sp('b_ezo', 'fx_ember_burst', x, y, k * 2.2 * (sc || 1) * rnd(0.85, 1.2), { tpf: 4, delay: d0 || 0, flip: f < 0, ang: ang || 0 }); },
    rise(x, y, f, k, sc, d0) { sp('p_ibaraki_fx', 'flame_rise', x, y, k * 2.6 * (sc || 1), { tpf: 3, delay: d0 || 0, flip: f < 0 }); },
    field(x, y, k, life, sc, d0) { sp('b_osakabe', 'osakabe_fire_field', x, y + 0.12 * k, k * 2.4 * (sc || 1), { by: 'w', anc: 'b', tpf: 5, loop: Math.max(1, Math.round(life / 20)), fin: 8, fade: 14, delay: d0 || 0 }); },
    /* 火月牙／火彈：手繪火彈往前飛 */
    bolt(c, o) { const k = K(o.y), f = o.f, sc = o.sc || 1, dur = o.dur || 16; sp('b_ezo', 'fx_firebolt', o.x, o.y, k * 2.0 * sc, { by: 'w', tpf: 3, loop: Math.ceil((o.back ? dur * 2 : dur) / 12) + 1, fade: 4, delay: o.d0 || 0, flip: f < 0, at: u => { if (u > (o.back ? dur * 2 : dur)) return null; const p = flyPos(o, u); return [p[0], p[1] - 0.55 * k]; } });
      return fly(c, Object.assign({ r: 0.75 * sc, vis: (px, py, i) => { if (i % 2 === 0) pts('ember', px - f * 0.4 * k, py - 0.55 * k, k, 2, { sp: 1, up: 0.6, life: 20, stag: 1 }); if (o.trail && i % 5 === 2) F.field(px, py, k, 80, 0.7); } }, o)); } };
  /* ---------- 風 ---------- */
  const N = {
    gather(x, y, k, life, sc) { sp('b_susanoo', 'fx_wind_gather', x, y - 0.5 * k, k * 2.0 * (sc || 1), { tpf: Math.max(2, Math.round(life / 4)) }); pts('leaf', x, y - 0.4 * k, k, 9, { orb: 1.1 * (sc || 1), inward: 1, up: 0.5, life: life + 6, stag: life * 0.6, spin: 1.4 }); },
    ribbons(x, y, f, k, sc, d0, ang) { sp('b_susanoo', 'fx_wind_ribbons', x, y, k * 2.6 * (sc || 1) * rnd(0.85, 1.2), { by: 'w', tpf: 4, delay: d0 || 0, flip: f < 0, ang: ang || 0 }); },
    /* 風刃／陣風：手繪風路往前飛，帶葉片 */
    gust(c, o) { const k = K(o.y), f = o.f, sc = o.sc || 1, dur = o.dur || 14; sp('b_susanoo', 'fx_wind_path', o.x, o.y, k * 2.4 * sc * rnd(0.9, 1.15), { by: 'w', tpf: Math.max(2, Math.round(dur / 4)), delay: o.d0 || 0, flip: f < 0, ang: (o.dy || 0) ? Math.atan2((o.dy || 0) * 0.6, o.dist) * (f < 0 ? -1 : 1) : 0, at: u => { const p = flyPos(o, u); return [p[0], p[1] - (o.z === undefined ? 0.5 : o.z) * k]; } });
      if (!o.m) { G.STORY.later(o.d0 || 0, () => pts('leaf', o.x, o.y - 0.5 * k, k, 4, { dir: f > 0 ? 0 : Math.PI, spread: 0.35, sp: o.dist * 60 / dur * 0.8, life: dur + 10 })); return; }
      return fly(c, Object.assign({ r: 0.7 * sc, vis: (px, py, i) => { if (i % 3 === 0) pts('leaf', px, py - 0.5 * k, k, 2, { dir: f > 0 ? Math.PI : 0, spread: 0.9, sp: 1.2, life: 22, stag: 1 }); } }, o)); },
    /* 龍捲：生成 → 持續 → 消散，葉片繞著往上捲。follow＝跟著主角 */
    tornado(x, y, k, life, sc, d0, o) { sc = sc || 1; d0 = d0 || 0; o = o || {}; const hgt = k * 4.2 * sc, dy = 0.06 * k, pos = () => o.follow ? [H.x, H.y + dy] : o.p ? [o.p[0], o.p[1] + dy] : [x, y + dy], base = { by: 'h', at: pos }, AB = [0.5, 0.9], AL = [0.5, 0.79], AE = [0.5, 0.89];   /* 圖的底部有留白：三段各自對齊實際的底 */
      /* r3.604.0：o.grow＝龍捲由小變大（前 30% 加速長大，之後維持最大） */ const t0 = G.t + d0, gk = () => { if (!o.grow) return 1; const q = Math.max(0, Math.min(1, (G.t - t0) / Math.max(1, life * 0.3))); return 0.3 + 0.7 * q * q; }, SZ = v => o.grow ? () => v * gk() : v;
      AF().play('b_susanoo', 'fx_tornado_birth', Object.assign({ size: SZ(hgt * 0.76), tpf: 4, delay: d0, fade: 0, anc: AB }, base)); AF().play('b_susanoo', 'fx_tornado_loop', Object.assign({ size: SZ(hgt), anc: AL, tpf: 4, loop: Math.max(1, Math.round((life - 16) / 16)), delay: d0 + 16, fade: 0 }, base)); AF().play('b_susanoo', 'fx_tornado_end', Object.assign({ size: SZ(hgt * 0.79), anc: AE, tpf: 4, delay: d0 + 16 + Math.max(1, Math.round((life - 16) / 16)) * 16 }, base));
      for (let i = 0; i * 22 < life; i++) G.STORY.later(d0 + i * 22, () => { const p = pos(); pts('leaf', p[0], p[1] - 0.2 * k, k, Math.round((5 * sc + 2) * gk()), { orb: 0.75 * sc * gk(), up: 2.6, life: 44, spin: 1.8, ry: 0.1 }); }); } };
  /* ---------- 共用：斬擊＝弧線＋判定；找最近的敵人；瞬移到敵人另一側；敵人身上的斬痕 ---------- */
  /* r3.738.0：a.kt＝打刀交接元件（打刀刀光完整交接 p.7～9）；有元件時不畫弧形刀光，命中改屬性命中（G.KTOWN） */
  const ktOn = () => !!(G.KT && G.KT.on && G.KT.on());
  const cut = (c, a, h) => { if (a.kt && ktOn()) { c.a._kt = 1; G.KT.kts(a.kt, c.x, c.y, c.f, a.kto); } else arc(c, a); return h ? c.hit(Object.assign({ shape: 'sector', kind: 'cut', lv: 'mid', arc: 2.3 }, h)) : []; };
  /* 刀氣往前飛（顏色跟屬性）：月牙刀氣圖＋沿路判定 */
  const blade = (c, o) => { const k = K(o.y); if (ktOn()) G.KT.kts('P01', 0, 0, o.f, { at: [o.x, o.y - 0.7 * k], sz: 2.2 * (o.sc || 1), mx: o.f * o.dist * k, mxT: o.dur, hold: Math.max(0, o.dur - 6) }); return ktOn() ? fly(c, Object.assign({ r: 0.8 * (o.sc || 1), kind: 'cut' }, o)) : W.wave(c, o); };
  const MX = G.MV2.mx, kt = (id, x, y, f, o) => { if (ktOn()) G.KT.kts(id, x, y, f, o); };   /* MX.beat＝一刀配一組身體動作（舉刀 → 砍下 → 停住） */
  const near = (c, R, any) => { const k = K(H.y); let b = null, bd = 1e9; for (const e of G.E) { if (!alive(e)) continue; const d = Math.hypot(e.x - H.x, (e.y - H.y) * 2); if (d > R * k || (!any && (e.x - H.x) * c.f < -0.3 * k)) continue; if (d < bd) { bd = d; b = e; } } return b; };
  const blink = (c, e, kk) => { const dir = Math.sign(e.x - H.x) || c.f, nx = e.x + dir * 0.95 * kk; c.ghost(12); if (G.SC.walkable(nx, e.y)) { H.x = nx; H.y = e.y; } H.face = -dir; c.a.face0 = H.face; c.inv(10); };
  /* r3.249.0：斬痕改用普攻的刀光（原本是白色細線）：敵人身上交錯幾道短刀弧，顏色／粒子照目前武器 */
  const marks = (e, kk, n) => { const f = H.face || 1; for (let i = 0; i < n; i++) { const go = () => { if (!alive(e)) return; const up = i % 2 === 0, a0 = up ? rnd(-2.5, -1.9) : rnd(0.7, 1.2), a1 = up ? rnd(0.5, 0.9) : rnd(-2.2, -1.7), R = Math.max(rnd(0.62, 0.78) * (e.ratio || 1), ((G.WFX.WP[G.WPN.curId()] || {}).R || 1.3) * 0.8);   /* 普攻刀光最小半徑＝武器距離 ×0.8 */
      G.WFX.arc({ x: e.x - f * R * 0.6 * kk, y: e.y, f, free: 1, a0, a1, sq: rnd(0.45, 0.9), rot: rnd(-0.45, 0.45), r: R, dur: 3 }, R); }; if (i === 0) go(); else G.STORY.later(i * 3, go); } };
  /* ---------- 地面：地裂、地面爆炸、揚塵、燃燒帶（都是現成素材） ---------- */
  const GR = G.GRFX = {   /* r3.681.0：霸王斬的地裂／爆土對外開放（330_combo2 野太刀蓄力收招用） */
    crack(x, y, k, sc, life) { sc = sc || 1; const cl = sc >= 1.4 ? 'l' : sc >= 0.9 ? 'm' : 's', fl = Math.random() < 0.5, o = { by: 'w', layer: 'g', flip: fl }; sp('x2_core', 'fx_crack_' + cl, x, y, k * 2.6 * sc, Object.assign({ tpf: life || 100, fade: 26 }, o)); sp('x2_core', 'fx_crack_glow_' + cl, x, y, k * 2.6 * sc, Object.assign({ tpf: 30, fade: 22, add: 1 }, o)); },
    boom(x, y, k, sc, d0) { sc = sc || 1; d0 = d0 || 0; sp('x2_core', 'fx_blast', x, y + 0.08 * k, k * 2.4 * sc * rnd(0.9, 1.15), { by: 'h', anc: 'b', tpf: 3, delay: d0, flip: Math.random() < 0.5 }); sp('x2_core', 'fx_dust', x, y, k * 2.8 * sc, { by: 'w', tpf: 4, delay: d0, layer: 'g' }); G.STORY.later(d0, () => { pts('ember', x, y - 0.3 * k, k, Math.round(6 * sc + 3), { sp: 4 * sc, up: 1.2, life: 32 }); shake(4 * sc); }); },
    dust(x, y, k, sc, d0) { sc = sc || 1; sp('b_ezo', 'fx_slam_dust', x, y + 0.05 * k, k * 3.0 * sc, { by: 'w', anc: [0.5, 0.72], tpf: 5, delay: d0 || 0 }); sp('x2_core', 'fx_dust', x, y, k * 2.6 * sc, { by: 'w', tpf: 4, delay: d0 || 0, layer: 'g' }); },
    /* 燃燒帶：地面火帶＋幾堆大小不一的火；每半秒判定一次 */
    burn(c, x, y, k, R, life, m, d0, lite) { d0 = d0 || 0; if (G.NDFX && G.WPN.curId() === 'nodachi') G.NDFX.field(x, y, k, R, life, d0); else { sp('b_osakabe', 'osakabe_fire_field', x, y + 0.05 * k, k * R * 2.3, { by: 'w', anc: [0.5, 0.66], a: 0.8, tpf: 5, loop: Math.max(1, Math.round(life / 20)), fin: 8, fade: 14, delay: d0 });
      for (let i = 0, n = Math.round(R * (lite ? 1.1 : 2.2)) + 1; i < n; i++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * R * 0.8 * k, dl = d0 + Math.floor(rnd(0, 10)); sp('b_oni', 'oniking_fire', x + Math.cos(a) * r, y + Math.sin(a) * r * 0.4 + 0.1 * k, k * (Math.random() < 0.3 ? rnd(0.95, 1.3) : rnd(0.5, 0.85)), { by: 'h', anc: 'b', tpf: 4, loop: Math.max(1, Math.round((life - 10) / 24)), fin: 6, fade: 12, delay: dl, flip: Math.random() < 0.5 }); } }   /* r3.525.0：野太刀的燃燒改用火焰元件＋多層粒子 */
      for (let q = 1; q * 30 <= life; q++) c.later(d0 + q * 30, () => { if (m) c.hit({ shape: 'circle', x, y, r: R, m, lv: 'light', kind: 'cut' }); pts('ember', x, y - 0.1 * k, k, 3, { sp: 0.8, up: 1.6, life: 30, rx: R * 0.6 }); }); } };
  /* =====================================================================
   * 打刀（水）：主體是斬擊；水只留在刀光本身，手繪的浪每招最多一道
   * ===================================================================== */
  const KAT = {
    /* 居合斬：收刀 → 拔斬，由左往右一記大橫劈。升級：先打普攻連段 → 後跳 → 往前衝出大橫劈 */
    iai(c, t) { const lv = LV(c), kk = K(c.y), m = c.a.mvx, n = lv >= 10 ? 4 : lv >= 5 ? 3 : lv >= 3 ? 2 : 0, t0 = n ? 6 + n * 5 + 22 : 14, R = lv >= 7 ? 3.2 : 2.6;
      if (t === 1) { c.a.T = t0 + 26 + (lv >= 10 ? 16 : 0); pts('drop', c.x, c.y - 0.5 * kk, kk, 5, { orb: 0.7, inward: 1, up: 0.4, life: 14, stag: 6 });
        const P = [['back', 'side', 'side'], ['rise0', 'rise', 'risen'], ['turn', 'side', 'side'], ['up', 'cut', 'low']]; m.bt = P.slice(0, n).map((q, i) => [6 + i * 5].concat(q, 3)); m.bt.push([t0, 'iai', 'lun', 'lun', n ? 20 : 13]); if (lv >= 10) m.bt.push([t0 + 14, 'rise0', 'rise', 'risen', 9]); }
      MX.beat(c, t, m.bt);
      for (let i = 0; i < n; i++) if (t === 6 + i * 5) { c.move(0.12, 0); cut(c, { a0: i % 2 ? 0.95 : -1.9, a1: i % 2 ? -1.55 : 0.75, r: 1.5, sq: 0.8, rot: i % 2 ? 0.1 : -0.15, dur: 4, kt: ['A09', 'S07', 'S09', 'P08'][i] }, { r: 1.6, m: 0.5 }); }
      if (n && t > 6 + n * 5 && t <= 6 + n * 5 + 8) { c.move(-1.3 / 8, 0); H.hop = Math.sin((t - 6 - n * 5) / 8 * Math.PI) * 0.3 * kk; if (t === 6 + n * 5 + 8) H.hop = 0; if (t % 3 === 0) c.ghost(8); }
      if (n && t > t0 - 6 && t <= t0) { c.move(1.9 / 6, 0); c.inv(6); if (t % 2) c.ghost(8); }
      if (t === t0) { cut(c, { a0: -2.75, a1: 0.7, r: R, sq: 0.3, dur: 5, kt: 'M02', kto: { sz: 2.5 + lv * 0.08, hold: 8 } }, { r: R + 0.1, arc: 2.6, m: 2.4 * (lv >= 7 ? 1.2 : 1), lv: 'heavy', crit: Math.random() < 0.3 + (lv >= 5 ? 0.3 : 0), kb: 0.6 }); stop(8); shake(6); pts('drop', c.x + c.f * 1.6 * kk, c.y - 0.55 * kk, kk, 8, { dir: c.f > 0 ? 0 : Math.PI, spread: 0.7, sp: 4, life: 26 }); }
      if (lv >= 10 && t === t0 + 14) { cut(c, { a0: 0.7, a1: -2.75, r: R, sq: 0.3, dur: 5, kt: 'M04', kto: { sz: 3 } }, { r: R + 0.1, arc: 2.6, m: 1.2, lv: 'heavy', kb: 1.2 }); kt('P08', c.x, c.y, c.f, { sz: 3 }); shake(6); stop(6); blade(c, { x: c.x + c.f * 0.6 * kk, y: c.y, f: c.f, dist: 3.5, dur: 18, sc: 1.1, m: 0.5, kb: 1 }); } },
    /* 一閃：蓄力 → 瞬移穿過 → 收刀停一拍 → 被穿過的敵人身上斬痕同時爆開。升級：穿過去再穿回來 */
    issen(c, t) { const lv = LV(c), kk = K(c.y), m = c.a.mvx, pass = lv >= 10 ? 3 : lv >= 7 ? 2 : 1, tb = 22 + pass * 12 + 12;
      if (t === 1) { c.a.T = tb + 22; pts('drop', c.x, c.y - 0.5 * kk, kk, 8, { orb: 0.9, inward: 1, up: 0.5, life: 22, stag: 14 }); m.sk = []; m.n = new Map(); m.bt = [[22, 'iai', 'lun', 'lun', 20]]; for (let p = 1; p < pass; p++) m.bt.push([22 + p * 12, 'iai', p % 2 ? 'side' : 'lun', p % 2 ? 'side' : 'lun', 5]); m.bt.push([tb, 'she', 'shed', 'shed', 11]); }
      MX.beat(c, t, m.bt);
      for (let p = 0; p < pass; p++) { const t0 = 22 + p * 12; if (t === t0) { if (p) { H.face = -H.face; c.a.face0 = H.face; } const x0 = c.x, y0 = c.y, f = c.f; if (ktOn()) { c.a._kt = 1; G.STORY.later(3, () => G.KT.kts('A09', 0, 0, f, { at: [x0 + f * 1.6 * kk, y0 - (0.5 + p * 0.16) * kk], sz: 3.6 + p * 0.3, hold: tb - t0 - 10 })); }   /* r3.863.0 一閃：從起點到終點一道長刀痕，留到收刀那一下才散 */ else G.STORY.later(4, () => G.WFX.arc({ x: x0 + f * 1.6 * kk, y: y0, f, free: 1, a0: -2.75, a1: 0.5, sq: 0.2, rot: 0, r: 1.7, dur: 4 }, 1.7));   /* r3.249.0：穿過的軌跡＝普攻的扁平水刀光（原本白色細線） */ }
        if (t > t0 && t <= t0 + 5) { c.move(3.2 / 5, 0); c.ghost(12); c.inv(12); for (const e of G.E) if (alive(e) && Math.abs(e.x - H.x) < 0.6 * kk && Math.abs(e.y - H.y) < 0.5 * kk && (m.n.get(e) || 0) <= p) { m.n.set(e, p + 1); if (!m.sk.includes(e)) m.sk.push(e); e.stun = Math.max(e.stun || 0, 60); } } }
      if (t === tb) { stop(10); shake(6); for (const e of m.sk) { if (!alive(e)) continue; const k2 = m.n.get(e) || 1; if (ktOn()) ['F04', 'F05', 'F09'].slice(0, k2).forEach((id, j) => { if (j) c.later(j * 5, () => G.KT.ktE(id, e, c.f)); else G.KT.ktE(id, e, c.f); }); else marks(e, kk, 3 + k2 * 2);   /* 交接：一閃結算 F04 → F05 → F09 */ G.hitN(c.a, () => G.damageOni(e, 2.6 * c.mul, true, lv >= 5)); for (let j = 1; j < k2; j++) c.later(j * 5, () => { if (alive(e)) G.hitN(c.a, () => G.damageOni(e, 1.0 * c.mul, true, false)); }); pts('drop', e.x, e.y - 0.5 * kk, kk, 6 + k2 * 2, { sp: 3.4, up: 1.2, life: 28 }); c.a.mvx.hit = 1; }
        if (lv >= 3 && H.cd && m.sk.length) for (const q in H.cd) if (/^k:/.test(q)) H.cd[q] = 0; } },   /* r3.521.0：照說明——有命中才重置「招式鍵」冷卻（原本不論命中都重置閃身冷卻） */
    /* 燕返：上斬 → 下斬。升級：打完瞬移到目標身後再打一輪 */
    tsubame(c, t) { const lv = LV(c), kk = K(c.y), rounds = lv >= 7 ? 3 : lv >= 5 ? 2 : 1, ex = lv >= 3, per = ex ? 26 : 20, m = c.a.mvx;   /* r3.605.0：打刀每刀間距縮短 */
      if (t === 1) { c.a.T = 6 + rounds * per + 12 + (lv >= 10 ? 26 : 0); m.bt = [];   /* r3.863.0：三輪三套動作——①跳起上挑、空中返刀 ②閃到背後轉身橫斬接反手 ③從空中俯衝直劈；Lv10 落地停一拍，大 X */
        const B = [[['rise0', 'rise', 'jr', 5], ['jc', 'cut', 'low', 3], ['back', 'side', 'side', 4]], [['back', 'side', 'side', 4], ['rise0', 'rise', 'risen', 3], ['up', 'cut', 'low', 4]], [['jup', 'jc', 'jc', 4], ['jup', 'cut', 'low', 3], ['iai', 'stab', 'stab', 4]]];
        for (let r = 0; r < rounds; r++) for (let i = 0; i < (ex ? 3 : 2); i++) m.bt.push([6 + r * per + i * 6].concat(B[r][i])); if (lv >= 10) m.bt.push([6 + rounds * per + 14, 'up', 'cut', 'low', 13]); }
      MX.beat(c, t, m.bt); MX.jump(c, t, 7, 14, 0.75); if (rounds > 2) MX.jump(c, t, 6 + 2 * per - 3, 6 + 2 * per + 7, 1.25);
      const KA = [['S07', 'P08', 'S09'], ['A06', 'P07', 'P08'], ['A05', 'M07', 'M01']];
      for (let r = 0; r < rounds; r++) { const t0 = 6 + r * per; if (r && t === t0 - 4) { const e = near(c, 4, 1); if (e) blink(c, e, kk); }
        if (t === t0) { const hs = cut(c, { a0: 1.2, a1: -1.4, r: 1.6, sq: 1, dur: 4, kt: KA[r][0] }, { r: 1.7, arc: 2.0, m: 1.1, launch: 30 }); if (G.KT && G.KT.lift) for (const e of hs) G.KT.lift(e, 0.9); }   /* r3.522.0：上斬真的把敵人挑起（110 的浮空包裝會被本檔每格寫回蓋掉） */
        if (t === t0 + 6) { cut(c, { a0: -2.1, a1: 0.95, r: 1.7, sq: 1, dur: 4, kt: KA[r][1], kto: r === 2 ? { sz: 2.6, hold: 6 } : undefined }, { r: 1.8, arc: 2.0, m: 1.2, lv: 'heavy', stun: 40, kb: 0.3 }); stop(4 + r * 2); shake(4 + r * 2); if (r === 2) GR.dust(c.x + c.f * 0.8 * kk, c.y, kk, 0.7); }
        if (ex && t === t0 + 12) cut(c, { a0: -2.4, a1: 1.1, r: 1.8, sq: 0.42, dur: 4, kt: KA[r][2] }, { r: 1.9, arc: 2.4, m: 1.1 }); }
      if (lv >= 10 && t === 6 + rounds * per + 14) { cut(c, { a0: -2.75, a1: 0.7, r: 2.4, sq: 0.32, dur: 5, kt: 'M04', kto: { sz: 3.1, hold: 12 } }, { r: 2.5, arc: 2.6, m: 1.2, lv: 'heavy' }); kt('P08', c.x, c.y, c.f, { sz: 3.1, hold: 12 }); kt('P09', c.x + c.f * 0.5 * kk, c.y, c.f, { sz: 2.6, hold: 10 }); stop(9); shake(7); blade(c, { x: c.x + c.f * 0.6 * kk, y: c.y, f: c.f, dist: 5, dur: 22, sc: 1.2, m: 0.8, lv: 'heavy' }); } },
    /* 一息截隙：一記快斬；打在敵人出手的瞬間＝截隙，必爆擊並大量回氣。升級：截隙成功追加三連斬 */
    special_breath(c, t) { const lv = LV(c), kk = K(c.y), m = c.a.mvx;
      if (t === 1) c.a.T = 34 + (lv >= 7 ? 14 : 0);
      if (t === 7) { const busy = G.E.filter(e => e.st === 'atk' && !e.atkHit), hs = cut(c, { a0: -0.7, a1: 0.6, r: 1.7, sq: 0.35, dur: 3 }, { r: 1.8, arc: 1.8, m: 1.0, stun: 40 }), ok = hs.filter(e => busy.includes(e)), d = G.RPG.d(), q = (ok.length ? 30 : 15) * (lv >= 3 ? 1.5 : 1) + (lv >= 10 && ok.length ? 10 : 0);
        d.qi = Math.min(100, (d.qi || 0) + q); G.NUMS.push({ x: H.x, y: H.y - kk - 10, v: '氣 +' + Math.round(q), t: 0, col: '#ffc0d6' }); if (lv >= 5) G.BUFF.add('aspd', 15, 300); m.ok = ok.length;
        if (ok.length) { stop(14); shake(4); G.UI.toast('截隙成功　氣大量回復'); say('截', kk); for (const e of ok) { G.hitN(c.a, () => G.damageOni(e, 0.6 * c.mul, true, true)); marks(e, kk, 4, '255,226,150'); pts('drop', e.x, e.y - 0.5 * kk, kk, 8, { sp: 3.4, up: 1.2, life: 26 }); if (lv >= 10) e.stun = Math.max(e.stun || 0, 90); } } }
      if (lv >= 7 && m.ok) for (let i = 0; i < 3; i++) if (t === 16 + i * 6) cut(c, { a0: i % 2 ? 0.95 : -1.9, a1: i % 2 ? -1.55 : 0.75, r: 1.6, sq: 0.7, dur: 3 }, { r: 1.7, m: 0.3, lv: i === 2 ? 'heavy' : 'light' }); },
    /* 半月歸鞘：收刀架勢，腳下一圈水環；被打自動反擊。沒被打到，架勢結束時補一刀 */
    special_home(c, t) { const lv = LV(c), kk = K(c.y), T = 52 + (lv >= 3 ? 30 : 0);
      if (t === 1) { c.a.T = T; const a0 = c.a; add(T, 'g', (ctx, u) => { if (H.act !== a0) return; const a = Math.min(1, u / 6); AF().fr('p_shion_fx', 'glide_water', 2 + Math.floor(u / 5) % 3, H.x, H.y, { size: kk * (2.4 + 0.15 * Math.sin(u * 0.2)), by: 'w', a: a * 0.9 });
          ctx.save(); ctx.translate(H.x, H.y); ctx.scale(1, 0.4); for (let j = 0; j < 3; j++) { const q = ((u + j * 12) % 36) / 36; ctx.strokeStyle = 'rgba(' + (j % 2 ? '150,205,240' : '225,244,255') + ',' + 0.75 * a * (1 - q) + ')'; ctx.lineWidth = Math.max(1, kk * (0.055 - 0.035 * q)); ctx.beginPath(); ctx.arc(0, 0, kk * (0.35 + 0.95 * q), 0, TAU); ctx.stroke(); } ctx.restore(); }); }
      if (t === T - 6 && !c.a.mvx.ctr) cut(c, { a0: -0.6, a1: 0.5, r: 1.8, sq: 0.3, dur: 3 }, { r: 1.9, arc: 1.6, m: 0.8 }); },
    /* 返脈斷風：一斬 → 後撤 → 放出一道水月牙 */
    special_return(c, t) { const lv = LV(c), kk = K(c.y), R = lv >= 5 ? 6 : 4, pre = lv >= 7 ? 8 : 0;
      if (t === 1) c.a.T = 44 + pre;
      if (t === 6) cut(c, { a0: -2.3, a1: 1.1, r: 1.5, dur: 4 }, { r: 1.6, arc: 2.2, m: 1.0 });
      if (pre && t === 14) cut(c, { a0: 1.1, a1: -2.0, r: 1.6, sq: 0.8, dur: 4 }, { r: 1.7, arc: 2.2, m: 0.8 });
      if (t > 6 + pre && t <= 16 + pre) c.move(-0.11 * (lv >= 3 ? 1.4 : 1), 0); if (t === 8 + pre) c.ghost(12);
      if (t === 20 + pre) { arc(c, { a0: -1.2, a1: 0.9, r: 1.6, sq: 0.6, dur: 4 }); for (const dy of lv >= 10 ? [-0.9, 0.9] : [0]) W.wave(c, { x: c.x + c.f * 0.6 * kk, y: c.y, f: c.f, dist: R, dy, dur: 22, sc: 1, m: 1.2, lv: 'heavy' }); } },
    /* 翻潮織刃：連續進斬，最後一斬把敵人拉回身前 */
    special_tide(c, t) { const lv = LV(c), kk = K(c.y), n = lv >= 7 ? 5 : 3, gap = 11;
      if (t === 1) c.a.T = 8 + n * gap + 10 + (lv >= 10 ? 18 : 0);
      for (let i = 0; i < n; i++) { const fr = 10 + i * gap, last = i === n - 1; if (t > fr - 5 && t <= fr) c.move(0.09, 0);
        if (t === fr) { cut(c, { a0: i % 2 ? 2.0 : -2.0, a1: i % 2 ? -0.9 : 0.9, sq: 0.7, r: 1.5 + i * 0.08, dur: 4 }, { r: 1.6 + i * 0.08, arc: 2.2, m: 0.8, lv: last ? 'heavy' : 'mid', kb: last ? 0 : 0.3 * (lv >= 3 ? 1.5 : 1) });
          if (last && lv >= 5) { const px = c.x + c.f * 1.0 * kk; c.later(3, () => { for (const e of foes(px, c.y, 3 * kk)) if ((e.x - H.x) * c.f > 0) drag(e, px, e.y, 0.7); }); } } }
      if (lv >= 10 && t === 10 + n * gap + 4) { cut(c, { a0: -2.75, a1: 0.7, r: 2.4, sq: 0.32, dur: 6 }, { r: 2.5, arc: 2.6, m: 1.2, lv: 'heavy', kb: 2 }); shake(6); W.wave(c, { x: c.x + c.f * 0.4 * kk, y: c.y, f: c.f, dist: 4, dur: 22, sc: 1.4, m: 0.6, lv: 'heavy', kb: 2 }); } } };
  const KAT_CT = { special_home(c, e) { const lv = LV(c), kk = K(c.y); c.a.mvx.ctr = 1; c.a.T = Math.max(c.a.T, H.t + 30); cut(c, { a0: Math.PI, a1: -Math.PI * 1.02, r: 1.7, sq: 0.4, dur: 6 }, { shape: 'circle', r: 1.8, m: 2.2, lv: 'heavy', crit: lv >= 5, kb: lv >= 7 ? 1.4 : 0 }); stop(8); shake(5); W.ring(c.x, c.y, kk, 1.5);
      if (lv >= 7) c.later(10, () => cut(c, { a0: -2.3, a1: 1.0, r: 1.8, dur: 4 }, { r: 1.9, m: 0.6 }));
      if (lv >= 10) c.later(20, () => { cut(c, { a0: -Math.PI, a1: Math.PI * 1.02, r: 2.1, sq: 0.4, dur: 6 }, { shape: 'circle', r: 2.2, m: 0.8, lv: 'heavy', launch: 40 }); shake(5); }); } };
  /* =====================================================================
   * 野太刀（火）：主體是多段重斬；火只留在刀光本身，地面用地裂、地面爆炸、燃燒帶
   * ===================================================================== */
  const NOD = {
    /* 大車輪：一圈一圈旋轉斬，腳下的地面燒起來；升級後圈數變多，最後一圈把敵人擊飛 */
    skill_daisharin(c, t) { const lv = LV(c), kk = K(c.y), n = 4 + (lv >= 3 ? 2 : 0) + (lv >= 10 ? 2 : 0), gap = 10;
      if (t === 1) c.a.T = 8 + n * gap + 10;
      if (lv >= 7 && t >= 8 && t < 8 + n * gap) { const IN = G.IN, sp = kk * 0.045, nx = H.x + (IN.mx || 0) * sp, ny = H.y + (IN.my || 0) * sp * 0.6; if (G.SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } }   /* r3.525.0：拿掉燃燒；Lv7 旋轉中可以移動（旋風斬） */
      { const q = (t - 6) / gap, i = Math.floor(q), v = q - i, F0 = c.a.mvx.f0 || (c.a.mvx.f0 = c.f);   /* r3.863.0：身體真的轉起來——正面橫掃 → 背身 → 舉刀，左右翻面輪流 */
        if (t < 6) { MX.pose(c, 'back'); c.body(-0.08, 1, 1.02); } else if (i < n) { const S0 = [['side', 1], ['turn', -1], ['stand', -1], ['back', 1]][Math.min(3, Math.floor(v * 4))]; MX.pose(c, S0[0]); H.face = F0 * S0[1]; c.body(0.06, 1.03, 0.97); } else { H.face = F0; MX.pose(c, 'low'); c.body(0.08 * Math.max(0, 1 - (q - n)), 1, 1); } }
      for (let i = 0; i < n; i++) if (t === 8 + i * gap) { const last = i === n - 1; c.move(0.05, 0); if (last) GR.dust(c.x, c.y, kk, 1.3); cut(c, { a0: Math.PI, a1: -Math.PI * 1.03, r: last ? 2.6 : 1.8 + 0.5 * i / n, w: 0.5 + 0.35 * i / n + (last ? 0.2 : 0), sq: 0.38, dur: 8, follow: 1 }, { shape: 'circle', r: last ? 2.3 : 2.05, m: last && lv >= 5 ? 1.4 : 0.9, lv: last ? 'heavy' : 'mid', kb: last && lv >= 5 ? 2 : 0, launch: last && lv >= 10 ? 60 : 0 }); if (last) { shake(lv >= 10 ? 7 : 4); if (lv >= 5) stop(5); } } },
    /* 地走：兩刀起手 → 第三刀劈地，裂痕貼著地面一路往前竄 */
    skill_getsurin(c, t) { const lv = LV(c), kk = K(c.y);
      if (t === 1) c.a.T = 60;
      MX.beat(c, t, [[6, 'back', 'side', 'side', 5], [16, 'rise0', 'rise', 'risen', 7], [28, 'up', 'cut', 'low', 10]]);
      if (t === 6) cut(c, { a0: -2.25, a1: 0.95, r: 1.85, sq: 0.95, dur: 5, msk: 'S04' }, { r: 1.95, m: 0.6 });
      if (t === 16) cut(c, { a0: 1.05, a1: -2.0, r: 1.85, sq: 0.9, dur: 5, msk: 'S05' }, { r: 1.95, m: 0.6 });
      if (t === 28) arc(c, { a0: -2.5, a1: 1.15, r: 2.4, sq: 1, dur: 5, msk: 'S06' });
      if (t === 31) c.hit({ shape: 'sector', r: 2.0, arc: 2.4, m: 3.0, lv: 'heavy', kind: 'cut', kb: 0 });   /* r3.832.0：第三刀劈地本身也算傷害（原本只有往前竄的裂痕，貼身只有遠處的三分之一） */
      if (t === 32) { shake(5); stop(5); const f = c.f, x0 = c.x + f * 1.0 * kk, y0 = c.y, D = 5, n = 5, lanes = lv >= 3 ? [-0.9, 0.9] : [0]; GR.dust(x0, y0, kk, 1.0);
        for (const dy of lanes) { const sk = []; for (let i = 0; i < n; i++) { const x = x0 + f * (0.4 + i * D / n) * kk, y = y0 + dy * kk * (i + 1) / n, last = i === n - 1; c.later(i * 4, () => { GR.crack(x, y, kk, last ? 1.3 : 0.85 + 0.1 * i, 110); pts('ember', x, y - 0.1 * kk, kk, 3, { dir: -Math.PI / 2, spread: 0.7, sp: 2.4, life: 22 }); c.hit({ shape: 'circle', x, y, r: 0.85, m: 1.4, lv: 'heavy', kind: 'cut', launch: 30, skip: sk }).forEach(e => sk.push(e));
              if (last) { if (lv >= 10) { GR.boom(x, y, kk, 1.5); c.hit({ shape: 'circle', x, y, r: 1.6, m: 1.0, lv: 'heavy', kind: 'cut', launch: 50 }); } if (lv >= 7) GR.burn(c, x - f * D * 0.4 * kk, y, kk, 1.6, 90, 0.15, 6, 1); } });
              if (lv >= 5) c.later(30 + (n - 1 - i) * 4, () => { pts('ember', x, y - 0.1 * kk, kk, 4, { dir: -Math.PI / 2, spread: 0.8, sp: 3, life: 24 }); c.hit({ shape: 'circle', x, y, r: 0.85, m: 0.25, lv: 'mid', kind: 'cut' }); }); } } } },
    /* 霸王斬：蓄力 → 兩記重斬逼近 → 劈地，地面裂開爆炸 */
    skill_haousan(c, t) { const lv = LV(c), kk = K(c.y);
      if (t === 1) { c.a.T = 98 + (lv >= 7 ? 24 : 0); if (lv >= 3) c.inv(40); }
      MX.beat(c, t, [[24, 'up', 'cut', 'low', 20], [44, 'up', 'cut', 'low', 14], [68, 'jup', 'cut', 'low', 19]]); MX.jump(c, t, 60, 68, 0.45);   /* r3.863.0：踏一步、舉一次、劈一次，共三次，一次比一次高；第三刀停最久 */
      if (t > 1 && t < 22 && t % 4 === 0) pts('ember', c.x, c.y - 0.1 * kk, kk, 3, { orb: 1.0, inward: 1, up: 1.8, life: 20, stag: 2 });
      if (t > 18 && t <= 24) c.move(0.1, 0); if (t === 24) { cut(c, { a0: -2.45, a1: 0.95, r: 1.85, sq: 0.98, rot: -0.12, dur: 4 }, { r: 2.0, m: 0.6 }); stop(4); shake(3); GR.dust(c.x + c.f * 1.1 * kk, c.y, kk, 0.6); }
      if (t > 38 && t <= 44) c.move(0.1, 0); if (t === 44) { cut(c, { a0: -2.5, a1: 1.0, r: 2.15, sq: 1, rot: 0.12, dur: 4 }, { r: 2.0, m: 0.6 }); stop(6); shake(5); GR.dust(c.x + c.f * 1.2 * kk, c.y, kk, 0.9); }
      if (t === 67) arc(c, { a0: -2.6, a1: 1.1, r: 2.6 + lv * 0.03, w: 1.0, sq: 1, dur: 4, cy: 0.75, hold: 330 });
      if (t === 72) { const x = c.x + c.f * 1.2 * kk, y = c.y, f = c.f; GR.crack(x, y, kk, 1.6, 140); GR.boom(x, y, kk, 1.4, 1); stop(8); shake(8); c.hit({ shape: 'circle', x, y, r: 1.4, m: 2.4, lv: 'heavy', kind: 'blunt', kb: 1.5 });
        if (lv >= 5) GR.burn(c, x, y, kk, 1.4, 120, 0.3, 8);
        if (lv >= 7) { const nn = lv >= 10 ? 5 : 3; for (let i = 0; i < nn; i++) { const xx = x + f * (1.1 + i * 1.0) * kk, big = lv >= 10 && i === nn - 1; c.later(10 + i * 8, () => { GR.crack(xx, y, kk, big ? 1.5 : 0.9); GR.boom(xx, y, kk, big ? 1.8 : 0.9 + i * 0.1); c.hit({ shape: 'circle', x: xx, y, r: big ? 1.8 : 0.95, m: big ? 1.2 : 0.5, lv: 'heavy', kind: 'cut', launch: big ? 60 : 30 }); }); } } } },
    /* 斬鐵：畫面一暗 → 無視防禦的一刀；敵人身上的斬痕稍後才裂開 */
    skill_zantetsu(c, t) { const lv = LV(c), kk = K(c.y), m = c.a.mvx;
      if (t === 1) { c.a.T = 50 + (lv >= 7 ? 16 : 0) + (lv >= 10 ? 14 : 0); if (G.VX && G.VX.dim) G.VX.dim(40, 0.7); G.KF.use('ember', () => G.KF.charge(c.x + c.f * 0.2 * kk, c.y, 1.5, 14, 14)); }
      MX.beat(c, t, lv >= 10 ? [[20, 'up', 'cut', 'low', 19], [56, 'rise0', 'rise', 'risen', 14]] : [[20, 'up', 'cut', 'low', 19]]);
      if (t === 20) { const x = c.x + c.f * 1.1 * kk, y = c.y; arc(c, { a0: -2.55, a1: 1.05, r: 2.4, w: 0.95, sq: 1, dur: 3, cy: 0.7, hold: 300 });   /* r3.739.0 斬鐵：白色直線拿掉 */
        stop(10); shake(7); m.hs = c.hit({ shape: 'sector', r: 2.1, arc: 2, m: 2.6, lv: 'heavy', kind: 'cut', ign: lv >= 3 ? 80 : 50 }); if (lv >= 5) for (const e of m.hs) if (e.boss && alive(e)) G.hitN(c.a, () => G.damageOni(e, 1.3 * c.mul, true, false, { ign: 80 })); GR.crack(x, y, kk, 0.9, 80); }
      if (lv >= 7 && m.hs) for (let i = 0; i < 3; i++) if (t === 34 + i * 6) for (const e of m.hs) if (alive(e)) { marks(e, kk, 3, '255,206,130'); G.hitN(c.a, () => G.damageOni(e, 0.3 * c.mul, i === 2, false, { ign: 80 })); pts('ember', e.x, e.y - 0.5 * kk, kk, 4, { sp: 2.6, up: 1, life: 22 }); }
      if (lv >= 10 && t === 56) { cut(c, { a0: 1.15, a1: -2.2, r: 2.4, w: 0.8, sq: 1, dur: 4, cy: 0.65 }, { r: 2.3, m: 1.0, lv: 'heavy', ign: 80, launch: 40 }); shake(6); stop(6); } },
    /* 轉背截路：轉身 → 反斬兩刀 */
    special_backline(c, t) { const lv = LV(c), kk = K(c.y);
      if (t === 1) c.a.T = 46 + (lv >= 7 ? 16 : 0);
      if (t === 6) { H.face = -H.face; c.a.face0 = H.face; say('返', kk); }
      if (t === 14) { cut(c, { a0: -2.4, a1: 1.1, r: 1.95, dur: 5 }, { r: 2.05, arc: 2.4, m: 1.0, lv: 'heavy', stun: lv >= 5 ? 60 : 0 }); stop(5); shake(4); if (lv >= 3) G.BUFF.add('dr', 20, 120); }
      if (t === 26) cut(c, { a0: 1.05, a1: -2.0, r: 1.95, sq: 0.9, dur: 5 }, { r: 2.05, arc: 2.4, m: 0.6, lv: 'heavy' });
      if (lv >= 7 && t === 40) { const x = c.x + c.f * 1.2 * kk; arc(c, { a0: -2.5, a1: 1.15, r: 2.1, sq: 1, dur: 5 }); GR.crack(x, c.y, kk, 1.2); if (lv >= 10) GR.boom(x, c.y, kk, 1.4, 1); else GR.dust(x, c.y, kk, 1.2); shake(6); c.hit({ shape: 'circle', x, y: c.y, r: 1.5, m: lv >= 10 ? 1.2 : 0.6, lv: 'heavy', kind: 'blunt', kb: 1.5, launch: lv >= 10 ? 40 : 0 }); } },
    /* 蓄勢破守：蓄 → 重斬再補一記下劈；被砍中的敵人防禦下降，身上持續冒火星 */
    special_break(c, t) { const lv = LV(c), kk = K(c.y), m = c.a.mvx;
      if (t === 1) c.a.T = 58;
      if (t > 1 && t < 16 && t % 4 === 0) pts('ember', c.x, c.y - 0.1 * kk, kk, 3, { orb: 0.9, inward: 1, up: 1.6, life: 18, stag: 2 });
      if (t === 20) { stop(6); shake(5); const T2 = lv >= 5 ? 360 : 180; m.hs = cut(c, { a0: -2.1, a1: 0.95, r: 2.0, sq: 1, rot: 0.15, dur: 5 }, { r: 2.1, arc: 2.2, m: 1.2, def: lv >= 3 ? 30 : 20, lv: 'heavy' });
        for (const e of m.hs) { e.db = e.db || {}; e.db.defT = T2; marks(e, kk, 3, '255,206,130'); for (let i = 0; i * 30 < T2; i++) c.later(i * 30, () => { if (!alive(e) || !(e.db && e.db.defT > 0)) return; pts('ember', e.x, e.y - 0.6 * kk * (e.ratio || 1), kk, 3, { sp: 1, up: 1.2, life: 26, rx: 0.3 }); if (lv >= 7 && i % 2 === 0 && i < 10) G.hitN(c.a, () => G.damageOni(e, 0.15 * c.mul, false, false)); }); } if (m.hs.length) say('破守', kk); }
      if (t === 34) { const x = c.x + c.f * 1.2 * kk; cut(c, { a0: -2.5, a1: 1.15, r: 2.1, sq: 1, dur: 5 }, { r: 2.2, m: 0.6, lv: 'heavy' }); GR.crack(x, c.y, kk, 1.0, 80); shake(4); if (lv >= 10) { GR.boom(x, c.y, kk, 1.6, 2); c.later(2, () => c.hit({ shape: 'circle', x, y: c.y, r: 1.7, m: 0.8, lv: 'heavy', kind: 'cut', launch: 40 })); } } },
    /* 拔刀貫線：刀尖在地上劃出一道裂痕 → 一秒後整條引爆 */
    special_drawline(c, t) { const lv = LV(c), kk = K(c.y), D = lv >= 3 ? 4.5 : 3;
      if (t === 1) c.a.T = 44; if (t !== 10) return; arc(c, { a0: -0.5, a1: 0.4, r: 1.9, sq: 0.3, dur: 4 }); const x0 = c.x, y0 = c.y, f = c.f, n = Math.round(D / 1.5) + 1, times = lv >= 10 ? 3 : lv >= 5 ? 2 : 1, life = 60 + (times - 1) * 22;
      for (let i = 0; i < n; i++) c.later(i * 3, () => GR.crack(x0 + f * (0.9 + i * (D - 0.6) / Math.max(1, n - 1)) * kk, y0, kk, 0.95, life + 30));
      add(life, 'g', (ctx, u) => { const g = ease(u / 14), a = Math.min(1, (life - u) / 10) * (0.6 + 0.4 * Math.sin(u * 0.5)); ctx.save(); ctx.translate(0, y0); ctx.scale(1, 0.4); ctx.strokeStyle = 'rgba(255,170,70,' + 0.85 * a + ')'; ctx.lineWidth = Math.max(1.5, kk * 0.04); ctx.beginPath(); ctx.moveTo(x0 + f * 0.5 * kk, 0); ctx.lineTo(x0 + f * (0.5 + D * g) * kk, 0); ctx.stroke(); ctx.restore(); });
      for (let j = 0; j < times; j++) c.later(60 + j * 22, () => { shake(6); for (let i = 0; i < n; i++) GR.boom(x0 + f * (0.9 + i * (D - 0.6) / Math.max(1, n - 1)) * kk, y0, kk, (0.9 + 0.25 * Math.random()) * (1 + j * 0.15), i * 3); c.hit({ shape: 'line', x: x0, y: y0, len: D + 0.4, w: 0.55 + j * 0.1, m: j === 2 ? 1.0 : 1.6, lv: 'heavy', kind: 'cut', launch: 30, face: f });
        if (lv >= 7 && j === times - 1) GR.burn(c, x0 + f * (0.5 + D / 2) * kk, y0, kk, D * 0.5, 100, 0.2, 10); }); },
    /* 長刃離陣：兩刀 → 往後跳開 → 落地 */
    special_leave(c, t) { const lv = LV(c), kk = K(c.y), D = lv >= 3 ? 1.4 : 1.0, m = c.a.mvx;
      if (t === 1) c.a.T = 54 + (lv >= 10 ? 18 : 0);
      if (t === 6) cut(c, { a0: 1.05, a1: -2.0, r: 1.9, sq: 0.9, dur: 5 }, { r: 2.0, m: 0.6 });
      if (t === 16) { cut(c, { a0: -2.3, a1: 1.1, r: 1.95, sq: 0.7, rot: -0.3, dur: 5 }, { r: 2.05, arc: 2.2, m: 1.0, lv: 'heavy' }); shake(3); m.px = c.x + c.f * 0.9 * kk; m.py = c.y; if (lv >= 7) { GR.crack(m.px, m.py, kk, 1.0, 60); c.later(28, () => { GR.boom(m.px, m.py, kk, 1.4); c.hit({ shape: 'circle', x: m.px, y: m.py, r: 1.5, m: 0.8, lv: 'heavy', kind: 'cut' }); }); } }
      if (t > 16 && t <= 30) { c.move(-D * 1.6 / 14, 0); H.hop = Math.sin((t - 16) / 14 * Math.PI) * 0.45 * kk; }
      if (t === 31) { H.hop = 0; GR.dust(c.x, c.y, kk, lv >= 5 ? 1.5 : 0.9); if (lv >= 5) { shake(5); c.hit({ shape: 'circle', r: 1.8, m: 0.8, lv: 'heavy', kind: 'blunt', kb: 1.2 }); } }
      if (lv >= 10 && t > 40 && t <= 46) { c.move(2.2 / 6, 0); c.inv(6); if (t % 2) c.ghost(8); }
      if (lv >= 10 && t === 47) { cut(c, { a0: -2.5, a1: 1.15, r: 2.2, sq: 0.5, dur: 5 }, { r: 2.3, arc: 2.6, m: 1.2, lv: 'heavy', kb: 1.5 }); shake(6); stop(6); } } };
  /* =====================================================================
   * 薙刀（風／葉）：主體是大範圍橫掃多段；葉片當點綴，龍捲只留在嵐、千鳥收尾與立架截飛
   * ===================================================================== */
  const NAG = {
    /* 嵐：原地連續旋轉掃擊，葉片繞身；可以邊轉邊走 */
    skill_arashi(c, t) { const lv = LV(c), kk = K(H.y), dur = lv >= 3 ? 180 : 120;
      if (t === 1) { c.a.T = dur + 12; pts('leaf', 0, 0, kk, 26, { follow: 1, fy: -0.4 * kk, orb: 1.7, up: 0.3, life: dur, stag: dur * 0.8, spin: 1.5, ry: 0.4 }); }
      if (t > dur) return;
      if (t % 12 === 6) { arc(c, { x: H.x, y: H.y, a0: Math.PI, a1: -Math.PI * 1.03, r: 2.05, sq: 0.36, dur: 9, follow: 1, cy: 0.35 + 0.3 * ((t / 12) % 2) }); c.hit({ shape: 'circle', x: H.x, y: H.y, r: 2.1, m: 0.45, lv: 'light', kind: 'cut' }); }
      if (lv >= 7 && t % 6 === 0) for (const e of foes(H.x, H.y, 3.4 * kk)) drag(e, H.x, H.y, 0.035);
      if (lv >= 5 && t === dur) { const big = lv >= 10, x = H.x + c.f * 0.6 * kk, y = H.y, L = big ? 150 : 120, sc = big ? 1.5 : 1; N.tornado(x, y, kk, L, sc); for (let i = 1; i * 20 < L; i++) c.later(i * 20, () => { c.hit({ shape: 'circle', x, y, r: 1.3 * sc, m: 0.3, lv: 'light', kind: 'cut' }); for (const e of foes(x, y, 2.6 * sc * kk)) drag(e, x, y, 0.12); });
        if (big) c.later(L, () => { shake(7); pts('leaf', x, y - 0.6 * kk, kk, 30, { sp: 6, up: 1, life: 40 }); c.hit({ shape: 'circle', x, y, r: 2.6, m: 1.2, lv: 'heavy', kind: 'cut', kb: 3, launch: 40 }); }); } },
    /* 千鳥：疾風突進穿過敵人，停下時回身一掃 */
    skill_chidori(c, t) { const lv = LV(c), kk = K(c.y), m = c.a.mvx, n = lv >= 10 ? 3 : lv >= 3 ? 2 : 1, per = 26;
      if (t === 1) { c.a.T = 12 + n * per + 10; pts('leaf', c.x, c.y - 0.4 * kk, kk, 6, { orb: 0.9, inward: 1, up: 0.4, life: 12, stag: 6 }); }
      for (let i = 0; i < n; i++) { const t0 = 10 + i * per; if (t === t0) { if (i) { H.face = -H.face; c.a.face0 = H.face; } m.sk = []; m.x0 = c.x; N.gust(c, { x: c.x, y: c.y, f: c.f, dist: 3.5, dur: 9, sc: 1.2 }); }
        if (t > t0 && t <= t0 + 8) { c.move(3.5 / 8, 0); c.inv(6); if (t % 2) c.ghost(8); c.hit({ shape: 'circle', r: 1.0, m: 1.2, lv: 'mid', kind: 'cut', skip: m.sk }).forEach(e => m.sk.push(e)); if (t % 2 === 0) pts('leaf', c.x, c.y - 0.5 * kk, kk, 3, { dir: c.f > 0 ? Math.PI : 0, spread: 0.8, sp: 1.6, life: 26, stag: 1 }); }
        if (t === t0 + 10) { H.face = -H.face; c.a.face0 = H.face; cut(c, { a0: -2.6, a1: 0.6, r: 2.05, sq: 0.42, dur: 5 }, { r: 2.15, arc: 2.6, m: 0.6 }); H.face = -H.face; c.a.face0 = H.face; const xa = m.x0, xb = c.x, y = c.y, f = c.f;
          if (lv >= 5) for (let q = 0; q < 3; q++) c.later(14 + q * 30, () => { pts('leaf', (xa + xb) / 2, y - 0.4 * kk, kk, 8, { dir: f > 0 ? 0 : Math.PI, spread: 0.3, sp: 3, life: 30, rx: Math.abs(xb - xa) / kk * 0.5 }); c.hit({ shape: 'line', x: xa, y, len: Math.abs(xb - xa) / kk, w: 0.6, m: 0.3, lv: 'light', kind: 'cut', face: f }); });
          if (lv >= 7 && i === n - 1) { const big = lv >= 10, L = big ? 110 : 70, sc = big ? 1.5 : 1, tx = xb + f * 0.8 * kk; N.tornado(tx, y, kk, L, sc, 4); for (let q = 1; q * 20 < L; q++) c.later(4 + q * 20, () => { c.hit({ shape: 'circle', x: tx, y, r: 1.3 * sc, m: 0.35, lv: 'mid', kind: 'cut', launch: 20 }); for (const e of foes(tx, y, 2.6 * sc * kk)) drag(e, tx, y, 0.12); }); } } } },
    /* 燕舞：一段一段的舞斬，邊斬邊往前 */
    skill_enbu(c, t) { const lv = LV(c), kk = K(c.y), n = 5 + (lv >= 3 ? 2 : 0) + (lv >= 7 ? 2 : 0), gap = 8, te = 6 + n * gap + 6;
      if (t === 1) c.a.T = te + (lv >= 10 ? 20 : 8);
      for (let i = 0; i < n; i++) if (t === 6 + i * gap) { c.move(0.06, 0); const hs = cut(c, { a0: i % 2 ? 1.1 : -2.4, a1: i % 2 ? -2.4 : 1.1, sq: 0.5 + (i % 3) * 0.15, rot: i % 2 ? 0.2 : -0.2, r: 2.0, dur: 5 }, { r: 2.1, arc: 2.4, m: 0.6 }); if (lv >= 5 && hs.length) { const d = G.RPG.d(); d.qi = Math.min(100, (d.qi || 0) + 1); } if (i % 3 === 0) pts('leaf', c.x + c.f * kk, c.y - 0.5 * kk, kk, 4, { sp: 2.4, life: 26 }); }
      if (lv >= 10 && t === te) { cut(c, { a0: Math.PI, a1: -Math.PI * 1.03, r: 2.4, sq: 0.38, dur: 8 }, { shape: 'circle', r: 2.5, m: 1.0, lv: 'heavy', launch: 50 }); pts('leaf', c.x, c.y - 0.5 * kk, kk, 18, { sp: 5, up: 1, life: 36 }); shake(5); stop(5); } },
    /* 旋風薙：聚風 → 大橫掃把敵人吹開。升級：反向再掃、最後迴旋一圈 */
    skill_senpu(c, t) { const lv = LV(c), kk = K(c.y), r = lv >= 3 ? 2.6 : 2.05;
      if (t === 1) { c.a.T = 44 + (lv >= 7 ? 16 : 0) + (lv >= 10 ? 18 : 0); N.gather(c.x, c.y, kk, 12, 1.1); }
      if (t === 14) { cut(c, { a0: -2.9, a1: 1.5, r, sq: 0.4, dur: 7 }, { r: r + 0.15, arc: 3.1, m: 1.4, lv: 'heavy', kb: 1.6 }); N.ribbons(c.x + c.f * 1.2 * kk, c.y - 0.5 * kk, c.f, kk, 1.4, 1); pts('leaf', c.x + c.f * kk, c.y - 0.5 * kk, kk, 14, { dir: c.f > 0 ? 0 : Math.PI, spread: 1.1, sp: 4, life: 36 }); stop(5); shake(5); }
      if (lv >= 5 && t === 28) for (const e of foes(c.x, c.y, 3.4 * kk)) drag(e, c.x + c.f * 1.2 * kk, c.y, 0.6);
      if (lv >= 7 && t === 36) { cut(c, { a0: 1.5, a1: -2.9, r, sq: 0.4, dur: 7 }, { r: r + 0.15, arc: 3.1, m: 0.8, lv: 'heavy', kb: 1.0 }); shake(4); }
      if (lv >= 10 && t === 54) { cut(c, { a0: Math.PI, a1: -Math.PI * 1.03, r: r + 0.2, sq: 0.38, dur: 8 }, { shape: 'circle', r: r + 0.35, m: 1.0, lv: 'heavy', launch: 50 }); pts('leaf', c.x, c.y - 0.5 * kk, kk, 20, { sp: 5.5, up: 1, life: 38 }); shake(6); stop(6); } },
    /* 環流回刃：往旁邊滑開 → 迴旋一斬 */
    special_current(c, t) { const lv = LV(c), kk = K(c.y), D = lv >= 3 ? 1.5 : 1, m = c.a.mvx;
      if (t === 1) { c.a.T = 42 + (lv >= 10 ? 14 : 0); m.dir = (G.IN.my || 0.6); m.px = c.x; m.py = c.y; pts('leaf', c.x, c.y - 0.4 * kk, kk, 6, { sp: 2, life: 24 }); }
      if (t <= 10) { c.move(0, m.dir * 0.1 * D); if (lv >= 5) c.inv(4); if (t % 3 === 0) c.ghost(10); }
      if (lv >= 7 && t === 12) { const o = { x: m.px, y: m.py, f: c.f, a0: Math.PI, a1: -Math.PI * 1.03, r: 2.0, sq: 0.38, dur: 8, free: 1 }; G.WFX.arc(o, 2.0); c.hit({ shape: 'circle', x: m.px, y: m.py, r: 2.05, m: 0.6, lv: 'mid', kind: 'cut' }); }
      if (t === 14) { cut(c, { a0: Math.PI, a1: -Math.PI * 1.03, r: 2.05, sq: 0.38, dur: 8 }, { shape: 'circle', r: 2.1, m: 1.2 }); pts('leaf', c.x, c.y - 0.4 * kk, kk, 10, { sp: 3.4, life: 30 }); shake(3); }
      if (lv >= 10 && t === 28) { cut(c, { a0: -Math.PI, a1: Math.PI * 1.03, r: 2.3, sq: 0.38, dur: 8, cy: 0.3 }, { shape: 'circle', r: 2.4, m: 0.8, lv: 'heavy', launch: 50 }); pts('leaf', c.x, c.y - 0.4 * kk, kk, 16, { sp: 4.5, up: 1.2, life: 34 }); shake(5); } },
    /* 雙向斷陣：前後同時各一斬 */
    special_double(c, t) { const lv = LV(c), kk = K(c.y), both = (a, h) => { for (const f of [c.f, -c.f]) { arc(c, Object.assign({ f }, a)); c.hit(Object.assign({ shape: 'sector', face: f, kind: 'cut', lv: 'mid', arc: 2.2 }, h)); } };
      if (t === 1) c.a.T = 34 + (lv >= 3 ? 12 : 0) + (lv >= 5 ? 12 : 0) + (lv >= 7 ? 12 : 0) + (lv >= 10 ? 14 : 0);
      let q = 10; if (t === q) { both({ a0: -2.0, a1: 0.9, sq: 0.8, rot: -0.4, r: 2.0, dur: 5 }, { r: 2.1, m: 1.0 }); shake(3); }
      if (lv >= 3 && t === (q += 12)) both({ a0: 2.0, a1: -0.9, sq: 0.8, rot: 0.4, r: 2.0, dur: 5 }, { r: 2.1, m: 0.5 });
      if (lv >= 7 && t === (q += 12)) both({ a0: -2.6, a1: 0.6, sq: 0.42, r: 2.2, dur: 5 }, { r: 2.3, m: 0.5 });
      if (lv >= 5 && t === (q += 12)) { pts('leaf', c.x, c.y - 0.5 * kk, kk, 18, { sp: 4.5, up: 0.8, life: 34 }); shake(5); cut(c, { a0: Math.PI, a1: -Math.PI * 1.03, r: 1.9, sq: 0.38, dur: 7 }, { shape: 'circle', r: 2.0, m: 1.0, lv: 'heavy' }); }
      if (lv >= 10 && t === (q += 14)) { cut(c, { a0: -Math.PI, a1: Math.PI * 1.03, r: 2.4, sq: 0.38, dur: 8, cy: 0.3 }, { shape: 'circle', r: 2.5, m: 0.8, lv: 'heavy', launch: 50 }); shake(6); stop(5); } },
    /* 引群開路：一掃把前方敵人吹開，一道風往前吹出去 */
    special_openpath(c, t) { const lv = LV(c), kk = K(c.y), kb = lv >= 3 ? 4 : 2.7;
      if (t === 1) c.a.T = 40 + (lv >= 7 ? 16 : 0) + (lv >= 10 ? 16 : 0);
      if (t === 12) { cut(c, { a0: -2.6, a1: 1.3, r: 2.05, sq: 0.45, dur: 6 }, { r: 2.15, arc: 2.6, m: 1.1, kb }); shake(4); N.gust(c, { x: c.x + c.f * 0.4 * kk, y: c.y, f: c.f, dist: 4.5, dur: 14, sc: 1.4 }); pts('leaf', c.x + c.f * kk, c.y - 0.5 * kk, kk, 12, { dir: c.f > 0 ? 0 : Math.PI, spread: 0.5, sp: 6, life: 34 }); if (lv >= 5) G.BUFF.add('spd', 30, 180); }
      if (lv >= 7 && t > 22 && t <= 28) c.move(0.2, 0);
      if (lv >= 7 && t === 28) cut(c, { a0: 1.3, a1: -2.6, r: 2.05, sq: 0.45, dur: 6 }, { r: 2.15, arc: 2.6, m: 0.6, kb: kb * 0.6 });
      if (lv >= 10 && t > 38 && t <= 44) c.move(0.2, 0);
      if (lv >= 10 && t === 44) { cut(c, { a0: -2.9, a1: 1.5, r: 2.5, sq: 0.4, dur: 7 }, { r: 2.6, arc: 3.0, m: 1.0, lv: 'heavy', kb: 5 }); pts('leaf', c.x + c.f * kk, c.y - 0.5 * kk, kk, 16, { dir: c.f > 0 ? 0 : Math.PI, spread: 0.6, sp: 7, life: 36 }); shake(6); stop(5); } },
    /* 立架截飛：放出龍捲，繞著敵人轉並持續攻擊 → 把敵人捲上去 → 摔落昏迷 */
    special_upright(c, t) { const lv = LV(c), kk = K(c.y);
      if (t === 1) { c.a.T = 40; N.gather(c.x + c.f * 0.5 * kk, c.y, kk, 12, 1); }
      if (t !== 14) return; arc(c, { a0: 0.9, a1: -1.6, r: 2.0, sq: 1, dur: 5 }); const tg = near(c, 5, 0), cx0 = tg ? tg.x : c.x + c.f * 2.2 * kk, cy0 = tg ? tg.y : c.y, nT = lv >= 10 ? 3 : lv >= 7 ? 2 : 1, ORB = 90 + (lv >= 3 ? 30 : 0), stunT = lv >= 10 ? 180 : lv >= 5 ? 120 : 60, R0 = 1.25 * kk, LIFE = ORB + 44, P = [], ctr = [cx0, cy0];
      for (let j = 0; j < nT; j++) { const p = [c.x + c.f * 0.8 * kk, c.y]; P.push(p); N.tornado(0, 0, kk, LIFE, 0.9, 0, { p }); }
      for (let i = 0; i <= LIFE; i++) c.later(i, () => { if (tg && alive(tg) && i < ORB) { ctr[0] += (tg.x - ctr[0]) * 0.1; ctr[1] += (tg.y - ctr[1]) * 0.1; }
        P.forEach((p, j) => { const an = i * 0.085 + j / nT * TAU, rr = i < ORB ? R0 : R0 * Math.max(0, 1 - (i - ORB) / 12), tx = ctr[0] + Math.cos(an) * rr, ty = ctr[1] + Math.sin(an) * rr * 0.45, s = i < 14 ? 0.18 : 0.5; p[0] += (tx - p[0]) * s; p[1] += (ty - p[1]) * s; });
        if (i > 12 && i < ORB && i % 15 === 0) for (const p of P) c.hit({ shape: 'circle', x: p[0], y: p[1], r: 1.0, m: 0.3, lv: 'light', kind: 'cut' });
        if (i < ORB && i % 4 === 0) for (const e of foes(ctr[0], ctr[1], 2.2 * kk)) drag(e, ctr[0], ctr[1], 0.06);
        if (i === ORB + 10) { shake(5); pts('leaf', ctr[0], ctr[1] - 0.5 * kk, kk, 16, { orb: 0.8, up: 3, life: 36, spin: 2 }); c.hit({ shape: 'circle', x: ctr[0], y: ctr[1], r: 1.7, m: 0.5, lv: 'mid', kind: 'cut', launch: 34 }); }
        if (i === LIFE) { GR.dust(ctr[0], ctr[1], kk, 1.3 + 0.2 * nT); shake(7); stop(6); for (const e of c.hit({ shape: 'circle', x: ctr[0], y: ctr[1], r: 1.9, m: 1.0 + 0.3 * (nT - 1), lv: 'heavy', kind: 'blunt', stun: stunT })) say('昏', kk); } }); } };
  const NAG_CT = {};
  /* ---------- 說明文字與冷卻：[說明, Lv3, Lv5, Lv7, Lv10] ---------- */
  const TXT = G.DATA['170_wskill'].TXT;
  const RUNS = { katana: KAT, nodachi: NOD, naginata: NAG }, CTS = { katana: KAT_CT, nodachi: {}, naginata: NAG_CT };
  const ART = { katana: ['p_shion_fx', 'b_kappa'], nodachi: ['b_osakabe', 'b_oni', 'b_ezo'], naginata: ['b_susanoo', 'b_ezo'] }, NOGUARD = { naginata: { special_upright: 1 } }, NAMES = { nodachi: { skill_getsurin: '地走' } }; let loading = 0;
  function texts(w) { const L = G.WPN.LIST && G.WPN.LIST.find(x => x.id === w), T = TXT[w]; if (!L || !T) return; for (const s of L.sk) { const v = T[s.id]; if (!v) continue; const nm = NAMES[w] && NAMES[w][s.id]; if (nm && s.n !== nm) s.n = nm; if (s.d !== v[0] || s.d7 !== v[3]) { s.d = v[0]; s.d3 = v[1]; s.d5 = v[2]; s.d7 = v[3]; s.d10 = v[4]; } const cd = s.t === '特技' ? 9 : 5; if (s.cd !== cd) s.cd = cd; } }
  function patch() { const M = G.MV2; if (!M || !M.U) return; for (const w in RUNS) { const U = M.U[w]; if (!U) continue; for (const k in RUNS[w]) { const d = U[k]; if (!d) continue; if (d.run !== RUNS[w][k]) d.run = RUNS[w][k]; const nm = NAMES[w] && NAMES[w][k]; if (nm && d.n !== nm) d.n = nm; const ct = CTS[w][k]; if (ct && d.counter !== ct) d.counter = ct; if (NOGUARD[w] && NOGUARD[w][k]) { if (d.counter) d.counter = null; if (d.kind !== 'skill') d.kind = 'skill'; if (d.cat === '架') d.cat = ''; } } } }
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0.apply(this, arguments); try { patch(); } catch (x) { console.warn('wskill', x); } };
  setInterval(() => { try { if (!G.WPN || !G.WPN.LIST) return; for (const q in TXT) texts(q); } catch (e) { } }, 500);   /* r3.231.0：說明與冷卻不論在哪個畫面都寫回（原本只在遊戲中寫，選單裡可能還是舊說明） */
  setInterval(() => { try { if (G.mode !== 'play' || !G.WPN || !G.WPN.curId || !G.ANIM) return; const w = G.WPN.curId(), L = ART[w]; if (!L) return; for (const k of L) { const u = G.ANIM.get(k); if (u) u.lu = performance.now(); }
      if (loading || L.every(k => G.ANIM.get(k))) return; loading = 1; (async () => { for (const k of L) if (!G.ANIM.get(k)) { try { await G.ANIM.load(k); } catch (e) { } } loading = 0; })(); } catch (e) { } }, 2000);
  return { RUNS, W, F, N, pts, ready: w => (ART[w] || []).every(k => G.ANIM && G.ANIM.get(k)) };
})();
}));

/* ■ 172_stfx
 * 內容    : ・圖集 x2_st（a/p/x2_st.json＋一頁圖）：freeze 12 格、chill 8 格、stun 8 格（另有精英氣焰 aura_b／aura_f 由 89 使用）。
 *           ・麻痺用 x2_wn 的 yr_coil（長槍纏雷）。
 *           ・圖集第一次用到才下載；還沒載好時 on() 回傳 false，88 繼續用原本的冰殼／冰晶小點。
 *           ・短暫的硬直（暈眩 < 40 格）不畫星星，避免一直閃。
 * 依賴    : 88_rune（G.AFX、e.st2：frz 冰凍、fr 冰霜層數、sk 感電）、03_actors（e.stun）、15_skill（e.db.slow）。
 */
G.MOD(1580, '172_stfx', (function () {
  'use strict';
  const ST = 'x2_st', WN = 'x2_wn', HH = G.FN.hh, S = G.FN.depth, AF = () => G.AFX;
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
}));

/* ■ 324_stfx2
 * 內容    : ・開關 G.STFX_V2（預設 true；設 false 退回舊版。true 時 88／172／197 的舊狀態畫法停用）。
 *           ・冰凍：每隻敵人用種子組冰殼（底座＋側牆＋主塊＋頂蓋＋冰刺＋氣泡＋高光＋冷霧），由下往上結冰 0.25 秒；
 *             最後 0.4 秒長裂紋；解凍碎裂＝碎塊飛散＋粉末＋冰環＋殘冰。頭目只結下半身。
 *           ・冰霜 1～2 層：腳下霜草＋霜花；燃燒：火苗依層數 1／2／3 階＋火星；感電：間歇電弧＋電光；
 *           ・暈眩：頭上三道墨圈旋轉＋墨點；流血：滴血＋地面血漬；破甲：剛中招甲片爆開。
 *           ・頭上圖示列（S3）取代「緩速」大字；頭目不畫（頭目用血條下方文字）。
 * 依賴    : 88_rune（e.st2）、03_actors（e.stun、e.bleed）、15_skill（e.db）、197_slow（緩速）、26_boss（isBossLike）。
 */
G.MOD(2940, '324_stfx2', (function () {
  'use strict';
  if (G.STFX_V2 === undefined) G.STFX_V2 = true;   /* 設 false 可退回舊版 */
  const R = G.DATA['324_stfx2'].R;
  const HH = G.FN.hh, S = G.FN.depth, hgt = e => HH() * (e.ratio || 1) * S(e.y);
  const isB = e => !!(G.BOSS && G.BOSS.isBossLike && G.BOSS.isBossLike(e));
  let IMG = null, RDY = false; const img = () => { if (!IMG) { IMG = new Image(); IMG.onload = () => { const fin = () => { RDY = true; IMG.__k = 'sx_st2'; try { preBake(); } catch (x) {} if (ATL && G.GLR && G.GLR.warm) G.GLR.warm(ATL); };   /* r3.641.0：原圖只拿來做圖集，不再上傳顯示卡（省 17MB）；改預先上傳圖集 */ if (IMG.decode) IMG.decode().then(fin, fin); else fin(); }; IMG.src = 'a/p/sx_st2.webp?v=' + G.VER; } return RDY && IMG.naturalWidth ? IMG : null; };
  (function kick() { if (G.mode === 'play') { setTimeout(img, 2000); return; } setTimeout(kick, 500); })();   /* r3.639.0：進遊戲後先載、解碼完預先上傳（原本第一次中狀態才載） */
  const ON = () => !!G.STFX_V2 && !!img();
  /* 上色：灰階零件 × 顏色（保留明暗），快取成小畫布 */
  /* r3.640.0：上色零件改成合成一張圖集（原本每個零件＋顏色各一張小畫布＝各一張貼圖，WebGL 一直換圖，8 隻中狀態時每格約 40 次繪製） */
  const AW = 2048, PAD = 2, TC = {}; let ATL = null, AG = null, ax0 = 0, ay0 = 0, rowH = 0;
  function grow(need) { const H = Math.ceil(need / 256) * 256; if (ATL && ATL.height >= H) return true; if (H > 4096) return false;
    const c = document.createElement('canvas'); c.width = AW; c.height = H; const g = c.getContext('2d'); if (ATL) g.drawImage(ATL, 0, 0); c.__k = 'sx_st2'; ATL = c; AG = g; return true; }
  function tint(k, col) { const id = k + col, hit = TC[id]; if (hit !== undefined) return hit; const im = img(), r = R[k]; if (!im || !r) return null;
    const w = r[2], h = r[3]; if (ax0 + w + PAD > AW) { ax0 = 0; ay0 += rowH + PAD; rowH = 0; } if (!grow(ay0 + h + PAD)) return (TC[id] = null);
    const x = ax0, y = ay0, g = AG; ax0 += w + PAD; rowH = Math.max(rowH, h);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(im, r[0], r[1], w, h, x, y, w, h);
    if (col) { g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fillRect(x, y, w, h); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, r[0], r[1], w, h, x, y, w, h); }
    g.restore(); return (TC[id] = { x, y, w, h }); }
  /* 常用組合在圖片載好時一次做好（之後才加的會讓整張重傳一次） */
  const PRE = 'S3_1#8fd0ff S3_2#ff9a8a S3_3#ffd36a S3_4#e0c49a S3_5#ff6a7a S3_6#ffab5a S3_7#bfe6ff S3_8#d4b8ff S3_9#d8d2e6 S3_1#ffb3b3 S6_6#ffb3b3 S6_7#ffb3b3 S6_8#ffb3b3 S6_9#ffb3b3 ' +
    'I1_1#bfe6ff I1_2#bfe6ff I1_3#bfe6ff I1_2#8fcdf5 I1_4#8fcdf5 I1_5#8fcdf5 I1_6#8fcdf5 I1_7#8fcdf5 I1_8#8fcdf5 I2_1#dff3ff I2_2#bfe6ff I2_3#ffffff I2_3#e8f7ff I2_4#ffffff I2_5#bfe6ff I2_6#bfe6ff I2_7#bfe6ff I2_8#e8f7ff ' +
    'I3_1#bfe6ff I3_2#bfe6ff I3_3#bfe6ff I3_4#bfe6ff I3_5#bfe6ff I3_6#e6f6ff I3_7#bfe6ff I3_8#bfe6ff I3_9#bfe6ff ' +
    'S1_1#ff9a3a S1_2#ff9a3a S1_3#ff9a3a S1_1#ffcf6a S1_4#ffcf6a S1_5#ffcf6a S1_6#c6a8ff S1_6#9fe0ff S1_7#c6a8ff S1_7#9fe0ff S1_8#9fe0ff S1_9#c6a8ff ' +
    'S2_1#2a2633 S2_3#2a2633 S2_5#b0182c S2_6#b0182c S2_7#cdb89a S2_8#cdb89a S2_9#d8c8b0 I3_4#b8a68a';
  function preBake() { const L = PRE.split(' ').map(t => { const [k, c] = t.split('#'); return [k, c ? '#' + c : '']; }); for (const k in R) if (/^S[3-6]_/.test(k)) L.push([k, '']);
    L.sort((a, b) => (R[b[0]] ? R[b[0]][3] : 0) - (R[a[0]] ? R[a[0]][3] : 0)); for (const [k, c] of L) tint(k, c); }   /* 由高到矮排，圖集較矮（約 2048×1792） */
  /* 畫零件：w＝寬（像素）；ax/ay 錨點（0～1）；o: a, rot, fx(水平翻), add, col, sy(縱向縮)
   *  r3.640.0：狀態特效畫的時候先排隊，最後一般疊色一批、發光一批（原本兩種交錯，WebGL 每換一次就多一次繪製） */
  const QN = [], QA = []; let DEF = 0, CLIP = 0;
  function P(k, x, y, w, o) { o = o || {}; const t = tint(k, o.col || ''); if (!t) return; const ctx = G.ctx, h = w * t.h / t.w * (o.sy || 1), a = Math.max(0, Math.min(1, o.a == null ? 1 : o.a)); if (a <= 0) return;
    ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); if (o.fx) ctx.scale(-1, 1);
    const dx = -w * (o.ax == null ? 0.5 : o.ax), dy = -h * (o.ay == null ? 0.5 : o.ay);
    if (DEF && !CLIP) { (o.add ? QA : QN).push([ctx.getTransform(), a, t, dx, dy, w, h]); ctx.restore(); return; }
    ctx.globalAlpha = a; if (o.add) ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(ATL, t.x, t.y, t.w, t.h, dx, dy, w, h); ctx.restore(); }
  function qFlush() { if (!QN.length && !QA.length) return; const ctx = G.ctx; ctx.save();
    for (const [Q, op] of [[QN, 'source-over'], [QA, 'lighter']]) { ctx.globalCompositeOperation = op; for (const q of Q) { ctx.setTransform(q[0]); ctx.globalAlpha = q[1]; const t = q[2]; ctx.drawImage(ATL, t.x, t.y, t.w, t.h, q[3], q[4], q[5], q[6]); } Q.length = 0; }
    ctx.restore(); }
  const rnd = s => { s = Math.sin(s * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const ICE = '#bfe6ff', ICE2 = '#8fcdf5', FIRE = '#ff9a3a', FIRE2 = '#ffcf6a', VOLT = '#c6a8ff', VOLT2 = '#9fe0ff', INK = '#2a2633', BLD = '#b0182c';

  /* ---------- 粒子 ---------- */
  const PL = [];
  function pt(k, x, y, w, o) { if (PL.length > 160) return; PL.push(Object.assign({ k, x, y, w, vx: 0, vy: 0, g: 0, rot: 0, vr: 0, t: 0, life: 30, a0: 1, gw: 0, fin: 0 }, o)); }
  function drawPL() { for (let i = PL.length - 1; i >= 0; i--) { const p = PL[i]; p.t++; if (p.t > p.life) { PL.splice(i, 1); continue; }
      p.vy += p.g; p.x += p.vx; p.y += p.vy; p.rot += p.vr; if (p.gy != null && p.y > p.gy) { p.y = p.gy; p.vy *= -0.25; p.vx *= 0.6; p.vr *= 0.5; }
      const q = p.t / p.life, a = p.a0 * (p.fin && q < p.fin ? q / p.fin : 1) * (q > 0.6 ? (1 - q) / 0.4 : 1);
      P(p.k, p.x, p.y, p.w * (1 + p.gw * q), { a, rot: p.rot, col: p.col, add: p.add, fx: p.fx, sy: p.sy, ay: p.ay }); } }

  /* ---------- 冰凍：組裝 ---------- */
  function iceBuild(sd) { const r = i => rnd(sd * 7.3 + i);   /* 每隻敵人固定組合 */
    return { main: r(1) < 0.5 ? 'I1_3' : 'I1_2', cap: r(2) < 0.5 ? 'I1_4' : 'I1_5', capFx: r(3) < 0.5, capOff: (r(4) - 0.5) * 0.25,
      walls: 2 + (r(5) * 3 | 0), spk: [['I1_6', 'I1_7', 'I1_8'][r(6) * 3 | 0], ['I1_6', 'I1_7', 'I1_8'][r(7) * 3 | 0]], spkS: r(8) < 0.5 ? -1 : 1,
      bub: r(9), hi: r(10) }; }
  function drawIce(e, m, s, h) { const B = m.ib || (m.ib = iceBuild(m.sd + (e.id || 0))), boss = isB(e), el = G.t - m.fz, g = Math.min(1, el / 15), w = h * 0.62, x = e.x, y = e.y;
    const top = y - h * (boss ? 0.55 : 1.08), crack = s.frz < 24 ? 1 - s.frz / 24 : 0, ctx = G.ctx;
    /* 地面：霜草＋冷霧（不受結冰遮罩） */
    P('I2_6', x, y + h * 0.02, w * 2.0, { a: 0.55 * g, col: ICE, sy: 0.45 });
    P('I1_1', x, y + h * 0.04, w * 1.45, { a: 0.9 * g, col: ICE, ay: 0.62 });
    const clp = g < 1; if (clp) { qFlush(); ctx.save(); ctx.beginPath(); ctx.rect(x - w * 2, y + h * 0.1 - (y + h * 0.1 - top + h * 0.15) * g, w * 4, h * 2); ctx.clip(); CLIP = 1; }   /* 由下往上長（r3.640.0：長完就不再裁切，裁切中 WebGL 會退回 2D） */
    const sh = boss ? 0.55 : 1;
    if (!boss) P(B.cap, x + w * B.capOff * 0.3, top + h * 0.27, w * 1.16, { a: 0.9, col: ICE2, fx: B.capFx, ay: 0.62 });   /* 圓頂：先畫在後面，下緣被冰殼蓋住接起來；跟側牆同色 */
    for (let i = 0; i < B.walls; i++) { const side = i % 2 ? 1 : -1, k = 0.85 + rnd(B.bub * 9 + i) * 0.3, off = (0.32 + 0.1 * (i >> 1)) * side;
      P('I1_2', x + w * off, y + h * 0.03, w * 0.5 * k, { a: 0.92, col: ICE2, fx: side > 0, ay: 1, sy: sh * (h * (0.78 + 0.2 * k)) / (w * 0.5 * k * 1.855) }); }
    P(B.main, x, y + h * 0.03, w * 1.1, { a: 0.66, col: ICE, ay: 1, sy: sh * (h * 1.08) / (w * 1.15 * (R[B.main][3] / R[B.main][2])) });
    
    P(B.spk[0], x + w * 0.55 * B.spkS, y + h * 0.04, w * 0.42, { a: 0.9, col: ICE2, ay: 1, fx: B.spkS < 0 });
    P(B.spk[1], x - w * 0.5 * B.spkS, y + h * 0.04, w * 0.34, { a: 0.85, col: ICE2, ay: 1, fx: B.spkS > 0 });
    P('I2_2', x + w * (B.bub - 0.5) * 0.4, y - h * sh * 0.45, w * 0.55, { a: 0.55, col: ICE });
    if (clp) { ctx.restore(); CLIP = 0; }
    if (g >= 1) { const tw = (G.t + m.sd) % 70; if (tw < 16) P('I2_8', x + w * (B.hi - 0.5) * 0.7, top + h * 0.2 + h * 0.3 * B.bub, w * 0.4 * Math.sin(tw / 16 * Math.PI), { a: 0.95, add: 1, col: '#e8f7ff' });
      P('I2_1', x - w * 0.18, y - h * sh * 0.55, w * 0.5, { a: 0.35 + 0.15 * Math.sin(G.t * 0.07 + m.sd), add: 1, col: '#dff3ff' }); }
    if (G.t % 9 === 0) pt('I2_7', x + (rnd(G.t) - 0.5) * w, y, w * 0.7, { vy: -0.15, vx: (rnd(G.t + 1) - 0.5) * 0.4, life: 50, a0: 0.35, gw: 0.6, col: ICE, fin: 0.3, sy: 0.6 });
    if (crack > 0) { P('I2_3', x, y - h * sh * 0.5, w * 1.15, { a: Math.min(1, crack * 2.2), col: '#ffffff' }); P('I2_3', x, y - h * sh * 0.5, w * 1.15, { a: Math.min(0.8, crack * 1.6), col: '#e8f7ff', add: 1 }); if (crack > 0.4) P('I2_4', x + w * 0.12, y - h * sh * 0.35, w * 0.7, { a: (crack - 0.4) * 1.6, col: '#ffffff', add: 1 }); } }
  function shatter(e, h, boss) { const w = h * 0.62, x = e.x, y = e.y, sh = boss ? 0.5 : 1;
    pt('I3_6', x, y - h * sh * 0.5, w * 1.2, { life: 14, gw: 0.8, add: 1, col: '#e6f6ff' });
    pt('I3_5', x, y + h * 0.02, w * 1.6, { life: 28, gw: 0.7, col: ICE, sy: 0.55 });
    pt('I3_4', x, y - h * sh * 0.5, w * 1.1, { life: 30, gw: 0.5, col: ICE, a0: 0.9 });
    for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.1 + 0.8 * rnd(G.t + i * 3)), sp = 3 + 4 * rnd(G.t + i * 5), big = i < 2;
      pt(big ? (i ? 'I3_2' : 'I3_1') : (i % 2 ? 'I3_3' : 'I3_7'), x + (rnd(i + G.t) - 0.5) * w * 0.6, y - h * sh * (0.3 + 0.5 * rnd(i * 7 + G.t)), w * (big ? 0.38 : 0.3),
        { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 0.35, vr: (rnd(i) - 0.5) * 0.4, life: 34 + (i * 3), gy: y + h * 0.03, col: ICE }); }
    for (let i = 0; i < 3; i++) pt('I3_8', x + (i - 1) * w * 0.3, y - h * sh * 0.4, w * 0.14, { vy: 1 + i, g: 0.3, life: 26, gy: y, col: ICE });
    pt('I3_9', x, y + h * 0.03, w * 1.1, { life: 90, col: ICE, a0: 0.9, ay: 0.7 }); }

  /* ---------- 其他狀態 ---------- */
  function drawBurn(e, h, n) { const w = h * 0.62, k = n >= 3 ? 'S1_3' : n >= 2 ? 'S1_2' : 'S1_1', fl = 1 + 0.08 * Math.sin(G.t * 0.5 + e.x);
    P(k, e.x, e.y + h * 0.03, w * [0, 0.55, 0.7, 0.88][n], { ay: 0.96, sy: fl, col: FIRE, a: 0.75 + 0.08 * n, add: 1 });   /* 層數＝火焰大小 */
    if (n >= 2) P('S1_1', e.x + w * (n >= 3 ? 0.3 : 0.26), e.y + h * 0.02, w * (n >= 3 ? 0.3 : 0.2), { ay: 1, sy: 2 - fl, col: FIRE2, a: 0.8, add: 1, fx: 1 });
    if (G.t % [0, 9, 6, 4][n] === 0) pt(G.t % 2 ? 'S1_4' : 'S1_5', e.x + (rnd(G.t + e.x) - 0.5) * w * 0.8, e.y - h * (0.2 + 0.5 * rnd(G.t)), w * 0.35, { vy: -1.1, vx: (rnd(G.t * 3) - 0.5) * 0.6, life: 30, add: 1, col: FIRE2, a0: 0.9 }); }
  function drawShock(e, m, h) { const w = h * 0.62, c = (G.t + m.sd) % 16;   /* 間歇：22 格閃 6 格 */
    if (c < 6) { const k = (((G.t + m.sd) / 16) | 0) % 2 ? 'S1_6' : 'S1_7', a = c < 2 ? 1 : 1 - (c - 2) / 4;
      P(k, e.x, e.y - h * 0.5, w * 1.15, { rot: (rnd(m.sd + G.t / 16 | 0) - 0.5) * 1.2, col: c % 2 ? VOLT : VOLT2, add: 1, a });
      P('S1_9', e.x, e.y - h * 0.5, w * 1.1, { col: VOLT, add: 1, a: 0.45 * a }); if (c === 0) P('S1_8', e.x + (rnd(G.t) - 0.5) * w, e.y - h * (0.3 + 0.5 * rnd(G.t + 2)), w * 0.6, { col: VOLT2, add: 1 }); } }
  function drawStun(e, m, h) { const w = h * 0.62, cy = e.y - h * 1.13, rx = w * 0.7, fade = Math.min(1, e.stun / 12);
    for (let i = 0; i < 3; i++) { const a = G.t * 0.07 + i * 2.094;
      G.ctx.save(); G.ctx.translate(e.x, cy); G.ctx.scale(1, 0.38); P('S2_1', Math.cos(a) * rx * 0.12, Math.sin(a) * rx * 0.12, rx * 1.25, { rot: a, col: INK, a: 0.55 * fade }); G.ctx.restore(); }
    for (let i = 0; i < 3; i++) { const a = -G.t * 0.09 + i * 2.094; P('S2_3', e.x + Math.cos(a) * rx * 0.95, cy + Math.sin(a) * rx * 0.33, w * 0.13, { col: INK, a: 0.65 * fade }); } }
  function drawBleed(e, m, h) { const w = h * 0.62; if ((G.t + m.sd) % 18 === 0) { const x = e.x + (rnd(G.t + e.x) - 0.5) * w * 0.6, y = e.y - h * (0.35 + 0.3 * rnd(G.t));
      pt('S2_5', x, y, w * 0.17, { vy: 0.6, g: 0.25, life: 28, gy: e.y + h * 0.02, col: BLD, a0: 0.95 }); pt('S2_6', x, e.y + h * 0.03, w * 0.5, { life: 70, col: BLD, a0: 0.75, sy: 0.4, fin: 0.35 }); } }
  function armorPop(e, h, big) { const w = h * 0.62, y = e.y - h * 0.65, n = big ? 6 : 2, k = big ? 1.5 : 1;   /* big＝頭目破防：甲片更多、更大，加地面碎屑 */
    pt('S2_9', e.x, y, w * 0.42 * k, { life: big ? 24 : 16, gw: 0.4, col: '#d8c8b0' });
    for (let i = 0; i < n; i++) { const a = -Math.PI * (0.15 + 0.7 * (i + 0.5) / n), sp = 2.6 + (big ? 2 * rnd(G.t + i) : 0);
      pt(i % 2 ? 'S2_8' : 'S2_7', e.x, y, w * 0.26 * (big ? 1.2 : 1), { vx: Math.cos(a) * sp * (n === 2 ? 1 : 1.2), vy: Math.sin(a) * sp - 1, g: 0.32, vr: (i % 2 ? 0.18 : -0.18), life: 34 + (big ? 10 : 0), gy: e.y + h * 0.03, col: '#cdb89a' }); }
    if (big) pt('I3_4', e.x, e.y, w * 1.4, { life: 30, gw: 0.4, col: '#b8a68a', a0: 0.8, sy: 0.6 }); }
  /* 頭上圖示列（非頭目）：緩速、易傷、標記、破甲、流血、燃燒、冰霜、感電、暈眩 */
  const ICO = [['S3_1', '#8fd0ff', e => e.db && e.db.slow > 0 && ((e.db.slowT || 0) > 0 || (e.slowT || 0) > 0)], ['S3_2', '#ff9a8a', e => e.db && e.db.vuln > 0],
    ['S3_3', '#ffd36a', e => e.db && e.db.mark > 0 && (e.db.markT || 0) > 0], ['S3_4', '#e0c49a', e => e.st2 && e.st2.ha > 0], ['S3_5', '#ff6a7a', e => e.bleed > 0],
    ['S3_6', '#ffab5a', e => e.st2 && e.st2.bnT > 0], ['S3_7', '#bfe6ff', e => e.st2 && ((e.st2.fr > 0 && !(e.st2.frz > 0)) || (e.st2.frz > 0 && !(e._s2 && e._s2.full)))], ['S3_8', '#d4b8ff', e => e.st2 && e.st2.sk > 0], ['S3_9', '#d8d2e6', e => e.stun > 40 && e.stun < 1e8]];
  function icons(e, h) { const L = []; for (const c of ICO) if (c[2](e)) L.push(c); if (!L.length) return; const n = Math.min(4, L.length), sz = Math.max(16, HH() * S(e.y) * 0.26), y = e.y - h * 1.1 - sz * 0.6 - (e.stun > 40 ? h * 0.2 : 0);
    for (let i = 0; i < n; i++) P(L[i][0], e.x + (i - (n - 1) / 2) * sz * 1.05, y, sz, { col: L[i][1], a: 0.95 }); }

  /* r3.640.0：完整特效只給畫面內、離主角最近的 4 隻（頭目一律完整，不佔名額）；其餘只畫頭上圖示，畫面外不畫。名單有 2 成距離的黏性，避免兩隻輪流閃 */
  const NFULL = 4; G.STFX_NFULL = NFULL;
  const hasSt = e => { const s = e.st2; return !!(s && (s.frz > 0 || s.fr > 0 || s.bnT > 0 || s.sk > 0 || s.ha > 0)) || e.bleed > 0 || (e.stun > 40 && e.stun < 1e8); };
  function inView(e, h) { const SC = G.SC, V = SC.view(), c = SC.cam; return Math.abs(e.x - c.x) < V.vw / 2 + h && Math.abs(e.y - c.y) < V.vh / 2 + h * 1.5; }
  function pick() { const H = G.H, L = []; for (const e of G.E) { const m = e._s2; if (!m) continue; const was = m.full; m.full = 0; m.vis = 0;
      if (e.alpha === 0) continue; const h = hgt(e); if (!inView(e, h)) continue; m.vis = 1; if (e.st === 'dead' || !hasSt(e)) continue;
      if (isB(e)) { m.full = 1; continue; } const d = Math.hypot(e.x - H.x, (e.y - H.y) * 2) * (was ? 0.8 : 1); L.push([d, m]); }
    L.sort((a, b) => a[0] - b[0]); for (let i = 0; i < L.length && i < (G.STFX_NFULL || NFULL); i++) L[i][1].full = 1; }
  function draw() { if (!ON() || !G.E) return; for (const e of G.E) if (!e._s2) e._s2 = { fz: 0, sd: Math.random() * 60 | 0, ha: 0 }; pick(); DEF = 1;
    try { for (const e of G.E) { const s = e.st2, m = e._s2, dead = e.st === 'dead', h = hgt(e);
      if (e.alpha === 0) continue; const boss = isB(e), frz = !!(s && s.frz > 0) && !dead, full = !!m.full;
      if (frz) { if (!m.fz) m.fz = G.t || 1; if (full) drawIce(e, m, s, h); } else if (m.fz) { m.fz = 0; m.ib = null; if (m.vis) shatter(e, h, boss); }
      if (dead) continue;
      const ha0 = !!(s && s.ha > 0); if (!full) { if (ha0 && !m.ha && m.vis) armorPop(e, h); m.ha = ha0; if (m.vis && !boss) icons(e, h); continue; }
      if (!frz && s && s.fr > 0) { const n = Math.min(2, s.fr); P('I2_5', e.x, e.y + h * 0.03, h * 0.62 * (1.1 + 0.25 * n), { col: ICE, a: 0.45 + 0.2 * n, ay: 0.8 }); P('I2_6', e.x, e.y + h * 0.02, h * 0.62 * 1.4, { col: ICE, a: 0.2 + 0.12 * n, sy: 0.4 });
        if (G.t % 14 === 0) pt('I2_8', e.x + (rnd(G.t + e.x) - 0.5) * h * 0.5, e.y - h * rnd(G.t * 2) * 0.8, h * 0.1, { vy: 0.4, life: 30, add: 1, col: '#e8f7ff' }); }
      if (s && s.bnT > 0) drawBurn(e, h, Math.max(1, Math.min(3, s.bn || 1)));
      if (s && s.sk > 0 && !boss) drawShock(e, m, h);
      if (!frz && !boss && e.stun > 40 && e.stun < 1e8 && !(e._an && e._an.u > G.t) && !(s && s.sk > 0)) drawStun(e, m, h);
      if (e.bleed > 0) drawBleed(e, m, h);
      const ha = !!(s && s.ha > 0); if (ha && !m.ha) armorPop(e, h); m.ha = ha;
      if (!boss) icons(e, h); }
    drawPL(); } finally { DEF = 0; CLIP = 0; } qFlush(); }
  /* 冰凍時本體偏冰色 */
  const FF = ['', 'saturate(0.85) brightness(1.04) sepia(0.12) hue-rotate(170deg)', 'saturate(0.55) brightness(1.12) sepia(0.42) hue-rotate(165deg)'];   /* 冰霜 1／2 層：身體逐步偏冰色 */
  const d0 = G.drawOni; G.drawOni = function (e) { const s = e && e.st2; if (!(G.STFX_V2 && s && (s.frz > 0 || s.fr > 0) && e.st !== 'dead' && img() && e._s2 && e._s2.full)) return d0.apply(this, arguments);   /* r3.640.0：只有完整特效的那幾隻染冰色（每隻染色都會讓 WebGL 多切兩次） */
    const ctx = G.ctx; ctx.save(); try { ctx.filter = s.frz > 0 ? 'saturate(0.35) brightness(1.15) hue-rotate(-10deg)' : FF[Math.min(2, s.fr)]; } catch (x) {} let r; try { r = d0.apply(this, arguments); } finally { ctx.restore(); } return r; };
  const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); try { draw(); } catch (x) { console.warn('stfx2', x); } return r; };
  /* ---------- r3.637.0：主角增益／減益圖示列（取代 88 hud 的舊圖示與字章；位置不變：名字右邊） ---------- */
  const HD = {}; G.HDEB = { set(k, f) { HD[k] = Math.max(HD[k] || 0, G.t + f); }, left: k => Math.max(0, (HD[k] || 0) - G.t),
    clear() { for (const k in HD) HD[k] = 0; const Y = G.H && G.H._ys; if (Y) for (const k in Y) if (k !== 'psnA') Y[k] = 0; } };   /* 解除全部異常：藥理、脫縛用；139 詛咒、247 魅惑與緩速看 left() */
  const BIC = [['atk', 'S4_1'], ['aspd', 'S4_2'], ['dr', 'S5_1'], ['armorP', 'S5_1'], ['armor', 'S4_5'], ['crit', 'S4_4'], ['nextCrit', 'S5_2'], ['critD', 'S5_3'], ['spd', 'S4_6'], ['mspd', 'S4_6'], ['ls', 'S4_7'], ['cdr', 'S5_4'], ['regen', 'S5_5'], ['exp', 'S5_6'], ['gold', 'S5_7']];
  const IIC = { revive: 'S5_8', undead: 'S5_9', atkdef: 'S6_1', drop: 'S6_2', jxp: 'S6_3', prof: 'S6_4', exp: 'S5_6', gold: 'S5_7' };
  const DIC = [['curse', 'S6_6', '詛咒', '受到的傷害提高'], ['bind', 'S6_7', '束縛', '被抓住，無法行動'], ['bite', 'S6_8', '被咬住', '連打掙脫'], ['charm', 'S6_9', '魅惑', '身體被拉向敵人'], ['slow', 'S3_1', '緩速', '移動速度減半'], ['stun', 'S3_9', '定身', '無法移動與出手']];
  function heroDeb() { const L = [], H = G.H; for (const [k, ic, n, d] of DIC) { let t = k === 'stun' ? ((H && H._stn > 0 && !G.HDEB.left('bite') && !G.HDEB.left('bind')) ? H._stn : 0) : G.HDEB.left(k); if (t > 0) L.push({ ic, t, n, d }); } return L; }
  function heroBuf(qi) { const B = G.BUFF, L = [], seen = {}; const push = (ic, t) => { if (seen[ic]) { seen[ic].t = Math.max(seen[ic].t, t); return; } L.push(seen[ic] = { ic, t }); };
    if (qi) push('S4_8', qi);
    if (B) for (const [k, ic] of BIC) { let t = 0; for (const q of (B.list ? B.list(k) : [])) if (!String(q.src || '').startsWith('tea:')) t = Math.max(t, q.t); if (t > 0) push(ic, t); }
    const I = G.ITEMS; if (I && I.buf) { const b = I.buf(); for (const e in b) if (b[e] && b[e].t > 0 && IIC[e]) push(IIC[e], b[e].t); }
    const d = G.RPG && G.RPG.d && G.RPG.d(), now = Date.now(); let tt = 0; if (d) for (const k in d.food || {}) { const f = d.food[k]; if (f && f[2] > now) tt = Math.max(tt, (f[2] - now) / 1000 * 60); } if (tt > 0) push('S6_5', tt);
    return L; }
  function icon(ic, x, y, sz, deb, t) { const ctx = G.ctx, bl = t < 120 && t > 0 ? 0.45 + 0.55 * (0.5 + 0.5 * Math.cos(G.t * 0.35)) : 1;   /* 剩 2 秒閃爍 */
    if (deb) { ctx.save(); ctx.globalAlpha = 0.85 * bl; ctx.fillStyle = 'rgba(28,10,16,.9)'; ctx.beginPath(); ctx.arc(x + sz / 2, y + sz / 2, sz * 0.47, 0, 6.283); ctx.fill(); ctx.restore(); }
    P(ic, x + sz / 2, y + sz / 2, sz, { a: bl, col: deb ? '#ffb3b3' : '' }); }
  function hud(qi, x, y) { if (!ON()) return false; const sz = 17, A = heroBuf(qi).sort((a, b) => a.t - b.t).slice(0, 4), D = heroDeb().slice(0, 5);   /* r3.638.0：減益最多 5、增益最多 4（剩餘時間短的優先），超過隱藏；點血條看全部 */
    for (const o of D) { icon(o.ic, x, y - 1, sz, 1, o.t); x += sz + 2; } if (D.length && A.length) x += 4; for (const o of A) { icon(o.ic, x, y - 1, sz, 0, o.t); x += sz + 2; } return true; }   /* 減益排前面 */
  G.STFX2 = { on: ON, draw, P, PL, armorPop: (e, big) => { if (ON() && e) armorPop(e, hgt(e), big); }, hud, heroDeb, icon, BIC, IIC };
  if (G.STFX_V2) img();
}));
