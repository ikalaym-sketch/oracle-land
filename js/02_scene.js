/* ==========================================================================
 * 神諭之地 — 02_scene.js
 * 版本    : r3.890.0  (2027-01-02)　妖怪在空中用受擊動作並傾斜、連段最後一下把空中的妖怪往後打飛、奧丁大廳與天京新居民三位、地圖障礙物試玩（測試頁開關）
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 舊版    : r3.886.0  (2027-01-01)　四種結局與終章結局改成到各地實際演出、夥伴信物八件與晚上的小劇情、介面省電、第一章光柱拿掉、白丸休息一定在神社
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 說明    : 場景：碰撞、遠近縮放、鏡頭、地圖載入、互動點、走路修正、傳點落點
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *             30　02_scene
 *            150　18_world
 *            240　24_nav
 *            250　25_walk
 *            580　56_camera
 *           2450　263_portalfix
 * ========================================================================== */

/* ■ 02_scene
 * 說明    : 厚塗場景系統——碰撞（外框多邊形＋障礙）、景深縮放（依各場景可走範圍上下緣）、
 *           東西出口（portal）→ 淡出 → 目標場景 arrival 點、鏡頭跟隨與邊界夾住。
 *           依賴：00_core（G.inPoly / G.ZOOMS / G.SAVE）。被 03_actors、06_story 使用。
 */
G.MOD(30, '02_scene', (function () {
  'use strict';
const META = G.DATA['02_scene'].META;
G.FOES_BOOT = [...new Set(Object.values(META).flatMap(m => m.foes || []))];   // 開機預載本章妖怪
const RESPAWN_T = 360;   // r3.564：清空後 6 秒再生（原 25 秒；185_evfix 的 RT 跟著改）
const WAVE_K = 1.35, REFILL_AT = 2, REFILL_CD = 240, RESPAWN_TOWN = 1500;
const townish = (id, d) => !!(d && (d.town || /^(hub_|T_)/.test(id || '')));   /* r3.564：城鎮照原本（25 秒、數量不加、不補怪） */   /* r3.564：一波數量倍率；場上一般怪剩幾隻以下就補；兩次補怪至少隔幾格 */
/* r3.340.0：可走判定快取——外框多邊形換成 2px 格（第一次查到才算、每張圖一份）；障礙多邊形先比外框盒 */
const OUTC = new WeakMap(), BOXC = new WeakMap();
function inOuter(P, x, y) { if (!P) return false; let c = OUTC.get(P); if (!c || c.n !== P.length) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [px, py] of P) { if (px < x0) x0 = px; if (py < y0) y0 = py; if (px > x1) x1 = px; if (py > y1) y1 = py; }
    const w = Math.ceil((x1 - x0) / 2) + 1, h = Math.ceil((y1 - y0) / 2) + 1; c = { n: P.length, x0, y0, w, h, m: new Uint8Array(w * h) }; OUTC.set(P, c); }
  const cx = ((x - c.x0) / 2) | 0, cy = ((y - c.y0) / 2) | 0; if (x < c.x0 || y < c.y0 || cx >= c.w || cy >= c.h) return false; const i = cy * c.w + cx; let v = c.m[i];
  if (!v) { v = c.m[i] = G.inPoly(c.x0 + cx * 2 + 1, c.y0 + cy * 2 + 1, P) ? 1 : 2; } return v === 1; }
function inBox(P, x, y) { let b = BOXC.get(P); if (!b) { b = [1e9, 1e9, -1e9, -1e9]; for (const [px, py] of P) { if (px < b[0]) b[0] = px; if (py < b[1]) b[1] = py; if (px > b[2]) b[2] = px; if (py > b[3]) b[3] = py; } BOXC.set(P, b); } return x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]; }
G.SC = {
  id: null, def: null, img: null, y0: 0, y1: 1, cam: { x: 0, y: 0 }, shake: 0, trans: null, lock: {},
  enter(id, at) {
    const d = G.D.scenes[id]; if (!d) return false; const fs = d._fset ? d.foes : null; Object.assign(d, META[id] || {}); if (fs) d.foes = fs;   /* 出怪組合（139）抽好的不被開頭的表蓋回去 */
    this.id = id; this.def = d; this.img = G.IMG[id];
    const ys = d.outer.map(p => p[1]); this.y0 = Math.min(...ys); this.y1 = Math.max(...ys);
    let p = this.land(at || d.start || [d.w / 2, d.h * 0.7]); if (this._pin) p = this.high(p, d);   // r3.168.0：從出入口進來時站在道路上方，看得到背景
    Object.assign(G.H, { x: p[0], y: p[1], st: 'idle', t: 0, vx: 0 });
    G.E = []; G.FX = []; G.NUMS = []; G.PROJ = []; G.FIELDS = []; G.ZONES = []; G.BUFF && G.BUFF.clear(); G.H.act = null; this.lock = {}; this.auto = false; this.respawnT = 0;
    this.snapCam();
    const S = G.SAVE.data; if (!(G.ENDING && G.ENDING.cine)) { S.scene = id; S.x = p[0]; S.y = p[1]; } S.hp = G.H.hp; G.SAVE.markDirty(); G.SAVE.flush();   // 換場景＝一次寫入（結局演出走過各地時不記位置：中途關掉，下次從高台重新演）
    G.LOOT = []; G.UI.place = { text: d.name, t: 150 }; G.NPCLIFE && G.NPCLIFE.reset(); G.STORY.onEnter(id);
    if (G.AMB) G.AMB._w = null;   /* 有居民的章節地圖：重新決定妖怪在哪一頭（20_npc wild） */
    if (G.STORY.autoSpawnOk(id) && !(G.ENDING && G.ENDING.cine)) this.autoSpawn();
    if (G.BANTER) G.BANTER.pendingEnter = 100;   // 進場約 1.7 秒後夥伴說話（有劇情對話時順延）
    return true;
  },
  /* 落地檢查：每次換圖都先看那個點能不能站、走不走得出去；不行就移到最近的好位置（落點寫死在舊座標，圖改過以後會落在房子裡，動不了） */
  land(p) { const S = 16, d = this.def, w = Math.ceil(d.w / S), h = Math.ceil(d.h / S), L = new Int16Array(w * h), Z = [0]; let top = 0;
    /* 整張圖分成一塊一塊走得通的區域；落點要站得住，而且在大塊的區域裡（小於最大塊三成的是死角） */
    for (let s = 0; s < w * h; s++) { if (L[s] || !this.walkable((s % w) * S + 8, ((s / w) | 0) * S + 8)) continue; const n = Z.length, q = [s]; L[s] = n; let c = 0; while (q.length) { const i = q.pop(), x = i % w, y = (i / w) | 0; c++; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, k = Y * w + X; if (X < 0 || Y < 0 || X >= w || Y >= h || L[k] || !this.walkable(X * S + 8, Y * S + 8)) continue; L[k] = n; q.push(k); } } Z.push(c); top = Math.max(top, c); }
    const ok = (x, y) => { if (!this.walkable(x, y)) return false; const cx = Math.round((x - 8) / S), cy = Math.round((y - 8) / S); let m = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = cx + a, Y = cy + b; if (X >= 0 && Y >= 0 && X < w && Y < h) m = Math.max(m, Z[L[Y * w + X]]); } return m >= top * 0.3; };
    if (ok(p[0], p[1])) return p; for (let r = 12; r <= 760; r += 12) for (let a = 0; a < 6.283; a += 12 / r) { const x = p[0] + Math.cos(a) * r, y = p[1] + Math.sin(a) * r * 0.7; if (ok(x, y)) return [x, y]; } return p; },
  /* 自動生怪：在距主角 260px 以上的可走點，分批出現；等級＝場景等級＋0～2 */
  autoSpawn() {
    const d = this.def; if (d.safe || !d.spawn) return; this.auto = true; this.respawnT = 0; const rf = this._refillN; this._refillN = 0; const n = rf || Math.round((d.spawn[0] + Math.floor(Math.random() * (d.spawn[1] - d.spawn[0] + 1))) * (townish(this.id, d) ? 1 : WAVE_K) * ((G.CAMP && G.CAMP.less && G.CAMP.less(this.id)) || 1) * (G.AMB && G.AMB.wild() ? 0.6 : 1));   /* 攻下寨子以後，那一帶的敵人變少（93 第十二節） */   /* r3.564：補怪時只補 rf 隻 */
    for (let i = 0, tries = 0; i < n && tries < 200; tries++) { const x = 120 + Math.random() * (d.w - 240), y = this.y0 + Math.random() * (this.y1 - this.y0);
      if (!this.walkable(x, y) || Math.hypot(x - G.H.x, y - G.H.y) < 260) continue; G.spawnOni(x, y, 30 + i * 50, (d.lv || 1) + Math.floor(Math.random() * 3)); i++; }
  },
  /* gy＝那個人站的位置（y 是頭上、身上的點時要給，遠近鏡頭才算得準） */
  toScreen(x, y, gy) { if (this.P3 && this.P3.w > 0.002 && !this.P3.rz) return this.P3.scr(x, y, gy); const { Z, vw, vh } = this.view(); return { x: (x - (this.cam.x - vw / 2)) * Z, y: (y - (this.cam.y - vh / 2)) * Z }; },
  /* 站在 y 那一排的東西，1 個世界單位在畫面上多大（遠近鏡頭：遠的小） */
  zAt(y) { const Z = this.view().Z; return this.P3 && this.P3.w > 0.002 && !this.P3.rz ? Z * this.P3.s(y) : Z; },
  high(p, d) { if (/^(hub_|T_)/.test(this.id) || d.safe || d.town || d.hub) return p; let ya = null, yb = null;
    for (let y = this.y0; y <= this.y1; y += 4) if (this.walkable(p[0], y)) { if (ya === null) ya = y; yb = y; }
    if (ya === null) return p; const ty = ya + (yb - ya) * 0.22; if (p[1] <= ty) return p;
    for (let y = ty; y <= p[1]; y += 4) if (this.walkable(p[0], y)) return [p[0], y]; return p; },
  walkable(x, y) { const d = this.def; return inOuter(d.outer, x, y) && !d.obstacles.some(o => inBox(o, x, y) && G.inPoly(x, y, o)); },   /* r3.340.0：外框查 2px 格快取、障礙先比外框盒（合戰 60 多隻同時走路時省很多） */
  depth(y) { const [a, b] = this.def.depth || [0.9, 1.12]; return a + (b - a) * Math.max(0, Math.min(1, (y - this.y0) / Math.max(1, this.y1 - this.y0))); },
  zoom() { return G.LH / G.ZOOMS[G.ZI()].vis * (1 + ((G.JUICE && G.JUICE.zp) || 0)); },   /* r3.329.0：會心／一閃拉近（214_juice） */
  view() { const Z = this.zoom(); return { Z, vw: G.LW / Z, vh: G.LH / Z }; },
  camTarget() { const { vw, vh } = this.view(), d = this.def, H = G.H;
    return { x: vw >= d.w ? d.w / 2 : Math.max(vw / 2, Math.min(d.w - vw / 2, H.x)), y: vh >= d.h ? d.h / 2 : Math.max(vh / 2, Math.min(d.h - vh / 2, H.y - 40)) }; },
  snapCam() { const t = this.camTarget(); this.cam.x = t.x; this.cam.y = t.y; },
  /* 出口：主角越過出口線（x 方向 18px 內、y 在線段範圍）→ 換場；鎖住的出口顯示提示 */
  inPortal(p, x, y, m) { m = m || 0; if (p.rect) { const [x0, y0, x1, y1] = p.rect; return x >= x0 - m && x <= x1 + m && y >= y0 - m && y <= y1 + m; }
    const [[lx, ya], [, yb]] = p.line; return y >= Math.min(ya, yb) - 12 - m && y <= Math.max(ya, yb) + 12 + m && (p.id === 'west' ? x < lx + 22 + m : x > lx - 22 - m); },
  /* 這個位置是不是（快要）踩進開著的出口：被打退、被拉過去的時候停在前面，不會被打到下一張地圖 */
  atExit(x, y) { const d = this.def; return !!(d && d.portals && d.portals.some(p => !this.lock[p.id] && G.D.scenes[p.to] && this.inPortal(p, x, y, 10))); },
  checkPortals() {
    if (this.trans) return; const H = G.H;
    for (const p of this.def.portals) {
      if (!this.inPortal(p, H.x, H.y)) continue;
      const why = this.lock[p.id] || (G.EV && G.EV.bossLock && G.EV.bossLock()) || (!G.D.scenes[p.to] ? '前方的路尚未開放' : null);
      if (why) { G.UI.toast(why); if (p.rect) H.y -= 8; else H.x += p.id === 'west' ? 6 : -6; return; }
      const back = G.D.scenes[p.to].portals.find(q => q.to === this.id);
      this.trans = { t: 0, to: p.to, at: back ? back.arrival : (G.HUB && G.HUB.sideAt && G.HUB.sideAt(p.to, this.id)) || null, pin: 1 };
      return;
    }
  },
  step() {
    if (this.trans) { const T = this.trans; if (T.t++ === 0 && T.to) { if (G.AU && G.AU.pre) G.AU.pre(T.to); if (G.SFX) G.SFX.leave(this.id, T.to); }   /* 開始淡出就先抓那張圖的音樂 */ if (T.t === 24) { this._pin = !!T.pin; try { if (T.fn) T.fn(); else if (G.MAPFX && G.MAPFX.arrive) G.MAPFX.arrive(T.to); if (G.MAPFX && G.MAPFX.latch) G.MAPFX.latch(); this.enter(T.to, T.at); } finally { this._pin = false; } } if (T.t >= 48) this.trans = null; }
    if (this.shake > 0) this.shake *= 0.86;
    if (this.auto && !this.trans && !G.DLG.active() && !(G.CHATSPOT && G.CHATSPOT.hold()) && !G.E.some(e => e.st !== 'dead')) { if (++this.respawnT === (townish(this.id, this.def) ? RESPAWN_TOWN : RESPAWN_T)) { this.autoSpawn(); if (G.t - (this._toastT || -1e9) > 1800) { this._toastT = G.t; G.UI.toast('妖氣又聚集起來了'); } } }
    else if (this.auto && !this.trans && !G.DLG.active()) this.refillStep();
    const t = this.camTarget(); this.cam.x += (t.x - this.cam.x) * 0.12; this.cam.y += (t.y - this.cam.y) * 0.12;
  },
  /* 繪製：背景只畫鏡頭內那一塊（一次 drawImage），世界座標再疊角色 */
  begin() {
    const ctx = G.ctx, { Z, vw, vh } = this.view(), k = this.shake > 0.3 ? this.shake : 0;
    const J = G.JUICE, jl = J ? Math.hypot(J.ox, J.oy) : 0, jr = k ? (Math.random() - 0.5) * k : 0, jp = k ? (Math.random() - 0.5) * k * 0.3 : 0;   /* r3.538：有打擊方向時，震動沿打擊方向（垂直方向只留三成） */
    const sx = (k ? (jl > 0.3 ? (J.ox / jl) * jr * 1.25 - (J.oy / jl) * jp : jr) : 0) + (J ? J.ox : 0), sy = (k ? (jl > 0.3 ? (J.oy / jl) * jr * 1.25 + (J.ox / jl) * jp : (Math.random() - 0.5) * k) : 0) + (J ? J.oy : 0);   /* r3.329.0：加上順打擊方向的鏡頭頂動 */
    const cx = this.cam.x - vw / 2, cy = this.cam.y - vh / 2;
    ctx.fillStyle = '#0d0b10'; ctx.fillRect(0, 0, G.LW, G.LH);
    const ix = Math.max(0, cx), iy = Math.max(0, cy), iw = Math.min(this.def.w, cx + vw) - ix, ih = Math.min(this.def.h, cy + vh) - iy;
    if (this.P3 && this.P3.w > 0.002 && this.img) { this.P3.ground(sx, sy); ctx.save(); ctx.translate(sx, sy); ctx.scale(Z, Z); ctx.translate(-cx, -cy); this.P3.base(); return Z; }   /* 遠近鏡頭（56）：地面一排一排縮放 */
    if (this.img && iw > 0 && ih > 0) { const q0 = ctx.imageSmoothingQuality; ctx.imageSmoothingQuality = 'medium'; ctx.drawImage(this.img, ix, iy, iw, ih, (ix - cx) * Z + sx, (iy - cy) * Z + sy, iw * Z, ih * Z); ctx.imageSmoothingQuality = q0; }   /* r3.349.0：背景放大改中品質（高品質＝雙三次插值，全螢幕每格很貴） */
    ctx.save(); ctx.translate(sx, sy); ctx.scale(Z, Z); ctx.translate(-cx, -cy);
    return Z;
  },
  /* r3.564：場上一般怪剩 REFILL_AT 隻以下（還沒清空）就補 2～3 隻；經過 autoSpawn 的各層檢查（事件、任務、頭目、主線…照樣不出怪）；
   *  探索區自己管出怪；主角在野外 NPC 旁邊（200 內）不補，方便對話 */
  refillStep() { const d = this.def; if (!d || d.safe || !d.spawn || d.explore || townish(this.id, d)) return; if (G.t - (this._rfT || 0) < REFILL_CD) return;
    let n = 0; for (const e of G.E) if (e.st !== 'dead' && e.hp > 0 && !e.ev && !e.qid && !e.boss && !e.bb && !e.ally && !e.train) n++;
    if (n === 0 || n > REFILL_AT) return; const H = G.H; if (G.fieldNpcs && G.fieldNpcs().some(q => Math.hypot(q.x - H.x, (q.y - H.y) * 1.3) < 200)) return;
    this._rfT = G.t; this._refillN = 2 + (Math.random() < 0.5 ? 1 : 0); this.autoSpawn(); this._refillN = 0; },
  /* 把一個人／物件照他站的那一排畫（遠近鏡頭沒開時就是直接畫） */
  row(y, fn) { return this.P3 && this.P3.w > 0.002 ? this.P3.row(y, fn) : fn(); },
  /* 固定寫法：畫在某個人／物的頭上（名牌、泡泡、驚嘆號都用這個，不要自己算）。
   *  o＝主人（要有 x、y，y＝腳站的地方）；top＝要畫的高度（世界座標的 y）；fn(Z)＝以那一點當 (0,0)、用螢幕大小畫。
   *  遠近鏡頭一律照主人站的那一排換算；原本各自 translate 過去，鏡頭只能猜附近誰最像，主角、夥伴靠近時就跑掉 */
  /* 頭上的名牌、記號：對話時慢慢收起來（keep＝泡泡，不收） */
  tagA: 1, ovq: null,   /* ovq＝先記著，跟人和東西一起照前後排（03 drawWorld）：名牌不會被後面的告示牌蓋掉半張 */
  over(o, top, fn, keep) { if (!keep && this.tagA < 0.03) return; if (this.ovq) { this.ovq.push([o, top, fn, keep]); return; } this.row(o.y, () => { const Z = this.zoom(), c = G.ctx, R = G.GLR && G.GLR.lab ? G.GLR : null, q = R && R.lab(1); c.save(); c.translate(o.x, top); c.scale(1 / Z, 1 / Z); if (!keep) c.globalAlpha *= this.tagA; try { fn(Z); } finally { c.restore(); if (R) R.labEnd(q); } }); },
  /* 同一件事，要螢幕座標時用這個：主人頭上 up（世界單位）那一點在螢幕哪裡 */
  overPt(o, up) { return this.toScreen(o.x, o.y - (up || 0), o.y); },
  layer(k, fn) { return this.P3 && this.P3.w > 0.002 ? this.P3.layer(k, fn) : fn(); },
  end() { G.ctx.restore(); if (this.trans) (G.inkVeil || G.veil)(1 - Math.abs(this.trans.t - 24) / 24); },   /* r3.355.0：換場改水墨暈染（220） */
  /* 出口方向提示箭頭（世界座標） */
  drawExits() {
    const ctx = G.ctx;
    for (const p of this.def.portals) { if (this.lock[p.id] || !G.D.scenes[p.to]) continue;
      if (p.arrow) { const [x, y0] = p.arrow, y = y0 - 26 + Math.sin(G.t * 0.1) * 4;   // 往下的箭頭
        ctx.fillStyle = 'rgba(243,232,210,.6)'; ctx.beginPath(); ctx.moveTo(x, y + 9); ctx.lineTo(x - 8, y - 5); ctx.lineTo(x + 8, y - 5); ctx.fill(); continue; }
      const [[lx, ya], [, yb]] = p.line, y = (ya + yb) / 2, dir = p.id === 'west' ? -1 : 1, x = lx - dir * 34 + Math.sin(G.t * 0.1) * 4 * dir;
      ctx.fillStyle = 'rgba(243,232,210,.55)'; ctx.beginPath(); ctx.moveTo(x + dir * 9, y); ctx.lineTo(x - dir * 5, y - 8); ctx.lineTo(x - dir * 5, y + 8); ctx.fill(); }
  }
};
}));

/* ■ 18_world
 * 說明    : ・地圖圖檔 a/m/<id>.webp 進場時才載入（換場淡出期間等待，載完才進入），妖怪圖集同時載入。
 *           ・各章最後一張地圖有章節頭目（P3 頭目圖未到 → 以大型妖怪強化版代替），擊敗前東側出口封住。
 *           ・第一章結束（護巢）後，風口河灘東側改通往第二章。
 *           ・劇情第 2 章起尚未撰寫：進章時只顯示章節標題與區域名。
 * 依賴    : 01_assets（G.ASSET）、02_scene（G.SC）、03_actors（spawnOni／damageOni）、06_story（G.STORY）、07_rpg（onKill）。
 */
