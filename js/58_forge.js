/* ==========================================================================
 * 神諭之地 — 58_forge.js
 * 版本    : r3.896.0  (2027-01-03)　修練與天命重新規劃：基礎、進階、輔助、身法、天命各 10 項，舊點數退回，巔峰每級多 1 點技能點；進階頁也有圓圈；跳過鍵只在說話時出現；回到標題的確認畫面修正
 * 舊版    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.884.0  (2027-01-01)　新居民、兩座橋分層、夥伴轉向一條規則、劇情排同一條隊、新台詞、舊圖移到備用分支
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 鍛冶：打造、強化、詞條、訓練場、經濟
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            600　58_forge
 *            710　69_items
 *           1040　105_forge2
 *           1230　127_forge3
 *           1300　134_econ
 * ========================================================================== */

/* ■ 58_forge
 * 說明    : 成長與鍛冶：
 *           ・招式等級改跟職業等級（修正 55 寫死 Lv1）；招式倍率 1.0／1.25／1.5／1.8／2.2，職業 30 級 2.6。
 *           ・攻擊成長：角色每級 +4（原 +3）；武器熟練每級 攻擊 +2 且 +3%；神社每級 攻擊 +1.5%。
 *           ・強化 +1～+15（固定值，依物品等級）：武器攻擊 +(2＋Lv×0.3)／級；防具防禦 +(1.5＋Lv×0.25)、生命 +(6＋Lv×1.2)／級。
 *             +5／+10／+15 里程碑：詞綴 +10%；+10 多 1 孔。+11 起有失敗率（不會壞，每失敗 +10%）。上限看鍛冶舖等級。
 *           ・詞綴數值乘品質倍率（凡 1.0／良 1.1／精 1.25／稀 1.45／傳 1.7／神 2.0）。
 *           ・勾玉：精品 1 孔、稀品 2、傳說以上 3（+10 再 +1）；打怪掉落；3 顆合成高一階；鍛冶舖打洞／鑲嵌。
 *           ・銘刻：鎖 1 條詞綴、其餘重抽；移轉：犧牲另一件，把它的第 1 條詞綴換掉目標最弱的一條（妖玉 3）。
 *           ・打造：選部位＋套裝，用素材＋妖玉打出套裝（精品～傳說）。
 *           ・店舖等級（鍛冶／雜貨 Lv1–5）在店內「升級」分頁；神社 Lv1–10 在神社祈願石奉納。
 *           ・單次受傷上限：最大生命 40%（最高難度也不會一招斃命）。
 *           ・賣出頁：依品質一鍵賣出（套裝、鎖定不賣）；裝備可鎖定。
 * 依賴    : 07_rpg、13_weapons、16_growth、21_shop（G.SHOP.xtabs／xpage）、24_nav（stoneCh）。
 */
