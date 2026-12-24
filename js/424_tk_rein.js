/* ==========================================================================
 * 檔案    : js/424_tk_rein.js
 * 版本    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.814.0  (2026-12-20)　新增：合戰請求支援——從附近我方據點調真實援兵（扣兵、扣糧、依距離延遲進場），有工坊的城順便帶攻城兵器；快進與電腦也會用；r3.825 快進可關援軍
 * 說明    : 天下爭霸——援兵。數值在 numbers.json mil.rein。
 *           來源：戰場所在區起算 reach 區內、我方（不含戰場本身）的據點；每處最多派「駐軍−保留」的 part 比例、上限 max 隊，至少 min 隊。
 *           即時戰：每方每場最多 calls 次；每次挑最近、兵最多的一處；扣糧 food×隊數；到達＝t0＋tD×距離（秒），從本陣進場（加進該方後援）。
 *             攻城戰的攻方：來源城有工坊 → 依工坊等級帶 1 件器具（engKobo 該級第一件）。
 *             戰鬥結束時還在路上的援兵回原據點。一方全滅但援兵 10 秒內就到 → 先不判輸。
 *             電腦方（非玩家操作）：開戰 20 秒後，己方剩餘兵力低於敵方 0.9 倍就叫援兵（之後每 60 秒再看一次）。
 *           快進／電腦對戰（TK.fight 前）：REIN.auto 直接把援兵併入雙方 tr；攻方帶的器具每件讓守方城防有效等級 −1（最低 1）。
 *           援兵存活的兵：攻方併入出征部隊、守方留在守城據點（都是我方的兵）。
 * 依賴    : 405（TK.garCap、TK.teams）、406（TK.fight／applySiege 呼叫 auto）、409（BT.addEng、spawn 讀 side.U）、411（按鈕）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, RE = TK.REIN = {}, S0 = () => TK.S, D = () => TK.D, X = id => TK.S.X[id];
  const C = () => Object.assign({ reach: 1, day: 4, part: 0.5, max: 30, min: 3, keepCity: 10, keepSite: 5, calls: 2, food: 30, t0: 30, tD: 10, autoK: 1 }, D().N.mil.rein || {});
  const kobo = x => x && x.city ? Math.max(0, ...(x.b || []).filter(q => q && q.k === 'kobo').map(q => q.lv)) : 0;
  const engK = lv => { const K = (D().N.mil.siege || {}).engKobo || []; return lv > 0 ? ((K[Math.min(3, lv)] || [])[0] || null) : null; };

  const DY = {}, days = (a, b) => { const k = a + '>' + b; return DY[k] === undefined ? (DY[k] = TK.tripD('', a, b, 30)) : DY[k]; };   /* 走幾天（只看地形，記住） */
  /* 可派援兵的據點：[{ id, d（走幾天）, n（隊）, eng（器具種類或 null）}]，近的、多的優先 */
  RE.cands = function (f, site, atk, used) { if (!f) return []; const c = C(), r0 = D().S[site].r, near = {}; near[r0] = 0; let fr = [r0];
    for (let d = 1; d <= c.reach; d++) { const nx = []; for (const q of fr) for (const t of D().R[q].adj) if (!(t in near)) { near[t] = d; nx.push(t); } fr = nx; }
    const L = []; for (const id of TK.sitesOf(f)) { if (id === site || (used && used.includes(id))) continue; const r = D().S[id].r; if (!(r in near)) continue; if (TK.besieger && TK.besieger(id)) continue; if (S0().A.some(a => a.mode === 'fnt' && a.f !== f && !(TK.peace && TK.peace(a.f, f)) && a.path[a.path.length - 1] === r && TK.aThere(a))) continue;   /* 被圍住、被佯攻牽制的地方派不出兵 */
      const x = X(id), n = TK.teams(x.tr), send = Math.min(c.max, Math.floor((n - (x.city ? c.keepCity : c.keepSite)) * c.part)); if (send < c.min) continue; const d = days(id, site); if (!d || d > c.day) continue;   /* 趕不到的叫不來 */
      L.push({ id, d, n: send, eng: atk && X(site).o !== f ? engK(kobo(x)) : null }); }
    return L.sort((a, b) => a.d - b.d || b.n - a.n); };
  /* 從據點抽 n 隊（兵多的種類先抽） */
  RE.take = function (id, n) { const x = X(id), tr = {}; let left = n; for (const k of Object.keys(x.tr).sort((a, b) => x.tr[b] - x.tr[a])) { const v = Math.min(x.tr[k], left); if (v > 0) { tr[k] = v; x.tr[k] -= v; left -= v; } if (!left) break; } TK.addTr(x.tr, {}); return tr; };
  const add = (to, tr) => { for (const k in tr) to[k] = (to[k] || 0) + tr[k]; };

  /* ---------- 即時戰 ---------- */
  const st = (S, si) => { S.rein = S.rein || [{ n: 0, q: [], used: [] }, { n: 0, q: [], used: [] }]; return S.rein[si]; };
  const siteOf = S => S.info.site || (S.info.r != null ? (D().RS[S.info.r] || [])[0] : null);
  RE.info = function (S, si) { const sd = S.side[si], f = sd && sd.f, s = st(S, si), c = C(); if (!f || S.ex || S.done) return { ok: false, why: '無法支援', left: 0 };
    const site = siteOf(S); if (!site) return { ok: false, why: '無法支援', left: 0 }; const left = c.calls - s.n; if (left <= 0) return { ok: false, why: '這一戰的支援已用完', left: 0 };
    const L = RE.cands(f, site, si === 0 && !!S.sg, s.used); if (!L.length) return { ok: false, why: '附近沒有可派兵的據點', left };
    const q = L[0], cost = q.n * c.food; if ((TK.S.F[f].res.food || 0) < cost) return { ok: false, why: '糧不足（需 ' + cost + '）', left, q, cost };
    return { ok: true, left, q, cost, sec: c.t0 + c.tD * q.d }; };
  RE.call = function (S, si) { const I = RE.info(S, si); if (!I.ok) return I.why; const s = st(S, si), sd = S.side[si], c = C();
    TK.S.F[sd.f].res.food -= I.cost; const tr = RE.take(I.q.id, I.q.n); s.n++; s.used.push(I.q.id);
    s.q.push({ at: S.t + I.sec * 60, tr, id: I.q.id, eng: I.q.eng, f: sd.f });
    if (G.UI && sd.f === TK.S.pf) G.UI.toast('援兵：' + TK.MAP.siteName(I.q.id) + ' ' + I.q.n + ' 隊' + (I.q.eng ? '＋' + ((D().N.mil.siege.eng[I.q.eng] || {}).n || '') : '') + '，約 ' + I.sec + ' 秒後到');
    return null; };
  RE.step = function (S) { if (!S.rein) return; for (let si = 0; si < 2; si++) { const s = S.rein[si], sd = S.side[si];
      for (const q of s.q.slice()) { if (S.t < q.at) continue; s.q.splice(s.q.indexOf(q), 1); const side = si ? S.info.B : S.info.A;
        add(side.tr, q.tr); for (const k in q.tr) { const u = sd.U.find(u => !u.n && u.k === k && u.rein); if (u) u.left += q.tr[k]; else sd.U.push({ n: '', k, left: q.tr[k], rein: 1 }); sd.t0 += q.tr[k]; }
        if (q.eng && S.sg && si === 0 && TK.BAT.addEng) TK.BAT.addEng(S, q.eng);
        const F = S.F; S.fx.push({ k: 'heal', x: si ? F.x1 - 120 : F.x0 + 120, y: (F.y0 + F.y1) / 2, t: 0, txt: '援兵到達' }); } } };
  RE.pending = (S, si) => !!(S.rein && S.rein[si].q.some(q => q.at - S.t <= 600));
  /* 戰鬥結束：路上的援兵回原據點 */
  RE.finish = function (S) { if (!S.rein) return; for (const s of S.rein) { for (const q of s.q) { const x = X(q.id); if (x && x.o === q.f) add(x.tr, q.tr); } s.q = []; } };
  /* 電腦方 */
  RE.ai = function (S) { if (S.ex || S.done || S.t < 1200 || S.t % 3600 !== 1200 % 3600) return; const R = TK.BAT.remain;
    for (let si = 0; si < 2; si++) { const sd = S.side[si]; if (!sd.f || (S.ctl && S.ctl.si === si) || sd.f === TK.S.pf) continue; if (R(si) < R(1 - si) * 0.9 && RE.info(S, si).ok) RE.call(S, si); } };

  /* ---------- 快進／電腦對戰：開打前併入 ---------- */
  RE.auto = function (A, B, site) { const c = C(); if (!site) return; const o = { A: [], B: [] };
    const go = (sd, atk, foe, key) => { if (!sd.f || (sd.f === TK.S.pf && TK.S.noRein)) return;   /* r3.825：玩家可設定快進不調援軍 */ let n = 0; const L = RE.cands(sd.f, site, atk, []).slice(0, c.calls);
      for (const q of L) { if (TK.power(sd, foe) >= TK.power(foe, sd) * 1.3) break; const cost = q.n * c.food; if ((TK.S.F[sd.f].res.food || 0) < cost) break;
        TK.S.F[sd.f].res.food -= cost; add(sd.tr, RE.take(q.id, q.n)); n += q.n; if (q.eng && atk && B.def) { B.def = Math.max(1, B.def - 1); } o[key].push(q.id); } return n; };
    go(B, false, A, 'B'); go(A, true, B, 'A'); return o; };
  /* 電腦出兵評估：攻方預期援兵的隊數 */
  RE.expect = (f, site) => RE.cands(f, site, true, []).slice(0, C().calls).reduce((a, q) => a + q.n, 0);
})();
