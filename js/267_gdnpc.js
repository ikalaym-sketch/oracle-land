/* ==========================================================================
 * 檔案    : js/267_gdnpc.js
 * 版本    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.489.0  (2026-12-01)　北歐港口船長、與力改成常駐（不再消失）
 * 舊版    : r3.485.0  (2026-12-01)　伊莎貝拉與水手常駐港口、礁石任務改海岸、合戰時女神不出現、芙蕾雅名牌
 * 舊版    : r3.443.0  (2026-12-05)　奧丁的「諸神黃昏的回憶」收進奧丁對話
 * 舊版    : r3.442.0  (2026-12-05)　渡船改由渡船夫對話（河岸荒村棧橋、兩岸城渡口）
 * 舊版    : r3.441.0  (2026-12-05)　拿掉程式畫的吊橋（改用美術的橋面疊圖，見 269）
 * 說明    : ・聖露西亞港（E02）：「獵魔兌換」原本是塞拉旁邊另一個點 → 收進亞瑟本人（外傳二結束後，跟亞瑟說話可選「聊聊／獵魔兌換」）。
 * 依賴    : 245_vp_base（居民記號 vpres_n_ep_hunter_m）、256_items（vpk_shop、ITEMS.shopVP）、04_hub（HUB.marks）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, F = () => G.SAVE.data.flags;
  setInterval(() => { try { const HB = G.HUB; if (!HB || !HB.marks || SC.id !== 'E02' || SC.trans) return;
      if (HB.marks.some(m => m.id === 'vpk_shop')) HB.marks.forEach(m => { if (m.id === 'vpk_shop') { m.x = -9999; } });   /* 留著（移到畫面外），256 才不會一直補回 */
      const EX = { label: '獵魔兌換', then: [{ do: () => G.ITEMS && G.ITEMS.shopVP && G.ITEMS.shopVP() }] }, OUT = { label: '離開', then: [] }, S9 = G.SZFOL, go9 = (k, t) => F().vh_rec && S9 && S9.setFol ? [{ label: '一起走', then: [{ do: () => { if (S9.setFol(k, 1)) G.STORY.later(6, () => G.DLG.start([t])); } }] }] : [];
      const a = HB.marks.find(m => m.id === 'vpres_n_ep_hunter_m'), b = HB.marks.find(m => m.id === 'vpres_n_ep_hunter_f'), c = HB.marks.find(m => m.id === 'vpres_n_ep_nun');
      if (a && !a._shop && F().vp_end) { const r0 = a.run; a._shop = 1; a.run = () => G.DLG.start([{ who: '亞瑟', text: F().vh_rec ? '……蒼真。有事？' : '……東方的劍士。有事？' }, { choice: [{ label: '聊聊', then: [{ do: () => r0() }] }].concat(go9('vm', { who: '亞瑟', text: '走。' }), [EX, OUT]) }]); }
      if (b && !b._shop && F().vh_rec) { const r0 = b.run; b._shop = 1; b.run = () => G.DLG.start([{ who: '塞拉', text: '蒼真！要出門嗎？' }, { choice: [{ label: '聊聊', then: [{ do: () => r0() }] }].concat(go9('vs', { who: '塞拉', text: '好！等我把這塊麵包吃完。……好了！' }), [OUT]) }]); }
      /* 兩位獵人去日本的期間（或亞瑟正跟著你）：修女先替他保管帳本 */
      if (c && F().vp_end) { const w = !a; if (!c._r0) c._r0 = c.run; c.run = w ? () => G.DLG.start([{ who: '修女', text: '亞瑟出門前，把徽章的帳本留在我這裡。' }, { choice: [{ label: '聊聊', then: [{ do: () => c._r0() }] }, EX, OUT] }]) : c._r0; }
    } catch (e) {} }, 500);
  /* r3.434.0：人擠在一起時錯開（任務委託人和店家、居民、其他記號距離太近 → 委託人往旁邊挪；小雪剛進圖時疊到人 → 小雪往旁邊挪） */
  const vis = o => o && o.x > -999 && o.x < 1e5, lab = o => (o.label || o.name || '').replace(/^[◇談・]+/, '');
  const near = (a, b) => Math.abs(a.x - b.x) < 70 && Math.abs(a.y - b.y) < 28;
  let enterT = 0, lastId = null;
  function others(skip) { const L = []; const HB = G.HUB, QS = G.QST;
    for (const m of (HB && HB.marks) || []) if (vis(m) && lab(m) && !skip.includes(m)) L.push(m);
    for (const n of G.NPC) if (vis(n) && n.name && !skip.includes(n)) L.push(n);
    for (const m of (QS && QS.marks) || []) if (vis(m) && !m.dead && !skip.includes(m) && !skip.includes(m.n)) L.push(m); return L; }
  function shift(objs, from, x0) { const dir = Math.sign(x0 - from.x) || (x0 < 400 ? 1 : -1); for (const d of [1, -1]) { const nx = from.x + dir * d * 84; if (SC.walkable && SC.walkable(nx, objs[0].y)) { for (const o of objs) { o.x = nx; if (o.px !== undefined) o.px = nx; } return true; } } return false; }
  setInterval(() => { try { if (SC.trans || G.DLG.active()) return; if (SC.id !== lastId) { lastId = SC.id; enterT = G.t; }
      const QS = G.QST, HB = G.HUB;
      for (const m of (QS && QS.marks) || []) { if (m._dc || m.dead || !vis(m) || !m.n) continue; if (G.t - enterT < 40) continue; m._dc = 1;
        const twin = ((HB && HB.marks) || []).filter(h => h !== m && lab(h) === lab(m) && Math.abs(h.x - m.x) < 6), skip = [m, m.n].concat(twin), X = G.XUE && G.XUE.o;
        const o = others(skip).find(q => q !== X && lab(q) !== lab(m) && near(q, m)); if (o) shift([m, m.n].concat(twin), o, m.x); }   /* r3.438.0：同名（同一個人的兩個任務記號）不互相推開 */
      const X = G.XUE && G.XUE.o; if (X && vis(X) && G.t - enterT > 20 && G.t - enterT < 200 && !X._dc) { const o = others([X]).find(q => near(q, X)); if (o) { X._dc = 1; shift([X], o, X.x); } }
      if (X && G.t - enterT >= 200) X._dc = 0;
      /* r3.435.0：同一個人同時有「任務版」和「居民版」→ 居民版先收起來（任務結束後放回） */
      const QN = new Set(((QS && QS.marks) || []).filter(m => !m.dead && m.n && vis(m.n)).map(m => m.n.name).filter(Boolean)), QO = new Set(((QS && QS.marks) || []).map(m => m.n).filter(Boolean));
      for (const n of G.NPC) { if (!n || QO.has(n) || !n.name) continue; if (QN.has(n.name) && vis(n)) { n._hx = n.x; n.x = -99999; } else if (n._hx !== undefined && !QN.has(n.name)) { n.x = n._hx; n._hx = undefined; } }
      /* r3.438.0：同一個人有兩個任務記號（例：奧丁「接下一個任務」＋「這一步要找他」）→ 第二個記號搬到第一個人身上、第二個人收起來 */
      const QL = ((QS && QS.marks) || []).filter(m => !m.dead && vis(m) && m.n), seen = {};
      for (const m of QL) { const k = lab(m), a = seen[k]; if (!a) { seen[k] = m; continue; } if (m.n !== a.n && vis(m.n)) { m.n._hx = m.n._hx !== undefined ? m.n._hx : m.n.x; m.n.x = -99999; }
        for (const h of ((HB && HB.marks) || [])) if (h !== m && lab(h) === k && Math.abs(h.x - m.x) < 6) { h.x = a.x; h.y = a.y; } m.x = a.x; m.y = a.y; } } catch (e) {} }, 250);
  /* r3.438.0：港口的選項收進人物對話（地上不再放「船長・回兩岸城」「船長・出航」「伊莎貝拉的船・出航」「港口的近況」四個字牌）
   *   G06：船長＝回兩岸城／對馬、壹岐／伊莎貝拉的船；與力＝港口的近況。E02：伊莎貝拉＝她的船。 */
  const MERGE = { G06: [{ who: 'n_gd_captain', name: '船長', ids: ['gdback', 'tstrip'], hi: '要去哪裡？船隨時可以開。', mark: 'gdst_n_gd_captain_260' }, { who: '', name: '伊莎貝拉', ids: ['vptrip'], hi: '要出海嗎？我的船隨時能開。', mark: 'vpisa' }, { who: 'n_gd_magistrate', name: '與力', ids: ['gdport'], hi: '港口最近……說來話長。', mark: 'gdst_n_gd_magistrate_930' }],
    E02: [{ who: 'n_ep_isabella', name: '伊莎貝拉', ids: ['vptrip'], hi: '要出海嗎？', mark: 'vpres_n_ep_isabella' }],
    G11: [{ who: '', name: '奧丁', ids: ['rgmem'], hi: '……來了啊。', mark: 'gdodin' }] };
  const HID = -9999;
  const LBL = { tstrip: '往對馬・壹岐', vptrip: '搭伊莎貝拉的船', gdport: '問港口的近況', rgmem: '諸神黃昏的回憶' }; function strip(l, id) { if (id === 'gdback') return SC.id === 'hub_city' ? '往河岸荒村' : SC.id === 'G01' ? '回兩岸城' : String(l || ''); return ((SC.id === 'G06' || id === 'rgmem') && LBL[id]) || (id === 'vptrip' ? '出海' : String(l || '').replace(/^(船長|伊莎貝拉)・/, '')); }
  function talkMenu(cfg, ms, talk0) { const opts = []; for (const m of ms) { if (m.id === 'gdback' && (SC.id === 'G01' || SC.id === 'hub_city')) opts.push({ label: strip(m.label, m.id), then: [{ do: () => { SC.trans = { t: 0, to: SC.id === 'G01' ? 'hub_city' : 'G01', at: null }; } }] }); else if (m.id === 'gdback' && SC.id === 'G06') opts.push({ label: '回兩岸城', then: [{ do: () => { SC.trans = { t: 0, to: 'hub_city', at: null }; } }] }); else opts.push({ label: strip(m.label, m.id), then: [{ do: () => m.run && m.run() }] }); }
    if (talk0) opts.unshift({ label: '聊聊', then: [{ do: talk0 }] }); opts.push({ label: '離開', then: [] }); G.DLG.start([{ who: cfg.name, text: cfg.hi }, { choice: opts }]); }
  setInterval(() => { try { const L = MERGE[SC.id], HB = G.HUB; if (!L || !HB || !HB.marks || SC.trans) return;
      for (const cfg of L) { const ms = HB.marks.filter(m => cfg.ids.includes(m.id)); if (!ms.length) continue;
        const QM = (G.QST && G.QST.marks) || [], n = G.NPC.find(q => q && q.u === cfg.who && vis(q) && !QM.some(m => m.n === q)), host = cfg.mark ? HB.marks.find(m => m.id === cfg.mark && vis(m)) : null; if (!n && !host) continue;   /* 人不在 → 記號留在地上 */
        for (const m of ms) if (m.x > -999) { m._ox = m.x; m.x = HID; }
        if (host) { if (!host._mg) { host._mg = 1; const r0 = host.run; host.run = () => { const now = HB.marks.filter(m => cfg.ids.includes(m.id)); talkMenu(cfg, now, r0); }; } }
        else if (n && !n._mg) { n._mg = 1; const f = () => talkMenu(cfg, HB.marks.filter(m => cfg.ids.includes(m.id)), null); n.fer = 1; n.onTalk = n.ferTalk = f; if (!n.name) n.name = cfg.name; } } } catch (e) {} }, 300);
  /* r3.438.0：神殿眾神很高 → 名牌往上（原本掛在腰上）；世界樹丘陵合戰中收起「傳送光」 */
  setInterval(() => { try { const HB = G.HUB; if (!HB || !HB.marks) return;
      if (SC.id === 'O04' || SC.id === 'O05') for (const m of HB.marks) if (/^ol_(athena|zeus|hermes|apollo|ares|hera|poseidon|artemis|god)/.test(m.id || '') && !m.lh) m.lh = 2.1;
      if (SC.id === 'G12') { const W = G.RGWAR && G.RGWAR.W && G.RGWAR.W(), on = !!(W && !W.done), gl = HB.marks.find(m => m.id === 'gdlight'); if (gl) { if (on && gl.x > -999) { gl._wx = gl.x; gl.x = HID; } else if (!on && gl._wx) { gl.x = gl._wx; gl._wx = 0; } } } } catch (e) {} }, 400);
  G.GDNPC = { MERGE };
})();
