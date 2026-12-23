/* ============================================================
 * 檔名    : 180_train10.js
 * Version : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.724.0  (2026-12-13)　修練檢查：補上護體 Lv5（異常時間減半）、連段延伸 Lv5（普攻多 1 段）、氣力爆發 Lv5（改為放奧義後 3 秒仍享滿氣加成）
 * 舊版    : r3.722.0  (2026-12-13)　身法修練重配：閃避強化改反擊時限／完美回氣、閃身後跳冷卻固定 20 格、衝刺追擊時限、誘餌自然消失不爆＋範圍、疾走勢蓄滿縮短、踏跳只加長後跳＋取代基礎 20%、修練頁顯示目前與下一級、送一次免費重置
 * 舊版    : r3.720.0  (2026-12-13)　身法第一批修正：完美閃避改讀真的打中原位置的時點（基礎 8 格、閃避強化 Lv5 +2）、見切改差 1～3 格補判、滿級被動恢復、身法預輸入 6 格、中立側閃位移 0 修正、輕身／飛燕誤耗、連按保護間隔 24 格、Lv5 取消固定 1 秒無敵
 * 舊版    : r3.261.0  (2026-11-29)　r3.261.0：拿掉「閃」鍵上方次數顯示；輔助類加 Lv10 極
 * 舊版    : r3.260.0  (2026-11-29)　新增。修練 Lv10「極」：基礎／進階／身法各一個特殊被動（原本只有效果翻倍）
 * 內容    : ・身法：可儲存次數的特殊能力（每 N 秒獲得 1 次，最多存 M 次），技能鍵「閃」上方顯示剩餘次數。
 *             閃避強化＝見切（必定完美閃避）、衝刺＝疾風（穿過的敵人 150%＋硬直）、誘敵分身＝替身（抵銷一次傷害）、
 *             疾走＝勢（移動累積，滿了下一個武技 +40%）、身輕＝輕身（閃避後冷卻最長的武技 −50%）、踏跳＝飛燕（後跳時往前飛出兩道刃 120%）。
 *           ・基礎：金剛（每 45 秒護盾 12%）、會心一閃（會心 10% 再斬 100%）、不動（每 20 秒完全格擋 1 次，存 2）、明鏡（每 40 秒 1 個武技不進冷卻）、
 *             滿溢（氣滿時，命中轉成護盾）、吐納（擊殺回 3% 生命）、看破（同一目標第 6 擊 +100%）、不壞（每 30 秒抵銷 1 次重擊）。
 *           ・進階：終擊（連段最後一擊衝擊波 150%）、殘心（完美閃避後 3 秒傷害 +25%）、氣刃（氣滿施放武技多一道氣斬 200%）、
 *             崩勢（擊倒硬直／破綻中的敵人，周圍敵人硬直 1 秒）、連環（連續 4 個不同武技：全部武技冷卻 −30%）、餘韻（奧義後 5 秒武技冷卻 −50%）。
 *           ・輔助：妙藥（用藥多回 15%＋5 秒回血）、連心（擊倒時同伴回 5%）、慧眼（精英／頭目 15% 多掉勾玉）、溫故（精英／頭目職業點 ×2）、財運（10% 錢 ×3）、再起（低血無敵 3 秒＋回 15%，60 秒一次）。
 *           ・r3.261.0：拿掉「閃」鍵上方的次數顯示（畫面放不下）；觸發時頭上跳字。
 * 依賴    : 16_growth（GR.TRAIN／effects／F／st／taken／dmgMul／onHit／onSkill／onKill／onDodge）、126_peak（Lv10）、109_katana（G.BODY.perfect）、168_wfx（WFX.arc）。
 * ============================================================ */
