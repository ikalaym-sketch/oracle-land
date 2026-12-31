/* ==========================================================================
 * 神諭之地 — 173_jewels.js
 * 版本    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 十二玉；第 3、4、12 章專用演出
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           1590　173_jewels
 *           1600　174_jwtalk
 *           1610　175_ch12
 *           1670　181_ch3fox
 *           1680　182_hill
 *           1690　184_carrier
 * ========================================================================== */

/* ■ 173_jewels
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
 */
G.MOD(1590, '173_jewels', (function () {
  'use strict';
  const Q = G.QST, HUB = G.HUB, SC = G.SC, F = G.FN.flags; if (!Q || !HUB) return;
  const C = k => (Q.choice ? Q.choice(k) : null), say = G.FN.say, nar = G.FN.nar, TH = 4, MAXREC = 3, MAXARMY = 3, AF = () => G.AFX;
  /* ---------- 玉的資料 ---------- */
  const JW = G.DATA['173_jewels'].JW;   /* r3.282.0：第 12 格改成道摩胸口那顆（三百年前被學舍叛徒偷走，道滿追回），真結局才亮 */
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
  (function hook9() { const q = Q.by && Q.by.c9_m3; if (!q || !G.STORY || !G.STORY.onEnter) return G.WAIT(hook9, 120); if (q._jw) return; q._jw = 1;
    const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); if (id === 'Q_mountain_valley' && !Q.isDone('c9_m3') && t9 == null) t9 = 0; return r; };
    /* r3.709.0：只算能操作的時間（STORY.step 在對話、選單、過場、停格時都不會跑）——讀對話慢不會被算成救得慢 */
    const ss0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { ss0(); if (t9 != null && SC.id === 'Q_mountain_valley') t9++; };
    const d0 = q.done; q.done = function () { const r = d0 && d0.apply(this, arguments); if (t9 != null && F().jw9t == null) { F().jw9t = t9; mark(); if (F().jw9t <= 150 * 60) recover('ch9'); } t9 = null; return r; }; })();
  /* ---------- 舊存檔補算 ---------- */
  function migrate() { const f = F(); if (f.jwMig) return; f.jwMig = 1; let oldStolen = 0;
    const OLD = { 2: 'c2_stone|east', 3: 'c3_bride|follow', 4: 'c4_well|divert', 5: 'c5_truth|silence', 6: 'c6_confess|deny', 8: 'c8_feast|raid', 10: 'c10_tide|refuse' };
    for (let c = 1; c <= 11; c++) { const b = HUB.bossOf ? HUB.bossOf(c) : null; if (!b || !f['boss_' + b]) continue; const o = OLD[c]; if (o) { const [k, v] = o.split('|'); if (C(k) === v) oldStolen++; } settle(c, false); }
    const dl = f.domaLost || 0; if (dl > 0) for (let i = 0; i < Math.min(3, dl); i++) army(true); else if (dl < 0) recover('qingming', true); oldStolen += Math.max(0, Math.min(3, dl));
    const b11 = HUB.bossOf ? HUB.bossOf(11) : null; if (b11 && f['boss_' + b11]) f.jwMajin = f.majinSeen || oldStolen >= TH ? 1 : 0;   /* 已過第 11 章：沿用原本的魔化結果 */
    f.domaLost = 0; mark(); }
  (function boot() { if (!G.SAVE || !G.SAVE.data || !G.SAVE.data.flags) return G.WAIT(boot, 200); try { migrate(); } catch (e) { console.warn('jw migrate', e); } })();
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
  (function hookEnter() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hookEnter, 60); const en0 = G.STORY.onEnter.bind(G.STORY);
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
  (function hookStep() { if (!G.STORY || !G.STORY.step) return G.WAIT(hookStep, 60); const st0 = G.STORY.step.bind(G.STORY);
    G.STORY.step = function () { st0(); try { nearReturn(); } catch (e) { console.warn('jw ret', e); } if (!ALT || SC.id !== 'hub_mountain' || (G.UI.near && !G.UI.near.amb)) return; const H = G.H; if (Math.hypot(H.x - ALT.x, (H.y - ALT.y) * 1.6) < 80) G.UI.near = { label: '寶珠祭壇', kind: 'look', run: talkAltar }; }; })();
  /* ---------- 後日談：玉回到各地 ---------- */
  (function hookEnd() { const ed = Q.by && Q.by.c12_end; if (!ed || !ed._final) return G.WAIT(hookEnd, 300); if (ed._jw) return; ed._jw = 1; const st = ed.steps[0], l0 = st.lines;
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
      add.push(...G.LN('173_jewels.1'));
      sl.lines.splice(Math.min(4, sl.lines.length), 0, ...add); }
    if (left && n < 400) setTimeout(() => hookSeal(n + 1), 300); })();
  setInterval(() => { try { if (G.SAVE && G.SAVE.data && G.SAVE.data.flags) syncFlags(); } catch (e) {} }, 1000);   /* 旗標每秒同步一次（只寫 24 個布林，不存檔） */
  /* ---------- 對外 ---------- */
  const show = () => !!get(1);
  /* r3.256.0：下一顆會被追回的玉（給 177 決定道摩軍由誰帶隊）；這章已追回過或已達上限＝0 */
  function nextRec() { if ((F().jwRec || 0) >= MAXREC || (F().jwRecCh || {})[chNow()]) return 0; for (let i = 1; i <= 11; i++) { const s = get(i); if (s && s.s === 'stolen' && !s.rec) return i; } return 0; }
  G.JW = { JW, TH, get, state, count, settle, recover, army, armyWin, rule, pending, giveBack, inVil, nextRec };
  G.SHARD = { TH, count, shardOf: state, majin: () => count().majin, show, JW };
}));

/* ■ 174_jwtalk
 * 內容    : ・每行 [說話者, 台詞, 條件]；條件＝夥伴代號（在隊上才說）或函式。說話者空白＝旁白。
 *           ・safe 守住（頭目倒下後）、stolen 被奪、rec 追回當下、ret 歸還給看守者（妖怪村）、retX 交給小雪（看守者不在村裡、或沒有看守者）。
 *           ・第 1 章（風玉早就被偷）與第 9 章（道摩在谷底已帶走）的被奪不播紙鶴，只播台詞。
 * 依賴    : 173_jewels（使用 G.JWT）。
 */
