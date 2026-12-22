/* ==========================================================================
 * 神諭之地 重製版 — 04_ui.js
 * Version : r3.828.0  (2026-12-22)　劇情模式水墨：頭目血條全部統一（本傳、外傳、終章、野外頭目、劍豪、龍篇），任務條、提示字、路人說話泡泡換新；修正外傳與終章頭目血條誤用多隻頭目的小字版；窄螢幕血條不再被小地圖蓋住
 * 舊版    : r3.827.0  (2026-12-22)　對話記錄、首頁回憶共用選單的捲動與點擊；合戰結算頁蓋住底下按鍵
 * 舊版    : r3.825.0  (2026-12-21)　天下合戰：拿掉劇情模式介面、城門不變形、補兵輪替修正、雙方援兵、電腦守城與徵兵、戰報細節、調任武將、介面修正
 * 舊版    : r3.818.0  (2026-12-21)　武將差事下回合回報（大成功／一般、出發與回報對話）、建設監工、武將成長與等級特性、修練所、同時施工與建築分類、天下爭霸戰鬥數值；r3.825 天下合戰拿掉本傳左上面板與頭目血條
 * 舊版    : r3.817.0  (2026-12-20)　天下爭霸戰鬥改用本傳引擎：攻城守城、探索試煉、出征武將全上場、自動作戰、倒下重整、野戰限時
 * 舊版    : r3.814.0  (2026-12-19)　天下爭霸：親自操作要讀按住的鍵（鍵盤狀態也記進 G.IN.keys）；合戰判斷改用 G.KZA()（含天下爭霸 431）；r3.817.0：天下爭霸操作別的武將＝左上顯示該武將、按鍵換成他的招式
 * 變更    : r3.10.0 點擊先判斷夥伴頭像（49_party）。
 * 變更    : r3.6.0 主線指引箭頭在右側時不低於畫面 36%（避免壓到技能鍵）。
 * 變更    : r3.4.0 右上「選單」下方加「藥」快捷鍵（21_shop）。
 * 變更    : r3.0.4 按鍵 9 顆：斬（普攻）／招式×3（組合技，內圈）／技×2／身法×2／奧義（外圈）；鍵盤 J 斬・1 2 3 招式・U I 技・K L 身法・O 奧義。
 * 變更    : r3.0.0 技A／技B／奧義按鍵改讀目前武器的技能欄與冷卻（13_weapons）；連段顯示依武器段數；選單開關。
 * 變更    : r2.1.0 記錄最後操作時間 G.IN.lastAct（夥伴待機閒聊用）；繪製夥伴對話泡泡。
 * 變更    : r2.0.0 按鍵改環狀排列（斬／閃／突／技A／技B／奧義），技能冷卻與「氣」顯示；
 *           互動指引：大型「談・名字」按鈕、畫面外目標方向箭頭（含距離）；舊暫停選單改由 08_menu 新選單取代；
 *           HUD 加等級、經驗條、氣量表；字體大小由 G.FS() 統一縮放。
 * 說明    : 輸入與介面——浮動搖桿（左半屏）、多點觸控按鍵、鍵盤、HUD、提示（toast／banner）。
 * ========================================================================== */
