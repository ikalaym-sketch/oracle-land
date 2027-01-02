/* ==========================================================================
 * 神諭之地 — 355_sz_yokai.js
 * 版本    : r3.891.0  (2027-01-02)　擊飛倒地與擊退煙塵；新招改成聚氣、重招改成停頓，地上紅框拿掉；修妖怪排隊不出手
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.884.0  (2027-01-01)　新居民、兩座橋分層、夥伴轉向一條規則、劇情排同一條隊、新台詞、舊圖移到備用分支
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 神州妖怪互動
 * ========================================================================== */

/* ■ 355_sz_yokai
 * 說明    : 只在神州地圖。妖怪都用現有動作圖；頭上的話用路人的泡泡框（借一個跟著妖怪走的框）。
 *           一、對話戰：下列妖怪第一次被打到剩一半血時停手開口（每種只一次）；「滿足牠」＝牠離開並留下謝禮、記結緣；「打倒牠」＝照常打。
 *              狍鴞（給乾糧→神州的店 20 分鐘打八折）、開明獸（猜謎→崑崙山道有捷徑）、陸吾（說出黎鳶→崑崙仙果：補滿＋經驗）、
 *              夔（答應帶鼓→進任一據點借到鼓→再遇到夔留下雷皮鼓）、飛廉（20 秒內閃過 3 次且不打牠→風袋）、鮫人（不撿珍珠→鮫人村好感）、
 *              蜃（指出真綠洲→傳點提示）、朱厭（放牠走→拒馬關攻關少一波）、天吳（交出鮫人珠→水伯之鱗）。帝江在第十一段劇情裡已經有。
 *           二、互動（機率＋保底，觸發後歸零；計數存 szy.cnt）：
 *              異兆（進野外 3%、第 30 次）：畢方＝地上隨機起火、蜚＝回血 −50%、肥遺＝冷卻 +20%；10 分鐘或打倒牠就結束。
 *              受傷的妖怪（進野外 5%、第 20 次）：狍鴞／英招／夔／鮫人，給一顆藥救牠 → 之後某場頭目戰牠來幫一次。
 *              餵食（遇到狍鴞／土螻 8%、第 15 次）：牠變得不打人、喊餓；餵乾糧，餵滿 3 次會跟在主角身後（換圖就離開）。
 *              夥伴反應（夥伴在隊上＋遇到對應妖怪 10%、第 10 次）：颯×飛廉、汐音×化蛇、建御雷×夔、茨木×梟陽。
 *              金色妖怪（打倒同種 1%、第 100 次）：進下一個據點聽到傳聞 → 下次進那張圖必出金色版（血 ×3、掉好東西）。
 *              結緣回報（世界事件開打、有結緣的妖怪 15%、第 7 次）：牠跳出來幫忙打這一場。
 * 存檔    : G.SAVE.data.szy = { cnt, talk:{type:'bond'|'fight'}, heal:{type:1|-1}, helped:{}, feed:{}, gold:{type:map}, rumor:{type:1}, omen }；旗標 szy_*
 * 依賴    : 20_npc（AMB.bubble）、10_banter（say）、21_shop（cons）、256_items、281_mapally、26_boss、22_event（EV.cur）、348（SZM.SCN）
 */
