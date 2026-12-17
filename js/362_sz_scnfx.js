/* ==========================================================================
 * 檔案    : js/362_sz_scnfx.js
 * 版本    : r3.798.0  (2026-12-18)　新增：劇情演出指令（終章劇情對話裡「寫了動作、畫面沒演」的地方用）
 * 內容    : G.SZFX
 *           ・foes(types, n, o)：對話中生出演出用的敵人（_scn：不打人、不掉寶、不算任務擊殺）。o.at＝圍繞點、o.r 半徑、o.from＝從哪裡跑進來
 *           ・wave(n, tx, ty, o)：劍氣——人物播技能動作，劍氣從他面前一路推到目標點，路上的演出敵人一隻一隻被打飛、化成沙／煙
 *           ・dash(n, tx, ty, o)：突刺——人物拖著光衝到目標點，路上的演出敵人被撞飛
 *           ・fall(n, o)：倒下——播倒下動作＋化沙／化光／化零件
 *           ・quake(v)：地震——鏡頭震＋落石塵土
 *           ・clash(a, b)：兵器相擊——火花＋停格
 *           ・arrive(x, y, o)：大型登場——畫面一閃、地面震、塵土與光
 *           ・burst(x, y, name, size)：單發特效（ELFX 名稱）
 *           ・clear()：收掉剩下的演出敵人（化煙）
 *           全部用現有 ELFX 特效，不自己畫線。
 * 依賴    : 205_yskill（ELFX）、03_actors（spawnOni、hitstop、flash）、350（G.SZSTORY）
 * ========================================================================== */