G.MOD(150, '18_world', (function () {
  'use strict';
  const S = G.FN.save, F = G.FN.flags;
  const WD = G.WORLD = { meta: {}, chapters: {}, ready: null,
    load() { return WD.ready || (WD.ready = fetch('a/world.json?v=' + G.VER).then(r => r.json()).then(j => {
      Object.assign(WD.meta, j.meta); WD.chapters = j.chapters; WD.dungeons = j.dungeons || {};
      for (const id in j.scenes) G.D.scenes[id] = Object.assign(j.scenes[id], j.meta[id]); })); },
    is: id => !!WD.meta[id], RESPAWN: 3600000,   // 頭目復活：1 小時
    CH: ['', '第一章', '第二章', '第三章', '第四章', '第五章', '第六章', '第七章', '第八章', '第九章', '第十章', '第十一章', '終章'],
    RG: { 2: '河岸、水閘與水田', 3: '迎親路、鳥居與狐社', 4: '山道、礦場與雷原', 5: '炭里、大灶與雙井爐殿', 6: '書庫、雲海與八岐試煉', 7: '碼頭、布行街與千扇紙閣', 8: '鬼宴、山路與避難山谷',
      9: '織坊、水閘與八絃蛛窟', 10: '漁港、礁岸與珊瑚海灘', 11: '石窟、崖路與黃泉', 12: '鳥居、花鏡殿與立約' }
  };
  /* 開機：data.json 之後合併 world.json */
  const boot0 = G.ASSET.boot.bind(G.ASSET);
  G.ASSET.boot = function () { return boot0().then(r => WD.load().then(() => r)); };

  /* 進場：圖檔＋妖怪圖集沒載好就先等（換場淡出停在全黑） */
  const enter0 = G.SC.enter;
  G.SC.enter = function (id, at) {
    if (G.FOESET) G.FOESET.quest(id);   /* 任務地圖：先決定這一趟出什麼怪，才知道要載哪些圖（139） */
    const d = G.D.scenes[id];
    if (d && WD.is(id) && !d._ready) {
      let T = this.trans; if (!T) T = this.trans = { t: 24, to: id, at: at, hold: true }; T.hold = true; if (G.AU && G.AU.pre) G.AU.pre(id);
      const list = (d.foes || []).concat(d.boss ? [d.boss] : []);
      Promise.all([G.ASSET.img(id, 'a/m/' + id + '.webp'), G.ASSET.enemies(list), G.OCC.load(id)].concat((d.more || []).map(k => G.ASSET.img(k, 'a/m/' + k + '.webp')))).then(() => { d._ready = true; G.SC._pin = !!(T && T.pin); let ok2; try { ok2 = enter0.call(G.SC, id, at); } finally { G.SC._pin = false; } if (ok2) { WD.onEnter(id); if (G.AU && G.AU.scene) G.AU.scene(id); }   /* 地圖一出來就換曲（原本靠每 30 格檢查一次，剛進城格數跑得慢，要等好幾秒） */   /* r3.168.0：載入完才進圖時也保留「進場靠上」 */ if (T) { T.hold = false; } })
        .catch(e => { if (T) T.hold = false; G.UI.toast('地圖載入失敗，請重試'); console.warn(e); });
      return true;
    }
    const ok = enter0.call(this, id, at); if (ok) WD.onEnter(id); return ok;
  };
  const step0 = G.SC.step.bind(G.SC);
  G.SC.step = function () { if (this.trans && this.trans.hold) return; return step0(); };

  const spawnOk0 = G.STORY.autoSpawnOk;
  G.STORY.autoSpawnOk = id => WD.is(id) ? !G.D.scenes[id].safe : spawnOk0(id);

  /* 記憶體回收：地圖圖 LRU 3、妖怪圖集 LRU 16（只在換場時做，當下地圖用到的不動） */
  WD.mLRU = []; WD.eLRU = [];
  function trim(id, d) {
    if (WD.is(id)) { WD.mLRU = WD.mLRU.filter(k => k !== id).concat(id);
      while (WD.mLRU.length > 3) { const k = WD.mLRU.shift(), im = G.IMG[k]; if (im) { G.PACK.drop(im); im.src = ''; delete G.IMG[k]; } G.OCC.free(k); const q = G.D.scenes[k]; if (q) { q._ready = false; for (const m of q.more || []) { const i2 = G.IMG[m]; if (i2) { G.PACK.drop(i2); i2.src = ''; delete G.IMG[m]; } } } } }
    const use = (d.foes || []).concat(d.boss ? [d.boss] : []); WD.eLRU = WD.eLRU.filter(t => !use.includes(t)).concat(use);
    const keep = new Set((G.FOES_BOOT || []).concat(['akaoni'], use));   // 第一章開機預載的妖怪不釋放
    while (WD.eLRU.length > 16) { const t = WD.eLRU.shift(); if (!keep.has(t) && !G.E.some(e => e.type === t)) { G.ANIM.free('e_' + t); for (const k in WD.meta) { const s = G.D.scenes[k]; if (s && ((s.foes || []).includes(t) || s.boss === t)) s._ready = false; } } }   // 下次進場重新載入
  }
  const ud0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ud0(); const T = G.SC.trans; if (T && T.hold) G.txt('地圖載入中…', G.LW / 2, G.LH / 2, 14, G.C.sub, 'center', G.FONT, 700); };
  /* 背景預先下載：相鄰地圖的圖＋妖怪所在的素材包（進場 3 秒後，不搶目前地圖的頻寬） */
  function warm(d) { setTimeout(() => { for (const p of d.portals || []) { const n = G.D.scenes[p.to]; if (!n) continue; G.PACK.warm('a/m/' + p.to + '.webp');
    for (const t of (n.foes || []).concat(n.boss ? [n.boss] : [])) { const u = G.ENEMY_IDX && G.ENEMY_IDX[t]; if (u && u.pages) for (const pg of u.pages) G.PACK.warm('a/p/' + pg); } } }, 3000); }
  /* r3.353.0：走近出口（約 320 單位內）就先把下一張地圖的底圖與妖怪圖集解碼好，並排進 WebGL 預先上傳——進場不再卡一下 */
  const PRE = {}; function nearPre() { const S = G.SC, d = S.def, H = G.H; if (G.mode !== 'play' || !d || S.trans) return;
    for (const p of d.portals || []) { const to = p.to, n = G.D.scenes[to]; if (!to || PRE[to] || !n || !WD.is(to)) continue;
      const c = p.rect ? [(p.rect[0] + p.rect[2]) / 2, (p.rect[1] + p.rect[3]) / 2] : p.line ? [(p.line[0][0] + p.line[1][0]) / 2, (p.line[0][1] + p.line[1][1]) / 2] : null; if (!c || Math.hypot(H.x - c[0], (H.y - c[1]) * 1.5) > 320) continue;
      PRE[to] = 1; const list = (n.foes || []).concat(n.boss ? [n.boss] : []); if (G.MEM && G.MEM.pinned) for (const k of G.MEM.pinned(to)) if (!G.ANIM.U[k] && !/^e_/.test(k)) G.ANIM.load(k).catch(() => 0);   /* r3.455.0：照地圖→圖集清單先載下一張的人物、物件、頭目 */ try { const AM = G.AMB, C = G.NPCD && G.NPCD.CAST && G.NPCD.CAST[to]; if (C && AM && AM.idx) for (const u of [...(C.h || []), ...(C.s || []).map(q => q[0]), ...(C.a || [])]) if (AM.idx[u]) G.ANIM.load(u).catch(() => 0); } catch (x) {}   /* r3.360.0：下一張的城鎮 NPC 也先載 */
      Promise.all([G.ASSET.img(to, 'a/m/' + to + '.webp'), G.ASSET.enemies(list), G.OCC.load(to)]).then(([im]) => { const R = G.GLR; if (!R || !R.warm) return; R.warm(im); for (const t of list) { const u = G.ANIM.get('e_' + t); if (u) u.imgs.forEach(R.warm); } }).catch(() => {}); } }
  (function hkP() { if (!G.UI || !G.UI.step) return G.WAIT(hkP, 100); const us = G.UI.step; G.UI.step = function () { const r = us.apply(this, arguments); if (!(G.t % 20)) try { nearPre(); } catch (e) {} return r; }; })();
  WD.onEnter = function (id) { for (const k in PRE) delete PRE[k];
    const d = G.D.scenes[id]; trim(id, d); warm(d);
    if (id === 'W_R01_07' && F().nest) { const p = d.portals.find(q => q.id === 'east'); if (p) p.to = 'W_R02_01'; delete G.SC.lock.east; }   // 第一章結束 → 通往第二章
    if (!WD.is(id)) return;
    if (d.portals.some(q => q.to === 'END')) d._end = d.dungeon ? '副本盡頭：從西側返回' : '旅途盡頭';
    if (d._end) G.SC.lock.east = d._end;
    const c = d.ch, ids = WD.chapters[c] || [];
    if (ids[0] === id && !F()['ch' + c] && (c <= 1 || F()['op' + c] || (G.HUB && G.HUB.done(c - 1)))) { F()['ch' + c] = 1; G.SAVE.markDirty(); G.UI.banner(WD.CH[c] + '　' + (WD.RG[c] || ''), d.name); G.STORY.later(2, () => { if (G.SC.id === id && G.QST && G.QST.build) G.QST.build(); }); }   /* r3.52.0：章節旗標在任務建置之後才設 → 立刻重建，第一個任務不用換圖才出現 */
    const first = !F()['boss_' + id], bt = (S().bossT || {})[id], re = !first && (!bt || Date.now() - bt >= WD.RESPAWN);
    if (d.boss && (first || re)) { if (first) G.SC.lock.east = '強大的妖氣擋住了去路';
      setTimeout(() => { if (G.SC.id !== id) return;
        if (re && ((G.QST && G.QST.mapBusy && G.QST.mapBusy(id)) || (G.QSTAGE && G.QSTAGE.Z) || G.DLG.active() || (G.QST.marks || []).some(m => m.q && m.x > -999 && !/:after$/.test(m.id || '') && G.STAGE.isBoss(m.label)))) return;   /* 復活的頭目：這張圖有任務要做、正在演戲或說話 → 這次先不出來，做完再進來才有（原本跟住在這裡的本人同時出現兩個，還把來說話的人趕走） */
        if (re && G.QST && G.QST.marks) G.QST.marks = G.QST.marks.filter(m => { if (!/:after$/.test(m.id || '') || !G.STAGE.isBoss(m.label)) return true; G.QST.drop(m); m.dead = 1; return false; });   /* 任務做完還站在這裡的本人，就是要打的那一個：開打先收，下次進來再站回去 */
        if (G.BOSS && G.BOSS.mapStart(id, d, { re, sub: re ? '頭目復活・再次擊敗可得精品以上裝備' : d.dungeon ? '副本頭目' : '章節頭目・擊敗牠才能前進' })) return;   // P3 頭目
        const n = d.nodes.center, e = G.spawnOni(n[0] + 160, n[1], 20, d.lv + 3, d.boss);
        e.boss = true; e.re = re; e.ratio *= 1.25; e.hp = e.hpMax = Math.round(e.hpMax * 12); e.atk = Math.round(e.atk * 1.6); if (G.BAL && G.BAL.applyBoss) G.BAL.applyBoss(e, 'ch', { keepAtk: 1 });   /* r3.665.0 頭目契約 */
        G.UI.banner(re ? '頭目復活' : d.dungeon ? '副本頭目' : '章節頭目', re ? '再次擊敗可得精品以上裝備' : d.dungeon ? '擊敗牠完成副本' : '擊敗牠才能前進'); }, 900); }
  };
  const kill0 = G.RPG.onKill;
  G.RPG.onKill = function (e) { kill0(e); const d = G.SC.def;
    if (e.boss && d && d.boss) { (S().bossT = S().bossT || {})[G.SC.id] = Date.now(); G.SAVE.markDirty(); }
    if (e.boss && e.re && d && d.boss) { let it = null; for (let k = 0; k < 80; k++) { it = G.RPG.roll(e.lv, d.region || 'wind'); if (it.q >= 2) break; } if (it.q < 2) it.q = 2;
      G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'item', it }); G.UI.banner('頭目討伐', '1 小時後復活'); }
    if (e.boss && d && d.boss && !F()['boss_' + G.SC.id]) { F()['boss_' + G.SC.id] = 1; delete G.SC.lock.east; G.SAVE.markDirty();
      if (d._end) { G.SC.lock.east = d._end; G.UI.banner((d.dungeon ? d.name : WD.CH[d.ch]) + '　制霸', d.dungeon ? '副本頭目已擊敗' : '終章頭目已擊敗'); } else if (d.dungeon) G.UI.banner(d.name + '　突破', '東側的路打開了'); else if (!(G.POSTB && G.POSTB.has(G.SC.id))) G.UI.banner((e.name || '頭目') + '　討伐', ''); } };   // r3.39.0：章節頭目有戰後對話的，橫幅等對話後才出
}));

/* ■ 24_nav
 * 依賴    : 12_anim、02_scene、25_walk（SC.snap／room／randSpot）、04_ui、06_story、18_world。
 */
