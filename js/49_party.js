/* ==========================================================================
 * 神諭之地 — 49_party.js
 * 版本    : r3.896.0  (2027-01-03)　修練與天命重新規劃：基礎、進階、輔助、身法、天命各 10 項，舊點數退回，巔峰每級多 1 點技能點；進階頁也有圓圈；跳過鍵只在說話時出現；回到標題的確認畫面修正
 * 舊版    : r3.892.0  (2027-01-02)　障礙物（大石、倒樹）放到 86 張地圖，怪掉的東西、要調查的東西不會被擋住；奧丁大廳、奧林匹斯神殿各 12 位士兵，站崗的擋得住人；奧丁坐上王座、宙斯坐著不再跳動；六位新居民（忒亞、卡利俄佩、蘭之助、阿濱、杜若、荷娘）；第一章赤鬼先打完才輪到其他任務；夥伴不再打空氣；看板任務的地圖分散
 * 舊版    : r3.891.0  (2027-01-02)　擊飛倒地與擊退煙塵；新招改成聚氣、重招改成停頓，地上紅框拿掉；修妖怪排隊不出手
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.884.0  (2027-01-01)　新居民、兩座橋分層、夥伴轉向一條規則、劇情排同一條隊、新台詞、舊圖移到備用分支
 * 說明    : 夥伴：隊伍、跟隨、招式、成長、強化、專長
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            470　47_partner
 *            490　49_party
 *            500　50_party_kit
 *            510　51_party_grow
 *            620　60_pkit2
 *            770　75_partyup
 *            960　97_partner5
 *            980　99_partner6
 *           1530　167_pskill
 * ========================================================================== */

/* ■ 47_partner
 * 說明    : 隱藏王招募（源賴光／建御雷／役小角）：信物蒐集、招募對話、入隊後的地圖閒聊。
 *           ‧ 招募條件：在試煉石擊敗該隱藏王＋集齊三種信物 → 試煉石「邀請入隊」。
 *           ‧ 信物（掉落都看機率，需要反覆挑戰）：
 *             源賴光：童子切之鍔（酒吞童子 15%）／四天王誓紙×4（富士山小頭目每場 50%）／鬼角×12（鬼類妖怪 4%）。
 *             建御雷：布都御魂劍穗（須佐之男 20%）／四神之羽×4（天空浮島小頭目每場 50%）／雷晶×12（雷類妖怪 4%）。
 *             役小角：錫杖之鈴（安倍晴明 20%）／靈石碎片×6（打碎晴明星陣的靈石，每次 1）／前鬼斧刃＋後鬼水瓶（前鬼後鬼戰各 40%）。
 *           ‧ 閒聊：入隊後依「劇情進度（前／中／後期／通關後）」「所在區域」「頭目戰開打」「低血量／清場／升級」等情況發言，並有與其他夥伴的對話。
 * 依賴    : 07_rpg（COMP、keys、comp）、10_banter（G.BANTER）、26_boss（onEnd、start）、05_dialog（G.DLG）。
 */
G.MOD(470, '47_partner', (function () {
  'use strict';
  const R = G.RPG, BT = G.BANTER, B = G.BOSS; if (!R || !BT) return;
  const F = G.FN.flags, K = () => { const d = R.d(); d.keys = d.keys || {}; return d.keys; };
  /* ---------- 信物 ---------- */
  const ITEM = { dojigiri: ['童子切之鍔', 1], seishi: ['四天王誓紙', 4], onikaku: ['鬼角', 12], futsu: ['布都御魂劍穗', 1], shijin: ['四神之羽', 4], raisho: ['雷晶', 12],
    shakujo: ['錫杖之鈴', 1], reiseki: ['靈石碎片', 6], zenkiono: ['前鬼斧刃', 1], gokibin: ['後鬼水瓶', 1] };
  const REC = G.DATA['47_partner'].REC;
  const P = G.PARTNER = { ITEM, REC,
    n: id => K()[id] || 0,
    gain(id, n) { if (!ITEM[id]) return; const k = K(), [nm, need] = ITEM[id]; if ((k[id] || 0) >= need) return; k[id] = Math.min(need, (k[id] || 0) + (n || 1)); G.SAVE.markDirty(); G.UI.toast('獲得信物「' + nm + '」（' + k[id] + '／' + need + '）'); },
    ready: cid => REC[cid].items.every(i => P.n(i) >= ITEM[i][1]),
    joined: cid => !!F()['join_' + cid],
    join(cid, done) { if (P.joined(cid)) return; const r = REC[cid]; G.DLG.start(INVITE[cid], () => { for (const i of r.items) delete K()[i]; F()['join_' + cid] = 1; const d = R.d(); d.comp[cid] = d.comp[cid] || { lv: Math.max(1, d.lv - 3), exp: 0 }; if (G.PARTY) G.PARTY.onJoin(cid); G.SAVE.markDirty(); G.UI.banner(r.n + '　加入了', '隱藏夥伴'); BT.say(cid, LINES[cid].join, true); done && done(); }); } };
  /* 名冊：隱藏夥伴三位 */
  for (const cid in REC) { const r = REC[cid]; R.COMP.push({ id: cid, n: r.n, who: r.who, hidden: '在神社後山試煉石擊敗' + r.n + '，並集齊信物：' + r.items.map(i => ITEM[i][0] + (ITEM[i][1] > 1 ? '×' + ITEM[i][1] : '')).join('、'), d: r.d, sk: r.sk }); }
  BT.extra.push('yorimitsu', 'takemikazuchi', 'enno');

  /* ---------- 掉落 ---------- */
  const chance = p => Math.random() < p;
  B.onEnd = (function (o) { return function (enc) { o && o(enc); const id = enc.id;
    if (id === 'shuten' && chance(0.15)) P.gain('dojigiri');
    if ((id === 'mb_fuji2' || id === 'mb_fuji3') && chance(0.5)) P.gain('seishi');
    if (id === 'susanoo' && chance(0.2)) P.gain('futsu');
    if ((id === 'mb_sky2' || id === 'mb_sky3') && chance(0.5)) P.gain('shijin');
    if (id === 'seimei' && chance(0.2)) P.gain('shakujo');
    if (id === 'mb_izumo3') { if (chance(0.4)) P.gain('zenkiono'); if (chance(0.4)) P.gain('gokibin'); } }; })(B.onEnd);
  const kill0 = R.onKill.bind(R); R.onKill = function (e) { kill0(e); if (e.bb) return; const t = e.type || '';
    if (/oni/.test(t) && chance(0.04)) P.gain('onikaku'); if (/ikazuchi|raiju/.test(t) && chance(0.04)) P.gain('raisho'); };
  /* 頭目戰開打：夥伴喊一句 */
  const start0 = B.start; B.start = function (id, o) { const enc = start0(id, o); if (enc) setTimeout(() => BT.trigger('boss', true), 1500); return enc; };

  /* ---------- 招募對話 ---------- */
  const AFTER = {   // 擊敗隱藏王後（還沒集齊信物）
    yorimitsu: G.LN('47_partner.1'),
    takemikazuchi: G.LN('47_partner.2'),
    enno: G.LN('47_partner.3') };
  const INVITE = {
    yorimitsu: G.LN('47_partner.4'),
    takemikazuchi: G.LN('47_partner.5'),
    enno: G.LN('47_partner.6') };

  /* ---------- 地圖閒聊 ---------- */
  const LINES = G.DATA['47_partner'].LINES;
  Object.assign(BT.L, LINES);
  /* 原有夥伴：補頭目戰台詞與劇情進度台詞 */
  const ADD = G.DATA['47_partner'].ADD;
  for (const id in ADD) if (BT.L[id]) { BT.L[id].boss = ADD[id].boss; BT.L[id].stage = ADD[id].stage; }
  /* 夥伴之間 */
  BT.PAIR.push(
    [['yorimitsu', '茨木童子。'], ['ibaraki', '……幹嘛。'], ['yorimitsu', '沒事。只是確認你的手還在。'], ['ibaraki', '你這傢伙……！']],
    [['enno', '白丸、白丸，你是石頭做的，那你會想被摸頭嗎？'], ['shiro', '……可以。一下下。']],
    [['takemikazuchi', '……颯。'], ['hayate', '咦？雷神大人叫我？'], ['takemikazuchi', '箭，很快。'], ['hayate', '……我、我會更快的！']],
    [['enno', '晴明大人說過，修驗者跟陰陽師是死對頭。'], ['kuzuha', '可是你們看起來交情不錯呀。'], ['enno', '那、那是誤會！']],
    [['yorimitsu', '建御雷大人，請指教一劍。'], ['takemikazuchi', '……雷，不手下留情。'], ['yorimitsu', '求之不得。']]);
  /* 擊敗隱藏王的後續 */
  P.after = function (cid) { if (!REC[cid] || P.joined(cid)) return; if (P.ready(cid)) P.join(cid); else G.DLG.start(AFTER[cid]); };
}));

/* ■ 49_party
 * 說明    : 夥伴出戰系統：
 *           ・出戰 2 位（含白丸，可替換）；夥伴實體跟隨、索敵、出招、受傷、倒地與救起。
 *           ・敵人選目標改仇恨值：傷害累積＋距離＋嘲諷，換目標至少隔 3 秒（一般妖怪／頭目共用）。
 *           ・五通道：普攻、自主（自動）、指令（點頭像）、小連攜（主角重擊命中後自動接）、大連攜（連攜條滿後點頭像）。
 *           ・招式資料與事件時點來自素材包（G.PKIT，50_party_kit.js）；圖集第 9 欄已做逐動作比例校正。
 * 依賴    : 03_actors（drawWorld 排序、damageOni、hurtHero）、12_anim、26_boss（頭目目標代理）、07_rpg（夥伴存檔 comp）。
 * 效能    : 索敵每 10 格一次、仇恨每 30 格重算；不在每格建立新陣列（重用 near 暫存）。
 */
