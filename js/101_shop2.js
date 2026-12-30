/* ==========================================================================
 * 神諭之地 重製版 — 101_shop2.js
 * 版本    : r3.868.0  (2026-12-30)　晚上：真的燈光與影子、招式照亮四周；休息切換白天晚上、店家打烊、三個夜攤；立體模型感預設開啟
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.811.0  (2026-12-18)　終章：敵人/頭目打最近的；道具與茶食新圖示；修行頁與目前效果加圖示；通關後同行選單；服務型人物不自動開口；商店與路人分段台詞
 * 舊版    : r3.809.0  (2026-12-18)　茶屋20種茶食改用各自圖示 ic_tea_*
 * 舊版    : r3.798.0  (2026-12-18)　茶點新增 8 種（雙效果：櫻餅、玄米茶、御手洗糰子、焙茶、大福、梅昆布茶、金平糖、宇治金時）
 * 舊版    : r3.797.0  (2026-12-18)　靈紋石說明改成找孫六
 * 變更    : r3.61.0 新增。茶屋與珍品屋重做。
 *           ・茶屋 12 品：食物 8 種（攻擊／會心率／會心傷害／吸血／經驗／金錢＋寶物／移速／防禦）＋飲品 4 種（冷卻／減傷／攻速／回血）。
 *             食物、飲品各可同時吃一種（同類換新會取代）；效果 10 分鐘，換地圖不消失。
 *             茶屋等級：時間 +20%／級（原有）＋效果 +6%／級；Lv1 6 品、Lv3／5／7 各再開 2 品。
 *           ・珍品屋：貨架 6 格（傳說保底、套裝、帶靈紋、神話機率、名物機率），每 6 小時自動換貨；可花錢或妖玉立即刷新；
 *             另賣特殊道具：靈紋石（合戰靈紋重洗用）、名物鑑定書（店舖 Lv5 起：保證下次刷新出名物）。
 *           ・效能：貨架只在換貨時產生一次並存檔；茶食效果只在購買／進場時寫入 BUFF。
 * 存檔    : rpg.shop[curio_*] = { at, items, n }、rpg.food[kind] = [buffKey, 值, 到期時間]、rpg.uqTicket。
 * 依賴    : 21_shop（S.teaList／S.xrows／stock）、58_forge（shopLv）、07_rpg、100_meibutsu、93_kassen（靈紋石）。
 * ========================================================================== */
