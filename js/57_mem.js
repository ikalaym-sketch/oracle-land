/* ==========================================================================
 * 神諭之地 重製版 — 57_mem.js
 * Version : r3.455.0  (2026-12-01)　地圖→圖集清單（215 張地圖，測試程式逐張跑出）：進圖、走近出口先載，回收跳過
 * 舊版    : r3.452.0  (2026-12-01)　所有地圖自動登記：記下每張圖畫過的頭目／劇情美術圖集，進圖先載、回收跳過
 * 舊版    : r3.451.0  (2026-12-01)　圖集被記憶體回收後自動重載（舊參照改畫新圖）；場景必備圖集登記（G11/G12/G13 不回收、進場先載）；小型敵攻擊 75% 折扣拿掉
 * 舊版    : r3.360.0  (2026-12-01)　修正：名牌／對話文字被底框蓋住（場景文字改回 2D）；畫布清空也會更新 WebGL 貼圖；頭目失控結束、換地圖、場上無敵人 2 秒時清掉妖怪招式殘留；離開妖怪村時失控事件一併結束；預載下一張地圖的城鎮 NPC；NPC 圖集不再被記憶體回收、城鎮 NPC 保留上限 14→28
 * 舊版    : r3.271.0  (2026-11-30)　小雪的圖集不回收（被回收後先畫舊立繪，畫面上像忽然變小）
 * 舊版    : r3.17.1  (2026-11-14)
 * 變更    : r3.17.1 新增。記憶體回收：手機上長時間換圖後，敵人／路人／頭目的圖集一直累積（實測 14 次換圖約 52 百萬像素、解碼後約 200MB），
 *           手機瀏覽器會直接把頁面收掉（黑屏後回到首頁、沒有錯誤畫面）。改為每次換場後，把進入新場景後沒畫過（或 60 秒內沒畫過）的
 *           敵人（e_）、路人（n_）、頭目（b_）與非目前武器（w_）圖集釋放；總量低於 16 百萬像素時不動。
 *           保留：目前武器、共用特效、道具／佈景（pr_）、夥伴（p_）、介面；之後需要時會自動重新載入。
 * 依賴    : 12_anim（G.ANIM.load／draw／free）、06_story_ch1（G.STORY.onEnter／later）。
 * ========================================================================== */
'use strict';
(function () {
  const A = G.ANIM, KEEP_MS = 60000, BUDGET = 16e6; let enterT = 0;
  const KEEP = new Set(['n_xue']);   /* r3.271.0：小雪常駐（被回收時會先用舊立繪頂替，看起來忽然變小） */
  const now = () => performance.now();
  /* r3.451.0：模組自己存著的舊圖集（已被回收）→ 畫的時候改用重新載入的那份；還沒載好就先觸發載入、這格不畫 */
  const f0 = A.free; A.free = function (key) { const u = A.U[key]; if (u) u.freed = 1; return f0.call(A, key); };
  const fresh = u => { if (!u || !u.freed) return u; const n = A.U[u.key]; if (n && n.ready) return n; if (!n && !u._rl) { u._rl = 1; Promise.resolve(A.load(u.key)).catch(() => {}).then(() => { u._rl = 0; }); } return null; };
  /* r3.452.0：每張地圖自動記下「在這裡畫過的頭目／劇情美術圖集（b_；一般妖怪照地圖怪物清單）」（存在瀏覽器），之後進這張圖先載、回收時跳過——所有地圖都適用，不用逐張手動登記 */
  const LK = 'ol_scene_use', USE = (() => { try { return JSON.parse(localStorage.getItem(LK) || '{}'); } catch (x) { return {}; } })(); let dirty = 0;
  const learn = u => { const id = G.SC.id; if (!id || u._us === id || !/^b_/.test(u.key || '')) return; u._us = id; const L = USE[id] || (USE[id] = []); if (!L.includes(u.key)) { L.push(u.key); if (L.length > 12) L.shift(); dirty = 1; } };
  const d0 = A.draw; A.draw = function (u, ...r) { u = fresh(u); if (!u) return; u.lu = now(); learn(u); return d0.call(A, u, ...r); };
  /* r3.451.0：場景必備圖集登記——pin(fn)：fn() 回傳這張圖現在一定要有的圖集；回收時跳過，進場時先載 */
  /* r3.455.0：地圖→圖集清單（a/scene_assets.json，測試程式逐張地圖跑一遍產生；含人物、物件、妖怪、頭目）。進圖先載、回收跳過 */
  let MAN = {}; fetch('a/scene_assets.json?v=' + G.VER).then(r => r.ok ? r.json() : {}).then(j => { MAN = j || {}; }).catch(() => {});
  const PINS = []; const pinned = (id) => { id = id || G.SC.id; const s = new Set((USE[id] || []).concat(MAN[id] || [])); if (id === G.SC.id) for (const f of PINS) { try { for (const k of f() || []) s.add(k); } catch (x) {} } return s; };
  const l0 = A.load; A.load = function (key, ...r) { const p = l0.call(A, key, ...r); Promise.resolve(p).then(u => { if (u) u.lu = now(); }, () => 0); return p; };
  const px = u => (u.imgs || []).reduce((s, im) => s + (im ? (im.naturalWidth || im.width || 0) * (im.naturalHeight || im.height || 0) : 0), 0);
  function trim() { const U = A.U, cur = 'w_' + G.WPN.curId(), t = now(); let tot = 0; for (const k in U) tot += px(U[k]); if (tot < BUDGET) return 0;
    const foes = new Set(((G.SC.def && G.SC.def.foes) || []).map(f => 'e_' + f).concat(['e_akaoni'])); for (const k of pinned()) foes.add(k);
    const L = Object.keys(U).filter(k => /^(e_|b_|w_)/.test(k) && k !== cur && !KEEP.has(k) && !foes.has(k) && U[k].ready && ((U[k].lu || 0) < enterT || t - (U[k].lu || 0) > KEEP_MS)).sort((a, b) => (U[a].lu || 0) - (U[b].lu || 0));
    let n = 0; for (const k of L) { if (tot < BUDGET) break; tot -= px(U[k]); A.free(k); if (k.startsWith('w_')) A.wpnLRU = A.wpnLRU.filter(x => x !== k); n++; }
    return n; }
  G.MEM = { trim, fresh, pin: f => PINS.push(f), pinned, total: () => { let s = 0; for (const k in A.U) s += px(A.U[k]); return s; } };
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { enterT = now(); if (dirty) { dirty = 0; try { localStorage.setItem(LK, JSON.stringify(USE)); } catch (x) {} } en0(id); for (const k of pinned()) if (!A.U[k]) Promise.resolve(A.load(k)).catch(() => {}); else if (G.GLR && G.GLR.warm) A.U[k].imgs.forEach(G.GLR.warm); G.STORY.later(90, trim); };   // 換場 1.5 秒後（新圖已開始載入）再回收
})();
