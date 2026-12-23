/* ==========================================================================
 * 神諭之地 重製版 — 109_katana.js
 * Version : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.739.0  (2026-12-13)　野太刀招式／技能／秘傳／奧義／分支刀光照交接外形（大車輪、鬼斬車、天斷保留原本），出刀時機與屬性畫法照原本；不放白色斬擊圖；斬鐵拿掉白線
 * 舊版    : r3.738.0  (2026-12-13)　打刀刀光重寫：還原到換包前，交接元件改照交接表原圖顯示（不變形、寬×1.2且不超過普攻、照表不透明度與格數），上色照普攻（墨底＋屬性漸層＋乾筆墨紋＋亮芯）；各招在原呼叫處直接換交接元件；白色動作圖斬擊（03／207）兩個出口都擋；分支提示光跟屬性色；舊檔備份 js/_off/bak_r3737
 * 舊版    : r3.722.0  (2026-12-13)　身法修練重配：閃避強化改反擊時限／完美回氣、閃身後跳冷卻固定 20 格、衝刺追擊時限、誘餌自然消失不爆＋範圍、疾走勢蓄滿縮短、踏跳只加長後跳＋取代基礎 20%、修練頁顯示目前與下一級、送一次免費重置
 * 舊版    : r3.720.0  (2026-12-13)　身法第一批修正：完美閃避改讀真的打中原位置的時點（基礎 8 格、閃避強化 Lv5 +2）、見切改差 1～3 格補判、滿級被動恢復、身法預輸入 6 格、中立側閃位移 0 修正、輕身／飛燕誤耗、連按保護間隔 24 格、Lv5 取消固定 1 秒無敵
 * 舊版    : r3.548.0  (2026-12-08)　JS整理④：打刀招式/秘傳/技能資料從80/81/83搬到109；補鐵炮秘傳漏帶的小工具
 * 變更    : r3.74.0 普攻換成殘月藍（新增 MV2.N.katana：出手時間與倍率照動作圖事件，刀光改實心藍月牙、命中改藍色）。
 *           r3.73.0 全部招式／技／特技的特效改由 111_katana_fx 繪製：實心漸細刀光（刀幕不再畫，判定照舊）、突刺光、聚氣、刀鍔閃、架勢刀身光、緩速冰霧、地面揚霧＋局部光取代所有地面圈；斷風改實心月牙。
 *           r3.72.0 特效改藍系（深藍／中藍為主、白只留細刃芯），移除白色半橢圓架勢框、地面白線、全部 lighter 疊加；居合畫面縮為 1.3 身高（判定 1.8）；匯出 G.KT 給 110。
 *           r3.71.0 新增。打刀招式／技／特技重新設計（千本櫻、櫻花亂舞、普攻不動），身法分化＋完美閃避（全武器共用）。
 *           原則：①判定一律在動作圖「出手幀」（依動作圖事件換算到該招總格數）②只有動作本身在移動的招才位移 ③一招一個用途，畫面看得到。
 *           主題「殘月」：藍白新月光刃、月牙碎光、刀痕停留；收招／技加地痕與停頓。
 *           招式 12：
 *             起 踏步引刃（突進斬）、斜線截路（斜向穿越敵人）、低探（下段刺＋緩速 40%，敵人腳下冰藍圈）
 *             連 挑刃散勢（挑空）、回身分月（前後兩面）、弧步（繞到敵人背後斬，背擊 ×1.3）、返織（往返兩斬，第二斬破防 15%）
 *             收 落斬收勢（跳劈擊倒＋地痕）、離刃（斬後退，0.4 秒後原地月牙爆裂）、納刀退（退步收刀：下一擊必暴＋氣 10）
 *             架 交鋒返脈（被打→反擊斬＋暈）、開架（被打→下一擊必暴＋反擊）；兩招沒被打，收架時自動補斬
 *             完整「起→連→收」：收招必暴＋破防 15%。
 *           技：居合斬＝原地拔刀巨型月牙（不再前衝）；一閃＝蓄力後穿過敵人、0.3 秒後路徑上敵人一起爆開；燕返＝上挑＋下斬。
 *           特技：一息截隙＝快斬打斷（敵人出手中命中→必暴＋氣 30，否則氣 15）；半月歸鞘＝收刀架勢（被打→迴旋拔刀，沒被打→收架居合）；
 *                 返脈斷風＝後撤斬＋放出飛行月牙；翻潮織刃＝三段推進斬，最後把敵人聚攏。
 *           身法：閃身不推搖桿＝原地側閃（不再和後跳一樣）；後跳距離 ×1.8，落地後下一擊 +20%；
 *                 完美閃避＝敵人出手瞬間（閃身開始 10 格內）閃開 → 周圍敵人停頓 0.4 秒、藍色殘影、「見切」、氣 +10、1 秒內攻擊 +30%。
 *           秘傳可按時間 0.6→1 秒，發光鍵外圈加倒數圈。
 *           秘傳判定修正（全武器）：架招／無傷害招使出滿 10 格就算成立（原本要被打中或補斬，接其他按鍵的招會把架勢取消掉 → 秘傳湊不出來）。
 * 依賴    : 77_moves（MV2.reg／U／ctx：slash／hit／move／later）、76_vfx、83_skills（覆蓋 U.katana 同名技）、03_actors（heroStep／heroStartAct）。
 * ========================================================================== */