'use strict';
(function () {
  const S = G.SHOP, R = G.RPG, H = G.H; if (!S || !R) return;
  const rd = () => R.d(), lv = ty => (G.FORGE ? G.FORGE.shopLv(ty) : 1), P = () => (G.AMB ? G.AMB.P() : 1), BUFT = 36000;
  /* ---------- 1. 茶屋 ---------- */
  const TEA = [   /* r3.809.0：20 種茶食各自圖示 ic_tea_*（a/ic2） */
    { k: 'dango', c: 'food', n: '三色糰子', b: 'atk', v: 8, u: '攻擊 +{v}%', ic: 'ic_tea_dango', L: 1 },
    { k: 'onigiri', c: 'food', n: '梅子飯糰', b: 'crit', v: 6, u: '會心率 +{v}%', ic: 'ic_tea_onigiri', L: 1 },
    { k: 'matcha', c: 'drink', n: '熱抹茶', b: 'cdr', v: 8, u: '冷卻時間 −{v}%', ic: 'ic_tea_matcha', L: 1 },
    { k: 'mugicha', c: 'drink', n: '冰麥茶', b: 'dr', v: 8, u: '受到傷害 −{v}%', ic: 'ic_tea_mugicha', L: 1 },
    { k: 'taiyaki', c: 'food', n: '鯛魚燒', b: 'critD', v: 20, u: '會心傷害 +{v}%', ic: 'ic_tea_taiyaki', L: 1 },
    { k: 'kashiwa', c: 'food', n: '柏餅', b: 'exp', v: 15, u: '經驗 +{v}%', ic: 'ic_tea_kashiwa', L: 1 },
    { k: 'amazake', c: 'drink', n: '甘酒', b: 'aspd', v: 10, u: '攻速 +{v}%', ic: 'ic_tea_amazake', L: 3 },
    { k: 'kusamochi', c: 'food', n: '草餅', b: 'ls', v: 3, u: '吸血 +{v}%', ic: 'ic_tea_kusamochi', L: 3 },
    { k: 'kuzuyu', c: 'drink', n: '葛湯', b: 'regen', v: 2, u: '每 5 秒回復生命 {v}%', ic: 'ic_tea_kuzuyu', L: 5 },
    { k: 'kintsuba', c: 'food', n: '金鍔', b: 'gold', v: 25, u: '金錢 +{v}%、寶物發現 +{h}%', ic: 'ic_tea_kintsuba', L: 5 },
    { k: 'warabi', c: 'food', n: '蕨餅', b: 'mspd', v: 12, u: '移動速度 +{v}%', ic: 'ic_tea_warabi', L: 7 },
    { k: 'yokan', c: 'food', n: '栗羊羹', b: 'armorP', v: 10, u: '防禦 +{v}%', ic: 'ic_tea_yokan', L: 7 },
    /* r3.798.0：新增 8 種（兩種效果；b2／v2） */
    { k: 'sakuramochi', c: 'food', n: '櫻餅', b: 'atk', v: 5, b2: 'crit', v2: 3, u: '攻擊 +{v}%、會心率 +{v2}%', ic: 'ic_tea_sakuramochi', L: 2 },
    { k: 'genmaicha', c: 'drink', n: '玄米茶', b: 'exp', v: 8, b2: 'gold', v2: 8, u: '經驗 +{v}%、金錢 +{v2}%', ic: 'ic_tea_genmaicha', L: 2 },
    { k: 'mitarashi', c: 'food', n: '御手洗糰子', b: 'aspd', v: 6, b2: 'mspd', v2: 6, u: '攻速 +{v}%、移動速度 +{v2}%', ic: 'ic_tea_mitarashi', L: 4 },
    { k: 'hojicha', c: 'drink', n: '焙茶', b: 'dr', v: 5, b2: 'regen', v2: 1, u: '受到傷害 −{v}%、每 5 秒回復生命 {v2}%', ic: 'ic_tea_hojicha', L: 4 },
    { k: 'daifuku', c: 'food', n: '大福', b: 'armorP', v: 8, b2: 'dr', v2: 4, u: '防禦 +{v}%、受到傷害 −{v2}%', ic: 'ic_tea_daifuku', L: 6 },
    { k: 'umekobu', c: 'drink', n: '梅昆布茶', b: 'cdr', v: 6, b2: 'critD', v2: 10, u: '冷卻時間 −{v}%、會心傷害 +{v2}%', ic: 'ic_tea_umekobu', L: 6 },
    { k: 'konpeito', c: 'food', n: '金平糖', b: 'gold', v: 15, b2: 'exp', v2: 10, u: '金錢 +{v}%、經驗 +{v2}%', ic: 'ic_tea_konpeito', L: 8 },
    { k: 'ujikintoki', c: 'drink', n: '宇治金時', b: 'atk', v: 5, b2: 'cdr', v2: 5, b3: 'crit', v3: 5, b4: 'dr', v4: 5, u: '攻擊 +{v}%、冷卻 −{v2}%、會心率 +{v3}%、受到傷害 −{v4}%', ic: 'ic_tea_ujikintoki', L: 10 },
    /* r3.868.0：晚上的烤魚攤（nt＝只有夜攤賣）：吃法、背包、時間都跟茶食一樣，效果高一截 */
    { k: 'y_ayu', nt: 1, c: 'food', n: '鹽烤香魚', b: 'atk', v: 12, b2: 'crit', v2: 4, u: '攻擊 +{v}%、會心率 +{v2}%', ic: 'ic_yatai_fish', L: 1 },
    { k: 'y_saba', nt: 1, c: 'food', n: '味噌烤鯖魚', b: 'armorP', v: 12, b2: 'dr', v2: 6, u: '防禦 +{v}%、受到傷害 −{v2}%', ic: 'ic_yatai_fish', L: 1 },
    { k: 'y_ika', nt: 1, c: 'food', n: '醬烤魷魚', b: 'aspd', v: 10, b2: 'mspd', v2: 8, u: '攻速 +{v}%、移動速度 +{v2}%', ic: 'ic_yatai_fish', L: 1 },
    { k: 'y_unagi', nt: 1, c: 'food', n: '蒲燒鰻魚', b: 'ls', v: 4, b2: 'regen', v2: 2, u: '吸血 +{v}%、每 5 秒回復生命 {v2}%', ic: 'ic_yatai_fish', L: 1 },
    { k: 'y_hone', nt: 1, c: 'drink', n: '魚骨酒', b: 'cdr', v: 10, b2: 'critD', v2: 15, u: '冷卻時間 −{v}%、會心傷害 +{v2}%', ic: 'gift_daiginjo', L: 1 },
    { k: 'y_jiru', nt: 1, c: 'drink', n: '鬼族辣魚湯', b: 'atk', v: 7, b2: 'crit', v2: 5, b3: 'cdr', v3: 5, u: '攻擊 +{v}%、會心率 +{v2}%、冷卻時間 −{v3}%', ic: 'ic_tea_kuzuyu', L: 1 } ];
  const EX = f => [[f.b, f.v, ''], [f.b2, f.v2, '2'], [f.b3, f.v3, '3'], [f.b4, f.v4, '4']].filter(q => q[0]);   /* r3.798.0：多效果 */
  const effK = () => 1 + 0.06 * (lv('tea') - 1), val = f => Math.round(f.v * effK() * 10) / 10, vx = (f, v) => Math.round(v * effK() * 10) / 10, txt = f => f.u.replace('{v}', val(f)).replace('{h}', Math.round(val(f) * 0.6)).replace('{v2}', vx(f, f.v2 || 0)).replace('{v3}', vx(f, f.v3 || 0)).replace('{v4}', vx(f, f.v4 || 0));
  const mins = () => Math.round(10 * (1 + 0.2 * (lv('tea') - 1)));   /* 茶食攤等級：時間 +20%／級 */
  const price = f => Math.round((26 + 7 * P()) * (f.L >= 5 ? 1.6 : f.L >= 3 ? 1.3 : 1));
  function eat(f) { const d = rd(); d.food = d.food || {};
    for (const o of TEA) if (o.c === f.c && d.food[o.k]) { for (const [b, , sx] of EX(o)) G.BUFF.drop(b, 'tea:' + f.c + sx); delete d.food[o.k]; }   // 同類（食物／飲品）只留一種
    const v = val(f), T0 = Math.round(BUFT * (1 + 0.2 * (lv('tea') - 1))); for (const [b, v0, sx] of EX(f)) G.BUFF.add(b, sx ? vx(f, v0) : v, T0, 'tea:' + f.c + sx);   /* r3.507.1：從背包吃也吃得到茶食攤等級的時間加成 */ d.food[f.k] = [f.b, v, Date.now() + BUFT * 1000 / 60 * (1 + 0.2 * (lv('tea') - 1))]; G.SAVE.markDirty(); G.UI.toast('吃了' + f.n + '：' + txt(f)); }
  S.teaList = pay => { const L = lv('tea'), d = rd(); const cur = c => { const o = TEA.find(t => t.c === c && d.food && d.food[t.k] && d.food[t.k][2] > Date.now()); return o ? o.n : '無'; };
    return TEA.filter(f => !f.nt).map(f => { const open = L >= f.L, have = () => ((rd().itm || {})['tea_' + f.k] || 0); return { n: (f.c === 'food' ? '［食］' : '［飲］') + f.n, d: open ? txt(f) + '（' + mins() + ' 分鐘）' : '茶食攤 Lv' + f.L + ' 開放', ic: f.ic, p: price(f), sub: open ? txt(f) + '・持有 ' + have() : '茶食攤 Lv' + f.L + ' 開放', multi: open,
      buy: (n = 1) => { if (!open) return G.UI.toast('茶食攤升到 Lv' + f.L + ' 才有'); n = Math.min(n, 99 - have()); if (n <= 0) return G.UI.toast('最多帶 99 個'); if (!pay(price(f) * n)) return; if (G.ITEMS && G.ITEMS.add) { G.ITEMS.add('tea_' + f.k, n); G.UI.toast('買了' + f.n + ' ×' + n); } else eat(f); } }; }); };   /* r3.506.0：茶點放進背包，不再當場吃 */
  S.fishList = pay => TEA.filter(f => f.nt).map(f => { const p = Math.round((26 + 7 * P()) * 2.5), have = () => ((rd().itm || {})['tea_' + f.k] || 0); return { n: (f.c === 'food' ? '［食］' : '［飲］') + f.n, d: txt(f) + '（' + mins() + ' 分鐘）', ic: f.ic, p, sub: '持有 ' + have(), multi: true,
      buy: (n = 1) => { n = Math.min(n, 99 - have()); if (n <= 0) return G.UI.toast('最多帶 99 個'); if (!pay(p * n)) return; G.ITEMS.add('tea_' + f.k, n); G.UI.toast('買了' + f.n + ' ×' + n); } }; });
  /* 新增效果：經驗、金錢＋寶物、回血、防禦、移速（攻擊／會心／冷卻／減傷／攻速／吸血 由原本系統讀 BUFF） */
  const ge0 = R.gainExp.bind(R); R.gainExp = function (n) { const b = G.BUFF ? G.BUFF.get('exp') : 0; return ge0(b ? Math.round(n * (1 + b / 100)) : n); };
  const ok0 = R.onKill; R.onKill = function (e) { const b = G.BUFF ? G.BUFF.get('gold') : 0, Sx = R.S; if (!b || !Sx) return ok0.apply(this, arguments);
    Sx.gf = (Sx.gf || 0) + b; Sx.mf = (Sx.mf || 0) + b * 0.6; try { return ok0.apply(this, arguments); } finally { Sx.gf -= b; Sx.mf -= b * 0.6; } };
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { const a = G.BUFF ? G.BUFF.get('armorP') : 0; return hh0.call(this, a ? atk / (1 + a / 100) : atk, srcX); };
  if (G.GROW && G.GROW.spdBonus && !G.MEIBUTSU) { const sb0 = G.GROW.spdBonus; G.GROW.spdBonus = function () { return sb0.apply(this, arguments) + (G.BUFF ? G.BUFF.get('mspd') : 0); }; }
  let tk = 0; const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); if (++tk % 300 || G.mode !== 'play') return; const r = G.BUFF ? G.BUFF.get('regen') : 0; if (r && H.hp > 0 && H.hp < H.hpMax) { const v = Math.round(H.hpMax * r / 100); H.hp = Math.min(H.hpMax, H.hp + v); G.NUMS.push({ x: H.x, y: H.y - G.HERO_H - 10, v: '+' + v, heal: true, t: 0 }); } };
  /* ---------- 2. 珍品屋 ---------- */
  const SIX = 6 * 3600 * 1000;
  function roll(q, lvv, o) { o = o || {}; let it = null; const SETK = Object.keys(R.SETS);
    for (let k = 0; k < 400; k++) { it = R.roll(lvv, o.set ? SETK[Math.floor(Math.random() * SETK.length)] : null); if (it.q >= q) break; }
    if (it.q < q) it.q = q; if (it.q > 5) it.q = 5; if (o.set && !it.set) it.set = SETK[Math.floor(Math.random() * SETK.length)]; if (G.RUNE && G.RUNE.ensure) { delete it.rn; G.RUNE.ensure(it); } return it; }
  function genCurio() { const d = rd(), L = lv('curio'), lvv = d.lv + 2, out = [];
    /* r3.794.0：稀品以上改成少量：精品 2 件＋稀品（套裝）1 件；傳說只有店等級 3 以上、機率出現；神話更少 */
    out.push(roll(2, lvv)); out.push(roll(2, lvv));
    out.push(roll(3, lvv, { set: 1 }));
    if (L >= 3 && Math.random() < 0.25 + 0.05 * L) out.push(roll(Math.random() < 0.02 + 0.01 * L ? 5 : 4, lvv));
    const uq = d.uqTicket || Math.random() < 0.03 + 0.015 * L; if (d.uqTicket) d.uqTicket = 0;
    if (uq && G.MEIBUTSU) out.push(G.MEIBUTSU.make(G.MEIBUTSU.UK[Math.floor(Math.random() * G.MEIBUTSU.UK.length)], lvv));
    return out; }
  const st0 = S.stock.bind(S); S.stock = function (id) { if (S.type(id) !== 'curio') return st0(id); const d = rd(); d.shop = d.shop || {}; let s = d.shop[id];
    if (!s || !s.at || Date.now() - s.at > SIX) { s = d.shop[id] = { at: Date.now(), items: genCurio(), n: 0, _up: 1 }; G.SAVE.markDirty(); } return s; };
  function refresh(id, how, pay) { const d = rd(), s = S.stock(id), cost = how === 'yg' ? 5 : 9000 * (1 + (s.n || 0));
    if (!pay(cost, how === 'yg' ? '妖玉' : '錢')) return; d.shop[id] = { at: Date.now(), items: genCurio(), n: (s.n || 0) + 1, _up: 1 }; G.SAVE.markDirty(); G.UI.toast('珍品屋換了一批新貨'); }
  S.xrows = (ty, id, pay) => { if (ty !== 'curio') return []; const d = rd(), s = S.stock(id), left = Math.max(0, SIX - (Date.now() - s.at)), hh = Math.floor(left / 3600000), mm = Math.floor(left % 3600000 / 60000), L = lv('curio'), ks = G.SAVE.data.kz || (G.SAVE.data.kz = { gk: 0, lv: {}, dl: {}, kamon: 0, sel: null, clr: {} });
    const rows = [
      { n: '換貨（錢）', d: '每換一次更貴', ic: 'ui_icon_material_bag', p: 9000 * (1 + (s.n || 0)), sub: '自動換貨 ' + hh + ':' + String(mm).padStart(2, '0'), buy: () => refresh(id, 'gold', pay) },
      { n: '換貨（妖玉）', d: '價格固定', ic: 'ui_icon_material_bag', p: 5, cur: '妖玉', sub: '妖玉 ' + (d.yg || 0), buy: () => refresh(id, 'yg', pay) },
      { n: '靈紋石', d: '找孫六重洗一條靈紋', ic: 'item_material_radiance', p: 18000, sub: '持有 ' + (ks.stone || 0), buy: () => { if (!pay(18000)) return; ks.stone = (ks.stone || 0) + 1; G.SAVE.markDirty(); G.UI.toast('靈紋石 +1'); } } ];
    if (L >= 5) rows.push({ n: '名物鑑定書', d: '保證下一次換貨出現一件名物', ic: 'item_material_radiance', p: 30, cur: '妖玉', sub: d.uqTicket ? '已持有' : '', buy: () => { if (d.uqTicket) return G.UI.toast('已經有一張了'); if (!pay(30, '妖玉')) return; d.uqTicket = 1; G.SAVE.markDirty(); G.UI.toast('下次換貨必出名物'); } });
    return rows; };
  G.SHOP2 = { TEA, rollGear: roll, genCurio, eat, txt, mins, eatK: k => { const f = TEA.find(o => o.k === k); if (f) eat(f); return !!f; } };
})();
