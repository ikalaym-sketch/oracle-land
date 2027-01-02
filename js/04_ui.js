/* ==========================================================================
 * 神諭之地 — 04_ui.js
 * 版本    : r3.896.0  (2027-01-03)　修練與天命重新規劃：基礎、進階、輔助、身法、天命各 10 項，舊點數退回，巔峰每級多 1 點技能點；進階頁也有圓圈；跳過鍵只在說話時出現；回到標題的確認畫面修正
 * 舊版    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.891.0  (2027-01-02)　擊飛倒地與擊退煙塵；新招改成聚氣、重招改成停頓，地上紅框拿掉；修妖怪排隊不出手
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.886.0  (2027-01-01)　四種結局與終章結局改成到各地實際演出、夥伴信物八件與晚上的小劇情、介面省電、第一章光柱拿掉、白丸休息一定在神社
 * 說明    : 介面底層：搖桿、按鍵、HUD、提示、對話框、整合面板、增益浮窗
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *             50　04_ui
 *             60　05_dialog
 *            160　19_ui8
 *           1050　106_play
 *           1060　107_ux2
 *           1260　130_icons
 *           1500　161_hud2
 *           2550　273_toast_daily
 *           2780　297_bufpop
 * ========================================================================== */

/* ■ 04_ui
 * 說明    : 輸入與介面——浮動搖桿（左半屏）、多點觸控按鍵、鍵盤、HUD、提示（toast／banner）。
 */
