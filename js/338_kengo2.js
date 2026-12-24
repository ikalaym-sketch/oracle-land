/* ==========================================================================
 * 檔案    : js/338_kengo2.js
 * 版本    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.749.0  (2026-12-14)　東郷蜻蛉蓄力光改用須佐之男蓄劍素材
 * 舊版    : r3.706.0  (2026-12-12)　新增：道場第四批（二）——東郷重位、柳生石舟齋、佐佐木小次郎、宮本武藏、上泉信綱（故事、決鬥、招式演出、再戰）
 * 說明    : 一、沿用 336 的劍豪框架（G.KENGO.U 工具、霸體、踉蹌、跪地、單挑、再戰、傳聞與遭遇）；本檔只放五位的招式、故事與台詞。
 *           二、招式
 *               ・東郷重位（示現流）：蜻蛉架勢大吼蓄力（霸體、地面震動）→ 雲耀直劈（縱向光柱＋大地裂＋停格）；連續劈打三段往前壓；不架擋，被打就更兇地往前砍；半血以下雲耀連兩次。
 *               ・柳生石舟齋（新陰流・無刀）：無刀取架勢（被打中＝空手夾刀、奪刀摔出，打斷主角）、轉身繞到側面斬、穩重三段。
 *               ・佐佐木小次郎（巖流・物干竿）：長刀連擊（攻擊距離比別人長）、燕返（斬下再斬上兩段）、長距離突刺（直線預兆）、拉開距離後突刺。
 *               ・宮本武藏（二天一流）：二刀連擊（每段兩道刀光）、二刀交叉斬（X 字光）、五連斬突進、擲短刀（飛刀旋轉）後貼近交叉斬；會故意停下來拖時間再突然爆發。
 *               ・上泉信綱（新陰流・轉）：袋竹刀三段（金色柔光）、轉（看穿你的招，閃到你身後反擊）、活人劍架勢（被打中＝反斬；沒被打＝繞到你身後）。
 *           三、故事地圖（章節主題和原稿不同的，用該章最接近的地圖，台詞跟著改）
 *               東郷重位：炭火共灶街（鬼族的街）→ 五職輪值坡（黃泉兵夜襲）
 *               柳生石舟齋：雲上參道（參道旁的村子被山賊佔了）→ 卸扣回身坡（不殺）
 *               佐佐木小次郎：雨廊布街（夜裡押貨的保鏢）→ 月下船渡（決鬥）
 *               宮本武藏：山路宿場（吉岡一門）→ 浮網歸帆灣（第 2 章海邊＝巖流島的沙灘）；要先打贏小次郎
 *               上泉信綱：玄武館（來訪；打贏過石舟齋會多一場石舟齋對信綱）
 * 依賴    : 336_kengo（G.KENGO）、332_dojo（心得 unyo／datto／tsubame／niten／katsujin）
 * ========================================================================== */
