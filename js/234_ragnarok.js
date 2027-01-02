/* ==========================================================================
 * 神諭之地 — 234_ragnarok.js
 * 版本    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 諸神黃昏與英靈合戰
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           2160　234_ragnarok
 *           2170　235_rg_war
 *           2240　242_rg_art
 *           2560　274_rg_mix
 *           2590　277_rg_loot
 *           2600　278_rg_assist
 * ========================================================================== */

/* ■ 234_ragnarok
 * 說明    : 觸發：外傳通關（gd_end）＋英靈之證累計取得 200 以上 → 神社下雪（全地圖雪景，到決戰結束才停）。
 *           rg_m1 預兆（神社聽孫六）→ rg_m1a 守神社／rg_m1b 守港口（順序自由）→ rg_m2 渡鴉福金傳話（妖氣之縫直通奧丁大廳）
 *           → rg_m3 奧丁說明諸神黃昏 → rg_m4 世界樹丘陵英靈合戰（235）→ rg_m5 裂空之丘決戰：奧丁對魔狼演出、芙蕾雅帶奧丁退場，
 *             主角＋三女神（同時助戰，倒下 20 秒後回來）：強化芬里爾 → 強化洛基 → 火巨人王蘇爾特（素材未到，暫用炎之巨人圖＋專屬機制）
 *           → rg_m6 尾聲（奧丁道謝：牠們只是被擊退了）。
 *           之後：奧丁大廳「諸神黃昏的回憶」（重打英靈合戰／最終決戰；英靈之證每週第一次 +60、之後 +10，與試煉共用每天 50）；
 *           世界事件「冰火巨人入侵」（隨機一張野外地圖下雪、巨人出沒，打倒巨人隊長雪停，英靈之證 +15）。
 * 旗標    : rg_open、rg_shrine、rg_port、rg_raven、rg_tale、rg_war、rg_final、rg_end；rpg.eiyuTot（累計）；flags.rgWeek、rgInv
 * 依賴    : 231／232（外傳、英靈之證、奧丁）、235_rg_war、226／229（芬里爾、洛基）、232 的 gdn_* 助戰女神、215／217（天氣）
 */
