/* ==========================================================================
 * 檔案    : js/363_sz_defense.js
 * 版本    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.811.0  (2026-12-18)　終章：敵人/頭目打最近的；道具與茶食新圖示；修行頁與目前效果加圖示；通關後同行選單；服務型人物不自動開口；商店與路人分段台詞
 * 舊版    : r3.809.0  (2026-12-18)　終章所有地圖：敵人打最近的（主角／隊伍／地圖盟友），結界只在地淵戰場
 * 舊版    : r3.808.0  (2026-12-18)　地淵戰場：敵人打最近的（主角或盟友），拿掉被主角打過就鎖主角；盟友受傷×1.3
 * 舊版    : r3.806.0  (2026-12-18)　終章盟友：會打頭目（頭目×0.15）、頭目範圍招式打得到盟友、頭目每4秒35%改打附近盟友；守結界盟友血×0.35、攻擊跟巔峰、受傷×2.2
 * 舊版    : r3.805.0  (2026-12-18)　招式耗氣；馬車/渡船搭乘鎖修正；通關後湖岸客棧→水中月；神州補圖接上（結界光牆、巴蛇、山𤢖、蚩尤未持斧、楓林封印坑、漁家阿鳶頭痛）；雜兵/精英血量跟巔峰等級、停用舊難度血攻倍率
 * 內容    : ・結界：x=300 的一道直線（北邊谷緣到南邊亂石坡），用現有護盾特效沿線排開；敵人打到結界扣耐久，打到的地方有裂光。
 *           ・盟友（地圖友軍 MALLY）分三路＋結界前＋後方：
 *               北側谷緣：阿斯蒙德＋英靈戰士；正面大門前：須佐之男、雅典娜；南側亂石坡：李長歌（＋饒過的屠剛）＋天京兵；
 *               結界前：禽小鈴（遠程）、機關衛士、昭寧；三條路後方：命運三女神（定住敵人）。
 *           ・盟友有血量、頭上名字＋血條；敵人會主動去打離自己最近的盟友，沒有盟友在附近就去打結界（被主角打到、或主角就在旁邊時照舊打主角）。
 *           ・沒血＝退回結界裡（半透明待著），要過兩段（第 N 段倒下 → 第 N+2 段開打時回來）；士兵倒下就倒下，下一段補人。
 *           ・戰鬥中喊話（頭上冒字，不停遊戲）：上場、剩一半血、退場、回來。
 *           ・盟友大招：第 5 波須佐「八雲斬」（正面整排）、第 15 波雅典娜「神盾」（補結界、全員回血）、第 25 波三女神「命運之線」（全場定住）。
 *           ・第 6 波起：泰坦眷屬的巨石從天上砸下來（落點先有警示圈），砸到主角、盟友都會受傷。
 *           ・敵人出場：A 深淵大門（紫霧）、B 右側懸崖（落塵）、C 谷緣爬上來、D 地裂冒出（地面塵土）。
 * 介面    : G.SZDEF.begin(fight, 第幾段)、G.SZDEF.ZONES、G.SZDEF.waves(a, b)、G.SZDEF.on()
 * 依賴    : 157_hubwar（HW.startFight2：zones／batch／cap／onSpawn／onWave）、281_mapally（onDown／off／tag／scHide／noTick）、
 *           356_qstage（G.QLURE → G.LURE2）、49_party（lure.onHit）、362_sz_scnfx（G.SZFX.fx）、359_sz_ally（SIG 招式）、26_boss（slashFx）
 * ========================================================================== */
