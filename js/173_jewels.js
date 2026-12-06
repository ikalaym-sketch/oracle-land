/* ============================================================
 * 檔名    : 173_jewels.js
 * Version : r3.508.1  (2026-12-06)　台詞去掉開發者口吻（章節編號、按鍵、系統用語）
 * 舊版    : r3.508.0  (2026-12-06)　搶玉統一：一章一個家臣一種偷法；拿掉黑紙鶴；第一章風玉開場前就被偷；狀態一句講完
 * 舊版    : r3.306.2  (2026-12-01)　台詞改用人物編號（第三批）
 * 舊版    : r3.282.0  (2026-12-01)　祭壇第 12 格改成命玉（道摩交出才亮）
 * 舊版    : r3.279.0  (2026-12-01)　九尾被奪台詞同步
 * 舊版    : r3.265.0  (2026-11-30)　祭壇調查：白丸不再提早說出中間那格是小雪，只描述外觀
 * 舊版    : r3.264.0  (2026-11-29)　r3.264.0：寶珠祭壇換新圖（11 個玉槽＋小雪鈴槽），玉放進槽裡
 * 舊版    : r3.256.0  (2026-11-29)　r3.256.0：被奪改由封務眾搶玉（177）；道摩軍追回時家臣丟下玉；記下玉在誰手上
 * 舊版    : r3.241.0  (2026-11-28)　r3.241.0：結局收尾改由 175 逐顆玉說；文也那句只在真結局出現
 * 舊版    : r3.240.0  (2026-11-28)　r3.240.0：章末封印檢查插入玉的台詞（依旗標）
 * 舊版    : r3.239.0  (2026-11-29)　r3.239.0：守住／被奪／追回改用 174 的完整對話（含夥伴插話）；追回後要把玉交還給看守者（妖怪村）或小雪（神社）
 * 舊版    : r3.238.0  (2026-11-28)　r3.238.0：新增。寶珠之玉（取代原本只有一行橫幅的寶珠碎片）
 * 內容    : ・11 顆玉（風、水、狐火、雷、火、約、言、鬼、絲、潮、魂）＋第 12 格＝小雪。每章頭目倒下時結算一次並記下（之後不再變）：
 *             第 1 章固定被奪；第 2～8 章看抉擇；第 9 章看谷底多快救回小雪；第 10 章獻給海神＝獻、拒絕＝守住；第 11 章看有沒有找到上一代巫女的遺物。
 *           ・被奪的玉可追回（全遊戲最多 3 顆，從最早被奪的開始）：道摩軍世界事件打完（每章 1 次）、晴明線放走式神、第 9 章 150 秒內救回小雪。
 *             道摩軍事件沒打完就離開：道摩軍帶走一顆最近守住的玉（最多 3 次）。
 *           ・魔化：被奪（扣掉追回）≥ 4 顆。第 11 章頭目倒下時鎖定，之後不再變。
 *           ・演出：守住＝看守者交玉；被奪＝道摩的黑紙鶴俯衝叼走；追回＝白丸叼回。
 *           ・後山祭壇（obj_magatama_altar）：上方浮著 11 顆玉＋小雪的鈴位，守住的發光、被奪的貼黑符；靠近可查看每顆玉的去向。
 *           ・舊存檔：依抉擇補算；已過第 11 章的存檔沿用原本的魔化結果。
 * 存檔    : flags.jw（{章: {s, r, rec, army}}）、flags.jwRec（已追回數）、flags.jwArmy（道摩軍帶走數）、flags.jwRecCh（各章已用事件追回）、flags.jwMajin（魔化鎖定）、flags.jw9t（第 9 章救回小雪的格數）、flags.jwMig。
 * 依賴    : 53_quest、52_hub（bossOf）、102_fstory（G.SHARD 被這裡取代、呼叫 settle／army）、88_rune（G.AFX）、x2_ling（fx_magatama、shiki_crane）、x2_obj（obj_talisman_black）。
 * ============================================================ */
