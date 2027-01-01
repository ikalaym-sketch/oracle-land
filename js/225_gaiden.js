/* ==========================================================================
 * 神諭之地 — 225_gaiden.js
 * 版本    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.883.0  (2027-01-01)　名牌與地上的光都跟著自己的人或物件；大型物件不再比人小；人與物件不可穿越、同伴鬆散站位；新音效上線（受擊、倒下、出招、環境音）；名牌換人、音樂換場、追蹤箭、迎親隊與燈籠修正
 * 舊版    : r3.881.0  (2027-01-01)　圖集改用顯示卡直接讀的壓縮圖（記憶體約一半以下、手機不必解圖），修正換地圖後顯示卡記憶體沒放掉；縮小備份真的縮小畫時才做；弓、鎚追蹤；人物光；任務三波、妖怪依章節；人物不走進牆後、NPC 站位
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 北歐外傳：劇情、神界大廳、物件與常駐人物
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           2070　225_gaiden
 *           2130　231_gaiden2
 *           2140　232_gd_after
 *           2150　233_gd_scene
 *           2220　240_gd_true
 *           2230　241_gd_art
 *           2500　268_g12npc
 *           2510　269_gdobj
 *           2520　270_gdscene
 *           2530　271_gd_sigrun_npc
 *           2570　275_gd_fix
 *           2640　282_gd_guard
 *           2700　288_gd_pair
 * ========================================================================== */

/* ■ 225_gaiden
 * 說明    : 第七章結束後（r3.386.0 起；原本要主線通關），回神社開始。任務章節顯示為「外傳」。
 *           入口：兩岸城（城門口找孫六，r3.768.0 起；原本在神社）→ 兩岸城渡口（渡船夫）→ G01 河岸荒村；G06 港口（船長）→ G08 大船；妖怪村訓練場（天狗長者）→ G09 白鈴花田。
 *           回程：G01 棧橋渡船夫、G06 港口船長、G09 起點傳送光，都能回兩岸城／神社。
 *           〔隊伍〕台詞：取目前隊伍第一位有這句的夥伴，沒有就白丸；重點時刻 A、B、C：隊伍裡每位夥伴各說一句。
 *           雪、道滿：只在真結局（gd_true）出現，否則用替代講者。
 *           頭目：G03 赫拉斯瓦爾格、G09 希格倫、G10 奧斯林（222～224）。靈脈入侵 6 處＝6 個並行任務（順序自由）。
 *           尚未做（等素材）：第 22 場以後（世界樹、三獸、洛基、奧丁）；詩蔻蒂立繪；吊橋斷橋的地形切換、小雪外傳進度對話。
 * 旗標    : flags.gd_open … gd_unseal（同 GAIDEN_STORY_v1）；任務 gd_m1～gd_m9、gd_ley1～6。
 * 依賴    : 53_quest（Q.add／fn／kill／hold／escort）、26_boss＋222～224（外傳頭目）、05_dialog（半身像 BN）、202_ids、52_hub
 */
G.MOD(2070, '225_gaiden', (function () {
  'use strict';
  const Q = G.QST; if (!Q || !Q.add) return;
  const F = G.FN.flags, SC = G.SC, act = Q.act;
  const GDM = G.GDMAPS = ['G01', 'G02', 'G03', 'G04', 'G05', 'G06', 'G07', 'G09', 'G10'];   /* 外傳前半可去的地圖 */
  const say = G.FN.say, 蒼 = t => say('蒼真', t);
  const dyn = (o, f) => Object.defineProperty(o, 'text', { get: () => o._tx != null ? o._tx : f(), set: v => { o._tx = v; }, enumerable: true, configurable: true });   /* r3.753.0：外傳前兆分支用（台詞陣列不動，保留 _flag 掃描） */
  const 阿 = t => say('阿斯蒙德', t);
  const gdTrue = () => !!((F().endSeen_true || F().ending === 'true') && F().ng2_done);   /* r3.713.0：雪與道滿要等「雪的歸來」之後才在場 */
  const OPEN = G.GDOPEN = () => !!(F().gameClear || (G.HUB && G.HUB.done && G.HUB.done(7)));   /* r3.386.0：第七章結束就開放（原本要主線通關） */
  const flag = k => Object.assign(act(() => { F()[k] = 1; G.SAVE.markDirty(); }), { _flag: k });   /* r3.488.0：_flag＝測試跳章補旗標用 */
  const go = (to, at) => act(() => { SC.trans = { t: 0, to, at: at || null }; });

  /* ---------- 半身像：外傳人物名字 → a/bust/bust_gd_*.webp ---------- */
  const BN0 = { '莉莉安': 'gd_lilian', '阿斯蒙德': 'gd_asmund', '芙蕾雅': 'gd_freyja', '船長': 'gd_captain', '與力': 'gd_magistrate', '港口官員': 'gd_magistrate',  '奧丁': 'gd_odin', '兀兒德': 'gd_urd', '薇兒丹蒂': 'gd_verdandi', '詩蔻蒂': 'gd_skuld', '金髮少年': 'gd_asmund',
    '奧斯林': 'gd_oslin', '希格倫': 'gd_sigrun', '洛基': 'gd_loki', '黑影': 'gd_loki_shadow', '黑影的聲音': 'gd_loki_shadow', '赫爾': 'gd_hel', '赫拉斯瓦爾格': 'gd_hraes', '巨鷹': 'gd_hraes', '芬里爾': 'gd_fenrir', '蘇爾特': 'gd_surtr' };   /* r3.388.0：外傳半身像補齊 */
  const EXTRA = { gd_ferryman: '渡船夫', gd_soldier_cpt: '士兵隊長', gd_soldier: '士兵' };   /* 跟主線同名的人：台詞用「編號|名字」，只換半身像 */
  (function bn() { const D = G.DLG; if (!D || !D.BN) return G.WAIT(bn, 50); Object.assign(D.BN, BN0); const ID = G.ID;
    if (ID && ID.CH) for (const b in EXTRA) if (!ID.CH[b]) ID.CH[b] = { id: b, n: EXTRA[b], bust: b, names: [EXTRA[b]] };
    if (ID && ID.CH) for (const n in BN0) { const b = BN0[n]; const c = ID.CH[b] || (ID.CH[b] = { id: b, n, bust: b, names: [] }); if (!c.names.includes(n)) c.names.push(n); ID.NM[n] = b; } })();

  /* ---------- 隊伍台詞 ---------- */
  const PN = { shiro: '白丸', kuzuha: '葛葉', ibaraki: '茨木', hayate: '颯', shion: '汐音', yorimitsu: '源賴光', enno: '役小角', takemikazuchi: '建御雷' };
  const team = () => ((G.PARTY && G.PARTY.list) || []).map(P => P.id).filter(id => PN[id]);
  /* 〔隊伍〕：dict 可只給 shiro（＝任何人都說同一句，講者換成隊伍第一位） */
  const T = d => () => { const L = team(); const id = L.find(i => d[i]) || (d._any ? L[0] : null); if (id) return say(PN[id], d[id] || d._any); return G.DOGHERE() ? say('白丸', d.shiro || d._any) : d.solo === 0 ? [] : say(d.solo || G.SOLOWHO(), d.shiro || d._any); };   /* solo: 0＝只有白丸會這樣說，他不在就不出現；solo: '蒼真'＝這句換蒼真說 */
  const any = t => T({ _any: t, shiro: t });
  /* 重點時刻：隊伍裡每位各一句（沒人帶就白丸） */
  const moment = d => () => { const L = team().filter(i => d[i]); return (L.length ? L : G.DOGHERE() ? ['shiro'] : []).map(i => say(PN[i], d[i])); };
  /* 台詞清單裡可放函式（回傳一句或一串），播放前展開 */
  const L = (...a) => () => a.flatMap(x => typeof x === 'function' ? [].concat(x()) : [x]);

  /* ---------- 外傳章節名 ---------- */
  (function hn() { const H = G.HUB; if (!H || !H.chName) return G.WAIT(hn, 60); const c0 = H.chName; H.chName = c => c === 13 ? '外傳　來自遠方的神話' : c0(c); const o0 = H.open; H.open = c => c === 13 ? OPEN() : o0(c);
    /* 行旅繪圖：外傳＝第 13 組地圖（G08 大船只能搭船去，不列） */
    const ids0 = H.ids, f0 = H.firstOf, ch0 = H.chOf; H.ids = c => c === 13 ? GDM.slice() : ids0(c); H.firstOf = c => c === 13 ? 'G01' : f0(c); H.chOf = id => GDM.includes(id) ? 13 : ch0(id); H.maxCh = () => OPEN() ? 13 : 12; })();   /* 外傳＝第 13 組：第七章結束即開放 */

  const LIL = { u: 'n_gd_lilian', name: '莉莉安' };
  /* r3.796.0：任務演出（356）共用 */
  const QS = (o, done) => { if (!G.QSTAGE) return done(); G.QSTAGE.ritual(o, done); };
  /* 現場戲（356 scene） */
  const SCN = (q, done, run, o) => (G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done()), OBJ = G.FN.objImg, EL = (nm, x, y, o, l) => { try { G.YSK.ELFX.go(G.H, nm, x, y, o || {}, l || 40); } catch (e) {} };

  const GLOW = { sigil: 'fx_sigil_shrine', sigK: 0.7, sigA: 0.7, tint: '255,225,140', aura: true, shards: false, inflow: false, marks: [] };   /* 莉莉安控制不住的金色靈氣 */
  const FO = { village: ['gd_draugr', 'gd_lost_soul'], bridge: ['gd_draugr', 'gd_ulfhednar'], forest: ['gd_dark_elf', 'gd_volva', 'gd_ulfhednar'], plain: ['gd_draugr', 'gd_ulfhednar', 'gd_einherjar_axe'],
    coast: ['gd_sea_wyrmling', 'gd_draugr'], ship: ['gd_einherjar_sword', 'gd_draugr', 'gd_ulfhednar'], ley: ['gd_draugr', 'gd_ulfhednar', 'gd_dark_elf', 'gd_einherjar_sword'] };
  /* 頭目步驟：進圖播完前段台詞後開打，打贏才往下 */
  const bossStep = (map, id, at, lines) => ({ t: 'fn', map, text: '擊退' + ((G.BOSS && G.BOSS.DEF[id] && G.BOSS.DEF[id].name) || '頭目'), run(q, done) {
      const B = G.BOSS, D = B && B.DEF[id]; if (!D) { done(); return; } const fight = () => Promise.resolve(B.load(id)).then(() => G.ASSET.enemies(D.foes || [])).then(() => { if (SC.id !== map) return;
        const c = SC.def.nodes && SC.def.nodes.center || [G.H.x, G.H.y], p = at || [c[0] + 180, c[1]]; B.start(id, { x: p[0], y: p[1], lv: Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) + 2), onWin: () => G.STORY.later(30, done) }); });
      if (lines) G.DLG.start(typeof lines === 'function' ? lines() : lines, fight); else fight(); } });

  /* r3.768.0：外傳開頭的文也——城裡如果已經有別的任務版文也（同一個人只會顯示一個），就借那一個站到孫六旁邊，講完放回原位 */
  let fumiBack = null;
  function fumiOn() { const AM = G.AMB; if (!AM) return; const hx = G.H.x - 42, hy = G.H.y + 4, p = (SC.snap && SC.snap(hx, hy, 'walk', 120)) || [hx, hy];   /* 站在主角左手邊（半身像在左，名牌也在左） */
    const n = (G.NPC || []).find(o => o && o.name === '文也' && o.x > -9000); if (!n) return; fumiBack = n.gdFumi ? null : [n, n.x, n.y]; n.x = p[0]; n.y = p[1]; n.face = 1; n.alpha = 1; }
  function fumiOff() { const b = fumiBack; fumiBack = null; if (b && b[0].x > -9000) { b[0].x = b[1]; b[0].y = b[2]; } }
  /* ============================ 第一幕　港口篇 ============================ */
  Q.add({ id: 'gd_m1', ch: 13, main: true, title: '異國的船', desc: '港外來了一艘從沒見過的大船，沿岸冒出不流血的怪物。', reward: { exp: 400, gold: 300 }, need: OPEN,
    steps: [
      /* r3.768.0：改成到兩岸城找孫六（原本在神社，孫六只出現在旁白裡、人沒出現）；孫六站在城門口的巡檢帳篷前 */
      { t: 'talk', map: 'hub_city', at: 'center', dx: -120, u: 'n_t_human_guard', name: '巡檢孫六', pid: 'magoroku', text: '兩岸城：孫六在找你們', lines: L(...G.LN('gd_m1.1'), () => gdTrue() ? say('雪', '（望著海的方向）……那股氣很冷。不是妖，也不是神社認得的東西。') : say('小雪', '（望著海的方向）……那股氣很冷。不是妖，也不是神社認得的東西。'),
        () => gdTrue() ? say('道滿', '從海的另一頭來的。很遠、很老的東西。') : G.DOGHERE() ? say('白丸', '味道很陌生。我不喜歡。') : [],
        ...G.LN('gd_m1.2'),
        () => F().gameClear ? [] : [act(fumiOn), ...G.LN('gd_m1.4'), act(fumiOff)],   /* r3.713.0：主線未完時出海，留一張紙；r3.768.0：文也本人走過來說（城裡就有文也，不再由孫六轉交） */
        ...G.LN('gd_m1.3'), flag('gd_open')) },
      { t: 'choice', map: 'hub_city', at: [1415, 822], u: 'n_gd_ferryman', name: '渡船夫', key: 'gd_ferry', text: '兩岸城渡口：搭渡船', lines: G.LN('gd_m1.5'),
        opts: [{ label: '出發', v: 'go', lines: [...G.LN('gd_m1.6'), go('G01')] }] },
      { t: 'cut', map: 'G01', lines: L(...G.LN('gd_m1.7'), T({ solo: 0, shiro: '沒有人的味道。……只剩一個。在前面。' }), ...G.LN('gd_m1.8')) },
      /* r3.796.0：少女被三隻怪逼在井邊——怪是衝著她去的，打倒三隻才算救下（356 ritual 守護＋一波清完） */
      { t: 'fn', map: 'G01', text: '救下井邊的少女', run: (q, done) => QS({ map: 'G01', at: 'center', npc: { u: 'n_gd_lilian', name: '少女', face: -1 }, guard: 1, wave: { foes: FO.village, n: 3, side: -1 }, hitDmg: 5, dist: 240, sigil: false, aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.4,
        title: '救下井邊的少女', sub: '三隻怪物逼著她', barLabel: '少女', failTitle: '來不及了', doneTitle: '救下來了', lines: { hit: '……！', near: '怪物撲向少女了！' } }, done) },
      { t: 'talk', map: 'G01', u: 'n_gd_lilian', name: '莉莉安', text: '和少女說話', lines: L(...G.LN('gd_m1.9'), () => F().gdpre_lil ? G.LN('gd_m1.12') : [], ...G.LN('gd_m1.10'),
        moment({ shiro: '這孩子的味道……像下過雪的早上。乾淨得不像這裡的人。', kuzuha: '她身上的靈氣好乾淨……乾淨得不像人。', ibaraki: '小鬼，妳身上發光知道嗎？難怪怪物都追著妳。', hayate: '風在她身邊轉彎。……這不是普通的孩子。',
          shion: '她的眼睛，像天晴時的海。可是好像很久沒有笑了。', yorimitsu: '異國的孩子，獨自穿過戰場。這份膽量，大人也未必有。', enno: '前鬼、後鬼，你們躲什麼？……原來是怕她。有意思。', takemikazuchi: '（看著她頭頂）……她頭上有天。不是這片天。' }),
        ...G.LN('gd_m1.11'), flag('gd_village')) },
      { t: 'cut', map: 'G02', escort: LIL, lines: G.LN('gd_m1.13') },
      /* r3.796.0：守住橋頭——村民一個一個從路障後面走上吊橋撤走（上方顯示過橋人數），怪物衝的是橋頭（356 ritual 守護＋撤離） */
      { t: 'fn', map: 'G02', escort: LIL, text: '守住吊橋', run: (q, done) => QS({ map: 'G02', p: [640, 600], caster: false, guard: 1, dur: 40, hitDmg: 5, foes: FO.bridge, maxN: 4, every: 380, elite: false, dist: 300, side: -1,   /* 怪只從左邊地上來（右邊是吊橋） */
        sigil: 'fx_ally_circle', sigilU: 'x2_boss', sigK: 0.8, sigA: 0.8, tint: '255,225,160', aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.5,
        evac: { units: ['n_t_human_townswoman', 'n_t_human_elder', 'n_t_human_carrier', 'n_t_human_townswoman'], name: '村民', from: [430, 640], to: [705, 575], every: 130 },
        title: '守住吊橋', sub: '村民還在過橋', barLabel: r => '橋頭　過橋 ' + (r.evN || 0) + ' 人', failTitle: '怪物衝上橋了', doneTitle: '村民都過橋了',
        lines: { hit: { who: 'shiro', text: '橋頭被撞了！' }, near: '怪物衝向橋頭了！' } }, done) },
      { t: 'cut', map: 'G02', escort: LIL, lines: L(...G.LN('gd_m1.14'),
        T({ solo: '蒼真', shiro: '剛才那些東西，打起來不像妖怪。比較像……被誰做出來的。' }), ...G.LN('gd_m1.15'), T({ shiro: '會說話的鳥。胸口有紫色的印。' }), ...G.LN('gd_m1.16'),
        T({ shiro: '左邊的崖上，有路往上。' }), ...G.LN('gd_m1.17'), flag('gd_bridge_broken')) },
      { t: 'goto', map: 'G03', text: '繞路登上峽谷山頂', lines: G.LN('gd_m1.18') },
      bossStep('G03', 'gd_hraes', null, null),
      { t: 'cut', map: 'G03', lines: [...G.LN('gd_m1.19'), flag('gd_summit')] }] });

  Q.add({ id: 'gd_m2', ch: 13, main: true, after: 'gd_m1', title: '靈氣與路障', desc: '帶著莉莉安穿過密林，到港口去。', reward: { exp: 420, gold: 300 },
    steps: [
      { t: 'cut', map: 'G04', escort: LIL, lines: L(...G.LN('gd_m2.1'), T({ shiro: '怪物聞過來了。四面八方。' })) },
      /* r3.796.0：怪物是被莉莉安身上的金色靈氣引來的——牠們衝著她去，她站在光裡，三波各帶一隻精英（356 ritual 守護＋一波清完） */
      { t: 'fn', map: 'G04', escort: LIL, at: [420, 640], text: '待在莉莉安旁邊，擋下怪物', run: (q, done) => SCN(q, done, S => { let far = 0, said = 0, big = 0; const H = G.H;
          S.every(() => { const r = G.QSTAGE.R; if (!r || r.fin) return; const k = G.HERO_H * SC.depth(r.p[1]), d = Math.hypot(H.x - r.p[0], (H.y - r.p[1]) * 1.4), away = d > k * 3; far = away ? far + 1 : Math.max(0, far - 3); big += ((away ? 1 : 0) - big) * 0.04; r.o.sigK = 0.7 + big * 1.1; r.o.sigA = 0.6 + big * 0.4;
            /* 離太遠：光變大，多引來一批 */
            if (far > 100) { far = -400; EL('holy_burst', r.p[0], r.p[1], {}, 50); S.mob([{ t: FO.forest[2], n: 2 }], L => { const z = G.QSTAGE.R; if (!z) return; for (const e of L) e._lure = 1; z.list = z.list.concat(L); z.wTot = (z.wTot || 0) + L.length; }, { dist: 380 }); if (!said) { said = 1; G.DLG.start(G.LN('gd_m2.2')); } } });
          S.say(G.LN('gd_m2.3'), () => QS(Object.assign({ map: 'G04', p: [420, 640], npc: { u: 'n_gd_lilian', name: '莉莉安', face: 1 }, guard: 1, wave: { foes: FO.forest, n: 4 }, hitDmg: 4, dist: 320, fin: 'calm', cam: 1.4,
            title: '待在莉莉安旁邊', sub: '你在旁邊，光就比較小', barLabel: '莉莉安', failTitle: '莉莉安被怪物圍住了', doneTitle: '怪物散了', lines: { hit: '……對不起……', near: '怪物衝著金色的光過去了！' } }, GLOW), () => S.end())); }, { quiet: false }) },
      { t: 'cut', map: 'G04', escort: LIL, lines: G.LN('gd_m2.4') },
      /* 灰灰嚇到躲進樹叢：陪她去找；找錯的草叢裡有東西 */
      { t: 'fn', map: 'G04', at: null, text: '陪莉莉安找灰灰', run: (q, done) => SCN(q, done, S => { const h = S.who('n_gd_lilian', '莉莉安', 620, 640, { pid: 'gd_lilian' }), P = [[420, 540, '樹叢'], [1000, 520, '樹洞'], [1300, 700, '草叢']], ok = 1 + (Math.random() * 2 | 0); let bad = 0; const B = P.map(([x, y]) => S.prop(OBJ('bush'), x, y, { wk: 0.9 }));
          const cat = S.pet('n_gd_lilian_cat', 660, 652, 0.36, { face: 1, act: 'walk' }); S.go(cat, P[ok][0], P[ok][1] - 4, () => S.drop(cat), 4.4);
          S.say(G.LN('gd_m2.5'), () => { S.follow(h, true); S.every(() => { if (S.t % 90 === 0 && B[ok] && !B[ok]._x) { B[ok].jit = 3; S.later(8, () => { B[ok].jit = 0; }); } });
            P.forEach(([x, y, nm], i) => S.pt('b' + i, x, y + 10, nm, () => { S.rm('b' + i); if (i !== ok) { bad++; B[i]._x = 1; S.drop(B[i]); return S.fight('草叢裡的東西', [{ t: FO.forest.slice(0, 2), n: 3 }], () => {}); }
              P.forEach((_, j) => S.rm('b' + j)); S.follow(h, false); S.walk(h, x - 62, y + 10, () => { S.face(h, 1); const c = S.pet('n_gd_lilian_cat', x + 6, y + 8, 0.36, { face: -1 }); S.say(G.LN('gd_m2.6'), () => { c.act = 'walk'; S.go(c, x - 44, y + 12, () => { S.drop(c); S.say(G.LN('gd_m2.7'), () => S.end()); }, 1.6); }); }, 2); }, { obj: null, free: 1 })); }); }) },
      { t: 'cut', map: 'G04', escort: LIL, lines: G.LN('gd_m2.8') },
      /* 這次她自己把光壓下來，你可以放心往前打 */
      { t: 'fn', map: 'G04', at: [1260, 630], text: '到前面去，擋下怪物', run: (q, done) => SCN(q, done, S => { const h = S.who('n_gd_lilian', '莉莉安', 1080, 640, { pid: 'gd_lilian', face: 1 }); let gl = 1; S.every(() => { const n = h.n; if (!n || S.t % 18) return; const k = G.HERO_H * SC.depth(n.y); S.fx('x2_core', 'fx_sigil_shrine', { x: n.x, y: n.y, size: k * 1.7 * gl, by: 'w', sy: 0.42, tpf: 5, loop: 1, layer: 'g', add: 1, a: 0.6 * gl, tint: '255,225,140' }); });
          S.say(G.LN('gd_m2.9'), () => S.fight('狼皮狂戰士', [{ t: FO.forest, n: 4 }, { t: FO.forest, n: 4, elite: '狼皮狂戰士頭目', eliteT: 'gd_ulfhednar' }], () => { S.follow(h, true); let t = 0; const f = S.every(() => { t++; gl = Math.max(0.15, 0.6 + Math.sin(t * 0.3) * 0.3 - t / 140); if (t < 100) return; S.off(f); S.say(G.LN('gd_m2.10'), () => S.end()); }); })); }) },
      { t: 'cut', map: 'G04', lines: [...G.LN('gd_m2.11'), flag('gd_forest')] },
      { t: 'cut', map: 'G05', escort: LIL, lines: G.LN('gd_m2.12') },
      /* r3.796.0：真的守路障——怪物衝的是路障本身，上方「路障」安危條與剩餘秒數（356 ritual 守護，無施法者） */
      { t: 'fn', map: 'G05', escort: LIL, text: '守住路障', run: (q, done) => QS({ map: 'G05', p: [971, 530], caster: false, guard: 1, dur: 45, hitDmg: 4, foes: FO.plain, maxN: 5, every: 400, elite: true, dist: 380,
        sigil: 'fx_ally_circle', sigilU: 'x2_boss', sigK: 0.9, sigA: 0.7, tint: '255,225,160', aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.6,
        title: '守住路障', sub: '港口的士兵快撐不住了', barLabel: '路障', failTitle: '路障被衝破了', doneTitle: '撐住了', lines: { hit: { who: 'shiro', text: '路障在晃！' }, near: '怪物衝向路障了！' } }, done) },
      { t: 'talk', map: 'G05', u: 'n_gd_soldier', name: '守路障的士兵', text: '和守路障的士兵說話', lines: [...G.LN('gd_m2.13'), flag('gd_barricade')] }] });

  Q.add({ id: 'gd_m3', ch: 13, main: true, after: 'gd_m2', title: '港口與大船', desc: '找到能靠近那艘大船的方法。', reward: { exp: 450, gold: 320 },
    steps: [
      { t: 'talk', map: 'G06', at: 'center', dx: -260, u: 'n_gd_magistrate', name: '與力', text: '番所：和與力談', lines: G.LN('gd_m3.1') },
      { t: 'talk', map: 'G06', at: 'center', dx: 240, u: 'n_gd_captain', name: '船長', text: '碼頭：和船長談', lines: L(...G.LN('gd_m3.2'),
        T({ solo: '蒼真', shiro: '有辦法上那艘船嗎？' }), ...G.LN('gd_m3.3'), flag('gd_port')) },
      { t: 'cut', map: 'G05', escort: LIL, lines: [...G.LN('gd_m3.4'), flag('gd_brother_taken')] },
      { t: 'cut', map: 'G07', escort: LIL, lines: G.LN('gd_m3.5') },
      /* r3.796.0：怪物正要砸小船——牠們衝的是船（船身安危條），四隻打完才算保住（356 ritual 守護＋一波清完，船用崖洞的小船圖） */
      { t: 'fn', map: 'G07', escort: LIL, text: '保住崖洞裡的小船', run: (q, done) => QS({ map: 'G07', p: [1313, 500], caster: false, guard: 1, wave: { foes: FO.coast, n: 4, side: -1 }, hitDmg: 5, dist: 320,
        sigil: false, aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.2, title: '保住小船', sub: '怪物要把船砸爛', barLabel: '小船', failTitle: '小船被砸爛了', doneTitle: '船還在',
        lines: { hit: { who: 'shiro', text: '船板被敲裂了！' }, near: '怪物在砸船了！' } }, done) },
      { t: 'cut', map: 'G07', lines: L(T({ shiro: '船還在。破了一點，還能浮。' }), ...G.LN('gd_m3.6')) },
      { t: 'choice', map: 'G06', at: 'center', dx: 240, u: 'n_gd_captain', name: '船長', key: 'gd_sail', text: '碼頭：請船長出航', lines: G.LN('gd_m3.7'),
        opts: [{ label: '現在出發', v: 'go', lines: [flag('gd_boat'), go('G08')] }] },
      { t: 'cut', map: 'G08', lines: G.LN('gd_m3.8') },
      /* r3.796.0：金髮少年被怪物圍在甲板中央——怪先衝他，你殺進去解圍（356 ritual 守護＋一波清完） */
      { t: 'fn', map: 'G08', text: '和金髮少年一起殺出重圍', run: (q, done) => QS({ map: 'G08', at: 'center', npc: { u: 'n_gd_asmund', name: '金髮少年', face: -1 , fight: { q: ['attack', 'attack2'], sk: 'attack2', fx: 'cross_cut', n: '英靈之劍', line: '「站到我背後！」' } }, guard: 1, wave: { foes: FO.ship, n: 5, elite: 1 }, hitDmg: 3, dist: 260,
        sigil: false, aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.3, title: '殺出重圍', sub: '金髮少年被包圍了', barLabel: '金髮少年', failTitle: '少年倒下了', doneTitle: '包圍解開了',
        lines: { hit: '……還撐得住！', near: '怪物圍住他了！' } }, done) },
      { t: 'cut', map: 'G08', lines: [dyn(阿(''), () => F().gdpre_asm3 ? '……是你們。地底那次，謝了。我叫阿斯蒙德。' : '……謝謝。我叫阿斯蒙德。你們照顧她了，對吧。'), dyn(阿(''), () => '（從皮袋取出一片發光的金色碎片）莉莉安，拿著。這是妳要找的。' + (F().gdpre_asm3 ? '……這是他們幫我找到的。' : '')), ...G.LN('gd_m3.9'), flag('gd_ship'), go('G06')] }] });

  /* ============================ 第二幕　追尋篇 ============================ */
  Q.add({ id: 'gd_m4', ch: 13, main: true, after: 'gd_m3', title: '被帶走的人', desc: '莉莉安一個人去找奧斯林了。', reward: { exp: 450, gold: 320 },
    steps: [
      { t: 'cut', map: 'G06', lines: L(...G.LN('gd_m4.1'),
        moment({ shiro: '哥哥身上有很老的味道。比我還老。', kuzuha: '不管她是什麼……她才那麼小。我們不能不管。', ibaraki: '一個會發光，一個身上有神器的味道。說是普通人，我不信。', hayate: '那個叫奧斯林的，叫她的時候，像在叫一個認識很久的人。',
          shion: '「現在的哥哥」……她是這樣說的。那以前的呢？', yorimitsu: '哥哥看妹妹的眼神，不像兄長。像臣子看著主君。', enno: '前鬼說，那孩子身上的不是靈氣，是神氣。……後鬼說前鬼在亂講。我比較信前鬼。', takemikazuchi: '那不是人間的神。可是，是神。' }),
        ...G.LN('gd_m4.2'), flag('gd_wake')) },
      { t: 'cut', map: 'G04', lines: [...G.LN('gd_m4.3'), flag('gd_kidnap')] },
      { t: 'talk', map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', text: '回神社商量對策', lines: L(...G.LN('gd_m4.4'),
        () => gdTrue() ? say('雪', '靈脈的位置，神社有記錄。各地的頭目……守過的地方，靈脈最濃。') : say('小雪', '靈脈的位置，神社有記錄。各地的頭目……守過的地方，靈脈最濃。'),
        ...G.LN('gd_m4.5'),
        () => gdTrue() ? G.LN('gd_m4.7') : say('白丸', '那個術士的味道，跟以前的道摩有點像。'),
        ...G.LN('gd_m4.6'), flag('gd_leyline_start')) }] });

  /* 靈脈入侵 ×6：並行任務，順序自由 */
  const LEY = [
    ['W_R01_07', '紫色符文', () => any('每一隻身上都有同樣的印。同一個人做的。')()],
    ['W_R03_07', '抽乾的靈脈', () => say('小雪', '（蹲下摸了摸地面）靈脈被吸乾了……像在替什麼東西充力。')],
    ['W_R04_07', '往東的霧', () => any('倒下的怪化成霧，全都往東飄。')()],
    ['W_R06_07', '鷹羽', () => 蒼('（撿起鷹羽）……是她的。她還活著，被帶著經過這裡。')],
    ['W_R09_07', '渡鴉', () => [any('那隻烏鴉，從上一個地方就一直跟著我們。')(), ...G.LN('225_gaiden.1')]],
    ['W_R11_07', '白鈴花瓣', () => any('這花，附近沒有長。是從別的地方帶來的。')()]];
  /* 各地的老朋友一起打；打完給一條線索 */
  const spare9 = () => Q.choice('c9_spider') !== 'purge', FR = [
    { n: '鎌鼬長兄', at: [700, 660], o: { idle: 'kama1_idle_left3q', walk: 'kama1_run_left3q', atk: 'kama1_spin_left3q', dmg: 2.4, fx: e => { EL('spin_gust', e.x, e.y); } }, hi: () => G.LN('225_gaiden.2'), bye: () => G.LN('225_gaiden.3') },
    { n: '九尾', at: [700, 600], o: { idle: 'kyubih_idle_right3q', walk: 'kyubih_walk_right3q', atk: 'kyubih_cast_right3q', rg: 1, dmg: 2.6, fx: e => { EL('silver_foxfire', e.x, e.y); } }, hi: () => G.LN('225_gaiden.4'), bye: () => G.LN('225_gaiden.5') },
    { n: '雷獸', at: [700, 640], o: { idle: 'raijuo_idle_right3q', walk: 'raijuo_run_right3q', atk: 'raijuo_claw_right3q', dmg: 2.6, fx: e => { EL('lightning_strike', e.x, e.y); } }, hi: () => G.LN('225_gaiden.6'), bye: () => G.LN('225_gaiden.7') },
    { n: '須佐之男', at: [700, 620], o: { idle: 'susanoo_p1_idle', walk: 'susanoo_p1_walk', atk: 'susanoo_p1_slash1', dmg: 3, fx: e => { EL('cross_cut', e.x, e.y - G.HERO_H * SC.depth(e.y) * 0.45); } }, hi: () => G.LN('225_gaiden.8'), bye: () => G.LN('225_gaiden.9') },
    { n: '織娘・八絃', npc: 'n_yatsuo', at: [640, 690], hi: () => spare9() ? G.LN('225_gaiden.10') : G.LN('225_gaiden.11'), bye: () => [say('yatsuo', spare9() ? '牠們說，最高的那根樹枝上，有一隻鳥一直在看。' : '最高的那根樹枝上，有一隻鳥一直在看。')] },
    { n: '伊邪那美', at: [700, 620], o: { idle: 'izanami_idle_right3q', walk: 'izanami_glide_right3q', atk: 'izanami_wisps_right3q', rg: 1, dmg: 2.6, fx: e => { EL('ghost_flame', e.x, e.y); } }, hi: () => G.LN('225_gaiden.12'), bye: () => G.LN('225_gaiden.13') }];
  const leyFight = i => (q, done) => SCN(q, done, S => { const f = FR[i], [fx, fy] = f.at; let h = null; const H = G.H; if (H.x > fx - 60 && H.x < fx + 60) H.x = Math.max(80, fx - 130);
      if (f.npc) { h = S.who(f.npc, f.n, fx, fy, { pid: 'yatsuo', face: 1 }); let cd = 60; const K = spare9() ? [0, 1, 2, 3, 4].map(j => S.pet('kogumo', fx - 70 + j * 34, fy + 14 + (j % 2) * 12, 0.34, { ph: j * 170 })) : [];
        S.every(() => { if (--cd > 0) return; const e = G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !e.ally && !(e.delay > 0) && Math.hypot(e.x - fx, e.y - fy) < 460).sort((a, b) => Math.abs(a.x - fx) - Math.abs(b.x - fx))[0]; if (!e) return; cd = 80; S.face(h, e.x < fx ? -1 : 1); const k = G.HERO_H * SC.depth(e.y); S.fx('b_tsuchigumo', 'tsuchigumo_web', { x: e.x, y: e.y - k * 0.3, size: k * 1.3, by: 'w', tpf: 4, a: 0.95 }); e.stun = Math.max(e.stun || 0, 50); G.damageOni(e, 2, true, false, { party: { face: 1 } }); K.forEach(n => { n.hop = 1; }); }); }
      else h = S.friend(f.n, fx, fy, f.o);
      S.later(20, () => S.say(f.hi(), () => S.fight('圍住靈脈的怪物', [{ t: FO.ley, n: 5 }], () => S.later(16, () => S.say(f.bye(), () => S.end()))))); });
  LEY.forEach(([map, clue, line], i) => Q.add({ id: 'gd_ley' + (i + 1), ch: 13, main: true, after: 'gd_m4', title: '靈脈入侵・' + clue, desc: '西方的怪物圍住了這裡的靈脈。', reward: { exp: 300, gold: 200 },
    steps: [{ t: 'cut', map, lines: G.LN('225_gaiden.14') },
      { t: 'fn', map, text: '驅散圍住靈脈的怪物', run: leyFight(i) },
      { t: 'look', map, label: '靈脈點', text: '調查靈脈點', lines: L(line, act(() => { const n = LEY.filter((_, j) => Q.isDone('gd_ley' + (j + 1))).length + 1; if (n >= 6) { F().gd_leyline_done = 1; G.SAVE.markDirty(); } G.UI.toast('靈脈線索 ' + Math.min(6, n) + '／6'); })) }] }));

  Q.add({ id: 'gd_m5', ch: 13, main: true, after: ['gd_ley1', 'gd_ley2', 'gd_ley3', 'gd_ley4', 'gd_ley5', 'gd_ley6'], title: '妖氣匯聚之處', desc: '線索拼不起來的時候，阿斯蒙德回來了。', reward: { exp: 500, gold: 360 },
    steps: [
      { t: 'talk', map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', text: '回神社整理線索',
        /* 六條線索都畫在圖上，指出牠們要去哪裡 */
        play: (q, nx) => { const xw = gdTrue() ? '雪' : '小雪'; let v = 0; const ask = first => G.DLG.start((first ? [say(xw, '六個地方，我都畫上去了。……蒼真，你看得出來嗎？')] : []).concat([{ choice: [
              { label: '港口', then: [say(xw, '可是霧是往東飄的。港口不在那邊。')] }, { label: '神社後山', then: G.LN('gd_m5.1') },
              { label: '妖怪村的訓練場', then: [say(xw, '東邊，妖氣又最重的地方……'), ...G.LN('gd_m5.2'), { do: () => { v = 1; } }] }] }]), () => { if (!v) return G.STORY.later(6, () => ask(0)); const l = q.steps[0].lines; G.DLG.start(typeof l === 'function' ? l() : l, nx); }); ask(1); }, lines: L(...G.LN('gd_m5.3'),
        () => gdTrue() ? say('雪', '（看著他）……你在想著一個人。很久了。') : say('小雪', '（看著他）……你在想著一個人。很久了。'), ...G.LN('gd_m5.4'), flag('gd_brother_back')) },
      { t: 'choice', map: 'D_TRAIN', dx: -160, u: 'n_gd_asmund', name: '阿斯蒙德', key: 'gd_rift', text: '妖怪村訓練場：跟阿斯蒙德會合', lines: L(...G.LN('gd_m5.5'),
        moment({ shiro: '……這裡，是妖怪住的地方。', kuzuha: '等一下，這不是我們常來練功的地方嗎？', ibaraki: '妖怪村妖氣重？你繞了一大圈就發現這個？', hayate: '妖怪住的地方，妖氣當然多啊！', shion: '好像……也不能怪他。',
          yorimitsu: '嗯。燈下黑。', enno: '前鬼笑到翻過去了。', takemikazuchi: '……（沉默地看向天空）' }),
        ...G.LN('gd_m5.6')),
        opts: [{ label: '走進去', v: 'go', lines: [...G.LN('gd_m5.7'), flag('gd_meadow_enter'), go('G09')] }] }] });

  /* ============================ 第三幕　神界篇（前半） ============================ */
  Q.add({ id: 'gd_m6', ch: 13, main: true, after: 'gd_m5', title: '白鈴花田', desc: '花原深處，有人擋在傳送陣前。', reward: { exp: 550, gold: 400 },
    steps: [
      { t: 'goto', map: 'G09', text: '往花原深處走', lines: L(...G.LN('gd_m6.1'), T({ shiro: '懷念什麼？' }), ...G.LN('gd_m6.2')) },
      bossStep('G09', 'gd_sigrun', null, null),
      { t: 'cut', map: 'G09', lines: [...G.LN('gd_m6.3'), flag('gd_meadow')] },
      { t: 'choice', map: 'G09', u: 'n_gd_asmund', name: '阿斯蒙德', key: 'gd_story_asmund', text: '傳送陣前：和阿斯蒙德說話', lines: G.LN('gd_m6.4'),
        opts: [{ label: '聽他說往事', v: 'ask', lines: [...G.LN('gd_m6.5'), flag('gd_story_asmund')] },
          { label: '先去水晶殿', v: 'go', lines: G.LN('gd_m6.6') }] }] });

  Q.add({ id: 'gd_m7', ch: 13, main: true, after: 'gd_m6', title: '水晶殿', desc: '奧斯林站在水晶前。', reward: { exp: 650, gold: 480 },
    steps: [
      { t: 'goto', map: 'G10', text: '穿過傳送陣，前往水晶殿', lines: G.LN('gd_m7.1') },
      bossStep('G10', 'gd_oslin', null, null),
      { t: 'cut', map: 'G10', lines: [...G.LN('gd_m7.2'), flag('gd_crystal'),
        ...G.LN('gd_m7.3'), flag('gd_unseal')] }] });

  /* ---------- 往返點：外傳地圖放「回去」的點；開過的路在出發地留「再去」的點（劇情選項只有出發，之後隨時能來回） ---------- */
  const BACK = { G01: [[1560, 545], '渡船・回兩岸城', 'hub_city'], G06: [[260, 670], '船長・回兩岸城', 'hub_city'],     hub_city: [[1415, 822], '渡船・往河岸荒村', 'G01', () => F().gd_village && !Q.isDone('gd_m7')], D_TRAIN: [null, '妖氣之縫・往白鈴花田', 'G09', () => F().gd_meadow_enter] };
  setInterval(() => { try { const H = G.HUB, b = BACK[SC.id]; if (!H || !H.marks || !b || SC.trans) return; const ok = !b[3] || b[3](); const has = H.marks.some(m => m.id === 'gdback');
      if (!ok) { if (has) H.marks = H.marks.filter(m => m.id !== 'gdback'); return; } if (has) return;
      const c0 = b[0] || (SC.def.nodes && SC.def.nodes.center) || SC.def.start, p = (SC.snap && SC.snap(c0[0], c0[1], 'walk', 200)) || c0;
      H.marks.push({ id: 'gdback', x: p[0], y: p[1], label: b[1], kind: 'look', main: false, run: () => G.DLG.start([...G.LN('gdback.1'), { choice: [{ label: '回去', then: [go(b[2])] }, { label: '留下', then: [] }] }]) }); } catch (x) {} }, 1000);
  /* r3.713.0：主線還沒打完就出海的人，第一次回到神社時，用那張紙把主線接回來 */
  { const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); const f = F();
    /* r3.768.0：外傳開頭——主線還沒打完時，文也跟孫六站在一起（從神社追下來送紙條）；先站好，對話開始時人已經在場 */
    if (id === 'hub_city' && Q.active('gd_m1') && (Q.state('gd_m1') || {}).s === 0 && !f.gameClear && G.AMB) G.STORY.later(20, () => { if (SC.id !== 'hub_city' || G.AMB.list.some(n => n.gdFumi)) return;
      const c = (SC.def.nodes || {}).center || [812, 618], p = (SC.snap && SC.snap(c[0] - 72, c[1] + 30, 'walk', 120)) || [c[0] - 72, c[1] + 30];   /* 孫六（中央往左 120）的右前方，對話時不會被兩邊的半身像擋住 */
      G.AMB.add('n_fumiya', p[0], p[1], { name: '文也', hold: true, pace: 1, px: p[0], py: p[1] }).then(n => { if (n) { n.gdFumi = 1; n.face = 1; } }); });
      if (id === 'hub_shrine' && f.gd_open && !f.gameClear && !f.gd_paperBack && Q.isDone('gd_m1')) { f.gd_paperBack = 1; G.SAVE.markDirty();
        G.STORY.later(80, () => { if (!G.DLG.active()) G.DLG.start(G.LN('225_gaiden.15')); }); }
      return r; }; }
  /* ---------- r3.753.0　外傳前兆：莉莉安、阿斯蒙德（第五～七章，章節一般地圖；外傳開放後不再出現）。引擎＝343 的 G.MEV ---------- */
  (function reg() { const M = G.MEV; if (!M || !G.HUB) return G.WAIT(reg, 120);
    const hd = c => !!(G.HUB.done && G.HUB.done(c)), dn = k => { F()[k] = 1; G.SAVE.markDirty(); };
    M.add({ id: 'gdpre_lil', u: 'n_gd_lilian', name: '異國少女', dx: 280, r: 250,
      when: () => hd(4) && !OPEN() && !F().gdpre_lil, on: id => id === 'W_R05_03' || id === 'W_R06_02' || id === 'W_R07_03',
      auto: e => G.DLG.start(G.LN('gdpre_lil.1'),
        () => { dn('gdpre_lil'); M.bye(e._n, 1); e._n = null; }) });
    const ASM = [
      { meet: 'W_R05_06', ex: 'E05_2', need: () => hd(4),
        talk: G.LN('225_gaiden.16'),
        go: G.LN('225_gaiden.17'), waves: [5, 5, 6], elite: null,
        end: G.LN('225_gaiden.18') },
      { meet: 'W_R06_06', ex: 'E06_2', need: () => hd(5) && !!F().gdpre_asm1,
        talk: G.LN('225_gaiden.19'),
        go: G.LN('225_gaiden.20'), waves: [5, 6, 5], elite: ['守石的大入道', 'mikoshi_nyudo', '石佛山坡的看守'],
        end: G.LN('225_gaiden.21') },
      { meet: 'W_R07_01', ex: 'E07_1', need: () => hd(6) && !!F().gdpre_asm2,
        talk: G.LN('225_gaiden.22'),
        go: G.LN('225_gaiden.23'), waves: [6, 6, 6], elite: ['吞光的大蛟', 'mizuchi', '把碎片的光吞進肚子裡'],
        end: G.LN('225_gaiden.24') }];
    ASM.forEach((a, i) => { const k = i + 1, fk = 'gdpre_asm' + k;
      M.add({ id: fk + 'm', u: 'n_gd_asmund', name: '異國劍士', dx: 300,
        when: () => a.need() && !OPEN() && !F()[fk], on: id => id === a.meet,
        talk: e => G.DLG.start(a.talk.concat([{ choice: [{ label: '一起去', then: [act(() => { F().gdgo = k; G.SAVE.markDirty(); SC.trans = { t: 0, to: a.ex, at: null }; })] },
          { label: '下次吧', then: G.LN('225_gaiden.25') }] }])) });
      M.add({ id: fk + 'x', u: 'n_gd_asmund', name: '異國劍士', dx: 160, r: 420,
        when: () => F().gdgo === k && !OPEN() && !F()[fk], on: id => id === a.ex,
        auto: e => G.DLG.start(a.go, () => { const T = (SC.def.foes || []).filter(t => !G.ENEMY_IDX || G.ENEMY_IDX[t]); const ft = T.length ? T : ['akaoni'];
          const W = a.waves.map((n, j) => ({ t: ft, n })); if (a.elite) Object.assign(W[W.length - 1], { elite: a.elite[0], eliteT: a.elite[1], eliteSub: a.elite[2], eliteK: 4 + k });
          M.fight('幫異國劍士找東西', W, () => G.DLG.start(a.end, () => { F().gdgo = 0; dn(fk); M.bye(e._n, 1); e._n = null; })); }) }); });
  })();
}));