G.MOD(50, '04_ui', (function () {
  'use strict';
G.IN = { mx: 0, my: 0, stick: null, keys: new Set(), atk: false, c1: false, c2: false, c3: false, skA: false, skB: false, m1: false, m2: false, ult: false, es: false };
(function () {
  const ctx = G.ctx, cv = G.cv, B = {}, ptr = new Map(), IN = G.IN, C = G.C;
  /* 天下爭霸合戰：提示、橫幅一律改成頭像列下方的小字（431 K.note） */
  const lvNote = (t, sub) => { const T = G.TK; if (!(T && T.LIVE && T.LIVE.on && T.KZ && T.KZ.note)) return false; T.KZ.note(sub && String(sub).length < 14 && !/[！!]$/.test(sub) ? t + '　' + sub : t);   /* 頭目招式的破解提示是本傳給玩家的，不帶進來 */ return true; };
  const UI = G.UI = { B, tst: null, ban: null, near: null,
    get menu() { return G.MENU && G.MENU.open; },
    layout() {
      const R = G.LW - 16 - G.SAFE.r, Bt = G.LH - 14 - G.SAFE.b, T = 12 + G.SAFE.t;
      /* r3.201.0：按鍵位置可調（選單 › 設定 ›「按鍵位置」五段）：越往後整組越密、越靠右下角，最後一段「斬」鍵貼齊角落。
       * q＝0～1；圓心往角落移、內外圈半徑縮小、外圈各鍵角度微調（避免互相重疊或被螢幕下緣切掉）。 */
      const q = Math.max(0, Math.min(4, (G.SAVE && G.SAVE.data && G.SAVE.data.pad) || 0)) / 4, mix = (a, b) => a + (b - a) * q;
      const cx = R - 50 + 26 * q, cy = Bt - 50 + 24 * q, ring = (an, d) => [cx + Math.cos(an * Math.PI / 180) * d, cy - Math.sin(an * Math.PI / 180) * d];
      /* r3.761.0：按鍵排列照介面改版（2026-12-15_0450_HUD_REVAMP_PLAN）：閃身貼普攻、三個招式在內圈、技能與奧義在外圈；仍跟著「按鍵位置」五段收縮 */
      const put = (k, an, d, r, label) => { const [x, y] = ring(an, d); B[k] = { x, y, r, label }; };
      B.atk = { x: cx, y: cy, r: 40, label: '斬' };
      put('m1', mix(186, 190), mix(84, 72), 25, '閃');
      [[150, 152], [117, 120], [84, 88]].forEach(([a0, a1], i) => put('c' + (i + 1), mix(a0, a1), mix(88, 76) - (i === 1 ? 0 : 2), 22, '招'));
      put('m2', mix(190, 180), mix(150, 128), 23, '身');
      put('skA', mix(160, 162), mix(150, 128), 24, '技');
      put('skB', mix(135, 137), mix(154, 132), 24, '技');
      put('ult', mix(107, 110), mix(156, 134), 27, '奧');
      put('es', mix(162, 164), mix(208, 178), 23, '裝');   // r3.403.0：裝備技
      if (G.TK && G.TK.LIVE && G.TK.LIVE.on) {   /* 天下爭霸 8 鍵：斬在角落；4 技能等距排成內圈扇形；外圈＝閃身、瞬步（左下）與奧義（上方） */
        [180, 150, 120, 90].forEach((a, i) => put(['c1', 'c2', 'c3', 'skA'][i], a, mix(96, 88), 24, '技'));
        put('m1', 172, mix(160, 146), 24, '閃'); put('m2', 145, mix(162, 148), 24, '身'); put('ult', 116, mix(166, 152), 28, '奧'); put('skB', 0, 9999, 1, ''); put('es', 0, 9999, 1, ''); }
      B.menu = { x: R - 58, y: T, w: 58, h: 30 };
      B.zoom = { x: R - 136, y: T, w: 70, h: 30 };
      B.potion = { x: B.m2.x - 54, y: Math.min(B.m2.y + 6, Bt - 24), r: 22 };   /* r3.761.0：藥排在瞬步左邊，不超出畫面下緣 */
    },
    /* r3.145.0：訊息排隊——同一時間 1 個橫幅＋1 個提示；後來的排隊（同文字不重複），排隊中顯示時間縮短 */
    bq: [], tq: [],
    toast(t, act) { if (lvNote(t)) return; const c = this.tst, T = act ? 200 : 110; if (!c || c.t < 30) { this.tst = { text: t, t: T, act }; return; } if (c.text === t) { c.t = Math.max(c.t, 80); return; }   // r3.146.0：act＝提示上的「前往」
      if (!this.tq.some(q => q.text === t)) { this.tq.push({ text: t, act }); if (this.tq.length > 3) this.tq.shift(); } if (c.t > 70) c.t = 70; },
    banner(t, sub) { if (lvNote(t, sub)) return; const c = this.ban; if (G.DLG && G.DLG.active()) { if (!this.bq.some(b => b.text === t)) this.bq.push({ text: t, sub }); return; }   // r3.146.0：對話中跳的橫幅，等對話結束
      if (!c || c.t < 20) { this.ban = { text: t, sub, t: 170 }; return; } if (c.text === t) return;
      if (!this.bq.some(b => b.text === t)) { this.bq.push({ text: t, sub }); if (this.bq.length > 4) this.bq.shift(); } if (c.t > 110) c.t = 110; },
    step() { if (this.tst && --this.tst.t <= 0) { this.tst = null; const q = this.tq.shift(); if (q) this.tst = { text: q.text, act: q.act, t: q.act ? 200 : this.tq.length ? 80 : 100 }; }
      const hold = G.DLG && G.DLG._endT && G.t - G.DLG._endT < 120;   // r3.146.0：劇情結束後 2 秒才出橫幅
      if (!hold && !this.ban && this.bq.length) { const n = this.bq.shift(); this.ban = { text: n.text, sub: n.sub, t: this.bq.length ? 130 : 170 }; }
      else if (!hold && this.ban && --this.ban.t <= 0) { this.ban = null; const n = this.bq.shift(); if (n) this.ban = { text: n.text, sub: n.sub, t: this.bq.length ? 130 : 170 }; }
      let mx = 0, my = 0; if (IN.stick) { mx = (IN.stick.x - IN.stick.ox) / 46; my = (IN.stick.y - IN.stick.oy) / 46; }
      const K = IN.keys; if (K.has('a') || K.has('arrowleft')) mx -= 1; if (K.has('d') || K.has('arrowright')) mx += 1; if (K.has('w') || K.has('arrowup')) my -= 1; if (K.has('s') || K.has('arrowdown')) my += 1;
      IN.mx = mx; IN.my = my; if (mx || my) IN.lastAct = G.t; }
  };
  const hit = (p, b) => b.r ? (p.x - b.x) ** 2 + (p.y - b.y) ** 2 <= (b.r + 8) ** 2 : p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  UI.hit = hit;
  /* r3.761.0：頭目血條的位置（26_boss、131_foes 共用）：置中，但不壓到左上主角面板、不壓到右上面板 */
  UI.bossBar = () => { let w = Math.min(380, G.LW * 0.42), x = (G.LW - w) / 2; const L0 = (UI.PR || 0) + 8, R0 = G.LW - 10 - G.SAFE.r - Math.min(236, G.LW * 0.27) - (G.SUMI && G.HUD2 ? 24 : 8); if (x < L0) { x = L0; w = Math.max(160, Math.min(w, R0 - x)); }
    if (w < 200 && UI._sumi) { const M = G.SUMI.mid(9999, 12, 1); w = Math.min(380, M.w); return { x: M.cx - w / 2, w, y: M.top - 3 }; }   /* 螢幕窄：上排放不下，移到第二排（狀態列與小地圖下方，跟任務條同一排） */
    return { x, w, y: G.SAFE.t + 9 }; };
  /* r3.402.0：技能鍵顯示條件——招式鍵：第一段已解鎖；身法：有設定；技 A／B、奧義：已學會 */
  UI.vis = k => { try { const W = G.WPN; if (!W || k === 'atk') return true; { const T4 = W.tk4 && W.tk4(); if (T4) return k === 'ult' ? !!W.ult() : k === 'm1' || k === 'm2' ? true : !!T4[k]; }   /* 天下爭霸：蒼真＝斬＋4 招（招式 1～3、技 A）＋身法 2＋奧義；技 B、秘傳不出現 */ if (G.TK && G.TK.KZ && G.TK.KZ.pos) return G.TK.KZ.vis(k);   /* 天下爭霸：操作別的武將時＝那位武將的按鍵 */ if (G.BEAST && G.BEAST.on()) return /^(c[123]|m[12])$/.test(k);
      if (G.LEON && G.LEON.on && G.LEON.on() && /^(c[123]|skA|skB|ult)$/.test(k)) { const d = G.LEON.SAV(); return k[0] === 'c' ? !!(d.keys[+k[1] - 1] || [])[0] : k === 'ult' ? !!d.ult : !!d.sp[k === 'skA' ? 0 : 1]; }   /* r3.631.0：里歐外觀時依里歐的按鍵設定顯示（原本照主角武器判斷 → 技 A／B、奧義、招式 2／3 被藏起來＝晶術、秘奧義按不到） */
      const wp = W.cur(), sl = W.slots();
      if (k[0] === 'c') { const ch = W.chain(+k[1] - 1), mv = wp && wp.MV[ch[0]]; return !!(mv && W.mvOk(mv)); }
      if (k === 'm1' || k === 'm2') return !!(wp && wp.BD[sl.M[k === 'm1' ? 0 : 1]]);
      if (k === 'skA' || k === 'skB') { const s = wp && wp.SK[sl[k === 'skA' ? 'A' : 'B']]; return !!(s && W.lv(s.id)); }
      if (k === 'ult') { const u = W.ult(); return !!(u && W.lv(u.id) > 0); }
      if (k === 'es') return !!(G.ESK && G.ESK.cur()); } catch (x) {} return true; };
  const toL = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * G.LW, y: (e.clientY - r.top) / r.height * G.LH }; };
  UI.fullscreen = function () { const d = document, el = d.documentElement;
    try { if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else { const r = el.requestFullscreen || el.webkitRequestFullscreen; if (r) { const q = r.call(el, { navigationUI: 'hide' }); if (q && q.then) q.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (x) {} }).catch(() => {}); } } } catch (x) {} };

  const paged = () => !!G.MENU && (G.MENU.open || (G.DLG && G.DLG.list && G.DLG.log) || (G.mode === 'title' && G.MAIN.memo()));   /* 正在看整頁（選單、對話記錄、首頁回憶） */
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); const p = toL(e); IN.lastAct = G.t;
    if (G.mode === 'title' && G.MAIN.memo()) { G.MENU.down(p); return; } if (G.mode === 'title' || G.mode === 'end') { G.MAIN.tap(p); return; }
    if (G.mode === 'tenka') { G.TK.down(p, e.pointerId); return; }   /* r3.813.0：天下爭霸 */
    if (G.ENDING && G.ENDING.cine && G.ENDING.cineTap(p)) return;   /* 結局演出：只有「跳過」和對話可以點 */
    if (G.DLG.active()) { G.DLG.tap(p); return; }
    if (G.mode !== 'play') return;
    if (G.TUT && G.TUT.on && G.TUT.down(p)) return;   /* r3.894.0：新手教學中只有發光的地方點得到 */
    if (G.MENU.open) { G.MENU.down(p); return; }
    if (G.TK && G.TK.LIVE && G.TK.LIVE.on && G.TK.LIVE.pz) { IN.stick = null; G.PARTY.tap(p); return; }   /* 天下爭霸合戰暫停中：只給暫停面板 */
    if (((G.KASSEN && (G.KASSEN.menu || G.KASSEN.resD)) || (G.TK && G.TK.KZ && G.TK.KZ.menu)) && G.PARTY) { IN.stick = null; G.PARTY.tap(p); return; }   /* r3.265.0：軍備浮層開著時，觸控只給浮層（原本選單鍵、小地圖、任務列會先接到＝點穿） */
    if (B.toast && UI.tst && UI.tst.act && hit(p, B.toast)) { const a = UI.tst.act; UI.tst = null; IN.stick = null; a(); return; }   // r3.146.0
    if (G.HUD2 && G.HUD2.tap && G.HUD2.tap(p)) { IN.stick = null; return; }   // r3.168.0：右上面板
    if (hit(p, B.menu)) { G.MENU.show(); IN.stick = null; return; }
    if (G.MMAP && G.MMAP.box && hit(p, G.MMAP.box)) { IN.stick = null; G.ROUTE.atlas(); return; }   // r3.153.0：小地圖→行旅繪圖
    const tkL = G.TK && G.TK.LIVE && G.TK.LIVE.on;
    if (!tkL && G.SHOP && hit(p, B.potion)) { G.SHOP.quick(); return; }
    if (!tkL && hit(p, B.zoom)) { G.setZI((G.ZI() + 1) % 3); return; }
    if (actNear() && hit(p, B.atk)) { G.STORY.interact(UI.near); return; }   // r3.100.0：斬鍵兼談／查
    if (G.PARTY && G.PARTY.tap(p)) return;   // 夥伴頭像：指令／大連攜
    for (const k of ['atk', 'c1', 'c2', 'c3', 'skA', 'skB', 'm1', 'm2', 'ult', 'es']) if (!hidB() && UI.vis(k) && hit(p, B[k])) {   /* r3.402.0：沒學會／沒設定的鍵隱藏，也點不到 */ IN[k] = true; ptr.set(e.pointerId, k); return; }
    if (p.x < G.LW * 0.55 && !IN.stick) { IN.stick = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y }; ptr.set(e.pointerId, 'stick'); }
  }, { passive: false });
  window.addEventListener('pointermove', e => { if (G.mode === 'tenka') { G.TK.move(toL(e), e.pointerId); return; } if (G.TUT && G.TUT.on) { G.TUT.move(toL(e)); if (G.TUT.busy()) return; } if (paged()) { G.MENU.move(toL(e)); return; }
    const s = IN.stick; if (!s || s.id !== e.pointerId) return; const p = toL(e), dx = p.x - s.ox, dy = p.y - s.oy, d = Math.hypot(dx, dy), R = 46;
    if (d > R) { s.ox = p.x - dx / d * R; s.oy = p.y - dy / d * R; } s.x = p.x; s.y = p.y; }, { passive: false });
  const up = e => { if (G.mode === 'tenka') { G.TK.up(toL(e), e.pointerId); return; } if (paged()) G.MENU.up(toL(e)); if (G.TUT && G.TUT.on) G.TUT.up(toL(e)); if (IN.stick && IN.stick.id === e.pointerId) IN.stick = null; ptr.delete(e.pointerId); };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { if (G.mode === 'tenka') { e.preventDefault(); G.TK.wheel(toL(e), e.deltaY * G.LH / innerHeight); return; } if (G.TUT && G.TUT.busy()) { e.preventDefault(); return; } if (paged()) { e.preventDefault(); G.MENU.wheel(toL(e), e.deltaY * G.LH / innerHeight); return; }
    /* r3.831.0：滾輪換視角（往上＝近、往下＝遠）；一次轉動只換一段 */
    if (G.mode !== 'play' || G.DLG.active() || G.modalOn() || (G.BUFPOP && G.BUFPOP.on)) return; e.preventDefault(); const n = performance.now(); if (n - whT > 400) whS = 0; if (n - whC < 260) { whT = n; return; } whT = n; whS += e.deltaMode ? e.deltaY * 40 : e.deltaY; if (Math.abs(whS) < 60) return; if (G.TK && G.TK.LIVE && G.TK.LIVE.on && G.TK.KZ && G.TK.KZ.zoomStep) { G.TK.KZ.zoomStep(whS < 0 ? 1 : -1); whS = 0; whC = n; return; } G.setZI(G.ZI() + (whS < 0 ? 1 : -1)); whS = 0; whC = n; }, { passive: false }); let whS = 0, whT = 0, whC = 0;
  window.addEventListener('blur', () => { IN.stick = null; IN.keys.clear(); ptr.clear(); });
  window.addEventListener('keydown', e => { const k = e.key.toLowerCase(); IN.lastAct = G.t; if (G.mode === 'tenka') { IN.keys.add(k); G.TK.key(k); return; }   /* r3.814.0：天下爭霸親自操作要知道按住哪些鍵 */ if (e.repeat && 'jkluioe 123'.includes(k)) return; if (G.TUT && G.TUT.on && G.TUT.key(k)) { e.preventDefault(); return; } IN.keys.add(k);
    const play = G.mode === 'play' && !G.DLG.active() && !(G.ENDING && G.ENDING.cine);
    if (play && !G.MENU.open) { const map = { j: 'atk', k: 'm1', shift: 'm1', l: 'm2', u: 'skA', i: 'skB', o: 'ult', p: 'es', 1: 'c1', 2: 'c2', 3: 'c3' }; if (k === 'j' && actNear()) { G.STORY.interact(UI.near); return; } if (map[k]) IN[map[k]] = true; if (k === 'e' && UI.near) G.STORY.interact(UI.near); }
    if ((k === 'escape' || k === 'm' || k === 'tab') && play) { e.preventDefault(); if (G.MENU.open) G.MENU.close(); else G.MENU.show(); }
    if (G.DLG.active() && G.DLG.log && (k === 'escape' || k === ' ' || k === 'enter')) { G.DLG.log = false; return; }
    if (k === ' ' || k === 'enter') { if (G.DLG.active()) G.DLG.advance(); else if (G.mode === 'title' || G.mode === 'end') G.MAIN.tap(null); } });
  window.addEventListener('keyup', e => IN.keys.delete(e.key.toLowerCase()));
  IN.down = k => { for (const v of ptr.values()) if (v === k) return true; return k === 'atk' ? IN.keys.has('j') : false; };   /* r3.683.0：按鍵是否還按著（普攻蓄力用） */

  /* ---------- 繪製 ---------- */
  function pill(b, label, on) { ctx.fillStyle = on ? 'rgba(90,60,30,.75)' : 'rgba(12,8,10,.55)'; G.rr(b.x, b.y, b.w, b.h, 15); ctx.fill(); ctx.strokeStyle = 'rgba(227,194,122,.5)'; ctx.lineWidth = 1; G.rr(b.x + .5, b.y + .5, b.w - 1, b.h - 1, 15); ctx.stroke();
    G.txt(label, b.x + b.w / 2, b.y + b.h / 2 + 1, 11, C.ink, 'center', G.FONT, 700); }
  UI.pill = pill;
  const hidB = () => !!(G.TK && G.TK.LIVE && G.TK.LIVE.on && G.TK.KZ && G.TK.KZ.hideB && G.TK.KZ.hideB());   /* 天下爭霸觀戰：不出招式鍵 */
  /* r3.100.0：附近有可對話／調查的對象、且身邊沒有敵人時，「斬」鍵改成「談／查」 */
  const actNear = () => { const n = UI.near; if (!n || (G.DOJO && G.DOJO.LS && G.DOJO.LS.on)) return null;   /* 道場傳授中，斬鍵不變成「談」 */ const H = G.H, R = G.HERO_H * 3; for (const e of G.E) if (e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && Math.hypot(e.x - H.x, (e.y - H.y) * 1.4) < R) return null; return n; };
  UI.actNear = actNear;
  /* r3.154.0：冷卻改成環狀——按鈕淡暗＋外圈金環隨時間補滿；冷卻結束閃一下 */
  const CDP = {}, CDF = {};
  function cdRing(b, k, cd, dim) { const was = CDP[k] || 0; CDP[k] = cd; if (was > 0.02 && cd <= 0 && !dim) CDF[k] = G.t;
    if (cd > 0) { ctx.fillStyle = dim ? 'rgba(8,5,8,.55)' : 'rgba(8,5,8,.38)'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 3, 0, 6.283); ctx.fill();
      if (!dim) { ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 1, 0, 6.283); ctx.stroke();
        ctx.strokeStyle = '#f3d98a'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 1, -1.5708, -1.5708 + 6.283 * (1 - cd)); ctx.stroke(); ctx.lineCap = 'butt'; } }
    const ft = CDF[k] !== undefined ? G.t - CDF[k] : 99; if (ft < 18) { const a = 1 - ft / 18; ctx.strokeStyle = `rgba(255,236,170,${a})`; ctx.lineWidth = 2 + 4 * a; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 2 + ft * 0.5, 0, 6.283); ctx.stroke(); } }
  /* 城裡、安全區沒有敵人時，招式鍵淡一點，畫面才看得清楚；按任何一顆、出招就亮回來（斬／談、藥、羽毛不變） */
  let QK = 1, QT = -999; function quiet() { const d = G.SC.def || {}, A = G.H.act, L = G.TK && G.TK.LIVE && G.TK.LIVE.on; if ([...ptr.values()].some(k => k && k !== 'atk' && UI.B[k]) || (A && A.kind)) QT = G.t; const calm = (d.safe || d.town) && !L && !(G.TRAIN && G.TRAIN.on) && !(G.CAMP && G.CAMP.on) && !(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) && !G.E.some(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train); QK += ((calm && G.t - QT > 180 ? 0.45 : 1) - QK) * (calm ? 0.06 : 0.3); if (QK > 0.99) QK = 1; }
  function round(b, k, big, cd, sub, glow, dim, ic) { if (k === 'atk' || QK >= 1) return round0(b, k, big, cd, sub, glow, dim, ic); const g = ctx.globalAlpha; ctx.globalAlpha = g * QK; try { return round0(b, k, big, cd, sub, glow, dim, ic); } finally { ctx.globalAlpha = g; } }
  function round0(b, k, big, cd, sub, glow, dim, ic) { const on = [...ptr.values()].includes(k); if (dim) cd = Math.max(cd, 0.0001);
    ctx.fillStyle = on ? 'rgba(120,40,30,.75)' : 'rgba(18,12,14,.55)'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.283); ctx.fill();
    ctx.strokeStyle = glow ? `rgba(255,190,215,${0.6 + 0.4 * Math.sin(G.t * 0.2)})` : 'rgba(227,194,122,.85)'; ctx.lineWidth = big || glow ? 2.2 : 1.5; ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 3, 0, 6.283); ctx.stroke();
    if (ic && (G.drawIcon || typeof ic === 'function')) { ctx.save(); ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 4, 0, 6.283); ctx.clip(); const okI = typeof ic === 'function' ? ic(b.x - b.r + 4, b.y - b.r + 4, (b.r - 4) * 2, dim ? 0.35 : 0.95) : G.drawIcon(ic, b.x - b.r + 4, b.y - b.r + 4, (b.r - 4) * 2, dim ? 0.35 : 0.95);
      ctx.restore(); cdRing(b, k, cd, dim); if (okI) { if (sub) { ctx.fillStyle = 'rgba(10,7,9,.7)'; G.rr(b.x - 19, b.y + b.r - 9, 38, 12, 4); ctx.fill(); G.txt(sub, b.x, b.y + b.r - 3, 8, cd > 0 ? C.dim : C.gold, 'center', G.FONT, 700); } return; } }   // 有圖示：圖示＋下方名稱
    if (!ic || !G.drawIcon) cdRing(b, k, cd, dim);
    G.txt(b.label, b.x, b.y + (sub ? -4 : 1), big ? 26 : 16, cd > 0 ? C.dim : C.ink, 'center', G.FONT_S, 900);
    if (sub) G.txt(sub, b.x, b.y + 11, 8, cd > 0 ? C.dim : C.gold, 'center', G.FONT, 700); }
  /* ---------- 介面有變才重畫 ----------
   * UI.part(代號, 狀態字串, x, y, 寬, 高, 畫法)：狀態跟上次一樣就直接貼上次畫好的那一塊；不一樣才真的畫。
   * 每 2 秒一定重畫一次（圖晚載好、漏掉的狀態會自己補回來）。範圍要包住畫法會畫到的地方 */
  const PC = {}; let PT = null; UI.parts = PC; UI.partOn = true;
  UI.part = (k, sig, x, y, w, h, fn) => { const cv = ctx.canvas, t = ctx.getTransform(), s = t.a; if (!UI.partOn || t.b || t.c || !(s > 0) || ctx.filter !== 'none') return fn();
    const X = Math.max(0, Math.floor(x * s + t.e)), Y = Math.max(0, Math.floor(y * t.d + t.f)), W = Math.min(cv.width, Math.ceil((x + w) * s + t.e)) - X, H9 = Math.min(cv.height, Math.ceil((y + h) * t.d + t.f)) - Y; if (W < 1 || H9 < 1) return;
    const full = sig + '|' + X + ',' + Y + ',' + W + ',' + H9 + '|' + s + '|' + ((G.t || 0) >> 7); let p = PC[k]; const raw = (G.GLR && G.GLR.raw) || CanvasRenderingContext2D.prototype.drawImage, al = ctx.globalAlpha;
    if (!p || p.sig !== full) { if (!p) { p = PC[k] = { cv: document.createElement('canvas'), n: 0 }; p.g = p.cv.getContext('2d'); } if (p.cv.width !== W || p.cv.height !== H9) { p.cv.width = W; p.cv.height = H9; } else p.g.clearRect(0, 0, W, H9);
      if (!PT) { PT = document.createElement('canvas'); PT.g = PT.getContext('2d'); } if (PT.width < W) PT.width = W; if (PT.height < H9) PT.height = H9; PT.g.clearRect(0, 0, W, H9); PT.g.drawImage(cv, X, Y, W, H9, 0, 0, W, H9);   /* 先把底下已經畫的東西收起來 */
      const wipe = () => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(X, Y, W, H9); ctx.restore(); }; wipe(); ctx.save(); ctx.globalAlpha = 1; try { fn(); } finally { ctx.restore(); } p.g.drawImage(cv, X, Y, W, H9, 0, 0, W, H9); wipe();
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; raw.call(ctx, PT, 0, 0, W, H9, X, Y, W, H9); ctx.restore(); p.sig = full; p.n++; }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = al; raw.call(ctx, p.cv, X, Y); ctx.restore(); };
  /* 目前目標在哪裡：每 8 格算一次（原本一格算三、四次，是介面裡最花時間的一項） */
  let GO9 = { t: -99, id: '', v: null }; UI.goal = () => { const t = G.t || 0; if (t - GO9.t >= 8 || t < GO9.t || GO9.id !== G.SC.id) GO9 = { t, id: G.SC.id, v: (G.STORY.target && G.STORY.target()) || null }; return GO9.v; };
  UI.goalDirty = () => { GO9.t = -99; };
  /* 發光的框（r3.894.0）：教學、指路共用；r＝圓角（給半徑一樣大就是圓） */
  UI.ring = (x, y, w, h, r) => { const q = .5 + .5 * Math.sin(Date.now() / 170); ctx.save(); ctx.globalAlpha = 1; ctx.strokeStyle = `rgba(255,214,120,${.62 + .38 * q})`; ctx.lineWidth = 2.6; ctx.shadowColor = '#ffd678'; ctx.shadowBlur = 8 + 10 * q; G.rr(x - 2 - q * 2, y - 2 - q * 2, w + 4 + q * 4, h + 4 + q * 4, (r || 7) + q * 2); ctx.stroke(); ctx.restore(); };
  /* 畫面外目標：邊緣箭頭＋名稱＋距離 */
  function drawGuide() {
    const tg = UI.goal(); if (!tg || tg.x === undefined) return;
    const p = G.SC.toScreen(tg.x, tg.y - G.HERO_H * 0.6, tg.y), m = 34, top = 86 + G.SAFE.t; let bot = G.LH * 0.58;   // 下緣讓給按鍵區，箭頭不壓按鈕
    const inside = p.x > m && p.x < G.LW - m && p.y > top && p.y < bot;
    if (inside) return;
    const cx = G.LW / 2, cy = G.LH / 2, dx = p.x - cx, dy = p.y - cy;
    const k = Math.min((G.LW / 2 - m) / Math.abs(dx || 1e-3), ((dy < 0 ? cy - top : bot - cy)) / Math.abs(dy || 1e-3));
    const MB = G.MMAP && G.MMAP.box, ax = cx + dx * k, ay0 = dx > 0 ? Math.min(cy + dy * k, G.LH * 0.28) : cy + dy * k, ay = MB && ax > MB.x - 40 && ay0 < MB.y + MB.h + 14 ? MB.y + MB.h + 14 : ay0 /* r3.153.0：不壓小地圖 */, an = Math.atan2(dy, dx), pulse = 0.75 + 0.25 * Math.sin(G.t * 0.15);
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(an); ctx.globalAlpha = pulse;
    ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-6, -11); ctx.lineTo(-1, 0); ctx.lineTo(-6, 11); ctx.closePath(); ctx.fill(); ctx.restore();
    /* r3.894.0：箭頭旁邊寫要去的地方和距離（原本只有箭頭） */
    const t = (tg.label ? tg.label + ' ' : '') + Math.round(Math.hypot(tg.x - G.H.x, tg.y - G.H.y) / 10) + ' m', f9 = 11.5 * G.FS(); ctx.save(); ctx.font = `900 ${f9}px ${G.FONT_S}`; const w9 = ctx.measureText(t).width, side = Math.abs(dx) * G.LH > Math.abs(dy) * G.LW, tx = side ? ax - Math.sign(dx) * (20 + w9 / 2) : Math.max(w9 / 2 + 8, Math.min(G.LW - w9 / 2 - 8, ax)), ty = side ? ay : ay - Math.sign(dy) * 24;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(18,13,10,.86)'; ctx.strokeText(t, tx, ty); ctx.fillStyle = '#FFE9B8'; ctx.fillText(t, tx, ty); ctx.restore();
  }
  UI.draw = function () {
    const H = G.H, rd = G.RPG.d(), x0 = 10 + Math.min(G.SAFE.l, 6), y0 = 12 + G.SAFE.t;
    /* r3.761.0：左上照介面改版：深色面板包住頭像、名字＋血量一列、生命條（剛損失的血淺橘色）、氣力條等寬；經驗條移到畫面最下緣；區域等級移到右上面板下方 */
    const PH = (G.TK && G.TK.KZ && G.TK.KZ.pos && G.TK.KZ.plate && G.TK.KZ.plate()) || H;   /* 天下爭霸：操作別的武將時，左上顯示那位武將 */
    const tkl = !!(G.TK && G.TK.LIVE && G.TK.LIVE.on);   /* r3.825：天下爭霸合戰不畫本傳左上面板（等級、氣、經驗），改由 431 的我方武將列 */
    UI._sumi = !tkl; const PR = UI.PR = tkl ? 8 + Math.min(G.SAFE.l, 6) : G.SUMI.right(), low = !tkl && PH.hp < PH.hpMax * 0.3, full = rd.qi >= 100, FS = G.FS();
    if (low) { const a = 0.11 + 0.05 * Math.sin(G.t * 0.12), g = ctx.createRadialGradient(G.LW / 2, G.LH / 2, G.LH * 0.35, G.LW / 2, G.LH / 2, G.LW * 0.62);   /* 危急：畫面四周淡紅 */
      g.addColorStop(0, 'rgba(200,30,20,0)'); g.addColorStop(1, `rgba(200,30,20,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, G.LW, G.LH); }
    const mbox = tkl ? null : G.SUMI.hero(PH, rd, low, full);   /* r3.827.0：水墨左上狀態（437） */
    if (!tkl) { const eh = 3, ey = G.LH - eh - G.SAFE.b; ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, ey, G.LW, eh); ctx.fillStyle = '#d8b25a'; ctx.fillRect(0, ey, G.LW * Math.max(0, Math.min(1, rd.exp / G.RPG.needNow())), eh); }   /* 經驗條：畫面最下緣 */
    { const d = G.SC.def || {}, df = G.SAVE.data.diff, safe = (d.safe || d.town) && !(G.TRAIN && G.TRAIN.on) && !(G.CAMP && G.CAMP.on) && !G.E.some(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train);   /* r3.430.0：有敵人就不顯示安全區（外傳 E03～E05 戰線） */   // r3.19.1：地圖等級與難度
      /* r3.296.0：合戰有自己的上方戰況列，不再顯示區域等級；副本難度蓋過全遊戲難度（不再「普通＋普通」）；頭目戰中不顯示「安全區」 */
      const gd = G.GDIFF ? G.GDIFF.cur() : null, war = G.EV && G.EV.cur && G.EV.cur.war ? G.EV.cur : (G.KZA() && G.KZA().c && G.KZA().c.id === G.SC.id ? G.KZA().c : null), inBoss = !!(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done), dn = df ? df : gd,
        tag = war ? '' : G.TRAIN && G.TRAIN.on ? G.TRAIN.tag() : safe ? (inBoss ? '' : '安全區') : '區域 Lv ' + (G.RGWAR && G.RGWAR.on && G.RGWAR.on() ? G.RGWAR.W().lv : war && war.lv ? war.lv : G.FOEAI ? G.FOEAI.lvOf(/^Q_/.test(G.SC.id || '') ? Math.max(d.lv || 1, (G.RPG.d().lv || 1) - 2) : undefined) : (d.lv || 1)) + '　難度 ' + (dn ? dn.n : '普通');
      if (tag) { const h = Math.round(12.5 * FS + 9), ty = (G.HUD2 && G.HUD2.bot ? G.HUD2.bot : 10 + G.SAFE.t + 32) + 3, ub = B.ult, hitU = ub && UI.vis('ult') && ty + h > ub.y - ub.r;   /* 右上面板下方；碰到奧義鍵就往左讓 */
        UI.tagB = ty + h; G.SUMI.tag(hitU ? Math.min(G.LW - 6 - G.SAFE.r, ub.x - ub.r - 6) : G.LW - 6 - G.SAFE.r, ty + h / 2, tag, { z: 10, al: 'right', col: safe ? '#9BDB9B' : df ? df.c : gd && gd.n !== '普通' ? gd.c : '#E6D9BE' }); } else UI.tagB = 0; }
    if (mbox) B.menu = mbox;   /* r3.827.0：點半身像開選單，☰ 由 437 畫 */
    else { B.menu = { x: x0 - 4, y: y0 - 6, w: 30, h: 30 }; const bx = x0 + 9, by = y0 + 7;   /* r3.825：天下合戰＝左上角獨立小鈕，不蓋住武將頭像 */ ctx.fillStyle = 'rgba(12,8,10,.88)'; ctx.beginPath(); ctx.arc(bx, by, 8, 0, 6.283); ctx.fill(); ctx.strokeStyle = C.gold; ctx.lineWidth = 1; ctx.stroke();   // r3.168.0：點頭像開選單（右上角小☰）
      ctx.fillStyle = C.gold; for (let i = -1; i <= 1; i++) ctx.fillRect(bx - 4, by + i * 2.6 - 0.6, 8, 1.3); } if (!(G.TK && G.TK.LIVE && G.TK.LIVE.on)) { if (G.SHOP) G.SHOP.hud(B.potion); }   /* 天下爭霸合戰：不出本傳的回復藥 */
    if (!tkl) drawGuide();   /* 天下爭霸合戰：不畫本傳任務箭頭 */
    if (IN.stick) { const s = IN.stick; ctx.strokeStyle = 'rgba(243,232,210,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.ox, s.oy, 46, 0, 6.283); ctx.stroke();
      ctx.fillStyle = 'rgba(243,232,210,.32)'; ctx.beginPath(); ctx.arc(s.x, s.y, 20, 0, 6.283); ctx.fill(); }
    else if (G.playT < 60 * 30 && !(G.TK && G.TK.LIVE && G.TK.LIVE.on)) G.txt('左側滑動移動', 18 + G.SAFE.l, G.LH - 20 - G.SAFE.b, 11, C.dim, 'left', G.FONT, 500);
    const B8 = { guard: '擋', dash: '衝', roll: '翻', jump: '跳', shunpo: '瞬', shukuchi: '縮', shikku: '疾', kiri: '霧' };
    const W = G.WPN, wp = W.cur(), sl = W.slots(), n2 = t => t ? t.slice(0, 2) : '';
    const cdOf = (k, tot) => tot ? Math.min(1, (H.cd[k] || 0) / tot) : 0;
    const more = (b, n) => { ctx.globalAlpha = QK; for (let j = 0; j < n; j++) { ctx.fillStyle = '#f3d98a'; ctx.beginPath(); ctx.arc(b.x - (n - 1) * 4 + j * 8, b.y + b.r + 5, 2.4, 0, 6.283); ctx.fill(); } ctx.globalAlpha = 1; };   /* 按鍵下面的亮點＝還能連用幾次（武技擴展、備步），跟招式鍵的三點同一種 */
    const pz = G.TK && G.TK.KZ && G.TK.KZ.pos;   /* 天下爭霸：操作別的武將中 */
    if (!hidB()) { quiet();
    if (!pz) { const an = actNear(); B.atk.label = an ? (an.kind === 'look' ? '查' : '談') : G.BEAST && G.BEAST.on() ? '爪' : '斬'; round(B.atk, 'atk', true, 0, '', !!an);
      if (an) { const lab = (an.kind === 'look' ? '調查・' : '談・') + an.label, hw = Math.min(230, G.SUMI.wd(lab, 13)) / 2 + 20, fk = B.potion; G.SUMI.tag(Math.min(G.LW / 2, fk.x - fk.r - 4 - hw), G.LH - 28 - G.SAFE.b, lab, { z: 13, max: 230, col: C.gold }); } }   /* 畫面下方正中；窄螢幕往左讓開藥鍵 */
    const bst = (G.BEAST && G.BEAST.on()) || !!pz; if (pz) G.TK.KZ.drawBtns(B, round); else if (bst) G.BEAST.drawBtns(B, round);   /* r3.406.0：魔獸化中招式鍵換成吐息／翼風／俯衝 */
    const T4 = !bst && W.tk4 && W.tk4(); if (T4) ['c1', 'c2', 'c3', 'skA'].forEach(k => { const s = T4[k] && wp.SK[T4[k]]; if (s) round(B[k], k, false, cdOf(s.id, W.cd(s) * 60), n2(s.n), false, false, 'mv:' + s.id); });   /* 天下爭霸：武器原本的 4 個技能 */
    if (!bst && !T4) ['c1', 'c2', 'c3'].forEach((k, i) => { if (!UI.vis(k)) return; const ch = W.chain(i), cs = H.chainSt, seg = cs && cs.k === i && cs.win > 0 && cs.i < 2 && ch[cs.i + 1] ? cs.i + 1 : 0, mv = wp.MV[ch[seg]], ok = mv && W.mvOk(mv), qok = !G.MVQI || rd.qi >= G.MVQI.need(seg, mv);   /* r3.804.0：氣不夠＝按鍵變灰 */
      round(B[k], k, false, seg ? 0 : cdOf('k:' + i, W.chainCd(i)), ok ? n2(mv.n) : '', seg > 0, !ok || !qok, mv && 'mv:' + mv.id);
      const b = B[k]; ctx.globalAlpha = QK; for (let j = 0; j < 3; j++) { ctx.fillStyle = !ch[j] ? 'rgba(255,255,255,.15)' : j === seg ? '#f3d98a' : 'rgba(243,217,138,.45)'; ctx.beginPath(); ctx.arc(b.x - 8 + j * 8, b.y + b.r + 5, 2.4, 0, 6.283); ctx.fill(); } ctx.globalAlpha = 1; });   // 3 點＝3 段，亮點＝下一段
    if (!pz) ['m1', 'm2'].forEach((k, i) => { const b = wp.BD[sl.M[i]]; if (!b) return; B[k].label = B8[b.id] || B[k].label;   /* r3.848.0：身法鍵的大字跟著裝的系 */ const SP = G.BODY2 && G.BODY2.SPR, sn = SP ? SP.n : 0; round(B[k], k, false, b && !sn ? cdOf('m:' + b.id, b.cd1 || b.cd) : 0, b ? b.n : ''); if (sn) more(B[k], sn); });
    if (!bst && !T4) ['skA', 'skB'].forEach(k => { const s = wp.SK[sl[k === 'skA' ? 'A' : 'B']], lv = s ? W.lv(s.id) : 0; if (!s || !lv) return; const sn = G.GROW && G.GROW.spareSk && G.GROW.spareSk(s.id, 0); round(B[k], k, false, sn ? 0 : cdOf(s.id, W.cd(s) * 60), n2(s.n), false, !lv, 'mv:' + s.id); if (sn) more(B[k], (H.cd[s.id] || 0) > 0 ? 1 : 2); });
    if (G.ESK && !bst && !T4) G.ESK.draw(B.es, round);   /* r3.403.0：裝備技鍵 */
    const us = W.ult(), ultOk = us && W.lv(us.id) > 0; if (ultOk && !bst) round(B.ult, 'ult', false, ultOk ? 1 - rd.qi / 100 : 0, ultOk ? n2(us.n) : '', ultOk && rd.qi >= 100, !ultOk, us && 'mv:' + us.id);
    if (ultOk && !bst && rd.qi >= 100) { const b = B.ult, a = 0.6 + 0.4 * Math.sin(G.t * 0.15); ctx.strokeStyle = `rgba(255,214,120,${a})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 4, 0, 6.283); ctx.stroke();   /* r3.761.0：奧義就緒 */
      ctx.fillStyle = 'rgba(12,8,10,.85)'; G.rr(b.x - 26, b.y + b.r + 3, 52, 14, 7); ctx.fill(); G.txt('奧義就緒', b.x, b.y + b.r + 10.5, 9, '#ffd678', 'center', G.FONT, 900); }
    }
    /* r3.204.0：普攻鍵上方不再顯示「一段／二段…」（跟其他按鍵不協調） */
    let bT = 0, bB = 0, bF = 0;   /* 橫幅的上下緣（地名要讓開）；bF＝戰鬥中的橫幅 */
    if (UI.ban && !(G.DLG._endT && G.t - G.DLG._endT < 120)) { const T = UI.ban.t, a = Math.max(0, Math.min(1, T / 20, (170 - T) / 20)); ctx.globalAlpha = a;
      if (G.HUD2 && G.E && G.E.some(e => e.st !== 'dead' && !(e.delay > 0))) {   /* r3.172.0：戰鬥中的橫幅（招式名、提示）縮成上方小牌，不再橫過整個畫面蓋住戰鬥 */
        /* r3.762.0：頭目戰時排在頭目卡下方；r3.828.0：左右讓開狀態列與小地圖，一行放不下就分兩行 */
        const fs = G.FS(), t1 = UI.ban.text, t2 = UI.ban.sub; ctx.font = `900 ${14 * fs}px ${G.FONT_S}`; const w1 = ctx.measureText(t1).width; ctx.font = `700 ${10 * fs}px ${G.FONT}`; const w2 = t2 ? ctx.measureText(t2).width : 0;
        let y = UI.BCARD ? UI.BCARD.bot + 4 : G.SUMI && G.SUMI.low() ? G.SUMI.low() + 2 : y0 - 2, L = (UI.PR || 0) + 8; const R = G.LW - 18 - G.SAFE.r - Math.min(236, G.LW * .27) - 14, cx0 = (L + R) / 2, hud = 78 * fs + G.SAFE.t; if (y >= hud || R - L < 240) { y = Math.max(y, hud + 2); L = 150 * fs + G.SAFE.l; }
        const one = w1 + (w2 ? w2 + 14 : 0) + 28, two = one > R - L && w2, w = Math.min(R - L, two ? Math.max(w1, w2) + 28 : one), h = two ? 24 * fs + 17 * fs : 24, x = Math.max(L, Math.min(R - w, (R - L < 240 || cx0 < L + w / 2 ? (L + R) / 2 : cx0) - w / 2)), ft = (t, z, m, f, b) => { ctx.font = `${b} ${z * fs}px ${f}`; const q = ctx.measureText(t).width; return q > m ? z * m / q : z; };
        UI.banB = y + h; bT = y - 3; bB = y + h + 3; bF = 1; G.SUMI.mark(x - 8, bT, w + 16, h + 6); G.SUMI.both(x - 14, y - 3, w + 28, h + 6, 22);
        if (two) { G.txt(t1, x + w / 2, y + 13 * fs, ft(t1, 14, w - 20, G.FONT_S, 900), C.ink, 'center', G.FONT_S, 900); G.txt(t2, x + w / 2, y + 30 * fs, ft(t2, 10, w - 20, G.FONT, 700), C.gold, 'center', G.FONT, 700); }
        else { G.txt(t1, x + 14, y + 12.5, t2 ? 14 : ft(t1, 14, w - 24, G.FONT_S, 900), C.ink, 'left', G.FONT_S, 900); if (t2) G.txt(t2, x + 14 + w1 + 14, y + 13, 10, C.gold, 'left', G.FONT, 700); } ctx.globalAlpha = 1; } else {
      const fs = G.FS(), SU = G.SUMI, lo = SU.low(), y = Math.max(G.LH * 0.3, lo ? lo + 32 * fs : 0), t2 = UI.ban.sub, w = Math.min(G.LW - 24, Math.max(SU.wd(UI.ban.text, 20), t2 ? SU.wd(t2, 12) : 0) + 130), h = (t2 ? 64 : 42) * fs;
      bT = y - 21 * fs; bB = bT + h; SU.both(G.LW / 2 - w / 2, bT, w, h, 56); SU.fit(UI.ban.text, G.LW / 2, y + 1, w - 90, 20, '#FFF0D0', 'center'); if (t2) SU.fit(t2, G.LW / 2, y + 26 * fs, w - 90, 12, C.gold, 'center'); ctx.globalAlpha = 1; } }
    if (tkl) UI.place = null;   /* 天下爭霸合戰：不出地名 */
    if (UI.place && UI.place.t > 0) { UI.place.t--; const a = Math.min(1, UI.place.t / 20, (150 - UI.place.t) / 20); ctx.globalAlpha = Math.max(0, a) * (bF || G.SUMI.low() || (G.VX && G.VX.dimT > 0 && G.VX.dimA > 0.6) ? 0 : 1);   /* 合戰、戰鬥中有橫幅：不疊地名（右上小地圖有） */
      const pw2 = G.SUMI.wd(UI.place.text, 14) / 2 + 40, hh = 15 * G.FS(); let py = y0 + 48 * G.FS(); if (!tkl && G.LW / 2 - pw2 < PR + 6) py = Math.max(py, G.SUMI.top + 20); if (bB && py + hh > bT && py - hh < bB) py = bB + hh; G.SUMI.tag(G.LW / 2, py, UI.place.text, { z: 14 }); ctx.globalAlpha = 1; }
    G.BANTER.draw(); UI.drawToast();
  };
  /* 提示：一筆墨，太長分兩行；帶 act 的右邊多一個朱紅「前往設定」（點一下直接打開對應選單頁） */
  UI.drawToast = function () { UI.B.toast = null; const T = UI.tst; if (!T) return; const fs = G.FS(), SU = G.SUMI, bw = T.act ? SU.wd('前往設定', 13) + 34 : 0; ctx.save(); ctx.globalAlpha = Math.min(1, T.t / 15); ctx.font = `900 ${13 * fs}px ${G.FONT_S}`;
    const L = G.wrap(String(T.text), G.LW * .58 - bw), tw = Math.max(...L.map(l => ctx.measureText(l).width)), lh = 19 * fs, h = L.length * lh + 12, w = Math.ceil((tw + 48) / 8) * 8, x = (G.LW - w - bw) / 2, y = G.LH * .62;
    SU.both(x, y - h / 2, w + bw, h, 24); L.forEach((l, i) => G.txt(l, x + w / 2, y + (i - (L.length - 1) / 2) * lh + 1, 13, '#FFF0D0', 'center', G.FONT_S, 900));
    if (T.act) { const bx = x + w - 10; SU.red(bx, y - 14 * fs, bw, 28 * fs); G.txt('前往設定', bx + bw / 2, y + 1, 13, '#FFF6E0', 'center', G.FONT_S, 900); UI.B.toast = { x: bx, y: y - 18 * fs, w: bw, h: 36 * fs }; } ctx.restore(); };
})();
}));

