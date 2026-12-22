/* ==========================================================================
 * 神諭之地 重製版 — 356_qstage.js
 * Version : r3.803.0  (2026-12-18)　終章守結界重做、頭目全面強化、馬車解鎖修正、對話鏡頭
 * 舊版    : r3.801.0  (2026-12-18)　終章地淵戰場守結界重做：盟友上場（血量／被打／退場兩段）、結界線、敵人分區分批、盟友大招與巨石；軍議與戰場台詞重整（拿掉三十波、門會全開）
 * 舊版    : r3.798.0  (2026-12-18)　守護對象可以一起打（npc.fight：近身輪砍、每 5 下範圍大招）
 * 舊版    : r3.796.0  (2026-12-17)　新增。任務演出兩套共用系統：施法守點（ritual）、護送隊（convoy）
 * 內容    : 一、施法守點 G.QSTAGE.ritual(o, done)
 *              ・施法者（小雪等）站在陣中央做施法動作；地上法陣隨進度變亮、四周光點升起、遠處的力量光團一路飛回施法者身上。
 *              ・畫面上方「進度條」（0→100%，25／50／75% 刻度）；刻度到了：光柱＋修補光爆＋台詞泡泡。
 *              ・敵人一波波從兩側進場，優先衝向施法者（被主角打到的那隻會改追主角 3 秒）；貼近施法者會拖慢進度、打中會扣進度並有受擊特效。
 *              ・滿 100%：剩下的敵人被光吞掉、大光柱收尾，再接結尾台詞。離開地圖＝中斷，回來重新開始。
 *           二、護送隊 G.QSTAGE.convoy(o, done)
 *              ・隊伍照「入口 → 中央 → 出口」用走路速度前進、保持隊形；主角離太遠會停下來等並喊人。
 *              ・走到設定的位置遇伏：敵人從前方／兩側冒出，隊伍停下縮在一起，敵人會衝向隊伍；畫面上方「隊伍安危」條。
 *              ・安危歸零＝隊伍被打散，整段重來；走到出口隊伍走出畫面＝這一段完成。
 *              ・燈籠浮在提燈隨從與新娘身邊（fx_c3fox）、走路揚塵、遇襲時燈籠閃爍。
 *           三、敵人鎖定施法者／隊伍：e._lure 的敵人由 49_party.targetOf／139_foeai.tgt 改追 G.QLURE(e) 回傳的目標。
 * 依賴    : 53_quest（fn 步驟 run(q, done)）、20_npc（AMB.add／bubble）、68_xue（小雪圖、X.act）、88_rune（G.AFX）、111_katana_fx（G.KF）、49_party、139_foeai。
 * 素材    : x2_core（fx_sigil_shrine／fx_pillar／fx_dust／fx_smoke／fx_hit_blunt）、fx_common（skill_light_pillar_a／b、skill_light_glyph_a）、
 *           x2_ling（fx_magatama）、x2_st（aura_b／aura_f）、fx_seal_big（mend／shatter）、fx_foeorb（wisp／fox／dark）、fx_c3fox（lantern）。
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, ctx = G.ctx, H = G.H; if (!SC) return;
  const HH = y => G.HERO_H * SC.depth(y), AF = () => G.AFX, KF = () => G.KF;
  const node = k => { const n = SC.def && SC.def.nodes; return (n && n[k]) || [SC.def ? SC.def.w / 2 : 800, 600]; };
  const snap = (x, y, r) => (SC.snap && SC.snap(x, y, 'walk', r || 140)) || [x, y];
  const alive = e => e && e.st !== 'dead' && e.hp > 0;
  const play = (u, c, o) => { const A = AF(); return A ? A.play(u, c, Object.assign({ fb: () => {} }, o)) : false; };
  const frm = (u, c, i, x, y, o) => { const A = AF(); return A ? A.fr(u, c, i, x, y, o) : false; };
  const pre = L => { for (const k of L) if (G.ANIM && !G.ANIM.get(k)) G.ANIM.load(k).catch(() => {}); };
  const SAY = (L, cb) => { const v = typeof L === 'function' ? L() : (L || []); if (v.length) G.DLG.start(v, cb); else cb && cb(); };
  const bub = (n, t, life) => { try { if (n && G.AMB && G.AMB.bubble) { G.AMB.bubs = (G.AMB.bubs || []).filter(b => b.n !== n); G.AMB.bubble(n, t, life || 200); } } catch (x) {} };
  const inParty = id => !!(id && G.PARTY && G.PARTY.list && G.PARTY.list.some(m => m.id === id && m.st !== 'down'));
  const party = (id, t) => { const B = G.BANTER; if (B && B.say && G.PARTY && G.PARTY.list && G.PARTY.list.some(m => m.id === id && m.st !== 'down')) B.say(id, t, true); };
  /* 持續特效：活到 off() 為止 */
  function persist(layer, draw) { const h = { dead: 0 }; const mk = () => { if (!G.VX || !G.VX.custom) return; G.VX.custom((o, c) => { if (h.dead) return; c.save(); try { draw(c); } catch (x) {} c.restore(); }, 60 * 60 * 20, layer); }; mk(); h.off = () => { h.dead = 1; }; return h; }

  /* ---------- 敵人鎖定 ---------- */
  let LURE = null;   // { lure:1, x, y, st, kind:'rit'|'conv' }
  G.QLURE = e => (e && e._flee && !(e._aggT > 0) && alive(e) ? e._flee : LURE && e && e._lure && !(e._aggT > 0) && alive(e) ? LURE : (G.LURE2 && e && G.LURE2(e)) || null);   /* r3.801.0：LURE2＝終章守結界（363）：敵人去打盟友或結界 */   /* _flee：追逐戰裡逃跑的敵人，目標是出口 */
  function lureTick(list) { for (const e of list) { if (!alive(e)) continue; if (e.flash > 0 && e._hpSeen !== undefined && e.hp < e._hpSeen) e._aggT = 300; e._hpSeen = e.hp; if (e._aggT > 0) { e._aggT--; if (e.tgO === LURE || (e._flee && e.tgO === e._flee)) { e.tgO = null; e.tgT = 0; } } } }
  /* 敵人「打到」施法者／隊伍：出手那一下（atkHit 變 true）且在攻擊距離內 */
  /* 敵人打到施法者／隊伍：敵人出手時目標是 LURE → 49 PY.hurt 把次數記在 LURE.hits（近戰、招式、飛彈都算） */
  function hitsOn() { const n = (LURE && LURE.hits) || 0; if (LURE) LURE.hits = 0; return n; }
  function spawnRing(types, n, cx, cy, lv, opt) { const out = []; opt = opt || {};
    for (let i = 0; i < n; i++) { let p = null; for (let k = 0; k < 20; k++) { const side = opt.front ? opt.front : (i % 2 ? 1 : -1), a = (opt.front ? 0 : 0) + (Math.random() - 0.5) * 0.9, d = (opt.dist || 420) + Math.random() * 160;
        const x = cx + side * Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.45; if (SC.walkable(x, y)) { p = [x, y]; break; } }
      if (!p) { const sd = opt.front ? opt.front : (i % 2 ? 1 : -1), q = SC.snap && SC.snap(cx + sd * (opt.dist || 420) * (0.6 + Math.random() * 0.5), cy, 'walk', 320); if (q && Math.hypot(q[0] - H.x, q[1] - H.y) > 120) p = q; }   /* 窄路圖：隨機點都落在路外時，往路上吸 */
      if (!p) continue; if (opt.sfx) play(opt.sfx[0], opt.sfx[1], { x: p[0], y: p[1] - HH(p[1]) * 0.45, size: HH(p[1]) * (opt.sfx[3] || 1.0), by: 'w', tpf: 3, add: 1, tint: opt.sfx[2] });
      play('x2_core', 'fx_smoke', { x: p[0], y: p[1] - HH(p[1]) * 0.3, size: HH(p[1]) * 1.3, by: 'w', tpf: 3, a: 0.75, tint: opt.sfx && opt.sfx[2] });
      const e = own(() => G.spawnOni(p[0], p[1], 12 + i * 10, lv, types[i % types.length])); if (!e) continue; e._lure = 1; e._qstg = 1; e._seenT = G.t; if (opt.elite && i === 0 && G.EV && G.EV.H && G.EV.H.elite) G.EV.H.elite(e, 3); out.push(e); }
    return out; }
  /* 演出期間清場：地圖原本的野怪退開（煙），暫停補怪；結束後恢復 */
  function quiet(on) { if (on) { for (const e of G.E) if (alive(e) && !e._qstg && !e.ally && !e.train && !e.boss) { play('x2_core', 'fx_smoke', { x: e.x, y: e.y - HH(e.y) * 0.3, size: HH(e.y) * 1.2, by: 'w', tpf: 3, a: 0.7 }); e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 99; }
      G.E = G.E.filter(e => e._qstg || e.ally || e.train || alive(e)); SC.auto = false; }
    else { for (const e of G.E) if (alive(e) && e._qstg) { play('x2_core', 'fx_smoke', { x: e.x, y: e.y - HH(e.y) * 0.3, size: HH(e.y) * 1.1, by: 'w', tpf: 3, a: 0.7 }); e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 99; }
      SC.auto = !!(SC.def && SC.def.spawn && !SC.def.safe); SC.respawnT = 0; } }
  /* 演出中冒出來的敵人（史萊姆分裂、召喚）也算這場的：一樣衝施法者／隊伍、收尾一起消散 */
  let OWN = 0; const own = f => { OWN++; try { return f(); } finally { OWN--; } };   /* 自己生的怪不重複收進名單 */
  (function hkS() { if (!G.spawnOni) return setTimeout(hkS, 60); const s0 = G.spawnOni; G.spawnOni = function () { const e = s0.apply(this, arguments); const st = R || C || K;
    if (e && st && !e._qstg && !OWN && SC.id === st.o.map) { e._lure = 1; e._qstg = 1; e._seenT = G.t; st.list.push(e); } return e; }; })();
  const lvNow = () => Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 1);

  /* ======================= 一、施法守點 ======================= */
  let R = null;
  function ritual(o, done) {
    if (R) return; pre(['x2_core', 'x2_ling', 'x2_st', 'fx_seal_big', 'fx_foeorb', 'fx_common', 'n_xue'].concat(o.wrap ? ['b_tsuchigumo'] : []).concat(o.bolts ? ['x2_boss', 'b_ol_zeus', 'b_gd_eqfx'] : [])); const ldE = G.ASSET.enemies([].concat(o.foes || [], (o.wave && o.wave.foes) || [])).catch(() => {}); let ready = 0; ldE.then(() => { ready = 1; if (R && R.o === o) R.ready = 1; });
    SAY(o.intro, () => {
      if (SC.id !== o.map) return;
      const c = o.p ? o.p : o.at ? node(o.at) : node('center'), p = o.p ? o.p.slice() : snap(c[0], c[1] - 40), X = G.XUE;
      /* o.caster === false：沒有施法者（守住地上的符／物件本身） */
      const caster = o.prop ? { x: p[0], y: p[1], ghost: 1, qsimg: 'qs_' + o.prop.k, wk: o.prop.wk || 2.4, base: o.prop.base || 0.9, face: o.prop.face || 1, name: '', deco: 1 } : o.npc ? { x: p[0], y: p[1], ghost: 1 } : o.pet ? { x: p[0], y: p[1], ghost: 1, pet: o.pet, name: '', deco: 1, qsdraw: drawPet, face: 1 } : o.caster === false ? { x: p[0], y: p[1], ghost: 1 } : { npc: 'xue', xe: 1, name: o.name || '小雪', pid: o.pid || 'xue', x: p[0], y: p[1], face: 1, walking: false, keep: 1, xf: 1, r: 0.96, un: { refH: 100 } };   /* r＋un.refH：讓 20_npc 的對話泡泡算得出頭頂位置 */
      caster._evc = 1; caster._qsKeep = 1; quiet(true); if (o.prop) { G.ASSET.img('qs_' + o.prop.k, o.prop.src).catch(() => {}); G.NPC.push(caster); } if (caster.pet) { G.NPC.push(caster); G.ASSET.enemies([caster.pet.type]).catch(() => {}); } if (!caster.ghost) { G.NPC.push(caster); if (X && X.act) X.act(o.pose || 'gate_hold', 3600); }
      if (!o.keepHero) { const hp = snap(p[0] - 120, p[1] + 50); H.x = hp[0]; H.y = hp[1]; H.face = 1; }
      LURE = { lure: 1, kind: 'rit', x: p[0], y: p[1], st: 'ok', hp: 1, hpMax: 1, id: 'lure' };
      R = { o, done, caster, p, hp: 100, ready, prog: 0, t: 0, rate: 100 / ((o.dur || 70) * 60), ms: {}, list: [], spT: 90, hitFx: 0, fin: 0, motesT: 0 };
      R.gfx = persist('g', drawRitG); R.ofx = persist('o', drawRitO);
      if (o.npc && G.AMB) { pre(['b_tsuchigumo']); G.AMB.add(o.npc.u, p[0], p[1], { name: o.npc.name, pid: o.npc.pid, hold: true, noMerge: 1 }).then(n => { if (!n) return; if (!R || R.o !== o) { G.AMB.remove(n); return; }
        Object.assign(n, { hold: true, st: 'idle', pace: 0, keep: 1, _evc: 1, _qsKeep: 1, noAct: 1, face: o.npc.face || -1 }); R.caster = n; R.npcN = n; }); }
      G.UI.banner(o.title || '收回寶珠之力', o.sub || '別讓敵人靠近小雪');
      if (o.lines && o.lines.start) say(R, o.lines.start, 260); });
  }
  /* r3.798.0：o.npc.fight＝守護對象自己也會打（背靠背）：近身的敵人輪流砍，每第 5 下放一次範圍大招（現有特效）。
   *  fight: { q:[普攻動作], sk:大招動作, fx:大招特效, n:大招名, line:喊話 } */
  function npcFight(r) { const n = r.npcN, F = r.o.npc && r.o.npc.fight; if (!n || !F) return; if ((r.fT = (r.fT == null ? 60 : r.fT) - 1) > 0) return;
    const k = HH(n.y), L = r.list.filter(e => alive(e) && Math.hypot(e.x - n.x, (e.y - n.y) * 1.4) < k * 1.6).sort((a, b) => Math.abs(a.x - n.x) - Math.abs(b.x - n.x)); if (!L.length) { r.fT = 20; return; }
    const big = (r.fN = (r.fN || 0) + 1) % 5 === 0, e = L[0], Q = F.q || ['atk1', 'atk2', 'atk3'], clip = big ? (F.sk || Q[0]) : Q[r.fN % Q.length], a = n.un && n.un.act;
    n.face = e.x < n.x ? -1 : 1; if (a && a[clip]) { n.act = clip; n.ms = 0; n.st = 'act'; }
    const fx = (nm, x, y, life) => { try { G.YSK.ELFX.go(H, nm, x, y, {}, life || 40); } catch (x2) {} };
    G.STORY.later(big ? 16 : 10, () => { if (!R || R !== r) return;
      if (big) { fx(F.fx || 'whirlwind', n.x, n.y, 46); if (G.SC) G.SC.shake = Math.max(G.SC.shake || 0, 7); for (const q of L) if (alive(q)) { G.damageOni(q, 2.8, true, false, { party: { face: n.face } }); if (!(q.boss || q.bb)) q.kb = (q.x > n.x ? 1 : -1) * k * 0.35; }
        if (F.n) G.UI.banner(r.o.npc.name + '　' + F.n, F.line || ''); }
      else if (alive(e)) { G.damageOni(e, 1.4, false, false, { party: { face: n.face } }); fx('cross_cut', e.x, e.y - k * 0.45, 26); } });
    r.fT = big ? 80 : 42; }
  function say(r, t, life) { if (!t) return; if (typeof t === 'object' && t.who) { if (t.who !== 'xue' || r.caster.ghost) return inParty(t.who) ? party(t.who, t.text) : G.UI.toast(t.text); t = t.text; } if (r.caster.ghost) return inParty(r.o.voice) ? party(r.o.voice, t) : G.UI.toast(t); bub(r.caster, t, life || 220); }
  /* 雷擊：陣附近的敵人頭上先出預警圈，約 0.7 秒後落雷打下去（符把雷引到敵人身上） */
  function bolt(r) { const k = HH(r.p[1]), L = r.list.filter(e => alive(e) && Math.hypot(e.x - r.p[0], (e.y - r.p[1]) * 1.4) < k * 3.2); if (!L.length) return;
    const e = L[Math.floor(Math.random() * L.length)], x = e.x, y = e.y, kk = HH(y);
    play('x2_boss', 'fx_warn_circle', { x, y, size: kk * 1.5, by: 'w', sy: 0.45, tpf: 6, loop: 7, layer: 'g', a: 0.9, tint: '255,225,120' });
    G.STORY.later(42, () => { if (!R) return; play('fx_common', 'skill_lightning_strike_a', { x, y, size: kk * 2.2, by: 'h', anc: 'b', tpf: 2, add: 1 }); play('b_gd_eqfx', 'fx_thunder_hit', { x, y: y - kk * 0.3, size: kk * 1.1, by: 'w', tpf: 2, add: 1 });
      SC.shake = Math.max(SC.shake || 0, 3); for (const t of r.list) if (alive(t) && Math.hypot(t.x - x, (t.y - y) * 1.5) < kk * 0.8 && G.damageOni) { try { G.damageOni(t, r.o.boltMul || 1.2, true); } catch (x2) {} } }); }
  function ritStep() { const r = R; if (!r) return; if (SC.id !== r.o.map) return ritEnd(true);
    if (G.DLG.active() || r.fin) return; r.t++;
    r.list = r.list.filter(alive); lureTick(r.list); LURE.x = r.caster.x; LURE.y = r.caster.y;
    /* 生怪：同時最多 5 隻（o.maxN），間隔隨進度縮短 */
    if (r.o.wave) { const W = r.o.wave; if (!r.wv && !r.ready) return; if (!r.wv) { r.wv = 1; r.wTot = W.n; r.list = r.list.concat(spawnRing(W.foes, W.n, r.p[0], r.p[1], lvNow(), { elite: W.elite, sfx: r.o.sfx, dist: r.o.dist || 300, front: W.side })); }
      const kills = Math.max(0, r.wTot - r.list.filter(alive).length); r.wTot = Math.max(r.wTot, r.list.length); r.prog = Math.min(100, kills / Math.max(1, r.wTot) * 100); r.spT = 1e9; }
    const MX = r.o.maxN || 5; if (!r.o.wave && r.ready && --r.spT <= 0 && r.prog < 96) { const n = r.list.length < MX ? Math.min(MX - r.list.length, r.prog < 40 ? 2 : 3) : 0; if (n) r.list = r.list.concat(spawnRing(r.o.foes, n, r.p[0], r.p[1], lvNow(), { elite: r.o.elite !== false && r.prog > 45 && !r.el && (r.el = 1), sfx: r.o.sfx, dist: r.o.dist, front: r.o.side })); r.spT = r.o.every || (r.prog < 50 ? 540 : 440); }
    if (r.o.bolts && r.t % (r.o.bolts > 1 ? r.o.bolts : 150) === 0) bolt(r);
    if (r.o.evac) evacStep(r);
    if (r.o.cam) { const k = HH(r.p[1]); G.CAMLOOK = { x: H.x * 0.55 + r.p[0] * 0.45, y: Math.min(H.y - 40, (r.p[1] - k * r.o.cam + H.y) / 2) }; }
    /* 進度：有敵人貼近時變慢，被打中扣進度 */
    const near = r.list.filter(e => Math.hypot(e.x - r.p[0], (e.y - r.p[1]) * 1.5) < HH(r.p[1]) * 1.1).length;
    const chOk = !r.o.channel || Math.hypot(H.x - r.p[0], (H.y - r.p[1]) * 1.4) < HH(r.p[1]) * 2.3;
    if (r.o.channel && !chOk && !(r.chT > 0)) { r.chT = 420; G.UI.toast(r.o.lines && r.o.lines.far || '靠近一點才能動手'); } if (r.chT > 0) r.chT--;
    if (chOk && !r.o.wave) r.prog = Math.min(100, r.prog + r.rate * (near && !r.o.guard ? Math.max(0.35, 0.8 - near * 0.15) : 1)); r.near = near;
    npcFight(r);
    const hit = hitsOn(r.list, r.p[0], r.p[1], HH(r.p[1]) * 1.25);
    if (hit && r.o.guard) { r.hp = Math.max(0, r.hp - (r.o.hitDmg || 6) * hit); r.hitFx = 18; r.caster.flash = 10; const k = HH(r.p[1]); play('x2_core', 'fx_hit_blunt', { x: r.p[0], y: r.p[1] - k * 0.25, size: k * 0.6, by: 'h', tpf: 2 });
      if (!(r.cry > 0)) { r.cry = 300; say(r, (r.o.lines && r.o.lines.hit) || '……！', 140); } if (r.hp <= 0) return ritFail(); }
    else if (hit) { r.prog = Math.max(r.lock || 0, r.prog - 1.2 * hit); r.hitFx = 18; const k = HH(r.p[1]);
      play('fx_common', 'skill_dark_strike_a', { x: r.p[0] + (Math.random() - 0.5) * k * 0.3, y: r.p[1] - k * 0.55, size: k * 0.9, by: 'h', tpf: 2, add: 1 });
      KF() && KF().use && KF().use('moon', () => KF().puff(r.p[0], r.p[1] - k * 0.4, 0.6, 22));
      if (!(r.cry > 0)) { r.cry = 360; say(r, (r.o.lines && r.o.lines.hit) || '……！', 140); if (!r.caster.ghost) party('shiro', '別碰她！'); } }
    if (r.cry > 0) r.cry--;
    if (near && !(r.warn > 0)) { r.warn = 600; G.UI.toast((r.o.lines && r.o.lines.near) || '敵人靠近陣了！進度變慢'); } if (r.warn > 0) r.warn--;
    /* 刻度演出 */
    for (const m of (r.o.marks || [25, 50, 75])) if (r.prog >= m && !r.ms[m]) { r.ms[m] = 1; r.lock = m; milestone(r, m); }   /* 收回的段落鎖住，不會再掉 */
    if (r.prog >= 100) ritFinish(); }
  function milestone(r, m) { const k = HH(r.p[1]), [x, y] = r.p, L = r.o.lines || {};
    if (r.o.wrap) { for (let i = 0; i < 4; i++) { const a = Math.random() * 6.283, sx = x, sy = y - k * 0.5, life = 30; play('b_tsuchigumo', 'tsuchigumo_silk', { x: sx, y: sy, size: k * 0.5, by: 'w', tpf: 3, a: 0.9, at: u => [sx + Math.cos(a) * u * k * 0.05, sy + Math.sin(a) * u * k * 0.03 + u * u * 0.04, 0] }); } }
    else if (r.o.bolts) { play('fx_common', 'skill_lightning_strike_b', { x, y, size: k * 2.6, by: 'h', anc: 'b', tpf: 2, add: 1 }); play('b_ol_zeus', 'fx_thunder_ring', { x, y: y - k * 0.1, size: k * 2.2, by: 'w', tpf: 3, add: 1 }); }
    else if (!r.o.wrap) play('fx_common', m === 75 ? 'skill_light_pillar_b' : 'skill_light_pillar_a', { x, y, size: k * (1.8 + m / 100), by: 'h', anc: 'b', tpf: 3, add: 1 });
    play('fx_seal_big', 'mend', { x, y: y - k * 0.5, size: k * 1.8, by: 'w', tpf: 3, add: 1 });
    if (KF() && KF().use) KF().use('moon', () => { KF().light(x, y, 1.4, 60, 0.9, 0.5); KF().motes(x, y, 0.6, 18, { life: 50 }); });
    SC.shake = Math.max(SC.shake || 0, 3);
    const t = L[m]; if (t) say(r, t, 240);
    if (r.o.shards !== false) for (let i = 0; i < 3; i++) shard(r, i * 10); }
  /* 碎玉飛回：從畫面外沿弧線飛向施法者，拖著光點 */
  function shard(r, delay) { const [x, y] = r.p, k = HH(y), a = Math.random() * Math.PI * 2, d = k * (3.2 + Math.random()), sx = x + Math.cos(a) * d, sy = y - k * 2.2 + Math.sin(a) * d * 0.4;
    const mx = (sx + x) / 2 + (Math.random() - 0.5) * k * 2, my = Math.min(sy, y) - k * 1.6, life = 54;
    const pos = q => { const u = 1 - q; return [u * u * sx + 2 * u * q * mx + q * q * x, u * u * sy + 2 * u * q * my + q * q * (y - k * 0.7)]; };
    if (!G.VX || !G.VX.custom) return; let n = -delay;
    G.VX.custom((o, c) => { n++; if (n < 0) return; const q = Math.min(1, n / life), p = pos(q); c.save(); c.globalCompositeOperation = 'lighter';
      for (let j = 1; j <= 4; j++) { const pq = pos(Math.max(0, q - j * 0.035)); frm('fx_foeorb', 'wisp', (n + j) % 4, pq[0], pq[1], { size: k * (0.32 - j * 0.05), a: 0.5 - j * 0.1, tint: '190,225,255' }); }
      frm('x2_ling', 'fx_magatama', Math.floor(n / 4) % 4, p[0], p[1], { size: k * 0.34, a: 1 }); c.restore();
      if (n === life) { play('fx_foeorb', 'tal_hit', { x, y: y - k * 0.7, size: k * 0.8, tpf: 2, add: 1, tint: '200,230,255' }); } }, life + delay + 2, 'o'); }
  function drawRitG(c) { const r = R; if (r && r.o.wrap) { const [x, y] = r.p, k = HH(y); frm('b_tsuchigumo', 'tsuchigumo_web', 3, x, y, { size: k * 2.6 * (1 - r.prog / 160), by: 'w', sy: 0.42, a: 0.75 * (1 - r.prog / 120) }); }
    if (!r || r.o.sigil === false) return; const [x, y] = r.p, k = HH(y), q = r.prog / 100, pul = 0.5 + 0.5 * Math.sin(G.t * 0.06);
    c.globalCompositeOperation = 'lighter';
    frm(r.o.sigilU || 'x2_core', r.o.sigil || 'fx_sigil_shrine', Math.floor(G.t / 6) % 4, x, y, { size: k * (2.0 + q * 0.6) * (r.o.sigK || 1), by: 'w', sy: 0.42, a: (0.55 + q * 0.4 + pul * 0.08) * (r.o.sigA || 1), tint: r.hitFx > 0 ? '200,120,255' : (r.o.tint || '170,215,255') }); }
  function drawRitO(c) { const r = R; if (!r) return; const [x, y] = r.p, k = HH(y), q = r.prog / 100; if (r.hitFx > 0) r.hitFx--;
    if (r.o.wrap && !r.fin) frm('b_tsuchigumo', 'tsuchigumo_cocoon', Math.max(0, 3 - Math.floor(r.prog / 25)), x, y - k * 0.5, { size: k * 1.25, by: 'h', a: 0.95 - q * 0.5, tint: r.hitFx > 0 ? '220,200,255' : undefined });
    if (r.o.aura === false) return;
    c.globalCompositeOperation = 'lighter';
    const TN = r.o.tint || '180,220,255'; frm('x2_st', 'aura_f', Math.floor(G.t / 5) % 6, x, y, { size: k * (1.0 + q * 0.5), by: 'h', anc: 'b', a: 0.25 + q * 0.55, tint: TN });
    /* 四周升起的光點 */
    if (!r.fin && ++r.motesT >= 9) { r.motesT = 0; const a = Math.random() * 6.283, rr = k * (0.5 + Math.random() * 0.9), px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.42;
      play('fx_foeorb', 'wisp', { x: px, y: py, size: k * (0.18 + q * 0.12), tpf: 4, add: 1, tint: TN, at: u => [px, py - u * k * 0.018, 0] }); }
    /* 遠方力量回流（持續）：每 40 格一團光，從地圖兩側飛向小雪 */
    if (!r.fin && r.o.inflow !== false && G.t % 40 === 0) { const s = Math.random() < 0.5 ? -1 : 1, sx = x + s * k * (4 + Math.random() * 2), sy = y - k * (1 + Math.random() * 1.5), life = 70;
      play('fx_foeorb', 'wisp', { x: sx, y: sy, size: k * 0.26, tpf: 4, loop: 5, add: 1, tint: '160,210,255', at: u => { const t = Math.min(1, u / life), e = t * t * (3 - 2 * t); return [sx + (x - sx) * e, sy + (y - k * 0.7 - sy) * e - Math.sin(t * Math.PI) * k * 0.6, 0]; } }); } }
  /* 撤離的人（裝飾）：從 from 一個一個走到 to 消失，計數顯示在條上 */
  function evacStep(r) { const E = r.o.evac; r.evN = r.evN || 0; r.evL = (r.evL || []).filter(n => G.AMB && G.AMB.list.includes(n));
    if (r.prog < 98 && r.t % (E.every || 110) === 1 && G.AMB) { const u = E.units[r.evI = ((r.evI || 0) + 1) % E.units.length], p0 = snap(E.from[0] + (Math.random() - 0.5) * 40, E.from[1] + (Math.random() - 0.5) * 30, 120);
      G.AMB.add(u, p0[0], p0[1], { name: E.name || '村民', hold: false, noMerge: 1 }).then(n => { if (!n || !R) { if (n) G.AMB.remove(n); return; }
        Object.assign(n, { _evc: 1, _qsKeep: 1, noAct: 1, march: 1, st: 'walk', tx: E.to[0] + (Math.random() - 0.5) * 30, ty: E.to[1] + (Math.random() - 0.5) * 16, spd: 1.6, onArrive: k => { k._gone = 1; } }); r.evL.push(n); }); }
    for (const n of r.evL) { if (!n._gone && Math.hypot(n.x - E.to[0], n.y - E.to[1]) < 40 && n.st !== 'walk') n._gone = 1; if (n._gone) { n._fa = Math.max(0, (n._fa === undefined ? 1 : n._fa) - 0.035); n.x += 0.9 * Math.sign(E.to[0] - E.from[0] || 1); n.st = 'walk'; n.tx = n.x + 40; if (n._fa <= 0) { r.evN++; G.AMB.remove(n); } } } }   /* 走到橋頭後一邊往前走一邊淡出＝過橋 */
  function ritFail() { const r = R; G.UI.banner(r.o.failTitle || '守不住了', '從頭再來一次'); const o = r.o, d = r.done; ritEnd(false); G.STORY.later(120, () => { if (SC.id === o.map) ritual(Object.assign({}, o, { intro: null }), d); }); }
  /* 被守護的小動物（敵人圖當道具畫）：待機、敵人靠近時發抖縮起來、被打到白閃 */
  function drawPet(n) { const u = G.enemyUnit && G.enemyUnit(n.pet.type); if (!u || !u.act) return; const A = G.ANIM, rec = u.act.idle || u.act.walk || Object.values(u.act)[0], r = R;
    const scared = r && r.near > 0, fr = A.frameAt(rec, scared ? G.t * 16.7 * 0.4 : G.t * 16.7), sc = G.HERO_H * (n.pet.k || 0.5) * SC.depth(n.y) / (u.vm || u.refE || 140) * (scared ? 0.94 : 1);
    const jx = scared ? Math.sin(G.t * 1.7) * 1.4 : 0; A.draw(u, fr, n.x + jx, n.y, sc, n.face < 0, 1);
    if (n.flash > 0) { n.flash--; const w = A.white && A.white(u, fr); if (w) { const c = G.ctx; c.save(); c.globalAlpha = n.flash / 14; if (n.face < 0) { c.translate((n.x + jx) * 2, 0); c.scale(-1, 1); } c.drawImage(w, n.x + jx - fr[4] * sc, n.y - fr[5] * sc, fr[2] * sc, fr[3] * sc); c.restore(); } } }
  function ritFinish() { const r = R; r.fin = 1; const [x, y] = r.p, k = HH(y);
    if (r.o.fin === 'free') { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, sx = x, sy = y - k * 0.6; play('b_tsuchigumo', 'tsuchigumo_silk', { x: sx, y: sy, size: k * 0.6, by: 'w', tpf: 3, at: u => [sx + Math.cos(a) * u * k * 0.06, sy + Math.sin(a) * u * k * 0.035, 0] }); }
      play('fx_seal_big', 'shatter', { x, y: y - k * 0.6, size: k * 2.2, by: 'w', tpf: 3, add: 1, tint: '235,235,255' }); if (KF() && KF().use) KF().use('moon', () => { KF().light(x, y, 1.8, 70, 0.9, 0.5); KF().motes(x, y, 0.6, 26, { life: 60 }); });
      SC.shake = 5; G.UI.banner(r.o.doneTitle || '救出來了', '');
      for (const e of r.list) if (alive(e)) G.STORY.later(6 + Math.floor(Math.random() * 20), () => { if (!alive(e)) return; play('x2_core', 'fx_smoke', { x: e.x, y: e.y - HH(e.y) * 0.3, size: HH(e.y) * 1.1, by: 'w', tpf: 3, a: 0.8 }); e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 99; });
      G.STORY.later(60, () => { const d = r.done; SAY(r.o.outro, () => { ritEnd(false); d && d(); }); }); return; }
    if (r.o.fin === 'calm') { play('b_ol_zeus', 'fx_thunder_ring', { x, y: y - k * 0.1, size: k * 2.6, by: 'w', tpf: 3, add: 1, tint: '190,220,255' });
      if (KF() && KF().use) KF().use('moon', () => { KF().light(x, y, 1.6, 70, 0.8, 0.5); KF().motes(x, y, 0.6, 24, { life: 60 }); });
      G.UI.banner(r.o.doneTitle || '守住了', '');
      for (const e of r.list) if (alive(e)) G.STORY.later(6 + Math.floor(Math.random() * 20), () => { if (!alive(e)) return; play('x2_core', 'fx_smoke', { x: e.x, y: e.y - HH(e.y) * 0.3, size: HH(e.y) * 1.1, by: 'w', tpf: 3, a: 0.8 }); e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 99; });
      G.STORY.later(60, () => { const d = r.done; SAY(r.o.outro, () => { ritEnd(false); d && d(); }); }); return; }
    if (r.o.fin === 'bolt') { play('b_ol_zeus', 'fx_sky_bolt', { x, y, size: k * 3.2, by: 'h', anc: 'b', tpf: 2, add: 1 }); G.STORY.later(8, () => { play('b_ol_zeus', 'fx_thunder_ring', { x, y: y - k * 0.1, size: k * 3.4, by: 'w', tpf: 3, add: 1 }); play('fx_common', 'skill_lightning_strike_b', { x, y, size: k * 3.0, by: 'h', anc: 'b', tpf: 2, add: 1 }); });
      if (KF() && KF().use) KF().use('holy', () => { KF().light(x, y, 2.2, 70, 1, 0.6); KF().burst(x, y, 0.6, 1.6); });
      SC.shake = 9; G.UI.banner(r.o.doneTitle || '封住了', r.o.doneSub || '');
      for (const e of r.list) if (alive(e)) { G.STORY.later(10 + Math.floor(Math.random() * 24), () => { if (!alive(e)) return; play('fx_common', 'skill_lightning_strike_a', { x: e.x, y: e.y, size: HH(e.y) * 2.0, by: 'h', anc: 'b', tpf: 2, add: 1 }); e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 0; }); }
      if (r.o.onSeal) try { r.o.onSeal(); } catch (x2) {}
      G.STORY.later(70, () => { const d = r.done; SAY(r.o.outro, () => { ritEnd(false); d && d(); }); }); return; }
    play('fx_common', 'skill_light_pillar_b', { x, y, size: k * 3.6, by: 'h', anc: 'b', tpf: 3, add: 1 });
    play('fx_seal_big', 'shatter', { x, y: y - k * 0.6, size: k * 3.0, by: 'w', tpf: 3, add: 1 });
    if (KF() && KF().use) KF().use('moon', () => { KF().light(x, y, 2.6, 90, 1, 0.6); KF().motes(x, y, 0.8, 40, { life: 70 }); });
    SC.shake = 6; G.UI.banner(r.o.doneTitle || '力量收回了', '');
    for (const e of r.list) if (alive(e)) { G.STORY.later(6 + Math.floor(Math.random() * 20), () => { if (!alive(e)) return; play('fx_common', 'skill_light_glyph_a', { x: e.x, y: e.y - HH(e.y) * 0.5, size: HH(e.y) * 1.1, by: 'h', tpf: 3, add: 1 }); e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 0; }); }
    G.STORY.later(80, () => { const d = r.done; SAY(r.o.outro, () => { ritEnd(false); d && d(); }); }); }
  function ritEnd(abort) { const r = R; if (!r) return; R = null; if (r.evL && G.AMB) r.evL.forEach(n => G.AMB.remove(n)); quiet(false); if (r.o.cam) G.CAMLOOK = null; LURE = null; if (r.gfx) r.gfx.off(); if (r.ofx) r.ofx.off(); G.NPC = G.NPC.filter(n => n !== r.caster); if (r.npcN && G.AMB) G.AMB.remove(r.npcN); const X = G.XUE; if (X && !r.caster.ghost) X.pose = null;
    if (abort) { for (const e of r.list) if (alive(e)) { e.hp = 0; e.st = 'dead'; e.noDrop = 1; } G.UI.toast('離開了陣地，回來要重新開始'); } }

  /* ======================= 二、護送隊 ======================= */
  let C = null;
  function convoy(o, done) {
    if (C) return; pre(['x2_core', 'fx_foeorb', 'fx_c3fox', 'fx_common'].concat((o.members || []).map(m => m.u))); G.ASSET.enemies([].concat(...(o.ambush || []).map(a => a.foes))).catch(() => {});
    const path = (o.path || ['west_arrival', 'center', 'east_arrival']).map(k => Array.isArray(k) ? k : node(k)), dir = Math.sign(path[path.length - 1][0] - path[0][0]) || 1;
    if (o.strikes) pre(['x2_boss', 'b_gd_eqfx']);
    if (o.boat) { pre(['b_kappa', 'b_gd_jorm']); G.ASSET.img('qs_' + o.boat.k, o.boat.src).catch(() => {}); }
    const start = () => { if (SC.id !== o.map) return; const p0 = o.boat ? path[0].slice() : snap(path[0][0], path[0][1]);
      quiet(true); C = { o, done, path, dir, seg: 0, lx: p0[0], ly: p0[1], hp: 100, mem: [], list: [], amb: (o.ambush || []).map(a => Object.assign({ fired: 0 }, a)), hz: 0, hzT: 0, halt: 0, wait: 0, t: 0, out: 0, fin: 0, dustT: 0 };
      const sp0 = shoreOf(C); LURE = { lure: 1, kind: 'conv', x: sp0[0], y: sp0[1], st: 'ok', hp: 1, hpMax: 1, id: 'lure' };
      if (o.boat) { C.boat = { qsimg: 'qs_' + o.boat.k, x: p0[0], y: p0[1], wk: o.boat.wk || 2.6, name: '', deco: 1, hold: true, keep: 1, base: o.boat.base || 0.86, face: dir }; G.NPC.push(C.boat); }
      if (Math.abs(H.x - p0[0]) > 400 || o.boat) { const hp = o.boat ? snap(sp0[0] - dir * 60, sp0[1] + 30) : snap(p0[0] + dir * HH(p0[1]) * 0.9, p0[1] + 40); H.x = hp[0]; H.y = hp[1]; H.face = -dir; }   /* 主角站在隊伍前方（往地圖內側），不會踩到出入口又被送出去 */
      Promise.all((o.members || []).map((m, i) => G.AMB.add(m.u, p0[0] - dir * m.off * HH(p0[1]), p0[1] + (m.dy || 0), { name: m.name, pid: m.pid, noMerge: 1, hold: 1 }).then(n => { if (n) { n.hold = true; n.st = 'idle'; n.pace = 0; n.face = dir; n._cv = m; n.qnew = 1; n.keep = 1; n._evc = 1; n.march = 1; n.noAct = 1; n._qsKeep = 1; } return n; })))
        .then(L => { if (!C) return; C.mem = L.filter(Boolean); C.lead = C.mem.find(n => n._cv.lead) || C.mem[0]; C.gfx = persist('o', drawConv); G.UI.banner(o.title || '護送', o.sub || '跟著隊伍走，別讓他們被打散');
          if (o.lines && o.lines.start && C.lead) bub(C.lead, o.lines.start, 240); }); };
    SAY(o.intro, start); }
  /* 船：敵人／主角都在岸上，所以「隊伍位置」對岸上來說是船正下方的岸邊 */
  function shoreOf(c) { return c.o.boat ? snap(c.lx, c.ly + (c.o.boat.shore || 70), 200) : [c.lx, c.ly]; }
  (function hkN() { if (!G.drawNpc) return setTimeout(hkN, 60); const d0 = G.drawNpc; G.drawNpc = function (n) { if (n && n.qsdraw) { try { n.qsdraw(n); } catch (x) {} return; } if (!n || !n.qsimg) return d0.apply(this, arguments);
    const im = G.IMG[n.qsimg]; if (!im) return; const w = n.wk ? n.wk * HH(n.y) : n.w * SC.depth(n.y), h = w * im.height / im.width, x = n.x + (n.jit || 0), y = n.y + (n.bob || 0); const c = G.ctx; c.save();
    if (n.face < 0) { c.translate(x, 0); c.scale(-1, 1); c.drawImage(im, -w / 2, y - h * n.base, w, h); } else c.drawImage(im, x - w / 2, y - h * n.base, w, h); c.restore(); }; })();
  function boatSpawn(c, a) { const out = [], k = HH(c.ly), n = a.n || 3;
    for (let i = 0; i < n; i++) { const wx = c.lx + (i % 2 ? 1 : -1) * k * (0.9 + Math.random() * 1.8), wy = c.ly + 6 + Math.random() * 14, p = snap(wx, c.ly + (c.o.boat.shore || 70) + 10 + Math.random() * 40, 200);
      G.STORY.later(i * 14, () => { play('b_gd_jorm', 'jor_fx_water_bubbles', { x: wx, y: wy, size: k * 0.9, by: 'w', tpf: 3, a: 0.85 }); });
      G.STORY.later(20 + i * 14, () => { play('b_kappa', 'kappataisho_water_splash', { x: wx, y: wy, size: k * 1.1, by: 'w', anc: 'b', tpf: 3 }); });
      const e = own(() => G.spawnOni(p[0], p[1], 34 + i * 14, lvNow(), a.foes[i % a.foes.length])); if (!e) continue; e._lure = 1; e._qstg = 1; e._seenT = G.t; if (a.elite && i === 0 && G.EV && G.EV.H && G.EV.H.elite) G.EV.H.elite(e, 3); out.push(e); }
    return out; }
  function convStep() { const c = C; if (!c || !c.mem.length) return; if (SC.id !== c.o.map) return convEnd(true);
    if (G.DLG.active()) return; c.t++; c.list = c.list.filter(alive); lureTick(c.list);
    /* 別的系統清掉 NPC 名單（劇情重設、頭目戰收尾）→ 隊員補回來，不會憑空消失 */
    if (c.t % 30 === 0) for (const n of c.mem) { if (G.AMB && !G.AMB.list.includes(n)) G.AMB.list.push(n); if (!G.NPC.includes(n)) G.NPC.push(n); } if (c.boat && !G.NPC.includes(c.boat)) G.NPC.push(c.boat);
    const target = c.path[Math.min(c.seg + 1, c.path.length - 1)], k = HH(c.ly);
    /* 伏擊 */
    const total = Math.abs(c.path[c.path.length - 1][0] - c.path[0][0]) || 1, prog = Math.abs(c.lx - c.path[0][0]) / total;
    for (const a of c.amb) if (!a.fired && prog >= a.at) { a.fired = 1; c.list = c.list.concat(c.o.boat ? boatSpawn(c, a) : spawnRing(a.foes, a.n || 3, c.lx + c.dir * k * 2.2, c.ly, lvNow(), { front: a.side === 'front' ? c.dir : 0, dist: a.dist || 380, elite: a.elite, sfx: a.sfx || c.o.sfx }));
      G.UI.banner(a.title || '有東西擋路！', a.sub || '保護隊伍'); if (a.line && c.lead) bub(c.lead, a.line, 220); if (a.pline) party(a.pline[0], a.pline[1]); if (a.dlg && a.dlg.length) G.DLG.start(a.dlg); }
    const sp = shoreOf(c), threat = c.list.some(e => Math.hypot(e.x - sp[0], (e.y - sp[1]) * 1.4) < k * 4.2), block = threat || c.list.some(e => Math.hypot(e.x - sp[0], (e.y - sp[1]) * 1.4) < k * 9);   /* 伏擊還沒清完：隊伍停下等 */
    const heroFar = Math.hypot(H.x - sp[0], (H.y - sp[1]) * 1.4) > k * 3.4;
    if (heroFar && !threat && !(c.wait > 0)) { c.wait = 420; if (c.o.lines && c.o.lines.wait && c.lead) bub(c.lead, c.o.lines.wait, 200); } if (c.wait > 0) c.wait--;
    /* 落雷（o.strikes）：隊伍前方出預警圈，隊伍停下等雷打完；圈內的主角與敵人都會被打到 */
    if (c.o.strikes && !c.fin) { const S = c.o.strikes; if (c.hz > 0) { if (--c.hz === 0) { const [x, y] = c.hzP, kk = HH(y); if (S.kind === 'fire') { play('fx_common', 'skill_fire_ground_a', { x, y, size: kk * 2.6, by: 'w', anc: 'b', tpf: 3, add: 1 }); play('fx_common', 'skill_fire_ball_b', { x, y: y - kk * 0.6, size: kk * 1.8, by: 'w', tpf: 3, add: 1 }); play('fx_common', 'skill_fire_rim_a', { x, y: y - kk * 0.4, size: kk * 2.0, by: 'w', tpf: 3, add: 1 }); if (KF() && KF().use) KF().use('ember', () => KF().burst(x, y, 0.4, 1.4)); }
          else { play('fx_common', 'skill_lightning_strike_a', { x, y, size: kk * 2.4, by: 'h', anc: 'b', tpf: 2, add: 1 }); play('b_gd_eqfx', 'fx_thunder_hit', { x, y: y - kk * 0.2, size: kk * 1.2, by: 'w', tpf: 2, add: 1 }); } play('x2_core', 'fx_dust', { x, y, size: kk * 1.4, by: 'w', tpf: 3, a: 0.7, layer: 'g' }); SC.shake = Math.max(SC.shake || 0, 5);
          if (Math.hypot(H.x - x, (H.y - y) * 1.5) < kk * 1.0 && G.hurtHero) try { G.hurtHero(Math.round((H.hpMax || 100) * (S.dmg || 0.08)), x); } catch (x2) {}
          for (const e of c.list) if (alive(e) && Math.hypot(e.x - x, (e.y - y) * 1.5) < kk * 0.9 && G.damageOni) try { G.damageOni(e, 1.0, true); } catch (x2) {} } }
      else if (!threat && ++c.hzT >= (S.every || 260)) { c.hzT = 0; const kk = HH(c.ly), p = snap(c.lx + c.dir * kk * (0.8 + Math.random() * 0.6), c.ly + (Math.random() - 0.5) * kk * 0.5); c.hzP = p; c.hz = S.warn || 60;
        play('x2_boss', 'fx_warn_circle', { x: p[0], y: p[1], size: kk * 2.0, by: 'w', sy: 0.45, tpf: 6, loop: Math.ceil((S.warn || 60) / 6), layer: 'g', a: 0.9, tint: S.kind === 'fire' ? '255,150,60' : '255,225,120' });
        if (!c.hzSaid && c.o.lines && c.o.lines.strike && c.lead) { c.hzSaid = 1; bub(c.lead, c.o.lines.strike, 180); } } }
    c.halt = block || heroFar || c.fin || c.hz > 0;
    /* 隊伍受擊 */
    const hit = hitsOn(c.list, c.lx, c.ly, k * 1.5);
    if (hit) { c.hp = Math.max(0, c.hp - 7 * hit); c.flick = 20; const m = c.mem[Math.floor(Math.random() * c.mem.length)];
      if (c.boat) { c.boat.jit = 6; play('b_kappa', 'kappataisho_water_splash', { x: c.lx + (Math.random() - 0.5) * k, y: c.ly + 4, size: k * 0.8, by: 'w', anc: 'b', tpf: 2 }); }
      else if (m) { play('x2_core', 'fx_hit_blunt', { x: m.x, y: m.y - HH(m.y) * 0.5, size: HH(m.y) * 0.7, by: 'h', tpf: 2 }); const HO = c.o.hitOrb || ['fx_foeorb', 'fox']; play(HO[0], HO[1], { x: m.x, y: m.y - HH(m.y) * 0.55, size: HH(m.y) * 0.5, tpf: 2, add: 1 }); }
      if (c.hp < 40 && !c.lowSaid) { c.lowSaid = 1; if (c.o.lines && c.o.lines.low && c.lead) bub(c.lead, c.o.lines.low, 220); } }
    if (c.flick > 0) c.flick--;
    if (c.hp <= 0) return convFail();
    /* 前進 */
    if (!c.halt) { const dx = target[0] - c.lx, dy = target[1] - c.ly, d = Math.hypot(dx, dy), sp = c.o.speed || 0.8;
      if (d < 6) { if (c.seg + 1 < c.path.length - 1) c.seg++; else if (!c.out) { c.out = 1; } }
      else { c.lx += dx / d * Math.min(sp, d); c.ly += dy / d * Math.min(sp, d) * 0.8; } }
    if (c.out && !c.fin) { c.fin = 1; G.STORY.later(30, convFinish); }
    { const s2 = shoreOf(c); LURE.x = s2[0]; LURE.y = s2[1]; }
    if (c.boat) { const k2 = HH(c.ly); G.CAMLOOK = { x: H.x * 0.6 + c.lx * 0.4, y: Math.min(H.y - 40, (c.ly - k2 * 1.1 + H.y) / 2 - 18) }; }
    if (c.boat) { const b = c.boat, bob = Math.sin(G.t * 0.05) * 2.2; b.x = c.lx; b.y = c.ly; b.bob = bob; b.jit = b.jit > 0 ? -b.jit * 0.7 : 0; if (Math.abs(b.jit) < 0.5) b.jit = 0;
      for (const n of c.mem) { const m = n._cv; n.x = c.lx + c.dir * m.off * k + b.jit; n.y = c.ly - 3 + bob; n.hold = true; n.st = 'idle'; n.tx = undefined; n.face = m.face ? m.face * c.dir : c.dir; }
      /* 船尾水波 */
      if (!c.halt && ++c.dustT >= 26) { c.dustT = 0; play('b_kappa', 'kappataisho_water_splash', { x: c.lx - c.dir * k * 1.1, y: c.ly + 6, size: k * 0.45, by: 'w', anc: 'b', tpf: 3, a: 0.55 }); }
      return; }
    /* 隊員就位：照隊形站在帶頭位置後面；遇襲縮攏 */
    for (const n of c.mem) { const m = n._cv, tight = threat ? 0.55 : 1, tx = c.lx - c.dir * m.off * k * tight, ty = c.ly + (m.dy || 0) * tight, d = Math.hypot(tx - n.x, ty - n.y);
      if (d > 3) { n.hold = false; n.st = 'walk'; n.tx = tx; n.ty = ty; n.spd = Math.min(3.2, (c.o.speed || 0.8) * (d > 40 ? 2.2 : 1.15)); }
      else { n.hold = true; n.st = 'idle'; n.tx = undefined; }
      n.face = threat ? (Math.sign((c.list[0] ? c.list[0].x : n.x + c.dir) - n.x) || c.dir) : c.dir; }
    if (!c.halt && ++c.dustT >= 36) { c.dustT = 0; for (const n of c.mem) if (Math.random() < 0.5) play('x2_core', 'fx_dust', { x: n.x, y: n.y, size: HH(n.y) * 0.5, by: 'w', tpf: 3, a: 0.4, layer: 'g' }); } }
  function drawConv(cx) { const c = C; if (!c) return; const u = G.ANIM.get('fx_c3fox'); if (!u) return; const r = u.act.lantern;
    const L = c.mem.filter(n => /lantern|bride/.test(n.u || '') || (n._cv && n._cv.lamp));
    cx.globalCompositeOperation = 'lighter';
    L.forEach((n, i) => { const k = HH(n.y), fl = c.flick > 0 ? 0.35 + 0.65 * ((G.t >> 1) % 2) : 1, x = n.x + (n.face || 1) * k * 0.28 + Math.sin(G.t * 0.03 + i * 2) * k * 0.06, y = n.y - k * (1.12 + 0.1 * (i % 2)) + Math.sin(G.t * 0.05 + i) * 3;
      G.ANIM.draw(u, G.ANIM.frameAt(r, performance.now() + i * 300), x, y, 0.28 * k / 99, false, 0.9 * fl); }); }
  function convFail() { const c = C; G.UI.banner(c.o.failTitle || '隊伍被打散了', '從這一段的起點重新護送'); for (const e of c.list) if (alive(e)) { e.hp = 0; e.st = 'dead'; e.noDrop = 1; }
    const o = c.o, d = c.done; convEnd(false); G.STORY.later(120, () => { if (SC.id === o.map) convoy(Object.assign({}, o, { intro: null }), d); }); }
  function convFinish() { const c = C; if (!c) return; const ex = c.path[c.path.length - 1];
    for (const e of c.list) if (alive(e)) G.STORY.later(4 + Math.floor(Math.random() * 24), () => { if (!alive(e)) return; play(c.boat ? 'b_kappa' : 'x2_core', c.boat ? 'kappataisho_water_splash' : 'fx_smoke', { x: e.x, y: e.y - (c.boat ? 0 : HH(e.y) * 0.3), size: HH(e.y) * 1.1, by: 'w', anc: c.boat ? 'b' : undefined, tpf: 3, a: 0.8 }); e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 99; });
    if (c.boat) { const k = HH(c.ly), f = c.o.boat.fin;
      [-1, 0, 1].forEach((d, i) => G.STORY.later(i * 9, () => { const x = c.lx + d * k * 0.95; play('fx_common', 'skill_water_column_a', { x, y: c.ly + 10, size: k * (2.6 - Math.abs(d) * 0.5), by: 'h', anc: 'b', tpf: 3, add: 1 });
        play('b_kappa', 'kappataisho_water_splash', { x, y: c.ly + 8, size: k * 1.6, by: 'w', anc: 'b', tpf: 3 }); }));
      G.STORY.later(22, () => { play('fx_common', 'skill_water_break_a', { x: c.lx, y: c.ly - k * 0.1, size: k * 2.8, by: 'w', tpf: 3, add: 1 }); play('fx_seal_big', 'mend', { x: c.lx, y: c.ly - k * 0.3, size: k * 3.0, by: 'w', tpf: 3, add: 1 }); SC.shake = 4; });
      if (KF() && KF().use) KF().use(f || 'moon', () => { KF().light(c.lx, c.ly, 2.0, 70, 1, 0.5); KF().motes(c.lx, c.ly, 0.7, 28, { life: 60 }); });
      G.UI.toast(c.o.doneToast || '隊伍平安通過'); if (c.o.lines && c.o.lines.end && c.lead) bub(c.lead, c.o.lines.end, 220);
      G.STORY.later(150, () => { const d = c.done; SAY(c.o.outro, () => { convEnd(false); d && d(); }); }); return; }
    if (c.o.stay) { for (const n of c.mem) { n.hold = true; n.st = 'idle'; n.tx = undefined; n.march = 0; n.noAct = 0; n.face = c.o.stayFace || c.dir; }
      if (c.o.lines && c.o.lines.end && c.lead) bub(c.lead, c.o.lines.end, 200);
      G.STORY.later(40, () => { const d = c.done, L = c.mem; convEnd(false, true); d && d(L); }); return; }
    for (const n of c.mem) { n.hold = false; n.st = 'walk'; n.tx = ex[0] + c.dir * 260; n.ty = ex[1]; n.spd = 1.1; }
    G.UI.toast(c.o.doneToast || '隊伍平安通過'); if (c.o.lines && c.o.lines.end && c.lead) bub(c.lead, c.o.lines.end, 220);
    G.STORY.later(150, () => { const d = c.done; SAY(c.o.outro, () => { convEnd(false); d && d(); }); }); }
  function convEnd(abort, keep) { const c = C; if (!c) return; C = null; quiet(false); G.CAMLOOK = null; LURE = null; if (c.gfx) c.gfx.off(); G.NPC = G.NPC.filter(n => (keep || !c.mem.includes(n)) && n !== c.boat); if (G.AMB && !keep) G.AMB.list = G.AMB.list.filter(n => !c.mem.includes(n));
    if (abort) { for (const e of c.list) if (alive(e)) { e.hp = 0; e.st = 'dead'; e.noDrop = 1; } G.UI.toast('離開了隊伍，回來要從這一段的起點重新護送'); } }

  /* ======================= 三、追逐 ======================= */
  /* G.QSTAGE.chase(o, done)：帶著東西逃跑的敵人（o.runners）往出口跑，身邊有護衛（o.escort）攔路；
   * 被主角打到的逃兵會回頭跟主角打 5 秒，之後又繼續跑；跑到出口＝逃掉一個，從起點重新冒出來（拖時間，不算失敗）；全部抓到＝完成。 */
  let K = null;
  function chase(o, done) { if (K) return; pre(['x2_core', 'x2_boss', 'fx_foeorb', 'fx_common']); const ld = G.ASSET.enemies([].concat(o.runners.foes, (o.escort && o.escort.foes) || [])).catch(() => {});
    SAY(o.intro, () => ld.then(() => { if (SC.id !== o.map) return; const ex = snap(...(Array.isArray(o.exit) ? o.exit : node(o.exit || 'east_arrival')), 260), dir = Math.sign(ex[0] - H.x) || 1, k = HH(H.y);
      quiet(true); K = { o, done, ex, dir, list: [], run: [], got: 0, need: o.runners.n, esc: 0, t: 0, fin: 0, trailT: 0, from: o.from ? snap(o.from[0], o.from[1], 240) : [H.x + dir * k * 2.4, H.y] };
      K.target = { lure: 1, kind: 'flee', x: ex[0], y: ex[1], st: 'ok', hp: 1, hpMax: 1, id: 'flee' };
      for (let i = 0; i < o.runners.n; i++) spawnRunner(i * 26);
      if (o.escort) K.list = K.list.concat(spawnRing(o.escort.foes, o.escort.n, K.from[0], K.from[1], lvNow(), { front: dir, dist: k * 0.8, sfx: o.sfx }));
      K.gfx = persist('g', drawChaseG); K.ofx = persist('o', drawChaseO);
      G.UI.banner(o.title || '追上去！', o.sub || '別讓他們跑到出口'); if (o.lines && o.lines.start) party(o.lines.start[0], o.lines.start[1]); })); }   /* 等敵人圖載完才生（沒載完 spawnOni 會換成預設的赤鬼） */
  function spawnRunner(delay) { const c = K, k = HH(c.from[1]), p = snap(c.from[0] + c.dir * Math.random() * k, c.from[1] + (Math.random() - 0.5) * k * 0.6, 220);
    const e = own(() => G.spawnOni(p[0], p[1], delay || 0, lvNow(), c.o.runners.foes[Math.floor(Math.random() * c.o.runners.foes.length)])); if (!e) return;
    e._qstg = 1; e._flee = c.target; e._runner = 1; e._seenT = G.t; c.run.push(e); if (c.list.indexOf(e) < 0) c.list.push(e); }
  function chaseStep() { const c = K; if (!c) return; if (SC.id !== c.o.map) return chaseEnd(true); if (G.DLG.active() || c.fin) return; c.t++;
    c.list = c.list.filter(alive); lureTick(c.list); const k = HH(c.ex[1]);
    for (const e of c.run.slice()) { if (!alive(e)) { c.run = c.run.filter(x => x !== e); c.got++; caught(e); continue; }
      /* 逃跑自己推（不靠各類怪的 AI：幽靈類會保持距離、城鎮圖的出口防護會擋住）；被打到的 5 秒內不推＝回頭纏鬥 */
      if (!(e._aggT > 0) && !(e.delay > 0) && !(e.stun > 0) && (e.st === 'walk' || e.st === 'idle')) { const dx = c.ex[0] - e.x, dy = c.ex[1] - e.y, d = Math.hypot(dx, dy), v = (c.o.runSpd || 0.5) * SC.depth(e.y);
        if (d > 1) { const nx = e.x + dx / d * v, ny = e.y + dy / d * v * 0.8; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } else if (SC.walkable(nx, e.y)) e.x = nx; e.face = Math.sign(dx) || e.face; e.st = 'walk'; } }
      if (Math.hypot(e.x - c.ex[0], (e.y - c.ex[1]) * 1.4) < k * 1.5) {   /* 走到出口（逃跑由演出自己推進，所以一定走得到） */ c.run = c.run.filter(x => x !== e); c.esc++; play('x2_core', 'fx_smoke', { x: e.x, y: e.y - HH(e.y) * 0.3, size: HH(e.y) * 1.3, by: 'w', tpf: 3, a: 0.8 }); e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 99;
        G.UI.banner(c.o.escTitle || '跑掉一個！', '又從後面冒出來了'); if (c.o.lines && c.o.lines.esc) party(c.o.lines.esc[0], c.o.lines.esc[1]); G.STORY.later(60, () => { if (K === c) spawnRunner(0); }); } }
    if (c.got >= c.need && !c.fin) { c.fin = 1; G.STORY.later(40, chaseFinish); } }
  function caught(e) { const x = e.x, y = e.y, k = HH(y);
    if (K.o.purify) { play('fx_common', 'skill_light_pillar_a', { x, y, size: k * 2.2, by: 'h', anc: 'b', tpf: 3, add: 1 }); play('fx_seal_big', 'mend', { x, y: y - k * 0.5, size: k * 1.4, by: 'w', tpf: 3, add: 1 });
      for (let i = 0; i < 3; i++) { const px = x + (i - 1) * k * 0.2, py = y - k * 0.6; play('fx_foeorb', 'wisp', { x: px, y: py, size: k * 0.3, tpf: 4, loop: 6, add: 1, tint: '210,235,255', delay: i * 6, at: u => [px + Math.sin(u * 0.1 + i) * k * 0.15, py - u * k * 0.02, 0] }); }
      if (KF() && KF().use) KF().use('moon', () => { KF().light(x, y, 1.2, 50, 0.8, 0.4); KF().motes(x, y, 0.5, 14, { life: 50 }); });
      G.UI.toast((K.o.gotText || '淨化了一個') + '　' + Math.min(K.need, K.got) + '／' + K.need); return; }
    play('fx_common', 'skill_dark_core_a', { x, y: y - k * 0.5, size: k * 1.2, by: 'w', tpf: 2, add: 1 }); play('fx_foeorb', K.o.orb || 'dark', { x, y: y - k * 0.9, size: k * 0.7, tpf: 2, add: 1 });
    if (KF() && KF().use) KF().use(K.o.pal || 'ember', () => { KF().burst(x, y, 0.5, 1.2); KF().light(x, y, 1.0, 40, 0.7, 0.4); });
    G.UI.toast((K.o.gotText || '抓到一個') + '　' + Math.min(K.need, K.got) + '／' + K.need); }
  /* 出口：紅色警示圈；逃兵：頭上一團黑火（帶走的東西），沿路留下黑色火星 */
  function drawChaseG(c) { const k = K; if (!k) return; const [x, y] = k.ex, kk = HH(y); c.globalCompositeOperation = 'lighter';
    frm('x2_boss', 'fx_warn_circle', Math.floor(G.t / 5) % 4, x, y, { size: kk * 1.8, by: 'w', sy: 0.42, a: 0.45 + 0.25 * Math.sin(G.t * 0.12), tint: '255,90,70' }); }
  function drawChaseO(c) { const k = K; if (!k) return; c.globalCompositeOperation = 'lighter';
    for (const e of k.run) { if (!alive(e)) continue; const kk = HH(e.y); frm('fx_foeorb', k.o.orb || 'dark', Math.floor(G.t / 4) % 4, e.x + (e.face || 1) * kk * 0.25, e.y - kk * 1.05 + Math.sin(G.t * 0.15) * 3, { size: kk * 0.42, a: 0.95, tint: k.o.orbTint });
      if (G.t % 10 === 0) { const px = e.x, py = e.y - kk * 1.0; play('fx_foeorb', k.o.orb || 'dark', { x: px, y: py, size: kk * 0.18, tpf: 4, a: 0.6, add: 1, tint: k.o.orbTint, at: u => [px, py + u * 0.5, 0] }); } } }
  function chaseFinish() { const c = K; if (!c) return; for (const e of c.list) if (alive(e)) G.STORY.later(4 + Math.floor(Math.random() * 20), () => { if (!alive(e)) return; play('x2_core', 'fx_smoke', { x: e.x, y: e.y - HH(e.y) * 0.3, size: HH(e.y) * 1.1, by: 'w', tpf: 3, a: 0.8 }); e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 99; });
    G.UI.banner(c.o.doneTitle || '全部抓到了', ''); G.STORY.later(60, () => { const d = c.done; SAY(c.o.outro, () => { chaseEnd(false); d && d(); }); }); }
  function chaseEnd(abort) { const c = K; if (!c) return; K = null; quiet(false); if (c.gfx) c.gfx.off(); if (c.ofx) c.ofx.off(); if (abort) G.UI.toast('離開了，回來要重新追'); }

  /* ---------- 每格、畫面條 ---------- */
  (function hk() { if (!G.STORY || !G.STORY.step || !G.UI || !G.UI.draw) return setTimeout(hk, 60); const st0 = G.STORY.step.bind(G.STORY);
    G.STORY.step = function () { st0(); try { ritStep(); convStep(); chaseStep(); } catch (x) { console.warn('qstage', x); } };
    const ud0 = G.UI.draw; G.UI.draw = function () { ud0.apply(this, arguments); try { bars(); } catch (x) {} }; })();
  function bar(label, v, col, marks) { if (G.mode !== 'play' || G.DLG.active()) return; const fs = G.FS(), w = Math.min(340, G.LW * 0.36), h = 8 * fs, x = (G.LW - w) / 2, y = 68 + G.SAFE.t;
    const c = ctx; c.save(); c.fillStyle = 'rgba(14,9,12,.78)'; G.rr(x - 12, y - 22 * fs, w + 24, h + 32 * fs, 10); c.fill(); c.strokeStyle = 'rgba(227,194,122,.45)'; c.lineWidth = 1; G.rr(x - 12, y - 22 * fs, w + 24, h + 32 * fs, 10); c.stroke();
    G.txt(label, x, y - 10 * fs, 12, '#f3e6c4', 'left', G.FONT_S, 900); G.txt(Math.floor(v) + '%', x + w, y - 10 * fs, 12, col, 'right', G.FONT_S, 900);
    c.fillStyle = 'rgba(255,255,255,.08)'; G.rr(x, y, w, h, h / 2); c.fill(); const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, col); g.addColorStop(1, '#fff6d8');
    c.fillStyle = g; G.rr(x, y, Math.max(h, w * v / 100), h, h / 2); c.fill(); if (marks) { c.fillStyle = 'rgba(14,9,12,.7)'; for (const m of marks) c.fillRect(x + w * m / 100 - 1, y, 2, h); } c.restore(); }
  function bars() { if (R && !R.fin && R.o.wave) bar((R.o.barLabel || '安危') + '　剩下 ' + R.list.filter(alive).length + ' 隻', R.o.guard ? R.hp : R.prog, R.o.guard && R.hp < 40 ? '#f07a5a' : '#9fd8ff');
    else if (R && !R.fin && R.o.guard) bar((typeof R.o.barLabel === 'function' ? R.o.barLabel(R) : R.o.barLabel || '安危') + '　還要 ' + Math.max(0, Math.ceil((100 - R.prog) / R.rate / 60)) + ' 秒', R.hp, R.hp < 40 ? '#f07a5a' : '#9fd8ff');
    if (K && !K.fin) bar((K.o.barLabel || '抓到') + '　' + K.got + '／' + K.need + (K.esc ? '　跑掉 ' + K.esc + ' 次' : ''), K.got / K.need * 100, '#f0a060');
    if (R && !R.fin && (R.o.guard || R.o.wave)) {} else if (R && !R.fin) bar(R.o.barLabel || '寶珠之力', R.prog, R.hitFx > 0 ? '#c890ff' : '#9fd8ff', R.o.marks || [25, 50, 75]); if (C) bar(C.o.barLabel || '隊伍安危', C.hp, C.hp < 40 ? '#f07a5a' : '#e3c27a'); }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { if (R && id !== R.o.map) ritEnd(true); if (C && id !== C.o.map) convEnd(true); if (K && id !== K.o.map) chaseEnd(true); return en0.apply(this, arguments); };

  G.QSTAGE = { ritual, convoy, chase, get R() { return R; }, get C() { return C; }, get K() { return K; } };
})();
