/* ============================================================
 * 檔名    : 184_carrier.js
 * Version : r3.844.0  (2026-12-25)　任務改版第一批（第 1、2、8、9 章、東村）與第二批（地圖上的妖怪、變異的人和劍豪、整條路堵住、千代丸和鈴）
 * 舊版    : r3.789.0  (2026-12-17)　全境動員補上開章條件，不再在第十一章頭目後提早出現
 * 舊版    : r3.395.0  (2026-12-01)　第一章調查點也擺物件（水車旁、供奉台、尋人告示）
 * 舊版    : r3.306.2  (2026-12-01)　台詞改用人物編號（第三批）
 * 舊版    : r3.266.0  (2026-11-30)　新增。調查點承載物（人／物指定）、暫用物件、第 12 章送行與動員順序、宴廳三證、任務名稱與台詞修正
 * 內容    : ・承載物（給 61_qwave 的 sp.carrier）：
 *             吵架的兩個人＝兩個攤販站在點上；第 12 章斷權鳥居三點＝已加入的夥伴站在點旁（不看有沒有出戰，出戰中的人不重複生）。
 *           ・暫用物件（G.OBJX）：紙人五處、宵禁三處、夜市攤位、祭典攤位先用現有物件標出位置；正式圖（MAP_PROMPT_v7）到了再換。
 *           ・第 12 章：鳥居送行移到「全境動員」之後；鳥居台詞改看「已加入」而不是「出戰中」。
 *           ・第 3 章宴廳：三件證據都查完才由小雪判定是紙式神（先點哪件都一樣）。
 *           ・第 10 章：讓小雪自己回答，跟替她拒絕一樣算小雪的好感。
 *           ・第 4 章「三個雷脈閥」改名「守住壓雷符」；頭目戰後的收尾任務不再叫「○○　討伐」，改用下一步要做的事。
 *           ・時雨不再說「副本」；第 6 章道摩的名牌從「？？？」改成「道摩」。
 * 依賴    : 53_quest（Q.by／isDone）、61_qwave（sp.carrier）、63_text（slots）、89_obj／171_art2（G.OBJX）、87_story2（戰後任務）。
 * ============================================================ */