/* ■ 05_dialog
 * 說明    : 小雪／阿松／勘婆／權爺／小太頭像；G.DLG.who＝目前說話者（NPC 切說話格）。
 * 說明    : 視覺小說式對話——頭像（有素材才顯示，沒有就只顯示名牌）、打字機（三段速度）、
 *           選項（可設旗標）、{do} 動作行、記錄（最近 60 句）、快進。
 *           對話結束時才把旗標／記錄寫入存檔 1 次（不在每句寫）。
 * 行格式  : {who,text} ｜ {choice:[{label,set,then:[...]}]} ｜ {do:fn}
 */
G.MOD(60, '05_dialog', (function () {
  'use strict';
  const ctx = G.ctx, SPEED = [0.45, 0.8, 1.6];
  const FACE = { soma: 'face_soma', shiro: 'face_shiro', xue: 'face_xue', matsu: 'face_matsu', okan: 'face_okan', gen: 'face_gen', kota: 'face_kota', smith: 'face_smith' };   /* 半身像還沒載好時先用的小頭像：編號 → 圖 */
  /* r3.157.0：對話半身像（a/bust/bust_*.webp，512×512 去背、朝右）——講話時才載入，載好之前先用舊頭像 */
  /* r3.701.0：道場與劍豪（人物編號＝半身像代號） */
  const BN_DJ = G.DATA['05_dialog'].BN_DJ;
  /* r3.745.0：百鬼夜行・龍篇（人物編號＝半身像代號 hk_*） */
  const BN_HK = { '滑瓢': 'hk_nurarihyon', '白霙': 'hk_shirami', '千代丸': 'hk_chiyomaru', '鈴': 'hk_suzu', '八咫烏': 'hk_yatagarasu', '淵音': 'hk_fuchine', '赫灼': 'hk_kakushaku', '沙霧': 'hk_sagiri', '腐化巨龍': 'hk_iwamori', '磐守': 'hk_iwamori' };
  const BN = G.DATA['05_dialog'].BN;
  /* r3.885.0：禁止使用的半身像（data/table/05_dialog.json 的 BAN，使用者指定）——不管從哪裡指定都不載、不畫；小妖說話只有名字 */
  const BAN = new Set(G.DATA['05_dialog'].BAN);
  const bOf = n => { const b = n[0] === '#' ? n.slice(1) : G.ID ? G.ID.face(G.ID.NM[n]) : null; return BAN.has(b) ? null : b; };   /* '#代號'＝直接指定這張；給名字的（任務頁、選單）先換成編號再查（205 ID.face） */
  const BREQ = {};
  function bustKey(n) { const b = n ? bOf(n) : null; if (!b) return null;   /* r3.266.0：'#角色ID'＝直接指定半身像（同名不同人，例：搬運工阿吉 vs 河童阿吉） */ const k = 'bust_' + b; if (G.IMG[k]) return k;
    if (!BREQ[k]) { BREQ[k] = 1; G.ASSET.img(k, 'a/bust/' + k + '.webp?v=' + G.VER).catch(() => { BREQ[k] = 2; }); }   /* 還沒有圖的角色：記下失敗，之後不再等 */ return null; }
  const D = G.DLG = { list: null, i: 0, shown: 0, done: null, choice: null, log: false, skip: false, B: {},
    active() { return !!this.list; },
    /* 別處又要開一段對話，而現在這段還沒說完：排在後面，說完再開（原本直接蓋掉，前一段的「說完之後」永遠不會發生，任務就卡住）。
     * 這段對話自己的動作（選項、do）開的不算，照舊接著開；換了圖就作廢 */
    later: [], late(list, done) { if (!Array.isArray(list)) return false; const t = L => { const x = (L || []).find(l => l && (l.text || l.choice)); return x && (x.text || (x.choice[0] || {}).label); }, rk = t(list) + '|' + list.length;
      if (!this.list || this._in) { this.rk = rk; return false; } if (this.rk === rk) return true;   /* 正在說的就是這一段：不再排一次 */
      if (this.later.length < 8 && !this.later.some(q => q.list === list || (q.k && q.k === t(list) && q.n === list.length))) this.later.push({ list, done, k: t(list), n: list.length, map: G.SC && G.SC.id }); return true; },
    pump() { if (this.list) return; const id = G.SC && G.SC.id; while (this.later.length) { const q = this.later.shift(); if (q.map === id) return this.start(q.list, q.done); } },
    get who() { const L = this.list && this.list[this.i]; return L && L.who; },
    start(list, done) { for (const e of G.E || []) if (e.st === 'dead' && !e.boss && !(e.t >= 200)) { e.t = 200; e.dHold = 200; }   /* r3.767.0：對話一開始，正在倒下的敵人直接跳到躺在地上那一格（對話中畫面不更新，會停在還站著的那格）；對話完再照常淡出 */
      if (G.ID && G.ID.norm) G.ID.norm(list);   /* r3.306.0：台詞可用人物編號（who:'xue' 或 'ibaraki|茨木'、c:'doman'），這裡換回顯示名＋半身像 */ const need = new Set(); const walk = A => { for (const L of A || []) { if (!L) continue; if (L.pid) need.add('#' + L.pid); if (L.choice) for (const c of L.choice) walk(c.then); } }; walk(list);   /* r3.157.2：連選項分支一起先載半身像 */
      for (const n of need) bustKey(n); for (const n of [...need]) { const b = bOf(n); if (G.IMG['bust_' + b] || BREQ['bust_' + b] === 2) need.delete(n); } this.hold = need.size && !this.plain ? { names: [...need], t: G.t } : null;   /* 半身像沒載好前先等（最多 0.6 秒），不再出現第一句沒頭像 */
      this.list = list.slice(); this.i = 0; this.done = done; this.skip = false; this.log = false; G.IN.stick = null; if (G.STANDALL && G.mode === 'play') G.STANDALL(); this.prep(); },
    prep() {
      while (this.list && this.list[this.i] && this.list[this.i].do) { const f = this.list[this.i].do; this.i++; const in0 = this._in; this._in = 1; try { f(); } finally { this._in = in0; } }
      const L = this.list && this.list[this.i]; if (L && L.sky && G.MAPFX) G.MAPFX.go(L.sky);   /* 這一句寫明是夜裡（n）、天快亮（a）、天亮（d）：時鐘走到那時候（217） */ this.shown = 0; this.choice = L && L.choice ? L.choice : null;
      if (!L) return this.finish();
      if (L.text) { const lg = G.SAVE.data.log; lg.push([L.who || '', L.text, L.pid || '']); if (lg.length > 60) lg.splice(0, lg.length - 60); }
    },
    finish() { const d = this.done; this._endT = G.t; this.list = null; this.choice = null; G.SAVE.markDirty(); G.SAVE.flush(); d && d(); this.pump(); },
    advance() { const L = this.list && this.list[this.i]; if (!L || this.choice) return;
      if (this.shown < L.text.length) { this.shown = L.text.length; return; }
      this.i++; if (this.i >= this.list.length) this.finish(); else this.prep(); },
    step() { if (!this.list) return; const L = this.list[this.i]; if (!L || !L.text) return;
      if (this.shown < L.text.length) this.shown = Math.min(L.text.length, this.shown + SPEED[G.SAVE.data.textSpeed]);
      else if (this.skip && !this.choice && G.t % 6 === 0) this.advance(); },
    tap(p) { if (this.hold) return;
      const B = this.B, hit = G.UI.hit;
      if (this.log) return G.MENU.down(p);   /* 對話記錄：捲動、返回交給水墨頁（04 的移動／放開也會轉過去） */
      if (B.log && hit(p, B.log)) { this.log = true; this.skip = false; logN = 2; return; }
      if (B.skip && hit(p, B.skip)) { this.skip = !this.skip; return; }
      if (this.choice) { const ch = this.choice;
        for (let k = 0; k < ch.length; k++) { const c = ch[k]; if (!hit(p, (this.CR && this.CR.n === ch.length && this.CR.r[k]) || choiceRect(k, ch.length))) continue;
          if (c.set) G.SAVE.data.flags[c.set] = true;
          G.SAVE.data.log.push(['▶', c.label]); this.list.splice(this.i, 1, ...(c.then || [])); if (this.i >= this.list.length) this.finish(); else this.prep(); return; }
        return; }
      this.skip = false; this.advance();
    }
  };
  /* 選項排法：回傳 { s 字級, w 各寬, rows 每行有誰, two 要折兩行的 }
   * 1. 基本寬度 BW（六個字）：同一組裡不超過 1.6 倍的選項全部一樣寬；只有很長的句子用自己的寬度。
   * 2. 一行放得下就一行（字 16 → 15 → 14 依序試），字放在格子中間；分行時字靠左，上下對齊。
   *    三個以內還差一點的，短的可以縮到 100。
   * 3. 放不下：沒有長句的排成等寬格子（各行個數最平均，靠右對齊）；有長句的分行後每行拉到同寬，左右切齊。 */
  const BW = 140; let FK = '', FV = null; function flow(L, inW, fs) { const key = L.join('\n') + '|' + Math.round(inW) + '|' + fs; if (key === FK) return FV; const n = L.length, all = L.map((_, i) => i), sum = q => q.reduce((a, b) => a + b, 0); let best = null;
    const SZ = [[16, 40, 8], [15, 38, 7], [14, 36, 6]].map(([s, pad, gap]) => { ctx.font = `900 ${s * fs}px ${G.FONT_S}`; const base = BW * fs, lim = base * 1.6, two = [], nat = L.map((t, i) => { const q = ctx.measureText(t).width + pad * fs; if (q > inW) two[i] = 1; return Math.min(inW, q); }), sh = nat.filter(q => q <= lim), eq = Math.max(base, ...sh), w = nat.map(q => q <= lim ? eq : q), fit = q => sum(q) + (n - 1) * gap <= inW + .5; return { s, gap, two, nat, sh, eq, w, fit, base }; });
    /* 一行：先求一樣寬（字可以縮一點），再求基本寬度，最後三個以內的短選項可以縮到 100 */
    for (const F of [q => q.w, q => q.nat.map(v => Math.max(q.base, v)), n < 4 ? q => q.nat.map(v => Math.max(100 * fs, v)) : null]) { if (best || !F) continue; const q = SZ.find(q => q.fit(F(q))); if (q) best = { s: q.s, w: F(q), rows: [all], two: q.two, gap: q.gap, nat: q.nat, n: 1 }; }
    if (!best) for (const { s, gap, two, nat, sh, eq, w } of SZ) { let o; if (sh.length === n) { const col = e => Math.max(1, Math.floor((inW + gap) / (e + gap))), e2 = Math.max(100 * fs, ...nat), ce = Math.ceil(n / col(eq)) > 2 && Math.ceil(n / col(e2)) < Math.ceil(n / col(eq)) ? e2 : eq, r = Math.ceil(n / col(ce)), k = Math.ceil(n / r), rows = []; for (let a = 0; a < n; a += k) rows.push(all.slice(a, a + k)); o = { s, w: nat.map(() => ce), rows, two, gap, nat, n: rows.length }; }
      else { const memo = {}, cut = a => { if (a >= n) return { n: 0, e: 0, r: [] }; if (memo[a]) return memo[a]; let b = null, x = -gap; for (let k = a; k < n; k++) { x += w[k] + gap; if (x > inW + .5 && k > a) break; const q = cut(k + 1), m = q.n + 1, e = q.e + (inW - x) ** 2; if (!b || m < b.n || (m === b.n && e < b.e)) b = { n: m, e, r: [all.slice(a, k + 1), ...q.r] }; } return memo[a] = b; }, c = cut(0), v = w.slice(), W = Math.max(...c.r.map(q => sum(q.map(k => w[k])) + (q.length - 1) * gap));
        for (const q of c.r) { const e = (W - sum(q.map(k => w[k])) - (q.length - 1) * gap) / q.length; for (const k of q) v[k] += e; } o = { s, w: v, rows: c.r, two, gap, nat, n: c.n + two.filter(Boolean).length }; }
      if (!best || o.n < best.n) best = o; }
    FK = key; return FV = best; }
  const plate = (n, x, y, w) => { const k = G.FS(); G.SUMI.one('red', x - 12, y + 3 - 17 * k, w + 26, 32 * k, 14); G.txt(n, x + w / 2 + 1, y + 3, 17, '#FFF0D0', 'center', G.FONT_S, 900); };   /* 名牌：朱紅一筆 */
  const pill = D.pill = (b, t, on) => G.SUMI.btn(b.x, b.y - 1, b.w, b.h - 1, t, on, 0, 13);   /* 記錄／快進／跳過（106 共用） */
  /* 墨框高度：兩行字（一行字＋一排選項也是這個高度，不會跳）；這段對話裡有三行的台詞才用三行的高度，整段固定 */
  let boxL = null, boxK = '', boxN = 2; const box = () => { const fs = G.FS(), w = Math.min(G.LW - 32 - G.SAFE.l - G.SAFE.r, 800), key = w + '|' + fs; if (D.list !== boxL || key !== boxK || (D.list && D.list.length !== boxL._n)) { boxL = D.list; boxK = key; boxN = 2; if (boxL) { boxL._n = boxL.length; ctx.font = `700 ${17 * fs}px ${G.FONT_S}`; for (const q of boxL) if (q && q.text && q.text.length > 24 && G.wrap(q.text, w - 48).length > 2) { boxN = 3; break; } } }
    const h = Math.round(36 + 4 * fs + 26 * fs * boxN); return { x: (G.LW - w) / 2, y: G.LH - h - 4 - G.SAFE.b, w, h }; };
  const choiceRect = (k, n) => { const w = Math.min(560, G.LW - 80), h = 44, top = G.LH * 0.5 - (n * 54) / 2; return { x: (G.LW - w) / 2, y: top + k * 54, w, h }; };
  /* r3.90.0：選項文字太長時先縮字（15→12），還放不下就分兩行（不再超出選項框） */
  function choiceLabel(t, b) { const fs = G.FS(), maxW = b.w, cx = b.x, cy = b.y + b.h / 2 + 1, ink = '#FFF0D0';
    for (let s = 15; s >= 12; s--) { ctx.font = `900 ${s * fs}px ${G.FONT_S}`; if (ctx.measureText(t).width <= maxW) return G.txt(t, cx, cy, s, ink, 'left', G.FONT_S, 900); }
    ctx.font = `900 ${12 * fs}px ${G.FONT_S}`; const L = G.wrap(t, maxW), s2 = L.length > 2 ? 11 : 12, lh = Math.min(17, (b.h - 6) / Math.min(2, L.length));
    if (L.length > 2) { ctx.font = `900 ${11 * fs}px ${G.FONT_S}`; const L2 = G.wrap(t, maxW); L.length = 0; L.push(...L2.slice(0, 2)); if (L2.length > 2) L[1] = L[1].slice(0, -1) + '…'; }
    L.slice(0, 2).forEach((l, i) => G.txt(l, cx, cy + (i - (Math.min(2, L.length) - 1) / 2) * lh, s2, ink, 'left', G.FONT_S, 900)); }
  D.bustKey = bustKey;   /* r3.789.0：任務頁「可接」委託人頭像共用 */
  D.draw = function () { const hd = this.hold; if (hd) { if (G.t - hd.t > 36 || hd.names.every(n => G.IMG['bust_' + bOf(n)] || BREQ['bust_' + bOf(n)] === 2)) this.hold = null; else return; }
    const L = this.list && this.list[this.i]; if (!L) return;
    if (this.log) return drawLog();
    /* 選項不另開畫面：對話框維持原樣（半身像、名牌、上一句都留著），選項排在下方、靠右。
     * 寬度與換行見 flow；行數多的框往上長高。 */
    if (this.choice) { const ch = this.choice, n = ch.length, fs = G.FS(), b0 = box(); let pv = null; for (let q = this.i - 1; q >= 0; q--) { const qq = this.list[q]; if (qq && qq.text) { pv = qq; break; } }
      const x = b0.x, w = b0.w, tx = x + 22, inW = w - 44, narr = !pv || !pv.who || pv.text[0] === '（'; ctx.font = `${narr ? 500 : 700} ${17 * fs}px ${G.FONT_S}`; const lines = (pv ? G.wrap(pv.text, x + w - tx - 26) : ['你要怎麼做？']).slice(0, 3);
      const F = flow(ch.map(c => c.label), inW, fs), nr = F.rows.length, mxH = G.LH - G.SAFE.t - 10 - 46 - lines.length * 26 * fs, GY = nr > 3 ? 4 : 7, RH = Math.max(20, Math.min(Math.round(32 * fs), Math.floor((mxH - (nr - 1) * GY) / nr))), optH = F.rows.length * RH + (F.rows.length - 1) * GY;
      const h = Math.max(b0.h, Math.round(22 + lines.length * 26 * fs + 4 + optH + 8)), y = b0.y + b0.h - h, pl = pv || { who: null, text: '' };
      busts(this, pl, x, y, w);
      G.SUMI.shore(y + 12);
      const side = stage(this, pl), P = bustP(); if (pl.who) { ctx.font = `900 ${17 * G.FS()}px ${G.FONT_S}`; const nw = ctx.measureText(pl.who).width + 22, nx = side === 'R' ? x + w - P * 1.05 : side === 'L' ? x + P * 0.5 : (cast.L || cast.R) ? x + (w - nw) / 2 : tx - 4;   /* r3.767.0：說話的人沒有半身像、旁邊又有別人的半身像（變暗）時，名字牌放中間，不像是旁邊那張在講話 */ plate(pl.who, nx, y, nw); }
      lines.forEach((ln, q) => G.txt(ln, tx, y + 22 + (q + .6) * 26 * fs, 17, narr ? '#CDBFA2' : '#FFF0D0', 'left', G.FONT_S, narr ? 500 : 700));
      const oy = y + h - 8 - optH, R = []; F.rows.forEach((row, ri) => { let bx = tx + inW - row.reduce((a, k) => a + F.w[k], 0) - (row.length - 1) * F.gap; const by = oy + ri * (RH + GY);
        for (const k of row) { const cw = F.w[k], pulse = .5 + .5 * Math.sin(G.t * .12 + k * .9); R[k] = { x: bx - 3, y: by - 3, w: cw + 6, h: RH + 6 };
          ctx.save(); ctx.globalAlpha *= .17; G.SUMI.one('cream', bx, by, cw, RH, 12); ctx.restore(); const ix = F.rows.length < 2 && !F.two[k] ? Math.max(0, (cw - F.nat[k]) / 2) : 0; G.INKP.dia(bx + ix + 16 * fs, by + RH / 2, 4.2 * fs, `rgba(226,86,60,${(.65 + .35 * pulse).toFixed(2)})`);
          if (F.two[k]) choiceLabel(ch[k].label, { x: bx + 28 * fs, y: by, w: cw - 38 * fs, h: RH }); else G.txt(ch[k].label, bx + ix + 28 * fs, by + RH / 2 + 1, F.s, '#FFF0D0', 'left', G.FONT_S, 900); bx += cw + F.gap; } });
      this.CR = { n, r: R }; const B = this.B; B.log = { x: x + w - 64, y: y - 10, w: 56, h: 24 }; B.skip = null; pill(B.log, '記錄');
      return; }
    const { x, y, w, h } = box();
    busts(this, L, x, y, w);   // r3.145.0：半身頭像（框外上方）
    G.SUMI.shore(y + 12);
    let tx = x + 22; const side = stage(this, L), P = bustP();
    if (L.who) { ctx.font = `900 ${17 * G.FS()}px ${G.FONT_S}`; const nw = ctx.measureText(L.who).width + 22, nx = side === 'R' ? Math.min(x + w - P * 1.05, x + w - 216 - nw) : side === 'L' ? x + P * 0.5 : (cast.L || cast.R) ? x + (w - nw) / 2 : tx - 4;   /* r3.767.0：說話的人沒有半身像、旁邊又有別人的半身像（變暗）時，名字牌放中間，不像是旁邊那張在講話 */   /* 右側名字牌避開「跳過／記錄／快進」 */   // r3.145.0：名字牌在講話的人那一側
      plate(L.who, nx, y, nw); }
    const narr = !L.who || L.text[0] === '（';
    const fs = G.FS(); ctx.font = `${narr ? 500 : 700} ${17 * fs}px ${G.FONT_S}`; const lines = G.wrap(L.text.slice(0, Math.floor(this.shown)), x + w - tx - 26);
    lines.slice(0, 3).forEach((ln, i) => G.txt(ln, tx, y + 22 + (i + .6) * 26 * fs, 17, narr ? '#CDBFA2' : '#FFF0D0', 'left', G.FONT_S, narr ? 500 : 700));
    if (this.shown >= L.text.length && (G.t >> 4) % 2) G.txt('▼', x + w - 20, y + h - 16, 11, G.C.gold, 'center');
    const B = this.B; B.log = { x: x + w - 128, y: y - 10, w: 56, h: 24 }; B.skip = { x: x + w - 64, y: y - 10, w: 56, h: 24 };
    pill(B.log, '記錄'); pill(B.skip, this.skip ? '快進中' : '快進', this.skip); if (this.skipBtn) this.skipBtn(B);   /* r3.896.0：「跳過」（106）跟記錄、快進在同一處畫——對話框沒出來就三顆都不出來 */
  };
  /* ---------- r3.145.0：半身頭像——位置在一段對話內固定（蒼真右、其他人左；第三人接替最久沒講話的一側），講話的人亮、其他人暗 ---------- */
  const faceOf = n => { if (!n) return null; const bk = bustKey(n); if (bk) return bk; const k = n[0] === '#' ? n.slice(1) : n; if (FACE[k]) return FACE[k]; const PD = G.PARTY && G.PARTY.DEF; if (PD) for (const id in PD) if (PD[id].face && G.ID && G.ID.face(G.ID.NM[PD[id].name]) === k) return PD[id].face; return null; };
  const BUST = {}; let castL = null, cast = { L: null, R: null };
  Object.assign(BN, BN_DJ, BN_HK); D.BN = BN; D.castNow = () => cast;   /* r3.306.0：給 202_ids（人物總表、顯示編號）用 */
  function bustImg(k, dim) { const im = G.IMG[k]; if (!im) return null; const c0 = BUST[k]; if (c0 && c0.src === im) return dim ? c0.d : c0.c;   /* 有底色的頭像去背一次後快取 */
    let c = im; try { const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, cv.width, cv.height), a = d.data;
      if (a[3] > 200) { const r0 = a[0], g0 = a[1], b0 = a[2]; for (let i = 0; i < a.length; i += 4) { const dd = Math.abs(a[i] - r0) + Math.abs(a[i + 1] - g0) + Math.abs(a[i + 2] - b0); if (dd < 30) a[i + 3] = 0; else if (dd < 60) a[i + 3] = Math.round((dd - 30) / 30 * 255); } x.putImageData(d, 0, 0); c = cv; } } catch (e) {}
    let dc = c; try { const cv = document.createElement('canvas'); cv.width = c.width; cv.height = c.height; const x = cv.getContext('2d'); x.drawImage(c, 0, 0); const d = x.getImageData(0, 0, cv.width, cv.height), a = d.data;   /* 變暗版（不用 ctx.filter，iOS Safari 也能用） */
      for (let i = 0; i < a.length; i += 4) { const l = (a[i] + a[i + 1] + a[i + 2]) / 3; a[i] = (a[i] * 0.6 + l * 0.4) * 0.45; a[i + 1] = (a[i + 1] * 0.6 + l * 0.4) * 0.45; a[i + 2] = (a[i + 2] * 0.6 + l * 0.4) * 0.45; } x.putImageData(d, 0, 0); dc = cv; } catch (e) {}
    BUST[k] = { src: im, c, d: dc }; return dim ? dc : c; }
  const bustP = () => Math.round(Math.min(G.LH * 0.6, 300));
  const idOf = L => L.c || L.who || (L.pid ? '#' + L.pid : null);   /* 同一人＝同編號（換表情／造型的 pid 不同，還是同一個人） */
  function stage(D, L) { if (D.list !== castL) { castL = D.list; cast = { L: null, R: null }; } const n = idOf(L), f = faceOf(L.pid ? '#' + L.pid : null); if (!n || !f) return null;
    for (const s of ['L', 'R']) if (cast[s] && cast[s].n === n) { cast[s].t = G.t; cast[s].f = f; return s; }   /* 半身像載好後換掉暫用的舊頭像 */
    const pf = n === 'soma' ? 'R' : 'L', ot = pf === 'L' ? 'R' : 'L', s = !cast[pf] ? pf : !cast[ot] ? ot : (cast.L.t <= cast.R.t ? 'L' : 'R');
    cast[s] = { n, f, t: G.t }; return s; }
  function busts(D, L, x, y, w) { if (D.plain) return;   /* 插畫上的對話：不出半身像 */
    const P = bustP(), narr = !L.who || L.text[0] === '（'; const BH = G.BUSTHIDE; if (BH && BH.list === D.list && D.i - BH.i <= 2 && D.i >= BH.i && !L.who) return;   /* r3.800.0：劇情演出（G.SZFX.cue）後的旁白不畫半身像 */
    for (const s of ['L', 'R']) { const c = cast[s]; if (!c) continue; const on = !narr && c.n === idOf(L), im = bustImg(c.f, !on); if (!im) continue; const k = on ? 1 : 0.94, sz = P * k, bx = s === 'L' ? x + 8 : x + w - sz - 8, by = y + 12 - sz;
      const key = String(c.f || '').replace(/^bust_/, ''), z = BZ[key], fl = (s === 'R') !== BFL.has(key), ov = z ? sz * (z[0] - 1) / 2 : 0;   /* r3.696.0：朝左的圖反向 */
      ctx.save(); ctx.beginPath(); ctx.rect(bx - 4 - ov, z ? 0 : by - 4, sz + 8 + ov * 2, y + 12 - (z ? 0 : by - 4)); ctx.clip();
      if (on && L.ghost) { L._t0 = L._t0 || G.t; ctx.globalAlpha = Math.min(0.7, (G.t - L._t0) / 70) * (0.82 + 0.18 * Math.sin(G.t * 0.07)); }   /* r3.709.0：ghost＝像記憶一樣慢慢浮現、半透明（無名線刻名） */
      if (fl) { ctx.translate(bx * 2 + sz, 0); ctx.scale(-1, 1); }
      if (z) { const zz = z[0], t = z[1] / 512, w2 = sz * zz; ctx.drawImage(im, bx - (w2 - sz) / 2, by + t * sz * (1 - zz) + (z[2] || 0) * sz, w2, w2); } else ctx.drawImage(im, bx, by, sz, sz); ctx.restore(); } }
  /* r3.696.0：外傳半身像檢查（規格：3/4 側面朝右、頭頂留 8%）——以下這些畫成朝左，左側直接畫會背對對方，改成反向（劇情與天下爭霸共用 G.BUSTL，新圖只在這裡標）；頭部明顯偏小的 7 張以頭頂為基準放大；牛頭人整張浮空下移 */
  const BFL = G.BUSTL = new Set(G.DATA['05_dialog'].BUSTL);
  /* [放大倍率, 頭頂在 512 圖的第幾點（放大時不動的那一點）, 往下移幾成（負＝往上）]。看的是眼睛的高度（一般人約在 35%），不是圖的最上面：
     戴高帽、羽飾的臉會被擠到下面，往上移、帽子超出框也照畫；頭頂貼著上緣的往下移 */
  const BZ = { gd_soldier: [1.25, 10], gd_soldier_cpt: [1.2, 10], ts_sukekuni: [1.3, 33], ol_minotaur: [1, 41, 0.084], ol_athena: [1.25, 41, -0.23], ol_athena_battle: [1.2, 41, -0.18], hk_iwamori: [1.18, 42, -0.165], gd_verdandi: [1.25, 4, -0.12], kagetsuna: [1.13, 42, -0.115], onmyo_head: [1.2, 42, -0.14], ts_kagetaka: [1.3, 31, -0.06], gd_skuld: [1.3, 8, -0.05], gd_freyja: [1, 0, 0.065], vp_dracula: [1.1, 11, 0.085], hitachibo_kaison: [1, 0, 0.065], gd_bard: [1, 0, 0.055], tetsuzo: [1.35, 37, 0.02], ep_tavern: [1, 0, 0.045], gd_lilian: [1, 0, 0.055], gd_hilde: [1.15, 32, 0.01], gd_magistrate: [1, 0, 0.05], sz_cook: [1, 0, 0.05], gd_odin: [1, 0, 0.05] };
  /* 對話記錄：水墨整頁，最新的在最下面，往上捲看舊的；「返回」、Esc、空白鍵關掉 */
  let logN = 0; const LOG = { icon: 'memory', title: '對話記錄', get host() { const L = D.list && D.list[D.i], w = (L && L.pid) || (G.SAVE.data.log.filter(q => q[0] && q[0] !== '▶').pop() || [])[2], k = w && bustKey('#' + w); return k ? k.replace(/^bust_/, '') : null; }, back() { D.log = false; return true; },
    draw(a) { const IP = G.INKP, C = IP.C, z = a.z, M = G.MENU, nw = 78 * z * Math.min(1.2, Math.max(1, G.FS0())), x = a.x + 8 * z, w = a.w - 12 * z, top = Math.max(a.y + 14 * z, a.brush(a.x + 14 * z) - 2); if (logN > 0) { M.scroll.inklog = 1e9; logN--; }
      IP.scroll('inklog', x, top, w, a.bot - top - 6 * z, y => { for (const [who, t] of G.SAVE.data.log) { const me = who === '▶', y0 = y + 5 * z, nar = !who; if (me) IP.dia(x + nw - 12 * z, y0 + 11 * z * Math.max(1, G.FS0()), 3.6 * z); else if (who) IP.fit(who, x, y0 + 11 * z * Math.max(1, G.FS0()), nw - 8 * z, 14, C.red, 'left', 900, 9); y = IP.para(t, x + nw, y0, w - nw, 14, me ? C.red : nar ? C.sub : C.ink, 21, me ? 900 : 700) + 5 * z; IP.line(x, y, w); } return y + 2; }); } };
  function drawLog() { G.INKP.frame(LOG); if (logN > 0) G.INKP.frame(LOG); }   /* 剛打開：先量高度再捲到最下面 */
}));