G.MOD(600, '58_forge', (function () {
  'use strict';
(function () {
  const R = G.RPG, W = G.WPN, GR = G.GROW, rd = () => R.d(), dirty = G.FN.dirty;
  const QM = [1, 1.1, 1.25, 1.45, 1.7, 2.0], GEMS = { atk: ['攻', 6], def: ['守', 5], hp: ['命', 40], crit: ['會心', 1.5], critD: ['會傷', 6], ls: ['吸血', 0.6] };
  const holes = it => Math.min(6, (it.q >= 4 ? 3 : it.q >= 3 ? 2 : it.q >= 2 ? 1 : 0) + ((it.en || 0) >= 10 ? 1 : 0) + ((it.en || 0) >= 30 ? 1 : 0) + (it.awl || 0));   // r3.101.0：+30 再一孔、穿玉錐（it.awl）、上限 6
  const shopLv = ty => ((rd().shopLv || {})[ty]) || 1, shrineLv = () => rd().shrine || 1;
  const enCap = () => { const c = G.GDIFF && G.GDIFF.cleared; return c && c(4) ? 50 : c && c(3) ? 40 : c && c(2) ? 30 : 20; };   // r3.101.0：強化上限依通關難度（普通 20／困難 30／修羅 40／無間 50）
  /* r3.53.0：升級費用。店舖 Lv5 起、神社 Lv10 起另需五種素材 */
  const MK5 = ['iron', 'bone', 'cloth', 'jade', 'ember'], mats5 = k => MK5.reduce((o, m) => (o[m] = k, o), {});
  const shopCost = n => n < 5 ? { g: 800 * n * n, m: {} } : { g: 3000 * n * n, m: mats5(12 * (n - 4)) };
  const shrCost = n => n < 10 ? { g: 500 * n * (n + 1), m: {} } : { g: 800 * n * (n + 1), m: mats5(15 * (n - 9)) };
  const canPay = c => rd().gold >= c.g && Object.keys(c.m).every(k => (rd().mats[k] || 0) >= c.m[k]);
  /* ---------- 招式等級與倍率 ---------- */
  W.mvLv = () => W._mvLv || GR.mvLv();
  GR.mvMul = () => !W._mvLv && G.DOJO && G.DOJO.mvTop() ? 2.6 : [1, 1.25, 1.5, 1.8, 2.2][W.mvLv() - 1] * (W.mvLv() <= 2 ? 1 + 0.015 * (shrineLv() - 1) : 1);   /* r3.850.0：看道場段位；神社加成只在 Lv1～2（原本只在職業 30 級以前） */
  /* ---------- 單件裝備：強化／詞綴品質／勾玉 ---------- */
  const is0 = R.itemStats;
  R.itemStats = function (it) { const o = is0(it), en = it.en || 0, L = it.lv, sl = R.TPL[it.t].slot, k = QM[it.q] * (1 + 0.1 * Math.floor(en / 5)) - 1;
    for (const [a, v] of it.aff) o[a] = (o[a] || 0) + v * k;
    if (en) { if (sl === 'weapon') o.atk = (o.atk || 0) + en * (2 + L * 0.3); else { o.def = (o.def || 0) + en * (1.5 + L * 0.25); o.hp = (o.hp || 0) + en * (6 + L * 1.2); } }
    for (const g of it.sock || []) if (g) { const [ty, t] = g.split(':'); o[ty] = (o[ty] || 0) + GEMS[ty][1] * +t; }
    for (const a in o) o[a] = Math.round(o[a] * 10) / 10; return o; };
  const nm0 = R.name; R.name = it => nm0(it) + (it.en ? ' +' + it.en : '');
  /* ---------- 角色攻擊成長（在職業加成前） ---------- */
  const ap0 = GR.apply.bind(GR);
  GR.apply = function (s) { const d = rd(), p = W.prof(); const pl = Math.min(12, p.lv), px = Math.max(0, p.lv - 12), gt = G.DOJO && G.DOJO.gated(); s.atk += (d.lv - 1) + 2 * pl + 0.5 * px; s._atkP = (s._atkP || 0) + (gt ? 20 / 12 : 3) * pl + (gt ? 0.15 : 0.25) * px + 1.5 * (shrineLv() - 1);   /* r3.798.0：熟練 12 級以後成長放緩（每級攻擊 +0.5、傷害 +0.15%） */   /* r3.700.0：道場制度下熟練度＝該武器傷害，每級 +1.67%，12 級 +20% */ const sk = 1 + 0.015 * (shrineLv() - 1); s.hp *= sk; s.def *= sk;   // r3.53.0：神社每級也加生命、防禦
    const n = shrineLv(); if (n >= 10) { s.mf += 20; s.gf += 20; } if (n >= 20) s.cdr += 8; s.gf += 6 * Math.max(0, shopLv('goods') - 5); return ap0(s); };
  /* ---------- 受傷上限 ---------- */
  const tk0 = GR.taken.bind(GR); GR.taken = (d, o) => Math.min(tk0(d, o), Math.ceil(G.H.hpMax * 0.4));
  /* ---------- 勾玉掉落 ---------- */
  const k0 = R.onKill; R.onKill = function (e) { k0(e); const ch = e.boss ? 0.6 : 0.035; if (!G.MAGA && Math.random() < ch) { const T = Object.keys(GEMS), ty = T[Math.floor(Math.random() * T.length)], t = Math.min(5, 1 + Math.floor((e.lv || 1) / 15));
      const gm = rd().gems = rd().gems || {}; gm[ty + ':' + t] = (gm[ty + ':' + t] || 0) + 1; G.UI.toast('獲得 ' + GEMS[ty][0] + '之勾玉（' + t + ' 階）'); dirty(); } };
  /* ---------- 共用 ---------- */
  const lockOf = it => { if (!Array.isArray(it.locks)) it.locks = typeof it.lock === 'number' ? [it.lock] : []; return it.locks.filter(i => i < (it.aff || []).length); };   /* r3.506.0：多條鎖定（舊存檔 it.lock 轉成 it.locks） */
  const pay = (g, y, m) => { const d = rd(); if (d.gold < g) return G.UI.toast('錢不夠（需要 ' + g + '）'), false; if ((d.yg || 0) < (y || 0)) return G.UI.toast('妖玉不夠（需要 ' + y + '）'), false;
    for (const k in m || {}) if ((d.mats[k] || 0) < m[k]) return G.UI.toast(R.MATS[k].n + '不夠（需要 ' + m[k] + '）'), false;
    d.gold -= g; d.yg = (d.yg || 0) - (y || 0); for (const k in m || {}) d.mats[k] -= m[k]; dirty(); return true; };
  const MK = Object.keys(R.MATS), matOf = it => MK[(R.SLOT.indexOf(R.TPL[it.t].slot) + it.lv) % MK.length];
  const enCost = it => G.FORGE2 ? G.FORGE2.cost(it) : enCost0(it), enRate = it => G.FORGE2 ? G.FORGE2.rate(it) : enRate0(it);   // r3.63.0：強化改由 105_forge2
  const enCost0 = it => { const n = (it.en || 0) + 1; return { g: Math.round(40 * n * (1 + it.lv / 10)), m: { [matOf(it)]: 2 * n } }; };
  const enRate0 = it => { const n = (it.en || 0) + 1; return n <= 10 ? 1 : Math.min(1, (n <= 15 ? [0.6, 0.5, 0.4, 0.3, 0.2][n - 11] : Math.max(0.1, 0.2 - 0.01 * (n - 15))) + 0.1 * (it.fail || 0) + 0.02 * Math.max(0, shopLv('smith') - 5)); };   // r3.53.0：+16～+25；鍛冶 Lv6 起成功率 +2%／級
  const F = G.FORGE = { QM, GEMS, holes, shopLv, shrineLv, enCap, shopCost, shrCost, SHOPMAX: 10, SHRMAX: 20, sel: null, src: null, cs: 0, cset: 0,
    enhance(it) { if (G.FORGE2) return G.FORGE2.enhance(it); if ((it.en || 0) >= enCap()) return G.UI.toast('已達鍛冶舖強化上限 +' + enCap()); const c = enCost(it); if (!pay(c.g, 0, c.m)) return;
      if (Math.random() < enRate(it)) { it.en = (it.en || 0) + 1; it.fail = 0; G.SFX && G.SFX.forge(); G.UI.toast('強化成功　' + R.name(it)); } else { it.fail = (it.fail || 0) + 1; G.UI.toast('強化失敗（下次成功率提高）'); }
      R.recalc(); dirty(); },
    drill(it) { it.sock = it.sock || []; if (it.sock.length >= holes(it)) return G.UI.toast('這件裝備不能再打洞'); if (!pay(200 * (it.sock.length + 1), 1)) return; it.sock.push(null); G.UI.toast('打洞完成'); dirty(); },
    setGem(it, key) { const gm = rd().gems || {}, i = (it.sock || []).indexOf(null); if (i < 0) return G.UI.toast('沒有空孔'); if (!gm[key]) return; gm[key]--; it.sock[i] = key; R.recalc(); dirty(); G.UI.toast('鑲嵌完成'); },
    unGem(it) { const i = (it.sock || []).findIndex(Boolean); if (i < 0) return; if (!pay(100)) return; const gm = rd().gems = rd().gems || {}; gm[it.sock[i]] = (gm[it.sock[i]] || 0) + 1; it.sock[i] = null; R.recalc(); dirty(); },
    mergePlan() { const gm = Object.assign({}, rd().gems || {}); let n = 0, cost = 0; for (const t of Object.keys(GEMS)) for (let k = 1; k < 5; k++) { const a = t + ':' + k, b = t + ':' + (k + 1); while ((gm[a] || 0) >= 3) { gm[a] -= 3; gm[b] = (gm[b] || 0) + 1; n++; cost += 150 * k; } } return { n, cost }; },
    mergeAll() { const p = F.mergePlan(), d = rd(); if (!p.n || d.gold < p.cost) return; const gm = d.gems; for (const t of Object.keys(GEMS)) for (let k = 1; k < 5; k++) { const a = t + ':' + k, b = t + ':' + (k + 1); while ((gm[a] || 0) >= 3) { gm[a] -= 3; gm[b] = (gm[b] || 0) + 1; } } d.gold -= p.cost; G.SAVE.markDirty(); G.UI.toast('合成 ' + p.n + ' 次　錢 −' + p.cost); },
    merge(key) { const gm = rd().gems || {}, [ty, t] = key.split(':'); if (+t >= 5 || (gm[key] || 0) < 3) return; if (!pay(150 * t)) return; gm[key] -= 3; const k2 = ty + ':' + (+t + 1); gm[k2] = (gm[k2] || 0) + 1; G.UI.toast(GEMS[ty][0] + '之勾玉 ' + (+t + 1) + ' 階 ×1'); },
    /* r3.506.0：可鎖多條（至少留 1 條），費用 ×2^鎖定數、鎖 3 條以上另收妖玉；未鎖的依原本條數全部重抽（±25%），該條淬鍊歸零 */
    reroll(it) { if (!it.aff.length) return G.UI.toast('沒有詞綴'); const L = lockOf(it); if (L.length >= it.aff.length) return G.UI.toast('至少要留一條不鎖'); const c = F.rerollCost(it); if (!pay(c.g, c.y)) return;
      const AK = Object.keys(R.AFF); it.aff = it.aff.map((a, i) => { if (L.includes(i)) return a; const k = AK[Math.floor(Math.random() * AK.length)]; if (it.aq) it.aq[i] = 0; return [k, R.affVal(k, it.lv)]; });
      R.recalc(); G.UI.toast('銘刻完成'); dirty(); },
    rerollCost(it) { const n = lockOf(it).length; return { g: Math.round(360 * (1 + it.lv / 10) * Math.pow(2, n)), y: n >= 3 ? n - 2 : 0, n }; },
    transfer(it, src) { if (!src || src === it || !src.aff.length || !it.aff.length) return; if (!pay(0, 3)) return; const d = rd();
      let w = 0; it.aff.forEach((a, i) => { if (a[1] / R.AFF[a[0]][1] < it.aff[w][1] / R.AFF[it.aff[w][0]][1]) w = i; }); it.aff[w] = src.aff[0].slice();
      const bi = d.bag.indexOf(src); if (bi >= 0) d.bag.splice(bi, 1); F.src = null; R.recalc(); G.UI.toast('詞綴移轉完成'); dirty(); },
    craft() { const d = rd(), sl = R.SLOT[F.cs], SK = Object.keys(R.SETS), set = SK[F.cset % SK.length], lv = d.lv, g = Math.round(900 * (1 + lv / 10));
      if (d.bag.length >= d.bagMax) return G.UI.toast('背包已滿'); const m = {}; MK.slice(0, 3).forEach(k => m[k] = 10); if (!pay(g, 2, m)) return;
      let it; for (let i = 0; i < 400; i++) { it = R.roll(lv, set); if (R.TPL[it.t].slot === sl) break; }
      const r = Math.random(), sb = 0.03 * (shopLv('smith') - 1); it.q = r < 0.08 + sb ? 4 : r < 0.4 + sb ? 3 : 2; it.set = set;
      const nu = R.roll(lv, set); while (it.aff.length < R.QUAL[it.q].aff && nu.aff.length) it.aff.push(nu.aff.pop()); it.aff = it.aff.slice(0, R.QUAL[it.q].aff);
      R.addItem(it); G.SFX && G.SFX.forge(); G.UI.toast('打造完成：' + R.name(it) + '（' + R.QUAL[it.q].n + '）'); dirty(); },
    upShop(ty) { const d = rd(), n = shopLv(ty), c = shopCost(n); if (n >= 10) return; if (!pay(c.g, 0, c.m)) return; (d.shopLv = d.shopLv || {})[ty] = n + 1; G.UI.toast('店舖升到 Lv ' + (n + 1)); },
    upShrine() { const d = rd(), n = shrineLv(), c = shrCost(n); if (n >= 20) return; if (!pay(c.g, 0, c.m)) return; d.shrine = n + 1; R.recalc(); const ms = F.SHRMS[n + 1]; void ms; G.UI.banner('奉納', '神社的守護變得更強了'); },
    SHRMS: { 5: '經驗 +10%', 10: '寶物發現 +20、金錢 +20', 15: '受到傷害 -8%', 20: '夥伴傷害 +20%、冷卻 -8%' },
    stoneCh() { return []; },   // r3.18.2：神社升級改找小雪（06_story_ch1）
    shrineCh() { const n = shrineLv();
      const nx = Object.keys(F.SHRMS).map(Number).find(k => k > n);
      void nx; if (n >= 20) return [];   /* r3.277.0：選項只寫「奉納」，不顯示等級、費用、效果 */
      const c = shrCost(n), d = rd(), ok = d.gold >= c.g && Object.keys(c.m || {}).every(k => (d.mats[k] || 0) >= c.m[k]);
      return [{ label: '奉納', then: ok ? [{ do: () => F.upShrine() }, ...G.LN('58_forge.1')] : G.LN('58_forge.2') }]; },
    sellQ(q) { const d = rd(); let g = 0, n = 0; d.bag = d.bag.filter(it => { if (it.q <= q && !it.set && !it.lk) { g += R.value(it); n++; return false; } return true; }); d.gold += g; dirty(); G.UI.toast(n ? '賣出 ' + n + ' 件　錢 +' + g : '沒有可賣的'); }
  };
  /* ---------- 商店分頁（r3.19.0 介面重做） ---------- */
  const S = G.SHOP;
  S.xtabs = ty => ty === 'smith' ? (G.MAGA ? ['強化', '打造', '升級'] : ['強化', '勾玉', '打造', '升級']) : ['goods', 'med', 'tea', 'curio', 'peddler'].includes(ty) ? ['升級'] : [];   // r3.24.0：行商也可升級
  /* 雙行動作格：標題＋費用 */
  const SL = [['all', '全部']].concat(R.SLOT.map(k => [k, R.GLYPH[k]])).concat([['eq', '身上']]);
  F.slot = 'all';
  function itemsOf() { const d = rd(), eq = R.SLOT.map(k => d.eq[k]).filter(Boolean), all = eq.concat(d.bag);
    return F.slot === 'all' ? all : F.slot === 'eq' ? eq : all.filter(it => R.TPL[it.t].slot === F.slot); }
  /* r3.827.0：店舖升級頁改到 440（水墨）；這裡給效果文字與費用 */
  const up5 = l => Math.max(0, l - 5);   // r3.53.0：Lv10＋後期效果
  F.shopEff = (ty, l) => ty === 'smith' ? [['打造高品質', '+' + 3 * (l - 1) + '%']].concat(up5(l) ? [['強化成功率', '+' + 2 * up5(l) + '%']] : [])
    : ty === 'goods' ? [['裝備賣價', '+' + 8 * (l - 1) + '%']].concat(up5(l) ? [['打怪金錢', '+' + 6 * up5(l) + '%']] : []) : ty === 'med' ? [['藥效', '+' + 10 * (l - 1) + '%']].concat(l >= 10 ? [['喝藥後', '3 秒無敵']] : [])
    : ty === 'tea' ? [['茶食時間', '+' + 20 * (l - 1) + '%'], ['茶食效果', '+' + 6 * (l - 1) + '%'], ['品項', (l >= 7 ? 12 : l >= 5 ? 10 : l >= 3 ? 8 : 6) + ' 種']]
    : ty === 'curio' ? [['傳說貨架', l >= 3 ? (25 + 5 * l) + '%' : 'Lv3 開放'], ['名物機率', (3 + 1.5 * l) + '%'], ['貨架', l >= 3 ? '6 格' : '5 格']].concat(l >= 5 ? [['名物鑑定書', '有賣']] : []) : [['貨架品質提升', Math.min(100, 11 * (l - 1)) + '%']];
  F.shopUp = ty => { const n = shopLv(ty), c = shopCost(n); return { n, c, ok: n < 10 && canPay(c) }; };
  /* r3.827.0：強化、打造的畫面改到 449（水墨）；這裡只留規則與費用 */
  /* ---------- 打造頁 ---------- */
  const CN = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十一: 11, 十二: 12 };
  const setCh = s => { const m = /第([一二三四五六七八九十]+)/.exec(s.region || ''); return m ? CN[m[1]] || 1 : 1; };
  const setOpen = k => { const c = setCh(R.SETS[k]); return c <= 1 || (G.HUB && G.HUB.open(c)) || (G.CHEAT && G.CHEAT.on.unlock); };
  const setMats = k => { const i = Object.keys(R.SETS).indexOf(k); return [MK[i % MK.length], MK[(i + 2) % MK.length]]; };
  const QG = [[2, '精品', 1], [3, '稀品', 2.5], [4, '傳說', 6]];
  F.cq = 2; F.cs = 0; F.cset = Object.keys(R.SETS)[0]; F.caff = null;
  F.craftCost = () => { const qm = QG.find(q => q[0] === F.cq)[2], lv = rd().lv, [m1, m2] = setMats(F.cset), n = Math.round(8 * qm);
    return { g: Math.round(300 * (1 + lv / 10) * ({ 2: 2, 3: 6, 4: 20 }[F.cq] || qm)), y: Math.round(2 * qm) + (F.caff ? 3 : 0), m: { [m1]: n, [m2]: n }, dm: ({ 3: { reisa: 3 }, 4: { reisa: 6, yosho: 2 } })[F.cq] || {} }; };   /* r3.794.0：稀品要靈砂、傳說要靈砂＋妖晶（頭目掉落） */
  const DMN = { reisa: '靈砂', yosho: '妖晶' }, dmS = () => rd().dm || {};
  F.craft = function () { const d = rd(), sl = R.SLOT[F.cs], set = F.cset, lv = d.lv; if (!setOpen(set)) return G.UI.toast('還沒解鎖這個套裝的區域');
    if (d.bag.length >= d.bagMax) return G.UI.toast('背包已滿'); const c = F.craftCost(); const lackD = Object.keys(c.dm).find(k => (dmS()[k] || 0) < c.dm[k]); if (lackD) return G.UI.toast(DMN[lackD] + '不夠（需要 ' + c.dm[lackD] + '）'); if (!pay(c.g, c.y, c.m)) return; for (const k in c.dm) d.dm[k] -= c.dm[k];
    let it; for (let i = 0; i < 400; i++) { it = R.roll(lv, set); if (R.TPL[it.t].slot === sl) break; }
    const up = Math.random() < 0.15 + 0.03 * (shopLv('smith') - 1) ? 1 : 0; it.q = Math.min(4, F.cq + up); it.set = set;
    const AK = Object.keys(R.AFF); it.aff = it.aff.slice(0, R.QUAL[it.q].aff); while (it.aff.length < R.QUAL[it.q].aff) { const k = AK[Math.floor(Math.random() * AK.length)]; if (it.aff.some(a => a[0] === k)) continue; it.aff.push([k, R.affVal(k, lv)]); }
    if (F.caff && it.aff.length) { it.aff[0] = [F.caff, R.affVal(F.caff, lv, 1.1)]; }   /* r3.506.0：±25% */
    R.addItem(it); G.SFX && G.SFX.forge(); G.UI.banner('打造完成', R.name(it) + '（' + R.QUAL[it.q].n + (up ? '・品質提升！' : '') + '）'); dirty(); };
  F.X = { itemsOf, SL, enCost, enRate, matOf, lockOf, setOpen, setCh, QG, MK, DMN, dmS };   /* r3.827.0：給水墨工坊頁（449）用 */
  /* ---------- 賣出：品質晶片＋確認 ---------- */
  F.sq = { 0: 1, 1: 1 };
  /* ---------- 選單「裝備→素材」分頁：素材／妖玉／勾玉數量 ---------- */
  /* ---------- 雜貨舖背包上限 ---------- */
  F.bagCap = () => 200;   // r3.24.0：背包擴充一律最多 200 格；雜貨舖升級改為賣價加成
  { const R0 = G.RPG, sv = it => Math.round(R0.value(it) * (1 + 0.08 * (shopLv('goods') - 1))); R0.sellValue = sv;
    const s0 = R0.salvage.bind(R0); R0.salvage = function (i) { const it = R0.d().bag[i]; if (!it) return 0; const b = sv(it) - R0.value(it), g = s0(i); if (g) { R0.d().gold += b; G.SAVE.markDirty(); } return g + b; };
    const sb0 = R0.salvageBelow.bind(R0); R0.salvageBelow = function (q) { const L = R0.d().bag.filter(it => it.q <= q && !it.set), b = L.reduce((a, it) => a + sv(it) - R0.value(it), 0), g = sb0(q); if (g) { R0.d().gold += b; G.SAVE.markDirty(); } return g + b; }; }
})();
/* ---------- r3.18.4：神社後山＝封印禁林（同一張地圖） ----------
 * 後山（hub_mountain）改用封印禁林的底圖、可走範圍與節點；任務中所有 Q_field_seal_forest 改指向 hub_mountain；
 * 進入 Q_field_seal_forest（舊存檔／舊流程）一律轉到 hub_mountain。 */
(function () {
  const A = 'hub_mountain', B = 'Q_field_seal_forest';
  /* r3.264.0：後山有自己的新底圖（a/m/hub_mountain.webp）與可走範圍，不再借用禁林的圖 */
  function merge() { const S = G.D.scenes, a = S[A], b = S[B], M = G.WALK && G.WALK.M; if (!a || !b || a._merged) return; a._merged = 1;
    Object.assign(a, { name: '神社後山', outer: b.outer, obstacles: b.obstacles || [], start: [460, 880], nodes: Object.assign({}, b.nodes, { south_arrival: [460, 880], stone_stand: [1180, 478] }) });
    if (a.portals && a.portals[0]) a.portals[0].arrival = [460, 870];
    if (M && M[B] && !M[A]) { M[A] = Object.assign({}, M[B], { portals: {} }); G.WALK.apply(A); }
    const fix = o => { if (o && o.map === B) o.map = A; };
    for (const q of (G.QST && G.QST.L) || []) { fix(q.giver); fix(q.after2); (q.steps || []).forEach(fix); }
    if (G.QST && G.QST.trip && G.QST.trip[B]) { G.QST.trip[A] = G.QST.trip[B]; delete G.QST.trip[B]; } }
  const boot0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => boot0().then(r => { merge(); return r; });
  const en0 = G.SC.enter; G.SC.enter = function (id, at) { if (id === B) { id = A; at = undefined; } return en0.call(this, id, at); };
})();
/* ---------- r3.19.2：修練身法／輔助效果實裝（r3.848.0：誘餌、踏跳加傷拿掉，身法天賦移到 342） ----------
 * 身輕 Lv5：用身法後 0.5 秒移速 +30%。
 * 自動服藥：生命低於（10＋2×等級）% 自動用藥；Lv5 無敵 1 秒。同伴強化：同伴傷害 +6%×等級；Lv5 同伴受傷 −20%。
 * 復甦：生命低於 25% 時每秒回復 1%×等級；Lv5 倒下站起時 3 秒無敵並震退周圍敵人。 */
(function () {
  const GR = G.GROW, H = G.H, PY = G.PARTY, A = () => GR.A || {}, Fl = () => GR.F || {};
  G.DECOY = () => null;   /* r3.848.0：誘敵分身改成「受身」（342），不再留誘餌；其他模組照舊往這裡掛 */
  const od0 = GR.onDodge.bind(GR); GR.onDodge = function () { od0(); if (Fl().lightRun && G.BUFF) G.BUFF.add('spd', 30, 30); };
  if (PY) { const hu0 = PY.hurt.bind(PY); PY.hurt = function (P, atk, ...r) { if (P && P.st === 'decoy') return false;   /* r3.832.0：同一招的第二下打到已經消失的分身，原本會出錯、中斷頭目那一格的動作 */
       if (P && Fl().allyGuard) atk *= 0.8; return hu0(P, atk, ...r); }; }
  const do0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (opt && opt.party) G.DZ.add((A().allyDmg || 0) / 100 + (GR.teamK ? GR.teamK() : 0)); return do0(e, mult, big, fc, opt); };
  /* 每格：分身計時、自動服藥、低血回復、倒下站起 */
  let regenT = 0, lastHp = H.hp;
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0();
    const P = A().autoPot; if (P && H.hp > 0 && H.hp < H.hpMax * (0.3 + 0.03 * P) && G.SHOP && !(G.SHOP.qcd > 0)) { const c = G.SHOP.cons(); if ((c.herb || 0) + (c.herb2 || 0) > 0) { G.SHOP.quick(); if (Fl().potInv) H.inv = Math.max(H.inv, 60); } }
    const R = A().regenLow; if (R && H.hp > 0 && H.hp < H.hpMax * 0.25 && ++regenT >= 60) { regenT = 0; H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.01 * R); }
    if (Fl().reviveGuard && lastHp < H.hpMax * 0.05 && H.hp >= H.hpMax * 0.99 && G.SAVE.data.flags.downs) { H.inv = Math.max(H.inv, 180); for (const e of G.E) if (e.st !== 'dead' && Math.hypot(e.x - H.x, e.y - H.y) < 200) e.kb = Math.sign(e.x - H.x || 1) * 12; }
    lastHp = H.hp; };
})();
/* ---------- r3.19.3：地圖可走範圍修正 ----------
 * W_R03_01：往右上的岔路與下方主路斷開 → 補上連接段。
 * T_ashihomura：東出口原本在右上（漁網小屋旁）→ 改到木橋過去的右側；木橋整段可走。 */
