/* ==========================================================================
 * 檔案    : js/225_gaiden.js
 * 版本    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.798.0  (2026-12-18)　殺出重圍：阿斯蒙德會出手（英靈之劍）
 * 說明    : 第七章結束後（r3.386.0 起；原本要主線通關），回神社開始。任務章節顯示為「外傳」。
 *           入口：兩岸城（城門口找孫六，r3.768.0 起；原本在神社）→ 兩岸城渡口（渡船夫）→ G01 河岸荒村；G06 港口（船長）→ G08 大船；妖怪村訓練場（天狗長者）→ G09 白鈴花田。
 *           回程：G01 棧橋渡船夫、G06 港口船長、G09 起點傳送光，都能回兩岸城／神社。
 *           〔隊伍〕台詞：取目前隊伍第一位有這句的夥伴，沒有就白丸；重點時刻 A、B、C：隊伍裡每位夥伴各說一句。
 *           雪、道滿：只在真結局（gd_true）出現，否則用替代講者。
 *           頭目：G03 赫拉斯瓦爾格、G09 希格倫、G10 奧斯林（222～224）。靈脈入侵 6 處＝6 個並行任務（順序自由）。
 *           尚未做（等素材）：第 22 場以後（世界樹、三獸、洛基、奧丁）；詩蔻蒂立繪；吊橋斷橋的地形切換、小雪外傳進度對話。
 * 旗標    : flags.gd_open … gd_unseal（同 GAIDEN_STORY_v1）；任務 gd_m1～gd_m9、gd_ley1～6。
 * 依賴    : 53_quest（Q.add／fn／kill／hold／escort）、26_boss＋222～224（外傳頭目）、05_dialog（半身像 BN）、202_ids、52_hub
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST; if (!Q || !Q.add) return;
  const F = () => G.SAVE.data.flags, SC = G.SC, act = Q.act;
  const GDM = G.GDMAPS = ['G01', 'G02', 'G03', 'G04', 'G05', 'G06', 'G07', 'G09', 'G10'];   /* 外傳前半可去的地圖 */
  const say = (who, text) => ({ who, text }), nar = t => ({ who: '', text: t }), 蒼 = t => say('蒼真', t);
  const dyn = (o, f) => Object.defineProperty(o, 'text', { get: () => o._tx != null ? o._tx : f(), set: v => { o._tx = v; }, enumerable: true, configurable: true });   /* r3.753.0：外傳前兆分支用（台詞陣列不動，保留 _flag 掃描） */
  const 莉 = t => say('莉莉安', t), 阿 = t => say('阿斯蒙德', t), 奧 = t => say('奧斯林', t);
  const gdTrue = () => !!((F().endSeen_true || F().ending === 'true') && F().ng2_done);   /* r3.713.0：雪與道滿要等「雪的歸來」之後才在場 */
  const OPEN = G.GDOPEN = () => !!(F().gameClear || (G.HUB && G.HUB.done && G.HUB.done(7)));   /* r3.386.0：第七章結束就開放（原本要主線通關） */
  const flag = k => Object.assign(act(() => { F()[k] = 1; G.SAVE.markDirty(); }), { _flag: k });   /* r3.488.0：_flag＝測試跳章補旗標用 */
  const go = (to, at) => act(() => { SC.trans = { t: 0, to, at: at || null }; });

  /* ---------- 半身像：外傳人物名字 → a/bust/bust_gd_*.webp ---------- */
  const BN0 = { '莉莉安': 'gd_lilian', '阿斯蒙德': 'gd_asmund', '芙蕾雅': 'gd_freyja', '船長': 'gd_captain', '與力': 'gd_magistrate', '港口官員': 'gd_magistrate',  '奧丁': 'gd_odin', '兀兒德': 'gd_urd', '薇兒丹蒂': 'gd_verdandi', '詩蔻蒂': 'gd_skuld', '金髮少年': 'gd_asmund',
    '奧斯林': 'gd_oslin', '希格倫': 'gd_sigrun', '洛基': 'gd_loki', '黑影': 'gd_loki_shadow', '黑影的聲音': 'gd_loki_shadow', '赫爾': 'gd_hel', '赫拉斯瓦爾格': 'gd_hraes', '巨鷹': 'gd_hraes', '芬里爾': 'gd_fenrir', '蘇爾特': 'gd_surtr' };   /* r3.388.0：外傳半身像補齊 */
  const EXTRA = { gd_ferryman: '渡船夫', gd_soldier_cpt: '士兵隊長', gd_soldier: '士兵' };   /* 跟主線同名的人：台詞用「編號|名字」，只換半身像 */
  (function bn() { const D = G.DLG; if (!D || !D.BN) return setTimeout(bn, 50); Object.assign(D.BN, BN0); const ID = G.ID;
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
  (function hn() { const H = G.HUB; if (!H || !H.chName) return setTimeout(hn, 60); const c0 = H.chName; H.chName = c => c === 13 ? '外傳　來自遠方的神話' : c0(c); const o0 = H.open; H.open = c => c === 13 ? OPEN() : o0(c);
    /* 行旅繪圖：外傳＝第 13 組地圖（G08 大船只能搭船去，不列） */
    const ids0 = H.ids, f0 = H.firstOf, ch0 = H.chOf; H.ids = c => c === 13 ? GDM.slice() : ids0(c); H.firstOf = c => c === 13 ? 'G01' : f0(c); H.chOf = id => GDM.includes(id) ? 13 : ch0(id); H.maxCh = () => OPEN() ? 13 : 12; })();   /* 外傳＝第 13 組：第七章結束即開放 */

  const LIL = { u: 'n_gd_lilian', name: '莉莉安' };
  /* r3.796.0：任務演出（356）共用 */
  const QS = (o, done) => { if (!G.QSTAGE) return done(); G.QSTAGE.ritual(o, done); };
  /* 現場戲（356 scene） */
  const SCN = (q, done, run, o) => (G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done()), OBJ = n => 'a/p/objs/obj_' + n + '.webp', EL = (nm, x, y, o, l) => { try { G.YSK.ELFX.go(G.H, nm, x, y, o || {}, l || 40); } catch (e) {} };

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
      { t: 'talk', map: 'hub_city', at: 'center', dx: -120, u: 'n_t_human_guard', name: '巡檢孫六', pid: 'magoroku', text: '兩岸城：孫六在找你們', lines: L(say('magoroku', '蒼真大人！小雪大人！正好，我正要上山去神社找你們。'), say('小雪', '孫六？慢慢說。'),
        say('magoroku', '港口……港外來了一艘大船，從沒見過的樣子。之後整條海岸就冒出一堆怪物。'), say('magoroku', '不是妖怪。砍下去不流血，倒下去就化成黑霧。'), 蒼('港口現在呢？'),
        say('magoroku', '還在擋。可是再這樣下去，往外面的海路就斷了。整個沿岸都會完蛋。'), () => gdTrue() ? say('雪', '（望著海的方向）……那股氣很冷。不是妖，也不是神社認得的東西。') : say('小雪', '（望著海的方向）……那股氣很冷。不是妖，也不是神社認得的東西。'),
        () => gdTrue() ? say('道滿', '從海的另一頭來的。很遠、很老的東西。') : G.DOGHERE() ? say('白丸', '味道很陌生。我不喜歡。') : [],
        say('小雪', '蒼真，我們走吧。渡口就在城南，搭船到港口附近的村子，是最快的路。'),
        () => F().gameClear ? [] : [act(fumiOn), nar('（站在一旁的文也抓著一張紙，喘著氣走上前。他是一路從神社追下來的。）'), say('文也', '等、等一下！聽說你們要出海——'),
          say('文也', '（把紙塞進蒼真手裡）古約還沒抄完。我先記著。等你們回來，「星散十二」到底在說什麼，要一起想。'), act(fumiOff)],   /* r3.713.0：主線未完時出海，留一張紙；r3.768.0：文也本人走過來說（城裡就有文也，不再由孫六轉交） */
        蒼('嗯。一起去。'), flag('gd_open')) },
      { t: 'choice', map: 'hub_city', at: [1415, 822], u: 'n_gd_ferryman', name: '渡船夫', key: 'gd_ferry', text: '兩岸城渡口：搭渡船', lines: [say('gd_ferryman|渡船夫', '喲，要過河？今天你們是第一批。'), say('gd_ferryman|渡船夫', '對岸這幾天怪得很，連狗都不叫了。'),
        say('gd_ferryman|渡船夫', '漁村的人說，晚上看見海上有燈，一盞一盞往岸邊漂。……我是不信啦。')],
        opts: [{ label: '出發', v: 'go', lines: [say('gd_ferryman|渡船夫', '坐穩囉。'), go('G01')] }] },
      { t: 'cut', map: 'G01', lines: L(nar('（村子一片死寂。房子半毀，門板上有爪痕。）'), T({ solo: 0, shiro: '沒有人的味道。……只剩一個。在前面。' }), nar('（少女被三隻怪物逼到井邊。）')) },
      /* r3.796.0：少女被三隻怪逼在井邊——怪是衝著她去的，打倒三隻才算救下（356 ritual 守護＋一波清完） */
      { t: 'fn', map: 'G01', text: '救下井邊的少女', run: (q, done) => QS({ map: 'G01', at: 'center', npc: { u: 'n_gd_lilian', name: '少女', face: -1 }, guard: 1, wave: { foes: FO.village, n: 3, side: -1 }, hitDmg: 5, dist: 240, sigil: false, aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.4,
        title: '救下井邊的少女', sub: '三隻怪物逼著她', barLabel: '少女', failTitle: '來不及了', doneTitle: '救下來了', lines: { hit: '……！', near: '怪物撲向少女了！' } }, done) },
      { t: 'talk', map: 'G01', u: 'n_gd_lilian', name: '莉莉安', text: '和少女說話', lines: L(蒼('沒事了。受傷了嗎？'), 莉('……謝謝你們。我沒事。'), () => F().gdpre_lil ? [莉('……又是你們。上次我說自己找得到，結果還是迷路了。')] : [], 莉('我叫莉莉安。從很遠的地方來。'), 莉('我要去港口，找我哥哥。'),
        莉('他有一樣很重要的東西，要交給我。……一定要拿到。'), 蒼('港口現在很危險。'), 莉('我知道。所以更要去。'), nar('（莉莉安的小貓從她身後探出頭。）'), 莉('牠叫灰灰。不咬人的。'),
        moment({ shiro: '這孩子的味道……像下過雪的早上。乾淨得不像這裡的人。', kuzuha: '她身上的靈氣好乾淨……乾淨得不像人。', ibaraki: '小鬼，妳身上發光知道嗎？難怪怪物都追著妳。', hayate: '風在她身邊轉彎。……這不是普通的孩子。',
          shion: '她的眼睛，像天晴時的海。可是好像很久沒有笑了。', yorimitsu: '異國的孩子，獨自穿過戰場。這份膽量，大人也未必有。', enno: '前鬼、後鬼，你們躲什麼？……原來是怕她。有意思。', takemikazuchi: '（看著她頭頂）……她頭上有天。不是這片天。' }),
        莉('拜託你們，帶我去港口。我不會拖累你們。'), 蒼('一起走吧。'), nar('（莉莉安加入同行。往西是峽谷吊橋。）'), flag('gd_village')) },
      { t: 'cut', map: 'G02', escort: LIL, lines: [nar('（吊橋前，士兵們正護著村民後退。）'), say('gd_soldier_cpt|士兵隊長', '退後！村民先過橋！'), say('gd_soldier_cpt|士兵隊長', '你們是……神社的人？太好了，幫個忙！')] },
      /* r3.796.0：守住橋頭——村民一個一個從路障後面走上吊橋撤走（上方顯示過橋人數），怪物衝的是橋頭（356 ritual 守護＋撤離） */
      { t: 'fn', map: 'G02', escort: LIL, text: '守住吊橋', run: (q, done) => QS({ map: 'G02', p: [640, 600], caster: false, guard: 1, dur: 40, hitDmg: 5, foes: FO.bridge, maxN: 4, every: 380, elite: false, dist: 300, side: -1,   /* 怪只從左邊地上來（右邊是吊橋） */
        sigil: 'fx_ally_circle', sigilU: 'x2_boss', sigK: 0.8, sigA: 0.8, tint: '255,225,160', aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.5,
        evac: { units: ['n_t_human_townswoman', 'n_t_human_elder', 'n_t_human_carrier', 'n_t_human_townswoman'], name: '村民', from: [430, 640], to: [705, 575], every: 130 },
        title: '守住吊橋', sub: '村民還在過橋', barLabel: r => '橋頭　過橋 ' + (r.evN || 0) + ' 人', failTitle: '怪物衝上橋了', doneTitle: '村民都過橋了',
        lines: { hit: { who: 'shiro', text: '橋頭被撞了！' }, near: '怪物衝向橋頭了！' } }, done) },
      { t: 'cut', map: 'G02', escort: LIL, lines: L(say('gd_soldier_cpt|士兵隊長', '……這些怪，刀砍下去像砍到冰。'), say('gd_soldier_cpt|士兵隊長', '我們先把村民送去港口。你們跟在後面，小心點。'), nar('（士兵與村民過了橋。）'),
        T({ solo: '蒼真', shiro: '剛才那些東西，打起來不像妖怪。比較像……被誰做出來的。' }), 莉('（小聲）……是他的東西。'), 蒼('妳認得？'), 莉('……我們快過橋吧。'),
        nar('（一陣強風。對岸的崖邊，一隻灰白巨鷹緩緩升起。）'), say('巨鷹', '渺小的人啊……你們身上纏著不該有的魔力。'), say('巨鷹', '會礙事。這座橋，就到此為止。'),
        nar('（巨鷹一拍翅膀。吊橋斷裂，墜入峽谷。巨鷹飛走。）'), T({ shiro: '會說話的鳥。胸口有紫色的印。' }), 莉('赫拉斯瓦爾格……那是住在世界盡頭的風。牠不該在這裡。'), 蒼('妳知道牠？'), 莉('……故事裡聽過。'),
        T({ shiro: '左邊的崖上，有路往上。' }), 蒼('繞過去。'), flag('gd_bridge_broken')) },
      { t: 'goto', map: 'G03', text: '繞路登上峽谷山頂', lines: [nar('（山頂。強風。遠方是密林、海岸，海上有一艘大船的剪影。）'), 莉('（停下腳步，望向海）……'), 蒼('怎麼了？'), 莉('他的氣息……變弱了。'), 蒼('誰的？'), 莉('……我現在的哥哥。'),
        nar('（你想追問。風突然停了。赫拉斯瓦爾格從上方降下。）')] },
      bossStep('G03', 'gd_hraes', null, null),
      { t: 'cut', map: 'G03', lines: [蒼('術士？'), 莉('（握緊斗篷）……走吧。往密林，下去就是平原。'), flag('gd_summit')] }] });

  Q.add({ id: 'gd_m2', ch: 13, main: true, after: 'gd_m1', title: '靈氣與路障', desc: '帶著莉莉安穿過密林，到港口去。', reward: { exp: 420, gold: 300 },
    steps: [
      { t: 'cut', map: 'G04', escort: LIL, lines: L(nar('（莉莉安身邊忽然浮起金色光點。）'), 莉('……對不起。我、我控制不住。'), T({ shiro: '怪物聞過來了。四面八方。' })) },
      /* r3.796.0：怪物是被莉莉安身上的金色靈氣引來的——牠們衝著她去，她站在光裡，三波各帶一隻精英（356 ritual 守護＋一波清完） */
      { t: 'fn', map: 'G04', escort: LIL, at: [420, 640], text: '待在莉莉安旁邊，擋下怪物', run: (q, done) => SCN(q, done, S => { let far = 0, said = 0, big = 0; const H = G.H;
          S.every(() => { const r = G.QSTAGE.R; if (!r || r.fin) return; const k = G.HERO_H * SC.depth(r.p[1]), d = Math.hypot(H.x - r.p[0], (H.y - r.p[1]) * 1.4), away = d > k * 3; far = away ? far + 1 : Math.max(0, far - 3); big += ((away ? 1 : 0) - big) * 0.04; r.o.sigK = 0.7 + big * 1.1; r.o.sigA = 0.6 + big * 0.4;
            /* 離太遠：光變大，多引來一批 */
            if (far > 100) { far = -400; EL('holy_burst', r.p[0], r.p[1], {}, 50); S.mob([{ t: FO.forest[2], n: 2 }], L => { const z = G.QSTAGE.R; if (!z) return; for (const e of L) e._lure = 1; z.list = z.list.concat(L); z.wTot = (z.wTot || 0) + L.length; }, { dist: 380 }); if (!said) { said = 1; G.DLG.start([nar('（光亮了起來。林子裡，有東西轉過頭。）')]); } } });
          S.say([莉('你不要離我太遠。……你在旁邊，它就比較小。')], () => QS(Object.assign({ map: 'G04', p: [420, 640], npc: { u: 'n_gd_lilian', name: '莉莉安', face: 1 }, guard: 1, wave: { foes: FO.forest, n: 4 }, hitDmg: 4, dist: 320, fin: 'calm', cam: 1.4,
            title: '待在莉莉安旁邊', sub: '你在旁邊，光就比較小', barLabel: '莉莉安', failTitle: '莉莉安被怪物圍住了', doneTitle: '怪物散了', lines: { hit: '……對不起……', near: '怪物衝著金色的光過去了！' } }, GLOW), () => S.end())); }, { quiet: false }) },
      { t: 'cut', map: 'G04', escort: LIL, lines: [莉('每次心裡很亂，它就會跑出來。'), 蒼('在擔心哥哥？'), 莉('……嗯。')] },
      /* 灰灰嚇到躲進樹叢：陪她去找；找錯的草叢裡有東西 */
      { t: 'fn', map: 'G04', at: null, text: '陪莉莉安找灰灰', run: (q, done) => SCN(q, done, S => { const h = S.who('n_gd_lilian', '莉莉安', 620, 640, { pid: 'gd_lilian' }), P = [[420, 540, '樹叢'], [1000, 520, '樹洞'], [1300, 700, '草叢']], ok = 1 + (Math.random() * 2 | 0); let bad = 0; const B = P.map(([x, y]) => S.prop(OBJ('bush'), x, y, { wk: 0.9 }));
          const cat = S.pet('n_gd_lilian_cat', 660, 652, 0.36, { face: 1, act: 'walk' }); S.go(cat, P[ok][0], P[ok][1] - 4, () => S.drop(cat), 4.4);
          S.say([nar('（灰灰被聲音嚇到，鑽進樹叢裡不見了。）'), 莉('灰灰！……灰灰，不要丟下我。')], () => { S.follow(h, true); S.every(() => { if (S.t % 90 === 0 && B[ok] && !B[ok]._x) { B[ok].jit = 3; S.later(8, () => { B[ok].jit = 0; }); } });
            P.forEach(([x, y, nm], i) => S.pt('b' + i, x, y + 10, nm, () => { S.rm('b' + i); if (i !== ok) { bad++; B[i]._x = 1; S.drop(B[i]); return S.fight('草叢裡的東西', [{ t: FO.forest.slice(0, 2), n: 3 }], () => {}); }
              P.forEach((_, j) => S.rm('b' + j)); S.follow(h, false); S.walk(h, x - 62, y + 10, () => { S.face(h, 1); const c = S.pet('n_gd_lilian_cat', x + 6, y + 8, 0.36, { face: -1 }); S.say([nar('（樹洞裡，兩顆圓圓的眼睛亮著。）')], () => { c.act = 'walk'; S.go(c, x - 44, y + 12, () => { S.drop(c); S.say([莉('（把貓抱緊）……牠在發抖。跟我一樣。')], () => S.end()); }, 1.6); }); }, 2); }, { obj: null, free: 1 })); }); }) },
      { t: 'cut', map: 'G04', escort: LIL, lines: [莉('你們為什麼還願意帶著我？我一直在把怪物叫過來。'), 蒼('妳一個人走，牠們只會更多。'), 莉('……（小聲）跟他好像。')] },
      /* 這次她自己把光壓下來，你可以放心往前打 */
      { t: 'fn', map: 'G04', at: [1260, 630], text: '到前面去，擋下怪物', run: (q, done) => SCN(q, done, S => { const h = S.who('n_gd_lilian', '莉莉安', 1080, 640, { pid: 'gd_lilian', face: 1 }); let gl = 1; S.every(() => { const n = h.n; if (!n || S.t % 18) return; const k = G.HERO_H * SC.depth(n.y); S.fx('x2_core', 'fx_sigil_shrine', { x: n.x, y: n.y, size: k * 1.7 * gl, by: 'w', sy: 0.42, tpf: 5, loop: 1, layer: 'g', add: 1, a: 0.6 * gl, tint: '255,225,140' }); });
          S.say([莉('蒼真，你去前面。我自己可以。')], () => S.fight('狼皮狂戰士', [{ t: FO.forest, n: 4 }, { t: FO.forest, n: 4, elite: '狼皮狂戰士頭目', eliteT: 'gd_ulfhednar' }], () => { S.follow(h, true); let t = 0; const f = S.every(() => { t++; gl = Math.max(0.15, 0.6 + Math.sin(t * 0.3) * 0.3 - t / 140); if (t < 100) return; S.off(f); S.say([nar('（光閃了幾下，慢慢縮回她的手心裡。）')], () => S.end()); }); })); }) },
      { t: 'cut', map: 'G04', lines: [nar('（金色光點慢慢散去。往東是沿岸平原。）'), flag('gd_forest')] },
      { t: 'cut', map: 'G05', escort: LIL, lines: [nar('（路障前，港口的士兵正在苦撐。）'), say('gd_soldier|士兵', '增援？神社的？……謝天謝地！')] },
      /* r3.796.0：真的守路障——怪物衝的是路障本身，上方「路障」安危條與剩餘秒數（356 ritual 守護，無施法者） */
      { t: 'fn', map: 'G05', escort: LIL, text: '守住路障', run: (q, done) => QS({ map: 'G05', p: [971, 530], caster: false, guard: 1, dur: 45, hitDmg: 4, foes: FO.plain, maxN: 5, every: 400, elite: true, dist: 380,
        sigil: 'fx_ally_circle', sigilU: 'x2_boss', sigK: 0.9, sigA: 0.7, tint: '255,225,160', aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.6,
        title: '守住路障', sub: '港口的士兵快撐不住了', barLabel: '路障', failTitle: '路障被衝破了', doneTitle: '撐住了', lines: { hit: { who: 'shiro', text: '路障在晃！' }, near: '怪物衝向路障了！' } }, done) },
      { t: 'talk', map: 'G05', u: 'n_gd_soldier', name: '守路障的士兵', text: '和守路障的士兵說話', lines: [say('gd_soldier|士兵', '呼……多虧你們。'), say('gd_soldier|士兵', '港口還在，可是撐不了多久。番所的大人一直在等援手。'),
        say('gd_soldier|士兵', '港裡的武士派出去好幾批了，追那艘船的、守海岸的……一個都沒回來。'), say('gd_soldier|士兵', '往右走就是港口。去番所找與力大人吧。'), flag('gd_barricade')] }] });

  Q.add({ id: 'gd_m3', ch: 13, main: true, after: 'gd_m2', title: '港口與大船', desc: '找到能靠近那艘大船的方法。', reward: { exp: 450, gold: 320 },
    steps: [
      { t: 'talk', map: 'G06', at: 'center', dx: -260, u: 'n_gd_magistrate', name: '與力', text: '番所：和與力談', lines: [say('與力', '你們就是神社派來的？……抱歉，我已經三天沒睡了。'), say('與力', '那艘船停在外灣，不靠岸，也不交涉。每到夜裡，就有怪物從海上爬上來。'),
        say('與力', '牠們不搶米、不搶錢，只往有靈氣的地方去：祠堂、古井、老樹。'), say('與力', '船的事，去問船長吧。他在碼頭。整個港口，只有他靠近過那艘船。')] },
      { t: 'talk', map: 'G06', at: 'center', dx: 240, u: 'n_gd_captain', name: '船長', text: '碼頭：和船長談', lines: L(say('船長', '哈！又是來問那艘船的？坐。'), say('船長', '那艘船桅杆上掛的旗子，我跑了四十年海都沒見過。'), say('船長', '船身很高，像座城。甲板上有人影……不，不是人。'),
        say('船長', '怪物就是從那船上下來的。牠們在找什麼東西——各地有靈氣的地方，都被翻過一遍了。'), say('船長', '還有，船上那個頭頭……我遠遠看了一眼，渾身發冷。港裡派去的人，就是栽在他手上。'),
        T({ solo: '蒼真', shiro: '有辦法上那艘船嗎？' }), say('船長', '港裡的船，全被弄沉了。'), say('船長', '……不過。海岸另一頭的崖洞裡，藏著我以前捕魚用的小船。那地方隱密，應該沒被發現。'), say('船長', '能找回來，我就送你們過去。'),
        莉('（望著碼頭）……哥哥不在這裡。'), flag('gd_port')) },
      { t: 'cut', map: 'G05', escort: LIL, lines: [say('gd_soldier|士兵', '啊，你們要去海岸？等等——'), say('gd_soldier|士兵', '剛才我在高處看見，怪物抓著一個人往大船那邊去。'), say('gd_soldier|士兵', '金頭髮的年輕人。不是這附近的人。'),
        nar('（莉莉安臉色一白。）'), 莉('……金頭髮。'), 蒼('莉莉安？'), 莉('沒事。我們快去。'), flag('gd_brother_taken')] },
      { t: 'cut', map: 'G07', escort: LIL, lines: [莉('（停在沙灘上）……港口那邊，感覺不到他的氣息了。'), 莉('被抓走了嗎……那他身上的那個東西……'), 蒼('什麼東西？'), 莉('如果那個被搶走，就來不及了。'), nar('（崖洞前，怪物正要砸毀小船。）')] },
      /* r3.796.0：怪物正要砸小船——牠們衝的是船（船身安危條），四隻打完才算保住（356 ritual 守護＋一波清完，船用崖洞的小船圖） */
      { t: 'fn', map: 'G07', escort: LIL, text: '保住崖洞裡的小船', run: (q, done) => QS({ map: 'G07', p: [1313, 500], caster: false, guard: 1, wave: { foes: FO.coast, n: 4, side: -1 }, hitDmg: 5, dist: 320,
        sigil: false, aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.2, title: '保住小船', sub: '怪物要把船砸爛', barLabel: '小船', failTitle: '小船被砸爛了', doneTitle: '船還在',
        lines: { hit: { who: 'shiro', text: '船板被敲裂了！' }, near: '怪物在砸船了！' } }, done) },
      { t: 'cut', map: 'G07', lines: L(T({ shiro: '船還在。破了一點，還能浮。' }), nar('（把小船拖回港口。）')) },
      { t: 'choice', map: 'G06', at: 'center', dx: 240, u: 'n_gd_captain', name: '船長', key: 'gd_sail', text: '碼頭：請船長出航', lines: [say('船長', '找回來了？好樣的！'), say('船長', '要出發的話，現在就走。夜裡牠們最多。')],
        opts: [{ label: '現在出發', v: 'go', lines: [flag('gd_boat'), go('G08')] }] },
      { t: 'cut', map: 'G08', lines: [nar('（甲板上，一名金髮少年被怪物包圍，手持長劍苦戰。）'), 莉('哥哥！'), say('金髮少年', '……莉莉安？妳不該來！')] },
      /* r3.796.0：金髮少年被怪物圍在甲板中央——怪先衝他，你殺進去解圍（356 ritual 守護＋一波清完） */
      { t: 'fn', map: 'G08', text: '和金髮少年一起殺出重圍', run: (q, done) => QS({ map: 'G08', at: 'center', npc: { u: 'n_gd_asmund', name: '金髮少年', face: -1 , fight: { q: ['attack', 'attack2'], sk: 'attack2', fx: 'cross_cut', n: '英靈之劍', line: '「站到我背後！」' } }, guard: 1, wave: { foes: FO.ship, n: 5, elite: 1 }, hitDmg: 3, dist: 260,
        sigil: false, aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.3, title: '殺出重圍', sub: '金髮少年被包圍了', barLabel: '金髮少年', failTitle: '少年倒下了', doneTitle: '包圍解開了',
        lines: { hit: '……還撐得住！', near: '怪物圍住他了！' } }, done) },
      { t: 'cut', map: 'G08', lines: [dyn(阿(''), () => F().gdpre_asm3 ? '……是你們。地底那次，謝了。我叫阿斯蒙德。' : '……謝謝。我叫阿斯蒙德。你們照顧她了，對吧。'), dyn(阿(''), () => '（從皮袋取出一片發光的金色碎片）莉莉安，拿著。這是妳要找的。' + (F().gdpre_asm3 ? '……這是他們幫我找到的。' : '')), 阿('絕對不能被搶走。他就是為了這個——'),
        nar('（巨鷹從天而降，爪子掠過，奪走碎片。）'), 阿('！'), nar('（甲板另一頭，一名銀灰髮的男子緩步走出。巨鷹把碎片放進他手中。）'), 奧('失禮了。'), 奧('各位的靈氣……太吵了，會打擾到我。'),
        莉('奧斯林……！'), 奧('好久不見。妳現在的樣子，還真是……小。'), 蒼('把東西還來。'), 奧('別擔心。醒來時，一切都會結束。'),
        nar('（奧斯林舉起纏著繃帶的左手，向前一按。衝擊波掃過甲板。畫面轉白。）'), flag('gd_ship'), go('G06')] }] });

  /* ============================ 第二幕　追尋篇 ============================ */
  Q.add({ id: 'gd_m4', ch: 13, main: true, after: 'gd_m3', title: '被帶走的人', desc: '莉莉安一個人去找奧斯林了。', reward: { exp: 450, gold: 320 },
    steps: [
      { t: 'cut', map: 'G06', lines: L(nar('（港口旅店的房間。你醒了過來。）'), say('船長', '你們是被漁民從海上撈回來的。那艘船，天亮前就不見了。'), 阿('（站在窗邊）……莉莉安不見了。'), 蒼('被帶走了？'),
        阿('不。她是自己走的。'), 阿('她一定是去找他了。……太衝動了。'), 阿('你們休息吧。這是我們的事。'), nar('（阿斯蒙德離開。）'),
        moment({ shiro: '哥哥身上有很老的味道。比我還老。', kuzuha: '不管她是什麼……她才那麼小。我們不能不管。', ibaraki: '一個會發光，一個身上有神器的味道。說是普通人，我不信。', hayate: '那個叫奧斯林的，叫她的時候，像在叫一個認識很久的人。',
          shion: '「現在的哥哥」……她是這樣說的。那以前的呢？', yorimitsu: '哥哥看妹妹的眼神，不像兄長。像臣子看著主君。', enno: '前鬼說，那孩子身上的不是靈氣，是神氣。……後鬼說前鬼在亂講。我比較信前鬼。', takemikazuchi: '那不是人間的神。可是，是神。' }),
        蒼('不管他們是誰，莉莉安一個人去，太危險了。'), flag('gd_wake')) },
      { t: 'cut', map: 'G04', lines: [nar('（遠處傳來轟響。密林中段的空地上，莉莉安與奧斯林對峙。你們被霧擋著，怎麼也靠不過去。）'), 莉('你趁我們不在的時候，來搶鑰匙。'), 莉('只為了見她一面……把自己弄成這副樣子。'),
        奧('這副樣子？'), 奧('為了她，我捨得的東西還多著。名字、身體、做人的資格……妳想要的話，全拿去也行。'), 奧('這麼多年，我在人間找了一輩子，找怎麼打開你們的封印。'), 奧('結果，鑰匙自己轉生到人間來了。……真是諷刺。'),
        莉('你見到她，又能怎樣？她從來都沒有看過你。'), 奧('（停頓）……那就讓她看一次。'), 奧('妳現在贏不了我。'), 奧('……不，以前也贏不了。'),
        nar('（奧斯林一揮手，莉莉安倒下。他抱起她，消失在霧裡。你們趕到時，地上只剩一根鷹羽。）'), flag('gd_kidnap')] },
      { t: 'talk', map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', text: '回神社商量對策', lines: L(say('小雪', '從哪裡找起呢……'), say('文也', '船長說，牠們在搶各地有靈氣的地方。'), say('文也', '如果他要的是某種力量，就一定還會去搶。我們只要比他先到。'),
        () => gdTrue() ? say('雪', '靈脈的位置，神社有記錄。各地的頭目……守過的地方，靈脈最濃。') : say('小雪', '靈脈的位置，神社有記錄。各地的頭目……守過的地方，靈脈最濃。'),
        say('小雪', '我把它們標在地圖上。蒼真，我們一個一個去看看吧。'),
        () => gdTrue() ? [say('道滿', '（不看人）拿別人的命去換一個人……我做過一樣的事。那個術士，不會回頭的。'), say('雪', '（輕聲）……你也回頭了啊。')] : say('白丸', '那個術士的味道，跟以前的道摩有點像。'),
        nar('（六處靈脈標在地圖上。順序不拘。）'), flag('gd_leyline_start')) }] });

  /* 靈脈入侵 ×6：並行任務，順序自由 */
  const LEY = [
    ['W_R01_07', '紫色符文', () => any('每一隻身上都有同樣的印。同一個人做的。')()],
    ['W_R03_07', '抽乾的靈脈', () => say('小雪', '（蹲下摸了摸地面）靈脈被吸乾了……像在替什麼東西充力。')],
    ['W_R04_07', '往東的霧', () => any('倒下的怪化成霧，全都往東飄。')()],
    ['W_R06_07', '鷹羽', () => 蒼('（撿起鷹羽）……是她的。她還活著，被帶著經過這裡。')],
    ['W_R09_07', '渡鴉', () => [any('那隻烏鴉，從上一個地方就一直跟著我們。')(), nar('（渡鴉振翅飛走。）')]],
    ['W_R11_07', '白鈴花瓣', () => any('這花，附近沒有長。是從別的地方帶來的。')()]];
  /* 各地的老朋友一起打；打完給一條線索 */
  const spare9 = () => Q.choice('c9_spider') !== 'purge', FR = [
    { n: '鎌鼬長兄', at: [700, 660], o: { idle: 'kama1_idle_left3q', walk: 'kama1_run_left3q', atk: 'kama1_spin_left3q', dmg: 2.4, fx: e => { EL('spin_gust', e.x, e.y); } }, hi: () => [say('鎌鼬長兄', '風裡有鐵鏽味。不是這裡的鐵。')], bye: () => [say('鎌鼬長兄', '巢裡的孩子都沒事。……這個，是從牠們身上掉下來的。')] },
    { n: '九尾', at: [700, 600], o: { idle: 'kyubih_idle_right3q', walk: 'kyubih_walk_right3q', atk: 'kyubih_cast_right3q', rg: 1, dmg: 2.6, fx: e => { EL('silver_foxfire', e.x, e.y); } }, hi: () => [say('九尾', '有人把我家門口的地，喝乾了。')], bye: () => [say('九尾', '這塊地要三年才養得回來。……這筆帳，替我記著。')] },
    { n: '雷獸', at: [700, 640], o: { idle: 'raijuo_idle_right3q', walk: 'raijuo_run_right3q', atk: 'raijuo_claw_right3q', dmg: 2.6, fx: e => { EL('lightning_strike', e.x, e.y); } }, hi: () => [say('雷獸', '（低沉的雷聲）……吵。')], bye: () => [say('雷獸', '我追過那些霧。追到海邊，就往東去了。')] },
    { n: '須佐之男', at: [700, 620], o: { idle: 'susanoo_p1_idle', walk: 'susanoo_p1_walk', atk: 'susanoo_p1_slash1', dmg: 3, fx: e => { EL('cross_cut', e.x, e.y - G.HERO_H * SC.depth(e.y) * 0.45); } }, hi: () => [say('須佐之男', '踩在我的封印上面打架。膽子不小。')], bye: () => [say('須佐之男', '剛才有一隻鷹飛過去。爪子上，抓著一個人。')] },
    { n: '織娘・八絃', npc: 'n_yatsuo', at: [640, 690], hi: () => spare9() ? [say('yatsuo', '小心腳邊。小傢伙們都躲在這裡。')] : [say('yatsuo', '小心腳邊。……沒事。已經沒有什麼好踩的了。')], bye: () => [say('yatsuo', spare9() ? '牠們說，最高的那根樹枝上，有一隻鳥一直在看。' : '最高的那根樹枝上，有一隻鳥一直在看。')] },
    { n: '伊邪那美', at: [700, 620], o: { idle: 'izanami_idle_right3q', walk: 'izanami_glide_right3q', atk: 'izanami_wisps_right3q', rg: 1, dmg: 2.6, fx: e => { EL('ghost_flame', e.x, e.y); } }, hi: () => [say('伊邪那美', '這些不是我的客人。死過兩次的東西，我不收。')], bye: () => [say('伊邪那美', '這裡從來不開花。這片花瓣，不是我的。')] }];
  const leyFight = i => (q, done) => SCN(q, done, S => { const f = FR[i], [fx, fy] = f.at; let h = null; const H = G.H; if (H.x > fx - 60 && H.x < fx + 60) H.x = Math.max(80, fx - 130);
      if (f.npc) { h = S.who(f.npc, f.n, fx, fy, { pid: 'yatsuo', face: 1 }); let cd = 60; const K = spare9() ? [0, 1, 2, 3, 4].map(j => S.pet('kogumo', fx - 70 + j * 34, fy + 14 + (j % 2) * 12, 0.34, { ph: j * 170 })) : [];
        S.every(() => { if (--cd > 0) return; const e = G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !e.ally && !(e.delay > 0) && Math.hypot(e.x - fx, e.y - fy) < 460).sort((a, b) => Math.abs(a.x - fx) - Math.abs(b.x - fx))[0]; if (!e) return; cd = 80; S.face(h, e.x < fx ? -1 : 1); const k = G.HERO_H * SC.depth(e.y); S.fx('b_tsuchigumo', 'tsuchigumo_web', { x: e.x, y: e.y - k * 0.3, size: k * 1.3, by: 'w', tpf: 4, a: 0.95 }); e.stun = Math.max(e.stun || 0, 50); G.damageOni(e, 2, true, false, { party: { face: 1 } }); K.forEach(n => { n.hop = 1; }); }); }
      else h = S.friend(f.n, fx, fy, f.o);
      S.later(20, () => S.say(f.hi(), () => S.fight('圍住靈脈的怪物', [{ t: FO.ley, n: 5 }], () => S.later(16, () => S.say(f.bye(), () => S.end()))))); });
  LEY.forEach(([map, clue, line], i) => Q.add({ id: 'gd_ley' + (i + 1), ch: 13, main: true, after: 'gd_m4', title: '靈脈入侵・' + clue, desc: '西方的怪物圍住了這裡的靈脈。', reward: { exp: 300, gold: 200 },
    steps: [{ t: 'cut', map, lines: [nar('（靈脈點旁，一群西方的怪物正圍成一圈。）')] },
      { t: 'fn', map, text: '驅散圍住靈脈的怪物', run: leyFight(i) },
      { t: 'look', map, label: '靈脈點', text: '調查靈脈點', lines: L(line, act(() => { const n = LEY.filter((_, j) => Q.isDone('gd_ley' + (j + 1))).length + 1; if (n >= 6) { F().gd_leyline_done = 1; G.SAVE.markDirty(); } G.UI.toast('靈脈線索 ' + Math.min(6, n) + '／6'); })) }] }));

  Q.add({ id: 'gd_m5', ch: 13, main: true, after: ['gd_ley1', 'gd_ley2', 'gd_ley3', 'gd_ley4', 'gd_ley5', 'gd_ley6'], title: '妖氣匯聚之處', desc: '線索拼不起來的時候，阿斯蒙德回來了。', reward: { exp: 500, gold: 360 },
    steps: [
      { t: 'talk', map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', text: '回神社整理線索',
        /* 六條線索都畫在圖上，指出牠們要去哪裡 */
        play: (q, nx) => { const xw = gdTrue() ? '雪' : '小雪'; let v = 0; const ask = first => G.DLG.start((first ? [say(xw, '六個地方，我都畫上去了。……蒼真，你看得出來嗎？')] : []).concat([{ choice: [
              { label: '港口', then: [say(xw, '可是霧是往東飄的。港口不在那邊。')] }, { label: '神社後山', then: [say('白丸', '後山有什麼味道，我會不知道？')] },
              { label: '妖怪村的訓練場', then: [say(xw, '東邊，妖氣又最重的地方……'), nar('（石階上，傳來腳步聲。）'), { do: () => { v = 1; } }] }] }]), () => { if (!v) return G.STORY.later(6, () => ask(0)); const l = q.steps[0].lines; G.DLG.start(typeof l === 'function' ? l() : l, nx); }); ask(1); }, lines: L(nar('（阿斯蒙德走上石階。）'), 阿('……你們也找到了。'),
        阿('我一路追，才追到那裡。'), 蒼('你一個人追了這麼久？'), 阿('上次的事，謝謝你們照顧她。'), 阿('這次，讓我帶路。'),
        () => gdTrue() ? say('雪', '（看著他）……你在想著一個人。很久了。') : say('小雪', '（看著他）……你在想著一個人。很久了。'), 阿('（一愣）……嗯。很久了。'), flag('gd_brother_back')) },
      { t: 'choice', map: 'D_TRAIN', dx: -160, u: 'n_gd_asmund', name: '阿斯蒙德', key: 'gd_rift', text: '妖怪村訓練場：跟阿斯蒙德會合', lines: L(say('天狗長者', '喔？這次是來挑戰不明妖氣的？'), 阿('……妖氣最重的地方，就是這裡。'),
        moment({ shiro: '……這裡，是妖怪住的地方。', kuzuha: '等一下，這不是我們常來練功的地方嗎？', ibaraki: '妖怪村妖氣重？你繞了一大圈就發現這個？', hayate: '妖怪住的地方，妖氣當然多啊！', shion: '好像……也不能怪他。',
          yorimitsu: '嗯。燈下黑。', enno: '前鬼笑到翻過去了。', takemikazuchi: '……（沉默地看向天空）' }),
        阿('不只是妖氣。這裡的妖氣會聚到一個點上。'), say('天狗長者', '喔，你說那個。訓練場正中間，妖氣多到滿出來的時候，會開一道縫。'), say('天狗長者', '老夫從來不讓人靠近。沒人知道縫的那頭是哪裡。'), 阿('我知道。')),
        opts: [{ label: '走進去', v: 'go', lines: [nar('借妖氣匯聚之力……去往最思念的人身旁。'), flag('gd_meadow_enter'), go('G09')] }] }] });

  /* ============================ 第三幕　神界篇（前半） ============================ */
  Q.add({ id: 'gd_m6', ch: 13, main: true, after: 'gd_m5', title: '白鈴花田', desc: '花原深處，有人擋在傳送陣前。', reward: { exp: 550, gold: 400 },
    steps: [
      { t: 'goto', map: 'G09', text: '往花原深處走', lines: L(nar('（黃昏的花原，白色小花一望無際。）'), 阿('……好懷念。'), T({ shiro: '懷念什麼？' }), 阿('我和她，就是在這裡開始的。'), 蒼('她？'), 阿('被封印的那個人。'),
        nar('（花原深處，一名銀髮的女武神持槍而立，胸口烙著紫色符文。）'), { who: '希格倫', pid: 'gd_sigrun_mark', text: '……不准、通過。' }, { who: '希格倫', pid: 'gd_sigrun_mark', text: '這裡的花……不能再被踩碎。' }, 阿('希格倫……！連妳也被他……')) },
      bossStep('G09', 'gd_sigrun', null, null),
      { t: 'cut', map: 'G09', lines: [say('希格倫', '……我做了什麼。'), say('希格倫', '（看見阿斯蒙德）你是……她選的那個人。'), nar('（希格倫化成光羽升空。傳送陣亮起。）'), flag('gd_meadow')] },
      { t: 'choice', map: 'G09', u: 'n_gd_asmund', name: '阿斯蒙德', key: 'gd_story_asmund', text: '傳送陣前：和阿斯蒙德說話', lines: [阿('傳送陣通往神界的水晶殿。莉莉安一定在那裡。')],
        opts: [{ label: '聽他說往事', v: 'ask', lines: [蒼('你剛剛說，你們在這裡開始。'), 阿('我曾經死在一場戰爭裡。是她把我帶走的。'), 阿('她是女武神，替英靈殿挑選戰死的人。……也是命運女神，看得見每個人的結局。'),
            阿('英靈殿的戰士，最後都會死在諸神黃昏。她看見了我的那一天。'), 阿('她想把我的線，從那一天剪開。'), 阿('命運女神，不能改寫命運。那是最大的禁忌。'), 阿('是有人在她耳邊說：「妳是未來，妳當然可以改。」'),
            蒼('誰？'), 阿('……一個很會笑的人。'), 阿('她被封進水晶裡，睡著。我什麼都做不了。'), 阿('之後的事，莉莉安會告訴你們。那是她的故事。'), flag('gd_story_asmund')] },
          { label: '先去水晶殿', v: 'go', lines: [阿('……嗯。走吧。')] }] }] });

  Q.add({ id: 'gd_m7', ch: 13, main: true, after: 'gd_m6', title: '水晶殿', desc: '奧斯林站在水晶前。', reward: { exp: 650, gold: 480 },
    steps: [
      { t: 'goto', map: 'G10', text: '穿過傳送陣，前往水晶殿', lines: [nar('（白色的殿堂。莉莉安倒在地上。右側是一座巨大的水晶，裡面沉睡著一名黑髮、眼蒙薄紗的女子。）'), nar('（奧斯林站在水晶前，背對眾人。）'),
        阿('……詩蔻蒂。'), 奧('你們還真能追。'), 奧('看看她。睡著的樣子，跟那天一模一樣。'), 奧('我只是不小心，在研究一片碎片的時候，被拉到這裡的邊緣。就那麼一眼。'), 奧('之後的人生，就只剩這一眼了。'),
        阿('她不是你的。'), 奧('也不是你的。她是命運的。……所以我要把命運打碎。'), 奧('為了這一刻，我捨棄了名字、身體，還有人的樣子。你們拿什麼來擋？')] },
      bossStep('G10', 'gd_oslin', null, null),
      { t: 'cut', map: 'G10', lines: [nar('（奧斯林倒下，碎片從他身上滑落。）'), 奧('……原來。'), 奧('她從來沒有看過我一眼。'), nar('（奧斯林化成紫色的霧，散去。）'), flag('gd_crystal'),
        nar('（莉莉安醒來。碎片飛到她手中，和其他碎片合在一起，變成一條金色的項鍊。）'), 莉('……布里希嘉曼。終於……'), 蒼('莉莉安，妳到底是……'), 莉('先聽我說，好嗎？說完，你們想怎麼看我都可以。'),
        莉('水晶裡的人，叫詩蔻蒂。她是我的朋友。'), 莉('她犯了禁忌，被神界的主人封印了。我想用這條項鍊叫醒她，可是項鍊被偷走、摔碎，碎片掉進了人間。'),
        莉('沒有項鍊，我就回不了人間。所以我放棄了神的身體，轉生成一個人類的孩子，到人間來撿碎片。'), 莉('阿斯蒙德跟著我來了。他說，等她醒來的時候，他要在旁邊。'),
        阿('她受的罰，也夠久了吧。'), 阿('項鍊也修好了。為什麼……還不能放她出來？'), 莉('（看著水晶，很久）'), 莉('……奧丁不會答應的。她醒來，就會發生不好的事。'), 莉('可是……'),
        莉('可是，有人已經在動了。那個讓她犯禁忌的人，讓項鍊碎掉的人，現在也在動。'), 莉('也許，現在正是需要她的時候。'), nar('（莉莉安轉向阿斯蒙德。）'),
        莉('當你的妹妹這麼多年，我很開心。'), 莉('好久沒有……像人一樣，為一個人擔心了。'), nar('（她戴上項鍊。金光包圍她，身形長大——成為女神芙蕾雅。）'),
        say('芙蕾雅', '詩蔻蒂。醒來吧。'), nar('（水晶碎裂。詩蔻蒂睜開眼——眼上的薄紗後，透出淡金色的光。）'), say('詩蔻蒂', '……阿斯蒙德。'), 阿('我在。'), flag('gd_unseal')] }] });

  /* ---------- 往返點：外傳地圖放「回去」的點；開過的路在出發地留「再去」的點（劇情選項只有出發，之後隨時能來回） ---------- */
  const BACK = { G01: [[1560, 545], '渡船・回兩岸城', 'hub_city'], G06: [[260, 670], '船長・回兩岸城', 'hub_city'],     hub_city: [[1415, 822], '渡船・往河岸荒村', 'G01', () => F().gd_village && !Q.isDone('gd_m7')], D_TRAIN: [null, '妖氣之縫・往白鈴花田', 'G09', () => F().gd_meadow_enter] };
  setInterval(() => { try { const H = G.HUB, b = BACK[SC.id]; if (!H || !H.marks || !b || SC.trans) return; const ok = !b[3] || b[3](); const has = H.marks.some(m => m.id === 'gdback');
      if (!ok) { if (has) H.marks = H.marks.filter(m => m.id !== 'gdback'); return; } if (has) return;
      const c0 = b[0] || (SC.def.nodes && SC.def.nodes.center) || SC.def.start, p = (SC.snap && SC.snap(c0[0], c0[1], 'walk', 200)) || c0;
      H.marks.push({ id: 'gdback', x: p[0], y: p[1], label: b[1], kind: 'look', main: false, run: () => G.DLG.start([nar('（要回去嗎？）'), { choice: [{ label: '回去', then: [go(b[2])] }, { label: '留下', then: [] }] }]) }); } catch (x) {} }, 1000);
  /* r3.713.0：主線還沒打完就出海的人，第一次回到神社時，用那張紙把主線接回來 */
  { const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); const f = F();
    /* r3.768.0：外傳開頭——主線還沒打完時，文也跟孫六站在一起（從神社追下來送紙條）；先站好，對話開始時人已經在場 */
    if (id === 'hub_city' && Q.active('gd_m1') && (Q.state('gd_m1') || {}).s === 0 && !f.gameClear && G.AMB) G.STORY.later(20, () => { if (SC.id !== 'hub_city' || G.AMB.list.some(n => n.gdFumi)) return;
      const c = (SC.def.nodes || {}).center || [812, 618], p = (SC.snap && SC.snap(c[0] - 72, c[1] + 30, 'walk', 120)) || [c[0] - 72, c[1] + 30];   /* 孫六（中央往左 120）的右前方，對話時不會被兩邊的半身像擋住 */
      G.AMB.add('n_fumiya', p[0], p[1], { name: '文也', hold: true, px: p[0], py: p[1] }).then(n => { if (n) { n.gdFumi = 1; n.face = 1; } }); });
      if (id === 'hub_shrine' && f.gd_open && !f.gameClear && !f.gd_paperBack && Q.isDone('gd_m1')) { f.gd_paperBack = 1; G.SAVE.markDirty();
        G.STORY.later(80, () => { if (!G.DLG.active()) G.DLG.start([nar('（古約旁邊，文也壓的那張紙還在。上面只寫了一行：「星散十二——還缺哪幾顆？」）'), say('小雪', '海的那一頭很遠。……可是這裡的事，還沒完。'), 蒼('嗯。先把這邊的玉守住。')]); }); }
      return r; }; }
  /* ---------- r3.753.0　外傳前兆：莉莉安、阿斯蒙德（第五～七章，章節一般地圖；外傳開放後不再出現）。引擎＝343 的 G.MEV ---------- */
  (function reg() { const M = G.MEV; if (!M || !G.HUB) return setTimeout(reg, 120);
    const hd = c => !!(G.HUB.done && G.HUB.done(c)), dn = k => { F()[k] = 1; G.SAVE.markDirty(); };
    const 莉0 = t => say('gd_lilian|異國少女', t), 阿0 = t => say('gd_asmund|異國劍士', t);
    M.add({ id: 'gdpre_lil', u: 'n_gd_lilian', name: '異國少女', dx: 280, r: 250,
      when: () => hd(4) && !OPEN() && !F().gdpre_lil, on: id => id === 'W_R05_03' || id === 'W_R06_02' || id === 'W_R07_03',
      auto: e => G.DLG.start([nar('（異國打扮的少女抱著一隻灰貓，邊走邊小聲唸。）'), 莉0('這邊也沒有……哥哥說在港口等，港口到底往哪走啊。'), 莉0('（看到你）啊。不好意思，我在找人。'), 莉0('……我自己找得到，謝謝。'), nar('（她鞠了個躬，小跑步走了。）')],
        () => { dn('gdpre_lil'); M.bye(e._n, 1); e._n = null; }) });
    const ASM = [
      { meet: 'W_R05_06', ex: 'E05_2', need: () => hd(4),
        talk: [nar('（異國劍士蹲在路邊看地圖，眉頭皺得很緊。）'), 阿0('……你們是本地人？峽谷裡面，是不是有一塊會發光的地？'), 阿0('我在找一樣東西。一個人進去，有點吃力。')],
        go: [阿0('前面就是那塊地。……小心，牠們也聞得到。')], waves: [5, 5, 6], elite: null,
        end: [nar('（發光的地面上，什麼也沒有，只有一圈被翻過的土。）'), 阿0('……被搶先了一步。不，這是假的光。'), 阿0('謝了。我在找一樣東西，給我妹妹的。')] },
      { meet: 'W_R06_06', ex: 'E06_2', need: () => hd(5) && !!F().gdpre_asm1,
        talk: [阿0('又見面了。線索指到這一帶的石佛山坡。'), 阿0('上次的事，我欠你們一次。這次也拜託了。')],
        go: [阿0('石佛的影子……在動。來了。')], waves: [5, 6, 5], elite: ['守石的大入道', 'mikoshi_nyudo', '石佛山坡的看守'],
        end: [阿0('又不是這裡。……可是我知道最後一片在哪了。在地底下，有水的地方。'), 阿0('我妹跳舞會踩我的腳。我說十七次，她說十六次。'), 阿0('……找到之後，再讓她踩一次也行。')] },
      { meet: 'W_R07_01', ex: 'E07_1', need: () => hd(6) && !!F().gdpre_asm2,
        talk: [阿0('最後一趟了。地底湖。'), 阿0('這次找到了，我就去港口找我妹。')],
        go: [阿0('水底有光……這次是真的。可是有東西守著。')], waves: [6, 6, 6], elite: ['吞光的大蛟', 'mizuchi', '把碎片的光吞進肚子裡'],
        end: [nar('（水底有一點微光。他伸手撈起來，是一片碎片。）'), 阿0('終於。……她會很高興。'), 阿0('我要去港口跟妹妹會合。走了。'), nar('（他往海的方向走了。）')] }];
    ASM.forEach((a, i) => { const k = i + 1, fk = 'gdpre_asm' + k;
      M.add({ id: fk + 'm', u: 'n_gd_asmund', name: '異國劍士', dx: 300,
        when: () => a.need() && !OPEN() && !F()[fk], on: id => id === a.meet,
        talk: e => G.DLG.start(a.talk.concat([{ choice: [{ label: '一起去', then: [act(() => { F().gdgo = k; G.SAVE.markDirty(); SC.trans = { t: 0, to: a.ex, at: null }; })] },
          { label: '下次吧', then: [阿0('……也是。我會在這附近。')] }] }])) });
      M.add({ id: fk + 'x', u: 'n_gd_asmund', name: '異國劍士', dx: 160, r: 420,
        when: () => F().gdgo === k && !OPEN() && !F()[fk], on: id => id === a.ex,
        auto: e => G.DLG.start(a.go, () => { const T = (SC.def.foes || []).filter(t => !G.ENEMY_IDX || G.ENEMY_IDX[t]); const ft = T.length ? T : ['akaoni'];
          const W = a.waves.map((n, j) => ({ t: ft, n })); if (a.elite) Object.assign(W[W.length - 1], { elite: a.elite[0], eliteT: a.elite[1], eliteSub: a.elite[2], eliteK: 4 + k });
          M.fight('幫異國劍士找東西', W, () => G.DLG.start(a.end, () => { F().gdgo = 0; dn(fk); M.bye(e._n, 1); e._n = null; })); }) }); });
  })();

})();
