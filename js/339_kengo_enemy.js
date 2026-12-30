/* ==========================================================================
 * 檔案    : js/339_kengo_enemy.js
 * 版本    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.828.0  (2026-12-22)　劇情模式水墨：頭目血條全部統一（本傳、外傳、終章、野外頭目、劍豪、龍篇），任務條、提示字、路人說話泡泡換新；修正外傳與終章頭目血條誤用多隻頭目的小字版；窄螢幕血條不再被小地圖蓋住
 * 舊版    : r3.750.0  (2026-12-14)　敵方劍豪第二批：傳七郎鈍器改砸地碎石（不用刀光）、梅軒鎖鏈加粗拖水光＋命中水花＋轉鏈、兔角天狗跳起落風壓與殘影、善鬼抓到時雷閃與摔地
 * 說明    : 一、敵方劍豪（沿用 336 框架）
 *               ・吉岡清十郎（京八流）：快速袈裟連斬、京八流三連斬往前壓、突刺；側移、衝刺貼近。
 *               ・吉岡傳七郎（鐵環木刀）：體型大、走得慢；鐵環砸地（地裂、打斷）、大橫掃（身後也打得到）、蠻衝。
 *               ・小野善鬼（瓶割刀）：蠻力四連斬、抓人（撲上來抓住，摔在地上）；半血以下更快。
 *               ・根岸兔角（天狗）：天狗跳斬（地上先出落點圈，跳到你頭上劈下）、上段斬；一直跳來跳去、殘影。
 *               ・宍戶梅軒（鎖鎌）：甩鏈（鏈子飛出去，打中就把你拉過去）→ 拉回斬、旋轉鎖鏈（周身圈）；保持中距離。
 *           二、合戰守家（93_kassen）：入門後才會出現。
 *               ・第一輪：每場合戰抽一位（抽過的這一輪不再抽），第 3、6、8 波出場；第 3、6 波打到三成血撤退，第 8 波打到跪下為止；每次出場都是滿血。
 *               ・5 位都打過一輪後，第二輪起：每場抽三位（第 3、6、8 波各一位），都不撤退，血量 1.5 倍。
 *               ・討伐令指名的劍豪，下一場合戰一定出場、不撤退。打到跪下＝勝場（難度依合戰難度），道場師範處可再戰。
 *               ・只有主角對付劍豪（劍豪只追主角）；士兵、防禦物的攻擊照樣打得到他。
 *           三、小野善鬼要先打完伊東一刀齋的故事才會出現。
 * 存檔    : rpg.dojo.war = { round, used:[] }；勝場沿用 rpg.dojo.kw
 * 依賴    : 336_kengo（G.KENGO）、93_kassen（G.KASSEN）、335_dojo_board（討伐令 DJ.bdKengoWin／bdKengoWant）
 * ========================================================================== */
