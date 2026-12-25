/* ==========================================================================
 * 神諭之地 重製版 — 104_side.js
 * Version : r3.844.0  (2026-12-25)　任務改版第一批（第 1、2、8、9 章、東村）與第二批（地圖上的妖怪、變異的人和劍豪、整條路堵住、千代丸和鈴）
 * 舊版    : r3.842.0  (2026-12-25)　調查物件換成對的圖和大小；劍豪聽到傳聞後一定遇得到、會來道場；汐音的歌自己唱完；公告板委託名稱和地點一致；河岸町交任務的人站對位置；白羽交給颯；守護之龍列進任務頁
 * 舊版    : r3.487.0  (2026-12-01)　奧丁只留王座、泉邊女神大小、調查點改名
 * 舊版    : r3.307.4  (2026-12-01)　劇情點、任務人物改用人物編號綁定
 * 舊版    : r3.306.1  (2026-12-01)　台詞改用人物編號（第二批）
 * 舊版    : r3.282.0  (2026-12-01)　「扛」改成承擔／分擔
 * 變更    : r3.62.0 新增。F 項目第二批：
 *           1. 各章支線再補 2 條（共 24 條）：A＝探索區討伐（到該章探索區打倒指定數量後回報）；B＝尋物／問話（章節地圖調查 3 處後送到兩岸城）。
 *           2. 立約殿最終抉擇（第 12 章「終焉高台」開頭）：
 *              分給所有人（重新立約）＝照原本條件判定結局；讓小雪成為封印＝無名結局；打碎寶珠＝暴雨結局。
 *           ・任務在開機載入世界資料後才建立（需要章節地圖 id），只建立一次。
 * 存檔    : qc.c12_final（最終抉擇）；任務進度沿用 53_quest。
 * 依賴    : 53_quest（Q.add、by、choice、bond、xue）、52_hub（firstOf／ids）、98_explore（探索區場景 E<章>_<n>）。
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST, F = () => G.SAVE.data.flags; if (!Q) return;
  const say = (who, text) => ({ who, text });
  /* [章, A 委託人, A 名字, A 內容, A 台詞, A 回報台詞, B 委託人, B 名字, B 內容, B 三處, B 收件人, B 收件台詞] */
  const SIDE = [
    [1, 'n_p_kinu', '阿絹', '獸徑上的鬼', '聚落採藥都走杉林裡那條獸徑，現在沒有人敢去了。', '獸徑走得過去了！我明天就去採藥。', 'n_t_human_carrier', '木匠多吉', '多吉的工具箱', ['倒下的籬笆', '水車旁', '竹林口'], 'n_t_human_townswoman', '這是我家老頭子的鑿子……他每天都在找。謝謝你。'],
    [2, 'n_t_kappa_mentor', '河童長者', '共岸河堤的水妖太多', '河堤那邊的水妖不聽河童的話，把魚都趕跑了。', '魚回來了。河童欠你一次。', 'n_p_otoku', '阿常婆婆', '河童的小皿', ['河邊石頭', '蘆葦叢', '小橋下'], 'n_t_kappa_mentor', '小皿找回來了？這孩子終於能下水了。'],
    [3, 'n_t_fox_elder', '狐族長者', '跑進鐘乳洞的野狐', '有幾隻年輕的狐狸被道摩的符迷了心……請把牠們打醒。', '牠們醒了，正在跟村民道歉呢。', 'n_sagitsune', '鷺狐', '嫁入行列的鈴鐺', ['稻架下', '鳥居旁', '田埂'], 'n_t_fox_elder', '這是新娘的鈴鐺……狐族會好好收著。'],
    [4, 'n_t_tengu_elder', '天狗長者', '林間坂的雷妖', '雷脈被攪亂之後，雷妖跑到苔石林間坂到處亂劈。', '雷停了。天狗們能飛了。', 'n_p_heihachi', '平八', '礦坑的平安符', ['坑道口', '吊橋邊', '雷石堆'], 'n_t_human_townswoman', '平安符……他說過一直帶在身上。'],
    [5, 'n_t_oni_veteran', '鬼鍛冶權六', '富士望道的野盜搶了鬼族的炭', '那些野盜把守爐用的炭全搶走了！', '炭拿回來了？爐火不會斷了。', 'n_chikage', '千景', '長屋的失物', ['灶房後', '井邊', '晾衣竿下'], 'n_chikage', '是我娘的梳子！我以為燒掉了……'],
    [6, 'n_t_human_elder', '茂兵衛爺', '石佛原的影子', '關宿的旅人說，千體石佛那邊有影子在攔路。', '旅人們回來了。古約的路通了。', 'n_hanasumi', '花澄', '古約的抄本', ['崖邊石碑', '棧道口', '倒塌的茶屋'], 'n_t_human_elder', '這一頁……正好是書庫缺的那一頁。'],
    [7, 'n_fumiya', '文也', '躲進地底的紙兵', '紙閣的紙兵逃出來，躲進地底的水脈洞窟了。', '紙兵都燒乾淨了。私塾的孩子可以去郊遊了。', 'n_hoan', '芳庵', '布街的染料', ['雨廊布街', '染坊後院', '河邊晒場'], 'n_hoan', '這種藍，只有這條街染得出來。'],
    [8, 'n_t_oni_veteran', '鬼鍛冶權六', '醉倒在山谷的鬼', '幾個鬼喝醉了在茶屋鬧事，鬧完又跑進霧瀑的山谷裡。人類都不敢上山了。', '酒醒了，他們在幫茶屋修屋頂。', 'n_t_human_townswoman', '阿鈴', '山路宿場的信', ['宿場門口', '杉並木下', '驛站馬廄'], 'n_t_human_townswoman', '是我弟弟寫的……他在鬼族那邊過得很好。'],
    [9, 'n_toma', '冬馬', '竹林峽谷的蛛群', '竹林峽谷的蜘蛛越來越多，連織娘都不敢靠近。', '峽谷安靜了。織娘說要給你做件衣服。', 'n_sasane', '笹音', '斷掉的絲線', ['回音石', '蛛網下', '牆角石縫'], 'n_sasane', '是八絃的絲……她還活著。'],
    [10, 'n_migiwae', '汀江', '破船礁灣的海賊', '礁灣的海賊在搶撈上來的寶物。', '寶物都回到漁村了。', 'n_migiwae', '汀江', '潮見舞台的面具', ['舞台下', '礁石間', '船骸旁'], 'n_t_human_townswoman', '這是祭典的面具……今年可以照常辦了。'],
    [11, 'n_fuyuno', '冬乃', '黃泉路上的亡者', '有些亡者迷路了，在活人的路上徘徊。', '他們都走過去了。謝謝你送他們一程。', 'n_kozueha', '梢葉', '亡者的口信', ['石室角落', '枯樹下', '冥燈旁'], 'n_kozueha', '……是我爹的聲音。他說，不怪我。'],
    [12, 'n_kagetsuna', '景綱', '決戰前的掃蕩', '決戰前，把破月石庭的道摩殘兵清乾淨。', '石庭沒有道摩兵了。……去吧，我們等你回來。', 'n_toma', '冬馬', '大家的護符', ['鎮災社', '斷權鳥居', '立約殿前'], 'n_kagetsuna', '每個人的護符都在這裡。帶著它們，去吧。'] ];
  /* r3.281.0：探索區討伐改成玩家用語——標題、說明不放括號；委託人說明敵人為何在那裡（探索區地圖提早出現＝借用場地） */
  const S2T = { 1: ['採藥的獸徑', '那些鬼就在「X」過夜。去那裡把牠們趕走吧。'], 2: ['不聽話的水妖', '牠們就聚在「X」。河童勸不動，拜託了。'],
    3: ['被符迷住的野狐', '牠們跑進了「X」，在裡頭亂竄。'], 4: ['林間坂的雷妖', '雷妖的巢在「X」，雷就是從那裡劈出來的。'], 5: ['搶炭的野盜', '野盜的窩就在「X」。炭一定也藏在那裡。'],
    6: ['攔路的幻影', '影子是從「X」那頭飄過來的。'], 7: ['古道上的紙兵', '紙兵白天藏在「X」，晚上才出來。'], 8: ['茶屋的醉鬼', '他們喝完就晃進「X」去了，叫都叫不回來。'],
    9: ['峽谷的蛛群', '蛛群是從「X」爬出來的。源頭不清掉，還會再來。'], 10: ['礁灣的海賊', '海賊就躲在「X」，搶來的東西也藏在那裡。'], 11: ['迷路的亡者', '他們全聚在「X」，找不到出口。'], 12: ['決戰前的掃蕩', '殘兵退到「X」集結了。'] };
  /* r3.842.0：名稱寫哪裡就去哪裡——第 2、10、12 章改回名稱說的地方，其餘的名稱照實際地圖改 */
  const AT = { 2: 'W_R02_01', 10: 'W_R10_02', 12: 'W_R12_05' }, exOf = c => AT[c] || 'E' + String(c).padStart(2, '0') + '_' + (c % 2 ? 1 : 2);
  let built = 0; const self = id => Q.by[id] && Q.by[id].self;   /* r3.843.0：self＝已經改寫成專屬任務（54_story_a），不用範本 */
  function build() { if (built) return; built = 1; const HUB = G.HUB;
    for (const [c, ua, na, ta, la, ra, ub, nb, tb, spots, uc, rc] of SIDE) {
      const first = HUB.firstOf(c), L = (HUB.ids ? HUB.ids(c) : [first]).filter(id => G.D.scenes[id] && !G.D.scenes[id].town && id !== HUB.bossOf(c)), second = L[1] || first, ex = exOf(c), exd = G.D.scenes[ex];
      const exName = exd ? exd.name.replace(/^探索・/, '') : '';
      if (G.D.scenes[first] && exd && !self('c' + c + '_s2_a')) Q.add({ id: 'c' + c + '_s2_a', ch: c, title: S2T[c][0], desc: ta + '。', reward: { exp: 160 + c * 40, gold: 120 + c * 30 },
        giver: { map: first, at: 'center', dx: 220, u: ua, name: na, need: () => !!F()['ch' + c] || c === 1, lines: [say(na, la), say(na, S2T[c][1].replace('X', exName))] },
        steps: [{ t: 'kill', map: ex, at: 'center', n: 8, foes: (exd.foes || []).slice(0, 3), text: '在「' + exName + '」打倒 8 個敵人' },
          { t: 'talk', map: first, at: 'center', dx: 220, u: ua, name: na, text: '回報' + na, lines: [say(na, ra)] }] });
      if (G.D.scenes[second] && !self('c' + c + '_s2_b')) Q.add({ id: 'c' + c + '_s2_b', ch: c, title: tb, desc: nb + '在找' + tb.replace(/^.*的/, '') + '。', reward: { exp: 140 + c * 36, gold: 100 + c * 28 },
        giver: { map: 'hub_city', at: 'center', dx: -260 + c * 30, u: ub, name: nb, need: () => !!F()['ch' + c] && Q.isDone && Q.isDone(Q.L.find(q => q.ch === c && q.main) ? Q.L.find(q => q.ch === c && q.main).id : ''), lines: [say(nb, '我在「' + (G.D.scenes[second].name || '') + '」弄丟了東西……可以幫我找找嗎？')] },
        steps: [{ t: 'gather', map: second, text: '在「' + (G.D.scenes[second].name || '') + '」找線索', spots: spots.map((s, i) => ({ at: 'center', dx: [-260, 40, 300][i], label: s, lines: [say('soma', i < 2 ? '（' + s + '……沒有。）' : '（找到了！）')] })) },
          { t: 'talk', map: 'hub_city', at: 'center', dx: -260 + c * 30, u: uc, name: uc === ub ? nb : '委託人家屬', text: '把東西送回去', lines: [say(uc === ub ? nb : '委託人家屬', rc)] }] }); }
    /* 最終抉擇：終焉高台之前 */
    const m5 = Q.by.c12_m5; if (m5 && !m5._final) { m5._final = 1;
      m5.steps.unshift({ t: 'choice', map: 'W_R12_04', at: 'center', dx: 120, name: '小雪', pid: 'xue', key: 'c12_final', text: '寶珠要怎麼守？', lines: () => { const z = G.JW ? G.JW.count() : { safe: 9, majin: 0 }; return [say('xue', '道摩倒下了。寶珠的力量……現在在我手上。'), z.safe < 6 ? say('xue', '我們守住的玉只有 ' + z.safe + ' 顆……不夠分給大家一起分擔。') : say('xue', '我們守住的 ' + z.safe + ' 顆玉，每一顆都有願意一起分擔的人。'), z.majin ? say('shiro', '道摩吞下的玉，已經跟寶珠長在一起了。現在打碎寶珠，碎掉的力量沒有人接得住……會連大家一起吞掉。') : null, say('xue', z.safe >= 6 ? '我想和大家分。要是有人接不住，我想先聽他自己說。' : '我想和大家分……可是玉不夠。你怎麼想？')].filter(Boolean); },   /* r3.238.0：選項依守住的玉數量開放 */
        opts: [{ label: '把玉分給大家，一起守住寶珠', v: 'share', ok: () => !G.JW || G.JW.count().safe >= 6, lines: [say('soma', '人、妖、神，每個人都拿一點。誰都不用一個人承擔。'), say('xue', '……嗯。那就要大家都來才行。')] },
          { label: '讓小雪一個人守住寶珠', v: 'seal', lines: [say('soma', '……拜託妳了。'), say('xue', '我知道了。（她笑了一下，有點寂寞。）')] },
          { label: '打碎寶珠，不再讓任何人守', v: 'break', ok: () => !G.JW || !G.JW.count().majin, lines: [say('soma', '這種東西，不該存在。'), say('xue', '打碎它……封印也會跟著碎。你確定嗎？'), say('soma', '……確定。')] }] }); }
    const ed = Q.by.c12_end; if (ed && !ed._final) { ed._final = 1; const st = ed.steps[0], l0 = st.lines;
      st.lines = function () { const v = Q.choice ? Q.choice('c12_final') : null, b0 = Q.bond, x0 = Q.xue;
        if (v === 'seal') { Q.bond = () => 0; Q.xue = () => 0; } else if (v === 'break') Q.bond = () => -9;
        try { return typeof l0 === 'function' ? l0.apply(this, arguments) : l0; } finally { Q.bond = b0; Q.xue = x0; } }; } }
  const bt0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => bt0().then(r => { try { build(); } catch (e) { console.warn('side', e); } return r; });
  G.SIDE2 = { SIDE, build, exOf, title: c => S2T[c][0] };
})();
