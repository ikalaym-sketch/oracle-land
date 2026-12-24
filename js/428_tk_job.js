/* ==========================================================================
 * 檔案    : js/428_tk_job.js
 * 版本    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.819.0  (2026-12-21)　天下爭霸：經濟新模型、17×17 城內與地形帶、自動小路與大路、組合町 30 種與 2×2 地標、測試頁、電腦治安與開發
 * 舊版    : r3.818.0  (2026-12-21)　新增：武將差事（開發、訓練、城防、研究、修練、建設／升級監工）下回合回報與入帳；大成功／一般；r3.819：經濟新模型（商業／農業點數、城主政治、固定產出、區域加成）、17×17 城內格子與地形帶、自動小路與大路、組合町 30 種與 2×2 地標
 * 說明    : 天下爭霸——武將差事。
 *           派武將做事時只登記差事（S.JB），數值在回合結算時（JB.step，從 403 呼叫）才加上，玩家下回合開頭看到回報對話。
 *           大成功：機率看那項工作的能力（5%～40%），效果 ×1.5；沒有失敗。
 *           電腦、委任在回合結算中派的差事：要到再下一次結算才入帳（due＝t+1），跟玩家一樣隔一回合。
 *           建設：監工武將記在工程 q.sup；大成功＝工期 −1（只剩 1 回合的話改成完工時退 30% 花費）；完工時回報（JB.built）。
 *           台詞在 a/tk/job_lines.json；對話畫面在 421（CL.jobGo 出發、CL.jobRep 回報）。
 * 依賴    : 403（TK.rnd）、404（TK.devCap）、405（TK.trainAdd、TK.fortAdd）、410（TK.studyAdd）、412（TK.gainXp、TK.hs）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, JB = TK.JOB = { ai: 0 }, S = () => TK.S, D = () => TK.D, H = n => TK.S.H[n];
  JB.L = null; fetch('a/tk/job_lines.json?v=' + G.VER).then(r => r.json()).then(j => { JB.L = j; }).catch(() => {});
  const XW = () => (D().N.hero && D().N.hero.xpWork) || 0, ST = ['統率', '武力', '智力', '政治', '魅力'];
  JB.chance = (n, si) => { const v = TK.hs(n)[si] || 0; return Math.max(0.05, Math.min(0.4, (v - 40) / 150)); };
  /* 登記差事：o＝{ n, f, k, id, …, si（看哪項能力）, quiet（委任：不出對話） } */
  JB.D = 10;   /* 一件差事做幾天 */
  JB.go = (n, id) => { const h = H(n); return id && h && h.at && h.at !== id && h.f === S().pf ? TK.moveEta(h.at, id) : 0; };   /* 人在別處：要先走過去，做完再走回來（電腦不算） */
  JB.dur = n => Math.max(6, JB.D - Math.round(H(n) && H(n).f && TK.TV ? TK.TV(H(n).f, 'cmd') : 0) - (JB.rank ? JB.rank(n) : 0));   /* 天命、崆峒印：差事少花幾天 */
  JB.days = (n, id) => JB.dur(n) + JB.go(n, id);
  JB.add = function (o) { const s = S(), g = JB.go(o.n, o.id); o.t = s.t; o.dd = TK.day() + JB.dur(o.n) + g; H(o.n).bz = o.dd + g; o.big = TK.rnd() < JB.chance(o.n, o.si || 0); (s.JB = s.JB || []).push(o); return o; };
  JB.of = n => (S().JB || []).filter(o => o.n === n).pop() || null;   /* 這回合剛派的差事（給出發對話） */
  JB.step = function () { const s = S(), L = s.JB || [], day = TK.day(); for (const o of L) if (o.dd == null) o.dd = ((o.due || s.t) + 1) * 10;   /* 舊存檔 */ s.JB = L.filter(o => o.dd > day); for (const o of L) if (o.dd <= day) { try { apply(o); } catch (e) { console.warn('job', o.k, e); } } };
  function rep(o, res) { const s = S(); if (o.f !== s.pf) return; const lid = o.id || (s.F[o.f] || {}).capId; if (lid && s.X[lid] && s.X[lid].city && TK.log) TK.log(lid, { k: 'jb', hn: o.n, big: o.big ? 1 : 0, r: res.join('、') }); if (o.quiet) return; (s.jr = s.jr || []).push({ n: o.n, k: o.k, it: o.item || '', big: o.big ? 1 : 0, id: o.id || (s.F[o.f] || {}).capId, res }); }
  function apply(o) { const s = S(), x = o.id ? s.X[o.id] : null, own = !x || x.o === o.f, v = o.big ? Math.round(o.v * 1.5) : o.v; let res = [];
    if (o.k === 'dev') { if (!own) return; const cap = TK.devCap(o.item) + (o.item !== 'sec' ? x.devX || 0 : 0), a = Math.max(0, Math.min(cap, x.dev[o.item] + v) - x.dev[o.item]); x.dev[o.item] += a; msAdd(o, a); res = [TK.DEV[o.item][0] + ' +' + a]; }
    else if (o.k === 'train') { const v2 = Math.round(v * (1 + (TK.ZONE && x ? TK.ZONE.val(x, 'train') : 0))); TK.trainAdd(o.f, o.tt, v2); msAdd(o, v2); res = [TK.ttName(o.tt) + ' 訓練 +' + v2]; }   /* 432：組合町 */
    else if (o.k === 'fort') { if (!own) return; const v2 = Math.round(v * (1 + (TK.ZONE ? TK.ZONE.val(x, 'def') : 0))); TK.fortAdd(o.id, v2); msAdd(o, v2); res = ['城防 +' + v2]; }
    else if (o.k === 'study') { const v2 = Math.round(v * (1 + (TK.ZONE && x ? TK.ZONE.val(x, 'rp') : 0))); TK.studyAdd(o.f, v2); res = ['研發點 +' + v2]; }
    else if (o.k === 'shuren') { const h = H(o.n); if (!h || h.dead) return; h.gr = h.gr || [0, 0, 0, 0, 0];
      for (const i of o.P) { const g = o.big ? 2 : 1 + (TK.rnd() < 0.5 ? 1 : 0) + (i === 2 && x && TK.ZONE && TK.ZONE.fn(x, 'intStudy') ? 1 : 0); h.gr[i] += g; res.push(ST[i] + ' +' + g); }   /* 學問所：智力 +1 */
      const sp = Math.min(1, o.side * (o.big ? 2 : 1)); if (TK.rnd() < sp) { const O = [0, 1, 2, 3, 4].filter(i => !o.P.includes(i)), i = O[Math.floor(TK.rnd() * O.length)]; h.gr[i] += 1; res.push(ST[i] + ' +1'); } TK.hBump(); }
    if (H(o.n) && !H(o.n).dead) TK.gainXp(o.n, XW() * (o.k === 'train' && x && TK.ZONE && TK.ZONE.fn(x, 'renXp') ? 1.5 : 1)); rep(o, res); }   /* 練兵場：經驗 +50% */
  /* ---------- 家臣任務：交辦一季的目標，武將自己排差事；有期限、履歷，做成幾件就升職位 ----------
   * S.MS＝[{ n, k, id, tt, goal, got, d0, due, bud 預算（先扣，剩的退）, sp 已花, q 正在跑的一趟 }]；h.mr＝做成幾件；h.mh＝履歷 [{ k, d, ok, v }]
   * 職位：奉行（2 件）、侍大將（4）、家老（7）。每升一級：差事少 1 天、多帶 2 隊。 */
  const MSD = 90, RK = [[7, '家老'], [4, '侍大將'], [2, '奉行']], MKN = { agr: '開墾', com: '興商', sec: '安民', train: '練兵', fort: '築城', hire: '訪賢', rb: '平亂' };
  JB.MSN = MKN; JB.rank = n => { const v = (H(n) || {}).mr || 0; return v >= 7 ? 3 : v >= 4 ? 2 : v >= 2 ? 1 : 0; }; JB.rankN = n => { const v = (H(n) || {}).mr || 0, q = RK.find(z => v >= z[0]); return q ? q[1] : '家臣'; };
  JB.msOf = n => (S().MS || []).find(m => m.n === n) || null;
  function msAdd(o, v) { if (!o.ms) return; const m = JB.msOf(o.n); if (m && m.k === o.ms) m.got += v; }
  const wildL = (f, n) => Object.keys(S().H).filter(t => !H(t).f && !H(t).dead && !H(t).cap && TK.wildOk(f, t) === true).map(t => [t, TK.visitRate(f, n, t), TK.moveEta(H(n).at, H(t).at)]).sort((a, b) => b[1] / (b[2] + 3) - a[1] / (a[2] + 3)), wildOf = (f, n) => wildL(f, n)[0] || null;
  const rbOf = (f, n) => Object.keys((S().RB) || {}).filter(id => { const o = S().X[id].o; return o === f || !o; }).map(id => [id, TK.moveEta(H(n).at, id) || 1]).filter(q => q[1] <= 25).sort((a, b) => a[1] - b[1])[0] || null;
  const rbP = (n, id) => { const h = TK.hs(n), b = S().RB[id] || { lv: 1 }; return Math.max(0.15, Math.min(0.95, 0.25 + (h[0] + h[1]) / 260 - b.lv * 0.07)); };
  /* 這個人在這座城可以交辦什麼：[{ k, name, goal, unit, bud, si, p 做得成的把握, tt }] */
  JB.msList = function (n) { const s = S(), h = H(n), f = h && h.f, id = h && h.at, x = id && s.X[id], out = []; if (!x || x.o !== f || !x.city) return out; const w = Math.floor(MSD / Math.max(1, JB.dur(n))), dc = D().N.dev.cost;
    for (const k of ['agr', 'com', 'sec']) { const g = TK.devGain(x, k, n), room = TK.devCap(k) - x.dev[k]; if (g > 0 && room >= 3) { const y = Object.assign({}, x, { dev: Object.assign({}, x.dev) }); let est = 0; for (let i = 0; i < w - 1; i++) { const v = TK.devGain(y, k, n); y.dev[k] += v; est += v; } const goal = Math.max(1, Math.min(room, Math.round(est * 0.85))); out.push({ k, goal, unit: TK.DEV[k][0], bud: dc * w, si: TK.DEV[k][1], p: est + 0.5 >= goal * 1.1 ? 0.9 : 0.7 }); } }   /* 目標＝照遞減算出來的量抓八成五 */
    if (TK.heiei(x)) { const F = s.F[f], tt = Object.keys(x.tr).filter(k => x.tr[k] > 0 && F.lv[k] < TK.lvCap(f, k)).sort((a, b) => x.tr[b] - x.tr[a])[0]; if (tt) { const g = TK.trainGain(id, n); out.push({ k: 'train', tt, goal: Math.round(g * (w - 1) * 0.85), unit: TK.ttName(tt) + '訓練', bud: 0, si: 0, p: 0.9 }); } }
    if (x.def.lv < TK.defCap(id)) { const g = Math.max(1, TK.fortGain(500, n, f)); out.push({ k: 'fort', goal: Math.round(g * 5), unit: '城防', bud: 500 * Math.min(w, 6), si: 3, p: 0.9 }); }
    { const t = wildOf(f, n); if (t) out.push({ k: 'hire', goal: 1, unit: '招到一人', bud: 0, si: 4, p: (() => { let d = MSD, no = 1; for (const q of wildL(f, n)) { d -= q[2] * 2 + 3; if (d < 0) break; no *= 1 - q[1]; } return 1 - no; })() }); }   /* 被拒絕的人要隔一陣子才能再去：照能跑完的人數算 */
    { const r = rbOf(f, n); if (r) out.push({ k: 'rb', goal: 1, unit: '平定一處', bud: 0, si: 1, p: 1 - Math.pow(1 - rbP(n, r[0]), Math.max(1, Math.floor(MSD / (2 * r[1] + 6)))) }); }
    return out.map(q => Object.assign({ name: MKN[q.k] }, q, { p: Math.max(0.05, Math.min(0.95, q.p)) })); };
  JB.msGive = function (n, q) { const s = S(), h = H(n), F = s.F[h.f]; if (JB.msOf(n)) return '已經有任務'; if (h.busy || h.arm || h.cap || h.learn) return '武將正在忙'; if ((s.MS || []).length >= 6) return '同時最多交辦 6 件'; if (F.res.gold < q.bud) return '金不足'; F.res.gold -= q.bud; (s.MS = s.MS || []).push({ n, k: q.k, id: h.at, tt: q.tt, goal: q.goal, unit: q.unit, got: 0, d0: TK.day(), due: TK.day() + MSD, bud: q.bud, sp: 0 }); msGo(JB.msOf(n)); return true; };
  const msEnd = m => { const s = S(); s.MS = (s.MS || []).filter(z => z !== m); const F = s.F[s.pf]; if (F) F.res.gold += Math.max(0, m.bud - m.sp); };
  JB.msStop = m => { msEnd(m); };
  function msDone(m, ok, ev) { const h = H(m.n), r0 = JB.rank(m.n); msEnd(m); (h.mh = h.mh || []).push({ k: m.k, d: TK.day(), ok: ok ? 1 : 0, v: Math.min(999, Math.round(m.got / Math.max(1, m.goal) * 100)), at: m.id }); if (h.mh.length > 12) h.mh.shift(); if (ok) { h.mr = (h.mr || 0) + 1; h.loy = Math.min(TK.loyCap(m.n), (h.loy || 0) + 5); } TK.gainXp(m.n, ok ? 200 : Math.round(80 * Math.min(1, m.got / Math.max(1, m.goal)))); const up = JB.rank(m.n) > r0; if (TK.log && s0City(m.id)) TK.log(m.id, { k: 'big', n: m.n + '　' + MKN[m.k] + (ok ? '完成' : '沒做完') }); ev.push(['', { k: 'ms', n: m.n, m: m.k, ok, up: up ? JB.rankN(m.n) : '', u: m.unit, g: m.got }]); }
  const s0City = id => S().X[id] && S().X[id].city;
  /* 排下一件差事 */
  function msGo(m) { const s = S(), h = H(m.n), f = h.f, day = TK.day(), F = s.F[f], pay = c => m.sp + c <= m.bud, job = () => { const o = (s.JB || []).slice().reverse().find(z => z.n === m.n); if (o) { o.ms = m.k; o.quiet = 1; } };
    if (m.k === 'hire') { const t = wildOf(f, m.n); if (!t) return; const e = TK.moveEta(h.at, H(t[0]).at); m.q = { t: t[0] }; h.busy = 1; h.bz = day + e * 2 + 3; return; }
    if (m.k === 'rb') { const r = rbOf(f, m.n); if (!r) return; m.q = { t: r[0] }; h.busy = 1; h.bz = day + r[1] * 2 + 5; return; }
    if (m.k === 'train') { if (TK.train(f, m.id, m.tt, m.n, true) === true) job(); return; }
    if (m.k === 'fort') { if (!pay(500)) return; F.res.gold += 500; if (TK.fortify(f, m.id, 'gold', 500, m.n, true) === true) { m.sp += 500; job(); } else F.res.gold -= 500; return; }
    const c = D().N.dev.cost; if (!pay(c)) return; F.res.gold += c; if (TK.dev(f, m.id, m.k, m.n, true) === true) { m.sp += c; job(); } else F.res.gold -= c; }
  JB.msStep = function (ev) { const s = S(), day = TK.day(); for (const m of (s.MS || []).slice()) { const h = H(m.n), x = s.X[m.id]; if (!h || h.dead || h.cap || h.f !== s.pf || !x || x.o !== s.pf) { msEnd(m); continue; } if (h.busy) continue;
      if (m.q) { const t = m.q.t; delete m.q; if (m.k === 'hire' && H(t) && !H(t).f && TK.wildOk(s.pf, t) === true) { TK.wildKnow(s.pf, t);   /* 一路打聽過去 */ const r = TK.visit(s.pf, m.n, t); h.busy = 0; delete h.bz; if (r === true) { m.got = 1; m.who = t; m.unit = '招到 ' + t; } } else if (m.k === 'rb' && s.RB && s.RB[t]) { if (TK.rnd() < rbP(m.n, t)) { delete s.RB[t]; if (s.YQ) s.YQ[t] = Math.round((s.YQ[t] || 0) * 0.4); m.got = 1; m.unit = '平定 ' + TK.MAP.siteName(t); } } }
      if (m.got >= m.goal) { msDone(m, true, ev); continue; } if (day >= m.due) { msDone(m, false, ev); continue; } msGo(m); if (h.busy && s.fr) s.fr = s.fr.filter(n => n !== m.n); } };

  /* 建設監工：開工時抽大成功；完工時（403 的 workStep 迴圈）回報 */
  JB.sup = function (f, q, n, c) { if (!n || !H(n)) return; const h = H(n); h.busy = 1; q.sup = n; q.f = f; q.c = c; if (TK.rnd() < JB.chance(n, 3)) { q.big = 1; if (q.left > 1) q.left--; else q.ref = 0.3; } h.bz = TK.day() + Math.max(1, q.left) * 10;   /* 監工到完工 */ if (f === S().pf) JB.last = { n, k: q.k === 'b' && q.to === 1 ? 'build' : q.k === 'b' || q.k === 'hm' ? 'up' : 'site', it: q.b || '' }; };
  JB.built = function (id, q) { if (!q.sup) return; const s = S(), x = s.X[id], res = []; if (q.ref && q.c && x && x.o === q.f) { for (const r in q.c) { const a = Math.round(q.c[r] * q.ref); if (a) { s.F[q.f].res[r] = (s.F[q.f].res[r] || 0) + a; res.push('退回 ' + TK.RN[r] + ' ' + a); } } }
    const bn = q.b && D().N.bld[q.b] ? D().N.bld[q.b].n : q.k === 'pb' ? '產出建物' : q.k === 'lv' ? '據點' : q.k === 'city' ? '升城' : q.k === 'lm' && TK.ZONE ? (TK.ZONE.of(q.z) || {}).ln : ''; res.unshift(bn + (q.to ? ' Lv' + q.to : '') + ' 完工');
    if (q.big && !q.ref) res.push('提早完工');
    if (H(q.sup) && !H(q.sup).dead) TK.gainXp(q.sup, XW()); rep({ n: q.sup, f: q.f, id, k: q.k === 'b' && q.to === 1 ? 'build' : q.k === 'b' || q.k === 'hm' ? 'up' : 'site', item: q.b || '', big: q.big, quiet: 0 }, res); };
})();
