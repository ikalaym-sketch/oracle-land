/* ============================================================
 * 檔名    : 191_rumor.js
 * Version : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.848.0  (2026-12-26)　身法改 8 系 27 招、身法天賦 7 項重做、劍聖判定補上；第一章加 5 種小型怪與等級調整；33 段任務開場；修幻步三閃飛到地圖邊、招式衝出邊界、合戰大將不下令
 * 舊版    : r3.847.0  (2026-12-26)　第 5 批任務改版：第 3、7、10、11、12 章的玩法與台詞；演出撞圖改排隊；城中一日不會卡住；水妖會搶竹筒
 * 舊版    : r3.559.0  (2026-12-08)　主線台詞：小雪改成一路同行的口吻
 * 舊版    : r3.306.2  (2026-12-01)　台詞改用人物編號（第三批）
 * 舊版    : r3.283.0  (2026-12-01)　新增。真結局相關支線改由夥伴轉述傳聞（S3）
 * 內容    : ・5 個任務（小雪的城中一日、織女的歌、上一代巫女的遺物、天狗族的叛徒、汐音的母親）可接時，
 *             回到兩岸城或神社，帶在隊上的夥伴（依任務挑最合適的人；都沒帶就由白丸）說出聽到的消息，問要不要去看看。
 *           ・選「去看看」＝直接接下任務，接著播委託人原本的話；選「之後再說」＝照舊去找委託人也能接。每個任務只問一次。
 *           ・不加任何標記。
 * 存檔    : flags.rum（{任務代號:1}）
 * 依賴    : 53_quest（Q.avail、Q.start）、05_dialog、47_partner（PARTY.slots）
 * ============================================================ */
(function () {
  'use strict';
  const Q = G.QST, SC = G.SC, F = () => G.SAVE.data.flags; if (!Q || !SC) return;
  const say = (who, text) => ({ who, text });
  /* [任務, [[夥伴代號, 名字, 台詞]...], 白丸的版本] */
  const R = [
    ['c7_s_xue', [['kuzuha', '葛葉', '城裡在辦市集。小雪剛才一直往那邊看……你不陪她去走走？'], ['shion', '汐音', '小雪說，每次進城都在查事情，從沒好好逛過。……蒼真，這次陪她慢慢走吧。'], ['hayate', '颯', '市集今天最熱鬧！小雪一直偷看，你看不出來嗎？']],
      '小雪剛才一直往城裡看。……你不帶她去？'],
    ['c9_s_song', [['shion', '汐音', '聽說谷底的八絃想織一條披肩送小雪，可是缺月下芒草的絲。'], ['kuzuha', '葛葉', '那個織布的女子想把歌織進布裡送小雪。缺材料，正發愁呢。']],
      '谷底那個織布的，說要送小雪東西。缺材料。……要不要去看看？'],
    ['c11_s_relic', [['kuzuha', '葛葉', '茂兵衛爺在舊冊夾層翻到一張地圖。……後山封印石底下，埋著上一代留下的東西。'], ['shion', '汐音', '茂兵衛爺說，舊冊裡夾著一張地圖。後山的封印石下面，好像埋著什麼。']],
      '茂兵衛在舊冊夾層翻到一張地圖，說後山封印石底下埋著上一代留下的東西。……要不要去看看？'],
    ['c9_s_hayate', [['kuzuha', '葛葉', '天狗那邊在傳，颯的師父三百年前被當成叛徒。……她嘴上不說，心裡一直在想。'], ['shion', '汐音', '颯最近常望著雷原的方向發呆。天狗長者好像知道她師父的事。']],
      '天狗那邊在傳，颯的師父被當成叛徒。……颯一直在想這件事。'],
    ['c10_s_shion', [['kuzuha', '葛葉', '漁港的老人說，汐音的娘被帶走那天，有人看見了。……她會想知道吧。'], ['hayate', '颯', '我在漁港聽到的！汐音她娘那天的事，有人記得！']],
      '漁港的人說，汐音的娘被帶走那天，有人看見了。……她會想知道。']];
  const inP = id => { const P = G.PARTY, L = P && P.slots ? P.slots() : []; return (L || []).includes(id); };
  const busy = () => G.DLG.active() || (G.HUB && G.HUB.card) || G.MENU.open || SC.trans || (G.HW && (G.HW.sc || G.HW.fight)) || (G.DEF && G.DEF.active && G.DEF.active());
  function lines(r) { for (const [id, who, t] of r[1]) if (inP(id)) return [say(who, t)]; return [say('shiro', r[2])]; }
  function ask(r) { const q = Q.by[r[0]]; F().rum = F().rum || {}; F().rum[r[0]] = 1; G.SAVE.markDirty && G.SAVE.markDirty();
    const gl = () => { const g = q.giver; if (!g) return []; try { return (typeof g.lines === 'function' ? g.lines() : g.lines) || []; } catch (x) { return []; } };
    G.DLG.start([...lines(r), { choice: [{ label: '去看看', then: [{ do: () => { if (Q.avail(q)) { Q.start(r[0]); G.STORY.later(10, () => { const L = gl(); if (L.length) G.DLG.start(L); G.UI.banner('接下任務', q.title); }); } } }] },
      { label: '之後再說', then: [] }] }]); }
  let tk = 0;
  (function hk() { if (!G.STORY || !G.STORY.step) return setTimeout(hk, 80); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0();
      if (++tk % 45 || G.mode !== 'play' || busy() || (G.QSTAGE && (G.QSTAGE.Z || G.QSTAGE.R || G.QSTAGE.C || G.QSTAGE.K)) || !['hub_city', 'hub_shrine'].includes(SC.id)) return;
      if (Q.L.some(q => { if (!q.main || !Q.active(q.id)) return false; const c = Q.cur(q.id); return c && c.map === SC.id && (c.t === 'fn' || c.t === 'kill' || c.t === 'cut'); })) return;   /* r3.847.0：主線正在這張圖演戲或打架，先不邀別的事 */
      const seen = F().rum || {}; for (const r of R) { const q = Q.by[r[0]]; if (!q || seen[r[0]] || !Q.avail(q)) continue; try { ask(r); } catch (x) { console.warn('rumor', x); } break; } }; })();
})();