/* ■ 231_gaiden2
 * 說明    : 接 225 的 gd_m7（水晶殿解封）之後：
 *           gd_m8　世界樹的陰影（第 22 場黑影演出、第 23 場奧丁大廳真相 → 開放世界樹丘陵）
 *           gd_m9　世界樹丘陵（第 24 場：泉邊兀兒德、薇兒丹蒂；奧斯林墮落真身再戰）
 *           gd_m10a／b／c　三扇門（第 25 場：G14 芬里爾、G15 耶夢加得、G16 赫爾與加姆，順序自由；三處完成＝gd_beasts，G12 東側樹根移開）
 *           gd_m11　裂空之丘（第 26 場：G13 洛基）
 *           gd_m12　歸來（第 27 場奧丁、第 28 場神社後話；夥伴感想＝在隊或入隊過的人各說一段 → 外傳完）
 *           外傳後：神社「夥伴們的近況」（第二段＋夥伴互動，看過一次）。
 *           小雪進度對話：神社找小雪 →「聊聊外傳的事」，依最新外傳旗標說一段；說過的只說最後一句。
 *           神界傳送光：G09～G12 放傳送光，可往白鈴花田／水晶殿／奧丁大廳／世界樹丘陵／妖怪村（開過的才列）。
 * 旗標    : gd_dark、gd_truth、gd_spring、gd_oslin_end、gd_fenrir、gd_jorm、gd_hel、gd_beasts、gd_loki、gd_odin、gd_end、gd_after、gd_k（小雪說過的段）
 * 依賴    : 225_gaiden（第 13 章、半身像）、222～230（外傳頭目）、53_quest、58_forge（神社小雪選單 shrineCh）、49_party（joined）
 */