G.MOD(2160, '234_ragnarok', (function () {
  'use strict';
  const Q = G.QST, B = G.BOSS; if (!Q || !Q.add || !B) return;
  const F = () => (G.SAVE.data && G.SAVE.data.flags) || {}, d = G.FN.rpg, SC = G.SC, H = G.H, HH = G.FN.hh, ctx = G.ctx, act = Q.act;
  const say = G.FN.say;
  const SCN = (q, done, run, o) => (G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done());
  const gdTrue = () => !!((F().endSeen_true || F().ending === 'true') && F().ng2_done);   /* r3.713.0：雪與道滿要等「雪的歸來」之後才在場 */
  const flag = k => Object.assign(act(() => { F()[k] = 1; G.SAVE.markDirty(); }), { _flag: k });   /* r3.488.0：_flag＝測試跳章補旗標用 */
  const go = to => act(() => { SC.trans = { t: 0, to, at: null }; });
  const PN = { shiro: '白丸', kuzuha: '葛葉', ibaraki: '茨木', hayate: '颯', shion: '汐音', yorimitsu: '源賴光', enno: '役小角', takemikazuchi: '建御雷' };
  const T = t => () => { const L = ((G.PARTY && G.PARTY.list) || []).map(P => P.id).filter(id => PN[id]); return say(L.length ? PN[L[0]] : G.DOGHERE() ? '白丸' : G.SOLOWHO(), t); };
  const L = (...a) => () => a.flatMap(x => typeof x === 'function' ? [].concat(x()) : [x]);
  const FOE = ['gd_frost_giant', 'gd_fire_giant', 'gd_draugr', 'gd_dark_elf'];
  const QS = (o, done) => { if (!G.QSTAGE) return done(); G.QSTAGE.ritual(o, done); };   /* r3.796.0：任務演出（356） */

  /* ---------- 英靈之證累計 ---------- */
  let lastE = null; setInterval(() => { try { const r = d(); if (!r) return; const e = r.eiyu || 0; if (lastE !== null && e > lastE) { r.eiyuTot = (r.eiyuTot || 0) + (e - lastE); G.SAVE.markDirty(); } lastE = e; } catch (x) {} }, 1000);
  const trigOk = () => !!F().gd_end && ((d().eiyuTot || 0) >= 200 || (d().eiyu || 0) >= 200);

  /* ---------- 雪：事件期間全地圖下雪；冰火巨人入侵的地圖下雪 ---------- */
  const snowing = id => (F().rg_open && !F().rg_final) || (F().rgInv && F().rgInv.map === id && !F().rgInv.done);
  (function hkS() { const AX = G.AMBX, MF = G.MAPFX; if (!AX || !AX.pick || !MF || !MF.TAB) return G.WAIT(hkS, 100); const p0 = AX.pick;
    AX.pick = function (id) { if (!snowing(id) || /^G1[0-6]$/.test(id) && id !== 'G12' && id !== 'G13') return p0.call(this, id); const T0 = MF.TAB, old = T0[id]; T0[id] = 'snow,mote|0.4|snow|none|snow|W';
      try { return p0.call(this, id); } finally { if (old === undefined) delete T0[id]; else T0[id] = old; } };
    let st = null; setInterval(() => { const s = snowing(SC.id); if (s !== st) { st = s; AX.sid = null; } }, 700); })();

  /* ============================ 第 1～3 段 ============================ */
  Q.add({ id: 'rg_m1', ch: 13, main: true, title: '芬布爾之冬', desc: '不是下雪的季節，卻下起了不會化的雪。', reward: { exp: 900, gold: 700 }, need: trigOk,
    steps: [{ t: 'talk', map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', text: '神社：好冷的雪', lines: L(...G.LN('rg_m1.1'), () => gdTrue() ? say('yuki', '不是這片天下的雪。是從很北的地方吹來的。') : say('shiro', '雪裡有狼的味道。很大的狼。'),
      ...G.LN('rg_m1.2'), T('神社也來了。兩邊都有。'), ...G.LN('rg_m1.3'), flag('rg_open')) }] });
  Q.add({ id: 'rg_m1a', ch: 13, main: true, after: 'rg_m1', title: '芬布爾之冬・守神社', desc: '冰巨人爬上了神社的石階。', reward: { exp: 600, gold: 400 },
    /* r3.796.0：冰巨人爬上石階，衝著撐結界的小雪去——結界是冰藍色的（356 ritual 守護模式） */
    steps: [{ t: 'fn', map: 'hub_shrine', text: '守住神社', run: (q, done) => QS({ map: 'hub_shrine', at: 'xue_stand', cam: 1.5, guard: 1, dur: 45, hitDmg: 4, foes: FOE, maxN: 4, every: 420, pose: 'gate_hold', marks: [], shards: false, inflow: false, fin: 'calm',
      sigK: 0.8, sigA: 0.8, tint: '185,225,255', sfx: ['x2_st', 'chill', '200,235,255', 1.2], title: '守住神社', sub: '冰巨人爬上了石階', barLabel: '小雪', failTitle: '結界被冰封住了', doneTitle: '冰巨人退了',
      lines: { start: '……冷得手都麻了。可是我撐得住。', hit: '……！結界、結冰了……', near: '冰巨人衝著小雪去了！' } }, done) }, { t: 'cut', map: 'hub_shrine', lines: [...G.LN('rg_m1a.1'), flag('rg_shrine')] }] });
  Q.add({ id: 'rg_m1b', ch: 13, main: true, after: 'rg_m1', title: '芬布爾之冬・守港口', desc: '冰塊上的巨人登岸了。', reward: { exp: 600, gold: 400 },
    /* r3.796.0：巨人從冰塊上登岸，衝向碼頭——守住碼頭（上方「碼頭」安危條與剩餘秒數；356 ritual 守護，無施法者） */
    steps: [{ t: 'fn', map: 'G06', text: '守住港口', run: (q, done) => QS({ map: 'G06', p: [1050, 540], caster: false, guard: 1, dur: 45, hitDmg: 4, foes: FOE, maxN: 4, every: 420, elite: true, dist: 380,
      sigil: 'fx_ally_circle', sigilU: 'x2_boss', sigK: 0.9, sigA: 0.75, tint: '185,225,255', aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.5, sfx: ['x2_st', 'chill', '200,235,255', 1.2],
      title: '守住港口', sub: '冰塊上的巨人登岸了', barLabel: '碼頭', failTitle: '碼頭被踩爛了', doneTitle: '巨人退回海上了', lines: { hit: { who: 'shiro', text: '碼頭的木板塌了一塊！' }, near: '巨人衝向碼頭了！' } }, done) },
      { t: 'cut', map: 'G06', lines: [...G.LN('rg_m1b.1'), flag('rg_port')] }] });
  Q.add({ id: 'rg_m2', ch: 13, main: true, after: ['rg_m1a', 'rg_m1b'], title: '渡鴉', desc: '一隻黑色的渡鴉在找你。', reward: { exp: 500, gold: 300 },
    steps: [{ t: 'choice', map: 'hub_shrine', at: 'xue_stand', dx: 120, u: 'n_a_crow', name: '渡鴉', key: 'rg_raven', text: '神社：鳥居上的渡鴉', lines: L(...G.LN('rg_m2.1'), T('又要去神界。這次，帶厚一點的衣服。')),
      opts: [{ label: '前往奧丁大廳', v: 'go', lines: [flag('rg_raven'), go('G11')] }] }] });
  Q.add({ id: 'rg_m3', ch: 13, main: true, after: 'rg_m2', title: '諸神黃昏', desc: '奧丁有話要說。', reward: { exp: 700, gold: 500 },
    /* 跟著奧丁走，分三個地方聽：王座前 → 窗邊 → 牆上的浮雕 */
    steps: [{ t: 'fn', map: 'G11', at: [1400, 540], text: '奧丁大廳：聽奧丁說', run: (q, done) => SCN(q, done, S => { S.here('奧丁', '渡鴉（福金）', '芙蕾雅', '詩蔻蒂'); const H = G.H; let od = null; const oh = { q: [], name: '奧丁', get n() { return od; }, set n(v) {} }, walk = (x, y, cb) => { S.walk(oh, x, y, () => { od.face = H.x < od.x ? -1 : 1; cb && cb(); }, 1.5); }; S.onEnd(() => { if (od) { od._qsKeep = 0; od.at = [1427, 554]; if (SC.id === 'G11') { od.x = 1470; od.y = 470; } G.AMB.sit(od, 'throne_idle', 1); } });   /* 就是王座上那一位：站起來走，戲完了坐回去 */
          S.pt('a', 1390, 556, '奧丁', () => { S.rm('a'); S.say(G.LN('rg_m3.1'), function up() { od = G.AMB.list.find(n => n.name === '奧丁'); if (!od) return S.later(20, up); G.AMB.up(od); od.hold = true; od._qsKeep = 1; walk(860, 540, () => { });
            S.pt('b', 900, 560, '窗邊的奧丁', () => { if (od.x > 880) return; S.rm('b'); S.say(G.LN('rg_m3.2'), () => { walk(1090, 540);
              S.pt('c', 1060, 548, '牆上的浮雕', () => { if (od.x < 1080) return; S.rm('c'); S.ask(G.LN('rg_m3.3'),
                [['交給我', [...G.LN('rg_m3.4'), flag('rg_tale')], 1]], () => { Q.setChoice('rg_tale', 'go'); S.end(); G.STORY.later(8, () => { go('G12').do(); }); }); }, { obj: null, free: 1, kind: 'talk' }); }); }, { obj: null, free: 1, kind: 'talk' }); }); }, { obj: null, free: 1, kind: 'talk' }); }, { quiet: false }) }] });

  /* ============================ 第 4 段：英靈合戰 ============================ */
  const WAR_OPEN = G.LN('234_ragnarok.1');
  function warStart(onWin) { G.DLG.start(WAR_OPEN, () => G.RGWAR.start({ onWin: () => G.DLG.start(G.LN('234_ragnarok.2'), onWin), onLose: () => G.UI.toast('英靈合戰失敗——回營地旁的「開戰」再挑戰一次') })); }
  let warDone = null;
  Q.add({ id: 'rg_m4', ch: 13, main: true, after: 'rg_m3', title: '英靈合戰', desc: '在世界樹丘陵擋住巨人的大軍。', reward: { exp: 1200, gold: 900 },
    steps: [{ t: 'fn', map: 'G12', text: '世界樹丘陵：英靈合戰', run(q, done) { warDone = () => { warDone = null; F().rg_war = 1; G.SAVE.markDirty(); done(); }; } }] });

  /* ============================ 第 5 段：最終決戰 ============================ */
  const NORN = ['urd', 'ver', 'sku'], NA = { urd: '兀兒德', ver: '薇兒丹蒂', sku: '詩蔻蒂' }; let FB = null;
  function allyKeep() { if (!FB || FB.wait || SC.id !== 'G13') return;   /* wait＝開場對話還沒說到「三女神走到你身邊」 */ for (const id of NORN) { const a = FB.al[id]; if (a && B.allies.includes(a)) continue; if (a && !FB.dt[id]) { FB.dt[id] = G.t; continue; }
      if (!a || G.t - FB.dt[id] > 1200) { FB.dt[id] = 0; const i = NORN.indexOf(id), sd = H.x < 500 ? 1 : -1, p0 = [H.x + sd * HH() * (0.9 + i * 0.75), H.y + (i - 1) * 46], p = (SC.snap && SC.snap(p0[0], p0[1], 'walk', 120)) || p0;   /* r3.434.0：三位女神錯開（原本靠左邊緣會疊在一起） */
        const enc = B.allyStart('gdn_' + id, { x: p[0], y: p[1], hpk: 2.2, name: NA[id] }); FB.al[id] = enc; } } }
  setInterval(() => { try { allyKeep(); } catch (x) {} }, 500);
  function bossFight(id, post, after) { const D = B.DEF[id]; Promise.resolve(B.load(id)).then(() => G.ASSET.enemies(D.foes || [])).then(() => { if (SC.id !== 'G13' || !FB) return; const c = SC.def.nodes.center;
      const enc = B.start(id, { x: c[0] + 160, y: c[1], lv: (G.RPG.effLv ? G.RPG.effLv() : d().lv) + 4, sub: '諸神黃昏', onWin: () => G.STORY.later(40, after) }); if (enc && post) post(enc); }); }
  function finalStart(onDone) { if (FB) return; FB = { al: {}, dt: {}, onDone, wait: 1 }; Promise.resolve(B.load('gd_norns')).then(() => {
      G.DLG.start([...G.LN('234_ragnarok.3'), { do: () => { if (FB) { FB.wait = 0; allyKeep(); } } }, ...G.LN('234_ragnarok.4')], () => { if (FB) FB.wait = 0; allyKeep(); stage1(); }); }); }
  function stage1() { bossFight('gd_fenrir', enc => { const e = enc.units[0], v = enc.v; v.ph = 3; v.str = [0, 0, 0]; v.norock = 1; v.slept = 1; e.hp = e.hpMax = e.hpMax * 1.5; },   /* 強化芬里爾：不拴繩、直接第三段 */
      () => G.DLG.start(G.LN('gd_fenrir.1'), stage2)); }
  function stage2() { bossFight('gd_loki', enc => { const e = enc.units[0], v = enc.v; v.ph = 2; v.cd.split = 0; e.hp = e.hpMax = e.hpMax * 1.3; },   /* 強化洛基：一開場就是第二段、馬上分身 */
      () => G.DLG.start(G.LN('gd_loki.1'), stage3)); }
  /* 火巨人王蘇爾特（暫用炎之巨人圖）：熔岩池、插劍裂地（冰霜符文安全點）、世界之火（站進三女神的結界才安全） */
  let SU = null;
  function stage3() { Promise.resolve(G.ASSET.enemies(['gd_surtr', 'gd_muspell', 'gd_fire_giant'])).then(() => { if (SC.id !== 'G13' || !FB) return; const c = SC.def.nodes.center, lv = (G.RPG.effLv ? G.RPG.effLv() : d().lv) + 5;
      const ty = G.ENEMY_IDX && G.ENEMY_IDX.gd_surtr ? 'gd_surtr' : 'gd_muspell', e = G.spawnOni(c[0] + 200, c[1], 30, lv, ty); if (!e) return;   /* r3.388.0：蘇爾特正式圖 */ const base = (70 + 30 * (lv - 1)) * 3; e.boss = true; e.elite = '火巨人王蘇爾特'; if (ty !== 'gd_surtr') e.ratio *= 1.4; e.hp = e.hpMax = base * 22; e.atk = Math.round(e.atk * 1.8); e._su = 1; if (G.BAL && G.BAL.applyBoss) G.BAL.applyBoss(e, 'gd', { keepAtk: 1 });   /* r3.665.0 頭目契約 */
      SU = { e, t: 0, lava: [], cracks: null, fire: null, ph: 1 }; G.UI.banner('火巨人王　蘇爾特', '世界之火燒起來時，躲到符文島上'); ['G09_portal_lit', 'G12_runestone', 'G09_stele'].forEach(wim); }); }
  function suStep() { const s = SU; if (!s) return; const e = s.e; s.t++;
    if (e.st === 'dead' || e.hp <= 0) { SU = null; G.STORY.later(60, () => G.DLG.start(G.LN('234_ragnarok.5'), finalEnd)); return; }
    const r = e.hp / e.hpMax; if (s.ph === 1 && r < 0.6) { s.ph = 2; s.cracks = { t: 0, safe: [0, 1, 2].map(() => { const a = Math.random() * 6.283; return SC.snap(e.x + Math.cos(a) * HH() * 3, e.y + Math.sin(a) * HH(), 'walk', 200) || [H.x, H.y]; }) }; G.UI.banner('炎之劍插進大地', '只有藍色的冰霜符文是安全的'); }
    if (r < 0.25 && s.ph < 3) s.ph = 3;
    if (s.t % 540 === 0) for (let i = 0; i < 3; i++) s.lava.push({ x: H.x + (i - 1) * HH() * 1.2, y: H.y + (Math.random() - 0.5) * 40, t: -60, life: 300 });
    for (const l of s.lava) { l.t++; if (l.t > 0 && l.t % 30 === 0 && Math.hypot(H.x - l.x, (H.y - l.y) * 1.6) < HH() * 0.8) G.hurtHero(e.atk * 0.35, l.x); } s.lava = s.lava.filter(l => l.t < l.life);
    if (s.cracks) { const c = s.cracks; c.t++; if (c.t > 120 && c.t % 40 === 0 && !c.safe.some(p => Math.hypot(H.x - p[0], (H.y - p[1]) * 1.6) < HH() * 0.9)) G.hurtHero(e.atk * 0.5, e.x); if (c.t > 600) s.cracks = null; }
    /* r3.591.0：大招「世界之火」（血量 60% 以下起，每 25 秒；修羅以上兩波、第二波安全島換位）：全場火海，只有 3 座符文島安全 */
    if (s.ph >= 2 && !s.wf) { if (s.wfT === undefined) s.wfT = s.t + 480; else if (s.t >= s.wfT && !s.cracks) { s.wfT = s.t + 1500; s.wf = { t: 0, n: (G.GDIFF && G.GDIFF.i() >= 3) ? 2 : 1, isl: wfIsles(null) }; G.UI.banner('世界之火', '火要燒過整片大地——躲到符文島上！'); } }
    if (s.wf) { const f = s.wf; f.t++; const B1 = 150, SW = 210, B2 = 360;
      if (f.t === B1 || (f.n > 1 && f.t === B2)) { const on = f.isl.some(p => p.on && Math.hypot(H.x - p.x, (H.y - p.y) * 1.6) < HH() * 1.0);
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, r = HH() * (1.6 + (i % 3) * 1.1), x = H.x + Math.cos(a) * r, y = H.y + Math.sin(a) * r / 1.6; if (!f.isl.some(p => Math.hypot(x - p.x, (y - p.y) * 1.6) < HH() * 1.2) && B.burn) B.burn(x, y, 0.9, 150); }
        SC.shake = Math.max(SC.shake || 0, 16); { const g = G.OLB && G.OLB.GX; if (g) { g.flash(0.35, '255,170,90'); g.darken(0.25, 40); } if (!on) { G.hurtHero(e.atk * 2.4, e.x); if (g) g.blow(H.x, H.y, 0, 1.8); } } }   /* r3.664.0：世界之火炸開＝橘色閃光、沒躲好震飛 */
      if (f.n > 1 && f.t === SW) { for (const p of f.isl) { p.on = 0; p.br = 1; if (B.crack) B.crack(p.x, p.y, 1.1); } f.isl = f.isl.concat(wfIsles(f.isl)); G.UI.toast('符文島裂了——換到新的島！'); }
      if (f.t > (f.n > 1 ? B2 : B1) + 40) s.wf = null; } }
  /* 符文島：主角四周 3 座（相隔 120 度、距離 2.2～3 身），避開舊島 */
  function wfIsles(old) { const a0 = Math.random() * 6.283, L = []; for (let i = 0; i < 3; i++) { const a = a0 + i * 2.094 + (old ? 1.047 : 0), r = HH() * (2.2 + Math.random() * 0.8), p = SC.snap(H.x + Math.cos(a) * r, H.y + Math.sin(a) * r / 1.6, 'walk', 160) || [H.x, H.y];
      L.push({ x: p[0], y: p[1], on: 1, br: 0, st: i === 1 ? 'G09_stele' : 'G12_runestone' }); } return L; }
  const WIM = {}; const wim = n => { let im = WIM[n]; if (!im) { im = WIM[n] = new Image(); im.src = 'a/gd/props/' + n + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  function wfDraw(s) { const f = s.wf; if (!f) return; const B1 = 150, B2 = 360, end = f.n > 1 ? B2 : B1, k = f.t < end ? Math.min(1, f.t / 90) : Math.max(0, 1 - (f.t - end) / 40), V = SC.view();
    ctx.save(); ctx.globalAlpha = 0.32 * k; ctx.fillStyle = '#ff4a10'; ctx.fillRect(SC.cam.x - V.vw / 2, SC.cam.y - V.vh / 2, V.vw, V.vh); ctx.restore();
    const pc = wim('G09_portal_lit'); for (const p of f.isl) { if (p.br && f.t > 260) continue; const dk = SC.depth(p.y), a = p.br ? Math.max(0, 1 - (f.t - 210) / 50) : 1;
      if (!p.br && G.WARNFX) G.WARNFX.mark(ctx, p.x, p.y, HH() * 1.05 * dk, HH() * 0.42 * dk, '', true, null, f.t);   /* r3.594.0：安全區藍圈 */
      ctx.save(); ctx.globalAlpha = a; if (pc) { const w = HH() * 2.2 * dk, h = w * pc.naturalHeight / pc.naturalWidth; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * (0.75 + 0.2 * Math.sin(G.t * 0.12)); ctx.drawImage(pc, p.x - w / 2, p.y - h / 2, w, h); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a; }
      const st = wim(p.st); if (st) { const h = HH() * 1.15 * dk, w = h * st.naturalWidth / st.naturalHeight; ctx.drawImage(st, p.x - w / 2, p.y - h + h * 0.06, w, h); } ctx.restore(); } }
  function finalEnd() { const f = FB; FB = null; for (const id of NORN) { const a = f && f.al[id]; if (a && B.allies.includes(a)) B.allyEnd(a); } F().rg_final = 1; G.SAVE.markDirty(); if (f && f.onDone) f.onDone(); }
  const fs0 = G.fxStep; G.fxStep = function () { fs0(); try { if (SU && SC.id === 'G13') suStep(); else if (SU && SC.id !== 'G13') SU = null; } catch (x) { console.warn('surtr', x); } };
  const dl0 = G.drawLoot; G.drawLoot = function () { const r = dl0.apply(this, arguments); const s = SU, WF = G.WARNFX; if (!s || !WF || SC.id !== 'G13') return r;
    for (const l of s.lava) { const a = l.t < 0 ? 0.25 + 0.2 * Math.sin(l.t * 0.4) : Math.min(1, (l.life - l.t) / 30); WF.soft(ctx, l.x, l.y, HH() * 0.8, HH() * 0.3, l.t < 0 ? '255,120,60' : '255,90,20', 0.55 * a); }
    if (s.cracks) { ctx.save(); ctx.globalAlpha = Math.min(0.35, s.cracks.t / 200); ctx.fillStyle = '#ff5a14'; const V = SC.view(); ctx.fillRect(SC.cam.x - V.vw / 2, SC.cam.y - V.vh / 2, V.vw, V.vh); ctx.restore(); for (const p of s.cracks.safe) WF.mark(ctx, p[0], p[1], HH() * 0.9, HH() * 0.32, '140,210,255', true, '冰霜符文', s.t); }
    wfDraw(s); return r; };
  const df0 = G.drawFx; G.drawFx = function (Z) { const r = df0.apply(this, arguments); const s = SU; if (s && s.fire && SC.id === 'G13') { const V = SC.view(), q = Math.min(1, s.fire.t / 180); ctx.save(); ctx.globalAlpha = s.fire.t < 180 ? 0.15 + 0.35 * q : Math.max(0, 0.9 - (s.fire.t - 180) / 40);
      ctx.fillStyle = s.fire.t < 180 ? '#ff7a2a' : '#fff0c0'; ctx.fillRect(SC.cam.x - V.vw / 2, SC.cam.y - V.vh / 2, V.vw, V.vh); ctx.restore(); if (s.fire.t < 180) G.txt('世界之火 ' + Math.ceil((180 - s.fire.t) / 60), SC.cam.x, SC.cam.y - V.vh * 0.3, 16, '#fff2d0', 'center'); } return r; };
  Q.add({ id: 'rg_m5', ch: 13, main: true, after: 'rg_m4', title: '最終決戰', desc: '樹頂的天空，一半是冰，一半是火。', reward: { exp: 2000, gold: 1500 },
    steps: [{ t: 'goto', map: 'G13', text: '從世界樹丘陵登上世界樹頂', lines: [] }, { t: 'fn', map: 'G13', text: '世界樹頂：諸神黃昏', run(q, done) { finalStart(done); } }] });

  /* ============================ 第 6 段：尾聲 ============================ */
  Q.add({ id: 'rg_m6', ch: 13, main: true, after: 'rg_m5', title: '擊退', desc: '回奧丁大廳。', reward: { exp: 1000, gold: 1000 },
    steps: [{ t: 'talk', map: 'G11', at: [1400, 540], name: '奧丁', text: '奧丁大廳：見奧丁', lines: [...G.LN('rg_m6.1'),
      act(() => { F().rg_end = 1; G.SAVE.markDirty(); G.RPG.d().eiyu = (G.RPG.d().eiyu || 0) + 100; G.STORY.later(30, () => G.UI.banner('諸神黃昏　擊退', '英靈之證 +100・奧丁大廳「諸神黃昏的回憶」開放')); })] }] });

  /* ============================ 之後：回憶、合戰開戰點、世界事件 ============================ */
  function memReward() { const f = F(), wk = Math.floor(Date.now() / 6048e5); if (f.rgWeek !== wk) { f.rgWeek = wk; return 60; } const day = new Date().toDateString(); if (f.eiyuDay !== day) { f.eiyuDay = day; f.eiyuToday = 0; }
    const n = Math.max(0, Math.min(10, 50 - (f.eiyuToday || 0))); f.eiyuToday = (f.eiyuToday || 0) + n; return n; }
  const payMem = why => { const n = memReward(); if (n) { G.RPG.d().eiyu = (G.RPG.d().eiyu || 0) + n; G.UI.banner('英靈之證 +' + n, why); } else G.UI.toast('今天的英靈之證已經拿滿了'); G.SAVE.markDirty(); };
  let memo = null;
  function memory() { G.DLG.start([...G.LN('234_ragnarok.6'), { choice: [{ label: '英靈合戰', then: [{ do: () => { memo = 'war'; SC.trans = { t: 0, to: 'G12', at: null }; } }] },
    { label: '最終決戰', then: [{ do: () => { memo = 'final'; SC.trans = { t: 0, to: 'G13', at: null }; } }] }, { label: '離開', then: [] }] }]); }
  const MARK = { G11: [['rgmem', 1330, 560, '諸神黃昏的回憶', () => F().rg_end, memory]],
    G12: [['rgwar', 420, 660, '英靈營地：開戰', () => (warDone || memo === 'war') && !(G.RGWAR.W() && !G.RGWAR.W().done), () => warStart(() => { if (memo === 'war') { memo = null; payMem('回憶・英靈合戰'); } else if (warDone) warDone(); })]],
    G13: [['rgfin', 520, 640, '回憶・最終決戰', () => memo === 'final' && !FB, () => finalStart(() => { memo = null; payMem('回憶・最終決戰'); })]] };
  setInterval(() => { try { const HB = G.HUB, M = MARK[SC.id]; if (!HB || !HB.marks || !M || SC.trans) return;
      for (const [id, x, y, label, ok, run] of M) { const has = HB.marks.some(m => m.id === id); if (!ok()) { if (has) HB.marks = HB.marks.filter(m => m.id !== id); continue; } if (has) continue;
        const p = (SC.snap && SC.snap(x, y, 'walk', 200)) || [x, y]; HB.marks.push({ id, gq: id === 'rgwar' ? 'rg_m4' : null, x: p[0], y: p[1], label, kind: 'look', main: false, run: () => { HB.marks = HB.marks.filter(m => m.id !== id); run(); } }); } } catch (x) {} }, 800);

  /* 世界事件：冰火巨人入侵（擊退後，每分鐘 4% 機率在一張野外地圖出現；打倒巨人隊長雪停） */
  const fieldMaps = () => Object.keys(G.D.scenes).filter(id => /^W_R\d\d_\d\d$/.test(id) && (!G.HUB || !G.HUB.chOf || G.HUB.chOf(id) <= (G.HUB.cur ? G.HUB.cur() : 12)));
  setInterval(() => { try { const f = F(); if (!f.rg_end || G.mode !== 'play') return; if (f.rgInv && !f.rgInv.done) return; if (Math.random() > 0.04) return; const L = fieldMaps(); if (!L.length) return;
      const map = L[Math.floor(Math.random() * L.length)]; f.rgInv = { map, t: Date.now() }; G.SAVE.markDirty(); G.UI.banner('冰火巨人入侵', ((G.D.scenes[map] || {}).name || map) + '下起了雪——有巨人在那裡'); } catch (x) {} }, 60000);
  let invArm = null; const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); const v = F().rgInv; if (!v || v.done || v.map !== id) return; invArm = id;
    G.STORY.later(80, () => { if (SC.id !== id) return; G.ASSET.enemies(['gd_frost_giant', 'gd_fire_giant']); G.STORY.later(30, () => { if (SC.id !== id) return; const c = SC.def.nodes && SC.def.nodes.center || [H.x + 200, H.y];
        for (let i = 0; i < 7; i++) { const e = G.spawnOni(c[0] + (i - 3) * 60, c[1] + (i % 2 ? 30 : -30), 20 + i * 10, (G.RPG.effLv ? G.RPG.effLv() : d().lv) + 2, i % 2 ? 'gd_fire_giant' : 'gd_frost_giant'); if (e) e.ev = 1; }
        const cap = G.spawnOni(c[0] + 120, c[1], 80, (G.RPG.effLv ? G.RPG.effLv() : d().lv) + 5, 'gd_frost_giant'); if (cap) { cap.ev = 1; cap.elite = '巨人隊長'; cap.ratio *= 1.3; cap.hp = cap.hpMax = cap.hpMax * 6; cap._rgcap = 1; } G.UI.toast('巨人隊長在這裡——打倒牠，雪就會停'); }); }); };
  setInterval(() => { try { const v = F().rgInv; if (!v || v.done || SC.id !== v.map || invArm !== v.map) return; const cap = G.E.find(e => e._rgcap); if (cap && cap.st === 'dead') { v.done = 1; invArm = null; G.RPG.d().eiyu = (G.RPG.d().eiyu || 0) + 15; G.SAVE.markDirty(); G.UI.banner('擊退冰火巨人', '雪停了・英靈之證 +15'); } } catch (x) {} }, 500);

  /* r3.511.0：寫在 run() 裡的旗標，宣告給測試跳章補 */
  if (Q.by.rg_m4) Q.by.rg_m4.sets = ['rg_war']; if (Q.by.rg_m5) Q.by.rg_m5.sets = ['rg_final'];
  G.RAGNAROK = { finalStart, warStart, memory, SU: () => SU, FB: () => FB,
    suTest: e => { SU = { e, t: 0, lava: [], cracks: null, fire: null, ph: 2 }; ['G09_portal_lit', 'G12_runestone', 'G09_stele'].forEach(wim); return SU; } };   /* r3.591.0：測試用（直接用場上敵人當蘇爾特） */
}));

