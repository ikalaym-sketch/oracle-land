/* ==========================================================================
 * 神諭之地 — 256_items.js
 * 版本    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 道具、名物、裝備技
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            990　100_meibutsu
 *           1330　138_feather
 *           2380　256_items
 *           2390　257_eqskill
 *           2410　259_beast
 *           2690　287_ring_clone
 *           2820　302_runefx
 *           2830　303_eqsk2
 *           3240　358_jxp
 * ========================================================================== */

/* ■ 100_meibutsu
 * 說明    : 名物（獨特裝備）15 件：
 *           ・神話底材＋固定名稱＋固定 5 條強化詞條（數值為同等級神話的 1.6 倍）＋2 條 Lv3 靈紋＋專屬特效。
 *           ・隨等級與難度變強：掉落等級＝主角等級＋難度加成（困難 +5、修羅 +12、無間 +20）；詞條與特效強度都跟著物品等級成長（特效 ×(1＋等級/100)）。
 *           ・來源：章節頭目 5%、副本頭目 8%、隱藏王試煉首勝必得（之後 10%）、珍品屋偶爾上架（101_shop2）。
 *           ・特效只在主角裝備時生效（每件一種，可同時穿多件不同部位）。
 * 存檔    : 物品欄位 it.uq＝名物代號（其他欄位同一般裝備）。
 * 依賴    : 07_rpg（make／name／recalc／onKill）、69_items（武器種類 wk）、88_rune（lines、frost、RN）、26_boss（onEnd）、03_actors（damageOni／hurtHero）、76_vfx。
 */