(function () {
  'use strict';
  const F = () => G.SAVE.data.flags, say = (who, text) => ({ who, text });
  const joined = id => !!(F()['join_' + id] || (id === 'shiro' && F().shiroJoin));
  const out = id => !!(G.PARTY && G.PARTY.list && G.PARTY.list.some(p => p.id === id));
  const NM = { shiro: '白丸', kuzuha: '葛葉', hayate: '颯', shion: '汐音', ibaraki: '茨木童子' };
  const cast = ids => () => ids.filter(id => joined(id) && !out(id)).map(id => NM[id]);
  /* ---------- 暫用物件：標籤 → 物件 ---------- */
  const TMP = [[/^米埠的米袋$/, 'pr:pr_deco:rice_cargo_static'], [/^布街的(黑布|布棚下)$/, 'pr:pr_deco:goods_cloth_static'], [/^(雨廊的屋簷|倉道的門縫|渡口的船頭)$/, 'obj_talisman_black'],
    [/^鬼族的烤魚攤$/, 'pr:pr_deco:offering_table_static'], [/^橋上的燈籠$/, 'img:obj_lantern_pole_on'], [/^撈金魚$/, 'pr:pr_deco:feed_bowl_static'], [/^蘋果糖$/, 'pr:pr_deco:offering_table_static'], [/^橋上的煙火$/, 'img:obj_festival_lanterns'],
    [/^供奉台$/, 'pr:pr_deco:offering_table_static'], [/^尋人告示$/, 'pr:pr_village:sign_village_idle']];   /* r3.395.0：第一章調查點補物件 */
  (function hkObj(n) { n = n || 0; if (!G.OBJX) { if (n < 300) return setTimeout(() => hkObj(n + 1), 50); return; } const ox = G.OBJX;
    G.OBJX = l => { for (const [re, k] of TMP) if (re.test(l || '')) return k; return ox(l); }; })();
  /* ---------- 任務資料修正（等任務都註冊好） ---------- */
  (function hk(n) { n = n || 0; const Q = G.QST, by = Q && Q.by; if (!by || !by.c12_m1 || !by.c12_m3 || !by.c8_s_market || !by.c3_m2 || !by.c4_m3 || !(G.TEXT && (G.TEXT.loaded || []).includes(3))) {   /* 等第 3 章台詞套好再包（包在台詞外層） */ if (n < 400) setTimeout(() => hk(n + 1), 50); return; }
    if (by.c12_m1._cr) return; by.c12_m1._cr = 1;
    /* 第 12 章：動員 → 鳥居送行 → 鎮災社（舊存檔：已完成鳥居的人照樣接得上） */
    by.c12_m2.after = undefined; by.c12_m1.after = 'c12_m2'; by.c12_m3.after = ['c12_m1', 'c12_m2'];
    { const n1 = by.c12_m1.need; if (n1 && !by.c12_m2.need) by.c12_m2.need = n1; }   /* r3.789.0：順序對調後開章條件（進入第十二章）也要跟著搬到第一個任務，否則第十一章頭目一倒「全境動員」就冒出來、排在神社的難民／城內爭奪之前 */
    const sp12 = by.c12_m1.steps[0] && by.c12_m1.steps[0].spots; if (sp12) { [['shiro'], ['kuzuha', 'hayate'], ['shion', 'ibaraki']].forEach((ids, i) => { if (sp12[i]) sp12[i].carrier = { who: null, cast: cast(ids) }; }); }
    /* 夜市：吵架的兩個人站在點上 */
    for (const st of by.c8_s_market.steps) for (const sp of st.spots || []) if (sp.label === '吵架的兩個人') sp.carrier = { who: '人類的攤販', cast: () => ['鬼族的攤販'] };
    /* 第 3 章宴廳：三證查完才判定 */
    const g = by.c3_m2.steps.find(s => s.t === 'gather'); if (g && g.spots && g.spots.length === 3) {
      const done = () => { const s = (G.SAVE.data.qs || {}).c3_m2; return (s && s.k) || 0; };
      const END = [say('xue', '沒有影子、杯底的黑紙屑、喜帕上的墨味……三樣都對上了。是紙做的式神。'), say('soma', '有人讓紙做的東西，混成了新娘。'), say('xue', '那真的新娘，一定不在這個廳裡。')];
      const VERDICT = /式神|混成了新娘|不在這個廳裡/;
      g.spots.forEach(sp => { const base = sp.lines; sp.lines = () => { const L0 = (typeof base === 'function' ? base() : base) || [], last = done() >= g.spots.length - 1, L = L0.filter(l => !(l && l.text && VERDICT.test(l.text)));
          if (L.length < L0.length && !last) L.push(say('soma', '先記著。三樣都看過，再下結論。')); return last ? L.concat(END) : L; }; }); }
    /* 第 4 章任務名 */
    by.c4_m3.title = '守住壓雷符'; by.c4_m3.desc = '在雷鳴高原守住壓雷符，再決定封井或改道。';
    /* 頭目戰後收尾任務：不叫「討伐」 */
    for (const q of Q.L) if (q.postBoss && q.silent && /　討伐$/.test(q.title || '')) { const s0 = q.steps && q.steps[0]; q.title = (s0 && s0.text) || q.title.replace(/　討伐$/, '之後'); }
  })();
  /* ---------- 第 10 章：小雪自己回答也算好感 ---------- */
  (function hkX(n) { n = n || 0; const Q = G.QST; if (!Q || !Q.xue || !Q.choice) { if (n < 400) setTimeout(() => hkX(n + 1), 50); return; } const x0 = Q.xue;
    Q.xue = function () { return x0.apply(this, arguments) + (Q.choice('c10_xue') === 'ask' ? 2 : 0); }; })();
})();
