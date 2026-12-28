/* ==========================================================================
 * 檔案    : js/338_kengo2.js
 * 版本    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.844.0  (2026-12-25)　任務改版第一批（第 1、2、8、9 章、東村）與第二批（地圖上的妖怪、變異的人和劍豪、整條路堵住、千代丸和鈴）
 * 舊版    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.749.0  (2026-12-14)　東郷蜻蛉蓄力光改用須佐之男蓄劍素材
 * 說明    : 一、沿用 336 的劍豪框架（G.KENGO.U 工具、霸體、踉蹌、跪地、單挑、再戰、傳聞與遭遇）；本檔只放五位的招式、故事與台詞。
 *           二、招式
 *               ・東郷重位（示現流）：蜻蛉架勢大吼蓄力（霸體、地面震動）→ 雲耀直劈（縱向光柱＋大地裂＋停格）；連續劈打三段往前壓；不架擋，被打就更兇地往前砍；半血以下雲耀連兩次。
 *               ・柳生石舟齋（新陰流・無刀）：無刀取架勢（被打中＝空手夾刀、奪刀摔出，打斷主角）、轉身繞到側面斬、穩重三段。
 *               ・佐佐木小次郎（巖流・物干竿）：長刀連擊（攻擊距離比別人長）、燕返（斬下再斬上兩段）、長距離突刺（直線預兆）、拉開距離後突刺。
 *               ・宮本武藏（二天一流）：二刀連擊（每段兩道刀光）、二刀交叉斬（X 字光）、五連斬突進、擲短刀（飛刀旋轉）後貼近交叉斬；會故意停下來拖時間再突然爆發。
 *               ・上泉信綱（新陰流・轉）：袋竹刀三段（金色柔光）、轉（看穿你的招，閃到你身後反擊）、活人劍架勢（被打中＝反斬；沒被打＝繞到你身後）。
 *           三、故事地圖（章節主題和原稿不同的，用該章最接近的地圖，台詞跟著改）
 *               東郷重位：炭里大街（鬼族的街）→ 工匠坡（黃泉兵夜襲）
 *               柳生石舟齋：雲上參道（參道旁的村子被山賊佔了）→ 松林山坡（不殺）
 *               佐佐木小次郎：布行街（夜裡押貨的保鏢）→ 月下渡口（決鬥）
 *               宮本武藏：山路宿場（吉岡一門）→ 歸帆灣（第 2 章海邊＝巖流島的沙灘）；要先打贏小次郎
 *               上泉信綱：玄武館（來訪；打贏過石舟齋會多一場石舟齋對信綱）
 * 依賴    : 336_kengo（G.KENGO）、332_dojo（心得 unyo／datto／tsubame／niten／katsujin）
 * ========================================================================== */