'use strict';
(function () {
  const KD = G.KENGO, DJ = G.DOJO, H = G.H, SC = G.SC; if (!KD || !KD.U || !DJ) return;
  const U = KD.U, { play, faceHero, dashIn, sideStep, backStep, guardThen, arc, beam, ring, lane, ghost, spark, dust, crack, slashMark, V, bubble, front, hurt, near, K, rnd, fx, TK } = U;
  const VX = () => G.VX || {}, flash = n => { if (VX().flash) VX().flash(n || 1); };
  /* r3.750.0：招式素材特效（ELFX），用出招者本人當來源（大小跟體型走） */
  const EL = (e, n, x, y, o, l) => { try { const mv0 = e.mv; e.mv = e.mv || {}; G.YSK.ELFX.go(e, n, x, y, Object.assign({ g: 1 }, o || {}), l || 40); e.mv = mv0; } catch (_) {} };
  const fwd = (e, d) => e.x + e.face * K(e.y) * d;
  const EN = { seijuro: ['吉岡清十郎', '清十郎', 1], denshichiro: ['吉岡傳七郎', '傳七郎', 1.1], zenki: ['小野善鬼', '善鬼', 1.1], tokaku: ['根岸兔角', '兔角', 1], baiken: ['宍戶梅軒', '梅軒', 1] };
  for (const k in EN) { KD.NAME[k] = EN[k][0]; KD.SHORT[k] = EN[k][1]; KD.RAT[k] = EN[k][2]; KD.FILE[k] = 'ek_' + k; KD.NPCK[k] = 'n_ek_' + k; KD.regFoe(k); }
  KD.EN = Object.keys(EN);
  const C = { sei: '255,120,90', den: '255,190,120', zen: '200,120,255', tok: '170,230,255', bai: '210,200,170' };
  const LINE = {
    seijuro: { open: '吉岡一門的名聲，今天由我來挽回！', retreat: '……今天到此為止。', down: '怎麼可能……吉岡的劍……', mid: ['京八流！', '吉岡的劍，不是只有名字。'] },
    denshichiro: { open: '哥哥的仇，我來報！', retreat: '嘖，手好痛……下次！', down: '哥……對不起……', mid: ['砸爛你！', '鐵環木刀，碰到就斷！'] },
    zenki: { open: '瓶割刀在我手上！我才是一刀流！', retreat: '哼，刀還在就好。', down: '刀……我的刀……', mid: ['刀在誰手上，誰就是一刀流！', '抓到你了！'] },
    tokaku: { open: '我是天狗！凡人的刀砍不到我！', retreat: '天狗要回山上了，哈哈！', down: '……原來，天狗也會痛。', mid: ['上面！', '天狗飛起來了！'] },
    baiken: { open: '鎖鎌可不是只有刀那麼點長！', retreat: '鏈子纏住了……撤！', down: '這次……又是二刀流的？', mid: ['過來！', '轉起來了！'] } };

  /* ---------- 吉岡清十郎 ---------- */
  const M = KD.M;
  M.seijuro = { spd: 2.4, keep: 1.9, line: LINE.seijuro.mid,
    think(e) { const d = near(e) / K(e.y), r = Math.random(); if (d > 3) return r < 0.5 ? dashIn(e, () => this.kyo(e), 1.2) : this.thrust(e);
      if (r < 0.4) return this.combo(e); if (r < 0.7) return d > 1.8 ? dashIn(e, () => this.kyo(e), 1.1) : this.kyo(e); if (r < 0.85) return this.thrust(e); return sideStep(e, () => this.combo(e)); },
    combo(e) { faceHero(e); play(e, 'atk1', { ak: 1.25, mv: [[60, 300, 0.45]], hits: [{ r: 1.6, m: 0.9, fx: e => arc(e, 1.45, C.sei, { a0: -1.7, a1: 0.9, rot: 0.3 }) }], cut: 420,
      end: e => play(e, 'atk2', { ak: 1.25, mv: [[60, 300, 0.4]], hits: [{ r: 1.6, m: 0.95, fx: e => arc(e, 1.45, C.sei, { a0: 1.3, a1: -1.1, rot: -0.3 }) }], cut: 420,
        end: e => play(e, 'atk3', { ak: 1.15, mv: [[200, 500, 0.5, 0, 1]], hits: [{ r: 1.8, m: 1.2, kb: 2, fx: e => { arc(e, 1.7, C.sei, { a0: -1.8, a1: 1.4, sq: 0.4 }); SC.shake = 3; } }] }) }) }); },
    kyo(e) { faceHero(e); bubble(e, '京八流！'); play(e, 'kyo_slash', { armor: 1, mv: [[100, 1200, 2.2, 0, 1]], hits: [0, 1, 2].map(i => ({ r: 1.6, m: i < 2 ? 0.75 : 1.3, kb: i < 2 ? 0.5 : 2.5, fx: e => { if (!V(e, 'kyo', { i: i * 2, last: i === 2 })) arc(e, 1.5 + i * 0.1, C.sei, { a0: i % 2 ? 1.3 : -1.7, a1: i % 2 ? -1.1 : 0.9, rot: i % 2 ? -0.35 : 0.35 }); if (i === 2) { SC.shake = 4; G.hitstop = 4; } } })) }); },
    thrust(e) { faceHero(e); lane(e, 3.0, 0.7, 20, '255,140,110'); play(e, 'thrust', { armor: 1, mv: [[300, 700, 2.0, 0, 1]], hits: [{ r: 2.4, m: 1.6, kb: 2, fx: e => { const y = e.y - K(e.y) * 0.55; beam(e.x, y, e.x + e.face * K(e.y) * 2.5, y, 4, C.sei, 14); } }] }); },
    react(e) { if (H.act && !e.ka && front(e, 1.6) && Math.random() < 0.3) { guardThen(e, 300, e => { faceHero(e); play(e, 'counter', { ak: 1.15, hits: [{ r: 1.7, m: 1.4, kb: 2, fx: e => arc(e, 1.6, C.sei, { a0: 1.4, a1: -1.2 }) }] }); }); return true; } return false; } };

  /* ---------- 吉岡傳七郎 ---------- */
  M.denshichiro = { spd: 1.6, keep: 1.7, line: LINE.denshichiro.mid,
    think(e) { const d = near(e) / K(e.y), r = Math.random(); if (d > 3) return r < 0.5 ? this.charge(e) : null;
      if (r < 0.35) return this.combo(e); if (r < 0.65) return this.smash(e); if (r < 0.9) return this.sweep(e); return this.charge(e); },
    combo(e) { faceHero(e); play(e, 'atk1', { mv: [[60, 300, 0.3]], hits: [{ r: 1.8, m: 1.1, kb: 1, fx: e => { if (!V(e, 'blunt')) { EL(e, 'kick_impact', fwd(e, 1.0), e.y); dust(fwd(e, 1.0), e.y); } SC.shake = 3; } }], cut: 520,
      end: e => play(e, 'atk3', { armor: 1, mv: [[200, 500, 0.4]], hits: [{ r: 2.0, m: 1.5, kb: 3, fx: e => { if (!V(e, 'blunt', { last: 1 })) { EL(e, 'bone_crush', fwd(e, 1.0), e.y); crack(fwd(e, 1.0), e.y, 1.1); dust(fwd(e, 1.0), e.y, 5); } SC.shake = 6; G.hitstop = Math.max(G.hitstop || 0, 4); } }] }) }); },
    smash(e) { faceHero(e); bubble(e, '砸爛你！'); ring(e.x + e.face * K(e.y) * 1.1, e.y, 1.6, 0.2, '255,120,80', 30, 3);
      play(e, 'iron_smash', { armor: 1, mv: [[100, 450, 0.6]], hits: [{ r: 2.1, m: 2.2, kb: 2, brk: 1, fx: e => { const x = e.x + e.face * K(e.y) * 1.1; if (!V(e, 'tetsu', { x, y: e.y })) { crack(x, e.y, 2.0); EL(e, 'cart_crash', x, e.y); EL(e, 'press_dust', x, e.y, {}, 50); ring(x, e.y, 0.2, 2.0, '255,200,140', 20, 5); dust(x, e.y, 8); } SC.shake = 9; G.hitstop = Math.max(G.hitstop || 0, 7); flash(1); } }] }); },
    sweep(e) { faceHero(e); play(e, 'iron_sweep', { armor: 1, hits: [{ r: 2.3, back: 1.6, m: 1.6, kb: 3, fx: e => { if (!V(e, 'round')) { EL(e, 'cart_crash', fwd(e, 1.1), e.y); EL(e, 'cart_crash', fwd(e, -1.0), e.y); EL(e, 'tail_dust', e.x, e.y); dust(e.x, e.y, 6); } SC.shake = 5; } }] }); },
    charge(e) { faceHero(e); lane(e, 3.2, 1.0, 24, '255,150,90'); play(e, 'dash', { ak: 0.9, armor: 1, mv: [[120, 440, 3.0, (H.y - e.y) * 0.9, 1]], hits: [{ at: 300, r: 1.4, m: 1.2, kb: 3, fx: e => dust(e.x, e.y, 6) }], end: e => this.combo(e) }); },
    react(e) { return false; } };

  /* ---------- 小野善鬼 ---------- */
  M.zenki = { spd: 2.3, keep: 1.6, lowSpd: 1.2, line: LINE.zenki.mid,
    think(e) { const d = near(e) / K(e.y), r = Math.random(); if (d > 2.8) return r < 0.6 ? dashIn(e, () => this.brute(e), 1.1) : this.grab(e);
      if (r < 0.45) return this.brute(e); if (r < 0.7) return this.grab(e); return this.combo(e); },
    combo(e) { faceHero(e); play(e, 'atk1', { ak: 1.2, mv: [[60, 300, 0.5]], hits: [{ r: 1.7, m: 1.0, fx: e => arc(e, 1.6, C.zen, { a0: -1.8, a1: 0.9, sq: 0.6 }) }], cut: 430,
      end: e => play(e, 'atk2', { ak: 1.2, mv: [[60, 300, 0.45]], hits: [{ r: 1.7, m: 1.05, fx: e => arc(e, 1.6, C.zen, { a0: 1.3, a1: -1.1 }) }], cut: 430, end: e => this.brute(e) }) }); },
    brute(e) { faceHero(e); play(e, 'brute_combo', { armor: 1, mv: [[100, 1000, 2.0, 0, 1]], hits: [0, 1, 2, 3].map(i => ({ r: 1.6, m: i < 3 ? 0.65 : 1.4, kb: i < 3 ? 0.4 : 3, fx: e => { arc(e, 1.5, C.zen, { a0: i % 2 ? 1.3 : -1.8, a1: i % 2 ? -1.2 : 1.0, sq: 0.55, life: 10 }); if (i === 3) { SC.shake = 6; G.hitstop = 4; if (!V(e, 'kame', { x: e.x + e.face * K(e.y) * 0.8, y: e.y })) crack(e.x + e.face * K(e.y) * 0.8, e.y, 1.1); } } })) }); },
    grab(e) { faceHero(e); bubble(e, '抓到你了！'); lane(e, 2.6, 0.8, 22, '200,120,255');
      play(e, 'grab', { armor: 1, mv: [[200, 520, 2.2, (H.y - e.y) * 0.8, 1]], hits: [{ r: 1.4, m: 1.8, kb: 0, brk: 1, fx: e => { spark(e.x + e.face * K(e.y) * 0.5, e.y, 12); },
        onHit: e => { G.hitstop = Math.max(G.hitstop || 0, 6); V(e, 'grab', { x: H.x, y: H.y }) || EL(e, 'lightning_strike', H.x, H.y); flash(1); G.STORY.later(10, () => { H.x = e.x + e.face * K(e.y) * 0.9; SC.shake = 8; crack(H.x, H.y, 1.6); if (!V(e, 'blunt', { last: 1 })) { dust(H.x, H.y, 8); EL(e, 'cart_crash', H.x, H.y); } G.hitstop = 6; }); } }] }); },
    react(e) { if (H.act && !e.ka && front(e, 1.8) && Math.random() < 0.3) { this.brute(e); return true; } return false; } };

  /* ---------- 根岸兔角 ---------- */
  M.tokaku = { spd: 2.8, keep: 2.2, line: LINE.tokaku.mid,
    think(e) { const r = Math.random(); if (r < 0.4) return this.leap(e); if (r < 0.65) return dashIn(e, () => this.combo(e), 1.1); if (r < 0.85) return this.high(e); return backStep(e, 1.6, () => this.leap(e)); },
    combo(e) { faceHero(e); play(e, 'atk1', { ak: 1.3, mv: [[60, 300, 0.45]], hits: [{ r: 1.55, m: 0.85, fx: e => arc(e, 1.4, C.tok, { a0: -1.6, a1: 0.9 }) }], cut: 400,
      end: e => play(e, 'atk2', { ak: 1.3, mv: [[60, 300, 0.4]], hits: [{ r: 1.55, m: 0.9, fx: e => arc(e, 1.4, C.tok, { a0: 1.2, a1: -1.0 }) }], cut: 400, end: e => Math.random() < 0.6 ? backStep(e, 1.5, () => this.leap(e)) : null }) }); },
    leap(e) { faceHero(e); bubble(e, '上面！'); const tx = H.x, ty = H.y, x0 = e.x, y0 = e.y; ring(tx, ty, 1.4, 0.2, '170,230,255', 40, 3);
      V(e, 'tenUp') || EL(e, 'wing_gust', e.x, e.y); play(e, 'tengu_leap', { armor: 1, hits: [{ r: 1.3, back: 1.0, m: 1.9, kb: 2.5, brk: 1, fx: e => { if (!V(e, 'tenDn', { x: e.x, y: e.y })) { ring(e.x, e.y, 0.2, 1.8, '200,240,255', 20, 5); EL(e, 'spin_gust', e.x, e.y); EL(e, 'leaf_smoke', e.x, e.y, {}, 50); dust(e.x, e.y, 8); } SC.shake = 6; G.hitstop = 5; } }] });
      const a = e.ka; if (a) a.mv = []; e.leapF = { x0, y0, tx: tx - e.face * K(ty) * 0.3, ty, t0: G.t }; },
    leapStep(e) { const L = e.leapF; if (!L || !e.ka || e.ka.an !== 'tengu_leap') { e.leapF = null; e.lift = 0; return; } const el = (G.t - e.ka.t0) * TK * e.ka.ak, k = Math.max(0, Math.min(1, (el - 250) / 450));
      e.x = L.x0 + (L.tx - L.x0) * k; e.y = L.y0 + (L.ty - L.y0) * k; if (G.t % 3 === 0 && k > 0 && k < 1) ghost(e, 12, 1); },
    high(e) { faceHero(e); play(e, 'high_guard_cut', { armor: 1, mv: [[150, 450, 0.6]], hits: [{ r: 1.8, m: 1.5, kb: 2, fx: e => { arc(e, 1.7, C.tok, { a0: -2.2, a1: 0.7, sq: 0.8 }); G.hitstop = 3; } }] }); },
    react(e) { if (H.act && !e.ka && front(e, 1.7) && Math.random() < 0.35) { backStep(e, 1.8, () => this.leap(e)); return true; } return false; } };

  /* ---------- 宍戶梅軒 ---------- */
  const chainImg = new Image(); chainImg.src = 'a/p/kg_fx_chain.webp?v=' + (G.VER || 1);
  function chainFx(e, len, life) { const x = e.x + e.face * K(e.y) * 0.3, y = e.y - K(e.y) * 0.6, f = e.face; fx((q, c) => { if (!chainImg.complete) return; const k = q.t < life * 0.4 ? q.t / (life * 0.4) : 1 - (q.t - life * 0.4) / (life * 0.6), L = len * K(e.y) * Math.max(0, k), fr = Math.floor(q.t / 2) % 8;
      c.save(); c.translate(x, y); c.scale(f, 1); c.drawImage(chainImg, (fr % 2) * 307, Math.floor(fr / 2) * 72, 307, 72, 0, -K(e.y) * 0.2, Math.max(1, L), K(e.y) * 0.4); c.restore(); }, life);
    EL(e, 'water_jet', x, e.y, {}, life + 8); }   /* r3.750.0：鎖鏈加粗、拖水色光尾 */
  /* r3.750.0：轉鏈：鎖鏈繞身體轉一圈（同一張鎖鏈圖） */
  function chainSpin(e) { const y = e.y - K(e.y) * 0.5, life = 20; fx((q, c) => { if (!chainImg.complete) return; const a = q.t / life * Math.PI * 2.2 * e.face, L = 1.9 * K(e.y), fr = Math.floor(q.t / 2) % 8, al = q.t < life * 0.7 ? 1 : 1 - (q.t - life * 0.7) / (life * 0.3);
      c.save(); c.globalAlpha = Math.max(0, al); c.translate(e.x, y); c.scale(1, 0.45); c.rotate(a); c.drawImage(chainImg, (fr % 2) * 307, Math.floor(fr / 2) * 72, 307, 72, 0, -K(e.y) * 0.2, L, K(e.y) * 0.4); c.restore(); }, life); }
  M.baiken = { spd: 2.1, keep: 2.6, line: LINE.baiken.mid,
    think(e) { const d = near(e) / K(e.y), r = Math.random(); if (d > 4.5) return dashIn(e, null, 3.0);
      if (d > 2.0 && r < 0.55) return this.chain(e); if (d < 1.8 && r < 0.45) return this.spin(e); if (r < 0.75) return this.combo(e); return backStep(e, 1.4, () => this.chain(e)); },
    combo(e) { faceHero(e); play(e, 'atk1', { ak: 1.15, mv: [[60, 300, 0.4]], hits: [{ r: 1.7, m: 0.95, fx: e => arc(e, 1.5, C.bai, { a0: -1.6, a1: 0.9 }) }], cut: 440,
      end: e => play(e, 'atk3', { ak: 1.1, mv: [[200, 500, 0.4]], hits: [{ r: 1.9, m: 1.2, kb: 2, fx: e => { arc(e, 1.8, C.bai, { a0: -1.8, a1: 1.4, sq: 0.4 }); SC.shake = 3; } }] }) }); },
    chain(e) { faceHero(e); bubble(e, '過來！'); lane(e, 4.2, 0.6, 22, '210,200,170');
      play(e, 'chain_throw', { armor: 1, hits: [{ r: 4.3, m: 1.0, kb: 0, fx: e => V(e, 'maThr', { x: e.x + e.face * K(e.y) * 4.2, y: e.y }) || chainFx(e, 4.2, 22), onHit: e => { const tx = e.x + e.face * K(e.y) * 1.0; V(e, 'maTie', { e: H, x: H.x, y: H.y, life: 26 }) || EL(e, 'landing_splash', H.x, H.y); G.hitstop = Math.max(G.hitstop || 0, 4); for (let i = 0; i < 8; i++) G.STORY.later(i, () => { const nx = H.x + (tx - H.x) * 0.3; if (SC.walkable(nx, H.y)) H.x = nx; if (i % 3 === 0) dust(H.x, H.y); }); H.act = null; G.STORY.later(12, () => { e.ka = null; this.pull(e); }); } }] }); },
    pull(e) { faceHero(e); play(e, 'pull_cut', { armor: 1, hits: [{ r: 1.8, m: 1.6, kb: 2.5, fx: e => { arc(e, 1.7, C.bai, { a0: 1.4, a1: -1.6, sq: 0.6 }); if (front(e, 1.8)) V(e, 'maCut', { x: H.x, y: H.y }); G.hitstop = 5; SC.shake = 4; } }] }); },
    spin(e) { faceHero(e); bubble(e, '轉起來了！'); ring(e.x, e.y, 2.0, 0.3, '210,200,170', 22, 3);
      play(e, 'spin', { armor: 1, hits: [{ r: 1.9, back: 1.9, m: 1.5, kb: 3, fx: e => { if (!V(e, 'whirl')) { EL(e, 'waterspout', e.x, e.y, {}, 36); EL(e, 'spin_gust', e.x, e.y); } chainSpin(e); SC.shake = 4; } }] }); },
    react(e) { if (H.act && !e.ka && front(e, 1.6) && Math.random() < 0.35) { this.spin(e); return true; } return false; } };

  /* 兔角跳躍：每格位置（336 kStep 會呼叫 tick） */
  M.tokaku.tick = e => { if (e.leapF) M.tokaku.leapStep(e); };

  /* ---------- 劇情殼（只用來再戰列表）、夥伴感想、再戰開場 ---------- */
  for (const k in EN) KD.STORY[k] = KD.STORY[k] || { ch: 99, rank: 99, need: () => false, maps: [], scene: [], duel: { open: LINE[k].open, post: [say(KD.NAME[k], LINE[k].down)] } };
  function say(who, text) { return { who, text }; }
  Object.assign(KD.RE, { seijuro: LINE.seijuro.open, denshichiro: LINE.denshichiro.open, zenki: LINE.zenki.open, tokaku: LINE.tokaku.open, baiken: LINE.baiken.open });
  for (const k in EN) KD.PT[k] = KD.PT[k] || {};
  DJ.kengoPool = () => KD.EN.filter(k => k !== 'zenki' || (KD.ks('ittosai').won));

  /* ======================= 合戰守家 ======================= */
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const W = () => { const o = DJ.st(); return o.war || (o.war = { round: 1, used: [] }); };
  const KZ = { on: null };
  function plan(c) { const w = W(), pool = DJ.kengoPool(); if (!pool.length || !DJ.st().on) return null; const want = DJ.bdKengoWant && DJ.bdKengoWant();
    let L; if (w.round <= 1) { let left = pool.filter(k => !w.used.includes(k)); if (!left.length) { w.round = 2; w.used = []; return plan(c); } const k = want && pool.includes(want) ? want : pick(left); L = [k, k, k]; }
    else { const P = pool.slice().sort(() => Math.random() - 0.5); L = [P[0], P[1 % P.length], P[2 % P.length]]; if (want && pool.includes(want)) L[2] = want; }
    G.SAVE.markDirty(); return { L, r2: w.round > 1, want, waves: { 3: 0, 6: 1, 8: 2 }, done: {}, e: null }; }
  function spawnWar(c, P, w) { const id = P.L[P.waves[w]], type = 'kg_' + id; if (!id || !LINE[id]) return; (G.QST.load([type]) || Promise.resolve()).then(() => { if (!G.KASSEN.c || G.KASSEN.c !== c || c.done) return;
      const di = (c.diff || 0) + 1, S0 = KD.spec(id, di, 'mini'), k = K(H.y), x = H.x + (H.face || 1) * k * 3.5, q = (SC.snap && SC.snap(x, H.y, 'open', 260)) || [x, H.y];
      if (KD.outer) KD.outer(); const e = G.spawnOni(q[0], q[1], 0, S0.lv, type); if (!e) return; const hpK = P.r2 ? 1.5 : 1;
      Object.assign(e, { kid: id, name: KD.NAME[id], hp: Math.round(S0.hp * hpK), hpMax: Math.round(S0.hp * hpK), stg: S0.hp / 90 * 1.5, atk: S0.atk, lv: S0.lv, def: G.LVS.def(S0.lv), sp: S0.sp, noDrop: 1, noExp: 1, kz: 1, kzh: false, cd: 50, kgWar: { w, retreat: !P.r2 && w < 8 && id !== P.want } });
      if (e.r0) e.ratio = e.r0 = KD.RAT[id]; P.e = e; try { G.BESTIARY && G.BESTIARY.pSee('ek_' + id); } catch (x) {} G.UI.banner('敵方劍豪　' + KD.NAME[id], e.kgWar.retreat ? '打到三成就會撤退' : '出陣！'); bubble2(e, id === 'zenki' && G.QST && G.QST.isDone && G.QST.isDone('kga_ittosai') ? '這是工作。別放水。' : LINE[id].open); }); }
  function bubble2(e, t) { G.STORY.later(20, () => { if (G.KENGO.on) return; KZ.bub = { e, t, life: 150 }; }); }
  (function hkS() { if (!G.step) return setTimeout(hkS, 80); const s0 = G.step; G.step = function () { const r = s0.apply(this, arguments); const K0 = G.KASSEN, c = K0 && K0.on && K0.c; if (KZ.bub && --KZ.bub.life <= 0) KZ.bub = null;
    if (!c || c.done) { if (KZ.on) { KZ.on = null; } return r; } if (G.mode !== 'play') return r;
    if (!KZ.on || KZ.on.c !== c) { KZ.on = { c, P: plan(c) }; if (KZ.on.P) { const w = W(); if (w.round <= 1) { w.used.push(KZ.on.P.L[0]); } } }
    const P = KZ.on.P; if (!P) return r;
    if (c.ph === 'wave' && P.waves[c.wave] !== undefined && !P.done[c.wave] && c.ready && c.t > 0) { const w = c.wave; P.done[w] = 1; G.STORY.later(240, () => spawnWar(c, P, w)); }   /* w 要先存起來：240 格後波數可能已經變了 */
    const e = P.e; if (e && G.E.includes(e)) {
      if (e.kgWar.retreat && e.hp <= e.hpMax * 0.3 && !e.kDown) { bubble2(e, LINE[e.kid].retreat); if (VX().smoke) VX().smoke({ x: e.x, y: e.y, z: 0.5 * K(e.y), n: 10 }); G.E.splice(G.E.indexOf(e), 1); P.e = null; G.UI.toast(KD.NAME[e.kid] + '撤退了'); }
      else if (e.kDown && G.t - e.kDown > 70) { const id = e.kid; KZ.bub = { e, t: LINE[id].down, life: 150 }; G.E.splice(G.E.indexOf(e), 1); P.e = null; const di = (c.diff || 0) + 1;
        if (KD.won) KD.won(id); DJ.win(id, di); if (DJ.bdKengoWin) DJ.bdKengoWin(id); if (KD.gear) KD.gear(id, di); G.UI.banner('擊退劍豪　' + KD.NAME[id], '道場師範處可再戰'); } }
    return r; }; })();
  /* 合戰中劍豪說話的泡泡 */
  (function hkU() { if (!G.UI || !G.UI.draw) return setTimeout(hkU, 80); const u0 = G.UI.draw; G.UI.draw = function () { const r = u0.apply(this, arguments); const b = KZ.bub; if (!b || G.mode !== 'play') return r;
    try { const p = SC.overPt(b.e, K(b.e.y) * 1.2); G.SUMI.bub(p.x, G.SUMI.bubY(p.y), b.t, { a: b.life / 20, z: 13, keep: 1, max: 260 * G.FS() }); } catch (x) {} return r; }; })();
  KD.war = { W, plan, KZ };

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page || !I.page._kg) return setTimeout(hkT, 500); if (I.page._ek) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'dojo') return r;
    try { u.head('敵方劍豪（第五批測試）'); u.grid(KD.EN.map(id => ['決鬥：' + KD.NAME[id], () => { G.MENU && G.MENU.close && G.MENU.close(); G.STORY.later(20, () => KD.start(id, { di: 2, open: LINE[id].open, onWin: () => { KD.won(id); DJ.win(id, 2); } })); }])
      .concat([['合戰劍豪：第二輪', () => { const w = W(); w.round = 2; w.used = []; G.SAVE.markDirty(); G.UI.toast('下一場合戰起是第二輪'); }], ['合戰劍豪：重置', () => { DJ.st().war = { round: 1, used: [] }; G.SAVE.markDirty(); G.UI.toast('已重置'); }]]), u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._ek = 1; I.page._kgg = 1; I.page._kg = 1; I.page._dj4 = 1; I.page._dj3 = 1; I.page._dj2 = 1; I.page._dj = 1; })();
})();