G.MOD(1600, '174_jwtalk', (function () {
  'use strict';
  const T = G.JWT = { safe: {}, stolen: {}, rec: {}, ret: {}, retX: {} };
  const K = 'kuzuha', S = 'shion', H = 'hayate', I = 'ibaraki', Y = 'yorimitsu', M = 'takemikazuchi';
  /* ---------- 第 1 章　風玉（鎌鼬三兄弟） ---------- */
  T.stolen[1] = [['', '（眾人抱著小太下山時，空巢邊的草動了一下。一隻黑袖的手伸了進去。）'], ['shiro', '……巢裡沒有風玉的味道。我們忙著帶孩子走的時候，被人摸走了。'], ['soma', '先救孩子沒有錯。錯的是趁這時候伸手的人。'], ['soma', '黑衣人。收貨單上的紅印，也是他們的。'], ['shiro', '我記住那個味道了。下次見到，我先咬。']];
  T.rec[1] = [['', '（式神燒成的灰裡，滾出一顆淡綠的玉。玉裡的風，一圈一圈地轉。）'], ['shiro', '風玉！……是鎌鼬的風玉。'], ['soma', '三兄弟一直在等它。'], ['shiro', '你答應過牠們的。去還吧。'],
    ['shion', '風的聲音好輕……像在說「謝謝」。', S], ['hayate', '鎌鼬三兄弟？我知道牠們住哪！走走走！', H]];
  T.ret[1] = [['', '（鎌鼬三兄弟同時停下了腳步，三雙眼睛盯著你手上的玉。）'], ['鎌鼬次兄', '……風玉。是風玉！'], ['鎌鼬三弟', '哥哥，風……風在叫我們。'],
    ['kamaitachi|鎌鼬長兄', '人類。那天在巢邊，你說「我幫你們找回來」。'], ['kamaitachi|鎌鼬長兄', '我們以為，那只是人類的客氣話。'], ['soma', '我說過的。'],
    ['鎌鼬次兄', '（小心翼翼地接過風玉，捧在胸前）……好暖。'], ['鎌鼬三弟', '小太說，你是個說話算話的人。原來是真的。'],
    ['shiro', '……這次，沒有人需要翻別人的包袱了。'], ['hayate', '鎌鼬前輩！以後巡山也帶我一個！', H], ['kuzuha', '風停了。狐族的燈，今晚可以點得很高。', K],
    ['kamaitachi|鎌鼬長兄', '鎌鼬欠你一陣風。哪天需要，就喊我們。'], ['', '（三兄弟捧著風玉，朝杉影山的方向低聲說了什麼。妖怪村的風，一下子安靜了下來。）']];
  T.retX[1] = [['xue', '風玉……鎌鼬三兄弟還沒搬到妖怪村，對嗎？'], ['xue', '我先替牠們收著。等牠們來了，你親手交給牠們。'], ['shiro', '……牠們會高興的。三兄弟等了很久。']];
  /* ---------- 第 2 章　水玉（河童大將） ---------- */
  T.safe[2] = [['', '（蛟幼體背上的黑符燒成了灰，牠慢慢沉回河底。河童大將從水裡走上岸，手裡捧著一顆青色的玉，玉裡的水紋一直在轉。）'],   /* r3.767.0：守住水玉只有交給河童那條，那條打的是蛟幼體 */ ['kappa_general', '這顆水玉，三百年沒離開過河底。封印石裡藏的，就是它。'],
    ['kappa_general', '你把石頭還給了河童。……這條河，也該還你一次。'], ['soma', '我只是把東西還給該拿的人。'], ['shiro', '水的味道，變乾淨了。'],
    ['shion', '河在唱歌……我小時候常聽見，後來就沒有了。', S], ['kappa_general', '帶著它走吧。黑衣人要是敢再來，河童全族都不會放過他。'], ['', '（蒼真把水玉收進小雪給的護符袋。）']];
  T.stolen[2] = [['', '（東村的人都在閘門邊修堤，水底那一面沒人看著。河心浮起一張燒剩的黑符。）'], ['doma', '（遠方傳來聲音）人類先怪妖怪，我只需要等。'], ['kappa_general', '那顆玉！還給我！'], ['', '（河童大將撲向水面，卻只抓到一把黑符的灰。）'],
    ['kappa_general', '……東村拿走了封印石。現在，連河底的玉也沒了。'], ['soma', '修閘救田沒有錯。是我沒想到，水底那一面沒人守。'], ['shiro', '別一個人承擔。道摩等的就是這種時候。'],
    ['shion', '河的聲音……又變小了。', S]];
  T.rec[2] = [['', '（灰裡滾出一顆青色的玉，落地時濺起一圈看不見的水花。）'], ['shiro', '水玉。河童的玉。'], ['shion', '這次……一定要好好還回去。', S]];
  T.ret[2] = [['kappa_general', '水玉！……你從那個陰陽師手上搶回來的？'], ['soma', '說好要還的。……雖然那時候，我把石頭交錯了人。'],
    ['kappa_general', '交錯了，就再交對一次。人類能做到這樣，已經很了不起了。'], ['', '（河童大將把水玉放進頭頂的皿，水面一下子清得看見底。）'],
    ['shion', '……河又在唱歌了。', S], ['kappa_general', '好！下次相撲，我讓你三招！']];
  T.retX[2] = [['xue', '水玉……摸起來冰冰的，像早上的河。'], ['xue', '河童大將還沒搬來村裡。我先收著，等他來，你再交給他。']];
  /* ---------- 第 3 章　狐火玉（九尾） ---------- */
  T.safe[3] = [['', '（九尾的九條尾巴慢慢收攏。尾尖托著一顆藍白的玉，像一團不會熄的狐火。）'], ['kyubi', '狐火玉。迎親的路，靠它照了三百年。'],
    ['kyubi', '你沒被符騙過去。……拿去吧，守住那個巫女。'], ['soma', '那個巫女——小雪。她有名字。'], ['kyubi', '（愣了一下，笑了）……是。小雪。妾身記住了。'],
    ['kuzuha', '九尾大人……原來那團狐火，一直是這顆玉。', K], ['shiro', '狐狸的味道，這次沒有騙人。'], ['', '（蒼真把狐火玉收進護符袋。袋子裡透出淡淡的藍光。）']];
  T.stolen[3] = [['', '（跟蹤時經過的每座鳥居下，都多了一張小符。此刻，那些符一起亮了。）'], ['doma', '（遠方傳來聲音）你讀到了我的符，卻沒看住你的玉。'], ['kyubi', '（九條尾巴同時豎起）……那個陰陽師的家臣！'],
    ['kuzuha', '是我說要將計就計的……對不起，九尾大人。', K], ['kyubi', '……不必道歉。是妾身太相信自己的幻術。'], ['soma', '一張符紙換一顆玉……這筆帳，我記著。'],
    ['shiro', '他早就算好了。我們跟蹤他的時候，他也在看我們。']];
  T.rec[3] = [['', '（灰裡浮起一團藍白的光——狐火玉。它在你掌心上方轉了一圈，才肯落下。）'], ['shiro', '狐火玉。它認得你。'], ['kuzuha', '……要還給九尾大人。這次，讓我陪你去。', K]];
  T.ret[3] = [['kyubi', '狐火玉的光……回來了。'], ['kuzuha', '九尾大人，這次是蒼真搶回來的。我只是跟著。', K], ['kyubi', '跟著，也是一種勇氣。妳長大了。', K],
    ['soma', '那天將計就計，是我們一起決定的。'], ['kyubi', '所以搶回來，也是你們一起。……妾身記下這份情。'],
    ['', '（九尾把玉放回尾尖。一團藍白的狐火在妖怪村的上空亮起，照得每個屋簷都在發光。）'], ['kyubi', '狐族的燈，往後替你們留一盞。']];
  T.retX[3] = [['xue', '狐火玉……好漂亮。九尾大人還沒來村裡嗎？'], ['xue', '那我先放在祭壇上。狐火會自己找到回家的路。']];
  /* ---------- 第 4 章　雷玉（雷獸） ---------- */
  T.safe[4] = [['', '（雷獸伏在地上喘氣。額前的毛裡，嵌著一顆紫色的玉，劈啪作響。）'], ['', '（雷獸低吼一聲，用鼻子把雷玉推到你腳邊。）'], ['soma', '……給我的？'],
    ['hayate', '雷獸大人不會說話。可是這樣推過來，就是「託付」的意思！', H], ['shiro', '牠在發抖。玉離開身體，會痛的。'],
    ['takemikazuchi', '……雷脈的心。牠肯交出來，是因為你封了井。', M], ['soma', '我會好好收著。等雷脈穩了，就還你。'], ['', '（雷玉一進護符袋，袋子就安靜了下來。）']];
  T.stolen[4] = [['', '（改道那晚，工棚裡多了一個面生的工人。今早，他換下的工衣疊在棚邊，人不見了。）'], ['doma', '（遠方傳來聲音）人類停不下手，雷也就停不下。'], ['', '（雷獸仰頭怒吼，整片雷原的雷同時落下，卻打不到那道紅影。）'],
    ['hayate', '（追了兩步又停下）太快了……我追不上！', H], ['soma', '改道雷脈的是我們。……牠不該替我們付這個代價。'], ['shiro', '先活著。玉還有機會搶回來。'],
    ['takemikazuchi', '那個紅衣的女人，我記住了。下次，我的雷先到。', M]];
  T.rec[4] = [['', '（灰燼裡竄出一道紫色的電光，繞著你轉了三圈——雷玉。）'], ['shiro', '別摸，會麻。……好吧，用袋子裝。'], ['hayate', '雷獸大人一定會很高興！', H]];
  T.ret[4] = [['', '（雷獸一看到你手上的玉，整身的毛都豎了起來，雷光繞著牠轉了一圈。）'], ['hayate', '牠在笑！雷獸大人笑起來就是這樣！', H],
    ['', '（雷獸把雷玉含進嘴裡，滿足地打了個呵欠。遠方雷原的雷聲，安靜了下來。）'], ['soma', '……這次，我沒讓你等太久吧。'], ['shiro', '牠說：等很久了。不過算了。']];
  T.retX[4] = [['xue', '雷玉……碰一下就麻麻的。雷獸還沒搬來村裡呢。'], ['xue', '我先收著。雷獸來了，你記得叫我。']];
  /* ---------- 第 5 章　火玉（溫羅） ---------- */
  T.safe[5] = [['', '（溫羅倒下的地方，爐灰裡露出一顆朱紅的玉——共灶熄掉的火種，原來就是它。）'], ['溫羅', '共灶的火……三百年都是這顆玉在燒。我們守著它，卻連它是什麼都不知道。'],
    ['溫羅', '你讓守爐人回家了。這顆，你拿去。'], ['soma', '等共灶重新點起來，還要靠它。'], ['溫羅', '那就等你們守住了寶珠，再拿回來點。我們等得起。'],
    ['kuzuha', '狐火跟爐火……原來都是同一顆珠子碎下來的。', K], ['ibaraki|茨木童子', '溫羅大人肯把火交給人類……我第一次看到。', I], ['shiro', '熱。……可是這種熱，不討厭。']];
  T.stolen[5] = [['doma', '（遠方傳來聲音）你們選了安靜。安靜很便宜。'], ['', '（村裡的共灶重新點著了。可黑爐底下，原本壓著火的那顆玉，不見了。）'], ['溫羅', '（握緊拳頭）頂罪的是我們的人……爐底的火玉，卻被那個扛旗的大個子搶走了。'],
    ['soma', '……是我選的。'], ['shiro', '選了就扛著。可是別忘了，是誰在等這一刻。'], ['kuzuha', '爐火熄了。炭里今晚會很冷。', K], ['ibaraki|茨木童子', '……人類的安靜，總是鬼在付錢。', I]];
  T.rec[5] = [['', '（灰裡有一點紅光沒有熄——火玉。它把周圍的灰都烤成了金色。）'], ['shiro', '火玉。……溫羅不在村裡，先交給小雪吧。'], ['kuzuha', '炭里的人知道了，一定會哭的。', K]];
  T.retX[5] = [['xue', '火玉……好暖。'], ['xue', '炭里的守爐人說過，共灶的火是「借來的」。……原來，是跟寶珠借的。'],
    ['xue', '我替溫羅大人收著。等炭里的人來拿火，就交給他們。'], ['kuzuha', '小雪，手別握太緊，會燙。', K], ['ibaraki|茨木童子', '……替我跟炭里的人說，鬼族沒有偷火。', I]];
  /* ---------- 第 6 章　約玉（須佐之男） ---------- */
  T.safe[6] = [['', '（八岐的最後一顆頭沉進雲海，吐出一顆金色的玉。玉上纏著一圈繩結。）'], ['susanoo', '約玉。古約的結，就繫在這顆玉上。'],
    ['susanoo', '你承認了自己的過錯。八岐吞不下誠實的人。'], ['soma', '……說出來，比打一場還難。'], ['susanoo', '所以才叫「約」。守好。'],
    ['shiro', '……你剛剛說的話，我也聽見了。我不會說出去。'], ['kuzuha', '能在八岐面前說真話的人類，我第一次見。', K]];
  T.stolen[6] = [['', '（蒼真開口前停了一下。就在那一下，一張黑符貼上了八岐吐出的玉。）'], ['doma', '（遠方傳來聲音）謊言也是約。我收下了。'], ['susanoo', '（劍尖指向天空，又慢慢垂下）……是我教你們要誠實的。可是三百年前，我也沒做到。'],
    ['soma', '說謊的是我。'], ['shiro', '謊說完了，就去把玉搶回來。這才叫負責。'], ['hayate', '……師父說過，謊話會長腳。原來是這個意思。', H]];
  T.rec[6] = [['', '（灰裡滾出一顆金色的玉，繩結比以前綁得更緊。）'], ['shiro', '約玉。……結還在。'], ['soma', '這次，我會親手交還。']];
  T.ret[6] = [['susanoo', '約玉回來了。古約，少撕了一頁。'], ['soma', '這次，我沒有說謊。'], ['susanoo', '我知道。你看，玉的結，比以前更緊了。'],
    ['susanoo', '人會說謊，也會改。……八岐吞了三百年的過錯，就是吞不下這一種。'], ['shiro', '……他在誇你。']];
  T.retX[6] = [['xue', '約玉。繩結好緊……像是有人很用力地答應過什麼。'], ['xue', '須佐之男大人還沒來村裡。我先收著。']];
  /* ---------- 第 7 章　言玉（長壁姬） ---------- */
  T.safe[7] = [['', '（燒剩的紙閣灰燼裡，滾出一顆白紙色的玉。表面浮著淡淡的墨字，一直在變。）'], ['osakabe', '言玉。紙閣燒了，它才肯出來。……紙人說的那些話，都是借它的力量。'],
    ['osakabe', '妾身的城，交給你們了。'], ['soma', '城裡被換掉的人呢？'], ['osakabe', '紙人散了，他們就會醒。……名字，也會回來。'],
    ['shiro', '墨的味道。……還有很多很多人的名字。'], ['', '（言玉表面的墨字，慢慢拼出了一個個人名，又散開。）']];
  T.stolen[7] = [['', '（封條貼上之前，門縫裡早就滑進了一張薄薄的紙人。跟玄朔袖裡的符，是同一種紙。）'], ['doma', '（遠方傳來聲音）封起來的東西，總會有人打開。'], ['osakabe', '紙閣明明封住了……他從哪裡進去的？'],
    ['soma', '封住的只是門。他要的東西，本來就不需要走門。'], ['shiro', '紙人的味道還在城裡。他早就放了內應。'], ['kuzuha', '……被封住的書，沒有人讀，就跟被忘記一樣。', K]];
  T.rec[7] = [['', '（灰裡有一張沒燒完的紙，紙下壓著一顆白色的玉——言玉。墨字在玉面上排成了「謝謝」。）'], ['shiro', '……它會說話。'], ['soma', '還給長壁姬吧。']];
  T.ret[7] = [['osakabe', '……言玉。被搶回來了？'], ['soma', '紙閣妳封著也好。這次，連書裡的名字一起守。'], ['osakabe', '連名字一起……好。妾身會的。'],
    ['', '（言玉的墨字，在長壁姬掌心排成了一行小字：「被記得的人，不會消失。」）'], ['shiro', '她笑了。……妖怪的城主，原來也會笑。']];
  T.retX[7] = [['xue', '言玉……上面的字一直在動。'], ['xue', '長壁姬大人還沒來村裡。我先收著，順便把上面的名字抄下來。']];
  /* ---------- 第 8 章　鬼玉（酒吞童子） ---------- */
  T.safe[8] = [['', '（酒吞童子撕下胸前的符。符下面壓著一顆暗紅的玉，像一隻閉著的鬼眼。）'], ['shuten', '鬼玉。那個陰陽師的符，就是借它來綁住我們的。'],
    ['shuten', '你們來喝酒，不是來砍人。……這顆，拿去。別讓他再拿去寫符。'], ['ibaraki|茨木童子', '大人，那可是鬼族的……', I], ['shuten', '茨木。鬼的東西，就要交給講信用的人。', I],
    ['yorimitsu', '……斬過鬼的人，今天卻收下鬼的東西。真是奇怪的一天。', Y], ['shiro', '酒的味道好重。……可是這次，沒有血的味道。']];
  T.stolen[8] = [['', '（席後只剩一件丟下的僕從外衣。……剛才替大家斟酒的，原來就是她。）'], ['doma', '（遠方傳來聲音）鬼一怒，符就更好用。'], ['shuten', '（胸前的符燒了起來）……你們人類，帶著刀來赴宴？'],
    ['ibaraki|茨木童子', '我早說過人類不能信！', I], ['soma', '……突襲是我們選的。玉被拿走，也是我們的帳。'], ['shiro', '鬼族會記住今天。我們也要記住。'],
    ['yorimitsu', '三百年前，我也是這樣上山的。……原來從鬼那邊看，是這種臉。', Y]];
  T.rec[8] = [['', '（灰裡滾出一顆暗紅的玉。它在你手心睜開了一下，又閉上。）'], ['shiro', '鬼玉。……它在看你。'], ['ibaraki|茨木童子', '給我看看。……是真的。', I]];
  T.ret[8] = [['shuten', '哈。被搶回來了？那個陰陽師也有失手的時候。'], ['shuten', '（接過鬼玉，一口氣喝乾了葫蘆）……好酒。今天的酒特別好喝。'],
    ['ibaraki|茨木童子', '大人，人類把玉還回來了。……我收回那句話。', I], ['soma', '哪一句？'], ['ibaraki|茨木童子', '「人類不能信」那句。……只收回一半。', I]];
  T.retX[8] = [['xue', '鬼玉……摸起來好冰。'], ['ibaraki|茨木童子', '給我。我會親手還給酒吞大人。……就當是人類欠鬼族的，先還一點。', I], ['xue', '那就先放祭壇上。等酒吞大人來村裡，再交給他。']];
  /* ---------- 第 9 章　絲玉（土蜘蛛窟） ---------- */
  T.safe[9] = [['', '（土蜘蛛退回窟底。蛛網中央掛著一顆銀白的玉，無數絲線從它身上延伸出去。）'], ['shiro', '全國的封印絲……都是從這顆玉拉出來的。'],
    ['soma', '八絃說過，絲斷了，封印就會鬆。'], ['hayate', '我去叫八絃！她一定認得！', H], ['', '（蒼真小心地剪下絲玉。絲線一根一根垂了下來，卻沒有斷。）'],
    ['kuzuha', '……絲沒斷。像是有人在另一頭，輕輕拉著。', K]];
  T.stolen[9] = [['', '（窟底的蛛網中央空了一塊。網上黏著一張黑符：「谷底一別，玉我先收下。」）'], ['doma', '（符上傳來聲音）這次，我只帶走玉。'],
    ['soma', '……在谷底，我慢了。'], ['shiro', '跟你怎麼處置幼蛛無關，是谷底拖久了。小雪救回來了，玉下次再搶。'], ['hayate', '可惡！他根本是故意拖時間！', H]];
  T.rec[9] = [['', '（灰裡有一根銀白的絲，順著絲拉出來的，是絲玉。）'], ['shiro', '絲玉。……絲還連著。'], ['soma', '交給小雪。八絃說過，這顆要守在神社。']];
  T.retX[9] = [['xue', '絲玉。……八絃姊姊說，這顆玉連著全國的封印。'], ['xue', '我替她收著。等絲線補好了，再一起還回蛛窟。'], ['hayate', '絲還連著！你看，它在發光！', H]];
  /* ---------- 第 10 章　潮玉（綿津見） ---------- */
  T.safe[10] = [['', '（海面退去，礁石間留下一顆深藍的玉。玉裡的浪，一刻也不停。）'], ['watatsumi', '你拒絕了我，卻比誰都誠實。潮玉，拿去吧。'],
    ['watatsumi', '三百年前那位巫女，也是這樣拒絕我的。'], ['soma', '她後來呢？'], ['watatsumi', '……她把潮玉託給我，自己走進了寶珠。'],
    ['shion', '海神大人……我家人跟您的約定，也是這顆玉嗎？', S], ['watatsumi', '是。妳的家人，替我守了它很久。', S], ['shiro', '海的味道……跟小雪身上的一樣。']];
  T.rec[10] = [['', '（灰裡滲出一灘海水，海水中央是潮玉。）'], ['shiro', '潮玉。……鹹的。'], ['shion', '我們把它還給海神大人吧。', S]];
  T.ret[10] = [['watatsumi', '潮水，回到了它的時辰。'], ['shion', '海神大人，這次換我們守住它了。', S], ['watatsumi', '……那個巫女，會很高興的。']];
  T.retX[10] = [['xue', '潮玉……我聽得見裡面的浪。'], ['xue', '綿津見大人還沒來村裡。我先收著。']];
  /* ---------- 第 11 章　魂玉（伊邪那美） ---------- */
  T.safe[11] = [['', '（伊邪那美的身影越來越透明。她把一顆淡紫的玉，放在你的掌心。）'], ['izanami', '魂玉。那個巫女留下的遺物，讓我想起來了。'],
    ['izanami', '我一直以為，被忘記的人就回不來了。……可是你們記得她。'], ['soma', '雪。她叫雪。'], ['izanami', '……雪。好久沒聽人叫過這個名字了。'],
    ['xue', '（握緊簪子）我會替她記著。'], ['shiro', '……我也記著。三百年了，一直記著。']];
  T.stolen[11] = [['doma', '（黑暗裡傳來聲音）黃泉也願意聽我的了。'], ['izanami', '（伸出手，卻抓了個空）……他吞下魂玉，就再也分不清自己是誰了。'],
    ['xue', '道摩……'], ['shiro', '上一代的遺物……我們沒去找。是我沒提醒你。'], ['soma', '不是你的錯。是我們沒走到那裡。']];
  T.rec[11] = [['', '（灰裡浮起一顆淡紫的玉。靠近一點，就能聽見很多很多人在小聲說話。）'], ['shiro', '魂玉。……裡面有好多聲音。'], ['soma', '交給小雪。']];
  T.retX[11] = [['xue', '魂玉……裡面有好多人的聲音。'], ['xue', '伊邪那美大人說過，被記住的人就不會消失。……我想把這些聲音也記住。'],
    ['shiro', '……雪的聲音，也在裡面嗎？'], ['xue', '（閉上眼睛很久）……嗯。'], ['shiro', '……那就好。']];
  /* ---------- 章末封印檢查（後山）：小雪把這章的玉放上祭壇，或看著空著的位置 ---------- */
  const h = '（小雪從護符袋裡拿出', A = '放到封印石旁的祭壇上。';
  T.seal = {
    1: { l: [['', '（祭壇上最左邊的位置空著。小雪把燈移過去，照了很久。）'], ['xue', '後山那個人拿走的……是鎌鼬的風玉。封印石的裂痕，就是從那時候開始變快的。'], ['soma', '我答應過鎌鼬，要找回來。'], ['xue', '嗯。我也想看它放回這裡的樣子。']],
      h: [['', '（小雪把風玉放上祭壇，淡綠的光照亮了裂口。）'], ['xue', '風玉回來了……裂痕安靜了一點。']] },
    2: { h: [['', h + '水玉，' + A + '玉裡的水紋一轉，封印石的裂口就淡了一點。）'], ['xue', '你看，玉一放上去，石頭就不那麼痛了。'], ['soma', '石頭也會痛？'], ['xue', '……我碰到的時候，會。']],
      l: [['', '（祭壇上屬於水玉的位置，空著。）'], ['xue', '水玉被拿走了。裂口裡的水聲……變得好吵。'], ['soma', '封印石是我交出去的。'], ['xue', '我不是在怪你。只是想讓你知道，它在哪裡疼。']] },
    3: { h: [['', h + '狐火玉，' + A + '一團藍白的光在封印石前搖晃。）'], ['xue', '狐火玉在，九尾那句話，我就沒那麼怕了。'], ['soma', '她記住妳的名字了。']],
      l: [['', '（祭壇上，又空了一格。）'], ['xue', '狐火玉也……'], ['xue', '那張符上寫著「器棲山社」。……我是不是讓大家一直在拿東西換我？'], ['soma', '沒有人在換妳。是道摩在搶。']] },
    4: { h: [['', h + '雷玉，' + A + '劈啪一聲，封印石上的裂紋停住了。）'], ['xue', '夢裡的雷原……好像也安靜了一點。']],
      l: [['', '（雷玉的位置空著。封印石上的裂紋，比上次多了一條。）'], ['xue', '夢裡的雷，還在打。可能是因為……玉不在這裡。']] },
    5: { h: [['', h + '火玉，' + A + '暖意從石頭底下漫上來。）'], ['xue', '手不冷了。……原來我一直在發抖。'], ['soma', '炭里的爐火，也會這樣暖。']],
      l: [['', '（火玉的位置空著。晚風吹過後山，冷得刺骨。）'], ['xue', '守爐人頂了罪，火也被拿走了。……今晚，炭里會很冷吧。'], ['soma', '我會把火拿回來。']] },
    6: { h: [['', h + '約玉，' + A + '金色的繩結，輕輕繞上了封印石。）'], ['xue', '古約說「器歸無」。可是約玉在這裡……我覺得，約也可以重新綁。']],
      l: [['', '（約玉的位置空著。封印石上的舊繩，斷了一根。）'], ['xue', '……繩子斷了。'], ['soma', '是我說謊的關係。'], ['xue', '那就由你綁回去。我等你。']] },
    7: { h: [['', h + '言玉，' + A + '墨字在石面上流動，排出一個個名字。）'], ['xue', '這些是……歷代巫女的名字？'], ['xue', '有幾個，我讀得出來了。……她們沒有完全被忘記。']],
      l: [['', '（言玉的位置空著。石面上本來淡淡的墨痕，又少了幾個字。）'], ['xue', '石頭上的名字……又少了。']] },
    8: { h: [['', h + '鬼玉，' + A + '閉著的鬼眼，在石前睜開了一下。）'], ['xue', '它在看我。……可是不可怕。像在說「別怕」。']],
      l: [['', '（鬼玉的位置空著。）'], ['xue', '宴席那天，酒吞大人看我的眼神……我一直記得。'], ['xue', '我們帶著刀進去，玉就被拿走了。……這次，我們要怎麼還？']] },
    9: { h: [['', h + '絲玉，' + A + '一根銀絲從玉裡伸出，輕輕纏住了封印石。）'], ['xue', '全國的絲，都連到這裡……原來我不是一個人在撐。']],
      l: [['', '（絲玉的位置空著。封印石旁，幾根斷掉的銀絲在風裡飄。）'], ['xue', '在谷底……如果再快一點，他就帶不走了吧。'], ['xue', '……對不起，我不是在怪你。被抓走的是我。']] },
    11: { h: [['', '（小雪把魂玉放上祭壇。好多細小的聲音，在後山輕輕響起。）'], ['xue', '雪的聲音……也在裡面。']],
      l: [['', '（魂玉的位置空著。）'], ['xue', '上一代巫女留下的東西……我們沒有找到。']] } };
}));

