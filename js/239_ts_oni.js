/* ==========================================================================
 * 檔案    : js/239_ts_oni.js
 * 版本    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.713.0  (2026-12-12)　報告收尾：開場先提失蹤、田埂、狐嫁停頓、筆跡伏筆、立約殿與尾聲精簡、城戰喘息、心結兩套門檻、外傳接回主線、守島碑、旅途日誌、雪與道滿等重逢後才在場
 * 舊版    : r3.637.0  (2026-12-10)　主角增益／減益圖示：名字右邊一排換新圖（S4～S6），剩 2 秒閃爍；新增主角減益（詛咒、束縛、被咬住、魅惑、緩速、定身）；點血條浮窗加圖示、減益排最前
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
 * ========================================================================== */
'use strict';
(function () {
  const B = G.BOSS; if (!B || !B.api) return;
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM, F = () => G.SAVE.data.flags;
  const { play, sc, lane, circle, inLane, inCircle, hit, S, sgn, begin, end, TK, HH } = B.api, rndA = B.api.rnd;
  const UK = 'b_ts_oni', U = () => A.get(UK), K = 0.34;
  const CL = (e, n) => { const u = U(); return u && (u.act[e.actor + '_' + n] || u.act[n]); };
  const C0 = n => { const u = U(); return u && u.act[n]; };
  const msT = (c, fi) => { if (!c) return 30; let ms = 0; for (let i = 0; i < fi && i < c.f.length; i++) ms += c.f[i][6]; return Math.max(1, Math.round(ms / TK)); };
  const durT = c => c ? Math.round(A.dur(c) / TK) : 30;
  const evT = (c, j) => c ? msT(c, (c.evs || [c.ef])[j || 0]) : 30;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const TKON = () => !!(G.TK && G.TK.LIVE && G.TK.LIVE.on);
  const say = (t, who) => G.DLG.start([{ who: who || '窟之鬼王', text: t }]);   /* r3.490.0：原本「鬼王」→ 被當成本篇的鬼王（半身像、對話登場圖都錯）；窟之鬼王沒有半身像 */
  const ARENA = [950, 640];
  const units = enc => enc.units, head = enc => enc.units.find(u => u.actor === 'ioh'), body = enc => enc.units.find(u => u.actor !== 'ioh');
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
      step(e, m) { const v = e.enc.v, b = body(e.enc); if (!b || !alive(b)) return true; const curve = [0, 0.07, 0.15, 0.25, 0.37, 0.5, 0.62, 0.74, 0.84, 0.92, 0.97, 1], q0 = Math.min(1, m.t / S(1.6)), qi = q0 * 11, q = curve[Math.floor(qi)] + (curve[Math.min(11, Math.floor(qi) + 1)] - curve[Math.floor(qi)]) * (qi % 1);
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
  (function hkT() { const PY = G.PARTY; if (!PY || !PY.tap) return setTimeout(hkT, 80); const tp0 = PY.tap; PY.tap = function (p) { if (mash()) return true; if (BT && p.x >= BT.x && p.x <= BT.x + BT.w && p.y >= BT.y && p.y <= BT.y + BT.h) { shootBow(); return true; } return tp0.apply(this, arguments); }; })();
  addEventListener('keydown', ev => { if (!B.enc || B.enc.id !== 'ts_oni') return; if (mash()) return; if ((ev.key === 'f' || ev.key === 'F') && on()) shootBow(); });
  addEventListener('pointerdown', () => { mash(); }, true);

  /* ---------- 百合若之兜（名物：頭部） ---------- */
  (function hkMB() { const MB = G.MEIBUTSU; if (!MB || !MB.UQ) return setTimeout(hkMB, 80);
    MB.UQ.ts_kabuto = ['百合若之兜', 'head', null, ['hp', 'def', 'atk', 'crit', 'hp'], [['zan', 3], ['goho', 3]], '對頭目傷害 +15%；被抓住、咬住、定身的時間減半'];
    const dm = G.damageOni; G.damageOni = function (e, m) { if (MB.ON().ts_kabuto && e && (e.bb || e.boss) && !(arguments[4] && (arguments[4].party || arguments[4].rune))) arguments[1] = m * 1.15; return dm.apply(this, arguments); };
    (function hs() { if (!G.heroStep) return setTimeout(hs, 60); const h0 = G.heroStep; G.heroStep = function () { if (MB.ON().ts_kabuto && G.H._stn > 0 && (G.t & 1)) G.H._stn--; return h0.apply(this, arguments); }; })(); })();
  const giveKabuto = () => { const MB = G.MEIBUTSU, R0 = G.RPG; if (!MB || F().ts_kabuto_got) return; const it = MB.make('ts_kabuto', R0.effLv ? R0.effLv() : R0.d().lv); if (!it) return; R0.addItem(it); F().ts_kabuto_got = 1; G.SAVE.markDirty(); G.UI.banner('取得　百合若之兜', '頭部：對頭目傷害提升、被定住的時間減半'); };

  /* ---------- 結局後：對馬、壹岐常駐妖怪 ---------- */
  const FOES = { T01: ['ts_yuan_spear', 'ts_yuan_bow', 'ts_yuan_bomb', 'skel'], T02: ['qiongqi', 'taowu', 'ts_yuan_spear', 'ts_yuan_bow'], T03: ['hundun', 'xingtian', 'ts_yuan_spear', 'ts_yuan_bomb'],
    T04: ['hone_onna', 'fuhai', 'ts_yuan_spear', 'ts_yuan_bow'], T05: ['skel', 'gashadokuro', 'hanba', 'skelred'], T06: ['gaki', 'onryo', 'taotie', 'gaki'] };
  (function hkS() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkS, 60); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); try { if (FOES[id] && F().ts_end) { const d = SC.def; d.foes = FOES[id];   /* 先載圖，載好才改成一般地圖並出怪（02_scene 進圖當下就會出怪，圖沒好會變成赤鬼） */
        if (G.ASSET && G.ASSET.enemies) G.ASSET.enemies(FOES[id]); let n = 0; const wt = () => { if (SC.id !== id || B.enc) return; if (!FOES[id].every(t => G.enemyUnit(t)) && ++n < 30) return setTimeout(wt, 200); const d = SC.def; d.safe = false; d.spawn = [3, 5]; if (!G.E.some(e => e.st !== 'dead')) SC.autoSpawn(); }; setTimeout(wt, 200); } } catch (x) {} return r; }; })();

  /* ============================ 第 11～12 場 ============================ */
  const Q = G.QST; if (!Q || !Q.add) return;
  const act = Q.act, s2 = (who, text) => ({ who, text }), nar = t => ({ who: '', text: t }), 蒼 = t => s2('蒼真', t), 鬼 = t => s2('窟之鬼王', t), 雪 = t => s2('小雪', t);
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
      { t: 'goto', map: 'T06', text: '進入鬼窟古墓', lines: [nar('（巨石堆成的石室。冰冷、潮濕。深處的石棺台上，一顆巨大的鬼頭浮在半空。）'), nar('（鬼頭咬著一頂破舊的頭盔。底下，灰黑色的身體正一節一節長出來。）'),
        鬼('……武士。'), 鬼('武士的味道！'), 鬼('百合若……百合若在哪裡！'), 鬼('我的頭，還記得他頭盔的味道！'), 蒼('他不在了。很久以前就不在了。'), 鬼('騙人！騙人！那你是誰？！你也是武士！'), 鬼('那就你來還！')] },
      bossStep,
      { t: 'cut', map: 'T06', lines: [nar('（頭落地，咬著的頭盔滾到蒼真腳邊。）'), 鬼('……那個武士……最後，也是這樣看著我的……'), 鬼('……好累。讓我……睡……'), nar('（鬼頭與身體化成灰。石室安靜下來。）'),
        act(giveKabuto), flag('ts_oni'), nar('（離開古墳時，樋詰城方向亮起一道光，像有人放下了弓。）'), go('hub_shrine')] },
      { t: 'talk', map: 'hub_shrine', at: 'xue_stand', name: '小雪', pid: 'xue', text: '神社：和小雪回到神社', lines: Lx(雪('兩座島……都安靜了呢。'), 蒼('嗯。都安靜了。'), 雪('那些亡魂，都去休息了吧。'), 蒼('都去休息了。'), 雪('……七百年。'),
        雪('我想在神社替他們立一塊小碑。不寫名字……寫「守島的人」。'), () => gdTrue() ? [s2('雪', '守過的人，都不該被忘記。'), s2('道滿', '……我來刻。')] : [s2('白丸', '我幫忙挖洞。')],
        moment({ shiro: '亡魂不是在等敵人。是在等有人說「可以了」。', kuzuha: '蚩尤最後在笑耶。被打敗了還笑……好奇怪，可是我有點懂。', ibaraki: '那個鬼頭，到最後都還在找斬他的人。……我以前也是。找到以後，才發現沒什麼好找的。',
          hayate: '對馬的風，最後變成從海上吹來的了。很舒服。', shion: '海鳥回來了。……那就好。', yorimitsu: '百合若的兜，我會好好保管。武士的債，總要有人替他收尾。', enno: '前鬼說他也想要一頂頭盔。我說，你先把角收起來再說。', takemikazuchi: '大陸的戰神，被一輛車打敗兩次。……我會記住這個教訓。' }),
        雪('……我們回家了。'), 雪('下次出海，不打仗了，就只去看海鳥。'), act(() => { F().ts_end = 1; G.SAVE.markDirty(); G.STORY.later(30, () => G.UI.banner('外傳　對馬・壹岐篇　完', '兩座島開放自由探索')); })) }] });
  G.TSONI = { shootBow, giveKabuto, FOES };
})();