G.MOD(2130, '231_gaiden2', (function () {
  'use strict';
  const Q = G.QST; if (!Q || !Q.add) return;
  const F = G.FN.flags, SC = G.SC, act = Q.act;
  const say = G.FN.say, nar = G.FN.nar;
  const gdTrue = () => !!((F().endSeen_true || F().ending === 'true') && F().ng2_done);   /* r3.713.0：雪與道滿要等「雪的歸來」之後才在場 */
  const flag = k => Object.assign(act(() => { F()[k] = 1; G.SAVE.markDirty(); }), { _flag: k });   /* r3.488.0：_flag＝測試跳章補旗標用 */
  const go = (to, at) => act(() => { SC.trans = { t: 0, to, at: at || null }; });
  const PN = { shiro: '白丸', kuzuha: '葛葉', ibaraki: '茨木', hayate: '颯', shion: '汐音', yorimitsu: '源賴光', enno: '役小角', takemikazuchi: '建御雷' };
  const team = () => ((G.PARTY && G.PARTY.list) || []).map(P => P.id).filter(id => PN[id]);
  const joined = id => G.PARTY && G.PARTY.joined ? G.PARTY.joined(id) : team().includes(id);
  const T = d => () => { const L = team(); const id = L.find(i => d[i]); return id ? say(PN[id], d[id]) : say(G.DOGHERE() ? '白丸' : G.SOLOWHO(), d.shiro); };
  const L = (...a) => () => a.flatMap(x => typeof x === 'function' ? [].concat(x()) : [x]);
  /* 外傳後半的地圖加進行旅繪圖（第 13 組） */
  if (G.GDMAPS) for (const m of ['G11', 'G12', 'G13', 'G14', 'G15', 'G16']) if (!G.GDMAPS.includes(m)) G.GDMAPS.push(m);

  /* 頭目步驟（同 225；post＝開打後調整，例如再戰直接從某階段開始） */
  const bossStep = (map, id, post) => ({ t: 'fn', map, text: '擊退' + ((G.BOSS && G.BOSS.DEF[id] && G.BOSS.DEF[id].name) || '頭目'), run(q, done) {
      const B = G.BOSS, D = B && B.DEF[id]; if (!D) { done(); return; }
      Promise.resolve(B.load(id)).then(() => G.ASSET.enemies(D.foes || [])).then(() => { if (SC.id !== map) return; const c = SC.def.nodes && SC.def.nodes.center || [G.H.x, G.H.y];
        const enc = B.start(id, { x: c[0] + 180, y: c[1], lv: Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) + 2), onWin: () => G.STORY.later(30, done) }); if (enc && post) post(enc); }); } });
  const beastsDone = () => ['gd_fenrir', 'gd_jorm', 'gd_hel'].filter(k => F()[k]).length;
  const beastFlag = k => Object.assign(act(() => { F()[k] = 1; const n = beastsDone(); if (n >= 3) { F().gd_beasts = 1; G.UI.banner('三扇門都關上了', '世界樹丘陵東側的樹根退開了'); } else G.UI.toast('三扇門 ' + n + '／3'); G.SAVE.markDirty(); }), { _flag: k });

  /* ============================ 第三幕　神界篇（後半） ============================ */
  Q.add({ id: 'gd_m8', ch: 13, main: true, after: 'gd_m7', title: '世界樹的陰影', desc: '詩蔻蒂醒了。可是，有什麼東西也跟著醒了。', reward: { exp: 650, gold: 480 },
    steps: [
      { t: 'cut', map: 'G10', lines: [act(() => { G.GD_SHADOW = { t0: G.t }; }), ...G.LN('gd_m8.1'), act(() => { if (G.GD_SHADOW) G.GD_SHADOW.out = G.t; }), ...G.LN('gd_m8.2'), flag('gd_dark'), go('G11')] },
      { t: 'choice', map: 'G11', at: 'center', dx: -120, u: 'n_gd_freyja', name: '芙蕾雅', key: 'gd_truth', text: '奧丁大廳：聽芙蕾雅說明', lines: L(
        ...G.LN('gd_m8.3'),
        T({ shiro: '繞了這麼大一圈，就為了放出自己的孩子。' }), ...G.LN('gd_m8.4')),
        opts: [{ label: '當然', v: 'go', lines: [...G.LN('gd_m8.5'), flag('gd_truth')] }] }] });

  Q.add({ id: 'gd_m9', ch: 13, main: true, after: 'gd_m8', title: '世界樹丘陵', desc: '三扇門在樹根那邊。丘陵上，有人在等你。', reward: { exp: 650, gold: 480 },
    steps: [
      { t: 'look', map: 'G12', at: 'center', dx: -480, label: '泉水旁的兩位女子', text: '世界樹丘陵：泉水旁', lines: [...G.LN('gd_m9.1'), flag('gd_spring')] },
      { t: 'goto', map: 'G12', text: '往丘陵中段走', lines: L(...G.LN('gd_m9.2'), T({ shiro: '他已經不是他了。' })) },
      bossStep('G12', 'gd_oslin', enc => { const e = enc.units[0], v = enc.v; v.rm = 1; v.crystal = null; e.hp = e.hpMax * 0.6; }),   /* 再戰：一開打就變墮落真身，沒有封印段 */
      { t: 'cut', map: 'G12', lines: [...G.LN('gd_m9.3'), flag('gd_oslin_end')] }] });

  /* 三扇門：並行，順序自由 */
  const GATES = [
    ['a', 'G14', 'gd_fenrir', '湖中孤島・芬里爾', G.LN('231_gaiden2.1'), G.LN('231_gaiden2.2')],
    ['b', 'G15', 'gd_jorm', '暴風海・耶夢加得', G.LN('231_gaiden2.3'), G.LN('231_gaiden2.4')],
    ['c', 'G16', 'gd_hel', '冥界之門・赫爾與加姆', G.LN('231_gaiden2.5'), G.LN('231_gaiden2.6')]];
  const SCN = (q, done, run, o) => (G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done()), OBJ = G.FN.objImg, ifp = (i, t) => (Q.ifp ? Q.ifp(i, t) : null), HK = G.FN.hhAt;
  /* 湖中孤島：打贏以後，三條魔繩要重新綁好 */
  const KNOT = { t: 'fn', map: 'G14', text: '把三條魔繩重新綁好', run: (q, done) => SCN(q, done, S => { const W = S.pet('b_gd_fenrir', 836, 560, 1.9, { act: 'fen_down', fz: 0, face: -1, shk: 1.6 }), P = [[640, 640], [836, 700], [1030, 640]]; let n = 0; const ln = P.map(([x, y], i) => { S.prop(OBJ('gate_post_rope'), x, y, { wk: 0.4 }); let L = null; L = S.line('a/p/objs/silk_line.webp', () => [x, y - HK(y) * 0.6], () => [836 + (i - 1) * 46, 560 - HK(560) * (0.5 + (L && L.ok ? 0 : 0.1 * Math.sin(S.t * 0.2 + i)))], { th: 0.13 }); return L; });
      const pt = i => S.pt('k' + i, P[i][0], P[i][1] + 10, '打結', () => { S.rm('k' + i); ln[i].ok = 1; S.fx('fx_seal_big', 'mend', { x: P[i][0], y: P[i][1] - 30, size: HK(P[i][1]) * 1.3, by: 'w', tpf: 3, add: 1, tint: '170,215,255' }); n++; if (n < 3) return; S.cam(836, 560); S.later(30, () => S.say(Q.Lx(ifp('shiro', '……鬆一格吧。牠脖子都磨破了。'), nar('（蒼真把最後一個結放鬆了一點。巨狼看了他很久，閉上眼睛。）')), () => { W.act = 'fen_sleep'; W.fz = undefined; S.later(60, () => { S.cam(); S.end(); }); })); }, { obj: null, free: 1 });
      S.say(G.LN('231_gaiden2.7'), () => [0, 1, 2].forEach(pt)); }) };
  /* 暴風海：看準浪退下去的時候，跑過礁岩 */
  const REEF = { t: 'fn', map: 'G15', text: '看準浪退的時候，跑到礁岩另一頭', run: (q, done) => SCN(q, done, S => { const H = G.H, SAFE = [[292, 331], [500, 330], [740, 330]], GAP = [[352, 440], [560, 680], [800, 900]], GO = [980, 330]; let t = 0, at = 0, over = 0; H.x = SAFE[0][0]; H.y = SAFE[0][1]; H.face = 1; for (const [x, y] of SAFE.slice(1)) { S.prop(OBJ('mossy_boulder'), x + 46, y - 34, { wk: 0.9 }); }
      const T = 210, up = () => t % T < 112, warn = () => t % T > T - 34;
      S.every(() => { if (over) return; t++; S.z.note = up() ? '浪打上來了' : warn() ? '浪要來了' : '浪退下去了'; if (up() && S.t % 9 === 0) GAP.forEach(([a, b]) => { const x = a + Math.random() * (b - a), y = 240 + Math.random() * 140; S.fx('b_kappa', 'kappataisho_tide_wave', { x, y, size: HK(y) * 1.7, by: 'w', anc: 'b', tpf: 4, a: 0.9 }); if (Math.random() < 0.4) S.fx('b_gd_jorm', 'jor_fx_splash', { x, y, size: HK(y) * 1.8, by: 'w', anc: 'b', tpf: 3 }); });
        SAFE.forEach(([x], i) => { if (Math.abs(H.x - x) < 60) at = Math.max(at, i); }); const g = GAP.find(([a, b]) => H.x > a && H.x < b); if (up() && t % T > 10 && g) { G.UI.toast('被浪打回來了'); S.fx('b_gd_jorm', 'jor_fx_splash', { x: H.x, y: H.y, size: HK(H.y) * 2, by: 'w', anc: 'b', tpf: 3 }); SC.shake = 5; const p = SAFE[at]; H.x = p[0]; H.y = p[1]; H.act = null; }
        if (H.x > GO[0] - 40) { over = 1; S.z.note = null; S.end(); } });
      S.cam(640, 320); S.later(70, () => { S.cam(); S.say(Q.Lx(nar('（浪打上礁岩，又退下去。水退的時候，看得見底下有鱗片在動。）'), ifp('shion', '牠在呼吸。……浪是牠的呼吸。'))); }); }) };
  /* 冥界之門：赫爾拜託的事 */
  const HEIZA = { t: 'fn', map: 'G16', text: '幫忘了名字的人找回名字', run: (q, done) => SCN(q, done, S => { const H = G.H, side = H.x > 565 ? 1 : -1, HX = 565 + side * 130, MX = 565 + side * 270, he = S.star('赫爾', HX, 440, { face: side }), m = S.pet('n_gd_soldier', MX, 500, 1, { a: 0.72, noSh: 1, face: -side }); S.here('赫爾', '武士'); S.every(() => { if (S.t % 34 === 0) S.fx('fx_foeorb', 'wisp', { x: m.x, y: m.y - HK(m.y) * 0.8, size: HK(m.y) * 0.3, tpf: 5, loop: 2, add: 1, tint: '190,220,255' }); const n = he.n; if (n && n.u && !n._k) { n._k = 1; n.clip = n._idle = n.u.act.hel_talk || n._idle; } });
      S.say(G.LN('231_gaiden2.8'), () => S.pt('a', MX, 512, '他的衣襟', () => { S.rm('a'); S.say(G.LN('231_gaiden2.9'), () => { F().gd_heiza = 1; G.SAVE.markDirty(); m.act = 'walk'; S.go(m, 565 + side * 100, 400, () => { let a = 0.72; const f = S.every(() => { a -= 0.012; m.a = Math.max(0, a); m.y -= 0.2; if (a > 0) return; S.off(f); S.end(); }); }, 1.3); }); }, { obj: null, free: 1 })); }) };
  GATES.forEach(([k, map, id, title, pre, post]) => Q.add({ id: 'gd_m10' + k, ch: 13, main: true, after: 'gd_m9', title: '三扇門・' + title, desc: '樹根底下的三扇門之一。', reward: { exp: 600, gold: 450 },
    mig: { v: 1, m: k === 'b' ? [0, 1, 3] : [0, 1, 2] },
    steps: [{ t: 'goto', map, text: '穿過世界樹丘陵的門：' + title, lines: pre }, ...(k === 'b' ? [REEF] : []), bossStep(map, id), ...(k === 'a' ? [KNOT] : k === 'c' ? [HEIZA] : []), { t: 'cut', map, lines: [...post, beastFlag(id)] }] }));

  Q.add({ id: 'gd_m11', ch: 13, main: true, after: ['gd_m10a', 'gd_m10b', 'gd_m10c'], title: '世界樹頂', desc: '樹根退開了。樹頂上，有人在笑。', reward: { exp: 800, gold: 600 },
    steps: [
      { t: 'goto', map: 'G13', text: '從世界樹丘陵東側登上樹頂', lines: L(...G.LN('gd_m11.1')) },
      bossStep('G13', 'gd_loki'),
      { t: 'cut', map: 'G13', lines: [...G.LN('gd_m11.2'), flag('gd_loki')] }] });

  /* 第 28 場：夥伴感想（在隊或入隊過的人各一段） */
  const FEEL = G.DATA['231_gaiden2'].FEEL;
  const FEEL2 = { shiro: '他等到了。所以我知道，等是有用的。', kuzuha: '下次要是見到她，我要用狐火幫她暖手。神界一定很冷。', ibaraki: '下次那個紅盔甲的來港口，我要跟他打一場。英靈殿的劍，我想見識。',
    hayate: '如果我飛得夠高，會不會看到神界的花原？……我去試試看。', shion: '我把世界蛇的事，編成歌了。要聽嗎？……很短。', yorimitsu: '英靈殿的戰士，死後還在練劍。我們這些活著的，更沒有理由偷懶。',
    enno: '放心，我沒看。看了，就捨不得罵他們了。', takemikazuchi: '天外有天。這次是真的看到了。' };
  const PAIR = [['kuzuha', 'ibaraki', [['茨木', '妳還在想那兩隻貓？'], ['葛葉', '才、才沒有！……好啦，有。'], ['茨木', '……其實我也有點想摸。']]],
    ['shiro', 'hayate', [['颯', '白丸，你說等是有用的。那我師父等的人，也等到了嗎？'], ['白丸', '……他等到你了。']]],
    ['shion', 'yorimitsu', [['汐音', '賴光大人，執念真的斬不斷嗎？'], ['源賴光', '斬不斷。只能放下。'], ['汐音', '那……放下的人，會比較輕鬆嗎？'], ['源賴光', '會比較輕。不一定比較輕鬆。']]],
    ['enno', 'takemikazuchi', [['役小角', '雷神大人，北歐的雷神比較大，還是你比較大？'], ['建御雷', '……'], ['役小角', '前鬼說你在生氣。'], ['建御雷', '沒有。（遠方打了一聲雷）']]]];
  const who = () => Object.keys(PN).filter(id => id === 'shiro' || joined(id));
  const feelings = () => who().flatMap(id => FEEL[id].map(t => say(PN[id], t)));

  Q.add({ id: 'gd_m12', ch: 13, main: true, after: 'gd_m11', title: '歸來', desc: '奧丁在大廳等你。', reward: { exp: 1000, gold: 800 },
    steps: [
      { t: 'talk', map: 'G11', at: 'center', dx: 260, u: 'n_gd_odin', name: '奧丁', text: '奧丁大廳：謁見奧丁', lines: [...G.LN('gd_m12.1'), flag('gd_odin'), go('hub_shrine')] },
      { t: 'talk', map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', text: '神社：和小雪回到神社', lines: L(...G.LN('gd_m12.2'),
        () => gdTrue() ? say('雪', '（輕笑）她一定很喜歡。') : say('白丸', '她一直讓你梳。'), ...G.LN('gd_m12.3'),
        () => gdTrue() ? G.LN('gd_m12.5') : say('白丸', '他等錯了方向。'),
        feelings, ...G.LN('gd_m12.4'), act(() => { F().gd_end = 1; G.SAVE.markDirty(); G.STORY.later(30, () => G.UI.banner('外傳　來自遠方的神話　完', '神界大廳、白鈴花田、港口都有後續')); })) }] });

  /* ---------- 外傳後：神社「夥伴們的近況」（第二段＋兩人都入隊過的互動，看一次） ---------- */
  setInterval(() => { try { const H = G.HUB; if (!H || !H.marks || SC.id !== 'hub_shrine' || SC.trans) return; const want = F().gd_end && !F().gd_after, has = H.marks.some(m => m.id === 'gdafter');
      if (!want) { if (has) H.marks = H.marks.filter(m => m.id !== 'gdafter'); return; } if (has) return; const n = SC.def.nodes && SC.def.nodes.xue_stand || SC.def.start;
      H.marks.push({ id: 'gdafter', x: n[0] - 160, y: n[1] + 20, label: '夥伴們的近況', kind: 'talk', main: false, run: () => G.DLG.start([...who().map(id => say(PN[id], FEEL2[id])),
        ...PAIR.filter(p => joined(p[0]) && joined(p[1])).flatMap(p => p[2].map(([w, t]) => say(w, t)))], () => { F().gd_after = 1; G.SAVE.markDirty(); }) }); } catch (x) {} }, 1000);

  /* ---------- 小雪・外傳進度對話 K01～K26（神社找小雪 →「聊聊外傳的事」） ---------- */
  const t = (s) => s.split('／').map(x => { const m = x.match(/^(〔真〕)?([^：]+)：(.*)$/); if (!m) return nar(x); return m[1] ? (gdTrue() ? say(m[2], m[3]) : null) : say(m[2], m[3]); }).filter(Boolean);
  const leyN = () => [1, 2, 3, 4, 5, 6].filter(i => Q.isDone && Q.isDone('gd_ley' + i)).length;
  const K = [
    ['K26', () => F().gd_end, '小雪：外傳的事，我都寫進神社的日誌了。／小雪：「異國的女神，在神社吃了三碗飯。」……這句會不會太失禮？／小雪：芙蕾雅大人說我的飯糰好吃？真、真的嗎？／小雪：（小聲）……下次她來，我要做更大的。／〔真〕雪：那就做四個。一個給她，一個給她的貓。／小雪：貓有兩隻喔！'],
    ['K25', () => F().gd_beasts, '小雪：三個都打回去了。剩下那個笑的人了。／小雪：（拿出新的護符）這是我照著神界的花，重新畫的。不知道有沒有用……帶著吧。'],
    ['K24', () => beastsDone() > 0, '小雪：巨狼、大蛇、冥界的女王……你打完還在問晚餐吃什麼，好像去郊遊一樣。／小雪：……可是我們都平安回來了。下一個也要平安回來。'],
    ['K23', () => F().gd_truth, '小雪：未來停住，封印就不會開……可是詩蔻蒂醒了，未來就開始動。／小雪：要讓一個人一直睡著，大家才安全……這種事，我不喜歡。／小雪：我也曾經被說過，「為了大家，妳一個人承受就好」。／小雪：蒼真，去把那個在背後笑的人打倒。這次，不要讓任何人一個人承受。'],
    ['K22', () => F().gd_unseal, '小雪：莉莉安她……是女神？！／小雪：我、我還給她梳過頭髮，還讓她幫我切菜……她切得好爛……／小雪：（停頓）……可是她說，當妹妹的這幾年很開心。那我們一起吃飯的時候，她也是開心的吧。'],
    ['K21', () => F().gd_crystal, '小雪：奧斯林最後說的那句話，我一直忘不掉。／小雪：「她從來沒有看過我一眼」……／小雪：……好可憐。可是，他傷害了好多人。可憐，跟原諒，是兩件事。'],
    ['K20', () => F().gd_meadow, '小雪：白色的花原……那些花瓣，原來是從這裡來的。／小雪：女武神背上的光翅膀，我看得都忘了眨眼。／小雪：阿斯蒙德說「在那裡開始」……開始什麼呢？（臉紅）啊，我好像猜到了。'],
    ['K19', () => F().gd_brother_back, '小雪：那個哥哥……阿斯蒙德，他看起來好累。／小雪：一個人追了這麼久，都沒有人陪他。／小雪：去吧，蒼真。這次換我們陪他。／〔真〕雪：他在想著一個人。很久了。比我等道滿的時間還久。／〔真〕道滿：……別拿我比。'],
    ['K18', () => leyN() >= 6, '小雪：白色的小花，附近沒有長……／小雪：（聞了聞）好香。像下雪前的空氣。這是哪裡的花呢。'],
    ['K17', () => leyN() >= 5, '小雪：那隻烏鴉，一路都跟著我們。／小雪：烏鴉在神社的書裡是神的使者。……被誰看著呢。'],
    ['K16', () => leyN() >= 4, '小雪：又找到她的羽毛了！／小雪：她在路上留記號給我們。……她在等我們。'],
    ['K15', () => leyN() >= 3, '小雪：怪物化成霧往東飄……東邊？城的東邊有什麼？／小雪：……妖怪村？不、不會吧。'],
    ['K14', () => leyN() >= 2, '小雪：靈脈被吸乾了……那片土地，接下來幾年都長不好莊稼了。／小雪：等事情結束，我去那裡祈福。'],
    ['K13', () => leyN() >= 1, '小雪：所有怪物身上，都有一樣的紫色印記。／小雪：同一個人……一個人做出這麼多東西。他到底花了多少時間？'],
    ['K12', () => F().gd_kidnap, '小雪：（握著那根鷹羽）這是她斗篷上的。／小雪：她還活著。我感覺得到——這根羽毛還是暖的。／小雪：靈脈的地圖我畫好了。一個一個找，一定找得到。'],
    ['K11', () => F().gd_wake, '小雪：她一個人偷偷去找那個術士了……／小雪：為什麼……明明我們都在。／小雪：……也許是因為她覺得，這是她自己的事。我懂那種心情。可是，那樣是不對的。／小雪：蒼真，我們去把她帶回來。我要罵她。'],
    ['K10', () => F().gd_ship, '小雪：你倒下去的時候，我真的嚇死了。傷呢？再給我看一次！／小雪：……沒事就好。真的、真的沒事就好。／小雪：那個術士，叫奧斯林。我記住這個名字了。'],
    ['K09', () => F().gd_boat, '小雪：要上那艘船了呢。／小雪：（打開一包東西）飯糰。三個給你，兩個給她，一個……給她哥哥。我的，我自己拿著。／小雪：救到人的時候，肚子一定會餓的。'],
    ['K08', () => F().gd_brother_taken, '小雪：金頭髮的年輕人被抓走了……是她的哥哥吧。／小雪：她一定嚇壞了，卻還一直對我們說「沒事」。／小雪：我以前也很常說「沒事」。說的時候，其實最有事。'],
    ['K07', () => F().gd_port, '小雪：船長說，那些怪物在找有靈氣的地方？／小雪：……那神社，是不是也會被盯上？／〔真〕道滿：讓牠們來。三百年來想動這裡的東西，我都見過了。／小雪：（小聲）道滿大人難得這麼可靠。'],
    ['K06', () => F().gd_barricade, '小雪：港口的士兵說，派出去的武士都沒回來……／小雪：蒼真，答應我，打不贏就退。我們一起回來，比打贏重要。'],
    ['K05', () => F().gd_forest, '小雪：她身上一直發光，怪物才一直往我們這邊來。／小雪：那不是她的錯。力量大的人，不一定管得住自己的力量。……我手變透明的時候，也是這樣。／小雪：她一直在跟我們道歉。下次我要先跟她說：不用道歉。'],
    ['K04', () => F().gd_summit, '小雪：「我現在的哥哥」……她剛剛是這樣說的吧？／小雪：現在的……那以前的呢？／小雪：……也許有些事，她自己也還沒準備好說。我們等她。'],
    ['K03', () => F().gd_bridge_broken, '小雪：那隻會說話的大鳥，一口氣就把吊橋吹斷了……／小雪：（翻舊書）神社的書裡，沒有這種鳥。……白丸，你聽過嗎？／白丸：沒有。牠的味道，是從很北的地方來的。／小雪：繞山頂的話風很大。防風的護符，我多畫了幾張，大家都帶著。'],
    ['K02', () => F().gd_village, '小雪：那個女孩……金頭髮、藍眼睛，是從海的那邊來的吧。／小雪：她一個人走到這麼遠的地方，抓著我袖子的手一直在發抖。／小雪：下次帶她回神社吧。我煮味噌湯給她喝。……不知道她吃不吃得慣。'],
    ['K01', () => F().gd_open, '小雪：港口的事，我已經寫信給兩岸城的時雨了，渡口那邊會幫我們留船。／小雪：神社這幾天，就拜託文也幫忙看著。蒼真，這次的東西……我一點都感覺不到它在想什麼。我們都小心一點。／〔真〕雪：她說得對。沒有恨、沒有餓……只是冷。']];
  function xueLines() { const k = K.find(x => x[1]()); if (!k) return null; const seen = F().gd_k = F().gd_k || {}, L0 = t(k[2]);
    if (seen[k[0]]) return [L0.filter(x => x.who === '小雪').pop() || L0[L0.length - 1]]; seen[k[0]] = 1; G.SAVE.markDirty(); return L0; }
  (function hk() { const FG = G.FORGE; if (!FG || !FG.shrineCh) return G.WAIT(hk, 80); const ch0 = FG.shrineCh.bind(FG);
    FG.shrineCh = function () { const L0 = ch0.apply(this, arguments); if (!(G.GDOPEN ? G.GDOPEN() : F().gameClear) || !K.some(x => x[1]())) return L0; return [{ label: '聊聊外傳的事', then: [{ do: () => { const l = xueLines(); if (l) G.DLG.start(l); } }] }].concat(L0); }; })();

  /* ---------- G11 奧丁大廳擺設（王座、渡鴉棲木、芙蕾雅商店）：平時也擺著，跟角色依地面 y 排序；戰鬥中由 230 自己擺 ---------- */
  const PROPS = [['odin_throne', 1470, 468], ['raven_perch', 1247, 486], ['freya_shop', 415, 478]];
  (function hkO() { const O = G.OCC, A = G.ANIM; if (!O || !O.add || !A) return G.WAIT(hkO, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); if (SC.id !== 'G11' || (G.BOSS && G.BOSS.enc)) return; const u = A.get('b_gd_norns'); if (!u) { if (!hkO.ld) { hkO.ld = 1; Promise.resolve(A.load('b_gd_norns')).catch(() => {}).then(() => { hkO.ld = 0; }); } return; }
      for (const [n, x, y] of PROPS) { const c = u.act['nr_prop_' + n]; if (c) L.push({ y, oc: { fn: () => A.draw(u, c.f[0], x, y, 0.471 / c.k, false, 1) } }); } }; })();

  /* ---------- 神界傳送光：G09～G12 可互相往來（開過的才列）；G12 東側樹根＝三扇門都關上才通往 G13 ---------- */
  const DEST = [['G09', '白鈴花田', () => F().gd_meadow_enter], ['G10', '水晶殿', () => F().gd_meadow], ['G11', '奧丁大廳', () => F().gd_dark], ['G12', '世界樹丘陵', () => F().gd_truth], ['T_yokai', '妖怪村', () => true]];
  const SPOT = { G09: [180, 640], G10: [260, 700], G11: [300, 720], G12: [260, 640] };
  setInterval(() => { try { const H = G.HUB; if (!H || !H.marks || SC.trans) return; const p0 = SPOT[SC.id];
      if (SC.id === 'G12') SC.lock.p13 = F().gd_beasts ? null : '樹根擋住了去路，要先關上三扇門';
      if (!p0 || H.marks.some(m => m.id === 'gdlight')) return; const p = (SC.snap && SC.snap(p0[0], p0[1], 'walk', 200)) || p0;
      H.marks.push({ id: 'gdlight', x: p[0], y: p[1], label: '傳送光', kind: 'look', main: false, run: () => { const opts = DEST.filter(d => d[0] !== SC.id && d[2]()).map(d => ({ label: d[1], then: [go(d[0])] }));
        G.DLG.start([...G.LN('gdlight.1'), { choice: opts.concat([{ label: '留下', then: [] }]) }]); } }); } catch (x) {} }, 1000);
}));

/* ■ 232_gd_after
 * 說明    : 一、英靈之證：外傳頭目第一次打贏 +30；奧丁試煉（再戰）第一次 +20、之後 +5（每天最多 50）。
 *           二、奧丁（G11 王座）：「命運的試煉」＝三女神戰；「挑選對手」＝外傳頭目 B1～B7 再戰（到各自的地圖開打）。八場都在試煉中贏過＝奧丁試煉全勝。
 *           三、芙蕾雅商店（G11 攤位）：用英靈之證換北歐神話裝備。全部是名物（it.uq＝gd_*）：固定詞條、靈紋、專屬特效，
 *               跟名物一樣隨「主角等級＋巔峰」成長（179_eqgrow 自動處理）；特效強度隨物品等級變強。
 *               武器 6：打刀・提爾鋒、野太刀・格拉墨、薙刀・冥冰鐮、槍・昆古尼爾、和弓・烏勒爾之弓、鐵砲・雷神之鎚。
 *               防具 4（英靈殿套裝）：頭・恐懼之盔、手・雷神鐵手套、身・力量腰帶、腳・八足神駒蹄（2 件受傷 −8%；4 件每場戰鬥倒下時復活一次 50%）。
 *               飾品 2：金環・德羅普尼爾、諾倫之線（戰鬥 10 秒後隨機召喚一位命運女神助戰 30 秒，離開 30 秒後再召喚；加入與離開各有台詞）。
 *           四、外傳後對話：港口與力、船長（航行古老島嶼＝對馬篇，之後開放）；白鈴花田阿斯蒙德、詩蔻蒂。
 * 存檔    : rpg.eiyu（英靈之證）、flags.gd_win_<id>、gd_tr_<id>（試煉勝）、gd_trial_all、gd_norns_win、eiyuDay／eiyuToday
 * 依賴    : 100_meibutsu（G.MEIBUTSU.UQ／make／ON）、179_eqgrow（成長）、26_boss（start／onEnd／allyStart）、230_gd_norns（G.NORNS）、226（OCC 排序掛勾）、52_hub（marks）
 */