(function () {
  const fill = (k, pts, v) => { const inP = (x, y) => G.inPoly(x, y, pts); for (let cy = 0; cy < k.h; cy++) for (let cx = 0; cx < k.w; cx++) { const x = (cx + 0.5) * k.s, y = (cy + 0.5) * k.s; if (inP(x, y)) k.m[cy * k.w + cx] = v === 0 ? 0 : 1; } };
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const FIX = {
    T_ashihomura: { fill: [rect(1120, 520, 1560, 612), rect(1540, 530, 1672, 640)], east: { line: [[1648, 530], [1648, 640]], arrival: [1528, 580] } },
    /* r3.28.0：炭里不再使用；第 3～12 章換新地圖，舊的遮罩修正移除 */
  };
  function apply() { const M = G.WALK && G.WALK.M; if (!M) return;
    for (const id in FIX) { const k = M[id], d = G.D.scenes[id], f = FIX[id]; if (!k || !d || k._fix) continue; k._fix = 1;
      for (const P of f.fill || []) fill(k, P); for (const P of f.block || []) fill(k, P, 0);
      if (f.east) { const p = (d.portals || []).find(q => q.id === 'east'), e = f.east; if (p) { if (e.rect) { p.rect = e.rect; delete p.line; } else p.line = e.line; p.arrival = e.arrival; p._pt = null; } if (k.portals && k.portals.east) { Object.assign(k.portals.east, e); if (e.rect) delete k.portals.east.line; } }
      if (k.d && G.WALK.dist) k.d = G.WALK.dist(k.m, k.w, k.h); } }
  const boot0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => boot0().then(r => { apply(); return r; });
})();
/* ---------- r3.19.4：職業技能「未生效」實裝 ----------
 * 見切：閃避後 1 秒內下一擊必定會心。天照大御神：生命 <30% 自動發動，10 秒全隊無敵＋周圍每秒 300%（冷卻 180 秒）。
 * 倶利伽羅：施放奧義時發動，8 秒火焰巨劍（每秒周圍 600%）、吸血 +10%（冷卻 180 秒）。職業總等級 80：「氣」獲得 +15%。 */
(function () {
  const GR = G.GROW, H = G.H, st = () => GR.st, Fl = () => GR.F || {}, CD = 180 * 60;
  const od0 = GR.onDodge.bind(GR); GR.onDodge = function () { od0(); if (Fl().mikiri) st().mikiT = G.t + 60; };
  const os0 = GR.onSkill.bind(GR); GR.onSkill = function (a, s, key) { const r = os0(a, s, key);
    if (s && s.t === '奧義' && Fl().ultB && !(st().kuriCd > G.t)) { st().kuriT = G.t + 480; st().kuriCd = G.t + CD; G.BUFF && G.BUFF.add('ls', 10, 480); G.UI.banner('倶利伽羅', '火焰巨劍 8 秒'); } return r; };
  const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const hero = !(opt && opt.party), rd = G.RPG.d(), q0 = rd.qi;
    if (hero && st().mikiT > G.t) { fc = true; st().mikiT = 0; }
    const r = dm0(e, mult, big, fc, opt); const qp = (GR.A || {}).qiP; if (qp && hero && rd.qi > q0) rd.qi = Math.min(100, rd.qi + (rd.qi - q0) * qp / 100); return r; };
  const area = (m, R) => { const s = G.SC.depth(H.y); for (const e of G.E) if (e.st !== 'dead' && !(e.delay > 0) && Math.hypot(e.x - H.x, (e.y - H.y) * 1.4) < G.HERO_H * s * R) G.damageOni(e, m, true); };
  const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); const S = st();
    if (Fl().ultA && H.hp > 0 && H.hp < H.hpMax * 0.3 && !(S.amaCd > G.t)) { S.amaT = G.t + 600; S.amaCd = G.t + CD; G.UI.banner('天照大御神', '10 秒全隊無敵'); }
    if (S.amaT > G.t) { H.inv = Math.max(H.inv, 2); if (G.PARTY) for (const P of G.PARTY.list) P.inv = Math.max(P.inv || 0, 2); if ((S.amaT - G.t) % 60 === 0) area(3, 3); }
    if (S.kuriT > G.t && (S.kuriT - G.t) % 60 === 0) { area(6, 2.4); G.SC.shake = Math.max(G.SC.shake, 3); } };
})();
/* ---------- r3.19.4：藥舖／茶食／珍品等級效果 ---------- */
(function () {
  const S = G.SHOP, H = G.H, lv = ty => G.FORGE.shopLv(ty);
  const q0 = S.quick; S.quick = function () { const h0 = H.hp; q0.apply(S, arguments); const k = 0.10 * (lv('med') - 1); if (k > 0 && H.hp > h0) H.hp = Math.min(H.hpMax, H.hp + (H.hp - h0) * k); if (lv('med') >= 10 && H.hp > h0) H.inv = Math.max(H.inv, 180); };   // r3.53.0：每級 10%、Lv10 喝藥 3 秒無敵
  const ad0 = G.BUFF.add.bind(G.BUFF); G.BUFF.add = function (k, v, t, src) { if (G.MENU.shop && S.type(G.MENU.shop) === 'tea') t = Math.round(t * (1 + 0.2 * (lv('tea') - 1))); return ad0(k, v, t, src); };
  const sk0 = S.stock.bind(S); S.stock = function (id) { const s = sk0(id); if (s && /^(curio|peddler)$/.test(S.type(id)) && !s._up) { s._up = 1; const k = Math.min(1, 0.11 * (lv(S.type(id)) - 1)); for (const it of s.items) if (it && it.q < 5 && Math.random() < k) it.q++; } return s; };
})();
/* ---------- r3.20.0：新地圖——妖怪村（T_yokai，由兩岸城前往）＋古都晝／夜任務地圖（Q_kyoto_day／Q_kyoto_night） ----------
 * 可走範圍用外框多邊形＋障礙（房屋、河）；妖怪村西出口回兩岸城；兩岸城加「往妖怪村」互動點。古都兩張為任務地圖（無出口，任務結束返回）。 */
(function () {
  const SCN = G.DATA['58_forge'].SCN;
  function reg() { const S = G.D.scenes, WD = G.WORLD; for (const id in SCN) { if (S[id]) continue; const d = Object.assign({}, SCN[id]); const m = d.meta; delete d.meta; S[id] = Object.assign(d, m); if (WD && WD.meta) WD.meta[id] = m; }
    if (G.NPCD && G.NPCD.CAST && !G.NPCD.CAST.T_yokai) G.NPCD.CAST.T_yokai = { h: ['n_t_tengu_elder', 'n_t_kappa_mentor', 'n_kozueha'], s: [['n_sagitsune', 'curio_yokai'], ['n_hoan', 'med_yokai'], ['n_t_fox_elder', 'yg_yokai']], a: ['n_a_fox', 'n_a_tanuki', 'n_a_crow'] }; }
  const boot0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => boot0().then(r => { reg(); return r; });
})();
/* ---------- r3.20.2：善良頭目搬到妖怪村（會走動、頭上泡泡說話） ----------
 * 只收善良頭目（企劃 v3.2）：鎌鼬、河童、九尾、雷獸、須佐之男、長壁姬（封印紙閣才有委託）、酒吞童子（和談才有委託）、綿津見。
 * 鬼王（溫羅）、土蜘蛛、八岐不進村。委託完成後由夥伴（或主角）告知，之後出現在妖怪村，在家附近慢慢走動，不時說話。 */
(function () {
  const VIL = G.DATA['58_forge'].VIL;
  const F = G.FN.flags, LIVE = [];
  let chk = 0; const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0();
    if (G.SC.id === 'T_yokai') for (const o of LIVE) { if (!o.u) continue; o.t++;
      if (o.say && --o.sayT <= 0) o.say = null; if (!o.say && Math.random() < 0.002) { o.say = o.lines[Math.floor(Math.random() * o.lines.length)]; o.sayT = 200; } }   /* r3.885.0：走動交給 20_npc（整個村子都走得到、有走路圖、看得到路） */
    if (++chk % 60 || G.DLG.active() || /^(CAMP|WAR)_/.test(G.SC.id) || (G.EV && G.EV.bossLock && G.EV.bossLock())) return;
    for (const [q, n] of VIL) if (q !== 'c2_b_mud' && G.QST.isDone && G.QST.isDone(q) && !F()['yv_' + q]) {   /* r3.754.0：河童大將改由 292 c2_x_move 自己說要搬（夜巡＋清淤都完成） */ F()['yv_' + q] = 1; G.SAVE.markDirty();
      const P = G.PARTY && G.PARTY.list[0], t = n + '說要搬到兩岸城東邊出口外的妖怪村住。之後可以去那裡看看。';
      if (P && G.BANTER) G.BANTER.say(P.id, t, true); else G.DLG.start([{ who: 'soma', text: '（' + t + '）' }]); break; } };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); LIVE.length = 0; if (id !== 'T_yokai') return;
    for (const [q, n, key, ci, cw, nat, hk, p, lines] of VIL) { if (!F()['yv_' + q]) continue; const o = { anim: key, hk, nat, name: n, x: p[0], y: p[1], hx: p[0], hy: p[1], face: p[0] > 836 ? -1 : 1, t: 0, lines }; G.NPC.push(o); LIVE.push(o);
      Promise.resolve(G.ANIM.load(key)).then(u => { if (!u || G.SC.id !== 'T_yokai') return; o.u = u; o.ci = u.act[ci] || u.act[Object.keys(u.act).find(k => /idle/.test(k))]; o.cw = cw && u.act[cw]; o.clip = o.ci; }, () => 0); } };
  /* 頭上泡泡（螢幕座標，固定字級） */
  const ud0 = G.UI.draw; G.UI.draw = function () { ud0(); if (G.SC.id !== 'T_yokai') return; 
    for (const o of LIVE) { if (!o.say || !o.u || !G.NPC.includes(o)) continue; const s = G.SC.depth(o.y), p = G.SC.overPt(o, G.HERO_H * s * o.hk * 1.35); if (p.x < 0 || p.x > G.LW || p.y < 0) continue; { const ab = G.SUMI.above(o); if (ab !== null) p.y = Math.min(p.y, ab); }
      G.SUMI.bub(p.x, p.y, o.say, { a: o.sayT / 20, keep: 1 }); } };
  /* 走動時上下踏步 */
  const dn0 = G.drawNpc; G.drawNpc = function (n) { if (n.anim && n.walking && n.u) { const b = Math.abs(Math.sin(G.t * 0.25)) * 2; n.y -= b; dn0(n); n.y += b; return; } return dn0(n); };
})();
/* ---------- r3.20.3：妖怪村訓練場（D_TRAIN，用「回音谷」的圖與可走範圍） ----------
 * 妖怪村木橋右側出口 → 訓練場；進場先選難度：普通／困難／地獄／無間（敵人等級＝主角等級＋0／5／12／20，經驗 ×1／1.5／2.2／3.2）。
 * 場上持續維持 6～8 隻，種類從全部章節的妖怪中隨機抽；西側出口回妖怪村。 */