/* ■ 19_ui8
 * 說明    : P8 介面圖示接入：技能／招式圖示（選單按鍵頁＋戰鬥按鍵）、選單分頁圖示、裝備部位圖示、
 *           NPC 新頭像（權爺、阿松、小雪、鐵心）。
 * 說明    : 圖集 a/p/ui_icons.webp（96px 格，369 個）＋ ui_faces.webp（128px，40 個頭像），索引 a/p/ui.json。
 *           開機後背景載入（不擋開場）；未載完前所有呼叫回傳 false → 沿用原本文字／淡框。
 *           G.drawIcon(key, x, y, size, alpha) → 是否畫出。key：圖示名，或 'mv:<招式id>'（依目前武器）。
 */
G.MOD(160, '19_ui8', (function () {
  'use strict';
  const ctx = G.ctx;
  const U = G.UI8 = { J: null, img: {}, ready: false,
    load() { return fetch('a/p/ui.json?v=' + G.VER).then(r => r.json()).then(j => { U.J = j;
      return Promise.all(['icons', 'faces'].map(k => new Promise(ok => { const im = new Image(); im.onload = () => { U.img[k] = im; ok(); }; im.onerror = ok; im.src = 'a/p/' + j[k].img + '?v=' + G.VER; }))); })
      .then(() => { U.ready = true; U.faces(); }).catch(e => console.warn('ui8', e)); },
    /* NPC 頭像：新圖取代舊圖（同一張 G.IMG 鍵，對話框自動套用） */
    faces() { const F = U.J.faces, im = U.img.faces; if (!im) return;
      const MAP = { face_gen: 'gen', face_matsu: 'matsu', face_xue: 'xue', face_smith: 'smith' };
      for (const k in MAP) { const p = F.i[MAP[k] + '_portrait_neutral']; if (!p) continue; const c = document.createElement('canvas'); c.width = c.height = F.s;
        c.getContext('2d').drawImage(im, p[0], p[1], F.s, F.s, 0, 0, F.s, F.s); G.IMG[k] = c; } }
  };
  /* 選單分頁／子分頁圖示 */
  const ALIAS = G.DATA['19_ui8'].ALIAS;
  const WPN_ICON = { katana: 'item_weapon_katana_ferry', nodachi: 'item_weapon_nodachi_longevening', kanabo: 'item_weapon_kanabo_bellback', ono: 'item_weapon_ono_buildbeam', naginata: 'item_weapon_naginata_turnreed',
    yari: 'item_weapon_yari_crosspile', kusarigama: 'item_weapon_kusarigama_twocrossings', staff: 'item_weapon_staff_walkinglamp', yumi: 'item_weapon_yumi_reedstring', teppo: 'item_weapon_teppo_clearfire' };
  U.resolve = function (key) { if (!key) return null;
    if (key.startsWith('mv:')) return 'skill_soma_' + G.WPN.curId() + '_' + key.slice(3);
    if (key.startsWith('wpn:')) return WPN_ICON[key.slice(4)];
    if (key === '武器' || key === '技能') return WPN_ICON[G.WPN.curId()];   /* r3.667.0：左欄「技能」沿用武器圖示 */
    if (key.startsWith('技能/')) key = '武器/' + key.slice(3);
    return ALIAS[key] || key; };
  G.drawIcon = function (key, x, y, s, alpha) {
    if (!U.ready) return false; const k = U.resolve(key), I = U.J.icons, p = I.i[k]; if (!p || !U.img.icons) return false;
    /* r3.349.0：每個圖示依畫面尺寸先縮成小圖快取，之後直接貼（原本每次從 2016×1728 整張圖集高品質縮小，戰鬥中介面最重的一項） */
    const t = ctx.getTransform(), px = Math.max(8, Math.min(256, Math.round(s * Math.max(Math.abs(t.a), Math.abs(t.d)) / 4) * 4)), ck = k + '@' + px; let cv = ICC.get(ck);
    if (!cv) { if (ICC.size > 300) ICC.clear(); cv = document.createElement('canvas'); cv.width = cv.height = px; const g = cv.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(U.img.icons, p[0], p[1], I.s, I.s, 0, 0, px, px); ICC.set(ck, cv); }
    if (alpha !== undefined) { const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * alpha; ctx.drawImage(cv, x, y, s, s); ctx.globalAlpha = a0; } else ctx.drawImage(cv, x, y, s, s); return true; };
  const ICC = new Map();
  setTimeout(() => U.load(), 50);
}));

