/* ==========================================================================
 * 神諭之地 重製版 — 77_moves.js
 * Version : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.850.0  (2026-12-26)　道場師父親自傳授：入門與每次升段有對話、示範、當場練習；12 招與招式等級改看段位；熟練度提示修正；定時世界頭目關閉
 * 舊版    : r3.848.0  (2026-12-26)　身法改 8 系 27 招、身法天賦 7 項重做、劍聖判定補上；第一章加 5 種小型怪與等級調整；33 段任務開場；修幻步三閃飛到地圖邊、招式衝出邊界、合戰大將不下令
 * 舊版    : r3.836.0  (2026-12-24)　近戰 48 招重做 31 招（打刀 7、野太刀 7、薙刀 9、槍 8：走位、躍起、翻滾、地裂掀岩、踢擊，每把只留一招反擊）；前一招殘留的火焰、延遲爆裂不再打斷下一招；野太刀火焰跟屬性變色；長虹突貫沿路貫穿的敵人一起炸開；秘傳提示與招式名稱更新
 * 舊版    : r3.835.1  (2026-12-24)　弓和鐵砲：子彈與箭變形修正、特效配色統一跟武器與屬性（不再冒藍光）、直線招式出手前對準敵人那一排、爆炸跟屬性變色、折返擊 Lv3 暈眩 1 秒；槍點星舊紫色閃電換新
 * 舊版    : r3.835.0  (2026-12-24)　鐵砲、和弓 24 招重做（走位、躍起、翻滾、爆炸地裂、命中加寬、每把只留一招反擊）；貼身開槍打空修正；沉蓄、一點突改 0.75 秒蓄滿；勾玉屬性攻擊卡頓修正
 * 變更    : r3.34.0 新增。招式（組合技）新引擎＋秘傳連技（規格 VFX_SPEC v2.1 第二、三節）。
 *           ・招式池：每把武器 12 招（沿用 12 個動作圖），分類 起／連／收／架；熟練度 1–11 逐招解鎖。
 *           ・招式依「招式設計」演出：時間軸（第幾格做什麼）＋程式特效（76_vfx），命中判定與特效同一份路徑，不看人物圖的武器位置。
 *           ・連段加成：起→連 ×1.1；連→收 ×1.3（命中回饋升一級）。前一招收招前 8 格起可以接下一段（取消收招）。
 *           ・秘傳連技：最近 3 招（跨鍵也算）照某組順序、每招都有打中、間隔 1 秒內 → 最後那顆鍵發光 0.6 秒，按第 4 下出秘傳。
 *             未參悟也會發光；第一次發動＝參悟（存 rpg.hiden[id]=1）。秘傳書（選單 武器 › 秘傳書）只顯示「？？？」，提示來自店舖／神社升級。
 *           ・招式資料由 78～80（各武器）與 81（秘傳）註冊：G.MV2.reg(武器, {id:def})、G.MV2.hiden(武器, [def])。
 * 存檔    : rpg.hiden（參悟）、rpg.hhint（取得的提示）；不改舊的招式鍵存檔格式（每鍵 3 段）。
 * 依賴    : 03_actors（heroStep／heroStartAct／IN）、13_weapons（W.chain／MV）、15_skill（G.SKB get／start／tick／counter）、76_vfx、08_menu、58_forge（升級）。
 * ========================================================================== */
