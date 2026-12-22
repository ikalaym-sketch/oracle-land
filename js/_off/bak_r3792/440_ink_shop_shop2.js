/* ============================================================
 * 檔名    : 440_ink_shop.js
 * Version : r3.827.0  (2026-12-22)　新增：店舖頁改水墨（購買／賣出／升級、工坊與研究的功能分頁）
 * 內容    : ・左分頁：購買、賣出、工坊（鍛冶舖）／研究（珍品屋）、升級；工坊、研究點進去是下一層，左下回店舖
 *           ・購買：左貨架（圖示＋價格）、中商品圖、右說明＋數量＋要付／付完剩；裝備類直接看完整比較卡
 *           ・升級：店舖圖（a/sumi/shop_*）＋這一級／下一級對照＋費用
 *           ・賣出、強化、鍛鍊、打造、鑑定、精煉……用原本的頁面，放進水墨外框
 * 說明    : 資料與買賣在 21_shop（S.ui）、58_forge（F.shopEff／shopUp），這裡只管畫面。
 * 依賴    : 438_ink_page（G.INKP）、21_shop、58_forge、105_forge2（賣出頁）、129_magatama、194_ng2
 * ============================================================ */
'use strict';
(function () {
  const IP = G.INKP, S = G.SHOP, M = G.MENU, UV = G.UIV2; if (!IP || !S || !S.ui || !M) return; const C = IP.C, ctx = G.ctx, SU = S.ui, R = () => G.RPG;
  const PIC = { smith: 'shop_forge', med: 'shop_medicine', tea: 'shop_tea', goods: 'shop_general', curio: 'shop_curio', peddler: 'shop_peddler' }, NM = { smith: '鍛冶舖', med: '藥舖', tea: '茶食攤', goods: '雜貨舖', curio: '珍品屋', peddler: '行商', yg: '妖玉交換' };
  const ty = () => S.type(M.shop || ''), num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',');
  /* 目前在哪：buy／sell／up／fn（功能頁） */
  const where = () => { const t = ty(), xt = S.xtabs ? S.xtabs(t) : [], xb = SU.buyOnly(t) ? 1 : 2, fns = xt.filter(n => n !== '升級'), k = S.tab >= xb ? xt[S.tab - xb] : S.tab === 1 ? '賣出' : '購買'; return { t, xt, xb, fns, k, fn: S.tab >= xb && k !== '升級' }; };
  const go = i => { S.tab = i; S.sel = 0; S.qty = 1; S.pop = 0; M.scroll.shopL = M.scroll.inkshop = 0; };
  const itemIcon = it => { const r = R(); return r.icon ? r.icon(it) : r.TPL[it.t].slot === 'weapon' ? 'wpn:' + G.WPN.curId() : 'slot_' + r.TPL[it.t].slot; };
  const icon = (r, x, y, s) => { if (!G.drawIcon || !G.drawIcon(r.it ? itemIcon(r.it) : r.ic, x, y, s)) IP.txt((r.n || '').slice(0, 1), x + s / 2, y + s / 2 + 1, s * .5 / G.FS(), C.gold, 'center', 900); };
  /* 原本的頁面放進外框 */
  const embed = (a, f) => { const z = a.z, x0 = a.x - 6 * z, y0 = G.SAFE.t + 10 * z; IP.fitIn(x0, y0, a.x + a.w - x0, a.bot - y0 - 2 * z, 610 * z, (x, y, w, h) => { const lw = Math.floor(Math.min(380 * z, w * .5)); f(x, y, lw, h, x + lw + 8, w - lw - 8); }); };

  const lockd = q => q.sold || /🔒/.test(q.n || ''), clean = n => String(n || '').replace(/^［.］/, '').replace(/^【[^】]*】/, '').replace(/\s*🔒/, '');   /* 清單太窄：分類改用右邊的印，不塞在名字前面 */
  /* ---------- 購買 ---------- */
  function buy(a, w) { const z = a.z, rows = SU.list(w.t, M.shop), { lw, rx, rw, hy } = IP.cols(a), cur0 = SU.CUR(w.t), top = IP.head(w.t === 'tea' ? '今天的茶食' : '貨架', a.x, hy, lw, rows.length ? rows.length + ' 樣' : '');
    if (!rows.length) { IP.txt('今天沒有貨了，明天再來', a.x + a.w / 2, a.y + a.h * .54, 16, C.sub, 'center'); return; } S.sel = Math.min(Math.max(0, +S.sel || 0), rows.length - 1); const r = rows[S.sel], cur = r.cur || cur0, have = SU.haveOf(cur), Q = R().QUAL;
    IP.list('inkshop', a.x, top, lw, a.bot - top - 14 * z, rows.map(q => ({ n: clean(q.n), icon: (x, y, s) => icon(q, x, y, s), ring: q.it ? Q[q.it.q].c : null, tag: q.sold ? '售完' : /🔒/.test(q.n || '') ? '未開放' : num(q.p), tagc: lockd(q) ? C.dim : SU.haveOf(q.cur || cur0) >= q.p ? '#7A5420' : C.red, dim: lockd(q) })), S.sel, i => { S.sel = i; S.qty = 1; });
    const verb = w.t === 'yg' || (S.XS && S.XS[w.t]) ? '兌換' : '購入';
    if (r.it) { const x0 = a.x + lw + 12 * z, y0 = G.SAFE.t + 10 * z; IP.fitIn(x0, y0, a.x + a.w - x0, a.bot - y0 - 2 * z, 330 * z, (x, y, w1, h) => M.ui.itemCard(x, y, w1, h, r.it, R().d().eq[R().TPL[r.it.t].slot], r.sold ? [] : [[verb + '　' + num(r.p) + (S.XS && S.XS[w.t] ? '' : ' ' + cur), () => r.buy(), have >= r.p ? 'main' : 'off']])); return; }
    const mw = rx - a.x - lw; if (mw > 90 * z) { const s = Math.min(mw * .7, 112 * z), cx = a.x + lw + mw / 2 - 2 * z, cy = a.y + a.h * .52, g = ctx.createRadialGradient(cx, cy, s * .1, cx, cy, s * .85); g.addColorStop(0, 'rgba(60,40,26,.36)'); g.addColorStop(.6, 'rgba(60,40,26,.15)'); g.addColorStop(1, 'rgba(60,40,26,0)'); ctx.fillStyle = g; ctx.fillRect(cx - s, cy - s, s * 2, s * 2); icon(r, cx - s / 2, cy - s / 2, s); }
    const bh = IP.BH(), by = a.bot - bh - 4 * z, room = r.max !== undefined && r.have !== undefined ? r.max - r.have : 99, mx = r.multi ? Math.max(1, Math.min(99, room, Math.floor(have / Math.max(1, r.p)))) : 1; S.qty = Math.max(1, Math.min(mx, S.qty || 1)); const q = r.multi ? S.qty : 1, pay = r.p * q, nR = (r.have !== undefined ? 1 : 0) + (r.multi ? 4 : 2);
    const kd = (String(r.n).match(/^［(.)］/) || [])[1]; let y = IP.name(clean(r.n), rx, a.y + 48 * z, rw, r.sold ? '售完' : kd || null, 21) + 1 * z; const dl = 13 * 1.45 * G.FS(), rh = Math.min(IP.rh() + z, (by - y - dl - 9 * z) / nR), dh = Math.max(1, Math.floor((by - y - nR * rh - 7 * z) / dl)); y = IP.para(r.d || r.sub || '', rx, y, rw, 13, C.sub, 13 * 1.45, 700, dh) + 4 * z;
    if (r.have !== undefined) y = IP.row('持有', r.have + (r.max ? '／' + r.max : ''), rx, y, rw, rh); y = IP.row(r.multi ? '單價' : verb === '購入' ? '售價' : '需要', num(r.p) + ' ' + cur, rx, y, rw, rh);
    if (r.multi) { IP.txt('數量', rx, y + rh / 2 + 1, 13, C.sub); const s = Math.min(rh - 3, 25 * z), cy = y + rh / 2, xR = rx + rw - s / 2, xL = xR - s - 40 * z, b = (x, t, on, f) => { ctx.fillStyle = on ? '#2B211A' : 'rgba(110,74,48,.3)'; ctx.beginPath(); ctx.arc(x, cy, s / 2, 0, 6.283); ctx.fill(); ctx.strokeStyle = C.cream; ctx.lineWidth = 1.8 * z; ctx.beginPath(); ctx.moveTo(x - s * .22, cy); ctx.lineTo(x + s * .22, cy); if (t) { ctx.moveTo(x, cy - s * .22); ctx.lineTo(x, cy + s * .22); } ctx.stroke(); if (on) M.hits.push({ x: x - 21 * z, y: cy - 19 * z, w: 42 * z, h: 38 * z, f }); };
      b(xL, 0, q > 1, () => { S.qty = Math.max(1, S.qty - 1); }); IP.txt(String(q), (xL + xR) / 2, cy + 1, 16, C.ink, 'center', 900); b(xR, 1, q < mx, () => { S.qty = Math.min(mx, S.qty + 1); });
      if (mx > 2 && q < mx) { const x = xL - s / 2 - 12 * z; IP.txt('最多', x, cy + 1, 13, C.red, 'right', 900); const tw = IP.wid('最多', 13, 900); M.hits.push({ x: x - tw - 8 * z, y: cy - 18 * z, w: tw + 14 * z, h: 36 * z, f: () => { S.qty = mx; } }); } IP.line(rx, y + rh - .5, rw); y += rh; y = IP.row('要付', num(pay) + ' ' + cur, rx, y, rw, rh, have >= pay ? C.ink : C.red); }
    IP.row('付完剩', have >= pay ? num(have - pay) + ' ' + cur : '還差 ' + num(pay - have), rx, y, rw, rh, have >= pay ? C.ink : C.red);
    const bw = Math.min(rw, 180 * z); IP.btn(rx + (rw - bw) / 2, by, bw, bh, r.sold ? '售完' : verb + (q > 1 ? ' ×' + q : ''), r.sold ? null : () => { r.buy(q); S.qty = 1; }, !r.sold && have >= pay ? 'main' : 'off'); }

  /* ---------- 升級 ---------- */
  function upg(a, w) { const z = a.z, F = G.FORGE, u = F.shopUp(w.t), n = u.n, E0 = F.shopEff(w.t, n), E1 = n < 10 ? F.shopEff(w.t, n + 1) : [], rw = Math.max(224 * z, Math.min(300 * z, a.w * .44)), rx = a.x + a.w - rw, pw = rx - a.x - 14 * z, ps = Math.min(pw, (a.bot - a.y - 40 * z) * 1.06, 300 * z); IP.sumi(PIC[w.t] || 'shop_general', a.x + pw / 2, a.y + 30 * z + (a.h - 30 * z) / 2, ps);
    const by = a.bot - IP.BH() - 4 * z, d = R().d(), mats = Object.keys(u.c.m || {}); let y = IP.name(NM[w.t] || '店舖', rx, a.y + 48 * z, rw, 'Lv ' + n + '／10', 23); const L = [...new Set(E1.concat(E0).map(e => e[0]))], v = (E, k) => { const e = E.find(e => e[0] === k); return e ? e[1] : '—'; }, nr = L.length + (n < 10 ? 1 + (mats.length ? 1 : 0) : 0), rh = Math.min(IP.rh() + 3 * z, (by - y - 6 * z) / Math.max(1, nr));
    for (const k of L) { const o = v(E0, k), t = v(E1, k); if (n >= 10 || o === t) { y = IP.row(k, o, rx, y, rw, rh); continue; } IP.txt(k, rx, y + rh / 2 + 1, 13, C.sub); const tw = IP.wid(t, 13.5, 900); IP.txt(t, rx + rw, y + rh / 2 + 1, 13.5, C.up, 'right', 900); IP.chev(rx + rw - tw - 14 * z, y + rh / 2, 3.6 * z, C.sub); IP.txt(o, rx + rw - tw - 22 * z, y + rh / 2 + 1, 13, C.ink, 'right'); IP.line(rx, y + rh - .5, rw); y += rh; }
    if (n < 10) { y = IP.row('費用', num(u.c.g) + ' 錢', rx, y, rw, rh, d.gold >= u.c.g ? C.ink : C.red); if (mats.length) y = IP.row('五種素材', '各 ' + u.c.m.iron, rx, y, rw, rh, mats.every(k => (d.mats[k] || 0) >= u.c.m[k]) ? C.ink : C.red); }
    const bw = Math.min(rw, 180 * z); IP.btn(rx + (rw - bw) / 2, by, bw, IP.BH(), n >= 10 ? '已達最高等級' : '升級店舖', n >= 10 ? null : () => { if (!u.ok) return G.UI.toast(d.gold < u.c.g ? '錢不夠（需要 ' + num(u.c.g) + '）' : '素材不夠（五種各 ' + u.c.m.iron + '）'); G.FORGE.upShop(w.t); }, u.ok ? 'main' : 'off'); }

  /* ---------- 頁 ---------- */
  IP.shop = { get icon() { const w = where(); return w.fn ? (w.t === 'smith' ? 'equip' : 'study') : 'shop'; }, get title() { const w = where(); return w.fn ? SU.WS[w.t] || w.k : NM[w.t] || (S.XS && S.XS[w.t] && S.npc && S.npc.name) || G.NPCD.SHOPN[w.t] || '店舖'; }, get pine() { const w = where(); return !(w.fn || w.k === '賣出'); },
    get host() { const t = ty(); if (!(S.XS && S.XS[t]) && t !== 'yg') return null; const K = G.DLG && G.DLG.bustKey, n = S.npc || {}, k = K && ((n.name && K(n.name)) || (n.pid && K('#' + n.pid))); return k ? String(k).replace(/^bust_/, '') : null; },
    tabs() { const w = where(); if (w.fn) return w.fns.map(n => ({ t: n, on: n === w.k, f: () => go(w.xb + w.xt.indexOf(n)) })); const L = [{ t: '購買', on: S.tab === 0, f: () => go(0) }]; if (w.xb === 2) L.push({ t: '賣出', on: S.tab === 1, f: () => go(1) });
      if (w.fns.length) L.push({ t: SU.WS[w.t] || w.fns[0], on: false, f: () => go(w.xb + w.xt.indexOf(w.fns[0])) }); if (w.xt.includes('升級')) L.push({ t: '升級', on: w.k === '升級', f: () => go(w.xb + w.xt.indexOf('升級')) }); return L.length > 1 ? L : []; },
    link() { const w = where(); return w.fn ? { t: NM[w.t] || '店舖', f: () => go(0) } : null; }, stat() { const w = where(); return w.fn ? null : [SU.CUR(w.t), num(SU.haveOf(SU.CUR(w.t)))]; },
    note() { const w = where(); return w.fn ? '錢　' + num(SU.haveOf('錢')) : ''; },
    back() { const w = where(); if (w.fn) { go(0); return true; } return false; },
    draw(a) { const w = where(); if (w.k === '升級') return upg(a, w); if (w.k === '賣出') return embed(a, (x, y, lw, h, cx, cw) => SU.sellPage(x, y, lw, h, cx, cw)); if (w.fn) return embed(a, (x, y, lw, h, cx, cw) => S.xpage(w.t, S.tab - w.xb + 2, x, y, lw, h, cx, cw)); return buy(a, w); } };
})();
