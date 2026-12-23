/* ==========================================================================
 * 檔案    : js/226_gd_fenrir.js
 * 版本    : r3.833.0  (2026-12-23)　天下爭霸：全武將招式特效、切換武將蒼真留場、蒼真換武器、出征統一、布陣站定、頭目走到前線；特效計數卡死修正；上色改走顯示卡
 * 舊版    : r3.663.0  (2026-12-11)　北歐頭目魄力：芬里爾咬／爪／裂地／斷繩（地裂、爆散、咆哮）、赫爾最後審判與冥界之門（漩渦、暗場、地裂）、鐮刀回斬、洛基分身綠焰、耶夢加得環世之勒圈線地裂、三女神羽刃冰爆／回溯漩渦／預言俯衝大地裂；各招補擊退＋震飛；閃白變暗改成全域自動（G.OLB.GX）
 * 舊版    : r3.589.0  (2026-12-09)　北歐外傳頭目：普攻／近身／爆發；命運三女神借北歐招（過往之風、晶絲羽、命運毒滴、命運裂地）；修正頭目爆發計時
 * 舊版    : r3.381.0  (2026-12-01)　諸神黃昏：芬布爾之冬（守神社／港口、全圖下雪）、渡鴉、奧丁說明由來、英靈合戰（靈氣／本陣／6 兵種／6 戰略／符文石）、最終決戰（強化芬里爾→強化洛基→蘇爾特暫代，三女神同場助戰）、尾聲、回憶重打、冰火巨人入侵
 * 舊版    : r3.375.0  (2026-12-04)　新增：外傳頭目 B4「芬里爾」（G14 湖中孤島，三條魔繩、三段）
 * 說明    : 中央巨岩拴著三條魔繩，芬里爾只能在繩長範圍內活動（範圍外安全）。
 *           一段（三繩、半徑 270）：撲咬、前爪橫掃、嚎叫召兩隻霧狼（同場最多 4）。
 *           二段（66%：掙斷一條，半徑 465）：＋地裂爪（爪尖往前的裂痕）、迴旋古劍（直線飛出再折返）。
 *           三段（33%：掙斷剩下兩條，全島）：＋脫繩奔跑、吞天（1.5 秒預警；畫面左右各 12% 是安全帶，跑到畫面邊緣才躲得掉）。
 *           戰敗：魔繩重新綁上、拖回巨岩沉睡（不死）。測試：測試選單「外傳頭目：芬里爾」。
 * 素材    : a/p/b_gd_fenrir_*.webp（bosses.json：fen_＝本體、fen_fx_＝特效、fen_prop0＝巨岩）、a/p/e_gd_mistwolf_0.webp（enemies.json：gd_mistwolf）
 * 依賴    : 26_boss（G.BOSS.reg／api）、222_gd_hraes（G.GDB 測試入口）、221_warnfx
 * ========================================================================== */
