/* ==========================================================================
 * 檔案    : js/265_gdlv.js
 * 版本    : r3.429.0  (2026-12-05)　新增：外傳地圖等級跟著主角（有下限、不超過原設計）
 * 說明    : ・外傳第八章就能開，原本固定等級（北歐 60～100、對馬 92～100、吸血鬼 104～112、希臘 112～120）太高。
 *           ・改成：地圖等級＝主角等級＋2，夾在「下限」與「原設計等級」之間。
 *             下限：北歐 60、對馬 64、吸血鬼 66、希臘 68（第八章左右可以打）；主角等級夠高時回到原設計，不會變簡單。
 *           ・用 getter 接管 scene.lv：別的模組寫入（252 希臘野外、245 吸血鬼）會存成設計值，讀出時一樣換算。
 *           ・頭目照原規則（max(地圖, 主角+2)），難度加成照 139_foeai。
 * 依賴    : 01_assets（G.ASSET.boot）、02_scene（SC.enter）、16_growth（RPG.d().lv）
 * ========================================================================== */
'use strict';
(function () {
  const RE = /^[GTEO]\d\d$/, FLOOR = { G: 60, T: 64, E: 66, O: 68 };
  const hero = () => { try { return (G.RPG && G.RPG.d() && G.RPG.d().lv) || 1; } catch (e) { return 1; } };
  function fix() { const S = G.D && G.D.scenes; if (!S) return;
    for (const id in S) { const d = S[id]; if (!RE.test(id) || !d || d._lvfix) continue; let base = d.lv || FLOOR[id[0]];
      Object.defineProperty(d, 'lv', { configurable: true, enumerable: true, get() { const f = Math.min(FLOOR[id[0]], base); return Math.max(f, Math.min(base, hero() + 2)); }, set(v) { if (v) base = v; } });
      Object.defineProperty(d, '_lvfix', { value: 1 }); d._lvBase = () => base; } }
  const b0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => b0().then(r => { try { fix(); } catch (e) { console.warn('gdlv', e); } return r; });
  const en0 = G.SC.enter.bind(G.SC); G.SC.enter = function () { try { fix(); } catch (e) {} return en0.apply(this, arguments); };
  G.GDLV = { fix, FLOOR };
})();