G.MOD(240, '24_nav', (function () {
  'use strict';
(function () {
  const ctx = G.ctx, SC = G.SC;
  const U = {}, need = u => U[u] || (U[u] = G.ANIM.load(u).then(x => (U[u] = x)).catch(() => null)), unit = u => (U[u] && U[u].act ? U[u] : null);
  const K = 64 / 200 / 0.5;   // 素材 200px＝主角 64；圖集縮 0.5
  const nm = id => id === 'END' ? '盡頭' : (G.D.scenes[id] || {}).name || id;
  const REG = (d, id) => { d = d || SC.def; id = id || SC.id; if (d.dungeon) return { EZO: 'snow', FUJI: 'volcano', IZUMO: 'izumo', SKY: 'sky' }[d.dungeon] || 'village'; if (id === 'hub_shrine') return 'shrine';
    const c = d.ch || 1; return c === 4 || c === 5 ? 'volcano' : c === 6 || c === 11 ? 'izumo' : c === 3 ? 'shrine' : 'village'; };
  const showable = p => p.to && (G.D.scenes[p.to] || p.to === 'END') && !(G.TK && G.TK.LIVE && G.TK.LIVE.on);   /* 天下爭霸合戰中不畫出入口（出口已封） */
  /* 出口標記點：出口線中點往內 60px，吸附到最近寬敞點（快取） */
  const exitPt = p => { if (p._pt && p._pt.id === SC.id) return p._pt;
    let x, y, dir; if (p.rect) { x = (p.rect[0] + p.rect[2]) / 2; y = p.rect[1] - 16; dir = 0; } else { x = p.line[0][0] + (p.id === 'west' ? 60 : -60); y = (p.line[0][1] + p.line[1][1]) / 2; dir = p.id === 'west' ? -1 : 1; }
    const q = SC.snap ? SC.snap(x, y, 'open', 140) : null; if (q) { x = q[0]; y = q[1]; } return (p._pt = { x, y, dir, id: SC.id }); };
  function tag(o9, y, text, on) { const x = o9.x, w = G.SUMI.wd(text, 11) + 36, p = SC.toScreen(x, y, o9.y), sl = G.SAFE.l || 0, ox = p.y < 260 + G.SAFE.t && p.x - w / 2 < 158 + sl ? 158 + sl - (p.x - w / 2) : p.y > G.LH - 225 && p.x + w / 2 > G.LW - 280 ? (G.LW - 280) - (p.x + w / 2) : 0;   /* r3.21.0：避開左上頭像區與右下按鍵區 */
    SC.over(o9, y, () => G.SUMI.tag(ox, -11 * G.FS(), text, { z: 11, on, own: o9 })); }
  /* 畫一個 P7 物件：k＝動作名，h＝指定高度（0＝依素材規格），陰影層自動找 */
  function drawProp(u, k, x, y, h, alpha) { const rec = u.act[k]; if (!rec) return; const f = rec.f[0], s = SC.depth(y), sc = h ? h * s / f[3] : K * s;
    const sk = k.replace(/_(idle|intact|broken|closed|open|locked|disabled|static)$/, '_shadow');
    /* r3.411.0：傳點、祈願石等不再畫地面影子 */
    G.ANIM.draw(u, f, x, y, sc, false, alpha === undefined ? 1 : alpha); return f[3] * sc; }
  /* ---------- 出入口 ---------- */
  SC.drawExits = function () { const Z = this.view().Z, rg = REG(), u = unit(rg === 'village' ? 'pr_shrine' : 'pr_' + rg), wk = 'warp_' + (rg === 'village' ? 'shrine' : rg) + '_disabled';   // 村莊款傳送陣像車輪 → 用神社款
    for (const p of this.def.portals) { if (!showable(p)) continue; const L = this.lock[p.id], pt = exitPt(p), s = this.depth(pt.y), nearL = Math.hypot(G.H.x - pt.x, (G.H.y - pt.y) * 1.4) < 220;
      { const c = L ? '230,90,70' : '255,214,140', br = 0.75 + 0.25 * Math.sin(G.t * 0.06), R = 30 * s;   /* r3.43.2：平塗黃橢圓 → 柔光暈＋上升光點 */
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(pt.x, pt.y + 4 * s); ctx.scale(1, 0.32);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, `rgba(${c},${0.5 * br})`); g.addColorStop(0.55, `rgba(${c},${0.2 * br})`); g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.283); ctx.fill(); ctx.restore();
        if (!L) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const q = ((G.t + i * 17) % 68) / 68, x = pt.x + Math.sin(i * 2.1 + G.t * 0.02) * 16 * s, y = pt.y - q * 34 * s;
          ctx.fillStyle = `rgba(255,236,190,${0.55 * Math.sin(q * Math.PI)})`; ctx.beginPath(); ctx.arc(x, y, 1.6 * s, 0, 6.283); ctx.fill(); } ctx.restore(); } }
      if (u && u.act[wk]) drawProp(u, wk, pt.x, pt.y + 6 * s, 26, 0.95);
      if (pt.dir) { const y = pt.y - 30 * s, x = pt.x + pt.dir * (18 + Math.sin(G.t * 0.1) * 4) * s; ctx.fillStyle = L ? 'rgba(230,110,100,.85)' : 'rgba(255,236,190,.9)';
        ctx.beginPath(); ctx.moveTo(x + pt.dir * 10 * s, y); ctx.lineTo(x - pt.dir * 4 * s, y - 8 * s); ctx.lineTo(x - pt.dir * 4 * s, y + 8 * s); ctx.fill(); }
      else { const y = pt.y - 26 + Math.sin(G.t * 0.1) * 4; ctx.fillStyle = 'rgba(255,236,190,.9)'; ctx.beginPath(); ctx.moveTo(pt.x, y + 9); ctx.lineTo(pt.x - 8, y - 5); ctx.lineTo(pt.x + 8, y - 5); ctx.fill(); }
      if (L && nearL) tag(pt, pt.y - 46 * s, '封・' + nm(p.to), 1); }
  };
  /* ---------- 沒有劇情的地圖：自動目標＝往東 ---------- */
  const past = () => { const H = G.HUB, c = H && H.chOf && H.chOf(SC.id); return !!(c && c <= 12 && H.cur() > 12); };   /* r3.834.0：本傳都做完了，回舊地圖不再把「往東前進」當目標 */
  const fwd = () => { const d = SC.def; if (!d || d.safe || !G.WORLD.is(SC.id) || past()) return null; const p = d.portals.find(q => q.id === 'east' && showable(q) && q.to !== 'END'); return p && !SC.lock.east ? p : null; };
  const tg0 = G.STORY.target.bind(G.STORY);
  G.STORY.target = function () { const t = tg0(); if (t) return t; const p = fwd(); if (!p) return null; const pt = exitPt(p); return { x: pt.x, y: pt.y, label: nm(p.to) }; };
  const ob0 = G.STORY.objective.bind(G.STORY);
  G.STORY.objective = function () { const o = ob0(); if (o) return o; const p = fwd(); if (p) return '往東前進：' + nm(p.to); if (SC.lock.east && G.WORLD.is(SC.id)) return (G.QST && G.QST.gateText && G.QST.gateText()) || SC.lock.east; return ''; };
  /* ---------- 物件 ---------- */
  const N = G.NAV = { list: [] };
  const BRK = { village: ['break_village_crate', 'break_village_barrel', 'break_village_jar', 'break_village_bamboo_fence'], shrine: ['break_shrine_crate', 'break_shrine_barrel', 'break_shrine_jar', 'break_shrine_bamboo_fence'],
    izumo: ['break_izumo_stone_lantern', 'break_izumo_shimenawa_post'], snow: ['break_snow_ice_pillar', 'break_snow_snow_pile'], volcano: ['break_volcano_dead_wood', 'break_volcano_lava_rock'], sky: ['break_sky_cloud_stone', 'break_sky_damaged_statue'] };
  const BNAME = { crate: '木箱', barrel: '木桶', jar: '陶甕', bamboo_fence: '竹籬', stone_lantern: '石燈籠', shimenawa_post: '注連繩柱', ice_pillar: '冰柱', snow_pile: '雪堆', dead_wood: '枯木', lava_rock: '熔岩石', cloud_stone: '雲石', damaged_statue: '破損石像' };
  const add = o => { N.list.push(o); G.NPC.push(o); };
  N.gone = {};   // r3.100.0：本次遊玩中已打破的定點雜物（換圖回來不再出現）
  function breakable(u, b, x, y, ex) { const key = SC.id + '|' + Math.round(x / 8) + '|' + Math.round(y / 8); if (N.gone[key]) return;
    const o = { nav: 1, u, k: b + '_intact', base: b, x, y, label: BNAME[b.replace(/^break_[a-z]+_/, '')] || '雜物', ...ex };   /* ex：24_obst 放的（自己畫的圖 od、名稱） */
    o.run = () => { if (o.broken) return; o.broken = 1; N.gone[key] = 1; o.k = o.base + '_broken'; if (o.od && G.VX && G.VX.debris2) G.VX.debris2({ x, y, n: 4, spd: 0.6, k: 0.6 }); SC.shake = 4; G.AU && G.AU.sfx && G.AU.sfx('hit');
      G.STORY.later(60, () => { N.list = N.list.filter(q => q !== o); G.NPC = G.NPC.filter(q => q !== o); G.FX.push({ k: 'dust', x: o.x, y: o.y, t: 0, life: 18 }); });   // r3.100.0：打破、掉落後 1 秒消失
      const d = SC.def, lv = d.lv || 1, R = G.RPG, sp = () => ({ x: o.x + (Math.random() - 0.5) * 30, y: o.y + 6, t: 0 });
      G.LOOT.push(Object.assign(sp(), { kind: 'gold', v: Math.round(3 + lv * 1.5 + Math.random() * 6) }));
      if (Math.random() < 0.35) { const ks = Object.keys(R.MATS); G.LOOT.push(Object.assign(sp(), { kind: 'mat', id: ks[Math.floor(Math.random() * ks.length)], n: 1 })); }
      if (Math.random() < 0.03) G.LOOT.push(Object.assign(sp(), { kind: 'item', it: R.roll(lv, d.region || 'wind') }));
      if (G.BRKFX) G.BRKFX(o); };   // r3.108.0：各種雜物的特殊效果（136_fort）
    add(o); }
  /* r3.393.0：祈願不顯示「回復＋存檔」這類系統字，改成對話框敘述 */
  const PRAY = '你對著祈願石靜靜祈禱。此刻的時空，被輕輕留了下來。身體也慢慢恢復了力氣。';
  const pray = () => { G.H.hp = G.H.hpMax; if (G.AFX && G.AFX.lv) G.AFX.lv('heal', G.H.x, G.H.y, { h: G.HERO_H * SC.depth(G.H.y) * 2.1, p: 'steel', tpf: 4 });   /* 水光繞著身體往上轉 */ const S = G.SAVE.data; S.scene = SC.id; S.x = G.H.x; S.y = G.H.y; S.hp = G.H.hp; G.SAVE.markDirty();
    if (!G.SAVE.flush()) G.UI.toast('這一刻沒能留下來'); };
  const homeHere = () => !!(G.HUB && G.HUB.stoneHere && G.HUB.stoneHere(SC.id));
  function saveStone(u, k, x, y) { if (G.D.scenes[SC.id] && G.D.scenes[SC.id].noSave) return; if (SC.id === 'hub_city') return;   /* r3.465.0：兩岸城宮門口不放祈願石 */   /* r3.202.0：場景可標記不放祈願石（神社內殿） */ add({ nav: 1, u, k, x, y, save: 1, get label() { return homeHere() ? '祈願・歸城' : '祈願'; },
    run: () => { if (!homeHere()) { pray(); G.DLG.start([{ who: '', text: PRAY }]); return; }
      G.DLG.start([{ choice: [{ label: '祈願', then: [{ do: pray }, { who: '', text: PRAY }] }, { label: '回兩岸城', then: [{ do: () => G.HUB.goCityAt ? G.HUB.goCityAt('shrine') : G.HUB.goCity() }] }].concat(G.NIGHT && G.NIGHT.ok() ? [G.NIGHT.ch()] : [], G.FORGE ? G.FORGE.stoneCh() : [], [{ label: '離開', then: [] }]) }]); } }); }
  // 固定位置：依地圖 id 取種子；從入口附近往內找「路邊」點，避開出口、NPC 站位與主角
  // 路邊點：有遮罩用 snap('edge')；舊版多邊形地圖（第一章）沿垂直方向找到可走區邊界，再往內退 14px
  // 必須整個底座都在可走範圍內（不是只出現在畫面上）：遮罩地圖取離邊 3～6 格（12～24px），多邊形地圖往內退 24px；
  // 並要求底座四周與正前方都可走、且從入口走得到（reach）
  function edgeAt(d, x, y, dir) { let q = null;
    if (d.mask) { const ok = (xx, yy) => { const r = SC.room(xx, yy); return r >= 3 && r <= 6; };
      if (ok(x, y)) q = [x, y]; else for (let r = 6; r <= 60 && !q; r += 6) for (let a = 0; a < 6.283; a += 6 / r) { const xx = x + Math.cos(a) * r, yy = y + Math.sin(a) * r * 0.7; if (ok(xx, yy)) { q = [xx, yy]; break; } } }
    else { if (!SC.walkable(x, y)) return null; let yy = y; while (yy > 4 && yy < d.h - 4 && SC.walkable(x, yy + dir * 4)) yy += dir * 4; q = [x, yy - dir * 24]; }
    if (!q) return null; const [qx, qy] = q;
    for (const [ox, oy] of [[0, 0], [-16, 0], [16, 0], [0, -6], [0, 8], [0, 34], [-30, 30], [30, 30]]) if (!SC.walkable(qx + ox, qy + oy)) return null;
    return q; }
  // 從入口做一次 8px 格點洪水填充，回傳可到達判斷（每張圖只算一次）
  function reachFrom(d, s) { const S = 8, W = Math.ceil(d.w / S), H = Math.ceil(d.h / S), seen = new Uint8Array(W * H), Q = [];
    const at = (x, y) => [Math.min(W - 1, Math.max(0, (x / S) | 0)), Math.min(H - 1, Math.max(0, (y / S) | 0))];
    const [sx, sy] = at(s[0], s[1]); seen[sy * W + sx] = 1; Q.push(sx, sy);
    for (let i = 0; i < Q.length; i += 2) { const cx = Q[i], cy = Q[i + 1];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const k = ny * W + nx;
        if (seen[k] || !SC.walkable(nx * S + S / 2, ny * S + S / 2)) continue; seen[k] = 1; Q.push(nx, ny); } }
    return (x, y) => { const [cx, cy] = at(x, y); return !!seen[cy * W + cx]; }; }
  function stoneSpot(d, id, avoid) { let h = 7; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const rnd = () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296);
    const s = d.start || [d.w / 2, d.h * 0.7], nodes = Object.values(d.nodes || {}), far = (q, L, r) => L.every(a => Math.hypot(q[0] - a[0], (q[1] - a[1]) * 1.4) >= r);
    const dir = s[0] < d.w / 2 ? 1 : -1, reach = reachFrom(d, s);
    for (let t = 0; t < 160; t++) { const dx = dir * (150 + rnd() * 420), dy = (t < 100 ? -1 : 1) * (40 + rnd() * 120);   // 先找靠房舍那一側（畫面上方），找不到才用下緣
      const q = edgeAt(d, s[0] + dx, s[1] + dy, dy < 0 ? -1 : 1); if (q && reach(q[0], q[1] + 30) && far(q, avoid, 130) && far(q, nodes, 90) && !(G.OCC && G.OCC.hid(q[0], q[1]) > 0.3)) return q; }   /* 被馬車、攤子擋住的地方不放 */
    for (let t = 0; t < 300; t++) { const q = SC.randSpot('open', rnd, avoid, 140); if (q && reach(q[0], q[1])) return q; } return null; }
  N.homeHere = homeHere; Object.assign(N, { breakable, exitPt, need, unit });
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { en0(id); N.list = []; const d = G.D.scenes[id]; if (!d) return; const rg = REG(d, id), ru = 'pr_' + rg, PL = G.PLACE && G.PLACE[id];
    Promise.all([need(ru), need('pr_deco')]).then(() => { if (SC.id !== id) return; const u = unit(ru), ud = unit('pr_deco'); if (!u) return;
      const avoid = [[G.H.x, G.H.y]].concat(d.portals.map(p => { const q = exitPt(p); return [q.x, q.y]; }));
      if (PL) {   // 手工定點
        if (PL.save) { const q = SC.snap(PL.save[0], PL.save[1], 'open', 80); if (q) saveStone(u, 'save_shrine_' + rg + '_idle', q[0], q[1]); }
        for (const [uu, k, x, y, kind, h] of PL.props || []) { const q = SC.snap(x, y, kind || 'edge', 80), un = uu === 'pr_deco' ? ud : u; if (q && un && un.act[k]) add({ nav: 1, deco: 1, u: un, k, h: h || 0, x: q[0], y: q[1] }); }
        /* r3.107.1：城鎮不放可打破／可撿取的雜物（PL.brk 不再擺） */
        return; }
      if ((d.safe || homeHere() || (d.dungeon && /_01$/.test(id))) && !N.list.some(o => o.save)) { const q = stoneSpot(d, id, avoid); if (q) saveStone(u, 'save_shrine_' + rg + '_idle', q[0], q[1]); }
      if (!d.safe && !d.boss && d.spawn && !(G.OBST && G.OBST.enter(id))) {   // 野外：路邊 2～3 個一組（有登記障礙物擺法的圖由 24_obst 放）
        /* r3.107.1：每張地圖最多 2 個、單獨擺放，彼此至少相隔地圖寬 35%（不再 2～3 個擠在一起） */
        const L = BRK[rg] || BRK.village, put = [], MAXB = d.explore ? 3 : 2;   // r3.108.0：探索區 3 個
        for (let k = 0; k < 16 && put.length < MAXB; k++) { const c = SC.randSpot('edge', null, avoid, 160); if (!c) continue; if (put.some(p => Math.abs(p[0] - c[0]) < d.w * 0.35)) continue; put.push(c); avoid.push(c);
          const b = L[Math.floor(Math.random() * L.length)]; if (u.act[b + '_intact']) breakable(u, b, c[0], c[1]); } }
    });
  };
  N.ensureStone = function () { const id = SC.id, d = G.D.scenes[id]; if (!d || N.list.some(o => o.save)) return; const rg = REG(d, id), ru = 'pr_' + rg;
    Promise.resolve(need(ru)).then(() => { const u = unit(ru); if (!u || SC.id !== id || N.list.some(o => o.save)) return;
      const avoid = [[G.H.x, G.H.y]].concat(d.portals.map(p => { const q = exitPt(p); return [q.x, q.y]; })); const q = stoneSpot(d, id, avoid); if (q) saveStone(u, 'save_shrine_' + rg + '_idle', q[0], q[1]); }); };
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); if (N.list.length && !G.NPC.includes(N.list[0])) G.NPC.push(...N.list.filter(o => !G.NPC.includes(o))); };
  const dn0 = G.drawNpc;
  /* 祈願石頂端的微光：柔邊光點（原本是硬邊圓片，晚上看起來像一顆球） */
  const glim = (x, y, a) => { if (!G.AMBX || !G.AMBX.glow) return; const r = 11 + a * 8; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.drawImage(G.AMBX.glow('255,226,150'), x - r, y - r, r * 2, r * 2); ctx.restore(); };
  G.drawNpc = function (n) { if (!n.nav) return dn0(n); if (n.od) return n.od(n); if (n.save && G.OBJIMG) { const id = SC.id || '', pk = /^O\d/.test(id) ? 'obj_pray_greek' : /^E\d/.test(id) && !/無名之島/.test((G.D.scenes[id] || {}).name || '') ? 'obj_pray_west' : null; if (pk) { G.OBJIMG(n, pk); if (n._top) { const a = 0.35 + 0.3 * Math.sin(G.t * 0.07); glim(n.x, n._top + 8, a); } return; } }   /* r3.658.0：外傳祈願臺（港口／希臘） */ if (n.k === 'sign_village_idle' && SC.id === 'hub_city') return;   /* r3.169.0：兩岸城新圖不畫舊像素立牌（城南告示牌換新圖） */ const hh = drawProp(n.u, n.k, n.x, n.y, n.h);
    if (n.save && hh) { const a = 0.35 + 0.3 * Math.sin(G.t * 0.07), y = n.y - hh * 0.92; glim(n.x, y, a); } };
  const st0 = G.STORY.step.bind(G.STORY);
  G.STORY.step = function () { st0(); if (G.UI.near && !G.UI.near.amb) return; let best = 44 * G.SC.depth(G.H.y), pick = null;
    for (const o of N.list) { if (o.broken || o.deco) continue; const d = Math.hypot(Math.max(0, Math.abs(G.H.x - o.x) - (o.rx || 0)), (G.H.y - o.y) * 1.6); if (d < best) { best = d; pick = o; } }
    if (pick) G.UI.near = { label: pick.label, kind: 'look', run: () => pick.run() }; };
  /* 開機先載常用地區包 */
  setTimeout(() => { need('pr_village'); need('pr_shrine'); need('pr_deco'); }, 300);
})();

/* ==========================================================================
 * 堵住路的東西（r3.844.0）：落石、大樹、藤蔓、蛛網、冰牆、淤泥、山賊路障
 *   ・跟地圖上的妖怪一起抽（355 G.MYE.BL），一張圖最多一處；整條路從上緣到下緣封死，沒打開之前走不過去（可走遮罩 25_walk 暫時挖掉一道，收場一定還原）。
 *   ・擺在路最窄的地方（路太寬的圖不會出現）；有任務在進行的圖不會出現（355 okMap）；被困的人、小祠在另一邊。
 *   ・自己打：走到旁邊揮幾下（普攻、招式都算），先裂開再碎；夥伴在隊上時多一個請他幫忙的選項。
 *   ・台詞：2026-12-25_0920_DIALOGUE_B2_BLOCK_KIDS_v1 第一節。圖：a/p/objs/obj_block_*（完整／裂開／碎掉）。
 * ========================================================================== */
(function bootB() {
  if (!G.MYE || !G.MYE.BL || !G.QSTAGE || !G.QST || !G.QST.Lx || !G.WALK) return G.WAIT(bootB, 150);
  const SC = G.SC, H = G.H, M = G.MYE, X = M.X, { fin, ask, near, elx, nar, say, 蒼, inP, HK, foes, chest } = X, OBJ = n => 'a/p/objs/obj_block_' + n + '.webp', HM = 350;
  /* wk 寬（身高倍率）、rt 圖的高寬比、step 每排間隔、sl 斜度（牆往後退著接）、hw 擋住的半寬、flat 打開後是平的碎屑（留在地上） */
  const K9 = { rock: { wk: 2.5, rt: 0.68, step: 0.95, sl: 0.12, hw: 0.95, jx: 30, sz: 0.24, flat: 1 }, tree: { wk: 3, rt: 0.44, step: 0.72, sl: 0.1, hw: 1.15, jx: 22 }, vine: { wk: 2.2, rt: 0.92, step: 1.05, sl: 0.5, hw: 0.85, jx: 0 }, web: { wk: 2.2, rt: 0.92, step: 1.05, sl: 0.5, hw: 0.85, jx: 0 },
    ice: { wk: 2.3, rt: 0.83, step: 0.95, sl: 0.3, hw: 0.95, jx: 6, flat: 1 }, mud: { wk: 3.7, one: 1, lh: 1.35, sl: 0, hw: 1.2, flat: 1 }, bandit: { wk: 2.9, rt: 0.5, step: 0.85, sl: 0.3, hw: 1.15, jx: 4 } };
  /* 路每一直條的上緣、下緣（只看中間一段）；存起來，每張圖算一次 */
  const COL = {};
  function cols(id) { if (COL[id]) return COL[id]; const d = G.D.scenes[id], o = { def: d }, L = []; if (!d || !d.w) return L; for (let x = Math.round(d.w * 0.3); x <= d.w * 0.7; x += 12) { let a = null, b = 0, t = 0; for (let y = 200; y < d.h; y += 4) if (SC.walkable.call(o, x, y)) { if (a === null) a = y; b = y; t += 4; } if (a !== null && t > (b - a) * 0.7 && b - a >= 60) L.push([x, a, b]); } return (COL[id] = L); }
  /* 哪種地方會有哪種東西：屋裡、木板地都不擺；冰要在雪地或北歐；山洞、黃泉沒有大樹和山賊；淤泥只在泥土路（場景表 217 MAPFX.TAB：粒子|密度|天色|光|地面|） */
  const can = (id, k) => { try { const T = ((G.MAPFX && G.MAPFX.TAB && G.MAPFX.TAB[id]) || '').split('|'), sky = T[2] || '', gr = T[4] || '', in9 = /interior|cave|under/.test(sky), gd = /^G\d/.test(id); if (gr === 'wood' || gr === 'water' || sky === 'interior') return false;
    if (k === 'ice' && !(gd ? !/sand/.test(gr) && /overcast|cool|night|storm|snow/.test(sky) : gr === 'snow')) return false; if ((k === 'tree' || k === 'bandit') && in9) return false; if (k === 'mud' && !/dirt|mud/.test(gr)) return false; return cols(id).some(c => c[2] - c[1] <= HM); } catch (_) { return false; } };
  /* 封路：回傳 W；沒有合適的地方回 null */
  function wall(S, kind) { const K = K9[kind], id = SC.id, d = G.D.scenes[id], bad = x => (G.NPC || []).some(n => n && n.x > -900 && !n.follow && Math.abs(n.x - x) < 90 && !(G.PARTY && G.PARTY.list.includes(n))) ? 120 : 0;
    const c = cols(id).filter(q => q[2] - q[1] <= HM && Math.abs(q[0] - H.x) >= 290).map(q => [q, q[2] - q[1] + Math.abs(q[0] - H.x) * 0.15 + bad(q[0])]).sort((a, b) => a[1] - b[1])[0]; if (!c) return null;
    const [wx, y0, y1] = c[0], dir = wx > H.x ? 1 : -1, ym = (y0 + y1) / 2, cx = y => wx + (Math.max(y0 - 30, Math.min(y1 + 30, y)) - ym) * K.sl * dir, hw = K.hw * HK(ym);
    const k0 = d.mask, W = { kind, K, x: wx, y: ym, y0, y1, dir, hw, cx, on: 1, items: [] };
    { let b = k0; if (!b) { const w = Math.ceil(d.w / 4), h = Math.ceil(d.h / 4), m = new Uint8Array(w * h), o = { def: d }; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = SC.walkable.call(o, x * 4 + 2, y * 4 + 2) ? 1 : 0; b = { w, h, s: 4, m }; }
      const m = b.m.slice(); for (let y = 0; y < b.h; y++) { const q = cx(y * b.s); for (let x = Math.max(0, Math.floor((q - hw) / b.s)); x <= Math.min(b.w - 1, Math.ceil((q + hw) / b.s)); x++) m[y * b.w + x] = 0; } const k1 = Object.assign({}, b, { m, d: G.WALK.dist(m, b.w, b.h) }); d.mask = k1;
      W.free = () => { if (d.mask === k1) { if (k0) d.mask = k0; else delete d.mask; } W.on = 0; }; S.onEnd(W.free); }
    if (K.one) W.items.push(S.prop(OBJ(kind), wx, y0 - 26, { wk: K.wk, base: 0, ah: y1 - y0 + 62, face: Math.random() < 0.5 ? -1 : 1 }));   /* 一整攤：直的一張圖鋪滿整段路，畫在大家腳下 */
    else { const n = Math.max(2, Math.ceil((y1 - y0) / (K.step * G.HERO_H)) + 1); for (let i = 0; i < n; i++) { const y = y0 + 16 + (y1 + 10 - y0 - 16) * i / (n - 1); W.items.push(S.prop(OBJ(kind), cx(y) + (Math.random() - 0.5) * 2 * K.jx, y, { wk: K.wk * (1 + (Math.random() - 0.5) * (K.sz || 0.1)), base: 1, face: K.jx > 5 && i % 2 ? -1 : 1 })); } }
    /* 閃身、瞬步、被打飛也穿不過去；夥伴也一樣 */
    S.every(() => { if (!W.on) return; const f = o => { const q = cx(o.y); if ((o.x - q) * dir > -hw * 0.92) o.x = q - dir * hw; }; f(H); for (const p of (G.PARTY && G.PARTY.list) || []) f(p); });
    W.set = (img, k) => { W.items = W.items.map(b => { const n = S.prop(OBJ(img), b.x, b.y, { wk: b.wk, base: b.base, face: b.face, ah: b.ah }); S.drop(b); if (!K.one) for (const q of [-0.5, 0.5]) S.smoke(b.x + HK(b.y) * q, b.y, k || 1.2); return n; }); SC.shake = 6; };
    W.open = (img, k) => { W.set(img, k); W.free(); if (!K.flat) W.items.forEach((b, i) => { if (i === 0 || i === W.items.length - 1) return; let q = 1; S.later(24, () => { const f = S.every(() => { q -= 1 / 50; b.a = Math.max(0, q); if (q <= 0) { S.off(f); S.drop(b); } }); }); }); };
    /* 推到路的兩邊 */
    W.aside = cb => { const N = W.items.length; let c9 = N; W.items.forEach((b, i) => { const up = i < N / 2; S.later(4 + (up ? i : N - 1 - i) * 10, () => { elx('drop_dust', b.x, b.y, 30); S.go(b, b.x + dir * 30, up ? y0 - 4 + i * 5 : y1 + 26 - (N - 1 - i) * 5, () => { SC.shake = 4; if (--c9 === 0) { W.free(); cb(); } }, 1.8); }); }); };
    W.far = (dx, y) => near([cx(y === undefined ? ym : y) + dir * (hw + dx), y === undefined ? ym : y], 0, 0); S.hush(true); return W; }
  /* 揮一下算一下：站在旁邊、有出手 */
  function chop(S, W, need, on) { let last = null, t = 0, n = 0; const f = S.every(() => { const a = H.act && /^(atk|skill|ult|heavy)$/.test(H.act.kind) ? H.act : null; if (!a || a === last || S.t - t < 12) { if (!a) last = null; return; } const q = W.cx(H.y); if (Math.abs(H.x - q) > W.hw + HK(H.y) * 1.1) return; last = a; t = S.t; n++; const b = W.items.reduce((p, c) => (Math.abs(c.y - H.y) < Math.abs(p.y - H.y) ? c : p));
      S.cut(q - W.dir * W.hw * 0.6, H.y, 0.5); b.jit = 4; S.later(4, () => { b.jit = -3; }); S.later(8, () => { b.jit = 0; }); if (need.includes(n)) on(n); if (n >= need[need.length - 1]) S.off(f); }); return f; }
  const thanks = (S, W, h, L, o) => { const q = near([H.x, H.y], W.dir * 56, 8); S.walk(h, q[0], q[1], () => { S.face(h, -W.dir); S.say(L, () => { S.later(10, () => S.walk(h, H.x - W.dir * 460, h.n ? h.n.y : H.y, () => S.gone(h), 1.5)); fin(S, o.e, { again: 1, gift: o.gift || 2.2, q: 1, wait: 170 }); }); }, 1.9); };
  const who = (S, W, u, name, p) => { p = p || W.far(60); const h = S.who(u, name, p[0], p[1], { face: -W.dir }); S.act(h, n => { n.x = p[0]; n.y = p[1]; }); return h; };
  const add = (id, g, run) => M.BL.push({ id: 'b_' + id, g, can: m => can(m, id), run: (S, e) => { const W = wall(S, id); if (!W) return S.end(); M.ST.wall = W; run(S, e, W); } });
  /* 走近、按下：台詞＋選項；pal＝[夥伴在隊上, 選項字, 做什麼]。互動點跟著主角的高低，走到哪一段都按得到 */
  const talk = (S, W, label, L, self, pal) => { const K = W.K, run = () => { const P = pal.filter(q => q && q[0]); if (!P.length) return S.say(L, self[2]); ask(S, L, [self].concat(P.map(q => [q[1], [], q[2]]))); }, y = () => Math.max(W.y0 + 14, Math.min(W.y1 - 8, H.y)), m = S.pt('blk', W.cx(W.y) - W.dir * (W.hw + 16), W.y, label, () => { S.rm('blk'); run(); }, { obj: null, free: 1, lh: K.lh || K.wk * K.rt + 0.45 });
    const f = S.every(() => { if (!S.has('blk')) return S.off(f); if (Math.abs(H.x - W.x) > 330) return; m.y += (y() - m.y) * 0.2; m.x = W.cx(m.y) - W.dir * (W.hw + 16); }); };
  const hint = S => G.UI.toast('揮刀打開它');

  add('rock', [1, 4, 5, 12, 'gd'], (S, e, W) => { const h = who(S, W, 'n_handcart_porter', '挑夫'), T = [say('porter_man', '得救了！我喊了半天沒人，都開始跟石頭聊天了。')]; S.here('挑夫', '聲音');
    const open = () => { S.rm('blk'); S.off(f); W.open('rock_done', 1.6); thanks(S, W, h, T, { e }); }, f = chop(S, W, [3, 6], n => { S.rm('blk'); if (n === 3) { W.set('rock_crack', 1); S.say([蒼('裂了。再幾下。')]); } else open(); });
    talk(S, W, '落石', [say('聲音', '有人嗎！我的車過不去！')], ['自己打', [], () => hint(S)], [
      inP('ibaraki') && [1, '請茨木搬開', () => S.say([say('ibaraki', '讓開。這點石頭，還不夠我暖手。')], () => { S.off(f); SC.shake = 6; W.aside(() => thanks(S, W, h, T, { e })); })],
      inP('shiro') && [1, '請白丸撞開', () => S.say([say('shiro', '退後。……從哪裡撞會裂，我最清楚。')], () => { W.set('rock_crack', 1); SC.shake = 9; elx('stomp', W.x, W.y, 30); S.later(30, open); })]]); });
  add('tree', [1, 2, 3, 8, 'gd'], (S, e, W) => { const h = who(S, W, 'n_sohachi', '商隊老闆'), T = [say('caravan_boss', '太好了！這個給你們，路上吃。')]; S.here('商隊老闆');
    const f = chop(S, W, [5], () => { S.rm('blk'); W.open('tree_done', 1.3); thanks(S, W, h, T, { e }); });
    talk(S, W, '倒下的大樹', [say('caravan_boss', '這棵樹昨晚倒的！貨再晚一天就要爛了！')], ['自己砍', [], () => hint(S)], [
      inP('hayate') && [1, '請颯推開', () => S.say([say('hayate', '它本來就快滾了，我再幫它一把。')], () => { S.off(f); elx('wing_gust', W.x, W.y - 20, 50); W.aside(() => S.say([nar('（大樹滾到路邊。）'), say('hayate', '看吧，一片葉子都沒掉。')], () => { elx('leaf_smoke', H.x - H.face * 40, H.y - 60, 60); S.later(26, () => S.say([nar('（一堆葉子掉在他頭上。）')], () => thanks(S, W, h, T, { e }))); })); })]]); });
  add('vine', [1, 3, 6, 8, 11], (S, e, W) => { const p = W.far(96, W.y0 + 34), sh = S.prop('a/p/objs/obj_hokora_ts.webp', p[0], p[1], { wk: 0.9 }); void sh;
    const box = () => { S.say([nar('（後面是一座很久沒人來的小祠。供桌上有一個小箱子。）')], () => { const c = chest(S, p[0] + W.dir * 40, p[1] + 14); S.pt('c', c.x, c.y + 16, '小箱子', () => { S.rm('c'); c.open(); fin(S, e, { again: 1, gift: 2.6, q: 2, wait: 120 }); }, { obj: null, free: 1 }); }); };
    const f = chop(S, W, [4], () => { S.rm('blk'); W.open('vine_done', 1.2); S.say([nar('（藤蔓一動，裡面有東西醒了。）')], () => S.fight('藤蔓裡的妖怪', [{ t: foes(), n: 5 }], box)); });
    talk(S, W, '藤蔓牆', [], ['自己砍', [], () => hint(S)], [
      inP('kuzuha') && [1, '請葛葉燒掉', () => S.say([say('kuzuha', '火小一點，牠們就不會醒。')], () => { S.off(f); W.items.forEach((b, j) => S.later(j * 14, () => elx('fire_burst', b.x, b.y - 30, 40))); S.later(56, () => { W.open('vine_done', 0.8); S.say([nar('（藤蔓一條一條安靜地燒光了。）'), say('kuzuha', '……噓。走吧。')], box); }); })]]); });
  add('web', [1, 8, 9, 11], (S, e, W) => { const b = W.items[W.items.length >> 1], h = who(S, W, 'n_jinpei', '採藥人', [b.x, b.y - 5]), T = [say('herb_picker', '謝謝！斗笠不要了，送給蜘蛛吧。')]; S.here('採藥人');
    const f = chop(S, W, [4], () => { S.rm('blk'); W.open('web_done', 1); S.say([nar('（網一震，大蜘蛛從上面下來了。）')], () => { S.walk(h, W.far(170)[0], W.y, null, 2.4); S.fight('大蜘蛛', [{ t: ['kogumo', 'kumohei'], n: 4, elite: '大蜘蛛', eliteT: 'jorogumo', eliteK: 3 }], () => thanks(S, W, h, T, { e, gift: 2.6 })); }); });
    talk(S, W, '蛛網牆', [say('herb_picker', '救命……別拉我的斗笠，它也黏住了……')], ['自己砍', [], () => hint(S)], [
      inP('kuzuha') && [1, '請葛葉燒掉', () => S.say([say('kuzuha', '別動。燒到頭髮，我可不賠。')], () => { S.off(f); W.items.forEach((q, j) => S.later(j * 12, () => elx('fire_burst', q.x, q.y - 40, 40))); S.later(56, () => { W.open('web_done', 0.7); thanks(S, W, h, T, { e }); }); })]]); });
  add('ice', ['gd', 6], (S, e, W) => { const h = who(S, W, 'n_t_human_carrier', '旅人'), T = [say('traveler_man', '我躲進來避風雪，睡一覺起來，門口就結冰了。')]; S.here('旅人');
    const f = chop(S, W, [3, 6], n => { S.rm('blk'); if (n === 3) W.set('ice_crack', 0.8); else { W.open('ice_done', 1.2); thanks(S, W, h, T, { e }); } });
    talk(S, W, '冰牆', [], ['自己打', [], () => hint(S)], [
      inP('kuzuha') && [1, '請葛葉融開', () => S.say([say('kuzuha', '這種冰，摸一下就好了。')], () => { S.off(f); W.items.forEach((q, j) => S.later(j * 10, () => elx('fire_burst', q.x, q.y - 40, 50))); S.later(50, () => { W.open('ice_done', 1); S.say([nar('（她把手貼上去。冰從中間化開一個洞。）'), 蒼('手給我看。'), say('kuzuha', '……不冰啦。')], () => thanks(S, W, h, T, { e })); }); })]]); });
  add('mud', [2, 5, 10], (S, e, W) => { const dir = W.dir, h = who(S, W, 'n_old_man', '推車的老伯', W.far(40)), cart = S.prop('a/p/objs/obj_log_cart.webp', W.cx(W.y) - dir * 6, W.y, { wk: 1.5, face: dir }); S.here('推車的老伯');
    const T = [say('cart_uncle', '輪子又會轉了！')], go = L => S.go(cart, W.cx(W.y) + dir * (W.hw + 60), cart.y, () => { S.say(L, () => { S.walk(h, W.x + dir * 480, W.y, () => S.gone(h), 1.3); S.go(cart, W.x + dir * 440, cart.y, () => S.drop(cart), 1.3); fin(S, e, { again: 1, gift: 2.2, q: 1, wait: 190 }); }); }, 1.1);
    const push = () => { W.free(); let n = 0; const one = () => S.pt('p', cart.x - dir * 62, cart.y + 3, '推車', () => { S.rm('p'); n++; SC.shake = 3; elx('drop_dust', cart.x, cart.y, 30); S.go(cart, cart.x + dir * 26, cart.y, () => (n < 3 ? one() : go(T)), 1); }, { obj: null, free: 1 }); one(); };
    talk(S, W, '淤泥', [say('cart_uncle', '別過來！越踩越深！')], ['自己來', [], push], [
      inP('shion') && [1, '請汐音把水引走', () => S.say([say('shion', '水只是找不到路。我帶它走。')], () => { elx('water_jet', W.x, W.y - 10, 60); S.later(50, () => { W.open('mud_done', 0.7); S.say([nar('（她輕輕哼了一小段。水慢慢流進旁邊的溝裡。）')], () => go([say('cart_uncle', '輪子又會轉了！姑娘，妳這首歌，能不能教教我們村的水溝？')])); }); })]]); });
  add('bandit', [1, 2, 7, 8, 12], (S, e, W) => { const h = who(S, W, 'n_sohachi', '被綁的商人'), T = [say('bound_merchant', '他們說這條路要收過路費。我說這條路是我爺爺修的，他們就把我綁起來了。')], men = () => (G.CAMP && G.CAMP.guard(SC.id)) || G.MALLY.list.some(s => s.map === SC.id && s.st !== 'dead' && s.name === '士兵'); S.here('被綁的商人', '山賊', '士兵');
    const f = chop(S, W, [3], () => { S.rm('blk'); S.say([say('bandit_man', '誰准你動我們的門！')], () => { W.open('bandit_done', 1.3); S.fight('山賊', [{ t: ['bandit_knife', 'bandit_axe', 'sanzoku'], n: 5 }, { t: ['bandit_archer', 'bandit_knife'], n: 3, elite: '山賊小頭目', eliteT: 'bandit_leader', eliteK: 3 }], () => thanks(S, W, h, T, { e, gift: 2.8 })); }); });
    talk(S, W, '山賊的路障', [], ['自己打', [], () => hint(S)], [men() && [1, '請士兵一起推', () => S.say([say('soldier_man', '一起推！一、二、三！')], () => { S.off(f); W.open('bandit_done', 1.3); S.say([nar('（山賊看到人多，跑了。）')], () => thanks(S, W, h, T, { e })); })]]); });
})();
}));

