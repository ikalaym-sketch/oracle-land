/* ==========================================================================
 * 檔案    : js/412_tk_hero.js
 * 版本    : r3.859.0  (2026-12-28)　天下爭霸：三女神拆成三名武將、半身像換大圖、頭像方向、大型武將合戰大小、研究數量照研究所等級、談判重做（可要地、要名物）
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 說明    : 天下爭霸——英雄（純邏輯，不碰畫面）。資料：a/tk/traits.json（一般 30、特殊 76）、a/tk/items.json（名物 67）。
 *           武將狀態 S.H[名]：lv 等級、xp 經驗、gr[5] 成長加值、loy 忠誠、amb 野心（隱藏）、tr[] 特性、it[] 名物、low 忠誠偏低回合數、learn 學習中。
 *           能力：TK.hs(名)＝原始＋成長＋名物＋魅力類特性（單項上限 100）。上陣時另外加「武力 +10」類（hv 的 g 範圍）。
 *           經驗：每場仗打贏 120、打輸 60；升級需要 100＋40×等級；每升一級 1–2 項能力 +1（偏向原本高的）；Lv10／20／30 各得 1 種一般特性（最多 3 種）。
 *           忠誠：勢力主 100；其他 60–95。野心 70 以上的，每一季（9 回合）忠誠 −1。忠誠連續 6 回合低於 40 且野心 70 以上：每回合 10% 變成在野。
 *           賞賜：金 500＝忠誠 +5、金 1000＝+10；名物＝+20／15／10（神器／名物／珍品），每人最多 2 件；花 1 道命令。
 *           登用：在野武將在我方領地才能訪；成功率看使者魅力、對方野心、特性。俘虜登用看勢力主魅力；失敗留著，下回合再試。
 *           學習特性：在有研究所或校場的城，金 1000×（已有特性數＋1）、3 回合，能力門檻（類別對應能力任一 ≥ 60）。
 *           效果：特性、名物的效果 [鍵, 值, 範圍]，範圍 a 做事、c 城主、f 勢力、m 這場仗、u 本隊、g 本人上陣、x 待接。
 *             f 範圍併進 TK.tvAll（410）；m 範圍由 TK.sideTV 併進合戰的 S.tv；u／g 由 TK.hU 給 409 掛在兵、武將身上。
 *           開局不分發名物（S.F[f].items＝[]）。
 * 依賴    : 401（D.TR、D.IT）、403、404、406（TK.judge）、410（TK.tvAll）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, D = () => TK.D, S = () => TK.S, H = n => TK.S.H[n], HB = n => TK.D.HB[n];
  const rnd = () => TK.rnd();
  const TR = () => D().TR, IT = () => D().IT;
  const GOK = '・極', trOf0 = n => (TR()._by || (TR()._by = Object.fromEntries(TR().gen.map(q => [q.n, q]).concat(TR().sp.map(q => [q.n, Object.assign({ c: '特殊' }, q)]))))) [n];
  const trOf = n => { if (!n || !n.endsWith(GOK)) return trOf0(n); const C = TR()._gk = TR()._gk || {}; if (C[n]) return C[n]; const b = trOf0(n.slice(0, -GOK.length)); if (!b) return null;   /* 等級送的強化版：效果 ×1.5 */
    return (C[n] = { n, c: b.c, gk: 1, d: b.d.replace(/(\d+(?:\.\d+)?)/g, v => String(Math.round(v * 1.5 * 10) / 10)), e: b.e.map(e => [e[0], typeof e[1] === 'number' ? Math.round(e[1] * 1.5 * 1000) / 1000 : e[1], e[2]]) }); };
  const itOf = n => (IT()._by || (IT()._by = Object.fromEntries(IT().list.map(q => [q.n, q])))) [n];
  TK.trOf = trOf; TK.itOf = itOf;
  TK.isLord = n => { const h = H(n); return !!(h && h.f && D().FB[h.f] && D().FB[h.f].lead === n); };
  const hash = s => { let a = 2166136261; for (const c of s) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return (a >>> 0) / 4294967296; };

  /* ---------- 開局、舊存檔補值 ---------- */
  TK.heroFix = function () { const s = S(); if (!s) return; s.hv = s.hv || 1;
    for (const f in s.F) s.F[f].items = s.F[f].items || [];
    const spBy = {}; for (const q of TR().sp) spBy[q.w] = q.n;
    /* 舊存檔：三女神拆成三名——薇兒丹蒂、詩蔻蒂跟著兀兒德（同勢力、同地點、同等級），招式各自重發 */
    { const u = s.H['兀兒德']; if (u) for (const n of ['薇兒丹蒂', '詩蔻蒂']) if (!s.H[n] && HB(n)) { const q = s.H[n] = { f: u.f, at: u.at, busy: 0 }; if (u.lv) { Object.assign(q, { lv: u.lv, xp: 0, gr: (u.gr || [0, 0, 0, 0, 0]).slice(), it: [], low: 0, amb: Math.round(20 + hash(n) * 70), loy: u.loy, tr: [] }); for (let i = 0; i < 2; i++) { const t = pickTrait(n, q.tr, hash(n + 'T' + i)); if (t) q.tr.push(t); } if (u.cards) { delete u.cards; u.cards9 = 1; } }
          if (u.dead) q.dead = u.dead; if (u.cap) q.f = ''; } if (u && u.cards9) { delete u.cards9; if (TK.CARDS && TK.CARDS.ok && u.f && u.f !== s.pf) for (const n of ['兀兒德', '薇兒丹蒂', '詩蔻蒂']) try { TK.CARDS.auto(n); } catch (e) {} } }
    for (const n in s.H) { const h = s.H[n]; if (h.lv) continue; const r = hash(n);
      h.lv = 1; h.xp = 0; h.gr = [0, 0, 0, 0, 0]; h.it = []; h.low = 0;
      h.amb = TK.isLord(n) ? 100 : Math.round(20 + r * 70);
      h.loy = TK.isLord(n) ? 100 : h.f ? Math.round(60 + hash(n + 'L') * 35) : 0;
      h.tr = spBy[n] ? [spBy[n]] : [];
      if (!spBy[n]) { const k = Math.floor(hash(n + 'T') * 3); for (let i = 0; i < k; i++) { const t = pickTrait(n, h.tr, hash(n + 'T' + i)); if (t) h.tr.push(t); } } }   /* 沒有特殊特性的：0–2 種一般特性，偏向形象（最高的能力） */
    s.hv++; };
  /* 依能力挑一般特性：最高的能力決定類別 */
  function pickTrait(n, have, r) { const st = HB(n).s, C = TR().cats, best = st.indexOf(Math.max(...st)), cats = Object.keys(C).filter(c => C[c].includes(best));
    const L = TR().gen.filter(q => (cats.length ? cats.includes(q.c) : true) && !have.includes(q.n) && !q.e.every(e => e[2] === 'x')); if (!L.length) return null; return L[Math.floor(r * L.length)].n; }

  /* ---------- 效果 ---------- */
  const ecache = {};
  function eff(n) { const h = H(n), key = n; if (!h) return {}; const v = (h.tr || []).join(',') + '|' + (h.it || []).join(','), c = ecache[key];
    if (c && c.v === v) return c.o; const o = {};
    const add = e => { for (const [k, val, sc] of e) { const q = o[sc] = o[sc] || {}; q[k] = (q[k] || 0) + val; } };
    for (const t of h.tr || []) { const q = trOf(t); if (q) add(q.e); }
    for (const t of h.it || []) { const q = itOf(t); if (q) add(q.e); }
    ecache[key] = { v, o }; return o; }
  TK.hv = (n, k, sc) => { const o = eff(n)[sc]; return (o && o[k]) || 0; };
  TK.hU = n => Object.assign({}, eff(n).u, eff(n).g);   /* 給 409：本隊（u）＋本人（g） */
  TK.cv = (x, k) => (x && x.lord && H(x.lord) && !H(x.lord).cap && H(x.lord).f === x.o ? TK.hv(x.lord, k, 'c') : 0);   /* 城主效果 */
  TK.mvH = (L, k) => (L || []).reduce((a, n) => a + TK.hv(n, k, 'm'), 0);
  /* 勢力範圍（f）：410 的 tvAll 會呼叫 */
  TK.heroTV = function (f, o) { for (const n of TK.heroesOf(f)) { const q = eff(n).f; if (q) for (const k in q) o[k] = (o[k] || 0) + q[k]; } return o; };
  /* 合戰一方的效果：勢力＋在場武將的 m 範圍 */
  TK.sideTV = function (f, L) { const o = Object.assign({}, TK.tvAll(f)); for (const n of L || []) { const q = eff(n).m; if (q) for (const k in q) o[k] = (o[k] || 0) + q[k]; } return o; };
  TK.hBump = () => { if (S()) S().hv = (S().hv || 0) + 1; };

  /* ---------- 能力 ---------- */
  TK.hs = function (n) { const b = HB(n), h = H(n); if (!b) return [0, 0, 0, 0, 0]; const o = b.s.slice(); if (!h || !h.gr) return o;
    for (let i = 0; i < 5; i++) o[i] += h.gr[i] || 0;
    for (const t of h.it || []) { const q = itOf(t); if (q) o[q.st] += q.v; }
    o[4] += TK.hv(n, 'cha', 'g');
    return o.map(v => Math.min(100, v)); };
  TK.hsBonus = n => { const b = HB(n).s, s = TK.hs(n); return s.map((v, i) => v - b[i]); };

  /* 勢力主自己說話：不自稱屬下、不叫別人主公（22 家都一樣；435 卷軸卡、421 對話共用） */
  const LT = [[/，?請主公示下方針。/, '先定個方針吧。'], [/，請主公示下。/, '？'], [/交給屬下看著/, '由我親自看著'], [/由主公親裁/, '由我親自處理'], [/主城諸事，聽候主公吩咐。/, '主城的事，我親自處理。'], [/一切聽從主公吩咐。/, '這裡的事，我自己決定。'], [/，只待主公一聲令下。/, '，出發！'], [/，主公三思。/, '，得再想想。'], [/，主公要多帶兵糧/, '，得多帶兵糧'], [/，主公要想清楚/, '，得想清楚'], [/守軍夠了，屬下守得住/, '守軍夠了，守得住'], [/屬下照這個安排去辦。/, '就照這個安排。'], [/屬下願領/, '我親自領'],
    [/(在下|屬下)?奉(我家)?主公之命(特來|前來)?，?/, '我親自前來，'], [/主公派(在下|屬下)來/, '我親自來'], [/(在下|屬下)奉命(前來|來)?/, '我親自前來'], [/(在下|屬下)這就回去(稟報|覆命)/, '我這就回去準備'], [/我會轉告主公/, '我收下了'], [/主公聽了一定很高興/, '我很高興'], [/，?主公恐怕會不高興/, '，我不會忘記'], [/主公的意思是[，：]?/, '我的意思是，'], [/主公說了?，/, ''], [/我家主公/g, '我'], [/主公也?/g, '我'], [/(在下|屬下|末將)/g, '我']];
  TK.lordTalk = (n, t) => { if (!t || !n || !S() || !H(n) || !TK.isLord(n)) return t; let q = String(t); for (const [a, b] of LT) q = q.replace(a, b); return q; };

  /* ---------- 經驗、升級 ---------- */
  TK.xpNeed = () => 200;   /* 每 200 經驗升 1 級，最高 Lv50 */
  TK.mainSt = n => { const b = HB(n).s; return b.indexOf(Math.max(...b)); };   /* 主屬性＝得意項目（原始最高的能力） */
  TK.gainXp = function (n, v) { const h = H(n); if (!h || !h.lv || h.dead) return; h.xp += Math.round(v * (1 + (h.f && TK.polV ? TK.polV(h.f, 'horo') : 0)));   /* 政策 母衣眾 */ if (h.lv >= 50) { h.xp = 0; return; }
    while (h.lv < 50 && h.xp >= TK.xpNeed(h.lv)) { h.xp -= TK.xpNeed(h.lv); h.lv++;
      const ms = TK.mainSt(n), cur = TK.hs(n); if (cur[ms] < 100) h.gr[ms]++;   /* 每級：主屬性 +1、其他隨機一項 +1；每 10 級五項全 +1 */
      const O = [0, 1, 2, 3, 4].filter(i => i !== ms && cur[i] < 100); if (O.length) h.gr[O[Math.floor(rnd() * O.length)]]++;
      if (h.lv % 10 === 0) for (let i = 0; i < 5; i++) h.gr[i]++;
      const q = h.f === S().pf ? (S().hq = S().hq || []) : null;   /* 玩家的升級訊息：回合結束時一起顯示 */
      if (TR().lvAt.includes(h.lv)) TK.trOffer(n, h.lv);
      if (q) q.push({ k: 'lvup', n, lv: h.lv }); }
    if (h.lv >= 50) h.xp = 0; TK.hBump(); };
  /* 等級特性（Lv10／30／50）：給 3 個候選；Lv30、50 是強化版，並有 15%／30% 機率出現特殊特性。玩家：存到 S.tro 等選；電腦：有空位就拿第一個 */
  TK.trCands = function (n, lv) { const h = H(n), have = new Set((h.tr || []).map(t => t.replace(GOK, ''))), st = HB(n).s, Cc = TR().cats, best = st.indexOf(Math.max(...st)), pc = Object.keys(Cc).filter(c => Cc[c].includes(best));
    const ok = q => !have.has(q.n) && !q.e.every(e => e[2] === 'x'), A = TR().gen.filter(q => ok(q) && pc.includes(q.c)), B = TR().gen.filter(q => ok(q) && !pc.includes(q.c)), out = [];
    const take = L => { if (!L.length) return; const i = Math.floor(rnd() * L.length); out.push(L.splice(i, 1)[0].n); };
    take(A); take(A.length ? A : B); take(B.length ? B : A); const g = lv >= 30 ? out.map(t => t + GOK) : out;
    const spP = lv >= 50 ? 0.3 : lv >= 30 ? 0.15 : 0; if (spP && rnd() < spP) { const used = new Set(); for (const k in S().H) for (const t of S().H[k].tr || []) used.add(t);
      const L = TR().sp.filter(q => !used.has(q.n) && !q.e.every(e => e[2] === 'x')); if (L.length) g[g.length - 1] = L[Math.floor(rnd() * L.length)].n; }
    return g; };
  TK.trOffer = function (n, lv) { const h = H(n); if (!h) return; const L = TK.trCands(n, lv); if (!L.length) return;
    if (h.f && h.f === S().pf) { (S().tro = S().tro || []).push({ n, lv, L }); return; }
    if (h.tr.length < TR().max) h.tr.push(L[0]); };
  /* 玩家選：t＝要拿的特性，rp＝要換掉的（滿了才要），t 為 null＝放棄 */
  TK.trTake = function (n, t, rp) { const h = H(n), Q = S().tro || []; const i = Q.findIndex(q => q.n === n); if (i < 0) return '沒有待選的特性'; if (t && !Q[i].L.includes(t)) return '不在候選裡';
    if (t) { if (h.tr.length >= TR().max) { const j = h.tr.indexOf(rp); if (j < 0) return '要選一個換掉的特性'; const r = trOf(rp); if (r && r.c === '特殊') return '特殊特性不能替換'; h.tr.splice(j, 1); } h.tr.push(t); }
    Q.splice(i, 1); TK.hBump(); return true; };
  /* 打完一仗（406 呼叫）：贏 120、輸 60 */
  TK.battleXp = function (win, lose) { const kb = 50 * Math.min(3, (lose || []).length); for (const n of win || []) TK.gainXp(n, 120 + kb); for (const n of lose || []) TK.gainXp(n, 60); };   /* 打完一仗：贏 120＋每個擊敗的敵將 50（最多算 3 個）；輸 60 */

  /* ---------- 修練所：指定能力 +1～2，沒指定的有機率其中一項 +1；最高級可指定 2 項；每項每人最多 10 次 ---------- */
  const SHN = () => (D().N.hero && D().N.hero.shuren) || { gold: 300, max: 10, side: 0.1 };
  TK.shurenLv = x => (x && x.b || []).reduce((m, b) => (b && b.k === 'shuren' ? Math.max(m, b.lv) : m), 0);
  TK.shurenPick = x => (TK.shurenLv(x) >= ((D().N.bld.shuren || {}).max || 5) ? 2 : 1);   /* 可以指定幾項 */
  TK.shurenCost = (n, x) => Math.round(SHN().gold * ((H(n).ts || 0) + 1) * (1 - (x && TK.ZONE ? TK.ZONE.val(x, 'shurenC') : 0)));   /* 第幾次修練 × 300；432 修驗町 */
  TK.shurenMax = x => SHN().max + (x && TK.ZONE && TK.ZONE.fn(x, 'shurenPlus') ? 2 : 0);
  TK.shurenOk = function (f, id, n, P) { const x = S().X[id], h = H(n), fs = S().F[f]; if (!x || x.o !== f || !x.city) return '不是自己的城'; const lv = TK.shurenLv(x); if (!lv) return '這座城沒有修練所';
    if (!h || h.f !== f || h.cap || h.dead) return '不是我方武將'; if (h.busy || h.arm || h.learn) return '武將正在忙';
    if (!P || !P.length) return '先選要修練的能力'; if (P.length > TK.shurenPick(x)) return '最多選 ' + TK.shurenPick(x) + ' 項'; const tn = h.tn || [];
    if ((h.ts || 0) >= TK.shurenMax(x)) return '修練次數已用完';   /* 每人合計 10 次（指定 2 項也算 1 次） */ if (fs.cmd <= 0) return '命令不足'; if (fs.res.gold < TK.shurenCost(n, x)) return '金不足'; return true; };
  TK.shuren = function (f, id, n, P) { const ok = TK.shurenOk(f, id, n, P); if (ok !== true) return ok; const h = H(n), fs = S().F[f], x = S().X[id];
    fs.res.gold -= TK.shurenCost(n, x); fs.cmd--; h.busy = 1; h.tn = h.tn || [0, 0, 0, 0, 0]; for (const i of P) h.tn[i]++; h.ts = (h.ts || 0) + 1;   /* 次數在派出時就算 */
    TK.JOB.add({ n, f, k: 'shuren', id, P: P.slice(), side: SHN().side * TK.shurenLv(x), si: P[0], v: 0 }); TK.hBump(); return true; };   /* 428：下回合才加能力；大成功＝指定的都 +2、副屬性機率加倍 */
  /* 電腦：有修練所、金夠、命令多時，偶爾讓空閒武將修練主屬性 */
  TK.shurenAI = function (f) { const s = S(), fs = s.F[f]; if (fs.cmd < 3 || fs.res.gold < 3000 || rnd() > 0.2) return;
    for (const id of TK.citiesOf(f)) { if (!TK.shurenLv(s.X[id])) continue; const n = TK.heroesOf(f).find(q => s.H[q].at === id && !s.H[q].busy && !s.H[q].arm && !s.H[q].learn); if (!n) continue;
      TK.shuren(f, id, n, [TK.mainSt(n)]); return; } };

  /* ---------- 帶隊數（天狗兵法） ---------- */
  TK.leadAdd = n => TK.hv(n, 'leadAdd', 'a');

  /* ---------- 賞賜 ---------- */
  TK.loyCap = n => 100 - TK.hv(n, 'loyCap', 'g');
  TK.rewardGain = (n, base) => Math.round(base * (1 + TK.hv(n, 'rewardK', 'g')));
  TK.reward = function (f, n, kind) { const h = H(n), s = S().F[f]; if (!h || h.f !== f || h.cap) return '不是我方武將'; if (TK.isLord(n)) return '勢力主不需要賞賜';
    if (s.cmd <= 0) return '命令不足';
    if (/^g\d+$/.test(kind)) { const g = Math.max(100, Math.min(1000, +kind.slice(1)));   /* r3.826：金額 100～1000 */ if (s.res.gold < g) return '金不足'; s.res.gold -= g; s.cmd--; h.loy = Math.min(TK.loyCap(n), h.loy + TK.rewardGain(n, g / 100)); return true; }
    const i = s.items.indexOf(kind); if (i < 0) return '沒有這件名物'; if (h.it.length >= IT().max) return '最多持有 ' + IT().max + ' 件';
    s.items.splice(i, 1); h.it.push(kind); s.cmd--; h.loy = Math.min(TK.loyCap(n), h.loy + TK.rewardGain(n, IT().loy[itOf(kind).r] || 10)); TK.hBump(); return true; };
  TK.takeItem = function (f, n, t) { const h = H(n), s = S().F[f]; if (!h || h.f !== f) return '不是我方武將'; const i = h.it.indexOf(t); if (i < 0) return '沒有這件名物';
    h.it.splice(i, 1); s.items.push(t); h.loy = Math.max(0, h.loy - 5); TK.hBump(); return true; };

  /* ---------- 武將關係值（−100～100）：S.HR['甲|乙']；沒記錄時依出身算初始值：同家 +30、宿敵 −50、其他 0 ---------- */
  const RIV = [['源賴光', '酒吞童子'], ['源賴光', '茨木童子'], ['安倍晴明', '道滿'], ['安倍晴明', '道摩'], ['須佐之男', '八岐大蛇'], ['宙斯', '克洛諾斯'], ['奧丁', '芬里爾'], ['雅典娜', '美杜莎'], ['建御雷', '雷獸王'], ['蒼真', '道摩'], ['源義經', '武藏坊弁慶']].filter(q => q[0] !== '源義經');
  const rk = (a, b) => (a < b ? a + '|' + b : b + '|' + a), HB0 = () => { const m = {}; for (const h of TK.D.H || []) m[h.n] = h.f || ''; return m; }; let HBM = null;
  TK.hrel = function (a, b) { if (!a || !b || a === b) return 0; const R = S().HR = S().HR || {}, k = rk(a, b); if (R[k] !== undefined) return R[k]; HBM = HBM || HB0();
    if (RIV.some(q => (q[0] === a && q[1] === b) || (q[0] === b && q[1] === a))) return -50; return HBM[a] && HBM[a] === HBM[b] ? 30 : 0; };
  TK.hrelAdd = function (a, b, v) { if (!a || !b || a === b) return; const R = S().HR = S().HR || {}, k = rk(a, b); R[k] = Math.max(-100, Math.min(100, TK.hrel(a, b) + v)); };
  TK.hrelList = (n, L) => (L || Object.keys(S().H)).filter(q => q !== n && S().H[q] && !S().H[q].dead).map(q => [q, TK.hrel(n, q)]);
  TK.hrelArmyK = L => { let hi = false, lo = false; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const v = TK.hrel(L[i], L[j]); if (v >= 60) hi = true; if (v <= -40) lo = true; } return (hi ? 0.1 : 0) - (lo ? 0.1 : 0); };   /* 同隊：交好 +10%、不和 −10% */
  TK.hrelTurn = function () { const s = S(); for (const id in s.X) { const x = s.X[id]; if (!x.city || !x.o) continue; const L = Object.keys(s.H).filter(n => s.H[n].f === x.o && s.H[n].at === id && !s.H[n].cap && !s.H[n].dead);
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (TK.hrel(L[i], L[j]) <= -60) for (const n of [L[i], L[j]]) if (!TK.isLord(n)) s.H[n].loy = Math.max(0, s.H[n].loy - 1); } };   /* 同城不和：忠誠慢慢掉 */
  /* ---------- 登用 ---------- */
  TK.hireBonus = (f, n) => TK.hv(n, 'hire', 'a') + TK.TV(f, 'hire');
  TK.visitRate = function (f, env, t) { const c = TK.hs(env)[4], a = H(t).amb || 50, big = Math.min(0.15, TK.citiesOf(f).length * 0.02);
    const st = TK.hs(t), sum = st.reduce((u, v) => u + v, 0), fame = Math.max(0, Math.min(0.12, (sum - 360) / 500)), tries = Math.min(0.15, ((H(t).vf || {})[f] || 0) * 0.03);   /* r3.823：名將難、多次拜訪累積好感 */
    return Math.max(0.03, Math.min(0.9, 0.04 + (c - 50) / 450 + (100 - a) / 700 + Math.min(0.04, big) - fame + tries + TK.hireBonus(f, env) + TK.hrel(env, t) / 500 + (H(t).fav && H(t).fav.f === f && H(t).fav.u >= S().t ? 0.2 : 0) + (S().X[H(t).at] ? TK.bonus(S().X[H(t).at], 'visit') : 0))); };   /* 茶屋 */
  /* ---------- r3.823：在野武將——會移動、要相鄰才能登用、要先知道才看得到 ---------- */
  const regOf = id => (id && D().S[id] ? D().S[id].r : null);
  TK.reachRegs = f => { const own = new Set(TK.sitesOf(f).map(regOf)), V = new Set(own); own.forEach(r => (D().R[r].adj || []).forEach(q => V.add(q))); return V; };   /* 自己的區＋相鄰的區 */
  TK.wildReach = (f, n) => { const h = H(n); return !!(h && h.at && TK.reachRegs(f).has(regOf(h.at))); };
  TK.wildKnown = (f, n) => !!((H(n).kn || {})[f]);
  TK.wildKnow = (f, n) => { const h = H(n); if (!h || h.f || h.dead) return; (h.kn = h.kn || {})[f] = { t: S().t, at: h.at }; };
  TK.wildCd = (f, n) => TK.dLeft(((H(n).cd2 || {})[f]) || 0);   /* 拜訪失敗後隔幾天才能再去 */
  TK.wildOk = function (f, n, needKnow) { const h = H(n); if (!h || h.f || h.dead || h.cap) return '不是在野武將'; if (needKnow && !TK.wildKnown(f, n)) return '不知道他在哪裡';
    if (!TK.wildReach(f, n)) return '他不在我方領地或相鄰的區'; const cd = TK.wildCd(f, n); if (cd > 0) return '他還不想見我們（' + cd + ' 日）'; return true; };
  TK.wildFail = (f, n) => { const h = H(n); (h.cd2 = h.cd2 || {})[f] = S().t + 6; (h.vf = h.vf || {})[f] = (h.vf[f] || 0) + 1; };
  TK.wildAt = f => Object.keys(S().H).filter(n => { const h = H(n); return !h.f && !h.cap && !h.dead && h.at && TK.wildReach(f, n) && TK.wildCd(f, n) <= 0; });
  /* 每季移動一次：一半的在野武將移到相鄰區（或同區）的據點，城、宿場、茶屋比較受歡迎；知道的人只記得最後看到的地方 */
  /* r3.825：登用後到我方的城報到（原本留在他國的據點，守城、任命都找不到人）：同區有我方據點就去那裡，否則主城 */
  /* r3.825：調任（武將換駐地，不帶兵）：天數照距離（一個人走，每天約 370）；途中不能派工、不能出陣；城主調走＝該城城主空缺 */
  TK.moveEta = (from, to) => (from === to ? 0 : TK.D.S[from] && TK.D.S[to] ? TK.tripD('', from, to, 0) : 0);
  TK.moveHero = function (f, n, to) { const s = S(), h = H(n), x = s.X[to]; if (!h || h.f !== f) return '不是我方武將'; if (!x || x.o !== f) return '目的地不是我方領地';
    if (h.at === to) return '已經在這裡'; if (h.arm) return '出征中'; if (h.cap) return '被俘中'; if (h.mv) return '正在調任途中'; if (h.away > s.t) return '請假中'; if (h.learn) return '學習中'; if (h.busy) return '正在忙別的差事';
    const t = TK.moveEta(h.at, to); if (!t) return '到不了';
    for (const id in s.X) if (s.X[id].lord === n && id !== to) { s.X[id].lord = ''; s.X[id].dl = ''; }   /* 城主調走：原城空缺 */
    h.mv = { to, dd: TK.day() + t, d0: TK.day(), from: h.at }; h.busy = 1; return true; };
  /* ---------- 使者、訪才：路上要走 ----------
   * S.TP＝[{ id, k:'dip'｜'visit', n 使者, from, to, d0 出發日, dd 抵達日, st 0 去程｜1 到了等玩家處理｜2 回程, rd 回來那天, d 內容 }]；h.tp＝id。到了之後辦事 2 天再走回來。 */
  TK.TRIP = { W: 2,
    send(k, n, to, d) { const s = S(), h = H(n); if (!h || h.f !== s.pf || h.busy || h.arm || h.cap || h.learn) return '使者正在忙'; if (!TK.D.S[to]) return '找不到地方'; const t = TK.moveEta(h.at, to); if (h.at !== to && !t) return '到不了'; s.tpId = (s.tpId || 0) + 1; const q = { id: s.tpId, k, n, from: h.at, to, d0: TK.day(), dd: TK.day() + Math.max(1, t), st: 0, d: d || {} }; (s.TP = s.TP || []).push(q); h.tp = q.id; h.busy = 1; return q; },
    get: n => (S().TP || []).find(q => q.n === n) || null, wait: () => (S().TP || []).find(q => q.st === 1) || null,
    done(q) { q.st = 2; q.d1 = TK.day(); q.rd = TK.day() + this.W + Math.max(1, q.dd - q.d0); },
    drop(q) { const s = S(), h = H(q.n); s.TP = (s.TP || []).filter(z => z !== q); if (h && h.tp === q.id) delete h.tp; } };
  TK.tpLeft = h => { const q = (S().TP || []).find(z => z.id === h.tp); if (!q) return 0; const g = Math.max(1, q.dd - q.d0), d = TK.day(); return q.st === 2 ? Math.max(0, q.rd - d) : Math.max(0, q.dd - d) + TK.TRIP.W + g; };
  TK.tripStep = function (ev) { const s = S(), day = TK.day(); for (const q of (s.TP || []).slice()) { const h = H(q.n); if (!h || h.dead || h.cap || h.f !== s.pf || h.tp !== q.id) { TK.TRIP.drop(q); continue; } if (q.st === 0 && q.dd <= day) { q.st = 1; if (!TK.defer) TK.TRIP.done(q); } else if (q.st === 2 && q.rd <= day) { TK.TRIP.drop(q); h.busy = 0; (s.fr = s.fr || []).push(q.n); ev.push(['', { k: 'arrive', n: q.n, id: h.at, bk: 1 }]); } } };
  /* 走在路上的人（調任、使者）：給地圖畫 [{ n, from, to, k 走了幾成 }] */
  TK.travelers = function () { const s = S(), day = TK.day(), L = []; for (const n in s.H) { const h = s.H[n]; if (h.f === s.pf && h.mv && h.mv.dd != null) L.push({ n, from: h.mv.from, to: h.mv.to, k: (day - (h.mv.d0 || day)) / Math.max(1, h.mv.dd - (h.mv.d0 || day)) }); } for (const q of s.TP || []) { if (q.st === 2) { const g = q.rd - q.d1 - TK.TRIP.W; L.push({ n: q.n, from: q.to, to: q.from, k: Math.max(0, (day - q.d1 - TK.TRIP.W) / Math.max(1, g)) }); } else L.push({ n: q.n, from: q.from, to: q.to, k: (day - q.d0) / Math.max(1, q.dd - q.d0) }); } return L; };
  TK.joinAt = function (f, n) { const h = H(n); if (!h) return; const own = TK.sitesOf(f), r = h.at && D().S[h.at] ? D().S[h.at].r : null; if (h.at && S().X[h.at] && S().X[h.at].o === f) return; const same = own.filter(id => D().S[id].r === r), c = same.find(id => S().X[id].city) || same[0] || S().F[f].capId; if (c) h.at = c; };
  /* r3.826：宿場、茶屋吸引在野武將——宿場每級 +120%、茶屋每棟 +60%（最多 ×6）；有宿場的城，兩區內的在野武將也會被吸引，而且每 6 回合多一次移動機會 */
  const pull = x => { const B = (x && x.b) || []; let sh = 0, ch = 0; for (const b of B) { if (!b) continue; if (b.k === 'shuku') sh = Math.max(sh, b.lv || 1); else if (b.k === 'chaya') ch++; } return { k: Math.min(6, 1 + 1.2 * sh + 0.6 * ch), sh }; };
  const within2 = r0 => { const A = new Set([r0]); for (const q of (D().R[r0] || {}).adj || []) { A.add(q); for (const z of (D().R[q] || {}).adj || []) A.add(z); } return A; };
  TK.wildMove = function () { const s = S(), base = s.t % 9 === 4, extra = s.t % 6 === 1; if (!base && !extra) return; const ids = Object.keys(s.X), SH = ids.filter(id => s.X[id].city && pull(s.X[id]).sh > 0);
    for (const n in s.H) { const h = s.H[n]; if (h.f || h.dead || h.cap || !h.at || rnd() > (base ? 0.5 : 0.15)) continue; const r0 = regOf(h.at), R1 = new Set([r0].concat(D().R[r0] ? D().R[r0].adj || [] : [])), R2 = within2(r0);
      const far = SH.filter(id => R2.has(regOf(id)) && !R1.has(regOf(id)));   /* 兩區內有宿場的城 */
      if (!base && !far.length && !SH.some(id => R1.has(regOf(id)))) continue;   /* 加開的那次只給附近有宿場的武將 */
      const L = ids.filter(id => R1.has(regOf(id)) && id !== h.at).concat(far.filter(id => id !== h.at));   /* 加開的那次也是正常移動，只是附近有宿場才有 */
      if (!L.length) continue; let tot = 0; const W = L.map(id => { const x = s.X[id], w = (x.city ? 3 : 1) * pull(x).k * (R1.has(regOf(id)) ? 1 : 0.15); tot += w; return w; });   /* 兩區外的宿場吸引力打折 */
      let k = rnd() * tot, i = 0; for (; i < L.length - 1; i++) { k -= W[i]; if (k <= 0) break; } h.at = L[i]; const x9 = s.X[L[i]]; if (x9 && x9.city && x9.o === s.pf) { TK.wildKnow(s.pf, n); if (TK.log) TK.log(L[i], { k: 'rin', hn: n }); } }   /* 走進我方的城：馬上知道他來了 */
    if (!base) return;
    for (const f in s.F) { if (!s.F[f].alive) continue; const spy = TK.citiesOf(f).some(id => TK.bonus(s.X[id], 'spy') > 0) || (TK.ZONE && TK.ZONE.ffn(f, 'intelAll'));   /* 忍者屋敷、忍びの里：看得到的區裡的在野武將 */
      if (!spy) continue; const V = TK.visRegs ? TK.visRegs(f) : new Set(); for (const n in s.H) { const h = s.H[n]; if (!h.f && !h.dead && !h.cap && h.at && V.has(regOf(h.at))) TK.wildKnow(f, n); } } };
  TK.visit = function (f, env, t) { const s = S().F[f], h = H(t), e = H(env);
    { const ok = TK.wildOk(f, t, f === S().pf); if (ok !== true) return ok; }
    if (!e || e.f !== f || e.busy || e.arm) return '武將正在忙'; if (h.tried === S().t) return '剛拜訪過'; if (s.cmd <= 0) return '命令不足';
    s.cmd--; e.busy = 1; h.tried = S().t; if (TK.gainXp) TK.gainXp(env, (TK.D.N.hero && TK.D.N.hero.xpWork) || 0); if (rnd() >= TK.visitRate(f, env, t)) { TK.wildFail(f, t); return false; }
    h.f = f; h.loy = Math.round(55 + TK.hs(env)[4] * 0.3); h.low = 0; TK.joinAt(f, t); TK.hBump(); return true; };
  /* 俘虜登用（406 TK.judge 呼叫）：看勢力主魅力 */
  TK.capRate = function (by, n) { const L = D().FB[by].lead, c = TK.hs(L)[4], a = H(n).amb || 50;
    return Math.max(0.05, Math.min(0.95, 0.2 + (c - 50) / 150 + (100 - a) / 250 + TK.hireBonus(by, L) + TK.hv(L, 'hireCap', 'a'))); };
  TK.capHire = function (by, n) { const p = S().P.find(q => q.n === n); if (p && p.tried === S().t) return '剛勸過，過幾天再說'; if (p) p.tried = S().t;
    return rnd() < TK.capRate(by, n) ? true : n + ' 拒絕登用'; };

  /* ---------- 學習特性 ---------- */
  TK.canLearnAt = n => { const x = S().X[H(n).at]; return !!(x && x.city && x.o === H(n).f && (x.b || []).some(b => b && (b.k === 'kenkyu' || b.k === 'kojo'))); };
  TK.learnCost = n => TR().learnGold * ((H(n).tr || []).length + 1);
  TK.learnT = n => Math.max(1, Math.round(TR().learnT * (1 - TK.hv(n, 'learnT', 'a'))));
  TK.learnOk = function (n, t) { const q = trOf(t), st = TK.hs(n); if (!q || q.c === '特殊') return '不能學'; if (H(n).tr.includes(t)) return '已經有了';
    return (TR().cats[q.c] || []).some(i => st[i] >= TR().need) ? true : '能力不足'; };
  /* 幾天後有空（0＝現在就能派；出征的看抵達、調任看到任、學習看剩餘、負傷請假看期滿） */
  TK.freeIn = function (n) { const s = S(), h = H(n), day = TK.day(); if (!h || h.dead || h.cap) return 0; let t = h.bz != null ? h.bz - day : h.busy && !h.arm && !h.mv && !h.learn && !h.tp && !(h.hurt > s.t) && !(h.away > s.t) ? 10 : 0; if (h.learn) t = Math.max(t, TK.learnD(h)); if (h.away > s.t) t = Math.max(t, TK.dLeft(h.away)); if (h.hurt > s.t) t = Math.max(t, TK.dLeft(h.hurt)); if (h.mv) t = Math.max(t, h.mv.dd - day); if (h.tp) t = Math.max(t, TK.tpLeft ? TK.tpLeft(h) : 1); if (h.arm) { const a = s.A.find(q => q.id === h.arm); if (a) t = Math.max(t, TK.eta(a)); } return Math.max(0, t); };
  TK.learnD = h => (h.learn ? (h.learn.dd != null ? Math.max(1, h.learn.dd - TK.day()) : (h.learn.left || 1) * 10) : 0);   /* 學特性還要幾天 */
  TK.learn = function (f, n, t) { const s = S().F[f], h = H(n); if (!h || h.f !== f) return '不是我方武將'; if (h.busy || h.arm) return '武將正在忙'; if (h.learn) return '正在學習';
    if (h.tr.length >= TR().max) return '最多 ' + TR().max + ' 種特性'; if (!TK.canLearnAt(n)) return '要在有研究所或校場的城'; const ok = TK.learnOk(n, t); if (ok !== true) return ok;
    const g = TK.learnCost(n); if (s.res.gold < g) return '金不足'; if (s.cmd <= 0) return '命令不足';
    s.cmd--; s.res.gold -= g; h.learn = { n: t, left: TK.learnT(n) }; h.busy = 1; return true; };
  TK.forget = function (f, n, t) { const h = H(n); if (!h || h.f !== f) return '不是我方武將'; const q = trOf(t); if (!q || q.c === '特殊') return '特殊特性不能遺忘';
    const i = h.tr.indexOf(t); if (i < 0) return '沒有這個特性'; h.tr.splice(i, 1); TK.hBump(); return true; };

  /* ---------- 每回合（403 endTurn：行動重置之後） ---------- */
  TK.heroTurn = function (ev) { const s = S(), season = s.t % 9 === 0; if (s.hq && s.hq.length) { ev.push(...s.hq.slice(-6)); s.hq = []; }
    for (const n in s.H) { const h = s.H[n]; if (!h.lv || h.dead) continue;
      if (!h.f || h.cap || TK.isLord(n)) continue;
      if (season) { const v = TK.polV(h.f, 'hozen'); if (v) h.loy = Math.min(TK.loyCap(n), h.loy + v); }   /* 政策 領土保全 */
      if (season && h.amb >= 70) h.loy = Math.max(h.loyMin || 0, h.loy - 1);   /* 成親、還人情：忠誠下限 */
      const x = s.X[h.at]; if (x && x.city && x.o === h.f) h.loy = Math.min(TK.loyCap(n), h.loy + TK.cv(x, 'loyCity'));
      h.low = h.loy < 40 ? (h.low || 0) + 1 : 0;
      if (h.low >= 6 && h.amb >= 70 && !h.arm && rnd() < 0.1) { const f = h.f; h.f = ''; h.low = 0; h.learn = null; for (const id in s.X) if (s.X[id].lord === n) { s.X[id].lord = ''; s.X[id].dl = ''; } TK.hBump(); if (f === s.pf) ev.push({ k: 'defect', n }); } }
    /* 城：治安下限（神諭之子）、城主治安加成、禍津 */
    const cur = {}; for (const f in s.F) if (s.F[f].alive) { const c = TK.TV(f, 'curse'); if (c) cur[f] = c; }
    for (const id in s.X) { const x = s.X[id]; if (!x.city || !x.o) continue;
      x.dev.sec = Math.min(TK.devCap('sec'), x.dev.sec + TK.cv(x, 'secCity'));
      for (const f in cur) if (f !== x.o && D().R[D().S[id].r].adj.concat([D().S[id].r]).some(r => TK.regOwner(r) === f)) x.dev.sec = Math.max(0, x.dev.sec - cur[f]);
      const mn = TK.TV(x.o, 'secMin'); if (mn) x.dev.sec = Math.max(x.dev.sec, mn); } };
  /* 旱災：相鄰區有「旱災」的敵方 → 糧 −20%（403 收入用） */
  TK.drought = function (id, f) { const r = D().S[id].r; let m = 0; for (const q of D().R[r].adj.concat([r])) { const o = TK.regOwner(q); if (o && o !== f) m = Math.max(m, TK.TV(o, 'drought')); } return m; };

  /* ---------- 電腦 ---------- */
  TK.aiHero = function (f) { const s = S(), fs = s.F[f]; if (!fs || !fs.alive) return;
    /* r3.825：沒有城主的城（攻下的、城主被俘、升城後）補任：政治高、沒出征、不是別城城主的武將，前線、治安低的城優先 */
    { const lords = new Set(Object.values(s.X).filter(x => x.lord && x.city).map(x => x.lord)); const L = TK.citiesOf(f).filter(id => { const x = s.X[id], h = x.lord && H(x.lord); return !h || h.f !== f || h.cap || h.dead; });
      for (const id of L.sort((a, b) => s.X[a].dev.sec - s.X[b].dev.sec)) { const n = TK.heroesOf(f).filter(q => !TK.isLord(q) && !lords.has(q) && !H(q).arm && !H(q).cap && !H(q).learn).sort((a, b) => TK.hs(b)[3] - TK.hs(a)[3])[0]; if (!n) break; if (TK.setLord(f, id, n) === true) lords.add(n); }
      const all = new Set(Object.values(s.X).filter(x => x.lord).map(x => x.lord)), idle = TK.heroesOf(f).filter(q => !TK.isLord(q) && !all.has(q) && !H(q).arm && !H(q).cap && !H(q).learn && !H(q).busy);   /* v5：閒置武將（留 2 位）派去據點當領主 */
      if (idle.length > 2) { const id = TK.sitesOf(f).filter(q => !s.X[q].city && !s.X[q].lord).sort((a, b) => s.X[b].lv - s.X[a].lv)[0]; if (id) TK.setRyo(f, id, idle.sort((a, b) => TK.hs(b)[3] - TK.hs(a)[3])[0]); } }
    for (const n of TK.heroesOf(f)) { if (fs.cmd <= 1) break; const h = s.H[n]; if (TK.isLord(n) || h.loy >= 50 || fs.res.gold < 3000) continue; TK.reward(f, n, h.loy < 35 ? 'g1000' : 'g500'); }
    if (fs.cmd > 2) { const W = TK.wildAt(f); if (W.length && rnd() < 0.12) {   /* r3.823：電腦不再每回合狂拜訪 */ const env = TK.heroesOf(f).filter(n => !s.H[n].busy && !s.H[n].arm).sort((a, b) => TK.hs(b)[4] - TK.hs(a)[4])[0]; if (env) TK.visit(f, env, W[0]); } }
    if (fs.cmd > 2 && fs.res.gold > 6000 && rnd() < 0.15) { const L = TK.heroesOf(f).filter(n => !s.H[n].busy && !s.H[n].arm && !s.H[n].learn && s.H[n].tr.length < TR().max && TK.canLearnAt(n));
      for (const n of L) { const t = TR().gen.find(q => TK.learnOk(n, q.n) === true && !q.e.every(e => e[2] === 'x')); if (t && TK.learn(f, n, t.n) === true) break; } }
    TK.shurenAI(f); };
})();
