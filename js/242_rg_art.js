/* ==========================================================================
 * 檔案    : js/242_rg_art.js
 * 版本    : r3.664.0  (2026-12-11)　北歐第四批：洛基飛刀命中炸火＋擊退、毒滴落地毒池擴散＋震飛；三女神疾風龍捲加大＋風葉、梭子貫穿光＋擊退；加姆咬擊加大＋火星；蘇爾特熔岩踩地地裂＋擊退震飛、插劍巨大地裂＋暗場、炎劍橫掃大火弧＋地裂＋擊退、世界之火橘色閃光＋震飛；閃白變暗在非頭目戰演出也能用
 * 舊版    : r3.451.0  (2026-12-01)　圖集被記憶體回收後自動重載（舊參照改畫新圖）；場景必備圖集登記（G11/G12/G13 不回收、進場先載）；小型敵攻擊 75% 折扣拿掉
 * 舊版    : r3.439.0  (2026-12-05)　符文石／本陣：圖頁未載好時改畫備用圖（原本整顆不見）
 * 舊版    : r3.388.0  (2026-12-04)　新增：諸神黃昏美術接入——英靈合戰本陣／符文石／火盆／盾牆／兵種與戰略圖示、火巨人王蘇爾特動作與場地特效
 * 說明    : 一、英靈合戰（235 呼叫）：G.RGART.camp(W)＝本陣三態（完整／受損 50% 以下／摧毀）＋兩側火盆循環＋盾牆（戰略「盾牆」期間）；
 *               G.RGART.stone(s)＝符文石灰／藍／紅三態；G.RGART.ico(key)＝兵種與戰略圖示（a/rg/ico_*.webp）。圖沒載好回傳 false＝235 用原本的程式畫法。
 *               英靈兵改用淨化版 rg_einherjar_*／rg_ulfhednar／rg_valkyrie（enemies.json），狼皮狂戰士半血以下播狂亂連擊。
 *           二、蘇爾特（234 第 5 段，G13）：本體 gd_surtr（2.6 人高）。熔岩池＝熔岩踩地＋熔岩池（生成→循環→冷卻）；第二段＝插劍＋地裂＋冰霜符文安全點；
 *               第三段＝世界之火（蓄力循環 3 秒→釋放）＋三女神金色結界＋天空半邊燃燒；第二段起每 20 秒召喚 2 名火巨人兵（場上最多 4）；
 *               炎劍橫掃第 7 格出火焰劍痕；全程畫面上緣霜邊。原本的預警圈保留（判定不變）。
 * 依賴    : 234_ragnarok（G.RAGNAROK.SU）、235_rg_war、12_anim、221_warnfx、03_actors（_an 專屬動作）
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx, SC = G.SC, H = G.H, A = G.ANIM, HH = () => G.HERO_H, TK = 1000 / 60;
  const FU = 'b_rg_fx'; let fu = null, ask = 0;
  const need = () => SC.id === 'G12' || SC.id === 'G13';
  setInterval(() => { if (fu && fu.freed) { fu = null; ask = 0; }   /* r3.451.0：圖集被記憶體回收 → 重新載入（原本一直拿著空的舊圖，符文石只剩備用畫法） */
    if (fu || ask || !need()) return; ask = 1; Promise.resolve(A.load(FU)).then(() => { fu = A.get(FU); }).catch(() => { ask = 0; }); }, 700);
  const C = n => fu && fu.act[n];
  /* 世界座標畫一格：h＝整格高度（主角身高倍數） */
  function put(n, x, y, h, o) { const c = C(n); if (!c) return false; const fr = o && o.fr || (c.f.length > 1 ? A.frameAt(c, (o && o.ms !== undefined) ? o.ms : G.t * TK) : c.f[0]); if (!fr) return false;
    const im = fu.imgs && fu.imgs[fr[7]]; if (im && !(im.complete && im.naturalWidth)) return false;   /* r3.439.0：圖頁還沒載好 → 回 false 讓 235 先畫備用石頭（原本回 true 卻什麼都沒畫） */
    A.draw(fu, fr, x, y, HH() * SC.depth(y) * h / (c.cell[1] * c.k), !!(o && o.fl), o && o.a !== undefined ? o.a : 1); return true; }
  /* ---------- 圖示 ---------- */
  const IK = { sword: 'einherjar_sword', axe: 'einherjar_axe', twin: 'einherjar_twin', great: 'einherjar_great', ulf: 'ulfhednar', valk: 'valkyrie',
    t_cry: 'war_cry', t_wall: 'shield_wall', t_fury: 'berserker_fury', t_valk: 'valkyrie_descent', t_frost: 'frost_rune', t_raven: 'raven_scouting' };
  const IM = {}; const img = p => { let im = IM[p]; if (!im) { im = IM[p] = new Image(); im.src = p + '?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  function ico(k, x, y, sz, a) { const n = IK[k]; if (!n) return false; const im = img('a/rg/ico_' + n + '.webp'); if (!im) return false; const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * (a === undefined ? 1 : a);
    ctx.save(); ctx.beginPath(); ctx.arc(x + sz / 2, y + sz / 2, sz / 2, 0, 6.283); ctx.clip(); ctx.drawImage(im, x, y, sz, sz); ctx.restore(); ctx.globalAlpha = a0; return true; }
  for (const k in IK) img('a/rg/ico_' + IK[k] + '.webp');
  /* ---------- 本陣、符文石 ---------- */
  function camp(W) { const c = W.camp, r = c.hp / c.hpMax, n = r <= 0 ? 'rg_camp_destroyed' : r < 0.5 ? 'rg_camp_damaged' : 'rg_camp_normal'; if (!C(n)) return false; const d = SC.depth(c.y), k = HH() * d;
    if (G.WARNFX) G.WARNFX.soft(ctx, c.x, c.y, HH() * 2.5, HH() * 0.9, '255,170,80', 0.14);
    put(n, c.x, c.y, 2.4); if (r > 0) for (const s of [-1, 1]) put('rg_brazier', c.x + s * k * 1.85, c.y + k * 0.18, 0.95, { ms: G.t * TK + (s > 0 ? 300 : 0) });
    if (W.buf.wall > W.t) put('rg_shieldwall', c.x + k * 1.5, c.y + k * 0.25, 0.95);
    if (c.fl) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = c.fl / 12; put(n, c.x, c.y, 2.4); ctx.restore(); } return true; }
  function stone(s) { const n = 'rg_rune_' + s.k + '_' + (s.own > 0 ? 'ally' : s.own < 0 ? 'enemy' : 'neutral'); return put(n, s.x, s.y, 1.35); }
  G.RGART = { camp, stone, ico, put, fu: () => fu };
  if (G.MEM && G.MEM.pin) G.MEM.pin(() => need() ? [FU] : []);   /* r3.451.0：G12／G13 必備，不被回收 */

  /* ============================ 蘇爾特 ============================ */
  let st = null;   /* 本場演出狀態 */
  const SU = () => G.RAGNAROK && G.RAGNAROK.SU && G.RAGNAROK.SU();
  const play = (e, n, frames) => { e._an = { n, t0: G.t, u: G.t + frames }; };
  const dur = (e, n) => { const u = G.enemyUnit(e.type), c = u && u.act[n]; return c ? Math.round(A.dur(c) / TK) : 60; };
  const fs0 = G.fxStep; G.fxStep = function () { fs0(); const s = SU(); if (!s || SC.id !== 'G13') { st = null; return; } const e = s.e; if (!e || e.type !== 'gd_surtr') return;
    if (!st || st.e !== e) st = { e, pools: new Set(), crack: null, fire: null, atk: 0, trails: [], sumT: 0, mint: [] };
    try {
      if (e.st === 'dead') return;
      /* 熔岩池：新的一批出現時踩地 */
      const nw = s.lava.filter(l => !st.pools.has(l)); if (nw.length) { nw.forEach(l => st.pools.add(l)); if (!e._an || e._an.u < G.t) { play(e, 'lava_stomp', dur(e, 'lava_stomp')); G.STORY.later(24, () => { if (e.st === 'dead') return; const B = G.BOSS; if (B && B.stompFx) B.stompFx(e.x, e.y, 2.4, ['#ff7a2a', '#ffe0b0', '#2a1004']); const g = G.OLB && G.OLB.GX; if (g && Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < HH() * 2.6) g.blow(e.x, e.y, 2.4, 0.9); }); } }   /* r3.664.0：熔岩踩地＝地裂＋近身擊退震飛 */
      for (const l of st.pools) if (!s.lava.includes(l)) st.pools.delete(l);
      /* 第二段：插劍＋地裂 */
      if (s.cracks && st.crack !== s.cracks) { st.crack = s.cracks; play(e, 'sword_plant', dur(e, 'sword_plant')); G.STORY.later(30, () => { const g = G.OLB && G.OLB.GX; if (!g || e.st === 'dead') return; g.cracks(e.x + e.face * HH() * 0.8, e.y, 5.2, { P: ['#ff7a2a', '#ffe0b0', '#2a1004'], life: 2600 }); g.darken(0.3, 50); g.flash(0.3, '255,170,90'); SC.shake = Math.max(SC.shake || 0, 16); if (Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < HH() * 3.2) g.blow(e.x, e.y, 3.4, 1.4); }); }   /* r3.664.0：插劍＝巨大地裂、近身震飛 */
      /* 第三段：世界之火（蓄力 180 格循環、之後釋放） */
      if (s.fire && st.fire !== s.fire) { st.fire = s.fire; play(e, 'world_fire_charge', 180); }
      if (s.fire && s.fire.t === 180) play(e, 'world_fire', dur(e, 'world_fire'));
      /* 炎劍橫掃：進攻擊第 7 格（600ms）出劍痕 */
      if (e.st === 'atk' && st.atk !== e) { st.atk = e; G.STORY.later(36, () => { if (e.st !== 'dead') { st && st.trails.push({ x: e.x + e.face * HH() * 1.3, y: e.y - HH() * 0.9, fl: e.face < 0, t0: G.t }); const B = G.BOSS; if (B && B.slashFx) B.slashFx(e.x + e.face * HH() * 1.5, e.y - HH() * 0.9, HH() * 3.0, e.face, ['#ff7a2a', '#ffe0b0', '#2a1004'], 'SL2'); if (B && B.crack) B.crack(e.x + e.face * HH() * 2, e.y, 2.2); const dx = (H.x - e.x) * e.face, g = G.OLB && G.OLB.GX; if (g && dx > 0 && dx < HH() * 3.2 && Math.abs(H.y - e.y) < HH() * 0.9) g.blow(e.x, e.y, 3.0, 0.7, [e.face, 0]); } }); }   /* r3.664.0：炎劍橫掃＝大火弧＋地裂＋擊退 */
      if (e.st !== 'atk') st.atk = 0;
      st.trails = st.trails.filter(t => G.t - t.t0 < 30);
      /* 召喚火巨人兵（第二段起） */
      if (s.ph >= 2 && ++st.sumT % 1200 === 600 && !s.fire) { st.mint = st.mint.filter(m => m.st !== 'dead' && G.E.includes(m)); if (st.mint.length < 4) { play(e, 'summon', dur(e, 'summon'));
          G.STORY.later(42, () => { if (e.st === 'dead' || SC.id !== 'G13') return; for (const k of [-1, 1]) { const p = SC.snap(e.x + k * HH() * 1.6, e.y + HH() * 0.3, 'walk', 160) || [e.x + k * 60, e.y]; const m = G.spawnOni(p[0], p[1], 10, e.lv, 'gd_fire_giant'); if (m) { m.ev = 1; st.mint.push(m); } } }); } }
    } catch (x) { console.warn('surtr art', x); } };
  /* 地面層（畫在預警圈下面）：熔岩池、地裂、冰霜符文、結界 */
  const dl0 = G.drawLoot; G.drawLoot = function () { const s = SU(); if (fu && s && SC.id === 'G13') try {
      for (const l of s.lava) { const c = C('fx_lava_pool'); if (!c) break; const life = l.life + 60, tt = l.t + 60; put('fx_lava_pool', l.x, l.y, 0.85, { fr: lavaFrame(c, tt, life) }); }
      if (s.cracks) { const t = s.cracks.t; put('fx_lava_crack', s.e.x, s.e.y + 6, 1.4, { ms: Math.min(t * TK, 790) }); for (const p of s.cracks.safe) put('fx_frost_safe', p[0], p[1], 0.95); }
      if (s.fire) for (const a of Object.values((G.RAGNAROK && G.RAGNAROK.FB && G.RAGNAROK.FB()) ? G.RAGNAROK.FB().al : {})) if (a && G.BOSS.allies.includes(a)) for (const u of a.units) if (u.st !== 'dead') put('fx_norn_barrier', u.x, u.y + 4, 2.7, { a: 0.85 });
    } catch (x) {} return dl0.apply(this, arguments); };
  function lavaFrame(c, tt, life) { const f = c.f, ms = tt * TK, endMs = life * TK, pre = f[0][6] + f[1][6], loop = f[2][6] + f[3][6] + f[4][6] + f[5][6], post = f[6][6] + f[7][6];
    let m; if (ms < pre) m = ms; else if (ms > endMs - post) m = pre + loop + Math.min(post - 1, ms - (endMs - post)); else m = pre + ((ms - pre) % loop); let a = 0; for (const q of f) { a += q[6]; if (m < a) return q; } return f[7]; }
  /* 畫面層：霜邊、半邊燃燒的天空、世界之火；劍痕 */
  const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); const s = SU(); if (!fu || !s || SC.id !== 'G13') return r;
    try { for (const t of (st && st.trails) || []) put('fx_flame_sword_trail', t.x, t.y, 1.5, { ms: (G.t - t.t0) * TK, fl: t.fl });
      const V = SC.view(), x0 = SC.cam.x - V.vw / 2, y0 = SC.cam.y - V.vh / 2, scr = (n, x, y, w, a, ms) => { const c = C(n); if (!c) return; const fr = A.frameAt(c, ms !== undefined ? ms : G.t * TK); ctx.save(); ctx.globalAlpha = a; A.draw(fu, fr, x, y, w / (c.cell[0] * c.k), false, 1); ctx.restore(); };
      scr('fx_fimbul_frost', SC.cam.x, y0 + V.vw * 0.125, V.vw, 0.55);
      if (s.ph >= 3) scr('fx_sky_fire', SC.cam.x, y0 + V.vw * 0.25, V.vw, 0.7);
      if (s.fire) { const t = s.fire.t, a = t < 180 ? 0.25 + 0.6 * t / 180 : Math.max(0, 1 - (t - 180) / 40); const w = Math.max(V.vw, V.vh); scr('fx_world_fire', SC.cam.x, SC.cam.y, w, a); }
    } catch (x) {} return r; };
})();