/* ■ 106_play
 * 說明    : 試玩回饋第一批：
 *           1. 劇情跳過：對話框右上「跳過」（按兩下才生效）。對話瞬間跑完（每句照樣寫進「記錄」、旗標與後續流程照常觸發），
 *              遇到選項會停下讓玩家選；過場走位 ×6 速。劇情結束後提示可在「記錄」回看。
 *           2. 第一次能操作時提示操作方式（只出現一次）。
 *           3. 敵人互斥：重疊的敵人互相推開（間隔照身高、體型、遠近），頭目不會被推。人跟人的站位在 59（69_stand）。
 *           4. 傷害數字：同一隻敵人 0.33 秒內的連擊合併成一個數字（標 ×N），出現位置左右錯開。
 *           5. 受傷時畫面邊緣閃紅；生命低於 30% 邊緣持續脈動。
 *           6. 附近有敵人時村民變半透明（純顯示，不改位置）。
 *           ・效能：互斥每幀 O(n²)（n＝場上活著的敵人）；村民判斷每 10 幀一次。
 * 存檔    : flags.ctlHint（操作提示已出現）。
 * 依賴    : 05_dialog（G.DLG）、06_story_ch1（G.STORY.cut）、03_actors（damageOni／hurtHero／drawNpc／drawWorld／NUMS）、02_scene（walkable）。
 */
G.MOD(1050, '106_play', (function () {
  'use strict';
  const D = G.DLG, ctx = G.ctx, F = G.FN.flags;
  const SK = { on: false, arm: 0, idle: 0, hurt: 0 };
  /* ---------- 1. 劇情跳過 ---------- */
  D.skipBtn = function (B) { const k = B.log, b = B.skipAll = { x: k.x - 72, y: k.y, w: 64, h: k.h }, armed = SK.arm && G.t - SK.arm < 150;
    D.pill(b, SK.on ? '跳過中' : armed ? '再按跳過' : '跳過', SK.on || armed); };
  const tp0 = D.tap; D.tap = function (p) { const b = this.B.skipAll;
    if (b && !this.log && !this.choice && !this.hold && !(G.STAGE && G.STAGE.waiting && G.STAGE.waiting()) && G.UI.hit(p, b)) { if (SK.on) return; if (SK.arm && G.t - SK.arm < 150) { SK.on = true; SK.idle = 0; SK.arm = 0; } else SK.arm = G.t; return; }
    return tp0.apply(this, arguments); };
  const ds0 = D.step; D.step = function () { if (SK.on) { let k = 0; while (this.list && !this.choice && k++ < 400) { const L = this.list[this.i]; if (!L || !L.text) break; this.shown = L.text.length; this.advance(); } }
    return ds0.apply(this, arguments); };
  /* ---------- 2～6. 主迴圈外掛 ---------- */
  let st0 = null; const bt0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => bt0().then(r => { st0 = G.step; G.step = step; return r; });   /* G.step 由 09_main 定義，開機後才包 */
  function step() { st0();
    if (G.mode !== 'play') return; G.STAND.tick();
    if (SK.on) { const S = G.STORY;
      if (!D.active() && S && S.cut) { for (let i = 0; i < 5 && S.cut && !D.active(); i++) st0(); SK.idle = 0; }
      else if (!D.active() && !G.SC.trans) { if (++SK.idle > 90) { SK.on = false; G.UI.toast('已跳過劇情'); } } else SK.idle = 0; }
    if (D.active() || G.MENU.open || G.SC.trans || (G.STORY && G.STORY.cut)) return;
    separate(); G.STAND.step(); if (SK.hurt > 0) SK.hurt--;
    if (G.t % 10 === 0) fadeNpc(); }
  /* r3.883.0：怪物互相推開只剩這一處（原本 139 也有一份，兩邊力道都小，看起來還是疊著）。間隔照身高、體型、遠近算；頭目、場上的物件不動，由小怪讓開。
   * 主角放招中、剛被吸住或打飛（一格移動超過 3px）力道放小，吸怪招式結束後才散開 */
  function separate() { const E = G.E, A = [], SC = G.SC, H = G.H; for (const e of E) if (e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && !e.hidden) A.push(e); const n = A.length; if (n < 2 || n > 60) { for (const e of A) e._px = e.x; return; }
    const ak = H.act && H.act.kind, casting = ak && !['atk', 'dash', 'dodge', 'guard', 'hurt'].includes(ak), fix = e => !!(e.boss || e.bb || e.wo || e.hwObj);
    for (const e of A) { if (casting) e.sepOff = Math.max(e.sepOff || 0, 30); else if (e._px !== undefined && Math.abs(e.x - e._px) > 3) e.sepOff = 40; else if (e.sepOff > 0) e.sepOff--; }
    for (let i = 0; i < n; i++) { const a = A[i], fa = fix(a); for (let j = i + 1; j < n; j++) { const b = A[j], fb = fix(b); if (fa && fb) continue; const k = G.HERO_H * SC.depth((a.y + b.y) / 2), dx = b.x - a.x, dy = (b.y - a.y) * 1.8, d = Math.hypot(dx, dy), r = k * 0.42 * (Math.min(2.6, a.ratio || 1) + Math.min(2.6, b.ratio || 1)); if (d >= r) continue;
        const vy = Math.abs(dy) < 6 ? ((i + j) % 2 ? 1 : -1) * (Math.abs(dx) * 0.9 + 6) : dy, vx = d > 0.01 ? dx : (i % 2 ? 1 : -1), vl = Math.hypot(vx, vy), ux = vx / vl, uy = vy / vl / 1.8,   /* 同一橫列時往上下錯開，避免排成一列 */
          push = Math.min(2.4, (r - d) * 0.35) * (a.sepOff > 0 || b.sepOff > 0 ? 0.35 : 1), pa = fa ? 0 : fb ? push * 1.6 : push, pb = fb ? 0 : fa ? push * 1.6 : push;
        if (pa) { const x = a.x - ux * pa, y = a.y - uy * pa; if (SC.walkable(x, y)) { a.x = x; a.y = y; } else if (SC.walkable(x, a.y)) a.x = x; }
        if (pb) { const x = b.x + ux * pb, y = b.y + uy * pb; if (SC.walkable(x, y)) { b.x = x; b.y = y; } else if (SC.walkable(x, b.y)) b.x = x; } } }
    for (const e of A) e._px = e.x; }
  function fadeNpc() { const A = G.E.filter(e => e.st !== 'dead' && e.delay <= 0);
    for (const nn of G.NPC) { if (nn.noMerge || nn.npc === 'xue' || nn.ally || nn.kamaF || nn.qnew || nn.qp) { nn._fa = 1; continue; }   /* r3.263.0：任務 NPC 不淡化 */   /* r3.143.0：援軍／支援角色／鎌鼬三兄弟不淡化（原本靠近敵人就變 40%） */ const near = A.some(e => Math.abs(e.x - nn.x) < 180 && Math.abs(e.y - nn.y) < 90); nn._fa = near ? 0.4 : 1; } }
  const dn0 = G.drawNpc; G.drawNpc = function (n) { if (!n || !(n._fa < 1)) return dn0.apply(this, arguments); ctx.save(); ctx.globalAlpha *= n._fa; try { return dn0.apply(this, arguments); } finally { ctx.restore(); } };
  /* 傷害數字合併 */
  const do0 = G.damageOni; G.damageOni = function (e) { const n0 = G.NUMS.length, r = do0.apply(this, arguments); if (G.NUMS.length !== n0 + 1) return r;
    const n = G.NUMS[n0]; if (typeof n.v !== 'number' || n.hurt || n.gold) return r;
    const p = !(G.DNUM && G.DNUM.on) && G.NUMS.find(m => m !== n && m.e === e && m.t < 20 && m.sum != null);   /* r3.317.0：改由 208 處理（一般縮小、招式合計），不再合併成「×N」 */
    if (p) { p.sum += n.v; p.k++; p.v = G.fmtN(p.sum) + ' ×' + p.k; p.t = Math.min(p.t, 6); p.pop = G.t; if (n.crit) p.crit = true; G.NUMS.pop(); }
    else { n.e = e; n.sum = n.v; n.k = 1; n.x += (Math.random() - 0.5) * 28; for (let k = 0; k < 4 && G.NUMS.some(m => m !== n && m.t < 12 && Math.abs(m.x - n.x) < 34 && Math.abs(m.y - n.y) < 13); k++) n.y -= 14; } return r; };   /* 與附近新數字重疊就往上錯開 */
  /* 受傷邊緣紅 */
  const hh0 = G.hurtHero; G.hurtHero = function () { const r = hh0.apply(this, arguments); if (r) SK.hurt = 24; return r; };
  const dw0 = G.drawWorld; G.drawWorld = function () { dw0.apply(this, arguments); const H = G.H; if (!H || G.mode !== 'play') return;
    const lv = !!(G.TK && G.TK.LIVE && G.TK.LIVE.on), PH = lv && G.TK.KZ && G.TK.KZ.pos ? G.TK.KZ.pos : H, low = PH.hp > 0 && PH.hp < PH.hpMax * 0.3, a = lv ? (low ? 0.16 : 0) : Math.max(SK.hurt / 24 * 0.55, low ? 0.3 + 0.18 * Math.sin(G.t * 0.12) : 0);   /* 天下爭霸：只留邊框淡紅，不閃滿整個畫面 */ if (a <= 0.01) return;
    const g = ctx.createRadialGradient(G.LW / 2, G.LH / 2, G.LH * 0.42, G.LW / 2, G.LH / 2, G.LW * 0.62); g.addColorStop(0, 'rgba(170,20,20,0)'); g.addColorStop(1, 'rgba(170,20,20,' + a.toFixed(3) + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, G.LW, G.LH); };
}));

/* ■ 107_ux2
 * 說明    : 試玩回饋第二批：
 *           1. 出怪分散：地圖自動出怪（含探索區波次）改成「分段」放置——地圖橫向切成 n 段，每段 1 隻，
 *              互相至少 140px（找不到就放寬到 100、60），有遮罩的地圖只選寬敞點（不會再被拉到同一塊空地）。
 *              出場時間依序錯開。事件、任務波次的出怪沿用原本的環狀位置。
 *           2. 任務頁分頁：本章（預設）／主線／支線・委託／已完成，各標數量；已完成獨立一頁。
 *           ・效能：出怪只在一批生成時計算；分頁數量只在任務頁開著時算。
 * 存檔    : rpg.qtab（任務頁目前分頁）。
 * 依賴    : 02_scene（autoSpawn、walkable）、25_walk（room／遮罩）、03_actors（spawnOni）、53_quest（任務頁、Q.L、isDone）、52_hub（HUB.cur）。
 */
