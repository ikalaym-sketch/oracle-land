/* ==========================================================================
 * 檔案    : js/291_port_story.js
 * 版本    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.713.0  (2026-12-12)　報告收尾：開場先提失蹤、田埂、狐嫁停頓、筆跡伏筆、立約殿與尾聲精簡、城戰喘息、心結兩套門檻、外傳接回主線、守島碑、旅途日誌、雪與道滿等重逢後才在場
 * 說明    : 劇本＝2026-12-06_0215_PORT_STORY_v2。
 *           ・與力的對話多選項：最近的困擾（入侵，每天各一次）／帳簿的事（支線 1）／宴會的事（支線 6）／回憶那場宴會。
 *           ・船長的對話多選項：那艘外國船……（支線 5 兩位船長）。
 *           ・老漁夫（支線 3）、釣魚的居民（支線 4）＝頭上「！」接任務。
 *           ・E02 馬可：擲骰子（三局兩勝，贏＝夜巡之酒，每天最多 3 次；第三次輸＝表姊的往事一次）。
 *           ・神社小雪（對馬篇結束後）：對馬祭拜（小茂田海灘 → 樋詰城 → 守島之碑）。
 *           ・宴會本場：港口夜色＋人物站在旅店前（自己畫，舞台系統不另外生）。結束後可找與力重看。
 * 旗標    : port_ledger、port_lantern、port_cat、port_race、port_feast、ts_pray、port_raid_day、plain_raid_day、vp_dice_day／vp_dice_cnt／vp_dice_lose／vp_dice_marco
 * 依賴    : 53_quest、267_gdnpc（MERGE 與力／船長選單）、270_gdscene（常駐船長／與力）、281_mapally（守軍）、256_items（give／add）、275_gd_fix（STAGEHERE）
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST; if (!Q || !Q.add) return;
  const SC = G.SC, A = G.ANIM, ctx = G.ctx, F = () => G.SAVE.data.flags, HH = () => G.HERO_H, TK = 1000 / 60, act = Q.act;
  const say = (who, text) => ({ who, text }), nar = t => say('', t), 蒼 = t => say('蒼真', t), 雪 = t => say('小雪', t);
  const 與 = t => say('與力', t), 伊 = t => say('伊莎貝拉', t), 埃 = t => say('埃里克', t), 馬 = t => say('馬可', t), 亞 = t => say('亞瑟', t), 塞 = t => say('塞拉', t);
  const 阿 = t => say('阿斯蒙德', t), 詩 = t => say('詩蔻蒂', t), 船 = t => say('船長', t), 娘 = t => say('旅店老闆娘', t), 漁 = t => say('老漁夫', t), 民 = t => say('釣魚的居民', t);
  const 助 = t => say('ts_sukekuni|亡魂', t), 景 = t => say('ts_kagetaka|亡魂', t);
  const flag = k => Object.assign(act(() => { F()[k] = 1; G.SAVE.markDirty(); }), { _flag: k });
  const gdTrue = () => !!((F().endSeen_true || F().ending === 'true') && F().ng2_done);   /* r3.713.0：雪與道滿要等「雪的歸來」之後才在場 */
  const tru = (...a) => () => gdTrue() ? a : [];
  const PN = { shiro: '白丸', kuzuha: '葛葉', ibaraki: '茨木', hayate: '颯', shion: '汐音', yorimitsu: '源賴光', enno: '役小角', takemikazuchi: '建御雷' };
  const team = () => ((G.PARTY && G.PARTY.list) || []).map(P => P.id).filter(id => PN[id]);
  const moment = d => () => { const L = team().filter(i => d[i]); return (L.length ? L : G.DOGHERE() ? ['shiro'] : []).map(i => say(PN[i], d[i])); };
  const Lx = (...a) => () => a.flatMap(x => typeof x === 'function' ? [].concat(x()) : [x]);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const st = id => { try { return (G.SAVE.data.qs || {})[id]; } catch (e) { return null; } };
  const begun = id => !!(Q.isDone(id) || Q.active(id) || st(id));
  const today = () => new Date().toDateString();
  const allEnd = () => { const f = F(); return !!(f.gd_end && f.ts_end && f.vp_end && f.ol_end); };

  /* ============================ 宴會本場（場景） ============================ */
  const FE = { on: false };
  const CAST = [['n_gd_magistrate', '與力', 545, 676, 1], ['n_t_human_townswoman', '旅店老闆娘', 490, 694, 1], ['n_gd_captain', '船長', 765, 670, -1], ['n_ep_isabella', '伊莎貝拉', 820, 682, -1],
    ['n_ep_erik', '埃里克', 880, 694, -1], ['n_ep_marco', '馬可', 800, 714, -1], ['n_ep_hunter_f', '塞拉', 640, 670, 1], ['n_gd_asmund_ein', '阿斯蒙德', 940, 704, -1], ['b_gd_norns', '詩蔻蒂', 595, 704, 1, 'sku_idle'],
    ['n_ep_hunter_m', '亞瑟', 1160, 704, 1]];
  const NAMES = CAST.map(c => c[1]);
  const LAMP = [[470, 560], [620, 560], [780, 560], [940, 580], [1100, 610], [1260, 640], [560, 520], [880, 520]];
  const CP = {}; const posOf = c => CP[c[1]] || (CP[c[1]] = (SC.snap && SC.snap(c[2], c[3], 'walk', 120)) || [c[2], c[3]]);
  function drawCast(c) { const u = A.get(c[0]); if (!u) { if (c[0] === 'b_gd_norns' && G.BOSS && G.BOSS.load) Promise.resolve(G.BOSS.load('gd_norns')).catch(() => {}); else Promise.resolve(A.load(c[0])).catch(() => {}); return; }
    const cl = (c[5] && u.act[c[5]]) || u.act.idle || u.act[Object.keys(u.act)[0]]; if (!cl) return; const q = posOf(c), s = SC.depth(q[1]), fr = A.frameAt(cl, G.t * TK + q[0] * 7) || cl.f[0];
    let sc = HH() * s / (u.refH || 130); if (c[5]) sc = HH() * 1.08 * s / (cl.cell ? cl.cell[1] * (cl.k || 1) : fr[3]); else if (c[0] === 'n_gd_asmund_ein') sc *= 1.1;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(q[0], q[1], HH() * 0.22 * s, HH() * 0.07 * s, 0, 0, 6.283); ctx.fill(); ctx.restore();
    A.draw(u, fr, q[0], q[1], sc, c[4] < 0, 1); }
  (function hk() { const O = G.OCC; if (!O || !O.add) return setTimeout(hk, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); if (FE.on && SC.id === 'G06') for (const c of CAST) L.push({ y: posOf(c)[1], oc: { fn: () => drawCast(c) } });
      if (SC.id === 'G05' && catOn()) { const m = (Q.marks || []).find(k => !k.dead && /^port_cat:look/.test(k.id)); if (m) L.push({ y: m.y, oc: { fn: () => drawCat(m) } }); } }; })();
  (function hs() { if (!G.STAGEHERE) return setTimeout(hs, 200); const s0 = G.STAGEHERE; G.STAGEHERE = () => { const L = s0(); if (FE.on && SC.id === 'G06') L.push(...NAMES); return L; }; })();
  /* 夜色：宴會、港口入侵、老漁夫的海燈 */
  const night = () => (FE.on && SC.id === 'G06') || (R && R.map === 'G06' && SC.id === 'G06') || (SC.id === 'G07' && lanternNight());
  (function hd() { if (!G.drawFx) return setTimeout(hd, 60); const d0 = G.drawFx; G.drawFx = function () { const r = d0.apply(this, arguments); try { if (night()) drawNight(); } catch (x) {} return r; }; })();
  function drawNight() { const d = SC.def; ctx.save(); ctx.fillStyle = 'rgba(12,18,48,.48)'; ctx.fillRect(-200, -200, d.w + 400, d.h + 400); ctx.globalCompositeOperation = 'lighter';
    const pts = SC.id === 'G06' && (FE.on || R) ? LAMP : SC.id === 'G07' ? [[700, 600], [820, 640], [940, 620], [1060, 650]] : [];
    for (const [x, y] of pts) { const f = 0.85 + Math.sin(G.t / 9 + x) * 0.08, rr = 90 * SC.depth(y), g = ctx.createRadialGradient(x, y - 40, 2, x, y - 40, rr);
      g.addColorStop(0, 'rgba(255,190,110,' + (0.42 * f) + ')'); g.addColorStop(1, 'rgba(255,150,60,0)'); ctx.fillStyle = g; ctx.fillRect(x - rr, y - 40 - rr, rr * 2, rr * 2);
      ctx.fillStyle = 'rgba(255,170,80,' + (0.9 * f) + ')'; ctx.beginPath(); ctx.ellipse(x, y - 40, 4 * SC.depth(y), 6 * SC.depth(y), 0, 0, 6.283); ctx.fill(); }
    ctx.restore(); }
  const feastOn = () => FE.on && SC.id === 'G06';
  /* 宴會中：常駐船長／與力不畫 → 他們身上的選項（港口的近況、出航…）不要掉到地上 */
  setInterval(() => { try { const HB = G.HUB; if (!HB || !HB.marks || SC.id !== 'G06') return; const N = G.GDNPC && G.GDNPC.MERGE && G.GDNPC.MERGE.G06; if (!N) return;
      const ids = N.flatMap(c => c.ids); for (const m of HB.marks) if (ids.includes(m.id)) { if (FE.on && m.x > -999) { m._fx = m.x; m.x = -9999; } else if (!FE.on && m._fx) { m.x = m._fx; m._fx = 0; } } } catch (x) {} }, 200);
  function feast(done) { if (SC.id !== 'G06') { done && done(); return; } for (const k in CP) delete CP[k];
    const H = G.H, p = (SC.snap && SC.snap(705, 694, 'walk', 160)) || [705, 694]; H.x = p[0]; H.y = p[1]; H.face = 1; if (SC.cam) { SC.cam.x = H.x; SC.cam.y = H.y; }
    FE.on = true; G.DLG.start(FEAST(), () => { FE.on = false; done && done(); }); }

  /* ---------- 宴會台詞 ---------- */
  const INV1 = Lx(與('……來得正好。坐。'), 與('這半年，港口來了很多不是這片天下的人。北方的戰士、海那邊的船長、會說話的狼……'), 與('我管港口這麼多年，頭一次覺得，帳簿上記不下的東西，比記得下的多。'),
    雪('與力大人，您是在說謝謝嗎？'), 與('（咳一聲）……是在說，我想辦一場宴會。'), 與('請那些幫過港口的人來，吃一頓、喝一杯。旅店的老闆娘說她來做菜。'), 與('客人，你去請。你認識的人比我多。'), 蒼('要請誰？'),
    與('伊莎貝拉船長和她的兩個水手，就在碼頭。海那邊的獵人，聽說在聖露西亞港。還有北方那兩位……你應該知道在哪裡。'), 雪('宴會！……蒼真，我可以幫忙擺桌子嗎？'), 與('（看了小雪一眼）……可以。'),
    moment({ shiro: '有肉嗎？', shion: '宴會……要唱歌嗎？我可以唱。', kuzuha: '宴會的話，要準備狐火燈籠才對嘛！', hayate: '……人多的地方。我在屋頂上吃就好。', ibaraki: '酒有多少？我先說，我喝很多。',
      yorimitsu: '與力大人，此等美意，賴光代武人們謝過。', enno: '前鬼說要負責搬酒桶。後鬼說要負責試吃。', takemikazuchi: '人間的宴會。……我很久沒坐在人群裡了。' }), 與('去吧。日子定在下一個滿月。'));
  const INV2 = Lx(伊('宴會？與力大人辦的？'), 伊('……那個整天板著臉的人？'), 雪('他其實很開心，只是不會笑。'), 伊('（大笑）我喜歡這個說法。當然去！'), 埃('有酒嗎？'), 馬('埃里克，你每次第一句都是這個。'), 埃('因為這是最重要的問題。'),
    馬('……我只有這件衣服。船長，我可以穿這件去嗎？'), 伊('洗乾淨就行。順便把你那雙鞋也洗一洗。'), 伊('蒼真，你要去聖露西亞港請亞瑟他們吧？坐我的船。比走路快多了。'),
    moment({ shiro: '船長身上有海的味道。很乾淨。', shion: '伊莎貝拉船長，你的船會唱歌嗎？風吹過桅杆的時候。', kuzuha: '埃里克先生，北方的宴會都在做什麼？', hayate: '……馬可，你的鞋底破了。', ibaraki: '喝酒比賽？好啊，誰輸誰搬桌子。',
      yorimitsu: '船長之約，必定守時。', enno: '後鬼說他想坐船頭。前鬼說他會暈船。', takemikazuchi: '海那邊的人，也會為了別人的港口舉杯。……好。' }), 雪('（悄悄）蒼真，伊莎貝拉船長笑起來好好看。'));
  const INV3 = Lx(塞('……蒼真？還有小雪？你們怎麼來了？'), 蒼('日本的港口要辦宴會。想請你們兩個。'), 塞('宴會。'), 塞('……有點心嗎？'), 亞('塞拉。'), 塞('我只是問一下。'), 雪('有糰子！三色的、紅豆的、還有醬油烤的！'),
    塞('（眼睛亮了）……亞瑟，我們去。'), 亞('（嘆氣）我們有工作。古堡那邊還有漏網的——'), 伊('我的船兩天來回。古堡跑不掉的。'), 亞('……'), 塞('亞瑟，你已經三年沒有坐下來吃一頓飯了。'), 亞('（沉默很久）……好吧。一個晚上。'),
    亞('不過我先說，我不唱歌。'), 雪('沒有人會叫你唱歌的！'), 塞('（小聲）他會唱。喝醉的時候。'),
    moment({ shiro: '獵人身上有銀的味道。還有……很累的味道。', get shion() { return F().vh_end ? '艾琳小姐的緞帶，綁得比上次還緊呢。' : F().vh_rib ? '亞瑟先生，緞帶還在。……一定會找到她的。' : '亞瑟先生，你的鞭子上，綁著一根白色的緞帶。……是誰的？'; }, kuzuha: '塞拉姐姐也喜歡甜的嗎？我們一定合得來！', hayate: '……你們獵的東西，跟我們打的妖怪，眼睛很像。',
      ibaraki: '吸血的傢伙都打完了？那正好，喝我的酒。', yorimitsu: '同為斬鬼之人。在宴席上，願與二位一敘。', enno: '前鬼想看看鞭子。後鬼說不准碰。', takemikazuchi: '守夜的人，也該有一個不用守的晚上。' }),
    亞('（看著海）……日本的港口。父親大概一輩子都沒想過，我會去那麼遠的地方吃飯。'));
  const INV4 = Lx(阿('蒼真。……還有小雪。'), 詩('（眼上的薄紗輕輕晃動）你們來，是因為一件開心的事。'), 雪('詩蔻蒂，你看得見嗎？'), 詩('不是看見。是聞到。你身上有糰子的味道。'), 雪('（臉紅）……我剛剛偷吃了一個。'),
    蒼('日本的港口要辦宴會。想請你們。'), 阿('人間的宴會。'), 阿('……莉莉安以前，最喜歡宴會。她會拉著我跳舞，我每次都踩到她的腳。'), 詩('她跟我說過。她說你踩了十七次。'), 阿('……十八次。'),
    詩('我去。我想看看，大家笑著的「現在」。'), 阿('我也去。……替她去。'),
    moment({ shiro: '花原的風，跟港口的風，是同一陣。', shion: '阿斯蒙德先生，我可以唱一首北方的歌給你聽嗎？你教我。', kuzuha: '詩蔻蒂，宴會的時候不准偷看我的未來喔！', hayate: '……英靈也會吃東西嗎。',
      ibaraki: '上次你們兩個打怪的樣子，我看到了。不錯。宴會上比腕力。', yorimitsu: '英靈殿的戰士，與人間的武人同席。這是佳話。', enno: '後鬼說紅色鎧甲很帥。前鬼說他比較帥。', takemikazuchi: '神與英靈同席人間。……奧丁那傢伙，會羨慕的。' }),
    阿('滿月那天，我們會到。'));
  const FEAST = Lx(nar('（旅店前擺了三張長桌。燈籠一盞一盞點起來，碼頭的水面上也飄著小小的燈。）'), 娘('菜來了！烤魚、味噌湯、天婦羅，還有小雪幫忙做的糰子！'), 雪('形狀有點歪……'), 塞('（已經拿了三串）歪的比較好吃。'),
    與('（站起來，清了清喉嚨）……咳。'), 與('今天，請各位來，是為了——'), 船('說重點！'), 與('……乾杯。'), nar('全員：乾杯！'),
    船('今天的酒，我請！'), 伊('你上次也這麼說，結果是我付的。'), 船('那次是你的船先到碼頭，本來就該你付。'), 伊('所以你承認我的船比較快了？'), 船('……喝酒。'), 雪('他們兩個感情真好。'), 伊('（嗆到）誰、誰跟他感情好！'),
    埃('（盯著阿斯蒙德的紅色鎧甲）……你。你是英靈殿的戰士？'), 阿('是。'), 埃('（放下杯子）奶奶說的故事……戰死的勇士被女武神帶走，在英靈殿喝酒、打架……是真的？'), 阿('酒是真的。打架也是真的。每天早上打到全身是傷，晚上傷又會好。'),
    埃('（大笑，笑到眼淚出來）哈哈哈……奶奶，你聽到了嗎！是真的！'), 阿('……你的奶奶，叫什麼名字？'), 埃('英格麗。北方峽灣的英格麗。'), 阿('我回去以後，會在英靈殿替她留一個位子。'), 埃('（愣住，然後舉杯）……敬英靈殿。'), 阿('敬英格麗。'),
    塞('馬可，你的糰子不吃嗎？'), 馬('給你。……塞拉小姐，你在霍爾頓，有看過一個院子裡種著紅花的房子嗎？'), 塞('（停下來）……有。'), 塞('房子還在。紅花，今年春天又開了。'), 馬('（低頭，從懷裡拿出照片，看了很久）……那就好。'),
    塞('（把一串糰子推回去）一人一半。'), 馬('……嗯。'),
    nar('（碼頭邊。亞瑟一個人看著海。阿斯蒙德走過去。）'), 阿('不喝？'), 亞('喝了。……只是想安靜一下。'), 阿('聽說，你的父親——'), 亞('被我殺死了。（停頓）……是他自己想要的。'), 阿('我的妹妹，是女神。為了讓我活下來，她剪斷了自己的命運之線。'),
    亞('……'), 阿('我追了她很久。追到最後，她跟我說：「你要好好的。」'), 亞('你有好好的嗎？'), 阿('（看著宴會那邊）……今天有。'), 亞('（第一次笑了一下）……今天，我也有。'), 塞('（遠處）亞瑟！小雪說你會唱歌！'), 亞('……塞拉！'),
    詩('小雪。過來。'), 雪('嗯？'), 詩('我現在不看未來了。可是今天，我想記住。'), 詩('你的笑、蒼真的臉、那兩個吵架的船長、哭著笑的北方水手……'), 雪('詩蔻蒂……'), 詩('以前我看見的未來，都是結局。今天這種，是「中間」。'),
    詩('我第一次知道，中間，比結局好看。'), 雪('（握住她的手）那以後，每年都來好不好？'), 詩('……好。這是約定。不是預言。'),
    moment({ shiro: '（趴在桌下，旁邊一堆骨頭）……今天是好日子。', shion: '（唱完一首北方的歌，埃里克跟著哼）……他唱得比我好聽。', kuzuha: '塞拉姐姐吃了十二串糰子！我才九串！', hayate: '（屋頂上，看著燈籠）……從上面看，港口像一艘點滿燈的船。',
      ibaraki: '（跟阿斯蒙德比腕力，平手三次）……再來！', yorimitsu: '（與亞瑟對飲）斬鬼的刀，與獵魔的鞭。今夜，都可以放下。', enno: '前鬼喝醉了，在跳舞。後鬼在拍手。……我沒有在拍。', takemikazuchi: '（看著天上的滿月）人間的月，跟天上的，是同一個。' }),
    tru(say('雪', '……三百年，第一次在這麼多人的地方，覺得不孤單。'), say('道滿', '（一個人坐在角落）……吵死了。（但沒有離開）')),
    nar('（夜深了。燈籠一盞一盞熄掉，只剩碼頭邊的那幾盞。）'), 雪('蒼真。'), 蒼('嗯。'), 雪('你看——大家都在笑。'), 雪('北方來的、海那邊來的、天上來的……大家都在同一張桌子上。'), 蒼('……嗯。'),
    雪('以前，神諭之地的人跟妖怪也是這樣吃飯的吧？'), 蒼('以後也會。'), 雪('（靠在他肩上）……嗯。'), 與('（收拾桌子，自言自語）……這筆帳，就不記了。'), nar('（那天晚上，港口的燈一直亮到天亮。）'), nar('── 港口的宴會 ──'));

  /* ============================ 支線 ============================ */
  const MAG = { map: 'G06', at: [930, 560], u: 'n_gd_magistrate', name: '與力' };
  /* 1　與力的帳簿 */
  Q.add({ id: 'port_ledger', ch: 13, title: '與力的帳簿', desc: '運進來的米和運出去的米，每個月差三十俵。', reward: { exp: 300, gold: 300 }, need: () => false,
    steps: [
      { t: 'look', map: 'G06', at: [430, 560], label: '碼頭的木箱', text: '港口：調查碼頭的木箱', lines: [nar('（箱底有一層薄薄的海沙。這箱子去過海邊。）')] },
      { t: 'look', map: 'G06', at: [1060, 560], label: '酒桶後面', text: '港口：調查酒桶後面', lines: [nar('（地上有拖過重物的痕跡，一路往港口外的岔路去。）')] },
      { t: 'goto', map: 'G07', text: '循著痕跡到海岸與崖', lines: [nar('（崖下的洞口堆著米袋，幾個蒙面的人正把米搬上小船。）'), say('蒙面人', '被發現了！動手！')] },
      { t: 'kill', map: 'G07', at: 'center', text: '擊退走私的人', n: 6, foes: ['bandit_knife', 'bandit_axe'] },
      Object.assign({ t: 'talk', text: '回報與力', lines: Lx(與('……米找回來了。帶頭的，是港口運工的老大。'), 與('他說，北邊的村子遭了怪物，糧食不夠，才偷偷運過去。'), 蒼('那……'), 與('偷就是偷。不過，我會把那三十俵，用港口的名義送過去。'),
        與('（把帳簿闔上）這本，就當作沒對錯吧。'), flag('port_ledger')) }, MAG)] });
  /* 3　老漁夫的海燈 */
  const ELD = { map: 'G06', at: [1120, 640], u: 'n_old_man', name: '老漁夫' };
  Q.add({ id: 'port_lantern', ch: 13, title: '老漁夫的海燈', desc: '晚上，海上有燈一盞一盞往岸邊漂。', reward: { exp: 300, gold: 260 },
    giver: Object.assign({ need: () => !!F().gd_end, lines: [漁('你也聽說了吧？晚上，海上有燈一盞一盞往岸邊漂。'), 漁('我年輕時也看過一次。那年，有艘船沒回來。'), 漁('……我想知道，那些燈是誰。')] }, ELD),
    steps: [
      { t: 'goto', map: 'G07', text: '夜晚的海岸與崖', lines: [nar('（崖下的海面上，幾盞小小的燈籠搖搖晃晃，靠到岸邊就停住。）'), nar('（燈籠旁邊，站著幾個半透明的人影。穿著漁夫的衣服，望著港口的方向。）')] },
      { t: 'kill', map: 'G07', at: 'center', text: '送走迷路的亡魂', n: 5, foes: ['gd_lost_soul'] },
      Object.assign({ t: 'talk', text: '回報老漁夫', lines: Lx(nar('（亡魂一碰到刀光就散了，像是終於想起要往哪裡走。）'), 蒼('是漁夫。很多年前的。'), 漁('……是嗎。原來他們一直想回來。'), 漁('今晚，我在碼頭點一盞燈。讓他們知道，港口還在。'), flag('port_lantern')) }, ELD)] });
  function lanternNight() { const s = Q.cur('port_lantern'); return !!(s && s.map === 'G07'); }
  /* 4　貓偷魚 */
  const RES = { map: 'G06', at: [980, 690], u: 'n_t_human_townswoman', name: '釣魚的居民' };
  Q.add({ id: 'port_cat', ch: 13, title: '貓偷魚', desc: '剛釣上來最肥的那條魚，被貓叼走了。', reward: { exp: 200, gold: 200 },
    giver: Object.assign({ need: () => !!F().gd_end, lines: [民('啊！我的魚！那隻貓！'), 民('剛釣上來最肥的那條，被叼走了……往平原那邊跑了！')] }, RES),
    steps: [
      { t: 'look', map: 'G05', at: [520, 600], label: '叼著魚的貓', text: '沿岸平原：找那隻貓', lines: [nar('（貓叼著魚，回頭看了你一眼，又跑了。）')] },
      { t: 'look', map: 'G05', at: [1110, 560], label: '路障後面的木箱', text: '沿岸平原：路障後面', lines: Lx(nar('（路障後面的木箱裡，有三隻小貓。大貓把魚放下，舔了舔小貓的頭。）'), () => [say(team().length ? PN[team()[0]] : '小雪', '……原來是媽媽。')]) },
      Object.assign({ t: 'talk', text: '回報釣魚的居民', lines: Lx(蒼('魚……在三隻小貓的肚子裡。'), 民('（愣了一下，笑出來）那就算了。明天我多釣一條，給牠們留著。'), flag('port_cat')) }, RES)] });
  const catOn = () => { const s = Q.cur('port_cat'); return !!(s && s.map === 'G05'); };
  function drawCat(m) { const u = A.get('n_a_cat'); if (!u) { Promise.resolve(A.load('n_a_cat')).catch(() => {}); return; } const c = u.act.idle || u.act[Object.keys(u.act)[0]]; if (!c) return;
    const s = SC.depth(m.y), I = (G.AMB && G.AMB.idx && G.AMB.idx.n_a_cat) || {}; A.draw(u, A.frameAt(c, G.t * TK), m.x + 30 * s, m.y, HH() * (I.r || 0.35) * s / (u.refH || 130), G.H.x < m.x, 1); }
  /* 5　兩位船長（船長選單開啟；選誰的船存在 port_race_who） */
  Q.add({ id: 'port_race', ch: 13, title: '兩位船長', desc: '兩位船長要比誰的船快。', reward: { exp: 300, gold: 300 }, need: () => false,
    steps: [
      { t: 'cut', map: 'T01', text: '到對馬見證比賽', lines: Lx(nar('（兩艘船同時離港。日本的帆船抓著順風，伊莎貝拉的船靠著三角帆切風。）'), nar('（到對馬的時候，兩艘船幾乎同時靠岸。）'), 船('……我先碰到碼頭的。'), 伊('船頭是我的先過。'),
        nar('船長、伊莎貝拉：（同時）平手？'), 伊('（笑）……好吧。你的船，比我想的好。'), 船('你的也是。下次，帶你去看壹岐的夕陽。')) },
      { t: 'cut', map: 'G06', text: '回港口', lines: Lx(nar('（港口。兩位船長坐在同一個酒桶旁。）'), 伊('……下一次，我一定贏。'), 船('下一次，換我請。'), act(() => { const w = F().port_race_who; if (G.ITEMS) { G.ITEMS.add(w === 'isa' ? 'vp_ale' : 'ol_feather', 1); G.UI.toast((w === 'isa' ? '夜巡之酒' : '赫耳墨斯的羽毛') + ' +1'); } }), flag('port_race')) }] });
  /* 6　港口宴會 */
  Q.add({ id: 'port_feast', ch: 13, title: '港口的宴會', desc: '與力想請幫過港口的人吃一頓飯。', reward: { exp: 800, gold: 600 }, need: () => false,
    steps: [
      { t: 'talk', map: 'G06', at: [1320, 690], u: 'n_ep_isabella', name: '伊莎貝拉', text: '港口：邀請伊莎貝拉', lines: INV2 },
      { t: 'talk', map: 'E02', at: [440, 452], u: 'n_ep_hunter_m', name: '亞瑟', text: '聖露西亞港：邀請亞瑟和塞拉', lines: INV3 },
      { t: 'talk', map: 'G09', at: [760, 640], name: '阿斯蒙德', text: '白鈴花田：邀請阿斯蒙德和詩蔻蒂', lines: INV4 },
      { t: 'fn', map: 'G06', text: '回日本港口：宴會', run(q, done) { feast(() => { F().port_feast = 1; G.SAVE.markDirty(); if (G.ITEMS) { G.ITEMS.add('gd_mead', 1); G.ITEMS.add('vp_ale', 1); G.UI.toast('英靈殿蜜酒 +1　夜巡之酒 +1'); } done(); }); } }] });
  /* 花原：兩人本來就站在那裡（232 gdasm）→ 邀請時借用那個點，不另外生人 */
  setInterval(() => { try { if (SC.id !== 'G09' || !G.HUB || !G.HUB.marks) return; const gm = G.HUB.marks.find(m => m.id === 'gdasm'); if (!gm) return;
      const qm = (Q.marks || []).find(m => m.id === 'port_feast:s' && !m.dead);
      if (qm) { if (!gm._pf) { gm._pf = { l: gm.label, r: gm.run }; gm.label = ''; gm.run = () => qm.run && qm.run(); } qm.x = gm.x > -999 ? gm.x : qm.x; qm.y = gm.x > -999 ? gm.y : qm.y; }
      else if (gm._pf) { gm.label = gm._pf.l; gm.run = gm._pf.r; gm._pf = null; } } catch (x) {} }, 300);
  /* 8　與小雪的對馬祭拜 */
  const SUK = { map: 'T01', at: [1080, 600], u: 'n_ts_sukekuni', name: '宗助國' }, KAG = { map: 'T05', at: [1095, 545], u: 'n_ts_kagetaka', name: '平景隆' };
  Q.add({ id: 'ts_pray', ch: 14, title: '守島的人', desc: '小雪想帶著供品再去對馬，好好拜那兩位守過島的人。', reward: { exp: 600, gold: 400 },
    giver: { map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', need: () => !!F().ts_end, lines: Lx(雪('蒼真，守島之碑立好了。'), 雪('可是……我想再去一趟。這次不是去打仗，是帶著供品，到那兩個人守過的地方，好好拜一次。'), 蒼('小茂田海灘，還有樋詰城。'),
      雪('嗯。我做了供品——飯糰、清酒，還有對馬的人說，守將大人生前喜歡吃的烤鯛魚。'), 雪('陪我去，好不好？'),
      moment({ shiro: '我也去。我會守著小雪。', shion: '我想在海邊，替他們唱一首鎮魂的歌。', kuzuha: '我帶狐火燈籠。亡魂看到光，就知道有人來了。', hayate: '小茂田海灘的風，最後是從海上吹來的。……他們應該想再聞一次。',
        ibaraki: '……拜就拜。我在後面站著。', yorimitsu: '武人之墓，當以武人之禮祭之。賴光同行。', enno: '前鬼說他會好好跪。後鬼說他上次跪得最好。', takemikazuchi: '守島之魂。我也想向他們致意。' }),
      tru(say('雪', '三百年前，也沒有人來拜過我。……所以，我想去。'), say('道滿', '……供品我拿。你走路小心。'))) },
    steps: [
      Object.assign({ t: 'talk', text: '小茂田海灘：祭拜宗助國', lines: Lx(nar('（灰色的沙灘。舊船骨還在，但霧散了，海鳥在天上叫。）'), 雪('（把供品擺在沙丘上，雙手合十）……守將大人。我是神社的小雪。'), 雪('對馬，已經安靜了。海鳥也回來了。'),
        nar('（海風吹過。沙丘上，騎馬武士的身影淡淡地浮現。）'), 助('……又有人來了。'), 助('這次……不是敵人。是來看我的。'), 雪('您……還在。'), 助('腳離不開這片濱。不過，今天，我想下馬。'), nar('（亡魂下馬，在供品前坐下。）'),
        助('烤鯛魚。……七百年沒有聞過了。'), 助('（看著小雪）巫女。你為什麼要來？'), 雪('因為……守過的人，不該被忘記。'), 助('（很久之後）……多謝。'), 助('告訴那座神社。對馬的濱，我會一直守。不是因為恨，是因為我喜歡這片海。'),
        moment({ shiro: '（在亡魂旁邊坐下）……他沒有在等敵人了。', shion: '（唱起鎮魂的歌。海面安靜下來。）', kuzuha: '（把狐火燈籠放在沙丘上）這盞留給您。晚上也看得到海。', hayate: '……風轉向了。從海上吹來的。',
          ibaraki: '（雙手抱胸，但低下頭）……辛苦了，老頭。', yorimitsu: '（跪地行禮）前輩。賴光，代人間的武人謝過。', enno: '前鬼跪得很好。後鬼在哭。', takemikazuchi: '（向海行禮）守這片海的神，會記得你。' }),
        助('去吧。壹岐那邊，還有一個人，比我更需要你們。')) }, SUK),
      Object.assign({ t: 'talk', text: '樋詰城遺跡：祭拜平景隆', lines: Lx(nar('（燒焦的柱子之間，長了新的草。石垣上，放著一把大弓。）'), 雪('……弓。是景隆大人的嗎？'), 蒼('打鬼王的時候借的。後來放回來了。'), nar('（石垣上，一名守城武士的身影浮現。）'),
        景('……那把弓，你還回來了。'), 蒼('說好的。'), 景('鬼頭射下來了嗎？'), 蒼('射下來了。牠最後說，好累，想睡了。'), 景('（閉上眼）……是嗎。牠也累了。'), 雪('景隆大人。這是供品。……還有，城下的村子，有人回來種田了。'),
        景('（看向城下）……有人回來了啊。'), 景('我守不住這座城。我一直以為，這座島會恨我。'), 雪('不會的。島上的人，在城門口立了一塊小石頭，每天都有人放花。'), 景('（沉默）……'), 景('巫女。替我告訴他們——城，不用再守了。去種田吧。'),
        moment({ shiro: '新的草的味道。……城裡活過來了。', shion: '他在笑。很小很小地笑。', kuzuha: '小石頭上的花，我也去放一朵！', hayate: '……那把弓，很重。是守了七百年的重量。',
          ibaraki: '不用守了，就去休息吧。……我也是這樣被告訴的。', yorimitsu: '守不住的城，與守住的人心。後者，才是武人的功業。', enno: '後鬼說要幫忙種田。前鬼說他只會拔。', takemikazuchi: '城已破，魂未折。……這就夠了。' }),
        景('巫女。這把弓，你拿走。……我用不到了。'), nar('（亡魂的身影淡去。石垣上，只剩下一束花。）'), act(() => giveBow())) }, KAG),
      { t: 'talk', map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', text: '神社：守島之碑', lines: Lx(nar('（神社後山。守島之碑前，小雪把剩下的供品擺好。）'), 雪('守將大人說，他會一直守對馬的濱。因為他喜歡那片海。'), 雪('景隆大人說，城不用再守了。'),
        nar('（碑上刻著幾個名字。最前面兩個，是「宗助國」「平景隆」——剛才供奉過的兩個人。）'), nar('（再往下，是一行大字：「守島的人」。底下，空了一大片。）'),
        雪('……知道了名字，才看得出來。還有好多人，沒有留下名字。'),   /* r3.713.0：先認出兩個名字，再讀合稱 */
        雪('……兩個人，一個要繼續守，一個可以休息了。'), 蒼('都是他們自己選的。'), 雪('嗯。所以，我們能做的，就是記得。'), 雪('（在碑前雙手合十）……謝謝你們。守過這片海。'),
        tru(say('雪', '（在小雪旁邊合掌）三百年後，也會有人記得你們的。……就像有人記得我。'), say('道滿', '……碑上的字，我再刻深一點。')),
        moment({ shiro: '守過的人，都不該被忘記。', shion: '這首歌，以後每年唱一次。', kuzuha: '狐火燈籠，就留在碑旁邊吧。', hayate: '……碑朝著海。很好。', ibaraki: '（站在最後面，低下頭）……', yorimitsu: '（行禮）前輩們，安息。', enno: '前鬼、後鬼，一起合掌。', takemikazuchi: '守島之魂，由此處記住。' }),
        雪('蒼真。下次，我們再去看海鳥。'), flag('ts_pray')) }] });

  /* ============================ 與力／船長選單 ============================ */
  const RAIDL = Lx(() => [與(pick(['……最近不太平。', '帳簿上多了一欄：「修理費」。', '你來得正好。有兩件事，正在煩。']))],與('碼頭這幾晚，海裡有東西爬上來。守衛擋得住，可是一直擋下去，人會倒。'), 與('另一件，沿岸平原的路障，昨天被撞開一角。士兵隊長說，對面的東西越來越大隻。'));
  function raidMenu() { const f = F(), d = today(), opts = [];
    opts.push(f.port_raid_day === d ? { label: '幫忙守碼頭（今天已平息）', then: [與('今天那邊安靜了。明天再說。')] } : { label: '幫忙守碼頭', then: [與('好。守衛跟火槍兵會跟你一起。……天黑了，牠們要來了。'), { do: () => raidGo('G06') }] });
    opts.push(f.plain_raid_day === d ? { label: '去平原支援路障（今天已平息）', then: [與('今天那邊安靜了。明天再說。')] } : { label: '去平原支援路障', then: [與('我讓傳令先過去。你到的時候，士兵會在路障等你。'), { do: () => raidGo('G05') }] });
    opts.push({ label: '改天', then: [與('……也好。先把刀磨利。')] });
    G.DLG.start(RAIDL().concat([{ choice: opts }])); }
  function memMenu() { G.DLG.start([與('……那天的帳，我一個字都沒記。可是，每一張臉我都記得。'), { choice: [{ label: '再看一次', then: [{ do: () => G.STORY.later(10, () => feast(null)) }] }, { label: '不用了', then: [與('是嗎。……那天的月亮，很圓。')] }] }]); }
  function raceMenu() { G.DLG.start([船('那個外國女人，說她的船比我的快。'), 伊('（從碼頭另一邊）不是「說」，是事實。'), 船('比就比！到對馬，誰先到誰贏！劍士，你當見證人。'),
    { choice: [{ label: '坐船長的船', then: [船('哈！有眼光！'), { do: () => { F().port_race_who = 'cap'; } }] }, { label: '坐伊莎貝拉的船', then: [伊('聰明的選擇。'), { do: () => { F().port_race_who = 'isa'; } }] }] },
    { do: () => { G.SAVE.markDirty(); Q.start('port_race'); G.STORY.later(20, () => { SC.trans = { t: 0, to: 'T01', at: null }; }); } }]); }
  const MENU = [
    { id: 'pt_raid', host: '與力', label: '最近的困擾', ok: () => Q.isDone('rg_m1b'), run: raidMenu },
    { id: 'pt_ledger', host: '與力', label: '帳簿的事', ok: () => !!F().gd_end && !begun('port_ledger'), run: () => G.DLG.start([與('……帳對不上。'), 與('運進來的米跟運出去的米，每個月差三十俵。船上的人說是老鼠吃的。'), 與('老鼠吃不了三十俵。你幫我看看那幾個木箱。')], () => Q.start('port_ledger')) },
    { id: 'pt_feast', host: '與力', label: '宴會的事', ok: () => allEnd() && !begun('port_feast'), run: () => G.DLG.start(INV1(), () => Q.start('port_feast')) },
    { id: 'pt_mem', host: '與力', label: '回憶那場宴會', ok: () => !!F().port_feast && !FE.on, run: memMenu },
    { id: 'pt_race', host: '船長', label: '那艘外國船……', ok: () => !!(F().gd_end && F().vp_open && F().ts_open) && !begun('port_race'), run: raceMenu }];
  (function mg() { const N = G.GDNPC; if (!N || !N.MERGE || !N.MERGE.G06) return setTimeout(mg, 200);
    for (const c of N.MERGE.G06) for (const m of MENU) if (c.name === m.host && !c.ids.includes(m.id)) c.ids.push(m.id); })();
  const HOST = { 與力: 'gdst_n_gd_magistrate_930', 船長: 'gdst_n_gd_captain_260' };
  setInterval(() => { try { const HB = G.HUB; if (!HB || !HB.marks || SC.id !== 'G06' || SC.trans) return;
      for (const m of MENU) { const has = HB.marks.find(k => k.id === m.id), h = HB.marks.find(k => k.id === HOST[m.host] && k.x > -999), ok = !!h && m.ok() && !R;
        if (!ok) { if (has) HB.marks = HB.marks.filter(k => k !== has); continue; }
        if (!has) HB.marks.push({ id: m.id, x: h.x, y: h.y, label: m.label, kind: 'talk', main: false, run: m.run }); } } catch (x) {} }, 400);

  /* ============================ 港口入侵（每天各一次） ============================ */
  let R = null;   // { map, st:'pend'|'run', t, wave, cnt }
  const RD = { G06: { day: 'port_raid_day', waves: [5, 6, 7], foes: ['gd_sea_wyrmling', 'gd_draugr'], src: [1450, 660], banner: ['海上有東西登岸了！', '守住碼頭'],
      al: [['n_gd_soldier', 1000, 640, '守衛'], ['n_gd_soldier', 1080, 690, '守衛'], ['n_gd_soldier_gun', 880, 610, '火槍兵', 1], ['n_gd_soldier_gun', 920, 700, '火槍兵', 1]],
      end: [與('又是海那邊來的。……多虧你們。')] },
    G05: { day: 'plain_raid_day', waves: [6, 7], foes: ['gd_ulfhednar', 'gd_draugr'], elite: 'gd_frost_giant', src: [1450, 600], banner: ['路障被衝破了！', '守住路障'],
      al: [['n_gd_soldier', 1060, 560, '士兵'], ['n_gd_soldier', 960, 600, '士兵'], ['n_gd_soldier_gun', 760, 548, '火槍兵', 1]],
      end: [say('士兵隊長', '路障守住了。……下次記得早點來。')] } };
  function raidGo(map) { R = { map, st: 'pend', t: 0, wave: 0 }; G.STORY.later(10, () => { SC.trans = { t: 0, to: map, at: null }; }); }
  const busyOther = () => (Q.hold) || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || (G.KASSEN && typeof G.KASSEN.on === 'function' && G.KASSEN.on());
  function wave() { const D = RD[R.map], lv = Math.max((SC.def && SC.def.lv) || 1, (G.RPG.d().lv || 1) - 1), last = R.wave === D.waves.length - 1, n = D.waves[R.wave];
    const types = D.foes.concat(last && D.elite ? [D.elite] : []); R.loading = 1;
    const sp = () => { if (!R || SC.id !== R.map) return; R.loading = 0; for (let i = 0; i < n; i++) { const p = (SC.snap && SC.snap(D.src[0] - (i % 3) * 60, D.src[1] + ((i % 4) - 1.5) * 34, 'walk', 200)) || D.src;
        const e = G.spawnOni(p[0], p[1], 10 + i * 14, lv, D.foes[i % D.foes.length]); if (e) e.qid = 'port_raid'; }
      if (last && D.elite) { const p = (SC.snap && SC.snap(D.src[0], D.src[1], 'walk', 200)) || D.src, e = G.spawnOni(p[0], p[1], 40, lv + 2, D.elite);
        if (e) { e.qid = 'port_raid'; e.hp = e.hpMax = Math.round(e.hpMax * 4); e.atk = Math.round(e.atk * 1.4); e.elite = '霜巨人'; G.UI.banner('霜巨人', '強敵出現'); } }
      R.wave++; R.t = 0; G.UI.toast('第 ' + R.wave + '／' + D.waves.length + ' 波'); };
    Q.load(types).then(sp, sp); }
  function raidEnd() { const D = RD[R.map], f = F(), first = !(f.port_raid_day === today() || f.plain_raid_day === today()); f[D.day] = today(); G.SAVE.markDirty();
    const k = first ? 2 : 1, ey = (3 + Math.floor(Math.random() * 3)) * k, Rp = G.RPG, d = Rp.d(), lv = Math.max(1, d.lv), gold = Math.round((20 + lv * 8) * 4 * k), exp = Math.round(Rp.need(lv) * 0.08 * k);
    d.gold += gold; Rp.gainExp(exp); if (G.ITEMS && G.ITEMS.give) G.ITEMS.give('eiyu', ey, '港口入侵');
    G.MALLY && G.MALLY.clear(R.map); R = null;
    G.DLG.start(D.end.concat([nar('（英靈之證 +' + ey + '　錢 +' + gold + '　經驗 +' + exp + (first ? '　今天第一次：加倍' : '') + '）')])); }
  setInterval(() => { try { if (!R) return; if (SC.trans || G.mode !== 'play') return;
      if (SC.id !== R.map) { if (R.st === 'run') { G.MALLY && G.MALLY.clear(R.map); R = null; G.UI.toast('離開了，入侵沒有平息'); } return; }
      const D = RD[R.map];
      if (R.st === 'pend') { if (G.DLG.active() || busyOther()) return; if ((R.t += 1) < 6) return; R.st = 'run'; G.UI.banner(D.banner[0], D.banner[1]);
        const lv = Math.max((SC.def && SC.def.lv) || 1, G.RPG.d().lv || 1);
        for (const [u, x, y, nm, rg] of D.al) { const q = (SC.snap && SC.snap(x, y, 'walk', 120)) || [x, y]; G.MALLY && G.MALLY.spawn({ map: SC.id, u, x: q[0], y: q[1], lv, rg: !!rg, hpK: 0.8, atkK: rg ? 1.2 : 1, leash: HH() * 7, face: 1, name: nm }); }
        wave(); return; }
      if (R.loading) return; const alive = G.E.some(e => e && e.qid === 'port_raid' && e.st !== 'dead' && e.hp > 0); if (alive) return;
      if ((R.t += 1) < 8) return;   /* 2 秒喘息 */
      if (R.wave < D.waves.length) wave(); else raidEnd(); } catch (x) {} }, 250);

  /* ============================ 骰子賭局（E02 馬可） ============================ */
  function dice() { const f = F(), d = today(); if (f.vp_dice_day !== d) { f.vp_dice_day = d; f.vp_dice_cnt = 0; }
    G.DLG.start([埃('來一局？輸的人請喝酒。'), 馬('別信他，他骰子會作弊——開玩笑的。'), nar('（三局兩勝。猜「大」（4～6）或「小」（1～3）。）')], () => round(0, 0)); }
  function round(w, l) { let g = null; G.DLG.start([nar('（第 ' + (w + l + 1) + ' 局。骰子在碗裡轉。）'), { choice: [{ label: '大', then: [{ do: () => { g = 1; } }] }, { label: '小', then: [{ do: () => { g = 0; } }] }] }], () => {
      const r = 1 + Math.floor(Math.random() * 6), win = (r >= 4 ? 1 : 0) === g; w += win ? 1 : 0; l += win ? 0 : 1;
      const ln = [nar('（' + r + ' 點。' + (win ? '猜中了。' : '沒猜中。') + '）')];
      if (w < 2 && l < 2) { G.DLG.start(ln, () => round(w, l)); return; }
      const f = F(); if (w >= 2) { if ((f.vp_dice_cnt || 0) < 3) { f.vp_dice_cnt = (f.vp_dice_cnt || 0) + 1; G.ITEMS && G.ITEMS.add('vp_ale', 1); ln.push(埃('哈！東方的劍士手氣也這麼好？'), nar('（夜巡之酒 +1）')); } else ln.push(埃('今天的酒都被你贏光了。明天再來！')); }
      else { const D = G.RPG.d(); if (D.gold >= 50) D.gold -= 50; ln.push(馬('嘿嘿，這杯算你的。'), nar('（錢 −50）')); f.vp_dice_lose = (f.vp_dice_lose || 0) + 1;
        if (f.vp_dice_lose >= 3 && !f.vp_dice_marco) { f.vp_dice_marco = 1; ln.push(馬('（把骰子收起來）……我表姊以前也很會擲骰子。'), 馬('她嫁到霍爾頓。上次寫信來，說院子裡種了紅色的花。'), 埃('（拍他的肩）喝吧。'), nar('（馬可從懷裡拿出一張照片，又收了回去。）')); } }
      G.SAVE.markDirty(); G.DLG.start(ln); }); }
  setInterval(() => { try { const HB = G.HUB; if (!HB || !HB.marks || SC.id !== 'E02' || SC.trans) return; const m = HB.marks.find(k => k.id === 'vpres_n_ep_marco'); if (!m || m._dice || !F().vp_p2) return;
      const r0 = m.run; m._dice = 1; m.run = () => G.DLG.start([馬('來一局骰子？輸的人請喝酒。'), { choice: [{ label: '聊聊', then: [{ do: () => r0 && r0() }] }, { label: '擲骰子', then: [{ do: () => G.STORY.later(6, dice) }] }, { label: '離開', then: [] }] }]); } catch (x) {} }, 500);

  /* ============================ 名物：景隆之弓（對馬祭拜取得） ============================ */
  (function mb() { const MB = G.MEIBUTSU; if (!MB || !MB.UQ || !G.damageOni) return setTimeout(mb, 100);
    MB.UQ.ts_kagetaka = ['景隆之弓', 'weapon', 'yumi', ['atk', 'crit', 'critD', 'hp', 'cdr'], [['hyo', 3], ['goho', 3]], '命中時敵人緩速 40%（2 秒）；對緩速中的敵人傷害 +12%'];
    const dm = G.damageOni; G.damageOni = function (e, m) { const it = MB.ON().ts_kagetaka, o = arguments[4];
      if (it && e && !(o && (o.party || o.rune || o.mally))) { const k = 1 + Math.min(100, it.lv || 1) / 200; if ((e.slowT || 0) > 0) G.DZ.add(0.12 * k);   /* r3.832.0：改相加（增傷區） */
        e.db = e.db || {}; e.db.slow = Math.max(e.db.slow || 0, 1); e.slowT = Math.max(e.slowT || 0, 120); e._kgT = G.t; }
      return dm.apply(this, arguments); };
    /* 緩速中的敵人：腳下一圈淡藍光 */
    const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); try { if (MB.ON().ts_kagetaka) for (const e of G.E) if (e.st !== 'dead' && e.hp > 0 && e._kgT && G.t - e._kgT < 120) { const s = SC.depth(e.y), a = 0.45 * (1 - (G.t - e._kgT) / 120);
          ctx.save(); ctx.strokeStyle = 'rgba(150,210,255,' + a + ')'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.ellipse(e.x, e.y, HH() * 0.32 * s * (e.ratio || 1), HH() * 0.1 * s * (e.ratio || 1), 0, 0, 6.283); ctx.stroke(); ctx.restore(); } } catch (x) {} return r; }; })();
  function giveBow() { const MB = G.MEIBUTSU, R0 = G.RPG; if (!MB || F().ts_kagetaka_got) return; const it = MB.make('ts_kagetaka', R0.effLv ? R0.effLv() : R0.d().lv); if (!it) return; R0.addItem(it); F().ts_kagetaka_got = 1; G.SAVE.markDirty();
    G.UI.banner('取得　景隆之弓', '弓：命中緩速、對緩速的敵人傷害提升'); }
  setInterval(() => { try { if (F().ts_pray && !F().ts_kagetaka_got && G.mode === 'play' && G.MEIBUTSU && G.MEIBUTSU.UQ.ts_kagetaka) giveBow(); } catch (x) {} }, 3000);   /* 本版前已完成祭拜的補發 */

  /* ============================ 宴會／祭拜之後的閒聊 ============================ */
  const AFT = { 伊莎貝拉: '那晚的酒錢，船長說他付。……我記在帳上了。', 埃里克: '英靈殿的位子留好了。奶奶，你聽到了嗎。', 馬可: '紅花開了。……塞拉小姐說的。我想找一天去看。',
    亞瑟: '……那晚的事，不准說出去。（塞拉在旁邊笑）', 塞拉: '亞瑟那晚唱了兩首。……我沒有說。' };
  (function st0() { const GS = G.GDSCENE; if (!GS || !GS.STAND) return setTimeout(st0, 200);
    const wrap = (u, fn) => { const s = GS.STAND.find(x => x[0] === 'G06' && x[1] === u); if (!s) return; const r0 = s[6]; s[6] = () => { const L = fn(); if (L && Math.random() < 0.5) G.DLG.start(L); else r0(); }; };
    wrap('n_gd_captain', () => F().ts_pray && Math.random() < 0.5 ? [船('聽說你們去對馬拜了？……我下次出航，也在船頭放一杯酒。')] : F().port_feast ? [船('那晚的酒，下次換我請。……伊莎貝拉說她記帳了。')] : null);
    wrap('n_gd_magistrate', () => F().port_feast ? [與('……那天的帳，我一個字都沒記。可是，每一張臉我都記得。')] : null); })();
  setInterval(() => { try { if (!F().port_feast) return; const add = (r, nm) => { const L = r && r.post; if (L && AFT[nm] && !L.includes(AFT[nm])) L.push(AFT[nm]); };
      if (SC.id === 'G06' && G.VPG06) for (const p of G.VPG06.P) add(p, p.nm);
      if (SC.id === 'E02' && G.VP && G.VP.RES) for (const r of G.VP.RES) add(r, r.nm);
      if (SC.id === 'G09' && G.HUB && G.HUB.marks) { const gm = G.HUB.marks.find(m => m.id === 'gdasm'); if (gm && !gm._pf && !gm._pf2) { gm._pf2 = 1; const r0 = gm.run;
          gm.run = () => Math.random() < 0.5 ? G.DLG.start([詩('明年的滿月，也要去。……這是約定。'), 阿('我會先練跳舞。')]) : r0(); } } } catch (x) {} }, 600);
  /* r3.511.0：比賽、宴會要等對馬、吸血鬼篇都結束才會出現 → 宣告給測試跳章（跳到這兩個任務時，這兩篇一起算完成、旗標補上） */
  for (const k of ['port_race', 'port_feast']) if (Q.by[k]) Q.by[k].pre = ['ts_m5', 'vp_m7'];
  G.PORTST = { FE, feastOn, feast, raid: () => R, raidGo, dice, giveBow };
})();