'use strict';
(function () {
  const LEARN = (n, who) => ({ do: () => (G.KG_LEARN ? G.KG_LEARN(n, who).do() : 0) });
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
        蒼('你在幹什麼？'), say('東郷重位', ks('togo').road ? '……是你。我在修行。我的劍只有一刀。我想知道這一刀，砍不砍得過鬼。' : '修行。我的劍只有一刀。我想知道這一刀，砍不砍得過鬼。'), say('鬼族的長老', '人類，我們現在不想打架。'), say('東郷重位', '……那我等。等到有人想打。')], () => { clearNpc(); done(); })),
      done => npc('togo', -1.6, 0.2, H.face).then(() => dlg([nar('（夜裡，黃泉兵從地底冒出來，包圍了鬼族的坡道。）'), say('鬼族', '是黃泉的兵！怎麼會在這裡……'), say('東郷重位', '（舉刀）這些可以砍嗎？'), 蒼('可以。'), say('東郷重位', '好。')],
        () => waves([[['yomigun'], 4], [['yomigun'], 5], [['yomigun'], 5]], () => dlg([say('鬼族的長老', '……人類。謝謝。'), say('東郷重位', '不用謝。我只是想砍。'), say('鬼族的長老', '（笑）這種人類，比較好懂。')], () => { clearNpc(); done(); }), 'w')))],
    duel: { open: '示現流沒有第二刀。我砍下去，你要不躲開，要不就接住。', post: [say('東郷重位', '……接住了。'), say('東郷重位', '我回薩摩以後，要跟大家說：兩岸城有個人，接住了我的刀。'), LEARN('雲耀', '東郷重位')] } };
  /* 一個都不能殺：倒了就算數；還對著倒下的人揮刀，石舟齋會攔下來 */
  let NK = null; function noKill(on) { if (!on) { const n = NK ? NK.n : 0; NK = null; return n; } NK = { n: 0, cd: 0, down: [], seen: 0 }; if (G.QSTAGE && G.QSTAGE.tick) G.QSTAGE.tick(() => { const z = NK; if (!z) return false; if (z.cd > 0) z.cd--; if (G.DLG.active()) return; const H = G.H;
      for (const e of G.E) if (e.kgS === 'nk' && e.st === 'dead' && !e._nk) { e._nk = 1; z.down.push({ x: e.x, y: e.y, t: G.t, u: e.type }); G.UI.toast('倒下了一個'); }
      const atk = H.act && H.st === 'act' || H.st === 'atk'; if (atk && !z.was && z.cd <= 0) { const k = K(H.y), near = z.down.some(d => G.t - d.t > 34 && Math.hypot(d.x - H.x, (d.y - H.y) * 1.4) < k * 1.3 && (d.x - H.x) * H.face > -k * 0.2), foe = G.E.some(e => e.st !== 'dead' && e.hp > 0 && !e.ally && !(e.delay > 0) && Math.hypot(e.x - H.x, (e.y - H.y) * 1.4) < k * 2.4);
        if (near && !foe) { z.n++; z.cd = 200; G.DLG.start(z.n === 1 ? [nar('（石舟齋的手，按在你的刀背上。）'), say('柳生石舟齋', '夠了。他已經倒了。')] : [say('柳生石舟齋', '砍下去很快。收回來，才要練。')]); } } z.was = atk; }); }
  ST.sekishusai = { ch: 6, rank: 3, by: '千鶴', rumor: '參道旁的村子被山賊佔了，可是聽說有個老先生一個人進村，一刀都沒拔。', maps: ['W_R06_01', 'W_R06_06'],
    scene: [
      done => npc('sekishusai', 2.2, 0).then(() => dlg([nar('（參道旁的村口，山賊拿著刀，一個灰髮老人空著手走過去。）'), say('山賊', '老頭子，回去！'), say('柳生石舟齋', '村裡有孩子在哭。我進去看看。'), say('山賊', '（揮刀）找死！'),
        nar('（老人側身，一手抓住對方手腕。刀掉在地上。）'), say('柳生石舟齋', '刀太重了。拿著累，就放下吧。'), 蒼('你一個人進去？'), say('柳生石舟齋', '裡面有三十幾個人。殺了他們很簡單，可是他們也有家人。'), say('柳生石舟齋', ks('sekishusai').road ? '年輕人，又要麻煩你了。跟上次一樣，一個都不能殺。' : '年輕人，你願意幫我嗎？條件是：一個都不能殺。')], () => { clearNpc(); done(); })),
      done => npc('sekishusai', -1.5, 0.2, H.face).then(() => dlg([say('柳生石舟齋', '記得，打倒就好。')], () => { noKill(1); waves([[['nobushi', 'bushi'], 4], [['nobushi', 'yaribushi'], 5], [['bushi', 'nobushi', 'yaribushi'], 5]],
        () => { const bad = noKill(0); dlg([nar('（被打倒的山賊一個個跪在地上。）'), say('山賊頭', '你們……為什麼不殺我？'), say('柳生石舟齋', '因為你還能種田。村子的田荒了一年，需要人手。'), say('山賊頭', '……'), say('柳生石舟齋', '刀放下，鋤頭拿起來。秋天的時候，我來看看收成。')].concat(bad ? [] : [say('柳生石舟齋', '……你收得很好。誰教的？')]), () => { clearNpc(); done(); }); }, 'nk'); }))],
    duel: { open: '我不拔刀。你只要讓我拔刀，就算你贏。', post: [say('柳生石舟齋', '（拔刀，又收回）……被你逼出來了。'), say('柳生石舟齋', '三十年前，有個人也這樣逼我拔刀。我輸了，跟他學了一輩子。'), say('柳生石舟齋', '他叫上泉信綱。以後你要是遇到他，替我問聲好。'), LEARN('奪刀', '柳生石舟齋')] } };
  ST.kojiro = { ch: 7, rank: 3, by: '千鶴', rumor: '有個背著很長的刀的劍士，替鐵藏的人當保鏢，晚上在布街押貨。', maps: ['W_R07_03', 'W_R07_07'],
    scene: [
      done => npc('kojiro', 2.6, -0.2).then(() => dlg([nar('（夜裡的布街，鐵藏的手下押著一車貨，旁邊跟著一個背著長刀的年輕劍士。）'), say('手下', '小次郎大人，有人跟過來了！'), say('佐佐木小次郎', '……看到了。'),
        say('佐佐木小次郎', ks('kojiro').road ? '……是你。原來你是玄武館的。' : '你是玄武館的？玄齋的弟子？'), 蒼('你為什麼替鐵藏做事？'), say('佐佐木小次郎', '錢多。而且他說，跟著他，就能遇到我想打的人。'), say('佐佐木小次郎', '讓開。我今天只收保鏢的錢，不想殺人。')],
        () => waves([[['ashigun', 'bushi'], 4], [['ashigun', 'yaribushi'], 5]], () => dlg([say('佐佐木小次郎', '（沒出手，看完全場）……不錯。改天，我們單獨打一場。')], () => { clearNpc(); done(); }), 'w'))),
      done => npc('kojiro', 2.4, 0).then(() => dlg([say('佐佐木小次郎', '我等你很久了。'), say('佐佐木小次郎', '這把刀叫物干竿，比一般的刀長一尺。很多人說太長，用不了。'), say('佐佐木小次郎', '我說，用不了，是因為他們太慢。')], () => { clearNpc(); done(); }))],
    duel: { open: '燕子飛下來，再飛上去。看你接不接得住。', post: [say('佐佐木小次郎', '（跪下）……接住了第二刀。'), say('佐佐木小次郎', '你不是我在等的人。可是你很強。'), 蒼('你在等誰？'), say('佐佐木小次郎', '一個說要跟我決鬥、卻一直沒來的人。宮本武藏。'),
      say('佐佐木小次郎', '鐵藏的錢，我不要了。告訴他，我走了。'), LEARN('燕返', '佐佐木小次郎')] } };
  ST.musashi = { ch: 8, rank: 3, need: () => !!ks('kojiro').won, by: '堅田', rumor: '吉岡一門的人在城裡到處找一個叫宮本武藏的人。……聽說他往山路的宿場去了。', maps: ['W_R08_04', 'W_R02_02'],
    scene: [
      done => npc('musashi', 2.4, 0).then(() => dlg([nar('（宿場外，一群穿著柿色衣服的劍士包圍了一個頭髮蓬亂的劍士。）'), say('吉岡門人', '宮本武藏！你打敗了清十郎師兄、打斷傳七郎師兄的手，今天吉岡一門跟你算帳！'),
        say('宮本武藏', '……我只是跟他們比試。他們輸了。'), say('吉岡門人', '上！'), say('宮本武藏', ks('musashi').road ? '（看見蒼真）……飯糰的那個。你，要幫哪一邊？' : '（看見蒼真）你，要幫哪一邊？'),
        { choice: [{ label: '幫武藏', then: [] }, { label: '叫雙方住手', then: [say('吉岡門人', '外人閉嘴！')] }] }],
        () => waves([[['bushi', 'yaribushi'], 4], [['bushi', 'nobushi'], 5], [['yaribushi', 'bushi', 'nobushi'], 5]], () => dlg([say('宮本武藏', '一對幾十個，本來就打得贏。只是會累。'), say('宮本武藏', '謝了。我要去海島，有人在等我。'), 蒼('佐佐木小次郎？'), say('宮本武藏', '……你認識他？')], () => { clearNpc(); done(); }), 'w'))),
      done => Promise.all([npc('kojiro', 2.6, -0.2), npc('musashi', 1.2, 0.3, H.face)]).then(() => dlg([nar('（海邊的沙灘。小次郎站著，物干竿已經出鞘。太陽很高。）'), say('佐佐木小次郎', '武藏。你遲到了兩個時辰。'),
        nar('（小船靠岸。武藏手裡拿的不是刀，是一支削過的船槳。）'), say('宮本武藏', '抱歉。我在船上削這個。'), say('佐佐木小次郎', '……船槳？你在看不起我？'), say('宮本武藏', '沒有。這支比你的刀長一點。'),
        say('佐佐木小次郎', '（甩掉刀鞘）受死吧！'), say('宮本武藏', '小次郎，你把鞘丟了。不打算收刀了嗎？'),
        act(() => { const [a, b] = KD.U.ppl; if (a && b) { U.setE(null); beam(a.x, a.y - K(a.y) * 0.6, b.x, b.y - K(b.y) * 0.6, 5, '255,240,210', 20); flash(2); G.slowT = 34; SC.shake = 6; } }),
        nar('（燕返落下。武藏退了半步，船槳劈下。小次郎倒在沙上。）'), say('佐佐木小次郎', '（倒在沙上）……又輸了。'), say('宮本武藏', '你還活著。我不想殺你。'), say('佐佐木小次郎', '為什麼？'),
        say('宮本武藏', '上一次……我故意遲到，是想讓你急。我怕你。'), say('宮本武藏', '這次，我只是想用自己的方法贏你。'), say('佐佐木小次郎', '（看著天空，笑了）……原來你也會怕。'), say('佐佐木小次郎', '那我等的這幾年，不算白等。'), say('宮本武藏', '（轉向蒼真）接下來，換你。')],
        () => { clearNpc(); done(); }))],
    duel: { open: '我用兩把刀。你看好，兩把是一起的。', post: [say('宮本武藏', '（收刀）我輸了。'), say('宮本武藏', '我一個人打了六十幾場，從來沒輸。也從來沒有人跟我一起吃過飯。'), say('宮本武藏', '你身邊的人很多。……這就是你贏的原因吧。'), LEARN('二天', '宮本武藏')] } };
  ST.nobutsuna = { ch: 10, rank: 5, by: '玄齋', rumor: '……有個老朋友要來。這次，你也在旁邊看著。', maps: ['T_dojo'],
    scene: [
      done => npc('nobutsuna', 2.2, 0).then(() => dlg([nar('（玄武館門口，一位穿深藍和服的老人。）'), say('上泉信綱', '玄齋在嗎？'), say('新八', '請、請問是哪位？'), say('上泉信綱', '老朋友。他會知道的。'),
        say('玄齋', '（走出來，停住）……信綱先生。'), say('上泉信綱', '三十年了。你的道場，比我想的大。'), say('玄齋', '先生來，是為了什麼？'), say('上泉信綱', '聽說你收了一個有趣的徒弟。')].concat(ks('sekishusai').won ? [
          act(() => npc('sekishusai', -1.6, 0.3, H.face)), say('柳生石舟齋', '信綱先生！'), say('上泉信綱', '宗嚴，你也來了。'), say('柳生石舟齋', '三十年前，我輸給您。今天，請再指教一次。'), say('上泉信綱', '好。用這個。'),
          nar('（信綱遞出袋竹刀。石舟齋的刀被打落，他空手抓住了信綱的袋竹刀。）'), act(() => { flash(1); G.slowT = 20; }), say('上泉信綱', '……無刀取。你做到了。'), say('柳生石舟齋', '（行禮）是先生教的。'), say('上泉信綱', '（轉向蒼真）接下來，換你。')]
          : [say('上泉信綱', ks('nobutsuna').road ? '（轉向蒼真）原來是你。那天在海邊，我就在想是誰教的。來，讓我看看。' : '（轉向蒼真）你就是那個徒弟？來，讓我看看。')]), () => { clearNpc(); done(); }))],
    duel: { open: '劍，是用來讓人活下去的。你讓我看看，你的劍是做什麼的。', post: [say('上泉信綱', '（收起袋竹刀）好劍。'), say('上泉信綱', '玄齋，你教得很好。'), say('玄齋', '……是他自己學的。'), say('上泉信綱', '等他免許皆傳的那天，我再來。'), LEARN('活人劍', '上泉信綱')] } };
})();