'use strict';
(function () {
  const H = G.H, SC = G.SC, K = y => G.HERO_H * SC.depth(y), A = G.ANIM, F = () => G.SAVE.data.flags || (G.SAVE.data.flags = {});
  const MAP = 'SZ39', BX = 300, LANE = { N: 540, C: 690, S: 830 };
  const fx = (n, x, y, life) => { try { G.SZFX && G.SZFX.fx(n, x, y, {}, life || 50); } catch (e) {} };
  const wfx = (n, x, y, life) => { try { G.YSK.ELFX.go({ x, y, face: 1, mv: { k: 'scn' } }, n, x, y, { g: 1 }, life || 50); } catch (e) {} };   /* 一般大小的施放者＝特效比演出用的小 */
  const afx = (at, c, o) => { try { G.AFX && G.AFX.play(at, c, o); } catch (e) {} };
  const alive = e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train && (e.delay || 0) <= 0 && e.alpha !== 0;
    const D = { on: 0, ci: 0, f: null, allies: [], rockT: 0, visT: 0, hitT: 0 };

  /* ---------- 出現區 ---------- */
  const ZONES = { A: [860, 470, 1060, 520], B: [1400, 560, 1520, 860], C: [420, 456, 760, 486], D: [720, 840, 1260, 885] };
  const ZSET = [['A', 'B'], ['A', 'C', 'D'], ['B', 'D'], ['A', 'B', 'C'], ['C', 'D', 'B'], ['A', 'D']];
  function waves(a, b, WT) { const out = []; for (let w = a; w <= b; w++) { const zs = ZSET[w % ZSET.length].map(k => ZONES[k]);
      out.push({ t: WT(w), n: Math.min(30, 12 + Math.round(w * 0.62)), lv: Math.floor(w / 6), zones: zs, batch: w < 5 ? 2 : 3, gap: 200,
        elite: w % 3 === 0 ? (w < 12 ? '冰巨人隊長' : w < 22 ? '火巨人隊長' : '泰坦眷屬・重盾') : null, eliteT: w < 12 ? 'gd_frost_giant' : w < 22 ? 'gd_fire_giant' : 'sz_titan_shield', eliteK: 4, eliteSub: '從深谷爬上來了' }); }
    return out; }
  function onSpawn(x, y, e) { const k = K(y); if (y < 500 && x > 800 && x < 1100) fx('rot_mist', x, y - k * 0.3, 50); else if (x > 1380) fx('drop_dust', x, y, 40); else if (y < 500) { fx('drop_dust', x, y, 40); fx('press_dust', x, y, 40); } else fx('press_dust', x, y, 45); }

  /* ---------- 盟友 ---------- */
  const B5 = (s, e, k, P, n) => { const B = G.BOSS; if (!B || !B.slashFx) return; B.slashFx(e.x - s.face * k * 0.2, e.y - k * 0.55, k * 1.2, s.face, P, n || (Math.random() < 0.5 ? 'SL1' : 'SL2')); B.impactFx && B.impactFx(e.x, e.y, 0.6, P); };
  const T5 = (s, e, k, P) => { const B = G.BOSS; if (!B || !B.thrustFx) return; B.thrustFx(e.x - s.face * k * 0.7, e.y - k * 0.55, k * 1.3, s.face, P); };
  const ROSTER = () => [
    { name: '阿斯蒙德', u: 'n_gd_asmund', lane: 'N', at: [650, LANE.N], fitH: 1.08, hpK: 6, atkK: 2.6, cl: { idle: 'idle', walk: 'run', attack: 'attack', hurt: 'hurt' }, hfx: (s, e, k) => B5(s, e, k, ['#d84a3a', '#ffe0d0', '#2a0c08']), tag: 1,
      bark: ['英靈殿的人，跟上！', '……還站得住。', '抱歉……北邊，先交給你們。', '我回來了。北邊，換我。'] },
    { name: '英靈戰士', u: 'gd_einherjar_sword', lane: 'N', at: [600, LANE.N - 34], hpK: 2, atkK: 1.2, soldier: 1 },
    { name: '英靈戰士', u: 'gd_einherjar_sword', lane: 'N', at: [600, LANE.N + 40], hpK: 2, atkK: 1.2, soldier: 1 },
    { name: '須佐之男', u: 'b_susanoo', lane: 'C', at: [670, LANE.C], fitH: 1.22, hpK: 9, atkK: 3.2, cl: { idle: 'susanoo_p1_idle', walk: 'susanoo_p1_walk', attack: 'susanoo_p2_slash2', hurt: 'susanoo_p1_hurt' }, hfx: (s, e, k) => B5(s, e, k, ['#7ab8ff', '#eaf6ff', '#0c1a30'], 'SL2'), tag: 1, tagH: 1.45,
      bark: ['正面，交給我！', '哈……這才像話。', '……母親，我退一下。', '正面，還是我的。'] },
    { name: '雅典娜', u: 'b_ol_athena', lane: 'C', at: [610, LANE.C - 46], fitH: 1.18, hpK: 8, atkK: 2.8, cl: { idle: 'at_idle', walk: 'at_walk', attack: 'at_spear_combo', hurt: 'at_hurt' }, hfx: (s, e, k) => T5(s, e, k, ['#e8c050', '#fff4c8', '#3a2a08']), tag: 1, tagH: 1.4,
      bark: ['正面，我和須佐一起。', '……盾還在。', '我退一步……正面，撐住。', '回來了。這次，不讓。'] },
    { name: '李長歌', u: 'n_sz_li_changge', lane: 'S', at: [650, LANE.S], hk: 0.96, hpK: 6, atkK: 2.6, cl: { idle: 'idle', walk: 'run', attack: 'atk1', hurt: 'hurt' }, tag: 1,
      bark: ['這一劍……我好像練過很多次。', '酒……要是有酒就好了。', '南邊……誰來頂一下。', '劍還在手上。走。'] },
    { name: '屠剛', u: 'n_sz_tu_gang', lane: 'S', at: [600, LANE.S + 36], hk: 1.02, hpK: 6, atkK: 2.4, cl: { idle: 'idle', walk: 'run', attack: 'atk1', hurt: 'hurt' }, tag: 1, need: () => F().sz_tugang === 'spare',
      bark: ['還債的！往前！', '這點傷，黑虎寨的時候天天有。', '……老子先退，別讓他們過去！', '債還沒還完！'] },
    { name: '亞瑟', u: 'n_ep_hunter_m', lane: 'N', at: [600, LANE.N + 24], hpK: 6, atkK: 2.4, cl: { idle: 'idle', walk: 'run', attack: 'attack', hurt: 'hurt' }, hfx: (s, e, k) => G.VHUN['亞瑟'].hfx(s, e, k), tag: 1, need: () => !!F().vh_rec,
      bark: ['左邊，我來。', '……大衣又破了。', '塞拉，換妳。我綁個繃帶。', '回來了。她說要活著回去。'] },
    { name: '塞拉', u: 'n_ep_hunter_f', lane: 'C', at: [420, LANE.C - 30], hk: 0.96, hpK: 4, atkK: 2, rg: 1, leash: 6, cl: { idle: 'idle', walk: 'run', attack: 'attack', hurt: 'hurt' }, hfx: (s, e, k) => G.VHUN['塞拉'].hfx(s, e, k), tag: 1, need: () => !!F().vh_rec,
      bark: ['你們先走，我掩護！', '好痛……沒事！', '我先退一下！……有沒有人有糰子？', '吃飽了！再來！'] },
    { name: '天京兵', u: 'n_sz_frontier_soldier', lane: 'S', at: [590, LANE.S - 40], hpK: 1.8, atkK: 1.1, cl: { idle: 'idle', walk: 'run', attack: 'atk1', hurt: 'hurt' }, soldier: 1 },
    { name: '天京兵', u: 'n_sz_frontier_soldier', lane: 'S', at: [560, LANE.S + 50], hpK: 1.8, atkK: 1.1, cl: { idle: 'idle', walk: 'run', attack: 'atk2', hurt: 'hurt' }, soldier: 1 },
    { name: '禽小鈴', u: 'n_sz_qin_xiaoling', lane: 'C', at: [380, LANE.C + 20], hk: 0.86, hpK: 4, atkK: 2, rg: 1, leash: 6, cl: { idle: 'idle', walk: 'walk', attack: 'atk1', hurt: 'idle' }, tag: 1,
      bark: ['木鳶，出發！', '衛士的肩膀在晃！', '我、我先下去修一下！', '修好了！再來！'] },
    { name: '機關衛士', u: 'sz_jiguan_guard', lane: 'N', at: [390, LANE.N + 10], hpK: 3.5, atkK: 1.3, soldier: 1, leash: 3.5, need: () => !!F().mo_vow },
    { name: '機關衛士', u: 'sz_jiguan_guard', lane: 'C', at: [400, LANE.C - 50], hpK: 3.5, atkK: 1.3, soldier: 1, leash: 3.5, need: () => !!F().mo_vow },
    { name: '機關衛士', u: 'sz_jiguan_guard', lane: 'S', at: [390, LANE.S + 10], hpK: 3.5, atkK: 1.3, soldier: 1, leash: 3.5, need: () => !!F().mo_vow },   /* 墨家立誓（墨家支線）才有 */
    { name: '昭寧公主', u: 'n_sz_zhaoning', lane: 'C', at: [340, LANE.C + 70], hk: 0.9, hpK: 4, atkK: 0.4, rg: 1, leash: 3, cl: { idle: 'idle', walk: 'walk', attack: 'point', hurt: 'idle' }, tag: 1,
      bark: ['天京的兵，跟上！', '不准退！……我也不退！', '……我回結界裡，你們撐住！', '我回來了！天京的兵，都還在嗎！'] },
    { name: '兀兒德', u: 'b_gd_norns', lane: 'N', at: [480, LANE.N - 10], fitH: 1.1, hpK: 5, atkK: 1.8, cl: { idle: 'urd_idle', walk: 'urd_walk', attack: 'urd_lash', hurt: 'urd_hurt' }, tag: 1, norn: 1,
      bark: ['線，往那邊去。', '……線被扯斷了一根。', '我……先退回光裡。', '線，重新接好了。'] },
    { name: '薇兒丹蒂', u: 'b_gd_norns', lane: 'C', at: [480, LANE.C + 10], fitH: 1.1, hpK: 5, atkK: 1.8, cl: { idle: 'ver_idle', walk: 'ver_walk', attack: 'ver_shuttle', hurt: 'ver_hurt' }, tag: 1, norn: 1,
      bark: ['此刻……正面最亂。我去。', '……線在發燙。', '我們……先退回光裡。', '此刻，我回來了。'] },
    { name: '詩蔻蒂', u: 'b_gd_norns', lane: 'S', at: [480, LANE.S - 10], fitH: 1.1, hpK: 5, atkK: 2, cl: { idle: 'sku_idle', walk: 'sku_walk', attack: 'sku_thrust', hurt: 'sku_hurt' }, hfx: (s, e, k) => T5(s, e, k, ['#9ac0e8', '#f4faff', '#121a28']), tag: 1, norn: 1,
      bark: ['未來……我自己去看。', '……線被扯斷了一根。', '我先退……阿斯蒙德，別亂來。', '我回來了。……還活著吧？'] } ];
  const BENCH = { N: [190, LANE.N], C: [200, LANE.C], S: [190, LANE.S] };
  const PRE = ['n_ep_hunter_m', 'n_ep_hunter_f', 'b_susanoo', 'b_ol_athena', 'b_gd_norns', 'n_gd_asmund', 'n_sz_li_changge', 'n_sz_tu_gang', 'n_sz_frontier_soldier', 'n_sz_qin_xiaoling', 'n_sz_zhaoning'];

  /* 頭上冒字（跟地圖 NPC 的泡泡同一套畫法；代理物件跟著盟友移動） */
  function bark(s, i) { const c = s._c; if (!c || !c.bark || !c.bark[i] || !G.AMB || !G.AMB.bubs) return; const B = G.AMB.bubs; for (let j = B.length - 1; j >= 0; j--) if (B[j].n && B[j].n._ally === s) B.splice(j, 1);
    if (B.filter(b => b.n && b.n._ally).length >= 3) B.splice(B.findIndex(b => b.n && b.n._ally), 1);
    const n = { _ally: s, get x() { return s.x; }, get y() { return s.y; }, r: (c.tagH || 1.25) + 0.12, un: { refH: 1 } }; B.push({ n, text: c.bark[i], t: 0, life: 140 + c.bark[i].length * 7 }); }

  /* 數值照地圖等級（跟同等級敵人同一套成長曲線，不看主角等級：主角很強或很弱都不會讓盟友一碰就倒／打不動） */
  const AHP = 0.35, AAT = 1.2, AIN = 1.3;   /* r3.806.0：盟友血量／攻擊／受傷倍率（實測：主角不動時，一波約 40 秒清完，有名號的盟友約 2 波會退場一次） */
  function spawnOne(c) { const M = G.MALLY; if (!M) return null; const q = (SC.snap && SC.snap(c.at[0], c.at[1], 'walk', 160)) || c.at, lv = Math.max(SC.def.lv || 150, (G.RPG && G.RPG.d().lv) || 1);
    const pk = (G.RPG && G.RPG.d().pk) || 0, PF = 1.2 * (1 + 0.017 * pk);   /* r3.806.0：敵人血量跟巔峰拉高（284），盟友攻擊同步；盟友血量 ×AHP 讓受傷看得出來 */
    const s = M.spawn({ map: MAP, u: c.u, x: q[0], y: q[1], lv, hpK: c.hpK * AHP, atkK: c.atkK * 1.8 * AAT * PF, ak: 1, rg: !!c.rg, leash: K(q[1]) * (c.leash || 5), name: c.name, hk: c.hk || 1, fitH: c.fitH || 0, cl: c.cl || null, hfx: c.hfx || null, face: 1 });
    if (!s) return null; s._c = c; s.lure = 1; s.noTick = 1; s.scHide = 1; s.tag = c.tag ? 1 : 0; s.tagH = c.tagH || 1.22 * (c.hk || 1); s.home = q.slice(); s.lane = c.lane;
    s.onHit = (atk, src) => { if (s.off || s.st === 'dead') return; M.hurt(s, Math.max(1, atk * AIN * (0.85 + Math.random() * 0.3))); if (!s._half && s.hp < s.hpMax * 0.5 && s.tag) { s._half = 1; bark(s, 1); } };
    s.onDown = s2 => { if (c.soldier) { s2.hp = 0; s2.st = 'dead'; s2.t = 0; return; } s2.off = 1; s2.back = D.ci + 2; s2.tg = null; const b = BENCH[c.lane]; s2.hx = b[0] + (Math.random() - 0.5) * 40; s2.hy = b[1] + (Math.random() - 0.5) * 40; bark(s2, 2); fx('rot_mist', s2.x, s2.y - K(s2.y) * 0.4, 40);
      const o = F().szdef || (F().szdef = {}); o[c.name] = s2.back; };
    return s; }
  function begin(f, ci) { if (SC.id !== MAP) return; D.on = 1; D.ci = ci; D.f = f; f.onSpawn = onSpawn; f.onWave = onWave; f.cap = 24; f.guard = Object.assign(f.guard || {}, { r: 0, name: '女媧伏羲的結界' });
    PRE.forEach(k => { if (!A.get(k)) A.load(k).catch(() => {}); }); if (G.ASSET && G.ASSET.enemies) G.ASSET.enemies(['gd_einherjar_sword', 'sz_jiguan_guard']);
    const M = G.MALLY, back = F().szdef || {}, first = !D.allies.some(s => M.list.includes(s));
    D.allies = D.allies.filter(s => M.list.includes(s) && s.map === MAP && s.st !== 'dead');
    ROSTER().forEach((c, i) => { if (c.need && !c.need()) return; let s = D.allies.find(a => a._c.name === c.name && a._c.at[1] === c.at[1]);
      if (!s) { if (!c.soldier && back[c.name] && ci < back[c.name]) { s = spawnOne(c); if (!s) return; s.off = 1; s.back = back[c.name]; const b = BENCH[c.lane]; s.x = s.hx = b[0]; s.y = s.hy = b[1]; D.allies.push(s); return; }
        s = spawnOne(c); if (!s) return; D.allies.push(s); if (first && c.tag) G.STORY.later(30 + i * 25, () => bark(s, 0)); return; }
      if (s.off && ci >= s.back) { s.off = 0; s.hp = s.hpMax; s._half = 0; s.hx = s.home[0]; s.hy = s.home[1]; delete back[c.name]; G.STORY.later(20 + i * 10, () => bark(s, 3)); fx('holy_glint', s.x, s.y - K(s.y) * 0.6, 40); }
      else if (!s.off) s.hp = Math.min(s.hpMax, s.hp + s.hpMax * 0.35); });   /* 段落之間喘口氣：回三成五 */ }

  /* ---------- 敵人鎖定：盟友 → 結界（主角在旁邊／被主角打過就照舊打主角） ---------- */
  const ALS = () => SC.id === MAP ? D.allies : (G.MALLY ? G.MALLY.list.filter(s => s.map === SC.id && !s.scHide0) : []);   /* r3.809.0：終章所有地圖的地圖盟友都算 */
  const lureOK = s => { if (!s.onHit) { s.lure = 1; s.noTick = 1; s.onHit = atk => { if (!s.off && s.st !== 'dead' && G.MALLY) G.MALLY.hurt(s, Math.max(1, atk * AIN * (0.85 + Math.random() * 0.3))); }; } return s; };
  G.LURE2 = e => { if (!/^SZ/.test(SC.id || '') || e.ally || e.bb || e.boss) return null; const AL = ALS(); if (!AL.length) return null; const k = K(e.y), dh = H.hp > 0 ? Math.hypot(H.x - e.x, (H.y - e.y) * 1.4) : 1e9;   /* r3.808.0：跟本傳一樣打最近的（主角或盟友），不再被主角打過就只追主角 */
    if (e._ltT > G.t && e._lt !== undefined) { const c = e._lt; if (c === null || (c && !c.off && c.st !== 'dead' && c.hp > 0)) return c; }   /* 每 0.5 秒重選一次，避免目標來回跳 */
    let best = null, bd = 1e9; for (const s of AL) { if (s.off || s.st === 'dead' || s.hp <= 0 || s.map !== SC.id) continue; const d = Math.hypot(s.x - e.x, (s.y - e.y) * 1.4); if (d < bd) { bd = d; best = s; } }
    e._ltT = G.t + 30; if (best && bd < dh) return (e._lt = lureOK(best)); if (dh < k * 4 || SC.id !== MAP || !D.on || !e.hwq) return (e._lt = null);
    const t = e._bt || (e._bt = { lure: 1, x: BX, y: e.y, onHit: atk => barrierHit(e, atk) }); t.x = BX + K(e.y) * 0.25; t.y = e.y; return (e._lt = t); };
  function barrierHit(e, atk) { const f = D.f; if (!f || G.HW.fight !== f) return; f.dur -= (e.elite ? 1.4 : 0.5); const k = K(e.y);
    if (G.t - D.hitT > 12) { D.hitT = G.t; wfx('kick_impact', BX + 10, e.y - k * 0.5, 30); BAR.hit(e.y); SC.shake = Math.max(SC.shake || 0, 2); } }

  /* ---------- 盟友大招 ---------- */
  const inLane = (y0, r) => G.E.filter(e => alive(e) && Math.abs(e.y - y0) < r && e.x > BX);
  const hit = (s, e, m) => { try { G.damageOni(e, m * (e.bb || e.boss ? 0.15 : 1), true, false, { party: { face: 1, mally: 1 }, atk: s ? s.atk : (G.LVS ? G.LVS.atk(SC.def.lv || 150) * 2 : 500), crit: 10, critD: 160 }); } catch (x) {} };
  const who = n => D.allies.find(s => s._c && s._c.name === n && !s.off && s.st !== 'dead');
  function onWave(w, f) {
    if (w === 5) G.STORY.later(300, () => { const s = who('須佐之男'); if (!s || !D.on) return; s._c.bark && bark(s, 0); const L = inLane(LANE.C, 150), k = K(LANE.C);
      afx('b_susanoo', 'fx_wind_gather', { x: s.x, y: s.y, size: k * 2, by: 'w', tpf: 3 }); G.STORY.later(30, () => { for (let i = 0; i < 4; i++) G.STORY.later(i * 6, () => afx('b_susanoo', 'fx_wave_fan', { x: s.x + (i + 1) * k * 1.6, y: LANE.C, size: k * 2.6, by: 'w', tpf: 3 })); SC.shake = 10; G.flash = 6;
        L.forEach((e, j) => G.STORY.later(6 + j * 2, () => { hit(s, e, 4.5); fx('cross_cut', e.x, e.y - k * 0.5, 35); })); }); });
    if (w === 15) G.STORY.later(240, () => { const s = who('雅典娜'); if (!s || !D.on) return; bark(s, 0); f.dur = Math.min(100, f.dur + 25);
      for (const y of [500, 600, 700, 800, 870]) afx('b_ol_athena', 'fx_aegis_block', { x: BX, y, size: K(y) * 1.8, by: 'w', tpf: 4 });
      for (const a of D.allies) if (!a.off && a.st !== 'dead') { a.hp = Math.min(a.hpMax, a.hp + a.hpMax * 0.5); fx('shrine_heal', a.x, a.y, 40); } G.H.hp = Math.min(G.H.hpMax, G.H.hp + G.H.hpMax * 0.3); });
    if (w === 25) G.STORY.later(260, () => { const N = D.allies.filter(s => s._c && s._c.norn && !s.off && s.st !== 'dead'); if (!N.length || !D.on) return; bark(N[0], 0); G.flash = 8;
      const L = G.E.filter(alive).slice(0, 24); L.forEach((e, j) => G.STORY.later(j * 2, () => { e.stun = Math.max(e.stun || 0, 240); afx('b_gd_norns', 'nr_fx_gold_thread', { x: e.x, y: e.y - K(e.y) * 0.5, size: K(e.y) * 1.6, by: 'w', tpf: 3 }); hit(N[0], e, 1.6); })); });
    if (w >= 6) D.rockT = Math.min(D.rockT || 600, 420); }

  /* ---------- 巨石（第 6 波起） ---------- */
  function rock() { const pool = [H].concat(D.allies.filter(s => !s.off && s.st !== 'dead')), t = pool[Math.floor(Math.random() * pool.length)]; if (!t) return; const x = t.x + (Math.random() - 0.5) * 60, y = t.y + (Math.random() - 0.5) * 30, k = K(y);
    afx('b_susanoo', 'fx_lightning_warning', { x, y, size: k * 1.7, by: 'w', tpf: 6, layer: 'g' });
    G.STORY.later(66, () => { if (SC.id !== MAP) return; fx('bone_crush', x, y - k * 0.2, 45); fx('drop_dust', x, y, 45); fx('press_dust', x, y, 45); SC.shake = Math.max(SC.shake || 0, 8);
      if (Math.hypot(H.x - x, (H.y - y) * 1.6) < k * 0.95) G.hurtHero && G.hurtHero(Math.max(40, (G.LVS ? G.LVS.atk(150) : 400) * 1.3), x);
      for (const s of D.allies) if (!s.off && s.st !== 'dead' && Math.hypot(s.x - x, (s.y - y) * 1.6) < k * 0.95) G.MALLY.hurt(s, s.hpMax * 0.2);
      for (const e of G.E) if (alive(e) && Math.hypot(e.x - x, (e.y - y) * 1.6) < k * 0.95) hit(null, e, 1.2); }); }

  /* ---------- 每格 ---------- */
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); try { tick(); } catch (e) { console.warn('szdef', e); } };
  function tick() { const f = G.HW && G.HW.fight; if (!D.on) return; if (SC.id !== MAP) { D.on = 0; D.allies = []; return; } if (!f || f !== D.f) { if (!f) D.f = null; return; }
    for (const e of G.E) { if (!e.hwq) continue; if (e._hp0 !== undefined && e.hp < e._hp0 && Math.hypot(H.x - e.x, (H.y - e.y) * 1.4) < K(e.y) * 2.4) e._hAgg = 180; else if (e._hAgg > 0) e._hAgg--; e._hp0 = e.hp; }
    if (G.t - D.visT >= 40) { D.visT = G.t; wfx('holy_glint', BX + (Math.random() - 0.5) * 20, 480 + Math.random() * 400, 40); }   /* r3.804.0：光牆改正式圖（BAR），只留零星光點 */
    if (f.w >= 5 && --D.rockT <= 0) { D.rockT = 600 + Math.random() * 300; rock(); } }
  /* ---------- 結界光牆（r3.804.0 正式圖：七段、待機／受擊／碎裂／低耐久裂紋；加亮疊加） ---------- */
  const SY = [470, 538, 607, 675, 743, 812, 880], BI = {}, bim = n => { let i = BI[n]; if (!i) { i = BI[n] = new Image(); i.src = 'a/sz/fx/fx_sz_barrier_' + n + '.webp?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; };
  const AN = { idle: [160, 160, 160, 160, 160, 160], hit: [60, 60, 80, 100, 120], crack: [120, 160, 160, 160], fracture: [1] }, AL = { idle: 0.22, hit: 0.5, crack: 0.5, fracture: 0.36 };
  const fr = (a, ms) => { const L = AN[a]; let t = 0; for (let i = 0; i < L.length; i++) { t += L[i]; if (ms < t) return i; } return -1; };   /* -1＝播完 */
  const BAR = { seg: SY.map(() => ({ a: 'idle', t0: 0, gone: 0, inT: 0 })), shT: 0 };
  const sh = () => SC.id === MAP && ((F().sz18_bar && !F().sz_abyss) || D.on);
  const near = y => { let b = 0; for (let i = 1; i < 7; i++) if (Math.abs(SY[i] - y) < Math.abs(SY[b] - y)) b = i; return b; };
  const ms = () => G.t * 1000 / 60;
  BAR.up = () => { F().sz18_bar = 1; G.SAVE.markDirty(); BAR.seg.forEach((g, i) => { g.a = 'idle'; g.gone = 0; g.inT = G.t + i * 5; }); BAR.shT = 0; ['idle', 'hit', 'crack', 'fracture'].forEach(bim); };
  BAR.hit = y => { const g = BAR.seg[near(y)]; if (!g.gone && g.a === 'idle') { g.a = 'hit'; g.t0 = ms(); } };
  BAR.crack = (y, hold) => { const g = BAR.seg[near(y)]; if (g.gone) return; g.a = 'crack'; g.t0 = ms(); if (hold) g.gone = G.t + 36 + hold; };   /* hold＞0：破洞（隱藏該段 hold 格後補回） */
  BAR.shatter = () => { F().sz18_bar = 0; G.SAVE.markDirty(); BAR.shT = ms(); BAR.seg.forEach(g => { g.a = 'crack'; g.t0 = BAR.shT; g.gone = 0; }); };
  function drawSeg(i) { const g = BAR.seg[i], y = SY[i], k = K(y), sc = 2.2 * k / 610, w = 256 * 2 * sc, h = 384 * 2 * sc, c = G.ctx, now = ms();
    if (g.inT > G.t) return; const fin = Math.min(1, (G.t - g.inT) / 20);
    if (BAR.shT) { const f = fr('crack', now - BAR.shT); if (f < 0 || f >= 3) return; one(c, 'crack', f, y, w, h, AL.crack); return; }   /* 全碎：第四格＝待機原樣，不播，直接移除 */
    if (g.gone > G.t && g.a !== 'crack') return;
    let a = g.a, f = a === 'idle' ? -1 : fr(a, now - g.t0);
    if (a !== 'idle' && (f < 0 || (a === 'crack' && f === 3 && g.gone > G.t))) { if (g.gone > G.t) return; g.a = a = 'idle'; }   /* 播完回待機；破洞中隱藏 */
    if (a === 'idle') f = Math.floor((now / 160 + i) % 6);
    one(c, a, f, y, w, h, AL[a] * fin);
    if (a === 'idle' && D.f && D.f.dur < 30) one(c, 'fracture', 0, y, w, h, AL.fracture * fin); }
  function one(c, a, f, y, w, h, al) { const im = bim(a); if (!im) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = al; c.drawImage(im, f * 256, 0, 256, 384, BX - w / 2, y - h * 700 / 768, w, h); c.restore(); }
  (function hk() { const OC = G.OCC; if (!OC || !OC.add) return setTimeout(hk, 80); const oa = OC.add.bind(OC);
    OC.add = function (Ls) { oa(Ls); try { if (!sh() && !BAR.shT) return; if (BAR.shT && ms() - BAR.shT > 600) { if (SC.id !== MAP || F().sz_abyss) return; BAR.shT = 0; } if (SC.id !== MAP) return; for (let i = 0; i < 7; i++) { const j = i; Ls.push({ y: SY[j] + 1, oc: { fn: () => drawSeg(j) } }); } } catch (e) {} }; })();
  G.SZBAR = BAR;
  G.SZDEF = { begin, waves, ZONES, on: () => D.on, D };
})();
