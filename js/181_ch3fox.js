/* ============================================================
 * 檔名    : 181_ch3fox.js
 * Version : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.847.0  (2026-12-26)　第 5 批任務改版：第 3、7、10、11、12 章的玩法與台詞；演出撞圖改排隊；城中一日不會卡住；水妖會搶竹筒
 * 舊版    : r3.796.0  (2026-12-17)　任務演出：施法守點／護送共用系統（小雪收回力量、狐狸迎親樣本）
 * 舊版    : r3.306.2  (2026-12-01)　台詞改用人物編號（第三批）
 * 舊版    : r3.264.0  (2026-11-29)　r3.264.0：換上正式素材：狐嫁新娘（待機／走路／鞠躬／點符）、提燈隨從、撐傘侍女、浮空狐火燈籠、紙片碎散
 * 內容    : ・迎親隊（狐族長者＋4 隻提燈狐＋新娘）：紅葉狐徑、稻架農家、迎賓大廳，第 3 章主線進行到那裡時站在畫面上。
 *           ・假新娘：腳下幾乎沒有影子、身體微微浮著（臨時圖：女性路人換白色，正式圖到了再換）。
 *           ・當場揭穿：新娘碎成紙片，三隻式神（一隻精英）在迎賓廳現形開打；提示「式神逃往狐社前庭」。
 *           ・將計就計：選完新娘往東走出迎賓廳；到狐社前庭先演她獨自走進鳥居、點符，再接原本的台詞，最後化成紙片飛走。
 *           ・後日談（迎賓廳）：真新娘（白無垢、有影子）回到迎親隊。
 *           ・選項文字寫出後果與去向；狐社那一步的目標寫出要去哪。
 * 依賴    : 53_quest（Q.by／build／choice）、20_npc／67_cast（G.AMB.add）、54_story_a／b（c3_m1～c3_after）。
 * 素材    : n_fox_bride（idle／walk／bow／burn）、n_fox_lantern、n_fox_parasol、fx_c3fox（浮空燈籠）、fx_c3burst（紙片碎散）。同名隨從帶 noMerge，避免 67_cast 合併成一個。
 * ============================================================ */
