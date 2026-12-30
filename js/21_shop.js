/* ==========================================================================
 * 神諭之地 重製版 — 21_shop.js
 * 版本    : r3.868.0  (2026-12-30)　晚上：真的燈光與影子、招式照亮四周；休息切換白天晚上、店家打烊、三個夜攤；立體模型感預設開啟
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.798.0  (2026-12-18)　雜貨舖依等級多賣：經驗香、修行之書、武運符、熟練砥石、護身符、職業經驗符、靈紋石
 * 舊版    : r3.794.0  (2026-12-17)　珍品鋪一般貨架只到精品
 * 舊版    : r3.636.0  (2026-12-10)　增益改分來源計時、總和生效（上限 100）；燃燒 0.35／層、冰霜每層緩速 15%、感電受雷傷 +15%、流血每秒 0.36；頭目破韌改破防（硬直 0.5 秒、4 秒防禦歸零＋受傷 +30%）；刪追蹤會心
 * 變更    : r3.19.3 藥快捷鍵改圓形（放在「閃」左邊）。
 * 變更    : r3.19.0 賣出頁改用 58_forge 的品質晶片＋確認列（sellBar）。
 * 變更    : r3.18.0 鍛冶舖／雜貨舖加分頁（58_forge：強化／勾玉／打造／升級）；賣出頁依品質一鍵賣出；背包上限看雜貨舖等級。
 * 變更    : r3.5.0 行商（事件 NPC：精品～稀品＋便宜素材）、妖玉交換（傳說／稀品套裝，用妖玉買）；茶食效果換地圖不消失（記實際時間）。
 * 變更    : r3.4.0 新增。商店：藥舖／茶食攤／鍛冶舖／雜貨舖／珍品，用錢買賣；HUD 右上「藥」快捷鍵。
 * 說明    : ・商店 id＝<種類>_<地點>（例 med_city）。貨架每天（本機日期）或劇情進度改變時換新，存在 rpg.shop[id]。
 *           ・藥舖：止血草藥（回 30% 生命）、回春丹（回 70%）、醒氣丸（氣 +40）→ 放進 rpg.cons，每種最多 20。
 *           ・茶食攤：當場吃，10 分鐘效果（G.BUFF：攻擊 +8%／冷卻 −8%／會心 +6%）。
 *           ・鍛冶舖：6 件良品～稀品裝備；珍品：3 件稀品以上（偶有傳說），價格較高。
 *           ・雜貨舖：打造素材 5 個一組、背包擴充（+10 格，最多 120）。
 *           ・賣出：背包裝備，價格＝分解價。
 *           ・畫面借用選單框架（M.ui），開商店＝M.shop 有值時改畫商店頁。買賣當下才 markDirty。
 * 依賴    : 07_rpg（G.RPG）、08_menu／17_menu2（G.MENU）、15_skill（G.BUFF）、19_ui8（G.drawIcon）、20_npc（G.AMB.P）。
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx, C = G.C, M = G.MENU, R = () => G.RPG, rd = () => G.RPG.d(), fs = () => G.FS();
  const P = () => (G.AMB ? G.AMB.P() : 1);
  const medK = () => 1 + 0.1 * ((G.FORGE && G.FORGE.shopLv ? G.FORGE.shopLv('med') : 1) - 1);   /* r3.507.1：說明跟著藥舖等級 */
  const MED = [{ k: 'herb', n: '止血草藥', get d() { return '回復 ' + Math.round(30 * medK()) + '% 生命'; }, p: () => 18 + 6 * P(), ic: 'item_consumable_patch' },
    { k: 'herb2', n: '回春丹', get d() { return '回復 ' + Math.round(70 * medK()) + '% 生命'; }, p: () => 55 + 16 * P(), ic: 'item_consumable_clearbreath' },
    { k: 'qi', n: '醒氣丸', d: '立刻回復「氣」40', p: () => 45 + 10 * P(), ic: 'item_consumable_guarddust' }];
  const FOOD = [{ k: 'dango', n: '三色糰子', d: '10 分鐘內 攻擊 +8%', p: () => 26 + 7 * P(), b: ['atk', 8], ic: 'item_consumable_roadmeal' },
    { k: 'matcha', n: '熱抹茶', d: '10 分鐘內 冷卻時間 −8%', p: () => 26 + 7 * P(), b: ['cdr', 8], ic: 'item_consumable_lampoil' },
    { k: 'onigiri', n: '梅子飯糰', d: '10 分鐘內 會心率 +6%', p: () => 26 + 7 * P(), b: ['crit', 6], ic: 'item_consumable_anchorincense' }];
  const MATK = ['iron', 'bone', 'cloth', 'jade', 'ember'], MATIC = { iron: 'item_material_tamahagane', bone: 'item_material_hide', cloth: 'item_material_fiber', jade: 'item_material_radiance', ember: 'item_material_ember' };
  const BUFT = 36000;
  const S = G.SHOP = { cur: null, npc: null, tab: 0, sel: 0,
    type: id => id.split('_')[0],
    cons() { const d = rd(); return d.cons || (d.cons = { herb: 0, herb2: 0 }); },
    open(id, npc) { if (G.NIGHT && G.NIGHT.closed(id)) return G.NIGHT.shut(npc);   /* 晚上打烊 */
      S.cur = id; S.npc = npc; S.tab = 0; S.sel = 0; S.pop = 0; M.shop = id; M.scroll.shopL = 0; M.show(); },
    /* 貨架：每天／進度改變才重抽（種子亂數，同一天同一家同樣的貨） */
    stock(id) { const d = rd(), day = new Date().toDateString(), p = P(); d.shop = d.shop || {}; let s = d.shop[id];
      const ty = S.type(id); if (!['smith', 'curio', 'peddler', 'yg'].includes(ty)) return null;
      if (!s || s.day !== day || s.P !== p) { s = d.shop[id] = { day, P: p, items: gen(id, ty, day) }; G.SAVE.markDirty(); }
      return s; }
  };
  function gen(id, ty, day) {
    let h = 2166136261; for (const ch of id + day) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
    const mr = Math.random, out = [], lv = rd().lv, n = { curio: 3, peddler: 3, yg: 4 }[ty] || 6, Q = { smith: [2, 2], curio: [2, 2], peddler: [2, 2], yg: [3, 4] }[ty]   /* r3.794.0：珍品鋪一般貨架也只到精品（稀品以上改由 101 的限量高價貨架） */   /* r3.145.0：鍛冶舖／行商只賣精品（藍）；珍品鋪、妖市照舊 */, SETK = Object.keys(R().SETS);
    Math.random = rnd;
    try { for (let i = 0; i < n; i++) { let it = null;
        const want = ty === 'yg' ? (i < 2 ? 4 : 3) : 0;
        for (let k = 0; k < 400; k++) { it = R().roll(lv + (ty === 'yg' ? 3 : 0), ty === 'yg' ? SETK[Math.floor(Math.random() * SETK.length)] : null); if (want ? it.q === want : it.q >= Q[0] && it.q <= Q[1]) break; }
        if (it.q > Q[1]) it.q = Q[1]; if (ty === 'yg' && it.q >= 3 && !it.set) it.set = SETK[Math.floor(Math.random() * SETK.length)]; out.push(it); } }
    finally { Math.random = mr; }
    return out;
  }
  const QPM = [1, 1, 1.2, 1.6, 3, 10];   /* r3.309.0：依品質拉開價差（傳說 ×3、神話 ×10），名物再 ×2；店家基本倍率 鍛冶／雜貨 6→9、行商 7→10 */
  const price = (it, ty) => ty === 'yg' ? (it.q >= 4 ? 30 : 10) : Math.max(1, Math.round(R().value(it) * (ty === 'curio' ? 10 : ty === 'peddler' ? 10 : 9) * (QPM[it.q] || 1) * (it.uq ? 20 : 1) * (S.disc ? S.disc(ty) : 1)));   // r3.108.1：殺價後取整數   // r3.61.0：名物 3 倍價　r3.63.0：行商殺價
  const CUR = ty => (S.XS && S.XS[ty] && S.XS[ty].cur) || (ty === 'yg' ? '妖玉' : '錢');
  /* r3.484.0：外傳兌換店（S.XS[ty]＝{ cur, rows(pay) }，289）：幣別名稱→存檔欄位；只有「購買」頁 */
  const XK = { '妖玉': 'yg', '英靈之證': 'eiyu', '神諭石': 'olk', '獵魔徽章': 'vpk' }, XM = { '鐵砂': 'iron', '妖骨': 'bone', '靈布': 'cloth', '勾玉原石': 'jade', '鬼火炭': 'ember' },   /* 妖怪雜貨：素材直接當錢用 */
    haveOf = cur => XM[cur] ? (rd().mats[XM[cur]] || 0) : (rd()[XK[cur] || 'gold'] || 0), buyOnly = ty => ty === 'tea' || ty === 'yg' || !!(S.XS && S.XS[ty]);
  function pay(g, cur) { const d0 = rd(), d = XM[cur] ? d0.mats : d0, k = XM[cur] || XK[cur] || 'gold'; if ((d[k] || 0) < g) { G.UI.toast(cur + '不夠（需要 ' + g + '）'); return false; } d[k] -= g; G.SAVE.markDirty(); return true; }
  /* ---------- 使用藥品 ---------- */
  S.quick = function () { const c = S.cons(), H = G.H; if (H.hp >= H.hpMax) { G.UI.toast('生命是滿的'); return; }
    if (S.qcd > 0) return; const big = c.herb2 > 0 && (H.hp < H.hpMax * 0.35 || !c.herb), k = big ? 'herb2' : c.herb > 0 ? 'herb' : null;
    if (!k) { G.UI.toast('沒有藥了'); return; }
    c[k]--; const v = Math.round(H.hpMax * (big ? 0.7 : 0.3)); H.hp = Math.min(H.hpMax, H.hp + v); S.qcd = S.QCD; G.SAVE.markDirty();
    G.NUMS && G.NUMS.push({ x: H.x, y: H.y - G.HERO_H, v: '+' + v, t: 0 }); G.AU && G.AU.sfx && G.AU.sfx('ui'); };
  S.qcd = 0; S.QCD = 300;
  S.hud = function (b) { if (S.qcd > 0) S.qcd--; const c = S.cons(), n = (c.herb || 0) + (c.herb2 || 0);
    if (b.r) { ctx.fillStyle = 'rgba(18,12,14,.55)'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.283); ctx.fill(); ctx.strokeStyle = n ? 'rgba(143,211,143,.85)' : 'rgba(227,194,122,.45)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 3, 0, 6.283); ctx.stroke();   // r3.19.3：圓形藥鍵
      const okI = G.drawIcon && G.drawIcon('item_consumable_patch', b.x - b.r + 6, b.y - b.r + 5, (b.r - 6) * 2, n ? 1 : 0.4); if (!okI) G.txt('藥', b.x, b.y - 2, 14, n ? C.ink : C.dim, 'center', G.FONT_S, 900);
      if (S.qcd > 0) { ctx.fillStyle = 'rgba(8,5,8,.62)'; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.arc(b.x, b.y, b.r - 3, -1.5708, -1.5708 + 6.283 * S.qcd / S.QCD); ctx.fill(); }
      ctx.fillStyle = 'rgba(10,7,9,.82)'; G.rr(b.x + b.r * 0.3, b.y - b.r - 4, 26, 14, 6); ctx.fill(); G.txt('×' + n, b.x + b.r * 0.3 + 13, b.y - b.r + 3, 9, n ? C.gold : C.dim, 'center', G.FONT, 700); return; }
    ctx.fillStyle = 'rgba(12,8,10,.72)'; G.rr(b.x, b.y, b.w, b.h, b.h / 2); ctx.fill(); ctx.strokeStyle = n ? 'rgba(143,211,143,.7)' : 'rgba(227,194,122,.3)'; ctx.lineWidth = 1; G.rr(b.x + .5, b.y + .5, b.w - 1, b.h - 1, b.h / 2); ctx.stroke();
    const okI = G.drawIcon && G.drawIcon('item_consumable_patch', b.x + 4, b.y + 3, b.h - 6, n ? 1 : 0.4);
    G.txt((okI ? '' : '藥') + '×' + n, b.x + b.w / 2 + (okI ? 9 : 0), b.y + b.h / 2 + 1, 11, n ? C.ink : C.dim, 'center', G.FONT, 700);
    if (S.qcd > 0) { ctx.fillStyle = 'rgba(8,5,8,.55)'; G.rr(b.x, b.y, b.w * S.qcd / S.QCD, b.h, b.h / 2); ctx.fill(); } };
  /* ---------- 商店頁 ---------- */
  /* 茶食效果：換地圖會清 BUFF → 依實際剩餘時間補回 */
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { en0(id); const f = rd().food; if (!f) return; const t = Date.now();
    for (const k in f) { const [st, v, until] = f[k]; if (until > t) G.BUFF.add(st, v, Math.round((until - t) * 60 / 1000)); else delete f[k]; } };
  const close0 = M.close.bind(M); M.close = function () { M.shop = null; S.cur = null; close0(); };
  const draw0 = M.draw;
  const WS = { smith: '工坊', curio: '研究' };
  /* r3.827.0：店舖頁改水墨（440_ink_shop）：這裡只留資料與買賣，畫面、分頁、工坊／研究的功能選單都在 440 */
  S.ui = { WS, list, CUR, haveOf, buyOnly };
  M.draw = function () { if (!M.shop) return draw0(); G.INKP.frame(G.INKP.shop); };


  const medRows = mul => { const d = rd(), c = S.cons(); return MED.map(m => { const p = Math.round(m.p() * mul); return { n: m.n, d: m.d, ic: m.ic, p, have: m.k === 'qi' ? undefined : c[m.k] || 0, max: 20, multi: m.k !== 'qi', sub: m.k === 'qi' ? '立即服用' : '持有 ' + (c[m.k] || 0),
      buy: (k = 1) => { if (m.k === 'qi') { if (!pay(p)) return; d.qi = Math.min(100, (d.qi || 0) + 40); G.UI.toast('「氣」+40'); return; }
        k = Math.min(k, 20 - (c[m.k] || 0)); if (k <= 0) { G.UI.toast('最多帶 20 個'); return; } if (!pay(p * k)) return; c[m.k] = (c[m.k] || 0) + k; G.UI.toast('買了 ' + m.n + ' ×' + k); } }; }); };
  /* ---------- r3.868.0　晚上的三個攤子（跟白天的店同一套畫面） ----------
     限量的貨記在 rpg.nst＝{ at 進貨時間, n: { 貨: 已買幾份 }, it: [套裝稀品, 傳說], two: [兩種道具] }；6 小時補一次，反覆休息不會提早換 */
  const NSIX = 6 * 3600 * 1000, NTWO = { g_omamori: 1500, g_buun: 900, g_whet: 900, g_incense: 600, jx_charm: 2500 };
  function nst() { const d = rd(); let s = d.nst; if (!s || Date.now() - s.at > NSIX || Date.now() < s.at) { const r = G.SHOP2.rollGear, K = Object.keys(NTWO), two = []; while (two.length < 2) { const k = K[Math.floor(Math.random() * K.length)]; if (!two.includes(k)) two.push(k); }
      s = d.nst = { at: Date.now(), n: {}, it: [r(3, d.lv + 2, { set: 1 }), Math.random() < 0.3 ? r(4, d.lv + 2) : null], two }; G.SAVE.markDirty(); } return s; }
  const lim = (s, k, max) => Math.max(0, max - (s.n[k] || 0)), used = (s, k, n) => { s.n[k] = (s.n[k] || 0) + n; G.SAVE.markDirty(); };
  const gems = n => { const M = G.MAGA; if (!M || !M.rollGem || !M.data) return; const m = M.data(); for (let i = 0; i < n; i++) m.un.push(M.rollGem(Math.max(1, rd().lv))); G.SAVE.markDirty(); };
  /* 一列限量貨：k 記帳用的名字、max 幾份；賣完就掛「售完」 */
  const limRow = (s, k, max, o) => { const left = lim(s, k, max); return Object.assign(o, { sold: left <= 0, lim: left, multi: max > 1 && left > 0, buy: (n = 1) => { n = Math.min(n, lim(s, k, max)); if (n <= 0 || !pay(o.p * n, o.cur)) return; used(s, k, n); o.get(n); } }); };
  const IT0 = id => (G.ITEMS && G.ITEMS.IT[id]) || {}, give = (id, k) => n => { G.ITEMS.add(id, n * (k || 1)); G.UI.toast('得到' + IT0(id).n + ' ×' + n * (k || 1)); };
  S.XS = Object.assign(S.XS || {}, {
    nsuna: { cur: '錢', day: 1, rows() { const s = nst(), d = rd(), q = 0.6 + 0.1 * P(); return medRows(1.2).concat(s.it.map((it, i) => { if (!it) return null; const p = Math.round(price(it, 'curio') * 0.9), sold = lim(s, 'it' + i, 1) <= 0; return { it, n: R().name(it), c: R().QUAL[it.q].c, sub: R().QUAL[it.q].n + '・' + R().SLOTN[R().TPL[it.t].slot] + '・Lv ' + it.lv, p, sold,
          buy: () => { if (sold) return; if (d.bag.length >= d.bagMax) { G.UI.toast('背包已滿'); return; } if (!pay(p)) return; used(s, 'it' + i, 1); R().addItem(it); G.UI.toast('買到 ' + R().name(it)); } }; }).filter(Boolean),
        G.MAGA && G.MAGA.rollGem ? [limRow(s, 'gem', 2, { n: '未淨化勾玉 ×5', d: '白天拿去珍品屋，砂狐會鑑定', ic: 'item_material_radiance', p: 1500 + 200 * P(), get: n => { gems(5 * n); G.UI.toast('未淨化勾玉 +' + 5 * n); } })] : [],
        s.two.filter(id => IT0(id).n).map(id => limRow(s, id, 2, { n: IT0(id).n, d: IT0(id).d, ic: IT0(id).ic, p: Math.round(NTWO[id] * q / 10) * 10, get: give(id) }))); } },
    nfish: { cur: '錢', day: 1, rows: () => S.fishList(pay) },
    nyokai: { cur: '妖骨', day: 1, rows() { const s = nst(), d = rd(), ks = G.SAVE.data.kz || (G.SAVE.data.kz = { gk: 0, lv: {}, dl: {}, kamon: 0, sel: null, clr: {} }), free = o => Object.assign(o, { multi: true, buy: (n = 1) => { if (pay(o.p * n, o.cur)) o.get(n); } });
        return [limRow(s, 'yg', 5, { n: '妖玉', d: '換裝備、換貨都用得到', ic: 'item_key_jade_water', cur: '妖骨', p: 45, get: n => { d.yg = (d.yg || 0) + n; G.UI.toast('妖玉 +' + n); } }),
          G.MAGA && G.MAGA.rollGem ? limRow(s, 'gem2', 2, { n: '未淨化勾玉 ×3', d: '白天拿去珍品屋，砂狐會鑑定', ic: 'item_material_radiance', cur: '靈布', p: 40, get: n => { gems(3 * n); G.UI.toast('未淨化勾玉 +' + 3 * n); } }) : null,
          limRow(s, 'stone', 1, { n: '靈紋石', d: '找孫六重洗一條靈紋', ic: 'item_material_radiance', cur: '妖骨', p: 300, get: n => { ks.stone = (ks.stone || 0) + n; G.UI.toast('靈紋石 +' + n); } }),
          limRow(s, 'oma', 2, { n: IT0('g_omamori').n, d: IT0('g_omamori').d, ic: IT0('g_omamori').ic, cur: '靈布', p: 40, get: give('g_omamori') }),
          free({ n: IT0('g_buun').n, d: IT0('g_buun').d, ic: IT0('g_buun').ic, cur: '妖骨', p: 25, get: give('g_buun') }), free({ n: IT0('g_incense').n, d: IT0('g_incense').d, ic: IT0('g_incense').ic, cur: '靈布', p: 20, get: give('g_incense') }),
          free({ n: R().MATS.ember.n + ' ×5', d: '強化、打造', ic: MATIC.ember, cur: '鐵砂', p: 10, get: n => { d.mats.ember = (d.mats.ember || 0) + 5 * n; G.UI.toast(R().MATS.ember.n + ' +' + 5 * n); } })].filter(r => r && r.n); } } });
  function list(ty, id) { const d = rd();
    if (S.XS && S.XS[ty]) return S.XS[ty].rows(pay);   /* r3.484.0：外傳兌換店 */
    if (ty === 'med') return medRows(1);
    if (ty === 'tea' && S.teaList) return S.teaList(pay);   // r3.61.0：茶屋品項／效果（101_shop2）
    if (ty === 'tea') return FOOD.map(f => ({ n: f.n, d: f.d + '（當場吃，效果不疊加，重買會重新計時）', ic: f.ic, p: f.p(), sub: f.d,
      buy: () => { if (!pay(f.p())) return; G.BUFF.add(f.b[0], f.b[1], BUFT, 'tea:food'); (d.food = d.food || {})[f.k] = [f.b[0], f.b[1], Date.now() + BUFT * 1000 / 60]; G.UI.toast('吃了' + f.n + '：' + f.d); } }));
    if (ty === 'goods') { const R1 = R(), up = Math.round((d.bagMax - 60) / 10), GK = 2;   /* r3.506.0：雜貨舖售價 ×2 */
      return MATK.map(k => ({ n: R1.MATS[k].n + ' ×5', d: '強化、打造', ic: MATIC[k], c: R1.MATS[k].c, p: (6 + 2 * P()) * 5 * GK, have: d.mats[k] || 0, multi: true, sub: '持有 ' + (d.mats[k] || 0),
        buy: (n = 1) => { if (!pay((6 + 2 * P()) * 5 * GK * n)) return; d.mats[k] = (d.mats[k] || 0) + 5 * n; G.UI.toast(R1.MATS[k].n + ' +' + 5 * n); } }))
        .concat(d.bagMax < (G.FORGE ? G.FORGE.bagCap() : 120) ? [{ n: '背包擴充', d: '容量 +10 格，最多 ' + (G.FORGE ? G.FORGE.bagCap() : 120), ic: 'ui_icon_material_bag', p: 300 * GK * (up + 1), sub: '目前 ' + d.bagMax + ' 格',
          buy: () => { if (!pay(300 * GK * (up + 1))) return; d.bagMax += 10; G.UI.toast('背包擴充到 ' + d.bagMax + ' 格'); } }] : []).concat(goodsX(pay)); }
    const st = S.stock(id); if (!st) return [];
    const extra = ty === 'peddler' ? ['ember', 'jade'].map(k => ({ n: R().MATS[k].n + ' ×5', d: '特價', ic: MATIC[k], c: R().MATS[k].c, p: (3 + P()) * 5, sub: '持有 ' + (d.mats[k] || 0), multi: true,
      buy: (n = 1) => { if (!pay((3 + P()) * 5 * n)) return; d.mats[k] = (d.mats[k] || 0) + 5 * n; G.UI.toast(R().MATS[k].n + ' +' + 5 * n); } })) : [];
    return st.items.map((it, i) => it ? { it, n: R().name(it), c: R().QUAL[it.q].c, sub: R().QUAL[it.q].n + '・' + R().SLOTN[R().TPL[it.t].slot] + '・Lv ' + it.lv, p: price(it, ty),
      buy: () => { if (d.bag.length >= d.bagMax) { G.UI.toast('背包已滿'); return; } if (!pay(price(it, ty), CUR(ty))) return; st.items[i] = null; R().addItem(it); G.UI.toast('買到 ' + R().name(it)); } } : null).filter(Boolean).concat(extra).concat(S.xrows ? S.xrows(ty, id, pay) : []);   // r3.61.0：xrows＝珍品屋刷新／特殊道具
  }
  /* r3.798.0：雜貨舖依等級多賣消耗品（道具在 358_jxp 定義；靈紋石存在合戰資料 kz.stone） */
  const GX = [[2, 'g_incense', 600], [3, 'jx_book_s', 900], [4, 'g_buun', 900], [5, 'g_whet', 900], [6, 'g_omamori', 1500], [7, 'jx_charm', 2500], [8, 'jx_book_m', 3000], [9, 'stone', 18000], [10, 'jx_book_l', 9000]];
  function goodsX(pay) { const I = G.ITEMS, L = G.FORGE ? G.FORGE.shopLv('goods') : 1, mul = 0.6 + 0.1 * P(), inv = I ? I.inv() : {}, ks = G.SAVE.data.kz || (G.SAVE.data.kz = { gk: 0, lv: {}, dl: {}, kamon: 0, sel: null, clr: {} });
    return GX.map(([lv, id, base]) => { const it = id === 'stone' ? { n: '靈紋石', d: '找孫六重洗一條靈紋', ic: 'item_material_radiance' } : I && I.IT[id]; if (!it) return null; const open = L >= lv, p = id === 'stone' ? base : Math.round(base * mul / 10) * 10, have = id === 'stone' ? ks.stone || 0 : inv[id] || 0;
      return { n: it.n, d: open ? it.d : '雜貨舖 Lv' + lv + ' 開放', ic: it.ic, p, sub: open ? '持有 ' + have : '雜貨舖 Lv' + lv + ' 開放', multi: open && id !== 'stone', lock: !open,
        buy: (n = 1) => { if (!open) return G.UI.toast('雜貨舖升到 Lv' + lv + ' 才有'); if (id === 'stone') { if (!pay(p)) return; ks.stone = (ks.stone || 0) + 1; G.SAVE.markDirty(); return G.UI.toast('靈紋石 +1'); }
          n = Math.min(n, 99 - have); if (n <= 0) return G.UI.toast('最多帶 99 個'); if (!pay(p * n)) return; I.add(id, n); G.UI.toast('買了' + it.n + ' ×' + n); } }; }).filter(Boolean); }
})();
