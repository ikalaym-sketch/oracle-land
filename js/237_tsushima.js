/* ==========================================================================
 * 神諭之地 — 237_tsushima.js
 * 版本    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 對馬・壹岐外傳：怪、劇情、蚩尤、鬼
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           2180　236_ts_mobs
 *           2190　237_ts_story
 *           2200　238_ts_chiyou
 *           2210　239_ts_oni
 * ========================================================================== */

/* ■ 236_ts_mobs
 * 說明    : 一、登場：怨靈兵出現時先播「爬出沙地」（約 1.2 秒，這段不動也不出手）。死亡動作已含化成海沫。
 *           二、長槍兵・盾槍陣：附近最多 3 名長槍兵一起舉盾推進（進場 → 持盾推進循環 → 收勢），推進路線先亮預警，被撞到會擊退。
 *           三、弓兵・三人齊射：附近最多 3 名弓兵同時拋射，每支箭的落點先亮預警圈，箭落地才判定。普攻＝一般遠程單發。
 *           四、震天雷手・投擲陶彈：拋物線丟出旋轉的陶彈，落點先亮預警，落地爆炸。普攻＝近身揮刀。
 *           ・招式都走 139_foeai 的出招流程（e.mv），畫面動作由 03_actors 的 e.mv.an 播；職業本身的第二招關掉，避免跟專屬招式重疊。
 * 依賴    : 139_foeai（G.FOEAI.U／MV、YSK.tryS 入口）、205_yskill（G.YSK）、03_actors（drawOni 的 mv.an／_an）、12_anim
 */
G.MOD(2180, '236_ts_mobs', (function () {
  'use strict';
  const SC = G.SC, A = G.ANIM, TK = 1000 / 60, HH = G.FN.hh, S = G.FN.depth, ctx = G.ctx, rnd = G.FN.rnd;
  const IS = t => /^ts_yuan_/.test(t || ''), U = () => G.FOEAI && G.FOEAI.U, unit = e => G.enemyUnit && G.enemyUnit(e.type);
  const FXL = [], PRJ = [];
  const CK = () => (G.CURFOE && G.FOERK ? G.FOERK(G.CURFOE) : 1);   /* r3.600.0：判定、預警、出招距離跟特效一起依體型放大（目前在跑的那隻） */
  const kOf = y => HH() * S(y) * CK();
  const scOf = (u, y) => HH() * S(y) / (u.vm || 196);   /* 特效與角色同一套像素比例 */
  function fx(u, name, x, y, o) { const r = u && u.fx && u.fx[name]; if (!r) return null; o = o || {}; { const ce = G.CURFOE, rk = ce && G.FOERK ? G.FOERK(ce) : 1; if (rk > 1 && !o._rk) o = Object.assign({}, o, { k: (o.k || 1) * rk, sc: rk, _rk: 1 }); }   /* r3.599.0：特效依體型放大 */ { const EL = G.YSK && G.YSK.ELFX; if (EL && EL.ext && EL.ext(name, x, y, o)) return null; }   /* r3.573.0：先用 Gemini 特效（205 ELFX.ext），沒接到才播舊圖 */ const it = { u, r, x, y, t: 0, life: o.life || Math.ceil(A.dur(r) / TK), loop: o.loop, flip: !!o.flip, k: o.k || 1, a: o.a || 1 }; FXL.push(it); return it; }
  const rel = (e, rec) => { const r = rec && rec.rel, s = e._sc || scOf(unit(e) || {}, e.y); return r ? [e.x + e.face * r[0] * s, r[1] * s] : [e.x + e.face * kOf(e.y) * 0.3, kOf(e.y) * 0.6]; };
  /* 動作時間：直接指定這一格要播到第幾毫秒 */
  const setMs = (m, ms) => { m.ak = 1; m.ta = m.t - ms / TK; };
  const busy = o => o.mv || o.st !== 'walk' || o.delay > 0 || o.stun > 0 || o.hp <= 0;
  const mates = (e, n, r) => G.E.filter(o => o !== e && o.type === e.type && !busy(o) && Math.hypot(o.x - e.x, o.y - e.y) < r).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y)).slice(0, n);

  /* ============ 招式 ============ */
  const MV = {
    /* 長槍：盾槍陣（進場 0～300ms、推進循環 300～700ms、收勢 700～1000ms） */
    ts_wall: { step(e, m) { const F = U(), k = kOf(e.y);
        if (m.t <= m.W) { setMs(m, 300 * m.t / m.W); return false; }
        const q = m.t - m.W;
        if (q <= m.n) { setMs(m, 300 + (q * TK) % 400); const u = Math.min(1, q / m.n); F.glide(e, m, m.sx + (m.x1 - m.sx) * u, m.sy + (m.y1 - m.sy) * u, m.L, m.n);
          if (!m.hit && F.inCirc(e.x + e.face * k * 0.45, e.y, k * 0.55)) { m.hit = 1; F.hurt(e, 1.0, 0.6); }
          if (q % 12 === 0) F.dust(e.x - e.face * k * 0.2, e.y); return false; }
        setMs(m, Math.min(1000, 700 + (q - m.n) * TK)); return q - m.n > 300 / TK + 6; } },
    /* 弓：三人齊射（拉弓到第 6 格放箭＝500ms） */
    ts_volley: { step(e, m) { const u = unit(e);
        if (m.t <= m.W) { setMs(m, 500 * m.t / m.W); if (m.t === m.W) { const p = rel(e, u && u.act.skill); PRJ.push({ k: 'arrow', e, u, x0: p[0], y0: e.y, z0: p[1], x1: m.tx, y1: m.ty, t: 0, n: 40, h: kOf(m.ty) * 2.6, r: kOf(m.ty) * 0.55, m: 0.9, warn: m.warn }); } return false; }
        setMs(m, Math.min(1000, 500 + (m.t - m.W) * TK)); return m.t > m.W + 500 / TK + 4; } },
    /* 震天雷：投擲陶彈（第 6 格放手＝500ms） */
    ts_bomb: { step(e, m) { const u = unit(e);
        if (m.t <= m.W) { setMs(m, 500 * m.t / m.W); if (m.t === m.W) { const p = rel(e, u && u.act.skill); PRJ.push({ k: 'bomb', e, u, x0: p[0], y0: e.y, z0: p[1], x1: m.tx, y1: m.ty, t: 0, n: 36, h: kOf(m.ty) * 1.8, r: kOf(m.ty) * 0.8, m: 1.2, warn: m.warn }); } return false; }
        setMs(m, Math.min(1000, 500 + (m.t - m.W) * TK)); return m.t > m.W + 500 / TK + 4; } } };
  (function hkMV() { const FA = G.FOEAI; if (!FA || !FA.MV) return G.WAIT(hkMV, 60); Object.assign(FA.MV, MV); })();

  function begin(e, k, Wf, o) { const F = U(); F.begin(e, k, Wf, o); e.mv.an = 'skill'; e.mv.ak = 1; e.mv.ta = 0; }
  /* 出招判斷：d＝與主角距離（身高倍數） */
  function tryTs(e, d) { if (busy(e) || G.H.hp <= 0) return false; const F = U(); if (!F) return false; if (G.t < (e._tsCd || 0)) return false; const T = F.tgt(), k = kOf(e.y);
    if (e.type === 'ts_yuan_spear') { if (d < 1.4 || d > 5) return false; if (G.E.some(o => o.mv && o.mv.k === 'ts_wall' && o.st !== 'dead')) return false;
      const team = [e].concat(mates(e, 2, k * 3.5)), a = Math.atan2(T.y - e.y, T.x - e.x), L = k * Math.min(3.2, d + 0.8), Wf = F.wk(e, 34);
      team.forEach((o, i) => { const sx = o.x, sy = o.y, x1 = sx + Math.cos(a) * L, y1 = sy + Math.sin(a) * L * 0.6, n = Math.max(30, Math.round(L / (2.75 * 0.7 * S(o.y))));
        begin(o, 'ts_wall', Wf, { sx, sy, x1, y1, L, n }); o.face = Math.cos(a) < 0 ? -1 : 1; F.lane(o, sx, sy, x1, y1, k * 0.6, Wf); o._tsCd = G.t + 600 + i * 40; });
      return true; }
    if (e.type === 'ts_yuan_bow') { if (d < 2.2 || d > 7.5) return false;
      const team = [e].concat(mates(e, 2, k * 4)), Wf = F.wk(e, 40), life = Wf + 44;
      team.forEach((o, i) => { const tx = T.x + (i ? rnd(-0.7, 0.7) * k : 0), ty = T.y + (i ? rnd(-14, 14) : 0), p = (SC.snap && SC.snap(tx, ty, 'walk', 60)) || [tx, ty];
        const warn = { x: p[0], y: p[1], t: 0, life, u: unit(o) }; WARN.push(warn); F.circ(null, p[0], p[1], k * 0.55, life);
        begin(o, 'ts_volley', Wf, { tx: p[0], ty: p[1], warn }); o.face = p[0] < o.x ? -1 : 1; o._tsCd = G.t + 540 + i * 30; });
      return true; }
    if (e.type === 'ts_yuan_bomb') { if (d < 2 || d > 6.5) return false; const Wf = F.wk(e, 42), life = Wf + 40, p = (SC.snap && SC.snap(T.x, T.y, 'walk', 60)) || [T.x, T.y];
      const warn = { x: p[0], y: p[1], t: 0, life, u: null }; F.circ(null, p[0], p[1], k * 0.8, life); begin(e, 'ts_bomb', Wf, { tx: p[0], ty: p[1], warn }); e._tsCd = G.t + 480; return true; }
    return false; }
  const WARN = [];
  (function hkY() { const Y = G.YSK; if (!Y || !Y.tryS) return G.WAIT(hkY, 60); const t0 = Y.tryS.bind(Y);
    Y.tryS = function (e, d) { if (e && IS(e.type)) { if (!e._tsI) { e._tsI = 1; e._m2 = 1e12; e._m3 = 1e12; e._tsCd = G.t + 120 + Math.random() * 180; } return tryTs(e, d); } return t0(e, d); }; })();

  /* ============ 登場：爬出沙地 ============ */
  (function hkO() { if (!G.oniStep) return G.WAIT(hkO, 60); const os0 = G.oniStep;
    G.oniStep = function (e) { if (e && IS(e.type) && !e._tsR && !(e.delay > 0) && e.st !== 'dead') { e._tsR = 1; const u = unit(e), r = u && u.act.rise;
        if (r && e.noRise !== true) { const n = Math.ceil(A.dur(r) / TK); e._an = { n: 'rise', t0: G.t, u: G.t + n }; G.ANLOCK(e, n); if (G.FX) G.FX.push({ k: 'dust', x: e.x, y: e.y, t: 0, life: 24 }); } }
      return os0.apply(this, arguments); }; })();

  /* ============ 投射物：拋物線（箭、陶彈） ============ */
  function prjStep() { const c0 = G.CURFOE; try { for (let i = PRJ.length - 1; i >= 0; i--) { const p = PRJ[i]; G.CURFOE = p.e || null; p.t++; const q = Math.min(1, p.t / p.n);
      if (q < 1) continue; PRJ.splice(i, 1); if (p.warn) p.warn.t = p.warn.life;
      const H = G.H, inR = (T) => Math.hypot(T.x - p.x1, (T.y - p.y1) / 0.42) < p.r;
      if (H.hp > 0 && inR(H)) { const hp0 = H.hp; G.hurtHero(p.e.atk * p.m, p.x1); if (p.k === 'bomb' && H.hp < hp0 && G.knockHero) G.knockHero(p.x1, p.y1, 0.5); }
      const P = G.PARTY && G.PARTY.list; if (P) for (const t of P) if (t.hp > 0 && t.st !== 'down' && inR(t)) G.PARTY.hurt(t, p.e.atk * p.m * 0.8, p.x1, p.e);
      if (p.k === 'bomb') { fx(p.u, 'fx_bomb_burst', p.x1, p.y1, { k: 2 }); SC.shake = Math.max(SC.shake || 0, 6); if (G.AU) G.AU.sfx && G.AU.sfx('boom'); }
      else if (G.FX) G.FX.push({ k: 'dust', x: p.x1, y: p.y1, t: 0, life: 14 }); } } finally { G.CURFOE = c0; }
    for (let i = WARN.length - 1; i >= 0; i--) if (++WARN[i].t >= WARN[i].life) WARN.splice(i, 1);
    for (let i = FXL.length - 1; i >= 0; i--) if (++FXL[i].t >= FXL[i].life) FXL.splice(i, 1); }
  function pos(p) { const q = Math.min(1, p.t / p.n), x = p.x0 + (p.x1 - p.x0) * q, y = p.y0 + (p.y1 - p.y0) * q, z = p.z0 * (1 - q) + 4 * p.h * q * (1 - q); return [x, y, z]; }
  function draw() {
    for (const w of WARN) { if (!w.u || !w.u.fx || !w.u.fx.fx_volley_warning) continue; const r = w.u.fx.fx_volley_warning, fr = A.frameAt({ f: r.f, loop: true }, w.t * TK), a = Math.min(1, w.t / 8, (w.life - w.t) / 4);
      A.draw(w.u, fr, w.x, w.y, scOf(w.u, w.y) * 1.1, false, a * 0.9); }
    for (const p of PRJ) { const [x, y, z] = pos(p), sc = scOf(p.u, y);
      /* 影子 */ if (G.shE) G.shE(ctx, x, y, 6 * S(y), 2.4 * S(y), null, .22);
      if (p.k === 'arrow') { const r = p.u.fx && p.u.fx.arrow; if (!r) continue; const p2 = pos({ x0: p.x0, y0: p.y0, z0: p.z0, x1: p.x1, y1: p.y1, h: p.h, n: p.n, t: p.t + 1 }), ang = Math.atan2((p2[1] - p2[2]) - (y - z), p2[0] - x);
        ctx.save(); ctx.translate(x, y - z); ctx.rotate(ang); A.draw(p.u, r.f[0], 0, 0, sc * 2, false, 1); ctx.restore(); }
      else { const r = p.u.fx && p.u.fx.fx_ceramic_bomb; if (!r) continue; { const EL = G.YSK && G.YSK.ELFX; if (EL && EL.prjAt && EL.prjAt('fx_ceramic_bomb', p, x, y - z, y, p.x1 - p.x0, 0, p.t, p.n + 10, p.e)) continue; }   /* r3.573.0 */ A.draw(p.u, A.frameAt({ f: r.f, loop: true }, p.t * TK), x, y - z, sc * 2.2, false, 1); } }
    for (const it of FXL) { const fr = it.loop ? A.frameAt({ f: it.r.f, loop: true }, it.t * TK) : A.frameAt(it.r, it.t * TK); A.draw(it.u, fr, it.x, it.y, scOf(it.u, it.y) * it.k, it.flip, it.a * Math.min(1, (it.life - it.t) / 5)); } }
  (function hkH() { if (!G.heroStep) return G.WAIT(hkH, 60); const hs0 = G.heroStep; G.heroStep = function () { if (PRJ.length || WARN.length || FXL.length) { try { prjStep(); } catch (x) { PRJ.length = 0; } } return hs0.apply(this, arguments); }; })();
  (function hkD() { if (!G.drawFx) return G.WAIT(hkD, 60); const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); if (PRJ.length || WARN.length || FXL.length) { try { draw(); } catch (x) {} } return r; }; })();
  /* 換圖清空 */
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { PRJ.length = 0; WARN.length = 0; FXL.length = 0; return en0.apply(this, arguments); }; })();
}));

