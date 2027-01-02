/* ==========================================================================
 * 神諭之地 — 22_event.js
 * 版本    : r3.892.0  (2027-01-02)　障礙物（大石、倒樹）放到 86 張地圖，怪掉的東西、要調查的東西不會被擋住；奧丁大廳、奧林匹斯神殿各 12 位士兵，站崗的擋得住人；奧丁坐上王座、宙斯坐著不再跳動；六位新居民（忒亞、卡利俄佩、蘭之助、阿濱、杜若、荷娘）；第一章赤鬼先打完才輪到其他任務；夥伴不再打空氣；看板任務的地圖分散
 * 舊版    : r3.884.0  (2027-01-01)　新居民、兩座橋分層、夥伴轉向一條規則、劇情排同一條隊、新台詞、舊圖移到備用分支
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 隨機事件、世界事件、副本與合戰入口、陣地
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            220　22_event
 *            230　23_warp
 *           1310　136_fort
 *           1350　140_events
 *           1360　141_wboss
 *           2620　280_wev_gate
 * ========================================================================== */

/* ■ 22_event
 * 說明    : 隨機事件（野外 13 種＋各章專屬）、世界事件（每 20 分鐘輪替）、世界頭目（1 小時復活）、
 *           事件寶箱／地藏（P7 道具圖）、妖玉（新貨幣）、難度倍率（副本／合戰用，23_warp 設定）。
 * 說明    : ・隨機事件：進野外地圖 25%（連續兩張圖不會都有），頭目圖、副本、劇情首次通過時不觸發。
 *           ・事件期間一般妖怪暫停（只出事件怪）；完成後恢復。目標顯示在 HUD 上方。
 *           ・世界事件存 G.SAVE.data.wev {k,map,until,done}；世界頭目擊殺時間存 wbT。
 *           ・敵人等級＝max(地圖等級, 主角等級)（世界事件／世界頭目）；一般隨機事件用地圖等級。
 *           ・道具（寶箱、地藏、營寨）用 G.NPC 排序繪製（n.prop），點擊走 G.UI.near。
 * 依賴    : 20_npc（G.AMB.add／remove／bubble）、02_scene、03_actors（spawnOni）、07_rpg、18_world、21_shop。
 */
