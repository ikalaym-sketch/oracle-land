/* ==========================================================================
 * 檔案    : js/267_gdnpc.js
 * 版本    : r3.438.0  (2026-12-05)　港口字牌收進船長／與力／伊莎貝拉的對話；同一人兩個任務記號合在一起
 * 舊版    : r3.435.0  (2026-12-05)　同一人同時有任務版與居民版時，居民版先收起
 * 舊版    : r3.434.0  (2026-12-05)　任務委託人與其他人太近時自動錯開；小雪進圖疊到人時挪開
 * 舊版    : r3.433.0  (2026-12-05)　新增：外傳 NPC 整理
 * 說明    : ・聖露西亞港（E02）：「獵魔兌換」原本是塞拉旁邊另一個點 → 收進亞瑟本人（外傳二結束後，跟亞瑟說話可選「聊聊／獵魔兌換」）。
 * 依賴    : 245_vp_base（居民記號 vpres_n_ep_hunter_m）、256_items（vpk_shop、ITEMS.shopVP）、04_hub（HUB.marks）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, F = () => G.SAVE.data.flags;
  setInterval(() => { try { const HB = G.HUB; if (!HB || !HB.marks || SC.id !== 'E02' || SC.trans) return;
      if (HB.marks.some(m => m.id === 'vpk_shop')) HB.marks.forEach(m => { if (m.id === 'vpk_shop') { m.x = -9999; } });   /* 留著（移到畫面外），256 才不會一直補回 */
      const a = HB.marks.find(m => m.id === 'vpres_n_ep_hunter_m'); if (!a || a._shop || !F().vp_end) return; const r0 = a.run; a._shop = 1;
      a.run = () => G.DLG.start([{ who: '亞瑟', text: '……東方的劍士。有事？' }, { choice: [{ label: '聊聊', then: [{ do: () => r0() }] },
        { label: '獵魔兌換', then: [{ do: () => G.ITEMS && G.ITEMS.shopVP && G.ITEMS.shopVP() }] }, { label: '離開', then: [] }] }]); } catch (e) {} }, 500);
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
  const MERGE = { G06: [{ who: 'n_gd_captain', name: '船長', ids: ['gdback', 'tstrip', 'vptrip'], hi: '要去哪裡？船隨時可以開。' }, { who: 'n_gd_magistrate', name: '與力', ids: ['gdport'], hi: '港口最近……說來話長。' }],
    E02: [{ who: 'n_ep_isabella', name: '伊莎貝拉', ids: ['vptrip'], hi: '要出海嗎？', mark: 'vpres_n_ep_isabella' }] };
  const HID = -9999;
  const LBL = { tstrip: '往對馬・壹岐', vptrip: '搭伊莎貝拉的船', gdport: '問港口的近況' }; function strip(l, id) { return (SC.id === 'G06' && LBL[id]) || (id === 'vptrip' ? '出海' : String(l || '').replace(/^(船長|伊莎貝拉)・/, '')); }
  function talkMenu(cfg, ms, talk0) { const opts = []; for (const m of ms) { if (m.id === 'gdback') opts.push({ label: '回兩岸城', then: [{ do: () => { SC.trans = { t: 0, to: 'hub_city', at: null }; } }] }); else opts.push({ label: strip(m.label, m.id), then: [{ do: () => m.run && m.run() }] }); }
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
  /* r3.438.0：峽谷吊橋（G02）背景只畫了兩根橋柱 → 用程式畫一座吊橋（橋面木板＋扶手繩），人走在橋上不再像踩空氣 */
  const BR = { x0: 772, x1: 1318, y0: 560, y1: 562, sag: 9, top: 512 };
  function bridge(ctx) { const L = BR.x1 - BR.x0, yAt = x => { const t = (x - BR.x0) / L; return BR.y0 + (BR.y1 - BR.y0) * t + Math.sin(Math.PI * t) * BR.sag; };
    ctx.save(); ctx.lineCap = 'round';
    const rope = (dy, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); for (let x = BR.x0; x <= BR.x1; x += 8) { const t = (x - BR.x0) / L, y = BR.top + dy + Math.sin(Math.PI * t) * (BR.sag * 2.2); x === BR.x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); };
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); for (let x = BR.x0; x <= BR.x1; x += 8) ctx.lineTo(x, yAt(x) + 16); for (let x = BR.x1; x >= BR.x0; x -= 8) ctx.lineTo(x, yAt(x) + 26); ctx.fill();
    for (let x = BR.x0 + 4; x < BR.x1 - 4; x += 13) { const y = yAt(x); ctx.fillStyle = (Math.floor(x / 13) % 3) ? '#6e4c2c' : '#7d5732'; ctx.fillRect(x - 5, y - 4, 11, 13); ctx.fillStyle = 'rgba(255,230,190,0.18)'; ctx.fillRect(x - 5, y - 4, 11, 3); ctx.strokeStyle = '#2e2014'; ctx.lineWidth = 1; ctx.strokeRect(x - 5, y - 4, 11, 13); }
    rope(42, '#5a4630', 3); ctx.strokeStyle = '#8a7350'; ctx.lineWidth = 1.5;
    for (let x = BR.x0 + 30; x < BR.x1 - 20; x += 46) { const t = (x - BR.x0) / L; ctx.beginPath(); ctx.moveTo(x, BR.top + Math.sin(Math.PI * t) * BR.sag * 2.2); ctx.lineTo(x, yAt(x) - 4); ctx.stroke(); }
    rope(0, '#b89b6a', 2.5); ctx.restore(); }
  (function hb(n) { if (!G.drawLoot) { if ((n || 0) < 300) setTimeout(() => hb((n || 0) + 1), 50); return; }
    const d0 = G.drawLoot; G.drawLoot = function (Z) { try { if (SC.id === 'G02' && G.ctx) bridge(G.ctx); } catch (e) {} return d0.apply(this, arguments); }; })();
  G.GDNPC = { MERGE, BR };
})();
