/* ==========================================================================
 * 神諭之地 重製版 — 26_boss.js
 * Version : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.859.0  (2026-12-28)　天下爭霸：三女神拆成三名武將、半身像換大圖、頭像方向、大型武將合戰大小、研究數量照研究所等級、談判重做（可要地、要名物）
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 *           ・預兆期間（該頭目自己放的危險區還沒結束）出招與動畫以 tk 倍速進行：普通～困難 1/1.35、修羅／無間 1/1.15
 *           ・收招後多 0.2 秒破綻；出招間隔（enc.cd）×1.2（修羅以上 ×1.1）。小頭目（mb_）、隱藏頭目（h_／t_）已另外調過，不套用
 * 舊版    : r3.19.2  （r3.19.2：頭目也會改打誘敵分身）
 * 舊版    : r3.10.0  (2026-11-13)
 * 變更    : r3.10.0 頭目依仇恨選目標（G.BTGT 代理：頭目讀 H.x/H.y＝目前目標）；範圍招判定主角與夥伴，打到誰扣誰。
 * 變更    : r3.9.0 擊敗時呼叫 G.BOSS.onEnd(enc)（夥伴信物掉落用）。
 * 變更    : r3.9.0 actor 可各自指定 unit（不同圖集的雙小頭目）；頭目可宣告 extra（額外圖集，如源義經的四天王），進場時一併載入。
 * 變更    : r3.8.9 頭目可宣告 foes（召喚用小怪），進場時一併載入圖集。
 * 變更    : r3.8.7 掛勾：drawSelf（整隻自繪，如八岐蛇頭）。
 * 變更    : r3.8.4 掛勾：underBody（本體下層，如九尾尾巴）、preDamage（命中前攔截，如分身）、idle（自訂待機）、nobar（隱藏頭頂血條）。
 * 變更    : r3.8.1 框架通用化：各頭目以 G.BOSS.reg(id, def) 註冊（原圖朝向 nat、片段後綴 dir／brk、自有招式 mv、指揮 director、
 *           受傷 onDamage、額外繪製 drawUnder／drawOver、地圖對應 map）；章節頭目地圖改由 18_world 呼叫 G.BOSS.mapStart。
 * 變更    : r3.8.0 新增。P3 頭目框架＋鎌鼬三兄弟（第一章・風口河灘）。
 *           ‧ 圖集 a/p/b_<id>.json（P3 game_size 逐幀、原毫秒、逐格錨點）；原圖面向左 → 面右時鏡像。
 *           ‧ 招式三段：預兆（地面紅色危險區）→ 出手（判定只成立一次）→ 收招（破綻）。
 *           ‧ 階段：三人分工（一次只一人進攻，補藥不佔名額）→ 兩人接力 → 最後一人用必殺 → 無間＋血量<15% 鎌鼬嵐。
 *           ‧ 長兄大鎌可破壞（暈眩中累積傷害）；三弟補藥 3 瓶、受擊即中斷；次兄投鎌時尾端無刃、回收後復位。
 * 依賴    : 00_core、12_anim、02_scene、03_actors（oniStep／drawOni／damageOni／hurtHero／drawLoot）、04_ui。
 * 介面    : G.BOSS.start(id, {x,y,lv,diff,onWin})、G.BOSS.force(actor, move)（測試用）、G.BOSS.load(id)。
 * ========================================================================== */
