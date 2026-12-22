/* ============================================================
 * 檔名    : 192_kobun.js
 * Version : r3.306.2  (2026-12-01)　台詞改用人物編號（第三批）
 * 舊版    : r3.284.0  (2026-12-01)　改成文也的常駐對話選項「古約解析」（不再放在任務頁）
 * 舊版    : r3.283.0  (2026-12-01)　新增。任務頁「古約」分頁
 * 內容    : ・第一次把古文交給文也解讀之後（水閘古箱交給他，或第 3 章他來神社解讀符文），跟文也說話多一個選項「古約解析」。
 *           ・頁面：上方分頁「天之卷／人之卷／地之卷」（拿到補記、其他文字後才多出「補記」「旁卷」）。
 *             左：這一卷的句子（拿到的列出古文；還沒找到的顯示「這一段還沒找到」）；點一下看右邊。
 *             右：古文（大字）→ 文也的翻譯 → 文也的筆記（出處、他現在的理解）。翻譯會隨劇情進度改變。
 * 依賴    : 188_uiv2（openNpc／card／seg／zebra／more／plaque）、20_npc（onTalk）、53_quest（isDone）
 * ============================================================ */
(function () {
  'use strict';
  const Q = G.QST, M = G.MENU; if (!Q || !M) return;
  const D = id => !!(Q.isDone && Q.isDone(id)), say = (who, text) => ({ who, text });
  const late = () => D('c11_def') || D('hw7');
  /* [卷, 古文, 拿到的條件, 翻譯(), 筆記()] */
  const L = [
    ['天之卷', '太初有禍，號津日。所觸者亡其名，所過者滅其跡。', () => D('c6_m1'), () => '太古有一個災禍，叫作津日。被它碰到的人會失去名字，它走過的地方，連痕跡都不會留下。', () => '狐族保管了三百年的第三卷。「亡其名」三個字，是整份古約的起點。'],
    ['天之卷', '吾鑄珠為鑰，以闔淵門。珠全則門闔，珠虧則門罅。', () => D('c6_m1'), () => '我鑄了一顆珠子當鑰匙，關上深淵的門。珠子完整，門就關著；珠子有缺，門就會裂開。', () => '寶珠不是寶物，是一把鑰匙。寫的人自稱「吾」——立約的，是伊邪那美。'],
    ['天之卷', '置石於山，石之紋，即門之紋。', () => D('c6_m1'), () => '在山上放一塊石頭。石頭上的裂紋，就是那扇門的裂紋。', () => '神社後山的封印石。小雪每天補的，是門的裂縫。'],
    ['天之卷', '器滿之日，珠成神，器歸無。', () => D('c6_m1'), () => late() ? '器承受到極限的那一天，會和寶珠融為一體，化成鎮壓的力量；她自己，則從世上消失。' : '到了器滿的那天，珠子會變成神，器什麼都不剩。', () => late() ? '「成神」不是變成神明，是化成鎮壓的力量。須佐之男大人當初讀成了字面的意思。' : '卷末這一句，我只讀得出字面。……我不喜歡這個讀法。'],
    ['人之卷', '器者，承珠之重。', () => D('c2_s_box') || D('c6_m1'), () => D('c3_after') ? '「器」，是承受寶珠重量的人。' : '……還在查。', () => D('c3_after') ? '水閘下那箱泡爛的紙。我在神社的舊冊裡找到同一個字，才讀懂。' : '水閘下撈上來的古箱，只剩這一行看得清。我得翻神社的舊冊對照。'],
    ['人之卷', '門罅，必有承者。捐壽以彌之，形沒於珠，名去於世，是謂器。', () => D('c6_m1'), () => '門裂了，就要有人去承受。用自己的壽命把裂縫補上，身體沒入珠中，名字從世上消失。這就叫「器」。', () => '我把這一卷補出來的那天，小雪說：「所以，是會死的。」……我到現在還記得她的聲音。'],
    ['人之卷', '珠之餘屑，皆有異能。', () => D('c6_m1'), () => '珠子的碎屑，都有奇特的力量。', () => '碎屑就是玉。「異能」寫得很含糊——寫的時候，大概還沒有人見過寶珠碎掉。'],
    ['人之卷', '器者，非一人之名，乃代代相承之職。', () => D('c7_after'), () => '「器」不是一個人的名字，是一代接一代傳下去的職責。', () => '紙閣的抄本。對照神社舊冊才發現，「世世勿絕」那幾句是後人自己加的。'],
    ['地之卷', '地有伏脈，禍所不能踰。', () => D('c6_m1'), () => late() ? '地底有伏著的地脈，災禍越不過它。' : '地底有「伏脈」，災禍越不過它。', () => late() ? '伏脈就是地脈。各地看守者住的地方——河底、鳥居、雷原、爐底——全在地脈上。' : '「伏脈」……我還讀不出來。'],
    ['地之卷', '八首之蛇，啖盟者之愆，以塞其隙。', () => D('c6_m1'), () => '八個頭的蛇，吃下立約之人的過錯，拿來塞住縫隙。', () => '說的是八岐。書庫的「地」架，字都快磨平了。'],
    ['地之卷', '願後之覽者，求諸伏脈，庶幾長闔。', () => D('c6_m1'), () => late() ? '希望後來讀到的人，去找地脈。這樣，門也許能關得更久。' : '希望後來讀到的人，去找「伏脈」……也許能關得更久。', () => late() ? '古約一開始就寫了答案。只是三百年來，沒有人讀懂。' : '古約希望後人去找它。找到了，又會怎樣？'],
    ['補記', '昔吾言器必亡，未睹珠裂故也。十二分而十二守，各鎮其脈，則鑰自全，無一人亡。', () => D('c11_after'), () => '我從前說器一定會犧牲，是因為那時還沒見過寶珠裂開。分成十二份、由十二位守者各自鎮在地脈上，鑰匙自然完整，沒有一個人需要犧牲。', () => '伊邪那美大人在黃泉補上的一句。字落在小雪手裡的紙上，墨還是濕的。'],
    ['旁卷', '器棲山社。星散十二，次第拾之。', () => D('c3_m3') || D('c3_after'), () => '器住在山上的神社。散落的十二顆星，一顆一顆撿回來。', () => '道摩的符。那時我們只聽說過十一顆玉，「十二」這個數字一直對不上。'],
    ['旁卷', '聚星於立約之所，納之一身，則門永闔，不復求器。', () => D('c5_m3'), () => '把星聚到立約的地方，由一個人吞下，門就永遠關上，不再需要器。', () => D('c10_m1') ? '假的。寫的人是三百年前我們學舍的叛徒。照做，門只會打開。' : '黑衣人掉的紙。白丸說這紙的味道不對。'],
    ['旁卷', '器者，承珠之重。器在則珠安，器絕則門啟，世世勿絕。', () => D('c6_after'), () => '器在，珠就安穩；器斷了，門就會開。世世代代，不可斷絕。', () => D('c7_after') ? '前半是古約，後半是後人加的。一代一代的人，就是照著這幾個字走過來的。' : '神社舊冊的寫法。茂兵衛爺小時候，師父也是這樣教的。'],
    ['旁卷', '給下一個器：希望妳能有更好的選擇。走自己的路，過自己想要的生活。', () => D('c11_s_relic'), () => '（這一封不用翻譯。）', () => '雪留下的信。小雪說，她還要再看很多遍。']];
  const VOL = ['天之卷', '人之卷', '地之卷', '補記', '旁卷'];
  const has = r => { try { return r[2](); } catch (e) { return false; } };
  const open = () => D('c2_s_box') || D('c3_after');
  let VI = 0, SEL = 0;
  function page() { const UV = G.UIV2; if (!UV || !UV.openNpc) return;
    UV.openNpc({ glyph: '文', title: '文也・古約解析', right: () => '已讀 ' + L.filter(has).length + '／' + L.length, draw(x, y, w, h) { const ctx = G.ctx, fs = G.FS(), C = UV.C, U = M.ui;
      const vols = VOL.filter((v, i) => i < 3 || L.some(r => r[0] === v && has(r))); VI = Math.min(VI, vols.length - 1);
      UV.card(x, y, Math.min(w, 110 * vols.length), 30); UV.seg(x, y, Math.min(w, 110 * vols.length), 30, vols.map(t => ({ t })), VI, i => { VI = i; SEL = 0; M.scroll.npcL = 0; M.scroll.npcR = 0; });
      const vol = vols[VI], R = L.filter(r => r[0] === vol), top = y + 38, hh = h - 38, lw = Math.floor((w - 8) * 0.42), rx = x + lw + 8, rw = w - lw - 8, RH = Math.max(40, 40 * fs);
      SEL = Math.min(SEL, R.length - 1); UV.card(x, top, lw, hh); UV.card(rx, top, rw, hh);
      /* 左：句子清單 */
      const t0 = top + 8, lh = hh - 16, off = U.scrollArea('npcL', x, t0, lw, lh, R.length * (RH + 2)); U.clip(x + 2, t0, lw - 4, lh);
      R.forEach((r, i) => { const yy = t0 + off + i * (RH + 2), on = i === SEL, ok = has(r), rx0 = x + 8, rw0 = lw - 16;
        if (on) { ctx.fillStyle = 'rgba(201,162,78,.38)'; G.rr(rx0, yy, rw0, RH, 4); ctx.fill(); ctx.fillStyle = C.RED; ctx.fillRect(rx0, yy + 3, 3, RH - 6); } else UV.zebra(i, rx0, yy, rw0, RH);
        ctx.font = `700 ${13 * fs}px ${G.FONT}`; let t = ok ? r[1] : '這一段還沒找到'; const mw = rw0 - 24; if (ctx.measureText(t).width > mw) { while (t.length > 2 && ctx.measureText(t + '…').width > mw) t = t.slice(0, -1); t += '…'; }
        G.txt(t, rx0 + 12, yy + RH / 2 + 1, 13, ok ? C.INK : C.SUB, 'left', G.FONT, ok ? 700 : 500);
        M.hits.push({ x: rx0, y: Math.max(yy, t0), w: rw0, h: RH, f: () => { SEL = i; M.scroll.npcR = 0; } }); });
      ctx.restore(); if (-off + lh < R.length * (RH + 2) - 4) UV.more(x + 2, top + hh - 2, lw - 4);
      /* 右：古文、翻譯、筆記 */
      const r = R[SEL], P = 14, cw = rw - P * 2, lhB = 22 * fs, lhS = 19 * fs; if (!r) return;
      const ok = has(r), blocks = ok ? [['古文', r[1], 15, 900], ['文也的翻譯', r[3](), 13, 700], ['文也的筆記', r[4](), 12, 500]] : [['', '這一段還沒找到。……說不定在哪裡的舊箱子、舊書架上。', 13, 500]];
      const lay = blocks.map(([hd, tx, sz, wt]) => { ctx.font = `${wt} ${sz * fs}px ${G.FONT}`; return { hd, L: G.wrap(tx, cw), sz, wt, lh: sz >= 15 ? lhB : lhS }; });
      const tot = lay.reduce((s, b) => s + (b.hd ? 24 * fs : 0) + b.L.length * b.lh + 14, 0) + 10, r0 = top + 8, rh = hh - 16, off2 = U.scrollArea('npcR', rx, r0, rw, rh, tot); U.clip(rx + 2, r0, rw - 4, rh);
      let yy = r0 + off2 + 12; for (const b of lay) { if (b.hd) { UV.plaque(b.hd, rx + P, yy, 11); yy += 24 * fs; } for (const t of b.L) { G.txt(t, rx + P, yy + b.lh / 2, b.sz, b.hd === '文也的筆記' ? C.SUB : C.INK, 'left', G.FONT, b.wt); yy += b.lh; } yy += 14; }
      ctx.restore(); if (-off2 + rh < tot - 4) UV.more(rx + 2, top + hh - 2, rw - 4); } }); }
  /* 文也：對話多一個選項 */
  function talk(n) { const chat = () => { const f = n.onTalk; delete n.onTalk; try { G.AMB.talk(n); } finally { n.onTalk = f; } };
    G.DLG.start([say('fumiya', L.filter(has).length > 1 ? '又找到新的字了？拿來我看看。' : '那卷古文，我還在一個字一個字對。'), { choice: [{ label: '古約解析', then: [{ do: () => G.STORY.later(1, page) }] }, { label: '聊天', then: [{ do: () => G.STORY.later(1, chat) }] }, { label: '離開', then: [] }] }]); }
  let tk = 0; (function hk() { if (!G.STORY || !G.STORY.step) return setTimeout(hk, 80); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0();
      if (++tk % 30 || !open()) return; for (const n of G.NPC) if (n.u === 'n_fumiya' && !n.onTalk) n.onTalk = talk; }; })();
  G.KOBUN = { page, open, count: () => L.filter(has).length };
})();