'use strict';
(function () {
  const KD = G.KENGO, H = G.H, SC = G.SC; if (!KD || !KD.U) return;
  const U = KD.U, { play, faceHero, dashIn, sideStep, backStep, guardThen, arc, beam, ring, lane, ghost, spark, dust, crack, slashMark, V, bubble, front, hurt, near, K, rnd, sgn, fx, npc, clearNpc, waves, dlg, say, nar, 蒼, act, TK } = U;
  const VX = () => G.VX || {};
  const ADD = { togo: ['東郷重位', '重位', 'unyo', 0.9625], sekishusai: ['柳生石舟齋', '石舟齋', 'datto', 0.975], kojiro: ['佐佐木小次郎', '小次郎', 'tsubame', 1], musashi: ['宮本武藏', '武藏', 'niten', 1], nobutsuna: ['上泉信綱', '信綱', 'katsujin', 0.975] };
  for (const k in ADD) { const [n, sh, kg, r] = ADD[k]; KD.NAME[k] = n; KD.SHORT[k] = sh; KD.KGID[k] = kg; KD.RAT[k] = r; KD.NPCK[k] = 'n_kg_' + k; KD.regFoe(k); }
  const M = KD.M, C = { togo: '255,150,90', seki: '235,240,255', koji: '220,200,255', musa: '255,225,190', nobu: '255,235,170' };
  const flash = n => { if (VX().flash) VX().flash(n || 1); };
  const vbeam = (e, col, h) => { const x = e.x + e.face * K(e.y) * 0.8; beam(x, e.y - K(e.y) * (h || 1.4), x, e.y, 6, col, 18); };

  /* ---------- 東郷重位：示現流 ---------- */
  M.togo = { spd: 2.0, keep: 1.8, lowSpd: 1.1, line: ['喝啊啊啊——！', '……', '一刀。'],
    think(e) { const d = near(e) / K(e.y), low = e.hp < e.hpMax * 0.5;
      if (d > 3) return Math.random() < 0.5 ? dashIn(e, () => this.kakari(e), 1.2) : this.tonbo(e, low);
      const r = Math.random(); if (r < 0.4) return this.tonbo(e, low); if (r < 0.75) return d > 1.8 ? dashIn(e, () => this.kakari(e), 1.1) : this.kakari(e); return this.combo(e); },
    combo(e) { faceHero(e); play(e, 'atk1', { ak: 1.1, mv: [[60, 300, 0.45]], hits: [{ r: 1.6, m: 1.0, fx: e => arc(e, 1.5, C.togo, { a0: -2.0, a1: 0.6, sq: 0.8 }) }], cut: 450,
      end: e => play(e, 'atk2', { ak: 1.1, mv: [[60, 300, 0.4]], hits: [{ r: 1.65, m: 1.1, kb: 1.5, fx: e => { arc(e, 1.6, C.togo, { a0: -2.1, a1: 0.7, sq: 0.85 }); SC.shake = 3; } }] }) }); },
    kakari(e) { faceHero(e); play(e, 'kakari', { armor: 1, mv: [[100, 1200, 1.9, 0, 1]], hits: [0, 1, 2].map(i => ({ r: 1.6, m: i < 2 ? 0.8 : 1.3, kb: i < 2 ? 0.6 : 2.5, fx: e => { arc(e, 1.5 + i * 0.1, C.togo, { a0: -2.1, a1: 0.7, sq: 0.85, life: 10 }); SC.shake = 2 + i * 2; if (i === 2) crack(e.x + e.face * K(e.y) * 0.8, e.y, 1.0); } })) }); },
    tonbo(e, low, again) { faceHero(e); const hold = (low ? 500 : rnd(750, 1100)) / (e.sp || 1), n = Math.round(hold / TK); bubble(e, '喝啊啊啊——！'); const nw = V(e, 'unyoPre', { life: n });
      if (!nw && G.AFX) G.AFX.play('b_susanoo', 'fx_sword_charge', { at: () => [e.x, e.y], size: K(e.y) * 2.2, by: 'h', anc: 'b', add: 1, tint: '255,190,120', tpf: 4, loop: Math.max(1, Math.round(n / 16)) }); for (let i = 0; i < n; i += 10) G.STORY.later(i, () => { SC.shake = Math.max(SC.shake || 0, 2); });
      if (!nw) ring(e.x, e.y, 0.3, 2.2, '255,150,90', n, 3); lane(e, 2.4, 1.0, n, '255,90,40');
      play(e, 'tonbo', { armor: 1, ms: hold, cut: hold, end: e => this.unpyo(e, low && !again) }); },
    unpyo(e, twice) { faceHero(e); play(e, 'unpyo', { armor: 1, mv: [[120, 420, 1.5, 0, 1]], hits: [{ r: 2.1, m: 2.8, kb: 3, brk: 1, fx: e => { if (!V(e, 'unyo', { x: e.x + e.face * K(e.y) * 0.8, y: e.y })) { vbeam(e, '255,170,120', 1.6); crack(e.x + e.face * K(e.y) * 0.8, e.y, 1.9); dust(e.x + e.face * K(e.y), e.y, 8); } SC.shake = 9; G.hitstop = Math.max(G.hitstop || 0, 7); flash(2); } }],
      end: e => { if (twice) this.tonbo(e, true, true); } }); },
    react(e) { if (H.act && !e.ka && front(e, 1.9) && Math.random() < 0.4) { this.kakari(e); return true; } return false; } };

  /* ---------- 柳生石舟齋：無刀 ---------- */
  M.sekishusai = { spd: 1.8, keep: 1.7, line: ['看清楚，刀是從哪裡來的。', '刀太重了。拿著累，就放下吧。', '……'],
    think(e) { const d = near(e) / K(e.y); if (d > 3) return dashIn(e, () => this.combo(e), 1.3);
      const r = Math.random(); if (r < 0.35) return this.combo(e); if (r < 0.6) return this.tenkan(e); if (r < 0.85) return this.stance(e, 1200); return sideStep(e); },
    combo(e) { faceHero(e); play(e, 'atk1', { mv: [[80, 300, 0.3]], hits: [{ r: 1.55, m: 1.0, fx: e => arc(e, 1.4, C.seki, { a0: -1.4, a1: 1.0 }) }], cut: 500,
      end: e => play(e, 'atk2', { mv: [[60, 300, 0.3]], hits: [{ r: 1.6, m: 1.05, fx: e => arc(e, 1.45, C.seki, { a0: 1.3, a1: -1.0, rot: 0.25 }) }], cut: 520,
        end: e => play(e, 'atk3', { mv: [[200, 500, 0.4]], hits: [{ r: 1.8, m: 1.3, kb: 2, fx: e => { arc(e, 1.7, C.seki, { a0: -1.7, a1: 1.5, sq: 0.4, life: 14 }); SC.shake = 3; } }] }) }) }); },
    stance(e, ms) { faceHero(e); e.waitT = G.t + Math.round(ms / TK / (e.sp || 1)); bubble(e, '……'); ring(e.x, e.y, 0.3, 1.6, '235,240,255', 30, 2); play(e, 'guard', { loop: 1, armor: 1, ms: 500, cut: 99999 }); e.ka.cut = 99999; },
    waitStep(e) { if (e.waitT && G.t >= e.waitT) { e.waitT = 0; e.ka = null; this.tenkan(e); } },
    onWait(e) { e.waitT = 0; faceHero(e); bubble(e, '刀太重了。'); G.slowT = Math.max(G.slowT || 0, 24); flash(1);
      play(e, 'muto', { armor: 1, hits: [{ r: 1.6, m: 0.9, brk: 1, fx: e => { if (!(front(e, 1.6) && V(e, 'mutoGrab', { x: H.x, y: H.y }))) spark(e.x + e.face * K(e.y) * 0.4, e.y, 16); G.hitstop = 6; } }, { r: 1.8, m: 1.6, kb: 4, brk: 1, fx: e => { if (!V(e, 'mutoThr', { x: e.x + e.face * K(e.y) * 1.1, y: e.y })) { arc(e, 1.6, '255,255,255', { a0: 1.5, a1: -1.6, sq: 0.6 }); dust(H.x, H.y, 6); } SC.shake = 5; } }] }); },
    tenkan(e) { faceHero(e); const side = (Math.random() < 0.5 ? -1 : 1) * K(e.y) * 0.8; play(e, 'tenkan', { armor: 1, mv: [[0, 450, 0.9, side, 1]], hits: [{ r: 1.7, back: 0.8, m: 1.4, kb: 2, fx: e => { faceHero(e); arc(e, 1.6, C.seki, { a0: -1.8, a1: 1.3, sq: 0.45 }); } }] }); },
    react(e) { if (H.act && !e.ka && front(e, 1.7) && Math.random() < 0.45) { this.stance(e, 400); return true; } return false; } };

  /* ---------- 佐佐木小次郎：燕返 ---------- */
  M.kojiro = { spd: 2.6, keep: 2.3, lowSpd: 1.1, line: ['燕返！', '燕子飛下來，再飛上去。', '你太慢了。'],
    think(e) { const d = near(e) / K(e.y);
      if (d > 3) return Math.random() < 0.55 ? this.thrust(e) : dashIn(e, () => this.combo(e), 1.8);
      const r = Math.random(); if (r < 0.4) return d > 2.4 ? dashIn(e, () => this.combo(e), 1.8) : this.combo(e); if (r < 0.65) return d > 2.4 ? dashIn(e, () => this.tsubame(e), 1.8) : this.tsubame(e);
      if (r < 0.85) return backStep(e, 1.3, () => this.thrust(e)); return sideStep(e); },
    combo(e) { faceHero(e); play(e, 'atk1', { ak: 1.15, mv: [[60, 300, 0.4]], hits: [{ r: 2.2, m: 0.95, fx: e => arc(e, 1.9, C.koji, { a0: -1.5, a1: 1.0, ox: 0.6 }) }], cut: 440,
      end: e => play(e, 'atk2', { ak: 1.15, mv: [[60, 300, 0.35]], hits: [{ r: 2.2, m: 1.0, fx: e => arc(e, 1.9, C.koji, { a0: 1.3, a1: -1.1, rot: 0.25, ox: 0.6 }) }], cut: 450,
        end: e => play(e, 'atk3', { ak: 1.1, mv: [[200, 500, 0.5, 0, 1]], hits: [{ r: 2.4, m: 1.25, kb: 2, fx: e => { arc(e, 2.1, C.koji, { a0: -1.8, a1: 1.4, sq: 0.38, life: 14, ox: 0.6 }); SC.shake = 3; } }], end: e => Math.random() < 0.5 ? this.tsubame(e) : null }) }) }); },
    tsubame(e) { faceHero(e); bubble(e, '燕返！'); play(e, 'tsubame', { armor: 1, mv: [[100, 400, 0.6, 0, 1]],
      hits: [{ r: 2.3, m: 1.2, fx: e => V(e, 'dn') || arc(e, 2.0, C.koji, { a0: -2.0, a1: 0.8, sq: 0.7, ox: 0.6 }) }, { r: 2.3, m: 1.6, kb: 2.6, brk: 1, fx: e => { if (!V(e, 'up')) arc(e, 2.1, '255,255,255', { a0: 0.9, a1: -2.1, sq: 0.7, ox: 0.6, life: 15 }); G.hitstop = Math.max(G.hitstop || 0, 5); flash(1); } }] }); },
    thrust(e) { faceHero(e); const tl = Math.round(350 / TK / (e.sp || 1)); lane(e, 3.4, 0.7, tl, '200,170,255');
      play(e, 'idle', { ms: 350, cut: 350, armor: 1, end: e => play(e, 'long_thrust', { armor: 1, mv: [[250, 600, 2.2, 0, 1]], hits: [{ r: 2.7, m: 1.8, kb: 2, fx: e => { const y = e.y - K(e.y) * 0.55; beam(e.x, y, e.x + e.face * K(e.y) * 2.8, y, 4, C.koji, 14); } }] }) }); },
    react(e) { if (H.act && !e.ka && front(e, 2.0) && Math.random() < 0.3) { backStep(e, 1.2, () => this.tsubame(e)); return true; } return false; } };

  /* ---------- 宮本武藏：二天一流 ---------- */
  const KP = [], img = new Image(); img.src = 'a/p/kg_fx_short_blade.webp?v=' + (G.VER || 1);
  M.musashi = { spd: 2.4, keep: 2.0, lowSpd: 1.1, line: ['這邊。', '……還有這邊。', '我用兩把刀。'],
    think(e) { const d = near(e) / K(e.y), r = Math.random();
      if (d > 3) return r < 0.4 ? this.throwBlade(e) : r < 0.7 ? this.rush(e) : dashIn(e, () => this.combo(e), 1.2);
      if (r < 0.15) return this.stall(e); if (r < 0.5) return this.combo(e); if (r < 0.7) return dashIn(e, () => this.cross(e), 1.1); if (r < 0.85) return backStep(e, 1.4, () => this.throwBlade(e)); return sideStep(e, () => this.combo(e)); },
    dual(e, a0, a1, big) { arc(e, 1.45, C.musa, { a0, a1 }); arc(e, 1.25, '255,250,235', { a0: -a1, a1: -a0, cy: 0.45, rot: 0.3, p: 'silver' }); if (big) SC.shake = 3; },
    combo(e) { faceHero(e); play(e, 'atk1', { ak: 1.2, mv: [[60, 300, 0.45]], hits: [{ r: 1.6, m: 0.9, fx: e => this.dual(e, -1.5, 0.9) }], cut: 420,
      end: e => play(e, 'atk2', { ak: 1.2, mv: [[60, 300, 0.4]], hits: [{ r: 1.6, m: 0.95, fx: e => this.dual(e, 1.2, -1.0) }], cut: 430,
        end: e => play(e, 'atk3', { ak: 1.1, mv: [[200, 500, 0.5, 0, 1]], hits: [{ r: 1.8, m: 1.25, kb: 2, fx: e => this.dual(e, -1.8, 1.4, 1) }], end: e => Math.random() < 0.4 ? this.cross(e) : null }) }) }); },
    cross(e) { faceHero(e); play(e, 'nito_x', { armor: 1, mv: [[150, 450, 0.6, 0, 1]], hits: [{ r: 1.9, m: 2.0, kb: 2.5, brk: 1, fx: e => { const x = e.x + e.face * K(e.y) * 0.9, y = e.y - K(e.y) * 0.6, L = K(e.y) * 0.75;
      if (!V(e, 'niX')) { beam(x - L, y - L, x + L, y + L, 5, C.musa, 16); beam(x - L, y + L, x + L, y - L, 5, C.musa, 16, 3); } G.hitstop = Math.max(G.hitstop || 0, 6); SC.shake = 5; flash(1); } }] }); },
    rush(e) { faceHero(e); lane(e, 3.2, 0.9, 22, '255,200,140'); play(e, 'nito_rush', { armor: 1, mv: [[150, 1250, 3.0, 0, 1]],
      hits: [0, 1, 2, 3, 4].map(i => ({ r: 1.5, back: 0.5, m: i < 4 ? 0.6 : 1.3, kb: i < 4 ? 0.3 : 3, fx: e => { this.dual(e, i % 2 ? 1.2 : -1.4, i % 2 ? -1.0 : 1.0, i === 4); } })) }); },
    throwBlade(e) { faceHero(e); bubble(e, '……'); play(e, 'throw', { hits: [{ r: 0, m: 0, fx: e => { KP.push({ e, x0: e.x + e.face * K(e.y) * 0.5, y: e.y, f: e.face, t0: G.t, hit: 0 }); } }], end: e => dashIn(e, () => this.cross(e), 1.1) }); },
    stall(e) { faceHero(e); bubble(e, '……'); play(e, 'talk', { ms: 800, cut: 800, end: e => this.rush(e) }); },
    react(e) { if (H.act && !e.ka && front(e, 1.6) && Math.random() < 0.3) { guardThen(e, 320, e => { faceHero(e); play(e, 'counter', { ak: 1.15, hits: [{ r: 1.7, m: 1.5, kb: 2, fx: e => this.dual(e, 1.4, -1.2, 1) }] }); }); return true; } return false; } };
  /* 飛刀：每格移動、碰到主角就打 */
  const KSP = 10;
  (function hkS() { if (!G.step) return setTimeout(hkS, 80); const s0 = G.step; G.step = function () { const r = s0.apply(this, arguments); if (!KP.length || G.mode !== 'play' || G.DLG.active()) return r;
    for (let i = KP.length - 1; i >= 0; i--) { const p = KP[i], t = G.t - p.t0, x = p.x0 + p.f * KSP * t; if (t > 70 || !KD.on) { KP.splice(i, 1); continue; }
      if (!p.hit && Math.abs(H.x - x) < K(p.y) * 0.35 && Math.abs(H.y - p.y) < K(p.y) * 0.6) { p.hit = 1; if (G.hurtHero(Math.round(p.e.atk * 1.2), x)) { spark(H.x, H.y, 10); H.act = null; } KP.splice(i, 1); } } return r; }; })();
  (function hkDraw() { if (!G.drawLoot) return setTimeout(hkDraw, 80); const d0 = G.drawLoot; G.drawLoot = function () { const r = d0.apply(this, arguments); if (!KP.length || !img.complete) return r;
    try { const c = G.ctx; for (const p of KP) { const t = G.t - p.t0, x = p.x0 + p.f * KSP * t, y = p.y - K(p.y) * 0.55, fr = Math.floor(t / 3) % 8, sz = K(p.y) * 0.8; c.save(); c.translate(x, y); if (p.f < 0) c.scale(-1, 1);
      c.globalAlpha = 0.35; c.drawImage(img, (fr % 4) * 128, Math.floor(fr / 4) * 128, 128, 128, -sz / 2 - p.f * 10, -sz / 2, sz, sz); c.globalAlpha = 1; c.drawImage(img, (fr % 4) * 128, Math.floor(fr / 4) * 128, 128, 128, -sz / 2, -sz / 2, sz, sz); c.restore(); } } catch (x) {} return r; }; })();

  /* ---------- 上泉信綱：轉 ---------- */
  M.nobutsuna = { spd: 2.0, keep: 2.0, line: ['轉。', '不要只看我的刀。', '劍，是用來讓人活下去的。'],
    think(e) { const d = near(e) / K(e.y); if (d > 3) return dashIn(e, () => this.combo(e), 1.2);
      const r = Math.random(); if (r < 0.4) return this.combo(e); if (r < 0.65) return this.stance(e, 'katsujin', 900); if (r < 0.85) return this.turn(e); return sideStep(e); },
    combo(e) { faceHero(e); play(e, 'atk1', { ak: 1.1, mv: [[60, 300, 0.35]], hits: [{ r: 1.6, m: 0.95, fx: e => arc(e, 1.45, C.nobu, { a0: -1.4, a1: 1.0 }) }], cut: 460,
      end: e => play(e, 'atk2', { ak: 1.1, mv: [[60, 300, 0.35]], hits: [{ r: 1.65, m: 1.0, fx: e => arc(e, 1.5, C.nobu, { a0: 1.3, a1: -1.0, rot: 0.25 }) }], cut: 470,
        end: e => play(e, 'atk3', { mv: [[200, 500, 0.45]], hits: [{ r: 1.8, m: 1.3, kb: 2, fx: e => { arc(e, 1.75, C.nobu, { a0: -1.7, a1: 1.5, sq: 0.4, life: 14 }); SC.shake = 3; } }] }) }) }); },
    stance(e, kind, ms) { faceHero(e); e.stance = kind; e.waitT = G.t + Math.round(ms / TK / (e.sp || 1)); bubble(e, kind === 'katsujin' ? '……' : '轉。'); if (!V(e, 'tenSt', { life: e.waitT - G.t })) ring(e.x, e.y, 0.3, 1.8, '255,235,170', 36, 2); play(e, 'guard', { loop: 1, armor: 1, ms: 500, cut: 99999 }); e.ka.cut = 99999; },
    waitStep(e) { if (e.waitT && G.t >= e.waitT) { e.waitT = 0; e.ka = null; this.turn(e); } },
    onWait(e) { e.waitT = 0; if (e.stance === 'katsujin') { faceHero(e); bubble(e, '劍，是用來讓人活下去的。'); G.slowT = Math.max(G.slowT || 0, 24); flash(1);
        play(e, 'katsujin', { armor: 1, hits: [{ r: 1.9, m: 2.2, kb: 3, brk: 1, fx: e => { if (front(e, 1.9)) V(e, 'tenCtr', { x: H.x, y: H.y }); arc(e, 1.8, '255,245,210', { a0: -1.8, a1: 1.5, sq: 0.45, life: 16 }); ring(e.x, e.y, 0.2, 2.4, '255,230,150', 24, 4); G.hitstop = 6; } }] }); }
      else this.turn(e, 1); },
    turn(e, fast) { /* 轉：閃到主角身後再斬 */ ghost(e, 16); const bx = H.x - (H.face || 1) * K(H.y) * 1.0, q = (SC.snap && SC.snap(bx, H.y + 4, 'walk', 120)) || null; if (q && SC.walkable(q[0], q[1])) { for (let i = 0; i < 3; i++) G.STORY.later(i * 2, () => ghost(e, 12)); e.x = q[0]; e.y = q[1]; }
      faceHero(e); if (fast) bubble(e, '轉。'); play(e, 'marobashi', { armor: 1, ak: fast ? 1.2 : 1, hits: [{ r: 1.8, back: 0.6, m: 1.6, kb: 2, fx: e => { faceHero(e); arc(e, 1.7, C.nobu, { a0: 1.6, a1: -1.4, sq: 0.5 }); G.hitstop = 4; } }] }); },
    react(e) { if (H.act && !e.ka && front(e, 1.8) && Math.random() < 0.45) { this.stance(e, 'turn', 260); return true; } return false; } };

  /* ---------- 夥伴感想 ---------- */
  Object.assign(KD.PT, {
    togo: { 白丸: '他吼一聲，我耳朵到現在還在響。', 葛葉: '好、好可怕……可是好帥……', 茨木: '鬼族會喜歡這種人類。直接，不囉嗦。', 颯: '他那一刀落下去，地上的草全倒了。', 汐音: '他好像不會笑。可是鬼族的小孩一直跟著他。', 賴光: '一刀定生死。這是覺悟。', 役小角: '前鬼想跟他比誰吼得大聲。……拜託不要。', 建御雷: '那一刀，有雷的味道。' },
    sekishusai: { 白丸: '不殺比殺難多了。', 葛葉: '山賊伯伯最後哭了……', 茨木: '我以前……也是被人這樣放過的。', 颯: '他的手好快。我看不到他怎麼抓到刀的。', 汐音: '秋天的時候，我們也來看收成好不好？', 賴光: '……我當年，要是也能這樣就好了。', 役小角: '這老先生，跟我撕掉前鬼後鬼符咒的時候，想的一樣。', 建御雷: '力量不用，才是最大的力量。' },
    kojiro: { 白丸: '長刀很帥。可是背在背上，進門會撞到吧。', 葛葉: '他好漂亮……啊，我是說刀！刀！', 茨木: '他等的那個人，最好真的會來。', 颯: '他揮刀的時候，像燕子在風裡轉彎。', 汐音: '一直等一個人，很辛苦的。', 賴光: '劍法華麗，心卻很寂寞。', 役小角: '前鬼說他也要一把那麼長的刀。後鬼說你先長高吧。', 建御雷: '快、準、長。三樣都有的人，很少。' },
    musashi: { 白丸: '他吃飯的時候都一個人？……下次叫他來神社吃。', 葛葉: '用船槳也能贏，好厲害……', 茨木: '怕就說怕。我欣賞這種人。', 颯: '巖流島的風，那天停了一下。', 汐音: '小次郎先生最後笑得好開心。', 賴光: '勝負之外，還有更重要的東西。他們兩個都懂了。', 役小角: '前鬼想學二刀。後鬼說你一把都拿不好。', 建御雷: '兩把刀，一個心。' },
    nobutsuna: { 白丸: '那個老先生身上，有神社的味道。很乾淨。', 葛葉: '他明明沒有很兇，可是我不敢亂說話……', 茨木: '讓人活下去的劍……嗯。', 颯: '他動的時候，好像風在讓路。', 汐音: '他跟玄齋師範說話的時候，好溫柔。', 賴光: '（深深一禮）劍聖之名，名不虛傳。', 役小角: '前鬼跟後鬼都乖乖坐好了。……第一次。', 建御雷: '這是劍的頂點之一。' } });
  Object.assign(KD.RE, { togo: '……', sekishusai: '請指教。', kojiro: '上次是我大意。', musashi: '……吃完這個飯糰就來。', nobutsuna: '讓我看看你又學了什麼。' });

  /* ---------- 故事 ---------- */
  const ks = KD.ks, ST = KD.STORY;
  ST.togo = { ch: 5, rank: 2, by: '鬼塚', rumor: '有個薩摩來的劍士，說要找鬼族裡最強的單挑！好猛！', maps: ['W_R05_01', 'W_R05_06'],
    scene: [
      done => npc('togo', 2.4, 0).then(() => dlg([nar('（鬼族的街口，一個矮壯的劍士把刀舉在右耳邊，對面圍著十幾個鬼。）'), say('東郷重位', '哪一個最強？出來。我只打一個。'), say('鬼族', '這傢伙從早上就站在這裡……'),
        蒼('你在幹什麼？'), say('東郷重位', '修行。我的劍只有一刀。我想知道這一刀，砍不砍得過鬼。'), say('鬼族的長老', '人類，我們現在不想打架。'), say('東郷重位', '……那我等。等到有人想打。')], () => { clearNpc(); done(); })),
      done => npc('togo', -1.6, 0.2, H.face).then(() => dlg([nar('（夜裡，黃泉兵從地底冒出來，包圍了鬼族的坡道。）'), say('鬼族', '是黃泉的兵！怎麼會在這裡……'), say('東郷重位', '（舉刀）這些可以砍嗎？'), 蒼('可以。'), say('東郷重位', '好。')],
        () => waves([[['yomigun'], 4], [['yomigun'], 5], [['yomigun'], 5]], () => dlg([say('鬼族的長老', '……人類。謝謝。'), say('東郷重位', '不用謝。我只是想砍。'), say('鬼族的長老', '（笑）這種人類，比較好懂。')], () => { clearNpc(); done(); }), 'w')))],
    duel: { open: '示現流沒有第二刀。我砍下去，你要不躲開，要不就接住。', post: [say('東郷重位', '……接住了。'), say('東郷重位', '我回薩摩以後，要跟大家說：兩岸城有個人，接住了我的刀。'), nar('（學會心得「雲耀」。）')] } };
  ST.sekishusai = { ch: 6, rank: 3, by: '千鶴', rumor: '參道旁的村子被山賊佔了，可是聽說有個老先生一個人進村，一刀都沒拔。', maps: ['W_R06_01', 'W_R06_06'],
    scene: [
      done => npc('sekishusai', 2.2, 0).then(() => dlg([nar('（參道旁的村口，山賊拿著刀，一個灰髮老人空著手走過去。）'), say('山賊', '老頭子，回去！'), say('柳生石舟齋', '村裡有孩子在哭。我進去看看。'), say('山賊', '（揮刀）找死！'),
        nar('（老人側身，一手抓住對方手腕。刀掉在地上。）'), say('柳生石舟齋', '刀太重了。拿著累，就放下吧。'), 蒼('你一個人進去？'), say('柳生石舟齋', '裡面有三十幾個人。殺了他們很簡單，可是他們也有家人。'), say('柳生石舟齋', '年輕人，你願意幫我嗎？條件是：一個都不能殺。')], () => { clearNpc(); done(); })),
      done => npc('sekishusai', -1.5, 0.2, H.face).then(() => dlg([say('柳生石舟齋', '記得，打倒就好。')], () => waves([[['nobushi', 'bushi'], 4], [['nobushi', 'yaribushi'], 5], [['bushi', 'nobushi', 'yaribushi'], 5]],
        () => dlg([nar('（被打倒的山賊一個個跪在地上。）'), say('山賊頭', '你們……為什麼不殺我？'), say('柳生石舟齋', '因為你還能種田。村子的田荒了一年，需要人手。'), say('山賊頭', '……'), say('柳生石舟齋', '刀放下，鋤頭拿起來。秋天的時候，我來看看收成。')], () => { clearNpc(); done(); }), 'w')))],
    duel: { open: '我不拔刀。你只要讓我拔刀，就算你贏。', post: [say('柳生石舟齋', '（拔刀，又收回）……被你逼出來了。'), say('柳生石舟齋', '三十年前，有個人也這樣逼我拔刀。我輸了，跟他學了一輩子。'), say('柳生石舟齋', '他叫上泉信綱。以後你要是遇到他，替我問聲好。'), nar('（學會心得「奪刀」。）')] } };
  ST.kojiro = { ch: 7, rank: 3, by: '千鶴', rumor: '有個背著很長的刀的劍士，替鐵藏的人當保鏢，晚上在布街押貨。', maps: ['W_R07_03', 'W_R07_07'],
    scene: [
      done => npc('kojiro', 2.6, -0.2).then(() => dlg([nar('（夜裡的布街，鐵藏的手下押著一車貨，旁邊跟著一個背著長刀的年輕劍士。）'), say('手下', '小次郎大人，有人跟過來了！'), say('佐佐木小次郎', '……看到了。'),
        say('佐佐木小次郎', '你是玄武館的？玄齋的弟子？'), 蒼('你為什麼替鐵藏做事？'), say('佐佐木小次郎', '錢多。而且他說，跟著他，就能遇到我想打的人。'), say('佐佐木小次郎', '讓開。我今天只收保鏢的錢，不想殺人。')],
        () => waves([[['ashigun', 'bushi'], 4], [['ashigun', 'yaribushi'], 5]], () => dlg([say('佐佐木小次郎', '（沒出手，看完全場）……不錯。改天，我們單獨打一場。')], () => { clearNpc(); done(); }), 'w'))),
      done => npc('kojiro', 2.4, 0).then(() => dlg([say('佐佐木小次郎', '我等你很久了。'), say('佐佐木小次郎', '這把刀叫物干竿，比一般的刀長一尺。很多人說太長，用不了。'), say('佐佐木小次郎', '我說，用不了，是因為他們太慢。')], () => { clearNpc(); done(); }))],
    duel: { open: '燕子飛下來，再飛上去。看你接不接得住。', post: [say('佐佐木小次郎', '（跪下）……接住了第二刀。'), say('佐佐木小次郎', '你不是我在等的人。可是你很強。'), 蒼('你在等誰？'), say('佐佐木小次郎', '一個說要跟我決鬥、卻一直沒來的人。宮本武藏。'),
      say('佐佐木小次郎', '鐵藏的錢，我不要了。告訴他，我走了。'), nar('（學會心得「燕返」。）')] } };
  ST.musashi = { ch: 8, rank: 3, need: () => !!ks('kojiro').won, by: '堅田', rumor: '吉岡一門的人在城裡到處找一個叫宮本武藏的人。……聽說他往山路的宿場去了。', maps: ['W_R08_04', 'W_R02_02'],
    scene: [
      done => npc('musashi', 2.4, 0).then(() => dlg([nar('（宿場外，一群穿著柿色衣服的劍士包圍了一個頭髮蓬亂的劍士。）'), say('吉岡門人', '宮本武藏！你打敗了清十郎師兄、打斷傳七郎師兄的手，今天吉岡一門跟你算帳！'),
        say('宮本武藏', '……我只是跟他們比試。他們輸了。'), say('吉岡門人', '上！'), say('宮本武藏', '（看見蒼真）你，要幫哪一邊？'),
        { choice: [{ label: '幫武藏', then: [] }, { label: '叫雙方住手', then: [say('吉岡門人', '外人閉嘴！')] }] }],
        () => waves([[['bushi', 'yaribushi'], 4], [['bushi', 'nobushi'], 5], [['yaribushi', 'bushi', 'nobushi'], 5]], () => dlg([say('宮本武藏', '一對幾十個，本來就打得贏。只是會累。'), say('宮本武藏', '謝了。我要去海島，有人在等我。'), 蒼('佐佐木小次郎？'), say('宮本武藏', '……你認識他？')], () => { clearNpc(); done(); }), 'w'))),
      done => Promise.all([npc('kojiro', 2.6, -0.2), npc('musashi', 1.2, 0.3, H.face)]).then(() => dlg([nar('（海邊的沙灘。小次郎站著，物干竿已經出鞘。太陽很高。）'), say('佐佐木小次郎', '武藏。你遲到了兩個時辰。'),
        nar('（小船靠岸。武藏手裡拿的不是刀，是一支削過的船槳。）'), say('宮本武藏', '抱歉。我在船上削這個。'), say('佐佐木小次郎', '……船槳？你在看不起我？'), say('宮本武藏', '沒有。這支比你的刀長一點。'),
        say('佐佐木小次郎', '（甩掉刀鞘）受死吧！'), say('宮本武藏', '小次郎，你把鞘丟了。不打算收刀了嗎？'),
        act(() => { const [a, b] = KD.U.ppl; if (a && b) { U.setE(null); beam(a.x, a.y - K(a.y) * 0.6, b.x, b.y - K(b.y) * 0.6, 5, '255,240,210', 20); flash(2); G.slowT = 34; SC.shake = 6; } }),
        nar('（燕返落下。武藏退了半步，船槳劈下。小次郎倒在沙上。）'), say('佐佐木小次郎', '（倒在沙上）……又輸了。'), say('宮本武藏', '你還活著。我不想殺你。'), say('佐佐木小次郎', '為什麼？'),
        say('宮本武藏', '上一次……我故意遲到，是想讓你急。我怕你。'), say('宮本武藏', '這次，我只是想用自己的方法贏你。'), say('佐佐木小次郎', '（看著天空，笑了）……原來你也會怕。'), say('佐佐木小次郎', '那我等的這幾年，不算白等。'), say('宮本武藏', '（轉向蒼真）接下來，換你。')],
        () => { clearNpc(); done(); }))],
    duel: { open: '我用兩把刀。你看好，兩把是一起的。', post: [say('宮本武藏', '（收刀）我輸了。'), say('宮本武藏', '我一個人打了六十幾場，從來沒輸。也從來沒有人跟我一起吃過飯。'), say('宮本武藏', '你身邊的人很多。……這就是你贏的原因吧。'), nar('（學會心得「二天」。道場可再戰宮本武藏、佐佐木小次郎。）')] } };
  ST.nobutsuna = { ch: 10, rank: 5, by: '玄齋', rumor: '……有個老朋友要來。這次，你也在旁邊看著。', maps: ['T_dojo'],
    scene: [
      done => npc('nobutsuna', 2.2, 0).then(() => dlg([nar('（玄武館門口，一位穿深藍和服的老人。）'), say('上泉信綱', '玄齋在嗎？'), say('新八', '請、請問是哪位？'), say('上泉信綱', '老朋友。他會知道的。'),
        say('玄齋', '（走出來，停住）……信綱先生。'), say('上泉信綱', '三十年了。你的道場，比我想的大。'), say('玄齋', '先生來，是為了什麼？'), say('上泉信綱', '聽說你收了一個有趣的徒弟。')].concat(ks('sekishusai').won ? [
          act(() => npc('sekishusai', -1.6, 0.3, H.face)), say('柳生石舟齋', '信綱先生！'), say('上泉信綱', '宗嚴，你也來了。'), say('柳生石舟齋', '三十年前，我輸給您。今天，請再指教一次。'), say('上泉信綱', '好。用這個。'),
          nar('（信綱遞出袋竹刀。石舟齋的刀被打落，他空手抓住了信綱的袋竹刀。）'), act(() => { flash(1); G.slowT = 20; }), say('上泉信綱', '……無刀取。你做到了。'), say('柳生石舟齋', '（行禮）是先生教的。'), say('上泉信綱', '（轉向蒼真）接下來，換你。')]
          : [say('上泉信綱', '（轉向蒼真）你就是那個徒弟？來，讓我看看。')]), () => { clearNpc(); done(); }))],
    duel: { open: '劍，是用來讓人活下去的。你讓我看看，你的劍是做什麼的。', post: [say('上泉信綱', '（收起袋竹刀）好劍。'), say('上泉信綱', '玄齋，你教得很好。'), say('玄齋', '……是他自己學的。'), say('上泉信綱', '等他免許皆傳的那天，我再來。'), nar('（學會心得「活人劍」。）')] } };
})();
