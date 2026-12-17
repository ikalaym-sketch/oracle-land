/* ==========================================================================
 * 檔案    : js/266_hwrcast.js
 * 版本    : r3.793.0  (2026-12-17)　封城～奪回作戰期間居民也不在城裡
 * 舊版    : r3.432.0  (2026-12-05)　新增：兩岸城清理期（戰損圖）不站一般居民
 * 說明    : ・198 的設定：奪回之後、「復興・其一」完成前（flags.hwr＜1）是清理期，城裡只有守城的人（孫六、冬馬、文也、景綱）＋鍛冶、傳送役；其他人在神社避難。
 *           ・但各章支線完成後的「後日」居民（53 的 after2：多吉、阿常婆婆、鷺狐……共十幾位）照樣站在城裡 → 戰損的城擠滿人。
 *           ・修正：清理期進兩岸城時，after2 在兩岸城、又不是守城那幾位的，先收起來；重建期以後放回。
 * 依賴    : 53_quest（Q.L、after2）、157_hubwar（HW.phase）、198_hubrestore（G.HWR3.stage）、02_scene（SC.enter）
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST, SC = G.SC; if (!Q || !SC) return;
  const KEEP = /^(文也|冬馬|巡檢孫六|綾小路景綱|景綱)$/;
  /* r3.793.0：封城～奪回作戰期間（sealed／w6／base／battle）也一樣——居民都在神社避難，城裡只留攻防篇的人 */
  const ruin = () => { try { const p = G.HW && G.HW.phase(); return /^(sealed|w6|base|battle)$/.test(p) || (p === 'retaken' && G.HWR3 && G.HWR3.stage() < 1); } catch (e) { return false; } };
  function sync() { const r = ruin(); for (const q of Q.L) { const a = q.after2 || q._a2; if (!a || a.map !== 'hub_city' || KEEP.test(a.name || '')) continue;
      if (r && q.after2) { q._a2 = q.after2; q.after2 = null; } else if (!r && q._a2) { q.after2 = q._a2; q._a2 = null; } } }
  const en0 = SC.enter.bind(SC); SC.enter = function () { try { sync(); } catch (e) {} return en0.apply(this, arguments); };
  G.HWRCAST = { sync, ruin };
})();
