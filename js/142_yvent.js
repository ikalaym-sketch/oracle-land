/* ==========================================================================
 * 神諭之地 — 142_yvent.js
 * 版本    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 妖怪村：頭目事件、好感、對話
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           1370　142_yvent
 *           1380　143_yaff
 *           2760　294_yokai_more
 * ========================================================================== */

/* ■ 142_yvent
 * 說明    : 妖怪村頭目事件（每次進村 35% 觸發；同時只一件；每件各自隱藏冷卻、可重複；全部有對話）。
 *           1. 外敵來襲（冷卻 40 分）：隨機一位入住頭目當友軍，其餘頭目先離開村子。3 波（道摩兵＋赤鬼，等級 主角+3、血 ×1.5，第 3 波道摩術士精英）。
 *              友軍血量 <50% → 被妖氣控制：真頭目戰（滿血、攻擊 ×1.3），打到 30% 恢復清醒，回到友軍（血 50%），之後不會再被控制。
 *           2. 頭目失控（每位 30 分）：各自原因（醉酒、雷脈暴走、狐火失控……），真頭目戰打到 30% 平息，道歉＋謝禮。
 *           3. 尋找物品（每位 30 分）：頭目託付一件東西（鐮刀磨石、相撲腰繩、尾鈴……），散落在該頭目章節到訪過的野外地圖；調查撿到 → 回村交還＝謝禮。
 *           4. 追世界頭目（每位 40 分，需世界頭目已開放）：頭目先出發，村裡出現「追蹤」傳點（10 分鐘）；點了＝指定世界頭目並傳送，該頭目以友軍參戰；打贏回村有道謝。
 *           ・友軍頭目：用該頭目圖集的待機／移動／攻擊動作，自動追最近的敵人，兩招輪流（單體重擊、範圍橫掃），傷害以主角攻擊計；畫面下方綠色血條。
 *           ・好感：每完成一件 save.yaff[頭目] +1（r3.116 助戰／專屬勾玉用）。
 * 存檔    : save.yev = { cd:{key:時間}, last, find:{n,item,map,got}, hunt:{n,until}, hwin }、save.yaff。
 * 依賴    : 58_forge（妖怪村住民 NPC：n.anim／hx）、22_event（EV.cur／EV.H）、26_boss（load／start／enc）、141_wboss（WB2）、52_hub（HUB.marks／travel）。
 */
