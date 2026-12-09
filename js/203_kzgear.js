/* ==========================================================================
 * 檔案    : js/203_kzgear.js
 * 版本    : r3.607.0  (2026-12-09)　裝備詞條保底：等級基本值 ±20%（Lv1 保底、Lv100 不變），舊裝備自動換算
 * 舊版    : r3.506.0  (2026-12-06)　裝備數值 ±25%、多條鎖定銘刻、掉落品質收斂
 * 舊版    : r3.312.0  (2026-12-02)　新增
 * 說明    : 軍功裝備（軍奉行・合戰商店）4 件，照 2026-12-02 挑選結果：
 *           ・采配（手，軍功 800）：夥伴傷害 +30%、夥伴受傷 −15%
 *           ・陣羽織（胴，1000）：受傷 −12%；血量 30% 以下再 −25%
 *           ・軍配（御守，1200）：每 10 秒，下一招必定會心
 *           ・旗指物（頭，1500）：對精英、頭目傷害 +20%
 *           傳說品質、固定 4 條詞條（同等級傳說 ×1.3）；等級跟著主角（本級＋巔峰，179_eqgrow 負責成長）。
 *           每件只能買一次；賣掉、分解後可用一半軍功買回。
 * 存檔    : 物品欄位 it.kzg＝代號；kz.gear[代號]＝買過
 * 依賴    : 07_rpg（make／TPL／recalc／AFF／effLv）、49_party（PARTY.hurt）、03_actors（damageOni／hurtHero）、88_rune（lines）、93_kassen（商店頁呼叫 G.KZGEAR）
 * ========================================================================== */
'use strict';
(function () {
  const R = G.RPG, H = G.H; if (!R) return;
  const SLOTI = { weapon: 0, head: 1, body: 2, hands: 3, feet: 4, charm: 5 };
  const GD = {
    saihai: { n: '采配', slot: 'hands', p: 800, aff: ['atk', 'crit', 'cdr', 'hp'], d: '夥伴傷害 +30%、夥伴受傷 −15%' },
    jinbaori: { n: '陣羽織', slot: 'body', p: 1000, aff: ['def', 'hp', 'ls', 'critD'], d: '受傷 −12%；血量 30% 以下再 −25%' },
    gunbai: { n: '軍配', slot: 'charm', p: 1200, aff: ['cdr', 'crit', 'atk', 'mf'], d: '每 10 秒，下一招必定會心' },
    sashimono: { n: '旗指物', slot: 'head', p: 1500, aff: ['atk', 'spd', 'hp', 'critD'], d: '對精英、頭目傷害 +20%' } };
  const GK = Object.keys(GD);
  function make(id) { const g = GD[id]; if (!g) return null; const lv = Math.max(1, R.effLv ? R.effLv() : R.d().lv), tier = Math.max(0, Math.min(7, Math.floor((lv - 1) / 5))), tid = SLOTI[g.slot] * 16 + tier * 2 + 1, A = R.AFF || {};
    const aff = g.aff.map(k => [k, G.RPG.affVal ? G.RPG.affVal(k, lv, 1.3) : Math.round(((A[k] || ['', 1])[1]) * (1 + lv * 0.18) * 1.3 * (0.75 + Math.random() * 0.5) * 10) / 10]);   /* r3.607.0 */   /* r3.506.0：±25% */
    const it = R.make(tid, 4, lv, aff, null); it.kzg = id; return it; }
  const nm0 = R.name.bind(R); R.name = function (it) { return it && it.kzg && GD[it.kzg] ? '【軍功】' + GD[it.kzg].n : nm0(it); };
  (function hkL() { if (!G.RUNE || !G.RUNE.lines) return setTimeout(hkL, 50); const l0 = G.RUNE.lines; G.RUNE.lines = function (it) { const L = l0.apply(this, arguments) || [];
      if (it && it.kzg && GD[it.kzg]) L.unshift(['◆ 軍功特效：' + GD[it.kzg].d, '#e3c27a']); return L; }; })();
  /* 穿在身上的軍功裝備 */
  let ON = {}; const rc0 = R.recalc.bind(R); R.recalc = function () { const r = rc0.apply(this, arguments); ON = {}; const d = R.d(); if (d && d.eq) for (const s in d.eq) { const it = d.eq[s]; if (it && it.kzg) ON[it.kzg] = 1; } return r; };
  let lastG = -9999;
  (function hkD() { if (!G.damageOni || !G.hurtHero) return setTimeout(hkD, 50);
    const d0 = G.damageOni; G.damageOni = function (e, m, big, fc, opt) {
      if (opt && opt.party && opt.party.id) { if (ON.saihai) { arguments[4] = Object.assign({}, opt, { atk: (opt.atk || 0) * 1.3 }); } return d0.apply(this, arguments); }   /* 采配：夥伴 */
      if (!opt || !opt.party) { if (ON.sashimono && e && (e.elite || e.boss || e.kzBoss)) arguments[1] = (m || 1) * 1.2;   /* 旗指物 */
        if (ON.gunbai && G.t - lastG >= 600) { lastG = G.t; arguments[3] = true; } }   /* 軍配：每 10 秒必會心 */
      return d0.apply(this, arguments); };
    const h0 = G.hurtHero; G.hurtHero = function (atk, srcX) { if (ON.jinbaori) atk *= 0.88 * (H.hp < H.hpMax * 0.3 ? 0.75 : 1); return h0.call(this, atk, srcX); }; })();
  (function hkP() { if (!G.PARTY || !G.PARTY.hurt) return setTimeout(hkP, 80); const p0 = G.PARTY.hurt; G.PARTY.hurt = function (P, atk) { if (ON.saihai) arguments[1] = atk * 0.85; return p0.apply(this, arguments); }; })();
  /* 商店：每件只能買一次；身上和背包都沒有了 → 半價買回 */
  const KS = () => G.SAVE.data.kz || (G.SAVE.data.kz = { gk: 0, lv: {}, dl: {} });
  const have = id => { const d = R.d(); return (d.bag || []).concat(Object.values(d.eq || {})).some(it => it && it.kzg === id); };
  const price = id => (KS().gear || {})[id] ? Math.floor(GD[id].p / 2) : GD[id].p;
  function buy(id) { const s = KS(), d = R.d(); if (have(id)) return G.UI.toast('已經有了'); const c = price(id); if ((s.gk || 0) < c) return G.UI.toast('軍功不足');
    if (d.bag.length >= d.bagMax) return G.UI.toast('背包已滿'); const it = make(id); if (!it) return; s.gk -= c; s.gear = s.gear || {}; s.gear[id] = 1; R.addItem(it); G.SAVE.markDirty(); G.UI.banner('軍功裝備', R.name(it)); }
  G.KZGEAR = { GD, GK, make, have, price, buy, on: () => ON };
})();
