/* ============================================================
 * 檔名    : 188_uiv2.js
 * Version : r3.829.0  (2026-12-23)　程式打包成四包；舊選單與舊戰鬥介面刪除；橫幅、提示框、名牌、地名、區域等級、招名、練習卡、下拉小窗改水墨；補回夥伴信物
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.797.0  (2026-12-18)　章節選單分本篇／外傳／終章頁籤、多欄（後面的章節選得到）
 * 舊版    : r3.277.2  (2026-12-01)　夥伴詳細視窗加「專長」分頁
 * 舊版    : r3.275.2  (2026-12-01)　分段鈕字固定中字
 * 舊版    : r3.275.1  (2026-12-01)　軍備視窗最後畫
 * 內容    : ・內容區（選單分頁、店舖內容）開啟 UIV2.begin()～end() 時：
 *             1. 沒指定底色的 box() → 和紙卡（米白底＋紙紋＋淡金框）。
 *             2. button() → 主按鈕＝漆木金框；一般＝淡框深字；不能按＝淡色。
 *             3. 其他直接寫在各頁的顏色（文字、底塊、框線）把明暗反過來（保留色相）：
 *                淺色字→深色字、深色底塊→淺色底塊，原本深底淺字的頁面不用逐頁改也能放在和紙上。
 *           ・raw()：裝備格、圖示等要維持深底的地方，暫停換色。
 *           ・外框（左欄、頂列）不換色，維持墨色。
 * 效能    : 只在選單開啟時、畫內容區那段才掛上換色；換色結果有快取。遊戲畫面完全不經過這裡。
 * 依賴    : 00_core（G.ctx／G.rr／G.txt）、08_menu（M.hits）
 * ============================================================ */
