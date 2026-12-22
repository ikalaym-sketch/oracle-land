/* ============================================================
 * 檔名    : 188_uiv2.js
 * Version : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.797.0  (2026-12-18)　章節選單分本篇／外傳／終章頁籤、多欄（後面的章節選得到）
 * 舊版    : r3.277.2  (2026-12-01)　夥伴詳細視窗加「專長」分頁
 * 舊版    : r3.275.2  (2026-12-01)　分段鈕字固定中字
 * 舊版    : r3.275.1  (2026-12-01)　軍備視窗最後畫
 * 舊版    : r3.275.0  (2026-12-01)　NPC 頁框架（對話選項打開）；詳細視窗加詞條／套裝分頁與受傷減免、全抗；字太長自動縮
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
  UV.plaque = function (t, x, y, size) { size = size || 12; if (UV.skin) return UV.skin.plaque(t, x, y, size); const fs = G.FS(); ctx.font = `700 ${size * fs}px ${G.FONT}`; const w = ctx.measureText(t).width + 22, h = (size + 8) * fs;
    UV.rawRun(() => { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#4e2c1a'); g.addColorStop(1, '#2e1a10'); G.rr(x, y, w, h, 3); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#b08a4a'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 3); ctx.stroke(); G.txt(t, x + w / 2, y + h / 2 + 1, size, '#f3e3c0', 'center', G.FONT, 700); }); return w; };
  /* 斑馬條：第 i 列（偶數列加淡底） */
  UV.zebra = function (i, x, y, w, h) { if (UV.skin) return UV.skin.zebra(x, y, w, h); if (i % 2) return; UV.rawRun(() => { ctx.fillStyle = 'rgba(120,88,48,.10)'; G.rr(x, y, w, h, 4); ctx.fill(); }); };
  /* 還有內容：底部淡出＋▼ */
  UV.more = function (x, y, w) { UV.rawRun(() => { const g = ctx.createLinearGradient(0, y - 26, 0, y); g.addColorStop(0, 'rgba(239,229,208,0)'); g.addColorStop(0.7, 'rgba(239,229,208,1)'); ctx.fillStyle = g; ctx.fillRect(x, y - 26, w, 26);
    const cx = x + w / 2, cy = y - 12, r = 10; const gg = ctx.createLinearGradient(0, cy - r, 0, cy + r); gg.addColorStop(0, '#5a3220'); gg.addColorStop(1, '#341c12'); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fillStyle = gg; ctx.fill();
    ctx.strokeStyle = '#b08a4a'; ctx.lineWidth = 1; ctx.stroke(); G.txt('▼', cx, cy + 1, 9, '#f3e3c0', 'center', G.FONT, 700); }); };
})();
/* 店舖等頁面中途開啟換色時，畫完一定收掉 */
(function () { const M = G.MENU, UV = G.UIV2; if (!M || !UV) return; const md = M.draw; M.draw = function () { const n0 = UV.on, FS0 = G.FS; try { return md.apply(this, arguments); } finally { while (UV.on > n0) UV.end(); G.FS = FS0; } };   /* 頂列暫時固定字級：出錯也一定還原 */ })();
/* ---------- 詳細視窗：左邊卷軸頭像，右邊和紙資料；✕／點外面／返回鍵關閉 ---------- */
(function () {
  const ctx = G.ctx, M = G.MENU, UV = G.UIV2; if (!M || !UV) return;
  const fs = () => G.FS(), img = k => { if (G.IMG[k]) return G.IMG[k]; if (!G.IMG['_req_' + k]) { G.IMG['_req_' + k] = 1; G.ASSET.img(k, (k === 'ui_scroll' ? 'a/ui/scroll_frame.webp' : 'a/bust/' + k + '.webp') + '?v=' + G.VER).catch(() => {}); } return null; };
  UV.pop = null; UV.openPop = (kind, id) => { UV.pop = { kind, id }; M.scroll.pop = 0; img('ui_scroll'); img(kind === 'hero' ? 'bust_soma' : 'bust_' + id); };
  const cl0 = M.close; M.close = function () { if (UV.pop) { UV.pop = null; return; } return cl0.apply(this, arguments); };
  const raw = UV.rawRun, INK = '#2a1d10', SUB = '#4a3726';
  const KN = { hp: '生命', atk: '攻擊', def: '防禦', crit: '會心率', critD: '會心傷害', spd: '移動速度', cdr: '冷卻縮減', ls: '吸血', mf: '寶物發現', gf: '金錢加成', dr: '受傷減免', res: '全抗' }, PCT = { crit: 1, critD: 1, spd: 1, cdr: 1, ls: 1, mf: 1, gf: 1, dr: 1, res: 1 };
  let SP = null; function split() { const R = G.RPG, S = R.S; if (SP && SP.S === S) return SP; const d = R.d(), H = G.H, hp = H.hp, eq = d.eq; let base = {};
    try { d.eq = {}; R.recalc(); base = Object.assign({}, R.S); } catch (x) {} finally { d.eq = eq; R.recalc(); H.hp = Math.min(H.hpMax, hp); } SP = { S: R.S, base, tot: R.S }; return SP; }
  UV.heroStat = () => ({ sp: split(), KN, fmt });   /* r3.827.0：水墨「詳細能力」（441）用 */
  const fmt = (k, v) => (PCT[k] ? (+v).toFixed(v % 1 ? 1 : 0) + '%' : String(Math.round(v)));
  function draw() { const P = UV.pop, LW = G.LW, LH = G.LH; M.hits = []; M.area = [];
    raw(() => { ctx.fillStyle = 'rgba(6,4,3,.62)'; ctx.fillRect(0, 0, LW, LH); });
    const W = Math.min(620 * Math.min(1.15, fs()), LW - 24), H = Math.min(320 * Math.min(1.15, fs()), LH - 24), x = (LW - W) / 2, y = (LH - H) / 2;
    M.hits.push({ x: 0, y: 0, w: LW, h: LH, f: () => { UV.pop = null; } }); M.hits.push({ x, y, w: W, h: H, f: () => {} });   // 點外面關閉；點視窗本身不關
    UV.card(x, y, W, H);
    /* 左：卷軸＋頭像＋名字 */
    const sc = G.IMG.ui_scroll, sh = H - 10, sw = sh * 512 / 896, sx = x + 8, sy = y + 5, LWc = sw + 16;
    let name = '', l1 = '', l2 = '', bust = null;
    if (P.kind === 'hero') { const d = G.RPG.d(); name = '蒼真'; l1 = 'Lv ' + d.lv; try { l2 = G.TITLE ? '「' + G.TITLE.name() + '」' : ''; } catch (e) { l2 = ''; } bust = G.IMG.bust_soma || G.IMG.face_soma; }
    else { const PY = G.PARTY, def = PY.DEF[P.id]; name = def.name; l1 = 'Lv ' + PY.data(P.id).lv + '・第 ' + PY.stage(P.id) + ' 階'; bust = G.IMG['bust_' + P.id] || G.IMG[def.face]; }
    raw(() => { if (sc) ctx.drawImage(sc, sx, sy, sw, sh); else { ctx.fillStyle = '#efe5d0'; ctx.fillRect(sx + sw * .15, sy + sh * .2, sw * .7, sh * .67); }
      const px = sx + sw * 0.149, py = sy + sh * 0.203, pw = sw * 0.697, ph = sh * 0.671; ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
      if (bust) { const bs = pw * 1.45; ctx.drawImage(bust, px + (pw - bs) / 2, py - 4, bs, bs * bust.height / bust.width);
        const g = ctx.createLinearGradient(0, py + ph - 70 * fs(), 0, py + ph - 26 * fs()); g.addColorStop(0, 'rgba(239,229,208,0)'); g.addColorStop(1, 'rgba(239,229,208,1)'); ctx.fillStyle = g; ctx.fillRect(px, py + ph - 70 * fs(), pw, 70 * fs()); }
      ctx.restore(); const ny = py + ph - (l2 ? 40 : 30) * fs();
      G.txt(name, px + pw / 2, ny, 15, INK, 'center', G.FONT_S, 900); G.txt(l1, px + pw / 2, ny + 16 * fs(), 11, SUB, 'center', G.FONT, 600); if (l2) G.txt(l2, px + pw / 2, ny + 30 * fs(), 11, SUB, 'center', G.FONT, 600);
      ctx.fillStyle = 'rgba(90,60,30,.2)'; ctx.fillRect(x + LWc, y + 10, 1, H - 20); });
    /* 右：資料 */
    const rx = x + LWc + 14, rw = W - LWc - 28; let yy = y + 12;
    raw(() => { const bx = x + W - 42, by = y + 6; ctx.fillStyle = 'rgba(90,60,30,.12)'; ctx.beginPath(); ctx.arc(bx + 18, by + 18, 17, 0, 6.283); ctx.fill(); G.txt('✕', bx + 18, by + 19, 15, INK, 'center', G.FONT, 800); });
    M.hits.push({ x: x + W - 44, y: y + 2, w: 42, h: 42, f: () => { UV.pop = null; } });
    const RH = 26 * fs(), row2 = (i, a, b) => { UV.zebra(i, rx, yy, rw, RH - 2); const half = (rw - 18) / 2;
      [a, b].forEach((q, j) => { if (!q) return; const qx = rx + 8 + j * (half + 18); raw(() => { G.txt(q[0], qx, yy + RH / 2, 12, SUB, 'left', G.FONT, 500); G.txt(q[1], qx + half - 4, yy + RH / 2, 13, INK, 'right', G.FONT, 800); }); }); yy += RH; };
    if (P.kind === 'hero') { const tab = P.tab || 0; UV.seg(rx, yy, Math.min(240, rw - 44), 30, ['能力', '詞條', '套裝'].map(t => ({ t })), tab, i => { P.tab = i; M.scroll.pop = 0; }); yy += 36;   /* r3.275.0：詞條、套裝併入詳細 */
      if (tab) { const top = yy, vh = y + H - 8 - top, SU = G.STATUI, R = G.RPG, L = [];
        if (tab === 1) { const A = SU ? SU.affix() : { ks: [], sum: {}, gem: {} }; L.push(['p', '詞條']); if (!A.ks.length) L.push(['t', '目前沒有詞條（良品以上的裝備才有）']);
          for (const k of A.ks) L.push(['r', R.STATN[k] || k, '+' + SU.num(k, A.sum[k].v), A.sum[k].n + ' 條']);
          L.push(['p', '勾玉']); const gk = Object.keys(A.gem); if (!gk.length) L.push(['t', '沒有鑲嵌勾玉']); for (const k of gk) L.push(['r', A.gem[k].nm || k, '+' + Math.round(A.gem[k].v * 10) / 10, A.gem[k].n !== '' && A.gem[k].n !== undefined ? A.gem[k].n + ' 顆' : '']); }
        else { const cnt = (R.S && R.S.setCount) || {}, ks = Object.keys(R.SETS || {}).sort((a, b) => (cnt[b] || 0) - (cnt[a] || 0)); for (const k of ks) L.push(['s', R.SETS[k], cnt[k] || 0]); }
        const hOf = q => q[0] === 'p' ? 26 * fs() : q[0] === 's' ? RH * 2 : RH, tot = L.reduce((a, q) => a + hOf(q), 0), off = M.ui.scrollArea('pop', rx, top, rw, vh, tot); ctx.save(); ctx.beginPath(); ctx.rect(rx - 2, top, rw + 4, vh); ctx.clip(); yy += off; let zi = 0;
        for (const q of L) { const hh = hOf(q);
          if (q[0] === 'p') { UV.plaque(q[1], rx, yy + 2, 12); zi = 0; }
          else if (q[0] === 't') raw(() => G.txt(q[1], rx + 8, yy + RH / 2, 11, '#8a765e', 'left', G.FONT, 500));
          else if (q[0] === 'r') { UV.zebra(zi++, rx, yy, rw, RH - 2); raw(() => { G.txt(q[1], rx + 8, yy + RH / 2, 12, SUB, 'left', G.FONT, 500); G.txt(q[2], rx + rw * 0.72, yy + RH / 2, 13, '#2f6b36', 'right', G.FONT, 800); G.txt(q[3], rx + rw - 8, yy + RH / 2, 11, SUB, 'right', G.FONT, 500); }); }
          else { const s = q[1], n = q[2]; UV.zebra(zi++, rx, yy, rw, hh - 2); raw(() => { G.txt(s.n, rx + 8, yy + RH * 0.5, 13, n ? INK : '#8a765e', 'left', G.FONT_S, 900); G.txt(n + '／6', rx + rw - 8, yy + RH * 0.5, 12, n ? INK : '#8a765e', 'right', G.FONT, 700);
              const hw = (rw - 24) / 2; [[2, s.d2], [4, s.d4]].forEach(([c, d], j) => { const on = n >= c, [t, ts] = UV.fit(c + ' 件：' + d, hw, 11, on ? 700 : 500); G.txt(t, rx + 8 + j * (hw + 8), yy + RH * 1.4, ts, on ? '#2f6b36' : '#8a765e', 'left', G.FONT, on ? 700 : 500); }); }); }
          yy += hh; }
        ctx.restore(); if (tot > vh && (M.scroll.pop || 0) < tot - vh - 2) UV.more(x + LWc + 2, y + H - 4, W - LWc - 4); return; }
      const sp = split(), K = Object.keys(KN), cols = [rx + 8, rx + rw * 0.52, rx + rw * 0.72, rx + rw - 8];
      raw(() => { [['本身', 1], ['裝備', 2], ['合計', 3]].forEach(([t, c]) => G.txt(t, cols[c], yy + 9, 11, SUB, 'right', G.FONT, 700)); }); yy += 18 * fs();
      const top = yy, vh = y + H - 8 - top, tot = K.length * RH, off = M.ui.scrollArea('pop', rx, top, rw, vh, tot); ctx.save(); ctx.beginPath(); ctx.rect(rx - 2, top, rw + 4, vh); ctx.clip(); yy += off;
      K.forEach((k, i) => { UV.zebra(i, rx, yy, rw, RH - 2); const b = sp.base[k] || 0, t = sp.tot[k] || 0, g = t - b;
        raw(() => { G.txt(KN[k], cols[0], yy + RH / 2, 12, SUB, 'left', G.FONT, 500); G.txt(fmt(k, b), cols[1], yy + RH / 2, 13, INK, 'right', G.FONT, 600);
          G.txt(Math.abs(g) < 0.05 ? '—' : (g > 0 ? '+' : '') + fmt(k, g), cols[2], yy + RH / 2, 13, Math.abs(g) < 0.05 ? '#8a765e' : '#2f6b36', 'right', G.FONT, 700); G.txt(fmt(k, t), cols[3], yy + RH / 2, 13, INK, 'right', G.FONT, 800); }); yy += RH; });
      ctx.restore(); if (tot > vh && (M.scroll.pop || 0) < tot - vh - 2) UV.more(x + LWc + 2, y + H - 4, W - LWc - 4); }
    else { const PY = G.PARTY, s = PY.stats(P.id), SPC = PY.SPEC && PY.SPEC[P.id];
      if (SPC) { UV.seg(rx, yy, Math.min(200, rw - 44), 30, ['資料', '專長'].map(t => ({ t })), P.tab || 0, i => { P.tab = i; }); yy += 36; }   /* r3.277.2：專長從屬性頁移到這裡 */
      if (SPC && P.tab === 1) { const lv = (PY.data(P.id) || {}).lv || 1;
        SPC.forEach((q, i) => { const need = i ? 50 : 20, on = lv >= need; UV.plaque((i ? '專長二' : '專長一') + '　' + q[0], rx, yy, 12);
          raw(() => { if (!on) G.txt('Lv ' + need + ' 開啟', rx + rw - 8, yy + 10 * fs(), 11, '#8a765e', 'right', G.FONT, 700); ctx.font = `500 ${12 * fs()}px ${G.FONT}`; let ly = yy + 34 * fs();
            for (const l of G.wrap(q[1], rw - 16)) { G.txt(l, rx + 8, ly, 12, on ? INK : '#8a765e', 'left', G.FONT, on ? 600 : 500); ly += 18 * fs(); } yy = ly + 8; }); });
        return; }
      UV.plaque('能力', rx, yy, 12); yy += 26 * fs();
      row2(0, ['生命', String(Math.round(s.hp))], ['攻擊', String(Math.round(s.atk))]); row2(1, ['防禦', String(Math.round(s.def))], ['會心率', (s.crit || 0).toFixed(0) + '%']);
      yy += 6; UV.plaque('招式', rx, yy, 12); yy += 26 * fs();
      const CHN = { ordinary: '普攻', autonomous: '自主', command: '指令', smallCombo: '小連攜', grandCombo: '大連攜' }; let i = 0;
      for (const ch of Object.keys(CHN)) { if (yy + RH > y + H - 8) { UV.more(x + LWc, y + H - 4, W - LWc); break; } const k = PY.variant(P.id, ch), sk = G.PKIT[P.id] && G.PKIT[P.id][k]; if (!sk) continue;
        UV.zebra(i++, rx, yy, rw, RH - 2); raw(() => { ctx.font = `700 ${11 * fs()}px ${G.FONT}`; const tw = ctx.measureText(CHN[ch]).width + 12, th = 17 * fs(), ty = yy + (RH - 2 - th) / 2;
          UV.lacquer(rx + 6, ty, tw, th, 3); G.txt(CHN[ch], rx + 6 + tw / 2, ty + th / 2 + 1, 11, '#f3e3c0', 'center', G.FONT, 700);
          ctx.font = `800 ${12 * fs()}px ${G.FONT}`; const nx = rx + 14 + tw; G.txt(sk.name, nx, yy + RH / 2, 12, INK, 'left', G.FONT, 800); const dx = nx + ctx.measureText(sk.name).width + 10;
          let t = String((PY.moveText && PY.moveText(P.id, ch)) || '').replace(/\n/g, '　').replace(/^[^：]*：/, ''); ctx.font = `500 ${11 * fs()}px ${G.FONT}`; while (t.length > 2 && ctx.measureText(t).width > rx + rw - 8 - dx) t = t.slice(0, -2) + '…'; G.txt(t, dx, yy + RH / 2, 11, '#3a2a1c', 'left', G.FONT, 500); }); yy += RH; } } }
  const md = M.draw; M.draw = function () { const r = md.apply(this, arguments); if (UV.pop && M.open && !M.shop) { UV.begin(); try { draw(); } catch (e) { console.warn('uiv2 pop', e); UV.pop = null; } finally { UV.end(); } } return r; };
})();
/* ---------- 下拉選單：按鈕顯示目前選擇，點開才列出選項（介面上不攤開一排選項） ---------- */
(function () {
  const ctx = G.ctx, M = G.MENU, UV = G.UIV2; if (!M || !UV) return; const fs = () => G.FS(), INK = '#2a1d10';
  UV.dd = null;
  UV.dropdown = function (key, x, y, w, h, prefix, items, cur, set, opt) { const open = UV.dd && UV.dd.key === key;
    UV.rawRun(() => { G.rr(x, y, w, h, 6); ctx.fillStyle = open ? '#f3e9d4' : '#eadfc7'; ctx.fill(); ctx.strokeStyle = open ? '#b8442f' : 'rgba(90,60,30,.42)'; ctx.lineWidth = 1; G.rr(x + .5, y + .5, w - 1, h - 1, 6); ctx.stroke();
      ctx.font = `700 ${12 * fs()}px ${G.FONT}`; let t = (prefix ? prefix + '：' : '') + (items[cur] || ''); while (t.length > 2 && ctx.measureText(t).width > w - 30) t = t.slice(0, -2) + '…';
      G.txt(t, x + 10, y + h / 2 + 1, 12, INK, 'left', G.FONT, 700); G.txt(open ? '▴' : '▾', x + w - 12, y + h / 2 + 1, 12, '#4a3726', 'center', G.FONT, 700); });
    M.hits.push({ x, y, w, h, f: () => { const GS = opt && opt.groups, gc = GS ? GS.findIndex(G0 => G0.idx.includes(cur)) : 0, g = gc >= 0 ? gc : GS ? Math.max(0, GS.findIndex(G0 => G0.badge)) : 0;   /* 選「全部」時先開有進行中任務的頁籤 */ UV.dd = open ? null : { key, x, y, w, h, items, cur, set, opt, g }; } }); };
  /* r3.797.0：選項太多（章節）→ 分頁籤＋多欄；沒分組的選單太長也自動分欄，不會超出畫面選不到 */
  function drawG() { const D = UV.dd, o = D.opt || {}, GS = o.groups || [{ name: '', idx: D.items.map((_, i) => i) }], gi = Math.min(D.g || 0, GS.length - 1), grp = GS[gi], IH = 30 * fs(), LH = G.LH, LW = G.LW;
    const TH = GS.length > 1 ? 34 * fs() : 0, ex = o.extra != null ? 1 : 0, cw0 = Math.max(D.w, 200 * fs()), maxH = LH - 24, per = Math.max(1, Math.floor((maxH - TH - 12 - ex * IH) / IH)), nc = Math.max(1, Math.ceil(grp.idx.length / per)), rows = Math.ceil(grp.idx.length / nc);
    const w = Math.min(LW - 12, Math.max(cw0 * nc, GS.length * 92 * fs())), cw = w / nc, ph = TH + rows * IH + ex * IH + 12; let py = D.y + D.h + 3; if (py + ph > LH - 6) py = Math.max(6, LH - 6 - ph); const px = Math.max(6, Math.min(D.x, LW - w - 6));
    M.hits = [{ x: 0, y: 0, w: LW, h: LH, f: () => { UV.dd = null; } }, { x: px, y: py, w, h: ph, f: () => {} }]; M.area = [];
    UV.rawRun(() => { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4; G.rr(px, py, w, ph, 8); ctx.fillStyle = '#efe5d0'; ctx.fill(); ctx.restore();
      ctx.strokeStyle = 'rgba(176,138,74,.8)'; ctx.lineWidth = 1; G.rr(px + .5, py + .5, w - 1, ph - 1, 8); ctx.stroke(); });
    if (TH) { const tw = (w - 8) / GS.length; GS.forEach((G0, i) => { const tx = px + 4 + i * tw, on = i === gi;
      if (on) UV.lacquer(tx + 2, py + 4, tw - 4, TH - 6, 5); UV.rawRun(() => G.txt(G0.name + (G0.badge ? '・' + G0.badge : ''), tx + tw / 2, py + 4 + (TH - 6) / 2, 13, on ? '#fff3d6' : INK, 'center', G.FONT, 800));
      M.hits.push({ x: tx, y: py + 2, w: tw, h: TH, f: () => { D.g = i; } }); }); }
    grp.idx.forEach((i, k) => { const col = Math.floor(k / rows), r = k % rows, ix = px + 4 + col * cw, iy = py + TH + 4 + r * IH, on = i === D.cur, dim = o.dim && o.dim(i);
      if (on) UV.lacquer(ix, iy, cw - 8, IH - 2, 5); else UV.zebra(r + 1, ix, iy, cw - 8, IH - 2);
      UV.rawRun(() => G.txt(D.items[i], ix + 10, iy + IH / 2, 13, on ? '#fff3d6' : dim ? '#9a8a74' : INK, 'left', G.FONT, on ? 800 : dim ? 500 : 700));
      M.hits.push({ x: ix, y: iy, w: cw - 8, h: IH, f: () => { UV.dd = null; D.set(i); } }); });
    if (ex) { const iy = py + ph - IH - 4, on = D.cur === o.extra; if (on) UV.lacquer(px + 4, iy, w - 8, IH - 2, 5); else UV.rawRun(() => { ctx.fillStyle = 'rgba(120,88,48,.14)'; G.rr(px + 4, iy, w - 8, IH - 2, 5); ctx.fill(); });
      UV.rawRun(() => G.txt(D.items[o.extra], px + w / 2, iy + IH / 2, 13, on ? '#fff3d6' : INK, 'center', G.FONT, 800)); M.hits.push({ x: px, y: iy, w, h: IH, f: () => { UV.dd = null; D.set(o.extra); } }); } }
  function draw() { const D = UV.dd, IH = 30 * fs(), n = D.items.length, ph = n * IH + 8, LH = G.LH, w = Math.max(D.w, 120 * fs());
    if ((D.opt && D.opt.groups) || ph > LH - 12) return drawG();
    let py = D.y + D.h + 3; if (py + ph > LH - 6) py = Math.max(6, D.y - ph - 3); const px = Math.min(D.x, G.LW - w - 6);
    M.hits = [{ x: 0, y: 0, w: G.LW, h: LH, f: () => { UV.dd = null; } }]; M.area = [];
    UV.rawRun(() => { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4; G.rr(px, py, w, ph, 8); ctx.fillStyle = '#efe5d0'; ctx.fill(); ctx.restore();
      ctx.strokeStyle = 'rgba(176,138,74,.8)'; ctx.lineWidth = 1; G.rr(px + .5, py + .5, w - 1, ph - 1, 8); ctx.stroke(); });
    D.items.forEach((t, i) => { const iy = py + 4 + i * IH, on = i === D.cur;
      if (on) UV.lacquer(px + 4, iy, w - 8, IH - 2, 5); else UV.zebra(i + 1, px + 4, iy, w - 8, IH - 2);
      UV.rawRun(() => G.txt(t, px + 14, iy + IH / 2, 13, on ? '#fff3d6' : INK, 'left', G.FONT, on ? 800 : 600));
      M.hits.push({ x: px, y: iy, w, h: IH, f: () => { UV.dd = null; D.set(i); } }); }); }
  const md = M.draw; M.draw = function () { const r = md.apply(this, arguments); if (UV.dd && M.open && !UV.pop) { const ik = UV.dd.key === 'ink' && G.INKP, FN = G.FONT; if (ik) { UV.skin = G.INKP.SK; G.FONT = G.FONT_S; }   /* 水墨頁的下拉：朱紅選中 */ try { draw(); } catch (e) { console.warn('uiv2 dd', e); UV.dd = null; } finally { if (ik) { UV.skin = null; G.FONT = FN; } } } return r; };
  const sh = M.show; M.show = function () { UV.dd = null; UV.pop = null; return sh.apply(this, arguments); };
  const cl = M.close; M.close = function () { if (UV.dd) { UV.dd = null; return; } return cl.apply(this, arguments); };
})();
/* ---------- r3.275.0：NPC 頁（對話選項打開：轉生、村長好感、橋上再戰） ----------
 * UV.openNpc({ glyph, title, right(), draw(x,y,w,h), onClose })：頂列同店舖（固定中字、✕ 離開），內容區和紙。
 * draw 內一律畫「真色」（rawRun），不經反色。 */
