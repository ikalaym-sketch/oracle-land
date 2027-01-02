/* ==========================================================================
 * 神諭之地 — 20_npc.js
 * 版本    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.892.0  (2027-01-02)　障礙物（大石、倒樹）放到 86 張地圖，怪掉的東西、要調查的東西不會被擋住；奧丁大廳、奧林匹斯神殿各 12 位士兵，站崗的擋得住人；奧丁坐上王座、宙斯坐著不再跳動；六位新居民（忒亞、卡利俄佩、蘭之助、阿濱、杜若、荷娘）；第一章赤鬼先打完才輪到其他任務；夥伴不再打空氣；看板任務的地圖分散
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 舊版    : r3.886.0  (2027-01-01)　四種結局與終章結局改成到各地實際演出、夥伴信物八件與晚上的小劇情、介面省電、第一章光柱拿掉、白丸休息一定在神社
 * 說明    : 路人：台詞資料、站位、生活聊天
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            180　11_npclife
 *            190　20_npcdata
 *            200　20_npc
 * ========================================================================== */

/* ■ 11_npclife
 * 說明    : NPC 生活感——NPC 之間會自己聊天（頭上對話泡泡，輪到誰說話就切說話姿勢、彼此面對面），
 *           閒置時偶爾轉頭張望。對話依劇情進度切換（例：小太找回前／後）。
 *           主角靠近（80px 內）時暫停閒聊，不搶玩家的互動；每段聊天間隔 9～16 秒。只讀旗標、不寫存檔。
 *           之後新增路人、動物：在 CONV 加場景與台詞即可；動物用 who:'animal' 只顯示「（喵）」類短句。
 */
