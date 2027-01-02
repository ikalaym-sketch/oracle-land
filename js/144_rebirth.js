/* ==========================================================================
 * 神諭之地 — 144_rebirth.js
 * 版本    : r3.896.0  (2027-01-03)　修練與天命重新規劃：基礎、進階、輔助、身法、天命各 10 項，舊點數退回，巔峰每級多 1 點技能點；進階頁也有圓圈；跳過鍵只在說話時出現；回到標題的確認畫面修正
 * 舊版    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 說明    : 轉生、第二輪、古文、神諭之地記
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           1390　144_rebirth
 *           1770　192_kobun
 *           1790　194_ng2
 *           1800　195_book
 * ========================================================================== */

/* ■ 144_rebirth
 * 說明    : 平衡第 11 步：轉生（神社內殿・伊邪那美）。
 *           ・開放：任一難度通關後，神社出現「內殿」入口（hub_shrine_inner，Gemini 內殿圖 N_EXSH）；伊邪那美立於祭壇前（頭目圖待機動作）。
 *           ・轉生＝從序章重頭開始，可選同級或更高難度（只列已開放的）。
 *           ・一定保留：通關紀錄、轉生次數、設定；名物裝備（it.uq，放進背包）；隱藏夥伴（源賴光／建御雷／役小角，直接加入、資料保留）；
 *             頭目好感與禮物（入住頭目不保留，需照劇情重新入住）；故事夥伴的技能點全數變成下一輪的額外點數（PARTY.earned＋rb.pb）。
 *           ・可選繼承（第 1 次 2 項、第 2 次 3 項、第 3 次起全部）：等級與巔峰／技能與修練（技能點、武器熟練與招式、修練、天命、職業）／勾玉／錢與素材（含難度素材、妖玉、藥）。
 *           ・敵人等級：第二輪 +20、第三輪 +50、第四輪 +75、第五輪以後 +100（加在地圖等級），且不低於主角（139_foeai.lvOf）。
 *           ・流程：說明 → 勾選繼承 → 選難度 → 列出保留／失去 → 兩次確認 → 存檔後重新載入，回到標題「繼續旅程」即從序章開始。
 * 存檔    : save.rb = { n: 已轉生次數, pb: {夥伴: 額外技能點}, hist: [[時間, 難度, 繼承]] }。
 * 依賴    : 07_rpg（fresh／d）、49_party／51_party_grow（comp、earned）、73_diff（GDIFF.open／cleared）、26_boss（b_izanami 圖）、52_hub（marks／travel）、18_world（WORLD.meta）。
 */
G.MOD(1390, '144_rebirth', (function () {
  'use strict';
  const SC = G.SC, S = G.FN.save, F = G.FN.flags, say = G.FN.say, act = G.FN.act;
  const ID = 'hub_shrine_inner', HIDDEN = ['yorimitsu', 'takemikazuchi', 'enno'], RBB = [0, 20, 50, 75, 100];
  const rbN = () => (S().rb && S().rb.n) || 0;
  G.REBIRTH = { bonus: () => RBB[Math.min(4, rbN())], n: rbN, page: () => page() };
  /* 兩個記號：gameClear＝這一輪破關（轉生時清掉；外傳、守護之龍、後日談、結局後的台詞看這個）；everClear＝曾經破關（一直留著；內殿、難度、勾玉、天下爭霸、經驗不打折看這個） */
  G.EVER = () => !!(F().everClear || F().gameClear);
  /* 舊的轉生存檔：上一輪的 gameClear 被帶過來，外傳、守護之龍、後日談一開始就打開 → 改成 everClear；還沒真的開始的收回去，打過的進度留著 */
  function fixOld() { const s = S(), f = F(); if (f.gameClear && !f.everClear) f.everClear = 1; if (!rbN() || !f.gameClear || f.ending || f.end || f.boss_W_R12_06) return; delete f.gameClear; const Q = G.QST;
    if (f.xe_12 && !(G.HUB && G.HUB.done && G.HUB.done(12))) { delete f.xe_12; delete f.post_bye; }   /* 第 12 章後日談的「播過了」還回去 */
    for (const q of (Q && Q.L) || []) { const c = (s.qs || {})[q.id]; if (!c || c.done || c.s || c.k || c.got || !(q.ch >= 13 || /^(port_|cp_gd|hk|dr)/.test(q.id))) continue; let ok = true; try { ok = !q.need || !!q.need(); } catch (e) {} if (!ok) { delete s.qs[q.id]; if (G.RPG.d().track === q.id) G.RPG.d().track = null; } } G.SAVE.markDirty(); }
  const cleared = () => G.EVER() || [0, 1, 2, 3, 4].some(i => G.GDIFF && G.GDIFF.cleared && G.GDIFF.cleared(i));
  /* ---------- 夥伴額外技能點 ---------- */
  (function hkP() { const PY = G.PARTY; if (!PY || !PY.earned) return G.WAIT(hkP, 80); const e0 = PY.earned; PY.earned = id => e0(id) + (((S().rb || {}).pb || {})[id] || 0); })();
  /* ---------- 內殿場景 ---------- */
  const OUT = [[0, 499], [1672, 499], [1672, 743], [0, 743]];   // r3.169.0：ChatGPT 新內殿圖（地板 50% 起；只取上半段）
  function reg() { if (!G.D || !G.D.scenes || G.D.scenes[ID]) return; G.D.scenes[ID] = { name: '神社・內殿', w: 1672, h: 941, outer: OUT, obstacles: [], start: [120, 580], nodes: { west_arrival: [120, 580], center: [836, 600], altar: [836, 520] }, portals: [], safe: true, region: 'wind', lv: 1, foes: [], depth: [2.5, 3.0], moveK: 2.6, noSave: true };   /* r3.286.0：人物再放大約 25%（原本跟祭壇、燭台比太小）；走路速度跟著比例放大（原本畫面上走得很慢） */   /* r3.201.0：內殿的圖畫得比野外大（祭壇、燭台都是近景比例），人物放大約 2 倍才對得上 */   /* r3.169.0：新圖比例同野外圖 */
    if (G.WORLD && G.WORLD.meta) G.WORLD.meta[ID] = { safe: true, town: true, lv: 1, spawn: [0, 0], foes: [], mats: [] }; }
  const img0 = G.ASSET.img.bind(G.ASSET); G.ASSET.img = (k, src) => img0(k, k === ID ? 'a/m/N_EXSH.webp' : src);
  const boot0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => boot0().then(r => { try { reg(); } catch (e) { console.warn('rebirth reg', e); } return r; });
  /* ---------- 伊邪那美（祭壇前，頭目圖待機） ---------- */
  let IZ = null;
  function placeIz() { G.NPC = G.NPC.filter(n => !n._iz); IZ = null; if (SC.id !== ID) return; const n = { _iz: 1, name: '', label: '伊邪那美', x: 836, y: 530, t: 0 };   /* r3.205.0：label＝讓對話登場系統知道她已經在場，不要再走出第二個 */ IZ = n; G.NPC.push(n);
    Promise.resolve(G.BOSS && G.BOSS.load && G.BOSS.load('izanami')).catch(() => 0); }
  (function hkD() { if (!G.drawNpc) return G.WAIT(hkD, 60); const d0 = G.drawNpc; G.drawNpc = function (n) { if (!n || !n._iz) return d0.apply(this, arguments);
      const u = G.ANIM.get('b_izanami'), r = u && u.act.izanami_idle_right3q; if (!r) return; n.t++; const f = r.f[Math.floor(n.t / 10) % r.f.length], L = r.f.map(q => q[5]).sort((a, b) => a - b), vh = L[L.length >> 1] || 200, s = SC.depth(n.y), sc = G.HERO_H * 1.05 * s / vh, c = G.ctx;   /* r3.205.0：對位修好後恢復待機動畫（衣袖、頭髮會動，不再左右抖）；面向主角 */   /* r3.202.0：伊邪那美固定站姿（原本各格對位不齊，看起來一直抖）、縮到跟主角差不多高 */
      if (G.shE) G.shE(c, n.x, n.y, G.HERO_H * s * 0.35, G.HERO_H * s * 0.08, null, 0.25);
      G.ANIM.draw(u, f, n.x, n.y, sc, G.H.x < n.x, Math.min(1, n.t / 30)); }; })();
  /* ---------- 入口／出口／伊邪那美互動點 ---------- */
  function marks() { if (!G.HUB || !G.HUB.marks) return; const M = G.HUB.marks;
    if (SC.id === 'hub_shrine' && cleared() && !M.some(m => m.id === 'rb_in')) { const d = SC.def, c = (d.nodes || {}).hall_stand || (d.nodes || {}).center || d.start || [800, 575], p = (SC.snap && SC.snap(c[0], c[1] - 40, 'walk', 120)) || c;   /* r3.286.0：入口改到拜殿正中、參拜位置上方 */
      M.push({ id: 'rb_in', q: 1, x: p[0], y: p[1], label: '內殿', kind: 'look', main: false, run: () => G.HUB.travel(0, '你們推開內殿的門，空氣忽然冷了下來……', [], ID) }); }
    if (SC.id === ID) { if (!M.some(m => m.id === 'rb_out')) M.push({ id: 'rb_out', q: 1, x: 150, y: 580, label: '離開內殿', kind: 'look', main: false, run: () => G.HUB.travel(0, '', [], 'hub_shrine') });
      if (!M.some(m => m.id === 'rb_iz')) M.push({ id: 'rb_iz', q: 1, x: 836, y: 560, label: '伊邪那美', kind: 'talk', main: false, lh: 1.3, run: ritual }); } }
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY); let fx = null; G.STORY.onEnter = function (id) { if (fx !== G.SAVE.data) { fx = G.SAVE.data; try { fixOld(); } catch (e) { console.warn('rebirth fix', e); } } const r = en0(id); try { reg(); placeIz(); } catch (e) {} G.STORY.later(10, marks); return r; };
    const st0 = G.STORY.step.bind(G.STORY); let tk = 0; G.STORY.step = function () { st0(); if (++tk % 30 === 0) try { marks(); } catch (e) {} }; })();
  /* ======================= 轉生儀式 ======================= */
  const CAT = [['lv', '等級與巔峰'], ['skill', '技能與修練'], ['gem', '勾玉'], ['money', '錢與素材']];
  const quota = () => Math.min(CAT.length, 2 + rbN());
  const DN = () => (G.GDIFF || []).map ? G.GDIFF.map(x => x.n) : ['輕鬆', '普通', '困難', '修羅', '無間'];
  let SEL = null, DIF = 1;
  function fate() { const f = F(), e = f.ending;
    if (f.endBreak) return G.LN('144_rebirth.1');
    if (e === 'storm') return G.LN('144_rebirth.2');
    if (e === 'nameless') return G.LN('144_rebirth.3');
    if (e === 'true' && f.domaGave) return G.LN('144_rebirth.4');
    if (e === 'true') return G.LN('144_rebirth.5');
    return []; }
  function ritual() {
    /* r3.277.0：台詞重寫（伊邪那美＝第一個守珠者；轉生＝把時間的線捲回去，世界會忘記這一趟） */
    if (!cleared()) return G.DLG.start(G.LN('144_rebirth.6'));
    const met = rbN() > 0; SEL = new Set(); DIF = S().gdiff === undefined ? 1 : S().gdiff;
    G.DLG.start([say('izanami', met ? '……是你。黃泉很少有人記得回來的路。' : '你走進來了。這裡很久沒有活人的腳步聲。'),
      ...G.LN('144_rebirth.7'),
      ...fate(),   /* r3.284.0：依這一輪的結局，說不同的話；真結局且道摩存活才提示第二輪的契機 */
      ...G.LN('144_rebirth.8'),
      { choice: [{ label: '請把線捲回去', then: [act(() => G.STORY.later(1, page))] }, { label: '我還想留在這裡', then: G.LN('144_rebirth.9') }] }]); }
  /* r3.275.0：轉生頁（對話選「轉生」打開；按「轉生」再進最後確認對話） */
  const KEEP = ['走過的結局、設定', '名物裝備（放進背包）', '隱藏夥伴、妖怪的好感與禮物', '夥伴的技能點（下一輪變成額外點數）'];
  function page() { const IP = G.INKP; if (!SEL) { SEL = new Set(); DIF = S().gdiff === undefined ? 1 : S().gdiff; } if (!IP) return pick();   /* r3.827.0：水墨頁 */
    IP.open({ icon: 'memory', title: '轉生', host: 'izanami', pine: false, stat: () => ['現在', '第 ' + (rbN() + 1) + ' 輪'], draw(a) { const C = IP.C, z = a.z, q = quota(), dn = DN(), cur = S().gdiff === undefined ? 1 : S().gdiff, gap = 26 * z, lw = (a.w - gap) * .47, rx = a.x + lw + gap, rw = a.w - lw - gap, hy = Math.max(a.y + 14 * z, a.brush(a.x + 14 * z) - 2);
      let y = IP.head('一定會留下', a.x, hy, lw); const n = KEEP.length + CAT.length, hh = 27 * z * Math.max(1, G.FS0()), rh = Math.min(IP.rh(), (a.bot - y - hh - 16 * z) / n);
      const KT = KEEP.map(t => lw < 210 * z ? t.replace('夥伴的技能點（下一輪變成額外點數）', '夥伴技能點（變成額外點數）') : t), ks = IP.same(KT, lw - 24 * z, 12.5, 700, 9), cz = IP.same(CAT.map(q => q[1]), lw - 41 * z, 13, 900, 9);
      for (const t of KT) { IP.dia(a.x + 13 * z, y + rh / 2, 2.8 * z); IP.fit(t, a.x + 22 * z, y + rh / 2 + 1, lw - 24 * z, ks, C.ink, 'left', 700, 8); y += rh; }
      y = IP.head(lw < 210 * z ? '再帶走' : '再選幾樣帶走', a.x, y + 20 * z, lw, '已選 ' + SEL.size + '／' + q);
      CAT.forEach(([k, nm]) => { const on = SEL.has(k), cs = Math.min(15 * z, rh - 5); if (on) IP.brush('red', a.x + 2 * z, y + 1, lw - 6 * z, rh - 2, 20 * z, ''); const c = G.ctx; c.strokeStyle = on ? C.cream : C.sub; c.lineWidth = 1.2; c.strokeRect(a.x + 12 * z, y + (rh - cs) / 2, cs, cs); if (on) IP.txt('✓', a.x + 12 * z + cs / 2, y + rh / 2 + 1, 12, C.cream, 'center', 900);
        IP.fit(nm, a.x + 20 * z + cs, y + rh / 2 + 1, lw - cs - 26 * z, cz, on ? C.cream : C.ink, 'left', on ? 900 : 700); G.MENU.hits.push({ x: a.x, y, w: lw, h: rh, f: () => { if (SEL.has(k)) SEL.delete(k); else if (SEL.size < q) SEL.add(k); else G.UI.toast('最多選 ' + q + ' 項'); } }); y += rh; });
      y = IP.head('下一輪的難度', rx, a.y + 14 * z, rw); const items = dn.slice(0, 5).map((t, i) => ({ t, off: i < cur || (i !== cur && !(G.GDIFF && G.GDIFF.open && G.GDIFF.open(i))) }));
      y = IP.diff(rx, y, rw, 32 * z, items, DIF, i => { DIF = i; }) + 2 * z; y = IP.head('下一輪會變成', rx, y + 30 * z, rw);
      const lose = ['一般裝備'].concat(CAT.filter(([k]) => !SEL.has(k)).map(c => c[1])), rh2 = IP.rh() + 2 * z; const ix = rx + 14 * z, iw = rw - 24 * z; y = IP.row('從哪裡開始', '序章', ix, y, iw, rh2); y = IP.row('敵人等級', '+' + RBB[Math.min(4, rbN() + 1)], ix, y, iw, rh2, C.red);
      const bh = IP.BH(), by = a.bot - bh - 4 * z, bw = Math.min(rw, 170 * z); IP.txt('會失去', ix, y + rh2 / 2 + 1, 13, C.sub); const lx = ix + IP.wid('會失去', 13, 700) + 14 * z; let ls = 12.5; const wrapN = s => { G.ctx.font = '700 ' + s * G.FS() + 'px ' + G.FONT_S; return G.wrap(lose.join('、'), ix + iw - lx).length; }; while (ls > 8.5 && wrapN(ls) * ls * 1.36 * G.FS() > by - y - 5 * z) ls -= .5; IP.para(lose.join('、'), lx, y + 3 * z, ix + iw - lx, ls, C.ink, ls * 1.36);
      IP.btn(rx + (rw - bw) / 2, by, bw, bh, '轉生', () => { G.MENU.close(); G.STORY.later(1, confirm2); }, 'main'); } }); }
  function pick() { const q = quota(), left = q - SEL.size;
    G.DLG.start([say('izanami', '要帶走什麼？（還能選 ' + left + ' 項）'), { choice: CAT.map(([k, nm]) => ({ label: (SEL.has(k) ? '☑ ' : '☐ ') + nm, then: [act(() => { if (SEL.has(k)) SEL.delete(k); else if (SEL.size < q) SEL.add(k); else G.UI.toast('最多選 ' + q + ' 項'); G.STORY.later(1, pick); })] }))
      .concat([{ label: '下一步：選難度', then: [act(() => G.STORY.later(1, diff))] }, { label: '先不轉生', then: [] }]) }]); }
  function diff() { const dn = DN(), cur = S().gdiff === undefined ? 1 : S().gdiff, L = []; for (let i = cur; i <= 4; i++) if (i === cur || (G.GDIFF.open && G.GDIFF.open(i))) L.push(i);
    G.DLG.start([...G.LN('144_rebirth.10'), { choice: L.map(i => ({ label: dn[i] + (i === cur ? '（目前）' : ''), then: [act(() => { DIF = i; G.STORY.later(1, sum); })] })).concat([{ label: '返回', then: [act(() => G.STORY.later(1, pick))] }]) }]); }
  function sum() { const dn = DN(), keep = CAT.filter(([k]) => SEL.has(k)).map(c => c[1]), lose = CAT.filter(([k]) => !SEL.has(k)).map(c => c[1]);
    G.DLG.start([say('', '【保留】名物裝備、隱藏夥伴、頭目好感與禮物、夥伴技能點（轉成額外點數）' + (keep.length ? '、' + keep.join('、') : '')),
      say('', '【失去】主線與支線進度、章節、頭目紀錄、一般裝備、入住頭目' + (lose.length ? '、' + lose.join('、') : '') + '。'),
      say('', '難度：' + dn[DIF] + '　敵人等級 +' + RBB[Math.min(4, rbN() + 1)]),
      { choice: [{ label: '轉生', then: [act(() => G.STORY.later(1, confirm2))] }, { label: '重新選擇', then: [act(() => G.STORY.later(1, pick))] }, { label: '先不轉生', then: [] }] }]); }
  function confirm2() { G.DLG.start([...G.LN('144_rebirth.11'), { choice: [{ label: '閉上眼睛', then: [act(doRebirth)] }, { label: '再想一想', then: [act(() => G.STORY.later(1, page))] }] }]); }
  /* ---------- 執行 ---------- */
  function doRebirth() { let last = null; try { last = G.BOOK && G.BOOK.snap ? G.BOOK.snap() : null; } catch (e) { console.warn('book snap', e); }   /* r3.291.0：神諭之地記——記下這一輪 */
    const old = JSON.parse(JSON.stringify(S())), od = old.rpg || {}, PY = G.PARTY, pb = {};
    for (const id in (od.comp || {})) { if (HIDDEN.includes(id)) continue; try { pb[id] = PY && PY.earned ? PY.earned(id) : 0; } catch (e) {} }
    G.SAVE.newGame(); const s = S(); s.rpg = G.RPG.fresh(); const d = s.rpg, f = s.flags; f.tut9 = 0;   /* 轉生：不再從頭教一遍 */
    s.rb = { n: ((old.rb && old.rb.n) || 0) + 1, pb, hist: ((old.rb && old.rb.hist) || []).concat([[Date.now(), DIF, [...SEL]]]),
      hint: (old.rb && old.rb.hint) || (old.flags && old.flags.ending === 'true' && old.flags.domaGave) ? 1 : 0, ng2: (old.rb && old.rb.ng2) || 0, last: last || (old.rb && old.rb.last) || null };   /* r3.285.0：聽過伊邪那美的提示（第二輪隱藏線用） */
    s.gdiff = DIF; f.runMin = DIF; for (const k in (old.flags || {})) if (/^clear_/.test(k)) f[k] = old.flags[k]; f.everClear = 1;
    for (const id of HIDDEN) if (old.flags && old.flags['join_' + id]) { f['join_' + id] = 1; if (od.comp && od.comp[id]) d.comp[id] = od.comp[id]; }
    if (old.yaff) s.yaff = old.yaff; if (old.leon) s.leon = old.leon; if (old.ygift) s.ygift = old.ygift;
    const uq = (od.bag || []).concat(Object.values(od.eq || {})).filter(it => it && (it.uq || it.kzg)); d.bag = uq.slice(0, d.bagMax || 60);
    if (SEL.has('lv')) { d.lv = od.lv || 1; d.exp = od.exp || 0; d.pk = od.pk || 0; d.pp = od.pp || 0; }
    if (SEL.has('skill')) for (const k of ['sp', 'tsp', 'wp', 'wsk', 'wslot', 'train', 'fate', 'job']) if (od[k] !== undefined) d[k] = od[k];
    if (SEL.has('gem')) { if (od.mg) d.mg = od.mg; }
    if (SEL.has('money')) for (const k of ['gold', 'mats', 'dm', 'yg', 'cons']) if (od[k] !== undefined) d[k] = od[k];
    /* 第二輪起勾玉直接開放：129 canOpen 讀 G.EVER */
    d.uid = Math.max(d.uid || 2, od.uid || 2); G.SAVE.dirty = true; G.SAVE.flush();
    G.UI.banner('時間的線捲回去了', DN()[DIF]); setTimeout(() => { try { location.reload(); } catch (e) { G.toTitle && G.toTitle(); } }, 1600); }
  /* r3.119.1：內殿鏡頭拉遠（可視高度至少 75% 房間）並往上偏，祭壇與伊邪那美入鏡 */
  (function hkC() { if (!SC.camTarget || !SC.view || !SC.zoom) return G.WAIT(hkC, 60); const z0 = SC.zoom; SC.zoom = function () { const z = z0.apply(this, arguments); return SC.id === ID && SC.def ? Math.min(z, G.LH / (SC.def.h * 0.62)) : z; }; const ct0 = SC.camTarget.bind(SC); SC.camTarget = function () { const t = ct0(); if (SC.id !== ID || !SC.def || (SC.P3 && SC.P3.w > 0.002)) return t;   /* 遠近鏡頭本來就把主角放在畫面下方，不用再往上偏 */ const { vh } = SC.view();
      return { x: t.x, y: Math.max(vh / 2, Math.min(SC.def.h - vh / 2, t.y - vh * 0.28)) }; }; })();
  G.REBIRTH.ritual = ritual; G.REBIRTH.cleared = cleared; G.REBIRTH.ID = ID;
  G.REBIRTH._do = (sel, dif) => { SEL = new Set(sel); DIF = dif; doRebirth(); };
}));