(function () {
  const ctx = G.ctx, M = G.MENU, UV = G.UIV2; if (!M || !UV) return; const fs = () => G.FS();
  const INK = '#2a1d10', SUB = '#4a3726', DIM = '#8a765e', RED = '#b8442f';
  UV.npc = null;
  UV.openNpc = o => { M.shop = null; M.show(); UV.npc = o; UV.dd = null; UV.pop = null; M.scroll.npcL = 0; M.scroll.npcR = 0; };
  /* 小元件 */
  UV.check = (x, y, s, on) => UV.rawRun(() => { if (on) { UV.lacquer(x, y, s, s, 3); G.txt('✓', x + s / 2, y + s / 2 + 1, 11, '#f3e3c0', 'center', G.FONT, 700); } else { G.rr(x + .5, y + .5, s - 1, s - 1, 3); ctx.strokeStyle = DIM; ctx.lineWidth = 1; ctx.stroke(); } });
  UV.seg = function (x, y, w, h, items, cur, set) { const n = items.length, iw = w / n, F0 = G.FS; G.FS = () => 1; try { UV.rawRun(() => {   /* r3.275.2：分段鈕字固定中字（同按鈕） */
      G.rr(x + .5, y + .5, w - 1, h - 1, 6); ctx.strokeStyle = 'rgba(90,60,30,.35)'; ctx.lineWidth = 1; ctx.stroke();
      items.forEach((it, i) => { const ix = x + i * iw, on = i === cur; if (on) { ctx.save(); G.rr(x, y, w, h, 6); ctx.clip(); UV.lacquer(ix, y, iw, h, 0); ctx.restore(); }
        else if (i) { ctx.fillStyle = 'rgba(90,60,30,.25)'; ctx.fillRect(ix, y + 4, 1, h - 8); }
        const [tt, ts] = UV.fit(it.t, iw - 8, 13); G.txt(tt, ix + iw / 2, y + h / 2 + 1, ts, on ? '#f3e3c0' : it.off ? '#b9a88f' : SUB, 'center', G.FONT, 700);
        if (!it.off && !on) M.hits.push({ x: ix, y, w: iw, h, f: () => set(i) }); }); }); } finally { G.FS = F0; } };
  /* 放得下才用原字級；太長先縮字（最小 9），再不行截斷加… */
  UV.fit = function (t, max, s, wt) { t = String(t); const f = fs(); ctx.font = `${wt || 700} ${s * f}px ${G.FONT}`; let w = ctx.measureText(t).width; if (w <= max) return [t, s];
    const s2 = Math.max(9, s * max / w); ctx.font = `${wt || 700} ${s2 * f}px ${G.FONT}`; while (t.length > 1 && ctx.measureText(t).width > max) t = t.slice(0, -2) + '…'; return [t, s2]; };
  UV.row = function (i, x, y, w, h, l, v, vc) { UV.zebra(i, x, y, w, h); UV.rawRun(() => { G.txt(l, x + 8, y + h / 2 + 1, 12, SUB, 'left', G.FONT, 500); if (v === undefined) return; ctx.font = `500 ${12 * fs()}px ${G.FONT}`;
    const [t, s] = UV.fit(v, w - 28 - ctx.measureText(l).width, 13); G.txt(t, x + w - 8, y + h / 2 + 1, s, vc || INK, 'right', G.FONT, 700); }); };
  UV.C = { INK, SUB, DIM, RED, UP: '#2f6b36' };
  const md = M.draw; M.draw = function () { const o = UV.npc; if (!o) return md.apply(this, arguments); if (!M.open) { UV.npc = null; return md.apply(this, arguments); }
    if (o.ink && G.INKP) return G.INKP.frame(o.ink);   /* r3.827.0：水墨頁（438） */
    const U = M.ui; M.hits = []; M.area = []; ctx.fillStyle = 'rgba(10,7,9,.92)'; ctx.fillRect(0, 0, G.LW, G.LH);
    const L = 12 + G.SAFE.l, T = 12 + G.SAFE.t, B = G.LH - 12 - G.SAFE.b, Rt = G.LW - 12 - G.SAFE.r, SH = 34, FS0 = G.FS; G.FS = () => 1;
    try { U.button(Rt - 84, T, 84, SH, '✕ 離開', () => M.close());
      const r = SH / 2, cx = L + r, cy = T + r; ctx.beginPath(); ctx.arc(cx, cy, r - 1, 0, 6.283); const g = ctx.createLinearGradient(0, T, 0, T + SH); g.addColorStop(0, '#6a3a1e'); g.addColorStop(1, '#3e2112'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#c9a24e'; ctx.lineWidth = 1; ctx.stroke();
      G.txt(o.glyph || '話', cx, cy + 1, 15, '#f3e3c0', 'center', G.FONT_S, 900); G.txt(o.title || '', L + SH + 8, cy + 1, 17, '#e3c27a', 'left', G.FONT_S, 900);
      const rt = o.right && o.right(); if (rt) G.txt(rt, Rt - 84 - 14, cy + 1, 14, '#f3d98a', 'right', G.FONT, 900); } finally { G.FS = FS0; }
    const top = T + SH + 10; UV.begin(); try { UV.rawRun(() => o.draw(L, top, Rt - L, B - top)); } catch (e) { console.warn('uiv2 npc', e); } finally { UV.end(); } };
  const cl = M.close; M.close = function () { const o = UV.npc; if (o) UV.npc = null; const r = cl.apply(this, arguments); if (o && o.onClose) try { o.onClose(); } catch (e) {} return r; };
})();
/* r3.275.1：軍奉行軍備視窗最後畫（蓋過小地圖等 HUD） */
(function () { const u0 = G.UI && G.UI.draw; if (!u0) return; G.UI.draw = function () { const r = u0.apply(this, arguments); try { if (G.KASSEN && G.KASSEN.late) G.KASSEN.late(); } catch (e) { console.warn('kz late', e); } return r; }; })();