G.MOD(3210, '355_sz_yokai', (function () {
  'use strict';
(function boot() {
  if (!G.SZM || !G.SZM.SCN || !G.AMB || !G.AMB.bubble || !G.RPG || !G.STORY || !G.NPCLIFE || !G.EV || !G.damageOni) return G.WAIT(boot, 100);
  const SC = G.SC, H = G.H, R = G.RPG, AM = G.AMB, EV = G.EV, F = G.FN.flags;
  const Y = () => { const s = G.SAVE.data; return s.szy || (s.szy = { cnt: {}, talk: {}, heal: {}, helped: {}, feed: {}, gold: {}, rumor: {}, omen: null }); };
  const inSZ = () => !!(SC.id && G.SZM.SCN[SC.id]);
  const HK = G.FN.hhAt, rnd = G.FN.pick;
  const alive = G.FN.alive;
  const elx = (n, x, y, life) => { try { G.YSK.ELFX.go({ x, y, face: 1 }, n, x, y, { g: 1 }, life || 30); } catch (_) {} };
  const nar = G.FN.nar;
  const later = (f, fn) => G.STORY.later(Math.max(2, Math.round(f)), fn);
  const pity = (k, p, n) => { const c = Y().cnt; const v = (c[k] || 0) + 1; if (Math.random() < p || v >= n) { c[k] = 0; G.SAVE.markDirty(); return true; } c[k] = v; return false; };
  const itm = () => R.d().itm || (R.d().itm = {}), hasI = id => (itm()[id] || 0) > 0, takeI = id => { if (!hasI(id)) return false; itm()[id]--; G.SAVE.markDirty(); return true; };
  const ST = {}, st = k => { ST[k] = (ST[k] || 0) + 1; };
  /* 妖怪頭上的泡泡：借路人的泡泡框（給一個跟著妖怪走的物件） */
  const bub = (e, text, life) => { if (!e) return; const n = { get x() { return e.x; }, get y() { return e.y; }, r: Math.max(0.8, (e.ratio || 1) * 0.75), un: { refH: 100 }, fly: 0, __e: e }; try { AM.bubs = AM.bubs.filter(b => !b.n || b.n.__e !== e); AM.bubble(n, text, life || 150); } catch (_) {} };
  const nameOf = t => { const i = G.YK && G.YK.I && (G.YK.I[t] || G.YK.I[base(t)]); const d = i && (i.n || (i.d && i.d.n)); return d || ({ sz_paoxiao: '狍鴞', sz_kaiming: '開明獸', sz_luwu: '陸吾', sz_kui: '夔', sz_feilian: '飛廉', sz_jiaoren: '鮫人', sz_shen: '蜃', sz_zhuyan: '朱厭', sz_tianwu: '天吳', sz_bifang: '畢方', sz_fei: '蜚', sz_feiyi: '肥遺', sz_yingzhao: '英招', sz_toulou: '土螻', sz_huashe: '化蛇', sz_xiaoyang: '梟陽' })[t.replace(/_elite$/, '')] || t; };
  const base = t => (t || '').replace(/_elite$/, '');
  /* 牠離開：淡出（不算擊殺） */
  const leave = (e, fx) => { if (!e) return; e._szNeu = 1; elx(fx || 'leaf_smoke', e.x, e.y - 20, 40); e.st = 'dead'; e.t = 0; e.dHold = 0; e.hp = Math.max(1, e.hp); e._szLeft = 1; };
  const loot = (kind, o) => { const p = [H.x + 30, H.y]; G.LOOT.push(Object.assign({ x: p[0], y: p[1], t: 0, kind }, o)); };
  const gift = (k, q) => { const lv = (SC.def && SC.def.lv) || 100; loot('gold', { v: Math.round((25 + lv * 7) * k) }); const mk = Object.keys(R.MATS || {}); if (mk.length) loot('mat', { id: rnd(mk), n: 2 + Math.round(k) }); if (q !== undefined && R.roll) { let it = R.roll(lv, SC.def.region || 'wind'); if (it.q < q) it.q = q; loot('item', { it }); } };
  const bond = (t, why) => { Y().talk[base(t)] = 'bond'; G.SAVE.markDirty(); G.UI.banner('結緣　' + nameOf(t), why || '牠記住你們了'); st('bond'); };

  /* ---------- 一、對話戰 ---------- */
  const TALK = {
    sz_paoxiao: e => [...G.LN('355_sz_yokai.1'),
      { choice: [hasI('sz_ration') ? { label: '給牠一份乾糧', then: [{ do: () => { takeI('sz_ration'); F().sz_disc = Date.now() + 20 * 60000; leave(e, 'regrowth'); bond(e.type, '神州的店 20 分鐘內打八折'); } }, ...G.LN('355_sz_yokai.2')] }
        : { label: '（身上沒有乾糧）', then: [...G.LN('355_sz_yokai.3'), { do: () => fight(e) }] }, { label: '打倒牠', then: [{ do: () => fight(e) }] }] }],
    sz_kaiming: e => [...G.LN('355_sz_yokai.4'),
      { choice: [{ label: '魚', then: [{ do: () => { F().szy_kaiming = 1; leave(e, 'holy_glint'); bond(e.type, '崑崙山道多了一條捷徑'); } }, ...G.LN('355_sz_yokai.5')] },
        { label: '蛇', then: [...G.LN('355_sz_yokai.6'), { do: () => fight(e) }] }, { label: '鳥', then: [...G.LN('355_sz_yokai.7'), { do: () => fight(e) }] }] }],
    sz_luwu: e => [...G.LN('355_sz_yokai.8'),
      { choice: [{ label: '為了一個叫黎鳶的女孩', then: [...G.LN('355_sz_yokai.9'), { do: () => { const g = R.d(); H.hp = H.hpMax; if (R.gainExp) R.gainExp(Math.round((g.lv || 1) * 400)); leave(e, 'holy_glint'); bond(e.type, '崑崙的仙果：生命補滿、經驗增加'); } }, ...G.LN('355_sz_yokai.10')] },
        { label: '來找寶物', then: [...G.LN('355_sz_yokai.11'), { do: () => fight(e) }] }, { label: '迷路了', then: [...G.LN('355_sz_yokai.12'), { do: () => fight(e) }] }] }],
    sz_kui: e => Y().szy_drum ? kuiDrum(e) : [...G.LN('355_sz_yokai.13'),
      { choice: [{ label: '「下次帶鼓來給你聽。」', then: [{ do: () => { F().szy_kui = 1; Y().talk.sz_kui = 'promise'; leave(e, 'thunder_call'); G.SAVE.markDirty(); G.UI.toast('去任何一個據點，找人借一面鼓'); } }, ...G.LN('355_sz_yokai.14')] },
        { label: '打倒牠', then: [{ do: () => fight(e) }] }] }],
    sz_feilian: e => [...G.LN('355_sz_yokai.15'),
      { choice: [{ label: '接受', then: [{ do: () => { Y().talk.sz_feilian = 'trial'; trial(e); } }, ...G.LN('355_sz_yokai.16')] }, { label: '打倒牠', then: [{ do: () => fight(e) }] }] }],
    sz_jiaoren: e => [...G.LN('355_sz_yokai.17'),
      { choice: [{ label: '不撿珍珠，讓牠走', then: [{ do: () => { F().szy_jiao = 1; leave(e, 'landing_splash'); bond(e.type, '鮫人村的人會記得你們'); } }, ...G.LN('355_sz_yokai.18')] },
        { label: '把珍珠撿起來', then: [{ do: () => { try { G.ITEMS.add('sz_pearl', 1); } catch (_) {} Y().talk[base(e.type)] = 'fight'; G.SAVE.markDirty(); fight(e, 1); } }, ...G.LN('355_sz_yokai.19')] }] }],
    sz_shen: e => [...G.LN('355_sz_yokai.20'),
      { choice: [{ label: '「有影子的那一個是真的。」', then: [...G.LN('355_sz_yokai.21'), { do: () => { leave(e, 'reveal'); bond(e.type, F().sz_portal ? '牠送了你們一點東西' : '傳點提示：荒漠正中間的石圈'); if (!F().sz_portal) G.UI.toast('蜃說：真綠洲的路，在荒漠正中間的石圈'); else gift(2); } }] },
        { label: '「全部都是假的。」', then: [...G.LN('355_sz_yokai.22'), { do: () => fight(e) }] }] }],
    sz_zhuyan: e => [...G.LN('355_sz_yokai.23'),
      { choice: [{ label: '「那你走吧，走遠一點。」', then: [{ do: () => { F().szy_zhuyan = 1; leave(e, 'leaf_smoke'); bond(e.type, '拒馬關攻關會少一波敵人'); } }, ...G.LN('355_sz_yokai.24')] },
        { label: '打倒牠', then: [{ do: () => fight(e) }] }] }],
    sz_tianwu: e => [...G.LN('355_sz_yokai.25'),
      { choice: [hasI('sz_pearl') ? { label: '交出鮫人的珍珠', then: [{ do: () => { takeI('sz_pearl'); leave(e, 'water_jet'); bond(e.type, '天吳留下一片水伯之鱗'); gift(3, 3); } }, ...G.LN('355_sz_yokai.26')] }
        : { label: '（身上沒有鮫人珠）', then: [...G.LN('355_sz_yokai.27'), { do: () => fight(e) }] }, { label: '打倒牠', then: [{ do: () => fight(e) }] }] }] };
  function kuiDrum(e) { return [...G.LN('355_sz_yokai.28'),
    { do: () => { delete F().szy_kui; Y().szy_drum = 0; leave(e, 'thunder_call'); bond(e.type, '夔留下了雷皮鼓'); gift(3, 3); } }]; }
  function fight(e, picked) { if (!picked) Y().talk[base(e.type)] = Y().talk[base(e.type)] || 'fight'; G.SAVE.markDirty(); e.stun = 0; e._szNeu = 0; }
  /* 飛廉的試煉：20 秒內閃 3 次、不打牠 */
  let TR = null;
  function trial(e) { TR = { e, n: 0, t0: G.t, hit: 0 }; e._szNeu = 0; e.stun = 0; G.UI.toast('閃過飛廉三次，不要還手（20 秒）'); }
  if (G.GROW && G.GROW.onDodge) { const od0 = G.GROW.onDodge.bind(G.GROW); G.GROW.onDodge = function () { const r = od0.apply(this, arguments); try { if (TR && alive(TR.e) && Math.hypot(TR.e.x - H.x, TR.e.y - H.y) < HK(H.y) * 4) { TR.n++; bub(TR.e, ['一次！', '兩次！', '……三次。'][Math.min(2, TR.n - 1)], 80); } } catch (_) {} return r; }; }
  function trialStep() { if (!TR) return; const e = TR.e; if (!alive(e) || TR.hit) { G.UI.toast('飛廉的試煉失敗了'); Y().talk.sz_feilian = 'fight'; TR = null; return; }
    if (TR.n >= 3) { TR = null; leave(e, 'wing_gust'); bond('sz_feilian', '飛廉送了你們一個風袋'); gift(2.5); try { G.BUFF.add('mspd', 15, 600 * 60, 'fengdai'); } catch (_) {} return; }
    if (G.t - TR.t0 > 20 * 60) { G.UI.toast('時間到——飛廉不承認你們'); Y().talk.sz_feilian = 'fight'; TR = null; } }

  /* ---------- 擊中：對話戰觸發、中立的妖怪打不到、試煉中打到飛廉 ---------- */
  const do0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
    if (e && e._szNeu) return;
    if (TR && e === TR.e && !(opt && opt.party)) TR.hit = 1;
    const r = do0.apply(this, arguments);
    try { if (e && inSZ() && alive(e) && !e.boss && !e.bb && !e.ev && e.hp < e.hpMax * 0.5) { const t = base(e.type); if (TALK[t] && !Y().talk[t] && !G.DLG.active()) {
          Y().talk[t] = 'asked'; G.SAVE.markDirty(); e.stun = 9999; st('talk'); const L = TALK[t](e); G.DLG.start(L, () => { if (Y().talk[t] === 'asked') { Y().talk[t] = 'fight'; e.stun = 0; } }); } } } catch (x) { ST.err = String(x); }
    return r; };

  /* ---------- 二、互動 ---------- */
  /* 1 異兆 */
  const OMEN = { sz_bifang: ['畢方', '畢方——！', '畢方出現了……這一帶會起火。'], sz_fei: ['蜚', '（咳……咳……）', '蜚出現了……這一帶的人會生病（回血 −50%）。'], sz_feiyi: ['肥遺', '（熱氣從牠身上冒出來）', '肥遺出現了……這一帶會大旱（冷卻變慢）。'] };
  function omenStart() { const ks = Object.keys(OMEN).filter(k => G.ENEMY_IDX && G.ENEMY_IDX[k]); if (!ks.length) return; const k = rnd(ks), O = OMEN[k];
    G.ASSET.enemies([k]).then(() => { if (!inSZ()) return; const p = [H.x + (Math.random() < 0.5 ? -1 : 1) * HK(H.y) * 3, H.y]; const e = G.spawnOni(p[0], p[1], 30, (SC.def.lv || 100) + 2, k); if (!e) return;
      e._omen = k; Y().omen = { k, map: SC.id, until: Date.now() + 10 * 60000 }; G.SAVE.markDirty(); later(20, () => bub(e, O[1], 160)); G.UI.banner('異兆　' + O[0], O[2]); st('omen'); if (k === 'sz_feiyi') R.recalc(); }); }
  const omenOn = k => { const o = Y().omen; return !!(o && o.k === k && o.map === SC.id && o.until > Date.now()); };
  const omenEnd = why => { const o = Y().omen; if (!o) return; const k = o.k; Y().omen = null; G.SAVE.markDirty(); G.UI.toast(OMEN[k][0] + '離開了' + (why ? '——' + why : '')); if (k === 'sz_feiyi') R.recalc(); };
  const rc0 = R.recalc.bind(R); R.recalc = function () { const r = rc0.apply(this, arguments); try { if (omenOn('sz_feiyi') && R.S) R.S.cdr = (R.S.cdr || 0) - 20; } catch (_) {} return r; };
  /* 2 受傷的妖怪 */
  const INJ = { sz_paoxiao: ['好痛……好餓……', '頭目戰中衝出來咬一口'], sz_yingzhao: ['翅膀……飛不起來……', '載你們躲過一次攻擊'], sz_kui: ['（低低的雷聲）', '一聲雷吼，震暈小怪'], sz_jiaoren: ['……水，好遠……', '幫全隊回一次血'] };
  function injStart() { const ks = Object.keys(INJ).filter(k => !Y().heal[k] && G.ENEMY_IDX && G.ENEMY_IDX[k]); if (!ks.length) return; const k = rnd(ks);
    G.ASSET.enemies([k]).then(() => { if (!inSZ()) return; const p = [H.x + HK(H.y) * 2.4, H.y + 20]; const e = G.spawnOni(p[0], p[1], 0, SC.def.lv || 100, k); if (!e) return;
      e._szNeu = 1; e._inj = k; e.stun = 1e9; e.flash = 0; later(30, () => bub(e, INJ[k][0], 200)); st('inj'); }); }
  function injTalk(e) { const k = e._inj; e._inj = null; const c = G.SHOP && G.SHOP.cons ? G.SHOP.cons() : null, has = c && (c.herb > 0 || c.herb2 > 0);
    G.DLG.start([nar('（' + nameOf(k) + '趴在地上，身上有傷。看起來站不起來。）'), { choice: [has ? { label: '給牠一顆藥', then: [{ do: () => { if (c.herb > 0) c.herb--; else c.herb2--; Y().heal[k] = 1; G.SAVE.markDirty(); elx('shrine_heal', e.x, e.y - 20, 40); bub(e, '……謝謝。', 120); later(90, () => leave(e, 'regrowth')); G.UI.banner('救了' + nameOf(k), '之後的頭目戰，牠會來幫你們一次（' + INJ[k][1] + '）'); } }] }
      : { label: '（身上沒有藥）', then: [...G.LN('355_sz_yokai.29'), { do: () => { e._inj = k; } }] }, { label: '不管牠', then: [{ do: () => { Y().heal[k] = -1; G.SAVE.markDirty(); bub(e, '……', 80); later(60, () => leave(e, 'leaf_smoke')); } }] }] }]); }
  /* 頭目戰：救過的妖怪來幫一次（血量 60% 以下） */
  let bossWatch = null;
  if (G.BOSS && G.BOSS.start) { const bs0 = G.BOSS.start; G.BOSS.start = function (id, o) { const r = bs0.apply(this, arguments); try { if (inSZ()) bossWatch = { done: 0 }; } catch (_) {} return r; }; }
  function bossHelp() { const B = G.BOSS && G.BOSS.enc; if (!bossWatch || bossWatch.done || !B || B.done) return; const u = B.units && B.units[0]; if (!u || u.hp > u.hpMax * 0.6) return;
    const k = Object.keys(INJ).find(q => Y().heal[q] === 1 && !Y().helped[q]); bossWatch.done = 1; if (!k) return; Y().helped[k] = 1; G.SAVE.markDirty(); st('help');
    G.UI.banner(nameOf(k) + '來幫忙了！', INJ[k][1]);
    if (k === 'sz_paoxiao') { u.stun = Math.max(u.stun || 0, 90); elx('bone_crush', u.x, u.y - 40, 40); }
    else if (k === 'sz_yingzhao') { H.inv = Math.max(H.inv || 0, 120); elx('wing_gust', H.x, H.y, 40); }
    else if (k === 'sz_kui') { for (const e of G.E) if (alive(e) && !e.boss && !e.bb) e.stun = Math.max(e.stun || 0, 120); elx('thunder_call', H.x, H.y - 60, 50); SC.shake = 8; }
    else if (k === 'sz_jiaoren') { H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.3); elx('shrine_heal', H.x, H.y, 50); try { if (G.PARTY && G.PARTY.list) for (const p of G.PARTY.list) if (p.hp > 0) p.hp = Math.min(p.hpMax, p.hp + p.hpMax * 0.3); } catch (_) {} } }
  /* 3 餵食 */
  const FEED = { sz_paoxiao: ['sz_ration', ['餓……', '還要……', '（滿足地打嗝）']], sz_toulou: ['sz_ration', ['咩？', '咩……', '咩！']] };
  let FOL = null;
  function feedTalk(e) { const k = base(e.type), [it, L] = FEED[k], n = Y().feed[k] || 0;
    G.DLG.start([nar('（' + nameOf(k) + '不打了，眼巴巴地看著你們的行李。）'), { choice: [hasI(it) ? { label: '餵牠一份乾糧', then: [{ do: () => { takeI(it); const m = Y().feed[k] = n + 1; G.SAVE.markDirty(); bub(e, L[Math.min(2, m - 1)], 120); st('feed');
        if (m >= 3) { e._szNeu = 1; e._fol = 1; FOL = e; e.stun = 0; G.UI.toast(nameOf(k) + '跟上來了'); } else later(90, () => leave(e, 'leaf_smoke')); } }] }
      : { label: '（身上沒有乾糧）', then: [{ do: () => { bub(e, '……', 80); later(60, () => leave(e, 'leaf_smoke')); } }] }, { label: '不理牠', then: [{ do: () => { e._szNeu = 0; e.stun = 0; } }] }] }]); }
  /* 4 夥伴反應 */
  const PAIR = { sz_feilian: ['hayate', '別踩我的風！', '……牠的風，比我的老很多。'], sz_huashe: ['shion', '喝！', '這條河在哭。牠一叫，水就會漲。'], sz_kui: ['takemikazuchi', '（雷聲）', '好聲音。比我的雷還響。'], sz_xiaoyang: ['ibaraki', '嘻嘻嘻——', '笑得真難聽。……不過，我不討厭。'] };
  const inParty = id => { try { return G.PARTY.slots().includes(id); } catch (_) { return false; } };
  /* 5 金色妖怪 */
  function goldRumor(t, map) { Y().gold[t] = map; Y().rumor[t] = 0; G.SAVE.markDirty(); st('goldRoll'); }
  function goldSpawn(t) { G.ASSET.enemies([t]).then(() => { if (!inSZ()) return; const p = [H.x + HK(H.y) * 3, H.y]; const e = G.spawnOni(p[0], p[1], 40, (SC.def.lv || 100) + 3, t); if (!e) return;
      e._gold = 1; e.elite = 1; e.hp = e.hpMax = Math.round(e.hpMax * 3); later(30, () => bub(e, '（金光一閃）', 120)); G.UI.banner('金色的' + nameOf(t), '傳聞是真的！'); st('gold'); }); }
  /* 6 結緣回報 */
  let lastEv = null, helper = null;
  function bondHelp(c) { const B = Object.keys(Y().talk).filter(k => Y().talk[k] === 'bond' && G.ENEMY_IDX && G.ENEMY_IDX[k]); if (F().sz11_dijiang === 1 && G.ENEMY_IDX && G.ENEMY_IDX.sz_dijiang) B.push('sz_dijiang');
    if (!B.length || !pity('bondHelp', 0.15, 7) || !G.MALLY) return; const k = rnd(B);
    try { const s = G.MALLY.spawn({ map: SC.id, u: k, x: H.x - HK(H.y) * 1.5, y: H.y, lv: c.lv || 100, hpK: 3, atkK: 0.9, leash: G.HERO_H * 8, name: nameOf(k) }); helper = s; G.UI.banner(nameOf(k) + '來幫忙了！', '結緣的妖怪'); st('bondHelp');
      const line = k === 'sz_dijiang' ? '我跳舞給你們看！' : '上次謝謝你們！'; later(30, () => { try { AM.bubble({ get x() { return s.x; }, get y() { return s.y; }, r: 1, un: { refH: 100 }, fly: 0 }, line, 160); } catch (_) {} }); } catch (_) {} }

  /* ---------- 進圖 ---------- */
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); try { FOL = null; TR = null; if (!G.SZM.SCN[id]) return;
      const o = Y().omen; if (o && (o.map !== id || o.until < Date.now())) { if (o.until < Date.now()) Y().omen = null; }
      const D = G.SZM.SCN[id];
      if (D.town) { for (const t in Y().gold) if (Y().gold[t] && !Y().rumor[t]) { Y().rumor[t] = 1; G.SAVE.markDirty(); later(60, () => G.UI.banner('傳聞', '聽說「' + ((G.SZM.SCN[Y().gold[t]] || {}).name || '') + '」有一隻金色的' + nameOf(t) + '……')); break; }
        if (F().szy_kui && !Y().szy_drum) { Y().szy_drum = 1; G.SAVE.markDirty(); later(80, () => G.UI.toast('說書人把鼓借給你們了——再遇到夔，牠就聽得到')); } return; }
      if (!F().szm_done) return;
      for (const t in Y().gold) if (Y().gold[t] === id && Y().rumor[t]) { delete Y().gold[t]; delete Y().rumor[t]; G.SAVE.markDirty(); later(120, () => goldSpawn(t)); return; }
      if (pity('omen', 0.03, 30) && !Y().omen) { later(150, omenStart); return; }
      if (pity('inj', 0.05, 20)) later(150, injStart); } catch (x) { ST.err = String(x); } };
  /* 擊殺：異兆結束、金色掉落、金色機率 */
  const ok0 = R.onKill; R.onKill = function (e) { const r = ok0.apply(this, arguments); try { if (!e || !inSZ()) return r;
      if (e._omen) omenEnd('牠被打倒了');
      if (e._gold) { gift(5, 4); G.UI.toast('金色的' + nameOf(e.type) + '掉了好東西'); }
      const t = base(e.type); if (!e.boss && !e.bb && !e.ev && !e._gold && /^sz_/.test(t) && !Object.keys(Y().gold).length && pity('gold_' + t, 0.01, 100)) goldRumor(t, SC.id); } catch (_) {} return r; };
  /* 中立的妖怪：不出手、站著；跟隨中的跟在主角後面 */
  const os0 = G.oniStep; G.oniStep = function (e) { if (e && e._szNeu && e.st !== 'dead') { e.t++; if (e._fol) { const f = H.face || 1, tx = H.x - f * HK(H.y) * 1.2, ty = H.y; e.x += (tx - e.x) * 0.06; e.y += (ty - e.y) * 0.06; e.face = Math.sign(H.x - e.x) || e.face; } return; } return os0.apply(this, arguments); };
  /* 每格 */
  let tk = 0, hp0 = -1;
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); if (!inSZ() || G.MENU.open) { hp0 = -1; return; } tk++;
    try { trialStep(); bossHelp();
      /* 結緣回報：世界事件剛開打 */
      const c = EV.cur; if (c && c !== lastEv && c.world) { lastEv = c; bondHelp(c); } if (!c || c.done) { if (helper && G.MALLY) { const i = G.MALLY.list.indexOf(helper); if (i >= 0) G.MALLY.list.splice(i, 1); } helper = null; }
      /* 異兆效果 */
      const o = Y().omen; if (o && o.map === SC.id) { if (o.until < Date.now()) omenEnd('時間過了');
        else if (o.k === 'sz_bifang' && tk % 240 === 0) { const x = H.x + (Math.random() - 0.5) * HK(H.y) * 4, y = H.y + (Math.random() - 0.5) * HK(H.y) * 0.8, r = HK(H.y) * 0.8; try { G.BOSS.api.circle(x, y, r, 60); } catch (_) {} later(60, () => { elx('fire_burst', x, y, 40); if (Math.hypot(H.x - x, (H.y - y) * 1.6) < r) try { G.hurtHero((G.E.find(e => e._omen) || { atk: 200 }).atk, x); } catch (_) {} }); }
        else if (o.k === 'sz_fei' && hp0 >= 0 && H.hp > hp0) H.hp -= (H.hp - hp0) * 0.5; }
      hp0 = H.hp;
      if (tk % 40 === 0) for (const e of G.E) if (e._gold && alive(e)) elx('holy_glint', e.x, e.y - HK(e.y) * 0.6, 30);   /* 金色妖怪：身上一直閃金光 */
      if (tk % 20) return;
      for (const e of G.E) { if (!alive(e) || e.boss || e.bb) continue; const t = base(e.type), d = Math.hypot(e.x - H.x, e.y - H.y), hk = HK(e.y);
        if (e._inj && d < hk * 1.3 && !G.DLG.active()) { injTalk(e); break; }
        if (e._hungry && d < hk * 1.3 && !G.DLG.active()) { e._hungry = 0; feedTalk(e); break; }
        if (e._seen) continue; if (d > hk * 6) continue; e._seen = 1;
        if (Y().szy_drum && t === 'sz_kui' && Y().talk.sz_kui !== 'bond' && !G.DLG.active()) { e.stun = 9999; G.DLG.start(kuiDrum(e)); break; }
        if (FEED[t] && !e._gold && !e.ev && !e.elite && (Y().feed[t] || 0) < 3 && pity('feed_' + t, 0.08, 15)) { e._szNeu = 1; e._hungry = 1; e.stun = 0; if (e.mv) { e.mv = e._cg = null; e.st = 'walk'; e.t = 0; } bub(e, FEED[t][1][0], 160); st('hungry'); continue; }
        if (PAIR[t] && inParty(PAIR[t][0]) && pity('pair_' + t, 0.1, 10)) { bub(e, PAIR[t][1], 120); const id = PAIR[t][0], tx = PAIR[t][2]; later(70, () => { try { G.BANTER.say(id, tx, true); } catch (_) {} }); st('pair'); } }
    } catch (x) { ST.err = String(x); } };
  /* 開明獸的捷徑：從崑崙山下進山道時，可以直接走雲後面的小路到崑崙深處 */
  const en1 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en1(id); try { if (id === 'SZ18' && F().szy_kaiming) later(40, () => { if (SC.id !== 'SZ18' || G.DLG.active()) return;
        G.DLG.start([...G.LN('355_sz_yokai.30'), { choice: [{ label: '走小路到崑崙深處', then: [{ do: () => { SC.trans = { t: 0, to: 'SZ19' }; } }] }, { label: '照原路走', then: [] }] }]); }); } catch (_) {} };
  G.SZYK = { ST, Y, TALK, omenStart, injStart, goldSpawn, bondHelp: () => bondHelp(EV.cur || { lv: 100 }), trial: () => TR };   /* 測試用 */
})();