G.MOD(1370, '142_yvent', (function () {
  'use strict';
  const EV = G.EV, B = G.BOSS, SC = G.SC, H = G.H; if (!EV || !EV.H || !B) return;
  const X = EV.H, S = G.FN.save, F = G.FN.flags, rnd = G.FN.pick, say = G.FN.say;
  const YV = () => (S().yev = S().yev || { cd: {} }), MIN = 60000, VIL = 'T_yokai';
  /* 頭目資料：[住民名, 旗標任務, 頭目代號, 章, 圖集, 待機, 自然朝向, 大小, 物品] */
  const R = G.DATA['142_yvent'].R;
  const byN = n => R.find(r => r[0] === n);
  /* ---------- 台詞 ---------- */
  const L = G.DATA['142_yvent'].L;
  const T = (n, k) => (L[n] && L[n][k]) || ['……'];
  const lines = (n, k, me) => T(n, k).map(t => /^（/.test(t) ? say(me ? '蒼真' : n, t) : say(n, t));
  /* ---------- 住民 ---------- */
  const residents = () => R.filter(r => F()['yv_' + r[1]]);
  let hidden = [];
  /* 暫離＝標記 _yh（不畫、不能交談、不走動），不從 G.NPC 拿掉（頭目戰等模組會重整 G.NPC） */
  const resAll = () => G.NPC.filter(n => n.anim && n.hx !== undefined);
  function hideOne(n) { if (n) { n._yh = 1; n.say = null; } }
  function hideAll() { resAll().forEach(hideOne); }
  function showAll() { resAll().forEach(n => { n._yh = 0; }); hidden = []; }
  const resNpc = n => resAll().find(o => o.name === n);
  const cdOk = k => (YV().cd[k] || 0) <= Date.now(), setCd = (k, m) => { YV().cd[k] = Date.now() + m * MIN; G.SAVE.markDirty(); };
  const aff = n => { if (G.YAFF) return G.YAFF.addAff(n, 1); const a = S().yaff = S().yaff || {}; a[n] = (a[n] || 0) + 1; G.SAVE.markDirty(); };
  const lvNow = () => Math.max((G.RPG.d().lv || 1), SC.def.lv || 1);
  /* ======================= 友軍頭目（r3.117.0：改用頭目引擎原本招式，B.allyStart） ======================= */
  let A = null;
  const encHp = enc => enc.units.reduce((s, u) => s + Math.max(0, u.hp), 0), encMax = enc => enc.units.reduce((s, u) => s + u.hpMax, 0);
  const liveU = enc => enc.units.find(u => u.st !== 'dead') || enc.units[0];
  function ally(r, x, y, hpk) { if (!B.allyStart) return null; const enc = B.allyStart(r[2], { x, y, hpk: hpk || 1, name: r[0] }); if (!enc) return null;
    A = { r, n: r[0], enc, get hp() { return encHp(enc); }, get hpMax() { return encMax(enc); }, get x() { const u = liveU(enc); return u ? u.x : H.x; }, get y() { const u = liveU(enc); return u ? u.y : H.y; } }; return A; }
  function dropAlly() { if (A && B.allyEnd && B.allies.includes(A.enc)) B.allyEnd(A.enc); A = null; }
  function allyStep() { if (!A) return; if (!B.allies.includes(A.enc)) { if (A.hp <= 0) G.UI.toast(A.n + '撐不住，先退下了'); A = null; return; }
    if (A.life && --A.life <= 0) { G.UI.toast(A.n + '：「後面交給你了。」'); dropAlly(); } }
  function allyDraw() {}
  /* 友軍血條：左側夥伴頭像下方，頭像＝頭目待機圖頭部 */
  function allyHud() { if (!A || G.mode !== 'play') return; const ctx = G.ctx, PY = G.PARTY, n = (PY && PY.list ? PY.list.length : 0), x = Math.min(G.SAFE.l, 6) + 8, y = G.SAFE.t + 84 + n * 58, r = 22, cx = x + r, cy = y + r;
    const D = B.DEF[A.r[2]], u = D && G.ANIM.get(D.unit), cl = u && u.act[D.actors[0].id + '_idle_' + D.dir], f = cl && cl.f[0], im = f && u.imgs[f[7] || 0];
    if (G.SUMI && G.SUMI.ally && !(G.TK && G.TK.LIVE && G.TK.LIVE.on)) { if (im && A._hd !== f) { A._hd = f; const c = document.createElement('canvas'), sw = f[2] * 0.62; c.width = c.height = 160; c.getContext('2d').drawImage(im, f[0] + f[2] * 0.19, f[1] + f[3] * 0.03, sw, sw, 0, 0, 160, 160); A._hi = c; }
      G.SUMI.ally(n, { im: A._hi || null, top: 1, nm: A.n, hp: Math.max(0, A.hp) / Math.max(1, A.hpMax), life: A.life ? A.life / (A.life0 || A.life) : undefined }); return; }   /* r3.827.0：接在夥伴列下面 */
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fillStyle = 'rgba(14,22,14,.85)'; ctx.fill(); ctx.clip();
    if (im) { const sw = f[2] * 0.62; ctx.drawImage(im, f[0] + f[2] * 0.19, f[1] + f[3] * 0.03, sw, sw, cx - r, cy - r, r * 2, r * 2); } else G.txt(A.n[0], cx, cy + 1, 18, '#e8f5e0', 'center', G.FONT_S, 900);
    ctx.restore(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(127,211,106,.85)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.stroke();
    G.txt(A.n, x + r * 2 + 6, y + 6, 10, '#bfe8b0', 'left', G.FONT_S, 900);
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(x + r * 2 + 6, y + 14, 56, 5); ctx.fillStyle = '#7fd36b'; ctx.fillRect(x + r * 2 + 6, y + 14, 56 * Math.max(0, A.hp) / Math.max(1, A.hpMax), 5);
    if (A.life) { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(x + r * 2 + 6, y + 23, 56, 3); ctx.fillStyle = '#e3c27a'; ctx.fillRect(x + r * 2 + 6, y + 23, 56 * A.life / (A.life0 || A.life), 3); } }
  /* ======================= 真頭目戰（控制／失控）：打到 30% 結束 ======================= */
  let CF = null;   // { r, onEnd }
  function bossFight(r, x, y, k, onEnd) { const D = B.DEF[r[2]]; if (!D) { onEnd && onEnd(); return; }
    Promise.resolve(B.load(r[2])).then(() => G.ASSET.enemies(D.foes || [])).then(() => { const amb = G.AMB ? G.AMB.list.slice() : []; const enc = B.start(r[2], { x, y, lv: lvNow() + 2, sub: k.sub, onWin: () => {} }); if (!enc) { onEnd && onEnd(); return; }
      enc.name = r[0] + (k.tag || ''); for (const u of enc.units) { u.hp = u.hpMax = Math.round(u.hpMax * (k.hp || 1)); u.atk = Math.round(u.atk * (k.atk || 1)); } CF = { r, enc, onEnd, amb }; G.UI.banner(enc.name, k.sub); })
      .catch(e => { console.warn('yvent boss', e); onEnd && onEnd(); }); }
  /* r3.363.0：頭目戰開打時 26 會把城鎮 NPC（含天狗長者）移出地圖且不重建——結束時放回 */
  function ambBack(L) { const AM = G.AMB; if (!AM || !L || !L.length || SC.id !== VIL) return; for (const n of L) { if (!G.NPC.includes(n)) G.NPC.push(n); if (!AM.list.includes(n)) AM.list.push(n); } }
  function cfStep() { if (!CF) return; const enc = CF.enc; if (B.enc !== enc) { const f = CF.onEnd; ambBack(CF.amb); CF = null; f && f(); return; }
    const hp = enc.units.reduce((s, u) => s + Math.max(0, u.hp), 0), mx = enc.units.reduce((s, u) => s + u.hpMax, 0); if (hp > mx * 0.3) return;
    enc.done = true; try { enc.D.finish && enc.D.finish(enc); } catch (e) {} G.E = G.E.filter(e => !enc.units.includes(e)); B.enc = null; B.tg.length = 0; B.zones.length = 0; B.proj.length = 0; B.fx.length = 0;
    if (G.CLEARFOEFX) G.CLEARFOEFX();   /* r3.360.0：妖怪招式的地面區、投射物、預警一起清（原本留在地上） */
    const f = CF.onEnd; ambBack(CF.amb); CF = null; f && f(); }
  /* ======================= 事件 ======================= */
  let CUR = null;
  /* 1. 外敵來襲 */
  function raid() { const rs = residents(); if (!rs.length) return false; const r = rnd(rs), np = resNpc(r[0]), p0 = np ? [np.x, np.y] : [H.x + 80, H.y];
    const c = CUR = { k: 'raid', n: '外敵來襲', lv: lvNow() + 3, t: 0, r }; hideAll(); setCd('raid', 40); YV().last = Date.now();
    Promise.resolve(G.ANIM.load(r[4])).then(() => B.load(r[2])).then(() => { if (CUR !== c || SC.id !== VIL) return; ally(r, p0[0], p0[1]);
      G.DLG.start([...G.LN('142_yvent.1'), ...lines(r[0], 'raid')], () => { if (CUR !== c) return; EV.cur = c; const f = X.DOMA.concat(['akaoni']);
        c.obj = () => '外敵來襲：守住妖怪村（第 ' + (c.wi + 1) + '／3 波）' + (c.ctl ? '　友軍被控制了！' : '');
        c.fk = G.FUMU ? rnd(G.FUMU.KEYS) : null; X.waves(c, [[f, 6], [f, 8], [f, 6, Object.assign({ elite: 'doma_ritualist', ek: 6 }, c.fk ? G.FUMU.boss(c.fk, 2) : {})]], () => endRaid(c));   /* r3.256.0：第 3 波由封務眾帶隊 */ }); }).catch(() => { showAll(); CUR = null; });
    c.step = () => { for (const e of G.E) if (e.ev && !e._y15 && e.st !== 'dead') { e._y15 = 1; e.hp = e.hpMax = Math.round(e.hpMax * 1.5); }
      if (A && !c.ctlDone && A.hp < A.hpMax * 0.5) control(c); };
    return true; }
  function control(c) { const a = { r: A.r, n: A.n, x: A.x, y: A.y }; c.ctlDone = 1; c.ctl = 1; dropAlly(); G.SC.shake = 8; if (G.ICO && G.ICO.burst) G.ICO.burst({ x: a.x, y: a.y }, 'fxp_petal_spider', 10, { z: 0.6 });
    G.DLG.start(lines(a.n, 'ctl'), () => bossFight(a.r, a.x, a.y, { sub: '被妖氣控制', tag: '（失控）', hp: 1, atk: 1.3 }, () => { c.ctl = 0;
      G.DLG.start(lines(a.n, 'rec')); ally(a.r, a.x, a.y, 0.5); })); }
  function endRaid(c) { if (c.done) return; X.reward({ lv: c.lv }, 3.5, 2, 4); aff(c.r[0]); const n = A ? A.n : c.r[0];
    G.DLG.start([...(c.fk ? [G.FUMU.loseLine(c.fk)] : []), ...G.LN('142_yvent.2'), say(n, A ? '村子還在。這就夠了。' : '……我也該好好鍛鍊了。')], () => { dropAlly(); showAll(); });
    X.finish(c, '守住了妖怪村', '妖玉 +4'); CUR = null; }
  /* 2. 頭目失控 */
  function ramp() { const rs = residents().filter(r => cdOk('ramp_' + r[0])); if (!rs.length) return false; const r = rnd(rs), np = resNpc(r[0]) || (G.HWR && G.HWR.visitor(r)); if (!np) return false;   // r3.161.0：搬進兩岸城的頭目從城裡趕來
    setCd('ramp_' + r[0], 30); YV().last = Date.now(); const c = CUR = { k: 'ramp', r };
    G.DLG.start(lines(r[0], 'ramp'), () => { hideAll();   /* r3.363.0：失控時其他頭目住民一起退場 */
      bossFight(r, np.x, np.y, { sub: '失控・打到 30% 讓牠清醒', tag: '（失控）', hp: 0.8 }, () => { showAll(); X.reward({ lv: lvNow() }, 2.5, 2, 2); aff(r[0]); G.DLG.start(lines(r[0], 'sorry').concat(G.LN('142_yvent.3'))); CUR = null; }); });
    return true; }
  /* 3. 尋找物品 */
  function fieldMaps(ch) { const s = S().seen || {}, ids = (G.WORLD.chapters[ch] || (ch === 1 ? ['W_R01_03', 'W_R01_04'] : [])); return ids.filter(id => { const d = G.D.scenes[id]; return d && !d.boss && !d.safe && s[id]; }); }
  function find() { const y = YV(); if (y.find) return false; const rs = residents().filter(r => cdOk('find_' + r[0]) && fieldMaps(r[3]).length); if (!rs.length) return false; const r = rnd(rs), map = rnd(fieldMaps(r[3]));
    setCd('find_' + r[0], 30); y.last = Date.now(); y.find = { n: r[0], item: r[8], map, got: 0 }; G.SAVE.markDirty();
    G.DLG.start(lines(r[0], 'ask').concat([...G.LN('142_yvent.4'), say('', '（' + r[8] + '在「' + ((G.D.scenes[map] || {}).name || map) + '」）')]));
    return true; }
  function findMark() { const f = YV().find; if (!f || f.got || SC.id !== f.map || !G.HUB) return; if (G.HUB.marks.some(m => m.id === 'yfind')) return;
    const d = SC.def, c = (d.nodes || {}).center || d.start || [d.w / 2, d.h * 0.6], p = (SC.snap && SC.snap(c[0] + 220, c[1] + 40, 'open', 300)) || c;
    G.HUB.marks.push({ id: 'yfind', q: 1, x: p[0], y: p[1], label: f.item, kind: 'look', main: false, run: () => { f.got = 1; G.SAVE.markDirty(); G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'yfind'); G.UI.banner('找到了　' + f.item, '帶回妖怪村交給' + f.n); } }); }
  /* 4. 追世界頭目 */
  function hunt() { if (!G.WB2 || !G.WB2.pool) return false; const y = YV(); if (y.hunt) return false; const rs = residents().filter(r => cdOk('hunt_' + r[0])); if (!rs.length || !G.WB2.pool().length) return false;
    const r = rnd(rs); setCd('hunt_' + r[0], 40); y.last = Date.now(); y.hunt = { n: r[0], until: Date.now() + 10 * MIN }; G.SAVE.markDirty();
    hideOne(resNpc(r[0]));
    G.DLG.start(lines(r[0], 'hunt').concat(G.LN('142_yvent.5'))); return true; }
  function huntMark() { const h = YV().hunt; if (!h || SC.id !== VIL || !G.HUB) return; if (h.until < Date.now()) { YV().hunt = null; G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'yhunt'); return; }
    if (G.HUB.marks.some(m => m.id === 'yhunt')) return; const d = SC.def, c = (d.nodes || {}).center || d.start || [836, 600], p = (SC.snap && SC.snap(c[0], c[1] + 60, 'open', 300)) || c;
    G.HUB.marks.push({ id: 'yhunt', q: 1, x: p[0], y: p[1], label: '追蹤・' + h.n, kind: 'look', main: false, run: () => { const me = (byN(h.n) || [])[2], L2 = G.WB2.pool().filter(q => q.id !== me); if (!L2.length) return G.UI.toast('感應不到了……'); const q = rnd(L2), t = Date.now();
      S().wb2 = { id: q.id, map: rnd(q.maps), n: (q.ph ? '幻影・' : '') + B.DEF[q.id].name, ph: q.ph, until: t + 10 * MIN, next: t + 30 * MIN, done: 0, ally: h.n }; YV().hunt = null; G.SAVE.markDirty();
      G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'yhunt'); G.WB2.goBoss(); } }); }
  /* ---------- 進圖 ---------- */
  function onVillage() { const y = YV(); if (G.DEF && G.DEF.pending && G.DEF.pending()) return;   /* r3.282.0：第 10 章妖怪村告急進行中，不觸發村內事件 */
    const f = y.find; if (f && f.got) { const r = byN(f.n); y.find = null; X.reward({ lv: lvNow() }, 2, 2, 2); aff(f.n); G.DLG.start([say('soma', '這是你要的' + f.item + '。')].concat(lines(f.n, 'thx'))); return; }
    if (y.hwin) { const n = y.hwin; y.hwin = null; aff(n); G.DLG.start(lines(n, 'hwin')); return; }
    if (y.hunt && y.hunt.until > Date.now()) { G.STORY.later(30, () => hideOne(resNpc(y.hunt.n))); return; }
    if ((G.QSTAGE && G.QSTAGE.Z) || (G.QST && G.QST.L.some(q => { const s = (q.main || /^v[hs]_/.test(q.id)) && G.QST.cur(q.id); return s && s.map === VIL; }))) return;   /* 村裡正有主線要做：不跳外敵來襲 */
    if (CUR || !residents().length || (y.last || 0) > Date.now() - 5 * MIN || Math.random() >= 0.35) return;
    const L2 = [cdOk('raid') && raid].filter(Boolean);   /* r3.499.0：進村只隨機跳「外敵來襲」；失控／找東西／追世界頭目改成問頭目「最近有什麼麻煩」（294） */ for (let i = L2.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L2[i], L2[j]] = [L2[j], L2[i]]; }
    for (const fn of L2) if (fn()) break; }
  (function hk() { if (!G.STORY || !G.STORY.onEnter || !G.drawLoot || !G.heroStep) return G.WAIT(hk, 60);
    const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0(id); if (CUR && id !== VIL) { CUR = null; } A = null; CF = null; hidden = []; if (G.CLEARFOEFX) G.CLEARFOEFX();   /* r3.360.0：離開村子時頭目失控事件也一起結束 */
      const w = S().wb2; if (w && w.ally && w.map === id && !w.done) G.STORY.later(160, () => { const r2 = byN(w.ally); if (r2 && SC.id === id) Promise.resolve(B.load(r2[2])).then(() => { if (SC.id === id) ally(r2, H.x - 80, H.y + 10); }); });
      if (id === VIL) G.STORY.later(90, () => { if (SC.id === VIL && !G.DLG.active()) onVillage(); }); return r; };
    const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments); try { allyStep(); cfStep(); const w = S().wb2; if (w && w.ally && w.done && !w._th) { w._th = 1; YV().hwin = w.ally; G.SAVE.markDirty(); dropAlly(); }
        if (G.t % 30 === 0) { findMark(); huntMark(); } } catch (e) { console.warn('yvent', e); } return r; };
    const dn0 = G.drawNpc; G.drawNpc = function (n) { if (n && n._yh) return; return dn0.apply(this, arguments); };
    const st1 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { for (const n of G.NPC) if (n._yh) { n.tx = null; n.walking = false; n.say = null; } st1(); for (const n of G.NPC) if (n._yh) n.say = null; if (G.UI.near && G.NPC.some(n => n._yh && G.UI.near.label && G.UI.near.label.indexOf(n.name) === 0)) G.UI.near = null; };
    const dl0 = G.drawLoot; G.drawLoot = function () { dl0.apply(this, arguments); try { allyDraw(); } catch (e) {} };
    const ud0 = G.UI.draw; G.UI.draw = function () { ud0.apply(this, arguments); try { allyHud(); } catch (e) {} }; })();
  G.YVENT = { spawnAlly: (r, x, y, hpk, life) => { if (A) return null; const a = ally(r, x, y, hpk); if (a && life) { a.life = life; a.life0 = life; } return a; }, hid: () => hidden, R, L, raid, ramp, find, hunt, onVillage, ally: () => A, cur: () => CUR, residents };
}));

