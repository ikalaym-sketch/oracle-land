/* ==========================================================================
 * 檔案    : js/413_tk_ui.js
 * 版本    : r3.859.0  (2026-12-28)　天下爭霸：三女神拆成三名武將、半身像換大圖、頭像方向、大型武將合戰大小、研究數量照研究所等級、談判重做（可要地、要名物）
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.837.0  (2026-12-24)　天下爭霸招式重做：普攻62種三段連段、招式283招16池三級變化、玩家電腦敵將同招；頭目不走劇情機關；每招自己的卡面
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.833.0  (2026-12-23)　天下爭霸：全武將招式特效、切換武將蒼真留場、蒼真換武器、出征統一、布陣站定、頭目走到前線；特效計數卡死修正；上色改走顯示卡
 * 說明    : 天下爭霸——第 1 批畫面與操作。
 *           選勢力（22 家卡片、讀檔）→ 天下圖 ⇄ 區域圖；頂列（年月日、5 種資源、系統）；指令列（內政、人事、外交、軍事、出征、結束回合）；
 *           據點資訊卡（左下）；面板：領地一覽、城（4 項開發、建築格、本丸、城主、委任）、據點（產出建物、據點等級、升分城）、選武將、選建物、武將一覽、系統（存讀檔、回首頁）。
 *           外交、軍事、出征第 2 批才開放（點了提示）。
 *           操作：點一下＝選取／執行（放開時才算，拖過就不算）；拖曳＝平移地圖或捲動清單；滾輪、雙指＝縮放地圖；Esc＝關面板／回上一層。
 *           按鈕採「每格重建」：畫的同時登記，點擊時找最上層命中；面板開著時底下的按鈕不登記（不會點穿）。
 * 依賴    : 400–404、402_tk_map（TK.MAP）、00_core（G.txt、G.rr）、04_ui（G.UI.toast）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, U = TK.UI = {}, M = TK.MAP, V = U.V = { scr: 'sel', reg: null, site: null, pnl: null, sc: 0 };
  const K = TK.KIT, C = {};   // 目前字色：地圖／漆黑上用 K.L，和紙面板裡用 K.P（frame 切換）
  function setPal(q) { C.ink = q.ink; C.sub = q.sub; C.gold = q.acc; C.dim = q.dim; C.red = q.ng; C.ok = q.ok; C.row = q.row; C.row2 = q.row2; C.line = q.line; }
  setPal(K.L); const WOOD = '#2a1a0c';
  const BODY = ['統', '武', '智', '政', '魅'];
  let B = [], reg = true; U._hits = () => B;   /* tools/check_ui.js 用：這一格登記的點擊區 */ const ptr = new Map(); let pinch = null, maxSc = 0;
  const ctx = () => G.ctx, S = () => TK.S, D = () => TK.D, pf = () => TK.S.pf;
  const toast = t => G.UI.toast(t);
  const res = r => (r === true ? true : (toast(r), false));

  /* ---------- 小工具 ---------- */
  function box(x, y, w, h, fill, line, r) { const c = ctx(); c.fillStyle = fill; G.rr(x, y, w, h, r || 4); c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, r || 4); c.stroke(); } }
  const BTN_MAX = 180;   /* 按鈕最大寬度：超過就置中縮到 180（o.wide 可例外） */
  function btn(x, y, w, h, label, f, o) { o = o || {}; if (w > BTN_MAX && !o.wide) { x += (w - BTN_MAX) / 2; w = BTN_MAX; } const off = !!o.off, sk = o.sk, im = sk ? sk + (o.on ? '_p' : off ? '_off' : '_n') : off ? 'ui_btn_wood_off' : (o.on || o.main) ? 'ui_btn_wood_sel' : 'ui_btn_wood_n';   /* o.sk＝換一套三態底圖（例：nego_mat） */   /* 木札按鈕（一般／選中／停用） */
    const nu = !sk && TK.U2 && TK.U2.meta && TK.U2.img('u2_btn_sub_n');   /* r3.826：舊版面的按鈕也換成新圖（主鍵深藍、次鍵和紙、選中＝深藍） */
    const pr = nu && !off && V.press && V.press.x >= x && V.press.x <= x + w && V.press.y >= y && V.press.y <= y + h; if (nu) TK.U2.draw(off ? (o.main ? 'u2_btn_main_off' : 'u2_btn_sub_off') : (o.main || o.on) ? (pr ? 'u2_btn_main_p' : 'u2_btn_main_n') : pr ? 'u2_btn_sub_p' : 'u2_btn_sub_n', x, y, w, h); else if (!K.h3(im, x, y, w, h)) box(x, y, w, h, off ? '#8a8378' : o.on || o.main ? '#e8b860' : '#d9a868', '#6a4a20', o.r);
    const s = o.fs || 11, ic = o.icon && h >= 20 ? Math.min(h - 6, 20) : 0; if (ic) K.icon(o.icon, x + 10 + ic / 2, y + h / 2, ic);
    let fz = s; { const c = ctx(), aw = w - 14 - ic; c.font = `900 ${fz * G.FS()}px ${G.FONT}`; const tw0 = c.measureText(label).width; if (tw0 > aw) fz = Math.max(9, Math.floor(fz * aw / tw0 * 10) / 10); }   /* 字放不下先縮字（最小 9），還不夠才截 */
    G.txt(fit(label, w - 14 - ic, fz), x + w / 2 + ic / 2, y + h / 2 + 1, fz, nu ? (off ? '#8a8270' : (o.main || o.on) ? '#f6ecd6' : '#2a1a10') : sk && o.on ? '#f0d896' : off ? '#4a4a48' : WOOD, 'center', nu ? G.FONT_S : G.FONT, 900);
    if (reg && f) B.push({ x, y, w, h, t: label, b: 1, f: off && !o.offTap ? (o.why ? () => toast(o.why) : null) : f }); }
  function hit(p, b) { return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; }
  function clip(x, y, w, h, fn) { const c = ctx(); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); try { fn(); } finally { c.restore(); } }
  function fit(t, w, s) { const c = ctx(); c.font = `700 ${s * G.FS()}px ${G.FONT}`; if (c.measureText(t).width <= w) return t; while (t.length > 1 && c.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
  const fname = f => (f ? D().FB[f].n : '野怪');
  const regName = r => D().R[r].n;
  const ownTxt = r => { const o = TK.regOwner(r); return o ? fname(o) + '領' : D().RS[r].every(i => !S().X[i].o) ? '野怪占領' : '多方／未統一'; };

  U.open = function (scr) { U.histOn(); V.scr = scr; V.pnl = null; V.sc = 0; if (scr === 'sel') { V.pick = null; V.selCam = null; V.selIn = 0; V.selP = null; V.saves = ['auto', 1, 2, 3].map(k => [k, TK.peek(k)]); } if (scr === 'world') goWorld(); };
  function panel(p) { V.pnl = p; V.sc = 0; }
  function goRegion(r, site, from) { V.scr = 'region'; V.reg = r; V.site = site || null; V.wsel = null; V.army = null; V.pnl = null; const s = site && D().S[site], a = from && M.arrival(r, from); M.focus(s ? [s.xy] : a ? [a] : D().RS[r].map(id => D().S[id].xy)); }   // 從相鄰區過來：鏡頭對準回程口內側的落點
  function goWorld(r) { V.scr = 'world'; V.site = null; V.army = null; V.wsel = null; const xy = D().R[r || D().S[S().F[pf()].capId].r].xy; M.focus([xy], 1.6); }

  /* 給其他畫面檔（416）用的元件 */
  /* 資源顯示（天下圖頂列、城內頂列共用）：上色圓底＋圖示＋「金」字＋數字（＋收支） */
  const RCOL = { gold: '#e0b23a', food: '#9cc25a', wood: '#b07a45', stone: '#a9a9b4', iron: '#7f9bc0' }, RICO = { gold: 'icon_gold', food: 'icon_food', wood: 'icon_wood', stone: 'icon_stone', iron: 'icon_iron' };
  function resChip(r, x, cy, v, d, cmp) { const c = ctx(); if (TK.U2 && TK.U2.draw('u2_res_' + r, x - 2, cy - 12, 24, 24)) {} else {   /* r3.826：資源改用新圖示 */ c.save(); c.beginPath(); c.arc(x + 10, cy, 10, 0, 7); c.fillStyle = RCOL[r]; c.fill(); c.lineWidth = 1.2; c.strokeStyle = 'rgba(255,240,200,.85)'; c.stroke(); c.restore();
    if (!K.icon(RICO[r], x + 10, cy, 15)) G.txt(TK.RN[r], x + 10, cy + 0.5, 11, '#2a1a0c', 'center', G.FONT_S, 900); }
    c.font = `900 ${12 * G.FS()}px ${G.FONT_S}`; const lw = cmp ? -3 : c.measureText(TK.RN[r]).width, vx = x + 24 + lw + 3, vt = v >= 10000 ? (Math.floor(v / 1000) / 10) + '萬' : String(Math.floor(v));   /* r3.825：cmp＝窄畫面，只留圖示＋數值 */   /* 數值接在字後面量寬，大字也不疊 */
    if (!cmp) G.txt(TK.RN[r], x + 24, cy + 0.5, 12, RCOL[r], 'left', G.FONT_S, 900); G.txt(vt, vx, cy + (d ? -5 : 0.5), 12, '#f6ecd6', 'left', G.FONT, 900);
    let vw = (c.font = `900 ${12 * G.FS()}px ${G.FONT}`, c.measureText(vt).width); if (d) { const dt = (d > 0 ? '+' : '') + d; G.txt(dt, vx, cy + 8, 10, d > 0 ? '#a8d888' : '#e8806c', 'left', G.FONT, 900); c.font = `900 ${10 * G.FS()}px ${G.FONT}`; vw = Math.max(vw, c.measureText(dt).width); }
    return vx + vw - x; }
  U.ext = {}; U.goRegion = (...a) => goRegion(...a);   /* r3.826：435 領地一覽用 */ U.kit = { resChip: (...a) => resChip(...a), frame: (...a) => frame(...a), btn: (...a) => btn(...a), box: (...a) => box(...a), fit: (...a) => fit(...a), clip: (...a) => clip(...a), scrollBox: (...a) => scrollBox(...a), slider: (...a) => slider(...a), para: (...a) => para(...a), panel: q => panel(q), toast, res, C, reg: () => reg, push: o => { if (reg) B.push(o); }, setReg: v => { reg = v; }, sealBtn: (...a) => sealBtn(...a), secHead: (...a) => secHead(...a), back: () => closePanel(), maxSc: v => { maxSc = v; }, repTxt: e => repTxt(e) };
  U.step = function () { if (V.pnl && V.pnl.k === 'war' && TK.WAR) TK.WAR.step(); else clock(); };

  /* ======================= 時間：進行／暫停、速度、跳到下件事 =======================
   * V.run＝進行中；V.skip＝跳到下件事（不等，一路跑到有事為止，最多 60 天）。開著任何面板、地圖卡、打仗時，時間都停住。
   * 自動停（V.run 關掉）：接敵、敵軍來襲、來使、浪人來訪。其他事情寫在右側通知，不打斷。 */
  const SPD = [1, 2, 4];
  V.spd = (() => { try { return SPD.includes(+localStorage.getItem('tk_spd')) ? +localStorage.getItem('tk_spd') : 1; } catch (e) { return 1; } })();
  const setSpd = () => { V.spd = SPD[(SPD.indexOf(V.spd) + 1) % SPD.length]; try { localStorage.setItem('tk_spd', V.spd); } catch (e) { } };
  const held = () => !!(!S() || V.scr === 'sel' || V.pnl || V.more || V.site || V.wsel || (V.army && S().A.some(a => a.id === V.army)) || (S().pend || []).length || (TK.LIVE && TK.LIVE.on));
  const stopRun = () => { V.run = 0; V.skip = 0; };
  function toggleRun() { if ((S().pend || []).length && TK.WAR) { TK.WAR.next(); return; } if (V.skip) { V.skip = 0; V.run = 0; return; } V.run = V.run ? 0 : 1; V.ck = 0; if (V.run) { V.wsel = null; V.site = null; V.army = null; } }
  function skipRun() { if ((S().pend || []).length && TK.WAR) { TK.WAR.next(); return; } V.wsel = null; V.site = null; V.army = null; V.skip = 60; V.run = 0; V.ck = 0; }
  function clock() { if (!(V.run || V.skip) || held()) return; V.ck = (V.ck || 0) + 1; if (V.ck < (V.skip ? 3 : 60 / V.spd)) return; V.ck = 0; dayTick(); }
  U.clock = { run: toggleRun, skip: skipRun, tick: () => dayTick(), stop: stopRun, held, note: (t, o) => note(t, o) };
  /* 使者、訪才、探索隊到了：開對應的畫面（使者當天開始辦事，辦完再走回來） */
  function arrivals() { const q = TK.TRIP && TK.TRIP.wait(); if (q) { TK.TRIP.done(q); const h = S().H[q.d.t || ''], e = q.n;
      if (q.k === 'visit') { if (!h || h.dead || h.cap || h.f) { note((q.d.t || '') + (h && h.f === pf() ? ' 已經是我們的人' : ' 已經投靠別家'), { col: '#ffb0a0' }); return true; } if (h.at !== q.to) { note(e + ' 撲空，' + q.d.t + ' 已經離開' + M.siteName(q.to), { col: '#ffb0a0' }); if (TK.rnd() < 0.6) { TK.wildKnow(pf(), q.d.t); note('打聽到 ' + q.d.t + ' 去了' + M.siteName(h.at), { f: siteGo(h.at) }); } return true; } TK.NEGO.open('hire', { t: q.d.t, env: e, trip: 1 }); return true; }
      const g = q.d.g, a = q.d.act, ok = S().F[g] && S().F[g].alive ? TK.dipOk(pf(), g, a, q.d.arg) : fname(g) + '已經滅亡'; if (ok !== true) { note(e + ' 出使' + fname(g) + '：' + ok, { col: '#ffb0a0' }); return true; }
      if (a === 'meet' || a === 'sur' || (TK.DEAL && TK.DEAL.acts.includes(a))) { TK.NEGO.open('dip', { g, act: a, env: e, arg: q.d.arg, trip: 1, back: null }); return true; }
      const r = TK.dip(pf(), g, a, e, q.d.arg); if (r !== true && r !== false) { note(e + '：' + r, { col: '#ffb0a0' }); return true; } const okk = r === true, k = a + (okk ? '_ok' : '_ng'), lead = D().FB[g].lead, AN = { gift: '送禮', split: '離間', sur: '歸順' };
      if (!(TK.CL && TK.CL.scene && TK.CL.scene(a === 'split' && okk ? { f: g, L: e, R: lead, side: 'L', k, back: null } : { f: g, L: e, R: lead, pre: ['L', 'env'], v: { A: AN[a] || '' }, k, back: null }))) note(fname(g) + (okk ? '：同意了' : ' 拒絕了')); return true; }
    const x = TK.EXP && TK.EXP.arrived && TK.EXP.arrived(); if (x) { panel({ k: 'confirm', t: '探索隊到了' + M.siteName(x.tgt), sub: x.H.join('、') + '　' + TK.teams(x.tr) + ' 隊　' + (x.xp.m === 'trial' ? '試煉 Lv' + x.xp.lv : TK.EXP.PUR[x.xp.pur][0]), yes: '開始', no: '撤回', f: () => { V.pnl = null; TK.EXP.begin(x); }, nof: () => { TK.recall(x); V.pnl = null; } }); return true; } return false; }
  /* 右側通知：一則 5 秒，最多 5 則；點了去看那座城／那個人 */
  function note(t, o) { o = o || {}; const L = V.nt = V.nt || []; L.push(Object.assign({ t, t0: performance.now(), d: TK.day() }, o)); if (L.length > 5) L.shift(); }
  const siteGo = id => () => { stopRun(); goRegion(D().S[id].r, id); };
  function dayTick() { const s = S(), mine0 = new Set(TK.sitesOf(pf())); if (TK.INTEL && TK.INTEL.check()) { stopRun(); return; } const ev = TK.nextDay();
    if (!ev) { stopRun(); if (TK.INTEL && TK.INTEL.check()) return; if ((s.pend || []).length && TK.WAR) TK.WAR.next(); else toast('已到第 50 年，天下爭霸結束'); return; }
    let hit = 0; const f = s.F[pf()];
    if (s.d === 0) { TK.save('auto'); V._ec = 1; if (s.t % 3 === 0) { const m0 = V.mon && V.mon.pf === pf() ? V.mon.r : null; if (m0) { const d = ['gold', 'food'].map(r => [r, Math.round(f.res[r] - m0[r])]); note('上月　' + d.map(q => TK.RN[q[0]] + (q[1] >= 0 ? ' +' : ' ') + q[1].toLocaleString('en-US')).join('　'), { col: d.some(q => q[1] < 0) ? '#ffb0a0' : '#e8dcc0' }); } V.mon = { pf: pf(), r: Object.assign({}, f.res) }; }
      const lost = (s.LG || []).filter(e => e.k === 'store' && e.t === s.t - 1).reduce((a, e) => a + Object.values(e.lost || {}).reduce((x, y) => x + y, 0), 0); if (lost && !(s.lsN > s.t)) s.lsN = s.t + 9, note('倉庫放不下，損失 ' + Math.round(lost), { col: '#ffb0a0', f: () => panel({ k: 'trade', tab: 'mk' }) }); }
    if (!V.mon || V.mon.pf !== pf()) V.mon = { pf: pf(), r: Object.assign({}, f.res) };
    /* 差事做完：成果寫在通知，大成功金字 */
    for (const o of (s.jr || []).splice(0)) { hit = 1; note(o.n + (o.big ? '　大成功　' : '　') + o.res.join('、'), { col: o.big ? '#ffd76a' : null, f: o.id && s.X[o.id] ? () => { stopRun(); if (s.X[o.id].city) { goRegion(D().S[o.id].r, o.id); panel({ k: 'city', id: o.id }); } else goRegion(D().S[o.id].r, o.id); } : null }); }
    const EM = { tech: q => '研發「' + q.n + '」Lv' + q.to, lvup: q => q.n + ' 升到 Lv' + q.lv, trait: q => q.n + ' 得到特性「' + q.t + '」', learn: q => q.n + ' 學會「' + q.t + '」', arrive: q => q.n + (q.bk ? ' 回到' : ' 到了') + M.siteName(q.id), defect: q => q.n + ' 離開了', annex: q => fname(q.f) + ' 勸降了 ' + fname(q.g), alEnd: q => '與' + fname(q.g) + '的同盟到期', aiBreak: q => fname(q.f) + ' 撕毀了同盟', tri: q => (q.out ? '進貢給' + fname(q.f) : fname(q.f) + ' 進貢') + ' 金 ' + q.v, pmOk: q => fname(q.f) + '：感謝出兵相助', pmFail: q => fname(q.f) + '：答應的出兵沒有兌現', ms: q => q.n + '　' + TK.JOB.MSN[q.m] + (q.ok ? '完成　' + (q.g > 1 ? q.u + ' +' + Math.round(q.g) : q.u) : '期限到了，沒做完') + (q.up ? '　升任' + q.up : '') };
    for (const [id, q] of ev) { if (EM[q.k]) { note(EM[q.k](q), { f: q.id && D().S[q.id] ? siteGo(q.id) : null, col: q.k === 'defect' || q.k === 'aiBreak' || (q.k === 'ms' && !q.ok) ? '#ffb0a0' : q.k === 'ms' ? '#ffd76a' : null }); if (q.k !== 'lvup') hit = 1; } else if (id && !q.sup) { note(M.siteName(id) + '　' + qName(q) + ' 完成', { f: siteGo(id) }); hit = 1; } }
    if ((s.fr || []).length) hit = 1;
    const R = []; for (const e of s.rep || []) { if (e.k === 'arv') { if (e.n) note('部隊 ' + e.n + ' 隊' + (e.bk ? '回到' : '到了') + M.siteName(e.id), { f: siteGo(e.id) }); hit = 1; } else if (e.k !== 'supd' && e.k !== 'besd') R.push(e); }
    for (const e of (s.LG || []).slice(-6)) if (e.k === 'rin' && e.t === s.t && !e._n) { e._n = 1; note(e.hn + ' 來到' + M.siteName(e.id), { col: '#ffd76a', f: siteGo(e.id) }); hit = 1; }
    for (const e of s.rep || []) if (e.k === 'supd') { hit = 1; note('糧送到了' + (e.id ? M.siteName(e.id) : ' ' + e.to + ' 的部隊') + '，多撐 ' + e.n + ' 日', { col: '#ffd76a' }); } else if (e.k === 'besd') { hit = 1; stopRun(); note(M.siteName(e.id) + ' 糧道被斷，剩餘 ' + TK.storeDays(e.id) + ' 日', { col: '#ffb0a0', f: siteGo(e.id) }); }
    for (const id in s.X) { const q = s.X[id].sup; if (q && s.X[id].o === pf() && TK.besieger(id) && q.n <= 10 && (q.w == null || (q.n <= 0 && q.w > 0))) { q.w = q.n; hit = 1; stopRun(); note(M.siteName(id) + (q.n > 0 ? ' 存糧剩餘 ' + q.n + ' 日' : ' 斷糧，守軍逃散'), { col: '#ffb0a0', f: siteGo(id) }); } }
    for (const a of s.A) if (a.f === pf() && a.mode === 'bes' && s.X[a.tgt].sup) { const z = s.X[a.tgt].sup; if (z.n <= 0 && !z.nt) { z.nt = 1; hit = 1; note(M.siteName(a.tgt) + ' 城裡斷糧了', { col: '#ffd76a', f: () => { stopRun(); goRegion(D().S[a.tgt].r, a.tgt); V.site = null; V.army = a.id; } }); } }
    /* 敵軍來襲：第一次發現就停下來 */
    const th = TK.threats ? TK.threats() : [], seen = s.thS = s.thS || {}; let nw = null; for (const a of th) if (!seen[a.id]) { seen[a.id] = 1; nw = nw || a; } for (const k in seen) if (!s.A.some(a => a.id === +k)) delete seen[k];
    if (nw) { hit = 1; stopRun(); V.warn = { t: performance.now(), L: th.map(a => fname(a.f) + ' → ' + M.siteName(a.tgt)) }; }
    if (V.skip && (--V.skip <= 0 || hit)) V.skip = 0;
    if ((s.pend || []).length && TK.WAR) { stopRun(); TK.WAR.ev = R; TK.WAR.next(); }   /* 跟我方有關的仗：先一場場選觀戰／快進，打完再一起看戰報 */
    else if (R.length) { stopRun(); panel({ k: 'report', L: R }); } else if (s.P.some(q => q.by === pf()) && s.d === 0) { stopRun(); panel({ k: 'pris' }); }
    if ((s.prop || []).length) stopRun();
    if ((TK.TRIP && TK.TRIP.wait()) || (TK.EXP && TK.EXP.arrived && TK.EXP.arrived())) { V.skip = 0; if (!V.pnl && !(s.pend || []).length) arrivals(); }
    if (TK.CL && TK.CL.showBig) TK.CL.showBig(); }

  /* ======================= 繪製 ======================= */
  U.draw = function () { if (V._ec && !V.pnl && !(S().pend && S().pend.length) && TK.INTEL) { V._ec = 0; TK.INTEL.check(); } B = []; const c = ctx(); c.fillStyle = '#0d0b10'; c.fillRect(0, 0, G.LW, G.LH);
    if (V.pnl && V.pnl.k === 'war') { reg = true; drawPanel(); return; }   // 即時戰鬥：只畫戰場
    if (V.scr === 'sel') { reg = !V.pnl; if (U.selDraw && TK.U2 && TK.U2.meta && TK.CARD.btn) U.selDraw(); else drawSel();   /* r3.827：選勢力改新版（435） */ reg = true; if (V.pnl) drawPanel(); return; }
    if (!S()) { U.open('sel'); return; }
    reg = !V.pnl;
    for (const a of S().A) a._s = null;
    if (V.scr === 'world') { M.drawWorld(V.wsel); M.drawArmiesWorld(V.army); } else { M.drawRegion(V.reg, V.site); M.drawArmiesRegion(V.reg, V.army); }
    if (M.drawEvents) M.drawEvents(V.scr, V.reg, o => { if (o.r) o.f = () => goRegion(o.r); if (reg && !V.more) B.push(o); });   /* 城裡有人來訪、出事：地圖上點得到 */
    drawHud(); if (!V.site && !V.army && !(V.scr === 'world' && V.wsel)) drawMini(); if (V.scr === 'region') drawRegionBar(); if (!V.more && !V.army && !V.site && !V.wsel) V.ctK = null;   /* 沒有地圖卡：下次打開回到第一頁 */
    if (V.more) {} else if (V.army && S().A.some(a => a.id === V.army)) drawArmyCard(V.army); else if (V.site && V.scr === 'region') drawCard(V.site); else if (V.scr === 'world' && V.wsel) drawRegCard(V.wsel);   /* 同一時間只有一張卡 */
    if (!V.pnl && S().prop && S().prop.length && U.ext.prop && V.propHide !== S().t) V.pnl = { k: 'prop' };
    if (!V.pnl && U.ext.v2alarm && TK.CARD && S().alarmT !== TK.day() && !(S().pend && S().pend.length) && !(TK.LIVE && TK.LIVE.on)) { S().alarmT = TK.day(); const sn9 = S().alS = S().alS || {}, L = TK.CARD.alarms().filter(q => { const lv = q.t <= 5 ? 2 : 1, k = q.A.join('+'); if ((sn9[k] || 0) >= lv) return false; sn9[k] = lv; return true; }); if (L.length) { stopRun(); V.pnl = { k: 'v2alarm', L, i: 0 }; } }   /* r3.826：告急卡——發現敵軍 30 天內會到時跳一次，剩 5 天再提醒一次（支援／攔截／撤離／自動） */   /* 電腦的外交提議（417）：沒有別的面板時跳出來 */
    reg = true; if (V.pnl) drawPanel(); };

  /* ---------- 選勢力 ---------- */
  U.selStart = () => { TK.newGame(V.pick, (Date.now() & 0x7fffffff) || 7); TK.save('auto'); U.open('world'); toast(TK.timeTxt() + '　' + D().FB[pf()].n + ' 起兵'); };
  function drawSel() { const c = ctx(), F = D().F, x0 = 16 + G.SAFE.l, y0 = 50, PW = Math.min(300, G.LW * 0.36), GW = G.LW - x0 * 2 - PW - 12, cols = Math.max(2, Math.min(4, Math.floor(GW / 120))), gap = 6,   /* r3.825：每格至少 120 寬，名稱不截斷 */ w = (GW - gap * (cols - 1)) / cols;   /* 左：勢力卡；右：勢力主半身像＋介紹 */
    const bg = M.img('tenka_world'); if (bg) { const k = Math.max(G.LW / 1792, G.LH / 1024); c.drawImage(bg, (G.LW - 1792 * k) / 2, (G.LH - 1024 * k) / 2, 1792 * k, 1024 * k); } c.fillStyle = 'rgba(10,6,4,.62)'; c.fillRect(0, 0, G.LW, G.LH);
    if (!K.h3('ui_title_plate', x0, 8, 260, 34)) box(x0, 8, 260, 34, '#1a0f0c', '#c9a45c'); G.txt('天下爭霸　選擇勢力', x0 + 130, 25.5, 15, '#f0d896', 'center', G.FONT_S, 900);
    const by = G.LH - 46 - G.SAFE.b, gh = by - 10 - y0, rows = Math.ceil(F.length / cols), hh = Math.max(38, Math.min(46, (gh - gap * (rows - 1)) / rows)), tot = rows * (hh + gap);
    if (!V.pick) V.pick = F[0].id;
    scrollBox(x0, y0, GW, gh, tot, oy => F.forEach((f, i) => { const x = x0 + (i % cols) * (w + gap), y = y0 + Math.floor(i / cols) * (hh + gap) - oy, on = V.pick === f.id; if (y + hh < y0 || y > y0 + gh) return;
      if (!K.nine('ui_slot_frame', x, y, w, hh, 0.35)) box(x, y, w, hh, '#efe6d2', '#c9a45c');
      if (on) { const g = ctx(); g.strokeStyle = '#b8352a'; g.lineWidth = 2.5; G.rr(x + 1, y + 1, w - 2, hh - 2, 5); g.stroke(); }
      M.crest(x + 21, y + hh / 2, 14, f.col, M.crestOf(f.id));
      G.txt(fit(f.n, w - 46, 15), x + 41, y + 15, 15, K.P.ink, 'left', G.FONT_S, 900); G.txt(fit(f.lead, w - 46, 12), x + 41, y + 33, 12, K.P.sub);
      if (reg && y >= y0 - 2 && y + hh <= y0 + gh + 2) B.push({ x, y, w, h: hh, t: f.n, f: () => { V.pick = f.id; } }); }));
    /* 右：詳情 */ const f = V.pick && D().FB[V.pick], px = G.LW - x0 - PW, py = y0, ph = by - 10 - py;
    if (!K.nine('ui_panel_washi', px, py, PW, ph, 0.4)) box(px, py, PW, ph, '#efe6d2', '#c9a45c');
    if (f) { const bs = Math.min(120, ph * 0.46, PW * 0.34), hs = D().H.filter(h => h.f === f.id).map(h => h.n).filter(n => n !== f.lead), hb = D().HB[f.lead];
      if (TK.CL && TK.CL.drawBust) TK.CL.drawBust(hb && hb.bu, f.lead, px + 10, py + 10, bs, false, false); else TK.PORT.draw(f.lead, px + 10, py + 10, bs, bs);
      const tx = px + bs + 22; M.crest(tx + 12, py + 26, 13, f.col, M.crestOf(f.id)); G.txt(fit(f.n, PW - bs - 60, 18), tx + 32, py + 27, 18, K.P.ink, 'left', G.FONT_S, 900);
      G.txt('勢力主', tx, py + 56, 12, K.P.sub); G.txt(fit(f.lead, PW - bs - 80, PW < 240 ? 13 : 15), tx + 48, py + 56, PW < 240 ? 13 : 15, K.P.ink, 'left', G.FONT_S, 900);   /* r3.825：窄畫面半身像縮小，名稱不截斷 */
      G.txt('領地　' + f.reg.length + ' 區', tx, py + 80, 13, K.P.ink); G.txt('武將　' + (hs.length + 1) + ' 人', tx, py + 100, 13, K.P.ink);
      let yy = py + Math.max(bs, 92) + 26; yy += para(f.d || '', px + 14, yy, PW - 28, 13, K.P.ink, 19) * 19 + 8;
      if (hs.length && yy < py + ph - 24) { G.txt('武將', px + 14, yy, 12, K.P.acc, 'left', G.FONT_S, 900); para(hs.join('、'), px + 52, yy, PW - 66, 12, K.P.sub, 17); } }
    K.lacquer(x0, by - 4, G.LW - x0 * 2, 42);
    btn(G.LW - x0 - 170, by + 2, 160, 32, f ? '以「' + f.n + '」開始' : '開始', () => U.selStart(), { main: 1, off: !f, why: '先選一個勢力', fs: 14 });
    btn(G.LW - x0 - 282, by + 2, 104, 32, '讀取存檔', () => panel({ k: 'load' }), { fs: 13 });
    btn(G.LW - x0 - 394, by + 2, 104, 32, '返回首頁', () => TK.exit(), { fs: 13 }); }

  /* ---------- 頂列、指令列 ---------- */
  /* ---------- r3.826：天下圖新版介面（依 WarCouncil 02_M）：頂列墨條、右上勢力、左側待辦墨籤、左下半身像＋小地圖、底列圓形功能鍵＋更多、右下選中墨條＋進城＋結束回合 ---------- */
  const KN = n => n <= 10 ? '〇一二三四五六七八九十'[n] : String(n);
  const MORE = [['研發', 'u2_ic_kenkyu', '查看研發點與研究進度', () => panel({ k: 'tech', br: 'nai' })], ['貿易', 'u2_ic_boeki', '市場行情、商人、通商與軍需', () => panel({ k: 'trade', tab: 'mk' })], ['出征', 'u2_ic_shussei', '合戰、探索、試煉與守城', () => panel({ k: 'tgts' })], ['情報', 'u2_ic_joho', '各勢力情報、排行與年表', () => panel({ k: 'intel' })]];
  const MAIN = [['內政', 'u2_ic_naisei', () => panel({ k: 'list' })], ['人事', 'u2_ic_jinji', () => panel({ k: 'heroes' })], ['外交', 'u2_ic_gaiko', () => panel({ k: 'dipl' })], ['軍事', 'u2_ic_gunji', () => panel({ k: 'mil' })], ['更多', 'u2_ic_more', () => { V.more = { sel: 0, cam: Object.assign({}, M.cam), wsel: V.wsel }; V.wsel = null; }]];
  function medal(cx, cy, s, ic, label, on, fn) { const U2 = TK.U2; if (!U2.draw('u2_medal', cx - s / 2, cy - s / 2, s, s)) { const c = ctx(); c.fillStyle = '#1e2a50'; c.beginPath(); c.arc(cx, cy, s / 2, 0, 7); c.fill(); c.strokeStyle = '#c9a45c'; c.lineWidth = 2; c.stroke(); }
    if (on) U2.draw('u2_medal_on', cx - s * 0.56, cy - s * 0.56, s * 1.12, s * 1.12); U2.draw(ic, cx - s * 0.29, cy - s * 0.37, s * 0.58, s * 0.58);
    { const c = ctx(); c.save(); c.shadowColor = 'rgba(0,0,0,.9)'; c.shadowBlur = 4; if (label) G.txt(label, cx, cy + s * 0.31, Math.max(11, Math.round(s * 0.2)), '#f6ecd6', 'center', G.FONT_S, 900); c.restore(); }
    if (reg) B.push({ x: cx - s / 2, y: cy - s / 2, w: s, h: s, t: 'cmd_' + label, b: 1, f: fn }); }
  function drawHud2() { if (!V.more && ((V.army && S().A.some(a => a.id === V.army)) || (V.site && V.scr === 'region') || (V.scr === 'world' && V.wsel))) return;   /* 地圖卡開著：卡片自帶頂列，底列不畫 */
    const U2 = TK.U2, CARD = TK.CARD, fs = S().F[pf()], f = D().FB[pf()], T = G.SAFE.t, Lp = G.SAFE.l, Rp = G.SAFE.r, Bp = G.SAFE.b, W = G.LW, H = G.LH, c = ctx();
    /* 頂列：左邊墨色漸層＋戰印＋年季＋資源＋命令 */
    const nmT = f.n === f.lead ? f.n : f.n + '　' + f.lead, nz = W < 900 ? 15 : 17, nw2 = (c.font = `900 ${nz * G.FS()}px ${G.FONT_S}`, Math.min(W * 0.34, c.measureText(nmT).width + (W < 900 ? 84 : 140))), nix = W - 8 - Rp - 34 - 2 - nw2;   /* 右上勢力墨條的位置先算好，左邊資源排到它前面為止 */
    const big = v => v >= 100000 ? Math.floor(v / 10000) + '萬' : v >= 10000 ? (Math.floor(v / 1000) / 10) + '萬' : String(Math.floor(v)), its = ['gold', 'food', 'wood', 'stone', 'iron'].map(r => ['u2_res_' + r, big(fs.res[r]), TK.RN[r], r === 'gold' || r === 'food' ? '#e8c25a' : '#e6dcc4', fs.res[r]]), tt = TK.dateTxt();
    const sx = 8 + Lp, z1 = W < 900 ? 14 : 15; c.font = `900 ${z1 * G.FS()}px ${G.FONT_S}`; const dw = c.measureText(tt).width; c.font = `900 ${z1 * G.FS()}px ${G.FONT}`; const iw = its.map(q => 27 + Math.max(c.measureText(q[1]).width, 12)), room = nix - (sx + 42 + dw + 14) - 8, gp = Math.max(4, Math.min(16, (room - iw.reduce((a, v) => a + v, 0)) / 5)), need = sx + 42 + dw + 14 + iw.reduce((a, v) => a + v + gp, 0) + 8;
    { const g = c.createLinearGradient(0, 0, need + 40, 0); g.addColorStop(0, 'rgba(12,9,7,.86)'); g.addColorStop(Math.min(0.97, need / (need + 40)), 'rgba(12,9,7,.8)'); g.addColorStop(1, 'rgba(12,9,7,0)'); c.fillStyle = g; c.fillRect(0, T, need + 40, 40); }
    if (!U2.draw('u2_top_fade', 0, T, need, 40)) { const g = c.createLinearGradient(0, 0, need, 0); g.addColorStop(0, 'rgba(12,9,7,.9)'); g.addColorStop(1, 'rgba(12,9,7,0)'); c.fillStyle = g; c.fillRect(0, T, need, 40); }
    if (!U2.draw('u2_seal_round', sx, T + 4, 32, 32)) { c.fillStyle = '#9a2418'; c.beginPath(); c.arc(sx + 16, T + 20, 15, 0, 7); c.fill(); } G.txt('戰', sx + 16, T + 20.5, 15, '#f6e6d0', 'center', G.FONT_S, 900);
    { const cp = fs.capId; if (cp && reg) B.push({ x: sx, y: T + 2, w: 36, h: 36, t: 'home', b: 1, f: () => { V.wsel = null; goRegion(D().S[cp].r, cp); panel({ k: 'city', id: cp }); } }); }
    let x = sx + 42; G.txt(tt, x, T + 20.5, z1, '#f3e8d2', 'left', G.FONT_S, 900); x += dw + 14;
    /* 五種資源都寫名字：上面數量、下面名稱；一萬以上寫「萬」 */
    its.forEach((q, i) => { if (!U2.draw(q[0], x, T + 8, 24, 24)) K.icon(RICO[q[0].slice(7)] || 'icon_gold', x + 12, T + 20, 20); G.txt(q[1], x + 27, T + 14, z1, q[3], 'left', G.FONT, 900); G.txt(q[2], x + 27, T + 30, 10, '#cbbd9e', 'left', G.FONT_S, 900); x += iw[i] + gp; });
    /* 右上：勢力墨條＋系統鍵 */
    { const ss = 34, sxr = W - 8 - Rp - ss; medal(sxr + ss / 2, T + 20, ss, 'u2_ic_system', '', false, () => { sysTap(); panel({ k: 'sys' }); }); U._sysR = [sxr, T + 3, ss, ss];
      if (!U2.draw('u2_ink_strip', nix, T - 4, nw2, 50)) { c.fillStyle = 'rgba(12,9,7,.8)'; c.fillRect(nix, T + 6, nw2, 30); } G.txt(fit(nmT, nw2 - (W < 900 ? 34 : 50), nz), nix + nw2 / 2, T + 21, nz, '#f3e8d2', 'center', G.FONT_S, 900); }
    /* 左側待辦墨籤 */
    if (!V.pnl && !V.more) { const T2 = [['待決', (S().pend || []).length, () => TK.WAR && TK.WAR.next()], ['具申', TK.NEWS && TK.NEWS.gsCount ? TK.NEWS.gsCount() : 0, () => panel({ k: 'gushin' })], ['來使', (S().prop || []).length, () => { V.propHide = -1; panel({ k: 'prop' }); }], ['動向', TK.NEWS && TK.NEWS.nwCount ? TK.NEWS.nwCount() : 0, () => panel({ k: 'news' })]].filter(q => q[1]);
      T2.forEach(([t, n, fn], i) => { const tx = Lp, ty = (V.scr === 'region' ? 88 : 52) + T + i * 42, w2 = 132; if (!U2.draw('u2_ink_tag', tx - 6, ty, w2, 36)) { c.fillStyle = 'rgba(12,9,7,.82)'; c.fillRect(tx, ty + 3, w2 - 20, 30); } G.txt(t + '　' + KN(n), tx + 18, ty + 18.5, 16, i === 0 && t === '待決' ? '#e8c25a' : '#f3e8d2', 'left', G.FONT_S, 900); if (reg) B.push({ x: tx, y: ty, w: w2 - 16, h: 36, t: 'todo_' + t, f: fn }); }); }
    const by = H - 8 - Bp;   /* 底線 */
    /* 左下：小地圖貼角、半身像在上 */
    const mw = V.scr === 'region' ? 112 : 132, mh = Math.round(mw * 1024 / 1792), mx = 6 + Lp, my = by - mh; V._mini = [mx, my, mw, mh];
    { const bs = Math.min(H * 0.36, 170), bx = Lp - 6, byy = my - bs + 10; if (TK.CL && TK.CL.drawBust && !V.more) { c.save(); c.beginPath(); c.rect(0, 0, mx + mw + 60, my - 3); c.clip(); TK.CL.drawBust((D().HB[f.lead] || {}).bu, f.lead, bx, byy, bs, false, false); c.restore(); } }   /* 半身像只畫到小地圖框上緣，不壓框線 */
    /* 底列：圓形功能鍵（更多展開時換成 4 個次要鍵） */
    const xr = W - 10 - Rp - 178 - 8, s0 = Math.max(40, Math.min(64, H * 0.15, (xr - (mx + mw + 14)) / 5.8)), gap = s0 * 0.2, x0 = mx + mw + 14 + s0 / 2, cy = by - s0 / 2 - 2;   /* 圓鍵不壓到結束回合 */
    if (V.more) { const m = V.more, n = MORE.length, cx0 = W / 2 - (n - 1) * (s0 * 1.3 + gap) / 2, cy2 = H * 0.62; MORE.forEach(([t, ic, d, fn], i) => medal(cx0 + i * (s0 * 1.3 + gap), cy2, s0 * 1.3, ic, t, m.sel === i, () => { m.sel = i; }));
      const sd = MORE[m.sel], sw = Math.min(W * 0.6, 520), sy = cy2 + s0 * 0.9; if (!U2.draw('u2_ink_strip', W / 2 - sw / 2, sy, sw, 44)) { c.fillStyle = 'rgba(12,9,7,.8)'; c.fillRect(W / 2 - sw / 2, sy + 4, sw, 36); } G.txt(sd[0] + '　' + sd[2], W / 2, sy + 22, 16, '#f3e8d2', 'center', G.FONT_S, 900);
      const close = () => { const m2 = V.more; V.more = null; if (m2) { Object.assign(M.cam, m2.cam); V.wsel = m2.wsel; } };
      CARD.btn(Lp + 12, by - 36, 110, 34, '返回', close, { fs: 15 }); CARD.btn(W - Rp - 12 - 160, by - 36, 160, 34, '開啟' + sd[0], () => { const fn = sd[3]; close(); fn(); }, { main: 1, fs: 15 }); return; }
    MAIN.forEach(([t, ic, fn], i) => medal(x0 + i * (s0 + gap), cy, s0, ic, t, false, fn));
    /* 右下：選中墨條＋進城／出征＋結束回合 */
    { const ew = 178, ex = W - 10 - Rp - ew, eb = by - 36, cap = fs.capId, x1 = x0 + 4 * (s0 + gap) + s0 / 2 + 10; clockBtns(ex, eb, ew, 34);
      const xs = V.scr === 'region' ? null : cap, nw = 92; if (xs && ex - nw - 8 > x1) CARD.btn(ex - nw - 8, eb, nw, 34, '進城', () => { V.wsel = null; goRegion(D().S[xs].r, xs); panel({ k: 'city', id: xs }); }, { fs: 15 });
      if (xs) { const X0 = S().X[xs], t = M.siteName(xs) + '　' + (X0.cap ? '主城直轄' : X0.lord ? '城主 ' + X0.lord : '無城主'), sw = Math.min(W * 0.4, 340); if (eb - 50 > H * 0.5) { if (!U2.draw('u2_ink_strip', W - Rp - sw, eb - 48, sw, 40)) { c.fillStyle = 'rgba(12,9,7,.8)'; c.fillRect(W - Rp - sw, eb - 44, sw, 32); } G.txt(fit(t, sw - 60, 16), W - Rp - sw / 2, eb - 27.5, 16, '#f3e8d2', 'center', G.FONT_S, 900); } } } }
  function drawHud() { if (TK.U2 && TK.U2.meta && TK.CARD && !U.oldHud) { drawHud2(); drawWarn(); drawNotes(); if (!V.pnl && reg && !(S().pend || []).length) { if (arrivals()) {} else if ((S().tro || []).length) panel({ k: 'troff' }); else if (TK.CARDS && TK.CARDS.autoOpen && TK.CARDS.autoOpen()) panel({ k: 'v2cards' }); else if (TK.CL && TK.CL.ronPop && TK.CL.ronPop()) {} else { const k9 = TK.NEWS && TK.NEWS.pending(); if (k9) panel({ k: k9 }); else guide(); } } return; } const fs = S().F[pf()], f = D().FB[pf()], y = 2 + G.SAFE.t, x0 = 4 + G.SAFE.l, W = G.LW - x0 * 2;
    if (!K.h3('ui_topbar', x0, y, W, 30)) box(x0, y, W, 30, 'rgba(26,15,12,.92)', '#c9a45c');
    M.crest(x0 + 18, y + 15, 11, f.col, M.crestOf(f.id));
    G.txt(TK.timeTxt(), x0 + 38, y + 15.5, 12, '#f0d896', 'left', G.FONT_S, 900);
    { const cp = fs.capId; if (cp && reg) B.push({ x: x0, y, w: 30, h: 30, t: 'home', b: 1, f: () => { V.wsel = null; goRegion(D().S[cp].r, cp); panel({ k: 'city', id: cp }); } }); }   /* 點左上家紋：直接進主城 */
    const c0 = ctx(); c0.font = `900 ${12 * G.FS()}px ${G.FONT_S}`; let x = x0 + 38 + c0.measureText(TK.timeTxt()).width + 14;
    const IC = { gold: 'icon_gold', food: 'icon_food', wood: 'icon_wood', stone: 'icon_stone', iron: 'icon_iron' };
    const xEnd = G.LW - x0 - 78; for (const r of TK.RES) { if (x + 60 > xEnd) break; x += resChip(r, x, y + 15, fs.res[r], 0) + 12; }   /* 上色圖示＋金／糧／木／石／鐵；量寬排，不壓到系統鈕 */
    if (TK.storeCap) { const t = '上限 ' + TK.storeCap(pf()); c0.font = `700 ${11 * G.FS()}px ${G.FONT}`; if (x + c0.measureText(t).width < xEnd) G.txt(t, x, y + 16, 11, K.L.sub, 'left', G.FONT, 700); }   /* 放得下才顯示倉庫上限 */
    U._sysR = [G.LW - x0 - 72, y + 2, 68, 28]; btn(G.LW - x0 - 72, y + 2, 68, 28, '系統', () => { sysTap(); panel({ k: 'sys' }); }, { fs: 13, icon: 'icon_cmd_system' });
    const bw = 72, gap = 4, L = [['內政', 'icon_cmd_naisei', () => panel({ k: 'list' })], ['人事', 'icon_cmd_jinji', () => panel({ k: 'heroes' })], ['外交', 'icon_cmd_gaiko', () => panel({ k: 'dipl' })], ['軍事', 'icon_cmd_gunji', () => panel({ k: 'mil' })], ['研發', 'icon_cmd_kenkyu', () => panel({ k: 'tech', br: 'nai' })], ['貿易', 'icon_cmd_boeki', () => panel({ k: 'trade', tab: 'mk' })], ['出征', 'icon_cmd_shussei', () => panel({ k: 'tgts' })], ['情報', 'icon_cmd_joho', () => panel({ k: 'intel' })]], by = G.LH - 40 - G.SAFE.b;
    const bw2 = Math.min(bw, Math.floor((G.LW - x0 * 2 - 74 - gap * (L.length - 1)) / L.length)), sm = bw2 < 64;   /* r3.825：窄畫面（邏輯寬 560）縮小按鈕，不讓內政、人事排到畫面外 */
    let bx = G.LW - x0 - (bw2 + gap) * L.length - 70;
    for (const [n, ic, fn] of L) { btn(bx, by, bw2, 36, n, fn, { off: !fn, fs: sm ? 12 : 14, icon: sm ? null : ic }); bx += bw2 + gap; }
    clockBtns(G.LW - x0 - 172, by - 42, 168, 34);
    if (!V.pnl) { const T2 = [['待決', (S().pend || []).length, () => TK.WAR && TK.WAR.next()], ['具申', TK.NEWS && TK.NEWS.gsCount ? TK.NEWS.gsCount() : 0, () => panel({ k: 'gushin' })], ['來使', (S().prop || []).length, () => { V.propHide = -1; panel({ k: 'prop' }); }], ['動向', TK.NEWS && TK.NEWS.nwCount ? TK.NEWS.nwCount() : 0, () => panel({ k: 'news' })]].filter(q => q[1]);   /* r3.826：待辦墨籤（左側）：待決的仗、家臣具申、來使提案 */
      T2.forEach(([t, n, fn], i) => { const tx = G.SAFE.l + 6, ty = 50 + G.SAFE.t + i * 40, tw = 92; { const c = ctx(); c.fillStyle = 'rgba(14,10,8,.86)'; G.rr(tx, ty, tw, 32, 4); c.fill(); c.strokeStyle = 'rgba(201,164,92,.85)'; c.lineWidth = 1.2; G.rr(tx + .5, ty + .5, tw - 1, 31, 4); c.stroke(); }
        G.txt(t, tx + 12, ty + 16, 14, '#f3e8d2', 'left', G.FONT_S, 900); { const c = ctx(); c.fillStyle = '#b8352a'; c.beginPath(); c.arc(tx + tw - 16, ty + 16, 11, 0, 7); c.fill(); } G.txt(String(n), tx + tw - 16, ty + 16.5, 12, '#fff', 'center', G.FONT, 900);
        if (reg) B.push({ x: tx, y: ty, w: tw, h: 32, t: 'todo_' + t, f: fn }); }); }
    drawWarn(); drawNotes(); if (!V.pnl && reg && !(S().pend || []).length) { if (arrivals()) {} else if ((S().tro || []).length) panel({ k: 'troff' }); else if (TK.CARDS && TK.CARDS.autoOpen && TK.CARDS.autoOpen()) panel({ k: 'v2cards' }); else if (TK.CL && TK.CL.ronPop && TK.CL.ronPop()) {} else { const k9 = TK.NEWS && TK.NEWS.pending(); if (k9) panel({ k: k9 }); else guide(); } } }   /* 434：天下動向 → 家臣具申 */   /* 下回合開頭：先聽差事回報，再選等級特性 */   /* 等級特性待選：先跳選擇 */   /* 開局引導：沒有別的面板、沒有待決戰鬥時才出 */
  /* 右下：▶▶ 跳到下件事、速度、進行／暫停 */
  function clockBtns(x, y, w, h) { const CARD = TK.CARD, on = !!(V.run || V.skip), pd = (S().pend || []).length, tri = (cx, cy, r) => { const c = ctx(); c.beginPath(); c.moveTo(cx - r * 0.7, cy - r); c.lineTo(cx + r, cy); c.lineTo(cx - r * 0.7, cy + r); c.closePath(); c.fill(); }, bw = CARD && CARD.btn ? (...a) => CARD.btn(...a) : btn;
    bw(x, y, 44, h, '', skipRun, { fs: 13 }); { const c = ctx(); c.fillStyle = '#4a3010'; tri(x + 16, y + h / 2, 6); tri(x + 26, y + h / 2, 6); c.fillRect(x + 32, y + h / 2 - 6, 2.5, 12); }
    bw(x + 48, y, 38, h, '×' + V.spd, setSpd, { fs: 14 }); bw(x + 90, y, w - 90, h, pd ? '迎戰' : on ? '暫停' : '進行', toggleRun, { main: 1, fs: 15 }); if (on && !held()) { const c = ctx(), k = V.skip ? 1 : (V.ck || 0) / (60 / V.spd); c.fillStyle = '#ffd76a'; c.fillRect(x + 98, y + h - 5, (w - 106) * k, 2); } }
  /* 右側通知 */
  function drawNotes() { const L = V.nt || []; if (!L.length || V.more) return; const now = performance.now(), c = ctx(); if (!V.pnl && !held()) { for (const q of L) q.life = (q.life || 0) + Math.min(80, now - (q.l0 || now)); } for (const q of L) q.l0 = now; V.nt = L.filter(q => (q.life || 0) < 5200); let y = (V.scr === 'region' ? 88 : 52) + G.SAFE.t; const R = G.LW - 10 - G.SAFE.r;
    for (const q of V.nt) { const a = Math.min(1, (5200 - (q.life || 0)) / 500); c.font = `900 ${13 * G.FS()}px ${G.FONT_S}`; const t = fit(q.t, Math.min(G.LW * 0.46, 380), 13), w = c.measureText(t).width + 34; c.save(); c.globalAlpha = a; if (!(TK.U2 && TK.U2.draw('u2_ink_strip', R - w, y, w + 8, 30))) { c.fillStyle = 'rgba(12,9,7,.82)'; c.fillRect(R - w, y + 2, w, 26); } G.txt(t, R - w + 18, y + 15.5, 13, q.col || '#f3e8d2', 'left', G.FONT_S, 900); c.restore(); if (reg && q.f) B.push({ x: R - w, y, w, h: 30, t: 'note', f: q.f }); y += 33; } }
  /* 開局引導：第 1～3 回合各一件事（建言、斥候、使者），不要錢 */
  function guide() { const s = S(), t = s.t, g = s.gd = s.gd || {}; if (t < 1 || t > 3 || g[t] || V.pnl || V.scr === 'sel') return; g[t] = 1; const f = D().FB[pf()], cap = s.F[pf()].capId, hs = TK.heroesOf(pf()).filter(n => n !== f.lead), cx = s.X[cap], lordN = cx && cx.lord && cx.lord !== f.lead ? cx.lord : '', ad = lordN || hs[0] || f.lead, bu = n => (D().HB[n] || {}).bu;   /* r3.825（S-19）：說話的人＝主城實際城主；沒有就是家臣 */
    const T = tgtsOf().filter(q => q[1].o).sort((a, b) => TK.teams(a[1].tr) - TK.teams(b[1].tr)), wood = tgtsOf().find(q => D().S[q[0]].prod === '木'), myW = TK.sitesOf(pf()).find(id => D().S[id].prod === '木'); let seq, opts;
    if (t === 1) { seq = [lordN ? 'v:{L}，城裡的事有我看著。' : 'v:{L}，主城由您直轄，屬下先說幾件要緊的事。', myW ? 'v:本丸要升級得用木材，' + M.siteName(myW) + '那邊產木，記得把產出建物也升上去。' : wood ? 'v:本丸要升級得用木材。附近的' + M.siteName(wood[0]) + '產木，拿下來就不缺了。' : 'v:本丸要升級得用木材，缺的話可以到貿易買。', (() => { const has = k => (cx.b || []).some(b => b && b.k === k), NB = D().N.bld || {}, nm = k => (NB[k] || {}).n || k, miss = ['ichi', 'ta', 'heiei', 'kobo'].filter(k => NB[k] && !has(k));   /* 照城裡實際有的建築建議 */
        return miss.length ? 'v:城內點一塊空地就能蓋建築。現在還缺' + miss.slice(0, 2).map(nm).join('、') + '，先蓋起來' + (miss[0] === 'ichi' || miss[0] === 'ta' ? '，收入會快很多。' : '。') : 'v:城裡該有的建築都齊了，接下來把它們升級，產出會更好。'; })()];
      opts = [{ t: '進城看看', main: 1, f: () => { V.pnl = null; goRegion(D().S[cap].r, cap); panel({ k: 'city', id: cap }); } }, { t: '知道了', f: () => { V.pnl = null; } }]; }
    else if (t === 2) { const q = T[0]; if (!q) return; seq = ['v:{L}，斥候回來了。', 'v:' + fname(q[1].o) + '的' + M.siteName(q[0]) + '只有 ' + TK.teams(q[1].tr) + ' 隊守著。', 'v:出兵前記得留些兵守城。'];
      opts = [{ t: '出征', main: 1, f: () => { V.pnl = { k: 'march', tgt: q[0], u: [] }; } }, { t: '再等等', f: () => { V.pnl = null; } }]; }
    else { seq = ['v:{L}，鄰國都在看我們怎麼出手。', 'v:先跟一家交好，背後就安心了。送個禮、談同盟，都能從外交開始。'];
      opts = [{ t: '去外交', main: 1, f: () => { V.pnl = { k: 'dipl' }; } }, { t: '之後再說', f: () => { V.pnl = null; } }]; }
    const fill = x => x.replace(/\{L\}/g, '主公').replace(/^v:/, ''); panel({ k: 'talk', id: cap, i: 0, seq: seq.map(x => ({ s: 'R', t: fill(x) })), L: { n: f.lead, bu: bu(f.lead) }, R: { n: ad, bu: bu(ad) }, opts, title: [lordN ? '城主建言' : '家臣建言', '斥候回報', '外交'][t - 1] }); }
  /* 出征目標：我方據點所在區、相鄰區（含海路）的敵方據點 */
  function tgtsOf() { const my = new Set(TK.sitesOf(pf()).map(id => D().S[id].r)), near = new Set(my); for (const r of my) { const R = D().R[r]; for (const q of R.adj.concat(R.sea || [])) near.add(q); }
    const out = []; for (const id in D().S) { const x = S().X[id]; if (x.o === pf() || !near.has(D().S[id].r)) continue; out.push([id, x]); } return out; }
  function pTgts(p) { const L = tgtsOf().filter(q => !p.reg || D().S[q[0]].r === p.reg).sort((a, b) => TK.teams(a[1].tr) - TK.teams(b[1].tr)), f = frame(p.reg ? '出征　' + regName(p.reg) : '出征目標', Math.min(620, G.LW - 40), G.LH - 30);
    if (!L.length) { G.txt('附近沒有可以出征的據點', f.x + f.w / 2, f.y + f.h / 2, 13, C.dim, 'center'); return; }
    scrollList(f, L.length, 44, (i, y) => { const [id, x] = L[i], s = D().S[id], ally = x.o && TK.peace && TK.peace(pf(), x.o); box(f.x + 12, y + 2, f.w - 28, 40, i % 2 ? C.row : C.row2);
      if (x.o) M.crest(f.x + 30, y + 22, 10, D().FB[x.o].col, M.crestOf(x.o));
      G.txt(fit(M.siteName(id), 150, 14), f.x + 48, y + 15, 14, C.ink, 'left', G.FONT_S, 900); G.txt(fit(regName(s.r) + '・' + (x.o ? fname(x.o) : '野怪') + (x.city ? '・城' : ''), 150, 11), f.x + 48, y + 32, 11, ally ? C.ok : C.sub);
      const fog = TK.seen && !TK.seen(s.r); G.txt(fog ? '守軍 ？' : '守軍 ' + TK.teams(x.tr) + ' 隊', f.x + 230, y + 22, 13, C.ink, 'left', G.FONT, 900); G.txt('城防 Lv' + x.def.lv, f.x + 330, y + 22, 12, C.sub);
      btn(f.x + f.w - 96, y + 7, 74, 30, '出征', () => panel({ k: 'march', tgt: id, u: [], back: p }), { main: 1, fs: 13, off: !!ally, why: '同盟或停戰中' }); }); }
  /* 確認窗：p.t 標題、p.sub 說明、p.yes 確定鈕、p.f 確定後、p.opt [勾選字, 切換, 目前值] */
  function pConfirm(p) { const f = frame(p.t, Math.min(420, G.LW - 40), (p.opt ? 196 : 164) + (p.sub && p.sub.includes('；') ? 30 : 0)), cx = f.x + f.w / 2;   /* 說明 → 勾選 → 兩顆鈕，全部置中 */
    { const L = p.sub ? G.wrap((ctx().font = `700 ${13 * G.FS()}px ${G.FONT}`, p.sub.replace(/；/g, '\n')), f.w - 40) : []; L.slice(0, 3).forEach((l, i) => G.txt(l, cx, f.y + 56 + i * 20 - (L.length > 1 ? 8 : 0), 13, C.ink, 'center', G.FONT, 700)); }   /* r3.825：多行說明 */
    if (p.opt) { const on = p.opt[2](), c = ctx(), t = p.opt[0]; c.font = `700 ${12 * G.FS()}px ${G.FONT}`; const tw = c.measureText(t).width + 26, bx = cx - tw / 2, by = f.y + 92;
      box(bx, by + 2, 15, 15, on ? '#854f0b' : 'rgba(255,250,236,.9)', '#854f0b', 3); if (on) G.txt('✓', bx + 7.5, by + 10, 12, '#fff0c0', 'center', G.FONT, 900); G.txt(t, bx + 22, by + 10, 12, C.sub, 'left', G.FONT, 700);
      if (reg) B.push({ x: bx - 8, y: by - 6, w: tw + 16, h: 30, t: 'opt', f: p.opt[1] }); }
    btn(cx - 116, f.y + f.h - 48, 110, 34, p.no || '返回', () => { if (p.nof) { V.pnl = null; p.nof(); } else closePanel(); }, { fs: 13 });
    btn(cx + 6, f.y + f.h - 48, 110, 34, p.yes || '確定', () => { V.pnl = null; p.f(); }, { main: 1, fs: 13 }); }
  function qName(q) { const n = TK.D.N.bld; return q.k === 'b' ? n[q.b].n + ' Lv' + q.to : q.k === 'hm' ? '本丸 Lv' + q.to : q.k === 'pb' ? '產出建物 Lv' + q.to : q.k === 'lv' ? '據點 Lv' + q.to : '升為分城'; }
  /* 小地圖（左下）：點了跳過去（天下圖移鏡頭；區域圖跳到最近的區） */
  function drawMini() { if (V.more) return; const nm = V._mini && TK.U2 && TK.U2.meta && !U.oldHud, w = nm ? V._mini[2] : V.scr === 'region' ? 118 : 150, h = Math.round(w * 1024 / 1792), x = nm ? V._mini[0] : 10 + G.SAFE.l, y = nm ? V._mini[1] : G.LH - h - 54 - G.SAFE.b; M.drawMini(x, y, w, h, V.scr, V.reg);
    if (reg) B.push({ x, y, w, h, t: 'mini', f: p => { if (!p) return; const [wx, wy] = M.miniPick(x, y, w, h, p); if (V.scr === 'world') { M.cam.x = wx; M.cam.y = wy; M.clamp(); return; }
      let best = null, bd = 1e9; for (const r in D().R) { const q = D().R[r].xy, d = Math.hypot(q[0] - wx, q[1] - wy); if (d < bd) { bd = d; best = r; } } if (best && best !== V.reg) goRegion(best); } }); }
  function drawWarn() { const w = V.warn; if (!w || performance.now() - w.t > 5000) return; const c = ctx(), t = '敵軍來襲　' + w.L[0] + (w.L.length > 1 ? '　等 ' + w.L.length + ' 路' : ''); c.font = `900 ${13 * G.FS()}px ${G.FONT_S}`;
    const tw = c.measureText(t).width + 64, x = G.LW / 2 - tw / 2, y = (V.scr === 'region' ? 68 : 40) + G.SAFE.t,   /* 地區畫面：放在區名列下面 */ a = Math.min(1, (5000 - (performance.now() - w.t)) / 600); c.save(); c.globalAlpha = a;
    box(x, y, tw, 34, 'rgba(70,14,10,.92)', '#e8806c', 6); if (!K.icon('ui_warning_battle', x + 22, y + 17, 30)) G.txt('！', x + 22, y + 18, 16, '#ffd0c0', 'center', G.FONT_S, 900); G.txt(t, x + 42, y + 18, 13, '#ffe0d0', 'left', G.FONT_S, 900); c.restore(); }
  function drawRegionBar() { const x0 = 6 + G.SAFE.l, y = (TK.U2 && TK.U2.meta && !U.oldHud ? 48 : 36) + G.SAFE.t, R = D().R[V.reg];
    btn(x0, y, 70, 26, '← 天下', () => goWorld(V.reg), { fs: 11 });
    const tw = 210; if (!K.h3('ui_title_plate', x0 + 74, y - 2, tw, 30)) box(x0 + 74, y - 2, tw, 30, '#1a0f0c', '#c9a45c');
    G.txt(fit(R.n + '　' + (TK.seen && !TK.seen(V.reg) ? '？' : ownTxt(V.reg)), tw - 44, 12), x0 + 74 + tw / 2, y + 13, 12, '#f0d896', 'center', G.FONT_S, 900); }

  /* ---------- 資訊卡（左下，卷軸）：左欄標籤＋右欄數值，按鈕放右側；高度取文字與按鈕兩者較高，行距跟字體設定走 ---------- */
  function cardBody(r) { if (reg) B.push({ x: r.cx, y: r.cy, w: r.w, h: r.h, t: 'card', f: () => {} }); }   /* 卡片本體：點卡片上不算點外面 */
  /* o＝{ t 標題, tag 標籤, tc 標籤色, rows [[標籤, 數值, 色]], btns [[字, 函式, 選項]], close } */
  function card(o) { const c = ctx(), fs = G.FS(), LH = Math.round(13 * fs) + 3, BH = 28, BS = 32, BW = 64, PAD = 12, nb = o.btns.length, cols = nb > 3 ? 2 : 1, br = Math.ceil(nb / cols), bcw = cols * BW + (cols - 1) * 6;
    /* 卷軸圖的紙面：左右各 11%h 是軸、上 15%h、下 13.5%h 是邊（ui_scroll_card 640×280 量的） */
    const w = Math.min(G.LW - 8 - G.SAFE.l, Math.round(330 * Math.max(1, fs / 1.15)) + (cols - 1) * 70), TH = Math.round(16 * fs) + 8;
    c.font = `900 ${14 * fs}px ${G.FONT_S}`; const tW = Math.min(c.measureText(o.t).width, 200 * fs); c.font = `700 ${12 * fs}px ${G.FONT}`; const gW = o.tag ? c.measureText(o.tag).width : 0;
    const kW = Math.max(...o.rows.map(q => c.measureText(q[0]).width), 0) + 10;
    let tagLine = false, h = 0; for (let k = 0; k < 2; k++) { const body = Math.max((o.rows.length + (tagLine ? 1 : 0)) * LH, br * BS - 4), inner = TH + body + 2 * 8; h = Math.round(inner / 0.715); tagLine = !!o.tag && tW + 12 + gW > w - 0.22 * h - 2 * PAD - 26 - 10; }   /* 標題列右邊留關閉鈕 */
    const cx = 4 + G.SAFE.l, cy = G.LH - h - 36 - G.SAFE.b; if (!K.h3('ui_scroll_card', cx, cy, w, h)) box(cx, cy, w, h, '#efe6d2', '#5a3a20', 6);
    const x0 = cx + Math.round(0.11 * h) + PAD, x1 = cx + w - Math.round(0.11 * h) - PAD, y0 = cy + Math.round(0.15 * h) + 8, r = { x: x0, y: y0, cx, cy, w, h }; cardBody(r);
    const bx = x1 - bcw, tw = bx - 12 - x0, s0 = 26;
    /* 標題列：名字＋標籤，右上關閉鈕 */
    G.txt(fit(o.t, tagLine || !o.tag ? x1 - s0 - 10 - x0 : x1 - s0 - 22 - gW - x0, 14), x0, y0 + TH / 2 - 2, 14, K.P.ink, 'left', G.FONT_S, 900);
    if (o.tag && !tagLine) G.txt(o.tag, x0 + tW + 12, y0 + TH / 2 - 1, 12, o.tc || K.P.sub, 'left', G.FONT, 700);
    const clx = x1 - s0, cly = y0 + TH / 2 - 2 - s0 / 2; if (!K.fix('ui_btn_close', clx, cly, s0, s0)) box(clx, cly, s0, s0, '#1a0f0c', '#c9a45c', s0 / 2); G.txt('×', clx + s0 / 2, cly + s0 / 2 + 1, 15, '#efe6d2', 'center', G.FONT, 900); if (reg) B.push({ x: clx - 8, y: cly - 8, w: s0 + 16, h: s0 + 16, t: '×', f: o.close });
    let y = y0 + TH; if (tagLine) { G.txt(fit(o.tag, tw, 12), x0, y + LH / 2 - 2, 12, o.tc || K.P.sub, 'left', G.FONT, 700); y += LH; }
    const yb = y; o.rows.forEach(([k, v, col]) => { const yy = y + LH / 2 - 2; G.txt(k, x0, yy, 12, K.P.dim); G.txt(fit(String(v), tw - kW, 12), x0 + kW, yy, 12, col || K.P.ink, 'left', G.FONT, 700); y += LH; });
    /* 按鈕：靠紙面右下角對齊（4 顆以上兩欄；最後一列貼底，不滿的列靠右） */
    const yB = cy + Math.round(0.865 * h) - 8 - BH; o.btns.forEach(([t, f, op], n) => { const row = Math.floor(n / cols), inRow = Math.min(cols, nb - row * cols), col = n % cols; btn(x1 - (inRow - col) * BW - (inRow - col - 1) * 6, yB - (br - 1 - row) * BS, BW, BH, t, f, Object.assign({ fs: 12 }, op || {})); }); return r; }
  /* ---------- r3.826：地圖卡改卷軸卡（依 WarCouncil 04_02 鄰境、05_03 據點情報、02_Mb 行軍中） ---------- */
  const NAVY = '#1e3a6e', RED = '#b8352a', SUB = '#7a6a58';
  const NEWC = () => TK.U2 && TK.U2.meta && TK.CARD && !U.oldHud;
  const ctOf = k => { if (V.ctK !== k) { V.ctK = k; V.ct = null; } return V.ct; };
  function drawRoute(path) { if (!path || path.length < 2) return; const c = ctx(), P = path.map(r => M.toS(D().R[r].xy[0], D().R[r].xy[1] - 8)); c.save(); c.setLineDash([7, 5]); c.lineWidth = 2.6; c.strokeStyle = 'rgba(20,12,6,.55)'; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x, y + 1) : c.moveTo(x, y + 1))); c.stroke();
    c.strokeStyle = '#f0c860'; c.lineWidth = 2; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.restore(); for (const [x, y] of [P[0], P[P.length - 1]]) { if (!TK.U2.draw('u2_route_dot', x - 9, y - 9, 18, 18)) { c.strokeStyle = '#f0c860'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 6, 0, 7); c.stroke(); } } }
  function regCard2(r0) { const R = D().R[r0], ids = D().RS[r0], mine = ids.filter(i => S().X[i].o === pf()).length, myC = ids.find(i => S().X[i].city && S().X[i].o === pf()), cap = S().F[pf()].capId, r1 = D().S[cap].r, pa = TK.path(r1, r0) || [r1], fog = TK.seen && !TK.seen(r0);
    const tab = ctOf('r' + r0) || 'look', en = tgtsOf().filter(q => D().S[q[0]].r === r0), lead = D().FB[pf()].lead, legs = Math.max(0, pa.length - 1), thr = TK.threats ? TK.threats().filter(a => (a.path || []).some(r => pa.includes(r))).length : 0;
    if (V.ctK2 !== r0) { V.ctK2 = r0; const [sx] = M.toS(R.xy[0], R.xy[1]); if (sx > G.LW * 0.45) { M.cam.x += (sx - G.LW * 0.28) / M.cam.z; if (M.clamp) M.clamp(); } }   /* 選中區域移到卡片左邊看得到 */
    const left = M.toS(R.xy[0], R.xy[1])[0] > G.LW * 0.5;   /* 鏡頭到底還在右半邊：卡片改放左邊 */
    drawRoute(pa); const close = () => { V.wsel = null; V.ctK2 = null; };
    const rows = tab === 'look' ? [['勢力', fog ? '？' : ownTxt(r0)], ['據點', ids.length + ' 處（我方 ' + mine + '）'], ['相鄰', R.adj.map(regName).join('、'), NAVY], ['路程', legs ? legs + ' 區' : '本區']]
      : [['可出征', en.length ? en.length + ' 處' : '沒有可以出征的據點', en.length ? NAVY : RED], ['出發地', M.siteName(cap)], ['沿途', thr ? '有敵軍出沒' : '平靜', thr ? RED : NAVY], ['埋伏', '在這一區埋伏敵軍', NAVY, () => panel({ k: 'march', reg: r0, u: [] })]];
    TK.CARD.draw({ noScene: 1, left, bgTap: close, title: myC ? '我方領地' : '鄰境', seal: '令', sub: R.n + (ids.some(i => S().X[i].city && D().S[i].main) ? '　' + R.city : ''), tabs: [['look', '查看'], ['plan', '規劃行軍']], tab, onTab: k => { V.ct = k; },
      main: legs ? regName(r1) + '　至　' + R.n : R.n, rows, spk: { n: lead, t: tab === 'look' ? '先看清前路，再發兵。' : en.length ? '要攻哪一處，請主公示下。' : '這一區沒有可以攻打的地方。' },
      back: close, act: tab === 'look' ? (myC ? ['進城', () => { V.wsel = null; goRegion(r0, myC); panel({ k: 'city', id: myC }); }] : ['查看區域', () => goRegion(r0)]) : ['出征', () => panel({ k: 'tgts', reg: r0 }), { off: !en.length, why: '這一區沒有可以出征的據點' }] }); }
  function siteCard2(id) { const s = D().S[id], x = S().X[id], inc = TK.mInc(id), fogd = x.o !== pf() && TK.seen && !TK.seen(s.r), mine = x.o === pf(), close = () => { V.site = null; }, bg0 = mine && TK.besieger(id), tab = ctOf('s' + id) || (bg0 ? 'mil' : 'sum');   /* 被圍：直接看軍情 */
    const tabs = [['sum', '概況'], ['mil', '軍情']].concat(mine && !x.city ? [['up', '建設']] : []), rows = [];
    if (tab === 'sum') { if (x.city) rows.push(['本丸', 'Lv' + x.hm + '・治安 ' + Math.round(x.dev.sec)]); else rows.push(['等級', 'Lv' + x.lv + '・產物 ' + s.prod + (s.port ? '・港' : '')]); rows.push(['人口', x.pop + '／' + TK.popCap(x)], ['收入', fogd ? '？' : TK.RES.filter(q => inc[q]).map(q => TK.RN[q] + inc[q]).join('　') || '無', '#2e7d32']); if (x.city) rows.push(['城主', fogd ? '？' : (x.lord || '—') + (x.dl ? '（委任：' + x.dl + '）' : '')]); if (mine && x.o && !TK.inGov(id)) rows.push(['統治範圍', '範圍外（金收入大減）', RED]); if (x.city === 0 && x.lord && !fogd) rows.push(['領主', x.lord]); if (x.q) rows.push(['工程', qName(x.q) + '・剩 ' + TK.qDays(x.q) + ' 日', '#9a5a10']); }
    else if (tab === 'mil') { rows.push(['駐軍', TK.garTxt(id) + (TK.seenTxt(id) ? '（' + TK.seenTxt(id) + '）' : '')], ['兵種', fogd ? '？' : TK.TT.filter(k => x.tr[k]).map(k => TK.ttName(k) + x.tr[k]).join('・') || '—'], ['城防', 'Lv' + x.def.lv]); const th = TK.threats ? TK.threats().filter(a => a.tgt === id) : []; { const bg = TK.besieger(id); if (mine || bg) rows.push(['存糧', bg ? '糧道被斷，' + (TK.storeDays(id) > 0 ? '剩餘 ' + TK.storeDays(id) + ' 日' : '已斷糧') : TK.storeDays(id) + ' 日', bg ? RED : NAVY, mine && bg ? () => { V.site = null; panel({ k: 'v2supply', site: id }); } : null]); } rows.push(['來襲', th.length ? th.length + ' 支・' + th.reduce((a, q) => a + TK.teams(q.tr), 0) + ' 隊' : '無', th.length ? RED : NAVY]); }
    else { const N = D().N; rows.push(['產出建物', 'Lv' + x.pb + '／' + N.siteBld.max], ['據點等級', 'Lv' + x.lv + '／' + N.siteLv.max], ['升城', x.lv >= N.siteLv.max ? '可以升城' : '據點等級升滿才能升城', x.lv >= N.siteLv.max ? '#2e7d32' : SUB]); }
    const rb = TK.EXP && TK.EXP.rb(id); if (rb && tab === 'sum') rows.push(['異狀', rb.k === 'yokai' ? '妖怪巢穴' : '賊寨', RED]);
    const goT = () => panel(mine ? { k: 'v2tgts', from: id, site: id, m: rb ? 'exp' : 'war', sel: rb ? id : null } : { k: 'v2tgts', site: id, sel: id, m: rb ? 'exp' : 'war' });   /* r3.833：合戰、探索、試煉都從「出征」進去；自己的城＝從這座城出發 */
    const act = mine ? (x.city ? ['進入內政', () => panel({ k: 'city', id })] : ['據點建設', () => panel({ k: 'site', id })]) : ['出征', x.o ? () => panel({ k: 'march', tgt: id, u: [] }) : goT];
    if (mine && tab === 'mil') act[0] = x.city ? '軍備' : '調兵', act[1] = () => panel(x.city ? { k: 'arms', id } : { k: 'xfer', id }); if (bg0 && tab === 'mil') act[0] = '送糧', act[1] = () => { V.site = null; panel({ k: 'v2supply', site: id }); };
    const sp = mine && x.city && x.lord ? x.lord : D().FB[pf()].lead;
    TK.CARD.draw({ scene: x.city ? 'hall' : 'village', cul: TK.CARD.cul(id), bgTap: close, title: x.city ? '城池情報' : '據點情報', seal: '令', sub: M.siteName(id) + '　' + (fogd ? '？' : fname(x.o)) + '・' + (x.city ? (x.cap && !fogd ? '主城' : '分城') : '據點'), tabs, tab, onTab: k => { V.ct = k; },
      main: tab === 'up' ? '據點建設' : tab === 'mil' ? (fogd && !TK.lastSeen(id) ? '守軍不明' : '駐軍 ' + TK.garTxt(id)) : M.siteName(id), rows, spk: { n: sp, t: mine ? (x.q ? '工程進行中，完工後再說。' : '這裡交給屬下看著。') : fogd ? '那一帶的情形還看不清楚。' : '要拿下這裡嗎？' }, back: close, act, act2: mine ? ['出征', goT] : null }); }
  function armyCard2(id) { const a = S().A.find(q => q.id === id), left = TK.eta(a), mine = a.f === pf(), close = () => { V.army = null; }, tab = ctOf('a' + id) || 'go', amb = a.mode === 'amb';
    drawRoute((a.path || []).slice(a.i || 0));
    const bes = a.mode === 'bes', x9 = a.tgt && S().X[a.tgt], sup9 = x9 && x9.sup ? x9.sup.n : 0, MD = amb ? (a.gd ? '守路' : '埋伏') : bes ? '圍城' : a.mode === 'fnt' ? '佯攻' : a.mode === 'rel' ? '接應' : a.mode === 'sup' ? '送糧' : a.rt ? '敗退' : a.bk ? '返回' : a.xp ? '探索' : a.mode === 'mv' ? (a.H.length ? '調兵・護送' : '調兵') : '出征';
    const n9 = TK.teams(a.tr), rows = tab === 'go' && bes ? [['圍城', M.siteName(a.tgt) + '・第 ' + (TK.day() - a.bs + 1) + ' 日'], ['守軍', TK.garTxt(a.tgt)], ['守軍兵糧', sup9 > 0 ? '約 ' + sup9 + ' 日' : '已斷糧', sup9 > 0 ? NAVY : '#2e7d32'], ['我軍', n9 + ' 隊・糧 ' + (a.fd < 0 ? '已斷' : (a.fd == null ? 120 : a.fd) + ' 日'), a.fd < 30 ? RED : NAVY, mine ? () => { V.army = null; panel({ k: 'v2supply', aid: a.id }); } : null]] : tab === 'go' ? [['軍勢', fname(a.f) + '・' + MD], [amb ? MD : '目標', amb ? regName(a.path[a.path.length - 1]) : a.ta ? ((S().A.find(q => q.id === a.ta) || { H: [] }).H[0] || '') + ' 的部隊' : M.siteName(a.tgt)], [a.mode === 'mv' ? '到達' : '抵達', left ? left + ' 日後（' + TK.mdTxt(TK.day() + left) + '）' : amb ? '還會等 ' + a.wait + ' 日' : '今天'], ['出征糧', a.fd < 0 ? '已斷糧' : '還有 ' + (a.fd == null ? 120 : a.fd) + ' 日', a.fd < 30 ? RED : NAVY, mine && !a.rt && !a.bk && a.H.length ? () => { V.army = null; panel({ k: 'v2supply', aid: a.id }); } : null]]
      : [['武將', a.H.join('、') || '—'], ['兵力', n9 + ' 隊' + (a.n0 && a.n0 !== n9 ? '（出發 ' + a.n0 + '）' : ''), a.n0 && n9 < a.n0 * 0.7 ? RED : NAVY], ...(mine && a.g ? [['軍資金', '金 ' + a.g]] : []), ...(a.fo ? [['押運', '糧 ' + a.fo + '（' + a.dy + ' 日份）']] : []), ['兵種', TK.TT.filter(k => a.tr[k]).map(k => TK.ttName(k) + a.tr[k]).join('・')]];
    TK.CARD.draw({ scene: 'march', cul: TK.CARD.cul(a.tgt || (TK.D.RS[a.path[a.path.length - 1]] || [])[0]), bgTap: close, title: amb ? MD + '中' : bes ? '圍城中' : a.hold > 0 && !(a.pos > 0) ? '待命中' : '行軍中', seal: '令', sub: fname(a.f) + (mine ? '' : '（敵軍）'), tabs: [['go', '行程'], ['hs', '兵力']], tab, onTab: k => { V.ct = k; },
      main: amb ? MD + '　' + regName(a.path[a.path.length - 1]) : bes ? '圍困 ' + M.siteName(a.tgt) : a.ta ? '送糧給 ' + ((S().A.find(q => q.id === a.ta) || { H: [] }).H[0] || '部隊') : '前往 ' + M.siteName(a.tgt), rows, spk: { n: a.H[0] || D().FB[a.f].lead, t: bes ? (sup9 > 0 ? '城裡還有存糧，再等等。' : '城裡已經沒糧了！') : left ? '行軍中，' + left + ' 日後抵達。' : amb ? '守在這裡，等他們過來。' : '即將接敵！' }, back: close,
      act2: !mine || a.rt || a.xp || a.mode === 'sup' ? null : bes ? ['勸降 ' + Math.round(TK.demandRate(a) * 100) + '%', () => { const r = TK.demand(a); if (Array.isArray(r)) { V.army = null; panel({ k: 'report', L: r }); } else toast(r === false ? '對方不肯投降' : r); }, { off: a.dm != null && TK.day() - a.dm < 10, why: '剛勸過，過幾日再說' }] : ['改道', () => { V.army = null; panel({ k: 'v2route', id: a.id }); }],
      act: mine && bes ? ['強攻', () => { V.army = null; TK.assault(a); TK.WAR.next(); }] : mine && !a.rt && !a.bk ? ['撤回', () => { TK.recall(a); V.army = null; toast('部隊已撤回'); }] : null }); }
  function drawCard(id) { if (NEWC()) return siteCard2(id); const s = D().S[id], x = S().X[id], inc = TK.mInc(id), fogd = x.o !== pf() && TK.seen && !TK.seen(s.r), mine = x.o === pf(), R = [], Bt = [];
    if (x.city) R.push(['本丸', 'Lv' + x.hm + '　治安 ' + Math.round(x.dev.sec)]); else { R.push(['等級', 'Lv' + x.lv + '　產物 ' + s.prod + (s.port ? '・港' : '')]); R.push(['產出', '建物 Lv' + x.pb]); }
    R.push(['人口', x.pop + '／' + TK.popCap(x)]);
    R.push(['收入', fogd ? '？' : TK.RES.filter(q => inc[q]).map(q => TK.RN[q] + inc[q]).join('　') || '無', K.P.ok]);
    R.push(['駐軍', fogd ? '？' : TK.teams(x.tr) + ' 隊（' + (TK.TT.filter(k => x.tr[k]).map(k => TK.ttName(k) + x.tr[k]).join(' ') || '—') + '）']);   /* 迷霧中看不到兵力 */
    R.push(['城防', 'Lv' + x.def.lv]);
    if (x.q) R.push(['工程', qName(x.q) + '　剩 ' + TK.qDays(x.q) + ' 日' + (TK.qs(x).length > 1 ? '　共 ' + TK.qs(x).length + ' 項' : ''), K.P.acc]);
    if (x.city) R.push(['城主', fogd ? '？' : (x.lord || '—') + (x.dl ? '（委任：' + x.dl + '）' : '')]);
    if (mine) { Bt.push([x.city ? '內政' : '建設', () => panel({ k: x.city ? 'city' : 'site', id }), { main: 1 }]); Bt.push([x.city ? '軍備' : '調兵', () => panel(x.city ? { k: 'arms', id } : { k: 'xfer', id })]); }
    else Bt.push(['出征', () => panel({ k: 'march', tgt: id, u: [] }), { main: 1 }]);
    if (TK.EXP) { const rb = TK.EXP.rb(id), tri = TK.EXP.isTrial(id); if (mine || !x.o) Bt.push([rb ? '討伐' : '探索', () => panel({ k: 'exp', id, m: 'exp' }), { main: !!rb }]); if (tri) Bt.push(['試煉', () => panel({ k: 'exp', id, m: 'trial' })]); }   /* 422 */
    card({ t: M.siteName(id), tag: (fogd ? '？' : fname(x.o)) + '・' + (x.city ? (x.cap && !fogd ? '主城' : fogd ? '城' : '分城') : '據點'), tc: mine ? K.P.ok : K.P.ng, rows: R, btns: Bt, close: () => { V.site = null; } }); }
  function drawRegCard(r0) { if (NEWC()) return regCard2(r0); const R = D().R[r0], ids = D().RS[r0], mine = ids.filter(i => S().X[i].o === pf()).length, myC = ids.find(i => S().X[i].city && S().X[i].o === pf()), Bt = [['進入', () => goRegion(r0), { main: !myC }]];   /* 我方城：直接進城內畫面 */
    if (myC) Bt.push(['進城', () => { V.wsel = null; goRegion(r0, myC); panel({ k: 'city', id: myC }); }, { main: 1 }]);
    else { const en = tgtsOf().filter(q => D().S[q[0]].r === r0); Bt.push(['出征', () => panel({ k: 'tgts', reg: r0 }), { main: 1, off: !en.length, why: '這一區沒有可以出征的據點' }]); Bt.push(['埋伏', () => panel({ k: 'march', reg: r0, u: [] })]); }
    card({ t: R.n + (ids.some(i => S().X[i].city && D().S[i].main) ? '　' + R.city : ''), rows: [['勢力', ownTxt(r0)], ['據點', ids.length + ' 處（我方 ' + mine + '）'], ['相鄰', R.adj.map(regName).join('、') + (R.sea.length ? '｜海路 ' + R.sea.map(regName).join('、') : ''), K.P.sub]], btns: Bt, close: () => { V.wsel = null; } }); }
  function drawArmyCard(id) { if (NEWC()) return armyCard2(id); const a = S().A.find(q => q.id === id), left = TK.eta(a), Bt = a.f === pf() ? [['撤回', () => { TK.recall(a); V.army = null; toast('部隊已撤回'); }]] : [];
    card({ t: fname(a.f) + (a.mode === 'amb' ? '　埋伏部隊' : '　出征部隊'), rows: [['武將', a.H.join('、')], ['兵力', TK.teams(a.tr) + ' 隊（' + TK.TT.filter(k => a.tr[k]).map(k => TK.ttName(k) + a.tr[k]).join(' ') + '）' + (a.fd < 0 ? '　斷糧' : ''), a.fd < 0 ? K.P.ng : K.P.ok],
      [a.mode === 'amb' ? '埋伏' : '目標', a.mode === 'amb' ? regName(a.path[a.path.length - 1]) + (left ? '（' + left + ' 日後到）' : '（剩 ' + a.wait + ' 日）') : M.siteName(a.tgt) + (left ? '（' + left + ' 日後到）' : '（今天到）')]], btns: Bt, close: () => { V.army = null; } }); }

  /* ======================= 面板 ======================= */
  function closeBtn(x, y, s) { if (TK.U2 && TK.U2.draw('u2_btn_close', x, y, s, s)) {} else if (!K.fix('ui_btn_close', x, y, s, s)) box(x, y, s, s, '#1a0f0c', '#c9a45c', s / 2); G.txt('×', x + s / 2, y + s / 2 + 1, s * 0.55, '#efe6d2', 'center', G.FONT, 900);   /* r3.826：舊框也換新關閉鈕 */ if (reg) B.push({ x: x - 8, y: y - 8, w: s + 16, h: s + 16, t: '×', f: closePanel }); }   /* 看起來 30、按得到 46 */
  function frame(title, w, h) { if (h >= G.LH - 32 && w >= 400) { w = Math.min(780, G.LW - 20); h = G.LH - 16 - G.SAFE.t - G.SAFE.b; }   /* r3.826：全高的清單頁一律同尺寸（寬 min(780, 畫面−20)）；小對話框照內容 */
    const x = (G.LW - w) / 2, y = Math.max(6 + G.SAFE.t, (G.LH - h) / 2), c = ctx();
    c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(0, 0, G.LW, G.LH); if (!(TK.U2 && TK.U2.draw('u2_card', x, y, w, h))) K.washi(x, y, w, h);   /* r3.826：舊框也用卷軸卡紙框 */
    c.font = `900 ${14 * G.FS()}px ${G.FONT_S}`; const tw = Math.min(w - 80, c.measureText(title).width + 64);
    if (TK.U2 && TK.U2.draw('u2_ink_tag', x + 2, y - 8, tw + 36, 42)) {} else if (!K.h3('ui_title_plate', x + 10, y - 2, tw, 30)) box(x + 10, y - 2, tw, 30, '#1a0f0c', '#c9a45c');
    G.txt(fit(title, tw - 40, 14), x + 10 + tw / 2, y + 13, 14, '#f0d896', 'center', G.FONT_S, 900); closeBtn(x + w - 36, y + 3, 30);
    setPal(K.P);
    if (reg) V.pnlBox = { x, y, w, h }; return { x, y, w, h, tr: x + 10 + tw }; }   /* tr＝標題牌右緣（標題列右邊的字要閃開） */
  function closePanel() { if (V.pnl && V.pnl.k === 'war') return; if (V.pnl && V.pnl.k === 'prop') V.propHide = S().t;   /* 提議關掉＝這回合先不回 */ V.saves2 = null; const p = V.pnl; V.pnl = p && p.back ? p.back : null; if (p && p.k === 'city' && !p.back) V.site = null;   /* r3.833：離開城內＝直接回區域地圖，不再停在城池情報 */ V.sc = 0; if (p && p.nx && TK.WAR && !V.pnl) TK.WAR.next(); if (p && p.no) p.no(); }   /* 快進結果卡關掉＝接下一仗；確認窗關掉＝取消 */
  function drawPanel() { if (V.pnl && V.pnl.k === 'march' && !V.pnl.old && (V.pnl.tgt || V.pnl.reg) && U.ext.v2march) V.pnl = { k: 'v2march', tgt: V.pnl.reg ? null : V.pnl.tgt, reg: V.pnl.reg || null, from: V.pnl.from || null, step: V.pnl.from ? 'form' : 'from', back: V.pnl.back || null };   /* r3.826：埋伏也用新版出征 */   /* r3.826：出征改用新版（出發城 → 編成 → 配備 → 戰前軍議）；埋伏仍用舊版 */
    if (V.pnl && V.pnl.k === 'lord' && U.ext.v2lord) V.pnl = { k: 'v2lord', id: V.pnl.id, back: V.pnl.back || null };   /* r3.826：任命城主改用新版（現任 → 候選比較） */
    if (V.pnl && V.pnl.k === 'arms' && U.ext.v2arms) V.pnl = { k: 'v2arms', id: V.pnl.id, back: V.pnl.back || null };
    if (V.pnl && V.pnl.k === 'xfer' && U.ext.v2xfer) V.pnl = { k: 'v2xfer', id: V.pnl.id, tr: {}, back: V.pnl.back || null };   /* r3.826：調兵、調任、探索／試煉改用新版卷軸卡 */
    if (V.pnl && V.pnl.k === 'hmove' && U.ext.v2hmove) V.pnl = { k: 'v2hmove', n: V.pnl.n, back: V.pnl.back || null };
    if (V.pnl && (V.pnl.k === 'heroes' || V.pnl.k === 'pris') && !V.pnl.old && U.ext.v2heroes) V.pnl = { k: 'v2heroes', tab: V.pnl.k === 'pris' ? 'cap' : V.pnl.tab, sel: V.pnl.sel, at: V.pnl.at, back: V.pnl.back || null };   /* r3.826：人事改用清單＋詳情（舊頁留給特性、關係） */
    if (V.pnl && V.pnl.k === 'tgts' && !V.pnl.old && U.ext.v2tgts) V.pnl = { k: 'v2tgts', reg: V.pnl.reg, back: V.pnl.back || null };   /* r3.826：出征目標（合戰／探索／試煉） */
    if (V.pnl && V.pnl.k === 'mil' && !V.pnl.old && U.ext.v2mil) V.pnl = { k: 'v2mil', back: V.pnl.back || null };   /* r3.826：駐軍、領地改用清單＋詳情 */
    if (V.pnl && (V.pnl.k === 'visit' || V.pnl.k === 'learn') && !V.pnl.old && U.ext['v2' + V.pnl.k]) V.pnl = { k: 'v2' + V.pnl.k, n: V.pnl.n, back: V.pnl.back || null };   /* r3.826：學習、訪才改 C 版型 */
    if (V.pnl && V.pnl.k === 'trade' && !V.pnl.old && U.ext.v2trade) V.pnl = { k: 'v2trade', tab: V.pnl.tab, back: V.pnl.back || null };   /* r3.826：貿易改 C 版型 */
    if (V.pnl && V.pnl.k === 'intel' && !V.pnl.old && U.ext.v2intel) V.pnl = { k: 'v2intel', tab: V.pnl.tab === 'ch' ? 'chron' : V.pnl.tab, back: V.pnl.back || null };   /* r3.826：情報改 C 版型 */
    if (V.pnl && V.pnl.k === 'tech' && !V.pnl.old && U.ext.v2tech) V.pnl = { k: 'v2tech', br: V.pnl.br, sel: V.pnl.sel, back: V.pnl.back || null };   /* r3.826：研發改 C 版型 */
    if (V.pnl && V.pnl.k === 'shuren' && !V.pnl.old && U.ext.v2shuren) V.pnl = { k: 'v2shuren', id: V.pnl.id, n: V.pnl.n, back: V.pnl.back || null };   /* r3.826：修練所改 C 版型 */
    if (V.pnl && (V.pnl.k === 'news' || V.pnl.k === 'gushin') && !V.pnl.old && U.ext['v2' + V.pnl.k]) V.pnl = { k: 'v2' + V.pnl.k, L: V.pnl.L, back: V.pnl.back || null };   /* r3.826：天下動向、家臣具申改 C 版型 */
    if (V.pnl && V.pnl.k === 'site' && !V.pnl.old && U.ext.v2site && S().X[V.pnl.id] && !S().X[V.pnl.id].city) V.pnl = { k: 'v2site', id: V.pnl.id, back: V.pnl.back || null };   /* r3.826：據點建設改卷軸卡 */
    if (V.pnl && V.pnl.k === 'hero' && !V.pnl.old && U.ext.v2hero) V.pnl = Object.assign({}, V.pnl, { k: 'v2hero' });   /* r3.826：選武將（監工、研究）改 C 版型 */
    if (V.pnl && V.pnl.k === 'dact' && !V.pnl.old && U.ext.v2dact) V.pnl = { k: 'v2dact', g: V.pnl.g, a: V.pnl.a, back: V.pnl.back || null };   /* r3.826：交涉改 C 版型（條件 → 使者） */
    if (V.pnl && V.pnl.k === 'report' && !V.pnl.old && U.ext.v2report) V.pnl = Object.assign({}, V.pnl, { k: 'v2report' });   /* r3.826：戰報改 C 版型 */
    if (V.pnl && V.pnl.k === 'exit' && !V.pnl.old && U.ext.v2exit) V.pnl = { k: 'v2exit', to: V.pnl.to, from: V.pnl.from, back: V.pnl.back || null };   /* r3.826：跨區出口改 C 版型 */
    if (V.pnl && V.pnl.k === 'dipl' && !V.pnl.old && U.ext.v2dipl) V.pnl = { k: 'v2dipl', sel: V.pnl.sel, back: V.pnl.back || null };   /* r3.826：外交改 C 版型 */
    if (V.pnl && V.pnl.k === 'list' && !V.pnl.old && U.ext.v2sites) V.pnl = { k: 'v2sites', back: V.pnl.back || null };
    if (V.pnl && V.pnl.k === 'reward' && !V.pnl.old && U.ext.v2reward) V.pnl = { k: 'v2reward', n: V.pnl.n, back: V.pnl.back || null };   /* r3.826：賞賜武將改用新版（名物仍用原本的頁） */
    if (V.pnl && V.pnl.k === 'exp' && U.ext.v2exp) V.pnl = { k: 'v2exp', id: V.pnl.id, m: V.pnl.m || 'exp', lv: V.pnl.lv, back: V.pnl.back || null };   /* r3.826：軍備改用新版（募兵、訓練、築防） */
    const p = V.pnl; if (reg) V.pnlBox = null; const bk = p.back && U.ext[p.back.k]; if (bk && bk.bg) { const r0 = reg; reg = false; bk.bg(p.back); reg = r0; } try { (({ from: pFrom, pickGen: pPickGen, mil: pMil, arms: pArms, hero: pHero, march: pMarch, wisel: pWisel, xfer: pXfer, report: pReport, tech: pTech, exit: pExit, load: pLoad, sys: pSys, list: pList, site: pSite, pickH: pPickH, pickB: pPickB, lord: pLord, tgts: pTgts, confirm: pConfirm })[p.k] || (U.ext[p.k]) || (TK.WAR && TK.WAR.panels[p.k]))(p); } finally { setPal(K.L); } }   /* U.ext：其他檔的面板（416 人事） */
  function scrollList(f, n, rowH, draw) { const top = f.y + 34, hh = f.h - 42; maxSc = Math.max(0, n * rowH - hh); V.sc = Math.max(0, Math.min(maxSc, V.sc));
    clip(f.x + 6, top, f.w - 12, hh, () => { const reg0 = reg; for (let i = 0; i < n; i++) { const y = top + i * rowH - V.sc; if (y + rowH < top || y > top + hh) continue; reg = reg0 && y >= top - 2 && y + rowH <= top + hh + 2; draw(i, y); } reg = reg0; });
    if (maxSc > 0) { const c = ctx(), bh = Math.max(20, hh * hh / (hh + maxSc)), by = top + (hh - bh) * (V.sc / maxSc); c.fillStyle = 'rgba(227,194,122,.4)'; c.fillRect(f.x + f.w - 6, by, 3, bh); } }

  function pExit(p) { const f = frame('往哪一區？', 280, 60 + p.to.length * 34); p.to.forEach((r, i) => btn(f.x + 16, f.y + 38 + i * 34, f.w - 32, 32, '→ ' + regName(r) + '（' + ownTxt(r) + '）', () => goRegion(r, null, p.from), { fs: 13 })); }
  function slotTxt(k, s) { if (!s) return '（空）'; const d = new Date(s.at), f = D().FB[s.pf]; return (f ? f.n : '?') + '　' + TK.timeTxt(s.t) + '　' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function pLoad() { const f = frame('讀取存檔', 420, 200); (V.saves || []).forEach(([k, s], i) => { const y = f.y + 40 + i * 36;
      G.txt(k === 'auto' ? '自動' : '欄 ' + k, f.x + 16, y + 14, 13, C.gold); G.txt(slotTxt(k, s), f.x + 60, y + 14, 13, s ? C.ink : C.dim);
      btn(f.x + f.w - 70, y + 2, 56, 32, '讀取', () => { if (!TK.restore(k)) return toast('讀取失敗'); U.open('world'); toast('已讀取：' + TK.timeTxt()); }, { off: !s, fs: 13 }); }); }
  /* r3.819：跟劇情模式一樣，3 秒內連點「系統」5 次開測試頁（test.html 一律開） */
  let sysT = []; U.dev = () => !!U.devOn || /test\.html$/.test(location.pathname);
  function sysTap() { const t = performance.now(); sysT = sysT.filter(q => t - q < 3000).concat(t); if (!U.dev() && sysT.length >= 5) { U.devOn = true; sysT = []; toast('已開啟測試頁'); } }
  function pSys() { const f = frame('系統', 500, 262); if (U._sysR && reg) B.push({ x: U._sysR[0], y: U._sysR[1], w: U._sysR[2], h: U._sysR[3], t: '_sys', f: () => sysTap() });   /* 面板開著也能連點 */ if (U.dev() && U.ext.tktest) btn(f.x + f.w - 150, f.y + 6, 80, 28, '測試', () => panel({ k: 'tktest', back: { k: 'sys' } }), { fs: 13 }); if (!V.saves2) V.saves2 = ['auto', 1, 2, 3].map(k => [k, TK.peek(k)]);
    V.saves2.forEach(([k, s], i) => { const y = f.y + 38 + i * 40;
      G.txt(k === 'auto' ? '自動' : '欄 ' + k, f.x + 16, y + 16, 14, C.gold); G.txt(fit(slotTxt(k, s), 250, 13), f.x + 64, y + 16, 13, s ? C.ink : C.dim);
      if (k !== 'auto') btn(f.x + f.w - 148, y + 1, 64, 30, '存檔', () => { if (TK.save(k)) { toast('已存到欄 ' + k); V.saves2 = null; } else toast('存檔失敗'); }, { fs: 13 });
      btn(f.x + f.w - 78, y + 1, 64, 30, '讀取', () => { if (!TK.restore(k)) return toast('讀取失敗'); V.saves2 = null; V.pnl = null; V.site = null; U.open('world'); toast('已讀取：' + TK.timeTxt()); }, { off: !s, fs: 13 }); });
    btn(f.x + 16, f.y + f.h - 40, 160, 32, '回首頁（自動存檔）', () => { TK.save('auto'); V.saves2 = null; TK.exit(); }, { fs: 13 });
    G.txt('每 10 天自動存一次', f.x + 190, f.y + f.h - 24, 13, C.dim); }

  /* ---------- 領地一覽 ---------- */
  function pList() { const f = frame('內政：領地一覽', Math.min(640, G.LW - 40), G.LH - 30), ids = TK.sitesOf(pf()).sort((a, b) => (S().X[b].city - S().X[a].city) || (a < b ? -1 : 1));
    G.txt('城 ' + ids.filter(i => S().X[i].city).length + '・據點 ' + ids.filter(i => !S().X[i].city).length, f.x + f.w - 44, f.y + 15, 12, C.sub, 'right');
    scrollList(f, ids.length, 40, (i, y) => { const id = ids[i], x = S().X[id], s = D().S[id], inc = TK.mInc(id);
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      G.txt(fit(M.siteName(id), 120, 13), f.x + 18, y + 20, 13, x.city ? C.gold : C.ink, 'left', G.FONT_S, 900);
      G.txt(fit(regName(s.r), 54, 12), f.x + 146, y + 20, 12, C.sub);
      G.txt(fit(x.city ? (x.cap ? '主城' : '分城') + ' Lv' + x.hm : '據點 Lv' + x.lv, 84, 12), f.x + 206, y + 20, 12, C.sub);   /* 量寬截字，不疊到收入欄 */
      G.txt(fit(TK.RES.filter(r => inc[r]).map(r => TK.RN[r] + inc[r]).join(' '), (x.q ? f.x + f.w - 156 : f.x + f.w - 100) - (f.x + 296), 12), f.x + 296, y + 20, 12, C.ok);
      if (x.q) G.txt(fit(qName(x.q) + '　剩 ' + TK.qDays(x.q) + ' 日', 140 - 90 + 80, 12), f.x + f.w - 150, y + 20, 12, '#ffb040');
      btn(f.x + f.w - 86, y + 5, 66, 30, x.city ? '內政' : '建設', () => { goRegion(s.r, id); panel({ k: x.city ? 'city' : 'site', id }); }, { fs: 12 }); }); }

  /* ---------- 城 ---------- */
  function secHead(x, y, w, label, right) { G.txt(label, x, y, 12, K.P.acc, 'left', G.FONT_S, 900); if (right) G.txt(right, x + w, y, 12, K.P.sub, 'right');
    const dy = Math.round(6 * G.FS()) + 3; if (!K.h3('ui_divider', x, y + dy, w, 5)) { const c = ctx(); c.fillStyle = K.P.line; c.fillRect(x, y + dy + 1, w, 1); } }   /* 線跟字高走，大字不壓線 */
  /* ---------- 據點 ---------- */
  function pSite(p) { const id = p.id, x = S().X[id], s = D().S[id], N = D().N, f = frame(M.siteName(id) + '　據點 Lv' + x.lv, Math.min(600, G.LW - 30), 262), inc = TK.mInc(id);
    let y = f.y + 36; G.txt(regName(s.r) + '｜產物 ' + s.prod + (s.port ? '・港' : '') + '｜人口 ' + x.pop + '／' + TK.popCap(x) + '｜每月 ' + (TK.RES.filter(r => inc[r]).map(r => TK.RN[r] + inc[r]).join(' ') || '無'), f.x + 14, y, 13, C.sub);
    if (x.q) G.txt('工程中：' + qName(x.q) + '（剩 ' + TK.qDays(x.q) + ' 日）', f.x + 14, y + 16, 12, '#ffb040');
    y += 30;
    const row = (label, info, ok, cost, t, fn, why) => { box(f.x + 14, y, f.w - 28, 48, C.row2, 'rgba(227,194,122,.25)');
      G.txt(label, f.x + 24, y + 14, 14, C.gold, 'left', G.FONT_S, 900); G.txt(fit(info, f.w - 150, 12), f.x + 24, y + 34, 12, cost && !TK.afford(pf(), cost) ? C.red : C.sub);
      btn(f.x + f.w - 108, y + 9, 84, 30, t, fn, { main: 1, fs: 13, off: !ok, why }); y += 54; };
    const pm = N.siteBld.max, lm = N.siteLv.max, pc = x.pb < pm ? TK.pbCost(x.pb + 1, x) : null, lc = x.lv < lm ? TK.lvCost(x.lv + 1, x) : null;
    row('產出建物 Lv' + x.pb + '／' + pm + '（' + s.prod + ' ' + (N.siteProd[x.pb] || 0) * 3 + '／月）', pc ? '→ Lv' + (x.pb + 1) + '：' + TK.costTxt(pc) + '　工期 ' + TK.timeOf(x.pb + 1, x) * 10 + ' 日　產出 ' + N.siteProd[x.pb + 1] * 3 : '已達最高等級', !!pc && !x.q, pc, x.pb ? '升級' : '建造', () => U.supPick('派誰監工產出建物？', n => TK.upPb(pf(), id, 0, n), p), pc ? '已有工程進行中' : '已達最高等級');
    row('據點等級 Lv' + x.lv + '／' + lm, lc ? '→ Lv' + (x.lv + 1) + '：' + TK.costTxt(lc) + '　工期 ' + TK.timeOf(x.lv + 1, x) * 10 + ' 日　人口上限 +' + N.popSiteLv : '已達最高等級', !!lc && !x.q, lc, '升級', () => U.supPick('派誰監工據點升級？', n => TK.upLv(pf(), id, 0, n), p), lc ? '已有工程進行中' : '已達最高等級');
    row('升為分城', x.lv < lm ? '據點等級升滿（Lv' + lm + '）才能升城' : TK.costTxt(N.toCity.c) + '　工期 ' + N.toCity.t * 10 + ' 日　升城後可開發、蓋建築' + (s.main ? '，改稱「' + D().R[s.r].city + '」' : ''), x.lv >= lm && !x.q, x.lv >= lm ? N.toCity.c : null, '升城', () => U.supPick('派誰監工升城？', n => TK.toCity(pf(), id, 0, n), p), x.lv < lm ? '據點等級要先升滿' : '已有工程進行中'); }

  /* ---------- 選武將（開發） ---------- */
  function pPickH(p) { const x = S().X[p.id], si = TK.DEV[p.item][1], f = frame('派誰開發「' + TK.DEV[p.item][0] + '」？', Math.min(480, G.LW - 40), G.LH - 30);
    const L = TK.heroesOf(pf()).sort((a, b) => (S().H[a].busy - S().H[b].busy) || TK.hs(b)[si] - TK.hs(a)[si]);
    G.txt('目前 ' + Math.round(x.dev[p.item]), f.x + f.w - 44, f.y + 15, 13, C.sub, 'right');
    scrollList(f, L.length, 40, (i, y) => { const n = L[i], h = D().HB[n], hs = TK.hs(n), busy = S().H[n].busy, g = TK.devGain(x, p.item, n);
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      G.txt(n, f.x + 18, y + 20, 13, busy ? C.dim : C.ink, 'left', G.FONT_S, 900); G.txt(BODY[si] + ' ' + hs[si], f.x + 170, y + 20, 13, C.gold);
      G.txt(busy ? '正在忙' : '+' + g, f.x + 240, y + 20, 13, busy ? C.dim : C.ok);
      btn(f.x + f.w - 86, y + 5, 66, 30, '派遣', () => { if (res(TK.dev(pf(), p.id, p.item, n))) { V.pnl = p.back; jobGo(n, p.back); } }, { fs: 12, off: busy, why: '正在忙' }); }); }

  /* ---------- 選建物 ---------- */
  function pPickB(p) { const x = S().X[p.id], s = D().S[p.id], N = D().N, ks = Object.keys(N.bld).filter(k => k !== 'honmaru' && (!N.bld[k].port || (s.port && (!p.tile || !TK.CG || TK.CG.can(p.id, ...TK.CG.unkey(p.tile), k) === true)))),   /* 420：港口要靠水的格子 */ f = frame('蓋什麼？', Math.min(560, G.LW - 40), G.LH - 30);
    const EF = { souko: '倉庫儲量', heiei: '補兵、訓練', kobo: '攻城器具', kenkyu: '研發', kojo: '武將學習', minato: '航路、通商' };
    scrollList(f, ks.length, 40, (i, y) => { const k = ks[i], b = N.bld[k], c = TK.bldCost(k, 1, x), have = x.b.some(q => q && q.k === k);
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      G.txt(b.n + (have ? '（已有）' : ''), f.x + 18, y + 20, 13, C.ink, 'left', G.FONT_S, 900);
      const ef = b.comPt ? '商業 +' + b.comPt + '／級' : b.agrPt ? '農業 +' + b.agrPt + '／級' : b.goldF ? '金 +' + b.goldF + '／級' : b.gold ? '金 +' + b.gold * 100 + '%／級' : b.food ? '糧 +' + b.food * 100 + '%／級' : b.wood ? '木 +' + b.wood + '／級' : b.stone ? '石 +' + b.stone + '／級' : b.iron ? '鐵 +' + b.iron + '／級' : EF[k] || '';
      G.txt(ef, f.x + 120, y + 20, 13, C.sub); G.txt(TK.costTxt(c) + '・' + TK.timeOf(1, x) * 10 + '日', f.x + 270, y + 20, 13, TK.afford(pf(), c) ? C.ok : C.red);
      btn(f.x + f.w - 86, y + 5, 66, 30, '建造', () => U.supPick('派誰監工「' + b.n + '」？', n => TK.build(pf(), p.id, p.slot, k, 0, p.tile, n), p.back), { fs: 12, off: TK.qFull(x), why: '同時施工已滿' }); }); }

  /* ---------- 任命城主 ---------- */
  function pLord(p) { const x = S().X[p.id], f = frame('任命「' + M.siteName(p.id) + '」城主', Math.min(520, G.LW - 40), G.LH - 30), L = [''].concat(TK.heroesOf(pf()).sort((a, b) => (TK.hs(b)[3] + TK.hs(b)[2]) - (TK.hs(a)[3] + TK.hs(a)[2])));
    scrollList(f, L.length, 40, (i, y) => { const n = L[i], h = n && D().HB[n], hs = n ? TK.hs(n) : [], cur = Object.keys(S().X).find(k => S().X[k].lord === n && n);
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      G.txt(n || '（不設城主）', f.x + 18, y + 20, 13, C.ink, 'left', G.FONT_S, 900);
      if (h) { G.txt('政 ' + hs[3] + '　智 ' + hs[2], f.x + 150, y + 20, 13, C.gold); if (cur) G.txt('現任 ' + M.siteName(cur) + ' 城主', f.x + 250, y + 20, 13, C.dim); }
      btn(f.x + f.w - 86, y + 5, 66, 30, x.lord === n ? '現任' : '任命', () => { if (res(TK.setLord(pf(), p.id, n))) { V.pnl = p.back; if (n && TK.CL && TK.CL.scene) TK.CL.scene({ f: pf(), L: TK.D.FB[pf()].lead === n ? '' : TK.D.FB[pf()].lead, R: n, k: 'lord', v: { C: M.siteName(p.id) } }); } }, { fs: 12, off: x.lord === n && !!n }); }); }

  /* ---------- 武將一覽 ---------- */
  function lvTxt() { const s = S().F[pf()]; return TK.TT.map(k => TK.ttName(k) + s.lv[k]).join('　'); }

  /* ======================= 軍事（2A） ======================= */
  const trTxt = tr => TK.TT.filter(k => tr[k]).map(k => TK.ttName(k) + tr[k]).join(' ') || '無';
  /* ---------- 研發（410） ---------- */
  function para(t, x, y, w, s, col, lh) { const c = ctx(); c.font = `700 ${s * G.FS()}px ${G.FONT}`; const P = t.split('；'), L = [];   /* 多個效果：一項一行（前面加・），太長再折行 */
    for (const q of P) G.wrap((P.length > 1 ? '・' : '') + q, P.length > 1 ? w - 14 : w).forEach((l, j) => L.push(j && P.length > 1 ? '　' + l : l));   /* 只有多項時才縮排（縮排算進寬度） */
    L.forEach((l, i) => G.txt(l, x, y + i * lh, s, col)); return L.length; }
  const TBI = { nai: 'icon_tech_domestic', jo: 'icon_tech_fortification', ki: 'icon_tech_machinery', hei: 'icon_tech_tactics', rei: 'icon_tech_spirit' };
  const houseIc = f => { const c = D().FB[f] && D().FB[f].crest; return c ? 'icon_tech_house_' + c.slice(-2) : null; };
  TK.techIcon = (br, fac) => (br === 'fac' ? houseIc(fac) : TBI[br]);   /* 研發圖示（第三批）：五支共用分支圖，專屬科技用各家家紋典籍 */
  function pTech(p) { const f = frame('研發', Math.min(780, G.LW - 20), G.LH - 12), F0 = pf(), fs = S().F[F0], T = D().T, BR = T.br, gain = TK.rpGain(F0), X0 = f.x + 16, W = f.w - 32;
    const DW = 214, GW = W - DW - 12; maxSc = 0;   /* 左：科技格；右：說明 */
    let y = f.y + 38;
    /* 研發中 */
    G.txt('研發點　每月 +' + Math.round(gain * 3) + (fs.rp ? '　累積 ' + Math.round(fs.rp) : ''), X0, y + 8, 12, C.ink, 'left', G.FONT, 900);
    btn(X0 + W - 120, y - 4, 120, 28, '派武將研究', () => panel({ k: 'hero', title: '派誰研究？', si: 2, gain: n => '+' + TK.studyGain(F0, n) + ' 研發點', go: n => TK.study(F0, n), back: p }), { fs: 12, off: !fs.rs.length || !fs.cmd, why: !fs.rs.length ? '要先選一項研發' : '命令不足' });
    const sl = TK.techSlots(F0), sw = (W - 8 * (sl - 1)) / sl;
    for (let i = 0; i < sl; i++) { const o = fs.rs[i], x0 = X0 + i * (sw + 8), yy = y + 20;
      if (!K.nine('ui_slot_frame', x0, yy, sw, 30, 0.3)) box(x0, yy, sw, 30, C.row2, C.line);
      if (!o) { G.txt('（空）', x0 + sw / 2, yy + 15, 12, C.dim, 'center'); continue; }
      const need = TK.techCost(F0, o.n, o.to).rp, left = Math.max(0, need - o.p), et = gain ? Math.ceil(left / (gain / fs.rs.length)) : 0;
      G.txt(fit(o.n + ' Lv' + o.to, 110, 12), x0 + 10, yy + 15, 12, C.ink, 'left', G.FONT_S, 900);
      K.bar(x0 + 124, yy + 10, sw - 124 - 70, 10, o.p / need);
      G.txt(gain ? '約 ' + et * 10 + ' 日' : '無研發點', x0 + sw - 10, yy + 15, 12, gain ? C.sub : C.red, 'right'); }
    y += 58;
    /* 分頁 */
    { const tw = Math.min(90, Math.floor((f.x + f.w - 14 - X0) / BR.length)), ic = tw >= 80; BR.forEach(([k, n], i) => btn(X0 + i * tw, y - 4, tw - 4, 32, n, () => { p.br = k; p.sel = null; }, { fs: 13, on: p.br === k, icon: ic ? TK.techIcon(k, F0) : null })); }   /* r3.825：窄畫面分支鍵縮寬，「專屬」不超出 */
    y += 34;
    const L = T.list.filter(q => q.br === p.br), top = y, bot = f.y + f.h - 10;
    const card = (q, cx, cy, cw, ch) => { const st = TK.techState(F0, q.n), on = p.sel === q.n, lock = st.k === 'lock';
      if (!K.nine(lock ? 'ui_slot_lock' : 'ui_slot_frame', cx, cy, cw, ch, 0.3)) box(cx, cy, cw, ch, lock ? 'rgba(0,0,0,.25)' : C.row2, C.line);
      if (on) { const c = ctx(); c.strokeStyle = '#b8352a'; c.lineWidth = 2; G.rr(cx + 1, cy + 1, cw - 2, ch - 2, 4); c.stroke(); }
      const ly = cy + ch - 11, wide = cw >= 150;
      G.txt(fit(q.n, cw - (wide ? 46 : 14), 14), cx + 8, cy + (wide ? ch / 2 : 5 + 7 * G.FS()), 14, lock ? '#cdbfa6' : C.ink, 'left', G.FONT_S, 900);   /* 窄卡：名稱一行、下一行等級點＋狀態；寬卡（專屬）：一行 */
      const px = wide ? cx + cw - 66 : cx + 11, py = wide ? cy + ch / 2 : ly;
      for (let j = 0; j < 3; j++) { const c = ctx(); c.beginPath(); c.arc(px + j * 9, py, 3, 0, 7); c.fillStyle = j < st.lv ? '#c9a45c' : lock ? 'rgba(205,191,166,.35)' : 'rgba(90,74,58,.35)'; c.fill(); }
      const rx = cx + cw - 8, ry = wide ? cy + ch / 2 : ly;
      if (lock) K.icon('ui_slot_lock_icon', rx - 7, ry - 1, 13);
      else if (st.k === 'run') K.bar(wide ? rx - 34 : px + 26, ry - 4, wide ? 34 : rx - px - 26, 8, st.r.p / TK.techCost(F0, q.n, st.r.to).rp);
      else if (st.k === 'max') G.txt('最高', rx, ry, 12, C.gold, 'right', G.FONT, 900);
      else G.txt(TK.techCost(F0, q.n, st.lv + 1).rp + (wide ? ' 點' : ''), rx, ry, 12, C.sub, 'right');   /* 窄卡只寫數字（說明欄寫「研發點」） */
      if (reg) B.push({ x: cx, y: cy, w: cw, h: ch, t: q.n, f: () => { p.sel = q.n; } }); };
    if (p.br === 'fac') { const own = L.filter(q => q.fac === F0), rest = L.filter(q => q.fac !== F0), A = own.concat(rest), cols = 4, gap = 6, cw = (GW - gap * (cols - 1)) / cols, rh = Math.min(43, (bot - top) / Math.ceil(A.length / cols)), ch = rh - 5;
      scrollBox(X0, top, GW, bot - top, Math.ceil(A.length / cols) * rh, (oy) => A.forEach((q, i) => { const cy = top + Math.floor(i / cols) * rh - oy; if (cy + ch < top || cy > bot) return; const r0 = reg; reg = r0 && cy >= top - 1 && cy + ch <= bot + 1; card(q, X0 + (i % cols) * (cw + gap), cy, cw, ch); reg = r0; }));
      if (!p.sel) p.sel = own[0] && own[0].n; }
    else { const tiers = [1, 2, 3, 4, 5], rh = Math.min(54, (bot - top) / 5), lw = 46, gap = 6, mx = Math.max(...tiers.map(t => L.filter(q => q.t === t).length)), cw = Math.min(132, (GW - lw - gap * (mx - 1)) / mx);
      tiers.forEach((t, i) => { const cy = top + i * rh, R = L.filter(q => q.t === t); G.txt('第' + '一二三四五'[i] + '階', X0 + lw / 2 - 2, cy + (rh - 4) / 2, 13, C.gold, 'center', G.FONT_S, 900);
        R.forEach((q, j) => card(q, X0 + lw + j * (cw + gap), cy, cw, rh - 6)); });
      if (!p.sel && L.length) p.sel = L[0].n; }
    /* 說明 */
    const q = p.sel && TK.techOf(p.sel), dx = X0 + GW + 12, dy = top, dh = bot - top; box(dx, dy, DW, dh, C.row2, C.line);
    if (!q) return; const st = TK.techState(F0, q.n), tx = dx + 12, tw = DW - 24, L13 = Math.round(13 * G.FS()) + 4, L12 = Math.round(12 * G.FS()) + 4; let yy = dy + 16;   /* 行高跟字體設定走 */
    if (TK.techIcon(q.br, q.fac) && K.icon(TK.techIcon(q.br, q.fac), tx + 15, yy + 6, 34)) { G.txt(fit(q.n, tw - 40, 16), tx + 38, yy, 16, C.ink, 'left', G.FONT_S, 900); yy += Math.round(16 * G.FS()) + 2; G.txt(q.br === 'fac' ? D().FB[q.fac].n + '專屬' : (BR.find(b => b[0] === q.br) || [, ''])[1] + '・第' + '一二三四五'[q.t - 1] + '階', tx + 38, yy, 12, C.sub, 'left'); yy += L12 + 6; } else { G.txt(q.n, tx, yy, 14, C.ink, 'left', G.FONT_S, 900); yy += L13 + 3; }
    G.txt('目前　Lv' + st.lv + '／3', tx, yy, 13, C.gold, 'left', G.FONT, 900); yy += L13;
    yy += para(st.lv ? q.d[st.lv - 1] : '尚未研發', tx, yy, tw, 12, st.lv ? C.ink : C.dim, L12) * L12 + 6;
    if (st.lv < 3) { G.txt('下一級　Lv' + (st.lv + 1), tx, yy, 13, C.gold, 'left', G.FONT, 900); yy += L13; yy += para(q.d[st.lv], tx, yy, tw, 12, C.ok, L12) * L12 + 6;
      const c = TK.techCost(F0, q.n, st.lv + 1); G.txt('研發點 ' + c.rp + '　金 ' + c.gold, tx, yy, 13, fs.res.gold >= c.gold ? C.sub : C.red); yy += L13;
      if (gain && st.k === 'open') { const n = Math.ceil(Math.max(0, c.rp - (fs.rp || 0)) / gain); G.txt('約 ' + Math.max(1, n * 10 - (S().d || 0)) + ' 日完成', tx, yy, 13, C.sub); } }
    const by = dy + dh - 40;
    if (st.k === 'lock') para(st.why, tx, by - 4, tw, 12, C.red, 16);
    else if (st.k === 'run') btn(tx, by, tw, 32, '取消研發', () => res(TK.techCancel(F0, q.n)), { fs: 13 });
    else if (st.k === 'open') { const full = fs.rs.length >= TK.techSlots(F0); btn(tx, by, tw, 32, st.lv ? '研發 Lv' + (st.lv + 1) : '開始研發', () => { if (res(TK.research(F0, q.n))) toast('開始研發「' + q.n + '」'); }, { fs: 14, main: 1, off: full || !fs.cmd, why: full ? '研發欄已滿' : '命令不足' }); } }
  /* 可捲動的區塊（拖曳捲動共用 V.sc） */
  function scrollBox(x, y, w, h, total, draw) { maxSc = Math.max(0, total - h); V.sc = Math.max(0, Math.min(maxSc, V.sc)); clip(x, y, w, h, () => draw(V.sc));
    if (maxSc > 0) { const c = ctx(), bh = Math.max(20, h * h / (h + maxSc)), by = y + (h - bh) * (V.sc / maxSc); c.fillStyle = 'rgba(133,79,11,.45)'; c.fillRect(x + w - 3, by, 3, bh); } }
  /* r3.821：軍事畫面改版——兵種站姿、兵力條、資源圖示 */
  const RIC = { gold: 'icon_gold', food: 'icon_food', wood: 'icon_wood', stone: 'icon_stone', iron: 'icon_iron' };
  const costIc = (x0, y, c, ok) => { let tx = x0; for (const r of TK.RES) { if (!c || !c[r]) continue; K.icon(RIC[r], tx + 7, y, 14); G.txt(String(c[r]), tx + 16, y + 1, 12, ok ? C.ink : C.red, 'left', G.FONT, 900); ctx().font = `900 ${12 * G.FS()}px ${G.FONT}`; tx += 26 + ctx().measureText(String(c[r])).width; } return tx; };
  const uPic = (k, cx, by, h, fb) => { if (!(TK.WAR && TK.WAR.unitPic && TK.WAR.unitPic(pf(), k, cx, by, h))) { box(cx - h * 0.32, by - h * 0.72, h * 0.64, h * 0.64, 'rgba(133,79,11,.18)', 'rgba(133,79,11,.4)', 6); G.txt(TK.ttName(k).slice(0, 1), cx, by - h * 0.4, Math.round(h * 0.34), C.gold, 'center', G.FONT_S, 900); } };
  function pMil() { const f = frame('軍事：駐軍一覽', Math.min(720, G.LW - 24), G.LH - 20), me = pf(), s = S().F[me], ids = TK.sitesOf(me).sort((a, b) => (S().X[b].city - S().X[a].city) || TK.teams(S().X[b].tr) - TK.teams(S().X[a].tr)), np = S().P.filter(q => q.by === me).length;
    const x0 = f.x + 14, W = f.w - 28; let y = f.y + 40;
    /* 上方：兵種等級（站姿＋Lv）、總兵力、兵餉 */
    const tot = ids.reduce((a, id) => a + TK.teams(S().X[id].tr), 0), wdT = ids.reduce((a, id) => a + (S().X[id].wd || []).reduce((u, w) => u + w[1], 0), 0), pay = TK.payOf ? TK.payOf(me) : 0, pe = D().N.mil.payEvery || 3;
    box(x0, y, W, 58, 'rgba(255,250,236,.72)', 'rgba(133,79,11,.32)', 6); const cw = Math.min(66, (W - 230) / 6);
    TK.TT.forEach((k, i) => { const cx = x0 + 14 + cw / 2 + i * cw; uPic(k, cx, y + 44, 40); G.txt(TK.ttName(k), cx, y + 50, 11, C.ink, 'center', G.FONT_S, 900); box(cx + 8, y + 4, 26, 15, 'rgba(26,15,12,.78)', '#c9a45c', 7); G.txt('Lv' + s.lv[k], cx + 21, y + 12, 10, '#f0d896', 'center', G.FONT, 900); });
    const rx = x0 + W - 10; G.txt('總兵力 ' + tot + ' 隊', rx, y + 16, 13, C.ink, 'right', G.FONT_S, 900); G.txt((wdT ? '傷兵 ' + wdT + '　' : '') + '兵餉 −' + pay + '／月', rx, y + 38, 12, s.res.gold < pay ? C.red : C.sub, 'right', G.FONT_S, 900);
    if (np) btn(rx - 96, y + 44, 92, 24, '俘虜 ' + np + ' 人', () => panel({ k: 'pris', back: V.pnl }), { fs: 11, main: 1 });
    y += 66; const RH = 58, top = y, hh = f.y + f.h - 12 - top;
    maxSc = Math.max(0, ids.length * RH - hh); V.sc = Math.max(0, Math.min(maxSc, V.sc)); const r0 = reg; clip(x0 - 4, top, W + 8, hh, () => {
      ids.forEach((id, i) => { const yy = top + i * RH - V.sc; if (yy + RH < top || yy > top + hh) return; reg = r0 && yy >= top - 1 && yy + RH <= top + hh + 1; const x = S().X[id], n = TK.teams(x.tr), cap = TK.garCap(x), wd = (x.wd || []).reduce((a, w) => a + w[1], 0), dc = TK.defCap(id);
        box(x0, yy + 2, W, RH - 6, i % 2 ? C.row : C.row2, 'rgba(133,79,11,.28)', 6);
        G.txt(fit(M.siteName(id), 118, 14), x0 + 12, yy + 18, 14, x.city ? C.gold : C.ink, 'left', G.FONT_S, 900); G.txt(x.cap ? '主城' : x.city ? '城' : '據點 Lv' + (x.lv || 1), x0 + 12, yy + 38, 11, C.sub, 'left', G.FONT_S, 900);
        /* 兵力條 */ const bx = x0 + 140, bw = Math.min(150, W - 420); G.txt(n + '／' + cap + ' 隊', bx, yy + 16, 13, n > cap ? C.red : C.ink, 'left', G.FONT, 900); K.bar(bx, yy + 26, bw, 10, Math.min(1, n / Math.max(1, cap)));
        G.txt('城防 Lv' + x.def.lv + '／' + dc + (wd ? '　傷兵 ' + wd : ''), bx, yy + 46, 11, wd ? C.red : C.sub, 'left', G.FONT_S, 900);
        /* 兵種組成：小站姿＋數量 */ let tx = bx + bw + 16; const lim = x0 + W - (x.city ? 168 : 90); for (const k of TK.TT) { const v = x.tr[k] || 0; if (!v || tx + 40 > lim) continue; uPic(k, tx + 12, yy + 44, 30); G.txt(String(v), tx + 26, yy + 40, 12, C.ink, 'left', G.FONT, 900); tx += 46; }
        if (x.city) btn(x0 + W - 158, yy + 11, 72, 32, '軍備', () => panel({ k: 'arms', id, back: V.pnl }), { fs: 13, main: 1 });
        btn(x0 + W - 80, yy + 11, 72, 32, '調兵', () => panel({ k: 'xfer', id, tr: {}, back: V.pnl }), { fs: 13 }); }); }); reg = r0; }
  function pArms(p) { const id = p.id, x = S().X[id], s = S().F[pf()], m = D().N.mil, f = frame(M.siteName(id) + '　軍備', Math.min(720, G.LW - 24), G.LH - 20), left = 1, x0 = f.x + 14, W = f.w - 28;
    let y = f.y + 40; const chip = (t, cx, col) => { ctx().font = `900 ${12 * G.FS()}px ${G.FONT_S}`; const w = ctx().measureText(t).width + 18; box(cx, y, w, 24, 'rgba(26,15,12,.78)', '#c9a45c', 12); G.txt(t, cx + w / 2, y + 12, 12, col || '#f0d896', 'center', G.FONT_S, 900); return cx + w + 8; };
    { let cx = x0; cx = chip('兵營 Lv' + TK.heiei(x), cx); cx = chip('每月補 ' + TK.recSpd(pf(), x) * 3 + ' 隊', cx); cx = chip('兵種上限 Lv' + Math.min(5, TK.trainCap(pf())), cx);
      if (!TK.heiei(x) && TK.CG && TK.CG.best) btn(Math.min(cx + 4, x0 + W - 120), y - 2, 116, 26, '先蓋兵營', () => { const t = TK.CG.best(id, 'heiei'); panel({ k: 'city', id, mode: 'build', bt: t, pick: 'heiei' }); }, { fs: 12, main: 1 }); }   /* r3.825：沒有兵營時，徵兵鍵全灰；直接給建造入口 */
    y += 32; const RH = Math.max(36, Math.min(60, Math.floor((f.y + f.h - 12 - 48 - y) / 6))), bw2 = 50, bx0 = x0 + W - 80 - 3 * (bw2 + 6);
    TK.TT.forEach((k, i) => { const yy = y + i * RH, c = TK.troopCost(k, 1), need = m.xpNeed[s.lv[k]], mx = s.lv[k] >= TK.lvMax(pf(), k);
      box(x0, yy + 1, W, RH - 4, i % 2 ? C.row : C.row2, 'rgba(133,79,11,.28)', 6); uPic(k, x0 + 30, yy + RH - 6, RH - 6);
      G.txt(TK.ttName(k), x0 + 60, yy + RH * 0.32, 15, C.ink, 'left', G.FONT_S, 900); G.txt((x.tr[k] || 0) + ' 隊', x0 + 60, yy + RH * 0.7, 13, (x.tr[k] || 0) ? C.ok : C.dim, 'left', G.FONT, 900);
      const lx = x0 + 132, lw = Math.max(80, bx0 - lx - 150); G.txt('Lv' + s.lv[k], lx, yy + RH * 0.3, 14, C.gold, 'left', G.FONT, 900); G.txt(mx ? '最高' : need != null ? s.xp[k] + '／' + need : '', lx + lw, yy + RH * 0.3, 11, C.sub, 'right', G.FONT, 900); K.bar(lx, yy + RH * 0.48, lw, 9, mx || need == null ? 1 : s.xp[k] / need);
      costIc(lx + lw + 14, yy + RH * 0.3, c, TK.afford(pf(), c)); G.txt('／隊', lx + lw + 14, yy + RH * 0.68, 11, C.sub, 'left', G.FONT_S, 900);
      btn(x0 + W - 74, yy + (RH - 34) / 2, 68, Math.min(32, RH - 6), '訓練', () => panel({ k: 'hero', title: '派誰訓練「' + TK.ttName(k) + '」？', si: 0, gain: n => '+' + TK.trainGain(id, n) + ' 經驗', go: n => TK.train(pf(), id, k, n), back: p }), { fs: 13, off: s.lv[k] >= TK.lvCap(pf(), k) || !TK.heiei(x), why: mx ? '已達最高等級' : '已達兵種上限' }); });
    y += 6 * RH + 4; const cap = TK.defCap(id), dh = f.y + f.h - 12 - y;
    box(x0, y, W, dh, 'rgba(255,250,236,.72)', 'rgba(133,79,11,.32)', 6); const my = y + dh / 2;
    G.txt('城防 Lv' + x.def.lv + '／' + cap, x0 + 14, my - 8, 15, C.gold, 'left', G.FONT_S, 900); const dw = Math.max(100, W - 450); K.bar(x0 + 14, my + 4, dw, 9, x.def.lv >= cap ? 1 : x.def.xp / m.defNeed); G.txt(x.def.lv < cap ? '經驗 ' + x.def.xp + '／' + m.defNeed : '已達上限', x0 + 20 + dw, my + 9, 11, C.sub, 'left', G.FONT, 900);   /* r3.825：經驗數字放在進度條右邊，不壓城防等級 */
    [500, 1000].forEach((amt, j) => btn(x0 + W - 268 + j * 134, my - 16, 126, 32, '投入 金' + amt, () => panel({ k: 'hero', title: '派誰負責城防？', si: 3, gain: n => '+' + TK.fortGain(amt, n, pf()) + ' 經驗', go: n => TK.fortify(pf(), id, 'gold', amt, n), back: p }), { fs: 13, off: x.def.lv >= cap || s.res.gold < amt, why: x.def.lv >= cap ? '城防已達上限' : '金不足' })); }
  function pHero(p) { const f = frame(p.title, Math.min(480, G.LW - 40), G.LH - 30), si = p.si, L = TK.heroesOf(pf()).filter(n => !S().H[n].arm && !S().H[n].learn).sort((a, b) => (S().H[a].busy - S().H[b].busy) || TK.hs(b)[si] - TK.hs(a)[si]);
    if (!L.length) { G.txt('目前沒有可派的武將（都在出征或學習中）', f.x + f.w / 2, f.y + 80, 13, C.sub, 'center', G.FONT_S, 800); return; }   /* r3.825：清單空的時候說明原因 */
    scrollList(f, L.length, 40, (i, y) => { const n = L[i], h = D().HB[n], hs = TK.hs(n), busy = S().H[n].busy;
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      G.txt(n, f.x + 18, y + 20, 13, busy ? C.dim : C.ink, 'left', G.FONT_S, 900); G.txt('統 ' + hs[0] + '　政 ' + hs[3] + '　智 ' + hs[2], f.x + 150, y + 20, 13, C.gold);
      G.txt(busy ? '正在忙' : p.gain(n), f.x + 290, y + 20, 13, busy ? C.dim : C.ok);
      btn(f.x + f.w - 86, y + 5, 66, 30, '派遣', () => { if (res(p.go(n))) { V.pnl = p.back; jobGo(n, p.back); } }, { fs: 12, off: busy, why: '正在忙' }); }); }
  /* 428：派出去的武將講一句再走；勢力主自己去的由重臣說 */
  function jobGo(n, back) { if (TK.CL && TK.CL.jobGo) TK.CL.jobGo(n, back); else toast(n + ' 出發'); }
  U.supPick = (title, go, back) => panel({ k: 'hero', title: title || '派誰監工？', si: 3, gain: () => '', go, back });   /* 建設、升級：選監工武將 */

  /* ---------- 出陣（信長式版面：上＝敵我對照、中＝武將卡（一將一兵種）、下＝兵糧／行軍／出陣） ---------- */
  const WS = { paper: '#efe6d2', paper2: '#e2d6bb', ink: '#1e1a17', sub: '#5a4a3a', brown: '#854f0b', lac: '#1a0f0c', gold: '#c9a45c', red: '#b8352a', green: '#5f8f3a' };
  const lacquer = (x, y, w, h) => K.lacquer(x, y, w, h);
  function slider(x, y, w, v, max, set) { const c = ctx(), k = max ? v / max : 0;
    c.fillStyle = WS.paper2; G.rr(x, y + 4, w, 6, 3); c.fill(); c.fillStyle = WS.brown; G.rr(x, y + 4, w * k, 6, 3); c.fill();
    c.beginPath(); c.arc(x + w * k, y + 7, 7, 0, 7); c.fillStyle = WS.paper; c.fill(); c.strokeStyle = WS.brown; c.lineWidth = 2; c.stroke();
    if (reg) B.push({ x: x - 8, y: y - 6, w: w + 16, h: 26, t: 'slider', f: null, drag: px => set(Math.round(Math.max(0, Math.min(1, (px - x) / w)) * max)) }); }
  function marchCtx(p) { const amb = !!p.reg, tgtR = amb ? p.reg : D().S[p.tgt].r;
    const O = TK.sitesOf(pf()).filter(id => TK.teams(S().X[id].tr) > 0).map(id => [id, TK.path(D().S[id].r, tgtR)]).filter(q => q[1]).sort((a, b) => a[1].length - b[1].length || TK.teams(S().X[b[0]].tr) - TK.teams(S().X[a[0]].tr));
    if ((!p.from || !O.some(q => q[0] === p.from)) && O.length) { p.from = O[0][0]; p.u = []; }
    const x = p.from && S().X[p.from], left = k => (x ? x.tr[k] || 0 : 0) - p.u.reduce((a, u) => a + (u.k === k ? u.c : 0), 0);
    return { amb, tgtR, O, x, left, maxG: amb ? D().N.mil.maxGen.city : TK.maxGen(p.tgt) }; }
  function addGen(p, n) { const mc = marchCtx(p), ks = TK.TT.filter(k => mc.left(k) > 0).sort((a, b) => mc.left(b) - mc.left(a)), k = ks[0] || 'yari';
    p.u.push({ n, k, c: Math.min(TK.leadTeams(n), Math.max(0, mc.left(k))) }); }
  function pMarch(p) { p.u = p.u || []; const mc = marchCtx(p), W = G.LW - 20, H = G.LH - 12, x0 = (G.LW - W) / 2, y0 = (G.LH - H) / 2, c = ctx(), sF = S().F[pf()];
    c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, 0, G.LW, G.LH); lacquer(x0, y0, W, H); if (reg) V.pnlBox = { x: x0, y: y0, w: W, h: H };
    // 標題列
    const tn = mc.amb ? '埋伏　' + regName(p.reg) : '出陣　→　' + M.siteName(p.tgt);
    G.txt(tn, x0 + 16, y0 + 20, 15, WS.gold, 'left', G.FONT_S, 900);
    G.txt(mc.amb ? '敵軍經過時先攻（戰力 ×' + D().N.mil.ambush + '），埋伏 ' + D().N.mil.ambushT * 10 + ' 日' : regName(D().S[p.tgt].r) + '・' + (S().X[p.tgt].o ? fname(S().X[p.tgt].o) : '野怪'), x0 + 24 + ctx().measureText(tn).width, y0 + 21, 13, '#a8977f');
    closeBtn(x0 + W - 38, y0 + 6, 30);
    const fromTxt = mc.x ? '出發：' + M.siteName(p.from) + '　' + TK.teams(mc.x.tr) + ' 隊 ▾' : '沒有可出發的據點';
    btn(x0 + W - 254, y0 + 8, 206, 30, fromTxt, () => mc.O.length > 1 && panel({ k: 'from', O: mc.O, back: p }), { fs: 12 });
    // 敵我對照
    const tr = TK.unitsTr(p.u), sd = mc.amb ? null : TK.siteSide(p.tgt), me0 = { f: pf(), tr, H: p.u.map(u => u.n) }, my = TK.power(me0, sd), dp = sd ? TK.power(sd, me0) : 0,   /* r3.825：跟接戰同一套（含兵種相剋） */ by = y0 + 44;
    G.txt('我軍 ' + TK.teams(tr) + ' 隊', x0 + 20, by + 7, 13, C.ink);
    const bx = x0 + 110, bw = W - 300; c.fillStyle = '#3a2a22'; G.rr(bx, by, bw, 14, 7); c.fill();
    if (sd) { const k = my + dp ? my / (my + dp) : 0.5; c.fillStyle = my >= dp * 1.2 ? '#7fae5a' : my >= dp ? '#c9a45c' : '#b8352a'; G.rr(bx, by, bw * k, 14, 7); c.fill();
      G.txt(dp ? (my >= dp * 1.2 ? '有把握' : my >= dp ? '勢均力敵' : '兵力不足') + '（' + (my / dp).toFixed(2) + ' 倍）' : '空城', bx + bw / 2, by + 7.5, 13, '#fff', 'center', G.FONT, 900);
      G.txt(fit('守軍 ' + TK.teams(sd.tr) + ' 隊・城防 Lv' + sd.def + (sd.H.length ? '・' + sd.H.slice(0, 2).join('、') : ''), x0 + W - (bx + bw + 12) - 12, 12), bx + bw + 12, by + 7, 13, '#e0a090'); }
    else { c.fillStyle = '#6a8fb0'; G.rr(bx, by, bw * Math.min(1, TK.teams(tr) / 60), 14, 7); c.fill(); }
    // 武將卡
    const n = 5, gap = 8, cw = (W - 32 - gap * (n - 1)) / n, cy = by + 26, ch = H - (cy - y0) - 52;
    for (let i = 0; i < n; i++) { const cx = x0 + 16 + i * (cw + gap), u = p.u[i];
      if (i >= mc.maxG) { c.strokeStyle = 'rgba(90,70,48,.6)'; c.setLineDash([4, 4]); G.rr(cx + .5, cy + .5, cw - 1, ch - 1, 4); c.stroke(); c.setLineDash([]); G.txt(S().X[p.tgt] && !S().X[p.tgt].city && !mc.amb ? '攻城才能' : '最多 ' + mc.maxG + ' 位', cx + cw / 2, cy + ch / 2 - 9, 12, '#8a7458', 'center', G.FONT_S, 900); G.txt(S().X[p.tgt] && !S().X[p.tgt].city && !mc.amb ? '帶 5 位武將' : '武將', cx + cw / 2, cy + ch / 2 + 9, 12, '#8a7458', 'center', G.FONT_S, 900); continue; }   /* 為什麼不能用 */
      if (!u) { c.strokeStyle = 'rgba(201,164,92,.6)'; c.setLineDash([5, 4]); G.rr(cx + .5, cy + .5, cw - 1, ch - 1, 4); c.stroke(); c.setLineDash([]);
        G.txt('＋ 武將', cx + cw / 2, cy + ch / 2, 13, '#c9a45c', 'center', G.FONT_S, 900);
        if (reg) B.push({ x: cx, y: cy, w: cw, h: ch, t: 'slot' + i, f: () => panel({ k: 'pickGen', back: p }) }); continue; }
      if (!K.nine('ui_slot_frame', cx, cy, cw, ch, 0.35)) box(cx, cy, cw, ch, WS.paper, WS.gold, 4);
      /* 武將卡：頭像 → 名字 → 統率／武力／可帶 → 帶的兵種（六選一）→ 隊數 →（蒼真）武器 */
      const WP = (D().SKL[u.n] || {}).wpns, ph = Math.min(cw - 12, ch * 0.27), pz = ph - 4, px = cx + (cw - pz) / 2;
      { const g = c.createLinearGradient(0, cy + 6, 0, cy + 6 + ph); g.addColorStop(0, '#3a2a1c'); g.addColorStop(1, '#1e140c'); c.fillStyle = g; G.rr(cx + 6, cy + 6, cw - 12, ph, 4); c.fill(); }   /* 頭像整張放進框內，左右留深色底 */
      TK.PORT.draw(u.n, px, cy + 8, pz, pz, 1); if (!K.nine('ui_portrait_frame', px - 3, cy + 5, pz + 6, pz + 6, 0.3)) { c.strokeStyle = '#c9a45c'; c.lineWidth = 1.5; c.strokeRect(px - .5, cy + 7.5, pz + 1, pz + 1); }
      let yy = cy + ph + 20; const hs = TK.hs(u.n), lt = TK.leadTeams(u.n);
      G.txt(fit(u.n, cw - 12, 13), cx + cw / 2, yy, 13, WS.ink, 'center', G.FONT_S, 900); yy += 16;
      G.txt('統率 ' + hs[0] + '　武力 ' + hs[1], cx + cw / 2, yy, 13, WS.sub, 'center'); yy += 12;
      yy += 2; const tw = (cw - 18 - 8) / 3;   /* 兵種鈕 2 列 × 3，高 28 */
      TK.TT.forEach((k, j) => { const bx = cx + 9 + (j % 3) * (tw + 4), by2 = yy + Math.floor(j / 3) * 31, on = u.k === k, av = on ? u.c + mc.left(k) : mc.left(k);
        btn(bx, by2, tw, 28, TK.ttName(k), () => { if (on || av <= 0) return; u.k = k; u.c = Math.max(0, Math.min(lt, Math.max(u.c, 1), mc.left(k))); }, { fs: 12, on, off: !on && av <= 0, why: TK.ttName(k) + '沒有兵' }); if (on) { c.strokeStyle = '#b8352a'; c.lineWidth = 2; G.rr(bx - 1, by2 - 1, tw + 2, 30, 4); c.stroke(); } });   /* 選中的兵種：紅框 */
      yy += 72; const mx = Math.max(0, Math.min(lt, u.c + mc.left(u.k)));
      slider(cx + 14, yy, cw - 28, u.c, mx, v => { u.c = v; }); yy += 20;
      G.txt(TK.ttName(u.k) + '　' + u.c + '／' + lt + ' 隊', cx + cw / 2, yy, 13, u.c ? WS.ink : WS.red, 'center', G.FONT, 900);
      if (WP) { const ks2 = Object.keys(WP); u.w = u.w || (ks2.includes(((G.SAVE.data || {}).rpg || {}).weapon) ? G.SAVE.data.rpg.weapon : ks2[0]); yy += 13;
        const iw = ks2.indexOf(u.w), go = d => { u.w = ks2[(iw + d + ks2.length) % ks2.length]; };
        G.txt('武器', cx + 9, yy + 10, 13, WS.brown, 'left', G.FONT_S, 900);
        arrow(cx + 38, yy, 22, 20, -1, () => go(-1)); G.txt(WP[u.w].n, cx + (38 + 22 + cw - 31) / 2, yy + 10.5, 13, WS.ink, 'center', G.FONT_S, 900); arrow(cx + cw - 31, yy, 22, 20, 1, () => go(1)); }
      { const rx = cx + cw - 15, ry = cy + 15; c.fillStyle = 'rgba(26,15,12,.82)'; c.beginPath(); c.arc(rx, ry, 9, 0, 7); c.fill(); c.strokeStyle = '#c9a45c'; c.lineWidth = 1; c.stroke(); G.txt('×', rx, ry + 1, 13, '#efe6d2', 'center', G.FONT, 900); if (reg) B.push({ x: rx - 11, y: ry - 11, w: 22, h: 22, t: 'rm' + i, f: () => { p.u.splice(i, 1); } }); } }   /* 移除這位武將 */
    // 底列
    const fy = y0 + H - 40, food = TK.marchCost(tr), pa = mc.x && TK.path(D().S[p.from].r, mc.tgtR);
    G.txt((food ? '兵糧 −' + food + '　出征後剩 ' : '兵糧 ') + Math.floor(sF.res.food - food), x0 + 20, fy + 6, 13, food > sF.res.food ? '#e0705c' : '#cdbfa6');   /* 扣完剩多少 */ { const et = pa ? '行軍 ' + TK.tripD(pf(), p.from, p.tgt || null, Math.max(1, (p.u || []).reduce((a, u) => a + (u.c || 0), 0)), (p.u || []).map(u => u.n), p.reg) + ' 日' : '', full = pa ? et + (pa.length > 1 ? '（' + pa.map(regName).join(' → ') + '）' : '') : ''; ctx().font = `400 ${12 * G.FS()}px ${G.FONT}`; const tx0 = !mc.amb && p.tgt && S().X[p.tgt] && S().X[p.tgt].o !== pf() && TK.BAT && TK.BAT.engPrev && p.from ? TK.BAT.engPrev(p.from) : null, eg = tx0 ? '器具：' + (tx0.length ? tx0.join('、') : '無（出發城沒有工坊）') : '';   /* r3.825（S-18）：攻城會帶的器具 */
      const M2 = t => ctx().measureText(t).width <= W - 420, line = eg && M2(full + '　' + eg) ? full + '　' + eg : eg && M2(et + '　' + eg) ? et + '　' + eg : M2(full) ? full : et; G.txt(line, x0 + 20, fy + 24, 12, '#cdbfa6'); }   /* r3.825：放不下路線就只寫回合數（原本截成「行軍 1 回合（中央…」） */
    { const WI = (D().N.warItem || {}).list || {}; if (p.wi === undefined) p.wi = (sF.wiLast || []).filter(k => (sF.wi || {})[k] > 0); const lab = p.wi.length ? p.wi.map(k => WI[k].n).join('、') : '不帶';   /* 戰前道具：選 2 種帶進合戰 */
      btn(x0 + W - 400, fy, 160, 30, '道具：' + lab, () => panel({ k: 'wisel', back: p }), { fs: 12, off: !Object.keys(sF.wi || {}).some(k => sF.wi[k] > 0), why: '沒有道具（貿易「軍需」可以買）' }); }
    btn(x0 + W - 230, fy, 96, 28, '自動配兵', () => { p.u = []; const hs = TK.freeHeroes(pf()).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0]).slice(0, mc.maxG); for (const n of hs) { addGen(p, n); if (marchCtx(p).left(p.u[p.u.length - 1].k) <= 0 && !TK.TT.some(k => marchCtx(p).left(k) > 0)) break; } p.u = p.u.filter(u => u.c > 0); if (mc.x && mc.x.city) { const keep = Math.ceil(TK.teams(mc.x.tr) * 0.3); let over = TK.teams(TK.unitsTr(p.u)) - (TK.teams(mc.x.tr) - keep); for (let i = p.u.length - 1; i >= 0 && over > 0; i--) { const d = Math.min(over, Math.max(0, p.u[i].c - 1)); p.u[i].c -= d; over -= d; } } }, { fs: 12 });   /* 自動配兵：城裡留 3 成兵 */
    const go0 = () => { const r = TK.march(pf(), p.from, p.tgt, p.u, mc.amb ? 'amb' : 'atk', p.reg); if (typeof r === 'string') return toast(r); if (p.wi && p.wi.length) { r.wi = p.wi.slice(); sF.wiLast = p.wi.slice(); } V.pnl = null; V.site = null; V.army = r.id; toast(mc.amb ? '部隊出發埋伏' : '出陣！'); };
    const go = () => { const sx = mc.x, left = sx ? TK.teams(sx.tr) - TK.teams(tr) : 1, near = sx && sx.city ? tgtsOf().filter(q => q[1].o && D().R[D().S[p.from].r].adj.concat([D().S[p.from].r]).includes(D().S[q[0]].r)).map(q => [q[0], TK.teams(q[1].tr)]).sort((a, b) => b[1] - a[1])[0] : null, thr = near ? near[1] : 0;   /* 出陣後城裡剩的兵比附近最大的敵方駐軍少：先確認 */
      const inc = (S().A || []).filter(a => a.f !== pf() && a.tgt === p.from && TK.seen && TK.armyAt && TK.seen(TK.armyAt(a), pf()));   /* r3.825：已偵知正朝這座城來的部隊 */
      if (sx && sx.city && (left < thr || inc.length)) { panel({ k: 'confirm', t: '出陣後城裡空虛', sub: M.siteName(p.from) + ' 留守 ' + left + ' 隊' + (near ? '；附近最大駐軍：' + M.siteName(near[0]) + ' ' + thr + ' 隊' : '') + (inc.length ? '；已偵知 ' + inc.length + ' 支敵軍正往這裡來' : ''), yes: '照樣出陣', no: '回去調整', f: () => { V.pnl = p; go0(); }, back: p }); return; } go0(); };   /* r3.825：分清「附近駐軍」與「來襲部隊」 */
    sealBtn(x0 + W - 124, fy - 4, 108, 36, mc.amb ? '出發' : '出陣', go); }
  /* 左右箭頭（畫三角形，不用字） */
  function arrow(x, y, w, h, d, f) { const c = ctx(); if (!K.h3('ui_btn_wood_n', x, y, w, h)) box(x, y, w, h, '#d9a868', '#6a4a20'); const mx = x + w / 2, my = y + h / 2; c.fillStyle = WOOD; c.beginPath(); c.moveTo(mx + d * 4, my); c.lineTo(mx - d * 3, my - 5); c.lineTo(mx - d * 3, my + 5); c.closePath(); c.fill(); if (reg) B.push({ x, y, w, h, t: 'arr', f }); }
  function sealBtn(x, y, w, h, label, f, fs) { if (!K.fix('ui_btn_seal', x, y, w, h)) { const c = ctx(); c.fillStyle = WS.red; G.rr(x, y, w, h, 4); c.fill(); }   /* 朱印主鈕；窄的時候字拆兩行 */
    const z = fs || 14; if (label.length > 3 && w < 80) { const m = Math.ceil(label.length / 2); G.txt(label.slice(0, m), x + w / 2, y + h / 2 - z * 0.55, z, '#fbeee0', 'center', G.FONT_S, 900); G.txt(label.slice(m), x + w / 2, y + h / 2 + z * 0.65, z, '#fbeee0', 'center', G.FONT_S, 900); }
    else G.txt(label, x + w / 2, y + h / 2 + 1, z, '#fbeee0', 'center', G.FONT_S, 900);
    if (reg) B.push({ x, y, w, h, t: label, f }); }
  function pFrom(p) { const f = frame('從哪裡出發？', Math.min(460, G.LW - 40), G.LH - 30);
    scrollList(f, p.O.length, 40, (i, y) => { const [id, pa] = p.O[i]; btn(f.x + 14, y + 5, f.w - 28, 30, M.siteName(id) + '　' + TK.teams(S().X[id].tr) + ' 隊　行軍 ' + TK.tripD(pf(), id, p.back.tgt || null, 30, null, p.back.reg) + ' 日', () => { p.back.from = id; p.back.u = []; V.pnl = p.back; }, { fs: 12, on: p.back.from === id }); }); }
  function pPickGen(p) { const m = p.back, used = m.u.map(u => u.n), L = TK.freeHeroes(pf()).filter(n => !used.includes(n)).sort((a, b) => TK.hs(b)[0] - TK.hs(a)[0]), f = frame('選擇出陣武將', Math.min(560, G.LW - 30), G.LH - 24);
    scrollList(f, L.length, 40, (i, y) => { const n = L[i], hs = TK.hs(n);
      box(f.x + 10, y + 2, f.w - 24, 36, i % 2 ? C.row : C.row2);
      TK.PORT.draw(n, f.x + 14, y + 5, 30, 30);
      G.txt(n, f.x + 52, y + 20, 13, C.ink, 'left', G.FONT_S, 900);
      G.txt('統率 ' + hs[0] + '　武力 ' + hs[1] + '　智力 ' + hs[2], f.x + 190, y + 20, 13, C.sub);
      G.txt('可帶 ' + TK.leadTeams(n) + ' 隊', f.x + f.w - 150, y + 20, 13, C.gold, 'left', G.FONT, 900);
      btn(f.x + f.w - 66, y + 9, 48, 30, '選擇', () => { addGen(m, n); V.pnl = m; }, { fs: 12, main: 1 }); }); }

  /* 選戰前道具（最多 2 種） */
  function pWisel(p) { const sF = S().F[pf()], WI = (D().N.warItem || {}).list || {}, ks = Object.keys(WI), m = p.back, mx = ((D().N.warItem || {}).max || 2) + (TK.ZONE && TK.ZONE.ffn(pf(), 'enhance') ? 1 : 0), f = frame('帶進合戰的道具（最多 ' + mx + ' 種）', Math.min(520, G.LW - 40), 70 + ks.length * 40);
    m.wi = m.wi || []; ks.forEach((k, i) => { const y = f.y + 40 + i * 40, n = (sF.wi || {})[k] || 0, on = m.wi.includes(k); box(f.x + 12, y, f.w - 24, 36, on ? 'rgba(201,164,92,.28)' : i % 2 ? C.row : C.row2);
      G.txt(WI[k].n, f.x + 24, y + 18, 14, n ? C.ink : C.dim, 'left', G.FONT_S, 900); G.txt('持有 ' + n, f.x + 120, y + 18, 12, n ? C.sub : C.dim); G.txt(fit(WI[k].d, f.w - 320, 12), f.x + 190, y + 18, 12, C.sub);
      btn(f.x + f.w - 100, y + 3, 76, 30, on ? '不帶' : '帶', () => { if (on) m.wi = m.wi.filter(q => q !== k); else if (m.wi.length < mx) m.wi.push(k); else toast('最多帶 ' + mx + ' 種'); }, { fs: 13, on, off: !n && !on, why: '沒有這個道具' }); }); }
  function pXfer(p) { const id = p.id, x = S().X[id], r0 = D().S[id].r, f = frame('調兵：' + M.siteName(id), Math.min(620, G.LW - 30), G.LH - 24);
    const T = TK.sitesOf(pf()).filter(q => q !== id && (D().S[q].r === r0 || D().R[r0].adj.includes(D().S[q].r))).slice(0, 10); if (!p.to && T.length) p.to = T[0];
    const top = f.y + 36, cw = (f.w - 30) / 2; G.txt('調到', f.x + 10, top, 13, C.gold);
    const lt = Math.round(9 * G.FS()) + 9; T.forEach((q, i) => btn(f.x + 10, top + lt + i * 36, Math.min(cw, 200), 32, fit(M.siteName(q), 96, 13) + '　' + TK.teams(S().X[q].tr) + '／' + TK.garCap(S().X[q]), () => { p.to = q; }, { fs: 12, on: p.to === q }));   /* r3.825：目的地顯示上限 */
    if (!T.length) G.txt('附近沒有己方據點', f.x + 10, top + 24, 12, C.red);
    const c3 = f.x + 20 + cw; G.txt('兵力（' + TK.teams(p.tr) + ' 隊）', c3, top, 13, C.gold);
    TK.TT.forEach((k, i) => { const have = x.tr[k] || 0, cur = p.tr[k] || 0, yy = top + 12 + i * 36; if (!have) return; const set = v => { p.tr[k] = Math.max(0, Math.min(have, v)); if (!p.tr[k]) delete p.tr[k]; }, yq = yy + lt - 12;
      if (cw - 198 >= 80) G.txt(fit(TK.ttName(k) + ' ' + cur + '／' + have, cw - 198, 14), c3, yq + 16, 14, C.ink); else { G.txt(TK.ttName(k), c3, yq + 8, 13, C.ink, 'left', G.FONT_S, 900); G.txt(cur + '／' + have, c3, yq + 25, 12, C.sub, 'left', G.FONT, 800); }   /* r3.825：窄畫面兵種、數量分兩行 */ btn(c3 + cw - 190, yq, 36, 32, '－1', () => set(cur - 1), { fs: 12 }); btn(c3 + cw - 150, yq, 36, 32, '+1', () => set(cur + 1), { fs: 12 }); btn(c3 + cw - 110, yq, 42, 32, '+5', () => set(cur + 5), { fs: 13 }); btn(c3 + cw - 62, yq, 60, 32, '全部', () => set(have), { fs: 13 }); });   /* r3.825：可一隊一隊調 */
    if (p.to && TK.teams(p.tr)) { const y2 = S().X[p.to], after = TK.teams(y2.tr) + TK.teams(p.tr), cap = TK.garCap(y2), over = Math.max(0, after - cap), u0 = TK.upkeepOf(pf()); const tr0 = Object.assign({}, x.tr), ty0 = Object.assign({}, y2.tr); for (const k in p.tr) { x.tr[k] -= p.tr[k]; y2.tr[k] = (y2.tr[k] || 0) + p.tr[k]; } const u1 = TK.upkeepOf(pf()); x.tr = tr0; y2.tr = ty0;   /* 試算調動後的駐軍糧耗 */
      G.txt(M.siteName(p.to) + ' 調後 ' + after + '／' + cap + ' 隊' + (over ? '（超額 ' + over + '）' : '') + (u1 > u0 ? '　每月多耗糧 ' + Math.round((u1 - u0) * 3) : ''), f.x + 14, f.y + f.h - 26, 12, over ? C.red : C.sub, 'left', G.FONT, 800); }
    btn(f.x + f.w - 130, f.y + f.h - 42, 116, 32, '調動', () => { if (res(TK.transfer(pf(), id, p.to, p.tr))) { toast('已調動 ' + TK.teams(p.tr) + ' 隊'); p.tr = {}; } }, { main: 1, fs: 14, off: !p.to || !TK.teams(p.tr), why: '先選目的地和兵力' }); }

  function repTxt(e) { const fn = f => (f ? fname(f) : '野怪');
    if (e.k === 'field') return (e.amb ? '埋伏戰' : '野戰') + '（' + regName(e.r) + '）：' + fn(e.a) + ' 對 ' + fn(e.b) + ' → ' + fn(e.win) + ' 勝';
    if (e.k === 'siege' && e.sur) return M.siteName(e.id) + ' 開城投降：' + fn(e.b) + ' 讓出，守軍一半歸順';
    if (e.k === 'sally') return M.siteName(e.id) + ' 守軍殺出來，衝向' + fn(e.b);
    if (e.k === 'siege') return (e.win === e.a ? '攻下 ' : '守住 ') + M.siteName(e.id) + '：' + fn(e.a) + ' 攻 ' + fn(e.b) + (e.win === e.a ? '，' + fn(e.a) + ' 占領' : '，' + fn(e.a) + ' 撤退');
    if (e.k === 'nw') return TK.NEWS.txt(e.q);
    if (e.k === 'awe') return '威風（' + ['', '小', '中', '大'][e.lv] + '）：' + fn(e.a) + ' 威震 ' + regName(e.r) + (e.ids.length ? '，' + fn(e.b) + (e.sc ? ' ' + e.sc + ' 城治安 −' + e.sec : '') + (e.fl ? (e.sc ? '、' : ' ') + '逃兵 ' + e.fl + ' 隊' : '') : '');
    if (e.k === 'cap') return '俘虜：' + e.n + ' 被 ' + fn(e.by) + ' 生擒';
    if (e.k === 'hurt') return '負傷：' + e.n + ' 在戰場上倒下，休養 20 日';
    if (e.k === 'fall') return fn(e.f) + ' 滅亡';
    if (e.k === 'move') return fn(e.f) + ' 主城失守，遷往 ' + M.siteName(e.to);
    if (e.k === 'aret') return M.siteName(e.id) + ' 已由友軍占領，' + fn(e.a) + '的部隊返程';
    if (e.k === 'exp') return (e.m === 'trial' ? '試煉' : '探索') + '　' + M.siteName(e.id) + '：' + (e.win ? (e.m === 'trial' ? '通過' : '清除完成') : e.m === 'trial' ? '清掉 ' + e.done + '／' + e.n + ' 波' : '清掉 ' + Math.round(e.done / Math.max(1, e.n) * 100) + '%') + (e.txt && !e.gn ? '　' + e.txt : '');
    return ''; }
  /* r3.825（S-17）：戰報第二行——損失、撤回地點、援軍、敗因（玩家視角） */
  U.repTxt = e => repTxt(e); U.repSub = e => repSub(e); U.closePanel = () => closePanel();   /* r3.826：給 435 v2report 用 */
  function repSub(e) { if (e.k === 'nw') return e.q.vis ? '' : '傳聞，不一定是真的'; if (e.k === 'exp' && e.gn) return e.gn.concat(e.it.map(n => '名物「' + n + '」'), e.ot, e.nw.length ? ['在野武將消息 ' + e.nw.length + ' 則'] : []).join('　'); if (e.k === 'awe') return e.ids.map(id => M.siteName(id)).join('　'); if (e.k !== 'siege' && e.k !== 'field') return ''; const me = pf(), mA = e.a === me, mine = mA || e.b === me, L = [];
    if (e.lA !== undefined) L.push(mine ? '我方損失 ' + (mA ? e.lA : e.lB) + ' 隊・敵方損失 ' + (mA ? e.lB : e.lA) + ' 隊' : '攻方損失 ' + e.lA + '・守方損失 ' + e.lB + ' 隊');
    const back = e.k === 'siege' && e.win !== e.a && e.back ? '撤回 ' + M.siteName(e.back) : e.k === 'siege' && e.win !== e.a && e.a === me ? '無處可退，部隊潰散' : '', rr = mine ? (mA ? e.rA : e.rB) : null;
    if (mine && e.win !== me) { const r = mA ? e.rt : 1 / Math.max(0.01, e.rt || 1); L.push('敗因：' + (e.why && e.why !== '' ? e.why : r < 0.8 ? '兵力不足（戰力比 ' + r.toFixed(2) + '）' : e.k === 'siege' && mA && e.def >= 3 ? '城防堅固（Lv' + e.def + '）' : '戰況不利')); }
    if (e.rob) L.push((e.win === me ? '搶到' : '被搶走') + [e.rob.g && '軍資金 ' + e.rob.g, e.rob.fo && '糧 ' + e.rob.fo].filter(Boolean).join('、'));
    if (back) L.push(back); if (rr && rr.length) L.push('援軍：' + rr.map(id => M.siteName(id)).join('、'));   /* 敗因排在前面（窄畫面截斷時先保留） */
    return L.join('　'); }
  function pReport(p) { const n = p.L.length, f = frame('戰報　' + TK.timeTxt(), Math.min(560, G.LW - 40), Math.min(G.LH - 30, 54 + n * 66)), np = S().P.filter(q => q.by === pf()).length;   /* r3.826：長句換行（最多兩行＋細項一行），面板高度照筆數 */
    scrollList(f, n, 66, (i, y) => { const e = p.L[i], good = e.win === pf() || (e.k === 'cap' && e.by === pf()) || (e.k === 'fall' && e.f !== pf()), col = good ? C.ok : e.k === 'fall' ? C.gold : C.red, sub = repSub(e), tw = f.w - 50;
      box(f.x + 12, y + 2, f.w - 28, 62, i % 2 ? C.row : C.row2); ctx().fillStyle = col; ctx().fillRect(f.x + 12, y + 2, 4, 56);
      ctx().font = `700 ${13 * G.FS()}px ${G.FONT}`; const L = G.wrap(repTxt(e), tw), ln = L.length > 2 ? [L[0], fit(L.slice(1).join(''), tw, 13)] : L; ctx().font = `700 ${11 * G.FS()}px ${G.FONT}`; const S2 = sub ? G.wrap(sub, tw) : [], sl = ln.length > 1 || S2.length < 2 ? S2.slice(0, 1).map((t, j) => S2.length > 1 ? fit(S2.join(''), tw, 11) : t) : [S2[0], fit(S2.slice(1).join(''), tw, 11)];   /* 細項：主句一行時可換兩行 */
      const n2 = ln.length + sl.length, y0 = y + 33 - (n2 - 1) * 8; ln.forEach((t, j) => G.txt(t, f.x + 24, y0 + j * 16, 13, C.ink, 'left', G.FONT, 700)); sl.forEach((t, j) => G.txt(t, f.x + 24, y0 + (ln.length + j) * 16, 11, C.sub, 'left', G.FONT, 700)); });
    if (np) btn(f.x + f.w - 132, f.y + 4, 90, 22, '俘虜處置', () => panel({ k: 'pris' }), { fs: 10, main: 1 }); }
  const MODAL = { confirm: 1, war: 1, battle: 1, prop: 1, talk: 1, nego: 1, ending: 1, bigev: 1, troff: 1 };
  function tap(p) { for (let i = B.length - 1; i >= 0; i--) if (hit(p, B[i])) { if (B[i].f) B[i].f(p); return; }
    { let bi = -1, bd = 10; for (let i = B.length - 1; i >= 0; i--) { const b = B[i]; if (!b.f || !b.b) continue; const dx = Math.max(b.x - p.x, 0, p.x - b.x - b.w), dy = Math.max(b.y - p.y, 0, p.y - b.y - b.h), d = Math.hypot(dx, dy); if (d < bd) { bd = d; bi = i; } } if (bi >= 0) { B[bi].f(p); return; } }   /* 按鈕外圍 10px 也算按到（最近的那顆） */
    if (V.pnl) { const b = V.pnlBox; if (b && !hit(p, b) && !MODAL[V.pnl.k]) closePanel(); return; }   /* 點面板外＝關（要做決定的面板除外） */
    if (V.more) return;   /* 更多展開中：點地圖不做事 */
    if (V.site || V.army || V.wsel) { V.site = null; V.army = null; V.wsel = null; return; }   /* 卡片開著：點外面任何地方＝關卡片，這一下不做別的事（跟本傳一樣） */
    const ar = M.pickArmy(p); if (ar) { V.army = ar; return; }
    if (V.scr === 'world') { const r = TK.MAP.pickRegion(p); if (r) V.wsel = r; return; }
    if (V.scr === 'region') { const e = M.pickExit(V.reg, p); if (e) { const from = V.reg; if (e.length === 1) goRegion(e[0], null, from); else panel({ k: 'exit', to: e, from }); return; }
      const s = M.pickSite(V.reg, p); V.site = s || null; } }
  /* ======================= 輸入 ======================= */
  U.down = function (p, id) { if (TK.dcClear) TK.dcClear(); V.press = p ? { x: p.x, y: p.y } : null; if (TK.CTRL && TK.CTRL.down(p, id)) return;   /* r3.826：記住按下的位置，按鈕畫按下圖 */   /* 親自操作：搖桿、8 鍵、頭像、軍令 */
    for (let i = B.length - 1; i >= 0; i--) if (B[i].drag && hit(p, B[i])) { V.drag = B[i]; B[i].drag(p.x); return; }
    ptr.set(id, { x: p.x, y: p.y, sx: p.x, sy: p.y, mv: 0 });
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) }; } };
  U.move = function (p, id) { if (TK.CTRL && TK.CTRL.move(p, id)) return; if (V.drag) { V.drag.drag(p.x); return; } const q = ptr.get(id); if (!q) return; const dx = p.x - q.x, dy = p.y - q.y; q.x = p.x; q.y = p.y;
    if (Math.hypot(p.x - q.sx, p.y - q.sy) > 6) q.mv = 1; if (!q.mv) return;
    if (pinch && ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); const ez = (V.pnl && U.ext[V.pnl.k] && U.ext[V.pnl.k].zoom) || (V.pnl && V.pnl.k === 'war' && TK.WAR && TK.BAT.b && !TK.BAT.b.ctl ? TK.WAR.zoom : null);   /* 觀戰可雙指縮放（親自操作時雙指是搖桿＋按鍵，不縮放） */ if (ez && pinch.d > 0) ez(d / pinch.d, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); else if (!V.pnl && V.scr !== 'sel' && pinch.d > 0) M.zoom(d / pinch.d, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); pinch.d = d; return; }
    if (V.pnl && V.pnl.k === 'war') { if (TK.WAR && TK.WAR.pan) TK.WAR.pan(dx, dy); return; }   // 大合戰：左右拖曳看戰場
    if (V.pnl && U.ext[V.pnl.k] && U.ext[V.pnl.k].pan) { U.ext[V.pnl.k].pan(dx, dy, { x: q.sx, y: q.sy }); return; }   /* 用按下的位置決定拖的是地圖還是側欄 */   // 城內畫面：拖曳平移（419）
    if (V.pnl) { V.sc = Math.max(0, Math.min(maxSc, V.sc - dy)); return; }
    if (V.scr === 'sel') { if (V.selP && V.selP.pk) V.sc = Math.max(0, Math.min(maxSc, V.sc - dy)); else { V.selGo = 0; M.pan(dx, dy); } return; }   /* r3.827：選勢力——清單開著捲清單，否則拖地圖 */
    if (V.scr === 'world' || V.scr === 'region') M.pan(dx, dy); };
  U.up = function (p, id) { if (TK.dcClear) TK.dcClear(); V.press = null; if (TK.CTRL && TK.CTRL.up(p, id)) return; const er = V.pnl && U.ext[V.pnl.k] && U.ext[V.pnl.k].rel; if (er) er();   /* 419：放開後的慣性 */ if (V.drag) { V.drag = null; return; } const q = ptr.get(id); ptr.delete(id); if (ptr.size < 2) pinch = null; if (!q || q.mv) return; tap(p); };
  U.wheel = function (p, dy) { const ez = (V.pnl && U.ext[V.pnl.k] && U.ext[V.pnl.k].zoom) || (V.pnl && V.pnl.k === 'war' && TK.WAR ? TK.WAR.zoom : null); if (ez && !(V.pnl.sel && p.x > G.LW - 290)) { ez(dy < 0 ? 1.12 : 1 / 1.12, p); return; } if (V.pnl || (V.scr === 'sel' && V.selP && V.selP.pk)) { V.sc = Math.max(0, Math.min(maxSc, V.sc + dy)); return; } if (V.scr === 'world' || V.scr === 'region') M.zoom(dy < 0 ? 1.12 : 1 / 1.12, p); };
  U.key = function (k) { if (TK.CTRL && TK.CTRL.key(k)) return; if (k !== 'escape') { if ((k === 'enter' || k === ' ') && V.scr !== 'sel' && !V.pnl) toggleRun(); return; }
    const ex = V.pnl && U.ext[V.pnl.k]; if (ex && ex.esc && ex.esc(V.pnl)) return;   /* 城內：先關右側詳情窗 */
    if (V.pnl) closePanel(); else if (V.site || V.army || V.wsel) { V.site = null; V.army = null; V.wsel = null; } else if (V.scr === 'region') goWorld(V.reg); else if (V.scr === 'world') panel({ k: 'sys' }); };
  /* 手機返回鍵＝× ／ Esc */
  let hist = 0; U.histOn = function () { if (hist) return; hist = 1; try { history.pushState({ tk: 1 }, ''); addEventListener('popstate', () => { if (G.mode !== 'tenka' && !(TK.LIVE && TK.LIVE.on)) return; try { history.pushState({ tk: 1 }, ''); } catch (e) {} if (G.mode === 'tenka') U.key('escape'); }); } catch (e) {} };
  U._tap = tap; U._B = () => B;   // 測試用
  U.h = { frame, btn, sealBtn, box, fit, closeBtn };   // 給 414 戰鬥畫面共用
})();
