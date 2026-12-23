/* ==========================================================================
 * 檔案    : js/206_hitreact.js
 * 版本    : r3.835.0  (2026-12-24)　鐵砲、和弓 24 招重做（走位、躍起、翻滾、爆炸地裂、命中加寬、每把只留一招反擊）；貼身開槍打空修正；沉蓄、一點突改 0.75 秒蓄滿；勾玉屬性攻擊卡頓修正
 * 舊版    : r3.340.0  (2026-12-01)　合戰改版＋全遊戲減負：分批出兵（3/4/5 隻、死光即出否則 10 秒、場上上限 26）、範圍命中合併效果、左下面板五頁（建兵令略升）、建築資訊小卡（轉向）、建造時鏡頭拉遠、兵糧所改救護所；霧帶低解析合成、色調快取、自動畫質、可走判定快取
 * 舊版    : r3.316.0  (2026-12-01)　主角打擊感：揮擊前衝拉長、命中頂入壓扁、回彈收招；命中時刀光定住；舊式招刀光提早
 * 舊版    : r3.315.0  (2026-12-02)　受擊反應（打擊感第 2 點）：一般妖怪、人類士兵、頭目全部適用
 * 說明    : 1. 每一下都有反應：被打的方向往後仰、身體被推開一點、壓扁再彈回，回正時會「盪過頭」再回來（阻尼彈簧）。
 *              輕擊小、重擊大、會心再大；同一隻連續被打會疊加但有上限。每次幅度帶 ±20% 變化，避免每下都一樣。
 *           2. 有受擊動作的新圖（第 1 批妖怪、人類士兵）：受擊動作整段壓在 0.33 秒內播完（原本只播到前半、盪回來的部分被切掉）。
 *           3. 最後一擊：命中停頓加長、畫面震動、屍體多飛一點；沒有倒地動作的舊圖改成往後倒下（原本直接淡出）。
 *           4. 頭目：每下都有小幅反應（體型越大越小），重擊、破韌更明顯；出招中只抖不仰，不影響判定。
 *           ・只改畫法（畫的時候套位移、旋轉、縮放），不改判定、位置與血量。
 *           ・效能：只有正在反應的敵人才計算（每隻一個小物件），反應結束就刪掉。
 * 依賴    : 03_actors（damageOni／drawOni／oniStep 的 hurt 計時）、26_boss（drawOni → drawUnit、e.bb）、139_foeai（原本的重擊後仰已停用，改由本模組處理）
 * ========================================================================== */
(function () {
  'use strict';
  const SC = G.SC, HH = () => G.HERO_H, S = y => SC.depth(y), rnd = (a, b) => a + Math.random() * (b - a);
  const HR = G.HREACT = { on: true, K: { lean: 0.13, push: 0.07, sq: 0.07, big: 2.0, crit: 1.4, boss: 0.45, maxP: 2.6, tau: 9, w: 0.42 } };
  const hasRec = (e, a, b) => { const u = G.enemyUnit && !e.bb ? G.enemyUnit(e.type) : null; return !!(u && u.act && (u.act[a] || (b && u.act[b]))); };
  /* 受擊：記下方向與力道（疊加有上限） */
  function kick(e, pow, dir) { const r = e._hr; if (r && G.t - r.t0 < 8) { r.p = Math.min(HR.K.maxP, r.p * 0.6 + pow); r.t0 = G.t; r.d = dir; r.v = rnd(0.8, 1.2); return; } e._hr = { t0: G.t, p: Math.min(HR.K.maxP, pow), d: dir, v: rnd(0.8, 1.2) }; }   /* 時間用 G.t（不受畫面更新率影響） */
  (function hkDm() { if (!G.damageOni || !G.BOSS) return setTimeout(hkDm, 60);
    const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      if (!e || e.st === 'dead' || !HR.on || G.AOE) return d0.apply(this, arguments);
      const h0 = e.hp, n0 = G.NUMS.length, r = d0.apply(this, arguments); if (!(e.hp < h0)) return r;
      const src = (opt && opt.party && opt.party.x !== undefined) ? opt.party : G.H, dir = Math.sign(e.x - src.x) || -(e.face || 1), nn = G.NUMS[G.NUMS.length - 1], crit = G.NUMS.length > n0 && nn && nn.crit;
      let pow = (big ? HR.K.big : 1) * (crit ? HR.K.crit : 1); if (e.bb) pow *= HR.K.boss / Math.max(1, (e.size || 1) * 0.8);
      e.lean = 0;   /* 139 舊的重擊後仰改由這裡處理 */
      if (e.st === 'dead' || e.hp <= 0) { /* 最後一擊（連續擊殺時 0.33 秒內只停頓一次，避免卡頓） */ if (!G.EXTD(opt) && G.t - (HR.kT || -99) > 20) { HR.kT = G.t; G.hitstop = Math.max(G.hitstop || 0, big ? 9 : 6); } SC.shake = Math.max(SC.shake || 0, big ? 7 : 4);
        if (!e.bb) { e.kb = (e.kb || dir * 3) * 1.8; e._fall = hasRec(e, 'death', 'fall') ? 0 : dir; } kick(e, pow * 1.3, dir); return r; }
      kick(e, pow, dir); return r; };
    /* 畫：以腳底為支點往後仰＋推開＋壓扁，阻尼彈簧回正（盪過頭再回來） */
    const dw = G.drawOni; G.drawOni = function (e) { const r0 = e && e._hr, fall = e && e.st === 'dead' && e._fall;
      if (!e || (!r0 && !fall)) return dw.apply(this, arguments);
      const ctx = G.ctx, K = HR.K, k = HH() * S(e.y) * Math.min(1.6, e.ratio || e.size || 1); let a = 0, ox = 0, sx = 1, sy = 1;
      if (r0) { const t = G.t - r0.t0, env = Math.exp(-t / K.tau), osc = Math.cos(t * K.w), p = r0.p * r0.v, atk = e.bb ? !!e.mv : e.st === 'atk';
        a = r0.d * K.lean * p * env * osc * (atk ? 0.25 : 1); ox = r0.d * K.push * p * k * env * Math.max(0, osc);
        const q = t < 3 ? t / 3 : Math.exp(-(t - 3) / 4); sx = 1 - K.sq * p * q * 0.7; sy = 1 + K.sq * p * q * 0.5;
        if (atk) ox *= 0.4; if (t > K.tau * 5) e._hr = null; }
      if (fall) { const q = Math.min(1, (e.t || 0) / 14), eo = 1 - Math.pow(1 - q, 3); a += fall * 1.25 * eo; ox += fall * k * 0.12 * eo; }
      ctx.save(); ctx.translate(e.x + ox, e.y); if (a) ctx.rotate(a); if (sx !== 1 || sy !== 1) ctx.scale(sx, sy); ctx.translate(-e.x, -e.y);
      const nb = !e.bb && G.oniBar; if (nb) e._nobar = 1;   /* 血條不跟著歪：身體畫完再另外畫 */
      try { return dw.apply(this, arguments); } finally { ctx.restore(); if (nb) { e._nobar = 0; try { G.oniBar(e); } catch (x) {} } } }; })();
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { for (const e of G.E || []) e._hr = null; return en0.apply(this, arguments); }; })();
})();