/* ■ 143_yaff
 * 說明    : 妖怪村頭目好感。
 *           ・好感來源：村內事件完成 +1（142）、送禮 +3。等級：Lv1＝5、Lv2＝15、Lv3＝30。
 *           ・禮物：每位頭目一種（飯糰、黃瓜、油豆腐、雷紋糖、出雲神酒、上等和紙、大吟釀、珊瑚枝）。
 *             取得① 在該頭目章節的地圖打怪隨機掉落（一般 2%、精英 12%、頭目 50%；頭目已入住才掉）。
 *             取得② 妖怪村「村長・天狗長者」用物資兌換：同一種素材 ×5＋錢（主角等級 ×20）。
 *             送禮：同樣找村長「送禮」，選頭目。
 *           ・戰鬥助戰：好感 Lv1／2／3 的頭目，在頭目戰開始或野外附近有 4 隻以上敵人時，8%／15%／25% 機率現身幫打 30 秒（共用冷卻 3 分鐘，一次一位）。
 *           ・專屬勾玉：好感 Lv2 時送一顆（每位一次）——該頭目主題的秘法勾玉（例：九尾＝狐火、雷獸＝雷鳴、鎌鼬＝回春），階級＝目前上限、品質精品以上。
 * 存檔    : save.yaff{名:值}、save.ygift{名:數量}、save.ygem{名:1}。
 * 依賴    : 142_yvent（YVENT.R／spawnAlly）、129_magatama（MAGA.rollGem／give）、07_rpg（onKill、mats）、26_boss（start）、52_hub（marks）。
 */
