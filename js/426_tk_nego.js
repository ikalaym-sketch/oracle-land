/* ==========================================================================
 * 檔案    : js/426_tk_nego.js
 * 版本    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 說明    : 天下爭霸——談判。U.ext.nego，p.mode：
 *             dip ：我方派使者 → 左＝我方使者、右＝對方勢力主。花 1 命令、使者本回合行動。
 *             prop：電腦派使者來（還價）→ 左＝我方勢力主、右＝對方使者。不花命令。
 *             hire：訪才登用 → 左＝我方使者、右＝在野武將。花 1 命令。
 *           交涉值＝基礎＋各材料點數（1 點＝金 nego.unit）；基礎：外交＝100−對方要價÷unit＋(使者魅力−50)÷2；還價＝100−要價÷unit＋30；登用＝成功率×140。
 *           材料：金錢、糧草（×0.5）、名物（珍品 1500／名物 3000／神器 6000）、割讓領地（城 8000、據點 2000×等級）、每年進貢（×3）、約定出兵（1500＋目標守備÷8）、
 *                 （還價）索取酬金（負分）；（登用）約定城主 2000。對方「期望」的那一種 ×1.5。
 *           成果：交涉值 100／150／200 三段（同盟 2／3／5 年、停戰 12／18／30 個月、出兵一軍／兩軍／主力、登用忠誠 55／70／85）；未滿 100＝不成。
 *           成交後照材料交割；割讓的據點駐軍撤回我方主城；約定出兵記在 S.PM（12 回合內要出兵，425 檢查）。
 * 依賴    : 405（TK.budget、TK.reserve）、412（TK.visitRate）、417（TK.rel、TK.aiAttack、TK.propAnswer）、421（TK.CL.drawBust）、425（TK.DEAL）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, NG = TK.NEGO = {}, U = TK.UI, X = U.kit, K = TK.KIT, S = () => TK.S, D = () => TK.D, H = n => TK.S.H[n], pf = () => TK.S.pf, ctx = () => G.ctx, M = () => TK.MAP;
  const CF = () => Object.assign({ unit: 30, dur: { ally: [72, 108, 180], truce: [36, 54, 90] }, item: { 珍品: 1500, 名物: 3000, 神器: 6000 }, site: [2000, 8000], wishK: 1.5, lord: 2000 }, D().N.nego || {});
  const fname = f => (f && D().FB[f] ? D().FB[f].n : '');
  const MN = { gold: '金錢', food: '糧草', item: '名物', site: '割讓領地', tri: '每年進貢', prom: '約定出兵', ask: '索取酬金', lord: '約定城主', med: '請盟友仲介' }, MS = { gold: '金錢', food: '糧草', item: '名物', site: '割地', tri: '進貢', prom: '約兵', ask: '索金', lord: '許城主', med: '仲介' };   /* r3.825：窄按鈕用兩字詞，不再截成「割…」 */
  const WN = { gold: '金錢', food: '糧草', item: '名物', site: '領地' };
  const TIER = { ally: ['結盟 2 年', '結盟 3 年', '結盟 5 年'], truce: ['停戰 12 個月', '停戰 18 個月', '停戰 30 個月'], trade: ['開始通商', '開始通商，友好 +5', '開始通商，友好 +10'], help: ['派出一軍', '派出兩軍', '主力出兵'], hire: ['加入（忠誠 55）', '加入（忠誠 70）', '加入（忠誠 85）'] };
  const ACTN = { ally: '同盟', truce: '停戰', trade: '通商', help: '請求出兵', hire: '登用' };

  /* ---------- 候選 ---------- */
  NG.siteCands = (f, g) => { const gr = new Set(TK.sitesOf(g).map(id => D().S[id].r)); return TK.sitesOf(f).filter(id => { const x = S().X[id], r = D().S[id].r; return !x.cap && (gr.has(r) || D().R[r].adj.some(q => gr.has(q))); }); };
  NG.promCands = (f, g) => { const mine = new Set(TK.sitesOf(f).map(id => D().S[id].r)); return Object.keys(S().X).filter(id => { const o = S().X[id].o, r = D().S[id].r; return o && o !== f && o !== g && TK.relOf(g, o).k === 'war' && !TK.peace(f, o) && (mine.has(r) || D().R[r].adj.some(q => mine.has(q))); }).slice(0, 12); };
  /* 仲介停戰（v5）：國力比對方強、信用夠的盟友；成交扣信用 */
  NG.medCands = (f, g) => { const c = (D().N.nego || {}).med || { cr: 40 }, Pg = TK.facPower(g); return Object.keys(S().F).filter(q => q !== f && q !== g && S().F[q].alive && TK.allied(f, q) && TK.cred(q, f) >= c.cr && TK.facPower(q) > Pg); };
  NG.wish = function (g, f) { if (!g || !S().F[g]) return 'gold'; const B = TK.budget(g), R = S().F[g].res, pe = D().FB[g].pers;
    if (B.f < 0 || (R.food || 0) < TK.reserve(g).food * 2) return 'food'; if (pe === 'war' && NG.siteCands(f, g).length) return 'site'; if ((pe === 'plot' || pe === 'calm') && S().F[f].items.length) return 'item'; return 'gold'; };

  /* ---------- 點數 ---------- */
  NG.val = function (m, p) { const c = CF(); let v = 0;
    if (m.k === 'gold' || m.k === 'ask') v = m.v; else if (m.k === 'food') v = m.v * 0.5; else if (m.k === 'tri') v = m.v * 3; else if (m.k === 'lord') v = c.lord;
    else if (m.k === 'item') v = m.id ? c.item[TK.itOf(m.id).r] || 1500 : 0; else if (m.k === 'site') { const x = m.id && S().X[m.id]; v = x ? (x.city ? c.site[1] : c.site[0] * (x.lv || 1)) : 0; }
    else if (m.k === 'med') v = m.id ? ((D().N.nego || {}).med || { pt: 100 }).pt * c.unit : 0;
    else if (m.k === 'prom') v = m.id ? 1500 + TK.power(TK.siteSide(m.id)) / 8 : 0;
    if (!m.fx && (m.k === p.wish || (m.k === 'site' && p.wish === 'site'))) v *= c.wishK; return m.k === 'ask' ? -v : v; };   /* fx＝對方原條件（對方自己給的），不乘期望 */
  NG.base = function (p) { const c = CF(), ch = p.L.env ? (TK.hs(p.L.env)[4] - 50) / 2 : 0;
    if (p.mode === 'hire') return Math.round(TK.visitRate(pf(), p.L.env, p.t) * 140);   /* 成功率已含魅力 */
    if (p.mode === 'prop') return Math.round(100 + TK.DEAL.want(p.g, pf(), p.act === 'help' ? 'helpReq' : p.act, p.arg) / c.unit);   /* 對方來提議：基礎＝對方有多想談成；扣掉它自己開的條件後，原條件一定在 100 以上 */
    const nd = TK.DEAL.need(pf(), p.g, p.act, p.L.env, p.arg);
    return Math.round(100 - nd / c.unit + ch); };
  NG.rows = p => p.mats.map(m => ({ m, pts: Math.round(NG.val(m, p) / CF().unit) })).concat((p.fixed || []).map(m => ({ m, pts: -Math.round(NG.val(m, p) / CF().unit), fixed: 1 })));
  NG.total = p => NG.base(p) + NG.rows(p).reduce((a, r) => a + r.pts, 0);
  NG.tier = v => (v >= 200 ? 3 : v >= 150 ? 2 : v >= 100 ? 1 : 0);
  const lordL = f => { const me = pf(), st = M().rsty(D().S[S().F[f && S().F[f].capId ? f : me].capId].r); return (D().FB[me].lead || '') + (st === 'jp' ? '殿' : '大人'); };   /* 對話裡稱呼我方勢力主：名字＋敬稱 */
  const band = v => v >= 200 ? 4 : v >= 150 ? 3 : v >= 100 ? 2 : v >= 70 ? 1 : 0;
  const line0 = v => v >= 200 ? '這樣的條件，求之不得。' : v >= 150 ? '很好，就這麼辦。' : v >= 100 ? '嗯，這樣的條件可以接受。' : v >= 70 ? '還差一點。' : '這樣的條件，恕難從命。';
  /* 對方的即時反應：依交涉值分 5 段、放進對方想要的材料時偶爾換成對應的話；材料或分段改變才換句 */
  const line = (v, p) => { const b = band(v), hire = p && p.mode === 'hire', wk = p && !hire && p.mats.some(m => m.k === p.wish) ? 'neg_w_' + p.wish : null, lk = hire && p.mats.some(m => m.k === 'lord') ? 'hneg_lord' : null, key = b + '|' + p.mats.map(m => m.k + (m.id || m.v || '')).join(',');
    if (p._lk === key) return p._lt; const sd = (p._ls = (p._ls || 0) + 1) * 7 + b, alt = (wk || lk) && sd % 3 === 0 ? [wk || lk] : [], t = TK.CL && TK.CL.dline ? TK.CL.dline(alt.concat([(hire ? 'hneg_' : 'neg_') + b]), p.g || pf(), sd, lordL(p.g)) : '';
    p._lk = key; p._lt = t || line0(v); return p._lt; };

  /* ---------- 開啟 ---------- */
  const lordOf = f => D().FB[f].lead, bestEnv = f => TK.heroesOf(f).filter(n => !H(n).arm && !H(n).busy && !H(n).cap).sort((a, b) => TK.isLord(a) - TK.isLord(b) || TK.hs(b)[4] - TK.hs(a)[4])[0];   /* 有別人就不派勢力主當使者 */
  NG.open = function (mode, o) { const me = pf(), p = Object.assign({ k: 'nego', mode, mats: [], fixed: [], back: U.V.pnl }, o);
    if (mode === 'dip') { p.L = { n: o.env, env: o.env }; p.R = { n: lordOf(o.g) }; p.wish = NG.wish(o.g, me); }
    else if (mode === 'prop') { const q = (S().prop || [])[0]; p.q = q; p.g = q.f; p.act = q.act; p.arg = q.tgt; p.L = { n: lordOf(me) }; p.R = { n: bestEnv(q.f) || lordOf(q.f) }; p.wish = NG.wish(q.f, me);
      const d = q.deal || TK.DEAL.empty(); for (const k of ['gold', 'food']) { if (d.ask && d.ask[k]) p.mats.push({ k, v: d.ask[k] }); if (d.give && d.give[k]) p.fixed.push({ k, v: d.give[k], fx: 1 }); } if (d.tri) p.fixed.push({ k: 'tri', v: d.tri, fx: 1 }); if (d.site) p.fixed.push({ k: 'site', id: d.site, fx: 1 }); }
    else if (mode === 'hire') { p.L = { n: o.env, env: o.env }; p.R = { n: o.t }; p.act = 'hire'; p.wish = 'gold'; }
    U.V.pnl = p; };
  /* 材料：可加入的種類 */
  NG.kinds = p => p.mode === 'hire' ? ['gold', 'item', 'lord'] : ['gold', 'food', 'item', 'site', 'tri', 'prom'].concat(p.mode === 'prop' ? ['ask'] : p.act === 'truce' ? ['med'] : []).filter(k => !(k === 'tri' && p.act !== 'ally') && !(k === 'site' && p.mode === 'hire'));
  NG.add = function (p, k) { if (p.mats.some(m => m.k === k)) return '已經放進交涉材料'; const me = pf(), F = S().F[me];
    if (k === 'gold') { if ((F.res.gold || 0) < 500) return '金不足'; p.mats.push({ k, v: 500 }); }
    else if (k === 'food') { if ((F.res.food || 0) < 1000) return '糧不足'; p.mats.push({ k, v: 1000 }); }
    else if (k === 'tri') p.mats.push({ k, v: 200 }); else if (k === 'ask') p.mats.push({ k, v: 500 }); else if (k === 'lord') p.mats.push({ k });
    else if (k === 'item') { if (!F.items.length) return '沒有名物'; p.mats.push({ k, id: F.items[0] }); }
    else if (k === 'site') { const L = NG.siteCands(me, p.g); if (!L.length) return '沒有跟對方相鄰、可以割讓的據點'; p.mats.push({ k, id: L[0] }); }
    else if (k === 'med') { const L = NG.medCands(me, p.g); if (!L.length) return '沒有比對方強、又信得過我們的盟友'; p.mats.push({ k, id: L[0] }); }
    else if (k === 'prom') { const L = NG.promCands(me, p.g); if (!L.length) return '附近沒有對方的敵人'; p.mats.push({ k, id: L[0] }); }
    return true; };
  NG.cycle = function (p, m) { const me = pf(), L = m.k === 'item' ? S().F[me].items : m.k === 'site' ? NG.siteCands(me, p.g) : m.k === 'med' ? NG.medCands(me, p.g) : NG.promCands(me, p.g); if (L.length < 2) return; m.id = L[(L.indexOf(m.id) + 1) % L.length]; };
  const STEP = { gold: 500, food: 1000, tri: 200, ask: 500 };
  const canPay = p => { const R = S().F[pf()].res; for (const m of p.mats) { if (m.k === 'gold' && (R.gold || 0) < m.v) return '金不足'; if (m.k === 'food' && (R.food || 0) < m.v) return '糧不足'; } return true; };

  /* ---------- 決定 ---------- */
  function pay(p, me, g) { const s = S(), A = s.F[me], B = g && s.F[g];
    for (const m of p.mats) { if (m.k === 'gold' || m.k === 'food') { A.res[m.k] -= m.v; if (B) B.res[m.k] = (B.res[m.k] || 0) + m.v; }
      else if (m.k === 'item') { const i = A.items.indexOf(m.id); if (i >= 0) { A.items.splice(i, 1); if (B) B.items.push(m.id); else if (p.t) H(p.t).it.push(m.id); } }
      else if (m.k === 'site' && B) { const x = s.X[m.id], cap = s.X[A.capId]; if (cap) TK.addTr(cap.tr, x.tr); x.tr = {}; x.o = g; x.lord = ''; }
      else if (m.k === 'tri' && B) TK.rel(me, g).tri = { from: me, to: g, v: m.v };
      else if (m.k === 'med') TK.credAdd(me, m.id, -((D().N.nego || {}).med || { cr: 40 }).cr);
      else if (m.k === 'prom' && B) (s.PM = s.PM || []).push({ f: g, tgt: m.id, until: s.t + 12 });
      else if (m.k === 'ask' && B) { const v = Math.min(B.res.gold || 0, m.v); B.res.gold -= v; A.res.gold += v; } }
    for (const m of p.fixed || []) if (B && (m.k === 'gold' || m.k === 'food')) { const v = Math.min(B.res[m.k] || 0, m.v); B.res[m.k] -= v; A.res[m.k] = (A.res[m.k] || 0) + v; } else if (B && m.k === 'tri') TK.rel(g, me).tri = { from: g, to: me, v: m.v };
      else if (B && m.k === 'site' && s.X[m.id] && s.X[m.id].o === g) { const x = s.X[m.id], cap = s.X[B.capId]; if (cap) TK.addTr(cap.tr, x.tr); x.tr = {}; x.o = me; x.lord = ''; } }   /* 對方割讓的據點 */
  function effect(p, me, g, tr) { const s = S(), r = TK.rel(me, g), c = CF();
    if (p.act === 'ally') { r.al = s.t + c.dur.ally[tr - 1]; r.tr = 0; r.fr = Math.min(100, r.fr + 5); }
    else if (p.act === 'truce') r.tr = s.t + c.dur.truce[tr - 1];
    else if (p.act === 'trade') { r.pt = 1; r.fr = Math.min(100, r.fr + [0, 5, 10][tr - 1]); }
    else if (p.act === 'help') { if (p.mode === 'prop') { (s.PM = s.PM || []).push({ f: g, tgt: p.arg, until: s.t + 12 }); return; } r.hc = s.t + 12; let n = 0; for (let i = 0; i < tr; i++) if (TK.aiAttack(g, p.arg, me)) n++; if (!n) { r.hc = s.t; return '盟友派不出兵'; } } }
  /* 割讓來的據點守不守得到：跟我方相連的據點數、旁邊有沒有敵人 */
  NG.siteTag = function (id) { const s = S(), me = pf(), r = D().S[id].r, R2 = new Set([r].concat(D().R[r].adj || [])), own = Object.keys(s.X).filter(q => q !== id && s.X[q].o === me && R2.has(D().S[q].r)).length, foe = new Set(Object.keys(s.X).filter(q => q !== id && s.X[q].o && s.X[q].o !== me && R2.has(D().S[q].r) && !(TK.peace && TK.peace(me, s.X[q].o))).map(q => s.X[q].o)).size; return (own ? '相連' : '孤立') + (foe ? '・鄰敵 ' + foe + ' 家' : ''); };
  NG.commit = function (p) { const me = pf(), s = S(), F = s.F[me], v = NG.total(p), tr = NG.tier(v), ok = canPay(p); if (ok !== true) return ok;
    if (p.mode !== 'prop') { const e = H(p.L.env); if (!e || (e.busy && !p.trip) || e.arm) return '使者正在忙'; if (F.cmd <= 0) return '命令不足'; F.cmd--; e.busy = 1; if (TK.gainXp) TK.gainXp(p.L.env, (TK.D.N.hero && TK.D.N.hero.xpWork) || 0); }
    if (p.mode === 'hire') { const h = H(p.t); h.tried = s.t; if (!tr) { if (TK.wildFail) TK.wildFail(me, p.t); return false; } pay(p, me, null); h.f = me; if (TK.joinAt) TK.joinAt(me, p.t); h.loy = [55, 70, 85][tr - 1]; h.low = 0; if (p.mats.some(m => m.k === 'lord')) h.wantLord = 1; TK.hBump(); return true; }
    if (p.mode === 'prop') { const i = (s.prop || []).indexOf(p.q); if (i < 0) return '提議已過期'; s.prop.splice(i, 1); if (!tr) { TK.rel(me, p.g).fr = Math.max(0, TK.rel(me, p.g).fr - 3); return false; } pay(p, me, p.g); effect(p, me, p.g, tr); return true; }
    if (!tr) { TK.rel(me, p.g).fr = Math.max(0, TK.rel(me, p.g).fr - 2); return false; }
    pay(p, me, p.g); const w = effect(p, me, p.g, tr); return w || true; };

  /* ---------- 舊版畫面（新版零件沒載好時用） ---------- */
  function negoOld(p) { const c = ctx(), W = G.LW, Hh = G.LH, me = pf(), P = K.P; if (X.reg()) U.V.pnlBox = { x: 0, y: 0, w: W, h: Hh };
    if ((p.mode === 'prop' && !(S().prop || []).includes(p.q)) || (p.g && (!S().F[p.g] || !S().F[p.g].alive))) { U.V.pnl = null; return; }
    const st = M().rsty(D().S[S().F[p.g || me].capId || S().F[me].capId].r), bg = M().img('dlg_hall_' + (st === 'no' || st === 'go' || st === 'gr' || st === 'cn' ? st : 'jp'), 'scene');
    c.fillStyle = '#120d08'; c.fillRect(0, 0, W, Hh); if (bg && bg.complete && bg.naturalWidth) { const k = Math.max(W / bg.naturalWidth, Hh / bg.naturalHeight); c.drawImage(bg, (W - bg.naturalWidth * k) / 2, (Hh - bg.naturalHeight * k) / 2, bg.naturalWidth * k, bg.naturalHeight * k); }
    c.fillStyle = 'rgba(10,6,3,.35)'; c.fillRect(0, 0, W, Hh);
    const v = NG.total(p), tr = NG.tier(v), bs = Math.min(Hh * 0.58, W * 0.25), cx0 = bs + 14 + G.SAFE.l, cx1 = W - bs - 14 - G.SAFE.r, cw = cx1 - cx0, mx = (cx0 + cx1) / 2;
    /* 兩側半身像與名牌 */
    const plate = (t, x, y, w) => { X.box(x, y, w, 24, 'rgba(26,15,12,.88)', '#c9a45c', 12); G.txt(X.fit(t, w - 16, 13), x + w / 2, y + 12.5, 13, '#f0d896', 'center', G.FONT_S, 900); };
    if (TK.CL.drawBust) { const hb = n => D().HB[n] && D().HB[n].bu; TK.CL.drawBust(hb(p.L.n), p.L.n, 6 + G.SAFE.l, 34, bs, false, false); TK.CL.drawBust(hb(p.R.n), p.R.n, W - bs - 6 - G.SAFE.r, 34, bs, true, false); }
    plate(p.L.n, 10 + G.SAFE.l, 34 + bs - 6, bs - 8); plate(p.R.n, W - bs - 2 - G.SAFE.r, 34 + bs - 6, bs - 8);
    /* 標題 */
    const title = ACTN[p.act] + (p.mode === 'hire' ? '' : '　' + fname(p.g)); c.font = `900 ${15 * G.FS()}px ${G.FONT_S}`; const tw = c.measureText(title).width + 40; X.box(8 + G.SAFE.l, 6, tw, 26, 'rgba(26,15,12,.85)', '#c9a45c', 13); G.txt(title, 8 + G.SAFE.l + tw / 2, 19.5, 15, '#f0d896', 'center', G.FONT_S, 900);
    /* 天秤＋交涉值（Q6 圖：秤盤→橫桿→支柱，交涉值框壓在支柱底座上） */
    { const by = 46, ang = Math.max(-0.2, Math.min(0.2, (v - 100) / 400)), q = 0.66, L = 152 * q, pw = 150, ok = K.ok('nego_scale_beam') && K.ok('nego_scale_pan') && K.ok('nego_scale_post');
      if (ok) { for (const sd of [-1, 1]) { const px = mx + Math.cos(ang) * L * sd, py = by + Math.sin(ang) * L * sd; K.fix('nego_scale_pan', px - 40 * q, py - 3 * q, 80 * q, 60 * q); }
        c.save(); c.translate(mx, by); c.rotate(ang); K.fix('nego_scale_beam', -160 * q, -8 * q, 320 * q, 16 * q); c.restore(); K.fix('nego_scale_post', mx - 30 * q, by - 14 * q, 60 * q, 90 * q); }
      else { c.save(); c.translate(mx, by); c.strokeStyle = '#c9a45c'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -8); c.lineTo(0, 30); c.stroke(); c.rotate(ang); c.lineWidth = 5; c.beginPath(); c.moveTo(-L, 0); c.lineTo(L, 0); c.stroke(); c.restore(); }
      if (!K.h3('nego_value_plate', mx - pw / 2, by + 44, pw, 30)) X.box(mx - pw / 2, by + 44, pw, 30, 'rgba(40,26,14,.92)', '#c9a45c', 6);
      G.txt('交涉值', mx - 30, by + 59.5, 13, '#f0d896', 'center', G.FONT_S, 900); G.txt(String(v), mx + 36, by + 59.5, 18, tr ? '#f0c040' : '#e86a50', 'center', G.FONT, 900); }
    /* 成果分段 */
    const trh = 18, tph = 62, tfz = G.FS() > 1.2 ? 12 : 13;   /* 條件列：大字設定時縮成 12，三行剛好放得下 */
    if (TK.U2 && TK.U2.meta) TK.U2.draw('u2_card_talk', cx0 - 18, 116, cw + 36, Hh - 82 + 14 - 116);   /* r3.826：會談用卷軸底（兩側站人像） */
    let y = 126; if (!K.nine('nego_tier_panel', cx0, y, cw, tph, 0.5)) X.box(cx0, y, cw, tph, 'rgba(255,250,236,.9)', 'rgba(133,79,11,.4)', 4); (TIER[p.act] || []).forEach((t, i) => { const on = tr === i + 1, ty = y + 4 + trh / 2 + i * trh; G.txt(String([100, 150, 200][i]), cx0 + 34, ty, tfz, on ? '#2a6ac0' : P.ink, 'center', G.FONT, 900); G.txt(X.fit(t, cw - 74, tfz), cx0 + 64, ty, tfz, on ? '#2a6ac0' : P.ink, 'left', G.FONT_S, 900); });
    /* 交涉材料列表 */
    y = 194; const rows = NG.rows(p), lh = 25, lb = Hh - 82; if (!K.nine('nego_list_panel', cx0, y, cw, lb - y, 0.5)) X.box(cx0, y, cw, lb - y, 'rgba(255,250,236,.9)', 'rgba(133,79,11,.4)', 4); G.txt('交涉', mx, y + 6 + 6 * G.FS(), 12, P.sub, 'center', G.FONT_S, 900);
    G.txt('對方的意向', cx0 + 16, y + 28, 12, P.sub, 'left', G.FONT_S, 900); G.txt(String(NG.base(p)), cx1 - 16, y + 28, 12, P.sub, 'right', G.FONT, 900);
    const ry0 = y + 38, rhh = lb - 4 - ry0; X.scrollBox(cx0, ry0, cw, rhh, rows.length * lh, oy => { const r0 = X.reg(); rows.forEach((r, i) => { const yy = ry0 + 2 + i * lh - oy, m = r.m; if (yy + lh < ry0 || yy > ry0 + rhh) return; X.setReg(r0 && yy >= ry0 - 1 && yy + 20 <= ry0 + rhh + 1); if (!K.h3('nego_row', cx0 + 8, yy - 1, cw - 16, 22)) { c.fillStyle = 'rgba(133,79,11,.08)'; c.fillRect(cx0 + 4, yy - 2, cw - 8, lh - 4); }
      const gain = r.fixed || m.k === 'ask', nr = cw < 460; G.txt(nr ? (gain ? '得・' : '付・') + MS[m.k] : r.fixed ? '我方得到・' + (m.k === 'site' ? '領地' : MN[m.k]) : m.k === 'ask' ? '我方索取・金錢' : '我方付出・' + MN[m.k], cx0 + 12, yy + 10, 12, gain ? P.ok : P.ng, 'left', G.FONT_S, 900);   /* 綠＝我方得到、紅＝我方付出 */
      const vx = cx0 + (nr ? 78 : 130), vw = cw - (nr ? 78 : 130) - 100; let vt = '';
      if (m.v !== undefined) vt = (m.k === 'tri' ? '每年 ' : '') + m.v; else if (m.k === 'item') vt = m.id; else if (m.k === 'site' || m.k === 'prom') vt = M().siteName(m.id); else if (m.k === 'med') vt = fname(m.id); else if (m.k === 'lord') vt = '任命為城主';
      if (!r.fixed && m.v !== undefined) { X.btn(vx, yy, 24, 20, '－', () => { m.v = Math.max(STEP[m.k], m.v - STEP[m.k]); }, { fs: 12 }); G.txt(vt, vx + vw / 2, yy + 10.5, 12, P.ink, 'center', G.FONT, 900); X.btn(vx + vw - 24, yy, 24, 20, '+', () => { m.v += STEP[m.k]; }, { fs: 12 }); }
      else if (!r.fixed && (m.k === 'item' || m.k === 'site' || m.k === 'prom' || m.k === 'med')) X.btn(vx, yy, vw, 20, X.fit(vt, vw - 12, 12), () => NG.cycle(p, m), { fs: 11 });
      else G.txt(X.fit(vt, vw, 12), vx + vw / 2, yy + 10.5, 12, P.ink, 'center', G.FONT_S, 900);
      G.txt('意願 ' + (r.pts >= 0 ? '+' : '') + r.pts, cx1 - 40, yy + 10.5, 11, P.sub, 'right', G.FONT, 700);   /* 這一項讓對方多想／少想答應 */
      if (!r.fixed) X.btn(cx1 - 32, yy, 24, 20, '×', () => { p.mats.splice(p.mats.indexOf(m), 1); }, { fs: 12 }); }); X.setReg(r0); });   /* 材料多時可捲動 */
    /* 材料按鈕 */
    const ks = NG.kinds(p), bw = Math.min(84, (cw - 4 * (ks.length - 1)) / ks.length); ks.forEach((k, i) => { const on = p.mats.some(m => m.k === k); X.btn(cx0 + i * (bw + 4), lb + 6, bw, 26, bw < 76 ? MS[k] : MN[k], () => { const r = NG.add(p, k); if (r !== true) X.toast(r); }, { fs: 11, on, off: on, sk: 'nego_mat' }); });
    /* 右：對方的話、心境、期望 */
    { const rx = W - bs - 6 - G.SAFE.r, ry = 34 + bs + 22, rw = bs; if (!K.nine('nego_speech', rx - 6, 38, rw + 4, 44, 0.5)) X.box(rx - 6, 40, rw + 4, 40, 'rgba(255,250,236,.92)', 'rgba(133,79,11,.5)', 10); const [lt, lz] = TK.CARD && TK.CARD.fitS ? TK.CARD.fitS(line(v, p), rw - 24, 12, 8) : [X.fit(line(v, p), rw - 28, 12), 12]; G.txt(lt, rx + rw / 2 - 4, 58, lz, P.ink, 'center', G.FONT_S, 900);
      if (p.mode !== 'hire') { const rel = TK.relOf(me, p.g), fr = TK.rel(me, p.g).fr; if (!K.nine('nego_tier_panel', rx - 6, ry, rw + 4, 46, 0.5)) X.box(rx - 6, ry, rw + 4, 46, 'rgba(255,250,236,.88)', 'rgba(133,79,11,.4)', 4);
        G.txt('心境', rx + 8, ry + 14, 12, P.sub, 'left', G.FONT_S, 900); const mt = rel.n + '　友好 ' + fr + (p.g && TK.cred ? '　信用 ' + TK.cred(pf(), p.g) : ''), [m1, m2] = TK.CARD && TK.CARD.fitS ? TK.CARD.fitS(mt, rw - 58, 12, 8) : [mt, 12]; G.txt(m1, rx + 48, ry + 14, m2, P.ink, 'left', G.FONT_S, 900);
        G.txt(p.mode === 'prop' ? '看重' : '期望', rx + 8, ry + 32, 12, P.sub, 'left', G.FONT_S, 900); G.txt(WN[p.wish] || '金錢', rx + 48, ry + 32, 12, '#2a6ac0', 'left', G.FONT_S, 900); }
      else { const h = H(p.t); if (!K.nine('nego_tier_panel', rx - 6, ry, rw + 4, 46, 0.5)) X.box(rx - 6, ry, rw + 4, 46, 'rgba(255,250,236,.88)', 'rgba(133,79,11,.4)', 4); G.txt('野心', rx + 8, ry + 14, 12, P.sub, 'left', G.FONT_S, 900); G.txt(String(h.amb || 50), rx + 48, ry + 14, 12, P.ink, 'left', G.FONT, 900); } }
    /* 左：換使者 */
    if (p.mode !== 'prop' && !p.trip) { const E = TK.heroesOf(me).filter(n => !H(n).arm && !H(n).busy && !H(n).cap), i = E.indexOf(p.L.env), lx = 10 + G.SAFE.l, ly = 34 + bs + 22;
      if (E.length > 1) X.btn(lx, ly, bs - 8, 26, '換使者（魅 ' + TK.hs(p.L.env)[4] + '）', () => { if (TK.CARD && TK.CARD.heroPk) { p.pk = 'h'; U.V.sc = 0; } else { const n = E[(i + 1) % E.length]; p.L = { n, env: n }; } }, { fs: 11 }); }
    /* 決定、返回 */
    const fy = Hh - 36 - G.SAFE.b; X.btn(mx - 130, fy, 120, 30, '決定', () => decide(p), { fs: 13, main: 1 });
    X.btn(mx + 10, fy, 120, 30, '返回', () => { U.V.pnl = p.mode === 'prop' ? { k: 'prop' } : p.back; }, { fs: 13 });
    /* r3.827：換使者＝左邊跳清單 */ if (p.pk === 'h' && p.mode !== 'prop' && !p.trip) { const E = TK.heroesOf(me).filter(n => !H(n).arm && !H(n).busy && !H(n).cap).sort((a, b) => TK.hs(b)[4] - TK.hs(a)[4]), px = 8 + G.SAFE.l; TK.CARD.pickBox(TK.CARD.heroPk(p, '選擇使者', E, p.L.env, [{ t: '魅力', w: 50 }, { t: '智力', w: 50 }], n => [String(TK.hs(n)[4]), String(TK.hs(n)[2])], n => { p.L = { n, env: n }; }), px, 36, Math.max(280, Math.min(360, W * 0.42)), Hh - 36 - 8 - G.SAFE.b); } }

  /* 決定：成交或破局，接結果對話 */
  function decide(p) { const me = pf(); const v0 = NG.total(p), tr0 = NG.tier(v0), fr = p.g ? TK.rel(me, p.g).fr : 50, r = NG.commit(p); if (r !== true && r !== false) { X.toast(r); return; }   /* 結果做成對話場景 */
      const got = r === true && (p.fixed || []).filter(m => m.k === 'site' && S().X[m.id] && S().X[m.id].o === me && !TK.teams(S().X[m.id].tr))[0], from = got && TK.linked(me, got.id).filter(q => TK.teams(S().X[q].tr) > 10).sort((a, b) => TK.teams(S().X[b].tr) - TK.teams(S().X[a].tr))[0];   /* 新領地沒有駐軍：簽完就問 */
      const ok = r === true, back = got ? { k: 'confirm', t: M().siteName(got.id) + '　駐軍 0 隊', sub: NG.siteTag(got.id) + (from ? '' : '，沒有相連的據點可以調兵'), yes: from ? '派兵接管' : '知道了', f: () => { U.V.pnl = from ? { k: 'v2xfer', id: got.id, tab: 'in' } : null; }, back: null } : p.mode === 'prop' ? null : p.back, sc = TK.CL && TK.CL.scene;
      /* 結果對話：開場（依友好／野心）→ 我方來意 → 對方答覆（大成功、差一點各有台詞）→ 我方收尾 */
      const big = ok && tr0 === 3, near = !ok && v0 >= 70, am = p.mode === 'hire' && H(p.t) ? H(p.t).amb || 50 : 50;
      const rk = b => ok ? (big ? [b + '_ok3', b + '_ok'] : [b + '_ok']) : (near ? [b + '_ng_near', b + '_ng'] : [b + '_ng']);
      const done = sc && (p.mode === 'hire' ? sc({ f: me, L: p.L.n, R: p.R.n, v: { L: lordL(null) }, pre: [['R', am >= 70 ? ['hire_gr_hi', 'hire_gr'] : am <= 40 ? ['hire_gr_lo', 'hire_gr'] : 'hire_gr'], ['L', 'hire_env']], k: rk('hire'), post: [['L', ok ? 'hire_thx' : 'hire_bye']], back })
        : p.mode === 'prop' ? sc(ok ? { f: p.g, L: p.L.n, R: p.R.n, v: { A: ACTN[p.act], L: lordL(p.g) }, pre: [['R', 'prop_env'], ['L', 'prop_yes']], k: 'prop_ok', back } : { f: p.g, L: p.L.n, R: p.R.n, v: { A: ACTN[p.act], L: lordL(p.g) }, pre: [['R', 'prop_env'], ['L', 'prop_no']], k: 'prop_ng', back })
        : sc({ f: p.g, L: p.L.n, R: p.R.n, pre: [['R', fr >= 60 ? 'greet_hi' : fr <= 30 ? 'greet_lo' : 'greet_mid'], ['L', 'env']], v: { A: ACTN[p.act], L: lordL(p.g) }, k: rk(p.act), post: [['L', ok ? 'env_thx' : 'env_bye']], back }));
      if (!done) { X.toast(ok ? (p.mode === 'hire' ? p.t + ' 加入了' : fname(p.g) + '：' + (TIER[p.act] || [])[tr0 - 1]) : (p.mode === 'hire' ? p.t : fname(p.g)) + ' 拒絕了'); U.V.pnl = back; } }

  /* ---------- r3.827：會談版面（WarCouncil 24_21b、25_22）：兩側大像對坐、中間卷軸卡、下方墨條是對方的話 ----------
   * 卡片由上到下：標題 → 關係 → 交涉值（一條橫尺，100／150／200 三個成果刻度）→ 條件清單 → 可加的條件 → 返回／決定 */
  const TSH = { ally: ['2 年', '3 年', '5 年'], truce: ['12 個月', '18 個月', '30 個月'], trade: ['通商', '友好 +5', '友好 +10'], help: ['一軍', '兩軍', '主力'], hire: ['忠誠 55', '忠誠 70', '忠誠 85'] };
  U.ext.nego = function (p) { const CARD = TK.CARD, U2 = TK.U2; if (!(CARD && CARD.pickBox && U2 && U2.meta && U2.img('u2_card_talk'))) return negoOld(p);
    const c = ctx(), W = G.LW, Hh = G.LH, L = G.SAFE.l, Rr = G.SAFE.r, me = pf(), INK = '#2a1c12', SUB = '#6b5640', NAVY = '#1f2f5a', RED = '#a8321f', OK = '#2e7d32', fitS = CARD.fitS; if (X.reg()) U.V.pnlBox = { x: 0, y: 0, w: W, h: Hh };
    if ((p.mode === 'prop' && !(S().prop || []).includes(p.q)) || (p.g && (!S().F[p.g] || !S().F[p.g].alive))) { U.V.pnl = null; return; }
    const st = M().rsty(D().S[S().F[p.g || me].capId || S().F[me].capId].r), bg = M().img('dlg_hall_' + (['no', 'go', 'gr', 'cn'].includes(st) ? st : 'jp'), 'scene');
    c.fillStyle = '#120d08'; c.fillRect(0, 0, W, Hh); if (bg && bg.complete && bg.naturalWidth) { const k = Math.max(W / bg.naturalWidth, Hh / bg.naturalHeight); c.drawImage(bg, (W - bg.naturalWidth * k) / 2, (Hh - bg.naturalHeight * k) / 2, bg.naturalWidth * k, bg.naturalHeight * k); } c.fillStyle = 'rgba(10,6,3,.22)'; c.fillRect(0, 0, W, Hh);
    X.push({ x: 0, y: 0, w: W, h: Hh, t: '_bg', f: () => {} });
    const v = NG.total(p), tr = NG.tier(v), cw = Math.max(328, Math.min(400, (W - L - Rr) * 0.43)), cx = L + (W - L - Rr - cw) / 2, cy = 34, sh = 52, ch = Hh - sh - cy, mx = cx + cw / 2, ix = cx + 24, iw = cw - 48, vw = cx - L;
    /* 兩側大像：整個人放在卡片外側，不被卡片蓋到；名字在頭上 */
    if (TK.CL.bustFit) { const hb = n => D().HB[n] && D().HB[n].bu, yb = Hh - sh + 6, mxS = yb - 62, nmT = (n, q) => { const [t, z] = fitS(n, vw - 60, 16, 10); c.font = `900 ${z * G.FS()}px ${G.FONT_S}`; const w = c.measureText(t).width + 76, x = Math.max(L + w / 2 - 14, Math.min(W - Rr - w / 2 + 14, q.x)), y = Math.max(50, q.y - 14); if (!U2.draw('u2_ink_strip', x - w / 2, y - 17, w, 34)) { c.fillStyle = 'rgba(12,9,7,.8)'; c.fillRect(x - w / 2 + 14, y - 13, w - 28, 26); } G.txt(t, x, y + 0.5, z, '#f6ecd6', 'center', G.FONT_S, 900); };
      nmT(p.L.n, TK.CL.bustFit(hb(p.L.n), p.L.n, L * 0.4, cx - 2, yb, mxS, false)); nmT(p.R.n, TK.CL.bustFit(hb(p.R.n), p.R.n, cx + cw + 2, W - Rr * 0.4, yb, mxS, true)); }
    /* 上方墨條：我方　會談　對方 */
    { const t = p.mode === 'hire' ? fname(me) + '　訪才　' + p.t : fname(me) + '　會談　' + fname(p.g); c.font = `900 ${16 * G.FS()}px ${G.FONT_S}`; const w = c.measureText(t).width + 130; if (!U2.draw('u2_ink_strip', mx - w / 2, -4, w, 44)) { c.fillStyle = 'rgba(12,9,7,.8)'; c.fillRect(mx - w / 2, 0, w, 34); } G.txt(t, mx, 17.5, 16, '#f3e8d2', 'center', G.FONT_S, 900); }
    /* 下方墨條：對方的話 */
    { const y = Hh - sh; const g = c.createLinearGradient(0, y - 14, 0, Hh); g.addColorStop(0, 'rgba(12,9,7,0)'); g.addColorStop(0.35, 'rgba(12,9,7,.75)'); g.addColorStop(1, 'rgba(12,9,7,.92)'); c.fillStyle = g; c.fillRect(0, y - 14, W, sh + 14); U2.draw('u2_ink_talk', L - 60, y - 4, W - L + 120, sh + 8);
      const lab = p.R.n, w0 = W - L - Rr - 60; c.font = `900 ${15 * G.FS()}px ${G.FONT_S}`; const [t, z] = fitS('「' + line(v, p) + '」', w0 - 110, 16, 11); c.font = `900 ${z * G.FS()}px ${G.FONT_S}`; const tw = c.measureText(t).width; c.font = `900 ${13 * G.FS()}px ${G.FONT_S}`; const lw = c.measureText(lab).width, x0 = L + (W - L - Rr - tw - lw - 14) / 2; G.txt(lab, x0, y + sh / 2 + 3, 13, '#e8c25a', 'left', G.FONT_S, 900); G.txt(t, x0 + lw + 14, y + sh / 2 + 3, z, '#f3e8d2', 'left', G.FONT_S, 900); }
    /* 卷軸卡 */
    if (!U2.draw('u2_card_talk', cx, cy, cw, ch)) K.washi(cx, cy, cw, ch); const tt = ACTN[p.act] === '請求出兵' ? '請求出兵' : { ally: '締結同盟', truce: '停戰之議', trade: '通商協議', hire: '訪才登用' }[p.act] || ACTN[p.act]; c.font = `900 ${19 * G.FS()}px ${G.FONT_S}`; const twd = c.measureText(tt).width; let y = cy + 27;
    G.txt(tt, mx - 12, y, 19, INK, 'center', G.FONT_S, 900); { const sx = mx - 12 + twd / 2 + 8; if (!U2.draw('u2_seal_sq', sx - 1, y - 11, 22, 22)) { c.fillStyle = RED; c.fillRect(sx, y - 10, 20, 20); } G.txt(p.mode === 'hire' ? '才' : '盟', sx + 10, y + 0.5, 12, '#f6e6d0', 'center', G.FONT_S, 900); }
    y += 23; { const wl = p.mode === 'prop' ? '看重　' : '想要　', L1 = p.mode === 'hire' ? '野心 ' + (H(p.t).amb || 50) : TK.relOf(me, p.g).n + '　友好 ' + TK.rel(me, p.g).fr + (TK.cred ? '　信用 ' + TK.cred(me, p.g) : ''), L2 = p.mode === 'hire' ? '' : wl + (WN[p.wish] || '金錢'); const [a, z] = fitS(L1 + (L2 ? '　' + L2 : ''), iw, 13, 10); if (!L2) G.txt(a, mx, y, z, SUB, 'center', G.FONT_S, 900); else { c.font = `900 ${z * G.FS()}px ${G.FONT_S}`; const w1 = c.measureText(L1 + '　').width, w2 = c.measureText(L2).width, x0 = mx - (w1 + w2) / 2; G.txt(L1, x0, y, z, SUB, 'left', G.FONT_S, 900); G.txt(L2, x0 + w1, y, z, NAVY, 'left', G.FONT_S, 900); } }
    /* 交涉值橫尺 */
    y += 24; G.txt('交涉值', ix, y, 14, INK, 'left', G.FONT_S, 900); c.font = `900 ${14 * G.FS()}px ${G.FONT_S}`; const nx = ix + c.measureText('交涉值').width + 10; G.txt(String(v), nx, y, 21, tr ? NAVY : RED, 'left', G.FONT, 900); { const [t, z] = fitS(tr ? '可談成　' + (TIER[p.act] || [])[tr - 1] : '還差 ' + (100 - v), iw * 0.56, 14, 10); G.txt(t, ix + iw, y, z, tr ? OK : RED, 'right', G.FONT_S, 900); }
    y += 17; { const mxv = 220, px = q => ix + iw * Math.max(0, Math.min(1, q / mxv)), bh = 9; if (!U2.draw('u2_bar_bg', ix, y, iw, bh)) { c.fillStyle = 'rgba(60,40,20,.18)'; G.rr(ix, y, iw, bh, bh / 2); c.fill(); } const w = px(v) - ix; if (w > 2) { c.save(); c.beginPath(); c.rect(ix, y, w, bh); c.clip(); { const gr = c.createLinearGradient(0, y, 0, y + bh); gr.addColorStop(0, tr ? '#e0b650' : '#d0644c'); gr.addColorStop(1, tr ? '#a87420' : '#9a3020'); c.fillStyle = gr; G.rr(ix + 1, y + 1, iw - 2, bh - 2, bh / 2 - 1); c.fill(); } c.restore(); }
      [100, 150, 200].forEach((q, i) => { const x = px(q), on = tr > i, d = on ? 6.5 : 5.5; c.save(); c.translate(x, y + bh / 2); c.rotate(Math.PI / 4); c.fillStyle = on ? '#1f2f5a' : '#efe2c4'; c.fillRect(-d, -d, d * 2, d * 2); c.strokeStyle = on ? '#e8c25a' : '#8a6a3a'; c.lineWidth = 1.5; c.strokeRect(-d, -d, d * 2, d * 2); c.restore(); G.txt((TSH[p.act] || [])[i] || '', Math.min(x, ix + iw - 18), y + 22, 12, on ? NAVY : SUB, 'center', G.FONT_S, 900); }); }
    y += 33; c.strokeStyle = 'rgba(120,80,40,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(ix, y); c.lineTo(ix + iw, y); c.stroke();
    /* 條件清單 */
    const by = cy + ch - 46, ky = by - 36, ry0 = y + 2, rhh = ky - 4 - ry0, rows = NG.rows(p), lh = 30, all = [{ base: 1, pts: NG.base(p) }].concat(rows);
    const sc0 = U.V.sc; if (p.pk) U.V.sc = p._lsc || 0;   /* 左邊清單開著：捲動給清單，條件停在原位 */
    X.scrollBox(ix - 4, ry0, iw + 8, rhh, all.length * lh, oy => { const r0 = X.reg(); all.forEach((r, i) => { const yy = ry0 + i * lh - oy, my = yy + lh / 2, m = r.m; if (yy + lh < ry0 || yy > ry0 + rhh) return; X.setReg(r0 && my >= ry0 && my <= ry0 + rhh); c.strokeStyle = 'rgba(133,79,11,.18)'; c.beginPath(); c.moveTo(ix, yy + lh - 0.5); c.lineTo(ix + iw, yy + lh - 0.5); c.stroke();
        const pt = (r.base || r.pts < 0 ? '' : '+') + r.pts, ptc = r.base ? INK : r.pts >= 0 ? OK : RED, xr = ix + iw - (r.base || r.fixed ? 4 : 30); G.txt(pt, xr, my + 0.5, 15, ptc, 'right', G.FONT, 900);
        if (r.base) { G.txt('對方的意向', ix + 2, my, 14, INK, 'left', G.FONT_S, 900); return; }
        const gain = r.fixed || m.k === 'ask'; G.txt(gain ? '得' : '付', ix + 10, my, 13, gain ? OK : RED, 'center', G.FONT_S, 900); G.txt(MS[m.k], ix + 24, my, 14, INK, 'left', G.FONT_S, 900);
        const vx = ix + 24 + 14 * G.FS() * 3 + 4, vr = xr - 44, vm = (vx + vr) / 2; let vt = m.v !== undefined ? (m.k === 'tri' ? '每年 ' : '') + m.v : m.k === 'item' ? m.id : m.k === 'lord' ? '任命為城主' : m.k === 'med' ? fname(m.id) : M().siteName(m.id) + (r.fixed && m.k === 'site' ? '・' + NG.siteTag(m.id) : '');
        if (!r.fixed && m.v !== undefined) { const lo = m.v <= STEP[m.k]; CARD.rbtn(vx, my - 13, 26, '－', () => { m.v = Math.max(STEP[m.k], m.v - STEP[m.k]); }, lo, 0); CARD.rbtn(vr - 26, my - 13, 26, '＋', () => { m.v += STEP[m.k]; }, false, 1); const [t, z] = fitS(vt, vr - vx - 56, 15, 9); G.txt(t, vm, my + 0.5, z, NAVY, 'center', G.FONT, 900); }
        else if (!r.fixed && m.k !== 'lord') { U2.draw('u2_row', vx, yy + 3, vr - vx, lh - 7); const [t, z] = fitS(vt, vr - vx - 26, 14, 9); G.txt(t, vm - 5, my, z, NAVY, 'center', G.FONT_S, 900); G.txt('›', vr - 6, my, 15, SUB, 'right', G.FONT_S, 900); X.push({ x: vx, y: yy + 1, w: vr - vx, h: lh - 3, t: 'mat_' + m.k, b: 1, wide: 1, f: () => { p.pk = 'm_' + m.k; U.V.sc = 0; } }); }
        else { const [t, z] = fitS(vt, vr - vx, 14, 9); G.txt(t, vm, my, z, NAVY, 'center', G.FONT_S, 900); }
        if (!r.fixed) { if (!U2.draw('u2_btn_close', ix + iw - 23, my - 10, 20, 20)) { c.fillStyle = '#2a3a6a'; c.beginPath(); c.arc(ix + iw - 13, my, 9, 0, 7); c.fill(); } G.txt('×', ix + iw - 13, my + 0.5, 12, '#f6ecd6', 'center', G.FONT_S, 900); X.push({ x: ix + iw - 27, y: yy + 1, w: 30, h: lh - 2, t: 'del_' + m.k, b: 1, f: () => { p.mats.splice(p.mats.indexOf(m), 1); } }); } }); X.setReg(r0); });
    if (p.pk) U.V.sc = sc0; else p._lsc = U.V.sc;
    /* 可加的條件 */
    const ks = NG.kinds(p), g = 5, bw = Math.min(84, (iw + 12 - g * (ks.length - 1)) / ks.length), kx = mx - (bw * ks.length + g * (ks.length - 1)) / 2; ks.forEach((k, i) => { const on = p.mats.some(m => m.k === k), x = kx + i * (bw + g); c.fillStyle = on ? 'rgba(31,47,90,.92)' : 'rgba(255,255,255,.45)'; G.rr(x, ky, bw, 28, 5); c.fill(); c.strokeStyle = on ? '#c9a45c' : 'rgba(133,79,11,.45)'; c.lineWidth = 1; G.rr(x + .5, ky + .5, bw - 1, 27, 5); c.stroke(); const [t, z] = fitS((on ? '' : '＋') + MS[k], bw - 6, 13, 9); G.txt(t, x + bw / 2, ky + 14.5, z, on ? '#f6ecd6' : INK, 'center', G.FONT_S, 900); X.push({ x, y: ky - 2, w: bw, h: 32, t: 'add_' + k, b: 1, wide: 1, f: () => { if (on) { p.mats.splice(p.mats.findIndex(m => m.k === k), 1); return; } const r = NG.add(p, k); if (r !== true) X.toast(r); else U.V.sc = 1e4; } }); });
    const rg9 = X.reg(); if (p.pk) X.setReg(false);   /* 左邊清單開著：下面的鈕先不能按 */
    const bw2 = (iw - 10) / 2; CARD.btn(ix, by, bw2, 34, p.trip ? '告辭' : '返回', () => { U.V.pnl = p.mode === 'prop' ? { k: 'prop' } : p.back; }, { fs: 15 }); CARD.btn(ix + bw2 + 10, by, bw2, 34, p.mode === 'prop' ? '答覆' : p.mode === 'hire' ? '相邀' : '提議', () => decide(p), { main: 1, fs: 15 });
    /* 換使者、換名物／領地／目標：左邊跳清單 */
    const E = p.mode === 'prop' || p.trip ? [] : TK.heroesOf(me).filter(n => !H(n).arm && !H(n).busy && !H(n).cap).sort((a, b) => TK.hs(b)[4] - TK.hs(a)[4]); if (E.length > 1) CARD.btn(L + 6, Hh - sh - 38, Math.min(118, vw - 10), 32, '換使者', () => { p.pk = 'h'; U.V.sc = 0; }, { fs: 14 });
    X.setReg(rg9);
    if (p.pk) { const bx = 8 + L, w = Math.max(290, vw - 14); let q = null; if (p.pk === 'h' && E.length) q = CARD.heroPk(p, '選擇使者', E, p.L.env, [{ t: '魅力', w: 50 }, { t: '智力', w: 50 }], n => [String(TK.hs(n)[4]), String(TK.hs(n)[2])], n => { p.L = { n, env: n }; });
      else { const k = p.pk.slice(2), m = p.mats.find(e => e.k === k); if (m) { const Q = k === 'item' ? S().F[me].items : k === 'site' ? NG.siteCands(me, p.g) : k === 'med' ? NG.medCands(me, p.g) : NG.promCands(me, p.g); q = { p, k: p.pk, t: { item: '選擇名物', site: '割讓哪裡', prom: '約定攻打哪裡', med: '請誰出面' }[k], head: k === 'item' ? '名物' : k === 'med' ? '盟友' : '據點', cols: [{ t: '交涉值', w: 64 }], sel: m.id, onSel: id => { m.id = id; }, rows: [...new Set(Q)].map(id => ({ id, n: k === 'item' ? id : k === 'med' ? fname(id) : M().siteName(id), sub: k === 'item' ? (TK.itOf(id) || {}).r : k === 'med' ? '信用 ' + TK.cred(id, me) : k === 'prom' ? fname(S().X[id].o) : S().X[id].city ? '分城' : '據點 Lv' + (S().X[id].lv || 1), ic: k === 'item' && CARD.itIc ? (x, y, s2) => CARD.itIc(id, x, y, s2) : null, ict: k === 'item' ? null : k === 'med' ? '盟' : S().X[id].city ? '城' : '據', v: ['+' + Math.round(NG.val(Object.assign({}, m, { id }), p) / CF().unit)] })) }; } }
      if (q) CARD.pickBox(q, bx, 36, w, Hh - 44); else p.pk = null; } };
})();
