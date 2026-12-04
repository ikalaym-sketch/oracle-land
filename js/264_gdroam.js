/* ==========================================================================
 * 檔案    : js/264_gdroam.js
 * 版本    : r3.426.0  (2026-12-05)　新增：外傳野外地圖常駐出怪；世界樹丘陵合戰期間收起三扇門
 * 說明    : ・北歐（G01～G05、G07～G09、G12～G16）、對馬・壹岐（T01～T06）、古堡王座廳（E06）：
 *             這張圖沒有任務步驟、沒有頭目戰、沒有合戰時，進圖約 1 秒後開始出怪（地圖等級照該圖）。
 *             港口、神殿、奧丁大廳、水晶殿維持安全區。吸血鬼 E03～E05、希臘 O01～O03 原本就有（245、252），不重複。
 *           ・對馬・壹岐原本要 ts_end 之後才出怪 → 改成隨時（沒有劇情在這張圖時）。
 *           ・G12 世界樹丘陵：英靈合戰進行中，地上往 G14／G15／G16 的三個傳點（含箭頭）先收起來，打完再出現。
 * 依賴    : 02_scene（autoSpawn、lock）、225_gaiden（北歐怪物）、239_ts_oni、245_vp_base、235_rg_war（G.RGWAR）、53_quest、26_boss
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, F = () => G.SAVE.data.flags;
  const V = ['gd_draugr', 'gd_lost_soul'], BR = ['gd_draugr', 'gd_ulfhednar'], FR = ['gd_dark_elf', 'gd_volva', 'gd_ulfhednar'], PL = ['gd_draugr', 'gd_ulfhednar', 'gd_einherjar_axe'],
    CO = ['gd_sea_wyrmling', 'gd_draugr'], SH = ['gd_einherjar_sword', 'gd_draugr', 'gd_ulfhednar'], LY = ['gd_draugr', 'gd_ulfhednar', 'gd_dark_elf', 'gd_einherjar_sword'];
  const FOES = { G01: V, G02: BR, G03: PL, G04: FR, G05: PL, G07: CO, G08: SH, G09: LY, G12: LY, G13: LY, G14: CO, G15: CO, G16: LY,
    T01: ['ts_yuan_spear', 'ts_yuan_bow', 'ts_yuan_bomb', 'skel'], T02: ['qiongqi', 'taowu', 'ts_yuan_spear', 'ts_yuan_bow'], T03: ['hundun', 'xingtian', 'ts_yuan_spear', 'ts_yuan_bomb'],
    T04: ['hone_onna', 'fuhai', 'ts_yuan_spear', 'ts_yuan_bow'], T05: ['skel', 'gashadokuro', 'hanba', 'skelred'], T06: ['gaki', 'onryo', 'taotie', 'gaki'],
    E06: ['vp_knight', 'vp_gargoyle', 'vp_bats'] };
  const war = () => { const W = G.RGWAR && G.RGWAR.W && G.RGWAR.W(); return !!(W && !W.done); };
  const busy = id => { const Q = G.QST; if (Q && Q.L.some(q => { const s = Q.cur(q.id); return s && s.map === id && s.t !== 'fn'; })) return true;
    if (Q && Q.hold) return true; if (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) return true; if (id === 'G12' && war()) return true; if (G.KASSEN && typeof G.KASSEN.on === 'function' && G.KASSEN.on()) return true; return false; };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); const L = FOES[id]; if (!L) return r;
    try { G.ASSET.enemies(L); } catch (e) {}
    G.STORY.later(70, () => { if (SC.id !== id) return; const t0 = G.t; const wait = () => { if (SC.id !== id) return; if (!L.every(k => G.enemyUnit(k)) && G.t - t0 < 600) return G.STORY.later(20, wait);
        if (busy(id)) return; const d = SC.def; if (d.foes && d.foes.length && !d.safe) return;   /* 別的模組已經接手 */
        d.foes = L.slice(); d.safe = false; d.spawn = [3, 5]; if (!G.E.some(e => e.st !== 'dead')) SC.autoSpawn(); };
      wait(); });
    return r; };
  /* 世界樹丘陵：合戰中收起三扇門 */
  const GATES = ['p14', 'p15', 'p16'], WMSG = '英靈合戰進行中，門被大軍擋住了';
  setInterval(() => { try { if (SC.id !== 'G12' || !SC.lock) return; const on = war();
      for (const k of GATES) { if (on) SC.lock[k] = WMSG; else if (SC.lock[k] === WMSG) SC.lock[k] = null; } } catch (e) {} }, 300);
  G.GDROAM = { FOES, busy };
})();