G.MOD(1380, '143_yaff', (function () {
  'use strict';
  const Y = G.YVENT, SC = G.SC, H = G.H; if (!Y) return;
  const S = G.FN.save, rd = G.FN.rpg, say = G.FN.say, VIL = 'T_yokai';
  const GIFT = { '鎌鼬長兄': '飯糰', '河童大將': '黃瓜', '九尾': '油豆腐', '雷獸': '雷紋糖', '須佐之男': '出雲神酒', '長壁姬': '上等和紙', '酒吞童子': '大吟釀', '綿津見': '珊瑚枝' };
  const GEM = { '鎌鼬長兄': 'kaishun', '河童大將': 'kenrei', '九尾': 'kitsunebi', '雷獸': 'raimei', '須佐之男': 'zanyo', '長壁姬': 'kagami', '酒吞童子': 'kikoku', '綿津見': 'ryumyaku' };
  const THX = { '鎌鼬長兄': '三弟一定會很高興。……我也是。', '河童大將': '黃瓜！你果然懂我！', '九尾': '油豆腐……呵，你從哪裡聽說的？', '雷獸': '（雷獸開心地在地上打滾）',
    '須佐之男': '好酒。下次比劍，我讓你三招。', '長壁姬': '這紙……能做出很好的紙人。謝謝。', '酒吞童子': '哈哈！今晚陪我喝到天亮！', '綿津見': '珊瑚……海的心意，我收下了。' };
  const aff = n => ((S().yaff || {})[n]) || 0, lvOf = v => v >= 30 ? 3 : v >= 15 ? 2 : v >= 5 ? 1 : 0, gifts = () => (S().ygift = S().ygift || {});
  const res = () => Y.residents();
  function addAff(n, v) { const a = S().yaff = S().yaff || {}, l0 = lvOf(a[n] || 0); a[n] = (a[n] || 0) + v; G.SAVE.markDirty(); const l1 = lvOf(a[n]);
    if (l1 > l0) { G.UI.banner(n + '　好感 Lv' + l1, l1 === 1 ? '戰鬥中有機會出手相助' : l1 === 2 ? '收到專屬勾玉，助戰機率提高' : '助戰機率再提高'); if (l1 >= 2) gem(n); } }
  /* 專屬勾玉 */
  function gem(n) { const M = G.MAGA, own = S().ygem = S().ygem || {}; if (own[n] || !M || !M.rollGem || !M.give) return; let g = null;
    try { g = M.rollGem(Math.max(30, rd().lv || 1), { boss: 1 }); g.k = GEM[n]; g.q = Math.max(4, g.q); g.own = n; } catch (e) { return; }
    own[n] = 1; G.SAVE.markDirty(); M.give(g); G.UI.toast(n + '的專屬勾玉：' + ((M.K && M.K[g.k] && M.K[g.k][1]) || '') + '之玉'); }
  /* ---------- 禮物掉落 ---------- */
  (function hk() { const R = G.RPG; if (!R || !R.onKill) return G.WAIT(hk, 80); const k0 = R.onKill; R.onKill = function (e) { const r = k0.apply(this, arguments); try { drop(e); } catch (x) {} return r; }; })();
  function chOf(id) { const d = G.D.scenes[id] || {}; if (d.ch) return d.ch; const m = /^W_R(\d\d)_/.exec(id); return m ? +m[1] : 0; }
  function drop(e) { if (!e || e.train) return; const c = chOf(SC.id); if (!c) return; const r = res().find(q => q[3] === c); if (!r) return;
    const p = e.bb || e.boss ? 0.5 : e.elite ? 0.12 : 0.02; if (Math.random() >= p) return; const g = gifts(); g[r[0]] = (g[r[0]] || 0) + 1; G.SAVE.markDirty(); G.UI.toast('獲得禮物：' + GIFT[r[0]] + '（' + r[0] + '喜歡的東西）'); }
  /* ---------- 村長 ---------- */
  const MN = { iron: '鐵砂', bone: '妖骨', cloth: '靈布', jade: '勾玉原石', ember: '鬼火炭' };
  const chiefT = () => (G.YAFF && G.YAFF.chiefX ? G.YAFF.chiefX(chief) : chief());   /* r3.500.0：村長選單可加項（295：東邊的深谷）*/
  function chief() { const rs = res(); if (!rs.length) return G.DLG.start(G.LN('143_yaff.1'));
    G.DLG.start([...G.LN('143_yaff.2'), { choice: [{ label: '送禮與好感', then: [{ do: () => G.STORY.later(1, page) }] }, { label: '離開', then: [] }] }]); }
  /* r3.275.0：村長頁（對話選「送禮與好感」打開）：左住民清單、右好感與禮物 */
  const NEED = [5, 15, 30], EFF = ['戰鬥中有機會出手相助', '收到專屬勾玉，助戰機率提高', '助戰機率再提高'];
  let SEL = 0;
  function page() { const IP = G.INKP; if (!res().length) return;   /* r3.827.0：水墨頁 */
    IP.open({ icon: 'partner', title: '送禮', host: 'tengu_elder', pine: false, stat: () => ['錢', String(rd().gold || 0)], draw(a) { const C = IP.C, z = a.z, { lw, rx, rw, hy } = IP.cols(a), M = G.MENU, rs = res(), g = gifts(); if (!rs.length) return; SEL = Math.min(SEL, rs.length - 1);
      const r = rs[SEL], v = aff(r[0]), lv = lvOf(v), n = g[r[0]] || 0, id = (G.BOSS && Object.keys(G.BOSS.DEF).find(k => G.BOSS.DEF[k].name === r[0])) || r[0];
      IP.art(IP.boss(id, r[0]), a.x + lw + 2 * z, a.y + 34 * z, rx - a.x - lw - 10 * z, a.h - 32 * z);
      const top = IP.head('村子的住民', a.x, hy, lw); IP.list('inkya', a.x, top, lw, a.bot - top - 14 * z, rs.map(q => { const m = g[q[0]] || 0; return { n: q[0], tag: (m ? '禮 ×' + m + '　' : '') + 'Lv ' + lvOf(aff(q[0])), tagc: m ? C.up : C.sub }; }), SEL, i => { SEL = i; });
      const bh = IP.BH(), by = a.bot - bh - 4 * z, rows = [['好感', lv >= 3 ? v + '（最高）' : v + '　下一級還差 ' + (NEED[lv] - v)], ['喜歡的東西', GIFT[r[0]]], ['身上的禮物', '×' + n, n ? C.up : C.dim], ['兌換一份', '錢 ' + (rd().lv || 1) * 20 + '、同種素材 ×5']];
      let y = IP.name(r[0], rx, a.y + 22 * z, rw, '好感 Lv ' + lv, 21); const rh = Math.min(IP.rh() + 2 * z, (by - y - 22 * z) / 7.6); for (const [l, t, c] of rows) y = IP.row(l, t, rx, y, rw, rh, c);
      y += 6 * z; IP.txt('好感效果', rx, y + 9 * z, 13, C.red, 'left', 900); y += 19 * z; EFF.forEach((t, i) => { const ok = lv > i; IP.dia(rx + 5 * z, y + rh * .45, 3.4 * z, ok ? C.up : 'rgba(150,110,80,.5)'); IP.txt('Lv ' + (i + 1), rx + 13 * z, y + rh * .45 + 1, 12, ok ? C.up : C.sub); const tx = rx + 18 * z + IP.wid('Lv 0', 12, 700); IP.fit(t, tx, y + rh * .45 + 1, rx + rw - tx, 12, ok ? C.up : C.sub, 'left', 700, 8); y += rh * .92; });
      const bw = (rw - 8 * z) / 2; IP.btn(rx, by, bw, bh, '兌換禮物', () => trade(r), 'sub'); IP.btn(rx + bw + 8 * z, by, bw, bh, '送禮', () => { if (!n) return G.UI.toast('身上沒有他喜歡的東西'); M.close(); G.STORY.later(1, () => give(r, () => G.STORY.later(1, page))); }, n ? 'main' : 'off'); } }); }
  function give(r, cb) { const g = gifts(); if (!(g[r[0]] > 0)) return cb && cb(); g[r[0]]--; addAff(r[0], 3); G.DLG.start([say('soma', '這是給你的，' + GIFT[r[0]] + '。'), say(r[0], THX[r[0]])], cb); }
  function trade(r) { const d = rd(), cost = (d.lv || 1) * 20, k = Object.keys(MN).find(q => (d.mats[q] || 0) >= 5);
    if (!k) return G.UI.toast('需要同一種素材 ×5'); if ((d.gold || 0) < cost) return G.UI.toast('錢不夠（需要 ' + cost + '）');
    d.mats[k] -= 5; d.gold -= cost; const g = gifts(); g[r[0]] = (g[r[0]] || 0) + 1; G.SAVE.markDirty(); G.UI.toast('用 ' + MN[k] + ' ×5＋錢 ' + cost + ' 換到 ' + GIFT[r[0]]); }
  /* r3.306.5：天狗長者本人就能對話（送禮與好感），不再另放地上的圈；找不到長者時才放圈 */
  function chiefMark() { if (SC.id !== VIL || !G.HUB || !res().length) return;
    if (G.BOSS && G.BOSS.enc) { if (G.HUB.marks.some(m => m.id === 'ychief')) G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'ychief'); return; }   /* r3.363.0：頭目戰中不放送禮名牌 */
    const el = G.NPC.find(n => n.name === '天狗長者' && n.x > -900);
    if (el) { if (el.ferTalk !== chiefT) { el.fer = 1; el.ferTalk = chiefT; el.hold = true; } if (el.onTalk !== chiefT) el.onTalk = chiefT;   /* fer＋ferTalk：67_cast 同步時不會清掉 */ if (G.HUB.marks.some(m => m.id === 'ychief')) G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'ychief'); return; }
    if (G.HUB.marks.some(m => m.id === 'ychief')) return; const d = SC.def, c = (d.nodes || {}).center || d.start || [836, 600];
    const p = (SC.snap && SC.snap(c[0] - 160, c[1] + 40, 'open', 300)) || c; G.HUB.marks.push({ id: 'ychief', q: 1, x: p[0], y: p[1], label: '村長・禮物與好感', kind: 'look', main: false, run: chief }); }
  /* ---------- 戰鬥助戰 ---------- */
  let cdT = 0;
  const CH = [0, 0.08, 0.15, 0.25];
  /* 已經在場上的不再來支援：鎌鼬之羽叫出來的三兄弟、正在打的同一位頭目 */
  const here = id => { const e = G.BOSS && G.BOSS.enc; return !!(id === 'kama' && G.FEATHER && G.FEATHER.state()) || !!(e && !e.done && e.id === id); };
  function tryAssist(boss) { if (G.t < cdT || SC.id === VIL || !Y.spawnAlly || (Y.ally && Y.ally())) return; const L = res().filter(r => lvOf(aff(r[0])) >= 1 && !here(r[2])).sort((a, b) => aff(b[0]) - aff(a[0])); if (!L.length) return;
    const r = L.find(q => Math.random() < CH[lvOf(aff(q[0]))]); cdT = G.t + (boss ? 3600 : 1800); if (!r) return; cdT = G.t + 10800;
    Promise.resolve(G.BOSS.load(r[2])).then(() => { if (!here(r[2]) && Y.spawnAlly(r, H.x - (H.face || 1) * 90, H.y + 10, 1, 1800)) G.UI.banner(r[0] + '趕來助陣！', '好感 Lv' + lvOf(aff(r[0])) + '・30 秒'); }, () => 0); }
  (function hkB() { const B = G.BOSS; if (!B || !B.start) return G.WAIT(hkB, 80); const bs0 = B.start; B.start = function () { const enc = bs0.apply(this, arguments); if (enc && !enc.wb2 && !(enc.name || '').includes('失控')) G.STORY.later(120, () => { if (B.enc === enc && !(enc.name || '').includes('失控')) tryAssist(1); }); return enc; }; })();
  (function hkS() { if (!G.STORY || !G.STORY.step) return G.WAIT(hkS, 80); const st0 = G.STORY.step.bind(G.STORY); let tk = 0; G.STORY.step = function () { st0(); if (++tk % 60) return;
      chiefMark(); if (G.mode !== 'play' || (SC.def && SC.def.safe)) return; const n = G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !e.train && Math.hypot(e.x - H.x, e.y - H.y) < 420).length; if (n >= 4) tryAssist(0); }; })();
  G.YAFF = { aff, lvOf, addAff, GIFT, gem, chief, tryAssist, gifts, page };
}));

