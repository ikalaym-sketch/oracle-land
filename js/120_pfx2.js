/* ==========================================================================
 * 神諭之地 重製版 — 120_pfx2.js
 * Version : r3.601.0  (2026-12-09)　汐音水彈、役小角魂火：投射物與命中特效換新
 * 舊版    : r3.596.0  (2026-12-09)　修正：汐音補血改補血量最低者、拿掉綠線；白丸結界跟著主角；大型怪特效與招式範圍依體型；頭目也送回地圖中間；任務地圖戰鬥中不能返回；跳章誤觸結局旗標（城變重建期）；拿掉頭目硬邊影子；夥伴走跑大小校正；遠處妖怪會察覺並尋路過來；妖怪改以距離選目標
 * 舊版    : r3.578.0  (2026-12-09)　颯（箭維持舊圖，疊推風線／風刃、標記眼光、羽毛爆散、旋風陣、四羽插地）、汐音（光柱＋水泡回復、歌聲波紋、水花命中、凍地冰柱環）改 Gemini 零件
 * 舊版    : r3.577.0  (2026-12-09)　白丸（盾波／地刺／結界／咆哮環／地刺陣）、葛葉（符文＋狐火／回血光／咒陣結界／影縛／六方陣／召喚陣）改 Gemini 零件，身高 ×1.2
 * 舊版    : r3.576.0  (2026-12-09)　茨木童子、役小角特效改 Gemini 零件（拳／爪／踏／火柱／凶氣；杖／魂火／咒陣／旋風／護盾／召喚陣），身高 ×1.2
 * 舊版    : r3.575.0  (2026-12-09)　源賴光、建御雷特效改 Gemini 零件（刀光、落雷三段、雷雲、電地紋、架勢陣），整體放大到身高 ×1.2；中心只混 25% 白
 * 變更    : r3.85.0 新增。第 3 批：一般夥伴 5 位（白丸／颯／葛葉／茨木童子／汐音）特效改用現成素材（照素材總表的夥伴配對）。
 *           ・拿掉：91_pfx 的疊加特效與投射光球、97 出招腳下色環、99 嘲諷／補血圓環、區域橢圓外框（這 5 位）；所有夥伴的 VX.ring 一律不畫。
 *           ・偏白的原素材換掉：白丸肩撞、護擋十字星、震地煙團；颯命中、標記、風徑；汐音回復主光（白色像素 45%～96%）。
 *           ・白丸：命中＝小地裂＋碎石；護衛＝主角腳邊揚塵＋碎石（拿掉白色十字星、白色煙團）；嘲諷＝弁慶立誓；大招＝千引石柱立起＋石屑；石門崩陣＝巨石落下（每塊配小碎石、揚塵）。
 *           ・颯：放箭弦光；回風牽線＝白虎撲擊風＋風刃；大招＝聚風＋風刃齊發（突刺殘影偏白，不用）；箭命中＝青葉碎風（原白色命中、標記拿掉）；四羽封徑＝風刃齊發＋青羽（千本櫻式飄落，碰到敵人切割；朱雀翼弧是火色，不用）。
 *             風刃：細長月牙刃，翻轉、搖擺地往前飛，後面拖長短不一的速度線。
 *           ・葛葉：符咒命中＝晴明符咒命中；淨化＝晴明封印閃光＋形代淨化；印（區域）＝晴明法陣（陣起→脈動→陣散）；大招＝大法陣＋陣內敵人依序符咒命中（九尾狐火偏白，不用）。
 *           ・茨木童子：炎腕＝茨木爪弧；大招＝斷臂爆發＋地裂碎石＋三道火柱（沿攻擊方向）＋鬼王火堆（衝擊波是白色圓環，不用）。
 *           ・汐音：回復＝河童瀑布水柱；冰（潮環凍步）＝冰潮＋凍結（取代霜環）；大招＝綿津見海嘯＋河童水柱；冰潮鳴奏＝冰潮連發。
 * 依賴    : 49_party（PARTY.list／step／dmg／zones）、50_party_kit（G.PEV.run／drawZones、G.PKIT）、91_pfx（G.PFX2 旗標）、111／117（G.KF.clip、KF 元件）。
 * ========================================================================== */