/* ■ 235_rg_war
 * 說明    : 合戰的北歐版（獨立模式，不動 93_kassen）：
 *           ・資源＝靈氣：開場 300、每秒 +3、殺敵 +10／精英 +40；出兵、戰中升級兵種（Lv1～5，每級血量／攻擊 +15%）。
 *           ・沒有建築；本陣＝英靈營地（火盆＋符文石柱＋圓盾牆，不插旗）：範圍內主角與英靈每秒回 2%；本陣血量歸零或主角倒下＝失敗。
 *           ・兵種 6：英靈劍盾、英靈飛斧（遠）、英靈雙刀、英靈大斧、狼皮狂戰士（血越少越強）、女武神（治療）。一次出一隊（女武神 2 名，其他 3 名），場上最多 18 名。
 *           ・戰略 6（各自冷卻）：戰吼、盾牆、狂戰之怒、女武神降臨、霜之符文、渡鴉偵察。
 *           ・中段 3 顆符文石：我方（含主角）在範圍內、敵方不在，持續 5 秒＝佔領（敵方同樣能搶回）。
 *             提爾＝攻擊 +15%、阿爾吉茲＝防禦 +15%、萊多＝攻擊速度 +15%（誰持有誰生效）。第 4 波起敵人會分兵搶石頭。
 *           ・10 波；第 10 波隊長＝霜巨人王。守過 10 波＝勝利。
 *           素材未到前：本陣、符文石、兵種與戰略圖示用程式畫的簡圖；英靈兵沿用 gd_einherjar_* 圖，腳下藍圈標示我方。
 * 介面    : G.RGWAR.start({ onWin, onLose })、G.RGWAR.on()
 * 依賴    : 03_actors（spawnOni／tryMove／damageOni／hurtHero）、49_party（tap 掛勾）、226（OCC 排序 {y, oc:{fn}}）、221_warnfx
 */
