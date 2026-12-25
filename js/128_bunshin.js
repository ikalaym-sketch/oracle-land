/* ==========================================================================
 * 神諭之地 重製版 — 128_bunshin.js
 * Version : r3.848.0  (2026-12-26)　身法改 8 系 27 招、身法天賦 7 項重做、劍聖判定補上；第一章加 5 種小型怪與等級調整；33 段任務開場；修幻步三閃飛到地圖邊、招式衝出邊界、合戰大將不下令
 * 舊版    : r3.721.0  (2026-12-13)　身法第二批：閃身完美後 0.6 秒按普攻＝貼身反擊 ×1.8、瞬步點按停在敵後並回望／按住全距離、後跳背對敵人跳開＋往後推長跳＋落地前預按出手、分身本體直退上下由搖桿決定＋兩影分左右＋自然消失不爆
 * 舊版    : r3.249.0  (2026-11-28)　r3.249.0：選了斯特恩／蒙特外觀時，分身／剪影也用該外觀
 * 舊版    : r3.101.0  (2026-11-26)
 * 變更    : r3.101.0 新增。身法「分身」（所有武器）。
 *           ・後跳：每次距離 1.0～1.6 倍、往後上或後下隨機偏移（不會每次落在同一點）。
 *           ・落地時留下 2 個分身：一個在落點上方約一個人高、一個在下方約一個人高，左右也錯開（不排成直線）。
 *           ・分身存在 3 秒，敵人會優先攻擊分身；分身被打 1 下或時間到就爆開（80% 範圍傷害）。冷卻 8 秒。
 *           ・效能：分身只存在 G.NPC 排序清單（跟角色一起依 y 排序繪製），沒有額外迴圈；敵人選目標沿用夥伴 targetOf。
 * 依賴    : 03_actors（身法：wp.BD／startAct／H.lastBody）、13_weapons（body 清單）、16_growth（onDodge）、49_party（targetOf／hurt）、58_forge（G.DECOY）。
 * ========================================================================== */
'use strict';
(function () {
  const W = G.WPN, H = G.H, SC = G.SC, GR = G.GROW, PY = G.PARTY, A = G.ANIM, HH = () => G.HERO_H, S = y => SC.depth(y); if (!W || !GR) return;
  const CL = [];   // CL：場上的分身
  const rm = c => { const i = CL.indexOf(c); if (i >= 0) CL.splice(i, 1); G.NPC = G.NPC.filter(n => n !== c); };
  function puff(c) { const k = HH() * S(c.y); if (G.AFX) G.AFX.play('b_kyubi', 'kyubi_clone_smoke', { x: c.x, y: c.y + 0.1 * k, size: 1.7 * k, anc: 'b', tpf: 4, a: 0.9 }); G.FX.push({ k: 'dust', x: c.x, y: c.y, t: 0, life: 20 }); }
  function kill(c) { if (CL.indexOf(c) < 0) return; rm(c); puff(c); }   /* r3.848.0：分身被打到只化成煙，不再爆炸 */
  const clear = smoke => { for (const c of CL.slice()) { rm(c); if (smoke) puff(c); } };
  /* 幻象（342）：在這些位置留下分身，姿勢＝主角此刻的樣子 */
  function put(pts, life) { clear(); for (const [x, y, f] of pts) { const c = { bunshin: 1, st: 'decoy', x, y, face: f || H.face, t: 0, life, u: W.unit && W.unit() && W.unit().key, fr: G.heroFrame && G.heroFrame(), hp: 1, hpMax: 1, sk: G.SKIN2 && G.SKIN2.pose() }; CL.push(c); G.NPC.push(c); } }
  const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments); for (const c of CL.slice()) if (++c.t >= c.life) rm(c); return r; };
  /* 敵人優先打分身 */
  if (G.DECOY) { const dc0 = G.DECOY; G.DECOY = () => dc0() || CL[0] || null; } else G.DECOY = () => CL[0] || null;
  if (PY && PY.targetOf) { const tg0 = PY.targetOf.bind(PY); PY.targetOf = e => { let b = null, bd = 300; for (const c of CL) { const d = Math.hypot(e.x - c.x, e.y - c.y); if (d < bd) { bd = d; b = c; } } return b || tg0(e); };
    const hu0 = PY.hurt.bind(PY); PY.hurt = function (P, ...r) { if (P && P.bunshin) { kill(P); return true; } return hu0(P, ...r); }; }
  /* 畫分身：主角落地姿勢的半透明殘影（淡青） */
  const dN = G.drawNpc; G.drawNpc = function (n) { if (!n.bunshin) return dN.apply(this, arguments); const u = n.sk ? n.sk.u : n.u && A.get(n.u); if (!u || !n.fr) return;
    const s = S(n.y), k = Math.min(1, n.t / 4) * Math.min(1, (n.life - n.t) / 14) * 1.55, ctx = G.ctx;   /* r3.848.0：幻象的分身看起來跟本尊一樣清楚，最後才淡掉 */
    ctx.save(); ctx.fillStyle = 'rgba(20,14,8,.18)'; ctx.beginPath(); ctx.ellipse(n.x, n.y, HH() * s * 0.22, HH() * s * 0.06, 0, 0, 6.283); ctx.fill(); ctx.restore();
    if (n.sk) { A.draw(u, n.sk.fr, n.x, n.y, HH() * s * n.sk.k, n.face < 0, 0.55 * k); return; } A.draw(u, n.fr, n.x, n.y, HH() * s * W.actK(H.act && H.act.name) / (u.refH || 130), n.face < 0, 0.55 * k); };
  /* 換地圖清空 */
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { CL.length = 0; return en0(id); };
  G.BUNSHIN = { CL, put, clear };
})();