G.MOD(490, '49_party', (function () {
  'use strict';
  const ctx = G.ctx, H = G.H, SC = G.SC, A = G.ANIM, TK = 1000 / 60, HH = G.FN.hh;
  const R = () => G.RPG, D = G.FN.rpg, F = G.FN.flags;
  const dist = G.FN.dist16;
  const alive = e => e && e.st !== 'dead' && !(e.delay > 0) && !(e.alpha <= 0);
  const PY = G.PARTY = { list: [], proj: [], zones: [], pend: [], heal: 0, err: 0, lastErr: '', kpi: {} };
  const err = (w, e) => { PY.err++; PY.lastErr = w + ': ' + String(e && e.stack || e).slice(0, 240); };

  /* ---------- 存檔：出戰位與夥伴資料（存在 rpg.comp[id]） ---------- */
  PY.slots = () => { const d = D(); if (!d.party) d.party = F().shiroJoin ? ['shiro', null] : [null, null]; return d.party; };
  PY.joined = id => id === 'shiro' ? !!F().shiroJoin : !!F()['join_' + id] || !!F()['test_' + id];
  PY.data = id => { const d = D(); const c = d.comp[id] || (d.comp[id] = { lv: Math.max(1, d.lv - 3), exp: 0 });
    c.nodes = c.nodes || {}; c.sel = c.sel || {}; c.eq = c.eq || {}; if (c.pts0 === undefined) c.pts0 = 2; return c; };
  PY.setSlot = (i, id) => { const s = PY.slots(); const j = s.indexOf(id); if (id && j >= 0) s[j] = s[i]; s[i] = id; G.SAVE.markDirty(); PY.sync(); };

  /* ---------- 能力值：等級底值×定位倍率＋主角裝備攻擊 30%＋夥伴自己的裝備 ---------- */
  PY.stats = id => { const def = PY.DEF[id], c = PY.data(id), lv = c.lv, S = R().S, hb = 14 + 3 * (D().lv - 1), hh = 120 + 18 * (D().lv - 1);
    const s = { atk: (14 + 3 * (lv - 1)) * def.atkK, def: (4 + 1.5 * (lv - 1)) * def.defK, hp: (120 + 18 * (lv - 1)) * def.hpK, crit: 5, critD: 150 };
    s.atk += Math.max(0, (S ? S.atk : hb) - hb) * 0.6;   /* r3.222.0：跟著主角裝備成長的比例 30% → 60%（沒幫夥伴穿裝備時太弱） */
    s.hp += Math.max(0, (S ? S.hp : hh) - hh) * 0.6;   /* r3.832.0：生命也跟主角裝備成長（後期敵人攻擊拉高，原本挨 3～4 下就倒） */
    let rt = 0; for (const k in c.eq) { const it = c.eq[k]; if (!it) continue; const st = R().itemStats(it); for (const a in st) if (a === 'crit') rt += R().rtPct(st[a], lv); else if (s[a] !== undefined) s[a] += st[a]; }
    s.rtc = rt; s.crit += R().rtDR(rt);   /* r3.832.0：會心點數照夥伴等級換算、遞減（rtc＝遞減前的 %，129 加勾玉時用） */
    { const g = PY.stage(id), k = g >= 3 ? 1.35 : g === 2 ? 1.15 : 1; if (k > 1) { s.atk *= k; s.hp *= k; s.def *= k; } }   /* r3.222.0：外觀升階同時變強（第 2 階 +15%、第 3 階 +35%） */
    if (PY.passive) PY.passive(id, s); return s; };

  /* ---------- 實體 ---------- */
  function unitOf(P) { const def = PY.DEF[P.id]; return A.get(def.unit(P)); }
  const ALT = { walk: ['glide'], run: ['dash', 'glide', 'walk'], hurt: ['hit_light', 'hit_heavy'] };   /* r3.223.0：沒有走／跑動作的夥伴（汐音）改用滑行、衝刺，不再用站姿平移 */
  function rec(P, n) { const u = unitOf(P), def = PY.DEF[P.id]; if (!u) return null; const X = u.act; if (X[def.pre + n]) return X[def.pre + n]; for (const a of ALT[n] || []) if (X[def.pre + a]) return X[def.pre + a]; return null; }
  function play(P, n, loop) { const r = rec(P, n) || rec(P, 'idle'); P.clip = n; P.r = r; P.ms = 0; P.loop = !!loop; }
  PY.rest = () => { for (const P of PY.list) if (!P.cur && !P.air && P.st !== 'down' && (P.clip === 'walk' || P.clip === 'run')) { play(P, 'idle', true); P.mvT = 0; } };   /* 說話、演出開始：站好 */
  function make(id, x, y) { const s = PY.stats(id); return { id, x, y, face: H.face, hp: s.hp, hpMax: s.hp, st: 'follow', cd: {}, ms: 0, t: 0, tg: null, link: 0, down: 0, dmgT: 0, hurtT: 0, wr: 0, stg: PY.stage(id) }; }
  PY.sync = function () {   // 依出戰位建立／移除實體（換場、換位時呼叫）
    const s = PY.slots(), keep = [];
    for (let i = 0; i < Math.min(4, Math.max(2, s.length)); i++) { const id = s[i];   /* 天下爭霸：4 位夥伴可以同時上場 */ if (!id || !PY.joined(id) || !PY.DEF[id] || (PY.away && PY.away[id])) continue;   /* r3.849.0：away＝正在戲裡走，身邊先不出現 */
      let P = PY.list.find(q => q.id === id); if (!P) { P = make(id, H.x - H.face * (40 + i * 30), H.y + 6 + i * 10); PY.load(id); }
      P.slot = i; keep.push(P); }
    /* r3.885.0：神社守城戰——留守的夥伴一起上（163_stay）。gst＝自己守的位置，不跟著主角跑 */
    if (PY.guests) PY.guests.forEach((g, i) => { if (s.includes(g.id) || !PY.joined(g.id) || !PY.DEF[g.id]) return; let P = PY.list.find(q => q.id === g.id); if (!P) { P = make(g.id, g.at ? g.at[0] : g.x, g.at ? g.at[1] : g.y); PY.load(g.id); } P.gst = P.gst || { x: g.x, y: g.y, face: 1, hero: 0 }; P.slot = 2 + i; keep.push(P); });
    PY.list = keep; for (const P of PY.list) if (!P.r) play(P, 'idle', true);
    if (PY.hg && PY.hg.P && !keep.includes(PY.hg.P)) PY.hg = null; PY.zones = PY.zones.filter(Z => !Z.P || keep.includes(Z.P));
  };
  PY.load = id => { const def = PY.DEF[id]; if (!def) return Promise.resolve(); const P = PY.list.find(q => q.id === id);
    return Promise.all([A.load(def.unit(P || { id })), def.fx ? A.load(def.fx).catch(() => {}) : 0]).catch(e => err('load ' + id, e)); };
  PY.stage = id => { const lv = PY.data(id).lv; return lv >= 50 ? 3 : lv >= 25 ? 2 : 1; };   /* r3.222.0：升階改看等級（Lv25／Lv50）；原本看技能點，Lv3 就會換外觀 */

  /* ---------- 仇恨：敵人選目標 ---------- */
  const TH = e => e.th || (e.th = { hero: 0 });
  PY.threat = (e, who, v) => { const t = TH(e); t[who] = (t[who] || 0) + v; };
  PY.targetOf = function (e) {   // 回傳 G.H 或夥伴實體
    const LU = G.QLURE && G.QLURE(e); if (LU) { e.tgO = LU; e.tgT = 30; return LU; }   /* r3.796.0：任務演出（356）要保護的施法者／隊伍 */
    if (!PY.list.length) return H;
    if (!e.bb && !e.boss) { const tp = PY.list.find(P => P.st !== 'down' && P.taunt > 0 && dist(e, P) < 260); if (tp && e.tgO !== tp) { e.tgO = tp; e.tgT = Math.max(e.tgT || 0, tp.taunt); } }   /* r3.289.0：嘲諷中的夥伴在旁邊 → 一般妖怪馬上換目標（原本鎖定主角的要等 3 秒才換） */
    if (e.tgT > 0 && e.tgO && (e.tgO === H || (e.tgO.st !== 'down' && PY.list.includes(e.tgO)))) { e.tgT--; return e.tgO; }
    /* r3.596.0：跟合戰一樣以「距離近」為主、仇恨只加一點分（原本主角輸出高、仇恨大，又要多 20% 才換人 → 幾乎只打主角） */
    const t = TH(e); let best = H, bs = (t.hero || 0) * 0.25 + 400 / (dist(e, H) + 60) * 10;
    for (const P of PY.list) { if (P.st === 'down') continue; const s = ((t[P.id] || 0) * 0.25 + 400 / (dist(e, P) + 60) * 10) * (G.GROW && G.GROW.seek ? G.GROW.seek() : 1) + (P.taunt > 0 && dist(e, P) < 260 ? 1e4 : 0);   /* seek＝掩護 */
      if (s > bs * 1.05) { bs = s; best = P; } }
    for (const k in t) t[k] *= 0.97;   // 每 3 秒衰減（本函式約每 0.5 秒～3 秒呼叫一次）
    e.tgO = best; e.tgT = 180; return best; };

  /* ---------- 夥伴受傷／倒地／救起 ---------- */
  PY.hurt = function (P, atk, srcX, src) { if (P && P.lure) { if (P.onHit) P.onHit(atk, src); else P.hits = (P.hits || 0) + 1; return false; }   /* r3.801.0：onHit＝被打到時自己處理（363 守結界的盟友扣血、結界扣耐久） */   /* r3.796.0：打到任務要保護的施法者／隊伍（356 計數） */ if (!P || P.st === 'down' || P.inv > 0) return false;
    const s = PY.stats(P.id), d = Math.max(1, Math.round(atk * (1 - s.def / (s.def + 60)) * (1 - (P.dr || 0)) * (0.9 + Math.random() * 0.2)));
    P.hp = G.CHEAT && G.CHEAT.on.god ? Math.max(1, P.hp - 1) : P.hp - d; P.inv = 20; P.hurtT = 18; G.NUMS.push({ x: P.x, y: P.y - HH() * PY.DEF[P.id].ratio - 6, v: d, hurt: true, t: 0 }); kpi(P.id, 'taken', d);
    if (P.hp <= 0) { P.hp = 0; P.st = 'down'; P.down = 0; P.rev = 0; play(P, PY.DEF[P.id].downClip, false); P.cur = null; G.UI.toast(PY.DEF[P.id].name + ' 倒下了──靠近可以扶起'); }
    else if (!P.cur) play(P, 'hurt'); return true; };
  function downStep(P) { P.down++; const near = Math.hypot(H.x - P.x, H.y - P.y) < 56, calm = !G.E.some(e => alive(e) && dist(e, P) < 420);
    P.rev = near ? P.rev + 1 : Math.max(0, P.rev - 2);
    const GW = G.GROW, nd = GW && GW.kyuT ? GW.kyuT() : 120; if (P.rev >= nd || (calm && P.down >= 600) || (GW && GW.kyuUp && GW.kyuUp(P))) { P.st = 'follow'; P.hp = Math.round(P.hpMax * (GW && GW.kyuHp ? GW.kyuHp() : 0.3));   /* 救護：扶起時間、扶起後的生命、每場自己站起來一次 */ P.inv = 90; play(P, PY.DEF[P.id].riseClip); P.after = 'idle'; G.UI.toast(PY.DEF[P.id].name + ' 站起來了'); } }

  /* ---------- 傷害：夥伴打妖怪（不吃主角吸血、不產主角氣） ---------- */
  PY.dmg = function (P, e, mult, o) { if (!alive(e)) return; o = o || {}; const s = PY.stats(P.id);
    const nl = PY.nodeMul ? PY.nodeMul(P, o.ch) : 1, m = mult * nl;
    G.damageOni(e, m, !!o.big, false, Object.assign({ party: P, atk: s.atk, crit: s.crit, critD: s.critD }, o.opt || {}));
    PY.threat(e, P.id, s.atk * m * (PY.DEF[P.id].thK || 1)); P.link = Math.min(100, P.link + (o.big ? 8 : 3)); kpi(P.id, 'dmg', s.atk * m); };
  const kpi = (id, k, v) => { const o = PY.kpi[id] || (PY.kpi[id] = {}); o[k] = (o[k] || 0) + v; };
  PY.kpiAdd = kpi;

  /* ---------- 出招：播放片段＋依事件時點結算 ---------- */
  /* 播一段動作（天下爭霸用）：T＝總格數（動作照這個長度播完）、ev＝[{t 毫秒, fn}]、nx＝之後隔幾格再打 */
  PY.play1 = (P, clip, o) => { o = o || {}; const r = rec(P, clip) || rec(P, 'sk_ordinary'); if (!r) return false; P.cur = { sid: 'tk', ch: 'tk', sk: { clip }, ev: o.ev || [], t: 0, fired: 0, tg: P.tg, why: 'tk', T: o.T, nx: o.nx, asp: o.T ? Math.max(0.6, Math.min(3, A.dur(r) / (o.T * TK))) : 1 }; P.r = r; P.clip = clip; P.ms = 0; P.loop = false; P.st = 'cast'; return true; };
  PY.cast = function (P, ch, why) { const kit = G.PKIT && G.PKIT[P.id]; if (!kit) return false; if (PY.tkCast) { const r9 = PY.tkCast(P, ch); if (r9 !== undefined) return r9; }   /* 天下爭霸：普攻三段、招式卡（431） */
    const sid = why !== 'tk' && PY.variant ? PY.variant(P.id, ch) : ch, sk = kit[sid] || kit[ch]; if (!sk) return false;   /* 天下爭霸：用原招（卡名＝原招名），不跟劇情存檔的分支強化 */
    if (sk.can && why !== 'tk' && !sk.can(P)) return false;   /* 天下爭霸玩家按鍵（why='tk'）：不看「主角身邊有敵人」這類本傳條件 */
    const r = rec(P, sk.clip); if (!r) return false;
    // 事件時點：頭目圖集的夥伴版動作若比事件短，等比壓進動作 85% 內；延後段（after）不卡住動作，另排程
    const dur = A.dur(r), main = sk.ev.filter(e => !e.after), last = main.length ? main[main.length - 1].t : 0, k = PY.DEF[P.id].pre && !sk.noFit && last > dur * 0.85 ? dur * 0.85 / last : 1;   // r3.59.0：noFit＝事件照原時點（賴光鎮惡門架勢）
    const ev = main.map(e => k === 1 ? e : Object.assign({}, e, { t: Math.round(e.t * k) }));
    for (const e of sk.ev) if (e.after) PY.pend.push({ P, ev: e, n: Math.round(e.t / TK), c: { sid, ch, sk, tg: P.tg } });
    P.cur = { sid, ch, sk, ev, t: 0, fired: 0, tg: P.tg, why }; P._shn = 0; P.r = r; P.clip = sk.clip; P.ms = 0; P.loop = false; P.st = 'cast';
    if (P.tg && Math.abs(P.tg.x - P.x) > 4) P.face = Math.sign(P.tg.x - P.x);
    if (ch === 'grandCombo' && why !== 'tk' && G.GROW && G.GROW.onGrand) G.GROW.onGrand();   /* 連攜 */
    if (ch !== 'ordinary') { P.say = { t: 70, n: sk.name, sp: ch === 'grandCombo' }; kpi(P.id, 'n_' + sid, 1); } else kpi(P.id, 'n_ordinary', 1);
    return true; };
  function castStep(P) { const c = P.cur; c.t += TK; P.ms += TK * (c.asp || 1);
    const ev = c.ev; while (c.fired < ev.length && ev[c.fired].t <= c.t) { try { if (ev[c.fired].fn) ev[c.fired].fn(P); else { if (G.SFX) G.SFX.allyEv(P, ev[c.fired], c); G.PEV.run(P, ev[c.fired], c); } } catch (x) { err('ev ' + P.id + ' ' + c.sid, x); } c.fired++; }
    const dur = c.T ? c.T * TK : Math.max(A.dur(P.r), (ev.length ? ev[ev.length - 1].t : 0) + 60);
    if (c.t >= dur) { P.cur = null; P.st = 'follow'; play(P, 'idle', true); } }

  /* ---------- 主角重擊命中 → 小連攜；連攜條滿 → 大連攜 ---------- */
  PY.onHeroBig = function (e) { for (const P of PY.list) { if (P.st === 'down' || P.cur || (P.cd.small || 0) > 0) continue;
    P.tg = e; if (PY.cast(P, 'smallCombo', 'hero')) { P.cd.small = PY.cdOf(P, 'smallCombo'); break; } } };
  PY.cdOf = (P, ch) => { const base = { autonomous: 720, command: 1260, smallCombo: 480, grandCombo: 0 }[ch] || 600;
    const kit = G.PKIT[P.id], sid = PY.variant ? PY.variant(P.id, ch) : ch, sk = kit && (kit[sid] || kit[ch]); return Math.round((sk && sk.cd ? sk.cd * 60 : base) * (PY.cdMul ? PY.cdMul(P, ch) : 1)); };

  /* ---------- AI ---------- */
  let tick = 0;
  const anc = P => P.gst || (PY.anchorOf && PY.anchorOf(P)) || H;
  function pickTarget(P) { const def = PY.DEF[P.id], range = def.ranged ? 460 : 380; let best = null, bs = 1e9; const AN = anc(P);
    const ht = H.lastHit && alive(H.lastHit) ? H.lastHit : null;
    for (const e of G.E) { if (!alive(e) || e.hOnly) continue; const d = dist(e, P), dh = dist(e, AN); if (dh > range + 120 && d > range) continue;
      let s = d * 0.6 + dh * 0.4; if (e === ht) s -= 80; if (e.tgO === H) s -= def.guard ? 140 : 40; if (e.boss) s += def.guard ? -60 : 30; if (s < bs) { bs = s; best = e; } }
    return best; }
  /* f＝往哪邊看：數字＝面向那個方向（打架時看敵人）；'walk'＝跟著隊伍走；不給＝看走的方向 */
  function moveTo(P, tx, ty, sp, f) { const dx = tx - P.x, dy = ty - P.y, d = Math.hypot(dx, dy); if (d < 3) return true;
    const k = Math.min(sp, d) / d, nx = P.x + dx * k, ny = P.y + dy * k * 0.8;
    if (G.tryMove(P, nx - P.x, ny - P.y)) P.stk = 0; else if ((P.stk = (P.stk || 0) + 1) > 45 || d > 200) { const q = SC.snap ? SC.snap(tx, ty, 'walk', 80) : null; if (q) { P.x = q[0]; P.y = q[1]; } P.stk = 0; }   /* r3.21.0：沿牆滑開；卡住 0.75 秒就跟到主角旁 */
    if (f === 'walk') G.STAND.head(P, dx, d); else if (f !== undefined ? Math.abs(f) > 12 : Math.abs(dx) > 2) G.STAND.turn(P, f !== undefined ? f : dx, P.tkCtl && f === undefined); return false; }
  // 升階：先沿用舊外觀並背景下載新階，載完才換圖（保留目前動作與進度）；沒有分階的夥伴不受影響
  function stageWatch(P) { const def = PY.DEF[P.id]; if (def.pre) return; const ns = PY.stage(P.id); if (P.stg === ns) return;
    const nu = 'p_' + P.id + '_' + ns; if (A.get(nu)) { P.stg = ns; const r = rec(P, P.clip) || rec(P, 'idle'); if (r) P.r = r; if (P.cur) P.r = rec(P, P.cur.sk.clip) || P.r; return; }
    if (P.ldg !== nu) { P.ldg = nu; A.load(nu).catch(e => { err('stage ' + P.id, e); P.ldg = null; }); } }
  function step(P) {
    P.t++; if (P.inv > 0) P.inv--; if (P.taunt > 0) P.taunt--; if (P.hurtT > 0) P.hurtT--; for (const k in P.cd) if (P.cd[k] > 0) P.cd[k]--;
    if (P.dr && --P.drT <= 0) P.dr = 0;
    const s = PY.stats(P.id), hm = Math.round(P.tks ? P.tks.hp : s.hp); if (P.hpMax !== hm) { const r = P.hp / P.hpMax; P.hpMax = hm; P.hp = Math.round(P.hpMax * r); }
    stageWatch(P);
    if (P.st === 'down') { P.ms += TK; downStep(P); return; }
    if (P.led) { const m = P.led(P); if (m !== false) { const c = m ? 'walk' : 'idle'; if (P.clip !== c || !P.loop) play(P, c, true); P.ms += TK; return; } }   /* r3.847.0：任務演出帶著走（白丸在前面帶路）：led 回傳有沒有在走；false＝照平常跟隨 */
    if (P.air || P._kbT > G.t) { P.ms += TK; return; }   /* 被擊退／震飛：落地前不能行動 */
    if (P.cur) { castStep(P); return; }
    if (P.after && P.ms < A.dur(P.r || {}) ) { P.ms += TK; return; } P.after = null;
    if (P.tkCtl) { const c = P.tkCtl, def = PY.DEF[P.id];   /* r3.824：天下爭霸合戰：玩家操作這位夥伴——按鍵放他自己的招（普攻、自主、指令、小連攜、大連攜），搖桿移動 */
      if (c.k) { const ch = c.k === 1 ? 'ordinary' : c.k; c.k = null; let b = null, bd = 1e9; for (const e of G.E) { if (!alive(e) || e.ally || e.hp <= 0) continue; const d = dist(e, P); if (d < bd) { bd = d; b = e; } }
        if (b && bd < 700) { P.tg = b; G.STAND.turn(P, b.x - P.x, 1); } if (PY.cast(P, ch, 'tk')) return; }
      const mv = Math.hypot(c.vx, c.vy) > 0.15, sp = def.spd * 1.3; if (mv) moveTo(P, P.x + c.vx * 80, P.y + c.vy * 80, sp); loco(P, mv, mv ? sp : 0); return; }
    const AN = anc(P);   /* 天下爭霸合戰：跟著自己的前線點（431 PY.anchorOf），不是跟主角 */
    const def = PY.DEF[P.id], fdx = AN.x - P.x, fd = Math.hypot(fdx, AN.y - P.y);
    if (fd > 520 && AN === H) { P.x = AN.x - AN.face * 50; P.y = AN.y + 8; P.tg = null; }   // 走散太遠：直接回到主角身邊
    if ((P.t + P.slot * 5) % 10 === 0) { if (!alive(P.tg) || dist(P.tg, AN) > 620) P.tg = pickTarget(P); }
    const e = alive(P.tg) && !(PY.tkStay && PY.tkStay(P, P.tg)) ? P.tg : null; let moving = false, sp = def.spd;   /* tkStay（431）：天下爭霸的固守、跟隨、回陣，離站位太遠的敵人不打，先走回去 */
    if (e) {
      // 自主技：情境符合就放
      if (!(P.cd.auto > 0) && PY.cast(P, 'autonomous', 'auto')) { P.cd.auto = PY.cdOf(P, 'autonomous'); return; }
      const want = def.ranged ? def.keep : def.reach * 0.8, dx = e.x - P.x, d = dist(e, P);
      const near = Math.abs(dx) < want * 2.2 + 40, fx9 = near ? dx : undefined;   /* r3.251.0：戰鬥中小幅調位置時面向敵人，不跟著走路方向轉（轉身的規則在 59 turn） */
      const S9 = AN === H ? G.STAND.SPOT(P, e, want * 0.95) : [e.x + (Math.sign(P.x - e.x) || -AN.face) * want * 0.95, e.y + (P.slot ? 10 : -6)], far9 = d > want + 30 || Math.abs(S9[1] - P.y) > 26;
      if (far9) { moving = !moveTo(P, S9[0], S9[1], def.spd, fx9); }
      else if (def.ranged && d < def.keep * 0.55) { sp = def.spd * 0.8; moving = !moveTo(P, P.x + Math.sign(P.x - e.x) * 40, P.y, sp, dx); }
      if (near && !moving && Math.abs(dx) > 12) G.STAND.turn(P, dx);
      if (!far9 && !(def.ranged && d < def.keep * 0.55)) { if (!(P.cd.atk > 0)) { if (PY.cast(P, 'ordinary', 'atk')) P.cd.atk = P.cur && P.cur.nx !== undefined ? P.cur.T + P.cur.nx : def.atkCd; return; } }
    } else {
      if (!(P.cd.auto > 0) && def.autoIdle && PY.cast(P, 'autonomous', 'auto')) { P.cd.auto = PY.cdOf(P, 'autonomous'); return; }
      // 合戰前線點：持續朝新方向 24 格（0.4 秒）才換到另一側（跟著主角的由 59 決定）
      if (P.side === undefined) P.side = -AN.face;
      if (-AN.face !== P.side) { if ((P.sideT = (P.sideT || 0) + 1) > 24) { P.side = -AN.face; P.sideT = 0; } } else P.sideT = 0;
      const q9 = AN === H ? G.STAND.TAIL(P) : G.STAND.around(P, [AN.x + P.side * (def.follow + P.slot * 34), AN.y + 6 + P.slot * 12, 0], AN, 0);   /* 跟著主角走的人一起分配位子（69_stand） */
      const tx = q9[0], ty = q9[1];   /* 換邊怎麼走由 59 around 決定 */
      const fd2 = Math.hypot(tx - P.x, ty - P.y);
      // 遲滯：超過 28 才起步、進 6 以內才停，主角連續移動時不再走停走停
      if ((P.fm && PY.hv > 0.6 && !q9[3]) || (P.fm ? fd2 > 6 : fd2 > 28 * G.STAND.lag(P))) { P.fm = true;
        sp = Math.max(def.spd * 0.6, Math.min(PY.hv * 1.05 + fd2 * 0.04, def.spd * 1.6));
        moving = !moveTo(P, tx, ty, sp, q9[3] ? fdx : 'walk') || (PY.hv > 0.6 && !q9[3]); if (!moving) P.fm = false; }   // 主角還在動：到位也持續跟走，不停下
      else { P.fm = false; if (Math.abs(fdx) > 6) G.STAND.turn(P, fdx); }
    }
    loco(P, moving, sp);
  }
  // 移動動作：跑／走依實際速度（含遲滯），走↔跑切換保留相位；停下至少走滿 10 格才切回待機
  function loco(P, moving, sp) { P.clipT = (P.clipT || 0) + 1;
    if (moving) { P.mvT = 10; const run = P.clip === 'run' ? sp > 1.6 : sp > 2.0, n = run && rec(P, 'run') ? 'run' : 'walk';
      if (P.clip !== n) { const ms = P.ms, was = P.clip === 'walk' || P.clip === 'run'; play(P, n, true); if (was) P.ms = ms; P.clipT = 0; }
      P.ms += TK * Math.max(0.7, Math.min(1.4, sp / (n === 'run' ? 2.1 : 1.2))); return; }
    if ((P.clip === 'walk' || P.clip === 'run') && P.mvT > 0) { P.mvT--; P.ms += TK * 0.7; return; }
    if (P.clip !== 'idle') { play(P, 'idle', true); P.clipT = 0; } P.ms += TK; }
  let hx0 = null, hy0 = 0; PY.hv = 0;
  /* 走掉、收掉的妖怪（說完話離開的山姥、撤退的）只是不在場上，沒有標成倒下：每格先把這種目標清掉，不然夥伴會一直對著空氣打 */
  const gone = e => !!e && e.st !== 'dead' && !G.E.includes(e);
  function lostTg() { if (gone(H.lastHit)) H.lastHit = null; for (const P of PY.list) { if (gone(P.tg)) P.tg = null; if (P.cur && gone(P.cur.tg)) P.cur.tg = null; } for (const q of PY.pend) if (q.c && gone(q.c.tg)) q.c.tg = null; for (const p of PY.proj) if (gone(p.tg)) p.tg = null; }
  PY.step = function () { lostTg(); if (!PY.list.length) { PY.hg = null; PY.armorT = 0; PY.healWin = 0; if (PY.zones.length) PY.zones.length = 0; return; } tick++;   /* r3.277.2：沒有夥伴出戰時，夥伴留下的擋格、霸體、護陣立刻清掉（原本不會倒數，主角一直不掉血） */
    const hv = hx0 === null ? 0 : Math.hypot(H.x - hx0, H.y - hy0); hx0 = H.x; hy0 = H.y; PY.hv = hv > 40 ? 0 : PY.hv * 0.7 + hv * 0.3;   // 主角實際移速（平滑；換場瞬移不算）
    for (const P of PY.list) { try { step(P); } catch (x) { err('step ' + P.id, x); } }
    /* r3.301.0：夥伴自動回血——附近 420 內沒有敵人超過 3 秒：每秒 2%；城鎮／安全區：每秒 10% */
    if (tick % 60 === 0) { const d = G.SC.def || {}, safe = !!(d.safe || d.town); for (const P of PY.list) { if (P.st === 'down' || P.hp >= P.hpMax) continue;
        const calm = !G.E.some(e => alive(e) && !e.wo && dist(e, P) < 420); P._calm = calm ? (P._calm || 0) + 1 : 0;
        if (safe || P._calm >= 3) P.hp = Math.min(P.hpMax, P.hp + P.hpMax * (safe ? 0.10 : 0.02)); } }
    for (let i = PY.pend.length - 1; i >= 0; i--) { const q = PY.pend[i]; if (--q.n > 0) continue; PY.pend.splice(i, 1); if (q.P.st !== 'down' && PY.list.includes(q.P)) try { if (G.SFX) G.SFX.allyEv(q.P, q.ev, q.c); G.PEV.run(q.P, q.ev, q.c); } catch (x) { err('pend', x); } }
    try { G.PEV.stepWorld(); } catch (x) { err('world', x); } };

  /* ---------- 繪製：與角色一起依 y 排序 ---------- */
  PY.add = L => { for (const P of PY.list) L.push({ y: P.y, pa: P }); };
  /* 每一格的大小寫在圖檔資料的第 9 欄（a/p/partners.json、bosses.json、x2_pt.json）：逐格量頭部，跟站姿的頭一樣大；三種外觀、額外動作（x2_pt）、隱藏夥伴都量過。
     這裡不再另外修正（原本的逐動作修正表只在這支生效，站位、天下爭霸沒套到，而且有些動作修過頭）。換新圖集要重量。 */
  PY.draw = function (P) { const u = unitOf(P), def = PY.DEF[P.id]; if (!u || !P.r) return; const s = SC.depth(P.y);
    /* 被打飛、打退：跟主角、妖怪同一套（03 G.KOP／KOD）；正在放招時被重的打退，也先擺受擊 */
    const z = P.air ? P.air.z : 0, dwn = P.st === 'down', kq = G.KOP(P, !!P.air && !dwn, 18 - P.hurtT), kl = P._kbT - P._kb0, ko = dwn ? (P._koD = 0, null) : P.air ? ['hurt', kq] : G.KOD(P) || (g => g === null ? null : ['hurt', g])(kq !== null ? kq : (P.clip === 'hurt' && !P.cur) || (P.cur && P._kbT > G.t && kl > 12) ? G.KOG(P, P.kbv ? Math.abs(P.kbv.x) + Math.abs(P.kbv.y) : 0, G.t - P._kb0, 10) : null);
    const sc = HH() * def.ratio * s / def.refH(P), fr = G.KOR(u, ko, def.pre) || A.frameAt(P.r, P.loop ? P.ms : Math.min(P.ms, A.dur(P.r) - 1)), lf = G.KOR.fl;
    { const w = 14 * s * Math.min(1.3, def.ratio + 0.25); if (G.shE) G.shE(ctx, P.x, P.y, w, w * 0.32); else { ctx.fillStyle = 'rgba(30,20,10,.32)'; ctx.beginPath(); ctx.ellipse(P.x, P.y, w, w * 0.32, 0, 0, 6.283); ctx.fill(); } }
    const a = P.st === 'down' ? 0.85 : P.inv > 0 && P.hurtT > 0 && (G.t >> 2) % 2 ? 0.5 : 1;
    G.TILT(P, z, HH() * def.ratio * s, () => A.draw(u, fr, P.x, P.y - z, sc, ((P.face < 0) !== !!def.flip) !== lf, a));
    /* r3.144.0：招式名改在左上頭像旁的泡泡顯示（PY.hud） */
    if (P.st === 'down' && !(G.TK && G.TK.LIVE && G.TK.LIVE.on) && (P.rev > 0 || Math.hypot(G.H.x - P.x, (G.H.y - P.y) * 1.6) < HH() * 2.2)) { const q = Math.min(1, P.rev / (G.GROW && G.GROW.kyuT ? G.GROW.kyuT() : 120)); G.txt('扶起 ' + Math.round(q * 100) + '%', P.x, P.y - HH() * def.ratio * s - 14, 11, q > 0 ? '#ffe7a8' : '#d8c9b0', 'center'); }
    else if (P.hp < P.hpMax) { const w = 34, y = P.y - HH() * def.ratio * s * 1.05 - 8; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(P.x - w / 2 - 1, y - 1, w + 2, 5); ctx.fillStyle = '#7fd36b'; ctx.fillRect(P.x - w / 2, y, w * P.hp / P.hpMax, 3); } };

  /* ---------- 戰鬥畫面頭像：點＝指令；連攜條滿＝大連攜 ---------- */
  const BTN = [];
  PY.hud = function () { BTN.length = 0; if (G.BUFPOP && G.BUFPOP.on) return;
    if (G.TK && G.TK.LIVE && G.TK.LIVE.on) { for (const P of PY.list) { const S = P.say; if (S && S.t > 0 && S._tk !== S.n + S.t0) { S._tk = S.n + S.t0; if (G.UI) { if (G.UI.bq) G.UI.bq.length = 0; G.UI.ban = null; G.UI.banner((PY.DEF[P.id] || {}).name + '・' + S.n, ''); } } } return; }   /* 天下爭霸合戰：武將頭像在上方頭像列，左邊夥伴頭像不畫；放招名跟其他武將一樣在上方 */
    G.SUMI.party(PY, BTN, bubble); };   /* r3.827.0：水墨夥伴列（437） */
  /* 放招名：夥伴列右邊一筆墨；彈出 0.15 秒、停約 1 秒、淡出 0.3 秒；大連攜＝朱紅、出現時閃一下 */
  function bubble(P, bx, by) { const S = P.say; if (!S || !(S.t > 0)) return; S.t--; const age = 70 - S.t, k = Math.min(1, age / 9), sc = 0.7 + 0.3 * (1 - Math.pow(1 - k, 3)), w = G.SUMI.wd(S.n, 13) + 36; if (G.SUMI.over(bx, by - 12, w, 24)) return;   /* 窄螢幕：血條、橫幅排到夥伴列旁邊時先不畫 */
    ctx.save(); ctx.globalAlpha = Math.min(1, S.t / 18); ctx.translate(bx, by); ctx.scale(sc, sc); if (S.sp && age < 24) { ctx.shadowColor = `rgba(255,214,120,${1 - age / 24})`; ctx.shadowBlur = 16; } G.SUMI.tag(w / 2, 0, S.n, { z: 13, on: S.sp, col: S.sp ? '#FFF6E0' : '#FFD678' }); ctx.restore(); }
  PY.tap = function (p) { for (const b of BTN) { if (p.x < b.x || p.x > b.x + b.w || p.y < b.y || p.y > b.y + b.h) continue; const P = b.P;
      if (P.st === 'down' || P.cur) return true; if (!P.tg || !alive(P.tg)) P.tg = pickTarget(P);
      if (P.link >= 100) { if (PY.cast(P, 'grandCombo', 'tap')) P.link = 0; return true; }
      if ((P.cd.cmd || 0) > 0) { G.UI.toast(PY.DEF[P.id].name + '：指令冷卻中'); return true; }
      if (PY.cast(P, 'command', 'tap')) P.cd.cmd = PY.cdOf(P, 'command'); return true; }
    return false; };

  /* ---------- 換場：重新就位 ---------- */
  PY.enter = function () { PY.proj.length = 0; PY.zones.length = 0; PY.pend.length = 0; PY.sync();
    G.STAND.reset(); PY.list.forEach((P, i) => { const q9 = G.STAND.SLOT(P); P.x = q9[0]; P.y = q9[1]; P.cur = null; P.tg = null; if (!unitOf(P)) A.load(PY.DEF[P.id].unit(P)).catch(e => err('enter ' + P.id, e)); if (P.st !== 'down') { P.st = 'follow'; play(P, 'idle', true); } }); };
}));

/* ■ 50_party_kit
 * 說明    : 8 位夥伴的資料、13 招（五通道＋A/B 路線異式）與事件結算：
 *           ・白丸／颯／葛葉／茨木童子／汐音：招式片段與事件時點取自素材包（p_<id>_<階>：sk_<招>）。
 *           ・源賴光／建御雷／役小角：沿用頭目圖集的夥伴版動作（R／T／E 01–13），特效借用同招的頭目特效（縮小、去預告）。
 *           ・事件種類：近擊 hit、投射 proj、護擋 guard、區域 zone、回復 heal、嘲諷 taunt、自身減傷 self、標記 mark。
 *           ・回復共用 12 秒恢復窗；控制對頭目無效、改加破勢（打擊倍率）。
 * 依賴    : 49_party（G.PARTY）、03_actors（damageOni、FX）、12_anim。
 */