/* ==========================================================================
 * 路上的變異者和劍豪 G.KENGO.ROAD（r3.844.0）
 *   ・八章各一場（2 甚助、3 卜傳、4 一刀齋、5 重位、6 石舟齋、7 小次郎、8 武藏、10 信綱），台詞：2026-12-25_0920_DIALOGUE_B2_KENGO_v1。
 *   ・時機：該章主線做到一半以後，第二次走進那一章的野外一定遇到，每章一次；沒加入道場、沒聽過傳聞也遇得到。輸了再進圖重來。
 *   ・變異的人用守護之龍的怪（fuka_*、kyocho、yoko_tora）；打倒以後人會醒。劍豪用走路圖進場，打的時候是地圖友軍（281）。
 *   ・遇過＝rpg.dojo.kgs[劍豪].road：之後他的故事第一次見面換一句（336、338 的 STORY）、道場聽傳聞多一句。
 *   ・守護之龍結束後：常見事件，變異的人和劍豪都隨機，只有打贏過的劍豪會來。
 *   ・抽選由 355 G.MYE.enter 先問這裡；「之後」的人放在 G.MYE.AF。
 * ========================================================================== */
(function bootR() {
  const KD = G.KENGO; if (!KD || !KD.ks || !G.QSTAGE || !G.QSTAGE.scene || !G.MYE || !G.MALLY || !G.QST || !G.QST.Lx) return setTimeout(bootR, 150);
  const SC = G.SC, H = G.H, Q = G.QST, F = () => G.SAVE.data.flags, HK = y => G.HERO_H * SC.depth(y), ks = KD.ks, rnd = a => a[Math.floor(Math.random() * a.length)];
  const say = (who, text) => ({ who, text }), nar = t => say('', t), 蒼 = t => say('蒼真', t), ifp = Q.ifp, elx = (n, x, y, l) => { try { G.YSK.ELFX.go({ x, y, face: 1 }, n, x, y, { g: 1 }, l || 40); } catch (_) {} };
  const near = (x, y, r) => (SC.snap && SC.snap(x, y, 'walk', r || 200)) || [x, y], inX = x => Math.max(175, Math.min(SC.def.w - 175, x)), dojo = () => { try { return !!G.DOJO.st().on; } catch (_) { return false; } };
  /* 變異的 → 醒來的樣子：[圖, 名字, 身高, 躺法] */
  const MAN = { fuka_ashigaru: ['ashigun', '足輕', 1.02, 'lie'], fuka_kikori: ['n_t_human_carrier', '樵夫', 1, 'rot'], fuka_kaji: ['n_sakubei', '鍛冶', 1, 'rot'], fuka_sohei: ['sohei', '僧兵', 1.05, 'lie'], fuka_ryoshi: ['n_gd_ferryman', '漁夫', 1, 'rot'] };

  /* w1＝靠近時（主角還沒看清楚）、join＝劍豪進來以後、post＝打完、un／won＝還沒打過／打贏過、mob＝同伴、n＝同伴人數、boss＝帶頭的 */
  const R = {
    hayashizaki: { ch: 2, lead: 'fuka_ashigaru', mob: ['fuka_ashigaru'], n: 4, name: '足輕', w1: [nar('（路口有個足輕，不停地拔刀、收刀、再拔刀。手已經磨破了。）'), 蒼('喂。你的手在流血。'), say('足輕', '……下面……下面在叫……'), nar('（他抬起頭。眼白是紫色的，黑色的紋路從脖子爬到臉上。路的另一頭，又走出幾個一樣的人。）')],
      join: [say('林崎甚助', '他的刀，拔得太快了。人跟不上。'), 蒼('他們是人，不能殺。'), say('林崎甚助', '知道。我只打刀。')],
      post: [nar('（黑色的紋路一條一條退掉。足輕倒在地上喘氣。）'), say('足輕', '……手好痛。……痛？太好了，會痛。'), 蒼('發生什麼事？'), say('足輕', '晚上我在守水閘，腳底下有人在喊。我蹲下去聽……後面就不記得了。')],
      un: [say('林崎甚助', '我練了十年拔刀。今天才知道，人也會被刀拖著走。'), 蒼('你叫什麼名字？'), say('林崎甚助', '林崎。……我還要趕路。')], won: [say('林崎甚助', '你好了以後，來我的道場。我教你怎麼把刀收起來。')] },
    bokuden: { ch: 3, lead: 'fuka_kikori', mob: ['fuka_kikori'], n: 4, name: '樵夫', prop: ['a/p/objs/obj_hacked_stump.webp', 46, 4, 0.9], w1: [nar('（樹早就倒了。一個樵夫還在砍樹樁，木屑堆到了膝蓋。）'), 蒼('樹已經倒了。'), say('樵夫', '……還沒……根是黑的……根還在動……'), nar('（他轉過頭，眼睛發紫。林子裡，又走出幾個拿斧頭的人。）')],
      join: [say('塚原卜傳', '別急。等他自己砍累。'), 蒼('這樣他會砍到死。'), say('塚原卜傳', '所以要讓他砍空。砍空幾次，人就沒力氣了。')],
      post: [say('樵夫', '……我的斧頭呢？'), 蒼('你砍了多久？'), say('樵夫', '我早上看到樹根在流黑色的水……現在還是早上吧？'), say('塚原卜傳', '是早上。第三天的。'), say('塚原卜傳', '樹根喝的，是地底下的水。年輕人，這件事記著。')],
      un: [say('塚原卜傳', '（坐下來）我坐一會兒就走。你們去忙吧。')], unStay: 1, won: [say('塚原卜傳', '這次你等了。好多了。')] },
    ittosai: { ch: 4, lead: 'fuka_kaji', mob: ['fuka_kaji'], n: 4, name: '鍛冶', spark: 1, w1: [nar('（一個鍛冶舉著鐵鎚，對著空氣打。什麼都沒有的地方，冒出一串火星。）'), say('鍛冶', '……再打……再打……還不夠硬……'), nar('（他抬起頭，鐵鎚上爬滿紫黑色的紋路。）')],
      join: [say('伊東一刀齋', '哈！這才有意思！'), 蒼('他是人！'), say('伊東一刀齋', '知道！所以我用刀背！')],
      post: [say('鍛冶', '……爐子呢？我的爐子熄了沒有？'), 蒼('你在荒地上。這裡沒有爐子。'), say('鍛冶', '我用新打上來的井水淬火。那水有鐵鏽味……後來，手就停不下來了。'), 蒼('井水。……也是從地底下來的。')],
      un: [say('伊東一刀齋', '打鐵的人，力氣真大。痛快！小子，下次換我們兩個打！')], won: [say('伊東一刀齋', '典膳要是在，又要念我出手太重。……別告訴他。')] },
    togo: { ch: 5, lead: 'kyocho', mob: null, n: 1, name: '狂豬', bossK: 9, w1: [nar('（地面在震。一頭山豬撞翻炭車，直直衝過來。眼睛是紫色的。）'), say('炭里的人', '快讓開！牠昨天把炭棚撞穿了！')], helper: ['n_t_human_carrier', '炭里的人'], charge: 1,
      join: [say('東郷重位', '——喝啊啊啊啊！'), nar('（一聲大吼。山豬的腳停了一下。）'), say('東郷重位', '現在。')], roar: 1,
      post: [nar('（紫色的紋路退掉。山豬搖搖晃晃站起來。三隻小豬從炭堆後面跑了出來。）'), say('東郷重位', '……還砍嗎？'), 蒼('不砍。牠有孩子。'), say('東郷重位', '嗯。（收刀）'), 蒼('牠鼻子上的土是黑的。……牠往地底下挖過。')],
      un: [蒼('剛才那一聲，也是劍法？'), say('東郷重位', '是。聲音先到，刀再到。')], won: [say('東郷重位', '今天，不用你接。')] },
    sekishusai: { ch: 6, lead: 'fuka_sohei', mob: ['fuka_sohei'], n: 7, name: '僧兵', row: 1, w1: [nar('（一整隊僧兵排在參道上，低著頭唸經。）'), ifp('shiro', '……經是倒著唸的。'), say('僧兵', '下來……下來……一起下來……')],
      join: [say('柳生石舟齋', '年輕人。一個都不能殺。'), 蒼('他們有八個人。'), say('柳生石舟齋', '那就是八個人，都要平安回去。')],
      post: [say('僧兵隊長', '……我們怎麼會在這裡？'), say('僧兵', '昨晚在本堂唸經，唸到一半，地板底下有人跟著一起唸。'), say('僧兵隊長', '聲音很低，很大。像是……有什麼很大的東西，在說夢話。'), 蒼('地板底下。')],
      un: [say('柳生石舟齋', '你剛才有三次可以砍下去，都停住了。……很好。')], won: [say('柳生石舟齋', '下次我去看那個村子的收成，你也一起來吧。')] },
    kojiro: { ch: 7, lead: 'fuka_ryoshi', mob: ['fuka_ryoshi'], n: 4, name: '漁夫', w1: [nar('（這裡離海很遠。一個漁夫對著石板路，一次又一次地撒網。）'), say('漁夫', '……好大……好大的魚……在翻身……'), nar('（他轉過頭，眼睛發紫。）')],
      join: [say('佐佐木小次郎', '魚不在這裡。'), 蒼('你要幫忙？'), say('佐佐木小次郎', '他擋到我的路了。')],
      post: [say('漁夫', '……這裡是哪裡？我的船呢？'), 蒼('兩岸城附近。你從海邊走來的？'), say('漁夫', '我做了一個夢。海底有一條很大很大的魚，比島還大，一直在翻身。'), say('漁夫', '牠看起來好痛。我想把牠撈起來。'), say('佐佐木小次郎', '撈起來做什麼？'), say('漁夫', '不知道。就是覺得，不能放著不管。'), say('佐佐木小次郎', '……（把幾枚錢放在漁夫手上）網子，是我砍破的。')],
      un: [蒼('你的刀好長。'), say('佐佐木小次郎', '是你們的太短。')], won: [say('佐佐木小次郎', '武藏昨天又撕了一張畫。……我覺得畫得還可以。別跟他說。')] },
    musashi: { ch: 8, lead: 'yoko_tora', mob: ['fuka_ashigaru'], n: 5, name: '妖虎', bossK: 7, w1: [nar('（林子裡一聲低吼。一頭從沒見過的大老虎走了出來，後面跟著幾個眼睛發紫的足輕。）'), 蒼('老虎？')],
      join: [say('宮本武藏', '……我剛好路過。'), say('宮本武藏', '人交給你。老虎，我試試看。')],
      post: [nar('（老虎眼裡的紫色退掉了。牠看了武藏一眼，轉身走進山裡。）'), say('宮本武藏', '……牠也不想打。'), say('足輕', '隊、隊長呢？我們在巡山，看到地上裂了一條縫。有東西從裡面爬出來……'), 蒼('那條縫在哪裡？'), say('足輕', '天亮再去看，已經合起來了。'), say('足輕', '那個……這是我們的午飯。不嫌棄的話，一起吃吧。')],
      un: [say('宮本武藏', '（看著飯糰）……我不習慣跟人吃飯。先走了。')], won: [say('宮本武藏', '（接過飯糰，坐下來）……坐。一起吃。')], wonStay: 1 },
    nobutsuna: { ch: 10, lead: 'fuka_ashigaru', mob: ['fuka_sohei', 'fuka_ryoshi', 'fuka_kikori', 'fuka_kaji'], n: 4, name: '足輕', all: 1, sea: 1, maps: ['W_R10_01', 'W_R10_02', 'W_R10_03', 'W_R10_05'], alias: () => ks('nobutsuna').won ? '上泉信綱' : '老人',
      w1: [nar('（退潮的沙灘上站著五個人。足輕、僧人、漁夫、樵夫、鍛冶。五個人都看著海，一動也不動。）'), 蒼('……他們在看什麼？'), nar('（五個人一起轉過頭來。眼睛全是紫色的。）')],
      join: n => [say(n, '借過一下。（拿出一把包著皮的竹刀）'), say(n, '年輕人，你把他們攔下來。我叫醒他們。')],
      post: n => [nar('（老人用竹刀，在五個人的額頭上各敲了一下。）'), say(n, '天亮了。起來。'), say('漁夫', '……我們認識嗎？'), say('樵夫', '不認識。'), say('鍛冶', '我也不認識你們。'), 蒼('你們從哪裡來的？'), nar('（五個人，住在五個地方。最遠的那個，走了十二天。）'), say(n, '走了十二天，都走到同一片海。……海的那一頭，有東西在叫他們。'), 蒼('是什麼東西？'), say(n, '我也不知道。（看著海）只聽得出來，它很累。')],
      un: () => [say('老人', '你的刀，不急著砍人。是誰教的？')].concat(dojo() ? [蒼('玄武館的玄齋師範。'), say('老人', '（笑了）……原來如此。')] : [蒼('自己學的。'), say('老人', '那就更難得了。')]), won: [say('上泉信綱', '蒼真，你的刀比上次慢了一點。'), 蒼('慢了？'), say('上泉信綱', '慢了，就看得見人了。')] } };
  const KN = KD.NAME, NPCK = KD.NPCK;

  /* ---------- 一場 ---------- */
  function play(k, o, id, rand) { const nm = o.alias ? o.alias() : KN[k], won = !!ks(k).won, u = NPCK[k] || 'n_kg_' + k, V = v => (typeof v === 'function' ? v(nm) : v);
    G.QSTAGE.scene({ q: { id: 'road', title: '', steps: [] }, map: id, quiet: false }, S => { ST.last = k; ST.at = 'wait'; const hy = H.y, dir = H.x < SC.def.w / 2 ? 1 : -1, p = near(inX(H.x + dir * 360), hy, 260), kk = HK(p[1]), L = [], EDK = t => { const i = G.ENEMY_IDX && G.ENEMY_IDX[t], r = (i && i.ratio) || 1; return r * (G.EDK ? G.EDK({ type: t, ratio: r, r0: r }) : 1.1); };
      G.ASSET.enemies([o.lead].concat(o.mob || [])).catch(() => {}); for (const t of [o.lead].concat(o.mob || [])) if (MAN[t]) (/^n_/.test(MAN[t][0]) ? G.ANIM.load(MAN[t][0]).catch(() => {}) : G.ASSET.enemies([MAN[t][0]]).catch(() => {})); G.ANIM.load(u).catch(() => {});
      S.here(o.name, '炭里的人', '僧兵', '僧兵隊長', '漁夫', '樵夫', '鍛冶', '足輕'); const seaF = o.sea ? 1 : 0;
      const ld = S.pet(o.lead, p[0], p[1], EDK(o.lead), { face: seaF ? 1 : o.prop ? 1 : -dir, act: o.charge || seaF || o.row ? 'idle' : o.lead === 'yoko_tora' ? 'idle' : 'attack', spdK: o.lead === 'fuka_ashigaru' && !seaF ? 1.3 : 0.8 }); L.push(ld); if (o.prop) S.prop(o.prop[0], p[0] + o.prop[1], p[1] + o.prop[2], { wk: o.prop[3] });
      const spots = o.row ? [[-1, -26], [-1, 22], [-2, -26], [-2, 22], [-3, -26], [-3, 22], [-4, 0]].map(([a, b]) => [p[0] - a * dir * 56, p[1] + b]) : seaF ? [[1, 8], [2, -6], [3, 10], [-1, 6]].map(([a, b]) => [p[0] + a * 58, p[1] + b]) : null;
      if (spots) spots.forEach((q, i) => { const t = o.mob[i % o.mob.length], a = near(q[0], q[1], 60); L.push(S.pet(t, a[0], a[1], EDK(t), { face: seaF ? 1 : -dir, act: 'idle', spdK: 0.3, ph: i * 130 })); }); if (seaF || o.row) ld.spdK = 0.3;
      if (o.spark) S.every(() => { if (ld.act === 'attack' && S.t % 40 === 20) G.QSTAGE.play('x2_core', 'fx_hit_blunt', { x: ld.x + ld.face * kk * 0.6, y: ld.y - kk * 0.4, size: kk * 0.6, by: 'h', tpf: 2, add: 1 }); });
      const f = S.every(() => { if (!S.near(p[0], p[1], 3.0)) return; S.off(f); ST.at = 'talk'; S.hush(true); H.face = dir; S.cam(p[0] - dir * kk * 1.2, (p[1] + H.y) / 2);
        let hp = null; if (o.helper) hp = S.who(o.helper[0], o.helper[1], H.x - dir * 40, H.y + 26, { face: dir });
        const enter = () => { ld.act = 'idle'; ld.face = -dir; for (const n of L) n.face = -dir; if (!spots && o.mob) for (let i = 0; i < Math.min(4, o.n); i++) { const t = o.mob[i % o.mob.length], q = near(inX(p[0] + dir * (70 + i * 46)), p[1] + [-34, 26, -12, 40][i], 90), n = S.pet(t, q[0] + dir * 160, q[1], EDK(t), { face: -dir }); L.push(n); S.go(n, q[0], q[1], null, 1.7); }
          if (o.charge) { SC.shake = 6; S.go(ld, p[0] - dir * kk * 0.9, p[1], null, 3.2); }
          S.later(o.mob && !spots ? 70 : 40, () => { const kx = near(inX(H.x - dir * kk * 2.6), H.y - 10, 160), g = S.who(u, nm, kx[0], kx[1], { face: dir }); if (o.roar) S.later(20, () => { elx('howl', kx[0], kx[1] - kk, 40); SC.shake = 9; });
            const kp = near(inX(H.x + dir * kk * 0.2), H.y + (H.y > p[1] ? 30 : -30), 120); S.walk(g, kp[0], kp[1], () => S.say(V(o.join), () => battle(g, hp)), 2.2); }); };
        S.say(V(o.w1), enter); });
      function battle(g, hp) { ST.at = 'fight'; S.cam(); const gx = g.n ? [g.n.x, g.n.y] : [H.x - dir * 50, H.y]; for (const n of L) S.drop(n); S.gone(g); if (hp) S.walk(hp, H.x - dir * 300, H.y + 20, () => S.gone(hp), 2);
        const lv = Math.max((SC.def.lv || 1), (G.RPG.d().lv || 1) - 1), m = G.MALLY.spawn({ map: id, u, x: gx[0], y: gx[1], lv, hpK: 6, atkK: 1.2, leash: G.HERO_H * 12, name: nm, cl: { attack: 'atk1' } }), man = o.lead !== 'kyocho' && o.lead !== 'yoko_tora';
        const wv = o.mob ? [{ t: o.mob, n: o.n }].concat(o.all || o.row ? [] : [{ t: o.mob, n: 3 }]) : [{ t: [o.lead], n: 0 }], last = wv[wv.length - 1]; Object.assign(last, { elite: o.name, eliteT: o.lead, eliteSub: '', eliteK: o.bossK || 4 });
        S.fight(man ? '變異的人' : o.name, wv, () => { const i = G.MALLY.list.indexOf(m); if (i >= 0) G.MALLY.list.splice(i, 1); after(gx, m); });
        if (o.all || o.row) { const seen = new Set(), h = S.every(() => { for (const e of G.E) if (e.hwq && !e.elite && !seen.has(e)) { seen.add(e); e.hp = e.hpMax = Math.round(e.hpMax * 1.8); } }); void h; } }
      function after(gx, m) { ST.at = 'post'; const c = near(inX(H.x + dir * kk * 1.5), H.y - 6, 200), D = []; const put = (t, x, y) => { const M = MAN[t], q = near(x, y, 80), n = S.pet(M[0], q[0], q[1], M[2], M[3] === 'lie' ? { lie: 1, face: -dir } : { rot: 1.45, act: 'idle', spdK: 0.1, face: -dir }); D.push(n); elx('holy_glint', q[0], q[1] - 10, 50); return n; }, up = n => { n.lie = 0; n.rot = 0; n.act = 'idle'; n.spdK = 1; n.face = H.x < n.x ? -1 : 1; };
        const T = o.lead === 'kyocho' ? [] : o.lead === 'yoko_tora' ? ['fuka_ashigaru', 'fuka_ashigaru', 'fuka_ashigaru'] : o.all ? [o.lead].concat(o.mob) : o.row ? Array(6).fill(o.lead) : [o.lead, o.mob[0], o.mob[0]]; T.forEach((t, i) => put(t, c[0] + dir * [0, 62, 120, 176, 90, 150][i], c[1] + [0, -26, 18, -10, 40, 52][i]));
        let bz = null; if (o.lead === 'kyocho' || o.lead === 'yoko_tora') bz = S.pet(o.lead, c[0] + dir * (o.lead === 'yoko_tora' ? 40 : 10), c[1] - 24, EDK(o.lead), { face: -dir, lie: o.lead === 'kyocho' ? 1 : 0, dye: o.lead === 'kyocho' ? 'rgb(126,88,56)' : 'rgb(196,122,48)' });
        const g = S.who(u, nm, m.x || gx[0], m.y || gx[1], { face: dir }), gp = near(inX(H.x - dir * kk * 0.7), H.y + 10, 120); S.walk(g, o.all ? c[0] - dir * 30 : gp[0], o.all ? c[1] + 10 : gp[1], () => S.face(g, dir), 1.8); S.cam((H.x + c[0]) / 2, H.y - 10);
        S.later(70, () => { const P = V(o.post), first = P.slice(0, 1), rest = P.slice(1); const go = () => S.say(first, () => {
              if (bz && o.lead === 'kyocho') { bz.lie = 0; [0, 1, 2].forEach(i => { const q = S.pet('kyocho', c[0] + dir * 260, c[1] - 10 + i * 16, EDK('kyocho') * 0.34, { face: -dir, dye: 'rgb(150,104,62)' }); S.go(q, c[0] + dir * (52 + i * 26), c[1] - 6 + i * 14, () => { q.hop = 2; }, 2.2); D.push(q); }); }
              else if (bz) S.off2(bz, dir, null, 5); for (const n of D) if (n !== bz && !n.dye) up(n);
              S.later(bz ? 80 : 36, () => S.say(rest, () => tail(g, D, bz))); });
          if (o.all) { let i = 0; const tap = () => { if (i >= D.length) return S.later(20, go); const n = D[i++]; S.walk(g, n.x - 26, n.y + 4, () => { S.do(g, 'atk1'); S.later(16, () => { G.QSTAGE.play('x2_core', 'fx_hit_blunt', { x: n.x, y: n.y - 14, size: kk * 0.5, by: 'h', tpf: 2 }); up(n); tap(); }); }, 3); }; tap(); } else go(); }); }
      function tail(g, D, bz) { const w9 = won ? o.won : o.un, stay = won ? o.wonStay : o.unStay; if (k === 'musashi') { const n = D[0], q = near(n.x - dir * 24, n.y + 6, 60); S.prop('a/ic2/gift_onigiri.webp', q[0], q[1], { wk: 0.42 }); }
        S.say(V(w9), () => { S.cam(); ks(k).road = 1; if (rand) ST.rand = k; G.SAVE.markDirty(); G.EV.H.reward({ lv: SC.def.lv || 1 }, 3, 2); if (!stay) S.later(20, () => S.walk(g, inX(H.x - dir * 520), H.y + 10, () => S.gone(g), 2));
          D.forEach((n, i) => S.later(60 + i * 14, () => { if (!stay) S.off2(n, dir, null, 5); })); void bz; S.later(stay ? 260 : 220, () => { ST.at = 'end'; S.end(); }); }); } }); }

  /* ---------- 守護之龍之後：隨機 ---------- */
  const RD = { hayashizaki: ['刀我來打掉。', '學生還在等我。'], bokuden: ['又是這個啊。慢慢來。', '下次換你請我喝茶。'], ittosai: ['哈！算我一個！', '痛快！走了！'], togo: ['退後。我要喊了。', '……喉嚨有點痛。'], sekishusai: ['老規矩，一個都不能殺。', '都平安。那就好。'], kojiro: ['又擋路。', '不用謝。'], musashi: ['……我剛好路過。', '有飯糰的話，我可以留下來。'], nobutsuna: ['你攔住，我叫醒。', '你越來越不需要我了。'] };
  const WAKE = ['我夢到一條龍。牠一直跟我說對不起。', '夢裡有人在唱歌哄孩子睡覺。……我也跟著睡著了。', '我在這裡站多久了？……糟了，家裡的火沒關！'];
  function random(id) { const W = Object.keys(RD).filter(k => ks(k).won); if (!W.length) return false; const k = rnd(W), t = rnd(Object.keys(MAN)), nm = MAN[t][1], ln = RD[k];
    play(k, { ch: 0, lead: t, mob: [t], n: 4, name: nm, w1: [nar('（路上有個人，一直重複同一個動作。）'), 蒼('……又有人碰到地底的苦水了。')], join: [say(KN[k], ln[0])], roar: k === 'togo', post: [nar('（紫色的紋路退掉了。）'), say(nm, rnd(WAKE))], won: [say(KN[k], ln[1])], un: [], spark: t === 'fuka_kaji' }, id, 1); return true; }

  /* ---------- 時機 ---------- */
  const half = ch => { const M = Q.L.filter(q => q.main && q.ch === ch); if (!M.length) return false; return M.filter(q => Q.isDone(q.id)).length >= Math.ceil(M.length / 2); }, ST = {};
  const go = (f, id, n) => { if (SC.id !== id) return; if (SC.trans || G.DLG.active() || G.mode !== 'play' || (G.HUB && G.HUB.card)) return n < 60 ? G.STORY.later(10, () => go(f, id, n + 1)) : 0; if (G.QSTAGE.Z || KD.on || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done)) return; f(); };
  function enter(id) { if (!G.MYE.okMap(id)) return false; const g = G.MYE.grp(id); if (ST.force) { const k = ST.force; ST.force = null; G.STORY.later(46, () => go(() => (k === 'rand' ? random(id) : play(k, R[k], id)), id, 0)); return true; }
    const k = Object.keys(R).find(k => R[k].ch === g); if (k && !ks(k).road && (!R[k].maps || R[k].maps.includes(id)) && half(g)) { const s = ks(k); s.rn = (s.rn || 0) + 1; G.SAVE.markDirty(); if (s.rn >= 2) { G.STORY.later(46, () => go(() => play(k, R[k], id), id, 0)); return true; } }
    if (F().dr_done && typeof g === 'number' && Math.random() < 0.08) { G.STORY.later(46, () => go(() => random(id), id, 0)); return true; } return false; }

  /* 之後：在那一帶遇得到醒來的人 */
  const af = (k, map, u, name, at, L) => G.MYE.AF.push({ id: 'rd_' + k, ok: () => !!ks(k).road, map, u, name, at, L: [L] });
  af('hayashizaki', 'T_ashihomura', 'n_t_human_guard', '足輕', [180, 40], '手好了。現在拔刀之前，我會先數到三。'); af('bokuden', 'W_R03_03', 'n_t_human_carrier', '樵夫', [-160, 30], '我現在砍一棵，種兩棵。動手前先挖開來，看看根是什麼顏色。');
  af('ittosai', 'W_R04_03', 'n_sakubei', '鍛冶', [170, 20], '現在用河水淬火。刀沒那麼硬，人比較清醒。'); af('togo', 'W_R05_01', 'n_t_human_carrier', '炭里的人', [-170, 30], '那頭山豬又來了。帶著三隻小的，在門口等剩飯。');
  af('sekishusai', 'W_R06_01', 'n_chogaku', '僧兵', [160, 20], '本堂的地板鋪了三層。……半夜還是聽得到一點。'); af('kojiro', 'T_kawagishi', 'n_gd_ferryman', '漁夫', [-190, 40], '我改在河邊撒網了。小魚就好。大的，我撈不動。');
  af('musashi', 'W_R08_04', 'n_t_human_guard', '足輕', [170, 30], '現在巡山都兩個人一組。看到縫，就跑。'); af('nobutsuna', 'W_R10_01', 'n_t_human_carrier', '樵夫', [-170, 30], '我們五個約好了，明年再來這裡吃烤魚。這次，慢慢走過來。');

  /* ---------- 地圖偶遇（r3.846.0）：打贏過的劍豪，八位各一種 ----------
   *   跟地圖事件一起抽（355 G.MYE.BL：看過次數少的先來，不會連續同一位）；正在做他的後續故事時不出現。台詞：2026-12-25_1855_DIALOGUE_B4_KENGO_AFTER_v1 第十節。 */
  { const X9 = G.MYE.X, QP = (...a) => G.QSTAGE.play(...a), OBJ = n => 'a/p/objs/obj_' + n + '.webp', W9 = n => t => say(n, t), again = (S, e, g, w) => X9.fin(S, e, { again: 1, gift: g, q: 0, wait: w === undefined ? 90 : w });
    const bub = (x, y, t, life) => { try { G.AMB.bubble({ x, y, r: 1, un: { refH: 100 }, fly: 0 }, t, life || 60); } catch (_) {} }, at9 = (d, dy) => { const dir = H.x < SC.def.w / 2 ? 1 : -1; return near(inX(H.x + dir * d), H.y + (dy || 0), 220).concat(dir); };
    const come = (S, x, y, r, cb) => { const f = S.every(() => { if (S.near(x, y, r)) { S.off(f); S.hush(true); H.face = x < H.x ? -1 : 1; cb(); } }); };
    const mt = (k, run, maps) => G.MYE.BL.push({ id: 'mt_' + k, g: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], can: id => !!ks(k).won && !Q.active('kga_' + k) && (!maps || maps.includes(id)), run });
    const bye = (S, h, dir, after) => S.later(30, () => S.walk(h, inX(H.x + dir * 560), H.y + 10, () => { S.gone(h); after && after(); }, 1.8));

    mt('hayashizaki', (S, e) => { const [x, y, dir] = at9(300, -6), 甚 = W9('林崎甚助'), U9 = NPCK.hayashizaki; let h = S.who(U9, KN.hayashizaki, x, y, { face: -dir }), t = 0; const f = S.every(() => { if (++t % 110 === 30) { S.do(h, 'iai_draw'); S.later(12, () => { elx('leaf_smoke', x - dir * 40, y - HK(y) * 0.7, 34); elx('cross_cut', x - dir * 40, y - HK(y) * 0.6, 22); }); } });
      come(S, x, y, 2.6, () => { S.off(f); X9.ask(S, [nar('（路邊，林崎甚助對著一片落葉，拔刀，收刀。）'), 甚('剛好。陪我練一下。')], [['好', [], () => { S.gone(h); KD.start('hayashizaki', { di: 1, hpk: 0.2, spar: w => { h = S.who(U9, KN.hayashizaki, near(inX(H.x + dir * 90), H.y, 120)[0], H.y, { face: -dir }); S.say([甚(w ? '……手上的力氣比上次輕。是好事。' : '你剛才在想別的事。')], () => { bye(S, h, dir); again(S, e, w ? 1.6 : 0.6, 200); }); } }); }], ['今天趕路', [甚('嗯。路上小心。')], () => again(S, e, 0)]]); }); });

    mt('bokuden', (S, e) => { const [x, y, dir] = at9(440, 0), 卜 = W9('塚原卜傳'), q = near(inX(H.x + dir * 90), H.y + 26, 120), h = S.who(NPCK.bokuden, KN.bokuden, q[0], q[1], { face: -dir }); G.ASSET.enemies(['sanzoku']).catch(() => {}); S.here('山賊'); const loot = S.prop('a/p/objs/camp_ban_loot.webp', x, y - 4, { wk: 1.0 }), B = [[-84, -10, 1], [-66, 34, 1], [80, -14, -1], [72, 32, -1], [4, 48, 1]].map(([a, b, f]) => { const z = near(x + a, y + b, 60); return S.pet('sanzoku', z[0], z[1], X9.kOf('sanzoku'), { face: f }); });
      come(S, q[0], q[1], 1.9, () => { S.cam((H.x + x) / 2, y - 30); X9.ask(S, [nar('（前面的路上，五個山賊圍在一起分東西。）'), 卜('年輕人，打個賭。不拔刀，讓他們走。做得到，我請你喝茶。')], [
        ['走過去，站在他們旁邊', [], () => { const z = near(x - dir * 34, y + 40, 60); H.x = z[0]; H.y = z[1]; H.face = dir; S.cam(x, y - 30); B.forEach(n => { n.face = H.x < n.x ? -1 : 1; n.hop = 1; }); S.later(30, () => S.say([say('山賊', '……你、你幹嘛？'), 蒼('（站著不動）……腳痠。'), say('山賊', '（互相看了看）……走、走啦，這個人怪怪的。')], () => { B.forEach((n, i) => S.later(i * 6, () => S.off2(n, dir, null, 5))); S.walk(h, x - dir * 90, y + 20, () => S.say([卜('哈哈哈！茶要濃的還是淡的？')], () => { S.cam(); again(S, e, 2.0); }), 2); })); }],
        ['大喊「捕快來了」', [], () => { SC.shake = 3; B.forEach((n, i) => S.later(i * 4, () => { n.hop = 1; S.off2(n, dir, null, 7); })); S.later(70, () => S.say([nar('（山賊跑光了，東西丟了一地。）'), 卜('贏是贏了。騙人的，茶只有半杯。')], () => { S.cam(); again(S, e, 1.4); })); }],
        ['拔刀', [], () => { S.cam(); B.forEach(S.drop); S.fight('山賊', [{ t: ['sanzoku'], n: 5 }], () => S.say([卜('你輸了。茶，你請。')], () => again(S, e, 1))); }]]); }); void loot; });

    mt('ittosai', (S, e) => { const [x, y, dir] = at9(380, -20), 刀 = W9('伊東一刀齋'), F9 = X9.foes(), r = S.pet('n_kg_ittosai_rest', x, y, 1.047, { act: 'idle', face: 1 }), B = [[-150, 0, 1], [-120, 52, 1], [150, 4, -1], [118, 54, -1], [6, 66, 1]].map(([a, b, f], i) => { const z = near(x + a, y + b, 60), t = F9[i % F9.length]; return S.pet(t, z[0], z[1], X9.kOf(t), { face: f }); }); let zt = 0; const f = S.every(() => { if (++zt % 120 === 20) bub(x - 60, y - 34, 'Zzz……', 90); }); S.here('伊東一刀齋');
      come(S, x, y, 3.6, () => { S.off(f); S.cam(x - dir * 60, y - 40); const go = () => { S.cam(); B.forEach(S.drop); S.fight('妖怪', [{ t: F9, n: 6 }], () => { r.act = 'wake'; r.ph = -G.t * 16.7; S.cam(x - dir * 40, y - 40); S.later(80, () => S.say([刀('（睜開一隻眼睛）左邊那隻，你多砍了一刀。'), 蒼('……你醒著？'), 刀('剛醒。')], () => { S.cam(); again(S, e, 1.6); })); }); };
        X9.ask(S, [nar('（伊東一刀齋躺在石頭上打呼。妖怪已經圍了一圈。）')], [['叫他起來', [刀('……吵死了。打完再叫我。')], go], ['不吵他', [], go]]); }); });

    mt('togo', (S, e) => { const [x, y, dir] = at9(320, 0), 重 = W9('東郷重位'), k = HK(y); let post = S.prop(OBJ('tategi'), x + dir * 54, y - 2, { wk: 0.4 }), t = 0; const h = S.who(NPCK.togo, KN.togo, x, y, { face: dir }), chip = () => { QP('x2_core', 'fx_hit_blunt', { x: post.x - dir * 10, y: y - k * 0.6, size: k * 0.6, by: 'h', tpf: 2 }); QP('x2_core', 'fx_dust', { x: post.x, y, size: k * 0.5, by: 'w', tpf: 3, a: 0.6 }); }, f = S.every(() => { if (++t % 54 === 20) { S.do(h, 'atk1'); S.later(12, chip); } });
      come(S, x, y, 2.5, () => { X9.ask(S, [nar('（東郷重位對著木樁砍，木屑飛得到處都是。）'), 重('幫我數。到一百。')], [
        ['幫他數', [], () => { let i = 0; const N = ['一', '二', '三', '……三十五', '三十六', '三十八', '……九十七']; const g = S.every(() => { if (S.t % 26 === 0 && i < N.length) bub(H.x, H.y, N[i++], 26); if (i >= N.length && S.t % 26 === 25) { S.off(g); S.off(f); S.say([nar('（……九十八、九十九、一百。）'), 重('你跳過了三十七。'), 蒼('……有嗎？'), 重('再來一次。')], () => again(S, e, 1.2)); } }); }],
        ['跟他一起砍', [], () => { S.off(f); S.hush(true); let n = 0; const m = S.pt('chop', post.x + dir * 40, y + 6, '砍木樁', () => { n++; S.cut(post.x, y, 0.6); chip(); S.do(h, 'atk1'); m.label = '砍木樁　' + n + '／10'; if (n < 10) return; S.rm('chop'); S.drop(post); post = S.prop(OBJ('tategi_worn'), x + dir * 54, y - 2, { wk: 0.4 }); QP('x2_core', 'fx_dust', { x: post.x, y, size: k * 1.4, by: 'w', tpf: 3, a: 0.8 }); SC.shake = 5; S.later(40, () => S.say([nar('（木樁裂開了一大塊。）'), 重('你砍的那一邊，比較深。……再來一次。')], () => again(S, e, 1.6))); }, { obj: null }); m.label = '砍木樁　0／10'; }]]); }); });

    mt('sekishusai', (S, e) => { const [x, y, dir] = at9(340, 0), 石 = W9('柳生石舟齋'), 甲 = W9('挑夫甲'), 乙 = W9('挑夫乙'), a = S.who('n_t_human_carrier', '挑夫甲', x - 26, y, { face: 1 }), b = S.who('n_p_heihachi', '挑夫乙', x + 26, y + 2, { face: -1 }), pa = S.prop(OBJ('peddler_basket'), x - 78, y + 14, { wk: 0.42 }), pb = S.prop(OBJ('fish_basket'), x + 80, y + 14, { wk: 0.42 }), q = near(x - dir * 120, y - 34, 90), h = S.who(NPCK.sekishusai, KN.sekishusai, q[0], q[1], { face: dir }); let t = 0; const f = S.every(() => { t++; const s = Math.sin(t * 0.35) * 5; if (a.n) a.n.x = x - 22 + s; if (b.n) b.n.x = x + 22 + s; if (t % 60 === 10) QP('x2_core', 'fx_dust', { x, y: y + 4, size: HK(y) * 0.7, by: 'w', tpf: 3, a: 0.5 }); });
      come(S, x, y, 2.8, () => { S.cam(x - dir * 40, y - 40); X9.ask(S, [nar('（路中間，兩個挑夫扭打在一起。柳生石舟齋站在旁邊看。）'), 石('我勸過了，沒用。換你試試。')], [
        ['問他們在吵什麼', [甲('他拿走我的擔子！'), 乙('是他先拿我的！'), 石('……你們兩個，低頭看一下。')], () => { S.off(f); if (a.n) a.n.x = x - 34; if (b.n) b.n.x = x + 34; S.later(24, () => S.say([nar('（兩個人低頭。擔子拿反了。）'), 甲('……啊。')], () => { S.go(pa, x + 80, y + 20, null, 2); S.go(pb, x - 78, y + 8, null, 2); end9(); })); }],
        ['站到兩個人中間', [], () => { S.off(f); if (a.n) a.n.x = x - 48; if (b.n) b.n.x = x + 48; H.x = x; H.y = y + 1; H.face = -1; S.later(16, () => S.say([nar('（兩個拳頭，同時停在蒼真面前。）'), 甲('……打到你，會不會很痛？'), 蒼('會。'), 乙('……那不打了。')], end9)); }]]);
        const end9 = () => S.later(50, () => S.say([石('你看，一把刀都沒用到。')], () => { S.cam(); S.walk(a, inX(x + dir * 520), y, null, 1.6); S.walk(b, inX(x - dir * 520), y + 14, null, 1.6); again(S, e, 1.6, 150); })); }); });

    mt('kojiro', (S, e) => { const [x, y, dir] = at9(320, -40), 次 = W9('佐佐木小次郎'), h = S.who(NPCK.kojiro, KN.kojiro, x, y, { face: dir }), d9 = Q.isDone('kga_kojiro'); G.ANIM.load('n_a_sparrow').catch(() => {}); const bd = S.pet('n_a_sparrow', x + dir * 74, y - 12, 0.22, { face: -dir });
      come(S, x, y, 2.4, () => S.say([nar('（小次郎站在水邊，看著一隻燕子。）'), 次('別出聲。')], () => { bd.act = 'fly'; let t = 0; const f = S.every(() => { t++; bd.z = (bd.z || 0) + 2; bd.x += dir * 2.4; bd.a = Math.max(0, 1 - t / 70); if (t > 70) { S.off(f); S.drop(bd); } }); S.later(60, () => { if (d9) return S.say([nar('（燕子飛走了。）'), 次('今天他比我早到。')], () => { const z = near(inX(x - dir * 40), y - 60, 200); bub(z[0], z[1] - 10, 'Zzz……', 110); S.later(70, () => S.say([nar('（不遠的地方，傳來打呼的聲音。）'), 次('……讓他睡。')], () => again(S, e, 1.4))); });
        X9.ask(S, [nar('（燕子飛走了。）'), 次('……武藏來了沒？')], [['還沒', [次('才過一個時辰。……還早。')], () => again(S, e, 1.2)], ['他大概又睡過頭了', [次('（嘴角動了一下）……我想也是。')], () => again(S, e, 1.2)]]); }); })); }, ['W_R02_01', 'W_R02_02', 'W_R02_04', 'W_R02_06', 'W_R05_03', 'W_R07_07', 'W_R10_01', 'W_R10_02', 'W_R10_05', 'W_R10_07']);

    mt('musashi', (S, e) => { const [x, y, dir] = at9(320, 0), 武 = W9('宮本武藏'), m = S.pet('n_kg_musashi_rest', x + dir * 50, y, 1, { act: 'idle', face: -dir }); S.prop(OBJ('onigiri_fire'), x - dir * 24, y + 8, { wk: 0.72 }); S.here('宮本武藏');
      const eat = () => { H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.3); elx('shrine_heal', H.x, H.y, 50); m.act = 'idle'; again(S, e, 1.2, 130); };
      come(S, x, y, 2.3, () => { m.act = 'offer'; m.ph = -G.t * 16.7; X9.ask(S, [nar('（武藏一個人坐在火堆旁邊，烤三個飯糰。）'), 武('……要吃嗎？')], [['好，一起吃', [武('焦的那個給我。')], eat], ['我有帶鹽', [武('……（眼睛亮了）你是好人。')], eat]]); }); });

    mt('nobutsuna', (S, e) => { const x = 1130, y = 600, 信 = W9('上泉信綱'), 甲 = W9('農夫甲'), 乙 = W9('農夫乙'), h = S.who(NPCK.nobutsuna, KN.nobutsuna, x, y, { face: -1 }), a = S.who('n_p_heihachi', '農夫甲', x - 76, y + 8, { face: 1 }), b = S.who('n_t_human_carrier', '農夫乙', x + 76, y + 8, { face: -1 }), bowl = S.prop(OBJ('banquet_guest_table'), x, y + 22, { wk: 0.62 }); void bowl; let t = 0; const f = S.every(() => { if (++t % 150 === 30) bub(x - 76, y, '我的田先放水！', 80); if (t % 150 === 100) bub(x + 76, y, '我的田先！', 80); });
      come(S, x, y, 2.9, () => { S.off(f); S.say([nar('（田邊，兩個農夫在吵誰的田先放水。信綱在他們中間擺了一張桌子。）'), 信('蒼真，幫我跟那邊那戶人家，借兩副碗筷。')], () => { S.pt('door', 566, 548, '借碗筷', () => { S.rm('door'); G.AU && G.AU.sfx && G.AU.sfx('ui'); let c9 = S.prop(OBJ('banquet_food_tray'), H.x, H.y, { wk: 0.26 }); S.every(() => { c9.x = H.x + H.face * 20; c9.y = H.y + 1; c9.bob = -HK(H.y) * 0.45; }); S.bub(h, '這邊！', 120); come(S, x, y, 2.4, () => { S.drop(c9); S.prop(OBJ('banquet_food_tray'), x - 44, y + 26, { wk: 0.24 }); S.prop(OBJ('banquet_food_tray'), x + 44, y + 26, { wk: 0.24 }); S.say([信('來，先吃飯。吃飽了再吵。'), 甲('……你的田先放水吧。我那邊比較高，晚一點沒關係。'), 乙('……那我幫你把水溝挖深一點。'), 信('好了。碗筷記得還人家。')], () => again(S, e, 1.8, 140)); }); }, { obj: null }); }); }); }, ['W_R03_03']); }
  KD.ROAD = { R, enter, play, random, half, ST };
})();