/* ■ 175_ch12
 * 內容    : ・立約殿：由來段之後，守住玉的看守者一個個趕來助陣（台詞依各章抉擇不同）；被奪的那章，那個方向沒有人來。
 *           ・打完道摩：分沒被吞掉／被寶珠吞掉兩種。沒被吞掉＝道摩把奪走的玉全部交出來（算追回，交給小雪保管）。
 *           ・最終抉擇三個選項加長（夥伴反應、代價說清楚）。
 *           ・結局：選「打碎寶珠」改成專屬結局；選「一起守」但條件不夠時補兩句；守住的玉，各地看守者各說一句收尾；沒守住的玉，那個地方一句旁白。
 * 依賴    : 53_quest、104_side（最終抉擇、c12_end）、155_heroxue、173_jewels（G.JW）、154_doma（domaMajinEnd）、26_boss（onEnd）。
 */
G.MOD(1610, '175_ch12', (function () {
(function () {
  'use strict';
  const Q = G.QST, F = G.FN.flags; if (!Q) return;
  /* r3.753.0：權太的下落只看案情——說真話＝一直在灶前；頂罪但案卷補登過＝出獄回炭里；頂罪沒補登＝死在牢裡。玉只決定灶火旺不旺 */
  const GON = () => Q.choice && Q.choice('c5_truth') === 'truth' ? 'free' : Q.isDone && Q.isDone('c6_s_record') ? 'out' : 'dead';
  const C = k => (Q.choice ? Q.choice(k) : null), say = G.FN.say, nar = G.FN.nar;
  const inP = id => { const P = G.PARTY; const L = P && P.slots ? P.slots() : []; return (L || []).includes(id); };
  const J = () => G.JW, st = c => (J() ? J().state(c) : 'safe'), rec = c => !!(J() && J().get(c) && J().get(c).rec);
  const T = A => A.filter(l => l && (!l[2] || (typeof l[2] === 'function' ? l[2]() : inP(l[2])))).map(l => say(l[0], l[1]));
  /* ---------- C. 看守者助陣（立約殿門前） ---------- */
  function assist() { const L = [['', '（立約殿外，傳來一陣熟悉的聲音。）']]; let n = 0; const E = {}; const k = (c, kept, back, lost) => { const s = st(c); if (s === 'safe' || s === 'given') { n++; E[c] = { c, t: rec(c) ? 'back' : 'kept', L: rec(c) ? back : kept }; } else E[c] = { c, t: 'lost', L: lost }; };   /* r3.713.0：先收集，最後只演三段 */
    k(1, [['kamaitachi|鎌鼬長兄', '人類。我們說過，欠你一陣風。今天來還。']], [['kamaitachi|鎌鼬長兄', '人類。我們說過，欠你一陣風。今天來還。'], ['鎌鼬三弟', '風玉也想來！它在袋子裡一直轉！']], [['', '（杉影山的方向，沒有風吹來。）']]);
    k(2, C('c2_stone') === 'kappa' ? [['kappa_general', '封印石你交給了河童。這一仗，河童全族都在！']] : [['kappa_general', '河童來了！……雖然那天的石頭，你交錯了人。']], [['kappa_general', '水玉是你搶回來的。那天的事，我不提了。河童全族，都在！']], [['', '（共岸的河，今天很安靜。河童沒有來。）']]);
    k(3, [['kyubi', '那天你沒被符騙。今天，妾身也不會讓他騙你。']], [['kyubi', '狐火玉是你搶回來的。狐族的燈，今天為你點。']], [['', '（狐族的燈，今天沒有亮。）']]);
    k(4, C('c4_well') === 'seal' ? [['', '（遠方傳來一聲雷——雷獸來了。牠身後，跟著一群拿著工具的人。）'], ['礦場的工人', '礦場關了以後，我們在城裡找到了工作。今天，換我們來搬石頭！']] : [['', '（遠方傳來一聲雷——雷獸來了。）']],
      [['', '（雷獸低吼一聲，雷光繞著立約殿轉了一圈。）'], ['hayate', '雷獸大人說：玉是你搶回來的，牠記著！', 'hayate']], [['', '（雷原的方向，沒有任何聲音。）']]);
    k(5, GON() === 'dead' ? [['溫羅', '炭里的灶，今天鬼族來添柴。……守爐人那個位子，誰都不坐。']] : [['溫羅', '守爐人回家了。鬼族的火，今天替你們燒。']], [['溫羅', '火玉是你搶回來的。……炭里的人，都在等你回去。']], [['', GON() === 'dead' ? '（炭里的方向，沒有火光。灶前那個位子，一直空著。）' : GON() === 'out' ? '（炭里的方向，沒有火光。守爐人出獄那天，灶已經冷了。）' : '（炭里的方向，沒有火光。守爐人守著冷掉的灶，不肯走。）'], ['ibaraki|茨木童子', '……鬼族沒有來。不是因為怕。', 'ibaraki']]);
    k(6, [['susanoo', '說過真話的人，八岐吞不下。我也是。今天，我的劍借你。']], [['susanoo', '約玉回來了。這次，你沒有說謊。今天，我的劍借你。']], [['', '（雲上的試煉場，一片沉默。）']]);
    k(7, [['osakabe', '城裡每個人的名字，妾身都記著。今天，也記你們的。']], [['osakabe', '言玉回來了。紙閣的書，妾身會一本一本念給大家聽。……等你們回來。']], [['', '（古都的方向，紙燈一盞也沒亮。）']]);
    k(8, [['shuten', '酒還沒喝完，你不准死。']], [['shuten', '哈！鬼玉都搶得回來，大禍津日算什麼！']], C('c8_feast') === 'raid' ? [['', '（鬼族的山，沒有人下來。）'], ['ibaraki|茨木童子', '酒吞大人沒有來。……我一個人來。', 'ibaraki']] : [['', '（鬼族的山，沒有人下來。）']]);
    k(9, C('c9_spider') === 'spare' ? [['yatsuo', '孩子們織的繩，我綁在你們的刀柄上了。斷不了的。']] : [['yatsuo', '絲玉在你們手上。全國的絲，都在拉著你們。'], ['magoroku|巡檢孫六', '蛛窟清乾淨了。人類這邊，我帶兵！']],
      [['yatsuo', '絲玉回來了。……全國的絲，都在拉著你們。']], [['', '（蛛窟的絲，在風裡一根一根斷掉。）']]);
    k(10, st(10) === 'given' ? [['watatsumi', '潮玉在我這裡，很安全。今天，我把潮水借給你們。']] : [['watatsumi', '你拒絕了我。……所以，我來了。'], ['shion', '海神大人！', 'shion']], [['watatsumi', '潮玉回來了。這一次，我站在你們這邊。']], [['', '（海的方向，潮水退得好遠。）']]);
    k(11, [['izanami', '（光中傳來女神的聲音）魂玉裡的每一個人，都在替你們加油。']], [['izanami', '（光中傳來女神的聲音）魂玉回來了。……我也還記得你們。']], [['', '（黃泉的方向，一片漆黑。）']]);
    { const all = Object.values(E), pick = [], add = e => { if (e && !pick.includes(e)) pick.push(e); };
      add(E[1]);   /* 最早：杉影山（小太的地方） */
      const lost = all.filter(e => e.t === 'lost' && e.c > 1); add(lost.find(e => e.L.length > 1) || lost[lost.length - 1]);   /* 最痛的一次失去：有人替缺席開口的那處，否則最近的一處 */
      const help = all.filter(e => e.t !== 'lost' && e.c > 1); add(help.find(e => e.t === 'back') || help.find(e => e.L.length > 1) || help[help.length - 1]);   /* 最意外的援手：追回的那顆，否則帶著別人來的 */
      pick.sort((a, b) => a.c - b.c); for (const e of pick) { L.push(...e.L); if (e.c === 1 && e.t !== 'lost') L.push(['kota', '蒼真哥哥！我跟著鎌鼬哥哥們來的！……娘說，我只能站最後面。']); }
      if (all.length > pick.length) L.push(['', '（其他地方的人，也一個一個到了。誰來了、誰沒來，文也都記在書裡。）']); }
    if (C('c3_bride') === 'follow') L.push(['kuzuha', '那張符……我帶來了。「器棲山社。星散十二」，是他自己寫的字。讓他自己看。', 'kuzuha']);
    L.push(n >= 7 ? ['shiro', '來了 ' + n + ' 個。……三百年來，第一次有這麼多人站在守珠者這邊。'] : n >= 4 ? ['shiro', '來了 ' + n + ' 個。不多，可是每一個都是自己願意來的。'] : ['shiro', '來的不多。……可是有來的，每一個都是真心的。']);
    L.push(['xue', '……大家都來了。我不是一個人。']); return T(L); }
  /* ---------- D. 打完道摩 ---------- */
  function domaAfter() { const maj = !!F().domaMajinEnd, n = Math.max(0, F().jwDomaBack || 0);
    if (!maj) return T([['', '（道摩跪在地上，黑氣從他身上一點一點散開。）'], ['doma', '……你們打贏了。'],
      n ? ['', '（他攤開手。' + n + ' 顆發光的玉從掌心滾到地上——是他這一路奪走的玉。）'] : null, n ? ['doma', '拿去吧。我一個人承擔不起……你們，分著承擔。'] : ['doma', '我手上的玉不多。……原來你們，一直守得住。'],
      n ? ['shiro', '（把玉一顆一顆叼回來）……這些，都要還給牠們。'] : null, ['xue', '道摩……不，道滿。'], ['doma', '……好久沒人這樣叫我了。'],
      ['soma', '三百年前那晚的事，白丸都說了。我們記著。'], ['doma', '……雪。'], ['', '（這一次，他說出這個名字的時候，沒有發怒。）'], ['doma', '她要是看到今天，大概會笑我笨吧。'],
      ['xue', '（攤開文也抄的古約）「十二分而十二守。」……你那一顆，也算一份。'], ['doma', '……三百年，我一直以為只有我記得她。'], ['shiro', '還有我。'],
      ['', '（道摩按住胸口，取出一顆淡金色的玉。祭壇第十二格，第一次亮了。）'], ['doma', '命玉。……交給你們了。不，我也守一份。'],
      ['hayate', '……師父說過，放棄了的好人最可怕。可是他，最後沒有放棄。', 'hayate']].filter(Boolean));
    return T([['', '（道摩身上的玉一顆一顆裂開，發出刺耳的聲音。）'], ['doma', '我……是誰……？寶珠……在叫我……'], ['xue', '道滿！你是道滿！三百年前，陪著雪的那個陰陽師！'],
      ['', '（道摩停了一下。黑氣裡，露出一雙很疲倦的眼睛。）'], ['doma', '……道滿。對……我叫道滿。'], ['doma', '我把玉吞得太多了。……原來被忘記，是這種感覺。'],
      ['shiro', '我們記得你。這一次，換我們記。'], ['xue', '道滿。……你的名字，我們記著。'], ['', '（道摩的身影散成黑煙。裂開的玉落在地上，再也沒有光。）'], ['kuzuha', '……被奪走的玉，碎在他身上了。', 'kuzuha']]); }
  /* 沒被吞掉：道摩交出奪走的玉（打完就算，讓最終抉擇看得到） */
  if (G.BOSS) { const oe0 = G.BOSS.onEnd; G.BOSS.onEnd = function (enc) { if (oe0) oe0.apply(this, arguments);
      try { if (enc && enc.id === 'doma' && G.SC.id === 'W_R12_04' && !enc.majin) { F().domaGave = 1; G.SAVE.markDirty(); }   /* r3.282.0：未魔化＝道摩交出命玉（祭壇第 12 格） */
      if (enc && enc.id === 'doma' && G.SC.id === 'W_R12_04' && !enc.majin && J() && !F().jwDomaBack) { let n = 0; for (let c = 1; c <= 11; c++) { const s = J().get(c); if (s && s.s === 'stolen' && !s.rec) { s.rec = 'doma'; s.ret = 2; n++; } } F().jwDomaBack = n || -1; G.SAVE.markDirty(); } } catch (e) { console.warn('ch12 doma', e); } }; }
  /* ---------- r3.710.0：立約殿開場（依第 10 章海邊的選擇）＋還缺哪些玉 ---------- */
  const JPL = { 1: '杉影山', 2: '共岸', 3: '狐社', 4: '雷原', 5: '炭里', 6: '雲上', 7: '古都', 8: '鬼族之山', 9: '織殿', 10: '漁港', 11: '黃泉之門' };
  function opening() { const ask = C('c10_xue') === 'ask', miss = [], walk = ['', '（小雪先一步走向看守者們。蒼真留在原地，等她開口。）']; for (let c = 1; c <= 11; c++) if (st(c) === 'stolen' && !rec(c)) miss.push(JPL[c]);
    const L = ask ? [walk, ['xue', '上次你肯等我說完。這次，換我先問你。']] : [walk, ['soma', '我……'], ['', '（蒼真停了下來。）'], ['soma', '上次在海邊，我答得太快了。妳說。']];
    L.push(['xue', '我想回家。可我也怕，明天早上有人來敲門，說他替我接了那一份，現在手也看不見了。'], ['soma', '那就先問清楚。誰怕了，誰就能說停。']);
    if (miss.length) L.push(['xue', '還缺' + miss.join('、') + '的那一份。……現在能選的，就是這幾條路。']);
    return T(L); }
  /* ---------- E. 最終抉擇 ---------- */
  const OPT = G.DATA['175_ch12'].OPT;
  /* ---------- A＋B. 結局 ---------- */
  /* 後來的各地：守住（或追回、獻出）的玉＝一小段那裡的日常；沒守住＝那裡留下的缺口 */
  const KEPT = G.DATA['175_ch12'].KEPT;
  /* r3.709.0：同一顆玉守住，但當地當初的抉擇不同 → 後來的樣子也不同（改道追回雷玉、燒掉紙閣保住言玉） */
  const KEPT_ALT = {
    4: [['', '（雷原。改道的雷脈繞過山後，礦場照常開工，工人的號子和雷聲輪流響。）'], ['heihachi', '雷獸大人，今天往那邊打，別往這邊——我家的衣服還晾著。'], ['', '（雷獸的尾巴劈啪響了一聲。山後的天空，亮了一下。）']],
    7: [['', '（古都。燒掉的紙閣原地，搭起了一間小屋。屋簷下擺著一張空桌。）'], ['fumiya', '有誰還記得河東第一戶？'], ['', '（一位老婦人把椅子拉過來。）'], ['老婦人', '你寫。我慢慢講。']] };
  const KEPT5D = [['', '（炭里。共灶重新點起了火，長屋的煙囪一根一根冒出白煙。）'], ['冬乃', '（把一碗熱湯遞給溫羅）……權太以前，都是這樣請你們的。'], ['溫羅', '……人類的湯，太淡了。'], ['', '（他還是一口一口喝完了。）']];
  const keptOf = c => c === 5 && GON() === 'dead' ? KEPT5D : (c === 4 && C('c4_well') === 'divert') || (c === 7 && C('c7_paper') === 'burn') ? KEPT_ALT[c] : KEPT[c];
  const GIVEN10 = [['', '（漁港。潮玉沉在海底，綿津見守著它。）'], ['watatsumi', '潮玉在海裡，很安全。……替我跟那位小巫女說，海會記得她。']];
  const LOST = G.DATA['175_ch12'].LOST;
  Object.defineProperty(LOST, 5, { get: () => GON() === 'dead' ? '（炭里的共灶，要比以前多添一倍的柴才燒得起來。添柴的人換過好幾個，灶前有一個位子，一直空著。）' : '（炭里的共灶，要比以前多添一倍的柴才燒得起來。守爐人每天天亮前就去添柴，從來不說話。）', configurable: true });   /* r3.753.0 */
  const BREAK = [['', '（寶珠碎了。碎成好多好多光點，飛向天空，飛向河、山、海。）'], ['', '（大禍津日的身體也跟著散開，化成黑色的灰，混進了風裡。）'], ['xue', '……我不用再守了。我的手，是我自己的了。'],
    ['soma', '嗯。妳是小雪，不是守珠者了。'], ['', '（可是天上下起了大雨。各地的玉，一顆一顆失去了光。）'], ['shiro', '大禍津日沒有死。它的力量散進了風、河、火裡。'],
    ['shiro', '過幾十年，那些散掉的力量會在某個地方慢慢聚起來，變成新的災禍。到那時候，已經沒有寶珠可以把它封起來了。'], ['xue', '那時候的人……會怎麼辦？'],
    ['soma', '會像我們一樣，想辦法。只是這一次，不會有人被忘記。'], ['shiro', '……沒有人被忘記。可是下一次大禍津日回來，誰也不知道擋不擋得住。'],
    ['', '（雨下了七天七夜。第八天早上，神社的屋簷終於不再滴水。）'], ['xue', '蒼真。我們回家吧。……雨停了，也要記得今天。'], ['', '—— 結局・雨停之後 ——']];
  /* r3.710.0：分擔失敗依缺口演（羈絆／信任／心結；多項不足只演差最多的一項） */
  const WITHDRAW = { c2_stone: ['east', '河童'], c5_truth: ['silence', '炭里的鬼族'], c8_feast: ['raid', '鬼族'], c9_spider: ['purge', '蛛族'], c10_tide: ['offer', '海'] };
  function shareFail() { const QQ = G.QST, bond = QQ.bond ? QQ.bond() : 0, xue = QQ.xue ? QQ.xue() : 0, heart = ['c9_s_hayate', 'c10_s_shion'].filter(id => QQ.isDone(id)).length + (C('c6_confess') === 'confess' ? 1 : 0);
    const gap = [['bond', (2 - bond) / 2], ['trust', (6 - xue) / 6], ['heart', (2 - heart) / 2]].filter(g => g[1] > 0).sort((a, b) => b[1] - a[1]), k = gap.length ? gap[0][0] : 'bond';
    if (k === 'bond') { let who = '有幾個地方'; for (const key in WITHDRAW) if (C(key) === WITHDRAW[key][0]) { who = WITHDRAW[key][1]; break; } return [['', '（' + who + '的位置，空著。那一份光落下來，沒有人接。）'], ['', '（寶珠的重量，大半又落回小雪身上。）']]; }
    if (k === 'trust') return [['', '（光一份一份分出去。最重的那一份，小雪早就留給了自己。）'], ['xue', '你每次看我手一抖，就叫我退後。我就沒敢跟你說，這次有多重。']];
    return [['', '（有人喊了一聲「我替你去」——交接斷了。大家還在爭誰該去，小雪先伸手，接住了落下的光。）']]; }
  function ending(L) { const fin = C('c12_final'), end = F().ending, isT = l => l && typeof l.text === 'string' && l.text.indexOf('—— ') === 0;
    let out = L.slice();
    if (fin === 'break') { const ti = out.findIndex(isT); out = T(BREAK).concat(ti >= 0 ? out.slice(ti + 1) : []); }   /* 打碎寶珠：換成專屬結局，保留後面的後日談 */
    else if (fin === 'share' && end === 'storm') out = T([['', '（願意一起分擔的人，還是太少了。道摩吞下的玉太多，寶珠的重量全壓了回來。）']]).concat(out);
    else if (fin === 'share' && end === 'nameless') out = T(shareFail().concat([['xue', '大家都拿了一點……只是，我拿得比較多。']])).concat(out);
    if (end === 'true') out = out.filter(l => !(l && ['狐族長者', '河童長者', '天狗長者'].includes(G.WN ? G.WN(l) : l.who)));   /* 三位長者的收尾，改成各地看守者 */
    F().endBreak = fin === 'break' ? 1 : 0;   /* 給結局圖與神社後日談用 */
    const nm = end === 'nameless', fix = A => nm ? A.map(l => [l[0], l[1].replace(/那位小巫女——小雪/g, '神社的那位巫女').replace(/給小雪/g, '給神社的那位巫女').replace('被記得的人，就不會消失。……謝謝你們，記得她。', '名字被忘了，人也還在。……只要神社的燈還亮著，她就在。'), l[2]]) : A;   /* 無名結局：大家已經叫不出她的名字 */
    /* r3.243.0：演出順序＝高台上的對話 →（畫面暗下、標出地名）各地後來 → 蒼真與小雪的後來 → 全黑 → 結局圖 */
    const act = G.FN.act, ti = out.findIndex(isT), main = ti >= 0 ? out.slice(0, ti) : out, tail = ti >= 0 ? out.slice(ti + 1) : [];
    const PLACE = { 1: '杉影山', 2: '共岸', 3: '月下稻田', 4: '雷原', 5: '炭里', 6: '雲上試煉場', 7: '古都', 8: '鬼族之山', 9: '織殿', 10: '漁港', 11: '黃泉之門' };
    const add = [act(() => OV.set(1, '')), nar(end === 'true' ? '（幾個月後——）' : '（後來——）')];
    const EP = [];
    for (let c = 1; c <= 11; c++) { const s = st(c); let L2 = null;
      if ((s === 'safe' || s === 'given') && (end === 'true' || nm) && fin !== 'break') L2 = T(fix(c === 10 && s === 'given' ? GIVEN10 : keptOf(c))); else if (s === 'stolen') L2 = [nar(LOST[c])].concat(c === 7 && C('c7_paper') === 'seal' ? G.LN('175_ch12.1') : []);
      if (L2 && L2.length) EP.push({ c, lost: s === 'stolen', L: L2 }); }
    { const keep = new Set([1, 7]), lost = EP.filter(e => e.lost && !keep.has(e.c)), kept = EP.filter(e => !e.lost && !keep.has(e.c));   /* r3.713.0：尾聲只演 4 處（杉影山、古都、最近的一處缺口、最近的一處日常），其餘進文也的書 */
      if (lost.length) keep.add(lost[lost.length - 1].c); if (kept.length) keep.add(kept[kept.length - 1].c);
      for (const e of EP) if (keep.has(e.c)) add.push(act(() => OV.set(1, PLACE[e.c])), ...e.L);
      if (EP.some(e => !keep.has(e.c))) add.push(act(() => OV.set(1, '')), nar('（其他地方後來的樣子，文也一頁一頁寫進了《神諭之地記》。）')); }
    if (tail.length) add.push(act(() => OV.set(1, end === 'storm' && fin !== 'break' ? '神社' : '神社')), ...tail);
    add.push(act(() => OV.set(1, '')));   /* 最後全黑，接結局圖 */
    const clr = act(() => { for (const e of G.E) if (e.st !== 'dead') { e.hp = 0; e.st = 'dead'; } G.PROJ = []; G.FIELDS = []; G.ZONES = []; });   /* r3.267.0：終擊後先收掉殘敵與彈幕 */
    return [clr].concat(AFTER(end, fin), main, add); }
  /* 大禍津日倒下的那一刻（對話前先給一點空白） */
  function AFTER(end, fin) { return T([['', '（大禍津日的身體裂開了。黑色的天空，一片一片剝落下來。）'], ['', '（風停了。四周安靜得，連自己的心跳都聽得見。）'], ['shiro', '……結束了。'], ['soma', '小雪？'], ['xue', '……我在。']]); }
  /* 畫面暗幕＋地名（畫在對話框底下） */
  const OV = { a: 0, to: 0, label: '', la: 0, set(to, label) { this.to = to; if (label !== this.label) { this.label = label; this.la = 0; } } };
  (function hookDraw() { if (!G.DLG || !G.DLG.draw) return G.WAIT(hookDraw, 100); const d0 = G.DLG.draw.bind(G.DLG);
    G.DLG.draw = function () { if (OV.to > 0 || OV.a > 0) { OV.a += (OV.to - OV.a) * 0.06; if (Math.abs(OV.to - OV.a) < 0.01) OV.a = OV.to; const c = G.ctx; c.save(); c.fillStyle = 'rgba(8,6,10,' + OV.a.toFixed(3) + ')'; c.fillRect(0, 0, G.LW, G.LH);
        if (OV.label) { OV.la = Math.min(1, OV.la + 0.03); c.globalAlpha = OV.la; G.txt('— ' + OV.label + ' —', G.LW / 2, G.LH * 0.24, 22, '#e8d6a8', 'center', G.FONT_S, 900); } c.restore(); }
      return d0.apply(this, arguments); }; })();
  (function hookUi() { if (!G.UI || !G.UI.draw) return G.WAIT(hookUi, 100); const u0 = G.UI.draw.bind(G.UI);   /* 對話剛結束、還沒切到結局圖的那一下，也保持全黑 */
    G.UI.draw = function () { const r = u0.apply(this, arguments); if (OV.a > 0.01 && !(G.DLG && G.DLG.active && G.DLG.active())) { const c = G.ctx; c.save(); c.fillStyle = 'rgba(8,6,10,' + OV.a.toFixed(3) + ')'; c.fillRect(0, 0, G.LW, G.LH); c.restore(); } return r; }; })();
  /* 回到遊戲（結局圖播完）時清掉暗幕 */
  (function hookEnter() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hookEnter, 100); const en0 = G.STORY.onEnter.bind(G.STORY);
    G.STORY.onEnter = function (id) { OV.a = OV.to = 0; OV.label = ''; const r = en0.apply(this, arguments); try { postShrine(id); } catch (e) { console.warn('ch12 shrine', e); } return r; }; })();
  /* 名單播完回到神社：直接播後日談（不用再去後山找小雪）；暴雨結局小雪不在神社 */
  function postShrine(id) { const f = F(); if (id !== 'hub_shrine' || !f.gameClear) return;
    if (f.ending === 'storm' && !f.endBreak) G.STORY.later(25, () => { G.NPC = G.NPC.filter(n => n.name !== '小雪'); });
    if (f.ending === 'nameless') for (const t of [25, 90, 200]) G.STORY.later(t, () => { for (const n of G.NPC) if (n.name === '小雪') n.name = '神社的巫女'; });   /* r3.710.0：無名結局：互動提示叫不出名字 */
    if (f.xe_12) return; const T2 = G.TEXT, sl = T2 && T2.slots && T2.slots['xue_end:ch12']; if (!sl) return; f.xe_12 = 1; G.SAVE.markDirty();   /* 先記下，避免後山再跳「封印檢查」 */
    const go = k => { if (G.SC.id !== 'hub_shrine') { f.xe_12 = 0; return; } if (G.DLG.list) { if (k < 200) G.STORY.later(30, () => go(k + 1)); return; } G.DLG.start(T2.pick(sl.lines)); };   /* 有別的對話先等它播完 */
    G.STORY.later(110, () => go(0)); }
  /* ---------- 掛上去（等 104／155／173 都包好） ---------- */
  (function hook(n) { n = n || 0; const m4 = Q.by && Q.by.c12_m4, m5 = Q.by && Q.by.c12_m5, ed = Q.by && Q.by.c12_end;
    const ready = m4 && m4.steps[0]._jw && m5 && m5._final && ed && ed._final && ed._jw; if (!ready) { if (n < 600) setTimeout(() => hook(n + 1), 150); return; }
    const s4 = m4.steps[0]; if (!s4._c12) { s4._c12 = 1; const l0 = s4.lines; s4.lines = function () { const L = (typeof l0 === 'function' ? l0.apply(this, arguments) : l0 || []).slice(), i = L.findIndex(l => l && l.text === '走吧。他在等。'); L.splice(i >= 0 ? i + 1 : 0, 0, ...assist()); return L; }; }
    const ch = m5.steps.find(s => s.key === 'c12_final'); if (ch && !ch._c12) { ch._c12 = 1; const l0 = ch.lines; ch.lines = function () { return domaAfter().concat(opening(), typeof l0 === 'function' ? l0.apply(this, arguments) : l0 || []); };
      for (const o of ch.opts) if (OPT[o.v]) o.lines = () => T(OPT[o.v]); }
    const se = ed.steps[0]; if (!se._c12) { se._c12 = 1; const l0 = se.lines; se.lines = function () { return ending(typeof l0 === 'function' ? l0.apply(this, arguments) : l0 || []); }; } })();
  /* ---------- 結局後回神社（a/text 的 xue_end:ch12）：打碎寶珠另寫一段；道摩後來的下落 ---------- */
  const SHRINE_BREAK = G.DATA['175_ch12'].SHRINE_BREAK;
  (function hookShrine(n) { n = n || 0; const Tx = G.TEXT, sl = Tx && Tx.slots && Tx.slots['xue_end:ch12']; if (!sl) { if (n < 600) setTimeout(() => hookShrine(n + 1), 200); return; } if (sl._c12) return; sl._c12 = 1;
    for (const l of sl.lines) if (l.cond && l.cond.ending === 'storm' && !l.cond.flag) l.cond.noflag = 'endBreak';   /* 原本的暴雨後日談（小雪沒回來）不用在打碎寶珠 */
    const ins = SHRINE_BREAK.map(l => l[0] === 'CHOICE' ? { choice: [{ label: l[1], then: G.LN('175_ch12.2') }], cond: { ending: 'storm', flag: 'endBreak' } } : ({ who: l[0], text: l[1], cond: l[2] ? { ending: 'storm', flag: 'endBreak', party: l[2] } : { ending: 'storm', flag: 'endBreak' } }));
    /* r3.710.0：飯桌的小動作（第三條路：端碗；暴雨歸來：擺碗筷） */
    const iT = sl.lines.findIndex(l => l.cond && l.cond.ending === 'true' && /碗也不用妳替我端/.test(l.text || ''));
    if (iT >= 0) sl.lines.splice(iT + 1, 0, { choice: [{ label: '伸手替她端碗', then: G.LN('175_ch12.3') }], cond: { ending: 'true' } });
    const iS = sl.lines.findIndex(l => l.cond && l.cond.ending === 'storm' && /另一副碗筷放好/.test(l.text || ''));
    if (iS >= 0) sl.lines.splice(iS, 1, { choice: [{ label: '把另一副碗筷擺好', then: G.LN('175_ch12.4') }], cond: { ending: 'storm', noflag: 'endBreak' } });
    const dm = G.LN('175_ch12.5');
    const i = sl.lines.findIndex(l => l.cond && l.cond.ending === 'storm'); sl.lines.splice(i >= 0 ? i : sl.lines.length, 0, ...dm, ...ins); })();
})();
/* r3.293.1：最終戰打完的結局旁白（c12_end）：畫面先整個淡成黑色，旁白和對話在黑底上播；結束後再淡回來 */
(function () {
  let a = 0;
  (function hk() { if (!G.drawWorld || !G.QST || !G.DLG) return G.WAIT(hk, 80);
    const dw0 = G.drawWorld; G.drawWorld = function () { const r = dw0.apply(this, arguments);
      const on = G.QST.active && G.QST.active('c12_end') && G.DLG.active && G.DLG.active();   /* 打完最終頭目才會開始（need＝boss_W_R12_06） */
      a = on ? Math.min(1, a + 1 / 30) : Math.max(0, a - 1 / 30);
      if (a > 0) { const c = G.ctx; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = a; c.fillStyle = '#000'; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); }
      return r; }; })();
})();
}));