(function () {
  const SRC = 'Q_mountain_valley', TD = [['普通', 0, 0.5, '#86cf8f'], ['困難', 2, 0.65, '#6fb0f0'], ['修羅', 6, 0.8, '#f0624f'], ['無間', 12, 1, '#c095f0']];   /* r3.225.0：訓練場四段改成跟全遊戲難度同一套（等級 +0／+2／+6／+12、血量攻防倍率相同）；經驗用主角等級算 ×0.5／0.65／0.8／1 */
  const TR = G.TRAIN = { on: false, d: 0, pool: [], tag: () => '敵 Lv ' + (G.RPG.d().lv + TD[TR.d][1]) + '・' + TD[TR.d][0] };
  const img0 = G.ASSET.img.bind(G.ASSET); G.ASSET.img = (k, src) => img0(k, k === 'D_TRAIN' ? 'a/m/' + SRC + '.webp' : src);
  function reg() { const S = G.D.scenes, b = S[SRC], M = G.WALK && G.WALK.M; if (!b || S.D_TRAIN) return;
    S.D_TRAIN = Object.assign({}, b, { name: '妖怪村・訓練場', portals: [{ id: 'west', to: 'T_yokai', line: [[24, Math.max(0, b.start[1] - 60)], [24, b.start[1] + 60]], arrival: b.start }], nodes: Object.assign({}, b.nodes), safe: false, town: false, quest: 0 });
    if (G.WORLD) G.WORLD.meta.D_TRAIN = { ch: 1, region: 'wind', safe: true };   // safe：不走一般生怪，由訓練場自己生
    if (M && M[SRC]) { M.D_TRAIN = Object.assign({}, M[SRC], { portals: {} }); G.WALK.apply('D_TRAIN'); }
    const Y = S.T_yokai; if (Y && !Y.portals.some(p => p.to === 'D_TRAIN')) Y.portals.push({ id: 'east', to: 'D_TRAIN', line: [[1648, 692], [1648, 744]], arrival: [1580, 718] });
    const set = new Set(); for (const k in (G.WORLD ? G.WORLD.meta : {})) for (const f of G.WORLD.meta[k].foes || []) set.add(f); TR.pool = [...set]; }
  const boot0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => boot0().then(r => { reg(); return r; });
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); TR.on = false; if (id !== 'D_TRAIN') return;
    /* r3.325.0：先選「一般挑戰／挑戰不明妖氣」再選難度；不明妖氣＝整場都是西方或都是中國妖怪（還沒放進一般地圖，先在這裡試手感） */
    const diff = alt => [...G.LN('58_forge.3'), { choice: TD.map(([n], i) => ({ label: n, then: [{ do: () => { TR.d = i; TR.alt = alt ? altPool() : null; TR.on = true; TR.cd = 30; G.UI.banner((alt ? '不明妖氣・' : '訓練開始・') + n, '從左邊出口離開'); } }] })) }];
    TR.ask = () => G.DLG.start([...G.LN('58_forge.4'), { choice: [{ label: '一般挑戰', then: diff(0) }, { label: '挑戰不明妖氣', then: diff(1) }, { label: '不挑戰', then: G.LN('58_forge.5') }] }]); };   /* r3.500.0：進場不自動問；改找天狗長老（295） */
  G.TRAIN = TR;   /* r3.480.0：可以不開打（要走妖氣之縫等） */
  function altPool() { const Y = G.YK; if (!Y || !Y.pool) return null; const L = Math.random() < 0.5 ? Y.pool({ org: '歐美', art: 1 }) : Y.pool({ org: '神州大陸', art: 1 }); return L && L.length ? L : null; }
  const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); if (!TR.on || G.SC.id !== 'D_TRAIN' || G.DLG.active()) return;
    if (--TR.cd > 0) return; TR.cd = 45; const alive = G.E.filter(e => e.st !== 'dead').length; if (alive >= 6 + (TR.d >= 2 ? 2 : 0)) return;
    const P = TR.alt || TR.pool, t = P[Math.floor(Math.random() * P.length)], lv = G.RPG.d().lv + TD[TR.d][1], H = G.H;
    Promise.resolve(G.ASSET.enemies([t])).then(() => { if (G.SC.id !== 'D_TRAIN') return; for (let k = 0; k < 20; k++) { const a = Math.random() * 6.283, r = 260 + Math.random() * 260, x = H.x + Math.cos(a) * r, y = H.y + Math.sin(a) * r * 0.5;
      if (G.SC.walkable(x, y)) { const e = G.spawnOni(x, y, 20, lv, t); e.train = 1; const df = G.GDIFF && G.GDIFF[TR.d + 1]; if (df && TR.d > 0) { e.hp = e.hpMax = Math.round(e.hpMax * df.hp); e.atk = Math.round(e.atk * df.atk); e.def = (e.def || 0) * df.def; } break; } } }, () => 0); };
  /* r3.224.0：訓練場的經驗一律用主角等級算、乘上難度倍率（先扣掉一般擊殺已經給的那一份） */
  /* r3.506.0：訓練場經驗照一般擊殺算（敵人等級＝主角等級＋難度），不再另外打折；掉落改在 296_gearbal */
  /* r3.224.0：等級超過「目前這一章最高的地圖等級＋2」之後，經驗只剩 25%（推進主線就解除） */
  { const R = G.RPG, g0 = R.gainExp.bind(R); let told = 0;
    R.expCap = () => { try { const c = Math.min(12, G.HUB.cur()), ids = (G.WORLD.chapters[c] || []); let m = 0; for (const id of ids) m = Math.max(m, (G.D.scenes[id] || {}).lv || 0); return m ? m + 2 : 999; } catch (x) { return 999; } };
    R.gainExp = function (n) { const d = R.d(); if (d.lv < 100 && d.lv >= R.expCap() && !(G.SAVE.data.flags || {}).gameClear && !(G.SAVE.data.flags || {}).everClear) { n = Math.max(1, Math.round(n * 0.25)); if (!told && G.t > 600) { told = 1; G.UI.toast('等級高過這一章的妖怪，經驗變少了'); } } return g0(n); }; }
  const ui0 = G.UI.draw; G.UI.draw = function () { ui0(); if (TR.on && G.SC.id === 'D_TRAIN') { const [n, , x, c] = TD[TR.d]; if (!G.DLG.active()) G.SUMI.note((TR.alt ? '不明妖氣・' : '訓練場・') + n, c, 13); } };
})();
/* ---------- r3.53.0：神社里程碑（Lv5 經驗、Lv15 減傷、Lv20 夥伴傷害；Lv10／20 的屬性在 GR.apply） ---------- */
(function () {
  const lv = () => G.FORGE.shrineLv(), R = G.RPG;
  const ge0 = R.gainExp.bind(R); R.gainExp = function (n) { return ge0(lv() >= 5 ? Math.round(n * 1.1) : n); };
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { return hh0.call(this, lv() >= 15 ? atk * 0.92 : atk, srcX); };
  const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (opt && opt.party && lv() >= 20) G.DZ.add(0.2); return dm0.call(this, e, mult, big, fc, opt); };
})();
}));

/* ■ 69_items
 * 說明    : 武器只留 6 種＋武器道具分種類＋套裝／三神器掉落。
 *           ・武器：打刀、野太刀、薙刀、槍、和弓、鐵砲。金棒、斧、鎖鎌、錫杖移除；舊存檔用到的換成打刀（熟練度取較高者）。
 *           ・武器道具加 wk（種類）：名稱、圖示依種類；裝備哪一把就換成那種武器。選單「換上某武器」＝裝上背包裡最強的那一類。
 *             舊存檔的武器道具一律當打刀；每個存檔送一把凡品的其他 5 種（只送一次），可以馬上換著用。
 *           ・掉落／商店：武器種類 6 選 1（目前用的那種 40%）。
 *           ・套裝：新地圖沒有地區欄位，原本只會掉「風切」→ 改依章節（副本依副本）決定套裝。章節頭目必掉一件精品以上、帶該章套裝。
 *           ・三神器：後山試煉三守門（金狛犬→八咫鏡、金般若→八尺瓊勾玉、赤大蛇→草薙劍）第一次必掉，之後 10%。神話品質，數值高一階。
 * 存檔    : rpg.itemV（轉換版本，只轉一次）、rpg.wkGift、flags.jingi_<代號>。
 * 依賴    : 07_rpg（G.RPG）、13_weapons（G.WPN）、26_boss（onEnd）、08_menu（裝備格圖示）。
 */