G.MOD(2140, '232_gd_after', (function () {
  'use strict';
  const R = G.RPG, MB = G.MEIBUTSU, B = G.BOSS; if (!R || !MB || !B) return;
  const F = G.FN.flags, d = () => R.d(), SC = G.SC, H = G.H, HH = G.FN.hh, S = G.FN.depth, ctx = G.ctx;
  const say = G.FN.say, nar = G.FN.nar;
  const alive = e => e && e.st !== 'dead' && e.hp > 0 && !e.ally;
  const KU = (p, fn) => { const k = G.RFX && G.RFX.KU; if (k) k(p, fn); };
  const ON = () => MB.ON(), on = id => ON()[id], kk = it => 1 + Math.min(100, (it && it.lv) || 1) / 200;   /* r3.832.0：同 100（名物強度） */
  const GX = (k, a) => !!(G.GDFX && G.GDFX.ev(k, a));   /* r3.388.0：裝備特效圖（241）；圖還沒載好就用原本的程式光效 */

  /* ============================ 一、英靈之證 ============================ */
  const coin = () => d().eiyu || 0;
  function give(n, why) { const r = d(); r.eiyu = (r.eiyu || 0) + n; G.SAVE.markDirty(); G.STORY.later(100, () => G.UI.banner('英靈之證 +' + n, why + '　持有 ' + r.eiyu)); }
  let RE = null;   /* 目前是不是奧丁試煉開的戰 */
  const oe0 = B.onEnd; B.onEnd = function (enc) { const r = oe0 && oe0.apply(this, arguments); try { const id = enc && enc.id; if (!id || !/^gd_/.test(id) || enc.ally) return r; const f = F();
      if (!f['gd_win_' + id]) { f['gd_win_' + id] = 1; give(30, '初次擊敗' + (B.DEF[id] && B.DEF[id].name || '')); }
      else if (RE === id) { const day = new Date().toDateString(); if (f.eiyuDay !== day) { f.eiyuDay = day; f.eiyuToday = 0; } const first = !f['gd_tr_' + id]; const n = first ? 20 : Math.max(0, Math.min(5, 50 - (f.eiyuToday || 0)));
        if (!first) f.eiyuToday = (f.eiyuToday || 0) + n; if (n) give(n, first ? '試煉首勝' : '試煉'); else G.UI.toast('今天的英靈之證已經拿滿了'); }
      if (RE === id) { f['gd_tr_' + id] = 1; if (id === 'gd_norns') f.gd_norns_win = 1; if (TR.every(t => f['gd_tr_' + t[0]])) { if (!f.gd_trial_all) G.STORY.later(160, () => G.UI.banner('奧丁試煉全勝', '芙蕾雅的商店多了一件寶物')); f.gd_trial_all = 1; } }
      if (id === 'gd_norns') f.gd_norns_win = f.gd_norns_win || (RE === id ? 1 : 0); G.SAVE.markDirty(); } catch (x) { console.warn('eiyu', x); } RE = null; return r; };

  /* ============================ 二、奧丁試煉 ============================ */
  const TR = [['gd_hraes', '赫拉斯瓦爾格', 'gd_summit'], ['gd_sigrun', '希格倫', 'gd_meadow'], ['gd_oslin', '奧斯林', 'gd_crystal'], ['gd_fenrir', '芬里爾', 'gd_fenrir'], ['gd_jorm', '耶夢加得', 'gd_jorm'],
    ['gd_hel', '赫爾與加姆', 'gd_hel'], ['gd_loki', '洛基', 'gd_loki'], ['gd_norns', '命運三女神', 'gd_end']];
  function trial(id) { const L = G.GDB && G.GDB.L[id]; if (!L) return; const go = () => Promise.resolve(B.load(id)).then(() => G.ASSET && G.ASSET.enemies ? G.ASSET.enemies(B.DEF[id].foes || []) : 0).then(() => { if (SC.id !== L.map) return;
      for (const e of G.E) { e.hp = 0; e.st = 'dead'; } G.H.x = L.at[0] - HH() * 3.5; G.H.y = L.at[1]; RE = id; const enc = B.start(id, { x: L.at[0], y: L.at[1], lv: (R.effLv ? R.effLv() : d().lv) + 3, sub: '奧丁試煉', onWin: () => G.STORY.later(60, () => { if (SC.id !== 'G11') SC.trans = { t: 0, to: 'G11', at: null }; }) });
      if (enc && id === 'gd_oslin') { enc.v.rm = 1; enc.v.crystal = null; } });
    if (SC.id === L.map) return go(); SC.trans = { t: 0, to: L.map, at: null }; let n = 0; const iv = setInterval(() => { if (SC.id === L.map && !SC.trans) { clearInterval(iv); setTimeout(go, 400); } else if (++n > 100) clearInterval(iv); }, 150); }
  const challenge = id => { if (id !== 'gd_norns') return trial(id); G.DLG.start(G.LN('232_gd_after.1'), () => trial(id)); };
  function odinTalk() { const f = F();
    G.DLG.start([say('奧丁', f.gd_trial_all ? '人間的劍士。你的刀，已經讓英靈殿都記住了。' : '要試試你的命運嗎？'), { choice: [
      { label: '挑選對手', then: [{ do: () => G.STORY.later(2, () => G.INKP.odin()) }] },   /* r3.827.0：對手改到挑戰頁（451 IP.odin） */
      { label: '聊一聊', then: [{ do: () => G.STORY.later(2, () => { const d = G.AMB.dayLine(ODN); if (d) G.DLG.start(d); }) }] },
      { label: '離開', then: [] }] }]); }
  const ODN = { name: '奧丁' };

  /* ============================ 三、北歐神話裝備（名物） ============================ */
  /* [名稱, 部位, 武器種類, 詞條, 靈紋, 特效說明]＋價格、解鎖條件 */
  const UQ = MB.UQ;
  const GD = G.DATA['232_gd_after'].GD;
  for (const k in GD) GD[k][1] *= 5;   /* r3.509.0：外傳兌換費 ×5 */
  for (const id in GD) UQ[id] = GD[id][0];
  const SETS = ['gd_aegis', 'gd_jarn', 'gd_megin', 'gd_sleipnir'];
  const nm0 = R.name.bind(R); R.name = function (it) { return it && it.uq && GD[it.uq] ? '【英靈】' + GD[it.uq][0][0] : nm0(it); };
  (function hl() { if (!G.RUNE || !G.RUNE.lines) return G.WAIT(hl, 60); const l0 = G.RUNE.lines; G.RUNE.lines = function (it) { const L = l0.apply(this, arguments) || [];
      if (it && GD[it.uq] && SETS.includes(it.uq)) { const n = SETS.filter(s => on(s)).length; L.push(['英靈殿（' + n + '／4）　2 件：受到的傷害 −8%　4 件：每場戰鬥倒下時復活一次（50% 生命）', n >= 2 ? '#ffe28a' : '#9a8f7c']); } return L; }; })();

  /* ---------- 商店 ---------- */
  const unlocked = id => !!F()[GD[id][2]];
  function buy(id) { const g = GD[id]; if (!unlocked(id)) { G.UI.toast('還不能換：' + g[3]); return; } if (coin() < g[1]) { G.UI.toast('英靈之證不夠（' + coin() + '／' + g[1] + '）'); return; }
    d().eiyu -= g[1]; const it = MB.make(id, R.effLv ? R.effLv() : d().lv); R.addItem(it); G.SAVE.markDirty(); G.UI.banner('換到了　' + g[0][0], '隨你的等級與巔峰成長　剩餘英靈之證 ' + coin()); }
  const row = id => { const g = GD[id], ok = unlocked(id); return { label: g[0][0] + '　' + g[1] + (ok ? '' : '　🔒' + g[3]), then: [{ do: () => G.DLG.start([nar(g[0][5]), { choice: [{ label: ok ? '交換（' + g[1] + '）' : '還不能換', then: [{ do: () => buy(id) }] }, { label: '再看看', then: [{ do: shop }] }] }]) }] }; };
  function shop() { G.DLG.start([say('芙蕾雅', '用那些孩子掉下來的東西，來換點好東西吧。（英靈之證 ' + coin() + '）'), { choice: [
    { label: '武器', then: [{ choice: ['gd_tyrfing', 'gd_gram', 'gd_helscythe', 'gd_gungnir', 'gd_ullr', 'gd_mjolnir'].map(row).concat([{ label: '返回', then: [{ do: shop }] }]) }] },
    { label: '防具（英靈殿套裝）', then: [{ choice: SETS.map(row).concat([{ label: '返回', then: [{ do: shop }] }]) }] },
    { label: '飾品', then: [{ choice: ['gd_draupnir', 'gd_norn'].map(row).concat([{ label: '返回', then: [{ do: shop }] }]) }] },
    { label: '道具', then: [{ do: () => { if (G.ITEMS) G.DLG.start([{ choice: G.ITEMS.rows('eiyu', shop).concat([{ label: '返回', then: [{ do: shop }] }]) }]); } }] },   /* r3.401.0：限時道具（256） */
    { label: '離開', then: [] }] }]); }

  /* ---------- 特效：主角命中 ---------- */
  const cdk = {}; const ready = (k, s) => { if ((cdk[k] || 0) > G.t) return false; cdk[k] = G.t + Math.round(s * 60); return true; };
  const rd = (e, m) => { if (alive(e)) G.damageOni(e, m, true, false, { rune: 1 }); };
  const area = (x, y, r, m) => { for (const q of G.E.slice()) if (alive(q) && Math.hypot(q.x - x, (q.y - y) * 1.6) < r) rd(q, m); };
  const FXL = [];   /* 自己畫的短效：雷鏈、落槍、冰痕 */
  const ICE = [];
  const do0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
    const hero = e && e.st !== 'dead' && !e.ally && !(opt && (opt.party || opt.rune)) && !G._bleedTick && !e.kz && !e.fake && !e.scl && !e.lnk && !e.soul;
    if (!hero) return do0.apply(this, arguments); let up = 0; const lo = H.hp / Math.max(1, H.hpMax);
    if (on('gd_tyrfing')) { fc = true; if (lo < 0.3) up += 0.4 * kk(on('gd_tyrfing')); }
    if (on('gd_gram') && (e.bb || e.boss)) up += 0.12 * kk(on('gd_gram'));
    if (on('gd_ullr') && G.WPN.curId() === 'yumi') up += Math.min(0.4, Math.hypot(e.x - H.x, e.y - H.y) / (HH() * 8) * 0.4) * kk(on('gd_ullr'));
    if (on('gd_megin')) up += 0.3 * (1 - lo) * kk(on('gd_megin'));
    if (up && G.DZ && G.DZ.add) G.DZ.add(up);
    const h0 = e.hp, S0 = R.S, cdT = on('gd_tyrfing') && S0 ? Math.min(50, S0.critD - 100) : 0; if (cdT) S0.critD -= cdT; let r; try { r = do0.call(this, e, mult, big, fc, opt); } finally { if (cdT) S0.critD += cdT; } if (!(e.hp < h0)) return r;   /* r3.832.0：提爾鋒必定會心，會心傷害 −50% */
    try {
      if (on('gd_tyrfing') && ready('tyr', 0.33)) { GX('tyr', e); if (H.hp > H.hpMax * 0.02) H.hp = Math.max(1, H.hp - Math.round(H.hpMax * 0.01)); }
      if (on('gd_gram') && (e.bb || e.boss) && (e.open > 0 || e.dizzy || e.stun > 0 || e.an === 'stunned') && ready('gram', 3)) { G.STORY.later(5, () => { rd(e, 1.0 * kk(on('gd_gram'))); GX('gram', e) || KU('moon', () => G.KF.scar && G.KF.scar(e.x, e.y, 1.2, 3)); }); }
      if (on('gd_helscythe') && big && G.WPN.curId() === 'naginata' && ready('ice', 0.5)) { const c = { x: e.x, y: e.y, t: 0, life: 120 }; c.gx = GX('ice', c); ICE.push(c); }
      if (on('gd_mjolnir') && G.WPN.curId() === 'teppo' && ready('mj', 0.25)) { let p = e; const hit = [e];
        for (let i = 0; i < 3; i++) { let b = null, bd = HH() * 3.2; for (const q of G.E) if (alive(q) && !hit.includes(q)) { const dd = Math.hypot(q.x - p.x, q.y - p.y); if (dd < bd) { bd = dd; b = q; } } if (!b) break;
          { const o = { k: 'bolt', x0: p.x, y0: p.y - HH() * 0.5, x1: b.x, y1: b.y - HH() * 0.5, t: 0, life: 10 }; GX('chain', o) || FXL.push(o); } rd(b, 0.6 * kk(on('gd_mjolnir'))); hit.push(b); p = b; } }
      if (on('gd_jarn') && ((H.combo || 0) >= 3 || (G.INK && G.INK.combo.n >= 3 && G.t - G.INK.combo.t <= 110)) && ready('jarn', 0.22))   /* r3.475.0：普攻段數最多 3 段 → 改看連擊數（第 4 下起） */ { rd(e, 0.2 * kk(on('gd_jarn'))); GX('jarn', e) || KU('moon', () => G.KF.bolt && G.KF.bolt(e.x, e.y - HH() * 4, e.x, e.y - HH() * 0.2, 10, 3)); }
    } catch (x) { console.warn('gd uq', x); }
    return r; };
  /* 受傷：恐懼之盔、英靈殿套裝 */
  let revived = 0; const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { const n = SETS.filter(s => on(s)).length; if (n >= 2) atk *= 0.92;
    const h0 = H.hp, r = hh0.call(this, atk, srcX);
    if (H.hp < h0 && on('gd_aegis')) for (const q of G.E) if (alive(q) && !q.bb && Math.hypot(q.x - H.x, q.y - H.y) < HH() * 2.2 && Math.random() < 0.1 * kk(on('gd_aegis'))) { q.stun = Math.max(q.stun || 0, 60); GX('fear', q); G.NUMS.push({ x: q.x, y: q.y - HH(), v: '恐懼', t: 0 }); }
    if (H.hp <= 0 && n >= 4 && !revived) { revived = 1; H.hp = Math.round(H.hpMax * 0.5); H.inv = Math.max(H.inv || 0, 90); G.UI.banner('英靈殿', '英靈的加護——再站起來一次'); GX('revive') || KU('holy', () => G.KF.glint && G.KF.glint(H.x, H.y, 1.2, 0.8, 20)); }
    return r; };
  const en0 = SC.enter.bind(SC); SC.enter = function () { revived = 0; ICE.length = 0; FXL.length = 0; NORN.cur = null; NORN.t = 0; return en0.apply(SC, arguments); };
  const bs0 = B.start; B.start = function () { revived = 0; return bs0.apply(this, arguments); };
  /* 擊殺：金環 */
  const ok0 = R.onKill; R.onKill = function (e) { ok0.apply(this, arguments); if (on('gd_draupnir') && e && !e.kz && Math.random() < 0.2 * kk(on('gd_draupnir'))) { const g = Math.round((8 + (e.lv || 1) * 3) * kk(on('gd_draupnir'))); d().gold += g; GX('gold', e); G.NUMS.push({ x: e.x, y: e.y - HH() * 1.2, v: '+' + g + ' 錢', t: 0 }); } };
  /* 烏勒爾之弓：追蹤、圖、命中都在下面〈追魂箭／雷彈〉 */
  /* ---------- 每格：昆古尼爾、八足神駒、冰痕、諾倫之線 ---------- */
  let wasDodge = false, gT = 0;
  const NORN = { cur: null, t: 0, cd: 0, fight: 0 };
  const GDX = G.GDX = { gung: 0, norn: 0, has: id => !!on(id), einN: () => SETS.filter(s => on(s)).length, nornOn: () => !!NORN.cur };   /* r3.404.0：給裝備技（257） */
  const LINE = { urd: [['兀兒德', '過去的帳，我來替你算。'], ['兀兒德', '……這段，已經寫進過去了。']], ver: [['薇兒丹蒂', '此刻，我站在你這邊。'], ['薇兒丹蒂', '線我收回去了。別鬆手喔。']],
    sku: [['詩蔻蒂', '我看見了——你贏的那個未來。'], ['詩蔻蒂', '……接下來的路，你自己走。']] };
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); if (G.mode !== 'play') return; gT++;
    const foes = G.E.filter(e => alive(e) && !e.fake && !e.scl && !e.lnk && !e.soul), near = foes.filter(e => Math.hypot(e.x - H.x, e.y - H.y) < HH() * 7);
    try {
      /* 昆古尼爾：附近有敵人時，每 60 秒一次 */
      if (on('gd_gungnir') && GDX.gung) { GDX.gung = 0;   /* r3.404.0：天槍改裝備技（257，按鍵發動） */ /* r3.476.0：瞄準正前方 6 身高內最近的敵人（沒有就前方 3 身高）；巨槍從主角斜前上方砸下（第 24 格落地），落地爆破＋擊飛 */
        let tx = H.x + H.face * HH() * 3, ty = H.y; { let bd = HH() * 6; for (const q of foes) { const dx = (q.x - H.x) * H.face, dd = Math.hypot(q.x - H.x, (q.y - H.y) * 1.4); if (dx > -HH() * 0.3 && dd < bd) { bd = dd; tx = q.x; ty = q.y; } } }
        const f0 = H.face; const v9 = !!(G.ESK && G.ESK.vf && G.ESK.vf('gung', 'go', { x: tx, y: ty })); v9 || GX('gung', { x: tx, y: ty, f: f0 }) || FXL.push({ k: 'spear', x: tx, y: ty, t: 0, life: 34, f: f0 });
        G.STORY.later(24, () => { const R = HH() * 3.2; area(tx, ty, R, 8 * kk(on('gd_gungnir')));   /* r3.430.0：範圍 1.9 → 3.2 個身高 */
          for (const q of G.E) { if (!q || q.st === 'dead' || q.hp <= 0 || q.ally || Math.hypot(q.x - tx, (q.y - ty) * 1.6) > R) continue; const dir = Math.sign(q.x - tx) || f0, hv = q.bb || q.boss;
            q.kb = dir * (hv ? 2 : 7) * HH() * SC.depth(q.y) / 6 / (q.ratio || 1); if (!hv) { q.stun = Math.max(q.stun || 0, 50); q.air = Math.max(q.air || 0, 50); } }
          SC.shake = Math.max(SC.shake || 0, 18); G.hitstop = 7; if (G.VX && G.VX.flash) G.VX.flash(3); if (!v9) KU('lance', () => { G.KF.crack(tx, ty, 3.6, 110, true); G.KF.rocks(tx, ty, 46, 3.4); }); }); }
      /* 八足神駒：翻滾一開始往前多推一段、之後 1 秒加速 */
      const dg = !!(H.act && /dodge|dash/.test(H.act.kind || '')); if (dg && !wasDodge && on('gd_sleipnir')) { const nx = H.x + (H.ux !== undefined ? H.ux : H.face) * HH() * 0.6, ny = H.y + (H.uy || 0) * HH() * 0.3; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } GX('dash'); G.BUFF.add('mspd', Math.round(20 * kk(on('gd_sleipnir'))), 60); } wasDodge = dg;
      /* 冰痕 */
      for (let i = ICE.length - 1; i >= 0; i--) { const c = ICE[i]; if (++c.t >= c.life) { ICE.splice(i, 1); continue; } if (c.t % 18 === 0) for (const q of foes) if (Math.hypot(q.x - c.x, (q.y - c.y) * 1.6) < HH() * 1.1) { if (G.RUNE && G.RUNE.frost) G.RUNE.frost(q); rd(q, 0.3 * kk(on('gd_helscythe'))); } }
      /* 諾倫之線 */
      nornStep(foes);
    } catch (x) { console.warn('gd tick', x); }
    for (let i = FXL.length - 1; i >= 0; i--) if (++FXL[i].t >= FXL[i].life) FXL.splice(i, 1); };
  function nornStep(foes) { const it = on('gd_norn'), N = NORN; if (N.cd > 0) N.cd--;
    if (!it || SC.def.safe && !foes.length) { if (N.cur) nornEnd(); N.fight = 0; return; }
    N.fight = foes.length ? N.fight + 1 : Math.max(0, N.fight - 2);
    if (N.cur) { if (!B.allies.includes(N.cur.enc) || --N.cur.life <= 0 || !foes.length && N.cur.life < 1500) nornEnd(); return; }
    if (GDX.norn) { GDX.norn = 0; if (foes.length) nornStart(); } }   /* r3.404.0：命運女神改裝備技（257，按鍵召喚） */
  function nornStart() { const ids = ['urd', 'ver', 'sku'], id = ids[Math.floor(Math.random() * 3)]; Promise.resolve(B.load('gd_norns')).then(() => { if (NORN.cur || !on('gd_norn')) return;
      const enc = B.allyStart('gdn_' + id, { x: H.x - H.face * HH() * 1.2, y: H.y, hpk: 1.5, name: LINE[id][0][0] }); if (!enc) return; NORN.cur = { enc, id, life: 1800 }; GX('nornIn', enc.units[0]);
      G.UI.toast(LINE[id][0][0] + '：「' + LINE[id][0][1] + '」'); KU('holy', () => G.KF.glint && G.KF.glint(enc.units[0].x, enc.units[0].y, 1, 0.6, 16)); }); }
  function nornEnd() { const c = NORN.cur; NORN.cur = null; NORN.cd = 1800; if (!c) return; { const u = c.enc.units && c.enc.units[0]; if (u) GX('nornOut', { x: u.x, y: u.y }); } if (B.allies.includes(c.enc)) B.allyEnd(c.enc); G.UI.toast(LINE[c.id][1][0] + '：「' + LINE[c.id][1][1] + '」'); }
  /* 助戰女神：各一位、用 230 的招式（同一套繪製） */
  (function reg() { const NR = G.NORNS; if (!NR) return G.WAIT(reg, 80);
    const KIT = { urd: ['lash'], ver: ['shuttle', 'shuttle'], sku: ['thrust', 'prophecy'] }, SZ = { urd: 1.08, ver: 1.04, sku: 1.1 }   /* r3.482.0：召喚出來比主角高一截 → 縮到跟主角差不多 */, NMN = { urd: '兀兒德', ver: '薇兒丹蒂', sku: '詩蔻蒂' };
    for (const id of ['urd', 'ver', 'sku']) B.reg('gdn_' + id, { name: NMN[id], unit: 'b_gd_norns', hpK: 3, atkK: 1, nat: 1, dir: 'r', gd: 1, actors: [{ id, name: NMN[id], size: SZ[id], moves: [] }], mv: NR.MV,
      director(enc) { const v = enc.v; v.t = (v.t || 0) + 1; NR.fxStep(enc); if (enc.cd > 0) { enc.cd--; return; } const e = enc.units[0]; if (!e || e.mv || e.st === 'dead') return;
        const tg = G.E.filter(alive)[0]; if (!tg) return; B.api.begin(e, KIT[id][Math.floor(Math.random() * KIT[id].length)]); enc.cd = Math.round(60 * (1.4 + Math.random())); },
      init(enc) { enc.v = { t: 0, cd: {}, hist: [], webs: [], marks: [], shots: [], threads: [], echoes: [], snaps: [], link: null }; } });
    const df1 = G.drawFx; G.drawFx = function (Z) { const r = df1.apply(this, arguments); for (const enc of B.allies) if (/^gdn_/.test(enc.id)) { try { NR.drawUnder(enc); NR.drawOver(enc); } catch (x) {} } drawFxl(); return r; }; })();
  function drawFxl() { const WF = G.WARNFX;
    for (const c of ICE) { if (c.gx) continue; const a = Math.min(1, c.t / 8, (c.life - c.t) / 20); if (WF) WF.soft(ctx, c.x, c.y, HH() * 1.1, HH() * 0.4, '160,220,255', 0.45 * a); }
    for (const o of FXL) { const q = o.t / o.life;
      if (o.k === 'bolt') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(190,220,255,' + (1 - q) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(o.x0, o.y0);
        for (let i = 1; i < 6; i++) { const u = i / 6; ctx.lineTo(o.x0 + (o.x1 - o.x0) * u + (Math.random() - 0.5) * 14, o.y0 + (o.y1 - o.y0) * u + (Math.random() - 0.5) * 14); } ctx.lineTo(o.x1, o.y1); ctx.stroke(); ctx.restore(); }
      else if (o.k === 'spear') { const up = Math.min(1, o.t / 12), fall = Math.max(0, (o.t - 16) / 10), hgt = HH() * (fall > 0 ? 5 * (1 - Math.min(1, fall)) : 1.2 + 3.8 * up), x = o.x - o.f * HH() * 1.2 * (1 - Math.min(1, fall)), y = o.y - hgt, L = HH() * 2.4, ang = fall > 0 ? Math.PI / 2 - 0.35 * o.f : -Math.PI / 2;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.rotate(ang); const g = ctx.createLinearGradient(-L / 2, 0, L / 2, 0); g.addColorStop(0, 'rgba(255,220,120,0)'); g.addColorStop(0.6, 'rgba(255,236,170,.9)'); g.addColorStop(1, 'rgba(255,255,255,1)');
        ctx.strokeStyle = g; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-L / 2, 0); ctx.lineTo(L / 2, 0); ctx.stroke(); ctx.restore();
        if (o.t < 26 && WF) WF.soft(ctx, o.x, o.y, HH() * 1.9, HH() * 0.7, '255,210,120', 0.25 + 0.2 * Math.sin(o.t)); } } }

  /* ============================ 四、G11 人物、商店、外傳後對話 ============================ */
  const DRAW = [['n_gd_odin', 'throne_idle', 1470, 470, 1], ['n_gd_freyja', 'idle', 470, 520, -1], ['n_gd_freyja_cat_ash', 'idle', 520, 530, -1], ['n_gd_freyja_cat_silver', 'idle', 430, 536, 1], ['n_gd_geri', 'idle', 1340, 492, 1], ['n_gd_freki', 'idle', 1600, 492, -1]];   /* r3.446.0：王座兩側雙狼基利、庫力奇（GAIDEN_NPC P07） */
  (function hkO() { const O = G.OCC, A = G.ANIM; if (!O || !O.add || !A) return G.WAIT(hkO, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); if (SC.id !== 'G11' || !F().gd_odin || (B.enc)) return;
      for (const [k, an, x, y, f] of DRAW) { if (k === 'n_gd_odin' && G.ODINUP) continue; if (/^n_gd_freyja/.test(k) && G.GDSCENE && G.GDSCENE.tale && G.GDSCENE.tale()) continue; const u = A.get(k); if (!u) { if (!A.wait || !A.wait[k]) Promise.resolve(A.load(k)).catch(() => {}); continue; } let c = u.act[an] || u.act.idle; if (!c) continue;
        if (k === 'n_gd_freyja' && G.AMB && G.AMB.stroll) { const mv = G.AMB.stroll(FJ, 150), m = (G.HUB && G.HUB.marks || []).find(q => q.id === 'gdshop'); if (m && m.x > -999) { m.x = FJ.x; m.y = FJ.y + 25; } if (mv && u.act.walk) c = u.act.walk; const c9 = c, x9 = FJ.x, y9 = FJ.y, f9 = mv ? FJ.dir : G.H.x < FJ.x ? -1 : 1; L.push({ y: y9 + 1, oc: { fn: () => A.draw(u, A.frameAt(c9, G.t * 16.7, null, true) || c9.f[0], x9, y9, HH() * S(y9) / (u.refH || 130) * 1.1, f9 < 0, 1) } }); continue; }
        L.push({ y: y + 1, oc: { fn: () => { const fr = A.frameAt(c, G.t * 16.7, null, true) || c.f[0]; A.draw(u, fr, x, y, HH() * S(y) / (u.refH || 130) * 1.1, f < 0, 1); } } }); } }; })();
  const ASN = { name: '阿斯蒙德' }, FJ = { x: 470, y: 520 };   /* 芙蕾雅現在站哪裡（在店附近走動） */
  const SPOTS = { G11: [['gdodin', 1430, 520, '奧丁', () => F().gd_odin, odinTalk], ['gdshop', 470, 545, '芙蕾雅的商店', () => F().gd_odin, shop]],
    G09: [['gdasm', 760, 640, '阿斯蒙德、詩蔻蒂', () => F().gd_end, () => G.DLG.start((Math.random() < 0.6 && G.AMB.dayLine(ASN)) || G.LN('232_gd_after.2'))]],
    G06: [['gdport', 700, 650, '港口的近況', () => F().gd_end, () => G.DLG.start([...G.LN('232_gd_after.3'), { choice: [{ label: '航行古老島嶼', then: G.LN('232_gd_after.4') }, { label: '改天', then: [] }] }])]] };
  setInterval(() => { try { const HB = G.HUB, L = SPOTS[SC.id]; if (!HB || !HB.marks || !L || SC.trans) return;
      for (const [id, x, y, label, ok, run] of L) { const has = HB.marks.some(m => m.id === id); if (!ok()) { if (has) HB.marks = HB.marks.filter(m => m.id !== id); continue; } if (has) continue;
        const p = (SC.snap && SC.snap(x, y, 'walk', 200)) || [x, y]; HB.marks.push({ id, x: p[0], y: p[1], label, kind: 'talk', main: false, run }); } } catch (x) {} }, 1000);

  G.GDSHOP = { TR, challenge, GD, give, coin, shop, odinTalk, trial, NORN, buy, unlocked, SETS };
}));

/* ■ 233_gd_scene
 * 說明    : 一、G10 水晶殿：水晶分「後層玻璃、沉睡的詩蔻蒂、前層折光」三層，跟角色一起依地面 y 排序。
 *              還沒打倒奧斯林＝完整；打倒後到解封前＝裂開；解封（gd_unseal）＝碎片，詩蔻蒂播一次甦醒、落到台座上站著；到大廳後（gd_dark）就不在了。
 *           二、G12 世界樹丘陵：知道真相後（gd_truth），泉邊站著兀兒德、薇兒丹蒂（對話動作循環）。
 *           三、第 22 場：畫面壓暗，洛基的黑影現身 → 說話 → 消散（231 的劇情步驟用 G.GD_SHADOW 開關）。
 * 依賴    : 226（OCC 排序掛勾：{y, oc:{fn}}）、230（b_gd_norns：nr_crystal_*、sku_sealed／awaken／idle、urd_talk、ver_talk）、229（b_gd_loki：lks_appear／talk／vanish）
 */
G.MOD(2150, '233_gd_scene', (function () {
  'use strict';
  const F = G.FN.flags, SC = G.SC, A = G.ANIM, HH = G.FN.hh, ctx = G.ctx, TK = 1000 / 60;
  const CR = [1390, 472], CS = 0.471 * 64 / 105;   /* 水晶：原稿以 105 px 人高擺放，換算成遊戲的 64 px 人高 */
  const med = c => { const a = c.f.map(f => f[5]).sort((p, q) => p - q); return a[a.length >> 1]; };
  const SZ = { urd: 1.08, ver: 1.04, sku: 1.1 };   /* r3.482.0：泉邊站著的女神原本比主角高 27%；跟對話、召喚同一個身高 */
  function actor(u, id, an, ms, x, y, flip, loop) { const c = u.act[id + '_' + an], idl = u.act[id + '_idle']; if (!c || !idl) return; const s = HH() * SZ[id] * SC.depth(y) / med(an === 'talk' ? c : idl);   /* r3.487.0：說話動作的格高跟待機不同（兀兒德高 8%、薇兒丹蒂矮 12%）→ 用說話動作自己的高度對齊 */
    const fr = A.frameAt(loop ? Object.assign({}, c, { loop: true }) : c, ms); A.draw(u, fr, x, y, s, flip, 1); }
  const need = k => { const u = A.get(k); if (!u && !need[k]) { need[k] = 1; Promise.resolve(A.load(k)).catch(() => {}).then(() => { need[k] = 0; }); } return u; };
  let wake = null;   /* 甦醒開始的時間 */
  (function hk() { const O = G.OCC; if (!O || !O.add) return G.WAIT(hk, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); const id = SC.id, f = F();
      if (id === 'G10' && !f.gd_dark) { const u = need('b_gd_norns'); if (!u) return; const st = !f.gd_crystal ? 'intact' : !f.gd_unseal ? 'cracked' : 'shards';
        if (st !== 'shards') { const b = u.act['nr_crystal_' + st + '_back'], fr = u.act['nr_crystal_' + st + '_front'], k = CS / (b ? b.k : 0.5);
          L.push({ y: CR[1] - 2, oc: { fn: () => { if (b) A.draw(u, b.f[0], CR[0], CR[1], k, false, 1); actor(u, 'sku', 'sealed', G.t * TK, CR[0], CR[1] - (568 - 450) * CS, false, true); if (fr) A.draw(u, fr.f[0], CR[0], CR[1], k, false, 0.92); } } }); wake = null; }
        else { const sh = u.act.nr_crystal_shards; if (wake === null) wake = G.t; const ms = (G.t - wake) * TK, aw = u.act.sku_awaken, done = !aw || ms >= A.dur(aw);
          L.push({ y: CR[1] - 2, oc: { fn: () => { if (sh) A.draw(u, sh.f[0], CR[0], CR[1], CS / sh.k, false, 1); if (done) actor(u, 'sku', 'idle', G.t * TK, CR[0], CR[1], true, true); else actor(u, 'sku', 'awaken', ms, CR[0], CR[1] - (568 - 450) * CS * Math.max(0, 1 - ms / A.dur(aw)), true, false); } } }); } }
      if (id === 'G12' && f.gd_truth && !(G.SZSTORY && G.SZSTORY.scene && G.SZSTORY.scene()) && !(G.RGWAR && G.RGWAR.W && G.RGWAR.W() && !G.RGWAR.W().done)) { const u = need('b_gd_norns'); if (!u) return;   /* r3.485.0：英靈合戰中泉邊女神不畫 */
        L.push({ y: 600, oc: { fn: () => actor(u, 'urd', 'talk', G.t * TK, 320, 600, false, true) } }, { y: 614, oc: { fn: () => actor(u, 'ver', 'talk', G.t * TK + 400, 396, 614, true, true) } }); } }; })();

  /* ---------- 第 22 場：洛基黑影（畫面壓暗，黑影在畫面中央現身、說話、消散） ---------- */
  const df0 = G.drawFx; G.drawFx = function (Z) { const r = df0.apply(this, arguments); const S0 = G.GD_SHADOW; if (!S0) return r; const u = need('b_gd_loki'); if (!u) return r;
    const V = SC.view(), x0 = SC.cam.x - V.vw / 2, y0 = SC.cam.y - V.vh / 2, ms = (G.t - S0.t0) * TK, out = S0.out ? (G.t - S0.out) * TK : -1, ap = u.act.lks_appear, vn = u.act.lks_vanish, tk = u.act.lks_talk, idl = u.act.lks_idle;
    const a = out < 0 ? Math.min(1, ms / 500) : Math.max(0, 1 - out / 1300); if (a <= 0 && out > 1300) { G.GD_SHADOW = null; return r; }
    ctx.save(); ctx.globalAlpha = 0.82 * a; ctx.fillStyle = '#07050a'; ctx.fillRect(x0 - 10, y0 - 10, V.vw + 20, V.vh + 20); ctx.restore();
    const c = out >= 0 ? vn : ms < A.dur(ap) ? ap : tk, t = out >= 0 ? out : ms < A.dur(ap) ? ms : ms - A.dur(ap); if (!c || !idl) return r;
    const fr = A.frameAt(c === tk ? Object.assign({}, c, { loop: true }) : c, t), s = HH() * 1.06 * 1.7 / med(idl);
    A.draw(u, fr, SC.cam.x, SC.cam.y + V.vh * 0.28, s, false, 1); return r; };
}));

/* ■ 240_gd_true
 * 說明    : 外傳在第七章結束就開放（225），那時雪、道滿還沒回來，劇情裡他們的台詞由小雪、白丸代替。
 *           ・在真結局前碰過外傳（gd_open）＝記 gd_preTrue；碰過對馬・壹岐篇＝記 ts_preTrue。
 *           ・看完真結局後回神社：小雪旁邊出現「雪與道滿：外傳的事」／「雪與道滿：島上的事」，依當時走到的進度，補說雪、道滿的台詞（各看一次）。
 *           ・小雪的「聊聊外傳的事」「聊聊島上的事」照原設計保留；真結局後，裡面標〔真〕的雪、道滿句子本來就會一起出現。
 * 旗標    : gd_preTrue、ts_preTrue、gd_truek、ts_truek
 * 依賴    : 225_gaiden、231_gaiden2、237_ts_story（旗標）、52_hub（神社標記）
 */