/* ■ 237_ts_story
 * 說明    : 外傳「來自遠方的神話」完（gd_end）後開放，任務章節＝第 14 組「外傳　對馬・壹岐」。
 *           ts_m1　古老的島（第 1～3 場：港口船長出航 → T01 登陸 → 守濱亡魂現身 → 與亡魂一起守濱 3 波）
 *           ts_m2　指南車（第 4～5 場：T02 海中鳥居下的人偶、文也的信、找車輪與底座、組裝）
 *           ts_m3　金田城跡（第 6～7 場，蚩尤；第二批接）
 *           ts_m4　壹岐（第 8～10 場：小茂田濱的船 → T04 廢村鬼凧 → T05 景隆之弓）
 *           ts_m5　鬼之窟（第 11～12 場，窟之鬼王；第三批接）
 *           往返：港口船長「出航」（對馬／壹岐）；T01 棧橋、T04 海邊的船可回港口或往另一座島。
 *           守濱同戰：宗助國的亡魂在守點時一起作戰（射出靈光箭、偶爾騎馬衝鋒），不會倒下。
 *           小雪進度對話：神社找小雪 →「聊聊島上的事」（K27～K32）。
 *           指南車：本體與零件圖還沒到，零件先用文字；人偶手臂（八方向）沿用 B9 素材。
 * 旗標    : ts_open → ts_landing → ts_beach → ts_figure → ts_wheel／ts_base → ts_chariot → ts_chiyou → ts_tsushima_end → ts_iki → ts_kite → ts_bow → ts_oni → ts_end；ts_k（小雪說過的段）
 * 依賴    : 53_quest、225_gaiden（隊伍台詞寫法）、236_ts_mobs（怨靈兵）、20_npc（AMB：亡魂 NPC）、58_forge（神社小雪選單 shrineCh）、52_hub（章節／行旅繪圖）
 */