G.MOD(990, '100_meibutsu', (function () {
  'use strict';
  const R = G.RPG, H = G.H, SC = G.SC; if (!R) return;
  const ctx = G.ctx, HH = G.FN.hh, S = G.FN.depth, alive = G.FN.alive, VX = () => G.VX || {};
  const SLOTI = { weapon: 0, head: 1, body: 2, hands: 3, feet: 4, charm: 5 };
  /* [代號, 名稱, 部位, 武器種類, 詞條, 靈紋, 特效說明] */
  const UQ = G.DATA['100_meibutsu'].UQ;
  const UK = Object.keys(UQ);
  const AFFB = () => R.AFF || { atk: ['', 1.6], def: ['', 1.4], hp: ['', 9], crit: ['', 0.45], critD: ['', 2.2], spd: ['', 0.5], cdr: ['', 0.5], ls: ['', 0.18], mf: ['', 2.5], gf: ['', 3] };
  /* ---------- 產生 ---------- */
  const diffOff = () => { const m = G.EV && G.EV.mul; const i = m && m.i !== undefined ? m.i : (G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1); return [-3, 0, 5, 12, 20][i] || 0; };
  /* r3.509.0：名物（含外傳兌換品）＝標準值往上加，不走 ±25% */
  const up = (a, b) => Math.round((a + Math.random() * (b - a)) * 100) / 100, FLAT = /^(atk|def|hp)$/, upA = k => FLAT.test(k) ? up(1.2, 1.5) : up(1.2, 1.4);
  /* 舊存檔：已拿到的名物補擲一次（每件一次） */
  function boost(it) { if (!it || !it.uq || it.mb2) return; it.mb2 = 1; it.aff = (it.aff || []).map(a => [a[0], Math.round(a[1] * upA(a[0]) * 10) / 10]); it.bv = up(1.1, 1.25); it.rk = up(1.2, 1.4); }
  (function mig(n) { n = n || 0; const d = G.SAVE && G.SAVE.data && G.SAVE.data.rpg; if (!d || !d.bag) { if (n < 600) setTimeout(() => mig(n + 1), 500); return; } let c = 0; for (const it of d.bag) if (it && it.uq && !it.mb2) { boost(it); c++; } for (const s in d.eq || {}) { const it = d.eq[s]; if (it && it.uq && !it.mb2) { boost(it); c++; } } if (c) { G.SAVE.markDirty(); try { R.recalc(); } catch (e) {} } setTimeout(() => mig(0), 3000); })();
  const UQK = 1.1;   /* r3.832.0：名物詞條 1.6 → 1.1 倍（再 ×1.2～1.5；攻防血詞條的成長拉高後，單件會超過 +20%） */
  function make(id, lv) { const U = UQ[id]; if (!U) return null; lv = Math.max(1, Math.round(lv || R.d().lv)); const tier = Math.max(0, Math.min(7, Math.floor((lv - 1) / 5))), tid = SLOTI[U[1]] * 16 + tier * 2 + 1, A = AFFB();
    const aff = U[3].map(k => [k, Math.round((G.RPG.affBase ? G.RPG.affBase(k, lv) : ((A[k] || ['', 1])[1]) * (1 + lv * 0.18)) * UQK * upA(k) * 10) / 10]);   /* r3.607.0：等級基本值 */   /* r3.509.0：名物詞條＝標準值 +20～40%（百分比類）／+20～50%（數值類），不再 ±25% */
    const it = R.make(tid, 5, lv, aff, null); it.uq = id; if (U[2]) it.wk = U[2]; it.rn = U[4].map(r => r.slice()); it.bv = up(1.1, 1.25); it.rk = up(1.2, 1.4); it.mb2 = 1; return it; }
  function drop(lv, x, y, why) { const id = UK[Math.floor(Math.random() * UK.length)], it = make(id, lv + diffOff()); if (!it) return null;
    G.LOOT.push({ x: x === undefined ? H.x + 30 : x, y: y === undefined ? H.y + 6 : y, t: 0, kind: 'item', it }); G.UI.banner('名物出現！', UQ[id][0] + (why ? '・' + why : '')); return it; }
  /* ---------- 名稱、說明 ---------- */
  const nm0 = R.name.bind(R); R.name = function (it) { return it && it.uq && UQ[it.uq] ? '【名物】' + UQ[it.uq][0] : nm0(it); };
  const k = it => (1 + Math.min(100, it.lv || 1) / 200) * (1 + ((it.rk || 1) - 1) * 0.5);   /* r3.832.0：強度最高約 ×2.6 → ×1.8（單件名物目標 +10～20%） */   // 特效隨物品等級變強；r3.509.0：再乘這件名物的靈紋／特效強度（1.2～1.4）
  (function hookLines() { if (!G.RUNE || !G.RUNE.lines) return G.WAIT(hookLines, 50); const l0 = G.RUNE.lines; G.RUNE.lines = function (it) { const L = l0.apply(this, arguments) || [];
      if (it && it.uq && UQ[it.uq]) L.unshift(['◆ ' + UQ[it.uq][5], '#ff8a5a']); return L; }; })();
  /* ---------- 生效中的名物（裝備變動時重算，非每格） ---------- */
  let ON = {}; const rc0 = R.recalc.bind(R); R.recalc = function () { const r = rc0.apply(this, arguments); ON = {}; const d = R.d(); for (const s in d.eq) { const it = d.eq[s]; if (it && it.uq) ON[it.uq] = it; }
    if (ON.muramasa) { R.addAtkP(12 * k(ON.muramasa)); R.S.ls = Math.min(15, (R.S.ls || 0) + 6); }
    if (ON.akaito) R.S.def = Math.round(R.S.def * (1 + 0.3 * k(ON.akaito)));
    return r; };
  const on = id => ON[id];
  /* ---------- 主角命中 ---------- */
  const ONI = /oni|kijo|shuten|ibaraki|hannya|onryo|yomi|kasha/;
  const cd = {}; const ready = (key, s) => { if ((cd[key] || 0) > G.t) return false; cd[key] = G.t + Math.round(s * 60); return true; };
  const rdmg = (e, m, big) => { if (alive(e)) G.damageOni(e, m, !!big, false, { rune: 1 }); };
  const area = (x, y, r, m, skip) => { for (const q of G.E) if (alive(q) && q !== skip && Math.hypot(q.x - x, (q.y - y) * 1.6) < r) rdmg(q, m, true); };
  /* ====================== r3.196.0 名物演出（每件一個辨識用的小演出；觸發時才出現） ====================== */
  /* r3.748.0：赤糸威大鎧的反彈：主角胸口射出紅光粒子（ELFX blood_trail），8 格飛到攻擊者，炸開（blood_burst）時才扣血 */
  const AKA = { cd: 0 };
  function akaShot(e, m) { const kk0 = G.HERO_H * SC.depth(H.y), x0 = H.x, y0 = H.y - kk0 * 0.6, T = 8; let t = 0;
    const efx = (n, x, y, o, l) => { try { G.YSK.ELFX.go(H, n, x, y, Object.assign({}, o || {}), l || 30); } catch (x) {} };
    efx('blood_trail', x0, y0, {}, 14); efx('blood_trail', x0 + (e.x > x0 ? 1 : -1) * kk0 * 0.2, y0, {}, 14);
    if (G.VX && G.VX.custom) G.VX.custom(() => {}, T + 2, 'o', { step: () => { t++; const q = Math.min(1, t / T), tx = e.x, ty = e.y - G.HERO_H * SC.depth(e.y) * 0.5, x = x0 + (tx - x0) * q, y = y0 + (ty - y0) * q - kk0 * 0.35 * Math.sin(q * Math.PI);
      efx('blood_trail', x, y, {}, 12); if (t === T) { efx('blood_burst', e.x, e.y, { g: 1 }, 30); if (e.st !== 'dead' && e.hp > 0) rdmg(e, m); } } });
    else rdmg(e, m); }
  const FXR = () => G.RFX || {}, KU = (pal, fn) => { const f = FXR().KU; if (f) f(pal, fn); }, KFa = (l, ly, d, st) => { const f = FXR().KFa; return f && f(l, ly, d, st); }, rgb = (c, a) => 'rgba(' + c + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')', TAU = 6.2832, rnd = G.FN.rnd, kk = G.FN.hhAt;
  const AFX = () => (G.AFX || { play: (a, b, o) => { if (o && o.fb) o.fb(); return false; }, fr: () => false, ok: () => false, pre: () => {} });   /* r3.197.0：手繪素材播放器（88_rune 提供） */
  const fxT = {}; const every = (id, n) => { if ((fxT[id] || 0) > G.t) return false; fxT[id] = G.t + n; return true; };
  /* 童子切「鬼切」：一道血紅斬痕劃過，鬼面浮現後左右裂開 */
  function oniCut(x, y) { /* r3.197.0：鬼切＝前鬼的手繪劈斬（原本程式畫的扁平鬼面） */ if (AFX().play('b_mb_zenki', 'zenki_cleave_slash', { x, y: y - kk(y) * 0.6, size: kk(y) * 3.4, by: 'w', flip: H.face < 0, tpf: 4, hold: 2 })) { KU('ember', () => { G.KF.scar && G.KF.scar(x, y, 1, 2); G.KF.embers && G.KF.embers(x, y, 0.4, 8, { sp: 1.2, life: 26 }); }); return; }
    KU('ember', () => { const K2 = G.KF; K2.qi({ x, y, z: 0.6, ang: -0.5, len: 3.2, w: 0.06, dur: 2, life: 16, motes: 6 }); K2.scar && K2.scar(x, y, 1, 2); });
    KFa(18, 'o', (c2, u) => { const k = kk(y) * 0.3, q = u / 18, sp = u < 5 ? 0 : (u - 5) / 13, a = 0.8 * Math.min(1, u / 3) * (1 - Math.max(0, q - 0.5) / 0.5); c2.translate(x, y - kk(y) * 0.75);
      for (const sd of [-1, 1]) { c2.save(); c2.translate(sd * k * 0.3 * sp, sd * k * 0.14 * sp); c2.rotate(sd * 0.14 * sp); c2.beginPath(); c2.rect(sd > 0 ? 0 : -k * 1.4, -k * 1.6, k * 1.4, k * 3.2); c2.clip(); c2.globalAlpha = a;
        const face = (sc, col, al) => { c2.fillStyle = rgb(col, al); c2.beginPath(); c2.moveTo(0, -k * 0.75 * sc); c2.bezierCurveTo(k * 0.85 * sc, -k * 0.8 * sc, k * 0.9 * sc, k * 0.2 * sc, k * 0.5 * sc, k * 0.7 * sc); c2.lineTo(0, k * 0.95 * sc); c2.lineTo(-k * 0.5 * sc, k * 0.7 * sc); c2.bezierCurveTo(-k * 0.9 * sc, k * 0.2 * sc, -k * 0.85 * sc, -k * 0.8 * sc, 0, -k * 0.75 * sc); c2.fill(); };
        for (const hd of [-1, 1]) { c2.fillStyle = rgb('40,6,6', 0.8); c2.beginPath(); c2.moveTo(hd * k * 0.34, -k * 0.62); c2.quadraticCurveTo(hd * k * 0.72, -k * 1.1, hd * k * 0.62, -k * 1.5); c2.quadraticCurveTo(hd * k * 0.42, -k * 1.1, hd * k * 0.14, -k * 0.7); c2.fill(); c2.fillStyle = rgb('255,226,190', 1); c2.beginPath(); c2.moveTo(hd * k * 0.36, -k * 0.68); c2.quadraticCurveTo(hd * k * 0.64, -k * 1.08, hd * k * 0.6, -k * 1.4); c2.quadraticCurveTo(hd * k * 0.44, -k * 1.06, hd * k * 0.2, -k * 0.72); c2.fill(); }
        face(1.1, '40,6,6', 0.8); face(1, '196,36,30', 1); face(0.78, '236,80,60', 0.9);
        c2.fillStyle = rgb('255,236,150', 1); for (const hd of [-1, 1]) { c2.beginPath(); c2.moveTo(hd * k * 0.14, -k * 0.2); c2.lineTo(hd * k * 0.52, -k * 0.38); c2.lineTo(hd * k * 0.46, -k * 0.12); c2.fill(); }
        c2.fillStyle = rgb('40,6,6', 0.95); c2.beginPath(); c2.moveTo(-k * 0.38, k * 0.34); c2.quadraticCurveTo(0, k * 0.2, k * 0.38, k * 0.34); c2.quadraticCurveTo(0, k * 0.78, -k * 0.38, k * 0.34); c2.fill(); c2.fillStyle = rgb('255,250,235', 1); for (const hd of [-1, 1]) { c2.beginPath(); c2.moveTo(hd * k * 0.26, k * 0.32); c2.lineTo(hd * k * 0.18, k * 0.6); c2.lineTo(hd * k * 0.1, k * 0.3); c2.fill(); } c2.restore(); } }); }
  /* 與一之弓：目標身上一面扇靶（紅日金扇）一閃後被射穿 */
  function fanMark(e) { /* r3.199.0：與一＝夥伴疾風的手繪「看破」印記在目標身上合攏 */ if (AFX().play('p_hayate_fx', 'read_mark', { tpf: 3, size: kk(e.y) * (e.ratio || 1) * 1.7, at: () => e.st === 'dead' ? null : [e.x, e.y - kk(e.y) * (e.ratio || 1) * 0.55] })) { KU('holy', () => G.KF.glint(e.x, e.y, (e.ratio || 1) * 0.62, 0.5, 12)); return; } KFa(20, 'o', (c2, u) => { if (e.st === 'dead') return; const k = kk(e.y) * 0.34, a = Math.min(1, u / 3) * (1 - Math.max(0, u - 12) / 8), op = Math.min(1, u / 5); c2.translate(e.x, e.y - kk(e.y) * (e.ratio || 1) * 0.62); c2.globalAlpha = a; const a0 = -Math.PI / 2 - 1.05 * op, a1 = -Math.PI / 2 + 1.05 * op;
      const fan = (r, col, al) => { c2.fillStyle = rgb(col, al); c2.beginPath(); c2.moveTo(0, k * 0.5); c2.arc(0, k * 0.5, r, a0, a1); c2.closePath(); c2.fill(); }; fan(k * 1.5, '50,26,6', 0.7); fan(k * 1.4, '236,196,96', 1); fan(k * 1.25, '255,236,170', 1);
      c2.strokeStyle = rgb('150,100,30', 0.8); c2.lineWidth = Math.max(0.6, k * 0.04); for (let i = 0; i <= 6; i++) { const an = a0 + (a1 - a0) * i / 6; c2.beginPath(); c2.moveTo(0, k * 0.5); c2.lineTo(Math.cos(an) * k * 1.4, k * 0.5 + Math.sin(an) * k * 1.4); c2.stroke(); }
      c2.fillStyle = rgb('120,10,10', 0.8); c2.beginPath(); c2.arc(0, -k * 0.34, k * 0.36, 0, TAU); c2.fill(); c2.fillStyle = rgb('226,40,34', 1); c2.beginPath(); c2.arc(0, -k * 0.34, k * 0.31, 0, TAU); c2.fill(); c2.fillStyle = rgb('50,26,6', 1); c2.beginPath(); c2.arc(0, k * 0.5, k * 0.1, 0, TAU); c2.fill(); });
    KU('holy', () => G.KF.glint(e.x, e.y, (e.ratio || 1) * 0.62, 0.5, 12)); }
  /* 往上飄的氣（酒氣、妖氣）：幾縷有尾焰的火形 */
  function vapor(pal, n, life, sz) { /* r3.197.0：妖氣／酒氣＝手繪的火苗圍在腳邊（原本程式畫的火形） */ if (AFX().play('b_ezo', 'fx_heat_embers', { size: kk(H.y) * (0.9 + n * 0.08), by: 'w', anc: 'b', tpf: Math.max(3, Math.round(life / 4)), fin: 3, at: () => [H.x, H.y + kk(H.y) * 0.06] })) return; const W8 = []; for (let i = 0; i < n; i++) W8.push([rnd(-1, 1), rnd(0.6, 1.2), rnd(0, 6), rnd(0, 0.5)]); KFa(life, 'o', (c2, u) => { const k = kk(H.y), w = FXR().wisp; if (!w) return; for (const v of W8) w(c2, H.x + v[0] * k * 0.3 + Math.sin(u * 0.18 + v[2]) * k * 0.08, H.y - k * (0.25 + v[3] + u * 0.03 * v[1]), -Math.PI / 2, k * (sz || 0.09), pal, Math.min(1, u / 4) * (1 - u / life), 0, v[2]); }); }
  let shots = 0; const fox = [];
  const do0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
    const hero = e && e.st !== 'dead' && !(opt && (opt.party || opt.rune)) && !G._bleedTick && !e.kz;
    if (!hero || !Object.keys(ON).length) return do0.apply(this, arguments);
    let m = mult, up = 0; const lo = H.hp < H.hpMax * 0.4;   // r3.94.0：名物增傷改相加（增傷區）
    if (on('dojigiri') && ONI.test(e.type || '')) up += 0.4 * k(ON.dojigiri);
    if (on('shuten') && lo) up += 0.4 * k(ON.shuten);
    if (on('yukionna') && e.st2 && (e.st2.frz > 0 || e.st2.frb > G.t)) up += 0.3 * k(ON.yukionna);
    if (on('yoichi') && !e._yoichi) { e._yoichi = 1; fc = true; up += 0.5 * k(ON.yoichi); try { fanMark(e); } catch (x) {} }
    G.DZ.add(up);
    const n0 = G.NUMS.length, h0 = e.hp, r = do0.call(this, e, m, big, fc, opt); if (!(e.hp < h0)) return r;
    const nm = G.NUMS[G.NUMS.length - 1], crit = G.NUMS.length > n0 && nm && nm.crit, V = VX();
    try {
      if (on('dojigiri') && big && G.PROC('m_doji', 30) && Math.random() < 0.25) { oniCut(e.x, e.y); area(e.x, e.y, HH() * 1.3, 0.6 * k(ON.dojigiri)); }
      if (on('raikiri') && crit && G.PROC('m_rai', 0) && ready('rai', 1)) { KU('moon', () => { const K2 = G.KF, kq = kk(e.y), hq = kk(H.y); const ex = e.x, ey = e.y; AFX().play('b_izanami', 'izanami_thunder', { x: ex, y: ey + kq * 0.08, size: kq * 5, by: 'h', anc: 'b', tpf: 3, hold: 2, fb: () => KU('moon', () => G.KF.bolt(ex + rnd(-0.4, 0.4) * kq, ey - 6 * kq, ex, ey - 0.2 * kq, 16, 3, 3)) }); K2.light(e.x, e.y, 1.4, 16, 0.7, 0.5); K2.puff(e.x, e.y, 0.9); K2.scar && K2.scar(e.x, e.y, 1, 1.5); AFX().play('b_raiju', 'raijuo_electric_burst', { size: hq * 1.1, tpf: 3, at: () => [H.x + H.face * hq * 0.55, H.y - hq * 0.65] }); });   /* r3.197.0：雷切＝手繪落雷＋刀上手繪電光 */ rdmg(e, 0.5 * k(ON.raikiri), true); }   /* 雷切：粗雷落下＋刀上殘留電弧 */
      if (on('tonbo') && G.PROC('m_tonbo', 15)) { const f = Math.sign(e.x - H.x) || H.face; let b = null, bd = 99; for (const q of G.E) if (alive(q) && q !== e && (q.x - e.x) * f > 0 && Math.abs(q.x - e.x) < bd && Math.abs(q.y - e.y) < 30) { bd = Math.abs(q.x - e.x); b = q; } if (b) { rdmg(b, 0.6 * k(ON.tonbo)); if (every('tonbo', 6)) { const x0 = e.x, x1 = b.x, y0 = e.y, z = 0.55; const kq = kk(y0), sx = x0 - f * kq * 0.9, ex = x1 + f * kq * 0.2; /* r3.199.0：蜻蛉切＝里歐「惡魔之槍」的手繪長槍，轉成水平、順著出槍方向從目標穿到後面那隻 */ AFX().play('lv_demonslance', null, { fr: [4, 9], tpf: 2, hold: 2, size: kq * 3.4, by: 'w', ang: -0.7, flip: f < 0, at: u => { const q = Math.min(1, u / 7); return [sx + (ex - sx) * (1 - (1 - q) * (1 - q)), y0 - z * kq]; }, fb: () => KU('lance', () => G.KF.qi({ x: (x0 + x1) / 2, y: y0, z, ang: 0, len: Math.abs(x1 - x0) / kq + 0.8, w: 0.045, dur: 2, life: 10, motes: 2 })) }); KU('lance', () => { const K2 = G.KF; K2.pierce && K2.pierce(x1 + f * 0.25 * kk(y0), y0 - z * kk(y0), f, 0, 0.7); }); } } }   /* 蜻蛉切：一道細槍光穿過目標刺進後面那隻 */
      if (on('mikazuki') && crit && G.PROC('m_mika', 30) && Math.random() < 0.2) G.STORY.later(6, () => { if (!alive(e)) return; { const f = Math.sign(e.x - H.x) || 1, ex = e.x, ey = e.y, kq = kk(ey); /* r3.199.0：三日月＝里歐「月閃光」的手繪新月 */ AFX().play('lv_gessenkou', null, { x: ex - f * kq * 0.25, y: ey - kq * 0.6, fr: [3, 12], tpf: 2, size: kq * 3.6, by: 'w', flip: f < 0, tint: '255,206,96', fb: () => KU('lance', () => G.KF.smear({ x: ex - f * 0.9 * kq, y: ey, f, cy: 0.6, r: 1.2, sq: 0.9, a0: -1.2, a1: 1.2, w: 0.42, dur: 3, life: 18, tier: 2, trail: 2.4 })) }); KU('holy', () => { G.KF.glint(ex, ey, 0.6, 0.45, 12); G.KF.light(ex, ey, 1.2, 14, 0.5, 0.5); }); } rdmg(e, 0.7 * k(ON.mikazuki), true); });   /* 三日月：追加的一斬是金色新月 */
      if (on('iwatoshi') && big && G.PROC('m_iwa', 0) && ready('iwa', 4)) { KU('lance', () => { const K2 = G.KF, kq = kk(e.y); const ex = e.x, ey = e.y; AFX().play('lv_granddasher', null, { x: ex, y: ey, size: kq * 5.4, by: 'w', anc: [0.5, 0.79], tpf: 3, fb: () => KU('lance', () => { const K3 = G.KF; K3.crack(ex, ey, 2.0, 90, true); K3.rocks(ex, ey, 22, 2.0); for (let i = 0; i < 8; i++) { const an = i / 8 * TAU; K3.puff(ex + Math.cos(an) * 1.4 * kq, ey + Math.sin(an) * 0.55 * kq, 1.4); } }) }); K2.light(e.x, e.y, 2, 18, 0.5, 0.2); });   /* r3.197.0：岩融＝里歐「地裂」的手繪岩柱 */ SC.shake = Math.max(SC.shake || 0, 9); area(e.x, e.y, HH() * 1.4, 1.6 * k(ON.iwatoshi)); }   /* 岩融：比震地更大的地裂、岩塊、塵柱 */
      if (on('inatomi') && G.PROC('m_ina', 0) && ++shots % 5 === 0) { const bx = e.x, by = e.y, B = G.KF && G.KF.boom; /* r3.199.0：稻富＝手繪爆炸一大三小連環引爆 */ if (AFX().play('x2_core', 'fx_blast', { x: bx, y: by + kk(by) * 0.1, size: kk(by) * 2.6, by: 'h', anc: 'b', tpf: 3 })) { for (let i = 0; i < 3; i++) AFX().play('x2_core', 'fx_blast', { x: bx + rnd(-1, 1) * kk(by), y: by + rnd(-0.25, 0.3) * kk(by), size: kk(by) * rnd(1.3, 1.8), by: 'h', anc: 'b', tpf: 3, delay: 4 + i * 4 }); SC.shake = Math.max(SC.shake || 0, 6); } else if (B) { B(null, bx, by, 1.5); for (let i = 0; i < 3; i++) G.STORY.later(3 + i * 3, () => B(null, bx + rnd(-1, 1) * kk(by), by + rnd(-0.3, 0.3) * kk(by), 0.9)); } else G.VX && G.VX.s2 && G.VX.s2('fx_blast', { x: bx, y: by, k: 1.2, life: 26 }); area(e.x, e.y, HH() * 1.2, 0.5 * k(ON.inatomi)); }   /* 稻富：火藥連環引爆 */
      if (on('yukionna') && G.PROC('m_yuki', 30, e) && Math.random() < 0.2 && G.RUNE && G.RUNE.frost) { G.RUNE.frost(e); if (every('yuki', 12)) { const hx = H.x + H.face * kk(H.y) * 0.4, hy = H.y - kk(H.y) * 0.6, Fl = []; for (let i = 0; i < 6; i++) Fl.push([rnd(-0.3, 0.3), rnd(-0.3, 0.3), rnd(0, 6)]); if (!AFX().play('p_shion_fx', 'freeze_snap', { size: kk(H.y) * 0.8, by: 'h', tpf: 3, at: () => [H.x + H.face * kk(H.y) * 0.45, H.y - kk(H.y) * 0.55] })) KFa(26, 'o', (c2, u) => { const kq = kk(H.y), sn = FXR().snow; if (!sn) return; for (const fl of Fl) sn(c2, hx + fl[0] * kq + H.face * u * kq * 0.012, hy + fl[1] * kq + u * kq * 0.008, kq * 0.06, u * 0.08 + fl[2], Math.min(1, u / 4) * (1 - u / 26)); }); KU('moon', () => G.KF.puff(hx, H.y, 0.5, 22)); } }   /* 雪女：手邊飄出雪花與白息 */
    } catch (x) { console.warn('meibutsu', x); }
    try {
      if (on('muramasa') && every('mura', 40)) vapor('mura', 4, 26, 0.08);   /* 村正：出手時刀身帶暗紅妖氣 */
    } catch (x) { console.warn('meibutsu fx', x); }
    return r; };
  /* ---------- 受傷 ---------- */
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { if (on('muramasa')) atk *= 1.15; if (on('shuten') && H.hp < H.hpMax * 0.4) atk *= 0.75;
    const h0 = H.hp, r = hh0.call(this, atk, srcX);
    if (on('akaito') && H.hp < h0) { let b = null, bd = 200; for (const q of G.E) if (alive(q)) { const d = Math.abs(q.x - (srcX === undefined ? H.x : srcX)) + Math.abs(q.y - H.y); if (d < bd) { bd = d; b = q; } }
      if (b && G.t >= (AKA.cd || 0)) { AKA.cd = G.t + 18; const m = 0.6 * k(ON.akaito) * (h0 - H.hp) / Math.max(1, R.S.atk); akaShot(b, m); } }   /* r3.748.0：赤糸威＝鎧上射出一團紅光粒子飛回攻擊者炸開（0.3 秒一次）；原本把紅繩圖拉長到攻擊者，距離遠時糊成一條粗紅帶 */
    if (on('muramasa') && H.hp < h0 && every('mura2', 20)) vapor('mura', 6, 22, 0.1);   /* 村正：受傷時妖氣反噬 */
    return r; };
  /* ---------- 擊殺 ---------- */
  let oniSt = 0; const ok0 = R.onKill; R.onKill = function (e) { ok0.apply(this, arguments); if (!on('onimaru') || (e && e.kz)) return; H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.05); try { if (e && AFX().ok('b_ezo', 'fx_heat_embers')) { G.STORY.later(18, () => { vapor('sake', 4, 24); KU('ember', () => G.KF.glint(H.x + H.face * kk(H.y) * 0.4, H.y, 0.6, 0.4 + 0.12 * oniSt, 12)); }); } else if (e) { const sx = e.x, sy = e.y - kk(e.y) * 0.5; KFa(18, 'o', (c2, u) => { const w = FXR().wisp; if (!w) return; const q = u / 18, e2 = q * q, tx = H.x + H.face * kk(H.y) * 0.4, ty = H.y - kk(H.y) * 0.6, x = sx + (tx - sx) * e2, y = sy + (ty - sy) * e2 - Math.sin(q * Math.PI) * kk(H.y) * 0.5; w(c2, x, y, Math.atan2(ty - sy, tx - sx), kk(H.y) * 0.1, 'sake', 1 - Math.max(0, q - 0.8) / 0.2, 0, sx); }); G.STORY.later(18, () => KU('ember', () => { G.KF.glint(H.x + H.face * kk(H.y) * 0.4, H.y, 0.6, 0.4 + 0.12 * oniSt, 12); G.KF.light(H.x, H.y, 0.9, 14, 0.5, 0.6); })); } } catch (x) {}   /* 鬼丸：魂被吸進刀身，刀上一閃（層數越多越亮） */
    oniSt = (G.BUFF.list('atk').some(q => q.src === 'onimaru') && oniSt < 3) ? oniSt + 1 : 1; G.BUFF.add('atk', Math.round(12 * oniSt * k(ON.onimaru)), 480, 'onimaru'); };
  /* ---------- 每格：天狗、河童、九尾 ---------- */
  let wasDodge = false, tk = 0;
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); tk++; if (G.mode !== 'play' || !Object.keys(ON).length) return;
    if (tk % 30 === 1) { const L = []; if (on('dojigiri')) L.push('b_mb_zenki'); if (on('raikiri')) L.push('b_izanami', 'b_raiju'); if (on('iwatoshi')) L.push('lv_granddasher'); if (on('yukionna') || on('kappa')) L.push('p_shion_fx'); if (on('muramasa') || on('shuten') || on('onimaru')) L.push('b_ezo'); if (on('kyubi')) L.push('b_kyubi'); if (on('tonbo')) L.push('lv_demonslance'); if (on('mikazuki')) L.push('lv_gessenkou'); if (on('akaito')) L.push('b_katashiro'); if (on('yoichi')) L.push('p_hayate_fx'); AFX().pre(L); }   /* r3.197.0：身上名物用到的手繪素材先備好 */
    const dg = !!(H.act && /dodge|dash/.test(H.act.kind || '')); if (dg && !wasDodge && on('tengu')) { G.BUFF.add('mspd', Math.round(30 * k(ON.tengu)), 180); G.BUFF.add('nextCrit', 100, 180); try { const x0 = H.x, y0 = H.y, Ft = []; for (let i = 0; i < 7; i++) Ft.push([rnd(0, TAU), rnd(0.3, 0.9), rnd(0, 6)]); KU('gale', () => { G.KF.puff(x0, y0, 1.0, 20); G.KF.leaves(x0, y0, 0.3, 6, { sp: 2, life: 26 }); }); const Bz = G.BOSS, f0 = H.face || 1; if (Bz && Bz.inkFx && Bz.inkFx('WI4', x0 - f0 * kk(y0) * 0.3, y0 - kk(y0) * 0.45, kk(y0) * 1.3, ['#8ad0a0', '#f0fff4', '#14281c'], { f: -f0, life: 300, grow: 0.2, sx0: 0.6, sx1: 1.1, a: 0.7 })) { /* r3.628.0：原本在起點留一個循環兩次的旋風（skill_wind_vortex_a）→ 改成一道往後散的短風痕＋落葉 */ } else KFa(30, 'o', (c2, u) => { const kq = kk(y0), ft = FXR().feather; if (!ft) return; for (const v of Ft) { const an = v[0] + u * 0.14, r = kq * v[1] * (0.4 + u * 0.03); ft(c2, x0 + Math.cos(an) * r, y0 - kq * (0.2 + u * 0.022) + Math.sin(an) * r * 0.35, an + v[2], kq * 0.09, Math.min(1, u / 3) * (1 - u / 30)); } }); } catch (x) {} }   /* 天狗：閃避後腳下旋風捲起黑羽 */ wasDodge = dg;
    if (on('kappa') && tk % 300 === 0 && H.hp > 0 && H.hp < H.hpMax) { const v = Math.round(H.hpMax * 0.03 * k(ON.kappa)); H.hp = Math.min(H.hpMax, H.hp + v); G.NUMS.push({ x: H.x, y: H.y - HH() - 10, v: '+' + v, heal: true, t: 0 }); try { if (AFX().play('p_shion_fx', 'heal_main', { size: kk(H.y) * 1.7, by: 'w', anc: [0.5, 0.82], tpf: 4, at: () => [H.x, H.y] })) throw 0; const Dp = []; for (let i = 0; i < 5; i++) Dp.push([rnd(-0.25, 0.25), i * 3]); KFa(30, 'o', (c2, u) => { const kq = kk(H.y), dr = FXR().droplet; if (!dr) return; for (const d of Dp) { const t = u - d[1]; if (t < 0 || t > 14) continue; dr(c2, H.x + d[0] * kq, H.y - kq * (1.5 - t * 0.04), kq * 0.05, 1 - Math.max(0, t - 10) / 4); } }); G.VX && G.VX.ring && G.VX.ring({ x: H.x, y: H.y, r0: 0.1, r1: 0.9, life: 26, col: '150,225,240', lw: 0.08 }); } catch (x) {} }   /* 河童：頭上水滴落下，腳邊一圈水紋 */
    if (on('shuten') && H.hp > 0 && H.hp < H.hpMax * 0.4 && tk % 24 === 0) vapor('sake', 3, 30, 0.085);   /* 酒吞：低血時身上酒氣蒸騰 */
    if (on('kyubi') && tk % 480 === 0 && G.E.some(alive)) for (let i = 0; i < 3; i++) fox.push({ x: H.x, y: H.y - HH() * 0.8, t: 0, i, e: null });
    for (let i = fox.length - 1; i >= 0; i--) { const f = fox[i]; f.t++; if (!alive(f.e)) { let b = null, bd = 600; for (const q of G.E) if (alive(q)) { const d = Math.hypot(q.x - f.x, q.y - f.y); if (d < bd) { bd = d; b = q; } } f.e = b; }
      if (!f.e || f.t > 120) { fox.splice(i, 1); continue; } const tx = f.e.x, ty = f.e.y - HH() * 0.5 * S(f.e.y), a = Math.min(1, 0.05 + f.t * 0.01); if (f.t < 14) { f.x += Math.cos(f.i * 2.1) * 3; f.y -= 2; } else { f.x += (tx - f.x) * a; f.y += (ty - f.y) * a; }
      if (Math.hypot(tx - f.x, ty - f.y) < 14) { rdmg(f.e, 1.2 * k(ON.kyubi)); fox.splice(i, 1); } } };
  const df0 = G.drawFx; G.drawFx = function (Z) { const r = df0.apply(this, arguments); if (fox.length) { ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.globalCompositeOperation = 'source-over'; for (const f of fox) { const w = FXR().wisp, an = f.e ? Math.atan2((f.e.y - HH() * 0.5 * S(f.e.y)) - f.y, f.e.x - f.x) : -Math.PI / 2; const a2 = f.t < 14 ? -Math.PI / 2 : an, lf = Math.cos(a2) < -0.01; if (!AFX().fr('b_kyubi', 'kyubi_fox_fire', 1 + Math.floor(f.t / 4) % 2, f.x, f.y, { size: kk(f.y) * 1.25, by: 'w', ang: lf ? Math.PI - a2 : a2, flip: lf }) && w) w(ctx, f.x, f.y, a2, kk(f.y) * 0.1, 'kyubi', 1, 1, f.i * 2); }   /* r3.196.0：九尾狐火＝青白、有狐耳狐眼、拖尾焰（原本一顆光點） */
      ctx.restore(); }
    return r; };
  if (G.GROW && G.GROW.spdBonus) { const sb0 = G.GROW.spdBonus; G.GROW.spdBonus = function () { return sb0.apply(this, arguments) + (G.BUFF ? G.BUFF.get('mspd') + G.BUFF.get('spd') : 0); }; }   /* r3.313.0：'spd' 增益（夥伴疾風陣、身法輕身）原本沒生效 */
  /* ---------- 來源 ---------- */
  if (G.BOSS) { const oe0 = G.BOSS.onEnd; G.BOSS.onEnd = function (enc) { oe0 && oe0(enc); try { if (!enc || (G.KASSEN && G.KASSEN.c)) return; const id = enc.id || '', lv = Math.max(R.d().lv, enc.lv || 1);
      if (/^h_/.test(id)) { const f = G.SAVE.data.flags, key = 'uq_' + id; if (!f[key]) { f[key] = 1; G.SAVE.markDirty(); drop(lv, undefined, undefined, '隱藏王首勝'); } else if (Math.random() < 0.1) drop(lv); return; }
      const dun = SC.def && SC.def.dungeon; if (Math.random() < (dun ? 0.08 : 0.05)) drop(lv, undefined, undefined, dun ? '副本頭目' : '頭目'); } catch (x) { console.warn('uq drop', x); } }; }
  G.MEIBUTSU = { UQ, UK, make, drop, ON: () => ON };
}));

