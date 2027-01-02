/* ==========================================================================
 * 神諭之地 — 21_shop.js
 * 版本    : r3.896.0  (2027-01-03)　修練與天命重新規劃：基礎、進階、輔助、身法、天命各 10 項，舊點數退回，巔峰每級多 1 點技能點；進階頁也有圓圈；跳過鍵只在說話時出現；回到標題的確認畫面修正
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 商店：貨架、茶屋、珍品屋、軍功與外傳兌換
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            210　21_shop
 *           1000　101_shop2
 *           1880　203_kzgear
 *           2710　289_xshop
 * ========================================================================== */

/* ■ 21_shop
 * 說明    : 商店：藥舖／茶食攤／鍛冶舖／雜貨舖／珍品，用錢買賣；HUD 右上「藥」快捷鍵。
 * 說明    : ・商店 id＝<種類>_<地點>（例 med_city）。貨架每天（本機日期）或劇情進度改變時換新，存在 rpg.shop[id]。
 *           ・藥舖：止血草藥（回 30% 生命）、回春丹（回 70%）、醒氣丸（氣 +40）→ 放進 rpg.cons，每種最多 20。
 *           ・茶食攤：當場吃，10 分鐘效果（G.BUFF：攻擊 +8%／冷卻 −8%／會心 +6%）。
 *           ・鍛冶舖：6 件良品～稀品裝備；珍品：3 件稀品以上（偶有傳說），價格較高。
 *           ・雜貨舖：打造素材 5 個一組、背包擴充（+10 格，最多 120）。
 *           ・賣出：背包裝備，價格＝分解價。
 *           ・畫面借用選單框架（M.ui），開商店＝M.shop 有值時改畫商店頁。買賣當下才 markDirty。
 * 依賴    : 07_rpg（G.RPG）、08_menu／17_menu2（G.MENU）、15_skill（G.BUFF）、19_ui8（G.drawIcon）、20_npc（G.AMB.P）。
 */
