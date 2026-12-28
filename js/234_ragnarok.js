/* ==========================================================================
 * 檔案    : js/234_ragnarok.js
 * 版本    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.796.0  (2026-12-18)　任務演出外傳與終章：救少女、守吊橋（村民過橋）、靈氣引怪三波、守路障、保小船、殺出重圍、守神社／港口（冰巨人）、守沙丘、守前庭、清攔船怪、攔巨人（追逐）、背靠背撐住
 * 舊版    : r3.713.0  (2026-12-12)　報告收尾：開場先提失蹤、田埂、狐嫁停頓、筆跡伏筆、立約殿與尾聲精簡、城戰喘息、心結兩套門檻、外傳接回主線、守島碑、旅途日誌、雪與道滿等重逢後才在場
 * 舊版    : r3.665.0  (2026-12-11)　頭目契約：全部頭目（章節、副本、外傳、隱藏、小頭目、世界頭目、五條再戰、蘇爾特、霜巨人王、合戰大將、嵐丸殘影）血量改成『普通難度同等級標準主角持續普攻』小頭目 60／章節 180／外傳 300／隱藏 420 秒；攻擊改標準主角生命 10%×級別；頭目吃難度減傷；五條再戰等級＝主角等級×難度倍率；世界頭目拿掉 ×1.5
 * 說明    : 觸發：外傳通關（gd_end）＋英靈之證累計取得 200 以上 → 神社下雪（全地圖雪景，到決戰結束才停）。
 *           rg_m1 預兆（神社聽孫六）→ rg_m1a 守神社／rg_m1b 守港口（順序自由）→ rg_m2 渡鴉福金傳話（妖氣之縫直通奧丁大廳）
 *           → rg_m3 奧丁說明諸神黃昏 → rg_m4 世界樹丘陵英靈合戰（235）→ rg_m5 裂空之丘決戰：奧丁對魔狼演出、芙蕾雅帶奧丁退場，
 *             主角＋三女神（同時助戰，倒下 20 秒後回來）：強化芬里爾 → 強化洛基 → 火巨人王蘇爾特（素材未到，暫用炎之巨人圖＋專屬機制）
 *           → rg_m6 尾聲（奧丁道謝：牠們只是被擊退了）。
 *           之後：奧丁大廳「諸神黃昏的回憶」（重打英靈合戰／最終決戰；英靈之證每週第一次 +60、之後 +10，與試煉共用每天 50）；
 *           世界事件「冰火巨人入侵」（隨機一張野外地圖下雪、巨人出沒，打倒巨人隊長雪停，英靈之證 +15）。
 * 旗標    : rg_open、rg_shrine、rg_port、rg_raven、rg_tale、rg_war、rg_final、rg_end；rpg.eiyuTot（累計）；flags.rgWeek、rgInv
 * 依賴    : 231／232（外傳、英靈之證、奧丁）、235_rg_war、226／229（芬里爾、洛基）、232 的 gdn_* 助戰女神、215／217（天氣）
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST, B = G.BOSS; if (!Q || !Q.add || !B) return;
  const F = () => (G.SAVE.data && G.SAVE.data.flags) || {}, d = () => G.RPG.d(), SC = G.SC, H = G.H, HH = () => G.HERO_H, ctx = G.ctx, act = Q.act;
  const say = (who, text) => ({ who, text }), nar = t => ({ who: '', text: t }), 蒼 = t => say('蒼真', t), 丁 = t => say('奧丁', t), 芙 = t => say('芙蕾雅', t), 詩 = t => say('詩蔻蒂', t), 雪 = t => say('小雪', t);
  const 鴉 = t => say('渡鴉（福金）', t), 隊 = t => say('英靈隊長', t);
  const SCN = (q, done, run, o) => (G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done()), OBJ = n => 'a/p/objs/obj_' + n + '.webp', ifp = (i, t) => (Q.ifp ? Q.ifp(i, t) : null), HK = y => G.HERO_H * G.SC.depth(y);
  const gdTrue = () => !!((F().endSeen_true || F().ending === 'true') && F().ng2_done);   /* r3.713.0：雪與道滿要等「雪的歸來」之後才在場 */
  const flag = k => Object.assign(act(() => { F()[k] = 1; G.SAVE.markDirty(); }), { _flag: k });   /* r3.488.0：_flag＝測試跳章補旗標用 */
  const go = to => act(() => { SC.trans = { t: 0, to, at: null }; });
  const PN = { shiro: '白丸', kuzuha: '葛葉', ibaraki: '茨木', hayate: '颯', shion: '汐音', yorimitsu: '源賴光', enno: '役小角', takemikazuchi: '建御雷' };
  const T = t => () => { const L = ((G.PARTY && G.PARTY.list) || []).map(P => P.id).filter(id => PN[id]); return say(L.length ? PN[L[0]] : '白丸', t); };
  const L = (...a) => () => a.flatMap(x => typeof x === 'function' ? [].concat(x()) : [x]);
  const FOE = ['gd_frost_giant', 'gd_fire_giant', 'gd_draugr', 'gd_dark_elf'];
  const QS = (o, done) => { if (!G.QSTAGE) return done(); G.QSTAGE.ritual(o, done); };   /* r3.796.0：任務演出（356） */

  /* ---------- 英靈之證累計 ---------- */
  let lastE = null; setInterval(() => { try { const r = d(); if (!r) return; const e = r.eiyu || 0; if (lastE !== null && e > lastE) { r.eiyuTot = (r.eiyuTot || 0) + (e - lastE); G.SAVE.markDirty(); } lastE = e; } catch (x) {} }, 1000);
  const trigOk = () => !!F().gd_end && ((d().eiyuTot || 0) >= 200 || (d().eiyu || 0) >= 200);

  /* ---------- 雪：事件期間全地圖下雪；冰火巨人入侵的地圖下雪 ---------- */
  const snowing = id => (F().rg_open && !F().rg_final) || (F().rgInv && F().rgInv.map === id && !F().rgInv.done);
  (function hkS() { const AX = G.AMBX, MF = G.MAPFX; if (!AX || !AX.pick || !MF || !MF.TAB) return setTimeout(hkS, 100); const p0 = AX.pick;
    AX.pick = function (id) { if (!snowing(id) || /^G1[0-6]$/.test(id) && id !== 'G12' && id !== 'G13') return p0.call(this, id); const T0 = MF.TAB, old = T0[id]; T0[id] = 'snow,mote|0.4|snow|none|snow|W';
      try { return p0.call(this, id); } finally { if (old === undefined) delete T0[id]; else T0[id] = old; } };
    let st = null; setInterval(() => { const s = snowing(SC.id); if (s !== st) { st = s; AX.sid = null; } }, 700); })();

  /* ============================ 第 1～3 段 ============================ */
  Q.add({ id: 'rg_m1', ch: 13, main: true, title: '芬布爾之冬', desc: '不是下雪的季節，卻下起了不會化的雪。', reward: { exp: 900, gold: 700 }, need: trigOk,
    steps: [{ t: 'talk', map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', text: '神社：好冷的雪', lines: L(nar('（神社。石階上積了一層薄雪。孫六縮著脖子跑上來。）'), say('孫六', '蒼真大人……您看，這是雪吧？現在明明不是下雪的季節。'),
      雪('（伸手接住雪花）好冷……這雪不會化。'), () => gdTrue() ? say('雪', '不是這片天下的雪。是從很北的地方吹來的。') : say('白丸', '雪裡有狼的味道。很大的狼。'),
      say('孫六', '還有……港口那邊傳話來，海上漂來好多冰塊，冰塊上站著人。很高、很高的人。'), T('神社也來了。兩邊都有。'), 雪('蒼真，港口交給你。神社……我們一起守。'), flag('rg_open')) }] });
  Q.add({ id: 'rg_m1a', ch: 13, main: true, after: 'rg_m1', title: '芬布爾之冬・守神社', desc: '冰巨人爬上了神社的石階。', reward: { exp: 600, gold: 400 },
    /* r3.796.0：冰巨人爬上石階，衝著撐結界的小雪去——結界是冰藍色的（356 ritual 守護模式） */
    steps: [{ t: 'fn', map: 'hub_shrine', text: '守住神社', run: (q, done) => QS({ map: 'hub_shrine', at: 'xue_stand', cam: 1.5, guard: 1, dur: 45, hitDmg: 4, foes: FOE, maxN: 4, every: 420, pose: 'gate_hold', marks: [], shards: false, inflow: false, fin: 'calm',
      sigK: 0.8, sigA: 0.8, tint: '185,225,255', sfx: ['x2_st', 'chill', '200,235,255', 1.2], title: '守住神社', sub: '冰巨人爬上了石階', barLabel: '小雪', failTitle: '結界被冰封住了', doneTitle: '冰巨人退了',
      lines: { start: '……冷得手都麻了。可是我撐得住。', hit: '……！結界、結冰了……', near: '冰巨人衝著小雪去了！' } }, done) }, { t: 'cut', map: 'hub_shrine', lines: [雪('退了……可是雪還在下。'), flag('rg_shrine')] }] });
  Q.add({ id: 'rg_m1b', ch: 13, main: true, after: 'rg_m1', title: '芬布爾之冬・守港口', desc: '冰塊上的巨人登岸了。', reward: { exp: 600, gold: 400 },
    /* r3.796.0：巨人從冰塊上登岸，衝向碼頭——守住碼頭（上方「碼頭」安危條與剩餘秒數；356 ritual 守護，無施法者） */
    steps: [{ t: 'fn', map: 'G06', text: '守住港口', run: (q, done) => QS({ map: 'G06', p: [1050, 540], caster: false, guard: 1, dur: 45, hitDmg: 4, foes: FOE, maxN: 4, every: 420, elite: true, dist: 380,
      sigil: 'fx_ally_circle', sigilU: 'x2_boss', sigK: 0.9, sigA: 0.75, tint: '185,225,255', aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.5, sfx: ['x2_st', 'chill', '200,235,255', 1.2],
      title: '守住港口', sub: '冰塊上的巨人登岸了', barLabel: '碼頭', failTitle: '碼頭被踩爛了', doneTitle: '巨人退回海上了', lines: { hit: { who: 'shiro', text: '碼頭的木板塌了一塊！' }, near: '巨人衝向碼頭了！' } }, done) },
      { t: 'cut', map: 'G06', lines: [say('船長', '好傢伙，那些巨人一腳就能踩扁一條船。……還好有你們。'), say('與力', '冰巨人說了一句話，我聽不懂。好像是……「冬天，終於來了」。'), flag('rg_port')] }] });
  Q.add({ id: 'rg_m2', ch: 13, main: true, after: ['rg_m1a', 'rg_m1b'], title: '渡鴉', desc: '一隻黑色的渡鴉在找你。', reward: { exp: 500, gold: 300 },
    steps: [{ t: 'choice', map: 'hub_shrine', at: 'xue_stand', dx: 120, u: 'n_a_crow', name: '渡鴉', key: 'rg_raven', text: '神社：鳥居上的渡鴉', lines: L(nar('（一隻黑色渡鴉落在鳥居上，抖掉翅膀上的雪。）'), 鴉('人間的劍士。'), 雪('烏、烏鴉說話了！'),
      鴉('我是福金。主人要我傳話——「冬天提前來了。上來，我把該說的都說給你聽。」'), 鴉('我替你開一條路。'), T('又要去神界。這次，帶厚一點的衣服。')),
      opts: [{ label: '前往奧丁大廳', v: 'go', lines: [flag('rg_raven'), go('G11')] }] }] });
  Q.add({ id: 'rg_m3', ch: 13, main: true, after: 'rg_m2', title: '諸神黃昏', desc: '奧丁有話要說。', reward: { exp: 700, gold: 500 },
    /* 跟著奧丁走，分三個地方聽：王座前 → 窗邊 → 牆上的浮雕 */
    steps: [{ t: 'fn', map: 'G11', at: [1400, 540], text: '奧丁大廳：聽奧丁說', run: (q, done) => SCN(q, done, S => { S.here('奧丁', '渡鴉（福金）', '芙蕾雅', '詩蔻蒂'); const H = G.H, w0 = 1.1; let od = null; const walk = (x, y, cb) => { od.act = 'walk'; S.go(od, x, y, () => { od.act = 'idle'; od.face = H.x < od.x ? -1 : 1; cb && cb(); }, 1.5); }; S.onEnd(() => { G.ODINUP = 0; });
          S.pt('a', 1390, 556, '奧丁', () => { S.rm('a'); S.say([nar('（大廳的窗外飄著雪。奧丁坐在王座上，兩隻渡鴉都回到了他的肩上。芙蕾雅、詩蔻蒂站在兩側。）'), 丁('你來了。……坐吧，這個故事有點長。'), 丁('世界有九個國度。人間、神界、巨人的國度、亡者的國度……全都掛在一棵樹上。就是你們走過的那棵，世界樹。'), 丁('樹根旁有一口泉。三位女神在泉邊，替每一個人織命運的線。'), 丁('（站起來）坐著講，會越講越老。走吧。')], () => { G.ODINUP = 1; od = S.pet('n_gd_odin', 1430, 512, w0, { face: -1 }); walk(860, 530, () => { });
            S.pt('b', 900, 560, '窗邊的奧丁', () => { if (od.x > 880) return; S.rm('b'); S.say([丁('我年輕的時候，想知道一切。所以我把一隻眼睛，丟進了智慧之泉。'), 丁('我換到了知識。也換到了一個看見就忘不掉的畫面。'), 丁('最後的冬天，連續三年不會停。人們為了一口糧互相殘殺。'), 鴉('主人每次講到這裡，都會停一下。'), 丁('福金。')], () => { walk(1090, 512);
              S.pt('c', 1060, 548, '牆上的浮雕', () => { if (od.x < 1080) return; S.rm('c'); S.ask([丁('然後，狼吞下太陽，蛇從海裡爬上岸，冥界的船從北方駛來。'), 丁('火之國的蘇爾特舉起燃燒的劍，把九個國度全部燒成灰。眾神，在那一天全部死去。'), 丁('這一天，叫作諸神黃昏。'),
                  蒼('……所以你們把芬里爾綁起來，把耶夢加得丟進海裡。'), 丁('對。我知道結局，所以我想把那一天往後推。推一年也好，推一百年也好。'), 丁('這是我能做的全部。也是我犯下的錯——我把命運綁住，命運就一直在等著掙開。'),
                  詩('洛基被拖回地底的時候……我看見那條線又動了一下。'), 芙('而且是往前動。冬天，提前來了。'), 丁('這一次，光靠神已經擋不住了。'), 丁('（拄著長槍）人間的劍士。你的刀很直。……再借我們一次。')],
                [['交給我', [丁('好。世界樹的丘陵上，巨人的大軍已經在集結了。英靈殿的戰士會跟著你。'), 芙('他們會聽你的號令。用你在人間打仗的方式，帶著他們打吧。'), flag('rg_tale')], 1]], () => { Q.setChoice('rg_tale', 'go'); S.end(); G.STORY.later(8, () => { go('G12').do(); }); }); }, { obj: null, free: 1, kind: 'talk' }); }); }, { obj: null, free: 1, kind: 'talk' }); }); }, { obj: null, free: 1, kind: 'talk' }); }, { quiet: false }) }] });

  /* ============================ 第 4 段：英靈合戰 ============================ */
  const WAR_OPEN = [nar('（丘陵上風雪交加。遠方，冰巨人與火巨人兵排成一線。我方的英靈戰士圍著本陣的火盆。）'), 隊('英靈殿的戰士，聽候差遣！'), 隊('你就是奧丁大人說的人間劍士？……好。死過一次的人，不怕再死一次。'),
    隊('丘陵中間有三顆符文石。搶下來，大家的刀會更利、盾會更硬、腳會更快。'), 隊('火盆旁邊是本陣。受了傷就回來烤烤火。……只要火不熄，我們就不會倒。'), 隊('還有——這片丘陵的靈氣越濃，英靈殿的戰士就越像生前的樣子。多砍幾個巨人，我們會越打越強。')];
  function warStart(onWin) { G.DLG.start(WAR_OPEN, () => G.RGWAR.start({ onWin: () => G.DLG.start([隊('（舉起斧頭）巨人退了！'), 隊('……可是，樹頂那邊，天空在燒。')], onWin), onLose: () => G.UI.toast('英靈合戰失敗——回營地旁的「開戰」再挑戰一次') })); }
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
      G.DLG.start([nar('（樹頂。天空一半是冰，一半是火。巨狼芬里爾掙脫了魔繩，咆哮著衝向奧丁。）'), 丁('狼。……我們終於見面了。'), say('芬里爾', '老頭。我在繩子裡想了你幾百年。'), 丁('我也是。每一天都在想。'),
        nar('（奧丁舉槍迎戰。巨狼一口咬住長槍，把奧丁甩飛出去。）'), 蒼('奧丁！'), 芙('（接住奧丁）別過來！……我帶他回去。'), { who: '奧丁', pid: 'gd_odin_wounded', text: '（咳）……三女神。命運，交給你們了。' }, 芙('蒼真，拜託你了。'),
        nar('（芙蕾雅抱著奧丁化成金光消失。三女神走到你身邊。）'), { do: () => { if (FB) { FB.wait = 0; allyKeep(); } } }, say('兀兒德', '過去，我替你擋著。'), say('薇兒丹蒂', '此刻，我跟你站在一起。'), 詩('未來……我們一起去看。')], () => { if (FB) FB.wait = 0; allyKeep(); stage1(); }); }); }
  function stage1() { bossFight('gd_fenrir', enc => { const e = enc.units[0], v = enc.v; v.ph = 3; v.str = [0, 0, 0]; v.norock = 1; v.slept = 1; e.hp = e.hpMax = e.hpMax * 1.5; },   /* 強化芬里爾：不拴繩、直接第三段 */
      () => G.DLG.start([say('芬里爾', '……又是……你們……'), nar('（洛基從火焰裡走出來。）'), say('洛基', '哎呀呀，老頭退場了？真可惜，我還準備了好多話要說呢。'), say('洛基', '沒關係，跟你們說也一樣。……這次的繩子，是我的。')], stage2)); }
  function stage2() { bossFight('gd_loki', enc => { const e = enc.units[0], v = enc.v; v.ph = 2; v.cd.split = 0; e.hp = e.hpMax = e.hpMax * 1.3; },   /* 強化洛基：一開場就是第二段、馬上分身 */
      () => G.DLG.start([say('洛基', '……嘖。老是這樣。'), say('洛基', '不過——你們聽，火來了。'), nar('（地面裂開，熔岩湧出。一名燃燒的巨人從火裡站起，手上的劍比樹還長。）'), say('蘇爾特', '九個國度……該燒乾淨了。'),
        詩('……蘇爾特。這是我看見的結局裡，最後的那把火。'), say('兀兒德', '那就讓它，留在「看見」就好。')], stage3)); }
  /* 火巨人王蘇爾特（暫用炎之巨人圖）：熔岩池、插劍裂地（冰霜符文安全點）、世界之火（站進三女神的結界才安全） */
  let SU = null;
  function stage3() { Promise.resolve(G.ASSET.enemies(['gd_surtr', 'gd_muspell', 'gd_fire_giant'])).then(() => { if (SC.id !== 'G13' || !FB) return; const c = SC.def.nodes.center, lv = (G.RPG.effLv ? G.RPG.effLv() : d().lv) + 5;
      const ty = G.ENEMY_IDX && G.ENEMY_IDX.gd_surtr ? 'gd_surtr' : 'gd_muspell', e = G.spawnOni(c[0] + 200, c[1], 30, lv, ty); if (!e) return;   /* r3.388.0：蘇爾特正式圖 */ const base = (70 + 30 * (lv - 1)) * 3; e.boss = true; e.elite = '火巨人王蘇爾特'; if (ty !== 'gd_surtr') e.ratio *= 1.4; e.hp = e.hpMax = base * 22; e.atk = Math.round(e.atk * 1.8); e._su = 1; if (G.BAL && G.BAL.applyBoss) G.BAL.applyBoss(e, 'gd', { keepAtk: 1 });   /* r3.665.0 頭目契約 */
      SU = { e, t: 0, lava: [], cracks: null, fire: null, ph: 1 }; G.UI.banner('火巨人王　蘇爾特', '世界之火燒起來時，躲到符文島上'); ['G09_portal_lit', 'G12_runestone', 'G09_stele'].forEach(wim); }); }
  function suStep() { const s = SU; if (!s) return; const e = s.e; s.t++;
    if (e.st === 'dead' || e.hp <= 0) { SU = null; G.STORY.later(60, () => G.DLG.start([nar('（蘇爾特的劍斷成兩截，火巨人沉回熔岩裡。天空的火慢慢熄滅，雪也停了。）'), say('蘇爾特', '……火……不會滅……只是……睡……'), 詩('（看著遠方）線……還在。可是，往後退了。')], finalEnd)); return; }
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
    steps: [{ t: 'goto', map: 'G13', text: '從世界樹丘陵登上裂空之丘', lines: [] }, { t: 'fn', map: 'G13', text: '裂空之丘：諸神黃昏', run(q, done) { finalStart(done); } }] });

  /* ============================ 第 6 段：尾聲 ============================ */
  Q.add({ id: 'rg_m6', ch: 13, main: true, after: 'rg_m5', title: '擊退', desc: '回奧丁大廳。', reward: { exp: 1000, gold: 1000 },
    steps: [{ t: 'talk', map: 'G11', at: [1400, 540], name: '奧丁', text: '奧丁大廳：見奧丁', lines: [nar('（奧丁斜靠在王座上，胸口纏著繃帶。芙蕾雅站在一旁。）'), 丁('……你們做到了。'), 丁('狼、蛇、火、還有那個愛笑的傢伙，全都被擊退了。'),
      丁('謝謝你，人間的劍士。這是我活了這麼久，第一次被人救。'), 蒼('結束了嗎？'), 丁('（搖頭）沒有。命運不會結束，只會被推遲。'), 丁('牠們只是被擊退了。冬天、巨人、火……隨時都會再回來。'),
      丁('所以，我把這一戰記在渡鴉的記憶裡。你想再打一次的時候，來找我。'), 芙('人間那邊，巨人的殘兵也許還會出來作亂。……到時候，也要麻煩你們了。'), 詩('我看不見下一次是什麼時候。'), 詩('……可是我知道，你會在。'),
      act(() => { F().rg_end = 1; G.SAVE.markDirty(); G.RPG.d().eiyu = (G.RPG.d().eiyu || 0) + 100; G.STORY.later(30, () => G.UI.banner('諸神黃昏　擊退', '英靈之證 +100・奧丁大廳「諸神黃昏的回憶」開放')); })] }] });

  /* ============================ 之後：回憶、合戰開戰點、世界事件 ============================ */
  function memReward() { const f = F(), wk = Math.floor(Date.now() / 6048e5); if (f.rgWeek !== wk) { f.rgWeek = wk; return 60; } const day = new Date().toDateString(); if (f.eiyuDay !== day) { f.eiyuDay = day; f.eiyuToday = 0; }
    const n = Math.max(0, Math.min(10, 50 - (f.eiyuToday || 0))); f.eiyuToday = (f.eiyuToday || 0) + n; return n; }
  const payMem = why => { const n = memReward(); if (n) { G.RPG.d().eiyu = (G.RPG.d().eiyu || 0) + n; G.UI.banner('英靈之證 +' + n, why); } else G.UI.toast('今天的英靈之證已經拿滿了'); G.SAVE.markDirty(); };
  let memo = null;
  function memory() { G.DLG.start([丁('要再進一次渡鴉的記憶嗎？'), { choice: [{ label: '英靈合戰', then: [{ do: () => { memo = 'war'; SC.trans = { t: 0, to: 'G12', at: null }; } }] },
    { label: '最終決戰', then: [{ do: () => { memo = 'final'; SC.trans = { t: 0, to: 'G13', at: null }; } }] }, { label: '離開', then: [] }] }]); }
  const MARK = { G11: [['rgmem', 1330, 560, '諸神黃昏的回憶', () => F().rg_end, memory]],
    G12: [['rgwar', 420, 660, '英靈營地：開戰', () => (warDone || memo === 'war') && !(G.RGWAR.W() && !G.RGWAR.W().done), () => warStart(() => { if (memo === 'war') { memo = null; payMem('回憶・英靈合戰'); } else if (warDone) warDone(); })]],
    G13: [['rgfin', 520, 640, '回憶・最終決戰', () => memo === 'final' && !FB, () => finalStart(() => { memo = null; payMem('回憶・最終決戰'); })]] };
  setInterval(() => { try { const HB = G.HUB, M = MARK[SC.id]; if (!HB || !HB.marks || !M || SC.trans) return;
      for (const [id, x, y, label, ok, run] of M) { const has = HB.marks.some(m => m.id === id); if (!ok()) { if (has) HB.marks = HB.marks.filter(m => m.id !== id); continue; } if (has) continue;
        const p = (SC.snap && SC.snap(x, y, 'walk', 200)) || [x, y]; HB.marks.push({ id, x: p[0], y: p[1], label, kind: 'look', main: false, run: () => { HB.marks = HB.marks.filter(m => m.id !== id); run(); } }); } } catch (x) {} }, 800);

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
})();
