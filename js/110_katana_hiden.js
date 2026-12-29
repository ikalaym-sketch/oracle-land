/* ==========================================================================
 * 神諭之地 重製版 — 110_katana_hiden.js
 * Version : r3.863.0  (2026-12-29)　六武器秘傳／奧義／技的特效與運鏡重做；14 張地圖改成分層（遠近縮放、建築不變形）；神社內殿與收容版同步
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名；秘傳的黑幕、月亮、落日、光柱不再被壓扁或錯位，鏡頭拉遠不再露出黑邊
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.836.0  (2026-12-24)　近戰 48 招重做 31 招（打刀 7、野太刀 7、薙刀 9、槍 8：走位、躍起、翻滾、地裂掀岩、踢擊，每把只留一招反擊）；前一招殘留的火焰、延遲爆裂不再打斷下一招；野太刀火焰跟屬性變色；長虹突貫沿路貫穿的敵人一起炸開；秘傳提示與招式名稱更新
 * 舊版    : r3.835.1  (2026-12-24)　弓和鐵砲：子彈與箭變形修正、特效配色統一跟武器與屬性（不再冒藍光）、直線招式出手前對準敵人那一排、爆炸跟屬性變色、折返擊 Lv3 暈眩 1 秒；槍點星舊紫色閃電換新
 * 舊版    : r3.740.0  (2026-12-13)　打刀弧形元件改走原本刀光畫法（屬性外緣）；居合・瞬拔跡（人隨墨跡衝刺＋一字刀光）；一閃刃界；雷脈／千鳥拿掉橘色雷線；火舌不再壓成細線（打刀＋野太刀）
 * 變更    : r3.73.0 特效全部改用 111_katana_fx：起手聚氣、霧改柔光貼圖、一閃與千鳥的直線改成雙尖劍氣（qi）、雷改漸細鋸齒、光柱改柔邊貼圖；移除所有地面圈與描邊線；命中回饋移到 111。
 *           r3.72.0 新增。打刀秘傳 5 招重做（殘月藍配色，三段演出：起手→主體→收尾），並加上「擊飛」看得到的浮空。
 *           燕返・真：燕返上挑把妖怪擊飛 → 三隻燕形劍氣從身後高處、前方低處、正上方三個方向飛來，追著空中的妖怪打（打中會再托高）→ 第四隻巨燕俯衝把妖怪砸回地面。
 *           一閃・朧：霧起，主角穿過敵人 → 四個朧影從四方輪流斬入 → 收刀，所有斬痕同時爆開、霧散。
 *           月下分身：敵人背後升起滿月 → 三個分身繞敵人旋轉連斬 6 次 → 分身收回，滿月一閃，主角大斬。
 *           返脈・雷：架勢蓄雷 → 雷光沿刀身連鎖打到最多 5 個敵人（暈眩）→ 天雷落在主目標＋地面電環。
 *           千鳥十字：低刺、斜上、斜下兩斬畫出 X → X 字發光、把敵人往中心拉 → 化成光柱，持續 1.6 秒，每 10 格造成傷害。
 *           浮空：被挑起的妖怪真的離地（陰影留在地上），落地揚起碎光；頭目、大型妖不會被挑起。
 * 依賴    : 109_katana（G.KT：arcBlade／dust／BL／stop／tag／stance）、81_hiden（MV2.HD.katana：id／seq／clip）、77_moves（ctx：hit／move／later）、76_vfx（dim／bolt／ring）。
 * ========================================================================== */
