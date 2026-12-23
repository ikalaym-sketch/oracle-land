/* ==========================================================================
 * 檔案    : js/279_ally_power.js
 * 版本    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.460.0  (2026-12-05)　新增：支援友軍跟主角「實際戰力」走
 * 說明    : 友軍分兩類——
 *           一、支援友軍（跟著主角走）：友軍頭目（妖怪村支援、命運女神、劇情友軍頭目，26_boss allyStart 的 e.ally）、
 *               英靈降臨的英靈戰士（257 EIN，_ein）、劇情助陣（87 ALLY.cameo）。→ 本檔處理。
 *           二、地圖友軍（屬於地圖／戰場）：合戰士兵、丘陵英靈、希格倫主帥、劇情護衛 → 照地圖等級（各自檔案），本檔不動。
 *           夥伴（49）有自己的等級、技能樹、裝備；r3.832.0 起傷害再 × 主角實際加成 r × PKC（原本後期只剩主角的 2～6%，目標每位約 15～25%）。
 *           算法：
 *           ・主角實際加成倍率 r：記錄主角最近 20 下（非夥伴、沒打死的）實際傷害 ÷（面板攻擊 × 招式倍率 × 防禦係數），
 *             裝備增傷、勾玉、符文、暴擊、加攻狀態都會反映在 r 裡（限 1～8）。
 *           ・友軍一下 ＝ 面板攻擊 × r × 招式等級 × 角色係數（打頭目 ×0.7）；暴擊已含在 r，友軍不另外擲暴擊。
 *             招式等級＝頭目原本的招式倍率限在 1～2.5（輕招 1、大招 2～2.5）。
 *             角色係數：頭目級 0.8、英靈戰士 0.5（不看原本 2.2）、劇情助陣 1.0。
 *           ・取代 278 的「丘陵合戰助戰 ×2」（278 改為空檔）。
 * 依賴    : 03_actors（damageOni，掛在最外層：3 秒後才包）、26_boss、257_eqskill、87_story2（ALLY.cam）
 * ========================================================================== */
'use strict';
(function () {
  const AP = G.ALLYPOW = { r: 2, L: [] };
  const PKC = { shiro: 1.25, hayate: 0.9, kuzuha: 1.2, ibaraki: 1, shion: 1.25, yorimitsu: 0.75, takemikazuchi: 0.75, enno: 0.8 };   /* 補血、坦的夥伴補多一點，攻擊型少一點 */
  const push = v => { const L = AP.L; L.push(v); if (L.length > 20) L.shift(); AP.r = Math.max(1, Math.min(8, L.reduce((a, b) => a + b, 0) / L.length)); };
  setTimeout(function hk() { if (!G.damageOni || !G.RPG) return setTimeout(hk, 200); const d0 = G.damageOni;
    G.damageOni = function (e, mult, big, fc, opt) { const P = opt && opt.party;
      if (!P) {   /* 主角出手：量實際加成倍率 */
        if (!e || e.st === 'dead' || !(mult > 0)) return d0.apply(this, arguments); const h0 = e.hp, S = G.RPG.S, def = e.def || 0; G._calk = 1;
        const r = d0.apply(this, arguments); const dd = h0 - e.hp; if (dd > 0 && e.hp > 0 && S && S.atk > 0 && !(G.CHEAT && G.CHEAT.on && G.CHEAT.on.kill)) push(dd / (S.atk * mult * (G._calk || 1) * (1 - def / (def + 80)))); return r; }   /* r3.832.0：扣掉武器／武技校正（131），只留加成 */
      const cam = G.ALLY && G.ALLY.cam && G.ALLY.cam.includes(P), kind = P._ein ? 0.5 : (P.ally && P.allyU) ? 0.8 : cam ? 1.0 : 0;
      if (!kind && e && PKC[P.id] && G.PARTY && G.PARTY.list.includes(P)) { const a = Array.prototype.slice.call(arguments); a[1] = mult * AP.r * PKC[P.id]; return d0.apply(this, a); }
      if (!kind || !e) return d0.apply(this, arguments);
      const S = G.RPG.S, bossT = !!(e.bb || e.boss);
      let lvl; if (P._ein) lvl = 1; else if (P.ally && P.allyU) lvl = mult / 1.2 / (bossT ? 0.5 : 1); else lvl = mult;   /* 還原頭目原本招式倍率 */
      lvl = Math.max(1, Math.min(2.5, lvl || 1));
      const m2 = lvl * kind * AP.r * (bossT ? 0.7 : 1), o2 = Object.assign({}, opt, { atk: (S && S.atk) || opt.atk, crit: 0, critD: 100 });
      return d0.call(this, e, m2, big, fc, o2); }; }, 3000);
})();
