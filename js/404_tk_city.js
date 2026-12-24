/* ==========================================================================
 * 檔案    : js/404_tk_city.js
 * 版本    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.823.0  (2026-12-21)　在野武將移動、相鄰登用、情報制、登用難度；多棟同時興建修正；r3.825 Playtest_1 修正（存讀檔工程、零回收率、外交先查後付、城主補任、窄畫面排版、合戰器具指令等）
 * 說明    : 天下爭霸——內政（純邏輯，不碰畫面）。
 *           城（主城、分城）：農業／商業／治安／技術 4 項開發（0–1000），城內建築格（本丸 Lv1–5 → 4–8 格），本丸升級，城主，委任。
 *           據點：產出建物 Lv1–3、據點等級 Lv1–3、滿級後升分城（金 3000、木 2000、石 2000，6 回合）。
 *           每座城／據點同時只能有一項工程（x.q）。開發、建造、升級各花 1 道命令；開發要派 1 位本回合還沒行動的武將。
 *           城內建築最高 Lv5，但不能超過本丸等級（本丸 Lv3 → 建築最多 Lv3）。
 *           費用＝基礎 × 等級^1.5；工期＝等級 × 1 回合；技術值最多讓費用、工期各減 30%。
 *           開發量＝（10＋能力×0.6）×（1−目前值÷1500）×（1＋城主能力÷500）；農商治看政治、技術看智力；每次 100 金（暫定）。
 *           回傳值：成功 true；失敗回傳原因字串（介面直接顯示）。
 * 依賴    : 401_tk_data（TK.D）、403_tk_turn（TK.S 狀態）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, RES = ['gold', 'food', 'wood', 'stone', 'iron'], RN = { gold: '金', food: '糧', wood: '木', stone: '石', iron: '鐵' };
  const DEV = { agr: ['農業', 3], com: ['商業', 3], sec: ['治安', 3], tec: ['技術', 2] };   // 能力索引：統0 武1 智2 政3 魅4
  TK.RES = RES; TK.RN = RN; TK.DEV = DEV;
  const N = () => TK.D.N, X = id => TK.S.X[id], FS = f => TK.S.F[f];

  TK.cut = x => 1 - Math.min(1, ((x.dev && x.dev.tec) || 0) / 1000) * N().tecCut;   // 技術減費、減工期
  TK.lvK = lv => { const T = N().costTbl || [1, 2, 3.5, 5, 7]; return lv <= T.length ? T[Math.max(0, lv - 1)] : T[T.length - 1] + (lv - T.length) * 2; };   /* 升級倍率表：Lv1 1、Lv2 2、Lv3 3.5、Lv4 5、Lv5 7 */
  TK.costOf = function (base, lv, x, bk) { const k = TK.lvK(lv) * (bk || 1) * (x ? TK.cut(x) : 1), o = {};   /* 升級費＝基本×倍率表（本丸、兵營、工坊另 ×bldK） */ for (const r in base) o[r] = Math.round(base[r] * k); return o; };
  TK.timeOf = (lv, x) => Math.max(1, Math.round(lv * (x ? TK.cut(x) * (1 - (TK.cv ? TK.cv(x, 'buildT') : 0)) * (1 - Math.min(0.5, TK.bonus(x, 'buildT'))) : 1)) - (x && TK.ZONE && TK.ZONE.fn(x, 'buildFast') ? 1 : 0));   /* 432 瓦屋根座：工期 −1 */   /* 瓦窯 */   /* 匠心：城主 */
  TK.afford = (f, c) => RES.every(r => (FS(f).res[r] || 0) >= (c[r] || 0));
  TK.pay = (f, c) => { const s = FS(f).res; for (const r in c) s[r] -= c[r]; };
  TK.costTxt = c => RES.filter(r => c[r]).map(r => RN[r] + c[r]).join(' ');
  TK.slots = x => ((N().city && N().city.cap) || N().slots)[x.hm || 1] || 6;   /* 建築上限（420 城內格子：6／9／12／15／18） */
  TK.own = (x, f) => x && x.o === f;
  /* 同時施工：城＝本丸 Lv1 5 個、每級 +1（Lv5 9 個）；據點 1 個。新建、升級都算一個。x.qs＝工程清單，x.q＝第一項（舊畫面相容） */
  TK.qs = x => { if (!x.qs) x.qs = x.q ? [x.q] : []; x.q = x.qs[0] || null; return x.qs; };   /* r3.825：清單 x.qs 是唯一依據；x.q 只是顯示用的第一項（原本讀檔後 x.q 與 qs[0] 變成兩個物件，被當成新工程塞回清單＝重複完工、升城反覆初始化） */
  TK.qMax = x => (x.city ? 4 + Math.min(5, x.hm || 1) : 1);
  TK.qFull = x => TK.qs(x).length >= TK.qMax(x);
  TK.qAdd = (x, j) => { TK.qs(x).push(j); x.q = x.qs[0]; };
  TK.qBld = (x, i) => TK.qs(x).find(q => (i === -1 ? q.k === 'hm' : q.k === 'b' && q.i === i)) || null;   /* 這棟建築正在施工的那一項 */
  TK.qTile = (x, t) => TK.qs(x).find(q => q.k === 'b' && q.to === 1 && q.t === t) || null;   /* 這一格正在新建的那一項 */
  TK.freeSlot = x => { if (x.b.filter(Boolean).length + TK.qs(x).filter(q => q.k === 'b' && q.to === 1).length + (TK.ZONE ? TK.ZONE.lmCount(x) : 0) >= TK.slots(x)) return -1; return TK.freeIdx(x); };
  /* r3.823：同一回合排好幾棟新建築，各自要拿不同的編號（原本都拿到同一格，完工時互相蓋掉） */
  TK.freeIdx = (x, skip) => { const used = new Set(TK.qs(x).filter(q => q.k === 'b' && q.to === 1 && q !== skip).map(q => q.i)); for (let j = 0; ; j++) if (!x.b[j] && !used.has(j)) return j; };   /* 陣列索引只是編號，位置在 b.t */

  function useCmd(f) { const s = FS(f); if (s.cmd <= 0) return '命令不足'; s.cmd--; return true; }
  function chk(f, x, c) { if (!TK.own(x, f)) return '不是自己的領地'; if (TK.qFull(x)) return '同時施工已滿（' + TK.qs(x).length + '／' + TK.qMax(x) + '）'; if (FS(f).cmd <= 0) return '命令不足'; if (!TK.afford(f, c)) return '資源不足：' + TK.costTxt(c); return true; }

  /* ---------- 開發 ---------- */
  TK.devGain = function (x, item, hn, deleg) { const st = TK.hs(hn), n = N().dev, si = DEV[item][1], cur = x.dev[item];
    const lord = x.lord && TK.D.HB[x.lord] ? TK.hs(x.lord)[si] : 0, k = 1 + TK.hv(hn, 'dev_' + item, 'a') + TK.cv(x, 'cityDev') + (deleg ? TK.hv(hn, 'delegK', 'a') : 0);   /* 農才等、宰相、能吏 */
    const sec = item === 'sec', cap = TK.devCap(item), soft = sec ? (n.secSoft || 150) : n.soft, kk = sec ? (n.secK || 1) : (n.knee && cur >= n.knee ? n.kneeK : 1);   /* 治安另算；農商技 400 以上效益減半 */
    return Math.max(0, Math.min(cap - cur, Math.round(((sec ? n.secBase || n.base : n.base) + st[si] * (sec ? n.secKs || n.k : n.k)) * kk * (1 - cur / soft) * (1 + lord / n.lordK) * k))); };
  /* 賞賜人民：花金或糧，治安上升（高治安效果減半），同城 rwCd 回合一次，用 1 指令 */
  TK.reliefCost = (x, res) => { const r = N().reward; return Math.max(r.min, Math.round(x.pop / 10000 * r.per * (res === 'food' ? r.foodK : 1))); };
  TK.reliefGain = x => { const r = N().reward; return Math.min(TK.devCap('sec') - x.dev.sec, Math.round(r.sec * (x.dev.sec >= r.half ? 0.5 : 1))); };
  TK.reliefWait = x => (x.rwT == null ? 0 : TK.dLeft(x.rwT + N().reward.cd));   /* 還要幾天 */
  TK.reliefAmt = (x, res, amt) => { const r = N().reward, base = TK.reliefCost(x, res); return Math.max(0, Math.min(TK.devCap('sec') - x.dev.sec, Math.round(r.sec * (x.dev.sec >= r.half ? 0.5 : 1) * Math.sqrt(amt / base)))); };   /* r3.826：自訂金額（每 100 一級，最多 1000）：治安按金額開根號遞減（花 4 倍錢＝2 倍效果） */
  TK.relief = function (f, id, res, amt) { const x = X(id); if (!TK.own(x, f) || !x.city) return '只有城可以賞賜';
    if (TK.reliefWait(x) > 0) return '剛賞賜過（' + TK.reliefWait(x) + ' 日後）'; if (TK.reliefGain(x) <= 0) return '治安已滿';
    const c = amt || TK.reliefCost(x, res); if (amt && TK.reliefAmt(x, res, amt) <= 0) return '金額太少'; if ((FS(f).res[res] || 0) < c) return '資源不足：' + TK.RN[res] + c; const u = useCmd(f); if (u !== true) return u;
    FS(f).res[res] -= c; const g = amt ? TK.reliefAmt(x, res, amt) : TK.reliefGain(x); x.dev.sec += g; x.rwT = TK.S.t; if (f === TK.S.pf) TK.log(id, { k: 'rew', res, c, g }); return true; };
  TK.dev = function (f, id, item, hn, free) {
    const x = X(id), n = N().dev, hs = TK.S.H[hn];
    if (!TK.own(x, f) || !x.city) return '只有城可以開發';
    if (!hs || hs.f !== f || hs.busy) return '武將正在忙';
    if (x.dev[item] >= TK.devCap(item)) return '已達上限'; if (TK.prepOn && TK.prepOn(x)) return '備戰中，暫停開發';
    if (FS(f).res.gold < n.cost) return '資源不足：金' + n.cost;
    if (!free) { const u = useCmd(f); if (u !== true) return u; }
    FS(f).res.gold -= n.cost; const g = TK.devGain(x, item, hn, free); hs.busy = 1; TK.JOB.add({ n: hn, f, k: 'dev', id, item, v: g, si: DEV[item][1], quiet: !!free }); if (f === TK.S.pf) TK.log(id, { k: 'dev', hn, item, g });   /* 428：下回合才入帳 */
    return true; };

  /* ---------- 城內建築 ---------- */
  TK.bldCost = (k, lv, x) => { const c = TK.costOf(N().bld[k].c, lv, x, (N().bldK || {})[k]), z = k === 'kobo' && x && TK.ZONE ? TK.ZONE.val(x, 'costK') : 0; if (z) for (const r in c) c[r] = Math.round(c[r] * (1 - z)); return c; };   /* 432 座町：工坊費 */
  TK.build = function (f, id, slot, k, free, tile, sup) {   /* sup＝監工武將（428） */   // 蓋新建物（Lv1）；tile＝格子鍵（省略＝420 自動挑位置）
    const x = X(id), b = N().bld[k]; if (!x || !x.city) return '只有城可以蓋';
    if (!b || k === 'honmaru') return '無此建物';
    slot = TK.freeSlot(x); if (slot < 0) return '建築已達上限（本丸 Lv' + x.hm + '：' + TK.slots(x) + ' 棟）';
    if (TK.CG) { tile = tile || TK.CG.best(id, k); if (!tile) return '沒有可以蓋的格子'; const [ti, tj] = TK.CG.unkey(tile), ok = TK.CG.can(id, ti, tj, k); if (ok !== true) return ok; }
    if (b.port && !TK.D.S[id].port) return '港口只能蓋在臨海的城';
    const c = TK.bldCost(k, 1, x), ok = free ? (TK.own(x, f) && !TK.qFull(x) && TK.afford(f, c) ? true : '無法建造') : chk(f, x, c); if (ok !== true) return ok;
    if (sup && !supOk(f, sup)) return '監工的武將正在忙';
    if (!free) useCmd(f); TK.pay(f, c); const q = { k: 'b', i: slot, b: k, to: 1, left: TK.timeOf(1, x), t: tile }; TK.qAdd(x, q); if (TK.CG && TK.CG.autoRoad) TK.CG.autoRoad(id, tile); TK.JOB.sup(f, q, sup, c); if (f === TK.S.pf) TK.log(id, { k: 'bst', b: k }); return true; };
  const supOk = (f, n) => { const h = TK.S.H[n]; return !!(h && h.f === f && !h.busy && !h.arm && !h.learn && !h.cap); };
  TK.upBld = function (f, id, slot, free, sup) {   // 升級格子裡的建物；slot = -1 表示本丸
    const x = X(id); if (!x || !x.city) return '只有城可以升級';
    const k = slot < 0 ? 'honmaru' : x.b[slot] && x.b[slot].k, b = N().bld[k]; if (!b) return '格子是空的';
    const lv = slot < 0 ? x.hm : x.b[slot].lv; if (lv >= b.max) return '已達最高等級';
    if (slot >= 0 && lv >= x.hm) return '建築等級不能超過本丸（本丸 Lv' + x.hm + '）'; if (slot < 0 && !x.cap && lv >= ((N().toCity || {}).hmMax || 3)) return '分城的本丸最高 Lv' + ((N().toCity || {}).hmMax || 3); { const gt = TK.bldGate(x, k, lv + 1); if (gt) return gt; }   // 本丸幾級，城內建築最多升到幾級
    const c = TK.bldCost(k, lv + 1, x), ok = free ? (TK.own(x, f) && !TK.qFull(x) && !TK.qBld(x, slot < 0 ? -1 : slot) && TK.afford(f, c) ? true : '無法升級') : TK.qBld(x, slot < 0 ? -1 : slot) ? '這棟正在施工' : chk(f, x, c); if (ok !== true) return ok;
    if (sup && !supOk(f, sup)) return '監工的武將正在忙';
    if (!free) useCmd(f); TK.pay(f, c); const q = { k: slot < 0 ? 'hm' : 'b', i: slot, b: k, to: lv + 1, left: TK.timeOf(lv + 1, x) }; TK.qAdd(x, q); TK.JOB.sup(f, q, sup, c); if (f === TK.S.pf) TK.log(id, { k: 'ust', b: k, to: lv + 1 }); return true; };

  /* ---------- 據點 ---------- */
  TK.pbCost = (lv, x) => TK.costOf(N().siteBld.c, lv, x);
  TK.lvCost = (lv, x) => TK.costOf(N().siteLv.c, lv, x);
  TK.upPb = function (f, id, free, sup) { const x = X(id); if (x.pb >= N().siteBld.max) return '已達最高等級';
    const c = TK.pbCost(x.pb + 1, x), ok = free ? (TK.own(x, f) && !TK.qFull(x) && TK.afford(f, c) ? true : '無法建造') : chk(f, x, c); if (ok !== true) return ok;
    if (sup && !supOk(f, sup)) return '監工的武將正在忙'; if (!free) useCmd(f); TK.pay(f, c); const q = { k: 'pb', to: x.pb + 1, left: TK.timeOf(x.pb + 1, x) }; TK.qAdd(x, q); TK.JOB.sup(f, q, sup, c); return true; };
  TK.upLv = function (f, id, free, sup) { const x = X(id); if (x.city) return '已經是城'; if (x.lv >= N().siteLv.max) return '已達最高等級';
    const c = TK.lvCost(x.lv + 1, x), ok = free ? (TK.own(x, f) && !TK.qFull(x) && TK.afford(f, c) ? true : '無法升級') : chk(f, x, c); if (ok !== true) return ok;
    if (sup && !supOk(f, sup)) return '監工的武將正在忙'; if (!free) useCmd(f); TK.pay(f, c); const q = { k: 'lv', to: x.lv + 1, left: TK.timeOf(x.lv + 1, x) }; TK.qAdd(x, q); TK.JOB.sup(f, q, sup, c); return true; };
  TK.toCity = function (f, id, free, sup) { const x = X(id), n = N().toCity; if (x.city) return '已經是城'; if (x.lv < N().siteLv.max) return '據點等級要先升滿（Lv' + N().siteLv.max + '）'; if (TK.regCities(id) >= (n.perReg || 3)) return '這一區已經有 ' + (n.perReg || 3) + ' 座城';
    const ok = free ? (TK.own(x, f) && !TK.qFull(x) && TK.afford(f, n.c) ? true : '無法升城') : chk(f, x, n.c); if (ok !== true) return ok;
    if (sup && !supOk(f, sup)) return '監工的武將正在忙'; if (!free) useCmd(f); TK.pay(f, n.c); const q = { k: 'city', left: n.t }; TK.qAdd(x, q); TK.JOB.sup(f, q, sup, n.c); return true; };
  /* 同一區的城數（含升城中） */
  TK.regCities = id => (TK.D.RS[TK.D.S[id].r] || []).filter(q => X(q).city || TK.qs(X(q)).some(z => z.k === 'city')).length;
  /* 據點領主（v5）：派武將駐守據點，不花命令；每回合自動升據點產出和等級（費用照付，留 reserve），武將得經驗（403） */
  TK.setRyo = function (f, id, hn) { const x = X(id); if (!TK.own(x, f) || x.city) return '只有據點可以派領主';
    if (hn) { const h = TK.S.H[hn]; if (!h || h.f !== f) return '不是我方武將'; if (h.arm) return '出征中'; if (h.cap) return '被俘中'; if (h.mv) return '調任途中'; if (h.learn) return '學習中'; if (h.away > TK.S.t) return '請假中'; if (TK.isLord && TK.isLord(hn)) return '勢力主不能當領主';
      for (const k in TK.S.X) if (TK.S.X[k].lord === hn && k !== id) { if (TK.S.X[k].city) return hn + ' 是' + (TK.MAP ? TK.MAP.siteName(k) : '別城') + '的城主'; TK.S.X[k].lord = ''; }
      if (h.at !== id) { if (f === TK.S.pf) { if (h.busy) return '正在忙別的差事'; const et = TK.moveEta(h.at, id); if (!et) return '到不了'; h.mv = { to: id, dd: TK.day() + et, d0: TK.day(), from: h.at }; h.busy = 1; } else h.at = id; } }   /* 玩家：要走過去（同調任，不花命令） */
    x.lord = hn || ''; return true; };
  TK.siteLords = function () { const S = TK.S; for (const id in S.X) { const x = S.X[id]; if (!x.o || x.city || !x.lord) continue; const h = S.H[x.lord]; if (!h || h.f !== x.o || h.cap || h.dead) { x.lord = ''; continue; } if (h.arm || h.mv || TK.qFull(x)) continue;
      const R = FS(x.o).res, keep = (TK.reserve ? TK.reserve(x.o).gold : 0) + 300; if (x.pb < N().siteBld.max) { if (R.gold > keep + TK.pbCost(x.pb + 1, x).gold) TK.upPb(x.o, id, 1); } else if (x.lv < N().siteLv.max && R.gold > keep + TK.lvCost(x.lv + 1, x).gold) TK.upLv(x.o, id, 1); } };
  /* 遷都：花 1 道命令＋金；12 回合內不能再遷；全勢力城治安 −5 */
  TK.moveCap = function (f, id) { const S = TK.S, x = X(id), s = FS(f), c = (N().capMove && N().capMove.c) || { gold: 2000 }; if (!TK.own(x, f) || !x.city) return '只有城可以當主城'; if (x.cap) return '已經是主城';
    if ((s.capT === undefined ? -99 : s.capT) > S.t - 12) return '遷都後四個月內不能再遷'; if (s.cmd <= 0) return '命令不足'; if (!TK.afford(f, c)) return '資源不足：' + TK.costTxt(c);
    s.cmd--; TK.pay(f, c); const o = X(s.capId); if (o) o.cap = 0; x.cap = 1; x.dl = ''; s.capId = id; s.capT = S.t;   /* r3.825：主城直轄：新主城原本的委任停掉（不然看不到方針卻還在自動花錢） */ for (const k of TK.citiesOf(f)) X(k).dev.sec = Math.max(0, X(k).dev.sec - 5); if (f === S.pf) TK.log(id, { k: 'cap' }); return true; };
  TK.makeCity = function (x) { const lord0 = x.lord; x.city = 1; x.hm = 1; x.b = []; x.dev = { agr: 100, com: 100, sec: 60, tec: 50 }; x.lord = lord0 || ''; x.dl = ''; if (TK.CG) { const id = TK.CG.idOf(x); if (id) TK.CG.fix(id); } };

  /* 還要幾天完工（剛下令還沒排日期的看工期） */
  TK.qDays = q => (q.dd != null ? Math.max(1, q.dd - TK.day()) : Math.max(1, q.left || 1) * 10); TK.qTot = q => Math.max(TK.qDays(q), (q.t0 != null && q.dd != null ? q.dd - q.t0 : 0));
  /* ---------- 工程推進（403 每天呼叫；q.dd＝完工的那一天） ---------- */
  TK.workStep = function (x) { const L = TK.qs(x); if (!L.length) return []; const done = [];   /* 所有工程同時推進；回傳這回合完工的清單 */
    for (const q of L.slice()) { if (q.dd == null) q.dd = TK.day() + Math.max(1, q.left || 1) * 10; if (q.dd > TK.day()) continue; L.splice(L.indexOf(q), 1); done.push(q);
      if (q.k === 'b') { if (q.to === 1) { if (x.b[q.i]) q.i = TK.freeIdx(x, q); x.b[q.i] = { k: q.b, lv: 1, t: q.t }; }   /* 舊存檔：編號撞到就換一個空的 */ else if (x.b[q.i]) x.b[q.i].lv = q.to; }
      else if (q.k === 'hm') x.hm = q.to;
      else if (q.k === 'pb') x.pb = q.to;
      else if (q.k === 'lv') x.lv = q.to;
      else if (q.k === 'city') TK.makeCity(x);
      else if (q.k === 'lm' && TK.ZONE) TK.ZONE.done(x, q); }
    x.q = L[0] || null; return done; };

  /* ---------- 城主、委任 ---------- */
  TK.setLord = function (f, id, hn) { const x = X(id); if (!TK.own(x, f) || !x.city) return '只有城可以設城主';
    if (hn) { const h = TK.S.H[hn]; if (!h || h.f !== f) return '不是我方武將'; if (h.arm) return '出征中，回城後才能就任'; if (h.cap) return '被俘中';   /* r3.825 */ if (h.mv) return '調任途中，到任後才能任命';
      if (f === TK.S.pf && h.at !== id) return hn + ' 不在這座城，要先調任';   /* r3.826：玩家任命不再瞬間移動（交接文件風險 1）；電腦勢力照舊 */
      for (const k in TK.S.X) if (TK.S.X[k].lord === hn && k !== id) { TK.S.X[k].lord = ''; TK.S.X[k].dl = ''; } h.at = id; }   /* 原城的委任一併清掉 */
    x.lord = hn || ''; if (!x.lord) x.dl = ''; if (hn && f === TK.S.pf) TK.log(id, { k: 'lord', hn }); return true; };
  TK.DL = ['', '內政', '軍事', '均衡'];
  TK.dlTxt = x => { const o = x.od || {}, w = { aid: '支援主公', fac: '攻打' + ((TK.D.FB[o.t] || {}).n || ''), reg: '往' + ((TK.D.R[o.t] || {}).n || '') }[o.k] || ''; return [x.dl || '', w].filter(Boolean).join('・') || '不委任'; };
  TK.setDeleg = function (f, id, dl) { const x = X(id); if (!TK.own(x, f) || !x.city) return '只有城可以委任'; if (x.cap) return '主城不能委任'; if (dl && !x.lord) return '要先任命城主'; x.dl = dl; return true; };
  /* ---------- 委任：城主照方針做事 ----------
   * 經營 x.dl＝內政／軍事／均衡；出兵 x.od（406）。每回合：①支援附近受威脅的據點 ②照出兵方針出征 ③有空工位就開工（不佔本人）④本人做一件事（開發、操練、築防）。
   * x.dlL＝近況 [回合, 做了什麼]，最多 12 筆；沒動作寫原因 */
  const ECOB = ['ichi', 'ta', 'souko', 'jinja', 'bassai', 'ishi', 'kaji', 'kenkyu', 'shuku'], MILB = ['heiei', 'kobo', 'kojo', 'yagura', 'umaya', 'shuren'];
  const lack = (f, c) => { const R = FS(f).res, L = Object.keys(c || {}).filter(r => (R[r] || 0) < c[r]).map(r => TK.RN[r] + ' ' + Math.ceil(c[r] - (R[r] || 0))); return L.length ? '缺' + L.join('、') : ''; };
  TK.delegStep = function (f, id) { const x = X(id), h = x.lord && TK.S.H[x.lord], od = x.od && x.od.k !== 'hold'; if (!h || x.cap || (!x.dl && !od)) return;
    const rep = [], why = [], R9 = FS(f).res, hold = Math.min(R9.gold, x.dlk || 0); R9.gold -= hold;   /* 保留金：先拿開，城主只能用剩下的 */
    try { if (TK.dlDef) rep.push(...TK.dlDef(f, id)); if (od && TK.dlWar) { const w = TK.dlWar(f, id); if (w && w[0] === 1) rep.push(w[1]); else if (w) x.dlw9 = w; else x.dlw9 = ''; } else x.dlw9 = '';
      if (x.dl) { const mil = x.dl === '軍事' || (x.dl === '均衡' && TK.S.t % 2); dlWorks(f, id, x, mil, rep, why); if (!h.busy && !h.arm && !h.mv && !h.learn && !(h.away > TK.S.t)) dlSelf(f, id, x, mil, rep, why); } } finally { R9.gold += hold; }
    x.dlwhy = rep.length ? '' : why[0] || (h.arm ? '城主出征中' : x.dl ? '該做的都做完了' : ''); const L = x.dlL || (x.dlL = []), t = rep.length ? rep.join('、') : x.dlwhy; if (t && !(L.length && !rep.length && L[L.length - 1][1] === t)) L.push([TK.S.t, t]); if (L.length > 12) L.shift(); };
  /* 開工：還沒有的建築 → 升級 → 本丸 → 組合町 → 附近據點 */
  function dlWorks(f, id, x, mil, rep, why) { const R = FS(f).res, keep = (TK.reserve ? TK.reserve(f).gold : 0) + 300, L = mil ? MILB : ECOB, nm = k => N().bld[k].n, W0 = [];
    const one = () => { if (TK.qFull(x)) { W0.push('工位都在施工'); return ''; } if (R.gold < keep + 200) { W0.push('錢不夠（要留 ' + Math.round(keep) + ' 發餉）'); return ''; }
      const has = k => x.b.some(b => b && b.k === k) || TK.qs(x).some(q => q.b === k), e = TK.freeSlot(x);
      if (e >= 0) for (const k of L) { if (has(k)) continue; if (TK.build(f, id, e, k, 1) === true) return '蓋' + nm(k); const c = lack(f, TK.bldCost(k, 1, x)); if (c) W0.push('蓋' + nm(k) + c); }
      const U = x.b.map((b, i) => [b, i]).filter(q => q[0] && L.includes(q[0].k) && q[0].lv < Math.min(5, x.hm) && !(TK.bldGate && TK.bldGate(x, q[0].k, q[0].lv + 1)) && !TK.qBld(x, q[1])).sort((a, b) => a[0].lv - b[0].lv);
      if (U.length) { const b = U[0][0]; if (TK.upBld(f, id, U[0][1], 1) === true) return nm(b.k) + '升 Lv' + (b.lv + 1); W0.push('升' + nm(b.k) + (lack(f, TK.bldCost(b.k, b.lv + 1, x)) || '還不行')); }
      const mx = (N().toCity || {}).hmMax || 3; if (x.hm < mx && !TK.qBld(x, -1)) { if (TK.upBld(f, id, -1, 1) === true) return '本丸升 Lv' + (x.hm + 1); W0.push('升本丸' + (lack(f, TK.bldCost('honmaru', x.hm + 1, x)) || '還不行')); }
      if (e >= 0 && TK.ZONE && R.gold > keep + 1000) { const z = TK.ZONE.aiNext(f, id, mil ? 'war' : 'calm'); if (z && z[1] && TK.build(f, id, e, z[0], 1, z[1]) === true) return '蓋' + nm(z[0]); } return ''; };
    for (let n = 0; n < 2; n++) { const r = one(); if (!r) break; rep.push(r); }
    if (TK.dlGroup) for (const q of TK.dlGroup(f, id)) { if (q === id || rep.length > 2) continue; const y = X(q); if (y.city || y.lord || TK.qFull(y) || R.gold < keep + 600) continue; const sn = TK.MAP ? TK.MAP.siteName(q) : q; if (y.pb < N().siteBld.max ? TK.upPb(f, q, 1) === true : y.lv < N().siteLv.max && TK.upLv(f, q, 1) === true) { rep.push(sn + '擴建'); break; } }
    why.push(...W0); }
  /* 城主本人：治安太低先安民；內政＝開發做得最少的；軍事＝操練 → 築防 → 安民 */
  function dlSelf(f, id, x, mil, rep, why) { const hn = x.lord, S = TK.S, R = FS(f).res, rv = TK.reserve ? TK.reserve(f).gold : 0, sec = x.dev.sec, dv = it => { if (x.dev[it] >= TK.devCap(it)) return false; const r = TK.dev(f, id, it, hn, 1); if (r === true) rep.push('開發' + TK.DEV[it][0]); return r === true; };
    if (sec < (mil ? 45 : 60) && dv('sec')) return;
    const G9 = () => { const G = [id].concat((TK.dlGroup ? TK.dlGroup(f, id) : []).filter(q => q !== id)), q = G.filter(z => X(z).def && X(z).def.lv < TK.defCap(z)).sort((a, b) => X(a).def.lv - X(b).def.lv || (b === id) - (a === id))[0]; if (q && R.gold > rv + 1000 && TK.fortify(f, q, 'gold', 500, hn, 1) === true) { rep.push((q === id ? '' : TK.MAP ? TK.MAP.siteName(q) : '') + '築防'); return true; } return false; };
    if (mil) { if (S.t % 3 === 0 && G9()) return; const lv = FS(f).lv, k = TK.heiei(x) ? Object.keys(x.tr).filter(q => x.tr[q] > 0 && lv[q] < TK.lvCap(f, q)).sort((a, b) => lv[a] - lv[b] || x.tr[b] - x.tr[a])[0] : null; if (k && TK.train(f, id, k, hn, 1) === true) { rep.push('操練' + TK.ttName(k)); return; }
      if (G9()) return;
      if (sec < 85 && dv('sec')) return; why.push(!TK.heiei(x) ? '還沒有兵營' : '兵種練到上限，要升兵營'); return; }
    const it = ['agr', 'com', 'sec', 'tec'].filter(q => x.dev[q] < TK.devCap(q)).sort((a, b) => x.dev[a] / TK.devCap(a) - x.dev[b] / TK.devCap(b))[0];   /* 治安滿分 100、其他滿分 1000：比「做到幾成」 */ if (it) { if (!dv(it)) why.push('開發的錢不夠'); } else why.push('開發都滿了'); }
})();
