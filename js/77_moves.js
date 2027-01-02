/* ==========================================================================
 * 神諭之地 — 77_moves.js
 * 版本    : r3.897.0  (2027-01-03)　鐵心磨刀石重排：第一次只看刀、交石頭給鐵心本人、刀只給一次、鍛冶舖只開一次；野外圖看板精英與討伐不再被清掉或出不來；任務牌子一直在要找的人頭上；不撓、剛勁、療傷、五行數值修正
 * 舊版    : r3.896.0  (2027-01-03)　修練與天命重新規劃：基礎、進階、輔助、身法、天命各 10 項，舊點數退回，巔峰每級多 1 點技能點；進階頁也有圓圈；跳過鍵只在說話時出現；回到標題的確認畫面修正
 * 舊版    : r3.891.0  (2027-01-02)　擊飛倒地與擊退煙塵；新招改成聚氣、重招改成停頓，地上紅框拿掉；修妖怪排隊不出手
 * 舊版    : r3.884.0  (2027-01-01)　新居民、兩座橋分層、夥伴轉向一條規則、劇情排同一條隊、新台詞、舊圖移到備用分支
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 招式與秘傳引擎、武技特效、招式修正
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            790　77_moves
 *            800　78_mv_ranged
 *            810　81_hiden
 *            820　83_skills
 *            840　85_normal
 *            910　92_lab
 * ========================================================================== */

/* ■ 77_moves
 * 說明    : 招式（組合技）新引擎＋秘傳連技（規格 VFX_SPEC v2.1 第二、三節）。
 *           ・招式池：每把武器 12 招（沿用 12 個動作圖），分類 起／連／收／架；熟練度 1–11 逐招解鎖。
 *           ・招式依「招式設計」演出：時間軸（第幾格做什麼）＋程式特效（76_vfx），命中判定與特效同一份路徑，不看人物圖的武器位置。
 *           ・連段加成：起→連 ×1.1；連→收 ×1.3（命中回饋升一級）。前一招收招前 8 格起可以接下一段（取消收招）。
 *           ・秘傳連技：最近 3 招（跨鍵也算）照某組順序、每招都有打中、間隔 1 秒內 → 最後那顆鍵發光 0.6 秒，按第 4 下出秘傳。
 *             未參悟也會發光；第一次發動＝參悟（存 rpg.hiden[id]=1）。秘傳書（選單 武器 › 秘傳書）只顯示「？？？」，提示來自店舖／神社升級。
 *           ・招式資料由 78～80（各武器）與 81（秘傳）註冊：G.MV2.reg(武器, {id:def})、G.MV2.hiden(武器, [def])。
 * 存檔    : rpg.hiden（參悟）、rpg.hhint（取得的提示）；不改舊的招式鍵存檔格式（每鍵 3 段）。
 * 依賴    : 03_actors（heroStep／heroStartAct／IN）、13_weapons（W.chain／MV）、15_skill（G.SKB get／start／tick／counter）、76_vfx、08_menu、58_forge（升級）。
 */
