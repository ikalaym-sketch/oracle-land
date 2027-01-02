/* ==========================================================================
 * 神諭之地 — 356_qstage.js
 * 版本    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.892.0  (2027-01-02)　障礙物（大石、倒樹）放到 86 張地圖，怪掉的東西、要調查的東西不會被擋住；奧丁大廳、奧林匹斯神殿各 12 位士兵，站崗的擋得住人；奧丁坐上王座、宙斯坐著不再跳動；六位新居民（忒亞、卡利俄佩、蘭之助、阿濱、杜若、荷娘）；第一章赤鬼先打完才輪到其他任務；夥伴不再打空氣；看板任務的地圖分散
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 舊版    : r3.886.0  (2027-01-01)　四種結局與終章結局改成到各地實際演出、夥伴信物八件與晚上的小劇情、介面省電、第一章光柱拿掉、白丸休息一定在神社
 * 說明    : 任務現場戲共用工具
 * ========================================================================== */

/* ■ 356_qstage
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
 *           四、任務現場 G.QSTAGE.scene(o, S => …)（r3.843.0）：一張圖裡的一段戲——擺東西、站人、調查點、帶著走、選擇、開打；說明在程式段開頭。
 * 依賴    : 53_quest（fn 步驟 run(q, done)）、20_npc（AMB.add／bubble）、68_xue（小雪圖、X.act）、88_rune（G.AFX）、111_katana_fx（G.KF）、49_party、139_foeai。
 * 素材    : x2_core（fx_sigil_shrine／fx_pillar／fx_dust／fx_smoke／fx_hit_blunt）、fx_common（skill_light_pillar_a／b、skill_light_glyph_a）、
 *           x2_ling（fx_magatama）、x2_st（aura_b／aura_f）、fx_seal_big（mend／shatter）、fx_foeorb（wisp／fox／dark）、fx_c3fox（lantern）。
 */