G.MOD(500, '50_party_kit', (function () {
  'use strict';
  const PY = G.PARTY, H = G.H, SC = G.SC, A = G.ANIM, TK = 1000 / 60, HH = G.FN.hh;
  const alive = e => e && e.st !== 'dead' && !(e.delay > 0);
  const dist = G.FN.dist16;
  const ROM = ['', 'i', 'ii', 'iii'];
  /* r3.832.0：護擋對頭目的攻擊改成減傷 60%（小怪照舊整下擋）。頭目招式不帶來源：正在跑的敵人（G.CURFOE）或頭目戰進行中就算頭目 */
  const inTK = () => !!(G.TK && ((G.TK.KZ && G.TK.KZ.on) || (G.TK.LIVE && G.TK.LIVE.on)));   /* 天下爭霸照舊 */
  const isBoss = e => !!(e && (e.boss || e.bb) && !e.ally), encOn = () => !!(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done);
  const byBoss = src => inTK() ? false : src ? isBoss(src) : G.CURFOE ? isBoss(G.CURFOE) : encOn(), bossNear = () => !inTK() && (encOn() || G.E.some(e => isBoss(e) && alive(e)));

  /* ---------- 夥伴定義 ---------- */
  const P5 = (id, o) => Object.assign({ id, pre: '', fx: 'p_' + id + '_fx', unit: P => 'p_' + id + '_' + ((P && P.stg) || PY.stage(id)), refH: P => (PY.K5[id] || {})[ROM[(P && P.stg) || PY.stage(id)]] || 190,   // P.stg＝目前顯示的階段（新階圖載完才切換）
    downClip: 'fall', riseClip: 'rise', face: 'face_' + id }, o);
  const PH = (id, pre, o) => Object.assign({ id, pre: pre + '_', unit: () => 'b_' + id, fx: null, refH: () => { const u = A.get('b_' + id); const f = u && u.act[pre + '_idle'] && u.act[pre + '_idle'].f[0]; return f ? f[5] * (f[8] || 1) : 150; },
    downClip: 'knockdown', riseClip: 'getup', face: 'face_' + id }, o);
  PY.DEF = {
    shiro: P5('shiro', { name: '白丸', pid: 'shiro', role: '坦', ratio: 0.7, hpK: 2.4, atkK: 0.78, defK: 1.6, spd: 2.4, reach: 70, follow: 46, atkCd: 50, guard: 1, thK: 2.2 }),
    hayate: P5('hayate', { name: '颯', pid: 'hayate', role: '遠', ratio: 1.0, hpK: 0.8, atkK: 1.25, defK: 0.8, spd: 2.6, ranged: 1, keep: 230, follow: 64, atkCd: 40 }),
    kuzuha: P5('kuzuha', { name: '葛葉', pid: 'kuzuha', role: '控', ratio: 0.97, hpK: 0.9, atkK: 1.3, defK: 0.9, spd: 2.4, ranged: 1, keep: 190, follow: 56, atkCd: 56, autoIdle: 1 }),
    ibaraki: P5('ibaraki', { name: '茨木童子', pid: 'ibaraki', role: '破', ratio: 1.06, hpK: 1.6, atkK: 1.51, defK: 1.15, spd: 2.5, reach: 80, follow: 52, atkCd: 46, thK: 1.4 }),
    shion: P5('shion', { name: '汐音', pid: 'shion', role: '癒', mz: 0.42, ratio: 0.93, hpK: 0.95, atkK: 0.69, defK: 0.9, spd: 2.3, ranged: 1, keep: 170, follow: 58, atkCd: 60, autoIdle: 1 }),
    yorimitsu: PH('yorimitsu', 'yorimitsu', { name: '源賴光', pid: 'yorimitsu', role: '近', ratio: 1.04, hpK: 1.3, atkK: 1.3, defK: 1.1, spd: 2.6, reach: 84, follow: 54, atkCd: 44, thK: 1.2 }),
    takemikazuchi: PH('takemikazuchi', 'takemikazuchi', { name: '建御雷', pid: 'takemikazuchi', role: '破', ratio: 1.1, hpK: 1.4, atkK: 0.95, defK: 1.15, spd: 2.5, reach: 86, follow: 54, atkCd: 48, thK: 1.2 }),
    enno: PH('enno', 'enno', { name: '役小角', pid: 'enno', role: '控', ratio: 0.96, hpK: 1.0, atkK: 0.69, defK: 0.95, spd: 2.4, ranged: 1, keep: 120, follow: 56, atkCd: 52 })
  };
  for (const id in PY.DEF) if (!PY.DEF[id].reach) PY.DEF[id].reach = 70;

  /* ---------- 招式（ev：t＝毫秒） ---------- */
  const K = G.PKIT = {};
  const sk = (clip, name, ev, o) => Object.assign({ clip, name, ev: ev.sort((a, b) => a.t - b.t) }, o || {});
  const hit = (t, m, o) => Object.assign({ k: 'hit', t, m }, o || {}), proj = (t, m, o) => Object.assign({ k: 'proj', t, m }, o || {});
  const hpLow = p => H.hp / H.hpMax <= p, foesNear = (x, y, r) => G.E.some(e => alive(e) && Math.hypot(e.x - x, (e.y - y) * 1.6) < r);
  /* 白丸：正面守門／鎮地控場 */
  K.shiro = {
    ordinary: sk('sk_ordinary', '踏石抵肩', [hit(125, 0.6, { fx: 'shoulder_contact' })]),
    autonomous: sk('sk_autonomous', '偏門拒入', [hit(333, 1.0, { fx: 'shoulder_contact', kb: 10 })], { can: P => foesNear(H.x, H.y, 140) }),
    command: sk('sk_command', '留門護側', [{ k: 'guard', t: 200, n: 1, dur: 3, fx: 'guard_contact' }, { k: 'taunt', t: 200, r: 200, dur: 2 }], { cd: 18 }),
    smallCombo: sk('sk_smallCombo', '同守一隙', [hit(500, 1.4, { fx: 'shoulder_contact' })]),
    grandCombo: sk('sk_grandCombo', '守約開門', [hit(900, 3.0, { fx: 'heavy_quake', r: 120, n: 4 }), { k: 'guard', t: 1458, n: 1, dur: 3, fx: 'guard_contact' }]),
    A2: sk('sk_A2', '迎矢護肩', [{ k: 'guard', t: 300, n: 1, dur: 4, proj: 1, fx: 'guard_contact' }], { cd: 12 }),
    A3: sk('sk_A3', '仁王留門', [{ k: 'guard', t: 400, n: 2, dur: 3, fx: 'guard_contact', lv5n: 3 }, { k: 'taunt', t: 400, r: 220, dur: 3, max: 3 }], { cd: 22 }),
    A4: sk('sk_A4', '退路相承', [hit(600, 1.2, { fx: 'shoulder_contact' }), { k: 'guard', t: 917, n: 1, dur: 3, proj: 1, fx: 'guard_contact' }]),
    A6: sk('sk_A6', '一夫當關', [hit(1200, 2.6, { fx: 'heavy_quake', r: 130, n: 4 }), { k: 'guard', t: 1708, n: 1, dur: 3, fx: 'guard_contact', lv5n: 2 }]),
    B2: sk('sk_B2', '偏門雙拒', [hit(708, 1.0, { fx: 'shoulder_contact', n: 2, kb: 14 })], { cd: 12, can: P => foesNear(P.x, P.y, 140) }),
    B3: sk('sk_B3', '石爪鎮步', [hit(458, 1.6, { fx: 'claw_rift', r: 150, n: 3, stun: 36, lane: 1 })], { cd: 20 }),
    B4: sk('sk_B4', '裂隙合擊', [hit(458, 1.4, { fx: 'claw_rift', r: 170, n: 3, lane: 1 })]),
    B6: sk('sk_B6', '石門崩陣', [hit(1208, 2.6, { fx: 'heavy_quake', r: 150, n: 3, kb: 16, stun: 30, lv5n: 5 })])
  };
  /* 颯：風讀射線 */
  K.hayate = {
    ordinary: sk('sk_ordinary', '辨風一矢', [proj(333, 0.6, { fx: 'light_arrow', hitFx: 'arrow_hit', read: 1 })]),
    autonomous: sk('sk_autonomous', '斜羽截步', [proj(417, 0.9, { fx: 'light_arrow', hitFx: 'arrow_hit', slow: 0.2, slowT: 2 })]),
    command: sk('sk_command', '空隙標線', [{ k: 'mark', t: 375, fx: 'read_mark', dur: 6 }, proj(700, 1.6, { fx: 'heavy_arrow', hitFx: 'arrow_hit', useRead: 1 })], { cd: 18 }),
    smallCombo: sk('sk_smallCombo', '穿隙應弦', [proj(167, 1.4, { fx: 'light_arrow', hitFx: 'arrow_hit' })]),
    grandCombo: sk('sk_grandCombo', '同向破雲', [proj(708, 4.0, { fx: 'heavy_arrow', hitFx: 'arrow_hit', pierce: 3, useRead: 1 })]),
    A2: sk('sk_A2', '追隙一矢', [proj(333, 1.1, { fx: 'light_arrow', hitFx: 'arrow_hit' })], { cd: 12 }),
    A3: sk('sk_A3', '穿雲定矢', [proj(708, 2.6, { fx: 'heavy_arrow', hitFx: 'arrow_hit', useRead: 1, pierce: 2 })], { cd: 18 }),
    A4: sk('sk_A4', '破雲追射', [proj(333, 0.75, { fx: 'light_arrow', hitFx: 'arrow_hit' }), proj(708, 0.75, { fx: 'light_arrow', hitFx: 'arrow_hit' })]),
    A6: sk('sk_A6', '一線天穿', [proj(333, 0.8, { fx: 'light_arrow', hitFx: 'arrow_hit' }), proj(708, 0.8, { fx: 'light_arrow', hitFx: 'arrow_hit' }), proj(1542, 2.4, { fx: 'heavy_arrow', hitFx: 'arrow_hit', pierce: 3, useRead: 1, lv5x: 1 })]),
    B2: sk('sk_B2', '截羽緩行', [proj(417, 0.8, { fx: 'light_arrow', hitFx: 'arrow_hit', slow: 0.2, slowT: 2 })], { cd: 12 }),
    B3: sk('sk_B3', '回風牽線', [proj(375, 1.1, { fx: 'light_arrow', hitFx: 'arrow_hit', pull: 40, n: 2 }), { k: 'zone', t: 400, z: 'tether', fx: 'wind_tether', dur: 0.6 }], { cd: 20 }),
    B4: sk('sk_B4', '弦返護路', [proj(208, 0.7, { fx: 'light_arrow', hitFx: 'arrow_hit', kb: 12, dy: -18 }), proj(500, 0.7, { fx: 'light_arrow', hitFx: 'arrow_hit', kb: 12, dy: 18 })]),
    B6: sk('sk_B6', '四羽封徑', [125, 292, 458, 667].map((t, i) => proj(t, 0.85, { fx: 'light_arrow', hitFx: 'arrow_hit', dy: (i - 1.5) * 16 })).concat([{ k: 'zone', t: 700, z: 'lane', fx: 'wind_lane', dur: 4, slow: 0.25, r: 110 }]))
  };
  /* 葛葉：印位、淨化、封步 */
  K.kuzuha = {
    ordinary: sk('sk_ordinary', '折紙點印', [proj(500, 0.6, { fx: 'paper_bolt', hitFx: 'seal_hit' })]),
    autonomous: sk('sk_autonomous', '止污小封', [{ k: 'cleanse', t: 542, fx: 'cleanse' }], { can: P => PY.debuffed() || foesNear(H.x, H.y, 160) }),
    command: sk('sk_command', '自選印位', [{ k: 'zone', t: 625, z: 'ward', fx: 'guard_ward', dur: 4, dr: 0.15, r: 70 }], { cd: 20 }),
    smallCombo: sk('sk_smallCombo', '印隙照刃', [hit(125, 1.3, { fx: 'seal_hit', ranged: 1 })]),
    grandCombo: sk('sk_grandCombo', '同證留白', [hit(600, 2.6, { fx: 'seal_hit', ranged: 1, r: 120, n: 4 }), { k: 'zone', t: 1083, z: 'ward', fx: 'guard_ward', dur: 4, dr: 0.2, r: 80 }]),
    A2: sk('sk_A2', '清祓一葉', [{ k: 'cleanse', t: 292, fx: 'cleanse' }], { cd: 18, can: P => PY.debuffed() || foesNear(H.x, H.y, 160) }),
    A3: sk('sk_A3', '兩儀護印', [{ k: 'zone', t: 625, z: 'ward', fx: 'guard_ward', dur: 4, dr: 0.2, r: 76, once: 1 }], { cd: 22 }),
    A4: sk('sk_A4', '祓印照刃', [hit(200, 1.1, { fx: 'seal_hit', ranged: 1 }), { k: 'cleanse', t: 375, fx: 'cleanse' }]),
    A6: sk('sk_A6', '神樂守界', [hit(792, 2.0, { fx: 'seal_hit', ranged: 1, r: 120, n: 4 }), { k: 'cleanse', t: 900, fx: 'cleanse' }, { k: 'zone', t: 1083, z: 'ward', fx: 'guard_ward', dur: 3, dr: 0.25, r: 80 }]),
    B2: sk('sk_B2', '縛足紙環', [proj(500, 0.6, { fx: 'paper_bolt', hitFx: 'bind_ring', root: 48 })], { cd: 14 }),
    B3: sk('sk_B3', '封步印位', [{ k: 'zone', t: 625, z: 'bind', fx: 'bind_ward', dur: 4, root: 48, r: 80, max: 3, atTarget: 1 }], { cd: 22 }),
    B4: sk('sk_B4', '封術合刃', [hit(375, 1.3, { fx: 'seal_hit', ranged: 1, stun: 30 })]),
    B6: sk('sk_B6', '六方封界', [{ k: 'zone', t: 1542, z: 'bind', fx: 'sixfold', dur: 2, root: 48, r: 120, max: 3, atTarget: 1, m: 2.6 }])
  };
  /* 茨木童子：鬼勢重拳／炎鬼 */
  K.ibaraki = {
    ordinary: sk('sk_ordinary', '肩進短打', [hit(458, 0.7, { fx: 'body_hit', oni: 1 })]),
    autonomous: sk('sk_autonomous', '止進重踏', [hit(250, 1.0, { fx: 'stomp_dust', r: 100, n: 2, stun: 12, ground: 1 })], { can: P => foesNear(P.x, P.y, 110) }),
    command: sk('sk_command', '回肩破守', [hit(708, 2.4, { fx: 'heavy_hit', useOni: 1, big: 1 })], { cd: 20 }),
    smallCombo: sk('sk_smallCombo', '承刃落肩', [hit(208, 1.5, { fx: 'body_hit' })]),
    grandCombo: sk('sk_grandCombo', '有界共擔', [hit(417, 4.0, { fx: 'heavy_hit', big: 1, r: 110, n: 3 })]),
    A2: sk('sk_A2', '炎腕進擊', [hit(417, 1.0, { fx: 'flame_contact', burn: 3 })], { cd: 14 }),
    A3: sk('sk_A3', '灼腕破城', [hit(708, 2.8, { fx: 'heavy_hit', fx2: 'flame_contact', useOni: 1, big: 1, ign: 20 })], { cd: 22 }),
    A4: sk('sk_A4', '烙印合拳', [hit(167, 1.3, { fx: 'flame_contact', burn: 2 })]),
    A6: sk('sk_A6', '羅生炎崩', [hit(417, 1.0, { fx: 'flame_rise', anchor: 'up' }), hit(1000, 1.0, { fx: 'flame_contact' }), hit(1833, 2.2, { fx: 'flame_drop', big: 1, r: 110, n: 3, anchor: 'ground' })]),
    B2: sk('sk_B2', '截身重踏', [hit(375, 0.9, { fx: 'stomp_dust', r: 100, n: 2, stun: 14, ground: 1 })], { cd: 12, can: P => foesNear(P.x, P.y, 110) }),
    B3: sk('sk_B3', '鬼腕截陣', [{ k: 'self', t: 333, dr: 0.5, dur: 0.8, fx: 'guard_brace' }, hit(1292, 1.8, { fx: 'body_hit', useOni: 1 })], { cd: 22 }),
    B4: sk('sk_B4', '攔肩護撤', [hit(250, 1.3, { fx: 'physical_sweep', kb: 18 })]),
    B6: sk('sk_B6', '羅門護撤', [{ k: 'self', t: 333, dr: 0.2, dur: 2, fx: 'guard_brace' }, hit(750, 2.8, { fx: 'physical_sweep', r: 120, n: 4, kb: 16 })])
  };
  /* 汐音：主音＋餘音治療／霜潮 */
  const heal = (t, pct, fx, o) => Object.assign({ k: 'heal', t, pct, fx }, o || {});
  K.shion = {
    ordinary: sk('sk_ordinary', '貝音短波', [proj(375, 0.6, { fx: 'water_wave', hitFx: 'water_hit' })]),
    autonomous: sk('sk_autonomous', '短息照護', [heal(375, 2, 'heal_main', { win: 1 }), heal(2375, 2, 'heal_echo', { echo: 1 })], { can: P => hpLow(0.8) && PY.canHeal() }),
    command: sk('sk_command', '留潮一息', [heal(375, 3, 'heal_main', { win: 1 }), heal(2375, 3, 'heal_echo', { echo: 1 })], { cd: 25, can: P => PY.canHeal() }),
    smallCombo: sk('sk_smallCombo', '應潮合拍', [proj(250, 1.3, { fx: 'water_wave', hitFx: 'water_hit', n: 2 })]),
    grandCombo: sk('sk_grandCombo', '往來同歌', [proj(300, 2.6, { fx: 'water_wave', hitFx: 'water_hit', pierce: 3 }), heal(375, 2, 'heal_main'), heal(2375, 2, 'heal_echo', { echo: 1 })]),
    A2: sk('sk_A2', '潮息小曲', [heal(375, 4, 'heal_main', { win: 1 }), heal(1875, 2, 'heal_echo', { echo: 1 })], { cd: 24, can: P => hpLow(0.6) && PY.canHeal() }),
    A3: sk('sk_A3', '還潮清歌', [heal(375, 6, 'heal_main', { win: 1 }), heal(1875, 4, 'heal_echo', { echo: 1 })], { cd: 25, can: P => PY.canHeal() }),
    A4: sk('sk_A4', '暖潮合拍', [proj(250, 1.0, { fx: 'water_wave', hitFx: 'water_hit' }), heal(250, 2, 'heal_main'), heal(1750, 1, 'heal_echo', { echo: 1 })]),
    A6: sk('sk_A6', '海月返潮', [proj(300, 2.0, { fx: 'water_wave', hitFx: 'water_hit', pierce: 3 }), heal(375, 4, 'heal_main'), heal(1875, 4, 'heal_echo', { echo: 1, lv5x: 1 })]),
    B2: sk('sk_B2', '霜音短波', [proj(375, 0.8, { fx: 'cold_wave', hitFx: 'water_hit', slow: 0.25, slowT: 2 })], { cd: 12 }),
    B3: sk('sk_B3', '潮環凍步', [{ k: 'zone', t: 500, z: 'frost', fx: 'frost_ring', dur: 2, slow: 0.25, r: 90, max: 2, atTarget: 1, freeze: 36, freezeFx: 'freeze_snap' }], { cd: 22 }),
    B4: sk('sk_B4', '逆潮合拍', [proj(375, 1.3, { fx: 'water_wave', hitFx: 'water_hit', kb: 14, n: 2 })]),
    B6: sk('sk_B6', '冰潮鳴奏', [{ k: 'zone', t: 500, z: 'frost', fx: 'ice_tide', dur: 3, slow: 0.3, r: 130, max: 3, atTarget: 1, freeze: 36, freezeFx: 'freeze_snap', m: 2.6 }])
  };
  /* 隱藏夥伴：13 招依序＝普攻、自主、指令、小連攜、大連攜、A2、A3、A4、A6、B2、B3、B4、B6 */
  const ORDER = ['ordinary', 'autonomous', 'command', 'smallCombo', 'grandCombo', 'A2', 'A3', 'A4', 'A6', 'B2', 'B3', 'B4', 'B6'];
  const H13 = (L, p) => { const o = {}; L.forEach((s, i) => { const c = p + String(i + 1).padStart(2, '0'); o[ORDER[i]] = Object.assign(s, { clip: c, bfx: 'boss_' + c }); }); return o; };
  const hx = (name, ev, o) => sk('', name, ev, o);
  K.yorimitsu = H13([
    hx('雲切三連', [hit(300, 0.3), hit(560, 0.3), hit(860, 0.45, { fx: 1, mikiri: 1 })]),
    hx('追隙斬', [hit(500, 1.0, { fx: 1, dash: 40 })], { cd: 12 }),
    hx('見切返刃', [{ k: 'self', t: 100, dr: 0.6, dur: 0.6 }, hit(700, 2.2, { fx: 1, big: 1, useMikiri: 1 })], { cd: 20 }),
    hx('同步斷妖', [hit(400, 1.5, { fx: 1 })]),
    hx('童子切・破邪', [hit(1100, 4.0, { fx: 1, big: 1, r: 120, n: 3 })]),
    hx('影步追斬', [hit(500, 1.2, { fx: 1, dash: 60 })], { cd: 14 }),
    hx('童子切・拔斷', [hit(800, 2.8, { fx: 1, big: 1, ign: 20, useMikiri: 1 })], { cd: 22 }),
    hx('雙刃斷惡', [hit(400, 0.6, { fx: 1 }), hit(800, 0.9, { fx: 1 })]),
    hx('童子切・百鬼斷', [hit(500, 0.8, { fx: 1 }), hit(900, 1.2, { fx: 1 }), hit(1400, 2.0, { fx: 1, big: 1, r: 120, n: 3 })]),
    hx('鞘打截進', [hit(400, 0.9, { fx: 1, stun: 24 })], { cd: 12 }),
    hx('守勢返太刀', [{ k: 'self', t: 100, dr: 0.5, dur: 0.6 }, hit(800, 1.8, { fx: 1 })], { cd: 22 }),
    hx('斷追護撤', [hit(400, 1.3, { fx: 1, kb: 16 })]),
    hx('童子切・鎮惡門', [hit(700, 3.2, { fx: 1, big: 1, r: 120, n: 3 }), hit(2000, 0.8, { fx: 1 })])], 'R');
  K.takemikazuchi = H13([
    hx('布都三劍', [hit(300, 0.3), hit(560, 0.3), hit(860, 0.45, { fx: 1, charge: 1 })]),
    hx('雷步截影', [hit(500, 1.0, { fx: 1, dash: 50 })], { cd: 12 }),
    hx('天雷直貫', [hit(800, 2.4, { fx: 1, big: 1, lane: 1, r: 220, n: 4, useCharge: 1 })], { cd: 20 }),
    hx('同刃落雷', [hit(500, 1.5, { fx: 1, ranged: 1 })]),
    hx('神降・建御雷', [hit(1200, 4.0, { fx: 1, big: 1, r: 140, n: 4, ranged: 1 })]),
    hx('霹靂追刃', [hit(500, 1.2, { fx: 1, dash: 60 })], { cd: 14 }),
    hx('布都雷貫', [hit(700, 1.4, { fx: 1, lane: 1, r: 220, n: 4 }), hit(1000, 1.4, { fx: 1, ranged: 1, useCharge: 1 })], { cd: 22 }),
    hx('斷空雙雷', [hit(450, 0.6, { fx: 1, ranged: 1 }), hit(900, 0.9, { fx: 1, ranged: 1 })]),
    hx('雷神・一劍天斷', [hit(1500, 4.0, { fx: 1, big: 1, r: 150, n: 4, ranged: 1 })]),
    hx('震足回雷', [hit(400, 0.9, { fx: 1, r: 110, n: 2, stun: 15 })], { cd: 12 }),
    hx('雷鼓定界', [hit(500, 0.6, { fx: 1, ranged: 1, r: 90, n: 3, stun: 24 }), hit(900, 0.6, { ranged: 1, r: 90, n: 3 }), hit(1300, 0.6, { ranged: 1, r: 90, n: 3 })], { cd: 22 }),
    hx('震雷合圍', [hit(450, 1.3, { fx: 1, ranged: 1, r: 110, n: 3 })]),
    hx('神降・鳴雷天網', [hit(700, 1.1, { fx: 1, ranged: 1, r: 140, n: 4, stun: 24 }), hit(1500, 1.1, { ranged: 1, r: 140, n: 4 }), hit(2300, 1.1, { ranged: 1, r: 140, n: 4 })])], 'T');
  K.enno = H13([
    hx('行腳三杖', [hit(300, 0.3, { ranged: 1 }), hit(560, 0.3, { ranged: 1 }), hit(860, 0.45, { fx: 1, ranged: 1 })]),
    hx('錫環牽步', [proj(500, 0.9, { spr: 'ao_glide', hitFx: 'aka_strike', kb: 12 })], { cd: 12 }),
    hx('役靈點脈', [proj(600, 1.7, { spr: 'ao_glide', hitFx: 'aka_strike' }), hit(4600, 0.7, { ranged: 1, after: 1 })], { cd: 20 }),
    hx('同步踏歌', [hit(400, 0.7, { fx: 1, ranged: 1 }), proj(700, 0.8, { spr: 'ao_glide', hitFx: 'aka_strike' })]),
    hx('神通・役靈同行', [hit(900, 2.0, { fx: 1, ranged: 1, lane: 1, r: 240, n: 5 }), hit(1300, 2.0, { ranged: 1, lane: 1, r: 240, n: 5 })]),
    hx('朱行逐影', [proj(500, 1.2, { spr: 'ao_glide', hitFx: 'aka_strike' })], { cd: 14 }),
    hx('役靈穿霞', [proj(700, 2.0, { spr: 'ao_glide', hitFx: 'aka_strike' }), hit(4700, 0.8, { ranged: 1, after: 1 })], { cd: 22 }),
    hx('雙響合杖', [hit(400, 0.6, { fx: 1, ranged: 1 }), proj(800, 0.9, { spr: 'ao_glide', hitFx: 'aka_strike' })]),
    hx('神通・兩界渡', [hit(900, 2.0, { fx: 1, ranged: 1, r: 140, n: 4 }), hit(1500, 2.0, { ranged: 1, r: 140, n: 4 })]),
    hx('風鈴退步', [{ k: 'self', t: 100, dash: -40, dr: 0.2, dur: 0.5 }, hit(500, 0.9, { fx: 1, stun: 24, ranged: 1 })], { cd: 12 }),
    hx('行法・回風路', [{ k: 'zone', t: 600, z: 'haste', dur: 3, r: 90, atHero: 1 }], { cd: 22 }),
    hx('留步合杖', [hit(450, 1.2, { fx: 1, ranged: 1 }), { k: 'armor', t: 450, dur: 2 }]),
    hx('神通・山行護陣', [hit(800, 2.4, { fx: 1, ranged: 1, r: 140, n: 4 }), { k: 'armor', t: 800, dur: 3 }])], 'E');
  /* r3.575.0：擊退（kb）／擊飛（up，身高倍）補強。陣列＝該招第 i 個「打擊或投射」事件；只填有的欄位，原本就有 kb 的在 control 裡整體 ×1.8 */
  const KBUP = G.DATA['50_party_kit'].KBUP;
  for (const id in KBUP) for (const ch in KBUP[id]) { const sk0 = K[id] && K[id][ch]; if (!sk0) continue; const L = (sk0.ev || sk0.evs || []).filter(v => v.k === 'hit' || v.k === 'proj');
    KBUP[id][ch].forEach((o, i) => { if (L[i]) for (const q in o) if (!(q in L[i])) L[i][q] = o[q]; }); }

  /* ---------- 事件結算 ---------- */
  const fxSpawn = (P, name, x, y, face, k) => { if (PY.nofx && PY.nofx(P, name)) return; const def = PY.DEF[P.id]; let u, r;
    if (def.fx) { u = A.get(def.fx); r = u && u.fx[name]; } else { u = A.get(def.unit(P)); r = u && u.act[def.pre + name]; }
    if (!r) return; const s = G.HERO_H * def.ratio * SC.depth(y) / def.refH(P) * (k || 1);
    G.FX.push({ k: 'spr', u: u.key, r, x, y, face: face || P.face, s: s * 1.1 * 130 / G.HERO_H, glow: 0.4, t: 0, life: Math.max(8, Math.round(A.dur(r) / TK)) }); };
  PY.fxSpawn = fxSpawn;
  const targets = (P, o, cx, cy) => { const n = o.n || 1, r = o.r || 0, L = [];
    if (!r) { const e = alive(P.tg) ? P.tg : null; if (e && (o.ranged || dist(e, P) < PY.DEF[P.id].reach + 46)) L.push(e); return L; }
    for (const e of G.E) { if (!alive(e)) continue; const ok = o.lane ? Math.abs(e.y - P.y) < 34 && (e.x - P.x) * P.face > -10 && Math.abs(e.x - P.x) < r : Math.hypot(e.x - cx, (e.y - cy) * 1.6) < r; if (ok) L.push(e); }
    L.sort((a, b) => dist(a, P) - dist(b, P)); return L.slice(0, n); };
  const lv5 = (P, sid) => PY.nodeLv && PY.nodeLv(P.id, sid) >= 5;
  const control = (e, o) => { if (e.boss || e.bb) { e.brk = (e.brk || 0) + 1; return; }
    if (o.stun) e.stun = Math.max(e.stun || 0, o.stun); if (o.root) e.stun = Math.max(e.stun || 0, o.root);
    if (o.slow) { e.db = e.db || {}; e.db.slow = Math.max(e.db.slow || 0, 1); e.slowT = Math.max(e.slowT || 0, (o.slowT || 2) * 60); }
    if (o.kb) e.kb = (e.kb || 0) + Math.sign(e.x - H.x || 1) * o.kb * 0.72;   /* r3.575.0：夥伴擊退 ×1.8 */
    if (o.up && G.KT && G.KT.lift && !(e.lz > 0)) { G.KT.lift(e, o.up); e._lfA = 0; e._lfP = G.t; }   /* r3.575.0：擊飛（浮空） */
    if (o.burn) e.burn = { n: o.burn, t: 60 }; };
  PY.debuffed = () => !!(G.BUFF && G.BUFF.debuffed && G.BUFF.debuffed());
  /* r3.596.0：補血對象＝主角與在場夥伴中血量比例最低者（同一格內固定，特效與數字都對同一人） */
  let HTC = null; PY.healTarget = () => { if (HTC && HTC.t === G.t) return HTC.o; let b = H, br = H.hp / H.hpMax; for (const Q of PY.list) { if (!Q || Q.st === 'down' || !(Q.hp > 0) || !Q.hpMax) continue; const r = Q.hp / Q.hpMax; if (r < br - 0.001) { br = r; b = Q; } } HTC = { t: G.t, o: b }; return b; };
  PY.canHeal = () => !(PY.healWin > 0) && PY.lowRatio() < 1;   // lowRatio 在 60
  const RUN = {
    hit(P, ev, c) { const e0 = alive(c.tg) ? c.tg : P.tg, def = PY.DEF[P.id];
      const cx = ev.ranged && e0 ? e0.x : P.x + P.face * (ev.r ? ev.r * 0.4 : def.reach * 0.6), cy = ev.ranged && e0 ? e0.y : P.y;
      if (ev.dash) { const nx = P.x + P.face * ev.dash; if (SC.walkable(nx, P.y)) P.x = nx; }
      let n = ev.n || 1; if (ev.lv5n && lv5(P, c.sid)) n = ev.lv5n;
      const L = targets(P, Object.assign({}, ev, { n }), cx, cy); let m = ev.m;
      if (ev.useOni && P.oni >= 3) { m *= 1.5; P.oni = 0; } if (ev.useMikiri && P.mikiri) { m *= ev.mkK || 1.4; P.mikiri = 0; } if (ev.useCharge && P.charge >= 3) { m *= ev.chK || 1.5; P.charge = 0; }
      for (const e of L) { const by = e.boss || e.bb ? (e.brk ? 1.15 : 1) : 1; PY.dmg(P, e, m * by / Math.max(1, Math.sqrt(L.length)), { ch: c.ch, big: ev.big, opt: ev.ign || ev.fc ? Object.assign({}, ev.ign ? { ign: ev.ign } : {}, ev.fc ? { crit: 100 } : {}) : null }); control(e, ev);
        if (ev.oni) P.oni = Math.min(3, (P.oni || 0) + 1); if (ev.mikiri) P.mikiri = 1; if (ev.charge) P.charge = Math.min(3, (P.charge || 0) + 1); }
      const fe = L[0] || e0, ax = fe ? fe.x : cx, ay = fe ? fe.y : cy, up = ev.anchor === 'ground' ? 0 : ev.anchor === 'up' ? 0.75 : 0.5;
      if (ev.fx && (L.length || ev.r)) { const nm = typeof ev.fx === 'string' ? ev.fx : c.sk.bfx; fxSpawn(P, nm, ev.ground ? P.x + P.face * 30 : ax, (ev.ground ? P.y : ay) - (ev.ground ? 0 : HH() * up * SC.depth(ay)), P.face, typeof ev.fx === 'string' ? 1 : 0.85); }   /* r3.575.0：隱藏夥伴自帶招式特效 0.6 → 0.85（原本太小） */
      if (ev.fx2 && L.length) fxSpawn(P, ev.fx2, ax, ay - HH() * 0.5, P.face);
      if (L.length) G.SC.shake = Math.max(G.SC.shake, ev.big ? 5 : 2); },
    proj(P, ev, c) { const e = alive(c.tg) ? c.tg : P.tg; if (!e && !ev.pierce) return; const def = PY.DEF[P.id], s = SC.depth(P.y);
      const sx = P.x + P.face * HH() * def.ratio * 0.35, sy = P.y - HH() * def.ratio * s * (def.mz || 0.58) + (ev.dy || 0) * 0.3;
      const tx = e ? e.x : P.x + P.face * 400; let m = ev.m; if (ev.useRead && P.read >= 3) { m *= 1.5; P.read = 0; }
      P._shn = (P._shn || 0) + 1; if (G.SFX) G.SFX.allyShot(P, ev, c.sid, P._shn - 1);
      PY.proj.push({ P, ch: c.ch, sid: c.sid, ev, m, x: sx, y: sy, gy: P.y + (ev.dy || 0) * 0.2, vx: Math.sign(tx - sx || P.face) * 9, tg: e, life: 70, hit: new Set(), face: Math.sign(tx - sx || P.face) });
      if (ev.lv5x && lv5(P, c.sid)) PY.proj.push(Object.assign({}, PY.proj[PY.proj.length - 1], { y: sy - 10, hit: new Set(), life: 76 })); },
    /* r3.832.0：頭目戰中，白丸自己放的護衛至少隔 15 秒才再蓋一次（原本輪流續盾，9 成時間都有）；玩家點頭像下的指令不受限，但一樣重算 15 秒。沒有頭目時照舊 */
    guard(P, ev, c) { if (P.id === 'shiro' && bossNear()) { const left = (PY.hgLock || 0) - G.t; if (left > 0 && left <= 900 && !(c && c.why === 'tap')) return; PY.hgLock = G.t + 900; }
      let n = ev.n; if (ev.lv5n && lv5(P, c.sid)) n = ev.lv5n; PY.hg = { n, t: Math.round(ev.dur * 60), proj: ev.proj, P, fx: ev.fx }; P.taunt = Math.max(P.taunt || 0, 30); },
    taunt(P, ev) { P.taunt = Math.round(ev.dur * 60); let k = 0; for (const e of G.E) if (alive(e) && !e.boss && !e.bb && dist(e, P) < ev.r && (!ev.max || k++ < ev.max)) { e.tgO = P; e.tgT = P.taunt; } },
    mark(P, ev, c) { const e = alive(c.tg) ? c.tg : P.tg; if (!e) return; P.read = 3; e.mk = 360; fxSpawn(P, ev.fx, e.x, e.y - HH() * 0.9, 1, 0.8); },
    self(P, ev) { P.dr = ev.dr || 0; P.drT = Math.round((ev.dur || 1) * 60); if (ev.dash) { const nx = P.x + P.face * ev.dash; if (SC.walkable(nx, P.y)) P.x = nx; } if (ev.fx) fxSpawn(P, ev.fx, P.x + P.face * 16, P.y - HH() * 0.5, P.face); },
    armor(P, ev) { PY.armorT = Math.round(ev.dur * 60); },
    cleanse(P, ev) { if (PY.debuffed() && G.BUFF.cleanse) G.BUFF.cleanse(1); else PY.zones.push({ P, z: 'ward', x: H.x, y: H.y, r: 70, t: 0, life: 150, ev: { dr: 0.1, once: 1 }, hits: new Set() });   // 主角沒有異常：改給 2.5 秒一次 10% 減傷
      fxSpawn(P, ev.fx, H.x, H.y - HH() * 0.5, 1); PY.kpiAdd(P.id, 'cleanse', 1); },
    heal(P, ev, c) { if (ev.win) PY.healWin = 720; const T = PY.healTarget(), base = T === H ? H.hpMax : T.hpMax, amt = Math.round(base * ev.pct / 100 * (PY.nodeMul ? PY.nodeMul(P, c.ch) : 1)), h0 = T.hp;   /* r3.596.0：補「主角＋夥伴裡血量比例最低」的那位 */
      if (P.st === 'down' || (ev.echo && P.hurtT > 0)) return;   // 餘音前受擊：未到的後段取消
      T.hp = Math.min(T.hpMax, T.hp + amt); if (T.hp > h0) G.NUMS.push({ x: T.x, y: T.y - HH() - 10, v: '+' + (T.hp - h0), t: 0, heal: true });
      fxSpawn(P, ev.fx, T.x, T.y - HH() * 0.55 * SC.depth(T.y), 1); PY.kpiAdd(P.id, 'heal', T.hp - h0); },
    zone(P, ev, c) { const e = alive(c.tg) ? c.tg : P.tg; const x = ev.atHero ? H.x : ev.atTarget && e ? e.x : ev.z === 'ward' ? H.x : P.x + P.face * 120, y = ev.atHero ? H.y : ev.atTarget && e ? e.y : ev.z === 'ward' ? H.y : P.y;
      if (ev.z === 'ward' || ev.z === 'bind') { for (let i = PY.zones.length - 1; i >= 0; i--) if (PY.zones[i].P === P && (PY.zones[i].z === 'ward' || PY.zones[i].z === 'bind')) PY.zones.splice(i, 1); }   // 一地一印
      const Z = { P, z: ev.z, x, y, r: ev.r || 90, t: 0, life: Math.round(ev.dur * 60), ev, hits: new Set(), sid: c.sid, ch: c.ch }; PY.zones.push(Z);
      if (ev.fx) fxSpawn(P, ev.fx, x, y, 1, (ev.r || 90) / 90);
      if (ev.m) for (const t of targets(P, { r: ev.r, n: ev.max || 3 }, x, y)) PY.dmg(P, t, ev.m, { ch: c.ch, big: 1 }); }
  };
  G.PEV = {
    run(P, ev, c) { const f = RUN[ev.k]; if (f) f(P, ev, c); },
    stepWorld() {
      if (PY.healWin > 0) PY.healWin--; if (PY.armorT > 0) PY.armorT--; if (PY.hg && --PY.hg.t <= 0) PY.hg = null;
      for (const e of G.E) { if (e.slowT > 0 && --e.slowT <= 0 && e.db) e.db.slow = 0; if (e.mk > 0) e.mk--;
        if (e.burn && alive(e) && --e.burn.t <= 0) { e.burn.n--; e.burn.t = 60; const P = PY.list.find(q => q.id === 'ibaraki'); if (P) PY.dmg(P, e, 0.25, { ch: 'burn' }); if (e.burn.n <= 0) e.burn = null; } }
      for (let i = PY.proj.length - 1; i >= 0; i--) { const p = PY.proj[i]; p.life--;
        if (p.tg && alive(p.tg) && !p.ev.pierce) { const dx = p.tg.x - p.x; p.vx = Math.sign(dx || p.vx) * 9; p.gy += (p.tg.y - p.gy) * 0.2; }
        p.x += p.vx; p.y += (p.gy - HH() * 0.55 * SC.depth(p.gy) - p.y) * 0.25;
        for (const e of G.E) { if (!alive(e) || p.hit.has(e) || Math.abs(e.x - p.x) > 26 || Math.abs(e.y - p.gy) > 30) continue;
          p.hit.add(e); if (G.SFX) G.SFX.allyHit(p); PY.dmg(p.P, e, p.m, { ch: p.ch, opt: p.ev.fc ? { crit: 100 } : null }); control(e, p.ev); if (p.ev.read) p.P.read = Math.min(3, (p.P.read || 0) + (p.P.tg === e ? 1 : 0));
          if (p.ev.pull && !e.boss && !e.bb) e.x += Math.sign(p.P.x - e.x) * p.ev.pull;
          let hd = 0; if (PY.onProjHit) try { hd = PY.onProjHit(p, e); } catch (x) {}   /* r3.601.0：120 接管汐音／役小角命中特效 */
          if (hd) {} else if (p.ev.hitFx) fxSpawn(p.P, p.ev.hitFx, p.x, p.y, p.face, 0.8); else if (p.ev.bfx) fxSpawn(p.P, PY.DEF[p.P.id].fx ? '' : G.PKIT[p.P.id][p.sid].bfx, e.x, e.y - HH() * 0.5, p.face, 0.55);
          if (!p.ev.pierce || p.hit.size > p.ev.pierce) { p.life = 0; break; } }
        if (p.life <= 0 || !SC.walkable(p.x, p.gy) && p.life < 60) PY.proj.splice(i, 1); }
      for (let i = PY.zones.length - 1; i >= 0; i--) { const Z = PY.zones[i]; Z.t++;
        if (Z.z === 'bind' || Z.z === 'frost' || Z.z === 'lane') for (const e of G.E) { if (!alive(e) || Z.hits.size >= (Z.ev.max || 6) && !Z.hits.has(e)) continue;
          const inside = Z.z === 'lane' ? Math.abs(e.y - Z.y) < 40 && Math.abs(e.x - Z.x) < (Z.r * 1.8) : Math.hypot(e.x - Z.x, (e.y - Z.y) * 1.6) < Z.r;
          if (!inside) continue; if (Z.ev.slow) control(e, { slow: Z.ev.slow, slowT: 0.5 });
          if (!Z.hits.has(e)) { Z.hits.add(e); if (Z.ev.root) control(e, { root: Z.ev.root }); if (Z.ev.freeze && e.slowT > 0) { control(e, { stun: Z.ev.freeze }); if (Z.ev.freezeFx) fxSpawn(Z.P, Z.ev.freezeFx, e.x, e.y - HH() * 0.4, 1, 0.8); } } }
        if (Z.z === 'haste' && Math.hypot(H.x - Z.x, (H.y - Z.y) * 1.6) < Z.r && !Z.used) { Z.used = 1; if (G.BUFF && G.BUFF.add) G.BUFF.add('spd', Z.ev.spd || 10, 120); }
        if (Z.t >= Z.life) PY.zones.splice(i, 1); }
    },
    /* 主角受傷前：白丸護擋／葛葉護印／自身減傷 */
    heroTaken(d, src, isProj) { if (PY.hg && PY.hg.n > 0 && (!PY.hg.proj || isProj)) { const g = PY.hg, r = byBoss(src) ? Math.max(1, Math.round(d * 0.4)) : 0; g.n--; fxSpawn(g.P, g.fx, H.x + H.face * 16, H.y - HH() * 0.5, H.face); PY.kpiAdd(g.P.id, 'block', d - r); if (g.n <= 0) PY.hg = null;
        if (r) { PY._a0 = PY.armorT || 0; PY.armorT = Math.max(PY._a0, 2); }   /* 有盾時不會被打斷（原本整下擋掉也不會）；hurtHero 結束就還原（97） */ return r; }
      for (const Z of PY.zones) if (Z.z === 'ward' && Math.hypot(H.x - Z.x, (H.y - Z.y) * 1.6) < Z.r + 10) { const r = Math.round(d * Z.ev.dr); PY.kpiAdd(Z.P.id, 'ward', r); if (Z.ev.once) Z.t = Z.life; return d - r; }
      const sh = PY.list.find(p => p.id === 'shiro' && p.st !== 'down'); if (sh && Math.hypot(H.x - sh.x, H.y - sh.y) < 90) { const r = Math.round(d * 0.15); PY.kpiAdd('shiro', 'share', r); return d - r; }
      return d; },
    drawZones() { const ctx = G.ctx;
      for (const Z of PY.zones) { const a = Math.min(1, Z.t / 10, (Z.life - Z.t) / 20) * 0.5, col = { ward: '255,226,150', bind: '235,90,90', frost: '150,220,255', lane: '170,240,200', haste: '170,240,200', tether: '170,240,200' }[Z.z] || '255,255,255';
        /* r3.104.2：不畫外框線——柔邊漸層貼地＋法陣素材（壓扁貼地、緩慢呼吸） */
        const rx = Z.z === 'lane' ? Z.r * 1.8 : Z.r, ry = Z.z === 'lane' ? 40 : Z.r / 1.6, br = 1 + 0.03 * Math.sin(G.t * 0.07 + Z.x);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(Z.x, Z.y); ctx.scale(1, ry / rx); const g = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx * br);
        g.addColorStop(0, `rgba(${col},${a * 0.05})`); g.addColorStop(0.72, `rgba(${col},${a * 0.2})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx * br, 0, 6.283); ctx.fill(); ctx.restore();
        if (Z.z !== 'lane' && G.VX && G.VX.draw2) G.VX.draw2(ctx, Z.z === 'bind' || Z.z === 'frost' ? 'fx_sigil_onmyo' : 'fx_sigil_shrine', 0, Z.x, Z.y, rx / (G.HERO_H * SC.depth(Z.y)) * 0.9 * br, { add: 1, a: a * 0.55, sy: 0.42 }); } },   // 區域外框：特效播完後仍看得出有效範圍（畫在角色下面）
    drawProj() { const ctx = G.ctx; for (const p of PY.proj) { if (PY.projDraw) { let d = 0; try { d = PY.projDraw(p); } catch (x) {} if (d) continue; }   /* r3.601.0：新版投射物（120） */ const def = PY.DEF[p.P.id]; let u, r;
        if (def.fx) { u = A.get(def.fx); r = u && u.fx[p.ev.fx]; } else if (p.ev.spr) { u = A.get(def.unit(p.P)); r = u && u.act[def.pre + p.ev.spr]; }
        if (u && r) { const fr = A.frameAt(Object.assign({}, r, { loop: true }), (70 - p.life) * TK), s = G.HERO_H * def.ratio * SC.depth(p.gy) / def.refH(p.P) * 0.75; A.draw(u, fr, p.x, p.y + fr[5] * s * 0.5 - fr[3] * s * 0.5, s, p.face < 0); }
        else { ctx.fillStyle = 'rgba(255,240,200,.9)'; ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, 6.283); ctx.fill(); ctx.fillStyle = 'rgba(255,220,140,.35)'; ctx.beginPath(); ctx.arc(p.x - p.vx, p.y, 8, 0, 6.283); ctx.fill(); } } }
  };
  PY.heroTaken = G.PEV.heroTaken;
}));

/* ■ 51_party_grow
 * 說明    : 夥伴成長：
 *           ・等級：出戰拿全額經驗、未出戰 50%；上限＝主角等級。
 *           ・技能點：招募 2＋首次切磋 1＋每 3 級 1＋巔峰每 10 級 1。
 *           ・技能樹：A／B 兩路各 6 節點；主動節點 5 級（每級效果 +12%、冷卻 −4%，滿 5 級質變）、被動 3 級；前置 1→2→(3,4)→5→6。
 *           ・三階外觀：累積獲得 3 點→第二階、15 點→第三階（看累積，不看花費）。
 *           ・基礎五招：夥伴 20／40／60／80 級各 +10%。
 *           ・裝備 6 格（同主角欄位），隨等級開放：Lv1 武器＋御守、10 胴、20 頭、30 手、40 足；只加數值，外觀不變。
 *           ・夥伴頁：出戰位、資料／技能樹／裝備三分頁、切磋、重置（神社／城鎮免費）。
 * 依賴    : 49_party、50_party_kit、07_rpg、08_menu（M.PAGE／M.ui）。
 * 存檔    : rpg.comp[id] = { lv, exp, nodes:{A1:lv…}, sel:{通道:節點}, eq:{部位:裝備}, prac }；rpg.party = [id, id]。只在變更時 markDirty。
 */
G.MOD(510, '51_party_grow', (function () {
  'use strict';
  const PY = G.PARTY, D = G.FN.rpg, F = G.FN.flags;
  PY.K5 = { shiro: 185.6, hayate: 195.0, kuzuha: 197.8, ibaraki: 193.6, shion: 179.8 };
  for (const id in PY.K5) PY.DEF[id].refH = () => PY.K5[id];   // 三階已在圖集內對齊第二階：用同一身高基準

  /* ---------- 技能樹（p＝被動；其餘＝取代的通道） ---------- */
  const N = (n, ch, d, d5, st) => ({ n, ch, d, d5, st });
  const T = PY.TREE = {
    shiro: { A: '守門・坦克', B: '鎮地・控場', n: {
      A1: N('定足護身', 'p', '防禦 +6%／級', '', { def: 6 }), A2: N('迎矢護肩', 'autonomous', '取代自主：替主角擋 1 發投射', '滿級：擋投射後反撞'),
      A3: N('仁王留門', 'command', '取代指令：6 秒內擋 2 次攻擊（頭目的攻擊改為減傷 60%）＋嘲諷 3 隻小怪', '滿級：可擋 3 次'), A4: N('退路相承', 'smallCombo', '取代小連攜：收尾傷害 85%，附 1 次投射護擋', '滿級：護擋 2 次'),
      A5: N('守門展肩', 'p', '生命 +6%／級', '', { hp: 6 }), A6: N('一夫當關', 'grandCombo', '取代大連攜：重震＋1 次近擊護擋', '滿級：護擋 2 次'),
      B1: N('石爪借勢', 'p', '攻擊 +4%／級', '', { atk: 4 }), B2: N('偏門雙拒', 'autonomous', '取代自主：短撞 2 隻小怪並推退', '滿級：推退距離加倍'),
      B3: N('石爪鎮步', 'command', '取代指令：地裂讓 3 隻小怪失衡 0.6 秒（頭目改加破勢）', '滿級：範圍 +30%'), B4: N('裂隙合擊', 'smallCombo', '取代小連攜：窄地裂最多 3 目標', '滿級：附失衡'),
      B5: N('礎石餘壓', 'p', '控場後小怪緩速；攻擊 +4%／級', '', { atk: 4 }), B6: N('石門崩陣', 'grandCombo', '取代大連攜：推退 3 隻小怪並失衡', '滿級：最多 5 隻') } },
    hayate: { A: '穿雲・狙擊', B: '回嵐・控場', n: {
      A1: N('凝目風讀', 'p', '會心 +2／級', '', { crit: 2 }), A2: N('追隙一矢', 'autonomous', '取代自主：追射輕風箭', '滿級：連射 2 箭'),
      A3: N('穿雲定矢', 'command', '取代指令：蓄弓重箭，耗滿風讀強化', '滿級：穿透 +1'), A4: N('破雲追射', 'smallCombo', '取代小連攜：同目標兩箭', '滿級：第二箭必會心'),
      A5: N('風眼穿甲', 'p', '攻擊 +5%／級', '', { atk: 5 }), A6: N('一線天穿', 'grandCombo', '取代大連攜：三箭 20／20／60', '滿級：多一支重箭'),
      B1: N('聽風側移', 'p', '生命 +6%／級', '', { hp: 6 }), B2: N('截羽緩行', 'autonomous', '取代自主：低傷箭緩速 20%', '滿級：緩速 30%'),
      B3: N('回風牽線', 'command', '取代指令：牽引 2 隻小怪', '滿級：牽引 3 隻'), B4: N('弦返護路', 'smallCombo', '取代小連攜：分叉兩箭推離', '滿級：推離加倍'),
      B5: N('風讀示隙', 'p', '會心傷害 +6／級', '', { critD: 6 }), B6: N('四羽封徑', 'grandCombo', '取代大連攜：四箭建 4 秒緩速風路', '滿級：風路 6 秒') } },
    kuzuha: { A: '祓護・輔助', B: '縛印・控場', n: {
      A1: N('澄心紙衣', 'p', '防禦 +6%／級', '', { def: 6 }), A2: N('清祓一葉', 'autonomous', '取代自主：淨化主角 1 層異常', '滿級：冷卻 −30%'),
      A3: N('兩儀護印', 'command', '取代指令：護印讓主角下一擊減傷 20%', '滿級：減傷 30%'), A4: N('祓印照刃', 'smallCombo', '取代小連攜：收尾＋淨化', '滿級：附護印'),
      A5: N('護印延綿', 'p', '生命 +6%／級', '', { hp: 6 }), A6: N('神樂守界', 'grandCombo', '取代大連攜：淨化＋25% 減傷護印', '滿級：護印 6 秒'),
      B1: N('紙刃照隙', 'p', '攻擊 +4%／級', '', { atk: 4 }), B2: N('縛足紙環', 'autonomous', '取代自主：束縛 1 隻小怪 0.8 秒', '滿級：束縛 2 隻'),
      B3: N('封步印位', 'command', '取代指令：印位內 3 隻小怪首次踏入束縛', '滿級：印位 6 秒'), B4: N('封術合刃', 'smallCombo', '取代小連攜：打斷普通施法', '滿級：附束縛'),
      B5: N('印位回響', 'p', '會心 +2／級', '', { crit: 2 }), B6: N('六方封界', 'grandCombo', '取代大連攜：六符封界定身 3 隻小怪', '滿級：範圍 +30%') } },
    ibaraki: { A: '炎鬼・破城', B: '鎮陣・護撤', n: {
      A1: N('鬼勢鍛骨', 'p', '攻擊 +4%／級', '', { atk: 4 }), A2: N('炎腕進擊', 'autonomous', '取代自主：肩擊留炎印灼燒 3 次', '滿級：灼燒 5 次'),
      A3: N('灼腕破城', 'command', '取代指令：耗 3 鬼勢的灼腕重拳（無視 20% 防禦）', '滿級：無視 35% 防禦'), A4: N('烙印合拳', 'smallCombo', '取代小連攜：主擊＋短灼燒', '滿級：灼燒加倍'),
      A5: N('淬鋒回勢', 'p', '會心傷害 +6／級', '', { critD: 6 }), A6: N('羅生炎崩', 'grandCombo', '取代大連攜：上勾、短肘、重落三擊', '滿級：重落範圍 +30%'),
      B1: N('護撤筋骨', 'p', '防禦 +6%／級', '', { def: 6 }), B2: N('截身重踏', 'autonomous', '取代自主：重踏讓 2 隻小怪失衡', '滿級：失衡加倍'),
      B3: N('鬼腕截陣', 'command', '取代指令：架守 0.8 秒後反擊', '滿級：架守減傷 70%'), B4: N('攔肩護撤', 'smallCombo', '取代小連攜：推離 1 隻小怪', '滿級：推離 2 隻'),
      B5: N('不動鬼胄', 'p', '生命 +6%／級', '', { hp: 6 }), B6: N('羅門護撤', 'grandCombo', '取代大連攜：橫掃推離＋自身減傷', '滿級：減傷 35%') } },
    shion: { A: '潮生・治療', B: '霜潮・控場', n: {
      A1: N('調息定弦', 'p', '生命 +6%／級', '', { hp: 6 }), A2: N('潮息小曲', 'autonomous', '取代自主：主角 HP≤60% 時回 6%', '滿級：回 8%'),
      A3: N('還潮清歌', 'command', '取代指令：回主角 10%（先 6 後 4）', '滿級：回 13%'), A4: N('暖潮合拍', 'smallCombo', '取代小連攜：收尾 80%＋回 3%', '滿級：回 5%'),
      A5: N('殘響續歌', 'p', '防禦 +6%／級', '', { def: 6 }), A6: N('海月返潮', 'grandCombo', '取代大連攜：回主角 8%', '滿級：餘音再回 4%'),
      B1: N('凝音薄霜', 'p', '攻擊 +4%／級', '', { atk: 4 }), B2: N('霜音短波', 'autonomous', '取代自主治療：冰音緩速 25%', '滿級：緩速 35%'),
      B3: N('潮環凍步', 'command', '取代指令：潮環緩速，已緩速者短凍', '滿級：最多 3 隻'), B4: N('逆潮合拍', 'smallCombo', '取代小連攜：窄波推離 2 隻', '滿級：推離加倍'),
      B5: N('餘音留霜', 'p', '會心 +2／級', '', { crit: 2 }), B6: N('冰潮鳴奏', 'grandCombo', '取代大連攜：冰潮緩速 3 隻並短凍', '滿級：範圍 +30%') } },
    yorimitsu: { A: '童子切・攻', B: '鎮惡・守', n: {
      A1: N('見切之眼', 'p', '會心 +2／級', '', { crit: 2 }), A2: N('影步追斬', 'autonomous', '取代自主：短進挑斬單體', '滿級：附失衡'), A3: N('童子切・拔斷', 'command', '取代指令：蓄刀斷守（無視 20% 防禦）', '滿級：消耗見切再 +40%'),
      A4: N('雙刃斷惡', 'smallCombo', '取代小連攜：兩斬 40／60', '滿級：第二斬必會心'), A5: N('名刀研磨', 'p', '攻擊 +5%／級', '', { atk: 5 }), A6: N('童子切・百鬼斷', 'grandCombo', '取代大連攜：三斬 20／30／50', '滿級：末斬範圍 +30%'),
      B1: N('四天王之誓', 'p', '防禦 +6%／級', '', { def: 6 }), B2: N('鞘打截進', 'autonomous', '取代自主：鞘打打斷追擊', '滿級：打斷 2 隻'), B3: N('守勢返太刀', 'command', '取代指令：架守後返斬', '滿級：架守減傷 70%'),
      B4: N('斷追護撤', 'smallCombo', '取代小連攜：推退 1 隻小怪', '滿級：推退 2 隻'), B5: N('不退之心', 'p', '生命 +6%／級', '', { hp: 6 }), B6: N('童子切・鎮惡門', 'grandCombo', '取代大連攜：先斬後留 2 秒反擊', '滿級：反擊 2 次') } },
    takemikazuchi: { A: '布都・雷劍', B: '雷鼓・控場', n: {
      A1: N('雷荷蓄身', 'p', '攻擊 +4%／級', '', { atk: 4 }), A2: N('霹靂追刃', 'autonomous', '取代自主：單體追斬', '滿級：附麻痺'), A3: N('布都雷貫', 'command', '取代指令：劍線＋雷擊各半', '滿級：消耗雷荷再 +40%'),
      A4: N('斷空雙雷', 'smallCombo', '取代小連攜：兩雷 40／60', '滿級：多一雷'), A5: N('神劍淬雷', 'p', '會心傷害 +6／級', '', { critD: 6 }), A6: N('雷神・一劍天斷', 'grandCombo', '取代大連攜：神劍終斬', '滿級：範圍 +30%'),
      B1: N('震足', 'p', '生命 +6%／級', '', { hp: 6 }), B2: N('震足回雷', 'autonomous', '取代自主：低扇讓 2 隻小怪失衡', '滿級：失衡加倍'), B3: N('雷鼓定界', 'command', '取代指令：3 次雷鼓脈衝短控', '滿級：4 次脈衝'),
      B4: N('震雷合圍', 'smallCombo', '取代小連攜：窄弧拆群 3 目標', '滿級：附失衡'), B5: N('鼓聲綿延', 'p', '防禦 +6%／級', '', { def: 6 }), B6: N('神降・鳴雷天網', 'grandCombo', '取代大連攜：2.4 秒雷域 3 脈衝', '滿級：4 脈衝') } },
    enno: { A: '役靈・攻', B: '山行・護', n: {
      A1: N('役靈同心', 'p', '攻擊 +4%／級', '', { atk: 4 }), A2: N('朱行逐影', 'autonomous', '取代自主：役靈單點追擊', '滿級：追擊 2 次'), A3: N('役靈穿霞', 'command', '取代指令：光擊 70%＋法響 30%', '滿級：法響加倍'),
      A4: N('雙響合杖', 'smallCombo', '取代小連攜：杖點＋役靈兩擊', '滿級：多一擊'), A5: N('修驗之道', 'p', '會心 +2／級', '', { crit: 2 }), A6: N('神通・兩界渡', 'grandCombo', '取代大連攜：役靈兩次接力', '滿級：三次接力'),
      B1: N('山伏之身', 'p', '生命 +6%／級', '', { hp: 6 }), B2: N('風鈴退步', 'autonomous', '取代自主：側退後截停 1 個追擊', '滿級：截停 2 隻'), B3: N('行法・回風路', 'command', '取代指令：主角前方 3 秒風路（踏入移速 +10%）', '滿級：移速 +20%'),
      B4: N('留步合杖', 'smallCombo', '取代小連攜：主角 2 秒內抗 1 次小硬直', '滿級：3 秒'), B5: N('錫杖結界', 'p', '防禦 +6%／級', '', { def: 6 }), B6: N('神通・山行護陣', 'grandCombo', '取代大連攜：主角 3 秒抗小硬直', '滿級：5 秒') } }
  };
  const PRE = { 1: [], 2: [1], 3: [2], 4: [2], 5: [3, 4], 6: [5] };
  const maxOf = (id, k) => T[id].n[k].ch === 'p' ? 3 : 5;

  /* ---------- 點數 ---------- */
  PY.earned = id => { const c = PY.data(id); return 2 + (c.prac ? 1 : 0) + Math.floor(c.lv / 3) + Math.floor((D().peak || 0) / 10); };
  PY.spent = id => { const c = PY.data(id); let s = 0; for (const k in c.nodes) s += c.nodes[k]; return s; };
  PY.free = id => PY.earned(id) - PY.spent(id);
  PY.nodeLv = (id, k) => (PY.data(id).nodes[k] || 0);
  PY.canLearn = (id, k) => { const c = PY.data(id), L = c.nodes[k] || 0; if (L >= maxOf(id, k)) return '已滿級'; if (PY.free(id) <= 0) return '技能點不足';
    if (!L) { const path = k[0], miss = PRE[+k[1]].filter(i => !(c.nodes[path + i] > 0)); if (miss.length) return '需先學：' + miss.map(i => T[id].n[path + i].n).join('、'); } return ''; };
  let busy = 0;
  PY.learn = (id, k) => { if (busy > G.t) return false; busy = G.t + 8; const why = PY.canLearn(id, k); if (why) { G.UI.toast(why); return false; }
    const c = PY.data(id), st0 = PY.stage(id); c.nodes[k] = (c.nodes[k] || 0) + 1; const ch = T[id].n[k].ch; if (ch !== 'p' && c.nodes[k] === 1) c.sel[ch] = k;
    G.SAVE.markDirty(); G.UI.toast(T[id].n[k].n + ' → Lv' + c.nodes[k]); if (PY.stage(id) !== st0) { PY.load(id); G.UI.banner(PY.DEF[id].name + ' 外觀提升', '第 ' + PY.stage(id) + ' 階'); } return true; };
  PY.reset = id => { const c = PY.data(id); if (!(G.SC.def && (G.SC.def.safe || /^hub_|^T_/.test(G.SC.id)))) { G.UI.toast('只能在神社或城鎮重置'); return; } c.nodes = {}; c.sel = {}; G.SAVE.markDirty(); G.UI.toast('技能樹已重置，點數全數返還'); };
  PY.variant = (id, ch) => { const k = PY.data(id).sel[ch]; return k && PY.nodeLv(id, k) > 0 ? k : ch; };
  PY.cdMul = (P, ch) => { const k = PY.variant(P.id, ch); return k !== ch ? 1 - 0.04 * (PY.nodeLv(P.id, k) - 1) : 1; };
  PY.passive = (id, s) => { const tr = T[id]; if (!tr) return; for (const k in tr.n) { const nd = tr.n[k], L = PY.nodeLv(id, k); if (!L || !nd.st) continue;
    for (const a in nd.st) { if (a === 'crit' || a === 'critD') s[a] += nd.st[a] * L; else s[a] *= 1 + nd.st[a] * L / 100; } } };

  /* ---------- 經驗 ---------- */
  const kill0 = G.RPG.onKill; G.RPG.onKill = function (e) { kill0.apply(this, arguments); const xp = Math.round(10 + (e.lv || 1) * 6), hl = D().lv;
    for (const id of PY.roster()) { const c = PY.data(id), on = PY.slots().includes(id); if (c.lv >= hl) { c.exp = 0; continue; }
      c.exp += on ? xp : Math.round(xp / 2); let up = false; while (c.exp >= G.RPG.need(c.lv) && c.lv < hl) { c.exp -= G.RPG.need(c.lv); c.lv++; up = true; }
      if (up && on) { G.UI.toast(PY.DEF[id].name + ' 升到 Lv' + c.lv + (c.lv % 3 === 0 ? '（技能點 +1）' : '')); const P = PY.list.find(q => q.id === id); if (P) P.hp = P.hpMax = Math.round(PY.stats(id).hp); } } };
  PY.roster = () => Object.keys(PY.DEF).filter(PY.joined);

  /* ---------- 裝備 ---------- */
  const SLOTLV = { weapon: 1, charm: 1, body: 10, head: 20, hands: 30, feet: 40 };
  PY.SLOTLV = SLOTLV; PY.nodeMax = maxOf;   /* r3.827.0：水墨夥伴頁（444）用 */
  PY.slotOpen = (id, sl) => PY.data(id).lv >= SLOTLV[sl];
  PY.equip = (id, sl) => { const d = D(), c = PY.data(id); if (!PY.slotOpen(id, sl)) { G.UI.toast(G.RPG.SLOTN[sl] + '欄：夥伴 Lv' + SLOTLV[sl] + ' 開放'); return; }
    const cand = d.bag.filter(it => G.RPG.TPL[it.t] && G.RPG.TPL[it.t].slot === sl).sort((a, b) => G.RPG.power(b) - G.RPG.power(a));
    if (!cand.length) { if (c.eq[sl]) { if (d.bag.length >= d.bagMax) { G.UI.toast('背包已滿'); return; } d.bag.push(c.eq[sl]); c.eq[sl] = null; G.SAVE.markDirty(); G.UI.toast('已卸下'); } else G.UI.toast('背包裡沒有可用的' + G.RPG.SLOTN[sl]); return; }
    const it = cand[0]; d.bag.splice(d.bag.indexOf(it), 1); if (c.eq[sl]) d.bag.push(c.eq[sl]); c.eq[sl] = it; G.SAVE.markDirty(); G.UI.toast(PY.DEF[id].name + ' 裝備 ' + G.RPG.name(it)); };

  /* ---------- 加入／換場 ---------- */
  PY.onJoin = id => { G.STORY.later(1, () => { const m = PY.list.find(q => q.id === id); if (m) m._jn = G.t; }); const s = PY.slots(); if (!s.includes(id)) { const i = s.indexOf(null); if (i >= 0) s[i] = id; } PY.sync(); };
  const en0 = G.STORY.onEnter; G.STORY.onEnter = function (id) { en0.apply(this, arguments); PY.enter(); };
  PY.testUnlock = () => { for (const id in PY.DEF) { if (id !== 'shiro') F()['test_' + id] = 1; PY.data(id); } F().shiroJoin = 1; G.SAVE.markDirty(); G.UI.toast('測試：8 位夥伴全部可出戰'); };

  /* ---------- 戰鬥畫面：夥伴頭像 ---------- */
  const ud0 = G.UI.draw; G.UI.draw = function () { ud0.apply(this, arguments); try { PY.hud(); } catch (x) { PY.err++; PY.lastErr = 'hud ' + x; } };

  /* ---------- 夥伴頁 ---------- */
  const M = G.MENU;
  M.HTABS = M.HTABS || {}; M.HTABS['夥伴'] = { list: () => ['資料', '技能樹', '裝備', '屬性', '心事'], get: () => M.sel.ptab || 0, set: i => { M.sel.ptab = i; } };   // r3.274.0：夥伴分頁放頂列
}));

/* ■ 60_pkit2
 * 說明    : 夥伴招式觸發與功能重整（含隱藏夥伴）：
 *           ・招式等級 skLv：選用的分支招式＝該節點等級（1～5）；基本招式＝1＋夥伴等級每 20 級 +1（上限 5）。
 *           ・隨招式等級成長：攻擊 +15%／級；補血 +20%／級；減傷 +15%／級（上限 70%）、持續 +10%／級；護衛次數 4 級起 +1。
 *           ・汐音：補血對象改為全隊血量比例最低者（含自己與其他夥伴）；全隊招式補所有人；補血量提高；指令補血附 5 秒回復；
 *             隊上有人 <70% 就自動補（自動 12%、冷卻 6 秒）；有人 <35% 緊急補（無視冷卻，20 秒一次）；補血間隔 12 秒 → 4 秒。
 *           ・白丸：主角 <40% 或身邊 ≥2 敵 → 自動護衛＋嘲諷。葛葉：主角身邊 ≥3 敵 → 自動結界。役小角：身邊 ≥3 敵 → 自動行法。
 *           ・目標優先：颯／茨木／建御雷 優先打主角正在打的目標與頭目、架盾敵；源賴光 優先打正在攻擊主角的敵人。
 *           自動指令共用指令冷卻（頭像上的倒數照常顯示）；判斷每 10 幀一次，不逐幀掃描。
 * 依賴    : 49_party、50_party_kit（G.PKIT／G.PEV）、51_party_grow（nodeLv／variant／data）。
 */
G.MOD(620, '60_pkit2', (function () {
  'use strict';
  const PY = G.PARTY, K = G.PKIT, H = G.H; if (!PY || !K || !G.PEV) return;
  const alive = G.FN.alive, HH = () => G.HERO_H || 64;
  /* ---------- 招式等級 ---------- */
  PY.skLv = (P, ch) => { const k = PY.variant ? PY.variant(P.id, ch) : ch; if (k && k !== ch) return Math.max(1, Math.min(5, PY.nodeLv(P.id, k)));
    const lv = (PY.data(P.id) || {}).lv || 1; return Math.min(5, 1 + Math.floor(lv / 20)); };
  PY.nodeMul = (P, ch) => (!ch || ch === 'burn') ? 1 : 1 + 0.15 * (PY.skLv(P, ch) - 1);   // 攻擊
  const healMul = (P, ch) => 1 + 0.2 * (PY.skLv(P, ch || 'autonomous') - 1);
  const defLv = (P, c) => PY.skLv(P, (c && c.ch) || 'command');
  /* ---------- 補血：對象＝全隊 ---------- */
  const team = () => [H].concat(PY.list.filter(P => P.st !== 'down'));
  const ratio = o => o.hp / Math.max(1, o.hpMax);
  const lowest = () => team().reduce((a, b) => ratio(b) < ratio(a) ? b : a, H);
  PY.lowRatio = () => ratio(lowest());
  PY.regen = PY.regen || [];
  function give(P, o, amt, fx) { const h0 = o.hp; o.hp = Math.min(o.hpMax, Math.round(o.hp + amt)); const d = Math.round(o.hp - h0); if (d <= 0) return 0;
    G.NUMS.push({ x: o.x, y: o.y - HH() - 10, v: '+' + d, t: 0, heal: true });
    if (fx && PY.fxSpawn) try { PY.fxSpawn(P, fx, o.x, o.y - HH() * 0.55 * (G.SC.depth ? G.SC.depth(o.y) : 1), 1); } catch (e) {} return d; }
  function heal(P, ev, c) { if (P.st === 'down' || (ev.echo && P.hurtT > 0)) return; if (ev.win) PY.healWin = 240;
    const m = healMul(P, c.ch), L = ev.all ? team() : [lowest()]; let tot = 0;
    for (const o of L) tot += give(P, o, o.hpMax * ev.pct / 100 * m, ev.fx);
    if (ev.regen) PY.regen.push({ P, L, t: ev.regen * 60, per: ev.rpct / 100 * m });
    if (tot && PY.kpiAdd) PY.kpiAdd(P.id, 'heal', tot); }
  /* ---------- 減傷：依招式等級 ---------- */
  function scaleDef(P, ev, c) { const L = defLv(P, c), o = Object.assign({}, ev);
    if (o.dr) o.dr = Math.min(0.7, o.dr * (1 + 0.15 * (L - 1)));
    if (o.dur) o.dur = o.dur * (1 + 0.1 * (L - 1));
    if (o.k === 'guard' && o.n && L >= 4) o.n += 1; return o; }
  const run0 = G.PEV.run.bind(G.PEV);
  G.PEV.run = function (P, ev, c) { if (ev.k === 'heal') return heal(P, ev, c || {});
    if (ev.k === 'guard' || ev.k === 'self' || (ev.k === 'zone' && ev.dr)) return run0(P, scaleDef(P, ev, c), c);
    return run0(P, ev, c); };
  /* ---------- 汐音：補血量與觸發 ---------- */
  const S = K.shion;
  if (S) { const set = (k, L) => { if (!S[k]) return; let i = 0; for (const e of S[k].ev) if (e.k === 'heal') Object.assign(e, L[Math.min(i++, L.length - 1)]); };
    set('autonomous', [{ pct: 12 }, { pct: 4 }]);
    set('command', [{ pct: 15, regen: 5, rpct: 1.2 }, { pct: 4 }]);
    set('grandCombo', [{ pct: 20, all: 1 }, { pct: 6, all: 1 }]);
    set('A2', [{ pct: 12 }, { pct: 5 }]); set('A3', [{ pct: 10, all: 1 }, { pct: 5, all: 1 }]);
    set('A4', [{ pct: 4, all: 1 }, { pct: 2, all: 1 }]); set('A6', [{ pct: 8, all: 1 }, { pct: 6, all: 1 }]);
    S.autonomous.can = () => PY.lowRatio() < 0.7 && PY.canHeal(); S.autonomous.cd = 6;
    if (S.A2) S.A2.can = () => PY.lowRatio() < 0.55 && PY.canHeal();
    S.command.can = () => PY.lowRatio() < 1; }
  /* ---------- 情境規則（每 10 幀） ---------- */
  const near = (x, y, r) => G.E.filter(e => alive(e) && Math.hypot(e.x - x, (e.y - y) * 1.6) < r).length;
  const autoCmd = P => { if (P.cur || P.st === 'down' || (P.cd.cmd || 0) > 0) return false; if (PY.cast(P, 'command', 'auto')) { P.cd.cmd = PY.cdOf(P, 'command'); return true; } return false; };
  const prio = (P, f) => { let best = null, bs = 1e9; for (const e of G.E) { if (!alive(e)) continue; const d = Math.hypot(e.x - P.x, e.y - P.y); if (d > 560) continue; const s = d - f(e); if (s < bs) { bs = s; best = e; } } if (best) P.tg = best; };
  const hit = () => alive(H.lastHit) ? H.lastHit : null;
  const RULE = {
    shion(P) { if (PY.lowRatio() < 0.35 && !(P.emT > 0) && !P.cur) { P.cd.auto = 0; PY.healWin = 0; if (PY.cast(P, 'autonomous', 'auto')) { P.cd.auto = PY.cdOf(P, 'autonomous'); P.emT = 1200; } } },
    shiro(P) { if (ratio(H) < 0.4 || near(H.x, H.y, 140) >= 2) autoCmd(P); },
    kuzuha(P) { if (near(H.x, H.y, 160) >= 3) autoCmd(P); },
    enno(P) { if (near(H.x, H.y, 180) >= 3) autoCmd(P); },
    hayate(P) { prio(P, e => (e === hit() ? 260 : 0) + (e.boss || e.bb ? 200 : 0)); },
    ibaraki(P) { prio(P, e => (e.boss || e.bb ? 260 : 0) + (e.guard || e.shield ? 200 : 0) + (e === hit() ? 120 : 0)); },
    takemikazuchi(P) { prio(P, e => (e.boss || e.bb ? 260 : 0) + (e.guard || e.shield ? 200 : 0) + (e === hit() ? 120 : 0)); },
    yorimitsu(P) { prio(P, e => (e.st === 'atk' && Math.hypot(e.x - H.x, e.y - H.y) < 170 ? 300 : 0) + (e === hit() ? 100 : 0)); }
  };
  let tk = 0; const st0 = PY.step.bind(PY);
  PY.step = function () {
    if (PY.list.length) { for (let i = PY.regen.length - 1; i >= 0; i--) { const r = PY.regen[i]; if (r.t-- % 60 === 0) for (const o of r.L) if (o === H || o.st !== 'down') give(r.P, o, o.hpMax * r.per, null); if (r.t <= 0) PY.regen.splice(i, 1); }
      for (const P of PY.list) if (P.emT > 0) P.emT--;
      if (++tk % 10 === 0) for (const P of PY.list) { const f = RULE[P.id]; if (f && P.st !== 'down') try { f(P); } catch (e) { console.warn('pkit2', P.id, e); } } }
    return st0(); };
}));

/* ■ 75_partyup
 * 說明    : 夥伴強化（招式更常出現、玩家看得懂怎麼觸發）：
 *           ・冷卻：自主、指令減半；小連攜 ×0.75。
 *           ・指令自動：戰鬥中冷卻好、目標在射程內就自己放（設定頁可關，關掉時只能點頭像）。白丸／葛葉／役小角原本的情境觸發照舊。
 *           ・小連攜：除了主角重擊，主角每打中 6 下也會觸發一次（各自冷卻照舊）。
 *           ・連攜條：夥伴命中累積加倍，主角每次命中也替出戰夥伴各 +1。
 *           ・大連攜自動（設定頁，預設關）：連攜條滿、場上有頭目或主角身邊 ≥3 隻敵人時自己放。
 *           ・汐音：指令一定能放（沒人受傷時當預防：回復＋持續回血）；自主 85% 以下就補；A2 80% 以下。
 *           ・技能樹：夥伴 Lv5 免費學會 A2、Lv10 免費學會 B2（不花技能點；沒裝其他自主招時自動裝上）。重置後再次贈送。
 *           ・PY.moveInfo(id, 招式鍵)：從招式實際事件算出傷害段數、總倍率、效果，給夥伴頁與招式表使用。
 * 存檔    : save.pauto = { cmd: 1|0（預設 1）, grand: 1|0（預設 0） }；rpg.comp[id].gift = { A2:1, B2:1 }。
 * 依賴    : 49_party（cast／cdOf／dmg／onHeroBig／step）、50_party_kit（G.PKIT）、51_party_grow（data／nodes／spent）、60_pkit2（RULE、汐音補血）、16_growth（G.SET_EXTRA）。
 */
G.MOD(770, '75_partyup', (function () {
  'use strict';
  const PY = G.PARTY, K = G.PKIT, H = G.H; if (!PY || !K) return;
  const alive = G.FN.alive;
  const OP = () => { const s = G.SAVE.data; if (!s.pauto) s.pauto = { cmd: 1, grand: 0 }; return s.pauto; };
  const SELF_RULE = { shiro: 1, kuzuha: 1, enno: 1 };   // 60_pkit2 已有情境指令（汐音走一般自動）

  /* ---------- 1. 冷卻 ---------- */
  const cd0 = PY.cdOf; PY.cdOf = (P, ch) => { const v = cd0(P, ch); return ch === 'autonomous' || ch === 'command' ? Math.round(v * 0.5) : ch === 'smallCombo' ? Math.round(v * 0.75) : v; };

  /* ---------- 2. 汐音條件 ---------- */
  const S = K.shion; if (S) { if (S.autonomous) S.autonomous.can = () => PY.lowRatio() < 0.85 && PY.canHeal(); if (S.A2) S.A2.can = () => PY.lowRatio() < 0.8 && PY.canHeal(); if (S.command) S.command.can = () => true; }

  /* ---------- 3. 連攜條加倍 ---------- */
  const dmg0 = PY.dmg; PY.dmg = function (P, e, mult, o) { const ok = alive(e); dmg0.apply(this, arguments); if (ok && P) P.link = Math.min(100, P.link + (o && o.big ? 8 : 3)); };

  /* ---------- 4. 主角命中：每 6 下小連攜、連攜條 +1 ---------- */
  let hits = 0;
  const do0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const hero = !(opt && opt.party) && !G._bleedTick && e && e.st !== 'dead'; const r = do0.apply(this, arguments);
    if (hero && PY.list.length) { for (const P of PY.list) if (P.st !== 'down') P.link = Math.min(100, P.link + 1); if (!big && ++hits % 6 === 0 && alive(e)) PY.onHeroBig(e); }
    return r; };

  /* ---------- 5. 自動指令、自動大連攜 ---------- */
  const near = (x, y, r) => G.E.filter(e => alive(e) && Math.hypot(e.x - x, (e.y - y) * 1.6) < r).length;
  const bossOn = () => (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || G.E.some(e => alive(e) && (e.boss || e.bb));
  function auto(P) { if (P.cur || P.st === 'down') return; const o = OP(), e = alive(P.tg) ? P.tg : null; if (!e) return; const def = PY.DEF[P.id], d = Math.hypot(e.x - P.x, e.y - P.y);
    if (o.grand && P.link >= 100 && (bossOn() || near(H.x, H.y, 220) >= 3)) { if (PY.cast(P, 'grandCombo', 'auto')) { P.link = 0; return; } }
    if (o.cmd && !SELF_RULE[P.id] && !((P.cd.cmd || 0) > 0) && d < (def.ranged ? 480 : (def.reach || 70) + 120)) { if (PY.cast(P, 'command', 'auto')) P.cd.cmd = PY.cdOf(P, 'command'); return; }
    if (o.cmd && SELF_RULE[P.id] && !((P.cd.cmd || 0) > 0) && (P.cbt || 0) > 360) { if (PY.cast(P, 'command', 'auto')) { P.cd.cmd = PY.cdOf(P, 'command'); P.cbt = 0; } } }   // 情境沒成立，戰鬥 6 秒也放一次
  /* ---------- 6. 技能樹贈送 ---------- */
  const GIFT = [[5, 'A2'], [10, 'B2']];
  function grant(id) { const c = PY.data(id), tr = PY.TREE && PY.TREE[id]; if (!c || !tr) return; c.gift = c.gift || {}; let ch = 0;
    for (const [lv, k] of GIFT) { if (c.lv < lv || !tr.n[k] || (c.nodes[k] || 0) > 0) continue; c.nodes[k] = 1; c.gift[k] = 1; const sl = tr.n[k].ch; if (sl !== 'p' && !(c.sel[sl] && (c.nodes[c.sel[sl]] || 0) > 0)) c.sel[sl] = k; ch = 1;
      if (PY.slots().includes(id)) G.UI.toast(PY.DEF[id].name + ' 學會「' + tr.n[k].n + '」'); }
    if (ch) G.SAVE.markDirty(); }
  const sp0 = PY.spent; PY.spent = id => { const c = PY.data(id); let s = sp0(id); for (const k in c.gift || {}) if ((c.nodes[k] || 0) > 0) s--; return Math.max(0, s); };
  const cl0 = PY.canLearn; PY.canLearn = (id, k) => { const c = PY.data(id); if ((c.gift || {})[k] && !(c.nodes[k] > 0)) return ''; return cl0(id, k); };
  /* ---------- 主迴圈：每 10 幀 ---------- */
  let tk = 0; const st0 = PY.step.bind(PY);
  PY.step = function () { const r = st0(); if (PY.list.length) { tk++; for (const P of PY.list) P.cbt = alive(P.tg) ? (P.cbt || 0) + 1 : 0;
      if (tk % 10 === 0) for (const P of PY.list) try { auto(P); } catch (x) { console.warn('partyup', P.id, x); }
      if (tk % 300 === 0) for (const id of PY.roster()) grant(id); } return r; };
  const en0 = PY.enter; if (en0) PY.enter = function () { const r = en0.apply(this, arguments); try { for (const id of PY.roster()) grant(id); } catch (x) {} return r; };

  /* ---------- 7. 招式資訊（從實際事件算） ---------- */
  const TAG = { guard: '護擋', taunt: '嘲諷', cleanse: '淨化', heal: '治療', mark: '標記弱點', armor: '霸體', self: '自身強化', spr: '連射' };
  const ZTAG = { ward: '減傷結界', bind: '束縛', lane: '緩速', tether: '牽引' };
  PY.moveInfo = function (id, k) { const kit = K[id], sk = kit && kit[k]; if (!sk) return null; let m = 0, n = 0; const fx = new Set();
    for (const e of sk.ev) { if ((e.k === 'hit' || e.k === 'proj') && e.m) { m += e.m * (e.n || 1); n += e.n || 1; } else if (e.m) { m += e.m; n++; }
      if (e.kb) fx.add('推退'); if (e.slow) fx.add('緩速'); if (e.stun || e.stg) fx.add('失衡'); if (e.burn) fx.add('灼燒'); if (e.root) fx.add('束縛');
      if (e.k === 'zone') { if (e.dr) fx.add('減傷結界'); else if (ZTAG[e.z]) fx.add(ZTAG[e.z]); } else if (TAG[e.k]) fx.add(TAG[e.k]); }
    return { name: sk.name, dmg: Math.round(m * 100), hits: n, fx: [...fx], can: !!sk.can }; };
  const HOW = { ordinary: '靠近敵人就打', autonomous: '戰鬥中自己放', command: '', smallCombo: '主角重擊或每打中 6 下', grandCombo: '連攜條滿後點頭像' };
  PY.moveText = (id, ch) => { const k = PY.variant ? PY.variant(id, ch) : ch, i = PY.moveInfo(id, k) || PY.moveInfo(id, ch); if (!i) return '';
    const how = ch === 'command' ? (OP().cmd ? '自動放，也可點頭像' : '點頭像') : ch === 'grandCombo' ? (OP().grand ? '連攜條滿自動放' : '連攜條滿後點頭像') : HOW[ch];
    return i.name + '：' + how + (i.dmg ? '・傷害 ' + i.dmg + '%' + (i.hits > 1 ? '（' + i.hits + ' 段）' : '') : '') + (i.fx.length ? '・' + i.fx.join('、') : ''); };

  /* ---------- 8. 設定頁 ---------- */
  G.SET_EXTRA = (G.SET_EXTRA || []).concat([
    () => ['夥伴指令', OP().cmd ? '自動' : '手動', () => { const o = OP(); o.cmd = o.cmd ? 0 : 1; G.SAVE.markDirty(); G.UI.toast(o.cmd ? '夥伴指令：冷卻好就自己放' : '夥伴指令：點頭像才放'); }],
    () => ['大連攜', OP().grand ? '自動' : '手動', () => { const o = OP(); o.grand = o.grand ? 0 : 1; G.SAVE.markDirty(); G.UI.toast(o.grand ? '大連攜：遇到頭目或被包圍時自己放' : '大連攜：連攜條滿後點頭像'); }]]);
}));

/* ■ 97_partner5
 * 說明    : 夥伴強化：
 *           ・能力值隨主角成長：依定位取主角攻擊／生命／防禦的比例（坦 .45／遠 .75／控 .6／破 .85／癒 .4／近 .8），
 *             夥伴等級低於主角時打折（最低 55%）；與原公式取高者。結果快取 200ms（PY.stats 每次出傷都會呼叫）。
 *           ・64 個分支招式的「滿級」效果全部接上：事件帶 l5（滿級改寫）／l5k（滿級倍率）／l5only（滿級才有的追加段，排在動作後不拖動作）。
 *           ・修正：投射護擋（白丸 A2／A4）原本永遠不觸發（hurtHero 沒傳投射旗標）→ 來源距離 >120 視為遠程。
 *           ・修正：颯 B3／汐音 B4 標「2 隻」實際只打 1 隻 → 改穿透 1。
 *           ・出招回饋：非普攻出招時腳下出現定位色環（自主白／指令藍／小連攜綠／大連攜金），名字字級加大（49_party）。
 * 依賴    : 49_party、50_party_kit（G.PKIT、G.PEV）、51_party_grow（nodeLv）、60_pkit2、91_pfx、76_vfx。
 */
G.MOD(960, '97_partner5', (function () {
  'use strict';
  const PY = G.PARTY, K = G.PKIT, H = G.H; if (!PY || !K || !G.PEV) return;
  const lv5 = (P, sid) => !!(sid && PY.nodeLv && PY.nodeLv(P.id, sid) >= 5);
  const alive = G.FN.alive;
  /* ---------- 1. 滿級效果表：[夥伴, 節點, 事件序, 改寫] ---------- */
  const ev = (id, n, i) => K[id] && K[id][n] && K[id][n].ev[i];
  const L5 = (id, n, i, o) => { const e = ev(id, n, i); if (e) Object.assign(e, o); };
  const ADD = (id, n, o) => { const s = K[id] && K[id][n]; if (s) s.ev.push(Object.assign({ l5only: 1, after: 1 }, o)); };
  // 白丸
  L5('shiro', 'A2', 0, { l5: { ctr: 1 } });
  L5('shiro', 'A4', 1, { l5: { n: 2 } });
  L5('shiro', 'B2', 0, { l5: { kb: 28 } });
  L5('shiro', 'B3', 0, { l5: { r: 195 } });
  L5('shiro', 'B4', 0, { l5: { stun: 30 } });
  // 颯
  L5('hayate', 'A2', 0, { lv5x: 1 });
  L5('hayate', 'A3', 0, { l5: { pierce: 3 } });
  L5('hayate', 'A4', 1, { l5: { fc: 1 } });
  L5('hayate', 'B2', 0, { l5: { slowT: 3 } });
  L5('hayate', 'B3', 0, { pierce: 1, l5: { pierce: 2 } });
  L5('hayate', 'B4', 0, { l5: { kb: 24 } }); L5('hayate', 'B4', 1, { l5: { kb: 24 } });
  L5('hayate', 'B6', 4, { l5: { dur: 6 } });
  // 葛葉
  L5('kuzuha', 'A3', 0, { l5: { dr: 0.3 } });
  ADD('kuzuha', 'A4', { k: 'zone', t: 450, z: 'ward', fx: 'guard_ward', dur: 3, dr: 0.15, r: 70, once: 1 });
  L5('kuzuha', 'A6', 2, { l5: { dur: 6 } });
  L5('kuzuha', 'B2', 0, { l5: { pierce: 1 } });
  L5('kuzuha', 'B3', 0, { l5: { dur: 6 } });
  L5('kuzuha', 'B4', 0, { l5: { root: 60 } });
  L5('kuzuha', 'B6', 0, { l5: { r: 156 } });
  // 茨木童子
  L5('ibaraki', 'A2', 0, { l5: { burn: 5 } });
  L5('ibaraki', 'A3', 0, { l5: { ign: 35 } });
  L5('ibaraki', 'A4', 0, { l5: { burn: 4 } });
  L5('ibaraki', 'A6', 2, { l5: { r: 143 } });
  L5('ibaraki', 'B2', 0, { l5: { stun: 28 } });
  L5('ibaraki', 'B3', 0, { l5: { dr: 0.7 } });
  L5('ibaraki', 'B4', 0, { l5: { n: 2, r: 100 } });
  L5('ibaraki', 'B6', 0, { l5: { dr: 0.35 } });
  // 汐音（補血量由 60_pkit2 設定，滿級乘倍率）
  L5('shion', 'A2', 0, { l5k: { pct: 1.33 } }); L5('shion', 'A2', 1, { l5k: { pct: 1.33 } });
  L5('shion', 'A3', 0, { l5k: { pct: 1.3 } }); L5('shion', 'A3', 1, { l5k: { pct: 1.3 } });
  L5('shion', 'A4', 1, { l5k: { pct: 1.67 } }); L5('shion', 'A4', 2, { l5k: { pct: 1.67 } });
  ADD('shion', 'A6', { k: 'heal', t: 3000, pct: 4, fx: 'heal_echo', all: 1, echo: 1 });
  L5('shion', 'B2', 0, { l5: { slowT: 3 } });
  L5('shion', 'B3', 0, { l5: { max: 3 } });
  L5('shion', 'B4', 0, { pierce: 1, l5: { kb: 28 } });
  L5('shion', 'B6', 0, { l5: { r: 169 } });
  // 源賴光
  L5('yorimitsu', 'A2', 0, { l5: { stun: 24 } });
  L5('yorimitsu', 'A3', 0, { l5: { mkK: 1.8 } });
  L5('yorimitsu', 'A4', 1, { l5: { fc: 1 } });
  L5('yorimitsu', 'A6', 2, { l5: { r: 156 } });
  L5('yorimitsu', 'B2', 0, { l5: { n: 2, r: 100 } });
  L5('yorimitsu', 'B3', 0, { l5: { dr: 0.7 } });
  L5('yorimitsu', 'B4', 0, { l5: { n: 2, r: 100 } });
  ADD('yorimitsu', 'B6', { k: 'hit', t: 2700, m: 0.8, fx: 1 });
  // 建御雷
  L5('takemikazuchi', 'A2', 0, { l5: { stun: 30 } });
  L5('takemikazuchi', 'A3', 1, { l5: { chK: 1.9 } });
  ADD('takemikazuchi', 'A4', { k: 'hit', t: 1350, m: 0.6, fx: 1, ranged: 1 });
  L5('takemikazuchi', 'A6', 0, { l5: { r: 195 } });
  L5('takemikazuchi', 'B2', 0, { l5: { stun: 30 } });
  L5('takemikazuchi', 'B4', 0, { l5: { stun: 24 } });
  ADD('takemikazuchi', 'B3', { k: 'hit', t: 1700, m: 0.6, ranged: 1, r: 90, n: 3 });
  ADD('takemikazuchi', 'B6', { k: 'hit', t: 3100, m: 1.1, ranged: 1, r: 140, n: 4 });
  // 役小角
  L5('enno', 'A2', 0, { lv5x: 1 });
  L5('enno', 'A3', 1, { l5: { m: 1.6 } });
  ADD('enno', 'A4', { k: 'proj', t: 1100, m: 0.9, spr: 'ao_glide', hitFx: 'aka_strike' });
  ADD('enno', 'A6', { k: 'hit', t: 2100, m: 2.0, ranged: 1, r: 140, n: 4 });
  L5('enno', 'B2', 1, { l5: { n: 2, r: 110 } });
  L5('enno', 'B3', 0, { l5: { spd: 20 } });
  L5('enno', 'B4', 1, { l5: { dur: 3 } });
  L5('enno', 'B6', 1, { l5: { dur: 5 } });
  /* ---------- 2. 事件結算外層：套滿級 ---------- */
  const run1 = G.PEV.run.bind(G.PEV);
  G.PEV.run = function (P, e, c) { c = c || {}; const on = lv5(P, c.sid);
    if (e.l5only && !on) return;
    if (on && (e.l5 || e.l5k)) { const o = Object.assign({}, e, e.l5 || {}); if (e.l5k) for (const k in e.l5k) o[k] = (e[k] || 0) * e.l5k[k]; e = o; }
    if (G.P5 && G.P5.log) G.P5.log.push({ id: P.id, sid: c.sid, on, e });
    const r = run1(P, e, c); if (e.k === 'guard' && e.ctr && PY.hg) PY.hg.ctr = 1; return r; };
  /* ---------- 3. 護擋：投射判定＋白丸 A2 滿級反撞 ---------- */
  let hsx = null; const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { hsx = srcX; PY._a0 = null; try { return hh0.apply(this, arguments); } finally { hsx = null; if (PY._a0 != null) { PY.armorT = PY._a0; PY._a0 = null; } } };
  const ht0 = PY.heroTaken; PY.heroTaken = G.PEV.heroTaken = function (d, src, isProj) { const g = PY.hg, n0 = g ? g.n : 0;
    if (!isProj && hsx != null && Math.abs(hsx - H.x) > 120) isProj = true;
    const r = ht0.call(this, d, src, isProj);
    if (g && g.ctr && g.n < n0) { const P = g.P; let best = null, bd = 1e9; for (const e of G.E) { if (!alive(e)) continue; const q = Math.hypot(e.x - P.x, (e.y - P.y) * 1.6); if (q < bd && q < 260) { bd = q; best = e; } }
      if (best) { PY.dmg(P, best, 1.2, { ch: 'autonomous', big: 1 }); if (!best.boss && !best.bb) best.kb = (best.kb || 0) + Math.sign(best.x - P.x || 1) * 6; if (G.VX && G.VX.ring) G.VX.ring({ x: best.x, y: best.y, r1: 1.0, life: 14, col: '230,200,140' }); } }
    return r; };
  /* ---------- 4. 冷卻：葛葉 A2 滿級 −30% ---------- */
  const CDK = { kuzuha: { A2: 0.7 } };
  const cd0 = PY.cdOf; PY.cdOf = (P, ch) => { const v = cd0(P, ch), sid = PY.variant ? PY.variant(P.id, ch) : ch, k = CDK[P.id] && CDK[P.id][sid]; return k && lv5(P, sid) ? Math.round(v * k) : v; };
  /* ---------- 5. 能力值：隨主角成長 ---------- */
  const RK = { 坦: [0.45, 1.1, 1.2], 遠: [0.75, 0.6, 0.6], 控: [0.6, 0.65, 0.7], 破: [0.85, 0.85, 0.9], 癒: [0.4, 0.6, 0.7], 近: [0.8, 0.8, 0.85] };
  const st0 = PY.stats, SC_ = {}; PY.stats = id => { const now = performance.now(), c = SC_[id]; if (c && now - c.t < 200) return c.s;
    const s = st0(id), k = RK[PY.DEF[id].role], S = G.RPG && G.RPG.S;
    if (k && S) { const lp = (PY.data(id) || {}).lv || 1, lh = (G.RPG.d() || {}).lv || 1, f = Math.min(1, 0.55 + 0.45 * lp / Math.max(1, lh));
      s.atk = Math.max(s.atk, (S.atk || 0) * k[0] * f); s.hp = Math.max(s.hp, (H.hpMax || 0) * k[1] * f); s.def = Math.max(s.def, (S.def || 0) * k[2] * f); }
    SC_[id] = { t: now, s }; return s; };
  PY.statsFlush = () => { for (const k in SC_) delete SC_[k]; };
  /* ---------- 6. 出招回饋：腳下定位色環 ---------- */
  const COL = { autonomous: '235,235,235', command: '120,210,255', smallCombo: '140,255,170', grandCombo: '255,210,70' };
  const cast0 = PY.cast; PY.cast = function (P, ch, why) { const ok = cast0.apply(this, arguments);
    if (ok && ch !== 'ordinary' && G.VX && G.VX.ring) { const g = ch === 'grandCombo';
      G.VX.ring({ x: P.x, y: P.y, r1: g ? 2.2 : 1.3, life: g ? 30 : 20, col: COL[ch] || COL.autonomous, lw: g ? 0.14 : 0.1 });
      if (g) G.VX.ring({ x: P.x, y: P.y, r1: 1.4, life: 24, d: 6, col: COL.grandCombo, lw: 0.1 });
      if (P.say) P.say.ch = ch; }
    return ok; };
  G.P5 = { lv5, CDK, RK };
}));

/* ■ 99_partner6
 * 說明    : 夥伴第二批強化：
 *           1. 裝備詞條：冷卻縮減（招式冷卻，上限 40%）、吸血（傷害量回自己）、移動速度 對夥伴生效（原本只有攻防血暴擊）。
 *           2. 夥伴版靈紋：夥伴裝備上的靈紋，命中類效果減半——落雷、燃燒、冰凍、感電、破甲；風刃／斬月／震地改成重擊時在目標處追加一擊。
 *              紙鶴／紙狐／紙人替身／護法童子／怒氣／鬥氣、套裝、三神器維持只給主角。
 *           3. 隱藏夥伴動作補完：役小角＝前鬼（赤）／後鬼（青）常駐跟隨，出招時現身出手；建御雷＝大連攜召喚雷神分身、指令時神影出劍；
 *              源賴光＝鎮惡門改用完整架勢（先斬 → 架勢 → 反擊 → 收刀），事件不再壓縮。
 *           4. 補血看得清楚：被補的人頭上大號綠字「＋N 汐音」、夥伴到目標的光帶、腳下綠環；持續回血時頭上出現回血圖示。
 *           5. 招式說明改由招式資料算出（傷害、補血、護擋、減傷、控制秒數、冷卻），隨招式等級變；技能樹分兩行顯示「目前」與「滿級」。
 *           6. 茨木童子的灼燒畫身上火苗（共用 88_rune 的 G.FLAMES）。
 *           ・效能：裝備詞條每 30 幀合計一次（快取），不在每次出傷時讀裝備。
 * 依賴    : 49_party、50_party_kit、51_party_grow、60_pkit2、75_partyup、88_rune（G.RUNE、G.FLAMES）、97_partner5、76_vfx。
 */
G.MOD(980, '99_partner6', (function () {
  'use strict';
  const PY = G.PARTY, K = G.PKIT, H = G.H, A = G.ANIM, R = G.RPG; if (!PY || !K || !G.PEV) return;
  const ctx = G.ctx, TK = 1000 / 60, HH = G.FN.hh, S = G.FN.depth, alive = G.FN.alive;
  const RU = G.RUNE || {};
  /* ======================= 1. 裝備詞條＋靈紋（每 30 幀合計） ======================= */
  const EQ = {};   // id → { cdr, ls, spd, rn: {id: lv} }
  function scanEq() { for (const id in PY.DEF) { const c = PY.data(id), o = { cdr: 0, ls: 0, spd: 0, rn: {} };
      for (const k in (c && c.eq) || {}) { const it = c.eq[k]; if (!it) continue; const st = R.itemStats(it); o.cdr += st.cdr || 0; o.ls += st.ls || 0; o.spd += st.spd || 0;
        if (RU.ensure) RU.ensure(it); if (it.rn) for (const [r, l] of it.rn) o.rn[r] = Math.max(o.rn[r] || 0, l); }
      EQ[id] = o; } }
  const eq = id => EQ[id] || { cdr: 0, ls: 0, spd: 0, rn: {} };
  const cd0 = PY.cdOf; PY.cdOf = (P, ch) => { const v = cd0(P, ch), r = Math.min(65, Math.min(40, eq(P.id).cdr) + (G.PEAK ? 2.5 * G.PEAK.fl('gourei') : 0)); return r > 0 ? Math.round(v * (1 - r / 100)) : v; };
  const SPD0 = {}; for (const id in PY.DEF) SPD0[id] = PY.DEF[id].spd;
  const LVM = [0, 1.0, 1.3, 1.7], rcd = {};
  const ready = (P, k, s) => { const key = P.id + k; if ((rcd[key] || 0) > G.t) return false; rcd[key] = G.t + Math.round(s * 60); return true; };
  const chest = e => e.y - HH() * (e.ratio || 1) * S(e.y) * 0.55;
  function rdmg(e, coef, P) { if (!alive(e)) return; G.damageOni(e, coef, false, false, { rune: 1, party: P, atk: PY.stats(P.id).atk, crit: 0, critD: 150 }); }
  function nearest(x, y, r, skip) { let b = null, bd = r; for (const e of G.E) { if (!alive(e) || e === skip) continue; const d = Math.hypot(e.x - x, (e.y - y) * 1.6); if (d < bd) { bd = d; b = e; } } return b; }
  function partnerRunes(P, e, big) { const rn = eq(P.id).rn, VX = G.VX || {}; if (!Object.keys(rn).length) return;
    const L = k => LVM[rn[k] || 1] * 0.5;
    if (rn.rai && Math.random() < 0.12 && ready(P, 'rai', 1)) { VX.bolt && VX.bolt({ x0: e.x, y0: chest(e) - HH() * 2.2, x1: e.x, y1: chest(e), col: '207,224,255', life: 12 }); rdmg(e, 1.5 * L('rai'), P);
      const n = nearest(e.x, e.y, HH() * 2.5, e); if (n) { VX.bolt && VX.bolt({ x0: e.x, y0: chest(e), x1: n.x, y1: chest(n), col: '207,224,255', life: 10 }); rdmg(n, 0.6 * L('rai'), P); } }
    if (rn.en && Math.random() < 0.1 && RU.burn) RU.burn(e);
    if (rn.hyo && Math.random() < 0.5 && RU.frost) RU.frost(e);
    if (rn.den && Math.random() < 0.08 && RU.shock) RU.shock(e);
    if (rn.ha && big && RU.armor) RU.armor(e);
    const fin = big && ['kaze', 'zan', 'shin'].find(k => rn[k]); if (fin && ready(P, fin, 3)) { const col = { kaze: '170,255,225', zan: '255,240,192', shin: '235,200,140' }[fin];
      VX.ring && VX.ring({ x: e.x, y: e.y, r1: 1.4, life: 16, col, lw: 0.1 }); if (fin === 'shin') { VX.crack && VX.crack({ x: e.x, y: e.y, r: 0.9 }); for (const q of G.E) if (alive(q) && Math.hypot(q.x - e.x, (q.y - e.y) * 1.6) < HH() * 1.2) rdmg(q, 0.7 * L('shin') * 2, P); }
      else rdmg(e, (fin === 'zan' ? 0.8 : 0.6) * L(fin) * 2, P); } }
  const do0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const P = opt && opt.party && !opt.rune ? opt.party : null, h0 = e && e.hp;
    const r = do0.apply(this, arguments);
    if (P && P.id && e && e.hp < h0) { const ls = eq(P.id).ls; if (ls > 0 && P.hp > 0) P.hp = Math.min(P.hpMax, P.hp + (h0 - Math.max(0, e.hp)) * ls / 100);
      try { partnerRunes(P, e, big); } catch (x) { console.warn('p rune', x); } }
    return r; };
  if (G.RUNE && !RU.burn) console.warn('99_partner6：88_rune 沒有匯出 burn／frost（靈紋夥伴版的狀態類會略過）');
  /* ======================= 2. 隱藏夥伴動作 ======================= */
  const SUM = [];   // { P, u, k, x, y, t, dur, a, face, after }
  const unitOf = P => A.get(PY.DEF[P.id].unit(P));
  const scaleOf = P => HH() * PY.DEF[P.id].ratio * S(P.y) / PY.DEF[P.id].refH(P);
  function sumPlay(P, clip, o) { const u = unitOf(P), r = u && u.act[clip]; if (!r) return null; const s = Object.assign({ P, u, clip, r, t: 0, dur: A.dur(r), face: P.face, a: 1 }, o || {}); SUM.push(s); return s; }
  /* 役小角：前鬼／後鬼常駐 */
  const SK = {};   // enno 的式神狀態
  function shiki(P) { let o = SK[P.id]; if (!o) o = SK[P.id] = { off: 1, aka: { x: P.x, y: P.y, st: 'manifest', t: 0 }, ao: { x: P.x, y: P.y, st: 'manifest', t: 0 } }; return o; }
  /* r3.293.4：前鬼、後鬼只在戰鬥時出來：附近有敵人才現身（播現身動作），敵人清光 3 秒後收回；對話、過場時不出現 */
  const busy = () => (G.DLG && G.DLG.active && G.DLG.active()) || !!G.SC.trans || G.mode !== 'play';
  function fighting(P, o) { if (busy()) return false; if (G.E.some(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train && e.alpha !== 0 && Math.abs(e.x - P.x) < 700 && Math.abs(e.y - P.y) < 400)) o.lastF = G.t; return G.t - (o.lastF || -1e9) < 180; }
  function shikiStep(P) { const o = shiki(P), f = P.face || 1, hh = HH() * S(P.y);
    if (!fighting(P, o)) { o.off = 1; return; }
    if (o.off) { o.off = 0; const g0 = { aka: [P.x - f * hh * 0.55, P.y + 8], ao: [P.x - f * hh * 0.2, P.y - 4] }; for (const k of ['aka', 'ao']) { const s = o[k]; s.x = g0[k][0]; s.y = g0[k][1]; s.st = 'manifest'; s.t = 0; } }
    const goal = { aka: [P.x - f * hh * 0.55, P.y + 8], ao: [P.x - f * hh * 0.2, P.y - 4] };
    /* r3.213.0：換地圖（或被傳送拉開很遠）時，前鬼後鬼直接出現在役小角身邊，跟夥伴一樣；原本留在舊座標再慢慢滑過來，看起來像從遠處跑來 */
    const far = o.sid !== G.SC.id; o.sid = G.SC.id;
    for (const k of ['aka', 'ao']) { const s = o[k]; s.t += TK; if (far || Math.hypot(goal[k][0] - s.x, goal[k][1] - s.y) > hh * 3.5) { s.x = goal[k][0]; s.y = goal[k][1]; if (s.st !== 'idle') { s.st = 'idle'; s.t = 0; } }
      if (s.st === 'strike' || s.st === 'away') { if (s.t > 720) { s.st = 'manifest'; s.t = 0; s.x = goal[k][0]; s.y = goal[k][1]; } continue; }
      if (s.st === 'manifest' && s.t > 720) { s.st = 'idle'; s.t = 0; }
      s.x += (goal[k][0] - s.x) * 0.12; s.y += (goal[k][1] - s.y) * 0.12; s.face = f; } }
  function shikiDraw(P) { const u = unitOf(P); if (!u) return; const o = shiki(P), sc = scaleOf(P); if (o.off !== 0 || busy()) return;   /* 還沒開打（off 未定）也不畫 */
    for (const k of ['ao', 'aka']) { const s = o[k]; if (s.st === 'away') continue;
      const clip = s.st === 'strike' ? (k === 'aka' ? 'enno_aka_strike' : 'enno_ao_wing_guard') : s.st === 'manifest' ? 'enno_' + k + '_manifest' : (k === 'aka' ? 'enno_aka_bound' : 'enno_ao_glide');
      const r = u.act[clip]; if (!r) continue; const loop = s.st === 'idle', fr = A.frameAt(Object.assign({}, r, { loop }), s.st === 'idle' ? (G.t * TK + (k === 'ao' ? 300 : 0)) : s.t);
      const fly = k === 'ao' ? -HH() * S(s.y) * (0.55 + 0.06 * Math.sin(G.t * 0.06)) : 0;
      if (G.shE) G.shE(ctx, s.x, s.y, 14 * sc * 1.2, 4 * sc * 1.2, null, .22);
      A.draw(u, fr, s.x, s.y + fly, sc * (k === 'ao' ? 0.95 : 1.05) * (fr[8] || 1), (s.face || 1) < 0, 1); } }
  function shikiAct(P, ev, c) { const o = shiki(P), e = alive(c && c.tg) ? c.tg : P.tg;
    if (ev.k === 'proj') { o.ao.st = 'away'; o.ao.t = 0; return; }   // 後鬼化成投射物飛出去（投射圖就是後鬼滑翔）
    if (ev.k === 'hit' && e) { const s = o.aka; s.st = 'strike'; s.t = 0; s.x = e.x - Math.sign(e.x - P.x || 1) * HH() * 0.4; s.y = e.y + 2; s.face = Math.sign(e.x - s.x) || 1;
      G.VX && G.VX.ring && G.VX.ring({ x: s.x, y: s.y, r1: 0.9, life: 14, col: '255,120,90', lw: 0.08 }); }
    if ((ev.k === 'armor' || ev.k === 'zone') && o.ao.st !== 'away') { o.ao.st = 'strike'; o.ao.t = 0; } }
  /* 建御雷：神影 */
  function godAct(P, c) { if (!c || c.ch === 'ordinary' || c._god) return; c._god = 1; const big = c.ch === 'grandCombo';
    const s = sumPlay(P, big ? 'takemikazuchi_god_ultimate' : c.ch === 'command' ? 'takemikazuchi_god_attack' : null, { god: 1, a: 0.88 }); if (!s) return;
    if (big) G.VX && G.VX.flash && G.VX.flash(2);
    s.after = () => sumPlay(P, 'takemikazuchi_god_dismiss', { god: 1, a: 0.8 }); }
  /* 源賴光：鎮惡門＝先斬 → 架勢 → 反擊 → 收刀 */
  const YB6 = K.yorimitsu && K.yorimitsu.B6;
  if (YB6) { YB6.noFit = 1; YB6.ev.push({ k: 'pose', t: 3000 }); YB6.ev.sort((a, b) => a.t - b.t); }
  function yoriStep(P) { const c = P.cur; if (!c || c.sid !== 'B6') return; const u = unitOf(P); if (!u) return; const X = u.act;
    const main = X.yorimitsu_R13, hold = X.yorimitsu_R13_hold, ctr = X.yorimitsu_R13_counter, ex = X.yorimitsu_R13_exit; if (!main || !hold || !ctr) return;
    const d1 = A.dur(main);
    if (c.t < d1) return;
    if (c.t < 2000) { if (P.r !== hold) { P.r = hold; P.ms = 0; P.loop = true; } return; }
    if (c.t < 2000 + A.dur(ctr)) { if (P.r !== ctr) { P.r = ctr; P.ms = 0; P.loop = false; } return; }
    if (ex && P.r !== ex) { P.r = ex; P.ms = 0; P.loop = false; } }
  /* ======================= 3. 補血看得清楚 ======================= */
  const FL = [];   // 浮字
  function healFx(P, o, amt) { const VX = G.VX || {}, y = o.y - HH() * S(o.y) * ((o === H ? 1 : PY.DEF[o.id] ? PY.DEF[o.id].ratio : 1)) - 14;
    const who = PY.DEF[P.id] ? PY.DEF[P.id].name : '', old = FL.find(f => f.o === o && f.who === who && f.t < 50);   /* r3.688.0：1 秒內同一人補同一人＝合成一個數字；字縮小、放到被補者側邊 */
    if (old) { old.n += amt; old.v = '+' + Math.round(old.n); old.t = 4; } else FL.push({ x: o.x + HH() * S(o.y) * 0.32, y, v: '+' + Math.round(amt), n: amt, o, who, t: 0 });
    VX.ring && VX.ring({ x: o.x, y: o.y, r1: 1.2, life: 22, col: '120,255,150', lw: 0.1 });
    /* r3.596.0：拿掉補血者→被補者的綠色光束 */
    o.healGlow = 24; }
  function drawFloat() { for (let i = FL.length - 1; i >= 0; i--) { const f = FL[i]; f.t++; if (f.t > 70) { FL.splice(i, 1); continue; }
      const a = Math.min(1, (70 - f.t) / 20), y = f.y - f.t * 0.5, sc = f.t < 8 ? 1 + (8 - f.t) * 0.06 : 1; ctx.save(); ctx.globalAlpha = a; ctx.translate(f.x, y); ctx.scale(sc, sc);
      ctx.font = `900 ${14 * G.FS()}px ${G.FONT_S}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,40,20,.9)'; ctx.strokeText(f.v, 0, 0); ctx.fillStyle = '#8dff9a'; ctx.fillText(f.v, 0, 0);
      if (f.who) { ctx.font = `700 ${10 * G.FS()}px ${G.FONT}`; ctx.lineWidth = 3; ctx.strokeText(f.who, 0, 15); ctx.fillStyle = '#d8ffd8'; ctx.fillText(f.who, 0, 15); } ctx.restore(); } }
  function drawRegen() { const L = new Set(); for (const r of PY.regen || []) for (const o of r.L) L.add(o);
    for (const o of L) { const y = o.y - HH() * S(o.y) * (o === H ? 1.18 : (PY.DEF[o.id] ? PY.DEF[o.id].ratio * 1.18 : 1.18)) - 12, a = 0.6 + 0.3 * Math.sin(G.t * 0.12);
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#3fbf5a'; ctx.beginPath(); ctx.arc(o.x, y, 7, 0, 6.283); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(o.x - 4, y - 1.2, 8, 2.4); ctx.fillRect(o.x - 1.2, y - 4, 2.4, 8); ctx.restore(); }
    for (const o of [H].concat(PY.list)) if (o.healGlow > 0) { o.healGlow--; const a = o.healGlow / 24, hh = HH() * S(o.y) * (o === H ? 1 : (PY.DEF[o.id] || { ratio: 1 }).ratio);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * a; ctx.drawImage(HGL || healSpr(), o.x - hh * 0.5, o.y - hh * 1.25, hh, hh * 1.4); ctx.restore(); } }
  /* 回血時身上的綠光：四邊都淡出（原本是一塊方形，晚上看得到直邊） */
  let HGL = null; function healSpr() { const c = HGL = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), g = q.createRadialGradient(32, 40, 0, 32, 40, 30); g.addColorStop(0, 'rgba(120,255,150,1)'); g.addColorStop(0.45, 'rgba(120,255,150,.5)'); g.addColorStop(1, 'rgba(120,255,150,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); return c; }
  /* ======================= 4. 事件外層（放在 97_partner5 之後） ======================= */
  const run2 = G.PEV.run.bind(G.PEV);
  G.PEV.run = function (P, ev, c) {
    if (ev.k === 'pose') return;
    if (ev.k === 'heal') { const T = [H].concat(PY.list), h0 = T.map(o => o.hp), n0 = G.NUMS.length; const r = run2(P, ev, c);
      let any = 0; T.forEach((o, i) => { const d = o.hp - h0[i]; if (d > 0) { any = 1; healFx(P, o, d); } }); if (any) G.NUMS.splice(n0, G.NUMS.length - n0);   // 用大字取代小字
      return r; }
    const r = run2(P, ev, c);
    try { if (P.id === 'enno') shikiAct(P, ev, c); } catch (x) { console.warn('hid', x); }
    return r; };
  /* 持續回血的跳字也改大字（每秒一次） */
  const cast0 = PY.cast; PY.cast = function (P, ch) { const ok = cast0.apply(this, arguments); if (ok && P.id === 'takemikazuchi' && P.cur) try { godAct(P, P.cur); } catch (x) {} return ok; };   // 出招當下就現神影
  /* ======================= 5. 招式說明（由資料算出） ======================= */
  const CHN = { autonomous: '自主', command: '指令', smallCombo: '小連攜', grandCombo: '大連攜', ordinary: '普攻' };
  const f1 = v => (Math.round(v * 10) / 10).toString();
  PY.descOf = function (id, sid, L) { const kit = K[id], sk = kit && kit[sid]; if (!sk) return ''; L = Math.max(1, Math.min(5, L || 1));
    const on5 = L >= 5, out = [], dm = 1 + 0.15 * (L - 1), hm = 1 + 0.2 * (L - 1), dl = 1 + 0.15 * (L - 1), du = 1 + 0.1 * (L - 1); let m = 0, n = 0; const heals = [];
    let rUp = 0, kbUp = 0, gp = 0, ctr = 0, mx = 0, guard = 0, dr = 0, dur = 0, stun = 0, root = 0, slowT = 0, burn = 0, kb = 0, pierce = 0, ign = 0, fc = 0, armor = 0, spd = 0, extra = 0, all = 0, cleanse = 0, taunt = 0;
    for (let e of sk.ev) { if (e.l5only && !on5) continue; if (e.l5only) extra++; if (on5 && (e.l5 || e.l5k || e.lv5n)) { const o = Object.assign({}, e, e.l5 || {}); if (e.lv5n) o.n = e.lv5n; if (e.l5 && e.l5.r && e.r) rUp = Math.max(rUp, e.l5.r / e.r - 1); if (e.l5 && e.l5.kb && e.kb) kbUp = 1; if (e.l5k) for (const k in e.l5k) o[k] = (e[k] || 0) * e.l5k[k]; e = o; }
      if (e.k === 'hit' || e.k === 'proj') { const t = e.lv5x && on5 ? 2 : 1; m += e.m * t; n += t; }
      else if (e.k === 'zone' && e.m) { m += e.m; n++; }
      if (e.k === 'heal') { heals.push(e.pct * hm); if (e.all) all = 1; }
      if (e.k === 'guard') { guard += (e.n || 1) + (L >= 4 ? 1 : 0); if (e.proj) gp = 1; if (e.ctr) ctr = 1; }
      if (e.k === 'self' || (e.k === 'zone' && e.dr)) { dr = Math.max(dr, Math.min(0.7, e.dr * dl)); dur = Math.max(dur, e.dur * du); }
      if (e.k === 'zone' && !e.dr && e.dur > 1) dur = Math.max(dur, e.dur);
      if (e.stun) stun = Math.max(stun, e.stun); if (e.root) root = Math.max(root, e.root); if (e.slowT || e.slow) slowT = Math.max(slowT, e.slowT || (e.k === 'zone' ? e.dur : 2));
      if ((e.k === 'zone' && e.max) || ((e.k === 'hit' || e.k === 'proj') && (e.n || 0) > 1)) mx = Math.max(mx, e.max || e.n); if (e.pierce) mx = Math.max(mx, e.pierce + 1);
      if (e.burn) burn = Math.max(burn, e.burn); if (e.kb) kb = Math.max(kb, e.kb); if (e.pierce) pierce = Math.max(pierce, e.pierce); if (e.ign) ign = Math.max(ign, e.ign); if (e.fc) fc = 1;
      if (e.k === 'armor') armor = Math.max(armor, e.dur); if (e.spd || e.z === 'haste') spd = Math.max(spd, e.spd || 10); if (e.k === 'cleanse') cleanse = 1; if (e.k === 'taunt') taunt = e.max || 3; }
    if (m) out.push('傷害 ' + Math.round(m * dm * 100) + '%' + (n > 1 ? '（' + n + ' 段）' : ''));
    if (heals.length) out.push((all ? '全隊' : '最傷者') + '回復 ' + heals.map(v => f1(v) + '%').join('＋'));
    if (guard) out.push((gp ? '投射' : '') + '護擋 ' + guard + ' 次（頭目改減傷 60%）' + (ctr ? '・擋下後反撞 120%' : '')); if (dr) out.push('減傷 ' + Math.round(dr * 100) + '%' + (dur ? ' ' + f1(dur) + ' 秒' : '')); else if (dur) out.push('持續 ' + f1(dur) + ' 秒');
    if (stun) out.push('失衡 ' + f1(stun / 60) + ' 秒'); if (root) out.push('束縛 ' + f1(root / 60) + ' 秒'); if (slowT) out.push('緩速 ' + f1(slowT) + ' 秒');
    if (burn) out.push('灼燒 ' + burn + ' 次'); if (kb) out.push(kbUp ? '推退加倍' : '推退'); if (rUp) out.push('範圍 +' + Math.round(rUp * 100) + '%'); if (pierce) out.push('穿透 ' + pierce); if (ign) out.push('無視防禦 ' + ign + '%'); if (fc) out.push('必定會心');
    if (armor) out.push('你抗硬直 ' + f1(armor) + ' 秒'); if (spd) out.push('移速 +' + spd + '%'); if (cleanse) out.push('淨化'); if (taunt) out.push('嘲諷 ' + taunt + ' 隻');
    if (mx > 1) out.push('最多 ' + mx + ' 隻'); if (extra) out.push('追加 ' + extra + ' 段');
    const ch = PY.TREE[id] && PY.TREE[id].n[sid] ? PY.TREE[id].n[sid].ch : sid;   // 實際冷卻：招式秒數 × 75_partyup（自主／指令 ×0.5、小連攜 ×0.75）× 滿級 × 裝備冷卻縮減
    if (sk.cd || ch === 'autonomous' || ch === 'command' || ch === 'smallCombo') { let cd = (sk.cd || { autonomous: 12, command: 21, smallCombo: 8 }[ch]) * (ch === 'smallCombo' ? 0.75 : ch === 'grandCombo' ? 1 : 0.5);
      if (G.P5 && G.P5.CDK && G.P5.CDK[id] && G.P5.CDK[id][sid] && on5) cd *= G.P5.CDK[id][sid]; cd *= 1 - Math.min(40, eq(id).cdr) / 100; if (ch !== 'grandCombo') out.push('冷卻 ' + f1(cd) + ' 秒'); }
    return out.join('・'); };
  const mt0 = PY.moveText; PY.moveText = (id, ch) => { const k = PY.variant ? PY.variant(id, ch) : ch, sk = K[id] && (K[id][k] || K[id][ch]); if (!sk) return mt0 ? mt0(id, ch) : '';
    const P = PY.list.find(q => q.id === id) || { id }, L = PY.skLv ? PY.skLv(P, ch) : 1; return sk.name + '（' + (CHN[ch] || '') + ' Lv' + L + '）：' + PY.descOf(id, K[id][k] ? k : ch, L); };
  PY.nodeText = (id, k) => { const nd = PY.TREE[id].n[k], L = PY.nodeLv(id, k); if (nd.ch === 'p') return [nd.d + (L ? '　目前 Lv' + L : ''), ''];
    return [PY.descOf(id, k, Math.max(1, L)), PY.descOf(id, k, 5)]; };
  /* ======================= 6. 掛勾 ======================= */
  let tk = 0; const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); tk++;
    if (tk % 30 === 1) { try { scanEq(); } catch (x) { console.warn('eq', x); } for (const id in PY.DEF) PY.DEF[id].spd = SPD0[id] * (1 + Math.min(30, eq(id).spd) / 100); }
    for (const P of PY.list) { if (P.id === 'enno') shikiStep(P); if (P.id === 'yorimitsu') yoriStep(P); }
    for (let i = SUM.length - 1; i >= 0; i--) { const s = SUM[i]; s.t += TK; if (s.t >= s.dur) { SUM.splice(i, 1); if (s.after) s.after(); } } };
  const df0 = G.drawFx; G.drawFx = function (Z) { const r = df0.apply(this, arguments);
    try { for (const P of PY.list) { if (P.id === 'enno' && P.st !== 'down') shikiDraw(P); }
      for (const s of SUM) { const P = s.P, sc = scaleOf(P), fr = A.frameAt(s.r, s.t); const y = s.god ? P.y - HH() * S(P.y) * PY.DEF[P.id].ratio * 0.72 : P.y;
        ctx.save(); ctx.shadowColor = 'rgba(255,230,140,.9)'; ctx.shadowBlur = 14; A.draw(s.u, fr, P.x - (P.face || 1) * HH() * 0.55, y - HH() * 0.15, sc * 1.3 * (fr[8] || 1), (P.face || 1) < 0, s.a * 0.82); ctx.restore(); }
      for (const e of G.E) if (e.burn && alive(e) && !(e.st2 && e.st2.bnT > 0) && G.FLAMES) G.FLAMES(e, e.burn.n > 2 ? 3 : 2);
      drawRegen(); drawFloat(); } catch (x) { console.warn('p6 draw', x); }
    return r; };
}));