G.MOD(2190, '237_ts_story', (function () {
  'use strict';
  const Q = G.QST; if (!Q || !Q.add) return;
  const F = G.FN.flags, SC = G.SC, act = Q.act, A = G.ANIM, ctx = G.ctx, TK = 1000 / 60, HH = G.FN.hh;
  const say = G.FN.say, nar = G.FN.nar;
  const 船 = t => say('gd_captain', t);
  const flag = k => Object.assign(act(() => { F()[k] = 1; G.SAVE.markDirty(); }), { _flag: k });   /* r3.488.0：_flag＝測試跳章補旗標用 */
  const go = (to, at) => act(() => { SC.trans = { t: 0, to, at: at || null }; });
  const gdTrue = () => !!((F().endSeen_true || F().ending === 'true') && F().ng2_done);   /* r3.713.0：雪與道滿要等「雪的歸來」之後才在場 */
  const PN = { shiro: '白丸', kuzuha: '葛葉', ibaraki: '茨木', hayate: '颯', shion: '汐音', yorimitsu: '源賴光', enno: '役小角', takemikazuchi: '建御雷' };
  const team = () => ((G.PARTY && G.PARTY.list) || []).map(P => P.id).filter(id => PN[id]);
  /* 〔隊伍〕：隊伍第一位說；沒帶人就白丸 */
  const any = (t, w) => () => { const L = team(); return say(L.length ? PN[L[0]] : G.DOGHERE() ? '白丸' : w || G.SOLOWHO(), t); };
  const moment = d => () => { const L = team().filter(i => d[i]); return (L.length ? L : G.DOGHERE() ? ['shiro'] : []).map(i => say(PN[i], d[i])); };
  const L = (...a) => () => a.flatMap(x => typeof x === 'function' ? [].concat(x()) : [x]);
  const TSM = ['T01', 'T02', 'T03', 'T04', 'T05', 'T06'];
  const YG = ['ts_yuan_spear', 'ts_yuan_bow', 'ts_yuan_bomb'];

  /* ---------- 半身像：兩位亡魂（台詞顯示「亡魂」，用「編號|名字」只換半身像） ---------- */
  (function bn() { const ID = G.ID; if (!ID || !ID.CH) return G.WAIT(bn, 60);
    for (const [b, n] of [['ts_sukekuni', '宗助國'], ['ts_kagetaka', '平景隆']]) if (!ID.CH[b]) ID.CH[b] = { id: b, n: '亡魂', bust: b, names: [n] }; })();

  /* ---------- 章節：第 14 組「外傳　對馬・壹岐」 ---------- */
  (function hn() { const H = G.HUB; if (!H || !H.chName || !H.maxCh) return G.WAIT(hn, 80);
    const c0 = H.chName, o0 = H.open, ids0 = H.ids, f0 = H.firstOf, ch0 = H.chOf, m0 = H.maxCh;
    H.chName = c => c === 14 ? '外傳　對馬・壹岐' : c0(c); H.open = c => c === 14 ? !!F().gd_end : o0(c);
    H.ids = c => c === 14 ? TSM.slice() : ids0(c); H.firstOf = c => c === 14 ? 'T01' : f0(c); H.chOf = id => TSM.includes(id) ? 14 : ch0(id); H.maxCh = () => F().gd_end ? 14 : m0(); })();

  /* ---------- 守濱同戰：宗助國的亡魂（靈光箭＋騎馬衝鋒，不會倒下） ---------- */
  const GH = { on: false, x: 0, y: 0, face: -1, cd: 60, ch: null, arrows: [] };
  const holdOn = () => Q.hold && Q.hold.q && Q.hold.q.id === 'ts_m1' && SC.id === 'T01';
  const foes = () => G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && !e.bb);
  function ghStep() { if (!holdOn()) { GH.on = false; GH.ch = null; GH.arrows.length = 0; return; }
    if (!GH.on) { GH.on = true; GH.x = 980; GH.y = 640; GH.cd = 60; GH.ch = null; }
    const k = HH() * SC.depth(GH.y);
    if (GH.ch) { const c = GH.ch; c.t++; const q = Math.min(1, c.t / c.n); GH.x = c.x0 + (c.x1 - c.x0) * q;
      for (const e of foes()) if (!c.hit.has(e) && Math.abs(e.x - GH.x) < k * 0.6 && Math.abs(e.y - GH.y) < 34) { c.hit.add(e); G.damageOni(e, 2.2, true, false, { rune: 1 }); e.kb = (e.kb || 0) + c.d * 6; }
      if (q >= 1) GH.ch = null; return; }
    if (--GH.cd > 0) return; const L = foes(); if (!L.length) { GH.cd = 30; return; }
    L.sort((a, b) => Math.hypot(a.x - GH.x, a.y - GH.y) - Math.hypot(b.x - GH.x, b.y - GH.y));
    const t = L[0]; GH.face = t.x < GH.x ? -1 : 1;
    /* 敵人擠成一排＝騎馬衝鋒；否則射一箭 */
    const row = L.filter(e => Math.abs(e.y - t.y) < 40).length;
    if (row >= 3 && Math.random() < 0.45) { const d = GH.face, x1 = Math.max(200, Math.min(1550, GH.x + d * k * 5)); GH.y = Math.max(560, Math.min(820, t.y)); GH.ch = { x0: GH.x, x1, n: 40, t: 0, d, hit: new Set() }; GH.cd = 150; return; }
    GH.arrows.push({ x: GH.x + GH.face * k * 0.5, y: GH.y, z: k * 1.1, e: t, t: 0 }); GH.cd = 70; }
  function arrStep() { for (let i = GH.arrows.length - 1; i >= 0; i--) { const a = GH.arrows[i]; a.t++; const e = a.e; if (!e || e.st === 'dead' || !(e.hp > 0) || a.t > 60) { GH.arrows.splice(i, 1); continue; }
      const tz = HH() * SC.depth(e.y) * 0.55, dx = e.x - a.x, dy = e.y - a.y, dz = tz - a.z, d = Math.hypot(dx, dy, dz), sp = 16; a.px = a.x; a.py = a.y - a.z;
      if (d < sp) { G.damageOni(e, 1.4, false, false, { rune: 1 }); GH.arrows.splice(i, 1); continue; } a.x += dx / d * sp; a.y += dy / d * sp; a.z += dz / d * sp; } }
  (function hkH() { if (!G.heroStep) return G.WAIT(hkH, 60); const hs0 = G.heroStep; G.heroStep = function () { try { ghStep(); if (GH.arrows.length) arrStep(); } catch (x) { GH.on = false; } return hs0.apply(this, arguments); }; })();
  /* 畫：亡魂（依地面 y 排序）＋靈光箭 */
  function drawGhost(key, x, y, an, ms, flip, a) { const u = A.get(key); if (!u) { if (!drawGhost[key]) { drawGhost[key] = 1; Promise.resolve(A.load(key)).catch(() => {}); } return; }
    const c = u.act[an] || u.act.idle; if (!c) return; const s = HH() * SC.depth(y) / (u.refH || 130); A.draw(u, A.frameAt(c.loop ? c : Object.assign({}, c, { loop: an !== 'fade' }), ms), x, y, s, flip, a === undefined ? 0.92 : a); }
  (function hkO() { const O = G.OCC; if (!O || !O.add) return G.WAIT(hkO, 80); const oa = O.add.bind(O);
    O.add = function (Ls) { oa(Ls); if (GH.on && SC.id === 'T01') Ls.push({ y: GH.y, oc: { fn: () => drawGhost('n_ts_sukekuni', GH.x, GH.y, 'idle', G.t * TK, GH.face < 0, 0.9) } });
      for (const s of SCN) if (s.map === SC.id && s.on()) Ls.push({ y: s.y, oc: { fn: () => s.draw() } }); }; })();
  (function hkD() { if (!G.drawFx) return G.WAIT(hkD, 60); const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments);
      if (GH.arrows.length) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const a of GH.arrows) { if (a.px === undefined) continue; const x = a.x, y = a.y - a.z, g = ctx.createLinearGradient(a.px, a.py, x, y);
          g.addColorStop(0, 'rgba(150,210,255,0)'); g.addColorStop(1, 'rgba(210,240,255,.95)'); ctx.strokeStyle = g; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a.px - (x - a.px) * 2, a.py - (y - a.py) * 2); ctx.lineTo(x, y); ctx.stroke(); } ctx.restore(); }
      if (GH.ch && GH.on) { const k = HH() * SC.depth(GH.y); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(GH.x - GH.ch.d * k * 2, 0, GH.x, 0); g.addColorStop(0, 'rgba(140,200,255,0)'); g.addColorStop(1, 'rgba(170,220,255,.35)');
        ctx.fillStyle = g; ctx.fillRect(Math.min(GH.x, GH.x - GH.ch.d * k * 2), GH.y - k * 1.3, k * 2, k * 1.3); ctx.restore(); }
      if (KITE) kiteDraw(); return r; }; })();

  /* ---------- 場景擺設：守濱武士站在石壘、樋詰城的老樟樹下（劇情步驟外也看得到） ---------- */
  const SCN = [
    { map: 'T05', x: 1095, y: 539, on: () => F().ts_bow && !F().ts_oni, draw() { drawGhost('n_ts_kagetaka', 1095, 539, 'idle', G.t * TK, true); } }];

  /* ---------- 第 9 場：鬼凧被風吹走 ---------- */
  let KITE = null; const KI = []; for (let i = 0; i < 6; i++) { const im = new Image(); im.src = 'a/ts/kite_' + i + '.webp?v=' + G.VER; KI.push(im); }
  function kiteDraw() { const k = KITE; k.t++; if (k.t > 220) { KITE = null; return; } const q = k.t / 220, x = k.x + q * 520 + Math.sin(k.t * 0.08) * 30, y = k.y - q * 380 - Math.sin(k.t * 0.05) * 20, im = KI[Math.floor(k.t / 7) % 6], s = 64 * SC.depth(k.y) * (1 - q * 0.45);
    if (!im.complete || !im.naturalWidth) return; ctx.save(); ctx.globalAlpha = Math.min(1, (220 - k.t) / 30); ctx.translate(x, y); ctx.rotate(Math.sin(k.t * 0.1) * 0.25); ctx.drawImage(im, -s / 2, -s * 0.41, s, s);
    ctx.strokeStyle = 'rgba(240,230,210,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, s * 0.4); ctx.quadraticCurveTo(-s * 0.4, s * 1.2, -s * 0.9, s * 1.6); ctx.stroke(); ctx.restore(); }

  /* ============================ 第 1～3 場　對馬・小茂田海灘 ============================ */
  Q.add({ id: 'ts_m1', ch: 14, main: true, title: '古老的島', desc: '港口的船長說，有一座連海鳥都不叫的島。', reward: { exp: 700, gold: 500 }, need: () => !!F().gd_end,
    steps: [
      { t: 'talk', map: 'G06', at: 'center', dx: 240, u: 'n_gd_captain', name: '船長', text: '港口：找船長', lines: L(...G.LN('ts_m1.1'),
        any('死人的味道。很舊。很多。', '蒼真'), ...G.LN('ts_m1.2'),
        { choice: [{ label: '出航', then: [船('好！升帆！'), flag('ts_open'), go('T01', [780, 570])] }, { label: '再準備一下', then: [...G.LN('ts_m1.3'), flag('ts_open')] }] }) },
      { t: 'cut', map: 'T01', lines: G.LN('ts_m1.4') },
      { t: 'kill', map: 'T01', at: [900, 620], text: '擊退從沙裡爬出的怨靈兵', n: 5, foes: ['ts_yuan_spear', 'ts_yuan_bow', 'ts_yuan_spear', 'ts_yuan_bomb', 'skel'] },
      { t: 'talk', map: 'T01', at: [1080, 600], u: 'n_ts_sukekuni', name: '亡魂', text: '霧中的騎馬武士', lines: L(...G.LN('ts_m1.5'),
        moment({ shiro: '他守的門……是整座島。', kuzuha: '好冷的靈氣……可是不可怕。像冬天的灶，熄了，還留著形狀。', ibaraki: '不到一百人擋一支船隊？……人類有時候，比鬼還不要命。', hayate: '他的眼睛一直看著海。七百年都沒移開過吧。',
          shion: '海把他們帶走了，又把他們送回來……海真的很殘忍。', yorimitsu: '（向亡魂一禮）武人之禮。前輩，辛苦了。', enno: '前鬼、後鬼，跪下。……對，你們也會跪。', takemikazuchi: '守島之魂。這片海的神，一定都記得。' }),
        ...G.LN('ts_m1.6'), flag('ts_landing')) },
      /* r3.796.0：守濱的亡魂站在沙丘前，怨靈兵從海那頭衝向沙丘——你和他一起擋（上方「沙丘」安危條與剩餘秒數；356 ritual 守護） */
      { t: 'fn', map: 'T01', at: [900, 650], text: '和亡魂一起守住沙丘', lines: G.LN('ts_m1.7'),
        run: (q, done) => { if (!G.QSTAGE) return done(); const me = q.steps.find(x => x.text === '和亡魂一起守住沙丘');
          G.QSTAGE.ritual({ map: 'T01', p: [900, 650], npc: { u: 'n_ts_sukekuni', name: '亡魂', face: 1 }, guard: 1, dur: 50, hitDmg: 3, foes: ['ts_yuan_spear', 'ts_yuan_bow', 'ts_yuan_bomb', 'ts_yuan_spear', 'skel'], maxN: 5, every: 400, elite: true, dist: 380,
            sigil: 'fx_sigil_shrine', sigK: 0.8, sigA: 0.55, tint: '170,200,230', aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.4, sfx: ['x2_core', 'fx_dust', '200,190,160', 1.3], intro: me && me.lines,
            title: '守住沙丘', sub: '怨靈兵從海裡爬上來', barLabel: '沙丘', failTitle: '沙丘被衝破了', doneTitle: '怨靈兵退回海裡了', lines: { hit: '……還沒完。', near: '怨靈兵衝向沙丘了！' } }, done); } },
      { t: 'talk', map: 'T01', at: [1080, 600], u: 'n_ts_sukekuni', name: '亡魂', text: '和守濱的亡魂說話', lines: L(...G.LN('ts_m1.8'), any('數死人？'), ...G.LN('ts_m1.9'), flag('ts_beach')) }] });

  /* ============================ 第 4～5 場　淺茅灣海道・指南車 ============================ */
  const SCN9 = (q, done, run, o) => (G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done()), ifp = (i, t) => (Q.ifp ? Q.ifp(i, t) : null), HK = G.FN.hhAt;
  Q.add({ id: 'ts_m2', ch: 14, main: true, after: 'ts_m1', title: '指南車', desc: '沿著海灣往北。海中立著一排鳥居。', reward: { exp: 700, gold: 500 },
    steps: [
      { t: 'cut', map: 'T02', lines: L(...G.LN('ts_m2.1'), any('海裡有鳥居。'), ...G.LN('ts_m2.2')) },
      { t: 'kill', map: 'T02', at: [700, 640], text: '擊退海道上的異獸', n: 4, foes: ['qiongqi', 'taowu', 'ts_yuan_spear', 'ts_yuan_bow'], elite: '窮奇與檮杌', eliteSub: '從大陸渡海而來的凶獸' },
      { t: 'look', map: 'T02', at: [900, 520], label: '海中鳥居', text: '調查海中鳥居', lines: L(...G.LN('ts_m2.3'), any('牠的手，一直指著同一邊。'),
        ...G.LN('ts_m2.4'), flag('ts_figure'), act(() => G.UI.banner('取得　指南車的人偶', '還差車輪與底座'))) },
      { t: 'gather', map: 'T02', text: '找到指南車的車輪與底座', spots: [
        { at: [330, 600], label: '倒下的路標', lines: L(...G.LN('ts_m2.5'), any('輪子上刻著看不懂的字。'), flag('ts_wheel'), act(() => G.UI.toast('取得　指南車的車輪'))) },
        { at: [1380, 560], label: '小祠', lines: L(...G.LN('ts_m2.6'), any('這個祠……是封住什麼的嗎？'), flag('ts_base'), act(() => G.UI.toast('取得　指南車的底座'))) }] },
      { t: 'cut', map: 'T02', lines: [...G.LN('ts_m2.7'), { text: '牠指的，是霧的中心。', get who() { return G.DOGHERE() ? '白丸' : G.SOLOWHO(); } }, flag('ts_chariot'),
        act(() => G.UI.banner('指南車修好了', '人偶的手臂指著金田城'))] },
      /* 走進濃霧：看人偶的手指哪邊就走哪邊 */
      { t: 'fn', map: 'T02', text: '推著指南車，走進濃霧', run: (q, done) => SCN9(q, done, S => { const H = G.H, FG = [0, 1, 2, 3, 4, 5, 6, 7].map(i => S.img('a/ts/fog_' + i + '.webp')), AR = {}, C0 = S.img('a/ts/chariot_idle.webp'); for (const d of ['E', 'W', 'N']) AR[d] = S.img('a/ts/arm_' + d + '.webp'); let dir = 'E', a = 0; const CH = [836, 640];
          const oc = document.createElement('canvas'); S.draw('o', c => { const V = G.SC.view(), k = 0.5, w = Math.ceil(V.vw * k), h = Math.ceil(V.vh * k); a = Math.min(1, a + 0.01); if (oc.width !== w || oc.height !== h) { oc.width = w; oc.height = h; } const g = oc.getContext('2d'), x0 = G.SC.cam.x - V.vw / 2, y0 = G.SC.cam.y - V.vh / 2; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(206,212,220,.72)'; g.fillRect(0, 0, w, h); const im = FG[Math.floor(G.t / 15) % 8](); if (im) { const ts = 512 * k * 1.6, ox = -((G.t * 0.25 + x0 * k * 0.5) % ts), oy = -((y0 * k * 0.5) % ts); g.globalAlpha = 0.85; for (let x = ox - ts; x < w; x += ts) for (let y = oy - ts; y < h; y += ts) g.drawImage(im, x, y, ts, ts); g.globalAlpha = 1; }
            g.globalCompositeOperation = 'destination-out'; const hx = (H.x - x0) * k, hy = (H.y - HK(H.y) * 0.5 - y0) * k, r = HK(H.y) * 2.6 * k, q9 = g.createRadialGradient(hx, hy, r * 0.35, hx, hy, r); q9.addColorStop(0, 'rgba(0,0,0,1)'); q9.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q9; g.fillRect(0, 0, w, h); c.globalAlpha = a; c.drawImage(oc, x0 - 2, y0 - 2, V.vw + 4, V.vh + 4); });
          const cart = { x: CH[0], y: CH[1], name: '', deco: 1, hold: true, keep: 1, _evc: 1, _qsKeep: 1, qsdraw: n => { const c = G.ctx, im = C0(), s9 = HK(n.y) * 1.2 / 438; if (im) c.drawImage(im, n.x - 256 * s9, n.y - 480 * s9, 512 * s9, 512 * s9); const ar = AR[dir](); if (ar) { const z = s9 * 0.66; c.drawImage(ar, n.x - 27 * s9 - 128 * z, n.y - 371 * s9 - 128 * z, 256 * z, 256 * z); } } }; S.z.props.push(cart); G.NPC.push(cart);
          /* 車跟著主角走：停在路口中間，等他看 */
          const P = ok => [[300, 640, '左邊的路', ok === 'W'], [880, 496, '什麼都沒有的地方', ok === 'N'], [1380, 640, '右邊的路', ok === 'E']], W = ['E', 'W', 'N'].map((d, i) => ({ P: P(d), set: () => { dir = d; }, L: i === 0 ? [...G.LN('ts_m2.8'), ...(G.DOGHERE() ? G.LN('ts_m2.10') : []), ...G.LN('ts_m2.9')] : i === 2 ? G.LN('ts_m2.11') : null }));
          H.x = CH[0] - 70; H.y = CH[1] + 12; S.forks(W, { start: [CH[0] - 70, CH[1] + 12], wrong: n => Q.Lx(n === 1 ? ifp('shion', '這棵松樹，剛才看過了。') : ifp('shion', '它在跟我們打招呼了。'), () => (G.PARTY && G.PARTY.slots && G.PARTY.slots().includes('shion')) ? null : nar('（又看到了同一棵松樹。）'))() }, () => { S.say(G.LN('ts_m2.12'), () => S.end()); }); }) }] });

  /* ============================ 第 8～10 場　壹岐 ============================ */
  Q.add({ id: 'ts_m4', ch: 14, main: true, after: 'ts_m3', title: '壹岐的怪火', desc: '船長說，壹岐那邊夜裡也冒起了怪火。', reward: { exp: 750, gold: 520 },
    steps: [
      { t: 'talk', map: 'T01', at: [760, 500], u: 'n_gd_captain', name: '船長', text: '小茂田海灘：回船上', lines: L(...G.LN('ts_m4.1'),
        { choice: [{ label: '前往壹岐', then: [flag('ts_iki'), go('T04', [260, 640])] }, { label: '先回港口', then: [flag('ts_iki'), go('G06')] }] }) },
      { t: 'cut', map: 'T04', lines: L(...G.LN('ts_m4.2'), any('這裡沒有人很久了。')) },
      { t: 'kill', map: 'T04', at: [800, 650], text: '擊退廢村裡的亡者', n: 5, foes: ['hone_onna', 'fuhai', 'ts_yuan_spear', 'ts_yuan_bomb', 'ts_yuan_bow'] },
      { t: 'look', map: 'T04', at: [1010, 590], label: '井邊的風箏', text: '調查井邊', lines: L(...G.LN('ts_m4.3'), any('上面畫著一個鬼……咬著武士的頭盔。'), any('是這座島的鬼凧吧。聽說是在講一個武士斬鬼的故事。'),
        act(() => { KITE = { x: 1180, y: 520, t: 0 }; }), ...G.LN('ts_m4.4'), flag('ts_kite')) },
      { t: 'cut', map: 'T05', lines: G.LN('ts_m4.5') },
      { t: 'kill', map: 'T05', at: [800, 640], text: '擊退城跡的白骨', n: 4, foes: ['skel', 'skel', 'gashadokuro', 'skel'], elite: '餓者髑髏', eliteT: 'gashadokuro', eliteSub: '城跡的白骨聚成一具巨骸' },
      { t: 'talk', map: 'T05', at: [1095, 545], u: 'n_ts_kagetaka', name: '亡魂', text: '老樟樹下的武將', lines: L(...G.LN('ts_m4.6'), any('你不一起去？'), ...G.LN('ts_m4.7'),
        flag('ts_bow'), act(() => G.UI.banner('取得　景隆之弓', '窟之鬼王戰：用專鍵射擊飛起的鬼首'))) }] });

  /* ---------- 往返：港口船長出航；T01、T04 的船 ---------- */
  const goSea = (to, at) => [go(to, at)];
  const TRIP = {
    G06: [[330, 690], '船長・出航', () => F().ts_open, () => [{ label: '對馬・小茂田海灘', then: goSea('T01', [780, 570]) }].concat(F().ts_iki ? [{ label: '壹岐・瀨戶漁村', then: goSea('T04', [260, 640]) }] : [])],
    T01: [[700, 500], '船・回港口', () => true, () => [{ label: '回港口', then: goSea('G06') }].concat(F().ts_iki ? [{ label: '壹岐・瀨戶漁村', then: goSea('T04', [260, 640]) }] : [])],
    T04: [[230, 640], '船・回港口', () => true, () => [{ label: '回港口', then: goSea('G06') }, { label: '對馬・小茂田海灘', then: goSea('T01', [780, 570]) }]] };
  setInterval(() => { try { const H = G.HUB, b = TRIP[SC.id]; if (!H || !H.marks || !b || SC.trans) return; const ok = b[2](), has = H.marks.some(m => m.id === 'tstrip');
      if (!ok) { if (has) H.marks = H.marks.filter(m => m.id !== 'tstrip'); return; } if (has) return; const p = (SC.snap && SC.snap(b[0][0], b[0][1], 'walk', 200)) || b[0];
      H.marks.push({ id: 'tstrip', x: p[0], y: p[1], label: b[1], kind: 'look', main: false, run: () => G.DLG.start([...G.LN('tstrip.1'), { choice: b[3]().concat([{ label: '留下', then: [] }]) }]) }); } catch (x) {} }, 1000);

  /* ---------- 小雪・對馬壹岐進度對話 K27～K32（神社找小雪 →「聊聊島上的事」） ---------- */
  const tl = s => s.split('／').map(x => { const m = x.match(/^(〔真〕)?([^：]+)：(.*)$/); if (!m) return nar(x); return m[1] ? (gdTrue() ? say(m[2], m[3]) : null) : say(m[2], m[3]); }).filter(Boolean);
  const K = [
    ['K32', () => F().ts_end, '小雪：兩座島的亡魂，都去休息了吧。／小雪：我想在神社替他們立一塊小碑。不寫名字……寫「守島的人」。／〔真〕雪：守過的人，都不該被忘記。／〔真〕道滿：……我來刻。'],
    ['K31', () => F().ts_bow, '小雪：（摸著景隆之弓）好重……這是一個人守不住城、還是一直守到最後的重量。'],
    ['K30', () => F().ts_chiyou, '小雪：大陸的戰神，居然說「這座城築得好」。／小雪：……被敵人稱讚的城，一定是很多人一起守下來的。'],
    ['K29', () => F().ts_chariot, '小雪：那個會一直指著同一個方向的人偶……／小雪：好像白丸。不管我在哪，牠的鼻子都朝著我。'],
    ['K28', () => F().ts_beach, '小雪：守濱的亡魂，到現在還在守……／小雪：七百年。比雪等的還久。……他一定很累了。'],
    ['K27', () => F().ts_open, '小雪：古老的島……船長說連海鳥都不叫？／小雪：那裡死過很多人吧。到了島上，我要親口跟他們說一聲「辛苦了」。']];
  function xueLines() { const k = K.find(x => x[1]()); if (!k) return null; const seen = F().ts_k = F().ts_k || {}, L0 = tl(k[2]);
    if (seen[k[0]]) return [L0.filter(x => x.who === '小雪').pop() || L0[L0.length - 1]]; seen[k[0]] = 1; G.SAVE.markDirty(); return L0; }
  (function hk() { const FG = G.FORGE; if (!FG || !FG.shrineCh) return G.WAIT(hk, 90); const ch0 = FG.shrineCh.bind(FG);
    FG.shrineCh = function () { const L0 = ch0.apply(this, arguments); if (!F().ts_open) return L0; return [{ label: '聊聊島上的事', then: [{ do: () => { const l = xueLines(); if (l) G.DLG.start(l); } }] }].concat(L0); }; })();

  G.TS = { GH, SCN, K, kite: (x, y) => { KITE = { x, y, t: 0 }; }, drawGhost, YG };
}));