/* ■ 181_ch3fox
 * 內容    : ・迎親隊（狐族長者＋4 隻提燈狐＋新娘）：紅葉狐徑、稻架農家、迎賓大廳，第 3 章主線進行到那裡時站在畫面上。
 *           ・假新娘：腳下幾乎沒有影子、身體微微浮著（臨時圖：女性路人換白色，正式圖到了再換）。
 *           ・當場揭穿：新娘碎成紙片，三隻式神（一隻精英）在迎賓廳現形開打；提示「式神逃往狐社前庭」。
 *           ・將計就計：選完新娘往東走出迎賓廳；到狐社前庭先演她獨自走進鳥居、點符，再接原本的台詞，最後化成紙片飛走。
 *           ・後日談（迎賓廳）：真新娘（白無垢、有影子）回到迎親隊。
 *           ・選項文字寫出後果與去向；狐社那一步的目標寫出要去哪。
 * 依賴    : 53_quest（Q.by／build／choice）、20_npc／67_cast（G.AMB.add）、54_story_a／b（c3_m1～c3_after）。
 * 素材    : n_fox_bride（idle／walk／bow／burn）、n_fox_lantern、n_fox_parasol、fx_c3fox（浮空燈籠）、fx_c3burst（紙片碎散）。同名隨從帶 noMerge，避免 67_cast 合併成一個。
 */