G.MOD(3220, '356_qstage', (function () {
  'use strict';
  const SC = G.SC, H = G.H; if (!SC) return;
  const HH = G.FN.hhAt, AF = () => G.AFX, KF = () => G.KF;
  const node = k => { const n = SC.def && SC.def.nodes; return (n && n[k]) || [SC.def ? SC.def.w / 2 : 800, 600]; };
  const snap = (x, y, r) => (SC.snap && SC.snap(x, y, 'walk', r || 140)) || [x, y];
  const alive = G.FN.alive;
  const play = (u, c, o) => { const A = AF(); return A ? A.play(u, c, Object.assign({ fb: () => {} }, o)) : false; };
  const frm = (u, c, i, x, y, o) => { const A = AF(); return A ? A.fr(u, c, i, x, y, o) : false; };
  const pre = L => { for (const k of L) if (G.ANIM && !G.ANIM.get(k)) G.ANIM.load(k).catch(() => {}); };
  const SAY = (L, cb) => { const v = typeof L === 'function' ? L() : (L || []); if (v.length) G.DLG.start(v, cb); else cb && cb(); };
  const bub = (n, t, life) => { if (n && n.pet && !n.un) return G.UI.toast(t);   /* r3.847.0：妖怪圖（pet）沒有人物資料，泡泡會畫錯 → 改成提示 */
    try { if (n && G.AMB && G.AMB.bubble) { G.AMB.bubs = (G.AMB.bubs || []).filter(b => b.n !== n); G.AMB.bubble(n, t, life || 200); } } catch (x) {} };
  const inParty = id => !!(id && G.PARTY && G.PARTY.list && G.PARTY.list.some(m => m.id === id && m.st !== 'down'));
  const party = (id, t) => { const B = G.BANTER; if (B && B.say && G.PARTY && G.PARTY.list && G.PARTY.list.some(m => m.id === id && m.st !== 'down')) B.say(id, t, true); };
  /* 持續特效：活到 off() 為止 */
  function persist(layer, draw) { const h = { dead: 0 }; const mk = () => { if (!G.VX || !G.VX.custom) return; G.VX.custom((o, c) => { if (h.dead) return; c.save(); try { draw(c); } catch (x) {} c.restore(); }, 60 * 60 * 20, layer, { keep: 1 }); }; mk(); h.off = () => { h.dead = 1; }; return h; }

  /* ---------- 敵人鎖定 ---------- */
  let LURE = null;   // { lure:1, x, y, st, kind:'rit'|'conv' }
  G.QLURE = e => (e && e._flee && !(e._aggT > 0) && alive(e) ? e._flee : LURE && e && e._lure && !(e._aggT > 0) && alive(e) ? LURE : (G.LURE2 && e && G.LURE2(e)) || (e && e.cmp && G.CAMP && G.CAMP.lure ? G.CAMP.lure(e) : null) || null);   /* r3.801.0：LURE2＝終章守結界（363）：敵人去打盟友或結界 */   /* _flee：追逐戰裡逃跑的敵人，目標是出口 */
  function lureTick(list) { for (const e of list) { if (!alive(e)) continue; if (e.flash > 0 && e._hpSeen !== undefined && e.hp < e._hpSeen) e._aggT = 300; e._hpSeen = e.hp; if (e._aggT > 0) { e._aggT--; if (e.tgO === LURE || (e._flee && e.tgO === e._flee)) { e.tgO = null; e.tgT = 0; } } } }
  /* 敵人「打到」施法者／隊伍：出手那一下（atkHit 變 true）且在攻擊距離內 */
  /* 敵人打到施法者／隊伍：敵人出手時目標是 LURE → 49 PY.hurt 把次數記在 LURE.hits（近戰、招式、飛彈都算） */
  function hitsOn() { const n = (LURE && LURE.hits) || 0; if (LURE) LURE.hits = 0; return n; }
  let ZN = 0;   /* r3.847.0：ritual 的 zones＝固定幾個方向輪流來 */
  function spawnRing(types, n, cx, cy, lv, opt) { const out = []; opt = opt || {};
    for (let i = 0; i < n; i++) { let p = null; if (opt.at) { const z = opt.at[(ZN++) % opt.at.length]; p = snap(z[0] + (Math.random() - 0.5) * 90, z[1] + (Math.random() - 0.5) * 50, 200); } for (let k = 0; k < 20 && !p; k++) { const side = opt.front ? opt.front : (i % 2 ? 1 : -1), a = (opt.front ? 0 : 0) + (Math.random() - 0.5) * 0.9, d = (opt.dist || 420) + Math.random() * 160;
        const x = cx + side * Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.45; if (SC.walkable(x, y)) { p = [x, y]; break; } }
      if (!p) { const sd = opt.front ? opt.front : (i % 2 ? 1 : -1), q = SC.snap && SC.snap(cx + sd * (opt.dist || 420) * (0.6 + Math.random() * 0.5), cy, 'walk', 320); if (q && Math.hypot(q[0] - H.x, q[1] - H.y) > 120) p = q; }   /* 窄路圖：隨機點都落在路外時，往路上吸 */
      if (!p) { const sd = i % 2 ? 1 : -1, q = SC.snap && (SC.snap(cx + sd * 190, cy + ((i % 3) - 1) * 34, 'walk', 420) || SC.snap(cx - sd * 190, cy, 'walk', 420)); if (q) p = q; }   /* 數量說好幾隻就要有幾隻：真的沒地方放，就放在附近走得到的地方 */
      if (!p) continue; if (opt.sfx) play(opt.sfx[0], opt.sfx[1], { x: p[0], y: p[1] - HH(p[1]) * 0.45, size: HH(p[1]) * (opt.sfx[3] || 1.0), by: 'w', tpf: 3, add: 1, tint: opt.sfx[2] });
      play('x2_core', 'fx_smoke', { x: p[0], y: p[1] - HH(p[1]) * 0.3, size: HH(p[1]) * 1.3, by: 'w', tpf: 3, a: 0.75, tint: opt.sfx && opt.sfx[2] });
      const e = own(() => G.spawnOni(p[0], p[1], 12 + i * 10, lv, types[i % types.length])); if (!e) continue; e._lure = 1; e._qstg = 1; e._seenT = G.t; if (opt.hp) e.hp = e.hpMax = Math.round(e.hpMax * opt.hp); if (opt.elite && i === 0 && G.EV && G.EV.H && G.EV.H.elite) G.EV.H.elite(e, 3); out.push(e); }
    return out; }
  /* 演出期間清場：地圖原本的野怪退開（煙），暫停補怪；結束後恢復 */
  function quiet(on) { if (on) { for (const e of G.E) if (alive(e) && !e._qstg && !e.ally && !e.train && !e.boss) { play('x2_core', 'fx_smoke', { x: e.x, y: e.y - HH(e.y) * 0.3, size: HH(e.y) * 1.2, by: 'w', tpf: 3, a: 0.7 }); e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 99; }
      G.E = G.E.filter(e => e._qstg || e.ally || e.train || alive(e)); SC.auto = false; }
    else { for (const e of G.E) if (alive(e) && e._qstg) { play('x2_core', 'fx_smoke', { x: e.x, y: e.y - HH(e.y) * 0.3, size: HH(e.y) * 1.1, by: 'w', tpf: 3, a: 0.7 }); e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 99; }
      SC.auto = !!(SC.def && SC.def.spawn && !SC.def.safe && G.STORY.autoSpawnOk(SC.id)); SC.respawnT = 0; } }
  /* 演出中冒出來的敵人（史萊姆分裂、召喚）也算這場的：一樣衝施法者／隊伍、收尾一起消散 */
  let OWN = 0; const own = f => { OWN++; try { return f(); } finally { OWN--; } };   /* 自己生的怪不重複收進名單 */
  (function hkS() { if (!G.spawnOni) return G.WAIT(hkS, 60); const s0 = G.spawnOni; G.spawnOni = function () { const e = s0.apply(this, arguments); const st = R || C || K;
    if (e && st && !e._qstg && !OWN && SC.id === st.o.map) { e._lure = 1; e._qstg = 1; e._seenT = G.t; st.list.push(e); } return e; }; })();
  const lvNow = () => Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 1);

  /* ======================= 一、施法守點 ======================= */
  let R = null;
  function ritual(o, done) {
    const shr = o.map === 'hub_shrine' && o.guard && G.HEART && G.HEART.shrineGuard; if (shr && !o._sg) o = Object.assign(G.HEART.shrineGuard(o), { _sg: 1 });   /* r3.885.0：神社守城戰——留守的夥伴一起打、敵人變多（163_stay） */
    if (R) return; pre(['x2_core', 'x2_ling', 'x2_st', 'fx_seal_big', 'fx_foeorb', 'fx_common', 'n_xue'].concat(o.wrap ? ['b_tsuchigumo'] : []).concat(o.bolts ? ['x2_boss', 'b_ol_zeus', 'b_gd_eqfx'] : [])); const ldE = G.ASSET.enemies([].concat(o.foes || [], (o.wave && o.wave.foes) || [])).catch(() => {}); let ready = 0; ldE.then(() => { ready = 1; if (R && R.o === o) R.ready = 1; });
    SAY(o.intro, () => {
      if (SC.id !== o.map) return;
      const c = o.p ? o.p : o.at ? node(o.at) : node('center'), p = o.p ? o.p.slice() : snap(c[0], c[1] - 40), X = G.XUE;
      /* o.caster === false：沒有施法者（守住地上的符／物件本身） */
      const caster = o.body ? o.body : o.prop ? { x: p[0], y: p[1], ghost: 1, qsimg: 'qs_' + o.prop.k, wk: o.prop.wk || 2.4, base: o.prop.base || 0.9, face: o.prop.face || 1, name: '', deco: 1 } : o.npc ? { x: p[0], y: p[1], ghost: 1 } : o.pet ? { x: p[0], y: p[1], ghost: 1, pet: o.pet, name: '', deco: 1, qsdraw: drawPet, face: 1 } : o.caster === false ? { x: p[0], y: p[1], ghost: 1 } : { npc: 'xue', xe: 1, name: o.name || '小雪', pid: o.pid || 'xue', x: p[0], y: p[1], face: 1, walking: false, keep: 1, xf: 1, r: 0.96, un: { refH: 100 } };   /* r＋un.refH：讓 20_npc 的對話泡泡算得出頭頂位置 */
      if (o.body) Object.assign(o.body, { hold: true, st: 'idle', pace: 0, noAct: 1 });   /* r3.843.0：body＝現場已經站著的人（守完還在） */
      caster._evc = 1; caster._qsKeep = 1; quiet(true); if (o.prop) { G.ASSET.img('qs_' + o.prop.k, o.prop.src).catch(() => {}); G.NPC.push(caster); } if (caster.pet) { G.NPC.push(caster); G.ASSET.enemies([caster.pet.type]).catch(() => {}); } if (!caster.ghost && !o.body) { G.NPC.push(caster); if (X && X.act) X.act(o.pose || 'gate_hold', 3600); }
      if (!o.keepHero) { const hp = snap(p[0] - 120, p[1] + 50); H.x = hp[0]; H.y = hp[1]; H.face = 1; }
      LURE = { lure: 1, kind: 'rit', x: p[0], y: p[1], st: 'ok', hp: 1, hpMax: 1, id: 'lure' };
      R = { o, done, caster, p, hp: 100, ready, prog: 0, t: 0, rate: 100 / ((o.dur || 70) * 60), ms: {}, list: [], spT: 90, hitFx: 0, fin: 0, motesT: 0 };
      R.gfx = persist('g', drawRitG); R.ofx = persist('o', drawRitO); if (shr) G.HEART.guardOn();
      if (o.npc && G.AMB) { pre(['b_tsuchigumo']); G.AMB.add(o.npc.u, p[0], p[1], { name: o.npc.name, pid: o.npc.pid, hold: true, noMerge: 1 }).then(n => { if (!n) return; if (!R || R.o !== o) { G.AMB.remove(n); return; }
        Object.assign(n, { hold: true, st: 'idle', pace: 0, keep: 1, _evc: 1, _qsKeep: 1, noAct: 1, face: o.npc.face || -1 }); R.caster = n; R.npcN = n; }); }
      G.UI.banner(o.title || '收回寶珠之力', o.sub === undefined ? '別讓敵人靠近小雪' : o.sub);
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
    const MX = r.o.maxN || 5; if (!r.o.wave && r.ready && --r.spT <= 0 && r.prog < 96) { const n = r.list.length < MX ? Math.min(MX - r.list.length, r.prog < 40 ? 2 : 3) : 0; if (n) r.list = r.list.concat(spawnRing(r.o.foes, n, r.p[0], r.p[1], lvNow(), { elite: (r.o.elite !== false && r.prog > 45 && !r.el && (r.el = 1)) || (r.o.el2 && r.prog > 74 && !r.elx && (r.elx = 1)), sfx: r.o.sfx, dist: r.o.dist, front: r.o.side, at: r.o.zones, hp: r.o.foeHp })); r.spT = r.o.every || (r.prog < 50 ? 540 : 440); }
    if (r.o.bolts && r.t % (r.o.bolts > 1 ? r.o.bolts : 150) === 0) bolt(r);
    if (r.o.evac) evacStep(r);
    if (r.o.cam) { const k = HH(r.p[1]); G.CAMLOOK = { x: H.x * 0.55 + r.p[0] * 0.45, y: Math.min(H.y - 40, (r.p[1] - k * r.o.cam + H.y) / 2) }; }
    /* 進度：有敵人貼近時變慢，被打中扣進度 */
    const near = r.list.filter(e => Math.hypot(e.x - r.p[0], (e.y - r.p[1]) * 1.5) < HH(r.p[1]) * 1.1).length;
    const chOk = !r.o.channel || Math.hypot(H.x - r.p[0], (H.y - r.p[1]) * 1.4) < HH(r.p[1]) * 2.3;
    if (r.o.channel && !chOk && !(r.chT > 0)) { r.chT = 420; G.UI.toast(r.o.lines && r.o.lines.far || '靠近一點才能動手'); } if (r.chT > 0) r.chT--;
    if (chOk && !r.o.wave) r.prog = Math.min(100, r.prog + r.rate * (near && !r.o.guard ? Math.max(r.o.channel ? 0.65 : 0.35, 0.8 - near * 0.15) : 1)); r.near = near;
    npcFight(r);
    const hit = hitsOn(r.list, r.p[0], r.p[1], HH(r.p[1]) * 1.25);
    if (hit && r.o.guard) { r.hp = Math.max(0, r.hp - (r.o.hitDmg || 6) * hit); r.hitFx = 18; r.caster.flash = 10; const k = HH(r.p[1]); play('x2_core', 'fx_hit_blunt', { x: r.p[0], y: r.p[1] - k * 0.25, size: k * 0.6, by: 'h', tpf: 2 });
      if (!(r.cry > 0)) { r.cry = 300; say(r, (r.o.lines && r.o.lines.hit) || '……！', 140); } if (r.hp <= 0) return ritFail(); }
    else if (hit) { if (chOk) r.prog = Math.max(r.lock || 0, r.prog - (r.o.channel ? 0.35 : 1.2) * hit);   /* channel＝自己動手拔的那種：站著就會往前，不會被打到一直倒退 */ r.hitFx = 18; const k = HH(r.p[1]);
      play('fx_common', 'skill_dark_strike_a', { x: r.p[0] + (Math.random() - 0.5) * k * 0.3, y: r.p[1] - k * 0.55, size: k * 0.9, by: 'h', tpf: 2, add: 1 });
      KF() && KF().use && KF().use('moon', () => KF().puff(r.p[0], r.p[1] - k * 0.4, 0.6, 22));
      if (!(r.cry > 0)) { r.cry = 360; say(r, (r.o.lines && r.o.lines.hit) || '……！', 140); if (!r.caster.ghost && !r.o.body) party('shiro', '別碰她！'); } }
    if (r.cry > 0) r.cry--;
    if (near && !(r.warn > 0)) { r.warn = 600; G.UI.toast((r.o.lines && r.o.lines.near) || '敵人靠近陣了！進度變慢'); } if (r.warn > 0) r.warn--;
    /* 刻度演出 */
    for (const m of (r.o.marks || [25, 50, 75])) if (r.prog >= m && !r.ms[m]) { r.ms[m] = 1; r.lock = m; milestone(r, m); }   /* 收回的段落鎖住，不會再掉 */
    if (r.prog >= 100) ritFinish(); }
  function milestone(r, m) { const k = HH(r.p[1]), [x, y] = r.p, L = r.o.lines || {};
    if (r.o.wrap) { for (let i = 0; i < 4; i++) { const a = Math.random() * 6.283, sx = x, sy = y - k * 0.5; play('b_tsuchigumo', 'tsuchigumo_silk', { x: sx, y: sy, size: k * 0.5, by: 'w', tpf: 3, a: 0.9, at: u => [sx + Math.cos(a) * u * k * 0.05, sy + Math.sin(a) * u * k * 0.03 + u * u * 0.04, 0] }); } }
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
  /* 妖怪圖上某一點的位置：fu、fv＝這一格圖的左右、上下比例（拔釘用，姿勢換了也跟著走） */
  function petAt(n, fu, fv) { const u = (G.enemyUnit && G.enemyUnit(n.pet.type)) || G.ANIM.get(n.pet.type), X = u && u.act, r = X && (X[n.act] || X.idle); if (!r) return [n.x, n.y - 40]; const f = r.f[Math.min(n.fz || 0, r.f.length - 1)], sc = G.HERO_H * (n.pet.k || 0.5) * SC.depth(n.y) / (u.vm || u.refE || u.refH || 140); return [n.x + (fu * f[2] - f[4]) * sc * (n.face < 0 ? -1 : 1), n.y + (fv * f[3] - f[5]) * sc]; }
  /* n.act＝動作（沒寫：走動時用走路、其他用待機）、n.fz＝停在第幾格、n.lie＝倒在地上（倒下動作的最後一格）、n.a＝透明度、n.z＝離地、n.hop＝跳幾下（自己會減） */
  const DYE = new Map(); function dyeFr(u, fr, dye, flat) { const im = u.imgs && u.imgs[fr[7] || 0]; if (!im || !im.width) return null; let m = DYE.get(im); if (!m) DYE.set(im, m = {}); const key = (flat ? 'f' : '') + dye + ':' + fr[0] + ',' + fr[1]; if (m[key]) return m[key]; const cv = m[key] = document.createElement('canvas'); cv.width = fr[2]; cv.height = fr[3]; const g = cv.getContext('2d'); g.drawImage(im, fr[0], fr[1], fr[2], fr[3], 0, 0, fr[2], fr[3]);
    g.globalCompositeOperation = flat ? 'source-in' : 'color'; g.fillStyle = dye; g.fillRect(0, 0, fr[2], fr[3]); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, fr[0], fr[1], fr[2], fr[3], 0, 0, fr[2], fr[3]); return cv; }
  function drawPet(n) { const A = G.ANIM, u = (G.enemyUnit && G.enemyUnit(n.pet.type)) || A.get(n.pet.type); if (!u || !u.act) return; const X = u.act, dead = n.lie && (X.death || X.hit || X.hurt), rec = dead || X[n.act] || (n.st === 'walk' && (X.walk || X.fly)) || X.idle || X.perch_idle || X.walk || Object.values(X)[0], r = R;
    const scared = r && r.near > 0, fr = dead ? dead.f[dead.f.length - 1] : n.fz !== undefined ? rec.f[Math.min(n.fz, rec.f.length - 1)] : A.frameAt(rec, (scared ? 0.4 : n.spdK || 1) * G.t * 16.7 + (n.ph || 0)), sc = G.HERO_H * (n.pet.k || 0.5) * SC.depth(n.y) / (u.vm || u.refE || u.refH || 140) * (scared ? 0.94 : 1);
    let y = n.y - (n.z || 0) * SC.depth(n.y) + (n.foot || 0) * sc; if (n.hop > 0) { n.hop -= 1 / 24; y -= Math.abs(Math.sin(n.hop * Math.PI)) * HH(n.y) * 0.22; }
    if (n.clipY) { const k = sc * (fr[8] || 1), h = (n.clipY - y + fr[5] * k) / k; if (h > 0) { let f = fr; if (h < fr[3]) { f = fr.slice(); f[3] = h; } petBody(u, f, sc, n, y, scared); } return; }   /* clipY＝這條線以下被地面、水面擋住（從海裡、雲海、懸崖後面探出來的）：只畫線以上那一段圖。原本用裁切框，會畫到另一層畫布，照不到光、也擋不住 */
    if (n.a !== 0 && !n.z && !n.noSh && G.oniShadow !== 0) { const c = G.ctx; if (G.shE) G.shE(c, n.x, n.y, HH(n.y) * (n.shk || n.pet.k || 0.5) * 0.3, HH(n.y) * (n.shk || n.pet.k || 0.5) * 0.09, null, 0.24 * (n.a === undefined ? 1 : n.a)); }
    if (n.lsh) { const im = dyeFr(u, fr, '#05060c', 1); if (im) { const c = G.ctx; c.save(); c.globalAlpha = n.lsh * (n.a === undefined ? 1 : n.a); c.transform(n.face < 0 ? -1 : 1, 0, n.face < 0 ? 0.9 : -0.9, -0.38, n.x, n.y); c.drawImage(im, -fr[4] * sc, -fr[5] * sc, fr[2] * sc, fr[3] * sc); c.restore(); } }   /* r3.847.0：lsh＝燈下的長影子 */
    petBody(u, fr, sc, n, y, scared); }
  function petBody(u, fr, sc, n, y, scared) { const A = G.ANIM;
    const jx = scared ? Math.sin(G.t * 1.7) * 1.4 : 0; if (n.rot) { const c = G.ctx; c.save(); c.translate(n.x, y); c.rotate(n.rot * (n.face < 0 ? -1 : 1)); A.draw(u, fr, 0, 0, sc, n.face < 0, n.a === undefined ? 1 : n.a); c.restore(); }   /* n.rot＝整隻歪倒（弧度，繞腳底） */
    else if (n.dye) { const im = dyeFr(u, fr, n.dye); if (im) { const c = G.ctx; c.save(); c.globalAlpha *= n.a === undefined ? 1 : n.a; if (n.face < 0) { c.translate(n.x * 2, 0); c.scale(-1, 1); } c.drawImage(im, n.x - fr[4] * sc, y - fr[5] * sc, fr[2] * sc, fr[3] * sc); c.restore(); } }   /* n.dye＝換色（變異退掉以後恢復原本的毛色） */
    else A.draw(u, fr, n.x + jx, y, sc, n.face < 0, n.a === undefined ? 1 : n.a);
    n._top = y - fr[5] * sc * (fr[8] || 1);   /* 頭頂：歪著身體、換色的畫法量不到，直接算 */
    if (n.flash > 0) { n.flash--; const w = A.white && A.white(u, fr); if (w) { const c = G.ctx; c.save(); c.globalAlpha = n.flash / 14; if (n.face < 0) { c.translate((n.x + jx) * 2, 0); c.scale(-1, 1); } c.drawImage(w, n.x + jx - fr[4] * sc, n.y - fr[5] * sc, fr[2] * sc, fr[3] * sc); c.restore(); } } }
  function ritFinish() { const r = R; r.fin = 1; const [x, y] = r.p, k = HH(y);
    if (r.o.fin === 'free') { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, sx = x, sy = y - k * 0.6; play('b_tsuchigumo', 'tsuchigumo_silk', { x: sx, y: sy, size: k * 0.6, by: 'w', tpf: 3, at: u => [sx + Math.cos(a) * u * k * 0.06, sy + Math.sin(a) * u * k * 0.035, 0] }); }
      play('fx_seal_big', 'shatter', { x, y: y - k * 0.6, size: k * 2.2, by: 'w', tpf: 3, add: 1, tint: '235,235,255' }); if (KF() && KF().use) KF().use('moon', () => { KF().light(x, y, 1.8, 70, 0.9, 0.5); KF().motes(x, y, 0.6, 26, { life: 60 }); });
      SC.shake = 5; G.UI.banner(r.o.doneTitle || '救出來了', '');
      for (const e of r.list) if (alive(e)) G.STORY.later(6 + Math.floor(Math.random() * 20), () => { if (!alive(e)) return; play('x2_core', 'fx_smoke', { x: e.x, y: e.y - HH(e.y) * 0.3, size: HH(e.y) * 1.1, by: 'w', tpf: 3, a: 0.8 }); e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 99; });
      G.STORY.later(60, () => { const d = r.done; SAY(r.o.outro, () => { ritEnd(false); d && d(); }); }); return; }
    if (r.o.fin === 'calm' || r.o.fin === 'plain') { const ca = r.o.fin === 'calm'; if (ca) play('b_ol_zeus', 'fx_thunder_ring', { x, y: y - k * 0.1, size: k * 2.6, by: 'w', tpf: 3, add: 1, tint: '190,220,255' });
      if (ca && KF() && KF().use) KF().use('moon', () => { KF().light(x, y, 1.6, 70, 0.8, 0.5); KF().motes(x, y, 0.6, 24, { life: 60 }); });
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
    SC.shake = 6; G.UI.banner(r.o.doneTitle || (r.o.guard || r.o.wave || r.o.npc || r.o.body ? '守住了' : '力量收回了'), '');
    for (const e of r.list) if (alive(e)) { G.STORY.later(6 + Math.floor(Math.random() * 20), () => { if (!alive(e)) return; play('fx_common', 'skill_light_glyph_a', { x: e.x, y: e.y - HH(e.y) * 0.5, size: HH(e.y) * 1.1, by: 'h', tpf: 3, add: 1 }); e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 0; }); }
    G.STORY.later(80, () => { const d = r.done; SAY(r.o.outro, () => { ritEnd(false); d && d(); }); }); }
  function ritEnd(abort) { const r = R; if (!r) return; R = null; if (r.evL && G.AMB) r.evL.forEach(n => G.AMB.remove(n)); quiet(false); if (r.o.cam) G.CAMLOOK = null; LURE = null; if (r.gfx) r.gfx.off(); if (r.ofx) r.ofx.off(); if (!r.o.body) G.NPC = G.NPC.filter(n => n !== r.caster); if (r.npcN && G.AMB) G.AMB.remove(r.npcN); const X = G.XUE; if (X && !r.caster.ghost && !r.o.body) X.pose = null;
    if (abort) { for (const e of r.list) if (alive(e)) { e.hp = 0; e.st = 'dead'; e.noDrop = 1; } G.UI.toast('離開了陣地，回來要重新開始'); } }

  /* ======================= 二、護送隊 ======================= */
  let C = null;
  function convoy(o, done) {
    if (C) return; pre(['x2_core', 'fx_foeorb', 'fx_c3fox', 'fx_common'].concat((o.members || []).map(m => m.u))); G.ASSET.enemies([].concat(...(o.ambush || []).map(a => a.foes))).catch(() => {});
    const path = (o.path || ['west_arrival', 'center', 'east_arrival']).map(k => Array.isArray(k) ? k : node(k)), dir = Math.sign(path[path.length - 1][0] - path[0][0]) || 1;
    if (o.strikes) pre(['x2_boss', 'b_gd_eqfx']);
    if (o.boat) { pre(['b_kappa', 'b_gd_jorm']); G.ASSET.img('qs_' + o.boat.k, o.boat.src).catch(() => {}); }
    const start = () => { if (SC.id !== o.map) return; const p0 = o.boat ? path[0].slice() : snap(path[0][0], path[0][1]);
      { const B = []; for (const m of (o.members || []).slice().sort((a, b) => a.off - b.off)) { const r = m.r = /^n_a_/.test(m.u) ? 0.62 : 1; let g = 0; while (!o.boat && g++ < 60 && B.some(q => Math.hypot((m.off - q.off) / (0.86 * (r + q.r) / 2), ((m.dy || 0) - (q.dy || 0)) / (24 * (r + q.r) / 2)) < 1)) m.off = +(m.off + 0.08).toFixed(2); B.push(m); } }   /* r3.883.0：排得太密的往後挪，照原本的前後順序（原本半個身位就站一個人，整隊疊在一起） */
      quiet(true); C = { o, done, path, dir, seg: 0, lx: p0[0], ly: p0[1], hp: 100, mem: [], list: [], amb: (o.ambush || []).map(a => Object.assign({ fired: 0 }, a)), hz: 0, hzT: 0, halt: 0, wait: 0, t: 0, out: 0, fin: 0, dustT: 0 };
      const PY = G.PARTY, aw = (o.members || []).map(m => m.pid).filter(id => id && PY && PY.DEF && PY.DEF[id]); if (aw.length) { PY.away = {}; for (const id of aw) PY.away[id] = 1; PY.sync(); }   /* r3.849.0：夥伴自己走在隊伍裡 → 身邊那一個先收起來 */
      const sp0 = shoreOf(C); LURE = { lure: 1, kind: 'conv', x: sp0[0], y: sp0[1], st: 'ok', hp: 1, hpMax: 1, id: 'lure' };
      if (o.boat) { C.boat = { qsimg: 'qs_' + o.boat.k, x: p0[0], y: p0[1], wk: o.boat.wk || 2.6, name: '', deco: 1, hold: true, keep: 1, base: o.boat.base || 0.86, face: dir }; G.NPC.push(C.boat); }
      if (Math.abs(H.x - p0[0]) > 400 || o.boat) { const hp = o.boat ? snap(sp0[0] - dir * 60, sp0[1] + 30) : snap(p0[0] + dir * HH(p0[1]) * 0.9, p0[1] + 40); H.x = hp[0]; H.y = hp[1]; H.face = -dir; }   /* 主角站在隊伍前方（往地圖內側），不會踩到出入口又被送出去 */
      Promise.all((o.members || []).map((m, i) => G.AMB.add(m.u, p0[0] - dir * m.off * HH(p0[1]), p0[1] + (m.dy || 0), { name: m.name, pid: m.pid, noMerge: 1, hold: 1, _qsKeep: 1, _cv: m, face: dir }).then(n => { if (n) { n.hold = true;   /* _qsKeep＝每個隊員都是自己一個人（原本同名的會借同一位，兩位提燈的狐只剩一位） */ n.st = 'idle'; n.pace = 0; n.face = dir; n._cv = m; n.qnew = 1; n.keep = 1; n._evc = 1; n.march = 1; n.noAct = 1; n._qsKeep = 1; if (o.first) n.alpha = 1; } return n; })))
        .then(L => { if (!C) return; C.mem = L.filter(Boolean); C.lead = C.mem.find(n => n._cv.lead) || C.mem[0]; C.gfx = persist('o', drawConv); const c0 = C, go = () => { if (C !== c0) return; G.UI.banner(o.title || '護送', o.sub || '跟著隊伍走，別讓他們被打散');
          if (o.lines && o.lines.start && C.lead) bub(C.lead, o.lines.start, 240); }; if (o.first) SAY(o.intro, go); else go(); }); };   /* first＝出發前就在說話的人：先站好再說（原本說完話才出現） */
    if (o.first) start(); else SAY(o.intro, start); }
  /* 船：敵人／主角都在岸上，所以「隊伍位置」對岸上來說是船正下方的岸邊 */
  function shoreOf(c) { return c.o.boat ? snap(c.lx, c.ly + (c.o.boat.shore || 70), 200) : [c.lx, c.ly]; }
  const SIL = new Map(); function silOf(im) { let c = SIL.get(im); if (c) return c; c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0a0c18'; g.fillRect(0, 0, c.width, c.height); SIL.set(im, c); return c; }
  (function hkN() { if (!G.drawNpc) return G.WAIT(hkN, 60); const d0 = G.drawNpc; G.drawNpc = function (n) { if (n && n.qsdraw) { try { n.qsdraw(n); } catch (x) {} return; } if (!n || !n.qsimg) return d0.apply(this, arguments);
    const im = G.IMG[n.qsimg]; if (!im) return; const w = n.aw || (n.wk ? n.wk * HH(n.y) : n.w ? n.w * SC.depth(n.y) : im.width / 256 * HH(n.y)), h = n.ah || w * im.height / im.width, x = n.x + (n.jit || 0), y = n.y + (n.bob || 0); n._top = y - h * n.base; n._otop = 1; const c = G.ctx; c.save();
    if (n.a !== undefined) c.globalAlpha *= n.a;   /* r3.843.0：a 透明度、rot 旋轉（繞圖中心，水車用） */
    if (n.shd) { const q = silOf(im); c.save(); c.globalAlpha *= n.shd; c.transform(1, 0, -0.75, -0.42, x, y); c.drawImage(q, -w / 2, -h * n.base, w, h); c.restore(); }   /* r3.847.0：shd＝把自己的形狀當影子，斜斜投在地上 */
    if (n.cutB) { const q = 1 - n.cutB, H2 = h * q; c.translate(x, y); if (n.rot) c.rotate(n.rot); c.drawImage(im, 0, 0, im.width, im.height * q, -w / 2, -H2, w, H2); }   /* r3.849.0：cutB＝圖的下面幾成不畫（插在身上的釘子），以底端為軸旋轉 */
    else if (n.rot !== undefined) { c.translate(x, y - h * (n.base - 0.5)); c.rotate(n.rot); c.drawImage(im, -w / 2, -h / 2, w, h); } else if (n.face < 0) { c.translate(x, 0); c.scale(-1, 1); c.drawImage(im, -w / 2, y - h * n.base, w, h); } else c.drawImage(im, x - w / 2, y - h * n.base, w, h); c.restore(); }; })();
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
    for (const a of c.amb) if (!a.fired && prog >= a.at) { a.fired = 1; c.list = c.list.concat(c.o.boat ? boatSpawn(c, a) : spawnRing(a.foes, a.n || 3, c.lx + c.dir * k * 2.2, c.ly, lvNow(), { front: a.side === 'front' ? c.dir : a.side === 'back' ? -c.dir : 0, dist: a.dist || 380, elite: a.elite, sfx: a.sfx || c.o.sfx }));
      if (a.on) try { a.on(c); } catch (x) { console.warn('convoy on', x); }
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
    if (hit) { c.hp = Math.max(0, c.hp - (c.o.hitDmg || 7) * hit); c.flick = 20; const m = c.mem[Math.floor(Math.random() * c.mem.length)];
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
    for (const n of c.mem) { const m = n._cv, tight = threat ? 0.85 : 1, tx = c.lx - c.dir * m.off * k * tight, ty = G.STAND.dodge(n, tx, c.ly + (m.dy || 0) * tight), d = Math.hypot(tx - n.x, ty - n.y);   /* dodge：有人站在路上就從旁邊繞過去 */
      /* 跟著隊形的位置平順地走；走路面向前進的方向，站定了才轉頭看敵人（原本每一格都在走、站之間切換，遇襲縮攏時還會倒著走） */
      n.hold = true; n.st = 'conv'; n.tx = undefined; const go = G.AMB.gait(n, c.halt ? d : d + 40, 1.5, k * 0.25), v = go ? Math.min(d, Math.max(0.3, d * 0.12), 2.6) : 0; if (v) { n.x += (tx - n.x) / d * v; n.y += (ty - n.y) / d * v; }
      G.AMB.stride(n, go, v, HH(n.y)); if (go) { if (Math.abs(tx - n.x) > 4) n.face = Math.sign(tx - n.x); } else n.face = threat ? (Math.sign((c.list[0] ? c.list[0].x : n.x + c.dir) - n.x) || c.dir) : c.dir; }
    if (!c.halt && ++c.dustT >= 36) { c.dustT = 0; for (const n of c.mem) if (Math.random() < 0.5) play('x2_core', 'fx_dust', { x: n.x, y: n.y, size: HH(n.y) * 0.5, by: 'w', tpf: 3, a: 0.4, layer: 'g' }); } }
  function drawConv(cx) { const c = C; if (!c) return; if (c.o.draw) c.o.draw(cx, c); const u = G.ANIM.get('fx_c3fox'); if (!u) return; const r = u.act.lantern;
    const L = c.mem.filter(n => /lantern|bride/.test(n.u || '') || (n._cv && n._cv.lamp));
    cx.globalCompositeOperation = 'lighter';
    L.forEach((n, i) => { const k = HH(n.y), fl = c.flick > 0 ? 0.35 + 0.65 * ((G.t >> 1) % 2) : 1, x = n.x + (n.face || 1) * k * 0.28 + Math.sin(G.t * 0.03 + i * 2) * k * 0.06, y = n.y - k * (1.12 + 0.1 * (i % 2)) + Math.sin(G.t * 0.05 + i) * 3;
      G.ANIM.draw(u, G.ANIM.frameAt(r, performance.now() + i * 300), x, y, 0.28 * k / 99, false, 0.9 * fl); }); }
  function convFail() { const c = C; G.UI.banner(c.o.failTitle || '隊伍被打散了', '從這一段的起點重新護送'); for (const e of c.list) if (alive(e)) { e.hp = 0; e.st = 'dead'; e.noDrop = 1; }
    const o = c.o, d = c.done; convEnd(false); G.STORY.later(o.failLines ? 60 : 120, () => { if (SC.id === o.map) convoy(Object.assign({}, o, { intro: o.failLines || null }), d); }); }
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
  function convEnd(abort, keep) { const c = C; if (!c) return; C = null; quiet(false); if (G.PARTY && G.PARTY.away) { G.PARTY.away = null; G.PARTY.sync(); } G.CAMLOOK = null; LURE = null; if (c.gfx) c.gfx.off(); G.NPC = G.NPC.filter(n => (keep || !c.mem.includes(n)) && n !== c.boat); if (G.AMB && !keep) G.AMB.list = G.AMB.list.filter(n => !c.mem.includes(n));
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
    const e = own(() => G.spawnOni(p[0], p[1], delay || 0, lvNow(), c.o.runners.foes[Math.floor(Math.random() * c.o.runners.foes.length)])); if (!e) return; if (c.o.runners.k) e.ratio = (e.ratio || 1) * c.o.runners.k; if (c.o.runners.n1) e.name = c.o.runners.n1;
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
    if (k.o.carry) { const src = 'zs_' + k.o.carry[0].replace(/\W/g, '_'), im = G.IMG[src]; if (!im) G.ASSET.img(src, k.o.carry[0]).catch(() => {}); c.globalCompositeOperation = 'source-over'; for (const e of k.run) if (alive(e) && im) { const w = HH(e.y) * k.o.carry[1], h = w * im.height / im.width; c.drawImage(im, e.x - w / 2, e.y - HH(e.y) * (k.o.carry[2] || 0.75) - h, w, h); } return; }   /* r3.843.0：carry [圖檔, 寬, 高度]＝頭上頂著搶走的東西 */
    for (const e of k.run) { if (!alive(e)) continue; const kk = HH(e.y); frm('fx_foeorb', k.o.orb || 'dark', Math.floor(G.t / 4) % 4, e.x + (e.face || 1) * kk * 0.25, e.y - kk * 1.05 + Math.sin(G.t * 0.15) * 3, { size: kk * 0.42, a: 0.95, tint: k.o.orbTint });
      if (G.t % 10 === 0) { const px = e.x, py = e.y - kk * 1.0; play('fx_foeorb', k.o.orb || 'dark', { x: px, y: py, size: kk * 0.18, tpf: 4, a: 0.6, add: 1, tint: k.o.orbTint, at: u => [px, py + u * 0.5, 0] }); } } }
  function chaseFinish() { const c = K; if (!c) return; for (const e of c.list) if (alive(e)) G.STORY.later(4 + Math.floor(Math.random() * 20), () => { if (!alive(e)) return; play('x2_core', 'fx_smoke', { x: e.x, y: e.y - HH(e.y) * 0.3, size: HH(e.y) * 1.1, by: 'w', tpf: 3, a: 0.8 }); e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 99; });
    G.UI.banner(c.o.doneTitle || '全部抓到了', ''); G.STORY.later(60, () => { const d = c.done; SAY(c.o.outro, () => { chaseEnd(false); d && d(); }); }); }
  function chaseEnd(abort) { const c = K; if (!c) return; K = null; quiet(false); if (c.gfx) c.gfx.off(); if (c.ofx) c.ofx.off(); if (abort) G.UI.toast('離開了，回來要重新追'); }

  /* ======================= 四、任務現場（r3.843.0） =======================
   * G.QSTAGE.scene({ q 任務, map 地圖, done 完成時呼叫, quiet:false＝不清場 }, S => { … S.end(); })
   * 一張圖裡的一段戲：擺東西、站人、調查點、帶著走、選擇、開打。離開這張圖＝中斷、東西收掉，回來從這一步重來。
   *   S.prop(圖檔, x, y, { wk 寬（幾個主角高；不寫＝照圖的比例，256px＝1 人高）, base, face, bob })      擺一件東西（回傳可直接改 x、y、gone）
   *   S.who(人物圖, 名字, x, y, { pid, face, follow, r })              站一個人（圖還沒載好前的指令會排隊）
   *   S.walk(人, x, y, 到了做什麼, 速度)、S.follow(人, true)、S.bub(人, 話)、S.gone(人)
   *   S.pt(代號, x, y, 名稱, 台詞或函式, { obj 物件圖, kind, then })、S.rm(代號)
   *   S.say(台詞, 之後)、S.ask(台詞, [[選項, 台詞, 值]…], 值 => …)（值是 false 的選項：說完再問一次）
   *   S.pet(妖怪, x, y, 大小)、S.line(圖, 起點, 終點, 設定)、S.fx(圖集, 特效, 設定)
   *   S.fight(標題, 波次, 之後)、S.guard(ritual 設定, 之後)、S.every(每格函式)、S.near(x, y, 距離)、S.cam(x, y)／S.cam() */
  let Z = null; const zAct = (h, f) => { h.n ? f(h.n) : h.q.push(f); };
  /* 現場戲進行中：這件任務原本的「談」記號先收起來，免得演到一半又被按一次、整段重來 */
  const ownOff = () => { const q = Z && Z.o.q; if (!q) return; const f = m => m._z || !(m.q && m.q.id === q.id); G.QST.marks = G.QST.marks.filter(f); if (G.HUB && G.HUB.marks) G.HUB.marks = G.HUB.marks.filter(f); };
  if (G.QST && G.QST.more) G.QST.more.push(() => { if (!(Z && Z.map === SC.id)) return []; ownOff(); return Z.marks; });
  /* r3.846.0：戲裡的人都設了 keep（怕被「同一人只留一位」收走），67 的 AMB.remove 看到 keep 就不收 → S.gone 收不掉、演完一直留到離開地圖。
   * 這裡 gone 真的收；演完的人留在原地（走到一半的把路走完），離開畫面才收；同一個人又上場、下一步又要找他，就接過去 */
  let LG = []; const rmv = n => { if (!n) return; n.keep = 0; n.qnew = 1; G.AMB.remove(n); };
  function linger(z) { for (const n of z.ppl) { if (!(n.x > -900) || SC.id !== z.map) { rmv(n); continue; } const m = z.mv.find(k => k.n === n); n._fz = -1; if (n.lock) { n.lock = null; n.act = 'idle'; } n.onTalk = null; n.borrowed = 0; n.follow = false; n.hold = true; if (!m) { n.st = 'idle'; n.spd = n._sp || 0.6; } LG.push({ n, m, map: z.map, t: G.t + (LG.length % 4) * 40 }); } }
  /* 野外：演完的人站一會兒就自己離開；妖怪靠近（300 內）馬上退場。城鎮、安全區照舊（離開畫面才收） */
  const wildMap = () => { const d = SC.def; return !!d && !d.safe && !d.town && !/^(hub_|T_)/.test(SC.id || ''); };
  function lingerStep() { for (const g of LG.slice()) { const n = g.n, off = () => { LG = LG.filter(x => x !== g); }; if (!G.NPC.includes(n) || SC.id !== g.map) { rmv(n); off(); continue; } if (n.onTalk || n.borrowed) { n.keep = 0; n.qnew = 1; if (n._ref > 1) n._ref--; off(); continue; }   /* 有人接過去用了：還掉這一份 */
      if (G.t % 6 === 0 && g.lv && elsewhere(n)) { rmv(n); off(); continue; }
      const V = SC.view(); if (Math.abs(n.x - SC.cam.x) > V.vw / 2 + 70 || Math.abs(n.y - SC.cam.y) > V.vh / 2 + 130) { rmv(n); off(); continue; }
      if (g.stay) { if (wildMap() && !G.DLG.active() && (g.out || (G.t % 6 === 0 && G.E.some(e => alive(e) && !e.ally && !e.train && !(e.delay > 0) && Math.hypot(e.x - n.x, (e.y - n.y) * 1.3) < 300)))) { g.out = (g.out || 0) + 1; n.alpha = Math.max(0, 1 - g.out / 24); if (g.out >= 24) { rmv(n); off(); } } continue; }   /* 用頭目圖站著的人不會走路：留在原地，妖怪靠近就退場 */
      if (wildMap() && !G.DLG.active()) { if (g.out || (G.t % 6 === 0 && G.E.some(e => e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train && !(e.delay > 0) && Math.hypot(e.x - n.x, (e.y - n.y) * 1.3) < 300))) { g.out = (g.out || 0) + 1; n.alpha = Math.max(0, 1 - g.out / 24) - 0.04; if (g.out >= 24) { rmv(n); off(); } continue; }
        if (!g.m && G.t - g.t > 300) { const s = n.x < SC.def.w / 2 ? -1 : 1; g.m = { n, x: n.x + s * 300, y: n.y, spd: 1.7, cb: 1, go: 1 }; } if (g.m && g.m.go) { const q = Math.abs(g.m.x - n.x); if (q < 140) n.alpha = Math.max(0, q / 140) - 0.04; } }
      const m = g.m; if (!m || G.DLG.active()) continue; const dx = m.x - n.x, dy = m.y - n.y, d = Math.hypot(dx, dy), sp = m.spd * SC.depth(n.y); if (d <= sp + 0.5) { g.m = null; n.st = 'idle'; n.spd = n._sp || 0.6; if (m.cb) { rmv(n); off(); } } else { n.st = 'walk'; n.tx = m.x; n.ty = m.y; n.spd = 0; if (Math.abs(dx) > 2) n.face = Math.sign(dx); if (!G.goStep(n, m.x, m.y, sp)) { n.x += dx / d * sp; n.y += dy / d * sp; } } } }
  /* 任務結束，任務放的人（53 的任務點）留在原地：離開畫面才收。同一個人又在別處出現（開打、入隊、上戲、跟著走）→ 這一個馬上收 */
  const elsewhere = n => { const C9 = G.CAST, sm = (a, p) => a && ((n.pid && p && n.pid === p) || a === n.name || (C9 && C9.same(a, n.name))); return G.NPC.some(o => o !== n && o.x > -900 && !o.evOff && sm(o.name, o.pid)) || ((G.PARTY && G.PARTY.list) || []).some(m => sm((G.PARTY.DEF[m.id] || {}).name, m.id)) || G.E.some(e => alive(e) && !e.ally && (sm(e.name || (typeof e.elite === 'string' ? e.elite : ''), e.pid) || (n.anim && e.unit === n.anim))) || !!(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done && (G.BOSS.enc.units || []).some(u => u.unit && u.unit === n.anim)); };
  function leave(n) { if (!n || LG.some(g => g.n === n)) return; n.onTalk = null; n.borrowed = 0; n.follow = false; n.hold = true; if (n.st === 'walk') n.st = 'idle'; n.tx = undefined; LG.push({ n, m: null, map: SC.id, t: G.t, lv: 1, stay: !n.amb }); }
  function takeBack(name, keep) { for (const g of LG.slice()) if (g.lv && !g.n.amb && g.n.name === name) { LG = LG.filter(x => x !== g); if (keep && keep(g.n)) return g.n; rmv(g.n); } return null; }
  /* 戲裡沒寫名字的人，用的是住在這裡某個人的圖 → 他就是那個人：演的時候原本那位先離開畫面，戲裡的人收掉再放回原地（原本同一個人站兩個） */
  let HR = []; const ukey = o => (typeof o.u === 'string' ? o.u : (o.u && o.u.key) || '');
  const hideFor = (r, n) => { HR.push({ r, n, x: r.x, y: r.y, map: SC.id }); r._hr = 1; r.x = -9999; };
  const EXTRA = /^(衛兵|守衛|士兵|居民|村民|挑夫|水手|路人|婦人|老人|孩子|農夫|漁夫)$/;   /* 戲裡的路人：跟住在這裡的某個人長得一樣時，那個人先離開畫面（例：孫六旁邊站著兩個一樣的衛兵） */
  function standFor(n, u, ex) { if (!n || !/^n_(?!a_)/.test(u || '')) return; const r = G.NPC.find(o => o !== n && o.amb && !o.an && o.name && ukey(o) === u && o.x > -900 && !o._qsKeep && !o.evOff && !(G.STAGE && G.STAGE.on.some(s => s.a === o))); if (!r || (ex && G.QST.marks.some(m => m.n === r))) return; if (!ex) n._as = r.name; hideFor(r, n); }
  function hrStep() { if (G.t % 30 === 0) for (const n of G.NPC.slice()) if (n._qsKeep && n.amb && n.x > -900 && EXTRA.test(n.name || '') && !n.dye) standFor(n, ukey(n), 1);   /* 居民比戲裡的人晚進場也算 */
    for (const h of HR.slice()) { const gone = SC.id !== h.map || !G.NPC.includes(h.r); if (!gone && G.NPC.includes(h.n) && h.n.x > -900) { if (h.r.x > -900) h.r.x = -9999; continue; } HR = HR.filter(x => x !== h); delete h.r._hr; if (!gone) { h.r.x = h.x; h.r.y = h.y; h.r.st = 'idle'; h.r.tx = undefined; } } }
  const lingerOut = nm => { for (const g of LG.slice()) if (g.n.name === nm) { rmv(g.n); LG = LG.filter(x => x !== g); } };
  /* 兩件任務的戲撞在同一張圖（船頭的紙人＋小雪的城中一日）：
   *   玩家自己點的（G.QST.tapQ）→ 正在等他走動的那一場先停著（PK），演完自動接回來；停著的時候人站著、標記收起來、計時不走。
   *   自己開場的，或正在打、正在演 → 排隊（WQ），前一場演完才開，同一件只排一次。點了又不能馬上開，一定跳一句提示。 */
  const PK = []; let WQ = [], endT = 0;
  const canPark = () => !!Z && !Z.fd && !R && !C && !K && !G.DLG.active() && !SC.trans && !(G.HW && G.HW.fight) && !(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) && !G.E.some(e => alive(e) && e._qstg && !e.ally);
  function park() { const z = Z; for (const m of z.mv) if (m.n.st === 'walk') { m.n.st = 'idle'; m.n.tx = undefined; } G.QST.marks = G.QST.marks.filter(m => !m._z); if (G.HUB && G.HUB.marks) G.HUB.marks = G.HUB.marks.filter(m => !m._z); G.CAMLOOK = null; PK.push(z); Z = null; }
  /* 新的一場也要用同一個人：停著那場的先藏起來，接回來再站回主角旁邊 */
  const hidePk = (name, pid) => { for (const k of PK) for (const n of k.ppl) if (!n._pkh && ((name && n.name === name) || (pid && n.pid === pid))) { n._pkh = { x: n.x, y: n.y, f: n.follow }; n.follow = false; n.st = 'idle'; n.tx = undefined; n.x = -9999; } };
  function unpark(k) { const i = k ? PK.indexOf(k) : PK.length - 1; if (i < 0) return; const z = PK.splice(i, 1)[0]; Z = z;
    for (const n of z.ppl) if (n._pkh) { const h = n._pkh; delete n._pkh; lingerOut(n.name); const p = h.f ? snap(H.x - (H.face || 1) * HH(H.y) * 0.7, H.y + 6, 160) : [h.x, h.y]; n.x = p[0]; n.y = p[1]; n.follow = h.f; }
    if (z.q0) quiet(true); ownOff(); z.sync(); }
  /* 每格：接回先停著的／開下一場排隊的；換圖就全部收掉 */
  function parkStep() { for (const k of PK.slice()) if (k.map !== SC.id) { PK.splice(PK.indexOf(k), 1); sceneKill(k); } if (WQ.length) WQ = WQ.filter(w => w.map === SC.id && G.QST.active(w.o.q.id) && (G.SAVE.data.qs[w.o.q.id] || {}).s === w.s);
    if (Z || R || C || K || (G.HW && G.HW.fight) || (!PK.length && !WQ.length) || G.DLG.active() || SC.trans || G.mode !== 'play' || G.t - endT < 45) return;
    /* 後開的那件還沒做完（正在載圖、換段落的空檔也算）→ 先停著的不能搶回來；九十秒都沒交代做完才放行 */
    if (PK.length) { const A = G.QST.AQ ? G.QST.AQ().AR : []; if (A.some(r => !PK.some(k => k.o.q === r.q) && G.t - r.t0 < 5400)) return; return unpark(); } const w = WQ.shift(); scene(w.o, w.run); }
  const waiting = q => (Z && WQ.some(w => w.o.q === q) ? { title: (Z.o.q || {}).title, at: Z.marks[0] || Z.aim && { x: Z.aim[0], y: Z.aim[1] } } : null);
  function scene(o, run) { const q9 = o.q, tap = !!(q9 && G.QST.tapQ === q9.id), other = !!(Z && Z.map === SC.id && q9 && Z.o.q && Z.o.q.id !== q9.id), k9 = q9 && PK.find(k => k.o.q === q9 && k.map === SC.id);
    if (other && !(tap && canPark())) { if (!k9 && !WQ.some(w => w.o.q === q9)) WQ.push({ o, run, map: SC.id, s: (G.SAVE.data.qs[q9.id] || {}).s }); if (tap) G.UI.toast('先做完「' + (Z.o.q.title || '手上的事') + '」'); return; }
    if (other) park(); if (k9) return unpark(k9); WQ = WQ.filter(w => w.o.q !== q9);
    if (Z) sceneEnd(); const z = Z = { o, map: SC.id, marks: [], ppl: [], props: [], fns: [], mv: [], t: 0, q0: o.quiet !== false }, live = () => Z === z && SC.id === z.map && !SC.trans;
    const L9 = v => G.QST.Lx(v)(), sync = () => { const Q = G.QST; Q.marks = Q.marks.filter(m => !m._z || z.marks.includes(m)); for (const m of z.marks) if (!Q.marks.includes(m)) Q.marks.push(m); if (G.HUB && G.HUB.marks) G.HUB.marks = G.HUB.marks.filter(m => !m.q && !m._z).concat(Q.marks); };
    z.sync = sync;
    const S = { z, get on() { return live(); }, get t() { return z.t; },
      prop(src, x, y, p) { if (p && p.wk && !p.small) p = Object.assign({}, p, { wk: G.STAND.fitW(src, p.wk) }); const k = 'zs_' + src.replace(/\W/g, '_'); G.ASSET.img(k, src).catch(() => {}); const n = Object.assign({ qsimg: k, x, y, base: 1, face: 1, name: '', deco: 1, hold: true, keep: 1, _evc: 1, _qsKeep: 1 }, p || {}); z.props.push(n); G.NPC.push(n); return n; },
      drop(n) { z.props = z.props.filter(x => x !== n); G.NPC = G.NPC.filter(x => x !== n); },
      who(u, name, x, y, p) { const h = { n: null, q: [], name }, p0 = snap(x, y, 160); pre([u]); hidePk(name, p && p.pid);
        G.AMB.add(u, p0[0], p0[1], Object.assign({ name, hold: true, noMerge: 1, _evc: 1, _qsKeep: 1, keep: 1, noAct: 1, qnew: 1, march: 1 }, p || {})).then(n => { if (!n) return; if (Z !== z && !PK.includes(z)) return rmv(n); lingerOut(name); n._sp = n.spd; n.pace = 0; n.st = 'idle'; n.face = (p && p.face) || (H.x < n.x ? -1 : 1); h.n = n; z.ppl.push(n); if ((!name || EXTRA.test(name)) && !(p && (p.kin || p.dye))) standFor(n, u, name ? 1 : 0); if (G.CAST && G.CAST.one) G.CAST.one(); for (const f of h.q) f(n); h.q.length = 0; }); return h; },
      /* 有專屬圖的角色（酒吞、茨木…）站在指定位置；用法同 who（walk、face、bub 可用） */
      star(name, x, y, p) { const n = G.STAGEPUT ? G.STAGEPUT(name, x, y, Object.assign({ hold: true, keep: 1, _evc: 1, _qsKeep: 1 }, p || {})) : null, h = { n, q: [], name }; if (n) z.props.push(n); return h; },
      act: zAct, bub(h, t, life) { zAct(h, n => bub(n, t, life)); }, face(h, d) { zAct(h, n => { n.face = d; }); }, follow(h, on) { zAct(h, n => { z.mv = z.mv.filter(m => m.n !== n); n.follow = !!on; n.spd = Math.max(0.9, n._sp || 0.6); if (!on) n.st = 'idle'; }); },
      /* 全黑的時候收場用：把戲裡的人全部收掉 */
      clear() { for (const n of z.ppl) rmv(n); z.ppl = []; z.mv = []; },
      gone(h) { zAct(h, n => { z.ppl = z.ppl.filter(x => x !== n); z.mv = z.mv.filter(m => m.n !== n); rmv(n); }); h.n = null; h.q = []; },
      walk(h, x, y, cb, spd) { zAct(h, n => { z.mv = z.mv.filter(m => m.n !== n); z.mv.push({ n, x, y, cb, spd: spd || 1.1 }); }); },
      do(h, act) { zAct(h, n => { if (n.un && n.un.act && n.un.act[act]) { n.act = act; n.ms = 0; n.st = 'act'; } }); },   /* 做一個動作（揮刀、吃飯糰…） */
      stop(h) { zAct(h, n => { z.mv = z.mv.filter(m => m.n !== n); n.st = 'idle'; }); },
      pt(id, x, y, label, fn, p) { S.rm(id); p = p || {}; const q = p.free ? [x, y] : snap(x, y, 140), m = Object.assign({ _z: 1, _rs: 1, zid: id, id: (o.q ? o.q.id : 'z') + ':z' + id, q: o.q, x: q[0], y: q[1], label, kind: 'look', main: !!(o.q && o.q.main) }, p.obj !== undefined ? { objk: p.obj } : {}, p.kind ? { kind: p.kind } : {}, p.lh ? { lh: p.lh } : {}); if (m.kind === 'talk' && !p.lh) { const k = HH(m.y), a = p.n || G.NPC.filter(n => n && (n.pet || n.un || n.npc) && n.x > -900 && Math.abs(n.x - m.x) < k * 0.6 && Math.abs(n.y - m.y) < k * 0.6).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0]; if (a) { m.n = a; m.keep = 1; } }   /* 跟人說話的點一定綁著那個人：牌子在他頭上、他走動也跟著 */
        m.run = () => { if (!live() || G.DLG.active()) return; if (typeof fn === 'function') return fn(m); S.say(fn, () => { S.rm(id); p.then && p.then(); }); }; z.marks.push(m); sync(); return m; },
      rm(id) { const n0 = z.marks.length; z.marks = z.marks.filter(m => m.zid !== id); if (z.marks.length !== n0) sync(); }, has(id) { return z.marks.some(m => m.zid === id); },
      say(L, cb) { const v = L9(L); if (!v.length) return cb && cb(); G.DLG.start(v, () => { if (Z === z) cb && cb(); }); },
      ask(L, opts, cb) { let v = null, wrong = 0; const go = () => S.say([L9(L), { choice: opts.map(([label, ls, val]) => ({ label, then: L9(ls || []).concat([{ do: () => { v = val; wrong = val === false; } }]) })) }], () => wrong ? G.STORY.later(6, () => { if (live()) go(); }) : cb(v)); go(); },
      fight(title, waves, cb) { G.MEV.fight(title, waves, () => { if (Z === z) cb && cb(); }); },
      /* ro.who＝用現場這個人當守護對象 */
      guard(ro, cb) { const fin = () => { if (Z === z) { if (z.q0) quiet(true); cb && cb(); } }; if (!ro.who) return ritual(Object.assign({ map: z.map }, ro), fin); zAct(ro.who, n => ritual(Object.assign({ map: z.map }, ro, { body: n, p: [n.x, n.y] }), fin)); },
      /* r3.849.0：趕走就好——打到剩三成牠們就自己走（不會死）。L=[{ t 種類, n 幾隻, k 體型倍率, hp 血量倍率, at:[x, y] }]；o.stay＝不跑，留在原地（回傳最後那隻的圖）；cb(留下的那隻) */
      drive(title, sub, L, cb, o) { o = o || {}; const T = L.map(q => q.t); let list = [], on = 0, last = null; G.ASSET.enemies(T).catch(() => {}).then(() => { if (Z !== z) return; G.UI.banner(title, sub || ''); G.AU && G.AU.sfx && G.AU.sfx('heavy');
          for (const q of L) { const A = q.at ? [own(() => G.spawnOni(q.at[0], q.at[1], 24, lvNow(), q.t))].filter(Boolean) : spawnRing([q.t], q.n || 1, H.x, H.y, lvNow(), { dist: 300 }); for (const e of A) { e._qstg = 1; e._seenT = G.t; e.spare = 1; e.noDrop = 1; e.ratio *= q.k || 1; e.hp = e.hpMax = Math.round(e.hpMax * (q.hp || 1)); e._k0 = (q.k || 1); list.push(e); } } on = 1; });
        const f = S.every(() => { if (!on) return; for (const e of list.slice()) { if (e.st !== 'dead' && e.hp > e.hpMax * 0.3) continue; list = list.filter(x => x !== e); const u = G.enemyUnit(e.type), k = (e.ratio || 1) * ((u && (u.vm || u.refE)) || 140) / ((u && u.refE) || 140), n = S.pet(e.type, e.x, e.y, k, { act: 'hit', spdK: 1, face: e.face }); e.hp = 0; e.st = 'dead'; e.t = 99; e.alpha = 0; G.E = G.E.filter(x => x !== e); S.smoke(e.x, e.y, 0.9);
              if (o.each) { o.each(n, e, list.length); continue; }   /* 倒下的留在原地，交給呼叫端 */
              if (o.stay) { last = n; S.later(26, () => { n.act = 'idle'; }); continue; }
              const d = n.x < H.x ? -1 : 1, x1 = n.x + d * HH(n.y) * 2.1; S.later(22, () => { n.act = 'walk'; n.face = d; S.go(n, x1, n.y, () => { n.act = 'idle'; n.face = -d; S.later(34, () => { n.act = 'walk'; n.face = d; S.off2(n, d, null, 3.4); }); }, 2.4); }); }
          if (!list.length) { S.off(f); S.later(o.stay ? 40 : 96, () => cb && cb(last)); } }); return f; },
      petAt, every(f) { z.fns.push(f); return f; }, off(f) { z.fns = z.fns.filter(x => x !== f); }, later(n, f) { const g = () => { if (Z === z) f(); else if (PK.includes(z)) G.STORY.later(20, g); }; G.STORY.later(n, g); },
      aim(x, y, n) { z.aim = [x, y, G.t, n]; },   /* 沒有標記、要玩家自己追的時候，每格叫一次，任務箭頭就指著那裡 */
      near(x, y, r) { z.aim = [x, y, G.t]; return Math.hypot(H.x - x, (H.y - y) * 1.4) < r * HH(y); }, cam(x, y) { G.CAMLOOK = x === undefined ? null : { x, y }; },
      /* 砍一下（柵欄、布捲、絲）：斬擊光痕＋震動 */
      cut(x, y, k) { H.face = x < H.x ? -1 : 1; try { G.YSK.ELFX.go(H, 'cross_cut', x, y - HH(y) * (k || 0.5), {}, 26); } catch (x2) {} SC.shake = Math.max(SC.shake || 0, 4); G.AU && G.AU.sfx && G.AU.sfx('hit'); },
      fx(u, c, p) { return play(u, c, p); },
      /* 一群小妖怪（用敵人圖站著，不會打人、不會被打）：回傳可改 x、y、tx、ty */
      pet(type, x, y, k, p) { if (/^(n|b|fx|tk)_/.test(type)) pre([type]); else G.ASSET.enemies([type]).catch(() => {}); const n = Object.assign({ x, y, pet: { type, k: k || 0.4 }, qsdraw: drawPet, name: '', deco: 1, hold: true, keep: 1, _evc: 1, _qsKeep: 1, face: H.x < x ? -1 : 1 }, p || {}); z.props.push(n); G.NPC.push(n); if (!n.name && !(p && (p.kin || p.dye))) standFor(n, type); return n; },
      /* 一條拉緊的絲：圖沿兩點拉長；a、b＝[x, y] 或回傳位置的函式；y＝前後順序 */
      line(src, a, b, p) { const k = 'zs_' + src.replace(/\W/g, '_'); G.ASSET.img(k, src).catch(() => {}); const at = v => (typeof v === 'function' ? v() : v), n = Object.assign({ x: at(a)[0], y: Math.max(at(a)[1], at(b)[1]), qsdraw: lineDraw, a, b, at, im: k, th: 0.09, name: '', deco: 1, hold: true, keep: 1, _evc: 1, _qsKeep: 1 }, p || {}); z.props.push(n); G.NPC.push(n); return n; },
      /* 清場／恢復（不清場開始的現場，演到一半才要安靜）；here＝這些名字的人（或妖怪）已經在畫面上，對話時不另外生 */
      hush(on) { on = on !== false; if (z.q0 === on) return; z.q0 = on; quiet(on); }, here(...names) { z.here = (z.here || []).concat(names); },
      /* 讓 pet、prop 走過去（不管路面）；到了叫 cb */
      go(n, x, y, cb, spd) { S.walk({ n, q: [] }, x, y, cb, spd); },
      /* 淡出離開：往 dir 走幾步，邊走邊淡 */
      off2(n, dir, cb, d) { const k = HH(n.y), x = n.x + (dir || (H.x < n.x ? 1 : -1)) * k * (d || 2.2); S.go(n, x, n.y, null, 1.3); let q = 1; const f = S.every(() => { q -= 1 / 90; n.a = Math.max(0, q); if (q <= 0) { S.off(f); S.drop(n); cb && cb(); } }); },
      /* r3.847.0：巡守——L=[{ h 人（who 或 pet）, a:[x,y], b:[x,y], sp 速度, stop 到頭停幾格 }]，來回走、前面一圈燈光；主角走進光裡＝被看到，說完 o.caught(第幾次) 就退回 o.safe（陣列或函式）。回傳 { stop } */
      sneak(L, o) { const G9 = L.map(g => Object.assign({ to: g.b, d: [Math.sign(g.b[0] - g.a[0]) || 1, 0] }, g)); let cd = 0, cnt = 0; pre(['x2_boss']);
        const f = S.every(() => { for (const g of G9) { const n = g.h.n || (g.h.qsdraw ? g.h : null); if (!n) continue; const k = HH(n.y);
              if (g.wt > 0) { g.wt--; n.st = 'idle'; n.tx = undefined; } else { const dx = g.to[0] - n.x, dy = g.to[1] - n.y, d = Math.hypot(dx, dy), v = (g.sp || 1) * SC.depth(n.y); if (d <= v) { g.to = g.to === g.a ? g.b : g.a; g.wt = g.stop === undefined ? 36 : g.stop; } else { g.d = [dx / d, dy / d]; if (!G.goStep(n, g.to[0], g.to[1], v)) { n.x += dx / d * v; n.y += dy / d * v; } n.st = 'walk'; n.tx = g.to[0]; n.ty = g.to[1]; n.spd = 0; if (Math.abs(dx) > 3) n.face = Math.sign(dx); } }
              g.ex = n.x + g.d[0] * k * 0.72; g.ey = n.y + g.d[1] * k * 0.5; g.r = (g.R || o.r || 0.62) * k; if (S.t % 30 === 0) play('x2_boss', 'fx_warn_circle', { x: g.ex, y: g.ey, size: g.r * 2.1, by: 'w', sy: 0.5, tpf: 5, loop: 1, layer: 'g', a: 0.5, tint: o.tint || '255,214,120', at: () => [g.ex, g.ey, 0] }); }
          if (o.off && o.off()) return; if (cd > 0) { cd--; return; } const w = G9.find(g => g.ex && Math.hypot(H.x - g.ex, (H.y - g.ey) * 1.7) < g.r); if (!w) return; cd = 90; cnt++; S.say(o.caught(cnt, w), () => { const p = typeof o.safe === 'function' ? o.safe() : o.safe; S.smoke(H.x, H.y, 1); H.x = p[0]; H.y = p[1]; S.smoke(H.x, H.y, 0.8); o.back && o.back(cnt); }); }); z.snk = G9; return { stop() { S.off(f); }, L: G9 }; },
      /* r3.847.0：持續畫在地面（g）或最上層（o）；收場自動停 */
      draw(layer, f) { const h = persist(layer, f); S.onEnd(() => h.off()); return h; },
      /* 晚上的燈光：at＝[x, y] 或回傳位置的函式；r＝半徑（幾個人高）、a＝亮度 */
      lamp(at, r, a) { const tx = S._ltx || (S._ltx = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,214,150,1)'); q.addColorStop(.18, 'rgba(255,186,104,.62)'); q.addColorStop(.5, 'rgba(255,150,70,.2)'); q.addColorStop(1, 'rgba(255,130,50,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return c; })());
        return S.draw('o', c => { const p = typeof at === 'function' ? at() : at; if (!p) return; const R9 = HH(p[1]) * (r || 2) * (1 + 0.035 * Math.sin(G.t * 0.13 + p[0])); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a || 0.55; c.drawImage(tx, p[0] - R9, p[1] - R9, R9 * 2, R9 * 2); }); },
      img(src) { const k = 'zs_' + src.replace(/\W/g, '_'); G.ASSET.img(k, src).catch(() => {}); return () => G.IMG[k]; },
      noTide() { if (!G.TIDEOFF) return; G.TIDEOFF(1); S.onEnd(() => G.TIDEOFF(0)); },
      /* r3.847.0：漫上來的海水——右緣（浪頭）在 w.x，直接改 w.x 就前進後退；y0、y1＝上下範圍 */
      sea(x, y0, y1) { pre(['b_kappa', 'b_gd_jorm', 'fx_common']); const w = { x, y0, y1, a: 1 }, im = S.img('a/p/objs/tide_sheet.webp');
        S.draw('g', c => { const m = im(); if (!m || w.x < 4) return; const X = w.x + Math.sin(G.t * 0.035) * 9, W = Math.max(m.width, X + 60); c.globalAlpha = w.a; c.drawImage(m, X - W, y0, W, y1 - y0); });
        S.every(() => { if (w.x > 60 && S.t % 26 === 0) { const y = y0 + 30 + Math.random() * (y1 - y0 - 50), k = HH(y); play('b_kappa', 'kappataisho_tide_wave', { x: w.x - 20, y, size: k * 1.5, by: 'w', anc: 'b', tpf: 5, a: 0.85, at: u => [w.x - 34 + Math.min(18, u * 0.6), y, 0] }); } }); return w; },
      /* r3.847.0：有東西會被搶——敵人貼近主角就搶走一件往 o.exit 跑；打倒他就拿回來，跑掉就少一件，最後一件搶不走。o：{ foes, m 一次幾隻, left 件數, exit:[x, y], carry:[圖, 寬], title, sub, got, back, lost }；cb(剩幾件) */
      loot(o, cb) { const c = { left: o.left, list: [], on: 0 }, tgt = { lure: 1, kind: 'flee', x: o.exit[0], y: o.exit[1], st: 'ok', hp: 1, hpMax: 1, id: 'flee' }, im = S.img(o.carry[0]);
        G.ASSET.enemies([].concat(o.foes)).catch(() => {}).then(() => { if (Z !== z) return; c.list = spawnRing([].concat(o.foes), o.m || 3, H.x, H.y, lvNow(), { front: o.front, dist: HH(H.y) * 3 }); c.on = 1; G.UI.banner(o.title, o.sub || ''); });
        const h = S.draw('o', q => { const m = im(); if (m) for (const e of c.list) if (alive(e) && e._got) { const w = HH(e.y) * (o.carry[1] || 0.4), b = w * m.height / m.width; q.drawImage(m, e.x - w / 2, e.y - HH(e.y) * 1.0 * Math.max(1, e.ratio || 1) - b, w, b); } });
        const f = S.every(() => { if (!c.on) return; lureTick(c.list); for (const e of c.list.slice()) { if (!alive(e)) { c.list = c.list.filter(x => x !== e); if (e._got) G.UI.toast(o.back || '搶回來了'); continue; }
              const k = HH(e.y); if (!e._got) { if (!(e._aggT > 0) && e.cd > 0 && G.t % 2) e.cd++;   /* 牠們是來搶東西的：沒被打的時候出手慢一半 */
              if (c.left - c.list.filter(x => x._got).length > 1 && Math.hypot(e.x - H.x, (e.y - H.y) * 1.4) < k * (0.95 + Math.max(0, (e.ratio || 1) - 1) * 0.6) && (e._tc = (e._tc || 0) + 1) > 26) { e._got = 1; e._flee = tgt; e._aggT = 0; e.tgO = null; G.UI.toast(o.got || '被搶走一件！'); } else { const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy); if (!(e.delay > 0)) e._tn = (e._tn || 0) + 1; if (d > k * (e._tn > 200 ? 0.6 : 3) && !(e.delay > 0) && (e.st === 'walk' || e.st === 'idle')) { const v = 1.6 * SC.depth(e.y), nx = e.x + dx / d * v, ny = e.y + dy / d * v; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } else if (SC.walkable(nx, e.y)) e.x = nx; e.face = Math.sign(dx) || e.face; e.st = 'walk'; } } continue; }   /* 離太遠會發呆的自己走過來；過幾秒還沒搶到就貼上來搶（站遠遠放招的、個子大的也會搶） */
              if (e._aggT > 0 || e.delay > 0 || e.stun > 0 || e.st === 'hurt') e._lootX = undefined;   /* 被打到就停下來，之後從那裡再跑 */
              else { if (e._lootX === undefined) { e._lootX = e.x; e._lootY = e.y; }   /* 搶到就只顧著跑：位置、姿勢都由這裡決定，不再回頭出手 */
                if (e.mv) { try { G.BOSS.api.end(e); } catch (x) {} e.mv = null; } e.cd = Math.max(e.cd || 0, 30); if (e.st !== 'walk') { e.st = 'walk'; e.t = 0; }
                const dx = tgt.x - e._lootX, dy = tgt.y - e._lootY, d = Math.hypot(dx, dy) || 1, v = 1.7 * SC.depth(e._lootY), nx = e._lootX + dx / d * v, ny = e._lootY + dy / d * v * 0.8; if (SC.walkable(nx, ny)) { e._lootX = nx; e._lootY = ny; } else if (SC.walkable(nx, e._lootY)) e._lootX = nx; else if (SC.walkable(e._lootX, ny)) e._lootY = ny; e.x = e._lootX; e.y = e._lootY; e.face = Math.sign(dx) || e.face; }
              if (Math.hypot(e.x - tgt.x, (e.y - tgt.y) * 1.4) < k * 0.9 * Math.max(1, e.ratio || 1)) { c.left--; c.list = c.list.filter(x => x !== e); S.smoke(e.x, e.y, 1.3); e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 99; G.UI.toast(o.lost || '跑掉了'); } }
          if (!c.list.length) { S.off(f); h.off(); cb(c.left); } }); return c; },
      /* 叫一批敵人出來，規則由這場戲自己管（cb 收到敵人陣列）；L 同 drive */
      mob(L, cb, o) { G.ASSET.enemies(L.map(q => q.t)).catch(() => {}).then(() => { if (Z !== z) return; const out = [];
          for (const q of L) { const A = q.at ? [own(() => G.spawnOni(q.at[0], q.at[1], q.dl || 14, lvNow(), q.t))].filter(Boolean) : spawnRing([q.t], q.n || 1, H.x, H.y, lvNow(), Object.assign({ dist: 300 }, o || {})); for (const e of A) { e._qstg = 1; e._seenT = G.t; e._lure = 0; e.noDrop = 1; if (q.k) e.ratio *= q.k; if (q.name) { e.nmE = q.name; e.name = q.name; } if (q.hp) e.hp = e.hpMax = Math.round(e.hpMax * q.hp); out.push(e); } }
          cb && cb(out); }); },
      /* 敵人直接退場（煙） */
      off3(e) { if (!alive(e)) return; S.smoke(e.x, e.y, 1.1); e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 99; },
      /* 一直打下來的雷（kind:'fire'＝火）：地上先亮一圈，站在裡面會被打到。at()＝這一下打哪裡；onHit(x, y)。回傳 { stop } */
      strike(o) { let c = o.first || 0, h = 0, p = null; const w = o.warn || 58, fire = o.kind === 'fire', R9 = o.r || 1; pre(['x2_boss', 'fx_common', 'b_gd_eqfx']);
        const f = S.every(() => { if (o.off && o.off()) return; if (h > 0) { if (--h) return; const [x, y] = p, k = HH(y); if (fire) { play('fx_common', 'skill_fire_ground_a', { x, y, size: k * 2.4, by: 'w', anc: 'b', tpf: 3, add: 1 }); play('fx_common', 'skill_fire_ball_b', { x, y: y - k * 0.6, size: k * 1.7, by: 'w', tpf: 3, add: 1 }); } else { play('fx_common', 'skill_lightning_strike_a', { x, y, size: k * 2.8, by: 'h', anc: 'b', tpf: 2, add: 1 }); play('b_gd_eqfx', 'fx_thunder_hit', { x, y: y - k * 0.2, size: k * 1.3, by: 'w', tpf: 2, add: 1 }); }
              play('x2_core', 'fx_dust', { x, y, size: k * 1.4, by: 'w', tpf: 3, a: 0.7, layer: 'g' }); SC.shake = Math.max(SC.shake || 0, 4); G.AU && G.AU.sfx && G.AU.sfx('heavy'); if (Math.hypot(H.x - x, (H.y - y) * 1.5) < k * R9 && G.hurtHero) try { G.hurtHero(Math.round((H.hpMax || 100) * (o.dmg || 0.08)), x); } catch (x2) {} for (const e of G.E) if (alive(e) && !e.ally && Math.hypot(e.x - x, (e.y - y) * 1.5) < k * R9) try { G.damageOni(e, 1.2, true); } catch (x2) {} o.onHit && o.onHit(x, y); return; }
            if (++c < (o.every || 120)) return; c = 0; p = o.at(); if (!p) return; h = w; const k = HH(p[1]); play('x2_boss', 'fx_warn_circle', { x: p[0], y: p[1], size: k * 2 * R9, by: 'w', sy: 0.45, tpf: 6, loop: Math.ceil(w / 6), layer: 'g', a: 0.9, tint: fire ? '255,150,60' : '255,225,120' }); });
        return { stop() { S.off(f); } }; },
      /* 排成一排跟著主角走過的路：add（pet 或 who）；o.gap＝間隔幾個人高 */
      train(o) { o = o || {}; const P = [], L = [], gap = o.gap || 0.55; const f = S.every(() => { const a = P[0]; if (!a || Math.hypot(H.x - a[0], H.y - a[1]) >= 4) { P.unshift([H.x, H.y]); if (P.length > 500) P.pop(); }
            L.forEach((it, i) => { const n = it.n || (it.qsdraw || it.qsimg ? it : null); if (!n || n._stay || n._dupX) return; const k = HH(H.y), q = P[Math.min(P.length - 1, Math.round((i + 1) * gap * k / 4))], dx = q[0] - n.x, dy = q[1] + 2 - n.y, d = Math.hypot(dx, dy), v = Math.min(d, (d > k * 2.5 ? 4.4 : 3.1) * SC.depth(n.y), Math.max(0.5, d * 0.15)), go = G.AMB.gait(n, d, 4, k * 0.2); if (go && d > 0.5) { if (!G.goStep(n, n.x + dx, n.y + dy, v)) { n.x += dx / d * v; n.y += dy / d * v; } if (Math.abs(dx) > 1.5) n.face = Math.sign(dx) * (n.nat || 1); } n.st = go ? 'walk' : 'idle'; if (n.pet) { if (!n._act9) n.act = go ? 'walk' : 'idle'; } else { n.hold = !go; n.tx = q[0]; n.ty = q[1]; n.spd = 0; } }); });
        return { L, add(h) { L.push(h); return h; }, rm(h) { const i = L.indexOf(h); if (i >= 0) L.splice(i, 1); }, stop() { S.off(f); } }; },
      /* 岔路：W=[{ L 到路口說的話, P:[[x, y, 名稱, 對不對], …], set() 佈置 }]；走錯＝回到同一個路口，說 o.wrong(第幾次)。o.start＝每個路口從哪裡走進來 */
      forks(W, o, cb) { let i = 0, bad = 0; const [sx, sy] = o.start, put = first => { const w = W[i]; w.set && w.set(i); const rm = () => w.P.forEach((_, j) => S.rm('fk' + j));
            S.say(first ? w.L : null, () => w.P.forEach(([x, y, nm, ok], j) => S.pt('fk' + j, x, y, nm, () => { rm(); S.fade(() => { w.clr && w.clr(); H.x = sx; H.y = sy; H.face = 1; if (ok) i++; else bad++; }, () => { if (!ok) return S.say(o.wrong(bad), () => put(0)); if (i >= W.length) return cb(bad); put(1); }); }, { obj: null, free: 1 }))); };
        put(1); },
      /* 老朋友站在旁邊一起打（281 MALLY，不會倒）；收場自動收掉。o：{ hk 體型, rg 遠程, cl 動作對照, nat, atkK } */
      ally(name, u, x, y, o) { pre([u]); const s = G.MALLY.spawn(Object.assign({ map: z.map, u, x, y, lv: Math.max(lvNow(), (G.RPG.d().lv || 1) - 2), hpK: 5, atkK: 1.1, leash: G.HERO_H * 10, name }, o || {})); S.here(name); if (!s) return null; s.face = H.x < x ? -1 : 1; S.onEnd(() => S.unally(s)); return s; },
      /* 頭目級的老朋友（59 STAGEPUT 找得到圖的）站在旁邊一起打：走近最近的敵人，做一次招式動作，放一個招式特效。
       * o：{ idle, walk, atk 動作名（正規式也可以）, rg 遠程, every 幾格一次, dmg, fx(e, n) 特效 }；回傳 star 的把手 */
      friend(name, x, y, o) { o = o || {}; const h = S.star(name, x, y, { face: H.x < x ? -1 : 1 }), x0 = x, y0 = y; S.here(name); let cd = 50, act = 0, tg = null, dur = 40; const find = (u, re) => !re ? null : u.act[re] || (re.test ? u.act[Object.keys(u.act).filter(k => re.test(k)).sort((a, b) => a.length - b.length)[0]] : null);
        h.off = () => { S.off(f); const n = h.n; if (n) { S.smoke(n.x, n.y, 1.6); S.drop(n); } h.n = null; };
        const f = S.every(() => { const n = h.n, u = n && n.u; if (!u) return; if (!n._fi) { n._fi = 1; n._idle = find(u, o.idle) || n._idle; n._walk = find(u, o.walk) || n._walk; n._atk = find(u, o.atk) || n._idle; n.clip = n._idle; } const k = HH(n.y), go = (tx, ty) => { const dx = tx - n.x, dy = ty - n.y, d = Math.hypot(dx, dy); if (d < 6) { n.clip = n._idle; return 1; } const v = Math.min(d, (d > k * 4 ? 3.8 : 2.4) * SC.depth(n.y)); if (Math.abs(dx) > 2) n.face = Math.sign(dx); if (!G.goStep(n, tx, ty, v)) { n.x += dx / d * v; n.y += dy / d * v * 0.8; } n.clip = n._walk; };
            if (act > 0) { act--; if (act === (dur >> 1) && alive(tg)) { try { G.damageOni(tg, o.dmg || 2.2, true, false, { party: { face: n.face } }); } catch (x2) {} if (o.fx) try { o.fx(tg, n); } catch (x2) {} } if (!act) n.clip = n._idle; return; }
            let e = null, bd = 1e9; for (const q of G.E) { if (!alive(q) || q.ally || q.train || q.delay > 0) continue; const d = Math.hypot(q.x - n.x, (q.y - n.y) * 1.4); if (d < bd) { bd = d; e = q; } }
            if (!e) return go(x0, y0); n.face = e.x < n.x ? -1 : 1; if (cd > 0) cd--; if (bd < k * (o.rg ? 6 : 1.9)) { n.clip = n._idle; if (cd <= 0) { cd = o.every || 80; tg = e; dur = act = Math.max(24, Math.min(80, Math.round((G.ANIM.dur(n._atk) || 600) / 16.7))); n.clip = n._atk; n.t0 = G.t; } } else go(e.x - n.face * k * (o.rg ? 3.4 : 1.2), e.y + 4); });
        return h; },
      unally(s) { const L = G.MALLY.list, i = L.indexOf(s); if (i < 0) return; L.splice(i, 1); if (SC.id === z.map) play('x2_core', 'fx_smoke', { x: s.x, y: s.y - HH(s.y) * 0.4, size: HH(s.y) * 1.6, by: 'w', tpf: 3, a: 0.7 }); },
      /* r3.847.0：帶路——n（who、pet、prop）照 P=[[x, y, 停幾格, 到了做什麼], …] 一站一站走；主角太遠（o.far）停下來等；o.near＝太近就停住（裝不動），退開才繼續 */
      lead(h, P, o, cb) { o = o || {}; let i = 0, wt = 0; const f = S.every(() => { const n = h.n || (h.qsdraw || h.qsimg ? h : null); if (!n) return; if (n._pause) return; const k = HH(n.gy || n.y), gy = n.gy || n.y, d = Math.hypot(H.x - n.x, (H.y - gy) * 1.4) / k, rest = () => { n.moving = 0; n.st = 'idle'; n.tx = undefined; }; if (d > 2.4) z.aim = [n.x, gy, G.t]; else if (!o.near) { const e = P[P.length - 1]; z.aim = [e[0], e[1], G.t]; }   /* 跟得上就指他要帶去的地方 */
          if (o.near && (d < o.near || (n._shy && d < o.near + 0.5))) { n._nt = (n._nt || 0) + 1; if (n._nt < (o.wait || 150)) { rest(); if (!n._shy) { n._shy = 1; o.onNear && o.onNear(); } return; } } else { n._nt = 0; n._shy = 0; }   /* 站在旁邊不動：等 2.5 秒牠就自己走開（原本會一直停著） */
          if (d > (o.far || 4.5)) { rest(); if (!n._far) { n._far = 1; o.onFar && o.onFar(); } return; } if (n._far && d > (o.far || 4.5) * 0.7) { rest(); return; } n._far = 0; if (wt > 0) { wt--; rest(); return; }
          const q = P[i], dx = q[0] - n.x, dy = q[1] - gy, D = Math.hypot(dx, dy), v = (o.spd || 1.1) * SC.depth(gy); n.moving = 1; if (Math.abs(dx) > 2) n.face = Math.sign(dx); if (D <= v) { n.x = q[0]; n[n.gy ? 'gy' : 'y'] = q[1]; i++; wt = q[2] || 0; rest(); if (q[3]) q[3](); if (i >= P.length) { S.off(f); cb && cb(); } return; }
          if (n.gy || !G.goStep(n, q[0], q[1], v)) { n.x += dx / D * v; n[n.gy ? 'gy' : 'y'] += dy / D * v; } n.st = 'walk'; n.tx = q[0]; n.ty = q[1]; if (h.n) n.spd = 0; }); return { stop() { S.off(f); }, get i() { return i; } }; },
      /* r3.847.0：這段戲的天色（217 MAPFX.sky）：{ night:1 入夜／0 天亮, rain:1 }；雨收場就停，時間照常走 */
      sky(o) { if (!G.MAPFX || !G.MAPFX.sky) return; G.MAPFX.sky(o); if (!z.sky) { z.sky = 1; S.onEnd(() => G.MAPFX.sky(null)); } },
      /* r3.847.0：全黑一下再亮（中間換佈景、換位置） */
      /* 主角自己走過去（用搖桿的走法，腳步、轉身都跟平常一樣）；走不到就在原地，照樣叫 cb */
      me(x, y, cb) { let n = 0, st = 0, px = H.x, py = H.y; const q = SC.snap ? SC.snap(x, y, 'walk', 90) || [x, y] : [x, y], f = S.every(() => { const dx = q[0] - H.x, dy = q[1] - H.y, d = Math.hypot(dx, dy * 1.2); n++; if (Math.hypot(H.x - px, H.y - py) < 0.3) st++; else st = 0; px = H.x; py = H.y;
          if (d < 9 || n > 420 || st > 40) { G.IN.stick = null; S.off(f); cb && cb(); return; } const k = 30 / Math.max(1, d) * Math.min(1, 0.45 + d / 60); G.IN.stick = { id: -1, ox: -999, oy: -999, x: -999 + dx * k, y: -999 + dy * k }; }); S.onEnd(() => { if (G.IN.stick && G.IN.stick.id === -1) G.IN.stick = null; }); return f; },
      /* 只留這場戲的人：其他人（居民、夥伴、小雪）先不出現，收場放回原位。keep＝要留下的名字 */
      alone(keep) { const K = [].concat(keep || []), L = [], PY = G.PARTY, hide = () => { for (const n of G.NPC) { if (z.ppl.includes(n) || z.props.includes(n) || !(n.x > -900) || n._keepsake || K.includes(n.name) || !(n.amb || n.npc || n.anim || (n.u && !n.qsimg && !n.qsdraw))) continue; if (!L.some(r => r[0] === n)) L.push([n, n.x, n.y]); n.x = -9999; } };
        hide(); let on = 1; S.every(() => { if (on && z.t % 5 === 0) hide(); }); if (PY) { const a0 = PY.away; PY.away = Object.assign({}, a0 || {}); for (const id of PY.slots()) if (id && !K.includes(id)) PY.away[id] = 1; PY.sync(); S.onEnd(() => { PY.away = a0; PY.sync(); for (const P of PY.list) if (Math.hypot(P.x - H.x, P.y - H.y) > 300) { P.x = H.x - 40; P.y = H.y + 6; } }); }
        if (G.AMB) G.AMB.bubs = []; let bk = 0; const back = () => { if (bk) return; bk = 1; on = 0; for (const [n, x, y] of L) if (G.NPC.includes(n) && !(n.x > -900)) { n.x = x; n.y = y; } }; S.onEnd(back); return back; },
      fade(mid, cb, col, hold) { z.fd = { t: 0, mid, cb, col, hold }; },   /* col＝不是黑的（出口的白光）；hold＝蓋滿以後不退，直到換圖 */
      /* r3.847.0：換佈景（走進屋子裡）：bg(圖檔)；bg() 換回來；收場自動換回來 */
      bg(src) { const put = im => { if (Z !== z && src) return; SC.img = im; if (G.MMAP) G.MMAP.id = null; }; if (!z.bg0) { z.bg0 = SC.img; S.onEnd(() => { if (SC.id === z.map && z.bg0) put(z.bg0); }); } if (!src) return put(z.bg0); return G.ASSET.img('zbg_' + src.replace(/\W/g, '_'), src).then(put).catch(() => {}); },
      /* r3.847.0：街上清空——原本的路人先離開，收場再回來 */
      empty() { const out = G.AMB.list.filter(n => !n._evc && !n.follow); if (!out.length) return; G.AMB.list = G.AMB.list.filter(n => !out.includes(n)); G.NPC = G.NPC.filter(n => !out.includes(n));
        S.onEnd(() => { if (SC.id !== z.map) return; for (const n of out) { if (!G.AMB.list.includes(n)) G.AMB.list.push(n); if (!G.NPC.includes(n)) { n.alpha = 0; G.NPC.push(n); } } }); },
      /* 原本就站在這張圖上的同名人物先收到畫面外（這場戲自己會放一位），收場放回去 */
      hide(...names) { const L9 = [...new Set((G.NPC || []).concat(G.AMB && G.AMB.list || []))].filter(n => n && names.includes(n.name) && n.x > -900 && !n._evc); for (const n of L9) { n._hx9 = n.x; n.x = -9999; } if (L9.length) S.onEnd(() => { for (const n of L9) if (n.x < -900) n.x = n._hx9; }); },
      onEnd(f) { (z.ends = z.ends || []).push(f); },   /* 收場（做完、換圖）一定會跑 */
      smoke(x, y, k) { play('x2_core', 'fx_smoke', { x, y: y - HH(y) * 0.3, size: HH(y) * (k || 1.2), by: 'w', tpf: 3, a: 0.75 }); },
      end() { if (Z !== z) return; const d = o.done; sceneEnd(); d && d(); } };
    preObj(run); if (z.q0) quiet(true); ownOff(); run(S); return S; }
  /* 戲裡後面才出現的物件圖先載好（照程式裡寫的 OBJ('…')、OB2('…')、完整路徑找），不會換上去的時候空一下 */
  const PO = {}; function preObj(run) { const t = String(run), add = src => { if (PO[src]) return; PO[src] = 1; G.ASSET.img('zs_' + src.replace(/\W/g, '_'), src).catch(() => {}); }; let m; const r1 = /\b(OBJ|OB2)\('([a-z0-9_]+)'\)/g, r2 = /'(a\/p\/objs\/[a-z0-9_]+\.webp)'/g; while ((m = r1.exec(t))) add('a/p/objs/' + (m[1] === 'OBJ' ? 'obj_' : '') + m[2] + '.webp'); while ((m = r2.exec(t))) add(m[1]); }
  function lineDraw(n) { const im = G.IMG[n.im]; if (!im) return; const A = n.at(n.a), B = n.at(n.b), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy); if (L < 2) return; const h = n.th * HH(n.y) * (1 + 0.12 * Math.sin(G.t * 0.5)), sw = Math.min(im.width, im.height * L / h); const c = G.ctx; c.save(); c.translate(A[0], A[1]); c.rotate(Math.atan2(dy, dx)); for (let x = 0; x < L; x += sw * h / im.height) { const w = Math.min(L - x, sw * h / im.height); c.drawImage(im, 0, 0, w * im.height / h, im.height, x, -h / 2, w + 0.5, h); } c.restore(); }
  function sceneEnd() { const z = Z; if (!z) return; Z = null; endT = G.t; sceneKill(z); }
  function sceneKill(z) { for (const f of z.ends || []) try { f(); } catch (x) { console.warn('scene end', x); } linger(z); G.NPC = G.NPC.filter(n => !z.props.includes(n)); G.CAMLOOK = null; const Q = G.QST; Q.marks = Q.marks.filter(m => !m._z); if (G.HUB && G.HUB.marks) G.HUB.marks = G.HUB.marks.filter(m => !m._z); if (z.q0 && SC.id === z.map) quiet(false); }
  /* 演戲的人沒在打的：妖怪靠近 150 內就往後退，清乾淨 1 秒後走回原位。坐著躺著的（lock、別的動作）、跟著走的、正在走位的、自己會打的（armed）不動 */
  function shy(z) { const E = G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train && !(e.delay > 0)); if (E.length) z.shT = z.t; for (const n of z.ppl) { if (!n.u || n.pet || n.qsdraw || n.armed || n.follow || !(n.x > -900)) continue; const m = z.mv.find(k => k.n === n); if (m && !m.shy) { n._shy = null; continue; } if (!n._shy && (n.lock || (n.act && n.act !== 'idle' && n.act !== 'dialogue'))) continue;
      let b = null, bd = 150; for (const e of E) { const d = Math.hypot(e.x - n.x, (e.y - n.y) * 1.4); if (d < bd) { bd = d; b = e; } }
      if (b) { if (m) continue; const a0 = Math.atan2((n.y - b.y) * 1.4, n.x - b.x || 1); let q = null; for (const t of [0, 0.7, -0.7, 1.4, -1.4]) { const x = n.x + Math.cos(a0 + t) * 130, y = n.y + Math.sin(a0 + t) * 70; if (SC.walkable(x, y) && x > 30 && x < SC.def.w - 30) { q = [x, y]; break; } } if (!q) continue; if (!n._shy) n._shy = [n.x, n.y]; z.mv.push({ n, x: q[0], y: q[1], spd: 2.6, shy: 1, cb: () => { n.face = b.x < n.x ? -1 : 1; } }); }
      else if (n._shy && !m && z.t - (z.shT || 0) > 60) { const h = n._shy; if (Math.hypot(h[0] - n.x, h[1] - n.y) < 12) n._shy = null; else z.mv.push({ n, x: h[0], y: h[1], spd: 2, shy: 1, cb: () => { n._shy = null; n.face = H.x < n.x ? -1 : 1; } }); } } }
  function sceneStep() { if (HR.length || G.t % 30 === 0) hrStep(); lingerStep(); parkStep(); const z = Z; if (!z) return; if (SC.id !== z.map) return sceneEnd(); if (G.mode !== 'play') return;
    if (z.t % 30 === 0) { for (const n of z.ppl) { if (G.AMB && !G.AMB.list.includes(n)) G.AMB.list.push(n); if (!G.NPC.includes(n)) G.NPC.push(n); } for (const n of z.props) if (!G.NPC.includes(n)) G.NPC.push(n); if (z.q0) SC.auto = false; }
    if (z.fd) { const d = z.fd; d.t++; if (d.t === 26) { d.mid && d.mid(); } if (d.hold && d.t >= 30) { d.t = 30; const f = d.cb; d.cb = null; f && f(); return; } if (d.t >= 64) { z.fd = null; d.cb && d.cb(); } return; }
    if (G.DLG.active()) return; z.t++; if (z.t % 6 === 0) shy(z);
    for (const m of z.mv.slice()) { const n = m.n; if (n._dupX && !(n.x > -900)) { n._dupX = [m.x, m.y]; z.mv = z.mv.filter(k => k !== m); m.cb && m.cb(); if (Z !== z) return; continue; }   /* 同一個人重複、先收在畫面外的那位：不用走，直接算到了（原本從畫面外一路走回來，變成兩個） */ const dx = m.x - n.x, dy = m.y - n.y, d = Math.hypot(dx, dy), sp = m.spd * SC.depth(n.y); n.st = 'walk'; n.tx = m.x; n.ty = m.y; n.spd = 0; if (Math.abs(dx) > 2) n.face = Math.sign(dx);
      if (n._walk) n.clip = d <= sp + 0.5 ? n._idle : n._walk; if (d <= sp + 0.5) { n.x = m.x; n.y = m.y; n.st = 'idle'; n.spd = n._sp || 0.6; z.mv = z.mv.filter(k => k !== m); m.cb && m.cb(); } else if (!G.goStep(n, m.x, m.y, sp)) { n.x += dx / d * sp; n.y += dy / d * sp; } if (Z !== z) return; }
    for (const f of z.fns.slice()) { f(); if (Z !== z) return; } }

  /* ---------- 同行的人（換圖也跟著）----------
   * mate({ name, pid, u 人物圖 | pet:[圖集或妖怪, 大小, { idle, run, nat }], maps 圖號陣列或正規式, when(), gap, at() 第一次出現在哪裡, stand:[動作, 第幾格] 站著的樣子, atk 會幫忙打（見 mateHit） }) → { h 可以直接給 S.walk／S.bub／S.say 用, hold＝1 站著等 }
   * when() 成立時在主角身邊出現、一路跟著；現場戲可以叫他走開（S.walk）、站住（hold），那場戲收掉後自動再跟上。when() 不成立＝留在原地，離開畫面才收。 */
  const MATES = [], TICK = [];   /* TICK：每格跑一次，回傳 false 就停（不要用 STORY.later(1) 一直接自己，同一格會跑不完） */
  function mate(o) { const m = { o, n: null, map: null, wait: 0, hold: 0, h: { q: [], name: o.name, get n() { return m.n; }, set n(v) { } } }; m.has = () => !!m.n && SC.id === m.map; MATES.push(m); return m; }
  const mateOn = m => { const M = m.o.maps; try { return (M.test ? M.test(SC.id) : M.includes(SC.id)) && !!m.o.when(); } catch (x) { return false; } };
  function mateNew(m) { const o = m.o, k = HH(H.y), g = (o.gap || 0.62) * k, at = o.at && o.at(), p = at || snap(H.x - (H.face || 1) * g, H.y + 6, 160), set = n => { m.n = n; n.face = H.face || 1; for (const f of m.h.q) f(n); m.h.q.length = 0; };
    if (o.pet) { const [type, kk, c] = o.pet; if (/^(n|b|fx)_/.test(type)) pre([type]); else G.ASSET.enemies([type]).catch(() => {}); const n = { x: p[0], y: p[1], pet: { type, k: kk || 0.5 }, qsdraw: drawPet, _c: c || {}, name: o.name, pid: o.pid, deco: 1, hold: true, keep: 1, _evc: 1, _qsKeep: 1, _mate: 1, st: 'idle', face: 1 }; G.NPC.push(n); return set(n); }
    m.wait = 1; const id = SC.id; G.AMB.add(o.u, p[0], p[1], { name: o.name, pid: o.pid, ...(o.r ? { r: o.r } : {}), hold: true, noMerge: 1, _evc: 1, _qsKeep: 1, keep: 1, noAct: 1, qnew: 1, march: 1, _mate: 1, follow: true }).then(n => { m.wait = 0; if (!n) return; if (SC.id !== id) return rmv(n); if (G.DLG.active() || G.t - (m.mt || 0) < 90) n.alpha = 1;   /* 剛進圖或正在對話：直接站好（對話中淡入會停住，人是透明的） */ n._sp = n.spd; n.spd = Math.max(0.95, n.spd || 0.6); n.pace = 0; if (o.stand && n.un.act[o.stand[0]]) n.un = Object.assign({}, n.un, { act: Object.assign({}, n.un.act, { idle: { loop: true, f: [n.un.act[o.stand[0]].f[o.stand[1]]] } }) }); lingerOut(o.name); set(n); }, () => { m.wait = 0; }); }
  /* 會打的同行者（鎌鼬長兄）：atk:{ act 出手動作, dmg, r 範圍（身高）, every 間隔格數, fx(x, y, 身高) }。主角附近有敵人就上前打，沒有就回到主角身邊 */
  function mateHit(m, n) { const a = m.o.atk, c = n._c, nat = c.nat || 1, k = HH(n.y), ok = e => alive(e) && !e.ally && !e.train && !(e.delay > 0); if (n._cd > 0) n._cd--;
    if (n._at > 0) { const t = n._tg, L = n._len; n._at--; n.fz = Math.min(n._nf - 1, Math.floor((1 - n._at / L) * n._nf));
      if (n._at === L >> 1 && t) { const x = t.x, y = t.y; if (a.fx) try { a.fx(x, y, k); } catch (x2) {} for (const e of G.E.slice()) if (ok(e) && Math.hypot(e.x - x, (e.y - y) * 1.6) < k * (a.r || 1)) try { G.damageOni(e, (a.dmg || 2) * (e.bb || e.boss ? 0.2 : 1), true, false, { party: { face: n.face * nat } }); } catch (x2) {} }
      if (!n._at) { n.fz = undefined; n.act = c.idle; n._tg = null; } return true; }
    let e = null, bd = 1e9; for (const q of G.E) { if (!ok(q) || Math.hypot(q.x - H.x, (q.y - H.y) * 1.4) > k * 6.5) continue; const d = Math.hypot(q.x - n.x, (q.y - n.y) * 1.4); if (d < bd) { bd = d; e = q; } }
    if (!e) return false; const s = e.x < n.x ? -1 : 1, tx = e.x - s * k * 1.0, ty = e.y + 4, dx = tx - n.x, dy = ty - n.y, d = Math.hypot(dx, dy); n.face = s * nat; n._go = 1;
    if (Math.abs(e.x - n.x) < k * 1.45 && Math.abs(e.y - n.y) < k * 0.35) { n.act = c.idle; n.st = 'idle'; n.tx = undefined; if (!(n._cd > 0)) { const u = G.ANIM.get(n.pet.type), r = u && u.act && u.act[a.act]; if (!r) return true; n._nf = r.f.length; n._len = Math.max(26, Math.min(60, Math.round((G.ANIM.dur(r) || 600) / 16.7))); n._at = n._len; n._tg = e; n._cd = a.every || 80; n.act = a.act; n.fz = 0; } return true; }
    const v = Math.min(d, 4.2 * SC.depth(n.y)); if (!G.goStep(n, n.x + dx, n.y + dy, v)) { n.x += dx / (d || 1) * v; n.y += dy / (d || 1) * v; } n.act = c.run; n.st = 'walk'; n.tx = tx; return true; }
  function mateStep() { for (const m of MATES) { if (m.map !== SC.id) { m.map = SC.id; m.mt = G.t; m.n = null; m.wait = 0; m.hold = 0; m.h.q.length = 0; }
      const on = mateOn(m); if (!on) { const n = m.n; if (n) { m.n = null; n._mate = 0; if (n.pet) LG.push({ n, m: null, map: SC.id }); else { n.follow = false; n.st = 'idle'; n._fz = -1; LG.push({ n, m: null, map: SC.id }); } } continue; }
      if (G.mode !== 'play' || SC.trans) continue; if (!m.n) { if (!m.wait) mateNew(m); continue; }
      const n = m.n, mv = Z && Z.mv.some(q => q.n === n); if (!Z) m.hold = 0;
      if (G.t % 30 === 0) { if (!G.NPC.includes(n)) G.NPC.push(n); if (!n.pet && !G.AMB.list.includes(n)) G.AMB.list.push(n); for (const q of G.NPC.slice()) if (q !== n && q.name === m.o.name && !q.deco && q.x > -900 && !(G.QST.marks || []).some(k => k.n === q || k.st === q)) { if (q.amb && !q._qsKeep) { hideFor(q, n); continue; }   /* 住在這裡的本人：他跟著走的時候先離開畫面，走完放回來 */ q.keep = 0; G.AMB.remove(q); G.NPC = G.NPC.filter(z => z !== q); } }
      if (!n.pet) { const f = !m.hold && !mv && !G.DLG.active(); if (n.follow !== f) { n.follow = f; if (!f && !mv) { n.st = 'idle'; n.tx = undefined; } } if (f) n.spd = Math.max(0.95, n._sp || 0.6); continue; }
      { const zz = (m.lift && !mv && !m.hold ? m.lift : 0) * HH(n.y); n.z = Math.abs(zz - (n.z || 0)) < 0.6 ? zz : (n.z || 0) + (zz - (n.z || 0)) * 0.16; }   /* lift＝浮在主角頭上（傘妖） */
      if (n._at && (mv || m.hold || G.DLG.active())) { n._at = 0; n.fz = undefined; }
      const c = n._c, nat = c.nat || 1; if (mv) { n.act = c.run; const d = Math.sign((n.tx || n.x) - n.x); if (d) n.face = d * nat; continue; }
      if (G.DLG.active()) { n.act = c.idle; n.st = 'idle'; continue; }
      if (m.o.atk && !m.hold && mateHit(m, n)) continue;
      const k = HH(n.y), tx = H.x - (H.face || 1) * k * (m.lift ? 0 : m.o.gap || 0.62), ty = H.y + 6, dx = tx - n.x, dy = ty - n.y, d = Math.hypot(dx, dy);
      if (m.hold || d < k * (m.lift ? 0.04 : n._go ? 0.12 : 0.42)) { n._go = 0; n.act = c.idle; n.st = 'idle'; n.tx = undefined; if (!m.hold) { const q = Math.sign(H.x - n.x); if (q && Math.abs(H.x - n.x) > 8) n.face = q * nat; } continue; }
      n._go = 1; if (d > k * 7) { n.x = tx; n.y = ty; continue; } const v = Math.min(d, (d > k * 2.2 || m.lift ? 4.6 : 2.9) * SC.depth(n.y)); if (!G.goStep(n, tx, ty, v)) { n.x += dx / d * v; n.y += dy / d * v; } n.act = c.run; n.st = 'walk'; n.tx = tx; if (Math.abs(dx) > 3) n.face = Math.sign(dx) * nat; } }

  /* ---------- 做完以後留在地圖上的東西 ----------
   * DECO.push({ map, when(), props:[[圖檔, x, y, 設定]…], lines:[[圖, 起點, 終點, 設定]…], who:[[人物圖, 名字, x, y, 台詞陣列, 設定]…], tick(格) })：進圖時符合條件就擺上去 */
  const DECO = []; let dOn = [];   /* r3.847.0：pets:[[妖怪或特效, x, y, 大小, 設定]…] */
  function decoOn(id) { dOn = []; for (const d of DECO) { if (d.map !== id) continue; let ok = false; try { ok = !!d.when(); } catch (x) { ok = false; } if (!ok) continue;
      const it = { d, L: (d.props || []).map(([src, x, y, p]) => { const k = 'zs_' + src.replace(/\W/g, '_'); G.ASSET.img(k, src).catch(() => {}); const n = Object.assign({ qsimg: k, x, y, base: 1, face: 1, name: '', deco: 1, hold: true, keep: 1, _qsKeep: 1 }, p || {}); G.NPC.push(n); return n; }) };
      for (const [src, A, B, p] of d.lines || []) { const k = 'zs_' + src.replace(/\W/g, '_'); G.ASSET.img(k, src).catch(() => {}); const n = Object.assign({ x: A[0], y: Math.max(A[1], B[1]), qsdraw: lineDraw, a: A, b: B, at: v => v, im: k, th: 0.09, name: '', deco: 1, hold: true, keep: 1, _qsKeep: 1 }, p || {}); G.NPC.push(n); it.L.push(n); }
      for (const [type, x, y, k, p] of d.pets || []) { if (/^(n|b|fx)_/.test(type)) pre([type]); else G.ASSET.enemies([type]).catch(() => {}); const n = Object.assign({ x, y, pet: { type, k: k || 0.4 }, qsdraw: drawPet, name: '', deco: 1, hold: true, keep: 1, _qsKeep: 1, face: 1 }, p || {}); G.NPC.push(n); it.L.push(n); }
      it.P = []; dOn.push(it);
      for (const [u, name, x, y, L, p] of d.who || []) { const q = snap(x, y, 160); G.AMB.add(u, q[0], q[1], Object.assign({ name, hold: true, pace: 1, px: q[0], py: q[1], noMerge: 1, _res: 1 }, p || {}, L ? { own: 1, onTalk: (i => () => { const d9 = i++ % 2 ? G.AMB.dayLine(G.AMB.list.find(a => a.name === name)) : null; G.DLG.start(d9 || [{ who: name, pid: p && p.pid, text: L[(i >> 1) % L.length] }]); })(0) } : {})).then(n => { if (n) { it.P.push(n); if (p && p.fly) n.fly = p.fly; } }).catch(() => {}); } } }
  function decoRe(id) { if (SC.id !== id) return; for (const it of dOn) for (const n of it.L) G.NPC = G.NPC.filter(x => x !== n); decoOn(id); }   /* 任務當場做完：不用換圖就看得到 */
  function decoStep() { if (!dOn.length) return; for (const it of dOn) { if (G.t % 60 === 0) for (const n of it.L) if (!G.NPC.includes(n)) G.NPC.push(n); if (it.d.tick) it.d.tick(it.L);
      /* r3.846.0：頭目一開打，路上的人全部退場；打完把留下來的人放回來 */
      if (G.t % 60 === 30 && it.P && !(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) && !Z) for (const n of it.P) if (!G.NPC.includes(n) && !G.NPC.some(q => q && q.name === n.name && q.x > -900)) { n.alpha = 0; G.NPC.push(n); if (!G.AMB.list.includes(n)) G.AMB.list.push(n); } } }

  /* ---------- 每格、畫面條 ---------- */
  (function hk() { if (!G.STORY || !G.STORY.step || !G.UI || !G.UI.draw) return G.WAIT(hk, 60); const st0 = G.STORY.step.bind(G.STORY);
    G.STORY.step = function () { st0(); try { ritStep(); convStep(); chaseStep(); sceneStep(); mateStep(); decoStep(); for (const f of TICK.slice()) if (f() === false) TICK.splice(TICK.indexOf(f), 1); } catch (x) { console.warn('qstage', x); } };
    const ud0 = G.UI.draw; G.UI.draw = function () { ud0.apply(this, arguments); try { bars(); } catch (x) {} }; })();
  function bar(label, v, col, marks) { if (G.mode !== 'play' || G.DLG.active()) return; const bad = col === '#f07a5a'; G.SUMI.task({ n: label, r: Math.floor(v) + '%', rc: bad ? '#FF8A6A' : null, v: v / 100, col: bad ? null : '#E8BB60', w: 300, marks: (marks || []).map(m => [m / 100]) }); }
  /* 整個畫面暗一下再亮（不在現場戲裡也能用）：暗到底的那一刻做 mid（搬人、換位置），才不會看到人瞬間換地方 */
  let FD = null; G.SCRFADE = mid => { FD = { t: 0, mid, g: -1 }; G.SCRFADE.on = 1; };
  function bars() { if (FD) { if (FD.g !== G.t) { FD.g = G.t; if (++FD.t === 15) { const m = FD.mid; FD.mid = null; try { m && m(); } catch (e) { console.warn('fade', e); } } } const t = FD.t, c = G.ctx; c.save(); c.globalAlpha = t < 14 ? t / 14 : t < 20 ? 1 : Math.max(0, 1 - (t - 20) / 16); c.fillStyle = '#060507'; c.fillRect(0, 0, G.LW, G.LH); c.restore(); if (t > 36) { FD = null; G.SCRFADE.on = 0; } }
    if (Z && Z.fd && G.mode === 'play') { const t = Z.fd.t, c = G.ctx; c.save(); c.globalAlpha = t < 24 ? t / 24 : t < 36 ? 1 : Math.max(0, 1 - (t - 36) / 28); c.fillStyle = Z.fd.col || '#060507'; c.fillRect(0, 0, G.LW, G.LH); c.restore(); }
    if (Z && Z.bar && !Z.fd) { const q = Z.bar(); if (q) bar(...q); }   /* 現場戲自己的進度條：z.bar = () => [名稱, 百分比, 顏色] */
    if (Z && Z.note && !Z.fd && G.mode === 'play' && !G.DLG.active()) G.SUMI.note(Z.note);   /* r3.847.0：z.note＝現場的一行提示（剩幾份藥） */
    if (R && !R.fin && R.o.wave) bar((R.o.barLabel || '安危') + '　剩下 ' + R.list.filter(alive).length + ' 隻', R.o.guard ? R.hp : R.prog, R.o.guard && R.hp < 40 ? '#f07a5a' : '#9fd8ff');
    else if (R && !R.fin && R.o.guard) bar((typeof R.o.barLabel === 'function' ? R.o.barLabel(R) : R.o.barLabel || '安危') + '　還要 ' + Math.max(0, Math.ceil((100 - R.prog) / R.rate / 60)) + ' 秒', R.hp, R.hp < 40 ? '#f07a5a' : '#9fd8ff');
    if (K && !K.fin) bar((K.o.barLabel || '抓到') + '　' + K.got + '／' + K.need + (K.esc ? '　跑掉 ' + K.esc + ' 次' : ''), K.got / K.need * 100, '#f0a060');
    if (R && !R.fin && (R.o.guard || R.o.wave)) {} else if (R && !R.fin) bar(R.o.barLabel || '寶珠之力', R.prog, R.hitFx > 0 ? '#c890ff' : '#9fd8ff', R.o.marks || [25, 50, 75]); if (C) bar(C.o.barLabel || '隊伍安危', C.hp, C.hp < 40 ? '#f07a5a' : '#e3c27a'); }
  /* 現場戲自己處理倒下（z.onDown）：不算輸、不送回神社，由那場戲決定從哪裡重來 */
  (function hd() { if (!G.heroDown) return G.WAIT(hd, 90); const h0 = G.heroDown; G.heroDown = function () { if (Z && Z.onDown && SC.id === Z.map) { H.hp = 1; H.inv = Math.max(H.inv || 0, 90); Z.onDown(); return true; } return h0.apply(this, arguments); }; })();
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { WQ = []; G.QST.tapQ = null; if (R && id !== R.o.map) ritEnd(true); if (C && id !== C.o.map) convEnd(true); if (K && id !== K.o.map) chaseEnd(true); if (Z) sceneEnd(); dOn = []; const r9 = en0.apply(this, arguments); runIn(id); G.STORY.later(4, () => { if (SC.id === id) try { decoOn(id); } catch (x) { console.warn('deco', x); } }); return r9; };

  { const h0 = G.STAGEHERE; G.STAGEHERE = () => (h0 ? h0() : []).concat((Z && Z.map === SC.id && Z.here) || [], MATES.filter(m => m.has()).map(m => m.o.name)); }
  /* r3.849.0：這張圖正在演任務（含剛進圖、還沒開始的自訂步驟） */
  const busy = () => !!(R || C || K || (Z && Z.q0) || (G.QST && G.QST.L.some(q => { if (!G.QST.active(q.id)) return false; const s = q.steps[(G.SAVE.data.qs[q.id] || {}).s]; return s && s.t === 'fn' && s.map === SC.id && !(SC.def && SC.def.safe); })));
  /* 任務現場的點上，已經排了人、妖怪或頭目站在那裡嗎（有就不用再補人；例：茶屋的醉鬼） */
  const manned = m => !!(m && m._z && Z && (Z.props.some(p => (p.pet || p.anim || p.star) && Math.hypot(p.x - m.x, p.y - m.y) < 100) || Z.ppl.some(p => p.x > -900 && Math.hypot(p.x - m.x, p.y - m.y) < 120)));
  /* 任務箭頭：畫面上沒有標記時指哪裡（r3.894.0 起護送、追人、守住、現場戲共用同一套）
   * 護送＝先指打過來的敵人，沒有敵人就指隊伍要去的地方（自己落後太多才指隊伍）；追人＝最近的一個；守住＝最近的敵人，沒有就指要守的東西；現場戲＝戲裡叫玩家去的地方，沒有就指最近的敵人 */
  const dH = o => Math.hypot(o.x - H.x, (o.y - H.y) * 1.4), nearO = L => L.reduce((a, b) => (dH(b) < dH(a) ? b : a)), foe9 = L => L.filter(e => alive(e) && !e.ally && !(e.delay > 0) && e.alpha !== 0 && e.x > -900), at9 = (e, n) => [e.x, e.y, G.t, n || '敵人'];
  /* 不在共用現場裡演的任務（寫在別檔、自己每格跑的）：每格叫一次 point(任務代號, x, y, 名字)，箭頭就指那裡 */
  let PT = null; const point = (id, x, y, n) => { PT = [x, y, G.t, n, id]; };
  const aim = q => { if (PT && PT[4] === q.id && G.t - PT[2] < 40) return PT; if (Z && Z.o.q === q && Z.aim && G.t - Z.aim[2] < 40) return Z.aim; const k = HH(H.y);
    if (K && K.run.length) return at9(nearO(K.run), '追上他');
    if (C && C.mem.length) { const L = foe9(C.list); if (L.length) return at9(nearO(L)); const p = shoreOf(C), e = C.path[C.path.length - 1]; return Math.hypot(p[0] - H.x, (p[1] - H.y) * 1.4) > k * 3.2 ? [p[0], p[1], G.t, '隊伍'] : [e[0], e[1], G.t, '隊伍要去的地方']; }
    if (R) { const L = foe9(R.list); return L.length ? at9(nearO(L)) : [R.p[0], R.p[1], G.t, '守在這裡']; }
    const DF = G.DEF && G.DEF._D && G.DEF._D.on; if (DF && DF.map === SC.id) { const L = foe9(G.E).filter(e => e.dfq), g = (DF.G || []).filter(g => g.hp > 0); return L.length ? at9(nearO(L)) : g.length ? at9(nearO(g), '守在這裡') : null; }   /* 守住人或東西（279 G.DEF） */
    if (Z && Z.o.q === q) { const L = foe9(G.E); if (L.length) return at9(nearO(L));
      const P = Z.ppl.filter(p => p && p.name && p.x > -900 && !p._gone); if (P.length) { const p = nearO(P); if (dH(p) > k * 3) return at9(p, p.name); } }   /* 戲演到別處去了：指最近的那個人；人就在旁邊就不用指 */
    const B = G.BOSS && G.BOSS.enc; if (B && !B.done) { const L = foe9(B.units || []); if (L.length) { const e = nearO(L); return at9(e, e.name || B.name); } } return null; };   /* 任務裡的頭目戰：指著頭目 */
  /* ===== r3.866.0：一直跑的地圖（共用） =====
   * 各段的資料寫在自己的劇情檔：G.RUNMAPS[地圖代號] = { … }；這裡負責登記地圖、跑的規則、畫追上來的東西。
   *   dir −1 往左跑、1 往右跑；seq 由左到右接哪幾張圖（'a'＝地圖代號那張，其他＝代號_字母）；band [上, 下] 路面範圍；以下距離都是「離起點多遠」
   *   rocks [[距離, y, 第幾種]…]、rk [[圖, 寬, 貼地比例]…]；gates [[距離, [敵人…]]…]；cpt 倒下從哪裡重跑；talk [[距離, [誰, 話], [誰, 話]]…]（誰＝mates 的 id、ghost 背後的聲音、any 第一個夥伴、lead）
   *   chase { cl 雲的顏色, pack 追兵, amb(S,x,y,gate) 前緣一直冒的東西, grab(S,x,y,n,r) 被追到 }；或 lead { name, walk, … } 前面有人在逃，拉太遠就追丟
   *   wall { hand 每幾格冒一次 ｜ pet 敵人圖站一排 ｜ P [[圖, 寬, dy, dx, 貼地]…], open 打開以後換的圖, act:'push'｜'cut'｜'smash' }；fall { … } 只在跑的時候從天上掉（或地上長）下來的東西
   * 一段快、一段慢：後面的東西撲上來就只能跑；路被封住的時候牠先退下去再慢慢靠近，打倒擋路的才過得去。倒下不送回神社，從最近的一段重跑。 */
  const RUNS = () => G.RUNMAPS || {}, W1 = 1672; let RQ = null;
  function runReg(id, o) { const D = o.dir, L = o.len = W1 * o.seq.length, [Y0, Y1] = o.band, X = o.X = d => (D < 0 ? L - d : d), sq = n => id + (n === 'a' ? '' : '_' + n), more = [...new Set(o.seq.filter(n => n !== 'a').concat(o.far ? ['far'] : []))].map(sq), ym = o.ym = Math.round((Y0 + Y1) / 2);
    if (o.cam) SC.P3.PSET[id] = o.cam; if (G.D.scenes[id]) return; const m = { ch: 0, quest: 1, region: o.region || 'wind', town: false, lv: o.lv || 90, spawn: null, mats: ['iron', 'bone', 'cloth', 'jade'], foes: [...new Set(o.gates.flatMap(g => g[1]))] };
    const obs = (o.rocks || []).map(([d, y, k]) => { const a = o.rk[k - 1][1] * 0.44, P = []; for (let i = 0; i < 10; i++) P.push([Math.round(X(d) + Math.cos(i * 0.6283) * a), Math.round(y - 8 + Math.sin(i * 0.6283) * 15)]); return P; }), st = [X(420), ym];
    G.D.scenes[id] = Object.assign({ name: o.name, w: L, h: 941, outer: [[0, Y0], [L, Y0], [L, Y1], [0, Y1]], obstacles: obs, nodes: { center: [X(900), ym], [D < 0 ? 'east_arrival' : 'west_arrival']: st }, start: st, portals: [], persp: 1, noBack: 1, visK: o.visK || 1.28, leadX: 0.05, loop: Object.assign({ w: W1, seq: o.seq.map(sq) }, o.far ? { far: id + '_far', fk: 0.22 } : {}), more }, m); if (G.WORLD && G.WORLD.meta) G.WORLD.meta[id] = m; }
  { const bt0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => bt0().then(r => { for (const id in RUNS()) runReg(id, RUNS()[id]); return r; }); }
  const FOG = c => [['roll', c[0], 690, 760, 0, 0.95], ['saddle', c[1], 610, 640, 50, 0.9], ['drift', c[2], 780, 700, -40, 0.95], ['haze', c[3], 540, 620, 20, 0.8], ['roll', c[4], 850, 820, -120, 1], ['saddle', c[2], 720, 700, -260, 1], ['drift', c[4], 600, 900, -330, 1]];
  function runGo(id, q, done) { const o = RUNS()[id], D = o.dir, L9 = o.len, X = o.X, EN = L9 - 360, [Y0, Y1] = o.band, ya = Y0 + 14, yb = Y1 - 10, CH = o.chase, LD = o.lead; scene({ q, done }, S => { const went = () => (D < 0 ? L9 - H.x : H.x), hp = () => H.hpMax || 100, w = { d: went() - 620, hold: 0, back: 0 }, rnd = () => ya + Math.random() * (yb - ya), bw = o.fall || null;
      let fin = 0, vi = 0, rk = null, rc = 60, turn = 0, gi = 0, gate = null, down = 0, lost = 0; H.face = D; Z.hushB = 1; const live = e => e.st !== 'dead' && e.hp > 0, sfx = n => G.AU && G.AU.sfx && G.AU.sfx(n);
      if (o.units) pre(o.units); if (o.sky) S.sky(o.sky); for (const [d, y, k] of o.rocks || []) { const [im, wd, bs] = o.rk[k - 1]; S.prop(im, X(d), y, { w: wd, base: bs || 0.94, face: d % 3 ? 1 : -1 }); }
      const vel = () => 3.1 * (1 + (((G.RPG.S || {}).spd || 0) + (G.GROW ? G.GROW.spdBonus() : 0)) / 100), hurt = k => { if (H.hp > hp() * 0.12) try { G.hurtHero(Math.round(hp() * k), H.x - D * 50); } catch (x) {} SC.shake = Math.max(SC.shake || 0, 6); }, grab = (x, y, n, r) => CH && CH.grab && CH.grab(S, x, y, n, r);
      /* 一起跑的人（最多三個）、背後的聲音、前面逃的人 */
      const M = {}, body = p => ({ n: p, q: [] }); (o.mates || []).forEach((m, i) => { const x = H.x - D * m.bk, y = H.y + m.dy; if (m.npc) { const n = { npc: m.npc, name: m.name, pid: m.npc, x, y, face: D, walking: false, keep: 1, hold: true, _evc: 1, _qsKeep: 1, r: 0.96, un: { refH: 100 } }; Z.props.push(n); G.NPC.push(n); M[m.id] = body(n); } else M[m.id] = S.who(m.u, m.name, x, y, { face: D, pid: m.pid }); M[m.id].m = m; });
      const GH = body({ npc: 'xue', name: '', x: 0, y: Y0 + 58, face: -D, r: 0.8, un: { refH: 100 }, ghost: 1 }), HB9 = body({ get x() { return H.x; }, get y() { return H.y; }, name: '蒼真', face: D, r: 0.96, un: { refH: 100 }, ghost: 1 }), PB = body(null); let gh = 0;
      const ld = LD ? { d: went() + 430, h: S.star(LD.name, X(went() + 430), o.ym, { face: D }), far: 0 } : null; if (ld) S.here(LD.name);
      const who = k => { if (k === 'ghost') { gh = 110; return GH; } if (k === 'soma') return HB9; if (k === 'lead') { const n = ld && ld.h.n; return n ? body({ get x() { return n.x; }, get y() { return n.y; }, name: LD.name, face: -D, r: 1, un: { refH: 100 }, ghost: 1 }) : null; } if (k !== 'any') return M[k]; const P = ((G.PARTY && G.PARTY.list) || []).find(p => p.st !== 'down'); if (!P) return HB9; PB.n = { get x() { return P.x; }, get y() { return P.y; }, name: '', face: D, r: 0.96, un: { refH: 100 }, ghost: 1 }; return PB; };
      const sayB = (r, life) => { if (!r) return; const h = who(r[0]); if (h) S.bub(h, r[1], life); };
      /* 追上來的東西：雲的圖染色，一層一層疊，前緣一直翻；追兵跑在雲的前面 */
      if (CH) { const CL = FOG(CH.cl); S.draw('o', c => { for (let i = 0; i < CL.length; i++) { const [n, col, y, W, dx, al] = CL[i], im = G.KF && G.KF.cloud(n, col); if (!im) continue; const h = Math.min(W * im.height / im.width * 1.5, 420), t = G.t * (gate ? 0.009 : 0.022) + i * 1.7, x = -150 + dx + Math.sin(t) * 26; c.save(); c.translate(X(w.d), 0); c.scale(D, 1); for (let j = 0; j < 3; j++) { c.globalAlpha = al * (CH.al || 1) * (j ? 1 : 0.85); c.drawImage(im, x - W * (0.72 + j * 0.5), y - h * (0.62 + j * 0.05) + Math.cos(t * 1.3 + j) * 12, W, h); } c.restore(); } }); }
      const pack = CH && CH.pack ? CH.pack.L.map(([t, dy, bk], i) => { const n = S.pet(t, X(w.d - bk), Y0 + dy, CH.pack.k || 1, { act: 'walk', st: 'walk', spdK: 1.5, face: D }); n._bk = bk; n._i = i; return n; }) : [];
      for (const [x, y, r, a] of o.lamps || []) S.lamp([D < 0 ? x : L9 - x, y], r, a);
      const [BT, BG] = o.bar; Z.bar = () => (fin || G.DLG.active() ? null : gate && gate.on ? [BG.replace('#', gate.L.filter(live).length), gate.L.filter(live).length / gate.n * 100, '#f0a060'] : [BT.replace('#', Math.max(0, Math.ceil((ld ? ld.d - went() : EN - went()) / 60))), Math.max(0, Math.min(100, (went() - 420) / (EN - 420) * 100)), (ld ? lost > 60 : went() - w.d < 260) ? '#f07a5a' : '#9fd8ff']);
      /* 封路：東西要擋滿整條路，打倒前面那一群才讓開 */
      const W9 = o.wall, hw9 = W9.hw || 48, wallUp = d => { const x = X(d); if (W9.pet) { const n = 5; return Array.from({ length: n }, (_, i) => S.pet(W9.pet, x + D * (i % 2) * 26, ya + 14 + i * (yb - ya - 18) / (n - 1), W9.k || 1, { act: 'idle', face: -D })); } return (W9.P || []).map(([im, wd, y, dx, bs]) => S.prop(im, x + D * (dx || 0), Y0 + y, { w: wd, base: bs || 0.94, face: D })); };
      const wallDn = g => { const x = X(g.d); for (let i = 0; i < 5; i++) S.smoke(x, ya + 16 + i * (yb - ya) / 4.6, 1.1); if (W9.pet) for (const n of g.W) { n.lie = 1; n.act = 'death'; S.later(90, () => { let a = 1; const f = S.every(() => { a -= 1 / 40; n.a = Math.max(0, a); if (a <= 0) { S.off(f); S.drop(n); } }); }); }
        else if (W9.act === 'push') g.W.forEach((n, i) => { const y1 = i < g.W.length / 2 ? Y0 - 6 - i * 8 : Y1 + 26 + i * 6; S.go(n, n.x + D * 130, y1, null, 5); });
        else if (W9.act === 'cut') { S.cut(x, o.ym, 0.6); g.W.forEach((n, i) => { const im = W9.open; S.drop(n); if (im) { const m = S.prop(im, n.x, n.y, { w: n.w, base: n.base, face: n.face }); S.later(70, () => { S.smoke(m.x - 90, m.y, 1); S.smoke(m.x + 90, m.y, 1); S.drop(m); }); } }); } else for (const n of g.W) S.drop(n); W9.fx && W9.fx(S, x, ya, yb); };
      /* 倒下（或追丟）：從最近的一段重跑 */
      const again = (say9, mid0) => { if (down || fin) return; down = 1; const at = o.cpt.filter(d => d <= went() + 5).pop() || o.cpt[0]; mid0 && mid0();
        S.later(24, () => S.fade(() => { for (const e of G.E) if (!e.ally) S.off3(e); if (gate) for (const n of gate.W) S.drop(n); H.act = null; H.x = X(at); H.y = o.ym; H.face = D; H.st = 'idle'; H.hp = Math.max(H.hp, Math.round(hp() * 0.7)); H.inv = 120; w.d = at - 620; w.hold = w.back = 0; for (const k in M) S.act(M[k], n => { n.x = X(at - M[k].m.bk); n.y = o.ym + M[k].m.dy; }); if (ld) { ld.d = at + 430; ld.far = 0; } gate = null; gi = o.gates.filter(g => g[0] < at).length; vi = o.talk.filter(v => v[0] < at).length; if (rk && rk.n) S.drop(rk.n); rk = null; turn = lost = 0; SC.snapCam && SC.snapCam(); }, () => { down = 0; sayB(say9, 160); }, '#0b0810')); };
      Z.onDown = () => again(o.fell, () => grab(H.x, H.y, 9, 60));
      const run = (k, tx, ty, v) => S.act(M[k], n => { const dx = tx - n.x, dy = ty - n.y, d = Math.hypot(dx, dy), on = d > (n._go ? 6 : 26); n._go = on; if (on) { const s = Math.min(d, Math.max(2.4, Math.min(v * 1.6, d / 14))); if (!G.goStep(n, tx, ty, s)) { n.x += dx / d * s; n.y += dy / d * s; } if (Math.abs(dx) > 2) n.face = Math.sign(dx) * (n.nat || 1); } if (n.npc) n.walking = on; else { n.st = on ? 'walk' : 'idle'; n.hold = !on; n.tx = tx; n.ty = ty; n.spd = 0; } });
      const main = () => { if (fin || down) return; const v = vel(), edge = SC.view().vw * 0.5, me = went(), gap = me - w.d; S.aim(X(L9 - 200), o.ym); o.tick && o.tick(S, gate);
        if (CH) { /* 撲上來的時候緊貼在後面，停下來兩秒就被追到；封路的時候先退下去，再慢慢爬過來 */
          if (w.back > 0) { w.back--; if (gap < edge + 200) w.d -= 6; } else if (w.hold > 0) { w.hold--; w.d -= 1.4; } else w.d += gate ? (gap > edge + 320 ? 3 : 0.45) : v * (gap > edge + 40 ? 1.25 : gap > edge * 0.62 ? 1 : gap > 200 ? 0.95 : 0.9);
          if (gap < 60 && !(w.hold > 0) && !(w.back > 0)) { w.hold = 100; grab(H.x, H.y, 6, 70); hurt(0.16); }
          if (CH.amb && S.t % (gate ? 40 : CH.ev || 16) === 0) CH.amb(S, X(w.d - 10 - Math.random() * 60), rnd(), gate);
          for (const n of pack) { n.x = X(w.d + 40 - n._bk + Math.sin(S.t * 0.05 + n._i * 2) * 16); n.face = D; n.act = gate ? 'idle' : 'walk'; n.st = n.act; } }
        /* 往回跑 */
        turn = H.st === 'walk' && H.face === -D ? turn + 1 : Math.max(0, turn - 2); if (CH && turn > 46 && !(gate && gate.on)) { turn = 0; grab(H.x, H.y, 7, 60); hurt(0.12); }
        for (const e of G.E) { if (!live(e) || e.ally) continue; if (CH && (e.x - X(w.d)) * D < -20) { S.off3(e); continue; } if (!e._r11) { e._r11 = e._ra = e._cr1 = 1; e.hp = e.hpMax = Math.max(1, Math.round(e.hpMax * (e.elite ? 0.05 : 0.11) * (o.hpK || 1))); e.atk = Math.round(e.atk * 0.75 * (o.atkK || 1)); } }   /* 血少、不會再爬起來；牠們叫來的同伴也一樣 */
        if (!gate && o.gates[gi] && me > o.gates[gi][0] - 780) { const [d, T] = o.gates[gi]; gate = { d, L: [], n: T.length, on: 0, k: 0, W: wallUp(d) }; w.back = 120; const g9 = gate; G.UI.banner(...o.shut); sfx('heavy'); S.mob(T.map((t, i) => ({ t, at: [X(d - hw9 - 62 - (i % 3) * 80), Y0 + 38 + i * (Y1 - Y0 - 74) / Math.max(1, T.length - 1)] })), O => { if (gate !== g9) return O.forEach(e => S.off3(e)); g9.L = O; g9.n = O.length || 1; g9.on = 1; }); }
        if (gate) { if (W9.hand && S.t % W9.ev === 0) { const i = gate.k++ % 8; W9.hand(S, X(gate.d) + (Math.random() - 0.5) * 34, Y0 + 10 + i * (Y1 - Y0 - 20) / 7); } if (went() > gate.d - hw9) H.x = X(gate.d - hw9); for (const k in M) S.act(M[k], n => { if ((D < 0 ? L9 - n.x : n.x) > gate.d - hw9 - 12) n.x = X(gate.d - hw9 - 12); });
          if (gate.on && !gate.L.some(live)) { const g = gate; gate = null; gi++; wallDn(g); w.back = w.hold = 0; w.d = Math.max(w.d, went() - edge - 90); rc = 90; lost = 0; SC.shake = 8; sfx('heavy'); G.UI.banner(...o.go); } }
        if (o.talk[vi] && me > o.talk[vi][0]) { const [, a, b] = o.talk[vi++]; sayB(a, 95); if (b) S.later(100, () => sayB(b, 160)); }
        if (gh > 0) { gh--; GH.n.x = X(Math.max(w.d + 70, went() - edge * 0.4)); }   /* 聲音從後面跟著來 */
        for (const k in M) { const m = M[k].m; run(k, X(Math.max(went() - m.bk, w.d + 190)), Math.max(ya + 4, Math.min(yb, H.y + m.dy)), v); }   /* 一起跑的人不會被追到 */
        /* 前面逃的人：被拉開太遠太久就追丟 */
        if (ld) { const n = ld.h.n, far = ld.d - me; if (gate) ld.d += (gate.d + 210 - ld.d) * 0.04; else ld.d += v * (far < 250 ? 1.16 : far < 340 ? 1 : far < 480 ? 0.9 : 0.78); if (n) { const wk = !gate || Math.abs(gate.d + 210 - ld.d) > 30; n.x = X(ld.d); n.y = o.ym - 14 + Math.sin(S.t * 0.017) * 46; n.face = gate && !wk ? -D : D; if (n.u && !n._w9) { n._w9 = n.u.act[LD.walk]; n._i9 = n.u.act[LD.idle]; } n.clip = (wk ? n._w9 : n._i9) || n.clip; }
          lost = !gate && me > 700 && far > edge + 330 ? lost + 1 : Math.max(0, lost - 3); if (lost > 240) { G.UI.banner(...LD.lost); again(o.fell); } }
        /* 只在跑的時候：地上先亮圈，再掉下來（rise＝從地上長出來、leap＝撲過來、fx＝只有特效） */
        if (bw && !rk) { if (!gate && me > 1500 && me < EN - 900 && --rc <= 0) { const T = 54, x = H.x + (H.st === 'walk' && H.face === D ? D * v * T * 0.92 : 0) + (Math.random() - 0.5) * 90, y = Math.min(yb, Math.max(ya, H.y + (Math.random() - 0.5) * 70)); rk = { x, y, t: T, n: null }; bw.warn && bw.warn(S, ld); S.fx('x2_boss', 'fx_warn_circle', { x, y, size: HH(y) * 1.9, by: 'w', sy: 0.45, tpf: 6, loop: 9, layer: 'g', a: 0.9, tint: bw.tint || '255,190,110' }); } }
        else if (rk) { rk.t--; const u = 1 - rk.t / 20; if (rk.t === 20) { if (bw.kind === 'drop') rk.n = S.prop(bw.im, rk.x, rk.y, { w: bw.w, base: 0.9, bob: -620, rot: 0 }); if (bw.kind === 'leap') rk.n = S.pet(bw.pet, rk.x - D * 330, rk.y, bw.k || 1, { act: 'attack', st: 'walk', face: D }); if (bw.kind === 'rise') rk.n = S.prop(bw.im, rk.x, rk.y, { w: 6, base: 0.96 }); } if (rk.n && bw.kind === 'drop') rk.n.bob = -620 * (1 - u * u); if (rk.n && bw.kind === 'leap') { rk.n.x = rk.x - D * 330 * (1 - u); rk.n.z = Math.sin(u * Math.PI) * 130; }
          if (rk.t <= 0) { const { x, y, n } = rk, k = HH(y); if (n && bw.kind === 'drop') S.drop(n); if (n && bw.kind === 'leap') { n.z = 0; n.act = 'walk'; S.off2(n, -D, null, 3); } if (n && bw.kind === 'rise') { let i = 0; const f = S.every(() => { n.w = Math.min(bw.w, 6 + bw.w * ++i / 7); if (i > 70) { S.off(f); S.smoke(n.x, n.y, 0.8); S.drop(n); } }); } bw.hit(S, x, y, k); SC.shake = Math.max(SC.shake || 0, 5); sfx('heavy');
            if (Math.hypot(H.x - x, (H.y - y) * 1.5) < k * 0.9) hurt(0.14); for (const e of G.E) if (live(e) && !e.ally && Math.hypot(e.x - x, (e.y - y) * 1.5) < k) try { G.damageOni(e, 1.6, true); } catch (x2) {} rk = null; rc = 60 + Math.random() * 60; } }
        if (went() > EN) { fin = 1; const out = () => S.fade(() => { for (const e of G.E) if (!e.ally) S.off3(e); }, () => done && done(), o.out || '#0b0810', 1); if (o.close) S.say(L9L(o.close), out); else out(); } };
      const go = () => { G.UI.banner(...o.start); S.every(main); }, L0 = o.open ? L9L(o.open) : []; if (L0.length) S.say(L0, go); else go(); }); }
  const L9L = v => G.QST.Lx(v)();
  /* 從劇情進去：runTo(地圖, 任務, 跑完做什麼)；直接換到那張圖（測試頁）＝試跑，跑完回原本的地方 */
  const runTo = (id, q, done) => { RQ = { id, q, done }; SC.trans = { t: 0, to: id, at: null }; }, runTry = id => { const from = RUNS()[SC.id] ? 'hub_shrine' : SC.id; runTo(id, null, () => { SC.trans = { t: 0, to: from, at: null }; }); };
  const runIn = id => { if (!RUNS()[id]) { RQ = SC.trans && RQ && SC.trans.to === RQ.id ? RQ : null; return; } G.STORY.later(20, () => { if (SC.id !== id || Z) return; const r = RQ && RQ.id === id ? RQ : null, o = RUNS()[id]; RQ = null; if (r) return runGo(id, r.q, r.done); const s = o.from; SC.trans = { t: 0, to: s || 'hub_shrine', at: null }; }); };   /* 沒有交代從哪來（跑到一半關掉遊戲再開）：回到這段劇情的起點，會再接進來 */
  /* 地上伸出來的死人手（黃泉的霧、黃泉軍用） */
  const deadHands = (S, x, y, n, r, Y) => { for (let i = 0; i < n; i++) { const y1 = Math.min(Y[1], Math.max(Y[0], y + (Math.random() - 0.5) * r * 0.8)); S.fx('b_gd_hel', 'hel_fx_dead_hand', { x: x + (Math.random() - 0.5) * r * 2, y: y1, size: HH(y1) * (0.8 + Math.random() * 0.5), by: 'w', anc: 'b', tpf: 5, delay: i * 4 }); } };
  const rockHit = c => (S, x, y, k) => { S.fx('x2_core', 'fx_debris', { x, y: y - k * 0.3, size: k * 2, by: 'w', tpf: 3, tint: c[0] }); S.fx('x2_core', 'fx_smoke', { x, y: y - k * 0.2, size: k * 2, by: 'w', tpf: 3, a: 0.7, tint: c[1] }); S.fx('x2_core', 'fx_crack_m', { x, y, size: k * 1.8, by: 'w', sy: 0.5, tpf: 6, layer: 'g', a: 0.8 }); };

  G.QSTAGE = { leave, takeBack, runTo, runTry, deadHands, rockHit, manned, busy, aim, point, waiting, canPark, park, get PK() { return PK; }, get WQ() { return WQ; }, tick: f => { TICK.push(f); }, ritual, ritOn: () => !!R, convoy, chase, scene, mate, DECO, decoRe, frm, get Z() { return Z; }, drawPet, play, get R() { return R; }, get C() { return C; }, get K() { return K; } };
}));
