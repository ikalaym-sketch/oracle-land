/* ============================================================
 * 檔名    : 179_eqgrow.js
 * Version : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.506.0  (2026-12-06)　裝備數值 ±25%、多條鎖定銘刻、掉落品質收斂
 * 舊版    : r3.312.0  (2026-12-01)　軍功裝備 4 件（采配／陣羽織／軍配／旗指物）；真三神器與軍功裝備等級隨主角成長（含詞條）
 * 舊版    : r3.268.0  (2026-11-30)　名物／長生裝備成長改看有效等級（本級＋巔峰）
 * 舊版    : r3.260.0  (2026-11-29)　新增。裝備需求等級＝取得時主角等級；名物與「長生勾玉」裝備隨主角等級成長
 * 內容    : ・需求等級：掉落等級與數值算法不變；放進背包時記下 it.rq＝當下主角等級（不超過款式原本需求）。舊存檔背包、身上的裝備一次補記。
 *           ・名物：主角等級＋難度加成（同掉落）高於物品等級時自動成長（詞條等比例放大、款式換到該等級的階級）；靈紋、強化、鑲嵌、鎖定都保留。
 *           ・長生勾玉（秘法）：鑲在哪件裝備，那件就隨主角等級成長（上限＝主角等級）。不會隨機掉落：隱藏王第一次擊敗必得，之後 5%。
 * 存檔    : 物品 it.rq；rpg.rqMig（補記一次）；flags.seichoFirst。
 * 依賴    : 07_rpg（addItem／TPL／recalc／reqOf）、100_meibutsu（名物 it.uq）、118_progress（高階款式）、129_magatama（rollGem／give）、26_boss（onEnd）。
 * ============================================================ */
(function () {
  'use strict';
  const R = G.RPG; if (!R || !R.TPL) return;
  const T = R.TPL, d = () => R.d(), F = () => G.SAVE.data.flags;
  /* ---------- 需求等級 ---------- */
  const setRq = it => { if (!it || it.rq != null) return; const t = T[it.t]; if (!t) return; it.rq = Math.min(t.req || 1, Math.max(1, d().lv || 1)); };
  const ai0 = R.addItem.bind(R); R.addItem = function (it) { try { setRq(it); } catch (x) {} return ai0(it); };
  function migrate() { const r = d(); if (!r || r.rqMig) return; r.rqMig = 1; for (const it of (r.bag || []).concat(R.SLOT.map(s => r.eq && r.eq[s]).filter(Boolean))) setRq(it); G.SAVE.markDirty(); }
  /* ---------- 成長 ---------- */
  const f = lv => 1 + lv * 0.18;
  const di = () => (G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1), off = () => [-3, 0, 5, 12, 20][di()] || 0;
  const hasSeicho = it => (it.sock || []).some(g => g && g.k === 'seicho');
  function tplFor(it, lv) { const t0 = T[it.t]; if (!t0 || t0.jingi) return it.t; const L = T.filter(x => x.slot === t0.slot && !x.jingi && (x.req || 1) <= lv && x.tier >= t0.tier); if (!L.length) return it.t;
    const top = Math.max(...L.map(x => x.tier)); if (top === t0.tier) return it.t; const C = L.filter(x => x.tier === top); const par = it.uq ? 1 : it.t % 2; return (C.find(x => x.id % 2 === par) || C[0]).id; }
  function grow(it, lv) { if (!it || lv <= (it.lv || 1)) return false; const k = f(lv) / f(it.lv || 1);
    void k; it.t = tplFor(it, lv);   /* r3.506.0：詞條固定在取得時（不隨等級成長），只長基礎值與款式 */ it.lv = lv; it.rq = Math.min(T[it.t].req || 1, d().lv || 1); return true; }
  function pass() { const r = d(); if (!r || !r.bag) return; const L = R.effLv ? R.effLv() : (r.lv || 1),   /* r3.268.0：名物成長看有效等級 */ eq = R.SLOT.map(s => r.eq && r.eq[s]).filter(Boolean); let ch = 0, eqc = 0;
    for (const it of eq.concat(r.bag)) { const tgt = it.uq ? L + off() : (it.kzg || it.shin) ? L : hasSeicho(it) ? L : 0;   /* r3.312.0：軍功裝備、真・三神器跟著主角成長 */ if (tgt && grow(it, tgt)) { ch++; if (eq.includes(it)) eqc++; } }
    if (ch) { if (eqc) R.recalc(); G.SAVE.markDirty(); if (pass.lv && L > pass.lv) G.UI.toast('名物、長生裝備成長了　' + ch + ' 件'); } pass.lv = L; }
  setInterval(() => { try { if (G.mode === 'play' && G.SAVE && G.SAVE.data) { migrate(); pass(); } } catch (x) { console.warn('eqgrow', x); } }, 1500);
  /* ---------- 長生勾玉：隱藏王掉落 ---------- */
  (function hk(n) { n = n || 0; const B = G.BOSS, M = G.MAGA; if (!B || !B.onEnd || !M || !M.rollGem || !M.give) { if (n < 200) setTimeout(() => hk(n + 1), 150); return; }
    const oe0 = B.onEnd; B.onEnd = function (enc) { const r = oe0 && oe0.apply(this, arguments); try { if (enc && /^h_/.test(enc.id || '') && !(G.KASSEN && G.KASSEN.c)) {
        const first = !F().seichoFirst; if (first || Math.random() < 0.05) { F().seichoFirst = 1; const g = M.rollGem(Math.max(d().lv || 1, enc.lv || 1), { boss: 1 }); g.k = 'seicho'; g.a = (g.a || []).slice(0, 1);
          G.STORY.later(120, () => { M.give(g); G.UI.banner('長生勾玉', '鑲在裝備上，那件裝備就會隨你的等級成長'); }); G.SAVE.markDirty(); } } } catch (x) { console.warn('seicho', x); } return r; }; })();
  G.EQGROW = { grow, pass, tplFor, setRq };
})();