'use strict';
(function () {
  const B = G.BOSS; if (!B || !B.api) return;
  const GX = () => G.OLB && G.OLB.GX, T5x = () => B.T5 && B.T5(), blow = (x, y, kb, up, dir) => { const g = GX(); if (g) g.blow(x, y, kb, up, dir); };   /* r3.663.0：神級特效／擊退震飛（251） */
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM;
  const { play, sc, fx, lane, circle, inLane, inCircle, hit, S, sgn, begin, TK, HH } = B.api, rndA = B.api.rnd;
  const UK = 'b_gd_fenrir', U = () => A.get(UK), R = enc => enc.units[0];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const CL = n => { const u = U(); return u && u.act['fen_' + n]; };
  const msT = (n, fi) => { const c = CL(n); if (!c) return 30; let ms = 0; for (let i = 0; i < fi && i < c.f.length; i++) ms += c.f[i][6]; return Math.max(1, Math.round(ms / TK)); };
  const durT = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; };
  const fiOf = (c, ms, loop) => { if (!c) return 0; const n = c.f.length, tot = A.dur(c); let t = loop ? ms % tot : Math.min(ms, tot - 1); for (let i = 0; i < n; i++) { t -= c.f[i][6]; if (t < 0) return i; } return n - 1; };
  const locAt = (e, n, key, i) => { const c = CL(n), s = sc(e), L = c && c[key], o = L && L[Math.min(i, L.length - 1)]; if (!o) return [e.x + e.face * HH() * 1.5, e.y - HH()]; return [e.x + o[0] * s * e.face, e.y + o[1] * s]; };
  const dxAt = (e, n, t) => { const c = CL(n); if (!c || !c.dx) return 0; return c.dx[fiOf(c, t * TK)] * sc(e); };
  const say = t => G.DLG.start([{ who: '芬里爾', text: t }]);
  const LINES = { start: '又是一群拿著繩子的騙子……這次，我先咬斷你們的手。', free: '天空……我終於能吞下天空了！', defeat: '……繩子……又來了……' };
  const RAD = [270, 465, 1e9], PROP_S = 0.22083, WPS = 2 * 64 / 420;   /* 世界像素／原圖像素（肩高 420＝2 人高） */
  const fS = (n, k) => { const c = CL(n); return c ? WPS * (k || 1) / c.k : 1; };
  /* 繩長距離：以巨岩地面點為圓心，縱深壓 0.56 */
  const tdist = (v, x, y) => Math.hypot(x - v.rock.x, (y - v.rock.y) / 0.56);
  function clampT(v, e) { const r = RAD[v.ph - 1], d = tdist(v, e.x, e.y); if (d > r) { const k = r / d; e.x = v.rock.x + (e.x - v.rock.x) * k; e.y = v.rock.y + (e.y - v.rock.y) * k; }
    if (!SC.walkable(e.x, e.y)) { const p = SC.snap(e.x, e.y, 'walk', 200); if (p) { e.x = p[0]; e.y = p[1]; } } }
  const unlock = v => { v.dev = null; if (G.CAMLOOK && G.CAMLOOK.fen) G.CAMLOOK = null; };
  const wolves = () => G.E.filter(o => o._fw && o.st !== 'dead' && o.hp > 0);
  const fLen = (v, x, y, ang, L) => { let l = L; for (; l > HH(); l -= 8) { const px = x + Math.cos(ang) * l, py = y + Math.sin(ang) * l / 1.6; if (SC.walkable(px, py) && tdist(v, px, py) < RAD[v.ph - 1] + HH() * 2.5) break; } return l; };

  const MV = {
    bite: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'bite'); m.T = msT('bite', CL('bite').ef); m.L = durT('bite'); m.x0 = e.x; m.y0 = e.y;
        const c = CL('bite'), j = c.jaw[c.ef], s = sc(e); m.cx = e.x + (c.dx[c.ef] * s + j[0] * s) * e.face; m.cy = e.y + (H.y - e.y) * 0.4; circle(m.cx, m.cy, HH() * 0.95, m.T); },
      step(e, m) { e.x = m.x0 + dxAt(e, 'bite', m.t) * e.face; e.y = m.y0 + (m.cy - m.y0) * Math.min(1, m.t / m.T); clampT(e.enc.v, e);
        if (m.t === m.T) { if (B.biteFx) { B.biteFx(m.cx, m.cy - HH() * 0.5, HH() * 2.0, e.face, ['#a8c8e8', '#f0f8ff', '#18202a']); B.impactFx(m.cx, m.cy, 1.2, ['#a8c8e8', '#f0f8ff', '#18202a']); } if (inCircle(m.cx, m.cy, HH() * 0.95)) { hit(e, 1.3); blow(e.x, e.y, 2.4, 0.8, [e.face, 0]); } } return m.t >= m.L; } },   /* r3.663.0：巨口咬合＋擊飛 */
    claw: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'claw'); m.T = msT('claw', CL('claw').ef); m.L = durT('claw'); const p = locAt(e, 'claw', 'paw', CL('claw').ef);
        m.cx = p[0]; m.cy = e.y; circle(m.cx, m.cy, HH() * 1.25, m.T); },
      step(e, m) { if (m.t === m.T) { if (B.clawFx) B.clawFx(m.cx, m.cy - HH() * 0.6, HH() * 2.3, e.face, ['#a8c8e8', '#f0f8ff', '#18202a'], 'CL2'); if (B.crack) B.crack(m.cx, m.cy, 2.0); if (inCircle(m.cx, m.cy, HH() * 1.25)) { hit(e, 1.1); blow(m.cx - e.face * HH(), m.cy, 2.2, 0.5, [e.face, 0]); } } return m.t >= m.L; } },   /* r3.663.0：爪痕＋地裂＋擊退 */
    howl: { go(e, m) { play(e, 'howl'); m.T = msT('howl', CL('howl').ef); m.L = durT('howl'); },
      step(e, m) { if (m.t === m.T) { const v = e.enc.v; fx(e, 'fx_howl_ring', e.x, e.y, { s: fS('fx_howl_ring', 2) }); G.SC.shake = Math.max(G.SC.shake || 0, 4);
          const n = Math.min(2, 4 - wolves().length); for (let i = 0; i < n; i++) { const a = (i ? 0.6 : -0.6) + (e.face > 0 ? 0 : Math.PI), r = HH() * 2.2;
            let x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r * 0.5; const p = SC.snap(x, y, 'walk', 160); if (p) [x, y] = p;
            const o = G.spawnOni(x, y, 10 + i * 10, Math.max(1, e.lv - 6), 'gd_mistwolf'); if (o) { o._fw = 1; o.noDrop = 1; o.drop = 0; } } }
        return m.t >= m.L; } },
    rend: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'ground_rend'); m.T = msT('ground_rend', CL('ground_rend').ef); m.L = durT('ground_rend'); const p = locAt(e, 'ground_rend', 'paw', CL('ground_rend').ef);
        m.x0 = p[0]; m.y0 = e.y; m.ang = Math.atan2((H.y - e.y) * 1.6, (H.x - m.x0)); if (Math.cos(m.ang) * e.face < 0.3) m.ang = e.face > 0 ? 0 : Math.PI;
        m.len = fLen(e.enc.v, m.x0, m.y0, m.ang, HH() * 6); m.x1 = m.x0 + Math.cos(m.ang) * m.len; m.y1 = m.y0 + Math.sin(m.ang) * m.len / 1.6; lane(m.x0, m.y0, m.x1, m.y1, HH() * 0.5, m.T); },
      step(e, m) { if (m.t === m.T) { e.enc.v.cracks.push({ x: m.x0, y: m.y0, ang: m.ang, len: m.len, t: 0, life: S(1.4) }); G.SC.shake = Math.max(G.SC.shake || 0, 9); { const t = T5x(); for (let i = 0; i < 5; i++) { const q = (i + 0.6) / 5.2, f = () => B.crack && B.crack(m.x0 + (m.x1 - m.x0) * q, m.y0 + (m.y1 - m.y0) * q, 1.6 + i * 0.25); if (t && i) t.later(i * 3, f); else f(); } if (t) t.later(15, () => GX() && GX().cracks(m.x1, m.y1, 2.8, { P: ['#a8c8e8', '#f0f8ff', '#18202a'] })); }   /* r3.663.0：裂地一路裂開、尾端炸開 */ if (inLane(m.x0, m.y0, m.x1, m.y1, HH() * 0.5)) { hit(e, 1.4); blow(H.x, H.y, 1.4, 1.3, [Math.cos(m.ang), Math.sin(m.ang)]); } }
        return m.t >= m.L; } },
    sword: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'sword_throw'); const c = CL('sword_throw'); m.T = msT('sword_throw', c.ef); m.L = durT('sword_throw');
        const j = locAt(e, 'sword_throw', 'jaw', c.ef); m.jx = j[0]; m.jy = j[1]; m.gy = e.y; const a = Math.atan2((H.y - e.y) * 1.6, H.x - m.jx); m.ang = a;
        m.len = fLen(e.enc.v, m.jx, e.y, a, HH() * 6.5); lane(m.jx, e.y, m.jx + Math.cos(a) * m.len, e.y + Math.sin(a) * m.len / 1.6, HH() * 0.45, m.T, '230,120,60'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) v.sword = { e, x0: m.jx, y0: m.gy, z: m.gy - m.jy, ang: m.ang, len: m.len, t: 0, out: S(0.32), hit: [0, 0] };
        const w = v.sword; if (w && w.e === e) { const k = Math.min(m.L - m.T - 2, w.out * 2); if (m.t >= m.T + k) v.sword = null; }
        return m.t >= m.L; }, stop(e) { e.enc.v.sword = null; } },
    devour: { go(e, m) { const v = e.enc.v, V = SC.view(); e.face = sgn(H.x - e.x) || e.face; play(e, 'devour_charge', true); m.C = S(1.15); m.T = S(1.5); m.L = m.C + durT('devour');
        m.x0 = SC.cam.x - V.vw / 2; m.vw = V.vw; m.y0 = SC.cam.y - V.vh / 2; m.vh = V.vh; v.dev = m; G.CAMLOOK = { x: SC.cam.x, y: SC.cam.y, fen: 1 };   /* 預警開始鎖定畫面（鏡頭不跟，才跑得到畫面邊緣） */ G.UI.toast('吞天——跑到畫面最左或最右！'); },
      step(e, m) { const V2 = SC.view(); m.x0 = SC.cam.x - V2.vw / 2; m.vw = V2.vw; m.y0 = SC.cam.y - V2.vh / 2; m.vh = V2.vh;   /* 鏡頭鎖住中心，但縮放可能變：每格依目前畫面重算 */
        if (m.t === m.C) play(e, 'devour');
        if (m.t === m.T) { const u = (H.x - m.x0) / m.vw; G.SC.shake = Math.max(G.SC.shake || 0, 12); if (u > 0.12 && u < 0.88) { hit(e, 2.6); blow(H.x, H.y, 0, 1.6); } }
        if (m.t >= m.L) { unlock(e.enc.v); return true; } return false; }, stop(e) { unlock(e.enc.v); } },
    snap: { go(e, m) { e.inv = 9999; play(e, 'fetter_snap'); m.T = msT('fetter_snap', CL('fetter_snap').ef); m.L = durT('fetter_snap'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) { const cut = v.ph === 2 ? [2] : [0, 1]; for (const i of cut) { v.str[i] = 0; v.snaps.push({ i, t: 0 }); } G.SC.shake = Math.max(G.SC.shake || 0, 16); { const g = GX(), t = T5x(); if (g) { g.cracks(e.x, e.y, 4.6, { P: ['#a8c8e8', '#f0f8ff', '#18202a'], life: 2200 }); g.flash(0.3); } if (B.roarFx) B.roarFx(e, ['#a8c8e8', '#f0f8ff', '#18202a'], e.face); if (t) for (let i = 0; i < 3; i++) t.later(i * 4, () => t.part('EX2', e.x + (Math.random() - 0.5) * HH() * 3, e.y - HH() * (0.5 + Math.random()), HH() * 1.6, { life: 360, mode: 'lighter', col: '#e8f4ff', a: 0.85, grow: 0.5, spin: 0.02 })); if (inCircle(e.x, e.y, HH() * 3)) blow(e.x, e.y, 3.6, 1.2); }   /* r3.663.0：魔繩崩斷＝地裂＋爆散＋咆哮、近身震飛 */
          G.UI.banner(v.ph === 2 ? '魔繩斷了一條' : '魔繩全斷', v.ph === 2 ? '活動範圍變大了' : '整座島都是牠的範圍'); if (v.ph === 3) say(LINES.free); }
        if (m.t >= m.L) { e.inv = 0; return true; } return false; } }
  };

  function idle(e) { const v = e.enc.v; if (e.st === 'dead') return true; const r = RAD[v.ph - 1], fast = v.ph === 3, d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5);
    let tx = H.x - sgn(H.x - e.x) * HH() * 2.2, ty = H.y; if (tdist(v, tx, ty) > r) { const k = r / tdist(v, tx, ty) * 0.97; tx = v.rock.x + (tx - v.rock.x) * k; ty = v.rock.y + (ty - v.rock.y) * k; }
    const dd = Math.hypot(tx - e.x, (ty - e.y) * 1.4);
    if (dd > 14) { const an = fast ? 'run' : 'walk'; if (e.an !== an) play(e, an, true); B.api.walkTo(e, tx, ty, fast ? 3.4 : 1.6); clampT(v, e); }
    else if (e.an !== 'idle') play(e, 'idle', true);
    if (Math.abs(H.x - e.x) > 20 && d < HH() * 8) e.face = sgn(H.x - e.x); return true; }

  function director(enc) { const v = enc.v, e = R(enc); v.t++; if (enc.cd > 0) enc.cd--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--; fxStep(enc);
    if (!v.norock) rockPush(v);
    if (e.st === 'dead') { if (!v.slept) { v.slept = 1; v.str = [1, 1, 1]; v.sword = null; unlock(v); for (const o of wolves()) { o.hp = 0; o.st = 'dead'; } say(LINES.defeat); }
      const tx = v.rock.x + HH() * 1.6, ty = v.rock.y + HH() * 0.6; if (e.t < S(2)) { e.x += (tx - e.x) * 0.03; e.y += (ty - e.y) * 0.03; } return; }
    if (e.mv) return;
    if (v.ph === 1 && e.hp <= e.hpMax * 0.66 + 1) { v.ph = 2; begin(e, 'snap'); enc.cd = S(1); return; }
    if (v.ph === 2 && e.hp <= e.hpMax * 0.33 + 1) { v.ph = 3; begin(e, 'snap'); enc.cd = S(1); return; }
    if (enc.cd > 0) return;
    const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), reach = tdist(v, H.x, H.y) < RAD[v.ph - 1] + HH() * 2.6;
    let L = d < HH() * 2.6 ? ['bite', 'claw', 'claw'] : ['bite'];
    if (v.ph >= 2) L = L.concat(d < HH() * 2.6 ? ['rend'] : ['rend', 'sword', 'sword']);
    if (!reach && v.ph < 3) L = v.ph >= 2 ? ['sword', 'rend'] : [];
    if (!(v.cd.howl > 0) && wolves().length < 2) { L = ['howl']; v.cd.howl = S(16); }
    if (v.ph === 3 && !(v.cd.dev > 0)) { L = ['devour']; v.cd.dev = S(14); }
    if (!L.length) return; begin(e, pick(L)); enc.cd = S(v.ph === 1 ? rndA(1.0, 1.6) : rndA(0.8, 1.3)); }
  /* 巨岩：主角不能穿過岩石底部 */
  function rockPush(v) { const P = G.H, rx = HH() * 1.0, ry = HH() * 0.34, dx = (P.x - v.rock.x) / rx, dy = (P.y - (v.rock.y - ry * 0.4)) / ry, d = Math.hypot(dx, dy);
    if (d < 1 && d > 0) { P.x = v.rock.x + dx / d * rx; P.y = v.rock.y - ry * 0.4 + dy / d * ry; } }

  function fxStep(enc) { const v = enc.v, w = v.sword;
    if (w) { w.t++; const q = w.t <= w.out ? w.t / w.out : Math.max(0, 2 - w.t / w.out), x = w.x0 + Math.cos(w.ang) * w.len * q, y = w.y0 + Math.sin(w.ang) * w.len * q / 1.6, leg = w.t <= w.out ? 0 : 1;
      w.x = x; w.y = y; if (!w.hit[leg] && Math.abs(H.x - x) < HH() * 0.45 && Math.abs(H.y - y) < 18) w.hit[leg] = hit(w.e, 1.0) ? 1 : 0; }
    for (const c of v.cracks) c.t++; v.cracks = v.cracks.filter(c => c.t < c.life);
    for (const s of v.snaps) s.t++; v.snaps = v.snaps.filter(s => s.t < 24); }

  /* 魔繩：岩石鐵環 → 狼身綁點（三點依當格），拉緊循環 1–4 格、斷開 5–8 格 */
  function drawFetter(u, x0, y0, x1, y1, fr, a) { const c = CL('fx_fetter'), im = u.imgs[fr[7]]; if (!c || !im) return; const ep = c.ep[0], L0 = Math.hypot(ep[1][0] - ep[0][0], ep[1][1] - ep[0][1]) || 1, L = Math.hypot(x1 - x0, y1 - y0);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x0, y0); ctx.rotate(Math.atan2(y1 - y0, x1 - x0)); ctx.scale(L / L0, 0.7); ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], -fr[4] - ep[0][0], -fr[5] - ep[0][1], fr[2], fr[3]); ctx.restore(); }
  function ringPt(v) { return [v.rock.x + (734 - 512) * PROP_S, v.rock.y + (276 - 486) * PROP_S]; }
  function drawUnder(enc) { const v = enc.v, u = U(), e = R(enc), WF = G.WARNFX; if (!u || !e) return;
    const rc = CL('fx_rend_crack'); if (rc) for (const c of v.cracks) { const fr = A.frameAt(rc, c.t * TK), im = u.imgs[fr[7]], a = Math.min(1, (c.life - c.t) / 20); if (!im) continue;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(c.x, c.y); ctx.scale(1, 1 / 1.6); ctx.rotate(c.ang); const k = c.len / (fr[2] - fr[4]); ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], -fr[4] * k, -fr[5] * k * 0.6, fr[2] * k, fr[3] * k * 0.6); ctx.restore(); }
    if (WF && v.ph < 3 && e.st !== 'dead') { const r = RAD[v.ph - 1]; ctx.save(); ctx.globalAlpha = 0.5; WF.ring(ctx, v.rock.x, v.rock.y, r, r * 0.56, '200,170,255', 0.35, 1.5); ctx.restore(); } }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    /* 魔繩 */
    const ff = CL('fx_fetter'), c = CL(e.an), [rx, ry] = ringPt(v);
    if (ff && c && c.bind) { const i = fiOf(c, e.at, e.aloop || c.loop), bp = c.bind[Math.min(i, c.bind.length - 1)], s = sc(e);
      const taut = ff.f[(v.t >> 3) % 4];
      for (let k = 0; k < 3; k++) { const b = bp && bp[k]; if (!b) continue; const x1 = e.x + b[0] * s * e.face, y1 = e.y + b[1] * s;
        if (v.str[k]) drawFetter(u, rx, ry, x1, y1, taut, 1);
        const sn = v.snaps.find(q => q.i === k); if (sn) drawFetter(u, rx, ry, x1, y1, ff.f[4 + Math.min(3, sn.t >> 2)], 1 - sn.t / 24); } }
    /* 迴旋古劍 */
    const sw = CL('fx_spinning_sword'), w = v.sword; if (sw && w && w.x !== undefined) A.draw(u, sw.f[(w.t >> 1) % 8], w.x, w.y - w.z, fS('fx_spinning_sword', 54 / 228 * 2), false, 1);
    /* 吞天：鎖定畫面；中間 76% 是危險區，左右 12% 安全帶 */
    const m = v.dev; if (m) { const q = Math.min(1, m.t / m.T), WF = G.WARNFX, x0 = m.x0, vw = m.vw;
      ctx.save(); ctx.globalAlpha = 0.18 + 0.22 * q; ctx.fillStyle = 'rgb(150,20,30)'; ctx.fillRect(x0 + vw * 0.12, m.y0, vw * 0.76, m.vh); ctx.restore();
      if (WF) { WF.mark(ctx, x0 + vw * 0.06, H.y, vw * 0.05, HH() * 0.3, '160,230,180', true, '安全', v.t); WF.mark(ctx, x0 + vw * 0.94, H.y, vw * 0.05, HH() * 0.3, '160,230,180', true, '安全', v.t); }
      const dj = CL('fx_devour_jaw'); if (dj) { const fi = m.t < m.C ? 0 : Math.min(7, Math.floor((m.t - m.C) * TK / 88)), fr = dj.f[fi], k = vw * 0.76 / (fr[2] || 1);
        A.draw(u, fr, x0 + vw / 2, m.y0 + m.vh / 2, Math.min(k, m.vh / (fr[3] || 1)) * 1.1, false, 0.55 + 0.45 * q); } } }
  /* 巨岩：跟角色一起依地面 y 排序（掛在 48_occlude 的排序清單上；B.enc.D.props 回傳 [{y, fn}]） */
  function props(enc) { const v = enc.v, u = U(), rk = CL('prop0'); if (!u || !rk || v.norock) return [];   /* v.norock＝諸神黃昏決戰（裂空之丘沒有巨岩） */ return [{ y: v.rock.y, fn: () => A.draw(u, rk.f[0], v.rock.x, v.rock.y, PROP_S / rk.k, false, 1) }]; }
  if (G.OCC && !G.OCC._bp) { const oa = G.OCC.add.bind(G.OCC), od = G.OCC.draw.bind(G.OCC); G.OCC._bp = 1;
    G.OCC.add = function (L) { oa(L); const enc = B.enc; if (enc && enc.D.props) for (const p of enc.D.props(enc)) L.push({ y: p.y, oc: p }); };
    G.OCC.draw = function (o) { return o && o.fn ? o.fn() : od(o); }; }

  B.reg('gd_fenrir', { kit: { melee: { an: 'claw', off: 1.6, r: 2.0, n: 2, part: 'SL2', w: 3.0, P: ['#7fd0ff', '#eefaff', '#14303e'], m: 1.0, kb: 1.2 }, close: { an: 'run', at: 0.28, max: 5.0, v: 30, jump: 1, stop: 1.6 },
      burst: { name: '芬里爾　魔狼狂襲！', seq: ['bite', 'claw', 'rend'] } },   /* r3.589.0：普攻／近身／爆發 */
    name: '芬里爾', sub: '魔狼', unit: UK, foes: ['gd_mistwolf'], hpK: 16, atkK: 1.75, nat: 1, dir: 'r', gd: 1,
    actors: [{ id: 'fen', name: '芬里爾', size: 2.557, moves: [] }], mv: MV, director, drawUnder, drawOver, idle, props,
    floor: e => { const v = e.enc && e.enc.v; if (!v) return null; return v.ph === 1 ? e.hpMax * 0.66 : v.ph === 2 ? e.hpMax * 0.33 : null; },
    init(enc) { const e = R(enc), n = SC.def.nodes || {}, rk = n.rock || [836, 549]; enc.name = '魔狼 芬里爾';
      enc.v = { ph: 1, cd: { howl: S(4), dev: S(4) }, t: 0, str: [1, 1, 1], snaps: [], cracks: [], sword: null, dev: null, rock: { x: rk[0], y: rk[1] } };
      e.x = 868; e.y = 603; clampT(enc.v, e); e.face = sgn(H.x - e.x) || -1;
      G.STORY.later(30, () => say(LINES.start)); },
    tkInit(enc) { const v = enc.v; v.ph = 3; v.str = [0, 0, 0]; v.norock = 1; v.slept = 1; },   /* 天下爭霸：不拴在巨岩上（同諸神黃昏決戰） */
    finish(enc) { const v = enc.v; v.sword = null; unlock(v); v.cracks = []; for (const o of wolves()) { o.hp = 0; o.st = 'dead'; } } });

  const en0 = SC.enter.bind(SC); SC.enter = function () { if (G.CAMLOOK && G.CAMLOOK.fen) G.CAMLOOK = null; return en0.apply(SC, arguments); };
  if (G.GDB) G.GDB.L.gd_fenrir = { map: 'G14', at: [868, 603], name: '芬里爾' };
})();
