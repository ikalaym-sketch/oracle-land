/* ==========================================================================
 * 神諭之地 重製版 — 112_nodachi.js
 * Version : r3.863.0  (2026-12-29)　六武器秘傳／奧義／技的特效與運鏡重做；14 張地圖改成分層（遠近縮放、建築不變形）；神社內殿與收容版同步
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名；秘傳的黑幕、月亮、落日、光柱不再被壓扁或錯位，鏡頭拉遠不再露出黑邊
 * 舊版    : r3.836.0  (2026-12-24)　近戰 48 招重做 31 招（打刀 7、野太刀 7、薙刀 9、槍 8：走位、躍起、翻滾、地裂掀岩、踢擊，每把只留一招反擊）；前一招殘留的火焰、延遲爆裂不再打斷下一招；野太刀火焰跟屬性變色；長虹突貫沿路貫穿的敵人一起炸開；秘傳提示與招式名稱更新
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.739.0  (2026-12-13)　野太刀招式／技能／秘傳／奧義／分支刀光照交接外形（大車輪、鬼斬車、天斷保留原本），出刀時機與屬性畫法照原本；不放白色斬擊圖；斬鐵拿掉白線
 * 舊版    : r3.633.1  (2026-12-10)　天地一刀劍陣改用現有素材：插地劍＝obj_relic_blade、陣圈＝核心圖集符陣 fx_sigil_onmyo（地面層）
 * 變更    : r3.77.0 擊退放大只套收招／技／秘傳／普攻，起手與連接招不放大（修正秘傳「天斷」第 2 段打不到、湊不出來）。
 *           r3.76.0 天地一刀的天裂降到 4.6 身高以內（原本在畫面外）。
 *           r3.75.0 暴力感：刀光掃過 3 格、殘留 26 格、更厚；秘傳／奧義落點加「衝擊格」（背景瞬間壓暗＋鏡頭推近＋重停頓）；擊退 ×1.5 並在地上拖出揚塵碎石；
 *                    打倒敵人時爆碎（火星＋碎石＋揚塵）；奧義天地一刀重做（天裂改發光裂口、巨刃劈落、地面一路裂開），去掉白閃與白色描邊。
 *           r3.74.0 新增。野太刀特效重做（赤金 ember 色盤，用 111_katana_fx 的元件），機制與傷害數值不動。
 *           招式／技：92_lab 原本的刀幕、裂地素材、碎石、衝擊環由 111 統一轉成實心刀光、發光地裂、碎石、火星、揚塵。
 *           另外重做：月輪（白色疊加新月 → 赤金實心月牙，帶火星尾）、蓄勢破守（拿掉紅色斜線，改碎甲＋火星持續掉落）、
 *                     拔刀貫線（拿掉虛線，改地面一排悶燒火星，0.9 秒後整條斬開）、長線（加沿線長劍氣）、開架（刀身光改赤金、格擋火花）。
 *           秘傳 5 招三段演出：
 *             天斷：拔刀上挑 → 跳到最高點時目標上方先亮一道光 → 4 身高的垂直巨刃劈下，地裂＋碎石噴發＋火星柱。
 *             鬼斬車：推進 → 原地 3 圈越轉越快、越轉越大的環形刀光，火星繞身 → 最後一圈往外揚塵炸開。
 *             斷岳：刀插地 → 往前犁出一路地裂（火光沿裂縫推進）→ 劈下，整條裂縫依序爆開、碎石噴起。
 *             霸王・崩：低掃把敵人擊浮 → 推進 → 蓄力（火星往刀上收）→ 巨刃劈落，三圈揚塵震波＋大地裂。
 *             夕陽一文字：側步 → 背景轉夕陽色、地上一排悶燒火星標出斬線 → 一刀橫斷 5 身高，沿線依序爆開。
 * 依賴    : 111_katana_fx（G.KF）、92_lab（野太刀定義、秘傳組合動作 _comp）、109_katana（G.KT.ST 出手格）、110（G.KT.lift 浮空）。
 * ========================================================================== */
