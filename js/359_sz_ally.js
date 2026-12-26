/* ==========================================================================
 * 檔案    : js/359_sz_ally.js
 * 版本    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.814.0  (2026-12-20)　天下爭霸 F 期（情報、結局、經濟平衡、援兵、交涉、對話場景、城內生活）；UI 檢查工具與按鈕固定寬；終章頭目戰對話不再重播；守護之龍進圖位置；盟友移速／出手頻率、頭目精英擊退震飛夥伴盟友；本體對話選項固定寬、掉落名牌不重疊；常駐人物對話範圍
 * 舊版    : r3.806.0  (2026-12-18)　終章盟友：會打頭目（頭目×0.15）、頭目範圍招式打得到盟友、頭目每4秒35%改打附近盟友；守結界盟友血×0.35、攻擊跟巔峰、受傷×2.2；大招命中回報位置
 * 舊版    : r3.803.0  (2026-12-18)　終章守結界重做、頭目全面強化、馬車解鎖修正、對話鏡頭
 * 舊版    : r3.801.0  (2026-12-18)　終章地淵戰場守結界重做：盟友上場（血量／被打／退場兩段）、結界線、敵人分區分批、盟友大招與巨石；軍議與戰場台詞重整（拿掉三十波、門會全開）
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
  const hit = (s, e, m, big) => { try { G.damageOni(e, s.ak * m * (e.bb || e.boss ? 0.15 : 1), big !== false, false, { party: { face: s.face, mally: 1, x: s.x, y: s.y }, atk: s.atkFn ? s.atkFn() : s.atk, crit: 15, critD: 180 }); } catch (x) {} };
  const pose = (s, a) => { const un = G.ANIM.get(s.u); if (un && un.act && un.act[a] && s.cl) { const a0 = s._atk0 || (s._atk0 = s.cl.attack); s.cl = Object.assign({}, s.cl, { attack: a }); s.st = 'atk'; s.t = 0; s.hit = 1; G.STORY.later(90, () => { if (s.cl && s.cl.attack === a) s.cl = Object.assign({}, s.cl, { attack: a0 }); }); } };   /* r3.801.0：放完招換回普攻動作（原本一放招就一直用招式動作普攻） */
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
    /* r3.801.0：守結界的盟友 */
    '須佐之男': { cd: 460, n: '天叢雲・颶風', line: '「正面，交給我！」', run(s, L) { const k = K(s.y), f = s.face = (L[0].x > s.x ? 1 : -1); pose(s, 'susanoo_p2_overhead'); try { G.AFX.play('b_susanoo', 'fx_tornado_birth', { x: s.x + f * k * 1.4, y: s.y, size: k * 2.2, by: 'w', tpf: 3 }); } catch (x) {}
        for (let i = 0; i < 3; i++) G.STORY.later(10 + i * 8, () => { const x = s.x + f * k * (1.4 + i * 1.1); try { G.AFX.play('b_susanoo', 'fx_tornado_loop', { x, y: s.y, size: k * 2.2, by: 'w', tpf: 3 }); } catch (q) {}
          for (const e of G.E) if (alive(e) && Math.abs(e.x - x) < k * 1.1 && Math.abs(e.y - s.y) < k * 0.7 && e._su !== G.t) { e._su = G.t; hit(s, e, 2.6); if (!(e.boss || e.bb)) e.kb = f * k * 0.3; } shake(6); }); } },
    '雅典娜': { cd: 480, n: '光之槍雨', line: '「正面，我和須佐一起。」', run(s, L) { const k = K(s.y); pose(s, 'at_spear_rain');
        L.slice(0, 6).forEach((e, i) => G.STORY.later(12 + i * 5, () => { if (!alive(e)) return; try { G.AFX.play('b_ol_athena', 'fx_light_spear', { x: e.x, y: e.y, size: k * 1.8, by: 'h', anc: 'b', tpf: 3 }); } catch (q) {} hit(s, e, 2.4); efx('holy_glint', e.x, e.y - k * 0.5, {}, 30); })); G.STORY.later(30, () => shake(6)); } },
    '阿斯蒙德': { cd: 420, n: '英靈之劍', line: '「英靈殿的人，跟上！」', run(s, L) { const k = K(s.y), f = s.face = (L[0].x > s.x ? 1 : -1); pose(s, 'attack2');
        for (let i = 0; i < 2; i++) G.STORY.later(8 + i * 9, () => { const B = G.BOSS, P = ['#d84a3a', '#ffe0d0', '#2a0c08'], x = s.x + f * k * 1.1; if (B && B.slashFx) B.slashFx(x, s.y - k * 0.55, k * 1.6, f, P, i ? 'SL2' : 'SL1');
          for (const e of G.E) if (alive(e) && (e.x - s.x) * f > -10 && Math.abs(e.x - s.x) < k * 2 && Math.abs(e.y - s.y) < k * 0.6) hit(s, e, 2); shake(5); }); } },
    '屠剛': { cd: 480, n: '開山刀', line: '「還債的！往前！」', run(s) { const k = K(s.y); pose(s, 'skill1'); efx('whirlwind', s.x, s.y, { g: 1 }, 44);
        G.STORY.later(10, () => { efx('stomp_wave', s.x, s.y, { g: 1 }, 40); shake(8); for (const e of near(s, k * 2.2)) { hit(s, e, 2.8); if (!(e.boss || e.bb)) e.kb = (e.x > s.x ? 1 : -1) * k * 0.35; } }); } },
    '蒙驍': { cd: 480, n: '破陣槍', line: '「拒馬關的槍，只往前！」', run(s) { const k = K(s.y); pose(s, 'skill1'); efx('whirlwind', s.x, s.y, { g: 1 }, 44); efx('stomp_wave', s.x, s.y, { g: 1 }, 40);
        G.STORY.later(8, () => { shake(8); for (const e of near(s, k * 2.4)) { hit(s, e, 3); if (!(e.boss || e.bb)) e.kb = (e.x > s.x ? 1 : -1) * k * 0.4; } }); } } };
  /* 吸血鬼獵人：亞瑟輪流「長鞭橫掃／聖水」，塞拉「光之十字」 */
  const V = (k, n, x, y, w, o) => { try { G.AFX.play(k, n, Object.assign({ x, y, size: w, by: 'w', tpf: 3 }, o || {})); } catch (x9) {} };
  SIG['亞瑟'] = { cd: 420, n: '長鞭橫掃', line: '「退開。」', run(s, L) { const k = K(s.y), g = SIG['亞瑟'], t = L[0]; s.face = t.x > s.x ? 1 : -1; s._hw = !s._hw;
      if (s._hw) { g.n = '長鞭橫掃'; g.line = '「退開。」'; pose(s, 'skill'); for (let i = 0; i < 3; i++) G.STORY.later(12 + i * 9, () => { const f = i % 2 ? -s.face : s.face; V('n_ep_hunter_m', 'fx_whip_spark', s.x + f * k * 1.3, s.y - k * 0.5, k * 1.5, { flip: f < 0 }); shake(5); for (const e of near(s, k * 2.4)) hit(s, e, 1.3); }); return; }
      g.n = '聖水'; g.line = '「站住別動。」'; pose(s, 'throw_water'); const x = t.x, y = t.y; G.STORY.later(26, () => { V('n_ep_hunter_m', 'fx_holy_water', x, y - k * 0.2, k * 1.6); for (let i = 0; i < 4; i++) G.STORY.later(6 + i * 26, () => { V('n_ep_hunter_m', 'fx_holy_water_burn', x, y, k * 2, { anc: 'b', tpf: 4 }); for (const e of G.E) if (alive(e) && Math.hypot(e.x - x, (e.y - y) * 1.5) < k * 1.4) hit(s, e, 0.9, false); }); }); } };
  SIG['塞拉'] = { cd: 480, n: '光之十字', line: '「退開！要亮囉！」', run(s, L) { const k = K(s.y), t = L[0], x = t.x, y = t.y; s.face = x > s.x ? 1 : -1; pose(s, 'skill'); G.STORY.later(16, () => { V('n_ep_hunter_f', 'fx_holy_cross', x, y - k * 0.5, k * 2.6, { tpf: 4 }); shake(7); for (const e of G.E) if (alive(e) && Math.hypot(e.x - x, (e.y - y) * 1.5) < k * 1.8) { hit(s, e, 2.8); V('n_ep_hunter_f', 'fx_holy_hit', e.x, e.y - k * 0.5, k); } }); } };
  const BT = {};
  (function hkS() { const M = G.MALLY; if (!M || !M.spawn || !G.STORY || !G.STORY.step) return setTimeout(hkS, 100);
    const sp0 = M.spawn; M.spawn = function (o) { if (o && SIG[o.name] && /^SZ/.test(o.map || SC.id || '')) o = Object.assign({}, o, { atkK: (o.atkK || 1) * 1.6 }); const s = sp0.call(this, o); if (s && SIG[s.name]) s._sig = G.t + 120 + Math.random() * 120; return s; };
    const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); if (G.mode !== 'play' || (G.DLG && G.DLG.active())) return;
      for (const s of M.list) { const g = SIG[s.name]; if (!g || s.map !== SC.id || s.st === 'dead' || !s._sig || G.t < s._sig) continue; const L = near(s, K(s.y) * 5).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x)); if (!L.length) { s._sig = G.t + 30; continue; }
        s._sig = G.t + g.cd + Math.random() * 120; try { g.run(s, L); } catch (x) { console.warn('szally', s.name, x); }
        if (!BT[s.name] || G.t > BT[s.name]) { BT[s.name] = G.t + 1500; G.UI.banner(s.name + '　' + g.n, g.line); } } }; })();
  G.SZALLY = { SIG };
})();