/* ■ 24_obst
 * 說明    : 野外地圖的障礙物（石頭、倒樹、小船、馬防柵、油甕…）。擺法、機會、大小都在 data/table/24_obst.json。
 *           一、進圖時由 24_nav 放雜物的地方叫 G.OBST.enter：這張圖有登記、沒有任務／事件／頭目 → 抽一種擺法，取代原本隨機放的 2～3 個雜物；有任務的圖照舊。
 *             ・同一張圖 10 分鐘內擺法一樣，過了才重抽，不會跟上一次一樣；每種地圖各有一袋 20 支籤，抽完才重來。
 *             ・避開主角、出入口、祈願石、站著的人、原本就有的固定物件；擺完用 8 點格走一遍，走不到出口或少一大塊就換一組。
 *           二、擋路走 59 的 G.STAND.src（人、妖怪、夥伴同一套）；H 類另外擋箭和子彈（03 projStep、76 projStep、139 shoot、205 prjStep 會問 G.OBST.shot）。
 *           三、妖怪被打飛撞上（03 G.KBX 會問 G.OBST.slam）：多扣一次血、暈 1 秒；大隻的、頭目不受影響。
 *           四、有作用的（F）：油甕（妖怪碰到就燒）、撒菱（走慢）、火藥桶（打破爆炸）、滾木架（往前滾）、米袋（回一點血）。
 *           五、進圖以後才開始演戲、世界事件、頭目戰、護送：整批淡掉、不擋路，結束再回來。
 *           畫在 OCC（跟終章的固定物件同一條路），不放進 G.NPC，任務清人、換角色都不會碰到它。
 * 依賴    : 24_nav（breakable、exitPt）、25_walk（SC.snap）、48_occlude（OCC.add）、69_stand、22_event（EV）、130_icons（ICO.burst）、76_vfx／86_fx2。
 */