G.MOD(1670, '181_ch3fox', (function () {
  'use strict';
  const Q = G.QST, SC = G.SC, F = G.FN.flags, ctx = G.ctx; if (!Q) return;
  const BRIDE_U = 'n_fox_bride';
  const sv = id => (G.SAVE.data.qs || {})[id], at = (id, s) => { const v = sv(id); return !!(v && !v.done && v.s === s); }, done = G.FN.isDone, C = G.FN.choice;
  const node = k => { const n = SC.def && SC.def.nodes; return (n && n[k]) || [SC.def ? SC.def.w / 2 : 800, 600]; };
  let MINE = [], PAP = [];
  const tag = n => { if (n) { n._c3 = 1; MINE.push(n); } return n; };
  function clear() { G.NPC = G.NPC.filter(n => !n._c3 || n._walk); if (G.AMB) G.AMB.list = G.AMB.list.filter(n => !n._c3 || n._walk); MINE = MINE.filter(n => n._walk); }
  function add(u, x, y, o) { const p = (SC.snap && SC.snap(x, y, 'open', 120)) || [x, y]; return G.AMB.add(u, p[0], p[1], Object.assign({ hold: 1, noMerge: 1 }, o || {})).then(n => { if (n) { n.hold = true; n.st = 'idle'; n.pace = 0; } return tag(n); }); }
  function bride(x, y, fake) { return add(BRIDE_U, x, y, { name: fake ? '新娘' : '狐嫁新娘' }).then(n => { if (!n) return n; n._bride = 1; n._fake = !!fake; n.face = -1; if (fake) n.fly = 0.001; n.onTalk = () => { if (!fake) lock(n, 'bow', 1400); G.DLG.start(fake ? G.LN('181_ch3fox.1') : G.LN('181_ch3fox.2')); }; return n; }); }
  const lock = (n, a, ms) => { n._lock = a; n._lockT = performance.now(); if (ms) setTimeout(() => { if (n._lock === a) n._lock = null; }, ms); };
  /* r3.264.0：迎親隊＝前方兩位提燈隨從（錯開步相）＋新娘左後方撐傘侍女＋後面兩隻狐狸；浮空狐火燈籠由 drawFx 畫 */
  function foxes(x, y, n, dir, all) { const bh = G.HERO_H * SC.depth(y) * 0.86, face = f => { if (f) f.face = dir; return f; }, L = [
      add('n_fox_lantern', x + dir * bh * 0.85, y - 14, {}).then(face).then(f => add('n_fox_lantern', x + dir * bh * 1.5, y + 12, {}).then(g => { if (g) g.ms = 600; face(g); return f; })),
      add('n_fox_parasol', x - dir * bh * 0.32, y - 8, {}).then(face)];
    if (all) for (const d of [-16, 26]) L.push(add('n_fox_lantern', x - dir * bh * 0.95, y + d, {}).then(face));   /* r3.847.0：第一次見面就看得到 13 隻 */
    for (let i = 0; i < Math.min(all ? 7 : 2, n); i++) L.push(add('n_a_fox', x - dir * (bh * (all ? 1.5 : 0.9) + i * (all ? 34 : 46)), y + (i % 2 ? 26 : -18), {}).then(face)); return Promise.all(L); }
  /* ---------- 紙片特效 ---------- */
  function paper(x, y, n) { for (let i = 0; i < (n || 26); i++) PAP.push({ x, y: y - 40 - Math.random() * 60, vx: (Math.random() - 0.5) * 7, vy: -Math.random() * 4 - 1, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, t: 0, life: 60 + Math.random() * 30, s: 4 + Math.random() * 5 }); }
  const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); try { drawPapW(); } catch (x) { PAP = []; } return r; };
  let BUR = []; const burst = (x, y, face) => { BUR.push({ x, y, face, t0: performance.now() }); paper(x, y, 12); };
  function drawBur() { const u = G.ANIM.get('fx_c3burst'); if (!u) { if (BUR.length) G.ANIM.load('fx_c3burst').catch(() => {}); return; } const r = u.act.burst;
    BUR = BUR.filter(b => performance.now() - b.t0 < G.ANIM.dur(r) + 100); for (const b of BUR) G.ANIM.draw(u, G.ANIM.frameAt(r, performance.now() - b.t0), b.x, b.y, G.HERO_H * 0.86 * SC.depth(b.y) / u.refH, b.face < 0); }
  function drawLan() { const u = G.ANIM.get('fx_c3fox'), b = MINE.find(n => n._bride && G.NPC.includes(n)); if (!b) return; if (!u) { G.ANIM.load('fx_c3fox').catch(() => {}); return; }
    const k = G.HERO_H * SC.depth(b.y), sc = 0.28 * k / 99, d = b.face || 1; for (let i = 0; i < 3; i++) { const x = b.x + d * k * (0.2 + i * 0.55) + Math.sin(G.t * 0.03 + i * 2) * k * 0.08, y = b.y - k * (1.15 + 0.12 * (i % 2)) + Math.sin(G.t * 0.05 + i) * 4;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; G.ANIM.draw(u, G.ANIM.frameAt(u.act.lantern, performance.now() + i * 300), x, y, sc, false, 0.9); ctx.restore(); } }
  function drawPapW() { drawBur(); drawLan(); if (!PAP.length) return; ctx.save(); for (const p of PAP) { p.t++; p.x += p.vx; p.y += p.vy; p.vy += 0.06; p.vx *= 0.98; p.r += p.vr; const a = Math.max(0, 1 - p.t / p.life);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.t % 20 < 10 ? '#f4efe2' : '#d9d2c0'; ctx.fillRect(-p.s / 2, -p.s * 0.7, p.s, p.s * 1.4); ctx.fillStyle = 'rgba(30,20,20,.8)'; ctx.fillRect(-p.s * 0.2, -p.s * 0.3, p.s * 0.4, p.s * 0.15); ctx.restore(); }
    ctx.restore(); PAP = PAP.filter(p => p.t < p.life); }
  /* 新娘：鞠躬／點符時鎖定動作（路人動畫每次切狀態會重設時間，所以自己計時） */
  const dn0 = G.drawNpc; G.drawNpc = function (n) { if (!n || !n._lock || !n.un || !n.un.act[n._lock]) return dn0.apply(this, arguments); const a = n.act, m = n.ms; n.act = n._lock; n.ms = performance.now() - n._lockT; try { return dn0.apply(this, arguments); } finally { n.act = a; n.ms = m; } };
  /* ---------- 依進度擺迎親隊 ---------- */
  function stage(id) { clear(); BUR = []; if (!G.AMB || !G.AMB.add) return; if (/^W_R03_0[1345]$/.test(id)) ['n_fox_bride', 'n_fox_lantern', 'n_fox_parasol', 'fx_c3fox', 'fx_c3burst'].forEach(k => G.ANIM.load(k).catch(() => {}));
    if (id === 'W_R03_01' && at('c3_m1', 0)) { const c = node('center'); bride(c[0] + 150, c[1] + 10, 1); foxes(c[0] + 150, c[1] + 10, 7, -1, 1); }
    else if (id === 'W_R03_04' && (at('c3_m1', 4) || (sv('c3_m2') && !done('c3_m2')))) { const c = node('center'); bride(c[0] + 80, c[1] - 40, 1); foxes(c[0] + 80, c[1] - 40, 4, 1); }
    else if (id === 'W_R03_04' && at('c3_after', 0)) { const c = node('center'); bride(c[0] + 60, c[1], 0); foxes(c[0] + 60, c[1], 4, 1); }
    else if (id === 'W_R03_05' && at('c3_m3', 0) && C('c3_bride') === 'follow' && !F().c3walk) { /* 由 fn 步驟演出 */ } }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); PAP = []; MINE = []; G.STORY.later(40, () => { if (SC.id === id) try { stage(id); } catch (x) { console.warn('c3', x); } }); return r; };
  /* ---------- 選項：揭穿／跟蹤 ---------- */
  function reveal() { const b = MINE.find(n => n._bride); const x = b ? b.x : G.H.x + 120, y = b ? b.y : G.H.y; if (b) { burst(x, y, b.face); G.NPC = G.NPC.filter(n => n !== b); G.AMB.list = G.AMB.list.filter(n => n !== b); }
    G.UI.banner('假新娘現形', '紙做的式神！'); const lv = Math.max(SC.def.lv || 1, 1);
    G.ASSET.enemies(['shikigami']).then(() => { if (SC.id !== 'W_R03_04') return; for (let i = 0; i < 3; i++) { const e = G.spawnOni(x + (i - 1) * 70, y + (i % 2 ? 30 : -20), 20 + i * 15, lv + (i ? 0 : 2), 'shikigami'); if (e && !i && G.EV && G.EV.H && G.EV.H.elite) G.EV.H.elite(e, 3); } });
    G.STORY.later(240, () => G.UI.toast('其中一隻式神往「狐社前庭」逃了')); }
  function follow() { const b = MINE.find(n => n._bride); if (!b) return; const ex = node('east_arrival'); b.hold = false; b.st = 'walk'; b.tx = ex[0] + 120; b.ty = ex[1]; b.spd = 0.9; b.face = 1;
    G.STORY.later(30, () => G.UI.toast('新娘一個人往東邊走了……身上的狐火記號還亮著')); G.STORY.later(220, () => { G.NPC = G.NPC.filter(n => n !== b); G.AMB.list = G.AMB.list.filter(n => n !== b); }); }
  (function hk(n) { n = n || 0; const q2 = Q.by && Q.by.c3_m2, q3 = Q.by && Q.by.c3_m3; if (!q2 || !q3) { if (n < 200) setTimeout(() => hk(n + 1), 100); return; } if (q2._fox) return; q2._fox = 1;
    const ch = q2.steps[1]; if (ch && ch.opts) { const [o1, o2] = ch.opts; if (o1) { o1.label = '當場揭穿（在這裡打倒式神）'; const on1 = o1.on; o1.on = () => { on1 && on1(); G.STORY.later(20, reveal); }; }
      if (o2) { o2.label = '將計就計（今晚跟蹤她到狐社前庭）'; const on2 = o2.on; o2.on = () => { on2 && on2(); G.STORY.later(20, follow); }; } }
    /* 狐社前庭：目標寫清楚；跟蹤路線先演新娘獨自走進鳥居、點符，再接原本台詞 */
    const s0 = q3.steps[0]; Object.defineProperty(s0, 'text', { get: () => C('c3_bride') === 'follow' ? '入夜後，跟著狐火記號到「狐社前庭」' : '追逃走的式神到「狐社前庭」', configurable: true });
    const t0 = s0.t; Object.defineProperty(s0, 't', { get: () => (C('c3_bride') === 'follow' && !F().c3walk && SC.id === 'W_R03_05') ? 'fn' : t0, set: () => {}, configurable: true });
    s0.run = () => walk(); })();
  function walk() { if (walk.on) return; walk.on = 1; const w = node('west_arrival'), c = node('center'); G.H.x = w[0] + 40; G.H.y = w[1]; G.H.face = 1;
    bride(w[0] + 200, w[1], 1).then(b => { if (!b) { walk.on = 0; F().c3walk = 1; return Q.build(); } b.face = 1; b._walk = 1;
      G.DLG.start(G.LN('181_ch3fox.3'), () => {
        b.hold = false; b.st = 'walk'; b.tx = c[0] + 160; b.ty = c[1] - 20; b.spd = 0.7;
        const chk = (k) => { if (SC.id !== 'W_R03_05') { walk.on = 0; return; } if (Math.hypot(b.x - b.tx, b.y - b.ty) > 14 && k < 600) { if (G.H.x > b.x - 90) G.H.x = b.x - 90; return G.STORY.later(5, () => chk(k + 1)); }
          b.hold = true; b.st = 'idle'; b.face = -1; lock(b, 'burn'); G.FX.push({ k: 'spark', x: b.x + 10, y: b.y - 60, t: 0, life: 40 });
          const s0 = Q.by.c3_m3.steps[0], L0 = typeof s0.lines === 'function' ? s0.lines() : (s0.lines || []);
          G.DLG.start(G.LN('181_ch3fox.4').concat(L0), () => { F().c3walk = 1; G.SAVE.markDirty(); walk.on = 0; Q.next('c3_m3');   /* 直接接原本的台詞，再推進到下一步 */
            G.STORY.later(30, () => { if (!G.NPC.includes(b)) return; burst(b.x, b.y, b.face); G.NPC = G.NPC.filter(n => n !== b); G.AMB.list = G.AMB.list.filter(n => n !== b); G.UI.toast('式神化成紙片，往月夜稻田飛去了'); }); }); };
        chk(0); }); }); }
  G.C3FOX = { stage, reveal, follow, walk, bride: () => MINE.find(n => n._bride && G.NPC.includes(n)) };
}));