/* ■ 138_feather
 * 說明    : 鎌鼬之羽（名物飾品 kama_feather）：裝備技「鎌鼬助陣」，喚來鎌鼬三兄弟。
 *           ・取得：完成第 1 章「鎌鼬的巡山」（c1_b_patrol）時給一件；舊存檔已有羽毛的進遊戲補一件（flags.kamaIt＝給過了）。飾品欄空著就直接戴上。
 *           ・使用：257 的裝備技鍵。冷卻 60 秒；第 1 章選「餵小鼬」者 30 秒。
 *           ・三兄弟依傳說分工依序出手：
 *             長兄　衝到敵群旋風斬：範圍內敵人受 0.8 倍傷害＋暈眩 1 秒（頭目／精英 0.4 秒）
 *             次兄　風刃連斬 3 下：每下 1.0 倍傷害
 *             三弟　回到隊伍塗藥：主角與所有夥伴（含倒地者以外）回復 15% 生命
 *             傷害以主角攻擊計算，對頭目減半。附近沒有敵人時只塗藥；沒敵人且全員滿血則不發動、不進冷卻。
 *           ・美術：用頭目圖集 b_kama 的跑、旋、風、藥動作與特效（kama_spin_wake／kama_storm_cuts／kama_medicine_fog），消失時噴翠羽零件。
 *           ・效能：b_kama 第一次用時才載入；同時只會有一組召喚。
 * 依賴    : 26_boss（b_kama 圖集）、49_party（PARTY.list）、53_quest（QST.isDone／choice）、76_vfx（VX.custom）、130_icons（burst）、100_meibutsu（UQ／make）、257_eqskill（ESK.L）。
 */
G.MOD(1330, '138_feather', (function () {
  'use strict';
  const SC = G.SC, H = G.H, HH = G.FN.hh, S = G.FN.depth, A = G.ANIM, F = G.FN.flags, ctx = G.ctx;
  const fed = () => !!(G.QST && G.QST.choice && G.QST.choice('c1_weasel') === 'feed');
  const MB = G.MEIBUTSU, on = () => !!MB.ON().kama_feather;
  MB.UQ.kama_feather = ['鎌鼬之羽', 'charm', null, ['spd', 'cdr', 'hp'], [['kon', 2]], '裝備技「鎌鼬助陣」：喚來鎌鼬三兄弟助戰'];
  let run = null, ld = 0, tk = 0;
  const U = () => { const u = A.get('b_kama'); if (!u && !(A.wait && A.wait.b_kama)) {   /* r3.127.2：圖集被記憶體管理釋放後要能重新載入（原本 ld 卡在 1 → 永遠「風還在聚集」） */ ld = 1; try { const q = A.load('b_kama'); if (q && q.catch) q.catch(() => { ld = 0; }); } catch (e) { ld = 0; } } return u; };
  /* ---------- 敵人 ---------- */
  const alive = G.FN.alive;   /* r3.541：訓練場的怪也打 */
  function target() { let best = null, bd = 620; for (const e of G.E) { if (!alive(e)) continue; const d = Math.hypot(e.x - H.x, (e.y - H.y) * 1.6); if (d < bd) { bd = d; best = e; } } return best; }
  const inR = (x, y, r) => G.E.filter(e => alive(e) && Math.hypot(e.x - x, (e.y - y) * 1.6) < r * S(y));
  const big = e => !!(e.bb || e.boss || e.elite);
  function hitAll(x, y, r, m, stun) { for (const e of inR(x, y, r)) { const k = (e.bb || e.boss) ? 0.5 : 1; G.damageOni(e, m * k, true); if (stun) { e.stun = Math.max(e.stun || 0, big(e) ? 24 : 60); } } }
  const team = () => [H].concat((G.PARTY && G.PARTY.list || []).filter(P => P.st !== 'down' && P.hp > 0));
  const hurt = () => team().some(q => q.hp < q.hpMax);
  /* ---------- 召喚 ---------- */
  /* 現在不能叫的原因（不發動、不進冷卻） */
  const can = () => run || ((G.BOSS && G.BOSS.allies) || []).some(e => e.id === 'kama') ? '三兄弟已經在這裡了' : !U() ? '風還在聚集……' : !target() && !hurt() ? '附近沒有敵人，大家也都沒受傷' : '';
  function use() { const tg = target(), side = H.face || 1, tx = tg ? tg.x : H.x + side * 90, ty = tg ? tg.y : H.y;
    const mkA = (id, sz, dl, sx, sy) => ({ kamaF: 1, id, sz, dl, x: sx, y: sy, clip: 'run', ft: 0, face: -side, a: 0 });
    run = { t: 0, tg, tx, ty, sc: SC.id, dur: DUR(), A: [mkA('kama1', 1.0, 0, H.x - side * 60, H.y - 10), mkA('kama2', 0.95, 14, H.x - side * 80, H.y + 12), mkA('kama3', 0.85, 28, H.x - side * 50, H.y + 24)] }; G.NPC.push(...run.A);   // r3.142.0：進角色層
    if (G.ICO && G.ICO.burst) G.ICO.burst({ x: H.x, y: H.y }, 'fxp_feather_jade', 5, { z: 0.8 });
    G.AU && G.AU.sfx && G.AU.sfx('magic'); G.UI.toast('鎌鼬三兄弟，借風而來！（' + DUR() / 60 + ' 秒）'); }
  const fxL = [];
  function fx(n, x, y, s, life) { const u = U(), r = u && u.act[n]; if (!r) return; fxL.push({ r, x, y, s, t: 0, life: life || r.f.length * 4 }); }
  function moveTo(a, x, y, sp) { const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy); if (d < sp) { a.x = x; a.y = y; return true; } a.x += dx / d * sp; a.y += dy / d * sp; if (Math.abs(dx) > 2) a.face = dx > 0 ? 1 : -1; return false; }
  /* r3.122.0：三兄弟留場 12 秒（餵過小鼬 15 秒），各自循環出手；沒敵人時跟在主角身邊；換地圖消失 */
  const DUR = () => (fed() ? 15 : 12) * 60;
  function heal(p) { for (const q of team()) { if (q.hp >= q.hpMax) continue; const v = Math.round(q.hpMax * p); q.hp = Math.min(q.hpMax, q.hp + v); G.NUMS && G.NUMS.push({ x: q.x, y: q.y - HH() * S(q.y), v: '+' + v, t: 0, col: '#8fe0a0' }); } }
  function step() { if (++tk % 60 === 0) { grant(); if (on()) U(); }   /* 戴著就先載好圖集 */ if (!run) return; const R = run, t = ++R.t, k = HH() * S(H.y), sp = k * 0.09;
    if (R.sc !== SC.id) { end(); return; }
    if (!R.tg || !alive(R.tg)) { R.tg = target(); } if (R.tg) { R.tx = R.tg.x; R.ty = R.tg.y; }
    const [a1, a2, a3] = R.A, live = t < R.dur;
    for (const a of R.A) { if (t > a.dl) a.a = live ? Math.min(1, a.a + 0.12) : Math.max(0, a.a - 0.08); a.ft++; if (a.busy > 0 && --a.busy === 0) { a.clip = 'run'; a.ft = 0; } if (a.cd > 0) a.cd--; }
    const follow = (a, ox, oy) => { if (a.busy > 0) return; if (moveTo(a, H.x - (H.face || 1) * k * ox, H.y + oy, sp)) { if (a.clip !== 'idle') { a.clip = 'idle'; a.ft = 0; } a.face = H.face || 1; } else a.clip = 'run'; };
    if (live && R.tg) {
      /* 長兄：追上目標 → 旋風斬（擊暈），每 3 秒 */
      if (t > a1.dl && !(a1.busy > 0)) { const s1 = a1.x < R.tx ? -1 : 1; if (moveTo(a1, R.tx + s1 * k * 0.6, R.ty + 8, sp) && (a1.face = -s1, !(a1.cd > 0))) { a1.cd = 180; a1.busy = 30; a1.clip = 'spin'; a1.ft = 0; fx('kama_spin_wake', R.tx, R.ty, 1, 30); hitAll(R.tx, R.ty, k * 1.1, 0.8, 1); SC.shake = Math.max(SC.shake || 0, 4); } else if (!(a1.busy > 0)) { const w = Math.hypot(a1.x - R.tx - s1 * k * 0.6, a1.y - R.ty - 8) < sp + 1 ? 'idle' : 'run'; if (a1.clip !== w) { a1.clip = w; a1.ft = 0; } } }
      /* 次兄：繞到另一側 → 風刃三連，每 2.5 秒 */
      if (t > a2.dl && !(a2.busy > 0)) { const s2 = a1.x < R.tx ? 1 : -1; if (moveTo(a2, R.tx + s2 * k * 0.65, R.ty + 14, sp) && (a2.face = -s2, !(a2.cd > 0))) { a2.cd = 150; a2.busy = 34; a2.go = t; a2.gx = R.tx; a2.gy = R.ty; a2.clip = 'storm'; a2.ft = 0; fx('kama_storm_cuts', R.tx, R.ty, 1.1, 34); } else if (!(a2.busy > 0)) { const w = Math.hypot(a2.x - R.tx - s2 * k * 0.65, a2.y - R.ty - 14) < sp + 1 ? 'idle' : 'run'; if (a2.clip !== w) { a2.clip = w; a2.ft = 0; } } }
    } else if (live) { if (t > a1.dl) follow(a1, 0.6, -10); if (t > a2.dl) follow(a2, 0.85, 12); }
    if (a2.go && [4, 13, 22].includes(t - a2.go)) { hitAll(a2.gx, a2.gy, k * 1.2, 1.0, 0); G.AU && G.AU.sfx && G.AU.sfx('hit'); }
    /* 三弟：跟在主角身邊；第一次 15%，之後每 4 秒 5%（有人受傷才塗） */
    if (live && t > a3.dl) { if (!(a3.busy > 0)) follow(a3, -0.35, 6);
      if (!(a3.cd > 0) && (!a3.heal || hurt()) && Math.hypot(a3.x - H.x, a3.y - H.y) < k * 0.8) { a3.cd = 240; a3.busy = 40; a3.clip = 'heal'; a3.ft = 0; a3.face = -(H.face || 1); fx('kama_medicine_fog', H.x, H.y, 1, 40); heal(a3.heal ? 0.05 : 0.15); a3.heal = t; } }
    if (t === R.dur + 2 && G.ICO && G.ICO.burst) G.ICO.burst({ x: (a1.x + a2.x + a3.x) / 3, y: H.y }, 'fxp_feather_jade', 6, { z: 0.6 });
    if (t > R.dur + 16) end(); }
  function end() { if (run) G.NPC = G.NPC.filter(n => !n.kamaF); run = null; }
  /* ---------- 繪製（特效層） ---------- */
  function clipOf(u, a) { return u.act[a.id + '_' + a.clip + '_left3q'] || u.act[a.id + '_run_left3q'] || u.act[a.id + '_idle_left3q']; }
  const VH = {};
  function vh(u, id) { if (VH[id]) return VH[id]; const r = u.act[id + '_idle_left3q']; if (!r) return 200; const L = r.f.map(f => f[5]).sort((p, q) => p - q); return (VH[id] = L[L.length >> 1]); }
  function drawFx() { const u = A.get('b_kama'); if (!u) return;   // r3.142.0：特效畫在角色上方
    for (let i = fxL.length - 1; i >= 0; i--) { const q = fxL[i]; q.t++; if (q.t > q.life) { fxL.splice(i, 1); continue; } const f = q.r.f[Math.min(q.r.f.length - 1, Math.floor(q.t / q.life * q.r.f.length))], s = S(q.y);
      const sz = HH() * s * q.s * 1.25 / vh(u, 'kama1'), al = Math.min(1, (q.life - q.t) / 8); A.draw(u, f, q.x, q.y, sz, false, al); ctx.save(); ctx.globalCompositeOperation = 'lighter'; A.draw(u, f, q.x, q.y, sz, false, al * 0.55); ctx.restore(); } }   /* r3.154.0：三兄弟特效放大 25%＋發光層（原本太淡） */
  function drawOne(a) { const u = A.get('b_kama'); if (!u || a.a <= 0) return; { const r = clipOf(u, a); if (!r) return; const f = r.f[Math.floor(a.ft / 4) % r.f.length], s = S(a.y), sc = HH() * s * a.sz / vh(u, a.id);
      if (G.shE) G.shE(ctx, a.x, a.y, HH() * s * 0.22, HH() * s * 0.06, null, 1 * (0.3 * a.a));
      A.draw(u, f, a.x, a.y, sc, a.face > 0, a.a); } }
  /* ---------- 取得 ---------- */
  function grant() { const f = F(), R = G.RPG; if (f.kamaIt || (G.TK && G.TK.LIVE && G.TK.LIVE.on) || !(f.kamaFeather || (G.QST && G.QST.isDone && G.QST.isDone('c1_b_patrol')))) return; const d = R.d(); if (d.bag.length >= d.bagMax) return;   /* 背包滿了先不給，等有空位 */
    const it = MB.make('kama_feather', R.effLv ? R.effLv() : d.lv); if (!it) return; f.kamaIt = 1; R.addItem(it); const w = !d.eq.charm; if (w) R.equip(d.bag.indexOf(it)); G.SAVE.markDirty(); G.UI.banner('獲得　鎌鼬之羽', w ? '飾品，已戴上' : '飾品，已放進背包'); }
  /* ---------- 裝備技 ---------- */
  (function es() { const E = G.ESK; if (!E || !E.L) return G.WAIT(es, 80); if (!E.L.some(s => s.id === 'kama')) E.L.push({ id: 'kama', n: '鎌鼬助陣', src: '鎌鼬之羽', get cd() { return fed() ? 30 : 60; }, ok: on, can, run: use }); })();
  /* 圖示 */
  (function ic() { const R = G.RPG; if (!R || !R.icon || !G.IC2) return G.WAIT(ic, 100); const i0 = R.icon; R.icon = it => it && it.uq === 'kama_feather' ? 'item_key_kama_feather' : i0(it); })();
  (function hk() { if (!G.STORY || !G.STORY.step || !G.VX || !G.VX.custom) return G.WAIT(hk, 60); const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); try { step(); } catch (e) { console.warn('feather', e); run = null; } }; })();
  (function hkD() { if (!G.drawFx || !G.drawNpc) return G.WAIT(hkD, 60); const d0 = G.drawFx; G.drawFx = function () { const r = d0.apply(this, arguments); try { drawFx(); } catch (e) { console.warn('featherD', e); } return r; };
    const dn0 = G.drawNpc; G.drawNpc = function (n) { if (!n.kamaF) return dn0.apply(this, arguments); try { drawOne(n); } catch (e) { console.warn('featherD', e); } }; })();   /* r3.142.0：三兄弟在角色層（依前後排序） */
  G.FEATHER = { use, can, state: () => run };
}));

/* ■ 256_items
 * 說明    : 一、貨幣（rpg.vpk 獵魔徽章、rpg.olk 神諭石）
 *               ・德古拉：第一次打贏 +30；之後每天第一次 +10、再來每次 +5。新娘、狼人首領第一次打倒各 +5。每天上限 50。
 *               ・希臘：野外三頭目第一次 +10、競技場五位第一次 +15；之後每天第一次 +5、再來每次 +3。野外精英第一次各 +2。每天上限 50。
 *           二、道具（rpg.itm[id]＝數量，每種最多 99）：選單「裝備 › 道具」點了使用。
 *               ・同一種效果不疊加，再用一次重新計時；不同種可同時有。時間只在遊戲進行中扣（對話、選單、過場不扣），存在 rpg.ibuf。
 *               ・效果：經驗、職業經驗、武器熟練、金錢、掉寶＋移速、攻防、對吸血鬼系增傷、倒下自動站起一次。
 *           三、兌換：亞瑟（E02，vp_end 後「獵魔兌換」）、雅典娜（O04，對話選項）、芙蕾雅（G11 商店「道具」）、妖玉交換所（商品列最後）。
 *           圖示還沒到：道具格先畫字樣（item_* 圖到了自動換）。
 * 依賴    : 07_rpg（gainExp／onKill／S.gf／S.mf）、16_growth（gainJxp、spdBonus）、13_weapons（gainProf）、122_bal（heroDown）、26_boss（onEnd）、
 *           08_menu／16_growth（背包分頁 M.OPTS）、21_shop（S.xrows）、04_ui（左上）
 */