G.MOD(2170, '235_rg_war', (function () {
  'use strict';
  const ctx = G.ctx, SC = G.SC, H = G.H, A = G.ANIM, HH = G.FN.hh, S = G.FN.depth, TK = 1000 / 60;
  const R = G.FN.rnd, pick = G.FN.pick;
  const MAP = 'G12', CAMP = [300, 650], SPAWN = [[1560, 700], [1500, 560], [1300, 520]];
  const STONE = [['tiwaz', 'ᛏ', '提爾', '攻擊', 760, 560], ['algiz', 'ᛉ', '阿爾吉茲', '防禦', 920, 760], ['raidho', 'ᚱ', '萊多', '攻速', 1090, 620]];
  const UNIT = G.DATA['235_rg_war'].UNIT;
  const UK = ['sword', 'axe', 'twin', 'great', 'ulf', 'valk'];
  const TAC = [['cry', '戰吼', '全軍攻擊 +20%（15 秒）', 40], ['wall', '盾牆', '我方受傷 −30%（10 秒）', 45], ['fury', '狂戰之怒', '我方攻擊速度 +25%（12 秒）', 45],
    ['valk', '女武神降臨', '補一隊女武神＋全軍回 15%', 70], ['frost', '霜之符文', '敵軍減速 40%（8 秒）', 50], ['raven', '渡鴉偵察', '標出下兩波的來向', 30]];
  const FOES = ['gd_frost_giant', 'gd_fire_giant', 'gd_draugr', 'gd_dark_elf', 'gd_muspell'];
  let W = null;
  const on = () => !!(W && !W.done && SC.id === MAP);

  /* ============================ 開始／結束 ============================ */
  function start(o) { if (W && !W.done) return; G.ASSET.enemies(UK.map(k => UNIT[k].u).concat(FOES));
    const hl = G.RPG.effLv ? G.RPG.effLv() : G.RPG.d().lv, lv = Math.round(hl * 1.5), base   /* r3.472.0：丘陵合戰＝主角有效等級 × 1.5（等同修羅；減傷 +20%） */ = (H.hpMax || 200) * 8;
    W = { o: o || {}, hl, t: 0, wave: 0, ph: 'prep', T: 600, sp: 300, lv, units: [], q: [], qT: 0, camp: { x: CAMP[0], y: CAMP[1], hp: base, hpMax: base, fl: 0 }, ulv: {}, buf: {}, tcd: {}, scout: null, sqN: {}, cu: {}, ordAll: 'atk', stAll: null, sel: null, tab: 'u', fold: 0,
      stones: STONE.map(s => ({ k: s[0], g: s[1], n: s[2], d: s[3], x: s[4], y: s[5], own: 0, prog: 0, who: 0 })), kills: 0, done: false };
    for (const p of ['west', 'p13', 'p14', 'p15', 'p16']) SC.lock[p] = '英靈合戰中，不能離開';
    G.UI.banner('英靈合戰', '守住英靈營地 10 波・中間的符文石搶下來有加成'); }
  function finish(ok, why) { if (!W || W.done) return; W.done = true; for (const k in SC.lock) if (/合戰/.test(SC.lock[k] || '')) SC.lock[k] = null;
    for (const e of G.E) if (e._rg && e.st !== 'dead') { e.hp = 0; e.st = 'dead'; e.t = 0; }
    G.UI.banner(ok ? '英靈合戰　勝利' : '英靈合戰　失敗', why || ''); const o = W.o; G.STORY.later(90, () => { (ok ? o.onWin : o.onLose) && (ok ? o.onWin() : o.onLose()); }); }

  /* ============================ 波次 ============================ */
  function waveList(w) { const L = [], n = 6 + w * 2; for (let i = 0; i < n; i++) L.push({ t: pick(w < 3 ? ['gd_draugr', 'gd_frost_giant'] : w < 6 ? ['gd_draugr', 'gd_frost_giant', 'gd_fire_giant', 'gd_dark_elf'] : ['gd_frost_giant', 'gd_fire_giant', 'gd_dark_elf']), r: SPAWN[(i + w) % SPAWN.length] });
    if (w >= 5) L.push({ t: 'gd_muspell', r: SPAWN[0], elite: 1 }); if (w === 10) L.push({ t: 'gd_frost_giant', r: SPAWN[1], boss: 1 }); return L; }
  function nextWave() { if (W.wave >= 10) return finish(true, '守住了 10 波'); W.wave++; W.ph = 'wave'; W.q = waveList(W.wave); W.qT = 0; G.UI.toast('第 ' + W.wave + '／10 波' + (W.wave === 10 ? '・霜巨人王來了！' : ''));
    if (W.scout && W.scout.n > 0) W.scout.n--; }
  function spawnFoe(q) { const e = G.spawnOni(q.r[0] + R(-30, 30), q.r[1] + R(-30, 30), 10, W.lv, q.t); if (!e) return; if (G.FOES && !q.boss) G.FOES.initFoe(e); e._rg = 1; e.ev = 1; e.cd = 40 + Math.random() * 40;
    const k = 1 + W.wave * 0.12; e.hp = e.hpMax = Math.round(e.hpMax * k); if (q.elite) { e.elite = '炎之巨人'; e.hp = e.hpMax = e.hpMax * 3; }
    if (q.boss) { e.boss = true; e.elite = '霜巨人王'; e.ratio *= 1.5; e.hp = e.hpMax = e.hpMax * 14; e.atk = Math.round(e.atk * 1.6); if (G.BAL && G.BAL.applyBoss) G.BAL.applyBoss(e, 'mini', { keepAtk: 1 }); W.bossE = e; }   /* r3.665.0 頭目契約 */
    if (W.wave >= 4 && Math.random() < 0.3) e.rgS = pick(W.stones); }
  function waveStep() { if (W.q.length && --W.qT <= 0) { spawnFoe(W.q.shift()); W.qT = 70; }
    if (!W.q.length && !G.E.some(e => e._rg && e.st !== 'dead')) { if (W.wave >= 10) return finish(true, '守住了 10 波'); W.ph = 'rest'; W.T = 480; W.sp += 60; G.UI.toast('第 ' + W.wave + ' 波擊退・靈氣 +60・休息 8 秒'); } }

  /* ============================ 敵人 AI：打主角交給原本；否則打英靈、搶符文石、打本陣 ============================ */
  const oni0 = G.oniStep; G.oniStep = function (e) { if (!e || !e._rg || !on()) return oni0(e); return foeStep(e); };
  const campT = () => ({ b: W.camp, x: W.camp.x, y: W.camp.y, r: HH() * 1.2, alive: () => W.camp.hp > 0, hurt: d => { W.camp.hp -= d; W.camp.fl = 6; W.camp.hT = W.t; if (W.camp.hp <= 0) finish(false, '英靈營地被攻破'); } });
  const unitT = u => ({ u, x: u.x, y: u.y, r: 10, alive: () => u.hp > 0, hurt: d => hurtUnit(u, d) });
  function target(e) { const dh = Math.hypot(H.x - e.x, (H.y - e.y) * 1.4);
    /* r3.471.0：主角在旁邊時，英靈／希格倫／支援比主角近（或差不多近）就先打他們；支援頭目、召喚英靈也會被打 */
    if (H.hp > 0 && dh < 200) { let near = false; for (const u of W.units) if (u.hp > 0 && Math.hypot(u.x - e.x, (u.y - e.y) * 1.4) <= dh + 40 && (!G.SLOT || G.SLOT.free(e, unitT(u)))) { near = true; break; }
      const sw = G.SUPT && G.SUPT.near(e, dh + 40, 200); if (sw) return sw; if (!near) return null; }
    if (W.wave % 2 === 0 && /giant/.test(e.type || '')) { /* r3.449.0：偶數波的巨人直衝營地，只掃擋在面前的英靈 */ for (const u of W.units) if (u.hp > 0 && Math.hypot(u.x - e.x, (u.y - e.y) * 1.4) < 60) return unitT(u); return campT(); }
    let b = null, bd = 170; for (const u of W.units) { if (u.hp <= 0) continue; const d = Math.hypot(u.x - e.x, (u.y - e.y) * 1.4); if (d < bd) { bd = d; b = u; } }
    const sg = G.RGSIG && G.RGSIG.T && G.RGSIG.T(); if (sg && Math.hypot(sg.x - e.x, (sg.y - e.y) * 1.4) < bd) return sg;
    { const sw = G.SUPT && G.SUPT.near(e, bd, 170); if (sw) return sw; }   /* r3.448.0：希格倫也會被當目標 */
    if (b) return unitT(b);
    if (e.rgS && e.rgS.own !== -1) return { x: e.rgS.x, y: e.rgS.y, r: 0, stone: 1, alive: () => e.rgS.own !== -1, hurt: () => {} };
    return campT(); }
  function foeStep(e) { if (e.delay > 0 || e.st === 'dead' || e.st === 'hurt' || e.stun > 0) return oni0(e);
    if (e.kt === undefined || G.t % 15 === (e.ph | 0) % 15 || (e.kt && !e.kt.alive())) e.kt = target(e); const T = e.kt; if (!T) { /* 打主角：交給原本的近戰，敵方提爾 +15%、萊多攻速 +15% */ const a0 = e.atk; if (theirs('tiwaz')) e.atk = Math.round(a0 * 1.15); if (theirs('raidho') && e.st === 'walk' && e.cd > 0) e.cd -= 0.15; try { return oni0(e); } finally { e.atk = a0; } }
    e.t++; if (e.flash > 0) e.flash--; if (e.kb) { const nx = e.x + e.kb; if (SC.walkable(nx, e.y)) e.x = nx; e.kb *= 0.8; if (Math.abs(e.kb) < 0.2) e.kb = 0; }
    G.enemyDebStep && G.enemyDebStep(e);
    const bx = G.bodyX(e), reach = T.stone ? 30 : (T.r || 20) + 34 + bx, dx = T.x - e.x, dy = T.y - e.y, dd = Math.hypot(dx, dy * 1.4);
    const slow = W.buf.frost > W.t ? 0.6 : 1, sp = (e.boss ? 0.9 : 1.05) * slow, ras = theirs('raidho') ? 1.15 : 1;   /* r3.448.0：敵方萊多＝攻速（原本誤做成移動） */
    if (e.st === 'walk') { if (Math.abs(dx) > 4) e.face = Math.sign(dx); e.cd -= ras;
      if (dd <= reach) { if (!T.stone && e.cd <= 0 && (!G.SLOT || G.SLOT.ok(e, T))) { e.st = 'atk'; e.t = 0; e.atkHit = false; const u = G.enemyUnit(e.type), rec = u && (u.act.attack || u.act.atk); e.atkMs = (rec ? Math.max(600, A.dur(rec)) : 966) * 1.5 * (e._cwu || 1) / ras; } }
      else { const n = Math.hypot(dx, dy) || 1; G.tryMove(e, dx / n * sp, dy / n * sp * 0.75); } }
    else if (e.st === 'atk') { const ms = e.t * TK; if (!e.atkHit && ms >= e.atkMs * 0.48) { e.atkHit = true; if (T.alive() && dd <= reach * 1.3) { const k = theirs('tiwaz') ? 1.15 : 1; T.hurt(e.atk * k, e); G.FX.push({ k: 'dust', x: T.x, y: T.y, t: 0, life: 16 }); } }
      if (ms >= e.atkMs) { e.st = 'walk'; e.t = 0; e.cd = (60 + Math.random() * 50) * (e._cit || 1); } } }

  /* ============================ 英靈 ============================ */
  /* r3.448.0：英靈強度＝同級基準（主角有效等級，不加 50）×等級倍率；3／6／10 級起帶主角的力量；照原本合戰套遊戲難度 */
  const TIER = [0.6, 0.68, 0.76, 0.84, 0.92, 1.0, 1.1, 1.2, 1.3, 1.4], ULV = 10, UPC = 80, CAL = { hp: 1, atk: 1 };
  const tier = k => TIER[Math.min(ULV, W.ulv[k] || 1) - 1], heroB = k => { const L = W.ulv[k] || 1; return L >= 10 ? 0.3 : L >= 6 ? 0.15 : L >= 3 ? 0.05 : 0; };
  const gdf = G.FN.diffMul, refHp = () => G.LVS.hp(W.hl) * (G.EHP || 1) * gdf().hp, refAtk = () => G.LVS.atk(W.hl) * gdf().atk;
  const uHp = k => ((refHp() * tier(k) + (H.hpMax || 200) * heroB(k)) * UNIT[k].hp * CAL.hp), uAtk = k => (refAtk() * tier(k) + ((G.RPG.S && G.RPG.S.atk) || 0) * heroB(k)) * CAL.atk;
  const campR = () => HH() * 2.5 * (1 + 0.15 * ((W.cu.heal || 1) - 1));
  /* 本陣強化：營地盾牆（血量 +20%／級）、營火（回血範圍 +15%／級），Lv1～5，花費 120×級 */
  function campUp(k) { const L = W.cu[k] || 1; if (L >= 5) return G.UI.toast('已經是最高級'); const c = 120 * L; if (W.sp < c) return G.UI.toast('靈氣不夠（升級要 ' + c + '）'); W.sp -= c; W.cu[k] = L + 1;
    if (k === 'hp') { const r = W.camp.hp / W.camp.hpMax; W.camp.hpMax *= 1.2; W.camp.hp = W.camp.hpMax * r; } G.UI.toast((k === 'hp' ? '營地盾牆' : '營火') + ' 升到 Lv' + (L + 1)); }
  /* 軍令：對全軍（之後出的隊也套用）或單一隊伍下令 */
  function command(k, st) { const sq = W.sel; if (sq) { sq.ord = k; sq.stone = st || null; } else { W.ordAll = k; W.stAll = st || null; for (const u of W.units) if (u.sq) { u.sq.ord = k; u.sq.stone = st || null; } }
    G.UI.toast((sq ? UNIT[sq.k].n + sq.i + ' 隊' : '全軍') + '：' + ({ atk: '前進', hold: '固守', camp: '回營', stone: '搶' + ((W.stones.find(q => q.k === st) || {}).n || '') + '符文石' })[k]); }
  const mine = k => W.stones.some(s => s.k === k && s.own === 1), theirs = k => W.stones.some(s => s.k === k && s.own === -1);
  function dispatch(k, free) { const U = UNIT[k]; if (!free) { if (W.sp < U.cost) return G.UI.toast('靈氣不夠（' + Math.floor(W.sp) + '／' + U.cost + '）'); if (W.units.filter(u => u.hp > 0).length >= 18) return G.UI.toast('英靈已經滿了'); }
    else if (W.units.filter(u => u.hp > 0).length >= 24) return;   /* 希格倫叫的援軍：免費、上限放寬到 24 */
    if (!free) W.sp -= U.cost; W.sqG = (W.sqG || 0) + 1; const n = U.n0 || 3, hp = uHp(k), sq = { k, i: (W.sqN[k] = (W.sqN[k] || 0) + 1), g: W.sqG, ord: W.ordAll || 'atk', stone: W.stAll || null };
    for (let i = 0; i < n; i++) W.units.push({ k, U, sq, x: W.camp.x + 40 + R(-20, 20), y: W.camp.y + (i - 1) * 22, hp, hpMax: hp, face: 1, st: 'walk', t: 0, cd: 20 + i * 10, ph: Math.random() * 1000, fl: 0, si: i });
    G.FX.push({ k: 'dust', x: W.camp.x + 40, y: W.camp.y, t: 0, life: 20 }); }
  function upgrade(k) { const L = W.ulv[k] || 1; if (L >= ULV) return G.UI.toast(UNIT[k].n + ' 已經是最高級'); const c = UPC * L; if (W.sp < c) return G.UI.toast('靈氣不夠（升級要 ' + c + '）'); W.sp -= c; W.ulv[k] = L + 1;
    for (const u of W.units) if (u.k === k && u.hp > 0) { const r = u.hp / u.hpMax; u.hpMax = uHp(k); u.hp = u.hpMax * r; } G.UI.toast(UNIT[k].n + ' 升到 Lv' + (L + 1)); }
  function hurtUnit(u, d) { if (u.hp <= 0) return; let k = 1; if (W.buf.wall > W.t) k *= 0.7; if (mine('algiz')) k *= 0.85; u.hp -= d * k * 0.6; u.fl = 6; if (u.hp <= 0) { u.hp = 0; u.st = 'dead'; u.t = 0; W.lost = (W.lost || 0) + 1; } }
  const foes = () => G.E.filter(e => e._rg && e.st !== 'dead' && e.delay <= 0);
  function unitStep(u) { u.t++; if (u.fl > 0) u.fl--; if (u.st === 'dead') return;
    const O = u.sq ? u.sq.ord : 'atk', aggro = O === 'hold' ? 150 : O === 'camp' ? 120 : O === 'stone' ? 220 : 420; if (O === 'hold') { if (u.hx === undefined) { u.hx = u.x; u.hy = u.y; } } else u.hx = undefined;
    const F = foes(); let b = null, bd = aggro; for (const e of F) { const d0 = Math.hypot(e.x - u.x, (e.y - u.y) * 1.4); if (d0 >= aggro) continue; let n = 0; for (const o of W.units) if (o !== u && o.hp > 0 && o.tb === e) n++; const d = d0 + 45 * n; if (d < bd) { bd = d; b = e; } }   /* r3.444.0：已經很多人在打的敵人優先度降低 */
    u.tb = b;
    if (u.U.heal && u.cd <= 0) { const hurt = W.units.filter(o => o.hp > 0 && o.hp < o.hpMax * 0.7 && Math.hypot(o.x - u.x, o.y - u.y) < 220); if (hurt.length || (H.hp < H.hpMax * 0.7 && Math.hypot(H.x - u.x, H.y - u.y) < 220)) {
        for (const o of hurt) o.hp = Math.min(o.hpMax, o.hp + o.hpMax * 0.12); if (Math.hypot(H.x - u.x, H.y - u.y) < 220) H.hp = Math.min(H.hpMax, H.hp + Math.round(H.hpMax * 0.03)); u.cd = 150; u.st = 'atk'; u.t = 0; u.heal = 1; return; } }
    const aspd = (W.buf.fury > W.t ? 1.25 : 1) * (mine('raidho') ? 1.15 : 1);
    if (u.st === 'atk') { if (u.t * TK >= 700 / aspd) { u.st = 'walk'; u.t = 0; u.heal = 0; } else if (!u.hit && u.t * TK >= 330 / aspd && u.tg && u.tg.st !== 'dead' && !u.heal) { u.hit = 1; let m = 4 * u.U.atk * (W.buf.cry > W.t ? 1.2 : 1) * (W.buf.sig > W.t ? 1.2 : 1) * (mine('tiwaz') ? 1.15 : 1); if (u.U.fury) m *= 1 + (1 - u.hp / u.hpMax);
        G.damageOni(u.tg, m, false, false, { party: u, atk: uAtk(u.k), crit: 5, critD: 150 }); if (u.U.rg) G.FX.push({ k: 'dust', x: u.tg.x, y: u.tg.y, t: 0, life: 10 }); } return; }
    if (u.cd > 0) u.cd--;
    /* r3.444.0：固定隊形（每隊一列 3 人縱排、隊與隊前後錯開）；目的地不再每格亂數 → 到點就停 */
    const g = (u.sq && u.sq.g) || 1, band = Math.floor((g - 1) / 3) % 2, fx = ((g - 1) % 3) * 54 + band * 27, fy = ((u.si | 0) - 1) * 36 + (band ? 60 : -60);   /* 每隊一縱列 3 人（間隔 36）；三隊一排（間隔 54），第 4 隊起換到下一排 */
    let tx, ty;
    if (b) { const rch = u.U.reach + G.bodyX(b), dx0 = b.x - u.x, dy0 = b.y - u.y, d0 = Math.hypot(dx0, dy0 * 1.4), ln = ((u.si | 0) + g) % 3 - 1;
      if (d0 <= rch && Math.abs(dy0) < (u.U.rg ? 400 : 34)) { u.mv = 0; u.face = Math.sign(dx0) || u.face; if (u.cd <= 0) { u.st = 'atk'; u.t = 0; u.hit = 0; u.tg = b; u.cd = u.U.cd / aspd; } return; }
      if (u.U.rg) { const k = rch * 0.85 / Math.max(1, d0); tx = b.x - dx0 * k; ty = b.y - dy0 * k + ln * 16; }   /* 遠程：停在射程 85% 處 */
      else { const side = Math.sign(-dx0) || -1; tx = b.x + side * Math.max(24, rch * 0.75); ty = b.y + ln * 20; } }   /* 近戰：目標左右、上中下分站位 */
    else if (O === 'camp') { tx = W.camp.x + 150 + fx; ty = W.camp.y + fy; }
    else if (O === 'hold') { tx = u.hx; ty = u.hy; }
    else if (O === 'stone' && u.sq.stone) { const st = W.stones.find(q => q.k === u.sq.stone); tx = st.x + fx * 0.5 - 35; ty = st.y + fy * 0.5; }
    else { const st = W.stones.find(s => s.own !== 1); if (st) { tx = st.x + fx * 0.5 - 35; ty = st.y + fy * 0.5; }
      else { const fx0 = Math.max(W.camp.x + 200, Math.min(H.x, 1200)); if (W.front === undefined || Math.abs(fx0 - W.front) > 120) W.front = fx0; tx = W.front + fx; ty = W.camp.y - 40 + fy; } }   /* 前線位置跟主角，但移動超過 120 才換 */
    const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy * 1.4), thr = u.mv ? 6 : (b ? 10 : 18);
    if (d > thr) { const sp = u.U.sp, nx = u.x + dx / d * sp, ny = u.y + dy / d * sp * 0.7; if (SC.walkable(nx, ny)) { u.x = nx; u.y = ny; } else if (SC.walkable(nx, u.y)) u.x = nx; if (Math.abs(dx) > 3) u.face = Math.sign(dx); u.mv = 1; }
    else { u.mv = 0; if (b) u.face = Math.sign(b.x - u.x) || u.face; } }
  function sep() { const L = W.units.filter(u => u.hp > 0); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = b.x - a.x, dy = (b.y - a.y) * 1.4, d = Math.hypot(dx, dy); if (d > 0 && d < 22) { const k = (22 - d) / d * 0.25; a.x -= dx * k; b.x += dx * k; a.y -= dy * k / 1.4; b.y += dy * k / 1.4; } } }

  /* ============================ 戰略 ============================ */
  function tactic(k) { const T = TAC.find(t => t[0] === k); if ((W.tcd[k] || 0) > W.t) return G.UI.toast(T[1] + ' 冷卻中（' + Math.ceil((W.tcd[k] - W.t) / 60) + ' 秒）'); W.tcd[k] = W.t + T[3] * 60;
    if (k === 'cry') W.buf.cry = W.t + 900; else if (k === 'wall') W.buf.wall = W.t + 600; else if (k === 'fury') W.buf.fury = W.t + 720; else if (k === 'frost') W.buf.frost = W.t + 480;
    else if (k === 'valk') { const sp0 = W.sp; W.sp += UNIT.valk.cost; dispatch('valk'); if (W.sp > sp0) W.sp = sp0; for (const u of W.units) if (u.hp > 0) u.hp = Math.min(u.hpMax, u.hp + u.hpMax * 0.15); H.hp = Math.min(H.hpMax, H.hp + Math.round(H.hpMax * 0.15)); }
    else if (k === 'raven') W.scout = { n: 2 };
    G.UI.banner(T[1], T[2]); SC.shake = Math.max(SC.shake || 0, 3); }

  /* ============================ 每格 ============================ */
  const fs0 = G.fxStep; G.fxStep = function () { fs0(); if (!on()) return; W.t++;
    if (W.ph === 'prep' || W.ph === 'rest') { if (--W.T <= 0) nextWave(); } else waveStep(); if (!W || W.done) return;
    if (W.t % 60 === 0) W.sp += 3;
    for (const u of W.units) unitStep(u); if (W.t % 3 === 0) sep(); W.units = W.units.filter(u => u.hp > 0 || u.t < 60);
    /* 本陣回血 */
    if (W.t % 60 === 0) { if (Math.hypot(H.x - W.camp.x, (H.y - W.camp.y) * 1.4) < campR() && H.hp > 0 && H.hp < H.hpMax) { const v = Math.round(H.hpMax * 0.02); H.hp = Math.min(H.hpMax, H.hp + v); G.NUMS.push({ x: H.x, y: H.y - HH() - 10, v: '+' + v, heal: true, t: 0 }); }   /* r3.459.0：營火回血跳綠字 */ for (const u of W.units) if (u.hp > 0 && Math.hypot(u.x - W.camp.x, (u.y - W.camp.y) * 1.4) < campR()) u.hp = Math.min(u.hpMax, u.hp + u.hpMax * 0.02); }
    if (W.camp.fl > 0) W.camp.fl--;
    /* 符文石 */
    for (const s of W.stones) { const r = HH() * 1.5, inR = (x, y) => Math.hypot(x - s.x, (y - s.y) * 1.4) < r;
      const us = (H.hp > 0 && inR(H.x, H.y)) || W.units.some(u => u.hp > 0 && inR(u.x, u.y)), them = foes().some(e => inR(e.x, e.y)), side = us && !them ? 1 : them && !us ? -1 : 0;
      if (side && side !== s.own) { if (s.who !== side) { s.who = side; s.prog = 0; } if (++s.prog >= 300) { s.own = side; s.prog = 0; G.UI.toast((side > 0 ? '佔領了' : '敵人搶走了') + s.n + '符文石（' + s.d + ' +15%）'); } } else if (!side) s.prog = Math.max(0, s.prog - 2); else s.prog = 0; }
    /* 主角的加成（攻擊、防禦）：持有中每秒刷新 */
    if (W.t % 60 === 0 && G.BUFF) { if (mine('tiwaz') || W.buf.cry > W.t) G.BUFF.add('atk', (mine('tiwaz') ? 15 : 0) + (W.buf.cry > W.t ? 20 : 0), 70); if (mine('algiz') || W.buf.wall > W.t) G.BUFF.add('dr', (mine('algiz') ? 15 : 0) + (W.buf.wall > W.t ? 30 : 0), 70); if (mine('raidho')) G.BUFF.add('aspd', 15, 70); }
    if (H.hp <= 0) finish(false, '主角倒下了');
    if (W.bossE && W.bossE.st === 'dead' && !W.bossDone) { W.bossDone = 1; W.sp += 200; G.UI.banner('打倒霜巨人王', '靈氣 +200'); } };
  /* 殺敵給靈氣 */
  /* r3.448.0：敵方持有阿爾吉茲 → 敵人受到的傷害 −13%（主角、英靈、希格倫都算） */
  const dmA = G.damageOni; G.damageOni = function (e, mult) { if (on() && e && e._rg && theirs('algiz') && typeof mult === 'number') arguments[1] = mult * 0.87; return dmA.apply(this, arguments); };
  const ok0 = G.RPG.onKill; G.RPG.onKill = function (e) { ok0.apply(this, arguments); if (on() && e && e._rg) W.sp += e.elite ? 40 : 10; };
  const en0 = SC.enter.bind(SC); SC.enter = function (id) { if (W && !W.done && id !== MAP) { W.done = true; for (const k in SC.lock) SC.lock[k] = null; } return en0.apply(SC, arguments); };

  /* ============================ 繪製：本陣、符文石、英靈（與角色依 y 排序） ============================ */
  function drawCamp() { const c = W.camp, k = HH() * S(c.y), x = c.x, y = c.y, WF = G.WARNFX;
    if (WF) WF.soft(ctx, x, y, campR(), campR() * 0.36, '255,170,80', 0.16);
    if (!(G.RGART && G.RGART.camp(W))) { ctx.save(); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.15 + i * 0.0875) + Math.PI, sx = x + Math.cos(a) * k * 1.5, sy = y + Math.sin(a) * k * 0.55;   /* 圓盾牆（後半圈） */
      ctx.fillStyle = ['#7a4a2a', '#3c5a7a', '#8a2f2a'][i % 3]; ctx.beginPath(); ctx.ellipse(sx, sy - k * 0.25, k * 0.2, k * 0.26, 0, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#d8c08a'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#c9b27a'; ctx.beginPath(); ctx.arc(sx, sy - k * 0.25, k * 0.05, 0, 6.283); ctx.fill(); }
    ctx.fillStyle = '#6b6258'; ctx.fillRect(x - k * 0.12, y - k * 1.3, k * 0.24, k * 1.3); ctx.fillStyle = '#9fd0ff'; ctx.font = (k * 0.32 | 0) + 'px serif'; ctx.textAlign = 'center'; ctx.fillText('ᛟ', x, y - k * 0.75);   /* 符文石柱 */
    for (const s of [-1, 1]) { const bx = x + s * k * 0.75, by = y + k * 0.1; ctx.fillStyle = '#3a3330'; ctx.fillRect(bx - k * 0.12, by - k * 0.5, k * 0.24, k * 0.5); const f = 0.8 + 0.2 * Math.sin(G.t * 0.3 + s);   /* 火盆 */
      const g = ctx.createRadialGradient(bx, by - k * 0.6, 1, bx, by - k * 0.6, k * 0.35 * f); g.addColorStop(0, 'rgba(255,240,180,.95)'); g.addColorStop(0.5, 'rgba(255,140,40,.8)'); g.addColorStop(1, 'rgba(200,40,10,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(bx, by - k * 0.6, k * 0.22 * f, k * 0.36 * f, 0, 0, 6.283); ctx.fill(); }
    ctx.restore(); } const w = k * 2, r = c.hp / c.hpMax; if ((c.hT !== undefined && W.t - c.hT < 300) || r < 0.3) return;   /* 上方已經有營地血條，場上這條就不重複畫 */ ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x - w / 2, y - k * 1.55, w, 5); ctx.fillStyle = c.fl ? '#fff' : '#ffb35a'; ctx.fillRect(x - w / 2, y - k * 1.55, w * Math.max(0, r), 5); }
  function drawStone(s) { const k = HH() * S(s.y), col = s.own > 0 ? '120,190,255' : s.own < 0 ? '255,110,90' : '190,190,190', WF = G.WARNFX;
    if (WF) (WF.soft ? WF.soft(ctx, s.x, s.y, HH() * 1.5, HH() * 0.55, col, s.own ? 0.22 : 0.12) : WF.ring(ctx, s.x, s.y, HH() * 1.5, HH() * 0.55, col, 0.45, 1.5));   /* r3.439.0：搶奪範圍改成地上的淡光暈（不畫藍圈） */ if (!(G.RGART && G.RGART.stone(s))) { ctx.save(); ctx.fillStyle = '#5c5a55'; ctx.beginPath(); ctx.moveTo(s.x - k * 0.28, s.y); ctx.lineTo(s.x - k * 0.22, s.y - k * 1.1); ctx.lineTo(s.x, s.y - k * 1.25); ctx.lineTo(s.x + k * 0.24, s.y - k * 1.05); ctx.lineTo(s.x + k * 0.28, s.y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgb(' + col + ')'; ctx.shadowColor = 'rgba(' + col + ',.9)'; ctx.shadowBlur = s.own ? 12 : 0; ctx.font = 'bold ' + (k * 0.5 | 0) + 'px serif'; ctx.textAlign = 'center'; ctx.fillText(s.g, s.x, s.y - k * 0.45); ctx.restore(); }
    if (s.prog > 0) { ctx.save(); ctx.strokeStyle = s.who > 0 ? '#9fd0ff' : '#ff8a6a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(s.x, s.y - k * 1.5, 9, -Math.PI / 2, -Math.PI / 2 + 6.283 * s.prog / 300); ctx.stroke(); ctx.restore(); }
    G.txt(s.n + '・' + s.d, s.x, s.y + 14, 9, s.own > 0 ? '#bfe0ff' : s.own < 0 ? '#ffb0a0' : '#ddd', 'center'); }
  function drawU(u) { const un = G.enemyUnit(u.U.u); if (!un) return; const X = un.act, s = S(u.y), sc0 = HH() * (un.ratio || 1) * s / (un.vm || un.refE || 140);
    const rec = u.st === 'dead' ? X.death || X.hit : u.st === 'atk' ? (u.heal ? X.skill : (u.U.fury && u.hp < u.hpMax * 0.5 && X.attack_frenzy) || X.attack) || X.walk : (!u.mv && X.idle) ? X.idle : X.walk;   /* r3.444.0：停下就播待機（原本看座標有沒有變，被互推一下就播走路） */
    const fr = A.frameAt(rec, u.st === 'walk' ? G.t * TK + u.ph : u.t * TK, u.st === 'atk' ? 700 : undefined);
    A.draw(un, fr, u.x, u.y, sc0 * (rec.k || 1), u.face < 0, u.st === 'dead' ? Math.max(0, 1 - u.t / 60) : 1);
    if (u.st !== 'dead') { const w = 24 * s; ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(u.x - w / 2, u.y - HH() * 1.25 * s, w, 3); ctx.fillStyle = '#7fc8ff'; ctx.fillRect(u.x - w / 2, u.y - HH() * 1.25 * s, w * u.hp / u.hpMax, 3); } }
  (function hk() { const O = G.OCC; if (!O || !O.add) return G.WAIT(hk, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); if (!on()) return; L.push({ y: W.camp.y, oc: { fn: drawCamp } }); for (const s of W.stones) L.push({ y: s.y, oc: { fn: () => drawStone(s) } }); for (const u of W.units) L.push({ y: u.y, oc: { fn: () => drawU(u) } }); }; })();
  /* 渡鴉偵察：在出兵點畫箭頭 */
  const dl0 = G.drawLoot; G.drawLoot = function () { const r = dl0.apply(this, arguments); if (on() && W.scout && W.scout.n > 0 && G.WARNFX) for (const p of SPAWN) G.WARNFX.mark(ctx, p[0], p[1], HH() * 0.8, HH() * 0.3, '255,200,120', true, '來襲', W.t); return r; };

  /* ============================ 介面：跟合戰同一套左下面板（兵／令／略／升，沒有「建」），上方一行戰況 ============================ */
  const BT = []; let TZ = null;
  const btn = (x, y, w, h, f) => { if (TZ) { x = TZ.x + (x - TZ.x) * TZ.z; y = TZ.y + (y - TZ.y) * TZ.z; w *= TZ.z; h *= TZ.z; } BT.push({ x, y, w, h, f }); };
  function panel(x, y, w, h) { if (G.UIV2 && G.UIV2.on) return G.UIV2.card(x, y, w, h); if (h <= 40) G.SUMI.both(x - 16, y - 4, w + 32, h + 8, 26); else G.SUMI.block(x - 5, y - 5, w + 10, h + 10); }
  /* 兵種頭像：從英靈兵待機圖裁上半身（圖示素材到之前先用） */
  function face(k, x, y, sz, a) { if (G.RGART && G.RGART.ico(k, x, y, sz, a)) return; const un = G.enemyUnit(UNIT[k].u); if (!un) return; const c = un.act.idle || un.act.walk; if (!c) return; const fr = c.f[0], im = un.imgs[fr[7] || 0]; if (!im) return;
    const sh = Math.min(fr[2], fr[3] * 0.48); ctx.save(); ctx.globalAlpha *= a; ctx.drawImage(im, fr[0] + fr[2] / 2 - sh / 2, fr[1], sh, sh, x, y, sz, sz); ctx.restore(); }
  const ORD = { atk: '前進', hold: '固守', camp: '回營', stone: '搶石' };
  function hud() { BT.length = 0; if (!on() || G.mode !== 'play' || (G.DLG && G.DLG.active())) return;
    /* 上方：營地血條＋靈氣，下面一行波數與符文石 */
    const fs = G.FS(), r = Math.max(0, W.camp.hp / W.camp.hpMax), T1 = (W.ph === 'wave' ? '第 ' + W.wave + '／10 波' : (W.wave ? '休息 ' : '布陣 ') + Math.ceil(W.T / 60) + ' 秒') + '　' + W.stones.map(s => (s.own > 0 ? '◆' : s.own < 0 ? '◇' : '・') + s.n).join(' '); ctx.font = `900 ${14 * fs}px ${G.FONT_S}`; const tw = ctx.measureText(T1).width + 20, MD = G.SUMI.mid(Math.max(236, tw), G.SUMI.eb() ? 56 : 12), cx = MD.cx, top = MD.top, bw = Math.max(80, Math.min(190, MD.w - 132));
    const hot = (W.camp.hT !== undefined && W.t - W.camp.hT < 300) || r < 0.3;   /* r3.447.0：營地沒被打就不顯示浮窗（靈氣在左下面板） */
    if (hot) { const x0 = cx - bw / 2 - 8; panel(x0 - 50, top, bw + 104, 26); G.txt('營地', x0 - 42, top + 14, 14, '#E8BB60', 'left', G.FONT_S, 900);
      ctx.fillStyle = 'rgba(255,240,208,.17)'; G.rr(x0, top + 9, bw, 8, 4); ctx.fill(); ctx.fillStyle = r > 0.5 ? '#5aa0e8' : r > 0.25 ? '#e3b24a' : '#D63C26'; G.rr(x0, top + 9, Math.max(8, bw * r), 8, 4); ctx.fill(); G.txt(Math.round(r * 100) + '%', x0 + bw + 44, top + 14, 14, '#FFF0D0', 'right', G.FONT_S, 900); }
    const y1 = top + (hot ? 32 : 1); G.SUMI.low(y1 + (W.ph !== 'wave' ? 62 : 26)); panel(cx - Math.min(MD.w - 20, tw) / 2, y1, Math.min(MD.w - 20, tw), 24); G.INKP.fit1(T1, cx, y1 + 13, Math.min(MD.w - 20, tw) - 8, 14, '#FFF0D0', 'center');
    if (W.ph !== 'wave') { const x = cx - 46, y = y1 + 34; G.SUMI.btn(x, y, 92, 26, W.wave ? '下一波' : '開戰', 1); btn(x, y, 92, 26, () => { W.T = 1; }); }
    /* 左下面板（收合時只剩一顆鍵） */
    const px = 8 + (G.SAFE.l || 0);
    if (W.fold) { const y = G.LH - 8 - (G.SAFE.b || 0) - 30; G.SUMI.btn(px, y, 96, 30, '▲ 英靈軍'); btn(px, y, 96, 30, () => { W.fold = 0; }); return; }
    const tab = W.tab, PW = 330, PH = 158, Z = Math.min(0.86, Math.max(0.74, G.LW * 0.32 / 304)), py = G.LH - 8 - (G.SAFE.b || 0) - PH * Z;
    G.SUMI.block(px - 6, py - 7, PW * Z + 12, PH * Z + 12); ctx.save(); ctx.translate(px, py); ctx.scale(Z, Z); ctx.translate(-px, -py); TZ = { x: px, y: py, z: Z };
    try {
      btn(px, py, PW, PH, () => {});
      { const x = px + PW - 26, y = py - 14; G.SUMI.btn(x, y, 24, 20, '▼'); btn(x, y, 24, 20, () => { W.fold = 1; }); }
      const TW = 52, TH = (PH - 8) / 4;
      [['u', '出兵'], ['o', '號令'], ['s', '軍略'], ['g', '升級']].forEach(([k, n], j) => { const x = px + 4, y = py + 4 + j * TH, onT = tab === k;
        if (onT) G.SUMI.red(x - 3, y - 1, TW + 8, TH - 1); G.txt(n, x + TW / 2 + 1, y + (TH - 3) / 2 + 1, 17, onT ? '#FFF0D0' : '#CDBFA2', 'center', G.FONT_S, 900); btn(x, y, TW, TH - 3, () => { W.tab = k; }); });
      const cx0 = px + TW + 10, cw = PW - TW - 16, sz = 40, r0 = py + 26, rowH = 64;
      G.txt('英靈', cx0 + 6, py + 11, 13, '#CDBFA2', 'left', G.FONT_S, 800); G.txt(W.units.filter(u => u.hp > 0).length + '／18', cx0 + 6 + 31 * fs, py + 11, 14, '#FFF0D0', 'left', G.FONT_S, 900); const rx = cx0 + 6 + 104 * fs; G.txt('靈氣', rx, py + 11, 13, '#CDBFA2', 'left', G.FONT_S, 800); G.txt('' + Math.floor(W.sp), rx + 31 * fs, py + 11, 14, '#9FD8FF', 'left', G.FONT_S, 900); ctx.fillStyle = 'rgba(232,187,96,.35)'; ctx.fillRect(cx0, py + 22, cw, 1);
      const cell = (cols, i) => { const c = cw / cols; return [cx0 + c * (i % cols) + c / 2 - sz / 2, r0 + Math.floor(i / cols) * rowH]; };
      const disc = (x, y, ok, hot, up) => { ctx.fillStyle = hot ? 'rgba(150,30,18,.95)' : up && ok ? 'rgba(40,60,90,.9)' : 'rgba(18,14,20,.85)'; ctx.beginPath(); ctx.arc(x + sz / 2, y + sz / 2, sz / 2, 0, 6.283); ctx.fill(); };
      const ring = (x, y, ok, col) => { ctx.strokeStyle = ok ? (col || 'rgba(227,194,122,.85)') : 'rgba(227,194,122,.3)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + sz / 2, y + sz / 2, sz / 2, 0, 6.283); ctx.stroke(); };
      const glyph = (x, y, t, label, ok, hot, cd, cdMax, f, col) => { disc(x, y, ok, hot); const ik = t[0] === '@' ? t.slice(1).split('|') : null; if (ik) t = ik[1]; if (!(ik && G.RGART && G.RGART.ico(ik[0], x + 3, y + 3, sz - 6, ok ? 1 : 0.45))) G.txt(t, x + sz / 2, y + sz / 2 + 1, t.length > 2 ? 12 : 17, ok ? (col || '#f3e8d2') : '#8a7f74', 'center', G.FONT_S, 900);
        if (cd > 0) { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.moveTo(x + sz / 2, y + sz / 2); ctx.arc(x + sz / 2, y + sz / 2, sz / 2, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.min(1, cd / cdMax)); ctx.fill(); ctx.restore(); G.txt(Math.ceil(cd / 60) + '', x + sz / 2, y + sz / 2 + 1, 12, '#fff', 'center', G.FONT, 900); }
        ring(x, y, ok || hot); G.txt(label, x + sz / 2, y + sz + 9, 10, ok || hot ? '#f3d98a' : '#a07a6a', 'center', G.FONT, 800); if (f) btn(x, y, sz, sz, f); };
      const unitCell = (k, x, y, up) => { const U = UNIT[k], ul = W.ulv[k] || 1, uc = UPC * ul, ok = up ? ul < ULV && W.sp >= uc : W.sp >= U.cost, cnt = W.units.filter(u => u.k === k && u.hp > 0).length;
        disc(x, y, ok, false, up); ctx.save(); ctx.beginPath(); ctx.arc(x + sz / 2, y + sz / 2, sz / 2 - 3, 0, 6.283); ctx.clip(); face(k, x + 3, y + 3, sz - 6, ok ? 1 : 0.4); ctx.restore(); ring(x, y, ok, up ? 'rgba(140,200,255,.9)' : null);
        if (ul > 1) { ctx.fillStyle = 'rgba(30,60,110,.95)'; G.rr(x + sz - 12, y - 5, 22, 14, 7); ctx.fill(); G.txt('+' + (ul - 1), x + sz - 1, y + 2, 9, '#cfe6ff', 'center', G.FONT, 900); }
        if (!up && cnt) { ctx.fillStyle = 'rgba(20,20,24,.9)'; G.rr(x - 8, y - 5, 20, 14, 7); ctx.fill(); G.txt('' + cnt, x + 2, y + 2, 9, '#e8f0ff', 'center', G.FONT, 900); }
        const nm = U.n.replace('英靈', '').replace('狼皮', '');
        G.txt(up ? nm + (ul >= ULV ? ' 滿' : ' ▲' + uc) : nm + ' ' + U.cost, x + sz / 2, y + sz + 9, 10, up ? (ok ? '#9fd0ff' : '#6f8aa0') : ok ? '#f3d98a' : '#a07a6a', 'center', G.FONT, 800);
        btn(x, y, sz, sz, () => up ? upgrade(k) : dispatch(k)); };
      if (tab === 'u') UK.forEach((k, j) => { const [x, y] = cell(3, j); unitCell(k, x, y, false); });
      else if (tab === 'g') { [['hp', 'ᛟ', '營地'], ['heal', 'ᚲ', '營火']].forEach(([k, g, n], j) => { const L = W.cu[k] || 1, c = 120 * L, [x, y] = cell(4, j); glyph(x, y, g, n + (L >= 5 ? ' 滿' : ' ▲' + c), L < 5 && W.sp >= c, false, 0, 1, () => campUp(k), '#ffd28a'); });
        UK.forEach((k, j) => { const [x, y] = cell(4, 2 + j); unitCell(k, x, y, true); }); }
      else if (tab === 'o') { const sqs = []; for (const u of W.units) if (u.hp > 0 && u.sq && !sqs.includes(u.sq)) sqs.push(u.sq); if (W.sel && !sqs.includes(W.sel)) W.sel = null;
        const sq = W.sel, cur = sq ? sq.ord : W.ordAll, cst = sq ? sq.stone : W.stAll, P = i => cell(4, i);
        glyph(...P(0), sq ? UNIT[sq.k].n.replace('英靈', '').replace('狼皮', '').slice(0, 2) + sq.i : '全軍', '對象 ▸', true, false, 0, 1, () => { const i = sqs.indexOf(W.sel); W.sel = i + 1 < sqs.length ? sqs[i + 1] : null; });
        glyph(...P(1), '進', '前進', true, cur === 'atk', 0, 1, () => command('atk'));
        glyph(...P(2), '守', '固守', true, cur === 'hold', 0, 1, () => command('hold'));
        glyph(...P(3), '營', '回營', true, cur === 'camp', 0, 1, () => command('camp'));
        W.stones.forEach((s, j) => glyph(...P(4 + j), s.g, '搶' + s.d, true, cur === 'stone' && cst === s.k, 0, 1, () => command('stone', s.k), s.own > 0 ? '#9fd0ff' : s.own < 0 ? '#ff9a80' : null));
        G.txt(sq ? ORD[sq.ord] : '', cx0 + cw - 2, py + 11, 12, '#E8BB60', 'right', G.FONT_S, 900); }
      else if (tab === 's') { const RG = ['ᚦ', 'ᛉ', 'ᚢ', 'ᚹ', 'ᛁ', 'ᚨ']; TAC.forEach((t, j) => { const [x, y] = cell(4, j), left = Math.max(0, (W.tcd[t[0]] || 0) - W.t); glyph(x, y, '@t_' + t[0] + '|' + RG[j], t[1].length > 4 ? t[1].slice(0, 4) : t[1], left <= 0, false, left, t[3] * 60, () => tactic(t[0]), '#ffe0a0'); }); }
    } finally { TZ = null; ctx.restore(); } }
  const ud0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ud0(); hud(); };
  (function hkT() { const PY = G.PARTY; if (!PY || !PY.tap) return G.WAIT(hkT, 80); const tp0 = PY.tap; PY.tap = function (p) { if (on()) for (let i = BT.length - 1; i >= 0; i--) { const b = BT[i]; if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.f(); return true; } } return tp0.apply(this, arguments); }; })();

  G.RGWAR = { start, on, finish, dispatch: (k, free) => dispatch(k, free), upgrade: k => upgrade(k), mine: k => mine(k), theirs: k => theirs(k), uHp: k => uHp(k), uAtk: k => uAtk(k), CAL, TIER, W: () => W, UNIT, TAC, BT: () => BT };
}));

