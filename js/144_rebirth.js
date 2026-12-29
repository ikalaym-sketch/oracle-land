/* ==========================================================================
 * 神諭之地 重製版 — 144_rebirth.js
 * Version : r3.863.0  (2026-12-29)　六武器秘傳／奧義／技的特效與運鏡重做；14 張地圖改成分層（遠近縮放、建築不變形）；神社內殿與收容版同步
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.312.0  (2026-12-01)　軍功裝備 4 件（采配／陣羽織／軍配／旗指物）；真三神器與軍功裝備等級隨主角成長（含詞條）
 * 舊版    : r3.306.1  (2026-12-01)　台詞改用人物編號（第二批）
 * 變更    : r3.119.0 新增。平衡第 11 步：轉生（神社內殿・伊邪那美）。
 *           ・開放：任一難度通關後，神社出現「內殿」入口（hub_shrine_inner，Gemini 內殿圖 N_EXSH）；伊邪那美立於祭壇前（頭目圖待機動作）。
 *           ・轉生＝從序章重頭開始，可選同級或更高難度（只列已開放的）。
 *           ・一定保留：通關紀錄、轉生次數、設定；名物裝備（it.uq，放進背包）；隱藏夥伴（源賴光／建御雷／役小角，直接加入、資料保留）；
 *             頭目好感與禮物（入住頭目不保留，需照劇情重新入住）；故事夥伴的技能點全數變成下一輪的額外點數（PARTY.earned＋rb.pb）。
 *           ・可選繼承（第 1 次 2 項、第 2 次 3 項、第 3 次起全部）：等級與巔峰／技能與修練（技能點、武器熟練與招式、修練、天命、職業）／勾玉／錢與素材（含難度素材、妖玉、藥）。
 *           ・敵人等級：第二輪 +20、第三輪 +50、第四輪 +75、第五輪以後 +100（加在地圖等級），且不低於主角（139_foeai.lvOf）。
 *           ・流程：說明 → 勾選繼承 → 選難度 → 列出保留／失去 → 兩次確認 → 存檔後重新載入，回到標題「繼續旅程」即從序章開始。
 * 存檔    : save.rb = { n: 已轉生次數, pb: {夥伴: 額外技能點}, hist: [[時間, 難度, 繼承]] }。
 * 依賴    : 07_rpg（fresh／d）、49_party／51_party_grow（comp、earned）、73_diff（GDIFF.open／cleared）、26_boss（b_izanami 圖）、52_hub（marks／travel）、18_world（WORLD.meta）。
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, H = G.H, S = () => G.SAVE.data, F = () => G.SAVE.data.flags, say = (who, text) => ({ who, text }), act = fn => ({ do: fn });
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
  (function hkP() { const PY = G.PARTY; if (!PY || !PY.earned) return setTimeout(hkP, 80); const e0 = PY.earned; PY.earned = id => e0(id) + (((S().rb || {}).pb || {})[id] || 0); })();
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
  (function hkD() { if (!G.drawNpc) return setTimeout(hkD, 60); const d0 = G.drawNpc; G.drawNpc = function (n) { if (!n || !n._iz) return d0.apply(this, arguments);
      const u = G.ANIM.get('b_izanami'), r = u && u.act.izanami_idle_right3q; if (!r) return; n.t++; const f = r.f[Math.floor(n.t / 10) % r.f.length], L = r.f.map(q => q[5]).sort((a, b) => a - b), vh = L[L.length >> 1] || 200, s = SC.depth(n.y), sc = G.HERO_H * 1.05 * s / vh, c = G.ctx;   /* r3.205.0：對位修好後恢復待機動畫（衣袖、頭髮會動，不再左右抖）；面向主角 */   /* r3.202.0：伊邪那美固定站姿（原本各格對位不齊，看起來一直抖）、縮到跟主角差不多高 */
      c.save(); c.fillStyle = 'rgba(20,14,8,.25)'; c.beginPath(); c.ellipse(n.x, n.y, G.HERO_H * s * 0.35, G.HERO_H * s * 0.08, 0, 0, 6.283); c.fill(); c.restore();
      G.ANIM.draw(u, f, n.x, n.y, sc, G.H.x < n.x, Math.min(1, n.t / 30)); }; })();
  /* ---------- 入口／出口／伊邪那美互動點 ---------- */
  function marks() { if (!G.HUB || !G.HUB.marks) return; const M = G.HUB.marks;
    if (SC.id === 'hub_shrine' && cleared() && !M.some(m => m.id === 'rb_in')) { const d = SC.def, c = (d.nodes || {}).hall_stand || (d.nodes || {}).center || d.start || [800, 575], p = (SC.snap && SC.snap(c[0], c[1] - 40, 'walk', 120)) || c;   /* r3.286.0：入口改到拜殿正中、參拜位置上方 */
      M.push({ id: 'rb_in', q: 1, x: p[0], y: p[1], label: '內殿', kind: 'look', main: false, run: () => G.HUB.travel(0, '你們推開內殿的門，空氣忽然冷了下來……', [], ID) }); }
    if (SC.id === ID) { if (!M.some(m => m.id === 'rb_out')) M.push({ id: 'rb_out', q: 1, x: 150, y: 580, label: '離開內殿', kind: 'look', main: false, run: () => G.HUB.travel(0, '', [], 'hub_shrine') });
      if (!M.some(m => m.id === 'rb_iz')) M.push({ id: 'rb_iz', q: 1, x: 836, y: 560, label: '伊邪那美', kind: 'talk', main: false, lh: 1.3, run: ritual }); } }
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY); let fx = null; G.STORY.onEnter = function (id) { if (fx !== G.SAVE.data) { fx = G.SAVE.data; try { fixOld(); } catch (e) { console.warn('rebirth fix', e); } } const r = en0(id); try { reg(); placeIz(); } catch (e) {} G.STORY.later(10, marks); return r; };
    const st0 = G.STORY.step.bind(G.STORY); let tk = 0; G.STORY.step = function () { st0(); if (++tk % 30 === 0) try { marks(); } catch (e) {} }; })();
  /* ======================= 轉生儀式 ======================= */
  const CAT = [['lv', '等級與巔峰'], ['skill', '技能與修練'], ['gem', '勾玉'], ['money', '錢與素材']];
  const quota = () => Math.min(CAT.length, 2 + rbN());
  const DN = () => (G.GDIFF || []).map ? G.GDIFF.map(x => x.n) : ['輕鬆', '普通', '困難', '修羅', '無間'];
  let SEL = null, DIF = 1;
  function fate() { const f = F(), e = f.ending;
    if (f.endBreak) return [say('izanami', '你把珠心毀了。門再也關不上，只能靠各地的人，一代一代守下去。'), say('izanami', '……回去以後，也許能找到不必毀掉它的路。')];
    if (e === 'storm') return [say('izanami', '那天的雨，到現在還沒停。白丸每天坐在鳥居下，望著後山。'), say('izanami', '……回去以後，別讓妖怪們再缺席。')];
    if (e === 'nameless') return [say('izanami', '神社裡那位溫柔的守護者，名字已經沒有人叫得出來了。……我還記得。'), say('izanami', '回去以後，別再讓她一個人守。')];
    if (e === 'true' && f.domaGave) return [say('izanami', '大家都在，她的手也是暖的。……那個陰陽師，也還活著。'), say('izanami', '可是三百年前那一夜，還有一個人沒有回來。'), say('izanami', '回去以後，去找新的契機吧。這一回，命運也許會不一樣。')];
    if (e === 'true') return [say('izanami', '大家都在，她的手也是暖的。'), say('izanami', '只是那個陰陽師，最後碎在了自己吞下的玉裡。……回去以後，也許能早一點拉住他。')];
    return []; }
  function ritual() {
    /* r3.277.0：台詞重寫（伊邪那美＝第一個守珠者；轉生＝把時間的線捲回去，世界會忘記這一趟） */
    if (!cleared()) return G.DLG.start([say('izanami', '……寶珠還在哭。你的路，還沒走到盡頭。'), say('izanami', '等這一場約定有了結果，再來找我。')]);
    const met = rbN() > 0; SEL = new Set(); DIF = S().gdiff === undefined ? 1 : S().gdiff;
    G.DLG.start([say('izanami', met ? '……是你。黃泉很少有人記得回來的路。' : '你走進來了。這裡很久沒有活人的腳步聲。'),
      say('izanami', '寶珠安靜下來了。可是被忘記的東西，從來不會真的消失——它們只是沉進了黃泉，沉在我身邊。'),
      ...fate(),   /* r3.284.0：依這一輪的結局，說不同的話；真結局且道摩存活才提示第二輪的契機 */
      say('izanami', '我可以把時間的線捲回去，讓你回到旅途開始的那一天。'),
      say('izanami', '回去以後，你結下的緣、走過的路，這個世界都會忘記。……就像當年，它忘記了我。'),
      say('izanami', '但我記得。你想帶走的東西，我替你收著，放回你的手心。'),
      say('izanami', '只是，大禍津日也會記得你。這一次，它會醒得更早，下手也更重。'),
      { choice: [{ label: '請把線捲回去', then: [act(() => G.STORY.later(1, page))] }, { label: '我還想留在這裡', then: [say('izanami', '……那就去吧。被記得的日子，要好好過。')] }] }]); }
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
    G.DLG.start([say('izanami', '下一輪的難度？（只能同級或更高）'), { choice: L.map(i => ({ label: dn[i] + (i === cur ? '（目前）' : ''), then: [act(() => { DIF = i; G.STORY.later(1, sum); })] })).concat([{ label: '返回', then: [act(() => G.STORY.later(1, pick))] }]) }]); }
  function sum() { const dn = DN(), keep = CAT.filter(([k]) => SEL.has(k)).map(c => c[1]), lose = CAT.filter(([k]) => !SEL.has(k)).map(c => c[1]);
    G.DLG.start([say('', '【保留】名物裝備、隱藏夥伴、頭目好感與禮物、夥伴技能點（轉成額外點數）' + (keep.length ? '、' + keep.join('、') : '')),
      say('', '【失去】主線與支線進度、章節、頭目紀錄、一般裝備、入住頭目' + (lose.length ? '、' + lose.join('、') : '') + '。'),
      say('', '難度：' + dn[DIF] + '　敵人等級 +' + RBB[Math.min(4, rbN() + 1)]),
      { choice: [{ label: '轉生', then: [act(() => G.STORY.later(1, confirm2))] }, { label: '重新選擇', then: [act(() => G.STORY.later(1, pick))] }, { label: '先不轉生', then: [] }] }]); }
  function confirm2() { G.DLG.start([say('izanami', '線一旦捲回去，就解不開了。'), say('izanami', '……閉上眼睛。醒來的時候，你會聽見神社的鈴聲。'), { choice: [{ label: '閉上眼睛', then: [act(doRebirth)] }, { label: '再想一想', then: [act(() => G.STORY.later(1, page))] }] }]); }
  /* ---------- 執行 ---------- */
  function doRebirth() { let last = null; try { last = G.BOOK && G.BOOK.snap ? G.BOOK.snap() : null; } catch (e) { console.warn('book snap', e); }   /* r3.291.0：神諭之地記——記下這一輪 */
    const old = JSON.parse(JSON.stringify(S())), od = old.rpg || {}, PY = G.PARTY, pb = {};
    for (const id in (od.comp || {})) { if (HIDDEN.includes(id)) continue; try { pb[id] = PY && PY.earned ? PY.earned(id) : 0; } catch (e) {} }
    G.SAVE.newGame(); const s = S(); s.rpg = G.RPG.fresh(); const d = s.rpg, f = s.flags;
    s.rb = { n: ((old.rb && old.rb.n) || 0) + 1, pb, hist: ((old.rb && old.rb.hist) || []).concat([[Date.now(), DIF, [...SEL]]]),
      hint: (old.rb && old.rb.hint) || (old.flags && old.flags.ending === 'true' && old.flags.domaGave) ? 1 : 0, ng2: (old.rb && old.rb.ng2) || 0, last: last || (old.rb && old.rb.last) || null };   /* r3.285.0：聽過伊邪那美的提示（第二輪隱藏線用） */
    s.gdiff = DIF; f.runMin = DIF; for (const k in (old.flags || {})) if (/^clear_/.test(k)) f[k] = old.flags[k]; f.everClear = 1;
    for (const id of HIDDEN) if (old.flags && old.flags['join_' + id]) { f['join_' + id] = 1; if (od.comp && od.comp[id]) d.comp[id] = od.comp[id]; }
    if (old.yaff) s.yaff = old.yaff; if (old.leon) s.leon = old.leon; if (old.ygift) s.ygift = old.ygift;
    const uq = (od.bag || []).concat(Object.values(od.eq || {})).filter(it => it && (it.uq || it.kzg)); d.bag = uq.slice(0, d.bagMax || 60);
    if (SEL.has('lv')) { d.lv = od.lv || 1; d.exp = od.exp || 0; d.pk = od.pk || 0; d.pp = od.pp || 0; }
    if (SEL.has('skill')) for (const k of ['sp', 'wp', 'wsk', 'wslot', 'train', 'fate', 'job']) if (od[k] !== undefined) d[k] = od[k];
    if (SEL.has('gem')) { if (od.mg) d.mg = od.mg; }
    if (SEL.has('money')) for (const k of ['gold', 'mats', 'dm', 'yg', 'cons']) if (od[k] !== undefined) d[k] = od[k];
    /* 第二輪起勾玉直接開放：129 canOpen 讀 G.EVER */
    d.uid = Math.max(d.uid || 2, od.uid || 2); G.SAVE.dirty = true; G.SAVE.flush();
    G.UI.banner('時間的線捲回去了', DN()[DIF]); setTimeout(() => { try { location.reload(); } catch (e) { G.toTitle && G.toTitle(); } }, 1600); }
  /* r3.119.1：內殿鏡頭拉遠（可視高度至少 75% 房間）並往上偏，祭壇與伊邪那美入鏡 */
  (function hkC() { if (!SC.camTarget || !SC.view || !SC.zoom) return setTimeout(hkC, 60); const z0 = SC.zoom; SC.zoom = function () { const z = z0.apply(this, arguments); return SC.id === ID && SC.def ? Math.min(z, G.LH / (SC.def.h * 0.62)) : z; }; const ct0 = SC.camTarget.bind(SC); SC.camTarget = function () { const t = ct0(); if (SC.id !== ID || !SC.def || (SC.P3 && SC.P3.w > 0.002)) return t;   /* 遠近鏡頭本來就把主角放在畫面下方，不用再往上偏 */ const { vh } = SC.view();
      return { x: t.x, y: Math.max(vh / 2, Math.min(SC.def.h - vh / 2, t.y - vh * 0.28)) }; }; })();
  G.REBIRTH.ritual = ritual; G.REBIRTH.cleared = cleared; G.REBIRTH.ID = ID;
  G.REBIRTH._do = (sel, dif) => { SEL = new Set(sel); DIF = dif; doRebirth(); };
})();