'use strict';
G.IN = { mx: 0, my: 0, stick: null, keys: new Set(), atk: false, c1: false, c2: false, c3: false, skA: false, skB: false, m1: false, m2: false, ult: false, es: false };
(function () {
  const ctx = G.ctx, cv = G.cv, B = {}, ptr = new Map(), IN = G.IN, C = G.C;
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
      B.talk = { x: R - 160, y: Bt - 300, w: 150, h: 32 };   // r3.27.0：縮小上移，不壓技能鍵
      B.menu = { x: R - 58, y: T, w: 58, h: 30 };
      B.zoom = { x: R - 136, y: T, w: 70, h: 30 };
      B.potion = { x: B.m2.x - 54, y: Math.min(B.m2.y + 6, Bt - 24), r: 22 };   /* r3.761.0：藥、羽排在瞬步左邊，不超出畫面下緣 */
      B.feather = { x: B.potion.x - 50, y: B.potion.y, r: 22 };   /* r3.110.0：鎌鼬之羽（138_feather） */   // r3.24.0：與「閃」同大小、同高度   // r3.19.3：藥鍵改圓形，放在「閃」左邊
    },
    /* r3.145.0：訊息排隊——同一時間 1 個橫幅＋1 個提示；後來的排隊（同文字不重複），排隊中顯示時間縮短 */
    bq: [], tq: [],
    toast(t, act) { const c = this.tst, T = act ? 200 : 110; if (!c || c.t < 30) { this.tst = { text: t, t: T, act }; return; } if (c.text === t) { c.t = Math.max(c.t, 80); return; }   // r3.146.0：act＝提示上的「前往」
      if (!this.tq.some(q => q.text === t)) { this.tq.push({ text: t, act }); if (this.tq.length > 3) this.tq.shift(); } if (c.t > 70) c.t = 70; },
    banner(t, sub) { const c = this.ban; if (G.DLG && G.DLG.active()) { if (!this.bq.some(b => b.text === t)) this.bq.push({ text: t, sub }); return; }   // r3.146.0：對話中跳的橫幅，等對話結束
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
    if (G.DLG.active()) { G.DLG.tap(p); return; }
    if (G.mode !== 'play') return;
    if (G.MENU.open) { G.MENU.down(p); return; }
    if (((G.KASSEN && (G.KASSEN.menu || G.KASSEN.resD)) || (G.TK && G.TK.KZ && G.TK.KZ.menu)) && G.PARTY) { IN.stick = null; G.PARTY.tap(p); return; }   /* r3.265.0：軍備浮層開著時，觸控只給浮層（原本選單鍵、小地圖、任務列會先接到＝點穿） */
    if (B.toast && UI.tst && UI.tst.act && hit(p, B.toast)) { const a = UI.tst.act; UI.tst = null; IN.stick = null; a(); return; }   // r3.146.0
    if (G.HUD2 && G.HUD2.tap && G.HUD2.tap(p)) { IN.stick = null; return; }   // r3.168.0：右上面板
    if (hit(p, B.menu)) { G.MENU.show(); IN.stick = null; return; }
    if (G.MMAP && G.MMAP.box && hit(p, G.MMAP.box)) { IN.stick = null; G.ROUTE.atlas(); return; }   // r3.153.0：小地圖→行旅繪圖
    if (B.wev && hit(p, B.wev)) { IN.stick = null; if (G.EV && G.EV.goWorld) G.EV.goWorld(); else if (G.ROUTE && G.ROUTE.atlas) G.ROUTE.atlas(); return; }   // r3.19.2：世界事件提醒
    const tkL = G.TK && G.TK.LIVE && G.TK.LIVE.on;
    if (!tkL && G.SHOP && hit(p, B.potion)) { G.SHOP.quick(); return; }
    if (!tkL && G.FEATHER && G.FEATHER.has() && hit(p, B.feather)) { G.FEATHER.use(); return; }
    if (hit(p, B.zoom)) { G.SAVE.data.zoom = (G.SAVE.data.zoom + 1) % 3; G.SAVE.markDirty(); return; }
    if (actNear() && hit(p, B.atk)) { G.STORY.interact(UI.near); return; }   // r3.100.0：斬鍵兼談／查
    if (G.PARTY && G.PARTY.tap(p)) return;   // 夥伴頭像：指令／大連攜
    for (const k of ['atk', 'c1', 'c2', 'c3', 'skA', 'skB', 'm1', 'm2', 'ult', 'es']) if (UI.vis(k) && hit(p, B[k])) {   /* r3.402.0：沒學會／沒設定的鍵隱藏，也點不到 */ IN[k] = true; ptr.set(e.pointerId, k); return; }
    if (p.x < G.LW * 0.55 && !IN.stick) { IN.stick = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y }; ptr.set(e.pointerId, 'stick'); }
  }, { passive: false });
  window.addEventListener('pointermove', e => { if (G.mode === 'tenka') { G.TK.move(toL(e), e.pointerId); return; } if (paged()) { G.MENU.move(toL(e)); return; }
    const s = IN.stick; if (!s || s.id !== e.pointerId) return; const p = toL(e), dx = p.x - s.ox, dy = p.y - s.oy, d = Math.hypot(dx, dy), R = 46;
    if (d > R) { s.ox = p.x - dx / d * R; s.oy = p.y - dy / d * R; } s.x = p.x; s.y = p.y; }, { passive: false });
  const up = e => { if (G.mode === 'tenka') { G.TK.up(toL(e), e.pointerId); return; } if (paged()) G.MENU.up(toL(e)); if (IN.stick && IN.stick.id === e.pointerId) IN.stick = null; ptr.delete(e.pointerId); };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { if (G.mode === 'tenka') { e.preventDefault(); G.TK.wheel(toL(e), e.deltaY * G.LH / innerHeight); return; } if (paged()) { e.preventDefault(); G.MENU.wheel(toL(e), e.deltaY * G.LH / innerHeight); } }, { passive: false });
  window.addEventListener('blur', () => { IN.stick = null; IN.keys.clear(); ptr.clear(); });
  window.addEventListener('keydown', e => { const k = e.key.toLowerCase(); IN.lastAct = G.t; if (G.mode === 'tenka') { IN.keys.add(k); G.TK.key(k); return; }   /* r3.814.0：天下爭霸親自操作要知道按住哪些鍵 */ if (e.repeat && 'jkluioe 123'.includes(k)) return; IN.keys.add(k);
    const play = G.mode === 'play' && !G.DLG.active();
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
  /* r3.100.0：附近有可對話／調查的對象、且身邊沒有敵人時，「斬」鍵改成「談／查」 */
  const actNear = () => { const n = UI.near; if (!n) return null; const H = G.H, R = G.HERO_H * 3; for (const e of G.E) if (e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && Math.hypot(e.x - H.x, (e.y - H.y) * 1.4) < R) return null; return n; };
  UI.actNear = actNear;
  /* r3.154.0：冷卻改成環狀——按鈕淡暗＋外圈金環隨時間補滿；冷卻結束閃一下 */
  const CDP = {}, CDF = {};
  function cdRing(b, k, cd, dim) { const was = CDP[k] || 0; CDP[k] = cd; if (was > 0.02 && cd <= 0 && !dim) CDF[k] = G.t;
    if (cd > 0) { ctx.fillStyle = dim ? 'rgba(8,5,8,.55)' : 'rgba(8,5,8,.38)'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 3, 0, 6.283); ctx.fill();
      if (!dim) { ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 1, 0, 6.283); ctx.stroke();
        ctx.strokeStyle = '#f3d98a'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 1, -1.5708, -1.5708 + 6.283 * (1 - cd)); ctx.stroke(); ctx.lineCap = 'butt'; } }
    const ft = CDF[k] !== undefined ? G.t - CDF[k] : 99; if (ft < 18) { const a = 1 - ft / 18; ctx.strokeStyle = `rgba(255,236,170,${a})`; ctx.lineWidth = 2 + 4 * a; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 2 + ft * 0.5, 0, 6.283); ctx.stroke(); } }
  function round(b, k, big, cd, sub, glow, dim, ic) { const on = [...ptr.values()].includes(k); if (dim) cd = Math.max(cd, 0.0001);
    ctx.fillStyle = on ? 'rgba(120,40,30,.75)' : 'rgba(18,12,14,.55)'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.283); ctx.fill();
    ctx.strokeStyle = glow ? `rgba(255,190,215,${0.6 + 0.4 * Math.sin(G.t * 0.2)})` : 'rgba(227,194,122,.85)'; ctx.lineWidth = big || glow ? 2.2 : 1.5; ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 3, 0, 6.283); ctx.stroke();
    if (ic && G.drawIcon) { ctx.save(); ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 4, 0, 6.283); ctx.clip(); const okI = G.drawIcon(ic, b.x - b.r + 4, b.y - b.r + 4, (b.r - 4) * 2, dim ? 0.35 : 0.95);
      ctx.restore(); cdRing(b, k, cd, dim); if (okI) { if (sub) { ctx.fillStyle = 'rgba(10,7,9,.7)'; G.rr(b.x - 19, b.y + b.r - 9, 38, 12, 4); ctx.fill(); G.txt(sub, b.x, b.y + b.r - 3, 8, cd > 0 ? C.dim : C.gold, 'center', G.FONT, 700); } return; } }   // 有圖示：圖示＋下方名稱
    if (!ic || !G.drawIcon) cdRing(b, k, cd, dim);
    G.txt(b.label, b.x, b.y + (sub ? -4 : 1), big ? 26 : 16, cd > 0 ? C.dim : C.ink, 'center', G.FONT_S, 900);
    if (sub) G.txt(sub, b.x, b.y + 11, 8, cd > 0 ? C.dim : C.gold, 'center', G.FONT, 700); }
  function bar(x, y, w, h, v, c1, c2) { ctx.fillStyle = 'rgba(12,8,10,.72)'; G.rr(x - 1, y - 1, w + 2, h + 2, (h + 2) / 2); ctx.fill();
    const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; G.rr(x, y, Math.max(0.01, w * Math.max(0, Math.min(1, v))), h, h / 2); ctx.fill(); }
  /* 畫面外目標：邊緣箭頭＋名稱＋距離 */
  function drawGuide() {
    const tg = G.STORY.target(); if (!tg) return;
    const p = G.SC.toScreen(tg.x, tg.y - G.HERO_H * 0.6), m = 34, top = 86 + G.SAFE.t; let bot = G.LH * 0.58;   // 下緣讓給按鍵區，箭頭不壓按鈕
    const inside = p.x > m && p.x < G.LW - m && p.y > top && p.y < bot;
    if (inside) return;
    const cx = G.LW / 2, cy = G.LH / 2, dx = p.x - cx, dy = p.y - cy;
    const k = Math.min((G.LW / 2 - m) / Math.abs(dx || 1e-3), ((dy < 0 ? cy - top : bot - cy)) / Math.abs(dy || 1e-3));
    const MB = G.MMAP && G.MMAP.box, ax = cx + dx * k, ay0 = dx > 0 ? Math.min(cy + dy * k, G.LH * 0.28) : cy + dy * k, ay = MB && ax > MB.x - 40 && ay0 < MB.y + MB.h + 14 ? MB.y + MB.h + 14 : ay0 /* r3.153.0：不壓小地圖 */, an = Math.atan2(dy, dx), pulse = 0.75 + 0.25 * Math.sin(G.t * 0.15);
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(an); ctx.globalAlpha = pulse;
    ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-6, -11); ctx.lineTo(-1, 0); ctx.lineTo(-6, 11); ctx.closePath(); ctx.fill(); ctx.restore();
    if (G.HUD2) return;   // r3.168.0：只留箭頭，名稱距離改在右上面板
    const dist = Math.round(Math.hypot(tg.x - G.H.x, tg.y - G.H.y) / 10), lab = tg.label + '・' + dist + 'm';
    ctx.font = `700 ${10 * G.FS()}px ${G.FONT}`; const w = ctx.measureText(lab).width + 14, lx = Math.max(8, Math.min(G.LW - w - 8, ax - Math.cos(an) * 34 - w / 2)), ly = Math.max(top - 4, Math.min(bot - 10, ay - Math.sin(an) * 30 - 10)), lx2 = ly < 262 + G.SAFE.t ? Math.max(lx, 158 + (G.SAFE.l || 0)) : lx;   /* r3.21.0：避開夥伴頭像 */
    ctx.fillStyle = 'rgba(12,8,10,.5)'; G.rr(lx2, ly + 2, w, 18, 9); ctx.fill(); G.txt(lab, lx2 + w / 2, ly + 11.5, 10, '#f3d98a', 'center', G.FONT, 700);
  }
  UI.draw = function () {
    const H = G.H, rd = G.RPG.d(), x0 = 10 + Math.min(G.SAFE.l, 6), y0 = 12 + G.SAFE.t;
    /* r3.761.0：左上照介面改版：深色面板包住頭像、名字＋血量一列、生命條（剛損失的血淺橘色）、氣力條等寬；經驗條移到畫面最下緣；區域等級移到右上面板下方 */
    const PH = (G.TK && G.TK.KZ && G.TK.KZ.pos && G.TK.KZ.plate && G.TK.KZ.plate()) || H;   /* 天下爭霸：操作別的武將時，左上顯示那位武將 */
    const tkl = !!(G.TK && G.TK.LIVE && G.TK.LIVE.on);   /* r3.825：天下爭霸合戰不畫本傳左上面板（等級、氣、經驗），改由 431 的我方武將列 */
    const sumi = UI._sumi = !tkl && G.SUMI && G.SUMI.hero, PR = UI.PR = tkl ? 8 + Math.min(G.SAFE.l, 6) : sumi ? G.SUMI.right() : 8 + Math.min(G.SAFE.l, 6) + 288, low = PH.hp < PH.hpMax * 0.3, full = rd.qi >= 100, FS = G.FS();
    if (low) { const a = 0.11 + 0.05 * Math.sin(G.t * 0.12), g = ctx.createRadialGradient(G.LW / 2, G.LH / 2, G.LH * 0.35, G.LW / 2, G.LH / 2, G.LW * 0.62);   /* 危急：畫面四周淡紅 */
      g.addColorStop(0, 'rgba(200,30,20,0)'); g.addColorStop(1, `rgba(200,30,20,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, G.LW, G.LH); }
    let mbox = null; if (sumi) mbox = G.SUMI.hero(PH, rd, low, full);   /* r3.827.0：水墨左上狀態（437） */
    else if (!tkl) { const px = x0 - 3, py = y0 - 5, pw = PR - px, ph = 60, cx = px + 31, cy = py + 30, cr = 26;
      ctx.fillStyle = 'rgba(14,16,20,.88)'; G.rr(px, py, pw, ph, 12); ctx.fill(); ctx.strokeStyle = 'rgba(243,217,138,.28)'; ctx.lineWidth = 1; G.rr(px + .5, py + .5, pw - 1, ph - 1, 12); ctx.stroke();
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, cr, 0, 6.283); ctx.fillStyle = '#1a1418'; ctx.fill(); ctx.clip(); if (PH.port) PH.port(cx - cr, cy - cr, cr * 2); else { const im = G.IMG.face_soma, w = im.width || 128, h = im.height || 128; ctx.drawImage(im, w * 0.27, h * 0.1, w * 0.62, h * 0.62, cx - cr, cy - cr, cr * 2, cr * 2); } ctx.restore();
      ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, cr + .5, 0, 6.283); ctx.stroke();
      ctx.fillStyle = 'rgba(12,8,10,.92)'; G.rr(cx - 17, cy + cr - 6, 34, 14, 7); ctx.fill(); ctx.strokeStyle = 'rgba(243,217,138,.6)'; ctx.lineWidth = 1; G.rr(cx - 17, cy + cr - 6, 34, 14, 7); ctx.stroke();
      G.txt(rd.pk ? '巔' + rd.pk : 'Lv ' + rd.lv, cx, cy + cr + 1, 9, rd.pk ? '#ffb27a' : C.gold, 'center', G.FONT, 900);
      const bx = px + 72, bw = pw - 72 - 36, by = py + 26, bh = 10, qy = by + bh + 6, qh = 7; UI.HPB = { bx, bw, by, qy, qh, py, ph };
      G.txt(PH.nm || '蒼真', bx, py + 15, 13, C.ink, 'left', G.FONT_S, 900);
      G.txt(Math.ceil(PH.hp).toLocaleString() + ' / ' + PH.hpMax.toLocaleString(), bx + bw, py + 15, 11, low ? '#ff8a7a' : C.ink, 'right', G.FONT, 800);
      const L = UI._loss || (UI._loss = { hp: PH.hp, last: PH.hp, t: 0 }); if (PH.hp > L.last || L.last == null) L.hp = PH.hp; else if (PH.hp < L.last) L.t = G.t + 48; if (G.t > L.t) L.hp += (PH.hp - L.hp) * 0.15; if (L.hp < PH.hp) L.hp = PH.hp; L.last = PH.hp;
      ctx.fillStyle = 'rgba(0,0,0,.6)'; G.rr(bx, by, bw, bh, 5); ctx.fill();
      ctx.fillStyle = '#e8a46a'; G.rr(bx, by, bw * Math.max(0, Math.min(1, L.hp / PH.hpMax)), bh, 5); ctx.fill();
      const hg = ctx.createLinearGradient(bx, 0, bx + bw, 0); hg.addColorStop(0, '#c0392b'); hg.addColorStop(1, low ? '#ff7a50' : '#e8684a');
      ctx.fillStyle = hg; G.rr(bx, by, bw * Math.max(0, Math.min(1, PH.hp / PH.hpMax)), bh, 5); ctx.fill();
      ctx.fillStyle = 'rgba(14,16,20,.75)'; for (let i = 1; i < 4; i++) ctx.fillRect(bx + bw * i / 4 - 1, by, 2, bh);
      if (low) G.txt('危急', bx + bw + 5, by + 5, 10, '#ff8a7a', 'left', G.FONT, 900);
      ctx.fillStyle = 'rgba(0,0,0,.6)'; G.rr(bx, qy, bw, qh, 3.5); ctx.fill();
      const qg = ctx.createLinearGradient(bx, 0, bx + bw, 0); qg.addColorStop(0, '#1e9a9a'); qg.addColorStop(1, full ? '#a8fff4' : '#62e0d8');
      ctx.fillStyle = qg; G.rr(bx, qy, bw * Math.min(1, rd.qi / 100), qh, 3.5); ctx.fill();
      ctx.fillStyle = 'rgba(14,16,20,.6)'; for (let i = 1; i < 4; i++) ctx.fillRect(bx + bw * i / 4 - 1, qy, 2, qh);
      G.txt(full ? '氣滿' : '氣 ' + Math.floor(rd.qi), bx + bw + 5, qy + 3.5, 10, full ? '#a8fff4' : '#62e0d8', 'left', G.FONT, 900); }
    if (!tkl) { const eh = 3, ey = G.LH - eh - G.SAFE.b; ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, ey, G.LW, eh); ctx.fillStyle = '#d8b25a'; ctx.fillRect(0, ey, G.LW * Math.max(0, Math.min(1, rd.exp / G.RPG.needNow())), eh); }   /* 經驗條：畫面最下緣 */
    { const d = G.SC.def || {}, df = G.SAVE.data.diff, safe = (d.safe || d.town) && !(G.TRAIN && G.TRAIN.on) && !G.E.some(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train);   /* r3.430.0：有敵人就不顯示安全區（外傳 E03～E05 戰線） */   // r3.19.1：地圖等級與難度
      /* r3.296.0：合戰有自己的上方戰況列，不再顯示區域等級；副本難度蓋過全遊戲難度（不再「普通＋普通」）；頭目戰中不顯示「安全區」 */
      const gd = G.GDIFF ? G.GDIFF.cur() : null, war = G.EV && G.EV.cur && G.EV.cur.war ? G.EV.cur : (G.KZA() && G.KZA().c && G.KZA().c.id === G.SC.id ? G.KZA().c : null), inBoss = !!(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done), dn = df ? df : gd,
        tag = war ? '' : G.TRAIN && G.TRAIN.on ? G.TRAIN.tag() : safe ? (inBoss ? '' : '安全區') : '區域 Lv ' + (G.RGWAR && G.RGWAR.on && G.RGWAR.on() ? G.RGWAR.W().lv : war && war.lv ? war.lv : G.FOEAI ? G.FOEAI.lvOf() : (d.lv || 1)) + '　難度 ' + (dn ? dn.n : '普通');
      if (tag) {   /* r3.761.0：移到右上面板下方（沒有右上面板時放右上角） */ ctx.font = `700 ${10 * FS}px ${G.FONT}`; const tw2 = ctx.measureText(tag).width + 16, ty = (G.HUD2 && G.HUD2.bot ? G.HUD2.bot : 10 + G.SAFE.t + 32) + 4, ub = B.ult, tx = Math.min(G.LW - 10 - G.SAFE.r - tw2, ub && UI.vis('ult') && ty + 19 > ub.y - ub.r ? ub.x - ub.r - 8 - tw2 : 9999);   /* r3.827.0：碰到奧義鍵就往左讓 */
        ctx.fillStyle = 'rgba(14,16,20,.82)'; G.rr(tx, ty, tw2, 17, 8.5); ctx.fill(); ctx.strokeStyle = 'rgba(243,217,138,.3)'; ctx.lineWidth = 1; G.rr(tx + .5, ty + .5, tw2 - 1, 16, 8); ctx.stroke();
        G.txt(tag, tx + tw2 / 2, ty + 9, 10, safe ? '#8fd38f' : df ? df.c : gd && gd.n !== '普通' ? gd.c : C.sub, 'center', G.FONT, 700); } }
    const obj = G.HUD2 ? null : G.STORY.objective();   // r3.168.0：任務改在右上面板
    if (obj) { ctx.font = `700 ${12 * G.FS()}px ${G.FONT}`; const mw = B.zoom.x - 8 - (PR + 8) - 30; let ob = obj; while (ob.length > 6 && ctx.measureText(ob).width > mw) ob = ob.slice(0, -2) + '…';   /* r3.21.0：太長截斷，不壓血條 */
      const obj2 = ob, ow = ctx.measureText(ob).width + 30, ox = Math.min(B.zoom.x - ow - 8, Math.max((G.LW - ow) / 2, PR + 8));
      ctx.fillStyle = 'rgba(12,8,10,.6)'; G.rr(ox, y0 + 3, ow, 26, 13); ctx.fill(); ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(ox + 12, y0 + 11); ctx.lineTo(ox + 16, y0 + 16); ctx.lineTo(ox + 12, y0 + 21); ctx.lineTo(ox + 8, y0 + 16); ctx.fill();
      G.txt(obj2, ox + 21, y0 + 16, 12, C.ink); }
    if (!G.HUD2) { pill(B.zoom, '視角：' + G.ZOOMS[G.SAVE.data.zoom].n); pill(B.menu, '☰ 選單'); }
    else if (mbox) B.menu = mbox;   /* r3.827.0：點半身像開選單，☰ 由 437 畫 */
    else { B.menu = tkl ? { x: x0 - 4, y: y0 - 6, w: 30, h: 30 } : { x: x0 - 4, y: y0 - 6, w: 66, h: 62 }; const bx = tkl ? x0 + 9 : x0 + 50, by = tkl ? y0 + 7 : y0 + 3;   /* r3.825：天下合戰＝左上角獨立小鈕，不蓋住武將頭像 */ ctx.fillStyle = 'rgba(12,8,10,.88)'; ctx.beginPath(); ctx.arc(bx, by, 8, 0, 6.283); ctx.fill(); ctx.strokeStyle = C.gold; ctx.lineWidth = 1; ctx.stroke();   // r3.168.0：點頭像開選單（右上角小☰）
      ctx.fillStyle = C.gold; for (let i = -1; i <= 1; i++) ctx.fillRect(bx - 4, by + i * 2.6 - 0.6, 8, 1.3); } if (!(G.TK && G.TK.LIVE && G.TK.LIVE.on)) { if (G.SHOP) G.SHOP.hud(B.potion); if (G.FEATHER) G.FEATHER.hud(B.feather); }   /* 天下爭霸合戰：不出本傳的回復藥、羽毛 */
    drawGuide();
    if (IN.stick) { const s = IN.stick; ctx.strokeStyle = 'rgba(243,232,210,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.ox, s.oy, 46, 0, 6.283); ctx.stroke();
      ctx.fillStyle = 'rgba(243,232,210,.32)'; ctx.beginPath(); ctx.arc(s.x, s.y, 20, 0, 6.283); ctx.fill(); }
    else if (G.playT < 60 * 30 && !(G.TK && G.TK.LIVE && G.TK.LIVE.on)) G.txt('左側滑動移動', 18 + G.SAFE.l, G.LH - 20 - G.SAFE.b, 11, C.dim, 'left', G.FONT, 500);
    const W = G.WPN, wp = W.cur(), sl = W.slots(), n2 = t => t ? t.slice(0, 2) : '';
    const cdOf = (k, tot) => tot ? Math.min(1, (H.cd[k] || 0) / tot) : 0;
    const pz = G.TK && G.TK.KZ && G.TK.KZ.pos;   /* 天下爭霸：操作別的武將中 */
    if (!pz) { const an = actNear(); B.atk.label = an ? (an.kind === 'look' ? '查' : '談') : G.BEAST && G.BEAST.on() ? '爪' : '斬'; round(B.atk, 'atk', true, 0, '', !!an);
      if (an) { const lab = (an.kind === 'look' ? '調查・' : '談・') + an.label; ctx.font = `900 ${12 * G.FS()}px ${G.FONT_S}`; const tw = Math.min(220, ctx.measureText(lab).width + 24), bx = (G.LW - tw) / 2, by = G.LH - 40 - G.SAFE.b;   // 畫面下方正中（不壓技能鍵）
        ctx.fillStyle = 'rgba(150,92,36,.92)'; G.rr(bx, by, tw, 24, 12); ctx.fill(); ctx.strokeStyle = '#f3d98a'; ctx.lineWidth = 1.5; G.rr(bx + .75, by + .75, tw - 1.5, 22.5, 11); ctx.stroke(); G.txt(lab, bx + tw / 2, by + 12.5, 12, C.ink, 'center', G.FONT_S, 900); } }
    const bst = (G.BEAST && G.BEAST.on()) || !!pz; if (pz) G.TK.KZ.drawBtns(B, round); else if (bst) G.BEAST.drawBtns(B, round);   /* r3.406.0：魔獸化中招式鍵換成吐息／翼風／俯衝 */
    const T4 = !bst && W.tk4 && W.tk4(); if (T4) ['c1', 'c2', 'c3', 'skA'].forEach(k => { const s = T4[k] && wp.SK[T4[k]]; if (s) round(B[k], k, false, cdOf(s.id, W.cd(s) * 60), n2(s.n), false, false, 'mv:' + s.id); });   /* 天下爭霸：武器原本的 4 個技能 */
    if (!bst && !T4) ['c1', 'c2', 'c3'].forEach((k, i) => { if (!UI.vis(k)) return; const ch = W.chain(i), cs = H.chainSt, seg = cs && cs.k === i && cs.win > 0 && cs.i < 2 && ch[cs.i + 1] ? cs.i + 1 : 0, mv = wp.MV[ch[seg]], ok = mv && W.mvOk(mv), qok = !G.MVQI || rd.qi >= G.MVQI.need(seg, mv);   /* r3.804.0：氣不夠＝按鍵變灰 */
      round(B[k], k, false, seg ? 0 : cdOf('k:' + i, W.chainCd(i)), ok ? n2(mv.n) : '', seg > 0, !ok || !qok, mv && 'mv:' + mv.id);
      const b = B[k]; for (let j = 0; j < 3; j++) { ctx.fillStyle = !ch[j] ? 'rgba(255,255,255,.15)' : j === seg ? '#f3d98a' : 'rgba(243,217,138,.45)'; ctx.beginPath(); ctx.arc(b.x - 8 + j * 8, b.y + b.r + 5, 2.4, 0, 6.283); ctx.fill(); } });   // 3 點＝3 段，亮點＝下一段
    if (!pz) ['m1', 'm2'].forEach((k, i) => { const b = wp.BD[sl.M[i]]; if (!b) return; round(B[k], k, false, b ? cdOf('m:' + b.id, b.cd) : 0, b ? b.n : ''); });
    if (!bst && !T4) ['skA', 'skB'].forEach(k => { const s = wp.SK[sl[k === 'skA' ? 'A' : 'B']], lv = s ? W.lv(s.id) : 0; if (!s || !lv) return; round(B[k], k, false, s ? cdOf(s.id, W.cd(s) * 60) : 0, s ? (lv ? n2(s.n) : n2(s.n)) : '', false, !lv, s && 'mv:' + s.id); });
    if (G.ESK && !bst && !T4) G.ESK.draw(B.es, round);   /* r3.403.0：裝備技鍵 */
    const us = W.ult(), ultOk = us && W.lv(us.id) > 0; if (ultOk && !bst) round(B.ult, 'ult', false, ultOk ? 1 - rd.qi / 100 : 0, ultOk ? n2(us.n) : '', ultOk && rd.qi >= 100, !ultOk, us && 'mv:' + us.id);
    if (ultOk && !bst && rd.qi >= 100) { const b = B.ult, a = 0.6 + 0.4 * Math.sin(G.t * 0.15); ctx.strokeStyle = `rgba(255,214,120,${a})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 4, 0, 6.283); ctx.stroke();   /* r3.761.0：奧義就緒 */
      ctx.fillStyle = 'rgba(12,8,10,.85)'; G.rr(b.x - 26, b.y + b.r + 3, 52, 14, 7); ctx.fill(); G.txt('奧義就緒', b.x, b.y + b.r + 10.5, 9, '#ffd678', 'center', G.FONT, 900); }
    if (false) { const b = B.talk, a = 0.82 + 0.18 * Math.sin(G.t * 0.15), lab = (UI.near.kind === 'look' ? '調查・' : '談・') + UI.near.label;   // r3.100.0：右上互動鈕取消，改用斬鍵
      ctx.font = `900 ${13 * G.FS()}px ${G.FONT_S}`; b.w = Math.min(220, ctx.measureText(lab).width + 30); b.x = G.LW - 16 - G.SAFE.r - b.w;
      ctx.globalAlpha = a; ctx.fillStyle = 'rgba(150,92,36,.92)'; G.rr(b.x, b.y, b.w, b.h, 16); ctx.fill(); ctx.strokeStyle = '#f3d98a'; ctx.lineWidth = 2; G.rr(b.x + 1, b.y + 1, b.w - 2, b.h - 2, 15); ctx.stroke(); ctx.globalAlpha = 1;
      G.txt(lab, b.x + b.w / 2, b.y + b.h / 2 + 1, 13, C.ink, 'center', G.FONT_S, 900); }
    /* r3.204.0：普攻鍵上方不再顯示「一段／二段…」（跟其他按鍵不協調） */
    if (UI.ban && !(G.DLG._endT && G.t - G.DLG._endT < 120)) { const T = UI.ban.t, a = Math.max(0, Math.min(1, T / 20, (170 - T) / 20)); ctx.globalAlpha = a;
      if (G.HUD2 && G.E && G.E.some(e => e.st !== 'dead' && !(e.delay > 0))) {   /* r3.172.0：戰鬥中的橫幅（招式名、提示）縮成上方小牌，不再橫過整個畫面蓋住戰鬥 */
        /* r3.762.0：頭目戰時排在頭目卡下方；r3.828.0：左右讓開狀態列與小地圖，一行放不下就分兩行 */
        const fs = G.FS(), t1 = UI.ban.text, t2 = UI.ban.sub; ctx.font = `900 ${14 * fs}px ${G.FONT_S}`; const w1 = ctx.measureText(t1).width; ctx.font = `700 ${10 * fs}px ${G.FONT}`; const w2 = t2 ? ctx.measureText(t2).width : 0;
        let y = UI.BCARD ? UI.BCARD.bot + 4 : G.SUMI && G.SUMI.low() ? G.SUMI.low() + 2 : y0 - 2, L = (UI.PR || 0) + 8; const R = G.LW - 18 - G.SAFE.r - Math.min(236, G.LW * .27) - 14, cx0 = (L + R) / 2, hud = 78 * fs + G.SAFE.t; if (y >= hud || R - L < 240) { y = Math.max(y, hud + 2); L = 150 * fs + G.SAFE.l; }
        const one = w1 + (w2 ? w2 + 14 : 0) + 28, two = one > R - L && w2, w = Math.min(R - L, two ? Math.max(w1, w2) + 28 : one), h = two ? 24 * fs + 17 * fs : 24, x = Math.max(L, Math.min(R - w, (R - L < 240 || cx0 < L + w / 2 ? (L + R) / 2 : cx0) - w / 2)), ft = (t, z, m, f, b) => { ctx.font = `${b} ${z * fs}px ${f}`; const q = ctx.measureText(t).width; return q > m ? z * m / q : z; };
        UI.banB = y + h; ctx.fillStyle = 'rgba(12,8,10,.78)'; G.rr(x, y, w, h, 12); ctx.fill(); ctx.strokeStyle = 'rgba(227,194,122,.5)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 12); ctx.stroke();
        if (two) { G.txt(t1, x + w / 2, y + 13 * fs, ft(t1, 14, w - 20, G.FONT_S, 900), C.ink, 'center', G.FONT_S, 900); G.txt(t2, x + w / 2, y + 30 * fs, ft(t2, 10, w - 20, G.FONT, 700), C.gold, 'center', G.FONT, 700); }
        else { G.txt(t1, x + 14, y + 12.5, t2 ? 14 : ft(t1, 14, w - 24, G.FONT_S, 900), C.ink, 'left', G.FONT_S, 900); if (t2) G.txt(t2, x + 14 + w1 + 14, y + 13, 10, C.gold, 'left', G.FONT, 700); } ctx.globalAlpha = 1; } else {
      const lo = G.SUMI && G.SUMI.low ? G.SUMI.low() : 0, y = Math.max(G.LH * 0.3, lo ? lo + 32 : 0), gr = ctx.createLinearGradient(0, 0, G.LW, 0); gr.addColorStop(0, 'rgba(10,6,8,0)'); gr.addColorStop(.5, 'rgba(10,6,8,.72)'); gr.addColorStop(1, 'rgba(10,6,8,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, y - 26, G.LW, UI.ban.sub ? 64 : 52); G.txt(UI.ban.text, G.LW / 2, y, 20, C.ink, 'center', G.FONT_S, 900);
      if (UI.ban.sub) G.txt(UI.ban.sub, G.LW / 2, y + 26, 12, C.gold, 'center', G.FONT, 700); ctx.globalAlpha = 1; } }
    if (UI.place && UI.place.t > 0) { UI.place.t--; const a = Math.min(1, UI.place.t / 20, (150 - UI.place.t) / 20); ctx.globalAlpha = Math.max(0, a) * (G.SUMI && G.SUMI.low && G.SUMI.low() ? 0 : 1);   /* 合戰：上方有戰場面板時不疊地名（右上小地圖有） */
      ctx.font = `900 ${13 * G.FS()}px ${G.FONT_S}`; const pw2 = ctx.measureText('― ' + UI.place.text + ' ―').width / 2; G.txt('― ' + UI.place.text + ' ―', G.LW / 2, sumi && G.LW / 2 - pw2 < PR + 6 ? Math.max(y0 + 48 * G.FS(), G.SUMI.top + 16) : y0 + 48 * G.FS(), 13, C.ink, 'center', G.FONT_S, 900); ctx.globalAlpha = 1; }
    G.BANTER.draw(); UI.drawToast();
  };
  /* r3.146.0：帶「前往」的提示（點一下直接打開對應選單頁） */
  function drawActToast() { const T = UI.tst; ctx.globalAlpha = Math.min(1, T.t / 15); ctx.font = `700 ${13 * G.FS()}px ${G.FONT}`; const lab = '前往設定 ›', w1 = ctx.measureText(T.text).width + 24, w2 = ctx.measureText(lab).width + 24, w = w1 + w2, y = G.LH * 0.62, x = (G.LW - w) / 2;
    ctx.fillStyle = 'rgba(12,8,10,.86)'; G.rr(x, y - 16, w, 32, 16); ctx.fill(); G.txt(T.text, x + w1 / 2, y + 1, 13, C.ink, 'center');
    ctx.fillStyle = 'rgba(150,92,36,.95)'; G.rr(x + w1, y - 16, w2, 32, 16); ctx.fill(); G.txt(lab, x + w1 + w2 / 2, y + 1, 13, '#fbeee0', 'center', G.FONT_S, 900); ctx.globalAlpha = 1;
    UI.B.toast = { x: x + w1, y: y - 16, w: w2, h: 32 }; }
  UI.drawToast = function () { UI.B.toast = null; if (!UI.tst) return; if (UI.tst.act) return drawActToast(); ctx.globalAlpha = Math.min(1, UI.tst.t / 15); ctx.font = `700 ${13 * G.FS()}px ${G.FONT}`; const w = ctx.measureText(UI.tst.text).width + 32, y = G.LH * 0.62;
    ctx.fillStyle = 'rgba(12,8,10,.82)'; G.rr((G.LW - w) / 2, y - 15, w, 30, 15); ctx.fill(); G.txt(UI.tst.text, G.LW / 2, y + 1, 13, C.ink, 'center'); ctx.globalAlpha = 1; };
})();