'use strict';
(function () {
  /* 頭目目標代理：頭目讀 H.x／H.y 時取「本隻頭目依仇恨選定的目標」（主角或夥伴），其餘欄位仍是主角 */
  const HR = G.H; let BCUR = null, TCUR = null, ALLY = false;   /* r3.117.0：ALLY＝目前在處理友軍頭目（目標＝敵人、傷害打敵人、不畫預警、不動主角） */
  G.BTGT = new Proxy(HR, { get(t, k) { if ((k === 'x' || k === 'y') && BCUR && BCUR !== HR && BCUR.st !== 'down') return BCUR[k]; const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; }, set(t, k, v) { if (ALLY || (BCUR && BCUR.tkU)) return true; t[k] = v; return true; } });
  const ctx = G.ctx, H = G.BTGT, SC = G.SC, A = G.ANIM, TK = 1000 / 60, HH = () => G.HERO_H;
  const foes = () => G.E.filter(o => o.st !== 'dead' && o.hp > 0 && !o.train && !o.ally && !o.doll && !o.tkHold && !(o.body && o.body.tkHold) && o.alpha !== 0);
  const allyTgt = e => { let b = null, bd = 1e9; for (const o of foes()) { const d = Math.hypot(o.x - e.x, (o.y - e.y) * 1.6); if (d < bd) { bd = d; b = o; } } return b; };
  const malT = e => { if (!e || e.ally || !G.MALLY) return null; if (!(G.t < (e._mtT || 0))) { e._mtT = G.t + 90; e._mt = null; const L = mal(); if (L.length) { let b = null, bd = HR.hp > 0 ? Math.hypot(HR.x - e.x, (HR.y - e.y) * 1.4) : 1e9; for (const s of L) { const d = Math.hypot(s.x - e.x, (s.y - e.y) * 1.4); if (d < bd) { bd = d; b = s; } } e._mt = b; } }
    const t = e._mt; return t && G.MALLY.list.includes(t) && t.st !== 'dead' && t.hp > 0 && !t.off ? t : null; };   /* r3.808.0：頭目也打最近的（主角或地圖盟友），每 1.5 秒重選 */
  const tgtOf = e => e && e.ally ? (allyTgt(e) || HR) : (e && G.BOSS.tkTgt && G.BOSS.tkTgt(e)) || malT(e) || (G.PARTY && (G.PARTY.list.length || (G.DECOY && G.DECOY())) ? G.PARTY.targetOf(e) : HR);   // r3.19.2：誘敵分身
  let IN = [], INT = -1;   // 本格範圍判定命中的對象（主角／夥伴）
  const rnd = (a, b) => a + Math.random() * (b - a), sgn = v => (v < 0 ? -1 : 1);
  const B = G.BOSS = { enc: null, fx: [], tg: [], zones: [], proj: [], props: [], allies: [], ALLYBAN: { kyubi: ['clone', 'tamamo'] } };
  /* r3.826：天下爭霸合戰中，我方頭目武將出招時不顯示本傳給玩家的提示（「站到生那一側」「推出瞬間架勢」等），那是對付敵方頭目的說明 */
  B.allyNow = () => !!((TCUR && TCUR.ally) || ALLY);
  (function hkB() { const U = G.UI; if (!U || !U.banner || !U.toast) return setTimeout(hkB, 60); const bn = U.banner, ts = U.toast, mute = () => G.TK && G.TK.LIVE && G.TK.LIVE.on && B.allyNow();
    U.banner = function () { if (mute()) return; return bn.apply(this, arguments); }; U.toast = function () { if (mute()) return; return ts.apply(this, arguments); }; })();

  /* ---------------- 頭目定義 ---------------- */
  const DEF = {
    kama: { fxK: { spin_wake: 1.6, bamboo_impact: 1.4 },   /* r3.583.0：原招特效對照判定範圍放大 */
      /* r3.584.0：普攻（離主角最近的那隻出手、無地面警示）／衝刺近身／爆發（各兄弟用自己的招連發） */
      kit: { melee: e => ({ kama1: { an: e.broken ? 'spin' : 'ult', off: 1.0, r: 1.5, part: 'SL2', w: 2.0, P: ['#6fdcc0', '#e0fff6', '#0c2a22'], m: 0.8 },
          kama2: { an: 'bamboo', off: 1.0, r: 1.5, part: 'SL2', w: 1.8, P: ['#6fdcc0', '#e0fff6', '#0c2a22'], m: 0.75 },
          kama3: { an: 'fog', off: 0.9, r: 1.3, n: 1, part: 'TH1', w: 1.4, P: ['#a24bff', '#f3dcff', '#24143a'], m: 0.6 } })[e.actor],
        close: { an: 'run', at: 0.22, max: 4.0, v: 26 },
        burst: { name: '鎌鼬　疾風連斬！', seq: e => ({ kama1: ['spin', '__pause', 'spin'], kama2: ['boom', 'boom', 'bamboo'], kama3: ['fog', 'fog'] })[e.actor] || ['__pause'] } },
      name: '鎌鼬三兄弟', sub: '守護風路的三兄弟', unit: 'b_kama', hpK: 4, atkK: 1, nat: -1, dir: 'left3q', brk: 'sickle_broken',
      actors: [
        { id: 'kama1', name: '長兄', size: 1.35, moves: ['spin'] },
        { id: 'kama2', name: '次兄', size: 1.25, moves: ['boom', 'bamboo'], p2: ['boom3'] },
        { id: 'kama3', name: '三弟', size: 1.1, moves: ['fog'] }] }
  };

  B.DEF = DEF; B.MAP = {};
  B.unitKey = at => { const D = /^b_/.test(at || '') && DEF[at.slice(2)]; return D ? D.unit : at; };   /* 武將表的 at（b_頭目代號）→ 圖集名；命運三女神三位共用一份圖集 */
  B.reg = (id, d) => { DEF[id] = d; for (const m of d.map || []) B.MAP[m] = id; };
  B.load = id => { if (G.MFX && !(G.TK && G.TK.LIVE && G.TK.LIVE.on)) G.MFX.need(id, DEF[id].vf);   /* 劇情模式：招式特效圖先載 */ return Promise.all([DEF[id].unit].concat(DEF[id].actors.map(a => a.unit).filter(Boolean)).map(k => A.load(k)).concat(G.MFX && G.MFX.wait && !TKON() ? [G.MFX.wait(id)] : [])); };   /* 特效圖也到齊才開打 */
  const U = e => A.get(e.unit);
  // 片段名稱：部位破壞狀態有專屬版本就用專屬版本（後綴依頭目：left3q／right3q、sickle_broken／dish_broken）
  function clip(e, n) { const u = U(e); if (!u) return null; const D = e.D, b = e.broken && D.brk && u.act[e.actor + '_' + n + '_' + D.brk + '_' + D.dir];
    return b || u.act[e.actor + '_' + n + '_' + D.dir] || u.act[e.actor + '_' + n] || u.act[n] || null; }
  const flip = (face, nat) => face * (nat || -1) < 0;   // 原圖朝向與目前朝向不同 → 鏡像
  function play(e, n, loop) { e.an = n; e.at = 0; e.aloop = !!loop; e.adur = 0; }
  const sc = e => HH() * e.size * SC.depth(e.y) / e.vh;
  const chestY = e => e.y - HH() * e.size * SC.depth(e.y) * 0.45;

  /* ---------------- 共用：特效、危險區、命中 ---------------- */
  function fx(e, n, x, y, o) { const r = clip(e, n); if (!r) return null; const f = Object.assign({ u: e.unit, r, n, x, y, s: sc(e), face: e.face, nat: e.D.nat, t: 0, life: Math.round(A.dur(r) / TK) }, o || {});
    const K = e.D.fxK && (e.D.fxK[n] || e.D.fxK[n.replace(/^[a-z]+_/, '')] || e.D.fxK['*']);   /* r3.583.0：'*' ＝該頭目全部特效 */ if (K) f.s *= K;
    if (B.fxNew && !(o && o.old) && B.fxNew(n, x, y, Math.max(...r.f.map(q => q[2] * (q[8] || 1))) * f.s * 0.8, f.face, Object.assign({}, o, { gy: y + Math.max(...r.f.map(q => (q[3] - q[5]) * (q[8] || 1))) * f.s * 0.92 }))) return f;   /* r3.592.0：可換新版的直接換（回傳的物件不入列＝舊圖不畫） */   /* r3.582.0：逐招特效倍率（各頭目 D.fxK，名稱可省略前綴） */
    B.fx.push(f); return f; }
  function lane(x0, y0, x1, y1, w, life, col) { const t = { k: 'lane', x0, y0, x1, y1, w, t: 0, life, col: col || '230,60,40', e: TCUR, ally: ALLY || !!(TCUR && TCUR.ally) }; B.tg.push(t); return t; }
  function circle(x, y, r, life, col) { const t = { k: 'circle', x, y, r, t: 0, life, col: col || '230,60,40', e: TCUR, ally: ALLY || !!(TCUR && TCUR.ally) }; B.tg.push(t); return t; }
  // 主角是否在線段帶內（y 方向壓扁，模擬斜俯視）
  const who = () => { if (ALLY) return foes(); const L = [HR]; if (G.PARTY) for (const P of G.PARTY.list) if (P.st !== 'down') L.push(P); for (const a of B.allies) for (const u of a.units) if (u.st !== 'dead') L.push(u); for (const s of mal()) L.push(s); if (B.whoX) for (const o of B.whoX()) L.push(o); return L; };   /* whoX：天下爭霸合戰的我方士兵（431） */
  const mal = () => (G.MALLY ? G.MALLY.list.filter(s => s.map === SC.id && s.st !== 'dead' && s.hp > 0 && !s.off) : []);   /* r3.806.0：地圖盟友（363 守結界等）也會被頭目的範圍招式打到 */
  const mark = L => { IN = L; INT = G.playT; return L.length > 0; };
  const HT9 = []; const htAdd = (x, y, r) => { if (TCUR) { HT9.push([G.t, x, y, r]); if (HT9.length > 24) HT9.shift(); } };   /* 最近的判定位置：安全網用來確認那個圈真的有打 */
  function inLane(x0, y0, x1, y1, w) { htAdd((x0 + x1) / 2, (y0 + y1) / 2, Math.hypot(x1 - x0, y1 - y0) / 2 + w); const dx = x1 - x0, dy = (y1 - y0) * 1.6, L2 = dx * dx + dy * dy || 1;
    return mark(who().filter(o => { const t = Math.max(0, Math.min(1, ((o.x - x0) * dx + (o.y - y0) * 1.6 * dy) / L2)); const px = x0 + dx * t, py = y0 * 1.6 + dy * t;
      return Math.hypot(o.x - px, o.y * 1.6 - py) < w; })); }
  const inCircle = (x, y, r) => htAdd(x, y, r) || mark(who().filter(o => Math.hypot(o.x - x, (o.y - y) * 1.6) < r));
  /* 夥伴／地圖盟友被頭目招式打中：跟主角一樣擊退、震飛（招式表有就照表，沒有照倍率：重招 2.2＋震飛 0.8、中 1.6、輕 1） */
  const akb = (e, o, m) => { if (!G.knockAlly || !e) return; let k = null; try { k = B.KBRULE && B.KBRULE.kbOf(e, m); } catch (x) {} if (!k) k = m >= 1.5 ? [2.2, 0.8] : m >= 1 ? [1.6, 0] : [1, 0]; G.knockAlly(o, e.x, e.y, k[0], k[1]); };
  /* 傷害：本格有範圍判定 → 打範圍內所有人；否則打目前目標 */
  const hit = (e, m) => { const L = INT === G.playT && IN.length ? IN : [BCUR || HR]; let r = false;
    for (const o of L) { if (!o) continue; if (B.tkHitOK && e && !B.tkHitOK(e, o)) continue;   /* 天下爭霸攻城戰：隔著牆、離太遠（瞬移、橫越全場的招）不算打中 */ if (ALLY || (e && e.ally)) { if (o === HR || o.ally || (G.PARTY && G.PARTY.list.includes(o))) continue; G.damageOni(o, m * 1.2 * (o.bb || o.boss ? 0.5 : 1), true, false, { party: e, atk: (e && e.tkAtk) || G.RPG.S.atk, crit: 10, critD: 150 }); r = true; continue; }   /* tkAtk＝天下爭霸武將自己的攻擊（431） */
      if (o.tkU) { B.hurtX(o.tkU, e.atk * m * 0.6, e, m); continue; }   /* 天下爭霸合戰的我方士兵 */
      if (o.ally) { if (o.tkInv > G.t) continue; const KZ9 = o.tks && e.tks && G.TK.KZ.TKS ? G.TK.KZ : null; let d9 = (KZ9 ? KZ9.TKS.dmg(e, o) : e.atk * m * 0.6) * (o.tkSh > G.t ? 0.6 : 1); if (KZ9) d9 = KZ9.preHit(o, d9); if (!d9) continue; o.hp = Math.max(0, o.hp - d9); if (KZ9) KZ9.aftHit(e, o, d9);   /* 天下爭霸：照攻擊、防禦 */ o.flash = 8; r = true; continue; }
      if (G.MALLY && G.MALLY.list.includes(o)) { G.MALLY.hurt(o, e.atk * m * 0.5); akb(e, o, m); continue; }   /* r3.806.0：打到地圖盟友（不回傳 true，避免主角被誤判擊退） */
      if (o === HR) { const h = G.hurtHero(e.atk * m, e.x); if (h && B.onHeroHit) try { B.onHeroHit(e, m); } catch (x) { console.warn('kb', x); } r = h || r; } else { const h = G.PARTY.hurt(o, e.atk * m, e.x, e); if (h) akb(e, o, m); r = h || r; } } IN = []; if (r && e && e.enc && e.mv !== undefined && !(B._sparkT && G.t - B._sparkT < 8) && G.MFX && G.MFX.ok) { B._sparkT = G.t; const o = L.find(q => q) || HR; mx('spark', e, { x: o.x, y: o.y - 0.5 * HH() * SC.depth(o.y), w: HH() * SC.depth(o.y) * 1.05 }); } return r; };   /* r3.671.0：打中主角後交給 B.onHeroHit 決定擊退／震飛 */
  function walkTo(e, tx, ty, sp) { const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy); if (d < sp) return true;
    const nx = e.x + dx / d * sp, ny = e.y + dy / d * sp * 0.7; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } else if (SC.walkable(nx, e.y)) e.x = nx; else return true;
    if (Math.abs(dx) > 3) e.face = sgn(dx); return false; }
  // 直線衝刺終點：沿路遇不可走就停
  function dashEnd(x, y, dx, dy, dist) { let ex = x, ey = y; const n = Math.ceil(dist / 8);
    for (let i = 1; i <= n; i++) { const px = x + dx * dist * i / n, py = y + dy * dist * i / n; if (!SC.walkable(px, py)) break; ex = px; ey = py; } return [ex, ey]; }
  function dirTo(e, maxDy) { let dx = H.x - e.x, dy = (H.y - e.y); const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d; dy = Math.max(-maxDy, Math.min(maxDy, dy)); const n = Math.hypot(dx, dy); return [dx / n, dy / n]; }

  /* ---------------- 招式 ----------------
   * 每招：{ go(e,m) 開始, step(e,m) 每格，回傳 true＝結束 }；m.t＝本招經過格數 */
  const S = s => Math.round(s * 60), BAMBOO = 1.6;   // 竹子道具相對本體放大（竹高約 2.4 個主角）
  const MV = {
    /* 長兄・旋風衝：伏低 0.6s → 尾鎌帶身直線旋進 0.65s → 止步暈眩 0.85s（破綻；破鎌距離減半） */
    spin: { go(e, m) { const [dx, dy] = dirTo(e, 0.35); m.dx = dx; m.dy = dy; e.face = sgn(dx); const dist = HH() * (e.broken ? 2.6 : 5.2);
        [m.ex, m.ey] = dashEnd(e.x, e.y, dx, dy, dist); m.sx = e.x; m.sy = e.y; m.tg = lane(e.x, e.y, m.ex, m.ey, HH() * 0.55, S(0.6)); play(e, 'spin'); m.hold = 1; },
      step(e, m) {
        if (m.t < S(0.6)) { e.at = Math.min(e.at, 190); return false; }                         // 預兆：停在伏低格
        if (m.t < S(0.6) + 39) { const k = (m.t - S(0.6)) / 39; e.x = m.sx + (m.ex - m.sx) * k; e.y = m.sy + (m.ey - m.sy) * k;   // 旋進 39 格
          if (m.t === S(0.6)) { play(e, 'spin', true); e.at = 200; m.w = fx(e, 'kama_spin_wake', e.x, e.y, { follow: e, loop: 1, life: 39 }); }
          if (e.at > 500) e.at = 200;                                                            // 旋轉格循環
          if (!m.hit && inCircle(e.x, e.y - 4, HH() * 0.75)) m.hit = hit(e, 1.6); return false; }
        if (m.t === S(0.6) + 39) { play(e, 'dizzy', true); e.dizzy = 1; }
        if (m.t < S(0.6) + 39 + S(0.85)) return false;
        e.dizzy = 0; return true; } },

    /* 次兄・迴旋鎌：抬尾 0.6s → 飛鎌弧線出去再返回（1.5s，去回各判定一次）→ 收招 0.25s */
    boom: { go(e, m) { m.n = 1; MV.boom._go(e, m); }, _go(e, m) { e.face = sgn(H.x - e.x); play(e, 'throw'); m.rel = []; for (let i = 0; i < m.n; i++) m.rel.push(S(0.6) + S(0.18) * i);
        const tx = H.x, ty = H.y; m.tg = lane(e.x, e.y, tx + sgn(tx - e.x) * HH(), ty, HH() * 0.4, S(0.6) + S(0.18) * (m.n - 1), '230,120,40'); },
      step(e, m) {
        m.rel.forEach((r, i) => { if (m.t === r) { const off = (i - (m.n - 1) / 2) * HH() * 0.9, tx = H.x + sgn(H.x - e.x) * HH() * 1.2, ty = H.y + off;
          B.proj.push({ k: 'sickle', e, x: e.x, y: e.y, sx: e.x, sy: e.y, tx, ty, t: 0, life: S(1.5), hit: [0, 0] }); e.noBlade = (e.noBlade || 0) + 1; } });
        if (e.noBlade > 0) e.at = Math.min(Math.max(e.at, 600), 1600);                           // 尾端無刃格：等飛鎌回收
        if (m.t > m.rel[m.rel.length - 1] && !e.noBlade && !m.back) { m.back = m.t; e.at = 2100; }  // 回收 → 播最後落位格
        return m.back && m.t > m.back + S(0.25); } },
    boom3: { go(e, m) { m.n = 3; MV.boom._go(e, m); }, step: (e, m) => MV.boom.step(e, m) },

    /* 次兄・竹斬：逼近（最多 1.6s）→ 一次尾鎌揮切（判定一次＋竹屑）→ 倒竹預兆 0.6s → 竹倒地判定 → 收招 0.4s */
    bamboo: { go(e, m) { play(e, 'run', true); m.ph = 0; },
      step(e, m) {
        if (m.ph === 0) { const near = Math.abs(H.x - e.x) < HH() * 1.4 && Math.abs(H.y - e.y) < 26;
          if (near || m.t > S(1.6) || walkTo(e, H.x - sgn(H.x - e.x) * HH(), H.y, 3.4)) { m.ph = 1; m.t0 = m.t; e.face = sgn(H.x - e.x); play(e, 'bamboo'); } return false; }
        const k = m.t - m.t0;
        if (m.ph === 1) {
          if (k === 15 && !m.cut) { m.cut = 1; { const bx = e.x + e.face * HH() * 0.9; fx(e, 'kama_bamboo_impact', bx, e.y); if (stp('SL2', bx, e.y - HH() * 0.5, HH() * 2.8, QP.wind, { f: e.face, life: 340, a: 1 })) T5().pt('wind_dust', bx, e.y, HH(), 6, { sp: 5 }); }   /* r3.584.0：竹斬加新版風刃 */ if (Math.abs(H.x - (e.x + e.face * HH() * 0.8)) < HH() * 1.0 && Math.abs(H.y - e.y) < 26) hit(e, 1.2); }
          if (k === 30) { const u = U(e), r = u.act.kama_bamboo_fall, lf = r.f[r.f.length - 1], ps = sc(e) * BAMBOO, ox = e.x + e.face * HH() * 0.9, oy = e.y - 4;
            const a = ox + e.face * (-lf[4] * ps), b = ox + e.face * ((lf[2] - lf[4]) * ps); m.bx = ox; m.by = oy; m.bf = e.face; m.l0 = a; m.l1 = b; lane(a, oy, b, oy, HH() * 0.5, S(0.6)); }
          if (k === 30 + S(0.6)) { B.props.push({ e, n: 'kama_bamboo_fall', x: m.bx, y: m.by, face: -m.bf, t: 0, hold: S(3), s: sc(e) * BAMBOO, dmg: { x0: m.l0, y0: m.by, x1: m.l1, y1: m.by, at: 30 } }); m.ph = 2; m.t1 = m.t; }
          return false; }
        return m.t > m.t1 + S(0.4); } },

    /* 三弟・藥霧：抬掌 0.35s 擲藥壺 → 落點預兆 0.8s → 藥霧 4s（每 0.5s 判定） */
    fog: { go(e, m) { e.face = sgn(H.x - e.x); play(e, 'fog'); },
      step(e, m) {
        if (m.t === S(0.35)) B.proj.push({ k: 'amp', e, x: e.x + e.face * 20, y: e.y, sx: e.x + e.face * 20, sy: e.y, tx: H.x, ty: H.y, t: 0, life: S(0.5) });
        return m.t > S(0.35) + S(0.6); } },

    /* 三弟・止血藥：引導 1.2s，金線連到目標，受擊即中斷；完成回復 25%（藥 3 瓶） */
    heal: { go(e, m) { e.face = sgn(m.to.x - e.x) || e.face; play(e, 'heal'); m.tf = { k: 'tether', e, to: m.to, t: 0 }; B.fx.push(m.tf); },
      step(e, m) { if (m.to.st === 'dead') { m.tf.life = 0; return true; }
        if (m.t === S(1.2)) { m.tf.life = 0; const v = Math.round(m.to.hpMax * 0.25); m.to.hp = Math.min(m.to.hpMax, m.to.hp + v); e.enc.stock--;
          G.NUMS.push({ x: m.to.x, y: chestY(m.to) - 20, v: '+' + v, gold: true, t: 0 }); }
        return m.t > S(1.5); },
      stop(e, m) { if (m.tf) m.tf.life = 0; } },

    /* 合作・三位一體：存活者繞場奔跑 5s；旋風預兆 0.8s → 旋風 4.2s 緩慢追人（每 0.4s 判定） */
    trio: { go(e, m) { play(e, 'run', true); m.a0 = e.idx * 2.094;   // 三人各佔 120° 繞場
        if (e.lead) { const x = H.x, y = H.y; circle(x, y, HH() * 0.95, S(0.8)); B.zones.push({ k: 'vortex', e, x, y, t: -S(0.8), life: S(4.2), r: HH() * 0.95, every: 24 }); } },
      step(e, m) { const a = m.a0 + m.t * 0.022, R = HH() * 3, tx = H.x + Math.cos(a) * R, ty = H.y + Math.sin(a) * R * 0.45; walkTo(e, tx, ty, 3.2);
        if (m.t >= S(5)) { play(e, 'idle', true); } return m.t > S(5.3); } },

    /* 最後存者・必殺 風神一閃：橫貫全場風路預兆 1.0s → 15 格疾斬 → 收招 0.6s */
    ult: { go(e, m) { const W = SC.def.w; m.y = H.y; m.from = e.x < H.x ? -1 : 1; m.sx = e.x; m.sy = e.y;
        m.x0 = Math.max(40, H.x - HH() * 7); m.x1 = Math.min(W - 40, H.x + HH() * 7); if (m.from > 0) [m.x0, m.x1] = [m.x1, m.x0];
        lane(m.x0, m.y, m.x1, m.y, HH() * 0.5, S(1.0), '200,220,255'); m.wl = { k: 'lanefx', e, n: 'kama_wind_lane', x0: m.x0, x1: m.x1, y: m.y, t: 0, life: S(1.0) }; B.fx.push(m.wl);
        play(e, 'run', true); },
      step(e, m) {
        if (m.t < S(1.0)) { walkTo(e, m.x0, m.y, 5); return false; }
        if (m.t === S(1.0)) { e.x = m.x0; e.y = m.y; e.face = sgn(m.x1 - m.x0); play(e, 'ult'); }
        if (m.t <= S(1.0) + 15) { const k = (m.t - S(1.0)) / 15; const ox = e.x; e.x = m.x0 + (m.x1 - m.x0) * k;
          if (m.t === S(1.0) + 8) B.fx.push({ k: 'lanefx', e, n: 'kama_ult_cut', x0: m.x0, x1: m.x1, y: m.y, t: 0, life: 36 });
          if (!m.hit && Math.abs(H.y - m.y) < 22 && (H.x - ox) * (H.x - e.x) <= 0) m.hit = hit(e, 2.5); return false; }
        return m.t > S(1.0) + 15 + S(0.6); } },

    /* 無間・鎌鼬嵐：三條交叉風路，三兄弟本尊（倒下者以殘影）各衝一次：預兆 0.7s → 10 格衝刺 → 間隔 0.2s，收招 0.4s */
    storm: { go(e, m) { m.i = 0; m.t0 = 0; play(e, 'idle', true); MV.storm.lane(e, m); },
      lane(e, m) { const ang = [-0.5, 0.5, 0][m.i] + rnd(-0.15, 0.15), R = HH() * 4; m.x0 = H.x - Math.cos(ang) * R; m.y0 = H.y - Math.sin(ang) * R * 0.5; m.x1 = H.x + Math.cos(ang) * R; m.y1 = H.y + Math.sin(ang) * R * 0.5;
        if (m.i % 2) { [m.x0, m.x1] = [m.x1, m.x0]; [m.y0, m.y1] = [m.y1, m.y0]; } lane(m.x0, m.y0, m.x1, m.y1, HH() * 0.45, S(0.7)); m.hit = 0;
        const who = e.enc.units[m.i]; m.g = { k: 'ghost', e: who === e ? null : who, src: e, x: m.x0, y: m.y0, face: sgn(m.x1 - m.x0), t: 0, life: S(0.7) + 10 + 8 }; if (m.g.e) B.fx.push(m.g); },
      step(e, m) { const k = m.t - m.t0, body = m.g.e ? m.g : e;
        if (k < S(0.7)) { if (!m.g.e) { e.x = m.x0; e.y = m.y0; e.face = m.g.face; } return false; }
        if (k === S(0.7)) { if (m.g.e) m.g.an = 'storm'; else play(e, 'storm'); fx(e, 'kama_storm_cuts', (m.x0 + m.x1) / 2, (m.y0 + m.y1) / 2, { face: m.g.face }); }
        if (k <= S(0.7) + 10) { const q = (k - S(0.7)) / 10; body.x = m.x0 + (m.x1 - m.x0) * q; body.y = m.y0 + (m.y1 - m.y0) * q; if (!m.g.e) { e.x = body.x; e.y = body.y; }
          if (!m.hit && inLane(m.x0, m.y0, body.x, body.y, HH() * 0.45)) m.hit = hit(e, 1.8); return false; }
        if (k < S(0.7) + 10 + S(0.2)) return false;
        if (++m.i < 3) { m.t0 = m.t; MV.storm.lane(e, m); return false; }
        if (k < S(0.7) + 10 + S(0.6)) return false; return true; } }
  };

  /* ---------------- 遭遇：生成、階段、輪替 ---------------- */
  /* 天下爭霸：有些頭目的 init 會把自己（或主角）搬到劇情場地的固定座標、綁在那裡；合戰地圖要從布陣的位置出場，也要走得到前線。D.tkInit＝該頭目的合戰版設定 */
  const TKON = B.TKON = () => !!(G.TK && G.TK.LIVE && G.TK.LIVE.on);
  function tkRoam(enc) { if (!TKON()) return () => {}; const P = enc.units.map(u => [u.x, u.y]), h = [G.H.x, G.H.y]; return () => { enc.units.forEach((u, i) => { if (P[i]) [u.x, u.y] = P[i]; }); [G.H.x, G.H.y] = h; if (enc.D.tkInit) try { enc.D.tkInit(enc); } catch (x) { console.warn('tkInit', x); } }; }
  /* 附近沒有敵人：不開新招（冷卻壓著），已經放出去的特效、投射物照跑，人往前線走 */
  function tkRest(enc) { enc.cd = Math.max(enc.cd || 0, 12); const c = enc.v && enc.v.cd; if (c) for (const k in c) c[k] = Math.max(c[k], 12); }
  B.start = function (id, o) {
    o = o || {}; const D = DEF[id], u = A.get(D.unit); if (!u) { console.warn('boss not loaded', id); return null; } if (G.VX && G.VX.x2) G.VX.x2('x2_boss'); if (G.MFX) G.MFX.need(id, D.vf);
    const lv = o.lv || (SC.def.lv || 1) + 2, base = (70 + 30 * (lv - 1)) * 3, atk = Math.round((10 + 4 * (lv - 1)) * D.atkK), n = D.actors.length;
    const enc = B.enc = { id, D, units: [], stock: 3, diff: o.diff || 0, cd: S(1.5), trioCd: S(14), ultCd: S(4), stormCd: 0, onWin: o.onWin, done: false, t: 0, name: D.name, v: {} };
    D.actors.forEach((a, i) => { const ua = A.get(a.unit || D.unit) || u, idle = ua.act[a.id + '_idle_' + D.dir]; const vh = idle.f.map(f => f[5]).sort((p, q) => p - q)[idle.f.length >> 1];
      let x = (o.x || H.x + HH() * 4) + (n > 1 ? (i - 1) * HH() * 1.6 : 0), y = (o.y || H.y) + (n > 1 ? [0, -26, 26][i] : 0);
      const sp = SC.snap(x, y, 'open', 400) || SC.snap(x, y, 'walk', 600); if (sp) [x, y] = sp;   // 生成點校正到寬敞可走處
      const e = { type: 'b_' + id, bb: 1, enc, D, actor: a.id, name: a.name, def0: a, unit: a.unit || D.unit, size: a.size, vh, ratio: a.size, x, y, lv, atk, def: 2 * lv,
        hp: base * D.hpK, hpMax: base * D.hpK, face: -1, st: 'walk', t: 0, at: 0, an: 'idle', aloop: true, delay: 0, flash: 0, kb: 0, alpha: 1, boss: true, re: !!o.re, mv: null, poise: 0, idx: i, ph: Math.random() * 1000, brk: 0 };
      enc.units.push(e); G.E.push(e); });
    { const un = tkRoam(enc); if (D.init) D.init(enc); un(); }
    if (G.AMB && G.AMB.list) { const L = G.AMB.list, L0 = L.slice(); G.NPC = G.NPC.filter(n => !L.includes(n)); L.length = 0;
      if (G.QST) for (const m of G.QST.marks) if (m.n && L0.includes(m.n)) { m.n = null; m.x = -9999; } }   // 交戰中不讓路人走進場；r3.52.1：任務人物一起退場，標記也收起（不留地上的空框），打完重建
    G.UI.banner(D.name, o.sub || D.sub || ''); return enc;
  };
  const alive = enc => enc.units.filter(e => e.st !== 'dead');
  function phase(enc) { const L = alive(enc); if (L.length >= 3) return 1; if (L.length === 2) return 2; const e = L[0]; return e && enc.diff >= 3 && e.hp < e.hpMax * 0.15 ? 4 : 3; }
  const mvOf = (e, k) => (e.D.mv && e.D.mv[k]) || MV[k];  B.mvOf = mvOf;   /* r3.826：天下爭霸按鍵先確認招式存在 */
  function begin(e, k, extra) { if (!e) return; if (B.natOf && !(k = B.natOf(e, k))) return;   /* 天下爭霸：頭目武將只走普攻庫三段與招式卡（431），劇情的招不放；打不到人＝不出手 */ if (e.ally && (B.ALLYBAN[e.enc.id] || []).includes(k)) return; e.mv = Object.assign({ k, t: 0 }, extra || {}); if (B.onBegin) B.onBegin(e, e.mv); if (!e.ally && (e.mv._big || ULTK.test(k))) B._cap = { e, k, t0: G.t };   /* r3.595.0：大招字幕——接下來 3 格內的橫幅／提示文字當招名 */ BCUR = e.mv._big && !e.ally ? HR : tgtOf(e); e.st = 'atk'; TCUR = e; try { mvOf(e, k).go(e, e.mv); } finally { TCUR = null; } if (e.mv && !(e.D.vf && e.D.vf.pre) && (e.mv._big || ULTK.test(k) || /^(rage|enrage|awaken|phase|roar9)$/.test(k))) mx('pre', e, { x: e.x, y: e.y, big: 1, t: 40 }); if (B.onBegun) B.onBegun(e, e.mv); }   // r3.94.0：大招固定瞄準主角
  function end(e) { const m = e.mv; if (m && mvOf(e, m.k).stop) mvOf(e, m.k).stop(e, m); e.mv = null; e.dizzy = 0; e.st = 'walk'; play(e, 'idle', true); }
  B.force = function (actor, k) { const e = B.enc && B.enc.units.find(u => u.actor === actor); if (!e || e.st === 'dead') return false;
    if (e.mv) end(e); if (k === 'heal') { const to = B.enc.units.find(u => u !== e && u.st !== 'dead') || e; begin(e, 'heal', { to }); }
    else if (k === 'trio') { const L = alive(B.enc); L.forEach((u, i) => { if (u.mv) end(u); u.lead = i === 0; begin(u, 'trio'); }); } else begin(e, k); B.enc.cd = S(99); return true; };

  function director(enc) {   // 一次只派一人進攻；補藥另計
    enc.t++; if (enc.cd > 0) enc.cd--; if (enc.trioCd > 0) enc.trioCd--; if (enc.ultCd > 0) enc.ultCd--; if (enc.stormCd > 0) enc.stormCd--;
    const L = alive(enc), ph = phase(enc), busy = L.some(e => e.mv && e.mv.k !== 'heal');
    const k3 = L.find(e => e.actor === 'kama3');
    if (k3 && !k3.mv && enc.stock > 0 && !(k3.healCd > 0)) { const to = L.filter(e => e !== k3 && e.hp < e.hpMax * 0.55).sort((p, q) => p.hp / p.hpMax - q.hp / q.hpMax)[0];
      if (to) { begin(k3, 'heal', { to }); k3.healCd = S(8); } }
    for (const e of L) if (e.healCd > 0) e.healCd--;
    if (busy || enc.cd > 0) return;
    if (ph === 4 && enc.stormCd <= 0) { begin(L[0], 'storm'); enc.stormCd = S(12); enc.cd = S(1.4); return; }
    if (ph <= 2 && L.length >= 2 && enc.trioCd <= 0 && !L.some(e => e.mv)) { L.forEach((e, i) => { e.lead = i === 0; begin(e, 'trio'); }); enc.trioCd = S(22); enc.cd = S(6.5); return; }
    if (ph >= 3 && enc.ultCd <= 0) { begin(L[0], 'ult'); enc.ultCd = S(9); enc.cd = S(1.2); return; }
    const free = L.filter(e => !e.mv); if (!free.length) return;
    enc.turn = ((enc.turn || 0) + 1) % 64; const e = free[enc.turn % free.length];
    const list = e.def0.moves.concat(ph >= 2 ? (e.def0.p2 || []) : []); const k = list[Math.floor(Math.random() * list.length)];
    begin(e, k); enc.cd = S(ph === 1 ? rnd(1.2, 1.8) : ph === 2 ? rnd(0.9, 1.4) : rnd(0.8, 1.2));
  }

  /* r3.38.0：節奏。enc.tk＝預兆倍速、enc.ck＝出招間隔倍率；預兆期間＝自己放的危險區還沒結束 */
  function tempo(enc) { if (enc.tk !== undefined) return; const ex = /^(mb_|h_|t_)/.test(enc.id), hi = G.GDIFF && G.GDIFF.i && G.GDIFF.i() >= 3;
    enc.tk0 = ex ? 1 : hi ? 1 : 1 / 1.15; enc.tk = 1; enc.ck = [1.0, 0.75, 0.65, 0.55, 0.45][Math.max(0, Math.min(4, dI()))]; }   /* r3.803.0：出招間隔依難度縮短（簡單 1.0、普通 0.75、困難 0.65、修羅 0.55、無間 0.45；原本普通還放慢 1.2 倍）；預兆放慢只留普通以下 1.15 */   /* r3.581.0：有 kit 的頭目喘息依難度 */   // r3.94.0：預兆改逐招（m._k／m._W，123_btempo），tk0 只當舊手感基準
  const tkOf = e => { const m = e.mv; return m && m._k < 1 && m.t < m._W ? m._k : 1; };
  B.tempo = e => tkOf(e);
  function idleStep(e) {   // 沒在出招：與主角保持 2.5–4 身距，散開站位
    const enc = e.enc, L = alive(enc), i = L.indexOf(e), AN = (B.tkAnchor && B.tkAnchor(e)) || H, side = e.x >= AN.x ? 1 : -1;   /* 天下爭霸：站位跟著自己的前線點（431），不是主角 */
    const tx = AN.x + side * HH() * (AN === H ? 2.4 + 0.9 * i : 0.6 + 0.5 * i), ty = AN.y + [0, -34, 34][i % 3];   // 各自站位，不疊在一起
    const d = Math.hypot(tx - e.x, (ty - e.y) * 1.4);
    /* r3.251.0：起步／停下加遲滯（離站位 > 40 才走、< 8 才停），調整站位時一直面向主角（倒退走）；轉身要同一方向維持 12 格才轉（原本走一步停一步、原地左右掉頭） */
    if (e._mv ? d > 8 : d > 40) { e._mv = 1; if (e.an !== 'run') play(e, 'run', true); const f0 = e.face; if (walkTo(e, tx, ty, AN !== H && d > HH() * 3 ? 3.2 : 2.2)) e._mv = 0; if (d < HH() * 3) e.face = f0; } else { e._mv = 0; if (e.an !== 'idle') play(e, 'idle', true); }
    const want = Math.abs(H.x - e.x) > 12 ? sgn(H.x - e.x) : e.face; if (want !== e.face && (e._mv ? d < HH() * 3 : true)) { if ((e._ft = (e._ft || 0) + 1) > 12) { e.face = want; e._ft = 0; } } else e._ft = 0;
  }

  function stepUnit(e) { const a0 = ALLY; ALLY = !!e.ally; try { stepUnit0(e); } finally { ALLY = a0; } }
  function stepUnit0(e) { BCUR = e.mv && e.mv._big && !e.ally && !(e.enc && e.enc.foe) ? HR : tgtOf(e); IN = [];
    e.t++; e.at += TK; if (e.flash > 0) e.flash--;
    if (e.kb) { const nx = e.x + e.kb * 0.15; if (SC.walkable(nx, e.y)) e.x = nx; e.kb = 0; }
    if (e.st === 'dead') { if (e.an !== 'down' && e.an !== 'loss') play(e, 'down'); return; }
    if (e.st === 'hurt') { if (e.t > 20) { e.st = 'walk'; play(e, 'idle', true); } return; }
    G.enemyDebStep && G.enemyDebStep(e);
    if (e.mv) { const m = e.mv, k = tkOf(e);   // r3.38.0：預兆期間放慢
      if (k < 1) { e.at -= TK * (1 - k); e.tacc = (e.tacc || 0) + k; if (e.tacc < 1) return; e.tacc -= 1; }
      TCUR = e; m.t++; const done = mvOf(e, m.k).step(e, m); TCUR = null; if (done) { end(e); if (e.enc && e.enc.tk0 < 1) e.rec = S(0.2); } return; }
    if (e.rec > 0) { e.rec--; return; }
    if (e.stun > 0) { if (e.stun < 1e8 && !(e._stunOK > G.t)) e.stun = 0; else { e.stun--; return; } }   /* r3.803.0：頭目霸體——主角的招式不會讓頭目暈眩硬直（劇情／機制要停住的用 1e8 以上或 e._stunOK） */
    if (e.enc && e.enc.tkCtl === e) return ctlStep(e);   /* 天下爭霸：玩家操作 */
    if (e.D.idle && e.D.idle(e) && !(e.D.tkWalk && !e.head && !e.scl && TKON())) return;
    idleStep(e);
  }
  /* 天下爭霸（431）：玩家操作友軍頭目——搖桿移動、按鍵放該頭目原本的招式（目標＝最近的敵人） */
  B.ctlIn = { vx: 0, vy: 0, k: null };
  B.ctlMoves = e => e.def0.moves.concat(e.def0.p2 || []);
  function ctlStep(e) { const c = B.ctlIn; if (c.k) { const k = c.k; c.k = null; begin(e, k); return; }
    if (Math.hypot(c.vx, c.vy) > 0.15) { if (e.an !== 'run') play(e, 'run', true); walkTo(e, e.x + c.vx * 60, e.y + c.vy * 60, 2.6); if (Math.abs(c.vx) > 0.1) e.face = c.vx > 0 ? 1 : -1; } else if (e.an !== 'idle') play(e, 'idle', true); }

  /* ---------------- 投射物／區域／道具 ---------------- */
  /* VCUR＝目前是哪位頭目在畫（只給特效用：配色、屬性）；延遲幾格才畫的，用 B.vlater 記住 */
  /* 安全網：紅圈、紅線到點的那一刻，這招如果幾乎沒畫東西，就照範圍補一個這位頭目屬性的特效（每一招都看得到打在哪） */
  const CNH = new Array(16).fill(0); let ZQ = [];
  const redC = c => { const v = String(c).split(','); return +v[0] >= 200 && +v[1] < 130 && +v[2] < 130; };   /* 危險區才算；藍、綠、白是安全圈或提示 */
  function zoneNet() { const M = G.MFX; if (!M || !M.rdy()) { ZQ.length = 0; return; } CNH[G.t % 16] = M.cnt;
    for (const t of B.tg) if (!t._a && t.t >= t.life && t.e && t.e.enc && !t.safe && t.e.st !== 'dead' && !(t.e.stun > 0) && !(t.e.open > 0 && !t.e.mv)) { t._a = 1; t._ex = t.e.x; ZQ.push([G.t + 4, CNH[(G.t + 14) % 16], t]); }
    if (!ZQ.length) return; const due = ZQ.filter(q => q[0] <= G.t); if (!due.length) return; ZQ = ZQ.filter(q => q[0] > G.t); if (M.cnt - due[0][1] >= 6 * Math.min(3, due.length)) return;
    for (const [t9, , t] of due.slice(0, 8)) { if (t.e.st === 'dead') continue; if (t.k === 'lane' && Math.abs(t.e.x - t._ex) > HH() * 0.35) { mx('dash', t.e, { x: t.x0, y: t.y0, x1: t.x1, y1: t.y1, wd: t.w / HH() }); continue; }   /* 衝刺：沿路的風壓與揚塵 */ if (!redC(t.col)) { const cx = t.k === 'circle' ? t.x : (t.x0 + t.x1) / 2, cy = t.k === 'circle' ? t.y : (t.y0 + t.y1) / 2; if (!HT9.some(h => Math.abs(h[0] - t9 + 4) < 8 && Math.hypot(h[1] - cx, h[2] - cy) < h[3] + HH() * 0.5)) continue; }   /* 不是紅色的圈：真的有判定才補 */ if (t.k === 'circle') mx('zone', t.e, { x: t.x, y: t.y, r: t.r / HH() }); else mx('zlane', t.e, { x: t.x0, y: t.y0, x1: t.x1, y1: t.y1, wd: t.w / HH() }); } }
  let VCUR = null; const vRun = (e, f) => { const o = VCUR; VCUR = e; try { return f(); } finally { VCUR = o; } }, dirV = enc => vRun(enc.units.find(u => u.st !== 'dead') || null, () => enc.D.director(enc)); B.vcur = () => TCUR || VCUR; B.vrun = vRun;
  function projStep() {
    for (const p of B.proj) { p.t++; ALLY = !!(p.e && p.e.ally); if (ALLY) BCUR = tgtOf(p.e);
      if (p.k === 'sickle') { const h = p.life / 2, back = p.t > h, q = back ? (p.t - h) / h : p.t / h, e = p.e;
        if (!back) { const s = Math.sin(q * Math.PI / 2); p.x = p.sx + (p.tx - p.sx) * s; p.y = p.sy + (p.ty - p.sy) * s - Math.sin(q * Math.PI) * 30; }
        else { if (!p.bx) { p.bx = p.x; p.by = p.y; } const s = 1 - Math.cos(q * Math.PI / 2); p.x = p.bx + (e.x - p.bx) * s; p.y = p.by + (e.y - p.by) * s + Math.sin(q * Math.PI) * 30; }
        const leg = back ? 1 : 0; if (!p.hit[leg] && Math.abs(H.x - p.x) < HH() * 0.45 && Math.abs(H.y - p.y) < 24 && e.st !== 'dead') p.hit[leg] = hit(e, 1.0) ? 1 : 0;
        if (p.t >= p.life) { p.dead = 1; e.noBlade = Math.max(0, (e.noBlade || 1) - 1); } }
      else if (p.k === 'amp') { const q = p.t / p.life; p.x = p.sx + (p.tx - p.sx) * q; p.y = p.sy + (p.ty - p.sy) * q;
        if (p.t >= p.life) { p.dead = 1; circle(p.tx, p.ty, HH() * 1.3, S(0.8), '160,110,220'); B.zones.push({ k: 'fog', e: p.e, x: p.tx, y: p.ty, t: -S(0.8), life: S(4), r: HH() * 1.3, every: 30, nx: fogNew(p.tx, p.ty, S(0.8), S(4)) }); } } }
    B.proj = B.proj.filter(p => !p.dead);
    ALLY = false; for (const z of B.zones) { z.t++; ALLY = !!(z.e && z.e.ally); if (z.t < 0) continue;
      if (z.k === 'vortex') { z.x += Math.sign(H.x - z.x) * 0.8; z.y += Math.sign(H.y - z.y) * 0.4; }
      if (z.t % z.every === 0 && inCircle(z.x, z.y, z.r) && z.e) hit(z.e, z.k === 'fog' ? 0.25 : 0.4); }
    B.zones = B.zones.filter(z => z.t < z.life);
    ALLY = false; for (const p of B.props) { p.t++; ALLY = !!(p.e && p.e.ally); if (p.dmg && p.t === p.dmg.at && inLane(p.dmg.x0, p.dmg.y0, p.dmg.x1, p.dmg.y1, HH() * 0.5)) hit(p.e, 1.5);
      if (p.n === 'kama_bamboo_fall' && p.t === p.hold + 20) B.props.push({ n: 'kama_bamboo_regrow', x: p.x, y: p.y, face: p.face, t: 0, hold: S(0.8), s: p.s, e: p.e }); }
    B.props = B.props.filter(p => p.t < p.hold + 20);
    ALLY = false; for (const t of B.tg) t.t += t.e ? tkOf(t.e) : 1; zoneNet(); B.tg = B.tg.filter(t => t.t < t.life && !(t.e && !t.e.enc && (t.e.st === 'dead' || !(t.e.hp > 0))));
    for (const f of B.fx) f.t++; B.fx = B.fx.filter(f => f.life === undefined || f.t < f.life);
  }

  /* ---------------- 勝負 ---------------- */
  function encStep() { const enc = B.enc; if (!enc) return;
    if (enc.done) { const k = ++enc.winT; if (k === 42) enc.units.forEach(e => { if (clip(e, 'loss')) play(e, 'loss'); });
      if (k === 156) { enc.units.forEach(e => e.alpha = 0); G.E = G.E.filter(x => !enc.units.includes(x));   /* r3.39.0：戰後清掉頭目單位（陰影殘留） */ B.enc = null; B.fx.length = 0; B.props.length = 0; enc.onWin && enc.onWin(); } return; }
    if (G.mode !== 'play' || G.DLG.active()) return;
    for (const u of enc.units) { if (u.stun > 0 && u.stun < 1e8 && !(u._stunOK > G.t)) u.stun = 0; if (u._openEnd && G.t >= u._openEnd) { u.open = 0; u._openEnd = 0; }   /* r3.803.0：霸體；破綻照時間結束（原本只有第 1～12 章頭目自己倒數，其他頭目破韌一次就永遠停在破綻） */
      if (!u._desp && !u.ally && u.st !== 'dead' && u.hp > 0 && u.hp <= u.hpMax * 0.25 && !(enc.v && enc.v.duel)) { u._desp = 1; u.atk = Math.round(u.atk * 1.2); enc.ck = (enc.ck || 1) * 0.8; SC.shake = Math.max(SC.shake || 0, 10); if (B.roarFx) B.roarFx(u, null, u.face); u.flash = 12; } }   /* r3.803.0：剩兩成五血＝拚命：攻擊 +20%、出招再快兩成 */
    tempo(enc); try { B.kit.pre(enc); } catch (x) { console.warn('kit', x); } const c0 = enc.cd; if (B.tkHold && B.tkHold(enc)) { /* 天下爭霸：附近沒有對手就不出招 */ if (enc.D.tkWalk) { tkRest(enc); dirV(enc); } } else if (B.tkDir && B.tkDir(enc)) { /* 天下爭霸：只打普攻和招式卡，不跑劇情的階段、機關（431） */ } else if (enc.D.director) dirV(enc); else director(enc); try { quakeStep(enc); } catch (x) { console.warn('quake', x); }   /* r3.579.0：反震；r3.581.0：普攻／近身／爆發 */
    if (enc.ck !== 1 && enc.cd > c0 + 1 && enc.cd < S(60)) enc.cd = Math.round(enc.cd * enc.ck);   // r3.38.0：出招間隔放慢
    // 長兄破鎌：暈眩中累積傷害達最大血量 18%
    for (const e of enc.units) if (e.actor === 'kama1' && !e.broken && e.brk >= e.hpMax * 0.18) { e.broken = 1; fx(e, 'kama_sickle_break', e.x - e.face * 30, chestY(e) + 30); G.UI.toast('長兄的大鎌碎了！'); G.SC.shake = 6; }
    if (!alive(enc).length) { enc.done = true; if (enc.D.finish) enc.D.finish(enc); if (B.onEnd) B.onEnd(enc); enc.winT = 0; B.tg.length = 0; B.zones.length = 0; B.proj.length = 0; G.UI.banner('擊敗　' + enc.name); }
  }

  /* ---------------- 其他頭目檔案用的共用工具 ---------------- */
  B.api = { U, clip, play, sc, chestY, fx, lane, circle, inLane, inCircle, hit, walkTo, dashEnd, dirTo, S, rnd, sgn, begin, end, alive, flip, who: () => who(), frameOf: (e, n, ms, l) => frameOf(e, n, ms, l), TK, HH };
  /* 章節頭目地圖：由 18_world 呼叫；回傳 true＝已由 P3 頭目接手 */
  B.mapStart = function (id, d, o) { const k = B.MAP[id]; if (!k) return false; const want = G.SC.id;
    Promise.all([B.load(k), G.ASSET.enemies(DEF[k].foes || [])].concat((DEF[k].extra || []).map(u => A.load(u)))).then(() => { if (G.SC.id !== want) return; const n = d.nodes.center; B.start(k, Object.assign({ x: n[0] + 160, y: n[1], lv: d.lv + 3 }, o)); }, e => console.warn(e)); return true; };

  /* ================= r3.579.0：頭目共通（反震、主角擊飛、新版地裂／燃燒） =================
   * 反震：頭目身邊 4 秒內被打中 N 下 → 0.6 秒預兆（白圈＋身上發光）→ 半徑約 2.2 身高震開：傷害 0.4 倍、主角擊退＋擊飛、夥伴擊退；
   *       閃避／架勢成功（hurtHero 回 false）就不吃；放完頭目破綻 1 秒（受傷 ×1.2）；冷卻 10 秒；大招、換階無敵、破綻、暈眩中不觸發。 */
  const QN = [14, 12, 10, 8, 7], dI = () => (G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1);
  const QTY = [[/jorm/, null], [/kyubi|osakabe|seimei|doma|omagatsuhi|oslin|norns|gensaku|enno|kinhannya|kaison|athena|komakin/, 'sigil'], [/kappa|watatsumi|goki|seiryu/, 'water'],
    [/raiju|takemi|zeus/, 'thunder'], [/kama|hraes|susanoo|yoshitsune|byakko|toki|owl|sphinx/, 'wind'], [/shuten|loki|suzaku|surtr|ezo_hearth/, 'blast'],
    [/izanami|hel|sigrun|dracula|medusa/, 'cry'], [/ezo|fenrir|chimera|nemean|lion|ts_oni/, 'roar'], [/./, 'quake']];
  const qType = enc => { const id = String(enc.D && enc.D.qType || enc.id); for (const [re, t] of QTY) if (re.test(id)) return enc.D && enc.D.qType || t; return 'quake'; };
  const qN = enc => Math.round(QN[Math.max(0, Math.min(4, dI()))] * (/^(mb_|t_)/.test(enc.id) ? 1.2 : /omagatsuhi/.test(enc.id) || (/doma/.test(enc.id) && enc.majin) ? 0.85 : 1));
  const T5 = () => G.YSK && G.YSK.ELFX && G.YSK.ELFX.on && G.YSK.ELFX.T;
  const QP = { quake: ['#c49a5a', '#f0d9ad', '#2e2010'], sigil: ['#a24bff', '#f3dcff', '#24143a'], water: ['#3f9be0', '#d8f2ff', '#1b384a'], thunder: ['#9a68ff', '#f0e6ff', '#262040'],
    wind: ['#6fdcc0', '#e0fff6', '#0c2a22'], blast: ['#ff5a18', '#ffe0b0', '#3a1408'], cry: ['#35b4ff', '#e4f8ff', '#14303e'], roar: ['#d8c8a8', '#fff4e0', '#2a2218'] };
  /* 單格圖（三層：墨底／主色／淡核心）；w＝像素寬，g＝貼地往上抬 */
  function stp(n, x, y, w, P, o) { if (mx('part', null, { n, x, y, w, d: o }, P)) return true; const t = T5(); if (!t || !t.ep(n)) return false; o = o || {}; const yy = o.g ? y - t.hOf(n, w) * (o.lift === undefined ? 0.35 : o.lift) : y;
    t.inked(n, x, yy, w, { f: o.f || 1, rot: o.rot || 0, life: o.life || 360, mode: 'lighter', fi: 0.05, fp: 2, sy: o.sy || 1 }, P, o.a || 0.9); return true; }
  /* 新版地裂：地裂紋（土色）＋碎石＋塵爆；k＝身高倍寬。各頭目可用 B.crack(x,y,k) 取代舊的 ground_impact */
  /* r3.584.0：三弟藥霧換新版毒池（紫）；落地預兆結束才鋪開。成功回傳 1，舊圖不畫 */
  function fogNew(x, y, wait, life) { const EL = G.YSK && G.YSK.ELFX, t = T5(); if (!EL || !EL.on || !EL.KIND || !t || !t.ep('P3_3')) return 0;
    t.later(wait, () => EL.KIND.pool(null, { p: 'poison' }, ['#a46be0', '#f0e0ff', '#24143a'], x, y, HH() * SC.depth(y), life, y, 1.2)); return 1; }
  B.stp = stp; B.QP = QP; B.T5 = T5;   /* r3.616.0 */
  /* 招式畫面共用 431 的特效庫（G.MFX，跟天下爭霸同一套圖）。頭目檔在 D.vf 放 { 名稱: (X, o) => 畫 }；o.x、o.y 位置、o.r 半徑（人高，同紅圈）。
   * 圖還沒載好、這位沒有寫 → 回 false，呼叫端照舊畫。傷害、預警完全不在這裡。
   * 等級：第一階段 1、第二階段起 2、修羅與無間 3（同一招畫面更大、多一段） */
  B.mlv = e => (dI() >= 3 ? 3 : e.enc && e.enc.v && e.enc.v.ph >= 2 ? 2 : 1);
  /* 每位頭目的屬性（共用特效畫哪一組圖）；'頭目/角色' 可以各自指定。特效庫在 436 的 BX */
  const ELB = { kama: 'wind', 'kama/kama3': 'leaf', kappa: 'water', kyubi: 'fox', kyubi_h: 'fox', raiju: 'thunder', oni: 'oni', orochi: 'poison', osakabe: 'paper', shuten: 'oni', tsuchigumo: 'poison', watatsumi: 'water', izanami: 'yomi', omagatsuhi: 'dark', ibaraki: 'oni', doma: 'seal', yoshitsune: 'steel', susanoo: 'wind', seimei: 'seal', ezo: 'beast', 'ezo/hearth': 'fire', ezo_shadow: 'beast', ezo_shadow2: 'fire',
    mb_fuji2: 'steel', 'mb_fuji2/benkei': 'earth', gojo_benkei: 'earth', mb_fuji3: 'steel', 'mb_fuji3/hitachibo_kaison': 'holy', 'mb_sky2/byakko': 'wind', 'mb_sky2/suzaku': 'fire', 'mb_sky3/seiryu': 'water', 'mb_sky3/genbu': 'earth', 'mb_izumo3/zenki': 'fire', 'mb_izumo3/goki': 'water',
    h_yorimitsu: 'steel', h_owl: 'wind', h_takemikazuchi: 'thunder', h_enno: 'seal', h_katashiro: 'paper', h_chigaeshi: 'earth', t_komakin: 'holy', t_kinhannya: 'hell', t_akaorochi: 'fire', fumu_toki: 'steel', fumu_tetsuzo: 'steel', fumu_gensaku: 'seal',
    gd_hraes: 'wind', gd_sigrun: 'holy', gd_oslin: 'leaf', gd_fenrir: 'ice', gd_jorm: 'water', gd_hel: 'yomi', 'gd_hel/garm': 'ice', gd_loki: 'dark', 'gd_norns/urd': 'ice', 'gd_norns/ver': 'holy', 'gd_norns/sku': 'dark', gdn_urd: 'ice', gdn_ver: 'holy', gdn_sku: 'dark', ts_chiyou: 'sand', ts_oni: 'oni', vp_dracula: 'blood',
    ol_minotaur: 'beast', ol_medusa: 'poison', ol_chimera: 'fire', ol_nemean_lion: 'beast', ol_sphinx: 'sand', ol_polyphemus: 'earth', ol_athena: 'holy', ol_zeus: 'zeus', sz_zaochi: 'earth', sz_jiuying: 'fire', sz_xiangliu: 'poison', sz_tu_gang: 'steel', sz_helian_mo: 'sand', sz_hugong: 'holy', sz_dafeng: 'wind', sz_fengxi: 'earth', sz_xiushe: 'poison', sz_taotie: 'dark', sz_qiongqi: 'wind', sz_taowu: 'beast', sz_hundun: 'dark',
    sz_kui_king: 'thunder', sz_chiyou_axe: 'hell', sz_jiguan_chief: 'earth', sz_kronos: 'holy', sz_hyperion: 'fire', sz_iapetus: 'steel', sz_niumo: 'hell', sz_niumo_bull: 'earth', sz_satan: 'holy', sz_satan_fallen: 'dark', sz_av_kongtong: 'earth', sz_av_shennong: 'leaf', sz_av_fuxi: 'wind', sz_av_nuwa: 'rose', sz_av_kunlun: 'ice', sz_av_lianyao: 'poison', sz_av_haotian: 'thunder', sz_av_donghuang: 'holy', sz_av_pangu: 'earth', sz_av_xuanyuan: 'holy',
    sz_ab_fenrir: 'ice', sz_ab_surtr: 'fire', sz_ab_loki: 'dark', sz_luo_duel: 'steel' };
  B.ELB = ELB; const elBase = e => (e.D && e.D.el) || ELB[e.enc.id + '/' + e.actor] || ELB[e.enc.id] || 'earth', ELC = {};
  /* 頭目檔給的三色 → 屬性：灰色、土色這種中性色用頭目本來的屬性，其他照色相 */
  const elOf = (P, e) => { const bs = elBase(e); if (!P || !P[0] || P[0][0] !== '#') return bs; if ((P[0] === '#a24bff' || P[0] === '#8a5ad0') && NODK.has(bs)) return bs; const ck = P[0] + bs; if (ELC[ck]) return ELC[ck];
    const v = [1, 3, 5].map(i => parseInt(P[0].slice(i, i + 2), 16) / 255), mx9 = Math.max(...v), d = mx9 - Math.min(...v), l = mx9 - d / 2, sa = d ? d / (1 - Math.abs(2 * l - 1)) : 0, is = (...L) => L.includes(bs); let h = 0, r = bs; if (d) h = 60 * (mx9 === v[0] ? ((v[1] - v[2]) / d + 6) % 6 : mx9 === v[1] ? (v[2] - v[0]) / d + 2 : (v[0] - v[1]) / d + 4);
    if (is('zeus') && h > 30 && (d >= 0.12)) r = h < 70 || h > 180 ? 'zeus' : 'holy'; else if (d < 0.12) r = bs; else if (h >= 22 && h <= 46 && sa < 0.62) r = is('steel', 'sand', 'beast', 'earth', 'holy', 'paper', 'leaf', 'wind') ? bs : 'earth';   /* 土色：揚塵、砸地 */
    else if (h < 14 || h > 345) r = is('hell', 'oni', 'fire') ? bs : 'blood'; else if (h < 38) r = is('oni', 'hell') ? bs : 'fire'; else if (h < 64) r = is('zeus') ? bs : 'holy'; else if (h < 150) r = is('leaf') ? bs : 'poison'; else if (h < 178) r = is('leaf', 'water') ? bs : 'wind';
    else if (h < 232) r = is('fox', 'yomi', 'thunder', 'ice', 'water', 'wind') || (bs === 'steel' && sa < 0.7) ? bs : h < 205 && sa < 0.52 ? 'wind' : l > 0.72 ? 'ice' : 'water'; else if (h < 300) r = is('thunder', 'seal', 'yomi') ? bs : 'dark'; else r = 'rose';
    return (ELC[ck] = r); };
  /* 畫一個共用特效；附近沒有頭目、圖還沒載好 → 回 false，走舊畫面 */
  const mobE = (x, y) => ({ enc: { id: '_' }, D: { el: 'earth' }, name: '', x, y, face: 1, size: 1 });   /* 附近沒有頭目：一般妖怪砸地、倒下的塵土 */
  const P3 = P => P[0] === '#c9d3e4' ? 'silver' : P.slice(0, 3).join(',');   /* 鋼的三色幾乎全白：換成有深淺的銀色 */
  const mx = (sh, e, o, P, el) => { const M = G.MFX; if (!M || !M.bx) return false; e = e || TCUR || VCUR || bossNear(o.x, o.y) || (M.mobOk ? mobE(o.x, o.y) : null); if (!e || !e.enc || (e.enc.id !== '_' && !M.rdy(e))) return false; o.el = el || o.el || elOf(P, e); if (P && P[2] && P[0][0] === '#') o.P = P3(P); if (e.enc.id === '_') o.mob = 1; return M.bx(sh, e, B.mlv(e), o); };
  /* 舊特效引擎（205 的 KIND 與普攻）呼叫：頭目的招 → 新特效庫；一般妖怪的招 → 也用（要等 G.MFX.mobOk：這張地圖的妖怪特效圖載好） */
  const ELN = { steel: '', claw: '', earth: 'earth', curse: 'dark', ghost: 'fox', charm: 'rose', gorgon: 'poison', song: 'rose' };
  const NODK = new Set(['hell', 'fire', 'earth', 'steel', 'sand', 'beast', 'wind', 'thunder', 'water', 'ice', 'leaf']);   /* 這些屬性的頭目不畫紫色咒氣，照自己的屬性 */
  B.mz = (sh, e, o, P, pn) => { const M = G.MFX; if (!M || !M.bx) return false; const b = e && e.enc ? e : e ? null : TCUR || VCUR || null; let el = pn ? (ELN[pn] === undefined ? pn : ELN[pn]) : null;
    if (b) { if (pn === 'curse') { const q = elBase(b); if (NODK.has(q)) { el = q; P = null; } } return mx(sh, b, o, P, el || undefined); } if (!e || !(e.type ? M.mobOn(e.type) : M.mobOk)) return false; if (!el) el = pn === 'steel' ? 'steel' : 'beast'; if (P && P[2] && P[0][0] === '#') o.P = P3(P); o.el = el; o.mob = 1; return M.bx(sh, e, 1, o); };
  /* 舊零件直接畫的（頭目檔自己呼叫 T.part／T.inked）：同一格同一張圖疊好幾層的只畫一次 */
  let P9T = -1, P9L = []; B.mpart = (n, x, y, w, o, P) => { const M = G.MFX, me = TCUR || VCUR; if (!me || !M || !me.enc || !M.rdy(me)) return false; if (P9T !== G.t) { P9T = G.t; P9L = []; } if (P9L.some(q => q[0] === n && Math.abs(q[1] - x) < 12 && Math.abs(q[2] - y) < 24)) return true; P9L.push([n, x, y]); o = o || {};
    if (!P) { const c = o.col || '#c9d3e4'; if (c[0] !== '#' || c.length !== 7) return false; const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), h = a => '#' + a.map(q => Math.max(0, Math.min(255, Math.round(q))).toString(16).padStart(2, '0')).join(''); if (Math.max(...v) < 90) { P9L.pop(); return true; } P = [c, h(v.map(q => q + (255 - q) * 0.75)), h(v.map(q => q * 0.2))]; }
    const life = o.life || 360; return mx('part', me, { n, x, y, w, d: { f: o.fl ? -1 : o.f || 1, rot: o.rot || 0, life, sy: o.sy || 1, a: Math.min(1, (o.a || 1) * 1.15), grow: o.grow, sx0: o.sx0, rise: o.rise, at: o.at, nb: 1 } }, P); };
  /* 頭目的飛行物：外面包一層這位頭目屬性的光尾（各頭目檔每格呼叫；e 出手的人、h 離地高度） */
  B.ptr = (p, e, h, w) => { if (p._tr === undefined) { p._tr = 0; const M = G.MFX; if (M && e && e.enc && M.rdy(e)) { p._tr = 1; p._h = h || 0; const gone = () => p.dead || p.hit || (p.life !== undefined && p.t >= p.life); mx('ptr', e, { x: p.x, y: p.y - p._h, w: w || 0, f: (p.vx !== undefined ? p.vx : Math.cos(p.a || 0)) < 0 ? -1 : 1, life: Math.min(260, p.life || 90), at: () => gone() ? null : [p.x, p.y - p._h, p._r || 0] }); } }
    if (h !== undefined) p._h = h; if (p._px !== undefined) { const dx = p.x - p._px, dy = p.y - p._py; if (Math.abs(dx) + Math.abs(dy) > 0.4) p._r = Math.atan2(dy, Math.abs(dx) || 0.01); } p._px = p.x; p._py = p.y; };
  B.mx = mx; const DFT = { jab: 'jab', land: 'land', cue: 'cue', shock: 'shock', quake: 'nquake', bigpre: 'pre' };   /* 頭目檔沒寫的，用共用的 */
  B.mf = (e, k, o) => { const M = G.MFX, f = e.D && e.D.vf && e.D.vf[k]; if (!M || !M.rdy(e)) return false; if (f) { M.run(e, B.mlv(e), f, o); return true; } return DFT[k] ? mx(DFT[k], e, o || {}) : false; };

  /* ---------- r3.592.0：頭目舊特效換新版（依名稱分類；判定、傷害不動，只換畫面）----------
   * B.fxNew(n, x, y, w, face, o)：n＝舊特效名，w＝舊圖畫出來的寬（像素）；換成功回傳 true，呼叫端就不畫舊圖
   * 種類：breath 噴吐／pillar 火柱／field 燃燒地帶／blast 爆炸／strike 落雷／ring 震波環／crack 地裂／impact 塵爆／splash 水花／spout 水柱、風柱、間歇泉／wave 浪／pool 毒池／ice 冰刺／gust 風壓 */
  const FP = { fire: ['#ff5a18', '#fff0c8', '#3a2418'], grudge: ['#b04bff', '#f3dcff', '#24143a'], fox: ['#35b4ff', '#e4f8ff', '#14303e'], thunder: ['#8fb8ff', '#f0f6ff', '#141c3a'], thunderV: ['#9a68ff', '#f6eeff', '#262040'],
    earth: ['#c49a5a', '#f0d9ad', '#2e2010'], water: ['#3f9be0', '#e2f5ff', '#1b384a'], sake: ['#c8a0e0', '#fff0ff', '#2a1a3a'], blood: ['#ff2f3c', '#ffd8d8', '#3a0c10'], poison: ['#62d23c', '#ecffcc', '#22361a'],
    ice: ['#8fd8ff', '#ffffff', '#2a4454'], claw: ['#ff6a4a', '#fff1e6', '#2a0e0a'], steel: ['#c9d3e4', '#ffffff', '#1a1a22'], wind: ['#a8e6c4', '#ffffff', '#36463c'], sand: ['#d8b070', '#fff0d0', '#3a2a14'], holy: ['#ffd468', '#fffbe6', '#46381a'], roar: ['#d8c8a8', '#fff4e0', '#2a2218'], ward: ['#7fd0ff', '#eefaff', '#14303e'] };
  const FXN = [
    /* 火焰 */ [/(^|_)fire_breath$|^io_fx_oni_fire$/, 'breath', n => /oni_fire/.test(n) ? 'grudge' : 'fire'],
    [/hellfire_(ball|burst)$|(^|_)ember_burst$|ember_release$/, 'blast', 'fire'], [/^fx_fire_pillar$/, 'pillar', 'fire'], [/^omagatsuhi_fire$/, 'pillar', 'fire'],
    [/hearth_sweep$|fire_trail$|feather_fire$/, 'field', 'fire'], [/^kyubi_fox_fire$/, 'blast', 'fox'], [/flame_aura$/, 'field', 'fire'],
    /* 落雷 */ [/lightning_(bolt|hit)$|^fx_sky_bolt$|^fx_lightning$/, 'strike', 'thunder'], [/^fx_thunder_ring$|^raijuo_(electric_burst|shock_wave)$/, 'ring', 'thunder'],
    /* 地裂、重擊 */ [/(^|_)ground_impact$|^fx_slam_crack$|core_crack$|stone_crack$|^fx_ground_cut$|seal_crack$|^tsuchigumo_impact$|^omagatsuhi_impact$/, 'crack', 'earth'],
    [/pounce_impact$|boulder_impact$|(^|_)dive_impact$|shoulder_impact$|brake_debris$|stone_break$|landing_dust$|rush_dust$|stamp_dust$/, 'impact', 'earth'],
    [/^fx_stomp_ring$|stomp_wave$|os_fx_shockwave$/, 'ring', 'earth'],
    /* 水 */ [/water_splash$|^kappataisho_push_impact$|^fx_splash$|pour_arc$/, 'splash', 'water'], [/^shuten_splash$/, 'splash', 'sake'],
    [/^watatsumi_pillar$|geyser$/, 'spout', 'water'], [/^watatsumi_(thrust_wake|tail_wave)$|water_line$|coil_wave$/, 'wave', 'water'], [/blood_tide$/, 'wave', 'blood'], [/^watatsumi_summon_ring$/, 'ring', 'water'],
    /* 毒 */ [/^tsuchigumo_venom$|^shuten_poison$|^fx_miasma$|venom_splash$/, 'pool', 'poison'],
    /* 冰 */ [/^fx_ice_spike$|crystal_ground$/, 'ice', 'ice'],
    /* 風 */ [/^fx_wing_gale$|_fx_gale_wave$/, 'spout', 'wind'], [/^fx_sandstorm$/, 'spout', 'sand'], [/^fx_wing_gust$/, 'gust', 'blood'], [/^kama_storm_cuts$/, 'spout', 'wind'], [/^fx_wind_gather$/, 'spout', 'wind'],
    /* 咆哮、震波環 */ [/roar_wave$|^omagatsuhi_roar$|howl_ring$|^fx_roar_ring$|^oniking_roar_wave$/, 'ring', n => /howl/.test(n) ? 'ice' : 'roar'], [/lament_ring$/, 'ring', 'ice'], [/ward_wave$/, 'ring', 'ward'],
    /* r3.593.0：B 類武器刀光——舊圖保留，打擊點加新版衝擊（爪／咬＝爪色、血刃＝血色、其餘＝鋼色） */
    [/blood_arc$|blood_blade/, 'arc', 'blood'], [/claw|bite_(snap|trace)|chase_bite|whip_arc|tail_(arc|slash)|leg_swish/, 'arc', 'claw'], [/sleeve$|spear_trail$|disaster_sweep$/, 'arc', 'steel'],
    [/(_|^)(arc|slash|streak|streaks|wake|cleave|cleave_fx|swing|swish|thrust|spear_thrust|sword_hit|iai_slash|sheath_flash|cuts)$|sweep_arc|downslash/, 'arc', 'steel'] ];
  const FMIN = { pillar: 1.0, blast: 0.8, crack: 0.9, impact: 0.8, splash: 0.8, ring: 1.0, pool: 0.8, field: 0.7, ice: 0.7, strike: 0.8, spout: 0.8, wave: 0.9, gust: 0.9 };   /* 舊圖有的很小：新版給最小尺寸 */
  const NEL = { grudge: 'dark', thunderV: 'thunder', claw: '', steel: '', ward: 'water', roar: '', earth: 'earth' };   /* 舊色系名 → 特效庫屬性（空＝看頭目） */
  const FXNC = {}; const fxCls = n => { if (n in FXNC) return FXNC[n]; for (const [re, k, p] of FXN) if (re.test(n)) return (FXNC[n] = [k, typeof p === 'function' ? p(n) : p]); return (FXNC[n] = null); };
  let lastCrack = []; const crk0 = () => B.crack;
  /* r3.612.0：咆哮／踏地／衝擊重做（實畫面排查：白色平地環像一灘水、沒有衝擊感）。
   *   咆哮＝嘴前 3 道往前推的音波錐（IM8）＋腳下往前捲的塵浪＋震動；踏地＝地裂＋碎石噴起＋塵浪＋震動；衝擊＝碎石＋塵團（不再用發光白圓）。
   *   顏色跟頭目走（BPAL），沒有對照的用土色。 */
  const BPAL = { ezo: ['#d86a2a', '#ffd2a0', '#3a1808'], ezo_shadow: ['#d86a2a', '#ffd2a0', '#3a1808'], ezo_shadow2: ['#d86a2a', '#ffd2a0', '#3a1808'], ol_chimera: ['#ff6a1a', '#ffd0a0', '#3a1408'], ol_nemean_lion: ['#d89a38', '#fff0c0', '#3a2810'],
    raiju: ['#9a68ff', '#f0e6ff', '#262040'], oni: ['#d8402a', '#ffc0a0', '#3a0c08'], omagatsuhi: ['#8a4ac8', '#ecdcff', '#1a0e24'], kyubi: ['#35b4ff', '#e4f8ff', '#14303e'], gd_fenrir: ['#8fd8ff', '#ffffff', '#2a4454'],
    ibaraki: ['#e2452a', '#ffd0a0', '#2a0a04'], ol_minotaur: ['#c87838', '#ffe0b8', '#2a1408'], ol_polyphemus: ['#b88a58', '#f4dcb8', '#2a1c10'], ts_oni: ['#c0503a', '#ffd0b0', '#2a0c06'], ol_zeus: ['#ffd468', '#fffbe6', '#46381a'], ol_athena: ['#ffd468', '#fffbe6', '#46381a'], ol_sphinx: ['#c8a060', '#fff0c8', '#3a2810'], ol_medusa: ['#7bc96f', '#e6ffd0', '#14280c'] };
  const EARTH = ['#9a7a52', '#e2cfa8', '#2a1e10'];
  const bossNear = (x, y) => { let b = null, bd = HH() * 7; for (const e of G.E) { if (!e.bb || e.st === 'dead') continue; const d = Math.hypot(e.x - x, (e.y - y) * 0.5); if (d < bd) { bd = d; b = e; } } return b; };
  const palOf = (e, P) => (e && e.enc && BPAL[e.enc.id]) || P;
  const bodyK = e => HH() * SC.depth(e.y) * Math.max(1, Math.min(3, e.ratio || e.size || 1));
  function dust(t, x, y, w, P, o) { o = o || {}; const c = t.mix(P[0], EARTH[0], 0.55);
    t.part('IM7', x, y - w * 0.12, w, { f: o.f || 1, life: o.life || 700, mode: 'source-over', col: t.mix(c, '#000000', 0.25), a: 0.5 * (o.a || 1), grow: 0.55, sy: o.sy || 0.5, fi: 0.08, fp: 1.4 });
    t.part('IM7', x, y - w * 0.14, w * 0.9, { f: o.f || 1, life: (o.life || 700) * 0.85, mode: 'source-over', col: t.mix(c, '#ffffff', 0.2), a: 0.55 * (o.a || 1), grow: 0.5, sy: (o.sy || 0.5) * 0.95, fi: 0.08, fp: 1.4 }); }
  B.roarFx = function (e, P, face, my) { if (e && mx('roar', e, { x: e.x, y: e.y, f: face || e.face || 1, my: my !== undefined && e.y - my > bodyK(e) * 0.3 && e.y - my < bodyK(e) * 0.9 ? my : 0 }, palOf(e, P))) return true; const t = T5(); if (!t || !e || !t.ep('IM8') || !t.ep('IM7')) return false; P = palOf(e, P || EARTH); const kb = bodyK(e), f = face || e.face || 1, x0 = e.x + f * kb * 0.5, y0 = my !== undefined && e.y - my > kb * 0.3 && e.y - my < kb * 0.9 ? my : e.y - kb * 0.45;   /* 呼叫端有給嘴的高度就用 */
    for (let i = 0; i < 3; i++) t.later(i * 6, () => { const xx = x0 + f * kb * (0.55 + i * 0.65), w = kb * (1.1 + i * 0.55);
      t.part('IM8', xx, y0, w, { f: -f, life: 380, mode: 'source-over', col: P[2], a: 0.35, grow: 0.3, sx0: 0.6, sx1: 1.15 });
      t.part('IM8', xx, y0, w, { f: -f, life: 380, mode: 'lighter', col: P[0], a: 1 - i * 0.15, grow: 0.3, sx0: 0.6, sx1: 1.15 }); t.part('IM8', xx, y0, w * 0.92, { f: -f, life: 300, mode: 'lighter', col: P[1], a: 0.7 - i * 0.15, grow: 0.3, sx0: 0.6, sx1: 1.1 }); });
    t.later(3, () => { dust(t, e.x + f * kb * 1.1, e.y, kb * 2.4, P, { f, life: 760 }); t.pt('wind_dust', e.x + f * kb * 1.2, e.y, kb, 10, { sp: 7, rx: 1.4 }); });
    SC.shake = Math.max(SC.shake || 0, 6); return true; };
  B.stompFx = function (x, y, R, P) { { const e = TCUR || VCUR || bossNear(x, y); if (mx('stomp', e, { x, y, w: HH() * SC.depth(y) * Math.max(1.4, Math.min(4.6, R * 2)) }, palOf(e, P))) return true; } const t = T5(); if (!t || !t.ep('IM6') || !t.ep('IM7')) return false; const e = bossNear(x, y); P = palOf(e, P || EARTH); const k = HH() * SC.depth(y), w = k * Math.max(1.2, Math.min(4, R * 2));
    B.crack(x, y, Math.min(3.2, R * 1.3)); t.part('IM6', x, y - w * 0.22, w * 0.75, { life: 520, mode: 'source-over', col: t.mix(EARTH[0], P[0], 0.25), a: 0.95, grow: 0.25 });
    dust(t, x, y, w * 1.25, P, { life: 820 }); SC.shake = Math.max(SC.shake || 0, 7); return true; };
  B.impactFx = function (x, y, R, P) { { const e = TCUR || VCUR || bossNear(x, y); if (mx('impact', e, { x, y, w: HH() * SC.depth(y) * Math.max(0.9, Math.min(3.4, R * 1.7)), sm: R < 0.85 }, palOf(e, P))) return true; } const t = T5(); if (!t || !t.ep('IM6') || !t.ep('IM7')) return false; const e = bossNear(x, y); P = palOf(e, P || EARTH); const k = HH() * SC.depth(y), w = k * Math.max(0.9, Math.min(3, R * 1.6));
    t.part('IM6', x, y - w * 0.2, w * 0.6, { life: 420, mode: 'source-over', col: t.mix(EARTH[0], P[0], 0.25), a: 0.9, grow: 0.2 }); dust(t, x, y, w, P, { life: 600 }); SC.shake = Math.max(SC.shake || 0, 4); return true; };
  /* r3.612.0：爪、咬、斬、突刺的共用畫面（Gemini 零件 CL／SL），給原本「只有預警、沒有畫面」的招補上。kb＝頭目身高像素，P＝色系（null＝跟最近的頭目） */
  function inkPart(t, n, x, y, w, P, o) { t.part(n, x, y, w * 1.05, Object.assign({}, o, { mode: 'source-over', col: P[2], a: 0.6 * (o.a || 1) }));   /* r3.616.0：墨底加深，淺色地面也看得清 */ t.part(n, x, y, w, Object.assign({}, o, { mode: 'lighter', col: P[0], a: o.a || 1 })); t.part(n, x, y, w * 0.9, Object.assign({}, o, { mode: 'lighter', col: P[1], a: 0.55 * (o.a || 1) })); }
  B.clawFx = function (x, y, kb, f, P, n) { if (mx('claw', null, { x, y, w: kb * 1.15, f: f || 1, two: n === 'CL2' }, P)) return true; const t = T5(); n = n || 'CL2'; if (!t || !t.ep(n)) return false; P = P || palOf(bossNear(x, y), EARTH); inkPart(t, n, x, y, kb * 1.1, P, { f: f || 1, life: 380, grow: 0.12, sx0: 0.7, sx1: 1.05 }); t.pt('wind_dust', x, y + kb * 0.4, kb, 5, { sp: 6 }); SC.shake = Math.max(SC.shake || 0, 3); return true; };
  B.biteFx = function (x, y, kb, f, P) { if (mx('bite', null, { x, y, w: kb * 1.15, f: f || 1 }, P)) return true; const t = T5(); if (!t || !t.ep('CL6')) return false; P = P || palOf(bossNear(x, y), EARTH); inkPart(t, 'CL6', x, y, kb * 1.15, P, { f: f || 1, life: 380, grow: -0.15 }); t.later(4, () => { if (t.ep('SL9')) inkPart(t, 'SL9', x, y, kb * 0.7, P, { life: 220 }); }); SC.shake = Math.max(SC.shake || 0, 4); return true; };
  B.slashFx = function (x, y, kb, f, P, n, rot) { if (mx('slash', null, { x, y, w: kb * 1.3, f: f || 1, n: n || 'SL1', rot }, P)) return true; const t = T5(); n = n || 'SL1'; if (!t || !t.ep(n)) return false; P = P || palOf(bossNear(x, y), EARTH); inkPart(t, n, x, y, kb * 1.3, P, { f: f || 1, rot: rot || 0, life: 380, grow: 0.1, sx0: 0.6, sx1: 1.1 }); return true; };
  B.thrustFx = function (x, y, kb, f, P) { if (mx('thrust', null, { x: x + f * kb * 0.6, y, w: kb * 1.6, f: f || 1 }, P)) return true; const t = T5(); if (!t || !t.ep('SL6')) return false; P = P || palOf(bossNear(x, y), EARTH); inkPart(t, 'SL6', x + f * kb * 0.6, y, kb * 1.6, P, { f: f || 1, life: 240, sx0: 0.4, sx1: 1.15 }); return true; };
  /* r3.613.0：火柱（實畫面只有一團主角高的火，不像柱）：地面噴發 EX8 → 拉長的火焰 FI4 三層往上疊（約 2.6 身高）→ 旋火 FI8 往上竄＋火星＋焦痕＋震動 */
  B.pillarFx = function (x, y, H2, P, el) { if (mx('pillar', null, { x, y, h: H2 || 2.6 }, P || FP.fire, el)) return true; const t = T5(); if (!t || !t.ep('FI4') || !t.ep('EX8')) return false; P = P || FP.fire; const k = HH() * SC.depth(y), h = k * (H2 || 2.6);
    inkPart(t, 'EX8', x, y - k * 0.3, k * 1.6, P, { life: 420, grow: 0.2 });
    for (let i = 0; i < 3; i++) t.later(i * 3, () => inkPart(t, 'FI4', x + (i - 1) * k * 0.12, y - h * (0.3 + i * 0.22), k * (1.1 - i * 0.18), P, { life: 760 - i * 80, sy: 1.6, grow: 0.15, fp: 1.6 }));
    if (t.ep('FI8')) t.later(5, () => inkPart(t, 'FI8', x, y - h * 0.55, k * 0.9, P, { life: 640, sy: 1.5, rise: 30, grow: 0.2 }));
    t.scorch(x, y, k, 0.8, P, 1600); t.pt('fire_ember', x, y - k * 0.6, k, 12, { sp: 6 }); SC.shake = Math.max(SC.shake || 0, 5); return true; };
  /* r3.613.0：變身煙（茨木老婦之計等）：兩層往外翻的煙團 P3_9＋地面塵 */
  B.smokeFx = function (x, y, kb, P) { if (mx('smoke', null, { x, y, w: kb * 1.4 }, P)) return true; const t = T5(); if (!t || !t.ep('P3_9')) return false; P = P || ['#8a7a8c', '#e8e0ea', '#1c161e'];
    for (let i = 0; i < 3; i++) { const ox = (i - 1) * kb * 0.45, oy = i === 1 ? -kb * 0.35 : 0; t.later(i * 2, () => { t.part('P3_9', x + ox, y - kb * 0.5 + oy, kb * 1.4, { life: 1000, mode: 'source-over', col: t.mix(P[0], '#000000', 0.35), a: 0.95, grow: 0.7, fi: 0.05, fp: 1.2 });
      t.part('P3_9', x + ox, y - kb * 0.58 + oy, kb * 1.2, { life: 900, mode: 'source-over', col: P[0], a: 0.9, grow: 0.65, fi: 0.05, fp: 1.2 }); }); } dust(t, x, y, kb * 1.6, P, { life: 700 }); return true; };
  /* 雨：落地水花（P3_4）＋水珠 */
  B.rainSplash = function (x, y) { const t = T5(); if (!t || !t.ep('P3_4')) return false; const k = HH() * SC.depth(y); t.part('P3_4', x, y - k * 0.1, k * 0.45, { life: 300, mode: 'lighter', col: '#b8d4f0', a: 0.55, sy: 0.6, grow: 0.3 }); return true; };
  /* r3.616.0：暈眩：頭上三顆繞圈的星光（SL9），kb＝頭目身高像素 */
  B.dazeFx = function (e, kb, head) { if (e) { e._dzT = G.t + 30; return true; }   /* r3.625.0：頭目暈眩不畫頭上星星，改成血條下方「暈眩」標籤 */ const t = T5(); if (!t || !t.ep('SL9')) return false; let hy = head ? head[1] - kb * 0.15 : e.y - kb * Math.max(1, Math.min(2.6, e.ratio || e.size || 1)) * 0.8; const hx = head ? head[0] : e.x; try { const top = SC.cam.y - SC.view().vh / 2 + kb * 0.55; if (hy < top) hy = top; } catch (x) {}   /* 大型頭目頭在畫面外：星星壓到畫面上緣內 */   /* head＝頭部掛點（有就用） */
    for (let i = 0; i < 3; i++) { const a0 = G.t * 0.12 + i * 2.094, at = () => { const a = G.t * 0.12 + i * 2.094; return [hx + Math.cos(a) * kb * 0.45, hy + Math.sin(a) * kb * 0.12]; };
      t.part('SL9', hx + Math.cos(a0) * kb * 0.5, hy, kb * 0.95, { life: 320, mode: 'lighter', col: '#ffd84a', a: 1, at }); t.part('SL9', hx + Math.cos(a0) * kb * 0.5, hy, kb * 0.55, { life: 320, mode: 'lighter', col: '#ffffff', a: 0.8, at }); } return true; };
  /* r3.616.0：翼風／強風：沿直線依序推出 3 道風壓（WI4 羽翼風、WI6 風痕）＋地面揚塵；len＝身高倍長度 */
  B.galeFx = function (x0, y, f, len, P, hk) { if (mx('gale', null, { x: x0, y, f, len, hk }, P)) return true; const t = T5(); if (!t || !t.ep('WI4') || !t.ep('WI6')) return false; P = P || ['#c8a86a', '#fff0d0', '#3a2a14']; const k = HH() * SC.depth(y);
    for (let i = 0; i < 3; i++) t.later(i * 5, () => { const x = x0 + f * k * len * (0.2 + i * 0.3);
      inkPart(t, i === 1 ? 'WI4' : 'WI6', x, y - k * 0.6 * (hk || 1), k * (1.8 + i * 0.3) * (hk || 1), P, { f, life: 460, grow: 0.25, sx0: 0.6, sx1: 1.15, a: 1 }); dust(t, x, y, k * 1.6, P, { f, life: 600, a: 0.8 }); });
    t.pt('wind_dust', x0 + f * k * len * 0.5, y, k, 12, { sp: 9, rx: len * 0.4 }); SC.shake = Math.max(SC.shake || 0, 4); return true; };
  /* r3.616.0：天降光槍：從上方斜落的光槍（SL6 轉向下）→ 落地衝擊（SL7＋碎石塵）。n＝落下格數 */
  B.lanceDrop = function (x, y, P, n) { if (mx('lance', null, { x, y, n }, P || FP.holy)) return true; const t = T5(); if (!t || !t.ep('SL6') || !t.ep('SL7')) return false; P = P || ['#ffd468', '#fffbe6', '#46381a']; const k = HH() * SC.depth(y), N = n || 14, t0 = G.t, at = () => { const q = Math.min(1, (G.t - t0) / N); return [x + k * 1.2 * (1 - q), y - k * 0.5 - k * 3.2 * (1 - q)]; };
    inkPart(t, 'SL6', x + k * 1.2, y - k * 3.7, k * 1.8, P, { rot: 1.93, life: N * 16.7 + 60, at, fi: 0.15, fp: 3 });
    t.later(N, () => { inkPart(t, 'SL7', x, y - k * 0.55, k * 1.3, P, { life: 360, grow: 0.15 }); B.impactFx(x, y, 0.9, P); }); return true; };
  /* r3.616.0：神盾凝視／衝擊：盾面往前推出的光錐（IM8），色系 P */
  B.coneFx = function (x, y, f, kb, P, a) { if (mx('cone', null, { x, y, f, w: kb * 1.95, a, gaze: /medusa|athena/.test(((TCUR || VCUR || {}).enc || {}).id || '') }, P)) return true; const t = T5(); if (!t || !t.ep('IM8')) return false; inkPart(t, 'IM8', x + f * kb * 0.9, y, kb * 1.9, P, { f: -f, life: 360, grow: 0.3, sx0: 0.5, sx1: 1.15, a: a || 1 }); return true; };
  /* r3.617.0：通用零件發射（給各頭目檔用）：n＝零件名，帶墨底三層；o 同 part */
  B.inkFx = function (n, x, y, w, P, o) { if (mx('part', null, { n, x, y, w, d: o }, P)) return true; const t = T5(); if (!t || !t.ep(n)) return false; inkPart(t, n, x, y, w, P, o || {}); return true; };
  /* 吸取：從 (x0,y0) 流向 (x1,y1) 的能量絲（DV3，轉向對準），P 色系 */
  B.streamFx = function (x0, y0, x1, y1, P, a) { if (mx('stream', null, { x: x0, y: y0, x1, y1, a }, P)) return true; const t = T5(); if (!t || !t.ep('DV3')) return false; const d = Math.hypot(x1 - x0, y1 - y0), rot = Math.atan2(y1 - y0, x1 - x0);
    inkPart(t, 'DV3', (x0 + x1) / 2, (y0 + y1) / 2, d * 1.05, P, { rot, life: 300, sy: 0.7, a: a || 0.9 }); return true; };
  B.fxNew = function (n, x, y, w, face, o) { const c = fxCls(n); if (!c) return false; const EL = G.YSK && G.YSK.ELFX, t = T5(); if (!EL || !EL.on || !EL.KIND || !t) return false;
    o = o || {}; const [kd, pk] = c; if (o.gy !== undefined && /^(pillar|spout|strike)$/.test(kd)) y = Math.min(o.gy, y + HH() * SC.depth(y) * 2.5);   /* 直立類（火柱、水柱、落雷）：貼舊圖底部；平貼地面的（環、地裂、水花）舊圖中心就是地面 */
    const P = FP[pk] || FP.fire, k = HH() * SC.depth(y), R = Math.max(FMIN[kd] || 0.4, Math.min(5, (w || k * 1.6) / k / 2)), f = face || 1, E = { face: f, x, y }, K = EL.KIND;
    if (Math.abs(x - G.H.x) > 1400) return true;
    { const e9 = TCUR || VCUR || bossNear(x, y), W9 = R * k * 2, el = NEL[pk] === undefined ? pk : NEL[pk], o9 = { x, y, w: W9, f, life: o.life, gy: o.gy };   /* 新特效庫；沒有就往下走舊的 */
      if (e9 && kd === 'crack') { if (B.crack(x, y, Math.min(3.2, R * 1.2))) return true; }
      else if (e9 && kd === 'arc') { if (!(B._arcT && G.t - B._arcT < 4)) { const near = Math.hypot(G.H.x - x, (G.H.y - y) * 1.4) < R * k * 1.1, el2 = el === 'steel' ? '' : el; if (G.MFX && G.MFX.rdy(e9)) { B._arcT = G.t; const px = near ? G.H.x : x + f * R * k * 0.35, py = near ? G.H.y - k * 0.55 : y; t.later(4, () => mx('arc', e9, { x: px, y: py, w: k * Math.min(1.5, Math.max(0.8, R * 0.7)) }, palOf(e9, P), el2)); return false; } } else return false; }
      else if (e9 && kd === 'breath') { if (mx('breath', e9, { x: x - f * R * k * 0.85, y, w: R * k * 1.9, f, life: o.life, gy: e9.y }, P, el)) return true; }
      else if (e9 && kd === 'pillar') { if (mx('pillar', e9, { x, y, h: Math.max(2.4, Math.min(3.8, R * 1.8)) }, P, el)) return true; }
      else if (e9 && kd === 'ring' && (pk === 'roar' || (pk === 'ice' && /howl/.test(n)))) { if (B.roarFx(e9, pk === 'ice' ? FP.ice : null, f, y)) return true; }
      else if (e9 && kd === 'ring' && pk === 'earth') { if (B.stompFx(x, o.gy !== undefined ? o.gy : y, R, P)) return true; }
      else if (e9 && kd === 'impact') { if (B.impactFx(x, y, R, null)) return true; }
      else if (e9 && kd === 'gust') { if (mx('gale', e9, { x: x - f * R * k * 0.6, y: e9.y, f, len: R * 2, hk: 1 }, P, el)) return true; }
      else if (e9 && mx(kd === 'ice' ? 'spikes' : kd, e9, o9, P, el)) return true; }
    switch (kd) {
      case 'breath': if (!t.ep('P3_1')) return false; K.breath(E, { p: pk === 'fire' ? 'fire' : '', soul: pk !== 'fire' }, P, x - f * R * k * 0.2, y, k * 1.35, o.life || 50, y, R * 1.8 / 1.35); t.scorch(x + f * R * k * 0.8, y, k, R * 0.9, P, 1600); break;
      case 'pillar': if (B.pillarFx(x, y, Math.max(2.2, Math.min(3.4, R * 1.6)), P)) break; t.flame(x, y, k * R * 1.2, P, 700); t.flame(x + k * 0.12, y - k * R * 0.55, k * R * 0.95, P, 620, -50); t.flame(x - k * 0.1, y - k * R * 1.05, k * R * 0.7, P, 540, -100); t.flame(x + k * 0.2, y + 2, k * R * 0.8, P, 520, -60); t.scorch(x, y, k, R * 0.8, P, 1400); t.pt('fire_ember', x, y - k * 0.4, k, 6, { sp: 4 }); break;
      case 'field': K.field(null, {}, P, x, y, k, o.life || 120, y, Math.min(1.4, R * 0.8)); break;
      case 'blast': if (!['EX2', 'EX3', 'EX4'].every(m => t.ep(m))) return false; K.stamp(E, { im: ['EX2', 'EX3', 'EX4'], dt: 5, w: 1.8, pt: pk === 'fire' ? 'ember' : '' }, P, x, y, k, 40, y, R / 0.9); if (pk === 'fire') t.scorch(x, y, k, R * 0.6, P, 1200); break;
      case 'strike': K.strike(null, {}, pk === 'thunder' ? FP.thunder : P, x, y, k, 30, y, Math.min(1.2, R * 0.7)); break;
      case 'ring': if (pk === 'roar' || pk === 'ice') { const e = bossNear(x, y); if (e && B.roarFx(e, pk === 'ice' ? FP.ice : null, f, y)) break; } if (pk === 'earth' && B.stompFx(x, o.gy !== undefined ? o.gy : y, R, P)) break;   /* r3.612.0 */
        if (!t.ep('IM2')) return false; ['IM2', 'IM3', 'IM4'].forEach((m, i) => t.later(i * 5, () => stp(m, x, y, R * k * 2 * (0.6 + i * 0.22), P, { g: 1, lift: 0, sy: 0.6, life: 420 })));
        if (pk === 'roar' || pk === 'ice') stp('MA5', x, y, R * k * 2, P, { g: 1, lift: 0, sy: 0.55, life: 460 }); if (pk === 'thunder') { stp('P1_9', x, y, R * k * 2.2, P, { g: 1, lift: 0, sy: 0.5, life: 700 }); t.pt('thunder_spark', x, y, k, 12, { sp: 8, rx: R }); }
        if (pk === 'earth' || pk === 'roar') t.pt('wind_dust', x, y, k, 8, { sp: 6, rx: R }); if (pk === 'water') t.pt('water_drop', x, y, k, 10, { sp: 7, rx: R }); break;
      case 'crack': { const dup = lastCrack.some(q => G.t - q[2] < 6 && Math.hypot(q[0] - x, q[1] - y) < k); if (!dup && !B.crack(x, y, Math.min(3.2, R * 1.2))) return false; break; }
      case 'impact': if (!B.impactFx(x, y, R, P)) return false; break;   /* r3.612.0：碎石＋塵團，不再是發光白圓 */
      case 'splash': if (!t.ep('P3_4')) return false; K.stamp(E, { im: ['P3_4'], w: 2, g: 1, lift: 0.3, pt: 'drop' }, P, x, y, k, 40, y, R); break;
      case 'spout': K.spout(E, { p: pk === 'water' ? 'water' : 'wind' }, P, x, y, k, o.life || 60, y, Math.min(2.2, R * 0.8)); break;
      case 'wave': if (!t.ep('P3_6')) return false; K.stamp(E, { im: ['P3_6'], w: 2.4, g: 1, lift: 0.4, pt: 'drop' }, P, x, y, k, 40, y, R / 1.2); break;
      case 'pool': K.pool(null, { p: 'poison' }, P, x, y, k, o.life || 150, y, Math.min(1.6, R * 0.8)); break;
      case 'ice': if (!t.ep('IC3')) return false; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; t.inked('IC3', x + Math.cos(a) * R * k * 0.45, y + Math.sin(a) * R * k * 0.18 - k * 0.3, k * 0.9, { life: 520, t: -i * 30, mode: 'lighter' }, P, 1); } t.pt('ice_snow', x, y, k, 6, { sp: 3 }); break;
      case 'gust': if (!t.ep('WI4')) return false; K.stamp(E, { im: ['WI4'], w: 2.4, fx: 0.6 }, P, x, y, k, 40, y, R / 1.2); break;
      case 'arc': { if (!t.ep('IM1')) return false; if (B._arcT && G.t - B._arcT < 4) return false; B._arcT = G.t;   /* 同一刀多張圖只加一次 */
        const nearH = Math.hypot(G.H.x - x, (G.H.y - y) * 1.4) < R * k * 1.1, px = nearH ? G.H.x : x + f * R * k * 0.35, py = nearH ? G.H.y - k * 0.55 : y, rr = Math.min(1.3, Math.max(0.6, R * 0.5));   /* 主角在刀光範圍內＝衝擊打在主角身上 */
        const PB = palOf(bossNear(x, y), P);   /* r3.612.0：命中衝擊跟頭目色系 */
        t.later(5, () => { stp('IM1', px, py, k * rr * 2.0, PB, { life: 280, a: 0.9 }); dust(t, px, py + k * 0.45, k * rr * 1.4, PB, { life: 420, a: 0.7 }); t.pt(PB === FP.fire || pk === 'blood' || PB[0] === '#ff6a1a' || PB[0] === '#d86a2a' ? 'fire_ember' : 'wind_dust', px, py, k, 7, { sp: 7 }); }); return false; }   /* 回 false＝舊刀光照畫 */
      default: return false; }
    return true; };
  /* 預先載入常用零件 */
  setTimeout(() => { const t = T5(); if (t) ['P3_1', 'IM1', 'IM6', 'IM8', 'CL2', 'CL5', 'CL6', 'CL8', 'SL1', 'SL2', 'SL6', 'SL7', 'SL9', 'FI4', 'FI8', 'EX8', 'FI5', 'P3_9', 'WI4', 'WI6', 'WI3', 'MA1', 'DV1', 'DV3', 'DV4', 'DV6', 'DV7', 'BD1', 'BD2', 'BD3', 'BD4', 'BD8', 'BD9', 'CL1', 'CL3', 'IL1', 'TD1', 'WI2', 'WI8', 'P3_6', 'PR1', 'PR5', 'PR7', 'PR9', 'P2_3', 'P2_4', 'P2_5', 'P2_7', 'SL3', 'SL4', 'P1_1', 'P1_3', 'P2_1', 'SP7', 'EX2', 'EX3', 'EX4', 'IM2', 'IM3', 'IM4', 'MA5', 'P1_9', 'IM5', 'IM7', 'P3_4', 'P3_6', 'IC3', 'WI2', 'WI4', 'WA4', 'P3_3', 'nd_flame'].forEach(n => { try { t.ep(n); } catch (x) {} }); }, 5000);
  B.crack = (x, y, k, o) => { if (lastCrack.some(q => G.t - q[2] < 6 && Math.hypot(q[0] - x, q[1] - y) < 20)) return true; if (mx('crack', null, { x, y, w: HH() * SC.depth(y) * (k || 1.5) })) { lastCrack = lastCrack.filter(q => G.t - q[2] < 30); lastCrack.push([x, y, G.t]); return true; } const t = T5(); if (!t || !t.ep('IM5')) return false; lastCrack = lastCrack.filter(q => G.t - q[2] < 30); lastCrack.push([x, y, G.t]); const w = HH() * SC.depth(y) * (k || 1.5);
    stp('IM5', x, y, w, ['#6a5038', '#a88a66', '#1a120a'], { g: 1, lift: 0.2, life: (o && o.life) || 1100, a: 0.95 }); stp('IM7', x, y, w * 0.9, ['#b09a78', '#e8dcc4', '#2a2014'], { g: 1, lift: 0.3, life: 420, a: 0.7 });
    if (G.VX && G.VX.debris2) G.VX.debris2({ x, y, n: Math.round(4 + (k || 1.5) * 2), spd: 1.1, up: 1.4 }); t.pt('wind_dust', x, y, HH() * SC.depth(y), 6, { sp: 5, rx: k || 1 }); return true; };
  /* 新版燃燒地帶（野太刀火焰零件）：R＝身高倍半徑、life＝格 */
  B.burn = (x, y, R, life) => { const EL = G.YSK && G.YSK.ELFX; if (!EL || !EL.on || !EL.KIND || !T5()) return false; EL.KIND.field(null, {}, EL.PAL.fire, x, y, HH() * SC.depth(y), life || 180, y, R || 0.8); return true; };
  /* 反震特效（依類型） */
  function qFx(typ, x, y, R) { const t = T5(); if (!t) return; const P = QP[typ] || QP.quake, k = HH() * SC.depth(y), W = R * 2;
    if (typ === 'quake') { ['IM2', 'IM3', 'IM4'].forEach((n, i) => t.later(i * 4, () => stp(n, x, y, W * (0.6 + i * 0.2), P, { g: 1, lift: 0, sy: 0.6 }))); B.crack(x, y, R / HH() * 1.1); }
    else if (typ === 'roar') { stp('MA5', x, y, W, P, { g: 1, lift: 0, sy: 0.55 }); t.ring(x, y, k, R / k, P, 420); t.ring(x, y, k, R / k * 0.7, P, 360, -80); }
    else if (typ === 'sigil') { t.part('P2_4', x, y, W, { sy: 0.42, life: 700, col: P[0], mode: 'lighter', a: 0.95, grow: 0.15, fi: 0.05 }); stp('MA1', x, y - 0.5 * k, W * 0.8, P, { life: 600, a: 0.6 }); }
    else if (typ === 'water') { stp('WA4', x, y, W * 0.6, P, { g: 1, lift: 0.45, life: 600 }); stp('P3_4', x, y, W * 0.8, P, { g: 1, lift: 0.3 }); t.pt('water_drop', x, y, k, 12, { sp: 8, rx: R / k }); }
    else if (typ === 'thunder') { stp('P1_3', x, y - 0.1 * k, W, P, { sy: 0.7, life: 360 }); stp('P1_9', x, y, W * 1.1, P, { g: 1, lift: 0, sy: 0.5, life: 900 }); t.pt('thunder_spark', x, y, k, 14, { sp: 9, rx: R / k }); }
    else if (typ === 'wind') { stp('WI2', x, y, W * 0.6, P, { g: 1, lift: 0.45, life: 520 }); stp('WI9', x, y - 0.4 * k, W, P, { life: 300 }); t.pt('wind_leaf', x, y, k, 10, { sp: 8, rx: R / k }); }
    else if (typ === 'blast') { ['EX2', 'EX3', 'EX4'].forEach((n, i) => t.later(i * 4, () => stp(n, x, y - 0.4 * k, W * 0.7, P, { life: 320 }))); B.burn(x, y, R / k * 0.6, 90); }
    else if (typ === 'cry') { for (const d of [-1, 1]) for (let i = 0; i < 3; i++) t.part('P2_7', x + d * (0.3 + i * 0.3) * R, y - 0.5 * k, k * (0.5 + i * 0.2), { f: d, life: 480, t: -i * 90, col: P[0], mode: 'lighter', a: 0.9, grow: 0.6, fi: 0.08, fp: 2 }); }
    SC.shake = Math.max(SC.shake || 0, 9); }
  /* 主角擊飛：H.hop 當高度，落地後 0.4 秒無敵 */
  const AIR = { v: 0, z: 0 };
  function launchHero(h) { const k = HH() * SC.depth(HR.y); AIR.v = Math.sqrt(2 * 0.55 * h * k); AIR.z = Math.max(AIR.z, 0.01); HR.inv = Math.max(HR.inv || 0, Math.round(AIR.v / 0.55 * 2) + 24); }
  function airStep() { if (AIR.z > 0) { AIR.z += AIR.v; AIR.v -= 0.55; if (AIR.z <= 0) { AIR.z = 0; AIR.v = 0; HR.hop = 0; SC.shake = Math.max(SC.shake || 0, 3); } else HR.hop = AIR.z; } }
  B.launchHero = launchHero; B.airStep = airStep;   /* airStep：天下爭霸合戰不跑 STORY.step，由 430 呼叫 */
  (function hk() { if (!G.STORY || !G.STORY.step) return setTimeout(hk, 60); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); airStep(); }; })();
  MV.__quake = { go(e, m) { m.typ = qType(e.enc); m.R = HH() * (1.6 + 0.4 * Math.min(2, e.size || 1)); e.face = sgn(HR.x - e.x);
      for (const n of ['roar', 'stomp', 'slam', 'idle']) if (clip(e, n)) { play(e, n); break; } circle(e.x, e.y, m.R, S(0.6), '255,255,255');
      const t = T5(); if (t) for (let i = 0; i < 3; i++) t.later(i * 12, () => t.star(e.x, chestY(e), HH() * e.size * 0.9, QP[m.typ] || QP.quake, 220)); },
    step(e, m) { if (m.t < S(0.6)) { e.at = Math.min(e.at, 200); return false; }
      if (m.t === S(0.6)) { if (!B.mf(e, 'shock', { x: e.x, y: e.y, r: m.R / HH() })) qFx(m.typ, e.x, e.y, m.R);
        for (const o of who()) { if (Math.hypot(o.x - e.x, (o.y - e.y) * 1.6) > m.R) continue;
          if (o === HR) { if (G.hurtHero(e.atk * 0.4, e.x)) { if (G.knockHero) G.knockHero(e.x, e.y, 2.4); launchHero(0.7); } }
          else if (G.PARTY && G.PARTY.list.includes(o)) { G.PARTY.hurt(o, e.atk * 0.4, e.x, e); if (G.knockAlly) { o._kbG = 0; G.knockAlly(o, e.x, e.y, 2.4, 0.7); } }
          else if (G.MALLY && G.MALLY.list.includes(o)) { G.MALLY.hurt(o, e.atk * 0.4 * 0.5); if (G.knockAlly) { o._kbG = 0; G.knockAlly(o, e.x, e.y, 2.4, 0.7); } } }   /* 震開：夥伴、地圖盟友一起震飛 */
        e._vulnT = G.t + S(1); }
      return m.t > S(0.6) + S(1.0); } };
  const BIGK = /ult|hyakki|burst|__burst|yako|storm|trio|mugen|final|big|daisumo|sessho|tamamo|banrai|raijin|hyaku|senjin|kaison_ult|tsunami|amano|__quake/;
  function quakeStep(enc) { if (!enc || enc.done) return; enc.qh = enc.qh || []; const now = G.t; if (enc.qcd > 0) enc.qcd--; enc.qh = enc.qh.filter(t => now - t < 240);
    /* r3.803.0：貼身計時——主角待在任一頭目身邊（約 1.6＋0.5×體型 個身高）連續 3 秒，就算打中次數不夠也震開 */
    const ppl = [HR].concat(G.PARTY ? G.PARTY.list.filter(P => P.st !== 'down') : [], mal()), near = alive(enc).some(u => !u.ally && ppl.some(o => Math.hypot(u.x - o.x, (u.y - o.y) * 1.6) < HH() * (1.6 + 0.5 * (u.size || 1))));   /* 主角、夥伴、地圖盟友任一人貼身都算 */ enc.melT = near ? (enc.melT || 0) + 1 : Math.max(0, (enc.melT || 0) - 3);
    if (enc.qcd > 0 || (enc.qh.length < qN(enc) && enc.melT < S(3)) || qType(enc) === null || (enc.D && enc.D.noQuake)) return;
    const L = alive(enc).filter(e => !e.ally); if (!L.length) return; const e = L.sort((a, b) => Math.hypot(a.x - HR.x, a.y - HR.y) - Math.hypot(b.x - HR.x, b.y - HR.y))[0];
    if (e.inv > 0 || e.open > 0 || e.stun >= 1e8 || e.dizzy || e.hide || (e.mv && (e.mv._big || BIGK.test(e.mv.k)))) return;
    if (e.mv) end(e); enc.qh.length = 0; enc.melT = 0; enc.qcd = S(8); begin(e, '__quake'); }   /* r3.803.0：冷卻 10 → 8 秒 */
  B.quakeStep = quakeStep;
  const kOf = (e, k) => { const o = (e.kit && e.kit[k]) || (e.D.kit && e.D.kit[k]);   /* r3.588.0：e.kit＝單位自己的設定（45 模板自動產生） */ return typeof o === 'function' ? o(e) : o; };
  const after = (e, t) => { if (e.enc) e.enc.cd = S(t); };
  B.MV = MV;
  MV.__melee = { go() {}, step(e, m) { const o = kOf(e, 'melee'); if (!o) { after(e, 0.3); return true; } if (!B.kit.melee(e, m, o)) return false; after(e, rnd(0.3, 0.5)); return true; } };
  MV.__close = { go() {}, step(e, m) { const o = kOf(e, 'close'); if (!o) { after(e, 0.3); return true; } B.kit.close(e, m, Object.assign({ then: '__melee' }, o)); return false; } };
  /* 爆發：依序跑頭目自己的招（每招整體加速 ×1.33），招與招之間 0.3 秒；節奏型 '__pause' 停 0.6 秒；結束破綻 1.8 秒 */
  MV.__burst = { go(e, m) { const b = e.D.kit.burst; m.q = (typeof b.seq === 'function' ? b.seq(e) : b.seq).slice(); m.sub = null; m.gap = 0; B.kit.burstCue(e, b.name); },
    step(e, m) { if (m.gap > 0) { m.gap--; if (e.an !== 'idle' && clip(e, 'idle')) play(e, 'idle', true); return false; }
      if (!m.sub) { const k = m.q.shift(); if (!k) { B.kit.breach(e, 1.8); after(e, 1.8); return true; } if (k === '__pause') { m.gap = S(0.6); return false; } const mv = mvOf(e, k); if (!mv) return false;
        m.sub = { k, t: 0 }; m.subMv = mv; e.face = sgn(H.x - e.x); try { mv.go(e, m.sub); } catch (x) { m.sub = null; } return false; }
      let done = false; for (let i = 0; i < (m.t % 3 === 0 ? 2 : 1) && !done; i++) { m.sub.t++; try { done = m.subMv.step(e, m.sub); } catch (x) { done = true; } }
      if (done) { if (m.subMv.stop) try { m.subMv.stop(e, m.sub); } catch (x) {} m.sub = null; m.gap = S(0.3); } return false; },
    stop(e, m) { if (m.sub && m.subMv && m.subMv.stop) try { m.subMv.stop(e, m.sub); } catch (x) {} } };
  /* r3.580.0：頭目共用招式工具（普攻、近身技）。o.an＝動作、o.off／o.r＝前方距離／半徑（身高倍）、o.part＝刀光零件、o.P＝色、o.m＝倍率 */
  const jabN = () => { const d = dI(); return d <= 0 ? 1 : d <= 2 ? 2 : 3; };
  B.kit = { jabN,
    /* 普攻：無地面警示；第 1 下起手 at0（預設 0.4 秒）、之後 at1（0.25）；最後一下小擊退 */
    melee(e, m, o) { if (m.t === 1) { m.n = o.n || jabN(); m.i = 0; m.t0 = 1; e.face = sgn(H.x - e.x); play(e, o.an); const t = T5(); if (t) t.star(e.x + e.face * HH() * 0.6, chestY(e), HH() * 0.8, o.P || QP.roar, 240); }
      const k = m.t - m.t0, T = S(m.i === 0 ? (o.at0 || 0.4) : (o.at1 || 0.25)), hitAt = T + (o.hf || 6);
      if (k < T) { e.at = Math.min(e.at, o.hold || 200); return false; }
      if (k === T) G.hitstop = Math.max(G.hitstop || 0, 2);
      if (k === hitAt) { m.i++; const last = m.i >= m.n, x = e.x + e.face * HH() * (o.off || 1.0), k2 = HH() * SC.depth(e.y);
        if (B.mf(e, 'jab', { x, y: e.y, r: o.r || 1.5, i: m.i - 1, last, claw: /^(CL|BI)/.test(o.part || '') })) { /* 新特效 */ } else if (o.part) { const t5 = T5(), P2 = palOf(e, o.P || QP.roar); if (t5 && t5.ep(o.part)) { inkPart(t5, o.part, x, e.y - k2 * 0.6, k2 * (o.w || 2.0) * Math.max(1, e.size * 0.8), P2, { f: m.i % 2 ? -e.face : e.face, rot: (m.i % 2 ? 0 : 0.5) * e.face, life: 380, grow: 0.12, sx0: 0.7, sx1: 1.05 }); B.impactFx(x, e.y, 0.8, P2); } else stp(o.part, x, e.y - k2 * 0.6, k2 * (o.w || 2.0) * Math.max(1, e.size * 0.8), o.P || QP.roar, { f: e.face, rot: (m.i % 2 ? 0 : 0.5) * e.face, life: 240 }); }   /* r3.619.0：普攻（所有頭目）改墨底三層＋命中塵，停留較久 */
        if (Math.hypot(H.x - x, (H.y - e.y) * 1.6) < HH() * (o.r || 1.5) && hit(e, last ? (o.m || 0.9) : (o.m || 0.9) * 0.8) && last && G.knockHero) G.knockHero(e.x, e.y, o.kb || 0.9); }
      if (k > hitAt + S(m.i >= m.n ? 0.4 : 0.15)) { if (m.i >= m.n) return true; m.t0 = m.t; e.face = sgn(H.x - e.x); play(e, o.an); }
      return false; },
    /* 近身技：o.jump＝跳撲（拋物線＋落地小震），否則衝刺步；蓄 o.at（0.25～0.35 秒）；到了換成 o.then 招 */
    close(e, m, o) { if (m.t === 1) { play(e, o.an, true); e.face = sgn(H.x - e.x); m.sx = e.x; m.sy = e.y; const d = Math.hypot(H.x - e.x, H.y - e.y), L = Math.min(HH() * (o.max || 3.2), Math.max(0, d - HH() * (o.stop || 1.2)));
        m.tx = e.x + (H.x - e.x) / (d || 1) * L; m.ty = e.y + (H.y - e.y) / (d || 1) * L * 0.8; m.n = Math.max(6, Math.round(L / (o.v || 22))); }
      const W = S(o.at || 0.3); if (m.t < W) { e.at = Math.min(e.at, 150); return false; }
      const q = Math.min(1, (m.t - W) / m.n), nx = m.sx + (m.tx - m.sx) * q, ny = m.sy + (m.ty - m.sy) * q; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; }
      e.lift = o.jump ? Math.sin(q * Math.PI) * HH() * 1.2 : (e.lift || 0); const t = T5();
      if (t && m.t % 3 === 0) { if (o.jump) t.pt('wind_dust', e.x, e.y, HH(), 1, { sp: 2 }); else t.pt(o.trail || 'wind_dust', e.x, e.y, HH() * SC.depth(e.y), 2, { sp: 3 }); }
      if (q >= 1) { if (o.jump) e.lift = 0; if (o.jump) { if (!B.mf(e, 'land', { x: e.x, y: e.y, r: 0.9 })) stp('IM7', e.x, e.y, HH() * 1.8, QP.quake, { g: 1, lift: 0.3, life: 360 }); SC.shake = Math.max(SC.shake || 0, 4); if (Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < HH() * 0.9) hit(e, 0.8); }
        e.mv = { k: o.then, t: 0 }; } return false; },
    /* 爆發開場：身上紅光＋字幕 */
    /* 破綻：sec 秒內不出招、受傷 ×1.2、頭上「破綻！」 */
    breach(e, sec) { e._vulnT = G.t + S(sec); if (e.enc) e.enc.cd = Math.max(e.enc.cd || 0, S(sec)); },
    /* r3.581.0：通用（D.kit 設定）：在頭目「下一格就要選招」時先插入 普攻／近身技／爆發；其餘交回各頭目的 director。
     * D.kit = { melee: o 或 e=>o, close: o 或 e=>o, burst: { name, type, seq: [招名…] 或 e=>[…] } }；'__pause'＝停 0.6 秒（節奏型） */
    pre(enc) { const D = enc.D && enc.D.kit; if (!D || enc.done) return; enc._kt = (enc._kt || 0) + 1;   /* r3.589.0：自己的計時（各頭目自訂指揮不會加 enc.t → 爆發原本永遠不觸發） */ const e = enc.units.filter(u => u.st !== 'dead' && !u.ally && !u.clone && !u.head).sort((a, b) => Math.hypot(H.x - a.x, H.y - a.y) - Math.hypot(H.x - b.x, H.y - b.y))[0]; if (!e || e.mv || e.st === 'hurt' || e.inv > 0 || e.hide || e._vulnT > G.t) return;
      if (enc.cd !== 1 || (!enc.D.tkWalk && TKON())) return;   /* 天下爭霸：普攻由 431 tkDir 出，這裡不插手（否則打不到人時會卡 99 秒不出手） */ const v = enc.v || (enc.v = {}), c = v._kc || (v._kc = { burst: S(8), close: 0 }); for (const k in c) if (c[k] > 0) c[k] -= 0;   /* 冷卻用時間戳 */
      const now = enc._kt, dist = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), hi = dI() >= 3, ok = k => !(c[k] > now);
      let k = null; if (D.burst && ok('burst') && dist < HH() * 4.5 && now > S(8) && (!D.burst.when || D.burst.when(e))) { k = '__burst'; c.burst = now + S(hi ? 14 : 21); }
      else if (D.close && ok('close') && dist > HH() * 3.4 && kOf(e, 'close')) { k = '__close'; c.close = now + S(4.5); }
      else if (D.melee && dist < HH() * (1.6 + 0.4 * Math.min(2.5, e.size || 1)) && Math.random() < 0.55 && kOf(e, 'melee')) k = '__melee';   /* r3.589.0：設定回傳空＝這階段不用；大體型距離放寬 */
      if (!k) return; begin(e, k); if (e.mv) enc.cd = S(99); },
    burstCue(e, name) { e.flash = 10; const t = T5(); if (B.mf(e, 'cue')) { /* 新特效 */ } else if (t) t.star(e.x, chestY(e), HH() * e.size * 1.2, ['#ff4a3a', '#ffd0c8', '#2a0806'], 320); if (name) G.UI.toast(name); } };
  /* 計數：主角或夥伴在頭目身邊打中頭目；破綻中受傷 ×1.2 */
  (function hkD() { if (!G.damageOni) return setTimeout(hkD, 60); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
    if (e && e.bb && e.enc && !e.ally && !e.prop && e.st !== 'dead') { if (e._vulnT > G.t) mult *= 1.2; const a = opt && opt.party && opt.party.x !== undefined ? opt.party : HR;
      if (Math.hypot(a.x - e.x, (a.y - e.y) * 1.6) < HH() * (1.6 + 0.5 * (e.size || 1)) && e.enc.lastQh !== G.t) { e.enc.lastQh = G.t; (e.enc.qh = e.enc.qh || []).push(G.t); } }
    return d0.apply(this, arguments); }; })();

  /* ---------------- 掛勾 ---------------- */
  const step0 = G.oniStep; G.oniStep = e => (e.bb ? stepUnit(e) : step0(e));
  const fx0 = G.fxStep; G.fxStep = function () { fx0(); if (G.MFX) G.MFX.step(); if (B.foes.length) foeStep(); if (B.enc || B.fx.length || B.proj.length || B.allies.length || B.tg.length || B.zones.length || B.props.length) { encStep(); allyStep(); projStep(); } };   /* r3.798.0：一般怪借用頭目招式的預警（沒有頭目戰時）也要倒數，不然打完會一直留在地上 */
  /* ---------------- 天下爭霸（431）：同時好幾位敵方頭目武將——不佔 B.enc（沒有大血條），單位放 G.E（本傳主迴圈走 stepUnit），這裡只跑出招指揮 ---------------- */
  B.foes = [];
  B.foeStart = function (id, o) { o = o || {}; const D = DEF[id], u = D && A.get(D.unit); if (!u) return null; if (G.VX && G.VX.x2) G.VX.x2('x2_boss');
    const n = D.actors.length, enc = { id, D, units: [], stock: 3, diff: o.diff || 0, cd: S(1.5), trioCd: S(14), ultCd: S(4), stormCd: 0, done: false, t: 0, name: o.name || D.name, v: {}, foe: 1 };
    D.actors.forEach((a, i) => { const ua = A.get(a.unit || D.unit) || u, idle = ua.act[a.id + '_idle_' + D.dir]; if (!idle) return; const vh = idle.f.map(f => f[5]).sort((p, q) => p - q)[idle.f.length >> 1];
      let x = (o.x || HR.x + HH() * 4) + (n > 1 ? (i - 1) * HH() * 1.6 : 0), y = (o.y || HR.y) + (n > 1 ? [0, -26, 26][i] : 0); const sp = SC.snap(x, y, 'open', 400) || SC.snap(x, y, 'walk', 600); if (sp) [x, y] = sp;
      const e = { type: 'b_' + id, bb: 1, enc, D, actor: a.id, name: a.name, def0: a, unit: a.unit || D.unit, size: a.size, vh, ratio: a.size, x, y, lv: o.lv || 1, atk: o.atk || 10, def: 2 * (o.lv || 1),
        hp: Math.round((o.hp || 1000) / n), hpMax: Math.round((o.hp || 1000) / n), face: -1, st: 'walk', t: 0, at: 0, an: 'idle', aloop: true, delay: 0, flash: 0, kb: 0, alpha: 1, boss: true, mv: null, poise: 0, idx: i, ph: Math.random() * 1000, brk: 0 };
      enc.units.push(e); G.E.push(e); });
    { const un = tkRoam(enc); if (D.init) try { D.init(enc); } catch (x) {} un(); } B.foes.push(enc); return enc; };
  function foeStep() { if (G.mode !== 'play' || G.DLG.active()) return; for (const enc of B.foes.slice()) { if (enc.done) continue;
      if (!alive(enc).length) { enc.done = true; B.foes = B.foes.filter(q => q !== enc); try { if (enc.D.finish) enc.D.finish(enc); } catch (x) {} if (G.UI) G.UI.banner('擊敗　' + enc.name); continue; }
      try { tempo(enc); if (B.tkHold && B.tkHold(enc)) { if (enc.D.tkWalk) { tkRest(enc); dirV(enc); } } else if (B.tkDir && B.tkDir(enc)) { /* 天下爭霸：只打普攻和招式卡，不跑劇情的階段、機關（431） */ } else if (enc.D.director) dirV(enc); else director(enc); } catch (x) { console.warn('foe director', x); } } }
  B.foesClear = () => { B.foes.length = 0; };
  /* ---------------- r3.117.0：友軍頭目（用原本招式打敵人） ---------------- */
  B.allyStart = function (id, o) { o = o || {}; const D = DEF[id], u = D && A.get(D.unit); if (!u) return null; if (G.MFX) G.MFX.need(id, D.vf);   /* 助戰的頭目用同一套招式圖 */ if (G.VX && G.VX.x2) G.VX.x2('x2_boss');
    const n = D.actors.length, hpT = Math.round(HR.hpMax * 3 * (o.hpk || 1)), enc = { id, D, units: [], stock: 3, diff: 0, cd: S(1.5), trioCd: S(14), ultCd: S(4), stormCd: 0, done: false, t: 0, name: o.name || D.name, v: {}, ally: 1, life: o.life || 0 };
    D.actors.forEach((a, i) => { const ua = A.get(a.unit || D.unit) || u, idle = ua.act[a.id + '_idle_' + D.dir]; if (!idle) return; const vh = idle.f.map(f => f[5]).sort((p, q) => p - q)[idle.f.length >> 1];
      let x = (o.x || HR.x - HH() * 1.5) + (n > 1 ? (i - 1) * HH() * 1.2 : 0), y = (o.y || HR.y) + (n > 1 ? [0, -26, 26][i] : 0); const sp = SC.snap(x, y, 'open', 300) || SC.snap(x, y, 'walk', 500); if (sp) [x, y] = sp;
      const e = { type: 'b_' + id, bb: 1, ally: 1, allyU: 1, nobar: 1, enc, D, actor: a.id, name: a.name, def0: a, unit: a.unit || D.unit, size: a.size, vh, ratio: a.size, x, y, lv: HR.lv || 1, atk: 1, def: 1,
        hp: Math.round(hpT / n), hpMax: Math.round(hpT / n), face: 1, st: 'walk', t: 0, at: 0, an: 'idle', aloop: true, delay: 0, flash: 0, kb: 0, alpha: 1, mv: null, poise: 0, idx: i, ph: Math.random() * 1000, brk: 0 };
      enc.units.push(e); G.NPC.push(e); });
    const a0 = ALLY; ALLY = true; { const un = tkRoam(enc); try { if (D.init) D.init(enc); } finally { ALLY = a0; } un(); } B.allies.push(enc); return enc; };
  B.allyEnd = function (enc) { B.allies = B.allies.filter(q => q !== enc); G.NPC = G.NPC.filter(n => !enc.units.includes(n)); try { const a0 = ALLY; ALLY = true; if (enc.D.finish) enc.D.finish(enc); ALLY = a0; } catch (e) {} ALLY = false;
    B.tg = B.tg.filter(t => !enc.units.includes(t.e)); B.proj = B.proj.filter(p => !enc.units.includes(p.e)); B.zones = B.zones.filter(z => !enc.units.includes(z.e)); };
  function allyStep() { if (G.mode !== 'play' || G.DLG.active() || !B.allies.length) return;
    for (const enc of B.allies.slice()) { for (const u of enc.units) if (u.hp <= 0 && u.st !== 'dead') { u.st = 'dead'; u.t = 0; if (u.mv) end(u); play(u, 'down'); }
      if (!alive(enc).length || (enc.life && --enc.life <= 0)) { B.allyEnd(enc); continue; }
      ALLY = true; try { tempo(enc); if (enc.tkCtl) { /* 天下爭霸：玩家操作中的友軍頭目，不由 AI 出招 */ if (enc.D.tkCtl) enc.D.tkCtl(enc); } else { if (B.tkFar && B.tkFar(enc)) tkRest(enc); if (B.tkDir && B.tkDir(enc)) { } else if (enc.D.director) dirV(enc); else director(enc); } } catch (x) { console.warn('ally director', x); } finally { ALLY = false; }
      for (const u of enc.units) { try { stepUnit(u); } catch (x) { console.warn('ally unit', x); } } }
    /* 沒在出招的友軍不要疊在同一個點（三女神） */ const F9 = B.allies.flatMap(q => q.units.filter(u => u.st !== 'dead' && !u.mv)); for (let i = 0; i < F9.length; i++) for (let j = i + 1; j < F9.length; j++) { const a = F9[i], b = F9[j], dx = b.x - a.x, dy = b.y - a.y, w = HH() * SC.depth(a.y) * 0.75; if (Math.abs(dx) >= w || Math.abs(dy) >= w * 0.5) continue; const s = (dx || (j - i)) > 0 ? 1.1 : -1.1; if (SC.walkable(a.x - s, a.y)) a.x -= s; if (SC.walkable(b.x + s, b.y)) b.x += s; } }
  const so0 = G.spawnOni; G.spawnOni = function () { if (ALLY) return null; return so0.apply(this, arguments); };   /* 友軍頭目的召喚招式＝不召喚 */
  const hh0 = G.hurtHero; G.hurtHero = function () { if (ALLY) return false; return hh0.apply(this, arguments); };
  const dn0 = G.drawNpc; G.drawNpc = function (n) { if (n && n.allyU) return drawUnit(n); return dn0.apply(this, arguments); };
  const dmg0 = G.damageOni, PAD = 1e12; G.damageOni = function (e, mult, big, fc, opt) {
    if (!e.bb) return dmg0(e, mult, big, fc, opt); if (e.st === 'dead' || !(B.enc || (e.enc && e.enc.foe)) || e.inv > 0) return;   /* foe＝天下爭霸同時上場的敵方頭目 */
    const tkB = e.tkGen && TKON();   /* 天下爭霸當武將時不走劇情機關（八岐大蛇「本體太硬、只能打蛇頭」、舉盾減傷…），一般扣血 */
    if (!tkB && e.D.preDamage && e.D.preDamage(e, big)) return;                                  // 命中前攔截（分身等）
    if (e.shield) mult *= 1 - e.shield;                                                  // 護盾減傷
    if (e.open > 0) G.DZ.vuln(0.5);                                                         // 破綻中傷害 +50%
    /* r3.265.0：階段鎖血（D.floor(e) 回傳本段最低血量）。取代各王「preDamage 加十億、onDamage 扣回」：連鎖命中（會心再斬、反擊等）在傷害裡再呼叫傷害時，
       舊做法只扣回一次、殘留十億 → 打不死。改用計數：最外層才墊、最外層才扣回並夾在下限 */
    const fl = e.D.floor && !(G.TK && G.TK.LIVE && G.TK.LIVE.on) ? e.D.floor(e) : null, h0 = e.hp;   /* r3.826：天下爭霸不鎖血（各王的階段機關綁在劇情場地） */ let top = false; if (fl != null) { e._pad = (e._pad || 0) + 1; if (e._pad === 1) { e.hp += PAD; top = true; } }
    const st = e.st, hp = e.hp; try { dmg0(e, mult, big, fc, opt); } finally { if (fl != null && --e._pad === 0) { e.hp -= PAD; if (e.hp < fl) e.hp = fl; } }
    const d = top ? Math.max(0, h0 - e.hp) : hp - Math.max(0, e.hp);
    const hA = e.hp; if (!tkB && e.D.onDamage && e.st !== 'dead' && e.D.onDamage(e, d, big)) { if (fl != null && hA <= fl && e.hp > hA) e.hp = hA; return; }
    if (fl != null && hA <= fl && e.hp > hA) e.hp = hA;   /* r3.437.0：已經打到鎖血下限時，各王的「回血／減傷退血」不再把血補回去（金獅、雅典娜神盾、奧斯林、諾倫三女神…原本在 1 血被補回 → 打不死） */
    if (e.dizzy) { e.brk += d; }
    if (e.st === 'dead') { if (e.mv) end(e); e.st = 'dead'; e.t = 0; play(e, 'down'); return; }
    if (e.mv && e.mv.k === 'heal') { end(e); e.st = 'hurt'; e.t = 0; play(e, 'hurt'); G.UI.toast('止血藥被打斷了'); return; }
    if (e.mv) { e.st = 'atk'; return; }                                                // 出招中霸體
    if (++e.poise >= 4 || big) { e.poise = 0; e.st = 'hurt'; e.t = 0; play(e, 'hurt'); } else e.st = st === 'hurt' ? 'hurt' : 'walk';
  };
  // 22_event 的單隻頭目血條改由本模組畫群組血條
  const loot0 = G.drawLoot; G.drawLoot = function (Z) { if (B.enc && B.enc.D.drawUnder) B.enc.D.drawUnder(B.enc); drawGround(); loot0(Z); };
  const draw0 = G.drawOni; G.drawOni = e => (e.bb ? drawUnit(e) : draw0(e));
  const dfx0 = G.drawFx; G.drawFx = function (Z) { drawProps(); dfx0(Z); drawBfx(); if (B.enc && B.enc.D.drawOver) B.enc.D.drawOver(B.enc); };
  const ui0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { const on = !!(B.enc && !B.enc.done && G.mode === 'play'), Sd = G.SAVE.data;
    if (on && B._hc === undefined) { B._hc = Sd.hudCol || 0; Sd.hudCol = 1; } else if (!on && B._hc !== undefined && !(B.enc && !B.enc.done)) { Sd.hudCol = B._hc; B._hc = undefined; }   /* r3.762.0：頭目戰收起右上面板，結束恢復 */
    if (!on) G.UI.BCARD = null; ui0(); if (on) { drawBar(B.enc); if (curHint(B.enc)) CAP = null; else drawCap(); } else CAP = null; };   /* r3.762.0：有提示列的招式，不再另外跳大字幕（招式、動作、倒數合成一列） */
  const enter0 = G.SC.enter.bind(G.SC); G.SC.enter = function (id, at) { for (const a of B.allies.slice()) B.allyEnd(a); B.allies = []; B.enc = null; B.fx = []; B.tg = []; B.zones = []; B.proj = []; B.props = []; return enter0(id, at); };

  /* ---------------- 繪製 ---------------- */
  function frameOf(e, n, ms, loop, dur) { const r = clip(e, n); if (!r) return null; const R = loop && !r.loop ? Object.assign({}, r, { loop: true }) : r; return A.frameAt(R, ms, dur); }
  function drawUnit(e) {
    if (e.D.drawSelf && e.D.drawSelf(e)) return;
    const u = U(e); if (!u) return; const s = sc(e), sd = SC.depth(e.y);
    let n = e.an; if (e.actor === 'kama2' && n === 'throw' && e.noBlade) n = 'throw';
    const fr = frameOf(e, n, e.at, e.aloop, e.adur) || frameOf(e, 'idle', G.t * TK + e.ph, true); if (!fr) return;
    const a = e.st === 'dead' && B.enc ? Math.min(0.85, e.alpha) : e.alpha;
    if (a < 0.02) return; /* r3.596.0：拿掉頭目腳下的硬邊影子 */
    const fl = flip(e.face, e.D.nat); if (e.D.underBody) e.D.underBody(e, fr, s, fl, a); A.draw(u, fr, e.x, e.y - (e.lift || 0), s, fl, a); if (e._vulnT > G.t && e.st !== 'dead' && !e.ally) G.txt('破綻！', e.x, e.y - HH() * e.size * 1.15 - (e.lift || 0), 12, '#ffd76a', 'center');   /* r3.580.0 */
    if (e.flash > 0) { ctx.save(); ctx.globalAlpha = e.flash / 10 * a; if (fl) { ctx.translate(e.x * 2, 0); ctx.scale(-1, 1); }
      const s9 = s * (fr[8] || 1); A.whiteAt(u, fr, e.x - fr[4] * s9, e.y - (e.lift || 0) - fr[5] * s9, fr[2] * s9, fr[3] * s9); ctx.restore(); }   /* 受擊白閃跟本體一樣大（原本沒乘逐格倍率，閃的時候會忽大忽小） */
    if (e.st !== 'dead' && !e.nobar) { const w = 46 * sd, y = e.y - fr[5] * s * (fr[8] || 1) - 6; ctx.fillStyle = 'rgba(10,6,6,.75)'; ctx.fillRect(e.x - w / 2 - 1, y - 1, w + 2, 5);
      ctx.fillStyle = G.C.red; ctx.fillRect(e.x - w / 2, y, w * G.hpR(e), 3); if (e.fel && !e.boss && G.ICO) G.ICO.drawC('ico_el_' + e.fel, e.x - w / 2 - 7, y + 1, 11); }
  }
  /* r3.38.0：第二代預警素材（x2_boss）。依 t.col 上色（保留亮度、換色相），每種顏色快取一張 */
  const TINT = {};
  function tinted(u, n, fi, col) { const key = n + fi + col; if (TINT[key]) return TINT[key]; const fr = u.fx[n].f[fi], c = document.createElement('canvas'); c.width = fr[2]; c.height = fr[3];
    const g = c.getContext('2d'); g.drawImage(u.imgs[fr[7] || 0], fr[0], fr[1], fr[2], fr[3], 0, 0, fr[2], fr[3]);
    if (col !== '230,60,40') { g.globalCompositeOperation = 'color'; g.fillStyle = `rgb(${col})`; g.fillRect(0, 0, fr[2], fr[3]); g.globalCompositeOperation = 'destination-in'; g.drawImage(u.imgs[fr[7] || 0], fr[0], fr[1], fr[2], fr[3], 0, 0, fr[2], fr[3]); }
    return (TINT[key] = [c, fr]); }
  B.tinted = tinted;
  function art(u, n, fi, col, x, y, sx, sy, rot, a) { const [c, fr] = tinted(u, n, fi, col); ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(sx, sy); ctx.drawImage(c, -fr[4], -fr[5]); ctx.restore(); }
  function drawWarn(t, u) { const q = t.t / t.life, pul = (0.3 + 0.5 * Math.max(0, (q - 0.65) / 0.35)) * (0.85 + 0.15 * Math.sin(t.t * 0.35));   /* r3.145.0：預警調淡，出手前 35% 才變亮 */
    if (t.k === 'lane') { const ang = Math.atan2(t.y1 - t.y0, t.x1 - t.x0), L = Math.hypot(t.x1 - t.x0, t.y1 - t.y0), bh = t.w * 0.6;
      const WF = G.WARNFX, P = WF ? WF.pulse(t) : 1;   /* r3.359.0：底色交 221（WebGL 時畫在腳下）；外框最後 12 格脈動 */
      if (B._na) { if (WF) { WF.lane(t.col, 0, 0.05, t.x0, t.y0, t.x1, t.y1, bh / 2); WF.lane(t.col, 1, 0.07 + 0.17 * q, t.x0, t.y0, t.x0 + (t.x1 - t.x0) * WF.prog(q), t.y0 + (t.y1 - t.y0) * WF.prog(q), bh / 2); }
      else { ctx.save(); ctx.translate(t.x0, t.y0); ctx.rotate(ang); ctx.fillStyle = `rgba(${t.col},${0.07 + 0.17 * q})`; ctx.fillRect(0, -bh / 2, L * q, bh); ctx.restore(); } return; }
      art(u, 'fx_warn_line', 0, t.col, (t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2, L / 610, bh / 88, ang, pul * P); return; }
    const WF = G.WARNFX, P = WF ? WF.pulse(t) : 1;
    if (B._na) { if (WF) { WF.ell(t.col, 0, 0.05, t.x, t.y, t.r, t.r * 0.42); const pq = WF.prog(q); WF.ell(t.col, 1, 0.07 + 0.17 * q, t.x, t.y, t.r * pq, t.r * 0.42 * pq); }
    else { ctx.save(); ctx.fillStyle = `rgba(${t.col},${0.05 + 0.15 * q})`; ctx.beginPath(); ctx.ellipse(t.x, t.y, t.r * q, t.r * 0.42 * q, 0, 0, 6.283); ctx.fill(); ctx.restore(); } return; }
    if (t.r <= HH() * 0.8) { const fi = Math.min(3, Math.floor(q / 0.35 * 4)), k = 2 * t.r / 80; art(u, 'fx_warn_target', fi, t.col, t.x, t.y, k, k * 0.42, 0, pul * P); }
    else { const k = 2 * t.r / 300; art(u, 'fx_warn_circle', 0, t.col, t.x, t.y, k, k * 0.42, 0, pul * P); } }
  function drawGround() {   // 危險區（在角色之下）
    if (G.WARNFX && G.WARNFX.draw) G.WARNFX.draw(ctx, B.tg.filter(t => !t.ally));   /* r3.594.0：預警統一畫法（221） */
    else for (const t of B.tg) { if (t.ally) continue; const q = t.t / t.life, al = 0.18 + 0.22 * q + 0.12 * Math.sin(t.t * 0.4);
      ctx.save(); ctx.fillStyle = `rgba(${t.col},${al})`; ctx.strokeStyle = `rgba(${t.col},${0.55 + 0.35 * q})`; ctx.lineWidth = 1.5;
      if (t.k === 'lane') { const ang = Math.atan2(t.y1 - t.y0, t.x1 - t.x0), L = Math.hypot(t.x1 - t.x0, t.y1 - t.y0), hw = t.w * 0.5;
        ctx.translate(t.x0, t.y0); ctx.rotate(ang); ctx.fillRect(0, -hw * 0.6, L, hw * 1.2); ctx.strokeRect(0, -hw * 0.6, L, hw * 1.2);
        ctx.fillStyle = `rgba(${t.col},${0.35 + 0.4 * q})`; ctx.fillRect(0, -hw * 0.6, L * q, hw * 1.2); }
      else { ctx.beginPath(); ctx.ellipse(t.x, t.y, t.r, t.r * 0.42, 0, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(t.x, t.y, t.r * q, t.r * 0.42 * q, 0, 0, 6.283); ctx.stroke(); }
      ctx.restore(); }
    for (const z of B.zones) if (z.t >= 0 && z.k === 'fog' && !z.nx) { const u = A.get('b_kama'); const r = u && u.act.kama_medicine_fog; if (!r) continue;
      const ms = 200 + (z.t * TK) % 300, fr = A.frameAt(r, ms), s = z.r * 2.2 / fr[2], a = Math.min(1, (z.life - z.t) / 30);
      A.draw(u, fr, z.x, z.y + fr[5] * s * 0.1, s * 1.15, false, a); }
  }
  function drawProps() {
    for (const p of B.props) { const u = A.get(p.e ? p.e.unit : 'b_kama'), r = u && u.act[p.n]; if (!r) continue; const fr = A.frameAt(r, p.t * TK), a = p.t > p.hold ? 1 - (p.t - p.hold) / 20 : 1;
      A.draw(u, fr, p.x, p.y, p.s, flip(p.face, p.e ? p.e.D.nat : -1), a); }
  }
  function drawBfx() {
    const u = A.get('b_kama');
    for (const p of B.proj) { if (!u) break; const n = p.k === 'sickle' ? 'kama_flying_sickle' : 'kama_medicine_ampoule', r = u.act[n]; if (!r) continue;
      const fr = A.frameAt(Object.assign({}, r, { loop: true }), p.t * TK * 1.6), s = sc(p.e) * (p.k === 'sickle' ? 0.75 : 1), arc = p.k === 'amp' ? Math.sin(p.t / p.life * Math.PI) * 60 : 0;
      ctx.fillStyle = 'rgba(30,20,10,.25)'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 10, 3, 0, 0, 6.283); ctx.fill();
      A.draw(u, fr, p.x, p.y - HH() * 0.45 - arc + (p.k === 'sickle' ? fr[5] * s * 0.5 : 0), s, p.e.face > 0); }
    for (const z of B.zones) if (z.t >= 0 && z.k === 'vortex' && u) { const r = u.act.kama_trio_vortex, fr = A.frameAt(Object.assign({}, r, { loop: true }), z.t * TK), a = Math.min(1, (z.life - z.t) / 30);
      A.draw(u, fr, z.x, z.y, z.r * 2.4 / fr[2], false, a); }
    for (const f of B.fx) {
      if (f.k === 'tether') { if (!u || f.life === 0) continue; const e = f.e, to = f.to, r = u.act.kama_heal_tether, fr = A.frameAt(Object.assign({}, r, { loop: true }), f.t * TK);
        const x0 = e.x + e.face * 14, y0 = chestY(e), x1 = to.x, y1 = chestY(to), L = Math.hypot(x1 - x0, y1 - y0);
        ctx.save(); ctx.translate(x0, y0); ctx.rotate(Math.atan2(y1 - y0, x1 - x0)); ctx.globalAlpha = 0.95;
        ctx.strokeStyle = `rgba(255,222,140,${0.55 + 0.3 * Math.sin(f.t * 0.3)})`; ctx.lineWidth = 2.5; ctx.setLineDash([7, 5]); ctx.lineDashOffset = -f.t; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(L, 0); ctx.stroke(); ctx.setLineDash([]);
        ctx.drawImage(u.imgs[fr[7]], fr[0], fr[1], fr[2], fr[3], 0, -fr[3] * 0.65, L, fr[3] * 1.3); ctx.restore(); continue; }
      if (f.k === 'lanefx') { if (!u) continue; const r = u.act[f.n], fr = A.frameAt(Object.assign({}, r, { loop: true }), f.t * TK), L = Math.abs(f.x1 - f.x0), a = Math.min(1, (f.life - f.t) / 12);
        ctx.save(); ctx.globalAlpha = a; const x = Math.min(f.x0, f.x1); ctx.drawImage(u.imgs[fr[7]], fr[0], fr[1], fr[2], fr[3], x, f.y - fr[3] * (L / fr[2]) * 0.35, L, fr[3] * (L / fr[2]) * 0.6); ctx.restore(); continue; }
      if (f.k === 'ghost') { const e = f.e, an = f.an || 'idle', fr = frameOf(e, an, f.an ? (f.t - (f.life - 18)) * TK : G.t * TK, !f.an); if (!fr) continue;
        A.draw(U(e), fr, f.x, f.y, sc(f.src), flip(f.face, e.D.nat), 0.7); continue; }
      const uu = A.get(f.u); if (!uu) continue; const x = f.follow ? f.follow.x : f.x, y = f.follow ? f.follow.y : f.y;
      const fr = A.frameAt(f.loop ? Object.assign({}, f.r, { loop: true }) : f.r, f.t * TK); A.draw(uu, fr, x, y, f.s, flip(f.face, f.nat), Math.min(1, (f.life - f.t) / 8) * (f.alpha || 1)); }
  }
  /* ---------- r3.595.0：大招名稱字幕 ---------- */
  const ULTK = /^(ult|hyakki|yako|storm|mugen|final|hasso|yakumo|taizan|judge|hourglass|kage|flag|net|dualSlam|raijin|hirasaka|wrath|abyss|ranbu|swarm|daisumo|eclipse|devour|rewind|prophecy|moon|transform)$/;
  let CAP = null;
  function capTake(txt, sub) { const c = B._cap; if (G.TK && G.TK.LIVE && G.TK.LIVE.on) return false; if (!c || !B.enc || G.t - c.t0 > 3 || !txt) return false; B._cap = null; const s = String(txt), i = s.lastIndexOf('　');
    CAP = { who: i > 0 ? s.slice(0, i) : (c.e.name || B.enc.name || ''), name: (i > 0 ? s.slice(i + 1) : s).replace(/[！!]+$/, ''), sub: sub || '', t: 0, shura: B.enc.diff >= 3 }; return true; }
  (function hk() { if (!G.UI || !G.UI.banner || !G.UI.toast) return setTimeout(hk, 60); const bn = G.UI.banner.bind(G.UI), ts = G.UI.toast.bind(G.UI);
    G.UI.banner = function (t, sub) { if (capTake(t, sub)) return; return bn(t, sub); }; G.UI.toast = function (t) { if (ALLY && G.TK && G.TK.LIVE && G.TK.LIVE.on) return; if (capTake(t)) return;   /* 天下爭霸：友軍頭目的機制提示（「在喝酒——打斷他」）是給敵方頭目用的，不跳 */ return ts.apply(G.UI, arguments); }; })();
  /* 招式本身沒有跳文字的大招：用這張表補名稱 */
  const UN = { 'kappa:ult': '河童大相撲', 'kappa:abyss': '淵主之皿', 'kyubi:ult': '殺生石', 'raiju:ult': '萬雷', 'raiju:raijin': '雷神降臨', 'oni:ult': '鬼王怒號', 'oni:hyakki': '百鬼召來', 'orochi:ult': '八岐連咬',
    'osakabe:ult': '城之命數', 'shuten:ult': '鬼神大醉・業火', 'shuten:ranbu': '鬼神亂舞', 'tsuchigumo:ult': '千絲萬縷', 'tsuchigumo:swarm': '子蜘蛛大群', 'watatsumi:ult': '大海嘯', 'watatsumi:wrath': '海神之怒',
    'izanami:ult': '千人之詛', 'izanami:hirasaka': '黃泉比良坂', 'omagatsuhi:ult': '天岩戶閉', 'omagatsuhi:eclipse': '日蝕連環', 'ibaraki:ult': '老婦之計', 'kama:storm': '鎌鼬嵐', 'kama:mugen': '鎌鼬嵐', 'doma:yako': '百鬼夜行札' };
  function drawCap() { if (G.TK && G.TK.LIVE && G.TK.LIVE.on) { const q = B._cap; if (q && G.TK.KZ.note) { const n9 = UN[(q.e.enc ? q.e.enc.id : '') + ':' + q.k] || UN[q.k]; if (n9) G.TK.KZ.note((q.e.tkGen || q.e.name || '') + '　' + n9); } B._cap = null; CAP = null; return; }   /* 天下爭霸合戰：大招只在小字列寫招名，不出本傳的大字幕和提示 */ const P0 = B._cap; if (P0 && G.t - P0.t0 > 3) { B._cap = null; const nm = B.enc && (UN[B.enc.id + ':' + P0.k] || UN[P0.k]); if (nm) CAP = { who: P0.e.name || B.enc.name || '', name: nm, sub: '', t: 0, shura: B.enc.diff >= 3 }; }
    const c = CAP; if (!c) return; c.t++; const L = 130, a = c.t < 10 ? c.t / 10 : c.t > L - 20 ? Math.max(0, (L - c.t) / 20) : 1; if (c.t > L) { CAP = null; return; }
    const fs = G.FS(), cx = G.LW / 2, y = G.SAFE.t + 112 * fs, w = Math.min(G.LW * 0.8, 520), h = 46 * fs, k = 1 + 0.12 * Math.max(0, 1 - c.t / 10);
    ctx.save(); ctx.globalAlpha = a; const g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0); g.addColorStop(0, 'rgba(8,4,4,0)'); g.addColorStop(0.2, 'rgba(8,4,4,.72)'); g.addColorStop(0.8, 'rgba(8,4,4,.72)'); g.addColorStop(1, 'rgba(8,4,4,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - w / 2, y - h / 2, w, h); const lg = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0); lg.addColorStop(0, 'rgba(230,190,110,0)'); lg.addColorStop(0.5, 'rgba(230,190,110,.9)'); lg.addColorStop(1, 'rgba(230,190,110,0)');
    ctx.fillStyle = lg; ctx.fillRect(cx - w / 2, y - h / 2, w, 1.2); ctx.fillRect(cx - w / 2, y + h / 2 - 1.2, w, 1.2);
    G.txt(c.who + (c.shura ? '　修羅' : ''), cx, y - h * 0.24, 10, c.shura ? '#ff8a7a' : '#cdb98e', 'center');
    ctx.translate(cx, y + h * 0.14); ctx.scale(k, k); G.txt(c.name, 0, 0, 20, '#fff2d0', 'center'); ctx.restore();
    if (c.sub) G.txt(c.sub, cx, y + h / 2 + 12 * fs, 10, `rgba(235,225,205,${a.toFixed(2)})`, 'center'); }
  /* ---------- r3.595.0：血條階段刻度（白＝階段、紅＝修羅以上才有的階段；過了變暗） ---------- */
  const CH = [0.66, 0.33], PHT = { kappa: CH, kyubi: CH, raiju: CH, oni: CH, orochi: CH, osakabe: CH, shuten: CH, tsuchigumo: CH, watatsumi: CH, izanami: CH, ibaraki: CH, omagatsuhi: [0.7, 0.4],
    doma: enc => enc.v && enc.v.cor ? [0.25] : [0.75], yoshitsune: [0.5], susanoo: [0.5], seimei: [0.5], ezo: [0.5], ezo_shadow: [0.5], ezo_shadow2: [0.5], gd_hraes: [0.5], gd_sigrun: [0.5], gd_oslin: [0.6, 0.25], gd_fenrir: [0.66, 0.33],
    gd_jorm: [0.6, 0.25], gd_hel: [0.3], gd_loki: [0.6, 0.25], ts_chiyou: [0.6, 0.3], ts_oni: [0.3], vp_dracula: [0.6, 0.3], ol_minotaur: [0.5], sz_zaochi: [0.5], sz_jiuying: [0.5], sz_xiangliu: [0.5], sz_dafeng: [0.5], sz_fengxi: [0.5], sz_xiushe: [0.5], sz_taotie: [0.5], sz_qiongqi: [0.5], sz_taowu: [0.5], sz_hundun: [0.5], ol_medusa: [0.75, 0.5], ol_sphinx: [0.5], ol_zeus: [0.7, 0.45] };
  const SHT = /^(kappa|kyubi|raiju|oni|orochi|osakabe|shuten|tsuchigumo|watatsumi|izanami|ibaraki|omagatsuhi|doma|h_)/;
  function ticks(enc) { let T = PHT[enc.id] || (/^h_/.test(enc.id) ? CH : /^(mb_|fumu_)/.test(enc.id) ? [/^fumu_/.test(enc.id) ? 0.55 : 0.5] : null); if (typeof T === 'function') T = T(enc); T = (T || []).map(p => [p, 0]);
    if (enc.diff >= 3 && SHT.test(enc.id)) T.push([0.15, 1]); return T; }
  /* r3.762.0：頭目卡（介面改版第二版）：名字、％、階段刻度在一張卡；多頭目分格（倒下變暗、施法中的那隻金框）；
   * 卡片下方一列提示：招式名｜玩家該做什麼｜倒數（B.HINTS[頭目:招式]，讀招式實際進度）；沒有提示時顯示 B.CSTAT[頭目]（例：狐火護盾還能擋幾下） */
  B.HINTS = B.HINTS || {}; B.CSTAT = B.CSTAT || {}; B.PARTS = B.PARTS || {};
  B.HINTS['kama:heal'] = (e, m) => m.t < S(1.2) && m.to ? { n: '止血藥', a: '打斷' + (e.name || '') + '，阻止' + (m.to.name || '') + '回血', left: S(1.2) - m.t, tot: S(1.2), cast: e } : null;
  function curHint(enc) { for (const e of enc.units) { if (e.st === 'dead' || !e.mv) continue; const f = B.HINTS[enc.id + ':' + e.mv.k]; if (!f) continue; let h = null; try { h = f(e, e.mv, enc); } catch (x) {} if (h) return h; } return null; }
  function drawBar(enc) {
    if (G.TK && G.TK.LIVE && G.TK.LIVE.on) return;   /* r3.825：天下爭霸合戰不畫本傳頭目血條 */
    const SU = G.SUMI, FS = G.FS(), { x, w, y } = G.UI.bossBar(), U = enc.units, n = U.length, multi = n > 1, TK2 = ticks(enc), hint = curHint(enc), C = SU.COL;   /* 一位就是大版（名字、第幾階段、％），不看名字有沒有改過；兩位以上才分格 */
    const h = SU.cardH(), ico = enc.fel ? 18 : 0, gap = 14, sw = (w - 20 - gap * (n - 1)) / n, sx = i => x + 10 + i * (sw + gap), barY = y + 20 * FS + 1, barH = 8;
    G.UI.BCARD = { x, w, y, h, barY, barH, sw, sx, n, icon: [x + 10 + 7, y + 11 * FS], bot: y + h };
    SU.both(x - 12, y - 4, w + 24, h + 8, 24);
    const rate = e => e.st === 'dead' ? 0 : Math.max(0, Math.min(1, G.hpR(e))), marks = e => e.st === 'dead' ? [] : TK2.map(([p, sh]) => [p, sh ? (rate(e) < p ? 'rgba(200,80,60,.6)' : '#FF8A6A') : null]);
    if (!multi) { const e = U[0], ph = TK2.filter(([p]) => G.hpR(e) < p).length; SU.card(x + 10, y, w - 20, { bare: 1, ico, n: enc.name, r: Math.round(rate(e) * 100) + '%', mid: TK2.length ? '第 ' + (ph + 1) + ' 階段' : '', v: rate(e), marks: marks(e) }); }
    else { const pc = U.every((e, i) => SU.wd((e.name || '') + (e.broken ? '（破鎌）' : ''), 12.5) * .85 + SU.wd('100%', 14) + 8 <= sw - (i === 0 ? ico : 0));   /* 格子太窄：只寫名字，不寫％（條看得出來） */
    U.forEach((e, i) => { const bx = sx(i), dead = e.st === 'dead', on = hint && hint.cast === e; if (on) SU.one('red', bx - 7, y, sw + 12, 20 * FS, 9);
      SU.card(bx, y, sw, { bare: 1, ico: i === 0 ? ico : 0, ns: 12.5, n: (e.name || '') + (e.broken ? '（破鎌）' : ''), nc: dead ? '#8E8068' : on ? C.txt : C.gold, r: !pc ? '' : dead ? '倒下' : Math.round(rate(e) * 100) + '%', rc: dead ? '#8E8068' : C.txt, v: rate(e), marks: marks(e) }); }); }
    let ry = y + h + 6;
    /* 部位（奇美拉的山羊、蛇尾…）：B.PARTS[頭目] 回傳 [{ n, v, dead }]，排在血條下方 */
    const PT = B.PARTS && B.PARTS[enc.id] ? B.PARTS[enc.id](enc) : null; if (PT && PT.length) { const pw = Math.min(150, (w - 20 - 14 * (PT.length - 1)) / PT.length), tot = pw * PT.length + 14 * (PT.length - 1); PT.forEach((p, i) => { const px = x + (w - tot) / 2 + i * (pw + 14), ph2 = 20 * FS; SU.both(px - 8, ry - 1, pw + 16, ph2 + 2, 14); const nw = SU.fit(p.n, px + 4, ry + ph2 / 2 + 1, pw * .5, 12, p.dead ? '#8E8068' : C.sub); SU.gauge(px + nw + 10, ry + ph2 / 2 - 2, pw - nw - 14, 5, p.dead ? 0 : p.v, C.hp); }); ry += 20 * FS + 5; }
    /* 提示列／卡片狀態 ＋ 敵方藥量 */
    const st = !hint && B.CSTAT[enc.id] ? (() => { try { return B.CSTAT[enc.id](enc); } catch (x) { return null; } })() : null, row = hint || st;
    if (row) { const rh = 23 * FS; ctx.font = `900 ${12.5 * FS}px ${G.FONT_S}`; const nw = ctx.measureText(row.n).width, aw = ctx.measureText(row.a).width, tail = row.pips ? row.pips[1] * 12 + 8 : hint && hint.left != null ? 50 * FS : 0, rw = Math.min(G.LW - 20, Math.max(180, nw + aw + tail + 34)), L1 = y > 60 * FS && G.LW - 158 * FS >= rw + 8 ? 150 * FS : 8, rx = Math.max(L1, Math.min(G.LW - 8 - rw, x + (w - rw) / 2)), cy = ry + rh / 2 + 1;
      SU.both(rx - 10, ry - 1, rw + 20, rh + 2, 18, hint ? 'red' : 'b'); G.txt(row.n, rx + 6, cy, 12.5, hint ? '#FFE3A8' : '#BFE0FF', 'left', G.FONT_S, 900); ctx.fillStyle = 'rgba(255,240,208,.4)'; ctx.fillRect(rx + 13 + nw, ry + 6, 1, rh - 12);
      SU.fit(row.a, rx + 21 + nw, cy, rw - nw - tail - 26, 12.5, C.txt);
      if (row.pips) { const [k, m] = row.pips; for (let i = 0; i < m; i++) { const px = rx + rw - 10 - (m - 1 - i) * 12, py = cy; ctx.fillStyle = i < k ? '#9fd8ff' : 'rgba(255,240,208,.22)'; ctx.beginPath(); ctx.moveTo(px, py - 5); ctx.lineTo(px + 4, py); ctx.lineTo(px, py + 5); ctx.lineTo(px - 4, py); ctx.closePath(); ctx.fill(); } }
      if (hint && hint.left != null) { G.txt((Math.max(0, hint.left) / 60).toFixed(1) + ' 秒', rx + rw - 6, cy, 12.5, '#FFE3A8', 'right', G.FONT_S, 900); if (hint.tot) { ctx.fillStyle = 'rgba(255,240,208,.85)'; ctx.fillRect(rx + 6, ry + rh - 3, (rw - 12) * Math.max(0, Math.min(1, 1 - hint.left / hint.tot)), 1.6); } }
      ry += rh + 5; }
    if (enc.stock < 3) { const t = (U.length > 1 ? '敵方藥' : '藥') + ' ×' + enc.stock; ctx.font = `900 ${11 * FS}px ${G.FONT_S}`; const tw = ctx.measureText(t).width + 16; SU.one('a', x + w - tw - 4, ry - 1, tw + 8, 19 * FS, 9); G.txt(t, x + w - tw / 2, ry + 9 * FS, 11, '#C9E7A8', 'center', G.FONT_S, 900); }
    G.UI.BCARD.bot = ry - 5;
    /* 頭目身上的狀態標籤。部位（八岐蛇頭等 e.body）算在本體；放在血條與提示列下方 */
    const ty = ry + (enc.stock < 3 ? 20 * FS : 0), hgt = 19 * FS; ctx.font = `900 ${11 * FS}px ${G.FONT_S}`; let tg = 0;
    U.forEach((u, i) => { if (u.st === 'dead') return; const L = stTags([u].concat((G.E || []).filter(q => q.body === u && q.st !== 'dead'))); if (!L.length) return; ctx.font = `900 ${11 * FS}px ${G.FONT_S}`; tg = 1;
      const ws = L.map(q => ctx.measureText(q[0]).width + 16 * FS), tot = ws.reduce((a, b) => a + b, 0) + 4 * (L.length - 1); let cx = (multi ? sx(i) + sw / 2 : x + w / 2) - tot / 2;
      L.forEach((q, j) => { SU.one('a', cx - 3, ty, ws[j] + 6, hgt, 8); G.txt(q[0], cx + ws[j] / 2 + 1, ty + hgt / 2 + 1, 11, q[1], 'center', G.FONT_S, 900); cx += ws[j] + 4; }); });
    if (tg) G.UI.BCARD.bot = ty + hgt;
    SU.low(G.UI.BCARD.bot + 6);
  }
  const sec = n => Math.max(1, Math.ceil(n / 60));
  function stTags(parts) { const T = []; let stun = 0, sk = 0, ha = 0, bn = 0, fr = 0, frz = 0, slow = 0, dz = 0;
    for (const e of parts) { const s = e.st2 || {}; if (e.stun > 0 && e.stun < 1e8 && !(e._an && e._an.u > G.t)) stun = Math.max(stun, e.stun); if ((e._dzT || 0) > G.t) dz = 1;
      sk = Math.max(sk, s.sk || 0); ha = Math.max(ha, s.ha || 0); if (s.bnT > 0) bn = Math.max(bn, s.bn || 1); fr = Math.max(fr, s.fr || 0); frz = Math.max(frz, s.frz || 0);
      if (e.db && e.db.slow > 0 && ((e.db.slowT || 0) > 0 || (e.slowT || 0) > 0)) slow = 1; }
    if (frz > 0) T.push(['冰凍 ' + sec(frz) + 's', '#9fe0ff']);
    else if (stun >= 40 && sk > 0) T.push(['麻痺 ' + sec(stun) + 's', '#c9a8ff']);
    else if (stun >= 40 || dz) T.push(['暈眩' + (stun >= 40 ? ' ' + sec(stun) + 's' : ''), '#ffe07a']);
    if (sk > 0) T.push(['感電 ' + sec(sk) + 's', '#b8a0ff']);
    { let pf = 0; for (const e of parts) pf = Math.max(pf, (e._pfT || 0) - G.t); if (pf > 0) T.unshift(['破防 ' + sec(pf) + 's', '#ff8a5a']); }   /* r3.636.0：破韌 → 破防 */
    if (ha > 0) T.push(['破甲 ' + sec(ha) + 's', '#e8a070']);
    if (bn > 0) T.push(['灼燒' + (bn > 1 ? ' ×' + bn : ''), '#ff9a5a']);
    if (fr > 0 && !frz) T.push(['冰霜 ×' + fr, '#a8d8ff']);
    if (slow) T.push(['緩速', '#9ec8e8']);
    return T; }
  B.isBossLike = e => { if (!e || !B.enc || B.enc.done) return false; const u = e.body || e; return B.enc.units.includes(u); };   /* 只限頭目戰血條上的單位（含其部位）；野外頭目／精英維持頭上圖示 */
})();