/* ■ 182_hill
 * 內容    : ・底圖：平常白天；夢境（第 4 章）或有封印檢查待做時換夜景（只在進場時判斷，不做每幀檢查）。
 *           ・封印石（石台中央）：第 1～3 章 s1、4～6 章 s2、7～9 章 s3、10 章起 s4、第 11 章封印崩毀後 s5；
 *             結局後：真結局 end_true、暴雨 end_storm、打碎寶珠 end_break、無名守護者回到 s1。
 *           ・裂縫脈動：s1～s4 沿主裂縫發光，越後面越亮。封印檢查開始時播修補光。
 *           ・碎裂：封印崩毀後第一次來後山，播一次碎裂（播放時藏起原石）。
 *           ・石燈籠：夜裡點亮。木札牆：可查看，真結局後多兩塊新木札。修補台：有封印檢查時擺在小雪旁。
 *           ・前景繩柱：畫在角色上方（右下角，不擋南口）。
 *           ・G.HILL.slots(ALT)：寶珠祭壇 v2 的 11 個玉槽與小雪鈴槽（173_jewels 用）。
 * 依賴    : 58_forge（後山節點）、63_text（G.XE）、12_anim（A.load／frameAt／draw）、20_npc（G.drawNpc）、147_hubview 的換圖手法。
 * 存檔    : flags.hillShat（看過碎裂）。
 */
