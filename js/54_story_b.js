/* ==========================================================================
 * 神諭之地 重製版 — 54_story_b.js
 * Version : r3.866.0  (2026-12-29)　五段一直跑的地圖（第7章追長壁姬、第10章逃往神社、外傳黑松林、終章地宮崩塌、龍的體內）、14張分層地圖縮圖修正
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.849.0  (2026-12-26)　第 6 批任務改版：第 1、4、5、6 章的玩法與台詞；獸徑與工具箱改由白丸說話；小太圖片修正；白天下雨看得清楚
 * 舊版    : r3.848.0  (2026-12-26)　身法改 8 系 27 招、身法天賦 7 項重做、劍聖判定補上；第一章加 5 種小型怪與等級調整；33 段任務開場；修幻步三閃飛到地圖邊、招式衝出邊界、合戰大將不下令
 * 舊版    : r3.847.0  (2026-12-26)　第 5 批任務改版：第 3、7、10、11、12 章的玩法與台詞；演出撞圖改排隊；城中一日不會卡住；水妖會搶竹筒
 * 變更    : r3.11.0 新增。第三～四章後日談；第五～八章主線、抉擇、支線、頭目委託、回訪。
 *           頭目對應：第五章 茨木童子（中途，W_R05_03）→ 鬼王（W_R05_07）；第六章 八岐大蛇；第七章 長壁姬；第八章 酒吞童子。
 * 依賴    : 53_quest（G.QST）、54_story_a。
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST, say = Q.say, act = Q.act, F = () => G.SAVE.data.flags, C = k => Q.choice(k), D = id => Q.isDone(id);
  const T = (who, ...ls) => ls.map(l => say(who, l));
  const 蒼 = (...l) => T('蒼真', ...l), 雪 = (...l) => T('小雪', ...l), 丸 = (...l) => T('白丸', ...l);

  /* r3.847.0：任務現場（356 G.QSTAGE.scene）的小工具 */
  const nar = t => say('', t), ifp = Q.ifp, Lx = Q.Lx, OBJ = n => 'a/p/objs/obj_' + n + '.webp', SCENE = (q, done, run, o) => G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done();
  const DECO = d => { const go = () => (G.QSTAGE && G.QSTAGE.DECO ? G.QSTAGE.DECO.push(d) : setTimeout(go, 60)); go(); }, HHY = y => G.HERO_H * G.SC.depth(y), setF = (k, v) => { F()[k] = v === undefined ? 1 : v; G.SAVE.markDirty(); };
  const MATE = o => { const m = { h: { q: [], get n() { return m.r && m.r.h.n; }, set n(v) { } }, get hold() { return m.r ? m.r.hold : 0; }, set hold(v) { if (m.r) m.r.hold = v; }, set lift(v) { if (m.r) m.r.lift = v; } }, go = () => { if (!(G.QSTAGE && G.QSTAGE.mate)) return setTimeout(go, 60); m.r = G.QSTAGE.mate(o); }; go(); return m; };
  const STP = id => { const x = G.SAVE.data && G.SAVE.data.qs && G.SAVE.data.qs[id]; return x && !x.done ? x.s : -1; };
  const 綱 = (...l) => T('景綱', ...l), paperOff = (S, x, y) => { S.fx('fx_common', 'skill_fire_ground_a', { x, y, size: HHY(y) * 1.3, by: 'w', anc: 'b', tpf: 3, add: 1 }); S.fx('fx_foeorb', 'tal_hit', { x, y: y - HHY(y) * 0.6, size: HHY(y) * 0.9, tpf: 3, add: 1, tint: '255,190,120' }); S.smoke(x, y, 1.2); };

  /* ---------- 第三、四章後日談 ---------- */
  Q.add({ id: 'c3_after', ch: 3, main: true, postBoss: true, silent: true, title: '後日談・狐嫁', need: () => F().boss_W_R03_07, reward: { exp: 150 },
    steps: [{ t: 'cut', map: 'W_R03_04', lines: () => [say('fox_elder', '（真正的新娘換上白無垢，隊伍重新出發。）'), say('hanasumi', '（花澄在隊伍前跳起狐舞。最後一段，她回頭看了一眼。）'),
      C('c3_bride') === 'follow' ? say('kuzuha', '「器棲山社」……山社就是神社。蒼真，道摩的目標，是小雪。') : say('kuzuha', '式神逃掉了。可是牠的墨味，我記住了。'), ...丸('……')] },
      { t: 'cut', home: 1, map: 'hub_shrine', text: '和小雪一起回神社', lines: () => [...雪('九尾大人看著我的時候……說了一句話。', '「可憐的器。」'), C('c3_bride') === 'follow' ? say('soma', '（你想起那張符。要告訴她嗎？……你決定先不說。）') : say('soma', '別想太多。'), ...雪('……嗯。我沒事。')] }] });
  Q.add({ id: 'c4_after', ch: 4, main: true, postBoss: true, silent: true, title: '後日談・雷原', need: () => F().boss_W_R04_07, reward: { exp: 160 },
    steps: [{ t: 'cut', map: 'W_R04_03', lines: () => C('c4_well') === 'seal' ? [say('heihachi', '井封了。大家明天就要下山找工作了。'), say('heihachi', '……可是命保住了。這比什麼都重要。')] : [say('heihachi', '礦場又能開工了！'), say('tengu_elder', '雷往南邊的海崖去了。……人類，你要記得，這份雷，是借來的。')] },
      { t: 'cut', home: 1, map: 'hub_shrine', text: '和小雪一起回神社', lines: [...雪('我又做夢了。', '夢裡有很多人站在雷原上，和一個穿白衣的女人立約。', '那個女人……長得跟我一模一樣。'), say('hayate', '（颯落在鳥居上。）那是幾百年前的事。天狗長者說，那個女人，是三百年前走進寶珠的巫女。')] }] });

  /* ======================= 第五章　共灶熄火 ======================= */
  Q.add({ id: 'c5_m1', ch: 5, main: true, title: '熄滅的共灶', desc: '查清楚火種是誰偷的。', reward: { exp: 280, gold: 180 }, need: () => F().ch5,
    steps: [{ t: 'talk', map: 'W_R05_01', at: 'center', u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', text: '在共灶街聽村人說明', lines: [say('fuyuno', '共灶是我們炭里的命。三十年沒熄過。'), say('fuyuno', '那晚守爐的是鬼族的權太，可是……他整晚都在跟我們喝酒。'), say('fuyuno', '火熄的時候，他就坐在我旁邊。')] },
      { t: 'gather', map: 'T_kayamori', text: '向長屋的居民問話', spots: [
        { at: 'west_arrival', dx: 160, label: '甚藏', lines: [say('jinzo', '我看到一個穿黑衣的人，子時從灶房出來。'), say('jinzo', '……不對，是丑時。我那時已經喝醉了。')] },
        { at: 'center', dx: -120, label: '千景', lines: [say('chikage', '丑時？不可能。丑時我在灶房外收衣服，誰也沒看到。'), say('chikage', '子時倒是有人敲過我家的門，說要借火。')] },
        { at: 'center', dx: 140, label: '蓮太', lines: [say('renta', '我看到了！黑衣人手上的燈是黑色的火！'), say('renta', '他往山門的方向走了。')] },
        { at: 'east_arrival', dx: -150, label: '鈴緒', lines: [say('suzuo', '黑火？……那是「冥火」。只有陰陽師點得出來。'), say('suzuo', '這幾天，有人在村外收購炭灰。說是要做墨。')] }] },
      { t: 'choice', map: 'T_kayamori', at: 'center', u: 'n_t_human_guard', name: '巡檢孫六', pid: 'magoroku', key: 'c5_truth', text: '要公開真相嗎？', lines: [say('magoroku|巡檢孫六', '查到什麼了？我這邊可是已經寫好了「鬼族盜火」的文書。'), ...雪('證詞拼起來了——子時有人借火，冥火的燈，往山門走。偷火的是道摩的人。'), say('magoroku|巡檢孫六', '……可是村子現在需要一個交代。抓錯了人，奉行所的面子往哪擺？'), say('fuyuno', '只要火能回來，誰的罪……我們不在乎。')],
        opts: [{ label: '公開真相，放了守爐人', v: 'truth', lines: [say('magoroku|巡檢孫六', '……哼。好吧，算我錯了。'), say('fuyuno', '權太……對不起。'), say('oni_keeper', '（被鬆綁的鬼族大漢，對你深深一鞠躬。）')] },
          { label: '先讓守爐人擔下，換村子安寧', v: 'silence', lines: [say('magoroku|巡檢孫六', '識相。'), say('oni_keeper', '（他看著你，什麼都沒說，被帶走了。）'), ...丸('……我不喜歡這樣。'), say('', '（小雪一直看著權太的背影。她沒有說話，手在袖子裡握得很緊。）')] }] }] });
  Q.add({ id: 'c5_m2', ch: 5, main: true, after: 'c5_m1', title: '雙井的鬼', desc: '偷火的人往山門去了，雙井木橋上有鬼族擋路。', reward: { exp: 260, gold: 160 },
    steps: [{ t: 'goto', map: 'W_R05_03', text: '前往雙井木橋', lines: [...丸('前面有一個很強的鬼。……比我們之前遇到的都強。'), say('ibaraki', '（橋上站著一個斷了一隻手臂的鬼族女子。）人類。你來得不是時候。'), say('ibaraki', '我在等偷火的人。你若是他的同夥，就先過我這關。')],
      /* r3.849.0：先拿出證據；拿對了，她出手會輕一點 */
      play: (q, nx) => { const L = Lx(Q.sl(q, 0))(), i = L.findIndex(l => /空口說要找火/.test(l.text || '')) + 1, head = L.slice(0, i), T0 = L.slice(i), 茨 = t => say('ibaraki', t); let r = '';
        const tail = () => r !== 'silver' ? T0 : T0.flatMap(l => /不是來幫他/.test(l.text || '') ? [say('xue', '他往山門走了。我們也在追。')] : /憑什麼過這座橋/.test(l.text || '') ? [茨('行。你不是他的人。'), 茨('可是搶不搶得回來，我要親手試過才知道。')] : [l]);
        const ask = H0 => G.DLG.start(H0.concat([{ choice: [
          { label: '收炭灰的人交出來的銀子', then: [nar('（你把那袋銀子丟過去。她單手接住。）'), ...蒼('有人花錢，叫他把灶裡的灰全部收走。'), 茨('……怕灰裡留下痕跡，讓人追到火。'), 茨('會想到這個的，是那個提黑燈的。不是你。'), act(() => { r = 'silver'; })] },
          { label: '那盞黑色的燈', then: [...蒼('他提的燈，火是黑色的。'), 茨('我也看見了。看見的又不只你一個。還有呢？'), act(() => { r = 'again'; })] },
          { label: '環谷神社的名字', then: [...蒼('我是環谷神社的人。說話算話。'), 茨('三百年前，也有人站在這裡這樣說。'), act(() => { r = 'name'; })] }] }]), () => { if (r === 'again') return G.STORY.later(6, () => ask([茨('拿東西出來。不然就回去。')])); Q.setChoice('c5_ibaraki', r); G.DLG.start(tail(), () => { nx(); soften(0); }); });
        ask(head.concat([茨('拿東西出來。不然就回去。')])); } }] });
  /* 拿對證據：茨木只用一半的力氣（剛問完就開打的這一場，和之後重打都算） */
  const softIb = () => (C('c5_ibaraki') === 'silver' ? { hp: 0.88, atk: 0.75 } : null), soften = n => { const m = softIb(); if (!m || n > 60 || G.SC.id !== 'W_R05_03') return; const e = G.E.find(k => k.boss && k.st !== 'dead'); if (!e) return G.STORY.later(20, () => soften(n + 1)); if (e._mod) return; e._mod = 1; e.hp = e.hpMax = Math.round(e.hpMax * m.hp); e.atk = Math.round(e.atk * m.atk); };
  Q.bossMod.W_R05_03 = softIb;

  Q.add({ id: 'c5_m3', ch: 5, main: true, after: 'c5_m2', title: '火種的去向', desc: '茨木說，火種被帶進了爐殿。', reward: { exp: 280, gold: 180 }, need: () => F().boss_W_R05_03,
    steps: [{ t: 'cut', map: 'W_R05_03', lines: () => [say('ibaraki', '……你不是他的同夥。'), say('ibaraki', '那個黑衣人，用冥火包著火種，進了爐殿。'), C('c5_truth') === 'truth' ? say('ibaraki', '你放了權太？……鬼族欠你一次。') : say('ibaraki', '權太被抓了？……人類，果然還是人類。'), say('ibaraki', '我們會再見的。')] },
      { t: 'talk', map: 'Q_post_hakone', at: 'center', dx: -160, u: 'n_p_otoku', name: '茶屋婆婆', pid: 'teahouse_granny', text: '到箱根茶屋打聽運火種的人', lines: () => [say('teahouse_granny', '提著黑燈籠的客人？昨晚來喝過甘酒。'), say('teahouse_granny', '他說要翻過峠道，往山門去。……那盞燈，一點熱氣都沒有。'),
        ...(C('c3_bride') === 'follow' ? [say('kuzuha', '婆婆，那位客人付錢的時候，有沒有留下什麼東西？'), say('teahouse_granny', '有啊，他拿一張摺起來的紙壓著銅錢。我嫌晦氣，丟進灶裡，結果怎麼燒都燒不起來。'), say('teahouse_granny', '喏，還在灶邊，你們要就拿去。'),
          say('soma', '（紙上的墨跡細細長長，每一筆收尾都往上勾。）'), say('kuzuha', '……這個勾法，我看過。'), say('kuzuha', '迎親那晚，狐社鳥居後面燒剩的那張符，也是這樣勾的。同一支筆，同一個人。'),
          say('kuzuha', '那時候你說先別揭穿，跟著看牠去哪裡。老實說，我心裡有點不服氣，覺得你太慢了。'), say('kuzuha', '可是現在想想，要是那晚就把式神打散，我們根本不會認得這個筆跡。'),
          say('soma', '偷火種的，跟在狐社動手腳的，是同一夥人。那他的手下會怎麼走？'), say('kuzuha', '這種符一路上都要補墨。林間坂又濕又暗，墨會暈開，寫符的人最討厭那種路。'),
          say('kuzuha', '他們一定走峠道的乾路，直接上爐殿。我們不用在林子裡追，去爐殿前面堵他們就好。'), say('teahouse_granny', '……你們這些年輕人，說的話我一句都聽不懂。路上小心啊，甘酒錢下次再算。')] : [])] },
      /* r3.796.0：改成真的追——三輛火車（抱著黑燈籠的手下）往林子出口跑，鬼提燈攔路；打到的會回頭纏鬥，跑到出口會從後面再冒出來（356 chase） */
      { t: 'fn', map: 'Q_road_moss', at: 'center', text: '在青苔石坡追上運火種的手下', skip: () => C('c3_bride') === 'follow', run: (q, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.chase({ map: 'Q_road_moss', exit: 'east_arrival', runners: { foes: ['kasha'], n: 3 }, escort: { foes: ['onichochin'], n: 3 }, orb: 'dark', orbTint: '120,90,160', pal: 'ember',
          title: '追上運火種的手下', sub: '他們抱著黑燈籠往林子深處跑', barLabel: '抓到運火種的手下', gotText: '攔下一個', escTitle: '跑掉一個！', doneTitle: '運火種的手下全攔下了',
          lines: { start: ['xue', '抱著黑燈籠的那幾個！別讓他們跑了！'], esc: ['shiro', '跑了一個……又從林子後面鑽出來了。'] } }, done); } },
      { t: 'kill', map: 'W_R05_04', at: 'center', n: 6, foes: ['kasha', 'onichochin'], elite: '黑符陰陽師', text: '突破爐殿前庭' },
      { t: 'look', map: 'W_R05_04', at: 'center', dx: 100, label: '冥火的灰', text: '調查冥火的灰', lines: [say('soma', '（地上有一圈黑色的灰，灰裡寫著字：「火已送山門，器之爐將成。」）'), say('shiro', '器之爐……是要讓誰承住火玉？'), ...雪('「器之爐」……'), ...蒼('他們要用炭里的火，煉什麼東西。')] }] });
  Q.add({ id: 'c5_m4', ch: 5, main: true, after: 'c5_m3', title: '山門古鳥居', desc: '火種被帶到了山門。', reward: { exp: 120 },
    steps: [{ t: 'goto', map: 'W_R05_07', text: '前往山門古鳥居', lines: [say('soma', '（鳥居下，火種在一座黑色的爐裡燃燒。爐的旁邊，坐著一個巨大的鬼。）'), say('oniou', '……神社的人。'), say('oniou', '這把火，是我族的祖先點的。人類拿了三百年，現在，該還了。')] }] });
  Q.bossMod.W_R05_07 = () => C('c5_truth') === 'truth' ? { hp: 0.9, msg: '鬼王知道你放了守爐人，出手猶豫' } : { atk: 1.1, msg: '鬼王怒道：「人類只會找替罪的鬼！」' };   // 第 3 章將計就計的 −10% 在 148_link（直接減血，不算助陣）
  /* r3.849.0：三床厚被、五個老人。先一個一個看，再決定給誰；隔天早上看得到大家是怎麼睡的 */
  const ELD = { a: ['n_p_otoku', '阿久婆婆', 430, null, 1], j: ['n_jinzo', '甚藏', 622, 'jinzo', 1], t: ['n_t_human_elder', '竹造爺爺', 806, null, 1], o: ['n_umeno', '阿種婆婆', 962, null, -1], y: ['n_makinosuke', '彌平爺爺', 1190, null, -1] }, EY = 640;
  const QB = 'a/p/objs/obj_blue_cloth_rack.webp', QO = 'a/p/objs/obj_orange_cloth_rack.webp';
  /* 棉被：阿紺染的布，橫著蓋在人身上（L 長、W 寬，單位＝主角高） */
  const quilt = (S, src, x, y, L, W, o) => { const im = S.img(src); return S.prop(src, x, y, Object.assign({ qsdraw: n => { const m = im(); if (!m) return; const k = HHY(n.y), c = G.ctx, l = L * k, w = W * k; c.save(); if (n.a !== undefined) c.globalAlpha *= n.a; c.translate(n.x, n.y + (n.up || 0) * k); c.transform(1, 0, -0.18, 1, 0, 0); if (n.rot) c.rotate(n.rot); c.fillStyle = 'rgba(10,8,14,.38)'; c.beginPath(); c.ellipse(0, -w * 0.1, l * 0.54, w * 0.34, 0, 0, 6.283); c.fill(); const r = Math.min(w, l) * 0.32; c.beginPath(); c.moveTo(-l / 2 + r, -w); c.quadraticCurveTo(0, -w * 1.22, l / 2 - r, -w); c.quadraticCurveTo(l / 2, -w, l / 2, -w + r); c.lineTo(l / 2, -r * 0.6); c.quadraticCurveTo(l / 2, 0, l / 2 - r, 0); c.lineTo(-l / 2 + r, 0); c.quadraticCurveTo(-l / 2, 0, -l / 2, -r * 0.6); c.lineTo(-l / 2, -w + r); c.quadraticCurveTo(-l / 2, -w, -l / 2 + r, -w); c.save(); c.clip(); c.save(); c.rotate(-Math.PI / 2); c.drawImage(m, 100, 74, 88, 250, 0, -l / 2, w * 1.25, l); c.restore(); const g = c.createLinearGradient(0, -w * 1.2, 0, 0); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(0.45, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(6,4,14,.5)'); c.fillStyle = g; c.fillRect(-l, -w * 1.3, l * 2, w * 1.4); c.restore(); c.restore(); } }, o || {})); };
  Q.add({ id: 'c5_s_longhouse', ch: 5, title: '長屋的冬天', desc: '沒有火，長屋的老人撐不過冬天。', reward: { gold: 160, exp: 150, mat: { cloth: 2 } }, mig: { v: 1, m: [0, 1] },
    giver: { map: 'W_R05_05', at: 'center', u: 'n_p_otoku', name: '阿久婆婆', lines: [say('阿久婆婆', '火還沒回來，長屋裡的老人們冷得睡不著。'), say('阿久婆婆', '能不能幫忙從城裡帶幾床棉被來？')] },
    steps: [{ t: 'talk', map: 'hub_city', at: 'center', dx: 200, dy: 40, u: 'n_t_human_townswoman', name: '染布的阿紺', pid: 'okon', text: '到城裡找阿紺買棉被', lines: [say('okon', '炭里要棉被？我這裡剛好有一批。'), say('okon', '錢不用給了。我小時候，也是喝共灶的湯長大的。')] },
      { t: 'fn', _si: 'n0', map: 'W_R05_05', at: 'center', text: '看看誰最冷，把三床棉被分下去', run: (q, done) => SCENE(q, done, S => { const H = {}, 久 = t => say('阿久婆婆', t), 甚 = t => say('jinzo', t), 竹 = t => say('竹造爺爺', t), 種 = t => say('阿種婆婆', t), 彌 = t => say('彌平爺爺', t), own = '先給隔壁那個。……別說是我說的。'; let left = 3; const got = {}, seen = {}, extra = [];
        for (const k in ELD) { const [u, nm, x, pid, f] = ELD[k]; H[k] = S.who(u, nm, x, EY, { pid: pid || undefined, face: f }); }
        extra.push(S.prop(OBJ('two_sake_jars'), 672, 646, { wk: 0.42 }), S.prop(OBJ('sealed_sake_open'), 706, 640, { wk: 0.3 })); const cat = S.pet('n_a_cat', 1160, 652, 0.36, { act: 'idle', face: 1 }); extra.push(cat);
        const LOOK = { a: [nar('（她的手一直藏在袖子裡。）'), 久('我不冷。先給別人。')], j: [nar('（桌上三個空酒瓶。）'), 甚('我喝了酒，不冷！'), 甚('……酒喝完了，才會冷。')], t: [nar('（他一個人睡一間。隔壁就是老伴。）'), 竹(own)], o: [nar('（她一個人睡一間。隔壁就是老伴。）'), 種(own)], y: [nar('（牆上有一條縫，風一直灌進來。他懷裡抱著一隻貓。）'), 彌('這隻很暖喔。就是半夜會跑出去。')] };
        const GIVE = { a: [久('……那我就不客氣了。（她把臉埋進被子裡，很久沒有抬起來。）')], j: [甚('我說了不冷！……放、放那邊就好。')], t: [nar('（抱著被子，站了一會兒。）')], o: [nar('（抱著被子，站了一會兒。）')], y: [彌('（貓先鑽了進去。）……好吧，你先。')] };
        const heap = [0, 1, 2].map(i => quilt(S, i === 1 ? QO : QB, 836, 744, 0.62, 0.2, { up: -0.1 * i, _h: 1 })), carry = () => { heap.forEach((h, i) => { h.a = i < left ? 1 : 0; }); };
        const look = () => { let n = 0; const nt = () => { S.z.note = '看過　' + n + '／5'; }; nt(); for (const k in ELD) S.pt(k, ELD[k][2], EY + 14, ELD[k][1], () => S.say(LOOK[k], () => { if (!seen[k]) { seen[k] = 1; n++; } S.rm(k); nt(); if (n >= 5) S.later(16, give); }), { obj: null, free: 1, kind: 'talk' }); };
        const give = () => { const nt = () => { S.z.note = '棉被　剩 ' + left + ' 床'; }; nt(); for (const k in ELD) S.pt(k, ELD[k][2], EY + 14, ELD[k][1], () => S.ask([nar('（要把一床棉被給' + ELD[k][1] + '嗎？）')], [['給一床', [], 1], ['再想想', [], 0]], v => { if (!v) return; S.rm(k); got[k] = quilt(S, left === 2 ? QO : QB, ELD[k][2] + ELD[k][4] * 26, EY + 4, 0.6, 0.22, { up: -0.02 }); left--; carry(); nt(); if (k === 'y') S.go(cat, got.y.x, EY + 2, () => { cat.act = 'groom'; }, 1.2); S.say(GIVE[k], () => { if (!left) { for (const e in ELD) S.rm(e); S.later(20, old); } }); }), { obj: null, free: 1, kind: 'talk' }); };
        /* 老夫妻只拿到一床：抱過去隔壁 */
        const old = () => { const one = got.t && !got.o ? 't' : got.o && !got.t ? 'o' : null; if (!one) return night(); const w = one === 't' ? 竹 : 種, to = one === 't' ? 'o' : 't', x1 = ELD[to][2] + (one === 't' ? -44 : 44); S.cam((ELD.t[2] + ELD.o[2]) / 2, 640); S.say([w('……這麼大一床，一個人蓋太浪費了。')], () => { let on = 1; S.every(() => { const n = H[one].n; if (on && n) { got[one].x = n.x + (n.face || 1) * 20; got[one].y = n.y + 2; got[one].up = -0.3; } }); S.walk(H[one], x1, EY, () => { on = 0; got[one].up = -0.02; S.say([nar('（走到隔壁，敲了敲門。）')], () => S.later(20, night)); }, 0.9); }); };
        const night = () => { S.z.note = null; const Gt = k => !!got[k], both = Gt('t') && Gt('o'), none = !Gt('t') && !Gt('o'); Q.setChoice('c5_quilt', Object.keys(got).join('')); const V = [];
          /* 躺著的人：b＝背對著睡 */
          const lie = (k, x, y, b) => { const u = ELD[k][0]; return S.pet(u, x - HHY(y) * 0.36, y, 0.92, { act: 'walk', fz: 0, noSh: 1, face: b ? -1 : 1, rot: b ? -1.5 : 1.5 }); }, thick = (x, y, w) => quilt(S, QB, x - HHY(y) * 0.12, y + 9, 0.64, w || 0.32), thin = (x, y, w) => quilt(S, QO, x - HHY(y) * 0.12, y + 8, 0.6, w || 0.24);
          S.fade(() => { S.clear(); S.empty(); [cat, ...extra, ...heap, ...Object.values(got)].forEach(n => S.drop(n)); S.cam(ELD.a[2] + 60, 590); G.H.x = 836; G.H.y = 800; const y = 652;
            const X = k => ELD[k][2];
            if (Gt('a')) { lie('a', X('a'), y); thick(X('a'), y); } else { S.pet('n_p_otoku', X('a') - 20, y - 6, 0.95, { act: 'walk', fz: 0, noSh: 1, face: 1, rot: -0.3 }); quilt(S, QO, X('a') - 30, y - 2, 0.34, 0.36, { rot: 0.35, up: -0.2 }); quilt(S, QB, X('a') - 36, y - 1, 0.36, 0.34, { rot: -0.25, up: -0.1 }); quilt(S, QO, X('a') - 26, y, 0.42, 0.24, { rot: 0.05, up: 0.02 }); V.push([X('a'), '（她靠在牆邊睡著了。身上蓋著三件別人的外衣。）']); }
            const yx = Gt('y') ? X('y') : X('a') + 150, yy = Gt('y') ? y : y + 24;
            lie('y', yx, yy); if (Gt('y')) thick(yx, yy); else { thin(yx, yy, 0.22); V.push([X('a') + 80, '（他的房間沒有人。他抱著貓，睡在阿久婆婆家的門邊。）']); }
            S.pet('n_a_cat', yx + HHY(y) * 0.1, yy + 10, 0.34, { act: 'groom', spdK: 0.2, face: 1 });
            if (Gt('j')) { lie('j', X('j'), y); thick(X('j'), y); S.prop(OBJ('two_sake_jars'), 700, 646, { wk: 0.42 }); } else { lie('j', yx, yy + 22, 1); thin(yx, yy + 22, 0.22); S.prop(OBJ('sealed_sake_open'), yx + HHY(y) * 0.2, yy + 34, { wk: 0.24 }); V.push([yx, '（他擠在彌平爺爺旁邊，抱著空酒瓶。貓睡在兩個人中間。）']); }
            const m = both ? 0 : Gt('t') ? X('o') : X('t');
            if (both) { lie('t', X('t'), y); thick(X('t'), y); lie('o', X('o'), y); thick(X('o'), y); V.push([884, '（兩個人都睡得很暖。中間還是隔著一道牆。）']); }
            else { lie('t', m, y - 4); lie('o', m, y + 12, 1); if (none) { thin(m, y + 10, 0.42); V.push([m, '（兩個人把薄被子疊在一起，背對背，擠在同一間。誰也沒說話。）']); } else { thick(m, y + 10, 0.46); V.push([m, '（隔壁那間空了。兩個人背對背，睡在同一床被子裡。）']); } }
            V.sort((p, r) => p[0] - r[0]); if (V[0]) S.cam(V[0][0], 640); S.sky({ night: 0 }); }, () => { let i = 0; const nx = () => { if (i >= V.length) return S.fade(() => { for (const n of S.z.props.slice()) S.drop(n); S.cam(); }, () => S.end()); const v = V[i++]; S.cam(v[0], 640); S.later(34, () => S.say([nar(v[1])], nx)); }; S.later(20, nx); }); };
        S.later(10, look); }, { quiet: false }) },
      { t: 'talk', _si: 1, map: 'W_R05_05', at: 'center', u: 'n_p_otoku', name: '阿久婆婆', text: '和阿久婆婆說說昨晚的事', lines: [say('阿久婆婆', '這麼多……'), say('阿久婆婆', '城裡的人，還記得我們啊。')] }] });
  Q.add({ id: 'c5_s_impostor', ch: 5, title: '城裡的假商人', desc: '有人在城裡收購炭灰做墨。', reward: { gold: 200, exp: 180 },
    giver: { map: 'hub_city', at: 'center', dx: 200, u: 'n_sagitsune', name: '砂狐', pid: 'sagitsune', need: () => D('c5_m1'), lines: [say('sagitsune', '收炭灰的那個商人，我盯了他三天。'), say('sagitsune', '他每天傍晚都在城東的茶食攤附近晃。你去看看。')] },
    steps: [{ t: 'kill', map: 'hub_city', at: 'east_arrival', dx: -200, n: 3, foes: ['kunoichi', 'kageshinobi'], elite: '假商人', text: '揭穿假商人', acts: [['n_t_human_clerk', '收炭灰的商人', 0, 0]] },
      { t: 'talk', map: 'hub_city', at: 'center', dx: 200, u: 'n_sagitsune', name: '砂狐', pid: 'sagitsune', text: '回報砂狐', lines: [say('sagitsune', '果然是道摩的人。'), say('sagitsune', '……蒼真，我跟你說實話。我不只是商人，我是狐族派在城裡的耳目。'), say('sagitsune', '以後有什麼想打聽的，就來找我。')] }] });
  Q.add({ id: 'c5_s_thunder', ch: 5, title: '雷獸的火', desc: '共灶需要新的火引，雷獸或許能幫忙。', reward: { exp: 160, mat: { jade: 1 } },
    giver: { map: 'W_R05_01', at: 'west_arrival', dx: 160, u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', need: () => F().boss_W_R04_07, lines: [say('fuyuno', '火種就算拿回來，也燒得很弱。'), say('fuyuno', '聽說雷原的雷獸，能點燃任何東西……')] },
    steps: [{ t: 'talk', map: 'W_R04_07', at: 'west_arrival', dx: 160, name: '雷獸', pid: 'raiju', text: '回雷原向雷獸求火', lines: [say('raiju', '火？……人類真會使喚。'), say('raiju', '（雷獸輕輕吐出一道雷，落在你手中的炭上。炭，亮了。）'), say('raiju', '拿去吧。替我向那些孩子問好。')] },
      { t: 'talk', map: 'W_R05_01', at: 'west_arrival', dx: 160, u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', text: '把雷火帶回共灶', lines: [say('fuyuno', '好亮的火……'), say('fuyuno', '這把火，我們會好好守著。')] }] });
  Q.add({ id: 'c5_s_kappacoal', ch: 5, title: '河童要炭', desc: '河童長者說，冬天的河太冷了。', reward: { gold: 120, exp: 120 },
    giver: { map: 'W_R02_05', at: 'west_arrival', dx: 120, u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', need: () => F().ch5 && F().kappaFriend, lines: [say('kappa_elder', '恩人，今年冬天特別冷。'), say('kappa_elder', '炭里的炭最好。能幫我們換一些嗎？我們用河裡的寶石換。')] },
    steps: [{ t: 'talk', map: 'W_R05_01', at: 'center', dx: 120, u: 'n_jinzo', name: '甚藏', pid: 'jinzo', text: '到炭里換炭', lines: [say('jinzo', '河童要炭？哈哈，河童也會冷啊。'), say('jinzo', '拿去吧。替我跟河童說，下次炭里的孩子去河邊玩，別拉他們的腳。')] },
      { t: 'talk', map: 'W_R02_05', at: 'west_arrival', dx: 120, u: 'n_t_kappa_mentor', name: '河童長者', pid: 'kappa_elder', text: '把炭交給河童長者', lines: [say('kappa_elder', '暖和！'), say('kappa_elder', '告訴炭里的人，河童從來不拉孩子的腳。……只拉大人的。')] }] });
  Q.add({ id: 'c5_after', ch: 5, main: true, postBoss: true, silent: true, title: '後日談・火祭', need: () => F().boss_W_R05_07, reward: { exp: 200 },
    steps: [{ t: 'cut', map: 'W_R05_01', lines: () => [say('fuyuno', '共灶的火回來了！今晚是火祭！'), C('c5_truth') === 'truth' ? say('oni_keeper', '（權太站在灶前，和村人一起添柴。）') : say('fuyuno', '……權太沒有回來。灶前，空了一個位置。'), ...丸('火的味道……很暖。')] },
      { t: 'cut', home: 1, map: 'hub_shrine', get text() { return G.SC.id === 'hub_shrine' ? '看看鳥居外的人影' : '和小雪一起回神社'; }, lines: [...雪('（深夜，神社外傳來腳步聲。）', '……蒼真，有人來了。很多人。'), say('kurofu|黑符陰陽師', '把守珠的巫女交出來。'), ...蒼('……休想。')] },
      /* r3.796.0：黑符陰陽師要的是小雪——敵人衝著她去，她撐著結界；畫面上方是小雪的安危和剩餘秒數（356 ritual 守護模式） */
      { t: 'fn', map: 'hub_shrine', at: 'center', text: '守住神社', run: (q, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.ritual({ map: 'hub_shrine', at: 'xue_stand', cam: 1.5, guard: 1, dur: 40, hitDmg: 4, foes: ['kuroonmyo', 'kageshinobi'], maxN: 5, every: 420, pose: 'gate_hold', marks: [], shards: false, inflow: false, fin: 'calm',
          sigK: 0.7, sigA: 0.8, tint: '200,225,255', sfx: ['fx_foeorb', 'dark', '90,70,110', 0.9], intro: [...雪('他們的目標是我……蒼真！')],
          title: '守住神社', sub: '黑符陰陽師要的是小雪', barLabel: '小雪', failTitle: '小雪被抓走了', doneTitle: '黑符陰陽師退了',
          lines: { hit: '……！結界……撐不住了……', near: '他們衝著小雪去了！' } }, done); } },
      { t: 'talk', map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', text: '確認小雪平安', lines: [...雪('……謝謝你。', '他們說的「器之爐」……是要把我放進去煉。', '蒼真，我是不是……很危險的東西？'), ...蒼('妳是小雪。就這樣。')] }] });
  Q.add({ id: 'c5_b_forge', ch: 5, boss: true, postBoss: true, title: '鬼王的爐', desc: '鬼王想用祖先的火，替鬼族重新打一把刀。', reward: { gold: 260, exp: 260, item: [5, 3], aff: () => C('c5_blade') === 'thin' ? ['crit', 'critD'] : C('c5_blade') === 'thick' ? ['atk', 'atk'] : null },
    giver: { map: 'W_R05_07', at: 'center', u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', need: () => F().boss_W_R05_07, lines: [say('gonroku', '我是城裡的鬼鍛冶權六。鬼王大人要我替他打一把刀。'), say('gonroku', '材料在爐殿和山門附近。人類，你肯幫鬼打刀嗎？')] },
    steps: [{ t: 'gather', map: 'W_R05_04', text: '收集打刀材料', spots: [{ at: 'west_arrival', dx: 140, label: '鬼鐵' }, { at: 'center', dx: -100, label: '爐灰' }, { at: 'east_arrival', dx: -140, label: '鬼鐵' }] },
      { t: 'talk', map: 'W_R05_07', at: 'center', u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', text: '把材料交給權六', lines: [say('gonroku', '好材料。'), say('gonroku', '刀打好了，鬼王大人說，第一把給你。'), say('gonroku', '以後到兩岸城東邊找我。傳說中的兵器，我也打得出來。')],
        /* r3.849.0：跟權六一起打刀，打薄或留厚，拿到的刀不一樣 */
        play: (q, nx) => SCENE(q, nx, S => { const L = Lx(Q.sl(q, 1))(), i = L.findIndex(l => /打好的第一把給你/.test(l.text || '')), T0 = L.slice(i < 0 ? 1 : i), 權 = t => say('gonroku', t), 王 = t => say('oniou', t), K = G.NPC.find(n => n && n.name === '鬼鍛冶權六' && n.x > -900) || { x: 836, y: 641 }, ax = K.x - 74, ay = K.y + 10, k = HHY(ay); S.here('鬼王', '鬼鍛冶權六');
          S.star('鬼王', K.x + 190, K.y - 30, { face: -1 }); S.prop(OBJ('hacked_stump'), ax, ay, { wk: 0.62 }); const bar = S.prop(OBJ('oni_iron'), ax, ay - k * 0.2, { wk: 0.42 }); bar.y = ay + 1; bar.bob = -k * 0.24;
          const spark = big => { S.fx('fx_foeorb', 'tal_hit', { x: ax + (Math.random() - 0.5) * 8, y: ay - k * 0.34, size: k * (big ? 0.95 : 0.62), tpf: 2, add: 1, tint: '255,190,110' }); G.AU && G.AU.sfx && G.AU.sfx('hit'); G.SC.shake = Math.max(G.SC.shake || 0, big ? 4 : 2); };
          const beat = (n, gap, cb, each) => { let c = 0; const f = S.every(() => { if (++c % gap) return; const j = c / gap; spark(j % 2); each && each(j / n); if (j >= n) { S.off(f); S.later(16, cb); } }); };
          G.H.x = ax - k * 0.62; G.H.y = ay + 4; G.H.face = 1; K.face = -1;
          S.say([L[0], 權('站著幹嘛？拿錘子。')], () => beat(8, 16, () => S.say([nar('（你和權六輪流敲。鬼王坐在旁邊看，一句話也沒說。）'), 王('……打歪了。'), 權('他第一次打。'), 王('我也是第一次看人類打鬼的刀。')], () =>
            S.ask([權('鐵還紅著。你說，打薄，還是留厚？')], [['打薄一點，要快', [], 'thin'], ['留厚一點，要硬', [], 'thick']], v => { Q.setChoice('c5_blade', v); const im = () => S.drop(bar), blade = () => { const b = S.prop(OBJ('long_sword_bare'), ax, ay + 1, { wk: v === 'thin' ? 0.8 : 0.9 }); b.bob = -k * 0.24; };
              if (v === 'thin') beat(30, 4, () => { im(); blade(); S.say([nar('（敲了幾十下，鐵片薄得像一片葉子。）'), 權('輕。快。別拿去砍石頭。')], fin); }, u => { bar.ah = k * 0.24 * (1 - u * 0.75); bar.aw = k * 0.42 * (1 + u * 0.7); });
              else beat(6, 18, () => { im(); blade(); for (let i2 = 0; i2 < 26; i2++) S.later(i2 * 3, () => { const x = ax + (Math.random() - 0.5) * k * (1 + i2 * 0.22); S.fx('x2_core', 'fx_smoke', { x, y: ay - k * (0.2 + Math.random() * 1.1), size: k * (0.9 + i2 * 0.07), by: 'w', tpf: 5, a: 0.8 }); }); S.later(70, () => S.say([nar('（放進水裡，整個山門都是白煙。）'), 權('硬。砍什麼都不會彎。就是重。')], fin)); }); }))));
          const fin = () => S.say(T0, () => S.end()); }, { quiet: false }) }],
    done() { F().oniSmith = 1; } });

  /* ======================= 第六章　八岐試煉 ======================= */
  Q.add({ id: 'c6_m1', ch: 6, main: true, title: '散落的古約', desc: '找回被撕散的三卷古約。', reward: { exp: 300, gold: 200 }, need: () => F().ch6,
    steps: [{ t: 'talk', map: 'W_R06_01', at: 'center', u: 'n_chogaku', name: '澄岳', pid: 'chogaku', text: '在雲上參道與澄岳會合', lines: [say('chogaku', '須佐之男大人在試煉場等你們。'), say('chogaku', '可是古約少了三卷，試煉場的門開不了。'), say('chogaku', '書庫有第一卷。第二卷流入人間，第三卷按舊約交給了狐族。')] },
      /* r3.849.0：看木牌，照「地、天、人」的順序推書架；推錯全部退回去 */
      { t: 'fn', map: 'W_R06_03', at: 'center', text: '解開書架的機關', run: (q, done) => SCENE(q, done, S => { const st = q.steps.find(x => x._si === 1), ln = i => Lx(st.spots[i].lines || [])(), L2 = ln(2), cut = L2.findIndex(l => /地」之架滑開|書架滑開/.test(l.text || '')), head = cut < 0 ? L2.slice(0, 1) : L2.slice(0, cut), tail = cut < 0 ? L2.slice(1) : L2.slice(cut + 1);
          const K = { h: ['天', 420, 1.2, 'shelf_heaven', 0], e: ['地', 836, 1.2, 'shelf_earth', 1], m: ['人', 1250, 0.62, 'shelf_human', 2] }, P = {}, seen = {}, ORD = ['e', 'h', 'm']; let at = 0, bad = 0; const Y = 648;
          for (const k in K) P[k] = S.prop(OBJ(K[k][3]), K[k][1], Y, { wk: K[k][2] }); S.prop(OBJ('post_gate_sign'), 1034, 640, { wk: 0.62 }); const click = () => { G.AU && G.AU.sfx && G.AU.sfx('heavy'); G.SC.shake = Math.max(G.SC.shake || 0, 3); };
          const slide = (n, y1, cb) => { let i = 0; const y0 = n.y, f = S.every(() => { i++; n.bob = (y1 - y0) * Math.min(1, i / 26); n.jit = Math.sin(i * 1.7) * 1.2; if (i < 26) return; S.off(f); n.y = y1; n.bob = 0; n.jit = 0; click(); cb && cb(); }); };
          const mk = k => S.pt(k, K[k][1], Y + 22, '「' + K[k][0] + '」之架', () => { const push = () => S.ask([nar('（書架底下有兩道磨痕。推得動。）')], [['往後推', [], 1], ['先不要', [], 0]], v => { if (!v) return; S.rm(k); slide(P[k], Y - 30, () => { if (ORD[at] === k) { at++; if (at < 3) return; return S.later(20, open); }
              S.later(14, () => { const back = Object.keys(P).filter(i => P[i].y < Y); back.forEach(i => slide(P[i], Y)); const d = S.prop(OBJ('furnace_ash'), G.H.x, G.H.y, { wk: 0.4, a: 0 }); S.drop(d); S.smoke(G.H.x, G.H.y - 60, 1.3); S.smoke(G.H.x + 14, G.H.y - 30, 1.0); at = 0; bad++; S.later(34, () => S.say([nar('（三座書架喀喀喀地退回原位。灰落了你一頭。）'), say('xue', bad === 1 ? '……它好像不喜歡這樣。' : '要不要再看一次那塊木牌？')], () => { for (const i in K) mk(i); })); }); }); });
            if (seen[k]) return push(); seen[k] = 1; S.say(k === 'm' ? head : ln(K[k][4]), push); }, { obj: null, free: 1 });
          const open = () => { S.cam(836, 560); let i = 0; const f = S.every(() => { i++; const u = i / 90; P.e.cutB = Math.min(0.98, u); P.h.cutB = Math.max(0, Math.min(0.98, u - 0.25)); P.m.cutB = Math.max(0, Math.min(0.98, u - 0.5)); if (i % 12 === 0) { click(); S.fx('x2_core', 'fx_dust', { x: 836, y: Y - 30, size: HHY(Y) * 1.4, by: 'w', tpf: 3, a: 0.6, layer: 'g' }); } if (i < 136) return; S.off(f); for (const k in P) S.drop(P[k]); S.prop(OBJ('silk_letter'), 836, Y - 26, { wk: 0.4 }); S.fx('fx_common', 'skill_light_glyph_a', { x: 836, y: Y - 80, size: HHY(Y) * 1.3, by: 'h', tpf: 4, add: 1 });
            S.say([nar('（三座書架一座一座沉了下去。「地」之架的後面，露出一卷古約。）')].concat(tail), () => { S.cam(); S.end(); }); }); };
          S.say(Q.sl(q, 1), () => { for (const k in K) mk(k); S.pt('s', 1034, 662, '牆上的舊木牌', () => S.say([nar('（牆上掛著一塊舊木牌。）'), ...蒼('「地先載之，天後覆之，人立其中。」'), say('xue', '……後面那句，寫得特別小。')]), { obj: null, free: 1 }); }); }), spots: [{ at: 'west_arrival', dx: 160, label: '「天」之架' }, { at: 'center', label: '「地」之架' }, { at: 'east_arrival', dx: -160, label: '「人」之架', lines: [say('soma', '（書架滑開，露出第一卷古約。）'), say('soma', '「八岐者，食立約者之過，以為封。」')] }] },
      { t: 'talk', map: 'hub_city', at: 'center', dx: -60, dy: -60, u: 'n_fumiya', name: '文也', pid: 'fumiya', text: '回城找文也', lines: () => [say('fumiya', '共岸水閘下的那卷，我研究完了！'), say('fumiya', '那正是古約的第二卷：「器者，承珠之重，以身為鎖。」'), say('fumiya', '意思是——守珠者用自己的身體，當寶珠的鎖。'), D('c2_s_box') ? say('fumiya', '還好你當時把它帶回來了。') : say('fumiya', '……幸好我自己去撈了一趟。差點淹死。')] },
      { t: 'talk', map: 'W_R03_07', at: 'center', dx: -80, u: 'n_t_fox_elder', name: '狐族長者', pid: 'fox_elder', text: '到狐路的鳥居坂', lines: [say('fox_elder', '第三卷，狐族替神社保管了三百年。'), say('fox_elder', '九尾大人說，該交給守珠者的守護者了。'), say('soma', '（卷末寫著：「器滿之日，珠成神，器歸無。」）'), ...雪('……器歸無。')] }] });
  Q.add({ id: 'c6_m2', ch: 6, main: true, after: 'c6_m1', title: '關宿的避難者', desc: '道摩引發山崩，旅人被困在山路上。', reward: { exp: 280, gold: 180 },
    steps: [{ t: 'talk', map: 'Q_post_seki', at: 'center', dx: 140, u: 'n_t_human_carrier', name: '挑夫太吉', pid: 'takichi', text: '到關宿驛站找到受困的旅人', lines: [say('takichi', '山崩了！路全斷了，後面還有十幾個人！'), say('takichi', '黑衣人在山上放火符……他們說，是要「斷了守珠者的退路」。')] },
      /* r3.796.0：太吉帶著受困的旅人真的走過古道；放火符的人沿路丟火符（地上先出橘色預警圈再燒起來，隊伍會停）；僧兵兩次攔路，第二次帶「黑符的僧兵」（356 convoy＋strikes fire） */
      { t: 'fn', map: 'Q_road_pine', at: 'center', text: '護送旅人走松林古道，擊退放火符的人', run: (q, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.convoy({ map: 'Q_road_pine', path: ['west_arrival', 'center', 'east_arrival'], speed: 0.68, title: '護送旅人', sub: '放火符的人就在山上', barLabel: '旅人安危', failTitle: '旅人們被衝散了', hitOrb: ['x2_core', 'fx_dust'],
          members: [{ u: 'n_t_human_carrier', name: '挑夫太吉', pid: 'takichi', off: 0, dy: 8, lead: 1 }, { u: 'n_t_human_townswoman', name: '旅人', off: 0.6, dy: -14 }, { u: 'n_t_human_elder', name: '旅人', off: 1.1, dy: 16 }, { u: 'n_handcart_porter', name: '旅人', off: 1.7, dy: -6 }],
          strikes: { kind: 'fire', every: 280, warn: 60, dmg: 0.07 },
          ambush: [{ at: 0.3, foes: ['sohei', 'komaishi'], n: 4, side: 'front', title: '放火符的人', sub: '僧兵擋在路上' }, { at: 0.7, foes: ['sohei', 'komaishi'], n: 4, elite: 1, title: '黑符的僧兵', sub: '火符就是他放的' }],
          lines: { start: '大家跟緊！別往山邊靠！', wait: '大俠！我們跟不上了！', low: '有人被燒到了！', strike: '火符！停下來，別過去！', end: '過了這段……就看得到城了。' } }, done); } },
      { t: 'talk', map: 'hub_city', at: 'west_arrival', dx: 200, u: 'n_t_human_carrier', name: '挑夫太吉', pid: 'takichi', text: '把旅人平安帶回城', lines: [say('takichi', '到了……真的到了。'), say('takichi', '這份恩情，我挑一輩子的擔子也還不完。')] }] });
  Q.add({ id: 'c6_m3', ch: 6, main: true, after: 'c6_m2', title: '承認之心', desc: '八岐吞食立約者的過錯。試煉前，要先面對自己。', reward: { exp: 300, gold: 200 },
    steps: [{ t: 'choice', map: 'W_R06_05', at: 'center', u: 'n_chogaku', name: '澄岳', pid: 'chogaku', key: 'c6_confess', text: '在試煉場前，承認一個過錯嗎？', lines: () => [say('chogaku', '試煉場的規矩：進門前，說出你這一路上做錯的一件事。'), say('chogaku', '說了，八岐吞下的「過」就少一分。不說……'),
      C('c5_truth') === 'silence' ? say('soma', '（你想起被帶走的權太。）') : C('c2_stone') === 'east' ? say('soma', '（你想起搬走的河童。）') : say('soma', '（你想起那張沒有告訴小雪的符。）')],
      opts: [{ label: '承認', v: 'confess', lines: () => [C('c5_truth') === 'silence' ? say('soma', '我讓一個無辜的鬼，替別人頂了罪。') : say('soma', '我有事瞞著小雪。'), ...雪('……蒼真。'), say('chogaku', '好。門開了。')] },
        { label: '不承認，我沒有做錯', v: 'deny', lines: [say('chogaku', '……也罷。門會開，但八岐會更強。'), ...丸('……')] }] }] });
  Q.add({ id: 'c6_m4', ch: 6, main: true, after: 'c6_m3', title: '八岐大蛇', desc: '雲海展望台，八岐的封印正在崩解。', reward: { exp: 150 },
    steps: [{ t: 'goto', map: 'W_R06_07', text: '前往雲海展望台', lines: [say('susanoo', '（雲海裡浮出八個蛇頭。一個高大的男人，擋在你們面前。）'), say('susanoo', '我是須佐之男。三百年前，是我把牠鎖在這裡的。'), say('susanoo', '道摩撕了古約，鎖鬆了。……這一次，跟我一起打。')],
      /* r3.849.0：開打前先拉住兩條快斷的封印繩 */
      play: (q, nx) => SCENE(q, nx, S => { const L = Lx(Q.sl(q, 0))(), i = L.findIndex(l => /斷開一截/.test(l.text || '')) + 1, 須 = t => say('susanoo', t), k = HHY(560);
        /* 八個蛇頭：從展望台外面的雲海探上來，下半截被地面擋住 */
        const EDGE = 440, SU = S.star('須佐之男', 700, 575, { face: 1 }); S.here('須佐之男');
        const HD = [['water', 610, 2.0, 1], ['gold', 800, 2.1, 1], ['fire', 985, 2.0, -1], ['poison', 1150, 2.0, -1], ['gold', 530, 2.9, 1], ['fire', 715, 3.1, 1], ['poison', 925, 3.0, -1], ['water', 1095, 2.9, -1]].map(([c, x, z, d], j) => S.pet('b_orochi', x, j < 4 ? 426 : 430, z, { act: 'orochi_head_' + c + '_right3q', face: d, noSh: 1, ph: j * 330, spdK: 0.7, clipY: EDGE, rot: -0.42, up: j < 4 ? 62 : -34 }));
        S.every(() => HD.forEach((n, j) => { n.z = n.up + Math.sin(S.t * 0.026 + j * 1.7) * 16; n.rot = -0.42 + Math.sin(S.t * 0.019 + j * 1.1) * 0.1; if (S.t % 48 === j * 6) S.fx('x2_core', 'fx_smoke', { x: n.x + (Math.random() - 0.6) * n.face * 90, y: EDGE - 6, size: k * (1.5 + Math.random()), by: 'w', tpf: 9, a: 0.62 }); }));
        S.line('a/p/objs/silk_line.webp', () => [(SU.n || {}).x + 22, 575 - k * 0.52], () => [HD[6].x - 60, EDGE - k * 0.7 + Math.sin(S.t * 0.05) * 5], { th: 0.08 });
        /* 繩子：從木樁一路拉進雲裡；沒綁好會往外滑 */
        const rope = (x, y, dx) => { const r = { x, y, ok: 0 }; S.prop(OBJ('gate_post_rope'), x, y, { wk: 0.36 }); r.ln = S.line('a/p/objs/silk_line.webp', () => [x, y - k * 0.5], () => [x + dx + (r.ok ? 0 : Math.sin(S.t * 0.4) * 9), y - k * 2.1 + (r.ok ? 0 : Math.cos(S.t * 0.33) * 7)], { th: 0.1 }); return r; }, A = rope(330, 500, -150), B = rope(1270, 510, 90);
        const tie = (r, o, cb) => S.guard(Object.assign({ p: [r.x + 26, r.y + 26], caster: false, channel: 1, keepHero: 1, foes: ['nozuchi', 'nozuchi', 'mizuchi'], foeHp: 0.5, maxN: 3, every: 300, elite: false, sigil: false, aura: false, inflow: false, shards: false, marks: [], fin: 'plain', sfx: ['fx_foeorb', 'dark', '80,60,120', 1.0], lines: { near: '蛇的影子靠過來了！', far: '繩子要滑走了，快回去！', hit: '別鬆手！' } }, o), () => { r.ok = 1; S.fx('fx_seal_big', 'mend', { x: r.x, y: r.y - k * 0.4, size: k * 1.8, by: 'w', tpf: 3, add: 1 }); cb(); });
        const slots = (G.PARTY && G.PARTY.slots ? G.PARTY.slots() : []).filter(Boolean), who = slots.find(p => ['shiro', 'hayate', 'kuzuha', 'shion'].includes(p));
        const HELP = { shiro: [nar('（白丸咬住了繩尾。）'), ...丸('唔唔唔！'), ...蒼('你說什麼？'), ...丸('……唔！')], hayate: [say('hayate', '你拉！我飛過去繞一圈！')], kuzuha: [say('kuzuha', '繩子交給我綁。你手邊那隻，先打掉。')], shion: [say('shion', '我會打船結！越拉越緊的那種！')] };
        S.cam(760, 470); S.say(L.slice(0, i || L.length), () => { S.cam(560, 520); S.later(20, () => S.say([須('還有兩條！左邊那條，幫我拉住！我放不開手！')], () => { S.cam(); S.pt('l', A.x + 26, A.y + 30, '左邊的封印繩', () => { S.rm('l'); S.say([nar('（繩子一直往外滑。雲裡面，有東西在拉另外一頭。）'), ...蒼('……力氣真大。')], () => tie(A, { dur: 15, title: '拉住左邊的繩子', sub: '站在繩子旁邊綁好', barLabel: '左邊的繩子', doneTitle: '左邊綁好了' }, () => S.say([須('好！右邊！')], () =>
          S.pt('r', B.x - 20, B.y + 30, '右邊的封印繩', () => { S.rm('r'); S.say(HELP[who] || [say('xue', '我也來！……我抓到了！')], () => tie(B, { dur: 11, title: '拉住右邊的繩子', sub: '站在繩子旁邊綁好', barLabel: '右邊的繩子', doneTitle: '兩條都綁好了' }, () => { S.cam(836, 520); S.say([須('三百年，這幾條繩子，都是我一個人在拉。'), say('xue', '今天不是。'), 須('……嗯。今天不是。')].concat(i ? L.slice(i) : []), () => { S.cam(); S.end(); }); })); }, { obj: null, free: 1 })))); }, { obj: null, free: 1 }); })); }); }) }] });
  Q.bossMod.W_R06_07 = () => C('c6_confess') === 'confess' ? { hp: 0.85, msg: '八岐吞下的「過」少了，頭變小了' } : C('c6_confess') === 'deny' ? { hp: 1.15, atk: 1.1, msg: '八岐吞下了你的謊言' } : null;
  Q.add({ id: 'c6_s_crane', ch: 6, title: '迷路的仙鶴', desc: '雲海展望台附近，有一隻找不到路的仙鶴。', reward: { gold: 180, exp: 200 },
    giver: { map: 'W_R06_01', at: 'east_arrival', dx: -140, u: null, name: '仙鶴', pid: 'crane', lines: [say('crane', '（一隻白鶴拖著受傷的翅膀，在參道邊打轉。）'), ...丸('牠說牠的窩在書庫的屋頂上。')] },
    /* r3.849.0：牠自己走，你陪著；前面有妖怪牠就不肯動 */
    mig: { v: 1, m: [0] },
    steps: [{ t: 'fn', _si: 'n0', map: 'W_R06_01', at: 'east_arrival', text: '跟著白鶴往上走', run: (q, done) => SCENE(q, done, S => { const n = CRANE(S, 1382, 690); S.lead(n, [[1440, 690, 26, () => { n.face = -1; }], [1520, 688, 22, () => { n.face = -1; }], [1600, 686]], { spd: 0.95, far: 3.6 }, () => S.off2(n, 1, () => S.end(), 0.8)); }, { quiet: false }) },
      { t: 'fn', _si: 'n1', map: 'W_R06_02', at: 'center', text: '陪白鶴走過石橋', run: (q, done) => SCENE(q, done, S => { const n = CRANE(S, 236, 740), stop = f => () => { n._pause = 1; n.moving = 0; f(() => { n._pause = 0; }); }; let wind = 0;
        S.every(() => { if (wind && S.t % 9 === 0) S.fx('b_kama', 'kama_wind_lane', { x: G.H.x + (Math.random() - 0.3) * 620, y: 610 + Math.random() * 230, size: 150 + Math.random() * 130, by: 'w', tpf: 3, a: 0.42 }); });
        const F6 = ['inugami', 'ittan', 'satori'];
        S.lead(n, [[330, 742, 24, () => { n.face = -1; }], [470, 744, 0, stop(go => { n.pet.k = 1.5; n.fz = 2; S.later(16, () => S.say([nar('（白鶴停住了，把頭藏進翅膀裡。）'), ...蒼('前面有東西？你等我一下。')], () => S.fight('擋路的妖怪', [{ t: F6.slice(0, 2), n: 4 }], () => { n.pet.k = 1.9; n.fz = 5; let i = 0; const f = S.every(() => { i++; if (i % 16 === 0) n.face = -n.face; if (i < 64) return; S.off(f); S.say([nar('（白鶴伸出頭，左看看，右看看，才肯再走。）')], go); }); }))); })],
          [640, 746, 20, () => { n.face = -1; }], [800, 748, 0, stop(go => { wind = 1; n.pet.k = 1.5; n.fz = 2; S.later(50, () => S.ask([nar('（橋上的風很大。白鶴壓低身體，一步都不敢動。）')], [['站到牠旁邊擋風', [], 1], ['蹲下來等牠', [], 2]], v => {
            if (v === 1) { G.H.x = n.x + HHY(748) * 0.62; G.H.y = 744; G.H.face = -1; S.say([nar('（你走到風吹來的那一邊。牠貼著你的腿，一步一步過去了。）')], () => { let t = 0; n.pet.k = 1.9; n.fz = 5; const f = S.every(() => { t++; const v2 = 0.8; n.x += v2; n.moving = 1; n.face = 1; G.H.x = n.x + HHY(748) * 0.55; G.H.y = 744; if (t < 150) return; S.off(f); wind = 0; go(); }); }); return; }
            let t = 0; const f = S.every(() => { t++; if (t === 130) wind = 0; if (t < 180) return; if (t < 300) { n.x += 0.9; n.moving = 1; n.face = 1; n.pet.k = 1.9; n.fz = 5; return; } S.off(f); n.moving = 0; n.face = -1; S.say([nar('（等了很久。風停了一下，牠自己走了過去，然後很得意地看著你。）')], go); }); })); })],
          [1160, 748, 0, stop(go => { S.go(n, G.H.x - (G.H.face || 1) * HHY(748) * 0.6, G.H.y + 2, () => { n.face = G.H.x < n.x ? -1 : 1; S.say([nar('（這次牠沒有藏頭。牠躲到你後面，用嘴推了推你的背。）'), ...蒼('知道了，知道了。')], () => S.fight('又有妖怪擋路', [{ t: F6.slice(1), n: 5 }], go)); }, 2.4); })],
          [1400, 744, 18, () => { n.face = -1; }], [1590, 742]], { spd: 0.95, far: 3.8 }, () => S.off2(n, 1, () => S.end(), 0.8)); }) },
      { t: 'fn', _si: 0, map: 'W_R06_03', at: 'center', text: '送白鶴回書庫的屋梁', lines: [say('soma', '（仙鶴回到窩裡，叼出一枚發光的鶴羽送給你。）')], run: (q, done) => SCENE(q, done, S => { const n = CRANE(S, 230, 756), mate = S.pet('b_enno', 910, 270, 1.8, { act: 'enno_ao_wing_guard', fz: 5, foot: 9.5, face: -1, noSh: 1 });
        S.lead(n, [[420, 756, 24, () => { n.face = -1; }], [640, 752, 20, () => { n.face = -1; }], [800, 748]], { spd: 1.0, far: 3.8 }, () => { n.act = 'enno_ao_glide'; n.fz = undefined; n.foot = 0; n._fly = 1; n.noSh = 1; S.cam(836, 380); let t = 0; const x0 = n.x, y0 = n.y, f = S.every(() => { t++; const u = Math.min(1, t / 150), e = u * u * (3 - 2 * u); n.x = x0 + (822 - x0) * e + Math.sin(u * 9) * 26 * (1 - u); n.y = y0; n.z = (y0 - 271) / G.SC.depth(y0) * e; if (u < 1) return; S.off(f); n.y = 271; n.z = 0; n.act = 'enno_ao_wing_guard'; n.fz = 5; n.foot = 9.5; n.face = 1; n.pet.k = 1.8; S.later(20, () => S.say(Q.sl(q, 0), () => { S.cam(); S.end(); })); }); }); }, { quiet: false }) }] });
  /* 受傷的白鶴：收著翅膀，一拐一拐地走 */
  const CRANE = (S, x, y) => { const n = S.pet('b_enno', x, y, 1.9, { act: 'enno_ao_wing_guard', fz: 5, foot: 9.5, face: 1, shk: 0.8 }); S.every(() => { if (n._fly) { n.rot = 0; return; } if (n.moving) { n.z = Math.abs(Math.sin(S.t * 0.11)) * 6; n.rot = Math.sin(S.t * 0.11) * 0.06; } else { n.z = 0; n.rot = 0; } }); return n; };
  DECO({ map: 'W_R06_01', when: () => !Q.state('c6_s_crane'), pets: [['b_enno', 1382, 688, 1.9, { act: 'enno_ao_wing_guard', fz: 5, foot: 9.5, face: -1, shk: 0.8 }]], tick: L => { if (Q.state('c6_s_crane')) { for (const n of L) n.x = -5000; } else L[0].z = Math.abs(Math.sin(G.t * 0.05)) * 3; } });
  /* 回廊裡的空盔甲：裡面有一點火；事情了結以後倒在原地 */
  const ARMOR = []; DECO({ map: 'W_R06_04', when: () => D('c6_m2'), pets: [['yomigun', 1362, 734, 1.0, { act: 'idle', spdK: 0.25, face: -1 }]], tick: L => { const n = ARMOR[0] = L[0]; if (Q.isDone('c6_s_warrior') && !n._down) { n.lie = 1; n._down = 1; } if (n._down) return; if (G.t % 24 === 0 && G.QSTAGE) { const k = HHY(n.y); G.QSTAGE.play('fx_foeorb', 'fire', { x: n.x - k * 0.04, y: n.y - k * 0.86, size: k * (F().c6armDim ? 0.16 : 0.3), by: 'h', tpf: 6, add: 1, a: F().c6armDim ? 0.45 : 0.85, tint: '150,190,255' }); } } });
  Q.add({ id: 'c6_s_warrior', ch: 6, title: '無名武士', desc: '雲海迴廊有一具不肯倒下的武士骸骨。', reward: { exp: 240, item: [6, 3] },
    giver: { map: 'W_R06_04', at: 'east_arrival', dx: -160, u: null, name: '無名武士', pid: 'nameless_samurai', lines: [say('nameless_samurai', '（盔甲裡傳來低語。）……我在等一個人。'), say('nameless_samurai', '三百年前，他說會回來。……他叫須佐之男。')] },
    need: () => D('c6_m2'),
    steps: [{ t: 'talk', map: 'W_R06_07', at: 'west_arrival', dx: 160, u: null, name: '須佐之男', pid: 'susanoo', text: '把武士的話帶給須佐之男', lines: [say('susanoo', '……他還在等？'), say('susanoo', '那是我的部下。我答應過他，打完八岐就回去。'), say('susanoo', '……我食言了。三百年。')] },
      { t: 'talk', map: 'W_R06_04', at: 'east_arrival', dx: -160, name: '無名武士', pid: 'nameless_samurai', text: '回報無名武士',
        /* r3.849.0：說對那一晚的話，他才相信 */
        play: (q, nx) => SCENE(q, nx, S => { const L = Lx(Q.sl(q, 1))(), 武 = t => say('nameless_samurai', t), i = L.findIndex(l => /盔甲慢慢倒下/.test(l.text || '')), A = ARMOR[0]; let dim = 0; S.here('無名武士'); if (A) { const k = HHY(A.y); if (Math.abs(G.H.x - A.x) < k * 0.9) { G.H.x = A.x - k * 1.15; G.H.y = Math.max(G.H.y, A.y + 6); } G.H.face = A.x > G.H.x ? 1 : -1; A.face = -G.H.face; }
          const ask = first => S.ask((first ? [武('又有人說，是須佐之男叫他來的。')] : []).concat([武('那你說。那一晚，他最後跟我說了什麼？')]), [['「等我回來，換你請客。」', [武('…………哈。'), 武('是他。這種話，只有他說得出來。')], 1], ['「守好這裡，別讓任何人過去。」', [武('這種話，誰都會說。'), nar('（盔甲裡的火暗了一點。）')], 2], ['「你是我最好的部下。」', [武('……他要是會說這種話，我還用等三百年？')], 3]], v => { if (v !== 1) { if (v === 2) { dim++; F().c6armDim = 1; } return S.later(10, () => ask(0)); }
            F().c6armDim = 0; const J = S.prop(OBJ('two_sake_jars'), (A ? A.x : 1362) - 52, (A ? A.y : 736) + 14, { wk: 0.5 }); S.smoke(J.x, J.y, 0.4); S.say(L.slice(0, i < 0 ? L.length : i), () => { if (A) { A.act = 'death'; A.spdK = 0.7; A.ph = -G.t * 16.7 * 0.7; A._down = 1; } G.SC.shake = 3; S.later(56, () => S.say(i < 0 ? [] : L.slice(i), () => S.end())); }); });
          ask(1); }, { quiet: false }), lines: [say('nameless_samurai', '大人……他記得我？'), say('nameless_samurai', '（盔甲慢慢倒下。裡面，留下一張刀譜殘頁。）')] }] });
  Q.add({ id: 'c6_s_umbrella', ch: 6, title: '傘妖搬家', desc: '城裡的傘妖想住到神社的屋簷下。', reward: { gold: 150, exp: 160 },
    giver: { map: 'hub_city', at: 'east_arrival', dx: -260, u: null, name: '傘妖', pid: 'kasaobake', need: () => F().foxFriend || F().kappaFriend, lines: [say('kasaobake', '（一把破傘跳到你面前。）聽說神社願意收留妖怪？'), say('kasaobake', '我也想去。可是我的骨頭斷了一根……')] },
    steps: [{ t: 'talk', map: 'hub_city', at: 'center', dx: 200, dy: 40, u: 'n_t_human_townswoman', name: '染布的阿紺', pid: 'okon', text: '請阿紺修傘', lines: [say('okon', '傘妖？……修傘我會。'), say('okon', '（阿紺換了一根竹骨，又糊了一層新紙。）好了。很漂亮。')] },
      { t: 'talk', map: 'hub_city', at: 'east_arrival', dx: -260, name: '傘妖', pid: 'kasaobake', text: '告訴傘妖可以搬家了', lines: [say('kasaobake', '新衣服！'), say('kasaobake', '我要去神社！謝謝你，人類！')] },
      /* r3.849.0：下雨了，牠撐在你頭上，一路陪牠走到神社；路上想幫誰都可以，不幫也可以直接走 */
      { t: 'fn', _si: 'n0', map: 'hub_city', at: 'west_arrival', text: '陪傘妖走到神社', run: (q, done) => { const me = q.steps.findIndex(x => x._si === 'n0'); G.QSTAGE && G.QSTAGE.tick(() => { if (STP(q.id) !== me) return false; if (G.SC.id === 'hub_shrine') { G.STORY.later(6, () => { if (STP(q.id) === me) done(); }); return false; } if (G.SC.id !== 'hub_city') return false; });
        SCENE(q, () => { }, S => { const 傘 = t => say('kasaobake', t); S.sky({ rain: 1 }); KASA.lift = 0.86; S.onEnd(() => { KASA.lift = 0; });
          const KD = S.who('n_renta', '小孩', 812, 742, { face: -1 }), CT = S.pet('n_a_cat', 560, 652, 0.5, { act: 'idle', face: 1 }), MG = S.who('n_t_human_guard', '巡檢孫六', 300, 640, { pid: 'magoroku', face: 1 }), k = HHY(640);
          const off = (x, y, cb) => { KASA.hold = 1; S.walk(KASA.h, x, y, cb, 2.2); }, back = () => { KASA.hold = 0; }; let first = 0;
          S.every(() => { const n = KASA.h.n; if (!first && n && S.t > 50) { first = 1; S.say([傘('那邊有人沒帶傘。……我可以去一下嗎？')]); } });
          const over = (n, x, y) => { n.x = x; n.y = y + 1; };
          S.pt('k', 812, 756, '沒帶傘的小孩', () => { S.rm('k'); off(812, 743, () => { const n = KASA.h.n; let on = 1; const f = S.every(() => { if (on && KD.n && n) { over(n, KD.n.x, KD.n.y); n.z = k * 0.62; n.st = 'idle'; } }); S.walk(KD, 700, 598, () => { on = 0; S.off(f); if (n) n.z = 0; S.say([nar('（傘妖撐在他頭上，把他送到屋簷下。）'), say('小孩', '傘會走路！'), 傘('傘本來就會走路！')], back); }, 1.5); }); }, { obj: null, kind: 'talk' });
          S.pt('c', 560, 664, '淋雨的貓', () => { S.rm('c'); off(560, 653, () => { const n = KASA.h.n; let t = 0; const f = S.every(() => { if (n) { over(n, 560, 652); n.z = k * 0.18; n.st = 'idle'; } if (++t === 40) { CT.act = 'groom'; CT.spdK = 0.3; } if (t < 90) return; S.off(f); S.say([nar('（貓鑽到傘底下，縮成一團。）'), 傘('牠睡著了……怎麼辦……我不敢動……')], () => S.later(80, () => { CT.act = 'stretch'; CT.spdK = 1; S.later(60, () => { CT.act = 'walk'; S.off2(CT, 1, null, 2.6); if (n) n.z = 0; back(); }); })); }); }); }, { obj: null, kind: 'look' });
          S.pt('m', 300, 654, '巡檢孫六', () => { S.rm('m'); off(344, 640, () => { if (KASA.h.n) KASA.h.n.face = -1; S.say([say('巡檢孫六', '……妖怪？'), 傘('傘。'), say('巡檢孫六', '……傘。')], () => { const n = KASA.h.n; let t = 0; if (n) n.z = k * 0.66; S.walk(MG, 344, 641, () => { const f = S.every(() => { if (n) { over(n, 344, 640); n.z = k * 0.66; n.st = 'idle'; } if (++t < 50) return; S.off(f); S.say([nar('（他站了進來。）')], () => S.later(40, () => { if (n) n.z = 0; back(); S.walk(MG, 200, 602, null, 1.0); })); }); }, 0.9); }); }); }, { obj: null, kind: 'talk' }); }, { quiet: false }); } },
      { t: 'fn', _si: 'n1', map: 'hub_shrine', at: 'xue_stand', text: '帶傘妖去見小雪', run: (q, done) => SCENE(q, done, S => { const 傘 = t => say('kasaobake', t); let on = 0; S.sky({ rain: 1 }); KASA.lift = 0.86; const X = G.NPC.find(n => n && n.name === '小雪' && n.x > -900), x = X ? X.x : 880, y = X ? X.y : 560;
        S.pt('x', x, y + 14, '小雪', () => { if (on) return; on = 1; S.rm('x'); KASA.hold = 1; S.walk(KASA.h, x + (G.H.x < x ? -1 : 1) * 62, y + 22, () => S.say([say('xue', '歡迎！這邊不會漏，我昨天才補過。'), 傘('那……我住在這裡，要做什麼？'), say('xue', '下雨的時候，去門口站一下就好。'), 傘('就這樣？'), say('xue', '沒帶傘的人看到你，會很高興的。'), 傘('……我現在就去站！')], () => S.walk(KASA.h, 606, 566, () => { S.say(Lx(ifp('shiro', '……別滴到我。'))(), () => S.end()); }, 2.6)), 2.0); }, { obj: null, kind: 'talk' }); }, { quiet: false }) }],
    done() { F().karakasaHome = 1; kNew = 1; G.STORY.later(2, () => G.QSTAGE && G.QSTAGE.decoRe && G.QSTAGE.decoRe('hub_shrine')); } });
  const KASA = MATE({ name: '傘妖', pid: 'kasaobake', pet: ['karakasa', 0.8, { idle: 'idle', run: 'walk' }], gap: 0.7, maps: ['T_kawagishi', 'hub_city', 'hub_shrine'], when: () => STP('c6_s_umbrella') >= 2 });
  /* 住進神社以後：神社有時候下雨（四次大約一次；搬進來那天一定下），牠就站在鳥居旁邊 */
  let kRain = 0, kNew = 0; DECO({ map: 'hub_shrine', when: () => { if (!F().karakasaHome) return false; kRain = kNew || Math.random() < 0.25; kNew = 0; if (!kRain && G.MAPFX && G.MAPFX.rainAt === 'hub_shrine') G.MAPFX.sky(null); return kRain; }, pets: [['karakasa', 606, 566, 0.8, { act: 'idle', face: 1 }]],
    tick: () => { const M = G.MAPFX; if (kRain && M && M.sky && M.rainAt !== 'hub_shrine' && !M.nt && !G.QSTAGE.Z) M.sky({ rain: 1 }); } });
  Q.add({ id: 'c6_after', ch: 6, main: true, postBoss: true, silent: true, title: '後日談・古約', need: () => F().boss_W_R06_07, reward: { exp: 220 },
    steps: [{ t: 'cut', map: 'W_R06_07', lines: [say('susanoo', '八岐睡了。……這一次，大概能睡一百年。'), say('susanoo', '道摩要的不是八岐。他撕古約，是為了讀守珠者的那一段。'), say('susanoo', '他想成為新的器。不，他想成為「珠成神」的那個神。'), ...雪('……那原本的器呢？'), say('susanoo', '「器歸無」。')] },
      { t: 'cut', home: 1, map: 'hub_shrine', text: '和小雪一起回神社', lines: () => [...雪('蒼真。古約的事……請你先不要告訴大家。'), C('c6_confess') === 'confess' ? say('soma', '（你想起在試煉場說過的話。）……我不會再瞞妳任何事。') : say('soma', '……好。'), ...雪('謝謝。')] }] });
  Q.add({ id: 'c6_b_sword', ch: 6, boss: true, postBoss: true, title: '斬蛇劍的試煉', desc: '須佐之男想看看你能不能承受他的劍。', reward: { gold: 300, exp: 320, item: [7, 3] },
    giver: { map: 'W_R06_07', at: 'west_arrival', dx: 160, u: null, name: '須佐之男', pid: 'susanoo', need: () => F().boss_W_R06_07, lines: [say('susanoo', '你們很強。可是道摩，比八岐更強。'), say('susanoo', '來，讓我看看你的劍。')] },
    steps: [{ t: 'kill', map: 'W_R06_05', at: 'center', n: 6, foes: ['sohei', 'nurikabe', 'komaishi'], elite: '須佐之男的影武者', text: '通過斬蛇劍的試煉' },
      { t: 'talk', map: 'W_R06_07', at: 'west_arrival', dx: 160, name: '須佐之男', pid: 'susanoo', text: '回報須佐之男', lines: [say('susanoo', '……還不錯。'), say('susanoo', '天上的雲裡，有我留下的神殿。哪天你準備好了，就上來找我。'), say('susanoo', '還有——出雲有一個陰陽師，你遲早要見他。他叫晴明。')] }] });

  /* r3.848.0：假景綱站在燈下 */
  DECO({ map: 'hub_city', when: () => { const s = (G.SAVE.data.qs || {}).c7_m1; return !!(s && !s.done && s.s === 2); }, props: [['a/p/objs/obj_lantern_pole_on.webp', 860, 268, { wk: 0.5 }]] });
  /* 八岐的圖是身體和八顆頭分開的，這裡拼起來：後排四顆、身體、前排四顆 */
  const OROCHI = (x, y) => { const H9 = (k, dx, z, f, dy) => ['b_orochi', x + dx, y + dy, 1.5, { a: 0.55, noSh: 1, face: f, z, act: 'orochi_head_' + k + '_right3q', ph: (dx + 200) * 9 }]; return [H9('gold', -40, 70, -1, -3), H9('poison', 40, 78, 1, -3), H9('fire', -100, 56, -1, -2), H9('water', 104, 58, 1, -2), ['b_orochi', x, y, 1.9, { a: 0.6, noSh: 1, face: -1, act: 'orochi_idle_right3q' }], H9('water', -66, 26, -1, 2), H9('fire', 70, 28, 1, 2), H9('poison', -132, 14, -1, 3), H9('gold', 136, 16, 1, 3)]; };
  /* r3.848.0：試煉場上八岐的幻影（打完就散掉） */
  DECO({ map: 'W_R06_05', when: () => { const s = (G.SAVE.data.qs || {}).c6_b_sword; return !!(s && !s.done && s.s === 0); }, pets: OROCHI(840, 600), tick: L => { const s = (G.SAVE.data.qs || {}).c6_b_sword; if (s && !s.done && s.s === 0) return; for (const n of L) { n.a = Math.max(0, n.a - 0.01); if (!n.a) n.x = -9999; } } });

  /* ======================= 第七章　千扇紙閣 ======================= */
  Q.add({ id: 'c7_m1', ch: 7, main: true, title: '沒有影子的人', desc: '找出城裡被紙人取代的人。', reward: { exp: 320, gold: 220 }, need: () => F().ch7,
    steps: [{ t: 'talk', map: 'W_R07_01', at: 'center', u: 'n_fumiya', name: '文也', pid: 'fumiya', text: '在米倉碼頭與文也會合', lines: [say('fumiya', '出來了！……我們得先查清楚，城裡有多少人是紙人。'), say('fumiya', '紙人怕水。下雨的時候，會躲進屋簷下。'), say('fumiya', '今晚會下雨。我們回城裡看看。')] },
      /* r3.847.0：雨夜的街上站著八個人，三個是紙人（燈下沒有影子、雨滴過來會往旁邊躲）。認錯人會被罵，紙人趁機換位置 */
      { t: 'fn', _si: 1, map: 'hub_city', at: 'center', text: '雨夜裡找出三個紙人', lines: 蒼('文也說有三個。街上站著八個。'), run: (q, done) => SCENE(q, done, S => { S.empty(); let got = 0, busy = 0; const ALT = [[640, 612], [800, 770], [1500, 330], [420, 640], [1010, 610]];
        const W = [
          { n: '奉行所的衛兵', u: 'n_t_human_guard', x: 900, y: 306, act: 'dialogue', p: 1, L: [nar('（門口的衛兵站在雨裡，衣服卻是乾的。）'), say('soma', '雨都打上去了，衣角卻一點也不濕。'), ifp('shiro', '……我身上都滴水了，他倒乾淨。')], end: [nar('（屋簷的積水落在衛兵肩上。肩膀軟軟地塌了下去。）')] },
          { n: '私塾先生', u: 'n_t_human_clerk', x: 540, y: 636, act: 'dialogue', p: 1, L: [nar('（私塾先生站在燈下，一直看著同一塊地磚。他踩過的水窪，沒有起一點波紋。）'), ...雪('他轉身了，地上什麼都沒跟著動。'), ifp('kuzuha', '別跟著他轉頭，盯著地上看。')], end: [say('私塾先生', '同學，走廊上不要跑……不要跑……不要跑……'), nar('（聲音越來越小，火光一閃，只剩下灰。）')] },
          { n: '米行老闆', u: 'n_makinosuke', x: 1480, y: 612, p: 1, L: [nar('（米行老闆數錢時，手指發出紙張的沙沙聲。）'), ...雪('不是錢響。是他自己的手在響。'), ifp('shiro', '……數的是錢，怎麼像在翻書。')], end: [say('米行老闆', '一文、兩文、三文、一文、兩文、三文……'), nar('（火光一閃，銅錢掉了一地。）')] },
          { n: '賣傘的', u: 'n_haruhisa', x: 770, y: 440, L: [nar('（淋得全身都濕了，手上那把傘還是沒撐開。）')], bad: [say('賣傘的', '撐了就是舊傘，賣不掉！你買不買？')] },
          { n: '躲雨的車夫', u: 'n_t_human_carrier', x: 330, y: 590, act: 'dialogue', L: [nar('（一直往屋簷底下擠。）')], bad: [say('躲雨的車夫', '我怕淋雨犯法嗎！我上個月才發過燒！')] },
          { n: '站著的武士', u: 'bushi', x: 1010, y: 640, rot: 0.13, L: [nar('（一動也不動。走近一聽，他在打呼。影子歪歪地倒在地上。）')], bad: [say('站著的武士', '……影子？在啊。它比我還醉。')] },
          { n: '等人的婦人', u: 'n_t_human_townswoman', x: 830, y: 520, act: 'dialogue', L: [nar('（一直看著城門的方向，雨打在臉上也沒有擦。）')], bad: [say('等人的婦人', '我男人去紙倉搬紙，說一晚就回來。……已經三天了。')] },
          { n: '提燈的老婆婆', u: 'n_p_otoku', x: 790, y: 690, act: 'dialogue', lamp: 1, L: [nar('（燈提得很高，照著路口。）')], bad: [say('提燈的老婆婆', '我在等我家老頭子。燈放低了，他會看不到。')] }];
        W.forEach((w, i) => { w.x0 = w.x; w.o = S.pet(w.u, w.x, w.y, 1, { act: w.act, spdK: w.act ? 0 : 0.8, ph: i * 300, rot: w.rot, noSh: w.p, lsh: w.p ? 0 : 0.62, face: i % 2 ? 1 : -1 }); if (w.lamp) w.lp = S.pet('fx_c3fox', w.x + 24, w.y + 1, 0.3, { act: 'lantern', z: G.HERO_H * 0.42, noSh: 1 }); });
        S.here(...W.map(w => w.n));
        /* 每個人腳邊一盞暖光（燈籠照得到，影子才看得清）；紙人怕雨，隔一陣子就往旁邊躲 */
        S.every(() => { for (const w of W) { if (w.off) continue; const k = HHY(w.y); if (S.t % 40 === 0) S.fx('fx_foeorb', 'wisp', { x: w.x0, y: w.y - k * 0.1, size: k * 2.2, tpf: 8, loop: 2, tint: '255,196,120', a: 0.3, layer: 'g' });
            if (w.p) { const c = (S.t + w.x0) % 210, d = c < 14 ? c / 14 : c < 90 ? 1 : c < 104 ? 1 - (c - 90) / 14 : 0; w.o.x = w.x0 + d * k * 0.26; w.o.st = c < 14 || (c > 90 && c < 104) ? 'walk' : 'idle'; if (c === 0) S.fx('x2_core', 'fx_dust', { x: w.x0, y: w.y, size: k * 0.5, by: 'w', tpf: 3, a: 0.5, layer: 'g', tint: '190,215,240' }); } } });
        const mark = (w, i) => S.pt('w' + i, w.x0, w.y + 16, w.n, () => S.say(w.L, () => S.ask(雪('蒼真，這個人呢？'), [['揭穿他', [], 1], ['先不動他', [], 0]], v => v && hit(w, i))), { obj: null, free: 1, kind: 'talk' });
        const hit = (w, i) => { if (!w.p) return S.say(w.bad, () => { const L = W.filter(k => k.p && !k.off && !k.mv), t = L[Math.floor(Math.random() * L.length)], p = ALT.find(a => W.every(k => Math.hypot(k.x0 - a[0], k.y - a[1]) > 80)); w.off0 = 1; S.rm('w' + i); if (!t || !p) return; t.mv = 1; S.smoke(t.x0, t.y, 1.2); t.x0 = p[0]; t.y = t.o.y = p[1]; t.o.x = p[0]; S.smoke(p[0], p[1], 1.2); mark(t, W.indexOf(t)); S.say(Lx(nar('（街的另一頭，有人影一閃，換了位置。）'), ifp('hayate', '喂，跑了一個！')));  });
          S.rm('w' + i); S.say(蒼('你不是他。'), () => { paperOff(S, w.o.x, w.y); w.off = 1; S.later(26, () => { S.drop(w.o); S.say(w.end, () => { if (++got < 3) return G.UI.toast('找到紙人　' + got + '／3'); W.forEach((_, k) => S.rm('w' + k)); S.say([...雪('那個婦人，還有老婆婆……她們等的人，都去了紙倉。'), ...蒼('先找假的景綱。紙倉，我記住了。')], () => S.end()); }); }); }); };
        S.say(Q.sl(q, 1), () => W.forEach(mark)); }, { quiet: false }) },
      { t: 'kill', map: 'hub_city', at: 'gate', n: 4, foes: ['kinkasa', 'ittan'], elite: '紙人・景綱', text: '揭穿假景綱', acts: [['n_kagetsuna', '綾小路景綱', 0, 0, 'kagetsuna']] },
      { t: 'cut', map: 'hub_city', lines: [say('kagetsuna', '（真正的景綱被人從奉行所的地窖裡救了出來。）……咳、咳……'), say('kagetsuna', '我被關了七天。那個紙人……說要把整座城，變成紙做的。'), say('kagetsuna', '蒼真，去千扇紙閣。把源頭燒了——或是封了。')] }] });
  Q.add({ id: 'c7_m2', ch: 7, main: true, after: 'c7_m1', title: '雨廊的紙', desc: '查出紙人用的紙從哪裡來。', reward: { exp: 300, gold: 200 },
    steps: [{ t: 'talk', map: 'W_R07_03', at: 'center', u: 'n_t_human_townswoman', name: '染布的阿紺', pid: 'okon', text: '在布行街找阿紺', lines: [say('okon', '紙？布街這陣子確實進了一大批紙，說是要染成黑色。'), say('okon', '送貨的是水軍的船。……水軍什麼時候也做紙生意了？')] },
      { t: 'look', map: 'W_R07_03', at: 'east_arrival', dx: -160, label: '黑紙堆', text: '調查黑紙', lines: [say('soma', '（黑紙上印著海浪的紋章。）'), ...雪('這是礁島水軍的旗紋……'), ...蒼('紙是從海上來的。')] },
      { t: 'look', map: 'Q_coast_supply_camp', at: 'center', dx: 200, label: '補給棚的貨', text: '到海岸營地查貨', lines: [say('soma', '（補給棚裡堆滿了黑紙，旁邊是寫著「千扇紙閣」的貨單。）'), ...雪('貨單上蓋的是道摩的印。')] },
      { t: 'kill', map: 'Q_coast_cliff_muster', at: 'center', n: 6, foes: ['bandit_knife', 'nobushi', 'bandit_archer'], eliteT: 'bandit_leader', elite: '水軍的走私頭', text: '在海崖高台擊退走私的水軍' },
      { t: 'kill', map: 'W_R07_05', at: 'center', n: 6, foes: ['kunoichi', 'kinkasa'], text: '突破千扇紙閣前的守衛' }] });
  Q.add({ id: 'c7_m3', ch: 7, main: true, after: 'c7_m2', title: '紙閣的抉擇', desc: '紙倉裡，還關著活人。', reward: { exp: 320, gold: 220 }, mig: { v: 1, m: [0, 4] },
    /* r3.847.0：先潛進紙倉把真人帶出來，再決定燒或封 */
    steps: [{ t: 'fn', _si: 'n0', map: 'W_R07_05', text: '在千扇紙閣前聽景綱說話', run: (q, done) => SCENE(q, done, S => { const H = G.H, k = S.who('n_kagetsuna', '景綱', Math.max(90, H.x - 330), H.y + 10, { pid: 'kagetsuna', face: 1 }); S.walk(k, H.x - 70, H.y + 6, () => { H.face = -1; S.say([...綱('（扶著牆，喘著氣）先別進去！'), ...綱('我翻了紙倉的帳。上面寫「存紙三百束」。'), ...蒼('哪裡不對？'), ...綱('每天還送三十個飯糰進去。'), ...雪('……紙不吃飯。'), ...綱('紙倉裡，還有活人。')], () => S.end()); }, 2.2); }) },
      { t: 'fn', _si: 'n1', map: 'W_R07_04', text: '在議事院前躲開提燈的紙人', run: (q, done) => SCENE(q, done, S => { S.sky({ night: 1 }); const H = G.H, S0 = [130, 700], y0 = 610, y1 = 800; H.x = S0[0]; H.y = S0[1]; H.face = 1;
        const G4 = [[430, y0, 430, y1], [690, y1, 690, y0], [830, 700, 1090, 700], [1210, y0 + 10, 1210, y1]].map(([a, b, c, d], i) => { const h = S.pet('n_t_human_guard', a, b, 1, { noSh: 1, ph: i * 200 }), lp = S.pet('fx_c3fox', a, b, 0.3, { act: 'lantern', noSh: 1 }); return { h, lp, a: [a, b], b: [c, d], sp: i === 2 ? 1.15 : 1.0, stop: 30 }; });
        S.every(() => { for (const g of G4) { const n = g.h, k = HHY(n.y); g.lp.x = n.x + n.face * k * 0.3; g.lp.y = n.y + 0.5; g.lp.z = G.HERO_H * 0.45; } });
        S.say(Lx(雪('提燈的都是紙人。別走進光裡。'), ifp('shiro', '……我走路沒聲音。你呢。')), () => { let ok = 0; S.sneak(G4, { safe: S0, off: () => ok, caught: n => Lx(say('提燈的紙人', '……誰。……誰。……誰。'), n === 1 ? ifp('kuzuha', '問了三次都不會換句話。紙就是紙。') : null) });
          S.pt('g', 1430, 640, '圍牆', () => { ok = 1; S.rm('g'); const k = S.who('n_kagetsuna', '景綱', 1340, 700, { pid: 'kagetsuna', face: 1 }); S.later(30, () => S.say(綱('（跟上來）我在這裡辦公十年，第一次爬自己的牆。'), () => S.end())); }, { obj: null, free: 1 }); }); }) },
      { t: 'fn', _si: 'n2', map: 'W_R07_06', text: '在倉庫巷把人救出來', run: (q, done) => SCENE(q, done, S => { S.sky({ night: 1 }); const H = G.H; H.x = 200; H.y = 690; H.face = 1; const kg = S.who('n_kagetsuna', '景綱', 130, 700, { pid: 'kagetsuna', face: 1 }); let F9 = [];
        S.prop(OBJ('bento_box'), 1150, 536, { wk: 0.4 }); S.prop(OBJ('bento_box'), 1186, 545, { wk: 0.4 }); S.prop(OBJ('indoor_water_jar'), 1378, 532);
        const door = (id, x, nm, L, f) => S.pt(id, x, 530, nm, () => S.say(L, () => S.ask(綱('兩間都上了鎖。先開這一間？'), [['打開', [], 1], ['再看看', [], 0]], v => v && f())), { obj: null, free: 1 });
        door('w', 520, '白牆倉', [nar('（門前掃得很乾淨。門縫裡飄出一點墨味。）')], () => { S.rm('w'); S.cut(520, 510, 0.6); S.later(24, () => S.say([nar('（滿屋子的黑紙。最上面那張，慢慢站了起來。）')], () => S.fight('紙人從倉庫裡站起來', [{ t: ['shikigami_doll', 'shikigami'], n: 6 }], () => S.say(蒼('……是另一間。'))))); });
        door('k', 1262, '木倉', [nar('（門檻邊疊著幾個空飯盒，旁邊有一個水缸。）')], () => { S.rm('w'); S.rm('k'); S.cut(1262, 510, 0.6); S.later(24, () => S.say([nar('（黑漆漆的倉庫裡，有人小聲說：「今天的飯，怎麼這麼晚？」）')], () => S.fade(inside))); });
        /* 倉庫裡面：五座紙糊的牢，一座一座打開 */
        const inside = () => { for (const n of S.z.props.slice()) S.drop(n); S.bg('a/m/A_HID_KATASHIRO.webp'); H.x = 330; H.y = 690; H.face = 1; S.act(kg, n => { n.x = 270; n.y = 700; });
          const P = [['奉行所的衛兵', 'n_t_human_guard', [say('奉行所的衛兵', '奉行所的門……現在誰在守？'), ...蒼('前幾天，是一張紙。'), say('奉行所的衛兵', '……難怪沒人發現我不見了。')]],
            ['私塾先生', 'n_t_human_clerk', [say('私塾先生', '孩子們有沒有發現，那不是我？'), ...雪('有。文也第一個發現的。'), say('私塾先生', '……好。那我教得還不差。')]],
            ['米行老闆', 'n_makinosuke', [say('米行老闆', '這幾天，我店裡的帳誰在算？'), ...蒼('另一個你。'), say('米行老闆', '他算錯了沒有？'), ...蒼('一文都沒少。'), say('米行老闆', '……你們燒他之前，怎麼不先問他怎麼算的！')]],
            ['搬運工', 'n_t_human_carrier', [say('搬運工', '我只是來搬紙的。搬到一半，紙把門關上了。'), ...雪('有人在街上等你。一直看著城門。'), nar('（搬運工用袖子擦了一下臉。）'), say('搬運工', '……那走快一點。')]]];
          let n9 = 0; const X = [500, 690, 880, 1070, 1260], pr = X.map((x, i) => S.prop(OBJ('paper_prison'), x, i % 2 ? 560 : 540));
          const one = () => { if (++n9 < 5) return; S.later(20, () => { F9.forEach(h => S.follow(h, true)); S.pt('o', 330, 676, '倉庫的門', () => { S.rm('o'); S.fade(outside, () => out2()); }, { obj: null, free: 1 }); G.UI.toast('帶大家走出倉庫'); }); };
          const open = i => { S.rm('p' + i); const y = pr[i].y; S.cut(X[i], y, 0.7); S.drop(pr[i]); S.prop(OBJ('paper_prison_open'), X[i], y); return y; };
          X.slice(0, 4).forEach((x, i) => S.pt('p' + i, x, pr[i].y + 22, '紙糊的牢', () => { const y = open(i), p = P[i], h = S.who(p[1], p[0], x, y + 12, { face: -1 }); F9.push(h); S.walk(h, x - 30, y + 66, null, 1.2); S.later(40, () => S.say(p[2], one)); }, { obj: null, free: 1 }));
          /* 最後一座是空的：四個人都放出來才開 */
          const f4 = S.every(() => { if (n9 < 4) return; S.off(f4); S.pt('p4', X[4], pr[4].y + 22, '紙糊的牢', () => { S.prop(OBJ('broken_geta'), X[4], open(4) + 8, { wk: 0.3 }); S.later(16, () => S.say([nar('（裡面沒有人，只有一隻斷了帶子的木屐。）'), say('搬運工', '還有一位老伯。昨天送飯的時候，他踢翻飯盒，自己跑出去了。'), say('搬運工', '他叫我們等著，說他去找人來救。'), ...雪('他叫什麼名字？'), say('搬運工', '沒說。只說家門口有人替他留燈，不能太晚回去。')], one)); }, { obj: null, free: 1 }); }); };
        const outside = () => { for (const n of S.z.props.slice()) S.drop(n); S.bg(); H.x = 1230; H.y = 600; H.face = -1; F9.forEach((h, i) => S.act(h, n => { n.x = 1270 + i * 26; n.y = 590 + (i % 2) * 40; n.follow = false; n.st = 'idle'; })); S.act(kg, n => { n.x = 150; n.y = 690; n.face = 1; }); };
        const out2 = () => { F9.forEach(h => S.follow(h, true)); let w = 0, on = 0; const E = [['shikigami_doll', 'kinkasa'], ['shikigami', 'kinkasa']];
          const go = () => S.pt('z', 190, 690, '巷口', () => { S.rm('z'); F9.forEach((h, i) => { S.follow(h, false); S.walk(h, 260 + i * 62, 640 + (i % 2) * 46, null, 1.6); }); S.later(70, () => S.say([...綱('……一個、兩個、三個、四個。都是熱的。')], () => { setF('c7save'); S.end(); })); }, { obj: null, free: 1 });
          const f = S.every(() => { if (on) return; const x = [960, 560][w]; if (x && H.x < x) { on = 1; const n = w++; F9.forEach(h => S.follow(h, false)); const fight = () => S.fight('紙人追上來了', [{ t: E[n], n: 4 + n }], () => { on = 0; F9.forEach(h => S.follow(h, true)); if (n === 1) { S.off(f); go(); } }); if (n === 0) S.say([nar('（衛兵撿起一根木棍。）'), say('奉行所的衛兵', '門沒守到，這條巷子我來守。')], fight); else fight(); } }); }; }) },
      { t: 'choice', _si: 0, map: 'W_R07_05', at: 'center', dx: -100, u: 'n_fumiya', name: '文也', pid: 'fumiya', key: 'c7_paper', text: '要燒掉紙閣，還是封印？', lines: [say('fumiya', '這裡的書……是全國最古老的。有些，連神社都沒有。'), say('kagetsuna', '可紙人也是從這裡出來的。不燒，牠們還會回來。'), ...雪('燒掉，書就沒了。封住，紙人可能還會再出來……')],
      opts: [{ label: '燒掉紙閣', v: 'burn', lines: [say('soma', '（火舌吞沒了千扇紙閣。紙人們發出尖叫，化成灰。）'), say('fumiya', '……書……'), say('kagetsuna', '城安全了。')] },
        { label: '封印紙閣，保留古籍', v: 'seal', lines: [...雪('（小雪在門上畫下封印。）', '……封好了。但封印不是永遠的。'), say('fumiya', '謝謝你們！我會好好研究這些書的！')] }] }] });
  /* r3.866.0：追長壁姬（一直跑的地圖，規則在 356）：往右追，被她拉開太遠就追丟；屏風擋住路的時候打倒紙兵 */
  (G.RUNMAPS = G.RUNMAPS || {}).Q_run_ware = { name: '月下倉街', dir: 1, from: 'W_R07_05', band: [548, 826], seq: ['a', 'b', 'a', 'b', 'a', 'b', 'a', 'b'], cam: { yt: 478, yb: 836, k: 420, sq: 0.8 }, units: ['b_osakabe'],
    rk: [['a/p/objs/run_crate.webp', 98], ['a/p/objs/run_bag.webp', 76]], rocks: [[1300, 610, 1], [1850, 780, 2], [2350, 690, 1], [2900, 590, 2], [3350, 790, 1], [5150, 640, 2], [5650, 780, 1], [6200, 600, 1], [6750, 720, 2], [7300, 800, 1], [7800, 620, 1], [9700, 760, 1], [10200, 620, 2], [10700, 700, 1], [11250, 800, 2], [11750, 610, 1], [12250, 720, 1]],
    gates: [[4400, ['shikigami_doll', 'kinkasa', 'shikigami_doll', 'kinkasa']], [8900, ['shikigami_doll', 'kinkasa', 'shikigami_doll', 'kinkasa', 'shikigami_doll']]], cpt: [420, 3500, 4500, 8000, 9000],
    lead: { name: '長壁姬', walk: 'osakabe_glide_right3q', idle: 'osakabe_fan_right3q', lost: ['追丟了', '再追一次'] },
    wall: { act: 'smash', P: [0, 1, 2, 3, 4].map(i => ['a/p/objs/run_byobu.webp', 176, 34 + i * 58, (i % 2) * 30]), fx: (S, x, y0, y1) => { for (let i = 0; i < 4; i++) S.fx('b_osakabe', 'osakabe_paper_burst', { x, y: y0 + 30 + i * (y1 - y0) / 4, size: HHY(700) * 1.8, by: 'w', tpf: 4 }); } },
    fall: { kind: 'fx', tint: '225,215,255', hit: (S, x, y, k) => { S.fx('b_osakabe', 'osakabe_paper_burst', { x, y: y - k * 0.3, size: k * 2.2, by: 'w', tpf: 4 }); S.fx('fx_foeorb', 'tal_hit', { x, y: y - k * 0.3, size: k * 1.4, by: 'w', tpf: 3 }); } },
    fell: ['soma', '……還追得上。走！'], open: () => Lx(nar('（披著十二單衣的女人，從紙閣的後門跑了出去。）'), 蒼('站住！')),
    start: ['追上去！', '往右，渡口的方向'], shut: ['屏風擋住了路', '打倒紙兵'], go: ['屏風倒了！', '快追！'], bar: ['她在前面 # 步', '擋路的紙兵還有 # 個'],
    talk: [[1700, ['lead', '別過來。再過來，就把你們也折成紙。'], ['soma', '城裡的人，不是妳的紙！']], [6000, ['lead', '為什麼……還不停下來。'], ['soma', '還有人在等他們回家！']], [10200, ['lead', '船……船就在前面……']]],
    close: () => Lx(nar('（她跳上船，回頭撒出一把紙。紙片落在碼頭上，其他的船全燒了起來。）'), 蒼('……船都沒了。')) };
  Q.add({ id: 'c7_m4', ch: 7, main: true, after: 'c7_m3', title: '月下渡口', desc: '紙閣的主人逃往渡口。', reward: { exp: 160 }, mig: { v: 1, m: [0, 2] },
    steps: [{ t: 'fn', _si: 'n0', map: 'W_R07_05', text: '追上逃走的長壁姬', run: (q, done) => G.QSTAGE.runTo('Q_run_ware', q, () => { done(); G.SC.trans = { t: 0, to: 'W_R07_06B', at: null }; }) }, { t: 'goto', _si: 0, map: 'W_R07_07', text: '前往月下渡口', lines: [say('soma', '（月光下的渡口，一個披著十二單衣的女人站在船頭。）'), say('osakabe', '我只是想讓人們安靜下來。紙做的人，不會吵，不會哭，不會死。'), say('osakabe', '道摩大人說，這就是太平。')] }] });
  Q.bossMod.W_R07_07 = () => C('c7_paper') === 'burn' ? { hp: 0.85, msg: '紙閣燒了，長壁姬的紙兵少了一半' } : null;
  Q.add({ id: 'c7_s_tanabata', ch: 7, title: '七夕的短籤', desc: '城裡在辦七夕祭。', reward: { gold: 200, exp: 200 },
    giver: { map: 'hub_city', at: 'center', dx: 120, dy: -50, u: 'n_hanasumi', name: '花澄', pid: 'hanasumi', need: () => D('c7_m1'), lines: [say('hanasumi', '城總算恢復了！今晚辦七夕祭！'), say('hanasumi', '幫我把短籤掛到竹子上好嗎？大家寫了好多願望。')] },
    steps: [{ t: 'gather', map: 'hub_city', text: '掛短籤', spots: [
      { at: 'center', dx: -100, dy: -40, label: '短籤', lines: () => [say('soma', '（「希望小太的娘身體健康。」——阿松）')] },
      { at: 'center', dx: 40, dy: 60, label: '短籤', lines: () => [C('c4_well') === 'seal' ? say('soma', '（「希望能在城裡找到工作。」——平八）') : say('soma', '（「希望礦場平安。」——平八）')] },
      { at: 'gate', dx: -80, label: '短籤', lines: () => [say('soma', '（「希望大家都能回家。」——沒有署名。字跡……很像小雪。）')] }] },
      { t: 'talk', map: 'hub_city', at: 'center', dx: 120, dy: -50, u: 'n_hanasumi', name: '花澄', pid: 'hanasumi', text: '回報花澄', lines: [say('hanasumi', '你也寫一張吧？'), nar('（蒼真低頭寫下：「希望小雪能一直是小雪。」）')],
        /* r3.847.0：蒼真的願望自己選（第 12 章月下鳥居小雪會問） */
        play: (q, nx) => { const st = q.steps[1], L = typeof st.lines === 'function' ? st.lines() : st.lines, i = Math.max(1, L.findIndex(l => /一直是小雪/.test(l.text || ''))), w = v => act(() => setF('c7wish', v)), tail = L.slice(i + 1);
          G.DLG.start(L.slice(0, i).concat([{ choice: [{ label: '寫下小雪的名字', then: [w('name'), L[i]].concat(tail) }, { label: '寫大家一起吃飯', then: [w('meal'), nar('（蒼真低頭寫下：「希望大家能坐在一起吃飯。一個都不少。」）')].concat(tail) },
            { label: '什麼都不寫', then: [w('blank'), nar('（蒼真想了很久，把空白的短籤掛了上去。）'), say('hanasumi', '……你這張是空的耶。'), ...蒼('嗯。'), ...雪('……那我也不問。你想說的時候，再告訴我。')] }] }]), nx); } }] });
  function dayOut(q, done) { SCENE(q, done, S => { const st = q.steps.find(k => k._si === 0), H = G.H, O = i => { const l = st.opts[i].lines; return typeof l === 'function' ? l() : l; }, x = S.who('n_xue', '小雪', H.x + (H.x > 800 ? -50 : 50), H.y + 6, { pid: 'xue', face: 1 }); let n = 0;
      const stall = S.prop(OBJ('fest_dango_stall'), 600, 606), LINE = [['n_p_sayuri', 672], ['n_t_human_carrier', 722], ['n_jinpei', 772], ['n_t_human_townswoman', 822]].map(([u, px], i) => S.pet(u, px, 626 + (i % 2) * 5, 1, { act: 'dialogue', spdK: 0, face: -1, ph: i * 400 }));
      const cr = S.pet('b_seimei', 1330, 800, 0.62, { act: 'fx_crane_flight', spdK: 0, noSh: 1, face: 1 }), kid = S.pet('n_renta', 1438, 822, 0.92, { face: -1 }); S.here('小孩'); let fl = 1; S.every(() => { if (fl) { cr.x = 1330 + Math.sin(S.t * 0.012) * 30; cr.z = Math.sin(S.t * 0.08) * 2; if (S.t % 50 === 0) S.fx('x2_core', 'fx_dust', { x: cr.x, y: cr.y, size: HHY(800) * 0.6, by: 'w', tpf: 4, a: 0.4, tint: '200,225,245' }); } });
      const ok = S.who('n_t_human_townswoman', '染布的阿紺', 330, 606, { pid: 'okon', face: -1 }); S.prop(OBJ('blue_cloth_rack'), 236, 590);
      const PL = {}, show = () => { for (const k in PL) S.pt(k, ...PL[k], { obj: null, free: 1 }); }, go = (id, f) => () => { for (const k in PL) S.rm(k); delete PL[id]; S.follow(x, false); f(); }, back = () => { S.follow(x, true); if (++n >= 3) return S.later(20, eve); show(); },   /* 逛完一處才開下一處：她還在走的時候點別處，這一處會演到一半斷掉 */
        at = (px, py, f) => { const a = Math.sign(px - H.x) || 1; S.walk(x, px, py, () => { S.face(x, a); f(); }, 2.4); };
      const food = go('a', () => { at(650, 640, () => S.say([nar('（攤子前面排著很長的隊。小雪直接走到最前面。）'), ...蒼('小雪。要排隊。'), ...雪('咦？……啊！對不起！我以前都是別人拿來給我的。')], () => S.walk(x, 876, 640, () => { S.face(x, -1); const p = G.SC.snap(916, 650, 'walk', 120) || [916, 650]; H.x = p[0]; H.y = p[1]; H.face = -1;
        S.say([nar('（兩個人排到最後面。小雪一直踮腳看前面。）'), ...雪('排隊好好玩喔。'), ...蒼('……第一次聽人這樣說。')], () => { LINE.forEach((o, i) => S.later(i * 34, () => S.off2(o, i % 2 ? 1 : -1))); S.later(150, () => S.walk(x, 660, 640, () => S.say(O(0), back), 1.6)); }); }, 2.2))); });
      const river = go('b', () => { at(1470, 806, () => { S.face(x, -1); S.ask([nar('（一個小孩趴在河邊，伸手撈不到漂走的紙鶴。）'), say('小孩', '我的紙鶴！它要流到海裡了！')], [['幫他撈回來', [], 'get'], ['讓它流走', [...雪('讓它去吧。它說不定想看海。'), say('小孩', '……那它會回來嗎？'), ...雪('不會。可是它會記得，是你摺的。')], 'go']], v => { fl = 0;
        if (v === 'get') { S.fx('b_kappa', 'kappataisho_water_splash', { x: 1390, y: 812, size: HHY(810) * 1.2, by: 'w', anc: 'b', tpf: 3 }); S.go(cr, 1424, 818, () => S.say([nar('（蒼真踩進水裡，把紙鶴撈了回來。袖子全濕了。）'), say('小孩', '謝謝哥哥！……哥哥你好像一隻狗喔。'), nar('（小雪笑到蹲下來。）')], () => { S.drop(cr); S.do(x, 'sit'); S.later(60, () => S.say(O(1), back)); }), 1.6); }
        else { S.go(cr, 1240, 930, () => S.drop(cr), 1.1); S.later(80, () => S.say(O(1), back)); } }); }); });
      const cloth = go('c', () => { at(372, 624, () => S.say([nar('（阿紺把一支白色花簪放在小雪手上。）'), say('染布的阿紺', '這支好。白色的，新娘子也能戴。'), ...雪('新——！'), ...蒼('……我們不是。'), say('染布的阿紺', '我又沒說是誰。'), ...O(2)], back)); });
      const eve = () => { S.sky({ night: 1 }); S.follow(x, false); S.say([...雪('天要黑了。……今天，沒有人叫我巫女大人。'), ...雪('蒼真。下次，我們先去哪裡？'), { choice: [{ label: '再去吃糰子', then: [act(() => Q.setChoice('c7_date', 'food')), ...雪('那這次我來排隊。我會排了。')] }, { label: '去搭那條渡船', then: [act(() => Q.setChoice('c7_date', 'river')), ...雪('嗯。搭到最後一站，看看它停在哪裡。')] }, { label: '去挑你的', then: [act(() => Q.setChoice('c7_date', 'cloth')), ...雪('換我幫你挑！……你別又說都可以。')] }] }], () => S.end()); };
      S.say(st.lines, () => { S.follow(x, true); PL.a = [640, 636, '茶食攤', food]; PL.b = [1438, 838, '河邊', river]; PL.c = [330, 622, '布街', cloth]; show(); }); }, { quiet: false }); }
  Q.add({ id: 'c7_s_xue', ch: 7, title: '小雪的城中一日', desc: '這次不查案，小雪想陪蒼真慢慢逛城。', reward: { exp: 220 },
    giver: { map: 'hub_shrine', at: 'xue_stand', u: null, name: '小雪', pid: 'xue', need: () => D('c7_m1'), lines: [...雪('蒼真……我、我想去城裡看看。', '這次不追人，也不查古約。我想陪你慢慢逛一回。')] },
    /* r3.847.0：三個地方都逛，順序自己選；最後那句「下次先去哪裡」＝原本的選擇（好處照舊），結局會提到 */
    steps: [{ t: 'fn', _si: 0, map: 'hub_city', key: 'c7_date', text: '陪小雪逛城', run: (q, done) => dayOut(q, done), lines: [...雪('好多人……好熱鬧。'), ...雪('蒼真，你最喜歡城裡的哪裡？')],
      opts: [{ label: '茶食攤吃糰子', v: 'food', lines: [...雪('（小雪吃了三串糰子，嘴角沾著醬。）……好吃。', '下次，我也想做給你吃。')] },
        { label: '河邊看渡船', v: 'river', lines: [...雪('河會一直流到海裡……', '如果我是水就好了。流到哪裡，都是自己。')] },
        { label: '布街挑髮飾', v: 'cloth', lines: [...雪('（小雪拿起一支白色的花簪，又放下。）', '……我戴不適合吧。'), ...蒼('適合。'), ...雪('……那、那我收下了。')] }] }],
    done() { const g = G.SAVE.data; g.xueLove = (g.xueLove || 0) + 1; } });
  Q.add({ id: 'c7_s_benkei', ch: 7, title: '五條大橋的弁慶', desc: '有個巨漢在橋上搶刀。', reward: { gold: 260, exp: 260, item: [8, 3] },
    giver: { map: 'W_R07_01', at: 'east_arrival', dx: -160, u: 'n_t_human_guard', name: '巡檢孫六', pid: 'magoroku', need: () => D('c7_m2'), lines: [say('magoroku', '最近夜裡，有個和尚在橋上攔路，搶了九百九十九把刀。'), say('magoroku', '他說要湊滿一千把。……你的刀，看起來他會喜歡。')] },
    steps: [{ t: 'kill', map: 'Q_gojo_bridge_duel', at: 'center', n: 1, foes: ['sohei'], elite: '武藏坊弁慶', eliteSub: '「第一千把刀，就是你的！」', text: '在橋上擊退弁慶' },
      { t: 'cut', map: 'Q_gojo_bridge_duel', lines: [say('benkei', '……我輸了？'), say('ushiwaka', '（一個少年從橋欄上跳下來，笑著拍手。）哈哈！弁慶，你也有今天！'), say('ushiwaka', '我是牛若丸。這個和尚是我的家臣——剛剛才決定的。'), say('ushiwaka', '神社的劍士，以後有機會，跟我比一場吧。')] }],
    done() { F().ushiwaka = 1; } });
  Q.add({ id: 'c7_s_workers', ch: 7, title: '雷原工人的新工作', desc: '從雷原下山的工人們，在城裡找不到工作。', reward: { gold: 220, exp: 200 },
    giver: { map: 'hub_city', at: 'east_arrival', dx: -160, u: 'n_p_heihachi', name: '平八', pid: 'heihachi', need: () => C('c4_well') === 'seal' && D('c7_m1'), lines: [say('heihachi', '蒼真……城裡沒人要我們這些挖礦的。'), say('heihachi', '我們除了力氣，什麼都沒有。')] },
    /* r3.847.0：聽三個人各會什麼，介紹到三家店；介紹錯會被退回來 */
    steps: [{ t: 'fn', _si: 0, map: 'hub_city', text: '替三個工人找到合適的店', run: (q, done) => SCENE(q, done, S => { const WK = { h: ['平八', 'n_p_heihachi', 1470, 640, '我會聽。石頭要裂之前，會有聲音。我帶的那班，沒有人被壓過。'], s: ['阿坂', 'n_t_human_carrier', 1520, 616, '我記性好。一天出幾車礦、誰推的、幾時推的，我都記得。……字不會寫。'], l: ['小六', 'n_jinpei', 1562, 646, '我會爬！還會打結！礦坑的繩子都是我綁的，沒掉過人！'] }, h = {}; let hear = 0, left = ['h', 's', 'l'];
        for (const k in WK) h[k] = S.who(WK[k][1], WK[k][0], WK[k][2], WK[k][3], Object.assign({ face: -1 }, k === 'h' ? { pid: 'heihachi' } : {}));
        S.prop(OBJ('anvil_set'), 1066, 606); const SH = [
          { id: 'x', n: '岩藏', p: 'iwakura', u: 'n_p_iwakura', x: 1010, y: 634, w: 'h', ok: [nar('（岩藏敲了兩塊鐵。）'), say('iwakura', '哪一塊會裂？'), say('heihachi', '左邊的。'), say('iwakura', '……我打了三十年鐵才聽得出來！你明天就來！')], bad: [say('iwakura', '手是好手，耳朵不行。鐵在叫他都沒聽見。')] },
          { id: 'y', n: '管帳的', u: 'n_t_human_clerk', x: 1390, y: 640, w: 's', ok: [say('管帳的', '昨天進了幾袋？'), say('阿坂', '四十三。有一袋是破的，漏在第二艘船上。'), nar('（管帳的看了他一會兒，把帳本推過去。）'), say('管帳的', '字我教你。')], bad: [say('管帳的', '我問他幾袋，他說「很多」。')] },
          { id: 'z', n: '染布的阿紺', p: 'okon', u: 'n_t_human_townswoman', x: 330, y: 612, w: 'l', ok: [nar('（小六兩三下爬上晾布架，把打結的布全解開了。）'), say('染布的阿紺', '我在下面拿竹竿戳了一早上！')], bad: [say('染布的阿紺', '他一碰，我的布就黑了。先去洗手，洗三天。')] }];
        S.prop(OBJ('blue_cloth_rack'), 236, 590);
        const shop = () => { for (const k in h) S.follow(h[k], true); SH.forEach(o => { S.who(o.u, o.n, o.x, o.y, Object.assign({ face: 1 }, o.p ? { pid: o.p } : {})); S.pt(o.id, o.x + 40, o.y + 12, o.n, () => { if (o.done) return; S.ask([say(o.p || o.n, { x: '缺人！缺到快死了！你帶誰來？', y: '倉庫亂成一團。你要介紹誰？', z: '布又纏住了……你旁邊那幾個，哪個手腳快？' }[o.id])], left.map(k => [WK[k][0], [], k]).concat([['再想想', [], '']]), v => { if (!v) return; if (v !== o.w) return S.say(o.bad); o.done = 1; S.rm(o.id); left = left.filter(k => k !== v); S.follow(h[v], false);
                S.walk(h[v], o.x + 34, o.y + 4, () => S.say(o.ok, () => { if (!left.length) S.end(); }), 1.8); }); }, { obj: null, free: 1, kind: 'talk' }); }); };
        for (const k in WK) S.pt('t' + k, WK[k][2] + 6, WK[k][3] + 14, WK[k][0], () => { S.rm('t' + k); S.say([say(k === 'h' ? 'heihachi' : WK[k][0], WK[k][4])], () => { if (++hear >= 3) shop(); }); }, { obj: null, free: 1, kind: 'talk' }); }, { quiet: false }) },
      { t: 'talk', map: 'hub_city', at: 'east_arrival', dx: -160, u: 'n_p_heihachi', name: '平八', pid: 'heihachi', text: '告訴平八好消息', lines: [say('heihachi', '真的？……謝謝、謝謝你！'), say('heihachi', '等我打出第一把刀，一定送給你。')] }] });
  /* 做完以後：三個人真的在店裡；紙倉救完人，第 8 章起老伯回家了 */
  const cityOk = () => !(G.HUBV && G.HUBV.bridgeBad && G.HUBV.bridgeBad());
  DECO({ map: 'hub_city', when: () => D('c7_s_workers') && cityOk(), props: [[OBJ('blue_cloth_rack'), 236, 590]], who: [['n_p_heihachi', '平八', 1030, 636, ['岩藏師傅罵人，比雷還大聲。……可是他有留飯給我。'], { pid: 'heihachi', face: -1 }], ['n_t_human_carrier', '阿坂', 1400, 646, ['我會寫「米」了！今天學「坂」。'], { face: -1 }], ['n_jinpei', '小六', 262, 592, ['上面風景好好喔！從這裡看得到雷原！'], { face: 1 }]] });
  DECO({ map: 'hub_city', when: () => !!F().c7save && !!F().ch8 && cityOk(), who: [['n_p_otoku', '提燈的老婆婆', 700, 662, ['他走回來的。一隻腳光著，走了兩天。', '木屐只剩一隻，還回來做什麼。'], { face: -1 }], ['n_t_human_elder', '光腳的老伯', 652, 660, ['我去找人來救嘛！找到的時候，人家說早就救完了。', '……她的燈，我從河對面就看到了。'], { face: 1 }]] });
  /* 雨夜：找紙人、打假景綱這兩步，整座城是下雨的晚上 */
  { const wet = () => { const v = (G.SAVE.data.qs || {}).c7_m1; return !!(v && !v.done && (v.s === 1 || v.s === 2) && G.SC.id === 'hub_city'); }; let on = false; (function hk() { if (!G.STORY || !G.STORY.step || !G.MAPFX || !G.MAPFX.sky) return setTimeout(hk, 80); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); if (G.t % 20) return; const w = wet(); if (w === on) return; on = w; G.MAPFX.sky(w ? { night: 1, rain: 1 } : null); }; })(); }
  Q.add({ id: 'c7_after', ch: 7, main: true, postBoss: true, silent: true, title: '後日談・紙與海', need: () => F().boss_W_R07_07, reward: { exp: 240 },
    steps: [{ t: 'cut', map: 'hub_city', lines: () => [say('kagetsuna', '城恢復了。……這次，我欠你一條命。'), C('c7_paper') === 'seal' ? say('fumiya', '紙閣的古籍裡，我找到一段記載：「器者，非一人之名，乃代代相承之職。」……所以舊冊上沒有名字。不是沒寫，是被忘了。') : say('fumiya', '……紙閣燒了。不過我記得一句：「器者，代代相承。」'),
      say('kagetsuna', '紙是從海上來的。水軍……我會派人盯著。'), ...雪('蒼真，你看，月亮。……七夕的時候，牛郎和織女也只能見一次面呢。')] }] });
  Q.add({ id: 'c7_b_pages', ch: 7, boss: true, postBoss: true, title: '失落的書頁', desc: '被淨化的長壁姬，想把散落的書頁找回來。', reward: { gold: 280, exp: 300, mat: { cloth: 4 } },
    giver: { map: 'W_R07_05', at: 'center', u: null, name: '長壁姬', pid: 'osakabe', need: () => F().boss_W_R07_07 && C('c7_paper') === 'seal', lines: [say('osakabe', '（長壁姬的身影變得透明，像一張被水浸過的紙。）'), say('osakabe', '我被道摩騙了……他說紙做的世界，就不會有人難過。'), say('osakabe', '紙閣裡有幾頁書被風吹走了。能幫我找回來嗎？')] },
    steps: [{ t: 'gather', map: 'W_R07_01', text: '找回書頁', spots: [{ at: 'west_arrival', dx: 140, label: '書頁' }, { at: 'center', label: '書頁' }] },
      { t: 'look', map: 'W_R03_03', at: 'center', dx: -60, label: '稻草人懷裡的書頁', text: '在狐路的稻架農家找最後一頁', lines: [say('soma', '（稻草人的懷裡，夾著一頁古書。上面畫著一個穿白衣的女人。）')] },
      { t: 'talk', map: 'W_R07_05', at: 'center', name: '長壁姬', pid: 'osakabe', text: '把書頁還給長壁姬', lines: [say('osakabe', '……這一頁，畫的是三百年前那位巫女。……臉還在，名字被吃掉了。'), say('osakabe', '她最後，自己走進了寶珠裡。……她說，這樣大家就能回家。')] }] });

  /* ======================= 第八章　宴盟山路 ======================= */
  /* r3.843.0：主線改成自己動手（關卡→折廊→放行一次→護送時多一個決定→會場→分兩隊撤人）。台詞在 a/text/ch08.json 與這裡
   * 記錄 qc：c8_look 看哪一邊、c8_pass 放行方式（cart 先車後人／guide 一起走）、c8_tail 送酒的人（guard 守著／seen 看見／lost 跟丟）、c8_team 帶哪一隊（guest／wound）、c8_hand 小雪的手（take／stand）；flags.c8hard 硬開過門 */
  const SETC = (k, v) => { const d = G.SAVE.data; (d.qc = d.qc || {})[k] = v; G.SAVE.markDirty(); };
  const pass8 = () => F().c8hard ? 'hard' : C('c8_pass') === 'guide' ? 'guide' : 'cart', peace8 = () => C('c8_feast') === 'peace', truth5 = () => C('c5_truth') === 'truth', OU = 'n_oni_uncle', OV = 'n_t_oni_veteran', GD = 'n_t_human_guard';
  /* 關卡：鬼族買鹽的人排在外面，木頭車把出口堵住 */
  const gate8 = (q, done) => SCENE(q, done, S => { S.prop(OBJ('pass_barrier'), 1160, 690); S.prop(OBJ('log_cart'), 1400, 670); S.who(GD, '守衛', 1085, 660, { face: -1 }); S.who(GD, '', 1240, 760, { face: -1 }); S.who(OU, '買鹽的鬼', 975, 690, { face: 1 }); S.who(OV, '', 890, 740, { face: 1 }); S.who('n_oni_child', '', 930, 775, { face: 1 }); S.who('n_makinosuke', '太助', 1480, 720, { face: -1 }); let st = 0;
    S.every(() => { if (st || G.H.x < 760) return; st = 1; S.cam(1080, 640); S.ask([nar('（路口擺著柵欄。鬼族買鹽的人排在外面，一台裝木頭的車把出口堵住了。）'), say('守衛', '站住！鬼不准過！'), say('買鹽的鬼', '我只買鹽，三包。家裡的醃菜要壞了。'), say('守衛', '上次也有人這樣說，後頭跟著一整隊拿刀的。')],
      [['留下來，看守衛怎麼放人', [say('守衛', '你看！前面拿斧頭的鬼，把我們的車攔住了！')], 'guard'], ['跟著買鹽的鬼走', [say('買鹽的鬼', '拿斧頭的？那是守林的阿岩。他不是在攔車。')], 'salt']], v => { SETC('c8_look', v); S.cam(); S.end(); }); }); });
  /* 折廊：看清楚木車為什麼卡住 */
  const cart8 = (q, done) => SCENE(q, done, S => { const salt = C('c8_look') === 'salt'; S.prop(OBJ('cedar_root_tag'), 1210, 610); S.prop(OBJ('red_cord'), 1165, 616); const c = S.prop(OBJ('log_cart'), 1010, 660, { rot: 0.07 }); S.who(OV, '阿岩', 1108, 668, { face: -1 }); S.who('n_makinosuke', '太助', 890, 690, { face: 1 }); if (salt) S.who(OU, '買鹽的鬼', 700, 720, { face: 1 });
    S.every(() => { c.rot = 0.07 + Math.sin(S.t * 0.09) * 0.012; });
    const end = () => S.say(蒼('木頭太長，轉不過這個彎。得先往後倒。'), () => S.end());
    if (salt) S.pt('k', 800, 770, '輪子的痕跡', () => S.say([nar('（輪子的痕跡一路歪向神木。再往前一步，樹根就斷了。）'), say('買鹽的鬼', '看到沒有？車再走一步，就壓到樹了。')], end), { obj: 'img:obj_wheel_tracks', free: 1 });
    else S.pt('k', 985, 690, '木車', () => S.say([nar('（走近才看清楚。拿斧頭的鬼用肩膀頂著車身，車才沒有翻下去。）'), say('阿岩', '別推！再推就壓到神木了！'), say('太助', '他……一直在幫我撐著。')], end), { obj: null, free: 1 }); });
  /* 山路宿場：真的放行一次。三個辦法，直接開門會卡死，得再想 */
  const pass8run = (q, done) => SCENE(q, done, S => { const BX = 860, BY = 690; let bar = S.prop(OBJ('pass_barrier'), BX, BY), cart = S.prop(OBJ('log_cart'), 1120, 760), hard = 0, f = null; const gate = o => { S.drop(bar); bar = S.prop(OBJ(o ? 'pass_barrier_open' : 'pass_barrier'), BX, BY); G.AU && G.AU.sfx && G.AU.sfx('hit'); };
    S.prop(OBJ('cedar_root_tag'), 1010, 615); S.prop(OBJ('red_cord'), 965, 621); S.prop(OBJ('salt_cart'), 1490, 640); S.who('n_stall_vendor', '鹽商', 1400, 660, { face: -1 });
    const G1 = S.who(GD, '守衛', 945, 660, { face: -1 }), KG = S.who('n_kagetsuna', '景綱', 1010, 830, { pid: 'kagetsuna', face: -1 }), IW = S.who(OV, '阿岩', 1200, 690, { face: -1 }), TS = S.who('n_makinosuke', '太助', 1235, 790, { face: -1 }), EN = S.who(OV, '鬼族使者', 520, 640, { pid: 'oni_envoy', face: 1 });
    const O0 = [[690, 690], [610, 735], [560, 690]], ON = [S.who(OU, '買鹽的鬼', ...O0[0], { face: 1 }), S.who(OV, '', ...O0[1], { face: 1 }), S.who('n_oni_child', '', ...O0[2], { face: 1 })];
    const ask = () => { S.cam(880, 660); S.ask(hard ? [...雪('先讓一邊過，還是一起走？')] : [...雪('等鹽的人跟木車，兩邊都要過。蒼真，怎麼辦？')], [['先讓木車過，再換買鹽的人', [], 'cart'], ['請鬼族使者帶路，大家一起走', [], 'guide']].concat(hard ? [] : [['叫守衛直接開門', [], 'open']]), v => { if (v !== 'open') S.cam(); (v === 'cart' ? byCart : v === 'guide' ? byGuide : byOpen)(); }); };
    /* 做完：鹽真的賣出去、木車過去、神木沒事 */
    const fin = v => { SETC('c8_pass', v); const L = [nar('（買鹽的鬼把錢一枚一枚排在桌上。）'), say('鹽商', '三包，九十文。'), say('買鹽的鬼', '……你給了四包。'), say('鹽商', '路上會灑掉一點。算我的。'), nar('（木車從神木旁邊過去，紅繩一根都沒有斷。）')]; S.cam(1330, 640);
      S.say(hard ? [say('守衛', '……門是你說要開的。害我們多堵了一個時辰。')].concat(L) : L, () => { S.cam(); S.say(Q.sl(q, 2), () => S.end()); }); };
    /* 一、把木車倒回去三次、轉過彎，再換買鹽的人 */
    const byCart = () => { let n = 0, to = cart.x; const m = S.pt('c', cart.x - 90, 776, '推木車', () => { if (cart.x < to - 1) return; n++; to = cart.x + 62; G.SC.shake = 2; if (n >= 3) { S.rm('c'); S.later(50, go); } }, { obj: null, free: 1 });
      f = S.every(() => { if (cart.x < to) { cart.x = Math.min(to, cart.x + 1.6); cart.jit = Math.sin(S.t) * 0.8; m.x = cart.x - 90; } });
      const go = () => { S.off(f); gate(1); S.walk(TS, 330, 800, null, 1.75); f = S.every(() => { cart.x -= 1.6; cart.y += cart.y < 790 ? 0.15 : 0; if (cart.x > 300) return; S.off(f); gate(0); S.say([say('守衛', '車過了，今天收關！'), say('買鹽的鬼', '……說好輪到我們的。'), ...蒼('景綱，剛才說好的，車過了就換他們。'), say('景綱', '照約定，再開一次。'), say('守衛', '……是。（他記住了蒼真舉手的樣子。）')], () => { gate(1); ON.forEach((h, i) => S.walk(h, 1310 - i * 60, 690 + i * 26, i ? null : () => fin('cart'), 2)); }); }); }; };
    /* 二、使者帶路：主角跟在旁邊才會往前；走到一半兩邊起口角 */
    const byGuide = () => { gate(1); let st = 0; const P = [EN, ...ON, G1, IW], X1 = [1300, 1230, 1170, 1110, 420, 470], Y1 = [650, 700, 740, 705, 640, 700]; const mv = n => { for (let i = 0; i < P.length; i++) { const a = P[i].n; if (!a) continue; const dx = X1[i] - a.x, dy = Y1[i] - a.y, d = Math.hypot(dx, dy); if (d < 3) { a.st = 'idle'; continue; } a.x += dx / d * n; a.y += dy / d * n; a.st = 'walk'; a.tx = X1[i]; a.ty = Y1[i]; a.spd = 0; a.face = Math.sign(dx) || 1; } if (cart.x > 300) cart.x -= n * 1.05; if (TS.n) { TS.n.x = cart.x + 115; TS.n.st = 'walk'; TS.n.tx = TS.n.x - 50; TS.n.ty = TS.n.y; TS.n.spd = 0; TS.n.face = -1; } };
      const rest = () => { for (const h of P.concat([TS])) if (h.n) h.n.st = 'idle'; };
      f = S.every(() => { const e = EN.n; if (!e || st === 1) return; if (!S.near(e.x, e.y, 3.2)) { rest(); if (S.t % 240 === 0) S.bub(EN, '……跟上來。', 120); return; } mv(1.5);
        if (!st && e.x > 830) { st = 1; rest(); return S.say([say('守衛', '他的斧頭離我太近了！'), say('阿岩', '是你的槍先指過來的！')], () => S.ask(雪('蒼真，先讓哪一邊放下？'), [['請守衛放低槍', [nar('（守衛把槍尖朝下。阿岩看了一眼，也把斧頭背到背後。）')], 1], ['請阿岩把斧頭背好', [nar('（阿岩把斧頭背到背後。守衛看了一眼，也把槍尖放低。）')], 1]], () => { st = 2; })); }
        if (st === 2 && e.x > 1285) { S.off(f); rest(); S.say([say('鬼族使者', '……一起走，也不過就這麼一段路。')], () => fin('guide')); } }); };
    /* 三、直接開門：兩邊同時往前擠，卡死 */
    const byOpen = () => { gate(1); let t = 0; const x0 = cart.x; ON.forEach((h, i) => S.walk(h, 800 + i * 16, 700 + i * 34, null, 2.6)); S.walk(IW, 905, 700, null, 2.6); f = S.every(() => { t++; if (cart.x > 960) cart.x -= 2.6; else cart.jit = Math.sin(t * 0.9) * 2.4; if (t < 100) return; S.off(f); cart.jit = 0; G.SC.shake = 5;
      S.say([nar('（柵欄一拉開，兩邊的人同時往前擠。木車卡在路中間，動也動不了。）'), say('買鹽的鬼', '是你們的車擋路！'), say('太助', '是你們搶著過！'), ...雪('蒼真，這樣誰都過不去。')], () => { hard = 1; F().c8hard = 1; G.SAVE.markDirty(); ON.forEach((h, i) => S.walk(h, ...O0[i], () => S.face(h, 1), 2.2)); S.walk(IW, 1200, 690, () => S.face(IW, -1), 2.2); let k = 0; f = S.every(() => { cart.x = Math.min(x0, cart.x + 2.2); if (++k < 100) return; S.off(f); gate(0); ask(); }); }); }); };
    S.later(20, ask); });
  /* 護送第二波：有一個人往送酒的方向跑 */
  const CARRY = 'a/p/objs/obj_sake_jar.webp';
  const chase8 = () => { const Z = G.QSTAGE; if (!Z) return; const c = Z.C; if (c) c.list.slice(0, 3).forEach(e => { e.noDrop = 1; e.hp = 0; e.st = 'dead'; e.t = 99; });   /* 護衛擋下一半 */
    Z.scene({ q: null, quiet: false }, S => { const X1 = 230, y = 640, T = [[190, 625], [130, 660], [90, 630]]; T.forEach(([x, yy], i) => { S.who('n_t_human_carrier', '', x, yy, { face: 1 }); S.prop(CARRY, x + 4, yy - 34, { wk: 0.4 }); });
      const h = S.who('n_p_heihachi', '', Math.max(700, G.H.x - 210), y, { face: -1 }); S.walk(h, X1, y, () => { const ok = Math.abs(G.H.x - X1) < 330; SETC('c8_tail', ok ? 'seen' : 'lost');
        if (ok) { S.cam(210, 600); S.prop(CARRY, X1 + 4, y - 36, { wk: 0.4 }); S.say([nar('（那人鑽進送酒的隊伍，肩上多了一桶酒，低著頭往山上走。）'), ...蒼('他混進送酒的人裡了。')], () => { S.cam(); S.end(); }); } else S.say(蒼('……跑遠了。先回去，別把景綱丟下。'), () => S.end()); }, 2.5); }); };
  Q.add({ id: 'c8_m1', ch: 8, main: true, title: '宴前的條件', desc: '收集人類與鬼族雙方的和談條件。', reward: { exp: 340, gold: 240 }, mig: { v: 1, m: [0, 3, 4] }, need: () => F().ch8,
    steps: [{ t: 'talk', _si: 0, map: 'W_R08_01', at: 'center', dx: -260, u: 'n_kagetsuna', name: '景綱', pid: 'kagetsuna', text: '在楓谷村聽景綱的條件', lines: [say('kagetsuna', '人類的條件：鬼族不得下山，山路歸人類管。'), say('kagetsuna', '……我知道很難。可城裡的人，怕了一百年。')] },
      { t: 'fn', _si: 'n0', map: 'W_R08_01', text: '去看前面的關卡', run: gate8 },
      { t: 'fn', _si: 'n1', map: 'W_R08_02', text: '到林中伙房，看木車為什麼卡住', run: cart8 },
      { t: 'talk', _si: 1, map: 'W_R08_03', at: 'center', u: OV, name: '鬼族使者', pid: 'oni_envoy', text: '在紅葉茶屋聽鬼族的條件', lines: [say('oni_envoy', '鬼族的條件：山是我們的家，人類不得再砍山裡的神木。'), say('oni_envoy', '還有——鬼族要能進城買鹽。我們也要吃飯。')] },
      { t: 'fn', _si: 2, map: 'W_R08_04', text: '在山路宿場放行一次：鹽賣出去、木車過去、神木沒事', lines: [say('rep_human', '……鹽，可以讓他們買。山路，可以共用。'), say('rep_oni', '……神木以外的樹，人類可以砍。鬼族不下山搶東西。')], run: pass8run }] });
  Q.add({ id: 'c8_m2', ch: 8, main: true, after: 'c8_m1', title: '暗中的刺客', desc: '有人在宴前埋伏。', reward: { exp: 340, gold: 220 },
    /* r3.796.0：景綱帶著兩名護衛走過驛站；刺客先從兩側埋伏、再從前方截殺（第二次帶「道摩的刺客」）（356 convoy） */
    steps: [{ t: 'fn', map: 'Q_post_nikko', at: 'center', text: '護送景綱經杉林驛站，擊退刺客', run: (q, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.convoy({ map: 'Q_post_nikko', path: ['west_arrival', 'center', 'east_arrival'], speed: 0.75, title: '護送景綱', sub: '宴前有人埋伏', barLabel: '景綱安危', failTitle: '景綱被刺客纏住了', hitOrb: ['x2_core', 'fx_hit_blunt'],
          members: [{ u: 'n_t_human_guard', name: '護衛', off: -0.6, dy: -12 }, { u: 'n_kagetsuna', name: '景綱', pid: 'kagetsuna', off: 0, dy: 8, lead: 1 }, { u: 'n_t_human_guard', name: '護衛', off: 0.7, dy: 14 }],
          ambush: [{ at: 0.3, foes: ['nobushi', 'bandit_archer'], n: 4, title: '埋伏！', sub: '樹後有人' }, { at: 0.68, foes: ['nobushi', 'bandit_archer'], n: 4, side: 'front', elite: 1, title: '道摩的刺客', sub: '衝著景綱來的',
            dlg: [nar('（有一個人沒有過來。他看護衛一離開隊伍，就往送酒的方向跑了。）'), ...雪('蒼真，那個人不是衝著景綱大人來的！'), { choice: [{ label: '守著景綱', then: [say('景綱', '……多謝。宴上要是有人不信你，我替你說話。'), act(() => SETC('c8_tail', 'guard'))] }, { label: '交給護衛，我去追', then: [say('景綱', '去吧。我這裡有人。'), act(() => { SETC('c8_tail', 'lost'); G.STORY.later(4, chase8); })] }] }] }],
          lines: { start: '走吧。宴前的路，我想親自走一遍。', wait: '別離太遠。刺客等的就是落單的人。', low: '……刀擦過去了。我沒事，繼續。', end: '……到驛站了。這些刺客身上，應該帶著什麼。' } }, done); } },
      { t: 'look', map: 'Q_post_nikko', at: 'center', dx: 100, label: '刺客的密信', text: '讀刺客的密信', lines: [say('soma', '（密信：「宴中下毒於酒吞之杯，嫁禍人類，令兩族永戰。」）'), say('kagetsuna', '……道摩想讓我們打起來。'), ...丸('酒裡的毒……我聞得出來。')] }] });
  Q.add({ id: 'c8_m3', ch: 8, main: true, after: 'c8_m2', title: '赴宴', desc: '宴盟山上的和談。', reward: { exp: 360, gold: 260 },
    steps: [{ t: 'choice', _si: 0, map: 'T_akebi', at: 'center', u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', key: 'c8_feast', text: '要赴宴和談，還是突襲鬼宴？', lines: () => [say('gonroku', '宴席就在山上。酒吞大人已經在等了。'), say('magoroku|巡檢孫六', '這是天大的機會！趁他們喝酒，一口氣打上去，山就是我們的了！'),
      C('c5_truth') === 'truth' ? say('ibaraki', '（茨木從樹上躍下。）蒼真，權太的事，鬼族記得。這一次，我替你擋刀。') : say('ibaraki', '（茨木從樹上看著你。）……人類。你這次，又要找誰替罪？'), ...雪('蒼真……')],
      opts: [{ label: '赴宴和談，走正門進去', v: 'peace', lines: [...蒼('走正門。信帶著，刀要我交出去也可以。'), say('magoroku|巡檢孫六', '你瘋了！那裡面全是鬼！'), say('gonroku', '……好。我帶你去。')] },
        { label: '突襲鬼宴，搶下送酒的路', v: 'raid', lines: [say('magoroku|巡檢孫六', '早該這樣！全員上山！'), say('gonroku', '鹽跟山路才剛談好，你打算怎麼跟他們說？'), ...蒼('先把酒攔下來。後面的事，我自己去說。')] }] },
      { t: 'fn', _si: 1, skip: () => C('c8_feast') !== 'peace', map: 'W_R08_05', text: '在鬼宴會場找出被換掉的杯子', lines: [say('shuten', '……毒？這是誰放進來的？')], run: (q, done) => SCENE(q, done, S => {
        const D1 = S.who(OV, '守門的鬼', 330, 660, { face: -1 }), D2 = S.who(OV, '', 330, 780, { face: -1 }), SH = S.star('酒吞童子', 960, 640, { face: -1 }), IB = S.star('茨木童子', 1050, 652, { face: -1 }); S.prop(OBJ('banquet_guest_table'), 960, 676); [[560, 640], [760, 620], [820, 760]].forEach(([x, y], i) => { S.who(i % 2 ? OU : OV, '', x, y, { face: i ? 1 : -1 }); S.prop(OBJ('banquet_guest_table'), x + 10, y + 30); });
        const WT = S.who('n_p_heihachi', '侍者', 1230, 660, { face: -1 }); let ok = 0; const p = pass8();
        const spill = () => S.ask([nar('（眾人抵達席前，酒吞已先抿了一口。）')], [['當著大家的面打翻杯子', [...蒼('杯子放下！那酒有毒！'), nar('（蒼真打翻酒杯，落地的酒冒出黑煙。）'), nar('（旁邊的鬼正要舉杯，看見黑煙，手停在半空中。）')], 1], ['先叫茨木抓住送杯子的人', [...蒼('茨木，抓住那個送杯子的！'), nar('（茨木一把扣住侍者的手腕。杯子翻倒，酒灑了一地，冒出黑煙。）')], 2]], v => { const w = WT.n, x = w ? w.x : 1230, y = w ? w.y : 660; S.fx('x2_core', 'fx_smoke', { x: 960, y: 650, size: 70, by: 'w', tpf: 4, a: 0.9, tint: '40,20,50' }); G.SC.shake = 3;
          S.smoke(x, y, 1.3); S.gone(WT); S.prop(OBJ('paper_doll_ash'), x, y); S.cam((x + 960) / 2, 620); S.later(40, () => S.say([nar('（侍者的手忽然軟了下去，變成一張黑紙，落在酒裡。）')], () => { S.cam(); S.say(Q.sl(q, 1), () => S.end()); })); });
        const found = () => { S.rm('a'); S.rm('b'); S.rm('c'); S.later(10, spill); };
        const look = () => { S.pt('a', 600, 700, '大家用的酒壺', Lx(雪('這一壺大家都喝過了，沒事。'), ifp('shiro', '……不是這個。')), { obj: 'img:obj_banquet_sake_set', free: 1 });
          S.pt('b', 905, 700, '酒吞旁邊的杯子', () => S.say(Lx(雪('兩排杯子，只有這一只的花紋不一樣。'), ifp('shiro', '……這個。別碰。')), found), { obj: 'img:obj_banquet_cup_table', free: 1 });
          S.pt('c', 1230, 676, '收杯子的侍者', () => { if (C('c8_tail') === 'seen') return S.say(蒼('……是他。剛才混進送酒隊伍的那個。'), found); S.say([nar('（侍者低著頭收杯子，一句話也不說。）')], () => S.rm('c')); }, { obj: null, kind: 'talk', free: 1, lh: 1.1 }); };
        let st = 0; S.every(() => { if (st || G.H.x < 210) return; st = 1; const inn = () => { S.walk(D1, 330, 600, null, 1.6); S.walk(D2, 330, 850, null, 1.6); look(); };
          S.say(p === 'guide' ? [say('鬼族使者', '他替我們帶過路。讓他進去。')] : p === 'hard' ? [say('守門的鬼', '聽說山路上那場亂子，就是你弄的。刀留下。'), nar('（蒼真解下刀，交給權六。）'), say('gonroku', '我替你拿著。出來的時候，原樣還你。')] : [say('ibaraki', '讓開，我帶他進去。'), say('守門的鬼', '茨木大人……是。')], inn); }); }) },
      { t: 'fn', _si: 2, skip: () => C('c8_feast') !== 'raid', map: 'W_R08_05', text: '在鬼宴會場截下那盤酒', lines: [say('shuten', '人類……果然。')], run: (q, done) => SCENE(q, done, S => {
        const SH = S.star('酒吞童子', 960, 640, { face: -1 }), IB = S.star('茨木童子', 860, 668, { face: -1 }), AR = S.who(GD, '巡檢', 640, 720, { face: 1 }); S.who(GD, '孫六', 520, 660, { pid: 'magoroku', face: 1 }); [[900, 760], [830, 620]].forEach(([x, y]) => S.who(OV, '', x, y, { face: -1 }));
        const CV = [S.who(OU, '', 1160, 625, { face: 1 }), S.who('n_oni_child', '', 1195, 640, { face: -1 }), S.who('n_t_human_townswoman', '', 1130, 645, { face: 1 })], tb = S.prop(OBJ('banquet_guest_table'), 1260, 680, { wk: 1.5 });
        const s3 = () => { const w = S.who('n_p_heihachi', '', 1560, 700, { face: -1 }), tr = S.prop(OBJ('banquet_sake_set'), 1552, 668, { wk: 0.34 }); let go = 1; const m = S.pt('w', 1560, 716, '端酒的人', () => { go = 0; S.rm('w'); S.stop(w); S.say([nar('（端酒的人低著頭往裡走。盤子上的酒，冒著一點黑氣。）'), ...蒼('這盤不准再往前。')], () => { const n = w.n, x = n ? n.x : 1400, y = n ? n.y : 700; S.smoke(x, y, 1.3); S.gone(w); S.drop(tr); S.prop(OBJ('paper_doll_ash'), x, y); S.fx('x2_core', 'fx_smoke', { x: x - 20, y, size: 70, by: 'w', tpf: 4, a: 0.9, tint: '40,20,50' }); G.SC.shake = 3;
            S.later(30, () => S.say([nar('（端酒的人手一軟，變成一張黑紙。盤子摔在地上，酒冒出黑煙。）'), say('孫六', '……停！全都停下來！'), say('shuten', '酒裡有東西？……現在才說？我的人已經流血了。')], () => S.end())); }); }, { obj: null, kind: 'talk', free: 1, lh: 1.1 });
          S.every(() => { const n = w.n; if (!n || !go) return; if (n.x > 1080) { n.x -= 0.55; n.st = 'walk'; n.tx = n.x - 40; n.ty = n.y; n.spd = 0; n.face = -1; } else n.st = 'idle'; m.x = n.x; m.y = n.y + 16; tr.x = n.x - 12; tr.y = n.y - 28; if (S.t % 40 === 0) S.fx('x2_core', 'fx_smoke', { x: tr.x, y: tr.y - 14, size: 26, by: 'w', tpf: 4, a: 0.7, tint: '50,30,60' }); }); };
        const s2 = () => S.pt('t', 1260, 700, '擋在柱子旁的長桌', () => { S.rm('t'); let t = 0; const f = S.every(() => { tb.x += 1.6; tb.y -= 0.5; if (++t < 50) return; S.off(f); S.say([nar('（蒼真推開長桌，露出一條往外的路。）'), say('ibaraki', '……這邊！沒拿刀的先走！')], () => { CV.forEach((h, i) => S.walk(h, 1600, 720 + i * 20, () => S.gone(h), 2.6 - i * 0.2)); S.later(50, s3); }); }); }, { obj: null, free: 1 });
        S.say(Q.sl(q, 2), () => { S.cam(1010, 620); S.later(20, () => S.say([nar('（茨木身後的鬼，刀都朝著外面。柱子後面，有人抱著孩子。）'), ...雪('蒼真，他們不是要打。他們在護著後面的人！')], () => { S.cam(); S.pt('b', 640, 736, '舉著弓的巡檢', () => S.say([...蒼('把弓放下。那邊有孩子。'), say('巡檢', '可是他們拿著刀！'), ...蒼('你再射，他們才會衝過來。')], () => { S.rm('b'); S.face(AR, -1); s2(); }), { obj: null, kind: 'talk', free: 1, lh: 1.1 }); })); }); }) }] });
  Q.add({ id: 'c8_m4', ch: 8, main: true, after: 'c8_m3', title: '避難山谷', desc: '戰火波及山路，村民需要撤離。', reward: { exp: 180 }, mig: { v: 1, m: [1] },
    /* r3.843.0：月夜酒屋分兩隊撤人——自己帶一隊，另一隊由同伴帶著走，兩隊都到了酒吞才開打 */
    steps: [{ t: 'fn', _si: 'n0', map: 'W_R08_06', text: '分兩隊，把人帶到安全的地方', run: (q, done) => SCENE(q, done, S => { const ib = peace8() && truth5(), hd = pass8() === 'hard';
        const GS = [['n_t_human_townswoman', 420, 600], ['n_t_human_carrier', 370, 625], [OU, 460, 640], ['n_yuzukichi', 330, 650, 0.7], ['n_oni_child', 505, 620]].map(([u, x, y, k]) => S.who(u, '', x, y, k ? { r: k } : {})), WS = [S.who('n_stretcher_team', '', 640, 760), S.who('n_stretcher_team', '', 760, 800), S.who(OV, '鬼兵', 560, 745), S.who(OV, '', 860, 760)];
        let bar = S.prop(OBJ('pass_barrier'), 1080, 690), open = 0; const g1 = S.who(GD, '守衛', 1150, 660, { face: -1 }); S.who(GD, '', 1170, 770, { face: -1 }); const EX = 1520, lead = ib ? S.star('茨木童子', 700, 700, { face: 1 }) : null;
        const step = (h, x, y, sp) => { const n = h.n; if (!n) return 0; const dx = x - n.x, dy = y - n.y, d = Math.hypot(dx, dy); if (d < 5) { n.st = 'idle'; if (n._walk) n.clip = n._idle; return 1; } const v = Math.min(sp, d); n.x += dx / d * v; n.y += dy / d * v; n.st = 'walk'; n.tx = x; n.ty = y; n.spd = 0; if (Math.abs(dx) > 2) n.face = Math.sign(dx); if (n._walk) n.clip = n._walk; return 0; };
        const start = mine => { SETC('c8_team', mine); const A = mine === 'guest' ? GS : WS, B = mine === 'guest' ? WS : GS, oy = mine === 'guest' ? 800 : 585; let bx = B === WS ? 700 : 430, st = 0, hand = 0;
          S.every(() => { /* 我帶的隊：跟在主角後面；另一隊：由同伴帶著自己走，柵欄沒開就停在前面等 */
            const lim = open ? EX + 60 : 1000; A.forEach((h, i) => step(h, Math.min(lim, G.H.x - 64 - i * 46), Math.max(560, Math.min(830, G.H.y + (i % 2 ? 30 : -16))), 2.1));
            bx = Math.min(open ? EX + 40 : 940, bx + 1.25); B.forEach((h, i) => step(h, bx - i * 62, oy + (i % 2 ? 24 : -8), 1.6)); if (lead) step(lead, bx + 80, oy - 4, 1.7);
            if (!st && G.H.x > 930) { st = 1; atGate(() => { open = 1; }); }
            if (open && !hand && G.H.x > 1230) { hand = 1; xue(); }
            const home = X => X.every(h => !h.n || h.n.x > EX - 440); if (open && hand === 2 && st < 9 && G.H.x > 1380 && home(A) && home(B)) { st = 9; S.later(20, () => S.end()); } });
          const swap = k => { S.drop(bar); if (k) bar = S.prop(OBJ('pass_barrier_open'), 1080, 690); };
          const xue = () => { const kid = GS[4].n || {}; S.ask([nar('（一個孩子走到一半，回頭找娘。小雪伸手去牽。）'), nar('（火光照過她的手。手指淡得看不見。）'), say('孩子', '……姊姊？')], [['接過孩子的手', [nar('（蒼真牽住孩子。小雪把手縮進袖子裡，什麼也沒說。）')], 'take'], ['站到彎口，讓小雪先走', [nar('（小雪低著頭走過去，把手縮進袖子裡，什麼也沒說。）')], 'stand']], v => { SETC('c8_hand', v); hand = 2; }); };
          const atGate = ok => { if (peace8() && !hd) return S.say([nar('（守衛的手還按在刀柄上。看清楚抬擔架的人以後，他走過去，把柵欄搬開了。）'), say('守衛', '……買鹽的那個。'), say('買鹽的鬼', '……是我。'), say('守衛', '走吧。快。')], () => { swap(1); ok(); });
            if (peace8()) return S.say([say('守衛', '又是你。上次聽你的，我們堵了一個時辰。'), ...蒼('這次我自己搬。')], () => { let n = 0; S.pt('g', 1060, 706, '柵欄', () => { S.cut(1080, 690, 0.4); if (++n < 3) return; S.rm('g'); S.smoke(1080, 690, 2); swap(1); ok(); }, { obj: null, free: 1 }); });
            S.ask([say('守衛', '鬼不准過！剛剛還在打！')], [['把刀放在地上', [nar('（蒼真解下刀，放在守衛腳邊。）')], 1], ['我來抬', [nar('（蒼真接過擔架的一頭。鬼兵愣了一下，沒有放手，也沒有搶回去。）')], 2]], () => S.say([nar('（守衛看著擔架上的人，看了很久，把柵欄拉開一半。）'), say('守衛', '傷兵先走。……你們別靠過來。')], () => { swap(1); ok(); })); }; };
        S.ask([nar('（路口擠成一團。能走的客人縮在屋簷下，不敢靠近鬼兵。鬼兵把擔架護在中間，誰也不讓碰。）'), ...雪('前面的彎很窄，兩邊一起走會堵住。')], [
          ['我帶客人先走', Lx(蒼('客人跟我。擔架等前面空了再走。'), ib ? [say('ibaraki', '擔架我護著。誰敢碰，先問我。')] : 雪('擔架我陪著。……我慢慢走，他們會跟的。')), 'guest'],
          ['我護著擔架先走', [...蒼('擔架跟我。客人從旁邊的小路繞過去。'), ...雪('大家跟著我。看著腳下，一個牽一個。')], 'wound']], start); }) },
      { t: 'goto', _si: 0, map: 'W_R08_07', text: '前往避難山谷', lines: () => C('c8_feast') === 'peace' ? [say('shuten', '（酒吞捂著頭，身上冒出黑氣。）……毒進了我的身體……道摩的符……'), say('shuten', '人類……快、打倒我……在我還是我的時候！')] : [say('shuten', '既然要打，就打到底！'), say('ibaraki', '酒吞大人，我來！')] }] });
  Q.bossMod.W_R08_07 = () => C('c8_feast') === 'peace' ? { hp: 0.85, msg: '酒吞在用意志抵抗道摩的符' } : C('c8_feast') === 'raid' ? { hp: 1.2, atk: 1.15, msg: '鬼族全軍激怒' } : null;
  Q.add({ id: 'c8_s_akebi', ch: 8, title: '曙火營地', desc: '撤離的村民需要新家。', reward: { gold: 260, exp: 260, mat: { wood: 4 } }, mig: { v: 1, m: [0, 1, 3] },
    giver: { map: 'T_akebi', at: 'west_arrival', dx: 160, u: 'n_t_human_elder', name: '茂兵衛爺', pid: 'mohei', lines: [say('mohei', '老夫帶著村民逃到這裡。可這裡只有幾間破屋。'), say('mohei', '需要木材、需要稻草、還需要人手。')] },
    steps: [{ t: 'gather', _si: 0, map: 'W_R08_03', text: '收集木材與稻草', spots: [{ at: 'west_arrival', dx: 160, label: '木材' }, { at: 'center', label: '稻草' }, { at: 'east_arrival', dx: -160, label: '木材' }] },
      { t: 'talk', _si: 1, map: 'hub_city', at: 'center', dx: 300, u: 'n_p_iwakura', name: '岩藏', pid: 'iwakura', text: '到城裡請工匠幫忙', lines: () => [say('iwakura', '蓋房子？交給我！'), C('c4_well') === 'seal' && D('c7_s_workers') ? say('heihachi', '我們也去！挖礦的手，蓋房子也行！') : say('iwakura', '我叫幾個徒弟跟你上山。')] },
      /* r3.843.0：帶岩藏上山看一次，決定怎麼蓋；蓋好的樣子留在營地 */
      { t: 'fn', _si: 'n0', map: 'T_akebi', text: '帶岩藏看漏雨的屋子，決定怎麼蓋', run: (q, done) => SCENE(q, done, S => { const [hx, hy] = HUT, h = S.prop(OBJ('leaky_hut'), hx, hy), iw = S.who('n_p_iwakura', '岩藏', hx - 130, hy + 34, { pid: 'iwakura', face: 1 });
        S.pt('h', hx, hy + 18, '漏雨的屋子', () => S.ask([say('岩藏', '屋頂能補，可是人比屋子多。你說怎麼蓋？')], [
          ['蓋一間大屋', [say('岩藏', '行。那得有人先開口說要一起住。'), say('逃難的村民', '……跟鬼睡同一間？'), say('鬼族的老人', '我們也怕你們的刀。'), ...蒼('中間放一個爐子。冷了，兩邊都會靠過來。')], 'big'],
          ['分開蓋幾間小棚', [say('岩藏', '行。中間留寬一點，擔架才過得去。')], 'small']], v => { SETC('c8_house', v); S.rm('h'); let t = 0; const f = S.every(() => { t++; if (t % 22 === 0) { S.smoke(hx + (Math.random() - 0.5) * 120, hy, 1.4); G.SC.shake = 2; G.AU && G.AU.sfx && G.AU.sfx('hit'); } if (t === 70) S.drop(h); if (t < 110) return; S.off(f); S.end(); if (G.QSTAGE.decoRe) G.QSTAGE.decoRe('T_akebi'); }); }), { obj: null, free: 1 }); }, { quiet: false }) },
      { t: 'talk', _si: 2, map: 'T_akebi', at: 'west_arrival', dx: 160, u: 'n_t_human_elder', name: '茂兵衛爺', pid: 'mohei', text: '回報茂兵衛爺', lines: [say('mohei', '房子蓋起來了……'), say('mohei', '老夫活了七十年，第一次覺得，逃難也能逃出一個家。')] }] });
  const HUT = [560, 600];
  DECO({ map: 'T_akebi', when: () => F().ch8 && !C('c8_house') && !Q.isDone('c8_s_akebi'), props: [[OBJ('leaky_hut'), HUT[0], HUT[1]]] });
  DECO({ map: 'T_akebi', when: () => C('c8_house') === 'big', props: [[OBJ('long_hut'), HUT[0], HUT[1]]], who: [['n_oni_child', '鬼族的孩子', HUT[0] - 110, HUT[1] + 50, ['爐子旁邊的位子，是我的。', '隔壁的爺爺打呼好大聲。'], { pid: 'oni_child' }]] });
  DECO({ map: 'T_akebi', when: () => C('c8_house') === 'small', props: [[OBJ('small_huts'), HUT[0], HUT[1]]], who: [['n_oni_child', '鬼族的孩子', HUT[0] - 110, HUT[1] + 50, ['綠色布簾那間是我家。', '跑過去找隔壁的，只要數到五。'], { pid: 'oni_child' }]] });
  Q.add({ id: 'c8_s_kota', ch: 8, title: '小太想學劍', desc: '小太想跟蒼真學劍。', reward: { exp: 240 },
    giver: { map: 'W_R01_01', at: 'home_stand', dx: 60, u: 'n_renta', name: '小太', pid: 'kota', need: () => F().ch8, lines: [say('kota', '蒼真哥哥！我想學劍！'), say('kota', '我也想像你一樣，保護娘，保護村子。')] },
    steps: [{ t: 'talk', map: 'hub_city', at: 'gate', dx: -120, u: 'n_toma', name: '冬馬', pid: 'toma', text: '帶小太到城裡的道場',
      /* r3.843.0：先示範護住身後的人，再換小太選 */
      play: (q, nx) => SCENE(q, nx, S => { const L = Lx(Q.sl(q, 0))(), i = L.findIndex(l => /當成鬼/.test(l.text || '')) + 1, h = G.H, x = Math.round(h.x), y = Math.round(h.y) + 40, W = a => (G.SC.snap(a[0], a[1], 'walk', 200) || a); const A = W([x + 120, y]), B = W([x - 110, y]), M = W([x, y]);
        const d1 = S.prop(OBJ('scarecrow'), A[0], A[1]); S.prop(OBJ('scarecrow'), B[0], B[1]); const k = S.who('n_kota_sword', '小太', B[0] - 50, B[1] + 14, { pid: 'kota', face: 1 });
        const hit = n => { d1.jit = 5; S.cut(A[0], A[1], 0.6); S.later(12, () => { d1.jit = 0; n && n(); }); };
        const turn = () => S.ask([say('冬馬', '換你。鬼跑了，你追不追？')], [['追出去', [say('小太', '我打到了！'), say('冬馬', '回頭看看。你娘呢？'), say('小太', '……啊。')], 'go'], ['守著', [say('小太', '……我不追了。我要站在這裡。'), say('冬馬', '好。這樣的徒弟，我收。')], 'stay']], v => { if (v === 'go') { S.walk(k, A[0] - 34, A[1] + 6, () => { S.do(k, 'swing'); hit(() => S.walk(k, B[0] + 46, B[1] + 6, turn, 1.6)); }, 2.2); return; } S.do(k, 'guard'); S.later(40, () => S.say(L.slice(i), () => S.end())); });
        S.say(i > 0 ? L.slice(0, i) : L.slice(0, 3), () => S.pt('m', M[0], M[1], '站在中間擋住', () => { S.rm('m'); hit(() => { S.walk(k, B[0] + 46, B[1] + 6, turn, 1.6); }); }, { obj: null, free: 1 })); }, { quiet: false }), lines: [say('toma', '這孩子？……眼神不錯。'), say('toma', '好，我收了。'), say('kota', '謝謝師父！……蒼真哥哥，等我長大，換我保護你！')] }] });
  Q.add({ id: 'c8_s_legend', ch: 8, title: '源賴光的傳說', desc: '山路宿場的老人說起斬鬼武士的故事。', reward: { exp: 260, item: [9, 3] },
    giver: { map: 'W_R08_04', at: 'center', dx: 120, u: 'n_t_human_elder', name: '宿場的老人', lines: [say('old_man', '很久以前，有個叫源賴光的武士，帶著四天王上山斬鬼。'), say('old_man', '他的刀還留在山上的某個地方。……聽說，在火山那邊的樹海裡。')] },
    steps: [{ t: 'talk', map: 'hub_city', at: 'center', dx: 150, dy: -4, u: null, name: '時雨', pid: 'shigure', text: '回渡口向時雨打聽樹海', lines: [say('shigure', '樹海？那裡平常沒人敢進，路也認不得。'), say('shigure', '源賴光的刀……我聽過。他把刀插在山頂的鳥居下，說「等一個不殺鬼的人來拔」。')] }],
    done() { F().clueYorimitsu = 1; } });
  Q.add({ id: 'c8_after', ch: 8, main: true, postBoss: true, silent: true, title: '後日談・宴盟', need: () => F().boss_W_R08_07, reward: { exp: 260 },
    steps: [{ t: 'cut', map: 'T_akebi', lines: () => C('c8_feast') === 'peace' ? [say('shuten', '（黑氣散去的酒吞，坐在營地的篝火旁。）……頭痛死了。'), say('shuten', '人類，這杯敬你。'), C('c5_truth') === 'truth' ? say('ibaraki', '……我跟你走。道摩的帳，我要親手算。') : say('ibaraki', '……我還沒原諒人類。但道摩，我會殺。')] : [say('mohei', '鬼族退回山裡了……可是山路上，到處都是傷兵。'), say('kagetsuna', '這場仗，誰都沒贏。'), ...丸('道摩贏了。')] },
      { t: 'cut', home: 1, map: 'hub_shrine', text: '和小雪一起回神社', lines: [...雪('鬼族的人……看到我就退開了。', '酒吞說，我身上有「珠」的味道。越來越濃。', '蒼真……我的手，有時候會變得透明。')] }],
    done() { if (C('c8_feast') === 'peace' && C('c5_truth') === 'truth') Q.join('ibaraki'); } });
  Q.add({ id: 'c8_b_sake', ch: 8, boss: true, postBoss: true, title: '鬼宴的酒', desc: '酒吞想重辦一次宴會，請人類和鬼一起喝。', reward: { gold: 320, exp: 340, item: [10, 3] },
    giver: { map: 'T_akebi', at: 'center', dx: 120, u: 'n_t_oni_veteran', name: '鬼族使者', pid: 'oni_envoy', need: () => F().boss_W_R08_07 && C('c8_feast') === 'peace', lines: [say('oni_envoy', '酒吞大人說，上次的宴被毀了。這次要重辦。'), say('oni_envoy', '需要人類的米、鬼族的酒麴，還有……城裡的鹽。')] },
    steps: [{ t: 'talk', map: 'T_higashimura', at: 'center', dx: -80, u: 'n_p_gohei', name: '五平', pid: 'gohei', text: '到東村向五平要米', lines: [say('gohei', '鬼要米釀酒？……哈。'), say('gohei', '拿去吧。替我跟鬼說，喝醉了別下山。')] },
      { t: 'talk', map: 'hub_city', at: 'center', dx: 300, u: 'n_sagitsune', name: '砂狐', pid: 'sagitsune', text: '向砂狐買鹽', lines: [say('sagitsune', '鹽？給鬼族的？'), say('sagitsune', '……這次，算我請客。人和鬼能坐下來喝酒，比什麼生意都值錢。')] },
      { t: 'talk', map: 'T_akebi', at: 'center', dx: 120, u: 'n_t_oni_veteran', name: '鬼族使者', pid: 'oni_envoy', text: '把米和鹽交給鬼族',
      /* r3.843.0：封壺、開壺，人和鬼一起看著 */
      play: (q, nx) => SCENE(q, nx, S => { const L = Lx(Q.sl(q, 2))(), i = L.findIndex(l => /大笑/.test(l.text || '')), a = i > 0 ? L.slice(0, i) : [], b = i > 0 ? L.slice(i) : L, m = G.H, p = G.SC.snap(m.x + 60, m.y + 46, 'walk', 160) || [m.x + 60, m.y + 46]; let jar = S.prop(OBJ('sealed_sake'), p[0], p[1]);
        S.say(a, () => S.ask([say('鬼族使者', '這次的壺，誰來看著？只有我們看，人類不敢喝。')], [['人和鬼各一個，一起看', [nar('（五平和鬼族使者蹲在酒壺兩邊，誰也不肯先走開。）')], 1], ['只請人類看', [say('鬼族使者', '那換我們不敢喝了。再想想？')], false]], () => { S.who('n_p_gohei', '五平', p[0] + 70, p[1] + 6, { pid: 'gohei', face: -1 });
          S.pt('o', p[0], p[1] + 14, '打開酒壺', () => { S.rm('o'); S.drop(jar); jar = S.prop(OBJ('sealed_sake_open'), p[0], p[1]); S.say([say('五平', '……紙條還在，沒人動過。'), say('鬼族使者', '那我先喝。你跟著。')].concat(b), () => S.end()); }, { obj: null, free: 1 }); })); }, { quiet: false }), lines: [say('oni_envoy', '齊了！'), say('shuten', '（遠處傳來酒吞的大笑。）今晚，不醉不歸！')] }],
    done() { F().oniFriend = 1; } });
})();