G.MOD(245, '24_obst', (function () {
  'use strict';
  const SC = G.SC, H = G.H, N = G.NAV, ctx = G.ctx, T = G.DATA['24_obst'].T, hk = y => G.HERO_H * SC.depth(y), any = L => L[Math.floor(Math.random() * L.length)], R01 = (a, b) => a + Math.random() * (b - a);
  const mix = L => { L = L.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  const GS = [1, 0.64, 0.84, 0.73], LAST = {}, BAG = {};
  let L = [], al = 0, mid = '', FIRE = [], ROLL = [], nN = -1, qb = 0;
  const key = k => 'ob_' + k, war = o => /^war_/.test(o.p), usable = (o, th) => (T.OB[o].m && !T.OB[o].m.includes(th) ? T.OB[o].alt : o);
  /* ---------- 一、這張圖現在能不能擺 ---------- */
  const has = id => !!T.MAP[id] && G.CHEAT.on.obst;
  const evOn = () => { const E = G.EV && G.EV.cur; return !!(E && !E.done); };
  const busyAt = id => { const E = G.EV, w = E && E.world ? E.world() : {}, S = G.SAVE.data; return !!((E && E.busyX && E.busyX(id)) || evOn() || (w.map === id && w.k && !w.done) || (G.MYE && G.MYE.cur) || (S.war && S.war.map === id) || (G.HKID && G.HKID.busy(id)) || (G.GDROAM && G.ROAMIDS && G.ROAMIDS.has(id) && G.GDROAM.busy(id)) || (G.ENDING && G.ENDING.cine)); };
  const hideNow = () => { const B = G.BOSS && G.BOSS.enc, E = G.EV && G.EV.cur, Q = G.QSTAGE; return !!((B && !B.done) || (E && !E.done && !E.quiet) || (G.QWAVE && G.QWAVE.on) || (Q && (Q.Z || Q.C || Q.K || Q.R)) || (G.KENGO && G.KENGO.on) || (G.ENDING && G.ENDING.cine) || qb); };
  /* ---------- 二、抽擺法、換成座標 ---------- */
  function cols(d) { const o = {}; let a = 1e9, b = -1; for (let x = 0; x < d.w; x += 8) { let y0 = 0, y1 = 0, n = 0; for (let y = 200; y < d.h; y += 4) if (SC.walkable(x, y)) { if (!n) y0 = y; y1 = y; n++; } if (n > 30) { o[x] = [y0 + 14, y1 - 10]; a = Math.min(a, x); b = Math.max(b, x); } } return { o, a: a + 40, b: b - 40 }; }
  function build(set, th, C) { const A = T.TH[th], K = { R: any(A.R) }, lp = any(A.L), out = []; K.L = lp[0]; K.l = lp[1]; K.B = any(A.B); const gs = Math.random() < 0.5 ? GS : [GS[1], GS[0], GS[3], GS[2]];
    const px = u => Math.round((C.a + (C.b - C.a) * u) / 8) * 8, kind = r => (r[0] === '=' ? usable(r.slice(1), th) : K[r]), long = k => /^(tree|log|pillar)$/.test(k), tilt = k => (long(k) ? R01(6, 20) : k === 'skiff' ? R01(4, 13) : 0) * (Math.random() < 0.5 ? -1 : 1) * Math.PI / 180;
    const mk = (r, x, y, g, rel) => { const k = kind(r), o = T.OB[k], free = r[0] !== '='; return { k, x, y, w: +(o.w * rel * (free && /^[RL]$/.test(r) ? gs[g] * R01(0.95, 1.06) : 1)).toFixed(2), an: free ? tilt(k) : 0, fl: free ? (Math.random() < 0.5 ? 1 : 0) : g }; };
    for (const [r, u, v, g, rel, sat] of set) { const x = px(u), c = C.o[x]; if (!c) continue;
      if (r === 'B') { out.push({ b: K.B, x, y: c[0] + (c[1] - c[0]) * v }); continue; }
      if (r === 'G') { /* 關口：上、下兩段排滿，中間留 v 成的缺口；一排一排往後退著接，中間沒有縫 */ const B = c[1] - c[0], gp = Math.max(B * v, 3.2 * G.HERO_H), m = (c[0] + c[1]) / 2, st = 0.6 * G.HERO_H; for (let y = c[0] - 6; y < m - gp / 2; y += st * SC.depth(y)) out.push({ k: 'fence', x: x + (m - gp / 2 - y) * 0.95, y, w: T.OB.fence.w, an: 0, fl: 0 }); for (let y = c[1] + 8; y > m + gp / 2; y -= st * SC.depth(y)) out.push({ k: 'fence', x: x + (y - m - gp / 2) * 0.95, y, w: T.OB.fence.w, an: 0, fl: 0 }); continue; }
      const M = mk(r, x, c[0] + (c[1] - c[0]) * v, g, rel); out.push(M);
      for (const [r2, dx, dy, q] of sat || []) { const s = mk(r2, 0, 0, g, q); s.x = M.x + dx * (M.w + s.w) / 2 * hk(M.y); s.y = Math.max(c[0], Math.min(c[1], M.y + dy * hk(M.y))); out.push(s); } }
    return out; }
  const feet = o => { const D = T.OB[o.k]; return D && D.s ? G.STAND.feet(D.s, o.x, o.y, o.w / G.STAND.wide(D.s) * SC.depth(o.y) * (o.fl ? -1 : 1), o) : []; };
  /* 不能擋到的地方：[x, y, 橫向要空多少（主角高）, 直向] */
  function keep(d) { const P = [[H.x, H.y, 1.2, 0.7]]; for (const p of d.portals || []) { const q = N.exitPt(p); P.push([q.x, q.y, 2, 1.1]); if (p.arrival) P.push([p.arrival[0], p.arrival[1], 2, 1.1]); } for (const o of N.list) P.push([o.x, o.y, 1, 0.6]); for (const q of (G.TIDESEAT && G.TIDESEAT()) || []) P.push([q[0], q[1], 1.5, 1.2]);   /* 第 10 章的避潮台 */
    for (const n of G.NPC) if (n && n.x > -900 && !n.nav && !n.follow && !n.fly) P.push([n.x, n.y, 1, 0.6]); return P; }
  const hitP = (F, P) => P.some(([x, y, rx, ry]) => { const k = hk(y); return F.some(q => Math.hypot((x - q.x) / (q.ax + rx * k), (y - q.y) / (q.ay + ry * k)) < 1); });
  /* 從主角站的地方走一遍：每個出口都到得了，而且沒有被圍起來的一大塊 */
  function open9(d, F, P) { const g = 8, w = Math.ceil(d.w / g), h = Math.ceil(d.h / g), M = new Uint8Array(w * h); let all = 0;
    for (let j = 25; j < h; j++) for (let i = 0; i < w; i++) { const x = i * g + 4, y = j * g + 4; if (!SC.walkable(x, y)) continue; const k = hk(y); let b = 0; for (const q of F) { const ax = q.ax + 0.34 * k, ay = q.ay + 0.13 * k, dx = x - q.x, dy = y - q.y; if (dx < ax && dx > -ax && dy < ay && dy > -ay && Math.hypot(dx / ax, dy / ay) < 1) { b = 1; break; } } M[j * w + i] = b ? 3 : 1; }
    const near = (x, y) => { const i = Math.round((x - 4) / g), j = Math.round((y - 4) / g); for (let r = 0; r < 9; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const c = (j + b) * w + i + a; if (i + a >= 0 && i + a < w && (M[c] & 1) && M[c] !== 3) return c; } return -1; };
    const flood = (s, ok, f) => { const Q = [s], S = new Uint8Array(w * h); S[s] = 1; while (Q.length) { const c = Q.pop(), i = c % w; f(c); for (const e of [i ? c - 1 : -1, i < w - 1 ? c + 1 : -1, c - w, c + w]) if (e >= 0 && e < S.length && !S[e] && ok(M[e])) { S[e] = 1; Q.push(e); } } return S; };
    const s = near(H.x, H.y); if (s < 0) return false; let n = 0; flood(s, v => v > 0, c => { if (M[c] === 1) all++; }); const S = flood(s, v => v === 1, () => n++);
    if (n < all * 0.93) return false; for (const p of d.portals || []) { const q = N.exitPt(p), c = near(q.x, q.y); if (c < 0 || !S[c]) return false; } return true; }
  function fit(d, set, th, C, P, S0) { const out = [], F = []; for (const o of build(set, th, C)) { const x0 = o.x; let ok = 0;
      for (const dx of o.k === 'fence' ? [0] : [0, 40, -40, 80, -80, 120, -120]) { o.x = x0 + dx; if (!SC.walkable(o.x, o.y)) continue; const f = o.b ? [{ x: o.x, y: o.y, ax: 0.3 * hk(o.y), ay: 0.12 * hk(o.y) }] : feet(o); const k = hk(o.y); if (hitP(f, P) || S0.some(s => f.some(q => Math.hypot((s.x - q.x) / (q.ax + s.ax + 0.3 * k), (s.y - q.y) / (q.ay + s.ay + 0.45 * k)) < 1))) continue; if (dx && out.some(b => b.k && b.k !== 'fence' && Math.hypot((b.x - o.x) / ((b.w + (o.w || 0.6)) * 0.36 * k), (b.y - o.y) / (0.9 * k)) < 1)) continue;   /* 為了讓位挪過來的，不疊在自己人身上 */ ok = 1; out.push(o); if (!o.b) F.push(...f); break; }
      if (!ok && o.k === 'fence') return null; }
    return out.some(o => o.k) || !set.some(e => e[0] !== 'B') ? (open9(d, F, P) ? out : null) : null; }
  function pick(id, th) { const la = LAST[id], f = OB.force; if (f) return [[f, mix(T.SET[f].map((_, i) => i))]]; let B = BAG[th]; if (!B || !B.length) { B = BAG[th] = []; const od = T.ODD[T.TH[th].o]; for (const k in od) for (let i = 0; i < od[k]; i++) B.push(k); BAG[th] = B = mix(B); }
    let i = B.findIndex(k => !la || k !== la.lk); if (i < 0) i = 0; const lk = B.splice(i, 1)[0]; return [lk].concat(mix(Object.keys(T.ODD[T.TH[th].o]).filter(k => k !== lk && (!la || k !== la.lk)))).map(k => [k, mix(T.SET[k].map((_, j) => j))]); }
  /* ---------- 三、進圖 ---------- */
  function enter(id) { L = []; FIRE = []; ROLL = []; al = 0; mid = ''; if (!has(id) || busyAt(id)) return false; const d = SC.def, th = T.MAP[id], P = keep(d), S0 = G.STAND.solids().filter(q => !(q.o && q.o.nav)).slice(), la = LAST[id]; let got = null;
    if (la && !OB.force && Date.now() - la.t < 600000) got = la; else { const C = cols(d); if (C.b < 0) return false; for (const [lk, gs] of pick(id, th)) { for (const gi of gs) { const q = fit(d, T.SET[lk][gi], th, C, P, S0); if (q) { got = LAST[id] = { lk, gi, L: q, t: Date.now() }; break; } } if (got) break; } }
    if (!got) return false; OB.cur = got.lk + (got.gi + 1); const ks = [...new Set(got.L.filter(o => o.k && !war(T.OB[o.k])).map(o => o.k))].concat(got.L.some(o => o.k === 'logs') ? ['logs2'] : [], got.L.some(o => o.k === 'powder') ? ['powder2'] : []);
    const src = k => 'a/' + (k === 'logs2' ? 'p/objs/camp_logtrap_done' : k === 'powder2' ? 'p/objs/camp_pi_powder_done' : T.OB[k].p) + '.webp', bk = [...new Set(got.L.filter(o => o.b).map(o => o.b))], wait = ks.map(k => G.ASSET.img(key(k), src(k)));
    for (const b of bk) { const D = T.BK[b]; wait.push(D.p ? G.ASSET.img(key(b), 'a/' + D.p + '.webp') : N.need('pr_' + D.b.split('_')[1])); } if (got.L.some(o => o.k && war(T.OB[o.k]))) G.VX.x2('x2_war');
    Promise.all(wait).then(() => { if (SC.id !== id || SC.def !== d) return; mid = id; qb = 0; G.STAND.re(); al = SC.trans || G.t - (OB._t || 0) < 90 ? 1 : 0; L = got.L.filter(o => o.k && !o.gone && !(la === got && hitP(feet(o), P)));
      for (const o of got.L) if (o.b) { const D = T.BK[o.b]; if (D.p) N.breakable(null, D.b, o.x, o.y, { k: D.p.split('/').pop(), label: D.n, od: n => n.broken || pic(key(o.b), n.x, n.y, D.w, 0, 0, 1) }); else N.breakable(N.unit('pr_' + D.b.split('_')[1]), D.b, o.x, o.y); }
      for (const o of L) { o.al = 1; if (T.OB[o.k].t === 'F' && o.k !== 'cal') act(o); }
      for (const e of G.E) if (e.st !== 'dead' && !e.boss && !e.bb && G.STAND.inside(e.x, e.y)) { const q = SC.snap(e.x, e.y, 'open', 220); if (q) { e.x = q[0]; e.y = q[1]; } } }).catch(x => console.warn('obst', x)); return true; }
  /* ---------- 四、打得動的 ---------- */
  const OFF = o => { if (o.off) return false; o.off = 1; o.gone = 1; o.offT = G.t; if (o.n) { N.list = N.list.filter(q => q !== o.n); G.NPC = G.NPC.filter(q => q !== o.n); } return true; };
  const RUN = { oil: o => burn(o), powder: o => boom(o), logs: o => roll(o), rice: o => { if (!OFF(o)) return; SC.shake = 4; G.AU && G.AU.sfx && G.AU.sfx('hit'); G.VX.debris2({ x: o.x, y: o.y, n: 4, spd: 0.6, k: 0.7 }); const v = Math.round(H.hpMax * 0.1); H.hp = Math.min(H.hpMax, H.hp + v); G.NUMS.push({ x: H.x, y: H.y - hk(H.y) - 8, v: '+' + v, heal: true, t: 0 }); } };
  function act(o) { const D = T.OB[o.k]; o.n = { nav: 1, k: D.p.split('/').pop(), x: o.x, y: o.y, label: D.n, rx: o.w * 0.5 * hk(o.y), od: () => {}, run: () => RUN[o.k](o) }; N.list.push(o.n); G.NPC.push(o.n); }
  const foes = (x, y, r) => G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && Math.hypot(e.x - x, (e.y - y) * 1.6) < r), hurt = (e, m, big) => { G.damageOni(e, m, !!big, false, { rune: 1 }); };
  const chain = (x, y, t) => G.STORY.later(t, () => { for (const o of L) if (!o.off && Math.hypot(o.x - x, (o.y - y) * 1.4) < 210) { if (o.k === 'oil') burn(o); else if (o.k === 'powder') boom(o); } });
  function burn(o) { if (!OFF(o)) return; const k = SC.depth(o.y); G.VX.s2('fx_blast', { x: o.x, y: o.y, k: 1.3, life: 24 }); for (const [dx, dy] of [[0, 0], [-46, 8], [46, 6]]) G.VX.burn2({ x: o.x + dx * k, y: o.y + dy * k, r: 1, life: 240 }); SC.shake = Math.max(SC.shake || 0, 4); FIRE.push({ x: o.x, y: o.y, r: 105 * k, t: 240 }); chain(o.x, o.y, 18); }
  function boom(o) { if (!OFF(o)) return; G.VX.blast({ x: o.x, y: o.y, r: 1.6 }); SC.shake = Math.max(SC.shake || 0, 8); const k = SC.depth(o.y); for (const e of foes(o.x, o.y, 170 * k)) { hurt(e, 3, 1); e.kb = Math.sign(e.x - o.x || 1) * 9 / (e.ratio || 1); }
    if (Math.hypot(H.x - o.x, (H.y - o.y) * 1.6) < 96 * k) G.hurtHero(Math.round(H.hpMax * 0.1 / Math.max(0.2, 1 - G.RPG.S.def / (G.RPG.S.def + G.DEFK()))), o.x); chain(o.x, o.y, 14); }
  function roll(o) { if (!OFF(o)) return; const dir = H.x < o.x ? 1 : -1; SC.shake = 6; G.AU && G.AU.sfx && G.AU.sfx('hit'); for (let i = 0; i < 3; i++) ROLL.push({ x: o.x + dir * i * 20, y: o.y + 8 + (i - 1) * 24, dir, t: -i * 8, hs: new Set(), a: 1 }); }
  /* ---------- 五、每格 ---------- */
  function step() { if (!mid) return; if (SC.id !== mid) { L = []; FIRE = []; ROLL = []; mid = ''; return; }
    if (G.t % 60 === 0) qb = G.EV && G.EV.busyX && G.EV.busyX(mid) ? 1 : 0;   /* 走進來以後才接到、會用到這張圖的任務 */ const to = hideNow() ? 0 : 1; al += Math.max(-0.04, Math.min(0.04, to - al)); for (const o of L) if (o.n) o.n.deco = al < 0.5 ? 1 : 0;
    if (G.t % 30 === 0 && G.NPC.length !== nN) { nN = G.NPC.length; const P = G.NPC.filter(n => n && n.x > -900 && !n.nav && !n.follow && !n.deco && !n.walking && n.st !== 'walk' && !(G.PARTY && G.PARTY.list.includes(n))).map(n => [n.x, n.y, 0.3, 0.2]); if (P.length) for (const o of L) if (!o.off && hitP(feet(o), P)) { OFF(o); o.out = 1; } }   /* 後來才站出來的人：那一件自己收掉 */
    for (const o of L) if (o.off && (o.out || G.t - o.offT > 150)) o.al = Math.max(0, o.al - 0.03); if (G.t % 60 === 0) L = L.filter(o => o.al > 0);
    if (al >= 0.5 && G.t % 10 === 0) for (const o of L) { if (o.off) continue; if (o.k === 'cal') for (const e of foes(o.x, o.y, o.w * 0.5 * hk(o.y))) { if (e.bb || e.boss) continue; e.db = e.db || {}; e.db.slow = Math.max(e.db.slow || 0, 55); e.slowT = Math.max(e.slowT || 0, 30); } else if (o.k === 'oil' && foes(o.x, o.y, 46 * SC.depth(o.y)).length) burn(o); }
    for (const f of FIRE) if (--f.t % 30 === 0) for (const e of foes(f.x, f.y, f.r)) { const kb = e.kb; G.damageOni(e, 0.35, false, false, { rune: 1, dot: 1 }); e.kb = kb; } if (FIRE.length) FIRE = FIRE.filter(f => f.t > 0);
    for (const r of ROLL) { if (++r.t < 0) continue; r.x += r.dir * 7.5; if (r.t > 74 || !SC.walkable(r.x, r.y)) { r.a -= 0.06; continue; } if (r.t % 8 === 0) G.FX.push({ k: 'dust', x: r.x - r.dir * 20, y: r.y, t: 0, life: 16 }); for (const e of G.E) if (e.st !== 'dead' && e.hp > 0 && !r.hs.has(e) && Math.abs(e.x - r.x) < 40 && Math.abs(e.y - r.y) < 30) { r.hs.add(e); hurt(e, 1.5, 1); if (!e.bb && !e.boss) { e.kb = r.dir * 9 / (e.ratio || 1); e.stun = Math.max(e.stun || 0, 40); } } } if (ROLL.length) ROLL = ROLL.filter(r => r.a > 0); }
  /* ---------- 六、擋箭、撞上去 ---------- */
  const inF = (o, x, y, ax, ay) => { const k = hk(o.y); return Math.abs(x - o.x) < o.w * k && Math.abs(y - o.y) < k && feet(o).some(q => Math.hypot((x - q.x) / (q.ax + ax * k), (y - q.y) / (q.ay + ay * k)) < 1); };
  function shot(x, y, z) { if (!L.length || al < 0.5) return false; for (const o of L) if (!o.off && T.OB[o.k].t === 'H' && inF(o, x, y, 0, 0.08)) { const t = o.cT || 0; if (G.t - t > 6) { o.cT = G.t; if (G.ICO) G.ICO.burst({ x, y }, 'fxp_rock_chip', 2, { z: z ? z / hk(y) : 0.5, k: 0.7 }); } return true; } return false; }
  function slam(e, nx) { if (!L.length || al < 0.5 || e.bb || e.boss || e.st === 'dead') return false; for (const o of L) { if (o.off || o.k === 'cal' || !inF(o, nx, e.y, 0.1, 0.04) || Math.abs(nx - o.x) > Math.abs(e.x - o.x)) continue;
      const v = Math.abs(e.kb) * (e.ratio || 1), big = e._fc === 'giant' || (e.ratio || 1) > 1.6; e.kb = 0; if (o.k === 'oil') { burn(o); return true; } if (o.k === 'powder' && v >= 0.075 * hk(e.y)) { boom(o); return true; } if (v < 0.075 * hk(e.y) || big || (e._obT || 0) > G.t || !(e.hp > 0)) return true; e._obT = G.t + 90;
      hurt(e, o.k === 'abatis' ? 1.6 : 1, 1); e.kb = 0; e.stun = Math.max(e.stun || 0, 60); SC.shake = Math.max(SC.shake || 0, 4); if (G.ICO) G.ICO.burst({ x: nx, y: e.y }, 'fxp_rock_chip', 4, { z: 0.6 }); G.FX.push({ k: 'dust', x: nx, y: e.y, t: 0, life: 18 }); return true; } return false; }
  /* 妖怪往 f 那邊退，1.5 個主角高以內會不會撞到東西（330 G.BLOW 用） */
  const back = (e, f) => { if (!L.length || al < 0.5) return false; const k = hk(e.y); return L.some(o => !o.off && o.k !== 'cal' && feet(o).some(q => { const d = (q.x - e.x) * f - q.ax; return d > -0.1 * k && d < 1.5 * k && Math.abs(q.y - e.y) < q.ay + 0.02 * k; })); };
  /* ---------- 七、畫 ---------- */
  function pic(k, x, y, w, an, fl, a) { const im = G.IMG[k]; if (!im || a <= 0) return; const q = hk(y), W = w * q, hh = W * im.height / im.width; if (G.shE) G.shE(ctx, x, y - 0.03 * q, W * 0.46, Math.min(0.2 * q, W * 0.11), null, 0.3 * a); ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y - hh / 2); if (an) ctx.rotate(an); if (fl) ctx.scale(-1, 1); ctx.drawImage(im, -W / 2, -hh / 2, W, hh); ctx.restore(); }
  const wk2 = { war_fence: 1.72, war_abatis: 1.28, war_bamboo_cart: 1.3, war_cannon: 1.22, war_ricepile: 0.94, war_oil: 0.51, war_oil_used: 0.51, war_caltrop: 1.06 };   /* 合戰圖集原本的寬（主角高） */
  function draw(o) { const V = SC.view(), D = T.OB[o.k]; if (Math.abs(o.x - SC.cam.x) > V.vw / 2 + o.w * 80) return; const k = hk(o.y), h = G.STAND.tall(D.s) * o.w / (G.STAND.wide(D.s) || 1) * k, k0 = hk(H.y);
    /* 主角走到後面被擋住：變半透明（跟 348、48 同一條規則） */
    const t = h > G.HERO_H * 0.8 && H.y < o.y - 3 && H.y - k0 * 0.55 > o.y - h && Math.abs(H.x - o.x) < o.w * k * 0.42 ? 0.5 : 1; o._a = o._a === undefined ? t : o._a + (t - o._a) * 0.14; const a = o._a * al * o.al; if (a <= 0.01) return;
    if (war(D)) { const n = o.off && o.k === 'oil' ? 'war_oil_used' : D.p; if (o.off && o.k === 'rice') return; if (G.shE && o.k !== 'cal') G.shE(ctx, o.x, o.y - 0.03 * k, o.w * k * 0.44, 0.1 * k, null, 0.28 * a); G.VX.draw2(ctx, n, 0, o.x, o.y, o.w / wk2[D.p], { flip: !!o.fl, a }); return; }
    pic(key(o.k + (o.off && /^(logs|powder)$/.test(o.k) ? '2' : '')), o.x, o.y, o.w, o.an, o.fl, a); }
  function log9(r) { const im = G.IMG[key('logs2')]; if (!im || r.t < 0) return; const w = hk(r.y) * 1.4, sx = im.width * 0.2, sy = im.height * 0.7, sw = im.width * 0.6, sh = im.height * 0.29, h = w * sh / sw; ctx.save(); ctx.globalAlpha *= Math.max(0, r.a); ctx.translate(r.x, r.y - h / 2 - Math.abs(Math.sin(r.t * 0.22)) * 9); ctx.rotate(Math.sin(r.t * 0.22) * 0.06); ctx.drawImage(im, sx, sy, sw, sh, -w / 2, -h / 2, w, h); ctx.restore(); }
  (function hk9() { const OC = G.OCC; if (!OC || !OC.add || !G.STAND || !G.STAND.feet || !G.NPCLIFE) return G.WAIT(hk9, 80); const oa = OC.add.bind(OC);
    OC.add = function (Ls) { oa(Ls); if (!mid || mid !== SC.id) return; for (const o of L) Ls.push({ y: o.k === 'cal' ? -1e6 : o.y, oc: { fn: () => draw(o) } }); for (const r of ROLL) Ls.push({ y: r.y, oc: { fn: () => log9(r) } }); };
    G.STAND.src(put => { if (!mid || mid !== SC.id || al < 0.5) return; for (const o of L) { const s = T.OB[o.k].s; if (s && !o.off) put(s, o.x, o.y, o.w / G.STAND.wide(s) * SC.depth(o.y) * (o.fl ? -1 : 1), o); } });
    const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { const r = ls0.apply(this, arguments); step(); return r; }; const e0 = SC.enter.bind(SC); SC.enter = function () { OB._t = G.t; L = []; mid = ''; return e0.apply(this, arguments); }; })();
  const OB = G.OBST = { T, has, enter, shot, slam, back, force: null, cur: '', re: id => { delete LAST[id]; }, get L() { return L; }, get al() { return al; } };
}));

/* ■ 25_walk
 * 說明    : 可走範圍改用遮罩（a/walk.json：每張圖 1/4 解析度格子，RLE 壓縮）：
 *           ・有遮罩的地圖：SC.walkable 查格子（取代外框＋方塊障礙）；沒有遮罩的沿用舊判定。
 *           ・SC.room(x,y)＝離不可走邊界的格數（距離場）；SC.snap(x,y,種類,半徑) 找最近的「寬敞／邊緣／可走」點。
 *           ・出口線與抵達點依遮罩修正（walk.json portals）。
 *           ・測試頁「顯示可走範圍」：綠＝可走、紅＝不可走、黃＝寬敞區（NPC 生成用）。
 * 依賴    : 18_world（boot 之後）、02_scene、14_cheat（開關）。
 */
G.MOD(250, '25_walk', (function () {
  'use strict';
  const ctx = G.ctx, SC = G.SC;
  const WK = G.WALK = { M: {} };
  function decode(e) { const n = e.w * e.h, m = new Uint8Array(n); let i = 0, v = 0; for (const r of e.m.split(',')) { const L = parseInt(r, 36); if (v) m.fill(1, i, i + L); i += L; v ^= 1; } return m; }
  function dist(m, w, h) { const d = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) d[i] = m[i] ? 255 : 0;   // 兩趟城市距離
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!d[i]) continue; let v = d[i]; if (x > 0) v = Math.min(v, d[i - 1] + 1); else v = 1; if (y > 0) v = Math.min(v, d[i - w] + 1); else v = 1; d[i] = v; }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!d[i]) continue; let v = d[i]; if (x < w - 1) v = Math.min(v, d[i + 1] + 1); else v = 1; if (y < h - 1) v = Math.min(v, d[i + w] + 1); else v = 1; d[i] = v; }
    return d; }
  WK.apply = function (id) { const e = WK.M[id], d = G.D.scenes[id]; if (!e || !d) return; d.mask = e;
    for (const p of d.portals || []) { const o = e.portals && e.portals[p.id]; if (!o) continue; if (o.line && p.line) p.line = o.line; if (o.arrival) p.arrival = o.arrival; }
    for (const k in G.D.scenes) for (const q of G.D.scenes[k].portals || []) if (q.to === id && q.id) { /* 對面進來的抵達點＝本圖對應出口 */ } };
  WK.load = () => Promise.all([fetch('a/place.json?v=' + G.VER).then(r => r.ok ? r.json() : {}).then(j => { G.PLACE = j; }).catch(() => { G.PLACE = {}; }), fetch('a/walk.json?v=' + G.VER).then(r => r.ok ? r.json() : {}).then(j => { for (const id in j) { const e = j[id]; e.m = decode(e); e.d = dist(e.m, e.w, e.h); WK.M[id] = e; WK.apply(id); } })]).catch(e => console.warn('walk', e));
  WK.dist = dist;   // r3.19.3：給 58_forge 修正遮罩後重算
  const boot0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = function () { return boot0().then(r => WK.load().then(() => r)); };
  const cell = (k, x, y) => { const cx = (x / k.s) | 0, cy = (y / k.s) | 0; return cx < 0 || cy < 0 || cx >= k.w || cy >= k.h ? -1 : cy * k.w + cx; };
  const walk0 = SC.walkable;
  SC.walkable = function (x, y) { const k = this.def && this.def.mask; if (!k) return walk0.call(this, x, y); const i = cell(k, x, y); return i >= 0 && k.m[i] === 1; };
  SC.room = function (x, y) { const k = this.def && this.def.mask; if (!k) return this.walkable(x, y) ? 3 : 0; const i = cell(k, x, y), r = i < 0 ? 0 : k.d[i]; return r && G.STAND && G.STAND.inside(x, y) ? 0 : r; };   /* 場景裡的車、攤子、柱子那一塊也算沒有空位（69_stand） */
  /* 附近的牆朝哪裡擋：回傳「離開牆」的方向（單位長）；附近沒有牆＝null */
  SC.edge = function (x, y) { const k = this.def && this.def.mask; if (!k) return null; const cx = (x / k.s) | 0, cy = (y / k.s) | 0; let gx = 0, gy = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const r2 = i * i + j * j; if (!r2 || r2 > 10) continue; const a = cx + i, b = cy + j; if (a >= 0 && b >= 0 && a < k.w && b < k.h && k.m[b * k.w + a] === 1) continue; const w = 1 / r2; gx -= i * w; gy -= j * w; } const L = Math.hypot(gx, gy); return L > 0.15 ? [gx / L, gy / L] : null; };
  /* 最近的符合點：kind＝'open'（離邊 ≥3 格）／'edge'（可走且離邊 ≤2 格）／'walk' */
  SC.snap = function (x, y, kind, R) { R = R || 200; const ok = (xx, yy) => { const r = this.room(xx, yy); return kind === 'open' ? r >= 3 : kind === 'edge' ? r >= 1 && r <= 2 : r >= 1; };
    if (ok(x, y)) return [x, y]; for (let r = 6; r <= R; r += 6) for (let a = 0; a < 6.283; a += 6 / r) { const xx = x + Math.cos(a) * r, yy = y + Math.sin(a) * r * 0.7; if (ok(xx, yy)) return [xx, yy]; } return null; };
  /* 人要站在這裡：能站、而且沒被牆、房子、樹擋住就用這一點；不行就往外找最近的（路人、任務的人、章節開場的人都用這個，不會站進牆裡或站到看不見的地方） */
  SC.stand = function (x, y) { const hid = (a, b) => G.OCC && G.OCC.hid(a, b) > 0.3, q = this.snap(x, y, 'open', 160); if (q && !hid(q[0], q[1])) return q;
    for (let r = 8; r <= 240; r += 8) for (let a = 0; a < 6.283; a += 8 / r) { const X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r * 0.7; if (this.room(X, Y) >= 3 && !hid(X, Y)) return [X, Y]; } return q || this.snap(x, y, 'walk', 260) || [x, y]; };
  /* 隨機寬敞點（NPC／物件生成用） */
  SC.randSpot = function (kind, rnd, avoid, gap) { rnd = rnd || Math.random; const d = this.def; for (let t = 0; t < 300; t++) { const x = 40 + rnd() * (d.w - 80), y = 20 + rnd() * (d.h - 40);
      const r = this.room(x, y); if (kind === 'open' ? r < 3 : kind === 'edge' ? !(r >= 1 && r <= 2) : r < 1) continue; if (avoid && avoid.some(o => Math.hypot(o[0] - x, (o[1] - y) * 1.4) < (gap || 60))) continue; return [x, y]; } return null; };
  /* 顯示可走範圍（測試） */
  let ovC = null, ovId = null;
  function overlay() { const k = SC.def && SC.def.mask; if (!k) return null; if (ovId === SC.id) return ovC; const c = document.createElement('canvas'); c.width = k.w; c.height = k.h; const g = c.getContext('2d'), im = g.createImageData(k.w, k.h);
    for (let i = 0; i < k.w * k.h; i++) { const o = i * 4; if (k.m[i]) { const big = k.d[i] >= 3; im.data[o] = big ? 200 : 40; im.data[o + 1] = 230; im.data[o + 2] = big ? 60 : 80; im.data[o + 3] = 90; } else { im.data[o] = 230; im.data[o + 1] = 40; im.data[o + 2] = 40; im.data[o + 3] = 70; } }
    g.putImageData(im, 0, 0); ovC = c; ovId = SC.id; return c; }
  /* r3.596.0：尋路（流場）——以主角所在格為起點，對可走遮罩做廣度搜尋；遠處的妖怪順著距離遞減的方向走，會繞過河、牆、崖，不會卡在原地或直線硬衝 */
  const FL = { id: null, at: -1, t: -1e9, d: null };
  function flowBuild() { const k = SC.def && SC.def.mask; if (!k) return null; const H = G.H, s = cell(k, H.x, H.y); if (s < 0) return FL.d;
    if (FL.id === SC.id && FL.at === s && FL.d) return FL.d; if (FL.id === SC.id && G.t - FL.t < 20 && FL.d) return FL.d;
    const N = k.w * k.h, D = FL.d && FL.d.length === N ? FL.d : new Int32Array(N); D.fill(-1); const Q = new Int32Array(N); let h = 0, tl = 0; D[s] = 0; Q[tl++] = s;
    while (h < tl) { const i = Q[h++], x = i % k.w, y = (i / k.w) | 0, d = D[i] + 1; for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { if (!ox && !oy) continue; const nx = x + ox, ny = y + oy; if (nx < 0 || ny < 0 || nx >= k.w || ny >= k.h) continue; const j = ny * k.w + nx; if (D[j] >= 0 || k.m[j] !== 1) continue; if (ox && oy && (k.m[y * k.w + nx] !== 1 || k.m[ny * k.w + x] !== 1)) continue; D[j] = d; Q[tl++] = j; } }
    FL.id = SC.id; FL.at = s; FL.t = G.t; FL.d = D; return D; }
  /* 回傳往主角的下一步方向（單位向量），走不到或沒有遮罩回 null */
  G.NAVF = { dir(x, y) { const k = SC.def && SC.def.mask, D = flowBuild(); if (!k || !D) return null; const i = cell(k, x, y); if (i < 0) return null; const cx = i % k.w, cy = (i / k.w) | 0; let b = D[i] >= 0 ? D[i] : 1e9, bx = 0, by = 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { if (!ox && !oy) continue; const nx = cx + ox, ny = cy + oy; if (nx < 0 || ny < 0 || nx >= k.w || ny >= k.h) continue; const d = D[ny * k.w + nx]; if (d >= 0 && d < b) { b = d; bx = ox; by = oy; } }
      if (!bx && !by) return null; const L = Math.hypot(bx, by); return [bx / L, by / L]; }, _d: () => FL,
    /* 從主角走到這裡要走多遠（繞過房子、牆、河算進去）；走不到＝-1 */
    far(x, y) { const k = SC.def && SC.def.mask; if (!k) return Math.hypot(x - G.H.x, y - G.H.y); const D = flowBuild(), i = cell(k, x, y); return D && i >= 0 && D[i] >= 0 ? D[i] * k.s : -1; },
    /* 從一點走到另一點：回傳轉彎點（最後一個＝終點），中間不穿過房子；走不到＝null。人被叫過來、說完走回去用這個（59） */
    path(x0, y0, x1, y1) { const k = SC.def && SC.def.mask; if (!k) return [[x1, y1]]; const s = cell(k, x0, y0), e = cell(k, x1, y1); if (s < 0 || e < 0 || k.m[s] !== 1 || k.m[e] !== 1) return null;
      const see = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (k.s * 0.5)); for (let i = 1; i < n; i++) { const c = cell(k, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); if (c < 0 || k.m[c] !== 1) return false; } return true; }; if (see([x0, y0], [x1, y1])) return [[x1, y1]];
      const N = k.w * k.h, D = PT.d && PT.d.length === N ? PT.d : (PT.q = new Int32Array(N), PT.d = new Int32Array(N)), Q = PT.q, ok = (x, y) => x >= 0 && y >= 0 && x < k.w && y < k.h && k.m[y * k.w + x] === 1; D.fill(-1); let h = 0, t = 0; D[e] = 0; Q[t++] = e;
      while (h < t && D[s] < 0) { const i = Q[h++], x = i % k.w, y = (i / k.w) | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if ((!a && !b) || !ok(x + a, y + b) || (a && b && !(ok(x + a, y) && ok(x, y + b)))) continue; const j = (y + b) * k.w + x + a; if (D[j] < 0) { D[j] = D[i] + 1; Q[t++] = j; } } }
      if (D[s] < 0) return null; const P = []; let i = s; while (i !== e) { const x = i % k.w, y = (i / k.w) | 0; let n = -1, v = D[i]; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if ((!a && !b) || !ok(x + a, y + b) || (a && b && !(ok(x + a, y) && ok(x, y + b)))) continue; const j = (y + b) * k.w + x + a; if (D[j] >= 0 && D[j] < v) { v = D[j]; n = j; } } if (n < 0) return null; i = n; P.push([(i % k.w + 0.5) * k.s, (((i / k.w) | 0) + 0.5) * k.s]); }
      P[P.length - 1] = [x1, y1]; const O = []; let a = [x0, y0], j = 0; while (j < P.length) { let m = j; while (m + 1 < P.length && see(a, P[m + 1])) m++; O.push(P[m]); a = P[m]; j = m + 1; } return O; } };
  const PT = { d: null, q: null };
  /* 妖怪生成：所有呼叫（自動重生、事件、劇情、頭目召喚）都先校正位置 */
  const sp0 = G.spawnOni;
  G.spawnOni = function (x, y, ...a) { if (SC.def && SC.def.mask && SC.room(x, y) < 2) { const p = SC.snap(x, y, 'open', 420) || SC.snap(x, y, 'walk', 700); if (p) { x = p[0]; y = p[1]; } } return sp0(x, y, ...a); };
  const de0 = SC.drawExits.bind(SC);
  SC.drawExits = function () { if (G.CHEAT && G.CHEAT.on.walk) { const c = overlay(); if (c) { ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, 0, 0, c.width * SC.def.mask.s, c.height * SC.def.mask.s); ctx.restore(); }
      else G.txt('（此地圖尚未製作可走遮罩）', G.H.x, G.H.y - 90, 12, '#ffd0c8', 'center'); } return de0(); };
}));

