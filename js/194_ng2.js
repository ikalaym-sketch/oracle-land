/* ============================================================
 * 檔名    : 194_ng2.js
 * Version : r3.286.0  (2026-12-01)　砂狐分頁改叫「神器喚醒」只留一句話；條件到了出雲飛來紙鶴（役小角／白丸）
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
  /* 未淨化勾玉：解封前掉的（un）＋解封後混著掉的（unN） */
  const MG = () => (G.MAGA && G.MAGA.data ? G.MAGA.data() : null);
  NG2.unN = () => { const m = MG(); return m ? (m.un || []).length + (m.unN || 0) : 0; };
  function spend(n) { const m = MG(); if (!m || NG2.unN() < n) return false; const a = Math.min(n, m.unN || 0); m.unN = (m.unN || 0) - a; n -= a; if (n > 0) m.un.splice(0, n); dirty(); return true; }
  /* 升級：這一種裡還沒升級、最強的那一件 */
  function target(k) { let best = null, bp = -1; for (const it of items()) { if (jgOf(it) !== k || it.shin) continue; const p = R.power ? R.power(it) : 0; if (p > bp) { bp = p; best = it; } } return best; }
  function upgrade(k) { const it = target(k); if (!it) return; if (!spend(COST)) { G.UI.toast('未淨化勾玉還差 ' + (COST - NG2.unN()) + ' 顆'); return; }
    it.shin = 1; it.aff = (it.aff || []).map(([a, v]) => [a, Math.round(v * 1.6 * 10) / 10]); R.recalc(); dirty();
    const all3 = NG2.shinN() >= 3 && Q.active && Q.active(QID);
    G.MENU.close(); G.STORY.later(2, () => G.DLG.start([nar('（神器發出一聲輕響，像剛睡醒的人吸了一口氣。）'), say('砂狐', '好了。現在它叫「真・' + JN[k] + '」。' + (k === 'akaorochi' ? '別拿去砍柴。' : '別弄丟了。')),
      ...(all3 ? [say('砂狐', '三件都醒了？你這是要去打什麼大東西……算了，別告訴我。我膽子小。')] : [])], () => G.UI.banner('真・' + JN[k], '神器沉睡的力量醒過來了'))); }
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
  Q.add({ id: QID, title: '雪的歸來', desc: '晴明說，有一個辦法，能讓禍津日永遠不再醒來。', need: () => false, steps: [st0, st1, st2] });

  /* ---------- 台詞 ---------- */
  const OPEN = () => [nar('（陣中央，晴明背對著入口，抬頭看著天空。）'), say('安倍晴明', '來了啊。比我算的，早了三天。'), say('蒼真', '你在等我們？'), say('安倍晴明', '等了一陣子了。……坐吧，這話不短。'),
    say('安倍晴明', '你們在立約殿做的事，我都聽說了。大家一起守，誰都沒有被忘記。'), say('安倍晴明', '很好的結局。可是，那只是讓牠睡著了而已。'), say('小雪', '……牠還會醒來？'),
    say('安倍晴明', '禍津日不會死。每隔幾百年，牠就會醒一次，把寶珠撐出新的裂痕。'), say('安倍晴明', '到時候守著玉的人老了、走了，下一代記不記得這個約，誰也說不準。'),
    say('白丸', '……那就又要有人去當器。'), say('安倍晴明', '所以我翻遍了出雲的古冊。'), say('安倍晴明', '古冊上說，要徹底解決禍津日，有一個辦法。'),
    say('安倍晴明', '先去古老的祕境，取回在那裡沉睡多年的天、地兩脈之力。'), say('安倍晴明', '再把十二顆玉和珠心帶回來。兩脈之力加上寶珠，就能把牠從門後叫出來。'),
    say('安倍晴明', '打倒牠之後，要用能釋放真正力量的三神器，加上三脈合一的力量，才能徹底消滅牠。'), say('蒼真', '三脈？你剛才只說了兩個。'),
    say('安倍晴明', '第三脈，在牠身上。到時候你就知道了。'), say('役小角', '叫出來、打倒、消滅。少一步，牠都會再回去睡。'), say('安倍晴明', '小角，妳果然也讀過那本。'),
    say('役小角', '讀過。那時候沒人做得到，就收起來了。'), say('役小角', '可是現在，十二顆玉的看守者，都是會點頭的人。'), say('小雪', '蒼真……我們去吧。'), say('蒼真', '嗯。這次換我們讓它結束。'),
    say('安倍晴明', '好。先去拿兩脈之力，再把三神器叫醒。兩樣都齊了，回來找我。'), say('安倍晴明', '祕境的入口，後山的試煉石認得。')];
  const REPORT = () => [say('安倍晴明', '天之脈、地之脈……三神器也醒了。做得好。'), say('安倍晴明', '接下來，是最難的一步。'), say('安倍晴明', '十二顆玉，一顆一顆，從看守者手上借回來。'),
    say('小雪', '可是，玉離開地脈，會招來妖怪……'), say('安倍晴明', '會。拿越多顆，各地的妖怪就越兇。這段時間，到處都不安全。'),
    say('役小角', '每拿一顆，玉附近的妖物也會醒來搶。看守者會幫你們撐，但你們得先打退它們。'), say('安倍晴明', '十一顆在各地。最後一顆命玉，和珠心一起，在後山。'),
    say('安倍晴明', '全部拿齊，帶回這裡。我和小角會先把陣布好。'), say('蒼真', '明白了。走吧。')];
  function notYet() { const c = NG2.cond();
    if (!c.trueDoma) return [say('安倍晴明', '這一次的約，還沒立好。……等你有一天，讓所有人都站在同一邊，再來。')];
    if (!c.enno) return [say('安倍晴明', '那本古冊，有個人比我更早讀過。帶她一起來。')];
    if (!c.hearts) return [say('安倍晴明', '你身邊的人，心裡還壓著事。先替他們放下，再來談這件事。')];
    return null; }
  function talk() { const x = qs();
    if (!x) { const no = notYet(); if (no) return G.DLG.start(no);
      return G.DLG.start(OPEN(), () => { Q.start(QID); G.RPG.d().track = QID; dirty(); G.UI.banner('接下任務', '雪的歸來'); }); }
    if (x.done) return G.DLG.start([say('安倍晴明', '寶珠，已經不需要任何人去補了。')]);
    if (x.s === 0) { const miss = [], a = !F().ng2_ten, b = !F().ng2_chi, n = NG2.shinN();
      if (a || b) miss.push(a && b ? '兩處祕境的地脈之力' : a ? '天之脈（形代御前的祕境）' : '地之脈（道反之大神的祕境）'); if (n < 3) miss.push('真・三神器（還差 ' + (3 - n) + ' 件，找砂狐）');
      return G.DLG.start([say('安倍晴明', '還差' + miss.join('，還有') + '。'), say('安倍晴明', '祕境的入口，後山的試煉石認得。')]); }
    if (x.s === 1) return G.DLG.start(REPORT(), () => { Q.next(QID); dirty(); G.UI.banner('雪的歸來', '從看守者手上借回十一顆玉'); });
    return G.DLG.start([say('安倍晴明', '十一顆玉，交給你們了。陣這邊，我和小角顧著。')]); }
  NG2.talk = talk;
  /* r3.286.0 紙鶴：條件都到了（役小角已入隊即可，不必在隊上），回到神社或城鎮時，出雲飛來一隻紙鶴（只來一次） */
  function crane() { const c = NG2.cond(); return c.hint && c.clear && c.trueDoma && c.hearts && !qs() && !F().ng2crane && !!(G.PARTY && G.PARTY.joined && G.PARTY.joined('enno')); }
  (function hkC() { if (!G.STORY || !G.STORY.step || !G.HEART) return setTimeout(hkC, 80); const sp0 = G.STORY.step.bind(G.STORY); let tk = 0;
    G.STORY.step = function () { sp0(); if (++tk % 45 || G.mode !== 'play' || !G.HEART.safe || !G.HEART.safe() || G.DLG.active() || SC.trans || (G.MENU && G.MENU.open) || !crane()) return;
      F().ng2crane = 1; dirty(); const en = enno();
      G.DLG.start([nar('（一隻紙鶴從西邊飛來，繞了兩圈，停在蒼真的肩上。）'),
        ...(en ? [say('役小角', '……這是晴明的紙鶴。'), say('役小角', '晴明好像發現了什麼重要的事情。要我們過去出雲大社一趟。')]
          : [say('白丸', '……晴明的紙鶴。'), say('白丸', '他好像發現了什麼重要的事情，要我們去出雲大社。……還說，帶役小角一起。')])],
        () => G.UI.banner('出雲大社', '晴明在最深處等你們')); }; })();

  /* ---------- 出雲大社最深處：晴明站在殿前（不開打） ---------- */
  const hold = () => hint() && clearRun() && !(qs() && qs().done);
  NG2.hold = hold;
  (function hkH() { const SF = G.STORYFIRST; if (!SF || !SF.HOLD) return setTimeout(hkH, 80); const h0 = SF.HOLD[MAP]; SF.HOLD[MAP] = () => !!((h0 && h0()) || hold()); })();
  /* 晴明在殿前等的時候，這張圖不刷野怪（對話時不會被打） */
  (function hkA() { if (!G.STORY || !G.STORY.autoSpawnOk) return setTimeout(hkA, 80); const a0 = G.STORY.autoSpawnOk; G.STORY.autoSpawnOk = id => (id === MAP && hold()) ? false : a0(id); })();
  /* 劇情優先的頭目地圖：這一趟也不跑副本的精英波次（71 看 d.boss 決定要不要開波次，進圖這一刻先拿掉、進完再放回） */
  (function hkW() { const WD = G.WORLD, SF = G.STORYFIRST; if (!WD || !WD.onEnter || !SF) return setTimeout(hkW, 80); const e0 = WD.onEnter.bind(WD);
    WD.onEnter = function (id) { const d = G.D.scenes[id]; if (!d || !d.dungeon || !d.boss || !SF.held(id)) return e0(id); const b = d.boss; d.boss = null; try { return e0(id); } finally { d.boss = b; } }; })();
  let stat = null;
  function put() { if (SC.id !== MAP || !hold()) return; if (stat && G.NPC.includes(stat)) return; if (G.NPC.some(n => n.name === '安倍晴明')) return;
    const d = SC.def, c = (d.nodes && d.nodes.center) || [d.w / 2, d.h / 2], p = (SC.snap && SC.snap(c[0] + 120, c[1], 'open', 160)) || [c[0] + 120, c[1]];
    stat = { anim: 'b_seimei', hk: 1.0, nat: 1, name: '安倍晴明', x: p[0], y: p[1], face: -1, _jw: 1, _ng2: 1 }; G.NPC.push(stat);
    const o = stat; Promise.resolve(G.ANIM.load('b_seimei')).then(u => { if (!u || !u.act) return; const c = Object.keys(u.act).find(n => /idle/.test(n) && /left|right|3q/.test(n)) || Object.keys(u.act).find(n => /idle|stand|wait/.test(n)) || Object.keys(u.act)[0]; o.clip = u.act[c]; o.u = u; }, () => 0); }
  (function hkE() { if (!G.STORY || !G.STORY.onEnter || !G.STORY.step) return setTimeout(hkE, 80);
    const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0(id); stat = null; if (id === MAP) G.STORY.later(40, put); return r; };
    const sp0 = G.STORY.step.bind(G.STORY); let tk = 0; G.STORY.step = function () { sp0(); tk++;
      if (SC.id === MAP && G.mode === 'play') { if (tk % 30 === 0) put(); const n = G.NPC.find(o => o.name === '安倍晴明'); const hw = Q.active && Q.active('hw5');
        if (n && !hw && hold() && Math.hypot(G.H.x - n.x, (G.H.y - n.y) * 1.6) < 110 && !(G.UI.near && G.UI.near.label === '安倍晴明')) G.UI.near = { label: '安倍晴明', kind: 'talk', run: talk }; }
      if (tk % 60 === 0 && stepIs(0) && F().ng2_ten && F().ng2_chi && NG2.shinN() >= 3 && G.mode === 'play' && !G.DLG.active()) { Q.next(QID); dirty(); G.UI.banner('雪的歸來', '兩脈之力和真・三神器都齊了。回出雲大社找晴明'); } }; })();

  /* ---------- 祕境：強化形態 ---------- */
  const NEED = { h_katashiro: ['ten', 'A_HID_KATASHIRO', '天之地脈之力', '255,230,150'], h_chigaeshi: ['chi', 'A_HID_CHIGAESHI', '地之地脈之力', '230,120,80'] };
  const PRE = { ten: () => [nar('（祕境裡，風停了。紙人一張一張立起來。）'), say('形代御前', '……又是活人。來找什麼？'), say('蒼真', '這裡的地脈之力。我們要借。'),
      say('形代御前', '借？這裡的力，是千年來被丟掉的心願堆起來的。'), say('形代御前', '想拿走，就讓我看看，你們的心願有多重。')],
    chi: () => [nar('（大地在低鳴。巨石上的注連繩一條條斷開。）'), say('道反之大神・荒魂', '生者，止步。這條路，通往不該開的門。'),
      nar('（一張紙鳥落在蒼真肩上，是晴明的式神。）'), say('晴明的式神', '它守了這條脈太久，已經分不清誰是敵人。打醒它。'), say('道反之大神・荒魂', '退下——！')] };
  const POST = { ten: () => [say('形代御前', '……好重。重到我撐不住了。'), say('形代御前', '拿去吧。那些沒人記得的心願，就讓它們做最後一件事。'), nar('（取得「天之地脈之力」。）'), say('小雪', '好溫暖……像很多人一起握著手。')],
    chi: () => [say('道反之大神・荒魂', '……原來是你們。立約的人。'), say('道反之大神・荒魂', '地底的力，本來就是給守約的人用的。拿去。'), say('道反之大神・荒魂', '門的那一頭很冷。別讓任何人，再一個人過去。'),
      nar('（取得「地之地脈之力」。）'), say('白丸', '……它說的「任何人」，是在說她。')] };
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
})();