'use strict';
/* ===== r3.548 打刀資料搬入（逐字搬移；原本在 80_mv_blade.js、81_hiden.js、83_skills.js；順序同原本載入順序；各段自帶用到的小工具副本） ===== */
/* --- 原 80_mv_blade.js 打刀段 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H; if (!MV2 || !VX) return;
  const NC = { col: '255,205,130', edge: '255,248,225' }, KC = { col: '190,220,255', edge: '255,255,255' };
  const kt = (c, o) => c.slash(Object.assign({ r: 1.2, w: 0.3, sq: 0.45, sw: 4, life: 13, col: KC.col, edge: KC.edge, a0: -2.2, a1: 0.9, trail: 2.2, shat: 7 }, o));
  const mark = c => { c.a.mvx.hit = 1; MV2.onHit(c.a); };
  function delayLine(c, len, n, gap, m, col) { const x0 = c.x, y0 = c.y, f = c.f, k = c.hh;
    VX.custom((o, ctx) => { const a = 1 - o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(' + col + ',' + 0.7 * a + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x0, y0 - 0.5 * k); ctx.lineTo(x0 + f * len * k, y0 - 0.5 * k); ctx.stroke(); ctx.restore(); }, gap * n + 6, 'o');
    for (let i = 0; i < n; i++) c.later(gap * (i + 1), () => { const x = x0 + f * (i + 0.5) / n * len * k; VX.cut({ x, y: y0, z: 0.5, ang: (i % 2 ? 0.7 : -0.7), len: 0.9, w: 0.08, col: '255,255,255', glowC: col, life: 14 }); VX.spark({ x, y: y0, z: 0.5 * k, n: 5, spd: 4, col: '255,240,220' });
      c.hit({ shape: 'circle', x, y: y0, r: len / n * 0.75, m: m / n, lv: i === n - 1 ? 'mid' : 'light', kind: 'cut', skip: [] }); }); }
  /* ---------------- 打刀 ---------------- */
  MV2.reg('katana', {
    step_cut: { n: '踏步引刃', cat: '起', T: 26, cx: 18, run(c, t) { if (t <= 8) c.move(0.14, 0); if (t === 2 || t === 6) c.ghost(10); if (t === 7) kt(c, { a0: -2.0, a1: 0.8, sq: 0.7, rot: -0.35, m: 1.0 }); } },
    diagonal_lane: { n: '斜線截路', cat: '起', T: 30, cx: 22, inv: 10, run(c, t) { if (t <= 10) c.move(0.22, (G.IN.my || 0) * 0.05); if (t % 2 === 0 && t <= 10) c.ghost(10);
        if (t === 1) c.a.mvx.x0 = c.x; if (t === 11) { const L = Math.abs(c.x - c.a.mvx.x0) / c.hh; VX.thrust({ x: c.a.mvx.x0, y: c.y, face: c.f, len: L + 0.3, w: 0.06, cy: 0.5, ext: 1, life: 10, col: KC.col, edge: KC.edge, lines: 0 });
          c.later(3, () => { VX.cut({ x: c.a.mvx.x0 + c.f * (L / 2) * c.hh, y: c.y, z: 0.5, ang: 0, len: L, w: 0.06, col: '255,255,255', glowC: '170,210,255', life: 14 }); c.hit({ shape: 'line', x: c.a.mvx.x0, y: c.y, len: L + 0.3, w: 0.4, m: 1.2, lv: 'mid', kind: 'cut', cutAng: 0 }); }); } } },
    low_probe: { n: '低探', cat: '起', T: 24, cx: 17, run(c, t) { if (t === 6) { c.thrust({ len: 1.4, w: 0.12, cy: 0.25, col: KC.col, edge: KC.edge, m: 0.8, slow: 30, kind: 'cut' }); VX.smoke({ x: c.x + c.f * 0.9 * c.hh, y: c.y, z: 3, n: 2, r: 0.12, life: 20, a: 0.25, col: '180,165,140' }); } } },
    rising_disrupt: { n: '挑刃散勢', cat: '連', T: 28, cx: 21, run(c, t) { if (t === 7) { kt(c, { a0: 1.1, a1: -1.9, sq: 1, r: 1.15, m: 1.0, launch: 45, lv: 'mid' }); VX.spark({ x: c.x + c.f * 0.6 * c.hh, y: c.y, z: 0.9 * c.hh, n: 8, up: 4, spd: 3, col: '210,230,255' }); } } },
    turning_sweep: { n: '回身分月', cat: '連', T: 32, cx: 25, run(c, t) { if (t === 7) { kt(c, { a0: Math.PI, a1: -Math.PI * 1.02, shape: 'circle', hr: 1.35, sw: 7, life: 16, trail: 3.6, m: 1.0 }); c.later(6, () => VX.custom((o, ctx) => { const s = G.SC.depth(o.y), k = G.HERO_H * s, a = 1 - o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(210,230,255,' + 0.7 * a + ')'; ctx.lineWidth = 4 * s * a; ctx.beginPath(); ctx.arc(o.x, o.y - 0.9 * k, 0.6 * k, 0.4, 2.7); ctx.stroke(); ctx.restore(); }, 14, 'o', { x: c.x, y: c.y })); } } },
    arc_step: { n: '弧步', cat: '連', T: 30, cx: 23, run(c, t) { if (t <= 10) { const a = t / 10 * Math.PI; c.move(0.12 * Math.cos(a * 0.5), 0.09 * Math.sin(a)); } if (t % 3 === 0 && t <= 10) c.ghost(10); if (t === 10) kt(c, { a0: -1.8, a1: 1.0, sq: 0.55, rot: 0.3, m: 1.05 }); } },
    return_weave: { n: '返織', cat: '連', T: 30, cx: 23, run(c, t) { if (t === 5) kt(c, { a0: -2.0, a1: 0.9, sq: 0.8, rot: -0.45, m: 0.6 }); if (t === 11) kt(c, { a0: 2.0, a1: -0.9, sq: 0.8, rot: 0.45, m: 0.65, cutAng: 0.6 }); } },
    downward_finish: { n: '落斬收勢', cat: '收', T: 38, cx: 32, run(c, t) { if (t === 3) c.ghost(14); if (t > 3 && t <= 12) c.move(0.06, 0); if (t === 14) { kt(c, { a0: -2.1, a1: 0.95, sq: 1, r: 1.25, w: 0.4, m: 1.5, lv: 'heavy', sw: 4 }); c.later(3, () => { VX.crack({ x: c.x + c.f * 0.9 * c.hh, y: c.y, r: 1.0, n: 7, col: '190,215,255' }); VX.ring({ x: c.x + c.f * 0.9 * c.hh, y: c.y, r1: 1.2, life: 14, col: '210,230,255' }); G.SC.shake = 4; }); } } },
    leaving_cut: { n: '離刃', cat: '收', T: 38, cx: 32, run(c, t) { if (t === 6) { kt(c, { a0: -2.5, a1: 1.2, r: 1.4, w: 0.36, m: 0.8, sw: 5, arc: 2.8 }); c.a.mvx.p = [c.x, c.y]; } if (t > 10 && t <= 20) c.move(-0.12, 0); if (t === 12) c.ghost(12);
        if (t === 20) { const [x, y] = c.a.mvx.p; VX.cut({ x: x + c.f * 0.8 * c.hh, y, z: 0.55, ang: -0.5, len: 1.4, w: 0.09, col: '255,255,255', glowC: '170,210,255', life: 16 }); c.hit({ shape: 'circle', x: x + c.f * 0.8 * c.hh, y, r: 0.9, m: 0.9, lv: 'heavy', kind: 'cut' }); } } },
    sheathed_retreat: { n: '納刀退', cat: '收', T: 40, cx: 34, run(c, t) { if (t <= 10) c.move(-0.08, 0); if (t === 14) { VX.glow({ x: c.x + c.f * 0.15 * c.hh, y: c.y, z: 0.5, r: 0.18, col: '255,255,255', life: 8 }); VX.ring({ x: c.x + c.f * 0.15 * c.hh, y: c.y, z: 0.5, sq: 1, r0: 0.05, r1: 0.35, life: 10, col: '230,240,255', lw: 0.03 }); delayLine(c, 2.2, 3, 3, 1.8, '170,210,255'); } } },
    blade_receive: { n: '交鋒返脈', cat: '架', T: 34, cx: 28, run(c, t) { if (t === 2) VX.glow({ x: c.x + c.f * 0.3 * c.hh, y: c.y, z: 0.6, r: 0.4, col: '210,230,255', life: 10 }); if (t === 26) mark(c); },
      counter(c, e) { mark(c); VX.spark({ x: c.x + c.f * 0.4 * c.hh, y: c.y, z: 0.6 * c.hh, n: 12, spd: 6, col: '220,235,255' }); kt(c, { m: 1.6, lv: 'heavy', sw: 3 }); } },
    open_guard: { n: '開架', cat: '架', T: 36, cx: 30, run(c, t) { if (t === 1) VX.custom((o, ctx) => { const s = G.SC.depth(H.y), k = G.HERO_H * s, a = Math.sin(o.t / o.life * 3.14); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(200,225,255,' + a + ')'; ctx.lineWidth = 2.5 * s; const p = (o.t % 12) / 12;
          ctx.beginPath(); ctx.moveTo(H.x + o.f * 0.15 * k, H.y - 0.5 * k); ctx.lineTo(H.x + o.f * (0.15 + p * 0.9) * k, H.y - (0.5 + p * 0.45) * k); ctx.stroke(); ctx.restore(); }, 34, 'o', { f: c.f }); if (t === 28) mark(c); },
      counter(c, e) { mark(c); G.BUFF.add('nextCrit', 100, 240); VX.spark({ x: c.x + c.f * 0.4 * c.hh, y: c.y, z: 0.6 * c.hh, n: 10, spd: 6, col: '220,235,255' }); kt(c, { m: 1.0, lv: 'mid' }); } }
  });
})();
} catch (e) { console.error('109_katana 原80打刀段', e); }
/* --- 原 81_hiden.js 打刀段 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y); if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = (a, b) => a + Math.random() * (b - a);
  const tgt = (c, r) => MV2.near(c, r || 10) || null;
  const ptAhead = (c, d) => [c.x + c.f * d * c.hh, c.y];
  const tp = (x, y) => { if (SC.walkable(x, y)) { H.x = x; H.y = y; } else { const p = SC.snap && SC.snap(x, y, 'walk', 120); if (p) { H.x = p[0]; H.y = p[1]; } } };
  function intro(c, col, T) { VX.dim(T || 60, 0.5); VX.glow({ x: c.x, y: c.y, z: 0.6, r: 1.0, col, life: 14 }); VX.ring({ x: c.x, y: c.y, r1: 1.4, life: 16, col }); G.SC.shake = 3; }
  const big = (c, o) => c.hit(Object.assign({ lv: 'hiden' }, o));
  const ghostAt = (x, y, face, life, alpha) => { const u = G.WPN.unit && G.WPN.unit(), fr = G.heroFrame && G.heroFrame(); if (u && fr) G.FX.push({ k: 'ghost', u: u.key, fr, x, y, face, s: S(y) * G.WPN.actK(H.act && H.act.name), t: 0, life: life || 16 }); };
  function clone(c, x, y, face, life, col) { ghostAt(x, y, face, life); VX.glow({ x, y, z: 0.6, r: 0.7, col, life: Math.min(life, 18) }); }
  const D = {};
  /* ---------------- 打刀 ---------------- */
  D.katana = [
    { id: 'k_tsubame', n: '燕返・真', seq: ['rising_disrupt', 'return_weave', 'downward_finish'], hint: '先挑起，再往返，最後落下', clip: 'tsubame_master', T: 54,
      run(c, t) { if (t === 1) { intro(c, '255,110,90', 54); c.a.mvx.e = tgt(c, 6); }
        const e = c.a.mvx.e; if (t === 6) { ghostAt(H.x, H.y, H.face, 14); if (e) tp(e.x - c.f * 0.6 * c.hh, e.y); VX.glow({ x: H.x, y: H.y, z: 0.6, r: 0.8, col: '255,120,100', life: 10 }); }
        if (t === 10) { VX.ribbon({ x: H.x, y: H.y, face: c.f, a0: -2.2, a1: 1.0, sq: 1, r: 1.7, w: 0.55, cy: 0.9, sw: 3, life: 20, col: '255,110,90', edge: '255,255,255', trail: 2.4, shat: 12, ew: 2 }); c.later(2, () => big(c, { shape: 'circle', x: H.x + c.f * 0.7 * c.hh, y: H.y, r: 1.2, m: 1.5, kind: 'cut', hang: -1.0 })); }
        if (t === 20) { VX.ribbon({ x: H.x, y: H.y, face: c.f, a0: 1.0, a1: -2.2, sq: 1, r: 1.7, w: 0.55, cy: 0.9, sw: 3, life: 20, col: '255,110,90', edge: '255,255,255', trail: 2.4, shat: 12, ew: 2 }); c.later(2, () => { const hs = big(c, { shape: 'circle', x: H.x + c.f * 0.7 * c.hh, y: H.y, r: 1.2, m: 1.5, kind: 'cut', hang: 1.0 });
            for (const q of hs) for (const a of [-0.8, 0.8]) VX.cut({ x: q.x, y: q.y, z: 0.55, ang: a, len: 1.6, w: 0.09, col: '255,255,255', glowC: '255,110,90', life: 30 }); VX.flash(2); }); } } },
    { id: 'k_issen', n: '一閃・朧', seq: ['step_cut', 'diagonal_lane', 'sheathed_retreat'], hint: '踏入，穿過，收刀', clip: 'issen_master', T: 60,
      run(c, t) { if (t === 1) { intro(c, '220,235,255', 60); c.a.mvx.x0 = c.x; VX.thrust({ x: c.x, y: c.y, face: c.f, len: 6, w: 0.03, cy: 0.5, ext: 2, life: 14, col: '230,240,255', edge: '255,255,255', lines: 0 }); }
        if (t >= 6 && t <= 12) { c.move(0.7, 0); ghostAt(H.x, H.y, H.face, 14); H.inv = 20; }
        if (t === 26) { VX.glow({ x: H.x + c.f * 0.15 * c.hh, y: H.y, z: 0.5, r: 0.25, col: '255,255,255', life: 8 }); VX.ring({ x: H.x + c.f * 0.15 * c.hh, y: H.y, z: 0.5, sq: 1, r0: 0.05, r1: 0.4, life: 10, col: '230,240,255', lw: 0.03 }); }
        if (t === 30) { const x0 = c.a.mvx.x0, x1 = H.x, y = H.y; for (let i = 0; i < 5; i++) c.later(i * 3, () => { const x = x0 + (x1 - x0) * (i + 0.5) / 5; VX.cut({ x, y, z: 0.5, ang: i % 2 ? 0.6 : -0.6, len: 1.3, w: 0.09, col: '255,255,255', glowC: '170,210,255', life: 20 }); VX.spark({ x, y, z: 0.5 * c.hh, n: 6, spd: 5, col: '230,240,255' }); big(c, { shape: 'circle', x, y, r: Math.abs(x1 - x0) / c.hh / 6 + 0.8, m: 0.6, kind: 'cut', lv: i === 4 ? 'hiden' : 'heavy' }); });
          c.later(16, () => { for (let i = 0; i < 16; i++) VX.shard({ x: x0 + (x1 - x0) * Math.random(), y, z: 1.2, n: 1, col: '245,245,250', life: 40 }); }); } } },
    { id: 'k_bunshin', n: '月下分身', seq: ['arc_step', 'turning_sweep', 'leaving_cut'], hint: '繞行，回身，離去', clip: 'special_return', T: 50,
      run(c, t) { if (t === 1) { intro(c, '170,200,255', 50); const e = tgt(c, 6); c.a.mvx.p = e ? [e.x, e.y] : ptAhead(c, 1.4); }
        const [px, py] = c.a.mvx.p || [c.x, c.y], k = c.hh, P = [[px - 1.3 * k, py], [px + 1.3 * k, py + 0.2 * k], [px, py - 0.5 * k]];
        if (t === 6) P.forEach(([x, y], i) => clone(c, x, y, x < px ? 1 : -1, 30, '170,200,255'));
        if (t === 14) { P.forEach(([x, y]) => VX.ribbon({ x, y, face: x < px ? 1 : -1, a0: -2.0, a1: 0.9, sq: 0.6, rot: -0.3, r: 1.3, w: 0.4, sw: 4, life: 18, col: '170,200,255', edge: '255,255,255', shat: 8 })); c.later(3, () => { big(c, { shape: 'circle', x: px, y: py, r: 1.2, m: 2.4, kind: 'cut' }); VX.ring({ x: px, y: py, r1: 1.8, life: 18, col: '200,220,255' }); VX.flash(1); }); } } },
    { id: 'k_raimyaku', n: '返脈・雷', seq: ['open_guard', 'blade_receive', 'downward_finish'], hint: '架起，接住，劈下', clip: 'iai_master', T: 46,
      run(c, t) { if (t === 1) intro(c, '190,210,255', 46); if (t > 1 && t < 14 && t % 3 === 0) VX.bolt({ x0: c.x + c.f * 0.2 * c.hh, y0: c.y - 0.6 * c.hh, x1: c.x + c.f * 1.0 * c.hh, y1: c.y - 1.1 * c.hh, life: 4, w: 2 });
        if (t === 16) { VX.ribbon({ x: c.x, y: c.y, face: c.f, a0: -2.1, a1: 0.95, sq: 1, r: 1.5, w: 0.5, cy: 0.7, sw: 4, life: 18, col: '190,210,255', edge: '255,255,255', shat: 10, ew: 1.8 });
          c.later(3, () => { for (let i = 0; i < 3; i++) { const x = c.x + c.f * (0.8 + i * 0.6) * c.hh, y = c.y + (i - 1) * 0.15 * c.hh; VX.bolt({ x0: x + rnd(-10, 10), y0: y - 5 * c.hh, x1: x, y1: y, life: 14, w: 3, br: 3 }); VX.custom((o, ctx) => { ctx.save(); ctx.fillStyle = 'rgba(30,25,35,' + 0.5 * (1 - o.t / o.life) + ')'; ctx.beginPath(); ctx.ellipse(x, y, 0.4 * c.hh, 0.14 * c.hh, 0, 0, TAU); ctx.fill(); ctx.restore(); }, 60, 'g'); }
            big(c, { shape: 'line', len: 2.4, w: 0.6, m: 3.0, kind: 'cut', col: '190,210,255' }); VX.flash(2); G.SC.shake = 7; }); } } },
    { id: 'k_chidori', n: '千鳥十字', seq: ['low_probe', 'rising_disrupt', 'downward_finish'], hint: '探低，挑高，斬下', clip: 'tsubame_evolved', T: 56,
      run(c, t) { if (t === 1) intro(c, '200,225,255', 56); const [px, py] = ptAhead(c, 1.0);
        if (t === 6) { for (const a of [0.15, -0.15]) VX.cut({ x: px, y: py, z: 0.05, ang: a + (a > 0 ? 0.5 : -0.5), len: 1.6, w: 0.07, col: '255,255,255', glowC: '170,210,255', life: 50 }); big(c, { shape: 'circle', x: px, y: py, r: 1.0, m: 0.8, kind: 'cut', lv: 'heavy', launch: 60 }); }
        if (t === 12) VX.ribbon({ x: c.x, y: c.y, face: c.f, a0: 1.1, a1: -2.0, sq: 1, r: 1.3, w: 0.4, sw: 4, life: 14, col: '190,220,255', edge: '255,255,255' });
        if (t === 18 || t === 23 || t === 28) { VX.ribbon({ x: px, y: py, face: t === 23 ? -c.f : c.f, a0: -2.0, a1: 1.0, sq: 0.7, rot: (t - 23) * 0.06, r: 1.1, w: 0.35, cy: 1.1, sw: 3, life: 12, col: '190,220,255', edge: '255,255,255' }); big(c, { shape: 'circle', x: px, y: py, r: 1.0, m: 0.5, kind: 'cut', lv: 'heavy' }); }
        if (t === 36) { VX.ribbon({ x: px, y: py, face: c.f, a0: -2.0, a1: 0.9, sq: 1, r: 1.4, w: 0.5, cy: 1.0, sw: 3, life: 16, col: '255,255,255', edge: '255,255,255' }); c.later(3, () => { VX.ring({ x: px, y: py, r1: 1.8, life: 18, col: '210,230,255' }); VX.crack({ x: px, y: py, r: 1.2, n: 8, col: '190,215,255' }); big(c, { shape: 'circle', x: px, y: py, r: 1.2, m: 1.0, kind: 'cut' }); VX.flash(1); }); } } }
  ];
  MV2.hiden('katana', D.katana);
})();
} catch (e) { console.error('109_katana 原81打刀段', e); }
/* --- 原 83_skills.js 打刀段 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y); if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = (a, b) => a + Math.random() * (b - a), LV = c => c.a.mvx.lv || 1, BF = G.BUFF;
  const mark = c => { c.a.mvx.hit = 1; };
  const K = { col: '190,220,255', edge: '255,255,255' }, ND = { col: '255,205,130', edge: '255,248,225' }, NG = { col: '150,235,205', edge: '235,255,248' }, YR = { col: '190,215,255', edge: '255,255,255', tip: '255,225,140' };
  const rib = (c, P, o) => c.slash(Object.assign({ r: 1.2, w: 0.3, sq: 0.45, sw: 4, life: 14, a0: -2.2, a1: 0.9, trail: 2.2, shat: 7, lv: 'mid' }, P, o));
  const thr = (c, o) => c.thrust(Object.assign({ len: 1.8, w: 0.22, cy: 0.55, ext: 3, life: 12, col: YR.col, edge: YR.edge, tip: YR.tip, lv: 'mid' }, o));
  const buffFx = (c, col) => { VX.glyph({ x: c.x, y: c.y, r: 0.9, life: 40, col }); VX.glow({ x: c.x, y: c.y, z: 0.6, r: 0.8, col, life: 14 }); for (let i = 0; i < 10; i++) VX.spark({ x: c.x + rnd(-0.5, 0.5) * c.hh, y: c.y, z: 2, n: 1, ang: 1.57, spread: 0.2, spd: rnd(2, 4), g: -0.02, life: 26, col }); };
  function wave(c, len) { const x0 = c.x, y0 = c.y, f = c.f; VX.custom((o, ctx) => { const s = S(y0), k = HH() * s, q = o.t / o.life, a = 1 - q; ctx.save(); ctx.translate(x0, y0 - 0.3 * k); ctx.scale(f, 1); ctx.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 3; j++) { const L = len * k * (0.5 + 0.5 * q) * (1 - j * 0.15), h = (0.35 + 0.1 * j) * k * Math.sin(Math.min(1, q * 2) * 1.57); ctx.strokeStyle = 'rgba(' + (j ? '120,190,255' : '235,250,255') + ',' + a * (0.9 - j * 0.25) + ')'; ctx.lineWidth = (3 - j) * s;
        ctx.beginPath(); ctx.moveTo(0.2 * k, 0.1 * k); ctx.quadraticCurveTo(L * 0.6, -h * 1.4, L, -h * 0.3); ctx.quadraticCurveTo(L * 1.05, h * 0.2, L * 0.85, h * 0.15); ctx.stroke(); }
      ctx.restore(); }, 16, 'o'); for (let i = 0; i < 6; i++) VX.spark({ x: x0 + f * len * c.hh * rnd(0.5, 1), y: y0, z: 0.3 * c.hh, n: 1, ang: 1.3, spread: 0.6, spd: rnd(2, 4), col: '200,235,255', life: 18 }); }
  const U = {};
  /* ================= 打刀（鋼白淡藍） ================= */
  U.katana = {
    iai: { n: '居合斬', kind: 'skill', T: 40, run(c, t) { const lv = LV(c), m = c.a.mvx, D = lv >= 3 ? 4.5 : 3;
        if (t === 1) { m.x0 = c.x; VX.glow({ x: c.x + c.f * 0.15 * c.hh, y: c.y, z: 0.5, r: 0.22, col: '255,255,255', life: 8 }); VX.ring({ x: c.x + c.f * 0.15 * c.hh, y: c.y, z: 0.5, sq: 1, r0: 0.05, r1: 0.4, life: 10, col: '230,240,255', lw: 0.03 }); }
        if (t >= 5 && t < 11) { c.move(D / 6, 0); c.ghost(10); c.inv(8); }
        if (t === 11) { const L = Math.abs(c.x - m.x0) / c.hh + 0.4; VX.thrust({ x: m.x0, y: c.y, face: c.f, len: L, w: 0.05, cy: 0.5, ext: 1, life: 12, col: K.col, edge: K.edge, lines: 0 });
          c.later(3, () => { VX.cut({ x: m.x0 + c.f * L / 2 * c.hh, y: c.y, z: 0.5, ang: 0, len: L, w: 0.07, col: '255,255,255', glowC: '170,210,255', life: 16 }); c.hit({ shape: 'line', x: m.x0, y: c.y, len: L, w: 0.45, m: 2.0, lv: 'heavy', kind: 'cut', cutAng: 0 }); }); }
        if (lv >= 5 && t === 22) { const L = Math.abs(c.x - m.x0) / c.hh; VX.cut({ x: m.x0 + c.f * L / 2 * c.hh, y: c.y, z: 0.6, ang: 0.15, len: L, w: 0.05, col: '255,255,255', glowC: '170,210,255', life: 14 }); c.hit({ shape: 'line', x: c.x, face: -c.f, y: c.y, len: L, w: 0.45, m: 1.0, lv: 'mid', kind: 'cut' }); } } },
    issen: { n: '一閃', kind: 'skill', T: 52, run(c, t) { const lv = LV(c), m = c.a.mvx;
        if (t === 1) VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, q = o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { const a = i * 0.52 + o.t * 0.25, r = (1 - q) * k; ctx.fillStyle = 'rgba(200,225,255,' + (0.3 + 0.6 * q) + ')'; ctx.beginPath(); ctx.arc(H.x + Math.cos(a) * r, H.y - 0.5 * k + Math.sin(a) * r * 0.5, 1.8 * s, 0, TAU); ctx.fill(); } ctx.restore(); }, 18, 'o');
        if (t === 1) VX.dim(36, 0.35); if (t === 18) m.x0 = c.x;
        if (t >= 19 && t < 25) { c.move(0.67, 0); c.ghost(12); c.inv(10); }
        if (t === 27) { const L = Math.abs(c.x - m.x0) / c.hh; VX.thrust({ x: m.x0, y: c.y, face: c.f, len: L, w: 0.04, cy: 0.55, ext: 1, life: 10, col: K.col, edge: K.edge, lines: 0 });
          c.later(6, () => { VX.cut({ x: m.x0 + c.f * L / 2 * c.hh, y: c.y, z: 0.55, ang: -0.04, len: L + 0.6, w: 0.1, col: '255,255,255', glowC: '150,200,255', life: 22 }); VX.flash(1); c.hit({ shape: 'line', x: m.x0, y: c.y, len: L, w: 0.5, m: 2.4, lv: 'heavy', kind: 'cut', crit: lv >= 5, cutAng: 0 }); if (lv >= 3 && H.cd) for (const kk in H.cd) if (/^m:/.test(kk)) H.cd[kk] = 0; }); } } },
    tsubame: { n: '燕返', kind: 'skill', T: 40, run(c, t) { const lv = LV(c);
        if (t === 6) rib(c, K, { a0: -2.1, a1: 0.95, sq: 1, r: 1.25, w: 0.38, m: 1.1, cutAng: -1.2 });
        if (t === 12) rib(c, K, { a0: 1.0, a1: -2.1, sq: 1, r: 1.25, w: 0.38, m: 1.1, cutAng: 1.2 });
        if (lv >= 3 && t === 18) rib(c, K, { a0: -2.4, a1: 1.1, sq: 0.45, r: 1.3, w: 0.32, m: 1.1 });
        if (lv >= 5 && t === 22) { const x0 = c.x, f = c.f; let x = x0 + f * 0.6 * c.hh; const sk = []; VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, px = x0 + f * (0.6 + o.t * 0.28) * k, y = c.y - 0.6 * k; ctx.save(); ctx.translate(px, y); ctx.scale(f, 1); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(210,235,255,' + (1 - o.t / o.life) + ')';
            ctx.beginPath(); ctx.moveTo(14 * s, 0); ctx.quadraticCurveTo(-3 * s, -4 * s, -14 * s, -13 * s); ctx.quadraticCurveTo(-6 * s, -1 * s, -8 * s, 0); ctx.quadraticCurveTo(-6 * s, 1 * s, -14 * s, 13 * s); ctx.quadraticCurveTo(-3 * s, 4 * s, 14 * s, 0); ctx.fill(); ctx.restore(); }, 20, 'o',
            { step: (o, tt) => { const px = x0 + f * (0.6 + tt * 0.28) * c.hh; c.hit({ shape: 'circle', x: px, y: c.y, r: 0.6, m: 0.4, lv: 'light', kind: 'cut', skip: sk }).forEach(e => sk.push(e)); } }); } } },
    special_breath: { n: '一息截隙', kind: 'skill', T: 34, run(c, t) { const lv = LV(c); if (t === 2) { mark(c); buffFx(c, '200,225,255'); VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, a = Math.sin(o.t / o.life * 3.14); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(200,225,255,' + 0.5 * a + ')'; ctx.lineWidth = 2 * s; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(H.x, H.y - 0.55 * k, (0.5 + i * 0.15 + o.t * 0.01) * k, (0.9 + i * 0.1) * k, 0, 0, TAU); ctx.stroke(); } ctx.restore(); }, 32, 'o'); }
        if (t === 16) { const d = G.RPG.d(); d.qi = Math.min(100, d.qi + 30 * (lv >= 3 ? 1.5 : 1)); if (lv >= 5) BF.add('aspd', 15, 300); G.UI.toast('氣 +' + Math.round(30 * (lv >= 3 ? 1.5 : 1))); } } },
    special_home: { n: '半月歸鞘', kind: 'guard', cat: '架', T: 52, run(c, t) { const lv = LV(c); if (t === 1) VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, a = Math.min(1, o.t / 6) * (1 - o.t / o.life); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(210,230,255,' + 0.85 * a + ')'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(H.x + o.f * 0.1 * k, H.y - 0.6 * k, 0.75 * k, o.f > 0 ? -1.3 : Math.PI - 1.3 + 0 , o.f > 0 ? 1.3 : Math.PI + 1.3); ctx.stroke(); ctx.restore(); }, lv >= 3 ? 70 : 50, 'o', { f: c.f }); if (t === 40) mark(c); },
      counter(c, e) { mark(c); VX.spark({ x: c.x + c.f * 0.4 * c.hh, y: c.y, z: 0.6 * c.hh, n: 12, spd: 6, col: '220,235,255' }); rib(c, K, { a0: -2.6, a1: 1.3, r: 1.5, w: 0.5, sq: 0.6, m: 2.2, lv: 'heavy', crit: LV(c) >= 5, sw: 3, arc: 3 }); } },
    special_return: { n: '返脈斷風', kind: 'skill', T: 36, run(c, t) { const lv = LV(c), D = lv >= 3 ? 1.5 : 1.0; if (t === 5) { rib(c, K, { a0: -2.3, a1: 1.1, r: 1.3, w: 0.36, m: 1.4 }); c.a.mvx.p = [c.x, c.y]; } if (t > 8 && t <= 18) c.move(-0.11 * D, 0); if (t === 10) c.ghost(12);
        if (lv >= 5 && t === 30) { const [x, y] = c.a.mvx.p; VX.cut({ x: x + c.f * 0.8 * c.hh, y, z: 0.05, ang: 0.1, len: 1.6, w: 0.06, col: '255,255,255', glowC: '170,210,255', life: 30 }); c.hit({ shape: 'circle', x: x + c.f * 0.8 * c.hh, y, r: 1.0, m: 0.7, lv: 'mid', kind: 'cut' }); } } },
    special_tide: { n: '翻潮織刃', kind: 'skill', T: 46, run(c, t) { const lv = LV(c); [8, 18, 28].forEach((f, i) => { if (t > f - 6 && t <= f) c.move(0.07, 0);
          if (t === f) { thr(c, { len: 1.3 + i * 0.15, w: 0.2, col: '150,210,255', edge: '235,250,255', tip: '255,255,255', m: 0.8, kb: lv >= 3 ? 1.2 : 0.5, lv: i === 2 ? 'heavy' : 'mid' }); wave(c, 1.2 + i * 0.2);
            if (lv >= 5 && i < 2) for (const e of G.E.filter(q => q.st !== 'dead' && Math.hypot(q.x - c.x, (q.y - c.y) * 1.6) < 2.2 * c.hh)) if (!e.bb && !e.boss) e.x += (c.x + c.f * 0.9 * c.hh - e.x) * 0.3; } }); } }
  };
  for (const w in U) MV2.U[w] = Object.assign(MV2.U[w] || {}, U[w]);
})();
} catch (e) { console.error('109_katana 原83打刀段', e); }
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, A = G.ANIM, HH = () => G.HERO_H, S = y => SC.depth(y), TK = 1000 / 60, TAU = 6.2832, rnd = (a, b) => a + Math.random() * (b - a);
  if (!MV2 || !VX) return;
  const K = { col: '70,130,255', edge: '170,205,255' }, MC = '110,165,255';
  /* 動作圖出手幀 → 本招第幾格 */
  const ST = (c, i) => { const a = c.a, r = a.r, ev = r && r.c && r.c.ev; if (!ev || !ev.length) return Math.max(2, Math.round(a.T * 0.45));
    const e = ev[Math.min(i || 0, ev.length - 1)], dur = (r.c && r.c.dur) || Math.max(6, Math.round(A.dur(r) / TK)); return Math.max(2, Math.min(a.T - 3, Math.round(e.at / dur * a.T))); };
  const stop = n => { G.hitstop = Math.max(G.hitstop || 0, n); };
  const ok = (x, y) => SC.walkable(x, y);
  /* ---------- 殘月主題特效 ---------- */
  /* r3.73.0：特效改由 111_katana_fx（G.KF）繪製——實心漸細刀光、柔光貼圖、局部光；不再有描邊線與地面圈 */
  const BL = { deep: '40,95,230', mid: '95,155,255', lite: '170,205,255', core: '235,244,255' }, KF = () => G.KF;
  /* 舊介面保留（110 共用）：arcBlade＝定點刀光，w 為刃厚；life 依舊格數換成掃過時間 */
  function arcBlade(x, y, z, f, r, a0, a1, life, w, rot) { KF().smear({ x, y, cy: z, f, r, sq: 1, rot: rot || 0, a0, a1, w: Math.max(0.2, (w || 0.16) * 1.7), dur: Math.max(3, Math.round((life || 16) * 0.28)), life: life || 16, tier: 1, motes: 6 }); }
  function crescent(x, y, z, f, r, ang, life) { KF().motes(x, y, z, 3 + Math.round(r * 2), { sp: 0.9, life: (life || 14) + 10, rx: 0.2, rz: 0.2 }); }   // 刀光已由 sl 畫出，這裡只補碎光（避免兩道弧疊在一起）
  function dust(x, y, z, n, sp, life) { KF().motes(x, y, z, n, { sp: sp || 1, life: life || 30 }); }
  /* 刀痕：地上一排依序閃過的小光點（不是線） */
  function scar(x, y, z, ang, len) { const n = Math.max(3, Math.round(len * 3)); for (let i = 0; i < n; i++) { const u = i / (n - 1) - 0.5; KF().motes(x + Math.cos(ang) * u * len * HH() * S(y), y + Math.sin(ang) * u * len * HH() * S(y), Math.max(0.05, z * 0.3), 1, { sp: 0.3, up: 0.25, life: 26, stag: i * 1.2 }); } }
  function stance(life) { KF().aura(life); }
  const tag = (e, t, col) => G.NUMS.push({ x: e.x, y: e.y - HH() * S(e.y) * 1.25, v: t, t: 0, col });
  /* 刀幕（立即判定）＋主題 */
  /* r3.738.0：打刀交接元件（打刀刀光完整交接）——招式刀光改用交接圖（o.kt＝元件編號），由 304 照交接表擺放、上色；首次命中的追擊元件 o.kfh＝[[格, 編號, 掛在敵人身上, 反向]] */
  const KTON = () => G.KTSLASH !== false && G.WPN.curId() === 'katana' && !!(G.SLASHFX && G.SLASHFX.ktSpr && G.SLASHFX.hasIm && G.SLASHFX.hasIm('kt_M01'));
  const kts = (id, x, y, f, o) => G.SLASHFX.ktSpr(id, x, y, f, o), ktE = (id, e, f) => { if (e && e.st !== 'dead') kts(id, 0, 0, f, { at: [e.x, e.y - HH() * S(e.y) * 0.55] }); };
  const ktFH = (c, hs, L) => { if (!L || !hs || !hs.length || !KTON()) return; const e = hs[0], f = c.f; for (const [dt, id, onE, rev] of L) { const go = () => { if (!KTON()) return; if (onE) ktE(id, e, f); else kts(id, H.x, H.y, rev ? -f : f); }; if (dt <= 0) go(); else c.later(dt, go); } };
  const sl = (c, o) => { const O = Object.assign({ r: 1.25, w: 0.32, sq: 0.5, sw: 4, life: 13, a0: -2.2, a1: 0.9, trail: 2.3, hf: 0, lv: 'mid' }, o), tier = Math.min(2, (c.a.mvx && c.a.mvx.lv ? 1 : 0) + (O.lv === 'heavy' ? 1 : 0));   // 技／特技＋1、重擊＋1
    if (O.kt && KTON()) kts(O.kt, H.x, H.y, O.ktf || c.f); else KF().smear({ x: H.x, y: H.y, cy: 0.55, f: c.f, r: O.r, sq: O.sq, rot: O.rot || 0, a0: O.a0, a1: O.a1, w: O.w * (1.15 + tier * 0.12), dur: Math.max(3, O.sw), life: O.life + 4, trail: O.trail, tier, lit: 1 });
    c.slash(Object.assign({}, O, { life: 0, shat: 0, m: 0 }));   // 判定另外算（要拿到命中名單給追擊元件）
    const hs = O.m ? (c.hit({ shape: O.shape || 'sector', r: O.hr || (O.r || 1.2) + 0.2, arc: O.arc || 2.2, ang: O.hang0 || 0, m: O.m, lv: O.lv, kind: O.kind || 'cut', kb: O.kb, stun: O.stun, launch: O.launch, def: O.def, ign: O.ign, crit: O.crit, col: O.hcol, len: O.len, w: O.lw, slow: O.slow, hang: O.cutAng }) || []) : [];
    ktFH(c, hs, O.kfh); return hs; };
  const slH = (c, o) => { sl(c, Object.assign({}, o, { m: 0 })); return c.hit({ shape: o.shape || 'sector', r: o.hr || (o.r || 1.2) + 0.2, arc: o.arc || 2.2, m: o.m, lv: o.lv || 'mid', kind: 'cut', stun: o.stun, crit: o.crit }) || []; };   // 刀幕＋判定，回傳命中
  const fx = (c, dx, r, ang, tier) => { const x = c.x + c.f * dx * c.hh; if (KTON()) { dust(x, c.y, 0.55, tier > 1 ? 10 : 5, tier > 1 ? 1.4 : 0.9); return; } crescent(x, c.y, 0.55, c.f, r, ang, tier > 1 ? 22 : 15, tier > 1 ? 0.5 : 0.25); dust(x, c.y, 0.55, tier > 1 ? 10 : 5, tier > 1 ? 1.4 : 0.9); };
  const fin = (c, o) => (c.fin ? Object.assign(o, { crit: true, def: Math.max(o.def || 0, 15) }) : o);   // 起→連→收：收招必暴＋破防
  const near = (c, R) => { let b = null, bd = 1e9; for (const e of G.E) { if (e.st === 'dead' || e.delay > 0) continue; const dx = (e.x - c.x) * c.f, d = Math.hypot(e.x - c.x, (e.y - c.y) * 1.5); if (dx > -0.3 * c.hh && d < R * c.hh && d < bd) { bd = d; b = e; } } return b; };
  function pass(c, x1, y1) { const s = 8; for (let i = 1; i <= s; i++) { const x = H.x + (x1 - H.x) / (s - i + 1), y = H.y + (y1 - H.y) / (s - i + 1); if (ok(x, y)) { H.x = x; H.y = y; } else break; } }   // 穿越（不受敵人阻擋）
  /* 架：期間被打→counter；沒被打→收架補斬 */
  const guardRun = (o) => function (c, t) { if (t === 1) stance(c.a.T - 6); if (t === c.a.T - 6 && !c.a.mvx.ctr) { sl(c, { a0: -2.0, a1: 0.8, r: 1.15, m: 1.0, kt: 'M02' }); fx(c, 0.6, 0.9, 0, 1); } };
  const D = {
    step_cut: { n: '踏步引刃', cat: '起', cd: 24, T: 26, d: '踏步突進斬，拉近距離', run(c, t) { const s = ST(c); if (t >= 1 && t < s) { c.move(1.2 / (s - 1), 0); if (t % 2) c.ghost(10); }
        if (t === s) { sl(c, { a0: -2.0, a1: 0.8, sq: 0.7, rot: -0.35, m: 1.7, kb: 1.0 }); fx(c, 0.7, 1.0, -0.35, 1); } } },
    diagonal_lane: { n: '斜線截路', cat: '起', cd: 30, T: 30, d: '斜向穿過敵人到另一側，路徑上全部斬中（推搖桿上下決定方向）', run(c, t) { const s = ST(c), m = c.a.mvx;
        if (t === 1) { m.p0 = [c.x, c.y]; m.dy = (G.IN.my || 0) > 0.2 ? 1 : (G.IN.my || 0) < -0.2 ? -1 : (c.y > (SC.y0 + SC.y1) / 2 ? -1 : 1); m.sk = []; }
        if (t >= 2 && t <= s) { const k = c.hh; pass(c, H.x + c.f * 2.2 * k / (s - 1), H.y + m.dy * 0.45 * k / (s - 1)); c.ghost(8); for (const e of G.E) if (e.st !== 'dead' && e.delay <= 0 && !m.sk.includes(e) && Math.hypot(e.x - H.x, (e.y - H.y) * 1.5) < 0.85 * k) m.sk.push(e); }
        if (t === s) { for (const e of m.sk) if (e.st !== 'dead') { G.hitN(c.a, () => G.damageOni(e, 1.8 * c.mul, false)); VX.impact && VX.impact(e, 'mid', 'cut'); c.a.mvx.hit = 1; } if (m.sk.length) MV2.onHit && MV2.onHit(c.a); const [x0, y0] = m.p0, L = Math.hypot(H.x - x0, (H.y - y0)), an = Math.atan2(H.y - y0, H.x - x0); scar((x0 + H.x) / 2, (y0 + H.y) / 2, 0.5, an, L / c.hh, 30); dust(H.x, H.y, 0.5, 6, 1); } } },
    low_probe: { n: '低探', cat: '起', cd: 24, T: 24, d: '下段刺，命中敵人緩速 40%', run(c, t) { const s = ST(c);
        if (t === s) { KF().stab({ x: c.x, y: c.y, f: c.f, len: 1.6, w: 0.11, cy: 0.3, dur: 2, life: 12 });
          const hs = c.hit({ shape: 'line', len: 1.75, w: 0.4, m: 1.5, slow: 40, lv: 'light', kind: 'pierce' }); for (const e of hs) { KF().frost(e, 120); tag(e, '緩速', '#9fd0ff'); } dust(c.x + c.f * 1.2 * c.hh, c.y, 0.25, 4, 0.7); } } },
    rising_disrupt: { n: '挑刃散勢', cat: '連', cd: 30, T: 28, d: '由下往上挑，把敵人挑上空中（接「落斬收勢」可把空中的敵人砸回地面）', run(c, t) { const s = ST(c);
        if (t === s) { sl(c, { a0: 1.2, a1: -1.35, sq: 1, r: 1.1, m: 1.9, launch: 50, kt: 'M04' }); dust(c.x + c.f * 0.6 * c.hh, c.y, 0.9, 8, 1.2); } } },
    turning_sweep: { n: '回身分月', cat: '連', cd: 30, T: 32, d: '原地迴身一圈，前後敵人同時斬中', run(c, t) { const s = ST(c);
        if (t === s) { sl(c, { a0: Math.PI, a1: -Math.PI * 1.02, shape: 'circle', hr: 1.45, sw: 7, life: 16, trail: 3.6, m: 2.1 }); crescent(c.x + c.f * 0.6 * c.hh, c.y, 0.5, c.f, 1.1, 0, 16); crescent(c.x - c.f * 0.6 * c.hh, c.y, 0.5, -c.f, 1.1, 0, 16); dust(c.x, c.y, 0.5, 8, 1.3); } } },
    arc_step: { n: '弧步', cat: '連', cd: 30, T: 30, d: '弧線繞到敵人背後再斬，背擊傷害 ×1.3', run(c, t) { const s = ST(c), m = c.a.mvx;
        if (t === 1) { const e = near(c, 2.8); m.e = e; m.p0 = [c.x, c.y]; m.p1 = e ? [e.x + c.f * 0.75 * c.hh, e.y] : [c.x + c.f * 1.5 * c.hh, c.y]; m.side = (G.IN.my || 0) > 0 ? 1 : -1; }
        if (t >= 1 && t < s) { const u = t / (s - 1), [x0, y0] = m.p0, [x1, y1] = m.p1, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + m.side * Math.sin(u * Math.PI) * 0.55 * c.hh; if (ok(x, y)) { H.x = x; H.y = y; } if (t % 2) c.ghost(10); }
        if (t === s) { if (m.e) { H.face = -c.a.face0; c.a.face0 = H.face; } sl(c, { a0: -1.8, a1: 1.0, sq: 0.55, r: 1.2, m: m.e ? 2.5 : 1.9, crit: !!m.e, kt: 'M06', kfh: [[2, 'F02', 1]] }); fx(c, 0.6, 1.0, 0.2, 1); if (m.e) tag(m.e, '背擊', '#ffd76a'); } } },
    return_weave: { n: '返織', cat: '連', cd: 30, T: 30, d: '往返兩斬，第二斬破防 15%', run(c, t) { const s = ST(c);
        if (t === s - 4) { sl(c, { a0: -2.0, a1: 0.9, sq: 0.8, rot: -0.45, m: 1.0, kt: 'A02' }); crescent(c.x + c.f * 0.6 * c.hh, c.y, 0.6, c.f, 0.9, -0.45, 14); }
        if (t === s + 3) { sl(c, { a0: 2.0, a1: -0.9, sq: 0.8, rot: 0.45, m: 1.2, def: 15, cutAng: 0.6, kt: 'A03', kfh: [[1, 'F03', 1]] }); crescent(c.x + c.f * 0.6 * c.hh, c.y, 0.5, c.f, 0.9, 0.45, 14); dust(c.x + c.f * 0.6 * c.hh, c.y, 0.5, 5, 0.9); } } },
    downward_finish: { n: '落斬收勢', cat: '收', cd: 48, T: 38, d: '躍起下劈，擊暈 0.5 秒；空中的敵人額外受一次會心並被砸回地面', run(c, t) { const s = ST(c);
        if (t >= 2 && t < s - 2) c.move(0.5 / (s - 4), 0); if (t === 3) c.ghost(14);
        if (t === s) { sl(c, fin(c, { a0: -2.1, a1: 0.95, sq: 1, r: 1.3, w: 0.42, m: 3.2, lv: 'heavy', stun: 30, kb: 0.6, sw: 4, kt: 'M07' })); const x = c.x + c.f * 0.75 * c.hh; if (KTON()) c.later(2, () => kts('F06', c.x, c.y, c.f));
          for (const e of G.E) if (e.st !== 'dead' && e.lz > 0 && Math.hypot(e.x - x, (e.y - c.y) * 1.5) < 1.7 * c.hh) { G.hitN(c.a, () => G.damageOni(e, 1.4 * c.mul, true)); e.lzv = -14; tag(e, '墜', '#ffd76a'); KF().burst(e.x, e.y, 0.5 * (e.ratio || 1) + e.lz / (HH() * S(e.y)), 2); }   /* r3.174.0：挑飛的後續 */
          crescent(x, c.y, 0.7, c.f, 1.3, 1.25, 22, 0); scar(x, c.y, 0.02, 0.15 * c.f, 1.4, 40); dust(x, c.y, 0.2, 12, 1.4); KF().puff(x, c.y, 1.2); SC.shake = Math.max(SC.shake || 0, 4); stop(5); } } },
    leaving_cut: { n: '離刃', cat: '收', cd: 48, T: 38, d: '斬完立刻後退，0.4 秒後原地月牙爆裂', run(c, t) { const s = ST(c), m = c.a.mvx;
        if (t === s) { sl(c, fin(c, { a0: -2.5, a1: 1.2, r: 1.35, w: 0.36, m: 1.2, sw: 5, arc: 2.8, kt: 'M06', kfh: [[7, 'F04', 1], [13, 'F05', 1]] })); m.p = [c.x + c.f * 0.85 * c.hh, c.y]; crescent(m.p[0], c.y, 0.55, c.f, 0.6, 0, 26, 0); }
        if (t > s && t <= s + 9) c.move(-0.12, 0); if (t === s + 2) c.ghost(12);
        if (t === Math.min(s + 24, c.a.T - 2)) { const [x, y] = m.p; if (KTON()) kts('M08', 0, 0, c.f, { at: [x, y - 0.56 * HH() * S(y)] }); crescent(x, y, 0.5, c.f, 1.4, 0, 20, 0);   /* r3.521.0：s+24 常超過招式總長 → 月牙爆裂沒觸發；改成最晚在收招前 2 格爆 */ crescent(x, y, 0.5, -c.f, 1.4, 0, 20, 0); dust(x, y, 0.5, 14, 1.6); KF().puff(x, y, 1); KF().light(x, y, 1.2, 16, 0.5, 0.5);
          c.hit(fin(c, { shape: 'circle', x, y, r: 1.0, m: 2.0, lv: 'heavy', kind: 'cut' })); stop(4); } } },
    sheathed_retreat: { n: '納刀退', cat: '收', cd: 48, T: 40, d: '一刀後退步收刀：下一擊必暴、氣 +5', run(c, t) { const s = ST(c);
        if (t < s && t <= 10) c.move(-0.07, 0);
        if (t === s) { sl(c, fin(c, { a0: -0.4, a1: 0.3, sq: 0.25, r: 1.6, w: 0.18, m: 2.2, sw: 2, kt: 'A04' })); scar(c.x + c.f * 0.9 * c.hh, c.y, 0.5, 0, 1.5, 22); }
        if (t === c.a.T - 6) { G.BUFF.add('nextCrit', 100, 300); const d = G.RPG.d(); d.qi = Math.min(100, (d.qi || 0) + 5); KF().glint(c.x + c.f * 0.15 * c.hh, c.y, 0.45, 0.3, 12); dust(c.x + c.f * 0.15 * c.hh, c.y, 0.45, 6, 0.6); G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 10, v: '下一擊必暴', t: 0, col: '#ffd76a' }); if (KTON()) kts('F01', c.x, c.y, c.f); } } },
    blade_receive: { n: '交鋒返脈', cat: '架', cd: 36, T: 34, d: '架刀：被打→反擊斬並擊暈；沒被打→收架補斬', run: guardRun({}),
      counter(c, e) { c.a.mvx.ctr = 1; if (KTON()) kts('F08', H.x, H.y, c.f); sl(c, { a0: -2.4, a1: 1.1, r: 1.4, w: 0.45, m: 3.0, lv: 'heavy', stun: 40, sw: 3, kt: 'M09', kfh: [[2, 'F02', 1]] }); fx(c, 0.6, 1.3, 0, 2); tag(e, '返', '#bfe0ff'); stop(8); } },
    /* r3.174.0：原「開架」跟「交鋒返脈」幾乎一樣 → 改成「見切」：前 0.25 秒內被打＝繞到背後必暴一刀＋擊暈；之後才被打＝一般格擋反擊 */
    open_guard: { n: '見切', cat: '架', cd: 36, T: 36, d: '看穿出手：架起後 0.25 秒內被打→瞬間繞到敵人背後，必暴一刀並擊暈 1 秒；太晚才被打→一般反擊；沒被打→收架補斬', run: guardRun({ col: '190,215,255' }),
      counter(c, e) { c.a.mvx.ctr = 1; const perfect = H.t <= 15;
        if (perfect && e && e.st !== 'dead') { c.ghost(14); const bx = e.x + (e.x > H.x ? 1 : -1) * 0.7 * c.hh; if (ok(bx, e.y)) { H.x = bx; H.y = e.y; } H.face = e.x > H.x ? 1 : -1; c.a.face0 = H.face; H.inv = Math.max(H.inv || 0, 20);
          if (KTON()) kts('F08', H.x, H.y, H.face); sl(c, { a0: -2.4, a1: 1.1, r: 1.45, w: 0.46, m: 4.0, lv: 'heavy', crit: true, stun: 60, sw: 3, kt: 'A05' }); fx(c, 0.6, 1.4, 0, 2); KF().glint(H.x, H.y, 0.6, 0.6, 14); tag(e, '見切', '#ffd76a'); G.BUFF.add('nextCrit', 100, 300); SC.shake = Math.max(SC.shake || 0, 5); stop(14); }
        else { if (KTON()) kts('F08', H.x, H.y, c.f); sl(c, { a0: -2.0, a1: 0.9, r: 1.25, m: 1.6, kt: 'M02' }); fx(c, 0.6, 1.0, 0, 1); tag(e, '格擋', '#bfe0ff'); stop(8); } } }
  };
  /* 普攻（r3.74.0）：動作、出手時間、倍率照原本（動作圖事件），只把白色素材刀光換成殘月藍實心刀光＋藍色命中（原本走 03 的素材特效） */
  const NAT = (c, j) => { const e = c.a.ev0 && c.a.ev0[j || 0]; return e ? e.at : 8; }, NDM = (c, j) => { const e = c.a.ev0 && c.a.ev0[j || 0]; return e ? (e.m || 1) : 1; };
  const nsl = (c, o) => c.slash(Object.assign({ hf: 1, sw: 3, life: 12, trail: 2.2, r: 1.2, w: 0.28, sq: 0.55, lv: 'mid', arc: 2.2, hr: 1.35 }, o));
  const NK = [
    { run(c, t) { const f = NAT(c); if (t === f - 2) nsl(c, { a0: -2.2, a1: 0.9, rot: -0.2, m: NDM(c), cutAng: -0.8 }); } },
    { run(c, t) { const f = NAT(c); if (t === f - 2) nsl(c, { a0: 1.1, a1: -2.0, rot: 0.25, sq: 0.5, m: NDM(c), cutAng: 0.8 }); } },
    { run(c, t) { const f = NAT(c); if (t === f - 2) nsl(c, { a0: -2.3, a1: 1.0, sq: 0.75, r: 1.35, w: 0.34, m: NDM(c), lv: 'heavy', kb: 0.6 }); if (t > f - 4 && t < f) c.move(0.03, 0); } },
    /* r3.171.0：第 4 段（迴旋收尾）原本沒改到，還在用舊的白色月牙 → 補上殘月藍大橫斬（有第二下判定就再反手一斬） */
    { run(c, t) { const f = NAT(c), f2 = c.a.ev0 && c.a.ev0[1] ? NAT(c, 1) : -1;
        if (t === f - 2) nsl(c, { a0: -2.5, a1: 1.2, sq: 0.4, r: 1.5, w: 0.4, sw: 4, life: 15, m: NDM(c), lv: 'heavy', kb: 0.5, arc: 2.6, hr: 1.6 });
        if (f2 > 0 && t === f2 - 2) nsl(c, { a0: 1.3, a1: -2.4, sq: 0.45, rot: 0.1, r: 1.55, w: 0.42, sw: 4, life: 15, m: NDM(c, 1), lv: 'heavy', kb: 0.5, arc: 2.6, hr: 1.6 }); } }];
  const regN = () => { if (MV2.N && MV2.N.katana !== NK) MV2.N.katana = NK; };
  function regMv() { MV2.reg('katana', D); const w = G.WPN.BY.katana; if (w) for (const m of w.mv) if (D[m.id]) { m.d = D[m.id].d; if (m.id === 'open_guard') m.n = '見切'; } }
  G.KT = { arcBlade, dust, BL, ST, stop, tag, stance, on: KTON, kts, ktE, ktFH };
  G.KTOWN = a => !!(a && (a._kt ? (a._kt === 2 ? G.KTSLASH !== false : KTON()) : a._ndk && G.KTSLASH !== false));   /* r3.739.0：野太刀這個動作已出過交接外形刀光（304 ndShape 標 a._ndk）→ 同樣不放白色斬擊圖；大車輪／鬼斬車／天斷保留原本 */   /* r3.738.0：這個動作的刀光由交接元件接管（03／207 不放動作圖附帶的白色斬擊圖、命中改屬性命中） */   // 110_katana_hiden 共用
  /* ---------- 技・特技 ---------- */
  const LV = c => c.a.mvx.lv || 1, U = {
    iai: { n: '居合斬', kind: 'skill', T: 40, run(c, t) { const lv = LV(c), s = ST(c), R = lv >= 3 ? 2.2 : 1.8, RV = lv >= 3 ? 1.5 : 1.3;   // R＝判定、RV＝刀光大小
        if (t === 1) KF().charge(c.x + c.f * 0.12 * c.hh, c.y, 0.45, Math.max(4, s - 1), 10);
        if (t === s) { c.slash({ life: 0, shat: 0, a0: -0.55, a1: 0.45, sq: 0.35, r: RV, w: 0.2, sw: 2, hf: 0, shape: 'sector', hr: R, arc: 2.0, m: 2.4, lv: 'heavy', crit: Math.random() < 0.3 + (lv >= 5 ? 0.3 : 0) });
          KF().smear({ x: c.x, y: c.y, cy: 0.5, f: c.f, r: RV, sq: 0.32, rot: -0.08, a0: -1.7, a1: 1.15, w: 0.42, dur: 3, life: 18, tier: 2, trail: 2.4 }); KF().glint(c.x + c.f * 0.15 * c.hh, c.y, 0.5, 0.4, 10);   // 居合：原地水平一閃（壓扁的橫向月牙），拔刀點一閃 dust(c.x + c.f * RV * 0.7 * c.hh, c.y, 0.5, 14, 1.4); SC.shake = Math.max(SC.shake || 0, 4); stop(6);
          if (lv >= 5) c.later(20, () => { KF().smear({ x: H.x, y: c.y, cy: 0.5, f: c.f, r: RV, sq: 0.32, rot: 0.08, a0: 1.15, a1: -1.7, w: 0.36, dur: 3, life: 16, tier: 1 }); c.hit({ shape: 'sector', r: R, arc: 2.0, m: 1.0, lv: 'mid', kind: 'cut' }); }); }
        if (t === c.a.T - 5) KF().glint(c.x + c.f * 0.12 * c.hh, c.y, 0.45, 0.28, 10); } },
    issen: { n: '一閃', kind: 'skill', T: 52, run(c, t) { const lv = LV(c), s = ST(c), m = c.a.mvx;
        if (t === 1) { VX.dim && VX.dim(40, 0.45); KF().charge(c.x + c.f * 0.12 * c.hh, c.y, 0.5, Math.max(6, s - 6), 16); KF().mist(c.x + c.f * 1.2 * c.hh, c.y, 1.4, 50, 0.9); }
        if (t === s - 5) { m.p0 = [c.x, c.y]; m.sk = []; }
        if (t > s - 5 && t <= s) { pass(c, H.x + c.f * 3.2 * c.hh / 5, H.y); c.ghost(12); c.inv(12); for (const e of G.E) if (e.st !== 'dead' && !m.sk.includes(e) && Math.abs(e.x - H.x) < 0.5 * c.hh && Math.abs(e.y - H.y) < 0.45 * c.hh) m.sk.push(e); }
        if (t === s + 1) { const [x0, y0] = m.p0, L = Math.abs(H.x - x0) / c.hh; scar((x0 + H.x) / 2, y0, 0.5, 0, L, 40); }
        if (t === s + 18) { const [x0, y0] = m.p0; KF().light((x0 + H.x) / 2, y0, Math.abs(H.x - x0) / c.hh * 0.6 + 0.8, 24, 0.6, 0.5); stop(10); SC.shake = Math.max(SC.shake || 0, 6);
          for (const e of m.sk) { if (e.st === 'dead') continue; G.hitN(c.a, () => G.damageOni(e, 2.6 * c.mul, true, lv >= 5)); VX.impact && VX.impact(e, 'heavy', 'cut'); crescent(e.x, e.y, 0.6, c.f, 0.9, rnd(-0.5, 0.5), 18); dust(e.x, e.y, 0.6, 8, 1.4); c.a.mvx.hit = 1; }
          if (m.sk.length) MV2.onHit && MV2.onHit(c.a); if (lv >= 3 && H.cd) for (const kk in H.cd) if (/^m:/.test(kk)) H.cd[kk] = 0; } } },
    tsubame: { n: '燕返', kind: 'skill', T: 40, run(c, t) { const lv = LV(c), s = ST(c);
        if (t === s) { sl(c, { a0: 1.2, a1: -1.4, sq: 1, r: 1.15, w: 0.38, m: 1.1, launch: 30, cutAng: -1.2 }); }
        if (t === s + 6) { sl(c, { a0: -2.1, a1: 0.95, sq: 1, r: 1.25, w: 0.38, m: 1.2, stun: 40, kb: 0.4, cutAng: 1.2 }); crescent(c.x + c.f * 0.6 * c.hh, c.y, 0.5, c.f, 1.0, 1.2, 16); dust(c.x + c.f * 0.6 * c.hh, c.y, 0.4, 8, 1.2); stop(4); }
        if (lv >= 3 && t === s + 12) sl(c, { a0: -2.4, a1: 1.1, sq: 0.45, r: 1.3, w: 0.32, m: 1.1 });
        if (lv >= 5 && t === s + 14) { const x0 = c.x, f = c.f, sk = []; VX.custom((o, ctx) => { const s2 = S(H.y), k = HH() * s2, px = x0 + f * (0.6 + o.t * 0.28) * k, y = c.y - 0.6 * k; ctx.save(); ctx.translate(px, y); ctx.scale(f, 1);  ctx.fillStyle = 'rgba(70,130,255,' + 0.9 * (1 - o.t / o.life) + ')';
            ctx.beginPath(); ctx.moveTo(14 * s2, 0); ctx.quadraticCurveTo(-3 * s2, -4 * s2, -14 * s2, -13 * s2); ctx.quadraticCurveTo(-6 * s2, -1 * s2, -8 * s2, 0); ctx.quadraticCurveTo(-6 * s2, 1 * s2, -14 * s2, 13 * s2); ctx.quadraticCurveTo(-3 * s2, 4 * s2, 14 * s2, 0); ctx.fill(); ctx.restore(); }, 20, 'o',
            { step: (o, tt) => { const px = x0 + f * (0.6 + tt * 0.28) * c.hh; c.hit({ shape: 'circle', x: px, y: c.y, r: 0.6, m: 0.4, lv: 'light', kind: 'cut', skip: sk }).forEach(e => sk.push(e)); } }); } } },
    special_breath: { n: '一息截隙', kind: 'skill', T: 34, run(c, t) { const lv = LV(c), s = ST(c);
        if (t === s) { const busy = G.E.filter(e => e.st === 'atk' && !e.atkHit), hs = slH(c, { a0: -0.6, a1: 0.5, sq: 0.35, r: 1.4, w: 0.22, sw: 2, m: 1.0, stun: 40 }), cut = hs.some(e => busy.includes(e));
          const d = G.RPG.d(), q = cut ? 30 : 15; d.qi = Math.min(100, (d.qi || 0) + q * (lv >= 3 ? 1.5 : 1)); scar(c.x + c.f * 0.8 * c.hh, c.y, 0.5, 0, 1.4, 20);
          if (cut) { for (const e of hs) if (busy.includes(e)) { G.hitN(c.a, () => G.damageOni(e, 0.6 * c.mul, true, true)); tag(e, '截', '#ffd76a'); KF().use('holy', () => { KF().burst(e.x, e.y, 0.55 * (e.ratio || 1), 2.4); KF().glint(e.x, e.y, 0.6 * (e.ratio || 1), 0.7, 16); }); } stop(14); SC.shake = Math.max(SC.shake || 0, 4); G.UI.toast('截隙成功　氣大量回復'); dust(c.x + c.f * 0.8 * c.hh, c.y, 0.5, 10, 1.2); }   /* r3.174.0：打斷成功的回饋加強（金色星光、較長定格、提示） */
          G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 10, v: '氣 +' + Math.round(q * (lv >= 3 ? 1.5 : 1)), t: 0, col: '#ffc0d6' }); if (lv >= 5) G.BUFF.add('aspd', 15, 300); } } },
    special_home: { n: '半月歸鞘', kind: 'guard', cat: '架', T: 52, run(c, t) { if (t === 1) stance(c.a.T - 6);
        if (t === c.a.T - 6 && !c.a.mvx.ctr) { sl(c, { a0: -0.5, a1: 0.4, sq: 0.3, r: 1.8, w: 0.2, sw: 2, m: 0.8 }); scar(c.x + c.f * 1.0 * c.hh, c.y, 0.5, 0, 1.6, 22); } },
      counter(c, e) { c.a.mvx.ctr = 1; sl(c, { a0: Math.PI, a1: -Math.PI * 1.02, shape: 'circle', hr: 1.6, sw: 6, life: 16, trail: 4, r: 1.5, w: 0.5, m: 2.2, lv: 'heavy', crit: LV(c) >= 5 });
        crescent(c.x + c.f * 0.6 * c.hh, c.y, 0.5, c.f, 1.4, 0, 22); crescent(c.x - c.f * 0.6 * c.hh, c.y, 0.5, -c.f, 1.4, 0, 22); dust(c.x, c.y, 0.5, 14, 1.6); tag(e, '返', '#bfe0ff'); stop(10); } },
    special_return: { n: '返脈斷風', kind: 'skill', T: 36, run(c, t) { const lv = LV(c), s = ST(c), m = c.a.mvx;
        if (t === s) { sl(c, { a0: -2.3, a1: 1.1, r: 1.3, w: 0.36, m: 1.0 }); crescent(c.x + c.f * 0.6 * c.hh, c.y, 0.55, c.f, 1.0, 0, 14); }
        if (t > s && t <= s + 8) c.move(-0.11 * (lv >= 3 ? 1.4 : 1), 0); if (t === s + 2) c.ghost(12);
        if (t === s + 9) { const x0 = c.x + c.f * 0.6 * c.hh, y = c.y, f = c.f, sk = [], R = 4 + (lv >= 5 ? 2 : 0);   // 斷風：飛行月牙
          VX.custom((o, ctx) => { const s2 = S(y), k = HH() * s2, px = x0 + f * o.t * 0.22 * k, a = Math.min(1, (o.life - o.t) / 6) * Math.min(1, (o.t + 1) / 3); KF().moonShape(ctx, px, y - 0.55 * k, 0.6 * k * (0.7 + 0.3 * Math.min(1, o.t / 4)), f, a, k); }, Math.round(R / 0.22), 'o',
            { step: (o, tt) => { const px = x0 + f * tt * 0.22 * c.hh; if (tt % 3 === 0) dust(px, y, 0.55, 2, 0.6, 18); c.hit({ shape: 'circle', x: px, y, r: 0.6, m: 1.2, lv: 'mid', kind: 'cut', skip: sk }).forEach(e => sk.push(e)); } }); } } },
    special_tide: { n: '翻潮織刃', kind: 'skill', T: 46, run(c, t) { const lv = LV(c), s = ST(c), F = [s, Math.min(c.a.T - 12, s + 9), Math.min(c.a.T - 4, s + 18)];
        F.forEach((f, i) => { if (t > f - 5 && t <= f) c.move(0.09, 0);
          if (t === f) { sl(c, { a0: i % 2 ? 2.0 : -2.0, a1: i % 2 ? -0.9 : 0.9, sq: 0.7, r: 1.2 + i * 0.12, w: 0.34, m: 0.8, lv: i === 2 ? 'heavy' : 'mid', kb: i === 2 ? 0 : 0.3 }); crescent(c.x + c.f * 0.65 * c.hh, c.y, 0.55, c.f, 0.9 + i * 0.15, i % 2 ? 0.4 : -0.4, 14);
            if (i === 2) { const px = c.x + c.f * 1.0 * c.hh; for (const e of G.E) if (e.st !== 'dead' && !e.boss && Math.hypot(e.x - c.x, (e.y - c.y) * 1.6) < 2.4 * c.hh) { e.x += (px - e.x) * 0.45; e.y += (c.y - e.y) * 0.45; } KF().puff(px, c.y, 1); dust(px, c.y, 0.4, 10, 1.2); stop(4); } } }); } }
  };
  function regU() { MV2.U.katana = Object.assign(MV2.U.katana || {}, U);
    const w = G.WPN.BY.katana; for (const s of w.sk) { const N = { iai: '原地瞬間拔刀，前方巨型月牙斬（暴擊率 +30%）', issen: '蓄力後穿過敵人，0.3 秒後路徑上的敵人一起爆開', tsubame: '上挑把敵人挑起，再返刀下斬', special_breath: '快斬打斷：敵人出手中命中→必暴＋氣 30，否則氣 15', special_home: '收刀架勢：被打→迴旋拔刀反擊；沒被打→收架居合', special_return: '後撤斬，並放出往前飛的月牙', special_tide: '三段推進斬，最後把周圍敵人聚攏' }[s.id]; if (N) s.d = N; } }
  /* 其他模組（80／83）在開機前後才註冊打刀 → 開機完成後再覆蓋一次 */
  /* 92_lab 換武器時會把招式還原成它記下的舊版 → 每格檢查，被換掉就放回新版（只比對參照，不重建） */
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0.apply(this, arguments); const MD = MV2.D.katana, MU = MV2.U.katana; if (MD) for (const k in D) if (MD[k] !== D[k]) MD[k] = D[k]; if (MU) for (const k in U) if (MU[k] !== U[k]) MU[k] = U[k]; };
  regMv(); regN(); const bt0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => bt0().then(r => { try { regMv(); regU(); regN(); } catch (e) { console.warn('katana', e); } return r; });
  /* ---------- 身法：閃身／後跳分化＋完美閃避（全武器） ---------- */
  const BOD = G.BODY = { pf: 0 };
  (function hook() { if (!G.heroStep || !G.heroStartAct) return setTimeout(hook, 30); BOD.perfect = () => perfect();   /* r3.260.0：給修練「閃避強化」Lv10 用 */
    const hs0 = G.heroStep; G.heroStep = function () { const a0 = H.act, cd0 = H.cd['m:dodge'] || 0, cb0 = H.cd['m:backstep'] || 0, px = H.x, py = H.y; const r = hs0.apply(this, arguments); const a = H.act;
      if (a && a !== a0 && (a.kind === 'dodge')) { a.ox = px; a.oy = py;   /* 閃避前的位置（完美判定用） */ const by = (H.cd['m:backstep'] || 0) > cb0 ? 'backstep' : (H.cd['m:dodge'] || 0) > cd0 ? 'dodge' : 'other'; a.bd = by; a.t0 = G.t;
        if (by === 'dodge' && a.name === 'backstep' && Math.hypot(G.IN.mx || 0, G.IN.my || 0) < 0.2) { a.dm = 0; a.side = (H.y > (SC.y0 + SC.y1) / 2 ? -1 : 1); H.inv = Math.max(H.inv, 18); }   // 不推搖桿：原地側閃
        else if (by === 'backstep') { a.back = 1; a.land = 1; } }
      if (a && a.back && H.t <= 10) { const x = H.x - H.face * 0.075 * HH() * S(H.y); if (SC.walkable(x, H.y)) H.x = x; }   // 後跳：多退約 0.8 身
      if (a && a.side && H.t <= 9) { const y = H.y + a.side * 0.09 * HH() * S(H.y); if (SC.walkable(H.x, y)) H.y = y; if (H.t === 2) VX.ghost && VX.ghost(12); }
      if (H.hidenRdy && !H.hidenRdy.ext) { H.hidenRdy.ext = 1; H.hidenRdy.end += 24; H.hidenRdy.max = H.hidenRdy.end; }   // 秘傳可按時間：收招後 0.6 秒 → 1 秒
      /* 秘傳判定：架招架滿 10 格、或無傷害輔助招使出 10 格，就算這一招「成立」（不用等被打或補斬；被下一招取消也算） */
      if (a && a.mvx && !a.mvx.hiden && H.t === 10 && !a.mvx.rec && (a.mvx.def.cat === '架' || a.mvx.def.noHit)) { a.mvx.hit = 1; MV2.onHit && MV2.onHit(a); }
      if (a0 && a0.land && a0 !== a && !(G.GROW && G.GROW.F && G.GROW.F.leapHit)) { G.BUFF.add('atk', 20, 60); G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 10, v: '攻 +20%', t: 0, col: '#ffd76a' }); }
      /* 完美閃避：閃身／後跳開始 10 格內，有近戰敵人正好出手 */
      /* r3.720.0：完美閃避改由 G.FOEHIT（真的會打中原位置的那一刻）判定；這裡只做防連按：兩次閃避的保護起點至少隔 24 格 */
      if (a && a !== a0 && a.kind === 'dodge') { if (G.t - (BOD.invT || -99) < 24) H.inv = Math.min(H.inv, 4); else BOD.invT = G.t; }
      return r; };
    /* 秘傳鍵外圈倒數 */
    const ud0 = G.UI.draw; G.UI.draw = function () { ud0.apply(this, arguments); const R = H.hidenRdy, B = G.UI.B; if (!R || !B || !R.max) return; const b = B['c' + (R.k + 1)]; if (!b) return; const ctx = G.ctx, q = Math.max(0, 1 - R.t / R.max);
      ctx.save(); ctx.strokeStyle = 'rgba(255,215,120,.95)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 9, -Math.PI / 2, -Math.PI / 2 + 6.283 * q); ctx.stroke(); ctx.restore(); };
    /* 完美判定：閃避開始後 W 格內，攻擊真的打到原位置（基礎 8 格；閃避強化 Lv5 +2）；差 1～3 格、有見切存量才補判；每次閃避最多一次 */
    G.FOEHIT = function (e, srcX) { const a = H.act; if (!a || a.kind !== 'dodge' || a.pf || H.inv <= 0) return; const F = (G.GROW && G.GROW.F) || {}, W = 8 + (F.dodgeInv60 ? 2 : 0), dt = G.t - (a.t0 || G.t);
      if (dt <= W) { a.pf = 1; perfect(); if (F.dodgeInv60) H.inv += 6; } else if (dt <= W + 3 && G.TRAIN10 && G.TRAIN10.mikiri && G.TRAIN10.mikiri()) { a.pf = 1; perfect(); } };
    function perfect() { BOD.pf++; H._pfT = G.t; H._pfU = 0; const k = HH() * S(H.y); for (const e of G.E) if (e.st !== 'dead' && Math.hypot(e.x - H.x, (e.y - H.y) * 1.5) < 3.5 * k) { e.stun = Math.max(e.stun || 0, 24); e.flash = 4; }
      VX.dim && VX.dim(24, 0.4); VX.ghost && VX.ghost(18); KF().light(H.x, H.y, 1.4, 20, 0.55, 0.6); dust(H.x, H.y, 0.6, 10, 1.2, 30);
      G.NUMS.push({ x: H.x, y: H.y - k - 14, v: '見切', t: 0, col: '#9fd0ff' }); const d = G.RPG.d(), tl = ((d.train || {}).dodge || 0); d.qi = Math.min(100, (d.qi || 0) + 10 + Math.max(0, Math.min(tl, 9) - 5)); G.BUFF.add('atk', 30, 60); G.hitstop = Math.max(G.hitstop || 0, 6); } })();
})();