(function () {
  'use strict';
  const Q = G.QST, SC = G.SC, F = () => G.SAVE.data.flags, ctx = G.ctx; if (!Q) return;
  const BRIDE_U = 'n_fox_bride', say = (who, text) => ({ who, text }), nar = t => say('', t);
  const sv = id => (G.SAVE.data.qs || {})[id], at = (id, s) => { const v = sv(id); return !!(v && !v.done && v.s === s); }, done = id => Q.isDone(id), C = k => Q.choice(k);
  const node = k => { const n = SC.def && SC.def.nodes; return (n && n[k]) || [SC.def ? SC.def.w / 2 : 800, 600]; };
  let MINE = [], PAP = [];
  const tag = n => { if (n) { n._c3 = 1; MINE.push(n); } return n; };
  function clear() { G.NPC = G.NPC.filter(n => !n._c3 || n._walk); if (G.AMB) G.AMB.list = G.AMB.list.filter(n => !n._c3 || n._walk); MINE = MINE.filter(n => n._walk); }
  function add(u, x, y, o) { const p = (SC.snap && SC.snap(x, y, 'open', 120)) || [x, y]; return G.AMB.add(u, p[0], p[1], Object.assign({ hold: 1, noMerge: 1 }, o || {})).then(n => { if (n) { n.hold = true; n.st = 'idle'; n.pace = 0; } return tag(n); }); }
  function bride(x, y, fake) { return add(BRIDE_U, x, y, { name: fake ? '新娘' : '狐嫁新娘' }).then(n => { if (!n) return n; n._bride = 1; n._fake = !!fake; n.face = -1; if (fake) n.fly = 0.001; n.onTalk = () => { if (!fake) lock(n, 'bow', 1400); G.DLG.start(fake ? [nar('（新娘低著頭，一動也不動。綿帽子底下，看不見她的眼睛。）')] : [say('狐嫁新娘', '……謝謝你們，把我找回來。')]); }; return n; }); }
  const lock = (n, a, ms) => { n._lock = a; n._lockT = performance.now(); if (ms) setTimeout(() => { if (n._lock === a) n._lock = null; }, ms); };
  /* r3.264.0：迎親隊＝前方兩位提燈隨從（錯開步相）＋新娘左後方撐傘侍女＋後面兩隻狐狸；浮空狐火燈籠由 drawFx 畫 */
  function foxes(x, y, n, dir, all) { const bh = G.HERO_H * SC.depth(y) * 0.86, face = f => { if (f) f.face = dir; return f; }, L = [
      add('n_fox_lantern', x + dir * bh * 0.85, y - 14, {}).then(face).then(f => add('n_fox_lantern', x + dir * bh * 1.5, y + 12, {}).then(g => { if (g) g.ms = 600; face(g); return f; })),
      add('n_fox_parasol', x - dir * bh * 0.32, y - 8, {}).then(face)];
    if (all) for (const d of [-16, 26]) L.push(add('n_fox_lantern', x - dir * bh * 0.95, y + d, {}).then(face));   /* r3.847.0：第一次見面就看得到 13 隻 */
    for (let i = 0; i < Math.min(all ? 7 : 2, n); i++) L.push(add('n_a_fox', x - dir * (bh * (all ? 1.5 : 0.9) + i * (all ? 34 : 46)), y + (i % 2 ? 26 : -18), {}).then(face)); return Promise.all(L); }
  /* ---------- 紙片特效 ---------- */
  function paper(x, y, n) { for (let i = 0; i < (n || 26); i++) PAP.push({ x, y: y - 40 - Math.random() * 60, vx: (Math.random() - 0.5) * 7, vy: -Math.random() * 4 - 1, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, t: 0, life: 60 + Math.random() * 30, s: 4 + Math.random() * 5 }); }
  const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); try { drawPapW(); } catch (x) { PAP = []; } return r; };
  let BUR = []; const burst = (x, y, face) => { BUR.push({ x, y, face, t0: performance.now() }); paper(x, y, 12); };
  function drawBur() { const u = G.ANIM.get('fx_c3burst'); if (!u) { if (BUR.length) G.ANIM.load('fx_c3burst').catch(() => {}); return; } const r = u.act.burst;
    BUR = BUR.filter(b => performance.now() - b.t0 < G.ANIM.dur(r) + 100); for (const b of BUR) G.ANIM.draw(u, G.ANIM.frameAt(r, performance.now() - b.t0), b.x, b.y, G.HERO_H * 0.86 * SC.depth(b.y) / u.refH, b.face < 0); }
  function drawLan() { const u = G.ANIM.get('fx_c3fox'), b = MINE.find(n => n._bride && G.NPC.includes(n)); if (!b) return; if (!u) { G.ANIM.load('fx_c3fox').catch(() => {}); return; }
    const k = G.HERO_H * SC.depth(b.y), sc = 0.28 * k / 99, d = b.face || 1; for (let i = 0; i < 3; i++) { const x = b.x + d * k * (0.2 + i * 0.55) + Math.sin(G.t * 0.03 + i * 2) * k * 0.08, y = b.y - k * (1.15 + 0.12 * (i % 2)) + Math.sin(G.t * 0.05 + i) * 4;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; G.ANIM.draw(u, G.ANIM.frameAt(u.act.lantern, performance.now() + i * 300), x, y, sc, false, 0.9); ctx.restore(); } }
  function drawPapW() { drawBur(); drawLan(); if (!PAP.length) return; ctx.save(); for (const p of PAP) { p.t++; p.x += p.vx; p.y += p.vy; p.vy += 0.06; p.vx *= 0.98; p.r += p.vr; const a = Math.max(0, 1 - p.t / p.life);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.t % 20 < 10 ? '#f4efe2' : '#d9d2c0'; ctx.fillRect(-p.s / 2, -p.s * 0.7, p.s, p.s * 1.4); ctx.fillStyle = 'rgba(30,20,20,.8)'; ctx.fillRect(-p.s * 0.2, -p.s * 0.3, p.s * 0.4, p.s * 0.15); ctx.restore(); }
    ctx.restore(); PAP = PAP.filter(p => p.t < p.life); }
  /* 新娘：鞠躬／點符時鎖定動作（路人動畫每次切狀態會重設時間，所以自己計時） */
  const dn0 = G.drawNpc; G.drawNpc = function (n) { if (!n || !n._lock || !n.un || !n.un.act[n._lock]) return dn0.apply(this, arguments); const a = n.act, m = n.ms; n.act = n._lock; n.ms = performance.now() - n._lockT; try { return dn0.apply(this, arguments); } finally { n.act = a; n.ms = m; } };
  /* ---------- 依進度擺迎親隊 ---------- */
  function stage(id) { clear(); BUR = []; if (!G.AMB || !G.AMB.add) return; if (/^W_R03_0[1345]$/.test(id)) ['n_fox_bride', 'n_fox_lantern', 'n_fox_parasol', 'fx_c3fox', 'fx_c3burst'].forEach(k => G.ANIM.load(k).catch(() => {}));
    if (id === 'W_R03_01' && at('c3_m1', 0)) { const c = node('center'); bride(c[0] + 150, c[1] + 10, 1); foxes(c[0] + 150, c[1] + 10, 7, -1, 1); }
    else if (id === 'W_R03_04' && (at('c3_m1', 4) || (sv('c3_m2') && !done('c3_m2')))) { const c = node('center'); bride(c[0] + 80, c[1] - 40, 1); foxes(c[0] + 80, c[1] - 40, 4, 1); }
    else if (id === 'W_R03_04' && at('c3_after', 0)) { const c = node('center'); bride(c[0] + 60, c[1], 0); foxes(c[0] + 60, c[1], 4, 1); }
    else if (id === 'W_R03_05' && at('c3_m3', 0) && C('c3_bride') === 'follow' && !F().c3walk) { /* 由 fn 步驟演出 */ } }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); PAP = []; MINE = []; G.STORY.later(40, () => { if (SC.id === id) try { stage(id); } catch (x) { console.warn('c3', x); } }); return r; };
  /* ---------- 選項：揭穿／跟蹤 ---------- */
  function reveal() { const b = MINE.find(n => n._bride); const x = b ? b.x : G.H.x + 120, y = b ? b.y : G.H.y; if (b) { burst(x, y, b.face); G.NPC = G.NPC.filter(n => n !== b); G.AMB.list = G.AMB.list.filter(n => n !== b); }
    G.UI.banner('假新娘現形', '紙做的式神！'); const lv = Math.max(SC.def.lv || 1, 1);
    G.ASSET.enemies(['shikigami']).then(() => { if (SC.id !== 'W_R03_04') return; for (let i = 0; i < 3; i++) { const e = G.spawnOni(x + (i - 1) * 70, y + (i % 2 ? 30 : -20), 20 + i * 15, lv + (i ? 0 : 2), 'shikigami'); if (e && !i && G.EV && G.EV.H && G.EV.H.elite) G.EV.H.elite(e, 3); } });
    G.STORY.later(240, () => G.UI.toast('其中一隻式神往「狐社前庭」逃了')); }
  function follow() { const b = MINE.find(n => n._bride); if (!b) return; const ex = node('east_arrival'); b.hold = false; b.st = 'walk'; b.tx = ex[0] + 120; b.ty = ex[1]; b.spd = 0.9; b.face = 1;
    G.STORY.later(30, () => G.UI.toast('新娘一個人往東邊走了……身上的狐火記號還亮著')); G.STORY.later(220, () => { G.NPC = G.NPC.filter(n => n !== b); G.AMB.list = G.AMB.list.filter(n => n !== b); }); }
  (function hk(n) { n = n || 0; const q2 = Q.by && Q.by.c3_m2, q3 = Q.by && Q.by.c3_m3; if (!q2 || !q3) { if (n < 200) setTimeout(() => hk(n + 1), 100); return; } if (q2._fox) return; q2._fox = 1;
    const ch = q2.steps[1]; if (ch && ch.opts) { const [o1, o2] = ch.opts; if (o1) { o1.label = '當場揭穿（在這裡打倒式神）'; const on1 = o1.on; o1.on = () => { on1 && on1(); G.STORY.later(20, reveal); }; }
      if (o2) { o2.label = '將計就計（今晚跟蹤她到狐社前庭）'; const on2 = o2.on; o2.on = () => { on2 && on2(); G.STORY.later(20, follow); }; } }
    /* 狐社前庭：目標寫清楚；跟蹤路線先演新娘獨自走進鳥居、點符，再接原本台詞 */
    const s0 = q3.steps[0]; Object.defineProperty(s0, 'text', { get: () => C('c3_bride') === 'follow' ? '入夜後，跟著狐火記號到「狐社前庭」' : '追逃走的式神到「狐社前庭」', configurable: true });
    const t0 = s0.t; Object.defineProperty(s0, 't', { get: () => (C('c3_bride') === 'follow' && !F().c3walk && SC.id === 'W_R03_05') ? 'fn' : t0, set: () => {}, configurable: true });
    s0.run = () => walk(); })();
  function walk() { if (walk.on) return; walk.on = 1; const w = node('west_arrival'), c = node('center'); G.H.x = w[0] + 40; G.H.y = w[1]; G.H.face = 1;
    bride(w[0] + 200, w[1], 1).then(b => { if (!b) { walk.on = 0; F().c3walk = 1; return Q.build(); } b.face = 1; b._walk = 1;
      G.DLG.start([nar('（天黑了。新娘一個人走進狐社前庭，袖口上的狐火記號一閃一閃。）'), say('kuzuha', '……別靠太近。她回頭的時候，就站著別動。')], () => {
        b.hold = false; b.st = 'walk'; b.tx = c[0] + 160; b.ty = c[1] - 20; b.spd = 0.7;
        const chk = (k) => { if (SC.id !== 'W_R03_05') { walk.on = 0; return; } if (Math.hypot(b.x - b.tx, b.y - b.ty) > 14 && k < 600) { if (G.H.x > b.x - 90) G.H.x = b.x - 90; return G.STORY.later(5, () => chk(k + 1)); }
          b.hold = true; b.st = 'idle'; b.face = -1; lock(b, 'burn'); G.FX.push({ k: 'spark', x: b.x + 10, y: b.y - 60, t: 0, life: 40 });
          const s0 = Q.by.c3_m3.steps[0], L0 = typeof s0.lines === 'function' ? s0.lines() : (s0.lines || []);
          G.DLG.start([nar('（她在鳥居後停下，從袖子裡抽出一張符，點上了火。）')].concat(L0), () => { F().c3walk = 1; G.SAVE.markDirty(); walk.on = 0; Q.next('c3_m3');   /* 直接接原本的台詞，再推進到下一步 */
            G.STORY.later(30, () => { if (!G.NPC.includes(b)) return; burst(b.x, b.y, b.face); G.NPC = G.NPC.filter(n => n !== b); G.AMB.list = G.AMB.list.filter(n => n !== b); G.UI.toast('式神化成紙片，往月夜稻田飛去了'); }); }); };
        chk(0); }); }); }
  G.C3FOX = { stage, reveal, follow, walk, bride: () => MINE.find(n => n._bride && G.NPC.includes(n)) };
})();