/* ■ 294_yokai_more
 * 說明    : ・頭目對話改成選單：聊聊／最近有什麼麻煩嗎？／（好感 Lv3）說說以前的事／離開。
 *             「麻煩」＝這位頭目的委託（66：清精英）或事件（142：失控、找東西、追世界頭目），有進行中的委託就顯示進度／回報。
 *             進村時隨機跳出的頭目事件只留「外敵來襲」（整村的事）；其餘改由玩家問了才開始。
 *           ・結局之後：頭目「聊聊」依結局（真結局／無名的守護者／暴雨／打碎寶珠）換台詞；三位長者也是。
 *           ・結局之後：人類開始來村裡（行商、挑夫、來參拜的老爺爺），台詞依結局。
 *           ・好感 Lv3：每位頭目一段「以前的事」，看完頭上泡泡多一句常駐台詞。
 *           ・頭目之間的對話：村裡同時有兩位頭目時，不定時用頭上泡泡聊幾句（每組一段；結局後另有幾組）。
 *           ・兩岸城 ↔ 妖怪村：兩岸城東邊路口直接走過去切圖（跟神社一樣）；妖怪村解鎖（有頭目入住）前走不過去。原本的「往妖怪村」字牌收起。
 * 旗標    : ylv3_<頭目>、yduo_<組>
 * 依賴    : 66_lines（妖怪村交談 near）、142_yvent（G.YVENT ramp／find／hunt、S().yev.cd）、143_yaff（G.YAFF.aff／lvOf）、58_forge（村民 LIVE：say／sayT／lines）、
 *           20_npc（NPCOVR、AMB.add）、52_hub（yokai_path）、65_maps（從妖怪村回城的落點）
 */