'use strict';
(function () {
  const H = G.H, SC = G.SC, K = y => G.HERO_H * SC.depth(y);
  const fx = (n, x, y, o, life) => { try { G.YSK.ELFX.go(H, n, x, y, o || {}, life || 45); } catch (e) {} };
  const TQ0 = [];
  const later = (t, f) => { TQ0.push({ t: Math.max(1, t | 0), f }); };
  const L = [];   /* 演出敵人 */
  const live = e => e && e.st !== 'dead' && G.E.includes(e);
  const pose = (n, a) => { if (n && n.un && n.un.act && n.un.act[a]) { n.st = 'act'; n.act = a; n.ms = 0; return true; } return false; };
  function kill(e, how, dir) { if (!live(e)) return; const k = K(e.y); e.kb = (dir || (e.x > H.x ? 1 : -1)) * k * 0.5; e.hp = 0; e.st = 'dead'; e.t = 0; e.stun = 0;
    fx(how === 'smoke' ? 'dark_wave' : how === 'light' ? 'holy_burst' : 'burrow_dust', e.x, e.y - k * 0.2, { g: 1 }, 40); if (how !== 'smoke') fx('blood_burst', e.x, e.y - k * 0.45, {}, 30); }
  const S = G.SZFX = {
    L, later: (t, f) => later(t, f),
    foes(types, n, o) { o = o || {}; const T = [].concat(types), lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1)), c = o.at || [H.x + 300, H.y], r = o.r || 260, out = [];
      return Promise.resolve(G.ASSET && G.ASSET.enemies ? G.ASSET.enemies(T) : 0).catch(() => 0).then(() => {
        for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + (o.a0 || 0), tx = c[0] + Math.cos(a) * r, ty = c[1] + Math.sin(a) * r * 0.35, p = (SC.snap && SC.snap(tx, ty, 'walk', 160)) || [tx, ty];
          const sx = o.from ? o.from[0] + (Math.random() - 0.5) * 120 : p[0], sy = o.from ? o.from[1] + (Math.random() - 0.5) * 60 : p[1];
          const e = G.spawnOni(sx, sy, 0, lv, T[i % T.length]); if (!e) continue; Object.assign(e, { _scn: 1, noDrop: 1, noExp: 1, stun: 1e8, face: c[0] > e.x ? 1 : -1, _to: o.from ? [p[0], p[1]] : null }); L.push(e); out.push(e); }
        return out; }); },
    wave(n, tx, ty, o) { o = o || {}; if (!n) return; const k = K(n.y), dir = tx >= n.x ? 1 : -1, steps = o.steps || 10, x0 = n.x + dir * k * 0.6, y0 = n.y;
      { const vw = SC.view().vw * 1.3; S.cam(n.x + dir * Math.min(Math.abs(tx - n.x) / 2, vw * 0.3), (n.y + ty) / 2 - k * 0.4, 30 + steps * 3 + 60); }   /* 出手的人一定在畫面裡（站在畫面左右約 2 成的位置） */
      n.face = dir; pose(n, o.clip || 'skill1'); later(2, () => { fx('holy_glint', n.x, n.y - k * 0.6, {}, 30); });
      for (let i = 0; i <= steps; i++) later(8 + i * 3, () => { const u = i / steps, x = x0 + (tx - x0) * u, y = y0 + (ty - y0) * u; fx(o.fx || 'holy_trail', x, y - k * 0.45, { fx: dir }, 40); fx('wing_gust', x, y - k * 0.3, { fx: dir }, 30); if (i % 2 === 0) fx('blade_dance', x, y - k * 0.5, {}, 30);
        for (const e of L) if (live(e) && Math.abs(e.x - x) < k * 0.9 && Math.abs(e.y - y) < k * (o.band || 1.4)) kill(e, o.how || 'sand', dir);
        if (i === 0) { G.hitstop = 6; SC.shake = Math.max(SC.shake || 0, 10); G.flash = 6; } if (i === steps) SC.shake = Math.max(SC.shake || 0, 8); }); },
    dash(n, tx, ty, o) { o = o || {}; if (!n) return; const k = K(n.y), x0 = n.x, y0 = n.y, dir = tx >= x0 ? 1 : -1, N = o.frames || 10; S.cam((x0 + tx) / 2, (y0 + ty) / 2 - k * 0.4, N + 70); n.face = dir; pose(n, o.clip || 'dash') || pose(n, 'skill1');
      fx(o.start || 'fire_burst', x0, y0, { g: 1 }, 34);
      for (let i = 1; i <= N; i++) later(i, () => { const u = i / N; n.x = x0 + (tx - x0) * u; n.y = y0 + (ty - y0) * u; if (n.hx !== undefined) { n.hx = n.x; n.hy = n.y; } if (n.px !== undefined) { n.px = n.x; n.py = n.y; }
        if (i % 2 === 0) fx(o.trail || 'fire_wave', n.x, n.y, { g: 1, fx: dir }, 30); for (const e of L) if (live(e) && Math.hypot(e.x - n.x, (e.y - n.y) * 1.4) < k * 0.9) kill(e, o.how || 'sand', dir); });
      later(N + 1, () => { fx(o.end || 'lightning_strike', tx, ty, { g: 1 }, 38); SC.shake = Math.max(SC.shake || 0, 9); G.hitstop = 5; }); },
    fall(n, o) { o = o || {}; if (!n) return; const k = K(n.y); pose(n, o.clip || 'down') || pose(n, 'hurt'); later(o.delay || 18, () => { fx(o.fx || (o.how === 'light' ? 'holy_burst' : o.how === 'parts' ? 'bone_crush' : 'burrow_dust'), n.x, n.y - k * 0.3, { g: 1 }, 50); SC.shake = Math.max(SC.shake || 0, 5); });
      if (o.fade) later((o.delay || 18) + 10, () => { n.alpha = 0; }); },
    quake(v) { SC.shake = Math.max(SC.shake || 0, v || 10); const k = K(H.y); for (let i = 0; i < 5; i++) later(i * 5, () => fx(i % 2 ? 'drop_dust' : 'press_dust', H.x + (Math.random() - 0.5) * k * 6, H.y - k * (0.5 + Math.random()), { g: 1 }, 40)); },
    clash(a, b, o) { o = o || {}; const x = a && b ? (a.x + b.x) / 2 : (a || b).x, y = a && b ? (a.y + b.y) / 2 : (a || b).y, k = K(y); if (a) pose(a, o.a || 'guard'); if (b) pose(b, o.b || 'atk1');
      later(6, () => { fx('kick_impact', x, y - k * 0.55, {}, 30); fx('holy_glint', x, y - k * 0.6, {}, 26); G.hitstop = 8; SC.shake = Math.max(SC.shake || 0, 7); G.flash = 4; }); },
    arrive(x, y, o) { o = o || {}; const k = K(y); G.flash = 8; SC.shake = Math.max(SC.shake || 0, o.shake || 12); fx(o.fx || 'stomp_wave', x, y, { g: 1 }, 50); fx('dark_wave', x, y, { g: 1 }, 50); later(6, () => fx('drop_dust', x, y, { g: 1 }, 40)); if (o.roar) later(10, () => fx('howl', x, y - k * 0.8, {}, 40)); },
    /* 演出鏡頭：看向這個點一段時間（不被對話鏡頭改掉），時間到才放開 */
    /* 往演出敵人那一群推過去：目標＝敵群中心再往外 dist */
    toward(n, dist) { const A = L.filter(live); if (!n || !A.length) return null; const cx = A.reduce((s2, e) => s2 + e.x, 0) / A.length, cy = A.reduce((s2, e) => s2 + e.y, 0) / A.length, dx = cx - n.x, dy = cy - n.y, d = Math.hypot(dx, dy) || 1;
      return [cx + dx / d * (dist || 300), cy + dy / d * (dist || 300) * 0.5]; },
    cam(x, y, dur) { const L0 = G.CAMLOOK = { x, y, scn: 1 }; later(dur || 90, () => { if (G.CAMLOOK === L0) G.CAMLOOK = null; }); },
    /* 依名字找場上的人／頭目（劇情人物、AMB、敵人、頭目戰單位） */
    who(nm) { const ok = o => o && o.x > -999 && o.alpha !== 0 && o.st !== 'dead'; const n = G.NPC.find(o => ok(o) && o.name === nm); if (n) return n;
      const e = G.E.find(o => ok(o) && (o.name === nm || (o.D && o.D.name === nm))); if (e) return e; const enc = G.BOSS && G.BOSS.enc; return enc && enc.name === nm ? enc.units.find(ok) || null : null; },
    burst(x, y, name, life) { fx(name, x, y, { g: 1 }, life || 45); },
    clear() { for (const e of L) if (live(e)) { e.hp = 0; e.st = 'dead'; e.t = 0; fx('dark_wave', e.x, e.y, { g: 1 }, 30); } L.length = 0; } };
  /* 跑進來的演出敵人：每格往目標點走（對話中照樣動） */
  /* 劇情場景中 STORY.step、STORY.later 都不跑 → 自己的計時器＋每格步進，掛在鏡頭目標（每格一定會算），用 G.t 確保一格只跑一次 */
  const TQ = TQ0; let lastT = -1;
  (function hk() { if (!SC.camTarget) return setTimeout(hk, 100); const c0 = SC.camTarget.bind(SC); SC.camTarget = function () { if (G.t !== lastT) { lastT = G.t; try { tick(); } catch (e) { console.warn('szfx', e); } } return c0(); }; })();
  function tick() { for (let i = TQ.length - 1; i >= 0; i--) { const q = TQ[i]; if (--q.t <= 0) { TQ.splice(i, 1); try { q.f(); } catch (e) { console.warn('szfx later', e); } } } scnStep(); }
  function scnStep() { for (let i = L.length - 1; i >= 0; i--) { const e = L[i]; if (!G.E.includes(e)) { L.splice(i, 1); continue; } if (e.st === 'dead' || !e._to) continue; const dx = e._to[0] - e.x, dy = e._to[1] - e.y, d = Math.hypot(dx, dy), sp = 7 * SC.depth(e.y);
      if (d < sp) { e.x = e._to[0]; e.y = e._to[1]; e._to = null; e.face = H.x > e.x ? 1 : -1; continue; } e.x += dx / d * sp; e.y += dy / d * sp * 0.7; e.face = dx > 0 ? 1 : -1; } }
  /* 演出敵人不算擊殺、不掉寶；換圖就清掉 */
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkE, 100); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { L.length = 0; return en0.apply(this, arguments); }; })();
  (function hkK() { const R = G.RPG; if (!R || !R.onKill) return setTimeout(hkK, 100); const k0 = R.onKill; R.onKill = function (e) { if (e && e._scn) return; return k0.apply(this, arguments); }; })();
})();