/* ■ 56_camera
 * 說明    : 鏡頭三項優化：
 *           A. 依地圖調預設距離：城鎮／神社（hub_、T_）自動拉近 18%；「遠／中／近」仍可手動切換（在各地圖基準上再調）。
 *           B. 情境自動鏡頭：對話時拉近成特寫（−20%）；戰鬥時依附近敵人分布自動拉遠把敵人框進畫面（最多 +30%），
 *              戰鬥結束後慢慢拉回；過場不自動變焦。
 *           C. 鏡頭前導：移動時鏡頭往前看（走 10%／跑 18% 畫面寬），平順跟隨；對話時鏡頭略下移，主角落在對話框上方。
 * 說明    : 只改 SC.zoom／SC.camTarget／SC.snapCam，並在 SC.step 每格平滑一次（不在 zoom() 內計算，避免每格重算多次）。
 * 依賴    : 02_scene（G.SC）、00_core（G.ZOOMS、G.LW、G.LH）。
 */
G.MOD(580, '56_camera', (function () {
  'use strict';
  const SC = G.SC, H = G.H, TOWN = 0.82, TALK = 0.8, FIGHT_MAX = 1.3;
  const st = { vis: 0, lead: 0, leadY: 0 };
  const mapK = () => SC.def && SC.def.visK ? SC.def.visK : SC.id === 'hub_city' ? 0.68 : /^(hub_|T_)/.test(SC.id || '') ? TOWN : 1;   /* 地圖資料的 visK：這張圖固定看遠一點（一直跑的地圖）；leadX：主角站在畫面偏左，前方多看一段 */   /* r3.220.0：兩岸城人物縮小後，鏡頭再拉近一點 */
  /* r3.206.0：鏡頭微調（設定 › 畫面 ›「鏡頭微調」五段）：在遠／中／近之上再乘一個倍率，−2＝再拉遠 20%… +2＝再拉近 20% */
  const ZK = [1.2, 1.1, 1, 0.9, 0.8]; G.ZOOMK = () => { const v = G.SAVE.data.zk; return ZK[v === undefined ? 2 : Math.max(0, Math.min(4, v))]; };
  /* ---------- 遠近鏡頭 ----------
   * 地面照「離主角多遠」一排一排縮放：往前走，後面的房子跟著變小變遠；往後走就慢慢變大。主角自己的大小幾乎不變。
   *   第 y 排的縮放 s＝1÷(1＋k(Hy−y))，畫面高度 Y＝hs−m(Hy−y)÷(1＋k(Hy−y))；Hy＝主角那一排（由鏡頭位置換算），hs＝它在畫面上的高度。
   *   w＝開啟程度（0＝原本的平面鏡頭）。這張圖有 persp 就從進圖第一格到離開都是 1：劇情、頭目戰也一樣，中途切換會像「平面突然變立體」。
   *   人、怪、物件用 row()＝換成「那一排的普通鏡頭」去畫；地上的圖、預警圈、特效用 layer() 在畫圖那一刻換算。 */
  const P3 = SC.P3 = { w: 0, low: 0.29, rz: 0, K: 1 / 350, SQ: 0.8, sq: 0.8, VIS: [442, 340, 265] };
  /* 哪些地圖用哪一種：1＝側面看的圖（上面是立起來的背景、下面是地面）；2＝整張都是地面、遠的等比例縮小不壓扁（會讓畫在地圖上的房子變形，目前沒有地圖使用）；0＝平面。
   *   一般大小（高 941）的圖和兩張小圖（暴風海礁岩、冥界之門）都是 1，下面這張表另外指定；3000 寬的攻寨、合戰維持平面。地圖資料寫了 persp 的照地圖資料 */
  const PTOWN = {};   /* 要維持平面的地圖寫在這裡（代號: 0）。城鎮、村子已經拆成地面＋物件（48_occlude LAY），照遠近畫；兩岸城的夜間／戰火／重建、後山的夜間還沒拆，用的是一整張圖，自動維持平面 */
  /* 不是分層地圖、但要自己的遠近設定（室內：人比較大、地板比較短，用緩一點的） */
  const PSET = P3.PSET = { Q_yomi_run: { yt: 560, yb: 850, k: 350, sq: 0.8 }, hub_shrine_inner: { yt: 462, yb: 900, k: 1400, sq: 0.95 } };
  P3.mode = () => { const d = SC.def; if (!d) return 0; if (G.OCC && G.OCC.LAY && G.OCC.LAY[SC.id]) return G.OCC.on(SC.id) ? 1 : 0; const t = P3.TOWN[SC.id]; return t !== undefined ? t : d.persp !== undefined ? d.persp : SC.id === 'G15' || SC.id === 'G16' || Math.abs(d.h - 941) < 4 && d.w > 1600 && d.w < 1700 ? 1 : 0; }; P3.TOWN = PTOWN;
  const p3on = () => !!(P3.mode() && !G.SAVE.data.flatcam && !(G.KASSEN && G.KASSEN.c));
  const setMode = () => { P3.iso = P3.mode() === 2; const l = PSET[SC.id] || G.OCC && G.OCC.LAY && G.OCC.on(SC.id); P3.K = P3.iso ? 1 / 620 : 1 / (l ? l.k : 350); P3.sq = l ? l.sq : P3.SQ; };   /* 分層地圖有自己的遠近設定 */
  /* 主角那一排放在畫面多低：平常 0.29、說話時 0.1（不被對話框蓋住）、看向指定地點或秘傳演出時 0（那一點放正中央） */
  const lowT = () => H.act && H.act.mvx && H.act.mvx.hd && !(G.CINE && G.CINE.on) && st.fl ? Math.min(0.4, st.fl / SC.view().vh) : (G.CINE && G.CINE.on) || (G.CAMFOCUS && G.t < G.CAMFOCUS.until) || (G.CAMLOOK && !G.CAMLOOK.dl) || (H.act && H.act.mvx && H.act.mvx.hd) ? 0 : G.DLG && G.DLG.active() ? 0.1 : 0.29;
  const baseVis = () => { const v = G.ZOOMS[G.ZI()].vis; return (P3.w > 0 ? v + (Math.max(v, P3.VIS[G.ZI()]) - v) * P3.w : v) * mapK() * G.ZOOMK(); };
  /* 目標可視高度：基準 × 情境係數 */
  function targetVis() { const b = baseVis();
    if (G.CAMZOOM && G.t < G.CAMZOOM.until && H.act && H.act.mvx && H.act.mvx.hiden) return b * G.CAMZOOM.k;   /* r3.179.0：個別秘傳指定鏡頭距離 */
    if (H.act && H.act.mvx && H.act.mvx.hd) return b * 1.22;   /* r3.177.0：秘傳時鏡頭拉遠，演出放得下 */
    if (G.CAMLOOK) return b * (G.CAMLOOK.z || 1.3);   /* r3.798.0：CAMLOOK.z＝要拉多遠（劇情鏡頭放不下全部人物時再拉遠） */   // r3.56.0：看向指定點（封印石）時拉遠，人和石頭都入鏡
    if (G.STORY && G.STORY.cut) return b;
    if (G.DLG && G.DLG.active()) return b * TALK;
    const s = SC.depth(H.y), R = G.HERO_H * s * 6, L = (G.E || []).filter(e => e.st !== 'dead' && !(e.delay > 0) && Math.hypot(e.x - H.x, (e.y - H.y) * 1.4) < R);
    if (!L.length) return b;
    let x0 = H.x, x1 = H.x, y0 = H.y - G.HERO_H * s, y1 = H.y; for (const e of L) { x0 = Math.min(x0, e.x); x1 = Math.max(x1, e.x); y0 = Math.min(y0, e.y - G.HERO_H * s); y1 = Math.max(y1, e.y); }
    const need = Math.max((y1 - y0) * 1.35, (x1 - x0) * 1.25 * G.LH / G.LW);
    return Math.min(b * FIGHT_MAX, Math.max(b, need)); }
  /* 秘傳、奧義的演出鏡頭（r3.863.0）：從現在的位置用 n 格移過去，先快後慢；n＝0 直接切。演出期間鏡頭照這裡走，不再慢慢追；招式結束自動交還。用法見 77_moves MV2.mx.cam／punch。
   * f 回傳 [x, y, 站在哪一排]：y＝畫面正中間對準的高度。抬高鏡頭是整個畫面往下移，人站的那一排不變（r3.876.0；原本連排也跟著往後走，人變大、掉到畫面外，太陽月亮偏掉） */
  const CN = G.CINE = { on: 0, p: 0, to(f, z, n, T) { const c = SC.cam || { x: H.x, y: H.y }; CN.x0 = c.x; CN.y0 = c.y; CN.v0 = st.vis || baseVis(); CN.l0 = P3.low; CN.h0 = c.y + P3.low * SC.view().vh; CN.g = 0; CN.f = f; CN.z = G.TK && G.TK.LIVE && G.TK.LIVE.on ? Math.max(1, z) : z; /* 天下爭霸好幾位武將一起打：只拉遠，不貼近一個人 */ CN.n = n; CN.T = T || 60; CN.t = 0; CN.on = 1; CN.a = H.act; } };
  function cineStep() { if (!CN.on) { CN.p *= 0.75; return; } if (++CN.t > CN.T || !H.act || H.act !== CN.a || G.mode !== 'play') { CN.on = 0; return; }
    const q = CN.n > 0 ? Math.min(1, CN.t / CN.n) : 1, e = 1 - Math.pow(1 - q, 3), P = CN.f(), d = SC.def, v = CN.v0 + (baseVis() * CN.z - CN.v0) * e; st.vis = v * (1 - CN.p); CN.p *= 0.78;
    const vw = SC.view().vw, vh = SC.view().vh; let L = P3.w > 0.002, x = CN.x0 + (P[0] - CN.x0) * e, y = CN.y0 + (P[1] - CN.y0) * e;
    CN.g = L && P[2] !== undefined ? 1 : 0; if (CN.g) { P3.low = CN.l0 + (Math.max(-0.1, Math.min(0.4, (P[2] - P[1]) / vh)) - CN.l0) * e; y = CN.h0 + (P[2] - CN.h0) * e - P3.low * vh; }
    x = P3.fr > 0.001 ? lk(x, Math.min(d.w / 2, vw / 2), Math.max(d.w / 2, d.w - vw / 2)) : vw >= d.w ? d.w / 2 : Math.max(vw / 2, Math.min(d.w - vw / 2, x)); if (L) L = P3.lim(); y = L ? Math.min(L[1], lk(y, L[0], 1e9)) : vh >= d.h ? d.h / 2 : Math.max(vh / 2, Math.min(d.h - vh / 2, y)); SC.cam.x = x; SC.cam.y = y; }
  /* 秘傳、奧義把背景壓到幾乎全黑的時候，鏡頭可以超出地圖（r3.876.0）：往上抬、拉遠、往兩邊走都不受地圖邊界限制，太陽、月亮才會在畫面正中間。
   *   P3.fr：0＝照平常不露出圖外，1＝完全放開。變亮前的 26 格慢慢收回來，天亮時鏡頭已經在圖裡面；圖的上緣那一段由 76 VX.dim 塗黑接上 */
  P3.fr = 0; const lk = (v, a, b) => v < a ? a + (v - a) * P3.fr : v > b ? b + (v - b) * P3.fr : v;
  const frStep = () => { const V = G.VX, on = V && V.dimA >= 0.8 && V.dimT > 0 && !(G.TK && G.TK.LIVE && G.TK.LIVE.on) ? Math.min(1, V.dimT / 26) : 0; P3.fr = on < P3.fr ? on : P3.fr + (on - P3.fr) * 0.3; };
  SC.zoom = function () { if (P3.rz) return P3.rz; const v = st.vis || baseVis(); return G.LH / (P3.w > 0.002 && P3.vmax && SC.def ? lk(v, 0, P3.vmax()) : v); };
  const ct0 = SC.camTarget.bind(SC);
  /* 遠近鏡頭的中心最高、最低能到哪 */
  P3.lim = function (ob) { const Z = SC.zoom(), vh = G.LH / Z, lo = P3.hyMin(Z) - P3.low * vh; if (ob === undefined) ob = G.DLG && G.DLG.active() ? vh * 0.16 : 0; return [lo, Math.max(lo, P3.hyMax(Z, ob) - P3.low * vh)]; };
  SC.camTarget = function () { const { vw, vh } = SC.view(), d = SC.def; if (!d) return ct0();
    let F = G.CAMFOCUS && G.t < G.CAMFOCUS.until && G.mode === 'play' ? G.CAMFOCUS : null;   /* r3.173.0：演出鏡頭（秘傳） */
    if (!F && G.mode === 'play' && H.act && H.act.mvx && H.act.mvx.hd) {   /* r3.176.0：各武器秘傳通用演出鏡頭——對準主角與附近敵人群的中間，有人被挑飛就往上帶 */
      const k = G.HERO_H * SC.depth(H.y); let n = 0, sx = 0, sy = 0, up = 0; for (const e of G.E || []) { if (e.st === 'dead' || e.delay > 0 || Math.hypot(e.x - H.x, (e.y - H.y) * 1.5) > 6 * k) continue; n++; sx += e.x; sy += e.y; up = Math.max(up, e.lz || 0); }
      if (n) { const fx = H.x * 0.4 + sx / n * 0.6, fy = H.y * 0.4 + sy / n * 0.6 - 0.45 * k - Math.min(1.2 * k, up * 0.6), fl = 0.45 * k + Math.min(1.2 * k, up * 0.6); st.fl = st.fl ? st.fl + (fl - st.fl) * 0.08 : fl; st.fx = st.fx === undefined ? fx : st.fx + (fx - st.fx) * 0.08; st.fy = st.fy === undefined ? fy : st.fy + (fy - st.fy) * 0.08; F = { x: st.fx, y: st.fy }; } } else if (!F) { st.fx = st.fy = undefined; st.fl = 0; }
    const x = F ? F.x : H.x + (st.lead + (d.leadX || 0)) * vw, y = F ? F.y : H.y - 40 * (1 - P3.w) - P3.low * P3.w * vh + st.leadY * (1 - P3.w * 0.6) * vh;
    const ob = G.DLG && G.DLG.active() ? vh * 0.16 : 0;   /* r3.800.0：對話時鏡頭可往地圖下緣外多走一點（會被對話框蓋住），站在地圖最下面的人才不會躲在對話框後面 */
    if (P3.w > 0.002) { const L = P3.lim(ob); return { x: vw >= d.w ? d.w / 2 : Math.max(vw / 2, Math.min(d.w - vw / 2, x)), y: Math.max(L[0], Math.min(L[1], y)) }; }   /* 遠近鏡頭：最下面、最上面都不露出圖外 */
    return { x: vw >= d.w ? d.w / 2 : Math.max(vw / 2, Math.min(d.w - vw / 2, x)), y: vh >= d.h ? d.h / 2 + ob : Math.max(vh / 2, Math.min(d.h - vh / 2 + ob, y)) }; };
  const sn0 = SC.snapCam.bind(SC);
  SC.snapCam = function () { setMode(); P3.w = p3on() ? 1 : 0; P3.low = lowT(); st.vis = targetVis(); st.lead = 0; st.leadY = 0; sn0(); };
  const sp0 = SC.step.bind(SC);
  SC.step = function () { if (SC.def) {
      { const on = p3on() ? 1 : 0; setMode(); P3.w += (on - P3.w) * 0.05; if (Math.abs(on - P3.w) < 0.004) P3.w = on; if (!(CN.on && CN.g)) P3.low += (lowT() - P3.low) * (CN.on ? 0.25 : 0.05); }
      const tv = targetVis(); st.vis = st.vis ? st.vis + (tv - st.vis) * (G.CAMZOOM && G.t < G.CAMZOOM.until ? 0.13 : tv > st.vis ? 0.04 : 0.025) : tv;   // 拉遠快一點、拉回慢一點
      const moving = H.st === 'walk' && !(G.DLG && G.DLG.active()) && !(G.STORY && G.STORY.cut), ux = moving ? (H.ux !== undefined ? H.ux : H.face) : 0, uy = moving ? (H.uy || 0) : 0, k = H.run ? 0.18 : 0.1;
      const talk = G.DLG && G.DLG.active() ? 0.14 : 0;   // 對話時鏡頭下移，讓主角落在對話框上方
      st.lead += (ux * k - st.lead) * 0.035; st.leadY += (uy * k * 0.5 + talk - st.leadY) * 0.035; }
    sp0(); if (SC.def) { frStep(); cineStep(); }
    if (SC.def && P3.w > 0.5 && SC.cam && !(CN.on && P3.fr > 0.001)) { const L = P3.lim(); SC.cam.y = Math.min(L[1], lk(SC.cam.y, L[0], 1e9)); } };   /* 鏡頭是慢慢移過去的，途中也不能露出圖外 */
  G.CAM = st;
  /* ---------- 遠近鏡頭的換算與繪製 ---------- */
  { const ctx = G.ctx, own = Object.prototype.hasOwnProperty; let B = null, sX = 0, sY = 0, lay = null, dpr = 1;
    P3.m = Z => Z * (1 - (1 - P3.sq) * P3.w);
    P3.hy = () => SC.cam.y + P3.low * SC.view().vh;
    /* 牆腳線 P3.yt 以上是立起來的背景：整塊同一個縮放，站在那裡的人和物件也跟背景黏在一起 */
    /* 主角站到牆腳線裡面（後緣是斜的圖）時，從牆腳線開始算，主角不會被放大 */
    /* 前排線 botOf() 以下（最前面的欄杆、橋墩、屋頂、樹叢）也是立起來的：同一個縮放，不會跟著地面斜（r3.862.0）。橋面有直的木板、前面又有欄杆的圖（杉林溪橋、五條大橋）用分層：橋面一路畫到欄杆腳，欄杆另外立著，木板才不會折兩種方向（48_occlude LAY） */
    const cl = y => { const t = P3.yt || 0; return P3.iso ? Math.max(y, t) : Math.min(Math.max(y, t), Math.max(t, botOf())); }, den = y => Math.max(0.18, 1 + P3.K * P3.w * (cl(P3.Hy) - cl(y)));
    P3.s = y => 1 / den(y);
    P3.Y = y => { const g = cl(y), h = cl(P3.Hy), n = den(g); return P3.hs - (P3.iso ? P3.Z * Math.log(n) / (P3.K * P3.w) : P3.mm * (h - g) / n) - (g - y) * P3.Z / n + (h - P3.Hy) * P3.Z; };
    /* 鏡頭最高能到哪：再上去，圖的最上緣就會露出來 */
    let HM = { k: '' }; P3.hyMin = Z => { const k = SC.id + '|' + Z.toFixed(3) + '|' + P3.low.toFixed(3) + '|' + P3.w.toFixed(3) + '|' + P3.K; if (HM.k === k) return HM.v; const sv = [P3.Z, P3.mm, P3.Hy, P3.hs, P3.yt]; P3.Z = Z; P3.mm = P3.m(Z); P3.hs = (0.5 + P3.low) * G.LH; P3.yt = topOf(); let a = 0, b = SC.def.h; P3.Hy = a; if (P3.Y(0) > 0) { for (let i = 0; i < 18; i++) { const c = (a + b) / 2; P3.Hy = c; if (P3.Y(0) > 0) a = c; else b = c; } P3.Hy = b; if (P3.Y(0) > 0.5 || P3.Y(SC.def.h) < G.LH - 0.5) { a = 0; b = SC.def.h; for (let i = 0; i < 18; i++) { const c = (a + b) / 2; P3.Hy = c; if (P3.Y(SC.def.h) > G.LH) a = c; else b = c; } b = a; } /* 圖比畫面矮、上下不能都貼齊時：下緣貼齊畫面（原本會整張圖被推到上面，下面露出一大片黑） */ } else b = 0; [P3.Z, P3.mm, P3.Hy, P3.hs, P3.yt] = sv; HM = { k, v: b }; return b; };
    /* 鏡頭最低能到哪：再下去，圖的最下緣（說話時可以多 ob）就會露出來 */
    let XM = { k: '' }; P3.hyMax = (Z, ob) => { const k = SC.id + '|' + Z.toFixed(3) + '|' + P3.low.toFixed(3) + '|' + P3.w.toFixed(3) + '|' + P3.K + '|' + Math.round(ob || 0); if (XM.k === k) return XM.v; const sv = [P3.Z, P3.mm, P3.Hy, P3.hs, P3.yt], H9 = SC.def.h + (ob || 0); P3.Z = Z; P3.mm = P3.m(Z); P3.hs = (0.5 + P3.low) * G.LH; P3.yt = topOf(); let a = 0, b = H9; for (let i = 0; i < 18; i++) { const c = (a + b) / 2; P3.Hy = c; if (P3.Y(H9) >= G.LH) a = c; else b = c; } [P3.Z, P3.mm, P3.Hy, P3.hs, P3.yt] = sv; XM = { k, v: a }; return a; };
    /* 鏡頭最遠能拉到哪（r3.861.0）：再遠，整張圖的高度就填不滿畫面，上下會露出黑邊（秘傳拉遠鏡頭時）。先把圖的下緣貼齊畫面下緣，看上緣還在不在畫面外 */
    let VM = { k: '' }; P3.vmax = () => { const k = SC.id + '|' + SC.def.h + '|' + P3.low.toFixed(3) + '|' + P3.w.toFixed(2) + '|' + P3.K + '|' + P3.iso + '|' + G.LH + '|' + G.LW; if (VM.k === k) return VM.v; const sv = [P3.Z, P3.mm, P3.Hy, P3.hs, P3.yt], H9 = SC.def.h; P3.hs = (0.5 + P3.low) * G.LH; P3.yt = topOf();
      const ok = v => { P3.Z = G.LH / v; P3.mm = P3.m(P3.Z); let a = 0, b = H9; for (let i = 0; i < 18; i++) { const c = (a + b) / 2; P3.Hy = c; if (P3.Y(H9) > G.LH) a = c; else b = c; } P3.Hy = a; if (P3.Y(0) > -4) return false; if (!P3.iso) { P3.Hy = Math.min(a, botOf()); if (P3.Y(0) > -4) return false; } return true; };   /* 留 4 點餘裕；主角站到前排線那裡，遠景縮得最小、上緣最容易露出來，也要看 */
      let a = 60, b = H9 * 3; for (let i = 0; i < 18; i++) { const c = (a + b) / 2; if (ok(c)) a = c; else b = c; }   /* 從最近開始找：玩家自己把鏡頭調到最遠時，本來的距離就已經超過（迎賓大廳下面一大片黑就是這樣來的） */ [P3.Z, P3.mm, P3.Hy, P3.hs, P3.yt] = sv; VM = { k, v: a }; return a; };
    /* 每一排的左右中心：遠的那一排看得比較寬，走到地圖兩端時會超出圖外。
     *   停住不捲＝近的地面在動、遠的背景停著，像背景跟地面切開；照捲＝要在圖外接一段左右相反的圖，花紋對稱很明顯。
     *   做法：整張地圖從左到右，鏡頭跟著慢慢轉一點（走到左端時略往右看，走到右端時略往左看）。中心位置跟「1÷縮放」成正比，直的東西還是直的，每一排都一起捲，圖外只會露出 OUT 那一小份。
     *   鏡頭拉很遠、整排比地圖還寬時才會用到兩側接出去的圖（最多 EXT） */
    const EXT = 260, OUT = 0.15;
    P3.cx = s => { const c = cxM(s); return P3.fr > 0.001 ? c + (P3.camx - c) * P3.fr : c; };
    const cxM = s => { const w = SC.def.w, h = G.LW / (P3.Z * s) / 2, h0 = Math.min(w / 2, G.LW / P3.Z / 2); if (h0 >= w / 2) return w / 2; const q = Math.max(0, Math.min(1, (P3.camx - h0) / (w - 2 * h0))), a = h0 + (h - h0) * (1 - OUT); return a >= w / 2 ? w / 2 : a + (w - 2 * a) * q; };
    let XT = null, XF = null; const wide = im => { if (XT && XT.im === im) return XT; if (XF && XF.x && XF.x.im === im) return XF.x; const W = SC.def.w, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = iw / W, e = Math.round(EXT * k), c = (XT && XT.c) || document.createElement('canvas'); c.width = iw + e * 2; c.height = ih; const g = c.getContext('2d');
      g.drawImage(im, e, 0); g.save(); g.translate(e, 0); g.scale(-1, 1); g.drawImage(im, 0, 0, e, ih, 0, 0, e, ih); g.restore(); g.save(); g.translate(iw + e * 2, 0); g.scale(-1, 1); g.drawImage(im, iw - e, 0, e, ih, 0, 0, e, ih); g.restore();
      /* 接出去的那一段：離地圖邊越遠越糊、越暗，像視線外的遠景——不然左右對稱的花紋一眼就看出來。糊＝縮成很小再放大（每種手機都能用） */
      { const q = 14, sw = Math.max(2, Math.round((e + 40) / q)), sh = Math.max(2, Math.round(ih / q)), a = document.createElement('canvas'), b = document.createElement('canvas'), ag = a.getContext('2d'), bg = b.getContext('2d'); a.width = sw; a.height = sh; b.width = e; b.height = ih;
        for (const L of [1, 0]) { const x0 = L ? 0 : iw + e - 40; ag.clearRect(0, 0, sw, sh); ag.imageSmoothingQuality = 'high'; ag.drawImage(c, x0, 0, e + 40, ih, 0, 0, sw, sh); bg.globalCompositeOperation = 'source-over'; bg.clearRect(0, 0, e, ih); bg.imageSmoothingQuality = 'high'; bg.drawImage(a, 0, 0, sw, sh, L ? 0 : -40, 0, e + 40, ih);
          const d = bg.createLinearGradient(L ? e : 0, 0, L ? 0 : e, 0); d.addColorStop(0, 'rgba(14,16,20,0)'); d.addColorStop(1, 'rgba(14,16,20,.5)'); bg.fillStyle = d; bg.fillRect(0, 0, e, ih);
          const m = bg.createLinearGradient(L ? e : 0, 0, L ? 0 : e, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(Math.min(0.9, 24 * k / e), 'rgba(0,0,0,1)'); bg.globalCompositeOperation = 'destination-in'; bg.fillStyle = m; bg.fillRect(0, 0, e, ih); g.drawImage(b, L ? 0 : iw + e, 0); } a.width = b.width = 1; }
      c.__v = (c.__v || 0) + 1; return (XT = { im, c, k, e }); };
    const prep = () => { P3.Z = SC.zoom(); P3.mm = P3.m(P3.Z); P3.Hy = P3.hy(); P3.hs = (0.5 + P3.low) * G.LH; P3.camx = SC.cam.x; P3.yt = topOf(); };
    P3.scr = function (x, y, gy) { if (P3.rz) return { x: G.LW / 2 + (x - SC.cam.x) * P3.rz, y: G.LH / 2 + (y - SC.cam.y) * P3.rz }; prep(); const g = gy === undefined ? y : gy, s = P3.s(g), z = P3.Z * s; return { x: G.LW / 2 + (x - P3.cx(s)) * z, y: P3.Y(g) + (y - g) * z }; };
    /* 可走範圍最上緣（含障礙）以上＝遠景，整塊同一個縮放；以下是地面，一排一排縮放 */
    const LY = () => { const l = PSET[SC.id] || G.OCC && G.OCC.LAY && G.OCC.LAY[SC.id]; return l && G.D.scenes[SC.id] === SC.def ? l : null; };   /* 換圖那一刻地圖資料和代號可能還對不上，不能記下來 */
    function topOf() { if (P3.iso) return 0; const d = SC.def, l = LY(); if (l) return l.yt; if (d._ptop === undefined) { if (G.D.scenes[SC.id] !== d) return SC.y0; const F = []; for (let x = 10; x < d.w; x += 20) for (let y = SC.y0; y < SC.y1; y += 2) if (SC.walkable(x, y)) { F.push(y); break; } F.sort((a, b) => a - b); d._ptop = Math.round(F.length ? F[Math.floor((F.length - 1) * 0.8)] : SC.y0); } return d._ptop; }   /* 牆腳線：八成的地方從這裡開始是地面（取太高，房子底部會跟上半截分開動） */
    /* 每一直排最前面走得到的地方，取偏後面的（兩成），橋面短、路面長的圖才會從橋邊開始 */
    function botOf() { const d = SC.def, l = LY(); if (l) return l.yb; if (d._pbot === undefined) { if (G.D.scenes[SC.id] !== d) return SC.y1; const F = []; for (let x = 10; x < d.w; x += 20) for (let y = SC.y1; y > SC.y0; y -= 2) if (SC.walkable(x, y)) { F.push(y); break; } F.sort((a, b) => a - b); d._pbot = F.length ? F[Math.floor((F.length - 1) * 0.2)] : SC.y1; } return d._pbot; }
    /* 一直跑的地圖（def.loop）：幾張同樣大小、左右接得起來的圖輪流接下去，走到哪畫到哪；稜線後面是另一張遠景，捲得比較慢。
     *   loop：{ w 一張多寬, seq:[圖的代號…] 從左到右, far 遠景的代號, fk 遠景捲多快（1＝跟路一樣） } */
    const loopG = (O, sx, sy) => { const W1 = O.w, H9 = SC.def.h, Z = P3.Z, yt = P3.yt, s0 = P3.s(yt), z0 = Z * s0, Y0 = P3.Y(yt), L9 = G.LW, h = L9 / 2 + sx, q0 = ctx.imageSmoothingQuality, ok = i => i && i.complete !== false && i.naturalWidth > 0, F = G.IMG[O.far], R = []; ctx.imageSmoothingQuality = 'medium';
      if (ok(F) && Y0 > 0) { const w = F.naturalWidth * z0, fh = F.naturalHeight * z0; let x = -(((P3.camx * O.fk * z0) % w) + w) % w + sx; for (; x < L9 + 20; x += w) if (x + w > -20) ctx.drawImage(F, x, Y0 - fh + sy, w + 0.7, fh); }
      const gl = G.GLR && G.GLR.quadOk && ok(SC.img) && G.GLR.quadOk(SC.img), st = gl ? 6 : 3; let y = yt, Y = Y0; if (Y < -20) { while (y < H9 && P3.Y(y + 4) < -20) y += 4; Y = P3.Y(y); }
      { let s = P3.s(y), c = P3.cx(s); R.push([y, Y, s, c]); while (Y < G.LH + 14 && y < H9) { let y2 = y + 1, Y2 = P3.Y(y2); while (Y2 - Y < st && y2 < H9) { y2++; Y2 = P3.Y(y2); } y = y2; Y = Y2; s = P3.s(y); c = P3.cx(s); R.push([y, Y, s, c]); } }
      if (gl) G.GLR.zset(yt); const c0 = P3.cx(s0), hw = (L9 / 2 + 20) / z0, i0 = Math.floor((c0 - hw) / W1), i1 = Math.floor((c0 + hw) / W1), n = O.seq.length, T = ctx.getTransform(), ka = T.a, C = 8, P = [0, 0, 0, 0, 0, 0, 0, 0], U = [0, 0, 0, 0, 0, 0, 0, 0];
      for (let i = i0; i <= i1; i++) { let im = G.IMG[O.seq[((i % n) + n) % n]]; if (!ok(im)) im = SC.img; if (!ok(im)) continue; const k = im.naturalWidth / W1, X = i * W1;
        if (Y0 > -14) { const m = Math.min(yt, (Y0 + 14) / z0); if (m > 0) ctx.drawImage(im, 0, (yt - m) * k, W1 * k, m * k, h + (X - c0) * z0, Y0 - m * z0 + sy, W1 * z0 + 0.6, m * z0 + (gl ? 0 : 0.7)); }
        if (!gl) { for (let j = 0; j + 1 < R.length; j++) { const a = R[j], b = R[j + 1], s = P3.s((a[0] + b[0]) / 2), z = Z * s, x = h + (X - P3.cx(s)) * z; if (x < L9 && x + W1 * z > 0) ctx.drawImage(im, 0, a[0] * k, W1 * k, (b[0] - a[0]) * k, x, a[1] + sy, W1 * z + 0.6, b[1] - a[1] + 0.7); } continue; }
        for (let j = 0; j + 1 < R.length; j++) { const a = R[j], b = R[j + 1], za = Z * a[2], zb = Z * b[2], ta = T.f + (a[1] + sy) * ka, tb = T.f + (b[1] + sy) * ka; G.GLR.zset((a[0] + b[0]) / 2);
          for (let q = 0; q < C; q++) { const m0 = X + W1 * q / C, m1 = X + W1 * (q + 1) / C, xa = h + (m0 - a[3]) * za, xb = h + (m1 - a[3]) * za, xc = h + (m0 - b[3]) * zb, xd = h + (m1 - b[3]) * zb; if (Math.min(xa, xc) > L9 || Math.max(xb, xd) < 0) continue;
            P[0] = T.e + xa * ka; P[2] = T.e + xb * ka; P[4] = T.e + xc * ka; P[6] = T.e + xd * ka; P[1] = P[3] = ta; P[5] = P[7] = tb; U[0] = U[4] = W1 * k * q / C; U[2] = U[6] = W1 * k * (q + 1) / C; U[1] = U[3] = a[0] * k; U[5] = U[7] = b[0] * k; G.GLR.quad(im, P, U); } } if (gl) G.GLR.zset(null); }
      ctx.imageSmoothingQuality = q0; };
    /* 白天、晚上兩張圖換的時候（348）：新的畫好，舊的疊在上面 50 格慢慢淡掉，跟天色變暗、變亮同一個速度 */
    P3.fadeFrom = old => { if (P3.w > 0.002 && XT && XT.im === old) { XF = { x: XT, t: G.t, id: SC.id }; XT = null; } };
    P3.ground = function (sx, sy) { groundOf(SC.img, sx, sy); if (XF) { const a = 1 - (G.t - XF.t) / 50; if (!(a > 0 && a <= 1) || XF.id !== SC.id) { XF.x.c.width = 0; XF = null; return; } const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * a; groundOf(XF.x.im, sx, sy); ctx.globalAlpha = a0; } };
    const groundOf = function (img9, sx, sy) { prep(); sX = sx; sY = sy; if (SC.def.loop) return loopG(SC.def.loop, sx, sy); const xt = wide(img9), im = xt.c, W = SC.def.w, H9 = SC.def.h, Z = P3.Z, ks = xt.k, yt = P3.yt, q0 = ctx.imageSmoothingQuality; ctx.imageSmoothingQuality = 'medium';
      const put = (y, dy, Y0, Y1, s) => { const c = P3.cx(s), hw = G.LW / (Z * s) / 2 + 12 / Z, x0 = Math.max(-EXT, c - hw), x1 = Math.min(W + EXT, c + hw); ctx.drawImage(im, x0 * ks + xt.e, y * ks, (x1 - x0) * ks, dy * ks, G.LW / 2 + (x0 - c) * Z * s + sx, Y0 + sy, (x1 - x0) * Z * s, Y1 - Y0); };
      /* 有 WebGL：一條一條的梯形，每條的上緣就是上一條的下緣（位置、寬度都接得上）；原本每條只有一個寬度，木板、石板的斜線會變成鋸齒 */
      if (G.GLR && G.GLR.quadOk && G.GLR.quadOk(im)) { const T = ctx.getTransform(), ka = T.a, C = 8, L9 = G.LW, P = [0, 0, 0, 0, 0, 0, 0, 0], U = [0, 0, 0, 0, 0, 0, 0, 0];
        const band = (a, Ya, sa, b, Yb, sb) => { const ca = P3.cx(sa), cb = P3.cx(sb), ta = T.f + (Ya + sy) * ka, tb = T.f + (Yb + sy) * ka; for (let i = 0; i < C; i++) { const X0 = L9 * i / C, X1 = L9 * (i + 1) / C, h = L9 / 2 + sx;
          P[0] = P[4] = T.e + X0 * ka; P[2] = P[6] = T.e + X1 * ka; P[1] = P[3] = ta; P[5] = P[7] = tb; U[0] = (ca + (X0 - h) / (Z * sa)) * ks + xt.e; U[2] = (ca + (X1 - h) / (Z * sa)) * ks + xt.e; U[4] = (cb + (X0 - h) / (Z * sb)) * ks + xt.e; U[6] = (cb + (X1 - h) / (Z * sb)) * ks + xt.e; U[1] = U[3] = a * ks; U[5] = U[7] = b * ks; G.GLR.quad(im, P, U); } };
        const mv = G.GLR.mapGround && G.GLR.mapGround(im, xt.e, ks);   /* 水會流（219） */
        const s0 = P3.s(yt), Y0 = P3.Y(yt); if (Y0 > -14) { const n = Math.min(yt, (Y0 + 14) / (Z * s0)); if (n > 0) { G.GLR.zset(yt); band(yt - n, Y0 - n * Z * s0, s0, yt, Y0, s0); } }
        let y = yt, Y = Y0; if (Y < -20) { while (y < H9 && P3.Y(y + 4) < -20) y += 4; Y = P3.Y(y); } let s = P3.s(y);
        while (Y < G.LH + 14 && y < H9) { let y2 = y + 1, Y2 = P3.Y(y2); while (Y2 - Y < 6 && y2 < H9) { y2++; Y2 = P3.Y(y2); } const s2 = P3.s(y2); G.GLR.zset((y + y2) / 2); band(y, Y, s, y2, Y2, s2); y = y2; Y = Y2; s = s2; }
        if (mv) G.GLR.mapEnd(); G.GLR.zset(null); ctx.imageSmoothingQuality = q0; return; }
      const st0 = P3.s(yt), Yt = P3.Y(yt); if (Yt > 0) { const n = Math.min(yt, (Yt + 14) / (Z * st0)); put(yt - n, n, Yt - n * Z * st0, Yt + 0.7, st0); }
      let y = yt, Y = Yt; if (Y < -20) { while (y < H9 && P3.Y(y + 4) < -20) y += 4; Y = P3.Y(y); }
      while (Y < G.LH + 14 && y < H9) { let y2 = y + 1, Y2 = P3.Y(y2); while (Y2 - Y < 3 && y2 < H9) { y2++; Y2 = P3.Y(y2); } put(y, y2 - y, Y, Y2 + 0.7, P3.s((y + y2) / 2)); y = y2; Y = Y2; }
      ctx.imageSmoothingQuality = q0; };
    P3.base = () => { B = ctx.getTransform(); dpr = B.a / P3.Z; }; P3.B = () => B; P3.lay = () => lay;
    /* 看得到的地面範圍 [左, 上, 右, 下]（世界座標；預警、地面圈用） */
    P3.vis = () => { const W = SC.def.w, H9 = SC.def.h; let y0 = topOf(); while (y0 < H9 && P3.Y(y0) < -8) y0 += 8; let y1 = P3.Hy; while (y1 < H9 && P3.Y(y1) < G.LH + 8) y1 += 8; y1 = Math.min(H9, y1); const s = P3.s(y0), c = P3.cx(s), hw = G.LW / (P3.Z * s) / 2 + 8; return [Math.max(0, c - hw), Math.max(0, y0 - 4), Math.min(W, c + hw), y1]; };
    /* 立著的東西（分層地圖的房子、樹、欄杆）：每一段釘在自己的著地線上（at＝x → 著地的 y），不會跟地面滑開。
     *   lie＝往後躺的比例：0 直直站著（樹、鳥居、燈籠），1 整個平貼地面；房子的屋頂往後斜，有一部分是深度，取中間值 */
    P3.foot = (o, x, y, at, lie) => { const L = at(x); return y >= L ? L : L - lie * (L - y); };
    P3.pin = function (x, y, g) { const s = P3.s(g), z = P3.Z * s; return [G.LW / 2 + (x - P3.cx(s)) * z, P3.Y(g) + (y - g) * z, z]; };
    P3.stand = function (im, o, x0, x1, at, lie, bend) { /* 直切：著地線轉彎的地方才切，斜的那段再細分 */ const X = [x0], C = o[9]; if (bend) for (let i = 1, a = C[0]; i < C.length; a = C[i++]) { const n = Math.max(1, Math.ceil(Math.abs(C[i][1] - a[1]) / 32)); for (let j = 1; j <= n; j++) { const x = a[0] + (C[i][0] - a[0]) * j / n; if (x > x0 + 3 && x < x1 - 3) X.push(x); } } X.push(x1); const N = X.length - 1, R = lie > 0.3 ? Math.max(1, Math.ceil(o[3] / 36)) : lie ? Math.max(1, Math.ceil(o[3] / 110)) : 1, gl = G.GLR && G.GLR.quadOk && G.GLR.quadOk(im), P = [0, 0, 0, 0, 0, 0, 0, 0], U = [0, 0, 0, 0, 0, 0, 0, 0];
      const V = X.map(x => { const c = []; for (let j = 0; j <= R; j++) { const y = o[5] + o[3] * j / R; c.push(P3.pin(o[4] + x, y, P3.foot(o, x, y, at, lie))); } return c; }), T = gl ? null : ctx.getTransform();
      for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = V[i][j], b = V[i + 1][j], c = V[i][j + 1], d = V[i + 1][j + 1]; if (Math.max(b[0], d[0]) < -8 || Math.min(a[0], c[0]) > G.LW + 8 || Math.max(c[1], d[1]) < -8 || Math.min(a[1], b[1]) > G.LH + 8) continue; const u0 = o[0] + X[i], u1 = o[0] + X[i + 1], v0 = o[1] + o[3] * j / R, v1 = o[1] + o[3] * (j + 1) / R;
        if (gl) { P[0] = dpr * (a[0] + sX); P[1] = dpr * (a[1] + sY); P[2] = dpr * (b[0] + sX); P[3] = dpr * (b[1] + sY); P[4] = dpr * (c[0] + sX); P[5] = dpr * (c[1] + sY); P[6] = dpr * (d[0] + sX); P[7] = dpr * (d[1] + sY); U[0] = U[4] = u0; U[2] = U[6] = u1; U[1] = U[3] = v0; U[5] = U[7] = v1; G.GLR.quad(im, P, U); }
        else { /* 沒有 WebGL：用平行四邊形貼近 */ const w = u1 - u0, h = v1 - v0; ctx.setTransform(dpr * (b[0] - a[0]) / w, dpr * (b[1] - a[1]) / w, dpr * (c[0] - a[0]) / h, dpr * (c[1] - a[1]) / h, dpr * (a[0] + sX), dpr * (a[1] + sY)); ctx.drawImage(im, u0, v0, w, h, 0, 0, w + 0.6, h + 0.6); } }
      if (T) ctx.setTransform(T); };
    P3.row = function (y0, fn) { if (P3.rz || !B) return fn(); const s = P3.s(y0), z = P3.Z * s, Y0 = P3.Y(y0), cx = P3.cx(s), cam = SC.cam; ctx.save(); ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (G.LW / 2 - cx * z + sX), dpr * (Y0 - y0 * z + sY)); P3.rz = z; SC.cam = { x: cx, y: y0 + (G.LH / 2 - Y0) / z };
      try { return fn(); } finally { P3.rz = 0; SC.cam = cam; ctx.restore(); } };
    /* layer('g'＝貼在地上／'o'＝立起來的)：畫每一筆之前，照那一筆的位置換到對的那一排。寫死座標的看圖的位置，先 translate 過去的看原點 */
    const HK = ['drawImage', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'arc', 'ellipse', 'rect', 'roundRect', 'arcTo', 'fill', 'stroke'];
    /* 目前座標系裡的點 (x, y) 對到的世界 y */
    const wy = (T, x, y) => (T.b * x + T.d * y + T.f - B.f) / B.d, moved = T => Math.abs(T.f - B.f) > B.d * 0.5, ui = T => { const k = Math.hypot(T.a, T.b) / dpr; return P3.Z > 1.05 && k > 0.6 && k < 1.35; };
    const at = (T, g, flat, keep) => { const s = P3.s(g), z = P3.Z * s, ex = (T.e - B.e) / B.a, ey = (T.f - B.f) / B.d, q = keep ? 1 : s, v = keep ? 1 : flat && !P3.iso ? P3.mm / (P3.Z * den(g) * den(g)) : s; return [T.a * q, T.b * v, T.c * q, T.d * v, dpr * (G.LW / 2 + (ex - P3.cx(s)) * z + sX), dpr * (P3.Y(g) + (ey - g) * (keep ? z : P3.Z * v) + sY)]; };
    const LIFT = () => G.HERO_H * 0.42, SCR = T => !T.b && !T.c && !T.e && !T.f && (T.a === 1 || Math.abs(T.a - dpr) < 1e-6),
      /* 用鏡頭範圍畫滿整個畫面的（雨、霧、血月、火光…）：直接貼滿，不照遠近縮 */
      FULL = (T, x, y, w, h) => { if (T.b || T.c) return false; const x0 = T.a * x + T.e, x1 = T.a * (x + w) + T.e, y0 = T.d * y + T.f, y1 = T.d * (y + h) + T.f, W = G.LW * dpr, H = G.LH * dpr, a = Math.min(x0, x1), b = Math.max(x0, x1), c = Math.min(y0, y1), e = Math.max(y0, y1); return a <= W * 0.02 && a > -W * 0.25 && b >= W * 0.98 && b < W * 1.25 && c <= H * 0.02 && c > -H * 0.25 && e >= H * 0.98 && e < H * 1.25; };   /* 要跟畫面差不多大才算；地上的大東西（鳥居遮罩、整場的預警）標 __w＝1，一律照地面變形 */   /* SCR＝直接用畫面座標的（整片染色、貼回整張畫布），不換算 */
    /* 立起來的特效：貼近哪個人（主角、夥伴、敵人、NPC）就跟那個人同一排，整招才不會被壓扁；附近沒有人才用高度估 */
    let ACT = null; const acts = () => { const L = ACT = [], H = G.H, k = G.HERO_H, sd = G.FN.depth; if (H) L.push([H.x, H.y, k * sd(H.y), k]); for (const P of (G.PARTY && G.PARTY.list) || []) if (P && P.x !== undefined) L.push([P.x, P.y, k * sd(P.y), 0]);
      for (const e of G.E) if (e && !(e.delay > 0)) L.push([e.x, e.y, k * sd(e.y) * (e.ratio || 1), 0]); for (const n of G.NPC) if (n && n.x !== undefined) L.push([n.x, n.y, k * sd(n.y), 0]); };
    const by = (x, y) => { let g, b = 1e9; for (const a of ACT) { const dx = Math.abs(x - a[0]), up = a[1] - y; if (dx > a[2] * 3.2 || up < -a[2] * 0.3 || up > a[2] * 2.1) continue; const c = dx + Math.abs(up - a[2] * 0.45) - a[3]; if (c < b) { b = c; g = a[1]; } } return g; };
    /* yb＝圖的下緣：從天上直落到地面的高圖（光柱、落雷）中心離地太高，改看下緣站在哪一排；整個在天上的（天裂、星光）跟左右最近的人同一排 */
    const pick = (x, y, yb) => { if (!ACT) acts(); let g = by(x, y); if (g !== undefined) return g; const L = LIFT(); if (yb !== undefined && yb - y > L) { g = by(x, yb - L * 0.5); if (g !== undefined) return g; y = yb - L; } if (y + L >= (P3.yt || 0)) return y + L; let b = 1e9; g = y + L; for (const a of ACT) { const d = Math.abs(x - a[0]) - a[3]; if (d < b) { b = d; g = a[1]; } } return g; };
    const wx = (T, x, y) => (T.a * x + T.c * y + T.e - B.e) / B.a;
    function draw(raw) { const g0 = lay === 'g', row = (T, x, y, yb) => g0 ? wy(T, x, y) : pick(wx(T, x, y), wy(T, x, y), yb === undefined ? yb : wy(T, x, yb)); let pg = null;   /* pg＝這條路徑用的那一排（填色、描邊時沿用） */
      const run = (name, g, T, A, flat, keep) => { ctx.setTransform(...at(T, g, flat, keep)); try { return raw[name].apply(ctx, A); } finally { ctx.setTransform(T); } };
      ctx.beginPath = function () { pg = null; return raw.beginPath.call(ctx); };
      ctx.drawImage = function (im) { if (P3.rz) return raw.drawImage.apply(ctx, arguments); const A = arguments, n = A.length, T = ctx.getTransform(); if (SCR(T)) return raw.drawImage.apply(ctx, A); let dx = A[1], dy = A[2], dw, dh, sx = 0, sy = 0, sw, sh; const kk = im.__hs || 1, iw = (im.naturalWidth || im.width) / kk, ih = (im.naturalHeight || im.height) / kk;
        if (n >= 9) { sx = A[1]; sy = A[2]; sw = A[3]; sh = A[4]; dx = A[5]; dy = A[6]; dw = A[7]; dh = A[8]; } else { sw = iw; sh = ih; dw = n >= 5 ? A[3] : iw; dh = n >= 5 ? A[4] : ih; }
        if (!im.__w && FULL(T, dx, dy, dw, dh)) return raw.drawImage.apply(ctx, A);
        const keep = moved(T) && ui(T); if (keep) return run('drawImage', row(T, 0, 0), T, A, false, true);
        const y0 = wy(T, dx + dw / 2, dy), y1 = wy(T, dx + dw / 2, dy + dh), hh = Math.abs(y1 - y0);
        if (g0 && Math.abs(T.b) < 1e-4 && Math.abs(T.c) < 1e-4) {   /* 貼地的圖：切成橫條，每條照自己那一排（圈圈、長條都貼著地面） */
          const N = Math.max(1, Math.min(40, Math.ceil(hh / 9))), fl = T.a < 0 ? -1 : 1, X0 = (T.a * dx + T.e - B.e) / B.a, W9 = Math.abs(T.a * dw) / B.a, ga = Math.abs(dh) < 1e-6; if (ga) return;
          if (G.GLR && G.GLR.quadOk && G.GLR.quadOk(im)) {   /* 同地面：上下緣接得上的梯形 */ const M = Math.max(1, Math.min(24, Math.ceil(hh / 10))), C = Math.max(1, Math.min(8, Math.ceil(W9 / 90))), P = [0, 0, 0, 0, 0, 0, 0, 0], U = [0, 0, 0, 0, 0, 0, 0, 0]; let ya = 0, xa = 0, wa = 0;
            for (let i = 0; i <= M; i++) { const g = y0 + (y1 - y0) * i / M, s = P3.s(g), z = P3.Z * s, yb = dpr * (P3.Y(g) + sY), xb = dpr * (G.LW / 2 + (X0 - P3.cx(s)) * z + sX), wb = dpr * W9 * z * fl;
              if (i) for (let c = 0; c < C; c++) { const p = c / C, q = (c + 1) / C; P[0] = xa + wa * p; P[2] = xa + wa * q; P[4] = xb + wb * p; P[6] = xb + wb * q; P[1] = P[3] = ya; P[5] = P[7] = yb; U[0] = U[4] = sx + sw * p; U[2] = U[6] = sx + sw * q; U[1] = U[3] = sy + sh * (i - 1) / M; U[5] = U[7] = sy + sh * i / M; G.GLR.quad(im, P, U); }
              ya = yb; xa = xb; wa = wb; } return; }
          for (let i = 0; i < N; i++) { const a = y0 + (y1 - y0) * i / N, b = y0 + (y1 - y0) * (i + 1) / N, s = P3.s((a + b) / 2), z = P3.Z * s, Ya = P3.Y(a), Yb = P3.Y(b), px = G.LW / 2 + (X0 - P3.cx(s)) * z + sX; ctx.setTransform(dpr * fl, 0, 0, dpr, dpr * px, dpr * (Math.min(Ya, Yb) + sY)); raw.drawImage.call(ctx, im, sx, sy + sh * i / N, sw, sh / N, 0, 0, W9 * z, Math.abs(Yb - Ya) + (N > 1 ? 0.35 : 0)); }
          ctx.setTransform(T); return; }
        return run('drawImage', row(T, dx + dw / 2, dy + dh / 2, dy + dh), T, A, g0, false); };
      const pt = { fillRect: A => [A[0] + A[2] / 2, A[1] + A[3] / 2], strokeRect: A => [A[0] + A[2] / 2, A[1] + A[3] / 2], rect: A => [A[0] + A[2] / 2, A[1] + A[3] / 2], roundRect: A => [A[0] + A[2] / 2, A[1] + A[3] / 2], fillText: A => [A[1], A[2]], strokeText: A => [A[1], A[2]], moveTo: A => [A[0], A[1]], lineTo: A => [A[0], A[1]], quadraticCurveTo: A => [A[2], A[3]], bezierCurveTo: A => [A[4], A[5]], arc: A => [A[0], A[1]], ellipse: A => [A[0], A[1]], arcTo: A => [A[2], A[3]] };
      for (const k of HK) { if (k === 'drawImage' || k === 'fill' || k === 'stroke' || !raw[k]) continue; const txt = /Text$/.test(k), line = /To$/.test(k);
        ctx[k] = function () { if (P3.rz) return raw[k].apply(ctx, arguments); const A = arguments, T = ctx.getTransform(); if (SCR(T) || (/Rect$/.test(k) && FULL(T, A[0], A[1], A[2], A[3]))) return raw[k].apply(ctx, A); const mv = moved(T), keep = txt || (mv && ui(T)); let g; if (pg !== null && !g0 && !txt && !/Rect$/.test(k)) g = pg; else if (mv && !(g0 && !keep && line)) g = row(T, 0, 0); else { const q = pt[k](A); g = row(T, q[0], q[1], /Rect$/.test(k) ? A[1] + A[3] : undefined); } if (pg === null || (g0 && !mv)) pg = g; else if (!txt && !/Rect$/.test(k)) g = g0 && !mv ? g : pg; return run(k, g, T, A, g0 && !keep, keep); }; }
      ctx.fill = function () { if (P3.rz || pg === null || arguments[0] instanceof Path2D) { if (!P3.rz && arguments[0] instanceof Path2D) return run('fill', P3.Hy, ctx.getTransform(), arguments, g0, false); return raw.fill.apply(ctx, arguments); } const T = ctx.getTransform(); return run('fill', pg, T, arguments, g0 && !(moved(T) && ui(T)), moved(T) && ui(T)); };
      ctx.stroke = function () { if (P3.rz || pg === null || arguments[0] instanceof Path2D) { if (!P3.rz && arguments[0] instanceof Path2D) return run('stroke', P3.Hy, ctx.getTransform(), arguments, g0, false); return raw.stroke.apply(ctx, arguments); } const T = ctx.getTransform(); return run('stroke', pg, T, arguments, g0 && !(moved(T) && ui(T)), moved(T) && ui(T)); }; }
    P3.layer = function (k, fn) { if (lay || P3.rz || !B) return fn(); const raw = {}, had = {}; for (const n of HK.concat('beginPath')) { had[n] = own.call(ctx, n) ? ctx[n] : null; raw[n] = ctx[n]; } lay = k; ACT = null; draw(raw);
      try { return fn(); } finally { lay = null; for (const n in had) if (had[n]) ctx[n] = had[n]; else delete ctx[n]; } }; }
  /* r3.800.1：一般對話也固定取景——這段對話講過話、人在附近的角色和主角都入鏡（講話的人在畫面外時才接手；終章劇情另由 350 管） */
  const DLF = { list: null, who: new Set(), n: 0 };
  /* 現在這一句是誰說的、站在哪裡（219 焦點用）；旁白或人不在場＝null */
  let SPL = null, SPO = null, SPT = -99; SC.speaker = function () { const D = G.DLG, L = D && D.list && D.list[D.i]; if (!L || !L.who) return null; if (SPL === L && G.t - SPT < 20 && (!SPO || SPO.x > -999)) return SPO; SPL = L; SPT = G.t; if (L.who === '蒼真') return (SPO = H);
    const same = G.CAST && G.CAST.same, ok = q => q && q.x > -999 && !(q.alpha < 0.3) && q.st !== 'dead' && Math.abs(q.x - H.x) < SC.view().vw * 1.2 && Math.abs(q.y - H.y) < 500, pool = G.NPC.concat((G.PARTY && G.PARTY.list) || [], G.E || [], (G.HW && G.HW.actors) || []);
    return (SPO = pool.find(q => ok(q) && q.name === L.who) || (same ? pool.find(q => ok(q) && q.name && same(q.name, L.who)) : null) || null); };
  function dlgFrame() { const D = G.DLG, own = G.CAMLOOK && G.CAMLOOK.dl;
    const sz = G.SZSTORY && G.SZSTORY.scene && G.SZSTORY.scene();
    if (!D || !D.active() || !D.list || sz || G.mode !== 'play') { if (own && ++DLF.n > 45) { G.CAMLOOK = null; DLF.n = 0; } if (!D || !D.active()) DLF.list = null; return; }
    DLF.n = 0; if (G.CAMLOOK && !own) return; if ((G.STORY && G.STORY.cut) || (G.CAMFOCUS && G.t < G.CAMFOCUS.until)) return;
    if (DLF.list !== D.list) { DLF.list = D.list; DLF.who = new Set(); }
    const L = D.list[D.i]; if (L && L.who) DLF.who.add(L.who);
    const vw = SC.view().vw, pool = G.NPC.concat(G.E || [], (G.HW && G.HW.actors) || []), all = [];
    for (const nm of DLF.who) { const o = pool.find(q => q && q.name === nm && q.x > -999 && !(q.alpha < 0.3) && q.st !== 'dead' && Math.abs(q.x - H.x) < vw * 1.4 && Math.abs(q.y - H.y) < 500); if (o) all.push(o); }
    if (!all.length) return;
    let x0 = H.x, x1 = H.x, y0 = H.y, y1 = H.y; for (const o of all) { x0 = Math.min(x0, o.x); x1 = Math.max(x1, o.x); y0 = Math.min(y0, o.y); y1 = Math.max(y1, o.y); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 - 40;
    if (!own) { if (all.every(o => Math.abs(o.x - H.x) < vw * 0.38)) return; G.CAMLOOK = { x: cx, y: cy, dl: 1, z: 1 }; return; }
    const C = G.CAMLOOK, half = vw * 0.44; if (x0 < C.x - half || x1 > C.x + half) { C.x = cx; C.y = cy; }
    if ((x1 - x0) * 1.15 + G.HERO_H > vw && C.z < 2) C.z = Math.min(2, C.z * 1.012); }   /* 放不下：慢慢拉遠（最多 2 倍） */
  (function hk() { if (G.mode !== 'title' && G.mode !== 'play') return G.WAIT(hk, 200); const c0 = SC.camTarget.bind(SC); SC.camTarget = function () { try { dlgFrame(); } catch (e) {} return c0(); }; })();   /* 全部檔案載完（到標題畫面）才掛，保證在最外層，放開鏡頭的判斷每格都會跑 */
}));