G.MOD(220, '22_event', (function () {
  'use strict';
(function () {
  const ctx = G.ctx, SC = G.SC, AM = G.AMB, S = G.FN.save, F = G.FN.flags, rd = G.FN.rpg;
  const rnd = G.FN.pick, has = t => G.ENEMY_IDX && G.ENEMY_IDX[t];
  const EV = G.EV = { cur: null, cool: 0, mul: null, props: [] };
  const PSC = { chest_village_normal_closed: 22, chest_village_normal_open: 22, chest_village_rare_closed: 24, chest_village_rare_open: 30, chest_village_legend_closed: 28, chest_village_legend_open: 27,
    save_shrine_village_idle: 50, warp_village_disabled: 26, lost_parcel_static: 34, rice_cargo_static: 36, broken_wheel_static: 34, break_village_crate_intact: 24, break_village_barrel_intact: 24, wood_barrier_close: 58, sign_village_idle: 40 };
  let PR = null; G.ANIM.load('pr_ev').then(u => { PR = u; }).catch(e => console.warn(e));

  /* ---------- 共用 ---------- */
  const heroLv = () => G.RPG.effLv ? G.RPG.effLv() : rd().lv;   /* r3.268.0：事件與世界頭目看有效等級 */
  function spot(minD, maxD, cx, cy) { cx = cx === undefined ? G.H.x : cx; cy = cy === undefined ? G.H.y : cy;
    for (let k = 0; k < 80; k++) { const a = Math.random() * 6.283, r = minD + Math.random() * (maxD - minD), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.5;
      if (x > 60 && x < SC.def.w - 60 && SC.room(x, y) >= 3) return [x, y]; }
    for (let k = 0; k < 200; k++) { const x = 100 + Math.random() * (SC.def.w - 200), y = SC.y0 + Math.random() * (SC.y1 - SC.y0); if (SC.room(x, y) >= 3) return [x, y]; }
    return [G.H.x, G.H.y]; }
  function elite(e, k) { e.elite = 1; e.hp = e.hpMax = Math.round(e.hpMax * (k || 3)); e.atk = Math.round(e.atk * 1.3); e.ratio *= 1.15; return e; }
  function foesOf(d) { return (d.foes || []).filter(has); }
  /* 一波：types 隨機，count 隻，圍在 (cx,cy) */
  function wave(c, types, count, o) { o = o || {}; types = types.filter(has); if (!types.length) types = foesOf(SC.def); if (!types.length) types = ['akaoni'];
    const out = []; for (let i = 0; i < count; i++) { const p = spot(o.r0 || 170, o.r1 || 320, o.cx, o.cy), e = G.spawnOni(p[0], p[1], 20 + i * 22, c.lv + (o.lvUp || 0), rnd(types)); e.ev = 1; out.push(e); }
    if (o.elite) { const p = spot(150, 260, o.cx, o.cy), e = elite(G.spawnOni(p[0], p[1], 40, c.lv + 2, o.elite), o.ek || 4); e.ev = 1; e.boss = !!o.boss; out.push(e); c.bossE = e; if (o.onE) try { o.onE(e); } catch (x) { console.warn(x); } }
    return out; }
  const alive = () => G.E.filter(e => e.ev && e.st !== 'dead').length;
  function load(types) { return G.ASSET.enemies(types.filter(has)); }
  function loot(kind, o) { const p = spot(20, 60); G.LOOT.push(Object.assign({ x: p[0], y: p[1], t: 0, kind }, o)); }
  function itemQ(lv, q0) { let it = null; for (let k = 0; k < 120; k++) { it = G.RPG.roll(lv, SC.def.region || 'wind'); if (it.q >= q0) break; } if (it.q < q0) it.q = q0; return it; }
  /* 獎勵：m＝倍率，q＝保底品質，yg＝妖玉 */
  function reward(c, m, q, yg) { const lv = c.lv; loot('gold', { v: Math.round((25 + lv * 7) * m) });
    const mk = Object.keys(G.RPG.MATS); loot('mat', { id: rnd(mk), n: 2 + Math.floor(m) });
    if (q !== undefined && q >= 0) loot('item', { it: itemQ(lv, q) });
    if (yg) { rd().yg = (rd().yg || 0) + yg; G.SAVE.markDirty(); G.UI.toast('妖玉 +' + yg); } }
  function finish(c, title, sub) { if (c.done) return; c.done = true; if (c.world && S().wev) S().wev.done = 1; G.UI.banner(title || (c.n + '　完成'), sub || ''); G.SAVE.markDirty(); resume(); }
  function fail(c, why) { if (c.done) return; c.done = true; c.failed = true; G.UI.banner(c.n + '　失敗', why || ''); resume(); }
  function resume() { const d = SC.def; if (!d.safe && d.spawn && G.STORY.autoSpawnOk(SC.id)) { SC.auto = true; SC.respawnT = 0; } }
  /* ---------- 道具（寶箱、地藏…） ---------- */
  function prop(k, x, y, o) { const n = Object.assign({ prop: 1, k, x, y, face: 1, alpha: 0 }, o || {}); EV.props.push(n); G.NPC.push(n); return n; }
  function unprop(n) { EV.props = EV.props.filter(q => q !== n); const i = G.NPC.indexOf(n); if (i >= 0) G.NPC.splice(i, 1); }
  const dn0 = G.drawNpc;
  G.drawNpc = function (n) { if (!n.prop) return dn0(n); if (!PR) return; const rec = PR.act[n.k]; if (!rec) return; const f = rec.f[rec.f.length - 1], s = SC.depth(n.y), sc = (PSC[n.k] || 30) * s / f[3];
    if (n.opened) { n.label = null; n.glow = 0; n.op = (n.op || 0) + 1; n.alpha = Math.max(0, 1 - Math.max(0, n.op - 40) / 50);   // r3.56.0：打開後 0.7 秒開始淡出、1.5 秒移除
      if (n.op > 90) { G.NPC = G.NPC.filter(q => q !== n); EV.props = EV.props.filter(q => q !== n); return; } }
    else if (n.alpha < 1) n.alpha = Math.min(1, n.alpha + 0.05);
    if (G.shE) G.shE(ctx, n.x, n.y, f[2] * sc * 0.42, f[2] * sc * 0.12, null, 0.28); else { ctx.fillStyle = 'rgba(30,20,10,.3)'; ctx.beginPath(); ctx.ellipse(n.x, n.y, f[2] * sc * 0.42, f[2] * sc * 0.12, 0, 0, 6.283); ctx.fill(); }
    if (n.glow) { const a = 0.35 + 0.25 * Math.sin(G.t * 0.12); const rx = f[2] * sc * 0.8; ctx.save(); ctx.translate(n.x, n.y); ctx.scale(1, 0.32); const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); gg.addColorStop(0, `rgba(255,224,130,${a})`); gg.addColorStop(0.6, `rgba(255,214,120,${a * 0.5})`); gg.addColorStop(1, 'rgba(255,214,120,0)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 6.283); ctx.fill(); ctx.restore(); if (G.t % 14 === 0 && G.KF && G.KF.use) G.KF.use('holy', () => G.KF.motes(n.x + (Math.random() - 0.5) * rx, n.y, 0.05, 1, { up: 1.2, sp: 0.15, life: 36, sz: 0.7 })); }   /* r3.196.0：可互動物件地光改柔邊光暈＋上升光點 */
    G.ANIM.draw(PR, f, n.x, n.y, sc, false, n.alpha); };
  /* ---------- 事件定義（野外隨機） ---------- */
  const SPEC = G.DATA['22_event'].SPEC;
  const BANDIT = ['bandit_knife', 'bandit_axe', 'bandit_archer', 'sanzoku'], RONIN = ['nobushi', 'yariron', 'kengo'], DOMA = ['doma_spear_soldier', 'doma_shield_soldier', 'doma_archer', 'doma_soldier'];
  /* 多波推進：W＝[[types,count,opt]...] */
  function waves(c, W, onDone) { c.W = W; c.wi = -1; c.next = () => { c.wi++; if (c.wi >= W.length) return onDone(); const [t, n, o] = W[c.wi]; wave(c, t, n, o); if (c.wi > 0) G.UI.toast('第 ' + (c.wi + 1) + '／' + W.length + ' 波'); };
    c.wstep = () => { if (c.wi >= 0 && c.wi < W.length && c.spawned && (alive() === 0 || (c.early && c.wi < W.length - 1 && alive() <= 2))) c.next(); };   /* r3.567：小型事件剩 2 隻就出下一波（最後一波照舊要全清） */
    load([].concat(...W.map(w => w[0].concat(w[2] && w[2].elite ? [w[2].elite] : [])))).then(() => { if (EV.cur !== c) return; c.spawned = true; c.next(); }); }
  const RAND = [
    { k: 'peddler', n: '行商路過', w: 10, quiet: 1, start(c) { const p = spot(120, 260); const pu = rnd(['n_stall_vendor', 'n_vendor_human', 'n_old_man']);   /* 路上的人用通用的人物圖，不借城裡住戶的（原本吉次用砂狐的圖，看起來砂狐多一個） */ AM.add(pu, p[0], p[1], { name: '行商・' + ({ n_stall_vendor: '小鈴', n_vendor_human: '吉次', n_old_man: '與平' })[pu], shop: 'peddler_' + Date.now(), hold: 1 })
      .then(n => { if (n) { c.npc = n; AM.bubble(n, '走過路過別錯過！', 140); } }); c.obj = () => '行商人在附近：可以買特殊貨品'; G.UI.banner('行商路過', '附近有走商人，貨品城裡買不到'); } },
    { k: 'child', n: '迷路小孩', w: 7, quiet: 1, start(c) { const p = spot(150, 300); AM.add(rnd(['n_renta', 'n_yuzukichi']), p[0], p[1], { hold: 1, name: '迷路的孩子', noMerge: 1, own: 1, onTalk: n => {
        G.DLG.start([{ who: n.name, text: '嗚……我找不到回村子的路了……' }, ...G.LN('22_event.1'), { who: n.name, text: '真的嗎？你不會丟下我吧？' }], () => {
          n.follow = true; n.onTalk = m => AM.bubble(m, '要到村子了嗎？', 90); EV.escort = { u: n.u, name: n.name, lv: c.lv }; finish(c, '迷路小孩', '帶他到任何一個城鎮或村莊'); }); } })
      .then(n => { if (n) AM.bubble(n, '嗚嗚……', 160); }); c.obj = () => '有個孩子在哭……'; } },
    { k: 'ronin', n: '浪人挑戰', w: 8, start(c) { const t = RONIN.filter(has); if (!t.length) return c.skip = 1; load(t).then(() => { if (EV.cur !== c) return;
      const p = spot(160, 240), e = elite(G.spawnOni(p[0], p[1], 90, c.lv + 3, rnd(t)), 4.5); e.ev = 1; for (let i = 0; i < 2; i++) { const q = spot(120, 220, p[0], p[1]); G.spawnOni(q[0], q[1], 110 + i * 30, c.lv, rnd(t)).ev = 1; } c.spawned = true;   /* r3.567：帶 2 個手下 */ G.UI.banner('浪人挑戰', '「聽說你很強。拔刀吧。」'); });
      c.obj = () => '浪人挑戰：擊敗浪人'; c.step = () => { if (c.spawned && !alive()) { reward(c, 2.2, 1); finish(c); } }; } },
    { k: 'bandit', n: '山賊攔路', w: 8, start(c) { const p = spot(100, 200); AM.add(rnd(['n_handcart_porter', 'n_t_human_carrier']), p[0], p[1], { hold: 1, name: '挑夫', noMerge: 1, own: 1, onTalk: n => AM.bubble(n, c.done ? '謝謝你！這是一點心意。' : '救命啊！山賊要搶貨！', 120) })
      .then(n => { if (n) { c.npc = n; AM.bubble(n, '救命啊——！', 160); } });
      c.early = 1; waves(c, [[BANDIT, 5, { cx: p[0], cy: p[1] }], [BANDIT, 6, { cx: p[0], cy: p[1] }], [BANDIT, 4, { cx: p[0], cy: p[1], elite: 'bandit_leader', ek: 4 }]], () => { reward(c, 2.5, 1); if (c.npc) AM.bubble(c.npc, '謝謝你！這些拿去吧！', 160); finish(c, '山賊攔路　擊退', '挑夫送了謝禮'); });
      c.obj = () => '山賊攔路：保護挑夫（第 ' + (c.wi + 1) + '／3 波）'; G.UI.banner('山賊攔路', '有挑夫被山賊包圍了！'); } },
    { k: 'ambush', n: '伏擊', w: 8, start(c) { const f = foesOf(SC.def); c.early = 1; waves(c, [[f, 6, { r0: 120, r1: 220 }], [f, 7, { r0: 120, r1: 220 }], [f, 7, { r0: 120, r1: 220, lvUp: 1 }]], () => { reward(c, 2, 0); finish(c, '突破伏擊'); });
      c.obj = () => '伏擊：撐過 3 波（第 ' + (c.wi + 1) + ' 波）'; G.UI.banner('伏擊！', '妖怪從四面八方圍上來了'); } },
    { k: 'chest', n: '路邊寶箱', w: 8, quiet: 1, start(c) { const p = spot(140, 320), mim = Math.random() < 0.3, ch = prop(Math.random() < 0.2 ? 'chest_village_rare_closed' : 'chest_village_normal_closed', p[0], p[1], { glow: 1, label: '寶箱' });
      ch.run = () => { if (ch.opened) return; ch.opened = 1; ch.glow = 0; ch.k = ch.k.replace('closed', 'open'); if (G.SFX) G.SFX.play('chest', { cl: 'ui' });
        if (mim) { const t = ['karakasa', 'onichochin', 'chochin'].filter(has); load(t).then(() => { const e = elite(G.spawnOni(ch.x + 30, ch.y, 10, c.lv + 2, rnd(t.length ? t : ['akaoni'])), 3); e.ev = 1; for (let i = 0; i < 2; i++) { const q = spot(90, 180, ch.x, ch.y); G.spawnOni(q[0], q[1], 30 + i * 20, c.lv, rnd(t.length ? t : ['akaoni'])).ev = 1; } c.spawned = 1;   /* r3.567：寶箱妖帶 2 隻小妖 */ c.mim = 1; G.UI.banner('寶箱妖！', '寶箱咬人了'); }); SC.auto = false; }
        else { reward(c, 1.5, ch.k.includes('rare') ? 2 : 1); finish(c, '打開寶箱', ''); } };
      c.step = () => { if (c.mim && c.spawned && !alive()) { reward(c, 2.5, 2); finish(c, '寶箱妖　擊敗'); } }; c.obj = () => ch.opened ? (c.mim && !c.done ? '寶箱妖：擊敗牠' : '') : '附近有個寶箱'; } },
    { k: 'injured', n: '受傷旅人', w: 6, quiet: 1, start(c) { const p = spot(140, 280); AM.add(rnd(['n_t_human_carrier', 'n_t_human_townswoman']), p[0], p[1], { hold: 1, name: '受傷的旅人', noMerge: 1, own: 1, onTalk: n => {
        const cs = G.SHOP && G.SHOP.cons(); if (c.done) return AM.bubble(n, '多虧了你，我好多了。', 100);
        if (cs && (cs.herb > 0 || cs.herb2 > 0)) { const k = cs.herb > 0 ? 'herb' : 'herb2'; G.DLG.start([{ who: n.name, text: '被妖怪抓傷了……你有藥嗎？' }, ...G.LN('22_event.2'), { who: n.name, text: '謝謝……這是我身上最值錢的東西，收下吧。' }], () => { cs[k]--; reward(c, 1.8, 2); finish(c, '幫助了受傷的旅人'); }); }
        else G.DLG.start([{ who: n.name, text: '被妖怪抓傷了……你有藥嗎？' }, ...G.LN('22_event.3')]); } })
      .then(n => { if (n) AM.bubble(n, '好痛……', 160); }); c.obj = () => c.done ? '' : '有人倒在路邊'; } },
    { k: 'jizo', n: '地藏祈福', w: 6, quiet: 1, start(c) { const p = spot(140, 300), j = prop('save_shrine_village_idle', p[0], p[1], { glow: 1, label: '路邊地藏' });
      j.run = () => { if (c.done) return G.UI.toast('已經祈福過了'); G.H.hp = G.H.hpMax; G.BUFF.add('atk', 10, 18000); G.BUFF.add('crit', 5, 18000); j.glow = 0; finish(c, '地藏祈福', '生命全滿，5 分鐘內攻擊 +10%、會心 +5%'); };
      c.obj = () => c.done ? '' : '路邊有一尊地藏'; } },
    { k: 'foxwed', n: '狐狸娶親', w: 9, ch: [3, 3], quiet: 1, start(c) { const y = (SC.y0 + SC.y1) / 2, far = G.H.x < SC.def.w / 2, x0 = far ? SC.def.w - 160 : 160, x1 = SC.def.w / 2 + (far ? 120 : -120), dir = far ? 1 : -1, list = ['n_fox_lantern', 'n_a_fox', 'n_a_fox', 'n_a_fox', 'n_a_fox'];
      G.UI.banner('狐狸娶親', '別靠近隊伍，安靜地讓牠們過去'); c.obj = () => '狐狸娶親：別靠近隊伍　' + Math.max(0, Math.ceil((c.T || 0) / 60)) + ' 秒'; c.T = 1500; c.q = [];
      list.forEach((u, i) => { let yy = y + (i % 2 ? 14 : -10), xx = x0 + dir * i * 46; if (!SC.walkable(xx, yy)) yy = y; AM.add(u, xx, yy, { march: 1, R: 0, spd: 0.42, st: 'walk', tx: x1, ty: yy, hx: x1, hy: yy, onArrive: n => { n.gone = 1; } }).then(n => n && c.q.push(n)); });
      c.step = () => { if (c.done) return; c.T--; if (c.q.some(n => Math.hypot(n.x - G.H.x, (n.y - G.H.y) * 1.5) < 70)) { c.q.forEach(n => AM.remove(n)); fail(c, '隊伍被驚動，消失在霧裡'); return; }
        if (c.T <= 0 || (c.q.length && c.q.every(n => n.gone))) { c.q.forEach(n => AM.remove(n)); rd().mats.jade = (rd().mats.jade || 0) + 3; reward(c, 2, 2, 1); finish(c, '狐狸娶親', '狐族送來回禮：勾玉原石 ×3'); } }; } },
    { k: 'fog', n: '迷霧', w: 6, start(c) { EV.fog = 1; const f = foesOf(SC.def); load(f).then(() => { if (EV.cur !== c) return; for (let i = 0; i < 2; i++) { const p = spot(220, 420), e = elite(G.spawnOni(p[0], p[1], 60 + i * 40, c.lv + 2, rnd(f)), 3); e.ev = 1; } c.spawned = 1; });
      c.drop = 2; c.keepSpawn = 1; c.obj = () => '迷霧：精英出沒，掉寶 ×2'; G.UI.banner('迷霧瀰漫', '看不清的地方，藏著更強的妖怪'); } },
    { k: 'herd', n: '動物群', w: 5, quiet: 1, start(c) { const pool = (G.NPCD.FIELD[SC.def.ch || 1] || []).filter(u => !/sparrow|crow|butterfly|dragonfly/.test(u)); if (!pool.length) return c.skip = 1;
      const u = rnd(pool), p = spot(180, 340); for (let i = 0; i < 4; i++) AM.add(u, p[0] + (Math.random() - 0.5) * 90, p[1] + (Math.random() - 0.5) * 30, { R: 70 });
      const ch = prop('chest_village_normal_closed', p[0], p[1] + 6, { glow: 1, label: '動物守著的東西' }); ch.run = () => { if (ch.opened) return; ch.opened = 1; ch.glow = 0; ch.k = 'chest_village_normal_open'; reward(c, 1.6, 1); finish(c, '動物群的寶物'); };
      c.obj = () => ch.opened ? '' : '一群動物圍著什麼東西'; } },
    { k: 'spec', n: '妖氣異變', w: 7, start(c) { const sp = SPEC[SC.def.ch] || SPEC[1]; c.n = sp[0]; const f = sp[1].filter(has).length ? sp[1] : foesOf(SC.def);
      c.early = 1; waves(c, [[f, 6], [f, 7], [f, 5, { elite: has(sp[2]) ? sp[2] : f[0], ek: 5 }]], () => { reward(c, 2.6, 2); finish(c, sp[0] + '　平息'); }); c.obj = () => sp[0] + '　第 ' + (c.wi + 1) + '／3 波'; G.UI.banner(sp[0], '這一帶的妖氣突然變濃了'); } },
    { k: 'doma', n: '道摩斥候', w: 5, p: 4, start(c) { c.early = 1; waves(c, [[DOMA, 6], [DOMA, 6, { elite: 'doma_ritualist', ek: 4 }]], () => { reward(c, 2.4, 2); finish(c, '擊退道摩斥候', '他們在找勾玉……'); });
      c.obj = () => '道摩斥候（第 ' + (c.wi + 1) + '／2 波）'; G.UI.banner('道摩斥候', '黑衣人在搜索這一帶'); } }
  ];
  /* ---------- 世界事件 ---------- */
  const TOWNS = [['W_R01_01', 1], ['T_ashihomura', 2], ['W_R05_05', 5], ['hub_city', 7], ['T_akebi', 8]];
  const WEV = {
    invade: { n: '妖怪入侵', d: m => '妖怪攻進了「' + nm(m) + '」！', town: 1, start(c) { const ch = Math.max(1, SC.def.ch || 1), sp = SPEC[ch] || SPEC[1], f = foesOf(G.D.scenes[(G.WORLD.chapters[ch] || []).filter(m => !(G.D.scenes[m] || {}).town)[1]] || {}).concat(sp[1]);
      AM.list.forEach(n => { if (!n.an && Math.random() < 0.5) AM.bubble(n, rnd(['救命啊！', '妖怪來了！', '快躲起來！']), 140); });
      EV.fort([G.H.x, G.H.y], 'invade');   // r3.54.0：村民架起的拒馬與篝火
      waves(c, [[f, 6], [f, 8], [f, 5, { elite: has(sp[2]) ? sp[2] : f[0], ek: 7, boss: 0 }]], () => { reward(c, 4, 2, 3); finish(c, '守住了' + nm(SC.id), '妖玉 +3'); AM.list.forEach(n => { if (!n.an && Math.random() < 0.5) AM.bubble(n, rnd(['得救了！', '謝謝你！', '好厲害……']), 140); }); });
      c.obj = () => '妖怪入侵（第 ' + (c.wi + 1) + '／3 波）'; } },
    camp: { n: '山賊據點', d: m => '山賊在「' + nm(m) + '」紮營了', start(c) { const p = spot(260, 420); ['wood_barrier_close', 'break_village_crate_intact', 'break_village_barrel_intact', 'rice_cargo_static'].forEach((k, i) => prop(k, p[0] + (i - 1.5) * 60, p[1] + (i % 2 ? 22 : -12)));
      EV.fort(p, 'camp');   // r3.54.0：拒馬、逆茂木、竹束、篝火、敵旗
      waves(c, [[BANDIT, 7, { cx: p[0], cy: p[1] }], [['bandit_archer', 'bandit_axe'], 8, { cx: p[0], cy: p[1] }], [BANDIT, 5, { cx: p[0], cy: p[1], elite: 'bandit_leader', ek: 8 }]], () => { reward(c, 4, 2, 3); finish(c, '剿滅山賊據點', '妖玉 +3'); });
      c.obj = () => '山賊據點（第 ' + (c.wi + 1) + '／3 波）'; } },
    ronins: { n: '浪人團', d: m => '一群浪人盤據在「' + nm(m) + '」', start(c) { EV.fort(spot(240, 360), 'ronin');
      waves(c, [[RONIN, 5], [RONIN, 6], [RONIN, 3, { elite: 'kengo', ek: 8 }]], () => { reward(c, 4, 2, 3); finish(c, '擊敗浪人團', '妖玉 +3'); });
      c.obj = () => '浪人團（第 ' + (c.wi + 1) + '／3 波）'; } },
    doma: { n: '道摩軍', p: 4, d: m => '道摩的軍隊出現在「' + nm(m) + '」', start(c) { const p = spot(300, 440); EV.fort(p, 'doma', c); c.fk = G.FUMU ? G.FUMU.armyKey() : null;   /* r3.256.0：最後一波由封務眾帶隊 */
      const q = [Math.max(120, Math.min(SC.def.w - 120, SC.def.w - p[0])), p[1]];   // r3.56.0：人數加倍＋第三波援軍從另一側
      waves(c, [[DOMA, 10, { cx: p[0], cy: p[1] }], [DOMA, 14, { cx: p[0], cy: p[1] }], [DOMA, 12, { cx: q[0], cy: q[1] }], [DOMA, 8, Object.assign({ cx: p[0], cy: p[1], elite: 'doma_ritualist', ek: 9 }, c.fk ? G.FUMU.boss(c.fk, 0) : {})]], () => { reward(c, 4.5, 3, 4); finish(c, '擊退道摩軍', '妖玉 +4'); if (c.fk && G.JW && !c._jw) { c._jw = 1; if (!G.JW.armyWin()) G.STORY.later(40, () => { if (!G.DLG.active()) G.DLG.start([G.FUMU.loseLine(c.fk)]); }); } });   /* 打完當場追回（家臣丟下玉）；102 換圖時看到 _jw 就不再追回 */
      c.obj = () => '道摩軍（第 ' + (c.wi + 1) + '／4 波）' + (c.fk ? '　帶隊：' + G.FUMU.R[c.fk].n : ''); if (c.fk) { G.FUMU.armyIntro(c.fk); const nx = c.next; c.next = () => { nx(); if (c.wi > 0 && c.wi < 3 && !c.done) G.STORY.later(50, () => G.FUMU.armyWave(c.fk, c.wi)); }; } } },
    hunt: { n: '討伐委託', d: m => '「' + nm(m) + '」的村民請求：打倒 15 隻妖怪', start(c) { c.kill = 0; c.keepSpawn = 1; c.obj = () => '討伐委託：' + c.kill + '／15'; c.onKill = () => { if (++c.kill >= 15) { reward(c, 3.5, 2, 2); finish(c, '討伐委託　完成', '妖玉 +2'); } }; } }
  };
  EV.WEV = WEV; EV.RAND = RAND;   /* r3.305.0：給 201_majin 加地圖事件 */
  EV.H = { reward, finish, fail, waves, wave, alive, spot, elite, load, foesOf, has, rnd, prop, unprop, begin: (d, x) => begin(d, x), DOMA, BANDIT, RONIN };   /* r3.113.0：給 140_events 用 */
  const nm = G.FN.mapName;
  /* r3.767.0：有任務在進行的圖、世界頭目所在的圖、劍豪正在演的圖，不放世界事件 */
  const busyX = (id, ok) => { const Q = G.QST, b = S().wb2; return !!((Q && Q.mapBusy && Q.mapBusy(id, ok)) || (b && !b.done && b.until > Date.now() && b.map === id) || (G.KENGO && G.KENGO.on && SC.id === id) || (G.QSTAGE && G.QSTAGE.Z && SC.id === id)); };   /* r3.844.0：地圖上正在演一段戲，世界事件先等 */
  EV.busyX = busyX;
  EV.world = function () { const s = S(), now = Date.now(); let w = s.wev; if (w && w.until > now) return w;
    const P = AM.P(), seen = s.seen || {}, maps = []; for (let c = 2; c <= Math.min(12, P); c++) (G.WORLD.chapters[c] || []).forEach(id => { const d = G.D.scenes[id]; if (d && !d.boss && !d.safe && seen[id] && !busyX(id)) maps.push(id); });
    if (!maps.length) ['W_R01_03', 'W_R01_04'].forEach(id => { if (seen[id]) maps.push(id); });
    const towns = TOWNS.filter(t => t[1] <= P && seen[t[0]]).map(t => t[0]);   // 只挑已到訪的地圖／城鎮
    const ks = Object.keys(WEV).filter(k => (!WEV[k].p || P >= WEV[k].p) && (!WEV[k].need || WEV[k].need()) && (WEV[k].map ? !!seen[WEV[k].map] : WEV[k].town ? towns.length : maps.length));   // r3.54.0：固定地圖／條件
    if (!ks.length) { w = s.wev = { k: null, map: null, until: now + 2 * 60000, done: 1 }; return w; }   // 還沒到過任何可用地圖：2 分鐘後再試
    const k = rnd(ks), map = WEV[k].map || (WEV[k].town ? rnd(towns) : rnd(maps));
    w = s.wev = { k, map, until: now + 20 * 60000, done: 0 }; G.SAVE.markDirty();
    if (G.mode === 'play') G.UI.banner('世界事件：' + WEV[k].n, WEV[k].d(map));
    return w; };
  EV.worldText = () => { const w = EV.world(), m = Math.max(0, Math.ceil((w.until - Date.now()) / 60000)); let t = !w.k ? '暫無' : (w.done ? '（已完成）' : '') + WEV[w.k].n + '・' + nm(w.map) + '　剩 ' + m + ' 分'; return t; };
  /* 頭目戰中禁止換圖：章節頭目進行中，或頭目已交戰（受過傷） */
  EV.bossLock = () => (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || G.E.some(e => e.boss && e.st !== 'dead' && e.hp > 0 && e.hp < e.hpMax) ? '頭目戰中，無法離開' : null;
  /* r3.466.0：五條大橋：場上還有敵人（弁慶、牛若丸、五條月夜）時出口鎖住，避免一碰就離開 */
  { const bl0 = EV.bossLock; EV.bossLock = () => bl0() || (G.SC.id === 'Q_gojo_bridge_duel' && G.E.some(e => e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train && (e.delay || 0) <= 0) ? '戰鬥中，無法離開' : null); }
  /* ---------- 進場 ---------- */
  function begin(def, extra) { const d = SC.def; const c = Object.assign({ n: def.n, k: def.k, lv: extra && extra.lv || d.lv || 1, t: 0 }, extra || {}); EV.cur = c; def.start(c); if (c.skip) { EV.cur = null; return null; } return c; }
  EV.enter = function (id) {
    if (G.CAMP && G.CAMP.map[id]) return;   /* 攻寨的戰場不出隨機事件 */
    EV.cur = null; EV.fog = 0; EV.props = []; EV.mul = null;
    const d = G.D.scenes[id]; if (d) { const s = S(); (s.seen = s.seen || {})[id] = 1; }   // 進場即記錄到訪
    if (!d || !F().prologue) return; const P = AM.P(), H = heroLv();   // 序幕（神社開場劇情）結束前不觸發任何事件
    /* 護送中的小孩：跟過來；到城鎮完成 */
    if (EV.escort) { const e = EV.escort;
      if (d.safe || /^T_|hub_city|W_R01_01/.test(id)) { const C9 = G.NPCD.CAST[id], res = !!(C9 && (C9.h || []).includes(e.u));   /* 這個鎮上已經住著同一張臉的孩子 → 不再放一個，跑回家了 */ if (!res) AM.add(e.u, G.H.x - 40, G.H.y + 6, { hold: 1, name: e.name, noMerge: 1, own: 1, onTalk: n => AM.bubble(n, '謝謝你，大哥哥！', 90) }).then(n => { if (n) AM.bubble(n, '是村子！謝謝你，大哥哥！', 180); });
        const c = { lv: Math.max(e.lv, d.lv || 1) }; setTimeout(() => { reward(c, 2.2, 1); G.UI.banner('護送完成', res ? '孩子跑回家了，家人送上謝禮' : '孩子的家人送上謝禮'); }, 600); EV.escort = null; }
      else AM.add(e.u, G.H.x - 40, G.H.y + 6, { follow: true, name: e.name, onTalk: n => AM.bubble(n, '要到村子了嗎？', 90) }); }
    /* 難度（23_warp 設定）：副本／合戰才有效 */
    const df = S().diff; if (df && !(d.dungeon || (S().war && S().war.map === id))) delete S().diff;
    if (d.dungeon) { d._lv0 = d._lv0 || d.lv; const D = S().diff; d.lv = D ? (G.BAL ? Math.round(H * G.BAL.wmul(D)) : H + D.off) : d._lv0;   /* r3.472.0：副本＝主角等級 × 難度倍率（普通 1／困難 1.2／地獄 1.5／無間 2） */ EV.mul = D ? D : null; }
    if (S().war && S().war.map !== id) delete S().war;
    if (S().war && S().war.map === id && G.WARP) { const w = S().war; EV.mul = w.diff; EV.cur = G.WARP.battle(w, { reward, finish, fail, waves, wave, alive, spot, elite, load, foesOf, has, rnd }); return; }
    if (G.HKID && G.HKID.busy(id)) return;   /* r3.844.0：跟千代丸、鈴去舊屋子（343） */
    /* 世界事件 */
    const w = EV.world();
    if (w.map === id && !w.done && !busyX(id) && (P >= 2 || F().nest) && (d.safe || G.STORY.autoSpawnOk(id))) { const def = WEV[w.k]; const c = begin(def, { n: def.n, lv: Math.max(d.lv || 1, H), world: 1 }); if (c) { G.UI.banner('世界事件：' + def.n, def.d(id)); return; } }
    if (EV.force) { const def = RAND.find(e => e.k === EV.force); EV.force = null; if (def) { begin(def); return; } }   // 測試用
    /* r3.844.0：地圖上的妖怪（355 G.MYE）先抽；抽到就不再抽下面原本的隨機事件 */
    if (G.MYE && G.MYE.enter(id)) { EV.cool = 1; return; }
    /* 隨機事件（野外） */
    if (d.safe || d.boss || d.dungeon || !d.spawn) return; if (!G.STORY.autoSpawnOk(id) || busyX(id)) return;
    if (EV.cool > 0) { EV.cool--; return; } if (Math.random() >= 0.25) return;
    const ch = d.ch || 1, L = RAND.filter(e => (!e.ch || (ch >= e.ch[0] && ch <= e.ch[1])) && (!e.p || P >= e.p)); let tot = 0; L.forEach(e => tot += e.w); let r = Math.random() * tot;
    const def = L.find(e => (r -= e.w) < 0) || L[0]; if (begin(def)) EV.cool = 1;
  };
  /* r3.54.0：世界事件補發——人已在該圖、任務波次／劇情結束後、被任務打斷 → 條件成立時開始（原本只在進圖瞬間判斷） */
  EV.tryWorld = function () { const id = SC.id, d = G.D.scenes[id], w = EV.world(); if (!d || !w.k || w.done || w.map !== id || !F().prologue) return;
    const c0 = EV.cur; if (c0 && !c0.done) { if (c0.world && G.QWAVE && G.QWAVE.on) EV.cur = null; return; }   // 任務波次把事件打斷：放掉，之後重來
    if ((G.QWAVE && G.QWAVE.on) || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || G.DLG.active() || SC.trans || (G.MENU && G.MENU.open) || busyX(id)) return;   /* r3.767.0：任務做完才補發 */
    if (!w.test && (!(AM.P() >= 2 || F().nest) || !(d.safe || G.STORY.autoSpawnOk(id)))) return;   /* r3.298.3：測試選單叫出的世界事件不受「第 2 章後才開放」限制 */
    const def = WEV[w.k]; for (const e of G.E) if (!e.qid && !e.bb && !e.boss && !e.ev) { e.hp = 0; e.st = 'dead'; }
    const c = begin(def, { n: def.n, lv: Math.max(d.lv || 1, heroLv()), world: 1 }); if (c) G.UI.banner('世界事件：' + def.n, def.d(id)); };
  /* autoSpawn：事件期間暫停（keepSpawn 例外） */
  const as0 = SC.autoSpawn.bind(SC);
  SC.autoSpawn = function () { const z = G.QSTAGE && G.QSTAGE.Z; if (z && z.q0 && z.map === SC.id) { this.auto = false; return; }   /* r3.844.0：事件請怪退場的時候，外傳的圖（245、252、264）晚一步載好也不出怪 */
    const c = EV.cur; if (c && !c.done && !c.keepSpawn && !c.quiet) { this.auto = false; return; } return as0(); };
  for (const r of RAND) if (r.quiet) r.start = (f => function (c) { c.quiet = 1; c.keepSpawn = 1; return f(c); })(r.start);
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { en0(id); EV.enter(id); };
  /* 每格 */
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); const c = EV.cur; if (G.MENU.open) return;
    if (c && !c.done) { c.t++; c.wstep && c.wstep(); c.step && c.step(); }
    if (G.t % 600 === 0) EV.world();
    if (G.t % 90 === 45) EV.tryWorld();
    if (!G.NPC.includes(EV.props[0]) && EV.props.length) G.NPC.push(...EV.props.filter(n => !G.NPC.includes(n))); };
  /* 擊殺：事件計數、掉寶倍率、難度加掉 */
  const kill0 = G.RPG.onKill;
  G.RPG.onKill = function (e) { kill0(e); const c = EV.cur;
    if (c && !c.done && c.onKill) c.onKill(e);
    const k = (c && c.drop ? c.drop - 1 : 0) + (EV.mul ? EV.mul.drop : 0); if (k > 0 && Math.random() < 0.06 * k * (1 + (G.RPG.S.mf || 0) / 100)) G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'item', it: itemQ(e.lv, EV.mul ? EV.mul.q : 0) }); };
  /* 難度倍率：生成時套用 */
  const sp0 = G.spawnOni; G.spawnOni = function (x, y, delay, lv, type) { const e = sp0(x, y, delay, lv, type), m = EV.mul; if (m && m.off === undefined) {   // r3.107.0：副本、合戰難度只疊等級（m.off），不再乘血／攻
    e.hp = e.hpMax = Math.round(e.hpMax * m.hp); e.atk = Math.round(e.atk * m.atk); } return e; };
  /* 目標文字 */
  const ob0 = G.STORY.objective.bind(G.STORY);
  G.STORY.objective = function () { const c = EV.cur; if (!G._mainOnly && c && !c.done && c.obj) {   /* r3.277.1：只問主線時略過路邊事件 */ const t = c.obj(); if (t) return t; } return ob0(); };
  /* 道具點擊 */
  const st0 = G.STORY.step.bind(G.STORY);
  G.STORY.step = function () { st0(); if (G.UI.near && !G.UI.near.amb) return; let best = 46 * G.SC.depth(G.H.y), pick = null;
    for (const n of EV.props) { if (!n.run || n.opened) continue; const d = Math.hypot(G.H.x - n.x, (G.H.y - n.y) * 1.6); if (d < best) { best = d; pick = n; } }
    if (pick) G.UI.near = { label: pick.label || '調查', kind: 'look', run: () => pick.run() }; };
  /* 迷霧＋頭目血條 */
  const dw0 = G.drawWorld; G.drawWorld = function () { dw0(); if (EV.fog) { const g = ctx.createRadialGradient(G.LW / 2, G.LH / 2, G.LH * 0.25, G.LW / 2, G.LH / 2, G.LW * 0.6); g.addColorStop(0, 'rgba(210,214,222,0.08)'); g.addColorStop(1, 'rgba(200,204,214,0.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, G.LW, G.LH); } };
  const onScr = e => { const p = SC.toScreen ? SC.toScreen(e.x, e.y) : null; return !p || (p.x > -20 && p.x < G.LW + 20 && p.y > -20 && p.y < G.LH + 20); };
  const ud0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ud0(); if (G.TK && G.TK.LIVE && G.TK.LIVE.on) return;   /* r3.825：天下爭霸合戰不畫本傳精英／頭目血條 */ const b = G.E.find(e => (e.boss || e.elite) && !e.bb && e.st !== 'dead' && e.delay <= 0 && (e.boss || onScr(e))); if (!b || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done)) return;   // r3.146.0：精英只在畫面內才顯示；頭目戰時讓頭目血條
    const SU = G.SUMI, big = b.boss || b.wb, name = b.wb || (b.nmE || (b.kzBoss && typeof b.elite === 'string' ? b.elite : b.boss ? (SC.def.dungeon ? '副本頭目' : '章節頭目') : '精英')) + '　Lv ' + b.lv, AF = b._af && G.FOES && G.FOES.AFX ? b._af.slice().reverse() : [];
    /* 右邊：頭目寫百分比，精英放詞綴圖示（護盾附數字） */
    const sh = k => (k === 'shield' && b._sh > 0 ? String(Math.round(b._sh)) : ''); ctx.font = `900 ${11 * G.FS()}px ${G.FONT_S}`; const ws = AF.map(k => 17 + (sh(k) ? ctx.measureText(sh(k)).width + 3 : 0)), rw = ws.reduce((a, c) => a + c, 0), ico = b.fel && !b.boss && G.ICO ? 18 : 0;
    const R = SU.task({ eb: 1, n: name, v: G.hpR(b), w: big ? 280 : 210, ico, r: big && !AF.length ? Math.round(G.hpR(b) * 100) + '%' : '', rw: rw || 0 });
    if (b._sh > 0) { ctx.fillStyle = 'rgba(150,210,255,.95)'; ctx.fillRect(R.x + 3, R.barY - 2.5, (R.w - 6) * Math.min(1, b._sh / b.hpMax), 2); }   // r3.168.0：護盾畫在血條上緣
    let ix = R.x + R.w; AF.forEach((k, i) => { ix -= ws[i]; if (G.ICO) G.ICO.drawC(G.FOES.aic ? G.FOES.aic(k) : 'ico_elite_' + k, ix + 8, R.ny, 15); if (sh(k)) G.txt(sh(k), ix + 17, R.ny + 1, 11, '#9fd8ff', 'left', G.FONT_S, 900); });
    if (ico) G.ICO.drawC('ico_el_' + b.fel, R.x + 7, R.ny, 14); };
})();
/* ---------- r3.54.0：事件陣地（合戰防禦物素材 x2_war）＋道摩大筒 ----------
 * EV.fort(p, kind, c)：camp＝拒馬×2、逆茂木×2、竹束、篝火×2、敵旗×2；invade＝村民的拒馬／竹束／篝火（擋在主角與敵人之間）；
 * doma＝敵旗×3、篝火、大筒（每 7 秒預告 1 秒後砲擊主角位置；走到大筒旁＝破壞）；ronin＝篝火×2、敵旗。換圖清掉。 */
(function init() {
  if (!G.VX || !G.EV) return G.WAIT(init, 30);   // 76_vfx 在後面才載入
  const EV = G.EV, SC = G.SC, H = G.H, VX = G.VX, ctx = G.ctx;
  function wp(s, x, y, k, o) { let q = [x, y]; if (SC.snap) q = SC.snap(x, y, 'open', 140) || q; const n = Object.assign({ wp: 1, s, x: q[0], y: q[1], k: k || 1, face: 1, t0: G.t }, o || {}); G.NPC.push(n); EV.wprops.push(n); return n; }
  EV.wprops = [];
  EV.fort = function (p, kind, c) { const [x, y] = p, L = [];
    if (kind === 'camp') { L.push(wp('war_fence', x - 150, y + 40, 0.95), wp('war_fence', x + 150, y + 40, 0.95), wp('war_abatis', x - 90, y + 70), wp('war_abatis', x + 90, y + 70), wp('war_bamboo', x, y + 80),
        wp('war_brazier', x - 60, y - 40, 0.9), wp('war_brazier', x + 60, y - 40, 0.9), wp('war_banner_enemy', x - 120, y - 60, 0.7), wp('war_banner_enemy', x + 120, y - 60, 0.7)); }
    else if (kind === 'invade') { const sd = H.x < SC.def.w / 2 ? 1 : -1; L.push(wp('war_fence', x + sd * 150, y - 30, 0.95), wp('war_bamboo', x + sd * 150, y + 40), wp('war_brazier', x + sd * 80, y - 60, 0.9), wp('war_banner_ours', x - sd * 40, y - 70, 0.7)); }
    else if (kind === 'doma') { L.push(wp('war_banner_enemy', x - 140, y - 50, 0.75), wp('war_banner_enemy', x + 140, y - 50, 0.75), wp('war_banner_enemy', x, y - 90, 0.75), wp('war_brazier', x - 70, y + 30, 0.9));
      const cn = wp('war_cannon', x + 40, y + 10, 1, { face: H.x < x ? -1 : 1, cannon: 1, cd: 300 }); if (c) c.cannon = cn; }
    else if (kind === 'ronin') { L.push(wp('war_brazier', x - 50, y, 0.9), wp('war_brazier', x + 50, y, 0.9), wp('war_banner_enemy', x, y - 60, 0.7)); }
    return L; };
  const dn0 = G.drawNpc; G.drawNpc = function (n) { if (!n.wp) return dn0(n); const s = SC.depth(n.y);
    if (G.shE) G.shE(ctx, n.x, n.y, 30 * s * n.k, 8 * s * n.k, null, 0.28); else { ctx.fillStyle = 'rgba(20,14,8,.28)'; ctx.beginPath(); ctx.ellipse(n.x, n.y, 30 * s * n.k, 8 * s * n.k, 0, 0, 6.283); ctx.fill(); }
    const fi = n.dead ? 2 : n.s === 'war_brazier' ? Math.floor(G.t / 6) % 4 : /banner/.test(n.s) ? Math.floor(G.t / 9 + n.x) % 4 : n.cannon ? (n.fire > 0 ? 1 : 0) : 0;
    VX.draw2(ctx, n.dead && n.s === 'war_brazier' ? 'war_brazier_out' : n.s, fi, n.x, n.y, n.k, { flip: n.face < 0, a: n.dead ? 0.55 : 1 }); };
  /* 大筒：預告圈 → 砲擊；靠近 60px 破壞 */
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); const c = EV.cur, n = c && c.cannon; if (!n || n.dead || c.done || G.DLG.active()) return;
    if (n.fire > 0) n.fire--;
    if (Math.hypot(H.x - n.x, (H.y - n.y) * 1.5) < 70) { n.dead = 1; n.warn = null; G.UI.toast('破壞了大筒！'); VX.spark && VX.spark({ x: n.x, y: n.y, z: 20, n: 10, ang: -1.57, spread: 2.5, spd: 6, g: 0.2, col: '255,190,90', life: 18 }); G.SC.shake = Math.max(G.SC.shake, 4); return; }
    if (n.warn) { if (--n.warn.t <= 0) { const w = n.warn; n.warn = null; n.fire = 14; G.SC.shake = Math.max(G.SC.shake, 5);
        if (VX.ring) VX.ring({ x: w.x, y: w.y, r1: 1.6, life: 16, col: '255,150,80' }); if (Math.hypot(H.x - w.x, (H.y - w.y) * 1.6) < w.r) G.hurtHero(Math.round((10 + 4 * ((c.lv || 1) - 1)) * 2.2), w.x); } return; }
    if (--n.cd <= 0) { n.cd = 420; n.face = H.x < n.x ? -1 : 1; n.warn = { x: H.x, y: H.y, r: 95, t: 60 }; } };
  const md0 = G.STORY.drawMarks.bind(G.STORY); G.STORY.drawMarks = function () { const c = EV.cur, n = c && c.cannon, w = n && n.warn;
    if (w) { const s = SC.depth(w.y), a = 0.35 + 0.3 * Math.sin(G.t * 0.5); ctx.strokeStyle = `rgba(255,90,60,${a + 0.2})`; ctx.fillStyle = `rgba(255,90,60,${a * 0.35})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(w.x, w.y, w.r * s, w.r * s * 0.32, 0, 0, 6.283); ctx.fill(); ctx.stroke(); }
    return md0.apply(this, arguments); };
  const en0 = EV.enter; EV.enter = function (id) { G.NPC = G.NPC.filter(n => !n.wp); EV.wprops = []; return en0.call(EV, id); };
})();
}));

/* ■ 23_warp
 * 說明    : 傳送役（各城鎮＋神社）：副本／合戰入口，難度 普通／困難／地獄／無間（＝主角等級 +0／+10／+20／+30）。
 * 說明    : ・副本：選副本＋難度 → 傳到第 1 張；難度存 G.SAVE.data.diff，離開副本即清除（22_event 套用等級與倍率）。
 *           ・合戰：殲滅戰（5 波）／守城戰（守住陣旗 120 秒）／限時討伐（150 秒內擊敗大將）；戰場＝已到過章節的地圖。
 *             合戰中出口封住；完成或失敗後解除。存 G.SAVE.data.war，換地圖即清除。
 *           ・畫面借用選單框架（M.warp 有值時改畫傳送頁）。
 * 依賴    : 08_menu／17_menu2（M.ui）、18_world（WORLD）、20_npc（AMB.P）、22_event（EV、事件工具）。
 */
G.MOD(230, '23_warp', (function () {
  'use strict';
  const M = G.MENU, S = G.FN.save;
  /* r3.107.0：副本難度改疊等級（敵人等級＝主角＋off）：困難 +12、地獄 +28、無間 +45，換算原本的血／攻倍率；不再另乘血量攻擊 */
  const DIFF = [{ n: '普通', off: 0, hp: 1, atk: 1, drop: 0, q: 0, c: '#cdbf9c', t: '敵人和你差不多強。', dt: '一般' }, { n: '困難', off: 12, hp: 1, atk: 1, drop: 0.5, q: 1, c: '#e3b56a', t: '敵人比你強一截，要用心打。', dt: '比較好' },
    { n: '修羅', off: 28, hp: 1, atk: 1, drop: 1, q: 2, c: '#e08a55', t: '需要好裝備和技巧。', dt: '很好，一定有好東西' }, { n: '無間', off: 45, hp: 1, atk: 1, drop: 2, q: 3, c: '#d0605a', t: '極限挑戰，稍有閃失就會倒下。', dt: '最好，一定有精品' }];
  const DUNG = [['EZO', '雪原', '雪女、白鬼與熊。爐火女神和熊靈住在暖爐小屋。'], ['FUJI', '樹海火山', '天狗與山姥的地盤，源義經守在山頂鳥居。'], ['IZUMO', '出雲神域', '陰陽師與式神守著大繩神殿，安倍晴明在最深處。'], ['SKY', '天空', '浮島上的雷神眾，須佐之男在天空神殿。']];
  const MODE = [['home', '防衛', '第 8 波敵將出陣。'], ['wipe', '殲滅戰', '最後一波大將出陣。'], ['timed', '限時討伐', '打倒敵方大將。']];
  const WMAP = [['WAR_MOMIJI', '紅葉河原', 0, '白天・守本陣'], ['WAR_MOON', '月夜城', 0, '夜晚・守城門']];   // r3.60.0：一開始就能打（強度跟主角等級）
  const ARMY = ['ashigun', 'ashiyumi', 'bushi', 'yaribushi', 'onihei', 'sohei', 'akazonae'], LEAD = ['murataisho', 'taisho', 'kengo', 'kagemusha'];
  const W = G.WARP = { tab: 0, sel: 0, diff: 0, ch: 1, wm: 0, npc: null, DIFF,
    open(n, kind) { W.npc = n; W.sel = 0; W.fl = null; W.kind = kind || 'war'; W.tab = W.kind === 'war' ? 1 : 0; M.warp = 1; M.show(); },   /* r3.668.0：kind＝'hikyo'（祕境，河童長者）／'war'（合戰，時雨） */
    go(id, data) { const L = G.EV && G.EV.bossLock(); if (L) { G.UI.toast(L); return; } M.close(); if (data.war) S().war = data.war; else delete S().war; if (data.diff) S().diff = data.diff; else delete S().diff; G.SAVE.markDirty(); G.SC.trans = { t: 0, to: id, at: null }; }
  };
  const close0 = M.close.bind(M); M.close = function () { M.warp = 0; close0(); };
  const lvH = () => G.RPG.d().lv;
  const P = G.FN.ambient;
  /* ---------- 畫面 ---------- */
  const draw0 = M.draw;
  /* ---------- r3.827.0：畫面改水墨（447 IP.warp）；這裡只留資料 ---------- */
  const floors = k => [1, 2, 3, 4].map(i => 'D_' + k + '_0' + i).filter(m => G.D.scenes[m]);
  W.X = { DUNG, MODE, WMAP, floors, P, lvH };
  M.draw = function () { if (!M.warp) return draw0(); G.INKP.frame(G.INKP.warp); };
  /* ---------- r3.668.0：妖怪村河童長者＝祕境帶路人（副本從時雨移過來） ---------- */
  (function hkK() { if (!G.STORY || !G.STORY.step) return G.WAIT(hkK, 80); let tk = 0; const s0 = G.STORY.step.bind(G.STORY);
    G.STORY.step = function () { s0(); if (++tk % 30 || G.SC.id !== 'T_yokai') return; try { for (const n of G.NPC) { if (n.name !== '河童長者') continue; if (n._hik) { if (!n.onTalk && n.ferTalk) n.onTalk = n.ferTalk; continue; } n._hik = 1; n.fer = 1; n.hold = true;   /* fer＋ferTalk：67_cast 收回借用時改還原成祕境對話 */
          n.onTalk = n.ferTalk = () => { const f = S().flags, first = !f.hik_kappa, say = (t) => ({ who: 'kappa_elder', text: t }), rnd = G.FN.pick;
            const open = () => { f.hik_kappa = 1; G.SAVE.markDirty(); W.open(n, 'hikyo'); };
            const L = first ? G.LN('23_warp.1')
              : [say(rnd(['又想去祕境？河童的皿今天很亮，帶路沒問題。', '祕境裡的東西不講理。打不贏就回來，河童不笑你。', '要哪一處？河童記得每一條水路。']))];
            G.DLG.start(L.concat([{ choice: [{ label: '帶我去祕境', then: [{ do: open }] }, { label: '祕境是什麼地方', then: G.LN('23_warp.2') }, { label: '走了', then: [] }] }])); }; } } catch (e) {} }; })();
  /* ---------- 合戰本體（由 22_event 進場時呼叫） ---------- */
  W.battle = function (w, h) {
    if (w.tk && G.TK && G.TK.KZ) { w.mode = 'home'; return G.TK.KZ.start(w, h); }   /* 天下爭霸的仗（430／431） */
    if (w.mode === 'home' || w.mode === 'hold') { if (G.KASSEN) { w.mode = 'home'; const k = G.KASSEN.start(w, h); if (k) return k; } return null; }
    const SC = G.SC, d = SC.def, lv = G.BAL ? Math.round(lvH() * G.BAL.wmul(w.diff)) : lvH() + w.diff.off, i = w.diff.i,   /* r3.472.0：等級倍率 */ mode = MODE.find(m => m[0] === w.mode);
    const c = { n: mode[1], k: 'war', lv, t: 0, war: 1 }; G.EV.cur = c;
    SC.lock.east = SC.lock.west = '合戰中，無法離開'; SC.auto = false;
    const army = ARMY.concat(h.foesOf(d)), lead = LEAD.filter(h.has);
    const end = ok => { delete SC.lock.east; delete SC.lock.west; delete S().war; G.SAVE.markDirty();
      if (ok) { h.reward(c, 3 * (1 + i * 0.7), Math.min(4, 1 + i), 1 + i * 2); h.finish(c, mode[1] + '　勝利', DIFF[i].n + '・妖玉 +' + (1 + i * 2)); } else h.fail(c, '出口已解除'); };
    G.UI.banner('合戰　' + mode[1], DIFF[i].n + '・敵人 Lv ' + lv);
    if (w.mode === 'wipe') { h.waves(c, [[army, 6], [army, 7], [army, 8], [army, 9], [army, 5, { elite: lead[0] || army[0], ek: 8 }]], () => end(true)); c.obj = () => '殲滅戰（第 ' + (c.wi + 1) + '／5 波）'; }
    else if (w.mode === 'hold') { const p = h.spot(0, 40, d.w / 2, (SC.y0 + SC.y1) / 2); c.flag = { x: p[0], y: p[1] }; c.T = 7200; c.out = 0;
      G.NPC.push(Object.assign({ prop: 1, k: 'sign_village_idle', x: p[0], y: p[1], face: 1, alpha: 0, glow: 1 })); G.EV.props.push(G.NPC[G.NPC.length - 1]);
      h.load(army).then(() => { c.spawned = 1; });
      c.step = () => { c.T--; const far = Math.hypot(G.H.x - c.flag.x, (G.H.y - c.flag.y) * 1.5) > 170; if (!far || c.T < 7200 - 1500) c.reached = 1; c.out = far && c.reached ? c.out + 1 : 0;   // 先走到陣旗（最多 25 秒寬限）才開始算
        if (c.out > 480) return end(false); if (c.spawned && c.T % 300 === 0 && h.alive() < 10) h.wave(c, army, 3, { cx: c.flag.x, cy: c.flag.y, r0: 260, r1: 380 });
        if (c.T <= 0) end(true); };
      c.obj = () => '守城戰：守住陣旗 ' + Math.ceil(c.T / 60) + ' 秒' + (c.out > 60 ? '（離太遠！' + Math.ceil((480 - c.out) / 60) + '）' : ''); }
    else { c.T = 9000; h.load(army.concat(lead)).then(() => { if (G.EV.cur !== c) return; h.wave(c, army, 6, { elite: lead[0] || army[0], ek: 9 }); c.spawned = 1; });
      c.step = () => { c.T--; if (c.spawned && c.bossE && c.bossE.st === 'dead') return end(true); if (c.T <= 0) end(false); };
      c.obj = () => '限時討伐：打倒大將（剩 ' + Math.ceil(c.T / 60) + ' 秒）'; }
    return c;
  };
}));

/* ■ 136_fort
 * 說明    : 事件陣地重做、封印石、雜物特殊效果。
 *           一、事件陣地（取代 22_event 的 EV.fort；山賊據點／浪人團／道摩軍；妖怪入侵不再擺）：
 *             ・以出怪中心為圓心「布陣」：前排路障（拒馬／逆茂木／竹束）呈弧形面向主角來的方向，後排敵旗，中央篝火；種類與數量隨機但有上限（篝火最多 1、敵旗最多 2）。
 *             ・效果只對敵人：敵旗＝半徑內敵人受到傷害 −25%；篝火＝半徑內敵人每秒回 2% 生命；路障＝主角過不去，要打破；大筒（道摩）照舊砲擊。
 *             ・血量很低：路障 4 下、敵旗 3 下、篝火 2 下（走到旁邊按攻擊鍵＝敲一下）。第一次靠近會說明作用。
 *             ・事件結束（完成、失敗、時間到）：還沒打破的陣地物件淡出消失，並提示「陣地撤走了」。
 *           二、封印石（obj_hidden_boss_seal）：野外地圖 30% 機率出現 1 座（村莊、城鎮、神社、頭目地圖不出現）；敲 3 下解開，
 *             放出「封印精英」（血 ×6、攻 ×1.5、比難度多 1 條詞綴、體型 ×1.3）；打倒必掉稀品以上裝備＋難度素材。本次遊玩同一地點只出現一次。
 *           三、雜物特殊效果（24_nav 打破時呼叫 G.BRKFX）：陶甕 15% 跳出小妖、竹籬 50% 掉精品以上裝備、石燈籠回 10% 生命、
 *             注連繩柱削掉附近精英 1 條詞綴、冰柱凍住周圍敵人 1 秒、雪堆加倍素材（20% 靈砂）、熔岩石爆炸（太近也會炸到自己）、
 *             枯木燃燒周圍敵人、雲石落下錢雨、破損石像喚醒守護精英。每種第一次打破時說明。
 * 存檔    : flags.fortSeen{}、flags.brkSeen{}（說明只出現一次）。
 * 依賴    : 22_event（EV.cur／wprops、drawNpc 的 wp 繪製、大筒邏輯）、24_nav（breakable／BRKFX）、131_foes（initAff）、134_econ（ECON）、
 *           86_fx2（VX）、130_icons（ICO.burst）、03_actors（damageOni／spawnOni／heroStep）。
 */
G.MOD(1310, '136_fort', (function () {
  'use strict';
  const SC = G.SC, H = G.H, HH = G.FN.hh, S = G.FN.depth, ctx = G.ctx, rnd = G.FN.rnd, pick = G.FN.pick;
  const F = G.FN.flags, gi = G.FN.diff, seen = (box, k, msg) => { const f = F(), b = f[box] || (f[box] = {}); if (b[k]) return; b[k] = 1; G.SAVE.markDirty(); G.UI.toast(msg); };
  /* ======================= 一、事件陣地 ======================= */
  const T = { fence: ['war_fence', '拒馬', 'bar', 4, 0.95], abatis: ['war_abatis', '逆茂木', 'bar', 4, 1], bamboo: ['war_bamboo', '竹束', 'bar', 4, 1], banner: ['war_banner_enemy', '敵旗', 'ban', 3, 0.75], brazier: ['war_brazier', '篝火', 'fire', 2, 0.9] };
  const INFO = { bar: '路障：打破才能通過', ban: '敵旗：附近的敵人受到的傷害 −25%', fire: '篝火：附近的敵人每秒回復生命' };
  let FT = [];
  function put(t, x, y, o) { const D = T[t]; let q = [x, y]; if (SC.snap) q = SC.snap(x, y, 'open', 120) || q; const n = Object.assign({ wp: 1, ft: 1, t, s: D[0], name: D[1], role: D[2], hp: D[3], hpM: D[3], k: D[4], x: q[0], y: q[1], face: 1, t0: G.t }, o || {});
    G.NPC.push(n); if (G.EV.wprops) G.EV.wprops.push(n); FT.push(n); return n; }
  /* 布陣：f＝朝主角的方向（前排面向主角） */
  function layout(kind, x, y, c) { const f = Math.sign(H.x - x) || 1, L = [], arc = (n, R) => { const sp = n === 1 ? [0] : n === 2 ? [-0.5, 0.5] : [-0.75, 0, 0.75]; return sp.map(a => [x + f * R * Math.cos(a), y + R * 0.5 * Math.sin(a)]); };
    if (kind === 'camp') { arc(2 + (Math.random() < 0.5 ? 1 : 0), 170).forEach(p => L.push(put(pick(['fence', 'abatis', 'bamboo']), p[0], p[1]))); const nb = 1 + (Math.random() < 0.5 ? 1 : 0);
      (nb === 1 ? [[x - f * 70, y - 40]] : [[x - f * 70, y - 70], [x - f * 70, y + 30]]).forEach(p => L.push(put('banner', p[0], p[1]))); if (Math.random() < 0.6) L.push(put('brazier', x, y)); }
    else if (kind === 'ronin') { arc(1 + (Math.random() < 0.5 ? 1 : 0), 150).forEach(p => L.push(put(pick(['fence', 'bamboo']), p[0], p[1]))); L.push(put('banner', x - f * 60, y - 50)); if (Math.random() < 0.5) L.push(put('brazier', x, y + 10)); }
    else if (kind === 'doma') { arc(2, 180).forEach(p => L.push(put(pick(['fence', 'abatis']), p[0], p[1]))); L.push(put('banner', x - f * 40, y - 80), put('banner', x - f * 40, y + 50));
      let q = [x - f * 90, y]; if (SC.snap) q = SC.snap(q[0], q[1], 'open', 120) || q; const cn = { wp: 1, s: 'war_cannon', x: q[0], y: q[1], k: 1, face: -f < 0 ? -1 : 1, cannon: 1, cd: 300, t0: G.t }; G.NPC.push(cn); G.EV.wprops.push(cn); if (c) c.cannon = cn; }
    return L; }
  (function hookFort() { const EV = G.EV; if (!EV || !EV.fort || !G.VX) return G.WAIT(hookFort, 60); if (EV._ft) return; EV._ft = 1;
    EV.fort = function (p, kind, c) { if (kind === 'invade') return []; return layout(kind, p[0], p[1], c); }; })();
  const alive = o => o && !o.dead && FT.includes(o);
  function hitObj(o) { if (!alive(o)) return; o.hp--; o.fl = 8; SC.shake = Math.max(SC.shake || 0, 3); G.AU && G.AU.sfx && G.AU.sfx('hit'); if (G.VX && G.VX.debris2) G.VX.debris2({ x: o.x, y: o.y, n: 3, spd: 0.6, k: 0.7 });
    if (o.hp > 0) return; o.dead = 1; o.deadT = G.t; G.FX.push({ k: 'dust', x: o.x, y: o.y, t: 0, life: 20 }); G.UI.toast('打破了' + o.name); }
  /* 互動：靠近陣地物件＝攻擊鍵敲一下 */
  (function hookStep() { if (!G.STORY || !G.STORY.step) return G.WAIT(hookStep, 60); const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0();
      if (G.UI.near && !G.UI.near.amb) return; let best = 62, pk = null;
      for (const o of FT) { if (!alive(o)) continue; const d = Math.hypot(H.x - o.x, (H.y - o.y) * 1.6); if (d < best) { best = d; pk = o; } }
      if (SEAL && !SEAL.dead) { const d = Math.hypot(H.x - SEAL.x, (H.y - SEAL.y) * 1.6); if (d < Math.max(best, 70)) { pk = SEAL; } }
      if (!pk) return; if (pk.ft) seen('fortSeen', pk.role, INFO[pk.role]); else seen('fortSeen', 'seal', '封印石：敲 3 下會解開封印，放出強大的精英');
      G.UI.near = { label: '破壞・' + pk.name + '（' + pk.hp + '）', kind: 'look', run: () => pk.ft ? hitObj(pk) : hitSeal() }; }; })();
  /* 效果：只對敵人 */
  const inR = (e, o, r) => Math.hypot(e.x - o.x, (e.y - o.y) * 1.6) < r * S(o.y);
  const dm0 = G.damageOni; G.damageOni = function (e, mult) { if (e && FT.length && !e.bb) for (const o of FT) if (o.role === 'ban' && alive(o) && inR(e, o, 230)) { arguments[1] = mult * 0.75; break; } return dm0.apply(this, arguments); };
  (function hookHero() { if (!G.heroStep) return G.WAIT(hookHero, 60); const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments); if (!FT.length) return r;
      for (const o of FT) { if (!alive(o)) continue;
        if (o.role === 'bar') { const rr = 34 * S(o.y) * o.k, dx = H.x - o.x, dy = (H.y - o.y) * 2.2, d = Math.hypot(dx, dy); if (d < rr && d > 0.01) { const nx = o.x + dx / d * rr, ny = o.y + dy / d * rr / 2.2; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } } }
        if (o.role === 'fire' && G.t % 60 === 0) for (const e of G.E) if (e.st !== 'dead' && e.hp > 0 && e.hp < e.hpMax && !e.bb && inR(e, o, 190)) { const v = Math.round(e.hpMax * 0.02); e.hp = Math.min(e.hpMax, e.hp + v); G.NUMS.push({ x: e.x, y: e.y - HH() * S(e.y) * (e.ratio || 1) - 6, v: '+' + v, heal: true, t: 0 }); } }
      /* 事件結束：還沒打破的淡出消失 */
      const c = G.EV && G.EV.cur; if (G.t % 20 === 0 && (!c || c.done)) { let any = 0; for (const o of FT) if (!o.dead) { o.dead = 1; o.deadT = G.t; o.gone = 1; any = 1; } if (any) G.UI.toast('事件結束，陣地撤走了'); if (G.NPC.some(n => n.cannon)) { G.NPC = G.NPC.filter(n => !n.cannon); if (G.EV.wprops) G.EV.wprops = G.EV.wprops.filter(n => !n.cannon); } }
      for (const o of FT.slice()) if (o.dead && G.t - o.deadT > 40) { FT.splice(FT.indexOf(o), 1); G.NPC = G.NPC.filter(n => n !== o); if (G.EV.wprops) G.EV.wprops = G.EV.wprops.filter(n => n !== o); }
      return r; }; })();
  /* 繪製：效果範圍柔光（無外框線）＋受擊閃白＋淡出 */
  function aura(o, r, col) { const s = S(o.y), R = r * s; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(o.x, o.y); ctx.scale(1, 0.34); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
    const a = 0.16 + 0.06 * Math.sin(G.t * 0.06 + o.x); g.addColorStop(0, 'rgba(' + col + ',' + a + ')'); g.addColorStop(0.7, 'rgba(' + col + ',' + a * 0.5 + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.283); ctx.fill(); ctx.restore(); }
  (function hookDraw() { if (!G.drawNpc || !G.EV || !G.EV._ft) return G.WAIT(hookDraw, 60); const dn0 = G.drawNpc; G.drawNpc = function (n) { if (!n || !n.ft) return dn0.apply(this, arguments);
      if (!n.dead) { if (n.role === 'ban') aura(n, 230, '230,80,60'); else if (n.role === 'fire') aura(n, 190, '255,150,70'); }
      const a = n.dead ? Math.max(0, 1 - (G.t - n.deadT) / 40) : 1; ctx.save(); ctx.globalAlpha *= a; const r = dn0.apply(this, arguments); ctx.restore();
      if (n.fl > 0) { n.fl--; } if (!n.dead && Math.hypot(H.x - n.x, H.y - n.y) < 160) { const s = S(n.y); for (let i = 0; i < n.hpM; i++) { ctx.fillStyle = i < n.hp ? 'rgba(240,200,120,.95)' : 'rgba(60,40,30,.7)'; G.rr(n.x + (i - (n.hpM - 1) / 2) * 9 * s - 3 * s, n.y - HH() * s * 1.1 * n.k, 6 * s, 4 * s, 1.5); ctx.fill(); } }
      return r; }; })();
  /* ======================= 二、封印石 ======================= */
  let SEAL = null; const GONE = {}, IMG = new Image(); IMG.src = 'a/p/objs/obj_hidden_boss_seal.webp?v=' + G.VER;
  const meta = id => (G.WORLD && G.WORLD.meta && G.WORLD.meta[id]) || {};
  const okMap = (id, d) => d && !d.safe && !d.town && !meta(id).town && !meta(id).safe && !d.hub && !d.boss && !d.quest && (d.spawn || meta(id).spawn || (G.STORY.autoSpawnOk && G.STORY.autoSpawnOk(id))) && !/^(hub_|T_|X_|A_|WAR_)/.test(id) && !(G.HUB && G.HUB.bossOf && G.HUB.bossOf(G.HUB.chOf ? G.HUB.chOf(id) : 0) === id);
  function placeSeal(id, force) { SEAL = null; const d = G.D.scenes[id]; if (!okMap(id, d) || GONE[id] || (!force && Math.random() >= 0.3)) return;
    G.STORY.later(50, () => { if (SC.id !== id) return; const avoid = [[H.x, H.y]].concat((d.portals || []).map(p => p.line ? [p.line[0][0], p.line[0][1]] : [0, 0])); const q = SC.randSpot && SC.randSpot('edge', null, avoid, 220); if (!q) return;
      SEAL = { seal: 1, name: '封印石', x: q[0], y: q[1], hp: 3, hpM: 3, t: 0, map: id }; G.NPC.push(SEAL); }); }
  function hitSeal() { const o = SEAL; if (!o || o.dead) return; o.hp--; o.fl = 10; SC.shake = Math.max(SC.shake || 0, 4); if (G.ICO) G.ICO.burst({ x: o.x, y: o.y }, 'fxp_talisman', 3, { z: 0.8 });
    if (o.hp > 0) return; o.dead = 1; o.deadT = G.t; GONE[o.map] = 1; if (G.ICO) G.ICO.burst({ x: o.x, y: o.y }, 'fxp_rock_chip', 8, { z: 0.6, k: 1.3 }); SC.shake = 8; spawnSeal(o); }
  function spawnSeal(o) { const d = SC.def, L = (d.foes || []).filter(t => G.enemyUnit(t)), pref = L.filter(t => G.FOES && /giant|armor|assault/.test(G.FOES.classOf(t))), ty = pick(pref.length ? pref : L.length ? L : ['akaoni']);
    const e = G.spawnOni(o.x + 30, o.y + 10, 30, (d.lv || 1) + 3, ty); if (!e) return; e.elite = '封印精英'; e._seal = 1; e.hp = e.hpMax = Math.round(e.hpMax * 6); e.atk = Math.round(e.atk * 1.5); e.ratio = (e.ratio || 1) * 1.3;
    if (G.FOES && G.FOES.initAff) G.FOES.initAff(e, 1); G.UI.banner('封印解開', '被封住的妖怪醒了——' + (e._af && G.FOES ? e._af.map(k => G.FOES.AFX[k]).join('・') : '')); }
  const R = G.RPG, k0 = R.onKill; R.onKill = function (e) { const r = k0.apply(this, arguments); try { if (e && e._seal && !e._sealDone) { e._sealDone = 1; let it = null; for (let i = 0; i < 80; i++) { it = R.roll((e.lv || 1) + 2, SC.def.region || 'wind'); if (it.q >= 3) break; } if (it.q < 3) it.q = 3;
        G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'item', it }); const g = gi(); const dm = g >= 3 ? 'shura' : g >= 2 ? 'yosho' : g >= 1 ? 'reisa' : null; if (dm) G.LOOT.push({ x: e.x + 20, y: e.y + 6, t: 0, kind: 'dm', id: dm, n: 1 + (dm === 'reisa' ? 1 : 0) });
        G.UI.banner('封印精英　討伐', '得到了稀品以上的裝備'); } } catch (x) { console.warn('seal', x); } return r; };
  (function hookSealDraw() { if (!G.drawNpc) return G.WAIT(hookSealDraw, 60); const dn0 = G.drawNpc; G.drawNpc = function (n) { if (!n || !n.seal) return dn0.apply(this, arguments); if (!IMG.complete || !IMG.naturalWidth) return;
      const s = S(n.y), sc = HH() * s / 256, w = IMG.naturalWidth * sc, h = IMG.naturalHeight * sc, a = n.dead ? Math.max(0, 1 - (G.t - n.deadT) / 30) : Math.min(1, ++n.t / 20); if (n.dead && a <= 0) { G.NPC = G.NPC.filter(q => q !== n); return; }
      ctx.save(); ctx.translate(n.x, n.y); ctx.scale(1, 0.28); const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.5); sg.addColorStop(0, 'rgba(25,16,8,.5)'); sg.addColorStop(1, 'rgba(25,16,8,0)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, w * 0.5, 0, 6.283); ctx.fill(); ctx.restore();
      ctx.save(); ctx.globalAlpha *= a; if (n.fl > 0) { n.fl--; ctx.translate((Math.random() - 0.5) * 3, 0); } ctx.drawImage(IMG, n.x - w / 2, n.y - h, w, h); ctx.restore();
      if (!n.dead) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gy = n.y - h * 0.55, R2 = w * 0.6, g = ctx.createRadialGradient(n.x, gy, 0, n.x, gy, R2), p = 0.12 + 0.08 * Math.sin(G.t * 0.05); g.addColorStop(0, 'rgba(200,60,50,' + p + ')'); g.addColorStop(1, 'rgba(200,60,50,0)'); ctx.fillStyle = g; ctx.fillRect(n.x - R2, gy - R2, R2 * 2, R2 * 2); ctx.restore(); } }; })();
  /* 換圖：清陣地、放封印石 */
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { FT = []; SEAL = null; const r = en0(id); try { placeSeal(id); } catch (x) { console.warn('seal place', x); } return r; };
  /* ======================= 三、雜物特殊效果 ======================= */
  const BI = { jar: '陶甕：有時候裡面躲著小妖', bamboo_fence: '竹籬：後面常藏著好東西', stone_lantern: '石燈籠：打破會放出狐火，回復生命', shimenawa_post: '注連繩柱：打破會削弱附近精英（少 1 條詞綴）',
    ice_pillar: '冰柱：碎裂時凍住周圍的敵人', snow_pile: '雪堆：常挖出加倍的素材', lava_rock: '熔岩石：會爆炸——離太近也會被炸到', dead_wood: '枯木：燒起來，燒傷周圍的敵人', cloud_stone: '雲石：打破會落下錢雨', damaged_statue: '破損石像：會喚醒守護精英' };
  const near = (o, r) => G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !e.bb && Math.hypot(e.x - o.x, (e.y - o.y) * 1.6) < r * S(o.y));
  G.BRKFX = function (o) { const ty = o.base.replace(/^break_[a-z]+_/, ''), d = SC.def, lv = d.lv || 1; if (BI[ty]) seen('brkSeen', ty, BI[ty]);
    try {
      if (ty === 'jar' && Math.random() < 0.15) { const L = (d.foes || []).filter(t => G.enemyUnit(t) && G.FOES && /swarm|grunt/.test(G.FOES.classOf(t))); const e = G.spawnOni(o.x + 20, o.y, 6, lv, pick(L.length ? L : ['akaoni'])); if (e) G.UI.toast('陶甕裡跳出了妖怪！'); }
      else if (ty === 'bamboo_fence' && Math.random() < 0.5) { let it = null; for (let i = 0; i < 60; i++) { it = R.roll(lv, d.region || 'wind'); if (it.q >= 2) break; } if (it.q < 2) it.q = 2; G.LOOT.push({ x: o.x + 18, y: o.y + 6, t: 0, kind: 'item', it }); }
      else if (ty === 'stone_lantern') { const v = Math.round(H.hpMax * 0.1); H.hp = Math.min(H.hpMax, H.hp + v); G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 8, v: '+' + v, heal: true, t: 0 }); if (G.RUNE && G.RUNE.E) G.RUNE.E.push({ k: 'soul', x: o.x, y: o.y - HH() * S(o.y) * 0.5, t: 0, life: 40, sd: Math.random() * 6 }); }
      else if (ty === 'shimenawa_post') { const e = G.FOES && G.FOES.AF.filter(q => q.st !== 'dead' && q._af && q._af.length && Math.hypot(q.x - o.x, q.y - o.y) < 420)[0]; if (e) { const k = e._af.pop(); if (k === 'iron') { e._dr = 0; e._kbk = 1; } if (k === 'swift') e._csp = (e._csp || 1) / 1.35; if (k === 'shield') e._sh = 0; G.UI.toast('注連繩斷了——精英失去「' + G.FOES.AFX[k] + '」'); } }
      else if (ty === 'ice_pillar') { for (const e of near(o, 170)) e.stun = Math.max(e.stun || 0, 60); if (G.ICO) G.ICO.burst({ x: o.x, y: o.y }, 'fxp_ice_shard', 8, { z: 0.5 }); }
      else if (ty === 'snow_pile') { const ks = Object.keys(R.MATS); G.LOOT.push({ x: o.x - 14, y: o.y + 4, t: 0, kind: 'mat', id: pick(ks), n: 2 }); if (gi() >= 1 && Math.random() < 0.2) G.LOOT.push({ x: o.x + 14, y: o.y + 4, t: 0, kind: 'dm', id: 'reisa', n: 1 }); }
      else if (ty === 'lava_rock') { if (G.VX && G.VX.blast) G.VX.blast({ x: o.x, y: o.y, r: 1.2 }); for (const e of near(o, 150)) G.damageOni(e, 2.5, true); if (Math.hypot(H.x - o.x, (H.y - o.y) * 1.6) < 75 * S(o.y)) G.hurtHero(Math.round(H.hpMax * 0.1 / Math.max(0.2, 1 - G.RPG.S.def / (G.RPG.S.def + G.DEFK()))), o.x); }
      else if (ty === 'dead_wood') { if (G.VX && G.VX.burn2) G.VX.burn2({ x: o.x, y: o.y, r: 1, life: 240 }); for (const e of near(o, 130)) e.bleed = Math.max(e.bleed || 0, 240); }
      else if (ty === 'cloud_stone') { for (let i = 0; i < 6; i++) G.LOOT.push({ x: o.x + rnd(-50, 50), y: o.y + rnd(-14, 14), t: -i * 4, kind: 'gold', v: Math.round(4 + lv * 2) }); }
      else if (ty === 'damaged_statue') { const L = (d.foes || []).filter(t => G.enemyUnit(t)); const e = G.spawnOni(o.x + 24, o.y, 20, lv + 2, pick(L.length ? L : ['akaoni'])); if (e) { e.elite = '守護精英'; e.hp = e.hpMax = Math.round(e.hpMax * 3); e.atk = Math.round(e.atk * 1.3); e.ratio = (e.ratio || 1) * 1.15; e._guard = 1; G.UI.toast('石像裡的守護者醒了！'); } }
    } catch (x) { console.warn('brkfx', x); } };
  const k1 = R.onKill; R.onKill = function (e) { const r = k1.apply(this, arguments); try { if (e && e._guard && !e._gd2) { e._gd2 = 1; let it = null; for (let i = 0; i < 60; i++) { it = R.roll(e.lv || 1, SC.def.region || 'wind'); if (it.q >= 2) break; } if (it.q < 2) it.q = 2; G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'item', it }); } } catch (x) {} return r; };
}));

/* ■ 140_events
 * 說明    : 世界事件改版＋2 種新世界事件。
 *           1. 世界事件分類型：防衛（妖怪入侵）／剿滅（山賊據點、浪人團、道摩軍）／討伐（討伐委託）／救援（士兵討伐精英）／奪還（道摩抓捕妖怪）。
 *              輪替時避開上一次的類型（同類型不連續），再從該類型隨機挑；每輪 10 分鐘（原 20 分）。
 *           2. 點畫面右上的世界事件提醒＝直接傳送到該地圖，到了就開始（頭目戰中、已完成時不傳送）。
 *           3. 救援・士兵討伐精英：4 名士兵圍攻 1 隻強化精英（等級 +3、血 ×5）。精英活著時士兵每秒輪流受傷，倒下就退場；
 *              打倒精英＝依存活士兵數給獎勵；士兵全滅＝精英帶傷逃走（失敗）。開始／結束都有對話。
 *           4. 奪還・道摩抓捕妖怪：道摩兵押著被綁的小妖，150 秒內擊退 2 波（第 2 波有道摩術士精英）＝放走小妖（勾玉原石 ×2、妖玉）；
 *              超時＝小妖被帶走（失敗）。開始／結束都有對話。
 * 依賴    : 22_event（EV.WEV／EV.H／EV.world／tryWorld）、20_npc（AMB.add／remove／bubble）、05_dialog、52_hub（travel）。
 */
G.MOD(1350, '140_events', (function () {
  'use strict';
  const EV = G.EV, SC = G.SC, AM = G.AMB; if (!EV || !EV.WEV || !EV.H) return;
  const X = EV.H, WEV = EV.WEV, S = G.FN.save, nm = G.FN.mapName, rd = G.FN.rpg;
  const say = G.FN.say;
  /* ---------- 新事件：救援 ---------- */
  WEV.rescue = { n: '士兵討伐精英', T: '救援', d: m => '「' + nm(m) + '」的士兵正在圍攻強大的妖怪', start(c) {
      const p = X.spot(220, 340), f = X.foesOf(SC.def); c.sold = []; c.obj = () => '救援：擊倒精英（士兵 ' + c.sold.filter(s => s.hp > 0).length + '／4）';
      /* r3.463.0：士兵改成地圖友軍（281：槍足輕×3＋武者隊長，有攻擊／受擊動作；生命照地圖等級×2，跟合戰士兵同一套成長），自己找精英打、被打會掉血 */
      for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.4, x = p[0] + Math.cos(a) * 120, y = p[1] + Math.sin(a) * 50, q = (SC.snap && SC.snap(x, y, 'walk', 120)) || [x, y];
        const n = G.MALLY.spawn({ map: SC.id, u: i ? 'yaribushi' : 'bushi', x: q[0], y: q[1], lv: c.lv, hpK: 2, atkK: 0.6, mortal: 1, leash: G.HERO_H * 9, face: q[0] < p[0] ? 1 : -1, name: i ? '士兵' : '士兵隊長' });
        c.sold.push({ n, get hp() { return n.hp; } }); }
      X.load(f).then(() => { if (EV.cur !== c) return; const e = X.elite(G.spawnOni(p[0], p[1], 30, c.lv + 3, X.rnd(f.length ? f : ['akaoni'])), 5); e.ev = 1; c.e = e; c.spawned = 1;
        G.DLG.start(G.LN('140_events.1')); });
      c.step = () => { if (c.done || !c.e) return; const e = c.e, live = c.sold.filter(s => s.hp > 0);
        if (e.st === 'dead' || !(e.hp > 0)) { const n = live.length; X.reward(c, 2 + n * 0.6, n >= 3 ? 2 : 1, n); const cap = c.sold[0].n && c.sold[0].hp > 0 ? '士兵隊長' : '士兵';
          G.DLG.start([say(cap, n ? '倒了……真的倒了！' : '……'), say(cap, n >= 3 ? '弟兄們都還站著，這份恩情我記下了。' : '要不是你，我們全都回不去。'), ...G.LN('140_events.2')]); X.finish(c, '救援成功', '存活士兵 ' + n + '／4'); return; }
        /* r3.463.0：士兵的移動、攻擊、受傷都交給 281 地圖友軍 */
        if (!live.length) { e.hp = 0; e.st = 'dead'; G.UI.toast('精英帶著傷逃走了'); G.DLG.start(G.LN('140_events.3')); X.fail(c, '士兵全滅，精英逃走了'); } }; } };
  /* r3.127.2：士兵圍住精英（跟著移動）、約每 1.2 秒輪流攻擊一次，每次精英最大血量 1%（主角仍是主力） */
  /* ---------- 新事件：奪還 ---------- */
  WEV.capture = { n: '道摩抓捕妖怪', T: '奪還', p: 2, d: m => '道摩兵在「' + nm(m) + '」抓了小妖', start(c) {
      const p = X.spot(240, 360), u = X.rnd(['n_a_tanuki', 'n_a_fox']); c.T = 150 * 60; c.fk = G.FUMU ? X.rnd(G.FUMU.KEYS) : null;   /* r3.256.0：第 2 波由封務眾帶隊 */
      AM.add(u, p[0], p[1], { hold: 1, name: '被綁住的小妖', pid: 'bound_imp' }).then(n => { if (n) { c.cap = n; AM.bubble(n, '放開我……！', 180); } });
      G.DLG.start(G.LN('140_events.4'));
      X.waves(c, [[X.DOMA, 6, { cx: p[0], cy: p[1] }], [X.DOMA, 6, Object.assign({ cx: p[0], cy: p[1], elite: 'doma_ritualist', ek: 5 }, c.fk ? G.FUMU.boss(c.fk, 1) : {})]], () => { if (c.done) return;
        rd().mats.jade = (rd().mats.jade || 0) + 2; X.reward(c, 3, 2, 3); if (c.cap) AM.bubble(c.cap, '謝謝……！', 140);
        G.DLG.start([...(c.fk ? [G.FUMU.loseLine(c.fk)] : []), ...G.LN('140_events.5')], () => { if (c.cap) setTimeout(() => AM.remove(c.cap), 600); });
        X.finish(c, '小妖得救了', '勾玉原石 ×2、妖玉 +3'); });
      c.obj = () => '奪還：擊退道摩兵（第 ' + (c.wi + 1) + '／2 波）　剩 ' + Math.max(0, Math.ceil(c.T / 60)) + ' 秒';
      c.step = () => { if (c.done) return; if (--c.T > 0) return; if (c.cap) AM.remove(c.cap); for (const e of G.E) if (e.ev && e.st !== 'dead') { e.hp = 0; e.st = 'dead'; }
        G.DLG.start([c.fk && c.wi > 0 ? say(G.FUMU.R[c.fk].n, '撤。貨到手了。') : say('doma_soldier', '撤！貨到手了！'), ...G.LN('140_events.6')]); X.fail(c, '小妖被帶走了'); }; } };
  /* ---------- 類型、輪替、10 分鐘 ---------- */
  const TY = { invade: '防衛', camp: '剿滅', ronins: '剿滅', doma: '剿滅', hunt: '討伐', gojo: '挑戰' };   /* r3.265.0：五條月夜沒有分類 → 畫面出現【undefined】 */
  const tag = k => (WEV[k] && WEV[k].T ? '【' + WEV[k].T + '】' : ''); for (const k in TY) if (WEV[k] && !WEV[k].T) WEV[k].T = TY[k];
  const w0 = EV.world; EV.world = function () { const s = S(), now = Date.now(), had = s.wev; if (had && had.until > now) return had;
    const lastT = had && had.k && WEV[had.k] ? WEV[had.k].T : s.wevT; let w = null;
    /* 用原本的挑選（地圖與條件）最多試 6 次，挑到不同類型為止 */
    const bn = G.UI.banner; G.UI.banner = () => {}; try { for (let i = 0; i < 6; i++) { s.wev = null; w = w0.call(EV); if (!w.k || !lastT || WEV[w.k].T !== lastT) break; } } finally { G.UI.banner = bn; }
    if (w && w.k) { w.until = now + 10 * 60000; s.wevT = WEV[w.k].T; G.SAVE.markDirty(); if (G.mode === 'play') G.UI.banner('世界事件' + (tag(w.k) || '：') + WEV[w.k].n, WEV[w.k].d(w.map)); } return w; };
  const wt0 = EV.worldText; EV.worldText = function () { const w = EV.world(), t = wt0.call(EV); return w && w.k && WEV[w.k] ? tag(w.k) + t : t; };
  /* ---------- 點提醒直接前往 ---------- */
  EV.goWorld = function () { const w = EV.world(); if (!w || !w.k) return G.UI.toast('目前沒有世界事件'); if (w.done) return G.UI.toast('這一輪的世界事件已完成');
    const lk = EV.bossLock && EV.bossLock(); if (lk) return G.UI.toast(typeof lk === 'string' ? lk : '頭目戰中，不能離開'); if (EV.cur && !EV.cur.done && !EV.cur.quiet) return G.UI.toast('目前的事件還沒結束');
    if (SC.id === w.map) { if (EV.tryWorld) EV.tryWorld(); return; }
    G.HUB.travel(0, '你們趕往「' + nm(w.map) + '」……（' + (WEV[w.k].T ? WEV[w.k].T + '・' : '') + WEV[w.k].n + '）', [], w.map); };
  G.EVX = { WEV, TY };
}));

/* ■ 141_wboss
 * 說明    : 世界頭目重做（舊版 22_event 是放大的一般妖怪、開放旗標從未打開，整套停用）。
 *           ・改用頭目引擎的真頭目（有專屬招式／預警）：
 *             1. 副本小頭目：富士（弁慶組、龜井組）、天空（白虎朱雀、青龍玄武）、出雲（前鬼後鬼）——到訪過該副本才會出現。
 *             2. 章節頭目幻影：已擊敗的章節頭目，名稱加「幻影・」，出現在該章野外地圖。
 *             3. 終局：主線通關後加入形代御前（第 7 章地圖）、道反之大神・荒魂（第 11／12 章地圖）。
 *           ・r3.850.0：每 30 分鐘自動宣告關掉（使用者要求）；目前只有妖怪村委託「追蹤」（142）會叫出頭目。announce 留給測試頁。
 *           ・點右上提醒：只有世界頭目＝直接傳送；同時有世界事件＝先選要去哪一個。到了 2.5 秒後開打。
 *           ・強度：等級＝地圖等級 +3（困難以上再套 139 的公式）、血量 ×1.5。獎勵：錢、裝備、妖玉 +5、難度素材（134 頭目掉落照常）。
 *           ・頭目戰進行中不換圖（沿用 EV.bossLock）。
 * 存檔    : save.wb2 = { id, map, n, until, next, done }。
 * 依賴    : 26_boss（DEF／load／start／enc）、22_event（EV.H.reward）、140_events（EV.goWorld）、139_foeai（等級）、52_hub（travel）。
 */
G.MOD(1360, '141_wboss', (function () {
  'use strict';
  const EV = G.EV, B = G.BOSS, SC = G.SC, H = G.H; if (!EV || !B || !EV.H) return;
  const S = G.FN.save, F = G.FN.flags, nm = G.FN.mapName, rnd = G.FN.pick;
  const GAP = 30 * 60000, LIFE = 15 * 60000, MINI = [['mb_fuji2', 'D_FUJI_02'], ['mb_fuji3', 'D_FUJI_03'], ['mb_sky2', 'D_SKY_02'], ['mb_sky3', 'D_SKY_03'], ['mb_izumo3', 'D_IZUMO_03']];
  const CHB = { kama: 1 }, END = [['h_katashiro', [7]], ['h_chigaeshi', [11, 12]]], P = () => (G.AMB && G.AMB.P ? G.AMB.P() : 1), done = () => !!F().boss_W_R12_06;
  const fieldMaps = chs => { const s = S().seen || {}, out = []; for (const c of chs) for (const id of (G.WORLD.chapters[c] || (c === 1 ? ['W_R01_03', 'W_R01_04'] : []))) { const d = G.D.scenes[id]; if (d && !d.boss && !d.safe && !d.town && s[id] && (c === 1 || G.STORY.autoSpawnOk(id)) && !(G.QST.mapBusy && G.QST.mapBusy(id))) out.push(id); } return out; };   /* r3.767.0：有任務在進行的圖不挑 */
  function chOf(id, D) { if (CHB[id]) return CHB[id]; const m = D && D.map && /^W_R(\d\d)_/.exec(D.map[0] || ''); return m ? +m[1] : 0; }
  function pool() { const L = [], seen = S().seen || {}, all = []; for (let c = 2; c <= Math.min(12, P()); c++) all.push(c);
    for (const [id, dm] of MINI) if (B.DEF[id] && seen[dm]) { const maps = fieldMaps(all); if (maps.length) L.push({ id, maps, ph: 0 }); }
    for (const id in B.DEF) { if (/^(h_|t_|mb_)/.test(id)) continue; const D = B.DEF[id], c = chOf(id, D); if (!c) continue; const bm = id === 'kama' ? 'W_R01_07' : D.map[0]; if (!F()['boss_' + bm] && !(id === 'kama' && F().kamaBeat)) continue;
      const maps = fieldMaps([c]); if (maps.length) L.push({ id, maps, ph: 1 }); }
    if (done()) for (const [id, chs] of END) if (B.DEF[id]) { const maps = fieldMaps(chs); if (maps.length) L.push({ id, maps, ph: 0, end: 1 }); }
    return L; }
  const open = () => P() >= 3;
  const nameOf = q => (q.ph ? '幻影・' : '') + (B.DEF[q.id] ? B.DEF[q.id].name : q.id);
  /* r3.850.0：不再每 30 分鐘自動宣告。只剩妖怪村的委託「追蹤」（142，b.ally）會用到這裡；存檔裡沒打完的自動頭目直接失效 */
  function now() { const b = S().wb2; return b && b.ally && !b.done && b.until > Date.now() ? b : null; }
  function announce(force) { if (!open()) return null; const s = S(), t = Date.now(); let b = s.wb2; if (b && t < b.next && !force) return now();
    const L = pool(); if (!L.length) { s.wb2 = { next: t + 5 * 60000, until: 0, done: 1 }; return null; } const last = b && b.id; let q = rnd(L); if (L.length > 1 && q.id === last) q = rnd(L.filter(x => x.id !== last));
    b = s.wb2 = { id: q.id, map: rnd(q.maps), n: nameOf(q), ph: q.ph, until: t + LIFE, next: t + GAP, done: 0 }; G.SAVE.markDirty();
    if (G.mode === 'play') G.UI.banner('世界頭目現身：' + b.n, '出現在「' + nm(b.map) + '」・15 分鐘');
    if (SC.id === b.map) arm(b.map); return b; }
  /* ---------- 開打 ---------- */
  let armT = 0;
  function arm(id) { const b = now(); if (!b || b.map !== id || armT) return; armT = 1; G.STORY.later(150, () => { armT = 0; fight(id); }); }
  const evHere = id => { const w = S().wev, c = EV.cur; return !!((c && !c.done && c.world) || (w && !w.done && w.until > Date.now() && w.map === id && c && !c.done)); };
  function fight(id) { const b = now(); if (!b || b.map !== id || SC.id !== id || (B.enc && !B.enc.done)) return; const D = B.DEF[b.id]; if (!D) return;
    if ((G.QST.mapBusy && G.QST.mapBusy(id)) || evHere(id) || (G.KENGO && G.KENGO.on) || G.DLG.active()) { G.STORY.later(600, () => { if (SC.id === id) arm(id); }); return; }   /* r3.767.0：這張圖有任務、世界事件或劍豪在進行：等做完再出 */
    G.UI.toast('強大的氣息逼近了……'); const want = SC.id;
    Promise.resolve(B.load(b.id)).then(() => G.ASSET.enemies(D.foes || [])).then(() => { if (SC.id !== want || !now()) return; const p = (SC.snap && SC.snap(H.x + 260, H.y, 'open', 320)) || [H.x + 260, H.y];
      const lv = (SC.def.lv || 1) + 3, enc = B.start(b.id, { x: p[0], y: p[1], lv, sub: '世界頭目', onWin: () => win(b) }); if (!enc) return;
      enc.name = b.n; enc.wb2 = 1;   /* r3.665.0：血量改走 284 頭目契約（依級別秒數），拿掉 ×1.5 */
      G.UI.banner('世界頭目　' + b.n, b.ph ? '敗者的執念化成了幻影' : '「來吧，讓我看看你的本事。」'); }).catch(e => { console.warn('wboss', e); G.UI.toast('世界頭目載入失敗'); }); }
  function win(b) { const s = S(); if (s.wb2 === b) b.done = 1; G.SAVE.markDirty(); const lv = Math.max(SC.def.lv || 1, G.RPG.effLv ? G.RPG.effLv() : (G.RPG.d().lv || 1));
    try { EV.H.reward({ lv }, 4, 3, 5); } catch (e) {} G.UI.banner('擊敗世界頭目', b.n + '　妖玉 +5'); try { G.JXP && G.JXP.wbWin && G.JXP.wbWin(); } catch (e) {} }   /* r3.797.0：修行之書 */
  /* ---------- 進圖、計時 ---------- */
  (function hk() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hk, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { armT = 0; const r = en0(id); arm(id); return r; }; })();
  /* ---------- 提醒文字、點擊前往 ---------- */
  const wt0 = EV.worldText; EV.worldText = function () { const t = wt0.call(EV), b = now(); return b ? t + '　｜　世界頭目：' + b.n + '・' + nm(b.map) + '　剩 ' + Math.max(0, Math.ceil((b.until - Date.now()) / 60000)) + ' 分' : t; };
  function goBoss() { const b = now(); if (!b) return G.UI.toast('目前沒有世界頭目'); const lk = EV.bossLock && EV.bossLock(); if (lk) return G.UI.toast(typeof lk === 'string' ? lk : '頭目戰中，不能離開');
    if (SC.id === b.map) return arm(b.map); G.HUB.travel(0, '你們趕往「' + nm(b.map) + '」……（世界頭目・' + b.n + '）', [], b.map); }
  const go0 = EV.goWorld; EV.goWorld = function () { const b = now(), w = EV.world && EV.world(), we = w && w.k && !w.done; if (!b) return go0 && go0.call(EV); if (!we) return goBoss();
    G.DLG.start([...G.LN('141_wboss.1'), { choice: [{ label: '世界事件', then: [{ do: () => go0.call(EV) }] }, { label: '世界頭目・' + b.n, then: [{ do: goBoss }] }, { label: '取消', then: [] }] }]); };
  G.WB2 = { pool, announce, now, fight, goBoss };
}));

/* ■ 280_wev_gate
 * 說明    : ・第一章（主線還在第 1 章）不出世界事件；測試頁（test.html）照常出，方便測試。
 *           ・世界事件／世界頭目的「出現提示」橫幅：對話中、換場中、合戰中、頭目戰中、場上有敵人時不跳，
 *             先記著，等沒有戰鬥、沒有對話時再跳（同時右上「事件」頁本來就會閃）。超過 3 分鐘還沒機會跳就不跳了。
 * 依賴    : 22_event／140_events（EV.world）、52_hub（HUB.cur）、04_ui（UI.banner）、161_hud2（事件頁閃爍）
 */
G.MOD(2620, '280_wev_gate', (function () {
  'use strict';
  const TEST = /test\.html$/.test(location.pathname);
  const gated = () => !TEST && G.HUB && G.HUB.cur && G.HUB.cur() < 2;
  (function hk() { const EV = G.EV; if (!EV || !EV.world || !G.HUB || !G.UI || !G.UI.banner) return G.WAIT(hk, 100);
    const w0 = EV.world; EV.world = function () { if (gated()) return { k: null, until: Date.now() + 60000 }; return w0.apply(this, arguments); };
    const war = () => (G.CAMP && G.CAMP.on) || (G.KASSEN && G.KASSEN.on && G.KASSEN.c && !G.KASSEN.c.done) || (G.RGWAR && G.RGWAR.on && G.RGWAR.on()) || (G.WARLITE && G.WARLITE());
    const calm = () => G.mode === 'play' && !(G.DLG && G.DLG.active()) && !(G.SC && G.SC.trans) && !war() && !(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done)
      && !(G.E || []).some(e => e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train && (e.delay || 0) <= 0);
    const Q = []; const b0 = G.UI.banner;
    G.UI.banner = function (t, s) { const ann = typeof t === 'string' && (/^世界頭目現身/.test(t) || /^世界事件【/.test(t));
      if (ann && !calm()) { Q.length = 0; Q.push({ a: [...arguments], t: Date.now() }); return; } return b0.apply(this, arguments); };
    setInterval(() => { if (!Q.length || !calm()) return; const q = Q.shift(); if (Date.now() - q.t < 180000) b0.apply(G.UI, q.a); }, 1000); })();
}));