/* ■ 238_ts_chiyou
 * 說明    : 一段（霧戰）：全場大霧，只看得見主角身邊一圈。蚩尤在霧裡移形換位，從四面丟兵器（戟直線、斧高拋、刀輪低空彎飛），
 *              或突襲（霧裡先亮一對紅眼，接著現身雙戟連斬）。霧中另有 3 個「兄弟」影子，打了只會散成霧、過一下又聚回來，只有真身會受傷。
 *              指南車：石座上的人偶手臂永遠指著真身；主角頭上也有小手臂指路。走到指南車旁，霧變淡 5 秒。
 *           二段（60%）：霧散一半、兄弟消失；蚩尤現身近戰：雙戟連斬、牛角衝撞、召風雨（橫向暴雨：視線變暗、被風往右推）。
 *           三段（30%）：風伯雨師大暴雨不停；旱魃出現（一般敵人，熱浪會燙到主角）。打倒旱魃：停雨 8 秒 → 8～12 秒小雨漸強 → 12 秒起暴雨＋旱魃再出現，每次擊退都重跑。
 *           戰敗：跪倒大笑、化成銅鏽，霧散。
 *           第 6 場（進霧、開打前台詞）、第 7 場（石壘上的宗助國亡魂，說完化成光）→ 守濱之鐙（飾品，隨等級成長）。
 *           指南車本體與零件的圖還沒到：石座用程式畫，手臂沿用 B9 的八方向圖；圖到再換。
 * 素材    : a/p/b_ts_chiyou_*.webp（bosses.json：cy_＝本體、cy_fx_thrown_ji／axe、cy_fx_blade_wheel）、a/ts/fog_*、storm_*、eyes、arm_*
 * 依賴    : 26_boss、237_ts_story（G.TS、章節）、100_meibutsu（名物：守濱之鐙）、53_quest、221_warnfx
 */
