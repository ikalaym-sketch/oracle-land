/* ==========================================================================
 * 神諭之地 重製版 — 189_mapart.js
 * Version : r3.276.1  (2026-12-01)　神社收容版用自己的可走範圍（帳篷、登記桌、醫護區、物資不可走）
 * 舊版    : r3.276.0  (2026-12-01)　新增。MAP_PROMPT_v7 第一批美術接入（地圖 3 張、物件 22 件、阿澄、阿吉）
 * 內容    : ・調查點換正式物件（G.OBJX，依地圖＋標籤）；不在地上的物件往上抬（鳥居護符、屋簷紙人）。
 *           ・第 7 章紙人：還沒燒的載體上貼紙人；燒掉的地方留載體＋灰燼。
 *           ・擺設（不能調查）：狐宴廳客席、礦坑口擔架、押運橋便當盒。
 *           ・調查點位置照新地圖重排：狐宴廳三證、礦坑口四處受困點。
 *           ・神社收容版：避難期間換底圖，原本的帳篷物件不畫。
 *           ・阿澄（炭火共灶街家門口）、搬運工阿吉（米埠）站在地圖上。
 * 物件大小 : a/p/objs 圖高 256px＝1 人高（89_obj drawImg），依 v7 的人高縮好。
 * 依賴    : 89_obj（G.OBJX／drawNpc img:）、184_carrier（暫用物件）、53_quest（state／by）、157_hubwar（HW.phase、camp_*）、20_npc（G.AMB）。
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, F = () => (G.SAVE.data.flags || {}), HH = () => G.HERO_H, Sd = y => SC.depth(y);
  const Q = () => G.QST, st = id => (Q() && Q().state ? Q().state(id) : null), act = id => { const s = st(id); return !!(s && !s.done); };
  /* ---------- 1. 標籤 → 正式物件 ---------- */
  const MAPX = {
    W_R03_04: { '燈籠下': 'obj_banquet_lantern', '茶杯': 'obj_banquet_cup_table', '喜帕': 'obj_banquet_veil' },
    W_R04_03: { '倒塌的棚子': 'obj_mine_timber', '木箱下': 'obj_mine_crates', '燒焦的門': 'obj_mine_door', '水桶後': 'obj_mine_bucket' },
    hub_city: { '倉道的門縫': 'obj_carrier_door', '渡口的船頭': 'obj_carrier_boat', '雨廊的屋簷': 'obj_paper_doll_on', '撈金魚': 'obj_fest_goldfish' } };
  const ANYX = { '白色的紙鶴': 'obj_paper_crane', '鳥居上的護符': 'obj_ofuda', '門前的紙堆': 'obj_paper_pile', '倒下的書架': 'obj_fallen_shelf',
    '橋墩下的木柄': 'obj_relic_shaft', '押運橋的刀身': 'obj_relic_blade', '宿場的石突': 'obj_relic_butt', '倒下的門': 'obj_fallen_gate' };
  /* 離地高度（人高）：護符釘在鳥居柱上、屋簷紙人貼在簷下 */
  const LIFT = { '鳥居上的護符': 0.85, '雨廊的屋簷': 1.35 };
  (function hk(n) { n = n || 0; if (!G.OBJX) { if (n < 400) setTimeout(() => hk(n + 1), 50); return; } const ox = G.OBJX;
    G.OBJX = l => { const m = MAPX[SC.id], k = (m && m[l]) || ANYX[l]; if (k) return 'img:' + k; return ox(l); }; })();

  /* ---------- 2. 第 7 章紙人：載體上的紙人／灰燼 ---------- */
  const DOLL = { '米埠的米袋': [0, 0.45], '布街的黑布': [0.05, 0.75], '倉道的門縫': [-0.08, 0.7], '渡口的船頭': [0.1, 0.55] };   /* [x 偏移, 高度]（人高） */
  const c7 = () => { const q = Q() && Q().by && Q().by.c7_m2, s = st('c7_m2'); if (!q || !s || s.done) return null; const i = q.steps.findIndex(x => x.t === 'gather' && x.map === 'hub_city'); return i >= 0 && s.s === i ? { q, s, step: q.steps[i] } : null; };
  const IM = {}; const img = k => { let i = IM[k]; if (!i) { i = IM[k] = new Image(); i.src = 'a/p/objs/' + k + '.webp?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; };
  function drawAt(k, x, y, hp, alpha) { const i = img(k); if (!i) return; const s = HH() * Sd(y) / 256, w = i.naturalWidth * s, h = i.naturalHeight * s, c = G.ctx; c.save(); c.globalAlpha = alpha == null ? 1 : alpha; c.drawImage(i, x - w / 2, y - hp * HH() * Sd(y) - h / 2, w, h); c.restore(); }
  /* 畫的位置偏移（調查點不動）：渡口的船頭畫在橋下的水面上 */
  const OFF = { '渡口的船頭': [-6, 122] };
  const dN = G.drawNpc; G.drawNpc = function (n) { const L = n && n.m && n.m.label;
    if (L && LIFT[L] && n.objd) { const c = G.ctx, dy = LIFT[L] * HH() * Sd(n.y); c.save(); c.translate(0, -dy); try { return dN.apply(this, arguments); } finally { c.restore(); } }
    const r = dN.apply(this, arguments);
    if (L && DOLL[L] && n.objd && c7()) { const [ox, hp] = DOLL[L]; drawAt('obj_paper_doll_on', n.x + ox * HH() * Sd(n.y), n.y, hp, Math.min(1, (n.t || 0) / 15)); }
    if (n && n._ash) { const [ox, hp] = DOLL[n._ash] || [0, 0.6]; drawAt('obj_paper_doll_ash', n.x + ox * HH() * Sd(n.y), n.y, hp, 1); }
    return r; };
  const dN1 = G.drawNpc; G.drawNpc = function (n) { const L = (n && n.m && n.m.label) || (n && n._ash), o = L && OFF[L] && SC.id === 'hub_city' ? OFF[L] : null; if (!o) return dN1.apply(this, arguments);
    n.x += o[0]; n.y += o[1]; try { return dN1.apply(this, arguments); } finally { n.x -= o[0]; n.y -= o[1]; } };

  /* ---------- 3. 擺設 ---------- */
  let DEC = [];
  const mk = (k, x, y, o) => Object.assign({ objd: 'img:' + k, x, y, name: '', t: 30, _ma: 1 }, o || {});
  const clear = () => { G.NPC = G.NPC.filter(n => !n._ma); DEC = []; };
  const put = n => { DEC.push(n); G.NPC.push(n); return n; };
  /* 狐宴廳客席：走道兩側各兩排（證據三件另外擺，可以調查） */
  const GUEST = [[300, 480], [460, 480], [300, 580], [460, 580], [620, 580], [1050, 480], [1210, 480], [1370, 480], [1050, 580], [1210, 580], [1370, 580]];   /* 兩區客席，中間留走道；茶杯（證據）在左區第一排 */
  const DOLLAT = { '米埠的米袋': [1430, 812, 'pr:pr_deco:rice_cargo_static'], '布街的黑布': [300, 612, 'pr:pr_deco:goods_cloth_static'], '倉道的門縫': [1500, 322, 'img:obj_carrier_door'], '渡口的船頭': [1236, 640, 'img:obj_carrier_boat'], '雨廊的屋簷': [1078, 470, null] };
  function build() { clear(); const id = SC.id;
    if (id === 'W_R03_04') for (const [x, y] of GUEST) put(mk('obj_banquet_cup_table', x, y));
    if (id === 'W_R04_03' && (act('c4_m1') || (st('c4_m1') && st('c4_m1').done && !st('c4_m2')))) put(mk('obj_mine_stretcher', 430, 560));
    if (id === 'W_R06_02' && act('pt_enno')) { const d = SC.def || {}, p = (d.nodes || {}).west_arrival || d.start || [150, 600]; put(mk('obj_bento_box', p[0] + 150, p[1] + 20)); }
    if (id === 'hub_city') { const c = c7(); if (c) c.step.spots.forEach((sp, i) => { if (!((c.s.got || 0) & (1 << i))) return; const D = DOLLAT[sp.label]; if (!D) return;
        if (D[2]) put({ objd: D[2], x: D[0], y: D[1] + 2, name: '', t: 30, _ma: 1, _ash: sp.label }); else put(mk('obj_paper_doll_ash', D[0], D[1] + 2, { _ash: null, m: { label: '雨廊的屋簷' } })); }); } }
  let gk = '', tk = 0;
  const key = () => { const c = c7(); return SC.id + '|' + (c ? c.s.got || 0 : '-') + '|' + (act('c4_m1') ? 1 : 0) + (act('pt_enno') ? 1 : 0); };
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY);
    G.STORY.onEnter = function (id) { try { if (id === 'hub_shrine') maskSet(refugeNow()); } catch (e) {} const r = en0(id); gk = ''; G.STORY.later(6, () => { try { gk = key(); build(); refuge(); npcs(); } catch (e) { console.warn('mapart', e); } }); return r; };
    const tick = () => { if (++tk % 20) return; try { const k = key(); if (k !== gk) { gk = k; build(); } for (const n of DEC) if (!G.NPC.includes(n)) G.NPC.push(n); if (tk % 40 === 0) npcs(); } catch (e) {} };
    (function hkL() { if (!G.NPCLIFE || !G.NPCLIFE.step) return setTimeout(hkL, 60); const l0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { const r = l0.apply(this, arguments); tick(); return r; }; })(); })();   /* 過場中也會跑（09_main） */

  /* ---------- 4. 調查點照新地圖重排 ---------- */
  const POS = { c3_m2: { '燈籠下': [1000, 690], '茶杯': [610, 520], '喜帕': [1240, 600] },
    c4_m1: { '倒塌的棚子': [300, 452], '木箱下': [560, 456], '燒焦的門': [745, 446], '水桶後': [1180, 458] } };
  (function hkQ(n) { n = n || 0; const by = Q() && Q().by; if (!by || !by.c3_m2 || !by.c4_m1) { if (n < 400) setTimeout(() => hkQ(n + 1), 50); return; }
    for (const qid in POS) for (const s of by[qid].steps) for (const sp of s.spots || []) { const p = POS[qid][sp.label]; if (p) { sp.at = p; delete sp.dx; delete sp.dy; } } })();

  /* ---------- 5. 神社收容版 ---------- */
  let RF = null, rfOn = 0;
  const refugeNow = () => { const H = G.HW; if (!H || !H.phase) return false; const p = H.phase(); return (p === 'sealed' || p === 'w6' || p === 'base' || p === 'battle') && !!(Q() && Q().isDone && Q().isDone('hw1')); };
  const maskSet = on => { const M = G.WALK && G.WALK.M, d = SC.def; if (!M || !d || SC.id !== 'hub_shrine') return; const k = on && M.hub_shrine_refuge ? M.hub_shrine_refuge : M.hub_shrine; if (k) d.mask = k; };   /* 收容版：帳篷、登記桌、醫護區、物資不可走 */
  function refuge() { rfOn = 0; maskSet(false); if (SC.id !== 'hub_shrine' || !refugeNow()) return; maskSet(true);
    const go = im => { if (SC.id !== 'hub_shrine') return; SC.img = im; rfOn = 1; if (G.MMAP) G.MMAP.id = null; };
    if (RF) return go(RF); G.ASSET.img('hub_shrine_refuge', 'a/hub_shrine_refuge.webp').then(im => { RF = im; go(im); }).catch(() => {}); }
  const dN2 = G.drawNpc; G.drawNpc = function (n) { if (rfOn && n && n.hwimg && /^camp_/.test(n.hwimg)) return; return dN2.apply(this, arguments); };   /* 收容區已畫在底圖上 */

  /* ---------- 6. 阿澄、阿吉 ---------- */
  const NPCS = [
    { u: 'n_sumi', map: 'W_R05_01', name: '阿澄', at: () => { const d = SC.def || {}, c = (d.nodes || {}).center || [836, 700]; return [c[0] + 470, c[1]]; }, when: () => true }   /* 住在炭火共灶街 */,
    { u: 'n_porter_akichi', map: 'hub_city', name: '阿吉', at: () => [1500, 830], when: () => !!(st('c7_m2') && (st('c7_m2').done || ((c7() && (c7().s.got || 0) & 1)))) } ];
  function npcs() { const A = G.AMB; if (!A || !A.add) return; for (const p of NPCS) { if (SC.id !== p.map || !p.when() || A.list.some(n => n._ma2 === p.u)) continue; const xy = p.at();
      A.add(p.u, xy[0], xy[1], { name: p.name, hold: 1, _ma2: p.u }).then(n => { if (n) n.face = -1; }).catch(() => {}); } }
  if (G.NPCD && G.NPCD.UNIT) { G.NPCD.UNIT.n_sumi = G.NPCD.UNIT.n_sumi || ['阿澄', 'woman']; G.NPCD.UNIT.n_porter_akichi = G.NPCD.UNIT.n_porter_akichi || ['阿吉', 'porter']; }
  /* 避難期間砂狐也搬到神社（勾玉研究不中斷） */
  (function hkA() { const A = G.AMB; if (!A || !A.enter || !G.NPCD || !G.NPCD.CAST) return setTimeout(hkA, 80); const e0 = A.enter;
    A.enter = function (id) { try { if (id === 'hub_shrine' && SC.id === id) maskSet(refugeNow()); } catch (e) {} const C = G.NPCD.CAST, keep = C[id]; if (id !== 'hub_shrine' || !refugeNow() || !keep) return e0.apply(this, arguments);
      if (G.PLACE && G.PLACE.hub_shrine && G.PLACE.hub_shrine.shops && !G.PLACE.hub_shrine.shops.curio_city) G.PLACE.hub_shrine.shops.curio_city = [1180, 700];
      C[id] = Object.assign({}, keep, { s: (keep.s || []).concat([['n_sagitsune', 'curio_city']]) }); try { return e0.apply(this, arguments); } finally { C[id] = keep; } }; })();
  G.MAPART = { build, refuge, refugeNow, npcs, POS, tk: () => tk };
})();