G.MOD(2380, '256_items', (function () {
  'use strict';
  const R = G.RPG, B = G.BOSS; if (!R) return;
  const d = () => R.d(), F = G.FN.flags, H = G.H, ctx = G.ctx, MIN = 3600;
  const say = G.FN.say, nar = G.FN.nar;
  /* ---------- 貨幣 ---------- */
  const CUR = { vpk: '獵魔徽章', olk: '神諭石', eiyu: '英靈之證', yg: '妖玉' };
  const coin = k => d()[k] || 0;
  function give(k, n, why, daily) { const f = F(), r = d(); if (daily) { const day = new Date().toDateString(); if (f[k + 'Day'] !== day) { f[k + 'Day'] = day; f[k + 'Today'] = 0; } n = Math.max(0, Math.min(n, 50 - (f[k + 'Today'] || 0))); if (!n) { G.UI.toast('今天的' + CUR[k] + '已經拿滿了'); return; } f[k + 'Today'] = (f[k + 'Today'] || 0) + n; }
    r[k] = (r[k] || 0) + n; G.SAVE.markDirty(); G.STORY.later(110, () => G.UI.banner(CUR[k] + ' +' + n, why + '　持有 ' + r[k])); }
  const dayFirst = k => { const f = F(), day = new Date().toDateString(); return f[k + 'D1'] !== day ? (f[k + 'D1'] = day, true) : false; };
  const OLF = ['ol_minotaur', 'ol_medusa', 'ol_chimera'], OLA = ['ol_nemean_lion', 'ol_sphinx', 'ol_polyphemus', 'ol_athena', 'ol_zeus'];
  if (B) { const oe0 = B.onEnd; B.onEnd = function (enc) { const r = oe0 && oe0.apply(this, arguments); try { const id = enc && enc.id; if (!id || enc.ally) return r; const f = F(), nm = (B.DEF && B.DEF[id] && B.DEF[id].name) || '';
      if (id === 'vp_dracula') { if (!f.vpk_win) { f.vpk_win = 1; give('vpk', 30, '初次擊敗德古拉', true); } else give('vpk', dayFirst('vpk') ? 10 : 5, '擊敗德古拉', true); }
      else if (OLF.includes(id) || OLA.includes(id)) { if (!f['olk_' + id]) { f['olk_' + id] = 1; give('olk', OLF.includes(id) ? 10 : 15, '初次擊敗' + nm, true); } else give('olk', dayFirst('olk') ? 5 : 3, '擊敗' + nm, true); }
    } catch (x) { console.warn('coin', x); } return r; }; }
  (function hk() { const ST = G.STORY; if (!ST || !ST.onKill) return G.WAIT(hk, 80); const k0 = ST.onKill.bind(ST); ST.onKill = function (e) { k0(e); try { if (!e || !e.elite) return; const f = F(), t = e.type || '';
      if ((t === 'vp_bride' || t === 'vp_wolf_alpha') && !f['vpk_el_' + t]) { f['vpk_el_' + t] = 1; give('vpk', 5, '初次打倒' + e.elite, true); }
      else if (/^ol_/.test(t) && !f['olk_el_' + t]) { f['olk_el_' + t] = 1; give('olk', 2, '初次打倒' + e.elite, true); } } catch (x) {} }; })();

  /* ---------- 道具 ---------- */
  const IT = G.DATA['256_items'].IT;
  for (const k in IT) if (/^(vpk|olk|eiyu)$/.test(IT[k].cur)) IT[k].p *= 5;   /* r3.509.0：外傳兌換費 ×5 */
  const EN = { exp: '經驗', revive: '護身', undead: '聖水', atkdef: '攻防', drop: '掉寶', jxp: '職業', prof: '熟練', gold: '金錢' };
  const inv = () => d().itm = d().itm || {}, buf = () => d().ibuf = d().ibuf || {};
  const on = e => { const b = buf()[e]; return b && b.t > 0 ? b : null; }, val = e => { const b = on(e); return b ? IT[b.id].v : 0; };
  function use(id) { const n = inv()[id] || 0, it = IT[id]; if (!n || !it || it.key) return false;
    if (it.jb) { const GR = G.GROW, j = GR && GR.jd && GR.jd(), jc = j && j.cur, job = GR && GR.JB && GR.JB[jc], L = j && (j.lv[jc] || 1);   /* r3.797.0：修行之書——直接加目前等級所需的 N%（不吃加成） */
      if (!job || L >= job.max) { G.UI.toast('這個職業已經練到頂了'); return false; } inv()[id] = n - 1; if (!inv()[id]) delete inv()[id];
      const v = Math.max(1, Math.round(GR.need(L) * it.jb)); GR._raw = 1; try { GR.gainJxp(v); } finally { GR._raw = 0; } G.UI.toast('讀完' + it.n + '：職業經驗 +' + v); G.SAVE.markDirty(); return true; }
    if (it.tea) { if (!G.SHOP2 || !G.SHOP2.eatK) return false; inv()[id] = n - 1; if (!inv()[id]) delete inv()[id]; G.SHOP2.eatK(it.tea); G.SAVE.markDirty(); return true; }   /* r3.506.0：茶點（同類食／飲只留一種） */
    inv()[id] = n - 1; if (!inv()[id]) delete inv()[id];
    buf()[it.e] = { id, t: it.m * MIN }; G.SAVE.markDirty(); G.UI.toast('使用了' + it.n + '：' + it.d); return true; }
  function add(id, n) { const c = inv(), have = c[id] || 0, k = Math.max(0, Math.min(n, 99 - have)); c[id] = have + k; G.SAVE.markDirty(); return k; }
  /* 計時：只在遊戲進行中扣 */
  let tk = 0;
  (function hh() { if (!G.heroStep) return G.WAIT(hh, 60); const hs0 = G.heroStep; G.heroStep = function () { try { if (G.mode === 'play' && !G.DLG.active() && !G.SC.trans && !(G.MENU && G.MENU.open)) { const b = buf(); for (const e in b) if (b[e].t > 0 && --b[e].t <= 0) { delete b[e]; G.UI.toast((EN[e] || '') + '效果結束了'); }
        if (++tk % 600 === 0) G.SAVE.markDirty(); } } catch (x) {} return hs0.apply(this, arguments); }; })();
  /* 效果 */
  const ge0 = R.gainExp.bind(R); R.gainExp = function (n) { const v = val('exp'); return ge0(v ? Math.round(n * (1 + v / 100)) : n); };
  (function gj() { const GR = G.GROW; if (!GR || !GR.gainJxp) return G.WAIT(gj, 80); const j0 = GR.gainJxp.bind(GR); GR.gainJxp = function (n) { const v = GR._raw ? 0 : val('jxp'); return j0(v ? n * (1 + v / 100) : n); };
    if (GR.spdBonus) { const s0 = GR.spdBonus; GR.spdBonus = function () { return s0.apply(this, arguments) + (on('drop') ? 15 : 0); }; } })();
  (function gp() { const W = G.WPN; if (!W || !W.gainProf) return G.WAIT(gp, 80); const p0 = W.gainProf; W.gainProf = function (n, id) { const v = val('prof'); return p0.call(W, v ? Math.round(n * (1 + v / 100)) : n, id); }; })();
  const ok0 = R.onKill; R.onKill = function () { const g = val('gold'), m = val('drop'), S = R.S; if ((!g && !m) || !S) return ok0.apply(this, arguments); S.gf = (S.gf || 0) + g; S.mf = (S.mf || 0) + m; try { return ok0.apply(this, arguments); } finally { S.gf -= g; S.mf -= m; } };
  const vpOf = e => /^vp_/.test((e && (e.enc && e.enc.id)) || (e && e.type) || '');
  const dm0 = G.damageOni; G.damageOni = function (e, m) { if (e && !e.ally) { let k = 1; if (on('atkdef')) k *= 1.15; if (on('undead') && vpOf(e)) k *= 1.3; if (k !== 1) { const a = Array.prototype.slice.call(arguments); a[1] = m * k; return dm0.apply(this, a); } } return dm0.apply(this, arguments); };
  const hh0 = G.hurtHero; G.hurtHero = function (atk) { if (on('atkdef')) { const a = Array.prototype.slice.call(arguments); a[0] = atk / 1.15; return hh0.apply(this, a); } return hh0.apply(this, arguments); };
  (function hd() { if (!G.heroDown) return G.WAIT(hd, 80); const h0 = G.heroDown; G.heroDown = function () { const r = h0.apply(this, arguments); if (r) return r;
      if (G.KZA() || (G.DUEL && G.DUEL.on) || !on('revive')) return r; delete buf().revive; H.hp = Math.round(H.hpMax * 0.5); H.inv = Math.max(H.inv || 0, 120); G.SAVE.markDirty(); G.UI.banner('銀十字護符', '護符碎了——再站起來一次'); return true; }; })();

  /* ---------- 背包「道具」分頁 ---------- */
  /* r3.658.0：第二／三／六批圖示（兌換道具、貨幣、裝備技、外觀選單、劇情道具）放 a/ic2/*.webp（128px），用到才載；G.drawIcon 也認得這些名字 */
  const IC2 = new Set(G.DATA['256_items'].IC2), ICA = {};   /* r3.809.0：+5 一般道具、+20 茶食 */
  const ic2 = k => { if (!k || !IC2.has(k)) return null; const im = G.IMG && G.IMG[k]; if (im) return im; if (!ICA[k] && G.ASSET && G.ASSET.img) { ICA[k] = 1; G.ASSET.img(k, 'a/ic2/' + k + '.webp?v=' + G.VER).catch(() => { ICA[k] = 0; }); } return null; };
  G.IC2 = ic2;
  (function hk() { if (!G.drawIcon) return G.WAIT(hk, 60); const d0 = G.drawIcon; G.drawIcon = function (k, x, y, s, al) { if (typeof k === 'string' && IC2.has(k)) { const im = ic2(k); if (!im) return false; const a0 = ctx.globalAlpha; if (al !== undefined) ctx.globalAlpha = a0 * al; ctx.drawImage(im, x, y, s, s); ctx.globalAlpha = a0; return true; } return d0.apply(this, arguments); }; })();
  (function mn() { const M = G.MENU; if (!M || !M.PAGE || !M.GROUPS || !M.ui) return G.WAIT(mn, 120);   /* 裝備 › 穿戴／背包／道具／素材 */
    const g = M.GROUPS.find(q => q[0] === '裝備'); if (g && !g[1].some(s => s[1] === '道具')) g[1].splice(2, 0, ['道具', '道具']); })();

  /* ---------- 兌換 ---------- */
  function buy(id, n, back) { const it = IT[id], have = inv()[id] || 0; n = Math.min(n, 99 - have); if (n <= 0) { G.UI.toast('最多帶 99 個'); return; } const cost = it.p * n;
    if (coin(it.cur) < cost) { G.UI.toast(CUR[it.cur] + '不夠（' + coin(it.cur) + '／' + cost + '）'); if (back) G.STORY.later(4, back); return; }
    d()[it.cur] -= cost; add(id, n); G.UI.toast('換到了 ' + it.n + ' ×' + n); if (back) G.STORY.later(4, back); }
  const rows = (cur, back) => Object.keys(IT).filter(k => IT[k].cur === cur).map(id => { const it = IT[id];
    return { label: it.n + '　' + it.p, then: [nar(it.n + '：' + it.d + '（持有 ' + (inv()[id] || 0) + '）'), { choice: [{ label: '換 1 個（' + it.p + '）', then: [{ do: () => buy(id, 1, back) }] }, { label: '換 5 個（' + it.p * 5 + '）', then: [{ do: () => buy(id, 5, back) }] }, { label: '再看看', then: [{ do: () => back && back() }] }] }] }; });
  function shopVP() { G.DLG.start([say('ep_hunter_m', '徽章帶來了？……說吧，要什麼。（獵魔徽章 ' + coin('vpk') + '）'), { choice: rows('vpk', shopVP).concat([{ label: '離開', then: [] }]) }]); }
  function shopOL() { G.DLG.start([say('sz_athena', '神諭石，是眾神認可的證明。（神諭石 ' + coin('olk') + '）'), { choice: rows('olk', shopOL).concat([{ label: '離開', then: [] }]) }]); }
  /* 亞瑟：E02 酒館前（vp_end 後） */
  (function hk() { const HB = G.HUB; if (!HB || !HB.marks) return G.WAIT(hk, 100); setInterval(() => { try { if (G.SC.id !== 'E02') return; const on = F().vp_end && G.NPC.some(n => n.name === '亞瑟' && n.x > -900), has = HB.marks.some(m => m.id === 'vpk_shop'); if (!on) { if (has) HB.marks = HB.marks.filter(m => m.id !== 'vpk_shop'); return; } if (has) return;   /* 亞瑟不在這裡（同行中）就沒有這個選項 */ HB.marks.push({ id: 'vpk_shop', x: 500, y: 478, label: '獵魔兌換', kind: 'talk', main: false, run: () => G.ITEMS.shopVP() }); } catch (x) {} }, 900); })();
  /* 妖玉交換所 */
  (function sh() { const S = G.SHOP; if (!S) return G.WAIT(sh, 100); const xr0 = S.xrows; S.xrows = (ty, id, pay) => { const L = xr0 ? xr0(ty, id, pay) : []; if (ty !== 'yg') return L; const it = IT.yg_maneki;
      return L.concat([{ n: it.n, d: it.d, ic: it.ic, p: it.p, sub: '持有 ' + (inv().yg_maneki || 0) + '・妖玉', buy: () => { if ((inv().yg_maneki || 0) >= 99) { G.UI.toast('最多帶 99 個'); return; } if (!pay(it.p, '妖玉')) return; add('yg_maneki', 1); G.UI.toast('換到了 ' + it.n); } }]); }; })();
  G.ITEMS = { IT, CUR, use, add, buf, inv, coin, give, rows, shopVP, shopOL, on };
}));

/* ■ 257_eqskill
 * 說明    : 一、規則：套裝 4 件湊齊、三神器三件同時裝備 → 可用裝備技。原本 4 件自動發動的效果收進裝備技（88 的 ON.own／ON.set）。
 *               同時有兩個以上：選單「裝備 › 裝備技」選一個生效（rpg.esel）。按鍵在奧義鍵上方，只有可用時出現，顯示冷卻；鍵盤 P。
 *           二、裝備技（v6 第十一節）：
 *               （疾風陣、狐之舞、天門開 的效果在 303；劍豪 13 招在 337、巨龍吐息在 346、埃癸斯之盾在 258、魔獸化在 259）
 *               水鏡結界（水鏡）5 秒內受到的攻擊不扣血，以 200% 反彈　60 秒
 *               萬雷（雷鳴）前方連劈 8 道落雷，各 180%；所有招式冷卻 −3 秒　45 秒
 *               鬼火纏身（鬼火）10 秒內身邊鬼火每 0.5 秒燒 60%；擊殺爆炸 200%　60 秒
 *               大潮（潮鳴）前方巨浪 300%，推開並倒地 1.5 秒；自己 5 秒減傷 30%　50 秒
 *               黃泉引（黃泉）範圍內血量低於 30% 的一般敵人直接倒下；頭目 600%　60 秒
 *               天照（三神器三件）光柱雨 10 道，各 400%　60 秒（原本每 60 秒自動）
 *           三、草薙劍「叢雲・疾風」改被動：攻擊速度 +25%、移動速度 +15%、攻擊 +30%（不再放巨大風斬）。
 *               陽陣號令（陽陣）10 秒內夥伴攻擊 +30%　90 秒（r3.404.0）　英靈降臨（英靈殿 4 件）3 名英靈戰士助戰 20 秒　90 秒（r3.404.0）
 *               天槍（昆古尼爾）往前砸下長槍 800%　60 秒（原本每 60 秒自動，r3.404.0）　命運女神（諾倫之線）召喚一位女神助戰 30 秒　60 秒（原本自動，r3.404.0）
 *           之後再接：埃癸斯之盾、魔獸化。
 * 存檔    : rpg.esel（選的裝備技）、rpg.escd（冷卻，跨地圖保留）
 * 依賴    : 88_rune（G.RUNE.ON／dmg／near／strike／tideFx／mirrorFx／s2）、04_ui（B.es、UI.vis）、15_skill（BUFF）、16_growth（spdBonus）、17_menu2（GROUPS）
 */