/* ■ 242_rg_art
 * 說明    : 一、英靈合戰（235 呼叫）：G.RGART.camp(W)＝本陣三態（完整／受損 50% 以下／摧毀）＋兩側火盆循環＋盾牆（戰略「盾牆」期間）；
 *               G.RGART.stone(s)＝符文石灰／藍／紅三態；G.RGART.ico(key)＝兵種與戰略圖示（a/rg/ico_*.webp）。圖沒載好回傳 false＝235 用原本的程式畫法。
 *               英靈兵改用淨化版 rg_einherjar_*／rg_ulfhednar／rg_valkyrie（enemies.json），狼皮狂戰士半血以下播狂亂連擊。
 *           二、蘇爾特（234 第 5 段，G13）：本體 gd_surtr（2.6 人高）。熔岩池＝熔岩踩地＋熔岩池（生成→循環→冷卻）；第二段＝插劍＋地裂＋冰霜符文安全點；
 *               第三段＝世界之火（蓄力循環 3 秒→釋放）＋三女神金色結界＋天空半邊燃燒；第二段起每 20 秒召喚 2 名火巨人兵（場上最多 4）；
 *               炎劍橫掃第 7 格出火焰劍痕；全程畫面上緣霜邊。原本的預警圈保留（判定不變）。
 * 依賴    : 234_ragnarok（G.RAGNAROK.SU）、235_rg_war、12_anim、221_warnfx、03_actors（_an 專屬動作）
 */
