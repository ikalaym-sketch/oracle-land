/* ============================================================
 * 檔名    : 194_ng2.js
 * Version : r3.419.0  (2026-12-01)　主角放大後夥伴與小雪身高跟著調（小雪 0.84→0.96、雪 0.88→0.96、颯 1.04、葛葉 0.99、茨木 1.20、建御雷 1.20）
 * 舊版    : r3.312.0  (2026-12-01)　軍功裝備 4 件（采配／陣羽織／軍配／旗指物）；真三神器與軍功裝備等級隨主角成長（含詞條）
 * 舊版    : r3.309.0  (2026-12-01)　畫質高中低、真三神器突破會心上限＋等級跟主角、商店依品質定價與打造強化漲價
 * 舊版    : r3.307.4  (2026-12-01)　劇情點、任務人物改用人物編號綁定
 * 舊版    : r3.306.3  (2026-12-01)　台詞改用人物編號（第四批：對話陣列、台詞檔）
 * 舊版    : r3.306.2  (2026-12-01)　台詞改用人物編號（第三批）
 * 舊版    : r3.291.1  (2026-12-01)　晴明召喚禍津日時：陣眼上方顯示寶珠，左右顯示天脈、地脈；主角站到陣外讓鏡頭照到
 * 舊版    : r3.290.0  (2026-12-01)　接入「雪的歸來」美術：雪／道滿站像（待機、說話、祈禱）、含淚半身像、劇情插畫 4 張（點一下繼續）、全裂的封印石（回憶）、寶珠與三神器浮在陣中央
 * 舊版    : r3.288.0  (2026-12-01)　第 3 段：出雲布陣、禍津日決戰（10 倍血、半血對話＋道摩助戰＋第二形態回滿、70／30％ 叫出兩隻影子、每 20 秒精英）、三神器光柱、泛黃回憶、雪的歸來約 40 句、結局旁白、神社常駐雪與道滿（10 組對話輪替）
 * 舊版    : r3.287.0  (2026-12-01)　第 2 段：十一位看守者交玉（站在各章頭目圖、進圖不開打不刷怪、菁英 3／5／7 波）、取玉期間妖怪全菁英（血量 ×2、攻擊 ×1.5）、後山道摩與命玉珠心（7 波）
 * 舊版    : r3.286.0  (2026-12-01)　砂狐分頁改叫「神器喚醒」只留一句話；條件到了出雲飛來紙鶴（役小角／白丸）
 * 舊版    : r3.285.0  (2026-12-01)　新增。第二輪隱藏故事「雪的歸來」第 1 段：開啟、晴明的請託、兩處祕境的強化頭目、砂狐升級真・三神器
 * 內容    : ・開啟：轉生紀錄有「聽過伊邪那美的提示」（144 rb.hint）＋這一輪擊敗大禍津日神 → 出雲大社最深處晴明站在殿前（不開打）。
 *             真結局且道摩存活、役小角在隊上、8 位夥伴心事全完成 → 晴明說出古冊的辦法，接下任務；缺哪一項就說哪一句提示。
 *           ・任務「雪的歸來」：
 *             1. 取回天之脈（形代御前的祕境）、地之脈（道反之大神・荒魂的祕境），準備真・三神器 3 件。
 *             2. 回出雲大社找晴明 → 說明取玉（取玉本身在下一段）。
 *           ・祕境頭目：任務進行中從試煉石進入祕境，先播對話，再打強化形態（血量 ×2.5、攻擊 ×1.4、身上一圈光、每 9 秒三處落光）。打贏取得該脈之力。
 *           ・真・三神器：砂狐（珍品屋）多一個分頁「神器喚醒」，身上有三神器就能用，不必接任務（砂狐的話寫在分頁裡，不另跳對話）；一件交 300 顆未淨化勾玉 → 名字加「真・」、詞綴數值 ×1.6。（r3.286.0 改叫「神器喚醒」）
 *           ・紙鶴（r3.286.0）：條件都到了，回到神社或城鎮時出雲飛來紙鶴，役小角（不在隊上就白丸）說晴明找你們。
 * 存檔    : flags.ng2_ten／ng2_chi（兩脈之力）、qs.ng2（任務）、物品 it.shin（真・）、rpg.mg.unN（未淨化勾玉，只當材料）
 * 依賴    : 53_quest、144_rebirth（rb.hint）、163_heart（HEART.L）、49_party（slots）、26_boss（start）、46_boss_hidden、28_trial、
 *           129_magatama（MAGA.data）、69_items（三神器 jingi）、193_storyfirst（HOLD）、UIV2、SHOP（xtabs／xpage）
 * ============================================================ */