G.MOD(2390, '257_eqskill', (function () {
  'use strict';
  const R = G.RPG, RU = G.RUNE; if (!R || !RU) return;
  const d = () => R.d(), H = G.H, HH = G.FN.hh, SD = G.FN.depth, sec = G.FN.frames;
  const ON = () => RU.ON, BF = () => G.BUFF;
  const ESK = G.ESK = { act: {}, L: [] };
  /* 效果視窗：開 ON.set[k] 一段時間，結束關掉 */
  function win(k, s, setup, done) { ESK.act[k] = sec(s); ON().set[k] = 1; if (setup) setup(); ESK.end = ESK.end || {}; ESK.end[k] = done; }
  function stepWin() { for (const k in ESK.act) if (--ESK.act[k] <= 0) { delete ESK.act[k]; if (!(k in { mirror_g: 1, onibi_g: 1 })) delete ON().set[k]; const f = ESK.end && ESK.end[k]; if (f) { ESK.end[k] = null; f(); } } }
  const hz = () => HH() * SD(H.y);
  const banner = (n, s) => G.UI.banner(n, s);
  /* ---------- 裝備技的畫面：跟天下爭霸同一套招式圖（431 G.MFX、436 特效庫）----------
   * VF[招][段名] = (X, o) => …（只畫畫面，傷害照各招自己的程式）；只載「目前生效」那一招的圖。圖還沒到 → 回 false，呼叫端走原本的畫面 */
  const VF = ESK.VF = {}, BX = () => G.TK.KZ.FXK.BX; let vId = null;
  ESK.vf = (id, seg, o) => { const M = G.MFX, f = VF[id] && VF[id][seg]; if (!f || !M || !M.on || !M.use('esk:' + id)) return false; M.run(H, 2, f, o); return true; };
  function vNeed() { const M = G.MFX, s = ESK.cur(), id = s && VF[s.id] ? s.id : null; if (!M || !M.on) return; if (vId && vId !== id) M.free('esk:' + vId); vId = id; if (id && !M.on('esk:' + id, 1)) M.need('esk:' + id, VF[id]); }
  const vfx = ESK.vf, HX = X => () => [X.s.x, X.s.y];   /* HX：貼地的圖跟著主角走 */
  Object.assign(VF, {
    wind: { on(X) { X.b('aPhase', X.s.x, X.s.y, 2.0, { life: 36, s0: 0.5 }); X.g('aRing', X.s.x, X.s.y, 4.2, { life: 30, s0: 0.2, sd: 14 }); X.bits('b.leaf', X.s.x, X.y(0.5), 14, { p: 'wind', sp: 4.6, up: 1.4, g: 1 }); }, lp(X) { X.g('aSpin', X.s.x, X.s.y, 2.0, { life: 46, lp: 5, at: HX(X), a: 0.8 }); X.follow('aRib', -0.35, 0.5, 1.5, { life: 26, a: 0.75 }); X.bits('b.leaf', X.s.x, X.y(0.3), 2, { p: 'wind', sp: 2.4, up: 1.6, g: 0.6 }); } },
    mirror: { on(X, o) { const L9 = o.life || 300; X.b('wVeil', X.s.x, X.s.y, 2.0, { life: L9, lp: 7, s0: 0.4, sd: 10, a: 0.8, at: () => [X.s.x, X.s.y + 0.04 * X.h] }); X.g('wRing', X.s.x, X.s.y, 3.4, { life: 34, s0: 0.2, sd: 14 }); X.g('P24', X.s.x, X.s.y, 2.2, { p: 'water', life: L9, at: HX(X), a: 0.7 }); }, hit(X, o) { X.follow('wBurst', 0.5, 0.55, 1.5, { life: 20, s0: 0.4 }); X.c('CN7', X.s.x + X.f * 0.7 * X.h, X.y(0.55), 1.3, { p: 'ice', life: 16, s0: 0.4 }); X.c('wArc', o.x, o.y - 0.5 * X.K(o.y), 1.9, { life: 22, wt: 4, s0: 0.6 }); X.bits('b.drop', o.x, o.y - 0.5 * X.K(o.y), 7, { p: 'water', sp: 4, up: 1.4, wt: 4 }); } },
    foxfire: { on(X) { X.c('FI3', X.s.x, X.y(0.5), 2.2, { p: 'ghost', life: 26, s0: 0.3 }); for (let i = 0; i < 3; i++) X.at(4 + i * 5, () => { const x = X.s.x + [-1.1, 1.1, 0][i] * X.h, y = X.s.y + [-0.12, -0.12, 0.2][i] * X.h; X.b('FI4', x, y, 1.1, { p: 'ghost', life: 34, s0: 0.4 }); X.g('FI5', x, y, 1.5, { p: 'ghost', life: 40 }); }); X.bits('b.flame', X.s.x, X.y(0.6), 10, { p: 'ghost', sp: 3.6, up: 1.6, g: 0.4 }); } },
    thunder: { on(X) { X.follow('tLit', 0, 0.7, 1.3, { life: 22, a: 0.85 }); X.g('P19', X.s.x, X.s.y, 2.6, { p: 'bolt', life: 30 }); X.shake(3); }, bolt(X, o) { X.b('tThun', o.x, o.y, 0, { h: 4.4 * X.K(o.y), life: 24, gl: 0.3, fi: 1 }); X.g('P19', o.x, o.y, 2.0, { p: 'bolt', life: 30, wt: 1 }); X.c('TD9', o.x, o.y - 0.35 * X.K(o.y), 1.6, { p: 'bolt', life: 18, wt: 2, s0: 0.4 }); X.g('eCrk', o.x, o.y, 1.3, { life: 60, fo: 26, wt: 2 }); X.bits('b.bolt', o.x, o.y - 0.3 * X.h, 5, { p: 'bolt', sp: 5, up: 1.4 }); X.shake(5); } },
    onibi: { on(X, o) { X.g('FI5', X.s.x, X.s.y, 3.0, { p: 'ghost', life: 40, s0: 0.3, sd: 12 }); X.orbit('FI1', 6, o.life || 600, 1.25, { p: 'ghost', sz: 0.62, up: 1 }); X.b('FI6', X.s.x, X.s.y, 2.4, { p: 'ghost', life: 30, s0: 0.5 }); }, tick(X, o) { X.c('FI3', o.x, o.y - 0.4 * X.K(o.y), 1.2, { p: 'ghost', life: 18, s0: 0.4 }); X.bits('b.flame', o.x, o.y - 0.4 * X.K(o.y), 3, { p: 'ghost', sp: 2.6, up: 1.4, g: 0.4 }); }, boom(X, o) { BX().blast(X, { x: o.x, y: o.y - 0.45 * X.K(o.y), gy: o.y, el: 'fox', w: 2.6 * X.K(o.y) }); } },
    tide: { go(X) { const x0 = X.s.x, y0 = X.s.y, D = 5; X.g('wSum', x0, y0, 3.0, { life: 34 }); for (const [n, w, wt, dy] of [['wTid2', 4.4, 0, 0], ['wTsu', 3.2, 9, 0.35]]) X.b(n, x0, y0, w, { life: 46, lp: 7, wt, s0: 0.5, sd: 10, fo: 12, at: t => [x0 + X.f * (0.6 + (D - 0.6) * Math.min(1, t / 34)) * X.h, y0 + dy * X.h] }); for (let i = 1; i <= 4; i++) X.at(i * 8, () => { X.b('wSpl', x0 + X.f * i * 1.2 * X.h, y0 + (i % 2 ? 0.3 : -0.2) * X.h, 1.9, { life: 26 }); X.bits('b.drop', x0 + X.f * i * 1.2 * X.h, y0 - 0.5 * X.h, 5, { p: 'water', sp: 4, up: 2.2 }); }); X.shake(6); }, me(X, o) { X.b('wVeil', X.s.x, X.s.y, 1.8, { life: o.life || 300, lp: 8, a: 0.45, at: () => [X.s.x, X.s.y + 0.04 * X.h] }); } },
    yomi: { $: 'dSoul b.flame', on(X) { X.g('dMark', X.s.x, X.s.y, 6.0, { life: 60, s0: 0.2, sd: 18 }); X.g('P33', X.s.x, X.s.y, 5.0, { p: 'ghost', life: 60, s0: 0.3, sd: 16 }); X.shake(3); }, hand(X, o) { X.g('P33', o.x, o.y, o.big ? 3.2 : 1.8, { p: 'ghost', life: 56 }); X.b('dHand', o.x, o.y + 0.08 * X.h, o.big ? 3.4 : o.kill ? 2.1 : 1.4, { life: 52, s0: 0.5, sd: 9 }); if (o.kill || o.big) X.at(12, () => { X.c('dSoul', o.x, o.y - 0.6 * X.h, 1.3, { life: 34, vy: -1.4 }); X.bits('b.flame', o.x, o.y - 0.3 * X.h, 6, { p: 'ghost', sp: 3, up: 1.6, g: 0.2 }); }); } },
    tenmon: { on(X) { X.b('lWing', X.s.x, X.s.y - 0.05 * X.h, 2.8, { life: 54 }); X.g('P24', X.s.x, X.s.y, 4.0, { p: 'holy', life: 44, s0: 0.2, sd: 16 }); X.b('lPil2', X.s.x, X.s.y, 0, { h: 4.4 * X.h, life: 34 }); X.bits('b.star', X.s.x, X.y(0.6), 10, { p: 'holy', sp: 4, up: 1.6, g: 0.6 }); }, lp(X) { X.g('P24', X.s.x, X.s.y, 1.7, { p: 'holy', life: 62, at: HX(X), a: 0.75 }); X.bits('b.star', X.s.x, X.y(0.4), 1, { p: 'holy', sp: 1.6, up: 1.6, g: 0.2 }); }, rdy(X) { X.follow('lHit', 0.35, 0.65, 1.3, { life: 24, s0: 0.3 }); X.follow('fxsoft', 0.35, 0.65, 0.7, { p: 'holy', life: 90, a: 0.6 }); }, up(X, o) { X.b('lCross', o.x, o.y, 0, { h: 3.6 * X.K(o.y), life: 36, s0: 0.7 }); X.m('sRise', 1.0, 0.8, 2.6, { life: 22, s0: 0.7, gl: 0.3 }); X.g('P24', o.x, o.y, 2.6, { p: 'holy', life: 34, s0: 0.3 }); X.bits('b.star', o.x, o.y - 0.6 * X.h, 10, { p: 'holy', sp: 5, up: 2 }); X.shake(4); } },
    ama: { on(X) { X.c('lSun', X.s.x, X.s.y - 2.3 * X.h, 2.4, { life: 110, lp: 9, s0: 0.3, sd: 16 }); X.g('SP4', X.s.x, X.s.y, 5.2, { p: 'holy', life: 110, s0: 0.2, sd: 22 }); }, pil(X, o) { X.b('lPil2', o.x, o.y, 0, { h: 5.2 * X.K(o.y), life: 34, fi: 1 }); X.b('lCross', o.x, o.y, 1.5, { life: 30, wt: 2 }); X.g('P24', o.x, o.y, 2.2, { p: 'holy', life: 34, s0: 0.3 }); X.c('lHit', o.x, o.y - 0.4 * X.K(o.y), 1.7, { life: 22, wt: 2, s0: 0.4 }); X.shake(4); } },
    yojin: { on(X) { X.m('uSound', 0.7, 0.75, 1.7, { life: 28, s0: 0.5 }); for (let i = 0; i < 2; i++) X.g('uAegis', X.s.x, X.s.y, 6.0, { wt: i * 9, life: 36, flat: 0.45, s0: 0.2, sd: 16 }); X.b('uAura', X.s.x, X.s.y, 0, { h: 1.7 * X.h, rc: 'holy', life: 46, lp: 6, a: 0.8, zy: -6 }); X.shake(3); }, al(X, o) { X.b('uAura', o.x, o.y, 0, { h: 1.5 * X.K(o.y), rc: 'holy', life: 44, lp: 6, a: 0.8, zy: -6 }); X.b('uVow', o.x, o.y - 0.4 * X.h, 1.1, { life: 34 }); } },
    gung: { go(X, o) { const x = o.x, y = o.y, T = 24, f = -X.f, w = 6.0; X.g('P24', x, y, 5.6, { p: 'gold', life: 40, s0: 0.2, sd: 20 }); X.b('lPil2', X.s.x, X.s.y, 0, { h: 3.6 * X.h, life: 20 }); X.gather('b.star', 10, 16, 1.6, { p: 'gold' });
        X.b('pGung', x, y, w, { f, life: T + 1, fe: 99, s0: 1, fi: 6, fo: 1, gl: 0.3, at: t => { const u = t < 10 ? 0 : (t - 10) / (T - 10), q = 1 - Math.min(1, u * u); return [x - X.f * q * 2.6 * X.h, y + 0.04 * X.h - q * 4.2 * X.h]; } });   /* 第一格＝斜著往下的長槍；落地後從第二格（插地爆開）接著播 */
        X.at(T, () => { X.b('hImp', x, y, 5.0, { life: 46 }); X.b('pGung', x, y, w, { f, life: 44, s0: 1, fi: 1, gl: 0.3 }); X.c('lHit', x, y - 0.5 * X.h, 3.4, { life: 24, s0: 0.3 }); X.g('eCrk', x, y, 5.8, { life: 110, fo: 40, s0: 0.3, sd: 9 }); X.g('eGlow', x, y, 4.8, { life: 90, flat: 0.5 }); X.g('ngB2', x, y, 7.4, { p: 'gold', life: 34, s0: 0.2, sd: 16 }); for (let i = 0; i < 8; i++) { const b = i / 8 * 6.283; X.b('eErup', x + Math.cos(b) * 2.4 * X.h, y + Math.sin(b) * 1.05 * X.h, 1.5, { life: 32, wt: 2 + i % 3 * 2 }); } X.bits('b.rock', x, y, 12, { p: 'stone', sp: 6.4, up: 3 }); }); } },
    ein: { on(X, o) { X.b('lCross', o.x, o.y, 0, { h: 3.4 * X.K(o.y), life: 40, s0: 0.7 }); X.g('P24', o.x, o.y, 1.8, { p: 'holy', life: 44, s0: 0.3 }); X.bits('b.star', o.x, o.y - 0.5 * X.h, 6, { p: 'holy', sp: 3, up: 1.4, g: 0.4 }); } } });
  const SK = [
    { id: 'wind', n: '疾風陣', src: '風切', cd: 40, ok: () => ON().own.wind, run() { banner('疾風陣', '風球繞身'); vfx('wind', 'on'); win('wind', 10, () => { const O = ON(); O.windN = 6; O.windK = 1.5; const P = RU.PET; if (P) { P.ball = Array.from({ length: 6 }, (_, i) => ({ a: i * 6.2832 / 6, i, u: 0 })); P.ballT = 0; } BF().add('mspd', 20, sec(10)); }, () => { const O = ON(); O.windN = 0; O.windK = 0; }); } },
    { id: 'mirror', n: '水鏡結界', src: '水鏡', cd: 60, ok: () => ON().own.mirror, run() { banner('水鏡結界', '5 秒內攻擊全部反彈'); ESK.act.mirror_g = sec(5); if (!vfx('mirror', 'on', { life: sec(5) })) RU.s2 && RU.s2('fx_hikagami', { x: H.x, y: H.y, k: 1.1, life: 40, z: 0.8, add: 1 }); } },
    { id: 'foxfire', n: '狐火百鬼', src: '狐火', cd: 50, ok: () => ON().own.foxfire, run() { banner('狐火百鬼', '會心放出狐火'); win('foxfire', 8, () => { const O = ON(); O.foxK = 80 / 60; O.foxCd = 0.25; BF().add('crit', 30, sec(8)); }, () => { const O = ON(); O.foxK = 0; O.foxCd = 0; }); } },
    { id: 'thunder', n: '萬雷', src: '雷鳴', cd: 45, ok: () => ON().own.thunder, run() { banner('萬雷', '前方連劈 8 道落雷'); const f = H.face, x0 = H.x, y0 = H.y, k = hz(); vfx('thunder', 'on');
        for (let i = 0; i < 8; i++) G.STORY.later(i * 7, () => { const x = x0 + f * k * (0.8 + i * 0.55), y = y0 + (i % 2 ? 26 : -26); if (!vfx('thunder', 'bolt', { x, y })) RU.strike && RU.strike(x, y, 6); for (const e of RU.near(x, y, k * 0.9)) RU.dmg(e, 1.8, true); });
        for (const c in H.cd) if (H.cd[c] > 0) H.cd[c] = Math.max(0, H.cd[c] - 180); } },
    { id: 'onibi', n: '鬼火纏身', src: '鬼火', cd: 60, ok: () => ON().own.onibi, run() { banner('鬼火纏身', '身邊的鬼火燒灼敵人'); vfx('onibi', 'on', { life: sec(10) }); win('onibi', 10, () => { ON().onibiK = 200 / 150; }, () => { ON().onibiK = 0; }); ESK.act.onibi_g = sec(10); } },
    { id: 'tide', n: '大潮', src: '潮鳴', cd: 50, ok: () => ON().own.tide, run() { banner('大潮', '巨浪推開敵人'); const k = hz(), x0 = H.x, y0 = H.y, f = H.face, hs = new Set(); if (vfx('tide', 'go')) vfx('tide', 'me', { life: sec(5) }); else RU.tideFx && RU.tideFx(x0 + f * k * 1.4, y0);
        for (let i = 0; i < 6; i++) G.STORY.later(3 + i * 6, () => { const cx = x0 + f * k * (0.7 + i * 0.86); for (const e of RU.near(cx, y0, k * 1.5)) { if (hs.has(e) || (e.x - x0) * f < -k * 0.4) continue; hs.add(e); RU.dmg(e, 3.0, true); const hv = e.boss || e.bb || e.enc; e.kb = f * (hv ? 4 : 13) / (e.ratio || 1); if (!hv) { e.stun = Math.max(e.stun || 0, 90); if (G.KT && G.KT.lift) G.KT.lift(e, 0.35); e.stun = Math.max(e.stun || 0, 90); } } });
        BF().add('dr', 30, sec(5)); } },
    { id: 'yomi', n: '黃泉引', src: '黃泉', cd: 60, ok: () => ON().own.yomi, run() { banner('黃泉引', '黃泉之手把弱者拖走'); const k = hz(); vfx('yomi', 'on');
        for (const e of RU.near(H.x, H.y, k * 4)) { const boss = e.boss || e.bb || e.enc; if (!vfx('yomi', 'hand', { x: e.x, y: e.y, big: !!boss, kill: !boss && e.hp / e.hpMax < 0.3 })) RU.s2 && RU.s2('fx_yomi_hand', { x: e.x, y: e.y, k: 1.1, life: 34 });
          G.STORY.later(12, () => { if (!e || e.st === 'dead' || e.hp <= 0) return; if (!boss && e.hp / e.hpMax < 0.3) { e.hp = 1; RU.dmg(e, 99, true); } else if (boss) RU.dmg(e, 6.0, true); }); } } },
    { id: 'tenmon', n: '天門開', src: '天門', cd: 90, ok: () => ON().own.tenmon, run() { banner('天門開', '每次命中降下光柱'); win('tenmon', 12, () => { const O = ON(); O.tenN = 1; O.tenK = 0.5; BF().add('atk', 20, sec(12)); BF().add('armorP', 20, sec(12)); }, () => { const O = ON(); O.tenN = 0; O.tenK = 0; }); } },
    { id: 'ama', foe: 1, n: '天照', src: '三神器', cd: 60, ok: () => ON().jg3, run() { ON().amaGo = 1; } },
    { id: 'yojin', n: '陽陣號令', src: '陽陣', cd: 90, ok: () => ON().own.yojin, run() { banner('陽陣號令', '我方攻擊 +30%'); ESK.act.yojin_g = sec(10); G.AU && G.AU.sfx && G.AU.sfx('heavy');
        if (vfx('yojin', 'on')) { for (const a of ((G.PARTY && G.PARTY.list) || []).concat(G.BOSS ? [].concat(...G.BOSS.allies.map(q => q.units || [])) : [])) if (a && a.x !== undefined && a.hp > 0) vfx('yojin', 'al', { x: a.x, y: a.y }); } else G.VX && G.VX.ring && G.VX.ring({ x: H.x, y: H.y, r1: 3.5, life: 36, col: '255,210,120', lw: 0.07 }); } },
    { id: 'ein', foe: 1, n: '英靈降臨', src: '英靈殿', cd: 90, ok: () => G.GDX && G.GDX.einN() >= 4, run() { banner('英靈降臨', '三名英靈戰士前來助戰'); einCall(); } },
    { id: 'gung', n: '天槍', src: '昆古尼爾', cd: 60, ok: () => G.GDX && G.GDX.has('gd_gungnir'), pw: () => { const it = G.MEIBUTSU.ON().gd_gungnir; return it ? 1 + Math.min(100, it.lv || 1) / 200 : 1; }, run() { G.GDX.gung = 1; banner('天槍', '永恆之槍從天而降'); } },
    { id: 'norn', foe: 1, n: '命運女神', src: '諾倫之線', cd: 60, ok: () => G.GDX && G.GDX.has('gd_norn'), run() { G.GDX.norn = 1; } }];
  /* 英靈降臨：3 名英靈劍盾兵（第 21 批英靈兵圖），20 秒，不會被打倒；攻擊最近的敵人 */
  const EIN = G.EINS = []; const EU = 'rg_einherjar_sword';   /* r3.471.0：G.EINS 給 286（英靈也會被打） */
  function einCall() { if (G.ASSET && G.ASSET.enemies) G.ASSET.enemies([EU]); EIN.length = 0; for (let i = 0; i < 3; i++) { const a = -1.2 + i * 1.2, p = (G.SC.snap && G.SC.snap(H.x + Math.cos(a) * 70 - H.face * 30, H.y + Math.sin(a) * 30, 'walk', 120)) || [H.x, H.y];
      EIN.push({ _ein: 1, x: p[0], y: p[1], face: H.face, st: 'walk', t: 0, cd: 20 + i * 12, life: sec(20), ph: i * 300, a: 0 }); vfx('ein', 'on', { x: p[0], y: p[1] }); } }
  const eFoes = () => G.E.filter(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && e.alpha !== 0);   /* r3.541：訓練場的怪也打 */
  function einStep() { for (const u of EIN) { u.t++; u.life--; if (u.cd > 0) u.cd--; let b = null, bd = 520; for (const e of eFoes()) { const dd = Math.hypot(e.x - u.x, (e.y - u.y) * 1.4); if (dd < bd) { bd = dd; b = e; } }
      if (u.st === 'atk') { if (u.t * 16.7 >= 700) { u.st = 'walk'; u.t = 0; } else if (!u.hit && u.t * 16.7 >= 330 && u.tg && u.tg.st !== 'dead') { u.hit = 1; G.damageOni(u.tg, 2.2, false, false, { party: u, atk: R.S.atk, crit: 10, critD: 150 }); } continue; }
      const tx = b ? b.x : H.x - H.face * 50 + (u.ph % 60) - 30, ty = b ? b.y : H.y + ((u.ph / 60) % 3 - 1) * 24, dx = tx - u.x, dy = ty - u.y, dd = Math.hypot(dx, dy * 1.4);
      if (b && dd <= 58 + (G.bodyX ? G.bodyX(b) : 20)) { u.face = Math.sign(dx) || u.face; if (u.cd <= 0) { u.st = 'atk'; u.t = 0; u.hit = 0; u.tg = b; u.cd = 50; } continue; }
      if (dd > 10) { const sp = 2.4, nx = u.x + dx / dd * sp, ny = u.y + dy / dd * sp * 0.7; if (G.SC.walkable(nx, ny)) { u.x = nx; u.y = ny; } else if (G.SC.walkable(nx, u.y)) u.x = nx; if (Math.abs(dx) > 3) u.face = Math.sign(dx); u.mv = 1; } else u.mv = 0; }
    for (let i = EIN.length - 1; i >= 0; i--) if (EIN[i].life <= 0) EIN.splice(i, 1); }
  function einDraw(u) { const un = G.enemyUnit && G.enemyUnit(EU); if (!un) return; const X = un.act, s = SD(u.y), sc0 = HH() * (un.ratio || 1) * s / (un.vm || un.refE || 140), A = G.ANIM;
    const rec = u.st === 'atk' ? X.attack || X.walk : u.mv ? X.walk : X.idle || X.walk; if (!rec) return; const fr = A.frameAt(rec, u.st === 'atk' ? u.t * 16.7 : G.t * 16.7 + u.ph, u.st === 'atk' ? 700 : undefined);
    const al = Math.min(1, u.life / 30, (sec(20) - u.life) / 15 + 0.2);     A.draw(un, fr, u.x, u.y, sc0 * (rec.k || 1), u.face < 0, al); }
  (function hkO() { const Oc = G.OCC; if (!Oc || !Oc.add) return G.WAIT(hkO, 80); const oa = Oc.add.bind(Oc); Oc.add = function (L) { oa(L); for (const u of EIN) L.push({ y: u.y, oc: { fn: () => einDraw(u) } }); }; })();
  /* 陽陣號令：夥伴（合戰中＝全體我方）造成的傷害 +30% */
  const dm0 = G.damageOni; G.damageOni = function (e, m, big, fc, opt) { if (ESK.act.yojin_g > 0 && opt && opt.party) { const a = Array.prototype.slice.call(arguments); a[1] = m * 1.3; return dm0.apply(this, a); } return dm0.apply(this, arguments); };
  ESK.L = SK;
  const avail = () => SK.filter(s => { try { return !!s.ok(); } catch (x) { return false; } });
  ESK.cur = () => { const L = avail(); if (!L.length) return null; const r = d(); return L.find(s => s.id === r.esel) || L[0]; };
  const cdOf = () => { const r = d(); return r.escd = r.escd || {}; };
  function fire() { const s = ESK.cur(); if (!s || G.mode !== 'play') return; const c = cdOf(), nocd = !!(G.CHEAT && G.CHEAT.on.nocd); if ((c[s.id] || 0) > 0 && !nocd) return;
    if (s.foe && !G.E.some(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && e.alpha !== 0 && Math.hypot(e.x - H.x, e.y - H.y) < HH() * 7)) { G.UI.toast('附近沒有敵人'); return; } if (s.can) { const w = s.can(); if (w) { G.UI.toast(w); return; } }   /* 打不到人的招：不發動、不進冷卻 */   /* r3.405.0：召喚類沒敵人不發動、不進冷卻 */
    if (G.DLG.active() || G.SC.trans || (H.act && /hurt|down/.test(H.act.kind || ''))) return; c[s.id] = nocd ? 0 : sec(s.cd); G.SAVE.markDirty();   /* r3.429.0：測試「技能無冷卻」含裝備技 */ try { s.run(); } catch (x) { console.warn('esk', x); } }
  /* 每格：輸入、冷卻、效果視窗、水鏡／鬼火 */
  let onT = 0;
  (function hh() { if (!G.heroStep || !G.IN) return G.WAIT(hh, 60); const hs0 = G.heroStep; G.heroStep = function () { const IN = G.IN; if (IN.es) { IN.es = false; fire(); }
      try { if (G.mode === 'play' && !G.DLG.active()) { const c = cdOf(); for (const k in c) if (c[k] > 0) c[k]--; stepWin();
          if (EIN.length) einStep();
          if (ESK.act.onibi_g && ++onT % 30 === 0) for (const e of RU.near(H.x, H.y, hz() * 1.6)) { RU.dmg(e, 0.6, false); if (!vfx('onibi', 'tick', { x: e.x, y: e.y })) RU.s2 && RU.s2('fx_onibi', { x: e.x, y: e.y, k: 0.7, life: 18 }); } if (G.t % 45 === 0) vNeed(); if (ESK.act.wind2 && G.t % 26 === 0) vfx('wind', 'lp'); if (ESK.act.ten2 && G.t % 50 === 0) vfx('tenmon', 'lp'); } } catch (x) {}
      return hs0.apply(this, arguments); }; })();
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { if (ESK.act.mirror_g > 0) { const n = RU.nearest(srcX !== undefined ? srcX : H.x, H.y, hz() * 6); if (n && (n._mr || 0) < G.t) { n._mr = G.t + 20; if (!vfx('mirror', 'hit', { x: n.x, y: n.y })) RU.mirrorFx && RU.mirrorFx(n); G.STORY.later(4, () => RU.dmg(n, 2.0, true)); } H.inv = Math.max(H.inv || 0, 10); return false; } return hh0.apply(this, arguments); };
  /* 按鍵：用 04 的 round 畫，名稱取前兩字 */
  ESK.draw = function (b, round) { const s = ESK.cur(); if (!s || !b) return; const c = cdOf()[s.id] || 0; b.label = s.n.slice(0, 2); round(b, 'es', false, c ? c / sec(s.cd) : 0, s.n.slice(0, 4), c <= 0 && G.t % 120 < 60 && !!G.E.some(e => e && e.st !== 'dead' && !e.ally && e.hp > 0), false, 'sk_eq_' + s.id); };   /* r3.658.0：按鍵圖示 a/ic2/sk_eq_*（沒載到就照舊顯示字） */

  /* ---------- 草薙劍：被動（攻速 +25%、移速 +15%、攻擊 +30%） ---------- */
  const kusa = () => !!(ON().jg && ON().jg.akaorochi);
  const rc0 = R.recalc.bind(R); R.recalc = function () { const r = rc0.apply(this, arguments); try { if (kusa() && R.S) { R.S.aspd = (R.S.aspd || 0) + 25; R.S.atk = Math.round(R.S.atk * 1.3); } } catch (x) {} return r; };
  (function sp() { const GR = G.GROW; if (!GR || !GR.spdBonus) return G.WAIT(sp, 80); const s0 = GR.spdBonus; GR.spdBonus = function () { return s0.apply(this, arguments) + (kusa() ? 15 : 0); }; })();

  /* ---------- 選單：裝備 › 裝備技 ---------- */
  (function mn() { const M = G.MENU; if (!M || !M.PAGE || !M.GROUPS || !M.ui) return G.WAIT(mn, 120);
    const g = M.GROUPS.find(q => q[0] === '技能' || q[0] === '武器'), g0 = M.GROUPS.find(q => q[0] === '裝備'); if (g0) g0[1] = g0[1].filter(s => s[1] !== '裝備技'); if (g && !g[1].some(s => s[1] === '裝備技')) { const i = g[1].findIndex(s => s[1] === '按鍵'); g[1].splice(i >= 0 ? i : g[1].length, 0, ['裝備技', '裝備技']); }   /* r3.606.0：裝備技移到「武器」（放在按鍵前面） */
    })();
  const desc = G.DATA['257_eqskill'].desc;
  /* 換地圖：效果視窗收掉（冷卻保留） */
  const en0 = G.SC.enter; G.SC.enter = function () { EIN.length = 0; for (const k in ESK.act) { delete ESK.act[k]; const f = ESK.end && ESK.end[k]; if (f) { ESK.end[k] = null; f(); } } const O = ON(); for (const k of ['wind', 'foxfire', 'onibi', 'tenmon']) delete O.set[k]; return en0.apply(this, arguments); };
  ESK.fire = fire; ESK.avail = avail; ESK.DESC = desc; ESK.need = vNeed;
  /* 裝備說明上的那一行也讀這裡（88 用）：同一招只有一份說明 */
  ESK.line = id => { const s = ESK.L.find(q => q.id === id); return s ? s.n + '（' + s.cd + ' 秒）：' + (desc[id] || '') : ''; };
}));