G.MOD(2240, '242_rg_art', (function () {
  'use strict';
  const ctx = G.ctx, SC = G.SC, H = G.H, A = G.ANIM, HH = G.FN.hh, TK = 1000 / 60;
  const FU = 'b_rg_fx'; let fu = null, ask = 0;
  const need = () => SC.id === 'G12' || SC.id === 'G13';
  setInterval(() => { if (fu && fu.freed) { fu = null; ask = 0; }   /* r3.451.0：圖集被記憶體回收 → 重新載入（原本一直拿著空的舊圖，符文石只剩備用畫法） */
    if (fu || ask || !need()) return; ask = 1; Promise.resolve(A.load(FU)).then(() => { fu = A.get(FU); }).catch(() => { ask = 0; }); }, 700);
  const C = n => fu && fu.act[n];
  /* 世界座標畫一格：h＝整格高度（主角身高倍數） */
  function put(n, x, y, h, o) { const c = C(n); if (!c) return false; const fr = o && o.fr || (c.f.length > 1 ? A.frameAt(c, (o && o.ms !== undefined) ? o.ms : G.t * TK) : c.f[0]); if (!fr) return false;
    const im = fu.imgs && fu.imgs[fr[7]]; if (im && !(im.complete && im.naturalWidth)) return false;   /* r3.439.0：圖頁還沒載好 → 回 false 讓 235 先畫備用石頭（原本回 true 卻什麼都沒畫） */
    A.draw(fu, fr, x, y, HH() * SC.depth(y) * h / (c.cell[1] * c.k), !!(o && o.fl), o && o.a !== undefined ? o.a : 1); return true; }
  /* ---------- 圖示 ---------- */
  const IK = { sword: 'einherjar_sword', axe: 'einherjar_axe', twin: 'einherjar_twin', great: 'einherjar_great', ulf: 'ulfhednar', valk: 'valkyrie',
    t_cry: 'war_cry', t_wall: 'shield_wall', t_fury: 'berserker_fury', t_valk: 'valkyrie_descent', t_frost: 'frost_rune', t_raven: 'raven_scouting' };
  const IM = {}; const img = p => { let im = IM[p]; if (!im) { im = IM[p] = new Image(); im.src = p + '?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  function ico(k, x, y, sz, a) { const n = IK[k]; if (!n) return false; const im = img('a/rg/ico_' + n + '.webp'); if (!im) return false; const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * (a === undefined ? 1 : a);
    ctx.save(); ctx.beginPath(); ctx.arc(x + sz / 2, y + sz / 2, sz / 2, 0, 6.283); ctx.clip(); ctx.drawImage(im, x, y, sz, sz); ctx.restore(); ctx.globalAlpha = a0; return true; }
  for (const k in IK) img('a/rg/ico_' + IK[k] + '.webp');
  /* ---------- 本陣、符文石 ---------- */
  function camp(W) { const c = W.camp, r = c.hp / c.hpMax, n = r <= 0 ? 'rg_camp_destroyed' : r < 0.5 ? 'rg_camp_damaged' : 'rg_camp_normal'; if (!C(n)) return false; const d = SC.depth(c.y), k = HH() * d;
    if (G.WARNFX) G.WARNFX.soft(ctx, c.x, c.y, HH() * 2.5, HH() * 0.9, '255,170,80', 0.14);
    put(n, c.x, c.y, 2.4); if (r > 0) for (const s of [-1, 1]) put('rg_brazier', c.x + s * k * 1.85, c.y + k * 0.18, 0.95, { ms: G.t * TK + (s > 0 ? 300 : 0) });
    if (W.buf.wall > W.t) put('rg_shieldwall', c.x + k * 1.5, c.y + k * 0.25, 0.95);
    if (c.fl) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = c.fl / 12; put(n, c.x, c.y, 2.4); ctx.restore(); } return true; }
  function stone(s) { const n = 'rg_rune_' + s.k + '_' + (s.own > 0 ? 'ally' : s.own < 0 ? 'enemy' : 'neutral'); return put(n, s.x, s.y, 1.35); }
  G.RGART = { camp, stone, ico, put, fu: () => fu };
  if (G.MEM && G.MEM.pin) G.MEM.pin(() => need() ? [FU] : []);   /* r3.451.0：G12／G13 必備，不被回收 */

  /* ============================ 蘇爾特 ============================ */
  let st = null;   /* 本場演出狀態 */
  const SU = () => G.RAGNAROK && G.RAGNAROK.SU && G.RAGNAROK.SU();
  const play = (e, n, frames) => { e._an = { n, t0: G.t, u: G.t + frames }; };
  const dur = (e, n) => { const u = G.enemyUnit(e.type), c = u && u.act[n]; return c ? Math.round(A.dur(c) / TK) : 60; };
  const fs0 = G.fxStep; G.fxStep = function () { fs0(); const s = SU(); if (!s || SC.id !== 'G13') { st = null; return; } const e = s.e; if (!e || e.type !== 'gd_surtr') return;
    if (!st || st.e !== e) st = { e, pools: new Set(), crack: null, fire: null, atk: 0, trails: [], sumT: 0, mint: [] };
    try {
      if (e.st === 'dead') return;
      /* 熔岩池：新的一批出現時踩地 */
      const nw = s.lava.filter(l => !st.pools.has(l)); if (nw.length) { nw.forEach(l => st.pools.add(l)); if (!e._an || e._an.u < G.t) { play(e, 'lava_stomp', dur(e, 'lava_stomp')); G.STORY.later(24, () => { if (e.st === 'dead') return; const B = G.BOSS; if (B && B.stompFx) B.stompFx(e.x, e.y, 2.4, ['#ff7a2a', '#ffe0b0', '#2a1004']); const g = G.OLB && G.OLB.GX; if (g && Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < HH() * 2.6) g.blow(e.x, e.y, 2.4, 0.9); }); } }   /* r3.664.0：熔岩踩地＝地裂＋近身擊退震飛 */
      for (const l of st.pools) if (!s.lava.includes(l)) st.pools.delete(l);
      /* 第二段：插劍＋地裂 */
      if (s.cracks && st.crack !== s.cracks) { st.crack = s.cracks; play(e, 'sword_plant', dur(e, 'sword_plant')); G.STORY.later(30, () => { const g = G.OLB && G.OLB.GX; if (!g || e.st === 'dead') return; g.cracks(e.x + e.face * HH() * 0.8, e.y, 5.2, { P: ['#ff7a2a', '#ffe0b0', '#2a1004'], life: 2600 }); g.darken(0.3, 50); g.flash(0.3, '255,170,90'); SC.shake = Math.max(SC.shake || 0, 16); if (Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < HH() * 3.2) g.blow(e.x, e.y, 3.4, 1.4); }); }   /* r3.664.0：插劍＝巨大地裂、近身震飛 */
      /* 第三段：世界之火（蓄力 180 格循環、之後釋放） */
      if (s.fire && st.fire !== s.fire) { st.fire = s.fire; play(e, 'world_fire_charge', 180); }
      if (s.fire && s.fire.t === 180) play(e, 'world_fire', dur(e, 'world_fire'));
      /* 炎劍橫掃：進攻擊第 7 格（600ms）出劍痕 */
      if (e.st === 'atk' && st.atk !== e) { st.atk = e; G.STORY.later(36, () => { if (e.st !== 'dead') { st && st.trails.push({ x: e.x + e.face * HH() * 1.3, y: e.y - HH() * 0.9, fl: e.face < 0, t0: G.t }); const B = G.BOSS; if (B && B.slashFx) B.slashFx(e.x + e.face * HH() * 1.5, e.y - HH() * 0.9, HH() * 3.0, e.face, ['#ff7a2a', '#ffe0b0', '#2a1004'], 'SL2'); if (B && B.crack) B.crack(e.x + e.face * HH() * 2, e.y, 2.2); const dx = (H.x - e.x) * e.face, g = G.OLB && G.OLB.GX; if (g && dx > 0 && dx < HH() * 3.2 && Math.abs(H.y - e.y) < HH() * 0.9) g.blow(e.x, e.y, 3.0, 0.7, [e.face, 0]); } }); }   /* r3.664.0：炎劍橫掃＝大火弧＋地裂＋擊退 */
      if (e.st !== 'atk') st.atk = 0;
      st.trails = st.trails.filter(t => G.t - t.t0 < 30);
      /* 召喚火巨人兵（第二段起） */
      if (s.ph >= 2 && ++st.sumT % 1200 === 600 && !s.fire) { st.mint = st.mint.filter(m => m.st !== 'dead' && G.E.includes(m)); if (st.mint.length < 4) { play(e, 'summon', dur(e, 'summon'));
          G.STORY.later(42, () => { if (e.st === 'dead' || SC.id !== 'G13') return; for (const k of [-1, 1]) { const p = SC.snap(e.x + k * HH() * 1.6, e.y + HH() * 0.3, 'walk', 160) || [e.x + k * 60, e.y]; const m = G.spawnOni(p[0], p[1], 10, e.lv, 'gd_fire_giant'); if (m) { m.ev = 1; st.mint.push(m); } } }); } }
    } catch (x) { console.warn('surtr art', x); } };
  /* 地面層（畫在預警圈下面）：熔岩池、地裂、冰霜符文、結界 */
  const dl0 = G.drawLoot; G.drawLoot = function () { const s = SU(); if (fu && s && SC.id === 'G13') try {
      for (const l of s.lava) { const c = C('fx_lava_pool'); if (!c) break; const life = l.life + 60, tt = l.t + 60; put('fx_lava_pool', l.x, l.y, 0.85, { fr: lavaFrame(c, tt, life) }); }
      if (s.cracks) { const t = s.cracks.t; put('fx_lava_crack', s.e.x, s.e.y + 6, 1.4, { ms: Math.min(t * TK, 790) }); for (const p of s.cracks.safe) put('fx_frost_safe', p[0], p[1], 0.95); }
      if (s.fire) for (const a of Object.values((G.RAGNAROK && G.RAGNAROK.FB && G.RAGNAROK.FB()) ? G.RAGNAROK.FB().al : {})) if (a && G.BOSS.allies.includes(a)) for (const u of a.units) if (u.st !== 'dead') put('fx_norn_barrier', u.x, u.y + 4, 2.7, { a: 0.85 });
    } catch (x) {} return dl0.apply(this, arguments); };
  function lavaFrame(c, tt, life) { const f = c.f, ms = tt * TK, endMs = life * TK, pre = f[0][6] + f[1][6], loop = f[2][6] + f[3][6] + f[4][6] + f[5][6], post = f[6][6] + f[7][6];
    let m; if (ms < pre) m = ms; else if (ms > endMs - post) m = pre + loop + Math.min(post - 1, ms - (endMs - post)); else m = pre + ((ms - pre) % loop); let a = 0; for (const q of f) { a += q[6]; if (m < a) return q; } return f[7]; }
  /* 畫面層：霜邊、半邊燃燒的天空、世界之火；劍痕 */
  const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); const s = SU(); if (!fu || !s || SC.id !== 'G13') return r;
    try { for (const t of (st && st.trails) || []) put('fx_flame_sword_trail', t.x, t.y, 1.5, { ms: (G.t - t.t0) * TK, fl: t.fl });
      const V = SC.view(), y0 = SC.cam.y - V.vh / 2, scr = (n, x, y, w, a, ms) => { const c = C(n); if (!c) return; const fr = A.frameAt(c, ms !== undefined ? ms : G.t * TK); ctx.save(); ctx.globalAlpha = a; A.draw(fu, fr, x, y, w / (c.cell[0] * c.k), false, 1); ctx.restore(); };
      scr('fx_fimbul_frost', SC.cam.x, y0 + V.vw * 0.125, V.vw, 0.55);
      if (s.ph >= 3) scr('fx_sky_fire', SC.cam.x, y0 + V.vw * 0.25, V.vw, 0.7);
      if (s.fire) { const t = s.fire.t, a = t < 180 ? 0.25 + 0.6 * t / 180 : Math.max(0, 1 - (t - 180) / 40); const w = Math.max(V.vw, V.vh); scr('fx_world_fire', SC.cam.x, SC.cam.y, w, a); }
    } catch (x) {} return r; };
}));