G.MOD(710, '69_items', (function () {
  'use strict';
  const R = G.RPG, W = G.WPN, SC = G.SC, F = G.FN.flags; if (!R || !W) return;
  const KEEP = ['katana', 'nodachi', 'naginata', 'yari', 'yumi', 'teppo'], GONE = ['kanabo', 'ono', 'kusarigama', 'staff'];
  for (let i = W.LIST.length - 1; i >= 0; i--) if (GONE.includes(W.LIST[i].id)) W.LIST.splice(i, 1);
  const KN = k => (W.BY[k] || W.BY.katana).n;
  /* ---------- 三神器（TPL 96～98） ---------- */
  const T = R.TPL, J0 = T.length;
  T.push({ id: J0, slot: 'weapon', n: '草薙劍', tier: 8, req: 40, ic: 'item_weapon_kusanagi', jingi: 'akaorochi' },
    { id: J0 + 1, slot: 'body', n: '八咫鏡', tier: 8, req: 30, ic: 'item_accessory_yata', jingi: 'komakin' },
    { id: J0 + 2, slot: 'charm', n: '八尺瓊勾玉', tier: 8, req: 36, ic: 'item_accessory_yasakani', jingi: 'kinhannya' });
  const JG = { t_komakin: J0 + 1, t_kinhannya: J0 + 2, t_akaorochi: J0 };
  /* ---------- 名稱與圖示 ---------- */
  const isW = it => it && T[it.t] && T[it.t].slot === 'weapon';
  const nm0 = R.name.bind(R); R.name = function (it) { const t = T[it.t]; if (!isW(it) || t.jingi || !it.wk || it.wk === 'katana') return nm0(it);
    const base = t.n, k = KN(it.wk), i = t.id % 16, n = i < 2 ? base.replace('打刀', k) : base + '・' + k; return (it.set ? R.SETS[it.set].n + '・' : '') + n; };
  R.icon = it => { const t = it && T[it.t]; if (!t) return null; return t.ic || (t.slot === 'weapon' ? 'wpn:' + (it.wk || 'katana') : 'slot_' + t.slot); };
  /* ---------- 產生：種類、套裝 ---------- */
  const CHSET = { 1: 'wind', 2: 'mirror', 3: 'foxfire', 4: 'thunder', 5: 'onibi', 6: 'onibi', 7: 'tide', 8: 'onibi', 9: 'yomi', 10: 'tide', 11: 'yomi', 12: 'tenmon' };
  const DSET = { FUJI: 'onibi', EZO: 'yomi', IZUMO: 'thunder', SKY: 'tenmon' };
  R.setHere = () => { const d = SC.def || {}; if (d.dungeon && DSET[d.dungeon]) return DSET[d.dungeon]; const c = (G.HUB && G.HUB.chOf(SC.id)) || d.explore || (!d.hub && !d.quest && !d.safe && d.ch) || (G.HUB && G.HUB.cur ? Math.min(12, G.HUB.cur()) : 1); return CHSET[c] || d.region || 'wind'; };   // r3.83.0（D4）：支線小地圖依章節、其他地圖（任務、合戰、試煉、隱藏、神社、後山、修練場）依目前進度章節
  const pickWk = () => Math.random() < 0.4 ? W.curId() : KEEP[Math.floor(Math.random() * KEEP.length)];
  const mk0 = R.make.bind(R); R.make = function (tid, q, lv, aff, set) { const it = mk0(tid, q, lv, aff, set); if (isW(it) && !it.wk) it.wk = 'katana'; return it; };
  const rl0 = R.roll.bind(R); R.roll = function (lv, region) { if (region && region === ((SC.def && SC.def.region) || 'wind')) region = R.setHere();
    const it = rl0(lv, region); if (isW(it)) it.wk = KEEP.includes(W.curId()) ? pickWk() : KEEP[Math.floor(Math.random() * KEEP.length)]; return it; };
  /* ---------- 裝備＝換武器種類 ---------- */
  let inner = 0;
  const eq0 = R.equip.bind(R); R.equip = function (i) { const it = R.d().bag[i], r = eq0(i); if (r && isW(it)) { const k = it.wk || 'katana'; if (k !== W.curId()) { inner++; try { W.equip(k); } finally { inner--; } } } return r; };
  const we0 = W.equip.bind(W); W.equip = function (id) { if (inner || !KEEP.includes(id)) return KEEP.includes(id) || inner ? we0(id) : undefined;
    const d = R.d(), cur = d && d.eq && d.eq.weapon; if (cur && (cur.wk || 'katana') !== id) { let bi = -1, bp = -1; d.bag.forEach((it, i) => { if (isW(it) && (it.wk || 'katana') === id && R.reqOf(it) <= d.lv) { const p = R.power(it); if (p > bp) { bp = p; bi = i; } } });
      if (bi < 0) { G.UI.toast('背包裡沒有可用的' + KN(id)); return; } inner++; try { eq0(bi); } finally { inner--; } }
    return we0(id); };
  /* ---------- 存檔轉換（只做一次） ---------- */
  function migrate(d) { if (!d || d.itemV >= 1) return; d.itemV = 1; let sw = false;
    if (GONE.includes(d.weapon)) { const o = d.wp && d.wp[d.weapon], k = d.wp && (d.wp.katana || (d.wp.katana = { lv: 1, exp: 0 })); if (o && k && o.lv > k.lv) { k.lv = o.lv; k.exp = o.exp; } d.weapon = 'katana'; sw = true; }
    if (d.wsk) for (const key in d.wsk) { const [w, s] = key.split(':'); if (GONE.includes(w)) { const kk = 'katana:' + s; if (W.BY.katana.SK[s]) d.wsk[kk] = Math.max(d.wsk[kk] || 0, d.wsk[key]); delete d.wsk[key]; } }
    if (d.wslot) for (const w of GONE) delete d.wslot[w];
    for (const it of [d.eq && d.eq.weapon].concat(d.bag || [])) if (isW(it) && !it.wk) it.wk = 'katana';
    G.SAVE.markDirty(); if (sw && G.mode === 'play') setTimeout(() => we0('katana'), 0); }
  /* 另外五種武器各一把（只給一次）。r3.894.0：新遊戲的開場只有打刀，等小雪在神社親手交給他（flags.tutD）才放進背包 */
  const held = () => { const f = G.SAVE.data.flags || {}; return !!(f.tut9 && f.intro0 && !f.tutD && !f.village && !f.nest); };
  function giveW(d) { d.wkGift = 1; for (const k of KEEP) { if (k === 'katana') continue; const it = mk0(0, 0, 1, [], null); it.wk = k; d.bag.push(it); } G.SAVE.markDirty(); }
  const d0 = R.d.bind(R); R.d = function () { const d = d0(); if (d && !(d.itemV >= 1)) try { migrate(d); } catch (e) { console.warn('items', e); } if (d && !d.wkGift && d.itemV && !held()) try { giveW(d); } catch (e) { console.warn('wk', e); } return d; };
  /* r3.348.0：八咫鏡改成胴（原本御守）——舊存檔戴在御守格的移到胴格，原本的胴放回背包 */
  const d2 = R.d; R.d = function () { const d = d2.apply(this, arguments); if (d && d.eq && !(d.jgV >= 1)) { d.jgV = 1; try { const c = d.eq.charm; if (c && T[c.t] && T[c.t].jingi === 'komakin') { const b = d.eq.body; d.eq.body = c; d.eq.charm = null; if (b) (d.bag = d.bag || []).push(b); setTimeout(() => { try { R.recalc(); G.SAVE.markDirty(); } catch (e) {} }, 0); } } catch (e) { console.warn('jgV', e); } } return d; };
  /* ---------- 頭目掉落：章節頭目保底、三神器 ---------- */
  const oe0 = G.BOSS && G.BOSS.onEnd; if (G.BOSS) G.BOSS.onEnd = function (enc) { oe0 && oe0(enc); try { const d = R.d(), lv = Math.max(1, d.lv), id = enc && enc.id;
    const jt = JG[id];
    if (jt !== undefined) { const k = T[jt].jingi, first = !F()['jingi_' + k]; if (first || Math.random() < 0.1) { F()['jingi_' + k] = 1;
        const keys = Object.keys(R.AFF), aff = []; for (let i = 0; i < 5; i++) { const a = keys[Math.floor(Math.random() * keys.length)]; aff.push([a, R.affVal(a, lv, 1.2)]); }   /* r3.607.0：等級基本值 ±20% */
        const it = mk0(jt, 5, Math.max(lv, T[jt].req), aff, null); if (T[jt].slot === 'weapon') it.wk = 'katana'; R.addItem(it); G.UI.banner('三神器　' + T[jt].n, first ? '第一次擊敗必定取得' : '再次取得'); } return; }
    const chapterBoss = G.BOSS.MAP && G.BOSS.MAP[SC.id] === id && G.HUB && G.HUB.chOf(SC.id);
    if (chapterBoss) { let it = null; for (let k = 0; k < 120; k++) { it = R.roll(lv + 1, R.setHere()); if (it.q >= 2) break; } if (it.q < 2) it.q = 2; if (!it.set) it.set = R.setHere();
      if (R.addItem(it)) G.UI.toast('頭目掉落【' + R.QUAL[it.q].n + '】' + R.name(it)); } } catch (e) { console.warn('items', e); } };
  G.ITEMS = { KEEP, GONE, JG, migrate };
}));

/* ■ 105_forge2
 * 說明    : 強化／賣出分解／商店補強。
 *           1. 強化改成倍率成長：攻擊、防禦、生命 ×1.0665^等級（+10≈1.9 倍、+25≈5 倍）；百分比詞條每級 +2%。
 *              里程碑：+5 詞條 +10%／+10 多一孔（原有）／+15 多一條詞條／+20 靈紋 +1 級（最高 3）／+25「極」覺醒（武器傷害 +10%、無視 30% 防禦；防具每件受傷 −3%）。
 *              +11 起要精煉石；+16 起失敗會掉 1 級（用保護符就不掉）；幸運符成功率 +20%。強化頁顯示強化前後數值與下一個里程碑。
 *           2. 批次賣出／分解：品質 6 種、等級（全部／低 5／低 10／低 20）、部位、只選比身上弱、含套裝、含強化過；賣錢或分解（分解給精煉石）。
 *              含傳說／神話時要再按一次確認；鎖定的裝備永遠不會被選到。可開「背包滿時自動賣普通／良品」。
 *           3. 商店：鍛冶舖賣精煉石、保護符、幸運符；行商可殺價一次（7 折或漲 1 成）。
 *           ・效能：批次清單只在面板開啟、條件改變時重算；強化數值在 itemStats 內算（沿用原本呼叫時機）。
 * 存檔    : 物品 it.en（等級）、it.affX（+15 追加詞條）；rpg.fm { stone, guard, luck }、rpg.autoSell；rpg.shop[peddler_*].disc。
 * 依賴    : 58_forge（F.ui、enhance 委派、itemStats）、21_shop（sellPage→F.sellBar、S.xrows、S.disc）、88_rune（+20 靈紋）、07_rpg。
 */
