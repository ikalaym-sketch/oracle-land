/* ==========================================================================
 * 檔案    : js/280_wev_gate.js
 * 版本    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.845.0  (2026-12-25)　攻寨 8 場、引導合戰 2 場、26 張半身像
 * 舊版    : r3.462.0  (2026-12-05)　新增：世界事件出現時機
 * 說明    : ・第一章（主線還在第 1 章）不出世界事件；測試頁（test.html）照常出，方便測試。
 *           ・世界事件／世界頭目的「出現提示」橫幅：對話中、換場中、合戰中、頭目戰中、場上有敵人時不跳，
 *             先記著，等沒有戰鬥、沒有對話時再跳（同時右上「事件」頁本來就會閃）。超過 3 分鐘還沒機會跳就不跳了。
 * 依賴    : 22_event／140_events（EV.world）、52_hub（HUB.cur）、04_ui（UI.banner）、161_hud2（事件頁閃爍）
 * ========================================================================== */
'use strict';
(function () {
  const TEST = /test\.html$/.test(location.pathname);
  const gated = () => !TEST && G.HUB && G.HUB.cur && G.HUB.cur() < 2;
  (function hk() { const EV = G.EV; if (!EV || !EV.world || !G.HUB || !G.UI || !G.UI.banner) return setTimeout(hk, 100);
    const w0 = EV.world; EV.world = function () { if (gated()) return { k: null, until: Date.now() + 60000 }; return w0.apply(this, arguments); };
    const war = () => (G.CAMP && G.CAMP.on) || (G.KASSEN && G.KASSEN.on && G.KASSEN.c && !G.KASSEN.c.done) || (G.RGWAR && G.RGWAR.on && G.RGWAR.on()) || (G.WARLITE && G.WARLITE());
    const calm = () => G.mode === 'play' && !(G.DLG && G.DLG.active()) && !(G.SC && G.SC.trans) && !war() && !(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done)
      && !(G.E || []).some(e => e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train && (e.delay || 0) <= 0);
    const Q = []; const b0 = G.UI.banner;
    G.UI.banner = function (t, s) { const ann = typeof t === 'string' && (/^世界頭目現身/.test(t) || /^世界事件【/.test(t));
      if (ann && !calm()) { Q.length = 0; Q.push({ a: [...arguments], t: Date.now() }); return; } return b0.apply(this, arguments); };
    setInterval(() => { if (!Q.length || !calm()) return; const q = Q.shift(); if (Date.now() - q.t < 180000) b0.apply(G.UI, q.a); }, 1000); })();
})();