'use strict';
/* ===== r3.549 野太刀資料搬入（逐字搬移；原本在 80_mv_blade.js、81_hiden.js、83_skills.js；順序同原本載入順序；各段自帶用到的小工具副本） ===== */
/* --- 原 80_mv_blade.js 野太刀段 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H; if (!MV2 || !VX) return;
  const NC = { col: '255,205,130', edge: '255,248,225' }, KC = { col: '190,220,255', edge: '255,255,255' };
  const nd = (c, o) => c.slash(Object.assign({ r: 1.45, w: 0.48, sq: 0.45, sw: 7, life: 18, col: NC.col, edge: NC.edge, a0: -2.3, a1: 1.0, trail: 2.6, shat: 10, ew: 1.4, arc: 2.4 }, o));
  const crack = (c, dx, r, col) => { const x = c.x + c.f * dx * c.hh; VX.crack({ x, y: c.y, r: r || 1.2, n: 9, col: col || '255,190,110' }); VX.ring({ x, y: c.y, r1: (r || 1.2) * 1.2, life: 16, col: '255,225,170' }); VX.shard({ x, y: c.y, z: 0.05, n: 9, col: '150,130,110' }); VX.smoke({ x, y: c.y, z: 4, n: 5, r: 0.2, life: 34, a: 0.35, col: '160,145,125' }); G.SC.shake = Math.max(G.SC.shake || 0, 5); };
  const mark = c => { c.a.mvx.hit = 1; MV2.onHit(c.a); };
  function delayLine(c, len, n, gap, m, col) { const x0 = c.x, y0 = c.y, f = c.f, k = c.hh;
    VX.custom((o, ctx) => { const a = 1 - o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(' + col + ',' + 0.7 * a + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x0, y0 - 0.5 * k); ctx.lineTo(x0 + f * len * k, y0 - 0.5 * k); ctx.stroke(); ctx.restore(); }, gap * n + 6, 'o');
    for (let i = 0; i < n; i++) c.later(gap * (i + 1), () => { const x = x0 + f * (i + 0.5) / n * len * k; VX.cut({ x, y: y0, z: 0.5, ang: (i % 2 ? 0.7 : -0.7), len: 0.9, w: 0.08, col: '255,255,255', glowC: col, life: 14 }); VX.spark({ x, y: y0, z: 0.5 * k, n: 5, spd: 4, col: '255,240,220' });
      c.hit({ shape: 'circle', x, y: y0, r: len / n * 0.75, m: m / n, lv: i === n - 1 ? 'mid' : 'light', kind: 'cut', skip: [] }); }); }
  /* ---------------- 野太刀 ---------------- */
  MV2.reg('nodachi', {
    advancing_weight: { n: '推進重心', cat: '起', T: 34, cx: 26, run(c, t) { if (t <= 12) { c.move(0.12, 0); H.inv = Math.max(H.inv, 1); } if (t % 4 === 0 && t < 12) c.ghost(14); if (t === 10) { nd(c, { m: 1.4, lv: 'mid' }); VX.smoke({ x: c.x, y: c.y, z: 4, n: 4, r: 0.2, life: 26, a: 0.3, col: '170,150,120' }); } } },
    side_path: { n: '側路', cat: '起', T: 32, cx: 24, run(c, t) { if (t <= 10) c.move(0.03, (G.IN.my || 0.6) * 0.08); if (t === 3) c.ghost(14); if (t === 11) nd(c, { m: 1.2, sq: 0.6, rot: 0.25 }); } },
    dawn_draw: { n: '破曉衝斬', cat: '起', T: 34, cx: 26, run(c, t) { if (t === 2) VX.glow({ x: c.x + c.f * 0.2 * c.hh, y: c.y, z: 0.5, r: 0.3, col: '255,230,170', life: 10 });
        if (t === 11) { VX.thrust({ x: c.x, y: c.y, face: c.f, len: 2.9, w: 0.12, cy: 0.5, ext: 2, life: 14, col: '255,215,150', edge: '255,250,230', lines: 4 }); c.hit({ shape: 'line', len: 2.9, w: 0.4, m: 1.4, lv: 'mid', kind: 'cut', cutAng: 0 }); VX.streak({ x: c.x + c.f * 1.2 * c.hh, y: c.y, face: c.f, len: 1.6, n: 4, life: 8, col: '255,240,210' }); } } },
    dragging_line: { n: '拖線', cat: '連', T: 40, cx: 32, run(c, t) { if (t > 4 && t <= 22) { c.move(0.09, 0); if (t % 2 === 0) VX.spark({ x: c.x + c.f * 0.9 * c.hh, y: c.y, z: 2, n: 2, ang: c.f > 0 ? Math.PI * 0.85 : Math.PI * 0.15, spread: 0.3, spd: 4, col: '255,190,110' });
          if (t % 6 === 0) c.hit({ shape: 'circle', x: c.x + c.f * 0.9 * c.hh, y: c.y, r: 0.6, m: 0.4, lv: 'light', kind: 'cut' }); }
        if (t === 5) VX.custom((o, ctx) => { const s = G.SC.depth(o.y), a = 1 - o.t / o.life; ctx.save(); ctx.strokeStyle = 'rgba(40,28,20,' + 0.6 * a + ')'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(o.x0, o.y); ctx.lineTo(H.x + o.f * 0.9 * G.HERO_H * s, o.y); ctx.stroke(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,170,90,' + 0.5 * a + ')'; ctx.lineWidth = 1.2 * s; ctx.stroke(); ctx.restore(); }, 50, 'g', { x0: c.x + c.f * 0.9 * c.hh, y: c.y, f: c.f });
        if (t === 24) nd(c, { a0: 1.0, a1: -1.6, sq: 0.9, m: 0.9, lv: 'mid' }); } },
    low_ridge: { n: '焰掃', cat: '連', T: 34, cx: 27, run(c, t) { if (t === 9) { nd(c, { a0: -2.6, a1: 1.3, cy: 0.18, sq: 0.35, r: 1.55, m: 1.2, stun: 40, lv: 'mid', arc: 3 }); VX.smoke({ x: c.x + c.f * 0.6 * c.hh, y: c.y, z: 4, n: 5, r: 0.22, life: 28, a: 0.35, col: '170,150,120' }); } } },
    back_turn: { n: '滾輪斬', cat: '連', T: 36, cx: 29, run(c, t) { if (t === 8) nd(c, { a0: Math.PI, a1: -Math.PI * 1.02, shape: 'circle', hr: 1.55, sw: 9, life: 20, trail: 4.2, m: 1.25 }); } },
    retreat_peak: { n: '退峰', cat: '連', T: 34, cx: 27, run(c, t) { if (t > 8 && t <= 18) c.move(-0.09, 0); if (t === 10) c.ghost(14); if (t === 6) nd(c, { a0: 1.1, a1: -2.0, sq: 1, r: 1.35, m: 1.15, launch: 50, lv: 'mid' }); } },
    planted_break: { n: '掀岩', cat: '收', T: 40, cx: 34, run(c, t) { if (t === 1) VX.glow({ x: c.x, y: c.y, z: 0.6, r: 0.5, col: '255,210,140', life: 12 }); if (t === 14) { nd(c, { a0: -2.0, a1: 0.9, sq: 1, r: 1.4, m: 1.5, def: 20, lv: 'heavy' }); c.later(4, () => VX.shard({ x: c.x + c.f * 1.1 * c.hh, y: c.y, z: 0.55, n: 10, col: '210,200,190' })); } } },
    falling_ridge: { n: '落脊', cat: '收', T: 44, cx: 38, run(c, t) { if (t === 3) c.ghost(16); if (t > 3 && t <= 14) c.move(0.06, 0); if (t === 16) { nd(c, { a0: -2.2, a1: 0.95, sq: 1, r: 1.35, w: 0.55, m: 1.6, lv: 'heavy', sw: 5 }); c.later(3, () => crack(c, 1.0, 1.3)); } } },
    sinking_charge: { n: '沉步怒斬', cat: '收', T: 52, cx: 46, run(c, t) { if (t === 1) { VX.glyph({ x: c.x, y: c.y, r: 0.9, life: 26, col: '255,200,120', spin: 0.08 }); VX.custom((o, ctx) => { const s = G.SC.depth(H.y), k = G.HERO_H * s, q = o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < 14; i++) { const a = i * 0.45 + o.t * 0.12, r = (1 - q) * k * 1.1; ctx.fillStyle = 'rgba(255,205,130,' + (0.25 + 0.6 * q) + ')'; ctx.beginPath(); ctx.arc(H.x + Math.cos(a) * r, H.y - 0.55 * k + Math.sin(a) * r * 0.5, 2 * s, 0, 6.283); ctx.fill(); } ctx.restore(); }, 24, 'o'); }
        if (t === 25) { nd(c, { a0: -2.9, a1: 1.5, r: 1.85, w: 0.6, sw: 8, life: 22, trail: 3.4, m: 2.0, lv: 'heavy', arc: 3.0, hr: 1.95, shat: 14 }); c.later(5, () => { G.SC.shake = 6; VX.ring({ x: c.x, y: c.y, r1: 2.0, life: 18, col: '255,220,160' }); }); } } },
    long_line: { n: '長虹突貫', cat: '收', T: 40, cx: 34, run(c, t) { if (t === 10) { nd(c, { a0: -0.5, a1: 0.25, sq: 0.3, r: 2.9, w: 0.2, sw: 3, life: 14, m: 0 }); delayLine(c, 2.9, 4, 3, 1.6, '255,200,130'); } } },
    opening_brace: { n: '鐵山返', cat: '架', T: 36, cx: 30, run(c, t) { if (t === 2) VX.glow({ x: c.x + c.f * 0.3 * c.hh, y: c.y, z: 0.6, r: 0.45, col: '255,225,170', life: 10 }); if (t === 28) mark(c); },
      counter(c, e) { mark(c); VX.spark({ x: c.x + c.f * 0.4 * c.hh, y: c.y, z: 0.6 * c.hh, n: 12, spd: 6, col: '255,220,150' }); nd(c, { m: 1.7, lv: 'heavy', kb: 1.4 }); } }
  });
})();
} catch (e) { console.error('112_nodachi 原80野太刀段', e); }
/* --- 原 81_hiden.js 野太刀段 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y); if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = (a, b) => a + Math.random() * (b - a);
  function intro(c, col, T) { VX.dim(T || 60, 0.5); VX.glow({ x: c.x, y: c.y, z: 0.6, r: 1.0, col, life: 14 }); VX.ring({ x: c.x, y: c.y, r1: 1.4, life: 16, col }); G.SC.shake = 3; }
  const big = (c, o) => c.hit(Object.assign({ lv: 'hiden' }, o));
  const ghostAt = (x, y, face, life, alpha) => { const u = G.WPN.unit && G.WPN.unit(), fr = G.heroFrame && G.heroFrame(); if (u && fr) G.FX.push({ k: 'ghost', u: u.key, fr, x, y, face, s: S(y) * G.WPN.actK(H.act && H.act.name), t: 0, life: life || 16 }); };
  function giantChop(c, x, y, col, r) { VX.ribbon({ x, y, face: c.f, a0: -2.0, a1: 0.9, sq: 1, r: r || 2.2, w: 0.75, cy: (r || 2.2) * 0.6, sw: 4, life: 22, col, edge: '255,255,255', trail: 2.6, shat: 16, ew: 2 });
    c.later(3, () => { VX.beam({ x: x + c.f * 0.6 * c.hh, y, w: 0.35, h: 4, life: 18, col }); VX.crack({ x: x + c.f * 0.6 * c.hh, y, r: 1.8, n: 12, col }); VX.ring({ x: x + c.f * 0.6 * c.hh, y, r1: 2.2, life: 20, col: '255,240,220' }); VX.shard({ x: x + c.f * 0.6 * c.hh, y, z: 0.05, n: 14, col: '150,130,110' }); VX.flash(2); G.SC.shake = 8; }); }
  const D = {};
  /* ---------------- 野太刀 ---------------- */
  const NA = '255,190,110';
  D.nodachi = [
    { id: 'n_tendan', n: '天斷', seq: ['dawn_draw', 'retreat_peak', 'falling_ridge'], hint: '破曉衝斬，退上峰頂，從天落下', clip: 'ultimate_tenchi_basic', T: 60,
      run(c, t) { if (t === 1) { intro(c, NA, 60); VX.beam({ x: c.x + c.f * 1.2 * c.hh, y: c.y, w: 0.06, h: 7, life: 22, col: '255,230,170' }); } if (t === 8) { ghostAt(H.x, H.y, H.face, 18); VX.streak({ x: c.x, y: c.y, ang: -1.57, face: 1, len: 2, n: 6, life: 10, cy: 1 }); }
        if (t === 22) { giantChop(c, c.x, c.y, NA, 2.6); c.later(4, () => { for (let i = 1; i <= 3; i++) VX.crack({ x: c.x + c.f * (0.8 + i * 0.9) * c.hh, y: c.y, r: 1.0, n: 7, col: NA, dir: c.f > 0 ? 0 : Math.PI }); big(c, { shape: 'line', len: 3.8, w: 0.7, m: 3.3, kind: 'cut', col: NA, hang: -1.4 }); }); } } },
    { id: 'n_guruma', n: '鬼斬車', seq: ['advancing_weight', 'back_turn', 'sinking_charge'], hint: '推進，翻滾輪斬，沉步重斬', clip: 'skill_daisharin_master', T: 60,
      run(c, t) { if (t === 1) intro(c, NA, 60); [[6, 1.4], [16, 1.7], [26, 2.05]].forEach(([f, r], i) => { if (t === f) { VX.ribbon({ x: c.x, y: c.y, face: c.f, a0: Math.PI, a1: -Math.PI * 1.02, sq: 0.42, r, w: 0.5 + i * 0.1, sw: 7, life: 16, col: NA, edge: '255,248,225', trail: 4.5, shat: 10, ew: 1.5 }); VX.wind({ x: c.x, y: c.y, r, n: 5, life: 16, col: '255,220,170', face: c.f, spin: 0.4 }); c.later(4, () => big(c, { shape: 'circle', r: r + 0.1, m: 0.8, kind: 'cut', lv: i < 2 ? 'heavy' : 'hiden' })); } });
        if (t === 36) { VX.ring({ x: c.x, y: c.y, r1: 3.0, life: 22, col: '255,220,160', lw: 0.12 }); VX.ring({ x: c.x, y: c.y, r1: 2.4, life: 18, col: '255,250,230' }); big(c, { shape: 'circle', r: 2.8, m: 0.9, kind: 'blunt', kb: 2.5 }); VX.flash(1); } } },
    { id: 'n_dangaku', n: '斷岳', seq: ['planted_break', 'dragging_line', 'falling_ridge'], hint: '掀起岩塊，拖刀，落脊', clip: 'skill_haousan_master', T: 58,
      run(c, t) { if (t === 1) intro(c, NA, 58); if (t === 10) { VX.glow({ x: c.x + c.f * 0.6 * c.hh, y: c.y, z: 0.1, r: 0.8, col: NA, life: 14 }); G.SC.shake = 4; }
        if (t > 12 && t <= 32 && t % 4 === 0) { const i = (t - 12) / 4, x = c.x + c.f * (0.6 + i * 0.75) * c.hh; VX.crack({ x, y: c.y, r: 0.9, n: 6, col: NA, dir: c.f > 0 ? 0 : Math.PI }); VX.glow({ x, y: c.y, z: 0.1, r: 0.5, col: NA, life: 10 }); VX.shard({ x, y: c.y, z: 0.05, n: 4, col: '150,130,110' }); big(c, { shape: 'circle', x, y: c.y, r: 1.05, m: 0.6, kind: 'blunt', lv: 'heavy' }); }
        if (t === 36) { const x = c.x + c.f * 4.3 * c.hh; for (let i = 0; i < 5; i++) VX.beam({ x: x + rnd(-0.5, 0.5) * c.hh, y: c.y + rnd(-0.2, 0.2) * c.hh, w: 0.18, h: rnd(1.2, 2.2), life: 22, col: NA }); VX.ring({ x, y: c.y, r1: 2.0, life: 18, col: '255,220,160' }); big(c, { shape: 'circle', x, y: c.y, r: 1.5, m: 1.5, kind: 'blunt', launch: 50 }); VX.flash(2); G.SC.shake = 8; } } },
    { id: 'n_haou', n: '霸王・崩', seq: ['low_ridge', 'advancing_weight', 'sinking_charge'], hint: '貼地掃火，推進，沉步重斬', clip: 'skill_haousan_master', T: 56,
      run(c, t) { if (t === 1) intro(c, NA, 56); if (t === 5) { VX.ribbon({ x: c.x, y: c.y, face: c.f, a0: -2.6, a1: 1.3, cy: 0.18, sq: 0.35, r: 1.6, w: 0.45, sw: 5, life: 14, col: NA, edge: '255,248,225' }); big(c, { shape: 'sector', r: 1.7, arc: 3, m: 0.8, kind: 'cut', lv: 'heavy', launch: 60 }); VX.shard({ x: c.x + c.f * 0.8 * c.hh, y: c.y, z: 0.05, n: 10, col: '150,130,110' }); }
        if (t > 10 && t <= 20) { c.move(0.12, 0); ghostAt(H.x, H.y, H.face, 12); }
        if (t === 22) VX.ribbon({ x: c.x, y: c.y, face: c.f, a0: -2.0, a1: 0.9, sq: 1, r: 1.6, w: 0.55, cy: 1.0, sw: 4, life: 16, col: NA, edge: '255,248,225', ew: 1.8 });
        if (t === 26) { big(c, { shape: 'circle', x: c.x + c.f * 0.8 * c.hh, y: c.y, r: 1.3, m: 1.4, kind: 'cut' }); [0, 5, 10].forEach((d, i) => c.later(d, () => { VX.ring({ x: c.x + c.f * 0.8 * c.hh, y: c.y, r1: 1.4 + i * 0.6, life: 16, col: '255,220,160', lw: 0.1 }); if (i === 2) { big(c, { shape: 'circle', x: c.x + c.f * 0.8 * c.hh, y: c.y, r: 2.4, m: 0.8, kind: 'blunt', kb: 2 }); } })); VX.crack({ x: c.x + c.f * 0.8 * c.hh, y: c.y, r: 1.6, n: 11, col: NA }); VX.flash(2); G.SC.shake = 8; } } },
    { id: 'n_yuuhi', n: '夕陽一文字', seq: ['side_path', 'long_line', 'dawn_draw'], hint: '側行，長虹突貫，破曉衝斬', clip: 'skill_zantetsu_master', T: 56,
      run(c, t) { if (t === 1) { intro(c, '255,150,80', 56); VX.custom((o, ctx) => { const a = Math.sin(Math.min(1, o.t / o.life) * 3.14) * 0.35; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const g = ctx.createLinearGradient(0, 0, 0, ctx.canvas.height); g.addColorStop(0, 'rgba(255,120,40,' + a + ')'); g.addColorStop(1, 'rgba(120,30,40,' + a * 0.8 + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); }, 56, 'g'); }
        if (t === 18) { VX.thrust({ x: c.x - c.f * 1.5 * c.hh, y: c.y, face: c.f, len: 10, w: 0.08, cy: 0.5, ext: 3, life: 26, col: '255,170,90', edge: '255,250,235', lines: 0 }); c.later(4, () => { for (let i = 0; i < 6; i++) c.later(i * 2, () => { const x = c.x + c.f * (0.6 + i * 1.3) * c.hh; VX.cut({ x, y: c.y, z: 0.5, ang: 0, len: 1.4, w: 0.1, col: '255,255,255', glowC: '255,150,80', life: 22 }); VX.spark({ x, y: c.y, z: 0.5 * c.hh, n: 6, spd: 5, col: '255,200,140' }); });
            big(c, { shape: 'line', back: 1.5, len: 8, w: 0.6, m: 3.0, kind: 'cut', col: '255,150,80', hang: 0 }); VX.flash(1); }); } } }
  ];
  MV2.hiden('nodachi', D.nodachi);
})();
} catch (e) { console.error('112_nodachi 原81野太刀段', e); }
/* --- 原 83_skills.js 野太刀段 --- */
try {
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y); if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = (a, b) => a + Math.random() * (b - a), LV = c => c.a.mvx.lv || 1, BF = G.BUFF;
  const K = { col: '190,220,255', edge: '255,255,255' }, ND = { col: '255,205,130', edge: '255,248,225' }, NG = { col: '150,235,205', edge: '235,255,248' }, YR = { col: '190,215,255', edge: '255,255,255', tip: '255,225,140' };
  const rib = (c, P, o) => c.slash(Object.assign({ r: 1.2, w: 0.3, sq: 0.45, sw: 4, life: 14, a0: -2.2, a1: 0.9, trail: 2.2, shat: 7, lv: 'mid' }, P, o));
  const spin = (c, P, o) => rib(c, P, Object.assign({ a0: -Math.PI, a1: Math.PI * 1.03, sw: 7, life: 16, trail: 4.2, shape: 'circle', hr: (o.r || 1.3) + 0.15 }, o));
  const crack = (c, x, r, col) => { VX.crack({ x, y: c.y, r, n: 9, col }); VX.ring({ x, y: c.y, r1: r * 1.2, life: 16, col: '255,230,180' }); VX.shard({ x, y: c.y, z: 0.05, n: 9, col: '150,130,110' }); VX.smoke({ x, y: c.y, z: 4, n: 4, r: 0.2, life: 32, a: 0.35, col: '160,145,125' }); G.SC.shake = Math.max(G.SC.shake || 0, 5); };
  const field = (c, x, y, r, life, m, col, kind) => { const fire = /^255,1[0-4][0-9],/.test(col) && VX.burn2 && VX.frames2('fx_burn'); if (fire) VX.burn2({ x, y, r: r * 1.1, life });   // r3.37.0：火系場地改用燃燒地面素材
    return VX.custom((o, ctx) => { if (fire) return; const s = S(y), k = HH() * s, a = Math.min(1, o.t / 8) * Math.min(1, (o.life - o.t) / 20); ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 10; j++) { const an = j * 0.628 + o.t * 0.04, rr = r * k * (0.3 + 0.7 * ((j * 37) % 10) / 10), px = x + Math.cos(an) * rr, py = y + Math.sin(an) * rr * 0.38, h = (0.18 + 0.1 * Math.sin(o.t * 0.4 + j)) * k;
        const g = ctx.createLinearGradient(px, py, px, py - h); g.addColorStop(0, 'rgba(' + col + ',' + 0.8 * a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, py - h / 2, 0.07 * k, h / 2, 0, 0, TAU); ctx.fill(); } ctx.restore(); }, life, 'g',
    { step: (o, t) => { if (t % 30 === 15) c.hit({ shape: 'circle', x, y, r, m, lv: 'light', kind: kind || 'blunt', col }); } }); };
  function crescent(c, dy, ret) { const x0 = c.x, y0 = c.y + dy * c.hh, f = c.f, k = c.hh, sk = [], R = 7 * k; let back = false;
    VX.custom((o, ctx) => { const s = S(y0), kk = HH() * s, u = o.t / 22, d = ret ? (u <= 1 ? u : 2 - u) : u, px = x0 + f * Math.max(0.3, d) * R, a = Math.min(1, (o.life - o.t) / 6); ctx.save(); ctx.translate(px, y0 - 0.6 * kk); ctx.scale(f, 1); ctx.globalCompositeOperation = 'lighter';
      for (const [r, col, al] of [[0.75, '255,190,110', 0.3], [0.6, '255,215,150', 0.7], [0.5, '255,250,230', 1]]) { ctx.fillStyle = 'rgba(' + col + ',' + al * a + ')'; ctx.beginPath(); ctx.arc(0, 0, r * kk, -1.2, 1.2); ctx.arc(-0.25 * kk, 0, r * kk * 0.9, 1.15, -1.15, true); ctx.closePath(); ctx.fill(); } ctx.restore(); }, ret ? 44 : 22, 'o',
      { step: (o, tt) => { const u = tt / 22, d = ret ? (u <= 1 ? u : 2 - u) : u, px = x0 + f * Math.max(0.3, d) * R; if (ret && u > 1 && !back) { back = true; sk.length = 0; } c.hit({ shape: 'circle', x: px, y: y0, r: 0.75, m: 1.6, lv: 'mid', kind: 'cut', skip: sk }).forEach(e => sk.push(e)); if (tt % 2 === 0) VX.spark({ x: px, y: y0, z: 0.6 * k, n: 1, spd: 1, g: 0.03, col: '255,220,160', life: 12 }); } }); }
  const U = {};
  /* ================= 野太刀（琥珀） ================= */
  const nd = (c, o) => rib(c, ND, Object.assign({ r: 1.45, w: 0.48, sw: 7, life: 18, trail: 2.6, shat: 10, ew: 1.4, arc: 2.4 }, o));
  U.nodachi = {
    skill_daisharin: { n: '大車輪', kind: 'skill', T: 64, run(c, t) { const lv = LV(c), n = 4 + (lv >= 3 ? 2 : 0), gap = 8; for (let i = 0; i < n; i++) if (t === 4 + i * gap) { spin(c, ND, { r: 1.4, w: 0.45 + i * 0.02, m: 0.9, lv: i === n - 1 ? 'heavy' : 'mid', sw: 7, life: 14 }); VX.wind({ x: c.x, y: c.y, r: 1.4, n: 4, life: 14, col: '255,220,170', face: c.f, spin: 0.45 }); c.move(0.05, 0); }
        if (lv >= 5 && t === 6 + n * gap) { VX.ring({ x: c.x, y: c.y, r1: 2.4, life: 18, col: '255,225,160', lw: 0.12 }); c.hit({ shape: 'circle', r: 2.4, m: 0.8, lv: 'heavy', kind: 'blunt', kb: 2 }); G.SC.shake = 5; } } },
    skill_getsurin: { n: '月輪', kind: 'skill', T: 34, run(c, t) { const lv = LV(c); if (t === 8) { crescent(c, 0, lv >= 5); if (lv >= 3) c.later(6, () => crescent(c, 0.35, false)); nd(c, { a0: -2.0, a1: 0.9, sq: 0.8, rot: -0.3, m: 0 }); } } },
    skill_haousan: { n: '霸王斬', kind: 'skill', T: 64, run(c, t) { const lv = LV(c); if (t === 1) { VX.glyph({ x: c.x, y: c.y, r: 1.0, life: 32, col: '255,200,120', spin: 0.09 }); if (lv >= 3) c.inv(30); }
        if (t > 1 && t < 30 && t % 4 === 0) VX.spark({ x: c.x + rnd(-0.5, 0.5) * c.hh, y: c.y, z: 2, n: 1, ang: 1.57, spread: 0.2, spd: 3, g: -0.02, col: '255,210,140', life: 20 });
        if (t > 30 && t <= 40) { c.move(0.15, 0); c.ghost(14); } if (t === 40) nd(c, { a0: -2.2, a1: 0.95, sq: 1, r: 1.5, w: 0.62, sw: 4, m: 0 });
        if (t === 43) { const x = c.x + c.f * 0.9 * c.hh; crack(c, x, 1.4, '255,190,110'); VX.beam({ x, y: c.y, w: 0.3, h: 2.5, life: 14, col: '255,210,140' }); c.hit({ shape: 'circle', x, y: c.y, r: 1.15, m: 2.4, lv: 'heavy', kind: 'blunt', kb: 1.5 }); if (lv >= 5) field(c, x, c.y, 1.1, 120, 0.3, '255,140,60', 'shot'); } } },
    skill_zantetsu: { n: '斬鐵', kind: 'skill', T: 40, run(c, t) { const lv = LV(c); if (t === 3) VX.dim(20, 0.3);
        if (t === 10) { VX.thrust({ x: c.x - c.f * 0.4 * c.hh, y: c.y, face: c.f, len: 2.4, w: 0.03, cy: 0.55, ext: 1, life: 10, col: '255,240,210', edge: '255,255,255', lines: 0 }); c.ghost(10); }
        if (t === 16) { const x = c.x + c.f * 0.9 * c.hh; for (const a of [0, -0.9]) VX.cut({ x, y: c.y, z: 0.55, ang: a, len: 1.7, w: 0.08, col: '255,255,255', glowC: '255,200,130', life: 24 }); VX.shard({ x, y: c.y, z: 0.55, n: 10, col: '230,230,240' });
          c.hit({ shape: 'sector', r: 1.6, arc: 2, m: 2.6, lv: 'heavy', kind: 'cut', ign: lv >= 3 ? 80 : 50, cutAng: 0 }); VX.flash(1); } } },
    special_backline: { n: '轉背截路', kind: 'skill', T: 34, run(c, t) { const lv = LV(c); if (t === 4) { H.face = -H.face; c.a.face0 = H.face; } if (t === 8) { nd(c, { a0: -2.4, a1: 1.1, r: 1.4, w: 0.45, m: 1.6, stun: lv >= 5 ? 60 : 0 }); if (lv >= 3) BF.add('dr', 20, 120); } } },
    special_break: { n: '蓄勢破守', kind: 'skill', T: 42, run(c, t) { const lv = LV(c); if (t === 1) VX.glow({ x: c.x, y: c.y, z: 0.7, r: 0.6, col: '255,210,140', life: 14 }); if (t === 14) { nd(c, { a0: -2.0, a1: 0.9, sq: 1, r: 1.4, m: 1.8, def: lv >= 3 ? 30 : 20, lv: 'heavy' });
          c.later(4, () => { const x = c.x + c.f * 1.0 * c.hh; VX.shard({ x, y: c.y, z: 0.6, n: 12, col: '200,205,220' }); VX.custom((o, ctx) => { const s = S(c.y), k = HH() * s, q = o.t / o.life; ctx.save(); ctx.translate(x, c.y - 0.7 * k); ctx.globalAlpha = 1 - q; ctx.strokeStyle = '#dfe6f2'; ctx.lineWidth = 2 * s; for (const sg of [-1, 1]) { ctx.save(); ctx.translate(sg * q * 0.3 * k, q * 0.2 * k); ctx.rotate(sg * q * 0.5); ctx.beginPath(); ctx.moveTo(0, -0.25 * k); ctx.lineTo(sg * 0.18 * k, -0.15 * k); ctx.lineTo(sg * 0.15 * k, 0.15 * k); ctx.lineTo(0, 0.28 * k); ctx.stroke(); ctx.restore(); } ctx.restore(); }, 20, 'o'); }); } } },
    special_drawline: { n: '拔刀貫線', kind: 'skill', T: 40, run(c, t) { const lv = LV(c), D = lv >= 3 ? 4.5 : 3; if (t === 8) { const x0 = c.x, y0 = c.y, f = c.f, k = c.hh;
          VX.custom((o, ctx) => { const a = Math.min(1, o.t / 4); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,215,150,' + 0.8 * a + ')'; ctx.lineWidth = 1.5 + (o.t > 24 ? 3 : 0); ctx.setLineDash([8, 5]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + f * D * k, y0); ctx.stroke(); ctx.restore(); }, 30, 'g');
          const go = () => { for (let i = 0; i < 4; i++) { const x = x0 + f * (i + 0.5) / 4 * D * k; VX.cut({ x, y: y0, z: 0.4, ang: i % 2 ? 0.8 : -0.8, len: 1.0, w: 0.08, col: '255,255,255', glowC: '255,200,130', life: 16 }); } VX.ribbon({ x: x0, y: y0, face: f, a0: -0.3, a1: 0.15, sq: 0.25, r: D, w: 0.15, sw: 3, life: 12, col: ND.col, edge: ND.edge, cy: 0.4 }); c.hit({ shape: 'line', x: x0, y: y0, len: D, w: 0.45, m: 1.6, lv: 'heavy', kind: 'cut' }); };
          c.later(30, go); if (lv >= 5) c.later(46, go); } } },
    special_leave: { n: '長刃離陣', kind: 'skill', T: 38, run(c, t) { const lv = LV(c), D = lv >= 3 ? 1.5 : 1.0; if (t === 6) { nd(c, { a0: -2.4, a1: 1.2, r: 1.5, w: 0.45, m: 1.4 }); c.a.mvx.p = [c.x, c.y]; } if (t > 9 && t <= 21) c.move(-0.12 * D, 0); if (t % 3 === 0 && t > 9 && t < 21) c.ghost(14);
        if (lv >= 5 && t === 24) { const [x, y] = c.a.mvx.p; VX.ring({ x, y, r1: 1.4, life: 16, col: '255,220,160', lw: 0.1 }); c.hit({ shape: 'circle', x, y, r: 1.2, m: 0.8, lv: 'heavy', kind: 'blunt', kb: 1.5 }); } } },
    ultimate_tenchi: { n: '天地一刀', kind: 'ult', T: 96, run(c, t) { const lv = LV(c), k = c.hh, x = c.x + c.f * 1.6 * k;
        if (t === 1) { MV2.intro(c, '255,200,120', 90); c.a.mvx.x = x; } const X = c.a.mvx.x;
        if (t === 6) { MV2.ghostAt(H.x, H.y, H.face, 20); VX.streak({ x: c.x, y: c.y, ang: -1.57, face: 1, len: 2.5, n: 8, life: 12, cy: 1.2, col: '255,240,210' }); }
        if (t === 14) VX.custom((o, ctx) => { const s = S(c.y), kk = HH() * s, a = Math.sin(Math.min(1, o.t / o.life) * 3.14); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,240,200,' + a + ')'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(X - 0.3 * kk, c.y - 7 * kk); for (let i = 1; i < 8; i++) ctx.lineTo(X + (i % 2 ? 0.25 : -0.25) * kk, c.y - (7 - i * 0.5) * kk); ctx.stroke(); ctx.restore(); }, 26, 'o');   // 天裂
        if (t === 30) { VX.ribbon({ x: X - c.f * 0.6 * k, y: c.y, face: c.f, a0: -1.8, a1: 0.7, sq: 1, r: 3.2, w: 0.9, cy: 2.6, sw: 4, life: 24, col: '255,205,130', edge: '255,255,255', trail: 2.4, shat: 18, ew: 2.4 }); }
        if (t === 34) { VX.beam({ x: X, y: c.y, w: 0.5, h: 7, life: 22, col: '255,210,140' }); crack(c, X, 2.0, '255,190,110'); VX.flash(2); G.SC.shake = 9; c.hit({ shape: 'circle', x: X, y: c.y, r: lv >= 3 ? 2.34 : 1.8, m: 1.6, lv: 'hiden', kind: 'cut', cutAng: -1.4 }); }
        if (t === 46) { VX.ribbon({ x: X - c.f * 3 * k, y: c.y, face: c.f, a0: -0.25, a1: 0.25, sq: 0.25, r: 6, w: 0.3, cy: 0.3, sw: 3, life: 18, col: '255,205,130', edge: '255,255,255' }); for (let i = 0; i < 6; i++) VX.crack({ x: X + (i - 3) * 0.9 * k, y: c.y, r: 0.8, n: 5, col: '255,190,110', dir: 0 }); c.hit({ shape: 'line', x: X - c.f * 3 * k * (lv >= 3 ? 1.3 : 1), y: c.y, len: lv >= 3 ? 7.8 : 6, w: lv >= 3 ? 0.78 : 0.6, m: 1.4, lv: 'hiden', kind: 'cut', cutAng: 0 }); VX.flash(1); G.SC.shake = 7;
          if (lv >= 5) { BF.add('crit', 20, 300); if (G.NDSF) G.NDSF(c, X); } } } }
  };
  for (const w in U) MV2.U[w] = Object.assign(MV2.U[w] || {}, U[w]);
})();
} catch (e) { console.error('112_nodachi 原83野太刀段', e); }
(function () {
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y), TAU = 6.2832, rnd = (a, b) => a + Math.random() * (b - a);
  if (!MV2 || !VX) return;
  const KF = () => G.KF, E = fn => G.KF.use('ember', fn), NC = '255,185,100';
  const ST = c => (G.KT && G.KT.ST ? G.KT.ST(c) : Math.round(c.a.T * 0.5)), LV = c => c.a.mvx.lv || 1, stop = n => { G.hitstop = Math.max(G.hitstop || 0, n); }, shake = n => { SC.shake = Math.max(SC.shake || 0, n); };
  /* r3.182.0：出刀前半拍，刀的起點先亮一下並留一小段拖光（重量感） */
  const pre = (c, o) => E(() => { const k = c.hh, a = o.a0 === undefined ? -2.2 : o.a0, r = (o.r || 1.45) * k, x = (o.x === undefined ? c.x : o.x) + Math.cos(a) * r * c.f, z = (o.cy === undefined ? 0.55 : o.cy) - Math.sin(a) * (o.r || 1.45) * (o.sq === undefined ? 0.6 : o.sq); KF().glint(x, c.y, Math.max(0.1, z), 0.3, 6); KF().embers(x, c.y, Math.max(0.1, z), 2, { up: 0.3, sp: 0.3, life: 12 }); });
  const sm = (c, o) => { pre(c, o || {}); return sm0(c, o); };
  const sm0 = (c, o) => E(() => KF().smear(Object.assign({ x: c.x, y: c.y, f: c.f, cy: 0.55, r: 1.45, sq: 0.6, rot: 0, a0: -2.2, a1: 0.95, w: 0.65, dur: 3, life: 26, tier: 1 }, o)));   // 慢－快－慢：掃過 3 格、殘留久
  const smash = (x, y, pw) => { VX.dim(5, 0.55); if (G.CAM && G.CAM.vis) G.CAM.vis *= 1 - 0.03 * pw; shake(6 + pw * 2); stop(6 + pw * 3); };   // 衝擊格：背景瞬間壓暗、鏡頭推近、重停頓
  const hit = (c, o) => c.hit(Object.assign({ shape: 'sector', r: 1.5, arc: 2.4, m: 1.0, lv: 'mid', kind: 'cut', col: NC }, o)) || [];
  const lift = (e, h) => G.KT && G.KT.lift && G.KT.lift(e, h);
  const alive = e => e && e.st !== 'dead' && G.E.includes(e);
  /* 地面一排悶燒火星（標出即將斬開的線）：x0 起往 f 方向 L 身高 */
  function fuse(x0, y, f, L, life) { const k = HH() * S(y); E(() => { for (let i = 0; i < Math.round(L * 2.5); i++) KF().embers(x0 + f * (0.4 + i * 0.4) * k, y, 0.05, 1, { up: 0.5, sp: 0.15, life: 26, stag: i * 1.5 }); KF().add(life, 'g', (ctx, u) => { const a = Math.min(1, u / 8) * Math.min(1, (life - u) / 6);
      ctx.globalCompositeOperation = 'screen'; for (let i = 0; i < L * 3; i++) KF().spr(ctx, KF().PAL.ember.T.gd, x0 + f * (0.4 + i / 3) * k, y, k * 0.45, k * 0.14, 0.35 * a * (0.7 + 0.3 * Math.sin(u * 0.3 + i))); }); }); }
  /* ---------- 招式補強 ---------- */
  const DM = {
    long_line: { run(c, t) { const R = ST(c); if (t !== R) return; sm(c, { a0: -1.2, a1: 0.75, sq: 0.2, cy: 0.5, r: 2.6, w: 0.32, dur: 4, trail: 1.8 }); E(() => { KF().qi({ x: c.x + c.f * 2.2 * c.hh, y: c.y, z: 0.5, ang: 0, len: 4.6, w: 0.08, dur: 3, life: 18, motes: 6 }); KF().scar && KF().scar(c.x + c.f * 2.2 * c.hh, c.y, c.f, 2); }); shake(5);   /* r3.194.0：收招的份量——一道 4.6 身高長的焰色斬線＋地面刀痕 */ const x0 = c.x, y = c.y, f = c.f, k = c.hh;   // 遠距直斬：壓得很扁的長月牙
        c.later(18, () => { for (let i = 0; i < 4; i++) c.later(i * 2, () => E(() => { const x = x0 + f * (0.8 + i * 0.6) * k; KF().qi({ x, y, z: 0.35, ang: rnd(-0.4, 0.4), len: 0.9, w: 0.07, dur: 2, life: 12, motes: 2 }); KF().embers(x, y, 0.2, 3); }));
          c.hit({ shape: 'line', x: x0, y, len: 3.2, w: 0.4, m: 1.6, lv: 'heavy', kind: 'cut', col: NC }); }); } },
    opening_brace: { run(c, t) { if (t === 2) E(() => { KF().aura(28); KF().glint(c.x + c.f * 0.5 * c.hh, c.y, 0.9, 0.5, 14); KF().embers(c.x, c.y, 0.3, 6, { sp: 0.5, up: 1.2, life: 30 }); KF().light(c.x, c.y, 1.1, 28, 0.4, 0.5); });   /* r3.194.0：開架補刀身寒光與升起的火星 */ if (t === 28) c.a.mvx.hit = 1; },
      counter(c) { c.a.mvx.hit = 1; E(() => { KF().burst(c.x + c.f * 0.35 * c.hh, c.y, 0.65, 1.5, c.f > 0 ? 0.3 : Math.PI - 0.3); KF().embers(c.x + c.f * 0.35 * c.hh, c.y, 0.6, 6); }); sm(c, { a0: -2.0, a1: 0.9, r: 1.5, w: 0.6 }); hit(c, { m: 1.7, lv: 'heavy', kb: 1.4 }); } }
  };
  /* ---------- 技・特技 ---------- */
  function flyMoon(c, dy, ret, m) { const x0 = c.x, y0 = c.y + dy * c.hh, f = c.f, k = c.hh, sk = [], R = 7 * k, L = ret ? 44 : 22; let back = false;
    VX.custom((o, ctx) => { const kk = HH() * S(y0), u = o.t / 22, d = ret ? (u <= 1 ? u : 2 - u) : u, px = x0 + f * Math.max(0.3, d) * R, a = Math.min(1, (o.life - o.t) / 6) * Math.min(1, (o.t + 1) / 3);
        E(() => KF().moonShape(ctx, px, y0 - 0.6 * kk, 0.62 * kk, back ? -f : f, a, kk)); }, L, 'o',
      { step: (o, tt) => { const u = tt / 22, d = ret ? (u <= 1 ? u : 2 - u) : u, px = x0 + f * Math.max(0.3, d) * R; if (ret && u > 1 && !back) { back = true; sk.length = 0; }
          c.hit({ shape: 'circle', x: px, y: y0, r: 0.75, m: m || 1.6, lv: 'mid', kind: 'cut', skip: sk, col: NC }).forEach(e => sk.push(e)); if (tt % 2 === 0) E(() => KF().embers(px - f * 0.3 * k, y0, 0.6, 1, { up: 0.6, sp: 0.3, life: 20 })); } }); }
  const DU = {
    skill_getsurin: { run(c, t) { const lv = LV(c); if (t === 8) { flyMoon(c, 0, lv >= 5); if (lv >= 3) c.later(6, () => flyMoon(c, 0.35, false)); sm(c, { a0: -2.0, a1: 0.9, sq: 0.8, rot: -0.3, r: 1.4, w: 0.5 }); } } },
    special_break: { run(c, t) { const lv = LV(c), F = ST(c); if (t !== F) return; sm(c, { a0: -2.1, a1: 0.95, sq: 1, rot: 0.15, r: 1.5, w: 0.6, tier: 2 }); const T2 = lv >= 5 ? 360 : 180, hs = hit(c, { m: 1.8, def: lv >= 3 ? 30 : 20, lv: 'heavy' });
        hs.forEach(e => { e.db = e.db || {}; e.db.defT = T2; E(() => { KF().rocks(e.x, e.y, 7, 1); KF().embers(e.x, e.y, (e.ratio || 1) * 0.6, 6); });
          VX.custom((o, ctx) => { if (!alive(e) || !(e.db && e.db.defT > 0)) { o.t = o.life; return; } const s = S(e.y), y = e.y - (e.ratio || 1) * 1.2 * HH() * s; VX.draw2 && VX.draw2(ctx, 'fx_ico_guard', 0, e.x, y, 0.35, { a: 0.9 }); }, T2, 'o',
            { step: (o, tt) => { if (tt % 24 === 0 && alive(e)) E(() => KF().embers(e.x, e.y, (e.ratio || 1) * 0.7, 2, { up: -0.3, sp: 0.4, life: 22 })); } }); }); } },   // 碎甲：火星從身上剝落往下掉
    special_drawline: { run(c, t) { const lv = LV(c), D = lv >= 3 ? 4.5 : 3, F = ST(c); if (t !== F) return; sm(c, { a0: -0.5, a1: 0.4, sq: 0.3, r: 1.6, w: 0.42, dur: 3 }); const x0 = c.x, y0 = c.y, f = c.f, k = c.hh;
        fuse(x0, y0, f, D, lv >= 5 ? 78 : 62);
        const go = () => { E(() => { KF().qi({ x: x0 + f * (D / 2 + 0.4) * k, y: y0, z: 0.4, ang: 0, len: D + 0.6, w: 0.1, dur: 3, life: 18, motes: 6 }); KF().light(x0 + f * (D / 2 + 0.4) * k, y0, D * 0.6, 20, 0.5); });
          for (let i = 0; i < 5; i++) c.later(i * 2, () => E(() => { const x = x0 + f * (0.6 + i * D / 5) * k; KF().burst(x, y0, 0.35, 1.2, rnd(0, TAU)); KF().embers(x, y0, 0.1, 3); }));
          c.hit({ shape: 'line', x: x0, y: y0, len: D + 0.4, w: 0.45, m: 1.6, lv: 'heavy', kind: 'cut', col: NC }); };
        c.later(60, go); if (lv >= 5) c.later(76, go); } }
  };
  /* r3.182.0 長刃離陣：原本幾乎沒有特效 → 大斬後拖刀後撤（刀尖在地上拉出火星與焦痕），落地時反手甩出一道月牙刀氣（Lv5 落地震波照舊） */
  DU.special_leave = { run(c, t) { const lv = LV(c), D = lv >= 3 ? 1.4 : 1.0, F = Math.max(4, Math.round(c.a.T * 0.2)), k = c.hh;
      if (t === F) { sm(c, { a0: -2.3, a1: 1.1, sq: 0.7, rot: -0.3, r: 1.6, w: 0.6, tier: 1 }); hit(c, { m: 1.4 }); shake(3); }
      if (t > F && t <= F + 12) { c.move(-D / 12, 0); H.hop = Math.sin((t - F) / 12 * Math.PI) * 0.3 * k; E(() => { KF().embers(c.x + c.f * 0.9 * k, c.y, 0.02, 2, { up: 0.9, sp: 0.5, life: 18 }); if (t % 3 === 0) KF().scar && KF().scar(c.x + c.f * 0.9 * k, c.y, c.f, 1); }); }
      if (t === F + 13) { H.hop = 0; E(() => KF().puff(c.x, c.y, 0.8)); sm(c, { a0: 1.0, a1: -1.6, sq: 0.5, r: 1.4, w: 0.45 }); flyMoon(c, 0, false, 1.0);
        if (lv >= 5) { E(() => { KF().puff(c.x, c.y, 1.6); KF().rocks(c.x, c.y, 6, 1.4); }); c.hit({ shape: 'circle', r: 1.2, m: 0.8, lv: 'heavy', kind: 'blunt', kb: 1.5, col: NC }); shake(5); } } } };
  /* ---------- 秘傳（三段演出；機制、傷害同原版） ---------- */
  const DH = {
    n_tendan(c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, m = c.a.mvx;
      if (t === 2) E(() => KF().charge(c.x + c.f * 0.2 * k, c.y, 0.6, Math.max(6, r1 - 2), 14));
      if (t === r1) { sm(c, { a0: 1.2, a1: -1.6, sq: 1, r: 2.0, w: 0.7, cy: 0.65 }); stop(4); shake(4); c.hit({ shape: 'line', len: 2.2, w: 0.5, m: 0.8, lv: 'mid', kind: 'cut', col: NC }); }
      if (t > r1 && t < r3) { const u = (t - r1) / (r3 - r1); if (t < r2) c.move(-0.03, 0); H.hop = Math.sin(u * Math.PI) * 0.7 * k; }
      if (t === Math.round((r1 + r3) / 2)) { m.tx = c.x + c.f * 1.2 * k; E(() => { KF().glint(m.tx, c.y, 3.2, 0.5, 18); KF().qi({ x: m.tx, y: c.y, z: 2.2, ang: Math.PI / 2, len: 2.4, w: 0.04, dur: 4, life: 14, motes: 0 }); }); }   // 預兆：目標上方先亮一道細光
      if (t === r3) { H.hop = 0; const x = c.x + c.f * 1.2 * k; sm(c, { a0: -2.0, a1: 1.0, sq: 1.15, rot: 0.05, r: 3.4, w: 1.35, dur: 4, life: 34, tier: 2, cy: 1.35, hold: 420 });   /* r3.863.0：從天上一刀到底，刀光完整一彎 */
        smash(x, c.y, 2); c.later(2, () => E(() => { KF().crack(x, c.y, 2.2, 80, true); KF().rocks(x, c.y, 16, 2.4); KF().puff(x, c.y, 2); KF().embers(x, c.y, 0.2, 16, { up: 2.6, sp: 0.3, life: 40 }); KF().light(x, c.y, 2.2, 30, 0.7, 0.6); shake(8); }));
        c.hit({ shape: 'circle', x, y: c.y, r: 1.6, m: 3.0, lv: 'hiden', kind: 'cut', col: NC }); } },
    n_guruma(c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh;
      if (t < r1) c.move(0.05, 0); if (t === r1) { sm(c, { a0: -2.45, a1: 0.95, sq: 1, r: 1.9, w: 0.75, cy: 0.65 }); stop(5); shake(5); hit(c, { m: 0.8 }); }
      const ring = (R, w, dur) => sm(c, { a0: Math.PI, a1: -Math.PI * 1.04, sq: 0.36, r: R, w, dur, life: dur + 12, cy: 0.45, trail: 5.6, tier: 2 });
      if (t === r2) { ring(1.7, 0.55, 7); c.hit({ shape: 'circle', r: 1.5, m: 1.0, lv: 'mid', kind: 'cut', col: NC }); }
      if (t > r2 && t < r3 + 14 && t % 3 === 0) E(() => KF().embers(c.x, c.y, 0.4, 2, { rx: 1.2, up: 0.8, sp: 0.6, life: 24 }));
      for (let i = 0; i < 3; i++) if (t === r3 + i * 6) { ring(1.9 + i * 0.6, 0.65 + i * 0.25, 6 - i); c.hit({ shape: 'circle', r: 1.7, m: 0.9, lv: i === 2 ? 'hiden' : 'heavy', kind: 'cut', col: NC });
        if (i === 2) { smash(c.x, c.y, 2); } if (i === 2) E(() => { KF().puff(c.x, c.y, 2.2); KF().light(c.x, c.y, 2.2, 26, 0.6, 0.5); KF().rocks(c.x, c.y, 8, 1.5); shake(7); }); } },
    n_dangaku(c, t, C) { const [r1, r2, r3] = C.rel, m = c.a.mvx, k = c.hh;
      if (t === r1) { const x = c.x + c.f * 0.6 * k; E(() => { KF().crack(x, c.y, 0.9, r3 - r1 + 30); KF().puff(x, c.y, 0.8); }); c.hit({ shape: 'circle', x, y: c.y, r: 1.0, m: 0.8, lv: 'mid', kind: 'blunt', col: NC }); }
      if (t > r1 && t < r3) { c.move(0.068, 0); if (t % 3 === 0) { const x = c.x + c.f * 0.7 * k; (m.pts = m.pts || []).push([x, c.y]); E(() => { KF().crack(x, c.y, 0.55, r3 - t + 34); KF().embers(x, c.y, 0.05, 2, { up: 0.6 }); }); } }
      if (t === r3) { sm(c, { msk: 'M09', a0: -2.1, a1: 0.9, sq: 1, rot: 0.15, r: 1.7, w: 0.65, tier: 2 }); (m.pts || []).forEach(([x, y], i) => c.later(i * 2, () => { E(() => { KF().crack(x, y, 0.8, 40, true); KF().rocks(x, y, 3, 1.2); KF().embers(x, y, 0.1, 4, { up: 1.8 }); KF().light(x, y, 0.9, 16, 0.5); });
          c.hit({ shape: 'circle', x, y, r: 0.7, m: 0.56, lv: 'heavy', kind: 'blunt', col: NC }); })); smash(c.x, c.y, 1.5); } },
    n_haou(c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh;
      if (t === r1) { sm(c, { a0: -2.7, a1: 1.0, sq: 0.3, cy: 0.35, r: 2.1, w: 0.7 }); stop(4); E(() => KF().puff(c.x + c.f * k, c.y, 0.8)); hit(c, { m: 0.8, r: 1.6 }).forEach(e => lift(e, 0.8)); }   // 擊浮
      if (t > r1 && t < r2) c.move(0.05, 0); if (t === r2) { sm(c, { a0: 1.1, a1: -2.0, sq: 1, r: 2.1, w: 0.8, cy: 0.65 }); stop(5); hit(c, { m: 0.8 }).forEach(e => lift(e, 1.1)); }
      if (t > r2 + 8 && t <= r3) { const u = (t - r2 - 8) / (r3 - r2 - 8); H.hop = t === r3 ? 0 : (u < 0.35 ? Math.sin(u / 0.35 * Math.PI / 2) : u < 0.85 ? 1 : 1 - Math.pow((u - 0.85) / 0.15, 2)) * 1.7 * k; }   /* r3.863.0：高高躍起，空中停住 */
      if (t === r2 + 1) E(() => KF().charge(c.x + c.f * 0.2 * k, c.y, 0.9, Math.max(6, r3 - r2 - 1), 20));
      if (t === r3) { const x = c.x + c.f * 1.3 * k; sm(c, { a0: -2.1, a1: 1.05, sq: 1.1, r: 3.3, w: 1.75, dur: 4, life: 34, tier: 2, cy: 1.2, hold: 420 });
        smash(x, c.y, 2.5); c.later(2, () => E(() => { KF().crack(x, c.y, 2.4, 80, true); KF().rocks(x, c.y, 16, 2.4); for (let i = 0; i < 3; i++) c.later(i * 6, () => E(() => KF().puff(x, c.y, 1 + i * 0.6))); KF().light(x, c.y, 2.4, 30, 0.7, 0.5); shake(8); }));
        c.hit({ shape: 'circle', x, y: c.y, r: 1.8, m: 3.0, lv: 'hiden', kind: 'blunt', kb: 2, col: NC }); } },
    n_yuuhi(c, t, C) { const [r1, r2, r3] = C.rel, m = c.a.mvx, k = c.hh;
      if (t < r1) c.move(0, (G.IN.my || 0.6) * 0.04); if (t === r1) { sm(c, { a0: 1.1, a1: -2.0, sq: 1, r: 1.9, w: 0.7, cy: 0.6 }); stop(4); shake(3); }
      if (t === r2) { m.x0 = c.x; m.y0 = c.y; m.f = c.f; const life = r3 - r2 + 40;
        KF().add(life, 'g', (ctx, u) => { const a = Math.min(1, u / 10) * Math.min(1, (life - u) / 16); ctx.setTransform(1, 0, 0, 1, 0, 0); const W = ctx.canvas.width, Hh = ctx.canvas.height, g = ctx.createLinearGradient(0, 0, 0, Hh);   // 背景轉夕陽色（只染地面層，角色不染）
          g.addColorStop(0, 'rgba(255,120,50,' + (0.28 * a).toFixed(3) + ')'); g.addColorStop(0.6, 'rgba(200,80,40,' + (0.16 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(90,30,20,' + (0.12 * a).toFixed(3) + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh); });
        fuse(c.x, c.y, c.f, 5, r3 - r2 + 6); }
      if (t === r3 && m.x0 !== undefined) { const { x0, y0, f } = m; G.SLASHFX.free({ x: x0 + f * 2.7 * k, y: y0, f, a0: -2.75, a1: -0.4, sq: 0.075, rot: 0, r: 5.4, w: 0.62, wx: 1, cy: 0.3, dur: 3, trail: 2.6, tier: 2, hold: 720, back: 0, h0: 0.03, pk: 0.5, solo: 0, f0: 0.85 });   /* r3.863.0：橫跨畫面、不斷開的一刀 */
        E(() => { KF().light(x0 + f * 2.7 * k, y0, 3, 26, 0.6, 0.55); });   // 一刀橫斷：5.8 身高雙尖劍氣（中間厚 0.6 身高）
        for (let i = 0; i < 8; i++) c.later(i * 2, () => E(() => { const x = x0 + f * (0.6 + i * 0.6) * k; KF().burst(x, y0, 0.55, 1.5, rnd(0, TAU)); KF().embers(x, y0, 0.5, 3); }));
        c.hit({ shape: 'line', x: x0, y: y0, len: 5.2, w: 0.55, m: 3.0, lv: 'hiden', kind: 'cut', col: NC }); smash(x0, y0, 2); } }
  };
  /* ====================== r3.181.0 秘傳演出重做（機制、傷害照舊，外加演出層） ======================
   * 野太刀＝慢、重、一刀定生死：蓄力時畫面沉入黑暗、鏡頭推近；出刀瞬間拉遠＋強震，看到整片地面被劈開。主色赤金配黑。 */
  const shot = (c, x, y, up, zoom, T, n) => MV2.mx.cam(c, x, y, up, zoom, n === undefined ? 9 : n, T);   /* 運鏡共用 77_moves */
  /* 晚霞：用首頁的雲（a/home2），染成夕陽色。[圖, 色調, 離圓心多高, 寬, 左右位置, 飄多快, 濃淡, 左右翻]（長度都以落日半徑為 1） */
  const CLB = [['drift', '#ffb070', -0.5, 1.5, 0.75, 0.0014, 0.8, 0], ['haze', '#ff9a5c', -0.2, 1.7, -0.75, 0.0022, 0.9, 1], ['cirrus', '#f07a4c', 0.16, 3.7, 0.1, 0.0016, 0.95, 0], ['saddle', '#c9553c', 0.52, 2.1, -1.05, 0.0024, 0.95, 1], ['roll', '#b3473a', 0.62, 2.5, 0.85, 0.002, 1, 0], ['horizon', '#8f3434', 0.92, 5.6, 0, 0.0012, 1, 0]];
  const dusk = () => { for (const [n, col] of CLB) KF().cloud(n, col); };
  /* 落日：赤紅大圓盤＋晚霞薄雲（畫在人物後面） */
  function sun(x, y, R, life) { KF().add(life, 'g', (ctx, u) => { const a = Math.min(1, u / 12) * Math.min(1, (life - u) / 10); ctx.globalCompositeOperation = 'screen'; const h = ctx.createRadialGradient(x, y, R * 0.7, x, y, R * 2.4); h.addColorStop(0, 'rgba(255,120,40,' + 0.5 * a + ')'); h.addColorStop(1, 'rgba(200,40,10,0)'); ctx.fillStyle = h; ctx.fillRect(x - R * 2.4, y - R * 2.4, R * 4.8, R * 4.8);
      ctx.globalCompositeOperation = 'source-over'; const g = ctx.createLinearGradient(0, y - R, 0, y + R); g.addColorStop(0, 'rgba(255,214,130,' + a + ')'); g.addColorStop(0.55, 'rgba(250,120,50,' + a + ')'); g.addColorStop(1, 'rgba(190,40,25,' + a + ')'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
      for (const [n, col, dy, w, dx, sp, al, fl] of CLB) { const c = KF().cloud(n, col); if (!c) continue; const W = w * R, Hh = W * c.height / c.width; ctx.save(); ctx.translate(x + (dx + u * sp) * R, y + dy * R); if (fl) ctx.scale(-1, 1); ctx.globalAlpha = al * a; ctx.drawImage(c, -W / 2, -Hh / 2, W, Hh); ctx.restore(); } }, undefined, () => H.y); }
  /* 岩柱：從地面竄出的尖岩（深色玄武岩＋赤金亮邊），之後碎掉 */
  function spike(x, y, h, life, lean) { const k = HH() * S(y), W = 0.42 * k * (0.8 + Math.random() * 0.4); lean = (lean || 0) * k;
    KF().add(life, 'o', (ctx, u) => { const g = KF().eo5(Math.min(1, u / 5)), a = Math.min(1, (life - u) / 8), Hh = h * k * g; if (Hh < 2) return; ctx.globalAlpha = a; const gr = ctx.createLinearGradient(x - W, 0, x + W, 0); gr.addColorStop(0, '#5a3a26'); gr.addColorStop(0.45, '#2a1a12'); gr.addColorStop(1, '#120b08'); ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(x - W, y); ctx.lineTo(x - W * 0.55, y - Hh * 0.55); ctx.lineTo(x + lean, y - Hh); ctx.lineTo(x + W * 0.7, y - Hh * 0.4); ctx.lineTo(x + W, y); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,170,80,' + 0.9 * a + ')'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - W, y); ctx.lineTo(x - W * 0.55, y - Hh * 0.55); ctx.lineTo(x + lean, y - Hh); ctx.stroke(); ctx.globalAlpha = 1; }); }
  /* 地裂線：從 x0 往 f 方向 L 身高，一路裂開噴火 */
  function rift(c, x0, y, f, L, m) { const k = c.hh, n = Math.round(L / 0.7); for (let i = 0; i < n; i++) c.later(i, () => E(() => { const x = x0 + f * i * 0.7 * k; KF().crack(x, y, 0.9, 70, true); KF().embers(x, y, 0.1, 4, { up: 2.6, sp: 0.3, life: 34 }); if (i % 2 === 0) KF().rocks(x, y, 3, 1.6); KF().light(x, y, 1, 18, 0.5);
      if (m) for (const e of G.E) if (e.st !== 'dead' && !e._rf && Math.hypot(e.x - x, (e.y - y) * 1.5) < 0.8 * k) { e._rf = 1; G.hitN(c.a, () => G.damageOni(e, m * c.mul, false)); setTimeout(() => { e._rf = 0; }, 600); } })); }
  const DH0 = Object.assign({}, DH);
  const init = (c, T, dim) => { const m = c.a.mvx; if (m.cin) return false; m.cin = 1; VX.dim(T, dim); E(() => KF().light(c.x, c.y, 3, T, 0.3)); return true; };
  DH.n_tendan = function (c, t, C) { const [r1, , r3] = C.rel, k = c.hh, m = c.a.mvx, T = c.a.T;
    if (init(c, T + 20, 0.92)) { shot(c, c.x + c.f * 0.8 * k, c.y, 0.8, 1.35, r1 + 4); }
    DH0.n_tendan(c, t, C);
    if (t === r1 + 5) { MV2.mx.cam(c, () => [c.x + c.f * 0.5 * k, c.y, 0.9 + (H.hop || 0) / k * 0.75], 0, 0, 1.45, 14, r3 - r1); sun(c.x + c.f * 0.9 * k, c.y - 2.5 * k, 1.35 * k, r3 - r1 + 26); }   /* 躍上高空：鏡頭抬高拉遠，背後一輪落日 */
    if (t > r1 && t < r3) { const u = (t - r1) / (r3 - r1); H.hop = Math.sin(Math.min(1, u * 1.25) * Math.PI / 2) * 1.7 * k * (u > 0.86 ? (1 - u) / 0.14 : 1); if (u > 0.5 && u < 0.86 && t % 2 === 0) G.hitstop = Math.max(G.hitstop || 0, 2); }   /* 空中定格半拍，再急降 */
    if (t === r3) { rift(c, c.x + c.f * 1.2 * k, c.y, c.f, 6.5, 0.8); shake(12); } };
  DH.n_guruma = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, T = c.a.T;
    if (init(c, T + 34, 0.9)) MV2.mx.cam(c, () => [c.x + c.f * 0.5 * k, c.y, 0.6], 0, 0, 1.25, undefined, T);
    if (t < r1 && t % 2 === 0) E(() => KF().embers(c.x - c.f * 0.9 * k, c.y, 0.02, 2, { up: 0.8, sp: 0.5, life: 16 }));   /* 拖刀火星 */
    DH0.n_guruma(c, t, C);
    if (t >= r2 && t < r3 + 12) { c.move(0.045, 0); for (const e of G.E) if (e.st !== 'dead' && !e.boss && !e.bb) { const d = Math.hypot(e.x - c.x, (e.y - c.y) * 1.5); if (d < 2.6 * k && d > 0.8 * k) { e.x += (c.x - e.x) * 0.07; e.y += (c.y - e.y) * 0.07; } } }   /* 一路往前推，把妖怪捲進來 */
    if (t === r2 + 8) { E(() => KF().smear({ x: c.x, y: c.y, f: -c.f, cy: 0.5, r: 1.75, sq: 0.36, a0: Math.PI, a1: -Math.PI * 1.04, w: 0.5, dur: 6, life: 20, trail: 5.6, tier: 2 })); c.hit({ shape: 'circle', r: 1.7, m: 0.6, lv: 'heavy', kind: 'cut', col: NC }); shake(4); }
    if (t === r3 + 12) { for (const e of G.E) if (e.st !== 'dead' && !e.boss && Math.hypot(e.x - c.x, (e.y - c.y) * 1.5) < 2.2 * k) { const sd = e.x >= c.x ? 1 : -1; e.kb = sd * 0.62 * k / (e.ratio || 1); lift(e, 1.5); G.hitN(c.a, () => G.damageOni(e, 0.5 * c.mul, true)); e.kb = sd * 0.62 * k / (e.ratio || 1); } E(() => { KF().puff(c.x, c.y, 3); KF().rocks(c.x, c.y, 14, 2.4); }); shake(11); } };   /* 最後一圈：全部甩飛 */
  DH.n_dangaku = function (c, t, C) { const [r1, , r3] = C.rel, k = c.hh, m = c.a.mvx, T = c.a.T;
    if (init(c, T + 30, 0.9)) shot(c, c.x + c.f * 1.2 * k, c.y, 0.7, 1.15, r3);
    if (t === r1) { smash(c.x, c.y, 1); E(() => KF().rocks(c.x + c.f * 0.6 * k, c.y, 8, 1.8)); }
    DH0.n_dangaku(c, t, C);
    if (t === r3) { shot(c, c.x + c.f * 2.2 * k, c.y, 1.1, 1.5, 46, 14); const x0 = c.x + c.f * 0.9 * k, y = c.y, f = c.f;   /* 一排岩柱依序竄出，把妖怪頂上半空 */
      for (let i = 0; i < 7; i++) c.later(i * 3, () => { const x = x0 + f * i * 0.75 * k, yy = y + (i % 2 ? 0.12 : -0.1) * k; spike(x, yy, 0.9 + i * 0.38, 46 - i * 3, f * 0.15); E(() => { KF().rocks(x, yy, 4, 1.8); KF().embers(x, yy, 0.1, 3, { up: 2.2 }); }); shake(3);
        for (const e of G.E) if (e.st !== 'dead' && Math.hypot(e.x - x, (e.y - yy) * 1.5) < 0.8 * k) { lift(e, 1.5); KF().burst(e.x, e.y, 0.5, 1.5); } });
      c.later(20, () => { const x1 = x0 + f * 2.9 * k; MV2.ghostAt && MV2.ghostAt(H.x, H.y, f, 14); for (let q = 1; q >= 0; q -= 0.1) if (SC.walkable(H.x + (x1 - H.x) * q, H.y)) { H.x += (x1 - H.x) * q; break; } });   /* 衝到最大那根岩柱前 */
      c.later(32, () => { sm(c, { a0: -2.4, a1: 1.05, sq: 1.05, r: 3.2, w: 1.3, dur: 4, cy: 1.2, tier: 2, hold: 420 });   /* 橫斬：岩柱連妖怪一起斬斷 */
        for (const e of G.E) if (e.st !== 'dead' && Math.abs(e.y - y) < 0.9 * k && (e.x - x0) * f > -0.5 * k && (e.x - x0) * f < 6 * k) { G.hitN(c.a, () => G.damageOni(e, 2.0 * c.mul, true)); if (e.lz > 0) e.lzv = -14; } E(() => { for (let i = 0; i < 7; i++) KF().rocks(x0 + f * i * 0.75 * k, y, 5, 2.4); KF().puff(x0 + f * 2.4 * k, y, 3); }); shake(12); stop(14); }); } };
  DH.n_haou = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, T = c.a.T;
    if (init(c, T + 20, 0.88)) shot(c, c.x + c.f * 1.2 * k, c.y, 0.6, 1.2, r1 + 8);
    DH0.n_haou(c, t, C);
    if (t === r1) shake(5);   /* 三記越來越重：每一記鏡頭推近一點 */
    if (t === r2) { VX.dim(r3 - r2 + 6, 0.97); shake(7); } if (t === r2 + 9) MV2.mx.cam(c, () => [c.x + c.f * 0.4 * k, c.y, 0.7 + (H.hop || 0) / k * 0.8], 0, 0, 1.0, 12, r3 - r2);   /* 第三記蓄力：畫面全黑只剩刀身發亮 */
    if (t > r2 && t < r3 && t % 2 === 0) E(() => KF().embers(c.x + c.f * 0.3 * k, c.y, 0.9, 2, { up: 1.4, sp: 0.2, life: 20 }));
    if (t === r3) { const x = c.x + c.f * 1.3 * k, y = c.y;   /* 劈下：鏡頭猛然拉遠，衝擊波把整個畫面的塵土掀起 */
      for (let i = 0; i < 3; i++) c.later(i * 6, () => { G.WSK && G.GRFX && G.GRFX.dust(x, y, k, 1.2 + i * 0.7); shake(9 - i * 2); });   /* 落地裂三圈 */
      for (let i = 1; i <= 6; i++) c.later(i * 2, () => E(() => { for (const sd of [-1, 1]) { const px = x + sd * i * 0.75 * k; KF().puff(px, y, 1.6); KF().rocks(px, y, 3, 2); KF().embers(px, y, 0.2, 3, { up: 2.4 }); if (i % 2) KF().crack(px, y, 0.9, 60, true); } }));
      for (const e of G.E) if (e.st !== 'dead' && !e.boss && Math.hypot(e.x - x, (e.y - y) * 1.5) < 3.6 * k) lift(e, 0.9); shake(14); } };
  DH.n_yuuhi = function (c, t, C) { const [r1, r2, r3] = C.rel, k = c.hh, m = c.a.mvx, T = c.a.T;
    if (init(c, T + 30, 0.86)) shot(c, c.x + c.f * 2 * k, c.y, 0.8, 1.4, r2);
    DH0.n_yuuhi(c, t, C);
    if (t === r2) { shot(c, c.x + c.f * 1.6 * k, c.y, 1.0, 1.35, r3 - r2 + 50, 16); sun(c.x + c.f * 2.6 * k, c.y - 2.2 * k, 1.9 * k, r3 - r2 + 50); }   /* 夕陽沉在地平線上 */
    if (t > r2 && t < r3 && t % 3 === 0) G.hitstop = Math.max(G.hitstop || 0, 1);   /* 收刀靜止（慢動作） */
    if (t === r3 && m.x0 !== undefined) { const { x0, y0, f } = m, x1 = x0 + f * 5.6 * k;   /* 一瞬間出現在另一端，中間一條貫穿畫面的赤金線 */
      for (let i = 0; i <= 6; i++) MV2.ghostAt && MV2.ghostAt(x0 + (x1 - x0) * i / 6, y0, f, 8 + i * 3); if (SC.walkable(x1, y0)) { H.x = x1; H.y = y0; }
      stop(14); shake(12);
      c.later(22, () => { for (const e of G.E) if (e.st !== 'dead' && Math.abs(e.y - y0) < 0.9 * k && (e.x - x0) * f > 0 && (e.x - x0) * f < 6 * k) { E(() => KF().burst(e.x, e.y, 0.55 * (e.ratio || 1), 3, rnd(0, TAU))); G.hitN(c.a, () => G.damageOni(e, 0.8 * c.mul, true)); } shake(8); }); } };   /* 停半拍，線上的妖怪才被斬開 */
  /* ---------- 奧義：天地一刀（傷害、範圍、Lv 效果同原版） ---------- */
  function skyRift(X, y, life) { const k = HH() * S(y), P = []; for (let i = 0; i <= 9; i++) P.push([X + (i % 2 ? 0.22 : -0.22) * k * (1 - i / 12) + rnd(-0.06, 0.06) * k, y - (4.6 - i * 0.4) * k]);   // 天裂：天上由上往下撕開的發光裂口（漸細實心）
    E(() => KF().add(life, 'o', (ctx, u, q) => { const g = KF().eo5(Math.min(1, u / 8)), a = Math.min(1, u / 3) * (1 - KF().eo3(Math.max(0, (q - 0.5) / 0.5))), n = Math.max(2, Math.ceil(P.length * g)), C = KF().PAL.ember;
      ctx.globalCompositeOperation = 'screen'; for (let i = 0; i < n; i++) KF().spr(ctx, C.T.gm, P[i][0], P[i][1], k * 0.9, k * 0.9, 0.5 * a);
      ctx.globalCompositeOperation = 'source-over'; for (const [w, col, al] of [[0.09, C.deep, 0.8], [0.05, C.mid, 0.95], [0.018, C.lite, 1]]) { ctx.fillStyle = 'rgba(' + col + ',' + (al * a).toFixed(3) + ')'; ctx.beginPath();
        for (let i = 0; i < n; i++) ctx.lineTo(P[i][0] - w * k * (1 - i / n), P[i][1]); for (let i = n - 1; i >= 0; i--) ctx.lineTo(P[i][0] + w * k * (1 - i / n), P[i][1]); ctx.closePath(); ctx.fill(); } }, undefined, y)); }
  /* r3.633.1：天地一刀 Lv5 劍陣：用現有素材——陣圈＝核心圖集的符陣（VX.sigil／fx_sigil_onmyo），插地劍＝物件圖 obj_relic_blade；殘留 5 秒，每 0.5 秒傷害陣內敵人 */
  let SWI = null; const swImg = () => { if (!SWI) { SWI = new Image(); SWI.src = 'a/p/objs/obj_relic_blade.webp?v=' + G.VER; } return SWI.complete && SWI.naturalWidth ? SWI : null; }; swImg();
  G.NDSF = function swordField(c, X) { const VX = G.VX, KFx = G.KF, y = c.y, k = KFx && KFx.K ? KFx.K(y) : G.HERO_H, mul = c.mul || 1, LIFE = 300, P = [];
    for (let i = 0; i < 7; i++) P.push({ x: X + (i - 3) * 0.8 * k, y: y + (i % 2 ? 0.22 : -0.12) * k, tilt: (Math.random() - 0.5) * 0.3, h: (0.85 + Math.random() * 0.3) * k, d: i * 2, fl: Math.random() < 0.5 });
    VX.custom((o, ctx) => { if (VX.draw2) VX.draw2(ctx, 'fx_sigil_onmyo', 0, X, y, 3.2 * Math.min(1, o.t / 10), { add: 1, a: 0.75 * Math.min(1, (o.life - o.t) / 30), sy: 0.42, sy0: y }); }, LIFE, 'g');   /* 陣圈（地面層，不蓋住角色） */
    VX.custom((o, ctx) => { const im = swImg(), a = Math.min(1, (o.life - o.t) / 30);
      if (!im) return; ctx.save();
      for (const s of P.slice().sort((p, q) => p.y - q.y)) { const g = Math.min(1, Math.max(0, (o.t - s.d) / 5)); if (g <= 0) continue; const h = s.h, w = h * im.naturalWidth / im.naturalHeight, drop = (1 - g) * 1.2 * k;   /* 由上落下插地 */
        ctx.save(); ctx.translate(s.x, s.y - drop); ctx.rotate(s.tilt); if (s.fl) ctx.scale(-1, 1); ctx.globalAlpha = a * g; ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(im, -w / 2, -h, w, h);
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * g * (0.22 + 0.12 * Math.sin(o.t * 0.2 + s.d)); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); }   /* 刀身微光 */
      ctx.restore(); }, LIFE, 'o', { step: (o, tt) => { if (tt === 2 + 2 * 6 && KFx && KFx.rocks) for (const s of P) KFx.rocks(s.x, s.y, 2, 0.6);
        if (tt % 30 !== 15) return; for (const e of G.E) { if (e.st === 'dead' || e.hp <= 0 || e.delay > 0) continue; if (Math.abs(e.x - X) < 3.1 * k && Math.abs(e.y - y) < 0.7 * k) { G.damageOni(e, 0.3 * mul, false); VX.impact && VX.impact(e, 'light', 'cut'); } } } }); };
  DU.ultimate_tenchi = { run(c, t) { const lv = LV(c), k = c.hh, m = c.a.mvx;
      if (t === 1) { VX.dim(90, 0.9); m.x = c.x + c.f * 1.6 * k; shot(c, c.x + c.f * 1.1 * k, c.y, 2.0, 1.6, 34); sun(c.x + c.f * 1.3 * k, c.y - 3.0 * k, 1.3 * k, 74);   /* r3.181.0：蓄力時鏡頭抬高、天上一輪赤日，天裂從日輪劈下 */ E(() => { KF().charge(c.x + c.f * 0.2 * k, c.y, 0.7, 14, 22); KF().light(c.x, c.y, 1.2, 24, 0.4); }); }
      const X = m.x; if (X === undefined) return;
      if (t === 6) { MV2.ghostAt && MV2.ghostAt(H.x, H.y, H.face, 20); E(() => KF().embers(c.x, c.y, 0.2, 10, { up: 3, sp: 0.2, life: 30 })); }
      if (t === 16) skyRift(X, c.y, 30);
      if (t > 14 && t < 38 && t % 3 === 0) E(() => KF().embers(c.x, c.y, 1.3, 3, { up: 1.2, sp: 0.5, life: 22 }));   /* 舉刀過頭，刀身聚火 */
      if (t === 37) G.SLASHFX.free({ x: X - c.f * 1.9 * k, y: c.y, f: c.f, a0: -1.75, a1: 0.95, sq: 1.5, rot: 0, r: 3.9, w: 1.9, cy: 1.7, dur: 4, tier: 2, hold: 620 });   /* r3.863.0：天上的裂口化成一道比畫面還高的刀光劈下 */
      if (t === 40) { smash(X, c.y, 3); E(() => { KF().crack(X, c.y, 2.6, 90, true); KF().rocks(X, c.y, 18, 2.6); KF().puff(X, c.y, 2.4); KF().embers(X, c.y, 0.3, 18, { up: 3.2, sp: 0.3, life: 44 }); KF().light(X, c.y, 2.6, 34, 0.75, 0.8); });
        c.hit({ shape: 'circle', x: X, y: c.y, r: lv >= 3 ? 2.34 : 1.8, m: 1.6, lv: 'hiden', kind: 'cut', cutAng: -1.4 }); }
      if (t === 41) rift(c, X - c.f * 0.6 * k, c.y, c.f, 6.5, 0);   /* 地面整條裂開 */
      if (t === 54) { G.SLASHFX.free({ x: X, y: c.y, f: c.f, a0: -2.75, a1: -0.4, sq: 0.06, r: 4.6, w: 0.5, wx: 1, cy: 0.1, dur: 3, trail: 2.6, tier: 2, hold: 420, back: 0, h0: 0.03, pk: 0.5, solo: 0, f0: 0.85 }); E(() => { for (let i = 0; i < 6; i++) c.later(i * 2, () => E(() => { const x = X + (i - 2.5) * 0.9 * k; KF().crack(x, c.y, 0.8, 50, true); KF().rocks(x, c.y, 3, 1.4); KF().embers(x, c.y, 0.1, 3, { up: 1.6 }); })); });
        c.hit({ shape: 'line', x: X - c.f * 3 * k * (lv >= 3 ? 1.3 : 1), y: c.y, len: lv >= 3 ? 7.8 : 6, w: lv >= 3 ? 0.78 : 0.6, m: 1.4, lv: 'hiden', kind: 'cut', cutAng: 0 }); smash(X, c.y, 2); if (lv >= 5) { G.BUFF.add('crit', 20, 300); if (G.NDSF) G.NDSF(c, X); } } } };
  /* ---------- 打擊感：擊退加大＋地面拖出揚塵；打倒時爆碎（野太刀限定） ---------- */
  const isNod = () => G.WPN.curId() === 'nodachi';
  const dm0 = G.damageOni; G.damageOni = function (e) { const was = e && e.st !== 'dead' && e.hp > 0, r = dm0.apply(this, arguments);
    if (was && isNod() && H.act && (e.hp <= 0 || e.st === 'dead')) E(() => { const k = HH() * S(e.y), z = (e.ratio || 1) * 0.5; KF().burst(e.x, e.y, z, 3, H.face > 0 ? -0.3 : Math.PI + 0.3); KF().rocks(e.x, e.y, 8, 2); KF().embers(e.x, e.y, z, 10, { up: 1.6, sp: 1 }); KF().puff(e.x, e.y, 1); });
    return r; };
  function feel() { if (!isNod()) return; for (const e of G.E) { if (e.st === 'dead') continue; const kb = e.kb || 0, p = e.__kbp || 0;
      const A = H.act, cat = A && A.mvx && A.mvx.def && A.mvx.def.cat, chain = cat === '起' || cat === '連';   // 起手、連接招不放大（避免把敵人打出下一招範圍、秘傳接不上）
      if (!chain && Math.abs(kb) > Math.abs(p) * 1.05 + 0.05 && !e.boss) e.kb = kb * 1.5;   // 收招／技／秘傳／普攻：擊退放大 1.5 倍
      e.__kbp = e.kb || 0; if (Math.abs(e.kb || 0) > 1.2 && (G.t % 3 === 0)) E(() => { KF().puff(e.x - Math.sign(e.kb) * 6, e.y, 0.25, 18); if (G.t % 6 === 0) KF().rocks(e.x, e.y, 1, 0.6); }); } }
  /* ---------- 掛上：92_lab 換武器時會重建定義 → 每格對照參照，必要時補回（只比對參照，不重建） ---------- */
  const BASE = {}, WR = {};
  function patch() {
    const D = MV2.D.nodachi, U = MV2.U.nodachi, L = MV2.HD.nodachi;
    if (D) for (const k in DM) { const d = D[k]; if (!d || (G.NDRW && G.NDRW[k])) continue;   /* r3.525.0：306 重做的招式不再寫回 */ if (d.run !== DM[k].run) d.run = DM[k].run; if (DM[k].counter && d.counter !== DM[k].counter) d.counter = DM[k].counter; }
    if (U) for (const k in DU) { const d = U[k]; if (d && d.run !== DU[k].run) d.run = DU[k].run; }
    if (L) for (const h of L) { const f = DH[h.id]; if (!f || h.run === WR[h.id]) continue; const base = h.run; BASE[h.id] = base;
      WR[h.id] = h.run = function (c, t) { if (t === 1) { base.call(this, c, 1); return; } const C = c.a._comp; if (C && C.rel) f(c, t, C); else base.call(this, c, t); }; } }   // 第 1 格交給 92 設好組合動作（_comp）
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0.apply(this, arguments); patch(); feel(); if (isNod()) dusk(); };
})();
