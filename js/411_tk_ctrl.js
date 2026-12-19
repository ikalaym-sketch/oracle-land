/* ==========================================================================
 * 檔案    : js/411_tk_ctrl.js
 * 版本    : r3.815.0  (2026-12-20)　城防設施（城防頁、點城門、升級修理更換、合戰上場、電腦自動蓋）；談判／登用對話加多；城內事件三效果正式化；城內左側鈕可捲動、城名旗淡出
 * 舊版    : r3.814.0  (2026-12-19)　新增：親自操作（2B-3a：8 鍵、切換武將、武將放招 AI、軍令、修繕／整備）；2B-3c 借用特效：招式表第 5 欄＋奧義 ux，S.fx 的 k:"sp"；軍令「購器」（合戰內買攻城器具）；守方購設、攻方大砲；軍令選單改用木牌、漆盒面板；軍令改三分頁（行動／軍略／購買）、可拖曳捲動；軍略 11 種（基本／研發／勢力）；行動分全軍／戰況／本隊；電腦方戰況；軍令「召喚」分頁（推薦／近戰／遠程／特殊／常用）、電腦召喚；研發效果（軍略冷卻、修繕成本、召喚靈力）；英雄效果（蒼真換武器的招式、武將攻速／多打／距離、火攻加成）；行動方針、軍略改用圖示（icon_act_*、icon_st_*，沒圖的照舊用字）；探索：軍令裡的兵糧袋；424 軍令「援兵」按鈕；戰前道具（軍需購買、出陣帶 2 種、軍令「道具」、電腦會買會用）
 * 說明    : 天下爭霸——即時戰鬥的親自操作（邏輯＋操作介面；戰場本體在 409、畫面在 414）。
 *           ・開戰面板選「親自操作」→ CT.begin：玩家這一方的武將由玩家操作其中一位，其他武將照 AI 打。
 *           ・移動：左側拖曳＝搖桿（鍵盤 WASD／方向鍵）。
 *           ・8 鍵（鍵盤 J U I 1 2 K L O）：
 *               斬（J）：普攻三段，前方 90 內最多打 3 個；貼著牆打牆段。按住會連打。
 *               技能 ×4（U I 1 2）：斬擊（前方扇形 150，冷卻 6 秒）、突進（往前衝 230，路上的都打，9 秒）、
 *                                   旋風（周圍 130、打 2 下，12 秒）、遠擊（420 內最近的敵人，落點範圍 80，15 秒）。
 *               閃身（K）：短距離位移 110、無敵 16 格，冷卻 1 秒；瞬步（L）：長距離衝刺 260，冷卻 4 秒。
 *               奧義（O）：奧義條滿才能放；周圍 240 打 3 下。普攻每打中 1 個 +4、技能每打中 1 個 +2、受傷一次 +3。
 *             招式倍率一律 1（每下＝武將一般攻擊的傷害）。
 *           ・招式表（2B-3b，a/tk/skills.json，tenka_map/skills/gen_sk.py 依招式盤點 v3 產生）：每位武將 普攻動作、4 招（動作、種類、名稱、冷卻秒）、奧義動作。
 *             種類：arc 前方扇形 150／dash 突進 230／ring 周圍 130 兩下／shot 遠擊 420＋落點 80／heal 周圍 220 友軍回 12%／buff 周圍 260 友軍攻擊 +25%、8 秒。
 *             AI：治癒＝附近有友軍血量低於 60%；號令＝300 內有 3 個以上敵人。
 *           ・切換武將：頂部中間頭像列，點頭像切換，冷卻 5 秒；操作中的武將倒下，自動切到下一位。
 *           ・AI 武將（雙方沒被操作的）：技能冷卻好、距離合適就放（冷卻 ×1.3），奧義條滿且周圍有 3 個以上敵人就放。
 *           ・軍令（右上）：前進（預設）、固守（士兵守在下令時的位置，260 內有敵人才打）、集中（點選一個目標，全軍先打它）、撤退、
 *             修繕（守方：還沒被打破的牆段、城門、設施回 15%，冷卻 40 秒，每次扣木 100、石 100）／整備（攻方：攻城器具回 20%，冷卻 40 秒）。
 *             AI 方：守方牆段平均血量低於 50% 就修繕；攻方有器具低於 40% 就整備。數值暫定，跟平衡方案 B 一起調。
 * 依賴    : 409（TK.BAT、BT._）、414（TK.WAR：畫面座標）、407（頭像）、408（介面元件）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, CT = TK.CTRL = {}, BT = () => TK.BAT;
  /* 招式種類的範圍、時間（招式表 a/tk/skills.json 只寫用哪個動作、哪一種、名稱、冷卻秒） */
  const KP = { arc: { r: 150, dur: 40, at: 18 }, dash: { d: 230, dur: 24, at: 4 }, ring: { r: 130, dur: 44, at: 14, hits: 2 }, shot: { rg: 420, aoe: 80, dur: 36, at: 16 }, heal: { r: 220, dur: 40, at: 18 }, buff: { r: 260, dur: 40, at: 18 } };
  const SK = [{ n: '斬擊', k: 'arc', cd: 6 }, { n: '突進', k: 'dash', cd: 9 }, { n: '旋風', k: 'ring', cd: 12 }, { n: '遠擊', k: 'shot', cd: 15 }].map(q => Object.assign({}, KP[q.k], q));   /* 沒有招式表時的共用 4 招 */
  function skOf(g) { if (g.SK) return g.SK; const t0 = TK.D.SKL && TK.D.SKL[g.n], t = t0 && t0.wpns && g.w && t0.wpns[g.w] ? t0.wpns[g.w] : t0;   /* 蒼真：照出征選的武器換 4 招、奧義 */ g.SK = t ? t.s.map(([an, k, n, cd, fx]) => Object.assign({}, KP[k] || KP.arc, { an, k: KP[k] ? k : 'arc', n, cd, fx })) : SK; g.AN = t ? { a: t.a, u: t.u, ux: t.ux } : null; return g.SK; }
  CT.skOf = skOf;
  const ULT = { n: '奧義', k: 'ult', r: 240, dur: 72, at: 20, hits: 3 }, SWCD = 300, CMDCD = 2400, FR = 60;
  CT.SK = SK;
  const alive = e => e && e.hp > 0, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.4);
  function foesOf(S, u, bld) { const sg = S.sg, L = S.men.concat(S.gen, sg ? sg.eng : []); if (bld && sg && u.side === 0) L.push(...sg.B); return L.filter(e => e.side !== u.side && alive(e)); }
  /* 玩家能不能親自操作這一場：自己那方要有武將 */
  CT.can = function (b) { const pf = TK.S.pf, sd = b.A.f === pf ? b.A : b.B.f === pf ? b.B : null; return !!(sd && (sd.u || []).some(q => q.n) || sd && (sd.H || []).length); };
  const AIC = { adv: 'icon_act_adv', hold: 'icon_act_hold', focus: 'icon_act_focus', ret: 'icon_act_ret', eng: 'icon_act_prep' };   /* 行動方針圖示（沒有圖的用字） */
  CT.begin = function (S) { const pf = TK.S.pf, si = S.side[0].f === pf ? 0 : 1; S.ctl = { si, g: null, swT: 0, ord: 'adv', oid: 0, foc: null, pick: false, cd: { rep: 0, eng: 0 }, stick: null, hj: null, press: new Set(), menu: false };
    S.ctl.g = S.gen.find(g => g.side === si && alive(g)) || null; };
  function initGen(g) { if (g.sk) return; g.sk = [0, 0, 0, 0]; g.ub = g.ub || 0; g.dcd = 0; g.scd = 0; g.inv = 0; g.cmb = 0; g.aiCd = 60 + Math.floor(Math.random() * 120); }
  /* ---------- 每格：冷卻、AI 軍令、自動切換 ---------- */
  CT.step = function (S) { stStep(S); for (let si = 0; si < 2; si++) { aiStance(S, si); if (!S.ctl || S.ctl.si !== si) { aiStrat(S, si); aiYk(S, si); } } if (S.t % 2 === 0) for (const m of S.men) if (m.buf > 0) m.buf -= 2;
    for (const g of S.gen) { if (g.buf > 0) g.buf--; initGen(g); for (let i = 0; i < 4; i++) if (g.sk[i] > 0) g.sk[i]--; if (g.dcd > 0) g.dcd--; if (g.scd > 0) g.scd--; if (g.inv > 0) g.inv--; }
    const c = S.ctl; for (const k of ['rep', 'eng']) { if (c && c.cd[k] > 0) c.cd[k]--; } S.acd = S.acd || [0, 0]; for (let i = 0; i < 2; i++) if (S.acd[i] > 0) S.acd[i]--;
    if (c) { if (c.swT > 0) c.swT--; if (!alive(c.g)) { const n = S.gen.find(g => g.side === c.si && alive(g)); c.g = n || null; c.swT = 0; }
      if (c.foc && !alive(c.foc)) c.foc = null; }
    if (S.sg && S.t % 60 === 0) for (let si = 0; si < 2; si++) if (!c || c.si !== si) aiCmd(S, si); };
  /* ---------- 武將：操作中、放招中、AI 放招 ---------- */
  CT.gstep = function (S, u) { if (!u.gen) return false; initGen(u);
    if (u.act) { runAct(S, u); return true; }
    if (S.ctl && u === S.ctl.g) { playerStep(S, u); return true; }
    if (u.st === 'walk' && aiCast(S, u)) return true;
    return false; };
  function start(S, u, k, i, dir) { const L = skOf(u), D = k === 'atk' ? { dur: Math.max(10, Math.round(26 * (1 - ((u.hx && u.hx.genAspd) || 0)))), at: Math.max(5, Math.round(12 * (1 - ((u.hx && u.hx.genAspd) || 0)))) } :   /* 疾風斬：攻速 */ k === 'ult' ? ULT : k === 'dodge' ? { dur: 16 } : k === 'blink' ? { dur: 12 } : L[i], kk = k === 'sk' ? D.k : k;
    const an = k === 'sk' ? D.an : k === 'atk' ? u.AN && u.AN.a[i % u.AN.a.length] : k === 'ult' ? u.AN && u.AN.u : null;   /* 用招式表指定的動作 */
    u.act = { k: kk, i, t: 0, dur: D.dur, at: D.at || 0, D, hit: new Set(), dir: dir || [u.face, 0], an, fx: k === 'sk' ? D.fx : k === 'ult' ? u.AN && u.AN.ux : null }; u.st = 'atk'; u.t = 0; u.mv = 0;
    if (k === 'dodge') u.inv = 16; if (k === 'blink') u.inv = 6; }
  function dmgTo(S, u, e, k) { const B = BT()._, d = u.dmg * (u.buf > 0 ? 1.25 : 1) * (e.str ? (e.pc ? 0.5 : 0.8) : 1); B.hurt(S, e, d, u); if (u.gen) u.ub = Math.min(100, (u.ub || 0) + k); }
  const allies = (S, u) => S.men.concat(S.gen).filter(e => e.side === u.side && alive(e));
  /* 借用特效（招式表第 5 欄／奧義 ux）：414 依圖集畫；w＝要佔的寬度（地圖 px） */
  const SP = (S, a, x, y, f, w, z) => { if (a.fx) S.fx.push({ k: 'sp', sp: a.fx, x, y, f, w, z: z || 0, t: 0, life: 70 }); return !!a.fx; };
  function runAct(S, u) { const a = u.act, B = BT()._, D = a.D; a.t++; u.t = a.t; u.st = 'atk';
    if (a.k === 'atk' && a.t === a.at) { let n = 0; const hx = u.hx || {}, mx = 3 + (hx.cleave || 0), rr = 90 * (1 + (hx.genReach || 0)); for (const e of foesOf(S, u, true).sort((p, q) => dist(p, u) - dist(q, u))) { const dx = e.x - u.x; if (n >= mx) break; if (dx * u.face < -10 || Math.hypot(dx, (e.y - u.y) * 1.4) > rr + (e.str ? 24 : 0)) continue; dmgTo(S, u, e, 4); if (hx.dbl) dmgTo(S, u, e, 0); n++; }   /* 八首、荒神、草薙劍：多打；二天一流：打兩下；物干竿：距離 */
      if (!n && S.sg) for (const L of S.sg.lines) { const p = L.P.find(q => u.y >= q.top && u.y < q.bot); if (!p || p.hp <= 0) continue; const X = BT().LX(L, u.y), fx = u.x < X ? X - p.hl : X + p.hr; if (Math.abs(fx - u.x) < 60 && u.side === 0) { dmgTo(S, u, p, 1); break; } }   /* 貼著牆＝打牆 */
      S.fx.push({ k: 'arc', x: u.x + u.face * 30, y: u.y, f: u.face, r: 70, t: 0 }); }
    else if (a.k === 'arc' && a.t === a.at) { for (const e of foesOf(S, u, true)) { const dx = e.x - u.x; if (dx * u.face < -20 || Math.hypot(dx, (e.y - u.y) * 1.4) > D.r) continue; dmgTo(S, u, e, 2); } SP(S, a, u.x + u.face * 60, u.y, u.face, D.r * 1.3, 0.5) || S.fx.push({ k: 'arc', x: u.x + u.face * 50, y: u.y, f: u.face, r: D.r, t: 0 }); }
    else if (a.k === 'dash' && a.t >= a.at && a.t < a.at + 12) { B.tryMove(S, u, a.dir[0] * D.d / 12, a.dir[1] * D.d / 12 * 0.75); if (a.t === a.at) SP(S, a, u.x + a.dir[0] * D.d * 0.5, u.y + a.dir[1] * D.d * 0.35, u.face, D.d, 0.5); if (a.t % 3 === 0) S.fx.push({ k: 'trail', x: u.x, y: u.y, t: 0 });
      for (const e of foesOf(S, u, true)) if (!a.hit.has(e) && Math.hypot(e.x - u.x, (e.y - u.y) * 1.4) < 55) { a.hit.add(e); dmgTo(S, u, e, 2); } }
    else if ((a.k === 'ring' || a.k === 'ult') && a.t >= a.at && (a.t - a.at) % 16 === 0 && (a.t - a.at) / 16 < (D.hits || 1)) { for (const e of foesOf(S, u, true)) if (Math.hypot(e.x - u.x, (e.y - u.y) * 1.4) < D.r) dmgTo(S, u, e, a.k === 'ult' ? 0 : 2); if (a.t !== a.at || !SP(S, a, u.x, u.y, u.face, D.r * 2)) S.fx.push({ k: a.k === 'ult' ? 'ult' : 'ring', x: u.x, y: u.y, r: D.r, t: 0 }); }
    else if (a.k === 'shot' && a.t === a.at) { const t = foesOf(S, u, true).filter(e => (e.x - u.x) * u.face > -40 && dist(e, u) < D.rg).sort((p, q) => dist(p, u) - dist(q, u))[0];
      const tx = t ? t.x : u.x + u.face * D.rg * 0.7, ty = t ? t.y : u.y; S.shots.push({ x: u.x + u.face * 20, y: u.y, tx, ty, t: 0, T: 22, k: 6, tgt: t || { side: 1 - u.side, x: tx, y: ty, hp: 0 }, aoe: D.aoe, dmg: u.dmg, sp: a.fx, f: u.face, o: u }); if (u.gen) u.ub = Math.min(100, (u.ub || 0) + 2); }
    else if (a.k === 'heal' && a.t === a.at) { for (const e of allies(S, u)) if (Math.hypot(e.x - u.x, (e.y - u.y) * 1.4) < D.r) e.hp = Math.min(e.max, e.hp + e.max * 0.12); SP(S, a, u.x, u.y, u.face, D.r * 1.2) || S.fx.push({ k: 'ring', x: u.x, y: u.y, r: D.r, t: 0, col: '#9fe07a' }); }   /* 治癒：周圍友軍回 12% */
    else if (a.k === 'buff' && a.t === a.at) { for (const e of allies(S, u)) if (Math.hypot(e.x - u.x, (e.y - u.y) * 1.4) < D.r) e.buf = 480; SP(S, a, u.x, u.y, u.face, D.r * 1.0) || S.fx.push({ k: 'ring', x: u.x, y: u.y, r: D.r, t: 0, col: '#ffcf5a' }); }   /* 號令：周圍友軍攻擊 +25%、8 秒 */
    else if ((a.k === 'dodge' || a.k === 'blink') && a.t <= a.dur) { const d = a.k === 'dodge' ? 110 : 260; B.tryMove(S, u, a.dir[0] * d / a.dur, a.dir[1] * d / a.dur * 0.75); if (a.t % 3 === 0) S.fx.push({ k: 'trail', x: u.x, y: u.y, t: 0 }); }
    if (a.t >= a.dur) { u.act = null; u.st = 'walk'; u.t = 0; } }
  /* 玩家操作 */
  function inputVec(S) { const c = S.ctl, K = G.IN && G.IN.keys || new Set(); let x = 0, y = 0;
    if (c.stick) { const dx = c.stick.x - c.stick.ox, dy = c.stick.y - c.stick.oy, m = Math.hypot(dx, dy); if (m > 6) { x = dx / Math.max(m, 40); y = dy / Math.max(m, 40); } }
    if (K.has('a') || K.has('arrowleft')) x -= 1; if (K.has('d') || K.has('arrowright')) x += 1; if (K.has('w') || K.has('arrowup')) y -= 1; if (K.has('s') || K.has('arrowdown')) y += 1;
    const m = Math.hypot(x, y); return m > 1 ? [x / m, y / m] : [x, y]; }
  function playerStep(S, u) { const c = S.ctl, P = c.press, v = inputVec(S), mv = Math.hypot(v[0], v[1]) > 0.15, dir = mv ? [v[0], v[1]] : [u.face, 0], K = G.IN && G.IN.keys;
    if (P.has('k') && u.dcd <= 0) { u.dcd = 60; start(S, u, 'dodge', 0, dir); }
    else if (P.has('l') && u.scd <= 0) { u.scd = 240; start(S, u, 'blink', 0, dir); }
    else if (P.has('o') && u.ub >= 100) { u.ub = 0; start(S, u, 'ult', 0); }
    else { const ks = ['u', 'i', '1', '2'].findIndex(k => P.has(k)), L = skOf(u); if (ks >= 0 && u.sk[ks] <= 0) { if (Math.abs(dir[0]) > 0.1) u.face = Math.sign(dir[0]); u.sk[ks] = L[ks].cd * FR; start(S, u, 'sk', ks, [u.face, 0]); }
      else if (P.has('j') || c.hj !== null || (K && K.has('j'))) { u.cmb = (u.cmb + 1) % 3; start(S, u, 'atk', u.cmb); } }
    P.clear(); if (u.act) return;
    if (mv) { BT()._.tryMove(S, u, v[0] * 2.2, v[1] * 2.2 * 0.75); if (Math.abs(v[0]) > 0.1) u.face = Math.sign(v[0]); u.mv = 1; } else u.mv = 0; u.st = 'walk'; }
  /* AI 放招 */
  function aiCast(S, u) { if (u.aiCd > 0) { u.aiCd--; return false; } u.aiCd = 30;
    const F = foesOf(S, u, false); if (!F.length) return false; const near = F.reduce((a, e) => dist(e, u) < dist(a, u) ? e : a, F[0]), d = dist(near, u), cnt = r => F.filter(e => dist(e, u) < r).length;
    if (u.ub >= 100 && cnt(240) >= 3) { u.ub = 0; start(S, u, 'ult', 0); u.aiCd = 90; return true; }
    const face = Math.sign(near.x - u.x) || u.face, L = skOf(u), hurtA = allies(S, u).some(e => e.hp < e.max * 0.6 && dist(e, u) < 220);
    const ok = { arc: d < 140, dash: d > 80 && d < 230 && Math.abs(near.y - u.y) < 40, ring: cnt(130) >= 2, shot: d < 420 && d > 120, heal: hurtA, buff: cnt(300) >= 3 };
    for (let i = 0; i < 4; i++) if (ok[L[i].k] && u.sk[i] <= 0) { u.face = face; u.sk[i] = Math.round(L[i].cd * FR * 1.3); start(S, u, 'sk', i, [face, 0]); u.aiCd = 90; return true; }
    return false; }
  /* ---------- 軍令 ---------- */
  CT.focus = (S, u) => { const c = S.ctl; return c && u.side === c.si && c.ord === 'focus' && alive(c.foc) ? c.foc : null; };
  /* 本隊（操作中武將帶的隊）：follow＝跟隨、stay＝守此地、free＝照全軍方針 */
  function squad(S, c, u, e) { if (!c.g || u.gen || !u.team || !u.team.u || u.team.u.n !== c.g.n || !c.sq || c.sq === 'free') return null;
    const P = c.sq === 'follow' ? [c.g.x - c.g.face * 60 + ((u.j | 0) % 3 - 1) * 20, c.g.y + ((u.j | 0) % 3 - 1) * 30] : [c.sx, c.sy];
    if (e && Math.hypot(e.x - P[0], (e.y - P[1]) * 1.4) < (c.sq === 'follow' ? 200 : 240)) return false;   /* 附近有敵就打 */
    const dx = P[0] - u.x, dy = P[1] - u.y, d = Math.hypot(dx, dy); if (d < 12) { u.mv = 0; return true; } u.mv = 1; if (Math.abs(dx) > 3) u.face = Math.sign(dx); BT()._.tryMove(S, u, dx / d * u.sp, dy / d * u.sp * 0.75); return true; }
  CT.squad = function (S, k) { const c = S.ctl; c.sq = k; if (k === 'stay' && c.g) { c.sx = c.g.x; c.sy = c.g.y; } };
  CT.stance = function (S, si, k) { (S.stance = S.stance || ['safe', 'safe'])[si] = k; };
  CT.hold = function (S, u, e) { const c = S.ctl; if (c && u.side === c.si) { const q = squad(S, c, u, e); if (q !== null) return q; } if (!c || u.side !== c.si || c.ord !== 'hold' || u.gen) return false;
    if (u.hoid !== c.oid) { u.hoid = c.oid; u.hx = u.x; u.hy = u.y; }
    if (e && Math.hypot(e.x - u.hx, (e.y - u.hy) * 1.4) < 260) return false;
    const dx = u.hx - u.x, dy = u.hy - u.y, d = Math.hypot(dx, dy); if (d < 8) { u.mv = 0; return true; } u.mv = 1; if (Math.abs(dx) > 3) u.face = Math.sign(dx); BT()._.tryMove(S, u, dx / d * u.sp, dy / d * u.sp * 0.75); return true; };
  function canCmd(S, si, k) { const sg = S.sg; if (!sg) return false; if (k === 'rep') return si === 1; if (k === 'eng') return si === 0 && sg.eng.some(e => alive(e) && e.st !== 'dead'); return false; }
  const repCost = S => Math.round(100 * (1 - (BT().TVs ? BT().TVs(S, 1, 'repair') : 0)));   /* 修繕術：修牆成本 */
  function cmdCd(S, si, k) { return S.ctl && S.ctl.si === si ? S.ctl.cd[k] : (S.acd || [0, 0])[si]; }
  CT.cmd = function (S, si, k) { const sg = S.sg; if (!canCmd(S, si, k) || cmdCd(S, si, k) > 0) return '冷卻中';
    if (k === 'rep') { const f = S.side[1].f, R = f && TK.S.F[f] && TK.S.F[f].res; const rc = repCost(S); if (!R || (R.wood || 0) < rc || (R.stone || 0) < rc) return '木材或石材不足（各需 ' + rc + '）'; R.wood -= rc; R.stone -= rc;
      for (const L of sg.lines) for (const p of L.P) if (p.hp > 0) p.hp = Math.min(p.max, p.hp + p.max * 0.15); for (const b of sg.B) if (b.hp > 0) b.hp = Math.min(b.max, b.hp + b.max * 0.15); S.fx.push({ k: 'heal', x: sg.lines[0].x, y: (S.F.y0 + S.F.y1) / 2, t: 0, txt: '修繕' }); }
    else { for (const e of sg.eng) if (alive(e) && e.st !== 'dead') e.hp = Math.min(e.max, e.hp + e.max * 0.2); S.fx.push({ k: 'heal', x: sg.eng[0].x, y: sg.eng[0].y, t: 0, txt: '整備' }); }
    if (S.ctl && S.ctl.si === si) S.ctl.cd[k] = CMDCD; else S.acd[si] = CMDCD; return null; };
  function aiCmd(S, si) { const sg = S.sg; if ((S.acd || [0, 0])[si] > 0) return;
    if (si === 1) { const P = sg.lines.flatMap(L => L.P).filter(p => p.hp > 0); if (P.length && P.reduce((a, p) => a + p.hp / p.max, 0) / P.length < 0.5) CT.cmd(S, 1, 'rep');
      else if (S.side[1].f && S.side[1].f !== TK.S.pf && (sg.dbuyN || 0) < 2 && S.men.some(u => u.side === 0 && alive(u) && u.x > sg.lastL.x - 900)) {   /* 電腦守方：敵軍接近才買，每場最多 2 座（物見櫓→大砲），錢要留一倍 */
        const I = BT().dbuyInfo(S), k = ['tower', 'cannon'].find(q => I.gold >= I.price(q) * 2); if (k && I.cd <= 0 && I.n < I.max) BT().buyBld(S, k); } }
    else if (sg.eng.some(e => alive(e) && e.st !== 'dead' && e.hp < e.max * 0.4)) CT.cmd(S, 0, 'eng');
    else if (S.side[0].f && S.side[0].f !== TK.S.pf && !sg.eng.some(e => alive(e) && e.st !== 'dead') && sg.lines.some(L => L.P.every(p => p.hp > 0))) {   /* 電腦攻方：牆完好又沒器具→買（衝車優先）；玩家勢力觀戰時不替玩家花錢 */
      const I = BT().buyInfo(S), k = ['ram', 'catapult', 'ladder'].find(q => I.ks.includes(q) && I.gold >= I.price(q) * 2); if (k && I.cd <= 0 && I.n < I.max) BT().buyEng(S, k); } }
  CT.order = function (S, o) { const c = S.ctl; if (o === 'ret') { BT().retreat(c.si); return; } c.ord = o; c.oid++; c.pick = o === 'focus'; if (o !== 'focus') c.foc = null; c.menu = false; };

  /* ---------- 操作介面 ---------- */
  const L = { keys: [], por: [], menu: null, ml: [] };
  function keyLayout() { const W = G.LW, H = G.LH, cx = W - 62, cy = H - 64, P = (a, r) => [cx + Math.cos(a * Math.PI / 180) * r, cy + Math.sin(a * Math.PI / 180) * r];
    return [{ k: 'j', x: cx, y: cy, r: 30, n: '斬' }, ...[180, 218, 256, 294].map((a, i) => { const [x, y] = P(a, 72); return { k: ['u', 'i', '1', '2'][i], x, y, r: 21, n: '', s: i }; }),
      { k: 'k', x: cx - 136, y: cy + 22, r: 19, n: '閃身' }, { k: 'l', x: cx - 128, y: cy - 30, r: 19, n: '瞬步' }, { k: 'o', x: cx - 104, y: cy - 88, r: 22, n: '奧義', u: 1 }]; }
  const hitC = (p, q) => Math.hypot(p.x - q.x, p.y - q.y) <= q.r + 6, hitR = (p, r) => p.x >= r[0] && p.x <= r[0] + r[2] && p.y >= r[1] && p.y <= r[1] + r[3];
  CT.down = function (p, id) { const S = BT().b; if (!S || !S.ctl || S.done || !TK.UI.V.pnl || TK.UI.V.pnl.k !== 'war') return false; const c = S.ctl;
    for (const q of L.keys) if (hitC(p, q)) { if (c.g) { c.press.add(q.k); if (q.k === 'j') c.hj = id; } return true; }
    for (const q of L.por) if (hitR(p, q.r)) { if (c.swT <= 0 && alive(q.g) && q.g !== c.g) { c.g = q.g; c.swT = SWCD; } return true; }
    if (L.menu && hitR(p, L.menu)) { c.menu = !c.menu; if (!c.menu) c.pane = null; return true; }
    if (c.menu) { for (const q of L.ml) if (hitR(p, q.r)) { c.pane = c.pane === q.pane ? null : q.pane; return true; }
      for (const q of L.tabs) if (hitR(p, q.r)) { q.set(q.k); return true; }
      if (L.pane && hitR(p, L.pane)) { c.pd = { id, y0: p.y, s0: (c.scr || {})[L.vkey] || 0, mv: false, p: { x: p.x, y: p.y }, t0: performance.now() }; return true; } }   /* 面板內：放開才算點，拖曳＝捲動 */
    if (c.pick) { const g = TK.WAR.geo && TK.WAR.geo(); if (g) { const [mx, my] = g.fromS(p.x, p.y); let best = null, bd = 70; for (const e of foesOf(S, { side: c.si }, true).concat(S.sg ? S.sg.lines.flatMap(Ln => Ln.P).filter(q => q.hp > 0) : [])) { const d = Math.hypot(e.x - mx, (e.y - my) * 1.4); if (d < bd) { bd = d; best = e; } }
        if (best) { c.foc = best; c.pick = false; } } return true; }
    if (p.x < G.LW * 0.42 && p.y > 86 && c.g) { c.stick = { id, ox: p.x, oy: p.y, x: p.x, y: p.y }; return true; }
    return false; };
  CT.move = function (p, id) { const S = BT().b; if (!S || !S.ctl) return false; const pd = S.ctl.pd; if (pd && pd.id === id) { const dy = p.y - pd.y0; if (Math.abs(dy) > 6) pd.mv = true; if (pd.mv) { S.ctl.scr = S.ctl.scr || {}; S.ctl.scr[L.vkey] = Math.max(0, Math.min(L.vmax || 0, pd.s0 - dy)); } return true; } const st = S.ctl.stick; if (st && st.id === id) { st.x = p.x; st.y = p.y; return true; } return S.ctl.hj === id; };
  CT.up = function (p, id) { const S = BT().b; if (!S || !S.ctl) return false; const c = S.ctl; let used = false; if (c.pd && c.pd.id === id) { if (!c.pd.mv) { const it = L.items.find(q => hitR(c.pd.p, q.r) && hitR(c.pd.p, L.vp)); if (it) { if (it.key && c.pane === 'yk' && performance.now() - c.pd.t0 > 450) CT.favYk(S, c.si, it.key); else it.tap(); } }   /* 召喚卡長按＝加入／移出常用 */ c.pd = null; return true; } if (c.stick && c.stick.id === id) { c.stick = null; used = true; } if (c.hj === id) { c.hj = null; used = true; } return used; };
  CT.key = function (k) { const S = BT().b; if (!S || !S.ctl || S.done || !S.ctl.g) return false; if ('jui12klo'.includes(k) && k.length === 1) { S.ctl.press.add(k); return true; } return false; };
  /* ---------- 軍略（2B-3c）：基本＝開局就有；研發＝要研發該科技（TK.S.F[f].tech[名]）；勢力＝該家專屬科技。花糧、有冷卻 ---------- */
  const ST = [
    { k: 'geki', n: '激勵', g: '勵', grp: 'b', cost: 200, cd: 45, sb: ['atk', 15] }, { k: 'kenshu', n: '堅守', g: '堅', grp: 'b', cost: 200, cd: 60, sb: ['def', 15] }, { k: 'kyuko', n: '急行', g: '急', grp: 'b', cost: 150, cd: 45, sb: ['spd', 10] },
    { k: 'rain', n: '火矢雨', g: '矢', grp: 't', tech: '火矢雨', cost: 300, cd: 60 }, { k: 'drum', n: '太鼓', g: '鼓', grp: 't', tech: '太鼓', cost: 300, cd: 75, sb: ['aspd', 20] },
    { k: 'aid', n: '狼煙援軍', g: '援', grp: 't', tech: '狼煙援軍', cost: 500, cd: 120 }, { k: 'volley', n: '大筒齊射', g: '砲', grp: 't', tech: '大筒齊射', cost: 600, cd: 90 },
    { k: 'capt', n: '生擒', g: '擒', grp: 't', tech: '生擒', cost: 300, cd: 999 }, { k: 'hyakki', n: '百鬼召喚', g: '鬼', grp: 't', tech: '百鬼召喚', cost: 800, cd: 999 },
    { k: 'kiu', n: '喚雨', g: '雨', grp: 'f', fac: 'kappa', tech: '水軍', cost: 300, cd: 90 }, { k: 'kfire', n: '狐火', g: '狐', grp: 'f', fac: 'kitsune', tech: '狐火幻術', cost: 300, cd: 90 }];
  CT.ST = ST;
  const facOf = (S, si) => S.side[si].f, resOf = (S, si) => { const f = facOf(S, si); return f && TK.S.F[f] ? TK.S.F[f].res : null; };
  const hasTech = (S, si, t) => { const f = facOf(S, si); return !!(f && TK.S.F[f] && TK.S.F[f].tech && TK.S.F[f].tech[t] > 0); };
  const stList = (S, si, grp) => ST.filter(q => q.grp === grp && (q.grp !== 'f' || q.fac === facOf(S, si)));
  /* 軍略冷卻：科技 Lv2 −15%、Lv3 −30%；陰陽術再減 */
  const stCdK = (S, si, q) => { const lv = q.tech ? TK.techLv(facOf(S, si), q.tech) : 1; return (1 - 0.15 * Math.max(0, lv - 1)) * (1 - BT().TVs(S, si, 'stCd')); };
  /* 火攻：炎巨人、火鳥 +；呼雨（敵方）＝無效 */
  const fireK = (S, si) => BT().TVs(S, 1 - si, 'fireImm') ? 0 : 1 + BT().TVs(S, si, 'fireDmg');
  const stCd = (S, si) => (S.scd = S.scd || [{}, {}])[si];
  function centroid(L) { if (!L.length) return null; return [L.reduce((a, u) => a + u.x, 0) / L.length, L.reduce((a, u) => a + u.y, 0) / L.length]; }
  CT.strat = function (S, si, k) { const q = ST.find(z => z.k === k); if (!q) return '沒有這個軍略'; if (q.tech && !hasTech(S, si, q.tech)) return '需研發「' + q.tech + '」';
    const cd = stCd(S, si); if (cd[k] > 0) return '冷卻中'; const R = resOf(S, si); if (!R || (R.food || 0) < q.cost) return '糧不足（需 ' + q.cost + '）';
    const B = BT()._, foes = S.men.concat(S.gen).filter(u => u.side !== si && alive(u)), mine = S.men.concat(S.gen).filter(u => u.side === si && alive(u)), ce = centroid(foes);
    R.food -= q.cost; cd[k] = Math.round(q.cd * FR * stCdK(S, si, q)); const sb = (S.sb = S.sb || [{}, {}])[si];
    if (q.sb) sb[q.sb[0]] = q.sb[1] * FR;
    else if (k === 'rain' && ce) { for (let w = 0; w < 3; w++) for (let j = 0; j < 4; j++) S.shots.push({ x: ce[0] - 300 * (si ? -1 : 1), y: ce[1], tx: ce[0] + (Math.random() - 0.5) * 220, ty: ce[1] + (Math.random() - 0.5) * 120, t: -w * 40 - j * 5, T: 30, k: 1, aoe: 70, tgt: { side: 1 - si, x: ce[0], y: ce[1], hp: 0 }, dmg: 18 * fireK(S, si) }); }   /* 三輪火矢落在敵軍中心 */
    else if (k === 'volley' && ce) { for (let j = 0; j < 3; j++) S.shots.push({ x: ce[0] - 500 * (si ? -1 : 1), y: ce[1], tx: ce[0] + (j - 1) * 90, ty: ce[1] + (Math.random() - 0.5) * 80, t: -j * 18, T: 40, k: 4, aoe: 90, tgt: { side: 1 - si, x: ce[0], y: ce[1], hp: 0 }, dmg: 60 * fireK(S, si) }); }
    else if (k === 'aid' || k === 'hyakki') { const U = S.side[si].U; if (U && U.length) U[0].left += k === 'aid' ? 2 : 3; }   /* 援軍：補 2 隊（百鬼召喚 3 隊）到後援 */
    else if (k === 'capt') S.capt = Object.assign(S.capt || {}, { [si]: 1 });   /* 生擒：戰後俘虜機率提高（接人事系統） */
    else if (k === 'kiu') sb.heal = 30 * FR;
    else if (k === 'kfire' && ce) for (const u of foes) if (!u.gen && Math.hypot(u.x - ce[0], (u.y - ce[1]) * 1.4) < 240) u.frz = 10 * FR;   /* 狐火：敵軍中心一區混亂 10 秒 */
    S.fx.push({ k: 'heal', x: (centroid(mine) || [S.F.x0, 0])[0], y: (centroid(mine) || [0, (S.F.y0 + S.F.y1) / 2])[1], t: 0, txt: q.n }); return null; };
  function stStep(S) { for (const o of S.scd || []) for (const k in o) if (o[k] > 0) o[k]--;
    for (let si = 0; si < 2; si++) { const sb = S.sb && S.sb[si]; if (sb && sb.heal > 0 && sb.heal % (5 * FR) === 0) for (const u of S.men.concat(S.gen)) if (u.side === si && alive(u)) u.hp = Math.min(u.max, u.hp + u.max * 0.05); }
    for (const u of S.men) if (u.frz > 0) { u.frz--; u.mv = 0; if (u.st === 'atk') { u.st = 'walk'; u.t = 0; } } }
  /* 電腦方戰況：主將智力高→穩健；武力高、統率低→死戰；攻城剩 60 秒→攻方死戰；守方兵力剩三成→保全 */
  function aiStance(S, si) { if (S.side[si].f === TK.S.pf || S.t % 60) return; const g = S.gen.find(q => q.side === si && alive(q)), h = g && TK.D.HB[g.n], st = h ? h.s : [60, 60, 60];
    let k = st[2] >= 75 ? 'safe' : st[1] >= 80 && st[0] < 65 ? 'die' : 'safe';
    if (S.sg && si === 0 && S.tmax - S.t < 60 * FR) k = 'die';
    if (S.sg && si === 1 && S.side[1].t0 && BT().remain(1) / S.side[1].t0 < 0.3) k = 'keep';
    CT.stance(S, si, k); }
  const favOf = (S, si) => { const f = S.side[si].f, F = f && TK.S.F[f]; return F ? (F.ykfav = F.ykfav || []) : []; };
  function recYk(S, si, all) { const cnt = {}; for (const u of S.men) if (u.side !== si && alive(u)) cnt[u.k] = (cnt[u.k] || 0) + 1;   /* 推薦：剋制敵方最多的兵種，其次等級高的 */
    const main = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0], beats = TK.D.N.mil.beats || {}, good = y => main && (beats[y.at] || []).includes(main);
    return all.slice().sort((a, b) => (good(b) - good(a)) || (b.t - a.t)).slice(0, 6); }
  function aiYk(S, si) { if (S.t % 90 || !S.sp) return; const all = BT().ykList(S, si); if (!all.length) return; const C = TK.D.N.mil.yk, cnt = (S.ykN || [{}, {}])[si];
    const y = recYk(S, si, all).find(q => S.sp[si] >= BT().ykCost(S, si, q) && (cnt[q.t] || 0) < C.lim[q.t - 1]); if (y) BT().summon(S, si, y); }
  CT.favYk = (S, si, k) => { const L = favOf(S, si), i = L.indexOf(k); if (i >= 0) L.splice(i, 1); else { if (L.length >= 6) L.shift(); L.push(k); } };
  function aiStrat(S, si) { if (S.side[si].f === TK.S.pf || S.t % 120) return;
    if (S.t > 900 && BT().wiOf) { const W = BT().wiOf(S, si).filter(q => !q.used), cnt = s2 => S.men.filter(u => u.side === s2 && alive(u)).length; if (W.length && (cnt(si) < cnt(1 - si) * 1.1 || S.t > 3600)) BT().useItem(S, si, W[0].k); }   /* 電腦：開打 15 秒後，兵力不佔優就用道具 */ const mine = S.men.filter(u => u.side === si && alive(u)); if (mine.length < 4) return;
    if (mine.filter(u => u.st === 'atk').length / mine.length > 0.5) { const R = resOf(S, si), k = ['geki', 'kenshu'].find(q => !(stCd(S, si)[q] > 0)); if (k && R && R.food > 1500) CT.strat(S, si, k); } }   /* 電腦：過半在交戰、糧有餘才用基本軍略 */
  /* 面板：行動、軍略（分頁：基本／研發／勢力）、購買；卡片 3 欄、超過兩列可上下拖曳 */
  function drawPane(S, c, x, K, ink, mr) { const cols = 3, cw = 96, ch = 56, gap = 5, pw = cols * cw + (cols - 1) * gap + 20, ph = (c.pane === 'buy' ? 52 : 58) + 2 * ch + gap + 8, px = mr[0] - pw - 8, py = mr[1], si = c.si;   /* 一次顯示兩列，多的上下拖曳；面板不壓到 8 鍵 */
    if (!K.nine('ui_panel_lacquer', px, py, pw, ph, 0.35)) { x.fillStyle = 'rgba(28,16,12,.92)'; G.rr(px, py, pw, ph, 8); x.fill(); }
    L.pane = [px, py, pw, ph]; const title = { act: '行動方針', strat: '軍略', yk: '召喚妖怪兵', wi: '戰前道具', buy: si === 0 ? '購買攻城器具' : '購買防禦設施' }[c.pane];
    K.h3('ui_title_plate', px + 8, py + 6, pw - 16, 24); G.txt(title, px + pw / 2, py + 18, 12, '#f0d896', 'center', G.FONT_S, 900);
    let items = [], info = '', gold = null, sp = null;
    const tabRow = (T, cur, set, tw) => T.forEach(([k, t], i) => { tw = tw || 66; const r = [px + 12 + i * tw, py + 34, tw - 4, 20], on = cur === k; L.tabs.push({ r, k, set }); if (!K.h3(on ? 'ui_tab_on' : 'ui_tab_off', r[0], r[1], r[2], r[3])) { x.fillStyle = on ? '#c9a45c' : 'rgba(255,255,255,.1)'; G.rr(r[0], r[1], r[2], r[3], 4); x.fill(); }
      G.txt(t, r[0] + r[2] / 2, r[1] + r[3] / 2 + 1, 11, on ? '#3a2412' : '#cdbfa6', 'center', G.FONT_S, 900); });
    if (c.pane === 'act') { c.atab = c.atab || 'all'; tabRow([['all', '全軍'], ['stance', '戰況'], ['squad', '本隊']], c.atab, k => { c.atab = k; });
      if (c.atab === 'all') { const A = [['adv', '前進', '進'], ['hold', '固守', '守'], ['focus', '集中', '集'], ['ret', '全軍撤退', '退']]; if (S.sg) A.push(si === 1 ? [null, '修繕', '修', 'rep'] : [null, '整備', '整', 'eng']);
        items = A.map(([o, n, gl, cm]) => { const cdv = cm ? c.cd[cm] : 0, dis = cm && (!canCmd(S, si, cm) || cdv > 0); return { n, gl, ic: AIC[o || cm], sel: o && c.ord === o, dis, cd: cdv, cost2: cm === 'rep' ? [['icon_wood', repCost(S)], ['icon_stone', repCost(S)]] : null, tap: () => { if (cm) { const w = CT.cmd(S, si, cm); if (w) G.UI && G.UI.toast(w); } else CT.order(S, o); } }; }); if (TK.REIN && !S.ex) { const I = TK.REIN.info(S, si); items.push({ n: '援兵 ' + I.left, gl: '援', dis: !I.ok, tap: () => { const w = TK.REIN.call(S, si); if (w) G.UI && G.UI.toast(w); } }); }   /* 424 */
        if (S.ex) items.push({ n: '兵糧袋 ' + S.ex.bag, gl: '糧', ic: 'icon_food', dis: !S.ex.bag, tap: () => { const w = TK.EXP.bag(S); if (w) G.UI && G.UI.toast(w); } }); }
      else if (c.atab === 'stance') { const cur = (S.stance || [])[si] || 'safe';
        items = [['die', '死戰', '死'], ['safe', '穩健', '穩'], ['keep', '保全', '保']].map(([k, n, gl]) => ({ n, gl, sel: cur === k, tap: () => CT.stance(S, si, k) })); }
      else { const cur = c.sq || 'free'; items = [['follow', '跟隨', '隨'], ['free', '自由', '自'], ['stay', '守此地', '駐']].map(([k, n, gl]) => ({ n, gl, sel: cur === k, dis: !c.g, tap: () => CT.squad(S, k) })); }
      info = ''; }
    else if (c.pane === 'strat') { c.stab = c.stab || 'b'; tabRow([['b', '基本'], ['t', '高階'], ['f', '獨特']], c.stab, k => { c.stab = k; });
      const R = resOf(S, si), cd = stCd(S, si); gold = ['icon_food', R ? R.food || 0 : 0];
      items = stList(S, si, c.stab).map(q => { const lock = q.tech && !hasTech(S, si, q.tech), cdv = cd[q.k] || 0; return { n: q.n, gl: q.g, ic: 'icon_st_' + q.k, lock, dis: lock || cdv > 0 || !R || R.food < q.cost, cd: cdv, cost: ['icon_food', q.cost],  tap: () => { const w = CT.strat(S, si, q.k); if (w) G.UI && G.UI.toast(w); } }; });
      if (!items.length) info = '本家沒有專屬軍略'; }
    else if (c.pane === 'yk') { c.ytab = c.ytab || 'rec'; tabRow([['rec', '推薦'], ['near', '近戰'], ['far', '遠程'], ['sp', '特殊'], ['fav', '常用']], c.ytab, k => { c.ytab = k; }, 58);
      const C = TK.D.N.mil.yk, all = BT().ykList(S, si), fav = favOf(S, si), cnt = (S.ykN || [{}, {}])[si];
      const G3 = { near: ['yari', 'tate', 'musha'], far: ['yumi', 'teppo'], sp: ['nin', 'rei', 'kyo'] }, L0 = c.ytab === 'rec' ? recYk(S, si, all) : c.ytab === 'fav' ? all.filter(y => fav.includes(y.k)) : all.filter(y => G3[c.ytab].includes(y.at));
      sp = Math.floor(S.sp ? S.sp[si] : 0);
      items = L0.map(y => { const cost = BT().ykCost(S, si, y), full = (cnt[y.t] || 0) >= C.lim[y.t - 1]; return { n: y.n, icon: 'yk:' + y.k, tier: y.t, star: fav.includes(y.k), dis: full || sp < cost, spc: cost, poor: sp < cost, at: y.at, key: y.k, tap: () => { const w = BT().summon(S, si, y); if (w) G.UI && G.UI.toast(w); } }; });
      if (!items.length) info = c.ytab === 'fav' ? '長按卡片加入常用' : '尚無可召喚的妖怪兵'; }
    else if (c.pane === 'wi') { const W = BT().wiOf(S, si); items = W.map(q => ({ n: q.d.n, gl: q.d.g, dis: q.used, cost: ['icon_cmd_gunji', q.n], tap: () => { const w = BT().useItem(S, si, q.k); if (w) G.UI && G.UI.toast(w); } })); if (!items.length) info = '這一戰沒有帶道具'; }   /* 戰前道具：每種每戰一次 */
    else { const I = si === 0 ? BT().buyInfo(S) : BT().dbuyInfo(S), left = I.max - I.n; gold = ['icon_gold', I.gold];
      info = I.cd > 0 && left ? '冷卻 ' + Math.ceil(I.cd / 60) + ' 秒' : '本戰可再買 ' + left + ' 次';
      items = I.ks.map(k => { const pr = I.price(k); return { n: I.name(k), icon: k, dis: !left || I.gold < pr || I.cd > 0, poor: I.gold < pr, cost: ['icon_gold', pr], tap: () => { const w = si === 0 ? BT().buyEng(S, k) : BT().buyBld(S, k); if (w) G.UI && G.UI.toast(w); } }; }); }
    const top = c.pane === 'buy' ? py + 52 : py + 58;
    if (c.pane === 'buy') G.txt(info, px + 12, py + 41, 11, '#e8d4a0', 'left', G.FONT_S, 700); else if (info) G.txt(info, px + pw / 2, top + 40, 12, '#cdbfa6', 'center', G.FONT_S, 700);
    if (sp !== null) { G.txt('靈 ' + sp, px + pw - 18, py + 18, 11, '#d8c0ff', 'right', G.FONT_S, 900); }
    if (gold) { K.icon(gold[0], px + pw - 62, c.pane === 'strat' ? py + 44 : py + 41, 15); G.txt(String(gold[1]), px + pw - 12, c.pane === 'strat' ? py + 44 : py + 41, 11, '#ffd27a', 'right', G.FONT_S, 900); }
    const vp = [px + 8, top, pw - 16, py + ph - 6 - top], rows = Math.ceil(items.length / cols), hc = rows * (ch + gap) - gap, mx = Math.max(0, hc - vp[3]), key = c.pane + (c.pane === 'strat' ? c.stab : c.pane === 'act' ? c.atab : c.pane === 'yk' ? c.ytab : '');
    c.scr = c.scr || {}; c.scr[key] = Math.max(0, Math.min(mx, c.scr[key] || 0)); const off = c.scr[key]; L.vp = vp; L.vkey = key; L.vmax = mx;
    x.save(); x.beginPath(); x.rect(vp[0], vp[1], vp[2], vp[3]); x.clip();
    items.forEach((it, i) => { const cx = px + 10 + (i % cols) * (cw + gap), cy = top + Math.floor(i / cols) * (ch + gap) - off, r = [cx, cy, cw, ch]; if (cy + ch < vp[1] || cy > vp[1] + vp[3]) return; L.items.push({ r, tap: it.tap, key: it.key });
      if (!K.nine(it.sel ? 'ui_slot_frame' : 'ui_slot_frame', cx, cy, cw, ch, 0.4)) { x.fillStyle = '#efe6d2'; G.rr(cx, cy, cw, ch, 6); x.fill(); }
      if (it.sel) { x.strokeStyle = '#c0392b'; x.lineWidth = 2.5; G.rr(cx + 2, cy + 2, cw - 4, ch - 4, 5); x.stroke(); }
      if (it.tier > 1) { x.strokeStyle = it.tier === 3 ? '#d8a830' : '#a8b0bc'; x.lineWidth = 2.5; G.rr(cx + 2, cy + 2, cw - 4, ch - 4, 5); x.stroke(); }   /* 精銳＝銀框、強大＝金框 */
      if (it.icon) { const W = TK.WAR; if (W && W.icon) W.icon(it.icon, cx + 22, cy + ch - 9, 34); }
      else if (it.ic && K.icon(it.ic, cx + 25, cy + 28, 36)) { if (it.lock || it.dis) { x.fillStyle = 'rgba(40,30,20,.45)'; x.beginPath(); x.arc(cx + 25, cy + 28, 19, 0, 7); x.fill(); } }
      else { K.fix('ui_crest_disc', cx + 6, cy + 9, 38, 38); x.fillStyle = it.lock ? 'rgba(60,50,40,.85)' : it.sel ? '#9a2a1c' : '#5a2a14'; x.beginPath(); x.arc(cx + 25, cy + 28, 15, 0, 7); x.fill(); G.txt(it.gl, cx + 25, cy + 29, 15, '#f6ecd6', 'center', G.FONT_S, 900); }
      const two = !!((it.cost && !it.lock) || it.cost2 || it.spc), ax = cx + 46, aw = cw - 46 - 6, fs = Math.min(13, Math.floor(aw / Math.max(1, it.n.length)));   /* 名稱在圓章右側區域置中；只有一行時對齊圓章中心 */
      G.txt(it.n, ax + aw / 2, two ? cy + 20 : cy + 29, fs, it.dis && !it.sel ? '#8a7f70' : ink, 'center', G.FONT_S, 900);
      if (it.cost && !it.lock) { const t = String(it.cost[1]), w = 14 + t.length * 6.6; K.icon(it.cost[0], ax + aw / 2 - w / 2 + 6, cy + 39, 12); G.txt(t, ax + aw / 2 + w / 2, cy + 39, 11, it.poor ? '#b8352a' : '#854f0b', 'right', G.FONT_S, 900); }   /* 價格整組置中在名稱下方 */
      else if (it.spc) { const t = String(it.spc), w = 16 + t.length * 6.6, x0 = ax + aw / 2 - w / 2; x.fillStyle = '#7a4ac0'; x.beginPath(); x.arc(x0 + 6, cy + 39, 6, 0, 7); x.fill(); G.txt('靈', x0 + 6, cy + 39.5, 8, '#fff', 'center', G.FONT_S, 900); G.txt(t, x0 + w, cy + 39, 11, it.poor ? '#b8352a' : '#6a3aa8', 'right', G.FONT_S, 900);
        const AT = { yari: '槍', tate: '盾', yumi: '弓', teppo: '砲', nin: '忍', musha: '武', rei: '靈', kyo: '巨' }; x.fillStyle = 'rgba(58,36,18,.85)'; G.rr(cx + 4, cy + 4, 15, 15, 3); x.fill(); G.txt(AT[it.at] || '', cx + 11.5, cy + 12, 10, '#f0d896', 'center', G.FONT_S, 900);   /* 屬性小章 */
        if (it.star) G.txt('★', cx + cw - 9, cy + 10, 10, '#d8a830', 'center', G.FONT_S, 900); }
      else if (it.cost2) { const t = String(it.cost2[0][1]), w = 27 + t.length * 6.6, x0 = ax + aw / 2 - w / 2; it.cost2.forEach(([ic], j) => K.icon(ic, x0 + 6 + j * 13, cy + 39, 12)); G.txt(t, x0 + w, cy + 39, 11, '#854f0b', 'right', G.FONT_S, 900); }   /* 修繕：木、石各 100（圖示＋數字） */
      if (it.lock) { x.fillStyle = 'rgba(40,32,26,.5)'; G.rr(cx + 3, cy + 3, cw - 6, ch - 6, 5); x.fill(); K.icon('ui_slot_lock_icon', cx + 37, cy + 40, 14); }   /* 鎖在家紋圓右下（只用圖示，不寫字） */
      else if (it.dis && !it.sel) { x.fillStyle = 'rgba(60,50,40,.4)'; G.rr(cx + 3, cy + 3, cw - 6, ch - 6, 5); x.fill(); if (it.cd > 0) G.txt(Math.ceil(it.cd / 60) + '″', cx + 25, cy + 29, 13, '#ffe9a8', 'center', G.FONT_S, 900); } });
    x.restore();
    if (mx > 0) { const bh = vp[3] * vp[3] / hc, by = vp[1] + (vp[3] - bh) * off / mx; x.fillStyle = 'rgba(240,216,150,.18)'; G.rr(px + pw - 8, vp[1], 3, vp[3], 2); x.fill(); x.fillStyle = 'rgba(240,216,150,.7)'; G.rr(px + pw - 8, by, 3, bh, 2); x.fill(); } }
  /* 畫：頭像列、軍令、8 鍵、搖桿 */
  CT.draw = function (S) { const c = S.ctl, x = G.ctx, h = TK.UI.h, P = TK.KIT.P, g = c.g; L.keys = keyLayout(); L.por = []; L.ml = [];
    const gs = S.gen.filter(q => q.side === c.si), n = gs.length, sz = 34, x0 = G.LW / 2 - (n * (sz + 6) - 6) / 2, y0 = S.sg ? 44 : 34;
    gs.forEach((q, i) => { const px = x0 + i * (sz + 6); L.por.push({ g: q, r: [px, y0, sz, sz + 6] }); x.save(); x.globalAlpha = alive(q) ? 1 : 0.4; TK.PORT.draw(q.n, px, y0, sz, sz); x.restore();
      x.strokeStyle = q === g ? '#e8c25a' : 'rgba(20,14,10,.8)'; x.lineWidth = q === g ? 2.5 : 1; x.strokeRect(px, y0, sz, sz);
      x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(px, y0 + sz + 1, sz, 3); x.fillStyle = '#7ed06a'; x.fillRect(px, y0 + sz + 1, sz * Math.max(0, q.hp / q.max), 3);
      if (c.swT > 0 && q !== g && alive(q)) { x.fillStyle = 'rgba(10,8,6,.55)'; x.fillRect(px, y0, sz, sz * c.swT / SWCD); } });
    /* 軍令 */
    /* 軍令（2B-3c 重做）：黑金名牌「軍令」→ 展開木牌直列；購器／購設＝左側漆盒面板（器具圖、名稱、金價），冷卻蓋暗、買不了灰掉 */
    /* 軍令（2B-3c 第 2 版）：黑金名牌 → 3 顆木牌（行動／軍略／購買）→ 左側漆盒面板，卡片 3 欄、可上下拖曳捲動 */
    const K = TK.KIT, ink = '#3a2412', mr = L.menu = [G.LW - 92, 40, 86, 30];
    if (!K.h3('ui_title_plate', mr[0], mr[1], mr[2], mr[3])) { x.fillStyle = 'rgba(18,12,10,.8)'; G.rr(mr[0], mr[1], mr[2], mr[3], 5); x.fill(); }
    G.txt('軍令', mr[0] + mr[2] / 2, mr[1] + mr[3] / 2 + 1, 13, c.menu ? '#ffe9a8' : '#f0d896', 'center', G.FONT_S, 900);
    L.pane = null; L.tabs = []; L.items = [];
    if (c.menu) { const tabs = [['act', '行動'], ['strat', '軍略'], ['yk', '召喚']]; if (BT().wiOf && BT().wiOf(S, c.si).length) tabs.push(['wi', '道具']); if (S.sg) tabs.push(['buy', '購買']);
      tabs.forEach(([k, t], i) => { const r = [mr[0] + 4, mr[1] + 34 + i * 30, 78, 26], on = c.pane === k; L.ml.push({ r, pane: k });
        if (!K.h3(on ? 'ui_btn_wood_sel' : 'ui_btn_wood_n', r[0], r[1], r[2], r[3])) { x.fillStyle = on ? 'rgba(150,40,30,.88)' : 'rgba(18,12,10,.78)'; G.rr(r[0], r[1], r[2], r[3], 5); x.fill(); }
        G.txt(t, r[0] + r[2] / 2, r[1] + r[3] / 2 + 1, 12, on ? '#7a1e10' : ink, 'center', G.FONT_S, 900); });
      if (c.pane) drawPane(S, c, x, K, ink, mr); }
    if (c.pick) G.txt('點選要集中攻擊的目標', G.LW / 2, y0 + sz + 22, 12, '#ffd27a', 'center', G.FONT_S, 900);
    if (!g) return;
    /* 搖桿 */
    if (c.stick) { const s = c.stick, dx = s.x - s.ox, dy = s.y - s.oy, m = Math.hypot(dx, dy), k = m > 40 ? 40 / m : 1; x.globalAlpha = 0.28; x.fillStyle = '#fff'; x.beginPath(); x.arc(s.ox, s.oy, 42, 0, 7); x.fill(); x.globalAlpha = 0.6; x.beginPath(); x.arc(s.ox + dx * k, s.oy + dy * k, 18, 0, 7); x.fill(); x.globalAlpha = 1; }
    /* 8 鍵 */
    const GL = skOf(g); for (const q of L.keys) { if (q.s !== undefined) q.n = GL[q.s].n; const cdv = q.s !== undefined ? g.sk[q.s] / (GL[q.s].cd * FR) : q.k === 'k' ? g.dcd / 60 : q.k === 'l' ? g.scd / 240 : 0, rdy = q.u ? g.ub >= 100 : cdv <= 0;
      x.fillStyle = q.k === 'j' ? 'rgba(120,30,24,.82)' : 'rgba(18,12,10,.72)'; x.beginPath(); x.arc(q.x, q.y, q.r, 0, 7); x.fill();
      x.strokeStyle = rdy ? '#e8c25a' : 'rgba(232,194,90,.35)'; x.lineWidth = q.k === 'j' ? 2.5 : 1.5; x.beginPath(); x.arc(q.x, q.y, q.r, 0, 7); x.stroke();
      if (cdv > 0) { x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.moveTo(q.x, q.y); x.arc(q.x, q.y, q.r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cdv); x.closePath(); x.fill(); }
      if (q.u) { x.strokeStyle = '#ffcf5a'; x.lineWidth = 3; x.beginPath(); x.arc(q.x, q.y, q.r - 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, g.ub / 100)); x.stroke(); }
      G.txt(q.n, q.x, q.y + 1, q.k === 'j' ? 16 : q.n.length > 1 ? 10 : 12, rdy ? '#f6ecd6' : '#9a8f80', 'center', G.FONT_S, 900); } };
  CT.on = () => { const S = BT() && BT().b; return !!(S && S.ctl); };
})();