/* ■ 167_pskill
 * 內容    : 1. 專長（每位兩個，看夥伴等級開放；夥伴頁「屬性」分頁下方列出）：
 *              白丸　鎮守：自己受傷 −30%，主角在他身邊受傷 −10%｜反震：替主角擋下攻擊時，震回去一次
 *              颯　　遠射：離目標越遠越痛（最多 +30%）｜看破：每 12 秒標記目標，主角下一擊必定會心
 *              葛葉　弱印：被她打中的敵人 5 秒內受到所有傷害 +15%｜狐火結界：每 15 秒讓主角身邊的敵人緩速 4 秒
 *              茨木　破守：打中後敵人防禦 −30%（6 秒）｜逆境：自己血越少打越痛（最多 +40%）
 *              汐音　急救：主角血量低於四成時立刻補 15%（20 秒一次）｜潮音護：每 18 秒讓主角接下來 2 次受傷減半
 *              賴光　會心：會心率 +15%｜護主：主角被打時，立刻對出手的敵人補一刀（4 秒一次）
 *              建御雷 破守：同茨木｜連雷：每第 3 次普攻落雷，連到附近最多 3 隻
 *              役小角 牽步：打中的敵人緩速 3 秒｜式鬼：每 8 秒前鬼、後鬼各追打一隻
 *           2. 看得懂：近戰普攻先往前踏一步；白丸、茨木普攻帶爪痕／震波；茨木普攻改成上勾拳→重拳→下砸輪流；
 *              白丸的護衛加長到 6 秒、可擋 2 次，擋下時主角身前有護盾並跳「擋」。
 * 依賴    : 49_party、50_party_kit（PY.hg／heroTaken／dmg）、03_actors、88_rune（G.AFX）、51_party_grow（夥伴頁）。
 */