G.MOD(2220, '240_gd_true', (function () {
  'use strict';
  const F = G.FN.flags, SC = G.SC, nar = G.FN.nar;
  const gdTrue = () => !!((F().endSeen_true || F().ending === 'true') && F().ng2_done);   /* r3.713.0：雪與道滿要等「雪的歸來」之後才在場 */
  /* 依進度補說（只列走到的段落） */
  const GD = [
    [() => F().gd_open, G.LN('240_gd_true.1')],
    [() => F().gd_port, G.LN('240_gd_true.2')],
    [() => F().gd_leyline_start, G.LN('240_gd_true.3')],
    [() => F().gd_brother_back, G.LN('240_gd_true.4')],
    [() => F().gd_end, G.LN('240_gd_true.5')]];
  const TS = [
    [() => F().ts_end, G.LN('240_gd_true.6')]];
  function lines(L, open) { const out = [nar(open)]; for (const [ok, l] of L) if (ok()) out.push(...l); return out.length > 1 ? out : null; }
  /* 真結局前碰過外傳＝記下來（之後才補台詞） */
  setInterval(() => { try { const f = F(); if (!f || gdTrue()) return; if (f.gd_open && !f.gd_preTrue) { f.gd_preTrue = 1; G.SAVE.markDirty(); } if (f.ts_open && !f.ts_preTrue) { f.ts_preTrue = 1; G.SAVE.markDirty(); } } catch (x) {} }, 2000);
  /* 神社：小雪旁的補述標記 */
  const MK = [['gdtruek', '雪與道滿：外傳的事', 'gd_preTrue', 'gd_truek', () => lines(GD, '（雪和道滿聽小雪說了外傳的事。）'), -110, 95],
    ['tstruek', '雪與道滿：島上的事', 'ts_preTrue', 'ts_truek', () => lines(TS, '（雪和道滿聽小雪說了對馬、壹岐的事。）'), 120, 85]];
  setInterval(() => { try { const H = G.HUB; if (!H || !H.marks || SC.id !== 'hub_shrine' || SC.trans) return; const f = F(), n = SC.def.nodes && SC.def.nodes.xue_stand || SC.def.start;
      for (const [id, label, pre, done, get, dx, dy] of MK) { const want = gdTrue() && f[pre] && !f[done] && !!get(), has = H.marks.some(m => m.id === id);
        if (!want) { if (has) H.marks = H.marks.filter(m => m.id !== id); continue; } if (has) continue;
        const p = (SC.snap && SC.snap(n[0] + dx, n[1] + dy, 'walk', 120)) || [n[0] + dx, n[1] + dy]; H.marks.push({ id, x: p[0], y: p[1], label, kind: 'talk', main: false, run: () => { const l = get(); if (l) G.DLG.start(l, () => { F()[done] = 1; G.SAVE.markDirty(); }); } }); } } catch (x) {} }, 1000);
}));

/* ■ 241_gd_art
 * 說明    : 一、名物圖示：北歐名物（it.uq＝gd_*）在背包／裝備頁改用 a/gd/relic/icon_gd_*.webp；圖還沒載好就用原本的部位圖示。
 *           二、裝備特效（a/p/b_gd_eqfx，bosses.json）：232 的裝備事件呼叫 G.GDFX.ev(名, 參數)；有圖就播圖、回傳 true（232 就不畫程式光效）。
 *               提爾鋒（命中暴擊、低血詛咒纏身）、格拉墨（破綻斬）、冥冰鐮（冰痕：生成→循環→融解）、昆古尼爾（升空→落槍→衝擊，第 3 格碰地）、
 *               烏勒爾之弓（追魂箭＋命中）、雷神之鎚（雷彈＋雷鏈兩端綁目標＋命中）、雷神鐵手套（落雷）、恐懼之盔（頭上恐懼印）、
 *               英靈殿套裝（復活）、八足神駒蹄（衝刺）、德羅普尼爾（金幣）、諾倫之線（召喚／離開）。
 *           三、對馬・壹岐：T02 地上的人偶／車輪／底座（拿到前看得到）；拿到時畫面中間跳零件圖示；
 *               後山 hub_mountain 守島之碑（ts_end 後；傍晚 17 點～早上 6 點用黃昏版）。指南車本體在 238。
 * 依賴    : 232_gd_after（GX 事件）、237_ts_story（旗標）、12_anim（A.load／draw／frameAt）、226（OCC）、19_ui8（drawIcon）
 */
G.MOD(2230, '241_gd_art', (function () {
  'use strict';
  const ctx = G.ctx, SC = G.SC, H = G.H, A = G.ANIM, HH = G.FN.hh, TK = 1000 / 60, F = G.FN.flags;
  const IM = {}; const img = p => { let im = IM[p]; if (!im) { im = IM[p] = new Image(); im.src = p + '?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };

  /* ============================ 一、名物圖示 ============================ */
  const RL = ['gd_tyrfing', 'gd_gram', 'gd_helscythe', 'gd_gungnir', 'gd_ullr', 'gd_mjolnir', 'gd_aegis', 'gd_jarn', 'gd_megin', 'gd_sleipnir', 'gd_draupnir', 'gd_norn'];
  (function hi() { const R = G.RPG; if (!R || !R.icon || !G.drawIcon) return G.WAIT(hi, 80); const ic0 = R.icon, d0 = G.drawIcon;
    R.icon = it => { const n = ic0(it); return it && RL.includes(it.uq) ? 'gdrelic:' + it.uq + '|' + (n || '') : n; };
    G.drawIcon = function (k, x, y, s, a) { if (typeof k !== 'string' || !k.startsWith('gdrelic:')) return d0.apply(this, arguments); const [id, fb] = k.slice(8).split('|'), im = img('a/gd/relic/icon_' + id + '.webp');
      if (!im) return fb ? d0.call(this, fb, x, y, s, a) : false; const a0 = ctx.globalAlpha; if (a !== undefined) ctx.globalAlpha = a0 * a; ctx.drawImage(im, x, y, s, s); ctx.globalAlpha = a0; return true; }; })();

  /* ============================ 二、裝備特效 ============================ */
  const FU = 'b_gd_eqfx'; let fu = null, ask = 0;
  const want = () => { try { const o = G.MEIBUTSU && G.MEIBUTSU.ON(); return !!o && RL.some(id => o[id]); } catch (x) { return false; } };
  const on = id => { try { return G.MEIBUTSU.ON()[id]; } catch (x) { return null; } };
  setInterval(() => { if (fu && fu.freed) { fu = null; ask = 0; }   /* r3.451.0：圖集被記憶體回收 → 重新載入（原本一直拿著空的舊圖，符文石只剩備用畫法） */
    if (fu || ask || !want()) return; ask = 1; Promise.resolve(A.load(FU)).then(() => { fu = A.get(FU); }).catch(() => { ask = 0; }); }, 1500);
  const L = [];
  /* 一段特效：n＝動作名、h＝整格高度（主角身高倍數）、life＝循環型的總長（格）、fol＝每格更新位置 */
  function fx(n, x, y, o) { if (!fu || !fu.act[n]) return false; L.push(Object.assign({ n, x, y, t: 0, h: 1, fl: false, a: 1 }, o || {})); return true; }
  const cell = c => c.cell[1] * (c.k || 1);
  /* 依時間取格：非循環＝照毫秒播完；有 lp＝先播到 lp 起點、在 lp 範圍循環直到 life−(尾段長)、再播尾段 */
  function frameOf(c, o) { const ms = o.t * TK / (o.sl || 1); if (!c.lp || !o.life) { if (ms >= A.dur(c)) return null; return A.frameAt(c, ms); }
    const f = c.f, sum = (i, j) => { let s = 0; for (let k = i; k < j; k++) s += f[k][6]; return s; }, pre = sum(0, c.lp[0]), loop = sum(c.lp[0], c.lp[1] + 1), post = sum(c.lp[1] + 1, f.length), end = o.life * TK;
    if (ms >= end) return null; let m; if (ms < pre) m = ms; else if (ms > end - post) m = pre + loop + (ms - (end - post)); else m = pre + ((ms - pre) % Math.max(1, loop));
    let s = 0; for (const q of f) { s += q[6]; if (m < s) return q; } return f[f.length - 1]; }
  const KF = n => { const c = fu && fu.act[n]; return c; };
  const ev = (k, a) => { if (!fu) return false; const hy = e => e.y - HH() * SC.depth(e.y) * (e.ratio || 1) * 0.55;
    switch (k) {
      case 'tyr': return fx('fx_tyrfing_crit', a.x, hy(a), { h: 1.3 });
      case 'gram': return fx('fx_gram_slash', a.x, a.y - HH() * 0.15, { h: 1.6, fl: H.x > a.x });
      case 'ice': return fx('fx_ice_trail', a.x, a.y, { h: 1.1, life: a.life });
      case 'chain': fx('fx_thunder_hit', a.x1, a.y1, { h: 1.1 }); return fx('fx_chain_lightning', a.x0, a.y0, { x1: a.x1, y1: a.y1, chain: 1 });
      case 'jarn': return fx('fx_jarn_thunder', a.x, a.y, { h: 4 });
      case 'fear': return fx('fx_fear_mark', a.x, a.y, { h: 0.55, life: 60, fol: o => { o.x = a.x; o.y = a.y - HH() * SC.depth(a.y) * (a.ratio || 1) * 1.25; if (a.st === 'dead') o.life = 0; } });
      case 'revive': return fx('fx_valhalla_revive', H.x, H.y, { h: 3, fol: o => { o.x = H.x; o.y = H.y; } });
      case 'dash': return fx('fx_sleipnir_dash', H.x, H.y, { h: 1.1, fl: H.face < 0 });
      case 'gold': return fx('fx_draupnir_gold', a.x, hy(a), { h: 1 });
      case 'nornIn': return !!a && fx('fx_norn_summon', a.x, a.y, { h: 2.6 });
      case 'nornOut': return fx('fx_norn_leave', a.x, a.y, { h: 2.6 });
      case 'gung': { if (!KF('gungnir_spear')) return false;   /* r3.476.0：巨槍（4.5 身高）在主角斜前上方現身 → 第 12～24 格斜砸落地 → 落地爆破圖放大、放慢＋衝擊環＋白閃＋擊飛 */
        const k = HH() * SC.depth(a.y); fx('fx_gungnir_rise', H.x, H.y, { h: 3.2 });
        L.push({ n: 'gungnir_spear', spear: 2, sx: H.x + a.f * k * 0.6, sy: H.y - k * 3.4, x: a.x, y: a.y, f: a.f, t: 0, life: 34, h: 0 });
        G.STORY.later(24, () => { fx('fx_gungnir_impact', a.x, a.y + k * 0.15, { h: 6.5, sl: 1.7 }); const V = G.VX; if (V && V.ring) { V.ring({ x: a.x, y: a.y, r0: 0.3, r1: 3.6, lw: 0.22, life: 22, col: '255,225,140' }); V.ring({ x: a.x, y: a.y, r0: 0.2, r1: 2.4, lw: 0.12, life: 14, col: '255,255,235' }); } });
        return true; } }
    return false; };
  /* 提爾鋒低血詛咒：持續纏身 */
  let curse = null;
  /* 追魂箭／雷彈：標記投射物、命中時播命中特效 */
  /* 照動作時間軸射出的（普攻按住、停頓的三矢齊放、舊招式）：03 射完就叫這裡 */
  G.PROJTAG = n0 => { const k = G.WPN.curId() === 'yumi' && on('gd_ullr') ? 'soul' : G.WPN.curId() === 'teppo' && on('gd_mjolnir') ? 'bolt' : null; if (!k) return;
    for (let i = n0; i < G.PROJ.length; i++) { const p = G.PROJ[i]; p.gdA = k; if (k !== 'soul' || p.home) continue; const e = pickT(p); if (e) { p.home = 1; p.tgt = e; p.left = Math.max(p.left, HH() * SC.depth(p.y) * 12); } } };
  /* 烏勒爾之弓：這把弓射出的每一支箭都自己找敵人——普攻、招式、技、秘傳都從這一個入口（原本只寫在普攻那一條路，招式一次射三支、五支的都直飛）。
   * 同一招射好幾支：由近到遠分給不同的敵人，敵人不夠就輪流；先照原本張開的方向飛，再轉過去。貫穿的打中一個換下一個，前面沒人就直飛。
   * 不追的：往天上射的、拋物線的、標明走直線的（st，破壞矢：地面是沿著直線裂開） */
  const near = (x, y, f, R, skip) => G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && !e.ally && !(skip && skip.includes(e)) && (e.x - x) * f > -10 && Math.hypot(e.x - x, e.y - y) < R).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
  const VO = { act: null, i: 0 }, fSoul = () => G.WPN.curId() === 'yumi' && !!on('gd_ullr');
  const pickT = p => { const T = near(H.x, H.y, Math.sign(p.vx) || H.face, HH() * SC.depth(p.y) * 10); if (VO.act !== H.act) { VO.act = H.act; VO.i = 0; } return T.length ? T[VO.i++ % T.length] : null; };
  function seek(p) { if (p.home || p.grav || p.st || Math.abs(p.vy) > Math.abs(p.vx) * 1.6) return; const f = Math.sign(p.vx) || H.face, k = HH() * SC.depth(p.y), e = pickT(p); if (!e) return; p.home = e; p.turn = 0.14; p.range = Math.max(p.range, k * 12);
    const h0 = p.onHit; p.onHit = function (e, q) { const r = h0 ? h0.apply(this, arguments) : undefined; if (q.pierce > 1) q.home = near(q.x, q.y, Math.sign(q.vx) || f, k * 6, q.hits)[0] || null; return r; }; }
  G.SOUL = () => fSoul() && near(H.x, H.y, H.face, HH() * SC.depth(H.y) * 10).length > 0;   /* 304 rShot：會追的箭才張開角度射，不會追的照舊平行錯開 */
  /* r3.475.0：新出手流程（77 c.shoot → VX.shot：普攻、招式、奧義）的子彈／箭也套裝備圖：雷神之鎚＋火槍＝雷彈、烏勒爾之弓＋和弓＝追魂箭 */
  (function hv() { const V = G.VX; if (!V || !V.shot) return G.WAIT(hv, 80); const s0 = V.shot; V.shot = function (o) { const p = s0.apply(this, arguments);
      try { if (p && !p.gdA && !p.foe) { const w = G.WPN.curId(); if (w === 'teppo' && /^(bullet|pellet|tb|tp)$/.test(p.k) && on('gd_mjolnir')) p.gdA = 'bolt'; else if (w === 'yumi' && /arrow/.test(p.k) && fSoul()) { p.gdA = 'soul'; seek(p); } } } catch (x) {} return p; }; })();
  (function hd() { if (!G.damageOni || !G.RPG) return G.WAIT(hd, 80); const d0 = G.damageOni; G.damageOni = function (e, m, big, fc, opt) { const h0 = e && e.hp, r = d0.apply(this, arguments);
      try { if (fu && e && e.hp < h0 && !(opt && (opt.party || opt.rune)) && !e.ally) { const w = G.WPN.curId();
          if (w === 'yumi' && on('gd_ullr')) fx('fx_soul_arrow_hit', e.x, e.y - HH() * SC.depth(e.y) * (e.ratio || 1) * 0.55, { h: 1.1 });
          else if (w === 'teppo' && on('gd_mjolnir')) fx('fx_thunder_hit', e.x, e.y - HH() * SC.depth(e.y) * (e.ratio || 1) * 0.55, { h: 1 }); } } catch (x) {}
      return r; }; })();
  const fs0 = G.fxStep; G.fxStep = function () { fs0(); if (!fu) return;
    for (let i = L.length - 1; i >= 0; i--) { const o = L[i]; o.t++; if (o.fol) o.fol(o); if (o.life !== undefined && o.t >= o.life || o.t > 600) L.splice(i, 1); }
    const want = on('gd_tyrfing') && H.hp > 0 && H.hp < H.hpMax * 0.3 && G.mode === 'play';
    if (want && !curse) { curse = { n: 'fx_tyrfing_curse', x: H.x, y: H.y, t: 0, h: 1.7, a: 0.85, life: 1e9, fol: o => { o.x = H.x; o.y = H.y + 2; } }; L.push(curse); }
    else if (!want && curse) { curse.life = Math.min(curse.life, curse.t + 1); curse = null; } };
  const en0 = SC.enter.bind(SC); SC.enter = function () { L.length = 0; curse = null; return en0.apply(SC, arguments); };
  /* r3.476.0：天槍巨槍：0～12 格在斜前上方現身（淡入、微微後拉、金光）→ 12～24 格加速砸向落點（殘影）→ 落地交給爆破圖 */
  function drawSpear(o, c) { const fr = c.f[0], k = HH() * SC.depth(o.y), len = k * 4.5, sc = len / fr[2], T1 = 12, T2 = 24;
    const ang = Math.atan2(o.y - o.sy, o.x - o.sx); let px, py, al = 1, tr = 0;
    if (o.t < T1) { const u = o.t / T1; al = u; px = o.sx - Math.cos(ang) * k * 0.4 * u; py = o.sy - Math.sin(ang) * k * 0.4 * u; }
    else if (o.t < T2) { const u = (o.t - T1) / (T2 - T1), e = u * u; tr = 1; px = o.sx + (o.x - o.sx) * e; py = o.sy + (o.y - o.sy) * e; }
    else { px = o.x; py = o.y; al = Math.max(0, 1 - (o.t - T2) / 6); if (al <= 0) return; }   /* 落地後交給爆破圖（圖內有插地的槍） */
    const tip = (o.t < T2 ? 0.5 : 0.32) * len, cx = px - Math.cos(ang) * tip, cy = py - Math.sin(ang) * tip;   /* 槍尖對準 px,py；落地後埋進地面 18% */
    if (tr) for (let i = 3; i >= 1; i--) { ctx.save(); ctx.globalAlpha = 0.22 / i; ctx.globalCompositeOperation = 'lighter'; ctx.translate(cx - Math.cos(ang) * k * 0.9 * i, cy - Math.sin(ang) * k * 0.9 * i); ctx.rotate(ang); A.draw(fu, fr, 0, 0, sc, false, 1); ctx.restore(); }
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
    if (o.t < T2 + 6) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * (0.45 + 0.25 * Math.sin(G.t * 0.5)); A.draw(fu, fr, 0, 0, sc * 1.06, false, 1); ctx.restore(); }
    A.draw(fu, fr, 0, 0, sc, false, al); ctx.restore(); }
  function drawOne(o) { const c = fu.act[o.n]; if (!c) return; const d = SC.depth(o.y);
    if (o.spear === 2) { drawSpear(o, c); return; }
    if (o.spear) { const fr = c.f[0], up = Math.min(1, o.t / 12), fall = Math.max(0, (o.t - 16) / 10); if (o.t > 26) return; const hgt = HH() * (fall > 0 ? 10 * (1 - Math.min(1, fall)) : 1.2 + 8.8 * up), x = o.x - o.f * HH() * 1.6 * (1 - Math.min(1, fall)), y = o.y - hgt;
      ctx.save(); ctx.translate(x, y); ctx.rotate(fall > 0 ? Math.PI / 2 - 0.35 * o.f : -Math.PI / 2); A.draw(fu, fr, 0, 0, HH() * 3.4 / (512 * c.k), false, 1); ctx.restore(); return; }
    const fr = frameOf(c, o.life === 1e9 ? Object.assign({}, o, { life: o.t + 99999 }) : o); if (!fr) { o.life = 0; return; }
    if (o.chain) { const [p0, p1] = c.ep, dx = o.x1 - o.x, dy = o.y1 - o.y, D = Math.hypot(dx, dy), sx = D / Math.max(1, p1[0] - p0[0]), sy = Math.min(sx, HH() * 0.6 / (128 * c.k));
      ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(Math.atan2(dy, dx)); ctx.scale(sx, sy); ctx.globalCompositeOperation = 'lighter'; A.draw(fu, fr, -p0[0], -p0[1], 1, false, 1); ctx.restore(); return; }
    A.draw(fu, fr, o.x, o.y, HH() * d * o.h / cell(c), o.fl, o.a); }
  const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); if (!fu) return r;
    try { for (const o of L) drawOne(o);
      for (const p of (G.VX && G.VX.P) || []) { if (!p.gdA || p.dead) continue; const c = fu.act[p.gdA === 'soul' ? 'fx_soul_arrow' : 'fx_thunder_bullet']; if (!c) continue; const fr = A.frameAt(c, G.t * TK), d = SC.depth(p.y);   /* r3.474.0：新出手流程的箭（VX.P）也畫追魂箭 */
        ctx.save(); ctx.translate(p.x, p.y - (p.z || 0)); ctx.rotate(Math.atan2((p.vy || 0) * 0.6, p.vx || 1)); A.draw(fu, fr, 0, 0, HH() * d * (p.gdA === 'soul' ? 1.3 : 0.8) * (p.gdK || 1) / (c.cell[0] * c.k), false, 1); ctx.restore(); }
      for (const p of G.PROJ) { if (!p.gdA) continue; const c = fu.act[p.gdA === 'soul' ? 'fx_soul_arrow' : 'fx_thunder_bullet']; if (!c) continue; const fr = A.frameAt(c, G.t * TK); const d = SC.depth(p.y);
        ctx.save(); ctx.translate(p.x, p.y - (p.h || 0)); ctx.rotate(Math.atan2((p.vy || 0) * 0.6, p.vx || 1)); A.draw(fu, fr, 0, 0, HH() * d * (p.gdA === 'soul' ? 1.3 : 0.8) / (c.cell[0] * c.k), false, 1); ctx.restore(); } } catch (x) {}
    return r; };
  G.GDFX = { ev, fx, L, ok: () => !!fu };

  /* ============================ 三、對馬・壹岐：零件、守島之碑 ============================ */
  const PT = [['figure', 'ts_figure', 900, 520, '指南車的人偶'], ['wheel', 'ts_wheel', 330, 600, '指南車的車輪'], ['base', 'ts_base', 1380, 560, '指南車的底座']];
  const MON = [880, 386];
  const dusk = () => { const h = new Date().getHours(); return h >= 17 || h < 6; };
  (function hkO() { const O = G.OCC; if (!O || !O.add) return G.WAIT(hkO, 80); const oa = O.add.bind(O);
    O.add = function (Ls) { oa(Ls); const f = F();
      if (SC.id === 'T02' && f.ts_open) for (const [k, fl, x, y] of PT) { if (f[fl]) continue; const im = img('a/ts/part_' + k + '_ground.webp'); if (!im) continue;
        Ls.push({ y, oc: { fn: () => { const s = HH() * SC.depth(y) * 0.42 / 230; if (G.shE) G.shE(ctx, x, y, 60 * s * 1.6, 16 * s * 1.6, null, 0.25);
          ctx.drawImage(im, x - 128 * s, y - 230 * s, 256 * s, 256 * s); const g = 0.5 + 0.5 * Math.sin(G.t * 0.08); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18 * g; const R = 90 * s, gr = ctx.createRadialGradient(x, y - 90 * s, 0, x, y - 90 * s, R); gr.addColorStop(0, 'rgba(255,220,140,1)'); gr.addColorStop(1, 'rgba(255,220,140,0)'); ctx.fillStyle = gr; ctx.fillRect(x - R, y - 90 * s - R, R * 2, R * 2); ctx.restore(); } } }); }
      if (SC.id === 'hub_mountain' && f.ts_end) { const im = img('a/ts/' + (dusk() ? 'monu_dusk' : 'monu_day') + '.webp') || img('a/ts/monu_day.webp'); if (im) { const [x, y] = MON;
        Ls.push({ y, oc: { fn: () => { const s = HH() * SC.depth(y) * 1.1 / 458; if (G.shE) G.shE(ctx, x, y - 2, 150 * s, 34 * s, null, 0.3); ctx.drawImage(im, x - 256 * s, y - 488 * s, 512 * s, 512 * s); } } }); } } }; })();
  /* 拿到零件：畫面中間跳圖示 */
  let pop = null; const seen = {};
  setInterval(() => { try { const f = F(); for (const [k, fl, , , nm] of PT) { if (seen[fl] === undefined) { seen[fl] = !!f[fl]; continue; } if (f[fl] && !seen[fl]) { seen[fl] = true; pop = { k, nm, t0: G.t }; img('a/ts/part_' + k + '_icon.webp'); } } } catch (x) {} }, 200);
  const ud0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ud0(); if (!pop) return; const t = G.t - pop.t0; if (t > 170) { pop = null; return; } const im = img('a/ts/part_' + pop.k + '_icon.webp'); if (!im) return;
    const a = Math.min(1, t / 12, (170 - t) / 20), sz = Math.min(120, G.LH * 0.2) * (t < 12 ? 0.8 + 0.2 * t / 12 : 1), cx = G.LW / 2, cy = G.LH * 0.42;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(14,10,12,.72)'; ctx.beginPath(); ctx.arc(cx, cy, sz * 0.62, 0, 6.283); ctx.fill(); ctx.strokeStyle = 'rgba(243,217,138,.8)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.drawImage(im, cx - sz / 2, cy - sz / 2, sz, sz); G.txt('取得　' + pop.nm, cx, cy + sz * 0.62 + 16, 14, '#f3e8d2', 'center', G.FONT_S, 900); ctx.restore(); };
  for (const n of ['chariot_idle', 'chariot_glow']) img('a/ts/' + n + '.webp');
}));

/* ■ 268_g12npc
 * 說明    : ・英靈合戰開戰：地上的「英靈營地：開戰」光圈 → 改成英靈隊長本人站在那裡（RAGNAROK_PLAN 第 4 段的英靈隊長），跟他說話開戰。
 *           ・三扇門（芬里爾／耶夢加得／赫爾）：拱門與傳點全部拿掉 → 詩蔻蒂站在原本三扇門中間，跟她說話選要去哪一扇。
 *             外傳「三扇門」任務開放後（gd_m9 完成）才能選；打過的標「已平定」，可以再去。
 *             這張圖有劇情步驟、合戰進行中時，詩蔻蒂不出現（避免跟劇情裡的她重複）。
 * 依賴    : 264_gdroam（G12 三扇門圖、busy）、234_ragnarok（rgwar 記號）、231_gaiden2（gd_m10a～c）、48_occlude（OCC 排序繪製）、
 *           b_gd_norns（sku_idle）、enemies rg_einherjar_sword（idle）
 */
G.MOD(2500, '268_g12npc', (function () {
  'use strict';
  const SC = G.SC, A = G.ANIM, HH = G.FN.hh, TK = 1000 / 60, F = G.FN.flags;
  const GATES = ['p14', 'p15', 'p16'], NAME = { G14: '湖中孤島・芬里爾', G15: '暴風海・耶夢加得', G16: '冥界之門・赫爾' }, QID = { G14: 'gd_m10a', G15: 'gd_m10b', G16: 'gd_m10c' };
  const war = () => { const W = G.RGWAR && G.RGWAR.W && G.RGWAR.W(); return !!(W && !W.done); };
  const done = id => { try { return G.QST.isDone(id); } catch (e) { return false; } };
  /* 傳點：三扇門永遠不在地上（存在 d._gates，給詩蔻蒂用） */
  setInterval(() => { try { const d = G.D.scenes.G12; if (!d) return; const L = d._gp || d.portals; if (!d._gates) d._gates = L.filter(p => GATES.includes(p.id));
      for (const k of ['portals', '_gp']) if (d[k] && d[k].some(p => GATES.includes(p.id))) d[k] = d[k].filter(p => !GATES.includes(p.id)); } catch (e) {} }, 300);
  function backAt(to) { const B = G.D.scenes[to]; const q = B && (B.portals || []).find(p => p.to === 'G12'); return q && q.arrival ? q.arrival.slice() : null; }
  function skuldTalk() { const d = G.D.scenes.G12, open = done('gd_m9');
    if (!open) return G.DLG.start(G.LN('268_g12npc.1'));
    const opts = (d._gates || []).map(p => ({ label: NAME[p.to] + (done(QID[p.to]) ? '（已平定）' : ''), then: [{ do: () => { SC.trans = { t: 0, to: p.to, at: backAt(p.to) }; } }] }));
    opts.push({ label: '離開', then: [] });
    G.DLG.start([...G.LN('268_g12npc.2'), { choice: opts }]); }
  /* 記號＋人物 */
  const SK = { x: 982, y: 560 }; let skP = null;
  setInterval(() => { try { const HB = G.HUB; if (!HB || !HB.marks || SC.id !== 'G12' || SC.trans) { skP = null; return; }
      const busy = war() || (G.GDROAM && G.GDROAM.busy && G.GDROAM.busy('G12')) || !F().gd_truth || F().gd_end || (done('gd_m10a') && done('gd_m10b') && done('gd_m10c')), has = HB.marks.find(m => m.id === 'g12sku');   /* r3.484.0：三扇門都平定／北歐主線結束後，傳送的詩蔻蒂不再出現 */
      if (busy) { if (has) HB.marks = HB.marks.filter(m => m.id !== 'g12sku'); skP = null; }
      else if (!has) { const p = (SC.snap && SC.snap(SK.x, SK.y, 'walk', 160)) || [SK.x, SK.y]; skP = p; HB.marks.push({ id: 'g12sku', x: p[0], y: p[1], label: '詩蔻蒂', kind: 'talk', main: false, lh: 1.25, run: skuldTalk }); }
      const rw = HB.marks.find(m => m.id === 'rgwar'); if (rw && !rw._cap) { rw._cap = 1; rw.label = '英靈隊長'; rw.kind = 'talk'; rw.lh = 1.3; }   /* 開戰：地上的光圈改成英靈隊長 */
    } catch (e) {} }, 300);
  let nu = null, nask = 0; const norns = () => { if (nu) return nu; nu = A.get('b_gd_norns'); if (!nu && !nask) { nask = 1; Promise.resolve(G.BOSS && G.BOSS.load ? G.BOSS.load('gd_norns') : A.load('b_gd_norns')).catch(() => { nask = 0; }); } return nu; };
  function drawSku() { const u = norns(); if (!u || !skP) return; const c = u.act.sku_idle || u.act.sku_talk; if (!c) return; const fr = A.frameAt(c, G.t * TK), s = SC.depth(skP[1]);
    A.draw(u, fr, skP[0], skP[1], HH() * 1.08 * s / (c.cell ? c.cell[1] * (c.k || 1) : fr[3]), G.H.x < skP[0], 1); }
  function drawCap(m) { const u = G.enemyUnit && G.enemyUnit('rg_einherjar_sword'); if (!u) { G.ASSET && G.ASSET.enemies && G.ASSET.enemies(['rg_einherjar_sword']); return; } const c = u.act.idle; if (!c) return;
    const fr = A.frameAt(c, G.t * TK), s = SC.depth(m.y); A.draw(u, fr, m.x, m.y, HH() * 1.05 * (u.ratio || 1) * s / (u.vm || u.refE || 140), G.H.x < m.x, 1); }
  (function hk() { const O = G.OCC; if (!O || !O.add) return G.WAIT(hk, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); if (SC.id !== 'G12') return; const HB = G.HUB; if (skP && HB && HB.marks.some(m => m.id === 'g12sku')) L.push({ y: skP[1], oc: { fn: drawSku } });
      const rw = HB && HB.marks && HB.marks.find(m => m.id === 'rgwar' && m.x > -999); if (rw) L.push({ y: rw.y, oc: { fn: () => drawCap(rw) } }); }; })();
}));