/* ■ 192_kobun
 * 內容    : ・第一次把古文交給文也解讀之後（水閘古箱交給他，或第 3 章他來神社解讀符文），跟文也說話多一個選項「古約解析」。
 *           ・頁面：上方分頁「天之卷／人之卷／地之卷」（拿到補記、其他文字後才多出「補記」「旁卷」）。
 *             左：這一卷的句子（拿到的列出古文；還沒找到的顯示「這一段還沒找到」）；點一下看右邊。
 *             右：古文（大字）→ 文也的翻譯 → 文也的筆記（出處、他現在的理解）。翻譯會隨劇情進度改變。
 * 依賴    : 188_uiv2（openNpc／card／seg／zebra／more／plaque）、20_npc（onTalk）、53_quest（isDone）
 */
G.MOD(1770, '192_kobun', (function () {
  'use strict';
  const Q = G.QST, M = G.MENU; if (!Q || !M) return;
  const D = id => !!(Q.isDone && Q.isDone(id)), say = G.FN.say;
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
  function page() { const IP = G.INKP, vols = () => VOL.filter((v, i) => i < 3 || L.some(r => r[0] === v && has(r)));   /* r3.827.0：水墨頁，卷名改左邊分頁 */
    IP.open({ icon: 'study', title: '古約解析', stat: () => ['已讀', L.filter(has).length + '／' + L.length], tabs: () => vols().map((t, i) => ({ t, on: i === VI, f: () => { VI = i; SEL = 0; M.scroll.inkkb = 0; M.scroll.inkkr = 0; } })), draw(a) { const C = IP.C, z = a.z, U = M.ui, ctx = G.ctx, V = vols(); VI = Math.min(VI, V.length - 1);
      const vol = V[VI], R = L.filter(r => r[0] === vol), lw = a.w * .37, rx = a.x + lw + 24 * z, rw = a.w - lw - 24 * z, hy = Math.max(a.y + 14 * z, a.brush(a.x + 14 * z) - 2); SEL = Math.min(SEL, R.length - 1);
      const top = IP.head(vol, a.x, hy, lw, R.filter(has).length + '／' + R.length); IP.list('inkkb', a.x, top, lw, a.bot - top - 14 * z, R.map(r => has(r) ? { n: r[1].length > 9 ? r[1].slice(0, 9) + '…' : r[1] } : { n: '還沒找到', dim: 1 }), SEL, i => { SEL = i; M.scroll.inkkr = 0; });
      const r = R[SEL]; if (!r) return; const ok = has(r), B = ok ? [['', r[1], 18, 900, C.ink], ['文也的翻譯', r[3](), 14, 700, C.ink], ['文也的筆記', r[4](), 13, 700, C.sub]] : [['', '這一段還沒找到。……說不定在哪裡的舊箱子、舊書架上。', 14, 700, C.sub]], fs = G.FS();
      const lay = B.map(([hd, tx, sz, wt, col]) => { ctx.font = `${wt} ${sz * fs}px ${G.FONT_S}`; return { hd, L: G.wrap(tx, rw - 16 * z), sz, wt, col, lh: sz * 1.62 * fs }; }), hh = 27 * z * Math.max(1, G.FS0()), y0 = a.y + 40 * z, vh = a.bot - y0 - 6 * z;
      const tot = lay.reduce((n, b) => n + (b.hd ? hh : 0) + b.L.length * b.lh + 12 * z, 0), off = U.scrollArea('inkkr', rx - 8 * z, y0, rw + 8 * z, vh, tot); U.clip(rx - 8 * z, y0, rw + 12 * z, vh); let y = y0 + off;
      for (const b of lay) { if (b.hd) { IP.dia(rx + 5 * z, y + 10 * z, 3.6 * z); IP.txt(b.hd, rx + 14 * z, y + 11 * z, 13, C.red, 'left', 900); y += hh; } for (const t of b.L) { IP.txt(t, rx, y + b.lh / 2, b.sz, b.col, 'left', b.wt); y += b.lh; } y += 12 * z; }
      ctx.restore(); IP.more(rx + rw / 2, a.bot - 6 * z, -off + vh < tot - 14 * z); } }); }
  /* 文也：對話多一個選項 */
  function talk(n) { const chat = () => { const f = n.onTalk; delete n.onTalk; try { G.AMB.talk(n); } finally { n.onTalk = f; } };
    G.DLG.start([say('fumiya', L.filter(has).length > 1 ? '又找到新的字了？拿來我看看。' : '那卷古文，我還在一個字一個字對。'), { choice: [{ label: '古約解析', then: [{ do: () => G.STORY.later(1, page) }] }, { label: '聊天', then: [{ do: () => G.STORY.later(1, chat) }] }, { label: '離開', then: [] }] }]); }
  let tk = 0; (function hk() { if (!G.STORY || !G.STORY.step) return G.WAIT(hk, 80); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0();
      if (++tk % 30 || !open()) return; for (const n of G.NPC) if (n.u === 'n_fumiya' && !n.onTalk) n.onTalk = talk; }; })();
}));