/* ■ 274_rg_mix
 * 說明    : ・期間：諸神黃昏開始（rg_open）到最終決戰打完（rg_final）前。
 *           ・地點：第 1～12 章野外地圖（W_Rxx_xx），安全區、這張圖有劇情步驟、頭目戰中不出。
 *           ・機率：每次進圖 15%，混入一小隊北歐怪 3～4 隻（屍鬼、黑暗精靈、狼皮戰士、女巫），地圖原本的妖怪照常出。
 *           ・冰火巨人只在 234 的「冰火巨人入侵」事件出現，這裡不出。
 * 依賴    : 234_ragnarok（旗標）、264_gdroam（busy）、02_scene（snap）、03_actors（spawnOni）、01_assets（enemies）
 */
G.MOD(2560, '274_rg_mix', (function () {
  'use strict';
  const SC = G.SC, F = G.FN.flags, RATE = 0.15, L = ['gd_draugr', 'gd_dark_elf', 'gd_ulfhednar', 'gd_volva'];
  const rgOn = () => { const f = F(); return !!(f.rg_open && !f.rg_final); }, on = () => !!F().gd_end, rate = () => rgOn() ? RATE : 0.10;
  const busy = id => { try { return G.GDROAM && G.GDROAM.busy ? G.GDROAM.busy(id) : false; } catch (e) { return true; } };
  function mix(id) { const d = SC.def; if (SC.id !== id || !d || d.safe || busy(id)) return; const H = G.H, n = 3 + (Math.random() < 0.5 ? 1 : 0);
    const bx = H.x + (H.x < 800 ? 1 : -1) * 320, lv = d.lv || (G.RPG.d().lv || 1);
    for (let i = 0; i < n; i++) { const p = (SC.snap && SC.snap(bx + (i - 1.5) * 50, H.y + (i % 2 ? 26 : -26), 'walk', 200)) || [bx, H.y]; const e = G.spawnOni(p[0], p[1], 30 + i * 15, lv, L[Math.floor(Math.random() * L.length)]); if (e) e._rgmix = 1; }
    G.UI.toast(rgOn() ? '雪地裡混著不屬於這裡的怪物——北歐的怪物' : '異國入侵——西方的怪物出現在這裡'); }
  (function hk() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hk, 80); const en0 = G.STORY.onEnter.bind(G.STORY);
    G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments);
      try { if (on() && /^W_R\d\d_\d\d$/.test(id) && Math.random() < rate()) Promise.resolve(G.ASSET.enemies(L)).then(() => G.STORY.later(120, () => mix(id))); } catch (e) {}
      return r; }; })();
}));

