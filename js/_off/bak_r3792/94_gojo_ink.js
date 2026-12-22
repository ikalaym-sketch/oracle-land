/* ==========================================================================
 * 神諭之地 重製版 — 94_gojo.js
 * Version : r3.793.0  (2026-12-17)　封城～奪回作戰期間弁慶／牛若丸／九尾不在橋上
 * 舊版    : r3.699.0  (2026-12-12)　秘傳：打贏牛若丸先給一招；弁慶提示一次（舊存檔補發）；再戰掉落依難度 輕鬆5%／普通10%／困難25%／修羅60%／無間必掉；全學會改給錢與妖玉；再戰頁顯示機率
 * 舊版    : r3.665.0  (2026-12-11)　頭目契約：全部頭目（章節、副本、外傳、隱藏、小頭目、世界頭目、五條再戰、蘇爾特、霜巨人王、合戰大將、嵐丸殘影）血量改成『普通難度同等級標準主角持續普攻』小頭目 60／章節 180／外傳 300／隱藏 420 秒；攻擊改標準主角生命 10%×級別；頭目吃難度減傷；五條再戰等級＝主角等級×難度倍率；世界頭目拿掉 ×1.5
 * 舊版    : r3.562.0  (2026-12-08)　JS整理⑬：刪除 32 支檔裡宣告了卻沒人用的 59 個小函式
 * 舊版    : r3.377.0  (2026-12-01)　外傳頭目 B8 命運三女神接入（G11 奧丁大廳）；秘傳書隱藏順序（需五條大橋再戰掉落提示）
 * 舊版    : r3.307.4  (2026-12-01)　劇情點、任務人物改用人物編號綁定
 * 變更    : r3.54.0 新增。第 7 章大型支線「五條大橋」重做＋單挑模式＋弁慶再戰＋世界事件「五條月夜」。
 *           ・c7_s_benkei 改 5 段：守橋開場 → 擊敗武藏坊弁慶（b_mb_benkei 真圖集，橫掃／踏震／架勢）→ 牛若丸登場
 *             → 月下決鬥（單挑：夥伴退場、只剩主角；敵＝b_yoshitsune 招式組）→ 收尾（弁慶成為家臣、開放再戰）。
 *           ・c12_s_yoshitsune 第 1 段改成單挑。
 *           ・新步驟型別 duel：{ t:'duel', boss, name, sub, solo, pre:[台詞], lvUp }；地圖上出現「迎戰」標記，對話完開打；
 *             單挑中倒下＝敗北，標記重新出現可再挑戰。
 *           ・再戰：c7_s_benkei 完成後，兩岸城橋上的弁慶可選「已擊敗的章節／副本頭目」在五條大橋再戰（普通／困難／地獄）。
 *           ・世界事件 gojo（第 7 章起、完成五條大橋）：牛若丸在兩岸城等你月下比劍，勝利得妖玉＋高品質裝備。
 * 存檔    : flags.ushiwaka（舊）、flags.gojoDone、flags.gojoWins。
 * 依賴    : 26_boss（B.start／reg）、45_boss_mini（B.MINI）、41_boss_yoshitsune、53_quest（Q.L／STAT／next）、52_hub（travel、marks）、
 *           49_party（slots／sync）、22_event（EV.WEV／world）、07_rpg（roll／addItem／gainExp）。
 * ========================================================================== */