/* ■ 194_ng2
 * 內容    : ・開啟：轉生紀錄有「聽過伊邪那美的提示」（144 rb.hint）＋這一輪擊敗大禍津日神 → 出雲大社最深處晴明站在殿前（不開打）。
 *             真結局且道摩存活、役小角在隊上、8 位夥伴心事全完成 → 晴明說出古冊的辦法，接下任務；缺哪一項就說哪一句提示。
 *           ・任務「雪的歸來」：
 *             1. 取回天之脈（形代御前的祕境）、地之脈（道反之大神・荒魂的祕境），準備真・三神器 3 件。
 *             2. 回出雲大社找晴明 → 說明取玉（取玉本身在下一段）。
 *           ・祕境頭目：任務進行中從試煉石進入祕境，先播對話，再打強化形態（血量 ×2.5、攻擊 ×1.4、身上一圈光、每 9 秒三處落光）。打贏取得該脈之力。
 *           ・真・三神器：砂狐（珍品屋）多一個分頁「神器喚醒」，身上有三神器就能用，不必接任務（砂狐的話寫在分頁裡，不另跳對話）；一件交 300 顆未淨化勾玉 → 名字加「真・」、詞綴數值 ×1.6。（r3.286.0 改叫「神器喚醒」）
 *           ・紙鶴（r3.286.0）：條件都到了，回到神社或城鎮時出雲飛來紙鶴，役小角（不在隊上就白丸）說晴明找你們。
 * 存檔    : flags.ng2_ten／ng2_chi（兩脈之力）、qs.ng2（任務）、物品 it.shin（真・）、rpg.mg.unN（未淨化勾玉，只當材料）
 * 依賴    : 53_quest、144_rebirth（rb.hint）、163_heart（HEART.L）、49_party（slots）、26_boss（start）、46_boss_hidden、28_trial、
 *           129_magatama（MAGA.data）、69_items（三神器 jingi）、193_storyfirst（HOLD）、UIV2、SHOP（xtabs／xpage）
 */