(function () {
  'use strict';
  const GR = G.GROW, H = G.H, SC = G.SC; if (!GR || !GR.TB) return;
  const rd = () => G.RPG.d(), HH = () => G.HERO_H * SC.depth(H.y), sec = s => Math.round(s * 60);
  /* [修練, 旗標, 說明, 儲存：{每幾秒, 最多}] */
  const X = {
    dodge: ['x_mikiri', '見切：每 30 秒獲得 1 次（最多 2 次），閃避時必定完美閃避', { s: 30, m: 2, n: '見切' }],
    dash: ['x_shippu', '疾風：每 20 秒獲得 1 次（最多 2 次），衝刺穿過的敵人受 150% 傷害並硬直 1 秒', { s: 20, m: 2, n: '疾風' }],
    decoy: ['x_migawari', '替身：每 25 秒獲得 1 次，受到攻擊時由分身代受（抵銷一次傷害）', { s: 25, m: 1, n: '替身' }],
    sprint: ['x_ikioi', '勢：移動時累積，滿 5 秒後下一個武技傷害 +40%', null],
    light: ['x_karumi', '輕身：每 25 秒獲得 1 次，閃避時冷卻最長的武技 −50%', { s: 25, m: 1, n: '輕身' }],
    leap: ['x_hien', '飛燕：每 15 秒獲得 1 次（最多 2 次），後跳時往前飛出兩道刃，各 120%', { s: 15, m: 2, n: '飛燕' }],
    body: ['x_kongo', '金剛：每 45 秒獲得護盾，吸收 12% 最大生命', null],
    power: ['x_isshen', '會心一閃：會心時 10% 機率再斬一次 100%', null],
    guard: ['x_fudo', '不動：每 20 秒獲得 1 次（最多 2 次），完全格擋一次攻擊', { s: 20, m: 2, n: '不動' }],
    calm: ['x_meikyo', '明鏡：每 40 秒，下一個武技不進冷卻', { s: 40, m: 1, n: '明鏡' }],
    qisea: ['x_mann', '滿溢：氣力滿時，每次命中轉成護盾（每次 1% 生命，最多 20%）', null],
    breath: ['x_tonou', '吐納：擊殺回復 3% 生命（每秒最多一次）', null],
    insight: ['x_kanpa', '看破：連續打同一個敵人，第 6 擊傷害 +100%', null],
    ward: ['x_fue', '不壞：每 30 秒獲得 1 次，抵銷一次超過 20% 生命的重擊', { s: 30, m: 1, n: '不壞' }],
    combo: ['x_shugeki', '終擊：普攻連段最後一擊打出衝擊波，前方 150%', null],
    counter: ['x_zanshin', '殘心：完美閃避後 3 秒內傷害 +25%', null],
    burst: ['x_kijin', '氣刃：氣力滿時施放武技，多一道氣斬 200%（6 秒一次）', null],
    breach: ['x_hosei', '崩勢：擊倒硬直或破綻中的敵人時，周圍敵人硬直 1 秒', null],
    chain: ['x_renkan', '連環：連續使出 4 個不同武技時，全部武技冷卻 −30%（10 秒一次）', null],
    ultup: ['x_yoin', '餘韻：施放奧義後 5 秒內，武技冷卻 −50%', null],
    potion: ['x_myoyaku', '妙藥：用藥時多回復 15% 生命，之後 5 秒每秒再回 2%', null],
    ally: ['x_renshin', '連心：你擊倒敵人時，同伴回復 5% 生命', null],
    treasure: ['x_keigan', '慧眼：擊倒精英或頭目時，15% 機率多掉一顆勾玉', null],
    study: ['x_onko', '溫故：擊倒精英或頭目時，職業點額外 ×2', null],
    fortune: ['x_zaiun', '財運：擊倒敵人時，10% 機率掉落的錢 ×3', null],
    revive: ['x_saiki', '再起：生命低於 25% 時，無敵 3 秒並回復 15%（每 60 秒一次）', null] };
  for (const id in X) { const t = GR.TB[id]; if (t) { t.lv10 = X[id][0]; t.d10 = X[id][1]; } }
  const ef0 = GR.effects.bind(GR); GR.effects = function () { const E = ef0(); try { const tr = rd().train || {}; for (const id in X) if ((tr[id] || 0) >= 10) E.push({ rt: X[id][0] }); } catch (x) {} return E; };
  /* ---------- 儲存次數 ---------- */
  const CH = {}; const chOf = id => CH[id] || (CH[id] = { n: 0, t: 0 });
  const on = k => !!(GR.F && GR.F[k]);
  function use(id) { const c = chOf(id); if (c.n <= 0) return false; c.n--; return true; }
  const IKT = () => 300 - 15 * Math.max(0, Math.min(((rd().train || {}).sprint || 0), 9) - 5);   /* r3.722.0：疾走 Lv6～9 勢蓄滿每級 −0.25 秒（滿級 4 秒） */
  /* r3.724.0：補上沒有實裝的 Lv5 效果
     護體 Lv5：異常狀態時間 −50%（暈眩 _stn 多扣一格；其他異常的計時減半）
     連段延伸 Lv5：普攻連段多 1 段（在收招前多插一次第二段動作） */
  (function wardCombo() { if (!G.heroStep || !G.HDEB || !G.WPN) return setTimeout(wardCombo, 120); const lvOf = id => (((rd() && rd().train) || {})[id] || 0);
    const hs0 = G.heroStep; G.heroStep = function () { if (lvOf('ward') >= 5 && H._stn > 0) H._stn = Math.max(0, H._stn - 1);
      try { const w = G.WPN.cur(); if (w && w.combo) { if (!w._combo0) w._combo0 = w.combo.slice(); const want = lvOf('combo') >= 5 && w._combo0.length >= 3 ? w._combo0.slice(0, -1).concat([w._combo0[1], w._combo0[w._combo0.length - 1]]) : w._combo0; if (w.combo.length !== want.length && !(H.act && H.act.kind === 'atk')) w.combo = want.slice(); } } catch (x) {}
      return hs0.apply(this, arguments); };
    const st0 = G.HDEB.set; G.HDEB.set = function (k, f) { return st0.call(this, k, lvOf('ward') >= 5 ? Math.ceil(f / 2) : f); }; })();
  G.TRAIN10 = { mikiri: () => on('x_mikiri') && use('dodge') };
  const ST = { mv: 0, last: null, pf: 0, zan: 0, kin: 0, ren: 0, yoin: 0, ins: null, insN: 0, ton: 0, kongo: 0, cdFix: [] };
  function lane(f, len, w, mult, col) { const k = HH(), x0 = H.x, y0 = H.y; let n = 0; for (const e of G.E) { if (e.st === 'dead' || e.ally) continue; const dx = (e.x - x0) * f; if (dx < -k * 0.2 || dx > k * len || Math.abs(e.y - y0) > k * w) continue; G.damageOni(e, mult, true); n++; }
    try { G.WFX && G.WFX.arc && G.WFX.arc({ x: x0 + f * k * len * 0.45, y: y0, f, free: 1, a0: -2.75, a1: 0.5, sq: 0.2, rot: 0, r: len * 0.5, dur: 8 }, 1); } catch (x) {} return n; }
  function tick() { if (G.mode !== 'play' || (G.DLG && G.DLG.active())) return; const tr = rd().train || {};
    for (const id in X) { const c = X[id][2]; if (!c || (tr[id] || 0) < 10) continue; const s = chOf(id); if (s.n >= c.m) { s.t = 0; continue; } if (++s.t >= sec(c.s)) { s.t = 0; s.n++; } }
    /* 勢：移動累積 */
    if (on('x_ikioi')) { const L = ST.last; if (L && Math.hypot(H.x - L[0], H.y - L[1]) > 0.8) ST.mv = Math.min(IKT(), ST.mv + 1); ST.last = [H.x, H.y]; if (ST.mv >= IKT() && !ST.mvT) { ST.mvT = 1; G.NUMS.push({ x: H.x, y: H.y - HH() - 12, v: '勢・滿', t: 0, col: '#9fe0ff' }); } }
    /* 金剛：每 45 秒護盾 */
    if (on('x_kongo') && ++ST.kongo >= sec(45)) { ST.kongo = 0; const st = GR.st, v = Math.round(H.hpMax * 0.12); if ((st.shield || 0) < v) { st.shield = v; G.FX.push({ k: 'lvup', x: H.x, y: H.y, t: 0, life: 30 }); } }
    /* 殘心：完美閃避次數變化 */
    const B = G.BODY; if (B && B.pf !== ST.pf) { if (on('x_zanshin') && B.pf > ST.pf) ST.zan = G.t + sec(3); ST.pf = B.pf; }
    if (ST.cdFix.length) { for (const [k, m] of ST.cdFix) if (H.cd[k] > 0) H.cd[k] = Math.round(H.cd[k] * m); ST.cdFix = []; }
    if (ST.kin > 0) ST.kin--; if (ST.ren > 0) ST.ren--; if (ST.ton > 0) ST.ton--;
    /* 行動開始：閃避／衝刺／後跳 */
    const a = H.act; if (a && a !== ST.act) { ST.act = a;
      if (a.kind === 'dodge') {   /* r3.720.0：見切改成「差 1～3 格」才補判（109 FOEHIT 呼叫 G.TRAIN10.mikiri），不在起手直接觸發 */
        if (on('x_karumi')) { let bk = null, bv = 0; for (const k in H.cd) if (!/^m:/.test(k) && H.cd[k] > bv) { bv = H.cd[k]; bk = k; } if (bk && use('light')) { H.cd[bk] = Math.round(bv * 0.5); G.NUMS.push({ x: H.x, y: H.y - HH() - 12, v: '輕身', t: 0, col: '#bfe8ff' }); } }
        if (on('x_hien') && H.lastBody === 'backstep' && use('leap')) { const f = H.face; G.STORY.later(6, () => { lane(f, 4.2, 0.45, 1.2); G.STORY.later(6, () => lane(f, 4.2, 0.45, 1.2)); }); } }
      if (a.kind === 'dash' && on('x_shippu') && use('dash')) a.shippu = new Set(); }
    if (a && a.shippu) { const k = HH(); for (const e of G.E) { if (e.st === 'dead' || e.ally || a.shippu.has(e)) continue; if (Math.hypot(e.x - H.x, (e.y - H.y) * 1.6) < k * 0.9) { a.shippu.add(e); G.damageOni(e, 1.5, true); e.stun = Math.max(e.stun || 0, e.boss || e.bb ? 20 : 60); } } } }
  (function inst(n) { n = n || 0; if (!G.heroStep || (!(G.BODY && G.BODY.perfect) && n < 100)) return setTimeout(() => inst(n + 1), 60);   /* 等 109 先包好（後跳旗標 a.back 由 109 設） */
    const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments); try { tick(); } catch (x) { console.warn('train10', x); } return r; }; })();
  /* ---------- 受傷 ---------- */
  const tk0 = GR.taken.bind(GR); GR.taken = function (d0, e) { if (on('x_migawari') && use('decoy')) { G.NUMS.push({ x: H.x, y: H.y - HH() - 12, v: '替身', t: 0, col: '#d0c0ff' }); G.FX.push({ k: 'ghost', u: G.WPN.unit() && G.WPN.unit().key, fr: G.heroFrame(), x: H.x, y: H.y, s: SC.depth(H.y), face: H.face, t: 0, life: 40 }); return 0; }
    if (on('x_fudo') && use('guard')) { G.UI.toast('不動：完全格擋'); return 0; }
    const v = tk0(d0, e); if (on('x_fue') && v > H.hpMax * 0.2 && use('ward')) { G.UI.toast('不壞：抵銷重擊'); return 0; } return v; };
  /* ---------- 造成傷害 ---------- */
  const dm0 = GR.dmgMul.bind(GR); GR.dmgMul = function (e) { let m = dm0(e);
    if (on('x_zanshin') && G.t < ST.zan) m += 0.25;
    if (on('x_kanpa') && e && ST.ins === e && ST.insN >= 5) { m += 1; ST.insN = 0; G.NUMS.push({ x: e.x, y: e.y - HH() - 10, v: '看破', t: 0, col: '#ffd76a' }); }
    return m; };
  const oh0 = GR.onHit.bind(GR); GR.onHit = function (e, crit, big) { oh0(e, crit, big); try {
      if (on('x_kanpa') && e) { if (ST.ins === e) ST.insN++; else { ST.ins = e; ST.insN = 1; } }
      if (on('x_isshen') && crit && !ST.iss && Math.random() < 0.1 && e && e.st !== 'dead') { ST.iss = 1; G.damageOni(e, 1.0, true); ST.iss = 0; G.NUMS.push({ x: e.x, y: e.y - HH() - 10, v: '會心一閃', t: 0, col: '#ffcf6a' }); }
      if (on('x_mann') && rd().qi >= 100) { const st = GR.st, cap = Math.round(H.hpMax * 0.2); st.shield = Math.min(cap, (st.shield || 0) + Math.round(H.hpMax * 0.01)); }
      const a = H.act, wp = G.WPN.cur(); if (on('x_shugeki') && a && a.kind === 'atk' && wp && H.combo === wp.combo.length - 1 && !a._shu) { a._shu = 1; G.STORY.later(2, () => lane(H.face, 3.2, 0.5, 1.5)); }
    } catch (x) { console.warn(x); } };
  /* ---------- 武技 ---------- */
  const os0 = GR.onSkill.bind(GR); GR.onSkill = function (a, s, key) { const rq = rd().qi; os0(a, s, key); try { const isU = s && s.t === '奧義';
      if (on('x_ikioi') && ST.mv >= IKT() && !isU) { a.gm = (a.gm || 1) + 0.4; ST.mv = 0; ST.mvT = 0; G.NUMS.push({ x: H.x, y: H.y - HH() - 12, v: '勢 +40%', t: 0, col: '#9fe0ff' }); }
      if (on('x_meikyo') && !isU && s && use('calm')) { ST.cdFix.push([s.id, 0]); G.NUMS.push({ x: H.x, y: H.y - HH() - 12, v: '明鏡', t: 0, col: '#cfe8ff' }); }
      if (on('x_kijin') && !isU && rq >= 100 && ST.kin <= 0) { ST.kin = sec(6); const f = H.face; G.STORY.later(8, () => lane(f, 5, 0.5, 2.0)); }
      if (on('x_renkan') && !isU && ST.ren <= 0) { const c = GR.st.chain || []; if (c.length >= 4 && new Set(c.slice(-4)).size === 4) { ST.ren = sec(10); for (const k in H.cd) if (!/^m:/.test(k) && k !== s.id) ST.cdFix.push([k, 0.7]); G.UI.toast('連環：武技冷卻 −30%'); } }
      if (isU && on('x_yoin')) ST.yoin = G.t + sec(5);
      else if (s && on('x_yoin') && G.t < ST.yoin) ST.cdFix.push([s.id, 0.5]);
    } catch (x) { console.warn(x); } };
  /* ---------- 擊殺 ---------- */
  const ok0 = GR.onKill.bind(GR); GR.onKill = function (e) { ok0(e); try {
      if (on('x_tonou') && ST.ton <= 0) { ST.ton = 60; H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.03); }
      if (on('x_hosei') && e && ((e.stun || 0) > 0 || (e.open || 0) > 0)) { const k = HH(); for (const o of G.E) if (o !== e && o.st !== 'dead' && !o.ally && Math.hypot(o.x - e.x, (o.y - e.y) * 1.6) < k * 2.5) o.stun = Math.max(o.stun || 0, o.boss || o.bb ? 20 : 60); }
    } catch (x) { console.warn(x); } };
  /* ---------- 輔助 Lv10 ---------- */
  const PY = () => (G.PARTY && G.PARTY.list) || [];
  const ok1 = GR.onKill.bind(GR); GR.onKill = function (e) { ok1(e); try {
      if (on('x_renshin')) for (const P of PY()) if (P && P.hp > 0 && P.hpMax) P.hp = Math.min(P.hpMax, P.hp + P.hpMax * 0.05);
      if (on('x_keigan') && e && (e.elite || e.boss) && Math.random() < 0.15 && G.MAGA && G.MAGA.rollGem && G.MAGA.give) G.MAGA.give(G.MAGA.rollGem(e.lv || rd().lv, { elite: 1 }));
      if (on('x_onko') && e && (e.elite || e.boss)) GR.gainJxp((e.boss ? 30 : 5) * 2);
      if (on('x_zaiun') && Math.random() < 0.1) for (let i = G.LOOT.length - 1; i >= Math.max(0, G.LOOT.length - 6); i--) { const L = G.LOOT[i]; if (L && L.kind === 'gold' && !L._z) { L._z = 1; L.v *= 3; G.NUMS.push({ x: L.x, y: L.y - 20, v: '財運 ×3', t: 0, col: '#ffd76a' }); break; } }
    } catch (x) { console.warn(x); } };
  (function hq(n) { n = n || 0; const S = G.SHOP; if (!S || !S.quick) { if (n < 200) setTimeout(() => hq(n + 1), 80); return; } const q0 = S.quick; S.quick = function () { const h0 = H.hp, r = q0.apply(this, arguments);
      try { if (on('x_myoyaku') && H.hp > h0) { H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.15); ST.potT = sec(5); } } catch (x) {} return r; }; })();
  (function reg() { const st = (function step() { try { if (G.mode !== 'play' || (G.DLG && G.DLG.active())) return;
      if (ST.potT > 0) { ST.potT--; if (ST.potT % 60 === 0) H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.02); }
      if (ST.saiki > 0) ST.saiki--; else if (on('x_saiki') && H.hp > 0 && H.hp < H.hpMax * 0.25) { ST.saiki = sec(60); H.inv = Math.max(H.inv, 180); H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.15); G.UI.toast('再起：無敵 3 秒並回復 15%'); }
    } catch (x) {} }); const hs = G.heroStep; if (!hs || !(G.BODY && G.BODY.perfect)) return setTimeout(reg, 120); G.heroStep = function () { const r = hs.apply(this, arguments); st(); return r; }; })();
  G.TRAIN10 = { X, CH, ST };
})();
