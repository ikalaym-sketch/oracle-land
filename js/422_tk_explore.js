/* ==========================================================================
 * 檔案    : js/422_tk_explore.js
 * 版本    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.837.0  (2026-12-24)　天下爭霸招式重做：普攻62種三段連段、招式283招16池三級變化、玩家電腦敵將同招；頭目不走劇情機關；每招自己的卡面
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 說明    : 天下爭霸——探索與作亂（邏輯＋出發面板）。戰鬥沿用 409 的小合戰（沒有城牆），親自操作／觀戰照舊。
 *           妖氣 S.YQ[據點]＝0–100：每回合 +3（妖界 +3、所在區的城有社寺 −2）；進地圖時妖氣決定波數與強度；打完歸零，中途撤退照清掉的波數扣。
 *           作亂 S.RB[據點]＝{ k:'bandit'|'yokai', lv 1–5, t0 }：任何勢力的據點每回合 1% 出現（全圖最多 4 處；妖氣 ≥60 出妖怪巢穴，否則賊寨）；
 *             據點收入 ×(1−0.15×lv)；同區同主的城治安每回合 −1；每 6 回合升一級；電腦勢力每回合 25% 自己清掉自己地盤上的。
 *           探索戰：p＝{ k:'exp', m:'exp'|'trial', id, H, u, tr, src, bag, lv }；waves 由 S.ex 管（409 呼叫 EX.init／EX.wave）；
 *             波與波之間整備 10 秒（我方回 30%，出發城藥院再加）；兵糧袋：軍令選單使用，全軍回 25%；時間到＝撤退。
 *           結果（406 TK.resolve 轉來 EX.resolve）：兵回出發城（陣亡的一半進傷兵）、清掉的波數給資源與經驗、打完全部：妖氣歸零、作亂解除、珍品機率；打輸：武將負傷 3 回合。
 *           試煉：每區第一個社寺類據點，Lv1–5，3 波妖怪；第一次通過某級給研發點與一項特性（有空位時），之後只給經驗。
 * 依賴    : 403（TK.log）、405（兵種）、406（battleOf／resolve 轉接）、409（BT.start／step 轉接）、411、412（TK.gainXp、特性）、413（kit、資訊卡按鈕）、414（W.panels）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, EX = TK.EXP = {}, S = () => TK.S, D = () => TK.D, pf = () => TK.S.pf, rnd = () => Math.random();
  const terR = r => ((D().N.terr || {})[r] || 'plain');
  const YQ = id => (S().YQ = S().YQ || {}, S().YQ[id] === undefined ? (S().YQ[id] = 20 + Math.floor(((id.charCodeAt(0) * 37 + id.length * 11) % 41))) : S().YQ[id]);
  EX.yq = YQ;
  const RB = () => (S().RB = S().RB || {});
  EX.rb = id => RB()[id] || null;
  EX.yq = id => YQ(id);   /* r3.826：435 新版探索卡用 */
  /* 每區一處試煉地 */
  const TRN = { '01': '望山台', '02': '沉根沼澤', '03': '狐社前庭', '04': '雷鳴高原', '05': '爐殿前庭', '06': '八岐試煉場', '07': '議事院前', '08': '鬼宴會場', '09': '紡織大廳', '10': '潮見舞台',
    '11': '傳聲石窟', '12': '立約殿', '13': '世界樹丘陵', '14': '壹岐・鬼窟古墓', '15': '無名之島・白骨海岸', '16': '奧林匹斯競技場', '17': '港外海岸', '18': '天京地底・陣眼', '19': '地下宮殿・陣法廳', '20': '天池冰面',
    '21': '古木內部・煉藥遺跡', '22': '崑崙深處・女媧伏羲殿', '23': '海市蜃樓綠洲', '24': '醉仙湖岸', '25': '妖界・壺心', '26': '蚩尤祭祀地', '27': '高原封印地', '28': '墨家機關谷', C: '古都・白天', D: '雪見舊神社', W: '海邊崖洞' };
  EX.trialSite = r => (D().RS[r] || []).find(id => D().S[id].n === TRN[r]) || null;
  EX.isTrial = id => EX.trialSite(D().S[id].r) === id;
  EX.trialLv = id => ((S().TRL || {})[id] || 0);

  /* ---------- 每回合 ---------- */
  EX.turn = function () { const s = S(), R = RB(), J = new Set();
    for (const id in s.X) { const x = s.X[id]; if (x.city && x.o && TK.bonus(x, 'secT') > 0) J.add(x.o + '|' + D().S[id].r); }   /* 有社寺的城：同區同勢力的據點妖氣漲得慢 */
    for (const id in s.X) { const x = s.X[id], r = D().S[id].r, v = YQ(id);
      s.YQ[id] = Math.min(100, v + 3 + (terR(r) === 'yokai' ? 3 : 0) - (x.o && J.has(x.o + '|' + r) ? 2 : 0)); }
    for (const id in R) { const b = R[id], x = s.X[id];
      if (!x.o) { delete R[id]; continue; }
      if (x.o !== pf() && rnd() < 0.25) { delete R[id]; for (const k in x.tr) x.tr[k] = Math.max(0, x.tr[k] - 1); continue; }   /* 電腦自己清 */
      if ((s.t - b.t0) % 6 === 5 && b.lv < 5) b.lv++;
      for (const c of TK.citiesOf(x.o)) if (D().S[c].r === D().S[id].r) s.X[c].dev.sec = Math.max(0, s.X[c].dev.sec - 1); }
    if (Object.keys(R).length < 4) for (const id in s.X) { const x = s.X[id]; if (!x.o || x.city || R[id] || (s.NB && s.NB[id] > s.t) || rnd() >= 0.01) continue;   /* 城裡不出 */ if (TK.ZONE && TK.citiesOf(x.o).some(c => TK.D.S[c].r === TK.D.S[id].r && TK.ZONE.fn(s.X[c], 'yokaiLow')) && rnd() < 0.6) continue;   /* 432 大社：同區作亂機率 −60% */
      R[id] = { k: YQ(id) >= 60 ? 'yokai' : 'bandit', lv: 1, t0: s.t }; if (x.o === pf()) { TK.log(id, { k: 'rb', rk: R[id].k }); const c = TK.citiesOf(pf()).find(q => D().S[q].r === D().S[id].r); if (c && c !== id) TK.log(c, { k: 'rb', rk: R[id].k, at: id }); }
      if (Object.keys(R).length >= 4) break; } };
  EX.incK = id => { const b = RB()[id]; return b ? 1 - 0.15 * b.lv : 1; };

  /* ---------- 可不可以去 ---------- */
  EX.can = function (id, m) { const s = S(), x = s.X[id], r = D().S[id].r, f = pf();
    if (m !== 'trial' && x.o && x.o !== f && !(TK.allied && TK.allied(f, x.o))) return '只能去自己或盟友的據點、無主之地';
    const ok = rr => (D().RS[rr] || []).some(q => s.X[q].o === f); if (!ok(r) && !(D().R[r].adj || []).some(ok)) return '這一區沒有補給';
    if (!s.F[f].cmd) return '命令不足'; if (!TK.freeHeroes(f).length) return '沒有可派的武將'; return true; };
  /* 波數：探索 5～8 波（妖氣、巢穴越高越多）、試煉 5＋等級（最多 10） */
  EX.waves = (id, m, lv) => (m === 'trial' ? Math.min(10, 5 + (lv || (EX.trialLv ? EX.trialLv(id) + 1 : 1))) : Math.min(8, 5 + Math.round(YQ(id) / 40) + (RB()[id] ? Math.round(RB()[id].lv / 2) : 0)));
  EX.foeTxt = (m, n) => (m === 'trial' ? n + ' 波' : n * (n + 9) + ' 隻');   /* 探索沒有波數：寫妖怪總數（跟 431 roamStep 同一個數） */
  EX.gainK = (id, m, n) => (m === 'trial' ? 3 : Math.min(5, 1 + Math.ceil(YQ(id) / 35) + (RB()[id] ? Math.round(RB()[id].lv / 2) : 0))) * 1.6 / Math.max(1, n);   /* 每波獎勵：波數變多，整趟約為原本的 1.6 倍（敵人總數約 3 倍、時間約 2 倍） */
  EX.kOf = (id, m, lv) => TK.wildK() * (m === 'trial' ? 0.7 + 0.3 * lv : 0.8 + YQ(id) / 125 + (RB()[id] ? RB()[id].lv * 0.08 : 0));
  /* 出發城：同區或相鄰區、兵最多的我方城 */
  /* 出發：探索隊走過去（地圖上看得到，路上會遇敵）；到了才開始探索，完了在那裡待 3～5 天再走回來 */
  EX.depart = function (bp) { const s = S(), f = pf(), path = TK.path(D().S[bp.src].r, D().S[bp.id].r, bp.src, bp.id); if (!path) return '到不了'; const a = { id: s.aid++, f, from: bp.src, tgt: bp.id, mode: 'exp', path, i: 0, H: bp.H.slice(), u: bp.u, tr: bp.tr, t: 0, d0: TK.day(), n0: TK.teams(bp.tr), p0: D().S[bp.src].xy.slice(), pos: 0, wait: 0, fx: D().N.mil.ration.base * 10, fd: D().N.mil.ration.base * 10, xp: { m: bp.m, lv: bp.lv, bag: bp.bag, pur: bp.pur || 'clr' } }; for (const h of bp.H) { s.H[h].arm = a.id; s.H[h].busy = 1; } s.A.push(a); return a; };
  EX.arrived = () => (S().A || []).find(a => a.f === pf() && a.mode === 'exp' && TK.aThere(a)) || null;
  EX.begin = function (a) { const bp = { k: 'exp', m: a.xp.m, id: a.tgt, H: a.H.slice(), u: a.u.filter(q => q.n || q.c), tr: a.tr, src: a.from, bag: a.xp.bag, lv: a.xp.lv, pur: a.xp.pur, a: 1, aid: a.id };
    if (TK.LIVE && TK.LIVE.fromExp) { TK.UI.V.pnl = null; TK.LIVE.fromExp(bp, (ev, r) => { if (TK.WAR) TK.WAR.live(ev, r); }); return; }
    const B = TK.BAT.start(bp); if (!B) return; TK.CTRL.begin(B); TK.WAR.cam = 0; TK.WAR.man = 0; TK.UI.V.pnl = { k: 'war' }; };
  const PUR = EX.PUR = { clr: ['清剿', '妖氣清掉、資源最多'], way: ['探路', '這一區和鄰區看得到敵情，三個月'], man: ['尋人', '找在野武將，最多四位'], sup: ['護糧', '糧多一倍、附近的城糧產 +20%，三個月不出賊'] };
  EX.srcOf = function (id) { { const f9 = pf(), W9 = TK.sitesOf(f9).filter(q => TK.freeHeroes(f9).some(n => S().H[n].at === q && !S().H[n].learn)).map(q => [q, TK.tripD(f9, q, id, 5) || (q === id ? 0 : 999)]).sort((a, b) => a[1] - b[1]); if (W9.length && W9[0][1] < 999) return W9[0][0]; }   /* 最近、有空閒武將的據點 */ const r = D().S[id].r, adj = new Set([r].concat(D().R[r].adj || [])), L = TK.sitesOf(pf()).filter(q => adj.has(D().S[q].r)).sort((a, b) => TK.teams(S().X[b].tr) - TK.teams(S().X[a].tr)); return L[0] || S().F[pf()].capId; };

  /* ---------- 戰鬥轉接（406、409） ---------- */
  EX.battleOf = p => ({ k: 'exp', m: p.m, r: D().S[p.id].r, site: p.id, A: { f: pf(), tr: p.tr, H: p.H, u: p.u, k: 1 }, B: { f: '', tr: {}, H: [], k: EX.kOf(p.id, p.m, p.lv) }, amb: '' });
  EX.init = function (S0) { const p = S0.p, n = EX.waves(p.id, p.m, p.lv), rb = RB()[p.id]; S0.ex = { w: -1, n, rest: 0, bag: p.bag || 0, kind: p.m === 'trial' ? 'yokai' : rb ? rb.k : YQ(p.id) >= 50 || terR(D().S[p.id].r) === 'yokai' ? 'yokai' : 'bandit', heal: 0.3 * (1 + 0.1 * TK.bonus(S().X[p.src], 'wdT')) };
    S0.tmax = (n * 150 + 60) * 60; EX.wave(S0); };
  EX.wave = function (S0) { const e = S0.ex, BT = TK.BAT, r = D().S[S0.p.id].r, w = ++e.w, last = w === e.n - 1, L = (D().YT[r] || D().YT.C || []);
    if (e.kind === 'yokai' && L.length) { const lo = L.filter(y => y.t < 3), hi = L.filter(y => y.t === 3), cnt = 2 + w + (S0.p.m === 'trial' ? Math.floor(S0.p.lv / 2) : 0);
      for (let i = 0; i < cnt; i++) BT._.ykFree(S0, 1, (lo.length ? lo : L)[(i + w) % (lo.length || L.length)].k, 1);
      if (last && hi.length) BT._.ykFree(S0, 1, hi[0].k, 2); }   /* 最後一波：大型妖怪頭目 */
    else { const sd = S0.side[1], add = (k, c) => { const u = sd.U.find(q => q.k === k); if (u) u.left += c; else sd.U.push({ n: '', k, left: c }); sd.t0 += c; };
      add('yari', 2 + w); add('yumi', 1 + Math.floor(w / 2)); if (w >= 1) add('tate', 1); if (last) { add('musha', 2); add('nin', 1); } } };
  /* 409 每格呼叫：敵方清空時回 true＝還有下一波（整備中） */
  EX.step = function (S0) { const e = S0.ex; if (e.w >= e.n - 1) return false;
    if (!e.rest) { e.rest = 600; for (const u of S0.men.concat(S0.gen)) if (u.side === 0 && u.hp > 0) u.hp = Math.min(u.max, u.hp + u.max * e.heal); S0.fx.push({ k: 'heal', txt: '整備', x: S0.F.x0 + 200, y: (S0.F.y0 + S0.F.y1) / 2, t: 0, life: 90 }); }
    if (--e.rest <= 0) { e.rest = 0; EX.wave(S0); } return true; };
  EX.bag = function (S0) { const e = S0.ex; if (!e || S0.done) return '不是探索'; if (e.bag <= 0) return '兵糧袋用完了'; e.bag--; for (const u of S0.men.concat(S0.gen)) if (u.side === 0 && u.hp > 0) u.hp = Math.min(u.max, u.hp + u.max * 0.25); return null; };

  /* ---------- 結果 ---------- */
  EX.resolve = function (p, res) { const s = S(), S0 = TK.BAT.b, e = S0 && S0.ex, n = e ? e.n : EX.waves(p.id, p.m, p.lv), win = res.win === 'A' && !(S0 && S0.done && S0.done.retreat), done = win ? n : Math.max(0, e ? e.w : 0), src = s.X[p.src], ev = [];
    const A9 = p.aid ? s.A.find(a => a.id === p.aid) : null, pur = p.m === 'trial' ? 'clr' : p.pur || 'clr';
    if (!A9) { for (const k in p.tr) src.tr[k] = (src.tr[k] || 0) + p.tr[k]; TK.addTr(src.tr, {}); }   /* 剩下的兵回城（探索隊在外面的：帶著兵走回去） */
    for (const k in res.dA || {}) { const wd = Math.floor(res.dA[k] / 2); if (wd > 0) (src.wd = src.wd || []).push([k, wd, 3]); }   /* 陣亡的一半進傷兵 */
    const dk = done * EX.gainK(p.id, p.m, n), fs = s.F[pf()], lv = p.m === 'trial' ? p.lv : Math.ceil(YQ(p.id) / 20), xk = 1 + (p.H || []).reduce((a2, h) => a2 + (TK.hv ? TK.hv(h, 'explore', 'x') : 0), 0), TG = { plain: ['gold', 'food'], river: ['food', 'gold'], forest: ['wood', 'stone'], harbor: ['gold', 'food'], snow: ['stone', 'iron'], desert: ['stone', 'iron'], yokai: ['iron', 'gold'], nordic: ['wood', 'iron'] }, tg = TG[terR(D().S[p.id].r)] || TG.plain, pk9 = pur === 'way' || pur === 'man' ? 0.4 : 1, gain = pur === 'sup' ? { food: Math.round(160 * dk * Math.max(1, lv) * xk) } : { [tg[0]]: Math.round(80 * dk * Math.max(1, lv) * xk * pk9), [tg[1]]: Math.round(40 * dk * xk * pk9) }, out = [], GN = [], IT2 = [], NW = [], OT = [];   /* r3.833：戰報分列——GN 資源、IT2 名物、NW 在野武將消息、OT 其他；out 是城史用的一句話 */   /* 獎勵看地形：平原金糧、山林木石、雪原荒漠石鐵… */   /* 特性「探險」「修驗」：探索獎勵加成 */
    if (p.m !== 'trial' || EX.trialLv(p.id) >= p.lv) for (const k in gain) if (gain[k]) { fs.res[k] = (fs.res[k] || 0) + gain[k]; out.push(TK.RN[k] + ' +' + gain[k]); GN.push(TK.RN[k] + ' +' + gain[k]); }
    p.H.forEach(h => TK.gainXp && TK.gainXp(h, Math.round(40 * dk) + (win ? 80 : 0)));
    if (p.m === 'trial') { if (win && EX.trialLv(p.id) < p.lv) { (s.TRL = s.TRL || {})[p.id] = p.lv; const rp = Math.round(TK.rpGain(pf()) * (0.5 + p.lv * 0.3)); if (TK.rpAdd) TK.rpAdd(pf(), rp); out.push('研發點 +' + rp); GN.push('研發點 +' + rp);
        const ld = p.H[0], h = s.H[ld]; if (h && TK.trCands) { const L = TK.trCands(ld, Math.max(h.lv, p.lv * 10)); if (L.length) { if (h.f === s.pf) (s.tro = s.tro || []).push({ n: ld, lv: h.lv, L }); else if (h.tr.length < (D().TR.max || 3)) h.tr.push(L[0]); out.push(ld + ' 有所領悟'); OT.push(ld + ' 有所領悟'); } } } }   /* 試煉的特性改成 3 選 1（跟等級特性同一個畫面） */
    else { const q = s.YQ[p.id]; s.YQ[p.id] = win ? 0 : Math.round(q * (1 - done / n)); if (win && RB()[p.id]) { delete RB()[p.id]; out.push('作亂平定'); OT.push('作亂平定'); const c = TK.citiesOf(pf()).find(q2 => D().S[q2].r === D().S[p.id].r); if (c) s.X[c].dev.sec = Math.min(TK.devCap('sec'), s.X[c].dev.sec + 8); }
      const cl = fs.clue && fs.clue.id === p.id && fs.clue.u >= s.t; if (cl && win) delete fs.clue;   /* 名物線索：這處探索打完必得名物；中途撤退還留著 */
      if (win && (cl || rnd() < 0.25 + lv * 0.05)) { const own = new Set((fs.items || []).concat(...Object.values(s.H).map(h => h.it || []))), rk = cl || rnd() < 0.15 + lv * 0.03 ? '名物' : '珍品', L = D().IT.list.filter(q2 => q2.r === rk && !own.has(q2.n) && !q2.src); if (L.length) { const it = L[Math.floor(rnd() * L.length)]; (fs.items = fs.items || []).push(it.n); out.push('得到「' + it.n + '」'); IT2.push(it.n); } } }
    if (win && TK.wildKnow) { const r0 = D().S[p.id] && D().S[p.id].r, R2 = new Set([r0].concat((D().R[r0] || {}).adj || [])); if (pur === 'man') for (const q of [...R2]) for (const z of (D().R[q] || {}).adj || []) R2.add(z); const L = Object.keys(s.H).filter(n => { const h = s.H[n]; return !h.f && !h.dead && !h.cap && h.at && D().S[h.at] && R2.has(D().S[h.at].r) && !TK.wildKnown(pf(), n); });   /* r3.823：探索帶回附近在野武將的消息 */
      for (let k = 0; k < (pur === 'man' ? 4 : 2) && L.length; k++) { const Q = L.filter(q => TK.wildReach(pf(), q)), n = (Q.length ? Q : L)[Math.floor(rnd() * (Q.length || L.length))]; L.splice(L.indexOf(n), 1);   /* 先給馬上能去拜訪的 */ TK.wildKnow(pf(), n); NW.push([n, s.H[n].at]); } if (NW.length) out.push('得知 ' + NW.map(q => q[0]).join('、') + ' 的下落'); }
    if (win && pur === 'way') { const r9 = D().S[p.id].r, F9 = s.F[pf()]; F9.sct = F9.sct || {}; for (const q of [r9].concat((D().R[r9] || {}).adj || [])) F9.sct[q] = s.t + 9; out.push('摸清附近的敵情'); OT.push('附近的敵情看得到，三個月'); }
    if (win && pur === 'sup') { (s.NB = s.NB || {})[p.id] = s.t + 9; const R9 = new Set([D().S[p.id].r].concat((D().R[D().S[p.id].r] || {}).adj || [])), c9 = TK.citiesOf(pf()).filter(q => R9.has(D().S[q].r)); for (const q of c9) { const x9 = s.X[q]; x9.buf = x9.buf || {}; x9.buf.foodK = { u: s.t + 9, v: 0.2 }; } out.push('糧道平安'); OT.push('附近的城糧產 +20%，三個月'); }
    if (!win && !(S0 && S0.done && S0.done.retreat)) p.H.forEach(h => { if (s.H[h]) s.H[h].hurt = s.t + 3; });   /* 打輸：負傷 3 回合 */
    if (A9) { const t9 = {}; TK.addTr(t9, p.tr); A9.tr = t9; A9.u = A9.u.map(q => Object.assign({}, q, { c: Math.min(q.c, t9[q.k] || 0) })); A9.pos = TK.aRoute(A9).tot; const g9 = TK.goBack(A9, s.X[A9.from].o === pf() ? A9.from : TK.nearestOwn(pf(), D().S[p.id].r), 0, 0); if (g9 && g9.mode === 'mv') g9.hold = win ? 3 + Math.min(2, Math.round(n / 4)) : 1; }
    else p.H.forEach(h => { if (s.H[h]) { s.H[h].busy = 1; s.H[h].arm = null; } });
    const lg = { k: 'exp', m: p.m, win, done, n, at: p.id, r: out.join('、'), hn: p.H[0] }; TK.log(p.src, lg); if (p.id !== p.src && s.X[p.id].city && s.X[p.id].o === pf()) TK.log(p.id, lg);
    ev.push({ k: 'exp', m: p.m, id: p.id, win, done, n, txt: out.join('、'), gn: GN, it: IT2, nw: NW, ot: OT }); return ev; };

  /* ---------- 出發面板（413 的資訊卡按鈕開） ---------- */
  const U = TK.UI, X = U.kit;
  U.ext.exp = function (p) { const s = S(), id = p.id, f = pf(), K = TK.KIT, P = K.P, trial = p.m === 'trial', lv = p.lv || Math.min(5, EX.trialLv(id) + 1), rb = RB()[id];
    if (!p.init) { p.init = 1; p.lv = lv; p.src = EX.srcOf(id); p.sel = TK.freeHeroes(f).slice(0, 1); p.tn = Math.min(5, TK.teams(s.X[p.src].tr)); p.bag = 1; }
    const title = trial ? '試煉　' + TK.MAP.siteName(id) : (rb ? (rb.k === 'yokai' ? '討伐妖怪巢穴　' : '討伐賊寨　') : '探索　') + TK.MAP.siteName(id), fr = X.frame(title, Math.min(700, G.LW - 30), G.LH - 24), x0 = fr.x + 18, W = fr.w - 36; let y = fr.y + 44;
    /* 敵情 */
    const n = EX.waves(id, p.m, p.lv), k = EX.kOf(id, p.m, p.lv); X.box(x0, y, W, 44, 'rgba(255,250,236,.7)', 'rgba(133,79,11,.3)', 4);
    if (trial) { G.txt('等級', x0 + 12, y + 14, 12, P.sub); for (let i = 1; i <= 5; i++) X.btn(x0 + 50 + (i - 1) * 40, y + 4, 36, 30, 'Lv' + i, () => { p.lv = i; }, { fs: 12, on: p.lv === i, off: i > EX.trialLv(id) + 1, why: '要先通過上一級' }); G.txt(EX.trialLv(id) ? '已通過 Lv' + EX.trialLv(id) : '尚未通過', x0 + 260, y + 15, 12, P.acc, 'left', G.FONT_S, 900); }
    else { G.txt('妖氣', x0 + 12, y + 14, 12, P.sub); K.bar(x0 + 46, y + 9, 150, 10, YQ(id) / 100); G.txt(String(YQ(id)), x0 + 204, y + 15, 12, P.ink, 'left', G.FONT, 900); if (rb) G.txt((rb.k === 'yokai' ? '妖怪巢穴' : '賊寨') + ' Lv' + rb.lv, x0 + 250, y + 15, 12, P.ng, 'left', G.FONT_S, 900); }
    G.txt('敵勢 ' + n + ' 波', x0 + 12, y + 33, 12, P.ink, 'left', G.FONT_S, 900); const st = Math.max(1, Math.min(5, Math.round((k - 0.6) / 0.35))); G.txt('強度 ' + '★'.repeat(st) + '☆'.repeat(5 - st), x0 + 100, y + 33, 12, '#b07a10', 'left', G.FONT_S, 900); y += 52;
    /* 武將：最多 3 名，第一位帶隊 */
    G.txt('武將', x0, y + 8, 12, P.ink, 'left', G.FONT_S, 900); G.txt(p.sel.length + '／3', x0 + W, y + 8, 12, P.acc, 'right', G.FONT, 900); y += 18; const L = TK.freeHeroes(f), cw = (W - 12) / 4;
    L.slice(0, 8).forEach((h, i) => { const on = p.sel.includes(h), cx = x0 + (i % 4) * (cw + 4), cy = y + Math.floor(i / 4) * 34; X.box(cx, cy, cw, 30, on ? 'rgba(201,164,92,.35)' : 'rgba(255,250,236,.7)', on ? '#b8352a' : 'rgba(133,79,11,.3)', 4);
      TK.PORT.draw(h, cx + 3, cy + 3, 24, 24); G.txt(X.fit(h, cw - 52, 12), cx + 32, cy + 15, 12, P.ink, 'left', G.FONT_S, 900); if (on) G.txt(p.sel[0] === h ? '帶隊' : '隨行', cx + cw - 6, cy + 15, 11, P.acc, 'right', G.FONT_S, 900);
      X.push({ x: cx, y: cy, w: cw, h: 30, t: 'eh' + i, f: () => { const j = p.sel.indexOf(h); if (j >= 0) p.sel.splice(j, 1); else if (p.sel.length < 3) p.sel.push(h); } }); });
    y += Math.ceil(Math.min(8, L.length) / 4) * 34 + 6;
    /* 兵、兵糧袋 */
    const src = s.X[p.src], have = TK.teams(src.tr); G.txt('帶兵', x0, y + 10, 12, P.ink, 'left', G.FONT_S, 900); G.txt(TK.MAP.siteName(p.src) + '　駐軍 ' + have + ' 隊', x0 + 50, y + 10, 12, P.sub, 'left');
    X.btn(x0 + W - 150, y, 32, 30, '−', () => { p.tn = Math.max(0, p.tn - 1); }, { fs: 13 }); G.txt(p.tn + ' 隊', x0 + W - 98, y + 11, 13, P.ink, 'center', G.FONT, 900); X.btn(x0 + W - 66, y, 32, 30, '＋', () => { p.tn = Math.min(5, have, p.tn + 1); }, { fs: 13 }); y += 28;
    G.txt('兵糧袋', x0, y + 10, 12, P.ink, 'left', G.FONT_S, 900); TK.KIT.icon('icon_food', x0 + 62, y + 10, 16); G.txt(String(p.bag * 300), x0 + 72, y + 11, 12, P.sub, 'left', G.FONT, 900);
    X.btn(x0 + W - 150, y, 32, 30, '−', () => { p.bag = Math.max(0, p.bag - 1); }, { fs: 13 }); G.txt(p.bag + ' 袋', x0 + W - 98, y + 11, 13, P.ink, 'center', G.FONT, 900); X.btn(x0 + W - 66, y, 32, 30, '＋', () => { p.bag = Math.min(3, p.bag + 1); }, { fs: 13 });
    const ok = EX.can(id, p.m), food = p.bag * 300, why = ok !== true ? ok : !p.sel.length ? '要選武將' : (s.F[f].res.food || 0) < food ? '糧不足' : null;
    X.sealBtn(fr.x + fr.w - 140, fr.y + fr.h - 54, 120, 42, '出發', () => { if (why) { X.toast(why); return; } EX.go(p); }, 14); if (why) G.txt(why, fr.x + fr.w - 150, fr.y + fr.h - 33, 12, P.ng, 'right', G.FONT_S, 900); };
  /* 出發：從出發城抽兵，開戰（親自操作） */
  EX.go = function (p) { const s = S(), f = pf(), src = s.X[p.src], tr = {}; let left = p.tn;
    for (const k of Object.keys(src.tr).sort((a, b) => src.tr[b] - src.tr[a])) { const c = Math.min(src.tr[k], left); if (c > 0) { tr[k] = c; src.tr[k] -= c; left -= c; } } TK.addTr(src.tr, {});
    const ks = Object.keys(tr), uu = p.sel.map((h, i) => ({ n: h, k: ks.length ? ks[i % ks.length] : 'musha', c: 0 }));   /* 每位武將帶一種兵；同種的兵給第一位帶這種兵的武將，沒人帶的另成一隊 */
    for (const k of ks) { const o = uu.find(q => q.k === k && q.n); if (o) o.c += tr[k]; else uu.push({ n: '', k, c: tr[k] }); }
    s.F[f].cmd--; s.F[f].res.food -= p.bag * 300; p.sel.forEach(h => { s.H[h].arm = 'exp'; });
    const bp = { k: 'exp', pur: p.pur, m: p.m || 'exp', id: p.id, H: p.sel.slice(), u: uu.filter(q => q.n || q.c), tr, src: p.src, bag: p.bag, lv: p.lv, a: 1 }; if (EX.depart) { TK.UI.V.pnl = null; const r9 = EX.depart(bp); X.toast(typeof r9 === 'object' ? '探索隊出發，' + TK.mdTxt(TK.day() + TK.eta(r9)) + ' 到' : r9); return; }
    if (TK.LIVE && TK.LIVE.fromExp) { TK.UI.V.pnl = null; TK.LIVE.fromExp(bp, (ev, r) => { if (TK.WAR) TK.WAR.live(ev, r); }); return; }   /* 本傳引擎（430／431） */
    const B = TK.BAT.start(bp); if (!B) return; TK.CTRL.begin(B); TK.WAR.cam = 0; TK.WAR.man = 0; TK.UI.V.pnl = { k: 'war' }; };
})();
