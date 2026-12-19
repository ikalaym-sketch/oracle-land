/* ==========================================================================
 * 神諭之地 重製版 — 134_econ.js
 * Version : r3.814.0  (2026-12-20)　天下爭霸 F 期（情報、結局、經濟平衡、援兵、交涉、對話場景、城內生活）；UI 檢查工具與按鈕固定寬；終章頭目戰對話不再重播；守護之龍進圖位置；盟友移速／出手頻率、頭目菁英擊退震飛夥伴盟友；本體對話選項固定寬、掉落名牌不重疊；常駐人物對話範圍
 * 舊版    : r3.748.0  (2026-12-14)　素材總表：八類（打造／通用／難度／勾玉／外傳兌換／篇章／妖怪村禮物／重要道具）統一登記，素材頁與測試頁共用；缺圖先用替代圖；掉落名牌同一處往上疊開
 * 舊版    : r3.658.0  (2026-12-11)　第二～六批素材接入：兌換／貨幣／裝備技／外觀圖示、四區寶箱、調查點物件與重出版、外傳祈願臺、兩岸城祭典夜（攤位亮燈、河燈漂流、煙火）
 * 舊版    : r3.277.3  (2026-12-01)　素材格只放名字
 * 舊版    : r3.147.0  (2026-11-27)　r3.147.0：素材頁改版（三類卡片、數量 0 變暗、點卡片看用途與取得方式）
 * 舊版    : r3.145.0  (2026-11-27)　r3.145.0：掉落裝備只有稀品以上顯示名字
 * 變更    : r3.106.0 新增。平衡第 10 步（經濟）＋掉落物改圖。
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
 * ========================================================================== */