G.MOD(1040, '105_forge2', (function () {
  'use strict';
  const R = G.RPG, F = G.FORGE, S = G.SHOP, M = G.MENU; if (!R || !F) return;
  const rd = () => R.d(), dirty = G.FN.dirty, fm = () => rd().fm || (rd().fm = { stone: 0, guard: 0, luck: 0 });
  const MAIN = { atk: 1, def: 1, hp: 1 }, mulOf = en => { en = en || 0; return 1 + 0.04 * Math.min(en, 20) + 0.02 * Math.max(0, en - 20); }, pctOf = () => 1;   // r3.101.0：+1～20 每級 +4%、+21～50 每級 +2%；只加攻防血，詞條不隨強化成長
  /* ---------- 1. 數值 ---------- */
  const is58 = R.itemStats; R.itemStats = function (it) { const en = it.en || 0; if (!en && !it.affX) return is58(it);
    const b = is58(Object.assign({}, it, { en: 0, sock: [], aff: it.affX ? it.aff.concat([it.affX]) : it.aff })), b0 = is58(Object.assign({}, it, { en: 0, sock: [], aff: [] })), m = mulOf(en), o = {};
    for (const k in b) o[k] = b[k] + (MAIN[k] ? (b0[k] || 0) * (m - 1) : 0);   // r3.101.0：只有裝備基礎的攻防血吃強化倍率，詞條不成長
    for (const g of it.sock || []) if (g) { const [ty, t] = g.split(':'); o[ty] = (o[ty] || 0) + F.GEMS[ty][1] * +t; }
    for (const k in o) o[k] = Math.round(o[k] * 10) / 10; return o; };
  const tierOf = en => (en || 0) >= 50 ? 3 : (en || 0) >= 40 ? 2 : (en || 0) >= 20 ? 1 : 0, TN = ['', '極・', '極貳・', '神鍛・'];
  const nm0 = R.name; R.name = it => (it ? TN[tierOf(it.en)] : '') + nm0(it);
  /* +25 極：武器傷害 +10%、無視 30% 防禦；防具每件受傷 −3% */
  const kyoku = () => { const d = rd(); let w = 0, a = 0; for (const s in d.eq || {}) { const it = d.eq[s]; if (it) { const t = tierOf(it.en); if (s === 'weapon') w = t; else a += t; } } return { w, a }; };
  let KY = { w: 0, a: 0 }; const rc0 = R.recalc.bind(R); R.recalc = function () { const r = rc0.apply(this, arguments); KY = kyoku(); return r; };
  const do0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (KY.w && e && !(opt && (opt.party || opt.rune)) && !e.kz) { G.DZ.add(0.05 * KY.w); if (KY.w >= 3) { opt = Object.assign({}, opt || {}); opt.ign = Math.max(opt.ign || 0, 30); } } return do0.call(this, e, mult, big, fc, opt); };
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { if (KY.a) atk *= 1 - 0.01 * KY.a; return hh0.call(this, atk, srcX); };
  /* ---------- 2. 強化 ---------- */
  const MK = Object.keys(R.MATS), matOf = it => MK[(R.SLOT.indexOf(R.TPL[it.t].slot) + it.lv) % MK.length];
  const F2 = G.FORGE2 = { useG: false, useL: false, mul: mulOf, pct: pctOf,
    cost(it) { if (F2.free) return { g: 0, m: {}, st: 0 };   /* 鐵心教的那一次：不收錢、不用料、一定成功（447 T.forge） */ const n = (it.en || 0) + 1; return { g: Math.round(150 * n * (1 + it.lv / 10) * (n > 20 ? 1.6 : 1) * (n > 40 ? 1.6 : 1)), m: { [matOf(it)]: 2 * n }, st: n > 10 ? Math.ceil((n - 10) / 2) : 0 }; },
    rate(it) { if (F2.free) return 1; const n = (it.en || 0) + 1; let r = n <= 10 ? 1 : n <= 20 ? 0.9 - 0.04 * (n - 11) : n <= 30 ? 0.5 - 0.02 * (n - 21) : n <= 40 ? 0.3 - 0.01 * (n - 31) : 0.2 - 0.008 * (n - 41);
      r += 0.1 * (it.fail || 0) + 0.02 * Math.max(0, F.shopLv('smith') - 5) + (F2.useL && fm().luck > 0 ? 0.2 : 0); return Math.min(1, r); },
    enhance(it) { if ((it.en || 0) >= F.enCap()) return G.UI.toast('已達鍛冶舖強化上限 +' + F.enCap()); const c = F2.cost(it), d = rd(), f = fm();
      if (d.gold < c.g) return G.UI.toast('錢不夠（需要 ' + c.g + '）'); for (const k in c.m) if ((d.mats[k] || 0) < c.m[k]) return G.UI.toast(R.MATS[k].n + '不夠（需要 ' + c.m[k] + '）');
      if (f.stone < c.st) return G.UI.toast('精煉石不夠（需要 ' + c.st + '）');
      const r = F2.rate(it); d.gold -= c.g; for (const k in c.m) d.mats[k] -= c.m[k]; f.stone -= c.st; if (F2.useL && f.luck > 0) f.luck--;
      if (Math.random() < r) { it.en = (it.en || 0) + 1; it.fail = 0; milestone(it); G.SFX && G.SFX.forge(); G.UI.toast('強化成功　' + R.name(it)); }
      else { it.fail = (it.fail || 0) + 1; const n = (it.en || 0) + 1;
        if (n > 20) { if (F2.useG && f.guard > 0) { f.guard--; G.UI.toast('強化失敗——保護符碎了，裝備沒有掉級'); } else { it.en--; G.UI.toast('強化失敗，掉到 +' + it.en + '（下次成功率提高）'); } }
        else G.UI.toast('強化失敗（下次成功率提高）'); }
      R.recalc(); dirty(); } };
  function milestone(it) { const en = it.en, wp = R.TPL[it.t].slot === 'weapon';   // r3.101.0：新里程碑
    if (en === 10 || en === 30) G.UI.banner('強化 +' + en, '可以多打一個孔');
    if (en === 20) G.UI.banner('「極壹」', (wp ? '武器傷害 +5%' : '受到的傷害 −1%') + '・靈紋 +1 級');
    if (en === 40) G.UI.banner('「極貳」', wp ? '武器傷害 +10%' : '受到的傷害 −2%');
    if (en === 50) G.UI.banner('「神鍛」', wp ? '武器傷害 +15%、無視 30% 防禦' : '受到的傷害 −3%'); }
  /* +15 追加詞條也顯示在物品卡 */
  (function hl() { if (!G.RUNE || !G.RUNE.lines) return G.WAIT(hl, 50); const l0 = G.RUNE.lines; G.RUNE.lines = function (it) { const L = l0.apply(this, arguments) || [];
      if (it && it.affX) L.unshift(['◆ +15 追加詞條：' + R.AFF[it.affX[0]][0] + ' +' + it.affX[1], '#ffd27a']); if (it && (it.en || 0) >= 20 && it.rn) L.unshift(['◆ +20：靈紋各 +1 級', '#c8a8ff']); return L; }; })();
  /* ---------- 3. 分解給精煉石 ---------- */
  const STQ = [0, 0, 1, 2, 4, 8], stOf = it => STQ[it.q] + Math.floor((it.en || 0) / 5);
  const sv0 = R.salvage.bind(R); R.salvage = function (i) { const it = rd().bag[i]; const g = sv0(i); if (g && it && F2.salvNow) { const n = stOf(it); fm().stone += n; } return g; };
  /* ---------- 4. 批次面板 ---------- */
  const B = F2.batch = { on: false, q: { 0: 1, 1: 1, 2: 1 }, lv: 0, sl: {}, weak: false, set: false, en: false, mode: 'sell', arm: 0 };
  const power = it => { if (!it) return 0; const s = R.itemStats(it); return (s.atk || 0) * 3 + (s.def || 0) * 2 + (s.hp || 0) * 0.3 + R.rtPct(s.crit) * 8 + (s.critD || 0) * 2; };
  function pick() { const d = rd(), lvH = d.lv, LV = [0, 5, 10, 20][B.lv], anySl = !Object.values(B.sl).some(Boolean);
    return d.bag.filter(it => !it.lk && B.q[it.q] && (B.set || !it.set) && (B.en || !it.en) && !it.uq && !it.kzg && (!LV || it.lv <= lvH - LV) && (anySl || B.sl[R.TPL[it.t].slot]) && (!B.weak || power(it) < power(d.eq[R.TPL[it.t].slot]))); }
  /* r3.262.0：設定存進存檔（rd().sellCfg），一鍵賣出照設定直接處理 */
  const CFK = ['q', 'lv', 'sl', 'weak', 'set', 'en', 'mode']; let cfS = '';
  function cfLoad() { const c = rd().sellCfg; if (c && !B._ld) { for (const k of CFK) if (c[k] != null) B[k] = JSON.parse(JSON.stringify(c[k])); } B._ld = 1; }
  function cfSave() { const o = {}; for (const k of CFK) o[k] = B[k]; const s = JSON.stringify(o); if (s !== cfS) { cfS = s; rd().sellCfg = JSON.parse(s); dirty(); } }
  function doBatch(ok) { const d = rd(), L = F2.only || pick(); if (!L.length) return; if (!ok && L.some(it => it.q >= 4) && !B.arm) { B.arm = 1; return G.UI.toast('裡面有傳說／神話裝備，再按一次確認'); }
    let g = 0, st = 0; F2.salvNow = B.mode === 'salv'; for (const it of L) { const i = d.bag.indexOf(it); if (i < 0) continue; if (F2.salvNow) st += stOf(it); g += R.salvage(i); }
    F2.salvNow = false; B.arm = 0; dirty(); G.UI.toast((B.mode === 'salv' ? '分解 ' : '賣出 ') + L.length + ' 件　錢 +' + g + (B.mode === 'salv' ? '　精煉石 +' + st : '')); }
  /* r3.827.0：賣出頁、條件頁改到 449（水墨） */
  F2.X = { pick, doBatch, cfLoad, cfSave, stOf, fm };   /* r3.827.0：給水墨賣出頁（449）用 */
  /* 背包滿自動賣普通／良品 */
  const ai0 = R.addItem.bind(R); R.addItem = function (it) { const d = rd(); if (d.autoSell && d.bag.length >= d.bagMax) { const i = d.bag.findIndex(x => x.q <= 1 && !x.lk && !x.set && !x.en); if (i >= 0) R.salvage(i); } return ai0(it); };
  /* ---------- 5. 商店 ---------- */
  const P = G.FN.ambient;
  const xr0 = S.xrows; S.xrows = (ty, id, pay) => { const L = xr0 ? xr0(ty, id, pay) : [], f = fm();
    if (ty === 'smith') L.push({ n: '精煉石 ×5', d: '強化 +11 以上使用', ic: 'item_material_tamahagane', p: 1500 + 360 * P(), sub: '持有 ' + f.stone, buy: () => { if (!pay(1500 + 360 * P())) return; f.stone += 5; dirty(); G.UI.toast('精煉石 +5'); } },
      { n: '保護符', d: '+16 以上強化失敗時不掉級', ic: 'item_consumable_anchorincense', p: 9000 + 1200 * P(), sub: '持有 ' + f.guard, buy: () => { if (!pay(9000 + 1200 * P())) return; f.guard++; dirty(); G.UI.toast('保護符 +1'); } },
      { n: '幸運符', d: '強化成功率 +20%', ic: 'item_consumable_anchorincense', p: 4500 + 600 * P(), sub: '持有 ' + f.luck, buy: () => { if (!pay(4500 + 600 * P())) return; f.luck++; dirty(); G.UI.toast('幸運符 +1'); } });
    if (ty === 'peddler') { const s = S.stock(id); if (s && !s.disc) L.push({ n: '殺價', d: '一半機率全部 7 折，一半機率漲 1 成', ic: 'ui_icon_material_bag', p: 0, sub: '試試看', buy: () => { s.disc = Math.random() < 0.5 ? 0.7 : 1.1; dirty(); G.UI.toast(s.disc < 1 ? '行商嘆了口氣：「好吧，7 折。」' : '行商哼了一聲：「那就貴一成。」'); } }); }
    return L; };
  S.disc = ty => { if (ty !== 'peddler' || !M.shop) return 1; const s = rd().shop && rd().shop[M.shop]; return ((s && s.disc) || 1) * ((S.npc && S.npc.disc) || 1); };   /* npc.disc：熟客價 */
}));

/* ■ 127_forge3
 * 說明    : 裝備詞條鍛鍊（平衡第 7 步後半）＋新詞條。
 *           ・新詞條（會出現在掉落、打造）：減傷（全身合計上限 25%）、招式減傷（頭目招式，上限 30%）、增傷、對頭目、對精英（各上限 40%）。
 *           ・鍛冶舖新分頁「鍛鍊」：
 *             淬鍊：單條詞條 0～5 級，每級該詞條 +10%；升到 3 級以上會失敗，Lv3 以上失敗掉 1 級。費用：錢＋精煉石。
 *             重鑄：單條詞條換成另一種（數值重抽、淬鍊歸零）。費用：妖玉 2。
 *             洗鍊：整件的詞條數值重抽（種類、淬鍊等級不變）。費用：錢＋精煉石 2。
 *             覺醒：稀品以上，每件一次，多一條詞條。費用：錢＋妖玉 5。
 *             （移轉、銘刻、鎖定仍在「強化」頁。）
 *           ・強化不再加詞條（105_forge2）；淬鍊加成在 itemStats 內計算（沿用原本呼叫時機，不每格重算）。
 * 存檔    : 物品 it.aq（各詞條淬鍊等級）、it.aw（已覺醒）；rpg.fm.stone（精煉石）。
 * 依賴    : 07_rpg（AFF／STATN／itemStats／recalc）、21_shop（xtabs／xpage）、58_forge／105_forge2、16_growth（apply）、03_actors（damageOni／hurtHero）。
 */
G.MOD(1230, '127_forge3', (function () {
  'use strict';
  const R = G.RPG, S = G.SHOP, M = G.MENU, GR = G.GROW; if (!R || !S || !M) return;
  const rd = () => R.d(), dirty = G.FN.dirty, fm = () => rd().fm || (rd().fm = { stone: 0, guard: 0, luck: 0 });
  /* ---------- 新詞條 ---------- */
  const NEW = { gdr: ['減傷', 0.15, '%'], gsdr: ['招式減傷', 0.25, '%'], gdmg: ['增傷', 0.35, '%'], gboss: ['對頭目', 0.45, '%'], gelite: ['對精英', 0.45, '%'] };
  for (const k in NEW) { R.AFF[k] = NEW[k]; R.STATN[k] = NEW[k][0]; }
  const CAP = { gdr: 25, gsdr: 30, gdmg: 40, gboss: 40, gelite: 40 };
  const cap = k => Math.min(CAP[k], (R.S && R.S[k]) || 0);
  /* 淬鍊加成：在 itemStats 加上（詞條值 × 10% × 等級） */
  const is0 = R.itemStats; R.itemStats = function (it) { const o = is0.apply(this, arguments); if (!it || !it.aq) return o;
    (it.aff || []).forEach(([k, v], i) => { const L = it.aq[i] || 0; if (L) o[k] = Math.round(((o[k] || 0) + v * 0.1 * L) * 10) / 10; }); return o; };
  /* 屬性：減傷併入 S.dr（全身上限 25%，總上限 50%） */
  const ap0 = GR.apply.bind(GR); GR.apply = function (s) { const r = ap0(s); s.dr = Math.min(50, (s.dr || 0) + Math.min(CAP.gdr, s.gdr || 0)); return r; };
  /* 傷害：增傷／對頭目／對精英（增傷區） */
  const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (e && e.st !== 'dead' && !(opt && opt.party) && R.S) {
      G.DZ.add(cap('gdmg') / 100); if (e.boss || e.bb) G.DZ.add(cap('gboss') / 100); if (e.elite) G.DZ.add(cap('gelite') / 100); }
    return dm0.apply(this, arguments); };
  /* 受傷：頭目招式減傷 */
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { const B = G.BOSS, v = cap('gsdr');
    if (v && B && B.enc && !B.enc.done && B.enc.units.some(u => Math.abs(u.x - srcX) < 0.01)) atk *= 1 - v / 100; return hh0.call(this, atk, srcX); };

  /* ---------- 鍛鍊動作 ---------- */
  const affRoll = (k, lv) => R.affVal(k, lv);   /* r3.607.0：等級基本值 ±20% */   /* r3.506.0：±25% */
  const QRATE = [1, 1, 0.9, 0.7, 0.5, 0.35];   // 升到 L 的成功率
  const F3 = G.FORGE3 = { sel: null, ai: 0,
    tCost(it, i) { const L = ((it.aq || [])[i] || 0) + 1; return { g: Math.round(150 * L * (1 + it.lv / 10)), st: L }; },
    temper(it, i) { it.aq = it.aq || []; const L = it.aq[i] || 0; if (L >= 5) return G.UI.toast('已淬鍊到最高 5 級'); const c = F3.tCost(it, i), d = rd(), f = fm();
      if (d.gold < c.g) return G.UI.toast('錢不夠（需要 ' + c.g + '）'); if ((f.stone || 0) < c.st) return G.UI.toast('精煉石不夠（需要 ' + c.st + '）');
      d.gold -= c.g; f.stone -= c.st; const ok = Math.random() < QRATE[L + 1];
      if (ok) { it.aq[i] = L + 1; G.UI.toast('淬鍊成功　' + R.AFF[it.aff[i][0]][0] + ' Lv' + (L + 1)); }
      else if (L >= 3) { it.aq[i] = L - 1; G.UI.toast('淬鍊失敗，掉到 Lv' + (L - 1)); } else G.UI.toast('淬鍊失敗'); R.recalc(); dirty(); },
    recast(it, i) { const d = rd(); if ((d.yg || 0) < 2) return G.UI.toast('妖玉不夠（需要 2）'); const have = it.aff.map(a => a[0]), ks = Object.keys(R.AFF).filter(k => !have.includes(k));
      if (!ks.length) return; d.yg -= 2; const k = ks[Math.floor(Math.random() * ks.length)]; it.aff[i] = [k, affRoll(k, it.lv)]; it.aq = it.aq || []; it.aq[i] = 0;
      G.UI.toast('重鑄：' + R.AFF[k][0] + ' +' + it.aff[i][1]); R.recalc(); dirty(); },
    wCost: it => ({ g: Math.round(300 * (1 + it.lv / 10)), st: 2 }),
    wash(it) { const c = F3.wCost(it), d = rd(), f = fm(); if (d.gold < c.g) return G.UI.toast('錢不夠（需要 ' + c.g + '）'); if ((f.stone || 0) < c.st) return G.UI.toast('精煉石不夠（需要 2）');
      d.gold -= c.g; f.stone -= c.st; it.aff = it.aff.map(([k]) => [k, affRoll(k, it.lv)]); G.UI.toast('洗鍊完成：詞條數值重抽'); R.recalc(); dirty(); },
    aCost: it => ({ g: Math.round(1000 * (1 + it.lv / 10)), y: 5 }),
    awaken(it) { if (it.aw) return G.UI.toast('這件已經覺醒過了'); if (it.q < 3) return G.UI.toast('稀品以上才能覺醒'); const c = F3.aCost(it), d = rd();
      if (d.gold < c.g || (d.yg || 0) < c.y) return G.UI.toast('需要 錢 ' + c.g + '・妖玉 ' + c.y); const have = it.aff.map(a => a[0]), ks = Object.keys(R.AFF).filter(k => !have.includes(k)); if (!ks.length) return;
      d.gold -= c.g; d.yg -= c.y; const k = ks[Math.floor(Math.random() * ks.length)]; it.aff.push([k, Math.round(affRoll(k, it.lv) * 1.2 * 10) / 10]); it.aw = 1;
      G.UI.banner('覺醒', R.name(it) + '：' + R.AFF[k][0] + ' +' + it.aff[it.aff.length - 1][1]); R.recalc(); dirty(); } };

  /* ---------- 鍛冶舖分頁「鍛鍊」 ---------- */
  const xt0 = S.xtabs; S.xtabs = ty => { const L = xt0 ? xt0(ty).slice() : []; if (ty === 'smith' && !L.includes('鍛鍊')) L.splice(1, 0, '鍛鍊'); return L; };
  function items() { const d = rd(), eq = R.SLOT.map(s => d.eq[s]).filter(Boolean); return eq.concat(d.bag).filter(it => it.aff && it.aff.length); }
  F3.X = { items, QRATE, fm };   /* r3.827.0：給水墨工坊頁（449）用 */
}));

