/* ==========================================================================
 * 檔案    : js/301_gdfoes.js
 * 版本    : r3.511.0  (2026-12-07)　新增：外傳地圖不再冒出日本的赤鬼
 * 說明    : 外傳地圖（吸血鬼 E、希臘 O／E01、對馬 T）的場景 foes 是空的（出怪由各篇自己管），
 *           但物件（壺、石像、封印石）、事件補怪、任務補怪在 foes 空時都退回 'akaoni' → 黑松林等地出現赤鬼。
 *           這裡在生怪入口把「赤鬼／未指定」換成這張圖自己的怪（已載好的）。
 * 依賴    : 03_actors（G.spawnOni、G.enemyUnit）、245_vp_base、252_ol_field（G.OLF.P）、239_ts_oni
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC;
  const BASE = { E03: ['vp_villager_m', 'vp_villager_f', 'vp_bats'], E04: ['vp_werewolf', 'vp_ghoul', 'vp_bats'], E05: ['vp_knight', 'vp_gargoyle', 'vp_bats'], E06: ['vp_knight', 'vp_bats'],
    T01: ['ts_yuan_spear', 'ts_yuan_bow', 'ts_yuan_bomb', 'skel'], T02: ['qiongqi', 'taowu', 'ts_yuan_spear', 'ts_yuan_bow'], T03: ['hundun', 'xingtian', 'ts_yuan_spear', 'ts_yuan_bomb'],
    T04: ['hone_onna', 'fuhai', 'ts_yuan_spear', 'ts_yuan_bow'], T05: ['skel', 'gashadokuro', 'hanba', 'skelred'], T06: ['gaki', 'onryo', 'taotie', 'gaki'] };
  const pool = id => { const P = G.OLF && G.OLF.P; if (P && P[id] && P[id].foes) return P[id].foes; return BASE[id] || null; };
  (function hk() { if (!G.spawnOni || !G.enemyUnit) return setTimeout(hk, 60); const s0 = G.spawnOni;
    G.spawnOni = function (x, y, delay, lv, type) { if (!type || type === 'akaoni') { const L = pool(SC.id); if (L) { const ok = L.filter(t => G.enemyUnit(t)); if (ok.length) arguments[4] = ok[Math.floor(Math.random() * ok.length)]; else { try { G.QST.load(L); } catch (x) {} const e = s0.apply(this, arguments); if (e) { e.hp = 0; e.st = 'dead'; e.t = 999; e.alpha = 0; e.noLoot = 1; e._gdSkip = 1; } return e; } } }   /* 還沒載好：這隻直接收掉（不出赤鬼；回傳物件讓呼叫端照常） */
      return s0.apply(this, arguments); }; })();
  /* 進圖就先載這張圖的怪（不然第一批還沒載好，又退回赤鬼） */
  (function he() { if (!SC.enter || !G.QST || !G.QST.load) return setTimeout(he, 80); const e0 = SC.enter;
    SC.enter = function (id) { const r = e0.apply(this, arguments); try { const L = pool(id); if (L) G.QST.load(L); } catch (x) {} return r; }; })();
  G.GDFOES = { pool };
})();