/* ■ 259_beast
 * 說明    : 條件：阿魯卡多之劍＋閃爍的金戒指＋外觀「父親的威光」。外觀圖還沒到，外觀有登錄之前先以前兩件判定（G.BEAST.set）。
 *           一、蝙蝠圍繞：附近有敵人時，3 群血蝙蝠（第 24 批 vp_bats，0.45 倍）繞著主角飛；每 1.5 秒撲向最近的敵人（攻擊 ×0.3）。沒有敵人時淡出。
 *           二、魔獸化（裝備技，180 秒）：紅霧 0.4 秒 → 德古拉真身（第 25 批 dt_ 動作，主角身高 1.8 倍）30 秒 → 紅霧變回。
 *               斬＝爪擊（兩下，擊飛＋震地）　招式 1＝火焰吐息（前方直線 1.5 秒）　招式 2＝翼風（前方大範圍推開）　招式 3＝俯衝（往前方最近的敵人落地重擊）
 *               閃身、瞬步照常；技、奧義、裝備技鍵藏起來。變身中不會被擊退；血量照主角本身。
 *           三、德古拉特殊對話：條件成立時，王座開場、戰敗台詞換成 ASSET_NEEDS_v6 第三節（247 讀 G.BEAST.set）。
 * 依賴    : 258_rewards（vp_alucard／vp_ring）、257_eqskill（ESK）、246_vp_dracula（b_vp_dracula 圖集）、248_vp_mobs（vp_bats）、03_actors（drawHero）、04_ui
 */
G.MOD(2410, '259_beast', (function () {
  'use strict';
  const MB = G.MEIBUTSU, A = G.ANIM; if (!MB || !A) return;
  const H = G.H, SC = G.SC, ctx = G.ctx, HH = G.FN.hh, SD = G.FN.depth, TK = 1000 / 60, sec = G.FN.frames;
  const on = id => !!MB.ON()[id];
  const skinOK = () => { const S2 = G.SKIN2; if (!S2 || !S2.IDS || !S2.IDS.hunter || !S2.cur) return true; return S2.cur() === 'hunter'; };   /* r3.429.0：外觀「父親的威光」＝hunter */
  const set = () => on('vp_alucard') && on('vp_ring') && skinOK();
  const UK = 'b_vp_dracula', U = () => A.get(UK), CL = n => { const u = U(); return u && u.act[n]; };
  const foes = () => G.E.filter(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && e.alpha !== 0);   /* r3.541：訓練場的怪也打 */
  const BE = G.BEAST = { set, t: 0, mv: null, mist: 0, fx: [] };
  BE.on = () => BE.t > 0;

  /* ---------- 一、蝙蝠圍繞 ---------- */
  const BAT = { L: [], a: 0, cd: 0 };
  function batStep() { const want = set() && G.mode === 'play' && !(SC.def && (SC.def.safe || SC.def.town || SC.def.hub)) && foes().some(e => Math.hypot(e.x - H.x, e.y - H.y) < HH() * 7);
    BAT.a += ((want ? 1 : 0) - BAT.a) * 0.06; if (BAT.a < 0.02) { BAT.L.length = 0; return; }
    if (!BAT.L.length) { if (G.ASSET && G.ASSET.enemies) G.ASSET.enemies(['vp_bats']); for (let i = 0; i < 3; i++) BAT.L.push({ ang: i * 2.094, st: 0, x: H.x, y: H.y, ph: i * 400 }); }
    const k = HH() * SD(H.y); if (--BAT.cd <= 0 && want) { BAT.cd = 90; const b = BAT.L.find(q => q.st === 0); let tg = null, bd = k * 5; for (const e of foes()) { const dd = Math.hypot(e.x - H.x, (e.y - H.y) * 1.4); if (dd < bd) { bd = dd; tg = e; } } if (b && tg) { b.st = 1; b.tg = tg; b.t = 0; } }
    for (const b of BAT.L) { b.ang += 0.05; const ox = H.x + Math.cos(b.ang) * k * 0.9, oy = H.y - k * 0.95 + Math.sin(b.ang) * k * 0.25;
      if (b.st === 0) { b.x += (ox - b.x) * 0.15; b.y += (oy - b.y) * 0.15; b.f = Math.cos(b.ang + 1.57) >= 0 ? 1 : -1; }
      else { const e = b.tg; b.t++; if (!e || e.st === 'dead' || b.t > 50) { b.st = 0; continue; } const tx = e.x, ty = e.y - k * 0.6; b.f = Math.sign(tx - b.x) || b.f; b.x += (tx - b.x) * 0.2; b.y += (ty - b.y) * 0.2;
        if (Math.hypot(tx - b.x, ty - b.y) < 12) { G.damageOni(e, 0.3, false, false, { rune: 1 }); b.st = 0; } } } }
  function batDraw() { if (!BAT.L.length) return; const un = G.enemyUnit && G.enemyUnit('vp_bats'); if (!un) return; const X = un.act;
    for (const b of BAT.L) { const rec = b.st ? X.attack || X.idle || X.walk : X.idle || X.walk; if (!rec) continue; const s = SD(H.y), sc = HH() * (un.ratio || 1) * s / (un.vm || un.refE || 140) * 0.45;
      A.draw(un, A.frameAt(rec, G.t * TK + b.ph), b.x, b.y + HH() * s * 0.5, sc * (rec.k || 1), b.f < 0, BAT.a); } }

  /* ---------- 二、魔獸化 ---------- */
  const SCL = () => HH() * SD(H.y) / (400 * 0.3) * 0.43;   /* 真身原圖約 3 倍主角 → 1.3 倍（r3.429.0：1.8 太大） */
  const dur = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; }, evT = (n, j) => { const c = CL(n); if (!c || !c.evs) return 10; let s = 0; for (let i = 0; i < c.evs[j] && i < c.f.length; i++) s += c.f[i][6]; return Math.max(1, Math.round(s / TK)); };
  const fxP = (n, x, y, o) => BE.fx.push(Object.assign({ n, x, y, t: 0, k: 1, face: 1 }, o || {}));
  function mouth() { const c = CL(BE.mv ? BE.mv.an : 'dt_idle'); let t = BE.mv ? BE.mv.t * TK : G.t * TK; if (c && BE.mv && BE.mv.hold) t = A.dur(c) * 0.62 + (G.t % 20) * TK * 0.5;   /* r3.634.2：吐息定格時嘴巴位置跟畫面同一格（原本照實際時間算，越後面越偏） */
    if (!c || !c.sk) return [H.x + H.face * HH() * 1.2, H.y - HH() * 1.4]; let i = 0, s = c.loop ? t % A.dur(c) : t; for (; i < c.f.length - 1; i++) { s -= c.f[i][6]; if (s < 0) break; }
    const o = c.sk[i] && c.sk[i].mouth, fs = c.f[i][8] || 1; return o ? [H.x + H.face * o[0] * fs * SCL(), H.y + o[1] * fs * SCL()] : [H.x + H.face * HH() * 1.2, H.y - HH() * 1.4]; }
  const near = (x, y, r) => foes().filter(e => Math.hypot(e.x - x, (e.y - y) * 1.4) < r);
  const inLane = (e, x0, y0, len, w, f) => { const dx = (e.x - x0) * f; return dx > -20 && dx < len && Math.abs(e.y - y0) < w; };
  const dmg = (e, m, big) => G.damageOni(e, m, big, false, { rune: 1 });
  const MV = {
    claw: { an: 'dt_claw_swipe', go(m) { m.H = [evT('dt_claw_swipe', 0), evT('dt_claw_swipe', 1)]; },
      step(m) { const k = HH() * SD(H.y); if (m.H.includes(m.t)) { const last = m.t === m.H[1], cx = H.x + H.face * k * 1.1; for (const e of near(cx, H.y, k * 1.5)) { dmg(e, last ? 2.6 : 1.8, true); e.kb = H.face * (last ? 16 : 8) / (e.ratio || 1); if (last && !e.boss && !e.bb) e.stun = Math.max(e.stun || 0, 50); }
          const BB = G.BOSS; if (BB && BB.clawFx) { BB.clawFx(cx, H.y - k * 0.75, k * (last ? 1.5 : 1.25), H.face, ['#c8203a', '#ffd0d8', '#24060c'], last ? 'CL8' : 'CL2'); if (last) BB.stompFx(cx, H.y, 1.2, ['#c8203a', '#ffd0d8', '#24060c']); }   /* r3.626.0：同頭目標準：血色爪痕＋重擊地裂 */
          if (last) { SC.shake = Math.max(SC.shake || 0, 9); if (!(BB && BB.stompFx)) fxP('fx_dive_impact', cx, H.y, { k: 0.7 }); } else if (!(BB && BB.clawFx)) fxP('fx_blood_arc', cx, H.y - k * 0.8, { face: H.face, k: 0.8 }); } } },
    breath: { an: 'dt_fire_breath', go(m) { m.T0 = evT('dt_fire_breath', 0); m.T1 = m.T0 + sec(1.5); m.L = Math.max(dur('dt_fire_breath'), m.T1 + 10); },
      step(m) { const SFb = G.SLASHFX && G.SLASHFX.breath && G.SLASHFX.v2 && G.SLASHFX.v2(); const was = m.fire; m.fire = m.t >= m.T0 && m.t < m.T1; if (was && !m.fire && SFb) G.SLASHFX.breathEnd(...mouth());   /* r3.634.0：收火冒煙 */
        if (!SFb && m.fire && m.t % 12 === 0 && G.BOSS && G.BOSS.inkFx) { const k = HH() * SD(H.y), r = k * (1.8 + Math.random() * 3.4); G.BOSS.inkFx('FI4', H.x + H.face * r, H.y - k * 0.3, k * (0.9 + r / k * 0.08), ['#ff6a1a', '#fff0b0', '#3a1008'], { life: 520, grow: 0.2 }); }   /* r3.626.0：吐息沿路竄火 */
        if (m.fire && m.t % 10 === 0) { const k = HH() * SD(H.y); for (const e of foes()) if (inLane(e, H.x, H.y, k * 5.5, 46, H.face)) { dmg(e, 0.6, false); if (G.RUNE && G.RUNE.burn) G.RUNE.burn(e); if (SFb) G.SLASHFX.breathHit(e.x, e.y - HH() * SD(e.y) * (e.ratio || 1) * 0.5); } }
        if (m.fire && m.an === 'dt_fire_breath') { const c = CL('dt_fire_breath'); if (c && m.t * TK > A.dur(c) * 0.75) m.hold = 1; } } },
    gust: { an: 'dt_wing_gust', go(m) { m.T = evT('dt_wing_gust', 0); },
      step(m) { if (m.t === m.T) { const k = HH() * SD(H.y); if (!(G.BOSS && G.BOSS.galeFx && G.BOSS.galeFx(H.x, H.y, H.face, 6, ['#c8203a', '#ffd0d8', '#24060c']))) fxP('fx_wing_gust', H.x + H.face * k * 1.2, H.y - k * 0.5, { face: H.face, k: 1.2 });   /* r3.626.0：翼風＝風壓（同德古拉頭目），不是火 */ SC.shake = Math.max(SC.shake || 0, 5);
          for (const e of foes()) if (inLane(e, H.x, H.y, k * 6, 90, H.face)) { dmg(e, 1.4, true); e.kb = H.face * 20 / (e.ratio || 1); } } } },
    dive: { an: 'dt_dive', go(m) { const k = HH() * SD(H.y); let tg = null, bd = k * 7; for (const e of foes()) { const dd = Math.hypot(e.x - H.x, (e.y - H.y) * 1.4); if (dd < bd && Math.sign(e.x - H.x) !== -H.face) { bd = dd; tg = e; } }
        const p = tg ? [tg.x - H.face * k * 0.4, tg.y] : [H.x + H.face * k * 3.5, H.y], q = (SC.snap && SC.snap(p[0], p[1], 'walk', 160)) || p; m.x0 = H.x; m.y0 = H.y; m.tx = q[0]; m.ty = q[1]; m.T = evT('dt_dive', 0); },
      step(m) { if (m.t <= m.T) { const r = m.t / m.T; H.x = m.x0 + (m.tx - m.x0) * r; H.y = m.y0 + (m.ty - m.y0) * r; }
        if (m.t === m.T) { const k = HH() * SD(H.y); if (G.BOSS && G.BOSS.stompFx) { G.BOSS.stompFx(H.x, H.y, 1.8, ['#c8203a', '#ffd0d8', '#24060c']); G.BOSS.clawFx(H.x + H.face * k * 0.4, H.y - k * 0.6, k * 1.4, H.face, ['#c8203a', '#ffd0d8', '#24060c'], 'CL8'); } else fxP('fx_dive_impact', H.x, H.y, { k: 1.1 });   /* r3.626.0：俯衝落地 */ SC.shake = Math.max(SC.shake || 0, 12); for (const e of near(H.x, H.y, k * 1.8)) { dmg(e, 3.0, true); e.kb = Math.sign(e.x - H.x || H.face) * 12 / (e.ratio || 1); } } } } };
  function start(k) { if (BE.mv) return; const M = MV[k]; const m = { k, an: M.an, t: 0, L: dur(M.an) }; M.go(m); BE.mv = m; } BE.start = start;
  function beastStep() { const IN = G.IN;
    if (BE.mist > 0) { BE.mist--; if (BE.mist === 0 && BE.pend === 'on') { BE.t = sec(30); BE.pend = null; } }
    if (!BE.on()) return; BE.t--; G.BUFF && G.BUFF.add('armor', 1, 6);
    const map = { atk: 'claw', c1: 'breath', c2: 'gust', c3: 'dive' }; for (const key in map) if (IN[key]) { IN[key] = false; if (!BE.mv && !(H.act && /dodge|dash/.test(H.act.kind || ''))) start(map[key]); }
    for (const key of ['skA', 'skB', 'ult', 'es']) IN[key] = false;
    if (BE.mv) { const m = BE.mv; if (H.act && /dodge|dash/.test(H.act.kind || '')) BE.mv = null; else { IN.mx = 0; IN.my = 0; m.t++; MV[m.k].step(m); if (m.t >= m.L) BE.mv = null; } }
    if (BE.t === 0) { BE.mist = 24; fxP('fx_red_mist', H.x, H.y - HH() * 0.6, { k: 0.9 }); if (G.BOSS && G.BOSS.smokeFx) G.BOSS.smokeFx(H.x, H.y, HH() * 1.4, ['#c8203a', '#ffd0d8', '#24060c']); BE.mv = null; G.UI.toast('變回原本的樣子'); } }
  /* 魔獸化按鍵（裝備技） */
  (function es() { const E = G.ESK; if (!E || !E.L || !E.DESC) return G.WAIT(es, 80); if (E.L.some(s => s.id === 'beast')) return;
    E.L.push({ id: 'beast', n: '魔獸化', src: '吸血鬼三件', cd: 180, ok: () => set() && !BE.on(), run() { Promise.resolve(A.load(UK)).catch(() => {}); BE.mist = 24; BE.pend = 'on'; fxP('fx_red_mist', H.x, H.y - HH() * 0.6, { k: 0.9 }); if (G.BOSS && G.BOSS.smokeFx) G.BOSS.smokeFx(H.x, H.y, HH() * 1.4, ['#c8203a', '#ffd0d8', '#24060c']);   /* r3.626.0：變身血霧 */ G.UI.banner('魔獸化', '德古拉的真身——30 秒'); } });
    E.DESC.beast = '變身德古拉真身 30 秒：爪擊、火焰吐息、翼風、俯衝；不會被擊退'; })();
  /* 主角繪製：變身中畫真身 */
  (function hd() { if (!G.drawHero) return G.WAIT(hd, 60); const d0 = G.drawHero; G.drawHero = function () { if (!BE.on() || !U()) return d0.apply(this, arguments);
      const m = BE.mv, n = m ? m.an : H.st === 'walk' ? 'dt_walk' : 'dt_idle', c = CL(n) || CL('dt_idle'); if (!c) return d0.apply(this, arguments);
      let t = m ? m.t * TK : G.t * TK; if (m && m.hold) { const c0 = c; t = A.dur(c0) * 0.62 + (G.t % 20) * TK * 0.5; }
      const fr = A.frameAt(c, t), s = SCL(); if (G.shE) G.shE(ctx, H.x, H.y, HH() * SD(H.y) * 0.65, HH() * SD(H.y) * 0.16, null, .3);
      A.draw(U(), fr, H.x, H.y, s, H.face < 0, 1);
      if (m && m.k === 'breath' && G.SLASHFX && G.SLASHFX.breath && G.SLASHFX.v2 && G.SLASHFX.v2()) { const p = mouth(), k = HH() * SD(H.y), pre = m.t >= m.T0 - 12 && m.t < m.T0, on = m.fire;   /* r3.634.0：血紅火流（粒子錐形）取代三段貼圖；開口前嘴邊先聚火 */
        if (on || pre) { const g = on ? 1 : (m.t - (m.T0 - 12)) / 12, r = k * (0.28 + 0.12 * g) * (0.9 + 0.1 * Math.sin(G.t * 0.7)), gr = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); gr.addColorStop(0, 'rgba(255,240,200,' + 0.9 * g + ')'); gr.addColorStop(0.4, 'rgba(255,120,50,' + 0.6 * g + ')'); gr.addColorStop(1, 'rgba(150,10,30,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 6.283); ctx.fill(); ctx.restore(); }
        if (on) { const ex = H.x + H.face * k * 5.5, ey = H.y - k * 0.05, an = Math.atan2(ey - p[1], ex - p[0]), Lj = Math.hypot(ex - p[0], ey - p[1]) * 0.34; ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(an); ctx.globalCompositeOperation = 'lighter';   /* r3.634.1：嘴到火流之間補一道連續噴流，火從嘴裡接出去 */
          for (let i = 0; i < 4; i++) { const ph = G.t * 0.9 + i * 1.7, L = Lj * (0.75 + 0.25 * Math.sin(ph)), W = k * (0.05 + 0.035 * i) * (1 + 0.25 * Math.sin(ph * 1.3)), oy = Math.sin(ph * 0.8 + i) * k * 0.05, gj = ctx.createLinearGradient(0, 0, L, 0);
            gj.addColorStop(0, 'rgba(255,245,210,' + (0.6 - i * 0.1) + ')'); gj.addColorStop(0.35, 'rgba(255,160,60,' + (0.38 - i * 0.06) + ')'); gj.addColorStop(0.75, 'rgba(210,40,40,' + (0.16 - i * 0.03) + ')'); gj.addColorStop(1, 'rgba(120,10,20,0)'); ctx.fillStyle = gj;
            ctx.beginPath(); ctx.moveTo(0, -W * 0.2); ctx.quadraticCurveTo(L * 0.6, -W * 1.3 + oy, L, oy); ctx.quadraticCurveTo(L * 0.6, W * 1.3 + oy, 0, W * 0.2); ctx.closePath(); ctx.fill(); } ctx.restore(); }
        if (on && m.bt !== G.t) { m.bt = G.t; const ex = H.x + H.face * k * 5.5, ey = H.y - k * 0.05; G.SLASHFX.breath(p[0], p[1], Math.atan2(ey - p[1], ex - p[0]), Math.hypot(ex - p[0], ey - p[1]), H.y, G.t); } }
      else if (m && m.k === 'breath' && m.fire) { const p = mouth(), cf = CL('fx_fire_breath'); if (cf) {   /* r3.430.0：火從嘴巴斜斜噴到傷害範圍尾端（5.5 個身高），分 3 段接起來、越遠越大 */
        const k = HH() * SD(H.y), ex = H.x + H.face * k * 5.5, ey = H.y - k * 0.05, dx = (ex - p[0]) * H.face, dy = ey - p[1], D = Math.hypot(dx, dy), ang = Math.atan2(dy, dx), N = 3, W0 = cf.f[0][2] || 283;
        ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(H.face, 1); ctx.rotate(ang); for (let i = 0; i < N; i++) { const sc = D / N * 1.6 / W0 * (0.85 + 0.25 * i); A.draw(U(), A.frameAt(cf, G.t * TK + i * 170), D * i / N * 0.78, 0, sc, false, 1); } ctx.restore(); } } }; })();
  /* 特效（紅霧、爪痕、翼風、落地） */
  (function fx() { if (!G.drawFx) return G.WAIT(fx, 60); const f0 = G.drawFx; G.drawFx = function () { const r = f0.apply(this, arguments); try { const u = U(); batDraw(); if (!u) return r;
      for (const f of BE.fx) { const c = CL(f.n); if (!c) continue; A.draw(u, A.frameAt(c, f.t * TK), f.x, f.y, HH() * SD(f.y) / (400 * 0.3) * f.k, f.face < 0, 1); } } catch (x) {} return r; }; })();
  (function hh() { if (!G.heroStep) return G.WAIT(hh, 60); const hs0 = G.heroStep; G.heroStep = function () { try { if (G.mode === 'play') { beastStep(); batStep();
        for (const f of BE.fx) f.t++; for (let i = BE.fx.length - 1; i >= 0; i--) { const c = CL(BE.fx[i].n); if (!c || BE.fx[i].t * TK > A.dur(c)) BE.fx.splice(i, 1); } } } catch (x) { console.warn('beast', x); } return hs0.apply(this, arguments); }; })();
  const en0 = SC.enter; SC.enter = function () { BE.mv = null; BE.fx.length = 0; BAT.L.length = 0; BAT.a = 0; return en0.apply(this, arguments); };
  /* 按鍵：變身中招式 1～3、斬換名稱；技／奧義／裝備技藏起來 */
  BE.labels = { atk: '爪', c1: '吐息', c2: '翼風', c3: '俯衝' };
  BE.drawBtns = function (B, round) { B.c1.label = '吐'; B.c2.label = '翼'; B.c3.label = '衝'; round(B.c1, 'c1', false, 0, '吐息', false, false, null); round(B.c2, 'c2', false, 0, '翼風', false, false, null); round(B.c3, 'c3', false, 0, '俯衝', false, false, null);
    const b = B.es; if (b) { ctx.save(); ctx.fillStyle = 'rgba(160,20,30,.75)'; G.rr(b.x - 26, b.y - 9, 52, 18, 9); ctx.fill(); G.txt(Math.ceil(BE.t / 60) + ' 秒', b.x, b.y + 0.5, 10, '#ffe0d0', 'center', G.FONT, 900); ctx.restore(); } };
  BE.start = start; BE.MV = MV; BE.BAT = BAT;
}));