(function () {
  'use strict';
  const Q = G.QST, R = G.RPG, SC = G.SC; if (!Q || !R) return;
  const S = () => G.SAVE.data, F = () => G.SAVE.data.flags, dirty = () => G.SAVE.markDirty();
  const say = (who, text) => ({ who, text }), nar = text => ({ who: '', text }), act = f => ({ do: f });
  const QID = 'ng2', MAP = 'D_IZUMO_04', COST = 300;
  const NG2 = G.NG2 = {};

  /* ---------- 條件 ---------- */
  const hint = () => !!(S().rb && S().rb.hint);
  const clearRun = () => !!F().boss_W_R12_06;
  const trueDoma = () => F().ending === 'true' && !!F().domaGave;
  const hearts = () => { const H = G.HEART; return !!(H && H.L && H.L.every(h => Q.isDone(h.qid))); };
  const enno = () => { const P = G.PARTY, L = P && P.slots ? P.slots() : []; return (L || []).includes('enno'); };
  const qs = () => (S().qs || {})[QID] || null;
  const stepIs = n => { const x = qs(); return !!(x && !x.done && x.s === n); };
  NG2.cond = () => ({ hint: hint(), clear: clearRun(), trueDoma: trueDoma(), hearts: hearts(), enno: enno() });

  /* ---------- 三神器 ---------- */
  const JN = { akaorochi: '草薙劍', komakin: '八咫鏡', kinhannya: '八尺瓊勾玉' }, JK = Object.keys(JN);
  const jgOf = it => it && R.TPL[it.t] && R.TPL[it.t].jingi;
  const items = () => { const d = R.d(); if (!d) return []; return (d.bag || []).concat(Object.values(d.eq || {})).filter(jgOf); };
  NG2.own = () => items().length > 0;
  const shinSet = () => { const s = new Set(); for (const it of items()) if (it.shin) s.add(jgOf(it)); return s; };
  NG2.shinN = () => shinSet().size;
  const nm0 = R.name.bind(R); R.name = function (it) { const n = nm0(it); return it && it.shin && n.indexOf('真・') !== 0 ? '真・' + n : n; };
  /* r3.309.0：真・三神器的等級跟著主角（本級＋巔峰），每次重算能力時更新 */
  (function hkLv(n) { if (!R.recalc || !R.effLv) { if ((n || 0) < 400) setTimeout(() => hkLv((n || 0) + 1), 50); return; }
    /* r3.312.0：改由 179_eqgrow 負責（連詞條一起成長），這裡不再直接改等級 */ })();
  /* 未淨化勾玉：解封前掉的（un）＋解封後混著掉的（unN） */
  const MG = () => (G.MAGA && G.MAGA.data ? G.MAGA.data() : null);
  NG2.unN = () => { const m = MG(); return m ? (m.un || []).length + (m.unN || 0) : 0; };
  function spend(n) { const m = MG(); if (!m || NG2.unN() < n) return false; const a = Math.min(n, m.unN || 0); m.unN = (m.unN || 0) - a; n -= a; if (n > 0) m.un.splice(0, n); dirty(); return true; }
  /* 升級：這一種裡還沒升級、最強的那一件 */
  function target(k) { let best = null, bp = -1; for (const it of items()) { if (jgOf(it) !== k || it.shin) continue; const p = R.power ? R.power(it) : 0; if (p > bp) { bp = p; best = it; } } return best; }
  function upgrade(k) { const it = target(k); if (!it) return; if (!spend(COST)) { G.UI.toast('未淨化勾玉還差 ' + (COST - NG2.unN()) + ' 顆'); return; }
    it.shin = 1; it.aff = (it.aff || []).map(([a, v]) => [a, Math.round(v * 1.6 * 10) / 10]); R.recalc(); dirty();
    const all3 = NG2.shinN() >= 3 && Q.active && Q.active(QID);
    G.MENU.close(); G.STORY.later(2, () => G.DLG.start([nar('（神器發出一聲輕響，像剛睡醒的人吸了一口氣。）'), say('sagitsune', '好了。現在它叫「真・' + JN[k] + '」。' + (k === 'akaorochi' ? '別拿去砍柴。' : '別弄丟了。')),
      ...(all3 ? [say('sagitsune', '三件都醒了？你這是要去打什麼大東西……算了，別告訴我。我膽子小。')] : [])], () => G.UI.banner('真・' + JN[k], '神器沉睡的力量醒過來了'))); }
  /* 砂狐：珍品屋「神器喚醒」分頁 */
  (function hkS() { const SH = G.SHOP; if (!SH || !SH.xtabs || !SH.xpage) return setTimeout(hkS, 80);
    const xt0 = SH.xtabs; SH.xtabs = ty => { const L = xt0 ? xt0(ty).slice() : []; if (ty === 'curio' && NG2.own() && !L.includes('神器喚醒')) L.push('神器喚醒'); return L; };
    const xp0 = SH.xpage; SH.xpage = function (ty, tab, L, top, lw, h, cx, cw) { if (SH.xtabs(ty)[tab - 2] !== '神器喚醒') return xp0 ? xp0.apply(this, arguments) : undefined;
      page(L, top, lw, h, cx, cw); }; })();
  function page(x, y, lw, h, cx, cw) { const UV = G.UIV2; if (!UV || !UV.card) return; const C2 = UV.C, f = G.FS(), n = NG2.unN(), ctx = G.ctx;
    UV.rawRun(() => { UV.card(x, y, lw, h); UV.card(cx, y, cw, h);
      const cy0 = y + h * 0.42; if (G.ICO && G.ICO.drawC) G.ICO.drawC('gem_unpurified', x + lw / 2, cy0, 104 * f);
      G.txt('未淨化勾玉', x + lw / 2, cy0 + 66 * f, 14, C2.SUB, 'center', G.FONT, 700); G.txt('×' + n, x + lw / 2, cy0 + 90 * f, 20, C2.INK, 'center', G.FONT_S, 900);
      const P = 12, RH = Math.max(34, 34 * f); let yy = y + P; UV.plaque('神器喚醒', cx + P, yy); yy += 20 * f + 10;
      JK.forEach((k, i) => { const have = items().some(it => jgOf(it) === k), done = shinSet().has(k), t = target(k), ok = !!t && n >= COST;
        UV.row(i, cx + P, yy, cw - 2 * P, RH, (done && !t ? '真・' : '') + JN[k], have ? (done && !t ? '已喚醒' : '') : '沒有', have ? (done && !t ? C2.UP : C2.INK) : C2.DIM);
        if (t) { const bw = 70, bh = RH - 8; UV.button(cx + cw - P - bw - 6, yy + 4, bw, bh, '喚醒', ok ? () => upgrade(k) : null, ok ? 'main' : 'off'); }
        yy += RH + 4; });
      ctx.font = `500 ${12 * f}px ${G.FONT}`; let ly = yy + 14 * f; for (const l of G.wrap('「要喚醒哪一件神器沉睡的力量？」', cw - 2 * P - 8)) { G.txt(l, cx + P + 4, ly, 12, C2.SUB, 'left', G.FONT, 500); ly += 18 * f; } }); }

  /* ---------- 任務 ---------- */
  const st0 = { t: 'fn', map: '__ng2a', run: () => {} };
  Object.defineProperty(st0, 'text', { get: () => '取回天之脈、地之脈的力量，準備真・三神器（天之脈 ' + (F().ng2_ten ? '已取得' : '未取得') + '・地之脈 ' + (F().ng2_chi ? '已取得' : '未取得') + '・真・三神器 ' + NG2.shinN() + '／3）' });
  const st1 = { t: 'fn', map: '__ng2b', text: '回出雲大社最深處，找安倍晴明', run: () => {} };
  const st2 = { t: 'fn', map: '__ng2c', run: () => {} }; Object.defineProperty(st2, 'text', { get: () => '從看守者手上借回十一顆玉　' + ((qs() && qs().jw) || 0) + '／11' });
  const st3 = { t: 'fn', map: '__ng2d', text: '到神社後山，取回命玉和珠心', run: () => {} };
  const st4 = { t: 'fn', map: '__ng2e', text: '回出雲大社最深處，把寶珠交給晴明', run: () => {} };
  Q.add({ id: QID, title: '雪的歸來', desc: '晴明說，有一個辦法，能讓禍津日永遠不再醒來。', need: () => false, steps: [st0, st1, st2, st3, st4] });

  /* ---------- 台詞 ---------- */
  const OPEN = () => [nar('（陣中央，晴明背對著入口，抬頭看著天空。）'), say('seimei', '來了啊。比我算的，早了三天。'), say('soma', '你在等我們？'), say('seimei', '等了一陣子了。……坐吧，這話不短。'),
    say('seimei', '你們在立約殿做的事，我都聽說了。大家一起守，誰都沒有被忘記。'), say('seimei', '很好的結局。可是，那只是讓牠睡著了而已。'), say('xue', '……牠還會醒來？'),
    say('seimei', '禍津日不會死。每隔幾百年，牠就會醒一次，把寶珠撐出新的裂痕。'), say('seimei', '到時候守著玉的人老了、走了，下一代記不記得這個約，誰也說不準。'),
    say('shiro', '……那就又要有人去當器。'), say('seimei', '所以我翻遍了出雲的古冊。'), say('seimei', '古冊上說，要徹底解決禍津日，有一個辦法。'),
    say('seimei', '先去古老的祕境，取回在那裡沉睡多年的天、地兩脈之力。'), say('seimei', '再把十二顆玉和珠心帶回來。兩脈之力加上寶珠，就能把牠從門後叫出來。'),
    say('seimei', '打倒牠之後，要用能釋放真正力量的三神器，加上三脈合一的力量，才能徹底消滅牠。'), say('soma', '三脈？你剛才只說了兩個。'),
    say('seimei', '第三脈，在牠身上。到時候你就知道了。'), say('enno', '叫出來、打倒、消滅。少一步，牠都會再回去睡。'), say('seimei', '小角，妳果然也讀過那本。'),
    say('enno', '讀過。那時候沒人做得到，就收起來了。'), say('enno', '可是現在，十二顆玉的看守者，都是會點頭的人。'), say('xue', '蒼真……我們去吧。'), say('soma', '嗯。這次換我們讓它結束。'),
    say('seimei', '好。先去拿兩脈之力，再把三神器叫醒。兩樣都齊了，回來找我。'), say('seimei', '祕境的入口，後山的試煉石認得。')];
  const REPORT = () => [say('seimei', '天之脈、地之脈……三神器也醒了。做得好。'), say('seimei', '接下來，是最難的一步。'), say('seimei', '十二顆玉，一顆一顆，從看守者手上借回來。'),
    say('xue', '可是，玉離開地脈，會招來妖怪……'), say('seimei', '會。拿越多顆，各地的妖怪就越兇。這段時間，到處都不安全。'),
    say('enno', '每拿一顆，玉附近的妖物也會醒來搶。看守者會幫你們撐，但你們得先打退它們。'), say('seimei', '十一顆在各地。最後一顆命玉，和珠心一起，在後山。'),
    say('seimei', '全部拿齊，帶回這裡。我和小角會先把陣布好。'), say('soma', '明白了。走吧。')];
  function notYet() { const c = NG2.cond();
    if (!c.trueDoma) return [say('seimei', '這一次的約，還沒立好。……等你有一天，讓所有人都站在同一邊，再來。')];
    if (!c.enno) return [say('seimei', '那本古冊，有個人比我更早讀過。帶她一起來。')];
    if (!c.hearts) return [say('seimei', '你身邊的人，心裡還壓著事。先替他們放下，再來談這件事。')];
    return null; }
  function talk() { const x = qs();
    if (!x) { const no = notYet(); if (no) return G.DLG.start(no);
      return G.DLG.start(OPEN(), () => { Q.start(QID); G.RPG.d().track = QID; dirty(); G.UI.banner('接下任務', '雪的歸來'); }); }
    if (x.done) return G.DLG.start([say('seimei', '寶珠，已經不需要任何人去補了。')]);
    if (x.s === 0) { const miss = [], a = !F().ng2_ten, b = !F().ng2_chi, n = NG2.shinN();
      if (a || b) miss.push(a && b ? '兩處祕境的地脈之力' : a ? '天之脈（形代御前的祕境）' : '地之脈（道反之大神的祕境）'); if (n < 3) miss.push('真・三神器（還差 ' + (3 - n) + ' 件，找砂狐）');
      return G.DLG.start([say('seimei', '還差' + miss.join('，還有') + '。'), say('seimei', '祕境的入口，後山的試煉石認得。')]); }
    if (x.s === 1) return G.DLG.start(REPORT(), () => { Q.next(QID); dirty(); G.UI.banner('雪的歸來', '從看守者手上借回十一顆玉'); });
    if (x.s === 4 && NG2.ritual) return NG2.ritual();
    if (x.s === 3) return G.DLG.start([say('seimei', '最後一顆命玉，和珠心一起，在後山。')]);
    return G.DLG.start([say('seimei', '十一顆玉，交給你們了。陣這邊，我和小角顧著。')]); }
  NG2.talk = talk;
  /* r3.286.0 紙鶴：條件都到了（役小角已入隊即可，不必在隊上），回到神社或城鎮時，出雲飛來一隻紙鶴（只來一次） */
  function crane() { const c = NG2.cond(); return c.hint && c.clear && c.trueDoma && c.hearts && !qs() && !F().ng2crane && !!(G.PARTY && G.PARTY.joined && G.PARTY.joined('enno')); }
  (function hkC() { if (!G.STORY || !G.STORY.step || !G.HEART) return setTimeout(hkC, 80); const sp0 = G.STORY.step.bind(G.STORY); let tk = 0;
    G.STORY.step = function () { sp0(); if (++tk % 45 || G.mode !== 'play' || !G.HEART.safe || !G.HEART.safe() || G.DLG.active() || SC.trans || (G.MENU && G.MENU.open) || !crane()) return;
      F().ng2crane = 1; dirty(); const en = enno();
      G.DLG.start([nar('（一隻紙鶴從西邊飛來，繞了兩圈，停在蒼真的肩上。）'),
        ...(en ? [say('enno', '……這是晴明的紙鶴。'), say('enno', '晴明好像發現了什麼重要的事情。要我們過去出雲大社一趟。')]
          : [say('shiro', '……晴明的紙鶴。'), say('shiro', '他好像發現了什麼重要的事情，要我們去出雲大社。……還說，帶役小角一起。')])],
        () => G.UI.banner('出雲大社', '晴明在最深處等你們')); }; })();

  /* ---------- 出雲大社最深處：晴明站在殿前（不開打） ---------- */
  const hold = () => hint() && clearRun() && !(qs() && qs().done);
  NG2.hold = hold;
  (function hkH() { const SF = G.STORYFIRST; if (!SF || !SF.HOLD) return setTimeout(hkH, 80); const h0 = SF.HOLD[MAP]; SF.HOLD[MAP] = () => !!((h0 && h0()) || hold()); })();
  /* 晴明在殿前等的時候，這張圖不刷野怪（對話時不會被打） */
  (function hkA() { if (!G.STORY || !G.STORY.autoSpawnOk) return setTimeout(hkA, 80); const a0 = G.STORY.autoSpawnOk; G.STORY.autoSpawnOk = id => ((id === MAP && hold()) || (NG2.gHold && NG2.gHold(id))) ? false : a0(id); })();
  /* 劇情優先的頭目地圖：這一趟也不跑副本的精英波次（71 看 d.boss 決定要不要開波次，進圖這一刻先拿掉、進完再放回） */
  (function hkW() { const WD = G.WORLD, SF = G.STORYFIRST; if (!WD || !WD.onEnter || !SF) return setTimeout(hkW, 80); const e0 = WD.onEnter.bind(WD);
    WD.onEnter = function (id) { const d = G.D.scenes[id]; if (!d || !d.dungeon || !d.boss || !SF.held(id)) return e0(id); const b = d.boss; d.boss = null; try { return e0(id); } finally { d.boss = b; } }; })();
  let stat = null;
  function put() { if (SC.id !== MAP || !hold()) return; if (stat && G.NPC.includes(stat)) return; if (G.NPC.some(n => n.name === '安倍晴明')) return;
    const d = SC.def, c = (d.nodes && d.nodes.center) || [d.w / 2, d.h / 2], p = (SC.snap && SC.snap(c[0] + 120, c[1], 'open', 160)) || [c[0] + 120, c[1]];
    stat = { anim: 'b_seimei', hk: 1.0, nat: 1, name: '安倍晴明', pid: 'seimei', x: p[0], y: p[1], face: -1, _jw: 1, _ng2: 1 }; G.NPC.push(stat);
    const o = stat; Promise.resolve(G.ANIM.load('b_seimei')).then(u => { if (!u || !u.act) return; const c = Object.keys(u.act).find(n => /idle/.test(n) && /left|right|3q/.test(n)) || Object.keys(u.act).find(n => /idle|stand|wait/.test(n)) || Object.keys(u.act)[0]; o.clip = u.act[c]; o.u = u; }, () => 0); }
  (function hkE() { if (!G.STORY || !G.STORY.onEnter || !G.STORY.step) return setTimeout(hkE, 80);
    const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0(id); stat = null; if (id === MAP) G.STORY.later(40, put); return r; };
    const sp0 = G.STORY.step.bind(G.STORY); let tk = 0; G.STORY.step = function () { sp0(); tk++;
      if (SC.id === MAP && G.mode === 'play') { if (tk % 30 === 0) put(); const n = G.NPC.find(o => o.name === '安倍晴明'); const hw = Q.active && Q.active('hw5');
        if (n && !hw && hold() && Math.hypot(G.H.x - n.x, (G.H.y - n.y) * 1.6) < 110 && !(G.UI.near && G.UI.near.label === '安倍晴明')) G.UI.near = { label: '安倍晴明', kind: 'talk', run: talk }; }
      if (tk % 60 === 0 && stepIs(0) && F().ng2_ten && F().ng2_chi && NG2.shinN() >= 3 && G.mode === 'play' && !G.DLG.active()) { Q.next(QID); dirty(); G.UI.banner('雪的歸來', '兩脈之力和真・三神器都齊了。回出雲大社找晴明'); } }; })();

  /* ---------- 祕境：強化形態 ---------- */
  const NEED = { h_katashiro: ['ten', 'A_HID_KATASHIRO', '天之地脈之力', '255,230,150'], h_chigaeshi: ['chi', 'A_HID_CHIGAESHI', '地之地脈之力', '230,120,80'] };
  const PRE = { ten: () => [nar('（祕境裡，風停了。紙人一張一張立起來。）'), say('形代御前', '……又是活人。來找什麼？'), say('soma', '這裡的地脈之力。我們要借。'),
      say('形代御前', '借？這裡的力，是千年來被丟掉的心願堆起來的。'), say('形代御前', '想拿走，就讓我看看，你們的心願有多重。')],
    chi: () => [nar('（大地在低鳴。巨石上的注連繩一條條斷開。）'), say('道反之大神・荒魂', '生者，止步。這條路，通往不該開的門。'),
      nar('（一張紙鳥落在蒼真肩上，是晴明的式神。）'), say('晴明的式神', '它守了這條脈太久，已經分不清誰是敵人。打醒它。'), say('道反之大神・荒魂', '退下——！')] };
  const POST = { ten: () => [say('形代御前', '……好重。重到我撐不住了。'), say('形代御前', '拿去吧。那些沒人記得的心願，就讓它們做最後一件事。'), nar('（取得「天之地脈之力」。）'), say('xue', '好溫暖……像很多人一起握著手。')],
    chi: () => [say('道反之大神・荒魂', '……原來是你們。立約的人。'), say('道反之大神・荒魂', '地底的力，本來就是給守約的人用的。拿去。'), say('道反之大神・荒魂', '門的那一頭很冷。別讓任何人，再一個人過去。'),
      nar('（取得「地之地脈之力」。）'), say('shiro', '……它說的「任何人」，是在說她。')] };
  const want = id => { const n = NEED[id]; return n && stepIs(0) && !F()['ng2_' + n[0]] && SC.id === n[1]; };
  (function hkB() { const B = G.BOSS; if (!B || !B.start || !B.DEF || !B.DEF.h_katashiro) return setTimeout(hkB, 100); const s0 = B.start, A = B.api;
    B.start = function (id, o) { if (!want(id)) return s0.apply(this, arguments); o = o || {}; const n = NEED[id], k = n[0];
      if (!o._ng2) { const map = SC.id, args = [id, Object.assign({}, o, { _ng2: 1 })]; G.DLG.start(PRE[k](), () => { if (SC.id === map) B.start.apply(B, args); }); return null; }
      const w0 = o.onWin, enc = s0.call(this, id, Object.assign({}, o, { sub: '祕境・強化形態', onWin: () => { try { w0 && w0(); } catch (x) { console.warn(x); } gain(k, n[2]); } }));
      if (enc) { enc.ng2 = n; enc.name = (id === 'h_chigaeshi' ? '荒魂' : B.DEF[id].name) + '・祕境'; for (const u of enc.units) { u.hp = u.hpMax = Math.round(u.hpMax * 2.5); u.atk = Math.round(u.atk * 1.4); } G.UI.banner(enc.name, '祕境・強化形態'); }
      return enc; };
    for (const id in NEED) { const D = B.DEF[id], dr0 = D.director, du0 = D.drawUnder;
      D.director = function (enc) { dr0 && dr0.call(this, enc); if (!enc.ng2) return; const e = enc.units[0], v = enc.v; if (!e || e.st === 'dead') return;
        v.ngT = (v.ngT || A.S(6)) - 1; v.ngQ = v.ngQ || [];
        if (v.ngT <= 0) { v.ngT = A.S(9); const H = G.BTGT || G.H, r = A.HH() * 1.0; for (let i = 0; i < 3; i++) { const a = i * 2.094 + Math.random(), x = H.x + (i ? Math.cos(a) * A.HH() * 1.4 : 0), y = H.y + (i ? Math.sin(a) * A.HH() * 0.6 : 0);
            A.circle(x, y, r, A.S(1.1), enc.ng2[3]); v.ngQ.push({ x, y, r, t: A.S(1.1) }); } }
        v.ngQ = v.ngQ.filter(q => { if (--q.t > 0) return true; if (A.inCircle(q.x, q.y, q.r)) A.hit(e, 1.1); return false; }); };
      D.drawUnder = function (enc) { if (enc.ng2) { const e = enc.units[0], ctx = G.ctx; if (e && e.st !== 'dead') { const t = G.t * 0.06, a = 0.55 + 0.15 * Math.sin(t), R0 = A.HH() * 1.8;
          ctx.save(); ctx.translate(e.x, e.y); ctx.scale(1, 0.35); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R0); g.addColorStop(0, `rgba(${enc.ng2[3]},${a})`); g.addColorStop(1, `rgba(${enc.ng2[3]},0)`);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R0, 0, 6.283); ctx.fill(); ctx.restore();
          ctx.save(); ctx.fillStyle = `rgba(${enc.ng2[3]},.75)`; for (let i = 0; i < 6; i++) { const ph = (G.t * 0.7 + i * 37) % 90, px = e.x + Math.cos(i * 1.7) * A.HH() * 0.7; ctx.globalAlpha = 1 - ph / 90; ctx.beginPath(); ctx.arc(px, e.y - ph * 1.4, 2.5, 0, 6.283); ctx.fill(); } ctx.restore(); } }
        return du0 && du0.call(this, enc); }; } })();
  function gain(k, name) { F()['ng2_' + k] = 1; dirty(); G.STORY.later(60, () => G.DLG.start(POST[k](), () => G.UI.banner('取得　' + name, '雪的歸來'))); }
  /* ================= r3.287.0　第 2 段：借回十一顆玉、後山的命玉與珠心 =================
   * ・看守者站在各章頭目圖（頭目圖集待機站像；八絃用路人圖），進圖不開打（193 HOLD），走近對話 → 菁英波次（第 1～4 顆 3 波、5～8 顆 5 波、9～11 顆 7 波）→ 交玉。
   * ・任務第 3、4 步期間：所有生成的妖怪都是菁英，血量 ×2、攻擊 ×1.5（照原本難度算完之後；不加數量）。
   * ・後山：道摩坐在封印石前等，對話 → 7 波 → 取出命玉和珠心 → 回出雲。 */
  const PN = { shion: '汐音', kuzuha: '葛葉', hayate: '颯', ibaraki: '茨木童子', yorimitsu: '源賴光', takemikazuchi: '建御雷', enno: '役小角' };
  const GD = [
    [1, '風玉', '鎌鼬長兄', null, ['要借？可以。風會想回家的，記得還。'], '弟弟們，風口站好！', '……拿去。風，等你們。'],
    [2, '水玉', '河童大將', null, ['河底空一天，魚就慌一天。快去快回！'], '河裡的東西被吵醒了！小心腳下！', '拿著。別弄丟了，那可是我們的河。'],
    [3, '狐火玉', '九尾', null, ['妾身信你。……第二次了。'], '狐火，點起來。', '去吧。燈，妾身會先替你們亮著。'],
    [4, '雷玉', '雷獸', null, ['（雷獸低吼一聲，用鼻子把玉推了過來。）'], '（雷獸仰頭長嚎，雲裡劈下一道雷。）', '（雷獸用額頭輕輕頂了一下蒼真的手。）'],
    [5, '火玉', '溫羅', '鬼王', ['共灶的火今晚得靠柴撐了。別讓我們等太久。'], '鬼族的，抄傢伙！', '火給你了。回來的時候，飯也給你留著。'],
    [6, '約玉', '須佐之男', null, ['八岐會醒一下。我顧著。'], '哼，正好活動筋骨。', '約，你們拿去綁緊一點。'],
    [7, '言玉', '長壁姬', null, ['這顆玉會說話。它說，它想看那東西消失。'], '紙人們，擋在前面。', '去吧。妾身會記得今天。'],
    [8, '鬼玉', '酒吞童子', null, ['拿去。……不過得先打一架。'], '哈！來得好！', '拿去。打完回來喝。'],
    [9, '絲玉', '八絃', null, ['我把它織進一條帶子裡了，比較好帶。'], '孩子們，把網張開！', '帶子別解開。它會一直連著我們。'],
    [10, '潮玉', '綿津見', null, ['潮會亂三天。我替那位巫女守過一次，這次換你們。'], '海底的東西來了。站穩。', '……這次，別再讓任何人沉下去。'],
    [11, '魂玉', '伊邪那美', null, ['……我等這一天，比三百年還久。'], '黃泉的東西，聞到玉的味道了。', '去吧。替我看看，門真正關上的樣子。']];
  const PC = [['shion', '還剩 N 顆。……海邊的風，好像也安靜了一點。'], ['kuzuha', '每拿一顆，背上的東西就重一點。不是玉，是大家的心意吧。'], ['hayate', '下一個！快快快！'],
    ['ibaraki', '鬼族的那顆，我會盯著還回去。'], ['yorimitsu', '精英越來越多了。別大意。'], ['takemikazuchi', '雷玉在叫。它也想回家。'], ['enno', '再撐一下。陣那邊，晴明已經在等了。']];
  const mapOf = c => G.HUB && G.HUB.bossOf ? G.HUB.bossOf(c) : null;
  const took = () => F().ng2_jw || (F().ng2_jw = {});
  const nTook = () => Object.keys(took()).length;
  const fieldOn = () => stepIs(2) || stepIs(3);
  NG2.gHold = id => (stepIs(2) && GD.some(g => mapOf(g[0]) === id && !took()[g[0]])) || (stepIs(3) && id === 'hub_mountain');   /* 看守者在等的時候，這張圖不刷野怪 */
  NG2.GD = GD; NG2.mapOf = mapOf;
  /* 進圖不開打：看守者所在的頭目圖（還沒借到玉時） */
  (function hkH2() { const SF = G.STORYFIRST; if (!SF || !SF.HOLD || !G.HUB || !G.HUB.bossOf) return setTimeout(hkH2, 80);
    for (const g of GD) { const m = mapOf(g[0]); if (!m) continue; const h0 = SF.HOLD[m]; SF.HOLD[m] = () => !!((h0 && h0()) || (stepIs(2) && !took()[g[0]])); }
    const h1 = SF.HOLD.hub_mountain; SF.HOLD.hub_mountain = () => !!((h1 && h1()) || stepIs(3)); })();
  /* 取玉期間：野外妖怪全是精英，血量 ×2、攻擊 ×1.5 */
  (function hkO() { if (!G.spawnOni) return setTimeout(hkO, 80); const so0 = G.spawnOni; let told = 0;
    G.spawnOni = function () { const e = so0.apply(this, arguments); try { if (e && fieldOn() && !e.bb && !e.boss && !e.ally && !e._ng2) { e._ng2 = 1; e.hp = e.hpMax = Math.round(e.hpMax * 2); e.atk = Math.round(e.atk * 1.5); if (!e.elite) { e.elite = '精英'; e.ratio = (e.ratio || 1) * 1.08; } } } catch (x) {} return e; };
    const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0(id); if (fieldOn() && !told && !(G.D.scenes[id] || {}).safe) { told = 1; G.STORY.later(60, () => G.UI.toast('玉離開了地脈……這一帶的妖怪變兇了')); } return r; }; })();
  /* 站像：頭目圖集待機（看守者）、路人圖（八絃） */
  const placed = {};
  function stand(name, look, x, y) { if (G.NPC.some(o => o.name === name && o.x > -999)) return; const ST = G.STAGE, f = ST && ST.find && ST.find(look || name); if (!f) { console.warn('ng2 stand: no sprite', name); return; }
    const p = (SC.snap && SC.snap(x, y, 'walk', 160)) || [x, y];
    if (f.k === 'amb' && G.AMB) { G.AMB.add(f.u, p[0], p[1], { name, hold: true, pace: 1, px: p[0], py: p[1] }).then(n => { if (n) { n.face = G.H.x < n.x ? -1 : 1; n._ng2 = 1; } }); return; }
    const key = f.key && f.key(); if (!key) return; const o = { anim: key, hk: f.hk || 1.1, nat: f.nat || 1, name, x: p[0], y: p[1], face: G.H.x < p[0] ? -1 : 1, _ng2: 1 }; G.NPC.push(o);
    Promise.resolve(G.ANIM.load(key)).then(u => { if (!u || !u.act) return; const ks = Object.keys(u.act), c = (f.cn && u.act[f.cn] && f.cn) || ks.filter(k => /idle/.test(k) && !/arm|fx|shadow|tail|_to_|sustain|aura/.test(k)).sort((a, b) => a.length - b.length)[0] || ks[0]; o.clip = u.act[c]; o.u = u; }, () => 0); }
  NG2.stand = stand;
  const gAt = () => { const d = SC.def, n = d.nodes || {}; return n.center || n.engagement_floor || d.start || [d.w / 2, d.h / 2]; };
  const gHere = () => stepIs(2) ? GD.find(g => mapOf(g[0]) === SC.id) : null;
  function putG() { const g = gHere(); if (!g) return; const c = gAt(); stand(g[2], g[3], c[0] + 120, c[1]); }
  const busy = () => G.DLG.active() || (G.HW && G.HW.fight) || SC.trans || (G.MENU && G.MENU.open);
  const sayP = (pid, t) => say(PN[pid], t.replace('N', String(11 - nTook())));
  function pc() { const L = G.PARTY && G.PARTY.slots ? G.PARTY.slots() : [], i = nTook(); if (i >= 11) return [say('shiro', '……雪那時候，要是也有這麼多人就好了。')];
    const cand = PC.filter(([id]) => (L || []).includes(id)); if (!cand.length) return []; const [id, t] = cand[i % cand.length]; return [sayP(id, t)]; }
  function wavesN() { const k = nTook() + 1; return k <= 4 ? 3 : k <= 8 ? 5 : 7; }
  function foes() { const m = (G.WORLD && G.WORLD.meta && G.WORLD.meta[SC.id]) || {}, L = (m.foes || SC.def.foes || []).filter(t => !G.ENEMY_IDX || G.ENEMY_IDX[t]); return L.length ? L : ['akaoni']; }
  function fight(title, n, from, onWin) { const F0 = foes(), W = []; for (let i = 0; i < n; i++) W.push({ t: F0, n: 4 + Math.min(2, Math.floor(i / 2)), elite: '精英', eliteT: F0[i % F0.length], eliteK: 2 });
    G.HW.startFight({ map: SC.id, title, sub: '擊退 ' + n + ' 波精英', from, waves: W, onWin }); }
  function talkG(g) { if (busy()) return; const [ch, jn, who] = g; if (took()[ch]) return G.DLG.start([say(who, g[6])]);
    G.DLG.start([...g[4].map(t => /^（/.test(t) ? nar(t) : say(who, t)), /^（/.test(g[5]) ? nar(g[5]) : say(who, g[5]), nar('（' + jn + '離開地脈的那一刻，四周的妖氣一下子濃了起來。）')], () => {
      const c = gAt(), H = G.H, from = [[c[0] - 260, c[1] + 30], [c[0] + 380, c[1] - 20], [H.x - 300, H.y + 40], [H.x + 300, H.y - 30]].map(p => (SC.snap && SC.snap(p[0], p[1], 'walk', 200)) || p);
      fight('借回' + jn, wavesN(), from, () => { took()[ch] = 1; const x = qs(); if (x) x.jw = nTook(); dirty();
        G.DLG.start([/^（/.test(g[6]) ? nar(g[6]) : say(who, g[6]), nar('（取得「' + jn + '」。）'), ...pc()], () => { G.UI.banner('取得　' + jn, '十一顆玉　' + nTook() + '／11');
          if (nTook() >= 11) G.STORY.later(30, () => G.DLG.start([say('xue', '十一顆……都在這裡了。'), say('shiro', '最後一顆，在後山。'), say('soma', '走吧。')], () => { if (stepIs(2)) { Q.next(QID); dirty(); G.UI.banner('雪的歸來', '到神社後山，取回命玉和珠心'); } })); }); }); }); }
  /* 後山：道摩、命玉與珠心 */
  const MT = () => { const n = (SC.def.nodes || {}); return n.center || [1000, 420]; };
  function putD() { if (SC.id !== 'hub_mountain' || !stepIs(3)) return; const c = MT(); stand('道摩', null, c[0] - 90, c[1] + 40); }
  function talkD() { if (busy()) return;
    G.DLG.start([nar('（後山的祭壇前，道摩坐在石階上，命玉放在他身旁。）'), say('doma', '我就知道，你們會來拿它。'), say('doma', '這顆玉讓我活了三百年。……也該讓它做點像樣的事了。'),
      say('xue', '你……要跟我們一起去嗎？'), say('doma', '我欠這座山一個交代。也欠她。'), say('shiro', '道滿。'), say('doma', '……很久沒人這樣叫我了。'), say('shiro', '拿珠心的時候，門會開一道縫。你撐得住嗎？'),
      say('doma', '撐不住，也得撐。'), nar('（蒼真把手放在封印石上。石頭裡，珠心的光慢慢浮了上來。）'), nar('（天色一下子暗了。山的那一頭，傳來門板被推動的聲音。）')], () => {
      const c = MT(), from = [[c[0] - 420, c[1] + 300], [c[0] + 200, c[1] + 420], [c[0] - 200, c[1] + 120]].map(p => (SC.snap && SC.snap(p[0], p[1], 'walk', 220)) || p);
      const keep = SC.def.foes; SC.def.foes = ['yomigun', 'shikome', 'skel']; fight('守住封印石', 7, from, () => { SC.def.foes = keep; F().ng2_core = 1; dirty();
        G.DLG.start([nar('（命玉和珠心，同時落進小雪手裡。）'), say('xue', '好燙……'), say('doma', '門開了一道縫。牠醒了。'), say('doma', '快回出雲。我隨後就到。'), say('soma', '你呢？'),
          say('doma', '我在這裡多撐一下。……放心，這次我會趕上的。')], () => { if (stepIs(3)) { Q.next(QID); dirty(); G.UI.banner('雪的歸來', '回出雲大社最深處，把寶珠交給晴明'); } }); });
      SC.def.foes = keep; }); }
  NG2.talkG = talkG; NG2.talkD = talkD;
  (function hkE2() { if (!G.STORY || !G.STORY.onEnter || !G.STORY.step || !G.HW) return setTimeout(hkE2, 80);
    const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0(id); G.STORY.later(40, () => { if (SC.id === id) { putG(); putD(); } }); G.STORY.later(120, () => { if (SC.id === id) { putG(); putD(); } }); return r; };
    const sp0 = G.STORY.step.bind(G.STORY); let tk = 0; G.STORY.step = function () { sp0(); ++tk; if (G.mode !== 'play') return; if (tk % 60 === 0) { putG(); putD(); }
      const near = (nm, f) => { const n = G.NPC.find(o => o.name === nm && o.x > -999); if (n && Math.hypot(G.H.x - n.x, (G.H.y - n.y) * 1.6) < 120 && !(G.UI.near && G.UI.near.label === nm)) G.UI.near = { label: nm, kind: 'talk', run: f }; };
      const g = gHere(); if (g && !(G.HW && G.HW.fight)) near(g[2], () => talkG(g));
      if (SC.id === 'hub_mountain' && stepIs(3) && !(G.HW && G.HW.fight)) near('道摩', talkD); }; })();
  /* ================= r3.288.0　第 3 段：出雲布陣、禍津日決戰、三神器、回憶、雪的歸來、快樂結局 =================
   * ・決戰：大禍津日神（38）血量 ×10；第一段鎖在一半 → 半血對話、道摩以友軍加入 → 回滿血進第二段；第二段 70％／30％ 各叫出一次形代御前、荒魂的影子（血量 ×0.5）；
   *   全程每 20 秒冒一隻精英（同時最多 2 隻）。道摩血量見底時說一句、回滿（不會死）。
   * ・戰後：6 句 → 合珠 → 三神器光柱 → 泛黃回憶（後山，只有雪；主角、夥伴、路人都不畫）→ 回到出雲，光柱裡的雪 → 約 30 句 → 結局旁白 → 回神社。
   * ・雪（三百年前）的圖還沒到：先用小雪的圖代替；道滿用道摩的圖。 */
  const sayL = L => [].concat(...L.map(([w, t, pid, fn]) => { const x = w ? Object.assign(say(w, t), pid ? { pid } : {}) : nar(t); return fn ? [x, { do: fn }] : [x]; }));
  let mem = 0, pill = 0;
  NG2.memOn = () => mem;
  (function hkV() { if (!G.drawHero || !G.drawNpc || !G.PARTY || !G.PARTY.draw || !G.drawWorld) return setTimeout(hkV, 80);
    const dh0 = G.drawHero; G.drawHero = function () { if (mem) return; return dh0.apply(this, arguments); };
    const dn0 = G.drawNpc; G.drawNpc = function (n) { if (mem && !(n && n._mem)) return; if (n && n._cl) { const k = G.DLG.active() && G.DLG.who === n.name && n._cl.talk ? 'talk' : (n._pose || 'idle'); n.clip = n._cl[k] || n._cl.idle; } return dn0.apply(this, arguments); };
    const pd0 = G.PARTY.draw; G.PARTY.draw = function () { if (mem) return; return pd0.apply(this, arguments); };
    const dw0 = G.drawWorld; G.drawWorld = function () { const r = dw0.apply(this, arguments), c = G.ctx;   /* 畫在世界之後、介面與對話框之前（對話中也看得到） */
      if (pill > 0) { pill--; const a = Math.min(1, pill / 40) * 0.85, x = G.LW / 2, g = c.createLinearGradient(x - 90, 0, x + 90, 0); g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(0.5, `rgba(255,246,220,${a})`); g.addColorStop(1, 'rgba(255,240,200,0)');
        c.save(); c.fillStyle = g; c.fillRect(x - 90, 0, 180, G.LH); c.fillStyle = `rgba(255,236,190,${a * 0.25})`; c.fillRect(0, 0, G.LW, G.LH); c.restore(); }
      if (mem) { c.save(); c.globalCompositeOperation = 'color'; c.fillStyle = 'rgba(150,110,60,.85)'; c.fillRect(0, 0, G.LW, G.LH); c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(235,205,160,.55)'; c.fillRect(0, 0, G.LW, G.LH); c.restore(); }
      return r; }; })();
  /* r3.290.0：劇情插畫（a/end/ng2_0N.webp）：全畫面淡入、慢慢推近、下方一句旁白；點一下或 6 秒後繼續（播放時遊戲暫停） */
  let cg = null, orbit = 0, rit = 0;
  const CGK = k => 'cg_' + k; ['ng2_01', 'ng2_02', 'ng2_03', 'ng2_04'].forEach(k => { NG2['_pre_' + k] = () => { if (!G.IMG[CGK(k)]) G.ASSET.img(CGK(k), 'a/end/' + k + '.webp?v=' + G.VER).catch(() => 0); }; });
  function showCG(k, cap, cb) { NG2['_pre_' + k](); cg = { k, cap, cb, t: 0 }; }
  NG2.showCG = showCG;
  NG2.cgOn = () => !!cg; NG2._mem2 = () => memory2(); NG2._orbit = v => { orbit = v; }; NG2._yuki = (x, y, e) => yuki(x, y, e); NG2._doman = (x, y, e) => doman(x, y, e); NG2.cgEnd = () => cgEnd();
  const cgEnd = () => { const c = cg; cg = null; if (c && c.cb) G.STORY.later(10, c.cb); };
  (function hkCG() { if (!G.step || !G.render || !G.UI) return setTimeout(hkCG, 50); const st0 = G.step; G.step = function () { if (!cg || G.mode !== 'play') return st0.apply(this, arguments); G.UI.step(); if (++cg.t > 420) cgEnd(); };
    const rd0 = G.render; G.render = function () { const r = rd0.apply(this, arguments); if (!cg) return r; const c = G.ctx, im = G.IMG[CGK(cg.k)], a = Math.min(1, cg.t / 40, Math.max(0, (420 - cg.t) / 40));
      c.save(); c.fillStyle = `rgba(0,0,0,${Math.min(1, cg.t / 20)})`; c.fillRect(0, 0, G.LW, G.LH);
      if (im && im.width) { const s = Math.max(G.LW / im.width, G.LH / im.height) * (1 + cg.t / 420 * 0.04), w = im.width * s, h = im.height * s; c.globalAlpha = a; c.drawImage(im, (G.LW - w) / 2, (G.LH - h) / 2, w, h); }
      if (cg.cap) { c.globalAlpha = Math.max(0, Math.min(1, (cg.t - 30) / 30, (420 - cg.t) / 40)); const g = c.createLinearGradient(0, G.LH * 0.62, 0, G.LH); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.78)'); c.fillStyle = g; c.fillRect(0, G.LH * 0.62, G.LW, G.LH * 0.38);
        c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = 12; ctxWrap(cg.cap).forEach((l, i, L) => G.txt(l, G.LW / 2, G.LH - 40 - G.SAFE.b - (L.length - 1 - i) * 24 * G.FS(), 15, '#f3e7c8', 'center', G.FONT_S, 700)); }
      c.globalAlpha = 1; c.shadowBlur = 0; G.txt('點一下：繼續', G.LW - 14 - G.SAFE.r, G.LH - 14 - G.SAFE.b, 10, 'rgba(243,231,200,.45)', 'right', G.FONT, 600); c.restore(); return r; };
    const tap = () => { if (cg && cg.t > 40) cgEnd(); }; window.addEventListener('pointerdown', tap, true); window.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') tap(); }); })();
  const ctxWrap = t => { G.ctx.font = `700 ${15 * G.FS()}px ${G.FONT_S}`; return G.wrap(t, G.LW - 80); };
  /* r3.290.0：寶珠與三神器浮在陣中央（合珠之後到光柱）；寶珠上下浮、三神器繞著轉 */
  const OIM = {}; const oimg = k => OIM[k] || (OIM[k] = Object.assign(new Image(), { src: 'a/p/objs/' + k + '.webp?v=' + G.VER }));
  (function hkOr() { if (!G.drawLoot) return setTimeout(hkOr, 50); const dl0 = G.drawLoot; G.drawLoot = function () { dl0.apply(this, arguments); if (!orbit || SC.id !== MAP) return; const c = G.ctx, d = SC.def, ct = (d.nodes && d.nodes.center) || [d.w / 2, d.h / 2], s = SC.depth(ct[1]), HHs = G.HERO_H * s, t = G.t;
      const cx = ct[0] + 40, gy = ct[1] - 10, cy = gy - HHs * 1.25 + Math.sin(t * 0.05) * HHs * 0.05; const img = (k, x, y, sc, a) => { const im = oimg(k); if (!im.complete || !im.naturalWidth) return; const w = im.naturalWidth * sc, h = im.naturalHeight * sc; c.globalAlpha = a; c.drawImage(im, x - w / 2, y - h / 2, w, h); c.globalAlpha = 1; };
      c.save(); const g = c.createRadialGradient(cx, cy, 0, cx, cy, HHs * 0.9); g.addColorStop(0, 'rgba(255,240,190,.55)'); g.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = g; c.fillRect(cx - HHs, cy - HHs, HHs * 2, HHs * 2);
      const L = ['obj_jingi_float_kusanagi', 'obj_jingi_float_yata', 'obj_jingi_float_yasakani'].map((k, i) => { const a = t * 0.025 + i * 2.094; return [k, Math.sin(a), Math.cos(a)]; }).sort((p, q) => p[2] - q[2]);
      for (const [k, sx, z] of L) if (z < 0) img(k, cx + sx * HHs * 1.1, cy + z * HHs * 0.18, HHs / 256 * 0.9, 0.75);
      img('obj_hoju_whole', cx, cy, HHs / 256, 1);
      for (const [k, sx, z] of L) if (z >= 0) img(k, cx + sx * HHs * 1.1, cy + z * HHs * 0.18, HHs / 256, 1); c.restore(); }; })();
  /* 換圖後再做事 */
  function goMap(id, at, cb) { G.DLG.list = null; SC.trans = { t: 0, to: id, at: at || null }; let n = 0;   /* 換圖時 STORY.later 會被清掉，改用計時器等到了再做 */
    const iv = setInterval(() => { if ((SC.id === id && !SC.trans && G.mode === 'play') || ++n > 300) { clearInterval(iv); G.STORY.later(40, cb); } }, 100); }
  /* 雪（暫用小雪的圖） */
  /* r3.290.0：雪、道滿的站像改用新圖（n_yuki／n_doman：待機、走路、說話、祈禱）；說話時自動換說話動作 */
  function unitStand(name, key, hk, x, y, extra) { G.NPC = G.NPC.filter(o => o.name !== name); const p = (SC.snap && SC.snap(x, y, 'walk', 160)) || [x, y];
    const o = Object.assign({ anim: key, hk, nat: 1, name, x: p[0], y: p[1], face: -1, _ng2: 1, _cl: null }, extra || {}); G.NPC.push(o);
    Promise.resolve(G.ANIM.load(key)).then(u => { if (!u || !u.act) return; o.u = u; o._cl = u.act; o.clip = u.act[o._pose || 'idle'] || u.act.idle; }, e => console.warn('ng2 unit', key, e)); return o; }
  function yuki(x, y, extra) { return unitStand('雪', 'n_yuki', 0.96, x, y, extra); }
  const doman = (x, y, extra) => unitStand('道滿', 'n_doman', 0.95, x, y, extra);
  /* ---------- 布陣、召喚 ---------- */
  const RIT = () => sayL([['', '（出雲大社的地上，畫著一個比神社還大的法陣。晴明站在陣眼，役小角在陣外結印。）'], ['seimei', '都拿回來了？'], ['xue', '十二顆玉，和珠心。'],
    ['seimei', '把它們放進陣裡。天之脈、地之脈，放在兩邊。'], ['seimei', '小角。'], ['enno', '知道。'], ['', '（役小角雙手合印。十二顆玉一顆顆浮起，繞著珠心轉。）'],
    ['seimei', '天之脈、地之脈，加上寶珠……開門！'], ['enno', '給我——開！'], ['', '（陣的正中央裂開一道黑縫，從裡面伸出一隻巨大的手。）'], ['seimei', '來了。這就是牠的本體。'],
    ['禍津日', '……是誰。是誰把我叫醒的。'], ['soma', '是我們。這次，你不用再回去睡了。']]);
  const sei = () => G.NPC.find(o => o.name === '安倍晴明' && o.x > -999);   /* 本圖的晴明（隱藏線的像或原本的 NPC 都算） */
  NG2.ritual = function () { if (busy()) return; rit = 1; const sm = sei(); if (sm) { G.H.x = sm.x - G.HERO_H * SC.depth(sm.y) * 2.3; G.H.y = sm.y + 20; G.H.face = 1; }   /* 主角站到陣外，鏡頭照到法陣、天地兩脈和寶珠 */ G.DLG.start(RIT(), () => { boss(); G.STORY.later(90, () => { rit = 0; }); }); };
  /* r3.291.1：布陣召喚時，天之脈、地之脈的力量浮在陣的兩側，寶珠（十二顆玉＋珠心）浮在中央；召出禍津日後散去 */
  (function hkRit() { if (!G.drawLoot) return setTimeout(hkRit, 50); const dl0 = G.drawLoot; G.drawLoot = function () { dl0.apply(this, arguments); if (!rit || SC.id !== MAP) return;
      const c = G.ctx, d = SC.def, sm = sei(), ct = sm ? [sm.x - 40, sm.y + 10] : ((d.nodes && d.nodes.center) || [d.w / 2, d.h / 2]), s = SC.depth(ct[1]), HHs = G.HERO_H * s, t = G.t, cx = ct[0] + 40, cy = ct[1] - 10 - HHs * 0.7;
      const img = (k, x, y, sc, a) => { const im = oimg(k); if (!im.complete || !im.naturalWidth) return; const w = im.naturalWidth * sc, h = im.naturalHeight * sc; c.globalAlpha = a; c.drawImage(im, x - w / 2, y - h / 2, w, h); c.globalAlpha = 1; };
      const glow = (x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},.55)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
      c.save(); c.translate(cx, ct[1] - 10); c.scale(1, 0.35); c.strokeStyle = `rgba(255,220,150,${0.35 + 0.2 * Math.sin(t * 0.08)})`; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, HHs * 2.2, 0, 6.283); c.stroke(); c.beginPath(); c.arc(0, 0, HHs * 1.6, 0, 6.283); c.stroke(); c.restore();   /* 地上的陣 */
      c.save(); const b1 = Math.sin(t * 0.06) * HHs * 0.06, b2 = Math.sin(t * 0.06 + 2) * HHs * 0.06;
      glow(cx - HHs * 1.4, cy + b1, HHs * 0.6, '190,225,255'); img('item_leyline_ten', cx - HHs * 1.4, cy + b1, HHs * 0.55 / 128, 1);
      glow(cx + HHs * 1.4, cy + b2, HHs * 0.6, '255,150,90'); img('item_leyline_chi', cx + HHs * 1.4, cy + b2, HHs * 0.55 / 128, 1);
      glow(cx, cy - HHs * 0.55, HHs * 0.8, '255,235,170'); img('obj_hoju_whole', cx, cy - HHs * 0.55 + Math.sin(t * 0.05) * HHs * 0.04, HHs / 256, 1); c.restore(); }; })();
  let FT = null;
  function boss() { const B = G.BOSS, want = SC.id; G.UI.toast('強大的氣息逼近了……');
    Promise.all([B.load('omagatsuhi'), B.load('doma'), B.load('h_katashiro'), B.load('h_chigaeshi'), G.ASSET.enemies(['kagemusha'].concat(foes()))]).then(() => { if (SC.id !== want) return;
      const d = SC.def, c = (d.nodes && d.nodes.center) || [d.w / 2, d.h / 2], lv = Math.max(d.lv || 1, G.RPG.effLv ? G.RPG.effLv() : (G.RPG.d().lv || 1)) + 5;
      const enc = B.start('omagatsuhi', { x: c[0] + 180, y: c[1], lv, sub: '寶珠召來的本體', onWin: after }); if (!enc) return; enc.ng2f = { ph: 1, t: 0, sum: 0, kids: [] }; enc.name = '禍津日';
      for (const u of enc.units) { u.hp = u.hpMax = u.hpMax * 10; u.name = '禍津日'; } enc.v.H2 = enc.units[0].hpMax * 0.55 / 1.55;
      G.UI.banner('禍津日', '寶珠召來的本體'); FT = enc; G.STORY.later(30, () => G.DLG.start(sayL([['禍津日', '區區人類……還有一群拿著碎玉的妖怪……'], ['禍津日', '三百年前，我只差一步。這一次，我要全部吞掉。']]))); }, e => { console.warn('ng2 boss', e); G.UI.toast('載入失敗，請再和晴明說一次話'); }); }
  (function hkF() { const B = G.BOSS; if (!B || !B.DEF || !B.DEF.omagatsuhi) return setTimeout(hkF, 100); const D = B.DEF.omagatsuhi, fl0 = D.floor;
    D.floor = function (e) { const f = fl0 ? fl0.call(this, e) : null; const q = e.enc && e.enc.ng2f; if (q && q.ph === 1) return Math.max(f || 0, e.hpMax * 0.5); return f; }; })();
  function half(enc) { const e = enc.units[0], q = enc.ng2f; q.ph = 1.5;
    G.DLG.start(sayL([['禍津日', '這次我絕對不會再被封印的……'], ['', '（一道黑影從陣外衝進來，擋在蒼真前面。）'], ['doma', '我遠遠就感到不祥的氣息……沒想到你這麼快就復活了……'], ['doma', '不能讓雪的犧牲白費。'],
      ['禍津日', '嘿，道摩……你們的犧牲，都只會成為我的力量，不要做夢了。'], ['', '（禍津日的身體裂開，新的形體從裡面站起來。）'], ['xue', '牠身上那些光……是人的名字？'], ['seimei', '牠吞的就是人脈之力。被忘記的東西，全都進了牠的肚子。']]), () => {
      e.hp = e.hpMax; q.ph = 2; enc.v.H2 = e.hpMax * 0.55 / 1.55; G.UI.banner('禍津日・第二形態', '血量回滿了');
      const a = G.BOSS.allyStart('doma', { x: G.H.x - 80, y: G.H.y, hpk: 4, name: '道摩', pid: 'doma' }); if (a) { q.ally = a; for (const u of a.units) u.name = '道摩'; } }); }
  function summon(enc, line) { const B = G.BOSS, main = B.enc, q = enc.ng2f; G.DLG.start([say('禍津日', line), nar('（陣的兩側裂開，形代御前與荒魂的影子被拖了出來。）')], () => {
      const d = SC.def, c = (d.nodes && d.nodes.center) || [d.w / 2, d.h / 2]; [['h_katashiro', -260], ['h_chigaeshi', 260]].forEach(([id, dx]) => { const e2 = B.start(id, { x: c[0] + dx, y: c[1] + 40, lv: main.units[0].lv - 3, sub: '影' }); B.enc = main;
        if (e2) { e2.name = (id === 'h_chigaeshi' ? '荒魂' : '形代御前') + '之影'; for (const u of e2.units) { u.hp = u.hpMax = Math.round(u.hpMax * 0.5); u.alpha = 0.85; } q.kids.push(e2); } });
      G.UI.banner('影子出現了', '先打散形代御前和荒魂的影子'); }); }
  /* 每格：半血、70／30％、精英、道摩不倒、影子的行動 */
  (function hkT() { if (!G.STORY || !G.STORY.step || !G.BOSS) return setTimeout(hkT, 80); const sp0 = G.STORY.step.bind(G.STORY);
    G.STORY.step = function () { sp0(); const enc = FT, B = G.BOSS; if (!enc || G.mode !== 'play') return; if (enc.done || B.enc !== enc) { if (enc.done) cleanup(enc); return; } const e = enc.units[0], q = enc.ng2f; if (!e || G.DLG.active()) return; q.t++;
      if (q.ph === 1 && e.hp <= e.hpMax * 0.5 + 1) return half(enc);
      if (q.ph === 2) { const r = e.hp / e.hpMax; if (q.sum === 0 && r < 0.7) { q.sum = 1; return summon(enc, '我不能輸……力量啊……'); } if (q.sum === 1 && r < 0.3) { q.sum = 2; return summon(enc, '毀滅……一切都毀滅吧……'); } }
      for (const k of q.kids) { if (k.units.some(u => u.st !== 'dead' && u.hp > 0)) { try { if (k.D.director) k.D.director(k); } catch (x) {} } }
      if (q.ally) for (const u of q.ally.units) if (u.hp < u.hpMax * 0.05) { u.hp = u.hpMax; G.UI.toast(Math.random() < 0.5 ? '道摩：……還沒完。' : '道摩：這點傷，比三百年輕多了。'); }
      if (q.t % 1200 === 0) { const live = G.E.filter(x => x._ng2f && x.st !== 'dead' && x.hp > 0).length; if (live < 2) { const L = foes(), t = L[(q.t / 1200) % L.length | 0], c = (SC.def.nodes && SC.def.nodes.center) || [G.H.x, G.H.y];
          const x2 = G.spawnOni(c[0] + (Math.random() - 0.5) * 500, c[1] + (Math.random() - 0.5) * 120, 20, e.lv - 4, t); if (x2) { x2._ng2f = 1; x2.hp = x2.hpMax = Math.round(x2.hpMax * 3); x2.atk = Math.round(x2.atk * 1.3); x2.elite = '精英'; x2.ratio *= 1.12; } } } }; })();
  function cleanup(enc) { const q = enc.ng2f; if (!q || q.clean) return; q.clean = 1; FT = null; for (const k of q.kids) for (const u of k.units) if (u.st !== 'dead') { u.st = 'dead'; u.t = 0; u.hp = 0; }
    for (const x of G.E) if (x._ng2f && x.st !== 'dead') { x.st = 'dead'; x.t = 0; x.hp = 0; } if (q.ally) { try { G.BOSS.allyEnd(q.ally); } catch (x) {} } }
  /* ---------- 戰後 ---------- */
  function after() { const enc = FT; if (enc) cleanup(enc); ['ng2_01', 'ng2_02', 'ng2_03', 'ng2_04'].forEach(k => NG2['_pre_' + k]());
    G.STORY.later(60, () => G.DLG.start(sayL([['', '（禍津日倒下的地方，浮出一團溫暖的光。）'], ['doma', '終於結束了……可是雪回不來了……'], ['soma', '牠還會再復活嗎……'], ['xue', '之前的器……犧牲真的沒有意義嗎？'],
      ['enno', '這是牠吞了幾百年的人之脈……被忘記的那些名字、那些心意，全在裡面。'], ['enno', '天之脈、地之脈、人之脈……三個地脈之力就結合成一體……'], ['seimei', '小雪，快拿出寶珠。'],
      ['', '（役小角施法。十二顆玉一顆顆嵌回珠心，裂痕一條條消失。）'], ['', '（一顆完整的寶珠，浮在陣的正中央。）', null, () => { orbit = 1; }], ['seimei', '現在用結合三神器跟雄厚的地脈之力，徹底消滅牠……'],
      ['', '（真・草薙劍、真・八咫鏡、真・八尺瓊勾玉從三個角浮起，繞著寶珠轉。）'], ['', '（天之脈的光從上落下，地之脈的光從下湧起，人之脈的光從四方聚來。）']]), () => showCG('ng2_01', '三神器繞著寶珠轉，地上的法陣亮了起來。', () => { pill = 240; SC.shake = 12;
      G.STORY.later(150, () => G.DLG.start([nar('（一道金白色的光柱，從出雲大社直直衝上夜空。）')], memory)); }))); }
  function memory() { orbit = 0; showCG('ng2_02', '三百年前，神社的後山。', memory2); }
  function memory2() { F().ng2_mem = 1; dirty(); mem = 1; goMap('hub_mountain', null, () => { const ST = [1180, 430], y = yuki(ST[0] - 150, ST[1] + 20, { _mem: 1, face: 1, _pose: 'pray' }); G.H.x = ST[0] - 60; G.H.y = ST[1] + 45; G.NPC.push({ objd: 'img:obj_seal_stone_shattered', x: ST[0], y: ST[1], t: 0, _mem: 1, _ng2: 1, name: '' });   /* 後山石台中央（182 的封印石位置）；原本的石頭在回憶裡不畫 */   /* 主角不畫，但鏡頭跟著主角：站到雪旁邊 */
      G.STORY.later(40, () => G.DLG.start(sayL([['', '（三百年前。神社後山。）'], ['', '（封印石從上到下裂成兩半，裂縫裡透出冷冷的藍光。上一代的雪站在石前。）'], ['yuki', '封印已經破裂了……沒有其他辦法了嗎？'], ['yuki', '道滿……白丸……對不起……'],
        ['', '（她雙手合十。衣袖被風吹起。）']]), () => { pill = 200; G.STORY.later(90, () => G.DLG.start(sayL([['', '（突然，一道光柱從天而降，籠罩住封印石和雪。）'], ['yuki', '這是什麼……封印石被修復了……'], ['yuki', '感覺牠的氣息……逐漸不見了！']]), back)); })); }); }
  function back() { mem = 0; G.NPC = G.NPC.filter(o => !o._mem); goMap(MAP, null, () => { const d = SC.def, c = (d.nodes && d.nodes.center) || [d.w / 2, d.h / 2]; pill = 160; const y = yuki(c[0] + 40, c[1] - 10, { face: -1 }); G.H.x = y.x - 150; G.H.y = y.y + 20; G.H.face = 1;
      stand('道摩', null, c[0] - 70, c[1] + 20); G.STORY.later(80, () => G.DLG.start(sayL([['', '（光柱慢慢變細，裡面有一個人影落了下來。）'], ['yuki', '這裡是哪裡……？'], ['doma', '雪！！！']]), reunion)); }); }
  function reunion() { showCG('ng2_03', '光柱裡，她慢慢落了下來。', reunion2); }
  function reunion2() { const dm = G.NPC.find(o => o.name === '道摩'); if (dm) { doman(dm.x, dm.y, { face: 1 }); G.NPC = G.NPC.filter(o => o !== dm); }   /* 叫出「道滿」的那一刻，換成恢復後的樣子 */
    G.DLG.start(sayL([['', '（道摩喊出聲的同時，白丸已經衝了出去。）'], ['shiro', '雪！！'], ['yuki', '……白丸？你怎麼……長這麼大了？', 'yuki_tears'], ['shiro', '笨蛋！三百年了！三百年啊！'], ['yuki', '三百年……？'],
      ['', '（她看了看四周。陌生的神社、陌生的人。）'], ['yuki', '我……不在後山了。'], ['seimei', '妳在寶珠裡，待了三百年。'], ['seimei', '禍津日已經被徹底消滅了。寶珠不再需要器，所以，它放妳出來了。'],
      ['', '（道摩站在原地，一步都動不了。）'], ['yuki', '……道滿？', 'yuki_tears'], ['doman', '…………', 'doman_tears'], ['yuki', '你的頭髮……怎麼長這麼長了？'], ['doman', '……我……', 'doman_tears'], ['doman', '我那天……沒趕上……', 'doman_tears'], ['yuki', '我知道。我在珠子裡，什麼都聽得見。'],
      ['yuki', '三百年……你一直記得我？', 'yuki_tears'], ['doman', '……每天。', 'doman_tears'], ['', '（道滿跪了下來。他沒有哭出聲，肩膀一直在抖。）'], ['yuki', '傻瓜。'], ['', '（雪轉頭，看見了小雪。）'], ['yuki', '妳……穿著神社的衣服。'], ['yuki', '下一個器……是妳？'],
      ['xue', '我沒有變成器。'], ['xue', '大家一起分擔了。十二顆玉，十二個地方，每一個都有人守著。'], ['yuki', '……大家？'], ['soma', '河童、狐族、鬼族、天狗……還有很多人。'], ['yuki', '原來……還有這種辦法。'],
      ['xue', '可是，在妳之前的那些器……她們呢？'], ['enno', '之前的器，早就成了地脈的一部分。'], ['enno', '今天這道光，就是她們。'], ['', '（光柱散開，化成很多細細的光點，落向各地。）'], ['xue', '……謝謝妳們。'],
      ['', '（雪看了一眼蒼真腰上的刀。）'], ['yuki', '那把刀……我認得。'], ['soma', '家裡傳下來的。家訓只有一句：「去神社，守住下一個人。」'], ['yuki', '……他做到了。透過你。'], ['seimei', '寶珠，已經不需要任何人去補了。'],
      ['yuki', '那……我們回神社吧。'], ['yuki', '我想看看，現在的神社是什麼樣子。']]), () => G.STORY.later(30, ending)); }
  function ending() { showCG('ng2_04', '那年春天，後山的神社。', ending2); }
  function ending2() { pill = 120; G.DLG.start(sayL([['', '（那年春天，後山的神社多了兩個人。）'], ['', '（一個總是被孩子們圍著的陰陽師，和一個常坐在拜殿台階上的巫女。）'], ['', '（神社的舊冊，有人翻到三百年前的那一頁。）'],
      ['', '（那片空白旁邊，終於有人用很深的墨，寫上了一個字：「雪」。）']]), () => { F().ng2_done = 1; if (S().rb) S().rb.ng2 = 1; if (stepIs(4)) Q.next(QID); dirty(); G.NPC = G.NPC.filter(o => !o._ng2);
      G.UI.banner('雪的歸來', '完成'); goMap('hub_shrine', null, () => { shrine(); }); }); }
  /* ---------- 快樂結局後的神社：雪、道滿常駐，說話輪替 ---------- */
  const TALK = [
    [['doman', '我在陰陽寮的時候，是成績最差的那一個。'], ['doman', '符畫得歪，咒唸得慢。老師說我心太軟，當不了陰陽師。'], ['doman', '我那時候不服氣。現在想想……他說得沒錯。'], ['doman', '心太軟，所以三百年都放不下。']],
    [['yuki', '那天晚上，你在哪裡？'], ['doman', '在山下。神社的人把我支開了，說是去取藥。'], ['yuki', '我知道。是我讓他們支開你的。'], ['doman', '……為什麼？'], ['yuki', '因為你會擋在前面。那樣，就換你回不來了。']],
    [['xue', '當器的時候……妳怕嗎？'], ['yuki', '怕。每天都怕。'], ['yuki', '可是我更怕的是，我走了以後，下一個人也要這樣怕。'], ['xue', '……我也是這樣想的。'], ['yuki', '所以妳找到了別的路。妳比我勇敢。']],
    [['doman', '酒吞那傢伙，以前常說我是笨蛋。'], ['doman', '人類要燒鬼族的山，我用自己的名字替他們擔保。'], ['doman', '後來我的名字被人忘了，那份擔保……他倒是一直記著。'], ['doman', '前幾天他送了一罈酒來。上面寫著：「利息」。']],
    [['yuki', '白丸剛撿回來的時候，只有這麼一點大。'], ['shiro', '別說了。'], ['yuki', '他怕打雷，每次都鑽進道滿的袖子裡。'], ['doman', '袖子被他咬破了三件。'], ['shiro', '……我說別說了！']],
    [['xue', '妳留給下一個器的那封信，我讀過了。'], ['yuki', '……那封信，很丟臉吧。字都是抖的。'], ['xue', '我讀的時候哭了。'], ['xue', '可是也是那封信，讓我決定不要一個人承擔。'], ['yuki', '那就好。它總算有點用了。']],
    [['doman', '三百年，我只學會一件事：等人很難。'], ['doman', '比等人更難的，是等的時候，慢慢忘記自己為什麼要等。'], ['doman', '有幾十年，我連她的名字都想不起來。'], ['doman', '……現在，我每天早上都會叫一次。確認我還記得。']],
    [['doman', '這個……還給妳。'], ['', '（他拿出一支發黃的白花簪。）'], ['yuki', '這是……我那天弄丟的。'], ['doman', '在封印石旁邊撿到的。我帶了三百年。'], ['yuki', '花都黃了。'], ['doman', '……我再買一支新的。'], ['yuki', '不要。我要這支。']],
    [['yuki', '妳的名字，也有一個「雪」字。'], ['xue', '神社的人說，是照著舊冊取的。可是舊冊上明明沒有名字……'], ['yuki', '也許有人記得，只是不敢寫。'], ['xue', '那以後，我們怎麼分？'], ['yuki', '妳是小雪。我呢……就當大雪吧。'], ['xue', '……一點都不好聽。']],
    [['soma', '以後，你們打算做什麼？'], ['doman', '我想替村裡的人看病。陰陽術打不贏妖怪，治點小傷還行。'], ['yuki', '我想去兩岸城的祭典。小雪說，那裡的糖很好吃。'], ['doman', '……我陪妳去。'], ['yuki', '這次可別遲到了。']]];
  function shrine() { if (SC.id !== 'hub_shrine' || !F().ng2_done) return; const n = SC.def.nodes || {}, h = n.hall_stand || n.center || [838, 372];
    if (!G.NPC.some(o => o.name === '雪' && o.x > -999)) yuki(h[0] - 150, h[1] + 70, { face: 1 }); if (!G.NPC.some(o => o.name === '道滿' && o.x > -999)) doman(h[0] - 230, h[1] + 90, { face: 1 }); }
  function chat() { if (busy()) return; const i = (F().ng2_talk || 0) % TALK.length; F().ng2_talk = i + 1; dirty(); G.DLG.start(sayL(TALK[i])); }
  NG2.chat = chat;
  (function hkS2() { if (!G.STORY || !G.STORY.onEnter || !G.STORY.step) return setTimeout(hkS2, 80);
    const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0(id); if (id === 'hub_shrine') { G.STORY.later(50, shrine); G.STORY.later(150, shrine); } return r; };
    const sp0 = G.STORY.step.bind(G.STORY); let tk = 0; G.STORY.step = function () { sp0(); if (++tk % 90 === 0) shrine(); if (SC.id !== 'hub_shrine' || !F().ng2_done || G.mode !== 'play') return;
      for (const nm of ['yuki', '道滿']) { const o = G.NPC.find(q => q.name === nm && q.x > -999); if (o && Math.hypot(G.H.x - o.x, (G.H.y - o.y) * 1.6) < 110 && !(G.UI.near && /^(雪|道滿)$/.test(G.UI.near.label))) { G.UI.near = { label: nm, kind: 'talk', run: chat }; break; } } }; })();
})();
