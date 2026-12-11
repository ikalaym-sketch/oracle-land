/* ==========================================================================
 * 檔案    : js/230_gd_norns.js
 * 版本    : r3.664.0  (2026-12-11)　北歐第四批：洛基飛刀命中炸火＋擊退、毒滴落地毒池擴散＋震飛；三女神疾風龍捲加大＋風葉、梭子貫穿光＋擊退；加姆咬擊加大＋火星；蘇爾特熔岩踩地地裂＋擊退震飛、插劍巨大地裂＋暗場、炎劍橫掃大火弧＋地裂＋擊退、世界之火橘色閃光＋震飛；閃白變暗在非頭目戰演出也能用
 * 舊版    : r3.663.0  (2026-12-11)　北歐頭目魄力：芬里爾咬／爪／裂地／斷繩（地裂、爆散、咆哮）、赫爾最後審判與冥界之門（漩渦、暗場、地裂）、鐮刀回斬、洛基分身綠焰、耶夢加得環世之勒圈線地裂、三女神羽刃冰爆／回溯漩渦／預言俯衝大地裂；各招補擊退＋震飛；閃白變暗改成全域自動（G.OLB.GX）
 * 舊版    : r3.617  (2026-12-10)　頭目特效第三批：德古拉、洛基、命運三女神、素戔嗚、道摩補上每招特效
 * 舊版    : r3.589.0  (2026-12-09)　北歐外傳頭目：普攻／近身／爆發；命運三女神借北歐招（過往之風、晶絲羽、命運毒滴、命運裂地）；修正頭目爆發計時
 * 舊版    : r3.379.0  (2026-12-01)　外傳後：奧丁試煉、英靈之證、芙蕾雅商店（北歐神話名物 12 件，隨等級＋巔峰成長）、諾倫之線助戰、港口／花原後續；三神器頻率改 30／60 秒並提高倍率
 * 舊版    : r3.377.0  (2026-12-04)　新增：外傳頭目 B8「命運三女神」（G11 奧丁大廳，三人各自血量）
 * 說明    : 兀兒德（過去）：金線鞭擊、往昔之影（在你 3 秒前的位置出現你的殘影砍一刀）、回溯（第一位姊妹倒下 15 秒後，兀兒德還在＝倒下的姊妹回復 50% 血，一場一次）。
 *           薇兒丹蒂（現在）：梭子投擲、此刻之網（踩到移動減半）、牽絲（金線連住還活著的姊妹，受傷 ×0.6；打斷任一條線＝整組失效 6 秒）。
 *           詩蔻蒂（未來）：雙段連刺、預言（標記你的位置，2 秒後從天俯衝砸在標記點——移開就躲得掉）。
 *           任一人倒下，其餘兩人出招加快（×1.3）。三人全倒才算通關。測試：測試選單「外傳頭目：命運三女神」。
 *           奧丁對話開戰、試煉代幣、芙蕾雅商店等外傳收尾劇情時接。
 * 素材    : a/p/b_gd_norns_*.webp（bosses.json：urd_／ver_／sku_＝三女神、nr_fx_＝特效、nr_prop_＝G11 王座／渡鴉／商店、nr_crystal_＝G10 水晶）
 * 依賴    : 26_boss（G.BOSS.reg／api、preDamage）、222_gd_hraes（G.GDB）、226_gd_fenrir（D.props 排序掛勾）、221_warnfx
 * ========================================================================== */