G.MOD(180, '11_npclife', (function () {
  'use strict';
  const F = G.FN.flags;
  /* 場景 → 對話組；when() 決定劇情時段；lines: [說話者 npc id, 台詞] */
  const CONV = {
    hub_shrine: [
      { when: () => !F().nest, lines: [['gen', '告示我替妳看著，妳去睡一會兒。'], ['xue', '我睡不著，權爺。'], ['gen', '……當年那場大水，妳也才二十二歲。'], ['xue', '別說了。']] },
      { when: () => !F().nest, lines: [['xue', '權爺，夜裡鐘樓那邊，還有看見黑衣人嗎？'], ['gen', '昨晚沒有。可風一直沒停。'], ['xue', '……謝謝您。']] },
      { when: () => !F().nest, lines: [['gen', '白丸那傢伙跟著蒼真去了？'], ['xue', '嗯。牠嘴上不說，其實很擔心。'], ['gen', '跟妳一樣。']] },
      { when: () => !!F().nest && !F().ch2, lines: [['xue', '權爺，風真的停了。'], ['gen', '嗯，鐘繩一動也不動。'], ['xue', '今晚大家都能睡了。']] }
    ],
    W_R01_01: [
      { when: () => !F().shoe, lines: [['okan', '阿松，喝口熱茶。妳一夜沒睡了。'], ['matsu', '我睡不著……一閉上眼，就聽見風在笑。'], ['okan', '蒼真那孩子靠得住。']] },
      { when: () => !F().shoe, lines: [['smith', '水車我先停一會兒。有聲音，我才聽得見。'], ['matsu', '謝謝你，鐵心。'], ['smith', '……嗯。']] },
      { when: () => true, lines: [['okan', '鐵心，那把刀，你賣給武士老爺多少錢？'], ['smith', '……沒賣。'], ['okan', '哼，難得。']] },
      { when: () => !!F().nest, lines: [['matsu', '勘婆，退熱草還有嗎？'], ['okan', '有，給妳留了一把最嫩的。'], ['matsu', '小太說還要一碗。我再煮一鍋。']] },
      { when: () => !!F().shoe && !F().nest, lines: [['matsu', '聽說找到小太的草鞋了……'], ['smith', '鞋繩是從裡面割開的。他自己跑的，聰明。'], ['matsu', '那孩子……就是太會替別人想了。']] }
    ]
  };
  const L = G.NPCLIFE = { cur: null, wait: 300, bub: null,
    find(id) { return G.NPC.find(n => n.npc === id); },
    step() {
      if (G.DLG.active() || G.MENU.open || G.mode !== 'play') return;
      for (const n of G.NPC) if (n.npc && !n.talkTo && !n.follow && !(G.XUE && n === G.XUE.o) && Math.random() < 0.004) n.face = -n.face;   // 偶爾轉頭張望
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
}));

/* ■ 20_npcdata
 * 說明    : 城鎮／村莊／野外的路人與動物：角色名單、各地配置、台詞（隨劇情進度變化）、NPC 之間的對話。
 * 說明    : 進度 P：1＝第一章 … 12＝終章，13＝終章頭目擊敗後。台詞格式 [起, 迄, 文字]。
 *           文字裡「｜」分句（點擊時依序出現）；句首「>」＝蒼真回話。
 *           NPC 對話 CONV：{ p:[起,迄], r:[A 職業, B 職業]（可省＝任何人）, l:[[0|1, 台詞], …] }。
 */
G.MOD(190, '20_npcdata', (function () {
  'use strict';
G.NPCD = G.DATA['20_npcdata'].NPCD;
}));

/* ■ 20_npc
 * 說明    : P6 路人／動物：進場依 20_npcdata 配置生成，會自己走動、停下、做動作；商店 NPC 站定。
 * 說明    : ・圖集 a/p/n_<id>.json＋webp，進場時才載入（只載這張地圖用到的），超過 24 個單位釋放最久沒用的。
 *           ・行為：待機 → 走到附近可走點 → 做動作（工作／理毛…）；主角靠近（70px）時停下轉頭，偶爾打招呼泡泡。
 *           ・NPC 之間：每 7～14 秒挑兩個人走近聊天（頭上泡泡輪流說），台詞依劇情進度 P 篩選。
 *           ・點擊（談）：開對話框，台詞依職業＋地點＋進度輪流出（不重複到用完）；商店 NPC 有「看看商品」。
 *           ・動物：點擊叫一聲並做動作。戰鬥中照常活動，不逃跑、不消失。泡泡同時最多 2 個。
 *           ・只讀旗標，不寫存檔。
 * 依賴    : 12_anim（G.ANIM）、02_scene（walkable／depth）、06_story（onEnter／step／UI.near）、05_dialog、21_shop（G.SHOP）。
 */
G.MOD(200, '20_npc', (function () {
  'use strict';
  const ctx = G.ctx, A = G.ANIM, D = G.NPCD, F = G.FN.flags, SC = G.SC;
  const AM = G.AMB = { idx: null, list: [], bubs: [], used: [], chatT: 400, conv: null, sid: null };
  fetch('a/p/npcs.json?v=' + G.VER).then(r => r.json()).then(j => { AM.idx = j; if (G.SC.id) AM.enter(G.SC.id); }).catch(e => console.warn('npcs', e));
  /* 劇情進度：已進入的最高章；終章頭目擊敗＝13 */
  AM.P = function () { const f = F(); let c = 1; for (let i = 2; i <= 12; i++) if (f['ch' + i]) c = i; if (f.boss_W_R12_06) return 13; return c + (G.HUB && G.HUB.done && G.HUB.done(c) ? 0.5 : 0); };   /* r3.884.0：頭目打完、下一章還沒開始＝多半格；台詞才不會事情結束了還在說 */
  /* 進度在不在 a～b：b 是整數＝到那一章結束；寫 .4＝到那一章頭目打倒前；.5 起＝頭目打倒後 */
  AM.inP = (a, b) => { const p = AM.P(); return p >= a && (b % 1 ? p <= b : Math.floor(p) <= b); };
  const ok = (a, b) => AM.inP(a, b);
  /* r3.793.0：台詞列 [起,迄,句,條件]——第 4 欄是 63_text 的條件（done／flag…，神州與通關後分段用）；輪播時本章附近的新台詞出現兩倍 */
  const okc = l => ok(l[0], l[1]) && (!l[3] || !G.TEXT || !G.TEXT.ok || G.TEXT.ok(l[3]));
  /* 居民的話從哪裡來：① 看現在天氣、早晚的（talk.json）② 這張圖專屬的 ③ 這一段進度的 ④ 平常的；輪流說，同一句 10 分鐘內不重複 */
  const SAID = new Map(), old9 = k => G.t - (SAID.has(k) ? SAID.get(k) : -1e9) < 36000, fresh = (A, f) => { const B9 = A.filter(x => !old9(f(x))); return B9.length ? B9 : A; };
  const isR = AM.isR = (n, r) => !r || n.role === r || (r[0] === '@' && !!n.name && r.slice(1).split('|').includes(G.ID.ofN(n)));   /* 英文＝身分；@編號＝指定那個人（@甲|乙＝兩位都能說）。只比編號，不看名字像不像 */
  function talkR(n) { const T = G.TEXT; if (!T || !T.L || !T.L.r.length) return null; const A = T.L.r.filter(r => isR(n, r[0]) && T.fit(r, 1)); if (!A.length) return null; const S = A.filter(r => T.spec(r, 1) === 2), M = A.filter(r => T.spec(r, 1) < 2);
    n.lk = (n.lk || 0) + 1; const src = S.length && (n.lk % 2 || !M.length) ? S : M, B9 = fresh(src, r => r[7]), x = B9[Math.floor(Math.random() * B9.length)]; SAID.set(x[7], G.t); return x[7]; }
  /* 一段話拆成一句一句：｜分句、>＝蒼真說的、@編號|＝旁邊的人插話 */
  const cut9 = (n, t) => t.split('｜').map(q => { if (q[0] === '>') return { who: 'soma', text: q.slice(1) }; if (q[0] === '@') { const k = q.indexOf('|'); return { who: q.slice(1, k), text: q.slice(k + 1) }; } return { ...G.ID.sp(n), text: q }; });
  AM.cut = cut9; AM.dayLine = n => { const t = n ? talkR(n) : null; return t ? cut9(n, t) : null; };   /* 閒聊檔裡這個人現在會說的一段（有自己固定台詞的人也穿插著說） */
  AM.roleLine = function (n) { { n.lt = (n.lt == null ? 0 : n.lt) + 1; const t = n.lt % 3 ? talkR(n) : null; if (t) return t; }   /* 三句裡兩句看現在，一句照原本的輪 */
    const P = AM.P(), all = (D.ROLE[n.role] || []).concat(D.PLACE[AM.sid] || []).filter(okc); if (!all.length) return null;
    const cur = all.filter(l => l[0] >= P - 1 || l[3]); n.li = (n.li == null ? Math.floor(Math.random() * 997) : n.li) + 1;
    const src = fresh(cur.length && n.li % 3 ? cur : all, l => l[2]), l9 = src[n.li % src.length][2]; SAID.set(l9, G.t); return l9; };
  /* 種子亂數：同一張地圖每次進來，商店位置一樣 */
  const seeded = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909), (h >>> 0) / 4294967296)); };
  const SPD = { n_a_cat: 0.55, n_a_dog: 0.8, n_a_hen: 0.32, n_a_chick: 0.38, n_a_rooster: 0.34, n_a_sparrow: 0.5, n_a_crow: 0.42, n_a_deer: 0.6, n_a_rabbit: 0.85, n_a_fox: 0.8,
    n_a_tanuki: 0.5, n_a_macaque: 0.7, n_a_pheasant: 0.45, n_a_cow: 0.28, n_a_packhorse: 0.42, n_a_butterfly: 0.55, n_a_dragonfly: 0.9 };
  const MOVE = ['walk', 'trot', 'hop', 'scurry', 'fly'], NOEXTRA = ['walk', 'idle', 'dialogue', 'trot', 'hop', 'scurry', 'fly', 'takeoff', 'land', 'alight', 'hover', 'glide', 'perch'];
  const FLY = { n_a_butterfly: 1, n_a_dragonfly: 1 };

  /* ---------- 進場：配置 ---------- */
  /* r3.884.0：章節地圖的居民（CAST 有 p 的）：打完那一章的頭目（進度到 p）才住進來，整張圖自由走動；nm＝在這張圖叫什麼、什麼身分 */
  /* when：{ 單位: [從第幾章, 到第幾章之前] }＝只在這段時間住在這裡（例：朔兵衛第 5 章搬去炭里） */
  const castOf = id => { const c = D.CAST[id]; if (!c || (c.p && AM.P() < c.p)) return c && c.p ? null : c; if (!c.when) return c; const P = AM.P(), L = c.h.filter(u => !c.when[u] || (P >= c.when[u][0] && P < c.when[u][1])); return L.length === c.h.length ? c : Object.assign({}, c, { h: L }); };
  AM.town = id => { const c = D.CAST[id]; return !!(c && !c.p); };   /* 城鎮、村莊的居民（一開打全員退場）；章節地圖的不算，他們自己跑開 */
  /* 有居民住的章節地圖：妖怪只在離入口遠的那一頭（三分之一），數量少一點；其他三分之二居民走動、聊天。主角把怪引過來，居民才跑 */
  AM.wild = () => { const d = SC.def, c = castOf(SC.id); if (!d || !c || !c.p || d.safe || !d.spawn) return null; if (!AM._w || AM._w.id !== SC.id) AM._w = { id: SC.id, r: G.H.x < d.w / 2 ? [d.w * 0.68, d.w - 110] : [110, d.w * 0.32] }; return AM._w.r; };
  const inWild = x => { const r = AM.wild(); return !!r && x > r[0] - 130 && x < r[1] + 130; };
  AM.enter = function (id) {
    AM.list = []; AM.bubs = []; AM.conv = null; AM.chatT = 300; AM.sid = id; NT.pos = {}; if (!AM.idx) return;
    const cast = castOf(id), want = []; const d = G.D.scenes[id]; if (!d || (d.boss && !(cast && cast.p)) || d.dungeon) return;   // [unit, shopId|null, isAnimal]
    if (cast) { (cast.h || []).forEach(u => want.push([u, null])); (cast.s || []).forEach(([u, s]) => want.push([u, s])); (cast.a || []).forEach(u => want.push([u, null])); }
    else if (!d.safe && (d.ch || /^W_R01/.test(id))) { const ch = d.ch || 1, pool = D.FIELD[ch] || [], n = Math.floor(Math.random() * 4);   // 野外：0～3 隻動物＋偶爾一位旅人
      for (let i = 0; i < n && pool.length; i++) want.push([pool[Math.floor(Math.random() * pool.length)], null]);
      if (ch <= 9 && Math.random() < 0.3) want.push([D.TRAVELER[Math.floor(Math.random() * D.TRAVELER.length)], null]); }
    if (cast) nightCast(id, want);
    const units = [...new Set(want.map(w => w[0]).filter(u => AM.idx[u]))]; if (!units.length) return;
    AM.used = AM.used.filter(u => !units.includes(u)).concat(units);
    while (AM.used.length > 28) {   /* r3.360.0：14→28，來回走不會一直重載 */ const u = AM.used.shift(); if (A.U[u] && !units.includes(u)) A.free(u); }
    Promise.all(units.map(u => A.load(u).catch(e => console.warn(e)))).then(() => { if (G.SC.id !== id) return; spawnAll(id, want); });
  };
  /* 居民能不能站：可走，而且不在還沒修好的橋上 */
  const offB = (x, y) => !!(G.HUBV && G.HUBV.offBridge && G.HUBV.offBridge(x, y)), canW = (x, y) => SC.walkable(x, y) && !offB(x, y);
  function spot(rnd, avoid, minGap) {
    const d = SC.def, P = d.portals || [];
    for (let k = 0; k < 120; k++) { const x = 90 + rnd() * (d.w - 180), y = SC.y0 + rnd() * (SC.y1 - SC.y0);
      if ((SC.room ? SC.room(x, y) : SC.walkable(x, y) ? 3 : 0) < 3 || offB(x, y) || inWild(x)) continue; if (P.some(p => { const px = p.line ? p.line[0][0] : p.x !== undefined ? p.x : (p.rect ? p.rect[0] : -999); return Math.abs(px - x) < 150; })) continue;
      if (avoid.some(o => Math.hypot(o[0] - x, (o[1] - y) * 1.5) < minGap)) continue; return [x, y]; }
    return null;
  }
  /* 活動區內的寬敞點 */
  function inZone(z, taken) { for (let k = 0; k < 60; k++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * z[2], x = z[0] + Math.cos(a) * r, y = z[1] + Math.sin(a) * r * 0.6;
      if (SC.room(x, y) >= 3 && !offB(x, y) && !(G.OCC && G.OCC.hid(x, y) > 0.3) && !taken.some(o => Math.hypot(o[0] - x, (o[1] - y) * 1.5) < 50)) return [x, y]; } return null; }
  function spawnAll(id, want) {
    const rs = seeded(id), rr = Math.random, taken = [[G.H.x, G.H.y]], PL = G.PLACE && G.PLACE[id]; let zi = 0;
    for (const [u, shop] of want) { const I = AM.idx[u], un = A.get(u); if (!I || !un) continue;
      let p = null, zone = null; if (shop && NT.pos[shop]) p = SC.snap(NT.pos[shop][0], NT.pos[shop][1], 'walk', 60);
      if (!p && PL && shop && PL.shops && PL.shops[shop]) p = SC.snap(PL.shops[shop][0], PL.shops[shop][1], 'open', 90);
      else if (PL && !shop) { const ak = u.replace('n_a_', ''), Z = I.an ? (PL.azones && (PL.azones[ak] || PL.azones.default)) || PL.zones : PL.zones; if (Z && Z.length) { zone = Z[(zi++) % Z.length]; p = inZone(zone, taken); } }
      if (u === 'n_t_human_clerk' && id === 'hub_city') { const c = (SC.def.nodes || {}).center; if (c) p = [100, 652]; }   // r3.128.3：時雨站在西邊神社傳點下方   // r3.41.1：時雨直接站在渡口（原本先出現在店位、再被搬到渡口，看起來像閃一下就不見）
      if (!p) p = spot(shop ? rs : rr, taken, shop ? 170 : 60); if (!p) continue; if (!I.an && G.OCC && G.OCC.hid(p[0], p[1]) > 0.3) p = SC.stand(p[0], p[1]);   /* 站的地方被房子、樹擋住：換到看得到的地方 */ taken.push(p);
      const n = mk(u, p, shop), C9 = castOf(id), m9 = C9 && C9.nm && C9.nm[u]; if (m9) { n.name = m9[0]; n.role = m9[1] || n.role; } n.res = 1; if (!I.an && !shop) n.roam = 1; else if (zone) n.R = Math.min(n.R, zone[2]); AM.list.push(n); }   /* r3.885.0：住在這裡的人都整張圖走（原本大多只在自己那一小區） */
    for (const n of AM.list) if (!G.NPC.includes(n)) G.NPC.push(n);   /* r3.30.0：先加進來的任務 NPC 不再重複放進 G.NPC（同一人畫兩次） */
  }
  /* ======================= 夜晚（r3.868.0） =======================
   * 時間 20 分鐘一輪（217 MF.tick）；店家、路人照 SAVE.data.tod（1＝晚上），換地圖時才更新。休息可以直接跳（217 MF.setTod）；一定要在晚上演的任務用 217 MF.go。晚上進城鎮：
   *  1. 藥舖、茶食、鍛冶、雜貨、珍品、妖玉打烊：老闆不在、店名牌也收掉。傳送役照常。
   *  2. 路人留一半，孩子、雞、鳥、蝴蝶不出來；手上任務要找的人、可以接的委託人一定在。
   *  3. 夜攤：NT.AT 寫哪張圖、站哪裡、幾時開（貨在 21_shop，攤子的圖由 189_mapart 擺）。
   * 任務（主線也是）不管早晚都能接、能交，天色照時鐘走。 */
  const CLOSE = { med: 1, tea: 1, smith: 1, goods: 1, curio: 1, yg: 1 }, MX = () => G.MAPFX, qs = () => G.SAVE.data.qs || {};
  const NT = G.NIGHT = { pos: {},
    AT: { hub_city: [['n_sagitsune', 'nsuna', 286, 650, 'obj_fest_shooting_stall_on', 338, 655, () => !!F().ch2], ['n_oni_uncle', 'nfish', 554, 652, 'obj_fest_fish', 610, 658, () => G.QST && G.QST.isDone('c8_s_market')], ['n_t_kappa_mentor', 'nyokai', 1010, 656, 'obj_fest_mask_stall_on', 956, 662, () => !!F().ch3]],
      T_yokai: [['n_oni_uncle', 'nfish', 604, 502, 'obj_fest_fish', 660, 508, () => !!F().ch6], ['n_t_kappa_mentor', 'nyokai', 954, 502, 'obj_fest_mask_stall_on', 900, 508, () => !!F().ch3]] },
    /* 平常的晚上（夜市、祭典照原本的人） */
    on: () => { const M = MX(); return !!(M && M.tod && M.tod() && M.can(SC.id)) && !(SC.id === 'hub_city' && G.HUBV && G.HUBV.fest && G.HUBV.fest()); },
    /* 今晚這張圖有哪些夜攤；兩岸城打仗、重建時不開 */
    stalls: id => !NT.on() || (id === 'hub_city' && G.HUBV && /^(ruin|war|rebuild)$/.test(G.HUBV.state() || '')) ? [] : (NT.AT[id] || []).filter(s => s[7]()),
    closed: id => NT.on() && !!CLOSE[G.SHOP.type(id)],
    /* 能不能在這裡休息：有早晚之分的圖、不在劇情裡、附近沒有敵人 */
    ok: () => !!(F().prologue && MX() && MX().can && MX().can(SC.id)) && !(G.INTRO && G.INTRO.active()) && !G.STORY.cut && !(G.TK && G.TK.LIVE && G.TK.LIVE.on),
    word: () => MX().isNight() ? '休息到早上' : '休息到晚上',
    go(v, ate) { if (SC.trans) return; if (!ate && G.HEART && G.HEART.meal && G.HEART.meal(() => NT.go(v, 1))) return;   /* r3.885.0：跟誰一起吃？（163_stay） */ if (G.E.some(e => e.hp > 0 && e.st !== 'dead' && !e.ally && !e.train && Math.hypot(e.x - G.H.x, e.y - G.H.y) < 420)) return G.UI.toast('附近還有敵人'); if (v === undefined) v = MX().isNight() ? 0 : 1; const H = G.H;
      SC.trans = { t: 0, to: SC.id, at: [H.x, H.y], fn: () => { MX().setTod(v, 1); H.hp = H.hpMax; G.STORY.later(30, () => G.UI.banner(v ? '入夜了' : '天亮了', v ? '店家打烊了' : '店家開門了')); } }; },
    ch: () => ({ label: NT.word(), then: [{ do: () => G.STORY.later(2, () => NT.go()) }] }),
    shut(n) { G.DLG.start([{ who: (n && n.name) || '', text: '今天打烊了，明天早上再來吧。' }, { choice: [NT.ch(), { label: '離開', then: [] }] }]); },
  };
  /* 這張圖現在有任務要找的人（名字） */
  function needed(id) { const Q = G.QST, S = []; if (!Q) return S; for (const q of Q.L) { const s = qs()[q.id]; let t = null; if (!s) { try { if (q.giver && q.giver.map === id && Q.avail(q)) t = q.giver; } catch (x) {} } else if (!s.done) t = q.steps[s.s]; if (!t || (t.map && t.map !== id)) continue; if (t.name) S.push(t.name); if (Array.isArray(t.lines)) for (const l of t.lines) if (l && l.who) S.push(l.who); } return S; }
  function nightCast(id, want) { NT.pos = {}; if (!NT.on()) return; const need = needed(id), same = G.CAST ? G.CAST.same : (a, b) => a === b, nm = u => (D.UNIT[u] || [u])[0], wanted = u => { const pid = G.ID && G.ID.NM[nm(u)]; return need.some(n => n === pid || same(n, nm(u))); }, out = [], hum = [], ST = NT.stalls(id), R9 = seeded(id + '夜');
    for (const w of want) { const [u, s] = w, role = (D.UNIT[u] || [])[1]; if (ST.some(q => q[0] === u)) continue;   /* 晚上擺攤的人，白天的位子空著 */
      if (s) { if (!CLOSE[G.SHOP.type(s)]) { out.push(w); continue; } if (wanted(u)) { out.push([u, null]); } continue; }
      if (AM.idx[u] && AM.idx[u].an) { if (/_(cat|dog|tanuki|fox|packhorse|deer)$/.test(u)) out.push(w); continue; }
      if (wanted(u)) out.push(w); else if (role !== 'child') hum.push([w, /guard$/.test(role || '') ? 1 : R9()]); }
    hum.sort((a, b) => b[1] - a[1]); for (const h of hum.slice(0, Math.ceil(hum.length / 2))) out.push(h[0]);
    for (const [u, k, x, y] of ST) { const s = k + '_' + id; NT.pos[s] = [x, y]; out.push([u, s]); }
    want.length = 0; want.push(...out); }
  function mk(u, p, shop) { const I = AM.idx[u], un = A.get(u);
      const meta = D.UNIT[u] || [I.n], role = meta[1] || null;
      const n = { amb: 1, u, un, name: meta[0], role, an: I.an, r: I.r, shop, x: p[0], y: p[1], hx: p[0], hy: p[1], face: Math.random() < 0.5 ? -1 : 1, st: 'idle', t: 30 + Math.random() * 200,
        act: 'idle', ms: Math.random() * 2000, spd: (SPD[u] || (role === 'child' ? 0.68 : role === 'porter' ? 0.42 : 0.52)), R: shop ? 0 : I.an ? 150 : 280, gcd: 0, li: 0, alpha: 0, _fa: 0, fly: FLY[u] ? 40 + Math.random() * 30 : 0 };
    if (shop) n.face = p[0] < SC.def.w / 2 ? 1 : -1; return n; }
  /* 事件用：臨時加一個路人／動物（o 可帶 name、shop、onTalk、hold、follow、onArrive…） */
  /* r3.787.0：圖集有、但路人索引（npcs.json）沒登記的人物 → 依圖集現場補一筆，不再整個人不出現（例：道滿 n_doman） */
  /* 頭目圖、敵人圖裡的人當居民（r3.888.0）：動作名稱對到居民的動作；h＝一個主角高是幾 px（大小跟原本站在場上時一樣）。欄位說明在 00_core A.AL */
  const ZS9 = [[1, 0, 0], [1.006, 0.8, 0.5], [1.004, 0, 0.8], [1.003, 6.5, 0.1], [1, 8.2, -0.1], [1.007, 0.4, -0.8], [0.997, 0, -0.1], [0.998, 0.5, -0.1]];   /* 宙斯坐著：待機、說話用同一組姿勢，換的時候不會跳 */
  Object.assign(A.AL, {
    n_gd_urd: { src: 'b_gd_norns', h: 143.4, act: { idle: 'urd_idle', walk: 'urd_walk', talk: { n: 'urd_talk', k: 0.925 } } },
    n_gd_ver: { src: 'b_gd_norns', h: 139.7, act: { idle: 'ver_idle', walk: 'ver_walk', talk: { n: 'ver_talk', k: 1.126 } } },
    n_gd_sku: { src: 'b_gd_norns', h: 143.5, act: { idle: 'sku_idle', walk: 'sku_walk', talk: { n: 'sku_talk', k: 0.97 }, attack: 'sku_thrust', hurt: 'sku_hurt' } },
    n_gd_sig: { src: 'b_gd_sigrun', h: 178.6, act: { idle: 'sig_idle', walk: 'sig_walk', talk: 'sig_talk' } },
    n_ol_ath: { src: 'b_ol_athena', h: 147.7, act: { idle: 'at_t_stand', walk: 'at_walk', talk: 'at_t_talk' } },
    n_ol_zeu: { src: 'b_ol_zeus', h: 114.9, act: { idle: 'zs_t_stand_talk', walk: 'zs_walk', talk: 'zs_t_stand_talk', throne: { n: 'zs_t_throne_talk', seat: [-3.9, -134.2], pick: [0, 7], fit: ZS9, ms: 1300, xf: 1 }, throne_talk: { n: 'zs_t_throne_talk', seat: [-3.9, -134.2], fit: ZS9 }, rise: { n: 'zs_t_rise', seat: [-3.9, -134.2], ease: 1 } } },
    n_vp_drac: { src: 'b_vp_dracula', h: 120, act: { idle: 'dr_idle', walk: 'dr_walk', throne: { n: 'dr_throne_idle', seat: [0, -82.1] }, summon: { n: 'dr_throne_summon', seat: [0, -82.1] }, rise: { n: 'dr_throne_rise', seat: [0, -82.1], hold: 3 } } },
    n_gd_odn: { src: 'n_gd_odin', h: 130, act: { idle: 'idle', walk: 'walk', talk: 'talk', throne_idle: { n: 'throne_idle', k: 1.2, up: 11 } } },   /* 奧丁大廳裡的奧丁：坐在椅墊上，跟王座成比例 */
    n_rg_cap: { src: 'e_rg_einherjar_sword', h: 186.7, act: { idle: 'idle', walk: 'walk', attack: 'attack', hurt: 'hit' } },
    n_rg_great: { src: 'e_rg_einherjar_great', h: 186.7, act: { idle: 'idle', walk: 'walk' } }, n_rg_axe: { src: 'e_rg_einherjar_axe', h: 186.7, act: { idle: 'idle', walk: 'walk' } }, n_rg_valk: { src: 'e_rg_valkyrie', h: 186.7, act: { idle: 'idle', walk: 'walk' } } });
  const idxFix = (u, o) => { if (!AM.idx || AM.idx[u]) return; const un = A.get(u); if (!un || !un.act) return; const acts = Object.keys(un.act); if (!acts.length) return;
    if (!un.act.idle) un.act.idle = un.act[acts.find(k => /idle|stand|wait/.test(k)) || acts[0]]; if (!un.act.walk) un.act.walk = un.act[acts.find(k => /walk|run/.test(k))] || un.act.idle;
    AM.idx[u] = { n: (o && o.name) || u, an: false, r: un.al ? un.r : 0.96, acts }; if (!un.al) console.warn('npc idx fix', u); };
  AM.add = function (u, x, y, o) { const id = G.SC.id; return A.load(u).then(() => { if (AM.idx) idxFix(u, o); if (G.SC.id !== id || !AM.idx || !AM.idx[u]) return null; const n = Object.assign(mk(u, [x, y], o && o.shop), o || {}); if (!o || !(o.hold || o.follow || o.march || o._qsKeep)) n.res = 1;   /* 沒叫他站好的＝自己走動（後來被任務借用也一樣） */ AM.list.push(n); G.NPC.push(n); return n; }); };
  AM.remove = function (n) { AM.list = AM.list.filter(q => q !== n); const i = G.NPC.indexOf(n); if (i >= 0) G.NPC.splice(i, 1); AM.bubs = AM.bubs.filter(b => b.n !== n); };
  /* 坐著（跪著、站定擺姿勢）的人：n.sit＝姿勢的動作名，說話時用「姿勢_talk」。不走動、不轉身；要找他說話就站到 n.at。AM.up＝站起來，之後跟一般人一樣 */
  AM.sit = (n, act, face) => { const f = face || n.face || 1; n.sit = act; n.hold = true; n.pace = 0; n.st = 'idle'; n.act = act; n.ms = 0; Object.defineProperty(n, 'face', { configurable: true, enumerable: true, get: () => f, set() {} }); };
  /* 大隻的動物（馬、牛、鹿）：回傳畫出來的寬度；69_stand 拿去當實體，人不能穿過去。小貓小狗、飛的、跟著主角走的不算 */
  AM.bulk = n => { const P = n.pet, t = P ? P.type : n.u; if (!t || !/^n_a_/.test(t) || n.fly || n.follow || n._tail || n.lie || n.a === 0 || n.moving) return 0; const u = P ? A.get(t) : n.un, a = u && u.act && (u.act.idle || u.act.walk || Object.values(u.act)[0]), f = a && a.f[0]; if (!f) return 0; const k = G.HERO_H * SC.depth(n.y), w = f[2] * (f[8] || 1) * (P ? k * (P.k || 0.5) / (u.vm || u.refE || u.refH || 140) : k * n.r / hOf(n)); return w > k * 0.8 ? w : 0; };
  AM.up = n => { const f = n.face; delete n.face; n.face = f; n.sit = null; n.at = null; n.act = 'idle'; n.ms = 0; };
  AM.at = n => n.at || [n.x, n.y];   /* 要跟他說話站哪裡 */
  /* 住在各張圖的人的名單：每 0.4 秒對一次；劇情找人時（59）先對一次，才不會以為他不在又放一個 */
  const FK = []; let fkT = -1; AM.folk = f => { FK.push(f); }; AM.folkNow = () => { fkT = G.t; for (const f of FK) try { f(); } catch (x) { console.warn('folk', x); } }; setInterval(AM.folkNow, 400);
  AM.roster = L => { if (SC.trans || !G.HUB || !G.HUB.marks) return; const R = L.filter(o => o.m === SC.id).map(o => [o, !!o.ok()]); for (const [o, k] of R) if (!k && (o.on || o.n)) AM.dwell(o, 0); for (const [o, k] of R) if (k) AM.dwell(o, 1); };   /* 先收再放：同一個人換位置時不會借到正要收掉的那位 */
  const DUE = new Set(); AM.due = nm => { if (fkT !== G.t) AM.folkNow(); for (const o of DUE) if (o.pend && o.on === SC.id && (o.name === nm || (G.CAST && G.CAST.same(o.name, nm)))) return true; return false; };   /* 圖還在載、馬上就到的人 */
  /* 外傳各地圖住在那裡的人（225、247 的名單）：跟本傳居民同一套——會走動、會找人聊天、妖怪來了會跑；任務、劇情要用就是他本人（59 一人一實體），不會再多一個。
   * o＝{ id, u, name, x, y, run 點他說什麼, R 走多遠（0＝整張圖）, ex 會做的小動作, sit 坐著的動作、face 面向、at 站哪裡跟他說話（不走動）, tag 要不要掛名牌（可以是函式）, main 是不是主線（函式）, many 同名的不只一個（士兵）, post 站崗（站著不動、誰都走不過去）, war 遇到妖怪會上前打（281）, r 大小 }；每 0.4 秒叫一次：人不在就補上，名牌（HUB.marks）綁在人身上跟著走。回傳人（還沒到＝null）
   * （原本這些人是各自釘在原地畫的圖，不在居民名單裡：不會動、寫好的對話播不出來，劇情再放一個就變兩個） */
  AM.dwell = function (o, on) { let n = o.n; while (n && n._to) n = n._to; if (n && !AM.list.includes(n)) n = null; o.n = n; const HB = G.HUB, id = G.SC.id, mk9 = HB && HB.marks && HB.marks.find(m => m.id === o.id), un = () => { if (mk9) HB.marks = HB.marks.filter(m => m !== mk9); };
    if (on && G.TK && G.TK.LIVE && G.TK.LIVE.on) on = 0; o.on = on ? id : 0; if (!on) { un(); if (n) { if (n.war && G.MALLY && G.MALLY.home) G.MALLY.home(n); AM.remove(n); o.n = null; } return null; } const tg = typeof o.tag === 'function' ? o.tag() : o.tag === undefined || o.tag;
    if (!n) { un(); if (o.pend || !AM.idx) return null; if (o.x === undefined) { const p = spot(Math.random, G.NPC.filter(a => a.x > -900 && a.name).map(a => [a.x, a.y]).concat([[G.H.x, G.H.y]]), 110); if (!p) return null; o.x = p[0]; o.y = p[1]; } if (!o.run) o.run = () => { if (o.n) { if (o.n.shop && G.SHOPTALK) G.SHOPTALK(o.n); else AM.chat(o.n); } };   /* 沒寫位置＝挑空的地方；沒寫要說什麼＝照居民的閒聊 */
      o.pend = 1; DUE.add(o); const p9 = !o.sit && !o.many && G.SEEN && G.SEEN(o.name, 90), q = o.sit ? [o.x, o.y] : p9 ? [p9.x, p9.y] : (SC.snap && SC.snap(o.x, o.y, 'walk', 160)) || [o.x, o.y],   /* 剛剛還在場上的（演完戲、一起打完）：從他站的地方接著走 */ own = () => { const m = G.HUB.marks.find(k => k.id === o.id); (m || o).run(); };
      AM.add(o.u, q[0], q[1], Object.assign({ name: o.name, pid: o.pid, R: o.R || 420, own: 1, onTalk: own, fer: 1, ferTalk: own, face: o.face || 1 }, o.many ? { noMerge: 1, many: 1 } : {}, o.war ? { war: o.war } : {}, o.r ? { r: o.r } : {}, o.shop ? { shop: o.shop } : {}, o.noAct ? { noAct: 1 } : {})).then(a => { o.pend = 0; DUE.delete(o); if (!a) return; if (o.on !== G.SC.id || id !== G.SC.id) { AM.remove(a); return; } o.n = a; a.ex = o.ex || []; a._dw = 1; if (o.post) a._post = 1; a.fer = 1; a.ferTalk = own; if (p9) a.alpha = 1; if (p9 || o.home) { a.hx = o.x; a.hy = o.y; } if (o.sit) { a.at = o.at || null; AM.sit(a, o.sit, o.face); } else if (!o.R) a.roam = 1; if (o.born) o.born(a); }, () => { o.pend = 0; DUE.delete(o); }); return null; }
    if (!tg) { un(); return n; } if (HB && HB.marks) { const t9 = AM.at(n); if (mk9) { if (mk9.n !== n) mk9.n = n; if (o.label) mk9.label = o.label(); if (!(mk9.x > -999) && n.x > -999) { mk9.x = t9[0]; mk9.y = t9[1]; } else if (n._wr) mk9.x = -9999;   /* 正在打妖怪：先不能找他說話 */ } else if (n.x > -999) HB.marks.push({ id: o.id, n, x: t9[0], y: t9[1], label: o.label ? o.label() : o.name, kind: 'talk', get main() { return !!(o.main && o.main()); }, run: o.run }); } return n; };
  /* ---------- 動作取格 ---------- */
  const has = (n, a) => !!n.un.act[a];
  const moveAct = n => MOVE.find(a => has(n, a)) || 'walk';
  const idleAct = n => n.sit && has(n, n.sit) ? n.sit : FLY[n.u] ? 'hover' : has(n, 'idle') ? 'idle' : has(n, 'dialogue') ? 'dialogue' : null;   // r3.151.1：沒有待機圖的人，停下時用說話動作
  /* 走路的樣子（護送、同行、攻寨共用）：
   *  gait＝要不要走：停下來以後離開一段（far）才再起步，到了（near）先站穩 8 格才算停；原本每一格都在走和站之間切換，腳步一直從頭播
   *  pace＝腳步快慢跟著實際移動的速度（v＝每格幾 px、k＝身高），不會走得慢、腳卻很快 */
  AM.gait = (n, d, near, far, hold) => { if (n._gt) { if (d > near) n._gs = 0; else if ((n._gs = (n._gs || 0) + 1) > (hold || 8)) n._gt = 0; } else if (d > far) { n._gt = 1; n._gs = 0; } return !!n._gt; };
  AM.pace = (v, k) => Math.max(0.6, Math.min(1.9, v / (k * 0.0172)));
  AM.rest = () => { if (AM.conv && AM.conv.ph === 'meet') endConv(); for (const n of AM.list) if (n.st === 'walk' && !n.march && !n._call && !n.follow && n.un && !n.an) { n.st = 'idle'; n.t = 60 + Math.random() * 120; n._lw = 0; play(n, idleAct(n) || 'idle'); } else if (n.follow && n.un) play(n, idleAct(n) || 'idle'); };   /* 說話、演出開始：走到一半的人站好 */
  /* 劇情叫他走去某處、走到一半開始說話：繼續走到定點（原本對話一開始就停在跨步那一格，說完才接著走） */
  AM.goOn = n => { const dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy), sp = n.spd * SC.depth(n.y) * (n.run ? 2.6 : 1); if (d <= sp) { n.x = n.tx; n.y = n.ty; n.st = 'idle'; n.t = 90; play(n, idleAct(n) || 'idle'); if (n.onArrive) n.onArrive(n); return; }
    if (!G.goStep(n, n.tx, n.ty, sp)) { n.x += dx / d * sp; n.y += dy / d * sp; } if (Math.abs(dx) > 2) n.face = Math.sign(dx); n.ms += 16.7; AM.stride(n, 1, sp, G.HERO_H * SC.depth(n.y)); };
  /* 對話中：輪到誰說話，誰就做說話的動作，其他人照樣呼吸（原本對話一開，居民全部停在那一格） */
  AM.dlg = () => { const D9 = G.DLG, L = D9.list && D9.list[D9.i], w = L && L.text && ((G.WN && G.WN(L)) || L.who); for (const n of AM.list) { if (n._fz >= 0 || n._call || n.march || n.follow || n._qsKeep || n.an || !n.un || n.st === 'walk' || !(n.x > -900)) { if (n.an && n.un && n._fz === undefined) n.ms += 16.7; continue; } n.ms += 16.7; if (n.st === 'act') { const r = n.un.act[n.act]; if (r && !r.loop && n.lock !== n.act && n.ms >= A.dur(r)) n.st = 'idle'; else continue; } play(n, (w && (n.name === w || (G.CAST && G.CAST.same(n.name, w))) && spkAct(n)) || idleAct(n) || 'idle'); } };
  AM.stride = (n, on, v, k) => { play(n, on ? moveAct(n) : idleAct(n) || 'idle'); if (on) n.ms += 16.7 * (AM.pace(v, k) - 1); };
  /* 夥伴來逛：大小跟出戰時一樣（他們的圖有的沒登記高度） */
  const hOf = n => { if (n.pt) { const D = G.PARTY && G.PARTY.DEF[n.pt]; return (D && D.refH && D.refH({ id: n.pt, stg: G.PARTY.stage ? G.PARTY.stage(n.pt) : 1 })) || n.un.refH || 130; } return n.un.refH; };
  const spkAct = n => n.sit ? (has(n, n.sit + '_talk') ? n.sit + '_talk' : null) : has(n, 'dialogue') ? 'dialogue' : has(n, 'talk') ? 'talk' : null;   /* 說話的動作：外傳、神州的人叫 talk */
  const extras = n => n.pt ? [] : n.ex ? n.ex.filter(a => has(n, a)) : Object.keys(n.un.act).filter(a => !NOEXTRA.includes(a));   /* pt＝夥伴來逛（163_stay）：他的圖裡其他動作都是打鬥，不隨便播 */
  function play(n, a) { if (n.act !== a) { n.act = a; n.ms = 0; } }
  function frame(n) {
    let rec = n.un.act[n.act];
    if (!rec) { const w = n.un.act[moveAct(n)] || n.un.act[Object.keys(n.un.act)[0]]; return w.f[0]; }   // 沒有 idle 的：站姿＝走路第 1 格
    return A.frameAt(rec, n.act === 'dialogue' && n.st === 'idle' && !has(n, 'idle') ? n.ms * 0.7 : n.ms);   // r3.151.2：說話動作當待機時放慢（每格約 0.6 秒）
  }
  const busy = n => n.st === 'talk' || n.st === 'meet' || n.chat;
  /* ---------- 誰都會走動（r3.885.0） ----------
   * 委託人、等你說話的人、站定點的人、店家也一樣到處走；驚嘆號、店名牌、指引箭頭都綁在人身上，跟著走。
   * 停下來的時候：主角靠近、有人在說話、劇情演出中、護送／同行、正被別的程式帶著走或鎖住動作。沒有走路圖的人不走（不會用站姿滑行）。 */
  const walks = n => { if (n.sit) return 0; if (n._wk === undefined) { const m = n.un.act[moveAct(n)], i = n.un.act.idle; n._wk = m && m.f.length > 1 && (!i || JSON.stringify(m.f) !== JSON.stringify(i.f)) ? 1 : 0; } return n._wk; };
  const still = () => G.DLG.active() || (G.HW && G.HW.fight && G.HW.fight.map === SC.id) || G.STORY.cut || (G.QSTAGE && G.QSTAGE.Z) || (G.HW && G.HW.sc) || (G.INTRO && G.INTRO.active && G.INTRO.active()) || SC.trans;
  AM.walks = walks;
  AM.loose = n => !!((n.pace || n.shop || (n.res && n.pace !== 0)) && !n._stay && walks(n) && !n.an && !n.follow && !n.march && !n.chat && !n.lock && !n.evOff && !n.hide && !n._qsKeep && !n._tail && (!n._evc || n.mev) && !n._cv && !n._def && !n._call && !n._home && !n.noAct && !n._szAct && !n._lock && !(n.hkA && n.hkA !== 'idle') && !still());
  function pathOk(x0, y0, x1, y1) { const L = Math.hypot(x1 - x0, y1 - y0), k = Math.ceil(L / 24); let px = x0, py = y0; for (let i = 1; i <= k; i++) { const x = x0 + (x1 - x0) * i / k, y = y0 + (y1 - y0) * i / k; if (!canW(x, y) || G.STAND.block(px, py, x, y)) return false; px = x; py = y; } return true; }
  const crowd = (n, x, y) => G.NPC.some(o => o !== n && o.x > -900 && !o.deco && (o.name || o.npc) && Math.hypot((o.st === 'walk' ? o.tx : o.x) - x, ((o.st === 'walk' ? o.ty : o.y) - y) * 1.5) < 44);
  function pickTarget(n, me) {
    if (n.roam) { n.hx = n.x; n.hy = n.y; n.R = 420; }   /* 從現在的位置接著走，整張圖都會走到 */
    else if (n.shop) n.R = NT.pos[n.shop] ? 90 : 190; else if (Math.hypot(n.hx - n.x, n.hy - n.y) > n.R + 160) { n.hx = n.x; n.hy = n.y; }   /* 店家在店附近走（夜攤離攤子更近）；被別的程式搬過位置的人，從新的位置算起 */
    if (!canW(n.x, n.y)) { const q = SC.stand ? SC.stand(n.x, n.y) : null; return q && Math.hypot(q[0] - n.x, q[1] - n.y) < 130 ? q : null; }   /* 站在不能走的格子上（例：權爺）：先走出來 */
    for (let k = 0; k < 8; k++) { const a = Math.random() * 6.283, r = 50 + Math.random() * n.R, x = n.hx + Math.cos(a) * r, y = n.hy + Math.sin(a) * r * 0.45; if (!n.an && crowd(me || n, x, y)) continue;
      if (n.roam && inWild(x) && !inWild(n.x)) continue;
      if ((SC.room ? SC.room(x, y) >= 2 : SC.walkable(x, y)) && !(G.OCC && G.OCC.hid(x, y) > 0.3) && pathOk(n.x, n.y, x, y)) return [x, y]; }   /* 不逛到牆、房子後面：看不到也點不到 */
    return null;
  }
  /* 章節地圖的居民遇到妖怪：190 內有就跑開，離最近的一隻越遠越好；拉開 300 才停。妖怪只追主角和夥伴，不打居民 */
  const foeD = (x, y) => { let m = 1e9; for (const e of G.E) { if (e.st === 'dead' || !(e.hp > 0) || e.ally || e.train || e.delay > 0) continue; const d = Math.hypot(e.x - x, (e.y - y) * 1.3); if (d < m) m = d; } return m; };
  function fleeStep(n) { if ((G.t + ((n.hx | 0) & 7)) % 12 || n.hold || n.chat) return; const d0 = foeD(n.x, n.y); if (d0 > (n.run ? 300 : 190)) { if (n.run) { n.run = 0; if (n.st === 'walk') { n.st = 'idle'; n.t = 60 + Math.random() * 120; } } return; }
    if (n.run && n.st === 'walk' && foeD(n.tx, n.ty) > 200) return; let b = null, bs = d0 + 20; for (let k = 0; k < 12; k++) { const a = k * 0.5236, r = k % 2 ? 260 : 170, x = n.x + Math.cos(a) * r, y = n.y + Math.sin(a) * r * 0.5; if (!canW(x, y) || !pathOk(n.x, n.y, x, y)) continue; const s = Math.min(foeD(x, y), 520); if (s > bs) { bs = s; b = [x, y]; } }
    if (!b) return; if (AM.conv && (AM.conv.a === n || AM.conv.b === n)) endConv(); n.run = 1; n.st = 'walk'; n.tx = b[0]; n.ty = b[1]; }
  /* ---------- 用頭目圖、夥伴圖站著的人也會走（r3.885.0）：妖怪村的頭目、當委託人的鎌鼬、河童大將、弁慶… ----------
   * 找跟待機圖同一組的走路圖（walk／glide／run）；沒有走路圖的、正在做別的動作的、戲裡的人不動。妖怪村的整個村子走，其他人在附近走。 */
  function wclip(o) { const B = o.u.act, k = Object.keys(B).find(q => B[q] === o.clip); o._ci = o.clip; o._cw = null; if (!k || !/idle|stand|wait/.test(k)) return;
    for (const w of ['walk', 'glide', 'run', 'move']) { const r = B[k.replace(/idle|stand|wait/, w)]; if (r && r.f && r.f.length > 1) { o._cw = r; o._ck = w === 'run' ? 0.5 : 1; return; } } }
  const act9 = (L, o) => L.some(s => s.a === o);
  function mind() { const H = G.H, st = still() || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done), ON = (G.STAGE && G.STAGE.on) || [], PL = (G.PARTY && G.PARTY.list) || [];
    for (const o of G.NPC) { if (!o.anim || !o.u || !o.u.act || !o.clip || !o.name || !(o.x > -900) || o.amb || o.ally || o.follow || o.deco || o._qsKeep || o._evc || o._spk || o.qsdraw || o.hwA || o.evOff || o._yh || o.still || o.alpha === 0 || PL.includes(o) || act9(ON, o)) continue;
      if (o.clip !== o._ci && o.clip !== o._cw) wclip(o); if (!o._cw) continue; const stop = () => { o._tg = o._tp = null; if (o.clip === o._cw) o.clip = o._ci; o._cms = undefined; };
      if (o._wt === undefined) { o._wt = 40 + Math.random() * 200; o._mx0 = o.x; o._my0 = o.y; }
      if (st || o.say || Math.hypot(H.x - o.x, (H.y - o.y) * 1.5) < 100) { stop(); o._wt = Math.max(o._wt, 50); continue; }
      if (o._tg) { const dx = o._tg[0] - o.x, dy = o._tg[1] - o.y, d = Math.hypot(dx, dy), sp = 0.62 * SC.depth(o.y); if (d <= sp) { if (o._tp && o._tp.length) { o._tg = o._tp.shift(); continue; } stop(); o._wt = 110 + Math.random() * 300; continue; }
        const nx = o.x + dx / d * sp, ny = o.y + dy / d * sp; if (!SC.walkable(nx, ny) && SC.walkable(o.x, o.y)) { stop(); o._wt = 40; continue; } o.x = nx; o.y = ny; if (Math.abs(dx) > 2) o.face = Math.sign(dx); o.clip = o._cw; o._cms = (o._cms || 0) + 16.7 * o._ck; }
      else if (!(o._duo > G.t) && --o._wt <= 0) { const q = { x: o.x, y: o.y, hx: o._mx0, hy: o._my0, R: o._R || 260, roam: o.lines ? 1 : 0 }, t = pickTarget(q, o); o._mx0 = q.hx; o._my0 = q.hy; if (t) o._tg = t; else o._wt = 50; } }
    /* 記號、驚嘆號綁在這些人身上，跟著走（路人圖的 52／53 已經綁了） */
    const PEO = G.QWAVE && G.QWAVE.PEO; for (const m of (G.QST && G.QST.marks) || []) { if (m.n || m.kind !== 'talk' || !(m.x > -900)) continue; const g = !m.near && (m.re || m.sts), b = m.st || (m.near ? m.st0 || m.n0 : g && g.length ? g[g.length > 2 ? 1 : 0] : PEO && !m.side && PEO[m.id] && PEO[m.id].a); if (b && b.x > -900 && !b.evOff) { m.x = b.x; m.y = b.y; } } }
  AM.mind = mind; AM.still = still; AM.crowd = crowd; AM.canW = canW;
  /* 跟別人站在同一個地方（劇情的人剛好走到他站的位置）：自己讓開幾步；在說話、演戲、帶路的不動 */
  function aside() { const P = G.NPC.filter(o => o.x > -900 && o.name && !o.deco && !o.an && !o.evOff && o.alpha !== 0 && o.st !== 'walk'); AM.list.forEach((n, i) => { if (!n.res || n.an || n.st !== 'idle' || !(n.x > -900) || n._stay || n._qsKeep || n._evc || n._call || n.chat || n.march || n.follow || n._tail || n.lock || n._home || n.noAct || n.evOff || (G.DLG.active() && G.DLG.who === n.name) || !walks(n)) return;
      if (!P.some(o => { if (o === n || Math.hypot(o.x - n.x, (o.y - n.y) * 1.5) > 30) return false; const j = o.res && !o._stay && o.st === 'idle' ? AM.list.indexOf(o) : -1; return j < i; })) return;
      for (let k = 0; k < 14; k++) { const a = Math.random() * 6.283, r = 58 + Math.random() * 70, x = n.x + Math.cos(a) * r, y = n.y + Math.sin(a) * r * 0.5; if (!canW(x, y) || crowd(n, x, y) || !pathOk(n.x, n.y, x, y)) continue; n.st = 'walk'; n.tx = x; n.ty = y; n._lw = 1; n._lx = x; n._nud = 1; return; } }); }
  /* ---------- 每格更新 ---------- */
  AM.step = function () {
    if (G.mode !== 'play') return; try { mind(); } catch (x) { console.warn('npc mind', x); } if (!AM.list.length) { if (AM.bubs.length) { for (const b of AM.bubs) b.t++; AM.bubs = AM.bubs.filter(b => b.t < b.life); } return; }   /* 沒有居民的地圖，泡泡也要計時（原本停在第 0 格，永遠看不見） */
    if (!G.NPC.includes(AM.list[0])) G.NPC.push(...AM.list.filter(n => !G.NPC.includes(n)));   // 劇情重設 G.NPC 時補回
    const H = G.H, dt = 16.7; if (G.t % 30 === 0) aside();
    for (const n of AM.list) { if (n._fz >= 0) n.ms = n._fz; else n.ms += dt;   /* r3.846.0：_fz＝戲裡停在這一格 */ if (n.alpha < 1) { const s9 = n._fa === n.alpha; n.alpha = Math.min(1, n.alpha + 0.04); if (s9) n._fa = n.alpha; } if (n.gcd > 0) n.gcd--;
      if (!(n.x > -900)) { n._lw = 0; continue; }   /* 先收到畫面外的人（同一個人別處也有）不走，免得放回來時站錯地方 */
      if (n._call) continue;   /* 被叫過來說話、說完走回去：59 帶著走 */
      const dh = Math.hypot(H.x - n.x, (H.y - n.y) * 1.5);
      if (n.follow) { const [tx, ty] = G.STAND.TAIL(n), dx = tx - n.x, dy = ty - n.y, d = Math.hypot(dx, dy);   // 護送：跟在主角身後；和夥伴、同行的人一起分配位子（69_stand）
        if (d > 260) { n.x = tx; n.y = ty; } else if (AM.gait(n, d, 6, 26 * G.STAND.lag(n))) { const sp = Math.min(d, n.spd * 2.6 * (d > 60 ? Math.min(1.7, 1 + (d - 60) / 90) : 1), Math.max(0.5, d * 0.09));   /* 落後就跑快一點（原本固定速度，落後兩百多才瞬間補位）；快到了自然放慢，跟著主角的速度走 */ if (d > 0.5) G.goStep(n, tx, ty, sp, 1); AM.stride(n, 1, sp, G.HERO_H * SC.depth(n.y)); G.STAND.head(n, dx, d); } else { play(n, idleAct(n) || 'idle'); if (Math.abs(H.x - n.x) > 6) G.STAND.turn(n, H.x - n.x); } continue; }
      if (n._tail) { let L = n._tail; while (L._to) L = L._to;   /* 跟在某人身邊走（r3.885.0） */ if (!AM.list.includes(L)) n._tail = null; else if (!n.chat && !n._home && !still()) { const dx = L.x - n.x, dy = L.y + 3 - n.y, d = Math.hypot(dx, dy), on = AM.gait(n, d, 50, 66), sp = Math.min(Math.max(0, d - 46), L.spd * SC.depth(n.y) * 1.3);
          if (on && sp > 0.01) { if (!G.goStep(n, L.x, L.y + 3, sp)) { n.x += dx / d * sp; n.y += dy / d * sp; } AM.stride(n, 1, sp, G.HERO_H * SC.depth(n.y)); if (Math.abs(dx) > 2) n.face = Math.sign(dx); } else { play(n, idleAct(n) || 'idle'); if (Math.abs(dx) > 6) n.face = Math.sign(dx); } continue; } }
      if (n.chat) { if (Math.abs(H.x - n.x) > 4) n.face = Math.sign(H.x - n.x); play(n, spkAct(n) || idleAct(n) || 'walk'); continue; }
      if (n.st === 'talk') { const o = n.mate; if (o && Math.abs(o.x - n.x) > 4) n.face = Math.sign(o.x - n.x); play(n, n.speaking && spkAct(n) || idleAct(n) || 'idle'); continue; }
      if (n.roam) fleeStep(n);
      const fix = n.hold || n.shop, lz = fix ? AM.loose(n) : 1, nr = fix ? 96 : 70; if (n._lw && (n.st !== 'walk' || n.tx !== n._lx)) n._lw = 0; if (n._nud && n.st !== 'walk') n._nud = 0; if (fix && !lz && n._lw && !n._nud) { n._lw = 0; if (n.st === 'walk') { n.st = 'idle'; n.t = 90; } }   /* 有人說話、演戲：自己在逛的先停下 */
      if (!n.an && (!n.shop || lz) && !n.march && !n.run && dh < nr && n.st !== 'meet' && !(fix && n.st === 'walk' && !n._lw)) {   // 主角靠近：停下、轉頭、偶爾打招呼
        if (n.st === 'walk') { n.st = 'idle'; n.t = 90; n._lw = 0; } if (Math.abs(H.x - n.x) > 6) n.face = Math.sign(H.x - n.x);
        if (!n.shop && n.gcd <= 0 && Math.random() < 0.02) { const g = D.GREET[n.role]; if (g) bubble(n, g[Math.floor(Math.random() * g.length)], 110); n.gcd = 1200; } }
      if (n.shop && !lz) { if (n.st === 'act') { if (n.ms > A.dur(n.un.act[n.act])) { n.st = 'idle'; n.t = 300 + Math.random() * 400; } }
        else { play(n, idleAct(n) || 'idle'); if (--n.t <= 0) { const ex = extras(n); if (ex.length) { n.st = 'act'; play(n, ex[Math.floor(Math.random() * ex.length)]); } else n.t = 300; } }
        if (dh < 120 && Math.abs(H.x - n.x) > 6) n.face = Math.sign(H.x - n.x); continue; }
      if (n.st === 'idle') { play(n, idleAct(n) || 'idle');
        if ((dh < nr && !n.an) || !lz) continue;
        if (--n.t <= 0) { const ex = n.hold && !n.shop ? [] : extras(n), r = Math.random();
          if (ex.length && r < 0.3) { n.st = 'act'; play(n, ex[Math.floor(Math.random() * ex.length)]); }
          else { const t = pickTarget(n); if (t) { n.st = 'walk'; n.tx = t[0]; n.ty = t[1]; if (fix) { n._lw = 1; n._lx = t[0]; } } else n.t = 60; } } }
      else if (n.st === 'act') { const rec = n.un.act[n.act]; if (rec && n.lock === n.act) { if (!rec.loop) n.ms = Math.min(n.ms, A.dur(rec) - 1); } else if (!rec || (!rec.loop && n.ms >= A.dur(rec)) || (rec.loop && n.ms > 2600)) { n.st = 'idle'; n.t = 80 + Math.random() * 240; } }
      else if (n.st === 'walk' || n.st === 'meet') { const dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy), sp = n.spd * SC.depth(n.y) * (n._yd > G.t ? n._hs || 1 : 1) * (n.run ? 2.6 : 1);
        play(n, moveAct(n)); if (n.run) n.ms += dt * (AM.pace(sp, G.HERO_H * SC.depth(n.y)) - 1); if (Math.abs(dx) > 2) n.face = Math.sign(dx);
        if (d <= sp) { n.x = n.tx; n.y = n.ty; if (n.st === 'meet') { n.st = 'talk'; } else { n.st = 'idle'; n.t = 90 + Math.random() * 300; if (n._lw) n._lw = 0; else if (n.onArrive) n.onArrive(n); } }
        else { const nx = n.x + dx / d * sp, ny = n.y + dy / d * sp, bw = n.an ? AM.bulk(n) : 0; if (bw && Math.hypot((H.x - nx) / (bw * 0.6), (H.y - ny) / (bw * 0.24)) < 1 && (H.x - n.x) * dx + (H.y - n.y) * dy > 0) { n.st = 'idle'; n.t = 90; } /* 馬、牛前面有主角：停下來 */ else if ((SC.walkable(nx, ny) || !SC.walkable(n.x, n.y)) && (n.onArrive || !G.STAND.block(n.x, n.y, nx, ny))) { n.x = nx; n.y = ny; } else if (n.onArrive && G.goStep(n, n.tx, n.ty, sp)) { /* 有人叫他去的地方：繞路過去，不停在半路 */ } else { n.st = n.st === 'meet' ? 'talk' : 'idle'; n.t = 60; } }
        if (n.st === 'meet' && --n.mt <= 0) { n.st = 'talk'; } } }
    convStep();
    for (const b of AM.bubs) b.t++; AM.bubs = AM.bubs.filter(b => b.t < b.life);
  };
  /* ---------- 泡泡 ---------- */
  function bubble(n, text, life) { if (AM.bubs.some(b => b.n === n)) return; const cap = 2 - (G.NPCLIFE && G.NPCLIFE.bub ? 1 : 0); if (AM.bubs.length >= cap) return false; AM.bubs.push({ n, text, t: 0, life: life || 100 + text.length * 7 }); return true; }
  AM.bubble = bubble;
  /* ---------- NPC 之間的對話 ---------- */
  function convStep() {
    const c = AM.conv;
    if (c) { c.t++;
      if (c.ph === 'meet') { if (c.a.st === 'talk' && c.b.st === 'talk') { c.ph = 'say'; c.i = 0; c.t = 0; say(c); } else if (c.t > (c.a.sit || c.b.sit ? 960 : 420)) endConv(); return; }
      if (G.DLG.active()) return;
      if (c.t >= c.life) { c.who.speaking = false; c.i++; if (c.i >= c.lines.length) return endConv(); say(c); }
      return; }
    if (--AM.chatT > 0 || still()) return; AM.chatT = 420 + Math.random() * 420;
    const T9 = G.TEXT, pools = (D.CONV[AM.sid] || []).concat(/^[EO]0\d$/.test(AM.sid) ? [] : D.CONV._).filter(v => AM.inP(v.p[0], v.p[1]) && (!v.c || !T9 || T9.ok(v.c))), N9 = T9 && T9.L ? T9.L.c.filter(r => T9.fit(r, 1)).map(r => ({ r: r[0], l: r[7], s: T9.spec(r, 1) })) : [], N2 = N9.filter(v => v.s === 2), N1 = N9.filter(v => v.s < 2), cid = v => v.l[0][1];
    /* r3.885.0：夥伴在場：跟城裡人搭話（c 裡指名的）、兩位夥伴互聊（y 裡只有他們兩個說話的），不說居民的家常 */
    const PT = AM.list.filter(n => n.pt), LP = PT.length && T9 && T9.L ? N9.filter(v => v.r.some(r => r[0] === '@' && PT.some(n => isR(n, r)))).concat(PT.length > 1 ? T9.L.y.filter(r => { const S = new Set(r[6].map(a => a[0])); return S.size === 2 && [...S].every(w => PT.some(n => n.pt === w)) && T9.fit(r, 0); }).map(r => { const a = r[6][0][0], nmOf = w => '@' + G.ID.ofN(PT.find(n => n.pt === w)), b = r[6].find(q => q[0] !== a)[0]; return { r: [nmOf(a), nmOf(b)], l: r[6].map(([w, t]) => [w === a ? 0 : 1, t]), s: 2 }; }) : []) : [];
    const free = AM.list.filter(n => !n.an && !n.shop && !n._qsKeep && !n.run && !n.march && !n._call && !(n.roam && foeD(n.x, n.y) < 320) && !busy(n) && n.st !== 'ev' && Math.hypot(G.H.x - n.x, G.H.y - n.y) > 90);
    if (free.length < 2 || !(pools.length || N9.length)) return;
    const F9 = [N2, N1, pools].map(A => A.filter(v => !old9(cid(v)))); if (!F9.some(A => A.length)) return;   /* 都說過了就先不聊，不重複同一段 */
    const LQ = LP.filter(v => !old9(cid(v)));
    for (let k = 0; k < 14; k++) { const q9 = Math.random(), src = LQ.length && k < 8 && Math.random() < 0.6 ? LQ : [q9 < 0.4 ? 0 : q9 < 0.8 ? 1 : 2, 0, 1, 2].map(i => F9[i]).find(A => A.length), v = src[Math.floor(Math.random() * src.length)], r = v.r || [null, null];
      const A1 = free.filter(n => isR(n, r[0]) && (r[0] || !n.pt)); if (!A1.length) continue; const a = A1[Math.floor(Math.random() * A1.length)];
      const B1 = free.filter(n => n !== a && isR(n, r[1]) && (r[1] || !n.pt) && Math.hypot(n.x - a.x, n.y - a.y) < (n.sit || a.sit ? 560 : 340)); if (!B1.length) continue; const b = B1[Math.floor(Math.random() * B1.length)];
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, sx = a.x < b.x ? -1 : 1;
      const nx9 = (s, o) => { const q = AM.at(s); return [q[0] + (o.x < q[0] ? -30 : 30), q[1]]; }, ta = a.sit ? [a.x, a.y] : b.sit ? nx9(b, a) : [mx + sx * 26, my], tb = b.sit ? [b.x, b.y] : a.sit ? nx9(a, b) : [mx - sx * 26, my]; if ((!a.sit && !canW(ta[0], ta[1])) || (!b.sit && !canW(tb[0], tb[1]))) continue;   /* 坐著的人不動，另一個走到他前面 */ if (offB((a.x + ta[0]) / 2, (a.y + ta[1]) / 2) || offB((b.x + tb[0]) / 2, (b.y + tb[1]) / 2)) continue;
      for (const [n, t, m] of [[a, ta, b], [b, tb, a]]) { n.st = 'meet'; n.tx = t[0]; n.ty = t[1]; n.mate = m; n.mt = a.sit || b.sit ? 900 : 360; }
      SAID.set(cid(v), G.t); AM.conv = { a, b, lines: v.l, ph: 'meet', t: 0, i: 0 }; return; }
  }
  function say(c) { const [k, text] = c.lines[c.i], n = k ? c.b : c.a; c.who = n; n.speaking = true; c.t = 0; c.life = 100 + text.length * 8; AM.bubs = AM.bubs.filter(b => b.n !== c.a && b.n !== c.b); AM.bubs.push({ n, text, t: 0, life: c.life }); }
  function endConv() { const c = AM.conv; if (!c) return; for (const n of [c.a, c.b]) { n.speaking = false; n.mate = null; if (n.st === 'talk' || n.st === 'meet') { n.st = 'idle'; n.t = 60 + Math.random() * 120; } } AM.conv = null; }
  /* ---------- 點擊對話 ---------- */
  function talkLines(n) {
    if (G.NPCOVR) { try { const ov = G.NPCOVR(n, AM.sid); if (ov) { const T = G.TEXT, t = Math.random() < 0.5 && T && T.L && T.L.r.some(r => r[0][0] === '@' && isR(n, r[0])) ? talkR(n) : null; return t ? cut9(n, t) : ov; } } catch (x) {} }   /* r3.302.0：依劇情階段換的個人台詞（兩岸城復興） */
    const t = AM.roleLine(n); if (!t) return [{ ...G.ID.sp(n), text: '……（點點頭）' }];   // 輪流出，不連續重複（r3.793.0：改用 AM.roleLine）
    return cut9(n, t);
  }
  /* r3.166.0：店家對話統一——先聊一句（台詞或招呼），選項＝店的功能／其他（委託）／再聊聊／離開；再聊聊後回到同一組選項 */
  const ACT = { med: '買藥', tea: '點些吃的', smith: '請他打理裝備', goods: '買點雜貨', curio: '看看珍品', warp: '出陣・合戰', yg: '交換妖玉', peddler: '看看貨', nsuna: '看看夜攤的貨', nfish: '買烤魚', nyokai: '拿素材來換', west: '看看貨' };
  function shopChat(n) { const ty = n.shop && G.SHOP ? G.SHOP.type(n.shop) : '', hi = D.SHOPHI[ty], L = talkLines(n);
    if (hi && (/^n(suna|fish|yokai)$/.test(ty) || L.length === 1 && /點點頭/.test(L[0].text) || Math.random() < 0.35)) return [{ ...G.ID.sp(n), text: hi[Math.floor(Math.random() * hi.length)] }]; return L; }
  G.SHOPTALK = function (n, o) { o = o || {}; const later = f => [{ do: () => G.STORY.later(2, f) }], ty = n.shop && G.SHOP ? G.SHOP.type(n.shop) : '', chat = o.chat || (() => shopChat(n));
    const acts = o.acts || (ty ? [{ label: ACT[ty] || '看看商品', run: () => ty === 'warp' && G.WARP ? G.WARP.open(n) : G.SHOP.open(n.shop, n) }].concat(ty === 'tea' && !NT.on() && NT.ok() ? [{ label: '坐到天黑', run: () => NT.go(1) }] : []) : []);
    const menu = () => ({ choice: acts.map(a => ({ label: a.label, then: later(a.run) })).concat(o.extra || [], [{ label: '再聊聊', then: later(() => G.DLG.start(chat().concat([menu()]), o.done)) }, { label: '離開', then: [] }]) });
    G.DLG.start((o.open || chat()).concat([menu()]), o.done); };
  G.SHOPTALK.ACT = ACT;
  AM.endConv = n => { const c = AM.conv; if (c && (!n || c.a === n || c.b === n)) endConv(); };   /* 劇情要用到正在聊天的人：先讓他們聊完（不帶 n＝不管是誰） */
  AM.talk = n => interact(n); AM.talkR = talkR;
  AM.chat = n => { G.DLG.start(talkLines(n)); };
  function interact(n) {
    if (n.onTalk) return n.onTalk(n);
    if (n.an) { const s = D.ANIMAL[n.u] || ['……']; AM.bubs = AM.bubs.filter(b => b.n !== n); bubble(n, s[Math.floor(Math.random() * s.length)], 90);
      const ex = extras(n); if (ex.length && !FLY[n.u]) { n.st = 'act'; play(n, ex[Math.floor(Math.random() * ex.length)]); } return; }
    if (AM.conv && (AM.conv.a === n || AM.conv.b === n)) endConv();
    n.chat = true; n.st = 'idle'; AM.bubs = AM.bubs.filter(b => b.n !== n);
    const done = () => { n.chat = false; n.st = 'idle'; n.t = 120; };
    if (n.shop && G.SHOP) { G.SHOPTALK(n, { done }); return; }   // r3.166.0：先閒聊，店的功能放在對話選項裡
    G.DLG.start(talkLines(n), done);
  }
  /* 主角附近可互動的路人：接在劇情互動點之後（劇情優先） */
  const st0 = G.STORY.step.bind(G.STORY);
  G.STORY.step = function () { st0(); if (G.UI.near || !AM.list.length) return; let best = 44 * G.SC.depth(G.H.y), pick = null;   /* r3.277.1：對話範圍縮小、跟著景深（城裡人變小，範圍也變小） */
    for (const n of AM.list) { if (n.alpha < 0.5 || n.shade || n.noAct) continue; const q9 = AM.at(n), d = Math.hypot(G.H.x - q9[0], (G.H.y - q9[1]) * 1.6) - (n.an ? AM.bulk(n) * 0.35 : 0);   /* 馬、牛身體寬：從身體的邊算 */ if (d < best) { best = d; pick = n; } }
    if (pick) G.UI.near = { label: pick.shop && G.SHOP ? pick.name + '（' + D.SHOPN[G.SHOP.type(pick.shop)] + '）' : pick.name, kind: pick.an ? 'look' : 'talk', run: () => interact(pick), amb: pick }; };
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); if (!G.MENU.open) AM.step(); };
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { en0(id); AM.enter(id); };
  /* ---------- 繪製 ---------- */
  const drawNpc0 = G.drawNpc;
  G.drawNpc = function (n) { if (!n.amb) return drawNpc0(n);
    if (n.u && A.U[n.u] !== n.un) { const u2 = A.U[n.u]; if (u2 && u2.ready) n.un = u2; else { if (!n._rl) { n._rl = 1; A.load(n.u).then(u => { n._rl = 0; if (u) n.un = u; }, () => { n._rl = 0; }); } return; } }   /* r3.263.0：57_mem 換圖後會釋放沒畫到的路人圖（只剩名牌、人不見）：發現被釋放就重新載入 */
    if (n.alpha < 1 && !AM.list.includes(n)) n.alpha = Math.min(1, n.alpha + 0.04);   /* r3.414.0：不在路人名單裡的（任務／跟隨的人物跨圖留下）淡入不會停在半透明 */
    const fl = (n.face < 0) !== !!n.flp; const s = SC.depth(n.y), sc = (G.partyScale && G.partyScale(n.u, s)) || G.HERO_H * n.r * s / hOf(n), fr = frame(n),   /* r3.266.1：夥伴圖集當路人用（任務站位）時，大小跟出戰一樣 */ lift = n.fly ? n.fly * s + Math.sin((G.t + n.hx) * 0.05) * 6 : 0;
    if (n.shade) { const a = n.shade * (0.62 + 0.1 * Math.sin((G.t + n.hx) * 0.07)); A.drawTint(n.un, fr, n.x, n.y, sc, fl, a, '#170c22'); return; }   /* r3.793.0：劇情黑影＝真人剪影（不畫影子、名牌） */
    const sw = Math.max(5, (n.an ? 0.36 : 0.24) * hOf(n) * sc * (n.fly ? 0.3 : 1)); const fy = n.y - (n.sit ? Math.max(0, fr[5] - fr[3]) * sc * (fr[8] || 1) : 0);   /* 坐在高處（王座）的人：影子在他的腳下，不是在地面的錨點；219 也照這裡畫接觸陰影，不往地上拉長影 */ if (fy < n.y - 2 && G.GLR && G.GLR.cast) { const q = n._sq || (n._sq = { seat: 1 }); q.x = n.x; q.y = fy; G.GLR.cast = q; } if (G.shE) G.shE(ctx, n.x, fy, sw, sw * 0.32, null, 0.28); else { ctx.fillStyle = 'rgba(30,20,10,.28)'; ctx.beginPath(); ctx.ellipse(n.x, fy, sw, sw * 0.32, 0, 0, 6.283); ctx.fill(); }
    if (!n.un.act[n.act] && !n.an) { const b = 1 + Math.sin((G.t + n.hx) * 0.06) * 0.028, sw = Math.sin((G.t + n.hx) * 0.031) * 0.025; ctx.save(); ctx.translate(n.x, n.y - lift); ctx.rotate(sw * 0.4); ctx.scale(1 + (b - 1) * 0.4, b);   /* r3.151.0：呼吸加大＋輕微左右晃（原本 1.2% 看起來像定格） */ A.draw(n.un, fr, 0, 0, sc, fl, n.alpha); ctx.restore(); }   // r3.41.0：沒有待機圖的 NPC 輕微呼吸
    else { const c9 = n.un.act[n.act], W = n.un.act['whip_' + n.act], wi = W && c9 ? c9.f.indexOf(fr) : -1, wf = wi >= 0 && W.f[wi], d9 = f => A.draw(n.un, f, n.x, n.y - lift, sc, fl, n.alpha); if (wf && !W.front[wi]) d9(wf); d9(fr); if (c9 && c9.xf && n.alpha >= 1) { const i9 = c9.f.indexOf(fr), g9 = c9.f[(i9 + 1) % c9.f.length]; let t9 = n.ms % A.dur(c9); for (let j = 0; j < i9; j++) t9 -= c9.f[j][6]; const e9 = Math.max(0, Math.min(1, t9 / fr[6])); if (i9 >= 0 && e9 > 0.1) A.draw(n.un, g9, n.x, n.y - lift, sc, fl, e9 * e9 * (3 - 2 * e9)); } if (wf && W.front[wi]) d9(wf); }   /* 亞瑟的鞭子是另一層圖 */
    const near9 = G.UI.near && G.UI.near.amb === n, qOn = (n.shop || near9) && ((G.QST && G.QST.marks) || []).concat((G.HUB && G.HUB.marks) || []).some(m => !m.hide && !m.noTag && m.x > -999 && (m.n === n || (m.q && Math.abs(m.x - n.x) < 24 && Math.abs(m.y - n.y) < 24)));   /* r3.153.1：店家身上有任務標記時，只留任務名牌（不疊兩個）；r3.885.0：章節開場等別種標記也算 */
    if ((n.shop || near9) && !qOn) G.NTAG(n, n.shop && G.SHOP ? D.SHOPN[G.SHOP.type(n.shop)] : n.name, { z: 11, icon: n.shop ? 'ui_icon_map_shop' : 0, col: n.shop ? '#FFD678' : '#F2E6CC' });
  };
  /* 泡泡：接在 NPCLIFE.draw（世界座標、SC.end 之前）；不可再呼叫 SC.begin（會重畫背景蓋掉所有角色） */
  const ld0 = G.NPCLIFE.draw; AM.drawBubs = Z => { for (const b of AM.bubs) drawBub(b, Z); }; G.NPCLIFE.draw = function (Z) { ld0(Z); AM.drawBubs(Z); };
  function drawBub(b, Z) { const n = b.n, s = SC.depth(n.y), th = n.un ? G.HERO_H * n.r * s : G.HERO_H * s * (n.hk || 1), top = n.y - (n.fly ? n.fly * s : 0) - th - (n.shop ? 22 : 8);   /* 劇情裡請上場的角色（anim）沒有路人圖集：用它自己的身高比 */
    const a = Math.min(1, b.t / 8, (b.life - b.t) / 10);
    SC.over(n, top, () => { const mk = G.t - (n._mk || -99) < 30 && G.t >= n._mk, p = SC.toScreen(n.x, top, n.y); const ab = G.SUMI.above(n), M9 = ab === null ? null : ctx.getTransform(); G.SUMI.bub(0, ab === null ? (mk ? -26 * G.FS() : 0) : Math.min(0, ab - M9.f / (Math.abs(M9.a) || 1)), b.text, { a, top: 4 + G.SAFE.t - p.y, alt: mk ? 4 : undefined }); }, 1); }   /* 頭上有名牌：泡泡放在名牌上面 */
  /* 量頭頂（n._top）只在畫人的唯一入口（03 drawWorld 的 G.NTOP）。r3.883.0 以前是包在 drawNpc 外面，後載入的檔案（現場戲的人、外傳角色…）自己畫、不經過這裡，頭頂沒記到，名牌就用固定高度壓在臉上。
   * r3.265.0：記下每個 NPC 這一幀實際畫出的頭頂，名牌／任務記號依它往上放——弁慶、須佐之男等大型角色的名牌原本固定一個人高，會掉到腰下、腳邊 */
  let curN = null; G.NTOP = (n, fn) => { const p = curN; curN = n; if (n) n._top = undefined; try { if (fn) fn(); else G.drawNpc(n); } finally { curN = p; } };   /* fn＝不經過 drawNpc、自己畫的人（同行、協戰） */
  /* 直接畫在地圖上的人（奧丁、芙蕾雅、三女神、雅典娜…，不在居民名單裡）：畫的時候一起量頭頂，名牌綁在他身上——站哪裡、多高、遠近縮放都跟著他，不再用固定座標和固定高度去猜 */
  const adT = G.ANIM.draw; G.ANIM.draw = function (u, fr, x, y, sc) { if (curN && fr && sc) { const t = y - fr[5] * sc * (fr[8] || 1); if (curN._top === undefined || t < curN._top) curN._top = t; } return adT.apply(this, arguments); };
  /* r3.888.0　人物名牌（共用）：居民、任務人物、到訪、演出、頭目戰的盟友，不管是不是居民，名牌都從這裡畫（夥伴、同行的人不掛名牌）。
   * 只要給「是誰」：掛在他這一幀真正的頭頂，跟著他走、跟著鏡頭遠近；同一個人一次畫面只掛一塊（先掛的算）。
   * o＝{ on 靠近時變紅, col 字色, z 字級, lh 沒量到頭頂時的高度, icon 牌子裡的小圖, dy } */
  G.NTAG = (n, text, o) => { if (!n || !text || !(n.x > -900) || n._tagF === G.RN || (typeof n.alpha === 'number' && n.alpha < 0.5)) return;   /* 人還沒淡入，牌子也先不掛 */ n._tagF = G.RN; o = o || {}; const k = G.HERO_H * G.SC.depth(n.y) * (o.lh || 1), top = G.markTop(n.x, n.y, n.y - k, text, n) + (o.dy || 0), z = o.z || 12, ic = o.icon && G.drawIcon ? Math.round(16 * G.FS()) : 0;
    G.SC.over(n, top, () => { const T = G.SUMI.tag(0, 0, text, { own: n, z, on: o.on, ico: ic ? ic + 4 : 0, col: o.col || '#FFD678' }); if (ic) G.drawIcon(o.icon, T.tx - ic - 4, T.y + (T.h - ic) / 2, ic); if (o.after) o.after(T); }); };
  G.markTop = (x, y, def, nm, n0) => { if (n0 && n0._top !== undefined) { n0._mk = G.t; return n0._otop ? n0._top - 8 : n0._top - 16; }   /* 知道是誰的牌子：直接放在他頭上（小狐狸也不會浮在半空） */ let o = null, bd = 1e9; for (const n of G.NPC) if (n && n._top !== undefined && Math.abs(n.x - x) < 46 && Math.abs(n.y - y) < 46) { let d = Math.hypot(n.x - x, n.y - y); if (nm && n.name && (n.name === nm || String(nm).endsWith(n.name) || String(n.name).endsWith(nm))) d -= 1000; if (d < bd) { bd = d; o = n; } }   /* r3.293.1：只看這個點自己的人（同名優先，其次最近）；原本取附近最高的人頭，人走動時名牌會在不同人頭上跳 */
    if (o) o._mk = G.t; return o ? (o._otop ? o._top - 8 : Math.min(def, o._top - 16)) : def; };   /* r3.732.0：頭上記號離頭頂再高一點 */   /* r3.409.0：調查物件的名牌固定在物件頂端上方 */
}));
