/* ==========================================================================
 * 神諭之地 重製版 — 49_party.js
 * Version : r3.827.0  (2026-12-22)　增益小窗開著時先收起夥伴列
 * 舊版    : r3.826.0  (2026-12-22)　天下爭霸：招式卡與卡面、召喚與隱藏奧義（秘傳試煉）、武將技能分頁、探索用據點自己的地圖與妖怪；電腦後期出兵、買賣；宿場吸引浪人；後期結算與清單畫面加速
 * 舊版    : r3.824.0  (2026-12-21)　天下爭霸合戰：開戰前全部載好、夥伴可操作（本傳招式）、武將招式接劇情特效、普攻三段、合戰 QA 8 項、蒼真從標題進來看不到修正
 * 舊版    : r3.817.0  (2026-12-20)　天下爭霸戰鬥改用本傳引擎：攻城守城、探索試煉、出征武將全上場、自動作戰、倒下重整、野戰限時；r3.824 天下爭霸合戰：開戰前全部載好、夥伴可操作（本傳招式）、武將普攻三段與劇情特效
 * 舊版    : r3.814.0  (2026-12-20)　天下爭霸 F 期（情報、結局、經濟平衡、援兵、交涉、對話場景、城內生活）；UI 檢查工具與按鈕固定寬；終章頭目戰對話不再重播；守護之龍進圖位置；盟友移速／出手頻率、頭目菁英擊退震飛夥伴盟友；本體對話選項固定寬、掉落名牌不重疊；常駐人物對話範圍；r3.817.0：天下爭霸合戰中不畫左側夥伴頭像，放招名改上方橫幅；夥伴在天下爭霸合戰跟前線點走（PY.anchorOf）；合戰中不顯示扶起
 * 舊版    : r3.803.0  (2026-12-18)　終章守結界重做、頭目全面強化、馬車解鎖修正、對話鏡頭；被擊退／震飛時不能行動、畫在空中高度
 * 舊版    : r3.801.0  (2026-12-18)　終章地淵戰場守結界重做：盟友上場（血量／被打／退場兩段）、結界線、敵人分區分批、盟友大招與巨石；軍議與戰場台詞重整（拿掉三十波、門會全開）
 * 變更    : r3.10.1 跟隨改遲滯＋配速、走跑分開、換邊延遲繞外側；升階先沿用舊外觀背景下載新階（修夥伴消失）。
 * 變更    : r3.10.0 新增。夥伴出戰系統：
 *           ・出戰 2 位（含白丸，可替換）；夥伴實體跟隨、索敵、出招、受傷、倒地與救起。
 *           ・敵人選目標改仇恨值：傷害累積＋距離＋嘲諷，換目標至少隔 3 秒（一般妖怪／頭目共用）。
 *           ・五通道：普攻、自主（自動）、指令（點頭像）、小連攜（主角重擊命中後自動接）、大連攜（連攜條滿後點頭像）。
 *           ・招式資料與事件時點來自素材包（G.PKIT，50_party_kit.js）；圖集第 9 欄已做逐動作比例校正。
 * 依賴    : 03_actors（drawWorld 排序、damageOni、hurtHero）、12_anim、26_boss（頭目目標代理）、07_rpg（夥伴存檔 comp）。
 * 效能    : 索敵每 10 格一次、仇恨每 30 格重算；不在每格建立新陣列（重用 near 暫存）。
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx, H = G.H, SC = G.SC, A = G.ANIM, TK = 1000 / 60, HH = () => G.HERO_H;
  const R = () => G.RPG, D = () => G.RPG.d(), F = () => G.SAVE.data.flags;
  const dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.6);
  const alive = e => e && e.st !== 'dead' && !(e.delay > 0) && !(e.alpha <= 0);
  const PY = G.PARTY = { list: [], proj: [], zones: [], pend: [], heal: 0, err: 0, lastErr: '', kpi: {} };
  const err = (w, e) => { PY.err++; PY.lastErr = w + ': ' + String(e && e.stack || e).slice(0, 240); };

  /* ---------- 存檔：出戰位與夥伴資料（存在 rpg.comp[id]） ---------- */
  PY.slots = () => { const d = D(); if (!d.party) d.party = F().shiroJoin ? ['shiro', null] : [null, null]; return d.party; };
  PY.joined = id => id === 'shiro' ? !!F().shiroJoin : !!F()['join_' + id] || !!F()['test_' + id];
  PY.data = id => { const d = D(); const c = d.comp[id] || (d.comp[id] = { lv: Math.max(1, d.lv - 3), exp: 0 });
    c.nodes = c.nodes || {}; c.sel = c.sel || {}; c.eq = c.eq || {}; if (c.pts0 === undefined) c.pts0 = 2; return c; };
  PY.setSlot = (i, id) => { const s = PY.slots(); const j = s.indexOf(id); if (id && j >= 0) s[j] = s[i]; s[i] = id; G.SAVE.markDirty(); PY.sync(); };

  /* ---------- 能力值：等級底值×定位倍率＋主角裝備攻擊 30%＋夥伴自己的裝備 ---------- */
  PY.stats = id => { const def = PY.DEF[id], c = PY.data(id), lv = c.lv, S = R().S, hb = 14 + 3 * (D().lv - 1);
    const s = { atk: (14 + 3 * (lv - 1)) * def.atkK, def: (4 + 1.5 * (lv - 1)) * def.defK, hp: (120 + 18 * (lv - 1)) * def.hpK, crit: 5, critD: 150 };
    s.atk += Math.max(0, (S ? S.atk : hb) - hb) * 0.6;   /* r3.222.0：跟著主角裝備成長的比例 30% → 60%（沒幫夥伴穿裝備時太弱） */
    for (const k in c.eq) { const it = c.eq[k]; if (!it) continue; const st = R().itemStats(it); for (const a in st) if (s[a] !== undefined) s[a] += st[a]; }
    { const g = PY.stage(id), k = g >= 3 ? 1.35 : g === 2 ? 1.15 : 1; if (k > 1) { s.atk *= k; s.hp *= k; s.def *= k; } }   /* r3.222.0：外觀升階同時變強（第 2 階 +15%、第 3 階 +35%） */
    if (PY.passive) PY.passive(id, s); return s; };

  /* ---------- 實體 ---------- */
  function unitOf(P) { const def = PY.DEF[P.id]; return A.get(def.unit(P)); }
  const ALT = { walk: ['glide'], run: ['dash', 'glide', 'walk'] };   /* r3.223.0：沒有走／跑動作的夥伴（汐音）改用滑行、衝刺，不再用站姿平移 */
  function rec(P, n) { const u = unitOf(P), def = PY.DEF[P.id]; if (!u) return null; const X = u.act; if (X[def.pre + n]) return X[def.pre + n]; for (const a of ALT[n] || []) if (X[def.pre + a]) return X[def.pre + a]; return null; }
  function play(P, n, loop) { const r = rec(P, n) || rec(P, 'idle'); P.clip = n; P.r = r; P.ms = 0; P.loop = !!loop; }
  function make(id, x, y) { const s = PY.stats(id); return { id, x, y, face: H.face, hp: s.hp, hpMax: s.hp, st: 'follow', cd: {}, ms: 0, t: 0, tg: null, link: 0, down: 0, dmgT: 0, hurtT: 0, wr: 0, stg: PY.stage(id) }; }
  PY.sync = function () {   // 依出戰位建立／移除實體（換場、換位時呼叫）
    const s = PY.slots(), keep = [];
    for (let i = 0; i < 2; i++) { const id = s[i]; if (!id || !PY.joined(id) || !PY.DEF[id]) continue;
      let P = PY.list.find(q => q.id === id); if (!P) { P = make(id, H.x - H.face * (40 + i * 30), H.y + 6 + i * 10); PY.load(id); }
      P.slot = i; keep.push(P); }
    PY.list = keep; for (const P of PY.list) if (!P.r) play(P, 'idle', true);
    if (PY.hg && PY.hg.P && !keep.includes(PY.hg.P)) PY.hg = null; PY.zones = PY.zones.filter(Z => !Z.P || keep.includes(Z.P));
  };
  PY.load = id => { const def = PY.DEF[id]; if (!def) return Promise.resolve(); const P = PY.list.find(q => q.id === id);
    return Promise.all([A.load(def.unit(P || { id })), def.fx ? A.load(def.fx).catch(() => {}) : 0]).catch(e => err('load ' + id, e)); };
  PY.stage = id => { const lv = PY.data(id).lv; return lv >= 50 ? 3 : lv >= 25 ? 2 : 1; };   /* r3.222.0：升階改看等級（Lv25／Lv50）；原本看技能點，Lv3 就會換外觀 */

  /* ---------- 仇恨：敵人選目標 ---------- */
  const TH = e => e.th || (e.th = { hero: 0 });
  PY.threat = (e, who, v) => { const t = TH(e); t[who] = (t[who] || 0) + v; };
  PY.targetOf = function (e) {   // 回傳 G.H 或夥伴實體
    const LU = G.QLURE && G.QLURE(e); if (LU) { e.tgO = LU; e.tgT = 30; return LU; }   /* r3.796.0：任務演出（356）要保護的施法者／隊伍 */
    if (!PY.list.length) return H;
    if (!e.bb && !e.boss) { const tp = PY.list.find(P => P.st !== 'down' && P.taunt > 0 && dist(e, P) < 260); if (tp && e.tgO !== tp) { e.tgO = tp; e.tgT = Math.max(e.tgT || 0, tp.taunt); } }   /* r3.289.0：嘲諷中的夥伴在旁邊 → 一般妖怪馬上換目標（原本鎖定主角的要等 3 秒才換） */
    if (e.tgT > 0 && e.tgO && (e.tgO === H || (e.tgO.st !== 'down' && PY.list.includes(e.tgO)))) { e.tgT--; return e.tgO; }
    /* r3.596.0：跟合戰一樣以「距離近」為主、仇恨只加一點分（原本主角輸出高、仇恨大，又要多 20% 才換人 → 幾乎只打主角） */
    const t = TH(e); let best = H, bs = (t.hero || 0) * 0.25 + 400 / (dist(e, H) + 60) * 10;
    for (const P of PY.list) { if (P.st === 'down') continue; const s = (t[P.id] || 0) * 0.25 + 400 / (dist(e, P) + 60) * 10 + (P.taunt > 0 && dist(e, P) < 260 ? 1e4 : 0);
      if (s > bs * 1.05) { bs = s; best = P; } }
    for (const k in t) t[k] *= 0.97;   // 每 3 秒衰減（本函式約每 0.5 秒～3 秒呼叫一次）
    e.tgO = best; e.tgT = 180; return best; };

  /* ---------- 夥伴受傷／倒地／救起 ---------- */
  PY.hurt = function (P, atk, srcX, src) { if (P && P.lure) { if (P.onHit) P.onHit(atk, src); else P.hits = (P.hits || 0) + 1; return false; }   /* r3.801.0：onHit＝被打到時自己處理（363 守結界的盟友扣血、結界扣耐久） */   /* r3.796.0：打到任務要保護的施法者／隊伍（356 計數） */ if (!P || P.st === 'down' || P.inv > 0) return false;
    const s = PY.stats(P.id), d = Math.max(1, Math.round(atk * (1 - s.def / (s.def + 60)) * (1 - (P.dr || 0)) * (0.9 + Math.random() * 0.2)));
    P.hp -= d; P.inv = 20; P.hurtT = 18; G.NUMS.push({ x: P.x, y: P.y - HH() * PY.DEF[P.id].ratio - 6, v: d, hurt: true, t: 0 }); kpi(P.id, 'taken', d);
    if (P.hp <= 0) { P.hp = 0; P.st = 'down'; P.down = 0; P.rev = 0; play(P, PY.DEF[P.id].downClip, false); P.cur = null; G.UI.toast(PY.DEF[P.id].name + ' 倒下了──靠近 2 秒可扶起'); }
    else if (!P.cur) play(P, 'hurt'); return true; };
  function downStep(P) { P.down++; const near = Math.hypot(H.x - P.x, H.y - P.y) < 56, calm = !G.E.some(e => alive(e) && dist(e, P) < 420);
    P.rev = near ? P.rev + 1 : Math.max(0, P.rev - 2);
    if (P.rev >= 120 || (calm && P.down >= 600)) { P.st = 'follow'; P.hp = Math.round(P.hpMax * 0.3); P.inv = 90; play(P, PY.DEF[P.id].riseClip); P.after = 'idle'; G.UI.toast(PY.DEF[P.id].name + ' 站起來了'); } }

  /* ---------- 傷害：夥伴打妖怪（不吃主角吸血、不產主角氣） ---------- */
  PY.dmg = function (P, e, mult, o) { if (!alive(e)) return; o = o || {}; const s = PY.stats(P.id);
    const nl = PY.nodeMul ? PY.nodeMul(P, o.ch) : 1, m = mult * nl;
    G.damageOni(e, m, !!o.big, false, Object.assign({ party: P, atk: s.atk, crit: s.crit, critD: s.critD }, o.opt || {}));
    PY.threat(e, P.id, s.atk * m * (PY.DEF[P.id].thK || 1)); P.link = Math.min(100, P.link + (o.big ? 8 : 3)); kpi(P.id, 'dmg', s.atk * m); };
  const kpi = (id, k, v) => { const o = PY.kpi[id] || (PY.kpi[id] = {}); o[k] = (o[k] || 0) + v; };
  PY.kpiAdd = kpi;

  /* ---------- 出招：播放片段＋依事件時點結算 ---------- */
  PY.cast = function (P, ch, why) { const kit = G.PKIT && G.PKIT[P.id]; if (!kit) return false;
    const sid = why !== 'tk' && PY.variant ? PY.variant(P.id, ch) : ch, sk = kit[sid] || kit[ch]; if (!sk) return false;   /* 天下爭霸：用原招（卡名＝原招名），不跟劇情存檔的分支強化 */
    if (sk.can && why !== 'tk' && !sk.can(P)) return false;   /* 天下爭霸玩家按鍵（why='tk'）：不看「主角身邊有敵人」這類本傳條件 */
    const r = rec(P, sk.clip); if (!r) return false;
    // 事件時點：頭目圖集的夥伴版動作若比事件短，等比壓進動作 85% 內；延後段（after）不卡住動作，另排程
    const dur = A.dur(r), main = sk.ev.filter(e => !e.after), last = main.length ? main[main.length - 1].t : 0, k = PY.DEF[P.id].pre && !sk.noFit && last > dur * 0.85 ? dur * 0.85 / last : 1;   // r3.59.0：noFit＝事件照原時點（賴光鎮惡門架勢）
    const ev = main.map(e => k === 1 ? e : Object.assign({}, e, { t: Math.round(e.t * k) }));
    for (const e of sk.ev) if (e.after) PY.pend.push({ P, ev: e, n: Math.round(e.t / TK), c: { sid, ch, sk, tg: P.tg } });
    P.cur = { sid, ch, sk, ev, t: 0, fired: 0, tg: P.tg, why }; P.r = r; P.clip = sk.clip; P.ms = 0; P.loop = false; P.st = 'cast';
    if (P.tg && Math.abs(P.tg.x - P.x) > 4) P.face = Math.sign(P.tg.x - P.x);
    if (ch !== 'ordinary') { P.say = { t: 70, n: sk.name, sp: ch === 'grandCombo' }; kpi(P.id, 'n_' + sid, 1); } else kpi(P.id, 'n_ordinary', 1);
    return true; };
  function castStep(P) { const c = P.cur, sk = c.sk; c.t += TK; P.ms += TK;
    const ev = c.ev; while (c.fired < ev.length && ev[c.fired].t <= c.t) { try { G.PEV.run(P, ev[c.fired], c); } catch (x) { err('ev ' + P.id + ' ' + c.sid, x); } c.fired++; }
    const dur = Math.max(A.dur(P.r), (ev.length ? ev[ev.length - 1].t : 0) + 60);
    if (c.t >= dur) { P.cur = null; P.st = 'follow'; play(P, 'idle', true); } }

  /* ---------- 主角重擊命中 → 小連攜；連攜條滿 → 大連攜 ---------- */
  PY.onHeroBig = function (e) { for (const P of PY.list) { if (P.st === 'down' || P.cur || (P.cd.small || 0) > 0) continue;
    P.tg = e; if (PY.cast(P, 'smallCombo', 'hero')) { P.cd.small = PY.cdOf(P, 'smallCombo'); break; } } };
  PY.cdOf = (P, ch) => { const base = { autonomous: 720, command: 1260, smallCombo: 480, grandCombo: 0 }[ch] || 600;
    const kit = G.PKIT[P.id], sid = PY.variant ? PY.variant(P.id, ch) : ch, sk = kit && (kit[sid] || kit[ch]); return Math.round((sk && sk.cd ? sk.cd * 60 : base) * (PY.cdMul ? PY.cdMul(P, ch) : 1)); };

  /* ---------- AI ---------- */
  let tick = 0;
  const anc = P => (PY.anchorOf && PY.anchorOf(P)) || H;
  function pickTarget(P) { const def = PY.DEF[P.id], range = def.ranged ? 460 : 380; let best = null, bs = 1e9; const AN = anc(P);
    const ht = H.lastHit && alive(H.lastHit) ? H.lastHit : null;
    for (const e of G.E) { if (!alive(e)) continue; const d = dist(e, P), dh = dist(e, AN); if (dh > range + 120 && d > range) continue;
      let s = d * 0.6 + dh * 0.4; if (e === ht) s -= 80; if (e.tgO === H) s -= def.guard ? 140 : 40; if (e.boss) s += def.guard ? -60 : 30; if (s < bs) { bs = s; best = e; } }
    return best; }
  function moveTo(P, tx, ty, sp) { const dx = tx - P.x, dy = ty - P.y, d = Math.hypot(dx, dy); if (d < 3) return true;
    const k = Math.min(sp, d) / d, nx = P.x + dx * k, ny = P.y + dy * k * 0.8;
    if (G.tryMove(P, nx - P.x, ny - P.y)) P.stk = 0; else if ((P.stk = (P.stk || 0) + 1) > 45 || d > 200) { const q = SC.snap ? SC.snap(tx, ty, 'walk', 80) : null; if (q) { P.x = q[0]; P.y = q[1]; } P.stk = 0; }   /* r3.21.0：沿牆滑開；卡住 0.75 秒就跟到主角旁 */
    if (Math.abs(dx) > 2) P.face = Math.sign(dx); return false; }
  // 升階：先沿用舊外觀並背景下載新階，載完才換圖（保留目前動作與進度）；沒有分階的夥伴不受影響
  function stageWatch(P) { const def = PY.DEF[P.id]; if (def.pre) return; const ns = PY.stage(P.id); if (P.stg === ns) return;
    const nu = 'p_' + P.id + '_' + ns; if (A.get(nu)) { P.stg = ns; const r = rec(P, P.clip) || rec(P, 'idle'); if (r) P.r = r; if (P.cur) P.r = rec(P, P.cur.sk.clip) || P.r; return; }
    if (P.ldg !== nu) { P.ldg = nu; A.load(nu).catch(e => { err('stage ' + P.id, e); P.ldg = null; }); } }
  function step(P) {
    P.t++; if (P.inv > 0) P.inv--; if (P.taunt > 0) P.taunt--; if (P.hurtT > 0) P.hurtT--; for (const k in P.cd) if (P.cd[k] > 0) P.cd[k]--;
    if (P.dr && --P.drT <= 0) P.dr = 0;
    const s = PY.stats(P.id); if (P.hpMax !== Math.round(s.hp)) { const r = P.hp / P.hpMax; P.hpMax = Math.round(s.hp); P.hp = Math.round(P.hpMax * r); }
    stageWatch(P);
    if (P.st === 'down') { P.ms += TK; downStep(P); return; }
    if (P.air || P._kbT > G.t) { P.ms += TK; return; }   /* 被擊退／震飛：落地前不能行動 */
    if (P.cur) { castStep(P); return; }
    if (P.after && P.ms < A.dur(P.r || {}) ) { P.ms += TK; return; } P.after = null;
    if (P.tkCtl) { const c = P.tkCtl, def = PY.DEF[P.id];   /* r3.824：天下爭霸合戰：玩家操作這位夥伴——按鍵放他自己的招（普攻、自主、指令、小連攜、大連攜），搖桿移動 */
      if (c.k) { const ch = c.k === 1 ? 'ordinary' : c.k; c.k = null; let b = null, bd = 1e9; for (const e of G.E) { if (!alive(e) || e.ally || e.hp <= 0) continue; const d = dist(e, P); if (d < bd) { bd = d; b = e; } }
        if (b && bd < 700) { P.tg = b; P.face = Math.sign(b.x - P.x) || P.face; } if (PY.cast(P, ch, 'tk')) return; }
      const mv = Math.hypot(c.vx, c.vy) > 0.15, sp = def.spd * 1.3; if (mv) moveTo(P, P.x + c.vx * 80, P.y + c.vy * 80, sp); loco(P, mv, mv ? sp : 0); return; }
    const AN = anc(P);   /* 天下爭霸合戰：跟著自己的前線點（431 PY.anchorOf），不是跟主角 */
    const def = PY.DEF[P.id], fdx = AN.x - P.x, fd = Math.hypot(fdx, AN.y - P.y);
    if (fd > 520 && AN === H) { P.x = AN.x - AN.face * 50; P.y = AN.y + 8; P.tg = null; }   // 走散太遠：直接回到主角身邊
    if ((P.t + P.slot * 5) % 10 === 0) { if (!alive(P.tg) || dist(P.tg, AN) > 620) P.tg = pickTarget(P); }
    const e = alive(P.tg) ? P.tg : null; let moving = false, sp = def.spd;
    if (e) {
      // 自主技：情境符合就放
      if (!(P.cd.auto > 0) && PY.cast(P, 'autonomous', 'auto')) { P.cd.auto = PY.cdOf(P, 'autonomous'); return; }
      const want = def.ranged ? def.keep : def.reach * 0.8, dx = e.x - P.x, d = dist(e, P);
      const f0 = P.face, near = Math.abs(dx) < want * 2.2 + 40;   /* r3.251.0：戰鬥中小幅調位置時面向敵人（不跟著走路方向轉）；左右差很小時不轉身、要維持 0.2 秒才轉 */
      if (d > want + 30 || Math.abs(e.y - P.y) > 26) { const side = Math.sign(P.x - e.x) || -AN.face; moving = !moveTo(P, e.x + side * want * 0.95, e.y + (P.slot ? 10 : -6), def.spd); if (near) P.face = f0; }
      else if (def.ranged && d < def.keep * 0.55) { sp = def.spd * 0.8; moving = !moveTo(P, P.x + Math.sign(P.x - e.x) * 40, P.y, sp); P.face = f0; }
      if (near) { const tw = Math.abs(dx) > 12 ? Math.sign(dx) : P.face; if (tw !== P.face) { if ((P._ft = (P._ft || 0) + 1) > 12) { P.face = tw; P._ft = 0; } } else P._ft = 0; }
      if (!(d > want + 30 || Math.abs(e.y - P.y) > 26) && !(def.ranged && d < def.keep * 0.55)) { if (!(P.cd.atk > 0)) { if (PY.cast(P, 'ordinary', 'atk')) P.cd.atk = def.atkCd; return; } }
    } else {
      if (!(P.cd.auto > 0) && def.autoIdle && PY.cast(P, 'autonomous', 'auto')) { P.cd.auto = PY.cdOf(P, 'autonomous'); return; }
      // 換邊延遲：主角持續朝新方向 24 格（0.4 秒）才換到另一側，避免急轉時穿身亂竄
      if (P.side === undefined) P.side = -AN.face;
      if (-AN.face !== P.side) { if ((P.sideT = (P.sideT || 0) + 1) > 24) { P.side = -AN.face; P.sideT = 0; } } else P.sideT = 0;
      const crossing = Math.sign(P.x - AN.x) !== P.side && Math.abs(P.x - AN.x) < def.follow + 20;
      const dip = crossing && P.y - AN.y < 26, tx = dip ? P.x - P.side * 6 : AN.x + P.side * (def.follow + P.slot * 34), ty = AN.y + 6 + P.slot * 12 + (crossing ? 34 : 0);   // 換邊：先往外側（下方）讓開再繞過去
      const fd2 = Math.hypot(tx - P.x, ty - P.y);
      // 遲滯：超過 28 才起步、進 6 以內才停，主角連續移動時不再走停走停
      if ((P.fm && PY.hv > 0.6) || (P.fm ? fd2 > 6 : fd2 > 28)) { P.fm = true;
        sp = Math.max(def.spd * 0.6, Math.min(PY.hv * 1.05 + fd2 * 0.04, def.spd * 1.6));
        moving = !moveTo(P, tx, ty, sp) || PY.hv > 0.6; if (!moving) P.fm = false; }   // 主角還在動：到位也持續跟走，不停下
      else { P.fm = false; if (Math.abs(fdx) > 6) P.face = Math.sign(fdx); }
    }
    loco(P, moving, sp);
  }
  // 移動動作：跑／走依實際速度（含遲滯），走↔跑切換保留相位；停下至少走滿 10 格才切回待機
  function loco(P, moving, sp) { P.clipT = (P.clipT || 0) + 1;
    if (moving) { P.mvT = 10; const run = P.clip === 'run' ? sp > 1.6 : sp > 2.0, n = run && rec(P, 'run') ? 'run' : 'walk';
      if (P.clip !== n) { const ms = P.ms, was = P.clip === 'walk' || P.clip === 'run'; play(P, n, true); if (was) P.ms = ms; P.clipT = 0; }
      P.ms += TK * Math.max(0.7, Math.min(1.4, sp / (n === 'run' ? 2.1 : 1.2))); return; }
    if ((P.clip === 'walk' || P.clip === 'run') && P.mvT > 0) { P.mvT--; P.ms += TK * 0.7; return; }
    if (P.clip !== 'idle') { play(P, 'idle', true); P.clipT = 0; } P.ms += TK; }
  let hx0 = null, hy0 = 0; PY.hv = 0;
  PY.step = function () { if (!PY.list.length) { PY.hg = null; PY.armorT = 0; PY.healWin = 0; if (PY.zones.length) PY.zones.length = 0; return; } tick++;   /* r3.277.2：沒有夥伴出戰時，夥伴留下的擋格、霸體、護陣立刻清掉（原本不會倒數，主角一直不掉血） */
    const hv = hx0 === null ? 0 : Math.hypot(H.x - hx0, H.y - hy0); hx0 = H.x; hy0 = H.y; PY.hv = hv > 40 ? 0 : PY.hv * 0.7 + hv * 0.3;   // 主角實際移速（平滑；換場瞬移不算）
    for (const P of PY.list) { try { step(P); } catch (x) { err('step ' + P.id, x); } }
    /* r3.301.0：夥伴自動回血——附近 420 內沒有敵人超過 3 秒：每秒 2%；城鎮／安全區：每秒 10% */
    if (tick % 60 === 0) { const d = G.SC.def || {}, safe = !!(d.safe || d.town); for (const P of PY.list) { if (P.st === 'down' || P.hp >= P.hpMax) continue;
        const calm = !G.E.some(e => alive(e) && !e.wo && dist(e, P) < 420); P._calm = calm ? (P._calm || 0) + 1 : 0;
        if (safe || P._calm >= 3) P.hp = Math.min(P.hpMax, P.hp + P.hpMax * (safe ? 0.10 : 0.02)); } }
    for (let i = PY.pend.length - 1; i >= 0; i--) { const q = PY.pend[i]; if (--q.n > 0) continue; PY.pend.splice(i, 1); if (q.P.st !== 'down' && PY.list.includes(q.P)) try { G.PEV.run(q.P, q.ev, q.c); } catch (x) { err('pend', x); } }
    try { G.PEV.stepWorld(); } catch (x) { err('world', x); } };

  /* ---------- 繪製：與角色一起依 y 排序 ---------- */
  PY.add = L => { for (const P of PY.list) L.push({ y: P.y, pa: P }); };
  /* r3.596.0：走路／跑步動作的圖畫得比站立大或小（葛葉 0.80～1.14 倍）→ 換動作時忽大忽小。依站立身高校正（只校正走跑，招式姿勢高低本來就不同） */
  /* r3.602.0：葛葉施法動作的人物畫得比站姿小 10～20%（實測剪影高度），戰鬥中忽大忽小 → 逐動作放大回站姿大小；蹲姿（bind）不改 */
  /* r3.793.0：逐動作大小表重量（取代 KZK／WRK／PSK，舊表把不少動作放大過頭）：每張圖集的每個動作，用特徵點比對站姿算出實際大小，再用頭部特寫逐一目視確認，差 4% 以上就修到跟站姿一樣大；三階各自量。換新圖集要重量。 */
  const PK = {"p_shiro_1":{"rake":0.94,"run":0.99,"shoulder":0.95,"sk_ordinary":0.93,"sk_autonomous":0.95,"sk_B2":0.95,"sk_B4":0.94},"p_shiro_2":{"fall":1.06,"guard_exit":1.04,"run":0.97,"shoulder":0.91,"slam_prepare":0.95,"slam_release":0.92,"sk_ordinary":0.91,"sk_autonomous":0.91,"sk_B6":0.94},"p_shiro_3":{"fall":0.95,"guard_exit":0.94,"guard_hit":1.11,"guard_hold":0.89,"heavy_slam":0.91,"hurt":0.92,"rake":0.93,"run":0.92,"run_step":0.94,"slam_prepare":0.94,"slam_release":0.93,"stamp_load":0.93,"walk":1.01,"sk_command":0.96,"sk_smallCombo":0.94,"sk_grandCombo":0.96,"sk_A2":0.96,"sk_A4":0.96,"sk_A6":0.96,"sk_B4":0.93,"sk_B6":0.94},"p_hayate_1":{"quick_short":0.91,"quick_start":0.9,"quickshot":0.95,"run":0.97,"sk_ordinary":0.95,"sk_smallCombo":0.95,"sk_A2":0.95,"quick_reload":0.91},"p_hayate_2":{"aim_recover":0.91,"aimed_release":0.92,"fan_shot":0.9,"mark":0.93,"quick_end":0.95,"quick_reload":0.85,"quick_short":0.88,"quick_start":0.84,"quickshot":0.86,"run":1.01,"sk_ordinary":0.86,"sk_command":0.93,"sk_smallCombo":0.88,"sk_grandCombo":0.93,"sk_A2":0.86,"sk_A3":0.93,"sk_A4":0.86,"sk_A6":0.89,"sk_B4":0.9,"sk_B6":0.85},"p_hayate_3":{"fall":0.93,"fan_shot":0.96,"quick_end":0.95,"quick_reload":0.94,"quick_short":0.95,"quick_start":0.92,"run":1.01,"sidestep":1.05,"sk_B4":0.96},"p_kuzuha_1":{"fall":1.09,"point_short":1.02,"purify":0.94,"purify_short":0.94,"rise":1.04,"run":1.15,"seal_cut":0.99,"sixfold_close":1.01,"sixfold_prepare":0.98,"ward_close":0.93,"ward_exit":0.97,"ward_place":0.97,"sk_autonomous":0.94,"sk_command":0.97,"sk_smallCombo":1.01,"sk_A2":0.94,"sk_A3":0.97,"sk_B4":0.99},"p_kuzuha_2":{"combo_point":0.92,"kagura_start":0.98,"point_short":0.93,"purify":0.97,"purify_short":0.97,"run":0.99,"seal_cut":0.97,"sixfold_close":0.95,"sixfold_prepare":0.96,"ward_close":0.92,"ward_exit":0.98,"ward_place":1.01,"sk_autonomous":0.97,"sk_command":1.01,"sk_smallCombo":0.92,"sk_A2":0.97,"sk_A3":1.01,"sk_A4":0.92,"sk_B4":0.97,"sk_B6":0.95},"p_kuzuha_3":{"combo_point":0.9,"fall":0.72,"hurt":0.96,"kagura_start":1.01,"paper_cast":0.95,"point_short":0.88,"purify":1.04,"purify_short":1.04,"run":0.79,"seal_cut":0.92,"seal_recover":0.95,"sixfold_close":0.97,"sixfold_prepare":1.02,"walk":0.89,"ward_close":1.06,"ward_exit":1.08,"ward_place":1.04,"sk_ordinary":0.95,"sk_autonomous":1.04,"sk_command":1.04,"sk_smallCombo":0.9,"sk_grandCombo":1.01,"sk_A2":1.03,"sk_A3":1.04,"sk_A4":0.9,"sk_A6":1.01,"sk_B4":0.92,"sk_B6":1.02},"p_ibaraki_1":{"combo_elbow":0.93,"counter_strike":0.9,"flame_push":0.91,"guard_counter":0.92,"guard_enter":1.06,"guard_sweep":0.9,"heavy_drop":0.94,"overhead_drop":0.93,"short_elbow":0.89,"short_flame":0.89,"short_sweep":0.91,"shoulder_strike":0.92,"uppercut":0.93,"walk":0.96,"sk_ordinary":0.92,"sk_smallCombo":0.94,"sk_grandCombo":0.94,"sk_A2":0.91,"sk_A4":0.93,"sk_A6":0.93,"sk_B3":0.92,"sk_B4":0.91,"sk_B6":0.9,"heavy_punch":0.89,"sk_command":0.89,"sk_A3":0.89,"guard_hold":0.95,"hurt":0.94},"p_ibaraki_2":{"combo_elbow":0.93,"run":0.94,"short_flame":0.9,"short_sweep":1.06,"shoulder_strike":0.95,"uppercut":0.9,"walk":0.95,"sk_ordinary":0.95,"sk_smallCombo":0.95,"sk_A4":0.94,"sk_A6":0.9,"heavy_punch":0.9,"sk_command":0.9,"sk_A3":0.9,"drive_elbow":0.87,"hurt":0.95,"overhead_drop":0.96},"p_ibaraki_3":{"combo_elbow":0.89,"drive_elbow":0.95,"flame_push":0.95,"guard_hold":0.96,"heavy_punch":1.01,"overhead_drop":0.9,"rise":1.08,"run":0.92,"short_elbow":0.89,"short_flame":0.92,"shoulder_strike":0.94,"uppercut":0.95,"walk":0.94,"sk_ordinary":0.94,"sk_command":1.01,"sk_smallCombo":0.89,"sk_A2":0.95,"sk_A3":1.01,"sk_A4":0.95,"sk_A6":0.94},"p_shion_1":{"arpeggio":1.05,"cold_pluck":0.93,"combo_pluck":1.03,"echo_pluck":1.04,"heal_command":0.98,"heal_short":0.87,"ice_arpeggio":0.9,"pluck":1.15,"reverse_sweep":1.05,"sk_ordinary":1.15,"sk_smallCombo":1.03,"sk_A6":1.06,"sk_B2":0.93,"sk_B4":1.05,"sk_B6":0.9},"p_shion_2":{"arpeggio":1.04,"cold_pluck":0.94,"dash":1.04,"heal_short":0.84,"hurt":0.99,"ice_arpeggio":0.93,"pluck":1.02,"ring_sweep":0.92,"sk_ordinary":1.02,"sk_A6":1.04,"sk_B2":0.94,"sk_B3":0.92,"sk_B6":0.93},"p_shion_3":{"cold_pluck":0.95,"dash":1.14,"fall":1.05,"heal_command":0.96,"heal_short":0.88,"hurt":1.08,"ring_sweep":0.96,"sk_command":1.06,"sk_B2":0.95,"sk_B3":0.96}};
  const CKC = new WeakMap(); function clipK(u, r, key) { let m = CKC.get(u); if (!m) { m = new Map(); CKC.set(u, m); const kz = PK[key] || {}; if (u.act) for (const n in kz) if (u.act[n]) m.set(u.act[n], kz[n]); }
    return m.get(r) || 1; }
  PY._clipK = clipK;
  PY.draw = function (P) { const u = unitOf(P), def = PY.DEF[P.id]; if (!u || !P.r) return; const s = SC.depth(P.y);
    const sc = HH() * def.ratio * s / def.refH(P) * clipK(u, P.r, def.unit(P)), fr = A.frameAt(P.r, P.loop ? P.ms : Math.min(P.ms, A.dur(P.r) - 1));
    { const w = 14 * s * Math.min(1.3, def.ratio + 0.25); if (G.shE) G.shE(ctx, P.x, P.y, w, w * 0.32); else { ctx.fillStyle = 'rgba(30,20,10,.32)'; ctx.beginPath(); ctx.ellipse(P.x, P.y, w, w * 0.32, 0, 0, 6.283); ctx.fill(); } }
    const a = P.st === 'down' ? 0.85 : P.inv > 0 && P.hurtT > 0 && (G.t >> 2) % 2 ? 0.5 : 1;
    A.draw(u, fr, P.x, P.y - (P.air ? P.air.z : 0), sc, (P.face < 0) !== !!def.flip, a);
    /* r3.144.0：招式名改在左上頭像旁的泡泡顯示（PY.hud） */
    if (P.st === 'down' && !(G.TK && G.TK.LIVE && G.TK.LIVE.on) && (P.rev > 0 || Math.hypot(G.H.x - P.x, (G.H.y - P.y) * 1.6) < HH() * 2.2)) { const q = P.rev / 120; G.txt('扶起 ' + Math.round(q * 100) + '%', P.x, P.y - HH() * def.ratio * s - 14, 11, q > 0 ? '#ffe7a8' : '#d8c9b0', 'center'); }
    else if (P.hp < P.hpMax) { const w = 34, y = P.y - HH() * def.ratio * s * 1.05 - 8; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(P.x - w / 2 - 1, y - 1, w + 2, 5); ctx.fillStyle = '#7fd36b'; ctx.fillRect(P.x - w / 2, y, w * P.hp / P.hpMax, 3); } };

  /* ---------- 戰鬥畫面頭像：點＝指令；連攜條滿＝大連攜 ---------- */
  const BTN = [], FREQ = {};
  PY.hud = function () { BTN.length = 0; if (G.BUFPOP && G.BUFPOP.on) return; const x0 = Math.min(G.SAFE.l, 6) + 8, y0 = G.SAFE.t + 84;
    if (G.TK && G.TK.LIVE && G.TK.LIVE.on) { for (const P of PY.list) { const S = P.say; if (S && S.t > 0 && S._tk !== S.n + S.t0) { S._tk = S.n + S.t0; if (G.UI) { if (G.UI.bq) G.UI.bq.length = 0; G.UI.ban = null; G.UI.banner((PY.DEF[P.id] || {}).name + '・' + S.n, ''); } } } return; }   /* 天下爭霸合戰：武將頭像在上方頭像列，左邊夥伴頭像不畫；放招名跟其他武將一樣在上方 */
    if (G.SUMI && G.SUMI.party) { G.SUMI.party(PY, BTN, bubble); return; }   /* r3.827.0：水墨夥伴列（437） */
    PY.list.forEach((P, i) => { const def = PY.DEF[P.id], x = x0 + 2, y = y0 + i * 58, r = 21, cx = x + r + 1, cy = y + r + 1, ready = P.link >= 100, cd = P.cd.cmd || 0, cdm = PY.cdOf(P, 'command') || 1;
      /* r3.761.0：照介面改版：深色長底板、單一生命條；連攜改成頭像外圈弧（滿＝金圈）；下方一行：大連攜／冷卻秒數／指令 */
      BTN.push({ x, y, w: r * 2 + 70, h: r * 2, P });
      ctx.fillStyle = 'rgba(14,16,20,.78)'; G.rr(x - 3, y + 3, 116, r * 2 - 4, r - 2); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fillStyle = 'rgba(16,10,14,.9)'; ctx.fill(); ctx.clip();
      const im = G.IMG[def.face]; if (!im && !FREQ[def.face]) { FREQ[def.face] = 1; G.ASSET.img(def.face, 'a/' + def.face + '.webp').catch(() => {}); } if (im) ctx.drawImage(im, cx - r, cy - r, r * 2, r * 2); else G.txt(def.name[0], cx, cy + 1, 18, '#f3e8d2', 'center', G.FONT_S, 900);
      if (P.st === 'down') { ctx.fillStyle = 'rgba(40,0,0,.6)'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2); }
      if (cd > 0) { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, -1.571, -1.571 + 6.283 * cd / cdm); ctx.fill(); }
      ctx.restore();
      ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(80,80,90,.8)'; ctx.beginPath(); ctx.arc(cx, cy, r + 1.5, 0, 6.283); ctx.stroke();
      if (ready) { ctx.strokeStyle = `rgba(255,214,90,${0.7 + 0.3 * Math.sin(G.t * 0.2)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r + 1.5, 0, 6.283); ctx.stroke(); }
      else if (P.link > 0) { ctx.strokeStyle = '#5fb8ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r + 1.5, -1.571, -1.571 + 6.283 * P.link / 100); ctx.stroke(); }
      const hx = cx + r + 8; ctx.fillStyle = 'rgba(0,0,0,.55)'; G.rr(hx, y + 12, 52, 5, 2.5); ctx.fill(); ctx.fillStyle = '#7fd36b'; G.rr(hx, y + 12, 52 * Math.max(0, Math.min(1, P.hp / P.hpMax)), 5, 2.5); ctx.fill();
      G.txt(ready ? '大連攜' : cd > 0 ? Math.ceil(cd / 60) + ' 秒' : '指令', hx, y + 28, 11, ready ? '#ffd65a' : '#e8dcc6', 'left', G.FONT_S, 900);
      bubble(P, hx + 52 + 14, y + 14); }); };
  /* r3.144.0：放招泡泡——血條右邊，尖角指向頭像；彈出 0.15 秒、停約 1 秒、淡出 0.3 秒；大連攜外框閃一下 */
  function bubble(P, bx, by) { const S = P.say; if (!S || !(S.t > 0)) return; S.t--; const age = 70 - S.t, k = Math.min(1, age / 9), a = Math.min(1, S.t / 18), fs = G.FS ? G.FS() : 1;
    ctx.save(); ctx.font = `900 ${12 * fs}px ${G.FONT_S}`; const tw = ctx.measureText(S.n).width, w = tw + 18, h = 22 * Math.max(1, fs * 0.9), sc = 0.7 + 0.3 * (1 - Math.pow(1 - k, 3));
    ctx.globalAlpha = a; ctx.translate(bx, by); ctx.scale(sc, sc);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(7, -5); ctx.lineTo(7, 5); ctx.closePath(); ctx.fillStyle = 'rgba(16,10,14,.85)'; ctx.fill();
    G.rr(6, -h / 2, w, h, 7); ctx.fillStyle = 'rgba(16,10,14,.85)'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(227,194,122,.75)'; ctx.stroke();
    if (S.sp && age < 24) { const f = 1 - age / 24; ctx.lineWidth = 2 + 3 * f; ctx.strokeStyle = `rgba(255,236,170,${0.9 * f})`; G.rr(6 - 2 * f, -h / 2 - 2 * f, w + 4 * f, h + 4 * f, 8); ctx.stroke(); }
    G.txt(S.n, 6 + w / 2, 1, 12, '#f3e8d2', 'center', G.FONT_S, 900); ctx.restore(); }
  PY.tap = function (p) { for (const b of BTN) { if (p.x < b.x || p.x > b.x + b.w || p.y < b.y || p.y > b.y + b.h) continue; const P = b.P;
      if (P.st === 'down' || P.cur) return true; if (!P.tg || !alive(P.tg)) P.tg = pickTarget(P);
      if (P.link >= 100) { if (PY.cast(P, 'grandCombo', 'tap')) P.link = 0; return true; }
      if ((P.cd.cmd || 0) > 0) { G.UI.toast(PY.DEF[P.id].name + '：指令冷卻中'); return true; }
      if (PY.cast(P, 'command', 'tap')) P.cd.cmd = PY.cdOf(P, 'command'); return true; }
    return false; };

  /* ---------- 換場：重新就位 ---------- */
  PY.enter = function () { PY.proj.length = 0; PY.zones.length = 0; PY.pend.length = 0; PY.sync();
    PY.list.forEach((P, i) => { P.x = H.x - H.face * (40 + i * 34); P.y = H.y + 6 + i * 12; P.cur = null; P.tg = null; if (!unitOf(P)) A.load(PY.DEF[P.id].unit(P)).catch(e => err('enter ' + P.id, e)); if (P.st !== 'down') { P.st = 'follow'; play(P, 'idle', true); } }); };
})();