'use strict';
(function () {
  const B = G.BOSS; if (!B || !B.api) return;
  const GX = () => G.OLB && G.OLB.GX, T5x = () => B.T5 && B.T5(), blow = (x, y, kb, up, dir) => { const g = GX(); if (g) g.blow(x, y, kb, up, dir); };   /* r3.663.0：神級特效／擊退震飛（251） */
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, inCircle, hit, S, sgn, begin, TK, HH } = B.api, rndA = B.api.rnd;
  const UK = 'b_gd_norns', U = () => A.get(UK);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const CL = n => { const u = U(); return u && u.act[n]; };
  const msT = (n, fi) => { const c = CL(n); if (!c) return 30; let ms = 0; for (let i = 0; i < fi && i < c.f.length; i++) ms += c.f[i][6]; return Math.max(1, Math.round(ms / TK)); };
  const durT = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; };
  const evT = (n, j) => { const c = CL(n); return c ? msT(n, (c.evs || [c.ef])[j || 0]) : 30; };
  const fiOf = (c, ms, loop) => { if (!c) return 0; const n = c.f.length, tot = A.dur(c); let t = loop ? ms % tot : Math.min(ms, tot - 1); for (let i = 0; i < n; i++) { t -= c.f[i][6]; if (t < 0) return i; } return n - 1; };
  const fS = (n, w) => { const c = CL(n); return c ? w / c.k : 1; };
  const NM = { urd: '兀兒德', ver: '薇兒丹蒂', sku: '詩蔻蒂' }, FEET = { urd: [588, 599], ver: [1080, 605], sku: [823, 780] };
  const PROPS = [['odin_throne', 1470, 468], ['raven_perch', 1247, 486], ['freya_shop', 415, 478]];
  const say = (who, t) => G.DLG.start([{ who, text: t }]);
  const live = enc => enc.units.filter(u => u.st !== 'dead');
  const by = (enc, id) => enc.units.find(u => u.actor === id);
  /* 腕點（世界座標；面向左時鏡射） */
  const wrist = (e, key) => { const c = CL(e.actor + '_' + e.an) || CL(e.actor + '_idle'), L = c && (c[key || 'wrist'] || c.wrist), i = fiOf(c, e.at, e.aloop || c.loop), o = L && L[Math.min(i, L.length - 1)], s = sc(e);
    return o ? [e.x + o[0] * s * e.face, e.y + o[1] * s] : [e.x + e.face * HH() * 0.3, e.y - HH() * 0.6]; };
  const proxies = () => G.E.filter(o => o.lnk && !o.gone);

  const stp = (n, x, y, w, P, o) => B.stp && B.stp(n, x, y, w, P, o), T5 = () => G.YSK && G.YSK.ELFX && G.YSK.ELFX.on && G.YSK.ELFX.T;
  const WP = ['#6fdcc0', '#e0fff6', '#0c2a22'], IP = ['#7fd0ff', '#eefaff', '#14303e'], GP = ['#62d23c', '#ecffcc', '#22361a'];
  const MV = {
    /* ---------- r3.589.0：借北歐其他頭目的招（用女神自己的動作＋新版特效） ---------- */
    /* 兀兒德・過往之風（借赫拉斯瓦爾格「強風」）：寬直線預兆 0.8 秒 → 強風把主角往外推 2 身＋小傷 */
    gale: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'lash'); m.a = Math.atan2(H.y - e.y, H.x - e.x); m.L = [e.x, e.y, e.x + Math.cos(m.a) * HH() * 7, e.y + Math.sin(m.a) * HH() * 7 * 0.6]; lane(...m.L, HH() * 1.2, S(0.8), '150,230,210'); },
      step(e, m) { if (m.t === S(0.8)) { for (let i = 1; i <= 5; i++) stp('WI2', m.L[0] + (m.L[2] - m.L[0]) * i / 5.5, m.L[1] + (m.L[3] - m.L[1]) * i / 5.5 - HH() * 0.6, HH() * (1.4 + i * 0.15), WP, { life: 560, t: -i * 40 }); if (B.galeFx) B.galeFx(m.L[0], m.L[1], Math.sign(m.L[2] - m.L[0]) || 1, Math.hypot(m.L[2] - m.L[0], m.L[3] - m.L[1]), WP); { const t = T5x(); if (t) for (let i = 0; i < 6; i++) t.later(i * 3, () => t.pt('wind_leaf', m.L[0] + (m.L[2] - m.L[0]) * Math.random(), m.L[1] + (m.L[3] - m.L[1]) * Math.random(), HH(), 3, { sp: 8 })); }   /* r3.664.0：龍捲加大、風葉 */
          if (inLane(...m.L, HH() * 1.2)) { hit(e, 0.6); blow(e.x, e.y, 3.2, 0.9, [Math.cos(m.a), Math.sin(m.a)]); } }
        return m.t > S(1.3); } },
    /* 薇兒丹蒂・晶絲羽（借希格倫「水晶羽」）：五道扇形細線預兆 0.7 秒 → 冰晶羽刃 */
    feathers: { go(e, m) { const t5 = T5(); if (t5) t5.ep('IC3'); e.face = sgn(H.x - e.x) || e.face; play(e, 'shuttle'); const a0 = Math.atan2(H.y - e.y, H.x - e.x); m.Ls = [-0.5, -0.25, 0, 0.25, 0.5].map(o => [e.x, e.y, e.x + Math.cos(a0 + o) * HH() * 5.5, e.y + Math.sin(a0 + o) * HH() * 5.5 * 0.6]);
        for (const L of m.Ls) lane(...L, HH() * 0.3, S(0.7), '170,220,255'); },
      step(e, m) { if (m.t === S(0.7)) { let h = 0; for (const L of m.Ls) { for (let i = 1; i <= 3; i++) stp('IC3', L[0] + (L[2] - L[0]) * i / 3.3, L[1] + (L[3] - L[1]) * i / 3.3 - HH() * 0.3, HH() * 0.7, IP, { life: 300, t: -i * 30 }); if (inLane(...L, HH() * 0.3)) h = 1; } if (h) { hit(e, 0.9); blow(e.x, e.y, 1.8, 0.5); } for (const L of m.Ls) { const t = T5x(); if (t) t.part('IC3', L[2], L[3] - HH() * 0.3, HH() * 1.4, { life: 360, mode: 'lighter', col: '#cfeaff', a: 0.9, grow: 0.4, rot: Math.atan2(L[3] - L[1], L[2] - L[0]), fi: 0.03 }); } }
        return m.t > S(1.2); } },   /* r3.663.0：羽刃加大、射程端冰晶爆開、擊退 */
    /* 薇兒丹蒂・命運毒滴（借洛基「毒滴」）：主角附近依序 3 個落點 → 新版毒池 */
    venom: { go(e, m) { play(e, 'web'); m.P = []; },
      step(e, m) { for (let i = 0; i < 3; i++) { const t0 = S(0.2 + i * 0.35); if (m.t === t0) { const p = SC.snap(H.x + (i - 1) * HH() * 0.6, H.y + (i % 2 ? 20 : -15), 'walk', 80) || [H.x, H.y]; m.P[i] = p; circle(p[0], p[1], HH() * 0.8, S(0.8), '120,220,90'); }
          if (m.t === t0 + S(0.8)) { const p = m.P[i], EL = G.YSK && G.YSK.ELFX; if (EL && EL.KIND && T5()) EL.KIND.pool(null, { p: 'poison' }, GP, p[0], p[1], HH() * SC.depth(p[1]), S(2), p[1], 0.8); if (inCircle(p[0], p[1], HH() * 0.8)) hit(e, 0.7); } }
        return m.t > S(0.9 + 0.8 + 0.2); } },
    /* 詩蔻蒂・命運裂地（借芬里爾「裂地」）：直線預兆 0.8 秒 → 地裂由近到遠依序裂開 */
    rend: { go(e, m) { const t5 = T5(); if (t5) { t5.ep('IM5'); t5.ep('IM7'); } e.face = sgn(H.x - e.x) || e.face; play(e, 'thrust'); const a = Math.atan2(H.y - e.y, H.x - e.x); m.L = [e.x, e.y, e.x + Math.cos(a) * HH() * 6.5, e.y + Math.sin(a) * HH() * 6.5 * 0.6]; lane(...m.L, HH() * 0.7, S(0.8), '220,180,120'); },
      step(e, m) { for (let i = 0; i < 5; i++) if (m.t === S(0.8) + i * 4) { const q = (i + 0.7) / 5.3; if (B.crack) B.crack(m.L[0] + (m.L[2] - m.L[0]) * q, m.L[1] + (m.L[3] - m.L[1]) * q, 1.2); SC.shake = Math.max(SC.shake || 0, 3); }
        if (m.t === S(0.8) + 8 && inLane(...m.L, HH() * 0.7)) { hit(e, 1.1); blow(H.x, H.y, 1.2, 1.3); } return m.t > S(1.4); } },
    /* ---------- 兀兒德 ---------- */
    lash: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'lash'); m.T = evT('urd_lash'); m.L = durT('urd_lash'); m.ang = Math.atan2((H.y - e.y) * 1.6, H.x - e.x); m.len = HH() * 3.6;
        m.x1 = e.x + Math.cos(m.ang) * m.len; m.y1 = e.y + Math.sin(m.ang) * m.len / 1.6; lane(e.x, e.y, m.x1, m.y1, HH() * 0.4, m.T, '240,200,110'); },
      step(e, m) { if (m.t === m.T) { const w = wrist(e); e.enc.v.threads.push({ x: w[0], y: w[1], ang: Math.atan2(m.y1 - e.y, m.x1 - e.x), len: m.len, t: 0 }); if (B.inkFx) { const a = Math.atan2(m.y1 - w[1] + HH() * 0.5, m.x1 - w[0]); B.inkFx('BD3', (w[0] + m.x1) / 2, (w[1] + m.y1 - HH() * 0.5) / 2, m.len * 1.05, ['#e8b84a', '#fff4d0', '#3a2a0a'], { rot: a, life: 380, sy: 0.5, sx0: 0.2, sx1: 1.05 }); B.impactFx(m.x1, m.y1, 0.8, ['#e8b84a', '#fff4d0', '#3a2a0a']); }   /* r3.617.0：命運金線鞭 */ if (inLane(e.x, e.y, m.x1, m.y1, HH() * 0.4)) { hit(e, 1.0); blow(e.x, e.y, 2.4, 0.4, [Math.cos(m.ang), Math.sin(m.ang)]); } }
        return m.t >= m.L; } },
    echo: { go(e, m) { play(e, 'echo'); m.T = evT('urd_echo'); m.L = durT('urd_echo'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) { const p = v.hist[0]; if (p) { const cx = p.x + p.face * HH() * 0.6; v.echoes.push({ e, x: p.x, y: p.y, face: p.face, cx, cy: p.y, t: 0, T: S(0.6) }); circle(cx, p.y, HH() * 0.95, S(0.6), '240,210,140'); } }
        return m.t >= m.L; } },
    rewind: { go(e, m) { e.inv = 9999; play(e, 'rewind'); m.T = evT('urd_rewind'); m.L = durT('urd_rewind'); G.UI.banner('回溯', '兀兒德要把倒下的姊妹拉回來'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) { { const t = T5x(), g = GX(); if (t) { t.part('DV1', e.x, e.y - HH() * 1.0, HH() * 3.0, { life: 1400, mode: 'lighter', col: '#e8b84a', a: 0.7, spin: -0.02, grow: -0.25, fi: 0.1 }); t.part('DV1', e.x, e.y - HH() * 1.0, HH() * 2.0, { life: 1400, mode: 'lighter', col: '#fff4d0', a: 0.5, spin: 0.03, grow: -0.3, fi: 0.15, fl: 1 }); } if (g) { g.darken(0.25, S(1)); g.flash(0.18, '255,240,200'); } }   /* r3.663.0：回溯一定有時光漩渦（逆轉縮小） */ for (const u of e.enc.units) if (u !== e && u.st === 'dead') { u.st = 'walk'; u.hp = u.hpMax * 0.5; u.t = 0; u.alpha = 1; u.mv = null; play(u, 'idle', true); fx(u, 'nr_fx_rewind', u.x, u.y - HH() * 0.5, { s: fS('nr_fx_rewind', 0.25) }); if (B.inkFx) { B.inkFx('DV1', u.x, u.y - HH() * 0.6, HH() * 1.8, ['#e8b84a', '#fff4d0', '#3a2a0a'], { life: 900, spin: -0.006, grow: -0.3 }); B.streamFx(e.x, e.y - HH() * 0.8, u.x, u.y - HH() * 0.8, ['#e8b84a', '#fff4d0', '#3a2a0a']); } }   /* r3.617.0：時光倒流金漩＋金線拉回 */
          say('兀兒德', '過去還沒有結束。'); }
        if (m.t >= m.L) { e.inv = 0; return true; } return false; } },
    /* ---------- 薇兒丹蒂 ---------- */
    shuttle: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'shuttle'); m.T = evT('ver_shuttle'); m.L = durT('ver_shuttle'); m.ang = Math.atan2((H.y - e.y) * 1.6, H.x - e.x);
        lane(e.x, e.y, e.x + Math.cos(m.ang) * HH() * 6, e.y + Math.sin(m.ang) * HH() * 6 / 1.6, HH() * 0.3, m.T, '200,170,240'); },
      step(e, m) { if (m.t === m.T) { const w = wrist(e); e.enc.v.shots.push({ e, x: e.x, y: e.y, z: e.y - w[1], vx: Math.cos(m.ang) * 6, vy: Math.sin(m.ang) * 6 / 1.6, t: 0, life: 70 }); }
        return m.t >= m.L; } },
    web: { go(e, m) { play(e, 'web'); m.T = evT('ver_web'); m.L = durT('ver_web'); m.x = H.x; m.y = H.y; circle(m.x, m.y, HH() * 1.15, m.T, '190,170,240'); },
      step(e, m) { if (m.t === m.T) e.enc.v.webs.push({ x: m.x, y: m.y, t: 0, life: S(6) }); return m.t >= m.L; } },
    link: { go(e, m) { play(e, 'link', true); m.L = S(1.2); },
      step(e, m) { if (m.t === S(0.6)) { const v = e.enc.v; if (B.streamFx) { const L = e.enc.units.filter(u => u.st !== 'dead'); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) B.streamFx(L[i].x, L[i].y - HH() * 0.8, L[j].x, L[j].y - HH() * 0.8, ['#e8b84a', '#fff4d0', '#3a2a0a']); }   /* r3.617.0：牽絲金光 */ v.link = { off: 0, t: 0 }; G.UI.toast('牽絲——打斷金線才能正常傷到她們'); } return m.t >= m.L; } },
    /* ---------- 詩蔻蒂 ---------- */
    thrust: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'thrust'); m.H = (CL('sku_thrust').evs || [3, 6]).map(i => msT('sku_thrust', i)); m.L = durT('sku_thrust'); m.x0 = e.x; m.y0 = e.y;
        m.tx = H.x - e.face * HH() * 1.1; m.ty = H.y; m.cx = H.x; m.cy = H.y; circle(m.cx, m.cy, HH() * 0.9, m.H[0]); },
      step(e, m) { if (m.t <= m.H[0]) { const q = m.t / m.H[0]; e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; }
        if (m.t < m.H[0] && (m.t & 3) === 0 && B.impactFx) B.impactFx(e.x - e.face * HH() * 0.4, e.y, 0.5, ['#8ab8e8', '#f0f8ff', '#10202e']);
        if (m.H.includes(m.t)) { const p = wrist(e, 'tip'); if (B.thrustFx) B.thrustFx(p[0], p[1], HH() * 1.3, e.face, ['#8ab8e8', '#f0f8ff', '#10202e']);   /* r3.617.0：銀槍刺光＋突進塵 */ if (inCircle((p[0] + m.cx) / 2, m.cy, HH() * 0.9)) { hit(e, 0.8); blow(e.x, e.y, m.t === m.H[m.H.length - 1] ? 2.4 : 0.6, 0, [e.face, 0]); } } return m.t >= m.L; } },
    /* 預言：第 7 格鎖定落點；俯衝第 9 格剛好在 2 秒後打到 */
    prophecy: { go(e, m) { play(e, 'prophecy'); m.T = evT('sku_prophecy'); m.L0 = durT('sku_prophecy'); m.p = 0; },
      step(e, m) { const v = e.enc.v;
        if (m.t === m.T) { m.mx = H.x; m.my = H.y; m.hitAt = m.t + S(2); v.marks.push({ x: m.mx, y: m.my, t: 0, life: S(2.2) }); m.dv = msT('sku_dive', CL('sku_dive').ef); m.go = m.hitAt - m.dv; }
        if (m.mx !== undefined && m.p === 0 && m.t >= Math.max(m.go, m.L0)) { m.p = 1; m.t1 = m.t; m.x0 = e.x; m.y0 = e.y; e.face = sgn(m.mx - e.x) || e.face; play(e, 'dive'); }
        if (m.p === 1) { const q = Math.min(1, (m.t - m.t1) / Math.max(1, m.hitAt - m.t1)); e.x = m.x0 + (m.mx - m.x0) * q; e.y = m.y0 + (m.my - m.y0) * q;
          if (m.t === m.hitAt) { fx(e, 'nr_fx_skuld_dive', m.mx, m.my, { s: fS('nr_fx_skuld_dive', 0.45) }); G.SC.shake = Math.max(G.SC.shake || 0, 14); { const g = GX(); if (g) { g.cracks(m.mx, m.my, 3.4, { P: ['#8ab8e8', '#f0f8ff', '#10202e'] }); g.flash(0.25, '220,235,255'); } } if (inCircle(m.mx, m.my, HH() * 1.2)) { hit(e, 1.6); blow(m.mx, m.my, 2.4, 1.6); } }   /* r3.663.0：預言俯衝＝大地裂＋震飛 */
          if (m.t >= m.t1 + durT('sku_dive')) return true; }
        return false; } }
  };
  const KIT = { urd: ['lash', 'lash', 'echo', 'gale'], ver: ['shuttle', 'web', 'shuttle', 'feathers', 'venom'], sku: ['thrust', 'thrust', 'prophecy', 'rend'] };   /* r3.589.0：加入借來的招 */

  function director(enc) { const v = enc.v; v.t++; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--; if (enc.cd > 0) enc.cd--;
    /* 主角 3 秒軌跡（往昔之影用） */
    v.hist.push({ x: G.H.x, y: G.H.y, face: G.H.face }); if (v.hist.length > S(3)) v.hist.shift();
    /* 此刻之網：網內移動減半 */
    if (v.webs.some(w => Math.hypot(G.H.x - w.x, (G.H.y - w.y) * 1.6) < HH() * 1.15) && v.px !== undefined) { G.H.x = v.px + (G.H.x - v.px) * 0.5; G.H.y = v.py + (G.H.y - v.py) * 0.5; } v.px = G.H.x; v.py = G.H.y;
    fxStep(enc); linkStep(enc);
    const L = live(enc), ur = by(enc, 'urd'), down = enc.units.filter(u => u.st === 'dead');
    if (down.length && !v.rwUsed && ur.st !== 'dead') { if (v.rwT === undefined) { v.rwT = S(15); G.UI.toast('15 秒內打倒兀兒德，不然她會把姊妹拉回來'); } else if (--v.rwT <= 0 && !ur.mv) { v.rwUsed = 1; begin(ur, 'rewind'); return; } }
    const fast = down.length ? 1 / 1.3 : 1;   /* 有人倒下：其餘出招加快 */
    if (down.length && !v.enr) { v.enr = 1; G.UI.toast('剩下的女神加快了'); }
    if (enc.cd > 0) return;
    for (const e of L) { if (e.mv || v.cd[e.actor] > 0) continue; let k = pick(KIT[e.actor]);
      if (e.actor === 'urd' && k === 'echo' && v.hist.length < S(3)) k = 'lash';
      if (e.actor === 'ver' && !v.link && !(v.cd.link > 0) && L.length > 1) { k = 'link'; v.cd.link = S(20); }
      const far = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5) > HH() * 3.2; if (e.actor === 'sku' && far && k === 'thrust') k = 'prophecy';
      begin(e, k); v.cd[e.actor] = Math.round(S(rndA(2.4, 3.6)) * fast); enc.cd = Math.round(S(0.7) * fast); return; } }

  /* 牽絲：還活著的姊妹之間連線；線的中點放可打目標，打到＝整組斷 6 秒 */
  function segs(enc) { const L = live(enc), ver = by(enc, 'ver'); if (ver.st === 'dead' || L.length < 2) return []; return L.length === 3 ? [[L[0], L[1]], [L[1], L[2]], [L[2], L[0]]] : [[L[0], L[1]]]; }
  function linkStep(enc) { const v = enc.v, k = v.link; if (!k) { clearLnk(); return; } k.t++; const sg = segs(enc);
    if (!sg.length) { v.link = null; clearLnk(); return; }
    if (k.off > 0) { clearLnk(); if (--k.off === 0) { k.t = 0; G.UI.toast('金線又連上了'); } return; }
    const P = proxies(); while (P.length < sg.length) P.push(mkLnk(enc)); while (P.length > sg.length) { const o = P.pop(); o.gone = 1; G.E = G.E.filter(x => x !== o); }
    sg.forEach(([a, b], i) => { const p = P[i], wa = wrist(a), wb = wrist(b); p.x = (a.x + b.x) / 2; p.y = (a.y + b.y) / 2; p.wa = wa; p.wb = wb; }); }
  function mkLnk(enc) { const e0 = enc.units[0]; const o = { type: e0.type, bb: 1, enc, D: e0.D, actor: 'ver', name: '金線', unit: UK, size: 0.4, vh: e0.vh, ratio: 0.4, x: e0.x, y: e0.y, lv: e0.lv, atk: 1, def: 1,
      hp: 1e9, hpMax: 1e9, face: 1, st: 'walk', t: 0, at: 0, an: 'idle', aloop: true, delay: 0, flash: 0, kb: 0, alpha: 1, nobar: 1, lnk: 1, idx: 9, ph: 0, brk: 0 }; G.E.push(o); return o; }
  function clearLnk() { if (!proxies().length) return; for (const o of proxies()) o.gone = 1; G.E = G.E.filter(o => !o.lnk); }
  function snap(enc) { const v = enc.v; if (!v.link || v.link.off > 0) return; const sg = segs(enc); v.snaps = sg.map(([a, b]) => ({ a: wrist(a), b: wrist(b), t: 0 })); v.link.off = S(6); clearLnk(); G.UI.toast('金線斷了！6 秒內正常傷害'); }

  function fxStep(enc) { const v = enc.v;
    for (const s of v.shots) { s.t++; if (s.t === 1 && B.T5 && B.T5() && B.T5().ep('SL6')) { const t = B.T5(), at = () => [s.x - s.vx * 3, s.y - s.z]; t.part('SL6', s.x, s.y - s.z, HH() * 1.8, { rot: Math.atan2(s.vy, s.vx), life: s.life * 16.7, mode: 'lighter', col: '#c8a0ff', a: 1, at, sy: 0.6, fi: 0.05, fp: 4 }); }   /* r3.617.0：梭子拖紫光 */ s.x += s.vx; s.y += s.vy; if (Math.abs(H.x - s.x) < HH() * 0.3 && Math.abs(H.y - s.y) < 16) { hit(s.e, 0.8); blow(s.x - s.vx, s.y - s.vy, 2.0, 0.4, [s.vx, s.vy]); if (B.thrustFx) B.thrustFx(H.x, H.y - HH() * 0.5, HH() * 1.4, Math.sign(s.vx) || 1, ['#c8a0ff', '#f4ecff', '#1c1030']); s.t = s.life; } }   /* r3.664.0：梭子貫穿光＋擊退 */ v.shots = v.shots.filter(s => s.t < s.life);
    for (const w of v.webs) w.t++; v.webs = v.webs.filter(w => w.t < w.life);
    for (const m of v.marks) m.t++; v.marks = v.marks.filter(m => m.t < m.life);
    for (const t of v.threads) t.t++; v.threads = v.threads.filter(t => t.t < 32);
    for (const s of v.snaps) s.t++; v.snaps = v.snaps.filter(s => s.t < 20);
    for (const c of v.echoes) { c.t++; if (c.t === c.T && inCircle(c.cx, c.cy, HH() * 0.95)) hit(c.e, 1.0); } v.echoes = v.echoes.filter(c => c.t < c.T + 14); }

  function drawUnder(enc) { const v = enc.v, u = U(); if (!u) return;
    const wc = CL('nr_fx_web'); if (wc) for (const w of v.webs) A.draw(u, wc.f[(w.t >> 3) % 8], w.x, w.y, fS('nr_fx_web', 0.3), false, Math.min(1, w.t / 10, (w.life - w.t) / 20));
    const mc = CL('nr_fx_prophecy_mark'); if (mc) for (const m of v.marks) A.draw(u, mc.f[Math.min(7, Math.floor(m.t / S(2) * 8))], m.x, m.y, fS('nr_fx_prophecy_mark', 0.6), false, 1); }
  function line(u, c, fr, a, b, al) { const im = u.imgs[fr[7]]; if (!im) return; const ep = c.k * 1012, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    ctx.save(); ctx.globalAlpha = al; ctx.translate(a[0], a[1]); ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); ctx.scale(L / ep, 0.6); ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], -fr[4], -fr[5], fr[2], fr[3]); ctx.restore(); }
  function drawOver(enc) { const v = enc.v, u = U(); if (!u) return;
    const lc = CL('nr_fx_link_thread'); if (lc && v.link && !(v.link.off > 0)) for (const p of proxies()) if (p.wa) line(u, lc, lc.f[(v.t >> 3) % 8], p.wa, p.wb, 0.95);
    const sn = CL('nr_fx_link_snap'); if (sn) for (const s of v.snaps) line(u, sn, sn.f[Math.min(3, s.t >> 2)], s.a, s.b, 1 - s.t / 20);
    const gt = CL('nr_fx_gold_thread'); if (gt) for (const t of v.threads) { const fr = gt.f[Math.min(7, t.t >> 2)], im = u.imgs[fr[7]]; if (!im) continue; ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.ang); const k = t.len / (fr[2] - fr[4]); ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], -fr[4] * k, -fr[5] * 0.8, fr[2] * k, fr[3] * 0.8); ctx.restore(); }
    const sp = CL('ver_part_shuttle'); if (sp) for (const s of v.shots) { ctx.save(); ctx.translate(s.x, s.y - s.z); ctx.rotate(Math.atan2(s.vy, s.vx) + s.t * 0.3); A.draw(u, sp.f[0], 0, 0, fS('ver_part_shuttle', 0.12), false, 1); ctx.restore(); }
    const ec = CL('nr_fx_past_echo'); if (ec) for (const c of v.echoes) A.draw(u, ec.f[Math.min(7, Math.floor(c.t / (c.T + 14) * 8))], c.x, c.y, fS('nr_fx_past_echo', 0.27), c.face < 0, 0.9);
    if (v.rwT !== undefined && !v.rwUsed && by(enc, 'urd').st !== 'dead') { const t = Math.ceil(v.rwT / 60), ur = by(enc, 'urd'); G.txt('回溯 ' + t, ur.x, ur.y - HH() * 1.55, 12, t <= 5 ? '#ff8a6a' : '#f0d890', 'center'); } }
  function drawSelf(e) { return !!e.lnk; }
  function props(enc) { const u = U(); if (!u || SC.id !== 'G11') return []; return PROPS.map(([n, x, y]) => { const c = CL('nr_prop_' + n); return c && { y, fn: () => A.draw(u, c.f[0], x, y, 0.471 / c.k, false, 1) }; }).filter(Boolean); }

  B.reg('gd_norns', { kit: { melee: e => ({ urd: { an: 'lash', off: 1.0, r: 1.5, n: 1, part: 'SL2', w: 2.0, P: ['#e8c050', '#fff4c8', '#3a2a08'], m: 0.8 }, ver: { an: 'link', off: 0.9, r: 1.3, n: 1, part: 'TH1', w: 1.6, P: ['#a24bff', '#f3dcff', '#24143a'], m: 0.7, kb: 1.0 }, sku: { an: 'thrust', off: 1.1, r: 1.5, n: 2, part: 'TH1', w: 2.0, P: ['#7fd0ff', '#eefaff', '#14303e'], m: 0.8 } })[e.actor],
      close: e => e.actor === 'sku' ? { an: 'run', at: 0.22, max: 4.0, v: 28 } : null,
      burst: { name: '命運三女神　命運交織！', seq: e => ({ urd: ['lash', 'gale', 'lash'], ver: ['shuttle', 'feathers', 'shuttle'], sku: ['thrust', 'rend', 'thrust'] })[e.actor] } },   /* r3.589.0：普攻／近身／爆發 */
    name: '命運三女神', sub: '兀兒德・薇兒丹蒂・詩蔻蒂', unit: UK, hpK: 6, atkK: 1.8, nat: 1, dir: 'r', gd: 1,
    actors: [{ id: 'urd', name: '兀兒德', size: 1.274, moves: [] }, { id: 'ver', name: '薇兒丹蒂', size: 1.192, moves: [] }, { id: 'sku', name: '詩蔻蒂', size: 1.294, moves: [] }],
    mv: MV, director, drawUnder, drawOver, drawSelf, props, idle: e => !!e.lnk,
    preDamage(e) { if (e.lnk) { snap(e.enc); return true; } return false; },
    onDamage(e, d) { const v = e.enc && e.enc.v; if (v && v.link && !(v.link.off > 0) && d > 0 && e.hp > 0) e.hp = Math.min(e.hpMax, e.hp + d * 0.4); return false; },   /* 牽絲：受傷 ×0.6 */
    init(enc) { for (const e of enc.units) { const p = FEET[e.actor]; e.x = p[0]; e.y = p[1]; e.face = sgn(G.H.x - e.x) || -1; }
      enc.v = { t: 0, cd: { urd: S(1.5), ver: S(2.5), sku: S(3.5), link: S(6) }, hist: [], webs: [], marks: [], shots: [], threads: [], echoes: [], snaps: [], link: null };
      G.STORY.later(30, () => G.DLG.start([{ who: '兀兒德', text: '過去、現在、未來——你想先面對哪一個？' }, { who: '詩蔻蒂', text: '……我已經看見結局了。' }])); },
    finish(enc) { const v = enc.v; clearLnk(); v.link = null; v.webs = []; v.shots = []; v.marks = []; v.echoes = []; } });

  G.NORNS = { MV, fxStep, drawOver, drawUnder, CL, U };   /* 232：諾倫之線的助戰女神共用招式與繪製 */
  if (G.GDB) G.GDB.L.gd_norns = { map: 'G11', at: [823, 700], name: '命運三女神' };
})();