G.MOD(1060, '107_ux2', (function () {
  'use strict';
(function () {
  const SC = G.SC, M = G.MENU, Q = G.QST;
  /* ---------- 1. 出怪分散（開機後包在最外層，所有 autoSpawn／spawnOni 包裝都已就緒） ---------- */
  const SP = { on: false, seg: null, k: 0, pts: [] };
  function pick(x0, y0) { const d = SC.def, H = G.H, wl = G.AMB && G.AMB.wild(), segs = SP.seg, n = segs.length, k = segs[SP.k++ % n], X0 = wl ? wl[0] : 120, sw = (wl ? wl[1] - wl[0] : d.w - 240) / n,   /* wl：有居民住的章節地圖，妖怪只在遠的那一頭 */ live = G.E.filter(e => e.st !== 'dead').map(e => [e.x, e.y]).concat(SP.pts);
    for (const gap of [140, 100, 60]) for (let t = 0; t < 40; t++) {
      const x = X0 + sw * (k + Math.random()), y = SC.y0 + Math.random() * (SC.y1 - SC.y0);
      if (!SC.walkable(x, y) || Math.hypot(x - H.x, y - H.y) < 260) continue; if (d.mask && SC.room && SC.room(x, y) < 3) continue;
      if (G.fieldNpcs && G.fieldNpcs().some(q => !q.roam && Math.hypot(q.x - x, (q.y - y) * 1.3) < 450)) continue;   /* r3.564：離野外 NPC 至少 450 */
      if (live.some(p => Math.hypot(p[0] - x, (p[1] - y) * 1.4) < gap)) continue; return [x, y]; }
    if (wl) for (let t = 0; t < 60; t++) { const x = wl[0] + Math.random() * (wl[1] - wl[0]), y = SC.y0 + Math.random() * (SC.y1 - SC.y0); if (SC.walkable(x, y)) return [x, y]; }
    const q = G.fieldNpcs && G.fieldNpcs().find(n => Math.hypot(n.x - x0, (n.y - y0) * 1.3) < 450);   /* r3.564：找不到好位置時，原位置太靠近野外 NPC 就推到 460 外 */
    if (q) { const dx = x0 - q.x, dy = (y0 - q.y) * 1.3, dd = Math.hypot(dx, dy) || 1; for (const R of [460, 560, 700]) for (const sg of [1, -1]) { const nx = q.x + sg * dx / dd * R, ny = q.y + sg * dy / dd * R / 1.3; if (SC.walkable(nx, ny)) return [nx, ny]; } }
    return [x0, y0]; }
  function install() {
    const as0 = SC.autoSpawn; SC.autoSpawn = function () { const d = this.def; if (!d || d.safe || !d.spawn) return as0.apply(this, arguments);
      const n = Math.max(2, d.spawn[1] || 6), seg = []; for (let i = 0; i < n; i++) seg.push(i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [seg[i], seg[j]] = [seg[j], seg[i]]; }
      SP.on = true; SP.seg = seg; SP.k = 0; SP.pts = []; try { return as0.apply(this, arguments); } finally { SP.on = false; SP.pts = []; } };
    const so0 = G.spawnOni; G.spawnOni = function (x, y, delay) { if (SP.on && SC.def) { const p = pick(x, y); x = p[0]; y = p[1]; SP.pts.push(p); arguments[0] = x; arguments[1] = y; arguments[2] = 20 + (SP.k - 1) * 28; }
      return so0.apply(this, arguments); }; }
  const bt0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => bt0().then(r => { try { install(); } catch (e) { console.warn('spread', e); } return r; });
  /* ---------- 2. 任務頁分頁 ---------- */
  if (!M || !Q) return;
  /* r3.667.0：任務頁重排——頂列＝類型（全部／主線／支線／委託／可接／已完成＋神諭之地記）；頁內左上＝章節選單（預設本章、可選各章與全部章節，有未完成的標數量）、右上＝指引設定；
   *   左＝清單（追蹤中置頂 → 主線 → 支線 → 委託；類型色標、名稱最大、目標＋進度條、地點靠右）；本章檢視最下方「前面章節還有 N 件未完成」可展開；
   *   右＝詳情（類型與章節、說明、步驟清單、地點、獎勵、追蹤鍵）。
   * 存檔：rpg.qtab（類型）、rpg.qch（章節：null＝本章、'all'＝全部、數字）、rpg.qsel（選中任務）、rpg.qold（前章展開）。 */
  const started = q => !!((G.SAVE.data.qs || {})[q.id]), done = q => Q.isDone(q.id), cur = () => (G.HUB && G.HUB.cur ? G.HUB.cur() : 1);
  const kind = q => q.main ? 'main' : q.boss ? 'boss' : 'side', KN = { main: '主線', side: '支線', boss: '委託' };
  const TABS0 = [['all', '進行中', q => !done(q)], ['open', '可接', q => false], ['done', '已完成', q => done(q)]];   /* r3.748.0：主線／支線／委託不再分頁籤，清單裡用色標區分 */
  let TABS = TABS0; const tabsNow = () => (TABS = G.BOOK && G.BOOK.has() ? TABS0.concat([['book', '神諭之地記', q => false]]) : TABS0);
  /* r3.797.0：章節選單分「本篇／外傳／終章」頁籤（章節太多，後面的選不到）；沒有進行中任務的章節變淡 */
  const chGrp = (chs, nOpen) => { const nm = c => (G.HUB && G.HUB.chName ? G.HUB.chName(c) : '') || '', kind = c => /^外傳/.test(nm(c)) ? 1 : /^終章/.test(nm(c)) || c >= 16 ? 2 : 0;
    const GS = ['本篇', '外傳', '終章'].map((name, k) => { const idx = chs.map((c, i) => kind(c) === k ? i : -1).filter(i => i >= 0), n = idx.reduce((s, i) => s + nOpen(chs[i]), 0); return { name, idx, badge: n ? n + ' 件' : '' }; }).filter(g => g.idx.length);
    return { groups: GS, extra: chs.length, dim: i => i < chs.length && !nOpen(chs[i]) }; };
  const chOf = q => q.ch || 0, chLab = c => c === 'all' ? '全部章節' : c ? (G.HUB && G.HUB.chName ? G.HUB.chName(c) : '第' + c + '章') : '其他';
  const nmMap = id => (G.D.scenes[id] || {}).name || '';
  const stepTx = (q, s) => { const st = q.steps[s.s]; if (!st) return ''; return Q.stepText ? Q.stepText(q, st, s) : (st.text || q.title); };
  const prog = (q, s) => { const st = q.steps[s.s]; if (!st) return null; if (st.t === 'kill') return st.wv ? [Q.waveAt(st, s.k || 0)[0], st.wv.length] : [s.k || 0, st.n || 3]; if (st.t === 'gather') return [s.k || 0, (st.spots || []).length]; return null; };
  function order(L, tr) { const r = q => (q.id === tr ? 0 : 1) * 10 + (q.main ? 0 : q.boss ? 2 : 1); return L.slice().sort((a, b) => r(a) - r(b) || chOf(b) - chOf(a) || 0); }
  G.QPAGE = { tabs: () => { tabsNow(); return TABS; }, started, done, cur, kind, KN, order, chOf, chLab, nmMap, stepTx, prog, chGrp };   /* r3.827.0：水墨任務頁（439）共用同一套資料與排序 */
  M.OPTS = M.OPTS || {}; M.OPTS['任務'] = { list: () => { tabsNow(); const all = Q.L.filter(started); return TABS.map(([k, n, f]) => [k === 'book' ? n : n + ' ' + (k === 'open' ? (G.HEART ? G.HEART.openCount() : 0) : all.filter(f).length + (k === 'all' ? [].concat(...(Q.extra || []).map(g => { try { return g() || []; } catch (x) { return []; } })).length : 0)), '#e3c27a']); },
    get: () => { tabsNow(); const d = G.RPG.d(), i = TABS.findIndex(t => t[0] === d.qtab); return i < 0 ? 0 : i; }, set: i => { const d = G.RPG.d(); d.qtab = TABS[i][0]; M.scroll.qst = 0; G.SAVE.markDirty(); } };
})();
/* ---------- r3.277.1：劇情章節（第 1 章等用劇情腳本推進、沒有任務資料）的主線也列進任務 ----------
 * 沒有其他進行中的主線、且劇情有目標時，掛一筆「主線」任務（story_main）：任務頁、右上面板都看得到；不會算進已完成。
 * 主線目標只問劇情本身（G._mainOnly：任務、委託、路邊事件、副本、合戰、守備、百鬼夜行的目標都不算）。 */
(function () {
  const Q = G.QST; if (!Q || !Q.add) return; const ID = 'story_main';
  const mainObj = () => { G._mainOnly = 1; try { return (G.STORY.objective && G.STORY.objective()) || ''; } catch (e) { return ''; } finally { G._mainOnly = 0; } };
  const cur = () => (G.HUB && G.HUB.cur ? G.HUB.cur() : 1);
  const st = { t: 'fn', map: '__story', run: () => {} }; Object.defineProperty(st, 'text', { get: () => mainObj().replace(/^【主線】/, '') || '繼續前進' });
  const q = Q.add({ id: ID, main: true, title: '主線', desc: '', need: () => false, steps: [st] });
  /* r3.796.0：本傳 12 章都完成後 HUB.cur() 固定回 13 → 主線追蹤標題一直顯示「外傳　來自遠方的神話」（終章、其他外傳也一樣）。
   *   改成：本傳沒做完照舊；做完後看「目前這張圖上的主線步驟」屬於哪一章，沒有就用進行中主線裡章數最大的那條。 */
  const ctxCh = () => { const c = cur(); if (c < 13) return c; try { const qs = G.SAVE.data.qs || {}, id = G.SC && G.SC.id, L = Q.L.filter(x => x !== q && x.main && x.ch >= 13 && Q.active(x.id));
      const on = L.find(x => { const s = x.steps && x.steps[(qs[x.id] || {}).s || 0]; return s && s.map === id; }); if (on) return on.ch;
      const top = L.slice().sort((a, b) => b.ch - a.ch)[0]; if (top) return top.ch; const m = G.WORLD && G.WORLD.meta && G.WORLD.meta[id]; if (m && m.ch >= 13) return m.ch; } catch (e) {} return c; };
  Object.defineProperty(q, 'ch', { get: ctxCh }); Object.defineProperty(q, 'title', { get: () => (G.HUB && G.HUB.chName ? G.HUB.chName(ctxCh()) : '主線') });
  /* r3.796.0：外傳已完結（gd_end）卻還掛著「進行中」的外傳主線（舊存檔／跳章測試留下的）→ 補記為完成，不再出現在追蹤裡 */
  (function gdFix() { const sv = G.SAVE && G.SAVE.data; if (!sv || !sv.flags) return G.WAIT(gdFix, 500);
    { const d = G.RPG.d(); if (d && !d.trkV) { d.trkV = 1; const t = Q.by[d.track]; if (t && !t.main) d.track = ''; if (G.SAVE.markDirty) G.SAVE.markDirty(); } }   /* r3.834.0：舊存檔接任務時被自動設成追蹤的支線，清掉一次 */ if (sv.flags.gd_end) { const qs = sv.qs = sv.qs || {}; let n = 0;
      for (const x of Q.L) if (x.ch === 13 && x.main && /^gd_m/.test(x.id) && qs[x.id] && !qs[x.id].done) { qs[x.id] = { s: x.steps.length, k: 0, done: 1, t: Date.now() }; n++; } if (n && G.SAVE.markDirty) G.SAVE.markDirty(); }
    setTimeout(gdFix, 5000); })();
  /* 導引不追這一筆（它本身就是劇情目標，追它會繞回自己） */
  const p0 = Q.pinned; Q.pinned = function () { const qs = G.SAVE.data.qs, keep = qs && qs[ID]; if (keep) delete qs[ID]; try { const r = p0.apply(this, arguments); if (keep && r && r.main && r.ch >= 13 && !Q.inGd() && !G.SAVE.data.flags.gameClear && G.RPG.d().track !== r.id) return null;   /* r3.511.0：本篇通關後不擋 */ return r; }   /* r3.510.2：本傳還有劇情目標、人不在外傳地圖 → 不自動追外傳（指引回到本傳劇情） */ finally { if (keep) qs[ID] = keep; } };
  let tk = 0; (function hk() { if (!G.NPCLIFE || !G.NPCLIFE.step) return G.WAIT(hk, 80); const l0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { const r = l0.apply(this, arguments);
    if (++tk % 30 || G.mode !== 'play') return r; try { const s = G.SAVE.data, qs = s.qs = s.qs || {}, other = Q.L.some(x => x !== q && x.main && !(x.ch >= 13) && Q.active(x.id))   /* r3.510.2：外傳主線不算（原本外傳一開，本傳劇情主線就收起來） */, want = !other && !!mainObj();
      if (want && !qs[ID]) qs[ID] = { s: 0 }; else if (!want && qs[ID]) delete qs[ID]; } catch (e) {} return r; }; })();
})();
/* r3.293.1：選單／店舖／NPC 頁開著的時候，操作結果（買到東西、升級、獲得○○）不再跳黑色提示——畫面上已經看得到結果。
 * 失敗或需要注意的（錢不夠、背包已滿、需要○○、已達上限……）照常顯示；劇情、戰鬥中的提示（妖氣又變濃了）不受影響。 */
(function () {
  (function hk() { if (!G.UI || !G.UI.toast || !G.MENU) return G.WAIT(hk, 60);
    const KEEP = /不夠|不足|已滿|已達|需要|無法|不能|沒有|最多|失敗|尚未|請先|先完成|載入中|未解鎖|上限/;
    const t0 = G.UI.toast.bind(G.UI); G.UI.toast = function (t, act) { if (G.MENU.open && !act && !KEEP.test(String(t || ''))) return; return t0(t, act); }; })();
})();
}));

/* ■ 130_icons
 * 說明    : Gemini 第 1～4 批圖示接入（tools/build_x3.py 產生 a/p/x3_ic.webp＋x3_ic.json，91 格，每格 128px）。
 *           ・G.ICO.draw(名, x, y, 寬, 高, 透明度)／drawC(名, 中心x, 中心y, 邊長, 透明度)：圖還沒載好回傳 false，呼叫端照舊用程式畫。
 *           ・圖集第一次被要求時才下載（約 540KB），之後常駐；沒有每格重複讀取。
 *           ・G.ICO.gem(種類)：勾玉種類 → 圖名（基礎 gem_<k>、元素 gem_el_<k>、秘法 gem_hi_<k>）；G.ICO.item(道具鍵) → 圖名。
 *           ・G.ICO.burst(位置, 零件, 數量)：特效零件（fxp_*）拋出、旋轉、落下淡出；場上同時最多 40 片。
 *           ・無間難度的探索寶箱改用 obj_chest_mugen（98_explore 設 n.mugenChest）。
 * 依賴    : 76_vfx（VX.custom）、129_magatama（MAGA.K）、02_scene（depth）。
 */