G.MOD(2200, '238_ts_chiyou', (function () {
  'use strict';
  const B = G.BOSS; if (!B || !B.api) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM, F = G.FN.flags;
  const { play, sc, lane, circle, inCircle, hit, S, sgn, begin, TK, HH } = B.api, rndA = B.api.rnd;
  const UK = 'b_ts_chiyou', U = () => A.get(UK), R = G.FN.unit0;
  const pick = G.FN.pick;
  const CL = n => { const u = U(); return u && u.act['cy_' + n]; };
  const msT = (n, fi) => { const c = CL(n); if (!c) return 30; let ms = 0; for (let i = 0; i < fi && i < c.f.length; i++) ms += c.f[i][6]; return Math.max(1, Math.round(ms / TK)); };
  const durT = n => { const c = CL(n); return c ? Math.round(A.dur(c) / TK) : 30; };
  const evT = (n, j) => { const c = CL(n); return c ? msT(n, (c.evs || [c.ef])[j || 0]) : 30; };
  const say = (t, who) => G.DLG.start([{ who: who || '蚩尤', text: t }]);
  const CHARIOT = [330, 585], ARENA = [900, 640];
  const IMG = {}; const img = n => { let im = IMG[n]; if (!im) { im = IMG[n] = new Image(); im.src = 'a/ts/' + n + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  const preload = () => { for (const n of ['eyes', 'heat', 'chariot_idle', 'chariot_glow'].concat(['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'].map(d => 'arm_' + d), [0, 1, 2, 3, 4, 5, 6, 7].map(i => 'fog_' + i), [0, 1, 2, 3, 4, 5, 6, 7].map(i => 'storm_' + i))) img(n); };
  const relP = (e, n) => { const c = CL(n), r = c && c.rel, s = sc(e); return r ? [e.x + r[0] * s * e.face, e.y + r[1] * s] : [e.x + e.face * HH(), e.y - HH()]; };
  const fakes = () => G.E.filter(o => o.cyFake && !o.gone);

  /* ---------- 兄弟影子：放進 G.E（打得到），動作跟真身同步；被打散成霧，4 秒後在別處聚回 ---------- */
  function mkFake(enc, i) { const e = R(enc); const o = { type: e.type, bb: 1, enc, D: e.D, actor: 'cy', name: '蚩尤', unit: UK, size: e.size, vh: e.vh, ratio: e.ratio, x: e.x, y: e.y, lv: e.lv, atk: e.atk, def: 1,
      hp: 1e9, hpMax: 1e9, face: e.face, st: 'walk', t: 0, at: 0, an: 'idle', aloop: true, delay: 0, flash: 0, kb: 0, alpha: 0.01, nobar: 1, cyFake: 1, slot: i, back: 0, ph: 0, brk: 0 };
    place(o, i); G.E.push(o); return o; }
  function place(o, i) { const a = i * 2.094 + Math.random() * 1.2, r = HH() * rndA(3.2, 4.4), p = SC.snap(H.x + Math.cos(a) * r, H.y + Math.sin(a) * r * 0.45, 'walk', 200) || [H.x + r, H.y]; o.x = p[0]; o.y = p[1]; o.alpha = 0.01; o.back = 0; }
  function popFake(o) { const v = o.enc.v; v.puffs.push({ x: o.x, y: o.y, t: 0 }); o.alpha = 0.01; o.back = S(4); }
  const clearFakes = () => { for (const o of fakes()) o.gone = 1; G.E = G.E.filter(o => !o.cyFake); };

  /* ---------- 投射物：戟（直線）、斧（高拋）、刀輪（低空彎飛） ---------- */
  function throwW(e, kind) { const v = e.enc.v, n = kind === 'ji' ? 'throw_ji' : kind === 'axe' ? 'throw_axe' : 'throw_wheel', p = relP(e, n), tx = H.x, ty = H.y;
    if (kind === 'ji') { const a = Math.atan2(ty - e.y, tx - e.x), L = Math.hypot(tx - e.x, ty - e.y) + HH() * 3; v.prj.push({ k: 'ji', e, x: p[0], y: e.y, z: e.y - p[1], vx: Math.cos(a) * 10, vy: Math.sin(a) * 10, t: 0, life: Math.round(L / 10) }); }
    else if (kind === 'axe') v.prj.push({ k: 'axe', e, x0: p[0], y0: e.y, z0: e.y - p[1], x1: tx, y1: ty, t: 0, n: 42, h: HH() * 3 });
    else { const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1, side = Math.random() < 0.5 ? -1 : 1; v.prj.push({ k: 'wheel', e, x0: p[0], y0: e.y, cx: (e.x + tx) / 2 - dy / d * HH() * 2.2 * side, cy: (e.y + ty) / 2 + dx / d * HH() * 1.0 * side, x1: tx + dx / d * HH() * 1.5, y1: ty + dy / d * HH() * 0.8, t: 0, n: 52, z: HH() * 0.35 }); } }
  function prjStep(v) { for (const p of v.prj) { p.t++;
      if (p.k === 'ji') { if (B.ptr) B.ptr(p, p.e, HH() * 0.6, HH() * 1.8); p.x += p.vx; p.y += p.vy * 0.6; if (!p.hit && Math.abs(H.x - p.x) < HH() * 0.35 && Math.abs(H.y - p.y) < 18) { p.hit = 1; hit(p.e, 0.85); } }
      else if (p.k === 'axe') { if (p.t === p.n) { if (inCircle(p.x1, p.y1, HH() * 0.75)) hit(p.e, 1.1); SC.shake = Math.max(SC.shake || 0, 5); } }
      else { const q = p.t / p.n, x = (1 - q) * (1 - q) * p.x0 + 2 * (1 - q) * q * p.cx + q * q * p.x1, y = (1 - q) * (1 - q) * p.y0 + 2 * (1 - q) * q * p.cy + q * q * p.y1; p.x = x; p.y = y;
        if (!p.hit && Math.abs(H.x - x) < HH() * 0.45 && Math.abs(H.y - y) < 22) { p.hit = 1; hit(p.e, 0.9); } } }
    v.prj = v.prj.filter(p => p.t < (p.k === 'ji' ? p.life : p.n)); }

  const MV = {
    /* 霧隱：化霧 → 移到主角四周 → 現身 */
    shift: { go(e, m) { play(e, 'fog_vanish'); m.A = durT('fog_vanish'); m.L = m.A + S(0.5) + durT('fog_appear'); e.cyHid = 0; },
      step(e, m) { if ((m.t === m.A || m.t === m.A + S(0.5)) && B.smokeFx) B.smokeFx(e.x, e.y, HH() * 1.2, ['#8a8478', '#e8e4dc', '#1a1814']);   /* r3.624.0：化霧／現身煙 */
        if (m.t === m.A) { e.cyHid = 1; const a = Math.random() * 6.283, r = HH() * rndA(3.4, 4.6), p = SC.snap(H.x + Math.cos(a) * r, H.y + Math.sin(a) * r * 0.45, 'walk', 220); if (p) { e.x = p[0]; e.y = p[1]; } e.face = sgn(H.x - e.x) || e.face; }
        if (m.t === m.A + S(0.5)) { e.cyHid = 0; play(e, 'fog_appear'); } return m.t >= m.L; }, stop(e) { e.cyHid = 0; } },
    throw: { go(e, m) { const v = e.enc.v, k = m.kind || ['ji', 'axe', 'wheel'][v.ti++ % 3], n = 'throw_' + k; m.kind = k; e.face = sgn(H.x - e.x) || e.face; play(e, n); m.T = evT(n); m.L = durT(n);
        if (k === 'ji') { const a = Math.atan2(H.y - e.y, H.x - e.x), L = Math.hypot(H.x - e.x, H.y - e.y) + HH() * 3; lane(e.x, e.y, e.x + Math.cos(a) * L, e.y + Math.sin(a) * L * 0.6, HH() * 0.45, m.T, '230,140,70'); }
        else if (k === 'axe') circle(H.x, H.y, HH() * 0.75, m.T + 42, '230,140,70'); },
      step(e, m) { if (m.t === m.T) throwW(e, m.kind); return m.t >= m.L; } },
    /* 霧中突襲：化霧 → 紅眼預警 0.9 秒 → 在紅眼處現身雙戟連斬 */
    ambush: { go(e, m) { play(e, 'fog_vanish'); m.A = durT('fog_vanish'); m.W = m.A + S(0.9); },
      step(e, m) { const v = e.enc.v;
        if (m.t === m.A) { e.cyHid = 1; const s = Math.random() < 0.5 ? -1 : 1, p = SC.snap(H.x + s * HH() * 1.7, H.y + rndA(-12, 12), 'walk', 160) || [H.x + s * HH() * 1.7, H.y]; e.x = p[0]; e.y = p[1]; e.face = -s;
          v.eyes = { x: e.x, y: e.y, t: 0 }; m.cx = e.x + e.face * HH() * 0.9; m.cy = e.y; circle(m.cx, m.cy, HH() * 1.0, S(0.9) + evT('twin_slash'), '230,60,50'); }
        if (m.t === m.W) { v.eyes = null; e.cyHid = 0; play(e, 'twin_slash'); m.H = CL('twin_slash').evs.map(i => m.W + msT('twin_slash', i)); m.L = m.W + durT('twin_slash'); }
        if (m.H && m.H.includes(m.t)) { const i = m.H.indexOf(m.t); if (B.slashFx) { B.slashFx(m.cx, m.cy - HH() * 0.55, HH() * 1.3, e.face, ['#c8502a', '#ffd8b0', '#2a1008'], i % 2 ? 'SL1' : 'SL2', i % 2 ? 0.5 : -0.2); B.impactFx(m.cx, m.cy, 0.6, ['#c8502a', '#ffd8b0', '#2a1008']); }   /* r3.624.0：霧中雙戟連斬 */ if (inCircle(m.cx, m.cy, HH() * 1.0)) hit(e, 1.0); } return m.L && m.t >= m.L; }, stop(e) { e.cyHid = 0; e.enc.v.eyes = null; } },
    slash: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; m.x0 = e.x; m.y0 = e.y; m.tx = H.x - e.face * HH() * 0.9; m.ty = H.y; const p = SC.snap(m.tx, m.ty, 'walk', 120); if (p) [m.tx, m.ty] = p;
        play(e, 'twin_slash'); m.H = CL('twin_slash').evs.map(i => msT('twin_slash', i)); m.L = durT('twin_slash'); m.cx = m.tx + e.face * HH() * 0.9; m.cy = m.ty; circle(m.cx, m.cy, HH() * 1.0, m.H[0]); },
      step(e, m) { if (m.t <= m.H[0]) { const q = m.t / m.H[0]; e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; }
        if (m.H.includes(m.t)) { const i = m.H.indexOf(m.t); if (B.slashFx) { B.slashFx(m.cx, m.cy - HH() * 0.55, HH() * 1.3, e.face, ['#c8502a', '#ffd8b0', '#2a1008'], i % 2 ? 'SL1' : 'SL2', i % 2 ? 0.5 : -0.2); B.impactFx(m.cx, m.cy, 0.6, ['#c8502a', '#ffd8b0', '#2a1008']); }   /* r3.624.0：雙戟連斬 */ if (inCircle(m.cx, m.cy, HH() * 1.0)) hit(e, 1.05); } return m.t >= m.L; } },
    /* 牛角衝撞：第 4～8 格衝刺 */
    charge: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'horn_charge'); const ev = CL('horn_charge').evs; m.A = msT('horn_charge', ev[0]); m.Bt = msT('horn_charge', ev[1] + 1); m.L = durT('horn_charge') + S(0.15);
        m.x0 = e.x; m.y0 = e.y; const dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1, L = Math.min(HH() * 6, d + HH() * 1.5); m.x1 = e.x + dx / d * L; m.y1 = e.y + dy / d * L; const p = SC.snap(m.x1, m.y1, 'walk', 200); if (p) [m.x1, m.y1] = p;
        lane(m.x0, m.y0, m.x1, m.y1, HH() * 0.8, m.A, '230,90,60'); },
      step(e, m) { if (m.t === m.A + 1 && B.galeFx) B.galeFx(m.x0, m.y0, sgn(m.x1 - m.x0) || e.face, Math.hypot(m.x1 - m.x0, m.y1 - m.y0) / HH(), ['#c8502a', '#ffd8b0', '#2a1008'], 0.8);   /* r3.624.0：牛角衝撞塵風 */ if (m.t === m.Bt && B.impactFx) B.impactFx(e.x + e.face * HH() * 0.5, e.y, 1.0, ['#c8502a', '#ffd8b0', '#2a1008']);
        if (m.t > m.A && m.t <= m.Bt) { const q = (m.t - m.A) / (m.Bt - m.A); e.x = m.x0 + (m.x1 - m.x0) * q; e.y = m.y0 + (m.y1 - m.y0) * q; if (!m.hit && inCircle(e.x + e.face * HH() * 0.4, e.y, HH() * 0.7)) m.hit = hit(e, 1.3) || 1; }
        return m.t >= m.L; } },
    storm: { go(e, m) { play(e, 'storm_call'); m.T = evT('storm_call'); m.L = durT('storm_call'); },
      step(e, m) { const v = e.enc.v; if (m.t === m.T) { v.stormT = S(10); G.UI.banner('召風雨', '橫向暴雨：看不清、被風往旁推'); SC.shake = Math.max(SC.shake || 0, 6); } return m.t >= m.L; } } };

  function director(enc) { const v = enc.v, e = R(enc); v.t++; if (enc.cd > 0) enc.cd--; for (const k in v.cd) if (v.cd[k] > 0) v.cd[k]--; fxStep(enc);
    if (e.st === 'dead') return;
    /* 兄弟影子：動作同步、圍著主角飄 */
    for (const f of fakes()) { f.an = e.an; f.at = e.at; f.aloop = e.aloop; f.face = sgn(H.x - f.x) || f.face; f.t = e.t;
      if (f.back > 0) { if (--f.back === 0) place(f, f.slot); } else f.alpha = Math.min(1, f.alpha + 0.04);
      if (Math.hypot(H.x - f.x, H.y - f.y) > HH() * 5.5) place(f, f.slot); }
    if (v.ph === 1 && e.hp <= e.hpMax * 0.6 + 1) { v.ph = 2; v.fogT = 0.5; clearFakes(); if (e.mv) B.api.end(e); e.cyHid = 0; say('好！好！這才是戰！'); G.UI.banner('霧散了一半', '蚩尤現身近戰'); enc.cd = S(1.2); return; }
    if (v.ph === 2 && e.hp <= e.hpMax * 0.3 + 1) { v.ph = 3; if (e.mv) B.api.end(e); begin(e, 'storm'); v.heavy = 1; G.STORY.later(60, () => { hanbaIn(enc); G.DLG.start(G.LN('238_ts_chiyou.1')); }); enc.cd = S(1.5); return; }
    if (e.mv || enc.cd > 0) return;
    const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5); let L;
    if (v.ph === 1) L = d < HH() * 2.2 ? ['shift', 'ambush'] : ['throw', 'throw', 'shift', 'ambush'];
    else { L = d < HH() * 2.2 ? ['slash', 'slash', 'throw'] : ['charge', 'throw', 'slash']; if (!(v.cd.storm > 0) && v.ph === 2) { L = ['storm']; v.cd.storm = S(20); } }
    begin(e, pick(L)); enc.cd = S(v.ph === 1 ? rndA(0.8, 1.3) : rndA(0.6, 1.1)); }

  /* 旱魃：一般敵人（熱浪會燙到主角）；打倒＝停雨，之後再回來 */
  function hanbaIn(enc) { const v = enc.v; if (!B.enc || B.enc !== enc || R(enc).st === 'dead') return; const a = Math.random() * 6.283, p = SC.snap(H.x + Math.cos(a) * HH() * 3, H.y + Math.sin(a) * HH(), 'walk', 200) || [H.x + HH() * 3, H.y];
    const hb = G.spawnOni(p[0], p[1], 10, R(enc).lv, 'hanba'); if (hb) { hb.tsHanba = 1; hb._seenT = G.t; v.hb = hb; v.repel = -1; } }

  function fxStep(enc) { const v = enc.v, e = R(enc); prjStep(v);
    for (const s of v.puffs) s.t++; v.puffs = v.puffs.filter(s => s.t < 40); if (v.eyes) v.eyes.t++;
    /* 指南車：靠近霧變淡 5 秒 */
    if (Math.hypot(G.H.x - CHARIOT[0], G.H.y - CHARIOT[1]) < HH() * 1.6) { if (!(v.thin > 0) && v.ph === 1) G.UI.toast('指南車的人偶亮了一下——霧變淡了'); v.thin = S(5); } else if (v.thin > 0) v.thin--;
    /* 霧量 */
    const fT = e.st === 'dead' ? 0 : v.fogT * (v.thin > 0 ? 0.45 : 1); v.fog += (fT - v.fog) * 0.03;
    /* 雨 */
    if (v.stormT > 0) v.stormT--;
    let rT = 0; if (e.st !== 'dead') { if (v.ph >= 3) { if (v.repel >= 0) { const q = (G.t - v.repel) / 60; rT = q < 8 ? 0 : q < 12 ? 0.25 + 0.4 * (q - 8) / 4 : 1; if (q >= 12 && (!v.hb || v.hb.st === 'dead')) hanbaIn(enc); } else rT = 1; } else if (v.stormT > 0) rT = 0.8; }
    v.rain += (rT - v.rain) * 0.04;
    if (v.hb && v.repel < 0 && (v.hb.st === 'dead' || !(v.hb.hp > 0) || !G.E.includes(v.hb))) { v.repel = G.t; v.hb = null; G.UI.toast('擊退旱魃——雨停了'); }
    /* 暴雨阻力：風往右推 */
    if (v.rain > 0.55 && G.H.hp > 0 && !(G.H.inv > 20)) { const nx = G.H.x + 0.55 * v.rain; if (SC.walkable(nx, G.H.y)) G.H.x = nx; }
    if (e.st === 'dead' && !v.end) { v.end = 1; clearFakes(); v.prj = []; v.eyes = null; if (v.hb && v.hb.st !== 'dead') { v.hb.hp = 0; G.damageOni(v.hb, 99, true); } v.hb = null; v.repel = -2; } }

  /* ---------- 畫面層：霧（主角四周挖空）、暴雨、紅眼、指南車 ---------- */
  let OC = null, OX = null;
  function drawFog(v) { if (v.fog < 0.02) return; const V = SC.view(), x0 = SC.cam.x - V.vw / 2, y0 = SC.cam.y - V.vh / 2, cw = 320, ch = Math.max(120, Math.round(cw * V.vh / V.vw));
    if (!OC) { OC = document.createElement('canvas'); OX = OC.getContext('2d'); } if (OC.width !== cw || OC.height !== ch) { OC.width = cw; OC.height = ch; }
    const c = OX, k = cw / V.vw, A0 = Math.min(1, v.fog); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, cw, ch);
    c.fillStyle = `rgba(150,138,138,${0.78 * A0})`; c.fillRect(0, 0, cw, ch);
    const im = img('fog_' + (Math.floor(G.t / 15) % 8)); if (im) { c.globalAlpha = 0.85 * A0; const ts = 512 * k * 1.6, ox = -((G.t * 0.25 + x0 * k * 0.5) % ts), oy = -((y0 * k * 0.5) % ts); for (let x = ox - ts; x < cw; x += ts) for (let y = oy - ts; y < ch; y += ts) c.drawImage(im, x, y, ts, ts); c.globalAlpha = 1; }
    /* 主角四周挖空 */
    const hx = (G.H.x - x0) * k, hy = (G.H.y - HH() * 0.5 - y0) * k, r = HH() * (v.ph >= 2 ? 3.4 : 2.1) * (v.thin > 0 ? 1.7 : 1) * k;
    c.globalCompositeOperation = 'destination-out'; const g = c.createRadialGradient(hx, hy, r * 0.35, hx, hy, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, cw, ch);
    c.globalCompositeOperation = 'source-over'; ctx.drawImage(OC, x0 - 2, y0 - 2, V.vw + 4, V.vh + 4); }
  function drawRain(v) { if (v.rain < 0.02) return; const V = SC.view(), x0 = SC.cam.x - V.vw / 2, y0 = SC.cam.y - V.vh / 2;
    ctx.save(); ctx.fillStyle = `rgba(18,24,36,${0.32 * v.rain})`; ctx.fillRect(x0, y0, V.vw, V.vh);
    const im = img('storm_' + (Math.floor(G.t / 6) % 8)); if (im) { ctx.globalAlpha = Math.min(1, v.rain); const ts = Math.max(V.vw, V.vh) * 0.55; for (let x = x0 - ((G.t * 6) % ts); x < x0 + V.vw; x += ts) for (let y = y0; y < y0 + V.vh; y += ts) ctx.drawImage(im, x, y, ts, ts); } ctx.restore(); }
  /* 指南車（暫代）：石座＋人偶手臂；手臂朝向 tx,ty（八方向） */
  const DIRS = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  function arm(x, y, tx, ty, s, a) { const ang = Math.atan2(ty - y, tx - x), i = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8, im = img('arm_' + DIRS[i]); if (!im) return; ctx.save(); ctx.globalAlpha = a;
    ctx.globalCompositeOperation = 'lighter'; const r = 105 * s, g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.2); g.addColorStop(0, 'rgba(255,215,130,.35)'); g.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = g; ctx.fillRect(x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4);
    ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(im, x - 128 * s, y - 128 * s, 256 * s, 256 * s); ctx.restore(); }
  function drawChariot(tx, ty, glow) { const [x, y] = CHARIOT, d = SC.depth(y), k = HH() * d;
    /* r3.388.0：指南車本體圖（512 格、錨點＝兩輪接地中點 (256,480)、高 1.2 人、肩軸 (229,109)）；手臂沿用八方向圖 ×0.66 */
    const ci = img(glow > 0.6 ? 'chariot_glow' : 'chariot_idle') || img('chariot_idle');
    if (ci) { const s = k * 1.2 / 438; ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x, y, k * 0.62, k * 0.17, 0, 0, 6.283); ctx.fill(); ctx.drawImage(ci, x - 256 * s, y - 480 * s, 512 * s, 512 * s);
      if (glow) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x - 27 * s, y - 371 * s, 0, x - 27 * s, y - 371 * s, k * 0.7); g.addColorStop(0, `rgba(255,220,140,${0.25 * glow})`); g.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = g; ctx.fillRect(x - k, y - k * 2, k * 2, k * 2); }
      ctx.restore(); arm(x - 27 * s, y - 371 * s, tx, ty, s * 0.66, 1); return; }
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x, y, k * 0.55, k * 0.16, 0, 0, 6.283); ctx.fill();
    const gr = ctx.createLinearGradient(x - k * 0.4, 0, x + k * 0.4, 0); gr.addColorStop(0, '#5b4a36'); gr.addColorStop(0.5, '#8d7656'); gr.addColorStop(1, '#4c3d2c');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x - k * 0.42, y); ctx.lineTo(x + k * 0.42, y); ctx.lineTo(x + k * 0.32, y - k * 0.55); ctx.lineTo(x - k * 0.32, y - k * 0.55); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9a8460'; ctx.beginPath(); ctx.ellipse(x, y - k * 0.55, k * 0.33, k * 0.09, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#a07a3c'; ctx.fillRect(x - k * 0.05, y - k * 1.05, k * 0.1, k * 0.5); ctx.beginPath(); ctx.arc(x, y - k * 1.12, k * 0.09, 0, 6.283); ctx.fill();
    if (glow) { ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y - k * 0.95, 0, x, y - k * 0.95, k * 0.8); g.addColorStop(0, `rgba(255,220,140,${0.35 * glow})`); g.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = g; ctx.fillRect(x - k, y - k * 2, k * 2, k * 2); }
    ctx.restore(); arm(x, y - k * 0.95, tx, ty, k * 0.75 / 105, 1); }
  function drawUnder(enc) { }
  function drawOver(enc) { const v = enc.v, u = U(), e = R(enc); if (!u || !e) return;
    drawRain(v); drawFog(v);
    /* 投射物畫在霧上（看得到從霧裡飛出來） */
    for (const p of v.prj) { let x, y, z, n, rot = 0;
      if (p.k === 'ji') { x = p.x; y = p.y; z = p.z; n = 'fx_thrown_ji'; rot = Math.atan2(p.vy * 0.6, p.vx); }
      else if (p.k === 'axe') { const q = p.t / p.n; x = p.x0 + (p.x1 - p.x0) * q; y = p.y0 + (p.y1 - p.y0) * q; z = p.z0 * (1 - q) + 4 * p.h * q * (1 - q); n = 'fx_thrown_axe'; }
      else { x = p.x; y = p.y; z = p.z; n = 'fx_blade_wheel'; }
      const c = CL(n); if (!c) continue; ctx.save(); ctx.translate(x, y - z); if (rot) ctx.rotate(rot); A.draw(u, A.frameAt(c, p.t * TK), 0, 0, HH() * SC.depth(y) * 0.9 / (256 * c.k), rot ? false : p.x1 < p.x0, 1); ctx.restore(); }
    for (const s of v.puffs) { ctx.save(); ctx.globalAlpha = (1 - s.t / 40) * 0.6; const k = HH() * SC.depth(s.y), g = ctx.createRadialGradient(s.x, s.y - k * 0.8, 0, s.x, s.y - k * 0.8, k * (0.6 + s.t / 40)); g.addColorStop(0, 'rgba(200,190,190,.9)'); g.addColorStop(1, 'rgba(200,190,190,0)'); ctx.fillStyle = g; ctx.fillRect(s.x - k * 2, s.y - k * 2.5, k * 4, k * 3.5); ctx.restore(); }
    if (v.eyes) { const im = img('eyes'), k = HH() * SC.depth(v.eyes.y), a = Math.min(1, v.eyes.t / 10) * (0.75 + 0.25 * Math.sin(v.eyes.t * 0.5)); if (im) { ctx.save(); ctx.globalAlpha = a; const w = k * 1.1; ctx.drawImage(im, v.eyes.x - w / 2, v.eyes.y - k * 1.85, w, w * im.height / im.width); ctx.restore(); } }
    if (e.st !== 'dead') { drawChariot(e.x, e.y, v.thin > 0 ? 1 : 0.4);
      if (v.ph === 1) { const k = HH() * SC.depth(G.H.y); arm(G.H.x, G.H.y - k * 1.6, e.x, e.y, k * 0.5 / 105, 0.9); } }
    else drawChariot(ARENA[0], ARENA[1], 0); }
  /* 本體：霧隱中不畫；影子兄弟略淡 */
  function drawSelf(e) { const u = U(); if (!u) return false; if (e.cyHid || e.alpha < 0.02) return true; const fr = B.api.frameOf(e, e.an, e.at, e.aloop) || B.api.frameOf(e, 'idle', G.t * TK, true); if (!fr) return true;
    const s = sc(e), fl = B.api.flip(e.face, e.D.nat), a = e.st === 'dead' ? (e.t > S(3) ? Math.max(0, 1 - (e.t - S(3)) / S(1)) : 1) : e.alpha * (e.cyFake ? 0.92 : 1);
    if (e.enc.v.fog < 0.3) { ctx.save(); /* r3.596.0：拿掉頭目腳下的硬邊影子 */ ctx.restore(); }   /* 霧裡不畫影子（不然影子會透出霧） */
    A.draw(u, fr, e.x, e.y, s, fl, a); if (e.flash > 0 && !e.cyFake) { const w = A.white(u, fr), k = s * (fr[8] || 1); ctx.save(); ctx.globalAlpha = e.flash / 10 * a; if (fl) { ctx.translate(e.x * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(w, e.x - fr[4] * k, e.y - fr[5] * k, fr[2] * k, fr[3] * k); ctx.restore(); }
    return true; }

  B.reg('ts_chiyou', { kit: { melee: { an: 'twin_slash', off: 1.3, r: 1.8, n: 2, part: 'SL2', w: 2.6, P: ['#ff5a18', '#ffe0b0', '#3a1408'], m: 0.95 }, close: { an: 'run', at: 0.25, max: 4.4, v: 28 }, burst: { name: '蚩尤　兵主亂舞！', seq: ['slash', 'throw', 'slash'] } },   /* r3.590.0：普攻／近身／爆發 */
    name: '蚩尤', sub: '大陸的戰神', unit: UK, hpK: 20, atkK: 1.9, nat: 1, dir: 'r', ts: 1, foes: ['hanba'],
    actors: [{ id: 'cy', name: '蚩尤', size: 2.314, moves: [] }], mv: MV, director, drawUnder, drawOver, drawSelf,
    idle: e => { if (e.cyFake) return true; if (e.cyHid) return true; return false; },
    preDamage(e) { if (e.cyFake) { if (e.alpha > 0.3) popFake(e); return true; } if (e.cyHid) return true; return false; },
    floor: e => { const v = e.enc && e.enc.v; if (!v) return null; return v.ph === 1 ? e.hpMax * 0.6 : v.ph === 2 ? e.hpMax * 0.3 : null; },
    init(enc) { const e = R(enc); enc.name = '大陸的戰神　蚩尤'; e.face = -1; preload();
      enc.v = { ph: 1, t: 0, cd: { storm: 0 }, prj: [], puffs: [], eyes: null, fog: 1, fogT: 1, thin: 0, rain: 0, stormT: 0, heavy: 0, hb: null, repel: -2, ti: 0 };
      for (let i = 0; i < 3; i++) mkFake(enc, i); },
    finish(enc) { const v = enc.v; clearFakes(); v.prj = []; v.eyes = null; } });
  if (G.GDB) G.GDB.L.ts_chiyou = { map: 'T03', at: [900, 640], name: '蚩尤' };

  /* ---------- 平時的指南車（T03，修好後）：跟角色依地面 y 排序 ---------- */
  G.STAND.src(put => { if (SC.id === 'T03' && F().ts_chariot) put('chariot_idle', CHARIOT[0], CHARIOT[1], SC.depth(CHARIOT[1])); });
  (function hkO() { const O = G.OCC; if (!O || !O.add) return G.WAIT(hkO, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); if (SC.id === 'T03' && !hkO.p) { hkO.p = 1; preload(); } if (SC.id !== 'T03' || !F().ts_chariot || (B.enc && B.enc.id === 'ts_chiyou')) return; L.push({ y: CHARIOT[1], oc: { fn: () => drawChariot(ARENA[0], ARENA[1] - 120, 0) } }); }; })();

  /* ---------- 守濱之鐙（名物：飾品，隨等級成長） ---------- */
  (function hkMB() { const MB = G.MEIBUTSU, R0 = G.RPG; if (!MB || !MB.UQ || !R0) return G.WAIT(hkMB, 80);
    MB.UQ.ts_abumi = ['守濱之鐙', 'charm', null, ['def', 'hp', 'def', 'cdr', 'hp'], [['goho', 3], ['kon', 3]], '不會被擊退；生命低於 50% 時受到的傷害 −15%'];
    const kh = G.knockHero; if (kh) G.knockHero = function () { if (MB.ON().ts_abumi) return; return kh.apply(this, arguments); };
    const hh = G.hurtHero; G.hurtHero = function (a) { if (MB.ON().ts_abumi && G.H.hp < G.H.hpMax * 0.5) arguments[0] = a * 0.85; return hh.apply(this, arguments); }; })();
  const giveAbumi = () => { const MB = G.MEIBUTSU, R0 = G.RPG; if (!MB || F().ts_abumi_got) return; const it = MB.make('ts_abumi', R0.effLv ? R0.effLv() : R0.d().lv); if (!it) return; R0.addItem(it); F().ts_abumi_got = 1; G.SAVE.markDirty(); G.UI.banner('取得　守濱之鐙', '飾品：不會被擊退、低血時減傷'); };

  /* ---------- 亡魂化光（第 7 場） ---------- */
  const FADE = []; (function hkF() { const O = G.OCC; if (!O || !O.add || !G.TS) return G.WAIT(hkF, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); for (const f of FADE) if (f.map === SC.id) L.push({ y: f.y, oc: { fn: () => { const ms = (G.t - f.t0) * TK; if (ms > 1700) return; G.TS.drawGhost(f.u, f.x, f.y, 'fade', ms, f.flip, 0.95); } } }); }; })();

  /* ============================ 第 6～7 場　金田城跡 ============================ */
  const Q = G.QST; if (!Q || !Q.add) return;
  const act = Q.act, say2 = G.FN.say;
  const flag = k => Object.assign(act(() => { F()[k] = 1; G.SAVE.markDirty(); }), { _flag: k });   /* r3.488.0：_flag＝測試跳章補旗標用 */
  const PN = { shiro: '白丸', kuzuha: '葛葉', ibaraki: '茨木', hayate: '颯', shion: '汐音', yorimitsu: '源賴光', enno: '役小角', takemikazuchi: '建御雷' };
  const team = () => ((G.PARTY && G.PARTY.list) || []).map(P => P.id).filter(id => PN[id]);
  const moment = d => () => { const L = team().filter(i => d[i]); return (L.length ? L : G.DOGHERE() ? ['shiro'] : []).map(i => say2(PN[i], d[i])); };
  const Lx = (...a) => () => a.flatMap(x => typeof x === 'function' ? [].concat(x()) : [x]);
  const bossStep = (map, id) => ({ t: 'fn', map, text: '擊退蚩尤', run(q, done) { const D = B.DEF[id]; if (!D) { done(); return; }
      Promise.resolve(B.load(id)).then(() => G.ASSET.enemies(D.foes || [])).then(() => { if (SC.id !== map) return;
        B.start(id, { x: ARENA[0], y: ARENA[1], lv: Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) + 2), onWin: () => G.STORY.later(30, done) }); }); } });
  const WALL = [1120, 470];
  Q.add({ id: 'ts_m3', ch: 14, main: true, after: 'ts_m2', title: '金田城遺跡', desc: '人偶的手臂指著山上的石城。霧從那裡湧下來。', reward: { exp: 800, gold: 560 },
    steps: [
      { t: 'goto', map: 'T03', text: '帶著指南車進霧裡', lines: Lx(...G.LN('ts_m3.1')) },
      bossStep('T03', 'ts_chiyou'),
      { t: 'cut', map: 'T03', lines: [...G.LN('ts_m3.2'), flag('ts_chiyou')] },
      { t: 'talk', map: 'T03', at: WALL, u: 'n_ts_sukekuni', name: '亡魂', text: '石壘上的亡魂', lines: Lx(...G.LN('ts_m3.3'),
        moment({ shiro: '不認得，也可以一起守。我和小雪也是這樣開始的。', kuzuha: '牆是冷的，可是摸起來好像有人的溫度。', ibaraki: '守了七百年，總可以休息了吧。……我是說真的。', hayate: '從這裡看出去，風一路吹到大陸。他們每天都在看那邊吧。',
          shion: '這片海，終於安靜了。', yorimitsu: '前人築牆，後人守之。我們的刀，也只是這道牆的一塊石頭。', enno: '前鬼說他要搬一塊石頭回去當紀念。後鬼揍了他。……做得好。', takemikazuchi: '這座島的天空，乾淨了。' }),
        ...G.LN('ts_m3.4'),
        act(() => { const n = G.AMB && G.AMB.list.find(a => a.u === 'n_ts_sukekuni' || a.key === 'n_ts_sukekuni' || a.anim === 'n_ts_sukekuni'); const x = n ? n.x : WALL[0], y = n ? n.y : WALL[1]; if (n) { n._fa = 0; n.hidden = 1; } FADE.push({ map: 'T03', u: 'n_ts_sukekuni', x, y, t0: G.t, flip: G.H.x < x }); }),
        ...G.LN('ts_m3.5'), act(giveAbumi), flag('ts_tsushima_end')) }] });
}));

