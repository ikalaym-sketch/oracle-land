/* ==========================================================================
 * 神諭之地 重製版 — 124_statui.js
 * Version : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.829.0  (2026-12-23)　程式打包成四包；舊選單與舊戰鬥介面刪除；橫幅、提示框、名牌、地名、區域等級、招名、練習卡、下拉小窗改水墨；補回夥伴信物
 * 舊版    : r3.277.2  (2026-12-01)　夥伴屬性頁拿掉說明文字
 * 舊版    : r3.275.0  (2026-12-01)　狀態只留總覽（其他移到詳細）
 * 舊版    : r3.273.0  (2026-12-01)　UI v2：總覽右下加「詳細」（詳細視窗）
 * 舊版    : r3.203.0  (2026-11-28)　r3.203.0：夥伴屬性頁改成有欄名的表格
 * 變更    : r3.97.0 新增。屬性介面（平衡第 5 步，分頁版）。
 *           ・角色 › 狀態：上方分頁「總覽／屬性／輸出與防護／詞條／套裝」。
 *             屬性：基礎（等級、巔峰、武器熟練、神社、職業、修練、稱號）＋綠字裝備加成（裝備基礎、強化、詞條、勾玉、套裝、名物）＝合計。
 *             輸出與防護：攻擊%、常駐增傷、會心期望、防禦減免、受傷減免、全抗、吸血、冷卻，附上限。
 *             詞條：身上裝備的詞條（含強化加成、+15 追加）依種類加總；勾玉另列。
 *             套裝：8 套的件數、2／4 件效果（生效亮色）。
 *           ・夥伴：分頁加「屬性」（基礎＋綠字裝備加成，基礎隨主角成長）。
 *           ・效能：裝備加成用「拿掉裝備重算一次」求得，只在 R.S 換新（裝備／升級變動）後算一次並快取，主角生命不受影響。
 * 依賴    : 08_menu（M.PAGE、M.ui）、07_rpg（recalc、itemStats、AFF、SETS）、105_forge2（強化百分比）、58_forge（GEMS）、49_party／51_party_grow（夥伴頁）。
 * ========================================================================== */
'use strict';
(function () {
  const M = G.MENU, R = G.RPG, C = G.C, fs = () => G.FS(); if (!M || !R || !M.PAGE) return;
  const GREEN = '#7fd36b';
  const KEYS = ['hp', 'atk', 'def', 'crit', 'critD', 'spd', 'cdr', 'ls', 'mf', 'gf'];
  const PCT = { crit: 1, critD: 1, spd: 1, cdr: 1, ls: 1, mf: 1, gf: 1, gdr: 1, gsdr: 1, gdmg: 1, gboss: 1, gelite: 1 };
  const num = (k, v) => { const r = Math.round(v * 10) / 10; return (Number.isInteger(r) ? r : r.toFixed(1)) + (PCT[k] ? '%' : ''); };

  /* ---------- 主角：基礎／裝備拆分（R.S 換新才重算） ---------- */
  let SP = null;
  function split() { const S = R.S; if (SP && SP.S === S) return SP;
    const d = R.d(), H = G.H, hp = H.hp, eq = d.eq; let base = {};
    try { d.eq = {}; R.recalc(); base = Object.assign({}, R.S); } catch (x) { console.warn('statui split', x); }
    finally { d.eq = eq; R.recalc(); H.hp = Math.min(H.hpMax, hp); }
    const tot = R.S, gear = {}; for (const k of KEYS) gear[k] = (tot[k] || 0) - (base[k] || 0);
    SP = { S: R.S, base, tot, gear }; return SP; }

  /* ---------- 共用畫法 ---------- */
  const T = (t, x, y, s, c, a, f, w) => G.txt(t, x, y, s, c || C.ink, a || 'left', f || G.FONT, w || 600);

  /* ---------- 角色頁分頁 ---------- */
  /* r3.275.0：狀態只留總覽；屬性／輸出與防護拿掉，詞條、套裝、受傷減免、全抗移到「詳細」視窗（188），共鳴／玉銘在 裝備›勾玉 */



  function affixData() { const d = R.d(), F2 = G.FORGE2, F = G.FORGE, sum = {}, gem = {};
    for (const s of R.SLOT) { const it = d.eq[s]; if (!it) continue; const p = F2 && F2.pct ? F2.pct(it.en || 0) : 1;
      for (const [k, v] of (it.aff || []).concat(it.affX ? [it.affX] : [])) { const o = sum[k] || (sum[k] = { v: 0, n: 0 }); o.v += v * p; o.n++; }
      if (!G.MAGA) for (const g of it.sock || []) if (g && F && F.GEMS) { const [ty, t] = String(g).split(':'); const G0 = F.GEMS[ty]; if (!G0) continue; const o = gem[ty] || (gem[ty] = { v: 0, n: 0, nm: G0[0] }); o.v += G0[1] * +t; o.n++; } }
    if (G.MAGA && G.MAGA.sumGem) Object.assign(gem, G.MAGA.sumGem());
    return { sum, gem, ks: Object.keys(sum).sort((a, b) => sum[b].v - sum[a].v) }; }
  G.STATUI = { affix: affixData, num, split: () => split() };


  /* ---------- 夥伴：屬性分頁（51_party_grow 呼叫） ---------- */
  const PY = G.PARTY;
  if (PY) PY.attrTab = function (id, x, y, w, h) { const s = PY.stats(id), c = PY.data(id) || {}, g = {};
    for (const k in c.eq || {}) { const it = c.eq[k]; if (!it) continue; const st = R.itemStats(it); for (const a of ['hp', 'atk', 'def', 'critD']) g[a] = (g[a] || 0) + (st[a] || 0); } g.crit = R.rtDR(s.rtc || 0);
    const L = 24 * fs(), ks = ['hp', 'atk', 'def', 'crit', 'critD'];
    /* r3.203.0：屬性頁改成表格——每列一項：本身／裝備加成／合計，上面有欄位名稱（原本只有一行說明文字，數字沒有欄名） */
    const RHh = Math.min(30 * fs(), (h - 70) / 6), x0 = x + 14, wAll = w - 28, cA = x0 + wAll * 0.46, cB = x0 + wAll * 0.70, cC = x0 + wAll - 10;
    T('項目', x0 + 10, y + 12, 10, C.sub, 'left', G.FONT, 600); T('本身', cA, y + 12, 10, C.sub, 'right', G.FONT, 600); T('裝備加成', cB, y + 12, 10, C.sub, 'right', G.FONT, 600); T('合計', cC, y + 12, 10, C.sub, 'right', G.FONT, 600);
    ks.forEach((k, i) => { const yy = y + 24 + i * RHh, t = s[k] || 0, gg = Math.min(g[k] || 0, t); G.ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.03)' : 'rgba(255,255,255,.06)'; G.rr(x0, yy, wAll, RHh - 3, 5); G.ctx.fill(); const my = yy + (RHh - 3) / 2 + 1;
      T(R.STATN[k] || k, x0 + 10, my, 12, C.ink, 'left', G.FONT, 600); T(num(k, t - gg), cA, my, 13, C.ink, 'right', G.FONT, 700); T(Math.abs(gg) >= 0.05 ? '+' + num(k, gg) : '—', cB, my, 13, Math.abs(gg) >= 0.05 ? GREEN : C.dim, 'right', G.FONT, 800); T(num(k, t), cC, my, 14, C.gold, 'right', G.FONT_S, 900); });
    /* r3.277.2：拿掉「受到的傷害減少（來自防禦）」等說明文字 */ };
})();