'use strict';
(function () {
  const B = G.BOSS, Q = G.QST, HUB = G.HUB, SC = G.SC, H = G.H, F = () => G.SAVE.data.flags; if (!B || !Q || !HUB || !B.MINI) return;
  const say = (who, text) => ({ who, text }), act = fn => ({ do: fn }), MAP = 'Q_gojo_bridge_duel', M = B.MINI, S = B.api.S;
  /* ---------- 1. 弁慶單體頭目 ---------- */
  B.reg('gojo_benkei', { name: '武藏坊弁慶', sub: '五條大橋', unit: 'b_mb_benkei', hpK: 7, atkK: 1.4, nat: 1, dir: 'right3q', map: [],
    actors: [{ id: 'benkei', name: '武藏坊弁慶', size: M.DEF.benkei.size * 1.1, unit: 'b_mb_benkei', moves: [] }], mv: M.MV, director: M.director, underBody: M.underBody, drawOver: M.drawOver,
    idle: e => M.idle(e), init(enc) { enc.v = { mshots: [], t: 0 }; enc.units.forEach(e => { e.md = M.DEF[e.actor]; e.mcd = S(1.0); e.mgc = 0; }); },
    finish(enc) { enc.v.mshots = []; enc.v.bindT = 0; }, preDamage: e => M.preGuard(e), onDamage(e) { if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; } });
  /* 對話立繪（任務 NPC 用 STAT 的頭目圖） */
  Object.assign(Q.STAT, { '弁慶': ['b_mb_benkei', 1.3, 'benkei_idle_right3q'], '武藏坊弁慶': ['b_mb_benkei', 1.3, 'benkei_idle_right3q'], '牛若丸': ['b_yoshitsune', 1.0, 'yoshitsune_p1_idle_right3q'] });
  /* ---------- 2. 單挑／頭目戰共用 ---------- */
  const DU = G.DUEL = { on: null };
  DU._t = () => ({ rematch, hintDrop, firstHiden, rpage, HDR });   /* r3.699.0：測試用 */
  const PY = G.PARTY;
  if (PY && PY.slots) { const sl0 = PY.slots; PY.slots = function () { return DU.on && DU.on.solo ? [null, null] : sl0.apply(this, arguments); }; }
  function fight(o) {   // o: { boss, name, sub, solo, lv, onWin, onLose }
    if (B.enc && !B.enc.done) return; const D = B.DEF[o.boss]; if (!D) return G.UI.toast('頭目資料缺少：' + o.boss);
    G.UI.toast('……'); B.load(o.boss).then(() => { if (SC.id !== o.map) return; const c = SC.def.nodes && SC.def.nodes.center || [H.x + 200, H.y];
      if (o.solo && PY) { DU.on = o; PY.sync(); }
      DU.on = o; o.downs0 = F().downs || 0;
      const enc = B.start(o.boss, { x: c[0] + 220, y: c[1], lv: o.lv, sub: o.sub, onWin: () => { end(); o.onWin && o.onWin(); } });
      if (!enc) { end(); return; } if (o.solo && enc.v) enc.v.summoned = 1;   // 單挑：義經不召喚四天王
      if (o.hpK) for (const u of enc.units) { u.hp = u.hpMax = Math.round(u.hpMax * o.hpK); }
      if (o.name) { enc.name = o.name; for (const u of enc.units) if (enc.units.length === 1) u.name = o.name; }
      G.UI.banner(o.solo ? '單挑　' + (o.name || D.name) : (o.name || D.name), o.sub || ''); }, e => { console.warn('duel', e); G.UI.toast('頭目載入失敗'); }); }
  function end() { const o = DU.on; DU.on = null; if (o && o.solo && PY) PY.sync(); }
  function lose() { const o = DU.on, enc = B.enc; if (!o || !enc) return; enc.done = true; G.E = G.E.filter(e => !enc.units.includes(e)); B.enc = null; if (B.fx) B.fx.length = 0; end();
    H.hp = H.hpMax; G.UI.banner('敗北……', o.solo ? '調整好再來挑戰' : '再來一次'); o.onLose && o.onLose(); }
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); const o = DU.on; if (!o) return;
    if (SC.id !== o.map) { end(); return; }
    if ((F().downs || 0) > o.downs0) lose(); };
  /* ---------- 3. 任務：duel 步驟 ---------- */
  const st = id => (G.SAVE.data.qs || {})[id];
  function duelMarks() { if (!HUB.marks) return; HUB.marks = HUB.marks.filter(m => !m.duel || (m.duel.map === SC.id && !DU.on && !(B.enc && !B.enc.done) && Q.active(m.q.id) && m.q.steps[st(m.q.id).s] === m.duel));
    if (DU.on || (B.enc && !B.enc.done)) return;
    for (const q of Q.L) { const s = st(q.id); if (!s || s.done) continue; const step = q.steps[s.s]; if (!step || step.t !== 'duel' || step.map !== SC.id) continue; if (HUB.marks.some(m => m.id === 'duel:' + q.id)) continue;
      const c = SC.def.nodes && SC.def.nodes.center || [H.x, H.y], p = (SC.snap && SC.snap(c[0] + 120, c[1], 'open', 200)) || [c[0] + 120, c[1]];
      HUB.marks.push({ id: 'duel:' + q.id, q, duel: step, x: p[0], y: p[1], label: (step.solo ? '單挑・' : '迎戰・') + step.name, kind: 'look', main: !!q.main,
        run: () => G.DLG.start((step.pre || []).concat([{ choice: [{ label: step.solo ? '接受單挑' : '迎戰', then: [act(() => fight({ boss: step.boss, name: step.name, sub: step.sub, solo: step.solo, map: step.map, hpK: step.hpK,
          lv: Math.max(SC.def.lv || 1, G.RPG.d().lv) + (step.lvUp || 1), onWin: () => G.STORY.later(60, () => Q.next(q.id)) }))] }, { label: '再準備一下', then: [] }] }])) }); } }
  /* 指引：duel 步驟指向標記 */
  const gd0 = Q.guide.bind(Q); Q.guide = function () { const g = gd0(); const q = Q.pinned(), s = q && st(q.id), step = s && q.steps[s.s];
    if (step && step.t === 'duel' && step.map === SC.id) { const m = HUB.marks.find(k => k.id === 'duel:' + q.id); if (m) return { text: '【' + q.title + '】' + step.text, x: m.x, y: m.y, label: m.label }; }
    return g; };
  /* ---------- 4. 任務改寫 ---------- */
  const qb = Q.by.c7_s_benkei;
  if (qb) { qb.desc = '五條大橋上，有個巨漢僧兵每晚攔路搶刀。';
    qb.steps = [
      { t: 'cut', map: MAP, lines: [say('', '（月光鋪在五條大橋上。橋中央，一個比門還高的僧兵拄著長刀站著，背上插滿了刀。）'),
        say('benkei', '來者止步！我乃武藏坊弁慶。這座橋，九百九十九把刀已經過了。'), say('benkei', '把你的刀留下——它會是第一千把。'), say('soma', '刀是用來守人的，不是拿來給你收藏的。'), say('benkei', '好！那就用刀說話！')] },
      { t: 'duel', map: MAP, boss: 'gojo_benkei', name: '武藏坊弁慶', sub: '五條大橋・守橋', text: '在橋上擊敗弁慶', lvUp: 1,
        pre: [say('benkei', '這一千把刀的心願，就賭在你身上了！')] },
      { t: 'cut', map: MAP, lines: [say('benkei', '……我、我輸了？'), say('', '（笛聲。一個少年從橋欄上輕輕落下，木屐踩在欄杆上，竟沒有一點聲音。）'),
        say('ushiwaka', '哈哈！弁慶，你也有今天！'), say('benkei', '你、你是剛才在欄杆上吹笛的小鬼……'), say('ushiwaka', '我是牛若丸。'), say('ushiwaka', '神社的劍士，你的劍很直。……直到讓人想試試看。'),
        say('ushiwaka', '跟我比一場。只有你和我——不准幫手。'), say('soma', '（夥伴們互看一眼，退到了橋頭。）')] },
      { t: 'duel', map: MAP, boss: 'yoshitsune', name: '牛若丸', pid: 'ushiwaka', sub: '月下五條大橋・單挑', text: '月下決鬥：和牛若丸單挑', solo: 1, lvUp: 2, hpK: 0.55,
        pre: [say('ushiwaka', '月亮正好。'), say('ushiwaka', '來吧——看你接不接得住！')] },
      { t: 'cut', map: MAP, lines: [say('ushiwaka', '……呼。好久沒有輸得這麼痛快了。'), say('benkei', '少主！'), say('ushiwaka', '少主？……你剛才叫我什麼？'),
        say('benkei', '能贏過我的人，弁慶就跟定了。從今天起，我是你的家臣！'), say('ushiwaka', '那剛好。這位劍士，我還想再比——弁慶，以後幫我在橋頭顧著。'),
        say('benkei', '遵命！……劍士，以後想找誰再打一場，就到兩岸城的橋上找我。'), act(() => { F().ushiwaka = 1; F().gojoDone = 1; G.SAVE.markDirty(); firstHiden(); })] }];
    const d0 = qb.done; qb.done = function () { if (d0) d0.apply(this, arguments); F().ushiwaka = 1; F().gojoDone = 1; firstHiden(); G.STORY.later(200, () => G.UI.banner('五條大橋', '兩岸城橋上的弁慶：可再戰已擊敗的頭目')); }; }
  const qy = Q.by.c12_s_yoshitsune;
  if (qy && qy.steps[0]) { qy.steps[0] = { t: 'duel', map: MAP, boss: 'yoshitsune', name: '源義經', pid: 'yoshitsune', sub: '決戰前的比劍・單挑', text: '和義經單挑', solo: 1, lvUp: 3,
      _si: 0, P0: [say('ushiwaka', '——不，今天就用這個名字吧。源九郎義經。'), say('ushiwaka', '這次我不會留手。')],
      get pre() { let L = []; try { L = (typeof this.lines === 'function' ? this.lines() : this.lines) || []; } catch (x) {} return L.concat(this.P0); } };   /* r3.291.0：比劍前先播 ch12 的 s0 台詞 */
    if (qy.steps[1]) delete qy.steps[1].u; }
  /* ---------- 5. 兩岸城橋上的弁慶：再戰 ---------- */
  const TIER = [['普通', 0, 1], ['困難', 6, 1.6], ['地獄', 14, 2.6]];
  function beaten() { const out = [], seen = {}; for (const m in B.MAP) { const id = B.MAP[m], D = B.DEF[id]; if (!D || seen[id] || id === 'gojo_benkei') continue; const ch = HUB.chOf && HUB.chOf(m); if (F()['boss_' + m] || (ch && F()['clear' + ch])) { seen[id] = 1; out.push([id, D.name, D.dungeon || /^D_/.test(m) ? '副本' : '章節']); } }
    if (F().gojoDone && !seen.yoshitsune) out.push(['yoshitsune', '牛若丸（單挑）', '五條', 1]);
    if (seen.kyubi && B.DEF.kyubi_h) out.push(['kyubi_h', '白九尾・人形', '五條']);   /* r3.292.0：打過九尾就能在橋上挑戰她的人形 */
    return out; }
  function reward(lv, k, name, di) { const R = G.RPG, d = R.d(); R.gainExp(Math.round((10 + lv * 6) * 12 * k)); d.gold += Math.round((40 + lv * 9) * 6 * k); d.yg = (d.yg || 0) + Math.round(2 * k);
    let it = null; for (let i = 0; i < 160; i++) { it = R.roll(lv, SC.def.region || 'wind'); if (it.q >= (k >= 2.5 ? 4 : 3)) break; } if (it.q < 3) it.q = 3; R.addItem(it); G.SAVE.markDirty();
    F().gojoWins = (F().gojoWins || 0) + 1; G.UI.banner('再戰勝利　' + name, '錢・妖玉 +' + Math.round(2 * k) + '・' + R.QUAL[it.q].n + '裝備'); hintDrop(di); }
  /* r3.699.0：秘傳掉落依再戰難度（輕鬆 5%／普通 10%／困難 25%／修羅 60%／無間 必掉）；優先目前武器還沒拿到的秘傳；拿到＝直接參悟，秘傳書顯示順序。
     force＝必給（牛若丸首勝）。全部秘傳都學會就改給錢與妖玉。回傳拿到的秘傳名稱 */
  const HDR = [0.05, 0.10, 0.25, 0.60, 1];
  function hintDrop(di, force) { const MV2 = G.MV2, W = G.WPN; if (!MV2 || !MV2.HD) return null; const R = G.RPG, d = R.d(); d.hiden = d.hiden || {}; d.hhint = d.hhint || {};
    if (di === undefined || di === null) { const g = G.SAVE.data.gdiff; di = g === undefined ? 1 : g; }
    if (!force && Math.random() >= (HDR[di] === undefined ? 0.1 : HDR[di])) return null;
    const cur = W.curId(), open = wid => (MV2.HD[wid] || []).filter(q => !d.hhint[q.id]); let L = open(cur);
    if (!L.length) { for (const wid of Object.keys(MV2.HD)) { L = open(wid); if (L.length) break; } }
    if (!L.length) { if (force) return null; const lv = d.lv || 1; d.gold += Math.round((40 + lv * 9) * 4); d.yg = (d.yg || 0) + 3; G.SAVE.markDirty(); G.STORY.later(90, () => G.UI.banner('秘傳已全數參悟', '改得　錢・妖玉 +3')); return null; }
    const q = L[Math.floor(Math.random() * L.length)]; d.hhint[q.id] = 1; d.hiden[q.id] = 1; G.SAVE.markDirty(); G.STORY.later(90, () => G.UI.banner('悟得秘傳', '學會「' + q.n + '」——秘傳書可看出招順序')); return q.n; }
  /* r3.699.0：打贏牛若丸（五條大橋支線月下單挑）先給一招秘傳；舊存檔在找弁慶時補發 */
  function firstHiden() { if (F().gojoHd) return; F().gojoHd = 1; G.SAVE.markDirty(); hintDrop(0, true); }
  function rematch() { const L = beaten(); if (!L.length) return G.DLG.start([say('benkei', '你還沒打倒過什麼像樣的對手吧？打倒了再來找我。')]);
    if (F().gojoDone && !F().gojoTip) { F().gojoTip = 1; const re = !F().gojoHd; if (re) firstHiden(); G.SAVE.markDirty();
      return G.DLG.start([say('benkei', re ? '對了，少主託我轉交這個——那晚月下那一劍，他說你看得懂。' : '劍士，那晚跟少主一戰，你悟到了什麼吧？'),
        say('benkei', '我跟你說，刀這種東西，越是跟強的人打，越會看見以前看不見的路。'), say('benkei', '來橋上再戰吧。對手越強，悟出別的秘傳的機會就越大——聽說打到無間，一次都不會落空。'),
        { choice: [{ label: '挑選對手', then: [act(() => G.STORY.later(1, rpage))] }, { label: '下次再說', then: [] }] }]); }
    G.DLG.start([say('benkei', '想跟誰再打一場？我在橋上替你擺好陣勢。'), { choice: [{ label: '挑選對手', then: [act(() => G.STORY.later(1, rpage))] }, { label: '不了', then: [] }] }]); }
  /* r3.275.0：再戰頁（對話選「挑選對手」打開）：左已擊敗的頭目、右難度與獎勵、右下出戰 */
  let RS = 0, RT = 0;   /* r3.275.2：再戰難度＝遊戲難度（普通／困難／修羅／無間，數值照 73_diff），獎勵倍率＝該難度的錢倍率 */
  const RDI = [1, 2, 3, 4], RK = i => ((G.GDIFF || [])[i] || {}).gold || 1, ROPEN = i => !G.GDIFF || !G.GDIFF.open || G.GDIFF.open(i);
  DU.rpage = () => rpage();
  function rpage() { const UV = G.UIV2, L = beaten(); if (!UV || !UV.openNpc || !L.length) return;
    UV.openNpc({ glyph: '橋', title: '弁慶・橋上再戰', right: () => '再戰勝場 ' + (F().gojoWins || 0), draw(x, y, w, h) { const ctx = G.ctx, fs = G.FS(), C = UV.C, M = G.MENU, U = M.ui;
      RS = Math.min(RS, L.length - 1); const lw = Math.floor((w - 8) * 0.44), rx = x + lw + 8, rw = w - lw - 8, P = 12, RH = Math.max(34, 34 * fs);
      UV.card(x, y, lw, h); UV.card(rx, y, rw, h);
      const top = y + 8, lh = h - 16, tot = L.length * (RH + 2), off = U.scrollArea('npcL', x, top, lw, lh, tot); U.clip(x + 2, top, lw - 4, lh);
      L.forEach(([id, n, tag], i) => { const yy = top + off + i * (RH + 2), on = i === RS, rx0 = x + 8, rw0 = lw - 16;
        if (on) { ctx.fillStyle = 'rgba(201,162,78,.38)'; G.rr(rx0, yy, rw0, RH, 4); ctx.fill(); ctx.fillStyle = C.RED; ctx.fillRect(rx0, yy + 3, 3, RH - 6); } else UV.zebra(i, rx0, yy, rw0, RH);
        const pw = UV.plaque(tag, rx0 + 10, yy + (RH - 19 * fs) / 2, 11); G.txt(n, rx0 + 18 + pw, yy + RH / 2 + 1, 13, C.INK, 'left', G.FONT, 700);
        M.hits.push({ x: rx0, y: Math.max(yy, top), w: rw0, h: RH, f: () => { RS = i; } }); });
      ctx.restore(); if (-off + lh < tot - 4) UV.more(x + 2, y + h - 2, lw - 4);
      if (!ROPEN(RDI[RT])) RT = 0; const [id, n, tag, solo] = L[RS], di = RDI[RT], k = RK(di), RH2 = Math.max(26, 26 * fs); let yy = y + P;
      G.txt(n, rx + P, yy + 10 * fs, 17, C.INK, 'left', G.FONT_S, 900); yy += 28 * fs;
      UV.plaque('難度', rx + P, yy); yy += 20 * fs + 6;
      UV.seg(rx + P, yy, rw - 2 * P, 34, RDI.map(i => ({ t: G.GDIFF[i].n, off: !ROPEN(i) })), RT, i => { RT = i; }); yy += 44;
      [['敵人', '生命 ×' + G.GDIFF[di].hp + '・攻擊 ×' + G.GDIFF[di].atk + '・防禦 ×' + G.GDIFF[di].def, di > 1 ? C.RED : C.INK], ['獎勵', '錢與經驗 ×' + k, C.INK], ['另外', '妖玉 +' + Math.round(2 * k) + '、' + (k >= 2.5 ? '傳說' : '稀品') + '以上裝備、秘傳 ' + Math.round((HDR[di] === undefined ? 0.1 : HDR[di]) * 100) + '%', C.INK], ['出戰方式', solo ? '單挑（只有主角）' : '主角與夥伴', C.INK]]
        .forEach(([l, t, c], i) => { UV.row(i, rx + P, yy, rw - 2 * P, RH2, l, t, c); yy += RH2 + 2; });
      const bw = 96, bh = 36; UV.button(rx + rw - P - bw, y + h - P - bh, bw, bh, '出戰', () => { M.close(); go(id, n, 0, k, solo, di); }, 'main'); } }); }
  function go(id, name, up, k, solo, d) { DU.pend = { id, name, up, k, solo, d }; G.SAVE.data.qret = SC.id; HUB.travel(0, '弁慶領著你們走上月下的五條大橋……', [], MAP); }
  /* 進五條大橋：再戰／世界事件決鬥開打 */
  /* 再戰時暫時換成選的難度；打贏或離開五條大橋就換回（存在 save.gdRe，關遊戲再開也會換回） */
  const gdBack = () => { const s = G.SAVE.data; if (s.gdRe === undefined) return; s.gdiff = s.gdRe; delete s.gdRe; G.SAVE.markDirty(); };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { if (id !== MAP || !DU.pend) gdBack(); en0(id); end();
    if (id === MAP && DU.pend) { const p = DU.pend; DU.pend = null; if (p.d !== undefined) { const s = G.SAVE.data; if (s.gdRe === undefined) s.gdRe = s.gdiff === undefined ? 1 : s.gdiff; s.gdiff = p.d; G.SAVE.markDirty(); }
      G.STORY.later(70, () => { if (SC.id !== MAP) return gdBack(); const BL = G.BAL, lv = Math.max(1, Math.round((G.RPG.d().lv + p.up) * (BL && p.d !== undefined ? BL.DLV[p.d] || 1 : 1)));   /* r3.665.0：再戰等級＝主角等級 × 難度等級倍率（1／1.2／1.5／2） */
        fight({ boss: p.id, name: p.name, sub: p.ev ? (p.evn || '五條月夜') : '五條大橋・再戰', solo: p.solo, map: MAP, lv, hpK: p.id === 'yoshitsune' ? 0.7 : 1, onWin: () => { gdBack(); reward(lv, p.k, p.name, p.d); if (p.ev) { const w = G.EV && G.EV.world(); if (w && w.k === (p.evk || 'gojo')) { w.done = 1; G.SAVE.markDirty(); } } } }); }); }
    if (id === 'hub_city') G.STORY.later(40, place); };
  /* 弁慶站在兩岸城橋上 */
  let BU = null, npc = null;
  const BRIDGE = [1370, 622];   // r3.86.0：兩岸城東側主道上的朱橋（原本放在中央廣場西側，不在橋上）
  const onBridge = dx => { const x = BRIDGE[0] + dx, y = BRIDGE[1], q = SC.snap && SC.snap(x, y, 'open', 60); return q && Math.hypot(q[0] - x, q[1] - y) < 40 ? q : [x, y]; };
  /* r3.793.0：封城～奪回作戰期間，弁慶、牛若丸、狐火事件都不在橋上 */
  const cityWar = () => { try { return /^(sealed|w6|base|battle)$/.test(G.HW && G.HW.phase ? G.HW.phase() : ''); } catch (e) { return false; } };
  const warClear = () => { G.NPC = G.NPC.filter(n => !n.gojo); if (HUB.marks) HUB.marks = HUB.marks.filter(m => !/^(gojo|gojo_ev|kit_ev)$/.test(m.id)); };
  function place() { if (SC.id !== 'hub_city' || !F().gojoDone || cityWar()) return; const p = onBridge(-90);
    G.ANIM.load('b_mb_benkei').then(u => { if (SC.id !== 'hub_city') return; BU = u; G.NPC = G.NPC.filter(n => n.gojo !== 'b'); npc = { anim: 1, gojo: 'b', u, clip: u.act.benkei_idle_right3q, hk: 1.3, x: p[0], y: p[1], face: 1, name: '弁慶', pid: 'benkei' }; G.NPC.push(npc);
      HUB.marks = HUB.marks.filter(m => m.id !== 'gojo'); HUB.marks.push({ id: 'gojo', x: p[0], y: p[1], label: '弁慶・橋上再戰', kind: 'look', main: false, run: rematch }); }, () => 0); }
  let tk = 0; const ls1 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls1(); if (++tk % 30) return; if (SC.id === 'hub_city' && cityWar()) { warClear(); return; } duelMarks();
    if (SC.id === 'hub_city' && F().gojoDone && HUB.marks && !HUB.marks.some(m => m.id === 'gojo') && G.ANIM.get('b_mb_benkei')) place();
    if (SC.id === 'hub_city' && HUB.marks && !HUB.marks.some(m => m.id === 'gojo_ev')) { const w = G.EV && G.EV.world && G.EV.world(); if (w && w.k === 'gojo' && !w.done && w.map === 'hub_city' && F().gojoDone) yoshi(); }
    if (SC.id === 'hub_city' && HUB.marks && !HUB.marks.some(m => m.id === 'kit_ev')) { const w = G.EV && G.EV.world && G.EV.world(); if (w && w.k === 'kitsune' && !w.done) kit(); } };   // r3.86.0：離開再回來／讀檔後牛若丸補回橋上
  /* ---------- 6. 世界事件：五條月夜 ---------- */
  (function wait() { const EV = G.EV; if (!EV || !EV.WEV) return setTimeout(wait, 50);
    EV.WEV.gojo = { n: '五條月夜', map: 'hub_city', p: 7, need: () => !!F().gojoDone, d: () => '牛若丸在兩岸城的橋上等你月下比劍',
      start(c) { c.quiet = 1; c.obj = () => '五條月夜：到兩岸城橋上找牛若丸'; yoshi(c); } }; })();
  /* 牛若丸站上朱橋（事件開始時，或回到兩岸城時事件還沒完成） */
  let yLoad = 0;
  function yoshi(c) { if (yLoad) return; yLoad = 1;
        G.ANIM.load('b_yoshitsune').then(u => { yLoad = 0; const w = G.EV.world(); if (SC.id !== 'hub_city' || (c && c.done) || !w || w.k !== 'gojo' || w.done) return; const p = onBridge(70);
          G.NPC = G.NPC.filter(n => n.gojo !== 'y'); HUB.marks = HUB.marks.filter(m => m.id !== 'gojo_ev');
          G.NPC.push({ anim: 1, gojo: 'y', u, clip: u.act.yoshitsune_p1_idle_right3q, hk: 1.0, x: p[0], y: p[1], face: -1, name: '牛若丸', pid: 'ushiwaka' });
          HUB.marks.push({ id: 'gojo_ev', x: p[0], y: p[1], label: '牛若丸・月下比劍', kind: 'look', main: true, run: () => G.DLG.start([say('ushiwaka', '今晚的月亮，適合比劍。'), say('ushiwaka', '到五條大橋來——一對一。'),
            { choice: [{ label: '應戰（單挑）', then: [act(() => { const cc = c || (G.EV.cur && G.EV.cur.n === '五條月夜' ? G.EV.cur : null); if (cc) cc.done = true; DU.pend = { id: 'yoshitsune', name: '牛若丸', pid: 'ushiwaka', up: 4, k: 2, solo: 1, ev: 1 }; G.SAVE.data.qret = 'hub_city'; HUB.travel(0, '你們跟著笛聲走上五條大橋……', [], MAP); })] }, { label: '晚點再說', then: [] }] }]) }); }, () => { yLoad = 0; }); }
  /* ---------- 7. r3.292.0 世界事件：狐火月夜（九尾以人形邀戰；打過九尾、完成五條大橋） ---------- */
  (function wait2() { const EV = G.EV; if (!EV || !EV.WEV) return setTimeout(wait2, 50);
    EV.WEV.kitsune = { n: '狐火月夜', map: 'hub_city', p: 7, need: () => !!F().gojoDone && !!F().boss_W_R03_07, d: () => '九尾在兩岸城的橋上等你，想讓你見見她的本相',
      start(c) { c.quiet = 1; c.obj = () => '狐火月夜：到兩岸城橋上找九尾'; kit(c); } }; })();
  let kLoad = 0;
  function kit(c) { if (kLoad) return; kLoad = 1;
    G.ANIM.load('b_kyubi_h').then(u => { kLoad = 0; const w = G.EV.world(); if (SC.id !== 'hub_city' || (c && c.done) || !w || w.k !== 'kitsune' || w.done) return; const p = onBridge(70);
      G.NPC = G.NPC.filter(n => n.gojo !== 'k'); HUB.marks = HUB.marks.filter(m => m.id !== 'kit_ev');
      G.NPC.push({ anim: 1, gojo: 'k', u, clip: u.act.kyubih_idle_right3q, hk: 1.1, x: p[0], y: p[1], face: -1, name: '九尾', pid: 'kyubi' });
      HUB.marks.push({ id: 'kit_ev', x: p[0], y: p[1], label: '九尾・狐火月夜', kind: 'look', main: true, run: () => G.DLG.start([say('kyubi', '上次你見到的，是妾身的狐身。'), say('kyubi', '今晚月色好，讓你見見妾身的本相。'),
        say('kyubi', '到五條大橋來。……夥伴一起來也無妨，狐靈不會只咬一個人。'),
        { choice: [{ label: '應戰', then: [act(() => { const cc = c || (G.EV.cur && G.EV.cur.n === '狐火月夜' ? G.EV.cur : null); if (cc) cc.done = true;
          DU.pend = { id: 'kyubi_h', name: '白九尾・人形', up: 4, k: 2, solo: 0, ev: 1, evk: 'kitsune', evn: '狐火月夜' }; G.SAVE.data.qret = 'hub_city'; HUB.travel(0, '狐火一盞一盞亮起，領著你們走上五條大橋……', [], MAP); })] }, { label: '晚點再說', then: [] }] }]) }); }, () => { kLoad = 0; }); }
})();