/* ■ 269_gdobj
 * 說明    : ・物件表 OBJ：{ map, img（a/gd/props/*.webp）, x, y（腳底／貼地基準）, w（世界寬，省略＝圖原寬）, at（ground＝貼地畫在人物下面；sort＝跟人物排前後）, on（顯示條件） }。
 *           ・峽谷吊橋（交接：G02～G04/交接.md）：
 *             吊橋完好（gd_bridge_broken 前）：完好橋面疊圖；可走＝左岸＋橋面＋右岸（原本的範圍）；左上小道被落石擋住；右岸沒有出口。
 *             吊橋斷（gd_bridge_broken 後）：斷橋疊圖；可走＝左岸＋左上上山小道（動線參考圖 G02_broken 描出）；橋面、右岸不能走；
 *             小道頂端＝往峽谷山頂（G03），從山頂回來落在小道口。
 *             左岸拒馬、營火、倒車兩態都在（位置照手機預覽）。
 * 依賴    : 02_scene（def.outer／portals、walkable 依 outer 陣列快取）、03_actors（drawLoot、OCC 排序）、48_occlude
 */
G.MOD(2510, '269_gdobj', (function () {
  'use strict';
  const SC = G.SC, F = G.FN.flags;
  const IM = {}; const img = n => { let im = IM[n]; if (!im) { im = IM[n] = new Image(); im.src = 'a/gd/props/' + n + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  const broke = () => !!F().gd_bridge_broken;
  const OBJ = [
    { map: 'G02', img: 'G02_bridge_intact', x: 759, top: 479, at: 'ground', on: () => !broke() },
    { map: 'G02', img: 'G02_bridge_broken', x: 760, top: 479, at: 'ground', on: broke },
    { map: 'G02', img: 'G02_rockfall', x: 250, y: 452, at: 'sort', on: () => !broke() },
    { map: 'G02', img: 'G02_cart', x: 82, y: 522, at: 'sort' },
    { map: 'G02', img: 'G02_campfire', x: 464, y: 514, at: 'sort' },
    { map: 'G02', img: 'G02_barricade', x: 598, y: 556, at: 'sort' }];
  function draw(o) { const im = img(o.img); if (!im) return; const ctx = G.ctx; if (o.top !== undefined) { ctx.drawImage(im, o.x, o.top); return; }
    const w = o.w || im.width, h = im.height * w / im.width; ctx.drawImage(im, o.x - w / 2, o.y - h, w, h); }
  const here = () => OBJ.filter(o => o.map === SC.id && (!o.on || o.on()));
  (function hb(n) { if (!G.drawLoot) { if ((n || 0) < 300) setTimeout(() => hb((n || 0) + 1), 50); return; }
    const d0 = G.drawLoot; G.drawLoot = function () { try { for (const o of here()) if (o.at === 'ground') draw(o); } catch (e) {} return d0.apply(this, arguments); }; })();
  (function hk() { const O = G.OCC; if (!O || !O.add) return G.WAIT(hk, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); for (const o of here()) if (o.at === 'sort') L.push({ y: o.y, oc: { fn: () => draw(o) } }); }; })();
  for (const o of OBJ) img(o.img);
  /* ---------- 峽谷吊橋：可走範圍與出口隨吊橋狀態切換 ---------- */
  const BROKEN_OUTER = G.DATA['269_gdobj'].BROKEN_OUTER;
  const PEAK = { id: 'peak', to: 'G03', rect: [262, 196, 346, 226], arrival: [210, 242], arrow: [304, 212] };
  function g02() { const d = G.D && G.D.scenes && G.D.scenes.G02; if (!d) return; if (!d._outer0) { d._outer0 = d.outer; d._portals0 = d.portals.slice(); }
    const b = broke(); if (d._st === b) return; d._st = b;
    d.outer = b ? BROKEN_OUTER : d._outer0;
    d.portals = d._portals0.filter(p => p.id === 'west').concat(b ? [PEAK] : []);
    if (SC.id === 'G02' && SC.def === d) { const ys = d.outer.map(p => p[1]); SC.y0 = Math.min(...ys); SC.y1 = Math.max(...ys); if (!SC.walkable(G.H.x, G.H.y) && SC.snap) { const q = SC.snap(G.H.x, G.H.y, 'walk', 400); if (q) { G.H.x = q[0]; G.H.y = q[1]; } } } }
  const en0 = SC.enter.bind(SC); SC.enter = function (id) { try { g02(); } catch (e) {} return en0.apply(this, arguments); };
  setInterval(() => { try { g02(); } catch (e) {} }, 400);
}));

/* ■ 270_gdscene
 * 說明    : 依「外傳與對馬壹岐_地圖總包」各交接文件的擺位表接入（座標＝背景原圖像素、底部中心）。圖檔 a/gd/props/*.webp 以 2 倍顯示尺寸輸出。
 *   物件（全部都有顯示條件，跟劇情走）：
 *   ・G01 河岸荒村：渡船、竹籬、貨車、焦木樁、門板、稻草堆（位置照手機預覽）。
 *   ・G04 幽暗密林：倒木、蕈叢、破港旗、藤幕（位置照手機預覽）。
 *   ・G05 沿岸平原：路障（守住路障後、外傳結束前＝破損；其他＝完好）、營帳、旗竿、燒毀馬車。
 *   ・G06 港口：受襲（外傳結束前）＝陰天疊圖＋斷桅＋沉船＋臨時拒馬、沒有大船；小船找回（gd_boat）＝船長小船；外傳結束＝晴天＋弁財船。
 *     木桶箱堆、漁網架、燈籠一直在。船與水紋成對。
 *   ・G07 海邊崖洞：洞口前後兩層（角色進洞＝畫在岩拱後）、洞內小漁船（找回前）、漂流木、礁石。
 *   ・G08 大船甲板：主桅底座、艙口蓋、木桶堆、船舵、異國旗。
 *   ・G09 白鈴花田：傳送陣（打倒希格倫前＝暗、之後＝亮，神界傳送光移到陣心）、古石碑、白鈴花叢（搖擺）。
 *   ・G10 水晶殿：金色欄杆殘段。G11 奧丁大廳（gd_odin 後）：渡鴉棲木、芙蕾雅商店攤。G12：符文石地標。G16：亡魂燈、枯樹。
 *   ・T01～T06：照「物件裁框與擺位.tsv」的落點與顯示高。T01 弁財船＋泊船水紋。
 *   ・神界傳送光（G10～G12）、妖氣之縫（訓練場）：地上字牌底下畫亮態傳送陣（縮小）。
 *   常駐人物（劇情完成後一直在，劇情步驟要用同一人時先收起）：
 *   ・G05 沿岸平原（守住路障後）：士兵隊長＋士兵 2 人守路障。
 *   ・G01 棧橋、兩岸城渡口：渡船夫（回程／去程改跟他說話，見 267）。
 *   ・G09（外傳結束後）：阿斯蒙德、詩蔻蒂本人站在「阿斯蒙德、詩蔻蒂」點上。
 *   ・T05 樋詰城跡（對馬壹岐結束後）：守城武士的亡魂（平景隆）。
 * 依賴    : 03_actors（drawLoot、OCC 排序）、48_occlude、20_npc（AMB）、53_quest（marks）、225_gaiden（BACK 記號 gdback）、231_gaiden2（gdlight）、232_gd_after（gdasm）、267_gdnpc（MERGE）
 */
G.MOD(2520, '270_gdscene', (function () {
  'use strict';
  const SC = G.SC, A = G.ANIM, F = G.FN.flags, HH = G.FN.hh, TK = 1000 / 60;
  const IM = {}; const img = n => { let im = IM[n]; if (!im) { im = IM[n] = new Image(); im.src = 'a/gd/props/' + n + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  const f = k => !!F()[k], nf = k => !F()[k];
  const attacked = () => nf('gd_end'), barBad = () => f('gd_barricade') && nf('gd_end');
  /* [map, img, x, y（底部中心；top＝左上）, 層 ground／sort／front, 條件, 選項] */
  const O = [
    ['G01', 'G01_boat', 1476, 472, 'sort'], ['G01', 'G01_cart', 555, 474, 'sort'], ['G01', 'G01_straw', 842, 510, 'sort'], ['G01', 'G01_door', 709, 448, 'sort'],
    ['G01', 'G01_post', 990, 464, 'sort'], ['G01', 'G01_fence', 1189, 474, 'sort'],
    ['G04', 'G04_log', 630, 447, 'sort'], ['G04', 'G04_shroom', 495, 460, 'sort'], ['G04', 'G04_banner', 1133, 377, 'sort'], ['G04', 'G04_vines', 1397, 342, 'sort'],
    ['G05', 'G05_barr_ok', 971, 509, 'sort', () => !barBad(), { k: .64 }], ['G05', 'G05_barr_bad', 971, 509, 'sort', barBad, { k: .64 }], ['G05', 'G05_tent', 660, 490, 'sort'], ['G05', 'G05_flag', 730, 498, 'sort'], ['G05', 'G05_wagon', 304, 528, 'sort'],
    ['G06', 'G06_overcast', 0, 0, 'ground', attacked, { top: 1, full: 1 }],
    ['G06', 'G06_ship', 1401, 435, 'sort', () => f('gd_end')], ['G06', 'G06_w_ship', 1080, 315, 'sort', () => f('gd_end'), { top: 1, full: 1, sy: 436 }],
    ['G06', 'G06_wreck', 1365, 470, 'sort', attacked], ['G06', 'G06_w_wreck', 1080, 315, 'sort', attacked, { top: 1, full: 1, sy: 471 }],
    ['G06', 'G06_boat', 1300, 477, 'sort', () => f('gd_boat')], ['G06', 'G06_w_boat', 1080, 315, 'sort', () => f('gd_boat'), { top: 1, full: 1, sy: 478 }],
    ['G06', 'G06_mast', 1125, 509, 'sort', attacked], ['G06', 'G06_barr', 967, 556, 'sort', attacked],
    ['G06', 'G06_crates', 415, 509, 'sort'], ['G06', 'G06_net', 1049, 488, 'sort'], ['G06', 'G06_lantern', 784, 502, 'sort', null, { k: .76 }],
    ['G07', 'G07_cave_back', 1044, 263, 'ground', null, { top: 1, full: 1 }], ['G07', 'G07_boat', 1313, 490, 'sort', () => nf('gd_boat')],
    ['G07', 'G07_cave_front', 1044, 263, 'sort', null, { top: 1, full: 1, sy: 512 }], ['G07', 'G07_drift', 383, 521, 'sort'], ['G07', 'G07_reef', 711, 504, 'sort'],
    ['G08', 'G08_helm', 396, 536, 'sort'], ['G08', 'G08_barrels', 476, 532, 'sort'],   /* r3.831.0：換新船圖，主桅底座已畫在圖上 */ ['G08', 'G08_hatch', 940, 593, 'ground'], ['G08', 'G08_flag', 1357, 469, 'sort'],
    ['G09', 'G09_stele', 348, 475, 'sort'],
    ['G10', 'G10_rail', 599, 466, 'sort'], ['G11', 'G10_rail', 599, 466, 'sort'],
    ['G11', 'G11_ravens', 1247, 486, 'sort', () => f('gd_odin')], ['G11', 'G11_stall', 415, 478, 'sort', () => f('gd_odin')],
    ['G12', 'G12_runestone', 416, 484, 'sort'],
    /* G16：亡魂燈、枯樹已畫在背景裡，不另擺 */
    ['T01', 'TO1_captain_ship', 269, 430, 'sort'], ['T01', 'T01_water', 0, 384, 'sort', null, { top: 1, full: 1, sy: 431 }], ['T01', 'TO1_wreck_prow', 887, 435, 'sort'], ['T01', 'TO1_battle_banner', 1270, 426, 'sort'], ['T01', 'TO1_arrowheads', 1096, 523, 'sort'],
    ['T02', 'TO2_moss_lantern', 332, 497, 'sort'], ['T02', 'TO2_fallen_sign', 608, 480, 'sort'], ['T02', 'TO2_sealing_shrine', 1322, 484, 'sort'],
    ['T03', 'TO3_ruined_gate', 302, 615, 'sort'], ['T03', 'TO3_rubble', 1318, 502, 'sort'],
    ['T04', 'TO4_overturned_skiff', 264, 533, 'sort'], ['T04', 'TO4_torn_net', 645, 549, 'sort'], ['T04', 'TO4_sea_wall', 1250, 553, 'sort'],
    ['T05', 'TO5_charred_post', 444, 480, 'sort'], ['T05', 'TO5_grave_markers', 1189, 491, 'sort'], ['T05', 'TO5_guard_spirit', 1095, 539, 'sort', () => f('ts_end') && !qBusy('T05')],
    ['T06', 'TO6_coffin_dais', 1320, 466, 'sort'], ['T06', 'TO6_tomb_arch', 170, 453, 'sort']];
  function qBusy(map) { const Q = G.QST; return !!(Q && Q.L.some(q => { const s = Q.cur(q.id); return s && s.map === map; })); }
  const BELLS = [[160, 772], [520, 790], [880, 780], [1210, 790], [1500, 770], [1600, 690], [70, 690]];
  /* 任務 id 正在第 a～b 步（b 省略＝a 之後全部） */
  function qAt(id, a, b) { try { const s = G.QST.state(id); return !!(s && !s.done && s.s >= a && (b === undefined || s.s <= b)); } catch (e) { return false; } }
  function drawO(o) { const [, n, x, y, , , op] = o, im = img(n); if (!im) return; const ctx = G.ctx, k = (op && op.full) ? 1 : 0.5 * ((op && op.k) || 1), w = im.width * k, h = im.height * k;
    if (op && op.top) ctx.drawImage(im, x, y, w, h); else ctx.drawImage(im, x - w / 2, y - h, w, h); }
  /* 傳送陣（G09 亮／暗；神界傳送光、妖氣之縫用亮態縮小） */
  function portal(x, y, lit, sc) { const im = img(lit ? 'G09_portal_lit' : 'G09_portal_dark'); if (!im) return; const ctx = G.ctx, s = sc || 0.33, w = im.width * s, h = im.height * s;
    ctx.save(); if (lit) ctx.globalAlpha = 0.85 + 0.15 * Math.sin(G.t * 0.06); ctx.drawImage(im, x - 333 * s, y - 132 * s, w, h); ctx.restore(); }
  function bells() { const im = img(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done && G.BOSS.enc.id === 'gd_sigrun' ? 'G09_bell_wilt' : 'G09_bell_sway'); if (!im) return; const fi = Math.floor(G.t / 14) % 4, ctx = G.ctx, s = 0.36;
    for (const [x, y] of BELLS) { const ph = (fi + (x % 4)) % 4; ctx.drawImage(im, ph * 208, 0, 208, 184, x - 103 * s, y - 160 * s, 208 * s, 184 * s); } }
  const on = o => o[0] === SC.id && (!o[5] || o[5]());
  function ground() { for (const o of O) if (on(o) && o[4] === 'ground') drawO(o);
    const HB = G.HUB, M = (HB && HB.marks) || [];
    if (SC.id === 'G09') { portal(1302, 592, f('gd_meadow')); bells(); }
    for (const m of M) if (m.x > -999 && ((m.id === 'gdlight' && SC.id !== 'G09') || (m.id === 'gdback' && SC.id === 'D_TRAIN'))) portal(m.x, m.y, true, 0.2); }
  (function hb(n) { if (!G.drawLoot) { if ((n || 0) < 300) setTimeout(() => hb((n || 0) + 1), 50); return; }
    const d0 = G.drawLoot; G.drawLoot = function () { try { ground(); } catch (e) {} return d0.apply(this, arguments); }; })();
  (function hk() { const OC = G.OCC; if (!OC || !OC.add) return G.WAIT(hk, 80); const oa = OC.add.bind(OC);
    OC.add = function (L) { oa(L); for (const o of O) if (on(o) && o[4] === 'sort') L.push({ y: (o[6] && o[6].sy) || o[3], oc: { fn: () => drawO(o) } });
      if (SC.id === 'G09' && gm) L.push({ y: gm.y + 2, oc: { fn: drawG09Pair } }); }; })();
  for (const o of O) img(o[1]); ['G09_portal_lit', 'G09_portal_dark', 'G09_bell_sway', 'G09_bell_wilt'].forEach(img);
  /* G09：神界傳送光移到傳送陣中心（亮了以後） */
  setInterval(() => { try { if (SC.id !== 'G09' || !f('gd_meadow')) return; const m = (G.HUB.marks || []).find(q => q.id === 'gdlight'); if (m && m.x !== 1302) { m.x = 1302; m.y = 610; } } catch (e) {} }, 400);
  /* ---------- 常駐人物：自己畫（不經 AMB，避免被其他模組清掉）＋地上記號＝跟他說話 ---------- */
  const talkL = (name, L) => { let i = 0; return () => { const d = i++ % 2 ? null : G.AMB.dayLine(G.AMB.list.find(n => n.name === name)); G.DLG.start(d || [{ who: name, text: L[(i >> 1) % L.length] }]); }; };
  const ferry = to => () => G.DLG.start([{ who: 'gd_ferryman|渡船夫', text: to === 'G01' ? '要過河嗎？對岸這幾天不太平喔。' : '回對岸？船隨時能開。' }, { choice: [{ label: to === 'G01' ? '往河岸荒村' : '回兩岸城', then: [{ do: () => { SC.trans = { t: 0, to, at: null }; } }] }, { label: '留下', then: [] }] }]);
  const hasBack = () => (G.HUB.marks || []).some(m => m.id === 'gdback' || m.id === 'gdfer');
  const STAND = [
    ['G05', 'n_gd_soldier_cpt', 880, 566, '士兵隊長', () => f('gd_barricade') || qAt('gd_m2', 7), talkL('士兵隊長', ['港口那邊總算穩下來了。……這道路障，我們會一直守著。', '吊橋那天，多虧你們。']), null, 1],
    ['G05', 'n_gd_soldier', 1060, 560, '士兵', () => (f('gd_barricade') || qAt('gd_m2', 7, 8)) && !(G.GDGUARD && G.GDGUARD.on('G05')), talkL('士兵', ['怪物少多了。可是夜裡還是會聽到海那邊有怪聲。', '往港口走大路，往海岸走右邊的岔路。']), null, 1,
      () => (qAt('gd_m3', 2, 2) ? [G.H.x + (G.H.x > 836 ? -120 : 120), G.H.y - 8] : [1060, 560])],   /* 他看到大船那邊的事：到你旁邊來說，說完走回去（原本站在畫面外，只有半身像在講） */
    ['G05', 'n_gd_soldier_gun', 760, 548, '火槍兵', () => (f('gd_barricade') || qAt('gd_m2', 7)) && !(G.GDGUARD && G.GDGUARD.on('G05')), talkL('火槍兵', ['輪班守夜，眼睛都快睜不開了。']), null, 1],
    ['G02', 'n_gd_soldier_cpt', 520, 600, '士兵隊長', () => nf('gd_bridge_broken') && !qAt('gd_m1', 8), talkL('士兵隊長', ['橋這邊交給我們。……那些怪，刀砍下去像砍到冰。']), null, 1, () => (qAt('gd_m1', 5) ? [330, 588] : [520, 600])],   /* 剛到橋頭時他先迎上來說話（原本站在畫面外，只有頭像） */
    ['G02', 'n_gd_soldier', 620, 650, '士兵', () => nf('gd_bridge_broken') && !qAt('gd_m1', 8) && !(G.GDGUARD && G.GDGUARD.on('G02')), talkL('士兵', ['村民先過橋！快！']), null, 1],
    /* r3.489.0：船長、與力改成自己畫的常駐（原本用路人系統生，常被其他模組清掉，只剩地上的字牌）；劇情步驟要用到本人時才收起 */
    ['G06', 'n_gd_captain', 260, 670, '船長', () => !(G.PORTST && G.PORTST.feastOn()), talkL('船長', ['海上的事，問我就對了。', '風向不錯，今天適合出航。']), null, 1],
    ['G06', 'n_gd_magistrate', 930, 560, '與力', () => !(G.PORTST && G.PORTST.feastOn()), (L0 => () => { const f = F(); if (f.gd_heiza && !f.gd_heiza2) { f.gd_heiza2 = 1; G.SAVE.markDirty(); return G.DLG.start(G.LN('270_gdscene.1')); } L0(); })(talkL('與力', ['港口的事，我都看著。', '有什麼可疑的人，記得告訴我。'])), null, 1],
    ['G06', 'n_stall_vendor', 190, 545, '雜貨商', () => true, o => G.SHOPTALK(o.n || { name: '雜貨商' }, { open: dayOr(o, ['剛上岸的貨，還有海水的味道，你慢慢看。']), chat: () => dayOr(o, ['今天的船還沒有到，貨架上只剩下這些了。']), acts: [{ label: '看看貨', run: () => G.SHOP && G.SHOP.open('peddler_gdport', { name: '雜貨商' }) }] })],   /* 店家照本傳的規矩：先聊一句，再看貨 */
    ['G06', 'n_t_human_townswoman', 500, 548, '旅店老闆娘', () => true, o => G.DLG.start([...G.LN('270_gdscene.2'), { choice: [{ label: '聊聊', then: [{ do: () => G.STORY.later(2, () => G.DLG.start(dayOr(o, ['樓上的被子剛曬過，今天晚上會很好睡。']))) }] }, { label: '休息', then: [...G.LN('270_gdscene.3'), { do: () => { const H = G.H; if (H && H.hpMax) H.hp = H.hpMax; G.UI.toast('體力恢復了'); } }] }, { label: '離開', then: [] }] }])],
    ['E01', 'n_ep_marco', 440, 480, '馬可', () => true, () => { const m = (G.HUB.marks || []).find(q => q.id === 'vptrip'); if (m && m.run) m.run(); else G.DLG.start(G.LN('270_gdscene.4')); }, 'vptrip', 1],
    ['G01', 'n_gd_ferryman', 1560, 548, '渡船夫', hasBack, ferry('hub_city'), 'gdback'],
    ['hub_city', 'n_gd_ferryman', 1415, 822, '渡船夫', hasBack, ferry('G01'), 'gdback']];
  const dayOr = (o, L) => (G.AMB && G.AMB.dayLine && G.AMB.dayLine(o.n || { name: o.name })) || L.map(t => ({ who: o.name, text: t }));
  /* 走多遠：士兵守在崗位附近、老闆不離開店、船夫不離開船；沒寫的整張圖走 */
  const RNG = { 士兵隊長: 150, 士兵: 130, 火槍兵: 120, 雜貨商: 190, 旅店老闆娘: 260, 渡船夫: 120, 馬可: 170 };
  let ST = {}, sid = null;
  function stSync() { try { const HB = G.HUB; if (!HB || !HB.marks || SC.trans || !G.AMB || !G.AMB.dwell) return; if (sid !== SC.id) { sid = SC.id; ST = {}; }
      for (const s of STAND) { if (s[0] !== SC.id) continue; const id = 'gdst_' + s[1] + '_' + s[2], ok = s[5](), o = ST[id] || (ST[id] = { id, u: s[1], name: s[4], x: s[2], y: s[3], run: () => s[6](ST[id] || {}), R: RNG[s[4]] || 0 }); if (!ok && !o.on) continue;
        if (s[9]) { const w9 = s[9](); if (!o.w9) { o.w9 = w9 + ''; o.x = w9[0]; o.y = w9[1]; } else if (Math.hypot(w9[0] - o.x, w9[1] - o.y) > 60) { o.x = w9[0]; o.y = w9[1]; const q = (SC.snap && SC.snap(o.x, o.y, 'walk', 160)) || w9, n = o.n; if (n) { n.hx = q[0]; n.hy = q[1]; n.st = 'walk'; n.tx = q[0]; n.ty = q[1]; n.onArrive = a => { a.onArrive = null; a.t = 200; }; } } }   /* 換位置：自己走過去 */
        const n = G.AMB.dwell(o, ok);
        if (s[7]) { const bk = HB.marks.find(m => m.id === s[7]); if (bk && n && bk.x > -999) { bk._gx = bk.x; bk.x = -9999; } else if (bk && !n && bk._gx && bk.x < -999) { bk.x = bk._gx; bk._gx = 0; } } } } catch (e) { console.warn('gdst', e); } }   /* 原本的字牌收起，改由人物 */
  setInterval(stSync, 400);
  /* 一進圖就說話時，常駐的人還沒登記好（每 0.4 秒才登記一次）→ 對話系統以為他不在、又放一個，同一個位置疊兩個；問「誰在場」時先登記一次 */
  (function hs() { if (!G.STAGEHERE) return G.WAIT(hs, 200); const s0 = G.STAGEHERE; G.STAGEHERE = function () { stSync(); return s0.apply(this, arguments); }; })();
  /* G09：阿斯蒙德、詩蔻蒂本人 */
  let gm = null;
  setInterval(() => { try { gm = SC.id === 'G09' ? (G.HUB.marks || []).find(m => m.id === 'gdasm' && m.x > -999) || null : null; } catch (e) { gm = null; } }, 300);
  function drawG09Pair() { if (!gm) return; const mv = G.AMB && G.AMB.stroll ? G.AMB.stroll(gm, 240) : 0, fl = mv ? gm.dir < 0 : G.H.x < gm.x; const s = SC.depth(gm.y), ua = A.get('n_gd_asmund_ein') || A.get('n_gd_asmund'); if (!ua) { A.load('n_gd_asmund_ein').catch(() => A.load('n_gd_asmund').catch(() => {})); }
    else { const c = (mv && ua.act.walk) || ua.act.idle; if (c) A.draw(ua, A.frameAt(c, G.t * TK), gm.x - HH() * 0.45 * s, gm.y, HH() * 1.02 * s / (ua.refH || 130) * 1.1, fl, 1); }
    const un = A.get('b_gd_norns'); if (!un) { Promise.resolve(G.BOSS && G.BOSS.load ? G.BOSS.load('gd_norns') : A.load('b_gd_norns')).catch(() => {}); return; }
    const c = (mv && un.act.sku_walk) || un.act.sku_idle; if (c) { const fr = A.frameAt(c, G.t * TK); A.draw(un, fr, gm.x + HH() * 0.45 * s, gm.y, HH() * 1.08 * s / (c.cell ? c.cell[1] * (c.k || 1) : fr[3]), fl, 1); } }
  /* 大船甲板（G08）不放祈願石（企劃沒有；船上） */
  setInterval(() => { try { if (SC.id !== 'G08' || !G.NAV) return; for (const o of G.NAV.list) if (o.save && o.x > -999) o.x = -9999; } catch (e) {} }, 500);
  /* 諸神黃昏・奧丁說明由來（rg_m3 進行中）：芙蕾雅、詩蔻蒂站在奧丁兩側（RAGNAROK_PLAN 第 3 段） */
  const tale = () => { try { return SC.id === 'G11' && (G.QST.active('rg_m3') || G.QST.active('rg_m6') || G.QST.active('gd_m12')); } catch (e) { return false; } };
  (function hk3() { const OC = G.OCC; if (!OC || !OC.add) return G.WAIT(hk3, 80); const oa = OC.add.bind(OC);
    OC.add = function (L) { oa(L); if (!tale()) return; const od = { x: 1470, y: 505 };   /* r3.487.0：奧丁坐在王座上（任務生的站立奧丁不畫）→ 兩人站在王座兩側 */
      L.push({ y: od.y, oc: { fn: () => { const s = SC.depth(od.y), fu = A.get('n_gd_freyja'); if (!fu) { A.load('n_gd_freyja').catch(() => {}); } else { const c = fu.act.idle; if (c) A.draw(fu, A.frameAt(c, G.t * TK), od.x - HH() * 0.95 * s, od.y + 6, HH() * s / (fu.refH || 130) * 1.1, false, 1); }
        const un = A.get('b_gd_norns'); if (!un) { Promise.resolve(G.BOSS && G.BOSS.load ? G.BOSS.load('gd_norns') : A.load('b_gd_norns')).catch(() => {}); return; }
        const c = un.act.sku_idle; if (c) { const fr = A.frameAt(c, G.t * TK); A.draw(un, fr, od.x + HH() * 0.95 * s, od.y + 6, HH() * 1.08 * s / (c.cell ? c.cell[1] * (c.k || 1) : fr[3]), true, 1); } } } }); }; })();
  /* 回憶・最終決戰：傳到裂空之丘後直接開打（不放字牌） */
  setInterval(() => { try { if (SC.id !== 'G13' || SC.trans || G.DLG.active()) return; const m = (G.HUB.marks || []).find(q => q.id === 'rgfin'); if (m && m.run && !m._auto) { m._auto = 1; m.x = -9999; G.STORY.later(30, () => m.run()); } } catch (e) {} }, 500);
  G.GDSCENE = { O, STAND, portal, tale };
}));

/* ■ 271_gd_sigrun_npc
 * 說明    : ・企劃（GAIDEN_BOSS_LIST 第 4-1 節）：打倒後化成光羽回神界，之後在神界可以再見到她。
 *           ・奧丁大廳（G11）：打倒希格倫（gd_meadow）後站在大廳，跟她說話（台詞隨進度：外傳中／外傳後／諸神黃昏中／諸神黃昏後）。
 *             這張圖有劇情步驟、或奧丁說明由來（rg_m3）時先收起。
 *           ・英靈合戰（G12，合戰進行中）：站在英靈營地旁；開戰說一句、用「女武神降臨」時說一句（頭上氣泡）。
 *           ・畫法：頭目圖 b_gd_sigrun 的 sig_talk（清醒後的樣子：白翼、沒有紫色侵蝕），循環播放。
 * 依賴    : 223_gd_sigrun（b_gd_sigrun 圖）、235_rg_war（G.RGWAR）、270_gdscene（tale）、48_occlude（OCC）、20_npc（AMB.bubble）、04_hub（HUB.marks）
 */
G.MOD(2530, '271_gd_sigrun_npc', (function () {
  'use strict';
  const SC = G.SC, A = G.ANIM, F = G.FN.flags, HH = G.FN.hh, TK = 1000 / 60, UK = 'b_gd_sigrun';
  const f = k => !!F()[k];
  let ask = 0; const unit = () => { const u = A.get(UK); if (!u && !ask) { ask = 1; Promise.resolve(G.BOSS && G.BOSS.load ? G.BOSS.load('gd_sigrun') : A.load(UK)).catch(() => {}).then(() => { ask = 0; }); } return u; };   /* r3.451.0：被回收後能再載（原本 ask 一直是 1） */
  if (G.MEM && G.MEM.pin) G.MEM.pin(() => SC.id === 'G11' || SC.id === 'G12' ? [UK] : []);
  function qBusy(map) { const Q = G.QST; return !!(Q && Q.L.some(q => { const s = Q.cur(q.id); return s && s.map === map; })); }
  function draw(x, y, flip, mv) { const u = unit(); if (!u) return; const c = (mv && u.act.sig_walk) || u.act.sig_talk || u.act.sig_idle; if (!c) return; const s = SC.depth(y), fr = A.frameAt(c, G.t * TK + x * 5);
    A.draw(u, fr, x, y, HH() * 1.12 * s / 200, flip, 1); }
  /* ---------- 奧丁大廳 ---------- */
  const P = [820, 562]; let pos = null, li = 0, SP = null;
  function lines() {
    if (f('rg_end')) return ['那一戰……你的刀，很直。奧丁大人說得沒錯。', '巨人還會再來。到時候，女武神也會在你身邊。', '花原的花，今年開得特別多。'];
    if (f('rg_tale') || f('rg_raven')) return ['英靈殿的戰士們在丘陵上等你。……我也會帶著女武神一起上陣。', '冬天提前來了。這一次，我不會再被誰控制。'];
    if (f('gd_end')) return ['花原的花，又開回來了。……謝謝你們。', '海爾吉……我等的那個人，也是人類。所以我懂她。', '詩蔻蒂和那個戰士……能走在一起，真好。'];
    return ['我在這裡養傷。……胸口的符文，已經不痛了。', '那個術士經過花原的時候，我只記得一陣紫色的光。', '詩蔻蒂……拜託你們了。'];
  }
  const ME = { name: '希格倫' }; function talk() { const L = lines(), d = li++ % 2 ? null : G.AMB.dayLine(ME); G.DLG.start(d || [{ who: '希格倫', text: L[(li >> 1) % L.length] }]); }
  const show = () => SC.id === 'G11' && f('gd_meadow') && !qBusy('G11') && !(G.GDSCENE && G.GDSCENE.tale && G.GDSCENE.tale());
  setInterval(() => { try { const HB = G.HUB; if (!HB || !HB.marks || SC.trans) return; const has = HB.marks.find(m => m.id === 'gdsig');
      if (!show()) { if (has) HB.marks = HB.marks.filter(m => m !== has); pos = null; return; }
      if (!has) { pos = (SC.snap && SC.snap(P[0], P[1], 'walk', 160)) || P.slice(); HB.marks.push({ id: 'gdsig', x: pos[0], y: pos[1], label: '希格倫', kind: 'talk', main: false, lh: 1.25, run: talk }); unit(); } } catch (e) {} }, 400);
  /* ---------- 英靈合戰：營地旁 ---------- */
  const war = () => { const R = G.RGWAR, W = R && R.W && R.W(); return SC.id === 'G12' && W && !W.done ? W : null; };
  /* ======================= r3.448.0：英靈合戰的主帥希格倫 =======================
   * 活動：營地前到符文石一帶（x ≤ MAXX），優先打「正在打營地」的 → 「去搶符文石」的 → 最近的；沒有敵人回營地前。
   * 招式：光槍投擲（中距離，約 1.2 秒一次）、突刺衝鋒（近身時，8 秒一次，穿過一排）、女武神號令（每 30 秒：英靈攻擊 +20%，8 秒，235 讀 W.buf.sig）。
   * 生命：會被打（敵人也會選她當目標），歸零化成光羽退場，10 秒後在營地重新出現。
   * 營地血量剛掉到 70%／50%／30%：各叫一隊英靈援軍（免費）。營火旁每 10 秒替英靈回 8%。
   * 台詞：開戰、每波、符文石得失、英靈大量倒下、營地被打、主角危險、巨人王、援軍、倒下、復活、閒時（同一類 20 秒內不重複，兩句之間至少 6 秒）。 */
  const MAXX = 1130;
  const L = G.DATA['271_gd_sigrun_npc'].L;
  let wb = null, wv = -1;
  const pickL = (k, n) => { const a = L[k]; return a[Math.floor(Math.random() * a.length)].replace('{n}', n || ''); };
  function say(k, n, force) { if (!wb) return; const W = wb.W, c = wb.cd || (wb.cd = {}); if (!force && ((c[k] || -1e9) > W.t - 1200 || (wb.lastSay || -1e9) > W.t - 360)) return; c[k] = W.t; wb.lastSay = W.t; wb.bub = { text: pickL(k, n), t: 0, life: 170 }; }
  function drawBub(Z) { const b = wb && wb.bub; if (!b || !war() || wb.st === 'down') return; if (++b.t > b.life) { wb.bub = null; return; } const s = SC.depth(wb.y), top = wb.y - HH() * 1.2 * s;
    SC.over(wb, top, () => G.SUMI.bub(0, 0, b.text, { a: Math.min(b.t / 8, (b.life - b.t) / 10) }), 1); }
  (function hf() { if (!G.drawFx) return G.WAIT(hf, 80); const d0 = G.drawFx; G.drawFx = function (Z) { const r = d0.apply(this, arguments); try { drawBub(Z || 1); } catch (e) {} return r; }; })();
  const home = W => [W.camp.x + HH() * 1.7 * SC.depth(W.camp.y), W.camp.y + 36];
  const sAtk = () => { const R = G.RGWAR, W = R.W(), lv = W.lv || W.hl || 1, gd = (G.GDIFF && G.GDIFF.cur ? G.GDIFF.cur() : { atk: 1 }); return G.LVS.atk(lv) * gd.atk * 2 + ((G.RPG.S && G.RPG.S.atk) || 0) * 0.2; };   /* r3.459.0：依敵人等級（主角＋50）與新成長曲線 ×2，主角攻擊 20% */
  function init(W) { const lv = W.lv || W.hl || 1, gd = (G.GDIFF && G.GDIFF.cur ? G.GDIFF.cur() : { hp: 1 }), hp = G.LVS.hp(lv) * (G.EHP || 1) * gd.hp * 6 + (G.H.hpMax || 0) * 0.2, h = home(W);   /* r3.459.0：敵人等級 ×6＋主角生命 20% */
    wb = { W, x: h[0], y: h[1], hp, hpMax: hp, st: 'idle', face: 1, t: 0, cdT: 60, cdC: 240, cdA: 0, buff: 900, heal: 0, tg: null, a0: 0, fired: {}, call: {}, stones: W.stones.map(s => s.own), wave: W.wave, lost: 0, lostT: 0, hT: W.camp.hT, bolt: null, dash: null }; wv = W.tcd.valk || 0; }
  /* 敵人把她當目標（235 target() 讀 G.RGSIG.T） */
  G.RGSIG = { T: () => wb && wb.st !== 'down' && war() ? { x: wb.x, y: wb.y, r: 12, sig: 1, alive: () => !!wb && wb.st !== 'down', hurt: d => hurtSig(d) } : null };
  function hurtSig(d) { if (!wb || wb.st === 'down') return; wb.hp -= d * 0.6; if (wb.hp <= 0) { wb.hp = 0; act(wb, 'down'); wb.pj = null; wb.back = wb.W.t + 600; say('down', 0, 1); fx('sig_fx_light_feathers', wb.x, wb.y, false, 1); } else if (!ACT[wb.st] && wb.st !== 'rise') act(wb, 'hurt'); }
  function pickTarget(W) { const F = G.E.filter(e => e._rg && e.st !== 'dead' && !(e.delay > 0) && e.hp > 0 && e.x < MAXX + 80); if (!F.length) return null;
    const dc = e => Math.hypot(e.x - W.camp.x, (e.y - W.camp.y) * 1.4), ds = e => Math.hypot(e.x - wb.x, (e.y - wb.y) * 1.4);
    const atCamp = F.filter(e => dc(e) < 260); if (atCamp.length) return atCamp.sort((a, b) => ds(a) - ds(b))[0];
    const st = F.filter(e => e.rgS && e.rgS.own !== -1); if (st.length) return st.sort((a, b) => ds(a) - ds(b))[0];
    return F.sort((a, b) => ds(a) - ds(b))[0]; }
  function fight() { const W = war(); if (!W) { wb = null; return; } if (!wb || wb.W !== W) init(W); const b = wb; b.t++; if (b.fl > 0) b.fl--;
    if (b.pj) pjStep(b); for (let i = FXL.length - 1; i >= 0; i--) if (G.t - FXL[i].t0 > FXL[i].L) FXL.splice(i, 1);
    /* 事件台詞 */
    if (W.t === 90) say('open', 0, 1);
    if (W.wave !== b.wave) { b.wave = W.wave; if (W.wave === 10) say('king', 0, 1); else if (W.wave) say('wave'); }
    W.stones.forEach((s, i) => { if (s.own !== b.stones[i]) { if (s.own === 1) say('stoneUp', s.n); else if (s.own === -1) say('stoneLost', s.n); b.stones[i] = s.own; } });
    const lost = W.lost || 0; if (lost - b.lost >= 4 && W.t - b.lostT < 300) { say('lost'); b.lost = lost; b.lostT = W.t; } else if (W.t - b.lostT >= 300) { b.lost = lost; b.lostT = W.t; }
    if (W.camp.hT !== b.hT) { b.hT = W.camp.hT; say('camp'); }
    if (G.H.hp > 0 && G.H.hp < G.H.hpMax * 0.3) say('hero');
    if ((W.tcd.valk || 0) !== wv) { wv = W.tcd.valk || 0; }
    /* 援軍 */
    const cr = W.camp.hp / W.camp.hpMax, R = G.RGWAR; for (const [th, ks] of [[0.7, ['sword']], [0.5, ['sword', 'axe']], [0.3, ['great', 'valk']]]) if (cr <= th && !b.call[th]) { b.call[th] = 1; for (const k of ks) R.dispatch(k, 1); say('call', 0, 1); }
    /* r3.459.0：營火也替主帥回血（同主角：營地範圍內每秒 2%，跳綠字） */ if (W.t % 60 === 0 && b.hp < b.hpMax && Math.hypot(b.x - W.camp.x, (b.y - W.camp.y) * 1.4) < HH() * 2.5 * (1 + 0.15 * ((W.cu.heal || 1) - 1))) { const v = Math.round(b.hpMax * 0.02); b.hp = Math.min(b.hpMax, b.hp + v); G.NUMS.push({ x: b.x, y: b.y - HH() * 1.3, v: '+' + v, heal: true, t: 0 }); }
    /* 營火回血 */ if (++b.heal >= 600) { b.heal = 0; for (const u of W.units) if (u.hp > 0 && Math.hypot(u.x - W.camp.x, (u.y - W.camp.y) * 1.4) < HH() * 3) u.hp = Math.min(u.hpMax, u.hp + u.hpMax * 0.08); }
    if (b.st === 'down') { if (W.t >= b.back) { const h = home(W); b.x = h[0]; b.y = h[1]; b.hp = b.hpMax; act(b, 'rise'); say('back', 0, 1); } return; }
    if (b.st === 'rise' || b.st === 'hurt') { if (G.t - b.a0 > (b.st === 'rise' ? 50 : 18)) b.st = 'idle'; return; }
    if (ACT[b.st]) return actStep(b, W);   /* 招式進行中：照動作圖播完 */
    if (W.ph !== 'wave') { const h = home(W); moveTo(b, h[0], h[1], 2); if (++b.idleT > 1800 || b.idleT === undefined) { b.idleT = 0; say('idle'); } return; }
    if (--b.buff <= 0) { b.buff = 1800; act(b, 'bell'); return; }
    if (b.t % 20 === 0 || !b.tg || b.tg.st === 'dead') b.tg = pickTarget(W); const e = b.tg;
    if (!e) { const h = home(W); moveTo(b, h[0], h[1], 2); return; }
    const d = Math.hypot(e.x - b.x, (e.y - b.y) * 1.4); b.face = Math.sign(e.x - b.x) || b.face; b.cdT--; b.cdC--; b.cdA--;
    if (d < HH() * 1.6 && Math.abs(e.y - b.y) < 40 && b.cdA <= 0) { b.cdA = 50; b.tgA = e; return act(b, 'thrust'); }   /* 三連突 */
    if (d < HH() * 3.2 && d > HH() * 1.2 && b.cdC <= 0 && Math.abs(e.y - b.y) < 50 && b.x + b.face * HH() * 3 < MAXX + 40) { b.cdC = 480; return act(b, 'charge'); }   /* 突刺衝鋒 */
    if (d < 420 && d > HH() * 1.4 && b.cdT <= 0) { b.cdT = 90; b.tgA = e; return act(b, 'throw'); }   /* 擲槍 */
    if (d > HH() * 1.4) moveTo(b, Math.min(MAXX, e.x - b.face * HH() * 1.2), e.y, 2.3); else b.mv = 0; }
  /* ---------- 招式（全部用頭目戰的動作圖與特效；命中格、事件點照美術標註） ---------- */
  const ACT = { thrust: 'sig_attack', throw: 'sig_spear_throw', charge: 'sig_charge', bell: 'sig_bell_field' }, FXL = [];
  const KS = y => HH() * 1.12 * SC.depth(y) / 200;   /* 圖上 1px → 世界（與待機同比例） */
  const clip = n => { const u = unit(); return u && u.act[n]; }, msAt = (c, i) => { let m = 0; for (let j = 0; j < i && j < c.f.length; j++) m += c.f[j][6]; return m; }, durOf = c => msAt(c, c.f.length);
  function act(b, k) { b.st = k; b.a0 = G.t; b.fired = {}; b.mv = 0; b.x0 = b.x; }
  function fx(n, x, y, flip, k) { const c = clip(n); if (c) FXL.push({ n, x, y, flip, k: k || 1, t0: G.t, L: Math.ceil(durOf(c) / TK) }); }
  function evPt(b, c, name) { const o = c.evs && c.evs[name], k = KS(b.y); return o ? [b.x + o[1] * k * b.face, b.y + o[2] * k] : [b.x + b.face * HH() * 0.6, b.y - HH() * 0.6]; }
  function frameIdx(c, ms) { let m = 0; for (let i = 0; i < c.f.length; i++) { m += c.f[i][6]; if (ms < m) return i; } return c.f.length; }
  function actStep(b, W) { const n = ACT[b.st], c = clip(n); if (!c) { b.st = 'idle'; return; } const ms = (G.t - b.a0) * TK, k = KS(b.y), fi = frameIdx(c, ms);
    const hitLane = (x0, x1, mult, big) => { for (const o of G.E) if (o._rg && o.st !== 'dead' && o.hp > 0 && o.x >= Math.min(x0, x1) - 24 && o.x <= Math.max(x0, x1) + 24 && Math.abs(o.y - b.y) < 44) G.damageOni(o, mult, big, false, { party: { face: b.face }, atk: sAtk(), crit: 10, critD: 160 }); };
    if (b.st === 'thrust') { const HS = c.hits || [2, 4, 6]; HS.forEach((h, j) => { if (fi >= h && !b.fired[h]) { b.fired[h] = 1; const p = evPt(b, c, 'thrust_' + (j + 1)); fx('sig_fx_spear_trail', p[0], p[1], b.face < 0, 0.8); if (G.BOSS && G.BOSS.thrustFx) G.BOSS.thrustFx(p[0] - b.face * HH() * 0.6, p[1], HH() * 1.2, b.face, ['#c890e8', '#fbefff', '#22122e']);   /* r3.626.0：同頭目版槍刺線 */ hitLane(b.x, b.x + b.face * HH() * 1.9, 0.9, false); } }); }
    if (b.st === 'throw' && fi >= (c.ef || 7) && !b.fired.t) { b.fired.t = 1; const p = evPt(b, c, 'spear_leaves_hand'), e = b.tgA && b.tgA.st !== 'dead' ? b.tgA : pickTarget(W); if (e) b.pj = { x: p[0], y: p[1], e, sp: 14 }; }
    if (b.st === 'charge') { const dxA = c.dx || [], dx = (dxA[Math.min(fi, dxA.length - 1)] || 0) * k * b.face, nx = Math.max(W.camp.x + 40, Math.min(MAXX + 60, b.x0 + dx)); if (SC.walkable(nx, b.y)) b.x = nx;
      if (fi >= (c.ef || 5) && !b.fired.c) { b.fired.c = 1; const p = evPt(b, c, 'dash_hit'); fx('sig_fx_spear_trail', p[0], p[1], b.face < 0, 1.1); if (G.BOSS && G.BOSS.galeFx) { G.BOSS.galeFx(b.x0, b.y, b.face, Math.abs(b.x - b.x0) / HH() + 1, ['#c890e8', '#fbefff', '#22122e'], 0.7); G.BOSS.thrustFx(p[0], p[1], HH() * 1.5, b.face, ['#c890e8', '#fbefff', '#22122e']); }   /* r3.626.0：突刺衝鋒 */ hitLane(b.x0, b.x + b.face * HH() * 1.2, 2.2, true); } }
    if (b.st === 'bell' && fi >= (c.ef || 5) && !b.fired.b) { b.fired.b = 1; W.buf.sig = W.t + 480; say('buff', 0, 1);   /* 鈴花陣＝女武神號令：英靈攻擊 +20%（8 秒），花開在附近英靈腳下 */
      const near = W.units.filter(u => u.hp > 0 && Math.hypot(u.x - b.x, (u.y - b.y) * 1.4) < HH() * 4).slice(0, 5), pts = near.length ? near.map(u => [u.x, u.y]) : [evPt(b, c, 'plant_five_bells')]; for (const q of pts) fx('sig_fx_bell_flower', q[0], q[1], false, 0.7); }
    if (ms >= durOf(c)) { b.st = 'idle'; b.x0 = b.x; } }
  function pjStep(b) { const P = b.pj, e = P.e; if (!e || e.st === 'dead') { b.pj = null; return; } const tx = e.x, ty = e.y - HH() * 0.5, dx = tx - P.x, dy = ty - P.y, d = Math.hypot(dx, dy); P.ang = Math.atan2(dy, dx);
    if (d <= P.sp) { G.damageOni(e, 2.4, false, false, { party: { face: b.face }, atk: sAtk(), crit: 10, critD: 160 }); fx('sig_fx_spear_trail', tx, ty + HH() * 0.3, dx < 0, 1); if (G.BOSS && G.BOSS.inkFx) { G.BOSS.inkFx('SL7', e.x, e.y - HH() * 0.55, HH() * 1.2, ['#c890e8', '#fbefff', '#22122e'], { life: 360, grow: 0.15 }); G.BOSS.impactFx(e.x, e.y, 0.8, ['#c890e8', '#fbefff', '#22122e']); }   /* r3.626.0：光槍命中 */ b.pj = null; return; } P.x += dx / d * P.sp; P.y += dy / d * P.sp; }
  function moveTo(b, tx, ty, sp) { tx = Math.max(b.W.camp.x + 40, Math.min(MAXX, tx)); const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy); if (d < 6) { b.mv = 0; return; } const nx = b.x + dx / d * sp, ny = b.y + dy / d * sp * 0.7;
    if (SC.walkable(nx, ny)) { b.x = nx; b.y = ny; } else if (SC.walkable(nx, b.y)) b.x = nx; b.face = Math.sign(dx) || b.face; b.mv = 1; }
  function drawBolt() { const b = wb; if (!b) return; const u = unit(); if (!u) return;
    for (const f of FXL) { const c = u.act[f.n]; if (!c) continue; const ms = (G.t - f.t0) * TK; if (ms > durOf(c)) continue; A.draw(u, A.frameAt(c, ms), f.x, f.y, KS(f.y) * f.k, f.flip, 1); }
    const P = b.pj, c = u.act.sig_spear; if (P && c) { const ctx = G.ctx; ctx.save(); ctx.translate(P.x, P.y); ctx.rotate(P.ang || 0); A.draw(u, c.f[0], 0, 0, KS(P.y), false, 1); ctx.restore(); } }
  function drawSig() { const b = wb; if (!b) return; const u = unit(); if (!u) return; let c = u.act.sig_idle, ms = G.t * TK, al = 1;
    if (b.st === 'down') { c = u.act.sig_depart; ms = (G.t - b.a0) * TK; if (!c || ms > durOf(c)) return; } else if (b.st === 'rise') { c = u.act.sig_awaken || c; ms = (G.t - b.a0) * TK; al = Math.min(1, (G.t - b.a0) / 20); }
    else if (b.st === 'hurt' && u.act.sig_hurt) { c = u.act.sig_hurt; ms = (G.t - b.a0) * TK; } else if (ACT[b.st]) { c = u.act[ACT[b.st]] || c; ms = (G.t - b.a0) * TK; } else if (b.mv) { c = u.act.sig_run || u.act.sig_walk || c; }
    if (!c) return; const s = SC.depth(b.y); A.draw(u, A.frameAt(c, ms), b.x, b.y, KS(b.y), b.face < 0, al);
    if (b.st !== 'down' && b.hp < b.hpMax) { const w = 30 * s, y = b.y - HH() * 1.25 * s - 6, ctx = G.ctx; ctx.fillStyle = 'rgba(10,8,12,.7)'; ctx.fillRect(b.x - w / 2 - 1, y - 1, w + 2, 4); ctx.fillStyle = '#f3d98a'; ctx.fillRect(b.x - w / 2, y, w * b.hp / b.hpMax, 2); } }
  (function hkF() { if (!G.fxStep) return G.WAIT(hkF, 80); const f0 = G.fxStep; G.fxStep = function () { const r = f0.apply(this, arguments); try { fight(); } catch (e) { console.warn('sigrun', e); } return r; }; })();
  /* ---------- 繪製（排序層） ---------- */
  (function hk() { const OC = G.OCC; if (!OC || !OC.add) return G.WAIT(hk, 80); const oa = OC.add.bind(OC);
    OC.add = function (L) { oa(L);
      if (SC.id === 'G11' && pos && show()) { if (!SP || SP.o !== pos) SP = { o: pos, x: pos[0], y: pos[1] }; const mv = G.AMB && G.AMB.stroll ? G.AMB.stroll(SP, 240) : 0, m = (G.HUB.marks || []).find(q => q.id === 'gdsig'); if (m) { m.x = SP.x; m.y = SP.y; } L.push({ y: SP.y, oc: { fn: () => draw(SP.x, SP.y, mv ? SP.dir < 0 : G.H.x < SP.x, mv) } }); }   /* 希格倫在大廳裡走動 */
      if (wb && war()) L.push({ y: wb.y, oc: { fn: () => { drawSig(); drawBolt(); } } }); }; })();
  G.GDSIG = { talk, lines };
}));

/* ■ 275_gd_fix
 * 說明    : 一、莉莉安同行：山頂（赫拉斯瓦爾格戰前後）、密林最後、平原士兵、港口、海岸、大船，原本步驟沒掛同行 → 補上（第 6～12 場她都在場說話）。
 *              她的小貓「灰灰」跟在她腳邊（n_gd_lilian_cat，第 3 場）。
 *           二、大船甲板（gd_m3 第 9 步）：阿斯蒙德一起戰鬥（企劃：共同戰鬥，少年為友軍）——站在甲板上砍最近的怪。
 *           三、諸神黃昏・渡鴉：改用福金本人（n_gd_huginn，停在鳥居上的動作），原本是一般烏鴉。
 *           四、尾聲（rg_m6）：奧丁改用重傷半身像（RAGNAROK_PLAN 第 6 段「胸口纏著繃帶」）。
 *           五、最終決戰開場（rg_m5）：對話中畫出奧丁（舉槍）與芙蕾雅（原本只有字）。
 *           八、謁見奧丁（gd_m12）：芙蕾雅、詩蔻蒂站在奧丁兩側（270 tale），阿斯蒙德（英靈）單膝跪在王座前。
 *           七、靈脈入侵・渡鴉（gd_ley5）：靈脈旁畫一隻渡鴉（福金）停在地上，調查完飛走（原本只有字）。
 *           六、炎之巨人姆斯貝爾（精英）：冥界之門、裂空之丘進圖時各 1 隻（GAIDEN_MOBS 第三節）；有劇情或頭目戰時不出。
 *           九、吊橋：守橋時村民站在士兵後面，守住後往右走上橋、走遠淡出（第 4 場「士兵與村民過橋」）。
 *           十、劇情動作：密林靈氣湧出＝莉莉安 aura；被擊倒＝faint；山頂、海岸望海＝gaze；大船拿出碎片＝阿斯蒙德 hold_fragment。
 * 依賴    : 225_gaiden（gd_m1～m3）、234_ragnarok（rg_m2／m5／m6、G.RAGNAROK）、264_gdroam（busy）、20_npc（AMB）、48_occlude、26_boss
 */
G.MOD(2570, '275_gd_fix', (function () {
  'use strict';
  const SC = G.SC, A = G.ANIM, F = G.FN.flags, HH = G.FN.hh, TK = 1000 / 60;
  const LIL = { u: 'n_gd_lilian', name: '莉莉安' };
  const ld = u => { const x = A.get(u); if (!x && !(A.wait && A.wait[u])) Promise.resolve(A.load(u)).catch(() => {}); return x; };
  const qAt = (id, a, b) => { try { const s = G.QST.state(id); return !!(s && !s.done && s.s >= a && (b === undefined || s.s <= b)); } catch (e) { return false; } };
  /* ---------- 一、莉莉安同行 ---------- */
  const ESC = { gd_m1: [8, 9, 10], gd_m2: [6, 9], gd_m3: [0, 1, 2, 3, 5, 6, 7, 8] };
  (function hk() { const Q = G.QST; if (!Q || !Q.by || !Q.by.gd_m3 || !Q.by.rg_m6) return G.WAIT(hk, 100);
    for (const id in ESC) for (const i of ESC[id]) { const s = Q.by[id].steps[i]; if (s && !s.escort) s.escort = LIL; }
    /* 三、福金 */ const r2 = Q.by.rg_m2.steps[0]; if (r2) r2.u = 'n_gd_huginn';
    /* 四、重傷半身像 */ for (const L of Q.by.rg_m6.steps[0].lines || []) if (L && L.who === '奧丁') L.pid = 'gd_odin_wounded'; })();
  /* 灰灰：跟在莉莉安腳邊 */
  function drawCat(n) { const u = ld('n_gd_lilian_cat'); if (!u) return; const mv = n._cx !== undefined && Math.abs(n._cx - n.x) > 0.3; n._cx = n.x; const c = (mv && u.act.walk) || u.act.idle; if (!c) return;
    const f = n.face || (G.H.x < n.x ? -1 : 1), x = n.x - f * HH() * 0.28, y = n.y + 6, s = SC.depth(y); A.draw(u, A.frameAt(c, G.t * TK), x, y, HH() * s / (u.refH || 130) * 1.1, f < 0, 1); }
  /* ---------- 二、阿斯蒙德參戰（大船） ---------- */
  let AS = null;
  function asStep() { const on = SC.id === 'G08' && qAt('gd_m3', 8, 8); if (!on) { AS = null; return; } const H = G.H;
    if (!AS) AS = { x: H.x + 90, y: H.y + 10, face: 1, st: 'idle', t: 0, cd: 30 };
    const a = AS; a.t++; if (a.cd > 0) a.cd--;
    let e = null, bd = 1e9; for (const o of G.E) { if (o.st === 'dead' || !(o.hp > 0) || o.delay > 0) continue; const d = Math.hypot(o.x - a.x, (o.y - a.y) * 1.4); if (d < bd) { bd = d; e = o; } }
    if (a.st === 'atk') { if (a.t === 18 && e && bd < 110) G.damageOni(e, 0.9, false, false); if (a.t >= 34) { a.st = 'idle'; a.t = 0; } return; }
    if (!e) { const dx = H.x + 80 - a.x; if (Math.abs(dx) > 40) { G.goStep(a, H.x + 80, a.y, 2.2, 1); a.face = Math.sign(dx); a.st = 'walk'; } else a.st = 'idle'; return; }
    const dx = e.x - a.x, dy = e.y - a.y; a.face = Math.sign(dx) || a.face;
    if (bd < 90) { if (a.cd <= 0) { a.st = 'atk'; a.t = 0; a.cd = 50; } else a.st = 'idle'; }
    else { const n = Math.hypot(dx, dy) || 1, nx = a.x + dx / n * 2.4, ny = a.y + dy / n * 1.8; if (SC.walkable(nx, ny)) { a.x = nx; a.y = ny; } a.st = 'walk'; } }
  function drawAs() { const u = ld('n_gd_asmund'); if (!u || !AS) return; const c = (AS.st === 'atk' ? u.act.attack : AS.st === 'walk' ? (u.act.run || u.act.walk) : u.act.idle) || u.act.idle; if (!c) return;
    const fr = AS.st === 'atk' ? A.frameAt(c, AS.t * TK * 1.3) : A.frameAt(c, G.t * TK), s = SC.depth(AS.y); A.draw(u, fr, AS.x, AS.y, HH() * s / (u.refH || 130) * 1.1, AS.face < 0, 1); }
  /* ---------- 五、最終決戰開場：奧丁、芙蕾雅 ---------- */
  let IP = null, fought = null; const intro = () => { if (SC.id !== 'G13' || !G.QST.active('rg_m5')) { fought = null; return false; } const fb = G.RAGNAROK && G.RAGNAROK.FB && G.RAGNAROK.FB(); if (fb && !fb.wait) return false;   /* 說完「化成金光消失」就真的不在了 */ if ((G.BOSS && G.BOSS.enc) || G.E.some(e => e.boss && e.st !== 'dead')) fought = SC.id; return fought !== SC.id; };   /* 開打後就不畫（奧丁已被甩飛、芙蕾雅帶走） */
  function drawIntro(c) { const o = ld('n_gd_odin'), fy = ld('n_gd_freyja'), s = SC.depth(c[1]);
    if (o) { const k = o.act.raise_spear_nr || o.act.raise_spear || o.act.idle; if (k) A.draw(o, A.frameAt(k, G.t * TK), c[0] + 60, c[1], HH() * s / (o.refH || 130) * 1.15, false, 1); }
    if (fy) { const k = fy.act.idle; if (k) A.draw(fy, A.frameAt(k, G.t * TK), c[0] - 90, c[1] + 20, HH() * s / (fy.refH || 130) * 1.1, false, 1); } }
  /* ---------- 六、姆斯貝爾 ---------- */
  const MSP = { G16: 'mspG16', G13: 'mspG13' };
  (function hk2() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hk2, 80); const en0 = G.STORY.onEnter.bind(G.STORY);
    G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); if (!MSP[id] || !F().gd_end) return r;
      try { Promise.resolve(G.ASSET.enemies(['gd_muspell'])).then(() => G.STORY.later(150, () => { if (SC.id !== id) return; const busy = G.GDROAM && G.GDROAM.busy && G.GDROAM.busy(id); if (busy || G.E.some(e => e.boss && e.st !== 'dead')) return;
        const c = (SC.def.nodes && SC.def.nodes.center) || [G.H.x + 300, G.H.y], p = (SC.snap && SC.snap(c[0] + 220, c[1], 'walk', 200)) || c; const e = G.spawnOni(p[0], p[1], 40, (SC.def.lv || 60) + 2, 'gd_muspell');
        if (e) { e.elite = '炎之巨人姆斯貝爾'; e.hp = e.hpMax = e.hpMax * 3; G.UI.banner('炎之巨人姆斯貝爾', '熔岩大劍的精英'); } })); } catch (e) {} return r; }; })();
  function drawRaven(x, y) { const u = ld('n_gd_huginn'); if (!u) return; const c = u.act.perch_idle || u.act.land; if (!c) return; A.draw(u, A.frameAt(c, G.t * TK), x, y, HH() * SC.depth(y) / (u.refH || 130) * 1.1, G.H.x < x, 1); }
  /* 第 27 場：阿斯蒙德（英靈）單膝跪在奧丁前 */
  function drawKneel(x, y) { const u = ld('n_gd_asmund_ein'); if (!u) return; const c = u.act.kneel || u.act.idle; if (!c) return; A.draw(u, A.frameAt(c, G.t * TK), x, y, HH() * SC.depth(y) / (u.refH || 130) * 1.1, false, 1); }
  /* ---------- 掛勾 ---------- */
  (function hk3() { if (!G.fxStep || !G.OCC || !G.OCC.add) return G.WAIT(hk3, 80);
    const fs0 = G.fxStep; G.fxStep = function () { const r = fs0.apply(this, arguments); try { asStep(); vilStep(); lineHook(); } catch (e) {} return r; };
    const oa = G.OCC.add.bind(G.OCC); G.OCC.add = function (L) { oa(L);
      for (const n of G.NPC) if (n && n.u === 'n_gd_lilian' && n.x > -999 && n.x < 1e5) L.push({ y: n.y + 5, oc: { fn: () => drawCat(n) } });
      if (AS) L.push({ y: AS.y, oc: { fn: drawAs } });
      if (vs) for (const v of vs) if (v.a > 0) L.push({ y: v.y, oc: { fn: () => drawVil(v) } });
      if (SC.id === 'G11' && G.QST.active('gd_m12')) { const od = G.NPC.find(n => n && n.u === 'n_gd_odin' && n.x > -999) || { x: 1400, y: 548 }; L.push({ y: od.y + 30, oc: { fn: () => drawKneel(od.x - HH() * 0.5, od.y + 30) } }); }
      if (SC.id === 'W_R09_07' && G.QST.active('gd_ley5')) { const c = (SC.def.nodes && SC.def.nodes.center) || [G.H.x + 200, G.H.y]; L.push({ y: c[1] - 40, oc: { fn: () => drawRaven(c[0] + 160, c[1] - 40) } }); }
      try { if (intro()) { if (!IP || IP.sid !== SC.id) IP = { sid: SC.id, c: [G.H.x + HH() * 1.6, G.H.y] }; const c = IP.c; L.push({ y: c[1], oc: { fn: () => drawIntro(c) } }); } else IP = null; } catch (e) {}   /* 站在主角右前方（芬里爾從右邊來） */ }; })();
  /* ---------- 九、r3.447.0：村民過吊橋（第 4 場） ---------- */
  const VIL = [['n_t_human_townswoman', 470, 610], ['n_t_human_elder', 420, 640], ['n_t_human_carrier', 500, 660]];
  let vs = null;
  function vilStep() { const on = SC.id === 'G02' && !F().gd_bridge_broken && qAt('gd_m1', 5, 7); if (!on) { vs = null; return; }
    if (!vs) vs = VIL.map(([u, x, y], i) => ({ u, x, y, a: 1, mv: 0, i }));
    const go = qAt('gd_m1', 7, 7);   /* 守橋結束後的過場：往右走上橋，走遠淡出 */
    for (const v of vs) { if (!go) continue; const tx = v.x < 740 ? 760 : 1320, ty = v.x < 740 ? 560 : 520, dx = tx - v.x, dy = ty - v.y, d = Math.hypot(dx, dy);
      if (v.x > 900) v.a = Math.max(0, v.a - 0.02); if (d > 3) { v.x += dx / d * 1.6; v.y += dy / d * 1.1; v.mv = 1; } } }
  function drawVil(v) { const u = ld(v.u); if (!u || v.a <= 0) return; const c = (v.mv && u.act.walk) || u.act.idle || u.act.walk; if (!c) return; A.draw(u, A.frameAt(c, G.t * TK + v.i * 300), v.x, v.y, HH() * SC.depth(v.y) / (u.refH || 130) * 1.05, false, v.a); }
  /* ---------- 十、r3.447.0：莉莉安、阿斯蒙德的劇情動作 ---------- */
  let seen = new Set(), seenSid = null;
  function lineHook() { if (seenSid !== SC.id) { seenSid = SC.id; seen = new Set(); } const D = G.DLG, L = D.list && D.list[D.i]; if (L && L.text) for (const k of ['莉莉安倒下', '取出一片發光', '巨鷹從天而降', '望向海', '望著海', '停在沙灘上']) if (L.text.indexOf(k) >= 0) seen.add(k); }
  function lilAct() { if (SC.id === 'G04' && qAt('gd_m2', 0, 5)) return 'aura';   /* 第 7 場：靈氣湧出引來怪物 */
    if (SC.id === 'G04' && qAt('gd_m4', 1, 1) && seen.has('莉莉安倒下')) return 'faint';   /* 第 14 場：被奧斯林擊倒 */
    if ((SC.id === 'G03' && qAt('gd_m1', 8, 8)) || (SC.id === 'G07' && qAt('gd_m3', 3, 3))) return 'gaze';   /* 第 6、11 場：望著海 */ return null; }
  function asmAct() { if (SC.id === 'G08' && qAt('gd_m3', 9, 9) && seen.has('取出一片發光') && !seen.has('巨鷹從天而降')) return 'hold_fragment'; return null; }   /* 第 12 場：拿出碎片 */
  (function hkN() { if (!G.drawNpc) return G.WAIT(hkN, 80); const dn = G.drawNpc; G.drawNpc = function (n) { const k = n && (n.u === 'n_gd_lilian' ? lilAct() : n.u === 'n_gd_asmund' ? asmAct() : null);
      if (!k || !n.un || !n.un.act[k]) return dn.apply(this, arguments); const a0 = n.act, m0 = n.ms; if (n._sk !== k) { n._sk = k; n._sk0 = G.t; } n.act = k; n.ms = (G.t - n._sk0) * TK;
      try { return dn.apply(this, arguments); } finally { n.act = a0; n.ms = m0; } }; })();
  /* 場景自己畫的人物：對話時舞台系統不要再生一個（59 讀 G.STAGEHERE） */
  G.STAGEHERE = () => { const L = []; try { if (G.GDSCENE && G.GDSCENE.tale && G.GDSCENE.tale()) L.push('芙蕾雅', '詩蔻蒂'); if (SC.id === 'G10' && !F().gd_dark) L.push('詩蔻蒂');   /* 水晶裡的詩蔻蒂（233 畫的） */ if (SC.id === 'G11' && G.QST.active('gd_m12')) L.push('阿斯蒙德');
      if (SC.id === 'G11' && G.GDSIG && F().gd_meadow) L.push('希格倫'); if (intro()) L.push('奧丁', '芙蕾雅'); if (SC.id === 'G09' && (G.HUB.marks || []).some(m => m.id === 'gdasm' && m.x > -999)) L.push('阿斯蒙德', '詩蔻蒂');   /* r3.482.0：花原的兩人是場景自己畫的，對話時不另外生（原本多一個便服阿斯蒙德跑過來） */ if (AS) L.push('阿斯蒙德'); } catch (e) {} return L; };
}));

