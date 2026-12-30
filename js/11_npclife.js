/* ==========================================================================
 * 神諭之地 重製版 — 11_npclife.js
 * Version : r3.870.0  (2026-12-30)　日夜輪替 20 分鐘一輪；人物邊緣光與腳底陰影；雲影與陽光光束；對話時名牌收起、旁人稍暗；秘傳的月亮太陽不再灰掉、換手繪滿月；室內不起霧
 * 舊版    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.828.0  (2026-12-22)　劇情模式水墨：頭目血條全部統一（本傳、外傳、終章、野外頭目、劍豪、龍篇），任務條、提示字、路人說話泡泡換新；修正外傳與終章頭目血條誤用多隻頭目的小字版；窄螢幕血條不再被小地圖蓋住
 * 舊版    : r3.11.1  (2026-11-14)
 * 變更    : r3.11.1 神社對話：名冊／柱子刻名改為尋人告示、黑衣人。
 * 說明    : NPC 生活感——NPC 之間會自己聊天（頭上對話泡泡，輪到誰說話就切說話姿勢、彼此面對面），
 *           閒置時偶爾轉頭張望。對話依劇情進度切換（例：小太找回前／後）。
 *           主角靠近（80px 內）時暫停閒聊，不搶玩家的互動；每段聊天間隔 9～16 秒。只讀旗標、不寫存檔。
 *           之後新增路人、動物：在 CONV 加場景與台詞即可；動物用 who:'animal' 只顯示「（喵）」類短句。
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx, F = () => G.SAVE.data.flags;
  /* 場景 → 對話組；when() 決定劇情時段；lines: [說話者 npc id, 台詞] */
  const CONV = {
    hub_shrine: [
      { when: () => !F().nest, lines: [['gen', '告示我替妳看著，妳去睡一會兒。'], ['xue', '我睡不著，權爺。'], ['gen', '……當年那場大水，妳也才二十二歲。'], ['xue', '別說了。']] },
      { when: () => !F().nest, lines: [['xue', '權爺，夜裡鐘樓那邊，還有看見黑衣人嗎？'], ['gen', '昨晚沒有。可風一直沒停。'], ['xue', '……謝謝您。']] },
      { when: () => !F().nest, lines: [['gen', '白丸那傢伙跟著蒼真去了？'], ['xue', '嗯。牠嘴上不說，其實很擔心。'], ['gen', '跟妳一樣。']] },
      { when: () => !!F().nest, lines: [['xue', '風口那邊……風停了嗎？'], ['gen', '還沒。鐘繩一直在晃。'], ['xue', '他會回來的。']] }
    ],
    W_R01_01: [
      { when: () => !F().shoe, lines: [['okan', '阿松，喝口熱茶。妳一夜沒睡了。'], ['matsu', '我睡不著……一閉上眼，就聽見風在笑。'], ['okan', '蒼真那孩子靠得住。']] },
      { when: () => !F().shoe, lines: [['smith', '水車我先停一會兒。有聲音，我才聽得見。'], ['matsu', '謝謝你，鐵心。'], ['smith', '……嗯。']] },
      { when: () => true, lines: [['okan', '鐵心，那把刀，你賣給武士老爺多少錢？'], ['smith', '……沒賣。'], ['okan', '哼，難得。']] },
      { when: () => true, lines: [['matsu', '勘婆，退熱草還有嗎？'], ['okan', '有，給妳留了一把最嫩的。'], ['matsu', '等小太回來，我要煮一大鍋粥。']] },
      { when: () => !!F().shoe, lines: [['matsu', '聽說找到小太的草鞋了……'], ['smith', '鞋繩是從裡面割開的。他自己跑的，聰明。'], ['matsu', '那孩子……就是太會替別人想了。']] }
    ]
  };
  const L = G.NPCLIFE = { cur: null, wait: 300, bub: null,
    find(id) { return G.NPC.find(n => n.npc === id); },
    step() {
      if (G.DLG.active() || G.MENU.open || G.mode !== 'play') return;
      for (const n of G.NPC) if (n.npc && !n.talkTo && Math.random() < 0.004) n.face = -n.face;   // 偶爾轉頭張望
      const c = L.cur;
      if (c) { c.t++;
        if (c.t >= c.life) { const pr = c.lines[c.i], sp = L.find(pr[0]); if (sp) sp.speaking = false; c.i++;
          if (c.i >= c.lines.length) { for (const n of c.who) { n.talkTo = null; n.speaking = false; } L.cur = null; L.bub = null; L.wait = 540 + Math.random() * 420; return; }
          L.say(); }
        return; }
      if (--L.wait > 0) return;
      const list = (CONV[G.SC.id] || []).filter(v => v.when() && v.lines.every(([id]) => L.find(id)));
      if (!list.length) { L.wait = 600; return; }
      const v = list[Math.floor(Math.random() * list.length)], who = [...new Set(v.lines.map(l => l[0]))].map(L.find);
      if (who.some(n => Math.hypot(n.x - G.H.x, n.y - G.H.y) < 80)) { L.wait = 180; return; }   // 玩家站太近：先不聊
      who.forEach((n, i) => { n.talkTo = who[(i + 1) % who.length]; });
      L.cur = { lines: v.lines, i: 0, who, t: 0, life: 0 }; L.say();
    },
    say() { const c = L.cur, [id, text] = c.lines[c.i], n = L.find(id); if (!n) { c.life = 1; return; }
      n.speaking = true; c.t = 0; c.life = 100 + text.length * 8; L.bub = { n, text }; },
    /* 世界座標內繪製；文字固定螢幕大小 */
    draw(Z) {
      const b = L.bub; if (!b || !L.cur) return; const n = b.n, d = G.D.npc[n.npc], s = G.SC.depth(n.y), top = n.y - G.HERO_H * d.ratio * s - 8;
      const a = Math.min(1, L.cur.t / 8, (L.cur.life - L.cur.t) / 10);
      G.SC.over(n, top, () => G.SUMI.bub(0, 0, b.text, { a, top: 4 + G.SAFE.t - G.SC.toScreen(n.x, top, n.y).y }), 1);
    },
    reset() { L.cur = null; L.bub = null; L.wait = 240; }
  };
})();