G.MOD(1790, '194_ng2', (function () {
  'use strict';
  const Q = G.QST, R = G.RPG, SC = G.SC; if (!Q || !R) return;
  const S = G.FN.save, F = G.FN.flags, dirty = G.FN.dirty;
  const say = G.FN.say, nar = text => ({ who: '', text });
  const QID = 'ng2', MAP = 'D_IZUMO_04', COST = 300;
  const NG2 = G.NG2 = {};

  /* ---------- 條件 ---------- */
  const hint = () => !!(S().rb && S().rb.hint);
  const clearRun = () => !!F().boss_W_R12_06;
  const trueDoma = () => F().ending === 'true' && !!F().domaGave;
  const hearts = () => { const H = G.HEART; return !!(H && H.L && H.L.every(h => Q.isDone(h.qid))); };
  const enno = () => { const P = G.PARTY, L = P && P.slots ? P.slots() : []; return (L || []).includes('enno'); };
  const qs = () => (S().qs || {})[QID] || null;
  const stepIs = n => { const x = qs(); return !!(x && !x.done && x.s === n); };
  NG2.cond = () => ({ hint: hint(), clear: clearRun(), trueDoma: trueDoma(), hearts: hearts(), enno: enno() });

  /* ---------- 三神器 ---------- */
  const JN = { akaorochi: '草薙劍', komakin: '八咫鏡', kinhannya: '八尺瓊勾玉' }, JK = Object.keys(JN);
  const jgOf = it => it && R.TPL[it.t] && R.TPL[it.t].jingi;
  const items = () => { const d = R.d(); if (!d) return []; return (d.bag || []).concat(Object.values(d.eq || {})).filter(jgOf); };
  NG2.own = () => items().length > 0;
  const shinSet = () => { const s = new Set(); for (const it of items()) if (it.shin) s.add(jgOf(it)); return s; };
  NG2.shinN = () => shinSet().size;
  const nm0 = R.name.bind(R); R.name = function (it) { const n = nm0(it); return it && it.shin && n.indexOf('真・') !== 0 ? '真・' + n : n; };
  /* r3.309.0：真・三神器的等級跟著主角（本級＋巔峰），每次重算能力時更新 */
  (function hkLv(n) { if (!R.recalc || !R.effLv) { if ((n || 0) < 400) setTimeout(() => hkLv((n || 0) + 1), 50); return; }
    /* r3.312.0：改由 179_eqgrow 負責（連詞條一起成長），這裡不再直接改等級 */ })();
  /* 未淨化勾玉：解封前掉的（un）＋解封後混著掉的（unN） */
  const MG = () => (G.MAGA && G.MAGA.data ? G.MAGA.data() : null);
  NG2.unN = () => { const m = MG(); return m ? (m.un || []).length + (m.unN || 0) : 0; };
  function spend(n) { const m = MG(); if (!m || NG2.unN() < n) return false; const a = Math.min(n, m.unN || 0); m.unN = (m.unN || 0) - a; n -= a; if (n > 0) m.un.splice(0, n); dirty(); return true; }
  /* 升級：這一種裡還沒升級、最強的那一件 */
  function target(k) { let best = null, bp = -1; for (const it of items()) { if (jgOf(it) !== k || it.shin) continue; const p = R.power ? R.power(it) : 0; if (p > bp) { bp = p; best = it; } } return best; }
  function upgrade(k) { const it = target(k); if (!it) return; if (!spend(COST)) { G.UI.toast('未淨化勾玉還差 ' + (COST - NG2.unN()) + ' 顆'); return; }
    it.shin = 1; it.aff = (it.aff || []).map(([a, v]) => [a, Math.round(v * 1.6 * 10) / 10]); R.recalc(); dirty();
    const all3 = NG2.shinN() >= 3 && Q.active && Q.active(QID);
    G.MENU.close(); G.STORY.later(2, () => G.DLG.start([...G.LN('194_ng2.1'), say('sagitsune', '好了。現在它叫「真・' + JN[k] + '」。' + (k === 'akaorochi' ? '別拿去砍柴。' : '別弄丟了。')),
      ...(all3 ? G.LN('194_ng2.2') : [])], () => G.UI.banner('真・' + JN[k], '神器沉睡的力量醒過來了'))); }
  NG2.X = { JN, JK, COST, has: k => items().some(it => jgOf(it) === k), done: k => shinSet().has(k), target, upgrade };   /* r3.827.0：給水墨研究頁（449）用 */
  /* 砂狐：珍品屋「神器喚醒」分頁 */
  (function hkS() { const SH = G.SHOP; if (!SH || !SH.xtabs) return G.WAIT(hkS, 80);
    const xt0 = SH.xtabs; SH.xtabs = ty => { const L = xt0 ? xt0(ty).slice() : []; if (ty === 'curio' && NG2.own() && !L.includes('神器喚醒')) L.push('神器喚醒'); return L; };
  })();

  /* ---------- 任務 ---------- */
  const st0 = { t: 'fn', map: '__ng2a', run: () => {} };
  Object.defineProperty(st0, 'text', { get: () => '取回天之脈、地之脈的力量，準備真・三神器（天之脈 ' + (F().ng2_ten ? '已取得' : '未取得') + '・地之脈 ' + (F().ng2_chi ? '已取得' : '未取得') + '・真・三神器 ' + NG2.shinN() + '／3）' });
  const SEI = { map: MAP, who: '安倍晴明' };   /* 每一步該去哪（53 guide0 的 aim） */
  st0.aim = () => (!F().ng2_ten ? { map: 'A_HID_KATASHIRO' } : !F().ng2_chi ? { map: 'A_HID_CHIGAESHI' } : { map: 'hub_city', who: '砂狐' });
  const st1 = { t: 'fn', map: '__ng2b', text: '回出雲大社最深處，找安倍晴明', run: () => {} };
  const st2 = { t: 'fn', map: '__ng2c', run: () => {} }; Object.defineProperty(st2, 'text', { get: () => '從看守者手上借回十一顆玉　' + ((qs() && qs().jw) || 0) + '／11' });
  const st3 = { t: 'fn', map: '__ng2d', text: '到神社後山，取回命玉和珠心', run: () => {} };
  const st4 = { t: 'fn', map: '__ng2e', text: '回出雲大社最深處，把寶珠交給晴明', run: () => {} };
  st1.aim = st4.aim = () => SEI; st3.aim = () => ({ map: 'hub_mountain', who: '道摩' });
  st2.aim = () => { const L = (NG2.GD || []).filter(g => !(F().ng2_jw || {})[g[0]]), g = L.find(k => NG2.mapOf(k[0]) === SC.id) || L[0]; return g ? { map: NG2.mapOf(g[0]), who: g[2] } : SEI; };
  Q.add({ id: QID, title: '雪的歸來', desc: '晴明說，有一個辦法，能讓禍津日永遠不再醒來。', need: () => false, steps: [st0, st1, st2, st3, st4] });

  /* ---------- 台詞 ---------- */
  const OPEN = () => G.LN('194_ng2.3');
  const REPORT = () => G.LN('194_ng2.4');
  function notYet() { const c = NG2.cond();
    if (!c.trueDoma) return G.LN('194_ng2.5');
    if (!c.enno) return G.LN('194_ng2.6');
    if (!c.hearts) return G.LN('194_ng2.7');
    return null; }
  function talk() { const x = qs();
    if (!x) { const no = notYet(); if (no) return G.DLG.start(no);
      return G.DLG.start(OPEN(), () => { Q.start(QID); dirty(); G.UI.banner('接下任務', '雪的歸來'); }); }
    if (x.done) return G.DLG.start(G.LN('194_ng2.8'));
    if (x.s === 0) { const miss = [], a = !F().ng2_ten, b = !F().ng2_chi, n = NG2.shinN();
      if (a || b) miss.push(a && b ? '兩處祕境的地脈之力' : a ? '天之脈（形代御前的祕境）' : '地之脈（道反之大神的祕境）'); if (n < 3) miss.push('真・三神器（還差 ' + (3 - n) + ' 件，找砂狐）');
      return G.DLG.start([say('seimei', '還差' + miss.join('，還有') + '。'), ...G.LN('194_ng2.9')]); }
    if (x.s === 1) return G.DLG.start(REPORT(), () => { Q.next(QID); dirty(); G.UI.banner('雪的歸來', '從看守者手上借回十一顆玉'); });
    if (x.s === 4 && NG2.ritual) return NG2.ritual();
    if (x.s === 3) return G.DLG.start(G.LN('194_ng2.10'));
    return G.DLG.start(G.LN('194_ng2.11')); }
  NG2.talk = talk;
  /* r3.286.0 紙鶴：條件都到了（役小角已入隊即可，不必在隊上），回到神社或城鎮時，出雲飛來一隻紙鶴（只來一次） */
  function crane() { const c = NG2.cond(); return c.hint && c.clear && c.trueDoma && c.hearts && !qs() && !F().ng2crane && !!(G.PARTY && G.PARTY.joined && G.PARTY.joined('enno')); }
  (function hkC() { if (!G.STORY || !G.STORY.step || !G.HEART) return G.WAIT(hkC, 80); const sp0 = G.STORY.step.bind(G.STORY); let tk = 0;
    G.STORY.step = function () { sp0(); if (++tk % 45 || G.mode !== 'play' || !G.HEART.safe || !G.HEART.safe() || G.DLG.active() || SC.trans || (G.MENU && G.MENU.open) || !crane()) return;
      F().ng2crane = 1; dirty(); const en = enno();
      G.DLG.start([...G.LN('194_ng2.12'),
        ...(en ? G.LN('194_ng2.13')
          : G.LN('194_ng2.14'))],
        () => G.UI.banner('出雲大社', '晴明在最深處等你們')); }; })();

  /* ---------- 出雲大社最深處：晴明站在殿前（不開打） ---------- */
  const hold = () => hint() && clearRun() && !(qs() && qs().done);
  NG2.hold = hold;
  (function hkH() { const SF = G.STORYFIRST; if (!SF || !SF.HOLD) return G.WAIT(hkH, 80); const h0 = SF.HOLD[MAP]; SF.HOLD[MAP] = () => !!((h0 && h0()) || hold()); })();
  /* 晴明在殿前等的時候，這張圖不刷野怪（對話時不會被打） */
  (function hkA() { if (!G.STORY || !G.STORY.autoSpawnOk) return G.WAIT(hkA, 80); const a0 = G.STORY.autoSpawnOk; G.STORY.autoSpawnOk = id => ((id === MAP && hold()) || (NG2.gHold && NG2.gHold(id))) ? false : a0(id); })();
  /* 劇情優先的頭目地圖：這一趟也不跑副本的精英波次（71 看 d.boss 決定要不要開波次，進圖這一刻先拿掉、進完再放回） */
  (function hkW() { const WD = G.WORLD, SF = G.STORYFIRST; if (!WD || !WD.onEnter || !SF) return G.WAIT(hkW, 80); const e0 = WD.onEnter.bind(WD);
    WD.onEnter = function (id) { const d = G.D.scenes[id]; if (!d || !d.dungeon || !d.boss || !SF.held(id)) return e0(id); const b = d.boss; d.boss = null; try { return e0(id); } finally { d.boss = b; } }; })();
  let stat = null;
  function put() { if (SC.id !== MAP || !hold()) return; if (stat && G.NPC.includes(stat)) return; if (G.NPC.some(n => n.name === '安倍晴明')) return;
    const d = SC.def, c = (d.nodes && d.nodes.center) || [d.w / 2, d.h / 2], p = (SC.snap && SC.snap(c[0] + 120, c[1], 'open', 160)) || [c[0] + 120, c[1]];
    stat = { anim: 'b_seimei', hk: 1.0, nat: 1, name: '安倍晴明', pid: 'seimei', x: p[0], y: p[1], face: -1, _jw: 1, _ng2: 1 }; G.NPC.push(stat);
    const o = stat; Promise.resolve(G.ANIM.load('b_seimei')).then(u => { if (!u || !u.act) return; const c = Object.keys(u.act).find(n => /idle/.test(n) && /left|right|3q/.test(n)) || Object.keys(u.act).find(n => /idle|stand|wait/.test(n)) || Object.keys(u.act)[0]; o.clip = u.act[c]; o.u = u; }, () => 0); }
  (function hkE() { if (!G.STORY || !G.STORY.onEnter || !G.STORY.step) return G.WAIT(hkE, 80);
    const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0(id); stat = null; if (id === MAP) G.STORY.later(40, put); return r; };
    const sp0 = G.STORY.step.bind(G.STORY); let tk = 0; G.STORY.step = function () { sp0(); tk++;
      if (SC.id === MAP && G.mode === 'play') { if (tk % 30 === 0) put(); const n = G.NPC.find(o => o.name === '安倍晴明'); const hw = Q.active && Q.active('hw5');
        if (n && !hw && hold() && Math.hypot(G.H.x - n.x, (G.H.y - n.y) * 1.6) < 110 && !(G.UI.near && G.UI.near.label === '安倍晴明')) G.UI.near = { label: '安倍晴明', own: n, kind: 'talk', run: talk }; }
      if (tk % 60 === 0 && stepIs(0) && F().ng2_ten && F().ng2_chi && NG2.shinN() >= 3 && G.mode === 'play' && !G.DLG.active()) { Q.next(QID); dirty(); G.UI.banner('雪的歸來', '兩脈之力和真・三神器都齊了。回出雲大社找晴明'); } }; })();

  /* ---------- 祕境：強化形態 ---------- */
  const NEED = { h_katashiro: ['ten', 'A_HID_KATASHIRO', '天之地脈之力', '255,230,150'], h_chigaeshi: ['chi', 'A_HID_CHIGAESHI', '地之地脈之力', '230,120,80'] };
  const PRE = { ten: () => G.LN('194_ng2.15'),
    chi: () => G.LN('194_ng2.16') };
  const POST = { ten: () => G.LN('194_ng2.17'),
    chi: () => G.LN('194_ng2.18') };
  const want = id => { const n = NEED[id]; return n && stepIs(0) && !F()['ng2_' + n[0]] && SC.id === n[1]; };
  (function hkB() { const B = G.BOSS; if (!B || !B.start || !B.DEF || !B.DEF.h_katashiro) return G.WAIT(hkB, 100); const s0 = B.start, A = B.api;
    B.start = function (id, o) { if (!want(id)) return s0.apply(this, arguments); o = o || {}; const n = NEED[id], k = n[0];
      if (!o._ng2) { const map = SC.id, args = [id, Object.assign({}, o, { _ng2: 1 })]; G.DLG.start(PRE[k](), () => { if (SC.id === map) B.start.apply(B, args); }); return null; }
      const w0 = o.onWin, enc = s0.call(this, id, Object.assign({}, o, { sub: '祕境・強化形態', onWin: () => { try { w0 && w0(); } catch (x) { console.warn(x); } gain(k, n[2]); } }));
      if (enc) { enc.ng2 = n; enc.name = (id === 'h_chigaeshi' ? '荒魂' : B.DEF[id].name) + '・祕境'; for (const u of enc.units) { u.hp = u.hpMax = Math.round(u.hpMax * 2.5); u.atk = Math.round(u.atk * 1.4); } G.UI.banner(enc.name, '祕境・強化形態'); }
      return enc; };
    for (const id in NEED) { const D = B.DEF[id], dr0 = D.director, du0 = D.drawUnder;
      D.director = function (enc) { dr0 && dr0.call(this, enc); if (!enc.ng2) return; const e = enc.units[0], v = enc.v; if (!e || e.st === 'dead') return;
        v.ngT = (v.ngT || A.S(6)) - 1; v.ngQ = v.ngQ || [];
        if (v.ngT <= 0) { v.ngT = A.S(9); const H = G.BTGT || G.H, r = A.HH() * 1.0; for (let i = 0; i < 3; i++) { const a = i * 2.094 + Math.random(), x = H.x + (i ? Math.cos(a) * A.HH() * 1.4 : 0), y = H.y + (i ? Math.sin(a) * A.HH() * 0.6 : 0);
            A.circle(x, y, r, A.S(1.1), enc.ng2[3]); v.ngQ.push({ x, y, r, t: A.S(1.1) }); } }
        v.ngQ = v.ngQ.filter(q => { if (--q.t > 0) return true; if (A.inCircle(q.x, q.y, q.r)) A.hit(e, 1.1); return false; }); };
      D.drawUnder = function (enc) { if (enc.ng2) { const e = enc.units[0], ctx = G.ctx; if (e && e.st !== 'dead') { const t = G.t * 0.06, a = 0.55 + 0.15 * Math.sin(t), R0 = A.HH() * 1.8;
          ctx.save(); ctx.translate(e.x, e.y); ctx.scale(1, 0.35); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R0); g.addColorStop(0, `rgba(${enc.ng2[3]},${a})`); g.addColorStop(1, `rgba(${enc.ng2[3]},0)`);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R0, 0, 6.283); ctx.fill(); ctx.restore();
          ctx.save(); ctx.fillStyle = `rgba(${enc.ng2[3]},.75)`; for (let i = 0; i < 6; i++) { const ph = (G.t * 0.7 + i * 37) % 90, px = e.x + Math.cos(i * 1.7) * A.HH() * 0.7; ctx.globalAlpha = 1 - ph / 90; ctx.beginPath(); ctx.arc(px, e.y - ph * 1.4, 2.5, 0, 6.283); ctx.fill(); } ctx.restore(); } }
        return du0 && du0.call(this, enc); }; } })();
  function gain(k, name) { F()['ng2_' + k] = 1; dirty(); G.STORY.later(60, () => G.DLG.start(POST[k](), () => G.UI.banner('取得　' + name, '雪的歸來'))); }
  /* ================= r3.287.0　第 2 段：借回十一顆玉、後山的命玉與珠心 =================
   * ・看守者站在各章頭目圖（頭目圖集待機站像；八絃用路人圖），進圖不開打（193 HOLD），走近對話 → 精英波次（第 1～4 顆 3 波、5～8 顆 5 波、9～11 顆 7 波）→ 交玉。
   * ・任務第 3、4 步期間：所有生成的妖怪都是精英，血量 ×2、攻擊 ×1.5（照原本難度算完之後；不加數量）。
   * ・後山：道摩坐在封印石前等，對話 → 7 波 → 取出命玉和珠心 → 回出雲。 */
  const PN = { shion: '汐音', kuzuha: '葛葉', hayate: '颯', ibaraki: '茨木童子', yorimitsu: '源賴光', takemikazuchi: '建御雷', enno: '役小角' };
  const GD = G.DATA['194_ng2'].GD;
  const PC = [['shion', '還剩 N 顆。……海邊的風，好像也安靜了一點。'], ['kuzuha', '每拿一顆，背上的東西就重一點。不是玉，是大家的心意吧。'], ['hayate', '下一個！快快快！'],
    ['ibaraki', '鬼族的那顆，我會盯著還回去。'], ['yorimitsu', '精英越來越多了。別大意。'], ['takemikazuchi', '雷玉在叫。它也想回家。'], ['enno', '再撐一下。陣那邊，晴明已經在等了。']];
  const mapOf = c => G.HUB && G.HUB.bossOf ? G.HUB.bossOf(c) : null;
  const took = () => F().ng2_jw || (F().ng2_jw = {});
  const nTook = () => Object.keys(took()).length;
  const fieldOn = () => stepIs(2) || stepIs(3);
  NG2.gHold = id => (stepIs(2) && GD.some(g => mapOf(g[0]) === id && !took()[g[0]])) || (stepIs(3) && id === 'hub_mountain');   /* 看守者在等的時候，這張圖不刷野怪 */
  NG2.GD = GD; NG2.mapOf = mapOf;
  /* 進圖不開打：看守者所在的頭目圖（還沒借到玉時） */
  (function hkH2() { const SF = G.STORYFIRST; if (!SF || !SF.HOLD || !G.HUB || !G.HUB.bossOf) return G.WAIT(hkH2, 80);
    for (const g of GD) { const m = mapOf(g[0]); if (!m) continue; const h0 = SF.HOLD[m]; SF.HOLD[m] = () => !!((h0 && h0()) || (stepIs(2) && !took()[g[0]])); }
    const h1 = SF.HOLD.hub_mountain; SF.HOLD.hub_mountain = () => !!((h1 && h1()) || stepIs(3)); })();
  /* 取玉期間：野外妖怪全是精英，血量 ×2、攻擊 ×1.5 */
  (function hkO() { if (!G.spawnOni) return G.WAIT(hkO, 80); const so0 = G.spawnOni; let told = 0;
    G.spawnOni = function () { const e = so0.apply(this, arguments); try { if (e && fieldOn() && !e.bb && !e.boss && !e.ally && !e._ng2) { e._ng2 = 1; e.hp = e.hpMax = Math.round(e.hpMax * 2); e.atk = Math.round(e.atk * 1.5); if (!e.elite) { e.elite = '精英'; e.ratio = (e.ratio || 1) * 1.08; } } } catch (x) {} return e; };
    const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0(id); if (fieldOn() && !told && !(G.D.scenes[id] || {}).safe) { told = 1; G.STORY.later(60, () => G.UI.toast('玉離開了地脈……這一帶的妖怪變兇了')); } return r; }; })();
  /* 站像：頭目圖集待機（看守者）、路人圖（八絃） */
  function stand(name, look, x, y) { if (G.NPC.some(o => o.name === name && o.x > -999)) return; const ST = G.STAGE, f = ST && ST.find && ST.find(look || name); if (!f) { console.warn('ng2 stand: no sprite', name); return; }
    const p = (SC.snap && SC.snap(x, y, 'walk', 160)) || [x, y];
    if (f.k === 'amb' && G.AMB) { G.AMB.add(f.u, p[0], p[1], { name, hold: true, pace: 1, px: p[0], py: p[1] }).then(n => { if (n) { n.face = G.H.x < n.x ? -1 : 1; n._ng2 = 1; } }); return; }
    const key = f.key && f.key(); if (!key) return; const o = { anim: key, hk: f.hk || 1.1, nat: f.nat || 1, name, x: p[0], y: p[1], face: G.H.x < p[0] ? -1 : 1, _ng2: 1 }; G.NPC.push(o);
    Promise.resolve(G.ANIM.load(key)).then(u => { if (!u || !u.act) return; const ks = Object.keys(u.act), c = (f.cn && u.act[f.cn] && f.cn) || ks.filter(k => /idle/.test(k) && !/arm|fx|shadow|tail|_to_|sustain|aura/.test(k)).sort((a, b) => a.length - b.length)[0] || ks[0]; o.clip = u.act[c]; o.u = u; }, () => 0); }
  NG2.stand = stand;
  const gAt = () => { const d = SC.def, n = d.nodes || {}; return n.center || n.engagement_floor || d.start || [d.w / 2, d.h / 2]; };
  const gHere = () => stepIs(2) ? GD.find(g => mapOf(g[0]) === SC.id) : null;
  function putG() { const g = gHere(); if (!g) return; const c = gAt(); stand(g[2], g[3], c[0] + 120, c[1]); }
  const busy = () => G.DLG.active() || (G.HW && G.HW.fight) || SC.trans || (G.MENU && G.MENU.open);
  const sayP = (pid, t) => say(PN[pid], t.replace('N', String(11 - nTook())));
  function pc() { const L = G.PARTY && G.PARTY.slots ? G.PARTY.slots() : [], i = nTook(); if (i >= 11) return G.LN('194_ng2.19');
    const cand = PC.filter(([id]) => (L || []).includes(id)); if (!cand.length) return []; const [id, t] = cand[i % cand.length]; return [sayP(id, t)]; }
  function wavesN() { const k = nTook() + 1; return k <= 4 ? 3 : k <= 8 ? 5 : 7; }
  function foes() { const m = (G.WORLD && G.WORLD.meta && G.WORLD.meta[SC.id]) || {}, L = (m.foes || SC.def.foes || []).filter(t => !G.ENEMY_IDX || G.ENEMY_IDX[t]); return L.length ? L : ['akaoni']; }
  function fight(title, n, from, onWin) { const F0 = foes(), W = []; for (let i = 0; i < n; i++) W.push({ t: F0, n: 4 + Math.min(2, Math.floor(i / 2)), elite: '精英', eliteT: F0[i % F0.length], eliteK: 2 });
    G.HW.startFight({ map: SC.id, title, sub: '擊退 ' + n + ' 波精英', from, waves: W, onWin }); }
  function talkG(g) { if (busy()) return; const [ch, jn, who] = g; if (took()[ch]) return G.DLG.start([say(who, g[6])]);
    G.DLG.start([...g[4].map(t => /^（/.test(t) ? nar(t) : say(who, t)), /^（/.test(g[5]) ? nar(g[5]) : say(who, g[5]), nar('（' + jn + '離開地脈的那一刻，四周的妖氣一下子濃了起來。）')], () => {
      const c = gAt(), H = G.H, from = [[c[0] - 260, c[1] + 30], [c[0] + 380, c[1] - 20], [H.x - 300, H.y + 40], [H.x + 300, H.y - 30]].map(p => (SC.snap && SC.snap(p[0], p[1], 'walk', 200)) || p);
      fight('借回' + jn, wavesN(), from, () => { took()[ch] = 1; const x = qs(); if (x) x.jw = nTook(); dirty();
        G.DLG.start([/^（/.test(g[6]) ? nar(g[6]) : say(who, g[6]), nar('（取得「' + jn + '」。）'), ...pc()], () => { G.UI.banner('取得　' + jn, '十一顆玉　' + nTook() + '／11');
          if (nTook() >= 11) G.STORY.later(30, () => G.DLG.start(G.LN('194_ng2.20'), () => { if (stepIs(2)) { Q.next(QID); dirty(); G.UI.banner('雪的歸來', '到神社後山，取回命玉和珠心'); } })); }); }); }); }
  /* 後山：道摩、命玉與珠心 */
  const MT = () => { const n = (SC.def.nodes || {}); return n.center || [1000, 420]; };
  function putD() { if (SC.id !== 'hub_mountain' || !stepIs(3)) return; const c = MT(); stand('道摩', null, c[0] - 90, c[1] + 40); }
  function talkD() { if (busy()) return;
    G.DLG.start(G.LN('194_ng2.21'), () => {
      const c = MT(), from = [[c[0] - 420, c[1] + 300], [c[0] + 200, c[1] + 420], [c[0] - 200, c[1] + 120]].map(p => (SC.snap && SC.snap(p[0], p[1], 'walk', 220)) || p);
      const keep = SC.def.foes; SC.def.foes = ['yomigun', 'shikome', 'skel']; fight('守住封印石', 7, from, () => { SC.def.foes = keep; F().ng2_core = 1; dirty();
        G.DLG.start(G.LN('194_ng2.22'), () => { if (stepIs(3)) { Q.next(QID); dirty(); G.UI.banner('雪的歸來', '回出雲大社最深處，把寶珠交給晴明'); } }); });
      SC.def.foes = keep; }); }
  NG2.talkG = talkG; NG2.talkD = talkD;
  (function hkE2() { if (!G.STORY || !G.STORY.onEnter || !G.STORY.step || !G.HW) return G.WAIT(hkE2, 80);
    const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0(id); G.STORY.later(40, () => { if (SC.id === id) { putG(); putD(); } }); G.STORY.later(120, () => { if (SC.id === id) { putG(); putD(); } }); return r; };
    const sp0 = G.STORY.step.bind(G.STORY); let tk = 0; G.STORY.step = function () { sp0(); ++tk; if (G.mode !== 'play') return; if (tk % 60 === 0) { putG(); putD(); }
      const near = (nm, f) => { const n = G.NPC.find(o => o.name === nm && o.x > -999); if (n && Math.hypot(G.H.x - n.x, (G.H.y - n.y) * 1.6) < 120 && !(G.UI.near && G.UI.near.label === nm)) G.UI.near = { label: nm, own: n, kind: 'talk', run: f }; };
      const g = gHere(); if (g && !(G.HW && G.HW.fight)) near(g[2], () => talkG(g));
      if (SC.id === 'hub_mountain' && stepIs(3) && !(G.HW && G.HW.fight)) near('道摩', talkD); }; })();
  /* ================= r3.288.0　第 3 段：出雲布陣、禍津日決戰、三神器、回憶、雪的歸來、快樂結局 =================
   * ・決戰：大禍津日神（38）血量 ×10；第一段鎖在一半 → 半血對話、道摩以友軍加入 → 回滿血進第二段；第二段 70％／30％ 各叫出一次形代御前、荒魂的影子（血量 ×0.5）；
   *   全程每 20 秒冒一隻精英（同時最多 2 隻）。道摩血量見底時說一句、回滿（不會死）。
   * ・戰後：6 句 → 合珠 → 三神器光柱 → 泛黃回憶（後山，只有雪；主角、夥伴、路人都不畫）→ 回到出雲，光柱裡的雪 → 約 30 句 → 結局旁白 → 回神社。
   * ・雪（三百年前）的圖還沒到：先用小雪的圖代替；道滿用道摩的圖。 */
  const sayL = L => [].concat(...L.map(([w, t, pid, fn]) => { const x = w ? Object.assign(say(w, t), pid ? { pid } : {}) : nar(t); return fn ? [x, { do: fn }] : [x]; }));
  let mem = 0, pill = 0;
  NG2.memOn = () => mem;
  (function hkV() { if (!G.drawHero || !G.drawNpc || !G.PARTY || !G.PARTY.draw || !G.drawWorld) return G.WAIT(hkV, 80);
    const dh0 = G.drawHero; G.drawHero = function () { if (mem) return; return dh0.apply(this, arguments); };
    const dn0 = G.drawNpc; G.drawNpc = function (n) { if (mem && !(n && n._mem)) return; if (n && n._cl) { const k = G.DLG.active() && G.DLG.who === n.name && n._cl.talk ? 'talk' : (n._pose || 'idle'); n.clip = n._cl[k] || n._cl.idle; } return dn0.apply(this, arguments); };
    const pd0 = G.PARTY.draw; G.PARTY.draw = function () { if (mem) return; return pd0.apply(this, arguments); };
    const dw0 = G.drawWorld; G.drawWorld = function () { const r = dw0.apply(this, arguments), c = G.ctx;   /* 畫在世界之後、介面與對話框之前（對話中也看得到） */
      if (pill > 0) { pill--; const a = Math.min(1, pill / 40) * 0.85, x = G.LW / 2, g = c.createLinearGradient(x - 90, 0, x + 90, 0); g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(0.5, `rgba(255,246,220,${a})`); g.addColorStop(1, 'rgba(255,240,200,0)');
        c.save(); c.fillStyle = g; c.fillRect(x - 90, 0, 180, G.LH); c.fillStyle = `rgba(255,236,190,${a * 0.25})`; c.fillRect(0, 0, G.LW, G.LH); c.restore(); }
      if (mem) { c.save(); c.globalCompositeOperation = 'color'; c.fillStyle = 'rgba(150,110,60,.85)'; c.fillRect(0, 0, G.LW, G.LH); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(235,205,160,.55)'; c.fillRect(0, 0, G.LW, G.LH); c.restore(); }
      return r; }; })();
  /* r3.290.0：劇情插畫（a/end/ng2_0N.webp）：全畫面淡入、慢慢推近、下方一句旁白；點一下或 6 秒後繼續（播放時遊戲暫停） */
  let cg = null, orbit = 0, rit = 0;
  const CGK = k => 'cg_' + k; ['ng2_01', 'ng2_02', 'ng2_03', 'ng2_04'].forEach(k => { NG2['_pre_' + k] = () => { if (!G.IMG[CGK(k)]) G.ASSET.img(CGK(k), 'a/end/' + k + '.webp?v=' + G.VER).catch(() => 0); }; });
  function showCG(k, cap, cb) { NG2['_pre_' + k](); cg = { k, cap, cb, t: 0 }; }
  NG2.showCG = showCG;
  NG2.cgOn = () => !!cg; NG2._mem2 = () => memory2(); NG2._orbit = v => { orbit = v; }; NG2._yuki = (x, y, e) => yuki(x, y, e); NG2._doman = (x, y, e) => doman(x, y, e); NG2.cgEnd = () => cgEnd();
  const cgEnd = () => { const c = cg; cg = null; if (c && c.cb) G.STORY.later(10, c.cb); };
  (function hkCG() { if (!G.step || !G.render || !G.UI) return G.WAIT(hkCG, 50); const st0 = G.step; G.step = function () { if (!cg || G.mode !== 'play') return st0.apply(this, arguments); G.UI.step(); if (++cg.t > 420) cgEnd(); };
    const rd0 = G.render; G.render = function () { const r = rd0.apply(this, arguments); if (!cg) return r; const c = G.ctx, im = G.IMG[CGK(cg.k)], a = Math.min(1, cg.t / 40, Math.max(0, (420 - cg.t) / 40));
      c.save(); c.fillStyle = `rgba(0,0,0,${Math.min(1, cg.t / 20)})`; c.fillRect(0, 0, G.LW, G.LH);
      if (im && im.width) { const s = Math.max(G.LW / im.width, G.LH / im.height) * (1 + cg.t / 420 * 0.04), w = im.width * s, h = im.height * s; c.globalAlpha = a; c.drawImage(im, (G.LW - w) / 2, (G.LH - h) / 2, w, h); }
      if (cg.cap) { c.globalAlpha = Math.max(0, Math.min(1, (cg.t - 30) / 30, (420 - cg.t) / 40)); const g = c.createLinearGradient(0, G.LH * 0.62, 0, G.LH); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.78)'); c.fillStyle = g; c.fillRect(0, G.LH * 0.62, G.LW, G.LH * 0.38);
        c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = 12; ctxWrap(cg.cap).forEach((l, i, L) => G.txt(l, G.LW / 2, G.LH - 40 - G.SAFE.b - (L.length - 1 - i) * 24 * G.FS(), 15, '#f3e7c8', 'center', G.FONT_S, 700)); }
      c.globalAlpha = 1; c.shadowBlur = 0; G.txt('點一下：繼續', G.LW - 14 - G.SAFE.r, G.LH - 14 - G.SAFE.b, 10, 'rgba(243,231,200,.45)', 'right', G.FONT, 600); c.restore(); return r; };
    const tap = () => { if (cg && cg.t > 40) cgEnd(); }; window.addEventListener('pointerdown', tap, true); window.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') tap(); }); })();
  const ctxWrap = t => { G.ctx.font = `700 ${15 * G.FS()}px ${G.FONT_S}`; return G.wrap(t, G.LW - 80); };
  /* r3.290.0：寶珠與三神器浮在陣中央（合珠之後到光柱）；寶珠上下浮、三神器繞著轉 */
  const OIM = {}; const oimg = k => OIM[k] || (OIM[k] = Object.assign(new Image(), { src: 'a/p/objs/' + k + '.webp?v=' + G.VER }));
  (function hkOr() { if (!G.drawLoot) return G.WAIT(hkOr, 50); const dl0 = G.drawLoot; G.drawLoot = function () { dl0.apply(this, arguments); if (!orbit || SC.id !== MAP) return; const c = G.ctx, d = SC.def, ct = (d.nodes && d.nodes.center) || [d.w / 2, d.h / 2], s = SC.depth(ct[1]), HHs = G.HERO_H * s, t = G.t;
      const cx = ct[0] + 40, gy = ct[1] - 10, cy = gy - HHs * 1.25 + Math.sin(t * 0.05) * HHs * 0.05; const img = (k, x, y, sc, a) => { const im = oimg(k); if (!im.complete || !im.naturalWidth) return; const w = im.naturalWidth * sc, h = im.naturalHeight * sc; c.globalAlpha = a; c.drawImage(im, x - w / 2, y - h / 2, w, h); c.globalAlpha = 1; };
      c.save(); const g = c.createRadialGradient(cx, cy, 0, cx, cy, HHs * 0.9); g.addColorStop(0, 'rgba(255,240,190,.55)'); g.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = g; c.fillRect(cx - HHs, cy - HHs, HHs * 2, HHs * 2);
      const L = ['obj_jingi_float_kusanagi', 'obj_jingi_float_yata', 'obj_jingi_float_yasakani'].map((k, i) => { const a = t * 0.025 + i * 2.094; return [k, Math.sin(a), Math.cos(a)]; }).sort((p, q) => p[2] - q[2]);
      for (const [k, sx, z] of L) if (z < 0) img(k, cx + sx * HHs * 1.1, cy + z * HHs * 0.18, HHs / 256 * 0.9, 0.75);
      img('obj_hoju_whole', cx, cy, HHs / 256, 1);
      for (const [k, sx, z] of L) if (z >= 0) img(k, cx + sx * HHs * 1.1, cy + z * HHs * 0.18, HHs / 256, 1); c.restore(); }; })();
  /* 換圖後再做事 */
  function goMap(id, at, cb) { G.DLG.list = null; SC.trans = { t: 0, to: id, at: at || null }; let n = 0;   /* 換圖時 STORY.later 會被清掉，改用計時器等到了再做 */
    const iv = setInterval(() => { if ((SC.id === id && !SC.trans && G.mode === 'play') || ++n > 300) { clearInterval(iv); G.STORY.later(40, cb); } }, 100); }
  /* 雪（暫用小雪的圖） */
  /* r3.290.0：雪、道滿的站像改用新圖（n_yuki／n_doman：待機、走路、說話、祈禱）；說話時自動換說話動作 */
  function unitStand(name, key, hk, x, y, extra) { G.NPC = G.NPC.filter(o => o.name !== name); const p = (SC.snap && SC.snap(x, y, 'walk', 160)) || [x, y];
    const o = Object.assign({ anim: key, hk, nat: 1, name, x: p[0], y: p[1], face: -1, _ng2: 1, _cl: null }, extra || {}); G.NPC.push(o);
    Promise.resolve(G.ANIM.load(key)).then(u => { if (!u || !u.act) return; o.u = u; o._cl = u.act; o.clip = u.act[o._pose || 'idle'] || u.act.idle; }, e => console.warn('ng2 unit', key, e)); return o; }
  function yuki(x, y, extra) { return unitStand('雪', 'n_yuki', 0.96, x, y, extra); }
  const doman = (x, y, extra) => unitStand('道滿', 'n_doman', 0.95, x, y, extra);
  /* ---------- 布陣、召喚 ---------- */
  const RIT = () => sayL([['', '（出雲大社的地上，畫著一個比神社還大的法陣。晴明站在陣眼，役小角在陣外結印。）'], ['seimei', '都拿回來了？'], ['xue', '十二顆玉，和珠心。'],
    ['seimei', '把它們放進陣裡。天之脈、地之脈，放在兩邊。'], ['seimei', '小角。'], ['enno', '知道。'], ['', '（役小角雙手合印。十二顆玉一顆顆浮起，繞著珠心轉。）'],
    ['seimei', '天之脈、地之脈，加上寶珠……開門！'], ['enno', '給我——開！'], ['', '（陣的正中央裂開一道黑縫，從裡面伸出一隻巨大的手。）'], ['seimei', '來了。這就是牠的本體。'],
    ['magatsuhi', '……是誰。是誰把我叫醒的。'], ['soma', '是我們。這次，你不用再回去睡了。']]);
  const sei = () => G.NPC.find(o => o.name === '安倍晴明' && o.x > -999);   /* 本圖的晴明（隱藏線的像或原本的 NPC 都算） */
  NG2.ritual = function () { if (busy()) return; rit = 1; const sm = sei(); if (sm) { G.H.x = sm.x - G.HERO_H * SC.depth(sm.y) * 2.3; G.H.y = sm.y + 20; G.H.face = 1; }   /* 主角站到陣外，鏡頭照到法陣、天地兩脈和寶珠 */ G.DLG.start(RIT(), () => { boss(); G.STORY.later(90, () => { rit = 0; }); }); };
  /* r3.291.1：布陣召喚時，天之脈、地之脈的力量浮在陣的兩側，寶珠（十二顆玉＋珠心）浮在中央；召出禍津日後散去 */
  (function hkRit() { if (!G.drawLoot) return G.WAIT(hkRit, 50); const dl0 = G.drawLoot; G.drawLoot = function () { dl0.apply(this, arguments); if (!rit || SC.id !== MAP) return;
      const c = G.ctx, d = SC.def, sm = sei(), ct = sm ? [sm.x - 40, sm.y + 10] : ((d.nodes && d.nodes.center) || [d.w / 2, d.h / 2]), s = SC.depth(ct[1]), HHs = G.HERO_H * s, t = G.t, cx = ct[0] + 40, cy = ct[1] - 10 - HHs * 0.7;
      const img = (k, x, y, sc, a) => { const im = oimg(k); if (!im.complete || !im.naturalWidth) return; const w = im.naturalWidth * sc, h = im.naturalHeight * sc; c.globalAlpha = a; c.drawImage(im, x - w / 2, y - h / 2, w, h); c.globalAlpha = 1; };
      const glow = (x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},.55)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
      c.save(); c.translate(cx, ct[1] - 10); c.scale(1, 0.35); c.strokeStyle = `rgba(255,220,150,${0.35 + 0.2 * Math.sin(t * 0.08)})`; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, HHs * 2.2, 0, 6.283); c.stroke(); c.beginPath(); c.arc(0, 0, HHs * 1.6, 0, 6.283); c.stroke(); c.restore();   /* 地上的陣 */
      c.save(); const b1 = Math.sin(t * 0.06) * HHs * 0.06, b2 = Math.sin(t * 0.06 + 2) * HHs * 0.06;
      glow(cx - HHs * 1.4, cy + b1, HHs * 0.6, '190,225,255'); img('item_leyline_ten', cx - HHs * 1.4, cy + b1, HHs * 0.55 / 128, 1);
      glow(cx + HHs * 1.4, cy + b2, HHs * 0.6, '255,150,90'); img('item_leyline_chi', cx + HHs * 1.4, cy + b2, HHs * 0.55 / 128, 1);
      glow(cx, cy - HHs * 0.55, HHs * 0.8, '255,235,170'); img('obj_hoju_whole', cx, cy - HHs * 0.55 + Math.sin(t * 0.05) * HHs * 0.04, HHs / 256, 1); c.restore(); }; })();
  let FT = null;
  function boss() { const B = G.BOSS, want = SC.id; G.UI.toast('強大的氣息逼近了……');
    Promise.all([B.load('omagatsuhi'), B.load('doma'), B.load('h_katashiro'), B.load('h_chigaeshi'), G.ASSET.enemies(['kagemusha'].concat(foes()))]).then(() => { if (SC.id !== want) return;
      const d = SC.def, c = (d.nodes && d.nodes.center) || [d.w / 2, d.h / 2], lv = Math.max(d.lv || 1, G.RPG.effLv ? G.RPG.effLv() : (G.RPG.d().lv || 1)) + 5;
      const enc = B.start('omagatsuhi', { x: c[0] + 180, y: c[1], lv, sub: '寶珠召來的本體', onWin: after }); if (!enc) return; enc.ng2f = { ph: 1, t: 0, sum: 0, kids: [] }; enc.name = '禍津日';
      for (const u of enc.units) { u.hp = u.hpMax = u.hpMax * 10; u.name = '禍津日'; } enc.v.H2 = enc.units[0].hpMax * 0.55 / 1.55;
      G.UI.banner('禍津日', '寶珠召來的本體'); FT = enc; G.STORY.later(30, () => G.DLG.start(sayL([['magatsuhi', '區區人類……還有一群拿著碎玉的妖怪……'], ['magatsuhi', '三百年前，我只差一步。這一次，我要全部吞掉。']]))); }, e => { console.warn('ng2 boss', e); G.UI.toast('載入失敗，請再和晴明說一次話'); }); }
  (function hkF() { const B = G.BOSS; if (!B || !B.DEF || !B.DEF.omagatsuhi) return G.WAIT(hkF, 100); const D = B.DEF.omagatsuhi, fl0 = D.floor;
    D.floor = function (e) { const f = fl0 ? fl0.call(this, e) : null; const q = e.enc && e.enc.ng2f; if (q && q.ph === 1) return Math.max(f || 0, e.hpMax * 0.5); return f; }; })();
  function half(enc) { const e = enc.units[0], q = enc.ng2f; q.ph = 1.5;
    G.DLG.start(sayL([['magatsuhi', '這次我絕對不會再被封印的……'], ['', '（一道黑影從陣外衝進來，擋在蒼真前面。）'], ['doma', '我遠遠就感到不祥的氣息……沒想到你這麼快就復活了……'], ['doma', '不能讓雪的犧牲白費。'],
      ['magatsuhi', '嘿，道摩……你們的犧牲，都只會成為我的力量，不要做夢了。'], ['', '（禍津日的身體裂開，新的形體從裡面站起來。）'], ['xue', '牠身上那些光……是人的名字？'], ['seimei', '牠吞的就是人脈之力。被忘記的東西，全都進了牠的肚子。']]), () => {
      e.hp = e.hpMax; q.ph = 2; enc.v.H2 = e.hpMax * 0.55 / 1.55; G.UI.banner('禍津日・第二形態', '血量回滿了');
      const a = G.BOSS.allyStart('doma', { x: G.H.x - 80, y: G.H.y, hpk: 4, name: '道摩', pid: 'doma' }); if (a) { q.ally = a; for (const u of a.units) u.name = '道摩'; } }); }
  function summon(enc, line) { const B = G.BOSS, main = B.enc, q = enc.ng2f; G.DLG.start([say('magatsuhi', line), ...G.LN('194_ng2.23')], () => {
      const d = SC.def, c = (d.nodes && d.nodes.center) || [d.w / 2, d.h / 2]; [['h_katashiro', -260], ['h_chigaeshi', 260]].forEach(([id, dx]) => { const e2 = B.start(id, { x: c[0] + dx, y: c[1] + 40, lv: main.units[0].lv - 3, sub: '影' }); B.enc = main;
        if (e2) { e2.name = (id === 'h_chigaeshi' ? '荒魂' : '形代御前') + '之影'; for (const u of e2.units) { u.hp = u.hpMax = Math.round(u.hpMax * 0.5); u.alpha = 0.85; } q.kids.push(e2); } });
      G.UI.banner('影子出現了', '先打散形代御前和荒魂的影子'); }); }
  /* 每格：半血、70／30％、精英、道摩不倒、影子的行動 */
  (function hkT() { if (!G.STORY || !G.STORY.step || !G.BOSS) return G.WAIT(hkT, 80); const sp0 = G.STORY.step.bind(G.STORY);
    G.STORY.step = function () { sp0(); const enc = FT, B = G.BOSS; if (!enc || G.mode !== 'play') return; if (enc.done || B.enc !== enc) { if (enc.done) cleanup(enc); return; } const e = enc.units[0], q = enc.ng2f; if (!e || G.DLG.active()) return; q.t++;
      if (q.ph === 1 && e.hp <= e.hpMax * 0.5 + 1) return half(enc);
      if (q.ph === 2) { const r = e.hp / e.hpMax; if (q.sum === 0 && r < 0.7) { q.sum = 1; return summon(enc, '我不能輸……力量啊……'); } if (q.sum === 1 && r < 0.3) { q.sum = 2; return summon(enc, '毀滅……一切都毀滅吧……'); } }
      for (const k of q.kids) { if (k.units.some(u => u.st !== 'dead' && u.hp > 0)) { try { if (k.D.director) k.D.director(k); } catch (x) {} } }
      if (q.ally) for (const u of q.ally.units) if (u.hp < u.hpMax * 0.05) { u.hp = u.hpMax; G.UI.toast(Math.random() < 0.5 ? '道摩：……還沒完。' : '道摩：這點傷，比三百年輕多了。'); }
      if (q.t % 1200 === 0) { const live = G.E.filter(x => x._ng2f && x.st !== 'dead' && x.hp > 0).length; if (live < 2) { const L = foes(), t = L[(q.t / 1200) % L.length | 0], c = (SC.def.nodes && SC.def.nodes.center) || [G.H.x, G.H.y];
          const x2 = G.spawnOni(c[0] + (Math.random() - 0.5) * 500, c[1] + (Math.random() - 0.5) * 120, 20, e.lv - 4, t); if (x2) { x2._ng2f = 1; x2.hp = x2.hpMax = Math.round(x2.hpMax * 3); x2.atk = Math.round(x2.atk * 1.3); x2.elite = '精英'; x2.ratio *= 1.12; } } } }; })();
  function cleanup(enc) { const q = enc.ng2f; if (!q || q.clean) return; q.clean = 1; FT = null; for (const k of q.kids) for (const u of k.units) if (u.st !== 'dead') { u.st = 'dead'; u.t = 0; u.hp = 0; }
    for (const x of G.E) if (x._ng2f && x.st !== 'dead') { x.st = 'dead'; x.t = 0; x.hp = 0; } if (q.ally) { try { G.BOSS.allyEnd(q.ally); } catch (x) {} } }
  /* ---------- 戰後 ---------- */
  function after() { const enc = FT; if (enc) cleanup(enc); ['ng2_01', 'ng2_02', 'ng2_03', 'ng2_04'].forEach(k => NG2['_pre_' + k]());
    G.STORY.later(60, () => G.DLG.start(sayL([['', '（禍津日倒下的地方，浮出一團溫暖的光。）'], ['doma', '終於結束了……可是雪回不來了……'], ['soma', '牠還會再復活嗎……'], ['xue', '之前的器……犧牲真的沒有意義嗎？'],
      ['enno', '這是牠吞了幾百年的人之脈……被忘記的那些名字、那些心意，全在裡面。'], ['enno', '天之脈、地之脈、人之脈……三個地脈之力就結合成一體……'], ['seimei', '小雪，快拿出寶珠。'],
      ['', '（役小角施法。十二顆玉一顆顆嵌回珠心，裂痕一條條消失。）'], ['', '（一顆完整的寶珠，浮在陣的正中央。）', null, () => { orbit = 1; }], ['seimei', '現在用結合三神器跟雄厚的地脈之力，徹底消滅牠……'],
      ['', '（真・草薙劍、真・八咫鏡、真・八尺瓊勾玉從三個角浮起，繞著寶珠轉。）'], ['', '（天之脈的光從上落下，地之脈的光從下湧起，人之脈的光從四方聚來。）']]), () => showCG('ng2_01', '三神器繞著寶珠轉，地上的法陣亮了起來。', () => { pill = 240; SC.shake = 12;
      G.STORY.later(150, () => G.DLG.start(G.LN('194_ng2.24'), memory)); }))); }
  function memory() { orbit = 0; showCG('ng2_02', '三百年前，神社的後山。', memory2); }
  function memory2() { F().ng2_mem = 1; dirty(); mem = 1; goMap('hub_mountain', null, () => { const ST = [1180, 430], y = yuki(ST[0] - 150, ST[1] + 20, { _mem: 1, face: 1, _pose: 'pray' }); G.H.x = ST[0] - 60; G.H.y = ST[1] + 45; G.NPC.push({ objd: 'img:obj_seal_stone_shattered', x: ST[0], y: ST[1], t: 0, _mem: 1, _ng2: 1, name: '' });   /* 後山石台中央（182 的封印石位置）；原本的石頭在回憶裡不畫 */   /* 主角不畫，但鏡頭跟著主角：站到雪旁邊 */
      G.STORY.later(40, () => G.DLG.start(sayL([['', '（三百年前。神社後山。）'], ['', '（封印石從上到下裂成兩半，裂縫裡透出冷冷的藍光。上一代的雪站在石前。）'], ['yuki', '封印已經破裂了……沒有其他辦法了嗎？'], ['yuki', '道滿……白丸……對不起……'],
        ['', '（她雙手合十。衣袖被風吹起。）']]), () => { pill = 200; G.STORY.later(90, () => G.DLG.start(sayL([['', '（突然，一道光柱從天而降，籠罩住封印石和雪。）'], ['yuki', '這是什麼……封印石被修復了……'], ['yuki', '感覺牠的氣息……逐漸不見了！']]), back)); })); }); }
  function back() { mem = 0; G.NPC = G.NPC.filter(o => !o._mem); goMap(MAP, null, () => { const d = SC.def, c = (d.nodes && d.nodes.center) || [d.w / 2, d.h / 2]; pill = 160; const y = yuki(c[0] + 40, c[1] - 10, { face: -1 }); G.H.x = y.x - 150; G.H.y = y.y + 20; G.H.face = 1;
      stand('道摩', null, c[0] - 70, c[1] + 20); G.STORY.later(80, () => G.DLG.start(sayL([['', '（光柱慢慢變細，裡面有一個人影落了下來。）'], ['yuki', '這裡是哪裡……？'], ['doma', '雪！！！']]), reunion)); }); }
  function reunion() { showCG('ng2_03', '光柱裡，她慢慢落了下來。', reunion2); }
  function reunion2() { const dm = G.NPC.find(o => o.name === '道摩'); if (dm) { doman(dm.x, dm.y, { face: 1 }); G.NPC = G.NPC.filter(o => o !== dm); }   /* 叫出「道滿」的那一刻，換成恢復後的樣子 */
    G.DLG.start(sayL([['', '（道摩喊出聲的同時，白丸已經衝了出去。）'], ['shiro', '雪！！'], ['yuki', '……白丸？你怎麼……長這麼大了？', 'yuki_tears'], ['shiro', '笨蛋！三百年了！三百年啊！'], ['yuki', '三百年……？'],
      ['', '（她看了看四周。陌生的神社、陌生的人。）'], ['yuki', '我……不在後山了。'], ['seimei', '妳在寶珠裡，待了三百年。'], ['seimei', '禍津日已經被徹底消滅了。寶珠不再需要器，所以，它放妳出來了。'],
      ['', '（道摩站在原地，一步都動不了。）'], ['yuki', '……道滿？', 'yuki_tears'], ['doman', '…………', 'doman_tears'], ['yuki', '你的頭髮……怎麼長這麼長了？'], ['doman', '……我……', 'doman_tears'], ['doman', '我那天……沒趕上……', 'doman_tears'], ['yuki', '我知道。我在珠子裡，什麼都聽得見。'],
      ['yuki', '三百年……你一直記得我？', 'yuki_tears'], ['doman', '……每天。', 'doman_tears'], ['', '（道滿跪了下來。他沒有哭出聲，肩膀一直在抖。）'], ['yuki', '傻瓜。'], ['', '（雪轉頭，看見了小雪。）'], ['yuki', '妳……穿著神社的衣服。'], ['yuki', '下一個器……是妳？'],
      ['xue', '我沒有變成器。'], ['xue', '大家一起分擔了。十二顆玉，十二個地方，每一個都有人守著。'], ['yuki', '……大家？'], ['soma', '河童、狐族、鬼族、天狗……還有很多人。'], ['yuki', '原來……還有這種辦法。'],
      ['xue', '可是，在妳之前的那些器……她們呢？'], ['enno', '之前的器，早就成了地脈的一部分。'], ['enno', '今天這道光，就是她們。'], ['', '（光柱散開，化成很多細細的光點，落向各地。）'], ['xue', '……謝謝妳們。'],
      ['', '（雪看了一眼蒼真腰上的刀。）'], ['yuki', '那把刀……我認得。'], ['soma', '家裡傳下來的。家訓只有一句：「去神社，守住下一個人。」'], ['yuki', '……他做到了。透過你。'], ['seimei', '寶珠，已經不需要任何人去補了。'],
      ['yuki', '那……我們回神社吧。'], ['yuki', '我想看看，現在的神社是什麼樣子。']]), () => G.STORY.later(30, ending)); }
  function ending() { showCG('ng2_04', '那年春天，後山的神社。', ending2); }
  function ending2() { pill = 120; G.DLG.start(sayL([['', '（那年春天，後山的神社多了兩個人。）'], ['', '（一個總是被孩子們圍著的陰陽師，和一個常坐在拜殿台階上的巫女。）'], ['', '（神社的舊冊，有人翻到三百年前的那一頁。）'],
      ['', '（那片空白旁邊，終於有人用很深的墨，寫上了一個字：「雪」。）']]), () => { F().ng2_done = 1; if (S().rb) S().rb.ng2 = 1; if (stepIs(4)) Q.next(QID); dirty(); G.NPC = G.NPC.filter(o => !o._ng2);
      G.UI.banner('雪的歸來', '完成'); goMap('hub_shrine', null, () => { shrine(); }); }); }
  /* ---------- 快樂結局後的神社：雪、道滿常駐，說話輪替 ---------- */
  const TALK = G.DATA['194_ng2'].TALK;
  /* 雪、道滿住在神社：跟其他居民一樣走動（搬到雪見舊神社以後就不在這裡） */
  const LV = [{ id: 'ng2:yuki', u: 'n_yuki', name: '雪', dx: -150, dy: 70 }, { id: 'ng2:doman', u: 'n_doman', name: '道滿', dx: -230, dy: 90 }];
  function shrine() { if (!G.AMB || !G.AMB.dwell || SC.trans || !SC.def) return; const on = SC.id === 'hub_shrine' && !!F().ng2_done && !F().yk_moved; if (!on && !LV.some(o => o.n)) return; const n = SC.def.nodes || {}, h = n.hall_stand || n.center || [838, 372];
    for (const o of LV) { if (o.x === undefined) { o.x = h[0] + o.dx; o.y = h[1] + o.dy; o.run = () => { const d = Math.random() < 0.55 && G.AMB.dayLine ? G.AMB.dayLine(o.n) : null; d ? G.DLG.start(d) : chat(); }; } G.AMB.dwell(o, on); } }
  function chat() { if (busy()) return; const i = (F().ng2_talk || 0) % TALK.length; F().ng2_talk = i + 1; dirty(); G.DLG.start(sayL(TALK[i])); }
  NG2.chat = chat;
  if (G.AMB && G.AMB.folk) G.AMB.folk(shrine);
}));

