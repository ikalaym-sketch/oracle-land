/* ==========================================================================
 * 檔案    : js/359_sz_ally.js
 * 版本    : r3.797.0  (2026-12-18)　新增：終章劇情友軍強化＋專屬大招
 * 內容    : ・終章的劇情友軍（地圖友軍 MALLY：李長歌、洛千機、禽小鈴、蒙驍……）攻擊 ×1.6。
 *           ・每人一招專屬大招：附近 5 個身高內有敵人時，每 7～9 秒放一次（播技能動作＋現有特效，不另外畫線）。
 *             李長歌「青蓮劍氣」：往前三道劍氣，直線上的敵人各中一次。
 *             洛千機「赤龍穿雲」：持槍直衝穿過敵群，路上的敵人被撞飛。
 *             禽小鈴「木鳶連弩」：放出木鳶，對最多 4 隻敵人各炸一下。
 *             蒙驍「破陣槍」：橫掃一圈，周圍敵人擊退。
 *           ・招式名用頂部橫幅顯示（同一人 25 秒內不重複出橫幅，避免洗版）。
 * 依賴    : 281_mapally（G.MALLY.spawn／list）、205_yskill（ELFX 特效）、03_actors（damageOni）。
 * ========================================================================== */
'use strict';
(function () {
  const H = G.H, SC = G.SC, K = y => G.HERO_H * SC.depth(y);
  const alive = e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train && (e.delay || 0) <= 0 && e.alpha !== 0;
  const efx = (n, x, y, o, life) => { try { G.YSK.ELFX.go(H, n, x, y, o || {}, life || 50); } catch (x) {} };
  const hit = (s, e, m, big) => { try { G.damageOni(e, s.ak * m, big !== false, false, { party: { face: s.face, mally: 1 }, atk: s.atkFn ? s.atkFn() : s.atk, crit: 15, critD: 180 }); } catch (x) {} };
  const pose = (s, a) => { const un = G.ANIM.get(s.u); if (un && un.act && un.act[a] && s.cl) { s.cl = Object.assign({}, s.cl, { attack: a }); s.st = 'atk'; s.t = 0; s.hit = 1; } };
  const near = (s, r) => G.E.filter(e => alive(e) && Math.hypot(e.x - s.x, (e.y - s.y) * 1.4) < r);
  const shake = v => { SC.shake = Math.max(SC.shake || 0, v); };
  const SIG = {
    '李長歌': { cd: 420, n: '青蓮劍氣', line: '「酒醒了一半。剩下一半——用劍還你們。」', run(s, L) { const k = K(s.y), f = s.face = (L[0].x > s.x ? 1 : -1); pose(s, 'skill1');
        for (let i = 0; i < 3; i++) G.STORY.later(6 + i * 7, () => { const x = s.x + f * k * (1 + i * 1.3); efx('holy_trail', x, s.y - k * 0.45, { fx: f }, 40); efx('cross_cut', x, s.y - k * 0.5, {}, 34);
          for (const e of G.E) if (alive(e) && (e.x - s.x) * f > 0 && Math.abs(e.x - s.x) < k * (2.2 + i * 1.3) && Math.abs(e.y - s.y) < k * 0.6 && !(e._lc === G.t)) { e._lc = G.t; hit(s, e, 2.2); } if (i === 2) shake(8); }); } },
    '洛千機': { cd: 480, n: '赤龍穿雲', line: '「跟上啊——別讓我一個人出風頭！」', run(s, L) { const k = K(s.y), t = L[0], f = s.face = (t.x > s.x ? 1 : -1), x0 = s.x, x1 = Math.max(60, Math.min((SC.def.w || 2000) - 60, t.x + f * k * 1.6)), y1 = t.y; pose(s, 'skill1');
        efx('fire_burst', x0, s.y, { g: 1 }, 36); for (let i = 0; i <= 10; i++) G.STORY.later(4 + i, () => { const u = i / 10, x = x0 + (x1 - x0) * u, y = s.y + (y1 - s.y) * 0.15; s.x = x; s.y = y; if (i % 3 === 0) efx('fire_wave', x, y, { g: 1, fx: f }, 34);
          for (const e of G.E) if (alive(e) && !e._luo && Math.hypot(e.x - x, (e.y - y) * 1.4) < k * 0.9) { e._luo = 1; hit(s, e, 4.5); if (!(e.boss || e.bb)) e.kb = f * k * 0.35; efx('blood_burst', e.x, e.y - k * 0.4, {}, 34); G.STORY.later(30, () => { e._luo = 0; }); } });
        G.STORY.later(16, () => { efx('lightning_strike', x1, y1, { g: 1 }, 40); shake(10); }); } },
    '禽小鈴': { cd: 480, n: '木鳶連弩', line: '「木鳶，出發！……啊，方向反了——沒事，轉回來了！」', run(s, L) { const k = K(s.y); pose(s, 'skill1'); efx('wing_gust', s.x, s.y - k * 0.5, {}, 40);
        L.slice(0, 4).forEach((e, i) => G.STORY.later(10 + i * 6, () => { if (!alive(e)) return; efx('blast', e.x, e.y - k * 0.2, { g: 1 }, 40); hit(s, e, 3); shake(5); })); } },
    '蒙驍': { cd: 480, n: '破陣槍', line: '「拒馬關的槍，只往前！」', run(s) { const k = K(s.y); pose(s, 'skill1'); efx('whirlwind', s.x, s.y, { g: 1 }, 44); efx('stomp_wave', s.x, s.y, { g: 1 }, 40);
        G.STORY.later(8, () => { shake(8); for (const e of near(s, k * 2.4)) { hit(s, e, 3); if (!(e.boss || e.bb)) e.kb = (e.x > s.x ? 1 : -1) * k * 0.4; } }); } } };
  const BT = {};
  (function hkS() { const M = G.MALLY; if (!M || !M.spawn || !G.STORY || !G.STORY.step) return setTimeout(hkS, 100);
    const sp0 = M.spawn; M.spawn = function (o) { if (o && SIG[o.name] && /^SZ/.test(o.map || SC.id || '')) o = Object.assign({}, o, { atkK: (o.atkK || 1) * 1.6 }); const s = sp0.call(this, o); if (s && SIG[s.name]) s._sig = G.t + 120 + Math.random() * 120; return s; };
    const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); if (G.mode !== 'play' || (G.DLG && G.DLG.active())) return;
      for (const s of M.list) { const g = SIG[s.name]; if (!g || s.map !== SC.id || s.st === 'dead' || !s._sig || G.t < s._sig) continue; const L = near(s, K(s.y) * 5).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x)); if (!L.length) { s._sig = G.t + 30; continue; }
        s._sig = G.t + g.cd + Math.random() * 120; try { g.run(s, L); } catch (x) { console.warn('szally', s.name, x); }
        if (!BT[s.name] || G.t > BT[s.name]) { BT[s.name] = G.t + 1500; G.UI.banner(s.name + '　' + g.n, g.line); } } }; })();
  G.SZALLY = { SIG };
})();
