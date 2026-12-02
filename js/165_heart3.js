/* ==========================================================================
 * 神諭之地 重製版 — 165_heart3.js
 * Version : r3.307.4  (2026-12-01)　劇情點、任務人物改用人物編號綁定
 * 舊版    : r3.306.2  (2026-12-01)　台詞改用人物編號（第三批）
 * 舊版    : r3.306.1  (2026-12-01)　台詞改用人物編號（第二批）
 * 舊版    : r3.291.2  (2026-12-01)　葛葉心事改成「陪伴的溫暖」：想起那晚自己一直坐在婆婆身邊（選項與存檔鍵不變）
 * 舊版    : r3.278.1  (2026-12-01)　白狼→白丸；守珠者
 * 舊版    : r3.246.0  (2026-11-28)　r3.246.0：暴雨結局（小雪沒回來）的白丸片段改成在鳥居下等她，不再睡在房門前
 * 舊版    : r3.218.0  (2026-11-28)　r3.218.0：補齊回響（天狗長者／汀江再訪、茨木×葛葉、鬼宴加長、大連攜喊話、結局片段）
 * 舊版    : r3.217.0  (2026-11-28)　r3.217.0：新增。白丸、葛葉、茨木的心事重寫（操作段、抉擇）與解開後的回響
 * 內容    : 1. 白丸「守門的理由」：澄岳 → 門前守 30 秒（白丸在隊伍時受傷減半）→ 雪的殘影（qc.shiro_end = stay｜touch）。
 *           2. 葛葉「狐火與爐火」：共灶 → 冬乃 → 借三家火（鬼鍛冶／阿澄／炭婆婆的舊灶）→ 共灶（qc.kuzuha_end = guard｜warm）。
 *           3. 茨木「霧裡的野菊」：霧裡的阿菊（賴光在隊伍時把渡邊綱的事說開）→ 火燒村 45 秒內依序找三處 → 井邊（qc.ibaraki_end = thanks｜cry）。
 *           4. 回響：接在 164 的回響清單後面（每個一次，每次進圖最多一個）。
 * 依賴    : 163_heart、164_heart2、53_quest、49_party、05_dialog。
 * 存檔    : qc.shiro_a／shiro_end／kuzuha_a／kuzuha_1／kuzuha_b／kuzuha_end／ibaraki_a／ibaraki_end；flags.he_<回響編號>。
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST, PY = G.PARTY, SC = G.SC, H = G.H, HT = G.HEART; if (!Q || !PY || !HT) return;
  const F = () => G.SAVE.data.flags, say = Q.say, nar = t => say('', t), act = fn => ({ do: fn });
  const qc = () => (G.SAVE.data.qc = G.SAVE.data.qc || {}), setC = (k, v) => act(() => { qc()[k] = v; G.SAVE.markDirty(); }), C = k => qc()[k];
  const inP = id => !!(PY.list && PY.list.some(p => p && p.id === id)), later = (n, f) => G.STORY.later(n, f), D = id => Q.isDone(id);
  const pick = (label, k, v, lines) => ({ label, then: [setC(k, v)].concat(lines) });

  /* ============================ 白丸 ============================ */
  const GATE = 'W_R06_05';
  { const q = Q.by.c6_s_shiro; if (q) { q.desc = '白丸想再去看一次八岐試煉場的那扇門。';
    q.steps = [{ t: 'talk', map: GATE, at: 'center', dx: 160, u: 'n_chogaku', name: '澄岳', pid: 'chogaku', text: '到八岐試煉場找澄岳', lines: [say('chogaku', '又是你們。……白丸，你上次在那扇門前，站了一整夜。'), say('shiro', '……門，會開嗎。'),
        say('chogaku', '試煉場的門，只對「還有話沒說完的人」開。開了，出來的不一定是你想見的。'),
        { choice: [pick('白丸，你想見誰？', 'shiro_a', 'ask', [say('shiro', '……一個叫我等的人。')]), pick('不想說也沒關係。', 'shiro_a', 'rest', [say('shiro', '……要說。不說，門不會開。')])] },
        say('shiro', '三百年前，我還是一隻小狗。被丟在神社的石階下，是一個穿白衣的巫女撿到我的。'), say('shiro', '她叫雪。……跟小雪一樣的名字，一樣的臉。'),
        say('shiro', '走進寶珠的那天晚上，她摸著我的頭說：「白丸，幫我守著門。等我回來。」'), say('shiro', '我就一直守著。守到變成了妖，守到忘記自己原本是什麼樣子。'), say('shiro', '……她沒有回來。')] },
      { t: 'hold', map: GATE, at: 'center', sec: 30, waves: 3, n: 3, text: '守住門前 30 秒，一隻都不能過去', lines: [nar('（門縫透出白光。「沒說完的話」化成了影子，從四周湧過來。）'), say('shiro', '蒼真。門開之前，一隻都不能過去。'),
        act(() => { later(90, () => { if (SC.id === GATE) G.UI.toast('白丸：「三百年，我一步都沒退過。」'); }); later(60 * 21, () => { if (SC.id === GATE && Q.hold && Q.hold.q === q) G.UI.toast('白丸：「……門，在動。」'); }); })] },
      { t: 'cut', map: GATE, lines: [nar('（門開了一道縫。一個白衣的巫女，站在光裡。）'), say('yuki|雪的殘影', '……白丸？'), say('yuki|雪的殘影', '長這麼大了。我撿到你的時候，你還沒有我的手掌大。'), say('shiro', '…………'),
        say('shiro', '妳說，等妳回來。'), say('yuki|雪的殘影', '嗯。我說了。'), say('yuki|雪的殘影', '對不起。那句話，是我怕你跟進來，才說的。'), say('shiro', '……我知道。'), say('shiro', '知道了三百年。還是等。'),
        say('xue', '（小雪躲在你背後，看著那張跟自己一樣的臉。）……她，是我嗎？'), say('yuki|雪的殘影', '不是喔。妳是妳。只是剛好，也有一隻很固執的狗。'),
        say('yuki|雪的殘影', '白丸。門要關了。你可以跟我走。這一次，我不會叫你等。'),
        { choice: [pick('白丸，去吧。我們等你。', 'shiro_end', 'stay', [nar('（白丸往前走了一步。停住。）'), say('shiro', '……不。'), say('shiro', '蒼真。「我們等你」這句話，你不准再說。'), say('shiro', '等的人有多苦，我比誰都清楚。我不讓你們等。'), say('yuki|雪的殘影', '……這樣啊。你已經有，不想讓他們等的人了。')]),
          pick('（抓住白丸的鬃毛，不放手。）', 'shiro_end', 'touch', [say('shiro', '……蒼真。手放開。我不走。'), say('shiro', '我只是想走近一點。讓她摸一下頭。'), nar('（雪的手穿過光，放在白丸頭上。白丸閉上了眼睛。）'), say('yuki|雪的殘影', '辛苦了。門，不用再守了。'), say('shiro', '……還要守。只是換一扇。')])] },
        say('yuki|雪的殘影', '那個孩子，拜託你了。'), say('shiro', '不用妳拜託。'), nar('（門關上了。白丸在門前站了很久，然後仰起頭，長長地嚎了一聲。）'),
        say('shiro', '……雪要我守的，不是一扇門。是門後面的人。'), say('shiro', '這一次，我不會讓任何人一個人走進去。'), say('shiro', '包括你，蒼真。你要是敢一個人衝到最前面，我就咬你。'), say('soma', '好。那我們一起守。'), nar('（白丸哼了一聲，轉身走回隊伍。尾巴輕輕晃了一下。）')] }]; }
    const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { if (typeof atk === 'number' && Q.hold && Q.hold.q && Q.hold.q.id === 'c6_s_shiro' && inP('shiro')) arguments[0] = atk * 0.5; return hh0.apply(this, arguments); }; }

  /* ============================ 葛葉 ============================ */
  const SUMI = 'W_R05_01';
  { const q = Q.by.c5_s_kuzuha; if (q) { q.desc = '葛葉想點一口熱的灶。她一直覺得，自己什麼都沒給過婆婆。';   /* r3.291.2：主題改成「陪伴的溫暖」：暖不了婆婆的手 → 想起那晚自己一直坐在她身邊 */
    q.steps = [{ t: 'look', map: SUMI, at: 'center', dx: -60, label: '共灶', text: '陪葛葉到炭里的共灶前', lines: [nar('（葛葉蹲在灶口前，掌心浮著一團青白色的狐火。火碰到柴，柴卻連煙都不冒。）'),
        say('kuzuha', '狐火是冷的火。照得亮夜路，嚇得跑壞人，可是煮不熟一碗飯，也暖不了一個人的手。'), nar('（說到「手」的時候，她把手縮進了袖子裡。）'),
        say('kuzuha', '養大我的是一個燒炭的婆婆。她走的那晚，我把整間屋子照得跟白天一樣。'), say('kuzuha', '她的手，還是冰的。'),
        say('kuzuha', '她把我養這麼大，我連讓她暖一點都辦不到。……後來誰問起她，我就躲。'),
        { choice: [pick('那一晚，妳一直陪著她？', 'kuzuha_a', 'ask', [say('kuzuha', '……嗯。'), say('kuzuha', '陪著有什麼用。火都暖不了。')]),
          pick('想點一口熱的灶，給婆婆看？', 'kuzuha_a', 'shrine', [say('kuzuha', '……嗯。'), say('kuzuha', '用我自己的手點。這次要是熱的。')])] },
        say('kuzuha', '冬乃在那邊。……陪我去問，熱的灶要怎麼點。')] },
      { t: 'talk', map: SUMI, at: 'center', dx: 200, u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', text: '問冬乃該怎麼點灶', lines: [say('fuyuno', '點不著？那當然。灶火是要「借」的。'), say('fuyuno', '炭里的規矩：新來的人，要跟三戶鄰居各借一根炭。借了火，就是一家人了。'),
        say('fuyuno', '……等等，妳是炭婆婆家的小狐狸？她以前常拎著碗來我這兒坐。粥沒喝幾口，話倒講了一大鍋。'), say('kuzuha', '……她在家也是。'), nar('（葛葉的嘴角動了一下，又抿了回去。）'),
        say('fuyuno', '借火的人，得自己開口。別人不能替她說。'), say('fuyuno', '蒼真，你只能在旁邊陪著。'), say('kuzuha', '……那你就站旁邊。不准走遠。')] },
      { t: 'talk', map: SUMI, at: 'center', dx: -340, u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', text: '第一家：陪葛葉向鬼鍛冶借火', lines: [say('gonroku', '狐？狐來借火？妳自己不是有火嗎。'), say('kuzuha', '…………'),
        { choice: [pick('（輕推她的背：說實話。）', 'kuzuha_1', 'true', [say('kuzuha', '我的火是冷的。'), say('kuzuha', '……我想要熱的。'), say('gonroku', '……哈。老實。拿去。')]),
          pick('（什麼都不做，看她怎麼說。）', 'kuzuha_1', 'bluff', [say('kuzuha', '我、我只是看你們的火太弱，來幫你們顧一下！'), say('gonroku', '……耳朵都垂下來了，還嘴硬。'), say('gonroku', '拿去拿去。')])] },
        nar('（葛葉捧著第一根炭，回頭看了你一眼。確定你還在，才往下一家走。）')] },
      { t: 'look', map: SUMI, at: 'center', dx: 420, label: '阿澄的家門口', text: '第二家：陪葛葉向阿澄借火', lines: [say('sumi', '……妳是炭婆婆養的那隻小狐狸吧。'), say('kuzuha', '……妳認得我？'),
        say('sumi', '認得。婆婆每次來買鹽，都多買一塊糖。她說，家裡有個愛吃甜的。'), say('kuzuha', '…………'), say('kuzuha', '她都說，是買給自己的。'),
        say('sumi', '婆婆走的那晚，是我去熄的灶。屋裡亮得跟白天一樣，整條街都看得見。'), say('kuzuha', '……是我。我一直點火，停不下來。'),
        say('sumi', '我進門的時候，妳已經靠著床邊睡著了。婆婆的手，擱在妳手心裡。'), say('sumi', '她的臉是笑著的。這根炭從她的灶裡分出來，我一直留著。'),
        nar('（葛葉接過第二根炭。她沒有說話，只是一直低頭看著自己的手心。）')] },
      { t: 'look', map: SUMI, at: 'center', dx: 640, label: '塌了一半的舊屋', text: '第三家：炭婆婆的舊灶', lines: [nar('（屋子塌了一半。灶還在，裡面只有冷掉的灰。床的位置，只剩一塊磨亮的地板。）'),
        nar('（葛葉在那塊地板前站了很久，然後慢慢蹲下，背靠著牆。）'),
        say('kuzuha', '那晚，婆婆一直拉著我。我以為她冷，火就越點越大。'), say('kuzuha', '後來，她把扇子合起來了。我還以為，是嫌我吵。'),
        say('kuzuha', '我只要一起身去添火，她的手指就收緊一點。'), say('kuzuha', '我坐回來，她才鬆開。'),
        nar('（葛葉掌心的狐火晃了一下，暗了。）'), say('kuzuha', '……她要的不是火。'), say('kuzuha', '是我坐在那裡。'),
        say('kuzuha', '我陪了她一整晚。這件事，我自己都忘了。'),
        { choice: [pick('那就還火。把前兩根炭，先放進這裡。', 'kuzuha_b', 'give', [say('kuzuha', '……還火？'), nar('（葛葉把炭放進冷灶。狐火在旁邊照著。灶裡，慢慢亮了。）'), say('kuzuha', '婆婆。我回來了。'), say('kuzuha', '……這次我坐著，不走。')]),
          pick('灰也是火留下來的。帶一把走。', 'kuzuha_b', 'ash', [nar('（葛葉捧起一把灰，小心地包進袖子裡。）'), say('kuzuha', '……婆婆的灶，我帶著走。'), say('kuzuha', '以後我坐在哪裡，就在哪裡點。')])] },
        say('kuzuha', '……走吧。共灶那邊，大家還在等。')] },
      { t: 'cut', map: SUMI, lines: [nar('（葛葉把炭放進共灶。她的狐火在旁邊輕輕照著，像是在替它擋風。）'), nar('（灶裡「噗」地一聲，燒起來了。）'), say('kuzuha', '……點、點著了？'),
        say('fuyuno', '點著了。站著幹嘛？坐下吃飯。'), nar('（葛葉愣了一下。冬乃已經把一張凳子推到她腳邊。）'), nar('（她坐了下來。旁邊的鬼族工人挪了挪，讓出半張桌子。）'),
        say('kuzuha', '……蒼真。'), say('kuzuha', '我一直以為，我什麼都沒給婆婆。'),
        say('kuzuha', '可是她要我坐下，我坐下了。那一晚，我們兩個一直在一塊。'), say('kuzuha', '……原來那樣，也算數。'),
        { choice: [pick('有人陪著，就是暖的。', 'kuzuha_end', 'guard', [say('kuzuha', '……嗯。'), say('kuzuha', '那以後你守夜，我坐你旁邊。不准嫌我吵。')]),
          pick('妳本來就很暖了。', 'kuzuha_end', 'warm', [say('kuzuha', '！'), say('kuzuha', '笨、笨蛋！這種話不要突然說啦！'), nar('（葛葉的尾巴，整個炸開了。）')])] },
        say('soma', '神社的灶，也一直有妳的位置。'), say('kuzuha', '……笨蛋。這種話，要早點說啦。'), nar('（說完，她又往你這邊挪了一點。）')] }]; } }

  /* ============================ 茨木 ============================ */
  const FOG = 'W_R11_03'; let FR = null;
  const kiku1 = () => [nar('（霧裡站著一個人類少女，穿著很舊的農家衣服，手上拿著一束野菊。）'), say('ibaraki', '……阿菊？'), say('kiku', '小茨。妳的手臂……怎麼了？'), say('ibaraki', '被一個叫渡邊綱的人類砍掉的。……很久以前的事了。'), say('kiku', '妳還是那麼愛逞強。'),
    say('ibaraki', '（茨木轉向你，聲音很低。）……三百年前，我還是人類村子裡的孩子。長了角，大家都怕我，只有阿菊不怕。'), say('ibaraki', '後來領主說村子藏了鬼，放了火。我活下來了，阿菊沒有。'), say('ibaraki', '從那天起，我就恨人類。恨到現在。')]
    .concat(inP('yorimitsu') ? [say('yorimitsu', '……渡邊綱，是我的家臣。'), say('ibaraki', '我知道。'), say('yorimitsu', '砍妳手臂的命令，是我下的。'), say('ibaraki', '我也知道。從妳入隊那天，就知道。'), say('yorimitsu', '那妳為何不動手。'),
      say('ibaraki', '因為那天晚上，我也正要去殺人。綱砍的，是一隻要殺人的鬼。……砍得沒錯。'), say('ibaraki', '可是我要去殺的那個領主，放火燒了我的村子。妳的武士，護的是那種人。'), say('yorimitsu', '…………是。'),
      { choice: [pick('賴光，妳欠她一句話。', 'ibaraki_a', 'sorry', [say('yorimitsu', '……茨木童子。那一刀，我不道歉。'), say('yorimitsu', '那個領主，我道歉。'), say('ibaraki', '……哼。分得真清楚。'), say('ibaraki', '……夠了。這樣就夠了。')]),
        pick('這筆帳，妳們自己算。', 'ibaraki_a', 'duel', [say('ibaraki', '打完道摩，我跟妳打一場。輸的請酒。'), say('yorimitsu', '一言為定。')])] },
      say('kiku', '小茨，妳又在跟人吵架。'), say('ibaraki', '……沒有吵。')] : []);
  { const q = Q.by.c11_s_ibaraki; if (q) { q.desc = '黃泉的霧裡，茨木看見了一個不該在這裡的人。';
    q.steps = [{ t: 'look', map: FOG, at: 'center', dx: -100, label: '霧裡的少女', text: '在覆聲雙崖找茨木看見的人', lines: kiku1 },
      { t: 'cut', map: FOG, lines: [nar('（霧，變成了火。三百年前的村子，在你們眼前燒了起來。）'), say('ibaraki', '……是那個晚上。'), say('kiku', '小茨——妳在哪裡——'), say('ibaraki', '蒼真。跟我來。我要再看一次。'), nar('（火勢很快。在火燒過來之前，依序找到三個地方。）')] },
      { t: 'look', map: FOG, at: 'center', dx: -360, label: '倒下的門', text: '在火裡找（1／3）：倒下的門', lines: [say('ibaraki', '這裡是阿菊家。'), say('ibaraki', '……門，是從外面被釘死的。')] },
      { t: 'look', map: FOG, at: 'center', dx: 140, label: '井邊', text: '在火裡找（2／3）：井邊', lines: [say('ibaraki', '她把我推進井裡。'), say('ibaraki', '說：「小茨有角，會被先殺。妳躲好。」')] },
      { t: 'look', map: FOG, at: 'center', dx: 400, label: '井蓋上的野菊', text: '在火裡找（3／3）：井蓋上的野菊', lines: [say('ibaraki', '……我在井底，聽了一整晚。'), say('ibaraki', '我有角，有爪，有力氣。那天晚上，我躲在井裡。'), say('ibaraki', '我恨的不是人類。'), say('ibaraki', '是那個不敢出來的自己。')] },
      { t: 'cut', map: FOG, lines: [nar('（火熄了。霧又回來。阿菊站在井邊。）'), say('kiku', '小茨，我一直想告訴妳。'), say('kiku', '那天晚上，我不是因為妳死的。是因為點火的人。'), say('kiku', '妳恨點火的人，沒關係。可是不要連我也一起恨進去——我也是人類啊。'),
        say('kiku', '還有。是我把妳推進去的。妳沒有躲。是我不讓妳出來。'), say('kiku', '那是我這輩子，做得最對的一件事。妳不可以說它是錯的。'), say('ibaraki', '…………'),
        { choice: [pick('茨木，謝謝她。', 'ibaraki_end', 'thanks', [say('ibaraki', '……阿菊。'), say('ibaraki', '謝謝妳。讓我活下來。'), say('ibaraki', '我活了三百年，都在浪費。剩下的，我好好用。'), say('kiku', '嗯。這才是小茨。')]),
          pick('茨木，妳可以哭。', 'ibaraki_end', 'cry', [say('ibaraki', '鬼不哭。'), say('kiku', '騙人。妳小時候，被蜜蜂叮了就哭。'), say('ibaraki', '……那是痛。'), nar('（茨木的肩膀，在抖。）'), say('ibaraki', '……現在，也很痛。')])] },
        say('kiku', '妳身邊的這些人，有幾個也是人類吧？他們看妳的眼神，跟我以前一樣。'), nar('（少女把野菊放在茨木手上，身影慢慢淡進霧裡。）'),
        say('ibaraki', '（茨木握著花，很久都沒有動。）……蒼真。'), say('ibaraki', '我還是不喜歡人類。……可是你們幾個，我不討厭。'), say('ibaraki', '最後一戰，我站在你旁邊。')] }]; } }
  const fireOn = () => { const s = Q.state('c11_s_ibaraki'); return !!s && !s.done && s.s >= 2 && s.s <= 4 && SC.id === FOG; };
  function fireStep() { if (!fireOn()) { FR = null; return; } if (G.DLG.active() || SC.trans) return;
    if (!FR) { const d = SC.def, st = [H.x, H.y], foes = (d.foes || []).slice(0, 2); FR = { t: 45 * 60, st, n: 0 }; G.UI.banner('火燒過來了', '45 秒內依序找到三個地方'); if (G.AFX) G.AFX.pre(['b_ezo']);
      if (foes.length) G.ASSET.enemies(foes).then(() => { if (!FR || SC.id !== FOG) return; for (let i = 0; i < 3; i++) { const p = (SC.snap && SC.snap(st[0] + 220 + i * 200, st[1], 'open', 200)) || [st[0] + 220 + i * 200, st[1]]; const e = G.spawnOni(p[0], p[1], 20 + i * 12, null, foes[i % foes.length]); if (e) e.name = '縱火武士的幻影'; } }); return; }
    if (G.AFX && FR.t % 14 === 0) G.AFX.play('b_ezo', 'fx_heat_embers', { x: H.x + (Math.random() - 0.5) * 900, y: H.y - 20 - Math.random() * 220, size: 150 + Math.random() * 90, by: 'h', tpf: 4, fb: () => { } });   /* 火星：沿用手繪素材 */
    if (--FR.t <= 0) { FR.t = 45 * 60; FR.n++; H.x = FR.st[0]; H.y = FR.st[1]; for (const P of PY.list || []) { P.x = H.x - 30; P.y = H.y + 6; } SC.shake = 8; G.UI.banner('火牆倒下來了', '你們被逼回了村口'); if (FR.n === 1) G.UI.toast('茨木：「……再一次。這次，我不躲。」'); } }

  /* ============================ 回響 ============================ */
  const shrine = () => SC.id === 'hub_shrine', safe = () => HT.safe(), EC = HT.T && HT.T.echo;
  if (EC) EC.push(
    { id: 'w1', q: 'c6_s_shiro', ok: shrine, L: () => C('shiro_end') === 'touch' ? [nar('（小雪坐在拜殿前，替白丸梳毛。）'), say('xue', '牠今天讓我摸頭了。以前都不給摸。'), say('shiro', '……只有今天。')] : [nar('（白丸沒有趴在鳥居下。牠趴在小雪的房門口。）'), say('shiro', '……門，換了。'), say('shiro', '這一扇，不會有人叫我等。')] },
    { id: 'w2', q: 'c6_s_shiro', ok: () => shrine() && !!F().ch7, L: () => [say('xue', '白丸。如果我也走進很遠的地方……'), say('shiro', '我跟進去。'), say('xue', '我叫你等呢？'), say('shiro', '不聽。'), say('xue', '（小雪把臉埋進白丸的毛裡。）……嗯。')] },
    { id: 'w3', q: 'c6_s_shiro', ok: () => SC.id === 'W_R11_01', L: () => [say('shiro', '這扇門後面，她走過。'), say('shiro', '這次，我走前面。')] },
    { id: 'w4', q: 'c6_s_shiro', ok: () => safe() && !!F().ch12, L: () => C('shiro_end') === 'touch' ? [say('shiro', '她摸過的地方，還是暖的。'), say('shiro', '……夠我打完這一仗。')] : [say('shiro', '誰都不准說「等我」。'), say('shiro', '要走，一起走。')] },
    { id: 'k1', q: 'c5_s_kuzuha', ok: shrine, L: () => [nar('（葛葉蹲在神社的灶前，用狐火替爐火擋風。）'), say('matsu', '這孩子最近天天來顧灶，飯都比較香。'), say('kuzuha', '……才沒有天天。')] },
    { id: 'k2', q: 'c5_s_kuzuha', ok: () => SC.id === SUMI, L: () => [say('fuyuno', '妳的碗，我放在架上第三格。'), say('kuzuha', '……我有碗？'), say('fuyuno', '借了火的人，都有。'), C('kuzuha_b') === 'ash' ? say('kuzuha', '（葛葉摸了摸袖子裡的那包灰。）……婆婆，我有碗了。') : say('kuzuha', '……那、那我下次帶糖來。')] },
    { id: 'k3', q: 'c5_s_kuzuha', ok: () => safe() && inP('kuzuha') && inP('ibaraki'), L: () => [say('ibaraki', '妳是被人類養大的狐。'), say('kuzuha', '妳是被人類燒掉家的鬼。'), say('ibaraki', '……我們為什麼，都還站在人類這邊。'), say('kuzuha', '因為有人分我們炭啊。')].concat(D('c11_s_ibaraki') ? [say('ibaraki', '……我也有人分過。很久以前。一束花。')] : []) },
    { id: 'k4', q: 'c5_s_kuzuha', ok: () => safe() && !!F().ch12, L: () => C('kuzuha_end') === 'warm' ? [say('kuzuha', '蒼真。打完回來，灶我先點好。'), say('kuzuha', '……不、不是為了你。是大家都要吃飯。')] : [say('kuzuha', '蒼真。打完回來，我坐你旁邊吃飯。'), say('kuzuha', '……所以你要回來。')] },
    { id: 'i1', q: 'c11_s_ibaraki', ok: shrine, L: () => [nar('（茨木的角上，綁著一朵乾掉的野菊。）'), say('xue', '茨木，那個花……'), say('ibaraki', '不准碰。'), say('ibaraki', '……看可以。')] },
    { id: 'i2', q: 'c11_s_ibaraki', ok: () => safe() && inP('ibaraki') && inP('yorimitsu') && !!C('ibaraki_a'), L: () => C('ibaraki_a') === 'sorry' ? [nar('（賴光把一壺酒放在茨木旁邊。兩個人都沒說話，各喝各的。）'), say('ibaraki', '……難喝。'), say('yorimitsu', '下次換妳帶。')] : [say('ibaraki', '喂。別死在道摩手上。'), say('ibaraki', '妳欠我一場。'), say('yorimitsu', '彼此彼此。')] },
    { id: 'i3', q: 'c11_s_ibaraki', ok: () => SC.id === 'hub_city', L: () => [nar('（一個人類小孩，盯著茨木的角看。）'), nar('（茨木蹲了下來。）'), say('ibaraki', '……不怕？'), say('孩子', '不怕。'), say('ibaraki', '…………'), say('ibaraki', '以前也有一個人，這樣說。')] });

  /* ---------- r3.218.0：補齊回響（再訪、鬼宴、招式喊話、結局片段） ---------- */
  if (EC) EC.push(
    { id: 'h6', q: 'c9_s_hayate', ok: () => SC.id === 'W_R04_04', L: () => [say('tengu_elder', '……他叫你掃墳？'), say('hayate', '嗯。'), say('tengu_elder', '哼。'), say('tengu_elder', '那我這把老骨頭，也去一趟。……只是順路。')] },
    { id: 's6', q: 'c10_s_shion', ok: () => SC.id === 'W_R10_01', L: () => [say('migiwae', '哭過了？'), say('shion', '嗯。'), say('migiwae', '那就好。眼睛腫的樣子，也像她。'), say('shion', '……婆婆！')] },
    { id: 'i4', q: 'c11_s_ibaraki', ok: () => safe() && inP('kuzuha') && inP('ibaraki') && !D('c5_s_kuzuha'), L: () => [say('kuzuha', '茨木，妳角上那朵花……'), say('ibaraki', '人類給的。'), say('kuzuha', '……人類也會給妳東西？'), say('ibaraki', '很久以前。一束。'), say('ibaraki', '……我到現在才敢戴。')] });
  { const q = Q.by.c8_m3, s = q && q.steps.find(x => x.t === 'choice'); if (s) { const L0 = s.lines; s.lines = () => { const L = (typeof L0 === 'function' ? L0() : L0).slice(), i = L.findIndex(x => x && (G.WN ? G.WN(x) : x.who) === '葛葉' && /鬼族的宴席上/.test(x.text || ''));   // 鬼宴：葛葉的話依抉擇加長
      if (i >= 0 && C('kuzuha_end')) L.splice(i + 1, 0, C('kuzuha_end') === 'warm' ? say('kuzuha', '……我、我今天可以坐裡面嗎。') : say('kuzuha', '我坐你旁邊。有人灌你酒，我就用狐火把杯子冰起來。')); return L; }; } }
  { const SH = { hayate: ['c9_s_hayate', '颯：「師父，看好了——！」'], shion: ['c10_s_shion', '汐音：「水還在——！」'], shiro: ['c6_s_shiro', '白丸：「這扇門，誰都別想過！」'], kuzuha: ['c5_s_kuzuha', '葛葉：「你的火，我來擋風！」'], ibaraki: ['c11_s_ibaraki', '茨木：「阿菊，看著——！」'] };
    const c0 = PY.cast; if (c0) PY.cast = function (P, ch) { const r = c0.apply(this, arguments); try { const h = P && SH[P.id]; if (r && h && ch === 'grandCombo' && D(h[0])) G.UI.toast(h[1]); } catch (e) { } return r; }; }   // 大連攜喊話
  const endWrap = () => { const q = Q.by.c12_end, s = q && q.steps[0]; if (s && !s._h3) { s._h3 = 1; const L0 = s.lines; s.lines = () => { const L = (typeof L0 === 'function' ? L0() : L0).slice(), X = [];   // 結局片段
      if (D('c9_s_hayate')) X.push(nar('（雷鳴高原的崖邊。七道刻痕旁，多了一束新的花。）'));
      if (D('c10_s_shion')) X.push(nar('（海邊，一個穿著歪袖巫女服的女孩，對著海，唱完了整首歌。）'));
      if (D('c6_s_shiro')) X.push(nar(G.SAVE.data.flags.ending === 'storm' && !G.SAVE.data.flags.endBreak ? '（神社的鳥居下，白丸每天都坐在那裡，望著後山的方向。雨淋濕了牠的毛，牠也不走。）' : '（神社的鳥居下，沒有白丸。牠趴在一扇房門前，睡得很沉。）'));
      if (D('c5_s_kuzuha')) X.push(nar('（炭里的架上，第三格的碗，還是溫的。）'));
      if (D('c11_s_ibaraki')) X.push(nar('（黃泉路口的井邊，有人放了一束野菊。）'));
      L.splice(Math.max(0, L.length - 1), 0, ...X); return L; }; } };
  { const bt0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => bt0().then(r => { try { endWrap(); } catch (e) { } return r; }); }   // 其他模組也在開機後改結局台詞：最後才包，保證在最外層

  /* ============================ 接線 ============================ */
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); if (G.mode !== 'play') return; try { if (FR || G.t % 20 === 0) fireStep(); } catch (e) { console.warn('heart3', e); FR = null; } };
  const ud0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ud0(); if (G.mode !== 'play' || G.DLG.active() || !FR) return; const s = Math.ceil(FR.t / 60); G.txt('火燒過來　剩 ' + s + ' 秒', G.LW / 2, 96 * G.FS(), 15, s <= 10 ? '#ff9a7a' : '#ffd6a0', 'center', G.FONT_S, 900); };
  /* 終章開戰：茨木的話依抉擇分版 */
  const to0 = G.UI.toast.bind(G.UI); G.UI.toast = function (m) { if (typeof m === 'string' && m.indexOf('茨木：「阿菊，妳看著。') === 0 && C('ibaraki_end') === 'cry') arguments[0] = '茨木：「阿菊。我出井了。」'; return to0.apply(G.UI, arguments); };
  HT.T3 = { fr: () => FR };
})();
