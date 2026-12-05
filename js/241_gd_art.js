/* ==========================================================================
 * 檔案    : js/241_gd_art.js
 * 版本    : r3.476.0  (2026-12-05)　天槍重做：巨槍在斜前上方現身→斜砸落地；爆破圖放大放慢＋衝擊環＋白閃
 * 舊版    : r3.475.0  (2026-12-05)　雷神之鎚：火槍新出手流程（VX.shot，含 92 曳光彈 tb／tp）的子彈改畫雷彈；烏勒爾之弓招式箭也套追魂箭
 * 舊版    : r3.474.0  (2026-12-01)　烏勒爾之弓：普攻箭改畫成追魂箭（白色魂羽、轉彎追蹤）；新出手流程的投射物也接上名物專屬圖
 * 舊版    : r3.451.0  (2026-12-01)　圖集被記憶體回收後自動重載（舊參照改畫新圖）；場景必備圖集登記（G11/G12/G13 不回收、進場先載）；小型敵攻擊 75% 折扣拿掉
 * 舊版    : r3.430.0  (2026-12-05)　天槍：升到 10 個身高再砸下、槍身與落地特效放大
 * 舊版    : r3.388.0  (2026-12-04)　新增：外傳補充素材接入——名物圖示 12、裝備特效 18 段、對馬零件與守島之碑
 * 說明    : 一、名物圖示：北歐名物（it.uq＝gd_*）在背包／裝備頁改用 a/gd/relic/icon_gd_*.webp；圖還沒載好就用原本的部位圖示。
 *           二、裝備特效（a/p/b_gd_eqfx，bosses.json）：232 的裝備事件呼叫 G.GDFX.ev(名, 參數)；有圖就播圖、回傳 true（232 就不畫程式光效）。
 *               提爾鋒（命中暴擊、低血詛咒纏身）、格拉墨（破綻斬）、冥冰鐮（冰痕：生成→循環→融解）、昆古尼爾（升空→落槍→衝擊，第 3 格碰地）、
 *               烏勒爾之弓（追魂箭＋命中）、雷神之鎚（雷彈＋雷鏈兩端綁目標＋命中）、雷神鐵手套（落雷）、恐懼之盔（頭上恐懼印）、
 *               英靈殿套裝（復活）、八足神駒蹄（衝刺）、德羅普尼爾（金幣）、諾倫之線（召喚／離開）。
 *           三、對馬・壹岐：T02 地上的人偶／車輪／底座（拿到前看得到）；拿到時畫面中間跳零件圖示；
 *               後山 hub_mountain 守島之碑（ts_end 後；傍晚 17 點～早上 6 點用黃昏版）。指南車本體在 238。
 * 依賴    : 232_gd_after（GX 事件）、237_ts_story（旗標）、12_anim（A.load／draw／frameAt）、226（OCC）、19_ui8（drawIcon）
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx, SC = G.SC, H = G.H, A = G.ANIM, HH = () => G.HERO_H, TK = 1000 / 60, F = () => G.SAVE.data.flags;
  const IM = {}; const img = p => { let im = IM[p]; if (!im) { im = IM[p] = new Image(); im.src = p + '?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };

  /* ============================ 一、名物圖示 ============================ */
  const RL = ['gd_tyrfing', 'gd_gram', 'gd_helscythe', 'gd_gungnir', 'gd_ullr', 'gd_mjolnir', 'gd_aegis', 'gd_jarn', 'gd_megin', 'gd_sleipnir', 'gd_draupnir', 'gd_norn'];
  (function hi() { const R = G.RPG; if (!R || !R.icon || !G.drawIcon) return setTimeout(hi, 80); const ic0 = R.icon, d0 = G.drawIcon;
    R.icon = it => { const n = ic0(it); return it && RL.includes(it.uq) ? 'gdrelic:' + it.uq + '|' + (n || '') : n; };
    G.drawIcon = function (k, x, y, s, a) { if (typeof k !== 'string' || !k.startsWith('gdrelic:')) return d0.apply(this, arguments); const [id, fb] = k.slice(8).split('|'), im = img('a/gd/relic/icon_' + id + '.webp');
      if (!im) return fb ? d0.call(this, fb, x, y, s, a) : false; const a0 = ctx.globalAlpha; if (a !== undefined) ctx.globalAlpha = a0 * a; ctx.drawImage(im, x, y, s, s); ctx.globalAlpha = a0; return true; }; })();

  /* ============================ 二、裝備特效 ============================ */
  const FU = 'b_gd_eqfx'; let fu = null, ask = 0;
  const want = () => { try { const o = G.MEIBUTSU && G.MEIBUTSU.ON(); return !!o && RL.some(id => o[id]); } catch (x) { return false; } };
  const on = id => { try { return G.MEIBUTSU.ON()[id]; } catch (x) { return null; } };
  setInterval(() => { if (fu && fu.freed) { fu = null; ask = 0; }   /* r3.451.0：圖集被記憶體回收 → 重新載入（原本一直拿著空的舊圖，符文石只剩備用畫法） */
    if (fu || ask || !want()) return; ask = 1; Promise.resolve(A.load(FU)).then(() => { fu = A.get(FU); }).catch(() => { ask = 0; }); }, 1500);
  const L = [];
  /* 一段特效：n＝動作名、h＝整格高度（主角身高倍數）、life＝循環型的總長（格）、fol＝每格更新位置 */
  function fx(n, x, y, o) { if (!fu || !fu.act[n]) return false; L.push(Object.assign({ n, x, y, t: 0, h: 1, fl: false, a: 1 }, o || {})); return true; }
  const cell = c => c.cell[1] * (c.k || 1);
  /* 依時間取格：非循環＝照毫秒播完；有 lp＝先播到 lp 起點、在 lp 範圍循環直到 life−(尾段長)、再播尾段 */
  function frameOf(c, o) { const ms = o.t * TK / (o.sl || 1); if (!c.lp || !o.life) { if (ms >= A.dur(c)) return null; return A.frameAt(c, ms); }
    const f = c.f, sum = (i, j) => { let s = 0; for (let k = i; k < j; k++) s += f[k][6]; return s; }, pre = sum(0, c.lp[0]), loop = sum(c.lp[0], c.lp[1] + 1), post = sum(c.lp[1] + 1, f.length), end = o.life * TK;
    if (ms >= end) return null; let m; if (ms < pre) m = ms; else if (ms > end - post) m = pre + loop + (ms - (end - post)); else m = pre + ((ms - pre) % Math.max(1, loop));
    let s = 0; for (const q of f) { s += q[6]; if (m < s) return q; } return f[f.length - 1]; }
  const KF = n => { const c = fu && fu.act[n]; return c; };
  const ev = (k, a) => { if (!fu) return false; const hy = e => e.y - HH() * SC.depth(e.y) * (e.ratio || 1) * 0.55;
    switch (k) {
      case 'tyr': return fx('fx_tyrfing_crit', a.x, hy(a), { h: 1.3 });
      case 'gram': return fx('fx_gram_slash', a.x, a.y - HH() * 0.15, { h: 1.6, fl: H.x > a.x });
      case 'ice': return fx('fx_ice_trail', a.x, a.y, { h: 1.1, life: a.life });
      case 'chain': fx('fx_thunder_hit', a.x1, a.y1, { h: 1.1 }); return fx('fx_chain_lightning', a.x0, a.y0, { x1: a.x1, y1: a.y1, chain: 1 });
      case 'jarn': return fx('fx_jarn_thunder', a.x, a.y, { h: 4 });
      case 'fear': return fx('fx_fear_mark', a.x, a.y, { h: 0.55, life: 60, fol: o => { o.x = a.x; o.y = a.y - HH() * SC.depth(a.y) * (a.ratio || 1) * 1.25; if (a.st === 'dead') o.life = 0; } });
      case 'revive': return fx('fx_valhalla_revive', H.x, H.y, { h: 3, fol: o => { o.x = H.x; o.y = H.y; } });
      case 'dash': return fx('fx_sleipnir_dash', H.x, H.y, { h: 1.1, fl: H.face < 0 });
      case 'gold': return fx('fx_draupnir_gold', a.x, hy(a), { h: 1 });
      case 'nornIn': return !!a && fx('fx_norn_summon', a.x, a.y, { h: 2.6 });
      case 'nornOut': return fx('fx_norn_leave', a.x, a.y, { h: 2.6 });
      case 'gung': { if (!KF('gungnir_spear')) return false;   /* r3.476.0：巨槍（4.5 身高）在主角斜前上方現身 → 第 12～24 格斜砸落地 → 落地爆破圖放大、放慢＋衝擊環＋白閃＋擊飛 */
        const k = HH() * SC.depth(a.y); fx('fx_gungnir_rise', H.x, H.y, { h: 3.2 });
        L.push({ n: 'gungnir_spear', spear: 2, sx: H.x + a.f * k * 0.6, sy: H.y - k * 3.4, x: a.x, y: a.y, f: a.f, t: 0, life: 34, h: 0 });
        G.STORY.later(24, () => { fx('fx_gungnir_impact', a.x, a.y + k * 0.15, { h: 6.5, sl: 1.7 }); const V = G.VX; if (V && V.ring) { V.ring({ x: a.x, y: a.y, r0: 0.3, r1: 3.6, lw: 0.22, life: 22, col: '255,225,140' }); V.ring({ x: a.x, y: a.y, r0: 0.2, r1: 2.4, lw: 0.12, life: 14, col: '255,255,235' }); } });
        return true; } }
    return false; };
  /* 提爾鋒低血詛咒：持續纏身 */
  let curse = null;
  /* 追魂箭／雷彈：標記投射物、命中時播命中特效 */
  (function hs() { const W = G.WPN; if (!W || !W.shoot) return setTimeout(hs, 80); const sh0 = W.shoot; W.shoot = function () { const n0 = G.PROJ.length, r = sh0.apply(this, arguments);
      const k = W.curId() === 'yumi' && on('gd_ullr') ? 'soul' : W.curId() === 'teppo' && on('gd_mjolnir') ? 'bolt' : null; if (k) for (let i = n0; i < G.PROJ.length; i++) G.PROJ[i].gdA = k; return r; }; })();
  /* r3.475.0：新出手流程（77 c.shoot → VX.shot：普攻、招式、奧義）的子彈／箭也套裝備圖：雷神之鎚＋火槍＝雷彈、烏勒爾之弓＋和弓＝追魂箭 */
  (function hv() { const V = G.VX; if (!V || !V.shot) return setTimeout(hv, 80); const s0 = V.shot; V.shot = function (o) { const p = s0.apply(this, arguments);
      try { if (p && !p.gdA && !p.foe) { const w = G.WPN.curId(); if (w === 'teppo' && /^(bullet|pellet|tb|tp)$/.test(p.k) && on('gd_mjolnir')) p.gdA = 'bolt'; else if (w === 'yumi' && /arrow/.test(p.k) && on('gd_ullr')) p.gdA = 'soul'; } } catch (x) {} return p; }; })();
  (function hd() { if (!G.damageOni || !G.RPG) return setTimeout(hd, 80); const d0 = G.damageOni; G.damageOni = function (e, m, big, fc, opt) { const h0 = e && e.hp, r = d0.apply(this, arguments);
      try { if (fu && e && e.hp < h0 && !(opt && (opt.party || opt.rune)) && !e.ally) { const w = G.WPN.curId();
          if (w === 'yumi' && on('gd_ullr')) fx('fx_soul_arrow_hit', e.x, e.y - HH() * SC.depth(e.y) * (e.ratio || 1) * 0.55, { h: 1.1 });
          else if (w === 'teppo' && on('gd_mjolnir')) fx('fx_thunder_hit', e.x, e.y - HH() * SC.depth(e.y) * (e.ratio || 1) * 0.55, { h: 1 }); } } catch (x) {}
      return r; }; })();
  const fs0 = G.fxStep; G.fxStep = function () { fs0(); if (!fu) return;
    for (let i = L.length - 1; i >= 0; i--) { const o = L[i]; o.t++; if (o.fol) o.fol(o); if (o.life !== undefined && o.t >= o.life || o.t > 600) L.splice(i, 1); }
    const want = on('gd_tyrfing') && H.hp > 0 && H.hp < H.hpMax * 0.3 && G.mode === 'play';
    if (want && !curse) { curse = { n: 'fx_tyrfing_curse', x: H.x, y: H.y, t: 0, h: 1.7, a: 0.85, life: 1e9, fol: o => { o.x = H.x; o.y = H.y + 2; } }; L.push(curse); }
    else if (!want && curse) { curse.life = Math.min(curse.life, curse.t + 1); curse = null; } };
  const en0 = SC.enter.bind(SC); SC.enter = function () { L.length = 0; curse = null; return en0.apply(SC, arguments); };
  /* r3.476.0：天槍巨槍：0～12 格在斜前上方現身（淡入、微微後拉、金光）→ 12～24 格加速砸向落點（殘影）→ 落地交給爆破圖 */
  function drawSpear(o, c) { const fr = c.f[0], k = HH() * SC.depth(o.y), len = k * 4.5, sc = len / fr[2], T1 = 12, T2 = 24;
    const ang = Math.atan2(o.y - o.sy, o.x - o.sx); let px, py, al = 1, tr = 0;
    if (o.t < T1) { const u = o.t / T1; al = u; px = o.sx - Math.cos(ang) * k * 0.4 * u; py = o.sy - Math.sin(ang) * k * 0.4 * u; }
    else if (o.t < T2) { const u = (o.t - T1) / (T2 - T1), e = u * u; tr = 1; px = o.sx + (o.x - o.sx) * e; py = o.sy + (o.y - o.sy) * e; }
    else { px = o.x; py = o.y; al = Math.max(0, 1 - (o.t - T2) / 6); if (al <= 0) return; }   /* 落地後交給爆破圖（圖內有插地的槍） */
    const tip = (o.t < T2 ? 0.5 : 0.32) * len, cx = px - Math.cos(ang) * tip, cy = py - Math.sin(ang) * tip;   /* 槍尖對準 px,py；落地後埋進地面 18% */
    if (tr) for (let i = 3; i >= 1; i--) { ctx.save(); ctx.globalAlpha = 0.22 / i; ctx.globalCompositeOperation = 'lighter'; ctx.translate(cx - Math.cos(ang) * k * 0.9 * i, cy - Math.sin(ang) * k * 0.9 * i); ctx.rotate(ang); A.draw(fu, fr, 0, 0, sc, false, 1); ctx.restore(); }
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
    if (o.t < T2 + 6) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * (0.45 + 0.25 * Math.sin(G.t * 0.5)); A.draw(fu, fr, 0, 0, sc * 1.06, false, 1); ctx.restore(); }
    A.draw(fu, fr, 0, 0, sc, false, al); ctx.restore(); }
  function drawOne(o) { const c = fu.act[o.n]; if (!c) return; const d = SC.depth(o.y);
    if (o.spear === 2) { drawSpear(o, c); return; }
    if (o.spear) { const fr = c.f[0], up = Math.min(1, o.t / 12), fall = Math.max(0, (o.t - 16) / 10); if (o.t > 26) return; const hgt = HH() * (fall > 0 ? 10 * (1 - Math.min(1, fall)) : 1.2 + 8.8 * up), x = o.x - o.f * HH() * 1.6 * (1 - Math.min(1, fall)), y = o.y - hgt;
      ctx.save(); ctx.translate(x, y); ctx.rotate(fall > 0 ? Math.PI / 2 - 0.35 * o.f : -Math.PI / 2); A.draw(fu, fr, 0, 0, HH() * 3.4 / (512 * c.k), false, 1); ctx.restore(); return; }
    const fr = frameOf(c, o.life === 1e9 ? Object.assign({}, o, { life: o.t + 99999 }) : o); if (!fr) { o.life = 0; return; }
    if (o.chain) { const [p0, p1] = c.ep, dx = o.x1 - o.x, dy = o.y1 - o.y, D = Math.hypot(dx, dy), sx = D / Math.max(1, p1[0] - p0[0]), sy = Math.min(sx, HH() * 0.6 / (128 * c.k));
      ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(Math.atan2(dy, dx)); ctx.scale(sx, sy); ctx.globalCompositeOperation = 'lighter'; A.draw(fu, fr, -p0[0], -p0[1], 1, false, 1); ctx.restore(); return; }
    A.draw(fu, fr, o.x, o.y, HH() * d * o.h / cell(c), o.fl, o.a); }
  const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); if (!fu) return r;
    try { for (const o of L) drawOne(o);
      for (const p of (G.VX && G.VX.P) || []) { if (!p.gdA || p.dead) continue; const c = fu.act[p.gdA === 'soul' ? 'fx_soul_arrow' : 'fx_thunder_bullet']; if (!c) continue; const fr = A.frameAt(c, G.t * TK), d = SC.depth(p.y);   /* r3.474.0：新出手流程的箭（VX.P）也畫追魂箭 */
        ctx.save(); ctx.translate(p.x, p.y - (p.z || 0)); ctx.rotate(Math.atan2((p.vy || 0) * 0.6, p.vx || 1)); A.draw(fu, fr, 0, 0, HH() * d * (p.gdA === 'soul' ? 1.3 : 0.8) / (c.cell[0] * c.k), false, 1); ctx.restore(); }
      for (const p of G.PROJ) { if (!p.gdA) continue; const c = fu.act[p.gdA === 'soul' ? 'fx_soul_arrow' : 'fx_thunder_bullet']; if (!c) continue; const fr = A.frameAt(c, G.t * TK); const d = SC.depth(p.y);
        ctx.save(); ctx.translate(p.x, p.y - (p.h || 0)); ctx.rotate(Math.atan2((p.vy || 0) * 0.6, p.vx || 1)); A.draw(fu, fr, 0, 0, HH() * d * (p.gdA === 'soul' ? 1.3 : 0.8) / (c.cell[0] * c.k), false, 1); ctx.restore(); } } catch (x) {}
    return r; };
  G.GDFX = { ev, fx, L, ok: () => !!fu };

  /* ============================ 三、對馬・壹岐：零件、守島之碑 ============================ */
  const PT = [['figure', 'ts_figure', 900, 520, '指南車的人偶'], ['wheel', 'ts_wheel', 330, 600, '指南車的車輪'], ['base', 'ts_base', 1380, 560, '指南車的底座']];
  const MON = [880, 386];
  const dusk = () => { const h = new Date().getHours(); return h >= 17 || h < 6; };
  (function hkO() { const O = G.OCC; if (!O || !O.add) return setTimeout(hkO, 80); const oa = O.add.bind(O);
    O.add = function (Ls) { oa(Ls); const f = F();
      if (SC.id === 'T02' && f.ts_open) for (const [k, fl, x, y] of PT) { if (f[fl]) continue; const im = img('a/ts/part_' + k + '_ground.webp'); if (!im) continue;
        Ls.push({ y, oc: { fn: () => { const s = HH() * SC.depth(y) * 0.42 / 230; ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, y, 60 * s * 1.6, 16 * s * 1.6, 0, 0, 6.283); ctx.fill(); ctx.restore();
          ctx.drawImage(im, x - 128 * s, y - 230 * s, 256 * s, 256 * s); const g = 0.5 + 0.5 * Math.sin(G.t * 0.08); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18 * g; const R = 90 * s, gr = ctx.createRadialGradient(x, y - 90 * s, 0, x, y - 90 * s, R); gr.addColorStop(0, 'rgba(255,220,140,1)'); gr.addColorStop(1, 'rgba(255,220,140,0)'); ctx.fillStyle = gr; ctx.fillRect(x - R, y - 90 * s - R, R * 2, R * 2); ctx.restore(); } } }); }
      if (SC.id === 'hub_mountain' && f.ts_end) { const im = img('a/ts/' + (dusk() ? 'monu_dusk' : 'monu_day') + '.webp') || img('a/ts/monu_day.webp'); if (im) { const [x, y] = MON;
        Ls.push({ y, oc: { fn: () => { const s = HH() * SC.depth(y) * 1.1 / 458; ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, y - 2, 150 * s, 34 * s, 0, 0, 6.283); ctx.fill(); ctx.restore(); ctx.drawImage(im, x - 256 * s, y - 488 * s, 512 * s, 512 * s); } } }); } } }; })();
  /* 拿到零件：畫面中間跳圖示 */
  let pop = null; const seen = {};
  setInterval(() => { try { const f = F(); for (const [k, fl, , , nm] of PT) { if (seen[fl] === undefined) { seen[fl] = !!f[fl]; continue; } if (f[fl] && !seen[fl]) { seen[fl] = true; pop = { k, nm, t0: G.t }; img('a/ts/part_' + k + '_icon.webp'); } } } catch (x) {} }, 200);
  const ud0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ud0(); if (!pop) return; const t = G.t - pop.t0; if (t > 170) { pop = null; return; } const im = img('a/ts/part_' + pop.k + '_icon.webp'); if (!im) return;
    const a = Math.min(1, t / 12, (170 - t) / 20), sz = Math.min(120, G.LH * 0.2) * (t < 12 ? 0.8 + 0.2 * t / 12 : 1), cx = G.LW / 2, cy = G.LH * 0.42;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(14,10,12,.72)'; ctx.beginPath(); ctx.arc(cx, cy, sz * 0.62, 0, 6.283); ctx.fill(); ctx.strokeStyle = 'rgba(243,217,138,.8)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.drawImage(im, cx - sz / 2, cy - sz / 2, sz, sz); G.txt('取得　' + pop.nm, cx, cy + sz * 0.62 + 16, 14, '#f3e8d2', 'center', G.FONT_S, 900); ctx.restore(); };
  for (const n of ['chariot_idle', 'chariot_glow']) img('a/ts/' + n + '.webp');
  G.GDART = { RL, PT, MON };
})();
