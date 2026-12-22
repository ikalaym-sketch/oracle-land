/* ==========================================================================
 * 檔案    : js/297_bufpop.js
 * 版本    : r3.827.0  (2026-12-22)　水墨版：接在血條下、寬度照文字、直接寫效果、減益朱紅底、剩 10 秒變紅字
 * 舊版    : r3.824.0  (2026-12-21)　天下爭霸合戰：開戰前全部載好、夥伴可操作（本傳招式）、武將招式接劇情特效、普攻三段、合戰 QA 8 項、蒼真從標題進來看不到修正
 * 舊版    : r3.638.0  (2026-12-10)　增益列：減益最多 5、增益最多 4（剩餘時間短的優先），超過隱藏；浮窗可拖動／滾輪捲動，排序：減益→短時增益→茶點道具；r3.824 合戰 QA 8 項（德古拉轉階、頭像點擊、輸入保留、頭像列固定、夥伴可操作、招式準備中、起手武將、集中目標）
 * 舊版    : r3.637.0  (2026-12-10)　主角增益／減益圖示：名字右邊一排換新圖（S4～S6），剩 2 秒閃爍；新增主角減益（詛咒、束縛、被咬住、魅惑、緩速、定身）；點血條浮窗加圖示、減益排最前
 * 舊版    : r3.636.0  (2026-12-10)　增益改分來源計時、總和生效（上限 100）；燃燒 0.35／層、冰霜每層緩速 15%、感電受雷傷 +15%、流血每秒 0.36；頭目破韌改破防（硬直 0.5 秒、4 秒防禦歸零＋受傷 +30%）；刪追蹤會心
 * 舊版    : r3.507.3  (2026-12-06)　換場黑幕蓋住介面；增益全部有圖示；換圖補回茶點效果
 * 舊版    : r3.507.1  (2026-12-06)　新增：點左上血條區看目前的增益與剩餘時間
 * 說明    : ・點血條／名字一帶（頭像以外）→ 浮窗列出：茶點（食／飲）、道具效果（256）、戰鬥中的短暫增益（G.BUFF）。
 *           ・浮窗開著時，點任何地方＝關閉（這一下不會變成攻擊或移動）；頭像仍是開選單。
 * 依賴    : 04_ui（UI.draw、HUD2.tap 掛點）、101_shop2（SHOP2.TEA、rpg.food）、256_items（ITEMS.buf／IT）、15_skill（G.BUFF）
 * ========================================================================== */
'use strict';
(function () {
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
})();