(function () {
  'use strict';
  const Q = G.QST, HUB = G.HUB, SC = G.SC, F = () => G.SAVE.data.flags; if (!Q || !HUB) return;
  const C = k => (Q.choice ? Q.choice(k) : null), say = (who, text) => ({ who, text }), nar = t => say('', t), TH = 4, MAXREC = 3, MAXARMY = 3, AF = () => G.AFX;
  /* ---------- 玉的資料 ---------- */
  const JW = {
    1: { n: '風玉', k: '風', col: '150,220,170', who: '鎌鼬長兄', st: '第一顆。風，最先聽話。', rc: '風……停了。人類，你守住了約定。' },
    2: { n: '水玉', k: '水', col: '110,200,235', who: '河童大將', sf: '這顆水玉，三百年沒離開過河底。……交給你們了。', st: '人類先怪妖怪，我只需要等。', rc: '河水的聲音回來了。' },
    3: { n: '狐火玉', k: '狐', col: '170,200,255', who: '九尾', sf: '狐火玉。拿去吧，守住那個巫女。', st: '你讀到了我的符，卻沒看住你的玉。', rc: '狐火玉……回來了。妾身記下這份情。' },
    4: { n: '雷玉', k: '雷', col: '185,145,255', who: '', sf: '（雷獸低吼一聲，用鼻子把發光的雷玉推到你腳邊。）', st: '人類停不下手，雷也就停不下。', rc: '（遠方的雷原，雷聲安靜了下來。）' },
    5: { n: '火玉', k: '火', col: '255,125,70', who: '溫羅', sf: '共灶的火種……原來就是這顆火玉。你們拿去。', st: '你們選了安靜。安靜很便宜。', rc: '爐火的顏色，對了。' },
    6: { n: '約玉', k: '約', col: '235,200,110', who: '須佐之男', sf: '八岐吐出來的約玉。……守好。', st: '謊言也是約。我收下了。', rc: '約玉回來了。古約少撕了一頁。' },
    7: { n: '言玉', k: '言', col: '240,232,214', who: '長壁姬', sf: '紙閣燒了，言玉才肯出來。……妾身的城，交給你們了。', st: '封起來的東西，總會有人打開。', rc: '紙閣的灰裡，有一顆會說話的玉。' },
    8: { n: '鬼玉', k: '鬼', col: '215,70,60', who: '酒吞童子', sf: '鬼玉。……別讓那個陰陽師再拿去寫符。', st: '鬼一怒，符就更好用。', rc: '哈。被搶回來了？那傢伙也有失手的時候。' },
    9: { n: '絲玉', k: '絲', col: '215,220,230', who: '八絃', sf: '蛛窟最深處的絲玉。……封印絲不會再被拉走了。', st: '這次，我只帶走玉。', rc: '絲線，又連起來了。' },
    10: { n: '潮玉', k: '潮', col: '70,120,215', who: '綿津見', sf: '你拒絕了我，卻比誰都誠實。潮玉，拿去吧。', st: '', rc: '潮水，回到了它的時辰。' },
    11: { n: '魂玉', k: '魂', col: '215,195,245', who: '伊邪那美', sf: '那個巫女留下的遺物，讓我想起來了。……魂玉，交給你們。', st: '黃泉也願意聽我的了。', rc: '迷路的魂，找到了回家的路。' },
    12: { n: '命玉', k: '命', col: '245,215,140' } };   /* r3.282.0：第 12 格改成道摩胸口那顆（三百年前被學舍叛徒偷走，道滿追回），真結局才亮 */
  /* ---------- 判定 ---------- */
  function rule(c) {
    switch (c) {
      case 1: return ['stolen', '蒼真回來之前，黑衣人就從鎌鼬巢裡偷走了'];
      case 2: return C('c2_stone') === 'east' ? ['stolen', '封印石交給了東村'] : ['safe', '封印石交給了河童'];
      case 3: return C('c3_bride') === 'follow' ? ['stolen', '將計就計，式神新娘帶走了'] : ['safe', '揭穿了假新娘'];
      case 4: return C('c4_well') === 'divert' ? ['stolen', '改道雷脈，混進工人裡的手下取走了'] : ['safe', '封了雷井'];
      case 5: return C('c5_truth') === 'silence' ? ['stolen', '讓守爐人頂罪，真兇帶走了火種'] : ['safe', '公開了真相'];
      case 6: return C('c6_confess') === 'deny' ? ['stolen', '不肯承認，八岐吐出的玉被接走了'] : ['safe', '承認了過錯'];
      case 7: return C('c7_paper') === 'seal' ? ['stolen', '封印了紙閣，紙人之後取走了'] : ['safe', '燒掉了紙閣'];
      case 8: return C('c8_feast') === 'raid' ? ['stolen', '突襲的混戰中被收走'] : ['safe', '赴宴和談'];
      case 9: { const t = F().jw9t; return t != null && t > 200 * 60 ? ['stolen', '救回小雪太慢，道摩撤退時帶走了'] : ['safe', '及時救回了小雪']; }
      case 10: return C('c10_tide') === 'offer' ? ['given', '獻給了海神'] : ['safe', '拒絕獻祭'];
      case 11: return Q.isDone('c11_s_relic') ? ['safe', '找到了上一代巫女的遺物'] : ['stolen', '沒找到上一代巫女的遺物，道摩趁亂取走'];
    } return ['safe', '']; }
  const D = () => F().jw || (F().jw = {});
  const get = c => D()[c] || null;
  const state = c => { if (c === 12) return F().domaGave ? 'safe' : null; const s = get(c); return s ? (s.rec ? 'safe' : s.s) : null; };
  function count() { const z = { safe: 0, given: 0, stolen: 0, rec: F().jwRec || 0 }; for (let c = 1; c <= 11; c++) { const s = state(c); if (s) z[s]++; }
    z.majin = F().jwMajin != null ? !!F().jwMajin : z.stolen >= TH; return z; }
  const mark = () => { G.SAVE.markDirty && G.SAVE.markDirty(); };
  /* ---------- 演出 ---------- */
  const busy = () => !!(G.DLG && G.DLG.list);
  function whenFree(fn, n) { n = n || 0; if (busy() && n < 60) return G.STORY.later(30, () => whenFree(fn, n + 1)); fn(); }
  const HK = () => G.HERO_H * SC.depth(G.H.y);
  function vSteal(c, n) { if (G.FUMU) { if (G.FUMU.steal(c, JW[c].col)) return; if ((n || 0) < 12) { G.STORY.later(10, () => vSteal(c, (n || 0) + 1)); return; } } const F2 = AF(); if (!F2) return;   /* r3.508.0：等家臣的圖載好；不再用黑紙鶴 */   /* r3.256.0：改由封務眾（177）衝進來搶，載不到圖才用紙鶴 */ const k = HK(), x0 = G.H.x, y0 = G.H.y - k * 0.9, sx = x0 + G.H.face * k * 2.2, sy = y0 - k * 2.4;
    const path = u => { const q = Math.min(1, u / 70); if (q < 0.45) { const p = q / 0.45; return [sx + (x0 - sx) * p, sy + (y0 - sy) * p * p, 0]; } const p = (q - 0.45) / 0.55; return [x0 - G.H.face * k * 2.6 * p, y0 - k * 2.6 * p * p, 0]; };
    F2.play('x2_ling', 'fx_magatama', { at: u => { const p = path(u); return u < 31 ? [x0, y0 + Math.sin(u * 0.2) * 3, 0] : [p[0], p[1] + k * 0.15, 0]; }, size: k * 0.32, tint: JW[c].col, tpf: 6, hold: 72, fade: 10, add: 1 });
  }
  function vGet(c) { const F2 = AF(); if (!F2) return; const k = HK(), x0 = G.H.x, y0 = G.H.y - k * 1.1;
    F2.play('x2_ling', 'fx_magatama', { at: u => [x0, y0 - Math.min(1, u / 30) * k * 0.4 + Math.sin(u * 0.15) * 3, 0], size: k * 0.34, tint: JW[c].col, tpf: 6, hold: 50, fade: 10, add: 1 }); }
  function banner(t, s) { G.UI.banner(t, s); }
  /* 台詞（174）：[說話者, 台詞, 條件]；條件＝夥伴代號（在隊上才說）或函式 */
  const inP = id => { const P = G.PARTY; const L = P && P.slots ? P.slots() : []; return (L || []).includes(id); };
  const TL = A => (A || []).filter(l => !l[2] || (typeof l[2] === 'function' ? l[2]() : inP(l[2]))).map(l => say(l[0], l[1]));
  const TX = (k, c) => (G.JWT && G.JWT[k] && G.JWT[k][c]) || null;
  const GUARD = { 1: ['鎌鼬三兄弟', '鎌鼬長兄', 'c1_b_patrol'], 2: ['河童大將', '河童大將', 'c2_b_mud'], 3: ['九尾', '九尾', 'c3_b_gift'], 4: ['雷獸', '雷獸', 'c4_b_guard'], 6: ['須佐之男', '須佐之男', 'c6_b_sword'], 7: ['長壁姬', '長壁姬', 'c7_b_pages'], 8: ['酒吞童子', '酒吞童子', 'c8_b_sake'], 10: ['綿津見', '綿津見', 'c10_b_fest'] };
  const inVil = c => { const g = GUARD[c]; return !!(g && F()['yv_' + g[2]] && TX('ret', c)); };   /* 看守者已搬進妖怪村 */
  const retTo = c => inVil(c) ? GUARD[c][0] + '（妖怪村）' : '小雪（神社）';
  function showSettle(c) { const j = JW[c], s = get(c); if (!s) return; const z = count(); if (c === 1) return;   /* r3.508.0：風玉在故事開始前就被偷了，打完頭目不再演一次 */
    if (s.s === 'given') { banner('潮玉', '獻給了海神'); return; }
    if (s.s === 'safe') { vGet(c); const L = TL(TX('safe', c)); if (!L.length) L.push(j.who ? say(j.who, j.sf) : nar(j.sf)); G.STORY.later(40, () => G.DLG.start(L, () => banner('守住了：' + j.n, '小雪會把它收進護符'))); return; }   /* 對話時畫面會停，先播完動畫再開對話 */
    const quiet = c === 1 || c === 9; if (!quiet) vSteal(c);   /* 第 1 章早就被偷、第 9 章道摩在谷底已帶走：不播紙鶴 */
    const L = quiet ? [] : G.FUMU ? G.FUMU.stealLines(c, j.n) : [nar('（天上俯衝下一隻黑色的紙鶴，叼起發光的' + j.n + '，化成一陣黑煙。）')]; L.push(...TL(TX('stolen', c)));
    if (z.stolen === TH - 1) L.push(say('xue', '（神社的方向，傳來小雪微弱的聲音）蒼真……道摩身上的玉越來越多了。我有點害怕。'));
    G.STORY.later(quiet ? 10 : 80, () => G.DLG.start(L, () => banner('被奪走了：' + j.n, '被奪 ' + z.stolen + '／' + TH + (z.stolen >= TH ? '　道摩開始被寶珠吞噬了' : '')))); }
  function settle(c, show) { if (c < 1 || c > 11 || get(c)) return; const r = rule(c); D()[c] = { s: r[0], r: r[1] }; if (r[0] === 'stolen' && G.FUMU) { D()[c].who = G.FUMU.BY[c]; try { G.FUMU.pre && G.FUMU.pre(); } catch (e) {} } mark();
    if (c === 11) { F().jwMajin = count().stolen >= TH ? 1 : 0; mark(); }   /* 魔化在第 11 章結算後鎖定 */
    if (show) G.STORY.later(240, () => whenFree(() => showSettle(c))); }
  function recover(src, quiet) { if ((F().jwRec || 0) >= MAXREC) return 0; let c = 0; for (let i = 1; i <= 11; i++) { const s = get(i); if (s && s.s === 'stolen' && !s.rec) { c = i; break; } } if (!c) return 0;
    get(c).rec = src || 1; F().jwRec = (F().jwRec || 0) + 1; mark(); if (quiet) return c; const j = JW[c];
    G.STORY.later(30, () => whenFree(() => { vGet(c); let L = TL(TX('rec', c)); if (src === 'army' && G.FUMU) L = G.FUMU.recLines(c, j.n, L); if (!L.length) L.push(nar('（道摩的式神燒成了灰。灰裡滾出一顆發光的玉——' + j.n + '。）')); L.push(nar('（把' + j.n + '交還給' + retTo(c) + '。）'));
      G.STORY.later(40, () => G.DLG.start(L, () => banner('追回了：' + j.n, '把它交還給' + retTo(c)))); })); return c; }
  function army(quiet) { if ((F().jwArmy || 0) >= MAXARMY) return 0; let c = 0; for (let i = 11; i >= 1; i--) { const s = get(i); if (s && s.s === 'safe' && !s.rec) { c = i; break; } } if (!c) return 0;
    const wk = G.FUMU ? ((G.EV && G.EV.cur && G.EV.cur.fk) || G.FUMU.armyKey()) : null; D()[c] = { s: 'stolen', r: wk ? G.FUMU.R[wk].n + '帶著道摩軍搶走了' : '道摩軍帶走了', army: 1, who: wk || undefined }; F().jwArmy = (F().jwArmy || 0) + 1; mark(); if (!quiet) G.STORY.later(60, () => G.UI.toast((wk ? G.FUMU.R[wk].n : '道摩軍') + '帶走了' + JW[c].n + '（被奪 ' + count().stolen + '／' + TH + '）')); return c; }
  /* 道摩軍事件打完：每章追回 1 次 */
  const chNow = () => { let c = 1; for (let i = 12; i >= 1; i--) if (HUB.open && HUB.open(i)) { c = i; break; } return c; };
  function armyWin() { const R = F().jwRecCh || (F().jwRecCh = {}), c = chNow(); if (R[c]) return 0; const r = recover('army'); if (r) { R[c] = 1; mark(); } return r; }
  /* ---------- 第 9 章：谷底多快救回小雪 ---------- */
  let t9 = null;
  (function hook9() { const q = Q.by && Q.by.c9_m3; if (!q || !G.STORY || !G.STORY.onEnter) return setTimeout(hook9, 120); if (q._jw) return; q._jw = 1;
    const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); if (id === 'Q_mountain_valley' && !Q.isDone('c9_m3') && t9 == null) t9 = G.t; return r; };
    const d0 = q.done; q.done = function () { const r = d0 && d0.apply(this, arguments); if (t9 != null && F().jw9t == null) { F().jw9t = G.t - t9; mark(); if (F().jw9t <= 150 * 60) recover('ch9'); } t9 = null; return r; }; })();
  /* ---------- 舊存檔補算 ---------- */
  function migrate() { const f = F(); if (f.jwMig) return; f.jwMig = 1; let oldStolen = 0;
    const OLD = { 2: 'c2_stone|east', 3: 'c3_bride|follow', 4: 'c4_well|divert', 5: 'c5_truth|silence', 6: 'c6_confess|deny', 8: 'c8_feast|raid', 10: 'c10_tide|refuse' };
    for (let c = 1; c <= 11; c++) { const b = HUB.bossOf ? HUB.bossOf(c) : null; if (!b || !f['boss_' + b]) continue; const o = OLD[c]; if (o) { const [k, v] = o.split('|'); if (C(k) === v) oldStolen++; } settle(c, false); }
    const dl = f.domaLost || 0; if (dl > 0) for (let i = 0; i < Math.min(3, dl); i++) army(true); else if (dl < 0) recover('qingming', true); oldStolen += Math.max(0, Math.min(3, dl));
    const b11 = HUB.bossOf ? HUB.bossOf(11) : null; if (b11 && f['boss_' + b11]) f.jwMajin = f.majinSeen || oldStolen >= TH ? 1 : 0;   /* 已過第 11 章：沿用原本的魔化結果 */
    f.domaLost = 0; mark(); }
  (function boot() { if (!G.SAVE || !G.SAVE.data || !G.SAVE.data.flags) return setTimeout(boot, 200); try { migrate(); } catch (e) { console.warn('jw migrate', e); } })();
  const ld0 = G.SAVE.load; if (ld0) G.SAVE.load = function () { const r = ld0.apply(this, arguments); try { migrate(); } catch (e) { console.warn('jw migrate', e); } return r; };
  /* ---------- 歸還：追回的玉交還給看守者（妖怪村）；看守者不在村裡或沒有看守者＝交給神社的小雪 ---------- */
  const pending = () => { const L = []; for (let c = 1; c <= 11; c++) { const s = get(c); if (s && s.rec && (!s.ret || (s.ret === 2 && inVil(c)))) L.push(c); } return L; };   /* 先交給小雪保管的，看守者搬進村後還能親手交還 */
  function giveBack(c, toXue) { const s = get(c), j = JW[c]; if (!s) return; const L = TL(TX(toXue ? 'retX' : 'ret', c)); if (!L.length) L.push(nar('（' + j.n + '交還了。）'));
    G.DLG.start(L, () => { s.ret = toXue ? 2 : 1; mark(); if (!toXue && G.YAFF && GUARD[c]) { const n = GUARD[c][1]; try { G.YAFF.addAff(n, 5); } catch (e) {} } banner('交還了：' + j.n, toXue ? '小雪替看守者收著' : GUARD[c][0] + '的好感提升了'); }); }
  function nearReturn() { const P = pending(); if (!P.length) return; const H = G.H, nr = G.UI.near, free = nm => !nr || nr.amb || nr.label === nm || nr.name === nm;   /* 看守者／小雪本人的一般對話讓位給交還 */
    if (SC.id === 'T_yokai') { for (const c of P) { if (!inVil(c)) continue; const nm = GUARD[c][1], n = G.NPC.find(o => o.name === nm); if (n && free(nm) && Math.hypot(H.x - n.x, (H.y - n.y) * 1.6) < 90) { G.UI.near = { label: '交還' + JW[c].n, kind: 'talk', run: () => giveBack(c, false) }; return; } } }
    if (SC.id === 'hub_shrine') { const d = SC.def, p = d && d.nodes && d.nodes.xue_stand, x = G.NPC.find(o => o.name === '小雪'), q = x ? [x.x, x.y] : p; if (!q) return;
      const c = P.find(c2 => !inVil(c2) && !get(c2).ret); if (c && free('小雪') && Math.hypot(H.x - q[0], (H.y - q[1]) * 1.6) < 90) G.UI.near = { label: '把' + JW[c].n + '交給小雪', kind: 'talk', run: () => giveBack(c, true) }; } }
  /* ---------- 後山祭壇 ---------- */
  let ALT = null;
  function placeAltar() { ALT = null; if (SC.id !== 'hub_mountain') return; const d = SC.def, p = d && d.nodes && d.nodes.stone_stand; if (!p) return;
    let x = p[0] + 170, y = p[1] + 40; const s = SC.snap && SC.snap(x, y, 'open', 160); if (s) { x = s[0]; y = s[1]; } if (G.HILL) { x = G.HILL.ALTAR[0]; y = G.HILL.ALTAR[1]; }   /* r3.264.0：新祭壇（11 槽＋鈴槽）由 182_hill 畫 */
    ALT = { objd: G.HILL ? 'hill:altar' : 'img:obj_magatama_altar', _hill: G.HILL ? 'altar' : undefined, x, y, name: '', t: 0, _jw: 1 };   /* 不帶 _dec：137_props 重擺裝飾時會清掉 _dec，祭壇曾因此偶爾消失 */ G.NPC.push(ALT); const F2 = AF(); F2 && F2.pre && F2.pre(['x2_ling', 'x2_obj']); }
  (function hookEnter() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hookEnter, 60); const en0 = G.STORY.onEnter.bind(G.STORY);
    G.STORY.onEnter = function (id) { ALT = null; const r = en0.apply(this, arguments); G.STORY.later(20, () => { if (SC.id === id) { G.NPC = G.NPC.filter(n => !n._jw); placeAltar(); } }); return r; }; })();
  function drawAltar() { if (!ALT || SC.id !== 'hub_mountain' || !G.NPC.includes(ALT)) return; const F2 = AF(); if (!F2) return; const k = G.HERO_H * SC.depth(ALT.y), cx = ALT.x, cy = ALT.y - k * 1.3, R = k * 1.0, a0 = Math.min(1, ALT.t / 15);
    const SL = G.HILL && G.HILL.slots(ALT), gk = SL ? 0.5 : 1;   /* r3.264.0：玉放進祭壇的槽裡 */
    for (let c = 1; c <= 11; c++) { const an = Math.PI * (1.08 + 0.84 * (c - 1) / 10), x = SL ? SL[c - 1][0] : cx + Math.cos(an) * R, y = SL ? SL[c - 1][1] + Math.sin(G.t * 0.05 + c) * 1 : cy - Math.sin(an) * -R * 0.45 + Math.sin(G.t * 0.05 + c) * 2.5, s = state(c);
      if (s === 'stolen') F2.fr('x2_obj', 'obj_talisman_black', 0, x, y, { size: k * 0.3 * gk, by: 'w', ang: -Math.PI / 2 + Math.sin(G.t * 0.03 + c) * 0.12, a: 0.95 * a0 });
      else F2.fr('x2_ling', 'fx_magatama', 0, x, y, { size: k * 0.25 * gk, tint: s === 'given' ? '90,130,220' : s ? JW[c].col : '120,115,110', a: (s === 'safe' ? 1 : s === 'given' ? 0.6 : 0.25) * a0, add: s === 'safe' ? 1 : 0 }); }
    const sx = state(12); F2.fr('x2_ling', 'fx_magatama', 0, SL ? SL[11][0] : cx, (SL ? SL[11][1] : cy - R * 0.78) + Math.sin(G.t * 0.04) * 2, { size: k * 0.32 * gk, tint: JW[12].col, a: (sx ? 1 : 0.3) * a0, add: sx ? 1 : 0 }); }
  function talkAltar() { const z = count(), L = [nar('（祭壇上方浮著發光的玉。守住 ' + z.safe + ' 顆、獻出 ' + z.given + ' 顆、被奪 ' + z.stolen + ' 顆。）')];
    for (let c = 1; c <= 11; c++) { const s0 = get(c); if (!s0) continue; const s = c === 1 ? Object.assign({}, s0, { r: rule(1)[1] }) : s0; L.push(nar(JW[c].n + '：' + (s.rec ? (s.r ? s.r + ' → ' : '被奪走 → ') + (s.ret ? '已追回，交還了' : '已追回，還沒交還給' + retTo(c)) : (s.s === 'safe' ? '守住' : s.s === 'given' ? '獻出' : '被奪走') + (s.r ? '（' + s.r + '）' : ''))));   /* r3.508.0：一句講完，不再兩個括號 */ }
    L.push(say('shiro', z.majin ? '道摩身上的玉太多了……他已經不全是道滿了。' : z.stolen >= TH - 1 ? '再被拿走一顆，道摩就會被寶珠吞掉。' : '中間那一格……比其他的淺，邊上被磨得發亮。一直都是空的。')); G.DLG.start(L); }
  const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); try { drawAltar(); } catch (x) { console.warn('jw altar', x); } return r; };
  (function hookStep() { if (!G.STORY || !G.STORY.step) return setTimeout(hookStep, 60); const st0 = G.STORY.step.bind(G.STORY);
    G.STORY.step = function () { st0(); try { nearReturn(); } catch (e) { console.warn('jw ret', e); } if (!ALT || SC.id !== 'hub_mountain' || (G.UI.near && !G.UI.near.amb)) return; const H = G.H; if (Math.hypot(H.x - ALT.x, (H.y - ALT.y) * 1.6) < 80) G.UI.near = { label: '寶珠祭壇', kind: 'look', run: talkAltar }; }; })();
  /* ---------- 後日談：玉回到各地 ---------- */
  (function hookEnd() { const ed = Q.by && Q.by.c12_end; if (!ed || !ed._final) return setTimeout(hookEnd, 300); if (ed._jw) return; ed._jw = 1; const st = ed.steps[0], l0 = st.lines;
    st.lines = function () { const L = (typeof l0 === 'function' ? l0.apply(this, arguments) : l0 || []).slice();   /* r3.241.0：各地的收尾改由 175 依玉逐一說；這裡只留真結局的文也 */
      if (C('c12_final') === 'share' && F().ending === 'true') L.push(say('fumiya', '《神諭之地記》的第一頁，我寫上了兩個名字：雪，還有小雪。……這一次，誰都不會被忘記。'));
      return L; }; })();
  /* ---------- 第 12 章由來段：對話擴寫（a/text）換掉台詞後，接回最前面 ---------- */
  (function hookOrigin(n) { n = n || 0; const q = Q.by && Q.by.c12_m4, T = G.TEXT; if (!q || !G.ORIGIN12 || !T || !(T.loaded || []).includes(12)) { if (n < 400) setTimeout(() => hookOrigin(n + 1), 150); else if (q && G.ORIGIN12) hookOrigin2(q); return; } hookOrigin2(q); })();
  function hookOrigin2(q) { const st = q.steps[0]; if (st._jw) return; st._jw = 1; const l0 = st.lines;
    st.lines = function () { const L = typeof l0 === 'function' ? l0.apply(this, arguments) : (l0 || []); return L.some(l => l && l.text && l.text.indexOf('立約殿的門前') >= 0) ? L : G.ORIGIN12().concat(L); }; }
  /* ---------- 章末封印檢查：依玉的去向插入台詞（a/text 的 xue_end 用 flag 條件判斷，這裡同步旗標） ---------- */
  function syncFlags() { const f = F(); for (let c = 1; c <= 11; c++) { const s = state(c); f['jw' + c + 'h'] = s === 'safe' ? 1 : 0; f['jw' + c + 'l'] = s === 'stolen' ? 1 : 0; } const z = count(); f.jwMany = z.stolen >= TH - 1 ? 1 : 0; f.jwMaj = z.majin ? 1 : 0; }
  (function hookSeal(n) { n = n || 0; const T = G.TEXT, W = G.JWT && G.JWT.seal; if (!T || !W || !T.slots) { if (n < 400) setTimeout(() => hookSeal(n + 1), 150); return; }
    let left = 0; for (const c in W) { const k = 'xue_end:ch' + String(c).padStart(2, '0'), sl = T.slots[k]; if (!sl) { left++; continue; } if (sl._jw) continue; sl._jw = 1;
      const add = []; for (const [w, t] of W[c].h || []) add.push({ who: w, text: t, cond: { flag: 'jw' + c + 'h' } }); for (const [w, t] of W[c].l || []) add.push({ who: w, text: t, cond: { flag: 'jw' + c + 'l' } });
      add.push({ who: 'shiro', text: '……祭壇上空的位置，越來越多了。', cond: { flag: 'jwMany', noflag: 'jwMaj' } }, { who: 'xue', text: '道摩身上……現在有好多顆玉。他還記得自己是誰嗎？', cond: { flag: 'jwMaj' } });
      sl.lines.splice(Math.min(4, sl.lines.length), 0, ...add); }
    if (left && n < 400) setTimeout(() => hookSeal(n + 1), 300); })();
  setInterval(() => { try { if (G.SAVE && G.SAVE.data && G.SAVE.data.flags) syncFlags(); } catch (e) {} }, 1000);   /* 旗標每秒同步一次（只寫 24 個布林，不存檔） */
  /* ---------- 對外 ---------- */
  const show = () => !!get(1);
  /* r3.256.0：下一顆會被追回的玉（給 177 決定道摩軍由誰帶隊）；這章已追回過或已達上限＝0 */
  function nextRec() { if ((F().jwRec || 0) >= MAXREC || (F().jwRecCh || {})[chNow()]) return 0; for (let i = 1; i <= 11; i++) { const s = get(i); if (s && s.s === 'stolen' && !s.rec) return i; } return 0; }
  G.JW = { JW, TH, get, state, count, settle, recover, army, armyWin, rule, pending, giveBack, inVil, nextRec };
  G.SHARD = { TH, count, shardOf: state, majin: () => count().majin, show, JW };
})();