G.MOD(790, '77_moves', (function () {
  'use strict';
  const H = G.H, SC = G.SC, VX = G.VX, W = G.WPN, HH = G.FN.hh, S = G.FN.depth;
  const MV2 = G.MV2 = { D: {}, HD: {}, U: {}, POOL: {}, hist: [] };
  const rd = G.FN.rpg;
  const CATN = { '起': '起手', '連': '連接', '收': '收尾', '架': '架勢' };
  /* ---------- 註冊 ---------- */
  MV2.reg = function (wid, defs) { MV2.D[wid] = Object.assign(MV2.D[wid] || {}, defs); const w = W.BY[wid]; if (!w) return;
    const U = [1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]; const RT = { 起: [-1], 連: [0, 0, 2, 2], 收: [1, 1, 3, 3], 架: [4] }, nc = {};   /* r3.850.0：r＝道場哪一段傳授（−1 一開始就會；依分類的第幾招）；u＝改制前的熟練度門檻，只給舊存檔判斷「本來就會」 */
    w.mv = Object.keys(MV2.D[wid]).map((id, i) => { const d = MV2.D[wid][id], q = RT[d.cat] || [-1], j = nc[d.cat] = (nc[d.cat] || 0) + 1; return { id, n: d.n, k: d.cat === '架' ? 'guard' : 'attack', u: d.u || U[i] || 11, r: q[Math.min(j, q.length) - 1], cd: d.cd || 36, cat: d.cat }; });
    w.MV = {}; for (const m of w.mv) w.MV[m.id] = m; };
  MV2.hiden = function (wid, list) { MV2.HD[wid] = list; };
  MV2.HDB = G.DATA['77_moves']['MV2.HDB'];   /* r3.832.0：秘傳傷害校正（熟練 100、職業 100 時單體約 16～25 倍） */
  MV2.BAL = G.DATA['77_moves']['MV2.BAL'];   /* r3.176.0：各武器招式傷害補正倍率（打刀已在 109 直接改數值，不在表內） */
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
      hit(o) { if (a._cut === 1) return []; const RK = G.GROW && G.GROW.rangeK ? G.GROW.rangeK(a) : 1; if (RK !== 1) o = Object.assign({}, o, { r: (o.r || 1.2) * RK, len: (o.len || 2) * RK, w: (o.w || 0.5) * RK });   /* 武技擴展、借勢 10 級：範圍 */ let hits = VX.area(Object.assign({ face: a.face0 }, o));
        if (a.kind === 'atk' && G.SLHIT) for (const e of G.E) { if (e.st === 'dead' || e.delay > 0 || e.hp <= 0 || (o.skip && o.skip.includes(e)) || hits.includes(e)) continue; try { if (G.SLHIT(e, a)) hits.push(e); } catch (x) {} }   /* r3.643.0：普攻再加刀光實際掃過的範圍（含屬性外圈） */
        if (!hits.length) return hits;
        if (a.kind === 'atk' && o.shape === 'line' && G.WPN.curId() === 'yari' && hits.length > 3) { hits = hits.sort((p, q) => Math.abs(p.x - H.x) - Math.abs(q.x - H.x)).slice(0, 3); }   /* r3.143.0：槍 貫穿最多 3 個 */ const lv0 = o.lv || 'light', lv = c.fin && lv0 === 'light' ? 'mid' : c.fin && lv0 === 'mid' ? 'heavy' : lv0;
        for (const e of hits) { const big = lv === 'heavy' || lv === 'hiden'; G.hitN(a, () => G.damageOni(e, (o.m || 1) * c.mul, big, !!o.crit, o.ign ? { ign: o.ign } : undefined));
          if (o.kb !== undefined && e._skK !== G.t) /* _skK＝這個技另外指定了擊飛、擊退（330 KBS） */ e.kb = (o.kbDir || a.face0) * o.kb * HH() * S(e.y) / 6 / (e.ratio || 1) * (G.WPN.TR ? G.WPN.TR.kb() : 1) * (e._gkT === G.t ? 1.8 : 1);
          if (o.stun) e.stun = Math.max(e.stun || 0, o.stun); if (o.launch) { e.stun = Math.max(e.stun || 0, o.launch); e.air = Math.max(e.air || 0, o.launch); }
          if (o.def && e.db !== undefined || o.def) { e.db = e.db || {}; e.db.def = Math.max(e.db.def || 0, o.def); e.db.defT = Math.max(e.db.defT || 0, 180); }
          if (o.slow) { e.db = e.db || {}; e.db.slow = Math.max(e.db.slow || 0, o.slow); e.db.slowT = 120; }
          VX.impact(e, lv, o.kind || 'cut', o.hang, o.col); }
        G.WPN.gainProf(1); m.hit = 1; onHit(a); if (G.HIMP) G.HIMP.onHit(a, lv === 'heavy' || lv === 'hiden'); return hits; },
      /* 刀幕＋判定：o 含 ribbon 參數（a0 a1 r w sq rot cy sw col edge）＋ hit 參數；hf＝判定在第幾格（預設 sw×0.6） */
      slash(o) { const s = S(H.y), RK = G.GROW && G.GROW.rangeK ? G.GROW.rangeK(a) : 1; VX.ribbon(Object.assign({ x: H.x, y: H.y, face: a.face0 }, o, RK !== 1 ? { r: (o.r || 1.2) * RK } : null)); const hf = o.hf !== undefined ? o.hf : Math.round((o.sw || 5) * 0.6); if (G.HIMP) G.HIMP.onSwing(a, hf, 'slash');
        const H0 = { shape: o.shape || 'sector', r: o.hr || (o.r || 1.2) + 0.2, arc: o.arc || 2.2, ang: o.hang0 || 0, m: o.m, lv: o.lv, kind: o.kind || 'cut', kb: o.kb, stun: o.stun, launch: o.launch, def: o.def, ign: o.ign, crit: o.crit, col: o.hcol, len: o.len, w: o.lw, slow: o.slow, hang: o.cutAng };
        if (o.m) { if (hf <= 0) c.hit(H0); else c.later(hf, () => c.hit(Object.assign(H0, { x: H.x, y: H.y }))); } },
      thrust(o) { VX.thrust(Object.assign({ x: H.x, y: H.y, face: a.face0 }, o)); if (G.HIMP) G.HIMP.onSwing(a, o.hf !== undefined ? o.hf : 2, 'thrust'); if (o.m) { const hf = o.hf !== undefined ? o.hf : 2; const H0 = { shape: 'line', len: (o.len || 1.6) + 0.15, w: o.hw || 0.35, ang: o.ang || 0, m: o.m, lv: o.lv, kind: o.kind || 'pierce', kb: o.kb, stun: o.stun, launch: o.launch, def: o.def, ign: o.ign, crit: o.crit, col: o.hcol, slow: o.slow, back: 0.2 };
          if (hf <= 0) c.hit(H0); else c.later(hf, () => c.hit(Object.assign(H0, { x: H.x, y: H.y }))); } },
      ghost(n) { VX.ghost(n || 12); },
      /* 射擊：kind bullet|pellet|arrow|bigarrow|bomb|orb；o={ang(徑度,0=前),spd(HH/格),range(HH),m,lv,pierce,home,from:[dx,dz],col,onHit,trail,grav,vz} */
      shoot(kind, o) { if (a._cut) return { dead: 1, x: H.x, y: H.y, vx: 0, vy: 0, hits: [] }; if (G.HIMP) G.HIMP.onSwing(a, 0, 'shoot'); const s = S(H.y), k = HH() * s, mz = !o.from && W.muzzle && W.muzzle(), fr = o.from || (mz ? [(mz[0] - H.x) * a.face0 / k, (H.y - mz[1]) / k] : W.curId() === 'teppo' ? [0.95, 0.62] : [0.45, 0.7]), ang = o.ang || 0, sp = (o.spd || 0.3) * HH() * s;   // r3.36.0：從弓弦／槍口錨點（逐格）射出
        const p = VX.shot({ bx: H.x + a.face0 * 0.15 * k, k: kind, x: H.x + a.face0 * fr[0] * k, y: H.y + Math.sin(ang) * fr[0] * k * 0.3, z: fr[1] * k, vx: Math.cos(ang) * sp * a.face0, vy: Math.sin(ang) * sp * 0.6, range: (o.range || 8) * k, pierce: o.pierce || 1, col: o.col || (kind === 'arrow' || kind === 'bigarrow' ? '255,240,200' : '255,190,100'), trail: o.trail || (kind === 'arrow' ? 4 : kind === 'bigarrow' ? 8 : 0), home: o.home, turn: o.turn, st: o.st, grav: o.grav, vz: o.vz || 0, r: o.r,
          onHit: (e, p) => { if (o.onHit && o.onHit(e, p, c) === false) return; const lv0 = o.lv || 'light', lv = c.fin && lv0 === 'light' ? 'mid' : lv0; G.hitN(a, () => G.damageOni(e, (o.m || 1) * c.mul, lv === 'heavy', !!o.crit)); if (o.kb && e._skK !== G.t) e.kb = a.face0 * o.kb * HH() * S(e.y) / 6 / (e.ratio || 1); if (o.stun) e.stun = Math.max(e.stun || 0, o.stun); if (o.def) { e.db = e.db || {}; e.db.def = Math.max(e.db.def || 0, o.def); e.db.defT = 180; }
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
  (function wait() { const SK = G.SKB; if (!SK || !G.heroStep || !G.heroStartAct) return G.WAIT(wait, 20);
    const get0 = SK.get.bind(SK), st0 = SK.start.bind(SK), tk0 = SK.tick.bind(SK), ct0 = SK.counter.bind(SK);
    SK.get = (wid, id) => DEF(wid, id) ? true : get0(wid, id);
    SK.start = function (a, s, lv) { const u = MV2.U[W.curId()] && MV2.U[W.curId()][s.id]; if (u && a.chainK === undefined) { begin(a, u, true); a.mvx.mul = a.mult || 1; a.mvx.lv = lv; a.mvx.cut = CUT[s.id]; const U0 = W.ult && W.ult(); a.mvx[U0 && U0.id === s.id ? 'ul' : 'sk'] = 1; if (G.SLASHFX && G.SLASHFX.pal) G.SLASHFX.pal(); return true; }   // 奧義重做（82_ult）
      if (s.id === 'sakuramai' && a.chainK === undefined) { const r = st0(a, s, lv); bloom(a); return r; }
      const d = DEF(W.curId(), s.id); if (!d || a.chainK === undefined) return st0(a, s, lv); begin(a, d, false); return true; };
    SK.tick = function (a, mx, my) { if (a.mvx) return; return tk0(a, mx, my); };
    SK.counter = function (e) { const a = H.act; if (a && a.mvx && a.mvx.def.counter) { const c = ctxOf(a); try { a.mvx.def.counter(c, e); } catch (x) { console.warn(x); } if (a.bx) return true; G.hitstop = 8; SC.shake = 6; G.UI.toast('格擋反擊！'); return true; } return ct0(e); };
    /* 主角每格：跑時間軸；秘傳第 4 下 */
    const hs0 = G.heroStep; G.heroStep = function () { const IN = G.IN, R = H.hidenRdy;
      if (R) { R.t++; const key = 'c' + (R.k + 1); if (IN[key] && (!H.act || H.act.mvx && !H.act.mvx.hiden)) { const Q = G.MVQI, d = G.RPG.d(), c = Q && !(G.CHEAT && G.CHEAT.on.qi) ? (G.GROW && G.GROW.hidenCost ? G.GROW.hidenCost(Q.hiden) : Q.hiden) : 0; if (d.qi >= c) { IN[key] = false; d.qi -= c; startHiden(R); } else if (Q) Q.short(); }   /* r3.804.0：秘傳耗氣 15 */ else if (R.t > R.end) H.hidenRdy = null; }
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
  /* ---------- 運鏡表（r3.863.0）：秘傳、奧義分三幕 ----------
     op：前 op 格鏡頭推近主角（這之後才拉開，招式一開始排的鏡頭延到這時）；fin：最後一刀在第幾格——前 11 格推近目標、出刀那一格猛然拉遠到 z；dk：變暗（招式自己沒做的才填）；bt：身體動作（MX.beat 的格式）。
     時間可寫 'r1'～'r3'（92 組合動作的三段出手格）加減格數 */
  const CUT = MV2.CUT = {
    k_tsubame: { op: 7, fin: 82, z: 1.7, up: 0.8, bt: [[9, 'rise0', 'rise', 'risen', 8], [24, 'up', 'cut', 'low', 9], [37, 'back', 'side', 'side', 7], [56, 'rise0', 'rise', 'risen', 9], [63, 'up', 'cut', 'low', 5], [82, 'she', 'shed', 'shed', 8]] },
    k_issen: { op: 6, fin: 60, z: 1.45, bt: [[6, 'iai', 'lun', 'low', 5], [60, 'she', 'shed', 'shed', 14]] },
    k_bunshin: { op: 10, fin: 76, z: 2, up: 1.9, hold: 80, pf: 1, pu: 1.95, zf: 1.5, fx: 1, bt: [[66, 'iai', 'lun', 'low', 50], [76, 'she', 'shed', 'shed', 5]] },
    k_raimyaku: { op: 11, fin: 45, z: 2, up: 1.9, bt: [[16, 'rise0', 'rise', 'risen', 12], [45, 'up', 'cut', 'low', 20]] },
    k_chidori: { op: 6, fin: 82, z: 1.5, up: 0.8, bt: [[7, 'iai', 'stab', 'stab', 6], [14, 'rise0', 'rise', 'risen', 4], [22, 'up', 'cut', 'low', 5], [32, 'rise0', 'rise', 'jr', 7], [42, 'jup', 'jc', 'jc', 6], [51, 'jc', 'jr', 'jr', 6], [60, 'turn', 'side', 'side', 6], [82, 'jup', 'cut', 'low', 18]] },
    n_tendan: { op: 10, rel: [13, 30, 58], T: 98, fin: 'r3', z: 1.75, bt: [['r1', 'rise0', 'rise', 'risen', 11], ['r3', 'jup', 'cut', 'low', 36]] },
    n_guruma: { op: 9, rel: [11, 30, 56], T: 92, fin: 'r3+12', z: 1.6, bt: [['r1', 'up', 'cut', 'low', 10], ['r2', 'back', 'side', 'turn', 12], ['r2+8', 'back', 'side', 'side', 5], ['r3', 'turn', 'side', 'turn', 9], ['r3+6', 'back', 'side', 'side', 4], ['r3+12', 'turn', 'side', 'side', 4]] },
    n_dangaku: { op: 9, rel: [12, 22, 40], T: 110, fin: 'r3+32', z: 1.3, zf: 1.12, bt: [['r1', 'up', 'cut', 'low', 11], ['r3', 'rise0', 'rise', 'risen', 12], ['r3+32', 'up', 'cut', 'low', 20]] },
    n_haou: { op: 9, rel: [12, 28, 62], T: 104, fin: 'r3', z: 1.85, bt: [['r1', 'back', 'side', 'side', 10], ['r2', 'rise0', 'rise', 'risen', 10], ['r3', 'jup', 'cut', 'low', 26]] },
    n_yuuhi: { op: 9, rel: [12, 26, 56], T: 108, fin: 'r3', z: 1.6, bt: [['r1', 'rise0', 'rise', 'risen', 10], ['r3', 'sho', 'side', 'side', 28]] },
    g_kuen: { op: 9, zf: 1.15, rel: [11, 28, 46], T: 112, fin: 'r3+64', z: 1.8, up: 1.3, bt: [['r1', 'turn', 'stand', 'risen', 10], ['r2', 'back', 'side', 'side', 9], ['r3', 'back', 'side', 'turn', 10], ['r3+12', 'back', 'side', 'side', 5], ['r3+24', 'turn', 'stand', 'turn', 5], ['r3+36', 'back', 'side', 'side', 5], ['r3+48', 'turn', 'stand', 'turn', 5], ['r3+64', 'up', 'cut', 'low', 12]] },
    g_ranyou: { op: 9, rel: [12, 26, 42], T: 92, fin: 'r3+22', z: 1.6, bt: [['r1', 'back', 'side', 'side', 11], ['r2', 'rise0', 'rise', 'risen', 9], ['r3', 'back', 'side', 'side', 9], ['r3+22', 'up', 'cut', 'low', 14]] },
    g_fuujin: { op: 9, rel: [12, 28, 56], T: 96, fin: 'r3', zf: 1.2, z: 1.9, up: 1.5, bt: [['r1', 'back', 'side', 'side', 11], ['r2', 'rise0', 'rise', 'risen', 9], ['r3', 'jup', 'cut', 'low', 24]] },
    g_sougetsu: { op: 9, rel: [12, 26, 54], T: 100, fin: 'r3+26', z: 1.6, bt: [['r1', 'back', 'side', 'side', 11], ['r2', 'turn', 'stand', 'stand', 9], ['r3', 'up', 'cut', 'low', 14], ['r3+26', 'rise0', 'rise', 'risen', 14]] },
    g_narukami: { op: 9, rel: [10, 24, 42], T: 100, fin: 'r3+26', z: 1.8, up: 1.4, bt: [['r2', 'back', 'side', 'side', 12], ['r3', 'turn', 'stand', 'turn', 10], ['r3+26', 'up', 'cut', 'low', 18]] },
    y_hyakusen: { op: 9, rel: [11, 20, 62], T: 104, fin: 'r3', z: 1.9, bt: [['r1', 'pull', 'stab', 'stab2', 9], ...Array.from({ length: 13 }, (_, j) => ['r2+' + j * 3, 'pull', j % 2 ? 'stab2' : 'stab', 'stab2', 1]), ['r3', 'pull', 'stab', 'stab', 4]] },
    y_shoryu: { op: 9, rel: [12, 26, 50], T: 100, fin: 'r3', z: 1.9, up: 1.7, bt: [['r1', 'rise0', 'rise', 'risen', 11], ['r2', 'pull', 'stab', 'stab2', 6], ['r2+4', 'pull', 'stab', 'stab2', 2], ['r3', 'up', 'cut', 'low', 16]] },
    y_ryusei: { op: 9, rel: [11, 24, 50], T: 98, fin: 'r3', z: 1.9, bt: [['r1', 'pull', 'stab', 'stab2', 9], ['r2', 'pull', 'stab', 'stab2', 5], ['r3', 'pull', 'stab', 'stab', 20]] },
    y_kaiten: { op: 9, rel: [12, 28, 54], T: 98, fin: 'r3+5', z: 1.8, bt: [['r1', 'back', 'side', 'turn', 11], ['r2', 'up', 'cut', 'low', 10], ['r3', 'back', 'side', 'turn', 14], ['r3+5', 'turn', 'side', 'side', 3]] },
    y_bakuryu: { op: 9, rel: [12, 26, 50], T: 96, fin: 'r3', z: 1.7, bt: [['r1', 'pull', 'stab', 'stab2', 11], ['r2', 'pull', 'stab', 'pull', 7], ['r3', 'pull', 'stab', 'stab', 12]] },
    ultimate_ryuga: { op: 4, dk: 0.84, fin: 64, z: 1.8, up: 1.3, z1: 0.95, bt: [[5, 'back', 'side', 'side', 4], [12, 'turn', 'stand', 'stand', 5], [19, 'back', 'side', 'side', 5], ...Array.from({ length: 9 }, (_, j) => [28 + j * 4, 'pull', j % 2 ? 'stab2' : 'stab', 'stab2', 2]), [64, 'pull', 'stab', 'stab', 3]] },
    m_ryusei: { op: 9, fx: 1, pf: 1, pu: 1.4, zf: 1.05, fin: 'r3+14', z: 1.9, up: 1.5 },
    m_amenoha: { op: 9, fin: 'r3', z: 2, up: 0.8 },
    m_senba: { op: 6, tk: 0.8, fin: 'r3', z: 2, up: 1.5 },
    m_hamaya: { op: 12, tk: 0.55, fx: 1, pf: 1, pu: 1.6, zf: 1.05, fin: 'r3+20', z: 1.9, up: 1.5 },
    m_tsukikage: { op: 9, fx: 1, pf: 1, pu: 2.35, zf: 1.6, fin: 'r3+5', z: 1.8, up: 2.3, hold: 100 },   /* 月亮、跳在月亮裡的人、地上的敵人要一起看得到 */
    ultimate_tenkyu: { op: 14, dk: 0.9, z1: 1.9, u1: 1.6, fx: 1, pf: 1, pu: 1.2, zf: 1.1, fin: 168, z: 1.9, up: 1.5 },
    t_karyu: { op: 11, z0: 0.55, tk: 0.55, fin: 'r3+60', zf: 0.85, z: 1.8 },
    t_sandan: { op: 8, z0: 0.55, tk: 0.7 },
    t_namari: { op: 10, z0: 0.55, tk: 0.7 },
    t_raitou: { op: 9, z0: 0.55, tk: 0.6, fin: 'r3', z: 2, up: 0.8 },
    t_horoku: { op: 7, z0: 0.55, tk: 0.65, fx: 1, fin: 'r3+34', zf: 1.1, z: 1.9 },
    ultimate_hyakuren: { op: 22, z0: 0.58, z1: 1.45, dk: 0.86, fin: lv => lv >= 5 ? 34 + (lv >= 10 ? 7 : 5) * 26 : 39 + (lv >= 3 ? 3 : 2) * 26, zf: 0.8, z: 1.8 },
    ultimate_daikufu: { op: 12, z1: 1.8, u1: 1.3 },
    ultimate_tenchi: { op: 12, fin: 40, z: 1.9, up: 1.4, hold: 60, bt: [[38, 'up', 'cut', 'low', 36]] } };
  /* 姿勢表：[職業服裝的 動作, 第幾格]、[初始服裝的 動作, 第幾格] */
  MV2.POS = G.DATA['77_moves']['MV2.POS'];
  const at = (a, v) => { if (typeof v !== 'string') return v; const q = /^r(\d)([+-]\d+)?$/.exec(v), C = a._comp; return q && C && C.rel ? C.rel[q[1] - 1] + +(q[2] || 0) : 1e9; };
  function cine(a, c, t) { const m = a.mvx, D = m.cut, k = c.hh; if (!D) return; if (t === 1) { m.op = D.op || 10; if (a._comp && (D.rel || D.tk)) { const C = a._comp, q = v => Math.max(1, Math.round(v * D.tk)); a._comp = Object.assign({}, C, D.tk ? { rel: C.rel.map(q), st: C.st.map(v => Math.round(v * D.tk)) } : { rel: D.rel }); a.T = D.tk ? q(a.T) : D.T; }   /* rel／T、tk（整段乘幾倍）：把中間空著的時間收短 */ G.CINE.to(() => [H.x + c.f * 0.15 * k, H.y - (H.hop || 0) - 0.62 * k, H.y], D.z0 || 0.6, 9, m.op + 40); if (D.dk) VX.dim(a.T + 8, D.dk); }
    if (m.cf === undefined && (t > 1 || !D.rel)) { m.cf = D.fin === undefined ? 0 : typeof D.fin === 'function' ? D.fin(m.lv || 1) : at(a, D.fin); m.bt = D.bt && (typeof D.bt === 'function' ? D.bt(m.lv || 1) : D.bt).map(b => [at(a, b[0])].concat(b.slice(1))); }
    const e = live(m.e) ? m.e : MX.tgt(c, 5, 1.6, 1), P = D.fx && Array.isArray(m.p) ? m.p : null, px = P ? P[0] : e ? e.x : c.x + c.f * 1.3 * k, py = P ? P[1] : e ? e.y : c.y;
    if (t === m.op) { const q = m._cq; if (q) MX.cam(c, q[0], q[1], q[2], q[3], 8, q[5], 1); else MX.cam(c, (H.x + px) / 2, (H.y + py) / 2, D.u1 || 0.6, D.z1 || 1.15, 9, a.T, 1); m._cq = null; }
    if (m.cf && t === m.cf - 12) { m.fc = [(H.x + px) / 2, (H.y + py) / 2, px, py]; if (t > m.op + 4) MX.cam(c, D.pf ? () => [px, py, D.pu || 0.8] : () => [H.x + (px - H.x) * ((H.hop || 0) > 0.4 * k ? 0.2 : 0.45), H.y, 0.6 + (H.hop || 0) / k], 0, 0, D.zf || 0.72, 7, 40, 1); }
    if (m.cf && t === m.cf) { const F = m.fc || [(H.x + px) / 2, (H.y + py) / 2, px, py], E = live(m.e); MX.cam(c, D.fx ? (E || P ? px : F[2]) : E ? (H.x + px) / 2 : F[0] + c.f * 0.4 * k, D.fx ? (E || P ? py : F[3]) : F[1], D.up || 0.9, D.z || 1.55, 4, D.hold || 46, 1); }   /* D.fx＝對準目標，不取中間 */
    if (m.bt) MX.beat(c, t, m.bt);
    const hs = G.hitstop || 0; if (hs > (m._hs || 0) && hs >= 3) MX.punch(Math.min(0.13, hs * 0.009)); m._hs = hs; }
  /* 招式裡畫的特效一律套這把武器（和屬性）的色盤，漏指定也不會變成打刀的藍色 */
  const inPal = fn => G.KF && G.KF.mine ? G.KF.mine(fn) : fn();
  function tick(a) { const m = a.mvx, c = ctxOf(a); try { if (m._lt - H.t > 1) m._lt = H.t - 1; inPal(() => { for (let t = m._lt === undefined ? Math.min(H.t, 1) : m._lt + 1; t <= H.t && H.act === a; t++) { m._lt = t; m.def.run(c, t); cine(a, c, t); } }); }   /* 攻速會讓 H.t 一次走兩格（或退一格）：招式寫的是「第幾格出手」，跳過的那一格要補跑，退回去的不重跑（原本整段沒傷害，或一段打兩次） */ catch (x) { console.warn('mv2', x); if (a.mvx && a.mvx.def) a.mvx.def.run = () => {}; }
    const h = MV2.hist[MV2.hist.length - 1]; if (h && h.a === a && H.t >= a.T - 1) h.tEnd = G.playT; }
  /* 奧義 櫻花亂舞（打法、花瓣不動）：r3.863.0 只補變暗、運鏡，收刀那一下所有花瓣一起散開 */
  function bloom(a) { const T = a.T, f = G.H.face, k = () => HH() * S(H.y), at2 = (n, fn) => G.STORY.later(n, () => { if (H.act === a) fn(); }), hero = up => () => [H.x, H.y - up * k(), H.y]; a.cin = 1; VX.dimT = Math.max(VX.dimT, T + 26); VX.dimA = Math.max(VX.dimA, 0.84); G.CINE.to(hero(0.62), 0.6, 9, 40);
    at2(11, () => G.CINE.to(hero(0.7), 1.35, 9, T)); at2(T - 22, () => G.CINE.to(hero(0.65), 0.72, 7, 40));
    at2(T - 9, () => { const X = G.SAKFX, lv = X ? X.lv('sakuramai') : 1, x = H.x, y = H.y, rs = 3.4 * lv, rain = a.B && a.B.rain ? a.B.rain.t : 60; G.CINE.to(hero(1.05), 1.35, 6, 96); VX.dimT = Math.max(VX.dimT, 70); G.hitstop = Math.max(G.hitstop || 0, 9); SC.shake = Math.max(SC.shake || 0, 9); if (!X) return;
      X.torn({ r: 1.75 * lv, h: 2.9, life: 50, end: 22, grow: 9 }); G.STORY.later(26, () => X.scatter(x, y, rs, rain, Math.round(46 * rs + rain * 0.25))); }); }   /* 花瓣旋風捲起 → 往四面散開 → 飄滿整片地（跟櫻花雨打得到的範圍一樣大） */
  /* ---------- 秘傳發動 ---------- */
  function startHiden(R) { const hd = (MV2.HD[R.wid] || []).find(x => x.id === R.id); H.hidenRdy = null; if (!hd) return;
    H.act = null; H.st = 'idle'; if (!G.heroStartAct(hd.clip, 'ult', { mult: 1 })) G.heroStartAct(W.cur().combo[0], 'ult', { mult: 1 });
    const a = H.act; a.chainK = R.k; begin(a, hd, true); a.mvx.hd = 1; a.mvx.cut = CUT[hd.id]; if (G.SLASHFX && G.SLASHFX.pal) G.SLASHFX.pal(); a.mvx.mul = (G.GROW ? G.GROW.mvMul() : 1) * hdProf() * ((MV2.HDB || {})[hd.id] || 1);   /* HDB＝秘傳校正（131） */
    H.inv = Math.max(H.inv, hd.T + 6); MV2.hist = [];
    if (R.test) { G.UI.banner('秘傳・' + hd.n, '（測試施放）'); return; }
    const d = rd(); d.hiden = d.hiden || {}; const first = !d.hiden[hd.id]; d.hiden[hd.id] = 1; if (first) { G.SAVE.markDirty(); G.UI.banner('秘傳・' + hd.n, '參悟了新的秘傳連技'); } else G.UI.banner('秘傳・' + hd.n, ''); }
  /* ---------- 秘傳書（選單 武器 › 秘傳書） ---------- */
  const M = G.MENU;
  (function wait3() { if (!M || !M.PAGE || !M.ui) return G.WAIT(wait3, 20);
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
    /* ---------- 秘傳、奧義運鏡（r3.863.0）----------
       cam(c, x, y, up, z, n, T)：鏡頭用 n 格移到 (x, y 往上 up 身高)，距離＝平常 × z（小於 1 靠近、大於 1 拉遠），停 T 格；n＝0 直接切過去；x 可給函式（每格回傳 [x, y, up]，跟著人或敵人）。
       punch(p)：命中那一下鏡頭往前頂（0.1＝一成），馬上回彈。 */
    cam(c, x, y, up, z, n, T, own) { const m = c.a.mvx, D = m.cut, t = m._lt || 0; if (D && !own) { if (t < (m.op || D.op || 10)) { m._cq = [x, y, up, z, undefined, T]; return; } if (m.cf && t >= m.cf - 13 && t <= m.cf + 1) return; }   /* 開場推近、收尾推近由運鏡表（CUT）統一做：這段時間招式自己排的鏡頭往後延或略過 */
      G.CINE.to(typeof x === 'function' ? () => { const q = x(); return [q[0], q[1] - (q[2] || 0) * c.hh, q[1]]; } : () => [x, y - (up || 0) * c.hh, y], z, n, T); },
    punch(p) { G.CINE.p = Math.max(G.CINE.p, p); },
    /* 身體姿勢（MV2.POS：每把武器一張表，第一欄＝職業服裝、第二欄＝初始服裝，兩種圖的格數不同） */
    pose(c, p) { const u = W.unit(), Q = (MV2.POS[W.curId()] || {})[p]; if (!u || !u.act || !Q) return; const [n, i0] = /^w_/.test(u.key || '') ? Q[1] : Q[0], r = u.act[n]; if (!r || !r.f) return; const i = Math.min(r.f.length - 1, i0); let ms = 0; for (let j = 0; j < i; j++) ms += r.f[j][6]; c.clip(n, (ms + r.f[i][6] * 0.5) / Math.max(1, G.ANIM.dur(r) - 1)); },
    /* 一刀配一組身體動作：L＝[出刀格, 舉刀姿勢, 砍下姿勢, 停住姿勢, 舉刀多久(格)]…依時間排。舉刀停住 → 2 格砍到底 → 停住，直到下一刀舉刀 */
    beat(c, t, L) { if (!L) return false; let i = -1; while (i + 1 < L.length && t >= L[i + 1][0]) i++; const nx = L[i + 1], b = L[i], w = nx && (nx[4] || 9);
      if (nx && t >= nx[0] - w) { const q = eo((t - nx[0] + w + 1) / w); MX.pose(c, nx[1]); c.body(-0.09 * q, 1 - 0.02 * q, 1 + 0.03 * q); return true; }
      if (!b) return false; const d = t - b[0]; MX.pose(c, d < 2 ? b[2] : b[3]); const q = Math.max(0, 1 - d / 12); c.body(0.1 * q, 1 + 0.05 * q, 1 - 0.05 * q); return true; },
    /* 一道兩頭收尖的長光：trail＝從 x0 到 x1（突進留下的刀痕、槍痕）；beam＝從手上往 ang 方向刺出 len 身高（ang 往上為負）。o.w 粗細、o.hold 停留毫秒、o.cy 離地幾個身高 */
    trail(c, x0, x1, y, o) { const F = G.SLASHFX; if (!F || !F.free) return; F.free(Object.assign({ x: (x0 + x1) / 2, y, f: x1 >= x0 ? 1 : -1, a0: -2.75, a1: -0.4, sq: 0.06, rot: 0, r: Math.max(0.8, Math.abs(x1 - x0) / c.hh * 0.6), w: 0.34, wx: 1, cy: 0.42, dur: 3, trail: 2.6, hold: 320, back: 0, h0: 0.03, pk: 0.5, solo: 0, f0: 0.8, ngs: 'none' }, o || {})); },
    beam(c, len, ang, o) { const F = G.SLASHFX, k = c.hh, a = ang || 0; if (!F || !F.free) return; o = Object.assign({ cy: 0.52 }, o || {}); F.free(Object.assign({ x: H.x + c.f * (0.25 + len * 0.5 * Math.cos(a)) * k, y: H.y, f: c.f, a0: -2.75, a1: -0.4, sq: 0.045, rot: a, r: len * 0.6, w: 0.3, wx: 1, dur: 2, trail: 2.6, hold: 80, back: 0, h0: 0.03, pk: 0.35, solo: 0, f0: 0.85, ngs: 'none' }, o, { cy: o.cy + (H.hop || 0) / k - Math.sin(a) * len * 0.5 })); },
    /* 命中的份量：停頓、震動、鏡頭往前頂 */
    blow(n, sh) { G.hitstop = Math.max(G.hitstop || 0, n); SC.shake = Math.max(SC.shake || 0, sh || 0); },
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
}));

/* ■ 78_mv_ranged
 * 說明    : 鐵砲、和弓的 12 招（規格 VFX_SPEC v2.1 第四節）。
 *           鐵砲：槍口火光＋火花＋煙、曳光子彈、彈殼、命中火星；連發時煙越疊越多。
 *           和弓：程式畫的箭（箭身、箭頭、箭羽）＋殘影、弦光、命中插箭；追蹤箭為藍色彎曲尾。
 *           def：n 名稱、cat 起／連／收／架、T 總格數、cx 可接下一段的格、run(c, t) 時間軸、counter(c, e) 架勢反擊、noHit 不需命中也算數。
 *           r3.547 起：各武器招式資料都在各武器檔；本檔只剩共用小工具 MV2.near（找最近敵人）、MV2.mark（記命中）、MV2.delayLine（延遲斬痕）、MV2.leaves／swallow（落葉、燕形光；113 會換成新版）。
 * 依賴    : 76_vfx（G.VX）、77_moves（G.MV2.reg、執行環境 c）。
 */
G.MOD(800, '78_mv_ranged', (function () {
  'use strict';
  const MV2 = G.MV2, VX = G.VX, H = G.H, HH = G.FN.hh, S = G.FN.depth; if (!MV2 || !VX) return;
  const mark = c => { c.a.mvx.hit = 1; MV2.onHit(c.a); };   // 不需命中的招式（裝填、穩神…）也算數
  /* r3.545：鐵砲 12 招的資料已搬到 117_teppo.js（最前面一段） */
  /* r3.547：和弓 12 招已搬到 115_yumi.js */
  function near(c, rng) { let b = null, bd = 1e9; for (const e of G.E) { if (e.st === 'dead' || e.hp <= 0 || e.delay > 0) continue; const dx = (e.x - H.x) * c.f; if (dx < -20) continue; const d = Math.hypot(e.x - H.x, (e.y - H.y) * 1.6); if (d < rng * HH() * S(H.y) && d < bd) { bd = d; b = e; } } return b; }
  /* ---- r3.552：原 80_mv_blade 的延遲斬痕、原 79_mv_pole 的落葉／燕形光（逐字搬來；79、80、82 已無內容，停用） ---- */
  /* 延遲斬痕：沿直線 n 處依序爆開 */
  function delayLine(c, len, n, gap, m, col) { const x0 = c.x, y0 = c.y, f = c.f, k = c.hh;
    VX.custom((o, ctx) => { const a = 1 - o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(' + col + ',' + 0.7 * a + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x0, y0 - 0.5 * k); ctx.lineTo(x0 + f * len * k, y0 - 0.5 * k); ctx.stroke(); ctx.restore(); }, gap * n + 6, 'o');
    for (let i = 0; i < n; i++) c.later(gap * (i + 1), () => { const x = x0 + f * (i + 0.5) / n * len * k; VX.cut({ x, y: y0, z: 0.5, ang: (i % 2 ? 0.7 : -0.7), len: 0.9, w: 0.08, col: '255,255,255', glowC: col, life: 14 }); VX.spark({ x, y: y0, z: 0.5 * k, n: 5, spd: 4, col: '255,240,220' });
      c.hit({ shape: 'circle', x, y: y0, r: len / n * 0.75, m: m / n, lv: i === n - 1 ? 'mid' : 'light', kind: 'cut', skip: [] }); }); }
  MV2.delayLine = delayLine;
  /* 落葉、燕形光 */
  function leaves(c, n) { const s = G.SC.depth(H.y), k = G.HERO_H * s; for (let i = 0; i < n; i++) { const x0 = c.x + c.f * (Math.random() * 1.4) * k, z0 = (0.3 + Math.random() * 0.9) * k, vx = c.f * (0.5 + Math.random() * 1.5) * s, ph = Math.random() * 6;
      VX.custom((o, ctx) => { const q = o.t / o.life, x = x0 + vx * o.t, z = z0 - o.t * 0.6 * s + Math.sin(o.t * 0.2 + ph) * 4 * s; ctx.save(); ctx.translate(x, c.y - Math.max(0, z)); ctx.rotate(o.t * 0.15 + ph); ctx.globalAlpha = 1 - q; ctx.fillStyle = i % 2 ? '#8fd9a8' : '#c9e88a';
        ctx.beginPath(); ctx.ellipse(0, 0, 4 * s, 1.8 * s, 0, 0, 6.283); ctx.fill(); ctx.restore(); }, 30 + (i % 3) * 6, 'o'); } }
  function swallow(c, n) { const s = G.SC.depth(H.y), k = G.HERO_H * s; for (let i = 0; i < n; i++) { const x0 = c.x, f = c.f;
      VX.custom((o, ctx) => { const q = o.t / o.life, x = x0 + f * q * 2.2 * k, y = c.y - (0.7 + Math.sin(q * 3.14) * 0.3) * k; ctx.save(); ctx.translate(x, y); ctx.scale(f, 1); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(220,255,245,' + (1 - q) + ')';
        ctx.beginPath(); ctx.moveTo(10 * s, 0); ctx.quadraticCurveTo(-2 * s, -3 * s, -10 * s, -9 * s); ctx.quadraticCurveTo(-4 * s, -1 * s, -6 * s, 0); ctx.quadraticCurveTo(-4 * s, 1 * s, -10 * s, 9 * s); ctx.quadraticCurveTo(-2 * s, 3 * s, 10 * s, 0); ctx.fill(); ctx.restore(); }, 16, 'o'); } }
  MV2.leaves = leaves; MV2.swallow = swallow;
  MV2.near = near; MV2.mark = mark;
}));

/* ■ 81_hiden
 * 說明    : 秘傳連技 30 招（每把武器 5 招；規格 VFX_SPEC v2.1 第三、四節）。
 *           共通演出：背景壓暗、主角光暈 → 主體（瞬移／分身／巨型刀幕／箭雨…）→ 命中定格（hitstop 10～18）＋震動 → 餘韻（碎光、煙、裂地）。
 *           每招：id、n 名稱、seq 三招順序、hint 提示文字、clip 動作圖、T 總格數、run(c, t)。命中強度一律 'hiden'。
 * 依賴    : 76_vfx、77_moves（G.MV2.hiden、執行環境 c）、78–80（共用小工具 MV2.near／delayLine／leaves／swallow）。
 */
G.MOD(810, '81_hiden', (function () {
  'use strict';
  const MV2 = G.MV2, VX = G.VX, H = G.H, SC = G.SC, S = G.FN.depth; if (!MV2 || !VX) return;
  const tp = (x, y) => { if (SC.walkable(x, y)) { H.x = x; H.y = y; } else { const p = SC.snap && SC.snap(x, y, 'walk', 120); if (p) { H.x = p[0]; H.y = p[1]; } } };
  function intro(c, col, T) { VX.dim(T || 60, 0.5); VX.glow({ x: c.x, y: c.y, z: 0.6, r: 1.0, col, life: 14 }); VX.ring({ x: c.x, y: c.y, r1: 1.4, life: 16, col }); G.SC.shake = 3; }
  const big = (c, o) => c.hit(Object.assign({ lv: 'hiden' }, o));
  const ghostAt = (x, y, face, life, alpha) => { const u = G.WPN.unit && G.WPN.unit(), fr = G.heroFrame && G.heroFrame(); if (u && fr) G.FX.push({ k: 'ghost', u: u.key, fr, x, y, face, s: S(y) * G.WPN.actK(H.act && H.act.name), t: 0, life: life || 16 }); };
  /* 天上落下的東西（流星箭、流星槍）：從 (x+dx, 高 h) 斜落到 (x, y) */
  function fall(c, x, y, o) { const life = o.life || 14, dx = (o.dx || -1.2) * c.hh, h = (o.h || 5) * c.hh, s = S(y);
    VX.custom((q, ctx) => { const u = Math.min(1, q.t / life), px = x + dx * (1 - u), pz = h * (1 - u), ang = Math.atan2(h, -dx); ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const L = (o.len || 1.4) * c.hh, g = ctx.createLinearGradient(px, y - pz, px - Math.cos(ang) * L * Math.sign(-dx || 1), y - pz - Math.sin(ang) * L); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(' + o.col + ',.8)'); g.addColorStop(1, 'rgba(' + o.col + ',0)');
      ctx.strokeStyle = g; ctx.lineWidth = (o.w || 3) * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px, y - pz); ctx.lineTo(px - (dx / Math.hypot(dx, h)) * L, y - pz - (h / Math.hypot(dx, h)) * L); ctx.stroke();
      if (o.arrow) { ctx.globalCompositeOperation = 'source-over'; ctx.translate(px, y - pz); ctx.rotate(Math.atan2(h, -dx)); VX.arrowShape(c.hh * (o.big ? 1.2 : 0.55), c.hh * (o.big ? 0.04 : 0.018), o.col, !!o.big); }
      ctx.restore(); }, life, 'o');
    c.later(life, () => { VX.glow({ x, y, z: 0.1, r: o.big ? 1.2 : 0.6, col: o.col, life: 10 }); VX.ring({ x, y, r1: o.big ? 2.0 : 0.8, life: 14, col: o.col }); VX.smoke({ x, y, n: o.big ? 4 : 2, r: 0.15, life: 26, a: 0.3, col: '170,160,150' }); if (o.big) VX.crack({ x, y, r: 1.4, n: 10, col: o.col });
      big(c, { shape: 'circle', x, y, r: o.r || 0.8, m: o.m || 0.5, kind: o.arrow ? 'arrow' : 'blunt', col: o.col }); if (o.on) o.on(x, y); }); }
  const D = {};
  for (const w of ['katana', 'nodachi', 'naginata', 'yari', 'yumi', 'teppo']) if (!(w in MV2.HD)) MV2.HD[w] = undefined;   /* r3.548：秘傳已分到各武器檔，先佔好原本的武器順序（94_gojo 依這個順序掉秘傳提示） */
  /* r3.548：打刀段已搬到 109_katana.js */
  /* r3.549：野太刀段已搬到 112_nodachi.js */
  /* r3.550：薙刀段已搬到 113_naginata.js */
  /* r3.551：長槍段已搬到 116_yari_fx.js */
  /* r3.547：和弓 5 招秘傳已搬到 115_yumi.js */
  /* r3.545：鐵砲 5 招秘傳已搬到 117_teppo.js */
  for (const w in D) MV2.hiden(w, D[w]);
  MV2.fall = fall; MV2.intro = intro; MV2.ghostAt = ghostAt; MV2.tp = tp;
}));

/* ■ 83_skills
 * 說明    : 技／特技／奧義特效重做 49 招（打刀 7、野太刀 9、薙刀 9、槍 8、和弓 8、鐵砲 8；千本櫻、櫻花亂舞保留原樣）。
 *           ・全部改由 77 的時間軸引擎＋76 程式特效演出，取代 ChatGPT 序列圖；判定與特效共用同一份路徑。
 *           ・機制沿用原技能表（段數、距離、範圍、架勢、增益），傷害＝技能倍率（W.mult）×各段相對倍率。
 *           ・進化（Lv3）／極意（Lv5）：依原說明加強（距離、段數、範圍、追加一擊、殘留傷害…）。
 *           def：kind 'skill'｜'guard'（架勢，被打時 counter）｜'ult'；run(c, t)；c.a.mvx.lv＝技能等級。
 * 依賴    : 76_vfx、77_moves（MV2.U、執行環境 c）、78–82（共用：near、delayLine、leaves、swallow、fall、ghostAt、drawDragon、spineOf）。
 */
G.MOD(820, '83_skills', (function () {
  'use strict';
  const MV2 = G.MV2, VX = G.VX, H = G.H, HH = G.FN.hh, S = G.FN.depth; if (!MV2 || !VX) return;
  const TAU = 6.2832, rnd = G.FN.rnd, LV = G.FN.moveLv, BF = G.BUFF;
  const mark = G.FN.hitOnce;
  const NG = { col: '150,235,205', edge: '235,255,248' };
  const rib = (c, P, o) => c.slash(Object.assign({ r: 1.2, w: 0.3, sq: 0.45, sw: 4, life: 14, a0: -2.2, a1: 0.9, trail: 2.2, shat: 7, lv: 'mid' }, P, o));
  const spin = (c, P, o) => rib(c, P, Object.assign({ a0: -Math.PI, a1: Math.PI * 1.03, sw: 7, life: 16, trail: 4.2, shape: 'circle', hr: (o.r || 1.3) + 0.15 }, o));
  const field = (c, x, y, r, life, m, col, kind) => { const fire = /^255,1[0-4][0-9],/.test(col) && VX.burn2 && VX.frames2('fx_burn'); if (fire) VX.burn2({ x, y, r: r * 1.1, life });   // r3.37.0：火系場地改用燃燒地面素材
    return VX.custom((o, ctx) => { if (fire) return; const s = S(y), k = HH() * s, a = Math.min(1, o.t / 8) * Math.min(1, (o.life - o.t) / 20); ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 10; j++) { const an = j * 0.628 + o.t * 0.04, rr = r * k * (0.3 + 0.7 * ((j * 37) % 10) / 10), px = x + Math.cos(an) * rr, py = y + Math.sin(an) * rr * 0.38, h = (0.18 + 0.1 * Math.sin(o.t * 0.4 + j)) * k;
        const g = ctx.createLinearGradient(px, py, px, py - h); g.addColorStop(0, 'rgba(' + col + ',' + 0.8 * a + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(px, py - h / 2, 0.07 * k, h / 2, 0, 0, TAU); ctx.fill(); } ctx.restore(); }, life, 'g',
    { step: (o, t) => { if (t % 30 === 15) c.hit({ shape: 'circle', x, y, r, m, lv: 'light', kind: kind || 'blunt', col }); } }); };
  const U = {};
  /* r3.548：打刀段已搬到 109_katana.js */
  /* r3.549：野太刀段已搬到 112_nodachi.js */
  /* ================= 薙刀（青碧＋風） ================= */
  const ng = (c, o) => { rib(c, NG, Object.assign({ r: 1.5, w: 0.34, sw: 6, life: 16, a0: -2.4, a1: 1.1, arc: 2.6 }, o)); if (o.wind !== false) VX.wind({ x: c.x, y: c.y, r: (o.r || 1.5) * 0.9, n: 4, life: 18, col: '200,255,235', face: c.f, spin: 0.3 }); };
  U.naginata = {
    skill_arashi: { n: '嵐', kind: 'skill', T: 130, run(c, t) { const lv = LV(c), dur = lv >= 3 ? 180 : 120; c.a.T = dur + 10; if (t > dur) return;
        if (t % 6 === 0) { VX.wind({ x: H.x, y: H.y, r: 1.6, n: 6, life: 14, col: '200,255,235', face: c.f, spin: 0.55 }); MV2.leaves(c, 2); }
        if (t % 12 === 4) { const a = rnd(0, TAU); VX.ribbon({ x: H.x, y: H.y, face: Math.random() < 0.5 ? 1 : -1, a0: a, a1: a + rnd(2.4, 3.2), sq: rnd(0.35, 0.7), rot: rnd(-0.3, 0.3), r: 1.5, w: 0.28, sw: 4, life: 12, col: NG.col, edge: NG.edge, shat: 3 }); c.hit({ shape: 'circle', r: 1.6, m: 0.45, lv: 'light', kind: 'cut' }); }
        if (lv >= 5 && t === dur) field(c, H.x, H.y, 1.4, 120, 0.25, '190,255,230', 'cut'); } },
    skill_chidori: { n: '千鳥', kind: 'skill', T: 40, run(c, t) { const lv = LV(c), m = c.a.mvx; const dash = (t0) => { if (t === t0) m.x0 = c.x; if (t > t0 && t <= t0 + 8) { c.move(0.38, 0); c.inv(8); if (t % 2 === 0) { c.ghost(10); VX.bolt({ x0: c.x - c.f * 0.8 * c.hh, y0: c.y - rnd(0.3, 0.9) * c.hh, x1: c.x, y1: c.y - 0.6 * c.hh, life: 6, w: 2, br: 1 }); } }
          if (t === t0 + 9) { const x = c.x + c.f * 0.4 * c.hh; VX.bolt({ x0: x + rnd(-10, 10), y0: c.y - 4.5 * c.hh, x1: x, y1: c.y, life: 14, w: 4, br: 3 }); VX.ring({ x, y: c.y, r1: 1.2, life: 14, col: '200,220,255' }); c.hit({ shape: 'line', x: m.x0, y: c.y, len: Math.abs(c.x - m.x0) / c.hh + 0.6, w: 0.5, m: 1.6, lv: 'heavy', kind: 'cut', stun: 30, col: '190,210,255' }); } };
        dash(2); if (lv >= 3) { c.a.T = 54; if (t === 14) { H.face = -H.face; c.a.face0 = H.face; } dash(16); } } },
    skill_enbu: { n: '燕舞', kind: 'skill', T: 54, run(c, t) { const lv = LV(c), n = 5 + (lv >= 3 ? 2 : 0); for (let i = 0; i < n; i++) if (t === 4 + i * 6) { ng(c, { a0: i % 2 ? 1.1 : -2.4, a1: i % 2 ? -2.4 : 1.1, sq: 0.5 + (i % 3) * 0.15, rot: (i % 2 ? 0.2 : -0.2), r: 1.4, w: 0.3, sw: 4, m: 0.6, wind: false }); MV2.swallow(c, 1); c.move(0.04, 0); } c.a.T = 10 + n * 6; } },
    skill_senpu: { n: '旋風薙', kind: 'skill', T: 40, run(c, t) { const lv = LV(c), r = lv >= 3 ? 2.0 : 1.54; if (t === 9) { ng(c, { a0: -2.9, a1: 1.5, r, w: 0.42, sw: 7, m: 1.4, lv: 'heavy', arc: 3.1, wind: false });
          VX.custom((o, ctx) => { const s = S(c.y), k = HH() * s, a = 1 - o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; for (let i = 0; i < 8; i++) { const rr = r * k * (1 - (o.t * 0.03 + i * 0.12) % 1), an = o.t * 0.35 + i * 0.8; ctx.strokeStyle = 'rgba(200,255,235,' + 0.6 * a + ')'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.ellipse(c.x + c.f * 0.8 * k, c.y - 0.3 * k, rr, rr * 0.4, 0, an, an + 1.4); ctx.stroke(); } ctx.restore(); }, 30, 'o');
          if (lv >= 5) for (const e of G.E) if (e.st !== 'dead' && !e.bb && !e.boss && Math.hypot(e.x - c.x, (e.y - c.y) * 1.6) < 2.6 * c.hh) e.x += (c.x + c.f * 0.9 * c.hh - e.x) * 0.5; } } },
    special_current: { n: '環流回刃', kind: 'skill', T: 34, run(c, t) { const lv = LV(c), D = lv >= 3 ? 1.5 : 1; if (t <= 10) c.move(0, (G.IN.my || 0.6) * 0.1 * D); if (t === 3) c.ghost(12); if (lv >= 5 && t < 12) c.inv(4);
        if (t === 11) { spin(c, NG, { r: 1.5, w: 0.3, m: 1.2, lv: 'mid' }); VX.custom((o, ctx) => { const s = S(c.y), k = HH() * s, a = 1 - o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const an = i * 0.45 + o.t * 0.25; ctx.fillStyle = 'rgba(190,240,255,' + a + ')'; ctx.beginPath(); ctx.arc(H.x + Math.cos(an) * 1.2 * k, H.y - 0.3 * k + Math.sin(an) * 0.45 * k, 2.5 * s, 0, TAU); ctx.fill(); } ctx.restore(); }, 18, 'o'); } } },
    special_double: { n: '雙向斷陣', kind: 'skill', T: 34, run(c, t) { const lv = LV(c); if (t === 7) { ng(c, { a0: -2.0, a1: 0.9, sq: 0.8, rot: -0.4, r: 1.2, m: 1.0, wind: false }); ng(c, { a0: -2.0, a1: 0.9, sq: 0.8, rot: -0.4, r: 1.2, m: 0, face: -c.f, x: c.x, wind: false }); c.hit({ shape: 'sector', face: -c.f, r: 1.4, arc: 2.2, m: 1.0, lv: 'mid', kind: 'cut' }); }
        if (lv >= 3 && t === 14) { ng(c, { a0: 2.0, a1: -0.9, sq: 0.8, rot: 0.4, r: 1.2, m: 1.0, wind: false }); }
        if (lv >= 5 && t === 20) { VX.ring({ x: c.x, y: c.y, r1: 1.6, life: 14, col: '200,255,235' }); c.hit({ shape: 'circle', r: 1.5, m: 0.8, lv: 'heavy', kind: 'cut' }); } } },
    special_openpath: { n: '引群開路', kind: 'skill', T: 38, run(c, t) { const lv = LV(c); if (t === 9) { ng(c, { a0: -2.6, a1: 1.3, r: 1.4, w: 0.4, m: 1.1, kb: lv >= 3 ? 4 : 2.7, lv: 'mid', wind: false }); VX.streak({ x: c.x + c.f * 0.6 * c.hh, y: c.y, face: c.f, len: 2.2, n: 8, life: 14, cy: 0.5, spread: 1.2, col: '210,255,240' }); VX.wind({ x: c.x + c.f * 1.4 * c.hh, y: c.y, r: 1.0, n: 5, life: 18, col: '200,255,235', face: c.f, spin: 0.5 }); if (lv >= 5) BF.add('spd', 30, 180); } } },
    special_upright: { n: '立架截飛', kind: 'guard', cat: '架', T: 124, run(c, t) { const lv = LV(c); c.a.T = lv >= 3 ? 184 : 124; if (t === 1) VX.custom((o, ctx) => { if (H.act !== c.a) { o.t = o.life; return; } const s = S(H.y), k = HH() * s, a = Math.min(1, o.t / 6); ctx.save(); ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 6; i++) { const x = H.x + o.f * (0.6 + i * 0.03) * k, ph = o.t * 0.3 + i; ctx.strokeStyle = 'rgba(190,255,230,' + a * (0.25 + 0.1 * i) + ')'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(x + Math.sin(ph) * 4 * s, H.y - 1.5 * k); ctx.quadraticCurveTo(x - Math.sin(ph) * 9 * s, H.y - 0.75 * k, x + Math.sin(ph + 1) * 4 * s, H.y); ctx.stroke(); } ctx.restore(); }, 190, 'o', { f: c.f });
        if (t === 30) mark(c); },
      counter(c, e) { mark(c); ng(c, { m: 1.3, lv: 'heavy', kb: 1.4 }); } },
    ultimate_daikufu: { n: '大颶風', kind: 'ult', T: 250, run(c, t) { const lv = LV(c), m = c.a.mvx, dur = 240, k = c.hh;
        if (t === 1) { MV2.intro(c, '190,255,230', dur); m.p = [c.x + c.f * 1.5 * k, c.y]; m.ang = 0;
          VX.custom((o, ctx) => { const [px, py] = m.p, s = S(py), kk = HH() * s, a = Math.min(1, o.t / 20) * Math.min(1, (o.life - o.t) / 20); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
            for (let i = 0; i < 34; i++) { const u = i / 33, y = py - u * 5 * kk, r = (0.5 + 1.6 * u * u) * kk * (lv >= 3 ? 1.15 : 1), an = o.t * 0.45 - u * 6 + i; ctx.strokeStyle = 'rgba(' + (i % 3 ? '190,255,230' : '255,255,255') + ',' + a * (0.25 + 0.45 * (1 - u)) + ')'; ctx.lineWidth = (2.5 - u) * s; ctx.beginPath(); ctx.ellipse(px, y, r, r * 0.3, 0, an, an + 2.2); ctx.stroke(); }
            ctx.globalCompositeOperation = 'source-over'; for (let i = 0; i < 16; i++) { const an = o.t * 0.3 + i * 1.3, u = (i * 0.07 + o.t * 0.006) % 1, r = (0.6 + 1.4 * u) * kk, x = px + Math.cos(an) * r, y = py - u * 4.5 * kk + Math.sin(an) * r * 0.3; ctx.fillStyle = i % 2 ? 'rgba(120,100,80,' + a + ')' : 'rgba(143,217,168,' + a + ')'; ctx.save(); ctx.translate(x, y); ctx.rotate(an); ctx.fillRect(-3 * s, -1.5 * s, 6 * s, 3 * s); ctx.restore(); } ctx.restore(); }, dur, 'o'); }
        if (t > 1 && t < dur) { const tg = MV2.near(c, 8); const tx = m.follow || lv >= 3 ? H.x + c.f * 1.2 * k : tg ? tg.x : m.p[0], ty = lv >= 3 ? H.y : tg ? tg.y : m.p[1]; m.p[0] += (tx - m.p[0]) * 0.02; m.p[1] += (ty - m.p[1]) * 0.02;
          if (t % 15 === 0) { c.hit({ shape: 'circle', x: m.p[0], y: m.p[1], r: 1.8 * (lv >= 3 ? 1.15 : 1), m: 0.45, lv: 'mid', kind: 'cut' }); for (const e of G.E) if (e.st !== 'dead' && !e.bb && !e.boss && Math.hypot(e.x - m.p[0], (e.y - m.p[1]) * 1.6) < 2.6 * k) { e.x += (m.p[0] - e.x) * 0.15; e.y += (m.p[1] - e.y) * 0.15; } }
          if (t % 40 === 20) VX.bolt({ x0: m.p[0] + rnd(-1, 1) * k, y0: m.p[1] - 5 * k, x1: m.p[0] + rnd(-0.6, 0.6) * k, y1: m.p[1] - rnd(0.5, 2) * k, life: 8, w: 2, br: 1 }); }
        if (lv >= 5 && t === dur) { VX.ring({ x: m.p[0], y: m.p[1], r1: 3.2, life: 22, col: '200,255,235', lw: 0.14 }); c.hit({ shape: 'circle', x: m.p[0], y: m.p[1], r: 3, m: 2.0, lv: 'hiden', kind: 'cut', kb: 3 }); VX.flash(2); G.SC.shake = 8; } } }
  };
  /* r3.551：長槍段已搬到 116_yari_fx.js */
  /* r3.547：和弓技能已搬到 115_yumi.js */
  /* r3.545：鐵砲 8 招技能已搬到 117_teppo.js */
  for (const w in U) MV2.U[w] = Object.assign(MV2.U[w] || {}, U[w]);
}));

/* ■ 85_normal
 * 說明    : 普攻連打重做（打刀不動）：野太刀、薙刀、槍、和弓、鐵砲。
 *           ・照打刀普攻的做法：刀幕／突刺／箭／彈由程式特效畫出，命中時頓幀＋震動＋斬痕（VX.impact），最後一段最重。
 *           ・判定時間沿用原動作的出手格（ev.at），傷害倍率沿用原表（ev.damage÷16），距離換算為身高單位。
 *           ・箭與子彈從弓弦／槍口的逐格錨點射出（77 c.shoot）。
 *           做法：主角每格結束後，若剛開始的是普攻，就把原本的判定事件清掉、改掛 MV2 時間軸（a.mvx），不進秘傳連段紀錄。
 * 依賴    : 03_actors（heroStep）、77_moves（a.mvx 時間軸、c.slash／thrust／shoot／hit）、76_vfx、84_fxkit（VX.spr／crack）。
 */
G.MOD(840, '85_normal', (function () {
  'use strict';
  const MV2 = G.MV2, VX = G.VX, H = G.H, W = G.WPN; if (!MV2 || !VX) return;
  const ND = { col: '255,205,130', edge: '255,248,225' }, NG = { col: '150,235,205', edge: '235,255,248' }, YR = { col: '190,215,255', edge: '255,255,255', tip: '255,225,140' };
  const at = (c, j) => { const e = c.a.ev0 && c.a.ev0[j || 0]; return e ? e.at : 8; }, dm = (c, j) => { const e = c.a.ev0 && c.a.ev0[j || 0]; return e && e.damage ? e.damage / 16 : 1; };
  const rib = (c, P, o) => c.slash(Object.assign({ hf: 1, sw: 4, life: 14, trail: 2.4, shat: 6, col: P.col, edge: P.edge }, o));
  const N = {};
  /* ---------- 野太刀：大弧、慢、重；第 3 段劈地 ---------- */
  N.nodachi = [
    { run(c, t) { const f = at(c); if (t === f - 3) rib(c, ND, { a0: -2.3, a1: 1.0, sq: 0.62, rot: -0.15, r: 1.45, w: 0.5, sw: 5, ew: 1.5, m: dm(c), lv: 'mid', arc: 2.4, hr: 1.5, cutAng: -0.9 }); if (t > f - 4 && t < f) c.move(0.04, 0); } },
    { run(c, t) { const f = at(c); if (t === f - 3) rib(c, ND, { a0: 1.2, a1: -2.2, sq: 0.55, rot: 0.2, r: 1.45, w: 0.5, sw: 5, ew: 1.5, m: dm(c), lv: 'mid', arc: 2.4, hr: 1.5, cutAng: 0.9 }); if (t > f - 4 && t < f) c.move(0.04, 0); } },
    { run(c, t) { const f = at(c); if (t === f - 6) VX.glow({ x: c.x, y: c.y, z: 1.3, r: 0.5, col: '255,215,150', life: 8 });
        if (t === f - 3) rib(c, ND, { a0: -2.0, a1: 0.85, sq: 1, r: 1.55, w: 0.62, sw: 4, ew: 1.8, shat: 10, m: 0 });
        if (t === f) { const x = c.x + c.f * 1.05 * c.hh; VX.crack({ x, y: c.y, r: 1.0 }); VX.ring({ x, y: c.y, r1: 1.4, life: 14, col: '255,225,170', lw: 0.08 }); G.SC.shake = Math.max(G.SC.shake || 0, 6);
          c.hit({ shape: 'circle', x, y: c.y, r: 1.0, m: dm(c), lv: 'heavy', kind: 'blunt', kb: 1.2 }); } } }
  ];
  /* ---------- 薙刀：長柄大掃、帶風；收尾迴旋／挑落 ---------- */
  const sweep = (c, a0, a1, rot, m, lv) => { rib(c, NG, { a0, a1, sq: 0.42, rot, r: 1.6, w: 0.34, sw: 5, ew: 1.4, m, lv, arc: 2.8, hr: 1.65 }); if (OLDNG()) VX.wind({ x: c.x, y: c.y, r: 1.4, n: 3, life: 14, col: '200,255,235', face: c.f, spin: 0.3 }); };
  const OLDNG = () => !(G.SLASHFX && G.SLASHFX.ready && G.SLASHFX.ready());   /* r3.536：新刀光就緒時，薙刀普攻不再疊舊的綠旋風、地裂、落葉 */
  N.naginata = [
    { run(c, t) { const f = at(c); if (t === f - 3) sweep(c, -2.6, 1.2, -0.1, dm(c), 'mid'); } },
    { run(c, t) { const f = at(c); if (t === f - 3) sweep(c, 1.3, -2.6, 0.12, dm(c), 'mid'); } },
    { run(c, t) { const f = at(c); if (t === f - 4) { rib(c, NG, { a0: -Math.PI, a1: Math.PI * 1.03, sq: 0.4, r: 1.5, w: 0.32, sw: 7, life: 16, trail: 4, shape: 'circle', hr: 1.6, m: dm(c), lv: 'heavy' });
          if (OLDNG()) { VX.spr({ n: 'skill_wind_vortex_b', x: c.x, y: c.y, z: 0.55, w: 2.4, sy: 0.55, add: 1, a: 0.6, life: 18 }); MV2.leaves && MV2.leaves(c, 4); } } } },
    { run(c, t) { const f0 = at(c, 0), f1 = at(c, 1); if (t === f0 - 3) rib(c, NG, { a0: 1.2, a1: -1.9, sq: 0.9, rot: 0.3, r: 1.5, w: 0.32, m: dm(c, 0), lv: 'mid', launch: 24, arc: 2.2 });
        if (t === f1 - 3) { rib(c, NG, { a0: -2.0, a1: 0.9, sq: 1, r: 1.6, w: 0.42, sw: 4, ew: 1.6, shat: 9, m: 0 }); }
        if (t === f1) { const x = c.x + c.f * 1.1 * c.hh; if (OLDNG()) { VX.crack({ x, y: c.y, r: 0.85 }); VX.wind({ x, y: c.y, r: 1.0, n: 5, life: 16, col: '200,255,235', face: c.f, spin: 0.5 }); } c.hit({ shape: 'circle', x, y: c.y, r: 1.0, m: dm(c, 1), lv: 'heavy', kind: 'cut', kb: 1 }); } } }
  ];
  /* ---------- 槍：直刺、快；收尾三連刺／長驅貫穿 ---------- */
  const thr = (c, o) => c.thrust(Object.assign({ len: 1.8, w: 0.2, cy: 0.55, ext: 2, life: 10, col: YR.col, edge: YR.edge, tip: YR.tip, hf: 1, lines: 2 }, o));
  N.yari = [
    { run(c, t) { const f = at(c); if (t > f - 4 && t < f) c.move(0.05, 0); if (t === f - 1) thr(c, { m: dm(c), lv: 'mid', ang: 0.02 }); } },
    { run(c, t) { const f = at(c); if (t > f - 4 && t < f) c.move(0.05, 0); if (t === f - 1) thr(c, { m: dm(c), lv: 'mid', ang: -0.08, cy: 0.62 }); } },
    { run(c, t) { const f = at(c); [-6, -3, 0].forEach((d, i) => { if (t === f + d) thr(c, { len: 1.85, w: 0.16, life: 7, ext: 1, ang: [0.06, -0.06, 0][i], m: dm(c) * 0.45, lv: i === 2 ? 'heavy' : 'light', lines: 1 }); }); } },
    { run(c, t) { const f = at(c); if (t > f - 6 && t < f) { c.move(0.12, 0); if (t % 2) c.ghost(8); } if (t === f - 1) { thr(c, { len: 2.4, w: 0.28, life: 14, ext: 3, m: dm(c), lv: 'heavy', kb: 1.4 });
          VX.spr({ n: 'fx_tier_yari_master', x: c.x + c.f * 1.6 * c.hh, y: c.y, z: 0.55, w: 1.9, flip: c.f < 0, add: 1, life: 14 }); VX.streak({ x: c.x, y: c.y, face: c.f, len: 2.2, n: 6, life: 10, cy: 0.55 }); } } }
  ];
  /* ---------- 和弓：從弓弦錨點放箭；收尾重箭貫穿 ---------- */
  const loose = (c, big) => { c.muzzle(false, 0); const mz = W.muzzle && W.muzzle(); if (mz) VX.spr({ n: big ? 'fx_tier_yumi_master' : 'fx_tier_yumi_evolved', x: mz[0] + c.f * 0.3 * c.hh, y: c.y, z: (c.y - mz[1]) / c.hh, w: big ? 1.1 : 0.8, flip: c.f < 0, add: 1, a: 0.7, life: 10 }); };
  N.yumi = [
    { run(c, t) { if (t === at(c)) { loose(c); c.shoot('arrow', { m: dm(c), spd: 0.45, range: 9, lv: 'mid', trail: 5 }); } } },
    { run(c, t) { if (t === at(c)) { loose(c); c.shoot('arrow', { m: dm(c), spd: 0.45, range: 9, lv: 'mid', ang: -0.03, trail: 5 }); } } },
    { run(c, t) { if (t === at(c) - 8) VX.glow({ x: c.x + c.f * 0.4 * c.hh, y: c.y, z: 0.8, r: 0.35, col: '255,235,180', life: 10 });
        if (t === at(c)) { loose(c, 1); const p = c.shoot('bigarrow', { m: dm(c), spd: 0.6, range: 11, pierce: 3, lv: 'heavy', trail: 9, kb: 0.8 });
          VX.custom((o, ctx) => { if (p.dead) { o.t = o.life; return; } if (o.t % 3 === 0) VX.wind({ x: p.x, y: p.y, r: 0.35, n: 1, life: 10, col: '255,245,220', face: Math.sign(p.vx), spin: 0.2 }); }, 40, 'o'); } } }
  ];
  /* ---------- 鐵砲：單發重彈（槍口火焰＋硝煙）；收尾近膛散擊 ---------- */
  const fire = (c, big) => { c.muzzle(big, 0);   // r3.37.0：槍口火焰＋硝煙由 c.muzzle（第二代素材）負責
    VX.shard({ x: c.x + c.f * 0.35 * c.hh, y: c.y, z: 0.62, n: 1, col: '230,190,90', life: 26 }); G.SC.shake = Math.max(G.SC.shake || 0, big ? 5 : 3); };
  N.teppo = [
    { run(c, t) { const f = at(c); if (t === f) { fire(c); c.shoot('bullet', { m: dm(c), spd: 0.75, range: 8, lv: 'mid', kb: 0.3 }); } if (t > f && t < f + 5) c.move(-0.03, 0); } },
    { run(c, t) { const f = at(c); if (t === f) { fire(c, 1); for (let i = 0; i < 5; i++) c.shoot('pellet', { m: dm(c) * 0.32, ang: (i - 2) * 0.2, spd: 0.55, range: 3.4, kb: 0.6, lv: 'heavy' }); VX.smoke({ x: c.x + c.f * 1.2 * c.hh, y: c.y, z: 0.6 * c.hh, n: 4, vx: c.f * 0.8, r: 0.2, life: 50, a: 0.4 }); }
        if (t > f && t < f + 7) c.move(-0.06, 0); } }
  ];
  MV2.N = N;
  /* ---------- 接管：普攻開始的那一格換成時間軸 ---------- */
  (function wait() { if (!G.heroStep || !G.SKB || !MV2.U) return G.WAIT(wait, 20);
    const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments); const a = H.act;
      if (a && a.kind === 'atk' && !a.mvx && !a._n) { a._n = 1; const L = N[W.curId()], i = (W.cur()._combo0 || W.cur().combo).indexOf(a.name), d = L && L[i];   /* r3.832.0：用原本的段序對表（學了「連段延伸」會多一段，收招對不到 → 掉回舊刀光、傷害變 2 倍） */
        if (d && H.t <= 2) { a.ev0 = a.ev; a.ev = []; a.ei = 0; a.face0 = H.face; a.mvx = { def: d, mul: a.mult || 1, fin: false, hiden: false, hit: 0, rec: 1, lv: 1, norm: 1 }; } }
      return r; }; })();
}));

/* ■ 92_lab
 * 說明    : 招式試做室（依 MOVE_AUDIT v1.1 比例原則，一組一組先試做，確認後才正式改進遊戲）。
 *           ・選單→測試→開關→「招式試做」打開；畫面右側出現試做面板，可切「新版／舊版」對照、技能等級 1／3／5、放靶、逐招播放。
 *           ・關閉時完全不影響遊戲（所有改動只在試做開啟且裝備該武器時生效）。
 *           ・第一組：和弓。
 *             共通：箭改用素材並放大、飛行變慢（看得到箭飛過去）、拖尾只留短殘影；命中改金色穿刺光（不再白光）；
 *                   插在敵人身上的箭改用素材箭；拿掉普攻放箭時疊在弓上的氣焰；震屏上限：一般 1、秘傳／奧義 3；
 *                   畫面變暗與全畫面閃白只留給秘傳／奧義。
 *             招式／技能：速射兩箭間隔 0.15 秒；三連矢每箭 0.2 秒；壓弦拒進被擊退的敵人腳下拖塵；
 *                   追魂矢拿掉大團光球，改藍色鬼火拖尾；天弓改真的朝天射一箭＋落點預示圈；
 *                   移步回射改後跳（騰空）射擊；標位貫矢 Lv5 標記轉移（實作）；凝神追點弓上顯示剩餘追蹤箭數；
 *                   秘傳拿掉共用金色地面環，改弓弦金光起手。
 * 依賴    : 76_vfx、77_moves、78_mv_ranged、81_hiden、83_skills、85_normal、86_fx2、14_cheat（G.CHEAT.on.lab）。
 */
G.MOD(910, '92_lab', (function () {
  'use strict';
  const VX = G.VX, MV2 = G.MV2, W = G.WPN, H = G.H, SC = G.SC; if (!VX || !MV2 || !W) return;
  const HH = G.FN.hh, S = G.FN.depth, TAU = 6.2832, rnd = G.FN.rnd;
  const LAB = { neu: true, lv: 5, last: null };
  const labOn = () => true;   /* r3.49.0：正式開放 */
  const on = wid => labOn() && LAB.neu && W.curId() === (wid || W.curId()) && DONE.includes(W.curId());
  const DONE = ['yumi', 'teppo', 'katana', 'nodachi', 'naginata', 'yari'];
  const big = () => { const a = H.act; return !!(a && a.mvx && (a.mvx.hiden || (a.mvx.def && a.mvx.def.kind === 'ult'))); };
  const PAL = { yumi: { c: '255,214,140', c2: '255,244,214' }, teppo: { c: '255,160,70', c2: '255,226,170' }, katana: { c: '170,210,255', c2: '230,242,255' }, nodachi: { c: '255,185,100', c2: '255,232,185' }, naginata: { c: '150,235,205', c2: '225,255,245' }, yari: { c: '190,215,255', c2: '240,246,255' } };

  /* ---------- 素材上色（白色素材 × 武器色） ---------- */
  const TC = {}, REFY = 600;
  function tint(n, fi, col) { const key = n + '|' + fi + '|' + col; if (TC[key]) return TC[key];
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); const k0 = HH() * S(REFY);
    if (!VX.draw2(g, n, fi, 256, 256, 1, { sy0: REFY })) return null;
    g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgb(' + col + ')'; g.fillRect(0, 0, 512, 512);
    g.globalCompositeOperation = 'destination-in'; VX.draw2(g, n, fi, 256, 256, 1, { sy0: REFY });
    return (TC[key] = { c, k0 }); }
  function tspr(n, o) { const nf = VX.frames2(n); if (!nf) return; const life = o.life || 10;
    VX.custom((q, ctx) => { const fi = Math.min(nf - 1, Math.floor(q.t / life * nf)), T = tint(n, fi, o.col); if (!T) return; const s = S(o.y), sc = HH() * s * (o.k || 1) / T.k0, a = Math.min(1, (q.life - q.t) / 4);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * (o.a || 1); ctx.translate(o.x, o.y - (o.z || 0) * HH() * s); if (o.rot) ctx.rotate(o.rot); if (o.flip) ctx.scale(-1, 1);
      ctx.drawImage(T.c, -256 * sc, -256 * sc, 512 * sc, 512 * sc); ctx.restore(); }, life, 'o'); }

  /* ---------- 命中：武器色、輕停頓、少震屏 ---------- */
  const imp0 = VX.impact;
  VX.impact = function (e, lv, kind, ang, col) { const wid = W.curId(); if (!on() || !PAL[wid]) return imp0.apply(this, arguments);
    const P = PAL[wid], s = S(e.y), z = (e.ratio || 1) * 0.5, hv = lv === 'heavy' || lv === 'hiden';
    G.hitstop = Math.max(G.hitstop, lv === 'light' ? 0 : hv ? 2 : 1); e.flash = 2; e._vxf = G.playT;
    if (hv) SC.shake = Math.max(SC.shake || 0, lv === 'hiden' ? 2 : 1);
    const c = col && kind !== 'arrow' ? col : (col || P.c), f = H.face;
    if ((kind === 'cut' || kind === 'pierce' || kind === 'blunt') && /^(katana|nodachi|naginata|yari)$/.test(wid)) return imp0.call(this, e, lv, kind, ang, P.c);   /* 近戰：原本命中效果，只換武器色 */
    if (kind === 'cut') { tspr('fx_hit_cut', { x: e.x, y: e.y, z, k: lv === 'light' ? 0.55 : lv === 'hiden' ? 0.95 : hv ? 0.8 : 0.65, col: c, rot: rnd(-0.4, 0.4), flip: f < 0, life: 10 }); }
    else if (kind === 'blunt') { tspr('fx_hit_blunt', { x: e.x, y: e.y, z, k: hv ? 0.9 : 0.7, col: c, life: 12 }); }
    else tspr('fx_hit_pierce', { x: e.x, y: e.y, z, k: lv === 'light' ? 0.5 : lv === 'hiden' ? 0.9 : hv ? 0.7 : 0.6, col: c, flip: f < 0, life: 10 });
    VX.spark({ x: e.x, y: e.y, z: z * HH() * s, n: hv ? 4 : 2, ang: f > 0 ? 0 : Math.PI, spread: 0.6, spd: 4, col: P.c2 }); };

  /* ---------- 箭：素材、放大、變慢、短拖尾 ---------- */
  const shot0 = VX.shot;
  VX.shot = function (o) { if (on('yumi') && (o.k === 'arrow' || o.k === 'bigarrow') && !o.grav) { const f = o.home ? 0.8 : o.k === 'bigarrow' ? 0.55 : 0.45; /* 追蹤箭不放慢，免得繞圈像定格 */ o.vx *= f; o.vy *= f; o.trail = Math.min(o.trail || 3, 3); if (!o.col) o.col = PAL.yumi.c; } return shot0.apply(this, arguments); };
  const ar0 = VX.arrow2;
  VX.arrow2 = function (ctx, L, col, bg) { if (!on('yumi')) return ar0.call(this, ctx, L, col, bg);   // 素材箭 67×4 太細：拉長＋加粗＋淡金光暈，遠景也看得到
    const L2 = L * (bg ? 1.3 : 1.6); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(-L2, 0, 0, 0); g.addColorStop(0, 'rgba(' + (col || Y) + ',0)'); g.addColorStop(1, 'rgba(' + (col || Y) + ',.35)');
    ctx.fillStyle = g; ctx.fillRect(-L2, -L2 * 0.05, L2, L2 * 0.1); ctx.restore(); ctx.save(); ctx.scale(1, 1.8); const r = ar0.call(this, ctx, L2, col, bg); ctx.restore(); return r; };
  /* 插在敵人身上的箭：素材箭（箭尖沒入身體），停 0.6 秒後淡出 */
  function stuckDraw(o, ctx) { const e = o.e; if (!e || e.st === 'dead' || e.alpha <= 0) { o.t = o.life; return; } const s = S(e.y), L = HH() * s * (o.big ? 0.6 : 0.42) * 1.3;
    ctx.save(); ctx.globalAlpha = Math.min(1, (o.life - o.t) / 10); ctx.translate(e.x + o.ox, e.y - o.oz); ctx.rotate(o.ang + Math.sin(o.t * 0.6) * 0.04 * Math.max(0, 1 - o.t / 10)); ctx.translate(L * 0.3, 0);
    ctx.beginPath(); ctx.rect(-L * 1.2, -L, L * 0.9, L * 2); ctx.clip(); ctx.scale(1, 1.8); ar0.call(VX, ctx, L * 1.2, o.col || '', o.big); ctx.restore(); }
  /* ---------- 震屏／變暗／閃白上限 ---------- */
  const dim0 = VX.dim, fl0 = VX.flash;
  VX.dim = function () { if (on() && !big()) return; return dim0.apply(this, arguments); };
  VX.flash = function () { if (on() && !big()) return; return fl0.apply(this, arguments); };
  const fs0 = G.fxStep; G.fxStep = function () { fs0.apply(this, arguments); if (!on()) return;
    SC.shake = Math.min(SC.shake || 0, big() ? 3 : 1);
    for (const o of VX.L) if (o.k === 'stuck') { if (o.big) { o.t = o.life; continue; } const e = o.e, lim = HH() * S(e.y) * 0.12 * (e.ratio || 1); o.ox = Math.max(-lim, Math.min(lim, o.ox)); o.k = 'fn'; o.draw = stuckDraw; o.life = 36; o.l = 'o'; } };   // 重箭貫穿不插身；插身位置限制在身體範圍
  /* 後跳：主角畫高 */
  const dh0 = G.drawHero; G.drawHero = function () { if (!LAB.jz) return dh0.apply(this, arguments); const c = G.ctx; c.save(); c.translate(0, -LAB.jz); try { return dh0.apply(this, arguments); } finally { c.restore(); } };

  /* ================= 和弓 ================= */
  const Y = PAL.yumi.c, Y2 = PAL.yumi.c2, TK = 1000 / 60, AN = G.ANIM;
  /* 放箭時機：對齊人物動畫「放弦」那一格（動畫第 4 格；整段動畫會依招式長度 T 等比縮放） */
  const cum = (r, n) => { let s = 0; for (let i = 0; i < Math.min(n, r.f.length); i++) s += r.f[i][6]; return s; };
  const REL = c => { const a = c.a, r = a.r; if (!r || !r.f || r.f.length < 4) return Math.round(a.T * 0.55); if (a._comp) return a._comp.rel[0]; return Math.max(2, Math.round(a.T * cum(r, 3) / AN.dur(r))); };
  /* 弓弦微光：小、短，不再是一團光 */
  const string = (c, life) => { const mz = W.muzzle && W.muzzle(); const x = mz ? mz[0] : c.x + c.f * 0.42 * c.hh, y = mz ? mz[1] : c.y - 0.64 * c.hh, n = life || 6;
    VX.custom((o, ctx) => { const s = S(c.y), a = 1 - o.t / o.life; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, 5 * s); g.addColorStop(0, 'rgba(' + Y2 + ',' + 0.7 * a + ')'); g.addColorStop(1, 'rgba(' + Y + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 5 * s, 0, TAU); ctx.fill(); ctx.restore(); }, n, 'o'); };
  const arw = (c, o) => c.shoot(o.k || 'arrow', Object.assign({ spd: 0.42, range: 9, lv: 'mid', col: Y, from: c.a.r && !(W.muzzle && W.muzzle()) ? [0.42, 0.64] : undefined }, o));
  const dust = e => { let n = 0; VX.custom(() => { if (++n % 3 === 0 && e.st !== 'dead') VX.smoke({ x: e.x, y: e.y, z: 2, n: 1, r: 0.1, life: 20, a: 0.3, col: '170,155,135' }); }, 14, 'o'); };
  const near = (c, r) => MV2.near(c, r);
  /* --- 普攻（放箭時機沿用原本動畫事件） --- */
  const at = (c, j) => { const e = c.a.ev0 && c.a.ev0[j || 0]; return e ? e.at : 8; }, dm = (c, j) => { const e = c.a.ev0 && c.a.ev0[j || 0]; return e ? (e.m || 1) : 1; };
  const NY = [
    { run(c, t) { if (t === at(c)) { string(c); arw(c, { m: dm(c), spd: 0.45, range: 9 }); } } },
    { run(c, t) { if (t === at(c)) { string(c); arw(c, { m: dm(c), spd: 0.45, range: 9, ang: -0.03 }); } } },
    { run(c, t) { if (t === at(c)) { string(c, 8); arw(c, { k: 'bigarrow', m: dm(c), spd: 0.6, range: 11, pierce: 3, lv: 'heavy', kb: 0.8 }); c.move(-0.04, 0); } } }];
  /* --- 招式（12）：全部在放弦格出箭；位移量縮小 --- */
  const MY = {
    moving_shot: { run(c, t) { const R = REL(c); if (t <= R) c.move(0, (G.IN.my || 0.6) * 0.04); if (t === 3) c.ghost(8); if (t === R) { string(c); arw(c, { m: 1.0 }); } } },
    quick_shot: { run(c, t) { const R = REL(c); if (t === R || t === R + 6) { string(c); arw(c, { m: 0.7, ang: t === R ? -0.02 : 0.02 }); } } },
    covered_step: { run(c, t) { if (t === 1) c.a.mvx.hit = 1; if (t <= 12) c.move(-0.06, 0); if (t === 4 || t === 9) c.ghost(8); } },
    follow_shot: { run(c, t) { if (t === REL(c)) { string(c); arw(c, { m: 1.25, col: '150,200,255', home: near(c, 9), turn: 0.12, trail: 3 }); } } },
    fan_release: { run(c, t) { if (t === REL(c)) { string(c); for (let i = -1; i <= 1; i++) arw(c, { m: 0.75, ang: i * 0.2 }); } } },
    spread_shot: { run(c, t) { if (t === REL(c)) { string(c); for (let i = -2; i <= 2; i++) arw(c, { m: 0.5, ang: i * 0.18, range: 4, spd: 0.5 }); } } },
    piercing_shot: { run(c, t) { if (t === REL(c)) { string(c, 8); arw(c, { k: 'bigarrow', m: 1.6, pierce: 6, range: 11, spd: 0.55, def: 15, lv: 'mid' }); } } },
    full_aim: { run(c, t) { const R = REL(c); if (t > 2 && t < R && t % 5 === 0) string(c, 6); if (t === R) { arw(c, { k: 'bigarrow', m: 2.4, pierce: 3, range: 12, spd: 0.7, lv: 'heavy' }); c.move(-0.1, 0); } } },
    denial_shot: { run(c, t) { if (t === REL(c)) { string(c); arw(c, { m: 1.0, kb: 2.4, lv: 'mid', onHit: e => dust(e) }); } } },
    lower_retreat: { run(c, t) { const R = REL(c); if (t === 1) c.a.mvx.hit = 1; if (t <= 12) c.move(-0.05, 0);   // 低退：蹲低後撤，貼地平射敵人腳下（中箭緩速）
        if (t === R) { string(c); arw(c, { m: 1.0, from: [0.45, 0.28], onHit: e => { e.db = e.db || {}; e.db.slow = 40; e.db.slowT = 120; dust(e); } }); } } } };
  /* --- 技能 --- */
  const LVc = G.FN.moveLv;
  const UY = {
    skill_sanrenya: { T: 40, run(c, t) { const lv = LVc(c), n = 3 + (lv >= 3 ? 2 : 0), R = REL(c), g = n > 3 ? 3 : 5;
        for (let i = 0; i < n; i++) if (t === R + i * g) { const last = lv >= 5 && i === n - 1; string(c, 4); arw(c, { m: 0.8, ang: (i - (n - 1) / 2) * 0.015, pierce: last ? 9 : 1, k: last ? 'bigarrow' : 'arrow', lv: last ? 'heavy' : 'mid' }); } } },
    skill_tenkyu: { T: 140, run(c, t) { const lv = LVc(c), m = c.a.mvx, dur = lv >= 3 ? 180 : 120; if (t === 1) c.a.T = 24 + dur; const R = Math.min(REL(c), 14);
        if (t === R) { string(c); const e = near(c, 9); m.p = e ? [e.x, e.y] : [c.x + c.f * 3 * c.hh, c.y]; const mz = W.muzzle && W.muzzle(), x0 = mz ? mz[0] : c.x + c.f * 0.4 * c.hh, y0 = mz ? mz[1] : c.y - 0.64 * c.hh, f = c.f;
          VX.custom((o, ctx) => { const k = HH() * S(c.y); ctx.save(); ctx.translate(x0 + f * o.t * 0.02 * k, y0 - o.t * 0.5 * k); ctx.rotate(-Math.PI / 2 + f * 0.12); ctx.globalAlpha = Math.min(1, (o.life - o.t) / 4); ctx.scale(1, 1.8); ar0.call(VX, ctx, k * 0.6, Y, false); ctx.restore(); }, 12, 'o'); }
        if (t === R + 10) { const P = m.p; VX.custom((o, ctx) => { const p = lv >= 5 ? m.p : P, s = S(p[1]), k = HH() * s, a = Math.min(1, o.t / 10, (o.life - o.t) / 12); ctx.save(); ctx.strokeStyle = 'rgba(' + Y + ',' + 0.45 * a + ')'; ctx.lineWidth = 1.5 * s; ctx.setLineDash([5 * s, 4 * s]); ctx.beginPath(); ctx.ellipse(p[0], p[1], 1.35 * k, 0.5 * k, 0, 0, TAU); ctx.stroke(); ctx.restore(); }, dur + 6, 'g'); }
        if (t >= R + 14 && t < R + 14 + dur && (t - R) % 15 === 0) { if (lv >= 5) { const e = near(c, 9); if (e) m.p = [e.x, e.y]; } const [px, py] = m.p, a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 1.3 * c.hh, x = px + Math.cos(a) * r, y = py + Math.sin(a) * r * 0.4; MV2.fallArrow(c, x, y, { col: Y, h: rnd(4, 5.5), dx: -c.f * rnd(0.3, 0.7), life: 12, r: 0.7, m: 0.6 }); } } },
    skill_tsuikon: { T: 32, run(c, t) { const lv = LVc(c); if (t === REL(c)) { string(c); const e = near(c, 10), p = arw(c, { m: 1.6, col: '150,195,255', home: e, turn: 0.16, trail: 2, lv: 'mid', onHit: q => { if (lv >= 5) { q.db = q.db || {}; q.db.mark = 20; q.db.markT = 300; } } });
          VX.custom((o, ctx) => { if (p.dead) { o.t = o.life; return; } const s = S(p.y), d = Math.sign(p.vx) || 1; ctx.save(); ctx.globalCompositeOperation = 'lighter';   // 細藍鬼火：箭尾 2 顆小火點
            for (let i = 0; i < 2; i++) { const x = p.x - d * (i * 6 + 10) * s, y = p.y - p.z + Math.sin(o.t * 0.7 + i * 2) * 2 * s; ctx.fillStyle = 'rgba(160,205,255,' + (0.5 - i * 0.2) + ')'; ctx.beginPath(); ctx.arc(x, y, (2.2 - i * 0.7) * s, 0, TAU); ctx.fill(); } ctx.restore(); }, 80, 'o'); } } },
    special_backshot: { T: 36, run(c, t) { const lv = LVc(c), D = lv >= 3 ? 1.1 : 0.8, R = REL(c);   // 後跳：0.8H（Lv3 1.1H），跳高 0.3H
        if (t <= 16) { c.move(-D / 16, 0); H.hop = Math.sin(t / 16 * Math.PI) * 0.3 * HH() * S(H.y); } if (t === 17) H.hop = 0; if (lv >= 5 && t < 16) c.inv(4); if (lv >= 5 && (t === 5 || t === 11)) c.ghost(8);
        if (t === R || t === R + 6) { string(c); arw(c, { m: 1.0, ang: t === R ? 0.02 : -0.02 }); } } },
    special_fan: { T: 32, run(c, t) { const lv = LVc(c), n = 5 + (lv >= 3 ? 2 : 0); if (t === REL(c)) { string(c, 8); for (let i = 0; i < n; i++) arw(c, { m: 0.7, ang: (i - (n - 1) / 2) * (0.9 / (n - 1)), kb: lv >= 5 ? 0.8 : 0, onHit: lv >= 5 ? dust : undefined }); } } },
    special_marked: { T: 32, run(c, t) { const lv = LVc(c); if (t === 4) { let e = near(c, 10); if (!e) return; c.a.mvx.e = e; const pct = lv >= 3 ? 25 : 15; c.a.mvx.hit = 1;
          const put = q => { q.db = q.db || {}; q.db.mark = pct; q.db.markT = 300; }; put(e); let left = 300;
          VX.custom((o, ctx) => { left--; if (e.st === 'dead' || e.hp <= 0) { const n2 = lv >= 5 && G.E.filter(q => q.st !== 'dead' && q.hp > 0 && q !== e).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0]; if (n2) { put(n2); n2.db.markT = left; e = n2; } else { o.t = o.life; return; } }
            const s = S(e.y), k = HH() * s, y = e.y - k * (e.ratio || 1) * 1.15, a = Math.min(1, o.t / 6); ctx.save(); ctx.translate(e.x, y); ctx.rotate(o.t * 0.04); ctx.strokeStyle = 'rgba(255,110,90,' + 0.85 * a + ')'; ctx.lineWidth = 1.6 * s;
            ctx.beginPath(); ctx.arc(0, 0, k * 0.12, 0, TAU); ctx.stroke(); for (let i = 0; i < 4; i++) { ctx.rotate(1.5708); ctx.beginPath(); ctx.moveTo(k * 0.08, 0); ctx.lineTo(k * 0.18, 0); ctx.stroke(); } ctx.restore(); }, 300, 'o'); }
        if (t === REL(c) && c.a.mvx.e) { string(c); arw(c, { m: 1.0, home: c.a.mvx.e, turn: 0.2 }); } } },
    special_tracking: { T: 30, run(c, t) { const lv = LVc(c); if (t === 2) { c.a.mvx.hit = 1; G.BUFF.add('home', lv >= 3 ? 5 : 3, 600); string(c, 12); } } } };
  /* 凝神追點：弓旁顯示剩餘追蹤箭（小藍點） */
  (function hud() { const draw0 = G.drawHero; G.drawHero = function () { const r = draw0.apply(this, arguments); if (!on('yumi')) return r; const n = G.BUFF.get ? G.BUFF.get('home') : 0; if (n > 0) { const c = G.ctx, s = S(H.y), k = HH() * s, x = H.x + H.face * 0.3 * k, y = H.y - 0.9 * k;
      c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const a = G.t * 0.05 + i * TAU / n; c.fillStyle = 'rgba(150,200,255,.75)'; c.beginPath(); c.arc(x + Math.cos(a) * 0.14 * k, y + Math.sin(a) * 0.06 * k, 1.6 * s, 0, TAU); c.fill(); } c.restore(); } return r; }; })();

  /* --- 秘傳：照口訣把三段招式的人物動畫串成一段，每段在自己的放弦格出箭；一段一個重點，不堆特效 --- */
  function comp(seq) { const u = W.unit(), A = u && u.act; if (!A) return null; const MAP = { quick_shot: 'moving_shot', fan_release: 'special_fan', spread_shot: 'special_fan', follow_shot: 'piercing_shot', mark_aim: 'special_marked', full_aim: 'piercing_shot', steady_focus: 'special_tracking', lower_retreat: 'covered_step', back_turn: 'side_path', falling_ridge: 'planted_break' };
    const f = [], rel = [], st = [], nm = [], seg = [], SP = 0.8; let ms = 0;   // 串接後整體加速 20%，不拖沓
    for (const n of seq) { const k = A[n] ? n : A[MAP[n]] ? MAP[n] : 'normal_1', r = A[k]; nm.push(k); seg.push(r); st.push(Math.round(ms * SP / TK)); rel.push(Math.round((ms + cum(r, 3)) * SP / TK)); for (const q of r.f) f.push(q); ms += AN.dur(r); }
    const T = Math.round(ms * SP / TK) + 8, q = T * TK / ms / SP; return { r: { f, loop: false }, rel: rel.map(v => Math.round(v * q)), st: st.map(v => Math.round(v * q)), nm, seg, T }; }
  /* 串接動畫時：人物比例、弓手錨點都依「目前這一段」原本的動作計算（修正放秘傳時人物縮小） */
  const segOf = (a, t) => { const C = a._comp; let i = 0; while (i < C.st.length - 1 && t >= C.st[i + 1]) i++; return i; };
  const mz0 = W.muzzle; W.muzzle = function () { const a = H.act; if (!a || !a._comp) return mz0.apply(this, arguments); const C = a._comp, i = segOf(a, H.t), r0 = a.r, n0 = a.name; a.r = C.seg[i]; a.name = C.nm[i];
    const fr = G.heroFrame(), j = C.r.f.indexOf(fr); let off = 0; for (let k = 0; k < i; k++) off += C.seg[k].f.length; const keep = G.heroFrame; G.heroFrame = () => C.seg[i].f[Math.max(0, Math.min(C.seg[i].f.length - 1, j - off))];
    try { return mz0.apply(this, arguments); } finally { G.heroFrame = keep; a.r = r0; a.name = n0; } };
  const ak0 = W.actK; W.actK = function (n) { const a = H.act; if (a && a._comp && n === a.name) return ak0.call(this, a._comp.nm[segOf(a, H.t)]); return ak0.apply(this, arguments); };
  /* 素材小工具 */
  const feathers = (x, y, n, sp) => { for (let i = 0; i < n; i++) { let px = x + rnd(-0.3, 0.3) * HH() * S(y), pz = rnd(0.5, 1.0), vx = rnd(-0.6, 0.6) * (sp || 1), rot = rnd(0, TAU), vr = rnd(-0.06, 0.06);
      VX.custom((o, ctx) => { const s = S(y), k = HH() * s; px += vx * s; pz = Math.max(0.05, pz - 0.012); rot += vr; VX.draw2(ctx, 'obj_feather_white', 0, px, y - pz * k + Math.sin(o.t * 0.12 + i) * 3 * s, 1.1, { rot, a: Math.min(1, (o.life - o.t) / 12) }); }, rnd(36, 52), 'o'); } };
  const upArrow = c => { const mz = W.muzzle && W.muzzle(), x0 = mz ? mz[0] : c.x + c.f * 0.4 * c.hh, y0 = mz ? mz[1] : c.y - 0.64 * c.hh, f = c.f;
    VX.custom((o, ctx) => { const k = HH() * S(c.y); ctx.save(); ctx.translate(x0 + f * o.t * 0.03 * k, y0 - o.t * 0.55 * k); ctx.rotate(-Math.PI / 2 + f * 0.15); ctx.globalAlpha = Math.min(1, (o.life - o.t) / 4); ctx.scale(1, 1.8); ar0.call(VX, ctx, k * 0.6, Y, false); ctx.restore(); }, 12, 'o'); };
  const lockOn = (e, life) => VX.s2('fx_mark', { fx: () => [e.x, e.y], z: (e.ratio || 1) * 0.55, k: 0.42 * Math.min(1.6, e.ratio || 1), life: 8, hold: life, add: 1, a: 0.9 });
  const near3 = (c, n) => G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !e.bb && Math.hypot(e.x - c.x, (e.y - c.y) * 1.6) < 9 * c.hh).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y)).slice(0, n);
  /* fx_common 素材（月牙）旋轉繪製 */
  const drawFC = (ctx, n, fi, x, y, w, rot, a, flip) => { const u = AN.get('fx_common'); if (!u || !u.fx || !u.fx[n]) return; const r = u.fx[n], fr = r.f[Math.min(r.f.length - 1, fi)], k = HH() * S(y), sc = w * k / fr[2];
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.rotate(rot); AN.draw(u, fr, 0, 0, sc, !!flip, a); ctx.restore(); };
  /* 羽毛飛刃（素材羽毛當投射物）：沿弧線飛向目標，命中造成傷害 */
  /* 旋轉月牙：在命中點旋轉，再依序彈向附近敵人 */
  function crescent(c, e, n) { const seen = [e]; let cur = e, x = e.x, y = e.y, z = (e.ratio || 1) * 0.55, tx = x, ty = y, mv = 0, hopT = 0, left = n, sp = 0;
    VX.custom((q, ctx) => { sp += 0.45; drawFC(ctx, 'skill_wind_blade_a', Math.floor(q.t / 3) % 4, x, y - z * HH() * S(y), 0.9, sp, Math.min(1, (q.life - q.t) / 8) * 0.95, c.f < 0); }, 26 + n * 14, 'o',
      { step: (q, tt) => { if (tt === 2) { G.damageOni(cur, 0.7 * c.mul, false, false); VX.impact(cur, 'mid', 'cut', undefined, '200,220,255'); c.a.mvx.hit = 1; }
          if (mv > 0) { x += (tx - x) / mv; y += (ty - y) / mv; mv--; if (mv === 0 && cur.st !== 'dead') { G.damageOni(cur, 0.7 * c.mul, false, false); VX.impact(cur, 'mid', 'cut', undefined, '200,220,255'); } return; }
          if (++hopT >= 12 && left > 0) { hopT = 0; const nx = G.E.filter(q2 => q2.st !== 'dead' && q2.hp > 0 && !seen.includes(q2) && Math.hypot(q2.x - x, (q2.y - y) * 1.6) < 3.2 * HH() * S(y)).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
            if (!nx) { left = 0; q.life = Math.min(q.life, q.t + 10); return; } seen.push(nx); cur = nx; tx = nx.x; ty = nx.y; mv = 8; left--; } } }); }
  /* 飄落羽毛（素材）：從上方左右擺盪落下 */
  const featherFall = (x, y) => { const z0 = rnd(1.4, 2.3), ph = rnd(0, TAU), sp = rnd(0.018, 0.026), big = rnd(1.1, 1.6); let z = z0;
    VX.custom((o, ctx) => { const s = S(y), k = HH() * s; z = Math.max(0, z - sp); const sw = Math.sin(o.t * 0.08 + ph), a = Math.min(1, o.t / 8, (o.life - o.t) / 14);
      VX.draw2(ctx, 'obj_feather_white', 0, x + sw * 0.25 * k, y - z * k, big, { rot: 0.5 + sw * 0.45, a: a * 0.95 }); }, Math.round(z0 / 0.022) + 10, 'o'); };
  /* 細白光斬擊：細線穿過敵人身上，快閃 */
  const whiteCut = e => { const an = rnd(-1.2, 1.2), s0 = S(e.y), L = HH() * s0 * 1.1 * Math.min(1.6, e.ratio || 1), cx = e.x + rnd(-0.1, 0.1) * HH() * s0, cy = e.y - (e.ratio || 1) * rnd(0.35, 0.75) * HH() * s0;
    VX.custom((o, ctx) => { const a = 1 - o.t / o.life, s = S(e.y), w = 1.6 * s; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(cx, cy); ctx.rotate(an);
      const g = ctx.createLinearGradient(-L / 2, 0, L / 2, 0); g.addColorStop(0, 'rgba(255,250,235,0)'); g.addColorStop(0.5, 'rgba(255,252,245,' + a + ')'); g.addColorStop(1, 'rgba(255,250,235,0)'); ctx.fillStyle = g; ctx.fillRect(-L / 2, -w / 2, L, w); ctx.restore(); }, 8, 'o'); };
  const HY = {
    /* 流星群：朝天連射 → 箭雨落下，每支落地小爆炸 → 收尾一記火焰爆炸，地面燃燒 */
    m_ryusei: ['quick_shot', 'fan_release', 'full_aim', (c, t, C) => { const [r1, r2, r3] = C.rel, m = c.a.mvx, k = c.hh;
      if (t === 2) { const e = near(c, 9); m.p = e ? [e.x, e.y] : [c.x + c.f * 3 * k, c.y]; }
      if (t === r1 || t === r1 + 5 || t === r2 || t === r3) { string(c); upArrow(c); }
      if (t > r1 + 10 && t < r3 + 6 && t % 4 === 0) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 1.4 * k, x = m.p[0] + Math.cos(a) * r, y = m.p[1] + Math.sin(a) * r * 0.4;
        MV2.fallArrow(c, x, y, { col: '255,170,90', h: rnd(4, 5.5), dx: -c.f * rnd(0.3, 0.6), life: 10, r: 0.6, m: 0.25, on: (x2, y2) => VX.s2('fx_blast', { x: x2, y: y2, k: 0.4, life: 18 }) }); }
      if (t === r3) c.later(14, () => { const [px, py] = m.p; VX.s2('fx_blast', { x: px, y: py, k: 1.1, life: 26 }); VX.burn2({ x: px, y: py, r: 1.1, life: 90 }); SC.shake = Math.max(SC.shake || 0, 2);
        c.hit({ shape: 'circle', x: px, y: py, r: 1.6, m: 1.4, lv: 'hiden', kind: 'blunt', col: '255,170,90' });
        VX.custom(() => {}, 90, 'g', { step: (q, tt) => { if (tt % 20 === 10) c.hit({ shape: 'circle', x: px, y: py, r: 1.2, m: 0.2, lv: 'light', kind: 'blunt', col: '255,150,80' }); } }); }); }],
    /* 天羽羽矢：準星鎖 3 隻 → 朝天一箭，敵群上空飄落大量羽毛 → 細白光多段斬擊被鎖定者 */
    m_amenoha: ['mark_aim', 'follow_shot', 'piercing_shot', (c, t, C) => { const [r1, r2, r3] = C.rel, m = c.a.mvx, k = c.hh;
      if (t === r1) { m.es = near3(c, 3); m.es.forEach(e => { e.db = e.db || {}; e.db.mark = 20; e.db.markT = 300; lockOn(e, r3 + 40 - r1); }); }
      if (t === r2) { string(c); upArrow(c); const es = m.es && m.es.length ? m.es : null, cx = es ? es.reduce((a, e) => a + e.x, 0) / es.length : c.x + c.f * 3 * k, cy = es ? es.reduce((a, e) => a + e.y, 0) / es.length : c.y;
        for (let i = 0; i < 26; i++) c.later(6 + i * 2, () => featherFall(cx + rnd(-1.6, 1.6) * k, cy + rnd(-0.5, 0.5) * k)); }
      if (t === r3 && m.es) { string(c, 8); m.es.forEach((e, j) => { for (let i = 0; i < 5; i++) c.later(j * 2 + i * 5, () => { if (e.st === 'dead' || e.hp <= 0) return; whiteCut(e); G.damageOni(e, 0.35 * c.mul, i === 4, false); VX.impact(e, i === 4 ? 'heavy' : 'light', 'arrow', undefined, '255,250,240'); m.hit = 1; }); }); } }],
    /* 千羽：側步一箭 → 兩波九箭扇射、羽毛飄落 → 中箭者身上依序亮起光點追加傷害 */
    m_senba: ['moving_shot', 'spread_shot', 'fan_release', (c, t, C) => { const [r1, r2, r3] = C.rel, m = c.a.mvx, hitE = m.he = m.he || new Set(), on = e => hitE.add(e);
      if (t < r1) c.move(0, 0.025);
      if (t === r1) { string(c); arw(c, { m: 0.5, onHit: on }); }
      if (t === r2 || t === r3) { string(c); feathers(c.x + c.f * 0.4 * c.hh, c.y, 5, 0.8); for (let i = -4; i <= 4; i++) arw(c, { m: 0.28, ang: i * 0.11, range: t === r2 ? 6 : 9, onHit: on }); }
      if (t === r3 + 18) [...hitE].forEach((e, i) => c.later(i * 4, () => { if (e.st === 'dead') return; tspr('fx_hit_pierce', { x: e.x, y: e.y, z: (e.ratio || 1) * 0.5, k: 0.7, col: Y2, life: 12 }); G.damageOni(e, 0.6 * c.mul, false, false); m.hit = 1; })); }],
    /* 破魔矢：拉滿朝天射一箭 → 箭從天落在敵群 → 地面展開神社法陣，持續淨化傷害 */
    m_hamaya: ['steady_focus', 'full_aim', 'piercing_shot', (c, t, C) => { const [, , r3] = C.rel, m = c.a.mvx, k = c.hh;
      if (t === 2) { const e = near(c, 9); m.p = e ? [e.x, e.y] : [c.x + c.f * 3 * k, c.y]; }
      if (t > C.st[1] && t < r3 && t % 6 === 0) string(c, 6);
      if (t === r3) { string(c, 8); upArrow(c); c.later(12, () => { const [px, py] = m.p; VX.custom((o, ctx) => { const s = S(py), kk = HH() * s, u = o.t / o.life, pz = (1 - u) * 6 * kk; ctx.save(); ctx.translate(px, py - pz); ctx.rotate(Math.PI / 2); ctx.scale(1, 1.8); ar0.call(VX, ctx, kk * 0.75, '255,250,240', true); ctx.restore(); }, 8, 'o'); });
        c.later(20, () => { const [px, py] = m.p; VX.s2('fx_pillar', { x: px, y: py, k: 0.8, life: 12, add: 1, a: 0.9 }); SC.shake = Math.max(SC.shake || 0, 2);
        VX.custom((o, ctx) => { const a = Math.min(1, o.t / 6, (o.life - o.t) / 14) * (0.85 + 0.15 * Math.sin(o.t * 0.15)); VX.draw2(ctx, 'fx_sigil_shrine', 0, px, py, 1.15, { sy: 0.4, a }); VX.draw2(ctx, 'fx_sigil_shrine', 0, px, py, 1.15, { sy: 0.4, a: a * 0.35, add: 1 }); }, 130, 'g',
          { step: (o, tt) => { if (tt % 22 === 4) c.hit({ shape: 'circle', x: px, y: py, r: 1.5, m: 0.6, lv: 'mid', kind: 'arrow', def: 30, col: '255,250,236' }); } }); }); } }],
    /* 月影：後滑留殘影 → 射出一箭 → 中箭處出現旋轉月牙，接著彈向附近敵人（最多 3 次） */
    m_tsukikage: ['covered_step', 'lower_retreat', 'follow_shot', (c, t, C) => { const [, , r3] = C.rel;
      if (t < 14) { c.move(-0.04, 0); if (t === 4 || t === 9) c.ghost(10); }
      if (t === r3) { string(c); arw(c, { m: 1.0, col: '190,215,255', home: near(c, 9), turn: 0.2, onHit: e => crescent(c, e, 3) }); } }] };
  const HD0 = {};
  function hiden(want, wid, HM) { for (const h of MV2.HD[wid] || []) { const d = HM[h.id]; if (!d) continue; if (!HD0[h.id]) HD0[h.id] = { run: h.run, T: h.T };
      if (!want) { h.run = HD0[h.id].run; h.T = HD0[h.id].T; continue; }
      const C = comp(d.slice(0, 3)); if (!C) continue; h.T = C.T;
      h.run = function (c, t) { if (t === 1) { c.a.r = C.r; c.a.T = C.T; c.a._comp = C; H.inv = Math.max(H.inv, C.T + 6); VX.dim(C.T, 0.2); } d[3](c, t, C); }; } }

  /* ================= 鐵砲 ================= */
  const TO = PAL.teppo.c, TO2 = PAL.teppo.c2;
  const FT = (c, i) => { const r = c.a.r; if (!r || !r.f || r.f.length <= i) return Math.round(c.a.T * 0.5); return Math.max(2, Math.round(c.a.T * cum(r, i) / AN.dur(r))); };
  /* 子彈：拿掉白色光球，改一閃而過的短曳光（子彈不放慢） */
  const tshot0 = VX.shot;
  VX.shot = function (o) { if (on('teppo') && (o.k === 'bullet' || o.k === 'pellet')) { const pel = o.k === 'pellet', p = tshot0.call(this, Object.assign({}, o, { k: pel ? 'tp' : 'tb' }));
      VX.custom((q, ctx) => { if (p.dead) { q.t = q.life; return; } if (p.gdA) return; const s = S(p.y), k = HH() * s, d = Math.atan2(p.vy * 0.6, p.vx), L = (pel ? 0.35 : 0.8) * k, x = p.x, y = p.y - p.z; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.rotate(d);
        const g = ctx.createLinearGradient(-L, 0, 0, 0); g.addColorStop(0, 'rgba(' + TO + ',0)'); g.addColorStop(0.75, 'rgba(' + TO + ',.7)'); g.addColorStop(1, 'rgba(' + TO2 + ',1)'); ctx.fillStyle = g; ctx.fillRect(-L, -1.2 * s, L, 2.4 * s); ctx.restore(); }, 120, 'o');
      return p; } return tshot0.apply(this, arguments); };
  const smoke = (c, big) => { const mz = W.muzzle && W.muzzle(), x = mz ? mz[0] : c.x + c.f * 0.95 * c.hh, z = mz ? (c.y - mz[1]) / c.hh : 0.62; VX.s2('fx_smoke', { x: x + c.f * 0.15 * c.hh, y: c.y, z, k: big ? 0.55 : 0.38, life: 36, a: 0.45, flip: c.f < 0 }); };
  const casing = c => VX.shard({ x: c.x + c.f * 0.35 * c.hh, y: c.y, z: 0.62, n: 1, col: '230,190,90', life: 26 });
  const fire = (c, o, big) => { c.muzzle(!!big, o.ang); smoke(c, big); casing(c); if (big) SC.shake = Math.max(SC.shake || 0, 1); const L = H.loaded > 0 && !o.noLoad; if (L) { H.loaded--; o.m = (o.m || 1) * 1.4; } return c.shoot(o.k || 'bullet', Object.assign({ spd: 0.6, range: 8, lv: 'mid' }, o)); };
  const pellets = (c, n, sp, o) => { c.muzzle(true, 0); smoke(c, true); casing(c); for (let i = 0; i < n; i++) c.shoot('pellet', Object.assign({ ang: (i - (n - 1) / 2) * (sp / Math.max(1, n - 1)), spd: 0.5, range: 3.5, kb: 0.6 }, o)); };
  const recoil = (c, t, t0, d) => { if (t > t0 && t <= t0 + 4) c.move(-(d || 0.03), 0); };
  /* 燃燒地面一列（取代手畫火線） */
  const fireRow = (c, len, life, m) => { const x0 = c.x + c.f * 0.5 * c.hh, y0 = c.y, f = c.f; for (let i = 0; i < 4; i++) c.later(i * 3, () => VX.burn2({ x: x0 + f * (i + 0.5) / 4 * len * c.hh, y: y0, r: 0.45, life }));
    VX.custom(() => {}, life, 'g', { step: (o, tt) => { if (tt % 20 === 10) c.hit({ shape: 'line', x: x0, y: y0, len, w: 0.3, m, lv: 'light', kind: 'shot', col: TO }); } }); };
  /* --- 普攻 --- */
  const NT = [
    { run(c, t) { const f = at(c); if (t === f) fire(c, { m: dm(c), spd: 0.75, range: 8, kb: 0.3 }); recoil(c, t, f, 0.02); } },
    { run(c, t) { const f = at(c); if (t === f) { pellets(c, 5, 0.8, { m: dm(c) * 0.32, spd: 0.55, range: 3.4, kb: 0.6, lv: 'heavy' }); SC.shake = Math.max(SC.shake || 0, 1); } recoil(c, t, f, 0.05); } }];
  /* --- 招式（12）：全部在擊發格開槍、位移縮小 --- */
  const MT = {
    retreat_shot: { run(c, t) { const R = REL(c); if (t <= 10) c.move(-0.08, 0); if (t === 3) c.ghost(8); if (t === R) fire(c, { m: 1.1 }); } },
    point_shot: { run(c, t) { if (t === REL(c)) fire(c, { m: 1.0, spd: 0.7 }); } },
    aim_shift: { run(c, t) { const R = REL(c); if (t === 1) G.BUFF.add('nextCrit', 100, 300); if (t <= R) c.move(0, (G.IN.my || 0.6) * 0.03); if (t === R) fire(c, { m: 0.6 }); } },
    pressure_shot: { run(c, t) { const R = REL(c); if (t === R - 6 || t === R || t === R + 6) fire(c, { m: 0.62, ang: rnd(-0.03, 0.03) }); } },
    focused_shot: { run(c, t) { const R = REL(c); if (t === R) fire(c, { m: 1.45, spd: 0.8, crit: Math.random() < 0.5 }, true); recoil(c, t, R); } },
    close_scatter: { run(c, t) { const R = REL(c); if (t === R) { pellets(c, 7, 1.0, { m: 0.42, spd: 0.5, range: 3, kb: 0.8 }); SC.shake = Math.max(SC.shake || 0, 1); } recoil(c, t, R, 0.05); } },
    ramrod_load: { run(c, t) { const R = REL(c); if (t === 2) c.a.mvx.hit = 1; if (t === R) { H.loaded = 2; const mz = W.muzzle && W.muzzle(), x = mz ? mz[0] : c.x + c.f * 0.7 * c.hh, z = mz ? (c.y - mz[1]) / c.hh : 0.6; VX.spark({ x, y: c.y, z: z * c.hh, n: 5, up: 2, spd: 2, col: TO2 }); VX.s2('fx_smoke', { x, y: c.y, z, k: 0.3, life: 24, a: 0.35 }); } } },
    denial_fire: { run(c, t) { const R = REL(c); if (t === R) { c.muzzle(true, -0.4); smoke(c, true); fireRow(c, 3, 110, 0.3); c.hit({ shape: 'line', len: 3.2, w: 0.35, m: 0.8, lv: 'mid', kind: 'shot', col: TO }); } } },
    steady_rifle: { run(c, t) { const R = REL(c); if (t > 2 && t < R && t % 6 === 0) { const mz = W.muzzle && W.muzzle(); if (mz) VX.glow({ x: mz[0], y: c.y, z: (c.y - mz[1]) / c.hh, r: 0.08 + t / 300, col: TO2, life: 6 }); }
        if (t === R) fire(c, { m: 2.2, spd: 0.95, range: 9, pierce: 3, lv: 'heavy' }, true); recoil(c, t, R, 0.05); } },
    rifle_retreat: { run(c, t) { const R = REL(c); if (t <= 12) c.move(-0.07, 0); if (t === 2) c.ghost(10); if (t === R) pellets(c, 5, 0.65, { m: 0.55, range: 3.5, kb: 1 }); } },
    stock_deflect: { run(c, t) { const R = REL(c); if (t <= 6) c.move(0.04, 0);
        if (t === R) { const x = c.x + c.f * 0.7 * c.hh; c.hit({ shape: 'sector', r: 1.0, arc: 2, m: 1.0, lv: 'mid', kind: 'blunt', kb: 1.6, col: TO }); VX.s2('fx_dust', { x, y: c.y, k: 0.5, sy: 0.6, life: 18, a: 0.6 }); VX.debris2 && VX.debris2({ x, y: c.y, n: 3, spd: 0.6 }); } } } };
  /* --- 技能 --- */
  const markOn = (e, life, k0, k1) => VX.custom((o, ctx) => { if (!e || e.st === 'dead') { o.t = o.life; return; } const q = Math.min(1, o.t / Math.max(1, o.life - 6)), s = S(e.y), k = (k0 + (k1 - k0) * q) * Math.min(1.6, e.ratio || 1);
      VX.draw2(ctx, 'fx_mark', 0, e.x, e.y - (e.ratio || 1) * 0.55 * HH() * s, k, { add: 1, a: Math.min(1, o.t / 5) * 0.9 }); }, life, 'o');
  const UT = {
    skill_sogeki: { T: 56, run(c, t) { const lv = LVc(c), m = c.a.mvx, F = FT(c, 4);
        if (t === 2) { m.e = near(c, 12); if (m.e) markOn(m.e, F - 2, 0.9, 0.38); }
        if (t > 4 && t < F && t % 6 === 0) { const mz = W.muzzle && W.muzzle(); if (mz) VX.glow({ x: mz[0], y: c.y, z: (c.y - mz[1]) / c.hh, r: 0.06 + t / 400, col: TO2, life: 6 }); }
        if (t === F) { fire(c, { m: 3.4, spd: 1.3, range: 12, pierce: lv >= 5 ? 5 : 1, lv: 'heavy', crit: lv >= 5, noLoad: 0, onHit: e => { G.damageOni(e, 3.4 * c.mul, true, lv >= 5, lv >= 3 ? { ign: 50 } : undefined); e.kb = c.f * 0.6 * HH() * S(e.y) / 6 / (e.ratio || 1); VX.impact(e, 'heavy', 'shot');
            VX.spark({ x: e.x, y: e.y, z: (e.ratio || 1) * 0.5 * HH() * S(e.y), n: 8, ang: c.f > 0 ? 0 : Math.PI, spread: 0.35, spd: 7, col: TO2 }); c.a.mvx.hit = 1; return false; } }, true); SC.shake = Math.max(SC.shake || 0, 1); }
        recoil(c, t, F, 0.06); } },
    skill_rensha: { T: 40, run(c, t) { const lv = LVc(c), n = 3 + (lv >= 3 ? 2 : 0), a = FT(c, 2), b = FT(c, 5), g = Math.max(4, Math.round((b - a) / (n - 1)));
        for (let i = 0; i < n; i++) if (t === a + i * g) { const last = i === n - 1 && lv >= 5; fire(c, { m: 0.9, ang: rnd(-0.03, 0.03), kb: last ? 2.2 : 0.2, stun: last ? 60 : 0, lv: last ? 'heavy' : 'mid' }, last); }
        for (let i = 0; i < n; i++) recoil(c, t, a + i * g, 0.015); } },
    skill_sandan: { T: 46, run(c, t) { const lv = LVc(c), a = FT(c, 1), b = FT(c, 5), g = Math.round((b - a) / (lv >= 3 ? 3 : 2.4));
        for (let r = 0; r < 3; r++) if (t === a + r * g) { const last = r === 2 && lv >= 5; pellets(c, last ? 9 : 5, last ? 1.2 : 0.85, { m: 2.2 / (last ? 9 : 5), range: 4, kb: last ? 1.5 : 0.4 }); }
        for (let r = 0; r < 3; r++) recoil(c, t, a + r * g, 0.03); } },
    skill_horoku: { T: 36, run(c, t) { const lv = LVc(c), F = FT(c, 3); if (t === F) { const n = lv >= 3 ? 2 : 1; for (let i = 0; i < n; i++) { const d = 2.4 + i * 0.6;
          VX.shot({ k: 'bomb', x: c.x + c.f * 0.5 * c.hh, y: c.y + (i ? 0.3 : 0) * c.hh, z: 0.9 * c.hh, vx: c.f * d * c.hh / 26, vy: 0, grav: 0.55 * S(c.y), vz: -7 * S(c.y), range: 99 * c.hh,
            onLand: p => c.later(3, () => { VX.s2('fx_blast', { x: p.x, y: p.y, k: 0.85, life: 22 }); c.hit({ shape: 'circle', x: p.x, y: p.y, r: 1.0, m: 2.0, lv: 'heavy', kind: 'blunt', kb: 1.2, col: TO }); SC.shake = Math.max(SC.shake || 0, 1); if (lv >= 5) { VX.burn2({ x: p.x, y: p.y, r: 0.9, life: 180 }); VX.custom(() => {}, 180, 'g', { step: (o, tt) => { if (tt % 30 === 15) c.hit({ shape: 'circle', x: p.x, y: p.y, r: 0.9, m: 0.3, lv: 'light', kind: 'blunt', col: TO }); } }); } }) }); } } } },
    special_guardshot: { T: 52, run(c, t) { if (t === 1) { const mz = W.muzzle && W.muzzle(); if (mz) VX.glow({ x: mz[0], y: c.y, z: (c.y - mz[1]) / c.hh, r: 0.12, col: '230,225,210', life: 30 }); } if (t === 40) c.a.mvx.hit = 1; },
      counter(c, e) { c.a.mvx.hit = 1; VX.spark({ x: c.x + c.f * 0.4 * c.hh, y: c.y, z: 0.6 * c.hh, n: 10, spd: 6, col: TO2 }); fire(c, { m: 1.5 * (LVc(c) >= 5 ? 1.33 : 1), spd: 0.85, lv: 'heavy', kb: LVc(c) >= 5 ? 2 : 0.8 }, true); if (LVc(c) >= 3) { const d = G.RPG.d(); d.qi = Math.min(100, d.qi + 10); } } },
    special_precision: { T: 30, run(c, t) { const lv = LVc(c); if (t === 2) { c.a.mvx.hit = 1; G.BUFF.add('nextCrit', lv >= 3 ? 80 : 50, 600); if (lv >= 5) LAB.critD = 1; }
        if (t > 2 && t < 24 && t % 5 === 0) { const mz = W.muzzle && W.muzzle(); if (mz) VX.glow({ x: mz[0], y: c.y, z: (c.y - mz[1]) / c.hh, r: 0.1 + t / 200, col: '255,215,120', life: 6 }); } } },
    special_reloadshot: { T: 34, run(c, t) { const lv = LVc(c), R = REL(c); if (t === 1 && lv >= 3) c.a.T = Math.round(34 * 0.7);
        if (t === R - 5 || t === R + 3) fire(c, { m: 0.8, pierce: lv >= 5 ? 3 : 1 }); if (t === R + 8) { H.loaded = lv >= 5 ? 3 : 2; casing(c); } } },
    special_scatterback: { T: 32, run(c, t) { const lv = LVc(c), R = REL(c); if (t <= 10) c.move(-0.08, 0); if (t === 2) c.ghost(10); if (lv >= 5 && t < 10) c.inv(4); if (t === R) pellets(c, lv >= 3 ? 7 : 5, 1.0, { m: 0.6, range: 3.5, kb: 1 }); } } };
  /* 穩膛貫擊 Lv5：下一發暴擊傷害 +50% */
  const dmg0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (LAB.critD && on('teppo') && G.BUFF.get('nextCrit') > 0 && !(opt && opt.party)) { LAB.critD = 0; mult *= 1.5; } return dmg0.call(this, e, mult, big, fc, opt); };
  /* 強化彈（裝填）：槍旁顯示剩幾發 */
  (function hud2() { const d0 = G.drawHero; G.drawHero = function () { const r = d0.apply(this, arguments); if (!on('teppo') || !(H.loaded > 0)) return r; const c = G.ctx, s = S(H.y), k = HH() * s;
      c.save(); for (let i = 0; i < H.loaded; i++) { const x = H.x - H.face * (0.25 + i * 0.09) * k, y = H.y - 1.05 * k; c.fillStyle = 'rgba(255,200,110,.9)'; c.fillRect(x - 1.5 * s, y - 4 * s, 3 * s, 8 * s); c.fillStyle = 'rgba(120,80,40,.9)'; c.fillRect(x - 1.5 * s, y + 2 * s, 3 * s, 2 * s); } c.restore(); return r; }; })();
  /* --- 秘傳 --- */
  const HT = {
    /* 火龍：連射壓制 → 近距散彈 → 一發火龍彈，飛過的路線留下一串火焰，盡頭爆炸 */
    t_karyu: ['pressure_shot', 'close_scatter', 'steady_rifle', (c, t, C) => { const [r1, r2, r3] = C.rel;
      if (t === r1 - 6 || t === r1 || t === r1 + 6) fire(c, { m: 0.4, ang: rnd(-0.03, 0.03) });
      if (t === r2) pellets(c, 7, 1.0, { m: 0.3, range: 3, kb: 0.6 });
      if (t === r3) { const boom = q => { VX.s2('fx_blast', { x: q.x, y: q.y, k: 1.0, life: 24 }); c.hit({ shape: 'circle', x: q.x, y: q.y, r: 1.4, m: 1.6, lv: 'hiden', kind: 'blunt', col: TO }); SC.shake = 3; }; const p = fire(c, { m: 2.2, spd: 0.6, range: 7, lv: 'hiden', onHit: (e, q) => { G.damageOni(e, 2.2 * c.mul, true, false); q.dead = 1; boom(q); return false; }, onEnd: q => { VX.s2('fx_blast', { x: q.x, y: q.y, k: 1.0, life: 24 }); c.hit({ shape: 'circle', x: q.x, y: q.y, r: 1.4, m: 1.6, lv: 'hiden', kind: 'blunt', col: TO }); SC.shake = 3; } }, true);
        let last = 0; VX.custom(() => { if (p.dead) return; if (p.dist - last > HH() * S(p.y) * 0.6) { last = p.dist; VX.burn2({ x: p.x, y: p.y, r: 0.65, life: 70 }); } }, 60, 'o'); } }],
    /* 三段撃・極：三槍節奏分明，準星一槍比一槍收緊，第三槍貫穿 */
    t_sandan: ['point_shot', 'focused_shot', 'steady_rifle', (c, t, C) => { const [r1, r2, r3] = C.rel, m = c.a.mvx;
      if (t === 2) { m.e = near(c, 12); if (m.e) { markOn(m.e, r1 - 2, 1.0, 0.75); c.later(r1, () => markOn(m.e, r2 - r1, 0.75, 0.55)); c.later(r2, () => markOn(m.e, r3 - r2, 0.55, 0.35)); } }
      if (t === r1) fire(c, { m: 0.8, spd: 0.9 }); if (t === r2) fire(c, { m: 1.0, spd: 0.95 });
      if (t === r3) fire(c, { m: 2.6, spd: 1.2, range: 12, pierce: 99, lv: 'hiden' }, true); recoil(c, t, r3, 0.06); }],
    /* 鉛雨：裝填 → 散彈 → 朝天開槍，一片鉛彈帶著曳光落下，落點土花＋火星 */
    t_namari: ['ramrod_load', 'close_scatter', 'rifle_retreat', (c, t, C) => { const [r1, r2, r3] = C.rel, m = c.a.mvx, k = c.hh;
      if (t === r1) { const e = near(c, 9); m.p = e ? [e.x, e.y] : [c.x + c.f * 3 * k, c.y]; VX.spark({ x: c.x + c.f * 0.7 * k, y: c.y, z: 0.6 * k, n: 5, up: 2, spd: 2, col: TO2 }); }
      if (t === r2) pellets(c, 7, 1.0, { m: 0.3, range: 3, kb: 0.6 });
      if (t === r3) { c.muzzle(true, -1.2); smoke(c, true); SC.shake = Math.max(SC.shake || 0, 1);
        for (let i = 0; i < 30; i++) c.later(10 + Math.floor(i * 1.5), () => { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * 1.5 * k, x = m.p[0] + Math.cos(a) * r, y = m.p[1] + Math.sin(a) * r * 0.4;
          VX.custom((o, ctx) => { const s = S(y), kk = HH() * s, u = o.t / 6, z = (1 - u) * 4.5 * kk, L = 1.3 * kk; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(x, y - z - L, x, y - z); g.addColorStop(0, 'rgba(' + TO + ',0)'); g.addColorStop(1, 'rgba(' + TO2 + ',1)'); ctx.fillStyle = g; ctx.fillRect(x - 2 * s, y - z - L, 4 * s, L); ctx.restore(); }, 6, 'o');
          c.later(6, () => { VX.s2('fx_dust', { x, y, k: 0.7, sy: 0.7, life: 20, a: 0.9 }); tspr('fx_hit_blunt', { x, y, z: 0.05, k: 0.35, col: TO, life: 10 }); VX.spark({ x, y, z: 2, n: 4, up: 3, spd: 3, col: TO2 }); c.hit({ shape: 'circle', x, y, r: 0.55, m: 0.22, lv: 'light', kind: 'shot', col: TO }); }); }); } }],
    /* 雷筒：一發雷彈命中 → 天降落雷打在目標，再連鎖落到附近敵人（最多 4 隻），落點閃雷紋法陣 */
    t_raitou: ['aim_shift', 'ramrod_load', 'steady_rifle', (c, t, C) => { const [, , r3] = C.rel;
      if (t === r3) { const strike = (e, n, seen) => { if (!e || e.st === 'dead') return; const s = S(e.y), k = HH() * s;
          VX.bolt({ x0: e.x + rnd(-0.3, 0.3) * k, y0: e.y - 6 * k, x1: e.x, y1: e.y - 0.1 * k, life: 12, w: 3, br: 2, col: '200,220,255' });
          VX.s2('fx_sigil_raiden', { x: e.x, y: e.y, k: 0.5 * Math.min(1.6, e.ratio || 1), sy: 0.4, life: 20, l: 'g', add: 1, a: 0.9 }); VX.glow({ x: e.x, y: e.y, z: 0.1, r: 0.5, col: '200,220,255', life: 8 });
          G.damageOni(e, 1.3 * c.mul, true, false); VX.impact(e, 'hiden', 'shot', undefined, '200,220,255'); e.stun = Math.max(e.stun || 0, 20); c.a.mvx.hit = 1; SC.shake = Math.max(SC.shake || 0, 2);
          if (n <= 0) return; const nx = G.E.filter(q => q.st !== 'dead' && q.hp > 0 && !seen.includes(q) && Math.hypot(q.x - e.x, (q.y - e.y) * 1.6) < 4 * k).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0];
          if (nx) { seen.push(nx); c.later(9, () => strike(nx, n - 1, seen)); } };
        fire(c, { m: 0.2, spd: 1.1, range: 10, col: '200,220,255', lv: 'light', onHit: e => { strike(e, 3, [e]); return false; } }, true); } }],
    /* 焙烙連爆：托擊 → 散彈 → 拋出 3 顆炸彈，依序爆炸並留下燃燒地面 */
    t_horoku: ['stock_deflect', 'close_scatter', 'denial_fire', (c, t, C) => { const [r1, r2, r3] = C.rel;
      if (t === r1) { c.hit({ shape: 'sector', r: 1.0, arc: 2, m: 0.8, lv: 'mid', kind: 'blunt', kb: 1.4, col: TO }); VX.s2('fx_dust', { x: c.x + c.f * 0.7 * c.hh, y: c.y, k: 0.5, sy: 0.6, life: 18, a: 0.6 }); }
      if (t === r2) pellets(c, 7, 1.0, { m: 0.3, range: 3, kb: 0.6 });
      if (t === r3) { const e0 = near(c, 9), D = e0 ? Math.abs(e0.x - c.x) / c.hh - 0.5 : 2.5; for (let i = 0; i < 3; i++) { const d = Math.max(1.2, D - 0.6 + i * 0.6); VX.shot({ k: 'bomb', x: c.x + c.f * 0.5 * c.hh, y: c.y + (i - 1) * 0.3 * c.hh, z: 0.9 * c.hh, vx: c.f * d * c.hh / 24, vy: 0, grav: 0.55 * S(c.y), vz: -6.6 * S(c.y), range: 99 * c.hh,
          onLand: p => c.later(4 + i * 6, () => { VX.s2('fx_blast', { x: p.x, y: p.y, k: 0.9, life: 22 }); VX.burn2({ x: p.x, y: p.y, r: 0.7, life: 120 }); c.hit({ shape: 'circle', x: p.x, y: p.y, r: 1.0, m: 1.2, lv: 'hiden', kind: 'blunt', kb: 1, col: TO }); SC.shake = Math.max(SC.shake || 0, 2); }) }); } } }] };

  /* ---------- 新舊切換：只在試做開啟且新版時套用 ---------- */
  /* ================= 打刀（普攻不動，只改命中色） ================= */
  const KB = PAL.katana.c, KB2 = PAL.katana.c2;
  /* 素材刀弧：basic（起手）／evolved（連段）／master（收招）；rot 以面向為準 */
  /* 刀光：改回原本的程式刀幕（比例正確），依角度選弧形；只改顏色與時機 */
  const ribShape = rot => rot <= -0.9 ? { a0: 1.1, a1: -1.9, sq: 1 } : rot >= 1.3 ? { a0: -0.5, a1: 0.25, sq: 0.3 } : rot >= 0.7 ? { a0: -2.1, a1: 0.95, sq: 1 } : { a0: -2.2, a1: 0.9, sq: 0.45, rot: rot * 0.5 };
  const arc = (c, lvl, o) => { o = o || {}; const f = o.f || c.f, L = lvl === 'master' ? 1.12 : lvl === 'evolved' ? 1.05 : 1; VX.ribbon(Object.assign({ x: o.x !== undefined ? o.x : c.x, y: o.y !== undefined ? o.y : c.y, face: f, r: 1.2 * L * (o.w ? o.w / 1.3 : 1), w: 0.3 * L, sw: 4, life: 13, col: '190,220,255', edge: '255,255,255', trail: 2.2, shat: 7 }, ribShape(o.rot || 0), o.rot >= 1.3 ? { r: 2.0 } : {})); };
  const cutMark = (x, y, z, rot, k, col) => VX.cut({ x, y, z, ang: rot, len: 1.0 * (k || 0.7) / 0.7, w: 0.07, col: '255,255,255', glowC: col || '150,200,255', life: 14 });   /* 原本程式刀痕 */
  const thinLine = (x0, x1, y, z, life) => VX.custom((o, ctx) => { const s = S(y), k = HH() * s, a = 1 - o.t / o.life, yy = y - z * k; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(x0, yy, x1, yy); g.addColorStop(0, 'rgba(' + KB + ',0)'); g.addColorStop(0.5, 'rgba(255,255,255,' + a + ')'); g.addColorStop(1, 'rgba(' + KB + ',0)'); ctx.fillStyle = g; ctx.fillRect(Math.min(x0, x1), yy - 0.8 * s, Math.abs(x1 - x0), 1.6 * s); ctx.restore(); }, life || 12, 'o');
  const parry = c => { VX.spark({ x: c.x + c.f * 0.35 * c.hh, y: c.y, z: 0.65 * c.hh, n: 10, spd: 6, col: '255,235,190' }); tspr('fx_hit_pierce', { x: c.x + c.f * 0.35 * c.hh, y: c.y, z: 0.65, k: 0.45, col: '255,245,220', life: 8 }); };
  const bladeGlow = (c, life) => VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, a = Math.min(1, o.t / 5, (o.life - o.t) / 8) * (0.5 + 0.2 * Math.sin(o.t * 0.3)), x = H.x + H.face * 0.3 * k, y = H.y - 0.75 * k; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, 0.3 * k); g.addColorStop(0, 'rgba(' + KB2 + ',' + 0.5 * a + ')'); g.addColorStop(1, 'rgba(' + KB + ',0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 0.3 * k, 0, TAU); ctx.fill(); ctx.restore(); }, life, 'o');
  const kh = (c, o) => c.hit(Object.assign({ shape: 'sector', r: 1.3, arc: 2.2, m: 1.0, lv: 'mid', kind: 'cut', col: KB }, o));
  /* 拉回（翻潮 Lv5）：2.2H 內、非頭目，0.15 秒拉到身前 0.9H */
  const pullIn = c => { const tx = c.x + c.f * 0.9 * c.hh; for (const e of G.E) { if (e.st === 'dead' || e.bb || e.boss || Math.hypot(e.x - c.x, (e.y - c.y) * 1.6) > 2.2 * c.hh) continue; const x0 = e.x, y0 = e.y; let n = 0;
      VX.custom((o, ctx) => { const s = S(e.y); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(150,210,255,' + (1 - o.t / o.life) * 0.6 + ')'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(e.x, e.y - 0.3 * HH() * s); ctx.lineTo(tx, c.y - 0.3 * HH() * s); ctx.stroke(); ctx.restore(); }, 9, 'o', { step: () => { if (n++ < 9 && e.st !== 'dead') { e.x += (tx - x0) / 9; e.y += (c.y - y0) / 9 * 0.5; } } }); } };
  /* --- 招式（12） --- */
  const MK = {
    step_cut: { run(c, t) { const R = REL(c); if (t < R) c.move(0.1, 0); if (t === 2) VX.s2('fx_dust', { x: c.x, y: c.y, k: 0.35, sy: 0.6, life: 16, a: 0.6 }); if (t === R) { arc(c, 'basic', { rot: -0.3 }); kh(c, { m: 1.0 }); } } },
    diagonal_lane: { run(c, t) { const R = REL(c), m = c.a.mvx; if (t === 1) m.x0 = c.x; if (t < R) { c.move(0.16, (G.IN.my || 0) * 0.04); c.inv(6); if (t % 3 === 0) c.ghost(8); }
        if (t === R) { thinLine(m.x0, c.x, c.y, 0.55, 14); const x0 = m.x0, L = Math.abs(c.x - x0) / c.hh; c.later(10, () => { const hs = c.hit({ shape: 'line', x: x0, y: c.y, len: L + 0.3, w: 0.45, m: 1.2, lv: 'mid', kind: 'cut', col: KB }); }); } } },
    low_probe: { run(c, t) { if (t === REL(c)) { VX.thrust({ x: c.x, y: c.y, face: c.f, len: 1.5, w: 0.16, cy: 0.28, ext: 2, life: 10, col: '190,220,255', edge: '255,255,255', tip: '255,255,255', lines: 1 }); const hs = c.hit({ shape: 'line', len: 1.5, w: 0.35, m: 0.8, lv: 'light', kind: 'cut', slow: 30, col: KB }); hs.forEach(e => VX.ring({ x: e.x, y: e.y, r1: 0.6, life: 20, col: '150,200,255', lw: 0.05 })); } } },
    rising_disrupt: { run(c, t) { if (t === REL(c)) { arc(c, 'master', { rot: -1.4, z: 0.75 }); kh(c, { m: 1.0, launch: 45, r: 1.2 }); } } },
    turning_sweep: { run(c, t) { const R = REL(c); if (t === R) { arc(c, 'evolved', { rot: 0.2 }); arc(c, 'evolved', { dx: -0.55, rot: Math.PI + 0.2 }); c.hit({ shape: 'circle', r: 1.35, m: 1.0, lv: 'mid', kind: 'cut', col: KB }); } } },
    arc_step: { run(c, t) { const R = REL(c); if (t < R) { const a = t / R * Math.PI; c.move(0.1 * Math.cos(a * 0.5), 0.07 * Math.sin(a)); if (t % 3 === 0) c.ghost(8); } if (t === R) { arc(c, 'basic', { rot: 0.3 }); kh(c, { m: 1.05 }); } } },
    return_weave: { run(c, t) { const R = REL(c); if (t === R - 4) { arc(c, 'evolved', { rot: -0.6 }); kh(c, { m: 0.6 }); } if (t === R + 3) { arc(c, 'evolved', { rot: 0.7 }); kh(c, { m: 0.65 }); } } },
    downward_finish: { run(c, t) { const R = REL(c); if (t < R && t > 3) c.move(0.05, 0); if (t === R) { arc(c, 'master', { rot: 0.9, z: 0.7 }); const x = c.x + c.f * 0.9 * c.hh; c.later(2, () => { VX.s2('fx_crack_s', { x, y: c.y, k: 0.8, sy: 0.5, l: 'g', life: 30, a: 0.9 }); SC.shake = Math.max(SC.shake || 0, 1); }); kh(c, { m: 1.5, lv: 'heavy' }); } } },
    leaving_cut: { run(c, t) { const R = REL(c), m = c.a.mvx; if (t === R) { arc(c, 'evolved', { rot: -0.4 }); kh(c, { m: 0.8 }); m.p = [c.x + c.f * 0.8 * c.hh, c.y]; } if (t > R && t <= R + 10) c.move(-0.08, 0);
        if (t === R + 24 && m.p) { cutMark(m.p[0], m.p[1], 0.55, -0.5, 0.9); c.hit({ shape: 'circle', x: m.p[0], y: m.p[1], r: 0.9, m: 0.9, lv: 'heavy', kind: 'cut', col: KB }); } } },
    sheathed_retreat: { run(c, t) { const R = REL(c); if (t <= 10) c.move(-0.06, 0); if (t === R) { tspr('fx_hit_pierce', { x: c.x + c.f * 0.1 * c.hh, y: c.y, z: 0.5, k: 0.3, col: '255,255,255', life: 8 }); const x0 = c.x, y = c.y, f = c.f, k = c.hh;
          c.later(8, () => { for (let i = 0; i < 3; i++) cutMark(x0 + f * (0.8 + i * 0.6) * k, y, 0.5, i % 2 ? 0.6 : -0.6, 0.6); c.hit({ shape: 'line', x: x0, y, len: 2.2, w: 0.45, m: 1.0, lv: 'mid', kind: 'cut', col: KB }); }); } } },
    blade_receive: { run(c, t) { if (t === 2) bladeGlow(c, 26); if (t === 26) c.a.mvx.hit = 1; }, counter(c) { c.a.mvx.hit = 1; parry(c); arc(c, 'evolved', { rot: -0.4 }); kh(c, { m: 1.4, lv: 'heavy' }); } },
    open_guard: { run(c, t) { if (t === 2) bladeGlow(c, 40); if (t === 40) c.a.mvx.hit = 1; }, counter(c) { c.a.mvx.hit = 1; parry(c); arc(c, 'master', { rot: 0.2 }); kh(c, { m: 1.6, lv: 'heavy', kb: 1.2 }); } } };
  /* --- 技能（千本櫻、櫻花亂舞保留） --- */
  const UK = {
    iai: { T: 40, run(c, t) { const lv = LVc(c), m = c.a.mvx, D = lv >= 3 ? 4.5 : 3, F = FT(c, 3);
        if (t === 1) { m.x0 = c.x; tspr('fx_hit_pierce', { x: c.x + c.f * 0.1 * c.hh, y: c.y, z: 0.5, k: 0.3, col: '255,255,255', life: 8 }); }
        if (t > F - 5 && t <= F) { c.move(D / 5, 0); c.ghost(8); c.inv(8); }
        if (t === F) { const x0 = m.x0, x1 = c.x, y = c.y, L = Math.abs(x1 - x0) / c.hh; VX.thrust({ x: x0, y, face: c.f, len: L + 0.4, w: 0.05, cy: 0.5, ext: 1, life: 12, col: '190,220,255', edge: '255,255,255', lines: 0 }); c.later(3, () => VX.cut({ x: (x0 + x1) / 2, y, z: 0.5, ang: 0, len: L + 0.4, w: 0.07, col: '255,255,255', glowC: '150,200,255', life: 18 }));
          c.later(5, () => { const hs = c.hit({ shape: 'line', x: x0, y, len: L + 0.4, w: 0.5, m: 2.0, lv: 'heavy', kind: 'cut', col: KB, pierce: lv >= 3 ? 9 : 1 }); });
          if (lv >= 5) c.later(60, () => { VX.cut({ x: (x0 + x1) / 2, y, z: 0.55, ang: -0.15, len: L + 0.4, w: 0.08, col: '255,255,255', glowC: '255,120,120', life: 18 }); c.hit({ shape: 'line', x: x0, y, len: L + 0.4, w: 0.6, m: 1.2, lv: 'heavy', kind: 'cut', col: '255,120,120' }); }); } } },
    issen: { T: 52, run(c, t) { const lv = LVc(c), m = c.a.mvx, F = FT(c, 4), D = 2.0;   // 距離固定 2 個身高
        if (t > 2 && t < F - 3 && t % 6 === 0) tspr('fx_hit_pierce', { x: c.x + c.f * 0.1 * c.hh, y: c.y, z: 0.5, k: 0.22, col: '255,255,255', life: 6 });
        if (t === F - 3) m.x0 = c.x; if (t > F - 3 && t <= F) { c.move(D / 3, 0); c.ghost(10); c.inv(10); }
        if (t === F) { const x0 = m.x0, x1 = c.x, y = c.y; thinLine(x0 - c.f * 0.2 * c.hh, x1 + c.f * 0.4 * c.hh, y, 0.55, 14);
          c.later(10, () => { const hs = c.hit({ shape: 'line', x: x0, y, len: D + 0.6, w: 0.55, m: 2.4, lv: 'heavy', kind: 'cut', crit: lv >= 5, col: KB }); hs.forEach(e => cutMark(e.x, e.y, (e.ratio || 1) * 0.55, rnd(-0.3, 0.3), 1.0));
            if (lv >= 3 && hs.length && H.cd) for (const kk in H.cd) if (/^m:/.test(kk)) H.cd[kk] = 0; }); } } },
    tsubame: { T: 40, run(c, t) { const lv = LVc(c); if (t === 1 && lv >= 5) c.a.T = 60; const T = c.a.T, P = lv >= 5 ? [0.18, 0.3, 0.42, 0.62, 0.74] : lv >= 3 ? [0.3, 0.48, 0.66] : [0.36, 0.58];   // Lv5＝再一次燕返（不放飛行道具）
        P.forEach((p, i) => { if (t === Math.round(T * p)) { const up = i % 2 === 1; arc(c, i === P.length - 1 ? 'master' : 'evolved', { rot: up ? -1.0 : 0.6, z: up ? 0.75 : 0.6 }); kh(c, { m: 1.0, r: 1.25, lv: i === P.length - 1 ? 'heavy' : 'mid' }); } }); } },
    special_breath: { T: 34, run(c, t) { const lv = LVc(c); if (t === 2) { c.a.mvx.hit = 1; for (let i = 0; i < 8; i++) { const a0 = i * TAU / 8; VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, q = o.t / o.life, r = (1 - q) * 0.8 * k, x = H.x + Math.cos(a0 + q * 2) * r, y = H.y - 0.6 * k + Math.sin(a0 + q * 2) * r * 0.5; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(' + KB + ',' + 0.7 * (1 - q * 0.5) + ')'; ctx.beginPath(); ctx.arc(x, y, 1.8 * s, 0, TAU); ctx.fill(); ctx.restore(); }, 20, 'o'); } }
        if (t === 16) { const d = G.RPG.d(), v = Math.round(30 * (lv >= 3 ? 1.5 : 1)); d.qi = Math.min(100, d.qi + v); if (lv >= 5) G.BUFF.add('aspd', 15, 300); G.UI.toast('氣 +' + v); } } },
    special_home: { T: 52, run(c, t) { const lv = LVc(c); if (t === 1) { c.a.T = lv >= 3 ? 70 : 52; bladeGlow(c, c.a.T - 4); } if (t === c.a.T - 6) c.a.mvx.hit = 1; },
      counter(c) { c.a.mvx.hit = 1; parry(c); arc(c, 'master', { rot: 0.4 }); kh(c, { m: 1.8, lv: 'heavy', crit: LVc(c) >= 5 }); } },
    special_return: { T: 36, run(c, t) { const lv = LVc(c), D = lv >= 3 ? 1.5 : 1.0, R = REL(c), m = c.a.mvx; if (t === R) { arc(c, 'evolved', { rot: -0.4 }); kh(c, { m: 1.4 }); m.p = [c.x + c.f * 0.8 * c.hh, c.y]; } if (t > R && t <= R + 10) c.move(-0.09 * D, 0);
        if (lv >= 5 && t === R + 60 && m.p) { cutMark(m.p[0], m.p[1], 0.5, 0.1, 1.0); c.hit({ shape: 'circle', x: m.p[0], y: m.p[1], r: 1.0, m: 0.7, lv: 'mid', kind: 'cut', col: KB }); } } },
    special_tide: { T: 46, run(c, t) { const lv = LVc(c), T = c.a.T; [0.22, 0.44, 0.66].forEach((p, i) => { const f = Math.round(T * p); if (t > f - 5 && t <= f) c.move(0.05, 0);
          if (t === f) { const x = c.x + c.f * 1.0 * c.hh; VX.thrust({ x: c.x, y: c.y, face: c.f, len: 1.5, w: 0.16, cy: 0.55, ext: 2, life: 10, col: '190,220,255', edge: '255,255,255', tip: '255,255,255', lines: 1 }); VX.wind({ x, y: c.y, r: 0.8 + i * 0.15, n: 3, life: 14, col: '150,210,255', face: c.f, spin: 0.3 });
            const last = i === 2; if (last && lv >= 5) { pullIn(c); c.later(9, () => kh(c, { shape: 'line', len: 1.6, w: 0.4, m: 0.9, lv: 'heavy' })); } else c.hit({ shape: 'line', len: 1.4 + i * 0.15, w: 0.4, m: 0.8, lv: last ? 'heavy' : 'mid', kind: 'pierce', kb: lv >= 3 ? 1.2 : 0.5, col: KB }); } }); } } };
  /* --- 秘傳 --- */
  const HK = {
    k_tsubame: ['rising_disrupt', 'return_weave', 'downward_finish', (c, t, C) => { const [r1, r2, r3] = C.rel;
      if (t === r1) { arc(c, 'master', { rot: -1.4, z: 0.8 }); kh(c, { m: 0.8, launch: 50, r: 1.4 }); }
      if (t === r2 || t === r2 + 5) { arc(c, 'evolved', { rot: t === r2 ? -0.6 : 0.7, z: 1.1, w: 1.5 }); kh(c, { m: 0.6, r: 1.4 }); }
      if (t === r3) { arc(c, 'master', { rot: 1.0, z: 0.8, w: 1.6 }); const x = c.x + c.f * 0.9 * c.hh; c.later(2, () => { VX.s2('fx_crack_m', { x, y: c.y, k: 0.9, sy: 0.5, l: 'g', life: 34, a: 0.9 }); SC.shake = Math.max(SC.shake || 0, 2); }); kh(c, { m: 1.8, lv: 'hiden', r: 1.5 }); } }],
    k_issen: ['step_cut', 'diagonal_lane', 'sheathed_retreat', (c, t, C) => { const [r1, r2, r3] = C.rel, m = c.a.mvx;
      if (t === r1) { VX.s2('fx_dust', { x: c.x, y: c.y, k: 0.4, sy: 0.6, life: 16, a: 0.6 }); m.x0 = c.x; }
      if (t > r1 && t <= r2) { c.move(2.6 / Math.max(1, r2 - r1), 0); c.inv(8); if (t % 2 === 0) c.ghost(10); }
      if (t === r2) { thinLine(m.x0, c.x + c.f * 0.3 * c.hh, c.y, 0.55, r3 - r2 + 6); m.L = Math.abs(c.x - m.x0) / c.hh; m.x1 = c.x; }
      if (t === r3) { tspr('fx_hit_pierce', { x: c.x + c.f * 0.1 * c.hh, y: c.y, z: 0.5, k: 0.35, col: '255,255,255', life: 8 }); const hs = c.hit({ shape: 'line', x: m.x0, y: c.y, len: m.L + 0.5, w: 0.6, m: 3.0, lv: 'hiden', kind: 'cut', col: KB }); hs.forEach(e => cutMark(e.x, e.y, (e.ratio || 1) * 0.55, rnd(-0.4, 0.4), 1.2)); } }],
    k_bunshin: ['arc_step', 'turning_sweep', 'leaving_cut', (c, t, C) => { const [r1, r2, r3] = C.rel, k = c.hh;
      if (t < r1) { const a = t / r1 * Math.PI; c.move(0.08 * Math.cos(a * 0.5), 0.05 * Math.sin(a)); if (t % 3 === 0) c.ghost(8); }
      if (t === r2) { const e = near(c, 5), ex = e ? e.x : c.x + c.f * 1.5 * k, ey = e ? e.y : c.y; [-1, 1].forEach(sd => { MV2.ghostAt(ex + sd * 0.9 * k, ey + sd * 0.2 * k, -sd, 22); arc(c, 'evolved', { x: ex + sd * 0.9 * k, y: ey + sd * 0.2 * k, f: -sd, rot: 0.2 }); });
        arc(c, 'evolved', { rot: 0.2 }); c.hit({ shape: 'circle', x: ex, y: ey, r: 1.2, m: 1.4, lv: 'heavy', kind: 'cut', col: KB }); }
      if (t === r3) { arc(c, 'master', { rot: -0.3 }); const hs = kh(c, { m: 1.2, lv: 'hiden', r: 1.5 }); hs.forEach(e => cutMark(e.x, e.y, (e.ratio || 1) * 0.55, rnd(-0.4, 0.4), 1.0)); } }],
    k_raimyaku: ['open_guard', 'blade_receive', 'downward_finish', (c, t, C) => { const [r1, r2, r3] = C.rel;
      if (t === 2) bladeGlow(c, r2);
      if (t === r2) parry(c);
      if (t === r3) { arc(c, 'master', { rot: 0.9, z: 0.7, w: 1.5 }); kh(c, { m: 1.2, lv: 'heavy' }); near3(c, 2).forEach((e, i) => c.later(4 + i * 7, () => { const s = S(e.y), k = HH() * s; VX.bolt({ x0: e.x + rnd(-0.3, 0.3) * k, y0: e.y - 6 * k, x1: e.x, y1: e.y - 0.1 * k, life: 12, w: 3, br: 2, col: '200,220,255' });
          VX.s2('fx_sigil_raiden', { x: e.x, y: e.y, k: 0.5 * Math.min(1.6, e.ratio || 1), sy: 0.4, life: 20, l: 'g', add: 1, a: 0.9 }); G.damageOni(e, 1.6 * c.mul, true, false); VX.impact(e, 'hiden', 'cut', undefined, '200,220,255'); e.stun = Math.max(e.stun || 0, 20); c.a.mvx.hit = 1; })); } }],
    k_chidori: ['low_probe', 'rising_disrupt', 'downward_finish', (c, t, C) => { const [r1, r2, r3] = C.rel, m = c.a.mvx;
      if (t === r1) { VX.thrust({ x: c.x, y: c.y, face: c.f, len: 1.5, w: 0.16, cy: 0.28, ext: 2, life: 10, col: '190,220,255', edge: '255,255,255', tip: '255,255,255', lines: 1 }); m.hs = c.hit({ shape: 'line', len: 1.6, w: 0.45, m: 0.7, lv: 'mid', kind: 'cut', col: KB }); }
      if (t === r2) { arc(c, 'master', { rot: -1.4, z: 0.8 }); kh(c, { m: 0.8, launch: 30 }); }
      if (t === r3) { arc(c, 'master', { rot: 1.0, z: 0.75 }); const hs = kh(c, { m: 1.4, lv: 'hiden' }); hs.forEach(e => { const z = (e.ratio || 1) * 0.55; cutMark(e.x, e.y, z, 0.8, 1.1); cutMark(e.x, e.y, z, -0.8, 1.1); }); } }] };
  /* ================= 野太刀（赤金、厚重） ================= */
  const NC = PAL.nodachi.c, NC2 = PAL.nodachi.c2;
  /* 上色的單位素材（fx_common／武器包）：白色刀弧 × 武器色，一般疊色不發光 */
  const narc = (c, lvl, o) => { o = o || {}; const f = o.f || c.f, L = lvl === 'master' ? 1.12 : lvl === 'evolved' ? 1.05 : 1; VX.ribbon(Object.assign({ x: o.x !== undefined ? o.x : c.x, y: o.y !== undefined ? o.y : c.y, face: f, r: 1.45 * L * (o.w ? o.w / 1.7 : 1), w: 0.48 * L, sw: 7, life: 18, col: '255,205,130', edge: '255,248,225', trail: 2.6, shat: 10, ew: 1.4 }, ribShape(o.rot || 0), o.rot >= 1.3 ? { r: 2.4 } : {})); };   /* 改回原本刀幕 */
  const nh = (c, o) => c.hit(Object.assign({ shape: 'sector', r: 1.5, arc: 2.4, m: 1.0, lv: 'mid', kind: 'cut', col: NC }, o));
  const crackAt = (x, y, sz, life) => VX.s2('fx_crack_' + (sz || 'm'), { x, y, k: 0.9, sy: 0.5, l: 'g', life: life || 34, a: 0.9 });
  const dustAt = (x, y, k) => VX.s2('fx_dust', { x, y, k: k || 0.5, sy: 0.6, life: 18, a: 0.7 });
  const stars = (e, life) => VX.custom((o, ctx) => { if (e.st === 'dead') { o.t = o.life; return; } const s = S(e.y), k = HH() * s, y = e.y - (e.ratio || 1) * 1.15 * k; ctx.save(); ctx.fillStyle = 'rgba(255,230,120,.9)'; for (let i = 0; i < 3; i++) { const a = o.t * 0.12 + i * TAU / 3; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * 0.18 * k, y + Math.sin(a) * 0.06 * k, 2.2 * s, 0, TAU); ctx.fill(); } ctx.restore(); }, life, 'o');
  /* --- 普攻（動作不動，換素材刀弧；第 3 段地裂素材） --- */
  const NN = [
    { run(c, t) { const f = at(c); if (t === f - 3) narc(c, 'basic', { rot: -0.3 }); if (t === f) nh(c, { m: dm(c) }); if (t > f - 4 && t < f) c.move(0.03, 0); } },
    { run(c, t) { const f = at(c); if (t === f - 3) narc(c, 'evolved', { rot: 0.6 }); if (t === f) nh(c, { m: dm(c) }); if (t > f - 4 && t < f) c.move(0.03, 0); } },
    { run(c, t) { const f = at(c); if (t === f - 3) narc(c, 'master', { rot: 1.0, z: 0.7 }); if (t === f) { const x = c.x + c.f * 1.05 * c.hh; crackAt(x, c.y, 'm'); dustAt(x, c.y, 0.6); SC.shake = Math.max(SC.shake || 0, 1); c.hit({ shape: 'circle', x, y: c.y, r: 1.0, m: dm(c), lv: 'heavy', kind: 'blunt', kb: 1.2, col: NC }); } } }];
  /* --- 招式（12） --- */
  const MN = {
    advancing_weight: { run(c, t) { const R = REL(c); if (t < R) { c.move(0.06, 0); if (t % 3 === 0) VX.spark({ x: c.x + c.f * 0.9 * c.hh, y: c.y, z: 2, n: 2, up: 1, spd: 2, col: NC2 }); } if (t === R) { narc(c, 'basic', { rot: -0.2 }); nh(c, { m: 1.0 }); } } },
    side_path: { run(c, t) { const R = REL(c); if (t < R) c.move(0, (G.IN.my || 0.6) * 0.05); if (t === 4) c.ghost(10); if (t === R) { narc(c, 'basic', { rot: 0.1, a: 0.8 }); nh(c, { m: 0.8, r: 1.3 }); } } },
    dawn_draw: { run(c, t) { if (t === REL(c)) { narc(c, 'evolved', { rot: 1.45, w: 1.9 }); c.hit({ shape: 'line', len: 2.2, w: 0.5, m: 1.2, lv: 'mid', kind: 'cut', col: NC }); } } },
    dragging_line: { run(c, t) { const R = REL(c), m = c.a.mvx; if (t < R) { c.move(0.05, 0); if (t % 5 === 0) { (m.pts = m.pts || []).push([c.x + c.f * 0.8 * c.hh, c.y]); crackAt(c.x + c.f * 0.8 * c.hh, c.y, 's', 60); } }
        if (t === R) { narc(c, 'evolved', { rot: 0.3 }); nh(c, { m: 1.0 }); const P = (m.pts || []).slice(); VX.custom(() => {}, 60, 'g', { step: (o, tt) => { if (tt % 20 === 5) P.forEach(([x, y]) => c.hit({ shape: 'circle', x, y, r: 0.45, m: 0.2, lv: 'light', kind: 'cut', col: NC })); } }); } } },
    low_ridge: { run(c, t) { if (t === REL(c)) { narc(c, 'evolved', { rot: -0.1, z: 0.3 }); dustAt(c.x + c.f * 1.0 * c.hh, c.y, 0.7); nh(c, { m: 1.0, r: 1.6, slow: 30 }); } } },
    back_turn: { run(c, t) { const R = REL(c); if (t === 3) { H.face = -H.face; c.a.face0 = H.face; } if (t === R) { narc(c, 'master', { rot: 0.2, w: 1.9 }); nh(c, { m: 1.3, lv: 'heavy' }); } } },
    retreat_peak: { run(c, t) { const R = REL(c); if (t < R - 4) { c.move(-0.8 / Math.max(1, R - 4), 0); H.hop = Math.sin(t / (R - 4) * Math.PI) * 0.35 * c.hh; } if (t === R - 4) H.hop = 0; if (t === R) { narc(c, 'master', { rot: 1.0, z: 0.75 }); nh(c, { m: 1.3, lv: 'heavy' }); } } },
    planted_break: { run(c, t) { if (t === REL(c)) { const x = c.x + c.f * 0.6 * c.hh; crackAt(x, c.y, 'l'); dustAt(x, c.y, 0.8); SC.shake = Math.max(SC.shake || 0, 1); c.hit({ shape: 'circle', x, y: c.y, r: 1.2, m: 1.4, lv: 'heavy', kind: 'blunt', kb: 1.0, col: NC }); } } },
    falling_ridge: { run(c, t) { const R = REL(c); if (t === R) { narc(c, 'master', { rot: 1.1, z: 0.8, w: 1.9 }); const x = c.x + c.f * 1.2 * c.hh; c.later(2, () => { crackAt(x, c.y, 'l'); VX.debris2 && VX.debris2({ x, y: c.y, n: 4, spd: 0.8 }); SC.shake = Math.max(SC.shake || 0, 1); }); c.hit({ shape: 'line', len: 2.2, w: 0.5, m: 1.6, lv: 'heavy', kind: 'cut', col: NC }); } } },
    sinking_charge: { run(c, t) { const R = REL(c); if (t > 2 && t < R && t % 5 === 0) dustAt(c.x, c.y, 0.3 + t / R * 0.3); if (t === R) { narc(c, 'master', { rot: 0.3, w: 2.0 }); nh(c, { m: 2.0, lv: 'heavy', r: 1.7 }); } } },
    long_line: { run(c, t) { const R = REL(c); if (t === R) { narc(c, 'evolved', { rot: 1.5, w: 1.6 }); const x0 = c.x, y = c.y, f = c.f, k = c.hh; c.later(18, () => { for (let i = 0; i < 4; i++) c.later(i * 2, () => cutMark(x0 + f * (0.8 + i * 0.6) * k, y, 0.3, rnd(-0.3, 0.3), 0.7, '255,200,120')); c.hit({ shape: 'line', x: x0, y, len: 3.2, w: 0.4, m: 1.6, lv: 'heavy', kind: 'cut', col: NC }); }); } } },
    opening_brace: { run(c, t) { if (t === 2) bladeGlow(c, 28); if (t === 28) c.a.mvx.hit = 1; }, counter(c) { c.a.mvx.hit = 1; parry(c); narc(c, 'master', { rot: 0.3 }); nh(c, { m: 1.7, lv: 'heavy', kb: 1.4 }); } } };
  /* 月牙劍氣（月輪） */
  /* --- 技能 --- */
  const UN = {
    skill_daisharin: { T: 64, run(c, t) { const lv = LVc(c), n = lv >= 3 ? 6 : 4, T = c.a.T, g = Math.round(T * 0.8 / n);
        for (let i = 0; i < n; i++) if (t === 4 + i * g) { narc(c, 'evolved', { rot: 0.2, w: 1.6 }); if (i % 2) narc(c, 'evolved', { dx: -0.6, rot: 0.2, f: -c.f, w: 1.4, a: 0.6 }); dustAt(c.x, c.y, 0.5); c.hit({ shape: 'circle', r: 1.5, m: 0.9, lv: i === n - 1 ? 'heavy' : 'mid', kind: 'cut', col: NC }); c.move(0.04, 0); }
        if (lv >= 5 && t === 6 + n * g) { VX.s2('fx_dust', { x: c.x, y: c.y, k: 1.4, sy: 0.6, life: 24, a: 0.8 }); c.hit({ shape: 'circle', r: 2.4, m: 0.8, lv: 'heavy', kind: 'blunt', kb: 2, col: NC }); SC.shake = Math.max(SC.shake || 0, 1); } } },
    skill_haousan: { T: 64, run(c, t) { const lv = LVc(c), F = FT(c, 4); if (t === 1 && lv >= 3) c.inv(F + 4);
        if (t === 8) crackAt(c.x, c.y, 's', F); if (t === Math.round(F * 0.6)) crackAt(c.x, c.y, 'm', F - Math.round(F * 0.6) + 4);
        if (t > F - 6 && t < F) c.move(0.08, 0);
        if (t === F) { narc(c, 'master', { rot: 1.1, z: 0.8, w: 2.0 }); const x = c.x + c.f * 1.0 * c.hh; c.later(2, () => { crackAt(x, c.y, 'l', 50); VX.debris2 && VX.debris2({ x, y: c.y, n: 6, spd: 1 }); dustAt(x, c.y, 0.9); SC.shake = Math.max(SC.shake || 0, 1); });
          c.hit({ shape: 'circle', x, y: c.y, r: 1.4, m: 2.6, lv: 'heavy', kind: 'blunt', kb: 1.2, col: NC });
          if (lv >= 5) { VX.s2('fx_crack_glow_m', { x, y: c.y, k: 0.9, sy: 0.5, l: 'g', life: 120, a: 0.9 }); VX.custom(() => {}, 120, 'g', { step: (o, tt) => { if (tt % 30 === 15) c.hit({ shape: 'circle', x, y: c.y, r: 1.1, m: 0.3, lv: 'light', kind: 'blunt', col: NC }); } }); } } } },
    skill_zantetsu: { T: 40, run(c, t) { const lv = LVc(c), F = FT(c, 3);
        if (t === F) { narc(c, 'master', { rot: 0.15, w: 2.0 }); const x = c.x + c.f * 0.9 * c.hh; VX.shard({ x, y: c.y, z: 0.55, n: 8, col: '230,230,240' }); VX.spark({ x, y: c.y, z: 0.55 * c.hh, n: 10, spd: 6, col: NC2 });
          const hs = c.hit({ shape: 'sector', r: 1.6, arc: 2, m: 2.6, lv: 'heavy', kind: 'cut', ign: lv >= 3 ? 80 : 50, col: NC }); if (lv >= 5) hs.forEach(e => { if (e.boss || e.bb) G.damageOni(e, 1.3 * c.mul, true, false, { ign: 80 }); }); } } },
    special_backline: { T: 34, run(c, t) { const lv = LVc(c), F = FT(c, 3); if (t === 4) { H.face = -H.face; c.a.face0 = H.face; c.ghost(10); }
        if (t === F) { narc(c, 'master', { rot: 0.2 }); const hs = nh(c, { m: 1.6, stun: lv >= 5 ? 60 : 0, lv: 'heavy' }); if (lv >= 5) hs.forEach(e => stars(e, 60)); if (lv >= 3) G.BUFF.add('dr', 20, 120); } } },
    special_break: { T: 42, run(c, t) { const lv = LVc(c), F = FT(c, 3); if (t === F) { narc(c, 'master', { rot: 0.9, z: 0.7 }); const T2 = lv >= 5 ? 360 : 180, hs = nh(c, { m: 1.8, def: lv >= 3 ? 30 : 20, lv: 'heavy' });
          hs.forEach(e => { e.db = e.db || {}; e.db.defT = T2; VX.shard({ x: e.x, y: e.y, z: (e.ratio || 1) * 0.5, n: 8, col: '200,205,220' });
            VX.custom((o, ctx) => { if (e.st === 'dead' || !(e.db && e.db.defT > 0)) { o.t = o.life; return; } const s = S(e.y), y = e.y - (e.ratio || 1) * 1.2 * HH() * s; VX.draw2(ctx, 'fx_ico_guard', 0, e.x, y, 0.35, { a: 0.9 }); ctx.save(); ctx.strokeStyle = 'rgba(255,80,60,.9)'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(e.x - 6 * s, y - 14 * s); ctx.lineTo(e.x + 6 * s, y - 2 * s); ctx.stroke(); ctx.restore(); }, T2, 'o'); }); } } },
    special_drawline: { T: 40, run(c, t) { const lv = LVc(c), D = lv >= 3 ? 4.5 : 3, F = FT(c, 3);
        if (t === F) { narc(c, 'evolved', { rot: 1.5 }); const x0 = c.x, y0 = c.y, f = c.f, k = c.hh;
          VX.custom((o, ctx) => { const s = S(y0), a = Math.min(1, o.t / 6) * 0.45; ctx.save(); ctx.strokeStyle = 'rgba(' + NC + ',' + a + ')'; ctx.lineWidth = 1.5 * s; ctx.setLineDash([6 * s, 5 * s]); ctx.beginPath(); ctx.moveTo(x0 + f * 0.4 * k, y0); ctx.lineTo(x0 + f * (D + 0.4) * k, y0); ctx.stroke(); ctx.restore(); }, lv >= 5 ? 78 : 62, 'g');
          const go = () => { for (let i = 0; i < 5; i++) c.later(i * 2, () => cutMark(x0 + f * (0.6 + i * D / 5) * k, y0, 0.3, rnd(-0.4, 0.4), 0.75, '255,200,120')); c.hit({ shape: 'line', x: x0, y: y0, len: D + 0.4, w: 0.45, m: 1.6, lv: 'heavy', kind: 'cut', col: NC }); };
          c.later(60, go); if (lv >= 5) c.later(76, go); } } },
    special_leave: { T: 38, run(c, t) { const lv = LVc(c), D = lv >= 3 ? 1.4 : 1.0, F = FT(c, 2), m = c.a.mvx;
        if (t === F) { narc(c, 'evolved', { rot: -0.3 }); nh(c, { m: 1.4 }); m.p = [c.x, c.y]; }
        if (t > F && t <= F + 12) { c.move(-D / 12, 0); H.hop = Math.sin((t - F) / 12 * Math.PI) * 0.3 * c.hh; } if (t === F + 13) { H.hop = 0; dustAt(c.x, c.y, 0.5);
          if (lv >= 5) { dustAt(c.x, c.y, 1.0); c.hit({ shape: 'circle', r: 1.2, m: 0.8, lv: 'heavy', kind: 'blunt', kb: 1.5, col: NC }); } } } } };
  /* --- 秘傳 --- */
  const HN = {
    n_tendan: ['dawn_draw', 'retreat_peak', 'falling_ridge', (c, t, C) => { const [r1, r2, r3] = C.rel;
      if (t === r1) { narc(c, 'evolved', { rot: 1.45, w: 1.9 }); c.hit({ shape: 'line', len: 2.2, w: 0.5, m: 0.8, lv: 'mid', kind: 'cut', col: NC }); }
      if (t > r1 && t < r3) { const u = (t - r1) / (r3 - r1); if (t < r2) c.move(-0.03, 0); H.hop = Math.sin(u * Math.PI) * 0.7 * c.hh; }
      if (t === r3) { H.hop = 0; narc(c, 'master', { rot: 1.2, z: 1.0, w: 2.4 }); const x = c.x + c.f * 1.2 * c.hh; c.later(2, () => { crackAt(x, c.y, 'l', 60); VX.s2('fx_pillar', { x, y: c.y, k: 0.9, life: 14, add: 1, a: 0.85 }); VX.debris2 && VX.debris2({ x, y: c.y, n: 6, spd: 1 }); SC.shake = Math.max(SC.shake || 0, 3); });
        c.hit({ shape: 'circle', x, y: c.y, r: 1.6, m: 3.0, lv: 'hiden', kind: 'cut', col: NC }); } }],
    n_guruma: ['advancing_weight', 'back_turn', 'sinking_charge', (c, t, C) => { const [r1, r2, r3] = C.rel;
      if (t < r1) c.move(0.05, 0); if (t === r1) { narc(c, 'basic', { rot: -0.2 }); nh(c, { m: 0.8 }); }
      if (t === r2) { narc(c, 'master', { rot: 0.2 }); narc(c, 'master', { dx: -0.6, f: -c.f, rot: 0.2 }); c.hit({ shape: 'circle', r: 1.5, m: 1.0, lv: 'mid', kind: 'cut', col: NC }); }
      for (let i = 0; i < 3; i++) if (t === r3 + i * 6) { narc(c, 'evolved', { rot: 0.2, w: 1.9 }); narc(c, 'evolved', { dx: -0.6, f: -c.f, rot: 0.2, w: 1.9 }); dustAt(c.x, c.y, 0.7); c.hit({ shape: 'circle', r: 1.7, m: 0.9, lv: i === 2 ? 'hiden' : 'heavy', kind: 'cut', col: NC }); } }],
    n_dangaku: ['planted_break', 'dragging_line', 'falling_ridge', (c, t, C) => { const [r1, r2, r3] = C.rel, m = c.a.mvx;
      if (t === r1) { crackAt(c.x + c.f * 0.6 * c.hh, c.y, 'm', r3 - r1 + 20); dustAt(c.x + c.f * 0.6 * c.hh, c.y, 0.6); c.hit({ shape: 'circle', x: c.x + c.f * 0.6 * c.hh, y: c.y, r: 1.0, m: 0.8, lv: 'mid', kind: 'blunt', col: NC }); }
      if (t > r1 && t < r3) { c.move(0.04, 0); if (t % 5 === 0) { (m.pts = m.pts || []).push([c.x + c.f * 0.7 * c.hh, c.y]); crackAt(c.x + c.f * 0.7 * c.hh, c.y, 's', r3 - t + 20); } }
      if (t === r3) { narc(c, 'master', { rot: 1.1, z: 0.8, w: 2.0 }); (m.pts || []).forEach(([x, y], i) => c.later(i * 2, () => { VX.s2('fx_crack_glow_s', { x, y, k: 0.9, sy: 0.5, l: 'g', life: 20, a: 0.95 }); VX.debris2 && VX.debris2({ x, y, n: 2, spd: 0.6 }); c.hit({ shape: 'circle', x, y, r: 0.7, m: 0.7, lv: 'heavy', kind: 'blunt', col: NC }); })); SC.shake = Math.max(SC.shake || 0, 2); } }],
    n_haou: ['low_ridge', 'advancing_weight', 'sinking_charge', (c, t, C) => { const [r1, r2, r3] = C.rel;
      if (t === r1) { narc(c, 'evolved', { rot: -0.1, z: 0.3 }); dustAt(c.x + c.f * c.hh, c.y, 0.7); nh(c, { m: 0.8, r: 1.6 }); }
      if (t > r1 && t < r2) c.move(0.05, 0); if (t === r2) { narc(c, 'basic', { rot: -0.2 }); nh(c, { m: 0.8 }); }
      if (t > r2 && t < r3 && t % 5 === 0) dustAt(c.x, c.y, 0.4 + (t - r2) / (r3 - r2) * 0.4);
      if (t === r3) { narc(c, 'master', { rot: 0.9, z: 0.8, w: 2.4 }); const x = c.x + c.f * 1.3 * c.hh; c.later(2, () => { crackAt(x, c.y, 'l', 60); VX.debris2 && VX.debris2({ x, y: c.y, n: 9, spd: 1.2, up: 1.4 }); dustAt(x, c.y, 1.2); SC.shake = Math.max(SC.shake || 0, 3); });
        c.hit({ shape: 'circle', x, y: c.y, r: 1.8, m: 3.0, lv: 'hiden', kind: 'blunt', kb: 2, col: NC }); } }],
    n_yuuhi: ['side_path', 'long_line', 'dawn_draw', (c, t, C) => { const [r1, r2, r3] = C.rel, m = c.a.mvx, SU = '255,140,70';
      if (t < r1) c.move(0, (G.IN.my || 0.6) * 0.04); if (t === r1) narc(c, 'basic', { rot: 0.1, a: 0.8 });
      if (t === r2) { m.x0 = c.x; m.y0 = c.y; m.f = c.f; const x0 = c.x, y0 = c.y, f = c.f, k = c.hh, L = 5;
        VX.custom((o, ctx) => { const s = S(y0), a = Math.min(1, o.t / 6) * 0.7; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(x0, y0, x0 + f * L * k, y0); g.addColorStop(0, 'rgba(' + SU + ',' + a + ')'); g.addColorStop(1, 'rgba(' + NC + ',0)'); ctx.fillStyle = g; ctx.fillRect(Math.min(x0, x0 + f * L * k), y0 - 0.55 * k - 1 * s, L * k, 2 * s); ctx.restore(); }, r3 - r2 + 4, 'o'); }
      if (t === r3 && m.x0 !== undefined) { narc(c, 'evolved', { rot: 1.45, w: 2.0 }); const { x0, y0, f } = m, k = c.hh; for (let i = 0; i < 8; i++) c.later(i * 2, () => cutMark(x0 + f * (0.6 + i * 0.6) * k, y0, 0.55, rnd(-0.2, 0.2), 0.9, i % 2 ? SU : '255,200,120'));
        c.hit({ shape: 'line', x: x0, y: y0, len: 5.2, w: 0.55, m: 3.0, lv: 'hiden', kind: 'cut', col: SU }); } }] };
  /* ================= 薙刀（青綠、風）＆ 槍（冷白藍、直線） ================= */
  const GC = '150,235,205', GE = '235,255,248', YC = '190,215,255', YE = '255,255,255';
  const grib = (c, o) => { o = o || {}; VX.ribbon(Object.assign({ x: c.x, y: c.y, face: c.f, r: 1.5, w: 0.34, sq: 0.45, sw: 6, life: 16, a0: -2.4, a1: 1.1, col: GC, edge: GE, trail: 2.4, shat: 6 }, o)); };
  const gwind = (c, r, n) => VX.wind({ x: c.x, y: c.y, r: r || 1.4, n: n || 4, life: 16, col: '200,255,235', face: c.f, spin: 0.35 });
  const gh = (c, o) => c.hit(Object.assign({ shape: 'sector', r: 1.6, arc: 2.6, m: 1.0, lv: 'mid', kind: 'cut', col: GC }, o));
  const ythr = (c, o) => { o = o || {}; VX.thrust(Object.assign({ x: c.x, y: c.y, face: c.f, len: 1.8, w: 0.2, cy: 0.55, ext: 2, life: 10, col: YC, edge: YE, tip: '255,230,160', lines: 1 }, o)); };
  const yh = (c, o) => c.hit(Object.assign({ shape: 'line', len: 1.9, w: 0.4, m: 1.0, lv: 'mid', kind: 'pierce', col: YC }, o));
  const strike = (c, e, m, col) => { const s = S(e.y), k = HH() * s; VX.bolt({ x0: e.x + rnd(-0.3, 0.3) * k, y0: e.y - 6 * k, x1: e.x, y1: e.y - 0.1 * k, life: 12, w: 3, br: 2, col: col || '200,220,255' });
    VX.s2('fx_sigil_raiden', { x: e.x, y: e.y, k: 0.5 * Math.min(1.6, e.ratio || 1), sy: 0.4, life: 20, l: 'g', add: 1, a: 0.9 }); G.damageOni(e, m * c.mul, true, false); VX.impact(e, 'hiden', 'cut', undefined, col || '200,220,255'); e.stun = Math.max(e.stun || 0, 20); c.a.mvx.hit = 1; };
  /* 拉回（通用，限 2.2～2.6H、非頭目、0.15 秒到身前 0.9H） */
  const pullTo = (c, R, col) => { const tx = c.x + c.f * 0.9 * c.hh; for (const e of G.E) { if (e.st === 'dead' || e.bb || e.boss || Math.hypot(e.x - c.x, (e.y - c.y) * 1.6) > R * c.hh) continue; const x0 = e.x, y0 = e.y; let n = 0;
      VX.custom((o, ctx) => { const s = S(e.y); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(' + col + ',' + (1 - o.t / o.life) * 0.6 + ')'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(e.x, e.y - 0.3 * HH() * s); ctx.lineTo(tx, c.y - 0.3 * HH() * s); ctx.stroke(); ctx.restore(); }, 9, 'o', { step: () => { if (n++ < 9 && e.st !== 'dead') { e.kb = 0; e.x += (tx - x0) / 9; e.y += (c.y - y0) / 9 * 0.5; } } }); } };
  const U0 = { g: Object.assign({}, MV2.U.naginata || {}), y: Object.assign({}, MV2.U.yari || {}) };
  /* --- 薙刀技能（修正 Lv5 說明效果） --- */
  const UG = {
    skill_enbu: { run(c, t) { U0.g.skill_enbu.run.call(this, c, t); const lv = LVc(c), n = 5 + (lv >= 3 ? 2 : 0); if (lv >= 5) for (let i = 0; i < n; i++) if (t === 4 + i * 6) { const d = G.RPG.d(); d.qi = Math.min(100, d.qi + 1); } } },
    skill_senpu: { T: 40, run(c, t) { const lv = LVc(c), r = lv >= 3 ? 2.0 : 1.54; if (t === 9) { grib(c, { a0: -2.9, a1: 1.5, r, w: 0.42, sw: 7 }); gwind(c, r, 6); gh(c, { r: r + 0.15, arc: 3.1, m: 1.4, lv: 'heavy', kb: 1.6 }); }
        if (lv >= 5 && t === 22) { gwind(c, 2.2, 6); pullTo(c, 2.6, '200,255,235'); } } },
    special_upright: { run(c, t) { U0.g.special_upright.run.call(this, c, t); if (LVc(c) < 5) return; const B = G.BOSS; if (!B || !B.proj) return;   // Lv5：擋下並反射遠程
        for (const p of B.proj) { if (p.dead || p.mine) continue; const dx = (p.x - H.x) * c.f; if (dx > 0 && dx < 1.6 * c.hh && Math.abs(p.y - H.y) < 0.6 * c.hh) { p.dead = 1; const src = p.e; VX.spark({ x: p.x, y: p.y, z: 0.6 * c.hh, n: 10, spd: 6, col: GE });
            if (src && src.st !== 'dead') c.shoot('arrow', { m: 1.5, home: src, turn: 0.3, spd: 0.6, col: GC, lv: 'heavy' }); c.a.mvx.hit = 1; } } } } };
  /* --- 槍技能 --- */
  const UY2 = {
    special_deny: { T: 124, run(c, t) { const lv = LVc(c); if (t === 1) c.a.T = lv >= 3 ? 184 : 124;   // 架槍頂住：靠近的敵人被平順擋在 1.6H 外（不再瞬移跳動）
        if (t === 1) VX.custom((o, ctx) => { const s = S(H.y), k = HH() * s, a = Math.min(1, o.t / 8, (o.life - o.t) / 10) * 0.45, x = H.x + o.f * 1.5 * k; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(x, H.y - 1.1 * k, x, H.y); g.addColorStop(0, 'rgba(' + YC + ',0)'); g.addColorStop(0.5, 'rgba(' + YC + ',' + a + ')'); g.addColorStop(1, 'rgba(' + YC + ',0)'); ctx.fillStyle = g; ctx.fillRect(x - 1.5 * s, H.y - 1.1 * k, 3 * s, 1.1 * k); ctx.restore(); }, c.a.T, 'o', { f: c.f });
        for (const e of G.E) { if (e.st === 'dead' || e.bb || e.boss) continue; const dx = (e.x - H.x) * c.f; if (dx > 0 && dx < 1.6 * c.hh && Math.abs(e.y - H.y) < 0.45 * c.hh) { e.x += (H.x + c.f * 1.6 * c.hh - e.x) * 0.35; if (t % 20 === 0) VX.spark({ x: H.x + c.f * 1.5 * c.hh, y: e.y, z: 0.5 * c.hh, n: 3, spd: 3, col: YE }); } }
        if (t === 30) c.a.mvx.hit = 1; } } };
  /* --- 秘傳（薙刀 5、槍 5）：一段一重點，沿用原本程式特效 --- */
  const HG = {
    g_kuen: ['retreat_swallow', 'fan_sweep', 'reverse_whirl', (c, t, C) => { const [r1, r2, r3] = C.rel;
      if (t < r1) c.move(-0.04, 0); if (t === r1) { MV2.swallow && MV2.swallow(c, 2); gh(c, { m: 0.6 }); }
      if (t === r2) { grib(c, { a0: -2.9, a1: 1.5, r: 1.8, w: 0.4, sw: 7 }); gwind(c, 1.8, 5); gh(c, { r: 1.9, arc: 3.1, m: 1.0 }); }
      if (t === r3) { grib(c, { a0: Math.PI, a1: -Math.PI * 1.03, r: 1.7, w: 0.4, sw: 8, life: 18 }); VX.custom(() => {}, 60, 'o', { step: (o, tt) => { if (tt % 8 === 0) gwind(c, 1.8, 5); if (tt % 15 === 0) c.hit({ shape: 'circle', r: 1.8, m: 0.4, lv: tt >= 45 ? 'hiden' : 'mid', kind: 'cut', col: GC }); } }); } }],
    g_ranyou: ['around_diagonal', 'reverse_leaf', 'low_leaf', (c, t, C) => { const [r1, r2, r3] = C.rel;
      if (t === r1) { grib(c, { a0: -2.4, a1: 1.1, rot: -0.3 }); MV2.leaves && MV2.leaves(c, 4); gh(c, { m: 0.8 }); }
      if (t === r2) { grib(c, { a0: 1.2, a1: -1.9, sq: 0.9 }); MV2.leaves && MV2.leaves(c, 4); gh(c, { m: 0.8, launch: 24 }); }
      if (t === r3) { grib(c, { a0: -2.9, a1: 1.5, r: 1.9, sq: 0.3, cy: 0.3, w: 0.42 }); MV2.leaves && MV2.leaves(c, 10); gh(c, { r: 2.0, arc: 3.1, m: 1.6, lv: 'hiden', slow: 40 }); } }],
    g_fuujin: ['gliding_wing', 'reverse_leaf', 'sinking_leaf', (c, t, C) => { const [r1, r2, r3] = C.rel;
      if (t < r1) { c.move(0.09, 0); if (t % 3 === 0) c.ghost(8); } if (t === r1) { grib(c); gh(c, { m: 0.7 }); }
      if (t === r2) { grib(c, { a0: 1.2, a1: -1.9, sq: 1 }); gh(c, { m: 0.8, launch: 40 }); }
      if (t > r2 && t < r3) H.hop = Math.sin((t - r2) / (r3 - r2) * Math.PI) * 0.5 * c.hh;
      if (t === r3) { H.hop = 0; grib(c, { a0: -2.0, a1: 0.9, sq: 1, r: 1.7, w: 0.44 }); const x = c.x + c.f * 0.9 * c.hh; VX.s2('fx_dust', { x, y: c.y, k: 0.9, sy: 0.6, life: 20, a: 0.8 }); gwind(c, 2.0, 7); SC.shake = Math.max(SC.shake || 0, 2); c.hit({ shape: 'circle', x, y: c.y, r: 1.6, m: 2.2, lv: 'hiden', kind: 'cut', kb: 1.4, col: GC }); } }],
    g_sougetsu: ['side_wave', 'fan_sweep', 'wide_leaf', (c, t, C) => { const [r1, r2, r3] = C.rel;
      if (t < r1) c.move(0, (G.IN.my || 0.6) * 0.04); if (t === r1) { grib(c, { rot: 0.2 }); gh(c, { m: 0.7 }); }
      if (t === r2) { grib(c, { a0: -2.9, a1: 1.5, r: 1.8 }); gh(c, { r: 1.9, m: 0.9 }); }
      if (t === r3) { grib(c, { a0: -2.9, a1: 1.5, r: 2.0, w: 0.4, rot: -0.25 }); grib(c, { a0: -2.9, a1: 1.5, r: 2.0, w: 0.4, rot: 0.25, face: -c.f }); gwind(c, 2.0, 6); c.hit({ shape: 'circle', r: 2.1, m: 2.0, lv: 'hiden', kind: 'cut', col: GC }); } }],
    g_narukami: ['wing_brace', 'fan_sweep', 'reverse_whirl', (c, t, C) => { const [r1, r2, r3] = C.rel;
      if (t === r1) gwind(c, 1.2, 5); if (t === r2) { grib(c, { a0: -2.9, a1: 1.5, r: 1.8 }); gh(c, { r: 1.9, m: 0.9 }); }
      if (t === r3) { grib(c, { a0: Math.PI, a1: -Math.PI * 1.03, r: 1.7, sw: 8 }); c.hit({ shape: 'circle', r: 1.8, m: 0.8, lv: 'mid', kind: 'cut', col: GC }); near3(c, 3).forEach((e, i) => c.later(6 + i * 7, () => { if (e.st !== 'dead') strike(c, e, 1.4); })); } }] };
  const HY2 = {
    y_hyakusen: ['tip_probe', 'double_thrust', 'focused_point', (c, t, C) => { const [r1, r2, r3] = C.rel;
      if (t === r1) { ythr(c, { len: 1.6 }); yh(c, { m: 0.6 }); }
      if (t === r2 || t === r2 + 4) { ythr(c, { ang: t === r2 ? -0.06 : 0.06 }); yh(c, { m: 0.6 }); }
      if (t > r2 + 6 && t < r3 && (t - r2) % 3 === 0) { ythr(c, { len: 1.8, w: 0.14, life: 6, ang: rnd(-0.12, 0.12), cy: 0.55 + rnd(-0.08, 0.08), lines: 0 }); yh(c, { m: 0.2, lv: 'light' }); }
      if (t === r3) { ythr(c, { len: 2.6, w: 0.3, life: 14, ext: 3 }); const hs = yh(c, { len: 2.7, m: 2.2, lv: 'hiden', kb: 1.2 }); hs.forEach(e => VX.ring({ x: e.x, y: e.y, z: (e.ratio || 1) * 0.55, sq: 1, r0: 0.1, r1: 0.6, life: 12, col: YC, lw: 0.05 })); } }],
    y_shoryu: ['rising_point', 'double_thrust', 'focused_point', (c, t, C) => { const [r1, r2, r3] = C.rel;
      if (t === r1) { ythr(c, { ang: -0.9, len: 1.5 }); yh(c, { ang: -0.9, m: 0.8, launch: 40, hw: 0.6 }); }
      if (t === r2 || t === r2 + 4) { ythr(c, { ang: -0.5 }); yh(c, { m: 0.6 }); }
      if (t === r3) { ythr(c, { ang: -1.0, len: 1.6, w: 0.28 }); yh(c, { ang: -1.0, m: 2.2, lv: 'hiden', launch: 60, hw: 0.7 }); const x0 = c.x + c.f * 0.9 * c.hh, y0 = c.y, f = c.f, k = c.hh;
        MV2.dragon && MV2.dragon(tt => tt <= 0 ? [x0, y0, 0] : [x0 + f * Math.sin(tt * 0.22) * 0.35 * k, y0, Math.min(tt, 30) * 0.2 * k + Math.max(0, tt - 30) * 0.08 * k], { life: 44, len: 15, w: 0.42, pal: 'azure', fade: 32 }); } }],
    y_ryusei: ['long_pierce', 'side_gap', 'focused_point', (c, t, C) => { const [r1, r2, r3] = C.rel;
      if (t < r1) { c.move(0.1, 0); if (t % 3 === 0) c.ghost(8); } if (t === r1) { ythr(c, { len: 2.2 }); yh(c, { len: 2.3, m: 0.8 }); }
      if (t === r2) { ythr(c); yh(c, { m: 0.7 }); }
      if (t > r2 && t < r3) H.hop = Math.sin((t - r2) / (r3 - r2) * Math.PI) * 0.6 * c.hh;
      if (t === r3) { H.hop = 0; const x = c.x + c.f * 0.6 * c.hh; ythr(c, { ang: 1.2, len: 1.2, w: 0.3 }); VX.s2('fx_crack_m', { x, y: c.y, k: 0.8, sy: 0.5, l: 'g', life: 40, a: 0.9 }); VX.s2('fx_dust', { x, y: c.y, k: 0.9, sy: 0.6, life: 20, a: 0.8 }); SC.shake = Math.max(SC.shake || 0, 2);
        c.hit({ shape: 'circle', x, y: c.y, r: 1.4, m: 2.4, lv: 'hiden', kind: 'pierce', kb: 1, col: YC }); } }],
    y_kaiten: ['ground_sweep', 'shaft_gate', 'ground_sweep', (c, t, C) => { const [r1, r2, r3] = C.rel;
      const sweep = (lv, m) => { grib(c, { a0: Math.PI, a1: -Math.PI * 1.03, r: 1.6, w: 0.3, sw: 8, col: YC, edge: YE, cy: 0.3 }); VX.s2('fx_dust', { x: c.x, y: c.y, k: 0.9, sy: 0.6, life: 18, a: 0.7 }); c.hit({ shape: 'circle', r: 1.7, m, lv, kind: 'blunt', kb: 1.0, col: YC }); };
      if (t === r1) sweep('mid', 0.8);
      if (t === r2) { VX.spark({ x: c.x + c.f * 0.4 * c.hh, y: c.y, z: 0.6 * c.hh, n: 8, spd: 5, col: YE }); for (const e of G.E) if (e.st !== 'dead' && !e.boss && Math.hypot(e.x - c.x, (e.y - c.y) * 1.6) < 1.6 * c.hh) e.stun = Math.max(e.stun || 0, 30); }
      if (t === r3) sweep('hiden', 2.0); }],
    y_bakuryu: ['intercept_thrust', 'pulling_retreat', 'shaft_break', (c, t, C) => { const [r1, r2, r3] = C.rel;
      if (t === r1) { ythr(c); yh(c, { m: 0.7 }); }
      if (t === r2) { pullTo(c, 2.4, YC); c.move(-0.05, 0); }
      if (t === r3) { ythr(c, { len: 1.4, w: 0.34, life: 12 }); const x = c.x + c.f * 0.8 * c.hh; VX.spark({ x, y: c.y, z: 0.6 * c.hh, n: 12, spd: 6, col: YE }); VX.s2('fx_dust', { x, y: c.y, k: 0.7, sy: 0.6, life: 18, a: 0.7 }); SC.shake = Math.max(SC.shake || 0, 2);
        c.hit({ shape: 'circle', x, y: c.y, r: 1.3, m: 2.4, lv: 'hiden', kind: 'blunt', kb: 2.0, stun: 40, col: YC }); } }] };
  const SET = { yumi: { N: NY, M: MY, U: UY, H: HY }, teppo: { N: NT, M: MT, U: UT, H: HT }, katana: { N: null, M: MK, U: UK, H: HK }, nodachi: { N: NN, M: MN, U: UN, H: HN }, naginata: { N: null, M: {}, U: UG, H: HG }, yari: { N: null, M: {}, U: UY2, H: HY2 } }, ORIG = {};
  function apply() { for (const wid in SET) { const S0 = SET[wid], O = ORIG[wid] = ORIG[wid] || { N: MV2.N[wid], D: {}, U: {} }, want = on(wid);
      for (const k in S0.M) if (!(k in O.D)) O.D[k] = MV2.D[wid][k]; for (const k in S0.U) if (!(k in O.U)) O.U[k] = MV2.U[wid] && MV2.U[wid][k];
      if (S0.N) MV2.N[wid] = want ? S0.N : O.N;
      for (const k in S0.M) if (S0.M[k] && O.D[k]) MV2.D[wid][k] = want ? Object.assign({}, O.D[k], S0.M[k]) : O.D[k];
      for (const k in S0.U) if (S0.U[k] && MV2.U[wid] && O.U[k]) MV2.U[wid][k] = want ? Object.assign({}, O.U[k], S0.U[k]) : O.U[k];
      if (W.curId() === wid) hiden(want, wid, S0.H); } }
  let lastKey = '';
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0.apply(this, arguments); const key = labOn() + '|' + LAB.neu + '|' + W.curId(); if (key !== lastKey) { lastKey = key; try { apply(); } catch (x) { console.warn('lab', x); } } panel(); if (!H.act) { LAB.jz = 0; if (on() && !(H._koF > 0)) H.hop = 0; } };   /* 被打飛在空中（_koF）：高度由 26 airStep 管，受擊動作播完也不會一下子掉回地面 */

  /* ---------- 試做面板（DOM） ---------- */
  let P = null;
  function play(k, id) { const d = G.RPG.d(); d.qi = 100; d.wsk = d.wsk || {}; G.H.cd = {}; G.H.act = null; G.H.st = 'idle'; G.H.hidenRdy = null; LAB.last = [k, id];
    if (k === 'n') { G.IN.atk = true; let i = 0; const nx = () => { if (++i < 3) G.STORY.later(26, () => { G.IN.atk = true; nx(); }); }; nx(); return; }
    if (k === 'sk') { const s = W.cur().SK[id]; d.wsk[W.key(id)] = LAB.lv; if (s.t === '奧義') G.IN.ult = true; else { W.slots().A = id; G.IN.skA = true; } }
    if (k === 'mv') { W.setChain(0, 0, id); W.setChain(0, 1, null); W.setChain(0, 2, null); G.H.chainSt = null; G.IN.c1 = true; }
    if (k === 'hd') MV2.play(id); }
  function dummies() { for (const e of G.E) { e.hp = 0; e.st = 'dead'; e.alpha = 0; } G.E = []; const x = G.H.x + G.H.face * 220;
    for (let i = 0; i < 3; i++) { const p = SC.snap ? SC.snap(x + G.H.face * i * 70, G.H.y + (i - 1) * 24, 'walk', 200) : null; const e = G.spawnOni(p ? p[0] : x, p ? p[1] : G.H.y, 0, 5, 'akaoni'); e.hp = e.hpMax = 99999; e.atk = 0; e.delay = 0; e.spd = 0; } }
  function panel() { const show = false && G.mode === 'play' && !(G.MENU && G.MENU.open);
    if (!P) { if (!show) return; P = document.createElement('div'); P.id = 'lab';
      P.style.cssText = 'position:fixed;right:calc(var(--sar) + 6px);top:calc(var(--sat) + 52px);width:200px;max-height:calc(100% - 120px);overflow:auto;background:rgba(14,10,12,.86);color:#f3e8d2;font:600 12px "Noto Sans TC",sans-serif;border:1px solid rgba(227,194,122,.5);border-radius:8px;padding:6px;z-index:4;touch-action:pan-y;';
      ['pointerdown', 'pointerup', 'touchstart', 'wheel'].forEach(ev => P.addEventListener(ev, e => e.stopPropagation(), { passive: true })); document.body.appendChild(P); P._k = ''; }
    P.style.display = show ? 'block' : 'none'; if (!show) return;
    const wp = W.cur(), key = wp.id + LAB.neu + LAB.lv; if (P._k === key) return; P._k = key; const ok = DONE.includes(wp.id);
    const b = (t, f, hi) => { const x = document.createElement('button'); x.textContent = t; x.style.cssText = 'display:block;width:100%;margin:2px 0;padding:6px 4px;border:1px solid rgba(227,194,122,.35);border-radius:5px;background:' + (hi ? 'rgba(227,194,122,.35)' : 'rgba(255,255,255,.06)') + ';color:#f3e8d2;font:inherit;text-align:left;'; x.onclick = f; return x; };
    const row = L => { const r = document.createElement('div'); r.style.cssText = 'display:flex;gap:3px;'; L.forEach(x => { x.style.flex = '1'; x.style.textAlign = 'center'; r.appendChild(x); }); return r; };
    const h = t => { const x = document.createElement('div'); x.textContent = t; x.style.cssText = 'color:#e3c27a;margin:6px 0 2px;'; return x; };
    P.innerHTML = ''; P.appendChild(h('招式試做・' + wp.n + (ok ? '' : '（此武器尚未試做）')));
    /* r3.563：拿掉「新版／舊版」切換（一律新版；舊版招式之後逐武器清除） */
    P.appendChild(row([1, 3, 5].map(v => b('Lv' + v, () => { LAB.lv = v; }, LAB.lv === v))));
    P.appendChild(row([b('放靶', dummies), b('重播', () => LAB.last && play(...LAB.last))]));
    P.appendChild(h('普攻')); P.appendChild(b('普攻三段', () => play('n', 'N')));
    P.appendChild(h('招式')); for (const id in wp.MV) P.appendChild(b(wp.MV[id].n, () => play('mv', id)));
    P.appendChild(h('技能・特技・奧義')); for (const id in wp.SK) P.appendChild(b(wp.SK[id].n + '（' + wp.SK[id].t + '）', () => play('sk', id)));
    P.appendChild(h('秘傳')); for (const hd of MV2.HD[wp.id] || []) P.appendChild(b(hd.n, () => play('hd', hd.id))); }
}));