G.MOD(210, '21_shop', (function () {
  'use strict';
  const ctx = G.ctx, C = G.C, M = G.MENU, R = () => G.RPG, rd = G.FN.rpg;
  const P = G.FN.ambient;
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
    const GW = G.GROW; if (!(GW && GW.potFree && GW.potFree())) c[k]--; if (GW && GW.potClean) GW.potClean(); S.QCD = GW && GW.potCd ? GW.potCd(300) : 300;   /* 藥理：冷卻、每 3 瓶 1 瓶不消耗、解除異常 */ const v = Math.round(H.hpMax * (big ? 0.7 : 0.3)); H.hp = Math.min(H.hpMax, H.hp + v); S.qcd = S.QCD; G.SAVE.markDirty();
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
  const gearRow = (s, it, i, mul) => { if (!it) return null; const d = rd(), p = Math.max(1, Math.round(price(it, 'curio') * mul)), sold = lim(s, 'it' + i, 1) <= 0; return { it, n: R().name(it), c: R().QUAL[it.q].c, sub: R().QUAL[it.q].n + '・' + R().SLOTN[R().TPL[it.t].slot] + '・Lv ' + it.lv, p, sold,
    buy: () => { if (sold) return; if (d.bag.length >= d.bagMax) { G.UI.toast('背包已滿'); return; } if (!pay(p)) return; used(s, 'it' + i, 1); R().addItem(it); G.UI.toast('買到 ' + R().name(it)); } }; };
  /* r3.888.0　西域商人（白天天京城內、晚上拒馬關；348）：白天賣從西邊帶來的，晚上賣從神州各地收來的；6 小時補一次貨，每次可以殺價一回
     存檔 rpg.wst＝{ at 進貨時間, n: { 貨: 已買幾份 }, it: 三件裝備, k: 殺價後的倍率, hg: 殺過了 } */
  const WGO = { day: [['vp_ale', 1000, 2], ['gd_mead', 900, 2], ['vp_holy', 700, 2], ['vp_cross', 1600, 1]], night: [['sz_wine', 500, 3], ['sz_ration', 700, 3], ['sz_specialty', 600, 3], ['sz_pearl', 800, 3]] };
  function wst() { const d = rd(); let s = d.wst; if (!s || Date.now() - s.at > NSIX || Date.now() < s.at) { const r = G.SHOP2.rollGear; s = d.wst = { at: Date.now(), n: {}, k: 1, hg: 0, it: [r(3, d.lv + 2), r(2, d.lv + 1), r(2, d.lv + 1)] }; G.SAVE.markDirty(); } return s; }
  const IT0 = id => (G.ITEMS && G.ITEMS.IT[id]) || {}, give = (id, k) => n => { G.ITEMS.add(id, n * (k || 1)); G.UI.toast('得到' + IT0(id).n + ' ×' + n * (k || 1)); };
  S.XS = Object.assign(S.XS || {}, {
    nsuna: { cur: '錢', day: 1, rows() { const s = nst(), q = 0.6 + 0.1 * P(); return medRows(1.2).concat(s.it.map((it, i) => gearRow(s, it, i, 0.9)).filter(Boolean),
        G.MAGA && G.MAGA.rollGem ? [limRow(s, 'gem', 2, { n: '未淨化勾玉 ×5', d: '白天拿去珍品屋，砂狐會鑑定', ic: 'item_material_radiance', p: 1500 + 200 * P(), get: n => { gems(5 * n); G.UI.toast('未淨化勾玉 +' + 5 * n); } })] : [],
        s.two.filter(id => IT0(id).n).map(id => limRow(s, id, 2, { n: IT0(id).n, d: IT0(id).d, ic: IT0(id).ic, p: Math.round(NTWO[id] * q / 10) * 10, get: give(id) }))); } },
    nfish: { cur: '錢', day: 1, rows: () => S.fishList(pay) },
    west: { cur: '錢', day: 1, rows() { const s = wst(), q = (0.6 + 0.1 * P()) * s.k; return WGO[G.SC.id === 'SZ05' ? 'day' : 'night'].filter(([id]) => IT0(id).n).map(([id, b, max]) => limRow(s, id, max, { n: IT0(id).n, d: IT0(id).d, ic: IT0(id).ic, p: Math.max(10, Math.round(b * q / 10) * 10), get: give(id) })).concat(s.it.map((it, i) => gearRow(s, it, i, 0.9 * s.k)).filter(Boolean),
      s.hg ? [] : [{ n: '殺價', d: '一半機率全部 7 折，一半機率漲 1 成', ic: 'ui_icon_material_bag', p: 0, sub: '試試看', buy: () => { s.hg = 1; s.k = Math.random() < 0.5 ? 0.7 : 1.1; G.SAVE.markDirty(); G.UI.toast(s.k < 1 ? '西域商人笑了：「你比我們那裡的人還會說，算你 7 折。」' : '西域商人摸摸鬍子：「這麼會殺價，那就貴一成。」'); } }]); } },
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
}));

/* ■ 101_shop2
 * 說明    : 茶屋與珍品屋重做。
 *           ・茶屋 12 品：食物 8 種（攻擊／會心率／會心傷害／吸血／經驗／金錢＋寶物／移速／防禦）＋飲品 4 種（冷卻／減傷／攻速／回血）。
 *             食物、飲品各可同時吃一種（同類換新會取代）；效果 10 分鐘，換地圖不消失。
 *             茶屋等級：時間 +20%／級（原有）＋效果 +6%／級；Lv1 6 品、Lv3／5／7 各再開 2 品。
 *           ・珍品屋：貨架 6 格（傳說保底、套裝、帶靈紋、神話機率、名物機率），每 6 小時自動換貨；可花錢或妖玉立即刷新；
 *             另賣特殊道具：靈紋石（合戰靈紋重洗用）、名物鑑定書（店舖 Lv5 起：保證下次刷新出名物）。
 *           ・效能：貨架只在換貨時產生一次並存檔；茶食效果只在購買／進場時寫入 BUFF。
 * 存檔    : rpg.shop[curio_*] = { at, items, n }、rpg.food[kind] = [buffKey, 值, 到期時間]、rpg.uqTicket。
 * 依賴    : 21_shop（S.teaList／S.xrows／stock）、58_forge（shopLv）、07_rpg、100_meibutsu、93_kassen（靈紋石）。
 */
G.MOD(1000, '101_shop2', (function () {
  'use strict';
  const S = G.SHOP, R = G.RPG, H = G.H; if (!S || !R) return;
  const rd = () => R.d(), lv = ty => (G.FORGE ? G.FORGE.shopLv(ty) : 1), P = G.FN.ambient, BUFT = 36000;
  /* ---------- 1. 茶屋 ---------- */
  const TEA = G.DATA['101_shop2'].TEA;
  const EX = f => [[f.b, f.v, ''], [f.b2, f.v2, '2'], [f.b3, f.v3, '3'], [f.b4, f.v4, '4']].filter(q => q[0]);   /* r3.798.0：多效果 */
  const effK = () => 1 + 0.06 * (lv('tea') - 1), val = f => Math.round(f.v * effK() * 10) / 10, vx = (f, v) => Math.round(v * effK() * 10) / 10, txt = f => f.u.replace('{v}', val(f)).replace('{h}', Math.round(val(f) * 0.6)).replace('{v2}', vx(f, f.v2 || 0)).replace('{v3}', vx(f, f.v3 || 0)).replace('{v4}', vx(f, f.v4 || 0));
  const mins = () => Math.round(10 * (1 + 0.2 * (lv('tea') - 1)));   /* 茶食攤等級：時間 +20%／級 */
  const price = f => Math.round((26 + 7 * P()) * (f.L >= 5 ? 1.6 : f.L >= 3 ? 1.3 : 1));
  function eat(f) { const d = rd(); d.food = d.food || {};
    for (const o of TEA) if (o.c === f.c && d.food[o.k]) { for (const [b, , sx] of EX(o)) G.BUFF.drop(b, 'tea:' + f.c + sx); delete d.food[o.k]; }   // 同類（食物／飲品）只留一種
    const v = val(f), T0 = Math.round(BUFT * (1 + 0.2 * (lv('tea') - 1))); for (const [b, v0, sx] of EX(f)) G.BUFF.add(b, sx ? vx(f, v0) : v, T0, 'tea:' + f.c + sx);   /* r3.507.1：從背包吃也吃得到茶食攤等級的時間加成 */ d.food[f.k] = [f.b, v, Date.now() + BUFT * 1000 / 60 * (1 + 0.2 * (lv('tea') - 1))]; G.SAVE.markDirty(); G.UI.toast('吃了' + f.n + '：' + txt(f)); }
  S.teaList = pay => { const L = lv('tea'), d = rd(); 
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
}));

/* ■ 203_kzgear
 * 說明    : 軍功裝備（軍奉行・合戰商店）4 件，照 2026-12-02 挑選結果：
 *           ・采配（手，軍功 800）：夥伴傷害 +30%、夥伴受傷 −15%
 *           ・陣羽織（胴，1000）：受傷 −12%；血量 30% 以下再 −25%
 *           ・軍配（御守，1200）：每 10 秒，下一招必定會心
 *           ・旗指物（頭，1500）：對精英、頭目傷害 +20%
 *           傳說品質、固定 4 條詞條（同等級傳說 ×1.3）；等級跟著主角（本級＋巔峰，179_eqgrow 負責成長）。
 *           每件只能買一次；賣掉、分解後可用一半軍功買回。
 * 存檔    : 物品欄位 it.kzg＝代號；kz.gear[代號]＝買過
 * 依賴    : 07_rpg（make／TPL／recalc／AFF／effLv）、49_party（PARTY.hurt）、03_actors（damageOni／hurtHero）、88_rune（lines）、93_kassen（商店頁呼叫 G.KZGEAR）
 */
G.MOD(1880, '203_kzgear', (function () {
  'use strict';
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
  (function hkL() { if (!G.RUNE || !G.RUNE.lines) return G.WAIT(hkL, 50); const l0 = G.RUNE.lines; G.RUNE.lines = function (it) { const L = l0.apply(this, arguments) || [];
      if (it && it.kzg && GD[it.kzg]) L.unshift(['◆ 軍功特效：' + GD[it.kzg].d, '#e3c27a']); return L; }; })();
  /* 穿在身上的軍功裝備 */
  let ON = {}; const rc0 = R.recalc.bind(R); R.recalc = function () { const r = rc0.apply(this, arguments); ON = {}; const d = R.d(); if (d && d.eq) for (const s in d.eq) { const it = d.eq[s]; if (it && it.kzg) ON[it.kzg] = 1; } return r; };
  let lastG = -9999;
  (function hkD() { if (!G.damageOni || !G.hurtHero) return G.WAIT(hkD, 50);
    const d0 = G.damageOni; G.damageOni = function (e, m, big, fc, opt) {
      if (opt && opt.party && opt.party.id) { if (ON.saihai) { arguments[4] = Object.assign({}, opt, { atk: (opt.atk || 0) * 1.3 }); } return d0.apply(this, arguments); }   /* 采配：夥伴 */
      if (!opt || !opt.party) { if (ON.sashimono && e && (e.elite || e.boss || e.kzBoss)) arguments[1] = (m || 1) * 1.2;   /* 旗指物 */
        if (ON.gunbai && G.t - lastG >= 600) { lastG = G.t; arguments[3] = true; } }   /* 軍配：每 10 秒必會心 */
      return d0.apply(this, arguments); };
    const h0 = G.hurtHero; G.hurtHero = function (atk, srcX) { if (ON.jinbaori) atk *= 0.88 * (H.hp < H.hpMax * 0.3 ? 0.75 : 1); return h0.call(this, atk, srcX); }; })();
  (function hkP() { if (!G.PARTY || !G.PARTY.hurt) return G.WAIT(hkP, 80); const p0 = G.PARTY.hurt; G.PARTY.hurt = function (P, atk) { if (ON.saihai) arguments[1] = atk * 0.85; return p0.apply(this, arguments); }; })();
  /* 商店：每件只能買一次；身上和背包都沒有了 → 半價買回 */
  const KS = () => G.SAVE.data.kz || (G.SAVE.data.kz = { gk: 0, lv: {}, dl: {} });
  const have = id => { const d = R.d(); return (d.bag || []).concat(Object.values(d.eq || {})).some(it => it && it.kzg === id); };
  const price = id => (KS().gear || {})[id] ? Math.floor(GD[id].p / 2) : GD[id].p;
  function buy(id) { const s = KS(), d = R.d(); if (have(id)) return G.UI.toast('已經有了'); const c = price(id); if ((s.gk || 0) < c) return G.UI.toast('軍功不足');
    if (d.bag.length >= d.bagMax) return G.UI.toast('背包已滿'); const it = make(id); if (!it) return; s.gk -= c; s.gear = s.gear || {}; s.gear[id] = 1; R.addItem(it); G.SAVE.markDirty(); G.UI.banner('軍功裝備', R.name(it)); }
  G.KZGEAR = { GD, GK, make, have, price, buy, on: () => ON };
}));

/* ■ 289_xshop
 * 說明    : ・三家：芙蕾雅（英靈之證，G11）、雅典娜（神諭石）、亞瑟（獵魔徽章，E02）。跟一般商店同一個畫面：左邊商品清單、右邊說明＋購入鍵；只有「購買」頁。
 *           ・商品：裝備（名物，照目前等級預覽；未解鎖顯示條件、按了提示）、外觀（已擁有＝售完）、限時道具（可一次買多個）。
 *           ・扣款、解鎖、背包已滿的判斷沿用原本各檔的兌換函式（232 GDSHOP.buy、258 REWARD.buy、262 SKIN3X.buy、256 ITEMS.add）。
 *           ・入口：芙蕾雅的商店記號、雅典娜選單「兌換（神諭石）」、亞瑟「獵魔兌換」都改開這個畫面。
 * 依賴    : 21_shop（S.XS、S.open、NPCD.SHOPN）、232_gd_after、256_items、258_rewards、262_skin3、100_meibutsu（make）
 */
G.MOD(2710, '289_xshop', (function () {
  'use strict';
  const R = G.RPG, d = () => R.d(), F = G.FN.flags;
  const PV = {};   /* 預覽用名物（不加進背包），依等級快取 */
  const lv = () => (R.effLv ? R.effLv() : d().lv);
  const prev = id => { const L = lv(), k = id + ':' + L; if (!PV[k]) { try { PV[k] = G.MEIBUTSU.make(id, L); } catch (x) { return null; } } return PV[k]; };
  const SLOTN = it => { try { return R.SLOTN[R.TPL[it.t].slot]; } catch (x) { return ''; } };
  function eqRow(id, cost, ok, why, buyFn) { const it = prev(id); if (!it) return null;
    return { it, n: R.name(it) + (ok ? '' : '　🔒'), c: R.QUAL[it.q].c, sub: (ok ? '' : '🔒' + why + '・') + SLOTN(it) + '・Lv ' + it.lv, p: cost,
      buy: () => { if (!ok) { G.UI.toast('還不能換：' + why); return; } if (d().bag.length >= d().bagMax) { G.UI.toast('背包已滿'); return; } buyFn(); PV[id + ':' + lv()] = null; } }; }
  function skinRow(id) { const X = G.SKIN3X; if (!X || !X.SK[id]) return []; const s = X.SK[id], own = X.has(id);
    return [{ n: '外觀：' + s.n, d: s.desc, ic: ({ hunter: 'icon_skin_vp_hunter', hoplite: 'icon_skin_ol_hoplite' })[id] || 'ui_icon_map_shop', p: s.cost, sub: own ? '已擁有' : '外觀・' + s.fac, sold: own, buy: () => { if (own) { G.UI.toast('已經擁有了'); return; } X.buy(id); } }]; }
  function itemRows(cur, pay) { const I = G.ITEMS; if (!I) return []; return Object.keys(I.IT).filter(k => I.IT[k].cur === cur).map(id => { const it = I.IT[id], have = I.inv()[id] || 0;
    return { n: it.n, d: it.d, ic: it.ic, p: it.p, sub: '持有 ' + have, multi: true,
      buy: (n = 1) => { n = Math.min(n, 99 - (I.inv()[id] || 0)); if (n <= 0) { G.UI.toast('最多帶 99 個'); return; } if (!pay(it.p * n, CURN[cur])) return; I.add(id, n); G.UI.toast('換到了 ' + it.n + ' ×' + n); } }; }); }
  const CURN = { eiyu: '英靈之證', olk: '神諭石', vpk: '獵魔徽章' };
  const XS = {
    gdx: { cur: '英靈之證', rows(pay) { const S = G.GDSHOP; if (!S) return []; const W = ['gd_tyrfing', 'gd_gram', 'gd_helscythe', 'gd_gungnir', 'gd_ullr', 'gd_mjolnir'], A = ['gd_draupnir', 'gd_norn'];
      return W.concat(S.SETS, A).map(id => { const g = S.GD[id]; return g ? eqRow(id, g[1], S.unlocked(id), g[3], () => S.buy(id)) : null; }).filter(Boolean).concat(skinRow('norse'), itemRows('eiyu', pay)); } },
    olx: { cur: '神諭石', rows(pay) { const RW = G.REWARD && G.REWARD.RW; if (!RW) return []; return ['ol_laurel', 'ol_cuirass', 'ol_bracer', 'ol_greaves', 'ol_pelion'].map(id => { const g = RW[id]; return g ? eqRow(id, g[1], !!F()[g[3]], g[4], () => G.REWARD.buy(id)) : null; }).filter(Boolean).concat(skinRow('hoplite'), itemRows('olk', pay)); } },
    vpx: { cur: '獵魔徽章', rows(pay) { const RW = G.REWARD && G.REWARD.RW; if (!RW) return []; return ['vp_alucard', 'vp_ring'].map(id => { const g = RW[id]; return g ? eqRow(id, g[1], !!F()[g[3]], g[4], () => G.REWARD.buy(id)) : null; }).filter(Boolean).concat(skinRow('hunter'), itemRows('vpk', pay)); } } };
  const NPC = { gdx: '芙蕾雅', olx: '雅典娜', vpx: '亞瑟' };
  const open = ty => () => { const S = G.SHOP; if (!S) return; S.open(ty + '_shop', { name: NPC[ty] }); };
  (function hk() { const S = G.SHOP, I = G.ITEMS; if (!S || !I || !G.NPCD || !G.NPCD.SHOPN) return G.WAIT(hk, 100);
    S.XS = Object.assign(S.XS || {}, XS); for (const k in XS) G.NPCD.SHOPN[k] = '兌換';
    I.shopOL = open('olx'); I.shopVP = open('vpx'); if (G.GDSHOP) G.GDSHOP.shop = open('gdx'); })();
  /* 芙蕾雅的商店記號：原本直接接 232 的對話選單 → 改開商店頁 */
  setInterval(() => { try { for (const m of (G.HUB && G.HUB.marks) || []) if (m.id === 'gdshop' && !m._x) { m._x = 1; const go = open('gdx'), FJ = { name: '芙蕾雅' }, say9 = () => (G.AMB && G.AMB.dayLine && G.AMB.dayLine(FJ)) || [{ who: 'gd_freyja', text: '用那些孩子掉下來的東西，來換點好東西吧。' }]; m.run = () => G.SHOPTALK ? G.SHOPTALK(FJ, { open: say9(), chat: say9, acts: [{ label: '看看商品', run: go }] }) : go(); } } catch (x) {} }, 400);
}));
