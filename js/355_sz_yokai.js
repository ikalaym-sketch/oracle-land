/* ==========================================================================
 * 檔案    : js/355_sz_yokai.js
 * 版本    : r3.780.0  (2026-12-16)　新增：神州的山海經妖怪——對話戰 9 隻（11.6）、妖怪互動 6 種（11.12）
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
 * ========================================================================== */
'use strict';
(function boot() {
  if (!G.SZM || !G.SZM.SCN || !G.AMB || !G.AMB.bubble || !G.RPG || !G.STORY || !G.NPCLIFE || !G.EV || !G.damageOni) return setTimeout(boot, 100);
  const SC = G.SC, H = G.H, R = G.RPG, AM = G.AMB, EV = G.EV, F = () => G.SAVE.data.flags;
  const Y = () => { const s = G.SAVE.data; return s.szy || (s.szy = { cnt: {}, talk: {}, heal: {}, helped: {}, feed: {}, gold: {}, rumor: {}, omen: null }); };
  const inSZ = () => !!(SC.id && G.SZM.SCN[SC.id]), town = () => !!(G.SZM.SCN[SC.id] || {}).town;
  const HK = y => G.HERO_H * SC.depth(y), rnd = a => a[Math.floor(Math.random() * a.length)];
  const alive = e => e && e.st !== 'dead' && e.hp > 0;
  const elx = (n, x, y, life) => { try { G.YSK.ELFX.go({ x, y, face: 1 }, n, x, y, { g: 1 }, life || 30); } catch (_) {} };
  const say = (who, text) => ({ who, text }), nar = t => say('', t), 蒼 = t => say('蒼真', t);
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
    sz_paoxiao: e => [say('狍鴞', '（停下來，用力聞）……你們身上，有吃的。'), say('狍鴞', '我好餓。什麼都吃。石頭也吃，樹也吃。……可是還是好餓。'),
      { choice: [hasI('sz_ration') ? { label: '給牠一份乾糧', then: [{ do: () => { takeI('sz_ration'); F().sz_disc = Date.now() + 20 * 60000; leave(e, 'regrowth'); bond(e.type, '神州的店 20 分鐘內打八折（附近村民送的謝禮）'); } }, say('狍鴞', '（三口吃完，打了一個嗝，就地睡著）……呼……')] }
        : { label: '（身上沒有乾糧）', then: [say('狍鴞', '……沒有？那我就吃你們。'), { do: () => fight(e) }] }, { label: '打倒牠', then: [{ do: () => fight(e) }] }] }],
    sz_kaiming: e => [say('開明獸', '（九個頭一起轉過來）站住。崑崙的門，不是誰都能過。'), say('開明獸', '猜一個謎。猜對，我讓一條小路給你們。'), say('開明獸', '「有頭無頸，有眼無眉；無腳能走，有翅難飛。」是什麼？'),
      { choice: [{ label: '魚', then: [{ do: () => { F().szy_kaiming = 1; leave(e, 'holy_glint'); bond(e.type, '崑崙山道多了一條捷徑'); } }, say('開明獸', '（九個頭一起點頭）……對。小路在山道的雲後面。去吧。')] },
        { label: '蛇', then: [say('開明獸', '錯了。'), { do: () => fight(e) }] }, { label: '鳥', then: [say('開明獸', '錯了。'), { do: () => fight(e) }] }] }],
    sz_luwu: e => [say('陸吾', '（尾巴拍地）這裡是帝的園子。你們為什麼闖進來？'),
      { choice: [{ label: '為了一個叫黎鳶的女孩', then: [say('陸吾', '……黎鳶。'), say('陸吾', '（低下頭）我記得那個名字。她小時候在這裡追過蝴蝶。'), { do: () => { const g = R.d(); H.hp = H.hpMax; if (R.gainExp) R.gainExp(Math.round((g.lv || 1) * 400)); leave(e, 'holy_glint'); bond(e.type, '崑崙的仙果：生命補滿、經驗增加'); } }, say('陸吾', '拿去。園子裡的果子。……替我問她好。')] },
        { label: '來找寶物', then: [say('陸吾', '那就留下來當肥料。'), { do: () => fight(e) }] }, { label: '迷路了', then: [say('陸吾', '迷路的人，不會一路打到這裡。'), { do: () => fight(e) }] }] }],
    sz_kui: e => Y().szy_drum ? kuiDrum(e) : [say('夔', '（一隻腳站著，聲音像打雷）……人間，有什麼聲音？'), say('夔', '我住的地方，只有風跟雷。我想聽人做出來的聲音。'),
      { choice: [{ label: '「下次帶鼓來給你聽。」', then: [{ do: () => { F().szy_kui = 1; Y().talk.sz_kui = 'promise'; leave(e, 'thunder_call'); G.SAVE.markDirty(); G.UI.toast('去任何一個據點，找人借一面鼓'); } }, say('夔', '（低低地響了一聲）……我等。')] },
        { label: '打倒牠', then: [{ do: () => fight(e) }] }] }],
    sz_feilian: e => [say('飛廉', '（翅膀一展，整片草地倒向一邊）不准踩我的風！'), say('飛廉', '你們要是能閃過我三次，又不還手——我就承認你們。'),
      { choice: [{ label: '接受', then: [{ do: () => { Y().talk.sz_feilian = 'trial'; trial(e); } }, say('飛廉', '來！')] }, { label: '打倒牠', then: [{ do: () => fight(e) }] }] }],
    sz_jiaoren: e => [nar('（鮫人停下來，抱著頭哭。眼淚掉到地上，變成一顆一顆的珍珠。）'), say('鮫人', '……不要再打了。我只是想回湖裡。'),
      { choice: [{ label: '不撿珍珠，讓牠走', then: [{ do: () => { F().szy_jiao = 1; leave(e, 'landing_splash'); bond(e.type, '鮫人村的人會記得你們'); } }, say('鮫人', '（愣了一下）……你們，不要珍珠？'), say('鮫人', '……謝謝。')] },
        { label: '把珍珠撿起來', then: [{ do: () => { try { G.ITEMS.add('sz_pearl', 1); } catch (_) {} Y().talk[base(e.type)] = 'fight'; G.SAVE.markDirty(); fight(e, 1); } }, say('鮫人', '（尖叫）還給我！')] }] }],
    sz_shen: e => [say('蜃', '（四周的景色晃了一下）你們看到的綠洲，是真的，還是假的？'),
      { choice: [{ label: '「有影子的那一個是真的。」', then: [say('蜃', '……聰明。假的東西，沒有影子。'), { do: () => { leave(e, 'reveal'); bond(e.type, F().sz_portal ? '牠送了你們一點東西' : '傳點提示：荒漠正中間的石圈'); if (!F().sz_portal) G.UI.toast('蜃說：真綠洲的路，在荒漠正中間的石圈'); else gift(2); } }] },
        { label: '「全部都是假的。」', then: [say('蜃', '那你們也是假的。'), { do: () => fight(e) }] }] }],
    sz_zhuyan: e => [say('朱厭', '（白頭紅腳的猿，坐在石頭上）……你們知道嗎？我一出現，天下就要打仗。'), say('朱厭', '我不想的。可是我在哪裡，哪裡就有刀。'),
      { choice: [{ label: '「那你走吧，走遠一點。」', then: [{ do: () => { F().szy_zhuyan = 1; leave(e, 'leaf_smoke'); bond(e.type, '拒馬關攻關會少一波敵人'); } }, say('朱厭', '（看了你們很久）……好。我去沒有人的地方。')] },
        { label: '打倒牠', then: [{ do: () => fight(e) }] }] }],
    sz_tianwu: e => [say('天吳', '（八個頭，一起盯著你們）你們是來奪水的嗎？'), say('天吳', '證明給我看。'),
      { choice: [hasI('sz_pearl') ? { label: '交出鮫人的珍珠', then: [{ do: () => { takeI('sz_pearl'); leave(e, 'water_jet'); bond(e.type, '天吳留下一片水伯之鱗'); gift(3, 3); } }, say('天吳', '……鮫人的眼淚。奪水的人，不會把這個交出來。'), say('天吳', '走吧。')] }
        : { label: '（身上沒有鮫人珠）', then: [say('天吳', '那就是來奪水的。'), { do: () => fight(e) }] }, { label: '打倒牠', then: [{ do: () => fight(e) }] }] }] };
  function kuiDrum(e) { return [nar('（夔聽見鼓聲，一隻腳跳了起來。）'), say('夔', '咚……咚……'), say('夔', '（跟著鼓聲，自己也響了一聲。很響，很高興）'),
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
      : { label: '（身上沒有藥）', then: [nar('（你們沒有藥可以給牠。）'), { do: () => { e._inj = k; } }] }, { label: '不管牠', then: [{ do: () => { Y().heal[k] = -1; G.SAVE.markDirty(); bub(e, '……', 80); later(60, () => leave(e, 'leaf_smoke')); } }] }] }]); }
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
        if (m >= 3) { e._szNeu = 1; e._fol = 1; FOL = e; e.stun = 0; G.UI.toast(nameOf(k) + '跟上來了（換地圖就會離開）'); } else later(90, () => leave(e, 'leaf_smoke')); } }] }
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
        if (FEED[t] && !e._gold && !e.ev && !e.elite && (Y().feed[t] || 0) < 3 && pity('feed_' + t, 0.08, 15)) { e._szNeu = 1; e._hungry = 1; e.stun = 0; bub(e, FEED[t][1][0], 160); st('hungry'); continue; }
        if (PAIR[t] && inParty(PAIR[t][0]) && pity('pair_' + t, 0.1, 10)) { bub(e, PAIR[t][1], 120); const id = PAIR[t][0], tx = PAIR[t][2]; later(70, () => { try { G.BANTER.say(id, tx, true); } catch (_) {} }); st('pair'); } }
    } catch (x) { ST.err = String(x); } };
  /* 開明獸的捷徑：從崑崙山下進山道時，可以直接走雲後面的小路到崑崙深處 */
  const en1 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en1(id); try { if (id === 'SZ18' && F().szy_kaiming) later(40, () => { if (SC.id !== 'SZ18' || G.DLG.active()) return;
        G.DLG.start([nar('（雲的後面，有一條很窄的小路。開明獸讓出來的。）'), { choice: [{ label: '走小路到崑崙深處', then: [{ do: () => { SC.trans = { t: 0, to: 'SZ19' }; } }] }, { label: '照原路走', then: [] }] }]); }); } catch (_) {} };
  G.SZYK = { ST, Y, TALK, omenStart, injStart, goldSpawn, bondHelp: () => bondHelp(EV.cur || { lv: 100 }), trial: () => TR };   /* 測試用 */
})();