/* ■ 263_portalfix
 * 說明    : ・引擎的規則：從 A 走到 B，落點＝B 那個「通往 A」的傳點的 arrival（落點寫在自己這張圖）。
 *           ・吸血鬼篇、希臘篇的地圖資料把 arrival 寫成「目標圖的落點」（反過來）→ 進圖會落在另一頭，
 *             甚至直接站進另一個傳點（E04→E05 落在城門口，馬上又被送進 E06）。
 *           ・修正：這兩篇的傳點，落點改成對方圖上寫給自己的那一個；沒有回程傳點的（O01～O03→O04、O04→E01）改用傳點自己寫的目標落點。
 * 依賴    : 02_scene（SC.checkPortals／enter）、01_assets（G.ASSET.boot）、247_vp_story、254_ol_story（場景資料）
 */
G.MOD(2450, '263_portalfix', (function () {
  'use strict';
  const SC = G.SC, RE = /^[EO]\d\d$/;
  function fix() { const S = G.D.scenes; if (!S) return;
    const ids = Object.keys(S).filter(i => RE.test(i)); if (!ids.length || S[ids[0]]._pfix) return;
    const orig = {}; for (const id of ids) for (const q of S[id].portals || []) if (q.arrival) { orig[id + '>' + q.to] = q.arrival.slice(); q._tgt = q.arrival.slice(); }
    for (const id of ids) { S[id]._pfix = 1; for (const q of S[id].portals || []) { const t = orig[q.to + '>' + id]; if (t) q.arrival = t; } } }
  const b0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => b0().then(r => { try { fix(); } catch (e) { console.warn('portalfix', e); } return r; });
  const en0 = SC.enter.bind(SC); SC.enter = function (id) { try { fix(); } catch (e) {} return en0.apply(this, arguments); };
  /* 沒有回程傳點時（落點會是 null → 目標圖起點），改用傳點自己寫的目標落點 */
  const cp0 = SC.checkPortals.bind(SC); SC.checkPortals = function () { const had = this.trans; const r = cp0(); const T = this.trans;
    if (!had && T && !T.at && this.def && RE.test(this.id)) { const q = (this.def.portals || []).find(p => p.to === T.to && p._tgt); if (q) T.at = q._tgt.slice(); }
    return r; };
}));
