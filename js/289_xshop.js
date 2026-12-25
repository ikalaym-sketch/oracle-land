/* ==========================================================================
 * 檔案    : js/289_xshop.js
 * 版本    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.658.0  (2026-12-11)　第二～六批素材接入：兌換／貨幣／裝備技／外觀圖示、四區寶箱、調查點物件與重出版、外傳祈願臺、兩岸城祭典夜（攤位亮燈、河燈漂流、煙火）
 * 舊版    : r3.507.1  (2026-12-06)　說明跟著店舖等級、去掉使用位置說明、探索等級底線、增益浮窗、頭像放大、修練場對話改寫
 * 舊版    : r3.484.0  (2026-12-06)　新增：外傳兌換店改用商店頁（原本全部塞在對話選項裡）
 * 說明    : ・三家：芙蕾雅（英靈之證，G11）、雅典娜（神諭石）、亞瑟（獵魔徽章，E02）。跟一般商店同一個畫面：左邊商品清單、右邊說明＋購入鍵；只有「購買」頁。
 *           ・商品：裝備（名物，照目前等級預覽；未解鎖顯示條件、按了提示）、外觀（已擁有＝售完）、限時道具（可一次買多個）。
 *           ・扣款、解鎖、背包已滿的判斷沿用原本各檔的兌換函式（232 GDSHOP.buy、258 REWARD.buy、262 SKIN3X.buy、256 ITEMS.add）。
 *           ・入口：芙蕾雅的商店記號、雅典娜選單「兌換（神諭石）」、亞瑟「獵魔兌換」都改開這個畫面。
 * 依賴    : 21_shop（S.XS、S.open、NPCD.SHOPN）、232_gd_after、256_items、258_rewards、262_skin3、100_meibutsu（make）
 * ========================================================================== */
'use strict';
(function () {
  const R = G.RPG, d = () => R.d(), F = () => G.SAVE.data.flags;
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
  (function hk() { const S = G.SHOP, I = G.ITEMS; if (!S || !I || !G.NPCD || !G.NPCD.SHOPN) return setTimeout(hk, 100);
    S.XS = Object.assign(S.XS || {}, XS); for (const k in XS) G.NPCD.SHOPN[k] = '兌換';
    I.shopOL = open('olx'); I.shopVP = open('vpx'); if (G.GDSHOP) G.GDSHOP.shop = open('gdx'); })();
  /* 芙蕾雅的商店記號：原本直接接 232 的對話選單 → 改開商店頁 */
  setInterval(() => { try { for (const m of (G.HUB && G.HUB.marks) || []) if (m.id === 'gdshop' && !m._x) { m._x = 1; m.run = open('gdx'); } } catch (x) {} }, 400);
  G.XSHOP = { XS, open };
})();