/* ■ 134_econ
 * 說明    : 平衡第 10 步（經濟）＋掉落物改圖。
 *           ・收入：打怪錢不依等級差遞減（使用者決議）；頭目擊敗另掉「30 隻同級怪」的錢（分 6 堆）；巔峰每 1 級，打怪與頭目的錢 +0.5%。
 *           ・難度素材（rpg.dm）：
 *             靈砂（普通以上：精英 15%、頭目 2～3）、妖晶（困難以上：精英 10%、頭目 1～2）、
 *             修羅之魂（修羅以上：精英 3%、頭目 1）、無間之核（無間：頭目 1，隱藏頭目 2）。
 *             用途：強化 +21～30 每級靈砂 2、+31～40 妖晶 2、+41～50 修羅之魂 2，升到 +50 另需無間之核 1；
 *                   勾玉淬鍊 Lv4 靈砂 2、Lv5 妖晶 2；升品到傳說／神話 妖晶 2；7～8 階勾玉的淬鍊／升品／合成 修羅之魂 2、9 階 無間之核 1；
 *                   新配方「穿玉錐」：無間之核 2＋玉屑 60＋錢 5000。
 *           ・掉落物：錢＝銅錢圖示（翻轉）；其他全部畫成寶箱（凡～精品＝一般箱、稀品＝精緻箱、傳說以上與難度素材＝豪華箱），
 *             箱子後面是品質色的柔邊光暈，稀品以上加一道柔光；撿起時箱子打開、往上淡出。
 *           ・選單 › 裝備 › 素材：改列打造素材、妖玉、精煉石、難度素材（附圖示）。
 * 存檔    : rpg.dm { reisa, yosho, shura, mugen }。
 * 依賴    : 03_actors（G.LOOTDRAW 掛點、lootStep）、07_rpg、26_boss（onEnd）、73_diff（GDIFF.i）、105_forge2（FORGE2.cost／enhance）、
 *           58_forge（強化按鈕顯示、素材頁）、129_magatama（OPS／RECIPE 的 dm: 費用）、130_icons、19_ui8（ui_icon_coin）、pr_village（寶箱圖）。
 */
