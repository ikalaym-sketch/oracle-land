/* ============================================================
 * 檔名    : 186_tune.js
 * Version : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.805.0  (2026-12-18)　停用困難以上敵人血攻倍率（與284等級倍率重複疊加）；會心上限與防禦常數保留
 * 舊版    : r3.389.0  (2026-12-01)　職業改造：五職 Lv100、每 10 級一個能力（7 被動＋3 專屬）、兼修 3～5 格、職業數值突破上限；職業頁重做；外觀分頁
 * 舊版    : r3.309.0  (2026-12-01)　畫質高中低、真三神器突破會心上限＋等級跟主角、商店依品質定價與打造強化漲價
 * 舊版    : r3.268.1  (2026-11-30)　新增。困難／修羅／無間手感：會心傷害隱藏上限、主角防禦常數看有效等級、敵人血量與攻擊階梯倍率
 * 內容    : ・會心傷害隱藏上限 250%（主角與夥伴；畫面上的數值也會停在 250%）。
 *           ・主角承傷的防禦常數改看有效等級（本級＋巔峰）：60＋9×（有效等級−1）。
 *           ・敵人倍率（只在困難／修羅／無間）：巔峰 300 以下用基準值，之後每 50 巔峰一階往上加。
 *               血量　一般 0.3／0.27／0.2（每階 +0.1）　精英 2.6／3.5／3.5（每階 +0.33）　頭目 2.7／3／3.6（每階 +0.08）　（實測校正）
 *               攻擊　一般 ×2（每階 +0.1）　精英 ×3（每階 +0.15）　頭目 ×3（每階 +0.15）
 *             目標（巔峰 300 滿配）：困難 3 刀／30 秒／1.5 分，修羅 4 刀／1 分／2.5 分，無間 5 刀／2 分／約 5 分。
 * 依賴    : 07_rpg（recalc／S）、03_actors（DEFK、oniStep）、73_diff（e._gd、精英）、26_boss（B.start）、118_progress（R.effLv）。
 * ============================================================ */
(function () {
  'use strict';
  const R = G.RPG, CAP = 250;   /* r3.832.0：200 → 250 */
  const gi = () => (G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1), pk = () => (R.d() && R.d().pk) || 0, eff = () => (R.effLv ? R.effLv() : (R.d().lv || 1));
  /* 困難 2、修羅 3、無間 4 */
  const HP = { n: [0.3, 0.27, 0.2, 0.1], e: [2.6, 3.5, 3.5, 0.33], b: [2.7, 3, 3.6, 0.08] }, AT = { n: [2, 2, 2, 0.1], e: [3, 3, 3, 0.15], b: [3, 3, 3, 0.15] };
  const step = () => Math.max(0, Math.floor((pk() - 300) / 50));
  const mul = (T, k) => { const i = gi(); if (i < 2) return 1; const r = T[k]; return r[i - 2] + r[3] * step(); };
  /* r3.309.0：真・三神器突破會心傷害上限（只算主角）：身上穿 1 件 310%、2 件 370%（御守只有一格，最多穿 2 件）；三件都喚醒過再 +80% */
  const jg = it => it && it.shin && R.TPL[it.t] && R.TPL[it.t].jingi;
  const capJ = () => (G.GROW && G.GROW.JX && G.GROW.JX.critD) || 0;   /* r3.389.0：職業的會心傷害另外突破上限（243） */
  const capH = () => capJ() + capH0();
  const capH0 = () => { const d = R.d && R.d(); if (!d || !d.eq) return CAP; let n = 0; for (const it of Object.values(d.eq)) if (jg(it)) n++; if (!n) return CAP;
    const own = new Set(); for (const it of (d.bag || []).concat(Object.values(d.eq))) if (jg(it)) own.add(R.TPL[it.t].jingi); return CAP + [0, 60, 120][Math.min(2, n)] + (own.size >= 3 ? 80 : 0); };
  G.TUNE = { CAP, capH, mul: (k, w) => mul(w === 'atk' ? AT : HP, k) };
  /* ---------- 會心傷害上限 ---------- */
  (function hkR(n) { n = n || 0; if (!R.recalc || !R.effLv) { if (n < 400) setTimeout(() => hkR(n + 1), 50); return; }
    const rc0 = R.recalc; R.recalc = function () { const r = rc0.apply(this, arguments); const S = R.S; const cap = capH0(); if (S && S.critD > cap) { S.critD0 = S.critD; S.critD = cap; } return r; };
    try { R.recalc(); } catch (x) {} })();
  (function hkD() { if (!G.damageOni) return setTimeout(hkD, 50); const d0 = G.damageOni; G.damageOni = function (e, m, big, fc, opt) {
      if (opt && opt.party && opt.critD > CAP) arguments[4] = Object.assign({}, opt, { critD: CAP });   /* 夥伴 */
      const BF = G.BUFF, S = R.S; if (!(opt && opt.party) && S && BF && BF.get && BF.get('critD') && S.critD + BF.get('critD') > capH()) { const c0 = S.critD; S.critD = capH() - BF.get('critD'); try { return d0.apply(this, arguments); } finally { S.critD = c0; } }
      return d0.apply(this, arguments); }; })();
  /* ---------- 主角防禦常數 ---------- */
  /* r3.846.0：只看本級。原本連巔峰一起算，巔峰越高，同樣的防禦擋得越少（天下爭霸的仗照舊） */
  G.DEFK = () => 60 + 9 * ((G.TK && G.TK.KZ && (G.TK.KZ.on === true || G.TK.KZ.c) ? eff() : Math.max(1, (R.d() && R.d().lv) || 1)) - 1);
  /* ---------- 敵人倍率 ---------- */
  const skip = e => !e || e.hwObj || e.kz || e.train || e.ally || e.wo === 'hw';
  function tune(e, kind) { if (e._t4 || skip(e)) return; e._t4 = 1; return;   /* r3.805.0：停用——困難以上的血攻倍率已由 284 等級倍率＋減傷負責，再疊會變成雜兵一刀、精英幾十刀 */ if (gi() < 2) return;
    const h = mul(HP, kind), a = mul(AT, kind), r = e.hpMax > 0 ? e.hp / e.hpMax : 1;
    e.hpMax = Math.max(1, Math.round(e.hpMax * h)); e.hp = Math.max(1, Math.round(e.hpMax * r)); e.atk = Math.max(1, Math.round(e.atk * a)); e._tk = kind; }
  const kindOf = e => e.bb || e.boss || e.wb ? 'b' : e.elite ? 'e' : 'n';
  (function hkO() { if (!G.oniStep) return setTimeout(hkO, 50); const os0 = G.oniStep; G.oniStep = function (e) { if (e && !e._t4 && (e._gd || e.bb || e.boss) && e.st !== 'dead') tune(e, kindOf(e)); return os0.apply(this, arguments); }; })();
  (function hkB(n) { n = n || 0; const B = G.BOSS; if (!B || !B.start) { if (n < 400) setTimeout(() => hkB(n + 1), 50); return; }
    const bs0 = B.start; B.start = function () { const enc = bs0.apply(this, arguments); try { if (enc && enc.units) enc.units.forEach(u => tune(u, 'b')); } catch (x) { console.warn('tune', x); } return enc; }; })();
})();