/* ■ 282_gd_guard
 * 說明    : ・峽谷吊橋「守住吊橋」（G02）、沿岸平原「守住路障」（G05）守的時候：士兵 2 名＋火槍兵 1 名一起打（281 地圖友軍）。
 *             士兵隊長沒有攻擊動作，照舊站著（270）。守住後士兵收回，回到原本站著聊天的樣子（270 的 NPC 再出現）。
 *           ・平時站崗：吊橋（斷掉前）、沿岸平原（守住路障後），妖怪走近就上前打，打完走回原位。
 *           ・數值：地圖等級（敵人等級）的成長曲線；會受傷不會死，低血量退回原位回血。
 * 依賴    : 281_mapally（G.MALLY）、53_quest（Q.hold）、270_gdscene（站崗 NPC，守的時候隱藏）
 */
G.MOD(2640, '282_gd_guard', (function () {
  'use strict';
  const SC = G.SC;
  const POS = { G02: { q: 'gd_m1', u: [['n_gd_soldier', 620, 650], ['n_gd_soldier', 560, 700], ['n_gd_soldier_gun', 470, 620, 1]] },
    G05: { q: 'gd_m2', u: [['n_gd_soldier', 1060, 560], ['n_gd_soldier', 960, 600], ['n_gd_soldier_gun', 760, 548, 1]] } };
  /* 平時：站崗的士兵，附近有妖怪就上前打，打完走回原位（站崗的人在 270，參戰時先收起） */
  const DUTY = { G02: { ok: () => !F().gd_bridge_broken, u: [['n_gd_soldier', 620, 650]] },
    G05: { ok: () => !!F().gd_barricade, u: [['n_gd_soldier', 1060, 560], ['n_gd_soldier_gun', 760, 548, 1]] } };
  const F = () => G.SAVE.data.flags || {}, mine = map => G.MALLY.list.filter(s => s.gdg && s.map === map);
  G.GDGUARD = { on: map => !!G.MALLY && G.MALLY.list.some(s => s.map === map && /^n_gd_soldier/.test(s.u)) };
  const R6 = () => G.HERO_H * 6, near = (x, y, r) => G.E.some(e => e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train && (e.delay || 0) <= 0 && Math.hypot(e.x - x, (e.y - y) * 1.4) < r);
  const post = (x, y) => (SC.snap && SC.snap(x, y, 'walk', 120)) || [x, y];
  function put(L, o) { const lv = Math.max((SC.def && SC.def.lv) || 1, G.RPG.d().lv || 1);
    for (const [u, x, y, rg] of L) { const q = post(x, y); const s = G.MALLY.spawn(Object.assign({ map: SC.id, u, x: q[0], y: q[1], lv, rg: !!rg, hpK: 0.8, atkK: rg ? 1.2 : 1, leash: R6(), face: 1, name: rg ? '火槍兵' : '士兵' }, o)); s.gdg = 1; } }
  const drop = map => { const L = G.MALLY.list; for (let i = L.length - 1; i >= 0; i--) if (L[i].gdg && L[i].map === map) L.splice(i, 1); };
  let on = null, md = '', calm = 0;
  setInterval(() => { try { const Q = G.QST, M = G.MALLY; if (!Q || !M || G.mode !== 'play') return; const id = SC.id, P = POS[id], h = Q.hold, r = G.QSTAGE && G.QSTAGE.R;
      if (on && on !== id) { drop(on); on = null; }
      if (!P || SC.trans) return;
      const act = (h && h.q && h.q.id === P.q) || (r && r.o && r.o.map === id);   /* 守住吊橋／守住路障：新舊兩種守點都算 */
      if (act) { if (on !== id || md !== 'hold') { drop(id); put(P.u); on = id; md = 'hold'; } return; }
      if (on && md === 'hold') { drop(id); on = null; }
      const D = DUTY[id], boss = G.BOSS && G.BOSS.enc && !G.BOSS.enc.done;
      if (!on) { if (!D.ok() || boss || G.DLG.active() || G.GDGUARD.on(id)) return; if (D.u.some(([, x, y]) => near(x, y, R6() * 0.8))) { put(D.u); on = id; md = 'duty'; calm = 0; } return; }
      if (boss || !D.ok() || G.MALLY.list.some(s => !s.gdg && s.map === id && /^n_gd_soldier/.test(s.u))) { drop(id); on = null; return; }   /* 路障入侵另有守軍上場時，站崗的先退 */
      const L = mine(id); calm = L.some(s => s.tg || s.st === 'atk' || Math.hypot(s.x - s.hx, s.y - s.hy) > 12) ? 0 : calm + 1;
      if (calm > 4) { drop(id); on = null; } } catch (x) {} }, 500);
}));

