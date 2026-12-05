/* ==========================================================================
 * 檔案    : js/276_hitfx_cap.js
 * 版本    : r3.447.0  (2026-12-05)　新增：主角一下打中很多隻時，特效與數字只給最近的 4 隻
 * 說明    : ・實測：一刀打中 12 隻 → 同一格新增約 50 個刀光／火花、33 個傷害數字、85 團地面揚塵，每隻還要做白閃剪影 → 卡頓。
 *           ・做法：每格記下主角打中的敵人；這一格結束時，依離主角遠近排序，只留最近 4 隻的
 *             傷害數字（G.NUMS）、火花與刀光（G.VX.L、G.FX）、揚塵（MAPFX.puffs）；其他隻的這些都拿掉、白閃取消。
 *           ・傷害照算、擊退照算，只減畫面效果。夥伴、士兵、英靈的攻擊不受影響。
 * 依賴    : 09_main（G.step）、03_actors（damageOni、G.NUMS、G.FX）、76_vfx（G.VX.L）、217_mapfx（MAPFX.puffs）
 * ========================================================================== */
'use strict';
(function () {
  const N = 4, R = 46;
  let hit = null, base = null;
  const arrs = () => [G.NUMS, G.FX, G.VX && G.VX.L, G.MAPFX && G.MAPFX.puffs];
  (function hk() { if (!G.step || !G.damageOni || !G.VX) return setTimeout(hk, 100);
    const dm = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (hit && e && !(opt && opt.party) && !hit.includes(e)) hit.push(e); return dm.apply(this, arguments); };
    const st0 = G.step; G.step = function () { if (G.mode !== 'play') return st0.apply(this, arguments); hit = []; base = arrs().map(a => a ? a.length : 0);
      const r = st0.apply(this, arguments);
      try { if (hit.length > N) { const H = G.H; hit.sort((a, b) => Math.hypot(a.x - H.x, a.y - H.y) - Math.hypot(b.x - H.x, b.y - H.y)); const keep = hit.slice(0, N), drop = hit.slice(N);
          const near = o => { if (!o || o.x === undefined) return true; return keep.some(e => Math.abs(o.x - e.x) < R && Math.abs((o.y || e.y) - e.y) < G.HERO_H * 2.2); };
          const farD = o => o && o.x !== undefined && drop.some(e => Math.abs(o.x - e.x) < R && Math.abs((o.y || e.y) - e.y) < G.HERO_H * 2.2);
          arrs().forEach((a, i) => { if (!a) return; for (let j = a.length - 1; j >= base[i]; j--) { const o = a[j]; if (farD(o) && !near(o)) a.splice(j, 1); } });
          for (const e of drop) e.flash = 0; } } catch (x) {}
      hit = null; return r; }; })();
})();