G.MOD(2760, '294_yokai_more', (function () {
  'use strict';
  const SC = G.SC, F = G.FN.flags, S = G.FN.save, VIL = 'T_yokai';
  const say = G.FN.say, nar = G.FN.nar;
  const rnd = G.FN.pick;
  const clear = () => !!(F().gameClear || F().ending);
  const endK = () => { const f = F(); return f.ending === 'storm' ? (f.endBreak ? 'break' : 'storm') : f.ending === 'true' ? 'true' : 'nameless'; };
  const EI = () => ['true', 'nameless', 'storm', 'break'].indexOf(endK());
  const BOSS = ['鎌鼬長兄', '河童大將', '九尾', '雷獸', '須佐之男', '長壁姬', '酒吞童子', '綿津見'];

  /* ============================ 台詞 ============================ */
  const GREET = { 鎌鼬長兄: '……人類。巡山回來了？', 河童大將: '喔！恩人！', 九尾: '來了啊。', 雷獸: '（雷獸的尾巴劈啪響了一下，朝你走過來）', 須佐之男: '嗯。', 長壁姬: '……妾身在聽。', 酒吞童子: '哈！來喝一杯？', 綿津見: '潮來了，你也來了。' };
  /* 結局後的聊聊：[真結局, 無名, 暴雨, 打碎寶珠] 各兩句 */
  const ENDC = G.DATA['294_yokai_more'].ENDC;
  /* 好感 Lv3：以前的事（r3.501.0：改白話、加長；不再出現「第幾章」；依當時的抉擇換說法） */
  const CHO = k => { try { return G.QST.choice ? G.QST.choice(k) : null; } catch (e) { return null; } };
  const PAST = {
    鎌鼬長兄: () => G.LN('294_yokai_more.1'),
    河童大將: () => G.LN('294_yokai_more.2'),
    九尾: () => G.LN('294_yokai_more.3'),
    雷獸: () => G.LN('294_yokai_more.4'),
    須佐之男: () => { const ok = CHO('c6_confess') === 'confess'; return [...G.LN('294_yokai_more.5'),
      ...(ok ? G.LN('294_yokai_more.7')
        : G.LN('294_yokai_more.8')),
      ...G.LN('294_yokai_more.6')]; },
    長壁姬: () => G.LN('294_yokai_more.9'),
    酒吞童子: () => G.LN('294_yokai_more.10'),
    綿津見: () => { const gave = CHO('c10_tide') === 'offer'; return [...G.LN('294_yokai_more.11'),
      ...(gave ? G.LN('294_yokai_more.13')
        : G.LN('294_yokai_more.14')),
      ...G.LN('294_yokai_more.12')]; } };
  const PAST_AFTER = { 鎌鼬長兄: '三弟的藥，是還給一個姑娘的。', 河童大將: '要長命一點！還要比一百年！', 九尾: '灰色的那條尾巴，顏色淡了一點。', 雷獸: '……（尾巴輕輕地響了一聲）', 須佐之男: '下一次，先問。', 長壁姬: '你的那一頁，要寫得很長。', 酒吞童子: '鬼族的里，不問你以前是什麼！', 綿津見: '潮來了，你也來了。' };
  /* 頭目之間：[甲的編號, 乙的編號, 台詞[[誰的編號, 句]...], 條件] */
  const DUO = [
    ['kyubi', 'shuten', [['shuten', '狐狸！喝一杯！'], ['kyubi', '妾身不喝鬼的酒。上次喝完，尾巴打結了三天。'], ['shuten', '哈哈！那是你酒量差！'], ['kyubi', '……是你在酒裡放了辣椒。']]],
    ['susanoo', 'watatsumi', [['susanoo', '海還是這麼吵。'], ['watatsumi', '你以前管過海，你知道的。'], ['susanoo', '……管不住。所以我去陸上了。'], ['watatsumi', '你是逃走的。'], ['susanoo', '……嗯。']]],
    ['raiju', 'kyubi', [['kyubi', '雷獸，別在妾身的尾巴旁邊睡。'], ['raiju', '……（劈啪）'], ['kyubi', '……你看，又炸毛了。'], ['raiju', '……（把頭埋進尾巴裡，睡著了）']]],
    ['osakabe', 'susanoo', [['osakabe', '古約的第七頁，妾身補好了。'], ['susanoo', '……寫了什麼？'], ['osakabe', '寫了你斬八岐那天，哭了。'], ['susanoo', '……沒有。'], ['osakabe', '妾身看到了。']]],
    ['shuten', 'susanoo', [['shuten', '大英雄！比一場！'], ['susanoo', '你醉了。'], ['shuten', '醉了才公平！'], ['susanoo', '……來。']]],
    ['watatsumi', 'kyubi', [['watatsumi', '今年的狐嫁，要走海邊的路嗎？'], ['kyubi', '海邊的風，會把狐火吹熄。'], ['watatsumi', '那我讓潮退一點。'], ['kyubi', '……多謝。']]],
    ['osakabe', 'shuten', [['shuten', '紙姬！借本書！'], ['osakabe', '上次借的那本，還沾著酒。'], ['shuten', '那是……香味！書會更好看！'], ['osakabe', '……不借。']]],
    ['kappa_general', 'kamaitachi', [['kappa_general', '長兄！來相撲！'], ['kamaitachi', '……我沒有腰。'], ['kappa_general', '那就讓三弟來！'], ['kamaitachi', '三弟會把你的皿颳花。']]],
    ['raiju', 'watatsumi', [['watatsumi', '雷落在海上，會變成很漂亮的光。'], ['raiju', '……（尾巴劈啪，抬頭看著綿津見）'], ['watatsumi', '……下次打雷，我帶你去看。']]],
    /* 結局後 */
    ['kyubi', 'shuten', [['shuten', '人類的行商，帶來了城裡的酒！'], ['kyubi', '你又要喝到尾巴打結了。'], ['shuten', '我沒有尾巴！'], ['kyubi', '……妾身說的是妾身的。']], () => clear()],
    ['susanoo', 'osakabe', [['susanoo', '那個巫女的事，你寫進去了嗎？'], ['osakabe', '寫了。寫在最前面。'], ['susanoo', '……很好。']], () => clear()],
    ['watatsumi', 'raiju', [['watatsumi', '雨停了嗎？'], ['raiju', '……（朝天空看了很久）'], ['watatsumi', '……還沒啊。'], ['watatsumi', '那就再等等。']], () => clear() && endK() === 'storm']];
  /* 結局後：人類來村裡 */
  const HUM = G.DATA['294_yokai_more'].HUM;
  const ELD = { 河童長者: ['河，現在三份力量一起流著。', '神社的巫女……河會記得她。', '雨不停，河就漲。老夫天天巡堤。', '散到河裡的力量，小河童們在數。'],
    狐族長者: ['狐族的燈，今年點得特別多。', '狐族會記得那位巫女。', '暴雨裡，狐火更要亮。', '寶珠碎了，契約也少了。……挺好。'],
    天狗長者: ['天上乾淨了。星星一顆都沒少。', '神社的那位巫女，天狗從天上看得見。', '雷都往山頂去了。雷獸很辛苦。', '散到天上的，颯那孩子會去找。'] };

  /* ============================ 頭目對話選單 ============================ */
  const lvOf = n => { const Y = G.YAFF; return Y ? Y.lvOf(Y.aff(n)) : 0; };
  /* 攔截 66 的 ytalk：只取台詞或只取選單 */
  function capture(run0) { const D = G.DLG, s0 = D.start; let cap = null; D.start = function (L) { cap = L; }; try { run0(); } catch (e) {} finally { D.start = s0; } return cap || []; }
  const noCh = L => L.filter(l => !(l && l.choice)), onlyCh = L => L.find(l => l && l.choice) || null;
  const later = f => ({ do: () => G.STORY.later(4, f) });
  function chat(n, run0) { if (clear() && ENDC[n] && Math.random() < 0.6) { G.DLG.start(ENDC[n][EI()].map(t => /^（/.test(t) ? nar(t) : say(n, t))); return; } const L = noCh(capture(run0)); G.DLG.start(L.length ? L : [say(n, '……')]); }
  /* 只讓這位頭目觸發 142 的事件：其他頭目的冷卻先暫時拉滿，跑完還原 */
  function solo(n, kind) { const Y = G.YVENT; if (!Y || !Y[kind]) return false; const cd = ((S().yev = S().yev || { cd: {} }).cd = S().yev.cd || {}), keep = {};
    for (const b of BOSS) if (b !== n) { const k = kind + '_' + b; keep[k] = cd[k]; cd[k] = Date.now() + 9e9; }
    let ok = false; try { ok = !!Y[kind](); } catch (e) {} for (const k in keep) { if (keep[k] === undefined) delete cd[k]; else cd[k] = keep[k]; } return ok; }
  function trouble(n, run0) { const ch = onlyCh(capture(run0));
    if (ch && ch.choice.some(c => /委託進度|回報委託/.test(c.label))) { G.DLG.start([say(n, '上次託你的事……')].concat([ch])); return; }
    const opts = [];
    if (ch) opts.push(() => { G.DLG.start([say(n, '正好，有件事想拜託你。')].concat([ch])); return true; });
    opts.push(() => solo(n, 'find'), () => solo(n, 'ramp'), () => solo(n, 'hunt'));
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    for (const f of opts) if (f()) return;
    G.DLG.start([say(n, rnd(['最近很平靜。……難得的平靜。', '沒什麼事。你來坐坐就好。', '今天沒有。明天再來問吧。']))]); }
  function past(n) { const f = F(), k = 'ylv3_' + n; G.DLG.start(PAST[n](), () => { if (!f[k]) { f[k] = 1; G.SAVE.markDirty(); G.UI.toast(n + '：好感劇情「以前的事」'); addPastLine(); } }); }
  function menu(n, run0) { const o = [{ label: '聊聊', then: [later(() => chat(n, run0))] }, { label: '最近有什麼麻煩嗎？', then: [later(() => trouble(n, run0))] }];
    if (PAST[n] && lvOf(n) >= 3) o.push({ label: F()['ylv3_' + n] ? '再聽一次以前的事' : '說說以前的事', then: [later(() => past(n))] });
    try { if (G.YMX && G.YMX[n]) o.push(...(G.YMX[n]() || [])); } catch (e) {}   /* r3.758.0：其他檔可替頭目選單加項目 */
    o.push({ label: '離開', then: [] });
    const g = GREET[n] || '……'; G.DLG.start([/^（/.test(g) ? nar(g) : say(n, g), { choice: o }]); }
  (function hk() { if (!G.STORY || !G.STORY.step || !G.UI) return G.WAIT(hk, 100); const s0 = G.STORY.step.bind(G.STORY);
    G.STORY.step = function () { s0(); try { const nr = G.UI.near; if (SC.id !== VIL || !nr || nr._ym || !nr.run || nr.kind !== 'talk') return; const n = BOSS.find(b => String(nr.label || '').indexOf(b) === 0); if (!n) return;
        const r0 = nr.run; nr._ym = 1; nr.run = () => menu(n, r0); } catch (e) {} }; })();
  /* 好感劇情看完：頭上泡泡多一句 */
  function addPastLine() { for (const o of G.NPC) { if (!o || !o.lines || !BOSS.includes(o.name) || !F()['ylv3_' + o.name]) continue; const t = PAST_AFTER[o.name]; if (t && !o.lines.includes(t)) o.lines.push(t); } }

  /* ============================ 結局後：長者、人類訪客 ============================ */
  (function ov() { if (!G.AMB) return G.WAIT(ov, 200); const prev = G.NPCOVR; G.NPCOVR = function (n, sid) { const r = prev ? prev(n, sid) : null; if (r) return r;
      if (sid !== VIL || !clear() || !n || !ELD[n.name] || Math.random() < 0.4) return null; return [say(n.name, ELD[n.name][EI()])]; }; })();
  function humans() { if (!clear() || !G.AMB || !G.AMB.add) return; const mine = G.NPC.filter(o => o && o._yhum); if (mine.length) return;
    for (const [u, nm, at, L] of HUM) { const p = (SC.snap && SC.snap(at[0], at[1], 'walk', 200)) || at; let i = 0;
      G.AMB.add(u, p[0], p[1], { name: nm, R: 120, own: 1, onTalk: () => { const A = L[EI()]; G.DLG.start([say(nm, A[(i++) % A.length])]); } }).then(o => { if (o && SC.id === VIL) o._yhum = 1; else if (o) G.AMB.remove(o); }).catch(() => {}); } }

  /* ============================ 頭目之間的對話（頭上泡泡） ============================ */
  let duo = null, duoT = 0;
  const res = id => G.NPC.find(o => o && G.ID.ofN(o) === id && o.u && o.lines && !o._yh && o.hx !== undefined);
  function duoStep() { if (SC.id !== VIL || G.DLG.active() || G.mode !== 'play' || (G.YVENT && G.YVENT.cur && G.YVENT.cur())) { if (duo) duo = null; return; }
    if (duo) { const a = res(duo.p[0]), b = res(duo.p[1]); if (!a || !b) { duo = null; return; } a._duo = b._duo = G.t + 240;   /* 說完才各自走開 */
      if (duo.go) { if (Math.hypot(a.x - b.x, (a.y - b.y) * 1.5) < 105 || --duo.go <= 0) { duo.go = 0; a._tg = b._tg = null; a.face = Math.sign(b.x - a.x) || a.face; b.face = Math.sign(a.x - b.x) || b.face; duo.t = 6; } return; }
      if (--duo.t > 0) return; const o = duo.L[duo.i][0] === duo.p[0] ? a : b; o.say = duo.L[duo.i][1]; o.sayT = 170; duo.i++; duo.t = 52; if (duo.i >= duo.L.length) { a._duo = b._duo = 0; duo = null; } return; }
    if (++duoT < 450) return; duoT = 0;
    const H = G.H, near = o => o && Math.abs(o.x - H.x) < 560, T = G.TEXT, more = T && T.L && T.fit ? T.L.c.filter(r => r[1].includes(VIL) && T.fit(r, 1)).map(r => { const q = r[0].map(x => x.replace(/^@/, '').split('|')[0]); return [q[0], q[1], r[7].map(([w, t]) => [q[w], t])]; }) : [];   /* r3.885.0：加上「閒聊」檔裡住在這裡的人的對話（看天氣、早晚、進度） */
    const C = DUO.map((d, i) => [d, i]).concat(more.map(d => [d, 'c' + d[2][0][1].slice(0, 6)])).filter(([d]) => (!d[3] || d[3]()) && res(d[0]) && res(d[1]) && (near(res(d[0])) || near(res(d[1]))) && Math.hypot(H.x - res(d[1]).x, H.y - res(d[1]).y) > 120);
    if (!C.length) return; const fresh = C.filter(([, i]) => !F()['yduo_' + i]), [d, i] = rnd(fresh.length ? fresh : C); F()['yduo_' + i] = 1; G.SAVE.markDirty();
    const a = res(d[0]), b = res(d[1]), sd = b.x < a.x ? -1 : 1; let P = null; if (G.NAVF && G.NAVF.path) for (const k of [sd, -sd]) { const q = SC.snap && SC.snap(a.x + k * 78, a.y + 4, 'walk', 50); if (q && (P = G.NAVF.path(b.x, b.y, q[0], q[1]))) break; }   /* r3.885.0：乙走到甲旁邊才開口（原本隔著半個村子對話） */
    a._tg = null; a._tp = null; if (P && P.length) { b._tp = P.slice(); b._tg = b._tp.shift(); }
    duo = { L: d[2], p: [d[0], d[1]], i: 0, t: 1, go: P && P.length ? 260 : 0 }; }
  setInterval(() => { try { duoStep(); } catch (e) {} }, 1000 / 60 * 4);   /* 每 4 格一次：約 3.5 秒一句、40 秒找一組 */

  /* ============================ 兩岸城 ↔ 妖怪村：走過去切圖 ============================ */
  const unlocked = () => { const f = F(); return Object.keys(f).some(k => /^yv_/.test(k) && f[k]); };
  const PT = { id: 'yokai_walk', to: VIL, line: [[1662, 588], [1662, 668]], arrival: [90, 610] };
  let tip = 0;
  setInterval(() => { try { if (SC.trans) return; const d = SC.def; if (!d) return;
      if (SC.id === 'hub_city') { const P = d.portals = d.portals || [], has = P.find(p => p.id === PT.id), ok = unlocked();
        if (ok && !has) P.push(Object.assign({}, PT)); else if (!ok && has) d.portals = P.filter(p => p !== has);
        const m = (G.HUB && G.HUB.marks || []).find(k => k.id === 'yokai_path'); if (m && m.x > -999) { m._yx = m.x; m.x = -9999; }
        if (!ok && G.H.x > 1630 && G.mode === 'play' && Date.now() - tip > 8000) { tip = Date.now(); G.UI.toast('東邊的林間小路……還不知道通往哪裡'); } }
      if (SC.id === VIL) { humans(); addPastLine(); } } catch (e) {} }, 400);

  G.YOKAIMORE = { menu, ENDC, PAST, DUO, HUM, unlocked, endK };
}));