'use strict';
(function () {
  const R = G.RPG, H = G.H, SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y), ctx = G.ctx; if (!R) return;
  const gi = () => (G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1), rnd = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1));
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
  (function hookForge() { const F2 = G.FORGE2; if (!F2) return setTimeout(hookForge, 60); if (F2._dm) return; F2._dm = 1;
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
  (function hookBoss() { const B = G.BOSS; if (!B) return setTimeout(hookBoss, 60); if (B._econ) return; B._econ = 1; const oe0 = B.onEnd; B.onEnd = function (enc) { const r = oe0 && oe0.apply(this, arguments);
      try { const u = (enc.units || []).slice(-1)[0] || H, lv = (u && u.lv) || R.d().lv, x = u.x, y = u.y, g = gi(), hid = enc.tier === 3 || /^(h_|t_)/.test(enc.id || '');
        const each = Math.round(30 * (4.5 + lv * 2) * (1 + (R.S ? R.S.gf : 0) / 100) * (1 + 0.005 * pk()) * ((G.GDIFF && G.GDIFF.cur && G.GDIFF.cur().gold) || 1) / 6);
        for (let i = 0; i < 6; i++) G.LOOT.push({ x: x + rnd(-50, 50), y: y + rnd(-14, 14), t: -i * 3, kind: 'gold', v: each });
        if (g >= 1) dropDM(x, y, 'reisa', ri(2, 3)); if (g >= 2) dropDM(x, y, 'yosho', ri(1, 2)); if (g >= 3) dropDM(x, y, 'shura', 1); if (g >= 4) dropDM(x, y, 'mugen', hid ? 2 : 1); } catch (x) { console.warn('econ boss', x); }
      return r; }; })();
  /* ---------- 撿取：難度素材＋開箱演出 ---------- */
  const OPEN = [];
  (function hookLoot() { if (!G.lootStep) return setTimeout(hookLoot, 50); const ls0 = G.lootStep; G.lootStep = function () { if (!G.LOOT.length) return ls0.apply(this, arguments);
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
    if ((l.kind === 'item' && l.it.q >= 3) || l.kind === 'key' || l.kind === 'dm') { const lab =   /* r3.145.0：裝備只有稀品以上顯示名字（凡品～精品看寶箱顏色） */ l.kind === 'item' ? R.name(l.it) : l.kind === 'dm' ? DM[l.id][0] + ' ×' + l.n : l.name; ctx.font = `700 ${11 * G.FS()}px ${G.FONT}`; const tw = ctx.measureText(lab).width + 12; let ly = y - r0 * 1.15 - 8;
      if (LBF !== G.t) { LBF = G.t; LB.length = 0; } for (let k = 0; k < 8 && LB.some(q => Math.abs(q[0] - l.x) * Z < (q[2] + tw) / 2 + 4 && Math.abs(q[1] - ly) * Z < 22); k++) ly -= 22 / Z; LB.push([l.x, ly, tw]);   /* 掉落名牌：同一處的往上疊開，不重疊 */
      ctx.save(); ctx.translate(l.x, ly); ctx.scale(1 / Z, 1 / Z); ctx.fillStyle = 'rgba(12,8,10,.75)'; G.rr(-tw / 2, -10, tw, 20, 10); ctx.fill();
      ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lab, 0, 1); ctx.restore(); }
    return true; };
  /* 開箱：打開的箱子往上淡出（畫在地面層之上） */
  (function hookDraw() { if (!G.drawLoot) return setTimeout(hookDraw, 50); const dl0 = G.drawLoot; G.drawLoot = function (Z) { const r = dl0.apply(this, arguments); const U = need();
      for (let i = OPEN.length - 1; i >= 0; i--) { const o = OPEN[i]; o.t++; if (o.t > 22 || !U) { OPEN.splice(i, 1); continue; } const q = o.t / 22;
        glow(o.x, o.y - 10 - q * 14, HH() * S(o.y) * 0.4 * (1 + q * 0.5), o.col, 1 - q, false); chest(U, o.tier, 'open', o.x, o.y - q * 14, 1 - q); }
      return r; }; })();
  /* ---------- 選單 › 裝備 › 素材 ---------- */
  /* ---------- r3.748.0：素材總表——所有素材／貨幣／禮物／重要道具登記在這裡；素材頁、測試頁都從這裡讀 ----------
   * 每項：id、n 名稱、cat 分類、ic 圖示（ui 圖集／x3 圖集／ic2 名／'ic2x:檔名'＝a/ic2/檔名.webp）、fb 缺圖時的替代圖、get() 數量、add(n)、use 用途、src 哪裡取得。
   * 存檔欄位不動（各系統原本存哪就存哪），這裡只是統一讀寫。 */
  const CATS = ['打造素材', '通用材料', '難度素材', '勾玉材料', '外傳兌換', '篇章素材', '妖怪村禮物', '重要道具'];
  const REG = [], reg = o => { if (!REG.some(q => q.id === o.id)) REG.push(o); };
  const RD = () => R.d(), MG = () => (G.MAGA && G.MAGA.data ? G.MAGA.data() : null), YF = () => G.YAFF, num = v => Math.max(0, Math.floor(v || 0));
  { const MI = { iron: 'item_material_tamahagane', bone: 'item_material_ceramic', cloth: 'item_material_fiber', jade: 'item_key_jade_light', ember: 'item_material_ember' };
    for (const k of Object.keys(R.MATS)) reg({ id: k, n: R.MATS[k].n, c: R.MATS[k].c, cat: '打造素材', ic: MI[k], get: () => RD().mats[k] || 0, add: n => { RD().mats[k] = (RD().mats[k] || 0) + n; },
      use: '強化、打造、升級鍛冶鋪', src: k === 'ember' ? '野外寶箱' : '各章野外的妖怪（打倒時約一半機率掉素材）、寶箱' });
    reg({ id: 'yg', n: '妖玉', c: '#9fe0ef', cat: '通用材料', ic: 'item_key_jade_water', get: () => RD().yg || 0, add: n => { RD().yg = (RD().yg || 0) + n; }, use: '妖玉交換所、重鑄詞條、商店立即換貨', src: '世界事件、世界頭目、合戰' });
    reg({ id: 'stone', n: '精煉石', c: '#cfd8e0', cat: '通用材料', ic: 'item_material_radiance', get: () => (RD().fm && RD().fm.stone) || 0, add: n => { const d = RD(); d.fm = d.fm || {}; d.fm.stone = (d.fm.stone || 0) + n; }, use: '強化 +11 以上', src: '分解精品以上的裝備、鍛冶鋪購買' });
    const DI = { reisa: ['強化 +21 以上、高階勾玉', '普通以上難度的頭目'], yosho: ['強化 +21 以上、高階勾玉', '困難以上難度的頭目'], shura: ['強化 +21 以上、高階勾玉', '修羅以上難度的頭目'], mugen: ['強化 +21 以上、高階勾玉', '無間難度的頭目'] };
    for (const k of Object.keys(DM)) reg({ id: k, n: DM[k][0], c: DM[k][2], cat: '難度素材', ic: DM[k][1], get: () => dm()[k] || 0, add: n => { dm()[k] = (dm()[k] || 0) + n; }, use: DI[k][0], src: DI[k][1] });
    const GI = { whet: ['玉砥石', 'item_gem_whetstone'], marrow: ['玉髓', 'item_gem_marrow'], fuse: ['合玉符', 'item_gem_fuse_charm'], wash: ['洗玉水', 'item_gem_wash'], guard: ['護玉符', 'item_gem_guard_charm'], incense: ['純化香', 'item_gem_purify_incense'], seal: ['轉銘印', 'item_gem_transfer_seal'] };
    reg({ id: 'dust', n: '玉屑', c: '#bfe8cf', cat: '勾玉材料', ic: 'ic2x:item_gem_dust', fb: 'item_gem_marrow', get: () => { const m = MG(); return m ? m.dust || 0 : 0; }, add: n => { const m = MG(); if (m) { m.on = 1; m.dust = (m.dust || 0) + n; } }, use: '勾玉淬鍊、升品、合成、刻印', src: '分解勾玉、砂狐鑑定' });
    GI.awl = ['穿玉錐', 'item_awl_gem'];
    for (const k in GI) reg({ id: 'g_' + k, n: GI[k][0], c: '#cfe7d8', cat: '勾玉材料', ic: GI[k][1], get: () => { const m = MG(); return m ? (m.it[k] || 0) : 0; }, add: n => { const m = MG(); if (m) { m.on = 1; m.it[k] = (m.it[k] || 0) + n; } }, use: '勾玉精煉（玉匣）', src: '用玉屑、素材在玉匣製作' });
    reg({ id: 'vpk', n: '獵魔徽章', c: '#e0b0b0', cat: '外傳兌換', ic: 'icon_cur_hunter_badge', get: () => RD().vpk || 0, add: n => { RD().vpk = (RD().vpk || 0) + n; }, use: '吸血鬼外傳：亞瑟兌換', src: '吸血鬼外傳的任務與頭目' });
    reg({ id: 'olk', n: '神諭石', c: '#cfe0ff', cat: '外傳兌換', ic: 'icon_cur_oracle_stone', get: () => RD().olk || 0, add: n => { RD().olk = (RD().olk || 0) + n; }, use: '希臘外傳：雅典娜兌換', src: '希臘外傳的任務與頭目' });
    reg({ id: 'eiyu', n: '英靈之證', c: '#f0d08a', cat: '外傳兌換', ic: 'ic2x:icon_cur_eiyu', fb: 'item_accessory_yata', get: () => RD().eiyu || 0, add: n => { const d = RD(); d.eiyu = (d.eiyu || 0) + n; d.eiyuTot = (d.eiyuTot || 0) + n; }, use: '北歐外傳：芙蕾雅的商店', src: '北歐外傳的任務與頭目' });
    const DRM = k => { const d = RD(); return d.drm || (d.drm = { scale: 0, cry: 0, wick: 0 }); };
    reg({ id: 'dr_scale', n: '磐鱗片', c: '#d8c8a0', cat: '篇章素材', ic: 'ic2x:ic_iwa_scale', fb: 'item_material_mythic_core', get: () => DRM().scale || 0, add: n => { DRM().scale += n; }, use: '淵音：強化光劍陣、再鍛磐守の龍鎧', src: '龍身上的腐化妖怪' });
    reg({ id: 'dr_cry', n: '腐化結晶', c: '#c095f0', cat: '篇章素材', ic: 'ic2x:ic_corrupt_crystal', fb: 'mat_yoshou', get: () => DRM().cry || 0, add: n => { DRM().cry += n; }, use: '淵音：再鍛磐守の龍鎧', src: '腐化人形（守護之龍之後各地都會掉）、結界守備' });
    reg({ id: 'dr_wick', n: '百鬼燈芯', c: '#bfe4ff', cat: '篇章素材', ic: 'ic2x:ic_hyakki_wick', fb: 'item_accessory_lantern', get: () => DRM().wick || 0, add: n => { DRM().wick += n; }, use: '滑瓢：換八岐飾品、宵鳴', src: '百鬼夜行（各地借路的那一晚）、結界守備' });
    const GF = { '鎌鼬長兄': 'onigiri', '河童大將': 'cucumber', '九尾': 'aburaage', '雷獸': 'thunder_candy', '須佐之男': 'izumo_sake', '長壁姬': 'washi', '酒吞童子': 'daiginjo', '綿津見': 'coral' };
    for (const who in GF) reg({ id: 'gift_' + GF[who], who, nf: () => { const Y = YF(); return ((Y && Y.GIFT && Y.GIFT[who]) || '禮物'); }, n: null, c: '#f0c8a0', cat: '妖怪村禮物', ic: 'ic2x:gift_' + GF[who], fb: 'ui_icon_material_bag',
      get: () => { const Y = YF(); return Y && Y.gifts ? Y.gifts()[who] || 0 : 0; }, add: n => { const Y = YF(); if (Y && Y.gifts) { const g = Y.gifts(); g[who] = (g[who] || 0) + n; } }, use: '送給' + who + '（妖怪村，天狗長者）', src: who + '的章節地圖打怪掉落；天狗長者用素材換' });
    reg({ id: 'k_feather', n: '鎌鼬之羽', c: '#d8e8ee', cat: '重要道具', ic: 'ic2x:item_key_kama_feather', fb: 'item_material_gale', key: 1, get: () => (G.SAVE.data.flags.kamaFeather ? 1 : 0), add: () => { G.SAVE.data.flags.kamaFeather = 1; }, use: '鎌鼬的羽毛：空中多一段跳躍', src: '第 1 章「鎌鼬的巡山」' }); }
  const nameOf = q => q.n || (q.nf ? q.nf() : q.id);
  /* 圖示：x3 圖集（G.ICO）→ ui 圖集／ic2（G.drawIcon）→ a/ic2/ 新圖（ic2x:）→ 替代圖 */
  const IX = {}; const ixImg = n => { let o = IX[n]; if (!o) { o = IX[n] = { im: new Image(), bad: 0 }; o.im.onerror = () => { o.bad = 1; }; o.im.src = 'a/ic2/' + n + '.webp?v=' + G.VER; } return o.bad ? false : (o.im.complete && o.im.naturalWidth ? o.im : null); };
  function drawIc(ic, cx, cy, sz, a, fb) { if (!ic) return false;
    if (ic.startsWith('ic2x:')) { const im = ixImg(ic.slice(5)); if (im) { const a0 = ctx.globalAlpha; if (a !== undefined) ctx.globalAlpha = a0 * a; ctx.drawImage(im, cx - sz / 2, cy - sz / 2, sz, sz); ctx.globalAlpha = a0; return true; } return fb ? drawIc(fb, cx, cy, sz, a) : false; }
    if (G.ICO && G.ICO.has && G.ICO.has(ic)) return G.ICO.drawC(ic, cx, cy, sz, a);
    return !!G.drawIcon(ic, cx - sz / 2, cy - sz / 2, sz, a) || (fb ? drawIc(fb, cx, cy, sz, a) : false); }
  const MATREG = { CATS, REG, reg, nameOf, drawIc, of: cat => REG.filter(q => q.cat === cat), add: (q, n) => { q.add(n); G.SAVE.markDirty(); } };
  (function hookMenu() { const M = G.MENU; if (!M || !M.PAGE || !M.PAGE['素材']) return setTimeout(hookMenu, 80); const T = G.txt, C = G.C;
    /* r3.748.0：素材頁＝素材總表（八類卡片，數量 0 的變暗排後面；點卡片看用途與來源） */
    M.PAGE['素材'] = function (x, y, w, h) { const U = M.ui, lw = Math.round(w * 0.64), rx = x + lw + 10, rw = w - lw - 10;
      const cats = CATS.map(c => [c, MATREG.of(c).map(q => [q, q.get()])]).filter(c => c[1].length);
      for (const c of cats) c[1].sort((a, b) => (b[1] > 0) - (a[1] > 0));
      const all = [].concat(...cats.map(c => c[1])); if (!all.some(q => q[0].id === M.sel.mat)) M.sel.mat = all[0][0].id; const S1 = all.find(q => q[0].id === M.sel.mat);
      U.box(x, y, lw, h); const cols = lw >= 480 ? 3 : 2, cw = (lw - 24 - 8 * (cols - 1)) / cols, RH = 50;
      let tot = 0; for (const c of cats) tot += 26 + Math.ceil(c[1].length / cols) * (RH + 6) + 4;
      const off = U.scrollArea('mats', x, y + 4, lw, h - 8, tot + 8); U.clip(x, y + 4, lw, h - 8); let yy = y + 10 + off;
      for (const [cn, L] of cats) { T(cn, x + 14, yy + 10, 13, C.gold, 'left', G.FONT_S, 900); yy += 24;
        L.forEach(([q, n], i) => { const bx = x + 12 + (i % cols) * (cw + 8), by = yy + Math.floor(i / cols) * (RH + 6), on = q.id === M.sel.mat, z = n <= 0;
          if (by + RH < y || by > y + h) return;
          ctx.fillStyle = on ? 'rgba(120,80,30,.45)' : 'rgba(255,255,255,.045)'; G.rr(bx, by, cw, RH, 8); ctx.fill(); if (on) { ctx.strokeStyle = 'rgba(243,217,138,.8)'; ctx.lineWidth = 1.2; G.rr(bx + .5, by + .5, cw - 1, RH - 1, 8); ctx.stroke(); }
          const iw = drawIc(q.ic, bx + 22, by + RH / 2, 32, z ? 0.4 : 1, q.fb) ? 40 : 8, nm = nameOf(q);
          { const [t, s] = G.UIV2 && G.UIV2.fit ? G.UIV2.fit(nm, cw - iw - 14, 13, 900) : [nm, 13]; T(t, bx + 6 + iw, by + RH / 2 + 1, s, z ? C.dim : (q.c || C.ink), 'left', G.FONT_S, 900); }
          if (by + RH > y + 4 && by < y + h - 4) U.hit(bx, Math.max(by, y + 4), cw, RH, () => { M.sel.mat = q.id; }); });
        yy += Math.ceil(L.length / cols) * (RH + 6) + 4; }
      ctx.restore();
      U.box(rx, y, rw, h); if (!S1) return; const [q, n] = S1, nm = nameOf(q); let ty = y + 20;
      if (drawIc(q.ic, rx + rw / 2, ty + 26, 52, 1, q.fb)) ty += 60; T(nm, rx + rw / 2, ty, 16, q.c || C.gold, 'center', G.FONT_S, 900); ty += 22; T(q.key ? (n ? '已取得' : '未取得') : '持有 × ' + n, rx + rw / 2, ty, 12, C.ink, 'center', G.FONT, 700); ty += 26;
      ctx.font = `500 ${12 * G.FS()}px ${G.FONT}`; const para = (lab, t) => { T(lab, rx + 14, ty, 12, C.gold, 'left', G.FONT_S, 900); ty += 18; for (const l of G.wrap(t, rw - 28)) { T(l, rx + 14, ty, 12, C.ink, 'left', G.FONT, 500); ty += 18; } ty += 8; };
      if (q.use) para('用途', q.use); if (q.src) para('哪裡取得', q.src); }; })();
  G.ECON = { DM, dm, have, name, dmOk, dmPay, dmTxt, enDM, gemDM, MATREG };
})();