G.MOD(1680, '182_hill', (function () {
  'use strict';
  const ID = 'hub_mountain', SC = G.SC, A = G.ANIM, ctx = G.ctx, F = () => (G.SAVE.data && G.SAVE.data.flags) || {};
  const STONE = [1180, 410], ALTAR = [1425, 388], LAMPS = [[950, 548], [1410, 548]], PLAQ = [735, 342], SHIME = [1290, 968];
  const now = () => performance.now(), Q = () => G.QST;
  /* ---------- 底圖：日／夜 ---------- */
  const night = G.HILLN = () => !!(F().dream4 || (G.MAPFX && G.MAPFX.tod()));
  const img0 = G.ASSET.img.bind(G.ASSET);
  G.ASSET.img = function (k, src) { if (k !== ID) return img0(k, src); const s = night() ? 'n' : 'd', im = G.IMG[ID];
    if (im && im._st !== s) { G.PACK.drop(im); delete G.IMG[ID]; }
    G.HILLN.cur = s === 'n' ? 'n' : '';   /* 現在載的是哪一張（48 分層資料照這個選） */
    return img0(k, s === 'n' ? 'a/m/' + ID + '_night_g.webp' : 'a/m/' + ID + '.webp').then(i => { i._st = s; if (s === 'n') i._lay = 1; return i; }); };
  const en0 = SC.enter; SC.enter = function (id, at) { if (id === ID) { const d = G.D.scenes[ID], im = G.IMG[ID]; if (d && d._ready && (!im || im._st !== (night() ? 'n' : 'd'))) d._ready = false; } return en0.call(this, id, at); };
  /* ---------- 封印石狀態 ---------- */
  function state() { const f = F(); if (f.endBreak) return 'end_break'; if (f.ending === 'true') return 'end_true'; if (f.ending === 'storm') return 'end_storm'; if (f.ending) return 's1';
    const q = Q(); if (q && q.isDone && q.isDone('c11_m3')) return 's5'; const c = (G.HUB && G.HUB.cur && G.HUB.cur()) || 1; return c >= 10 ? 's4' : c >= 7 ? 's3' : c >= 4 ? 's2' : 's1'; }
  const PULSE = { s1: [[336.9, 155.4], [319.3, 248.7], 0.35], s2: [[336.6, 155.2], [319.0, 249.9], 0.5], s3: [[348.6, 150.7], [342.7, 233.8], 0.7], s4: [[339.9, 161.0], [320.8, 230.0], 0.95] };
  /* ---------- 圖 ---------- */
  const IM = {}; function im(k) { let i = IM[k]; if (!i) { i = IM[k] = new Image(); i.src = 'a/p/objs/' + k + '.webp?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; }
  const OB = { altar: [192, 242, 225, 1.9], lamp: [192, 242, 223, 1.1], table: [192, 242, 225, 0.7], plaq: [192, 242, 212, 2.4], shime: [192, 242, 118, 1.25] };   // 半尺寸圖：根點 x、y、可見高、目標身高（成人＝1）
  const HS = y => 0.7 * G.HERO_H * SC.depth(y), stoneSc = y => 0.48 * HS(y) / 66;   // 成人可見身高≈0.7×HERO_H；stoneSc＝原尺寸 640 畫布的倍率（石身約 3 個人高）
  function blit(k, o, x, y, a) { const i = im(k); if (!i) return; const s = o[3] * HS(y) / o[2]; ctx.save(); if (a !== undefined) ctx.globalAlpha = a; ctx.drawImage(i, x - o[0] * s, y - o[1] * s, i.width * s, i.height * s); ctx.restore(); }
  const U = k => { const u = A.get(k); if (!u && !U[k]) { U[k] = 1; A.load(k).then(() => { U[k] = 0; }, () => { U[k] = 0; }); } return u; };
  let FX = null;   // { k:'mend'|'shatter', t0 }
  function drawStone(n) { const st = state(), sc = stoneSc(n.y), x = n.x, y = n.y, big = U('fx_seal_big');
    if (FX && FX.k === 'shatter' && big) { const r = big.act.shatter, t = now() - FX.t0; if (t < A.dur(r) + 400) { A.draw(big, A.frameAt(r, t), x, y, sc / 0.5, false); return; } FX = null; }
    const i = im('obj_seal_stone_' + st); if (i) { const s = sc * 2; ctx.drawImage(i, x - 160 * s, y - 270 * s, i.width * s, i.height * s); }
    const P = PULSE[st], pu = P && U('fx_seal_pulse');
    if (pu) { const mx = (P[0][0] + P[1][0]) / 2, my = (P[0][1] + P[1][1]) / 2, span = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), k = sc * span / 131;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; A.draw(pu, A.frameAt(pu.act.pulse, now() + n.hx), x + (mx - 320) * sc, y + (my - 540) * sc, k, false, P[2] * (0.75 + 0.25 * Math.sin(G.t * 0.06))); ctx.restore(); }
    if (FX && FX.k === 'mend' && big) { const r = big.act.mend, t = now() - FX.t0; if (t < A.dur(r)) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; A.draw(big, A.frameAt(r, t), x, y, sc / 0.5, false, 0.95); ctx.restore(); } else FX = null; } }
  function drawObj(n) { switch (n._hill) {
      case 'stone': return drawStone(n);
      case 'altar': return blit('obj_magatama_altar_v2', OB.altar, n.x, n.y, Math.min(1, n.t / 15));
      case 'lamp': return blit('obj_stone_lantern_' + (night() ? 'on' : 'off'), OB.lamp, n.x, n.y);
      case 'plaq': return blit('obj_miko_plaques_' + (F().ending === 'true' ? 'new' : 'old'), OB.plaq, n.x, n.y);
      case 'table': return (G.XE && (G.XE.pend() || G.XE.busy())) ? blit('obj_xue_mend_table', OB.table, n.x, n.y) : null; } }
  const dn0 = G.drawNpc; G.drawNpc = function (n) { if (!n || !n._hill) return dn0.apply(this, arguments); n.t = (n.t || 0) + 1; try { drawObj(n); } catch (x) { console.warn('hill', x); } };
  /* 前景繩柱：角色之上 */
  const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); if (SC.id === ID && G.mode === 'play') try { blit('obj_shimenawa_post_fg', OB.shime, SHIME[0], SHIME[1]); } catch (x) {} return r; };
  /* ---------- 擺放 ---------- */
  const mk = (k, p) => ({ objd: 'hill:' + k, _hill: k, x: p[0], y: p[1], name: '', t: 0, hx: Math.random() * 999 });
  function place(id) { G.NPC = G.NPC.filter(n => !n._hill || n._hill === 'altar'); if (id !== ID) return;
    const L = [mk('stone', STONE), mk('plaq', PLAQ), mk('lamp', LAMPS[0]), mk('lamp', LAMPS[1])], sp = xueSpot(); if (sp) L.push(mk('table', [sp[0] - 78, sp[1] + 6]));
    G.NPC.push(...L); U('fx_seal_pulse'); U('fx_seal_big'); }
  const xueSpot = () => { const n = SC.def && SC.def.nodes && SC.def.nodes.stone_stand; if (!n) return null; return (SC.snap && SC.snap(n[0] - 110, n[1] - 30, 'open', 120)) || [n[0] - 110, n[1] - 30]; };
  (function hk() { if (!G.STORY || !G.STORY.onEnter || !G.STORY.step) return G.WAIT(hk, 60); const e0 = G.STORY.onEnter.bind(G.STORY);
    G.STORY.onEnter = function (id) { const r = e0.apply(this, arguments); FX = null; place(id); G.STORY.later(25, () => { if (SC.id === id && !G.NPC.some(n => n._hill === 'stone')) place(id); }); return r; };
    let busy0 = false, tk = 0; const s0 = G.STORY.step.bind(G.STORY);
    G.STORY.step = function () { s0(); if (SC.id !== ID) { busy0 = false; return; }
      const b = !!(G.XE && G.XE.busy && G.XE.busy()); if (b && !busy0) G.STORY.later(30, () => { if (SC.id === ID && state() !== 's5') FX = { k: 'mend', t0: now() }; }); busy0 = b;
      if (++tk % 20 === 0 && state() === 's5' && !F().hillShat && !G.DLG.list && !FX && G.mode === 'play') { F().hillShat = 1; G.SAVE.markDirty(); FX = { k: 'shatter', t0: now() }; G.SC.shake = Math.max(G.SC.shake || 0, 6);
        G.STORY.later(110, () => G.UI.toast('封印石……碎了。')); }
      /* 木札牆查看 */
      const H = G.H; if ((!G.UI.near || G.UI.near.amb) && Math.hypot(H.x - PLAQ[0], (H.y - PLAQ[1] - 20) * 1.6) < 90) G.UI.near = { label: '巫女木札', kind: 'look', run: plaqTalk }; }; })();
  function plaqTalk() { const tr = F().ending === 'true';
    G.DLG.start(tr ? G.LN('182_hill.1')
      : G.LN('182_hill.2')); }
  /* ---------- 祭壇 v2 玉槽 ---------- */
  const SLOT = [[137.5, 285.9], [180.3, 248.0], [226.5, 220.2], [276.8, 195.3], [328.5, 183.8], [384.2, 171.9], [440.0, 183.3], [494.2, 197.3], [543.0, 220.7], [590.7, 247.6], [633.0, 286.4], [384.2, 93.2]];
  function slots(n) { const s = OB.altar[3] * HS(n.y) / OB.altar[2] / 2; return SLOT.map(p => [n.x + (p[0] - 384) * s, n.y + (p[1] - 484) * s, s]); }   // 原尺寸座標 → 世界
  G.HILL = { state, night, slots, ALTAR, STONE, play: k => { FX = { k, t0: now() }; }, U };
}));