/* ■ 239_ts_oni
 * 說明    : 一段（完整）：鐵棒橫掃、踏地裂石（落點石裂）、長頸咬擊（前方直線）。
 *           二段（50%）：鬼首離體（播完才分成兩個單位）。剩下的血一人一半（例：原 1000 剩 500 → 頭 250／250、身 250／250）。
 *              鬼首：在空中追咬、俯衝咬住主角頭部（被咬住要連按掙脫，咬著會持續扣血）、吐鬼火。飛在空中只吃三成傷害。
 *              石身：盲揮鐵棒、往頭的方向走（想接回去）。只打其中一邊時，另一邊慢慢回血。
 *              景隆之弓（第 10 場取得）：右下多一顆「弓」鍵（鍵盤 F），每 3 秒一箭射鬼首；中箭硬直、墜地 3 秒（墜地時傷害全吃）。
 *           三段（頭、身各剩 30% 以下）：頭身試圖合體（1.6 秒動作＋0.4 秒停住）。這 2 秒內打到頭或身 → 合體失敗、各自暴走（出手更快、更痛）；
 *              沒被打斷 → 合體：血量＝頭＋身現值＋原上限 20%，之後不再分離，打倒播完整形態的消散。
 *           第 11 場（古墳）、第 12 場（神社歸來、重點時刻 G）→ 對馬・壹岐篇完（ts_end）：兩島改為一般地圖，常駐中國妖怪與不死系。
 * 素材    : a/p/b_ts_oni_*.webp（bosses.json：io_＝完整、iob_＝無首石身、ioh_＝鬼首、io_fx_*、io_arrow）
 * 依賴    : 26_boss、237_ts_story（G.TS）、238_ts_chiyou（名物掛法同守濱之鐙）、100_meibutsu、53_quest
 */