'use strict';
(function () {
  const PY = G.PARTY, PEV = G.PEV, VX = G.VX, H = G.H, SC = G.SC; if (!PY || !PEV || !VX) return;
  const NEW = G.PFX2 = new Set(['shiro', 'hayate', 'kuzuha', 'ibaraki', 'shion']);
  const KF = () => G.KF, HH = () => G.HERO_H, S = y => SC.depth(y), K = y => HH() * S(y), TAU = 6.2832, rnd = (a, b) => a + Math.random() * (b - a), cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const BIG = new Set(['grandCombo', 'A6', 'B6']), alive = e => e && e.st !== 'dead' && e.hp > 0;
  const tgOf = (P, c) => { const e = c && alive(c.tg) ? c.tg : P.tg; return alive(e) ? e : null; };
  const clip = o => G.KF && G.KF.clip ? G.KF.clip(o) : null;
  const PACKS = { shiro: ['b_mb_genbu', 'b_mb_benkei', 'b_chigaeshi', 'b_oni'], hayate: ['b_mb_byakko', 'b_susanoo', 'b_mb_ise'], kuzuha: ['b_seimei', 'b_katashiro'], ibaraki: ['b_ibaraki', 'b_oni', 'b_ezo'], shion: ['b_kappa', 'b_watatsumi'] };
  const preloaded = {}; function preload() { for (const P of PY.list) for (const u of PACKS[P.id] || []) if (!preloaded[u]) { preloaded[u] = 1; try { const q = G.ANIM.load(u); if (q && q.catch) q.catch(() => { preloaded[u] = 0; }); } catch (x) { preloaded[u] = 0; } } }
  const near = (x, y, r, n) => G.E.filter(e => alive(e) && !e.bb && Math.hypot(e.x - x, (e.y - y) * 1.6) < r).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, n || 99);
  const dmg = (P, e, m, big) => { try { PY.dmg(P, e, m, { ch: 'pfx2', big }); } catch (x) {} };
  /* ---------- 拿掉所有夥伴的圓環 ---------- */
  let pctx = 0; const ring0 = VX.ring; VX.ring = function () { return {}; };   // r3.87.0：整圈圓環全遊戲不畫（主角舊秘傳、鈍器命中、名物、世界事件也有）；ring0 保留備查
  const ps0 = PY.step; PY.step = function () { pctx++; try { return ps0.apply(this, arguments); } finally { pctx--; } };
  const pc0 = PY.cast; PY.cast = function () { pctx++; try { return pc0.apply(this, arguments); } finally { pctx--; } };   // 玩家按鈕／自動放招不在 PY.step 內
  const dz0 = PEV.drawZones.bind(PEV); PEV.drawZones = function () { const keep = PY.zones; PY.zones = keep.filter(Z => !(Z.P && NEW.has(Z.P.id))); try { return dz0(); } finally { PY.zones = keep; } };
  /* ---------- 素材換掉：葛葉縛環、汐音霜環 ---------- */
  function remap() { const PK = G.PKIT; if (!PK) return; const walk = (id, f) => { const k = PK[id] || (PK.K && PK.K[id]); if (k) for (const s in k) for (const ev of k[s].ev || []) f(ev); };
    const W0 = { shoulder_contact: '', guard_contact: '', heavy_quake: '', arrow_hit: '', read_mark: '', heavy_arrow: 'light_arrow', heal_main: '', wind_lane: '' };   // 偏白的原素材（白色像素 45%～96%）
    for (const id of NEW) walk(id, ev => { for (const f of ['fx', 'hitFx']) if (ev[f] in W0) ev[f] = W0[ev[f]]; });
    walk('kuzuha', ev => { if (ev.hitFx === 'bind_ring') ev.hitFx = 'seal_hit'; }); walk('shion', ev => { if (ev.fx === 'frost_ring') ev.fx = 'ice_tide'; }); }
  /* ---------- 風刃：細長月牙刃，翻轉、搖擺地往前飛，後拖長短不一的速度線；碰到敵人切割 ---------- */
  function windBlades(P, x0, y0, f, n, dist, spread, m, col, pj) { const B = [], hit = new Set(), C = col || '110,214,192', EL = G.YSK && G.YSK.ELFX;   /* r3.601.0：pj＝改畫 205 投射物（役小角魂火） */
    for (let i = 0; i < n; i++) B.push({ d: rnd(-0.3, 0.2), dy: rnd(-spread, spread), z: rnd(0.35, 0.95), sp: rnd(0.16, 0.22), ph: rnd(0, TAU), s: rnd(0.8, 1.25), t: -i * 3 });
    KF().add(80, 'o', (ctx) => { const k = K(y0); for (const b of B) { if (b.t < 0 || b.dead) continue; const q = cl(b.t * b.sp / dist, 0, 1); if (q >= 1) continue; const x = x0 + f * (b.d + b.t * b.sp) * k, y = y0 + b.dy * k, z = (b.z + Math.sin(b.t * 0.25 + b.ph) * 0.08) * k, a = Math.min(1, b.t / 4, (1 - q) * 3), rot = Math.sin(b.t * 0.3 + b.ph) * 0.35, L = 0.62 * k * b.s;
        if (pj && EL && EL.on && EL.prjAt && EL.prjAt(pj, b, x, y - z, y, f * b.sp * k, 0, b.t, b.t + Math.max(4, Math.round((1 - q) * dist / b.sp)), null)) continue;
        ctx.save(); ctx.translate(x, y - z); ctx.scale(f, 1);
        for (const [dy, l, w] of [[-0.07, 1.8, 0.9], [0.0, 1.2, 0.75], [0.06, 2.4, 0.5], [0.12, 0.8, 0.6]]) { const g = ctx.createLinearGradient(-L * (0.3 + l), 0, -L * 0.25, 0); g.addColorStop(0, 'rgba(' + C + ',0)'); g.addColorStop(1, 'rgba(' + C + ',' + (0.55 * a * w).toFixed(3) + ')'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-L * (0.3 + l), dy * k); ctx.lineTo(-L * 0.25, dy * k - 1.2); ctx.lineTo(-L * 0.25, dy * k + 1.2); ctx.closePath(); ctx.fill(); }   // 速度線
        ctx.rotate(rot); ctx.fillStyle = 'rgba(' + C + ',' + (0.95 * a).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(L * 0.5, 0); ctx.quadraticCurveTo(0, -L * 0.34, -L * 0.5, -L * 0.06); ctx.quadraticCurveTo(0, -L * 0.14, L * 0.5, 0); ctx.closePath(); ctx.fill();   // 月牙刃
        ctx.fillStyle = 'rgba(40,130,120,' + (0.7 * a).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(L * 0.5, 0); ctx.quadraticCurveTo(0, -L * 0.14, -L * 0.5, -L * 0.06); ctx.quadraticCurveTo(0, -L * 0.04, L * 0.5, 0); ctx.closePath(); ctx.fill(); ctx.restore(); } },
      (o) => { const k = K(y0); for (const b of B) { b.t++; if (b.t < 0 || b.dead) continue; const x = x0 + f * (b.d + b.t * b.sp) * k, y = y0 + b.dy * k;
          for (const e of G.E) { if (!alive(e) || hit.has(e)) continue; if (Math.abs(e.x - x) < 0.3 * k * (e.ratio || 1) && Math.abs(e.y - y) < 0.35 * k) { hit.add(e); dmg(P, e, m, 0); KF().use('gale', () => KF().leaves(e.x, e.y, (e.ratio || 1) * 0.5, 2, { sp: 0.8, life: 26 })); } } } }); }
  /* ---------- 羽毛：千本櫻式（翻轉、搖擺、飄落），碰到敵人切割 ---------- */
  function featherFall(P, px, py, R, frames, m, col) { const F = [], C = col || '235,215,200';
    KF().add(frames + 140, 'o', (ctx) => { for (const p of F) { if (p.dead) continue; const k = K(p.y), sw = Math.sin(p.t * 0.08 + p.ph), fl = Math.cos(p.t * 0.2 + p.ph), L = p.L * k, x = p.x + sw * 0.3 * k, y = p.y - p.z * k;
        ctx.save(); ctx.translate(x, y); ctx.rotate(0.5 + sw * 0.6 + p.rot); ctx.scale(1, 0.35 + 0.65 * Math.abs(fl)); ctx.globalAlpha = p.a;
        ctx.fillStyle = 'rgba(' + C + ',.95)'; ctx.beginPath(); ctx.moveTo(-L * 0.5, 0); ctx.quadraticCurveTo(-L * 0.1, -L * 0.22, L * 0.5, -L * 0.02); ctx.quadraticCurveTo(-L * 0.1, L * 0.18, -L * 0.5, 0); ctx.fill();
        ctx.fillStyle = 'rgba(160,60,40,.75)'; ctx.fillRect(-L * 0.55, -0.6, L * 1.0, 1.2); ctx.restore(); } },
      (o, tt) => { if (tt < frames && tt % 3 === 0) for (let i = 0; i < 2; i++) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * R; F.push({ x: px + Math.cos(a) * r * HH(), y: py + Math.sin(a) * r * 0.4 * HH(), z: rnd(1.6, 2.6), sp: rnd(0.016, 0.026), ph: rnd(0, TAU), t: 0, L: rnd(0.26, 0.38), rot: rnd(-0.3, 0.3), a: 0 }); }
        for (const p of F) { if (p.dead) continue; p.t++; p.z -= p.sp; p.a = Math.min(1, p.t / 8); const k = K(p.y), sx = p.x + Math.sin(p.t * 0.08 + p.ph) * 0.3 * k; if (p.z <= 0) { p.dead = 1; continue; }
          for (const e of G.E) { if (!alive(e) || e.bb) continue; const ek = K(e.y), r = e.ratio || 1; if (Math.abs(e.x - sx) < 0.3 * ek * r && Math.abs(e.y - p.y) < 0.3 * ek && p.z * k < ek * r * 1.05) { p.dead = 1; if (!(G.t - (e.__fh || -99) < 14)) { e.__fh = G.t; dmg(P, e, m, 0); } KF().use('gale', () => KF().qi({ x: sx, y: e.y, z: p.z * k / ek, ang: rnd(-1, 1), len: 0.6, w: 0.05, dur: 2, life: 8, motes: 1 })); break; } } } }); }
  /* ---------- 落石：巨石從天落下，落地地裂＋小碎石＋揚塵 ---------- */
  function boulders(P, x0, y0, n, R, m) {
    for (let i = 0; i < n; i++) { const x = x0 + rnd(-R, R) * HH(), y = y0 + rnd(-R, R) * 0.35 * HH(), d = i * 6 + (i ? Math.floor(rnd(0, 4)) : 0), T = 14, s = rnd(0.8, 1.1), rot = rnd(-0.4, 0.4);
      VX.custom(() => {}, d + T + 1, 'o', { step: (q, tt) => { if (tt === d) { let t = 0; at('b_oni', 'oniking_falling_boulder', 0, 0, { fx: () => [x, y - (1 - Math.pow(Math.min(1, t / T), 2)) * 3.2 * K(y)], w: s, rot, life: T + 12, step: () => { t++; } }); }
        if (tt !== d + T) return; VX.s2('fx_crack_m', { x, y, k: 0.9, sy: 0.55, l: 'g', life: 50 }); VX.s2('fx_debris', { x, y, k: 0.8, life: 30 }); VX.s2('fx_smoke', { x, y, z: 0.1 * K(y), k: 0.6, life: 36, a: 0.45 });
          KF().use('ember', () => KF().rocks(x, y, 6, 1.3)); SC.shake = Math.max(SC.shake || 0, 5); for (const e of near(x, y, 0.9 * HH())) dmg(P, e, m, 1); } }); } }
  /* ---------- r3.576.0：茨木童子新版（Gemini 零件；120 後半段的 G.PFXN）：拳＝下砸＋火星、爪＝三爪痕留火、踏＝震地三段、凶氣、大掃 ---------- */
  function ibaHit(P, ev, sid, e, f) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('IM1')) return false; const PP = N.pal(N.PY.ibaraki), t = N.T(), y0 = P.y;
    if (ev.fx === 'stomp_dust') { ['IM2', 'IM3', 'IM4'].forEach((n, i) => t.later(i * 4, () => N.st(n, P.x, P.y, 2.6, f, PP, { g: 1, lift: 0, sy: 0.6, life: 320 }))); t.pt('fire_ember', P.x, P.y, N.KP(y0), 8, { sp: 6, rx: 1.2 }); return true; }
    if (ev.fx === 'physical_sweep') { const x = P.x + f * 0.9 * N.KP(y0); N.st(sid === 'B6' ? 'CN8' : 'SL2', x, P.y - 0.5 * N.KP(y0), sid === 'B6' ? 3.2 : 2.4, f, PP, { life: 320 }); t.pt('wind_dust', x, P.y, N.KP(y0), 6, { sp: 5, rx: 1.4 }); if (sid === 'B6') N.st('IM5', x + f * 0.5 * N.KP(y0), P.y, 3, f, N.CRK, { g: 1, life: 900 }); return true; }
    if (!e) return false; const ey = e.y - 0.5 * N.KP(e.y) * (e.ratio || 1);
    if (ev.fx === 'flame_rise') { N.st('FI4', e.x, e.y, 1.6, f, PP, { g: 1, lift: 0.45, life: 420 }); N.fireField(e.x, e.y, 0.6, 70); return true; }
    if (ev.fx === 'flame_drop') { N.st('EX8', e.x, e.y, 2.0, f, PP, { g: 1, lift: 0.4, life: 420 }); N.fireField(e.x, e.y, 0.8, 90); t.pt('fire_ember', e.x, e.y, N.KP(e.y), 10, { sp: 8 }); return true; }
    if (ev.fx === 'flame_contact') { N.st('CL1', e.x, ey, 1.7, f, PP, { life: 280 }); N.fireField(e.x, e.y, 0.45, 60); return true; }
    if (sid === 'A3') { ['EX2', 'EX3', 'EX4'].forEach((n, i) => t.later(i * 5, () => N.st(n, e.x, ey, 2.0, f, PP, { life: 300 }))); t.scorch(e.x, e.y, N.KP(e.y), 1.1, PP, 1400); return true; }
    if (ev.fx === 'heavy_hit' && sid === 'command') { N.st('DV4', e.x, ey, 1.9, f, PP, { life: 300 }); N.st('EX9', e.x, ey, 1.2, f, N.CRK, { life: 360 }); return true; }
    N.st(sid === 'smallCombo' ? 'IM5' : 'IM1', e.x, sid === 'smallCombo' ? e.y : ey + 0.3 * N.KP(e.y), sid === 'smallCombo' ? 2.2 : 1.5, f, sid === 'smallCombo' ? N.CRK : PP, { g: sid === 'smallCombo', life: 300 });
    t.pt('fire_ember', e.x, e.y, N.KP(e.y), 5, { sp: 5 }); return true; }
  /* ---------- r3.577.0：白丸（土黃・盾）／葛葉（狐火藍・符） ---------- */
  const SH = ['#c89a58', '#f2dcb0', '#2e1e0c'], KZ = ['#5aa0ff', '#dcebff', '#0c1a34'];
  function shiroHit(P, ev, sid, e, f) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('TH8')) return false; const PP = N.pal(SH), t = N.T();
    if (ev.fx === 'claw_rift') { const L = (ev.r || 150) / 64; for (let i = 0; i < 4; i++) t.later(i * 3, () => { const x = P.x + P.face * (0.6 + i * L / 4) * HH(); N.st('EA4', x, P.y, 1.1 + i * 0.12, f, PP, { g: 1, lift: 0.4, life: 520 }); t.pt('wind_dust', x, P.y, N.KP(P.y), 3, { sp: 4 }); });
      if (sid === 'B4') N.st('IM5', P.x + f * L * 0.5 * HH(), P.y, L * 1.1, f, N.CRK, { g: 1, life: 900 }); return true; }
    if (ev.fx === 'heavy_quake') return false;   /* 大招另由 finale 畫 */
    if (!e) return false; N.st('TH8', e.x - f * 0.2 * N.KP(e.y), e.y - 0.5 * N.KP(e.y), 0.5, f, PP, { life: 260 });   /* 盾波圖是直的：寬 0.5 ≈ 高 1.2 身高 */ KF().use('ember', () => KF().rocks(e.x, e.y, 3, 1)); return true; }
  function shiroGuard(P, proj) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('MA1')) return false; const PP = N.pal(SH);
    if (G.KF && G.KF.add && !shiroGuard.on) { shiroGuard.on = 1; const L = 900;   /* r3.596.0：結界每格畫在主角腳下（跟著走），護衛結束就收 */
      G.KF.add(L + 20, 'o', (ctx, u) => { const g = PY.hg, end = !g || g.n <= 0; if (end && !shiroGuard.endT) shiroGuard.endT = u; const fo = shiroGuard.endT ? Math.max(0, 1 - (u - shiroGuard.endT) / 14) : 1, fi = Math.min(1, u / 8), a = fo * fi;
        if (a <= 0) { shiroGuard.on = 0; shiroGuard.endT = 0; return; } const k = N.KP(H.y), cx = H.x, cy = H.y - 0.55 * k, rx = 0.72 * k, ry = 0.95 * k, br = 1 + 0.03 * Math.sin(G.t * 0.15);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(cx, cy); ctx.scale(1, ry / rx); const gr = ctx.createRadialGradient(0, 0, rx * 0.55, 0, 0, rx * br); gr.addColorStop(0, 'rgba(230,200,130,0)'); gr.addColorStop(0.8, `rgba(230,200,130,${(0.16 * a).toFixed(3)})`); gr.addColorStop(1, `rgba(255,236,180,${(0.42 * a).toFixed(3)})`);
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, rx * br, 0, 6.283); ctx.fill(); ctx.restore();
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,232,170,${(0.5 * a).toFixed(3)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(H.x, H.y, rx * 1.05, rx * 0.36, 0, 0, 6.283); ctx.stroke(); ctx.restore(); }); }
    if (proj) N.st('P4_9', H.x + (P.face || 1) * 0.4 * N.KP(H.y), H.y - 0.6 * N.KP(H.y), 0.8, P.face || 1, PP, { life: 600 }); return true; }
  function shiroTaunt(P, f) { const N = G.PFXN; if (!N || !N.T()) return false; const PP = N.pal(SH); for (let i = 0; i < 2; i++) N.T().ring(P.x, P.y, N.KP(P.y), 1.6 + i * 0.5, PP, 460, -i * 120); return false; }   /* 嘲諷：土黃環兩圈，加在弁慶立誓上（不取代） */
  function shiroBig(P, x, y, f) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('EA4')) return false; const PP = N.pal(SH), t = N.T();
    ['IM2', 'IM3', 'IM4'].forEach((n, i) => t.later(i * 4, () => N.st(n, x, y, 3.2, f, PP, { g: 1, lift: 0, sy: 0.6, life: 360 })));
    for (let i = 0; i < 7; i++) t.later(6 + i * 2, () => { const a = i / 7 * TAU, px = x + Math.cos(a) * 1.3 * HH(), py = y + Math.sin(a) * 0.45 * HH(); N.st('EA4', px, py, 1.3, Math.cos(a) < 0 ? -1 : 1, PP, { g: 1, lift: 0.4, life: 700 }); });
    t.later(10, () => N.st('EA8', x, y, 1.6, f, PP, { g: 1, lift: 0.4, life: 700 })); KF().use('ember', () => KF().rocks(x, y, 10, 1.6)); SC.shake = Math.max(SC.shake || 0, 7); return true; }
  function kuzuHit(P, e, f) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('P2_5') || !e) return false; const PP = N.pal(KZ), ey = e.y - 0.5 * N.KP(e.y) * (e.ratio || 1);
    N.st('P2_5', e.x, ey, 0.7, f, PP, { life: 420 }); N.T().soul(e.x + 0.2 * N.KP(e.y), e.y, N.KP(e.y) * 0.4, PP, 480, 30); return true; }
  function kuzuCleanse() { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('MA2')) return false; const PP = N.pal(KZ), t = N.T(); N.st('MA2', H.x, H.y, 1.1, 1, PP, { g: 1, lift: 0.45, life: 700, a: 0.6 });
    t.pt('wind_leaf', H.x, H.y, N.KP(H.y), 5, { sp: 3 }); return true; }
  /* 葛葉的陣：舊版晴明法陣（紫色五芒星）在淺色地面比較清楚 → 保留，只在陣內加狐火（魂火） */
  function kuzuZone(P, Z, f) { const N = G.PFXN; if (!N || !N.T()) return false; const PP = N.pal(KZ), t = N.T(), L = Math.max(40, Z.life);
    if (/bind/.test(Z.z || '')) for (let i = 0; i < 3; i++) t.later(i * 6, () => N.st('BD8', Z.x + rnd(-0.5, 0.5) * Z.r, Z.y, 0.9, f, PP, { g: 1, lift: 0.4, life: 700 }));
    t.loop(L, 8, 14, () => t.soul(Z.x + rnd(-0.7, 0.7) * Z.r, Z.y + rnd(-0.2, 0.2) * Z.r, N.KP(Z.y) * 0.35, PP, 520, 40)); return false; }
  function kuzuBig(P, x, y, f) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('MA3')) return false; const PP = N.pal(KZ), t = N.T();
    near(x, y, 2.2 * HH(), 6).forEach((q, i) => t.later(26 + i * 5, () => { if (!alive(q)) return; N.st('FI2', q.x, q.y - 0.5 * N.KP(q.y), 1.2, f, PP, { life: 360 }); })); return false; }   /* 大陣照舊（晴明法陣），陣內敵人另冒狐火三連 */
  /* ---------- r3.578.0：颯（青風・弓；箭本體維持舊圖，只疊氣流）／汐音（潮青・水／治療） ---------- */
  const HY = ['#6fdcc0', '#e0fff6', '#0c2a22'], SN = ['#4cc4e0', '#e0faff', '#0a2630'], ICE = ['#5aa8e0', '#cdeeff', '#10283a'];   /* 冰：不用純白，淺色地面上才不會一片白 */
  const HYW = new Set(['smallCombo', 'A3', 'A6', 'grandCombo']);
  function hayaProj(P, sid, f) { const N = G.PFXN; if (!N || !N.T() || !HYW.has(sid) || !N.T().ep('WI9')) return; const PP = N.pal(HY), k = N.KP(P.y), y = P.y - 0.55 * k;   /* 氣流感：箭出手時前方推風線＋風刃 */
    N.st('WI9', P.x + f * 1.4 * k, y, sid === 'A6' ? 3.0 : 2.2, f, PP, { life: 320, a: 0.8 }); N.st('WI1', P.x + f * 2.2 * k, y, sid === 'A6' ? 1.6 : 1.1, f, PP, { life: 300, a: 0.85 }); }
  function hayaMark(P, e) { const N = G.PFXN; if (!N || !N.T() || !e || !N.T().ep('P2_9')) return false; N.st('P2_9', e.x, e.y - 1.25 * N.KP(e.y) * (e.ratio || 1), 0.6, 1, N.pal(HY), { life: 900, a: 0.9 }); return true; }
  function hayaHitFx(P, e, ch) { const N = G.PFXN; if (!N || !N.T() || ch === 'ordinary' || !N.T().ep('WI3')) return; N.st('WI3', e.x, e.y - 0.5 * N.KP(e.y) * (e.ratio || 1), 0.9, 1, N.pal(HY), { life: 320, a: 0.8 }); }
  function hayaZone(P, Z, f) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('WI2')) return; const PP = N.pal(HY), t = N.T(), L = Math.max(40, Z.life);
    N.st('WI2', Z.x, Z.y, Math.max(1.2, Z.r * 1.6 / N.KP(Z.y)), f, PP, { g: 1, lift: 0.45, life: Math.min(1600, L * 16.7), a: 0.7 });
    if ((Z.r || 0) >= 110) for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.6, px = Z.x + Math.cos(a) * Z.r * 0.8, py = Z.y + Math.sin(a) * Z.r * 0.32; N.st('P4_2', px, py, 0.5, f, PP, { g: 1, lift: 0.4, rot: 0.5, life: Math.min(2000, L * 16.7), a: 0.9 }); }   /* 四羽插地 */
    t.loop(L, 9, 14, () => t.pt('wind_leaf', Z.x + rnd(-1, 1) * Z.r, Z.y, N.KP(Z.y), 2, { sp: 3 })); }
  function hayaBig(P, x, y, f) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('WI6')) return; const PP = N.pal(HY), t = N.T(); t.later(12, () => { N.st('WI6', P.x + f * 2.4 * N.KP(P.y), P.y - 0.6 * N.KP(P.y), 4.0, f, PP, { life: 420, a: 0.8 }); N.st('WI3', x, y - 0.6 * N.KP(y), 2.0, f, PP, { life: 420 }); }); }
  function shionHitFx(P, e, B2) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep(B2 ? 'IC8' : 'P3_4')) return; N.st(B2 ? 'IC8' : 'P3_4', e.x, B2 ? e.y - 0.5 * N.KP(e.y) : e.y, B2 ? 1.0 : 1.1, 1, N.pal(B2 ? ICE : SN), { g: !B2, lift: 0.35, life: 320 }); }
  function shionHeal(P, sid) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('P4_7')) return false; const PP = N.pal(SN), t = N.T();
    const HT0 = PY.healTarget ? PY.healTarget() : H; for (const Q of [H].concat(PY.list)) { if (!Q || (Q !== H && Q.hp <= 0)) continue; if (Q !== HT0 && sid !== 'grandCombo' && sid !== 'A6') continue;   /* r3.596.0：特效畫在被補的人身上 */
      N.st('P4_7', Q.x, Q.y - 1.1 * N.KP(Q.y), 0.8, 1, PP, { sy: 1.5, life: 900, a: 0.6 }); for (let i = 0; i < 5; i++) t.later(i * 5, () => t.part(i % 2 ? 'P3_1' : 'P4_8', Q.x + rnd(-0.4, 0.4) * N.KP(Q.y), Q.y - rnd(0.1, 0.6) * N.KP(Q.y), N.KP(Q.y) * rnd(0.12, 0.22), { life: 700, col: PP[1], mode: 'lighter', a: 0.9, rise: 60, fi: 0.2 })); }
    if (/A2|A3/.test(sid)) for (const d of [-1, 1]) N.st('IL3', P.x + d * 0.5 * N.KP(P.y), P.y - 0.7 * N.KP(P.y), 1.1, d, PP, { life: 600, a: 0.8 });   /* 小曲／清歌：歌聲波紋 */
    return true; }
  function shionIce(P, x, y, R, f, big) { const N = G.PFXN; if (!N || !N.T() || !N.T().ep('IC7')) return false; const PP = N.pal(ICE), t = N.T(), r = R / N.KP(y) * 2.2;
    N.st('IC7', x, y, r, f, PP, { g: 1, lift: 0, sy: 0.55, life: 1400, a: 0.85 }); t.later(3, () => N.st('IC2', x, y, r * 0.85, f, PP, { g: 1, lift: 0.3, life: 500, a: 0.7 })); t.later(9, () => N.st('IC3', x, y, r * 0.9, f, PP, { g: 1, lift: 0.3, life: 900, a: 0.7 }));
    if (big) t.later(14, () => N.st('IC9', x, y, r * 1.1, f, PP, { g: 1, lift: 0.2, life: 1200, a: 0.6 })); t.pt('ice_snow', x, y, N.KP(y), 8, { sp: 4, rx: R / N.KP(y) }); return true; }
  function ibaSelf(P, f) { const N = G.PFXN; if (!N || !N.T()) return false; return N.st('CN9', P.x, P.y, 1.6, f, N.pal(N.PY.ibaraki), { g: 1, lift: 0.4, life: 700, a: 0.75 }); }   /* 鬼腕截陣／羅門護撤的架勢：凶氣 */
  /* ---------- 各夥伴：事件 ---------- */
  const at = (u, n, x, y, o) => clip(Object.assign({ u, n, x, y }, o || {}));
  function onEv(P, ev, c) { const id = P.id, sid = (c && c.sid) || '', e = tgOf(P, c), big = BIG.has(sid), f = P.face || 1, k = K(P.y);
    if (ev.k === 'hit') {
      if (id === 'shiro' && shiroHit(P, ev, sid, e, f)) {}
      else if (id === 'shiro' && e) { VX.s2('fx_crack_s', { x: e.x, y: e.y, k: 0.7, sy: 0.55, l: 'g', life: 40 }); KF().use('ember', () => KF().rocks(e.x, e.y, 3, 1)); }
      if (id === 'ibaraki' && ibaHit(P, ev, sid, e, f)) {}   /* r3.575.1：新版零件 */
      else if (id === 'ibaraki' && e && /A2|A3|A4|B3|smallCombo/.test(sid)) at('b_ibaraki', 'ibaraki_claw_arc', e.x, e.y, { z: (e.ratio || 1) * 0.5, w: 1.5, flip: f < 0 });
      if (id === 'kuzuha' && kuzuHit(P, e, f)) {}
      else if (id === 'kuzuha' && e) at('b_seimei', 'fx_talisman_hit', e.x, e.y, { z: (e.ratio || 1) * 0.5, w: 0.9 }); }
    else if (ev.k === 'self' && id === 'ibaraki') ibaSelf(P, f);
    else if (ev.k === 'guard' && id === 'shiro' && shiroGuard(P, ev.proj)) {}
    else if (ev.k === 'guard' && id === 'shiro') { VX.s2('fx_smoke', { x: H.x, y: H.y, z: 0.05 * K(H.y), k: 0.5, life: 30, a: 0.55 }); KF().use('ember', () => KF().rocks(H.x, H.y, 4, 0.8)); }
    else if (ev.k === 'taunt' && id === 'shiro' && shiroTaunt(P, f)) {}
    else if (ev.k === 'taunt' && id === 'shiro') at('b_mb_benkei', 'benkei_vow_front', P.x, P.y, { z: 0.55, w: 1.6, flip: f < 0, life: 26 });
    else if (ev.k === 'heal' && id === 'shion' && shionHeal(P, sid)) {}
    else if (ev.k === 'heal' && id === 'shion') { const T0 = PY.healTarget ? PY.healTarget() : H; at('b_kappa', 'kappataisho_falls_column', T0.x, T0.y, { z: 1.0, w: 0.8, life: 30, a: 0.9 }); }
    else if (ev.k === 'cleanse' && id === 'kuzuha' && kuzuCleanse()) {}
    else if (ev.k === 'cleanse' && id === 'kuzuha') { at('b_seimei', 'fx_seal_flash', H.x, H.y, { z: 0.5, w: 1.4, life: 24 }); at('b_katashiro', 'katashiro_purify_calm', H.x, H.y, { z: 0.6, w: 1.1, life: 30 }); }
    else if (ev.k === 'mark' && id === 'hayate') hayaMark(P, e);
    else if (ev.k === 'proj' && id === 'hayate' && (hayaProj(P, sid, f), 0)) {}
    else if (ev.k === 'proj' && id === 'hayate') at('b_mb_ise', 'ise_yoshimori_string_glint', P.x + f * 0.4 * k, P.y, { z: 0.6, w: 0.9, flip: f < 0, life: 12 });
    else if (ev.k === 'zone') { const Z = PY.zones[PY.zones.length - 1]; if (!Z || Z.P !== P) return; const w = Z.r * 2.3 / K(Z.y), life = Z.life;
      if (id === 'kuzuha' && kuzuZone(P, Z, f)) {}
      else if (id === 'kuzuha') { at('b_seimei', 'fx_array_birth', Z.x, Z.y, { w, l: 'g', life: 20 }); VX.custom(() => {}, 20, 'g', { step: (q, tt) => { if (tt === 18) at('b_seimei', 'fx_array_pulse', Z.x, Z.y, { w, l: 'g', loop: 1, life: Math.max(20, life - 40) }); } }); VX.custom(() => {}, life, 'g', { step: (q, tt) => { if (tt === Math.max(30, life - 22)) at('b_seimei', 'fx_array_end', Z.x, Z.y, { w, l: 'g', life: 22 }); } }); }
      else if (id === 'hayate') { hayaZone(P, Z, f); at('b_mb_byakko', 'byakko_pounce_wind', Z.x, Z.y, { z: 0.4, w: Math.max(1.6, w * 0.8), flip: f < 0, life: 26 }); windBlades(P, Z.x - f * w * 0.4 * K(Z.y), Z.y, f, 5, w * 0.9, 0.3, 0.25); }
      else if (id === 'shion' && shionIce(P, Z.x, Z.y, Z.r, f, (Z.r || 0) >= 110)) {}
      else if (id === 'shion') { at('p_shion_fx', 'ice_tide', Z.x, Z.y, { z: 0.2, w: Math.max(1.4, w * 0.7), life: 30 }); at('p_shion_fx', 'freeze_snap', Z.x, Z.y, { z: 0.4, w: 1.1, life: 24 }); } }
    if (big && c && !c.__pf2) { c.__pf2 = 1; finale(P, c, e, sid); } }
  function finale(P, c, e, sid) { const id = P.id, f = P.face || 1, x = e ? e.x : P.x + f * HH() * 1.6, y = e ? e.y : P.y; VX.dimA = 0.3; VX.dimT = 22;
    if (id === 'shiro') { if (sid === 'B6') boulders(P, x, y, 5, 1.2, 0.8); else if (shiroBig(P, x, y, f)) {} else { at('b_mb_benkei', 'benkei_vow_front', P.x, P.y, { z: 0.55, w: 1.8, flip: f < 0, life: 26 }); at('b_chigaeshi', 'chigaeshi_pillar_cracked', x, y, { w: 1.2, life: 60, hold: 0 }); VX.s2('fx_crack_m', { x, y, k: 1.1, sy: 0.55, l: 'g', life: 50 }); KF().use('ember', () => KF().rocks(x, y, 8, 1.5)); VX.s2('fx_smoke', { x, y, z: 0.1 * K(y), k: 1, life: 44, a: 0.6 }); } }
    else if (id === 'hayate') { if (sid !== 'B6') hayaBig(P, x, y, f); if (sid === 'B6') { windBlades(P, P.x, P.y, f, 7, 5, 0.6, 0.3); featherFall(P, x, y, 2.0, 90, 0.3, '150,212,188'); }
      else { at('b_susanoo', 'fx_wind_gather', P.x + f * 0.5 * K(P.y), P.y, { z: 0.6, w: 1.2, life: 18 }); VX.custom(() => {}, 20, 'o', { step: (q, tt) => { if (tt === 14) windBlades(P, P.x, P.y, f, 9, 6, 0.5, 0.35); } }); } }
    if (id === 'kuzuha' && sid !== 'B6') kuzuBig(P, x, y, f);
    if (id === 'kuzuha') { at('b_seimei', 'fx_array_birth', x, y, { w: 4.2, l: 'g', life: 24 }); VX.custom(() => {}, 24, 'g', { step: (q, tt) => { if (tt === 22) at('b_seimei', 'fx_array_pulse', x, y, { w: 4.2, l: 'g', loop: 1, life: 70 }); } });
      near(x, y, 2.2 * HH(), 6).forEach((q, i) => VX.custom(() => {}, 30 + i * 5, 'o', { step: (o, tt) => { if (tt === 24 + i * 5 && alive(q)) at('b_seimei', 'fx_talisman_hit', q.x, q.y, { z: (q.ratio || 1) * 0.5, w: 1.1 }); } })); }
    else if (id === 'ibaraki') { at('b_ibaraki', 'ibaraki_arm_burst', x, y, { z: 0.6, w: 2.6, life: 30 }); VX.s2('fx_crack_l', { x, y, k: 1.2, sy: 0.55, l: 'g', life: 60 }); KF().use('ember', () => { KF().rocks(x, y, 8, 1.4); KF().embers(x, y, 0.4, 14); });
      const N = G.PFXN, nw = N && N.T() && N.T().ep('FI4');   /* r3.576.0：火柱＝Gemini 火柱＋野太刀火焰地帶；沒載到用舊素材 */
      for (let i = 0; i < 3; i++) { const px = x + f * (i - 1) * 1.1 * HH(), py = y + (i - 1) * 0.12 * HH(); VX.custom(() => {}, i * 5 + 1, 'o', { step: (q, tt) => { if (tt === i * 5) { if (nw) { N.st('FI4', px, py, 1.9, f, N.pal(N.PY.ibaraki), { g: 1, lift: 0.45, life: 520 }); N.fireField(px, py, 0.7, 110); } else at('b_ezo', 'fx_fire_pillar', px, py, { w: 1.3, life: 40 }); for (const q2 of near(px, py, 0.8 * HH())) dmg(P, q2, 0.5, 1); } } }); }
      if (!nw) for (let i = 0; i < 4; i++) at('b_oni', 'oniking_fire', x + rnd(-1.2, 1.2) * HH(), y + rnd(-0.4, 0.4) * HH(), { w: rnd(0.45, 0.65), loop: 1, life: 90 }); SC.shake = Math.max(SC.shake || 0, 7); }
    else if (id === 'shion') { if (sid === 'B6' && shionIce(P, x, y, 1.6 * HH(), f, 1)) {} else if (sid === 'B6') { for (let i = 0; i < 3; i++) VX.custom(() => {}, i * 8 + 1, 'o', { step: (q, tt) => { if (tt === i * 8) at('p_shion_fx', 'ice_tide', x + f * (i - 1) * 1.1 * HH(), y, { z: 0.2, w: 2.0, flip: f < 0, life: 30 }); } }); }
      else { at('b_watatsumi', 'watatsumi_tsunami', x - f * 0.6 * HH(), y, { w: 3.6, flip: f < 0, life: 40 }); at('b_kappa', 'kappataisho_water_jet', P.x + f * 1.4 * K(P.y), P.y, { z: 0.5, w: 2.6, flip: f < 0, life: 26 }); } } }
  /* 颯的箭命中：原本白色命中特效拿掉，改成青葉碎風 */
  const dm0 = PY.dmg; PY.dmg = function (P, e, m, o) { const r = dm0.apply(this, arguments); try { if (P && P.id === 'hayate' && e && !(o && o.ch === 'pfx2') && KF()) { KF().use('gale', () => KF().leaves(e.x, e.y, (e.ratio || 1) * 0.55, 3, { sp: 0.9, life: 26 })); hayaHitFx(P, e, o && o.ch); }
    if (P && P.id === 'shion' && e && !(o && o.ch === 'pfx2') && !(e.__shT > G.t)) { e.__shT = G.t + 10; shionHitFx(P, e, P.cur && P.cur.sid === 'B2'); } } catch (x) {} return r; };   /* r3.578.0：颯非普攻命中加羽毛爆散；汐音命中加水花（霜音＝冰晶） */
  /* ---------- 掛上 ---------- */
  const run0 = PEV.run.bind(PEV); PEV.run = function (P, ev, c) { pctx++; let r; try { r = run0(P, ev, c); } finally { pctx--; } try { if (P && NEW.has(P.id)) onEv(P, ev, c); } catch (x) { console.warn('pfx2', x); } return r; };
  let rm = 0; const st0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { st0.apply(this, arguments); if (!rm && G.PKIT) { rm = 1; try { remap(); } catch (x) {} } if (G.t % 120 === 0) preload(); };
  G.PFX2F = { windBlades, featherFall, boulders };
})();