/* ■ 184_carrier
 * 內容    : ・承載物（給 61_qwave 的 sp.carrier）：
 *             吵架的兩個人＝兩個攤販站在點上；第 12 章月下鳥居三點＝已加入的夥伴站在點旁（不看有沒有出戰，出戰中的人不重複生）。
 *           ・暫用物件（G.OBJX）：紙人五處、宵禁三處、夜市攤位、祭典攤位先用現有物件標出位置；正式圖（MAP_PROMPT_v7）到了再換。
 *           ・第 12 章：鳥居送行移到「全境動員」之後；鳥居台詞改看「已加入」而不是「出戰中」。
 *           ・第 3 章宴廳：三件證據都查完才由小雪判定是紙式神（先點哪件都一樣）。
 *           ・第 10 章：讓小雪自己回答，跟替她拒絕一樣算小雪的好感。
 *           ・第 4 章「三個雷脈閥」改名「守住壓雷符」；頭目戰後的收尾任務不再叫「○○　討伐」，改用下一步要做的事。
 *           ・時雨不再說「副本」；第 6 章道摩的名牌從「？？？」改成「道摩」。
 * 依賴    : 53_quest（Q.by／isDone）、61_qwave（sp.carrier）、63_text（slots）、89_obj／171_art2（G.OBJX）、87_story2（戰後任務）。
 */
G.MOD(1690, '184_carrier', (function () {
  'use strict';
  const F = G.FN.flags;
  const joined = id => !!(F()['join_' + id] || (id === 'shiro' && F().shiroJoin));
  const out = id => !!(G.PARTY && G.PARTY.list && G.PARTY.list.some(p => p.id === id));
  const NM = { shiro: '白丸', kuzuha: '葛葉', hayate: '颯', shion: '汐音', ibaraki: '茨木童子' };
  const cast = ids => () => ids.filter(id => joined(id) && !out(id)).map(id => NM[id]);
  /* ---------- 暫用物件：標籤 → 物件 ---------- */
  const TMP = [[/^米埠的米袋$/, 'pr:pr_deco:rice_cargo_static'], [/^布街的(黑布|布棚下)$/, 'pr:pr_deco:goods_cloth_static'], [/^(雨廊的屋簷|倉道的門縫|渡口的船頭)$/, 'obj_talisman_black'],
    [/^鬼族的烤魚攤$/, 'pr:pr_deco:offering_table_static'], [/^橋上的燈籠$/, 'img:obj_lantern_pole_on'], [/^撈金魚$/, 'pr:pr_deco:feed_bowl_static'], [/^蘋果糖$/, 'pr:pr_deco:offering_table_static'], [/^橋上的煙火$/, 'img:obj_festival_lanterns'],
    [/^供奉台$/, 'pr:pr_deco:offering_table_static'], [/^尋人告示$/, 'pr:pr_village:sign_village_idle']];   /* r3.395.0：第一章調查點補物件 */
  (function hkObj(n) { n = n || 0; if (!G.OBJX) { if (n < 300) return G.WAIT(() => hkObj(n + 1), 50); return; } const ox = G.OBJX;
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
    /* 第 4 章任務名 */
    by.c4_m3.title = '守住壓雷符'; by.c4_m3.desc = '在雷鳴高原守住壓雷符，再決定封井或改道。';
    /* 頭目戰後收尾任務：不叫「討伐」 */
    for (const q of Q.L) if (q.postBoss && q.silent && /　討伐$/.test(q.title || '')) { const s0 = q.steps && q.steps[0]; q.title = (s0 && s0.text) || q.title.replace(/　討伐$/, '之後'); }
  })();
  /* ---------- 第 10 章：小雪自己回答也算好感 ---------- */
  (function hkX(n) { n = n || 0; const Q = G.QST; if (!Q || !Q.xue || !Q.choice) { if (n < 400) setTimeout(() => hkX(n + 1), 50); return; } const x0 = Q.xue;
    Q.xue = function () { return x0.apply(this, arguments) + (Q.choice('c10_xue') === 'ask' ? 2 : 0); }; })();
}));