G.MOD(2210, '239_ts_oni', (function () {
  'use strict';
  const B = G.BOSS; if (!B || !B.api) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM, F = G.FN.flags;
  const { play, sc, lane, circle, inLane, inCircle, hit, S, sgn, begin, TK, HH } = B.api, rndA = B.api.rnd;
  const UK = 'b_ts_oni', U = () => A.get(UK), K = 0.34;
  const CL = (e, n) => { const u = U(); return u && (u.act[e.actor + '_' + n] || u.act[n]); };
  const C0 = n => { const u = U(); return u && u.act[n]; };
  const msT = (c, fi) => { if (!c) return 30; let ms = 0; for (let i = 0; i < fi && i < c.f.length; i++) ms += c.f[i][6]; return Math.max(1, Math.round(ms / TK)); };
  const durT = c => c ? Math.round(A.dur(c) / TK) : 30;
  const evT = (c, j) => c ? msT(c, (c.evs || [c.ef])[j || 0]) : 30;
  const pick = G.FN.pick;
  const TKON = () => !!(G.TK && G.TK.LIVE && G.TK.LIVE.on);
  const say = (t, who) => G.DLG.start([{ who: who || '窟之鬼王', text: t }]);   /* r3.490.0：原本「鬼王」→ 被當成本篇的鬼王（半身像、對話登場圖都錯）；窟之鬼王沒有半身像 */
  const ARENA = [950, 640];
  const head = enc => enc.units.find(u => u.actor === 'ioh'), body = enc => enc.units.find(u => u.actor !== 'ioh');
  const alive = e => e && e.st !== 'dead';
  const fiOf = (c, ms) => { let t = Math.min(ms, A.dur(c) - 1); for (let i = 0; i < c.f.length; i++) { t -= c.f[i][6]; if (t < 0) return i; } return c.f.length - 1; };
  function setForm(e, actor) { const u = U(), c = u && u.act[actor + '_idle_r']; e.actor = actor; if (!c) return; const a = c.f.map(f => f[5]).sort((p, q) => p - q), vh = a[a.length >> 1]; e.vh = vh; e.size = e.ratio = 2.4 / 620 * vh / K; }
  /* 頭中心（世界座標）＝地面點＋cy */
  const headC = e => { const c = CL(e, e.an) || CL(e, 'fly'), i = c ? fiOf(c, e.at) : 0, cy = c && c.cy ? c.cy[i] : -60; return [e.x, e.y + cy * sc(e)]; };
  const flying = e => alive(e) && e.actor === 'ioh' && !(e.mv && (e.mv.k === 'knocked' || e.mv.k === 'hold' || e.mv.k === 'rejoin'));

  function mkHead(enc, x, y, hp) { const b = body(enc); const o = { type: b.type, bb: 1, enc, D: b.D, actor: 'ioh', name: '鬼首', def0: { id: 'ioh', name: '鬼首', moves: [] }, unit: UK, size: 1, vh: 1, ratio: 1, x, y, lv: b.lv, atk: b.atk, def: b.def,
      hp, hpMax: hp, face: b.face, st: 'walk', t: 0, at: 0, an: 'fly', aloop: true, delay: 0, flash: 0, kb: 0, alpha: 1, boss: true, mv: null, poise: 0, idx: 1, ph: 0, brk: 0, _lh: 0, cd2: S(1) };
    setForm(o, 'ioh'); enc.units.push(o); G.E.push(o); return o; }

  const MV = {
    /* ---- 完整形態 ---- */
    sweep: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'club_sweep'); const c = CL(e, 'club_sweep'); m.T = evT(c); m.L = durT(c); m.cx = e.x + e.face * HH() * 1.2; m.cy = e.y; circle(m.cx, m.cy, HH() * 1.3, m.T); },
      step(e, m) { if (m.t === m.T) { if (B.slashFx) { B.slashFx(m.cx, m.cy - HH() * 0.7, HH() * 2.4, e.face, ['#c0503a', '#ffd0b0', '#2a0c06'], 'SL2', 0.15); B.impactFx(m.cx + e.face * HH() * 0.5, m.cy, 1.2, ['#c0503a', '#ffd0b0', '#2a0c06']); }   /* r3.616.0：石棒橫掃 */
        if (inCircle(m.cx, m.cy, HH() * 1.3)) hit(e, 1.1); SC.shake = Math.max(SC.shake || 0, 5); } return m.t >= m.L; } },
    stomp: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'stomp'); const c = CL(e, 'stomp'); m.T = evT(c); m.L = durT(c); const g = c && c.go || [50, 0]; m.gx = e.x + g[0] * sc(e) * e.face; m.gy = e.y; circle(m.gx, m.gy, HH() * 1.6, m.T); },
      step(e, m) { if (m.t === m.T) { if (B.stompFx) B.stompFx(m.gx, m.gy, 1.8, ['#c0503a', '#ffd0b0', '#2a0c06']);   /* r3.616.0：踏地裂＋碎石 */ if (inCircle(m.gx, m.gy, HH() * 1.6)) hit(e, 1.2); SC.shake = Math.max(SC.shake || 0, 9); e.enc.v.cracks.push({ x: m.gx, y: m.gy, t: 0 }); } return m.t >= m.L; } },
    bite: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'neck_bite'); const c = CL(e, 'neck_bite'); m.T = evT(c); m.L = durT(c); m.x1 = e.x + e.face * HH() * 2.6; lane(e.x, e.y, m.x1, e.y, HH() * 0.7, m.T); },
      step(e, m) { if (m.t === m.T && B.biteFx) B.biteFx(m.x1 - e.face * HH() * 0.4, e.y - HH() * 0.6, HH() * 1.4, e.face, ['#c0503a', '#ffd0b0', '#2a0c06']);   /* r3.616.0：伸頸咬 */
        if (m.t === m.T && inLane(e.x, e.y, m.x1, e.y, HH() * 0.7)) hit(e, 1.0); return m.t >= m.L; } },
    separate: { go(e, m) { play(e, 'separate'); m.L = durT(CL(e, 'separate')); G.UI.banner('鬼首離體', '頭飛起來了——用景隆之弓射牠！'); },
      step(e, m) { if (m.t >= m.L) { const enc = e.enc, v = enc.v, c = CL(e, 'separate'), hc = c && c.hc ? c.hc[c.hc.length - 1] : [20, -170], s = sc(e), hx = e.x + hc[0] * s * e.face, hy = e.y;
          const half = Math.max(1, e.hp / 2); setForm(e, 'iob'); e.hpMax = half; e.hp = half; e.name = '石身'; e._lh = 0; v.sep = 1; const h = mkHead(enc, hx, hy, half); h.face = e.face; play(h, 'fly', true); play(e, 'idle', true);
          G.STORY.later(10, () => { say('（頭）飛、飛起來了！跟那時候一樣！這次我要咬住你的頭！'); if (F().ts_bow) G.UI.toast('用景隆之弓（右下「弓」鍵／F）射飛起的鬼首！'); }); return true; } return false; } },
    /* ---- 無首石身 ---- */
    flail: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'flail'); const c = CL(e, 'flail'); m.H = (c.evs || [3, 6]).map(i => msT(c, i)); m.L = durT(c); m.cx = e.x + e.face * HH() * 1.1; m.cy = e.y; circle(m.cx, m.cy, HH() * 1.25, m.H[0]); },
      step(e, m) { if (m.H.includes(m.t) && B.clawFx) { const j = m.H.indexOf(m.t); B.clawFx(m.cx, m.cy - HH() * 0.6, HH() * 1.5, j % 2 ? -e.face : e.face, ['#c0503a', '#ffd0b0', '#2a0c06'], j % 2 ? 'SL7' : 'SL1'); B.impactFx(m.cx, m.cy, 0.9, ['#c0503a', '#ffd0b0', '#2a0c06']); }   /* r3.616.0：無首亂揮 */
        if (m.H.includes(m.t) && inCircle(m.cx, m.cy, HH() * 1.25)) hit(e, 0.9 * (e.enc.v.rage ? 1.3 : 1)); return m.t >= m.L; } },
    /* ---- 鬼首 ---- */
    chase: { go(e, m) { m.n = S(0.6); const c = CL(e, 'chase_bite'); m.T = evT(c); m.L = durT(c); m.p = 0; },
      step(e, m) { if (m.p === 0) { const dx = H.x - e.face * HH() * 0.8 - e.x, dy = H.y + 2 - e.y, d = Math.hypot(dx, dy) || 1; e.x += dx / d * Math.min(d, 4.5); e.y += dy / d * Math.min(d, 3); e.face = sgn(H.x - e.x) || e.face;
          if (d < 12 || m.t >= m.n) { m.p = 1; m.t0 = m.t; play(e, 'chase_bite'); circle(e.x + e.face * HH() * 0.7, e.y, HH() * 0.8, m.T); m.cx = e.x + e.face * HH() * 0.7; m.cy = e.y; } return false; }
        const t = m.t - m.t0; if (t === m.T && B.biteFx) B.biteFx(m.cx, m.cy - HH() * 0.5, HH() * 1.1, e.face, ['#c0503a', '#ffd0b0', '#2a0c06']);   /* r3.616.0：鬼首追咬 */
        if (t === m.T && inCircle(m.cx, m.cy, HH() * 0.8)) hit(e, 0.85 * (e.enc.v.rage ? 1.3 : 1)); return t >= m.L; } },
    dive: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'dive_bite'); const c = CL(e, 'dive_bite'); m.T = evT(c); m.L = durT(c); m.x0 = e.x; m.y0 = e.y; m.tx = H.x - e.face * HH() * 0.3; m.ty = H.y + 2; circle(H.x, H.y, HH() * 0.7, m.T, '230,60,50'); },
      step(e, m) { if (m.t <= m.T) { const q = m.t / m.T; e.x = m.x0 + (m.tx - m.x0) * q; e.y = m.y0 + (m.ty - m.y0) * q; }
        if (m.t === m.T && B.biteFx) { B.biteFx(m.tx, m.ty - HH() * 0.5, HH() * 1.2, e.face, ['#c0503a', '#ffd0b0', '#2a0c06']); B.impactFx(m.tx, m.ty, 0.8, ['#c0503a', '#ffd0b0', '#2a0c06']); }   /* r3.616.0：俯衝咬 */
        if (m.t === m.T && inCircle(H.x, H.y, HH() * 0.7) && G.H.hp > 0 && !(G.H.inv > 0) && Math.hypot(G.H.x - H.x, G.H.y - H.y) < 2) { B.api.end(e); begin(e, 'hold'); return false; }
        return m.t >= m.L; } },
    hold: { go(e, m) { play(e, 'hold_bite', true); m.n = 0; m.need = 10; m.L = S(3.5); e.enc.v.hold = m; G.UI.banner('被咬住了！', '連按攻擊掙脫'); },
      step(e, m) { e.x = G.H.x + G.H.face * 4; e.y = G.H.y + 3; G.H._stn = Math.max(G.H._stn || 0, 3); G.HDEB && G.HDEB.set('bite', 3); if (m.t % 40 === 20) { hit(e, 0.35); if (B.biteFx) B.biteFx(G.H.x, G.H.y - HH() * 0.6, HH() * 0.9, e.face, ['#c0503a', '#ffd0b0', '#2a0c06']); }   /* r3.616.0：咬住每口 */
        if (m.n >= m.need || m.t >= m.L) { G.UI.toast(m.n >= m.need ? '掙脫了！' : '鬼首鬆口了'); G.H._stn = 0; G.H.inv = Math.max(G.H.inv || 0, 40); e.x = G.H.x - G.H.face * HH() * 1.4; e.y = G.H.y; return true; } return false; },
      stop(e) { e.enc.v.hold = null; } },
    spit: { go(e, m) { e.face = sgn(H.x - e.x) || e.face; play(e, 'spit_fire'); const c = CL(e, 'spit_fire'); m.T = evT(c); m.L = durT(c); m.tx = H.x; m.ty = H.y; circle(m.tx, m.ty, HH() * 0.75, m.T + 30, '240,120,60'); },
      step(e, m) { if (m.t === m.T) { const [hx, hy] = headC(e); e.enc.v.fire.push({ e, x0: e.x + e.face * HH() * 0.5, y0: e.y, z0: e.y - hy, x1: m.tx, y1: m.ty, t: 0, n: 30 }); } return m.t >= m.L; } },
    /* 中箭墜地：接地起算 3 秒 */
    knocked: { go(e, m) { play(e, 'knocked_down'); const c = CL(e, 'knocked_down'); m.G = evT(c); m.L = durT(c); m.E = m.G + S(3); G.UI.toast('射中了！鬼首墜地 3 秒'); },
      step(e, m) { if (m.t === m.G) SC.shake = Math.max(SC.shake || 0, 4); if (m.t >= m.E) { play(e, 'fly', true); return true; } return false; } },
    /* 頭身合體：1.6 秒＋停 0.4 秒；期間被打中就中斷 */
    rejoin: { go(e, m) { const v = e.enc.v, b = body(e.enc); play(e, 'rejoin'); m.L = S(2); m.x0 = e.x; m.y0 = e.y; v.rj = { t: 0 }; if (b) { if (b.mv) B.api.end(b); play(b, 'idle', true); b.face = sgn(e.x - b.x) || b.face; }
        G.UI.banner('頭身要合體了！', '2 秒內打中頭或身體就能打斷'); },
      step(e, m) { const b = body(e.enc); if (!b || !alive(b)) return true; const curve = [0, 0.07, 0.15, 0.25, 0.37, 0.5, 0.62, 0.74, 0.84, 0.92, 0.97, 1], q0 = Math.min(1, m.t / S(1.6)), qi = q0 * 11, q = curve[Math.floor(qi)] + (curve[Math.min(11, Math.floor(qi) + 1)] - curve[Math.floor(qi)]) * (qi % 1);
        const c = C0('iob_idle'), nk = c && c.neck ? c.neck[0] : [0, -160], s = sc(b), nx = b.x + nk[0] * s * b.face, tx = nx, ty = b.y + 1; e.x = m.x0 + (tx - m.x0) * q; e.y = m.y0 + (ty - m.y0) * q;
        if (m.t >= m.L) { merge(e.enc); return true; } return false; }, stop(e) { e.enc.v.rj = null; } } };

  function merge(enc) { const v = enc.v, h = head(enc), b = body(enc); if (!h || !b) return; const hp = h.hp + b.hp + v.hp0 * 0.2; h.alpha = 0; h.st = 'dead'; enc.units = enc.units.filter(u => u !== h); G.E = G.E.filter(u => u !== h);
    setForm(b, 'io'); b.hpMax = v.hp0; b.hp = Math.min(v.hp0, hp); b.name = '窟之鬼王'; v.merged = 1; v.sep = 0; v.rj = null; play(b, 'idle', true); G.UI.banner('頭身合體了', '鬼王的力量回來了一些'); say('回、回來……我的身體……'); }
  function breakRejoin(enc) { const v = enc.v, h = head(enc); if (!v.rj) return; v.rj = null; v.rage = 1; if (h && h.mv && h.mv.k === 'rejoin') { h.mv = null; h.st = 'walk'; play(h, 'fly', true); }
    for (const u of enc.units) u.atk = Math.round(u.atk * 1.3); G.UI.banner('合體被打斷了', '頭和身體各自暴走！'); say('回、回來……我的身體……'); }

  function director(enc) { const v = enc.v; v.t++; fxStep(enc);
    const b = body(enc), h = head(enc);
    /* 完整形態 */
    if (!v.sep) { const e = b; if (!alive(e)) return; if (enc.cd > 0) enc.cd--;
      if (!TKON() && !v.merged && !v.sepDone && e.hp <= v.hp0 * 0.5 + 1 && !e.mv) {   /* r3.826：天下爭霸不分離（景隆之弓是劇情機關） */  v.sepDone = 1; begin(e, 'separate'); return; }
      if (e.mv || enc.cd > 0) return; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5);
      begin(e, d < HH() * 1.8 ? pick(['sweep', 'stomp', 'sweep']) : d < HH() * 3 ? pick(['bite', 'stomp']) : pick(['bite'])); enc.cd = S(rndA(0.9, 1.4) * (v.merged ? 0.85 : 1)); return; }
    /* 分離：飛行中只吃三成傷害 */
    if (h) h.shield = flying(h) ? 0.7 : 0;
    /* 只打一邊，另一邊慢慢回血 */
    if (v.t % 30 === 0 && alive(h) && alive(b) && !v.rj) { const hr = G.t - (h._lh || 0) < S(4), br = G.t - (b._lh || 0) < S(4);
      if (hr && !br) b.hp = Math.min(b.hpMax, b.hp + b.hpMax * 0.012); if (br && !hr) h.hp = Math.min(h.hpMax, h.hp + h.hpMax * 0.012); }
    /* 合體條件：兩邊都 ≤30% */
    if (!v.rjTried && alive(h) && alive(b) && h.hp <= h.hpMax * 0.3 && b.hp <= b.hpMax * 0.3 && !(h.mv && h.mv.k === 'hold')) { v.rjTried = 1; if (h.mv) B.api.end(h); begin(h, 'rejoin'); return; }
    if (v.rj) return;
    const rk = v.rage ? 0.6 : 1;
    if (alive(b) && !b.mv) { if (b.cd2 > 0) b.cd2--; else if (Math.hypot(H.x - b.x, (H.y - b.y) * 1.5) < HH() * 2) { begin(b, 'flail'); b.cd2 = S(rndA(1.4, 2.2) * rk); } }
    if (alive(h) && !h.mv) { if (h.cd2 > 0) h.cd2--; else { const d = Math.hypot(H.x - h.x, (H.y - h.y) * 1.5); begin(h, d > HH() * 3 ? pick(['spit', 'dive', 'chase']) : pick(['chase', 'dive', 'spit', 'chase'])); h.cd2 = S(rndA(1.0, 1.6) * rk); } } }

  function fxStep(enc) { const v = enc.v;
    for (const c of v.cracks) c.t++; v.cracks = v.cracks.filter(c => c.t < 60);
    for (const p of v.fire) { p.t++; if (p.t === p.n) { if (inCircle(p.x1, p.y1, HH() * 0.75)) hit(p.e, 0.9); v.boom.push({ x: p.x1, y: p.y1, t: 0 }); if (B.fxNew) B.fxNew('ts_ember_burst', p.x1, p.y1, HH() * SC.depth(p.y1) * 1.8, 1); }   /* r3.616.0：火球落地爆炸＋焦痕 */ } v.fire = v.fire.filter(p => p.t < p.n);
    for (const q of v.boom) q.t++; v.boom = v.boom.filter(q => q.t < 30);
    /* 景隆之弓的箭 */
    for (const a of v.arrows) { a.t++; const h = head(enc); if (a.t >= a.n) { a.done = 1; if (h && alive(h)) { const [hx, hy] = headC(h); if (Math.hypot(hx - a.x1, hy - a.y1) < HH() * 1.2 && (flying(h) || (h.mv && h.mv.k === 'hold'))) { if (h.mv && h.mv.k === 'hold') { G.H._stn = 0; G.H.inv = Math.max(G.H.inv || 0, 40); } v.hits.push({ x: hx, y: hy, t: 0 }); h.shield = 0; G.damageOni(h, 1.2, true, false, { rune: 1 }); if (alive(h)) { if (h.mv) B.api.end(h); begin(h, 'knocked'); } } else G.UI.toast('沒射中'); } } }
    v.arrows = v.arrows.filter(a => !a.done); for (const q of v.hits) q.t++; v.hits = v.hits.filter(q => q.t < 30);
    if (v.bowCd > 0) v.bowCd--; }
  function shootBow() { const enc = B.enc; if (!enc || enc.id !== 'ts_oni' || !F().ts_bow) return; const v = enc.v, h = head(enc); if (v.bowCd > 0 || !h || !alive(h)) return;
    const [hx, hy] = headC(h); v.bowCd = S(3); v.arrows.push({ x0: G.H.x, y0: G.H.y - HH() * 0.7 * SC.depth(G.H.y), x1: hx, y1: hy, t: 0, n: 14 }); G.H.face = sgn(hx - G.H.x) || G.H.face; }

  function drawOver(enc) { const v = enc.v, u = U(); if (!u) return;
    const ck = C0('io_fx_stone_crack'); if (ck) for (const c of v.cracks) A.draw(u, A.frameAt(ck, c.t * TK), c.x, c.y, HH() * SC.depth(c.y) * 2.6 / (512 * ck.k), false, Math.min(1, (60 - c.t) / 15));
    const fi = C0('io_fx_oni_fire'); if (fi) for (const p of v.fire) { const q = p.t / p.n, x = p.x0 + (p.x1 - p.x0) * q, y = p.y0 + (p.y1 - p.y0) * q, z = p.z0 * (1 - q) + HH() * 1.2 * 4 * q * (1 - q);
      A.draw(u, A.frameAt({ f: fi.f, loop: true }, p.t * TK), x, y - z, HH() * SC.depth(y) * 0.9 / (256 * fi.k), p.x1 < p.x0, 1); }
    for (const q of v.boom) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const k = HH() * SC.depth(q.y), r = k * (0.4 + q.t / 30 * 0.6), g = ctx.createRadialGradient(q.x, q.y - k * 0.2, 0, q.x, q.y - k * 0.2, r); g.addColorStop(0, `rgba(255,160,90,${0.8 * (1 - q.t / 30)})`); g.addColorStop(1, 'rgba(200,40,30,0)'); ctx.fillStyle = g; ctx.fillRect(q.x - r, q.y - k * 0.2 - r, r * 2, r * 2); ctx.restore(); }
    const ar = C0('io_arrow'); if (ar) for (const a of v.arrows) { const q = a.t / a.n, x = a.x0 + (a.x1 - a.x0) * q, y = a.y0 + (a.y1 - a.y0) * q; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(a.y1 - a.y0, a.x1 - a.x0)); A.draw(u, ar.f[0], 0, 0, HH() * 0.75 / (128 * ar.k), false, 1); ctx.restore(); }
    const bh = C0('io_fx_bow_hit'); if (bh) for (const q of v.hits) A.draw(u, A.frameAt(bh, q.t * TK), q.x, q.y, HH() * 1.2 / (256 * bh.k), false, 1);
    if (v.hold) { const m = v.hold; G.txt('連按掙脫　' + Math.min(m.n, m.need) + '／' + m.need, G.H.x, G.H.y - HH() * 1.9 * SC.depth(G.H.y), 12, '#ffd0a0', 'center', G.FONT_S, 900); } }
  function drawSelf(e) { const u = U(); if (!u) return false; if (e.alpha < 0.02) return true; const fr = B.api.frameOf(e, e.an, e.at, e.aloop) || B.api.frameOf(e, e.actor === 'ioh' ? 'fly' : 'idle', G.t * TK, true); if (!fr) return true;
    const s = sc(e), fl = B.api.flip(e.face, e.D.nat), a = e.st === 'dead' ? (e.t > S(3) ? Math.max(0, 1 - (e.t - S(3)) / S(1)) : 1) : e.alpha, k = HH() * SC.depth(e.y);
    ctx.save(); ctx.fillStyle = `rgba(0,0,0,${e.actor === 'ioh' ? 0.18 : 0.28})`; ctx.beginPath(); ctx.ellipse(e.x, e.y, k * (e.actor === 'ioh' ? 0.45 : 0.7), k * 0.16, 0, 0, 6.283); ctx.fill(); ctx.restore();
    A.draw(u, fr, e.x, e.y, s, fl, a); if (e.flash > 0) { const w = A.white(u, fr), kk = s * (fr[8] || 1); ctx.save(); ctx.globalAlpha = e.flash / 10 * a; if (fl) { ctx.translate(e.x * 2, 0); ctx.scale(-1, 1); } ctx.drawImage(w, e.x - fr[4] * kk, e.y - fr[5] * kk, fr[2] * kk, fr[3] * kk); ctx.restore(); }
    return true; }

  B.reg('ts_oni', { kit: { melee: e => ({ io: { an: 'club_sweep', off: 1.4, r: 1.9, n: 1, part: 'SL2', w: 2.8, P: ['#d8c8a8', '#fff4e0', '#2a2218'], m: 1.0, at0: 0.45, kb: 1.3 }, iob: { an: 'flail', off: 1.3, r: 1.8, n: 2, part: 'SL2', w: 2.6, P: ['#d8c8a8', '#fff4e0', '#2a2218'], m: 0.9 }, ioh: { an: 'chase_bite', off: 1.0, r: 1.4, n: 1, part: 'SL2', w: 2.0, P: ['#ff5a18', '#ffe0b0', '#3a1408'], m: 0.8 } })[e.actor], close: e => e.actor === 'ioh' ? null : { an: 'run', at: 0.25, max: 4.2, v: 26 },
      burst: { name: '鬼　怨念連擊！', seq: e => ({ io: ['sweep', 'stomp', 'sweep'], iob: ['flail', 'flail'], ioh: ['chase', 'spit'] })[e.actor] || ['__pause'] } },   /* r3.590.0：普攻／近身／爆發 */
    name: '窟之鬼王', sub: '百合若斬下的鬼', unit: UK, hpK: 22, atkK: 2.0, nat: 1, dir: 'r', ts: 1,
    actors: [{ id: 'io', name: '窟之鬼王', size: 2.411, moves: [] }], mv: MV, director, drawOver, drawSelf,
    idle: e => { const enc = e.enc, v = enc && enc.v; if (!v) return false;
      if (e.actor === 'iob') { const h = head(enc); if (h && alive(h) && Math.hypot(h.x - e.x, h.y - e.y) > HH() * 2.5 && Math.hypot(H.x - e.x, (H.y - e.y) * 1.5) > HH() * 1.6) { if (e.an !== 'walk') play(e, 'walk', true); B.api.walkTo(e, h.x, h.y, v.rage ? 1.6 : 1.1); e.face = sgn(h.x - e.x) || e.face; return true; } }
      if (e.actor === 'ioh') { const dx = H.x - e.face * HH() * 2 - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy); if (e.an !== 'fly') play(e, 'fly', true); if (d > 8) { e.x += dx / d * Math.min(d, v.rage ? 3 : 2.2); e.y += dy / d * Math.min(Math.abs(dy), 1.6); } e.face = sgn(H.x - e.x) || e.face; return true; }
      return false; },
    onDamage(e, d) { e._lh = G.t; const v = e.enc && e.enc.v; if (v && v.rj && d > 0) breakRejoin(e.enc); return false; },
    floor: e => { const v = e.enc && e.enc.v; if (!v || TKON()) return null; return !v.sepDone && !v.merged ? v.hp0 * 0.5 : null; },
    init(enc) { const e = enc.units[0]; enc.name = '窟之鬼王'; e.face = -1; e._lh = 0; e.cd2 = 0;
      enc.v = { t: 0, hp0: e.hpMax, sep: 0, sepDone: 0, merged: 0, rj: null, rjTried: 0, rage: 0, cracks: [], fire: [], boom: [], arrows: [], hits: [], bowCd: 0, hold: null }; },
    finish(enc) { const v = enc.v; v.fire = []; v.arrows = []; v.hold = null; G.H._stn = 0; } });
  if (G.GDB) G.GDB.L.ts_oni = { map: 'T06', at: ARENA, name: '窟之鬼王' };

  /* ---------- 景隆之弓：右下專鍵（鍵盤 F）；被咬住時任何鍵／點擊都算掙脫 ---------- */
  const on = () => B.enc && B.enc.id === 'ts_oni' && !B.enc.done && G.mode === 'play' && F().ts_bow;
  let BT = null; const IMB = new Image(); IMB.src = 'a/ts/ico_bow.webp?v=' + G.VER;
  const mash = () => { const v = B.enc && B.enc.id === 'ts_oni' && B.enc.v; if (v && v.hold) { v.hold.n++; return true; } return false; };
  const ud0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ud0(); BT = null; if (!on() || !B.enc.v.sep || (G.DLG && G.DLG.active())) return; const v = B.enc.v, r = 27, x = G.LW - 300 - (G.SAFE.r || 0), y = G.LH - 100 - (G.SAFE.b || 0), ok = !(v.bowCd > 0);
    ctx.save(); ctx.fillStyle = ok ? 'rgba(60,40,24,.9)' : 'rgba(20,16,14,.85)'; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); ctx.strokeStyle = ok ? 'rgba(243,217,138,.95)' : 'rgba(227,194,122,.4)'; ctx.lineWidth = 2; ctx.stroke();
    if (IMB.complete && IMB.naturalWidth) { ctx.globalAlpha = ok ? 1 : 0.45; ctx.drawImage(IMB, x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7); ctx.globalAlpha = 1; }
    if (!ok) { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + 6.283 * v.bowCd / S(3)); ctx.fill(); }
    ctx.restore(); G.txt('弓', x, y + r + 9, 11, '#f3d98a', 'center', G.FONT_S, 900); BT = { x: x - r, y: y - r, w: r * 2, h: r * 2 }; };
  (function hkT() { const PY = G.PARTY; if (!PY || !PY.tap) return G.WAIT(hkT, 80); const tp0 = PY.tap; PY.tap = function (p) { if (mash()) return true; if (BT && p.x >= BT.x && p.x <= BT.x + BT.w && p.y >= BT.y && p.y <= BT.y + BT.h) { shootBow(); return true; } return tp0.apply(this, arguments); }; })();
  addEventListener('keydown', ev => { if (!B.enc || B.enc.id !== 'ts_oni') return; if (mash()) return; if ((ev.key === 'f' || ev.key === 'F') && on()) shootBow(); });
  addEventListener('pointerdown', () => { mash(); }, true);

  /* ---------- 百合若之兜（名物：頭部） ---------- */
  (function hkMB() { const MB = G.MEIBUTSU; if (!MB || !MB.UQ) return G.WAIT(hkMB, 80);
    MB.UQ.ts_kabuto = ['百合若之兜', 'head', null, ['hp', 'def', 'atk', 'crit', 'hp'], [['zan', 3], ['goho', 3]], '對頭目傷害 +15%；被抓住、咬住、定身的時間減半'];
    const dm = G.damageOni; G.damageOni = function (e, m) { if (MB.ON().ts_kabuto && e && (e.bb || e.boss) && !(arguments[4] && (arguments[4].party || arguments[4].rune))) arguments[1] = m * 1.15; return dm.apply(this, arguments); };
    (function hs() { if (!G.heroStep) return G.WAIT(hs, 60); const h0 = G.heroStep; G.heroStep = function () { if (MB.ON().ts_kabuto && G.H._stn > 0 && (G.t & 1)) G.H._stn--; return h0.apply(this, arguments); }; })(); })();
  const giveKabuto = () => { const MB = G.MEIBUTSU, R0 = G.RPG; if (!MB || F().ts_kabuto_got) return; const it = MB.make('ts_kabuto', R0.effLv ? R0.effLv() : R0.d().lv); if (!it) return; R0.addItem(it); F().ts_kabuto_got = 1; G.SAVE.markDirty(); G.UI.banner('取得　百合若之兜', '頭部：對頭目傷害提升、被定住的時間減半'); };

  /* ---------- 結局後：對馬、壹岐常駐妖怪 ---------- */
  const FOES = { T01: ['ts_yuan_spear', 'ts_yuan_bow', 'ts_yuan_bomb', 'skel'], T02: ['qiongqi', 'taowu', 'ts_yuan_spear', 'ts_yuan_bow'], T03: ['hundun', 'xingtian', 'ts_yuan_spear', 'ts_yuan_bomb'],
    T04: ['hone_onna', 'fuhai', 'ts_yuan_spear', 'ts_yuan_bow'], T05: ['skel', 'gashadokuro', 'hanba', 'skelred'], T06: ['gaki', 'onryo', 'taotie', 'gaki'] };
  (function hkS() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hkS, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); try { if (FOES[id] && F().ts_end) { const d = SC.def; d.foes = FOES[id];   /* 先載圖，載好才改成一般地圖並出怪（02_scene 進圖當下就會出怪，圖沒好會變成赤鬼） */
        if (G.ASSET && G.ASSET.enemies) G.ASSET.enemies(FOES[id]); let n = 0; const wt = () => { if (SC.id !== id || B.enc) return; if (!FOES[id].every(t => G.enemyUnit(t)) && ++n < 30) return G.WAIT(wt, 200); const d = SC.def; d.safe = false; d.spawn = [3, 5]; if (!G.E.some(e => e.st !== 'dead')) SC.autoSpawn(); }; setTimeout(wt, 200); } } catch (x) {} return r; }; })();

  /* ============================ 第 11～12 場 ============================ */
  const Q = G.QST; if (!Q || !Q.add) return;
  const act = Q.act, s2 = G.FN.say;
  const flag = k => Object.assign(act(() => { F()[k] = 1; G.SAVE.markDirty(); }), { _flag: k });   /* r3.488.0：_flag＝測試跳章補旗標用 */
  const go = (to, at) => act(() => { SC.trans = { t: 0, to, at: at || null }; });
  const gdTrue = () => !!((F().endSeen_true || F().ending === 'true') && F().ng2_done);   /* r3.713.0：雪與道滿要等「雪的歸來」之後才在場 */
  const PN = { shiro: '白丸', kuzuha: '葛葉', ibaraki: '茨木', hayate: '颯', shion: '汐音', yorimitsu: '源賴光', enno: '役小角', takemikazuchi: '建御雷' };
  const team = () => ((G.PARTY && G.PARTY.list) || []).map(P => P.id).filter(id => PN[id]);
  const moment = d => () => { const L = team().filter(i => d[i]); return (L.length ? L : G.DOGHERE() ? ['shiro'] : []).map(i => s2(PN[i], d[i])); };
  const Lx = (...a) => () => a.flatMap(x => typeof x === 'function' ? [].concat(x()) : [x]);
  const bossStep = { t: 'fn', map: 'T06', text: '擊退窟之鬼王', run(q, done) { const D = B.DEF.ts_oni; if (!D) { done(); return; }
      Promise.resolve(B.load('ts_oni')).then(() => { if (SC.id !== 'T06') return; B.start('ts_oni', { x: ARENA[0], y: ARENA[1], lv: Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) + 2), onWin: () => G.STORY.later(30, done) }); }); } };
  Q.add({ id: 'ts_m5', ch: 14, main: true, after: 'ts_m4', title: '鬼窟', desc: '古墳裡，那顆頭在長出身體。', reward: { exp: 900, gold: 640 },
    steps: [
      { t: 'goto', map: 'T06', text: '進入鬼窟古墓', lines: G.LN('ts_m5.1') },
      bossStep,
      { t: 'cut', map: 'T06', lines: [...G.LN('ts_m5.2'),
        act(giveKabuto), flag('ts_oni'), ...G.LN('ts_m5.3'), go('hub_shrine')] },
      { t: 'talk', map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', text: '神社：和小雪回到神社', lines: Lx(...G.LN('ts_m5.4'), () => gdTrue() ? G.LN('ts_m5.6') : G.LN('ts_m5.7'),
        moment({ shiro: '亡魂不是在等敵人。是在等有人說「可以了」。', kuzuha: '蚩尤最後在笑耶。被打敗了還笑……好奇怪，可是我有點懂。', ibaraki: '那個鬼頭，到最後都還在找斬他的人。……我以前也是。找到以後，才發現沒什麼好找的。',
          hayate: '對馬的風，最後變成從海上吹來的了。很舒服。', shion: '海鳥回來了。……那就好。', yorimitsu: '百合若的兜，我會好好保管。武士的債，總要有人替他收尾。', enno: '前鬼說他也想要一頂頭盔。我說，你先把角收起來再說。', takemikazuchi: '大陸的戰神，被一輛車打敗兩次。……我會記住這個教訓。' }),
        ...G.LN('ts_m5.5'), act(() => { F().ts_end = 1; G.SAVE.markDirty(); G.STORY.later(30, () => G.UI.banner('外傳　對馬・壹岐篇　完', '兩座島開放自由探索')); })) }] });
}));
