/* ==========================================================================
 * 檔案    : js/362_sz_scnfx.js
 * 版本    : r3.805.0  (2026-12-18)　招式耗氣；馬車/渡船搭乘鎖修正；通關後湖岸客棧→水中月；神州補圖接上（結界光牆、巴蛇、山𤢖、蚩尤未持斧、楓林封印坑、漁家阿鳶頭痛）；雜兵/精英血量跟巔峰等級、停用舊難度血攻倍率
 * 舊版    : r3.804.0  (2026-12-18)　神州補圖接上：結界光牆正式圖（七段待機/受擊/碎裂/低耐久裂紋/門開全碎）、巴蛇、山𤢖、蚩尤未持斧半身像、楓林封印坑、漁家阿鳶頭痛
 * 舊版    : r3.803.0  (2026-12-18)　終章守結界重做、頭目全面強化、馬車解鎖修正、對話鏡頭
 * 舊版    : r3.801.0  (2026-12-18)　終章地淵戰場守結界重做：盟友上場（血量／被打／退場兩段）、結界線、敵人分區分批、盟友大招與巨石；軍議與戰場台詞重整（拿掉三十波、門會全開）
 * 舊版    : r3.800.0  (2026-12-18)　劇情演出逐場修位置／鏡頭：主角集合用站位終點、倒地跪下停住、演出旁白收半身像、特效拉回畫面內
 * 舊版    : r3.799.0  (2026-12-18)　頭目站位（need，身高照實際人形換算）、對話中特效也會播、假施放者讓特效是招式大小、B 級演出表（cue）、演出敵人在劇情結束時收掉；C 級與加強演出表；找人時優先找看得到的（含地圖友軍、過場演員）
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
  /* ELFX 以「施放者」決定大小：拿一個假的頭目級施放者（有 mv、boss），特效才會是招式大小；圖集第一次用時還沒到 → 一開始先預載 */
  const AC = { x: 0, y: 0, mv: { k: 'scn' }, boss: 1, face: 1, _ysk: null };
  let FXT = 0;
  const fx = (n, x, y, o, life) => { FXT = Math.max(FXT, (life || 45) + 20); if (SC.cam && G.DLG.active()) { const hw = SC.view().vw * 0.42; x = Math.max(SC.cam.x - hw, Math.min(SC.cam.x + hw, x)); }   /* r3.800.0：對話中特效拉回畫面內（落在鏡頭外等於沒演） */ try { const c = Object.assign({}, AC, { x, y, mv: { k: 'scn' } }); G.YSK.ELFX.go(c, n, x, y, Object.assign({ g: 1 }, o || {}), life || 45); } catch (e) {} };   /* r3.800.0：每次特效各用一個假施放者（共用一個會讓前面的特效跟著跳到最後一個位置）*/
  const USE = ['holy_trail', 'cross_cut', 'blade_dance', 'wing_gust', 'holy_glint', 'holy_burst', 'blood_burst', 'burrow_dust', 'dark_wave', 'fire_burst', 'fire_wave', 'lightning_strike', 'bone_crush', 'drop_dust', 'press_dust', 'kick_impact', 'stomp_wave', 'howl', 'eruption', 'grudge_fire', 'rot_mist', 'fear_cry', 'heat_wave', 'blast', 'whirlwind', 'blood_trail', 'inward_vortex', 'bat_swarm', 'ice_spires', 'frost_breath', 'protective_ward', 'waterspout', 'gd_rune', 'thunderbolt', 'holy_strike', 'stone_crack', 'water_jet', 'landing_splash', 'wall_impact', 'rush_dust', 'kick_impact'];
  (function pre() { const E = G.YSK && G.YSK.ELFX; if (!E || !E.R || !E.ep) return setTimeout(pre, 300); for (const n of USE) { const c = E.R[n]; if (c && c.im) c.im.forEach(i => { try { E.ep(i); } catch (e) {} }); } })();
  const TQ0 = [];
  const later = (t, f) => { TQ0.push({ t: Math.max(1, t | 0), f }); };
  const L = [];   /* 演出敵人 */
  const live = e => e && e.st !== 'dead' && G.E.includes(e);
  const pose = (n, a) => { if (n && n.un && n.un.act && n.un.act[a]) { n.st = 'act'; n.act = a; n.ms = 0; n.lock = 0; if (a === 'down' || a === 'kneel') { n.lock = a; n.ms = G.ANIM.dur(n.un.act[a]) - 1; } return true; } if (n && n.anim && n.u && n.u.act) { const k = Object.keys(n.u.act).find(q => q === a || q.endsWith('_' + a) || q.indexOf(a) >= 0); if (k) { n.clip = n.u.act[k]; n.ms = 0; return true; } } return false; };   /* 頭目圖集站位（anim）：找名字含這個動作的片段 */
  function kill(e, how, dir) { if (!live(e)) return; const k = K(e.y); e.kb = (dir || (e.x > H.x ? 1 : -1)) * k * 0.5; e.hp = 0; e.st = 'dead'; e.t = 0; e.stun = 0;
    fx(how === 'smoke' ? 'dark_wave' : how === 'light' ? 'holy_burst' : 'burrow_dust', e.x, e.y - k * 0.2, { g: 1 }, 40); if (how !== 'smoke') fx('blood_burst', e.x, e.y - k * 0.45, {}, 30); }
  const S = G.SZFX = {
    L, later: (t, f) => later(t, f), fx: (n, x, y, o, life) => fx(n, x, y, o, life),   /* r3.801.0：給 363 守結界用 */
    foes(types, n, o) { o = o || {}; const T = [].concat(types), lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1)), c = o.at || [H.x + 300, H.y], r = o.r || 260, out = [];
      if (o.cam !== false) S.cam((H.x + c[0]) / 2, (H.y + c[1]) / 2 - K(H.y) * 0.4, o.camT || 150);   /* 鏡頭帶到主角和衝進來的敵人中間 */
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
      later(6, () => { fx('kick_impact', x, y - k * 0.55, {}, 40); fx('cross_cut', x, y - k * 0.6, {}, 45); fx('blast', x, y - k * 0.5, {}, 45); G.hitstop = 3; SC.shake = Math.max(SC.shake || 0, 9); G.flash = 6; });
      later(14, () => { fx('holy_burst', x, y - k * 0.6, {}, 45); fx('stomp_wave', x, y, { g: 1 }, 45); S.quake(6); }); },   /* r3.800.0：對撞加大、兩段（原本太小太短，停格又吃掉特效） */
    arrive(x, y, o) { o = o || {}; const k = K(y); G.flash = 8; SC.shake = Math.max(SC.shake || 0, o.shake || 12); fx(o.fx || 'stomp_wave', x, y, { g: 1 }, 50); fx('dark_wave', x, y, { g: 1 }, 50); later(6, () => fx('drop_dust', x, y, { g: 1 }, 40)); if (o.roar) later(10, () => fx('howl', x, y - k * 0.8, {}, 40)); if (o.h) { fx(o.top || 'holy_glint', x, y - k * o.h * 0.7, {}, 40); later(8, () => fx(o.top2 || 'fire_burst', x, y - k * o.h * 0.55, {}, 45)); } },   /* o.h＝身高（主角倍數）：上半身也冒光 */
    /* 演出鏡頭：看向這個點一段時間（不被對話鏡頭改掉），時間到才放開 */
    /* 往演出敵人那一群推過去：目標＝敵群中心再往外 dist */
    toward(n, dist) { const A = L.filter(live); if (!n || !A.length) return null; const cx = A.reduce((s2, e) => s2 + e.x, 0) / A.length, cy = A.reduce((s2, e) => s2 + e.y, 0) / A.length, dx = cx - n.x, dy = cy - n.y, d = Math.hypot(dx, dy) || 1;
      return [cx + dx / d * (dist || 300), cy + dy / d * (dist || 300) * 0.5]; },
    cam(x, y, dur) { const L0 = G.CAMLOOK = { x, y, scn: 1 }; later(dur || 90, () => { if (G.CAMLOOK === L0) G.CAMLOOK = null; }); },
    /* 依名字找場上的人／頭目（劇情人物、AMB、敵人、頭目戰單位） */
    who(nm) { const ok = o => o && o.x > -999 && o.alpha !== 0 && o.st !== 'dead', vis = o => ok(o) && !(o.alpha < 0.3), nmOk = o => o.name === nm || (o.D && o.D.name === nm);
      const pool = G.NPC.concat(G.E, (G.HW && G.HW.actors) || [], ((G.MALLY && G.MALLY.list) || []).filter(o => o.map === SC.id)), v = pool.find(o => vis(o) && nmOk(o)); if (v) return v;   /* 先找看得到的（淡入卡住的 0.0001 透明度不算） */
      const n = G.NPC.find(o => ok(o) && o.name === nm); if (n) return n;
      const e = G.E.find(o => ok(o) && (o.name === nm || (o.D && o.D.name === nm))); if (e) return e; const enc = G.BOSS && G.BOSS.enc; return enc && enc.name === nm ? enc.units.find(ok) || null : null; },
    /* 劇情裡寫到、但畫面上沒有的大型角色：用頭目圖集站出來（場景結束時跟著收掉）。k＝圖集、hk＝身高（主角倍數） */
    need(nm, k, hk, dx, face) { const o = S.who(nm); if (o) return o; const Q = G.QST, m = G.SZSTORY && G.SZSTORY.cur && G.SZSTORY.cur(); if (!Q || !Q.stand || !m) return null;
      const d = dx == null ? 340 : dx, x = H.x + H.face * d, n = Q.stand({ anim: k, hk: hk || 1.2, nat: 1, name: nm }, x, H.y - 10, m); if (n) { n.face = face || -H.face; n._szShow = 1; n._hkT = hk || 1.2; SH.push(n); } return n; },
    kneel(n) { pose(n, 'kneel') || pose(n, 'down') || pose(n, 'hurt'); },
    burst(x, y, name, life) { fx(name, x, y, { g: 1 }, life || 45); },
    clear() { for (const e of L) if (live(e)) { e.hp = 0; e.st = 'dead'; e.t = 0; fx('dark_wave', e.x, e.y, { g: 1 }, 30); } L.length = 0; } };

  /* ---------- B 級：劇本裡「衝過來」「撞」的地方，一個名字一段演出（351／350 用 { do: () => G.SZFX.cue('名字') }） ---------- */
  const sky = () => SC.cam ? SC.cam.y - SC.view().vh * 0.28 : H.y - 260;
  const front = d => { d = d || 320; const v = SC.view(), cx = SC.cam ? SC.cam.x : H.x, dir = Math.abs(H.x - cx) > 40 ? (H.x < cx ? 1 : -1) : H.face, x = cx + dir * Math.min(d, v.vw * 0.28); return [x, H.y]; };   /* r3.800.0：放在畫面裡、主角的另一側（不再固定離主角 320，常跑到畫面外或被立繪擋住）*/
  const CUE = {
    bandit2: () => { const [x, y] = front(360); S.foes(['sz_bandit_second'], 8, { at: [x, y], r: 220, from: [x + H.face * 260, y - 140] }); S.quake(4); },
    snow: () => { const [x, y] = front(340); burstR(x, y, 'frost_breath', 3); S.foes(['sz_xueguai', 'sz_mengji'], 6, { at: [x, y], r: 240, from: [x + H.face * 300, y] }); },
    shanxiao: () => { const n = S.who('山𤢖'); if (n) S.dash(n, H.x - H.face * 60, H.y, { trail: 'rush_dust', start: 'drop_dust', end: 'kick_impact' }); else { const [x, y] = front(300); S.foes(['sz_xiaoyang'], 1, { at: [x, y], r: 1, from: [x + H.face * 200, y] }); } },
    steam: () => { const [x, y] = front(320); burstR(x, y, 'heat_wave', 3); S.foes(['sz_jueru', 'sz_mengji'], 6, { at: [x, y], r: 230, from: [x, y - 200] }); },
    icewall: () => { const [x, y] = front(380); for (let i = 0; i < 3; i++) later(i * 22, () => { S.quake(9); fx('stone_crack', x, y - 60, {}, 40); fx('ice_spires', x + 40, y, {}, 40); fx('eruption', x - 30, y + 10, {}, 40); }); },
    jiufeng: () => { const [x, y] = front(360); S.foes(['sz_jiufeng'], 1, { at: [x, y], r: 1, from: [x, y - 420] }); later(14, () => S.arrive(x, y, { h: 2.4, top: 'wing_gust', top2: 'holy_glint', shake: 10 })); },
    dijiang: () => { const n = S.who('帝江之影') || S.who('帝江'); if (n) S.dash(n, H.x + H.face * 80, H.y, { trail: 'wing_gust', start: 'dark_wave', end: 'kick_impact' }); else { const [x, y] = front(320); S.foes(['sz_dijiang'], 1, { at: [x, y], r: 1, from: [x + H.face * 240, y] }); } },
    jiaoren: () => { const n = S.who('鮫人'); if (n) S.dash(n, H.x + H.face * 80, H.y, { trail: 'landing_splash', start: 'water_jet', end: 'kick_impact' }); else { const [x, y] = front(300); S.foes(['sz_jiaoren'], 1, { at: [x, y], r: 1, from: [x + H.face * 220, y] }); } },
    jiaoBreath: () => { const n = S.who('蛟'), x = n ? n.x : front(340)[0], y = n ? n.y : H.y; for (let i = 0; i < 5; i++) later(i * 3, () => fx('water_jet', x + (H.x - x) * i / 5, y - 40, {}, 36)); later(16, () => { fx('landing_splash', H.x, H.y, {}, 40); S.quake(5); }); },
    jiaoHit: () => { const n = S.who('蛟'), x = n ? n.x : front(340)[0], y = n ? n.y : H.y; fx('wall_impact', x, y, {}, 45); fx('landing_splash', x, y, {}, 45); S.quake(10); G.hitstop = 6; },
    moonFoes: () => { const [x, y] = front(320); burstR(x, y, 'holy_glint', 4); S.foes(['sz_shuihu', 'sz_jiao'], 6, { at: [x, y], r: 230, from: [x, y + 160] }); },
    /* r3.801.0：地淵戰場的結界在 x=300 一道直線（363）；演出都打在線上 */
    barrierUp: () => { const B = G.SZBAR; if (B) B.up(); for (let i = 0; i < 7; i++) later(i * 5, () => { if (!B) fx('protective_ward', 300, 492 + i * 64, {}, 60); if (i % 2) fx('holy_glint', 300, 470 + i * 64, {}, 40); }); },   /* r3.804.0：光牆正式圖 */
    barrierCrack: () => { const y = Math.max(520, Math.min(840, H.y)); fx('kick_impact', 300, y - 70, {}, 40); fx('stone_crack', 300, y - 40, {}, 50); if (G.SZBAR) G.SZBAR.crack(y); else fx('protective_ward', 300, y, {}, 50); S.quake(10);
      later(34, () => { for (let i = 0; i < 4; i++) later(i * 4, () => { fx('holy_trail', 300, y - 120 + i * 50, {}, 40); fx('holy_glint', 300, y - 100 + i * 50, {}, 36); }); }); },   /* 拳頭打出裂痕 → 伏羲矩尺一劃補回去 */
    shieldRock: () => { for (let i = 0; i < 4; i++) later(i * 7, () => { const y = 520 + i * 95; fx('bone_crush', 300, y - 60, {}, 45); fx('stone_crack', 300, y - 30, {}, 45); if (G.SZBAR) G.SZBAR.crack(y); else fx('protective_ward', 300, y, {}, 40); S.quake(9); });
      later(30, () => { const w = S.who('女媧'); if (w) S.kneel(w); }); },   /* 巨石砸在結界上，女媧跪下一隻膝蓋 */
    shieldDark: () => { for (let i = 0; i < 3; i++) later(i * 8, () => { const y = 560 + i * 120; fx('dark_wave', 330, y, {}, 50); fx('rot_mist', 310, y - 60, {}, 55); fx('stone_crack', 300, y, {}, 45); if (G.SZBAR) G.SZBAR.crack(y); S.quake(7); }); later(26, () => { G.flash = 6; }); },   /* 觸手從地裂竄出打在結界上 */
    potYokai: () => { const p = S.who('壺公'), x0 = p ? p.x : 250, y0 = p ? p.y : 690; fx('inward_vortex', x0, y0 - 80, {}, 40); for (let i = 0; i < 4; i++) later(8 + i * 6, () => { fx('bat_swarm', 300, 560 + i * 80, {}, 45); fx('holy_glint', 300, 540 + i * 80, {}, 36); }); },   /* 壺口飛出小妖補破口 */
    barrierShatter: () => { if (G.SZBAR) G.SZBAR.shatter(); S.quake(14); G.flash = 8; },   /* r3.804.0：門開、結界整片碎 */
    shieldHole: () => { const y = Math.max(520, Math.min(840, H.y)); if (G.SZBAR) G.SZBAR.crack(y, 240); else fx('protective_ward', 300, y, {}, 60); fx('blast', 300, y - 80, {}, 45); S.quake(12); G.flash = 6; later(30, () => { fx('holy_burst', 300, y - 160, {}, 50); fx('holy_burst', 300, y + 40, {}, 50); }); },
    goldCloud: () => { const [x] = front(300), y = sky(); fx('holy_glint', x, y, {}, 60); fx('holy_burst', x, y + 20, {}, 60); later(6, () => fx('holy_trail', x, y + 60, {}, 60)); }
  };
  function burstR(x, y, n, k) { for (let i = 0; i < (k || 3); i++) later(i * 5, () => fx(n, x + (Math.random() - 0.5) * 300, y + (Math.random() - 0.5) * 80, {}, 45)); }

  /* ---------- C 級＋加強（r3.799.0） ---------- */
  const at = (nm, d) => { const n = nm && S.who(nm); return n ? [n.x, n.y] : front(d || 300); };
  Object.assign(CUE, {
    waterDeep: () => { const [x, y] = front(220); fx('waterspout', x, y, {}, 50); later(10, () => fx('holy_glint', x, y - 30, {}, 40)); },
    bloodDoor: () => { const [x, y] = front(160); fx('blood_burst', x, y - 120, {}, 40); later(12, () => { fx('holy_glint', x, y - 160, {}, 50); fx('holy_burst', x, y - 140, {}, 50); S.quake(4); }); },
    circle: () => { const [x, y] = front(300); fx('gd_rune', x, y, {}, 70); fx('dark_wave', x, y, {}, 50); },
    cloudCity: () => { const [x] = front(360), y = sky(); fx('wing_gust', x, y, {}, 60); fx('holy_burst', x, y - 40, {}, 60); later(8, () => fx('holy_glint', x, y - 60, {}, 60)); later(14, () => fx('holy_glint', x - 120, y + 20, {}, 60)); },   /* r3.800.0：天空位置照鏡頭算 */
    iceStair: () => { const [x, y] = front(240); fx('stone_crack', x, y, {}, 45); fx('ice_spires', x + 40, y + 10, {}, 45); S.quake(5); },
    roar: () => { const [x, y] = front(320); fx('howl', x, y - 120, {}, 45); S.quake(12); later(6, () => fx('drop_dust', x, y, {}, 40)); },
    shadowHit: () => { const [x, y] = front(260); fx('dark_wave', x, y, {}, 45); later(8, () => { fx('kick_impact', x - H.face * 80, y - 60, {}, 35); S.quake(6); }); },
    crack: () => { const [x, y] = front(280); fx('stone_crack', x, y, {}, 50); fx('dark_wave', x, y - 20, {}, 50); },
    seal: () => { const [x, y] = at('凌寒仙子', 200); fx('holy_burst', x, y - 40, {}, 55); later(10, () => fx('protective_ward', x, y, {}, 55)); },
    fireSplit: () => { const [x, y] = front(300); fx('fire_wave', x - 120, y, { fx: -1 }, 50); fx('fire_wave', x + 120, y, { fx: 1 }, 50); fx('dark_wave', x, y - 60, {}, 45); },
    qiongqi: () => { const [x, y] = at('屠剛', 260); fx('dark_wave', x, y - 60, {}, 50); later(6, () => { fx('blood_burst', x, y - 120, {}, 40); fx('wing_gust', x, y - 200, {}, 45); S.quake(10); G.flash = 6; });
      later(10, () => { const q = S.need('窮奇', 'b_sz_qiongqi', 2.2, 0); if (q) { q.x = x + (H.x < x ? 1 : -1) * 220; q.y = y - 20; q.face = H.x < q.x ? -1 : 1; S.arrive(q.x, q.y, { h: 2.2, top: 'wing_gust', top2: 'dark_wave', shake: 8 }); } }); },   /* 窮奇真的從他背上撕出來、落在旁邊 */
    collapse: () => { const n = S.who('洛千機'); const [x, y] = n ? [n.x, n.y] : front(200); fx('stone_crack', x, y, {}, 50); later(6, () => { fx('drop_dust', x, y, {}, 45); fx('press_dust', x, y - 20, {}, 45); S.quake(12); if (n) S.fall(n, { delay: 4 }); }); },
    luoFly: () => { const n = S.who('洛千機'); if (!n) return; const dir = n.x > H.x ? 1 : -1; fx('kick_impact', n.x, n.y - 60, {}, 35); G.hitstop = 8; S.dash(n, n.x + dir * 260, n.y - 10, { trail: 'dark_wave', start: 'blood_burst', end: 'drop_dust', clip: 'hurt', frames: 8 }); later(22, () => { fx('rot_mist', n.x, n.y - 40, {}, 50); n.alpha = 0.0001; for (const o of (G.MALLY && G.MALLY.list) || []) if (o.name === '洛千機' && o.map === SC.id) o.szHide = 1; }); },   /* r3.800.0：先飛出去再消失在霧裡（地圖上的洛千機同伴也一起收起來）*/
    heroFly: () => { fx('kick_impact', H.x, H.y - 60, {}, 40); fx('dark_wave', H.x, H.y - 40, {}, 40); G.hitstop = 12; G.flash = 8; S.quake(14); },
    liWave: () => { const n = S.who('李長歌'), t = at('蚩尤', 400); if (n) S.wave(n, t[0], t[1], { steps: 12, band: 1.4 }); },
    clashLi: () => { const a = S.who('李長歌'), b = S.who('蚩尤'); S.clash(a, b, { a: 'skill1', b: 'atk1' }); if (a && b) later(4, () => fx('holy_trail', (a.x + b.x) / 2, a.y - 60, {}, 40)); },
    zeusBolt: () => { const z = S.who('宙斯'), t = at('許珀里翁', 380); if (z) { fx('thunderbolt', z.x, z.y, {}, 30); fx('thunderbolt', (z.x + t[0]) / 2, (z.y + t[1]) / 2, {}, 35); } for (let i = 0; i < 8; i++) later(3 + i * 4, () => fx(i % 2 ? 'thunderbolt' : 'lightning_strike', t[0] + ((i * 37) % 120 - 60), t[1], {}, 50)); later(8, () => { fx('blast', t[0], t[1] - 260, {}, 60); fx('holy_burst', t[0], t[1] - 260, {}, 60); fx('bone_crush', t[0], t[1] - 220, {}, 50); S.quake(14); G.flash = 10; G.hitstop = 8; }); later(20, () => { fx('blast', t[0] - 60, t[1] - 200, {}, 50); S.quake(8); }); },   /* r3.800.0：雷矛加強：落點連打＋日輪位置爆開（雷擊本身很短，靠連打撐住畫面）*/
    iapRock: () => { const s0 = at('伊阿珀托斯', 420); for (let i = 0; i < 6; i++) later(i * 4, () => { const x = s0[0] + (H.x - s0[0]) * i / 6; fx('stone_crack', x, s0[1], {}, 40); fx('stomp_wave', x, s0[1], {}, 36); if (i % 2) S.quake(6); }); },
    hypLance: () => { for (let i = 0; i < 6; i++) later(i * 4, () => fx('holy_strike', H.x + (Math.random() - 0.5) * 500, H.y + (Math.random() - 0.5) * 80, {}, 40)); later(20, () => S.quake(8)); },
    scythe: () => { const k0 = at('克洛諾斯', 380); fx('cross_cut', (k0[0] + H.x) / 2, H.y - 120, {}, 45); later(4, () => { fx('blade_dance', (k0[0] + H.x) / 2, H.y - 100, {}, 45); S.quake(14); G.flash = 8; G.hitstop = 10; }); },
    timeStop: () => { const cx = SC.cam ? SC.cam.x : H.x, vw = SC.view().vw, k0 = at('克洛諾斯', 380); G.flash = 12; fx('gd_rune', cx, H.y + 10, {}, 90); fx('holy_burst', cx, H.y - 150, {}, 60); fx('inward_vortex', k0[0], k0[1] - 120, {}, 70); for (let i = 0; i < 6; i++) later(i * 6, () => fx('holy_glint', cx + (((i * 53) % 100) / 100 - 0.5) * vw * 0.7, H.y - 100 - ((i * 37) % 120), {}, 50)); },   /* r3.800.0：時停：畫面中央地上一圈時紋＋四處閃光 */
  });
  S.cue = k => { const D = G.DLG; if (D && D.list) G.BUSTHIDE = { list: D.list, i: D.i };   /* r3.800.0：演出這兩句旁白先收起半身像，特效不被擋 */ try { CUE[k] && CUE[k](); } catch (e) { console.warn('szfx cue', k, e); } };
  /* 演出敵人：劇情場面（對話與走位）結束就收掉（化煙），不跟正式戰鬥的敵人混在一起 */
  (function hkEnd() { let was = false; const chk = () => { const on = !!((G.DLG && G.DLG.active()) || (G.HW && G.HW.sc)); if (was && !on && L.some(live)) S.clear(); was = on; }; setInterval(() => { try { chk(); } catch (e) {} }, 200); })();
  /* 跑進來的演出敵人：每格往目標點走（對話中照樣動） */
  /* 劇情場景中 STORY.step、STORY.later 都不跑 → 自己的計時器＋每格步進，掛在鏡頭目標（每格一定會算），用 G.t 確保一格只跑一次 */
  const TQ = TQ0; let lastT = -1;
  (function hk() { if (!SC.camTarget) return setTimeout(hk, 100); const c0 = SC.camTarget.bind(SC); SC.camTarget = function () { if (G.t !== lastT) { lastT = G.t; try { tick(); } catch (e) { console.warn('szfx', e); } } return c0(); }; })();
  function tick() { for (let i = TQ.length - 1; i >= 0; i--) { const q = TQ[i]; if (--q.t <= 0) { TQ.splice(i, 1); try { q.f(); } catch (e) { console.warn('szfx later', e); } } } scnStep(); fixH();
    if (FXT > 0) { FXT--; if (G.DLG && G.DLG.active() && G.fxStep) { try { G.fxStep(); } catch (e) {} } } }   /* 對話中特效不會動 → 演出特效播放期間自己推進 */
  /* 叫出來的頭目圖集：身高照實際待機圖的人形高度換算（hk＝主角身高的幾倍），不然會大得離譜 */
  const SH = [];
  function fixH() { for (let i = SH.length - 1; i >= 0; i--) { const n = SH[i]; if (!G.NPC.includes(n)) { SH.splice(i, 1); continue; } if (!n.u || !n.clip || n._hkOk) continue;
      const f = n.clip.f || []; let vh = 0; for (const q of f) vh = Math.max(vh, q[5] || 0); if (!vh) continue; n.hk = n._hkT * (n.u.refH || 130) / vh; n._hkOk = 1; SH.splice(i, 1); } }
  function scnStep() { for (let i = L.length - 1; i >= 0; i--) { const e = L[i]; if (!G.E.includes(e)) { L.splice(i, 1); continue; } if (e.st === 'dead' || !e._to) continue; const dx = e._to[0] - e.x, dy = e._to[1] - e.y, d = Math.hypot(dx, dy), sp = 7 * SC.depth(e.y);
      if (d < sp) { e.x = e._to[0]; e.y = e._to[1]; e._to = null; e.face = H.x > e.x ? 1 : -1; continue; } e.x += dx / d * sp; e.y += dy / d * sp * 0.7; e.face = dx > 0 ? 1 : -1; } }
  /* 演出敵人不算擊殺、不掉寶；換圖就清掉 */
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkE, 100); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { L.length = 0; return en0.apply(this, arguments); }; })();
  (function hkK() { const R = G.RPG; if (!R || !R.onKill) return setTimeout(hkK, 100); const k0 = R.onKill; R.onKill = function (e) { if (e && e._scn) return; return k0.apply(this, arguments); }; })();
})();