/* ■ 288_gd_pair
 * 說明    : 一、清怪的兩人（gd_end 之後）
 *             ・進入白鈴花田、河岸荒村、峽谷吊橋、峽谷山頂、幽暗密林、沿岸平原、海岸與崖時 30% 機率遇到（有任務步驟／頭目戰／合戰的圖不出現）。
 *             ・用 281 地圖友軍（不會倒下、低血量退回原位回血），戰力比照支援頭目（279）：每下＝主角面板攻擊 × 實際加成 r × 0.8；生命＝主角最大生命 × 3。
 *               阿斯蒙德＝n_gd_asmund_ein（紅甲），詩蔻蒂＝b_gd_norns 的 sku_*（突刺）。身高照待機人形高度（1.08／1.1 個主角）。
 *             ・走近（1.6 身高）自動對話：每張圖第一次＝該圖的對話（旗標 gdpair_圖），之後＝簡短招呼（同一次進圖只說一次）。
 *             ・他們在白鈴花田出現時，花原原本站著的兩人（232 gdasm）不顯示。
 *           二、世界樹丘陵泉邊（233 畫的兀兒德、薇兒丹蒂，gd_truth 之後）：各一個說話點，依進度（三扇門前／門關上後／北歐主線結束後）換台詞，每次一組輪流。
 *           三、場景自己畫的人物說話點，名牌依人物身高往上抬（lh）。
 * 依賴    : 281_mapally（MALLY.spawn 的 cl／fitH／atkFn／hp）、279_ally_power（ALLYPOW.r）、232_gd_after（SPOTS gdasm）、233_gd_scene、275_gd_fix（STAGEHERE）、52_hub（marks）
 */
G.MOD(2700, '288_gd_pair', (function () {
  'use strict';
  const SC = G.SC, H = G.H, F = G.FN.flags, HH = G.FN.hh;
  const MAPS = ['G09', 'G01', 'G02', 'G03', 'G04', 'G05', 'G07'], P = 0.3;
  const LINES = {
    G09: G.LN('288_gd_pair.1'),
    G01: G.LN('288_gd_pair.2'),
    G02: G.LN('288_gd_pair.3'),
    G03: G.LN('288_gd_pair.4'),
    G04: G.LN('288_gd_pair.5'),
    G05: G.LN('288_gd_pair.6'),
    G07: G.LN('288_gd_pair.7') };
  const HI = [G.LN('288_gd_pair.8'), G.LN('288_gd_pair.9'), G.LN('288_gd_pair.10'), G.LN('288_gd_pair.11')];
  /* ---------- 一、清怪的兩人 ---------- */
  let cur = null;   // { map, a, s, talked }
  const busy = id => { const Q = G.QST; if (Q && Q.L.some(q => { const s = Q.cur(q.id); return s && s.map === id; })) return true; if (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) return true;
    if (G.KASSEN && typeof G.KASSEN.on === 'function' && G.KASSEN.on()) return true; return false; };
  const atk = () => { const S = G.RPG && G.RPG.S; return Math.max(10, ((S && S.atk) || 50) * ((G.ALLYPOW && G.ALLYPOW.r) || 2) * 0.8); };
  function spawn(id) { const M = G.MALLY; if (!M || here()) return; const d = SC.def, n = d.nodes || {}, c = n.center || d.start || [d.w / 2, d.h * 0.66], k = HH() * SC.depth(c[1]);
    const p = (x, y) => (SC.snap && SC.snap(x, y, 'walk', 200)) || [x, y], pa = p(c[0] - k * 0.6, c[1]), ps = p(c[0] + k * 0.6, c[1] + 8), hp = Math.round((H.hpMax || 300) * 3);
    if (G.BOSS && G.BOSS.load) Promise.resolve(G.BOSS.load('gd_norns')).catch(() => {});
    const a = M.spawn({ map: id, x: pa[0], y: pa[1], u: 'n_gd_asmund_ein', hp, atkFn: atk, ak: 1.2, leash: HH() * 12, name: '阿斯蒙德', fitH: 1.08, hfx: (s, e, k) => { const B = G.BOSS, P = ['#d84a3a', '#ffe0d0', '#2a0c08']; if (!B || !B.slashFx) return; B.slashFx(e.x - s.face * k * 0.2, e.y - k * 0.55, k * 1.2, s.face, P, Math.random() < 0.5 ? 'SL1' : 'SL2'); B.impactFx(e.x, e.y, 0.6, P); } });   /* r3.626.0：紅甲劍擊 */
    const s = M.spawn({ map: id, x: ps[0], y: ps[1], u: 'b_gd_norns', hp, atkFn: atk, ak: 1.1, leash: HH() * 12, name: '詩蔻蒂', fitH: 1.1, cl: { idle: 'sku_idle', walk: 'sku_walk', attack: 'sku_thrust', hurt: 'sku_hurt' }, hfx: (s, e, k) => { const B = G.BOSS, P = ['#9ac0e8', '#f4faff', '#121a28']; if (!B || !B.thrustFx) return; B.thrustFx(e.x - s.face * k * 0.7, e.y - k * 0.55, k * 1.3, s.face, P); B.inkFx('SL9', e.x, e.y - k * 0.55, k * 0.8, P, { life: 240 }); } });   /* r3.626.0：詩蔻蒂突刺 */
    cur = { map: id, a, s, talked: 0 }; }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); cur = null;
    try { if (F().gd_end && MAPS.includes(id) && Math.random() < P) G.STORY.later(80, () => { if (SC.id !== id || busy(id)) return; spawn(id); }); } catch (x) {}
    return r; };
  const here = () => !!(cur && cur.map === SC.id && cur.a && cur.a.map === SC.id && G.MALLY && G.MALLY.list.includes(cur.a));
  setInterval(() => { try { if (!here() || cur.talked || G.mode !== 'play' || G.DLG.active() || SC.trans) return;
      const near = [cur.a, cur.s].some(u => u && Math.hypot(u.x - H.x, (u.y - H.y) * 1.4) < HH() * SC.depth(H.y) * 1.6); if (!near) return;
      cur.talked = 1; const fk = 'gdpair_' + SC.id, f = F(); let L;
      if (!f[fk] && LINES[SC.id]) { f[fk] = 1; G.SAVE.markDirty(); L = LINES[SC.id]; } else L = HI[Math.floor(Math.random() * HI.length)];
      for (const u of [cur.a, cur.s]) if (u) u.face = H.x < u.x ? -1 : 1;
      G.DLG.start(L.slice()); } catch (x) {} }, 200);
  /* 對話時舞台不要另外生這兩人；花原原本站著的兩人在他們出現時不顯示 */
  (function hs() { if (!G.STAGEHERE) return G.WAIT(hs, 200); const s0 = G.STAGEHERE; G.STAGEHERE = () => { const L = s0(); if (here()) L.push('阿斯蒙德', '詩蔻蒂'); if (SC.id === 'G12' && F().gd_truth && !(G.SZSTORY && G.SZSTORY.scene && G.SZSTORY.scene())) L.push('兀兒德', '薇兒丹蒂'); return L; }; })();
  setInterval(() => { try { if (SC.id !== 'G09' || !here() || !G.HUB || !G.HUB.marks) return; for (const m of G.HUB.marks) if (m.id === 'gdasm') m.x = -9999; } catch (x) {} }, 300);
  /* ---------- 二、世界樹泉邊的兩位女神 ---------- */
  const st = () => { const f = F(); return f.gd_end ? 2 : f.gd_beasts ? 1 : 0; };
  const NL = {
    urd: [[G.LN('288_gd_pair.12'), G.LN('288_gd_pair.13'), G.LN('288_gd_pair.14')],
      [G.LN('288_gd_pair.15'), G.LN('288_gd_pair.16'), G.LN('288_gd_pair.17')],
      [G.LN('288_gd_pair.18'), G.LN('288_gd_pair.19'), G.LN('288_gd_pair.20'), G.LN('288_gd_pair.21')]],
    ver: [[G.LN('288_gd_pair.22'), G.LN('288_gd_pair.23'), G.LN('288_gd_pair.24')],
      [G.LN('288_gd_pair.25'), G.LN('288_gd_pair.26'), G.LN('288_gd_pair.27')],
      [G.LN('288_gd_pair.28'), G.LN('288_gd_pair.29'), G.LN('288_gd_pair.30')]] };
  const ix = { urd: 0, ver: 0 }, talk = id => () => { const L = NL[id][st()]; G.DLG.start(L[(ix[id]++) % L.length].slice()); };
  const NS = [['gdurd', 320, 600, '兀兒德', 'urd'], ['gdver', 396, 614, '薇兒丹蒂', 'ver']];
  setInterval(() => { try { const HB = G.HUB; if (!HB || !HB.marks || SC.id !== 'G12' || SC.trans) return; const W = G.RGWAR && G.RGWAR.W && G.RGWAR.W(), ok = !!F().gd_truth && !(W && !W.done);
      for (const [id, x, y, label, k] of NS) { const has = HB.marks.some(m => m.id === id); if (!ok) { if (has) HB.marks = HB.marks.filter(m => m.id !== id); continue; } if (has) continue;
        HB.marks.push({ id, x, y, label, kind: 'talk', main: false, lh: 1.45, run: talk(k) }); } } catch (x) {} }, 1000);
  /* ---------- 三、場景自己畫的人物：名牌抬到頭上 ---------- */
  const LH = { gdasm: 1.5, gdodin: 1.6, gdshop: 1.95 };   /* r3.485.0：芙蕾雅商店名牌原本卡在胸口 */
  setInterval(() => { try { for (const m of (G.HUB && G.HUB.marks) || []) if (LH[m.id] && m.lh !== LH[m.id]) m.lh = LH[m.id]; } catch (x) {} }, 500);
  /* ---------- 四、r3.487.0：奧丁大廳只留王座上的奧丁 ----------
   *  任務（諸神黃昏等）會依「奧丁」這個名字生一個站著的奧丁 → 不畫（記號、說話照常）；有任務記號時，場景的「奧丁」名牌先收起來（不會兩個名牌） */
  (function hd() { if (!G.drawNpc) return G.WAIT(hd, 80); const dn0 = G.drawNpc; G.drawNpc = function (n) { if (n && n.u === 'n_gd_odin' && SC.id === 'G11' && !(G.BOSS && G.BOSS.enc)) return; return dn0.apply(this, arguments); }; })();
  setInterval(() => { try { if (SC.id !== 'G11' || !G.HUB || !G.HUB.marks) return; const m = G.HUB.marks.find(q => q.id === 'gdodin'); if (!m) return;
      const qm = ((G.QST && G.QST.marks) || []).some(q => !q.dead && q.x > -999 && q.label === '奧丁') || G.HUB.marks.some(q => q !== m && q.label === '奧丁' && q.x > -999 && /:s$/.test(q.id || ''));
      if (qm && m.x > -999) { m._ox = m.x; m.x = -9999; } else if (!qm && m.x <= -999 && m._ox) { m.x = m._ox; m._ox = 0; } } catch (x) {} }, 300);
}));