'use strict';
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y), TAU = 6.2832, rnd = (a, b) => a + Math.random() * (b - a);
  if (!MV2 || !VX || !G.KT) return;
  const { arcBlade, dust, BL, stop, tag, stance } = G.KT, KF = () => G.KF;
  /* r3.738.0：打刀交接元件（打刀刀光完整交接 p.10～11）——秘傳刀光改用交接圖，由 304 照交接表擺放、上色；沒有元件時照舊畫 */
  const KO = () => !!(G.KT.on && G.KT.on()), kp = (id, x, y, f, o) => G.KT.kts(id, x, y, f, o), kfoc = (id, x, y, f) => kp(id, 0, 0, f, { at: [x, y - 0.57 * HH() * S(y)] }), kE = (id, e, f) => { if (KO()) G.KT.ktE(id, e, f); };
  const bolt = (x0, y0, x1, y1, life, w, br) => { const Y = G.YFX; if (!KO() || !Y || !Y.tb) return KF().bolt(x0, y0, x1, y1, life, w, br); const L = life || 12, sd = Math.random() * 1e3, len = Math.hypot(x1 - x0, y1 - y0);   /* 手繪雷光（長槍同款） */
    KF().add(L, 'o', (ctx, u) => Y.tb(ctx, x0, y0, x1, y1, sd + Math.floor(u / 3) * 5.7, 1 - Math.pow(Math.min(1, u / L), 2), (w || 2) * 1.4, len * 0.14, br || 1, 2)); };
  /* ---------- 浮空 ---------- */
  const GR = 0.55, canLift = e => e && e.st !== 'dead' && !e.boss && !e.bb && (e.ratio || 1) < 2.2;
  function lift(e, h) { if (!canLift(e)) return; const k = HH() * S(e.y), z = h * k; e.lz = e.lz || 0; e.lzv = Math.max(e.lzv || 0, Math.sqrt(2 * GR * Math.max(4, z - e.lz))); e.stun = Math.max(e.stun || 0, 30); }
  const chest = e => [e.x, e.y - (e.lz || 0) - 0.55 * HH() * S(e.y) * Math.min(1.6, e.ratio || 1)];
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0.apply(this, arguments);
    for (const e of G.E) { if (!(e.lz > 0 || e.lzv)) continue; e.lzv = (e.lzv || 0) - GR; e.lz = (e.lz || 0) + e.lzv; e.stun = Math.max(e.stun || 0, 2);
      if (e.lz <= 0) { const hard = e.lzv < -9; e.lz = 0; e.lzv = 0; KF().mine(() => dust(e.x, e.y, 0.05, hard ? 10 : 5, hard ? 1.4 : 0.8, 26)); if (hard) { KF().mine(() => KF().puff(e.x, e.y, 0.8)); SC.shake = Math.max(SC.shake || 0, 4); } } } };
  const do0 = G.drawOni; G.drawOni = function (e) { if (!(e && e.lz > 0)) return do0.apply(this, arguments); const ctx = G.ctx, s = S(e.y), k = HH() * s;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,' + Math.max(0.12, 0.35 - e.lz / k * 0.1) + ')'; ctx.beginPath(); ctx.ellipse(e.x, e.y, 0.4 * k * (e.ratio || 1), 0.1 * k, 0, 0, TAU); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(0, -e.lz); try { return do0.apply(this, arguments); } finally { ctx.restore(); } };
  G.KT.lift = lift;
  /* ---------- 共用演出 ---------- */
  const foes = (x, y, R) => G.E.filter(e => e.st !== 'dead' && e.delay <= 0 && Math.hypot(e.x - x, (e.y - y) * 1.5) < R);
  const tgt = (c, R) => { let b = null, bd = 1e9; for (const e of G.E) { if (e.st === 'dead' || e.delay > 0) continue; const d = Math.hypot(e.x - c.x, (e.y - c.y) * 1.5); if (d < R * c.hh && d < bd) { bd = d; b = e; } } return b; };
  const hitE = (c, e, m, o) => { if (!e || e.st === 'dead') return; G.damageOni(e, m * c.mul, true, !!(o && o.crit)); e.flash = Math.min(e.flash || 0, 3); if (e.lz > 4) { const [x, y] = chest(e); KF().burst(x, e.y, (e.y - y) / (HH() * S(e.y)), 2); } else VX.impact && VX.impact(e, 'heavy', 'cut'); if (o && o.stun) e.stun = Math.max(e.stun || 0, o.stun); };
  function ghostAt(x, y, face, life) { const u = G.WPN.unit && G.WPN.unit(), fr = G.heroFrame && G.heroFrame(); if (u && fr) G.FX.push({ k: 'ghost', u: u.key, fr, x, y, face, s: S(y) * G.WPN.actK(H.act && H.act.name), t: 0, life: life || 16 }); }
  /* r3.173.0：演出鏡頭——秘傳期間鏡頭對準戰場重點（敵人群／被挑飛的高度），不再只跟著主角，演出不會跑到畫面邊緣或上緣外 */
  function intro(c, T) { VX.dim && VX.dim(T, 0.55); KF().charge(c.x + c.f * 0.15 * c.hh, c.y, 0.5, 14, 18); KF().light(c.x, c.y, 1.0, 20, 0.35); }   // 起手：光點往刀上收
  /* 燕：深藍剪影＋中藍邊＋細白刃芯；ang＝飛行方向 */
  /* 燕形劍氣：從 p0 沿弧線追到目標（每格更新目標位置），留羽毛軌跡；到達時呼叫 onArrive */
  /* 光柱（千鳥十字收尾）：持續 life 格，每 10 格傷害；柔邊光柱貼圖（上端淡出）＋地面光＋底霧＋上升光點＋短電弧，不畫圈線 */
  const PT = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'), h = g.createLinearGradient(0, 0, 64, 0);
    [[0, BL.deep, 0], [0.22, BL.deep, 0.35], [0.4, BL.mid, 0.7], [0.5, BL.lite, 0.8], [0.6, BL.mid, 0.7], [0.78, BL.deep, 0.35], [1, BL.deep, 0]].forEach(([s, col, a]) => h.addColorStop(s, 'rgba(' + col + ',' + a + ')')); g.fillStyle = h; g.fillRect(0, 0, 64, 256);
    const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.35, 'rgba(0,0,0,1)'); v.addColorStop(0.95, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0.6)'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = v; g.fillRect(0, 0, 64, 256); return c; })();
  function pillar(c, x, y, life, m, R) { KF().light(x, y, R * 1.6, life, 0.55); KF().mist(x, y, 0.6, life, 1.2);
    KF().add(life, 'o', (ctx, u) => { const k = HH() * S(y), a = Math.min(1, u / 6) * Math.min(1, (life - u) / 14), W = (0.95 + 0.12 * Math.sin(u * 0.45)) * k, Hh = 4.4 * k * (0.6 + 0.4 * KF().eo3(Math.min(1, u / 8)));
      ctx.globalCompositeOperation = 'screen'; KF().spr(ctx, PT, x, y - Hh / 2, W * 1.6, Hh, 0.5 * a); ctx.globalCompositeOperation = 'source-over'; KF().spr(ctx, PT, x, y - Hh / 2, W, Hh, 0.85 * a); }, null);
    VX.custom(() => {}, life, 'o', { step: (o, t) => { const k = HH() * S(y); if (t % 2 === 0) KF().motes(x + rnd(-0.3, 0.3) * k, y, rnd(0.1, 0.8), 1, { sp: 0.2, up: 2.2, life: 34, sz: 1.2 });
        /* r3.740.0 光柱不再畫屬性色的鋸齒雷線（雷脈／千鳥的橘色像素線） */
        if (t % 10 === 5) { const hs = foes(x, y, R * k); for (const e of hs) { G.damageOni(e, m * c.mul, false); KF().burst(e.x, e.y, 0.55 * (e.ratio || 1), 0.6); e.stun = Math.max(e.stun || 0, 12); if (canLift(e) && !(e.lz > 0)) lift(e, 0.4); } } } }); }
  /* r3.178.0：分身（指定動作圖的某一格，預設「一閃」出刀那格）；dashClone＝分身從 A 衝到 B，沿路留殘影 */
  /* r3.180.0：分身＝實心剪影（深藍身體＋亮邊），不再是半透明殘影；shot＝運鏡（焦點、高度、遠近） */
  const TINT = new Map();
  function tintOf(u, fr, col) { if (!u.imgs[fr[7] || 0]) { if (u.pg) u.pg(fr[7] || 0); const c = document.createElement('canvas'); c.width = c.height = 1; return c; }   /* r3.453.0：武器圖頁按需載入，還沒載的頁先回空白 */
    const key = u.key + ':' + (fr[7] || 0) + ':' + fr[0] + ',' + fr[1] + ':' + col; let cv = TINT.get(key); if (cv) return cv; cv = document.createElement('canvas'); cv.width = fr[2]; cv.height = fr[3]; const g = cv.getContext('2d');
    g.drawImage(u.imgs[fr[7] || 0], fr[0], fr[1], fr[2], fr[3], 0, 0, fr[2], fr[3]); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(' + (col.split(',').length > 3 ? col : col + ',1') + ')'; g.fillRect(0, 0, fr[2], fr[3]); if (TINT.size > 80) TINT.clear(); TINT.set(key, cv); return cv; }
  function cloneAt(x, y, face, life, clip, fi, real) { let u = G.WPN.unit && G.WPN.unit(), r = u && (u.act[clip || 'issen'] || u.act.issen || u.act.normal_3); let fr = r ? r.f[Math.min(r.f.length - 1, fi === undefined ? Math.floor(r.f.length * 0.55) : fi)] : (G.heroFrame && G.heroFrame()); if (!u || !fr) return;
    let sc = HH() * S(y) * G.WPN.actK(clip || 'issen') / (u.refH || 130); life = life || 12;
    const s2 = G.SKIN2 && G.SKIN2.pose(clip || 'issen', fi === undefined || !r ? null : fi / Math.max(1, r.f.length - 1)); if (s2) { u = s2.u; fr = s2.fr; sc = HH() * S(y) * s2.k * (fr[8] || 1); }
    else { const lg = G.LEON && G.LEON.ghost && G.LEON.ghost({ y, face: 1 }); if (lg) { const lb = G.ANIM.get('lv_base'), lr = lb && lb.act.attack_3; if (lr) { u = lb; fr = lr.f[Math.floor(lr.f.length * 0.55)]; sc = G.LEON.kOf(S(y)) * (fr[8] || 1); } } else sc *= fr[8] || 1; }   /* 分身跟本體一樣大（劍聖等外觀的圖有逐格倍率，原本分身小一截） */   /* r3.201.0：里歐外型時，秘傳分身的剪影也用里歐 */ let rim, body; try { rim = tintOf(u, fr, '170,210,255'); body = real ? tintOf(u, fr, '24,48,150,0') : tintOf(u, fr, '24,48,150'); } catch (x) { return; }   /* real＝半透明的真人殘影（一閃・朧） */
    VX.custom((o, ctx) => { const a = Math.min(1, o.t / 2) * Math.min(1, (life - o.t) / (life * 0.5)); if (a <= 0) return; ctx.save(); if (face < 0) { ctx.translate(x * 2, 0); ctx.scale(-1, 1); }
      const dr = (im, kx, al) => { const w = fr[2] * sc * kx, h = fr[3] * sc * kx, mx = x - fr[4] * sc + fr[2] * sc / 2, my = y - fr[5] * sc + fr[3] * sc / 2; ctx.globalAlpha = al; ctx.drawImage(im, mx - w / 2, my - h / 2, w, h); };
      dr(rim, 1.09, (real ? 0.4 : 0.85) * a); dr(body, 1, (real ? 0.75 : 0.95) * a); ctx.globalCompositeOperation = 'lighter'; dr(rim, 1, 0.18 * a); ctx.restore(); }, life, 'o'); }
  G.KT.tintOf = tintOf;   /* 給其他武器的秘傳用（風神剪影） */
  function shot(c, x, y, up, zoom, T, n) { MV2.mx.cam(c, x, y, up, zoom, n === undefined ? 9 : n, T); }   /* 運鏡共用 77_moves */
  function dashClone(c, x0, y0, x1, y1, n, onMid, real) { const f = x1 > x0 ? 1 : -1; for (let i = 0; i <= n; i++) c.later(i, () => { const u = i / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u; if (i === n || i % 2 === 0) cloneAt(x, y, f, i === n ? 12 : real ? 7 : 4, 'issen', undefined, real); if (i % 2 === 0) dust(x, y, 0.3, 1, 0.5, 14); if (i === Math.round(n / 2) && onMid) onMid(f); }); }
  /* ---------- 五招秘傳 ---------- */
  const NEW = {
    /* r3.178.0 燕返・真（重做）：一刀把敵人打飛出去 → 瞬移到落點後方再打回來 → 來回三次（越打越快）→ 最後一道巨大月牙刀氣追上去斬穿。頭目、大型妖打不動，就原地被來回斬。 */
    k_tsubame: { T: 104, run(c, t) { const m = c.a.mvx, k = c.hh, TT = 104;
        if (t === 1) { intro(c, TT); m.e = tgt(c, 6); m.dir = c.f; m.kt = 0; if (KO()) c.a._kt = 1; }
        const e = m.e && m.e.st !== 'dead' ? m.e : null;
        if (t === 1 && e) { VX.dim && VX.dim(TT, 0.86); m.cx = e.x; MV2.mx.cam(c, () => [e.x, e.y, 0.7], 0, 0, 1.5, undefined, 60); KF().light(e.x, e.y, 4, TT, 0.3); }   /* r3.180.0：鏡頭拉遠，看得到敵人左右被打飛 */
        if (e && m.kt > 0) { m.kt--; const nx = e.x + m.kv; if (canLift(e) && SC.walkable(nx, e.y)) e.x = nx; else m.kt = 0; e.stun = Math.max(e.stun || 0, 20); if (m.kt % 2 === 0) dust(e.x, e.y, 0.2, 1, 0.6, 16); }   /* 被打飛：沿地面滑出去，揚塵 */
        const strike = (i, pw) => { if (!e) return; const d = m.dir, x = e.x - d * 0.75 * k; cloneAt(H.x, H.y, H.face, 12, 'issen'); if (SC.walkable(x, e.y)) { H.x = x; H.y = e.y; } H.face = d; c.a.face0 = d; KF().glint(H.x, H.y, 0.6, 0.45, 8);
          if (KO()) kp(['M04', 'P08', 'M02'][i], 0, 0, d, { at: [e.x - d * 0.35 * k, e.y - (0.7 + i * 0.05) * k], sz: 2.5 + i * 0.3, hold: 5 }); else arcBlade(H.x, H.y, 0.55, d, 1.35, i % 2 ? 1.3 : -2.0, i % 2 ? -1.9 : 1.0, 16, 0.24, 0); for (const q of foes(e.x, e.y, 1.1 * k)) hitE(c, q, pw); m.hit = 1;
          m.kv = d * (0.34 + i * 0.05) * k; m.kt = 8; KF().burst(e.x, e.y, 0.55 * (e.ratio || 1), 2.2, d > 0 ? 0 : Math.PI); KF().puff(e.x, e.y, 0.8, 20); SC.shake = Math.max(SC.shake || 0, 4 + i); stop(5 + i); m.dir = -d; };
        if (t === 9) { if (e) tag(e, '燕返', '#9fd0ff'); strike(0, 0.9); }
        if (t === 24) strike(1, 0.9);
        if (t === 37) strike(2, 1.0);
        if (t === 47 && e) { const d = m.dir, x = e.x - d * 1.15 * k; ghostAt(H.x, H.y, H.face, 14); if (SC.walkable(x, e.y)) { H.x = x; H.y = e.y; } H.face = d; c.a.face0 = d; KF().charge(H.x + d * 0.15 * k, H.y, 0.5, 8, 14); }
        /* r3.863.0：上下兩道巨大彎月交錯，斬痕停在敵人身上約 0.3 秒，再一起爆開、月牙刀氣穿過去 */
        if (t === 56 && e) { if (KO()) kp('M04', 0, 0, m.dir, { at: [e.x - m.dir * 0.75 * k, e.y - 0.85 * k], sz: 3.6, hold: 24 }); stop(5); SC.shake = Math.max(SC.shake || 0, 5); }
        if (t === 63 && e) { if (KO()) { kp('P08', 0, 0, m.dir, { at: [e.x - m.dir * 0.75 * k, e.y - 0.85 * k], sz: 3.8, hold: 17 }); kp('P09', 0, 0, m.dir, { at: [e.x, e.y - 0.7 * k], sz: 3, hold: 16 }); } stop(7); SC.shake = Math.max(SC.shake || 0, 7); e.stun = Math.max(e.stun || 0, 40); }
        if (t === 82 && e) { const d = m.dir, x0 = e.x - d * 0.6 * k, y = e.y, L = 5.2 * k, hitS = [];
          if (KO()) { kp('P01', 0, 0, d, { at: [x0, y - 0.75 * k], sz: 3.4, mx: d * L, mxT: 14 }); kp('F09', 0, 0, d, { at: [e.x, y - 0.6 * k], sz: 2.8, hold: 6 }); }
          else { arcBlade(H.x, H.y, 0.55, d, 1.5, -2.2, 1.1, 18, 0.26, 0);
            KF().add(16, 'o', (ctx, u) => { const q = KF().eo3(Math.min(1, u / 12)), x = x0 + d * L * q, a = u < 12 ? 1 : 1 - (u - 12) / 4; KF().moonShape(ctx, x, y - 0.55 * k, 1.25 * k, d, a, k); }); }
          VX.custom(() => {}, 14, 'o', { step: (o, tt) => { const x = x0 + d * L * KF().eo3(Math.min(1, tt / 12)); for (const q of foes(x, y, 1.2 * k)) if (!hitS.includes(q)) { hitS.push(q); hitE(c, q, 2.2, { crit: true }); kE('F09', q, d); KF().scar && KF().scar(q.x, q.y, d, 3); } if (tt % 2 === 0) dust(x, y, 0.1, 2, 1.2, 24); } });
          KF().puff(e.x, y, 2); KF().light(e.x, y, 2.4, 24, 0.7, 0.6); SC.shake = Math.max(SC.shake || 0, 11); stop(13); }
        if (!e && t === 20) { if (KO()) kp('M06', H.x, H.y, c.f); else arcBlade(H.x, H.y, 0.55, c.f, 1.4, -2.0, 1.0, 18, 0.2); c.hit({ shape: 'sector', r: 1.6, arc: 2.2, m: 2.0, lv: 'hiden', kind: 'cut' }); } } },
    /* r3.180.0 一閃・朧（重做）：濃霧漫開、畫面沉入夜色 → 本尊一閃穿過敵人 → 四個朧影從四角依序現身、各衝斬一刀 → 鏡頭推近，收刀的瞬間一道橫貫畫面的刀光，所有斬痕同時爆開 */
    k_issen: { T: 90, run(c, t) { const m = c.a.mvx, k = c.hh, TI = 90;
        if (t === 1) { intro(c, TI); VX.dim && VX.dim(TI, 0.9); m.e = tgt(c, 6); const e0 = m.e; m.cx = e0 ? e0.x : c.x + c.f * 1.6 * k; m.cy = e0 ? e0.y : c.y; shot(c, m.cx, m.cy, 0.6, 1.5, 50);
          for (const d of [-1.6, 0, 1.6]) KF().mist(m.cx + d * k, m.cy, 1.8, TI, 1.6); KF().light(m.cx, m.cy, 3, TI, 0.3); if (KO()) c.a._kt = 1; }
        const cx = m.cx, cy = m.cy, e = m.e && m.e.st !== 'dead' ? m.e : null;
        if (t === 6) { cloneAt(H.x, H.y, H.face, 14, 'issen'); const x1 = cx + c.f * 1.9 * k; for (let i = 1; i <= 5; i++) cloneAt(H.x + (x1 - H.x) * i / 6, H.y + (cy - H.y) * i / 6, c.f, 5 + i * 2, 'issen'); if (SC.walkable(x1, cy)) { H.x = x1; H.y = cy; } H.inv = 40;
          if (KO()) kp('A09', 0, 0, c.f, { at: [cx, cy - 0.55 * k], sz: 4.6, hold: 46 }); else KF().qi({ x: cx, y: cy, z: 0.55, ang: 0, len: 5, w: 0.1, dur: 2, life: 12, motes: 6 }); for (const q of foes(cx, cy, 1.3 * k)) hitE(c, q, 0.6); m.hit = 1; stop(3); }
        [[16, -1, -0.5], [24, 1, 0.5], [32, -1, 0.5], [40, 1, -0.5]].forEach(([tt, sd, dy], i) => { if (t !== tt) return; const x0 = cx + sd * 2.6 * k, y0 = cy + dy * k, x1 = cx - sd * 2.6 * k, y1 = cy - dy * k;
          KF().glint(x0, y0, 0.6, 0.4, 8); dashClone(c, x0, y0, x1, y1, 6, f => { if (KO()) kp(['P08', 'P07', 'M09', 'P02'][i], 0, 0, f, { at: [cx, cy - 0.65 * k], sz: 2.7 + i * 0.15, hold: 58 - tt }); else arcBlade(cx, cy, 0.55, f, 1.1, i % 2 ? 1.2 : -1.8, i % 2 ? -1.8 : 1.0, 26, 0.2, (dy * sd) * 0.9); for (const q of foes(cx, cy, 1.2 * k)) hitE(c, q, 0.5); SC.shake = Math.max(SC.shake || 0, 3); stop(3); }, 1); });   /* r3.863.0：斬痕留著，收刀那一下才一起爆 */
        if (t === 52) { shot(c, cx, cy, 0.5, 1.08, 30); H.face = -c.a.face0; if (KO()) kp('F01', H.x, H.y, H.face); else KF().glint(H.x, H.y, 0.45, 0.5, 14); dust(H.x, H.y, 0.45, 6, 0.4); }   /* 收刀：鏡頭推近 */
        if (t === 60 || t === 64 || t === 72 || t === 76) { const i = [60, 64, 68, 72, 76].indexOf(t), x = cx + (i - 2) * 0.85 * k; if (KO()) kp(i % 2 ? 'F05' : 'F04', 0, 0, c.f, { at: [x, cy - 0.6 * k], sz: 2.2, hold: 6 }); KF().burst(x, cy, 0.55, 2, rnd(0, TAU)); dust(x, cy, 0.3, 8, 1.6, 30); SC.shake = Math.max(SC.shake || 0, 5); }   /* 沿路斬痕從左到右依序爆 */
        if (t === 68) { if (KO()) kp('P03', 0, 0, c.f, { at: [cx, cy - 0.6 * k], sz: 4.2, hold: 8 }); else { KF().qi({ x: cx, y: cy, z: 0.55, ang: 0, len: 9, w: 0.2, dur: 2, life: 20, motes: 12 }); for (const an of [0.75, -0.75]) KF().qi({ x: cx, y: cy, z: 0.55, ang: an, len: 3.2, w: 0.14, dur: 3, life: 18, motes: 6 }); } KF().light(cx, cy, 2, 24, 0.65, 0.55);
          for (const q of foes(cx, cy, 1.6 * k)) { hitE(c, q, 2.3, { crit: true }); kE('F03', q, c.f); } dust(cx, cy, 0.5, 24, 2.0, 40); KF().puff(cx, cy, 2); SC.shake = Math.max(SC.shake || 0, 9); stop(14); } } },
    /* r3.178.0 月下分身（重做）：滿月高掛、鏡頭拉遠 → 五個分身依序從左右兩側衝過敵人各斬一刀（一個接一個，越來越快）→ 本尊最後穿過敵人，收刀時斬痕一起爆開、月亮被斬開 */
    k_bunshin: { T: 98, run(c, t) { const m = c.a.mvx, k = c.hh, TB = 98;
        if (t === 1) { intro(c, TB); const e = tgt(c, 6); m.e = e; m.p = e ? [e.x, e.y] : [c.x + c.f * 1.4 * k, c.y]; const [px, py] = m.p; shot(c, px, py, 2.05, 1.62, TB); if (KO()) c.a._kt = 1; m.h0 = [c.x, c.y]; KF().light(px, py, 2.6, TB, 0.42); KF().light(c.x, c.y, 1.2, TB, 0.3);   /* 地面月光 */
          VX.dim && VX.dim(TB, 0.93);    /* r3.179.0：背景幾乎全黑，只留人物、月亮、特效；鏡頭再拉遠 */   /* r3.177.0：月下分身重做——夜色更深、象牙白大滿月從敵人身後高處升起（半徑 1.5 身高、月心離地 2.9 身高）、月暈＋光芒、最後一斬把月亮斬開 */
          VX.custom((o, ctx) => { const s = S(py), kk = HH() * s, rise = KF().eo3(Math.min(1, o.t / 16)), a = Math.min(1, o.t / 10) * Math.min(1, (o.life - o.t) / 10), R = 1.1 * kk, mx = px + c.f * 0.3 * kk, my = py - (2.1 + 0.8 * rise) * kk, cut = o.t >= 76, fl = o.t > 74 && o.t < 84 ? 1.5 : 1;
              ctx.save(); ctx.globalCompositeOperation = 'screen';
              const h = ctx.createRadialGradient(mx, my, R * 0.8, mx, my, R * 2.6); h.addColorStop(0, 'rgba(150,185,255,' + 0.5 * a * fl + ')'); h.addColorStop(0.4, 'rgba(70,110,220,' + 0.22 * a + ')'); h.addColorStop(1, 'rgba(40,70,180,0)'); ctx.fillStyle = h; ctx.fillRect(mx - R * 2.6, my - R * 2.6, R * 5.2, R * 5.2);
              ctx.globalCompositeOperation = 'source-over';
              const g = ctx.createRadialGradient(mx - R * 0.3, my - R * 0.3, R * 0.05, mx, my, R); g.addColorStop(0, 'rgba(255,253,240,' + a + ')'); g.addColorStop(0.6, 'rgba(238,236,222,' + a + ')'); g.addColorStop(0.92, 'rgba(196,208,236,' + a + ')'); g.addColorStop(1, 'rgba(150,175,235,' + 0.9 * a + ')');
              ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mx, my, R, 0, TAU); ctx.fill();
              ctx.fillStyle = 'rgba(150,160,190,' + 0.22 * a + ')'; for (const [dx, dy, r] of [[-0.35, 0.05, 0.22], [0.2, -0.3, 0.15], [0.12, 0.38, 0.13], [0.48, 0.12, 0.09], [-0.1, -0.5, 0.08]]) { ctx.beginPath(); ctx.arc(mx + dx * R, my + dy * R, r * R, 0, TAU); ctx.fill(); }
              ctx.globalCompositeOperation = 'screen'; ctx.strokeStyle = 'rgba(190,215,255,' + 0.1 * a + ')'; ctx.lineWidth = 2; for (let i = 0; i < 12; i++) { const an = i * TAU / 12 + o.t * 0.004; ctx.beginPath(); ctx.moveTo(mx + Math.cos(an) * R * 1.12, my + Math.sin(an) * R * 1.12); ctx.lineTo(mx + Math.cos(an) * R * (1.7 + 0.3 * (i % 3)), my + Math.sin(an) * R * (1.7 + 0.3 * (i % 3))); ctx.stroke(); }
              if (cut) { const q = Math.min(1, (o.t - 76) / 4), L = R * 1.5 * q; ctx.globalCompositeOperation = 'source-over'; ctx.translate(mx, my); ctx.rotate(-0.42 * c.f); ctx.fillStyle = 'rgba(8,10,28,' + 0.9 * a + ')'; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(0, -R * 0.07, L, 0); ctx.quadraticCurveTo(0, R * 0.07, -L, 0); ctx.fill();
                ctx.fillStyle = 'rgba(' + BL.lite + ',' + a + ')'; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(0, -R * 0.02, L, 0); ctx.quadraticCurveTo(0, R * 0.02, -L, 0); ctx.fill(); }
              ctx.restore(); }, TB, 'g', { up: py }); }
        const [px, py] = m.p || [c.x, c.y];
        [[14, -1, -0.25], [23, 1, 0.3], [31, -1, 0.35], [38, 1, -0.3], [44, -1, 0]].forEach(([tt, sd, dy], i) => { if (t !== tt) return; const x0 = px + sd * 2.9 * k, x1 = px - sd * 2.9 * k, y0 = py + dy * k, y1 = py - dy * k;
          KF().glint(x0, y0, 0.6, 0.4, 8); dashClone(c, x0, y0, x1, y1, 7, f => { if (KO()) kp(['P08', 'M04', 'M08', 'M07', 'M02'][i], 0, 0, f, { at: [px, py - 0.7 * k], sz: 2.8 + i * 0.15, hold: 4 }); else { arcBlade(px, py, 0.55, f, 1.15, i % 2 ? 1.2 : -1.8, i % 2 ? -1.8 : 1.0, 16, 0.2, (i - 2) * 0.25); KF().qi({ x: px, y: py, z: 0.55, ang: (i - 2) * 0.22 * f, len: 3.4, w: 0.07, dur: 2, life: 10, motes: 3 }); }
            for (const q of foes(px, py, 1.3 * k)) hitE(c, q, 0.5); m.hit = 1; SC.shake = Math.max(SC.shake || 0, 2); stop(2); }); });
        if (t === 56) { KF().charge(H.x + c.f * 0.15 * k, H.y, 0.5, 10, 14); }
        if (t === 62) shot(c, px, py, 0.9, 1.15, 34);   /* 收招：鏡頭推近 */
        if (t === 66) { cloneAt(H.x, H.y, H.face, 18, 'issen'); const x1 = px + c.f * 1.6 * k; for (let i = 1; i <= 5; i++) cloneAt(H.x + (x1 - H.x) * i / 6, H.y + (py - H.y) * i / 6, c.f, 6 + i * 2, 'issen'); if (SC.walkable(x1, py)) { H.x = x1; H.y = py; }
          if (KO()) kp('M02', 0, 0, c.f, { at: [px, py - 0.65 * k], sz: 3.6, hold: 8 }); else KF().qi({ x: px, y: py, z: 0.55, ang: 0, len: 7, w: 0.14, dur: 2, life: 16, motes: 10 }); SC.shake = Math.max(SC.shake || 0, 4); }
        if (t === 76) { if (KO()) { kp('P05', 0, 0, c.f, { at: [px, py - 1.1 * k], sz: 4, hold: 10 }); kp('F09', 0, 0, c.f, { at: [px, py - 0.6 * k], sz: 2.4, hold: 6 }); } else for (let i = 0; i < 5; i++) arcBlade(px, py, 0.55, i % 2 ? 1 : -1, 1.3 + i * 0.08, -2.2 + i * 0.5, 1.1 - i * 0.4, 22, 0.24, (i - 2) * 0.5); for (const q of foes(px, py, 1.7 * k)) { hitE(c, q, 2.2, { crit: true }); kE('F09', q, c.f); }
          KF().puff(px, py, 2); KF().light(px, py, 2, 24, 0.6, 0.6); for (let i = 0; i < 12; i++) dust(px + rnd(-1.2, 1.2) * k, py, rnd(0.4, 2.6), 1, 0.4, 50); SC.shake = Math.max(SC.shake || 0, 9); stop(14); } } },
    k_raimyaku: { T: 78, run(c, t) { const m = c.a.mvx, k = c.hh;
        if (t === 1) { intro(c, 78); VX.dim && VX.dim(84, 0.88); stance(16); const e0 = tgt(c, 4), fx = e0 ? (c.x + e0.x) / 2 + c.f * 0.4 * k : c.x + c.f * 1.2 * k; m.fx = fx; if (KO()) c.a._kt = 1; shot(c, fx, c.y, 0.7, 1.25, 34); KF().light(fx, c.y, 3, 80, 0.3); }   /* r3.180.0：夜色＋運鏡 */
        if (t > 26 && t < 44 && t % 2 === 0) bolt(c.x + c.f * rnd(-0.1, 0.2) * k, c.y - 1.25 * k, c.x + c.f * rnd(-0.6, 0.6) * k, c.y - rnd(1.6, 2.4) * k, 5, 1.8);   /* 舉刀過頭，刀身帶雷 */
        if (t > 1 && t < 14 && t % 3 === 0) bolt(c.x + c.f * 0.15 * k, c.y - 0.5 * k, c.x + c.f * rnd(0.5, 0.9) * k, c.y - rnd(0.8, 1.15) * k, 5, 1.4);
        if (t === 16) { const L = G.E.filter(e => e.st !== 'dead' && e.delay <= 0 && Math.hypot(e.x - c.x, (e.y - c.y) * 1.5) < 3.6 * k).sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x)).slice(0, 5); m.L = L; let [x0, y0] = [c.x + c.f * 0.5 * k, c.y - 0.6 * k];
          L.forEach((e, i) => c.later(i * 3, () => { if (e.st === 'dead') return; const [x1, y1] = chest(e); bolt(x0, y0, x1, y1, 18, 2.6, 1); x0 = x1; y0 = y1; hitE(c, e, 1.0, { stun: 50 }); kE('F02', e, c.f); tag(e, '雷', '#9fd0ff'); dust(x1, e.y, (e.y - y1) / k, 6, 1.2); m.hit = 1; }));
          if (KO()) kp('P07', c.x, c.y, c.f, { sz: 2.6, hold: 6 }); else arcBlade(c.x, c.y, 0.55, c.f, 1.1, -1.2, 0.9, 14, 0.16); }
        if (t === 45) { const e = (m.L || [])[0] || tgt(c, 4), x = e ? e.x : c.x + c.f * 1.4 * k, y = e ? e.y : c.y;
          if (KO() && G.YFX && G.YFX.strike) { G.YFX.strike(x, y, k, { sc: 2.0, warn: 0 }); G.YFX.strike(x + c.f * 0.5 * k, y, k, { sc: 1.1, warn: 0, d0: 5 }); G.YFX.strike(x - c.f * 0.5 * k, y, k, { sc: 1.0, warn: 0, d0: 9 }); KF().scar && [-0.5, 0, 0.5].forEach(d => KF().scar(x + d * k, y, c.f, 3)); }   /* 天雷：手繪落雷（長槍同款） */
          else { KF().bolt(x + rnd(-12, 12), y - 5.5 * k, x, y - 0.3 * k, 26, 4.5, 3); KF().bolt(x + rnd(-24, 24), y - 5 * k, x, y - 0.3 * k, 18, 2, 1); c.later(4, () => KF().bolt(x + rnd(-30, 30), y - 5.2 * k, x + rnd(-0.3, 0.3) * k, y - 0.2 * k, 16, 3, 2)); c.later(9, () => KF().bolt(x + rnd(-30, 30), y - 5.2 * k, x + rnd(-0.4, 0.4) * k, y - 0.2 * k, 14, 2.4, 1)); KF().scar && [-0.5, 0, 0.5].forEach(d => KF().scar(x + d * k, y, c.f, 3));   /* r3.173.0：天雷連落三道＋地面焦痕 */ }
          pillar(c, x, y, 30, 0.1, 1.2); if (!KO()) for (let i = 0; i < 4; i++) c.later(i * 3, () => KF().bolt(x + rnd(-50, 50), y - 6.5 * k, x + rnd(-0.5, 0.5) * k, y - 0.2 * k, 14, 3.4, 2)); VX.flash && 0;
          if (KO()) { kp('P08', 0, 0, c.f, { at: [x - c.f * 0.3 * k, y - 1.7 * k], sz: 4.6, hold: 10 }); kp('F06', 0, 0, c.f, { at: [x, y - 0.4 * k], sz: 2.6, hold: 8 }); } else arcBlade(H.x, H.y, 0.55, c.f, 1.35, -2.1, 0.95, 18, 0.2, 0); KF().puff(x, y, 2); KF().light(x, y, 3, 28, 0.8, 0.6);
          for (const q of foes(x, y, 1.3 * k)) { hitE(c, q, 2.0, { crit: true, stun: 40 }); kE('F09', q, c.f); } dust(x, y, 0.1, 16, 1.6, 36); SC.shake = Math.max(SC.shake || 0, 10); stop(14); } } },
    k_chidori: { T: 100, run(c, t) { const m = c.a.mvx, k = c.hh;
        if (t === 1) { intro(c, 100); const e = tgt(c, 4); m.e = e; m.p = e ? [e.x, e.y] : [c.x + c.f * 1.2 * k, c.y]; if (KO()) c.a._kt = 1; VX.dim && VX.dim(120, 0.88); shot(c, m.p[0] - c.f * 0.3 * k, m.p[1], 0.7, 1.2, 32); KF().light(m.p[0], m.p[1], 3, 120, 0.3); }   /* r3.180.0：夜色＋運鏡；X 字放大 */
        if (t === 30) shot(c, m.p[0], m.p[1], 1.5, 1.3, 60);   /* 挑空：鏡頭跟著抬高 */
        const [px, py] = m.p || [c.x, c.y];
        if (t === 7) { if (KO()) kp('M03', H.x, H.y, c.f); else arcBlade(H.x, H.y, 0.3, c.f, 1.0, -0.25, 0.2, 10, 0.12, 0);   /* 第一手＝低探，用低探同一張 M03（不用細線 T01） */ for (const q of foes(px, py, 1.0 * k)) hitE(c, q, 0.6); m.hit = 1; }
        const X = (an, life) => KF().qi({ x: px, y: py, z: 0.6, ang: an, len: 5.2, w: 0.2, dur: 3, life, pulse: 1, motes: 8 });
        if (t === 14) { if (KO()) kp('P07', 0, 0, c.f, { at: [px, py - 0.65 * k], sz: 2.7, hold: 8 }); else { arcBlade(H.x, H.y, 0.55, c.f, 1.15, 1.2, -1.9, 12, 0.18, 0); X(-0.85 * c.f, 30); } for (const q of foes(px, py, 1.1 * k)) { hitE(c, q, 0.8); } stop(3); }
        if (t === 22) { if (KO()) kp('P08', 0, 0, c.f, { at: [px, py - 0.65 * k], sz: 2.8, hold: 8 }); else { arcBlade(H.x, H.y, 0.55, c.f, 1.15, -1.9, 1.0, 12, 0.18, 0); X(0.85 * c.f, 22); } for (const q of foes(px, py, 1.1 * k)) { hitE(c, q, 0.8); } stop(3); }
        if (t > 24 && t < 40) for (const q of foes(px, py, 2.2 * k)) if (!q.boss) { q.x += (px - q.x) * 0.06; q.y += (py - q.y) * 0.06; }   // 十字把敵人吸向中心
        /* r3.863.0：拿掉光柱。地上十字刀痕 → 挑空 → 空中三連斬 → 落地十字一起裂開（傷害跟原本的光柱一樣：1.4＋0.3 × 10 段） */
        const air = (id, sz, n) => { const e = m.e && m.e.st !== 'dead' ? m.e : null, z = e ? Math.max(0.7 * k, (e.lz || 0) + 0.6 * k) : 1.4 * k, ex = e ? e.x : px; if (KO()) kp(id, 0, 0, H.face, { at: [ex, py - z], sz, hold: 6 }); for (const q of foes(px, py, 1.4 * k)) { hitE(c, q, 0.3); lift(q, 1.5); for (let j = 1; j < n; j++) c.later(j * 2, () => { if (q.st !== 'dead') G.damageOni(q, 0.3 * c.mul, false); }); } stop(4); SC.shake = Math.max(SC.shake || 0, 4); };
        if (t === 26) { KF().scar && [[-0.7, -0.25], [-0.35, -0.12], [0, 0], [0.35, 0.12], [0.7, 0.25], [-0.7, 0.25], [-0.35, 0.12], [0.35, -0.12], [0.7, -0.25]].forEach(([a, b]) => KF().scar(px + a * k, py + b * k, c.f, 3)); }   /* 地上十字刀痕 */
        if (t === 32) { if (KO()) kp('M04', 0, 0, c.f, { at: [px, py - 1 * k], sz: 3, hold: 6 }); for (const q of foes(px, py, 1.4 * k)) lift(q, 1.9); KF().puff(px, py, 1.2); stop(3); const x = px - c.f * 0.9 * k; if (SC.walkable(x, py)) { H.x = x; H.y = py; } }
        if (t >= 32 && t <= 82) { const u = t < 40 ? KF().eo3((t - 32) / 8) : t < 74 ? 1 : 1 - Math.pow((t - 74) / 8, 2); H.hop = t === 82 ? 0 : Math.max(0, u) * 1.15 * k; }
        [[42, 'P08', 2.5, 3], [51, 'M04', 2.7, 3], [60, 'M02', 2.9, 4]].forEach(([tt, id, sz, n], i) => { if (t !== tt) return; const x = px + (i % 2 ? 1 : -1) * c.a.face0 * 0.85 * k; cloneAt(H.x, H.y, H.face, 9, 'issen', undefined, 1); if (SC.walkable(x, py)) H.x = x; H.face = x < px ? 1 : -1; air(id, sz, n); });
        if (t === 82) { if (KO()) { kp('P09', 0, 0, c.f, { at: [px, py - 0.7 * k], sz: 4, hold: 12 }); kp('F06', 0, 0, c.f, { at: [px, py - 0.4 * k], sz: 3, hold: 8 }); } KF().puff(px, py, 2.2); KF().light(px, py, 2.4, 26, 0.7, 0.6); for (const q of foes(px, py, 1.4 * k)) { q.lzv = Math.min(q.lzv || 0, -8); hitE(c, q, 1.4, { crit: true }); kE('F09', q, c.f); } dust(px, py, 0.4, 20, 1.9); SC.shake = Math.max(SC.shake || 0, 11); stop(13); } } }
  };
  function patch() { const L = MV2.HD.katana; if (!L) return; for (const h of L) { const n = NEW[h.id]; if (n && h.run !== n.run) { h.run = n.run; h.T = n.T; } } }
  const ls1 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls1.apply(this, arguments); patch(); };   // 92_lab 換武器會換回舊秘傳 → 每格對照參照，必要時補回
  patch();
  /* 109 的燕返也改成真的浮空 */
  (function lift2() { const D = MV2.D.katana, U = MV2.U && MV2.U.katana; if (!D || !U || !U.tsubame) return setTimeout(lift2, 50);
    const wrapHit = (def) => { const r0 = def.run; def.run = function (c, t) { const h0 = c.hit; c.hit = function (o) { const hs = h0.call(this, o) || []; if (o && o.launch) for (const e of hs) lift(e, o.launch >= 40 ? 1.3 : 0.9); return hs; }; try { return r0.call(this, c, t); } finally { c.hit = h0; } }; };
    wrapHit(U.tsubame); })();
})();
