/* ==========================================================================
 * 神諭之地 重製版 — 21_shop.js
 * 版本    : r3.798.0  (2026-12-18)　雜貨舖依等級多賣：經驗香、修行之書、武運符、熟練砥石、護身符、職業經驗符、靈紋石
 * 舊版    : r3.794.0  (2026-12-17)　珍品鋪一般貨架只到精品
 * 舊版    : r3.636.0  (2026-12-10)　增益改分來源計時、總和生效（上限 100）；燃燒 0.35／層、冰霜每層緩速 15%、感電受雷傷 +15%、流血每秒 0.36；頭目破韌改破防（硬直 0.5 秒、4 秒防禦歸零＋受傷 +30%）；刪追蹤會心
 * 舊版    : r3.509.0  (2026-12-06)　名物／兌換品：詞條、基礎、靈紋強度往上加且無上限；外傳兌換費×5、名物售價×10
 * 舊版    : r3.507.1  (2026-12-06)　說明跟著店舖等級、去掉使用位置說明、探索等級底線、增益浮窗、頭像放大、修煉場對話改寫
 * 舊版    : r3.506.0  (2026-12-06)　雜貨舖售價 ×2
 * 舊版    : r3.484.0  (2026-12-06)　外傳兌換店（英靈之證／神諭石／獵魔徽章）走商店頁：S.XS 店型、幣別通用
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
    { k: 'herb2', n: '回春丹', get d() { return '回復 ' + Math.round(70 * medK()) + '% 生命（生命低於 35% 時優先使用）'; }, p: () => 55 + 16 * P(), ic: 'item_consumable_clearbreath' },
    { k: 'qi', n: '醒氣丸', d: '「氣」+40（當場服用）', p: () => 45 + 10 * P(), ic: 'item_consumable_guarddust' }];
  const FOOD = [{ k: 'dango', n: '三色糰子', d: '10 分鐘內 攻擊 +8%', p: () => 26 + 7 * P(), b: ['atk', 8], ic: 'item_consumable_roadmeal' },
    { k: 'matcha', n: '熱抹茶', d: '10 分鐘內 冷卻時間 −8%', p: () => 26 + 7 * P(), b: ['cdr', 8], ic: 'item_consumable_lampoil' },
    { k: 'onigiri', n: '梅子飯糰', d: '10 分鐘內 會心率 +6%', p: () => 26 + 7 * P(), b: ['crit', 6], ic: 'item_consumable_anchorincense' }];
  const MATK = ['iron', 'bone', 'cloth', 'jade', 'ember'], MATIC = { iron: 'item_material_tamahagane', bone: 'item_material_hide', cloth: 'item_material_fiber', jade: 'item_material_radiance', ember: 'item_material_ember' };
  const BUFT = 36000;
  const S = G.SHOP = { cur: null, npc: null, tab: 0, sel: 0,
    type: id => id.split('_')[0],
    cons() { const d = rd(); return d.cons || (d.cons = { herb: 0, herb2: 0 }); },
    open(id, npc) { S.cur = id; S.npc = npc; S.tab = 0; S.sel = 0; S.pop = 0; M.shop = id; M.scroll.shopL = 0; M.show(); },
    /* 貨架：每天／進度改變才重抽（種子亂數，同一天同一家同樣的貨） */
    stock(id) { const d = rd(), day = new Date().toDateString(), p = P(); d.shop = d.shop || {}; let s = d.shop[id];
      const ty = S.type(id); if (!['smith', 'curio', 'peddler', 'yg'].includes(ty)) return null;
      if (!s || s.day !== day || s.P !== p) { s = d.shop[id] = { day, P: p, items: gen(id, ty, day) }; G.SAVE.markDirty(); }
      return s; }
  };
  function gen(id, ty, day) {
    let h = 2166136261; for (const ch of id + day) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296;
    const mr = Math.random, out = [], lv = rd().lv, n = { curio: 3, peddler: 3, yg: 4 }[ty] || 6, Q = { smith: [2, 2], curio: [2, 2], peddler: [2, 2], yg: [3, 4] }[ty]   /* r3.794.0：珍品鋪一般貨架也只到精品（稀品以上改由 101 的限量高價貨架） */   /* r3.145.0：鍛冶鋪／行商只賣精品（藍）；珍品鋪、妖市照舊 */, SETK = Object.keys(R().SETS);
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
  const XK = { '妖玉': 'yg', '英靈之證': 'eiyu', '神諭石': 'olk', '獵魔徽章': 'vpk' }, haveOf = cur => (rd()[XK[cur] || 'gold'] || 0), buyOnly = ty => ty === 'tea' || ty === 'yg' || !!(S.XS && S.XS[ty]);
  function pay(g, cur) { const d = rd(), k = XK[cur] || 'gold'; if ((d[k] || 0) < g) { G.UI.toast(cur + '不夠（需要 ' + g + '）'); return false; } d[k] -= g; G.SAVE.markDirty(); return true; }
  /* ---------- 使用藥品 ---------- */
  S.quick = function () { const c = S.cons(), H = G.H; if (H.hp >= H.hpMax) { G.UI.toast('生命是滿的'); return; }
    if (S.qcd > 0) return; const big = c.herb2 > 0 && (H.hp < H.hpMax * 0.35 || !c.herb), k = big ? 'herb2' : c.herb > 0 ? 'herb' : null;
    if (!k) { G.UI.toast('沒有藥了（城鎮藥舖購買）'); return; }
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
  const DESC = { '強化': '裝備強化 +1～+15，攻擊或防禦往上加', '鍛鍊': '詞條淬鍊、重鑄、洗鍊、覺醒', '打造': '用素材打造指定部位的裝備', '升級': '提升這家店的等級',
    '勾玉': '合成勾玉', '鑑定': '把未淨化勾玉換成勾玉，也能分解', '精煉': '勾玉淬鍊、升品、洗詞綴、合成', '製作': '用玉屑做精煉道具', '勾玉研究': '把未淨化勾玉交給砂狐研究', '神器喚醒': '喚醒三神器沉睡的力量' };
  function popup() { const ty = S.type(M.shop), xt = S.xtabs ? S.xtabs(ty) : [], xb0 = buyOnly(ty) ? 1 : 2, U = M.ui, F0 = G.FS; if (xt.length < 2) { S.pop = 0; return; }
    M.hits.length = 0; M.area.length = 0; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, G.LW, G.LH); U.hit(0, 0, G.LW, G.LH, () => { S.pop = 0; });
    const RH = Math.round(Math.max(40, Math.min(54 * fs(), (G.LH - 30 - 56) / xt.length - 6))), W2 = Math.min(440, G.LW - 40), H2 = Math.min(G.LH - 30, 46 + xt.length * (RH + 6) + 10), x = (G.LW - W2) / 2, y = (G.LH - H2) / 2;
    U.box(x, y, W2, H2); U.hit(x, y, W2, H2, () => {}); G.txt((S.npc ? S.npc.name + '・' : '') + (WS[ty] || '更多'), x + 16, y + 22, 15, C.gold, 'left', G.FONT_S, 900);
    U.button(x + W2 - 70, y + 8, 58, 28, '關閉', () => { S.pop = 0; });
    xt.forEach((t, i) => { const yy = y + 46 + i * (RH + 6), on = S.tab === xb0 + i; ctx.fillStyle = on ? 'rgba(150,92,36,.35)' : 'rgba(255,255,255,.06)'; G.rr(x + 10, yy, W2 - 20, RH, 8); ctx.fill();
      ctx.strokeStyle = on ? C.gold : 'rgba(227,194,122,.3)'; ctx.lineWidth = 1; G.rr(x + 10.5, yy + .5, W2 - 21, RH - 1, 8); ctx.stroke();
      G.txt(t, x + 24, yy + RH * 0.34, 14, C.ink, 'left', G.FONT_S, 900); G.txt(DESC[t] || '', x + 24, yy + RH * 0.72, 11, C.sub, 'left', G.FONT, 600); G.txt('›', x + W2 - 28, yy + RH / 2 + 1, 18, C.gold, 'center', G.FONT, 900);
      U.hit(x + 10, yy, W2 - 20, RH, () => { S.tab = xb0 + i; S.pop = 0; S.sel = 0; S.qty = 1; M.scroll.shopL = 0; }); }); }
  const drawShop = function () { if (!M.shop) return draw0(); const { box, button, hit, scrollArea, clip, itemCard, tile } = M.ui; M.hits = []; M.area = [];
    ctx.fillStyle = 'rgba(10,7,9,.92)'; ctx.fillRect(0, 0, G.LW, G.LH);
    const FS0 = G.FS; G.FS = () => 1;   /* r3.274.0：頂列（店名、分頁、錢、離開）固定中字 */
    const L = 12 + G.SAFE.l, T = 12 + G.SAFE.t, B = G.LH - 12 - G.SAFE.b, Rt = G.LW - 12 - G.SAFE.r, SH = 34 * fs(), id = M.shop, ty = S.type(id), d = rd(), D = G.NPCD;
    button(Rt - 84, T, 84, SH, '✕ 離開', () => M.close());
    if (G.drawIcon) G.drawIcon('ui_icon_map_shop', L, T + 1, SH - 2); G.txt((S.npc ? S.npc.name + '・' : '') + D.SHOPN[ty], L + SH + 6, T + SH / 2 + 1, 17, C.gold, 'left', G.FONT_S, 900);
    /* r3.286.2：頂列只放「購買／賣出」＋一顆功能鈕（鍛冶舖＝工坊、珍品屋＝研究）；強化等功能改在浮出視窗裡選，打開後頂列換成「‹ 返回」＋功能名稱。只有一個額外功能的店照舊直接當分頁 */
    const base = buyOnly(ty) ? ['購買'] : ['購買', '賣出'], xt = S.xtabs ? S.xtabs(ty) : [], xb0 = base.length, grp = xt.length > 1, inFn = grp && S.tab >= xb0;
    const tabs = grp ? (inFn ? ['‹ 返回', (WS[ty] || '更多') + '・' + xt[S.tab - xb0]] : base.concat([(WS[ty] || '更多') + ' ▾'])) : base.concat(xt);
    ctx.font = `900 ${17 * fs()}px ${G.FONT_S}`; let tx = L + SH + 6 + ctx.measureText((S.npc ? S.npc.name + '・' : '') + D.SHOPN[ty]).width + 16; const tEnd = Rt - 84 - 140, gp = 8;
    ctx.font = `900 ${13}px ${G.FONT_S}`; const tws = tabs.map(n => Math.max(64, ctx.measureText(n).width + 28)); const k0 = Math.min(1, (tEnd - tx - gp * (tabs.length - 1)) / tws.reduce((a, b) => a + b, 0));
    tabs.forEach((n, i) => { const on = inFn ? i === 1 : grp && i === xb0 ? !!S.pop : i === S.tab, tw = tws[i] * k0; ctx.fillStyle = on ? 'rgba(150,92,36,.9)' : 'rgba(30,22,26,.9)'; G.rr(tx, T, tw, SH, SH / 2); ctx.fill(); ctx.strokeStyle = on ? C.gold : 'rgba(227,194,122,.3)'; G.rr(tx + .5, T + .5, tw - 1, SH - 1, SH / 2); ctx.stroke();
      G.txt(n, tx + tw / 2, T + SH / 2 + 1, 13, on ? C.ink : C.sub, 'center', G.FONT_S, 900);
      hit(tx, T, tw, SH, () => { if (inFn) { if (i === 0) { S.tab = 0; S.pop = 1; } else S.pop = 1; return; } if (grp && i === xb0) { S.pop = !S.pop; return; } S.tab = i; S.sel = 0; S.qty = 1; M.scroll.shopL = 0; }); tx += tw + gp; });
    if (G.drawIcon) G.drawIcon(ty === 'yg' ? 'item_key_jade_light' : 'ui_icon_coin', Rt - 84 - 130, T + 4, SH - 8); G.txt(S.XS && S.XS[ty] ? CUR(ty) + ' ' + haveOf(CUR(ty)) : ty === 'yg' ? '妖玉 ' + (d.yg || 0) : '錢 ' + d.gold, Rt - 84 - 100, T + SH / 2 + 1, 14, ty === 'yg' ? '#9fe0ef' : '#f3d98a', 'left', G.FONT, 900);
    G.FS = FS0;
    if (G.UIV2) G.UIV2.begin();   // r3.273.0：店舖內容區改和紙（188_uiv2 收尾）
    const top = T + SH + 12, h = B - top, lw = Math.min(380, (Rt - L) * 0.5), cx = L + lw + 10, cw = Rt - cx;
    const rows = list(ty, id), RH = 50 * fs();
    const xb = buyOnly(ty) ? 1 : 2;   /* r3.24.0：茶食攤／妖玉沒有賣出頁，第 2 個頁籤是升級（原本誤開賣出頁） */
    if (S.tab === 1 && xb === 2) return sellPage(L, top, lw, h, cx, cw);
    if (S.tab >= xb && S.xpage) return S.xpage(ty, S.tab - xb + 2, L, top, lw, h, cx, cw);
    box(L, top, lw, h); const off = scrollArea('shopL', L, top + 4, lw, h - 8, rows.length * (RH + 4)); clip(L, top + 4, lw, h - 8);
    rows.forEach((r, i) => { const yy = top + 6 + i * (RH + 4) + off, on = i === S.sel; if (yy > top + h || yy + RH < top) return;
      ctx.fillStyle = on ? 'rgba(120,80,30,.45)' : 'rgba(255,255,255,.04)'; G.rr(L + 6, yy, lw - 12, RH, 6); ctx.fill();
      const isz = RH - 10; if (r.it) tile(L + 11, yy + 5, isz, r.it); else if (!(G.drawIcon && G.drawIcon(r.ic, L + 11, yy + 5, isz))) { ctx.strokeStyle = 'rgba(227,194,122,.25)'; G.rr(L + 11, yy + 5, isz, isz, 5); ctx.stroke(); }
      G.txt(r.n, L + 18 + isz, yy + RH * 0.34, 13, r.c || C.ink, 'left', G.FONT_S, 900); G.txt(r.sub || '', L + 18 + isz, yy + RH * 0.72, 10, C.sub, 'left', G.FONT, 500);
      G.txt(r.sold ? '售完' : r.p + ' ' + (r.cur || CUR(ty)), L + lw - 16, yy + RH / 2, 12, r.sold ? C.dim : haveOf(r.cur || CUR(ty)) >= r.p ? '#f3d98a' : '#e07a6a', 'right', G.FONT, 900);
      hit(L + 6, Math.max(yy, top + 4), lw - 12, RH, () => { if (S.sel !== i) S.qty = 1; S.sel = i; }); });
    if (!rows.length) G.txt('今天沒有貨了，明天再來。', L + lw / 2, top + 40, 12, C.dim, 'center');
    ctx.restore();
    const r = rows[Math.min(S.sel, rows.length - 1)]; if (!r) { box(cx, top, cw, h); return; }
    if (r.it) { itemCard(cx, top, cw, h, r.it, d.eq[R().TPL[r.it.t].slot], r.sold ? [] : [[(S.XS && S.XS[ty] ? '兌換　' + r.p : '購入　' + r.p + ' ' + CUR(ty)), () => r.buy(), 'main']]); return; }
    box(cx, top, cw, h); G.txt(r.n, cx + 16, top + 26, 17, C.gold, 'left', G.FONT_S, 900); G.txt(r.d, cx + 16, top + 54, 12, C.ink, 'left', G.FONT, 500);
    if (r.have !== undefined) G.txt('持有　' + r.have + (r.max ? '／' + r.max : ''), cx + 16, top + 80, 12, C.sub, 'left', G.FONT, 700);
    const UV = G.UIV2; if (UV && UV.on) {   /* r3.274.1：UI v2 購入——單價／要付／付完剩＋最下面一列「購買數量 − n ＋」與「購入」 */
      const cur = r.cur || CUR(ty), have = haveOf(cur),   /* r3.278.0：UI40 幣別看商品（r.cur），不看店型 */ mxQ = r.multi ? Math.max(1, Math.min(99, Math.floor(have / Math.max(1, r.p)))) : 1; S.qty = Math.max(1, Math.min(mxQ, S.qty || 1)); const q = r.multi ? S.qty : 1, RW = 28 * fs(); let yy = top + 104 * fs();
      [['單價', r.p + ' ' + cur], ['要付', r.p * q + ' ' + cur], ['付完剩', (have - r.p * q) + ' ' + cur]].forEach(([k, v], i) => { UV.zebra(i, cx + 8, yy, cw - 16, RW - 2); G.txt(k, cx + 16, yy + RW / 2, 12, C.sub, 'left', G.FONT, 600); G.txt(v, cx + cw - 16, yy + RW / 2, 13, i === 2 && have - r.p * q < 0 ? C.red : C.ink, 'right', G.FONT, 800); yy += RW; });
      const by = top + h - 44, F0 = G.FS; G.FS = () => 1; try { if (r.multi) { G.txt('購買數量', cx + 16, by + 16, 12, C.sub, 'left', G.FONT, 700); const sx = cx + 84, bw2 = 34;
          button(sx, by, bw2, 32, '−', () => { S.qty = Math.max(1, (S.qty || 1) - 1); }, q > 1 ? '' : 'off'); UV.rawRun(() => { ctx.fillStyle = '#efe5d0'; ctx.fillRect(sx + bw2 + 2, by, 44, 32); ctx.strokeStyle = 'rgba(90,60,30,.42)'; ctx.strokeRect(sx + bw2 + 2.5, by + .5, 43, 31); G.txt(String(q), sx + bw2 + 24, by + 17, 15, '#2a1d10', 'center', G.FONT, 800); });
          button(sx + bw2 + 48, by, bw2, 32, '＋', () => { S.qty = Math.min(mxQ, (S.qty || 1) + 1); }, q < mxQ ? '' : 'off'); }
        button(cx + cw - 120, by, 104, 32, '購入', () => { r.buy(q); S.qty = 1; }, have >= r.p * q ? 'main' : 'off'); } finally { G.FS = F0; } }
    else { const bw = Math.min(160, (cw - 40) / 2); button(cx + 16, top + h - 48, bw, 34, '購入 1　' + r.p + ' 錢', () => r.buy(1), d.gold >= r.p ? 'main' : 'off');
    if (r.multi) button(cx + 24 + bw, top + h - 48, bw, 34, '購入 5　' + r.p * 5 + ' 錢', () => r.buy(5), d.gold >= r.p * 5 ? '' : 'off'); }
  };  M.draw = function () { if (!M.shop) return draw0(); drawShop(); if (S.pop && M.shop) { const UV = G.UIV2; popup(); } };

  function list(ty, id) { const d = rd(), c = S.cons();
    if (S.XS && S.XS[ty]) return S.XS[ty].rows(pay);   /* r3.484.0：外傳兌換店 */
    if (ty === 'med') return MED.map(m => ({ n: m.n, d: m.d, ic: m.ic, p: m.p(), have: m.k === 'qi' ? undefined : c[m.k] || 0, max: 20, multi: m.k !== 'qi', sub: m.k === 'qi' ? '立即服用' : '持有 ' + (c[m.k] || 0),
      buy: (k = 1) => { if (m.k === 'qi') { if (!pay(m.p())) return; d.qi = Math.min(100, (d.qi || 0) + 40); G.UI.toast('「氣」+40'); return; }
        k = Math.min(k, 20 - (c[m.k] || 0)); if (k <= 0) { G.UI.toast('最多帶 20 個'); return; } if (!pay(m.p() * k)) return; c[m.k] = (c[m.k] || 0) + k; G.UI.toast('買了 ' + m.n + ' ×' + k); } }));
    if (ty === 'tea' && S.teaList) return S.teaList(pay);   // r3.61.0：茶屋品項／效果（101_shop2）
    if (ty === 'tea') return FOOD.map(f => ({ n: f.n, d: f.d + '（當場吃，效果不疊加，重買會重新計時）', ic: f.ic, p: f.p(), sub: f.d,
      buy: () => { if (!pay(f.p())) return; G.BUFF.add(f.b[0], f.b[1], BUFT, 'tea:food'); (d.food = d.food || {})[f.k] = [f.b[0], f.b[1], Date.now() + BUFT * 1000 / 60]; G.UI.toast('吃了' + f.n + '：' + f.d); } }));
    if (ty === 'goods') { const R1 = R(), up = Math.round((d.bagMax - 60) / 10), GK = 2;   /* r3.506.0：雜貨舖售價 ×2 */
      return MATK.map(k => ({ n: R1.MATS[k].n + ' ×5', d: '鍛冶舖強化／打造用素材', ic: MATIC[k], c: R1.MATS[k].c, p: (6 + 2 * P()) * 5 * GK, have: d.mats[k] || 0, multi: true, sub: '持有 ' + (d.mats[k] || 0),
        buy: (n = 1) => { if (!pay((6 + 2 * P()) * 5 * GK * n)) return; d.mats[k] = (d.mats[k] || 0) + 5 * n; G.UI.toast(R1.MATS[k].n + ' +' + 5 * n); } }))
        .concat(d.bagMax < (G.FORGE ? G.FORGE.bagCap() : 120) ? [{ n: '背包擴充', d: '背包容量 +10 格（目前 ' + d.bagMax + '，最多 ' + (G.FORGE ? G.FORGE.bagCap() : 120) + '）', ic: 'ui_icon_material_bag', p: 300 * GK * (up + 1), sub: '目前 ' + d.bagMax + ' 格',
          buy: () => { if (!pay(300 * GK * (up + 1))) return; d.bagMax += 10; G.UI.toast('背包擴充到 ' + d.bagMax + ' 格'); } }] : []).concat(goodsX(pay)); }
    const st = S.stock(id); if (!st) return [];
    const extra = ty === 'peddler' ? ['ember', 'jade'].map(k => ({ n: R().MATS[k].n + ' ×5（便宜）', d: '行商特價素材', ic: MATIC[k], c: R().MATS[k].c, p: (3 + P()) * 5, sub: '持有 ' + (d.mats[k] || 0), multi: true,
      buy: (n = 1) => { if (!pay((3 + P()) * 5 * n)) return; d.mats[k] = (d.mats[k] || 0) + 5 * n; G.UI.toast(R().MATS[k].n + ' +' + 5 * n); } })) : [];
    return st.items.map((it, i) => it ? { it, n: R().name(it), c: R().QUAL[it.q].c, sub: R().QUAL[it.q].n + '・' + R().SLOTN[R().TPL[it.t].slot] + '・Lv ' + it.lv, p: price(it, ty),
      buy: () => { if (d.bag.length >= d.bagMax) { G.UI.toast('背包已滿'); return; } if (!pay(price(it, ty), CUR(ty))) return; st.items[i] = null; R().addItem(it); G.UI.toast('買到 ' + R().name(it)); } } : null).filter(Boolean).concat(extra).concat(S.xrows ? S.xrows(ty, id, pay) : []);   // r3.61.0：xrows＝珍品屋刷新／特殊道具
  }
  /* r3.798.0：雜貨舖依等級多賣消耗品（道具在 358_jxp 定義；靈紋石存在合戰資料 kz.stone） */
  const GX = [[2, 'g_incense', 600], [3, 'jx_book_s', 900], [4, 'g_buun', 900], [5, 'g_whet', 900], [6, 'g_omamori', 1500], [7, 'jx_charm', 2500], [8, 'jx_book_m', 3000], [9, 'stone', 18000], [10, 'jx_book_l', 9000]];
  function goodsX(pay) { const I = G.ITEMS, L = G.FORGE ? G.FORGE.shopLv('goods') : 1, mul = 0.6 + 0.1 * P(), inv = I ? I.inv() : {}, ks = G.SAVE.data.kz || (G.SAVE.data.kz = { gk: 0, lv: {}, dl: {}, kamon: 0, sel: null, clr: {} });
    return GX.map(([lv, id, base]) => { const it = id === 'stone' ? { n: '靈紋石', d: '找孫六（合戰商店）重洗一條靈紋', ic: 'item_material_radiance' } : I && I.IT[id]; if (!it) return null; const open = L >= lv, p = id === 'stone' ? base : Math.round(base * mul / 10) * 10, have = id === 'stone' ? ks.stone || 0 : inv[id] || 0;
      return { n: it.n, d: open ? it.d : '雜貨舖 Lv' + lv + ' 開放', ic: it.ic, p, sub: open ? '持有 ' + have : '雜貨舖 Lv' + lv + ' 開放', multi: open && id !== 'stone',
        buy: (n = 1) => { if (!open) return G.UI.toast('雜貨舖升到 Lv' + lv + ' 才有'); if (id === 'stone') { if (!pay(p)) return; ks.stone = (ks.stone || 0) + 1; G.SAVE.markDirty(); return G.UI.toast('靈紋石 +1'); }
          n = Math.min(n, 99 - have); if (n <= 0) return G.UI.toast('最多帶 99 個'); if (!pay(p * n)) return; I.add(id, n); G.UI.toast('買了' + it.n + ' ×' + n); } }; }).filter(Boolean); }
  function sellPage(L, top, lw, h, cx, cw) { if (G.UIV2 && G.UIV2.on && G.FORGE && G.FORGE.sellPage2) return G.FORGE.sellPage2(L, top, lw, h, cx, cw);   /* r3.274.1：UI v2 賣出頁 */
    const { box, hit, scrollArea, clip, itemCard, tile } = M.ui, d = rd(), ts = 44 * fs(), gap = 6, cols = Math.max(3, Math.floor((lw - 20 + gap) / (ts + gap)));
    box(L, top, lw, h); const rows = Math.ceil(d.bag.length / cols), gy = top + 10, gh = h - 62, off = scrollArea('shopS', L, gy, lw, gh, rows * (ts + gap)); clip(L, gy, lw, gh);
    d.bag.forEach((it, k) => { const tx = L + 10 + (k % cols) * (ts + gap), ty = gy + Math.floor(k / cols) * (ts + gap) + off; if (ty > gy + gh || ty + ts < gy) return;
      tile(tx, ty, ts, it, S.sel === it.u); hit(tx, Math.max(ty, gy), ts, ts, () => { S.sel = it.u; }); });
    if (!d.bag.length) G.txt('背包是空的。', L + lw / 2, gy + 40, 12, C.dim, 'center'); ctx.restore();
    if (G.FORGE) G.FORGE.sellBar(L, top + h - 44, lw);
    const i = d.bag.findIndex(it => it.u === S.sel), it = d.bag[i];
    itemCard(cx, top, cw, h, it || null, it ? d.eq[R().TPL[it.t].slot] : null, it ? [['賣出　+' + (R().sellValue ? R().sellValue(it) : R().value(it)) + ' 錢', () => { const g = R().salvage(i); S.sel = 0; G.UI.toast('賣出　錢 +' + g); }, 'main']] : []); }
})();