/* ■ 277_rg_loot
 * 說明    : ・丘陵合戰的敵人（e._rg）倒下：不給經驗、錢、素材、裝備，也不跑其他殺敵加成，只加靈氣（一般 +10、精英 +40），頭上跳「靈氣 +N」。
 *           ・敵人等級是主角＋50，原本的經驗與掉寶會跟著暴增，所以整條殺敵獎勵直接跳過。
 *           ・最外層攔截：等其他模組都掛好（3 秒後）才包上去。任務計數（STORY.onKill）不受影響。
 * 依賴    : 07_rpg（RPG.onKill）、235_rg_war（G.RGWAR）
 */
G.MOD(2590, '277_rg_loot', (function () {
  'use strict';
  setTimeout(function hk() { const R = G.RPG; if (!R || !R.onKill || !G.RGWAR) return G.WAIT(hk, 200); const k0 = R.onKill;
    R.onKill = function (e) { const RG = G.RGWAR; if (e && e._rg && RG.on && RG.on()) { const W = RG.W(), n = e.elite ? 40 : 10; W.sp += n;
        G.NUMS.push({ x: e.x, y: e.y - G.HERO_H * (e.ratio || 1) * G.SC.depth(e.y) - 18, v: '靈氣 +' + n, t: 0 }); return; }
      return k0.apply(this, arguments); }; }, 3000);
}));

/* ■ 278_rg_assist
 * 說明    : ・丘陵合戰敵人是主角等級＋50，跟著主角攻擊算傷害的助戰會很吃力 → 在丘陵合戰打敵人時傷害 ×2：
 *             友軍頭目（妖怪村支援頭目、命運女神：26_boss allyStart 的 e.ally）、英靈降臨的 3 名英靈戰士（257 EIN，_ein）。
 *           ・只影響丘陵合戰（G.RGWAR.on()）且目標是合戰敵人（e._rg）。英靈士兵、希格倫另有自己的數值，不在此列。
 * 依賴    : 03_actors（damageOni）、235_rg_war（G.RGWAR）、26_boss（ally）、257_eqskill（_ein）
 */
G.MOD(2600, '278_rg_assist', (function () {
  'use strict';
  /* r3.460.0：改由 279_ally_power（支援友軍跟主角實際戰力走）取代，這裡不再加倍 */
}));