G.MOD(1530, '167_pskill', (function () {
  'use strict';
  const PY = G.PARTY, H = G.H, SC = G.SC; if (!PY || !PY.DEF) return;
  const lvOf = id => { try { return PY.data(id).lv || 1; } catch (e) { return 1; } }, has = (id, n) => lvOf(id) >= (n === 1 ? 20 : 50);
  const find = id => (PY.list || []).find(P => P && P.id === id && P.st !== 'down'), alive = e => e && e.st !== 'dead' && G.E.indexOf(e) >= 0 && !(e.delay > 0);
  const dist = G.FN.dist16, HH = G.FN.hhAt, AX = () => G.AFX;
  const say = (x, y, t, col) => G.NUMS.push({ x, y, v: t, t: 0, pop: G.t, col: col || '#ffe9a8', txt: 1 });
  const fx = (u, c, o) => { const A = AX(); if (A) A.play(u, c, Object.assign({ fb: () => { } }, o)); };
  const nfx = (n, o, old) => { if (G.ART2 && G.ART2.fx(n, o)) return true; if (old) old(); return false; };   /* r3.231.0：新補的專長特效（x2_pt）；圖還沒載好就用原本的頂著 */
  PY.SPEC = G.DATA['167_pskill']['PY.SPEC'];
  PY.specOn = has;
  const CD = {}; const ready = (k, n) => { if ((CD[k] || 0) > G.t) return false; CD[k] = G.t + n; return true; };
  let veil = 0, inFx = 0;

  /* ---------- 傷害：夥伴打人／主角打被標記的敵人 ---------- */
  const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const P = opt && opt.party, id = P && typeof P === 'object' ? P.id : null, h0 = e ? e.hp : 0;
    try { if (id === 'hayate' && has(id, 1) && P.x !== undefined) mult *= 1 + Math.min(0.3, Math.hypot(e.x - P.x, e.y - P.y) / 1000);
      if (id === 'ibaraki' && has(id, 2) && P.hpMax) mult *= 1 + 0.4 * (1 - Math.max(0, P.hp) / P.hpMax);
      if (!P && e && e._hmk > 0) { fc = true; e._hmk = 0; say(e.x, e.y - HH(e.y) * (e.ratio || 1) - 10, '看破', '#bfe8ff'); } } catch (x) { }
    const r = dm0.call(this, e, mult, big, fc, opt);
    try { if (id && e && e.hp < h0 && !inFx) { e.db = e.db || {};
        if (id === 'kuzuha' && has(id, 1) && !(e._pvT > 0)) { e.db.vuln = (e.db.vuln || 0) + 15; e._pvT = 300; }
        else if (id === 'kuzuha' && e._pvT > 0) e._pvT = 300;
        if (id === 'enno' && has(id, 1)) { e.db.slow = Math.max(e.db.slow || 0, 1); e.slowT = Math.max(e.slowT || 0, 180); }
        if ((id === 'ibaraki' || id === 'takemikazuchi') && has(id, 1)) { if (!(e.db.defT > 60)) { const k = HH(e.y) * (e.ratio || 1); nfx('fx_armor_crack', { tpf: 4, hold: 10, size: k * 1.1, at: () => alive(e) ? [e.x, e.y - k * 0.55, 0] : null }); } e.db.def = Math.max(e.db.def || 0, 30); e.db.defT = Math.max(e.db.defT || 0, 360); (e.st2 = e.st2 || {}).ha = 360; }
        if (id === 'hayate' && has(id, 1) && P.x !== undefined && Math.hypot(e.x - P.x, e.y - P.y) > 300 && ready('long', 40)) { const k = HH(e.y), dx = e.x - P.x, dy = (e.y - P.y) * 0.6; nfx('fx_hayate_longshot', { x: e.x - dx * 0.25, y: e.y - k * 0.55 - dy * 0.25, size: k * 2.6, by: 'w', tpf: 3, flip: dx < 0, ang: Math.atan2(dy, Math.abs(dx)) * (dx < 0 ? -1 : 1) }); }
        if (P.cur && P.cur.ch === 'ordinary' && !opt.rune) { const k = HH(e.y) * (e.ratio || 1);   // 普攻命中：看得見的一擊
          if (id === 'shiro') fx('fx_common', 'weapon_claw_a', { x: e.x, y: e.y - k * 0.5, size: k * 1.1, by: 'h', flip: P.face < 0, tpf: 3, tint: '236,206,150' });
          if (id === 'ibaraki') fx('b_ibaraki', 'ibaraki_shock_wave', { x: e.x, y: e.y - k * 0.2, size: k * 1.2, by: 'h', tpf: 3 }); } } } catch (x) { }
    return r; };

  /* ---------- 出招：茨木三段、建御雷連雷、近戰踏步 ---------- */
  const IB = [['uppercut', 440], ['heavy_punch', 700], ['overhead_drop', 650]]; let ibN = 0, tkN = 0, rageT = 0;
  const c0 = PY.cast; PY.cast = function (P, ch, why) { let back = null;
    try { if (P.id === 'ibaraki' && ch === 'ordinary') { const k = G.PKIT.ibaraki.ordinary, def = PY.DEF.ibaraki, un = G.ANIM.get(def.unit(P)); let u = IB[ibN % 3]; if (ibN % 3 === 2 && G.ART2) { const nm = G.ART2.clip(P, 'sweep', 'ordinary', [250]); if (nm) u = [nm, 250]; }   /* r3.231.0：第三段＝新補的鬼臂橫掃 */
        if (k && k.ev && k.ev[0] && un && un.act[(def.pre || '') + u[0]]) { back = [k, k.clip, k.ev[0].t]; k.clip = u[0]; k.ev[0].t = u[1]; } } } catch (x) { }
    const r = c0.apply(this, arguments); if (back) { back[0].clip = back[1]; back[0].ev[0].t = back[2]; }
    try { if (r) { const def = PY.DEF[P.id]; if (P.id === 'ibaraki' && ch === 'ordinary') ibN++;
        if (ch === 'ordinary' && !def.ranged && alive(P.tg)) P.lg = 9;   // 往前踏一步再打
        if (P.id === 'takemikazuchi' && ch === 'ordinary' && has('takemikazuchi', 2) && ++tkN % 3 === 0) { const t = P.tg; G.STORY.later(26, () => chain(P, t)); } } } catch (x) { }
    return r; };
  function chain(P, t) { if (!alive(t) || !find(P.id)) return; const L = G.E.filter(e => alive(e) && dist(e, t) < 240).sort((a, b) => dist(a, t) - dist(b, t)).slice(0, 3); inFx++;
    try { L.forEach((e, i) => { const k = HH(e.y); nfx('fx_takemi_chain', { x: e.x, y: e.y + k * 0.1, size: k * 3.0, by: 'h', anc: 'b', tpf: 3, delay: i * 5, flip: i % 2 === 1 }, () => fx('b_izanami', 'izanami_thunder', { x: e.x, y: e.y, size: k * 2.6, by: 'h', anc: 'b', tpf: 3, delay: i * 5 })); PY.dmg(P, e, i ? 0.6 : 0.9, { ch: 'autonomous' }); }); } finally { inFx--; } if (L.length) say(P.x, P.y - HH(P.y) * 1.3, '連雷', '#c9b8ff'); }

  /* ---------- 主角受傷：白丸鎮守／反震、潮音護、賴光護主 ---------- */
  const ht0 = PY.heroTaken; PY.heroTaken = G.PEV.heroTaken = function (d, src, isProj) { const g = PY.hg, n0 = g ? g.n : 0; let r = ht0.apply(this, arguments);
    try { const sh = find('shiro'); if (!alive(src)) { src = null; let bd = 260; for (const e of G.E) { if (!alive(e)) continue; const q = dist(e, H) - (e.st === 'atk' ? 120 : 0); if (q < bd) { bd = q; src = e; } } }   // 招式打到主角時沒有帶來源：找最近、正在出手的那隻
      if (g && g.P && g.P.id === 'shiro' && (PY.hg ? PY.hg.n : 0) < n0) { say(H.x, H.y - HH(H.y) * 1.25, '擋', '#f3d98a'); ward(22);
        if (has('shiro', 2) && alive(src) && sh) { inFx++; try { PY.dmg(sh, src, 1.5, { ch: 'autonomous', big: 1 }); } finally { inFx--; } if (!src.boss && !src.bb) src.kb = (src.kb || 0) + Math.sign(src.x - H.x || 1) * 8; nfx('fx_shiro_rebound', { x: src.x - Math.sign(src.x - H.x || 1) * HH(src.y) * 0.3, y: src.y - HH(src.y) * 0.5, size: HH(src.y) * 1.8, by: 'w', tpf: 3, flip: src.x < H.x }, () => fx('b_ibaraki', 'ibaraki_shock_wave', { x: src.x, y: src.y - HH(src.y) * 0.2, size: HH(src.y) * 1.4, by: 'h', tpf: 3, tint: '236,206,150' })); say(src.x, src.y - HH(src.y) * (src.ratio || 1) - 8, '反震', '#f3d98a'); } }
      if (r > 0 && sh && has('shiro', 1) && dist(sh, H) < 170) r = Math.max(1, Math.round(r * 0.9));
      if (r > 0 && veil > 0) { veil--; r = Math.max(1, Math.round(r * 0.5)); say(H.x, H.y - HH(H.y) * 1.25, '潮音護', '#9fe8e0'); nfx('fx_shion_veil', { x: H.x, y: H.y + HH(H.y) * 0.08, size: HH(H.y) * 1.5, by: 'h', anc: 'b', tpf: 4, fr: [3, 5] }, () => fx('p_shion_fx', 'freeze_snap', { x: H.x, y: H.y - HH(H.y) * 0.5, size: HH(H.y) * 1.3, by: 'h', tpf: 3, tint: '150,230,225' })); }
      const yo = find('yorimitsu'); if (r > 0 && yo && has('yorimitsu', 2) && alive(src) && dist(src, yo) < 420 && ready('yori', 240)) { const k = HH(src.y) * (src.ratio || 1);
        nfx('fx_yorimitsu_follow', { x: src.x, y: src.y - k * 0.5, size: k * 1.7, by: 'h', flip: yo.x > src.x, tpf: 3 }, () => fx('b_mb_zenki', 'zenki_cleave_slash', { x: src.x, y: src.y - k * 0.5, size: k * 1.5, by: 'h', flip: yo.x > src.x, tpf: 3, tint: '236,236,246' })); inFx++; try { PY.dmg(yo, src, 1.5, { ch: 'autonomous', big: 1 }); } finally { inFx--; } say(yo.x, yo.y - HH(yo.y) * 1.3, '護主', '#fff3d6'); }
    } catch (x) { }
    return r; };
  if (PY.hurt) { const ph0 = PY.hurt; PY.hurt = function (P, atk) { if (P && P.id === 'shiro' && has('shiro', 1)) arguments[1] = atk * 0.7; return ph0.apply(this, arguments); }; }
  { const ps0 = PY.stats; PY.stats = function (id) { const s = ps0.apply(this, arguments); if (id === 'yorimitsu' && has(id, 1) && s && !s._sp) { s.crit += 15; s._sp = 1; } return s; }; }

  /* ---------- 白丸的護盾（r3.233.0）：主角高度、80% 不透明、在主角前方、跟著主角轉向；放招時顯示 1 秒，之後只在擋下攻擊時跳出來 ---------- */
  let wardT = 0;
  function shield(mode) { if (G.PFXN && G.PFXN.T && G.PFXN.T() && G.PFXN.T().ep('MA1')) return;   /* r3.609.0：新結界（120 MA1）在時不畫舊石獅盾 */ if (!G.ART2 || !G.ART2.ok('fx_shiro_ward') || !G.KF) return; const life = mode === 'show' ? 60 : 22;
    G.KF.add(life, 'o', (ctx, u) => { const k = HH(H.y), f = H.face || 1, fade = Math.min(1, (life - u) / 6);
      const fi = mode === 'show' ? (u < 9 ? Math.floor(u / 3) : 3 + Math.floor((u - 9) / 10) % 2) : (u < 6 ? Math.floor(u / 2) : u < 14 ? 3 : 4 + Math.min(1, Math.floor((u - 14) / 4)));
      G.ART2.fr('fx_shiro_ward', fi, H.x + f * k * 0.62, H.y + k * 0.04, { size: k, by: 'h', anc: 'b', flip: f < 0, a: 0.8 * fade }); }); }
  function ward(n) { wardT = Math.max(wardT, n); shield(n >= 60 ? 'show' : 'hit'); }
  /* ---------- 每格 ---------- */
  let seenHg = null;
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); if (G.mode !== 'play' || SC.trans) return; try {
      if (wardT > 0) wardT--;
      const g = PY.hg; if (g && g !== seenHg && g.P && g.P.id === 'shiro') { seenHg = g; g.t = Math.max(g.t, 360); g.n = Math.max(g.n, 2); wardT = 360; shield('show'); say(g.P.x, g.P.y - HH(g.P.y) * 1.2, '護衛', '#f3d98a'); } if (!g) { seenHg = null; if (wardT > 30) wardT = 0; }
      for (const P of PY.list || []) if (P.lg > 0) { P.lg--; const t = P.tg; if (alive(t) && Math.abs(t.x - P.x) > 26) { const nx = P.x + Math.sign(t.x - P.x) * 2.4; if (SC.walkable(nx, P.y)) P.x = nx; } }
      if (G.t % 15) return; const foes = G.E.filter(alive); for (const e of G.E) if (e._pvT > 0 && (e._pvT -= 15) <= 0 && e.db) e.db.vuln = Math.max(0, (e.db.vuln || 0) - 15);
      for (const e of G.E) if (e._hmk > 0) e._hmk -= 15;
      { const ib = find('ibaraki'); if (rageT > 0) rageT -= 15; if (ib && has('ibaraki', 2) && ib.hpMax && ib.hp > 0 && ib.hp < ib.hpMax * 0.5 && foes.length && rageT <= 0) { rageT = 900; nfx('fx_ibaraki_rage', { size: HH(ib.y) * 1.6, by: 'h', anc: 'b', tpf: 4, at: () => [ib.x, ib.y + HH(ib.y) * 0.08, 0] }); say(ib.x, ib.y - HH(ib.y) * 1.3, '逆境', '#ff8a7a'); }   /* r3.231.0：茨木血量過半以下，鬼氣爆發 */
        const sh = find('shiro'); if (sh && sh.taunt > 0 && G.t % 60 === 0) for (const e of foes) if (e.tgO === sh && e.tgT > 0 && !e.bb && !e.boss) { const k = HH(e.y) * (e.ratio || 1); nfx('mark_taunt', { tpf: 58, size: HH(e.y) * 0.32, by: 'h', at: () => alive(e) ? [e.x, e.y - k * 1.12, 0] : null }); } }   /* 被白丸引走的敵人頭上掛鈴 */
      if (!foes.length) return;
      const hy = find('hayate'); if (hy && has('hayate', 2) && alive(hy.tg) && ready('mark', 720)) { const e = hy.tg, k = HH(e.y); e._hmk = 600; nfx('fx_hayate_mark', { tpf: 8, loop: 18, size: k * 0.55, by: 'h', anc: 'b', at: () => alive(e) && e._hmk > 0 ? [e.x, e.y - k * (e.ratio || 1) * 1.05, 0] : null }, () => fx('p_hayate_fx', 'read_mark', { tpf: 3, size: k * (e.ratio || 1) * 1.7, at: () => alive(e) ? [e.x, e.y - k * (e.ratio || 1) * 0.5, 0] : null, hold: 30 })); say(hy.x, hy.y - HH(hy.y) * 1.3, '看破', '#bfe8ff'); }
      const kz = find('kuzuha'); if (kz && has('kuzuha', 2) && foes.some(e => dist(e, H) < 190) && ready('kzfield', 900)) { for (const e of foes) if (dist(e, H) < 190) { e.db = e.db || {}; e.db.slow = Math.max(e.db.slow || 0, 1); e.slowT = Math.max(e.slowT || 0, 240); nfx('fx_kuzuha_bind', { size: HH(e.y) * 1.25 * Math.min(1.6, e.ratio || 1), by: 'w', anc: [0.495, 0.649], fr: [0, 1], tpf: 6, loop: 18, layer: 'g', fin: 6, fade: 12,   /* r3.795.0：對位點改成六角陣中心（原本用整組圖的外框中心，陣往下偏）；第 3～5 格的陣被畫歪、下緣切掉，只用完整的 1、2 格輪播 */ at: () => alive(e) ? [e.x, e.y, 0] : null }, () => fx('b_kyubi', 'kyubi_fox_fire', { x: e.x, y: e.y - HH(e.y) * 0.3, size: HH(e.y) * 0.9, by: 'h', tpf: 4, loop: 2 })); } nfx('fx_kuzuha_cleanse', { size: HH(H.y) * 1.5, by: 'h', tpf: 4, at: () => [H.x, H.y - HH(H.y) * 0.55, 0] }); say(kz.x, kz.y - HH(kz.y) * 1.3, '狐火結界', '#9fd8ff'); }
      const en = find('enno'); if (en && has('enno', 2) && ready('shiki', 480)) { const L = foes.filter(e => dist(e, en) < 420).sort((a, b) => dist(a, en) - dist(b, en)).slice(0, 2);
        L.forEach((e, i) => { const k = HH(e.y) * (e.ratio || 1); G.STORY.later(i * 14 + 2, () => { if (!alive(e) || !find('enno')) return; nfx(i ? 'fx_goki_claw' : 'fx_zenki_claw', { x: e.x, y: e.y - k * 0.5, size: k * 1.6, by: 'h', flip: i === 1, tpf: 3 }, () => fx('fx_common', 'weapon_claw_a', { x: e.x, y: e.y - k * 0.5, size: k * 1.5, by: 'h', flip: i === 1, tpf: 3, tint: i ? '110,160,255' : '255,110,90' })); inFx++; try { PY.dmg(en, e, 1.2, { ch: 'autonomous', big: 1 }); } finally { inFx--; } say(e.x, e.y - k - 8, i ? '後鬼' : '前鬼', i ? '#9fc0ff' : '#ff9a86'); }); }); }
      const so = find('shion'); if (so) { const hm = H.hpMax || 1;
        if (has('shion', 1) && H.hp > 0 && H.hp < hm * 0.4 && ready('aid', 1200)) { const v = Math.round(hm * 0.15); H.hp = Math.min(hm, H.hp + v); G.NUMS.push({ x: H.x, y: H.y - HH(H.y) - 10, v: '+' + v, t: 0, pop: G.t, col: '#8fe89a', txt: 1 }); nfx('fx_shion_heal', { size: HH(H.y) * 1.5, by: 'h', tpf: 5, at: () => [H.x, H.y - HH(H.y) * 0.5, 0] }, () => fx('p_shion_fx', 'heal_main', { x: H.x, y: H.y - HH(H.y) * 0.5, size: HH(H.y) * 1.6, by: 'h', tpf: 4 })); say(so.x, so.y - HH(so.y) * 1.3, '急救', '#8fe89a'); }
        if (has('shion', 2) && veil <= 0 && ready('veil', 1080)) { veil = 2; nfx('fx_shion_veil', { size: HH(H.y) * 1.5, by: 'h', anc: 'b', tpf: 6, fr: [0, 3], hold: 20, at: () => [H.x, H.y + HH(H.y) * 0.08, 0] }, () => fx('p_shion_fx', 'heal_main', { x: H.x, y: H.y - HH(H.y) * 0.5, size: HH(H.y) * 1.3, by: 'h', tpf: 4, tint: '150,230,225' })); say(so.x, so.y - HH(so.y) * 1.3, '潮音護', '#9fe8e0'); } }
    } catch (x) { console.warn('pskill', x); } };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { veil = 0; wardT = 0; if (AX()) AX().pre(['fx_common'])   /* r3.267.1：不再每張圖預載 5 張頭目圖集（約 44MB，只是新特效沒載好時的備用），手機記憶體吃緊會一直重新解碼而卡頓 */; return en0(id); };
}));