/* ■ 287_ring_clone
 * 說明    : ・觸發：裝備「閃爍的金戒指」（vp_ring），主角普攻（H.act.kind＝atk）命中時 30% 機率；冷卻 15 秒；場上最多 1 個。
 *           ・分身：持續 10 秒（最後 0.5 秒淡出）。自己找 10 身高內最近的敵人 → 跑過去 → 依目前武器的普攻段數輪流出手；沒敵人就跟在主角身後。
 *             近戰：出手時間 45% 打前方 1.3 身高扇形內的敵人；和弓／火槍：站在 4 身高外放箭／開槍（VX.shot）。傷害＝主角攻擊 50%（每下）。
 *             不會被打、不佔出手名額、不觸發其他裝備效果（傷害帶 rune 標記）。
 *           ・外觀：畫的時候把主角的位置／動作暫時換成分身的，直接呼叫 G.drawHero——跟主角目前的外觀、武器、職業外觀完全一致；半透明＋腳下紅光。
 *           ・效能：分身放在 G.NPC（跟角色一起依 y 排序繪製），每格只算一個單位；換地圖清空。
 * 依賴    : 03_actors（drawHero／heroFrame／drawNpc／damageOni）、12_anim、13_weapons（WPN.unit／cur／actK）、76_vfx（VX.shot）、100_meibutsu（ON）
 */
G.MOD(2690, '287_ring_clone', (function () {
  'use strict';
  const H = G.H, SC = G.SC, A = G.ANIM, HH = G.FN.hh, S = G.FN.depth, TK = 1000 / 60;
  const P = 0.3, CD = 900, LIFE = 600, DMG = 0.5;
  const on = () => { try { return !!G.MEIBUTSU.ON().vp_ring; } catch (x) { return false; } };
  let C = null, cd = 0;
  const foes = () => G.E.filter(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && (e.delay || 0) <= 0 && e.alpha !== 0);   /* r3.541：訓練場叫出來的怪（e.train）也要打 */
  const ranged = () => /yumi|teppo/.test(G.WPN.curId() || '');
  function clip(n) { const u = G.WPN.unit(); const r = u && u.act[n]; if (r && !r._p && G.WPN.patchAct) G.WPN.patchAct(n, r); return r; }
  const ticks = r => r.c && r.c.dur ? r.c.dur : Math.max(6, Math.round(A.dur(r) / TK));
  function spawn() { const k = HH() * S(H.y), x0 = H.x - H.face * k * 0.7, y0 = H.y + k * 0.25, q = (SC.snap && SC.snap(x0, y0, 'walk', 80)) || [H.x, H.y];
    C = { ringClone: 1, st: 'decoy', name: '', x: q[0], y: q[1], face: H.face, t: 0, life: LIFE, cst: 'idle', ms: 0, act: null, at: 0, ci: 0, wait: 10, tg: null, hp: 1, hpMax: 1 };
    G.NPC.push(C); if (G.VX && G.VX.ring) G.VX.ring({ x: C.x, y: C.y, r0: 0.2, r1: 1.2, lw: 0.1, life: 16, col: '255,70,70' }); }
  function kill() { if (!C) return; const c = C; C = null; G.NPC = G.NPC.filter(n => n !== c); }
  /* 觸發：主角普攻命中 */
  (function hk() { if (!G.damageOni || !G.MEIBUTSU) return G.WAIT(hk, 80); const d0 = G.damageOni;
    G.damageOni = function (e, m, big, fc, opt) { const h0 = e && e.hp, r = d0.apply(this, arguments);
      try { if (!C && cd <= 0 && e && e.hp < h0 && !e.ally && !(opt && (opt.party || opt.rune)) && H.act && H.act.kind === 'atk' && G.mode === 'play' && on() && Math.random() < P) { cd = CD; spawn(); } } catch (x) {}
      return r; }; })();
  /* 出手 */
  function hit(c) { const k = HH() * S(c.y), D = { rune: 1, clone: 1 };
    if (ranged()) { const t = c.tg; if (!t || !G.VX || !G.VX.shot) return; const teppo = G.WPN.curId() === 'teppo', z = k * (teppo ? 0.62 : 0.7), dx = t.x - c.x, sp = HH() * S(c.y) * (teppo ? 0.75 : 0.3);
      G.VX.shot({ k: teppo ? 'bullet' : 'arrow', x: c.x + c.face * k * 0.6, y: c.y, z, vx: (Math.sign(dx) || c.face) * sp, vy: 0, range: k * 9, pierce: 1,  col: teppo ? '255,190,100' : '255,240,200', trail: teppo ? 0 : 4,
        onHit: e => { G.damageOni(e, DMG, false, false, D); if (G.VX.impact) G.VX.impact(e, 'light', teppo ? 'shot' : 'arrow'); } }); return; }
    try { if (G.SLASHFX && G.SLASHFX.cloneFx) G.SLASHFX.cloneFx(c.x, c.y, c.face, (c.ci || 1) - 1); } catch (x) {}   /* r3.530.0：分身出手畫普攻刀光 */
    let n = 0; for (const e of foes()) { const dx = (e.x - c.x) * c.face, bx = G.bodyX ? G.bodyX(e) : 0; if (dx > -k * 0.3 && dx < k * 1.3 + bx && Math.abs(e.y - c.y) < k * 0.45 + bx * 0.3) { G.damageOni(e, DMG, false, false, D); n++; } }
    if (n && G.VX && G.VX.impact && c.tg && c.tg.hp > 0) G.VX.impact(c.tg, 'light', 'cut'); }
  function walk(c, tx, ty, run) { const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy); if (d < 5) { c.cst = 'idle'; c.stk = 0; return true; }
    const sp = (run ? 3.0 : 2.2) * S(c.y), nx = c.x + dx / d * sp, ny = c.y + dy / d * sp * 0.75, x0 = c.x, y0 = c.y; if (SC.walkable(nx, ny)) { c.x = nx; c.y = ny; } else if (SC.walkable(nx, c.y)) c.x = nx; else if (SC.walkable(c.x, ny)) c.y = ny;
    else { const px = -dy / d * sp, py = dx / d * sp * 0.75, sg = c.sg || (c.sg = Math.random() < 0.5 ? 1 : -1); if (SC.walkable(c.x + px * sg, c.y + py * sg)) { c.x += px * sg; c.y += py * sg; } else c.sg = -sg; }   /* r3.536：正面被擋就沿牆側移 */
    c.face = Math.sign(dx) || c.face; c.cst = 'walk'; c.run = run;
    if (Math.hypot(c.x - x0, c.y - y0) < sp * 0.3) { if ((c.stk = (c.stk || 0) + 1) > 24) { c.stk = 0; if (c.tg) { c.bad = c.tg; c.badT = c.t + 180; } c.tg = null; c.cst = 'idle'; c.wait = 10; } } else c.stk = 0;   /* 原地走 0.4 秒：放棄這個目標 3 秒，避免一直原地踏步 */
    return false; }
  function step(c) { c.t++; c.ms += TK; const k = HH() * S(c.y);
    if (c.act) { c.at++; if (!c.hit && c.at >= Math.round(c.act.T * (ranged() ? 0.5 : 0.45))) { c.hit = 1; hit(c); } if (c.at >= c.act.T) { c.act = null; c.wait = ranged() ? 14 : 6; c.cst = 'idle'; } return; }
    if (c.wait > 0) c.wait--;
    if (!c.tg || c.tg.st === 'dead' || c.tg.hp <= 0 || c.t % 20 === 0) { let b = null, bd = HH() * 10; for (const e of foes()) { if (e === c.bad && c.t < c.badT) continue; const d = Math.hypot(e.x - c.x, (e.y - c.y) * 1.4); if (d < bd) { bd = d; b = e; } } c.tg = b; }
    const e = c.tg;
    if (!e) { const hx = H.x - H.face * k * 0.9, hy = H.y + k * 0.2; if (Math.hypot(hx - c.x, hy - c.y) > k * 0.4) walk(c, hx, hy, Math.hypot(hx - c.x, hy - c.y) > k * 2); else { c.cst = 'idle'; c.face = H.face; } return; }
    const bx = G.bodyX ? G.bodyX(e) : 0, R = ranged(), want = R ? k * 4 : k * 0.75 + bx, dx = e.x - c.x, dy = e.y - c.y, d = Math.hypot(dx, dy * 1.4);
    if ((R ? d <= k * 5.5 && Math.abs(dy) < 15 * S(c.y) * Math.max(0.8, e.ratio || 1) : d <= want + k * 0.15 && Math.abs(dy) < k * 0.35)) { c.face = Math.sign(dx) || c.face; c.cst = 'idle';
      if (c.wait <= 0) { const L = (G.WPN.cur() && G.WPN.cur().combo) || []; const n = L[c.ci % Math.max(1, L.length)], r = n && clip(n); c.ci++;
        if (r) { c.act = { name: n, r, T: ticks(r), kind: 'atk' }; c.at = 0; c.hit = 0; c.cst = 'atk'; } } }
    else walk(c, e.x - Math.sign(dx || 1) * want, e.y, d > k * 2.5); }
  /* 每格：計時、分身行動 */
  (function hs() { if (!G.heroStep) return G.WAIT(hs, 60); const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments);
      try { if (cd > 0) cd--; if (C) { if (!on() || C.t >= C.life) kill(); else step(C); } } catch (x) { console.warn('ring clone', x); kill(); }
      return r; }; })();
  /* 畫：把主角狀態換成分身的，呼叫 drawHero（外觀、武器、職業外觀都跟主角一樣） */
  const KEYS = ['x', 'y', 'face', 'act', 'st', 't', 'ms', 'run', 'hop', 'recov', 'lastFr', 'lastN', 'inv', 'loaded', '_hid', 'guard', 'combo', 'flash'];
  let drawing = 0;
  (function hd() { if (!G.drawNpc || !G.drawHero) return G.WAIT(hd, 60); const dn0 = G.drawNpc;
    G.drawNpc = function (n) { if (!n || !n.ringClone) return dn0.apply(this, arguments); if (drawing) return; const c = n, ctx = G.ctx, s = S(c.y), k = HH() * s;
      const fa = Math.min(1, c.t / 10) * Math.min(1, (c.life - c.t) / 30);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 * fa * (0.75 + 0.25 * Math.sin(G.t * 0.15)); const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, k * 0.45);
      g.addColorStop(0, 'rgba(255,60,60,1)'); g.addColorStop(1, 'rgba(255,60,60,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(c.x, c.y, k * 0.45, k * 0.13, 0, 0, 6.283); ctx.fill(); ctx.restore();
      const bak = {}; for (const q of KEYS) bak[q] = H[q];
      H.x = c.x; H.y = c.y; H.face = c.face; H.act = c.act; H.st = c.act ? 'atk' : c.cst; H.t = c.at; H.ms = c.ms; H.run = !!c.run; H.hop = 0; H.recov = 0; H.inv = 0; H.loaded = 0; H._hid = 0; H.guard = false; H.flash = 0;
      drawing = 1; ctx.save(); ctx.globalAlpha = 0.72 * fa;
      try { G.drawHero(); } catch (x) {} finally { ctx.restore(); drawing = 0; for (const q of KEYS) H[q] = bak[q]; } }; })();
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { C = null; return en0(id); };
  G.RINGCLONE = { get c() { return C; }, spawn, kill, get cd() { return cd; }, rst: () => { cd = 0; } };
}));