'use strict';
(function () {
  const H = G.H, SC = G.SC, VX = G.VX, W = G.WPN, HH = () => G.HERO_H, S = y => SC.depth(y);
  const MV2 = G.MV2 = { D: {}, HD: {}, U: {}, POOL: {}, hist: [] };
  const rd = () => G.RPG.d();
  const CATN = { '起': '起手', '連': '連接', '收': '收尾', '架': '架勢' };
  /* ---------- 註冊 ---------- */
  MV2.reg = function (wid, defs) { MV2.D[wid] = Object.assign(MV2.D[wid] || {}, defs); const w = W.BY[wid]; if (!w) return;
    const U = [1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]; const RT = { 起: [-1], 連: [0, 0, 2, 2], 收: [1, 1, 3, 3], 架: [4] }, nc = {};   /* r3.850.0：r＝道場哪一段傳授（−1 一開始就會；依分類的第幾招）；u＝改制前的熟練度門檻，只給舊存檔判斷「本來就會」 */
    w.mv = Object.keys(MV2.D[wid]).map((id, i) => { const d = MV2.D[wid][id], q = RT[d.cat] || [-1], j = nc[d.cat] = (nc[d.cat] || 0) + 1; return { id, n: d.n, k: d.cat === '架' ? 'guard' : 'attack', u: d.u || U[i] || 11, r: q[Math.min(j, q.length) - 1], cd: d.cd || 36, cat: d.cat }; });
    w.MV = {}; for (const m of w.mv) w.MV[m.id] = m; };
  MV2.hiden = function (wid, list) { MV2.HD[wid] = list; };
  MV2.HDB = {"k_tsubame":0.771,"k_issen":0.773,"k_bunshin":0.792,"k_raimyaku":1.326,"k_chidori":0.642,"n_tendan":0.817,"n_guruma":0.782,"n_dangaku":0.707,"n_haou":0.871,"n_yuuhi":0.9,"g_kuen":0.667,"g_ranyou":0.833,"g_fuujin":0.913,"g_sougetsu":0.668,"g_narukami":0.777,"y_hyakusen":0.469,"y_shoryu":0.699,"y_ryusei":0.6,"y_kaiten":0.576,"y_bakuryu":0.757,"m_ryusei":1.127,"m_amenoha":1.012,"m_senba":0.702,"m_hamaya":0.605,"m_tsukikage":1.001,"t_karyu":0.388,"t_sandan":0.65,"t_namari":0.805,"t_raitou":1.507,"t_horoku":0.812};   /* r3.832.0：秘傳傷害校正（熟練 100、職業 100 時單體約 16～25 倍） */
  MV2.BAL = {"teppo":{"retreat_shot":0.818,"point_shot":1.09,"aim_shift":1.363,"pressure_shot":0.65,"focused_shot":1.04,"denial_fire":1.029,"steady_rifle":1.026,"rifle_retreat":0.833,"shoulder_guard":1.28,"stock_deflect":0.693,"close_scatter":0.84,"ramrod_load":1.073},"yumi":{"moving_shot":0.664,"quick_shot":0.679,"follow_shot":0.95,"fan_release":2.0,"spread_shot":1.083,"piercing_shot":1.625,"full_aim":1.068,"denial_shot":1.274,"steady_focus":0.95,"lower_retreat":1.134,"covered_step":1.05,"mark_aim":0.704},"nodachi":{"advancing_weight":1.686,"side_path":1.332,"dawn_draw":1.847,"dragging_line":0.293,"low_ridge":1.612,"back_turn":0.804,"retreat_peak":0.788,"planted_break":1.863,"falling_ridge":1.206,"sinking_charge":1.128,"long_line":1.821,"opening_brace":0.985},"yari":{"long_pierce":1.309,"tip_probe":0.554,"intercept_thrust":1.373,"double_thrust":0.854,"side_gap":1.139,"rising_point":0.904,"ground_sweep":1.029,"shaft_break":1.521,"focused_point":1.139,"pulling_retreat":2.726,"fixed_line":1.565,"shaft_gate":0.847},"naginata":{"gliding_wing":1.154,"side_wave":0.85,"retreat_swallow":0.975,"wide_leaf":0.791,"fan_sweep":0.747,"around_diagonal":0.724,"reverse_leaf":1.143,"low_leaf":2.829,"reverse_whirl":0.974,"sinking_leaf":1.699,"upright_deny":1.163,"wing_brace":0.774},"katana":{"step_cut":0.558,"diagonal_lane":0.772,"low_probe":0.974,"rising_disrupt":1.103,"turning_sweep":0.491,"arc_step":0.481,"return_weave":0.63,"downward_finish":1.762,"leaving_cut":0.628,"sheathed_retreat":0.904,"blade_receive":1.291,"open_guard":0.727}};   /* r3.176.0：各武器招式傷害補正倍率（打刀已在 109 直接改數值，不在表內） */
  const DEF = (wid, id) => MV2.D[wid] && MV2.D[wid][id];
  /* ---------- 執行環境 c ---------- */
  function ctxOf(a) { const m = a.mvx; if (m.c) return m.c;
    const c = m.c = { a, def: m.def, get t() { return H.t; }, get f() { return a.face0; }, get s() { return S(H.y); }, get x() { return H.x; }, get y() { return H.y; }, get hh() { return HH() * S(H.y); }, mul: m.mul, fin: m.fin, hiden: m.hiden,
      move(dx, dy) { const k = HH() * S(H.y); G.tryMove(H, dx * k * a.face0, (dy || 0) * k); },   /* r3.848.0：前面不能走就停住（原本會硬推過去，衝出邊界或路障） */
      inv(n) { H.inv = Math.max(H.inv, n); },
      /* 身體動作：換動作並指定播放進度 q（0～1）、轉身／壓低、躍起高度（身高倍數） */
      clip(n, q) { if (a.cn !== n) { const u = W.unit(), r = u && u.act && u.act[n]; if (!r) return; if (!r._p && W.patchAct) W.patchAct(n, r); a.r = r; a.cn = n; } a.anq = Math.max(0, Math.min(1, q || 0)); a.animMs = a.anq * (G.ANIM.dur(a.r) - 1); },
      body(rot, sx, sy) { a.bd = rot || (sx !== undefined && sx !== 1) || (sy !== undefined && sy !== 1) ? [rot || 0, sx === undefined ? 1 : sx, sy === undefined ? 1 : sy] : null; },
      hop(h) { H.hop = Math.max(0, h) * HH() * S(H.y); MV2.hopA = h > 0 ? a : null; },
      turn(f) { H.face = f; a.face0 = f; },
      later(n, fn) { G.STORY.later(n, () => { if (a._cut === 1) return; try { inPal(() => fn(c)); } catch (x) { console.warn('mv2 later', x); } }); },
      at(dx, dz) { const k = HH() * S(H.y); return [H.x + a.face0 * dx * k, H.y, (dz || 0) * k]; },   // 主角相對點（前 dx、高 dz）
      /* 傷害：o={shape,r,arc,ang,len,w,x,y,back,m,lv,kind,kb,stun,launch,def,ign,crit,col,face,skip} */
      hit(o) { if (a._cut === 1) return []; let hits = VX.area(Object.assign({ face: a.face0 }, o));
        if (a.kind === 'atk' && G.SLHIT) for (const e of G.E) { if (e.st === 'dead' || e.delay > 0 || e.hp <= 0 || (o.skip && o.skip.includes(e)) || hits.includes(e)) continue; try { if (G.SLHIT(e, a)) hits.push(e); } catch (x) {} }   /* r3.643.0：普攻再加刀光實際掃過的範圍（含屬性外圈） */
        if (!hits.length) return hits;
        if (a.kind === 'atk' && o.shape === 'line' && G.WPN.curId() === 'yari' && hits.length > 3) { hits = hits.sort((p, q) => Math.abs(p.x - H.x) - Math.abs(q.x - H.x)).slice(0, 3); }   /* r3.143.0：槍 貫穿最多 3 個 */ const lv0 = o.lv || 'light', lv = c.fin && lv0 === 'light' ? 'mid' : c.fin && lv0 === 'mid' ? 'heavy' : lv0;
        for (const e of hits) { const big = lv === 'heavy' || lv === 'hiden'; G.hitN(a, () => G.damageOni(e, (o.m || 1) * c.mul, big, !!o.crit, o.ign ? { ign: o.ign } : undefined));
          if (o.kb !== undefined) e.kb = (o.kbDir || a.face0) * o.kb * HH() * S(e.y) / 6 / (e.ratio || 1) * (G.WPN.TR ? G.WPN.TR.kb() : 1);
          if (o.stun) e.stun = Math.max(e.stun || 0, o.stun); if (o.launch) { e.stun = Math.max(e.stun || 0, o.launch); e.air = Math.max(e.air || 0, o.launch); }
          if (o.def && e.db !== undefined || o.def) { e.db = e.db || {}; e.db.def = Math.max(e.db.def || 0, o.def); e.db.defT = Math.max(e.db.defT || 0, 180); }
          if (o.slow) { e.db = e.db || {}; e.db.slow = Math.max(e.db.slow || 0, o.slow); e.db.slowT = 120; }
          VX.impact(e, lv, o.kind || 'cut', o.hang, o.col); }
        G.WPN.gainProf(1); m.hit = 1; onHit(a); if (G.HIMP) G.HIMP.onHit(a, lv === 'heavy' || lv === 'hiden'); return hits; },
      /* 刀幕＋判定：o 含 ribbon 參數（a0 a1 r w sq rot cy sw col edge）＋ hit 參數；hf＝判定在第幾格（預設 sw×0.6） */
      slash(o) { const s = S(H.y); VX.ribbon(Object.assign({ x: H.x, y: H.y, face: a.face0 }, o)); const hf = o.hf !== undefined ? o.hf : Math.round((o.sw || 5) * 0.6); if (G.HIMP) G.HIMP.onSwing(a, hf, 'slash');
        const H0 = { shape: o.shape || 'sector', r: o.hr || (o.r || 1.2) + 0.2, arc: o.arc || 2.2, ang: o.hang0 || 0, m: o.m, lv: o.lv, kind: o.kind || 'cut', kb: o.kb, stun: o.stun, launch: o.launch, def: o.def, ign: o.ign, crit: o.crit, col: o.hcol, len: o.len, w: o.lw, slow: o.slow, hang: o.cutAng };
        if (o.m) { if (hf <= 0) c.hit(H0); else c.later(hf, () => c.hit(Object.assign(H0, { x: H.x, y: H.y }))); } },
      thrust(o) { VX.thrust(Object.assign({ x: H.x, y: H.y, face: a.face0 }, o)); if (G.HIMP) G.HIMP.onSwing(a, o.hf !== undefined ? o.hf : 2, 'thrust'); if (o.m) { const hf = o.hf !== undefined ? o.hf : 2; const H0 = { shape: 'line', len: (o.len || 1.6) + 0.15, w: o.hw || 0.35, ang: o.ang || 0, m: o.m, lv: o.lv, kind: o.kind || 'pierce', kb: o.kb, stun: o.stun, launch: o.launch, def: o.def, ign: o.ign, crit: o.crit, col: o.hcol, slow: o.slow, back: 0.2 };
          if (hf <= 0) c.hit(H0); else c.later(hf, () => c.hit(Object.assign(H0, { x: H.x, y: H.y }))); } },
      ghost(n) { VX.ghost(n || 12); },
      /* 射擊：kind bullet|pellet|arrow|bigarrow|bomb|orb；o={ang(徑度,0=前),spd(HH/格),range(HH),m,lv,pierce,home,from:[dx,dz],col,onHit,trail,grav,vz} */
      shoot(kind, o) { if (a._cut) return { dead: 1, x: H.x, y: H.y, vx: 0, vy: 0, hits: [] }; if (G.HIMP) G.HIMP.onSwing(a, 0, 'shoot'); const s = S(H.y), k = HH() * s, mz = !o.from && W.muzzle && W.muzzle(), fr = o.from || (mz ? [(mz[0] - H.x) * a.face0 / k, (H.y - mz[1]) / k] : W.curId() === 'teppo' ? [0.95, 0.62] : [0.45, 0.7]), ang = o.ang || 0, sp = (o.spd || 0.3) * HH() * s;   // r3.36.0：從弓弦／槍口錨點（逐格）射出
        const p = VX.shot({ bx: H.x + a.face0 * 0.15 * k, k: kind, x: H.x + a.face0 * fr[0] * k, y: H.y + Math.sin(ang) * fr[0] * k * 0.3, z: fr[1] * k, vx: Math.cos(ang) * sp * a.face0, vy: Math.sin(ang) * sp * 0.6, range: (o.range || 8) * k, pierce: o.pierce || 1, col: o.col || (kind === 'arrow' || kind === 'bigarrow' ? '255,240,200' : '255,190,100'), trail: o.trail || (kind === 'arrow' ? 4 : kind === 'bigarrow' ? 8 : 0), home: o.home, turn: o.turn, grav: o.grav, vz: o.vz || 0, r: o.r,
          onHit: (e, p) => { if (o.onHit && o.onHit(e, p, c) === false) return; const lv0 = o.lv || 'light', lv = c.fin && lv0 === 'light' ? 'mid' : lv0; G.hitN(a, () => G.damageOni(e, (o.m || 1) * c.mul, lv === 'heavy', !!o.crit)); if (o.kb) e.kb = a.face0 * o.kb * HH() * S(e.y) / 6 / (e.ratio || 1); if (o.stun) e.stun = Math.max(e.stun || 0, o.stun); if (o.def) { e.db = e.db || {}; e.db.def = Math.max(e.db.def || 0, o.def); e.db.defT = 180; }
            VX.impact(e, lv, kind === 'arrow' || kind === 'bigarrow' ? 'arrow' : 'shot', undefined, o.hcol); G.WPN.gainProf(1); m.hit = 1; onHit(a); }, onLand: o.onLand, onEnd: o.onEnd });
        return p; },
      muzzle(big, ang) { const s = S(H.y), k = HH() * s, mz = W.muzzle && W.muzzle(), fr = mz ? [(mz[0] - H.x) * a.face0 / k, (H.y - mz[1]) / k] : W.curId() === 'teppo' ? [0.95, 0.62] : [0.45, 0.7], x = H.x + a.face0 * fr[0] * k, z = fr[1];
        if (W.curId() === 'teppo') { if (VX.muzzle2 && VX.muzzle2(x, H.y, z, a.face0, big, ang)) { VX.spark({ x, y: H.y, z: z * k, n: big ? 6 : 3, ang: (a.face0 > 0 ? 0 : Math.PI) - (ang || 0) * a.face0, spread: 0.35, spd: 7, g: 0.05, col: '255,210,120', life: 8 }); } else { VX.glow({ x, y: H.y, z, r: big ? 0.55 : 0.32, col: '255,190,90', life: big ? 7 : 5 }); VX.spark({ x, y: H.y, z: z * k, n: big ? 10 : 5, ang: (a.face0 > 0 ? 0 : Math.PI) - (ang || 0) * a.face0, spread: 0.35, spd: 7, g: 0.05, col: '255,210,120', life: 9 }); VX.smoke({ x: x + a.face0 * 6, y: H.y, z: z * k, n: big ? 5 : 3, vx: a.face0 * 0.8, r: big ? 0.16 : 0.11, life: 46, a: 0.45 }); } }   // r3.37.0：第二代槍口火焰＋硝煙
        else { VX.streak({ x: H.x + a.face0 * 0.3 * k, y: H.y, cy: 0.7, face: a.face0, ang: ang || 0, len: 0.5, n: 3, life: 6, spread: 0.25, col: '255,245,220' }); VX.glow({ x, y: H.y, z, r: 0.18, col: '255,240,200', life: 5 }); } },
      fx: VX };
    return c; }
  /* ---------- 連段紀錄、秘傳判定 ---------- */
  function onHit(a) { const m = a.mvx; if (!m || m.hiden || m.rec) return; m.rec = 1; const h = MV2.hist[MV2.hist.length - 1]; if (h && h.a === a) h.hit = 1; checkHiden(a); }
  function checkHiden(a) { const L = MV2.hist.slice(-3); if (L.length < 3 || L.some(h => !h.hit)) return; for (let i = 1; i < 3; i++) if (L[i].t0 - L[i - 1].tEnd > 60) return;
    const wid = W.curId(), ids = L.map(h => h.id), hd = (MV2.HD[wid] || []).find(x => x.seq.join() === ids.join()); if (!hd) return;
    H.hidenRdy = { k: a.chainK, id: hd.id, wid, t: 0, end: a.T - H.t + 36 }; }
  /* ---------- 取代行為引擎（招式鍵出招時 03_actors 會呼叫 SKB.get／start） ---------- */
  (function wait() { const SK = G.SKB; if (!SK || !G.heroStep || !G.heroStartAct) return setTimeout(wait, 20);
    const get0 = SK.get.bind(SK), st0 = SK.start.bind(SK), tk0 = SK.tick.bind(SK), ct0 = SK.counter.bind(SK);
    SK.get = (wid, id) => DEF(wid, id) ? true : get0(wid, id);
    SK.start = function (a, s, lv) { const u = MV2.U[W.curId()] && MV2.U[W.curId()][s.id]; if (u && a.chainK === undefined) { begin(a, u, true); a.mvx.mul = a.mult || 1; a.mvx.lv = lv; return true; }   // 奧義重做（82_ult）
      const d = DEF(W.curId(), s.id); if (!d || a.chainK === undefined) return st0(a, s, lv); begin(a, d, false); return true; };
    SK.tick = function (a, mx, my) { if (a.mvx) return; return tk0(a, mx, my); };
    SK.counter = function (e) { const a = H.act; if (a && a.mvx && a.mvx.def.counter) { const c = ctxOf(a); try { a.mvx.def.counter(c, e); } catch (x) { console.warn(x); } if (a.bx) return true; G.hitstop = 8; SC.shake = 6; G.UI.toast('格擋反擊！'); return true; } return ct0(e); };
    /* 主角每格：跑時間軸；秘傳第 4 下 */
    const hs0 = G.heroStep; G.heroStep = function () { const IN = G.IN, R = H.hidenRdy;
      if (R) { R.t++; const key = 'c' + (R.k + 1); if (IN[key] && (!H.act || H.act.mvx && !H.act.mvx.hiden)) { const Q = G.MVQI, d = G.RPG.d(), c = Q && !(G.CHEAT && G.CHEAT.on.qi) ? Q.hiden : 0; if (d.qi >= c) { IN[key] = false; d.qi -= c; startHiden(R); } else if (Q) Q.short(); }   /* r3.804.0：秘傳耗氣 15 */ else if (R.t > R.end) H.hidenRdy = null; }
      const r = hs0.apply(this, arguments); const a = H.act; if (a && a.mvx) tick(a);
      if (MV2.hopA && H.act !== MV2.hopA) { H.hop = (H.hop || 0) * 0.6; if (H.hop < 2) { H.hop = 0; MV2.hopA = null; } }   /* 空中被打斷：落回地面，不會浮著 */
      return r; };
    /* 秘傳鍵發光 */
    const ud0 = G.UI.draw; G.UI.draw = function () { ud0.apply(this, arguments); const R = H.hidenRdy, B = G.UI.B; if (!R || !B) return; const b = B['c' + (R.k + 1)]; if (!b) return; const ctx = G.ctx, p = 0.5 + 0.5 * Math.sin(G.t * 0.5);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(b.x, b.y, b.r * 0.6, b.x, b.y, b.r * 2); g.addColorStop(0, 'rgba(255,90,70,' + (0.55 + 0.35 * p) + ')'); g.addColorStop(1, 'rgba(255,60,40,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 2, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(255,230,200,' + (0.6 + 0.4 * p) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 4 + p * 3, 0, 6.283); ctx.stroke(); ctx.restore();
      G.txt('秘', b.x, b.y - b.r - 12, 13, '#ffdcc8', 'center', G.FONT_S, 900); }; })();
  /* r3.798.0：秘傳倍率跟武器熟練度分段：4／8／12／25／50／75／100 級 → +15／30／50／60／70／85／100% */
  const HDT = [[100, 2.0], [75, 1.85], [50, 1.7], [25, 1.6], [12, 1.5], [8, 1.3], [4, 1.15]];
  function hdProf() { const W = G.WPN, lv = W && W.prof ? W.prof().lv : 1; for (const [L, k] of HDT) if (lv >= L) return k; return 1; }
  MV2.hdProf = hdProf;
  function begin(a, d, hiden) { const prev = MV2.hist[MV2.hist.length - 1], recent = prev && G.playT - prev.tEnd <= 60;
    let mul = (a.mult || 1) / (a.seg === 2 ? 1.2 : 1), fin = false;   /* 03_actors 第 3 段 ×1.2 改由分類加成取代 */ if (!hiden && recent) { if (d.cat === '連' && prev.cat === '起') mul *= 1.1; if (d.cat === '收' && (prev.cat === '連' || prev.cat === '起')) { mul *= prev.cat === '連' ? 1.3 : 1.15; fin = prev.cat === '連'; } }
    if (!hiden && d.cat && MV2.BAL) { const B = MV2.BAL[W.curId()], D0 = MV2.D[W.curId()] || {}, id = B && Object.keys(D0).find(k => D0[k] === d); if (id && B[id]) mul *= B[id]; }   /* r3.176.0：招式傷害分級（起≈普攻 1.25 倍、連 1.45 倍、收 2.2 倍；實測後逐招補正） */
    a.mvx = { def: d, mul, fin, hiden, hit: 0 }; a.face0 = H.face; a.ev = []; a.T = d.T; a.c = { cx: [d.cx || d.T - 8, d.cx || d.T - 8] }; a.kind = d.kind || (hiden ? 'ult' : d.cat === '架' ? 'guard' : 'skill');
    if (!hiden) { if (prev && !prev.tEnd) prev.tEnd = G.playT; MV2.hist.push({ a, id: Object.keys(MV2.D[W.curId()]).find(k => MV2.D[W.curId()][k] === d), cat: d.cat, t0: G.playT, tEnd: G.playT + d.T, hit: 0 }); if (MV2.hist.length > 8) MV2.hist.shift(); }
    if (d.inv) H.inv = Math.max(H.inv, d.inv); }
  /* 招式裡畫的特效一律套這把武器（和屬性）的色盤，漏指定也不會變成打刀的藍色 */
  const inPal = fn => G.KF && G.KF.mine ? G.KF.mine(fn) : fn();
  function tick(a) { const m = a.mvx, c = ctxOf(a); try { if (m._lt - H.t > 1) m._lt = H.t - 1; inPal(() => { for (let t = m._lt === undefined ? Math.min(H.t, 1) : m._lt + 1; t <= H.t && H.act === a; t++) { m._lt = t; m.def.run(c, t); } }); }   /* 攻速會讓 H.t 一次走兩格（或退一格）：招式寫的是「第幾格出手」，跳過的那一格要補跑，退回去的不重跑（原本整段沒傷害，或一段打兩次） */ catch (x) { console.warn('mv2', x); if (a.mvx && a.mvx.def) a.mvx.def.run = () => {}; }
    const h = MV2.hist[MV2.hist.length - 1]; if (h && h.a === a && H.t >= a.T - 1) h.tEnd = G.playT; }
  /* ---------- 秘傳發動 ---------- */
  function startHiden(R) { const hd = (MV2.HD[R.wid] || []).find(x => x.id === R.id); H.hidenRdy = null; if (!hd) return;
    H.act = null; H.st = 'idle'; if (!G.heroStartAct(hd.clip, 'ult', { mult: 1 })) G.heroStartAct(W.cur().combo[0], 'ult', { mult: 1 });
    const a = H.act; a.chainK = R.k; begin(a, hd, true); a.mvx.hd = 1; a.mvx.mul = (G.GROW ? G.GROW.mvMul() : 1) * hdProf() * ((MV2.HDB || {})[hd.id] || 1);   /* HDB＝秘傳校正（131） */
    H.inv = Math.max(H.inv, hd.T + 6); MV2.hist = [];
    if (R.test) { G.UI.banner('秘傳・' + hd.n, '（測試施放）'); return; }
    const d = rd(); d.hiden = d.hiden || {}; const first = !d.hiden[hd.id]; d.hiden[hd.id] = 1; if (first) { G.SAVE.markDirty(); G.UI.banner('秘傳・' + hd.n, '參悟了新的秘傳連技'); } else G.UI.banner('秘傳・' + hd.n, ''); }
  /* ---------- 秘傳書（選單 武器 › 秘傳書） ---------- */
  const M = G.MENU;
  (function wait3() { if (!M || !M.PAGE || !M.ui) return setTimeout(wait3, 20);
    if (M.TABS && Array.isArray(M.TABS) && !M.TABS.includes('秘傳書')) M.TABS.push('秘傳書');
    if (M.GROUPS) for (const g of M.GROUPS) if ((g[0] === '技能' || g[0] === '武器') && !g[1].some(s => s[1] === '秘傳書')) g[1].push(['秘傳書', '秘傳書']); })();
  /* r3.53.0：取消店舖／神社升級給秘傳提示（秘傳書直接顯示） */
  MV2.CATN = CATN; MV2.onHit = onHit;
  /* ---------- 弓、鐵砲招式共用的身法工具（310／320 用） ---------- */
  const eo = q => 1 - (1 - q) * (1 - q), cl = q => Math.max(0, Math.min(1, q));
  const live = e => e && e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && !e.ally, bx = e => (G.bodyX ? G.bodyX(e) : 0);
  const MX = MV2.mx = { eo, cl,
    /* 前方最近的敵人：X 前方距離、Y 上下距離（身高倍數）；沒有就回 null */
    tgt(c, X, Y, back) { let b = null, bd = 1e9; const k = c.hh; for (const e of G.E) { if (!live(e)) continue; const rel = (e.x - H.x) * c.f / k, dy = Math.abs(e.y - H.y) / k; if (rel < -(back || 0.3) || rel > X || dy > Y) continue; const d = Math.abs(rel) + dy * 0.8; if (d < bd) { bd = d; b = e; } } return b; },
    /* 依序播放動作段：[起格, 迄格, 動作, 進度起, 進度迄] */
    seg(c, t, L) { for (const s of L) if (t >= s[0] && t < s[1]) { c.clip(s[2], s[3] + (s[4] - s[3]) * (t - s[0]) / Math.max(1, s[1] - s[0] - 1)); return; } },
    /* 第 t0～t1 格走完距離 D（先快後慢） */
    go(c, t, t0, t1, D, dy) { if (t < t0 || t > t1) return; const n = t1 - t0 + 1, a = eo((t - t0) / n), b = eo((t - t0 + 1) / n); c.move(D * (b - a), (dy || 0) * (b - a)); },
    /* 往前移動，但快撞到同一排的敵人就停在 gap 前；回傳碰到的敵人 */
    adv(c, d, gap) { const k = c.hh; let hit = null; for (const e of G.E) { if (!live(e) || Math.abs(e.y - H.y) > 0.5 * k + bx(e) * 0.25) continue; const rel = (e.x - H.x) * c.f / k - bx(e) / k; if (rel > -0.15 && rel - d < gap) { d = Math.max(0, Math.min(d, rel - gap)); hit = e; } } if (d > 0.0005) c.move(d, 0); return hit; },
    /* 上下移到指定的排（分格走完） */
    lane(c, t, t0, t1, y) { if (t < t0 || t > t1) return; const ny = H.y + (y - H.y) / (t1 - t + 1); if (SC.walkable(H.x, ny)) H.y = ny; },
    okY(y0, d) { const n = Math.ceil(Math.abs(d) / 6); let y = y0; for (let i = 1; i <= n; i++) { const q = y0 + d * i / n; if (!SC.walkable(H.x, q)) break; y = q; } return y; },   /* 往上／下最多能走到哪 */
    put(x, y) { if (SC.walkable(x, y)) { H.x = x; H.y = y; return true; } return false; },
    /* 直線招式：出手前第 1～n 格順勢對準前方最近敵人那一排（接在繞背、換步後面才不會射偏）；玩家往反方向推就不管 */
    line(c, t, n) { const m = c.a.mvx; if (t === 1) { const e = MX.tgt(c, 9, 1.3, 0.3); m.lnY = e && Math.abs(e.y - H.y) > 0.25 * c.hh && (G.IN.my || 0) * Math.sign(e.y - H.y) > -0.2 ? MX.okY(H.y, e.y - H.y) : undefined; } if (m.lnY !== undefined && t <= n) MX.lane(c, t, 1, n, m.lnY); },
    from1: (f, n) => function (c, t) { if (t >= 1) { if (n) MX.line(c, t, n); f(c, t); } },   /* 按鍵出招的那一格 H.t＝0：招式從第 1 格開始算，避免還沒初始化就移動 */
    /* ---------- 近戰招式共用（306～309 用） ---------- */
    /* 這一招全長 T 格，第 cx 格起可接下一招；命中後最早第 kp 格才能接（動作不會只剩半套） */
    len(c, T, cx, kp) { c.a.T = T; if (c.a.c) c.a.c.cx = [cx, cx]; MX.keep(c, kp === undefined ? cx - 2 : kp); },
    /* 找前方最近的敵人並算出要走到哪：gap＝停在敵人身前多遠；past＝穿到敵人身後多遠；D＝前方沒敵人時走多遠；max＝最多走多遠；dy＝上下偏移（單位都是身高） */
    goal(c, o) { const k = c.hh, e = MX.tgt(c, o.X || 3.2, o.Y || 1.1, o.back === undefined ? 0.5 : o.back), my = (G.IN && G.IN.my) || 0; let x, y = H.y + (e ? 0 : my * 0.35 * k * (o.D > 0.8 ? 1 : 0)), d;
      if (e) { const b = bx(e); x = o.past ? e.x + c.f * (b + o.past * k) : e.x - c.f * (b + (o.gap === undefined ? 0.55 : o.gap) * k); y = e.y; } else x = H.x + c.f * o.D * k;
      if (o.dy) y += o.dy * k; d = (x - H.x) * c.f / k; const mx = o.max || 3; if (d > mx) x = H.x + c.f * mx * k; else if (d < 0 && !o.neg) x = H.x; return { e, x, y }; },
    /* 第 t0～t1 格走到 (x, y)：先快後慢，只看剩下的距離（被推開、吸附都不會跳位）；走不過去就停在邊上。lin＝等速 */
    to(c, t, t0, t1, x, y, lin) { if (t < t0 || t > t1) return; const n = t1 - t0 + 1, f = lin ? q => q : eo, a = f((t - t0) / n), b = f((t - t0 + 1) / n), u = a >= 1 ? 1 : (b - a) / (1 - a), nx = H.x + (x - H.x) * u, ny = H.y + (y - H.y) * u;
      if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } else if (SC.walkable(nx, H.y)) H.x = nx; else if (SC.walkable(H.x, ny)) H.y = ny; },
    /* 跳躍高度：第 t0 格離地、t1 格落地，最高 h */
    jump(c, t, t0, t1, h) { if (t < t0 || t > t1) return; c.hop(t >= t1 ? 0 : Math.sin((t - t0 + 1) / (t1 - t0 + 1) * Math.PI) * h); },
    face(c, e) { if (live(e)) c.turn(Math.sign(e.x - H.x) || c.f); },
    keep(c, n) { c.a._mcMin = Math.max(c.a._mcMin || 0, n); } };   /* 連段提早接招：至少做到第 n 格（動作不會只剩半套） */
  MV2.play = id => { const wid = W.curId(), hd = (MV2.HD[wid] || []).find(x => x.id === id); if (hd) startHiden({ k: 0, id, wid, test: 1 }); };   // 測試頁直接施放秘傳
})();
