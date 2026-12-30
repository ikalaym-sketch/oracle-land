/* ==========================================================================
 * 神諭之地 重製版 — 02_scene.js
 * Version : r3.870.0  (2026-12-30)　日夜輪替 20 分鐘一輪；人物邊緣光與腳底陰影；雲影與陽光光束；對話時名牌收起、旁人稍暗；秘傳的月亮太陽不再灰掉、換手繪滿月；室內不起霧
 * 舊版    : r3.868.0  (2026-12-30)　晚上：真的燈光與影子、招式照亮四周；休息切換白天晚上、店家打烊、三個夜攤；立體模型感預設開啟
 * 舊版    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 變更    : r3.10.1 出口加頭目戰鎖（G.EV.bossLock）。
 * 變更    : r3.5.1 修正：地圖圖還沒載入時不呼叫 drawImage（原本讀舊檔進世界地圖時每格報錯、畫面全黑）。
 * 變更    : r3.0.0 各戰鬥場景加妖怪名單 foes（開機預載，生怪時隨機挑選，赤鬼保底）；出口提示之外不變。
 * 變更    : r2.2.0 生怪量加大（每波 4～7 隻），清空後 6 秒再生下一波；各場景素材掉落表 mats。
 * 變更    : r2.1.0 進場後排程夥伴閒聊（10_banter）。
 * 變更    : r2.0.0 場景等級／掉落區域／自動生怪表（META）；清過劇情的戰鬥地圖重新進入時隨機生怪，安全區不刷；toScreen() 供指引箭頭。
 * 變更    : r1.1.0 出口支援矩形觸發（rect，神社鳥居石階）；景深可由場景 depth:[近,遠] 指定（斜俯視神社）。
 * 說明    : 厚塗場景系統——碰撞（外框多邊形＋障礙）、景深縮放（依各場景可走範圍上下緣）、
 *           東西出口（portal）→ 淡出 → 目標場景 arrival 點、鏡頭跟隨與邊界夾住。
 *           依賴：00_core（G.inPoly / G.ZOOMS / G.SAVE）。被 03_actors、06_story 使用。
 * ========================================================================== */
'use strict';
const META = {   // lv＝敵人基準等級；region＝稀品以上掉落的套裝；spawn＝[最少,最多] 隻（重新進入時）；safe＝不生怪
  hub_shrine: { safe: true, region: 'wind' }, W_R01_01: { safe: true, region: 'wind' },
  W_R01_03: { lv: 1, region: 'wind', spawn: [4, 6], mats: ['iron', 'bone', 'cloth'], foes: ['karakasa', 'chochin', 'kodama', 'gaki'] },
  W_R01_04: { lv: 2, region: 'wind', spawn: [4, 7], mats: ['bone', 'cloth', 'jade'], foes: ['akakappa', 'baketanuki', 'kogumo', 'onihei'] },
  W_R01_07: { lv: 3, region: 'wind', spawn: [5, 7], mats: ['bone', 'jade', 'iron'], foes: ['kurooni', 'midorioni', 'kioni', 'onihei'] } };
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
    const S = G.SAVE.data; S.scene = id; S.x = p[0]; S.y = p[1]; S.hp = G.H.hp; G.SAVE.markDirty(); G.SAVE.flush();   // 換場景＝一次寫入
    G.LOOT = []; G.UI.place = { text: d.name, t: 150 }; G.NPCLIFE && G.NPCLIFE.reset(); G.STORY.onEnter(id);
    if (G.STORY.autoSpawnOk(id)) this.autoSpawn();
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
    const d = this.def; if (d.safe || !d.spawn) return; this.auto = true; this.respawnT = 0; const rf = this._refillN; this._refillN = 0; const n = rf || Math.round((d.spawn[0] + Math.floor(Math.random() * (d.spawn[1] - d.spawn[0] + 1))) * (townish(this.id, d) ? 1 : WAVE_K) * ((G.CAMP && G.CAMP.less && G.CAMP.less(this.id)) || 1));   /* 攻下寨子以後，那一帶的敵人變少（93 第十二節） */   /* r3.564：補怪時只補 rf 隻 */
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
  checkPortals() {
    if (this.trans) return; const H = G.H;
    for (const p of this.def.portals) {
      let inside;
      if (p.rect) { const [x0, y0, x1, y1] = p.rect; inside = H.x >= x0 && H.x <= x1 && H.y >= y0 && H.y <= y1; }
      else { const [[lx, ya], [, yb]] = p.line, inY = H.y >= Math.min(ya, yb) - 12 && H.y <= Math.max(ya, yb) + 12;
        inside = inY && (p.id === 'west' ? H.x < lx + 22 : H.x > lx - 22); }
      if (!inside) continue;
      const why = this.lock[p.id] || (G.EV && G.EV.bossLock && G.EV.bossLock()) || (!G.D.scenes[p.to] ? '前方的路尚未開放' : null);
      if (why) { G.UI.toast(why); if (p.rect) H.y -= 8; else H.x += p.id === 'west' ? 6 : -6; return; }
      const back = G.D.scenes[p.to].portals.find(q => q.to === this.id);
      this.trans = { t: 0, to: p.to, at: back ? back.arrival : null, pin: 1 };
      return;
    }
  },
  step() {
    if (this.trans) { const T = this.trans; T.t++; if (T.t === 24) { this._pin = !!T.pin; try { if (T.fn) T.fn(); else if (G.NIGHT) G.NIGHT.arrive(T.to); if (G.MAPFX && G.MAPFX.latch) G.MAPFX.latch(); this.enter(T.to, T.at); } finally { this._pin = false; } } if (T.t >= 48) this.trans = null; }
    if (this.shake > 0) this.shake *= 0.86;
    if (this.auto && !this.trans && !G.DLG.active() && !G.E.some(e => e.st !== 'dead')) { if (++this.respawnT === (townish(this.id, this.def) ? RESPAWN_TOWN : RESPAWN_T)) { this.autoSpawn(); if (G.t - (this._toastT || -1e9) > 1800) { this._toastT = G.t; G.UI.toast('妖氣又聚集起來了'); } } }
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