G.MOD(1300, '134_econ', (function () {
  'use strict';
  const R = G.RPG, H = G.H, HH = G.FN.hh, S = G.FN.depth, ctx = G.ctx; if (!R) return;
  const gi = G.FN.diff, rnd = G.FN.rnd, ri = (a, b) => Math.floor(rnd(a, b + 1));
  const DM = { reisa: ['靈砂', 'mat_reisa', '#9fd8ff'], yosho: ['妖晶', 'mat_yoshou', '#c095f0'], shura: ['修羅之魂', 'mat_shura_soul', '#f0624f'], mugen: ['無間之核', 'mat_mugen_core', '#b98cff'] };
  const dm = () => { const d = R.d(); return d.dm || (d.dm = { reisa: 0, yosho: 0, shura: 0, mugen: 0 }); };
  const key = k => String(k).replace(/^dm:/, ''), have = k => dm()[key(k)] || 0, name = k => DM[key(k)][0];
  const dmOk = c => !c || Object.keys(c).every(k => have(k) >= c[k]), dmPay = c => { if (!dmOk(c)) return false; for (const k in c || {}) dm()[key(k)] -= c[k]; G.SAVE.markDirty(); return true; };
  const dmTxt = c => Object.keys(c || {}).map(k => name(k) + ' ' + c[k] + '（有 ' + have(k) + '）').join('・');
  /* ---------- 用途 ---------- */
  function enDM(it) { const n = (it.en || 0) + 1, c = {}; if (n >= 21 && n <= 30) c.reisa = 2; else if (n >= 31 && n <= 40) c.yosho = 2; else if (n >= 41) c.shura = 2; if (n === 50) c.mugen = 1; return Object.keys(c).length ? c : null; }
  function gemDM(g, op) { const c = {}; if (op === 'temper') { const L = (g.lv || 0) + 1; if (L === 4) c['dm:reisa'] = 2; if (L === 5) c['dm:yosho'] = 2; }
    if (op === 'rank' && g.q + 1 >= 4) c['dm:yosho'] = 2;
    if (op === 'temper' || op === 'rank' || op === 'fuse') { if (g.t >= 9) c['dm:mugen'] = 1; else if (g.t >= 7) c['dm:shura'] = 2; }
    return c; }
  /* 強化（105_forge2） */
  (function hookForge() { const F2 = G.FORGE2; if (!F2) return G.WAIT(hookForge, 60); if (F2._dm) return; F2._dm = 1;
    const c0 = F2.cost.bind(F2); F2.cost = function (it) { const c = c0(it), x = enDM(it); if (x) c.dm = x; return c; };
    const e0 = F2.enhance.bind(F2); F2.enhance = function (it) { const c = F2.cost(it); if (c.dm && !dmOk(c.dm)) return G.UI.toast(dmTxt(c.dm).replace(/（有/g, '（只有') + '：難度素材不夠');
      const g0 = R.d().gold, r = e0(it); if (c.dm && R.d().gold < g0) dmPay(c.dm); return r; }; })();
  /* ---------- 掉落 ---------- */
  const pk = () => (R.d() && R.d().pk) || 0;
  function dropDM(x, y, k, n) { if (n > 0) G.LOOT.push({ x: x + rnd(-24, 24), y: y + rnd(-8, 8), t: 0, kind: 'dm', id: k, n }); }
  const k0 = R.onKill; R.onKill = function (e) { const n0 = G.LOOT.length, r = k0.apply(this, arguments);
    try { const b = 1 + 0.005 * pk(); if (b > 1) for (let i = n0; i < G.LOOT.length; i++) { const L = G.LOOT[i]; if (L && L.kind === 'gold') L.v = Math.round(L.v * b); }
      if (e && e.elite && !e.bb && !e.boss && !e._summ) { const g = gi(); if (g >= 1 && Math.random() < 0.15) dropDM(e.x, e.y, 'reisa', 1); if (g >= 2 && Math.random() < 0.10) dropDM(e.x, e.y, 'yosho', 1); if (g >= 3 && Math.random() < 0.03) dropDM(e.x, e.y, 'shura', 1); } } catch (x) { console.warn('econ kill', x); }
    return r; };
  (function hookBoss() { const B = G.BOSS; if (!B) return G.WAIT(hookBoss, 60); if (B._econ) return; B._econ = 1; const oe0 = B.onEnd; B.onEnd = function (enc) { const r = oe0 && oe0.apply(this, arguments);
      try { const u = (enc.units || []).slice(-1)[0] || H, lv = (u && u.lv) || R.d().lv, x = u.x, y = u.y, g = gi(), hid = enc.tier === 3 || /^(h_|t_)/.test(enc.id || '');
        const each = Math.round(30 * (4.5 + lv * 2) * (1 + (R.S ? R.S.gf : 0) / 100) * (1 + 0.005 * pk()) * ((G.GDIFF && G.GDIFF.cur && G.GDIFF.cur().gold) || 1) / 6);
        for (let i = 0; i < 6; i++) G.LOOT.push({ x: x + rnd(-50, 50), y: y + rnd(-14, 14), t: -i * 3, kind: 'gold', v: each });
        if (g >= 1) dropDM(x, y, 'reisa', ri(2, 3)); if (g >= 2) dropDM(x, y, 'yosho', ri(1, 2)); if (g >= 3) dropDM(x, y, 'shura', 1); if (g >= 4) dropDM(x, y, 'mugen', hid ? 2 : 1); } catch (x) { console.warn('econ boss', x); }
      return r; }; })();
  /* ---------- 撿取：難度素材＋開箱演出 ---------- */
  const OPEN = [];
  (function hookLoot() { if (!G.lootStep) return G.WAIT(hookLoot, 50); const ls0 = G.lootStep; G.lootStep = function () { if (!G.LOOT.length) return ls0.apply(this, arguments);
      for (const l of G.LOOT) if (l.kind === 'dm' && !l.got && l.t >= 24 && Math.hypot(l.x - H.x, (l.y - H.y) * 1.6) <= 30) { l.got = 1; dm()[l.id] = (dm()[l.id] || 0) + l.n; G.UI.toast('獲得 ' + DM[l.id][0] + ' ×' + l.n); G.SAVE.markDirty(); }
      const before = G.LOOT.slice(), r = ls0.apply(this, arguments);
      for (const l of before) if (l.got && l.kind !== 'gold' && OPEN.length < 12) OPEN.push({ x: l.x, y: l.y, t: 0, tier: tierOf(l), col: colOf(l) });
      return r; }; })();
  /* ---------- 畫掉落物：錢＝銅錢、其他＝寶箱 ---------- */
  let BU = null; const need = () => { if (!BU && G.ANIM) { const u = G.ANIM.get('pr_village'); if (u) BU = u; else if (!need.t) { need.t = 1; G.ANIM.load('pr_village').then(v => { BU = v; }, () => { need.t = 0; }); } } return BU; };
  const tierOf = l => l.kind === 'dm' ? (l.id === 'reisa' ? 'rare' : 'legend') : l.kind === 'key' ? 'rare' : l.kind === 'item' ? (l.it.q >= 4 ? 'legend' : l.it.q >= 3 ? 'rare' : 'normal') : 'normal';
  const colOf = l => l.kind === 'dm' ? DM[l.id][2] : l.kind === 'mat' ? '#d8c8a8' : l.kind === 'key' ? '#c08cff' : ((l.it && R.QUAL[l.it.q]) || { c: '#ccc' }).c;
  const HK = { normal: 0.26, rare: 0.3, legend: 0.36 };
  function rgb(c) { const n = parseInt(c.slice(1), 16); return (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255); }
  function glow(x, y, r, col, a, beam) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const c = rgb(col);
    ctx.translate(x, y); ctx.scale(1, 0.55); let g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(' + c + ',' + 0.7 * a + ')'); g.addColorStop(0.5, 'rgba(' + c + ',' + 0.28 * a + ')'); g.addColorStop(1, 'rgba(' + c + ',0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill(); ctx.restore();
    if (beam) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y - r * 1.6); ctx.scale(0.22, 2.4); g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(' + c + ',' + 0.45 * a + ')'); g.addColorStop(1, 'rgba(' + c + ',0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill(); ctx.restore(); } }
  const XR = { china: 1, norse: 1, greek: 1, gothic: 1 };   /* r3.658.0：外傳地圖掉的寶箱換成該地區的箱子 */
  function chest(U, tier, st, x, y, a) { const P = G.PROPS, rx = P && P.crg ? P.crg() : 'village';
    if (XR[rx]) { const U2 = G.ANIM.get('pr_' + rx), r2 = U2 && U2.act['chest_' + rx + '_' + tier + '_' + st], c2 = U2 && U2.act['chest_' + rx + '_' + tier + '_closed']; if (!U2 && P.need) P.need('pr_' + rx);
      if (r2 && c2 && U2.imgs[0]) { const f = r2.f[0], sc = HH() * S(y) * HK[tier] / c2.f[0][3]; ctx.save(); ctx.fillStyle = `rgba(30,20,10,${0.3 * a})`; ctx.beginPath(); ctx.ellipse(x, y, c2.f[0][2] * sc * 0.42, c2.f[0][2] * sc * 0.12, 0, 0, 6.283); ctx.fill(); ctx.restore(); G.ANIM.draw(U2, f, x, y, sc, false, a); return f[2] * sc; } }
    const r = U.act['chest_village_' + tier + '_' + st], sh = U.act['chest_village_' + tier + '_shadow']; if (!r) return 0; const f = r.f[0], hk = HK[tier], sc = HH() * S(y) * hk / f[3];
    if (sh && st === 'closed') G.ANIM.draw(U, sh.f[0], x, y, sc, false, 0.8 * a); G.ANIM.draw(U, f, x, y, sc, false, a); return f[2] * sc; }
  const LB = []; let LBF = -1; G.LOOTDRAW = function (l, Z) { const s = S(l.y), b = Math.max(0, 1 - l.t / 20), bob = Math.abs(Math.sin(l.t * 0.08 + l.x)) * 2, y = l.y - b * 26 - (l.t > 20 ? bob : 0), a = 0.55 + 0.45 * Math.sin(G.t * 0.12 + l.x);
    if (l.kind === 'gold') { if (!G.UI8 || !G.UI8.ready) return false; const sz = HH() * s * 0.3; ctx.save(); const sg = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, sz * 0.5); sg.addColorStop(0, 'rgba(30,20,10,.3)'); sg.addColorStop(1, 'rgba(30,20,10,0)');
      ctx.translate(l.x, l.y); ctx.scale(1, 0.3); ctx.translate(-l.x, -l.y); ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(l.x, l.y, sz * 0.5, 0, 6.283); ctx.fill(); ctx.restore();
      ctx.save(); ctx.translate(l.x, y - sz * 0.15); ctx.scale(Math.max(0.12, Math.abs(Math.cos(G.t * 0.09 + l.x))), 1); const ok = G.drawIcon('ui_icon_coin', -sz / 2, -sz, sz); ctx.restore(); return ok; }
    const U = need(); if (!U) return false; const tier = tierOf(l), col = colOf(l), hk = HK[tier], r0 = HH() * s * hk;
    glow(l.x, y - r0 * 0.35, r0 * 1.05, col, 0.55 + 0.45 * a, tier !== 'normal');
    const w = chest(U, tier, 'closed', l.x, y, 1); if (!w) return false;
    if ((l.kind === 'item' && l.it.q >= 3) || l.kind === 'key' || l.kind === 'dm') { const lab =   /* r3.145.0：裝備只有稀品以上顯示名字（凡品～精品看寶箱顏色） */ l.kind === 'item' ? R.name(l.it) : l.kind === 'dm' ? DM[l.id][0] + ' ×' + l.n : l.name; ctx.font = `700 ${11 * G.FS()}px ${G.FONT}`; const tw = ctx.measureText(lab).width + 12; let ly = l.y - b * 26 - r0 * 1.15 - 8;   /* 箱子會輕輕彈，名牌不跟著彈 */
      if (LBF !== G.RN) { LBF = G.RN; LB.length = 0; } for (let k = 0; k < 8 && LB.some(q => Math.abs(q[0] - l.x) * Z < (q[2] + tw) / 2 + 4 && Math.abs(q[1] - ly) * Z < 22); k++) ly -= 22 / Z; LB.push([l.x, ly, tw]);   /* 掉落名牌：同一處的往上疊開，不重疊 */
      G.SC.over(l, ly, () => { ctx.fillStyle = 'rgba(12,8,10,.75)'; G.rr(-tw / 2, -10, tw, 20, 10); ctx.fill();
      ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 0, 1); }); }
    return true; };
  /* 開箱：打開的箱子往上淡出（畫在地面層之上） */
  (function hookDraw() { if (!G.drawLoot) return G.WAIT(hookDraw, 50); const dl0 = G.drawLoot; G.drawLoot = function (Z) { const r = dl0.apply(this, arguments); const U = need();
      for (let i = OPEN.length - 1; i >= 0; i--) { const o = OPEN[i]; o.t++; if (o.t > 22 || !U) { OPEN.splice(i, 1); continue; } const q = o.t / 22;
        glow(o.x, o.y - 10 - q * 14, HH() * S(o.y) * 0.4 * (1 + q * 0.5), o.col, 1 - q, false); chest(U, o.tier, 'open', o.x, o.y - q * 14, 1 - q); }
      return r; }; })();
  /* ---------- 選單 › 裝備 › 素材 ---------- */
  /* ---------- r3.748.0：素材總表——所有素材／貨幣／禮物／重要道具登記在這裡；素材頁、測試頁都從這裡讀 ----------
   * 每項：id、n 名稱、cat 分類、ic 圖示（ui 圖集／x3 圖集／ic2 名／'ic2x:檔名'＝a/ic2/檔名.webp）、fb 缺圖時的替代圖、get() 數量、add(n)、use 用途、src 哪裡取得。
   * 存檔欄位不動（各系統原本存哪就存哪），這裡只是統一讀寫。 */
  const CATS = ['打造素材', '通用材料', '難度素材', '勾玉材料', '外傳兌換', '篇章素材', '妖怪村禮物', '重要道具'];
  const REG = [], reg = o => { if (!REG.some(q => q.id === o.id)) REG.push(o); };
  const RD = () => R.d(), MG = () => (G.MAGA && G.MAGA.data ? G.MAGA.data() : null), YF = () => G.YAFF;
  { const MI = { iron: 'item_material_tamahagane', bone: 'item_material_ceramic', cloth: 'item_material_fiber', jade: 'item_key_jade_light', ember: 'item_material_ember' };
    for (const k of Object.keys(R.MATS)) reg({ id: k, n: R.MATS[k].n, c: R.MATS[k].c, cat: '打造素材', ic: MI[k], get: () => RD().mats[k] || 0, add: n => { RD().mats[k] = (RD().mats[k] || 0) + n; },
      use: '強化、打造、升級鍛冶舖', src: k === 'ember' ? '野外寶箱' : '野外的妖怪、寶箱' });
    reg({ id: 'yg', n: '妖玉', c: '#9fe0ef', cat: '通用材料', ic: 'item_key_jade_water', get: () => RD().yg || 0, add: n => { RD().yg = (RD().yg || 0) + n; }, use: '妖玉交換所、重鑄詞條、商店立即換貨', src: '世界事件、合戰、兇獸懸賞' });
    reg({ id: 'stone', n: '精煉石', c: '#cfd8e0', cat: '通用材料', ic: 'item_material_radiance', get: () => (RD().fm && RD().fm.stone) || 0, add: n => { const d = RD(); d.fm = d.fm || {}; d.fm.stone = (d.fm.stone || 0) + n; }, use: '強化 +11 以上', src: '分解精品以上的裝備、鍛冶舖購買' });
    const DI = { reisa: ['強化 +21 以上、高階勾玉', '普通以上難度的頭目'], yosho: ['強化 +21 以上、高階勾玉', '困難以上難度的頭目'], shura: ['強化 +21 以上、高階勾玉', '修羅以上難度的頭目'], mugen: ['強化 +21 以上、高階勾玉', '無間難度的頭目'] };
    for (const k of Object.keys(DM)) reg({ id: k, n: DM[k][0], c: DM[k][2], cat: '難度素材', ic: DM[k][1], get: () => dm()[k] || 0, add: n => { dm()[k] = (dm()[k] || 0) + n; }, use: DI[k][0], src: DI[k][1] });
    const GI = { whet: ['玉砥石', 'item_gem_whetstone'], marrow: ['玉髓', 'item_gem_marrow'], fuse: ['合玉符', 'item_gem_fuse_charm'], wash: ['洗玉水', 'item_gem_wash'], guard: ['護玉符', 'item_gem_guard_charm'], incense: ['純化香', 'item_gem_purify_incense'], seal: ['轉銘印', 'item_gem_transfer_seal'] };
    reg({ id: 'dust', n: '玉屑', c: '#bfe8cf', cat: '勾玉材料', ic: 'ic2x:item_gem_dust', fb: 'item_gem_marrow', get: () => { const m = MG(); return m ? m.dust || 0 : 0; }, add: n => { const m = MG(); if (m) { m.on = 1; m.dust = (m.dust || 0) + n; } }, use: '勾玉淬鍊、升品、合成、刻印', src: '分解勾玉、砂狐鑑定' });
    GI.awl = ['穿玉錐', 'item_awl_gem'];
    for (const k in GI) reg({ id: 'g_' + k, n: GI[k][0], c: '#cfe7d8', cat: '勾玉材料', ic: GI[k][1], get: () => { const m = MG(); return m ? (m.it[k] || 0) : 0; }, add: n => { const m = MG(); if (m) { m.on = 1; m.it[k] = (m.it[k] || 0) + n; } }, use: '勾玉精煉', src: '砂狐製作' });
    reg({ id: 'vpk', n: '獵魔徽章', c: '#e0b0b0', cat: '外傳兌換', ic: 'icon_cur_hunter_badge', get: () => RD().vpk || 0, add: n => { RD().vpk = (RD().vpk || 0) + n; }, use: '吸血鬼外傳：亞瑟兌換', src: '吸血鬼外傳的任務與頭目' });
    reg({ id: 'olk', n: '神諭石', c: '#cfe0ff', cat: '外傳兌換', ic: 'icon_cur_oracle_stone', get: () => RD().olk || 0, add: n => { RD().olk = (RD().olk || 0) + n; }, use: '希臘外傳：雅典娜兌換', src: '希臘外傳的任務與頭目' });
    reg({ id: 'eiyu', n: '英靈之證', c: '#f0d08a', cat: '外傳兌換', ic: 'ic2x:icon_cur_eiyu', fb: 'item_accessory_yata', get: () => RD().eiyu || 0, add: n => { const d = RD(); d.eiyu = (d.eiyu || 0) + n; d.eiyuTot = (d.eiyuTot || 0) + n; }, use: '北歐外傳：芙蕾雅的商店', src: '北歐外傳的任務與頭目' });
    const DRM = k => { const d = RD(); return d.drm || (d.drm = { scale: 0, cry: 0, wick: 0 }); };
    reg({ id: 'dr_scale', n: '磐鱗片', c: '#d8c8a0', cat: '篇章素材', ic: 'ic2x:ic_iwa_scale', fb: 'item_material_mythic_core', get: () => DRM().scale || 0, add: n => { DRM().scale += n; }, use: '淵音：強化光劍陣、再鍛磐守の龍鎧', src: '龍身上的腐化妖怪' });
    reg({ id: 'dr_cry', n: '腐化結晶', c: '#c095f0', cat: '篇章素材', ic: 'ic2x:ic_corrupt_crystal', fb: 'mat_yoshou', get: () => DRM().cry || 0, add: n => { DRM().cry += n; }, use: '淵音：再鍛磐守の龍鎧', src: '腐化人形、結界守備' });
    reg({ id: 'dr_wick', n: '百鬼燈芯', c: '#bfe4ff', cat: '篇章素材', ic: 'ic2x:ic_hyakki_wick', fb: 'item_accessory_lantern', get: () => DRM().wick || 0, add: n => { DRM().wick += n; }, use: '滑瓢：換八岐飾品、宵鳴', src: '百鬼夜行、結界守備' });
    const GF = { '鎌鼬長兄': 'onigiri', '河童大將': 'cucumber', '九尾': 'aburaage', '雷獸': 'thunder_candy', '須佐之男': 'izumo_sake', '長壁姬': 'washi', '酒吞童子': 'daiginjo', '綿津見': 'coral' };
    for (const who in GF) reg({ id: 'gift_' + GF[who], who, nf: () => { const Y = YF(); return ((Y && Y.GIFT && Y.GIFT[who]) || '禮物'); }, n: null, c: '#f0c8a0', cat: '妖怪村禮物', ic: 'ic2x:gift_' + GF[who], fb: 'ui_icon_material_bag',
      get: () => { const Y = YF(); return Y && Y.gifts ? Y.gifts()[who] || 0 : 0; }, add: n => { const Y = YF(); if (Y && Y.gifts) { const g = Y.gifts(); g[who] = (g[who] || 0) + n; } }, use: '送給' + who, src: who + '出現的章節、天狗長者' }); }
  const nameOf = q => q.n || (q.nf ? q.nf() : q.id);
  /* 圖示：x3 圖集（G.ICO）→ ui 圖集／ic2（G.drawIcon）→ a/ic2/ 新圖（ic2x:）→ 替代圖 */
  const IX = {}; const ixImg = n => { let o = IX[n]; if (!o) { o = IX[n] = { im: new Image(), bad: 0 }; o.im.onerror = () => { o.bad = 1; }; o.im.src = 'a/ic2/' + n + '.webp?v=' + G.VER; } return o.bad ? false : (o.im.complete && o.im.naturalWidth ? o.im : null); };
  function drawIc(ic, cx, cy, sz, a, fb) { if (!ic) return false;
    if (ic.startsWith('ic2x:')) { const im = ixImg(ic.slice(5)); if (im) { const a0 = ctx.globalAlpha; if (a !== undefined) ctx.globalAlpha = a0 * a; ctx.drawImage(im, cx - sz / 2, cy - sz / 2, sz, sz); ctx.globalAlpha = a0; return true; } return fb ? drawIc(fb, cx, cy, sz, a) : false; }
    if (G.ICO && G.ICO.has && G.ICO.has(ic)) return G.ICO.drawC(ic, cx, cy, sz, a);
    return !!G.drawIcon(ic, cx - sz / 2, cy - sz / 2, sz, a) || (fb ? drawIc(fb, cx, cy, sz, a) : false); }
  const MATREG = { CATS, REG, reg, nameOf, drawIc, of: cat => REG.filter(q => q.cat === cat), add: (q, n) => { q.add(n); G.SAVE.markDirty(); } };
  G.ECON = { DM, dm, have, name, dmOk, dmPay, dmTxt, enDM, gemDM, MATREG };
}));