/* ==========================================================================
 * 三、本傳、外傳的妖怪事件 G.MYE（r3.844.0）
 *   ・十二章＋北歐／對馬／血腥魔物／奧林匹斯，各三種：說話（打到剩一半血停手）、求助、異狀。台詞：2026-12-25_0920_DIALOGUE_B2_YOKAI_v1。
 *   ・22_event 進圖抽選時先問這裡：35%，連續三張沒遇到下一張一定有；有任務在進行、頭目圖、安全的圖不抽。遇到世界事件、頭目就不演。
 *   ・現場用 356 的 QSTAGE.scene（離開這張圖＝收掉，沒演完的下次還會遇到）。
 *   ・幫過的妖怪記結緣，之後在同一章的別張圖打起來時出來幫一次（281 地圖友軍）。
 *   ・「之後」＝下次經過看得到的人或東西，聽過一次就收掉。
 * 存檔 : G.SAVE.data.mye = { cnt 沒遇到幾次, done:{代號:1}, skip:{代號:次數}, v:{代號:選了什麼}, bond:{代號:[章, 0 還沒幫／1 幫過]}, heard:{代號:1}, at:{代號:[圖,x,y]}, fx:{一次性的效果} }
 * ========================================================================== */
(function bootM() {
  if (!G.SZYK || !G.QSTAGE || !G.QSTAGE.scene || !G.MALLY || !G.EV || !G.EV.H || !G.QST || !G.QST.Lx || !G.MEV) return G.WAIT(bootM, 120);
  const SC = G.SC, H = G.H, EV = G.EV, X = EV.H, Q = G.QST, F = G.FN.flags, HK = G.FN.hhAt, rnd = X.rnd;
  const D = () => { const s = G.SAVE.data, m = s.mye || (s.mye = {}); for (const k of ['done', 'skip', 'v', 'bond', 'heard', 'at', 'fx']) if (!m[k]) m[k] = {}; m.cnt = m.cnt || 0; return m; }, dirty = G.FN.dirty;
  const say = G.FN.say, nar = G.FN.nar, 蒼 = t => say('soma', t), ifp = Q.ifp, inP = id => !!(G.TEXT && G.TEXT.ok && G.TEXT.ok({ party: id }));
  const OBJ = G.FN.objImg, elx = (n, x, y, l) => { try { G.YSK.ELFX.go({ x, y, face: 1 }, n, x, y, { g: 1 }, l || 40); } catch (_) {} };
  /* 放東西的位置：離地圖兩邊、出口遠一點（站太靠近會走出去） */
  const doors = () => ((SC.def && SC.def.portals) || []).map(p => p.rect ? [(p.rect[0] + p.rect[2]) / 2, (p.rect[1] + p.rect[3]) / 2] : p.line ? [p.line[0][0], (p.line[0][1] + p.line[1][1]) / 2] : null).filter(Boolean);
  const okP = (x, y) => x > 175 && x < SC.def.w - 175 && doors().every(d => Math.hypot(d[0] - x, (d[1] - y) * 1.3) > 135);
  const near = (p, dx, dy) => { let x = Math.max(178, Math.min(SC.def.w - 178, p[0] + dx)), y = p[1] + (dy || 0); for (let i = 0; i < 4 && !okP(x, y); i++) x += (x < SC.def.w / 2 ? 1 : -1) * 60; return (SC.snap && SC.snap(x, y, 'walk', 160)) || [x, y]; };
  const spot = (a, b) => { let q = null; for (let i = 0; i < 24; i++) { q = X.spot(a, b + i * 6); if (okP(q[0], q[1]) && Math.hypot(q[0] - H.x, q[1] - H.y) > 110) return q; } return near(q, 0, 0); };
  const cons = () => (G.SHOP && G.SHOP.cons ? G.SHOP.cons() : { herb: 0, herb2: 0 }), hasHerb = () => cons().herb > 0 || cons().herb2 > 0, useHerb = () => { const c = cons(); if (c.herb > 0) c.herb--; else if (c.herb2 > 0) c.herb2--; dirty(); };
  const lvN = () => Math.max(1, (SC.def && SC.def.lv) || 1), gift = (k, q) => X.reward({ lv: lvN() }, k, q === undefined ? -1 : q);
  const kOf = (t, m) => { const i = G.ENEMY_IDX && G.ENEMY_IDX[t], r = (G.YK && G.YK.ratio && G.YK.ratio(t)) || (i && i.ratio) || 1; return r * (G.EDK ? G.EDK({ type: t, ratio: r, r0: r }) : 1.1) * (m || 1); };
  const foes = () => { const f = X.foesOf(SC.def); return f.length ? f : ['skel']; };

  /* 哪一章／哪一篇：1～12、gd（北歐）、ts（對馬）、vp（血腥魔物）、ol（奧林匹斯） */
  const grp = id => { let m; if (/^G\d\d$/.test(id)) return 'gd'; if (/^T\d\d$/.test(id)) return 'ts'; if (/^E0\d$/.test(id)) return 'vp'; if (/^O0\d$/.test(id)) return 'ol'; if ((m = /^(?:W_R|E)(\d\d)_/.exec(id))) return +m[1]; return 0; };
  function okMap(id) { const d = G.D.scenes[id]; if (!d || d.boss || d.dungeon || !F().prologue || EV.busyX(id)) return false; const g = grp(id); if (!g) return false;
    if (typeof g === 'string') return !!(G.ROAMIDS && G.ROAMIDS.has(id) && !(G.GDROAM && G.GDROAM.busy(id)));
    return !d.safe && !!d.spawn && G.STORY.autoSpawnOk(id); }

  const L = [], ev = (id, g, run, o) => L.push(Object.assign({ id, g, run }, o || {}));
  let cur = null;
  const PQ = { id: 'mye', title: '', steps: [] };
  function pick(id, force) { const g = grp(id), d = D(); let c = L.filter(e => e.g === g && !d.done[e.id] && (!e.maps || e.maps[id]) && (!e.when || e.when())); if (force) return L.find(e => e.id === force) || null; if (!c.length) return null;
    const m = Math.min(...c.map(e => d.skip[e.id] || 0)); c = c.filter(e => (d.skip[e.id] || 0) === m); const w = c.filter(e => e.maps); return w.length && Math.random() < 0.6 ? rnd(w) : rnd(c); }   /* 只在特定圖才有的（河邊、海邊）優先 */
  function start(e, id) { const me = cur = { e, id }; let n = 0; const go = () => { if (SC.id !== id || cur !== me) return; if (SC.trans || G.DLG.active() || G.mode !== 'play' || (G.HUB && G.HUB.card)) return ++n < 60 ? G.STORY.later(10, go) : 0; if (G.QSTAGE.Z || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || (EV.cur && !EV.cur.done)) { cur = null; return; }
      G.QSTAGE.scene({ q: PQ, map: id, quiet: false, done: () => { cur = null; } }, S => { ST.last = e.id; try { e.run(S, e); } catch (x) { ST.err = String((x && x.stack) || x); console.warn('mye', e.id, x); S.end(); } }); }; G.STORY.later(typeof e.g === 'string' ? 130 : 46, go); return true; }
  const ST = {};
  /* 22_event 進圖時呼叫：回傳 true＝這張圖這次演妖怪事件（或堵路的東西 24），不再抽原本的隨機事件 */
  const BL = []; let lastB = '';
  function enter(id) { cur = null; const d = D(); if (!okMap(id)) return false; const f = ST.force; ST.force = null; const g = grp(id), B = BL.filter(b => b.g.includes(g) && (!b.can || b.can(id))); let e = pick(id, f) || (f ? BL.find(b => b.id === f) : null); if (!e && !B.length) return false; if (!f && EV.cool > 0) { if (typeof g === 'string') EV.cool--; return false; } if (!f && d.cnt < 3 && Math.random() >= 0.35) { d.cnt++; dirty(); return false; }
    if (!f && !e && Math.random() >= 0.3) { d.cnt = 0; dirty(); return false; }   /* 這一章的妖怪都遇過了：堵路的東西少一點，讓原本的隨機事件也有機會 */
    if (!f && B.length && (!e || Math.random() < 0.3)) { const m = Math.min(...B.map(b => d.skip[b.id] || 0)), c = B.filter(b => (d.skip[b.id] || 0) === m && b.id !== lastB); e = rnd(c.length ? c : B); lastB = e.id; }   /* 堵路的東西會重複出現，這種看過的次數少的先來 */
    d.cnt = 0; dirty(); return start(e, id); }

  /* ---------- 結尾：o = { v 選了什麼, bond 結緣的名字, gift, q, again 還會再遇到 } ---------- */
  function fin(S, e, o) { o = o || {}; const d = D(); { if (o.again) d.skip[e.id] = (d.skip[e.id] || 0) + 1; else d.done[e.id] = 1; if (o.v !== undefined) d.v[e.id] = o.v; if (o.bond) { d.bond[e.id] = [e.g, 0]; G.STORY.later(20, () => G.UI.banner('結緣　' + o.bond, '')); } if (o.at) d.at[e.id] = [SC.id, Math.round(o.at[0]), Math.round(o.at[1])]; if (o.gift) gift(o.gift, o.q); dirty(); }
    S.later(o.wait === undefined ? 70 : o.wait, () => S.end()); }
  /* 選項：[[文字, 台詞, 要做的事]…] */
  const ask = (S, lines, opts) => S.ask(lines, opts.map(([l, t], i) => [l, t || [], i + 1]), v => { const f = opts[v - 1][2]; f && f(); });
  /* 站著的妖怪 */
  const pet = (S, t, p, m, o) => S.pet(t, p[0], p[1], kOf(t, m), o);
  /* 會打的妖怪：打到剩一半血停手 → cb(C)；C.n＝站著的牠，C.fight(強化)＝繼續打，打倒＝結束 */
  function half(S, e, u, name, cb, o) { o = o || {}; S.here(name); X.load([u]).then(() => { if (!S.on) return; const p = spot(200, 330), m = G.spawnOni(p[0], p[1], 24, lvN(), u); if (!m) return S.end(); m.hp = m.hpMax = Math.round(m.hpMax * (o.hp || 2.2)); m._qstg = 1; m._mye = 1; let ph = 1;
      m._half = () => { if (!S.on) return; ph = 2; S.hush(true); G.E = G.E.filter(x => x !== m); { const k = HK(H.y), d = Math.abs(m.x - H.x); if (d > k * 3.4 || d < k * 0.9 || Math.abs(m.y - H.y) > k * 1.1) { S.smoke(m.x, m.y, 1); const q = near([H.x, H.y], (m.x < H.x ? -1 : 1) * k * 1.9, 4); m.x = q[0]; m.y = q[1]; S.smoke(m.x, m.y, 1); } }   /* 夥伴在遠處打到牠停手：牠到主角面前來說話 */
        const n = pet(S, u, [m.x, m.y]); n.pet.k = (m.ratio || 1) * (G.EDK ? G.EDK(m) : 1.1); n.face = H.x < m.x ? -1 : 1; H.face = m.x < H.x ? -1 : 1;
        const C = { n, m, fight(up) { S.drop(n); m.hp = m.hpMax * 0.5; if (up) { m.atk = Math.round(m.atk * 1.3); m.hp = m.hpMax * 0.65; m.elite = name; } m.st = 'walk'; m.t = 0; m.stun = 0; m.delay = 0; G.E.push(m); ph = 3; } };
        S.later(12, () => cb(C)); };
      const f = S.every(() => { if (ph === 2 || (G.E.includes(m) && m.st !== 'dead' && m.hp > 0)) return; S.off(f); fin(S, e, ph === 3 ? { gift: 1.4, q: 1, v: 'fight' } : { again: 1 }); }); }); }
  { const d0 = G.damageOni; G.damageOni = function (e) { if (!e || !e._half || e.st === 'dead') return d0.apply(this, arguments);
      const hp = e.hp, P = 1e12; e.hp = hp + P; const r = d0.apply(this, arguments); e.hp = hp - (hp + P - e.hp); if (e.hp <= e.hpMax * 0.5) { e.hp = e.hpMax * 0.5; const f = e._half; e._half = null; e.st = 'walk'; G.STORY.later(6, f); } return r; }; }
  /* 靠近才開始（一次） */
  const come = (S, x, y, r, cb) => { const f = S.every(() => { if (typeof x === 'object' ? S.near(x.x, x.y, y) : S.near(x, y, r)) { S.off(f); (typeof x === 'object' ? r : cb)(); } }); };
  const mark = (S, id, n, label, fn, kind) => S.pt(id, n.x, n.y + 4, label, m => { S.rm(id); S.hush(true); H.face = n.x < H.x ? -1 : 1; fn(m); }, { obj: null, free: 1, kind: kind || 'look' });
  /* 用現有的圖換色（先染好存起來）；crop＝只畫上面這一段 */
  const TC = {}; function dyed(S, src, x, y, o) { const k = 'zs_' + src.replace(/\W/g, '_'); G.ASSET.img(k, src).catch(() => {}); const n = Object.assign({ x, y, face: 1, name: '', deco: 1, hold: true, keep: 1, _evc: 1, _qsKeep: 1, wk: 1 }, o || {}); n.qsdraw = m => { const im = G.IMG[k]; if (!im) return; const key = k + (m.dye || '') + (m.crop || ''); let cv = TC[key];
      if (!cv) { cv = TC[key] = document.createElement('canvas'); cv.width = im.width; cv.height = Math.round(im.height * (m.crop || 1)); const g = cv.getContext('2d'); g.drawImage(im, 0, 0); for (const [op, col] of m.dye || []) { g.globalCompositeOperation = op; g.fillStyle = col; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0); } }
      const w = m.wk * HK(m.y), h = w * cv.height / cv.width, c = G.ctx; let y0 = m.y + (m.bob || 0); if (m.hop > 0) { m.hop -= 1 / 16; y0 -= Math.abs(Math.sin(m.hop * Math.PI)) * HK(m.y) * 0.14; } c.save(); if (m.a !== undefined) c.globalAlpha *= m.a; c.translate(m.x + (m.jit || 0), y0); if (m.rot) c.rotate(m.rot); if (m.face < 0) c.scale(-1, 1); c.drawImage(cv, -w / 2, -h, w, h); c.restore(); };
    S.z.props.push(n); G.NPC.push(n); return n; }
  const chest = (S, x, y) => { const n = X.prop('chest_village_normal_closed', x, y, { glow: 1 }); n.open = () => { if (G.SFX) G.SFX.play('chest', { cl: 'ui' }); n.k = 'chest_village_normal_open'; n.opened = 1; n.glow = 0; }; return n; };
  /* 落雷：地上先出圈，再劈下來 */
  function zap(S, x, y, cb) { const k = HK(y), P = G.QSTAGE.play; P('x2_boss', 'fx_warn_circle', { x, y, size: k * 2.0, by: 'w', sy: 0.45, tpf: 6, loop: 10, layer: 'g', a: 0.95, tint: '255,225,120' });
    S.later(66, () => { P('fx_common', 'skill_lightning_strike_a', { x, y, size: k * 3.0, by: 'h', anc: 'b', tpf: 2, add: 1 }); P('b_gd_eqfx', 'fx_thunder_hit', { x, y: y - k * 0.3, size: k * 1.4, by: 'w', tpf: 2, add: 1 }); SC.shake = Math.max(SC.shake || 0, 6); if (Math.hypot(H.x - x, (H.y - y) * 1.6) < k * 0.95) try { G.hurtHero(Math.round(H.hpMax * 0.12), x); } catch (_) {} S.later(24, cb); }); }

  /* ================= 第 1 章 杉影古道 ================= */
  ev('yamauba', 1, (S, e) => half(S, e, 'yamauba', '山姥', C => { 
    ask(S, G.LN('355_sz_yokai.31'), [
      ['我去村裡幫妳問', G.LN('355_sz_yokai.32'), () => { S.off2(C.n); fin(S, e, { v: 'shoe', bond: '山姥', gift: 1.6, wait: 120 }); }],
      ['不關我的事', G.LN('355_sz_yokai.33'), () => C.fight()]]); }));
  ev('karakasa', 1, (S, e) => { const p = spot(190, 320), n = pet(S, 'karakasa', p, 0.85, { act: 'hit', spdK: 0.05, rot: 1.35 }); S.here('唐傘');
    mark(S, 'a', n, '破傘', () => ask(S, G.LN('355_sz_yokai.34'), [
      ['用布條幫它綁好', [], () => { n.rot = 0; n.act = 'idle'; n.spdK = 1; n.hop = 2; elx('regrowth', n.x, n.y - 16, 40); S.later(60, () => { n.hop = 2; S.say(G.LN('355_sz_yokai.35'), () => { n.hop = 4; S.off2(n); fin(S, e, { bond: '唐傘', gift: 1.4, wait: 110 }); }); }); }],
      ['走開', G.LN('355_sz_yokai.36'), () => { S.off2(n); fin(S, e, { again: 1, wait: 110 }); }]])); });
  ev('kodama', 1, (S, e) => { const p = spot(280, 400), dir = p[0] > H.x ? 1 : -1, tree = S.prop(OBJ('rb_sapling'), p[0], p[1], { wk: 0.8 }), rock = S.prop(OBJ('mossy_boulder'), p[0] - dir * 20, p[1] + 4, { wk: 0.62 }), K = [130, 190, 245, 300].map((d, i) => { const q = near(p, -dir * d, [-30, 24, -14, 36][i]); return pet(S, 'kodama', q, 0.5, { face: dir, act: 'idle', spdK: 0.2, ph: i * 200 }); });
    let seen = 0; mark(S, 'a', K[1], '木魂', () => S.say(G.LN('355_sz_yokai.37'), () => { seen = 1; }));
    mark(S, 'b', tree, '小樹苗', () => { S.rm('a'); ask(S, G.LN('355_sz_yokai.38'), [
      ['搬開石頭', [], () => { S.smoke(rock.x, rock.y, 1); S.drop(rock); SC.shake = 3; for (const n of K) { n.face = tree.x < n.x ? -1 : 1; n.spdK = 1; n.hop = 5; } S.later(40, () => S.say(G.LN('355_sz_yokai.39'), () => { const c = cons(); c.herb = Math.min(20, (c.herb || 0) + 2); dirty(); G.UI.toast('止血草藥 +2'); H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.3); for (const n of K) n.hop = 4; fin(S, e, { gift: 1.6, wait: 120 }); })); }],
      ['走開', G.LN('355_sz_yokai.40'), () => fin(S, e, { again: 1, wait: 160 })]]); }); });

  /* ================= 第 2 章 共岸 ================= */
  ev('kettle', 2, (S, e) => { const p = spot(190, 320), o = S.prop(OBJ('tanuki_kettle'), p[0], p[1], { wk: 0.72 }); S.here('狸', '茶壺'); const f = S.every(() => { if (S.t % 200 === 100) o.jit = 1.5; else if (S.t % 200 === 110) o.jit = 0; });
    mark(S, 'a', o, '茶壺', () => S.say(G.LN('355_sz_yokai.41'), () => { S.off(f); S.smoke(o.x, o.y, 1.4); S.drop(o); const n = pet(S, 'chadanuki', [o.x, o.y], 0.95); n.hop = 1; S.later(26, () => { const g = G.RPG.d(), pay = (g.gold || 0) >= 30;
      ask(S, G.LN('355_sz_yokai.42'), [
        pay ? ['幫牠付三十文', G.LN('355_sz_yokai.43'), () => { g.gold -= 30; dirty(); n.hop = 3; S.off2(n); fin(S, e, { v: 'pay', bond: '狸', gift: 1.2, wait: 110 }); }] : null,
        ['叫牠自己去道歉', G.LN('355_sz_yokai.44'), () => { S.off2(n); fin(S, e, { v: 'kettle', bond: '狸', gift: 1.2, wait: 110 }); }]].filter(Boolean)); }); })); });
  ev('kappa', 2, (S, e) => { const p = spot(180, 300), n = pet(S, 'akakappa', p, 0.58), w = t => say('kappa_child', t); S.here('小河童');
    mark(S, 'a', n, '小河童', () => ask(S, G.LN('355_sz_yokai.45'), [
      ['分牠一根', [], () => { const g = S.prop('a/ic2/gift_cucumber.webp', n.x + n.face * 16, n.y + 2, { wk: 0.34, bob: -14 }); n.hop = 2; S.later(50, () => { S.drop(g); S.say(G.LN('355_sz_yokai.46'), () => {
        const q = n.x < SC.def.w / 2 ? near(p, 420, -10) : near(p, -420, -10), reed = S.prop(OBJ('flat_reeds'), q[0], q[1] + 10, { wk: 1.6 }), box = chest(S, q[0], q[1] - 2);
        S.go(n, q[0] - Math.sign(q[0] - n.x) * 60, q[1] + 6, () => { n.face = Math.sign(q[0] - n.x) || 1; }, 1.7);
        come(S, q[0], q[1], 1.6, () => S.say(G.LN('355_sz_yokai.47'), () => S.pt('b', q[0], q[1] + 6, '箱子', () => { S.rm('b'); box.open(); n.hop = 3; fin(S, e, { bond: '小河童', gift: 2, q: 1, wait: 150 }); }, { obj: null, free: 1 }))); }); }); }],
      ['沒有', [w('……小氣。')], () => { S.off2(n); fin(S, e, { again: 1, wait: 110 }); }]], 1), 'talk'); });
  const WATER2 = { W_R02_02: [430, 418, 440, 520], W_R02_03: [945, 432, 940, 545], W_R02_07: [980, 338, 985, 482] };
  ev('backflow', 2, (S, e) => { const W = WATER2[SC.id], o = { x: W[0], y: W[1], face: 1, name: '', deco: 1, hold: true, keep: 1, _evc: 1, _qsKeep: 1, qsdraw: n => { const c = G.ctx, k = HK(n.y) * 0.62, a = G.t * 0.03; c.save(); c.translate(n.x + Math.cos(a) * 10, n.y + Math.sin(a) * 4); c.scale(1, 0.62); if (!n.still) c.rotate(a * 1.4); G.drawIcon(G.RPG.icon({ t: 17 }), -k / 2, -k / 2, k); c.restore(); } };
    S.z.props.push(o); G.NPC.push(o); const f = S.every(() => { if (S.t % 46 === 0) G.QSTAGE.play('fx_common', 'skill_water_break_a', { x: W[0] + 90 - (S.t % 180), y: W[1] + 6, size: HK(W[1]) * 0.7, by: 'w', sy: 0.4, tpf: 4, a: 0.5 }); });
    const q = near([W[2], W[3]], 0, 0); mark(S, 'a', { x: q[0], y: q[1] }, '河水', () => S.say(G.LN('355_sz_yokai.48'), () => ask(S, G.LN('355_sz_yokai.49'), [
      ['撕掉', [], () => { elx('water_jet', W[0], W[1], 40); SC.shake = 5; S.later(20, () => S.fight('水裡的妖怪', [{ t: ['akakappa', 'aokappa'], n: 5 }], () => { S.off(f); S.later(30, () => { o.still = 1; S.go(o, q[0] - 30, q[1] - 26, null, 1.2); S.later(90, () => S.say(G.LN('355_sz_yokai.50'), () => fin(S, e, { gift: 2.2, q: 1 }))); }); })); }],
      ['不碰', G.LN('355_sz_yokai.51'), () => fin(S, e, { again: 1, wait: 160 })]]))); }, { maps: WATER2 });

  /* ================= 第 3 章 狐路 ================= */
  ev('yokyubi', 3, (S, e) => half(S, e, 'yokyubi', '妖狐', C => { const teach = v => [v === '謝謝' ? '教牠說「謝謝」' : '教牠說「借過」', G.LN('355_sz_yokai.52'), () => { C.n.hop = 3; S.off2(C.n); fin(S, e, { v, bond: '妖狐', gift: 1.5, wait: 110 }); }];
    ask(S, [...G.LN('355_sz_yokai.53'), ifp('kuzuha', '……尾巴不要抖。你一抖，人家就知道你是狐狸。')], [teach('謝謝'), teach('借過'), ['繼續打', [], () => C.fight()]]); }));
  ev('nekomata', 3, (S, e) => { const p = spot(190, 320), n = pet(S, 'nekomata', p, 0.8); S.here('貓又');
    mark(S, 'a', n, '貓', () => ask(S, G.LN('355_sz_yokai.54'), [
      ['分牠一條魚乾', [], () => { S.go(n, n.x + n.face * -40, n.y, () => { n.face = H.x < n.x ? -1 : 1; S.say(G.LN('355_sz_yokai.55'), () => { D().fx.scout = 1; S.off2(n); fin(S, e, { v: 'fish', gift: 1, wait: 110 }); }); }, 1); }],
      ['騙牠說沒有', G.LN('355_sz_yokai.56'), () => { S.off2(n); D().done.nekomata = 1; dirty(); S.later(150, () => { elx('landing_splash', H.x, H.y, 40); G.AU && G.AU.sfx && G.AU.sfx('hit'); }); fin(S, e, { v: 'lie', wait: 230 }); }]]), 'talk'); });
  ev('foxfire', 3, (S, e) => { const c = near([H.x < SC.def.w / 2 ? H.x + 330 : H.x - 330, H.y], 0, 0), row = (dir, y, u) => [0, 1, 2, 3].map(i => pet(S, u, near(c, dir * (40 + i * 46), y), 0.5, { face: dir, ph: i * 170 })), A = row(-1, -34, 'kitsunebi'), B = row(1, 34, 'kitsunebi');
    const f = S.every(() => { for (const n of A) n.x -= 0.12; for (const n of B) n.x += 0.12; if (S.t % 90 === 0) elx('wing_gust', c[0] + 160, c[1] - 20, 30); });
    mark(S, 'a', { x: c[0], y: c[1] }, '狐火', () => { S.off(f); ask(S, G.LN('355_sz_yokai.57'), [
      ['跟左邊走', [], () => { for (const n of B) S.off2(n); const q = near(c, -260, -10); A.forEach((n, i) => S.go(n, q[0] - 30 + i * 26, q[1] - 24, null, 1.5)); const h = S.who('n_vendor_human', '迷路的貨郎', q[0] - 50, q[1] + 6, { face: 1 }); come(S, q[0], q[1], 1.6, () => S.say(G.LN('355_sz_yokai.58'), () => { for (const n of A) S.off2(n, -1); S.follow(h, false); S.walk(h, h.n ? h.n.x + 240 : q[0], q[1] + 10, () => S.gone(h), 1.3); fin(S, e, { gift: 2, q: 1, wait: 190 }); })); }],
      ['跟右邊走', [], () => { for (const n of A.concat(B)) { S.smoke(n.x, n.y, 0.7); S.drop(n); } S.say(G.LN('355_sz_yokai.59'), () => S.fight('林子裡的妖怪', [{ t: foes(), n: 6 }], () => fin(S, e, { gift: 1.6, q: 0 }))); }]]); }); });

  /* ================= 第 4 章 雷原 ================= */
  ev('kanakuma', 4, (S, e) => half(S, e, 'kanakuma', '金熊鬼', C => { 
    ask(S, G.LN('355_sz_yokai.60'), [
      ['坐著別動，等牠自己過來', [], () => { const n = C.n, d = n.face || 1, q = near([n.x, n.y], d * 230, 14), k = pet(S, 'enemy_raiju', q, 0.42, { face: -d }); S.go(k, n.x + d * 60, n.y + 10, () => { k.hop = 1; S.later(40, () => S.say(G.LN('355_sz_yokai.61'), () => { k.x = n.x + d * 14; k.y = n.y + 6; k.z = 10; k.act = 'idle'; k.spdK = 0.3; S.say(G.LN('355_sz_yokai.62'), () => fin(S, e, { bond: '金熊鬼', gift: 2, q: 1, wait: 200 })); })); }, 0.8); }],
      ['繼續打', [], () => C.fight()]]); }));
  ev('raiju', 4, (S, e) => { const p = spot(180, 300), st = S.prop(OBJ('mossy_boulder'), p[0], p[1] - 4, { wk: 1.5 }), n = pet(S, 'enemy_raiju', [p[0] + 26, p[1] + 6], 0.42), fx = S.every(() => { if (S.t % 50 === 0) G.QSTAGE.play('b_gd_eqfx', 'fx_thunder_hit', { x: n.x, y: n.y - 10, size: HK(n.y) * 0.4, by: 'w', tpf: 2, add: 1 }); });
    mark(S, 'a', n, '小雷獸', () => ask(S, [...G.LN('355_sz_yokai.63'), ifp('takemikazuchi', '……別急。牠聽得懂。')], [
      ['陪牠往雷聲的方向走', [], () => { const dir = n.x < SC.def.w / 2 ? 1 : -1, a = near([n.x, n.y], dir * 230, 0), b = near([n.x, n.y], dir * 440, -6); S.go(n, a[0], a[1], () => { come(S, n, 2.4, () => S.fight('搶小雷獸的妖怪', [{ t: foes(), n: 6 }], () => S.go(n, b[0], b[1], () => come(S, n, 2.4, () => { const m = pet(S, 'muraiju', near(b, dir * 170, -30), 1.25, { face: -dir }); elx('thunder_call', m.x, m.y - 60, 50); SC.shake = 5; n.hop = 4; S.say(G.LN('355_sz_yokai.64'), () => S.go(n, m.x - dir * 40, m.y + 16, () => S.say(G.LN('355_sz_yokai.65'), () => { S.off2(m, dir); S.off2(n, dir); const g = G.RPG.d(); g.mats.jade = (g.mats.jade || 0) + 3; G.UI.toast('勾玉原石 +3'); fin(S, e, { bond: '小雷獸', gift: 2, q: 1, wait: 110 }); }), 1.8)); }), 1.4))); }, 1.4); }],
      ['走開', [], () => fin(S, e, { again: 1, wait: 60 })]])); });
  ev('floatstone', 4, (S, e) => { const p = spot(220, 340), big = S.prop(OBJ('thunder_rock'), p[0], p[1], { wk: 1.5 }), R = [[-90, 20], [-50, 46], [64, 40], [98, 10], [30, 58], [-20, 30]].map(([dx, dy], i) => { const q = near(p, dx, dy); return S.prop(OBJ('mossy_boulder'), q[0], q[1], { wk: 0.3 + (i % 3) * 0.08, bob: 0, i }); });
    let up = 0, on = 0; S.every(() => { if (on === 1) up = Math.min(1, up + 0.02); else if (on === 2) up = Math.max(0, up - 0.1); for (const r of R) r.bob = -up * (26 + r.i * 5 + Math.sin(G.t * 0.05 + r.i) * 5); });
    come(S, p[0], p[1], 2.6, () => { S.hush(true); on = 1; S.later(70, () => S.say(G.LN('355_sz_yokai.66'), () => zap(S, H.x, H.y, () => zap(S, H.x, H.y, () => zap(S, p[0], p[1], () => { on = 2; S.drop(big); S.smoke(p[0], p[1], 2); elx('holy_glint', p[0], p[1] - 10, 50); S.say(G.LN('355_sz_yokai.67'), () => { const g = G.RPG.d(); g.mats.jade = (g.mats.jade || 0) + 3; G.UI.toast('勾玉原石 +3'); fin(S, e, { gift: 2.2, q: 1 }); }); }))))); }); });

  /* ================= 第 5 章 炭里 ================= */
  ev('tesso', 5, (S, e) => half(S, e, 'tesso', '鐵鼠', C => { ask(S, G.LN('355_sz_yokai.68'), [
      ['唸給牠聽', G.LN('355_sz_yokai.69'), () => { C.n.hop = 3; S.off2(C.n); fin(S, e, { v: 'read', bond: '鐵鼠', gift: 1.5, wait: 110 }); }],
      ['書留下，你走', G.LN('355_sz_yokai.70'), () => { S.off2(C.n); fin(S, e, { v: 'leave', gift: 1.5, wait: 110 }); }]]); }));
  ev('chochin', 5, (S, e) => { const p = spot(190, 320), n = pet(S, 'onichochin', p, 0.8, { lie: 1, a: 0.6 }); S.here('鬼提燈');
    mark(S, 'a', n, '鬼提燈', () => ask(S, G.LN('355_sz_yokai.71'), [
      ['分它一點火', [ifp('kuzuha', '我來。……這點火，不用還。')], () => { elx('fire_burst', n.x, n.y - 20, 30); n.lie = 0; n.a = 1; n.hop = 3; S.later(40, () => S.say(G.LN('355_sz_yokai.72'), () => { S.off2(n); fin(S, e, { bond: '鬼提燈', gift: 1.4, wait: 110 }); })); }],
      ['走開', [], () => fin(S, e, { again: 1, wait: 60 })]])); });
  ev('hearth', 5, (S, e) => { const p = spot(190, 330), o = S.prop(OBJ('old_hearth'), p[0], p[1]); mark(S, 'a', o, '舊灶', () => ask(S, G.LN('355_sz_yokai.73'), [
      ['添一根柴', [], () => { elx('fire_burst', o.x, o.y - 14, 40); S.later(34, () => S.say(G.LN('355_sz_yokai.74'), () => { const g = G.RPG.d(); g.mats.iron = (g.mats.iron || 0) + 10; G.UI.toast(G.RPG.MATS.iron.n + ' +10'); fin(S, e, { gift: 1.6, q: 1 }); })); }],
      ['走開', [], () => fin(S, e, { again: 1, wait: 60 })]])); });

  /* ================= 第 6 章 雲上 ================= */
  ev('nurikabe', 6, (S, e) => { const dir = H.x < SC.def.w / 2 ? 1 : -1, p = near([H.x + dir * 300, H.y], 0, 0), nest = S.prop(OBJ('road_nest'), p[0] + dir * 64, p[1] - 10, { wk: 0.7 }), n = pet(S, 'nurikabe', p, 1, { face: -dir }), w = t => say('塗壁', t); S.here('塗壁');
    const f = S.every(() => { const ty = Math.max(p[1] - 60, Math.min(p[1] + 60, H.y)); if (S.near(n.x, n.y, 5)) n.y += Math.max(-1.2, Math.min(1.2, ty - n.y)); });
    const M = S.pt('a', n.x, n.y + 6, '牆', () => { S.off(f); S.rm('a'); S.hush(true); ask(S, G.LN('355_sz_yokai.75'), [
      ['把鳥巢放到牆頂上', [], () => { nest.x = n.x; nest.y = n.y + 1; nest.bob = -HK(n.y) * n.pet.k * 0.92; S.say(G.LN('355_sz_yokai.76'), () => fin(S, e, { v: 'top', at: [n.x, n.y], bond: '塗壁', gift: 1.8, q: 1, wait: 180 })); }],
      ['繞遠路', [w('……謝。')], () => fin(S, e, { v: 'round', at: [n.x, n.y], bond: '塗壁', gift: 1.2, wait: 160 })]]); }, { obj: null, free: 1, kind: 'talk' }); S.every(() => { M.x = n.x; M.y = n.y + 6; }); });
  ev('koma', 6, (S, e) => { const p = spot(200, 320); let o = S.prop(OBJ('koma_stone'), p[0], p[1]); const Pt = [near(p, -190, 40), near(p, 200, 30)], ok = Math.random() < 0.5 ? 0 : 1;
    mark(S, 'a', o, '狛石', () => S.say([...G.LN('355_sz_yokai.77'), ifp('shiro', '……你也是看門的吧。蒼真，耳朵應該掉在附近。')], () => { S.hush(false); let got = 0;
      Pt.forEach((q, i) => S.pt('p' + i, q[0], q[1], ['草叢', '石頭堆'][i], () => { S.rm('p' + i); if (i !== ok) return S.say(G.LN('355_sz_yokai.78')); got = 1; S.rm('p' + (1 - i)); S.say(G.LN('355_sz_yokai.79'), () => S.pt('b', p[0], p[1] + 6, '狛石', () => { S.rm('b'); S.drop(o); o = S.prop(OBJ('koma_stone_fixed'), p[0], p[1]); elx('holy_glint', p[0], p[1] - 34, 60); S.later(30, () => S.say([...G.LN('355_sz_yokai.80'), ifp('shiro', '站好。別輸給風。')], () => fin(S, e, { gift: 2, q: 1, wait: 150 }))); }, { obj: null, free: 1 })); }, { obj: i ? 'img:obj_block_rock_done' : 'img:obj_bush' })); })); });
  ev('shadow', 6, (S, e) => { const n = pet(S, 'kageshinobi', [H.x - H.face * 40, H.y + 10], 0.95, { a: 0 }); const f = S.every(() => { n.a = Math.min(0.42, n.a + 0.004); n.x += (H.x - H.face * 44 - n.x) * 0.12; n.y += (H.y + 10 - n.y) * 0.12; n.face = H.face; n.st = Math.abs(H.x - H.face * 44 - n.x) > 3 ? 'walk' : 'idle'; });
    S.here('影子'); S.later(240, () => { S.hush(true); const go = () => { S.off(f); S.drop(n); S.fight('多出來的影子', [{ t: ['kageshinobi'], n: 1, elite: '影子', eliteT: 'kageshinobi', eliteK: 3.5 }], () => fin(S, e, { gift: 2, q: 1 })); };
      ask(S, G.LN('355_sz_yokai.81'), [['走到太陽底下', G.LN('355_sz_yokai.82'), go], ['停下來', G.LN('355_sz_yokai.83'), () => { try { G.hurtHero(Math.round(H.hpMax * 0.15), n.x); } catch (_) {} go(); }]]); }); });

  /* ================= 第 7 章 紙人 ================= */
  ev('kinkasa', 7, (S, e) => half(S, e, 'kinkasa', '金唐傘', C => { const w = t => say('金唐傘', t); ask(S, G.LN('355_sz_yokai.84'), [
      ['先替別人遮雨吧', G.LN('355_sz_yokai.85'), () => { C.n.hop = 3; S.off2(C.n); fin(S, e, { v: 'share', bond: '金唐傘', gift: 1.6, wait: 110 }); }],
      ['她不會回來了', [w('你騙人！')], () => C.fight()]]); }));
  ev('ittan', 7, (S, e) => { const p = spot(200, 320), n = pet(S, 'ittan', p, 1, { jit: 0 }), N = [[-24, -52], [6, -70], [26, -40]].map(([dx, dy], i) => dyed(S, OBJ('seal_nail'), p[0] + dx, p[1] + 2 + i, { wk: 0.2, bob: dy, crop: 0.72, rot: 0.5 })); S.here('一反木綿'); const f = S.every(() => { n.x = p[0] + Math.sin(G.t * 0.7) * 1.3; }); let k = 0;
    const pull = () => S.pt('n', p[0], p[1] + 8, '釘子', () => { S.rm('n'); const o = N[k++]; elx('cross_cut', o.x, o.y + o.bob, 20); S.drop(o); SC.shake = 2; if (k === 1) S.later(24, pull); else if (k === 2) S.later(20, () => S.fight('黑衣人', [{ t: ['kunoichi', 'kageshinobi'], n: 5 }], () => pull())); else { S.off(f); n.hop = 2; S.later(30, () => S.say(G.LN('355_sz_yokai.86'), () => { S.off2(n, 0, null, 4); fin(S, e, { bond: '一反木綿', gift: 1.8, q: 1, wait: 120 }); })); } }, { obj: null, free: 1 });
    mark(S, 'a', n, '白布', () => ask(S, G.LN('355_sz_yokai.87'), [['拔釘子', [], () => pull()], ['走開', [], () => fin(S, e, { again: 1, wait: 60 })]])); });
  ev('dolls', 7, (S, e) => { const p = spot(200, 320), K = [-34, 0, 32].map((d, i) => pet(S, 'shikigami_doll', near(p, d, i * 4), [0.62, 0.55, 0.4][i] / 0.6, { face: 1, act: 'walk', spdK: 0.02 }));
    mark(S, 'a', K[1], '紙人', () => ask(S, G.LN('355_sz_yokai.88'), [
      ['趁現在打倒', [], () => { K.forEach(n => S.drop(n)); S.fight('躲雨的紙人', [{ t: ['shikigami_doll'], n: 3 }], () => fin(S, e, { v: 'beat', gift: 1.8, q: 1 })); }],
      ['不管他們', [], () => { S.hush(false); const f = S.every(() => { if (S.near(p[0], p[1], 5)) return; S.off(f); const n = K[2]; n.hop = 3; n.spdK = 0.5; S.cam((H.x + p[0]) / 2, p[1]); S.say(G.LN('355_sz_yokai.89'), () => { S.cam(); D().fx.doll = 1; fin(S, e, { v: 'spare', gift: 1, wait: 40 }); }); }); }]])); }, { maps: { W_R07_03: 1, W_R07_05: 1 } });   /* 只在下雨的圖 */

  /* ================= 第 8 章 鬼宴（避難山谷之後） ================= */
  const aft8 = () => Q.isDone('c8_m4');
  ev('sentry', 8, (S, e) => { const p = spot(210, 320), h = S.who('n_t_oni_veteran', '鬼族哨兵', p[0], p[1]), w = t => say('oni_sentry', t); S.later(40, () => S.bub(h, '站住！', 160));
    S.pt('a', p[0], p[1] + 4, '鬼族哨兵', () => { S.rm('a'); S.hush(true); const raid = Q.choice('c8_feast') === 'raid';
      ask(S, G.LN('355_sz_yokai.90').concat(raid ? G.LN('355_sz_yokai.91') : []), [
        ['酒吞在曙火營地等你們', G.LN('355_sz_yokai.92'), () => { S.later(20, () => S.walk(h, p[0] + (p[0] < SC.def.w / 2 ? -1 : 1) * 420, p[1], () => S.gone(h), 1.5)); fin(S, e, { v: 'home', gift: 1.8, q: 1, wait: 240 }); }],
        ['那你繼續站', [w('……我會的。')], () => fin(S, e, { again: 1, wait: 120 })]]); }, { obj: null, free: 1, kind: 'talk' }); }, { when: aft8 });
  ev('bandit', 8, (S, e) => { const p = spot(200, 320), n = pet(S, 'bandit_knife', p, 1, { lie: 1 }); S.here('山賊');
    mark(S, 'a', n, '受傷的山賊', () => ask(S, G.LN('355_sz_yokai.93'), [
      hasHerb() ? ['拿藥幫他包紮', G.LN('355_sz_yokai.94'), () => { useHerb(); elx('regrowth', n.x, n.y - 10, 40); fin(S, e, { v: 'heal', gift: 1.2, wait: 160 }); }] : null,
      ['綁起來，交給孫六', G.LN('355_sz_yokai.95'), () => fin(S, e, { v: 'jail', gift: 1.4, wait: 120 })],
      ['走開', [], () => fin(S, e, { again: 1, wait: 60 })]].filter(Boolean))); }, { when: aft8 });
  ev('jars', 8, (S, e) => { const p = spot(190, 320), o = S.prop(OBJ('two_sake_jars'), p[0], p[1]); mark(S, 'a', o, '兩壺酒', () => ask(S, [...G.LN('355_sz_yokai.96'), ifp('ibaraki', '鬼的那壺是甜的。……那是給小孩喝的。')], [
      ['合掌', G.LN('355_sz_yokai.97'), () => { elx('holy_glint', p[0], p[1] - 16, 50); G.BUFF && G.BUFF.add('def', 10, 18000); fin(S, e, { v: 'pray', at: p, gift: 1.4, q: 1, wait: 150 }); }],
      ['喝掉', [ifp('shiro', '吐出來。'), ...G.LN('355_sz_yokai.98')], () => { H.hp = Math.max(1, H.hp - H.hpMax * 0.2); fin(S, e, { v: 'drink', at: p, wait: 120 }); }]])); }, { when: aft8 });

  /* ================= 第 9 章 蜘蛛 ================= */
  ev('ubume', 9, (S, e) => half(S, e, 'ubume', '產女', C => { const w = t => say('產女', t); ask(S, G.LN('355_sz_yokai.99'), [
      ['接過來抱', [], () => ask(S, G.LN('355_sz_yokai.100'), [
        ['繼續抱著', G.LN('355_sz_yokai.101'), () => { elx('leaf_smoke', H.x, H.y - 20, 40); G.BUFF && G.BUFF.add('atk', 15, 36000); G.UI.toast('攻擊 +15%，10 分鐘'); S.off2(C.n); fin(S, e, { v: 'hold', gift: 1.6, q: 1, wait: 110 }); }],
        ['放下', G.LN('355_sz_yokai.102'), () => { S.off2(C.n); fin(S, e, { v: 'drop', wait: 110 }); }]])],
      ['不抱', [w('……')], () => C.fight()]]); }));
  ev('kogumo', 9, (S, e) => { const p = spot(190, 310), n = pet(S, 'kogumo', p, 0.6), purge = Q.choice('c9_spider') === 'purge', leaf = S.prop(OBJ('bush'), p[0] + 10, p[1] - 6, { wk: 0.9 }); void leaf;
    mark(S, 'a', n, '小蜘蛛', () => { if (purge) n.pet.k *= 0.9; ask(S, [...G.LN('355_sz_yokai.103'), purge ? nar('（牠看到你的刀，縮成了一團。）') : null], [
      ['用細樹枝幫牠固定', [], () => { elx('regrowth', n.x, n.y - 8, 40); S.later(40, () => S.go(n, n.x - n.face * -26, n.y + 4, () => S.say(G.LN('355_sz_yokai.104'), () => { S.off2(n); fin(S, e, { v: 'heal', bond: '小蜘蛛', gift: 1.5, wait: 110 }); }), 0.6)); }],
      ['走開', [], () => fin(S, e, { again: 1, wait: 60 })]]); }); });
  ev('letter', 9, (S, e) => { const p = spot(190, 320), o = S.prop(OBJ('silk_letter'), p[0], p[1]); mark(S, 'a', o, '信', () => ask(S, G.LN('355_sz_yokai.105'), [
      ['掛回去', [], () => { const n = pet(S, 'kogumo', [p[0] - 34, p[1] - 2], 0.42, { face: 1, z: HK(p[1]) * 0.62 / SC.depth(p[1]) }); S.go(n, p[0] + 26, p[1] - 2, () => S.say(G.LN('355_sz_yokai.106'), () => fin(S, e, { v: 'back', gift: 1.5, q: 1, wait: 120 })), 0.7); }],
      ['幫忙送到織布工坊', [], () => { S.smoke(p[0], p[1] - 10, 0.6); S.drop(o); fin(S, e, { v: 'deliver', wait: 60 }); }]])); });

  /* ================= 第 10 章 潮汐 ================= */
  const SEA = { W_R10_01: [1510, 402, 1480, 470], W_R10_02: [1010, 432, 1000, 525], W_R10_03: [1500, 405, 1470, 480], W_R10_05: [1155, 408, 1150, 485], W_R10_06: [1255, 408, 1240, 500] };
  ev('umibozu', 10, (S, e) => half(S, e, 'umibozu', '海坊主', C => { ask(S, G.LN('355_sz_yokai.107'), [
      ['借牠一支好的', G.LN('355_sz_yokai.108'), () => { for (let i = 0; i < 3; i++) S.later(i * 12, () => elx('landing_splash', H.x + (i - 1) * 70, H.y + 6, 40)); S.off2(C.n); S.later(40, () => S.fight('跟著水上岸的妖怪', [{ t: ['isoonna', 'enemy_ningyo'], n: 5 }], () => fin(S, e, { v: 'good', gift: 1.8, q: 1 }))); }],
      ['借牠一支沒有底的', G.LN('355_sz_yokai.109'), () => { S.off2(C.n); fin(S, e, { v: 'hole', gift: 1.6, wait: 110 }); }],
      ['問牠要舀什麼', [...G.LN('355_sz_yokai.110'), inP('shion') ? say('shion', '船上的人已經回家了。我聽得到，海裡沒有人在喊了。') : 蒼('他們不在船上了。……已經回家了。'), ...G.LN('355_sz_yokai.111')], () => { S.off2(C.n, 0, null, 0.4); elx('landing_splash', C.n.x, C.n.y, 40); fin(S, e, { v: 'ask', bond: '海坊主', gift: 2, q: 1, wait: 110 }); }]]); }));
  ev('ningyo', 10, (S, e) => { const W = SEA[SC.id], end = near([W[2], W[3]], 0, 0), p = near(end, end[0] > SC.def.w / 2 ? -520 : 520, 60), n = pet(S, 'enemy_ningyo', p, 0.9, { lie: 1 }); S.here('人魚');
    mark(S, 'a', n, '人魚', () => ask(S, G.LN('355_sz_yokai.112'), [
      ['抱她回海裡', [], () => { n.lie = 0; n.act = 'idle'; n.pet.k *= 0.8; let half = 0, fight = 0; const f = S.every(() => { if (!fight) { n.x = H.x + H.face * 12; n.y = H.y + 2; n.z = 16; n.face = H.face; }
          const d = Math.hypot(H.x - end[0], H.y - end[1]); if (!half && d < 300) { half = fight = 1; n.z = 0; S.fight('攔路的磯女', [{ t: ['isoonna'], n: 4 }], () => { fight = 0; }); }
          if (half && !fight && d < 70) { S.off(f); S.rm('g'); n.z = 0; S.go(n, W[0], W[1] + 20, () => { elx('landing_splash', n.x, n.y, 40); S.say(G.LN('355_sz_yokai.113'), () => { S.off2(n, 0, null, 0.3); fin(S, e, { bond: '人魚', gift: 2, q: 1, wait: 110 }); }); }, 1.6); } });
        S.pt('g', end[0], end[1], '海邊', () => {}, { obj: null, free: 1 }); }],
      ['走開', [], () => fin(S, e, { again: 1, wait: 60 })]])); }, { maps: SEA });
  ev('footprints', 10, (S, e) => { const P = [[1470, 478], [1290, 520], [1110, 486]], big = (y, k) => { for (let i = 0; i < 4; i++) S.prop(OBJ('prints_straw'), 1160 + i * 92, y + Math.sin(i * 1.3) * 8, { wk: 1.6 * k, base: 0.6 }); };
    big(500, 1); mark(S, 'a', { x: P[0][0], y: P[0][1] }, '腳印', () => S.say(G.LN('355_sz_yokai.114'), () => { S.hush(false); S.pt('b', P[2][0], P[2][1], '漁屋門口', () => { S.rm('b'); big(546, 1); big(566, 0.62);
      S.say(G.LN('355_sz_yokai.115'), () => S.pt('c', P[0][0], P[0][1] + 24, '海邊', () => { S.rm('c'); S.say(G.LN('355_sz_yokai.116'), () => { elx('holy_glint', P[0][0], P[0][1] + 10, 50); S.say(G.LN('355_sz_yokai.117'), () => fin(S, e, { gift: 2.6, q: 2 })); }); }, { obj: null, free: 1 })); }, { obj: null, free: 1 }); })); }, { maps: { W_R10_01: 1 } });

  /* ================= 第 11 章 黃泉 ================= */
  ev('shikome', 11, (S, e) => half(S, e, 'shikome', '醜女', C => { ask(S, G.LN('355_sz_yokai.118'), [
      ['妳自己覺得呢？', G.LN('355_sz_yokai.119'), () => { S.off2(C.n); fin(S, e, { v: 'self', bond: '醜女', gift: 1.8, q: 1, wait: 110 }); }],
      ['嗯，很醜', G.LN('355_sz_yokai.120'), () => C.fight(1)],
      ['妳跑得很快', G.LN('355_sz_yokai.121'), () => { S.off2(C.n); fin(S, e, { v: 'run', gift: 1.2, wait: 110 }); }]]); }));
  ev('skel', 11, (S, e) => { const p = spot(200, 310), n = pet(S, 'skel', p, 0.95), w = t => say('骷髏兵', t); S.here('骷髏兵');
    mark(S, 'a', n, '骷髏兵', () => S.say(G.LN('355_sz_yokai.122'), () => { S.hush(false); const K = [['樹枝', '……不是這根。', 0], ['野獸的骨頭', '……不是這根。這是鹿的。', 0], ['有疙瘩的骨頭', '就是這根！小時候爬樹摔斷過，這裡有個疙瘩。', 1]].sort(() => Math.random() - 0.5), PT = [near(p, -200, 30), near(p, 190, 50), near(p, 60, 120)];
      let bag = [];   /* 手上拿著的骨頭：可以一次撿好幾根再拿給他 */
      K.forEach((k9, i) => S.pt('k' + i, PT[i][0], PT[i][1], k9[0], () => { S.rm('k' + i); bag.push(k9); S.rm('b'); S.pt('b', p[0], p[1] + 6, '骷髏兵', () => { S.rm('b'); const L9 = bag.sort((x, y) => x[2] - y[2]), ok = L9.some(x => x[2]), T9 = L9.map(x => w(x[1])); bag = []; if (!ok) return S.say(T9); for (let j = 0; j < 3; j++) S.rm('k' + j); S.say([...T9, ...G.LN('355_sz_yokai.123')], () => { n.a = 1; let q = 1; const f = S.every(() => { q -= 1 / 110; n.a = Math.max(0, q); if (S.t % 14 === 0) G.QSTAGE.play('fx_foeorb', 'wisp', { x: n.x + (Math.random() - 0.5) * 30, y: n.y - 30 - Math.random() * 30, size: HK(n.y) * 0.2, tpf: 4, add: 1, tint: '210,235,255' }); if (q <= 0) { S.off(f); S.drop(n); S.say(G.LN('355_sz_yokai.124'), () => fin(S, e, { gift: 2.4, q: 2 })); } }); }); }, { obj: null, free: 1, kind: 'talk' }); }, {})); }), 'talk'); });
  ev('voice', 11, (S, e) => { S.later(150, () => { S.hush(true); EV.fog = 1; S.here('聲音'); ask(S, [...G.LN('355_sz_yokai.125'), ifp('shiro', '別回答。')], [
      ['回答', G.LN('355_sz_yokai.126'), () => S.fight('霧裡的手', [{ t: ['yomigun', 'gaki', 'shikome'], n: 6 }], () => { EV.fog = 0; fin(S, e, { v: 'answer', gift: 1.8, q: 1 }); })],
      ['不回答，繼續走', G.LN('355_sz_yokai.127'), () => { S.later(40, () => { EV.fog = 0; }); H.hp = H.hpMax; fin(S, e, { v: 'pass', gift: 1.6, q: 1 }); }]]); }); });

  /* ================= 第 12 章 立約 ================= */
  ev('kagemusha', 12, (S, e) => half(S, e, 'kagemusha', '影武者', C => { ask(S, G.LN('355_sz_yokai.128'), [
      ['把面具拿下來', G.LN('355_sz_yokai.129'), () => { S.off2(C.n); fin(S, e, { v: 'mask', gift: 2, q: 2, wait: 110 }); }],
      ['那你就是他', G.LN('355_sz_yokai.130'), () => C.fight(1)]]); }));
  ev('deserter', 12, (S, e) => { const p = spot(200, 320), dir = p[0] > H.x ? 1 : -1, n = pet(S, 'doma_soldier', p, 0.95), st = S.prop(OBJ('mossy_boulder'), p[0] - dir * 22, p[1] + 8, { wk: 1.3 }); void st; S.here('逃出來的小兵');
    mark(S, 'a', { x: p[0], y: p[1] + 10 }, '小兵', () => ask(S, G.LN('355_sz_yokai.131'), [
      ['叫他去神社', G.LN('355_sz_yokai.132'), () => { S.off2(n, dir, null, 3); fin(S, e, { v: 'shrine', gift: 1.6, q: 1, wait: 110 }); }],
      ['叫他帶路', G.LN('355_sz_yokai.133'), () => { D().fx.lead = 1; S.off2(n, dir, null, 3); fin(S, e, { v: 'lead', gift: 1.6, wait: 110 }); }]]), 'talk'); });
  ev('sealstone', 12, (S, e) => { const p = spot(200, 320), o = S.prop(OBJ('seal_stone_s4'), p[0], p[1], { wk: 1.3 }), f = S.every(() => { if (S.t % 26 === 0) G.QSTAGE.play('x2_core', 'fx_smoke', { x: p[0] + (Math.random() - 0.5) * 30, y: p[1] - HK(p[1]) * (0.7 + Math.random() * 0.4), size: HK(p[1]) * 0.7, by: 'w', tpf: 5, a: 0.4 }); });
    mark(S, 'a', o, '封印石', () => ask(S, [...G.LN('355_sz_yokai.134'), ifp('shiro', '裡面有東西在推。')], [
      ['守到它涼下來', [], () => S.guard({ p: [p[0], p[1]], caster: false, title: '守住封印石', sub: '', barLabel: '封印石', guard: 1, dur: 30, foes: foes(), maxN: 5, every: 300, sigil: 'fx_sigil_shrine', inflow: false, shards: false, fin: 'plain', doneTitle: '石頭涼了', keepHero: 1, lines: {} }, () => { S.off(f); S.say(G.LN('355_sz_yokai.135'), () => fin(S, e, { v: 'guard', gift: 2.4, q: 2 })); })],
      ['走開', [], () => { S.off(f); fin(S, e, { again: 1, wait: 60 }); }]])); });

  /* ================= 外傳 北歐 ================= */
  ev('draugr', 'gd', (S, e) => half(S, e, 'gd_draugr', '亡者戰士', C => { const n = C.n; ask(S, G.LN('355_sz_yokai.136'), [
      ['已經到岸了', G.LN('355_sz_yokai.137'), () => { elx('wing_gust', n.x, n.y - 20, 50); S.off2(n, 0, null, 0.2); fin(S, e, { v: 'shore', gift: 2, q: 2, wait: 110 }); }],
      ['再划一下就到了', G.LN('355_sz_yokai.138'), () => { n.hop = 3; S.off2(n); fin(S, e, { v: 'row', bond: '亡者戰士', gift: 1.6, q: 1, wait: 110 }); }]]); }));
  ev('mistwolf', 'gd', (S, e) => { const p = spot(200, 320), n = pet(S, 'gd_mistwolf', p, 0.95, { act: 'hit', spdK: 0.15 }); mark(S, 'a', n, '霧狼', () => ask(S, G.LN('355_sz_yokai.139'), [
      ['打開捕獸夾', G.LN('355_sz_yokai.140'), () => { n.act = null; n.spdK = 1; n.hop = 1; S.off2(n, 0, () => { elx('howl', H.x, H.y - 60, 40); }, 4); S.later(100, () => S.say(G.LN('355_sz_yokai.141'), () => fin(S, e, { bond: '霧狼', gift: 1.6, q: 1 }))); }],
      ['走開', [], () => fin(S, e, { again: 1, wait: 60 })]])); });
  const PERCH = { G03: [660, 430, 290], G09: [330, 430, 190] };
  ev('ravens', 'gd', (S, e) => { const T = PERCH[SC.id], a = S.pet('n_gd_huginn', T[0] - 16, T[1], 0.34, { z: T[2] / SC.depth(T[1]), face: -1, act: 'perch_idle' }), b = S.pet('n_gd_muninn', T[0] + 44, T[1], 0.34, { z: (T[2] + 12) / SC.depth(T[1]), face: 1, act: 'perch_idle' }); S.here('聲音');
    come(S, T[0], T[1] + 60, 3.2, () => { S.hush(true); S.cam(T[0], T[1] - 60); S.say(G.LN('355_sz_yokai.142'), () => { a.face = b.face = H.x < T[0] ? -1 : 1; S.later(40, () => { a.act = b.act = 'fly'; const f = S.every(() => { a.z += 2.2; b.z += 2; a.x += 2.4; b.x += 2.8; }); S.later(80, () => { S.off(f); S.drop(a); S.drop(b); S.cam(); const q = near(T, 20, 80); dyed(S, 'a/p/objs/item_arashi_feather.webp', q[0], q[1], { wk: 0.36, dye: [['multiply', '#2a2c38']] }); S.say(G.LN('355_sz_yokai.143'), () => fin(S, e, { gift: 1.8, q: 1, wait: 140 })); }); }); }); }); }, { maps: PERCH, when: () => !F().gd_end && !Q.isDone('gd_m12') });

  /* ================= 外傳 對馬・壹岐 ================= */
  ev('yuan', 'ts', (S, e) => half(S, e, 'ts_yuan_spear', '怨靈兵', C => { const n = C.n; ask(S, G.LN('355_sz_yokai.144'), [
      ['指給他看', G.LN('355_sz_yokai.145'), () => { S.off2(n, 0, null, 3); fin(S, e, { v: 'point', gift: 2, q: 2, wait: 110 }); }],
      ['繼續打', [], () => C.fight()]]); }));
  ev('gaki', 'ts', (S, e) => { const p = spot(200, 320), o = S.prop(OBJ('hokora_ts'), p[0], p[1] - 14), n = pet(S, 'gaki', near(p, H.x < p[0] ? -46 : 46, 12), 0.85, { face: H.x < p[0] ? 1 : -1 }); void o; S.here('餓鬼');
    mark(S, 'a', n, '餓鬼', () => ask(S, G.LN('355_sz_yokai.146'), [
      ['放一個飯糰', G.LN('355_sz_yokai.147'), () => { const g = S.prop('a/ic2/gift_onigiri.webp', n.x + n.face * 18, n.y + 3, { wk: 0.32 }); S.later(90, () => { S.drop(g); S.say(G.LN('355_sz_yokai.148'), () => { S.off2(n); fin(S, e, { bond: '餓鬼', gift: 1.8, q: 1, wait: 110 }); }); }); }],
      ['走開', [], () => fin(S, e, { again: 1, wait: 60 })]])); });
  ev('ships', 'ts', (S, e) => { const W = { T01: [150, 520, 1500], T04: [60, 540, 1600] }[SC.id], B = [0, 1, 2, 3].map(i => S.prop('a/tk/cg/boat_cn_sail.webp', W[0] - 40 - i * 130, W[1] - 40 + (i % 2) * 34, { wk: 3.4 - i * 0.3, a: 0, face: 1 })); let go = 0, al = 0; const f = S.every(() => { al = go === 2 ? al - 0.012 : Math.min(0.42, al + 0.006); for (const b of B) { b.a = Math.max(0, al); if (go < 2) b.x += go ? 2.2 : 0.35; } });
    come(S, W[0] + 260, W[1] + 20, 5, () => { S.hush(true); EV.fog = 1; S.later(60, () => ask(S, [...G.LN('355_sz_yokai.149'), ifp('shiro', '……沒有味道。')], [
      ['站著看', [], () => { go = 1; S.later(300, () => { go = 2; S.say(G.LN('355_sz_yokai.150'), () => { EV.fog = 0; fin(S, e, { v: 'see', gift: 2.2, q: 2, wait: 60 }); }); }); }],
      ['退開', G.LN('355_sz_yokai.151'), () => { go = 2; S.later(50, () => { EV.fog = 0; }); fin(S, e, { v: 'back', gift: 1, wait: 60 }); }]])); }); void f; }, { maps: { T01: 1, T04: 1 } });

  /* ================= 外傳 血腥魔物 ================= */
  ev('knight', 'vp', (S, e) => half(S, e, 'vp_knight', '騎士', C => { const w = t => say('knight_waiting', t), n = C.n, end = () => S.say(G.LN('355_sz_yokai.152'), () => { n.lie = 1; S.smoke(n.x, n.y, 1.4); S.off2(n, 0, null, 0.05); fin(S, e, { v: 'relieve', gift: 2, q: 2, wait: 110 }); });
    ask(S, G.LN('355_sz_yokai.153'), [
      ['我來換班', [], () => ask(S, [w('口令呢？')], [['月亮下面', G.LN('355_sz_yokai.154'), end], ['我忘了', G.LN('355_sz_yokai.155'), end]])],
      ['繼續打', [], () => C.fight()]]); }));
  ev('bat', 'vp', (S, e) => { const p = spot(200, 320), o = S.prop('a/tk/city/deco_lamp_go.webp', p[0], p[1], { wk: 1.1 }), n = pet(S, 'vp_bats', [p[0] + 30, p[1] + 2], 0.42, { act: 'walk', z: 60 }); void o; let md = 0, a = 0; const f = S.every(() => { if (md === 0) { const q = (S.t % 120) / 120; n.x = p[0] + 40 - (q < 0.4 ? q / 0.4 * 34 : 0); n.z = q < 0.4 ? 66 : q < 0.6 ? 66 - (q - 0.4) * 300 : 6 + (q - 0.6) * 150; n.face = -1; } else if (md === 1) { a += 0.09; n.x = H.x + Math.cos(a) * 40; n.y = H.y + Math.sin(a) * 10; n.z = 80; n.face = -Math.sign(Math.sin(a)) || 1; } });
    mark(S, 'a', { x: p[0], y: p[1] + 4 }, '燈', () => ask(S, G.LN('355_sz_yokai.156'), [
      ['把燈蓋起來', [], () => { S.smoke(p[0], p[1] - HK(p[1]) * 0.9, 0.6); md = 1; S.later(210, () => S.say(G.LN('355_sz_yokai.157'), () => { S.off(f); S.off2(n, 0, null, 4); fin(S, e, { v: 'cover', bond: '小蝙蝠', gift: 1.6, q: 1, wait: 110 }); })); }],
      ['走開', [], () => fin(S, e, { again: 1, wait: 60 })]])); });
  ev('gargoyle', 'vp', (S, e) => { S.hush(true); const p = spot(170, 260); let o = S.prop(OBJ('gargoyle'), p[0], p[1]), st = 0, n = 0, mv = 0; const w = t => say('石像鬼', t); S.here('石像鬼'); const f = S.every(() => {
      if (st === 0) { if (S.near(p[0], p[1], 1.7)) st = 1; return; }
      const d = Math.hypot(H.x - o.x, H.y - o.y), go = Math.hypot(H.x - (o.hx || H.x), H.y - (o.hy || H.y)) > 0.4; o.hx = H.x; o.hy = H.y;
      if (st === 1 && d > HK(H.y) * 3.2) { st = 2; const q = [o.x, o.y]; S.drop(o); o = S.prop(OBJ('gargoyle_b'), q[0], q[1], { face: H.x < q[0] ? 1 : -1 }); S.hush(true); S.say(G.LN('355_sz_yokai.158')); return; }
      if (st !== 2) return; if (go) { mv++; return; } if (mv < 26) return; mv = 0; if (n++ < 3) { const k = [2.4, 1.7, 1.0][n - 1] * HK(H.y), q = near([H.x, H.y], (o.x < H.x ? -1 : 1) * k, 4); o.x = q[0]; o.y = q[1]; o.face = H.x < o.x ? 1 : -1; G.QSTAGE.play('x2_core', 'fx_dust', { x: o.x, y: o.y, size: HK(o.y), by: 'w', tpf: 3 }); SC.shake = 2; }
      if (n >= 3) { S.off(f); S.later(30, () => ask(S, [], [['回頭說「抓到了」', G.LN('355_sz_yokai.159'), () => { H.face = o.x < H.x ? -1 : 1; G.STORY.later(10, () => S.say(G.LN('355_sz_yokai.160'), () => { const q = [o.x, o.y]; S.drop(o); S.prop(OBJ('gargoyle'), q[0], q[1]); fin(S, e, { v: 'caught', gift: 2.4, q: 1, wait: 150 }); })); }],
          ['先動手', [w('玩不起！')], () => { S.drop(o); S.fight('石像鬼', [{ t: ['vp_gargoyle'], n: 3 }], () => fin(S, e, { v: 'hit', gift: 1.8, q: 1 })); }]])); } }); });

  /* ================= 外傳 奧林匹斯 ================= */
  ev('soldier', 'ol', (S, e) => { const p = spot(190, 320), o = S.prop(OBJ('petrified_soldier'), p[0], p[1]); mark(S, 'a', o, '石頭士兵', () => { S.say([...G.LN('355_sz_yokai.161'), F().ol_medusa ? null : nar('（後面就沒有了。）')], () => { if (!F().ol_medusa) { D().v.soldier = 'seen'; return fin(S, e, { again: 1, wait: 120 }); }
      elx('stone_crack', p[0], p[1] - 20, 40); S.smoke(p[0], p[1], 1.4); S.drop(o); const h = dyed(S, OBJ('petrified_soldier'), p[0], p[1], { wk: o.wk || 0.82, dye: [['overlay', 'rgb(214,132,72)'], ['soft-light', 'rgb(255,170,110)']] }); S.say(G.LN('355_sz_yokai.162'), () => { const dr = p[0] < SC.def.w / 2 ? -1 : 1; h.hop = 60; h.face = dr; S.go(h, p[0] + dr * 460, p[1], () => S.drop(h), 3.2); fin(S, e, { v: 'free', gift: 2.2, q: 2, wait: 200 }); }); }); }); }, { when: () => !D().v.soldier || F().ol_medusa });
  ev('harpy', 'ol', (S, e) => { const p = spot(200, 320), st = S.prop(OBJ('mossy_boulder'), p[0] + 34, p[1] - 8, { wk: 1.5 }), n = pet(S, 'ol_harpy', p, 0.9, { lie: 1 }); void st; S.here('鷹身女妖');
    mark(S, 'a', n, '鷹身女妖', () => ask(S, G.LN('355_sz_yokai.163'), [
      ['把箭拔出來', [], () => { SC.shake = 2; elx('cross_cut', n.x, n.y - 16, 20); n.lie = 0; S.later(40, () => S.say(G.LN('355_sz_yokai.164'), () => { S.off2(n, 0, null, 4); fin(S, e, { bond: '鷹身女妖', gift: 1.8, q: 1, wait: 110 }); })); }],
      ['走開', [], () => fin(S, e, { again: 1, wait: 60 })]])); });
  ev('statue', 'ol', (S, e) => { const dir = H.x < SC.def.w / 2 ? 1 : -1, p = near([H.x + dir * 240, H.y], 0, -30); let o = S.prop(OBJ('god_statue'), p[0], p[1], { face: dir }); S.here('聲音');
    come(S, p[0], p[1], 2.2, () => { S.drop(o); o = S.prop(OBJ('god_statue_turn'), p[0], p[1], { face: dir }); S.hush(true); S.say(G.LN('355_sz_yokai.165'), () => { S.hush(false); const q = near(p, dir * 460, 70); S.prop(OBJ('bush'), q[0], q[1] - 6, { wk: 1.3 }); const c = chest(S, q[0], q[1]);
      S.pt('b', q[0], q[1] + 6, '草叢', () => { S.rm('b'); S.hush(true); c.open(); S.say(G.LN('355_sz_yokai.166'), () => fin(S, e, { gift: 2.6, q: 2, wait: 120 })); }, { obj: null, free: 1 }); }); }); });

  /* ================= 結緣：同一章的別張圖打起來時，出來幫一次 ================= */
  const HELP = { yamauba: ['yamauba', '山姥'], karakasa: ['karakasa', '唐傘'], kettle: ['chadanuki', '狸'], kappa: ['akakappa', '小河童', 0.6], yokyubi: ['yokyubi', '妖狐', 1, () => D().v.yokyubi + '！'], kanakuma: ['kanakuma', '金熊鬼'], raiju: ['enemy_raiju', '小雷獸', 0.6, ''], tesso: ['tesso', '鐵鼠', 1, '米！'],
    chochin: ['onichochin', '鬼提燈', 1, '亮了！'], nurikabe: ['nurikabe', '塗壁', 1, '……不行。'], kinkasa: ['kinkasa', '金唐傘'], ittan: ['ittan', '一反木綿', 1, '要不要坐？'], kogumo: ['kogumo', '小蜘蛛', 0.7, ''], umibozu: ['umibozu', '海坊主'], ningyo: ['enemy_ningyo', '人魚'], shikome: ['shikome', '醜女'],
    draugr: ['gd_draugr', '亡者戰士', 1, '再一下！'], mistwolf: ['gd_mistwolf', '霧狼', 1, ''], gaki: ['gaki', '餓鬼'], bat: ['vp_bats', '小蝙蝠', 0.6, ''], harpy: ['ol_harpy', '鷹身女妖'] };
  const bub = (s, t, life) => { if (!t) return; try { G.AMB.bubble({ get x() { return s.x; }, get y() { return s.y; }, r: 1, un: { refH: 100 }, fly: 0 }, t, life || 170); } catch (_) {} };
  let helpT = 0, helped = 0;
  function help(id) { const d = D(), h = HELP[id]; if (!h) return false; d.bond[id][1] = 1; dirty(); helped = 1; ST.help = id; X.load([h[0]]).then(() => { const k = HK(H.y), p = near([H.x, H.y], -H.face * k * 1.4, 6); elx('leaf_smoke', p[0], p[1] - 20, 40);
      const s = G.MALLY.spawn({ map: SC.id, u: h[0], x: p[0], y: p[1], lv: Math.max(lvN(), (G.RPG.d().lv || 1) - 2), hpK: 3, atkK: 0.9, leash: G.HERO_H * 9, name: h[1], hk: kOf(h[0], h[2] || 1) }); G.UI.banner(h[1] + '來幫忙了', ''); if (id === 'ningyo') { H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.3); elx('shrine_heal', H.x, H.y, 50); }
      const t = typeof h[3] === 'function' ? h[3]() : h[3]; G.STORY.later(30, () => bub(s, t === undefined ? '上次謝謝你們！' : t)); }); return true; }
  function helpStep() { if (helped || cur || G.QSTAGE.Z || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || (G.HW && G.HW.fight)) return; const d = D(), g = grp(SC.id); if (!g) return; const id = Object.keys(d.bond).find(k => d.bond[k][0] === g && !d.bond[k][1] && d.bond[k][2] !== SC.id); if (!id) return;
    const n = G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && !e.ally && !e.train && Math.hypot(e.x - H.x, e.y - H.y) < 420).length; helpT = n >= 3 && G.t - (H._hitT || 0) < 600 ? helpT + 1 : 0; if (helpT > 8) { helpT = 0; help(id); } }
  /* 紙人替你擋一下 */
  { const h0 = G.hurtHero; G.hurtHero = function (a, x) { const d = G.SAVE.data.mye; if (d && d.fx) { H._hitT = G.t; if (d.fx.doll && grp(SC.id) === 7 && !cur && !(H.inv > 0) && a > 0) { d.fx.doll = 0; dirty(); H.inv = Math.max(H.inv || 0, 60); const f = H.x < (x || 0) ? 1 : -1, q = { x: H.x + f * 26, y: H.y + 4, pet: { type: 'shikigami_doll', k: 0.7 }, qsdraw: G.QSTAGE.drawPet, name: '', deco: 1, hold: true, keep: 1, face: f, hop: 1, a: 1 }; G.ASSET.enemies(['shikigami_doll']); G.NPC.push(q); elx('cross_cut', q.x, q.y - 20, 24); let k = 0; const go = () => { q.a -= 1 / 12; if (++k < 12) G.STORY.later(6, go); else G.NPC = G.NPC.filter(o => o !== q); }; G.STORY.later(30, go); return false; } } return h0.apply(this, arguments); }; }

  /* ================= 之後：下次經過看得到的人 ================= */
  const AF = [
    { id: 'yamauba', v: 'shoe', map: 'W_R01_01', u: 'n_yuzukichi', name: '缺門牙的孩子', at: [-170, 40], bub: '婆婆煮的芋頭……', L: ['我的草鞋！……那個婆婆煮的芋頭，好好吃。', '大家都說山姥會吃人。可是她只問我吃飽沒有。'] },
    { id: 'kettle', v: 'kettle', map: 'T_ashihomura', u: 'n_t_human_townswoman', name: '茶屋老闆', at: [-190, 30], prop: [OBJ('tanuki_kettle'), 44, 0, 0.6], L: ['我這個茶壺會自己燒水。真好用。'] },
    { id: 'tesso', v: 'read', map: 'hub_city', u: 'n_fumiya', name: '文也', pid: 'fumiya', at: [-140, -10], L: ['最近書架底下住了一隻老鼠。奇怪的是，書一本都沒少，還排得比我整齊。'] },
    { id: 'kinkasa', v: 'share', map: 'T_kawagishi', u: 'n_t_human_townswoman', name: '布街的人', at: [180, 30], pet: ['kinkasa', 46, -4], L: ['茶屋門口那把傘，誰都可以借。奇怪的是，它會自己走回來。'] },
    { id: 'sentry', v: 'home', map: 'T_akebi', u: 'n_t_oni_veteran', name: '鬼族哨兵', at: [150, 40], L: ['我站了九天的事，別跟別人說。'] },
    { id: 'kogumo', v: 'heal', map: 'W_R09_05', any: ['W_R09_01', 'W_R09_05', 'W_R09_07'], u: 'n_yatsuo', name: '織娘・八絃', pid: 'yatsuo', at: [150, 20], L: () => Q.choice('c9_spider') === 'purge' ? ['……你救了一隻。我記著。'] : ['你袖口那段絲，是那孩子給你的。牠很小氣，平常不給人。'] },
    { id: 'letter', v: 'deliver', map: 'W_R09_01', u: 'n_sasane', name: '笹音', pid: 'sasane', at: [-150, 20], L: ['啊，是去染坊的那個孩子。她娘就在裡面，等三天了。'], gift: 2 },
    { id: 'deserter', v: 'shrine', map: 'hub_shrine', u: 'n_t_human_clerk', name: '逃出來的小兵', at: [-230, 60], L: ['我現在負責洗碗。……洗碗真好。'] },
    { id: 'bat', v: 'cover', map: 'E02', u: 'n_ep_hunter_f', name: '塞拉', pid: 'ep_hunter_f', at: [500, 462], abs: 1, pet: ['vp_bats', 6, 0, 0.32, 92], L: ['你的頭上有一隻蝙蝠。……很小隻。要留著嗎？'] }];
  let aft = null;
  function after(id) { aft = null; const d = D(), a = AF.find(a => (a.map === id || (a.any && a.any.includes(id))) && (a.ok ? a.ok() : d.v[a.id] === a.v) && !d.heard[a.id]); if (!a || (EV.busyX(id) && id !== 'hub_shrine' && id !== 'hub_city')) return stay(id);
    const go = (n = 0) => { if (SC.id !== id) return; if (SC.trans || G.DLG.active()) return n < 60 ? G.STORY.later(12, () => go(n + 1)) : 0; const p = a.abs ? near(a.at, 0, 0) : G.MEV.at(a.at[0], a.at[1]), here = G.NPC.find(o => o && o.name && (o.name === a.name || (a.pid === 'yatsuo' && /八絃/.test(o.name))) && o.x > -900) || ((G.HUB && G.HUB.marks) || []).find(m => m && m.label && (m.label === a.name || (a.pid === 'yatsuo' && /八絃/.test(m.label))) && m.x > -900 && !m.main), A = aft = { a, id, add: [] };
      const hear = () => { const L9 = typeof a.L === 'function' ? a.L() : a.L; G.DLG.start(L9.map(t => ({ who: a.name, pid: a.pid, text: t })), () => { d.heard[a.id] = 1; dirty(); if (a.gift) gift(a.gift, 1); A.done = 1; if (A.n) A.n.onTalk = () => G.DLG.start([{ who: a.name, pid: a.pid, text: L9[L9.length - 1] }]); }); };
      A.hear = hear; const put = n => { A.n = n; if (a.prop) { const [src, dx, dy, wk] = a.prop, k = 'zs_' + src.replace(/\W/g, '_'); G.ASSET.img(k, src).catch(() => {}); const q = { qsimg: k, x: n.x + dx, y: n.y + dy + 2, wk, base: 1, face: 1, name: '', deco: 1, hold: true, keep: 1, _qsKeep: 1 }; G.NPC.push(q); A.add.push(q); }
        if (a.pet) { G.ASSET.enemies([a.pet[0]]).catch(() => {}); const q = { x: n.x + a.pet[1], y: n.y + a.pet[2], pet: { type: a.pet[0], k: kOf(a.pet[0], a.pet[3] || 0.8) }, z: a.pet[4] || 0, qsdraw: G.QSTAGE.drawPet, name: '', deco: 1, hold: true, keep: 1, _qsKeep: 1, face: -1 }; G.NPC.push(q); A.add.push(q); } };
      if (here) { A.near = here; put(here); return; }
      G.AMB.add(a.u, p[0], p[1], { name: a.name, pid: a.pid, hold: true, pace: 1, px: p[0], py: p[1], noMerge: 1, own: 1, onTalk: hear }).then(n => { if (!n) return; if (SC.id !== id) return G.AMB.remove(n); put(n); if (a.bub) G.AMB.bubble(n, a.bub, 200); }); }; go(); }
  /* 同一張圖留下來的東西：塗壁頭上的小鳥、放過野花的兩壺酒 */
  function stay(id) { const d = D(), at = d.at, go = (k, f) => { if (at[k] && at[k][0] === id && !d.heard[k]) G.STORY.later(24, () => { if (SC.id === id && !G.QSTAGE.Z) f([at[k][1], at[k][2]], k); }); };
    go('nurikabe', (p, k) => { if (d.v.nurikabe !== 'top') return; G.ASSET.enemies(['nurikabe']); G.ANIM.load('n_a_sparrow').catch(() => {}); const K = kOf('nurikabe'), add = [{ x: p[0], y: p[1], pet: { type: 'nurikabe', k: K } }].concat([0, 1, 2].map(i => ({ x: p[0] - 20 + i * 20, y: p[1] + 1, bird: i, z: HK(p[1]) * K * 0.95 / SC.depth(p[1]), pet: { type: 'n_a_sparrow', k: 0.2 } }))); for (const o of add) { Object.assign(o, { qsdraw: G.QSTAGE.drawPet, name: '', deco: 1, hold: true, keep: 1, _qsKeep: 1, face: -1, z: o.z || 0 }); G.NPC.push(o); } aft = { id, add, birds: add.slice(1), p, k }; });
    go('jars', (p, k) => { G.QSTAGE.scene({ q: PQ, map: id, quiet: false }, S => { S.prop(OBJ('two_sake_jars'), p[0], p[1]); S.prop('a/p/objs/item_wild_chrysanthemum.webp', p[0] + 44, p[1] + 4, { wk: 0.5 }); mark(S, 'a', { x: p[0], y: p[1] }, '兩壺酒', () => S.say(G.LN('355_sz_yokai.167'), () => { d.heard[k] = 1; dirty(); S.later(60, () => S.end()); })); }); }); }
  /* 貓又報的伏兵、小兵帶的路 */
  function once(id) { const d = D(), g = grp(id); if (d.fx.scout && g === 3 && okMap(id)) { d.fx.scout = 0; dirty(); G.STORY.later(70, () => { if (SC.id !== id) return; X.load(foes()).then(() => { const L9 = foes(), out = []; for (let i = 0; i < 5; i++) { const q = near([H.x, H.y], (H.x < SC.def.w / 2 ? 1 : -1) * (300 + i * 34), (i - 2) * 26), e = G.spawnOni(q[0], q[1], 0, lvN(), L9[i % L9.length]); if (e) { e.stun = 300; out.push(e); } } if (out[0]) { bub(out[0], '……！', 120); if (out[2]) G.STORY.later(30, () => bub(out[2], '被發現了……', 120)); } }); }); return true; }
    if (d.fx.lead && g === 12 && okMap(id)) { d.fx.lead = 0; dirty(); ST.lead = id; const s0 = SC.def.spawn; if (s0) { SC.def.spawn = [1, 1]; const back = setInterval(() => { if (SC.id !== id) { G.D.scenes[id].spawn = s0; clearInterval(back); } }, 500); } return true; } return false; }

  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { helped = 0; helpT = 0; const r = en0(id); try { if (cur && cur.id !== id) cur = null; after(id); } catch (x) { ST.err = String((x && x.stack) || x); } return r; };
  let tk = 0; const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); if (G.mode !== 'play' || SC.trans) return; tk++;
    if (aft && aft.id === SC.id) { if (tk % 40 === 0) for (const o of aft.add) if (!G.NPC.includes(o)) G.NPC.push(o); if (aft.near && !aft.done) { const n = aft.near; if (Math.hypot(H.x - n.x, (H.y - n.y) * 1.5) < 70 && !G.DLG.active() && !(G.HW && G.HW.fight) && tk % 20 === 0) { aft.done = 1; aft.hear(); } }
      if (aft.birds) { const p = aft.p; if (!aft.fly && Math.hypot(H.x - p[0], H.y - p[1]) < 110) { aft.fly = 1; D().heard[aft.k] = 1; dirty(); } if (aft.fly) for (const o of aft.birds) { o.act = 'fly'; o.z += 1.6; o.x += (o.bird - 1) * 1.4 + 0.8; o.a = Math.max(0, (o.a === undefined ? 1 : o.a) - 0.006); } } }
    if (tk % 12 === 0) try { helpStep(); } catch (x) { ST.err = String(x); } };
  G.MYE = { L, BL, X: { fin, ask, near, spot, elx, nar, say, 蒼, inP, HK, foes, mark, pet, chest, dyed, kOf }, enter: id => { const R = G.KENGO && G.KENGO.ROAD; if (R && !ST.force && R.enter(id)) { cur = null; return true; } return once(id) || enter(id); },   /* 劍豪和變異的人（338）先看，再來是妖怪 */
    D, ST, AF, HELP, help, grp, okMap, force: (id, map) => { ST.force = id; if (map) G.HUB.travel(0, '', [], map); }, get cur() { return cur; } };
})();
}));