'use strict';
(function () {
  const ctx = G.ctx, M = G.MENU; if (!ctx || !M) return;
  const UV = G.UIV2 = { on: 0, raw: 0 };

  /* ---------- 換色：HSL 明度反轉（保留色相、飽和度） ---------- */
  const cache = new Map();
  function parse(c) {
    let m = /^#([0-9a-f]{3,8})$/i.exec(c);
    if (m) { let h = m[1]; if (h.length === 3 || h.length === 4) h = h.split('').map(x => x + x).join('');
      const n = parseInt(h.slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255, h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1]; }
    m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(c);
    if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
    return null; }
  function inv(c) {
    if (typeof c !== 'string') return c; if (UV.skin) { const k = UV.skin.map(c); if (k !== undefined) return k; } let v = cache.get(c); if (v !== undefined) return v;
    const p = parse(c.trim()); if (!p) { cache.set(c, c); return c; }
    let [r, g, b, a] = p; r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0, l = (mx + mn) / 2;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    if (l < 0.2 && a > 0.55) { v = 'rgba(120,88,48,' + (0.10 + 0.06 * (1 - l / 0.2)).toFixed(2) + ')'; cache.set(c, v); return v; }   // 深色底塊 → 和紙上的淡褐底
    l = 1 - l; if (l < 0.5) l = Math.max(0.1, l * 0.92);   // 淺字變深字時再壓暗一點，和紙上比較清楚
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p2 = 2 * l - q;
    const f = t => { t = t < 0 ? t + 1 : t > 1 ? t - 1 : t; return t < 1 / 6 ? p2 + (q - p2) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p2 + (q - p2) * (2 / 3 - t) * 6 : p2; };
    const R = s ? f(h + 1 / 3) : l, Gc = s ? f(h) : l, B = s ? f(h - 1 / 3) : l;
    v = 'rgba(' + Math.round(R * 255) + ',' + Math.round(Gc * 255) + ',' + Math.round(B * 255) + ',' + (+a.toFixed(3)) + ')'; cache.set(c, v); return v; }
  UV.inv = inv;
  /* 文字：單純明度反轉（深字底塊規則不套用在字上，深色牌子上的深字會變淺字） */
  const tcache = new Map();
  function invT(c) { if (typeof c !== 'string') return c; let v = tcache.get(c); if (v !== undefined) return v; const p = parse(c.trim()); if (!p) { tcache.set(c, c); return c; }
    const [r, g, b, a] = p, l = (Math.max(r, g, b) + Math.min(r, g, b)) / 510; v = l < 0.2 ? 'rgba(' + [r, g, b].map(q => Math.round(255 - (255 - q) * 0.12)).join(',') + ',' + a + ')' : inv(c); tcache.set(c, v); return v; }
  const txt0 = G.txt; G.txt = function (t, x, y, s, col, al, font, w) { if (!UV.on || UV.raw) return txt0(t, x, y, s, col, al, font, w); UV.raw++; try { return txt0(t, x, y, s, invT(col), al, font, w); } finally { UV.raw--; } };

  /* ---------- 掛上／拿掉換色（只掛在主畫布這一個 ctx） ---------- */
  const P = CanvasRenderingContext2D.prototype, dF = Object.getOwnPropertyDescriptor(P, 'fillStyle'), dS = Object.getOwnPropertyDescriptor(P, 'strokeStyle');
  UV.begin = function () { if (UV.on++) return;
    Object.defineProperty(ctx, 'fillStyle', { configurable: true, get() { return dF.get.call(this); }, set(v) { dF.set.call(this, UV.raw ? v : inv(v)); } });
    Object.defineProperty(ctx, 'strokeStyle', { configurable: true, get() { return dS.get.call(this); }, set(v) { dS.set.call(this, UV.raw ? v : inv(v)); } }); };
  UV.end = function () { if (UV.on <= 0) return; if (--UV.on) return; delete ctx.fillStyle; delete ctx.strokeStyle; UV.raw = 0; };
  UV.run = function (f) { UV.begin(); try { return f(); } finally { UV.end(); } };
  UV.rawRun = function (f) { UV.raw++; try { return f(); } finally { UV.raw--; } };

  /* ---------- 和紙紋 ---------- */
  let pat = null;
  function washi() { if (pat) return pat; const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d');
    x.fillStyle = '#efe5d0'; x.fillRect(0, 0, 160, 160); let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) { x.fillStyle = 'rgba(110,80,45,' + (0.03 + rnd() * 0.06).toFixed(3) + ')'; x.fillRect(rnd() * 160, rnd() * 160, 1 + rnd(), 1 + rnd()); }
    for (let i = 0; i < 26; i++) { x.strokeStyle = 'rgba(120,90,50,' + (0.04 + rnd() * 0.05).toFixed(3) + ')'; x.lineWidth = 0.6; x.beginPath(); const y0 = rnd() * 160, x0 = rnd() * 160, L = 20 + rnd() * 50;
      x.moveTo(x0, y0); x.quadraticCurveTo(x0 + L / 2, y0 + (rnd() - 0.5) * 6, x0 + L, y0 + (rnd() - 0.5) * 4); x.stroke(); }
    pat = ctx.createPattern(c, 'repeat'); return pat; }
  UV.INK = '#2a1d10'; UV.SUB = '#4a3726'; UV.DIM = '#8a765e'; UV.RED = '#b8442f';

  /* ---------- 元件 ---------- */
  UV.skin = null;   /* r3.827.0：水墨外框裡的頁面用墨筆元件（438 IP.fitIn 掛上，畫完拿掉） */
  UV.card = function (x, y, w, h) { if (UV.skin) return UV.skin.card(x, y, w, h); UV.rawRun(() => { G.rr(x, y, w, h, 8); ctx.fillStyle = '#efe5d0'; ctx.fill(); ctx.fillStyle = washi(); ctx.fill();
    ctx.strokeStyle = 'rgba(176,138,74,.55)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 8); ctx.stroke(); }); };
  function lacquer(x, y, w, h, r) { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#6a3a1e'); g.addColorStop(1, '#3e2112');
    G.rr(x, y, w, h, r); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#c9a24e'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, r); ctx.stroke();
    ctx.fillStyle = 'rgba(255,220,160,.18)'; ctx.fillRect(x + r, y + 1.5, w - 2 * r, 1); }
  UV.lacquer = (x, y, w, h, r) => UV.skin ? UV.skin.lacquer(x, y, w, h, r) : UV.rawRun(() => lacquer(x, y, w, h, r || 6));
  UV.button = function (x, y, w, h, label, f, kind) { const main = kind === 'main', off = kind === 'off'; if (UV.skin) return UV.skin.button(x, y, w, h, label, off ? null : f, kind);
    UV.rawRun(() => { if (main) lacquer(x, y, w, h, 6);
      else { G.rr(x, y, w, h, 6); ctx.fillStyle = off ? '#ddd1b9' : '#eadfc7'; ctx.fill(); /* 不透明：深底或和紙上都看得清楚 */ ctx.strokeStyle = off ? 'rgba(90,60,30,.18)' : 'rgba(90,60,30,.42)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 6); ctx.stroke(); }
      const F0 = G.FS; G.FS = () => 1; try { ctx.font = `700 13px ${G.FONT}`; let t = String(label); while (t.length > 1 && ctx.measureText(t).width > w - 8) t = t.slice(0, -1); G.txt(t, x + w / 2, y + h / 2 + 1, 13, main ? '#fff3d6' : off ? '#a8977f' : UV.INK, 'center', G.FONT, 700); } finally { G.FS = F0; } });   /* 按鈕字固定中字，太長就縮短，不擠出框 */
    if (!off && f) M.hits.push({ x, y, w, h, f }); };
  /* 斑馬條：第 i 列（偶數列加淡底） */
  UV.zebra = function (i, x, y, w, h) { if (UV.skin) return UV.skin.zebra(x, y, w, h); if (i % 2) return; UV.rawRun(() => { ctx.fillStyle = 'rgba(120,88,48,.10)'; G.rr(x, y, w, h, 4); ctx.fill(); }); };
})();
/* 店舖等頁面中途開啟換色時，畫完一定收掉 */
(function () { const M = G.MENU, UV = G.UIV2; if (!M || !UV) return; const md = M.draw; M.draw = function () { const n0 = UV.on, FS0 = G.FS; try { return md.apply(this, arguments); } finally { while (UV.on > n0) UV.end(); G.FS = FS0; } };   /* 頂列暫時固定字級：出錯也一定還原 */ })();
/* ---------- 能力拆成 本身／裝備／合計（水墨「詳細能力」441 用） ---------- */
(function () {
  const UV = G.UIV2; if (!UV) return;
  const KN = { hp: '生命', atk: '攻擊', def: '防禦', crit: '會心率', critD: '會心傷害', spd: '移動速度', cdr: '冷卻縮減', ls: '吸血', mf: '寶物發現', gf: '金錢加成', dr: '受傷減免', res: '全抗' }, PCT = { crit: 1, critD: 1, spd: 1, cdr: 1, ls: 1, mf: 1, gf: 1, dr: 1, res: 1 };
  let SP = null; function split() { const R = G.RPG, S = R.S; if (SP && SP.S === S) return SP; const d = R.d(), H = G.H, hp = H.hp, eq = d.eq; let base = {};
    try { d.eq = {}; R.recalc(); base = Object.assign({}, R.S); } catch (x) {} finally { d.eq = eq; R.recalc(); H.hp = Math.min(H.hpMax, hp); } SP = { S: R.S, base, tot: R.S }; return SP; }
  const fmt = (k, v) => (PCT[k] ? (+v).toFixed(v % 1 ? 1 : 0) + '%' : String(Math.round(v)));
  UV.heroStat = () => ({ sp: split(), KN, fmt });   /* r3.827.0：水墨「詳細能力」（441）用 */
})();
/* ---------- 對話打開的整頁（轉生、好感、兌換、再戰…）：438 IP.open 開，畫面全部交給水墨外框 ---------- */
(function () {
  const M = G.MENU, UV = G.UIV2; if (!M || !UV) return;
  UV.npc = null;
  UV.openNpc = o => { M.shop = null; M.show(); UV.npc = o; UV.dd = null; M.scroll.npcL = 0; M.scroll.npcR = 0; };
  const md = M.draw; M.draw = function () { const o = UV.npc; if (!o) return md.apply(this, arguments); if (!M.open) { UV.npc = null; return md.apply(this, arguments); } return G.INKP.frame(o.ink); };
  const cl = M.close; M.close = function () { const o = UV.npc; if (o) UV.npc = null; const r = cl.apply(this, arguments); if (o && o.onClose) try { o.onClose(); } catch (e) {} return r; };
})();
/* ---------- 選項小窗：水墨頁的下拉（441 popup 開）；太長自動分欄，不會超出畫面 ---------- */
(function () {
  const ctx = G.ctx, M = G.MENU, UV = G.UIV2; if (!M || !UV) return; const fs = () => G.FS();
  UV.dd = null;   /* { x, y, w, h, items, cur, set } */
  function draw() { const D = UV.dd, IH = Math.max(30, 28 * fs()), LW = G.LW, LH = G.LH, SU = G.SUMI, n = D.items.length, per = Math.max(1, Math.floor((LH - 40) / IH)), nc = Math.ceil(n / per), rows = Math.ceil(n / nc);
    const cw = Math.min((LW - 40) / nc, Math.max(D.w, 120 * fs(), ...D.items.map(t => SU.wd(t, 14) + 40))), w = cw * nc, ph = rows * IH + 16, below = D.y + D.h + 3, py = below + ph <= LH - 6 ? below : Math.max(6, D.y - ph - 3), px = Math.max(8 + G.SAFE.l, Math.min(D.x, LW - w - 8 - G.SAFE.r));
    M.hits = [{ x: 0, y: 0, w: LW, h: LH, f: () => { UV.dd = null; } }, { x: px, y: py, w, h: ph, f: () => {} }]; M.area = [];
    ctx.fillStyle = '#1B1815'; G.rr(px - 1, py + 3, w + 2, ph - 6, 6); ctx.fill(); SU.block(px - 8, py - 4, w + 16, ph + 8);   /* 先墊實色，底下的字不會透出來 */
    D.items.forEach((t, i) => { const x = px + Math.floor(i / rows) * cw, y = py + 8 + (i % rows) * IH, on = i === D.cur; if (on) SU.red(x + 2, y + 1, cw - 4, IH - 2); else if (i % rows) { ctx.fillStyle = 'rgba(255,240,208,.14)'; ctx.fillRect(x + 12, y, cw - 24, 1); }
      SU.fit(t, x + 18, y + IH / 2 + 1, cw - 32, 14, on ? '#FFF0D0' : '#E9DCC0'); M.hits.push({ x, y, w: cw, h: IH, f: () => { UV.dd = null; D.set(i); } }); }); }
  const md = M.draw; M.draw = function () { const r = md.apply(this, arguments); if (UV.dd && M.open) try { draw(); } catch (e) { console.warn('dd', e); UV.dd = null; } return r; };
  const sh = M.show; M.show = function () { UV.dd = null; return sh.apply(this, arguments); };
  const cl = M.close; M.close = function () { if (UV.dd) { UV.dd = null; return; } return cl.apply(this, arguments); };
})();
/* r3.275.1：軍奉行軍備視窗最後畫（蓋過小地圖等 HUD） */
(function () { const u0 = G.UI && G.UI.draw; if (!u0) return; G.UI.draw = function () { const r = u0.apply(this, arguments); try { if (G.KASSEN && G.KASSEN.late) G.KASSEN.late(); } catch (e) { console.warn('kz late', e); } return r; }; })();
