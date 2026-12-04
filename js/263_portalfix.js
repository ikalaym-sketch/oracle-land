/* ==========================================================================
 * 檔案    : js/263_portalfix.js
 * 版本    : r3.425.0  (2026-12-05)　新增：外傳傳點落點修正（吸血鬼 E01～E06、希臘 O01～O05）
 * 說明    : ・引擎的規則：從 A 走到 B，落點＝B 那個「通往 A」的傳點的 arrival（落點寫在自己這張圖）。
 *           ・吸血鬼篇、希臘篇的地圖資料把 arrival 寫成「目標圖的落點」（反過來）→ 進圖會落在另一頭，
 *             甚至直接站進另一個傳點（E04→E05 落在城門口，馬上又被送進 E06）。
 *           ・修正：這兩篇的傳點，落點改成對方圖上寫給自己的那一個；沒有回程傳點的（O01～O03→O04、O04→E01）改用傳點自己寫的目標落點。
 * 依賴    : 02_scene（SC.checkPortals／enter）、01_assets（G.ASSET.boot）、247_vp_story、254_ol_story（場景資料）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, RE = /^[EO]\d\d$/;
  function fix() { const S = G.D.scenes; if (!S) return;
    const ids = Object.keys(S).filter(i => RE.test(i)); if (!ids.length || S[ids[0]]._pfix) return;
    const orig = {}; for (const id of ids) for (const q of S[id].portals || []) if (q.arrival) { orig[id + '>' + q.to] = q.arrival.slice(); q._tgt = q.arrival.slice(); }
    for (const id of ids) { S[id]._pfix = 1; for (const q of S[id].portals || []) { const t = orig[q.to + '>' + id]; if (t) q.arrival = t; } } }
  const b0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => b0().then(r => { try { fix(); } catch (e) { console.warn('portalfix', e); } return r; });
  const en0 = SC.enter.bind(SC); SC.enter = function (id) { try { fix(); } catch (e) {} return en0.apply(this, arguments); };
  /* 沒有回程傳點時（落點會是 null → 目標圖起點），改用傳點自己寫的目標落點 */
  const cp0 = SC.checkPortals.bind(SC); SC.checkPortals = function () { const had = this.trans; const r = cp0(); const T = this.trans;
    if (!had && T && !T.at && this.def && RE.test(this.id)) { const q = (this.def.portals || []).find(p => p.to === T.to && p._tgt); if (q) T.at = q._tgt.slice(); }
    return r; };
  G.PFIX = { fix };
})();