/* ■ 195_book
 * 內容    : ・轉生那一刻（144 doRebirth 前）記下上一輪：各章抉擇、十二顆玉的去向、結局、道摩的結局、加入的夥伴、完成的心事、雪的歸來。
 *           ・書的結構：序「空白的名字」、第 1～12 卷、終卷（依結局四種）、後記「文也記」；每段約 10 句，旁觀者的角度（像後人讀到的記載），不寫「你」。
 *           ・只看上一輪（rb.last）。左邊卷目、右邊內文（可捲動）。
 * 存檔    : rb.last（轉生時寫入）
 * 依賴    : 144_rebirth（呼叫 G.BOOK.snap）、107_ux2（任務頁分類）、173_jewels（JW.state／get）、53_quest、163_heart、UIV2
 */
G.MOD(1800, '195_book', (function () {
  'use strict';
  const S = G.FN.save, F = G.FN.flags;
  const BK = G.BOOK = {};
  /* ---------- 轉生時記下上一輪 ---------- */
  BK.snap = function () { const Q = G.QST, J = G.JW, f = F(), qc = Object.assign({}, S().qc || {}), jw = {}, jr = {};
    for (let c = 1; c <= 12; c++) { try { jw[c] = J ? J.state(c) : null; const g = J && J.get ? J.get(c) : null; jr[c] = !!(g && g.rec); } catch (x) {} }
    const PY = G.PARTY, joined = PY && PY.DEF ? Object.keys(PY.DEF).filter(id => { try { return PY.joined(id); } catch (x) { return false; } }) : [];
    const hearts = (G.HEART && G.HEART.L || []).filter(h => Q.isDone(h.qid)).map(h => h.pid);
    return { t: Date.now(), n: ((S().rb && S().rb.n) || 0) + 1, diff: S().gdiff, qc, jw, jr, ending: f.ending || null, brk: !!f.endBreak, gave: !!f.domaGave, majin: !!f.domaMajinEnd,
      joined, hearts, ng2: !!f.ng2_done, relic: Q.isDone('c11_s_relic'), xueCity: Q.isDone('c7_s_xue') }; };
  BK.has = () => !!(S().rb && S().rb.last);
  /* ---------- 內文 ---------- */
  let R = null; const ALL_LIT = () => { for (let c = 1; c <= 11; c++) if (J(c) === 'stolen') return false; return true; };   /* r3.709.0：十二顆是否都還亮著（有被奪走沒追回的就不寫「十二顆」） */
  const C = k => R && R.qc ? R.qc[k] : undefined, J = c => R && R.jw ? R.jw[c] : null, JR = c => !!(R && R.jr && R.jr[c]), HJ = id => !!(R && R.joined && R.joined.includes(id)), HT = id => !!(R && R.hearts && R.hearts.includes(id));
  const jl = (c, safe, lost, gave) => { const s = J(c); if (s === 'given') return gave || lost; if (s === 'stolen') return lost; return JR(c) ? safe + '後來被搶走過一次，又被追了回來。' : safe; };
  const TT = { true: '真結局・第三條路', storm: '結局・暴雨歸來', nameless: '結局・無名的守護者' };
  const VOL = [
    ['序', '空白的名字', () => ['神諭之地的老人們說，每隔幾百年，山的那一頭就會起一場災禍。', '那災禍不殺人。它只讓人被忘記——名字、長相、做過的事，一樣一樣從大家心裡消失。',
      '後山的神社裡，供著一顆擋住災禍的寶珠，還有一份沒有人讀得懂的古約。', '每當寶珠出現裂痕，神社就會有一位巫女去補它。後人把她們叫作「器」。', '器補好了裂縫，災禍退回去，日子照常過下去。',
      '可是翻開神社的舊冊，每一代器都找不到名字，字跡淡去，只剩一片空白。', '沒有人記得她們長什麼樣子、喜歡什麼，最後一句話說了什麼。', '大家只記得一個字：「器」。還有一句不知道誰添上去的話：「世世勿絕」。',
      '三百年前那一代的空白旁邊，有人用很淡的墨，寫過又擦掉了一個字。', '這一年，後山的封印石又多了一道裂痕。神社裡有一個叫小雪的巫女，和一個總是先拔刀的劍士。', '這本書，就從那道裂痕寫起。']],
    ['第一卷', '竹林的風', () => ['那年秋天，一個結束修行的年輕劍士，回到了兩岸城。', '杉影山的竹林正颳著怪風。村裡的孩子小太說，他在風裡看見三隻會說話的鼬。', '大人們不信，劍士信了。他一個人走進了竹林。',
      C('c1_weasel') === 'feed' ? '路上，一隻餓壞的小鼬攔住他。劍士把飯糰分了一半給牠。' : '路上，一隻小鼬攔住他。劍士沒有停下，一路趕往風口。',
      '風口的盡頭，鎌鼬三兄弟守著一個巢。牠們颳風，是因為巢裡少了一樣東西。', '小太後來說，巢裡本來有一顆會發光的碎玉。劍士來之前幾天，一個穿黑衣的人把它取走了。後來的人叫它「風玉」。', '劍士和三兄弟打了一架。打完，風停了。',
      jl(1, '風玉後來回到了竹林，三兄弟說，風會替他們看著。', '竹林的風，從此吹得有些亂。'), '神社的石狛犬白丸說，牠早就聞到那個黑衣人的味道了。', '那天晚上，封印石的裂痕，又長了一寸。']],
    ['第二卷', '兩岸的河', () => ['那年夏天，共岸的河忽然倒流。', '東村說是河童作祟，西村說是東村貪了水。兩岸吵到要動刀。', '劍士在河底找到了一塊封印石，石頭上刻著看不懂的字。',
      '水閘上，第一次有人看見那個穿黑衣的陰陽師。他看著封印石，什麼都沒說。', C('c2_stone') === 'kappa' ? '劍士最後把封印石還給了河童，讓河回到原來的路。' : '劍士最後把封印石交給東村，修好了水閘。',
      C('c2_stone') === 'kappa' ? '東村的人起初不服。後來，水閘由兩村的人一起開。' : '河童們退回了下游。從那以後，兩岸的人很少再提起河童。',
      jl(2, '水玉沉回了河底，由河童大將守著。', '可是河底的水玉，在那之後被人帶走了。'), '河童長老說，三百年前，也有個陰陽師救過他。', HJ('shion') ? '在河灣，一個叫汐音的少女加入了他們。她唱的歌，河會跟著唱。' : '河灣邊，有人唱著一首很舊的河歌。',
      '文也把封印石上的字抄了下來，說要翻神社的舊冊才查得到。']],
    ['第三卷', '狐嫁之夜', () => ['秋天，月下的稻田裡，有人看見一頂沒有人抬的轎子。', '那是狐族的嫁娶。新娘戴著白紗，一路往狐社去。', '可是那個新娘，是假的。',
      C('c3_bride') === 'follow' ? '劍士沒有當場揭穿，跟著轎子一路走到狐社前庭。' : '劍士當場揭穿了她。白紗底下，是一隻紙做的式神。', '轎子裡，掉出一張道摩的符。符上寫著：「器棲山社。星散十二，次第拾之。」',
      '九尾看著小雪，說了一句：「可憐的器。」小雪沒有回答。', jl(3, '狐火玉留在了狐社，九尾說燈會一直亮著。', '那一夜過後，狐火玉不見了。'),
      HJ('kuzuha') ? '狐族的少女葛葉，從那天起跟著神社的人走。' : '狐族的人，從那天起不再提起那頂轎子。', '文也說，「器」是承受寶珠的人。「十二」，他還讀不出來。']],
    ['第四卷', '雷原', () => ['雷原上的礦場，一夜之間挖穿了雷井。', '雷從地底竄出來，打死了三個礦工。', '雷獸王守在井邊，誰靠近就劈誰。', '劍士打倒了雷獸王，才看清楚：牠不是在攻擊人，是在擋著井。',
      C('c4_well') === 'seal' ? '最後，雷井被封了。礦場關了，礦工們搬進了城裡。' : '最後，雷脈被改了道。礦場繼續開，雷原的天空卻再也沒有晴過。', '工人們說，挖井的命令，是一個穿黑衣的人下的。',
      jl(4, '雷玉留在了雷原崖邊。', '雷原的雷玉，後來被人搶走了。'), '那段時間，小雪常在夢裡看見一個白衣人的背影。', '她不知道那是誰。白丸知道，可是牠沒有說。', '回程的時候，雷原下起了很細的雨。']],
    ['第五卷', '共灶的火', () => ['炭里有一口共灶，鬼族和人一起用了幾百年。', '那年冬天，共灶熄了。村裡說，是鬼族的守爐人偷了火種。', '劍士查到最後，發現偷火的不是守爐人。',
      C('c5_truth') === 'truth' ? '他當著全村公開了真相，放了守爐人。' : '為了村子的安寧，守爐人擔下了罪名。', C('c5_truth') === 'truth' ? '村裡吵了好幾天。後來，鬼族和人又坐回同一口灶前。' : '村子安靜了。只是那之後，鬼族再也沒有來借過火。',
      '那天夜裡，道摩的手下來襲。灰燼裡掉出一張抄本，寫著「聚星於立約之所，則門永闔，不復求器」。', '劍士問：「他們真以為把玉收齊，就不用再有器了？」', jl(5, '火玉留在了共灶裡，溫羅說火會一直燒著。', '火玉在那一夜被搶走了。'),
      HJ('hayate') ? '天狗的少女颯，在這時候加入了他們。' : '鳥居外，道摩說了一句：「這句話，我欠了很久。」', HT('kuzuha') ? '後來，葛葉在共灶前點起了狐火。那是她第一次，用火替別人做事。' : '共灶的火，後來重新點起來了。']],
    ['第六卷', '古約三卷', () => ['神社找到了古約的三卷：天之卷、人之卷、地之卷。', '小雪讀到地之卷的時候，手停了很久。', '上面寫著：器用自己的命補裂縫，和寶珠融在一起，然後被世人遺忘。', '茂兵衛翻出神社的舊冊，上面寫著「世世勿絕」。',
      '試煉場前，須佐之男要每個人承認一個過錯。', C('c6_confess') === 'confess' ? '劍士承認了。他說，他一直以為自己是在保護小雪，其實是在替她做決定。' : '劍士沒有承認。他說，他沒有做錯。',
      '八岐大蛇醒了。打倒牠的時候，約玉滾到了須佐之男的腳邊。', jl(6, '約玉留在了雲上試煉場。', '約玉在那之後被人取走了。'), '拜殿前，道摩說：「我要取代小雪，去當守珠者。」', HT('shiro') ? '那段時間，白丸終於回到試煉場的那扇門前，把沒說完的話說完了。' : '白丸一直守著試煉場的方向，什麼都沒說。']],
    ['第七卷', '紙的城', () => ['兩岸城的人，一個接一個變成了紙。', '千扇紙閣裡，長壁姬控制著整座城的紙人。', '劍士打倒長壁姬後，她看了道摩留下的抄本，說：「這紙不到三百年。寫得像古約，其實是新的字。」',
      '文也對照神社的舊冊，確定那是假的。', '白丸說：「三百年前，有個陰陽師翻遍了書庫，想找不讓她犧牲的辦法。」', C('c7_paper') === 'burn' ? '最後，紙閣被燒了。城裡的紙人，一個一個變回了人。' : '最後，紙閣被封了起來，古籍保住了。可是封印裡的紙人，後來被人取走了一些。',
      jl(7, '言玉留在了城裡，長壁姬說她會記得每一個名字。', '言玉後來不見了。'), R && R.xueCity ? '事情結束後，劍士陪小雪逛了一次城裡的市集。那是她第一次，不是為了什麼任務，只是出門去玩。' : '城裡重新開了市集。小雪站在神社的石階上，遠遠看了很久。',
      '那時候，誰也沒有想到，寫那張假古約的人，其實就在城裡。']],
    ['第八卷', '鬼的酒宴', () => ['鬼族的山上，酒吞童子擺了一場酒宴，請人類去和談。', '城裡有人想趁機突襲，也有人說，這是唯一的機會。', C('c8_feast') === 'peace' ? '劍士赴了宴，當場揭穿了酒裡的毒。酒吞看了他很久，舉起了杯子。' : '劍士帶人突襲了鬼宴。山上燒了一夜。',
      C('c8_feast') === 'peace' ? '那一晚之後，鬼族和人第一次在同一張桌子前喝酒。' : '天亮的時候，鬼族退進了深山，再也沒有下來。', '酒吞說，三百年前，有個陰陽師用自己的名字替鬼族擔保過。', '白丸在旁邊，一句話也沒說。',
      jl(8, '鬼玉留在了鬼族山上。', '鬼玉在混戰裡被收走了。'), HJ('ibaraki') ? '茨木童子，是在那段時間站到神社這一邊的。' : '茨木童子沒有回來。', '回程的時候，劍士說：「下次，換我們請他們喝酒。」']],
    ['第九卷', '蛛網與歌', () => ['谷底的蛛窟，抓走了好幾個孩子。', '劍士剪斷了三處絲線。每剪一處，就知道一件新的事。', '蛛窟最深處，道摩在等他們。', '劍士唸完古約卷末，問他：「你是想成為神嗎？」',
      '道摩說：「成為神嗎？……如果可以，我也想成為神……救她回來。」', '他想說出那個名字，卻卡住了。最後，他說：「……雪。對，是雪。」', '那一天，有人看見他的影子，比他本人先動了一步。',
      C('c9_spider') === 'spare' ? '蛛窟裡的幼蛛被放過了，由八絃照顧。後來，孩子們用蛛絲織了很多條繩子。' : '蛛窟裡的幼蛛，全部被清除了。', jl(9, '絲玉留在了織殿。', '道摩撤退的時候，把絲玉帶走了。'),
      HT('hayate') ? '颯也在那段時間，去斷羽崖找到了師父留下的東西。' : '白丸終於說出：「她叫雪。三百年前的器。他以前……不是這樣。」']],
    ['第十卷', '三潮', () => ['早潮、午潮、夜潮，三種潮汐全都亂了。', '文也翻出學舍的除名簿，找到了寫假古約的人——一個三百年前從學舍偷走玉的叛徒。', '道摩只是相信了他。',
      '妖怪村那一夜，道摩帶兵來搶玉。他站在村口說：「交出來。這回不跟你們商量。」', '河童和狐狸守在礦坑前，撐到了天亮。', '海神綿津見要寶珠的碎片當祭品。',
      C('c10_tide') === 'offer' ? '碎片被獻給了海神，潮汐平靜了下來。' : '劍士拒絕了獻祭，和海神談了一整夜。', C('c10_xue') === 'ask' ? '海神又問小雪，願不願意代替寶珠。劍士說，讓她自己決定。' : '海神又問小雪，願不願意代替寶珠。劍士替她拒絕了。',
      jl(10, '潮玉留在了漁港的海底。', '潮玉沒有留下來。', '潮玉被獻給了海神。'), HT('shion') ? '汐音在珊瑚海灘唱完了那首河歌。海面傳來了合唱聲。' : '漁港的老人說，汐音的娘被帶走那天，有人看見了。']],
    ['第十一卷', '黃泉之門', () => ['兩岸城淪陷了。', '亡者從河裡爬上岸，人們逃到了神社。', '劍士和士兵們守住了避難所，守了一整夜。', '封印石碎了。黃泉的門，開了一道縫。', '劍士走下黃泉，見到了伊邪那美——第一個守珠者。',
      '在那裡，他讀到了雪留給下一個器的信。', R && R.relic ? '上一代巫女埋在後山的遺物，也在那時被找到了。' : '上一代巫女埋在後山的遺物，一直沒有被找到。', jl(11, '魂玉留在了黃泉門口。', '道摩趁亂取走了魂玉。'),
      HT('ibaraki') ? '茨木童子在霧裡找到了阿菊。他在井底聽了一整晚的那件事，終於說完了。' : '霧裡，有人看見一個人類少女站在井邊。', '回到人間的時候，大家才發現，光第一次分到了每個人身上。']],
    ['第十二卷', '立約殿', () => { const s = C('c12_final'); return ['最後一戰之前，各地的人都動了起來。', '河童、狐族、天狗、鬼族，每個人各做了一件事。', '立約殿前，道摩在等他們。',
      R && R.majin ? '那時候，他已經想不起自己的名字。小雪叫他「道滿」，他停了一下，又往前走。' : '他沒有再發怒。他攤開手，把奪走的玉交了出來。', R && R.gave ? '他還交出了胸口那顆，讓他活了三百年的命玉。' : '他胸口的那顆玉，最後碎在了他自己的手裡。',
      '大禍津日醒了。', s === 'share' ? (ALL_LIT() ? '小雪把十二顆玉，分給了願意守的人。一個人守一顆，一個地方守一顆。' : '小雪把還亮著的玉，分給了願意守的人。一個人守一顆，一個地方守一顆。') : s === 'seal' ? '小雪選擇一個人守住寶珠。她最後叫了一次劍士的名字。' : '劍士打碎了寶珠，不再讓任何人守。',
      s === 'share' ? '那一刻，寶珠的重量第一次被分開了。' : s === 'seal' ? '寶珠的光，全落在了她一個人身上。' : '光點飛向山、河、海。大禍津日的力量，也一起散進了風裡。', '大禍津日倒下了。', '立約殿外，天亮了。']; }],
    ['終卷', '', () => { if (R.brk) return ['寶珠碎了。', '雨下了七天。第八天早上，屋簷終於不再滴水。', '各地的玉失去了光，可是也沒有人被忘記。', '小雪不用再當器了。她說，她想去各地走走，把那些散掉的力量，一點一點撿回來。',
        '白丸說：「沒有人被忘記。可是，也沒有東西能擋住下一次了。」', '劍士沒有回答。他只是陪小雪，走出了鳥居。', '神社的舊冊，最後一頁是空的。', '那一年，各地的人第一次，自己守住了自己的地方。', '這樣，算不算結局，誰也說不準。', '只知道，那年的雨，停了。'];
      if (R.ending === 'true') return ['大禍津日倒下的那天，人、妖、神，站在同一片天空下。', ALL_LIT() ? '寶珠沒有碎。十二顆玉，分在十二個地方，每一個都有人守著。' : '寶珠沒有碎。還亮著的玉，都有人接了過去。暗掉的那幾顆，大家也記得它們原本在哪裡。', '小雪沒有變成器。', '神社的櫻花開了。這一次，守珠者不是一個人。',
        '祭典的夜裡，大家在神社前喝酒、唱歌，鬼族和人搶著同一盤糰子。', R.gave ? '那個陰陽師，也還活著。有人在共岸的河邊，看見他替孩子們看病，不收錢。' : '只有一隻黑色的紙鶴，飛向了遠方。', '神社的舊冊上，小雪的名字，第一次被寫得很深。',
        '白丸每天坐在鳥居下，看著來來去去的人。', '牠說，牠在等一個人。', '只是誰也不知道，牠等的是誰。'];
      if (R.ending === 'storm') return ['大禍津日倒下了。寶珠完好如初。', '可是小雪，留在了光裡。', '雨一直沒有停。', '劍士回到神社。門口的燈還亮著，卻沒有人應門。', '白丸每天坐在鳥居下，望著後山。',
        '各地的人偶爾會來神社，帶一點東西，放在拜殿前。', '他們說，那是給小雪的。', '神社的舊冊上，又多了一個名字。', '這一次，字跡沒有淡去。', '可是，那個名字的主人，再也沒有回來。'];
      return ['天亮了。大家都回到了自己的地方。', '願意分擔的人還不夠多。寶珠的重量，大半還是落在小雪身上。', '神社裡多了一位溫柔的守護者。', '來參拜的人越來越多，可是記得她名字的人，越來越少。', '過了幾年，大家都叫她「神社的巫女大人」。',
        '劍士每天掃參道。他叫不出她的名字，只記得一起吃過的飯。', ...(G.QST && G.QST.isDone && G.QST.isDone('hwx_nameless') ? ['有一天，他照著一張舊紙，把兩個字刻在私塾的門柱上。刻完的那一刻，他好像想起了一張臉。', '只有一下。可是那一下，他記得。'] : []), '神社的舊冊上，她的名字開始變淡。', '伊邪那美說，她還記得。', '白丸也記得。', '只是，記得的人，一年比一年少。']; }],
    ['後記', '文也記', () => { const L = ['以上，是我照著那一年的事，一件一件記下來的。', '我想寫的，不是誰打倒了誰，是誰記得誰。'];
      const T = { 1: '竹林的風', 2: '共岸的河', 3: '狐社的燈', 4: '雷原的雷', 5: '共灶的火', 6: '雲上的約', 7: '城裡的名字', 8: '鬼族的酒', 9: '織殿的絲', 10: '漁港的潮', 11: '黃泉的魂' };
      const safe = [], lost = []; for (let c = 1; c <= 11; c++) (J(c) === 'stolen' || J(c) === 'given' ? lost : safe).push(T[c]); if (safe.length) L.push('後來，' + safe.join('、') + '，都還在原來的地方。');
      if (lost.length) L.push('可是' + lost.join('、') + '，再也找不回原來的樣子。');
      L.push(R.majin ? '道摩，最後碎在了自己吞下的玉裡。有人說，他到最後一刻，都還在找一個名字。' : R.gave ? '道摩交出了命玉，活了下來。他把自己的名字，改回了「道滿」。' : '道摩離開了立約殿。後來，再也沒有人見過他。');
      if (R.ng2) L.push('再後來，後山的神社多了兩個人。一個是被孩子們圍著的陰陽師，一個是常坐在拜殿台階上的巫女。舊冊上三百年前的那一頁，終於有人寫上了一個字：「雪」。');
      const pn = { shion: '汐音', kuzuha: '葛葉', hayate: '颯', ibaraki: '茨木', yorimitsu: '源賴光', takemikazuchi: '建御雷', enno: '役小角' }, ps = (R.joined || []).filter(id => pn[id]).map(id => pn[id]);
      if (ps.length) L.push(ps.join('、') + '，後來各自回到了自己的地方。逢年過節，他們都會回神社來。');
      L.push(C('hs_stay') === 'stay' ? '那個總是先拔刀的劍士，留在了神社。每天傍晚，他陪巫女看星星。' : C('hs_stay') === 'wander' ? '那個總是先拔刀的劍士，又上路了。可是每到春天，他都會回來。' : '那個總是先拔刀的劍士，後來去了哪裡，我沒有問。');
      L.push('寫到這裡，墨快用完了。', '如果有一天，有人又翻開這本書——', '希望那時候，舊冊上已經沒有空白了。'); return L; }]];
  BK.VOL = VOL;
  BK.pages = rec => { const r = rec || R; return VOL.map(v => ({ v: v[0], n: v[0] === '終卷' ? (r && r.brk ? '結局・雨停之後' : TT[r && r.ending] || '終卷') : v[1] })); }; BK.last = () => (R = S().rb && S().rb.last);   /* r3.827.0：給水墨任務頁（439）與首頁回憶（09）用 */
  /* ---------- 頁面（任務頁「神諭之地記」） ---------- */
  /* r3.300.0：首頁「回憶」用——不經過選單框架，直接取某一卷的標題與內文（rec＝上一輪紀錄或這一輪的快照） */
  BK.text = function (i, rec) { const keep = R; R = rec; try { const v = VOL[i]; if (!v) return null; const L = (v[2]() || []).filter(Boolean), fin = v[0] === '終卷' ? (R.brk ? '結局・雨停之後' : TT[R.ending] || '終卷') : null;
      return { vol: v[0], name: fin || v[1], title: fin || v[0] + '　' + v[1], L }; } catch (e) { console.warn('book', e); return { vol: '', name: '', title: '', L: [] }; } finally { R = keep; } };
}));