G.MOD(1260, '130_icons', (function () {
  'use strict';
  const HH = G.FN.hh, S = G.FN.depth, rnd = G.FN.rnd;
  let IDX = null, IMG = null, asked = 0;
  function need() { if (IDX && IMG) return true; if (asked) return false; asked = 1;
    fetch('a/p/x3_ic.json?v=' + G.VER).then(r => { if (!r.ok) throw new Error('x3_ic.json ' + r.status); return r.json(); }).then(j => G.PACK.az('a/p/x3_ic.webp', 'x3_ic').then(m => { IDX = j; IMG = m; }, () => {
      const im = new Image(); im.decoding = 'async'; im.onload = () => { const fin = () => { IDX = j; IMG = im; im.__k = 'x3_ic'; if (G.GLR && G.GLR.warm) G.GLR.warm(im); }; if (im.decode) im.decode().then(fin, fin); else fin(); };   /* r3.639.0：解碼完排進 WebGL 預先上傳（原本第一次畫增益圖示才上傳，頓一下） */ im.onerror = () => { asked = 0; }; im.src = 'a/p/x3_ic.webp?v=' + G.VER; })).catch(() => { asked = 0; });
    return false; }
  (function kick() { if (G.mode === 'play') { setTimeout(need, 1500); return; } setTimeout(kick, 500); })();   /* r3.639.0：進遊戲後先載圖示圖集 */
  const has = n => need() && IDX.n[n] !== undefined;
  function draw(n, x, y, w, h, a, c) { if (!has(n)) return false; c = c || G.ctx; const i = IDX.n[n], C = IDX.cell, sx = (i % IDX.cols) * C, sy = Math.floor(i / IDX.cols) * C, s = Math.min(w, h);
    if (a !== undefined && a < 1) { c.save(); c.globalAlpha *= a; }
    c.drawImage(IMG, sx, sy, C, C, x + (w - s) / 2, y + (h - s) / 2, s, s); if (a !== undefined && a < 1) c.restore(); return true; }
  const drawC = (n, cx, cy, s, a, c) => draw(n, cx - s / 2, cy - s / 2, s, s, a, c);
  const gem = k => { const K = G.MAGA && G.MAGA.K, t = K && K[k] && K[k][0]; return t === 'e' ? 'gem_el_' + k : t === 'h' ? 'gem_hi_' + k : 'gem_' + k; };
  const ITEM = { whet: 'item_gem_whetstone', marrow: 'item_gem_marrow', fuse: 'item_gem_fuse_charm', wash: 'item_gem_wash', guard: 'item_gem_guard_charm', incense: 'item_gem_purify_incense', seal: 'item_gem_transfer_seal', awl: 'item_awl_gem' };
  /* ---------- 特效零件 ---------- */
  let live = 0, grp = [];   // r3.107.0：觸發特效（一次噴發＝1 組）同時最多 24 組
  function burst(p, part, n, o) { o = o || {}; if (!G.VX || !G.VX.custom || !has(part + '_1')) return; grp = grp.filter(t => t > G.t); if (grp.length >= 24) return; grp.push(G.t + 40); n = Math.min(n || 4, 60 - live); const s0 = S(p.y), k = HH() * s0;
    for (let i = 0; i < n; i++) { live++; const v = 1 + Math.floor(Math.random() * 3), sz = k * rnd(0.12, 0.2) * (o.k || 1), up = o.fall ? 0 : rnd(0.04, 0.09) * k;
      let x = p.x + rnd(-0.2, 0.2) * k, y = p.y, z = (o.z === undefined ? 0.6 : o.z) * k, vx = rnd(-1, 1) * 0.035 * k, vz = up, rot = rnd(0, 6.28), vr = rnd(-0.25, 0.25);
      G.VX.custom((q, c) => { const a = Math.min(1, (q.life - q.t) / 14); c.save(); c.translate(x, y - z); c.rotate(rot); drawC(part + '_' + v, 0, 0, sz, a, c); c.restore(); }, 40, 'o',
        { step: q => { x += vx; z += vz; vz -= k * (o.fall ? 0.0016 : 0.006); rot += vr; vx *= 0.97; if (z < 0) { z = 0; vz = 0; vx *= 0.6; vr *= 0.5; } if (q && q.t >= q.life - 1) live = Math.max(0, live - 1); } }); } }
  /* 保險：零件計數每 3 秒校正（避免特效層被清掉時計數卡住） */
  setInterval(() => { live = 0; }, 3000);
  /* ---------- 無間寶箱 ---------- */
  const IM2 = {}; const objImg = k => { let im = IM2[k]; if (!im) { im = IM2[k] = new Image(); im.src = 'a/p/objs/' + k + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  (function hk() { if (!G.drawNpc) return G.WAIT(hk, 50); const dN = G.drawNpc; G.drawNpc = function (n) { if (!n || !n.mugenChest) return dN.apply(this, arguments); const im = objImg('obj_chest_mugen'); if (!im) return dN.apply(this, arguments);
    const c = G.ctx, sc = HH() * S(n.y) / 256, w = im.naturalWidth * sc, h = im.naturalHeight * sc; c.save(); c.fillStyle = 'rgba(20,14,8,.25)'; c.beginPath(); c.ellipse(n.x, n.y, w * 0.45, HH() * S(n.y) * 0.06, 0, 0, 6.283); c.fill();
    c.globalAlpha = n.opened ? 0.55 : 1; c.drawImage(im, n.x - w / 2, n.y - h, w, h); c.restore();
    if (!n.opened && G.t % 20 === 0) burst({ x: n.x, y: n.y }, 'fxp_petal_spider', 1, { z: 0.5, fall: 1, k: 0.7 }); }; })();
  G.ICO = { need, has, draw, drawC, gem, item: k => ITEM[k], burst };
}));

/* ■ 161_hud2
 * 說明    : 右上整合面板（取代右上「視角／選單」鈕、上方主線橫幅、世界事件長條、畫面邊緣出口箭頭）。
 *           ・標題列四個分頁：地圖／事件／主線／任務（有內容就亮燈，事件新出現時閃）＋右端鏡頭鍵（近／中／遠）。
 *           ・地圖：最上面是天色畫卷（現在幾點、什麼天氣，地名和出口寫在上面），下面小地圖（點一下開行旅繪圖）；收合時留畫卷。
 *           ・事件／主線／任務：一次 3 條（標題＋「- 進度 目標」），超過顯示「1／2 ▸」翻頁；點一條＝設為追蹤（再點取消）。
 *             任務＝支線＋妖怪委託＋公告板委託。追蹤中的那條加 ◆ 與距離。
 *           ・面板下方固定一列：左右出口名稱＋距離。
 *           ・進城鎮／安全區自動切到地圖；回野外切回上次看的分頁。
 *           ・選單改成點主角頭像（04_ui）。
 * 存檔    : save.hudTab（野外上次的分頁）。
 * 依賴    : 04_ui（UI.B、HUD2.tap 掛點）、108_route（MMAP.draw／show）、53_quest（Q.L／active／pinned／guide）、
 *           22_event＋140_events（EV.world／worldText／goWorld）、95_board（G.BOARD.act）、52_hub（portalXY）。
 */
G.MOD(1500, '161_hud2', (function () {
  'use strict';
  const ctx = G.ctx, SC = G.SC, Q = G.QST, HUB = G.HUB, MM = G.MMAP; if (!MM || !MM.draw) return;
  const S = G.FN.save, nm = G.FN.mapName;
  const TABS = [['map', '地圖'], ['ev', '事件'], ['main', '主線'], ['task', '任務']];
  const COL = { ev: '#f0a24a', main: '#f3d98a', side: '#f3ede0', boss: '#9fe0c8', board: '#e2cfa4' };
  const st = { tab: null, sid: null, page: {}, hits: [], evKey: '', blink: 0 };
  const town = () => { const d = SC.def || {}; return /^(hub_|T_)/.test(SC.id || '') || !!(d.safe || d.town); };
  const HD = G.HUD2 = { st };
  /* ---------- 資料 ---------- */
  const lvOf = map => { const m = (G.WORLD && G.WORLD.meta || {})[map] || {}, d = G.D.scenes[map] || {}; return m.lv || d.lv || 0; };
  function stepOf(q) { const s = (S().qs || {})[q.id], step = s && q.steps[s.s]; if (!step) return { t: '', map: null };
    let t = Q.plain(step.text || (step.t === 'cut' || step.t === 'goto' ? '前往' + nm(step.map) : q.title));   /* 不出現括弧說明 */
    if (step.t === 'kill') t = Q.killText(step, s.k || 0) + '　' + t; else if (step.t === 'gather' && step.spots) t = (s.k || 0) + '／' + step.spots.length + '　' + t;
    return { t, map: Q.mapOf(step) }; }
  function qEntry(q, c) { const o = stepOf(q); return { c, q, lv: lvOf(o.map), title: q.title, sub: o.t, map: o.map }; }
  /* 追蹤中：委託（bd:編號）或任務 */
  const isOn = e => { const b = G.BOARD && G.BOARD.tracked && G.BOARD.tracked(); return b ? e.bd === 'bd:' + b.id : !!(e.q && Q.pinned && e.q === Q.pinned()); };
  function lists() { const L = { ev: [], main: [], task: [] }, EV = G.EV;
    if (EV && EV.world) { const w = EV.world(); if (w && w.k && !w.done && EV.worldText) for (const part of EV.worldText().split('　｜　')) { const m = /^(.*?)\s*(剩 \d+ 分)/.exec(part);
        L.ev.push({ c: 'ev', title: m ? m[1] : part, sub: (m ? m[2] + '・' : '') + '前往', go: () => EV.goWorld && EV.goWorld() }); }
      else if (G.WB2 && G.WB2.now) { const b = G.WB2.now(); if (b) L.ev.push({ c: 'ev', title: '世界頭目：' + b.n, sub: '剩 ' + Math.max(0, Math.ceil((b.until - Date.now()) / 60000)) + ' 分・前往', go: () => G.WB2.goBoss() }); } }   /* r3.254.0：沒有世界事件時也列出世界頭目 */
    if (Q) for (const q of Q.L) { if (!Q.active(q.id) || (q.hideIf && q.hideIf())) continue;   /* r3.753.0：hideIf＝暫時不列（例：第一章報告要等支線主線做完） */ if (q.main) L.main.push(qEntry(q, 'main')); else L.task.push(qEntry(q, q.boss ? 'boss' : 'side')); }
    if (G.BOARD) for (const o of G.BOARD.act()) L.task.push({ c: 'board', bd: 'bd:' + o.id, lv: o.lv, title: o.title, sub: o.k + '／' + o.n + '　' + nm(o.map) });
    /* 追蹤中的排第一 */
    if (Q) for (const k of ['main', 'task']) { const i = L[k].findIndex(isOn); if (i > 0) L[k].unshift(L[k].splice(i, 1)[0]); }
    return L; }
  /* ---------- 小工具 ---------- */
  function fit(t, w, f, wt) { ctx.font = `${wt || 700} ${f * G.FS()}px ${G.FONT}`; if (ctx.measureText(t).width <= w) return t; while (t.length > 1 && ctx.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
  const hit = (x, y, w, h, f) => st.hits.push({ x, y, w, h, f });
  function exits() { const d = SC.def; if (!d || !d.portals || !HUB.portalXY) return []; const out = {};
    for (const p of d.portals) { if (MM.exitSt ? MM.exitSt(p) !== 1 : !p.to || !G.D.scenes[p.to] || SC.lock[p.id] || p.hide || p.hidden) continue; let xy;   /* r3.827.0：跟小地圖箭頭同一個判斷 */ try { xy = HUB.portalXY(p); } catch (e) { continue; }
      const side = xy[0] < d.w / 2 ? 'L' : 'R', dist = Math.round(Math.hypot(xy[0] - G.H.x, xy[1] - G.H.y) / 10), cur = out[side];
      if (!cur || (side === 'L' ? xy[0] < cur.x : xy[0] > cur.x)) out[side] = { x: xy[0], y: xy[1], n: nm(p.to), dist }; }
    return out; }
  /* ---------- 分頁切換 ---------- */
  function syncTab() { if (st.sid === SC.id && st.tab) return; st.sid = SC.id; st.tab = town() ? 'map' : (S().hudTab || 'main'); }
  function setTab(k) { st.tab = k; if (!town()) { S().hudTab = k; G.SAVE.markDirty(); } }
  /* ---------- 畫（r3.827.0 水墨版：黑墨底＋朱紅分頁；收合＝只留分頁列與目前目標） ---------- */
  const GOLD = '#E8BB60', TXT = '#FFF0D0', SUB = '#CDBFA2', LINE = 'rgba(232,187,96,.32)';
  /* 目前目標一行：種類（支線、委託才標）、文字、次數、方向、距離 */
  function track() { let t = '', c = '', kd = ''; const kn = q => !q || q.main ? '' : q.boss ? '委託' : '支線'; const q = Q && Q.pinned && Q.pinned(), cut2 = s0 => { const m = /^(\d+／\d+)　(.*)$/.exec(s0); if (m) { c = m[1]; return m[2]; } return s0; };
    const ob = Q.plain(G.STORY.objective && G.STORY.objective()); if (q && Q.active(q.id) && (!ob || ob.includes(stepOf(q).t.replace(/^\d+／\d+　/, '')))) { t = cut2(stepOf(q).t); kd = kn(q); } else if (ob) { const h = /^【(支線|委託)】/.exec(ob); kd = h ? h[1] : /^【/.test(ob) ? kn(q) : ''; t = ob.replace(/^【[^】]*】/, ''); const m = /^(.*?)　?\s*（?(\d+／\d+)）?$/.exec(t); if (m && m[1]) { t = m[1].trim(); c = m[2]; } }
    const g = G.UI.goal(), d = g && g.x !== undefined ? { dir: g.x < G.H.x ? -1 : 1, m: Math.round(Math.hypot(g.x - G.H.x, g.y - G.H.y) / 10) } : null; if (!t && g && g.label) t = '前往' + g.label; return t ? { t, c, d, kd, h: (g && g.how) || '', at: (g && g.atlas) || '' } : null; }   /* r3.894.0：h＝怎麼走（不在這張圖才有），at＝要從小地圖過去 */
  const exT = (o, w) => { const t = o.n + ' ' + o.dist + ' m'; return wid(t, 9.5, 700) <= w ? t : fit(o.n, w, 9.5, 700); };   /* 放不下時先拿掉距離，再縮名字 */
  const tri = (x, y, dir, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x + dir * 4, y); ctx.lineTo(x - dir * 4, y - 4.5); ctx.lineTo(x - dir * 4, y + 4.5); ctx.fill(); };
  const wid = (t, f, wt, fo) => { ctx.font = `${wt || 700} ${f * G.FS()}px ${fo || G.FONT}`; return ctx.measureText(t).width; };
  /* ---------- 天色畫卷（r3.876.0）：太陽從左走到右、晚上換月亮，陰、雨、霧、雪、風沙照這張圖現在的天氣畫；屋裡、洞裡畫外面的天氣 ----------
   * 圖：a/ui/sky_scroll.webp（零件位置在 data/table/161_hud2.json）。先畫在一張 750×114 的小畫布，下雨下雪每 6 格、其他約 5 秒才重畫一次 */
  const SQ = G.DATA['161_hud2'].SKYIX, SW = 750, SHH = 114, SK = { cv: null, k: '', im: null }, mixC = (a, b, q) => a.map((v, i) => v + (b[i] - v) * q);
  const SKC = { d: [[66, 128, 204], [190, 220, 240]], w: [[112, 132, 190], [250, 206, 160]], s: [[84, 70, 128], [246, 142, 74]], n: [[10, 16, 44], [44, 66, 120]] };
  const skyWx = () => { const M = G.MAPFX, c = M.sid === SC.id ? M.cur : null, o = (G.SAVE.data.wx || [''])[0] || ''; if (!c || M.indoor(SC.id) || /cave|under|interior/.test(c.tone || '')) return o; if (M.wxNow) return M.wxNow; const p = c.parts || []; return p.includes('rain') ? 'r' : p.includes('snow') ? 'R' : ''; };
  function skyCv() { const M = G.MAPFX; if (!M || !M.cyc) return null; if (!SK.im) { SK.im = new Image(); SK.im.src = 'a/ui/sky_scroll.webp?v=' + G.VER; } const im = SK.im; if (!im.complete || !im.naturalWidth) return null;
    const m = M.clk(), w = skyWx(), jp = !/^(SZ|E0[2-6]|O\d|G09|G1\d)/.test(SC.id || ''), key = m.toFixed(1) + '|' + w + jp + '|' + (/[rRS]/.test(w) ? (G.t / 6) | 0 : w === 'f' ? (G.t / 20) | 0 : (G.t / 300) | 0); if (SK.k === key) return SK.cv; SK.k = key;
    if (!SK.cv) { SK.cv = document.createElement('canvas'); SK.cv.width = SW; SK.cv.height = SHH; } const g = SK.cv.getContext('2d'), O = M.cyc(m), nk = O.n, bump = (a, b, c) => m <= a || m >= c ? 0 : m < b ? (m - a) / (b - a) : (c - m) / (c - b), dk = bump(7.6, 9.6, 11.2), wk = m < 2.2 ? 1 - m / 2.2 : m > 19 ? m - 19 : 0, gy = w === 'c' ? 0.5 : w === 'r' || w === 'R' ? 0.66 : w === 'S' ? 0.3 : 0, T = G.t || 0;
    const P = (n, x, y, a, ww, hh) => { const q = SQ[n]; if (a <= 0.01) return; g.globalAlpha = Math.min(1, a); g.drawImage(im, q[0], q[1], q[2], q[3], x, y, ww || q[2], hh || q[3]); }, C = [0, 1].map(i => { let c = mixC(mixC(mixC(SKC.d[i], SKC.w[i], wk), SKC.s[i], dk), SKC.n[i], nk); const v = (c[0] + c[1] + c[2]) / 3 * 0.86; c = mixC(c, w === 'S' ? [206, 166, 104] : [v, v, v * 1.04], gy); if (w === 'f' && i) c = mixC(c, mixC([214, 220, 226], [92, 108, 150], nk), 0.45); return `rgb(${c.map(Math.round)})`; });
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; const L = g.createLinearGradient(0, 0, 0, 78); L.addColorStop(0, C[0]); L.addColorStop(1, C[1]); g.fillStyle = L; g.fillRect(0, 0, SW, SHH);
    P('star', 0, 4, nk * (w ? 0.3 : 1)); const bx = SW * (0.09 + 0.82 * O.u), by = 61 - 29 * 4 * O.u * (1 - O.u), dim = w === 'c' ? 0.6 : w === 'r' || w === 'R' ? 0.35 : w === 'f' ? 0.6 : w === 'S' ? 0.7 : 1, fa = Math.min(1, O.a + 0.35);
    { const r = O.moon ? 62 : 78, h = g.createRadialGradient(bx, by, 14, bx, by, r), c = O.moon ? '170,200,255' : dk > 0.3 ? '255,170,90' : '255,236,190'; h.addColorStop(0, `rgba(${c},.62)`); h.addColorStop(1, `rgba(${c},0)`); g.globalAlpha = dim * fa; g.fillStyle = h; g.fillRect(bx - r, by - r, r * 2, r * 2); } P(O.moon ? 'moon' : 'sun', bx - 22, by - 22, dim * fa);
    P('cir', 0, 16, w === 'f' ? 0.4 : 0.7 * (1 - nk * 0.55)); const l = jp ? 'lj' : 'lo', ly = SHH - SQ.ljd[3]; P(l + 'd', 0, ly, 1); P(l + 's', 0, ly, dk); P(l + 'n', 0, ly, nk);
    if (w === 'r' || w === 'R') { g.globalAlpha = 0.3; g.fillStyle = '#5b6470'; g.fillRect(0, 0, SW, SHH); }
    if (w === 'c' || w === 'r' || w === 'R') for (const [x, y, k] of [[-40, -14, 1], [210, -24, 0.95], [440, -10, 1], [120, -36, 0.9], [330, -38, 0.9]]) { const dx = Math.sin(T * 0.002 + x) * 6; P(w === 'c' ? 'cd' : 'cr', x + dx, y, k * (w === 'c' ? 0.95 : 1)); P('cs', x + dx, y, k * dk * (w === 'c' ? 0.9 : 0.4)); P('cn', x + dx, y, k * nk * 0.95); }
    if (w === 'f') for (const [x, y, k] of [[-60, 24, 0.8], [330, 18, 0.8], [130, 46, 1], [-120, 62, 1], [420, 56, 1], [220, 72, 1]]) { const dx = Math.sin(T * 0.004 + x) * 22; P('fd', x + dx, y, k); P('fn', x + dx, y, k * nk); }
    if (w === 'r') for (let i = 0; i < 46; i++) { const sp = 0.9 + (i % 5) * 0.14, y = ((i * 53 + T * 5.2 * sp) % 150) - 34; P('rain', ((i * 97) % 790) - y * 0.22, y, 0.7 + (i % 3) * 0.15, 17, 44); }
    if (w === 'R') for (let i = 0; i < 52; i++) { const y = ((i * 47 + T * 0.9 * (1 + (i % 4) * 0.3)) % 130) - 12, z = 8 + (i % 3) * 4; P('snow', ((i * 89 + T * 0.7) % 780) - 14, y, 0.9, z, z); }
    if (w === 'S') { g.globalAlpha = 0.34; g.fillStyle = '#d8b070'; g.fillRect(0, 0, SW, SHH); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(im, SQ.mask[0], SQ.mask[1], SQ.mask[2], SQ.mask[3], 0, 0, SW, SHH); g.globalCompositeOperation = 'source-over'; return SK.cv; }
  /* 寫在畫上的字：深色外框 */
  const otx = (t, x, y, f, col, al, wt, fo) => { ctx.font = `${wt} ${f * G.FS()}px ${fo}`; ctx.textAlign = al; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(18,13,10,.88)'; ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y); };
  /* 資料每 10 格算一次；切分頁、換圖馬上重算。畫面只在看得到的內容變了才重畫（UI.part） */
  const DT = { t: -99, id: '', tab: '', L: null, tr: null, ex: {}, on: null, gd: null }; HD.dirty = () => { DT.t = -99; G.UI.goalDirty(); };
  const data = () => { const t = G.t || 0; if (t - DT.t >= 10 || t < DT.t || DT.id !== SC.id || DT.tab !== st.tab || !DT.L) { const L = lists(), cur = st.tab === 'map' ? null : L[st.tab]; Object.assign(DT, { t, id: SC.id, tab: st.tab, L, tr: track(), ex: st.tab === 'map' ? exits() : {}, on: cur ? cur.map(isOn) : null, gd: cur && cur.some(isOn) && G.QST.guide ? HUB.fill(G.QST.guide()) : null }); } return DT; };
  function draw() { if (!MM.show()) { st.hits = []; G.UI.B.zoom = { x: -999, y: -999, w: 0, h: 0 }; MM.box = null; HD.bot = null; return; } syncTab(); const cine = G.VX && G.VX.dimT > 0 ? 1 : 0; st.fade = (st.fade || 0) + (cine - (st.fade || 0)) * 0.2; if (st.fade > 0.95) { st.hits = []; G.UI.B.zoom = { x: -999, y: -999, w: 0, h: 0 }; MM.box = null; HD.bot = null; st.box = null; return; }   /* r3.172.0：秘傳／奧義演出（畫面壓暗）時右上面板淡出，不擋演出 */
    const D = data(), L = D.L, fs = G.FS(), H9 = G.H, dst = (x, y) => Math.round(Math.hypot(x - H9.x, y - H9.y) / 10), g9 = G.UI.goal(); if (D.tr && g9 && g9.x !== undefined) D.tr.d = { dir: g9.x < H9.x ? -1 : 1, m: dst(g9.x, g9.y) }; for (const k in D.ex) D.ex[k].dist = D.ex[k].y === undefined ? D.ex[k].dist : dst(D.ex[k].x, D.ex[k].y);
    const evKey = L.ev.map(e => e.title).join('|'); if (evKey && evKey !== st.evKey && st.tab !== 'ev') st.blink = 240; st.evKey = evKey; if (st.blink > 0) st.blink--;
    const W = Math.min(236, G.LW * 0.27), X = G.LW - 10 - G.SAFE.r - W, T = 8 + G.SAFE.t, cur = st.tab === 'map' ? null : L[st.tab], pg = st.page[st.tab] || 0, tr = D.tr, ex = D.ex;
    if (!cur) skyCv();   /* 天色、雨雪會動：先更新，變了才重畫 */
    const sig = [st.tab, S().hudCol ? 1 : 0, pg, fs, G.ZI(), nm(SC.id), L.ev.length, L.main.length, L.task.length, st.blink > 0 ? 1 + ((st.blink >> 4) % 2) : 0, tr ? [tr.t, tr.c, tr.kd, tr.h, tr.d && tr.d.dir, tr.d && tr.d.m].join() : '', ex.L ? ex.L.n + ex.L.dist : '', ex.R ? ex.R.n + ex.R.dist : '', cur ? cur.slice(pg * 3, pg * 3 + 3).map((e, i) => e.title + e.sub + e.lv + (D.on[pg * 3 + i] ? 1 : 0)).join('/') + (D.gd && D.gd.x !== undefined ? (D.gd.x < H9.x ? 'L' : 'R') + dst(D.gd.x, D.gd.y) : '') : SK.k, MM.cv && MM.id === SC.id ? 1 : 0].join('|');
    const mapLive = !cur && !S().hudCol, h0 = (HD.h0 && HD.h0.k === st.tab + (S().hudCol ? 1 : 0) + fs + (MM.cv && MM.id === SC.id ? 1 : 0) + rowsOf(cur) + (tr && tr.h ? 'h' : '')) ? HD.h0.h : 210 * Math.max(1, fs); ctx.save(); ctx.globalAlpha = 1 - st.fade;
    G.UI.part('hud2', sig, X - 30, 0, G.LW - X + 30, T + h0 + 12, () => { paint(D, mapLive); HD.h0 = { k: st.tab + (S().hudCol ? 1 : 0) + fs + (MM.cv && MM.id === SC.id ? 1 : 0) + rowsOf(cur) + (tr && tr.h ? 'h' : ''), h: HD.bot - T + 6 }; });
    if (mapLive && st.mm) { MM.draw(...st.mm); if (st.mmTop) st.mmTop(); } if (tr && tr.at) { const b = (mapLive && st.mm) || st.tabB; if (b) G.UI.ring(b[0], b[1], b[2], b[3]); }   /* 要從小地圖過去：小地圖（或「地圖」分頁）發光 */ ctx.restore(); }   /* 小地圖上的人一直在動，照舊每格畫 */
  const rowsOf = c => (c ? Math.min(3, c.length) + (c.length > 3 ? 'p' : '') : 'm');
  function paint(D, mapLive) { st.hits = []; st.mm = st.mmTop = null; G.UI.B.zoom = { x: -999, y: -999, w: 0, h: 0 }; MM.box = null; HD.bot = null;   /* r3.761.0：HD.bot＝面板下緣（左上的區域等級移到這下面） */
    ctx.save();
    const L = D.L, fs = G.FS(), k = Math.max(1, fs), W = Math.min(236, G.LW * 0.27), R = G.LW - 10 - G.SAFE.r, X = R - W, T = 8 + G.SAFE.t, TH = 25 * k, cur = st.tab === 'map' ? null : L[st.tab];
    const col = !!S().hudCol;   /* 收合：只有自己點分頁才收、才開；打鬥時不會自己收 */
    const tr = D.tr, mp = st.tab === 'map', ex = D.ex, two = !!(ex.L && ex.R), RW = 18 * k, NB = 38 * k, IH = 30 * k, rows = cur ? Math.min(3, cur.length) : 0;
    const mapH = MM.cv && MM.id === SC.id ? Math.min(80, W * MM.cv.height / MM.cv.width) : 0;
    const HW = tr && tr.h ? 16 * k : 0, BH = (col ? (mp ? NB + 2 : 0) + (tr ? RW + 3 : 0) : !cur ? NB + mapH + 3 + (tr ? RW : 0) : Math.max(24 * k, rows * IH + (cur.length > 3 ? 15 * k : 2))) + HW;
    const HT = TH + BH + 5; HD.bot = T + HT;
    if (G.SUMI && G.SUMI.panel) G.SUMI.panel(X - 24, T - 3, G.LW - X + 24, HT + 6, 30); else { ctx.fillStyle = 'rgba(24,21,18,.9)'; ctx.fillRect(X - 8, T, G.LW - X + 8, HT); }
    /* 分頁列 */
    const cw = 28, tw = (W - cw) / 4, ty = T + TH / 2;
    st.tabB = [X, T - 1, tw - 2, TH];
    TABS.forEach(([key, n], i) => { const x = X + i * tw, on = st.tab === key, cnt = key === 'map' ? 1 : L[key].length;
      if (on) { if (G.SUMI && G.SUMI.red) G.SUMI.red(x, ty - 10.5 * k, tw - 3, 21 * k); else { ctx.fillStyle = '#8A1E10'; ctx.fillRect(x + 1, ty - 10 * k, tw - 4, 20 * k); } }
      const bl = key === 'ev' && st.blink > 0 && (st.blink >> 4) % 2;
      G.txt(n, x + (tw - 3) / 2, ty + .5, 12, on ? '#FFF6E0' : cnt ? '#E6D9BE' : 'rgba(205,191,162,.5)', 'center', G.FONT_S, 900);
      if (key !== 'map' && cnt) { ctx.fillStyle = bl ? '#fff2c0' : COL[key === 'task' ? 'side' : key]; ctx.beginPath(); ctx.arc(x + tw - 6, ty - 8.5 * k, 2.4, 0, 6.283); ctx.fill(); }
      (st.tb = st.tb || {})[key] = { x: x + 1, y: T - 2, w: tw - 4, h: TH + 2 }; hit(x, T - 4, tw, TH + 4, () => { if (st.tab === key) S().hudCol = col ? 0 : 1; else { setTab(key); S().hudCol = 0; } G.SAVE.markDirty(); if (key === 'ev') st.blink = 0; }); });
    G.txt(G.ZOOMS[G.ZI()].n, X + W - cw / 2, ty + .5, 12, GOLD, 'center', G.FONT_S, 900); G.UI.B.zoom = { x: X + W - cw, y: T - 4, w: cw + 8, h: TH + 4 }; hit(X + W - cw, T - 4, cw + 8, TH + 4, () => { G.setZI((G.ZI() + 1) % 3); });
    ctx.fillStyle = LINE; ctx.fillRect(X, T + TH, W, 1);
    /* 內容 */
    let y = T + TH + 2;
    const howRow = m => { let rx = X + W - 2; if (tr.d) { const dt = tr.d.m + ' m'; G.txt(dt, rx, m, 11, GOLD, 'right', G.FONT_S, 900); rx -= wid(dt, 11, 900, G.FONT_S) + 9; tri(rx, m, tr.d.dir, GOLD); rx -= 10; } G.txt(fitS(tr.h, rx - X - 16, 11), X + 16, m, 11, '#FFD98A', 'left', G.FONT_S, 900); };   /* 怎麼走 */
    const trackRow = () => { const m = y + RW / 2; let rx = X + W - 2; if (tr.d && !tr.h) { const dt = tr.d.m + ' m'; G.txt(dt, rx, m, 11, GOLD, 'right', G.FONT_S, 900); rx -= wid(dt, 11, 900, G.FONT_S) + 9; tri(rx, m, tr.d.dir, GOLD); rx -= 10; }
      ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(X + 6, m - 4.5); ctx.lineTo(X + 10.5, m); ctx.lineTo(X + 6, m + 4.5); ctx.lineTo(X + 1.5, m); ctx.fill();
      let tx = X + 16; if (tr.kd) { G.txt(tr.kd, tx, m, 10.5, COL.boss, 'left', G.FONT_S, 900); tx += wid(tr.kd, 10.5, 900, G.FONT_S) + 6; }
      const cw2 = tr.c ? wid(tr.c, 11, 800) + 6 : 0, t = fitS(tr.t, rx - tx - cw2, 11.5); G.txt(t, tx, m, 11.5, TXT, 'left', G.FONT_S, 900); if (tr.c) G.txt(tr.c, tx + wid(t, 11.5, 900, G.FONT_S) + 6, m, 11, TXT, 'left', G.FONT, 800); y += RW; };
    /* 畫卷：地名在左下、出口在右下，太陽和月亮走上半部，不會被字擋到。收合時兩邊都有出口＝只寫近的 */
    const tri9 = (x, y9, d) => { ctx.beginPath(); ctx.moveTo(x + d * 4, y9); ctx.lineTo(x - d * 4, y9 - 4.5); ctx.lineTo(x - d * 4, y9 + 4.5); ctx.closePath(); ctx.stroke(); ctx.fill(); };
    const sky9 = () => { const cv = skyCv(); if (cv) ctx.drawImage(cv, X - 7, y, W + 14, NB); const o = !two || col ? (two ? (ex.L.dist <= ex.R.dist ? ex.L : ex.R) : ex.L || ex.R) : null, m = y + NB - 11 * k; let ew = 0;
      if (o) { const t = fit(o.n + ' ' + o.dist + ' m', W * .46, 10, 700), w2 = wid(t, 10, 700), x = X + W - 9; ew = w2 + 16; if (o === ex.L) { otx(t, x, m, 10, '#FBF3DE', 'right', 700, G.FONT); tri9(x - w2 - 9, m, -1); } else { otx(t, x - 10, m, 10, '#FBF3DE', 'right', 700, G.FONT); tri9(x - 3, m, 1); } }
      otx(fitS(nm(SC.id), W - ew - 26, 13), X + 8, m, 13, '#FFD98A', 'left', 900, G.FONT_S); ctx.textAlign = 'left'; y += NB; };
    if (col) { if (mp) { sky9(); y += 2; } if (tr) trackRow(); }
    else if (!cur) { sky9();
      if (mapLive) st.mm = mapH ? [X, y, W, mapH] : [X, y, W, 60];   /* 縮圖還沒好：只有地名 */ y += mapH + 3;
      if (two && mapH) { const y8 = y; st.mmTop = () => { const y = y8, sh = 13 * k, m2 = y - 3 - sh / 2, hf = W / 2 - 14; ctx.fillStyle = 'rgba(24,21,18,.72)'; ctx.fillRect(X, y - 3 - sh, W, sh); tri(X + 6, m2, -1, SUB); G.txt(exT(ex.L, hf), X + 13, m2 + .5, 9.5, TXT, 'left', G.FONT, 700); tri(X + W - 6, m2, 1, SUB); G.txt(exT(ex.R, hf), X + W - 13, m2 + .5, 9.5, TXT, 'right', G.FONT, 700); }; }   /* 兩邊都有出口：寫在縮圖下緣，面板不加高（才不會壓到奧義鍵） */
      if (tr) trackRow(); }
    else { const list = cur, per = 3, pages = Math.max(1, Math.ceil(list.length / per)), pg = st.page[st.tab] = Math.min(st.page[st.tab] || 0, pages - 1);
      if (!list.length) G.txt(st.tab === 'ev' ? '目前沒有世界事件' : st.tab === 'main' ? '沒有進行中的主線' : '沒有進行中的任務', X + W / 2, y + (BH - HW) / 2, 11, 'rgba(205,191,162,.7)', 'center', G.FONT_S, 700);
      list.slice(pg * per, pg * per + per).forEach((e, i) => { const y0 = y + i * IH, m1 = y0 + 9 * k, m2 = y0 + 21.5 * k, on = isOn(e), g = on ? D.gd : null; if (i) { ctx.fillStyle = 'rgba(232,187,96,.2)'; ctx.fillRect(X, y0 - .5, W, 1); }
        let rx = X + W - 2; if (g && g.x !== undefined) { const dt = Math.round(Math.hypot(g.x - G.H.x, g.y - G.H.y) / 10) + ' m'; G.txt(dt, rx, m1, 10.5, GOLD, 'right', G.FONT_S, 900); rx -= wid(dt, 10.5, 900, G.FONT_S) + 8; tri(rx, m1, g.x < G.H.x ? -1 : 1, GOLD); rx -= 9; }
        let lx = X + 1; if (on) { ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(lx + 5, m1 - 4.5); ctx.lineTo(lx + 9.5, m1); ctx.lineTo(lx + 5, m1 + 4.5); ctx.lineTo(lx + .5, m1); ctx.fill(); lx += 14; }
        const lv = e.lv ? 'Lv' + e.lv : ''; if (lv) { const w3 = wid(lv, 9.5, 700) + 5; G.txt(lv, rx, m1, 9.5, SUB, 'right', G.FONT, 700); rx -= w3; }
        G.txt(fitS(e.title, rx - lx - 4, 12), lx, m1, 12, on ? GOLD : COL[e.c] || TXT, 'left', G.FONT_S, 900);
        const mm = /^(\d+／\d+)　(.*)$/.exec(e.sub || ''), s1 = mm ? mm[2] : e.sub || '', c1 = mm ? mm[1] : '', cw3 = c1 ? wid(c1, 10.5, 800) + 6 : 0; if (c1) G.txt(c1, X + W - 2, m2, 10.5, TXT, 'right', G.FONT, 800);
        G.txt(fit(s1, W - 16 - cw3, 10.5, 600), X + 15, m2, 10.5, '#E6D9BE', 'left', G.FONT, 600);
        hit(X - 6, y0, W + 12, IH, () => { if (e.go) return e.go(); if (e.q) { const d = G.RPG.d(); d.track = d.track === e.q.id ? '' : e.q.id; G.SAVE.markDirty(); G.UI.toast(d.track ? '追蹤：' + e.q.title : '改回自動追蹤'); } else if (e.bd) { const d = G.RPG.d(); d.track = d.track === e.bd ? '' : e.bd; G.SAVE.markDirty(); G.UI.toast(d.track ? '追蹤：' + e.title : '改回自動追蹤'); } }); });
      if (pages > 1) { const m = y + BH - HW - 8 * k; G.txt((pg + 1) + '／' + pages, X + W - 13, m, 10, GOLD, 'right', G.FONT, 800); tri(X + W - 5, m, 1, GOLD); hit(X + W - 70, m - 11, 78, 22, () => { st.page[st.tab] = (pg + 1) % pages; }); st.hits.unshift(st.hits.pop()); } }
    if (HW) howRow(T + HT - 4 - HW / 2); st.box = { x: X - 8, y: T - 4, w: W + 16, h: HT + 4 }; ctx.restore(); }
  function fitS(t, w, f) { if (wid(t, f, 900, G.FONT_S) <= w) return t; while (t.length > 1 && ctx.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
  HD.tap = function (p) { if (!st.box || !MM.show() || G.modalOn()) return false;   /* r3.265.0：軍備等浮層開著時，右上任務列不接觸控（原本按關閉會點穿到任務列） */ for (const h of st.hits) if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) { h.f(); HD.dirty(); return true; }
    if (MM.box && p.x >= MM.box.x && p.x <= MM.box.x + MM.box.w && p.y >= MM.box.y && p.y <= MM.box.y + MM.box.h) return false;   // 小地圖：交給 04_ui 開行旅繪圖
    const b = st.box; return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; };
  const ud0 = G.UI.draw; G.UI.draw = function () { ud0.apply(this, arguments); try { draw(); } catch (e) { console.warn('hud2', e); } };
}));

/* ■ 273_toast_daily
 * 說明    : ・「今天的○○已經拿滿了」（英靈之證、神諭石、獵魔徽章）、「等級已經高過這一章的妖怪，經驗變少了」：
 *             同一句話每天只跳一次（記在存檔 flags.toastDay，換圖、重開遊戲都不會再跳）。
 *           ・其他提示不受影響。
 * 依賴    : 04_ui（G.UI.toast）、00_core（SAVE）
 */
G.MOD(2550, '273_toast_daily', (function () {
  'use strict';
  const RE = /已經拿滿了|經驗變少了/;
  (function hk() { if (!G.UI || !G.UI.toast || !G.SAVE) return G.WAIT(hk, 80); const t0 = G.UI.toast;
    G.UI.toast = function (m) { try { if (typeof m === 'string' && RE.test(m)) { const f = G.SAVE.data.flags, day = new Date().toDateString();
          if (!f.toastDay || f.toastDay.d !== day) f.toastDay = { d: day, s: {} }; if (f.toastDay.s[m]) return; f.toastDay.s[m] = 1; G.SAVE.markDirty(); } } catch (e) {}
      return t0.apply(this, arguments); }; })();
}));

/* ■ 297_bufpop
 * 說明    : ・點血條／名字一帶（頭像以外）→ 浮窗列出：茶點（食／飲）、道具效果（256）、戰鬥中的短暫增益（G.BUFF）。
 *           ・浮窗開著時，點任何地方＝關閉（這一下不會變成攻擊或移動）；頭像仍是開選單。
 * 依賴    : 04_ui（UI.draw、HUD2.tap 掛點）、101_shop2（SHOP2.TEA、rpg.food）、256_items（ITEMS.buf／IT）、15_skill（G.BUFF）
 */
G.MOD(2780, '297_bufpop', (function () {
  'use strict';
  const ctx = G.ctx, P = { on: false, box: null };
  const xy = () => ({ x0: 10 + Math.min(G.SAFE.l, 6), y0: 12 + G.SAFE.t });
  const inR = (p, r) => r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  const tkl = () => !!(G.TK && G.TK.LIVE && G.TK.LIVE.on);
  const hpR = () => { const { x0, y0 } = xy(), t = !tkl() && G.SUMI && G.SUMI.top; return { x: x0 + 50, y: y0 - 4, w: 230, h: t ? t + 14 - y0 : 50 }; };   /* 含血條下面那排圖示 */
  const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const BN = { atk: '攻擊', aspd: '出手速度', dr: '受到傷害降低', spd: '移動速度', mspd: '移動速度', crit: '會心率', ls: '吸血', armor: '防禦', cdr: '冷卻縮減', critD: '會心傷害', regen: '回復', armorP: '防禦' };
  function rows() { const L = [], d = G.RPG && G.RPG.d && G.RPG.d(); if (!d) return L; const now = Date.now(), T = (G.SHOP2 && G.SHOP2.TEA) || [], used = new Set();
    for (const k in d.food || {}) { const f = d.food[k], t = T.find(o => o.k === k); if (!f || !t || f[2] <= now) continue; used.add(f[0]);
      L.push([(t.c === 'food' ? '［食］' : '［飲］') + t.n, G.SHOP2.txt ? G.SHOP2.txt(t) : '', (f[2] - now) / 1000, 'S6_5']); }
    const I = G.ITEMS; if (I && I.buf && I.IT) { const b = I.buf(); for (const e in b) { const o = b[e]; if (!o || !(o.t > 0) || !I.IT[o.id]) continue; const it = I.IT[o.id]; L.push([it.n, String(it.d).replace(/，\d+ 分鐘.*$|、?\d+ 分鐘$/, ''), o.t / 60, G.STFX2 && G.STFX2.IIC[e]]); } }
    const B = G.BUFF, pc = v => (Math.round(v * (v < 1 ? 100 : 1) * 10) / 10); if (B) for (const k in B.t) { if (!BN[k] && k !== 'nextCrit') continue;   /* r3.636.0：每個來源各列一行（增益改成分來源計時、總和生效） */
      for (const q of (B.list ? B.list(k) : [{ v: B.v[k], t: B.t[k] }])) { if (!(q.t > 0) || String(q.src || '').startsWith('tea:')) continue;
        const nm = k === 'armor' ? '霸體（不被打斷）' : k === 'nextCrit' ? (q.v >= 100 ? '下一擊必會心' : '下一擊會心率 +' + pc(q.v) + '%') : BN[k] + (q.v ? ' +' + pc(q.v) + '%' : ''); const bi = G.STFX2 && G.STFX2.BIC.find(z => z[0] === k); L.push(['戰鬥增益', nm, q.t / 60, bi && bi[1]]); } }
    if (G.STFX2 && G.STFX2.heroDeb) G.STFX2.heroDeb().reverse().forEach(o => L.unshift(['減益・' + o.n, o.d, o.t / 60, o.ic, 1]));   /* 減益排最前面 */   /* r3.637.0：主角減益 */
    { const D = L.filter(r => r[4]), Bt = L.filter(r => !r[4] && r[0] === '戰鬥增益').sort((a, b) => a[2] - b[2]), O = L.filter(r => !r[4] && r[0] !== '戰鬥增益'); return D.concat(Bt, O); }   /* 減益 → 時間短的戰鬥增益 → 茶點、道具 */
  }
  const alone = r => r[0] === '戰鬥增益' || !r[1], main = r => String(alone(r) ? r[1] || r[0] : r[0]).replace(/^減益・/, '');   /* 戰鬥增益只寫效果；道具、茶食、減益寫名字＋效果 */
  const wide = L => { let m = 0; const f = G.FS(); for (const r of L) { ctx.font = `900 ${14 * f}px ${G.FONT_S}`; m = Math.max(m, ctx.measureText(main(r)).width); if (!alone(r)) { ctx.font = `700 ${10.5 * f}px ${G.FONT_S}`; m = Math.max(m, ctx.measureText(r[1]).width); } } return m + 59 + 48 * f; };
  function draw() { if (!P.on) return; if (G.mode !== 'play' || G.MENU.open || G.DLG.active()) { P.on = false; return; }
    const { x0, y0 } = xy(), L = rows(), fs = G.FS ? G.FS() : 1, rh = 29 * fs, tk = tkl() || !(G.SUMI && G.SUMI.top && G.UI.HPB), HB = G.UI.HPB, w = Math.min(G.LW * 0.45, Math.max(tk ? 190 : HB.bw + 24, wide(L))), full = 31 * fs + Math.max(1, L.length) * rh + 6, x = tk ? x0 + 50 : HB.bx - 12, y = tk ? y0 + 50 : G.SUMI.top + 3, h = Math.min(full, G.LH - y - 14 - G.SAFE.b);
    P.max = Math.max(0, full - h); P.sc = Math.max(0, Math.min(P.max, P.sc || 0));   /* 超過畫面可捲動 */
    ctx.save(); G.SUMI.block(x - 5, y - 4, w + 10, h + 8);
    G.txt('增益・減益', x + 12, y + 16 * fs, 14, '#E8BB60', 'left', G.FONT_S, 900); ctx.fillStyle = 'rgba(232,187,96,.35)'; ctx.fillRect(x + 10, y + 28 * fs, w - 20, 1);
    ctx.save(); ctx.beginPath(); ctx.rect(x + 2, y + 29 * fs, w - 4, h - 29 * fs - 3); ctx.clip();
    if (!L.length) G.txt('目前沒有效果', x + w / 2, y + 31 * fs + rh / 2, 12, '#CDBFA2', 'center', G.FONT_S, 700);
    L.forEach((r, i) => { const yy = y + 31 * fs + i * rh - P.sc; if (yy > y + h || yy + rh < y + 26 * fs) return; const bad = r[4], lab = alone(r) ? '' : r[1]; if (bad) G.SUMI.one('red', x + 5, yy + 1.5, w - 10, rh - 4, 12); else if (i) { ctx.fillStyle = 'rgba(255,240,208,.12)'; ctx.fillRect(x + 12, yy - 1, w - 24, 1); }
      const ix = r[3] && G.STFX_V2 && G.STFX2 && G.STFX2.on() ? (G.STFX2.icon(r[3], x + 14, yy + (rh - 2) / 2 - 11, 22, r[4], 0), 31) : 0;
      G.txt(main(r), x + 14 + ix, yy + rh * (lab ? .32 : .49), 14, '#FFF0D0', 'left', G.FONT_S, 900); if (lab) G.txt(lab, x + 14 + ix, yy + rh * .74, 10.5, bad ? '#F6D2C0' : '#CDBFA2', 'left', G.FONT_S, 700);
      G.txt(mmss(r[2]), x + w - 14, yy + rh * .49, 14, bad ? '#FFF0D0' : r[2] < 10 ? '#FF8A6A' : '#E8BB60', 'right', G.FONT_S, 900); });
    ctx.restore();
    if (P.max > 0) { const th = h - 29 * fs - 8, bh = Math.max(16, th * h / full), by = y + 29 * fs + 4 + (th - bh) * P.sc / P.max; ctx.fillStyle = 'rgba(232,187,96,.6)'; G.rr(x + w - 5, by, 3, bh, 1.5); ctx.fill(); }   /* 捲軸 */
    ctx.restore(); P.box = { x, y, w, h }; }
  (function hk(n) { n = n || 0; const U = G.UI, HD = G.HUD2; if (!U || !U.draw || !HD || !HD.tap) { if (n < 300) setTimeout(() => hk(n + 1), 100); return; }
    const d0 = U.draw.bind(U); U.draw = function () { d0(); try { draw(); } catch (e) { console.warn('bufpop', e); } };
    const kp = p => { const K = G.TK && G.TK.KZ; return !!(p && K && K.on && (K.portR || []).some(r => inR(p, r))); };   /* r3.824：天下爭霸合戰的武將頭像區不開增益面板 */
    const t0 = HD.tap.bind(HD); HD.tap = function (p) { if (P.on) { if (p && inR(p, P.box) && P.max > 0) { P.dr = { y: p.y, s: P.sc || 0, mv: 0 }; return true; } P.on = false; return true; }   /* 開著：框內可拖動捲動（沒拖動＝點一下關閉）；框外點一下關掉 */
      if (G.mode === 'play' && !G.MENU.open && p && inR(p, hpR()) && !kp(p)) { P.on = true; P.sc = 0; return true; } return t0(p); }; })();
  { const toL = e => { const r = G.cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * G.LW, y: (e.clientY - r.top) / r.height * G.LH }; };
    window.addEventListener('pointermove', e => { const d = P.dr; if (!d || !P.on) return; const y = toL(e).y; d.mv = Math.max(d.mv, Math.abs(y - d.y)); P.sc = Math.max(0, Math.min(P.max || 0, d.s - (y - d.y))); });
    const up = () => { if (P.dr) { if (P.dr.mv < 6) P.on = false; P.dr = null; } }; window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    G.cv && G.cv.addEventListener('wheel', e => { if (!P.on || !(P.max > 0)) return; e.preventDefault(); P.sc = Math.max(0, Math.min(P.max, (P.sc || 0) + e.deltaY * G.LH / innerHeight)); }, { passive: false }); }
  /* 換圖時 G.BUFF 會清空 → 把還沒到期的茶點效果補回去 */
  (function he(n) { n = n || 0; const SC = G.SC; if (!SC || !SC.enter) { if (n < 200) setTimeout(() => he(n + 1), 100); return; } const e0 = SC.enter;
    SC.enter = function () { const r = e0.apply(this, arguments); try { const d = G.RPG.d(), now = Date.now(); for (const k in d.food || {}) { const f = d.food[k]; if (f && f[2] > now && G.BUFF) { const T = ((G.SHOP2 && G.SHOP2.TEA) || []).find(o => o.k === k); G.BUFF.add(f[0], f[1], Math.round((f[2] - now) / 1000 * 60), 'tea:' + (T ? T.c : k)); } } } catch (x) {} P.on = false; return r; }; })();
  G.BUFPOP = P;
}));