/* ■ 302_runefx
 * 說明    : ・風刃：普攻接到最後一段前，有機率（Lv1／2／3＝25／35／45%）先多出一段普通攻擊，重擊延到下一段（03 nextCombo 問 G.RUNE.kazeX）。
 *           ・貫穿：拿弓、鐵砲時，主角射出的箭與彈穿透 +1（G.PROJ 裡的主角飛行物）。
 *           ・護符：每 10 秒擋下一次攻擊（受擊整下不扣血）。
 *           ・狐憑、重斬、雷擊在 88_rune；勾玉輪（共鳴 +2）在 129_magatama。
 * 依賴    : 88_rune（G.RUNE.lvOf）、03_actors（nextCombo、G.PROJ、hurtHero）
 */
G.MOD(2820, '302_runefx', (function () {
  'use strict';
  const H = G.H;
  (function hk(n) { n = n || 0; const RU = G.RUNE; if (!RU || !RU.lvOf || !G.hurtHero || !G.PROJ) { if (n < 300) setTimeout(() => hk(n + 1), 80); return; }
    const lv = id => RU.lvOf(id) || 0;
    RU.kazeX = () => { const L = lv('kaze'); return L > 0 && Math.random() < [0, 0.25, 0.35, 0.45][Math.min(3, L)]; };
    /* 貫穿：包 G.PROJ.push（陣列換掉時重包） */
    const wrapP = () => { const P = G.PROJ; if (!P || P._rnP) return; const p0 = P.push; P._rnP = 1;
      P.push = function () { try { if (lv('un') && /yumi|teppo/.test((G.WPN && G.WPN.curId && G.WPN.curId()) || '')) for (const o of arguments) if (o && o.hits && !o.foe && !o.party && typeof o.pierce === 'number') o.pierce += 1; } catch (x) {} return p0.apply(this, arguments); }; };
    wrapP(); setInterval(wrapP, 500);
    /* 護符 */
    let fuT = 0; const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) {
      if (lv('tsuru') && G.t >= fuT && H.hp > 0 && !(H.inv > 0)) { fuT = G.t + 600; H.inv = Math.max(H.inv || 0, 20); G.NUMS.push({ x: H.x, y: H.y - G.HERO_H * G.SC.depth(H.y) - 10, v: '護符', t: 0, col: '#f4efe0' }); return false; }
      return hh0.apply(this, arguments); };
  })();
}));

/* ■ 303_eqsk2
 * 說明    : （257 的三個裝備技改成這裡的效果；原本的風球、追蹤狐火、光柱不再出現）
 *           ・疾風陣（風切 4 件）10 秒：身法技能冷卻減半、移動速度 +10%、普攻 50% 機率多一段（重擊延後一段）　冷卻 30 秒
 *           ・狐之舞（狐火 4 件）10 秒：身邊出現 3 個分身，跟著用普攻幫打　冷卻 30 秒
 *           ・天門開（天門 4 件）10 秒：每第 10 次命中，下一擊必定會心並擊飛　冷卻 30 秒
 * 依賴    : 257_eqskill（G.ESK、SK 清單 ESK.L、win 規則：ESK.act／ON.set）、88_rune（G.RUNE.ON／dmg／near）、302_runefx（RUNE.kazeX）、
 *           03_actors（heroStep、damageOni、H.cd）、48_occlude（OCC.add 深度排序）、12_anim、13_weapons（WPN.unit／cur().combo）
 */
G.MOD(2830, '303_eqsk2', (function () {
  'use strict';
  const H = G.H, A = G.ANIM, ctx = G.ctx, HH = G.FN.hh, SD = G.FN.depth, sec = G.FN.frames, TK = 1000 / 60;
  const CL = [];   /* 狐之舞分身 */
  function start(k, s, end) { const E = G.ESK, O = G.RUNE.ON; E.act[k] = sec(s); O.set[k] = 1; E.end = E.end || {}; E.end[k] = end || null; }
  const banner = (a, b) => G.UI.banner(a, b);
  const DEF = {
    wind: { n: '疾風陣', cd: 30, run() { banner('疾風陣', '身法冷卻減半・普攻多一段'); start('wind2', 10); if (G.ESK.vf) G.ESK.vf('wind', 'on'); if (G.BUFF) G.BUFF.add('mspd', 10, sec(10)); } },
    foxfire: { n: '狐之舞', cd: 30, run() { banner('狐之舞', '三個分身一起出手'); CL.length = 0; if (G.ESK.vf) G.ESK.vf('foxfire', 'on');
      for (let i = 0; i < 3; i++) CL.push({ i, x: H.x, y: H.y, ox: [-1.1, 1.1, 0][i], oy: [-14, -14, 22][i], f: H.face, t: 0, k: 0, ms: 0, cd: 10 + i * 8, tg: null, a: 0 });
      start('fox2', 10, () => { for (const c of CL) c.out = 1; }); } },
    tenmon: { n: '天門開', cd: 30, run() { banner('天門開', '第 10 次命中必會心並擊飛'); tenN = 0; tenLift = 0; if (G.ESK.vf) G.ESK.vf('tenmon', 'on'); start('ten2', 10, () => { tenLift = 0; }); } } };
  /* 換掉 257 清單裡的三項（名稱、冷卻、效果） */
  (function hk(n) { n = n || 0; const E = G.ESK; if (!E || !E.L || !E.L.length || !G.RUNE || !G.RUNE.ON) { if (n < 300) setTimeout(() => hk(n + 1), 80); return; }
    for (const s of E.L) { const d = DEF[s.id]; if (!d) continue; s.n = d.n; s.cd = d.cd; s.run = d.run; }
    if (E.DESC) Object.assign(E.DESC, { wind: '10 秒：身法技能冷卻減半、移動速度 +10%、普攻 50% 機率多一段（重擊延後一段）', foxfire: '10 秒：身邊出現 3 個分身，跟著用普攻幫打', tenmon: '10 秒：每第 10 次命中，下一擊必定會心並擊飛' }); })();

  /* ---------- 疾風陣：身法冷卻減半、普攻多一段 50% ---------- */
  (function hkK(n) { n = n || 0; const RU = G.RUNE; if (!RU || !RU.kazeX) { if (n < 300) setTimeout(() => hkK(n + 1), 80); return; }
    const k0 = RU.kazeX; RU.kazeX = () => (RU.ON.set.wind2 && Math.random() < 0.5) || k0(); })();

  /* ---------- 天門開 ---------- */
  let tenN = 0, tenLift = 0;
  (function hkD() { if (!G.damageOni || !G.RUNE) return G.WAIT(hkD, 80); const d0 = G.damageOni;
    G.damageOni = function (e, m, big, fc, opt) { const on = G.RUNE.ON.set.ten2, hero = on && e && e.st !== 'dead' && !(opt && (opt.party || opt.rune || opt.dot || opt.mg)) && !G._bleedTick, n0 = G.NUMS.length;
      const r = d0.apply(this, arguments);
      if (hero) { const nm = G.NUMS[G.NUMS.length - 1], crit = G.NUMS.length > n0 && nm && nm.crit;
        if (tenLift && crit) { tenLift = 0; if (!e.boss && !e.bb && G.KT && G.KT.lift) G.KT.lift(e, 1.1); if (!(G.ESK.vf && G.ESK.vf('tenmon', 'up', { x: e.x, y: e.y }))) try { G.VX.glow && G.VX.glow({ x: e.x, y: e.y, r: 1.3, col: '255,240,190', life: 18 }); G.VX.spark({ x: e.x, y: e.y, z: HH() * 0.5, n: 12, spd: 6, col: '255,235,170' }); } catch (x) {} G.SC.shake = Math.max(G.SC.shake || 0, 4); }
        else if (++tenN % 10 === 0 && G.BUFF) { G.BUFF.add('nextCrit', 100, 300); tenLift = 1; if (G.ESK.vf) G.ESK.vf('tenmon', 'rdy'); } }
      return r; }; })();

  /* ---------- 步進：疾風陣冷卻、狐之舞分身 ---------- */
  const near = (x, y, r) => { let b = null, bd = r; for (const e of G.E) { if (e.st === 'dead' || e.hp <= 0 || e.ally || e.alpha === 0) continue; const d = Math.hypot(e.x - x, (e.y - y) * 1.4); if (d < bd) { bd = d; b = e; } } return b; };
  function stepClones() { const W = G.WPN, u = W && W.unit && W.unit(), combo = (W && W.cur && W.cur().combo) || [], k = HH() * SD(H.y);
    for (let j = CL.length - 1; j >= 0; j--) { const c = CL[j]; c.t++;
      if (c.out) { c.a -= 0.06; if (c.a <= 0) CL.splice(j, 1); continue; } c.a = Math.min(0.62, c.a + 0.05);
      if (!c.tg || c.tg.st === 'dead' || c.tg.hp <= 0) c.tg = near(H.x, H.y, k * 4.5);
      const hx = H.x + c.ox * k, hy = H.y + c.oy, tx = c.tg ? c.tg.x - Math.sign(c.tg.x - hx || 1) * k * 0.7 : hx, ty = c.tg ? c.tg.y + c.oy * 0.4 : hy;
      if (!c.atk) { c.x += (tx - c.x) * 0.12; c.y += (ty - c.y) * 0.12; if (c.tg) c.f = Math.sign(c.tg.x - c.x) || c.f; else c.f = H.face; }
      if (c.atk) { c.ms += TK; const rec = u && u.act[c.atk]; const T = rec ? A.dur(rec) : 400;
        if (!c.hit && c.ms >= T * 0.45) { c.hit = 1; const big = c.k % combo.length === combo.length - 1; let n = 0; try { if (G.SLASHFX && G.SLASHFX.cloneFx) G.SLASHFX.cloneFx(c.x, c.y, c.f, c.k); } catch (x) {}   /* r3.531.0：分身出手畫普攻刀光 */
          for (const e of G.E) { if (e.st === 'dead' || e.hp <= 0 || e.ally) continue; const dx = (e.x - c.x) * c.f; if (dx > -k * 0.2 && dx < k * 1.3 && Math.abs(e.y - c.y) < k * 0.5) { G.RUNE.dmg(e, big ? 0.7 : 0.4, big); if (++n >= 3) break; } } }
        if (c.ms >= T) { c.atk = null; c.k++; c.cd = 6; } }
      else if (--c.cd <= 0 && c.tg && Math.hypot(c.tg.x - c.x, (c.tg.y - c.y) * 1.4) < k * 1.5 && combo.length) { c.atk = combo[c.k % combo.length]; c.ms = 0; c.hit = 0; } } }
  (function hkS() { if (!G.heroStep || !G.ESK) return G.WAIT(hkS, 80); const s0 = G.heroStep;
    G.heroStep = function () { const r = s0.apply(this, arguments); try { const O = G.RUNE && G.RUNE.ON;
        if (O && O.set.wind2) for (const ck in H.cd) if (ck.indexOf('m:') === 0 && H.cd[ck] > 0) H.cd[ck]--;   /* 身法冷卻減半 */
        if (CL.length) stepClones(); } catch (x) { console.warn('eqsk2', x); } return r; }; })();
  /* 換圖：分身、效果清掉 */
  (function hkE() { const SC = G.SC; if (!SC.enter || !G.RUNE) return G.WAIT(hkE, 80); const e0 = SC.enter;
    SC.enter = function () { CL.length = 0; tenLift = 0; const O = G.RUNE.ON; for (const k of ['wind2', 'fox2', 'ten2']) delete O.set[k]; return e0.apply(this, arguments); }; })();
  /* ---------- 繪製分身（跟主角同一套圖，半透明、帶淡金邊光） ---------- */
  function drawC(c) { const W = G.WPN, u = W && W.unit && W.unit(); if (!u) return; const rec = (c.atk && u.act[c.atk]) || u.act.idle; if (!rec) return;
    const fr = c.atk ? A.frameAt(rec, Math.min(c.ms, A.dur(rec) - 1)) : A.frameAt(rec, (G.t * TK + c.i * 300) % A.dur(rec)); if (!fr) return;
    const s = HH() * SD(c.y) / (u.refH || 130) * ((W.actK && c.atk) ? W.actK(c.atk) || 1 : 1);
    ctx.save(); ctx.globalAlpha = c.a * 0.5; ctx.fillStyle = 'rgba(255,190,110,.5)'; ctx.beginPath(); ctx.ellipse(c.x, c.y, HH() * 0.26, HH() * 0.08, 0, 0, 6.283); ctx.fill(); ctx.restore();
    ctx.save(); ctx.globalAlpha = c.a; ctx.filter = 'sepia(.6) saturate(1.6) hue-rotate(-12deg) brightness(1.15)'; A.draw(u, fr, c.x, c.y, s, c.f < 0, 1); ctx.restore(); }
  (function hkO() { const O = G.OCC; if (!O || !O.add) return G.WAIT(hkO, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); for (const c of CL) L.push({ y: c.y, oc: { fn: () => drawC(c) } }); }; })();
}));

/* ■ 358_jxp
 * 內容    : ・修行之書・小／中／大：讀了直接加「目前職業等級所需經驗」的 5%／15%／40%（不吃其他加成）。
 *           ・職業經驗符：30 分鐘內職業經驗 +100%（跟黃金蘋果同一種效果，不疊加，用新的重新計時）。
 *           ・來源：
 *             世界頭目：中 ×1，25% 再給大 ×1；
 *             其他頭目（不含劇情友軍、世界頭目）：40% 小 ×1，10% 中 ×1；
 *             精英：4% 小 ×1；
 *             合戰：勝利給中 ×1（困難以上再給經驗符 ×1）；
 *             孫六・合戰商店「修行」頁可用軍功換（93_kassen）；雜貨舖依等級用錢買（21_shop）。
 *           ・雜貨舖上架的消耗品（經驗香、武運符、熟練砥石、護身符）也定義在這裡。
 *           ・道場：切磋獲勝加目前等級所需的 門生 2%／師範代 5%／師範 10%；劍豪初勝 30%、再戰 10%；每天合計最多 100%。
 * 依賴    : 256_items（G.ITEMS.IT／add；修行之書的使用在 use() 的 jb 分支）、26_boss（onEnd）、54 STORY.onKill、141_wboss（G.WB2）、93_kassen。
 */
G.MOD(3240, '358_jxp', (function () {
  'use strict';
  const J = G.JXP = { got: null };
  /* 世界頭目（141_wboss win 呼叫） */
  J.wbWin = () => { if (!J.got) return; J.got('jx_book_m', 1, '擊敗世界頭目'); if (Math.random() < 0.25) J.got('jx_book_l', 1, '擊敗世界頭目'); };
  (function hk() { const I = G.ITEMS, B = G.BOSS, ST = G.STORY; if (!I || !I.IT || !B || !B.onEnd || !ST || !ST.onKill) return G.WAIT(hk, 80);
    Object.assign(I.IT, G.DATA['358_jxp'].T);
    const got = (id, n, why) => { const k = I.add(id, n || 1); if (k) G.STORY.later(140, () => G.UI.toast((why ? why + '：' : '') + '得到 ' + I.IT[id].n + (k > 1 ? ' ×' + k : ''))); };
    J.got = got;
    /* 頭目（onEnd 只在打贏時呼叫） */
    const oe0 = B.onEnd; B.onEnd = function (enc) { const r = oe0 && oe0.apply(this, arguments); try { if (!enc || enc.ally) return r; const x = Math.random(); if (x < 0.1) got('jx_book_m', 1, '擊敗頭目'); else if (x < 0.5) got('jx_book_s', 1, '擊敗頭目'); } catch (e) { console.warn('jxp boss', e); } return r; };
    /* 精英 */
    const k0 = ST.onKill.bind(ST); ST.onKill = function (e) { k0(e); try { if (e && e.elite && !e.boss && Math.random() < 0.04) got('jx_book_s', 1); } catch (x) {} };
  })();
  /* 道場：直接加「目前職業等級所需經驗」的 p（不吃加成）；每天合計最多 100% */
  J.pct = (p, why) => { const GR = G.GROW, j = GR && GR.jd && GR.jd(), id = j && j.cur, job = GR && GR.JB && GR.JB[id], L = j && (j.lv[id] || 1); if (!job || L >= job.max) return 0;
    const f = G.SAVE.data.flags, day = new Date().toDateString(); if (!f.djJx || f.djJx.d !== day) f.djJx = { d: day, p: 0 }; const q = Math.min(p, 1 - f.djJx.p);
    if (q <= 0.0001) { G.UI.toast('今天的道場修行經驗已經拿滿了'); return 0; } f.djJx.p += q; const v = Math.max(1, Math.round(GR.need(L) * q)); GR._raw = 1; try { GR.gainJxp(v); } finally { GR._raw = 0; }
    G.STORY.later(30, () => G.UI.toast((why ? why + '：' : '') + '職業經驗 +' + v + '（今日道場 ' + Math.round(f.djJx.p * 100) + '／100%）')); G.SAVE.markDirty(); return v; };
  /* 劍豪：第一次擊敗 30%，再戰 10% */
  (function hkD() { const DJ = G.DOJO; if (!DJ || !DJ.win) return G.WAIT(hkD, 200); const w0 = DJ.win; DJ.win = function (kid) { let first = false; try { const o = G.RPG.d().dojo; first = !(o && o.kw && o.kw[kid]); } catch (e) {}
      const r = w0.apply(this, arguments); try { J.pct(first ? 0.30 : 0.10, (first ? '初勝' : '再戰') + '劍豪'); } catch (e) {} return r; }; })();
  /* 合戰勝利（93_kassen finishK 呼叫） */
  J.kzWin = c => { if (!J.got) return; J.got('jx_book_m', 1, '合戰勝利'); if ((c && c.diff) >= 2) J.got('jx_charm', 1, '合戰勝利'); };
}));