/* ===== r3.556 合併：原 121_pfx3.js 全文（隱藏夥伴 3 位特效；逐字搬入，兩檔本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const PY = G.PARTY, PEV = G.PEV, VX = G.VX, H = G.H, SC = G.SC; if (!PY || !PEV || !VX || !G.PFX2) return;
  const IDS = ['enno', 'takemikazuchi', 'yorimitsu']; IDS.forEach(id => G.PFX2.add(id));
  const KF = () => G.KF, F2 = () => G.PFX2F || {}, HH = () => G.HERO_H, S = y => SC.depth(y), K = y => HH() * S(y), TK = 1000 / 60;
  const rnd = (a, b) => a + Math.random() * (b - a), alive = e => e && e.st !== 'dead' && e.hp > 0;
  const clip = o => G.KF && G.KF.clip ? G.KF.clip(o) : null, at = (u, n, x, y, o) => clip(Object.assign({ u, n, x, y }, o || {}));
  const later = (d, fn) => { if (d <= 0) return fn(); VX.custom(() => {}, d + 1, 'o', { step: (q, tt) => { if (tt === d) { try { fn(); } catch (x) { console.warn('pfx3', x); } } } }); };
  const dmg = (P, e, m, big) => { try { PY.dmg(P, e, m, { ch: 'pfx2', big }); } catch (x) {} };
  const near = (x, y, r, n) => G.E.filter(e => alive(e) && !e.bb && Math.hypot(e.x - x, (e.y - y) * 1.6) < r).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, n || 99);
  const inLane = (x0, y0, f, len, w) => G.E.filter(e => alive(e) && !e.bb && (e.x - x0) * f > -0.2 * HH() && (e.x - x0) * f < len && Math.abs(e.y - y0) < w);
  const tgOf = (P, c) => { const e = c && alive(c.tg) ? c.tg : P.tg; return alive(e) ? e : null; };
  const durF = (u, n) => { const U = G.ANIM.get(u), r = U && ((U.act && U.act[n]) || (U.fx && U.fx[n])); return r ? Math.round(G.ANIM.dur(r) / TK) : 30; };
  const PACKS = { enno: ['b_ezo', 'b_ibaraki', 'b_mb_zenki', 'b_mb_goki', 'b_susanoo'], takemikazuchi: ['b_raiju', 'b_susanoo'], yorimitsu: ['b_yoshitsune', 'b_susanoo'] };
  const asked = {}; function preload() { for (const P of PY.list) for (const u of PACKS[P.id] || []) if (!asked[u] && !G.ANIM.get(u)) { asked[u] = 1; try { const q = G.ANIM.load(u); if (q && q.catch) q.catch(() => { asked[u] = 0; }); } catch (x) { asked[u] = 0; } } }
  const BIG = new Set(['grandCombo', 'A6', 'B6']);

  /* ======================= 役小角 ======================= */
  function fireBomb(P, e, m) { const x0 = P.x, y0 = P.y, z0 = 0.9, T = 12; let t = 0, ex = e.x, ey = e.y;
    at('b_ezo', 'fx_firebolt', 0, 0, { fx: () => { if (alive(e)) { ex = e.x; ey = e.y; } const u = Math.min(1, t / T); return [x0 + (ex - x0) * u, y0 + (ey - y0) * u - Math.sin(u * Math.PI) * 0.9 * K(y0)]; }, z: z0 * 0.6, w: 0.7, flip: ex < x0, life: T, step: () => { t++; } });
    later(T, () => { at('b_ezo', 'fx_firebolt_hit', ex, ey, { z: 0.45, w: 1.1 }); at('b_ezo', 'fx_ember_burst', ex, ey, { z: 0.35, w: 1.3 }); KF().use('ember', () => KF().embers(ex, ey, 0.4, 10));
      for (const q of near(ex, ey, 0.9 * HH())) if (q !== e) dmg(P, q, m, 0); }); }
  /* r3.601.0：役小角的「火彈」改魂火（綠；朱行逐影＝赤），傷害照舊 */
  const AKA = ['#e05a3a', '#ffd8c0', '#2a0a04'];
  function ennoHitFx(e, sid) { const t = T(); if (!t || !e) return false; const G1 = pal(sid === 'A2' ? AKA : PY_.enno), V = pal(PY_.ennoS), k = KP(e.y);
    t.soul(e.x, e.y, k * 0.6, G1, 480, 30); t.part('P2_4', e.x, e.y, k * 1.1, { sy: 0.42, life: 520, col: V[0], mode: 'lighter', a: 0.6, spin: 0.004, fi: 0.1 }); return true; }
  function soulBomb(P, e, m, sid) { const EL = G.YSK && G.YSK.ELFX; if (!EL || !EL.on || !EL.prjAt || !T()) return fireBomb(P, e, m);
    const x0 = P.x, y0 = P.y, Tn = 12, h = {}; let t = 0, ex = e.x, ey = e.y;
    VX.custom((o, ctx) => { const u = Math.min(1, t / Tn), x = x0 + (ex - x0) * u, gy = y0 + (ey - y0) * u, y = gy - 0.6 * K(gy) - Math.sin(u * Math.PI) * 0.7 * K(y0);
      EL.prjAt(sid === 'A2' ? 'p_enno_aka' : 'p_enno', h, x, y, gy, (ex - x0) / Tn, 0, t, Tn + 6, null); }, Tn + 1, 'o', { step: () => { t++; if (alive(e)) { ex = e.x; ey = e.y; } } });
    later(Tn, () => { ennoHitFx({ x: ex, y: ey }, sid); for (const q of near(ex, ey, 0.9 * HH())) if (q !== e) dmg(P, q, m, 0); }); }
  /* r3.601.0：汐音／役小角飛行中的投射物改 205 零件（水彈／魂火），命中特效在實際命中時播 */
  PY.projDraw = p => { const EL = G.YSK && G.YSK.ELFX, id = p.P && p.P.id; if (!EL || !EL.on || !EL.prjAt || (id !== 'shion' && id !== 'enno')) return false;
    const n = id === 'shion' ? 'p_shion' : p.sid === 'A2' ? 'p_enno_aka' : 'p_enno'; p._dt = (p._dt || 0) + 1; return EL.prjAt(n, p, p.x, p.y, p.gy, p.vx, 0, p._dt, p._dt + Math.max(0, p.life), null); };
  PY.onProjHit = (p, e) => { const id = p.P && p.P.id; if (!T()) return false; if (id === 'shion') return true; if (id === 'enno') return ennoHitFx(e, p.sid); return false; };   /* 汐音的水花由 dmg 掛鉤（shionHitFx）放 */
  function zenki(P, f, big) { const k = K(P.y), x = P.x + f * 0.9 * k, y = P.y, T = durF('b_mb_zenki', 'zenki_cleave_right3q'), hitT = Math.round(T * 0.55), L = (big ? 5 : 4) * HH();
    at('b_mb_zenki', 'zenki_vow_sigil', x, y, { w: 2.2, l: 'g', life: T + 10, a: 0.85 });
    at('b_mb_zenki', 'zenki_cleave_right3q', x, y, { w: big ? 2.6 : 2.2, flip: f < 0, life: T + 6 });
    later(hitT, () => { const cx = x + f * L * 0.45; at('b_ibaraki', 'ibaraki_claw_arc', cx, y, { z: 0.5, w: L / HH() * 0.75, flip: f < 0, life: 22 });   // 前鬼劈斬原圖偏白（39%），改用赤色爪弧
      for (let i = 1; i <= 4; i++) { const px = x + f * L * i / 4.4; later(i * 2, () => { VX.s2('fx_crack_m', { x: px, y, k: 1.0, sy: 0.55, l: 'g', life: 60 }); KF().use('ember', () => KF().rocks(px, y, 5, 1.3)); }); }
      at('b_mb_zenki', 'zenki_rush_dust', x + f * L * 0.3, y, { w: 2.4, flip: f < 0, life: 26, a: 0.8 }); SC.shake = Math.max(SC.shake || 0, 9);
      for (const e of inLane(x, y, f, L, 0.9 * k)) dmg(P, e, big ? 1.6 : 1.2, 1); }); return T; }
  function goki(P, f, d) { later(d, () => { const k = K(P.y), x = P.x - f * 0.2 * k, y = P.y + 0.15 * k, T = durF('b_mb_goki', 'goki_pour_right3q'), L = 7 * HH(), hit = new Set();
    at('b_mb_goki', 'goki_pour_right3q', x, y, { w: 2.2, flip: f < 0, life: T + 6 }); at('b_mb_goki', 'goki_vessel_cue', x + f * 0.5 * k, y, { z: 1.0, w: 1.0, life: 20 });
    later(Math.round(T * 0.45), () => { at('b_mb_goki', 'goki_pour_arc', x + f * 1.0 * k, y, { z: 0.6, w: 2.2, flip: f < 0, life: 24 });
      for (let i = 0; i < 6; i++) later(i * 4, () => { const px = x + f * (1.4 + i * 1.05) * HH(); at('b_mb_goki', 'goki_water_line', px, y, { w: 1.7, flip: f < 0, life: 30, l: 'g' });
        for (const e of G.E) if (alive(e) && !e.bb && !hit.has(e) && Math.abs(e.x - px) < 0.7 * HH() && Math.abs(e.y - y) < 0.9 * k) { hit.add(e); dmg(P, e, 1.2, 1); } }); }); }); }
  /* r3.576.0：役小角新版（綠＝行法、紫＝役靈）：杖擊＝綠色下砸＋光點；投射＝紫魂火起手；指令＝目標咒陣；退步＝小旋風；護甲＝符文護盾；回風路＝落葉旋渦 */
  function ennoNew(P, ev, c, e, sid, f) { const t = T(); if (!t || !t.ep('IM1')) return false; const G1 = pal(PY_.enno), V = pal(PY_.ennoS);
    if (ev.k === 'self') { st('WI2', P.x, P.y, 1.3, f, G1, { g: 1, lift: 0.45, life: 420 }); t.pt('wind_leaf', P.x, P.y, KP(P.y), 6, { sp: 4 }); return true; }
    if (ev.k === 'armor') { st('MA4', P.x, P.y - 0.6 * KP(P.y), sid === 'B6' ? 2.0 : 1.5, f, G1, { life: 900, a: 0.8 }); if (sid === 'B6') st('MA1', P.x, P.y - 0.5 * KP(P.y), 3.0, f, G1, { life: 1400, a: 0.5 }); return true; }
    if (ev.k === 'zone') { const Z = PY.zones[PY.zones.length - 1]; if (!Z || Z.P !== P) return true; st('WI8', Z.x, Z.y, Z.r * 2.2 / KP(Z.y), f, G1, { g: 1, lift: 0.3, life: Math.min(Z.life, 120) * TK, a: 0.7 });
      t.loop(Math.min(Z.life, 180), 8, 12, () => t.pt('wind_leaf', Z.x + rnd(-1, 1) * Z.r, Z.y, KP(Z.y), 2, { sp: 3 })); return true; }
    if (ev.k === 'proj') { t.soul(P.x + f * 0.4 * KP(P.y), P.y - 0.3 * KP(P.y), KP(P.y) * 0.6, V, 420, 30); return false; }   /* r3.601.0：命中特效改在實際命中時（PY.onProjHit） */   /* 風刃（帶傷害）照舊 */
    if (ev.k !== 'hit' || BIG.has(sid)) return false;
    if (sid === 'command' && e) { t.part('P2_4', e.x, e.y, KP(e.y) * 2.0, { sy: 0.42, life: 900, col: V[0], mode: 'lighter', a: 0.9, spin: 0.003, fi: 0.1 }); for (let i = 0; i < 4; i++) t.later(i * 4, () => t.soul(e.x + rnd(-0.5, 0.5) * KP(e.y), e.y, KP(e.y) * 0.45, V, 520, 40)); return false; }
    if (!e) return false; st('IM1', e.x, e.y - 0.2 * KP(e.y), 1.4, f, G1, { life: 280 }); for (let i = 0; i < 3; i++) t.part('P4_8', e.x + rnd(-0.3, 0.3) * KP(e.y), e.y - rnd(0.2, 0.8) * KP(e.y), KP(e.y) * 0.22, { life: 500, col: G1[1], mode: 'lighter', a: 0.9, rise: 40, fi: 0.2 });
    if (ev.stun) t.pt('wind_leaf', e.x, e.y, KP(e.y), 4, { sp: 4 }); return false; }   /* 打擊後照舊放火彈（帶濺射傷害） */
  function enno(P, ev, c, e, sid, f) { if (ennoNew(P, ev, c, e, sid, f)) return;
    if (ev.k === 'proj') { const pw = F2().windBlades; if (pw) pw(P, P.x, P.y, f, 4, 6, 0.4, 0.25, undefined, 'p_enno_s'); return; }
    if (ev.k === 'hit' && e && !BIG.has(sid) && (ev.fx || sid !== 'ordinary')) soulBomb(P, e, 0.35, sid);
    if (ev.k === 'zone') { const Z = PY.zones[PY.zones.length - 1]; if (Z && Z.P === P) at('b_susanoo', 'fx_wind_path', Z.x, Z.y, { w: Z.r * 2.4 / K(Z.y), l: 'g', life: Math.min(Z.life, 90), a: 0.85 }); } }
  function ennoBig(P, c, sid, f) { if (T()) { st('MA3', P.x, P.y, 3.0, f, pal(PY_.ennoS), { g: 1, lift: 0, sy: 0.6, life: 1400, a: 0.9 }); if (sid === 'A6') later(10, () => st('P4_7', P.x + f * 2 * HH(), P.y - 1.2 * KP(P.y), 1.6, f, pal(PY_.enno), { sy: 1.6, life: 900, a: 0.7 })); }   /* 起手召喚陣（紫）；兩界渡加光柱 */
    if (sid === 'B6') { zenki(P, f, 0); return; } const T = zenki(P, f, sid === 'grandCombo'); goki(P, f, Math.round(T * 0.5)); }

  /* ======================= r3.575.0：Gemini 零件（205 ELFX.T）共用 ======================= */
  const T = () => G.YSK && G.YSK.ELFX && G.YSK.ELFX.on && G.YSK.ELFX.T;
  const PY_ = { yorimitsu: ['#7fa6e0', '#e6f0ff', '#121a2a'], takemikazuchi: ['#ffc23a', '#fff3c8', '#3a2806'], bolt: ['#ffd24a', '#fffbe8', '#2a2010'] };
  const KP = y => HH() * S(y) * 1.2;   /* 夥伴特效基準：身高 ×1.2（原本素材多半只有 0.8～1.1 倍，太小） */
  /* 單格圖（三層：墨底／主色／淡核心）；n＝零件名，w＝身高倍，o.rot／o.g（貼地，往上抬半張） */
  function st(n, x, y, w, f, P, o) { const t = T(); if (!t || !t.ep(n)) return false; o = o || {}; const k = KP(y), W = w * k, yy = o.g ? y - t.hOf(n, W) * (o.lift === undefined ? 0.35 : o.lift) : y - (o.z || 0) * k;
    t.inked(n, x, yy, W, { f, rot: o.rot || 0, life: o.life || 300, mode: 'lighter', fi: 0.05, fp: 2, sy: o.sy || 1 }, P, o.a || 0.85); return true; }
  const P_ = (P) => { const t = T(), c = PY_[P.id]; return c && t ? [c[0], t.mix(c[0], '#ffffff', 0.25), c[2]] : c; };   /* 中心只混 25% 白：淺色地面上不會一片白 */
  const CRK = ['#6a5038', '#a88a66', '#1a120a'];   /* 地裂用土色（白色地裂看起來像閃電） */
  PY_.ibaraki = ['#e2452a', '#ffd0a0', '#2a0a04']; PY_.enno = ['#7fd860', '#e4ffd2', '#12260a']; PY_.ennoS = ['#b07cff', '#efe2ff', '#1e1030'];
  const pal = c => { const t = T(); return t ? [c[0], t.mix(c[0], '#ffffff', 0.25), c[2]] : c; };
  /* 燃燒地帶（野太刀火焰零件）：R＝身高倍半徑，life＝格 */
  const fireField = (x, y, R, life) => { const EL = G.YSK && G.YSK.ELFX; if (EL && EL.KIND && T()) EL.KIND.field(null, {}, EL.PAL.fire, x, y, KP(y), life, y, R); };
  G.PFXN = { st, KP, T, pal, PY: PY_, CRK, fireField };   /* 前半段（白丸／茨木／…）共用 */

  /* ======================= 建御雷 ======================= */
  /* 錨點在上緣的素材（落雷）：往上抬一整個圖高，讓雷尖落在目標腳下 */
  const hz = (u, n, w) => { const U = G.ANIM.get(u), r = U && ((U.act && U.act[n]) || (U.fx && U.fx[n])); if (!r) return 0; return w * Math.max(...r.f.map(f => f[3])) / Math.max(...r.f.map(f => f[2])); };
  /* 落雷：新版＝雷電零件三段（主幹→細枝→落地電爆＋電地紋），金色；零件沒載到退回舊素材 */
  const bolt = (x, y, w) => { w = w || 1.0; const EL = G.YSK && G.YSK.ELFX, t = T();
    if (t && EL.KIND && EL.KIND.strike && t.ep('P1_1')) { const c = PY_.bolt, P = [c[0], t.mix(c[0], '#ffffff', 0.5), c[2]]; if (EL.KIND.strike(null, {}, P, x, y, KP(y) * w, 0, y, 0.7 * w) !== false) return; }
    at('b_raiju', 'raijuo_bolt', x, y, { z: hz('b_raiju', 'raijuo_bolt', w) * 0.97, w, life: 18 }); at('b_susanoo', 'fx_lightning_hit', x, y, { z: 0.3, w: 0.8, life: 14 }); };
  function boltRain(P, x, y, R, n, gap, m) { for (let i = 0; i < n; i++) later(i * gap, () => { const q = near(x, y, R * HH()), t = q.length && Math.random() < 0.7 ? q[Math.floor(Math.random() * q.length)] : null;
      const bx = t ? t.x : x + rnd(-R, R) * HH(), by = t ? t.y : y + rnd(-R, R) * 0.35 * HH(); bolt(bx, by, 1.0); for (const e of near(bx, by, 0.7 * HH())) dmg(P, e, m, 1); SC.shake = Math.max(SC.shake || 0, 4); }); }
  function boltLine(P, f, n, gap, step, m) { const x0 = P.x, y0 = P.y, hit = new Set(), PP = P_(P);
    for (let i = 0; i < n; i++) later(i * gap, () => { const x = x0 + f * (0.8 + i * step) * HH(); bolt(x, y0, 0.95); if (!st('P1_4', x - f * 0.45 * step * HH(), y0 - 0.15 * KP(y0), step * 1.1, f, PP, { life: 220 })) at('b_raiju', 'raijuo_ground_impact', x, y0, { w: 1.3, l: 'g', life: 24 });
      for (const e of G.E) if (alive(e) && !e.bb && !hit.has(e) && Math.abs(e.x - x) < step * 0.6 * HH() && Math.abs(e.y - y0) < 0.9 * K(y0)) { hit.add(e); dmg(P, e, m, 1); } SC.shake = Math.max(SC.shake || 0, 5); }); }
  /* 近身刀光（金）：三連依序劈／掃／交叉；命中加電火花 */
  const SLN = ['SL1', 'SL2', 'SL3'];
  function tSlash(P, e, f, i, w) { const PP = P_(P), x = e.x - f * 0.1 * KP(e.y), y = e.y - 0.5 * KP(e.y) * (e.ratio || 1); st(SLN[i % 3], x, y, w || 1.5, f, PP, { life: 240 }); const t = T(); if (t) { t.part('P1_5', e.x, y, KP(e.y) * 0.7, { life: 200, col: PP[1], mode: 'lighter', a: 1, fi: 0.05 }); t.pt('thunder_spark', e.x, e.y, KP(e.y), 5, { sp: 6 }); } }
  function take(P, ev, c, e, sid, f) { if (ev.k !== 'hit') return; const PP = P_(P);
    if (sid === 'command') { boltLine(P, f, 5, 3, 0.9, 0.3); return; }
    if (sid === 'B3') { const t = T(); if (t && t.ep('P1_8')) t.part('P1_8', P.x, P.y - 1.6 * KP(P.y), KP(P.y) * 1.0, { life: 420, col: PP[0], mode: 'lighter', a: 0.9, grow: 0.2, fi: 0.1 });   /* 雷鼓：頭上聚電球，每拍一道小雷 */
      for (const q of near(e ? e.x : P.x, e ? e.y : P.y, 1.6 * HH(), 4)) bolt(q.x, q.y, 0.7); return; }
    if (sid === 'B6') { const x = e ? e.x : P.x + f * 2 * HH(), y = e ? e.y : P.y; for (const q of near(x, y, 3 * HH(), 8)) later(rnd(0, 8) | 0, () => alive(q) && bolt(q.x, q.y, 0.9)); SC.shake = Math.max(SC.shake || 0, 5); return; }
    if (sid === 'B2' || sid === 'B4') { const t = T(); if (t && t.ep('P1_9')) { const R = (ev.r || 110) / 64; t.part('P1_9', P.x, P.y, KP(P.y) * R * 1.6, { sy: 0.55, life: 600, col: PP[0], mode: 'lighter', a: 0.9, grow: 0.25, fi: 0.05, fp: 2 }); t.part('P1_3', P.x, P.y - 0.1 * KP(P.y), KP(P.y) * R * 1.2, { sy: 0.7, life: 320, col: PP[1], mode: 'lighter', a: 1, grow: 0.3, fi: 0.04 }); } return; }
    if (BIG.has(sid) || !e) return;
    if (ev.dash) { st('TD5', P.x - f * 0.6 * KP(P.y), P.y - 0.5 * KP(P.y), 2.2, f, PP, { life: 260 }); tSlash(P, e, f, 2, 1.6); return; }   /* 雷步／霹靂追刃：雷光突進殘影 */
    if (ev.ranged) { bolt(e.x, e.y, 1.0); return; }
    tSlash(P, e, f, Math.round((ev.t || 0) / 260), ev.charge ? 1.8 : 1.4); }
  function takeBig(P, c, sid, f, e) { const x = e ? e.x : P.x + f * 2 * HH(), y = e ? e.y : P.y, PP = P_(P), t = T();
    if (sid === 'grandCombo') { if (!(t && t.ep('P1_6') && (t.part('P1_6', x, y - 2.8 * KP(y), KP(y) * 5, { life: 2200, col: '#b8a060', mode: 'lighter', a: 0.75, grow: 0.12, fi: 0.12 }), 1))) at('b_raiju', 'raijuo_storm_cloud', x, y, { z: 2.3, w: 5.5, loop: 1, life: 130, a: 0.9 });
      boltRain(P, x, y, 4, 8, 11, 0.6); later(90, () => { if (!(t && t.part('P1_9', x, y, KP(y) * 6, { sy: 0.5, life: 900, col: PP[0], mode: 'lighter', a: 0.9, grow: 0.2, fi: 0.04 }))) at('b_raiju', 'raijuo_ground_impact', x, y, { w: 2.6, l: 'g', life: 30 }); }); }
    else if (sid === 'A6') { st('SL1', x, y - 1.2 * KP(y), 3.6, f, PP, { rot: -1.2 * f, life: 340 }); later(6, () => { bolt(x, y, 1.3); st('IM5', x, y, 3.2, f, CRK, { g: 1, life: 900 }); }); boltLine(P, f, 8, 2, 0.9, 0.9); } }

  /* ======================= 源賴光 ======================= */
  let flipT = 0;
  /* 居合一閃：新版＝刀氣飛斬（SL8）＋交叉命中星；w＝身高倍 */
  function iai(P, x, y, f, w) { const PP = P_(P); if (st('SL8', x, y - 0.5 * KP(y), w * 0.9, f, PP, { life: 300 })) { st('SL9', x, y - 0.5 * KP(y), w * 0.45, f, PP, { life: 220 }); return; } at('b_yoshitsune', 'fx_yoshitsune_iai_slash', x, y, { z: 0.5, w, flip: f < 0, life: 18 }); }
  function streak(P, x, y, f, w, i, rot) { const PP = P_(P); if (st(SLN[i % 3], x, y - 0.5 * KP(y), w * 1.25, f, PP, { rot: rot || 0, life: 240 })) return; at('b_yoshitsune', 'fx_yoshitsune_combo_streaks', x, y, { z: 0.5, w, flip: f < 0, rot: rot || 0, life: 14 }); }
  function yori(P, ev, c, e, sid, f) { const PP = P_(P);
    if (ev.k === 'self') { const t = T(); if (t && t.ep('MA1')) t.part('MA1', P.x, P.y - 0.55 * KP(P.y), KP(P.y) * 1.5, { life: 700, col: PP[0], mode: 'lighter', a: 0.55, sx0: 0.8, sx1: 1, fi: 0.1 }); return; }   /* 架勢：身上結界 */
    if (ev.k !== 'hit') return;
    if (sid === 'B6') { if (ev.t >= 1500) { at('b_susanoo', 'fx_parry_spark', P.x + f * 0.4 * K(P.y), P.y, { z: 0.6, w: 1.1, life: 16 }); const L = 3 * HH();
        later(4, () => { iai(P, P.x + f * L * 0.5, P.y, f, 3.4); st('SL4', P.x + f * L * 0.5, P.y - 0.5 * KP(P.y), 2.6, f, PP, { life: 320 }); for (const q of inLane(P.x, P.y, f, L, 0.9 * K(P.y))) dmg(P, q, 1.0, 1); SC.shake = Math.max(SC.shake || 0, 6); }); }
      else if (e) { iai(P, e.x, e.y, f, 2.2); const t = T(); if (t && t.ep('P2_4')) t.part('P2_4', P.x, P.y, KP(P.y) * 2.4, { sy: 0.42, life: 1400, col: PP[0], mode: 'lighter', a: 0.8, spin: 0.002, fi: 0.1 }); } return; }   /* 鎮惡門：先斬＋腳下架勢陣 */
    if (BIG.has(sid) || !e) return;
    if (sid === 'B2') { st('IM1', e.x, e.y, 1.5, f, ['#c49a5a', '#f0d9ad', '#2e2010'], { g: 1, life: 260 }); const t = T(); if (t) t.pt('wind_dust', e.x, e.y, KP(e.y), 4, { sp: 4 }); return; }   /* 鞘打＝鈍擊 */
    if (ev.dash) { st('TH3', P.x - f * 0.5 * KP(P.y), P.y, 2.0, f, PP, { g: 1, life: 260 }); }   /* 追隙／影步：踏步殘影 */
    if (ev.big || ev.useMikiri) { iai(P, e.x, e.y, f, 2.6); return; }
    if (sid === 'A4' && ev.t >= 800) { st('SL3', e.x, e.y - 0.5 * KP(e.y), 2.2, f, PP, { life: 280 }); return; }
    if (sid === 'smallCombo' || sid === 'B4') { st('SL2', e.x, e.y - 0.5 * KP(e.y), 2.3, f, PP, { life: 280 }); if (sid === 'B4') { const t = T(); if (t) t.pt('wind_dust', P.x, P.y, KP(P.y), 4, { sp: 4 }); } return; }
    if (ev.fx || sid === 'ordinary') streak(P, e.x, e.y, (flipT++ % 2) ? -f : f, 1.3, Math.round((ev.t || 0) / 260), rnd(-0.25, 0.25)); }
  function yoriBig(P, c, sid, f) { if (sid === 'B6') return; const PP = P_(P); at('b_yoshitsune', 'fx_yoshitsune_sword_aura', 0, 0, { fx: () => [P.x, P.y], z: 0.5, w: 1.6, life: 30, a: 0.9 });
    st('SL4', P.x, P.y - 0.5 * KP(P.y), 3.0, f, PP, { life: 360 });   /* 起手：迴旋斬環 */
    const L = near(P.x + f * 2 * HH(), P.y, 4 * HH(), 6); L.forEach((q, i) => later(14 + i * 5, () => { if (!alive(q)) return; const ff = Math.sign(q.x - P.x) || f;
      iai(P, q.x, q.y, ff, 2.8); streak(P, q.x, q.y, ff, 2.0, i, rnd(-0.4, 0.4)); dmg(P, q, sid === 'grandCombo' ? 1.0 : 0.8, 1); SC.shake = Math.max(SC.shake || 0, 4); }));
    later(14 + L.length * 5 + 6, () => { st('IM5', P.x + f * 1.5 * HH(), P.y, 3.0, f, CRK, { g: 1, life: 900 }); }); }   /* 收尾：地裂 */

  /* ======================= 掛上 ======================= */
  const run0 = PEV.run.bind(PEV); PEV.run = function (P, ev, c) { const r = run0(P, ev, c);
    try { if (P && IDS.includes(P.id)) { const sid = (c && c.sid) || '', e = tgOf(P, c), f = P.face || 1;
        if (P.id === 'enno') enno(P, ev, c, e, sid, f); else if (P.id === 'takemikazuchi') take(P, ev, c, e, sid, f); else yori(P, ev, c, e, sid, f);
        if (BIG.has(sid) && c && !c.__pf3) { c.__pf3 = 1; VX.dimA = 0.32; VX.dimT = 26; if (P.id === 'enno') ennoBig(P, c, sid, f); else if (P.id === 'takemikazuchi') takeBig(P, c, sid, f, e); else yoriBig(P, c, sid, f); } } }
    catch (x) { console.warn('pfx3', x); } return r; };
  const st0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { st0.apply(this, arguments); if (G.t % 120 === 7) preload(); };
})();
} catch (e) { console.error('120_pfx2 原121段', e); }
