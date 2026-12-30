/* ==========================================================================
 * 神諭之地 重製版 — 189_mapart.js
 * Version : r3.870.0  (2026-12-30)　日夜輪替 20 分鐘一輪；人物邊緣光與腳底陰影；雲影與陽光光束；對話時名牌收起、旁人稍暗；秘傳的月亮太陽不再灰掉、換手繪滿月；室內不起霧
 * 舊版    : r3.868.0  (2026-12-30)　晚上：真的燈光與影子、招式照亮四周；休息切換白天晚上、店家打烊、三個夜攤；立體模型感預設開啟
 * 舊版    : r3.863.0  (2026-12-29)　六武器秘傳／奧義／技的特效與運鏡重做；14 張地圖改成分層（遠近縮放、建築不變形）；神社內殿與收容版同步
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.854.0  (2026-12-27)　物件不再補成人（渡口的船頭、漁網、攤子）；船頭的紙人移到岸邊、追的時候有標記和箭頭；八岐大蛇秒殺打不死；巡山排到回禮之後、鎌鼬長兄會幫忙打；拿掉城北多餘的告示
 * 舊版    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 內容    : ・調查點換正式物件（G.OBJX，依地圖＋標籤）；不在地上的物件往上抬（鳥居護符、屋簷紙人）。
 *           ・第 7 章紙人：還沒燒的載體上貼紙人；燒掉的地方留載體＋灰燼。
 *           ・擺設（不能調查）：狐宴廳客席、礦坑口擔架、押運橋便當盒。
 *           ・調查點位置照新地圖重排：狐宴廳三證、礦坑口四處受困點。
 *           ・神社收容版：避難期間換底圖，原本的帳篷物件不畫。
 *           ・阿澄（炭里大街家門口）、搬運工阿吉（米埠）站在地圖上。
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
    W_R04_03: { '倒塌的棚子': 'obj_mine_timber', '木箱下': 'obj_mine_crates', '燒焦的門': 'obj_mine_door', '水桶後': 'obj_ore_cart_tipped' },
    hub_city: { '倉道的門縫': 'obj_carrier_door', '渡口的船頭': 'obj_carrier_boat', '雨廊的屋簷': 'obj_paper_doll_on', '撈金魚': 'obj_fest_goldfish',
      '米埠的米袋': 'obj_carrier_rice', '布街的黑布': 'obj_carrier_cloth', '鬼族的烤魚攤': 'obj_fest_fish', '蘋果糖': 'obj_fest_apple', '橋上的燈籠': 'obj_fest_lantern' },
    T_yukimi: { '石門': 'obj_rusty_bell' },
    W_R03_07: { '鳥居（一）': 'obj_torii_true', '鳥居（二）': 'obj_torii_true', '鳥居（三）': 'obj_torii_true' } };
  const ANYX = { '白色的紙鶴': 'obj_crane_on_branch', '鳥居上的護符': 'obj_ofuda_post', '門前的紙堆': 'obj_paper_pile', '倒下的書架': 'obj_fallen_shelf',
    '橋墩下的木柄': 'obj_relic_shaft', '石橋上的刀身': 'obj_relic_blade', '宿場的石突': 'obj_relic_butt', '倒下的門': 'obj_fallen_gate',
    '舊記憶的殘頁': 'obj_doma_page', '立測量樁': 'obj_survey_stake', '草裡的酒甕': 'obj_sake_jar', '雪地裡的熊靈': 'obj_bear_spirit', '古約碑': 'obj_old_stele', '握刀的身影': 'obj_sword_shadow', '「地」之架': 'obj_shelf_earth',
    /* r3.842.0：名稱寫什麼就擺什麼 */ '崖邊石碑': 'obj_old_stele', '井邊的雷紋': 'obj_stone_well', '井邊的風箏': 'obj_well_kite', '左邊的封印石': 'obj_sz_seal_block', '中間的封印石': 'obj_sz_seal_block', '右邊的封印石': 'obj_sz_seal_block', '稻草': 'obj_rice_stack' };
  /* 離地高度（人高）：護符釘在鳥居柱上、屋簷紙人貼在簷下 */
  const LIFT = { '鳥居上的護符': 0.9, '雨廊的屋簷': 1.35 };
  (function hk(n) { n = n || 0; if (!G.OBJX) { if (n < 400) setTimeout(() => hk(n + 1), 50); return; } const ox = G.OBJX;
    G.OBJX = l => { const m = MAPX[SC.id], k = (m && m[l]) || ANYX[l]; if (k) return 'img:' + k; return ox(l); }; })();

  /* ---------- 2. 第 7 章紙人：載體上的紙人／灰燼 ---------- */
  const DOLL = { '米埠的米袋': [0, 0.45], '布街的黑布': [0.05, 0.75], '倉道的門縫': [-0.08, 0.7], '渡口的船頭': [0.52, 0.72] };   /* [x 偏移, 高度]（人高） */
  const c7 = () => { const q = Q() && Q().by && Q().by.c7_m2, s = st('c7_m2'); if (!q || !s || s.done) return null; const i = q.steps.findIndex(x => x.t === 'gather' && x.map === 'hub_city'); return i >= 0 && s.s === i ? { q, s, step: q.steps[i] } : null; };
  const IM = {}; const img = k => { let i = IM[k]; if (!i) { i = IM[k] = new Image(); i.src = 'a/p/objs/' + k + '.webp?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; };
  function drawAt(k, x, y, hp, alpha) { const i = img(k); if (!i) return; const s = HH() * Sd(y) / 256, w = i.naturalWidth * s, h = i.naturalHeight * s, c = G.ctx; c.save(); c.globalAlpha = alpha == null ? 1 : alpha; c.drawImage(i, x - w / 2, y - hp * HH() * Sd(y) - h / 2, w, h);
    if (k === 'obj_paper_doll_ash') { const t = G.t || 0; c.globalCompositeOperation = 'lighter'; for (let q = 0; q < 3; q++) { const u = ((t / 40 + q * 0.33) % 1), px = x + Math.sin(q * 2.3 + t / 30) * w * 0.3, py = y - hp * HH() * Sd(y) - u * h * 0.8; const g = c.createRadialGradient(px, py, 0, px, py, 3 * Sd(y)); g.addColorStop(0, `rgba(255,140,40,${0.9 * (1 - u)})`); g.addColorStop(1, 'rgba(255,140,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(px, py, 3 * Sd(y), 0, 6.283); c.fill(); } }
    c.restore(); }
  const dN = G.drawNpc; G.drawNpc = function (n) { const L = n && n.m && n.m.label;
    if (L && LIFT[L] && n.objd) { const c = G.ctx, dy = LIFT[L] * HH() * Sd(n.y);
      if (L === '鳥居上的護符') { const t = img('obj_torii_true'); if (t) { const s = HH() * Sd(n.y) / 256, w = t.naturalWidth * s, h = t.naturalHeight * s; c.save(); c.globalAlpha = Math.min(1, (n.t || 0) / 15); c.drawImage(t, n.x - w * 0.222, n.y - 2 - h, w, h); c.restore(); } }   /* r3.842.0：護符綁在鳥居的左柱上（原本浮在空中） */
      c.save(); c.translate(0, -dy); try { return dN.apply(this, arguments); } finally { c.restore(); if (n._otop) { n._top -= dy; if (L === '鳥居上的護符') n._top = n.y - 768 / 256 * HH() * Sd(n.y); } } }   /* 護符的名牌放到鳥居頂上，不蓋住護符 */
    const r = dN.apply(this, arguments);
    if (L && DOLL[L] && n.objd && c7()) { const [ox, hp] = DOLL[L]; drawAt('obj_paper_doll_on', n.x + ox * HH() * Sd(n.y), n.y, hp, Math.min(1, (n.t || 0) / 15)); }
    if (n && n._ash) { const [ox, hp] = DOLL[n._ash] || [0, 0.6]; drawAt('obj_paper_doll_ash', n.x + ox * HH() * Sd(n.y), n.y, hp, 1); }
    return r; };

  /* ---------- 3. 擺設 ---------- */
  let DEC = [];
  const mk = (k, x, y, o) => Object.assign({ objd: 'img:' + k, x, y, name: '', t: 30, _ma: 1 }, o || {});
  const clear = () => { G.NPC = G.NPC.filter(n => !n._ma); DEC = []; };
  const put = n => { DEC.push(n); G.NPC.push(n); return n; };
  /* 狐宴廳客席：走道兩側各兩排（證據三件另外擺，可以調查） */
  const GUEST = [];   /* r3.276.2：客席＝膳桌＋坐墊，左右兩區各 3 排 2 桌；酒器放在桌間；高腳供盤在高台前走道兩側 */
  for (const [x0, x1] of [[290, 450], [1222, 1382]]) for (const y of [500, 610, 720]) for (const x of [x0, x1]) { GUEST.push(['obj_banquet_guest_table', x, y]); GUEST.push(['obj_banquet_cushion', x + 78, y + 8]); }
  GUEST.push(['obj_banquet_sake_set', 370, 668], ['obj_banquet_sake_set', 1302, 558], ['obj_banquet_food_tray', 572, 462], ['obj_banquet_food_tray', 1100, 462]);   /* 兩區客席，中間留走道；茶杯（證據）在左區第一排 */
  const DOLLAT = { '米埠的米袋': [1430, 812, 'img:obj_carrier_rice'], '布街的黑布': [300, 612, 'img:obj_carrier_cloth'], '倉道的門縫': [1500, 322, 'img:obj_carrier_door'], '渡口的船頭': [1296, 734, 'img:obj_carrier_boat', 1], '雨廊的屋簷': [1078, 470, null] };
  /* r3.658.0：兩岸城祭典（夜市／祭典夜＝HUBV night）：第六批 O32～O41，攤位用亮燈版；座標照 ASSET_NEEDS_v6 第十二節；r3.659.0：糰子攤、射的攤往左移，不和蘋果糖、平八重疊 */
  const FEST = [['obj_fest_yagura_on', 808, 600], ['obj_fest_mikoshi', 815, 302], ['obj_fest_kohaku', 742, 300], ['obj_fest_kohaku', 888, 300],
    ['obj_fest_nobori', 748, 420], ['obj_fest_nobori', 872, 420], ['obj_fest_nobori', 748, 540], ['obj_fest_nobori', 872, 540],
    ['obj_fest_mask_stall_on', 330, 655], ['obj_fest_dango_stall_on', 605, 658], ['obj_fest_shooting_stall_on', 905, 662], ['obj_fest_pinwheel_stall', 400, 592]];
  const TORO = [[1190, 470], [1215, 760], [1250, 860]];
  const festOn = () => SC.id === 'hub_city' && !!G.HUBV && G.HUBV.fest();
  function build() { clear(); const id = SC.id;
    if (id === 'E01' && F().vp_island && F().ol_stone_seen) { const b = (SC.def.nodes || {}).boulder || [1120, 710], n = F().ol_gate ? 6 : Math.min(6, F().ol_put || 0), rx = HH() * 1.55, ry = HH() * 0.5;
      for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3; put(mk(i < n ? 'obj_holy_stone_slot_on' : 'obj_holy_stone_slot', b[0] + Math.cos(a) * rx, b[1] - 8 + Math.sin(a) * ry)); } }   /* r3.659.0：巨石周圍 12 個神石凹槽，拿到幾顆亮幾個 */
    if (festOn()) { for (const [k, x, y] of FEST) put(mk(k, x, y)); TORO.forEach(([x, y], i) => put(mk('obj_fest_toro', x, y, { _toro: [x, y, i * 2.1] }))); }
    { const M = G.MAPFX, v9 = id === 'hub_city' && G.HUBV ? G.HUBV.state() : '', L = M && M.LAMP[v9 ? id + '_' + v9 : id]; if (L && L.p) for (const [x, y] of L.p) put(mk(M.dark() > 0.3 ? 'obj_lantern_pole_on' : 'obj_lantern_pole_off', x, y)); }   /* 沒有紙窗的村子，路邊擺燈籠柱：白天沒點、天黑點上（217 LAMP） */
    if (G.NIGHT) for (const s of G.NIGHT.stalls(id)) { put(mk(s[4], s[5], s[6])); if (!/_on$/.test(s[4])) put(mk('obj_lantern_pole_on', s[5] + (s[5] > s[2] ? 62 : -62), s[6] - 6)); }   /* 夜攤（20 NT.AT）；烤魚攤的圖沒有燈，旁邊立一根燈籠柱 */
    if (id === 'hub_shrine' && refugeNow()) for (const x of [132, 236, 340, 444]) put(mk('obj_tent_umeno', x, 822));
    if (id === 'W_R03_04') for (const [k, x, y] of GUEST) put(mk(k, x, y));
    if (id === 'W_R04_03' && (act('c4_m1') || (st('c4_m1') && st('c4_m1').done && !st('c4_m2')))) put(mk('obj_mine_stretcher', 430, 560));
    if (id === 'W_R06_02' && act('pt_enno')) { const d = SC.def || {}, p = (d.nodes || {}).west_arrival || d.start || [150, 600]; put(mk('obj_bento_box', p[0] + 150, p[1] + 20)); }
    if (id === 'hub_city') { const c = c7(); if (c) c.step.spots.forEach((sp, i) => { if (!((c.s.got || 0) & (1 << i))) return; const D = DOLLAT[sp.label]; if (!D) return;
        if (D[2]) put({ objd: D[2], x: D[0], y: D[1] + 2, name: '', t: 30, _ma: 1, _ash: D[3] ? null : sp.label });   /* r3.854.0：船頭那張是在水窪邊燒掉的，船上沒有灰 */
        else put(mk('obj_paper_doll_ash', D[0], D[1] + 2, { _ash: null, m: { label: '雨廊的屋簷' } })); }); } }
  let gk = '', tk = 0;
  /* 河燈籠緩慢漂流；煙火（黑底＝加色混合，畫在世界之後、介面之前） */
  const FW = [], FWI = {}, fwImg = k => FWI[k] || (FWI[k] = (() => { const im = new Image(); im.src = 'a/p/objs/' + k + '.webp'; return im; })());
  (function hkW() { if (!G.drawWorld) return setTimeout(hkW, 60); const w0 = G.drawWorld; G.drawWorld = function () { const r = w0.apply(this, arguments); try { fw(); } catch (e) {} return r; }; })();
  function fw() { if (!festOn() || G.mode !== 'play') { FW.length = 0; return; } const now = performance.now();
    for (const n of DEC) if (n._toro) { const [x, y, p] = n._toro, t = now / 1000 + p; n.x = x + Math.sin(t * 0.25) * 14; n.y = y + Math.sin(t * 0.6) * 3; }
    if (FW.length < 3 && Math.random() < 0.012) FW.push({ k: 'fx_fireworks_' + 'abc'[Math.random() * 3 | 0], x: G.LW * (0.15 + Math.random() * 0.7), y: G.LH * (0.12 + Math.random() * 0.2), s: 0.55 + Math.random() * 0.4, t0: now });
    const c = G.ctx; c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = FW.length - 1; i >= 0; i--) { const f = FW[i], u = (now - f.t0) / 2200; if (u >= 1) { FW.splice(i, 1); continue; } const im = fwImg(f.k); if (!im.complete || !im.naturalWidth) continue;
      const g = 1 - Math.pow(1 - Math.min(1, u / 0.35), 3), sz = Math.min(G.LW, G.LH) * 0.42 * f.s * (0.25 + 0.75 * g);
      c.globalAlpha = u < 0.35 ? 0.6 + 0.4 * g : Math.max(0, 1 - (u - 0.35) / 0.65); c.drawImage(im, f.x - sz / 2, f.y - sz / 2 + u * u * sz * 0.12, sz, sz); }
    c.restore(); }
  const key = () => { const c = c7(); return (festOn() ? 'F' : '') + (G.MAPFX && G.MAPFX.dark() > 0.3 ? 'N' : '') + (SC.id === 'hub_shrine' && refugeNow() ? 'R' : '') + (SC.id === 'E01' ? (F().ol_stone_seen ? 1 : 0) + '.' + (F().ol_put || 0) + '.' + (F().ol_gate ? 1 : 0) : '') + SC.id + '|' + (c ? c.s.got || 0 : '-') + '|' + (act('c4_m1') ? 1 : 0) + (act('pt_enno') ? 1 : 0); };
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY);
    G.STORY.onEnter = function (id) { try { if (id === 'hub_shrine') maskSet(refugeNow()); } catch (e) {} const r = en0(id); gk = ''; G.STORY.later(6, () => { try { gk = key(); build(); refuge(); npcs(); } catch (e) { console.warn('mapart', e); } }); return r; };
    const tick = () => { if (++tk % 20) return; try { const k = key(); if (k !== gk) { gk = k; build(); } for (const n of DEC) if (!G.NPC.includes(n)) G.NPC.push(n); if (tk % 40 === 0) npcs(); } catch (e) {} };
    (function hkL() { if (!G.NPCLIFE || !G.NPCLIFE.step) return setTimeout(hkL, 60); const l0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { const r = l0.apply(this, arguments); tick(); return r; }; })(); })();   /* 過場中也會跑（09_main） */

  /* ---------- 4. 調查點照新地圖重排 ---------- */
  const POS = { c4_m1: { '倒塌的棚子': [300, 452], '木箱下': [560, 456], '燒焦的門': [745, 446], '水桶後': [1180, 458] } };
  (function hkQ(n) { n = n || 0; const by = Q() && Q().by; if (!by || !by.c4_m1) { if (n < 400) setTimeout(() => hkQ(n + 1), 50); return; }
    for (const qid in POS) for (const s of by[qid].steps) for (const sp of s.spots || []) { const p = POS[qid][sp.label]; if (p) { sp.at = p; delete sp.dx; delete sp.dy; } } })();

  /* ---------- 5. 神社收容版 ---------- */
  let RM = null, RT = null; const RFBOX = [[84, 772, 470, 826], [1322, 360, 1472, 440], [1140, 740, 1286, 800]];
  const refugeNow = () => { const H = G.HW; if (!H || !H.phase) return false; const p = H.phase(); return (p === 'sealed' || p === 'w6' || p === 'base' || p === 'battle') && !!(Q() && Q().isDone && Q().isDone('hw1')); };
  const maskSet = on => { const M = G.WALK && G.WALK.M, d = SC.def; if (!M || !d || SC.id !== 'hub_shrine') return; if (on && !RM && M.hub_shrine) { const a = M.hub_shrine; RM = Object.assign({}, a, { m: a.m.slice() }); for (const [x0, y0, x1, y1] of RFBOX) for (let j = y0 / a.s | 0; j <= (y1 / a.s | 0); j++) for (let i = x0 / a.s | 0; i <= (x1 / a.s | 0); i++) RM.m[j * a.w + i] = 0; RM.d = G.WALK.dist(RM.m, a.w, a.h); }
    const k = on ? RM : M.hub_shrine; if (k) d.mask = k; };   /* 收容版：帳篷、傷患區、鍋灶不可走 */
  /* r3.863.0：不再換成另一張底圖（那張的房子是畫死的）：用白天拆好的神社，天色調暗，帳篷用現有的物件圖擺（build），鍋灶、傷患在 157 CAMP */
  const LMP = () => SC.id !== 'hub_shrine' ? [] : [[1246, 788, 120], [1384, 392, 95], [184, 812, 90], [392, 812, 90], [559, 772, 75], [1050, 772, 75], [838, 340, 120]].map(([x, y, r]) => ({ x, y, r, h: 0.8, a: 0.5, c: '255,176,92' }));   /* 鍋灶、棚子、帳篷、石燈籠、本殿的燈 */
  function tone(on) { const MF = G.MAPFX; if (!MF || !MF.TAB) return; if (on && !RT) { RT = MF.TAB.hub_shrine; MF.TAB.hub_shrine = 'mote|0.14|night2|none|stone|'; MF.lamps = LMP; } else if (!on && RT) { MF.TAB.hub_shrine = RT; RT = null; if (MF.lamps === LMP) MF.lamps = null; } else return; if (G.AMBX) G.AMBX.sid = null; }
  function refuge() { const on = refugeNow(); tone(on); maskSet(false); if (SC.id === 'hub_shrine' && on) maskSet(true); }

  /* ---------- 6. 阿澄、阿吉 ---------- */
  const NPCS = [
    { u: 'n_sumi', map: 'W_R05_01', name: '阿澄', pid: 'sumi', at: () => { const d = SC.def || {}, c = (d.nodes || {}).center || [836, 700]; return [c[0] + 470, c[1]]; }, when: () => true }   /* 住在炭里大街 */,
    { u: 'n_porter_akichi', map: 'hub_city', name: '阿吉', pid: 'akichi', at: () => [1500, 830], when: () => !!(st('c7_m2') && (st('c7_m2').done || ((c7() && (c7().s.got || 0) & 1)))) } ];
  function npcs() { const A = G.AMB; if (!A || !A.add) return; for (const p of NPCS) { if (SC.id !== p.map || !p.when() || A.list.some(n => n._ma2 === p.u)) continue; const xy = p.at();
      A.add(p.u, xy[0], xy[1], { name: p.name, hold: 1, _ma2: p.u }).then(n => { if (n) n.face = -1; }).catch(() => {}); } }
  if (G.NPCD && G.NPCD.UNIT) { G.NPCD.UNIT.n_sumi = G.NPCD.UNIT.n_sumi || ['阿澄', 'woman']; G.NPCD.UNIT.n_porter_akichi = G.NPCD.UNIT.n_porter_akichi || ['阿吉', 'porter']; }
  /* ---------- 7. r3.276.2：物件效果（圖上不畫，程式加） ----------
   * 殘頁：暗紫光＋浮動；測量樁：布條擺動（整根輕晃）；燈籠：暖光；紙人灰燼：火星；熊靈 55%＋淡藍光＋雪花；身影 60%＋黑煙；
   * 真鳥居：右下月影；假鳥居（137 的 obj_torii_small_b，在 W_R03_07 換成新圖）：橫樑淡藍狐火。 */
  const FX = { obj_doma_page: { float: 1, glow: '150,90,220', orb: 1 }, obj_survey_stake: { sway: 1 }, obj_banquet_lantern: { lamp: 0.76 }, obj_fest_lantern: { lamp: 0.84 },
    obj_paper_doll_ash: { ember: 1 }, obj_bear_spirit: { a: 0.55, glow: '160,210,255', snow: 1 }, obj_sword_shadow: { a: 0.6, smoke: 1 }, obj_torii_true: { moon: 1 }, obj_torii_fake: { fox: 1 } };
  const SIL = {}; function sil(i, k) { if (SIL[k]) return SIL[k]; const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.drawImage(i, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#0a0c18'; x.fillRect(0, 0, c.width, c.height); return SIL[k] = c; }
  const glowAt = (c, x, y, r, rgb, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); };
  function drawFx(n, k, o) { const i = img(k); if (!i) return; const c = G.ctx, s = HH() * Sd(n.y) / 256, w = i.naturalWidth * s, h = i.naturalHeight * s, t = G.t || 0, fade = Math.min(1, (n.t || 0) / 15);
    let x = n.x, y = n.y; const fl = o.float ? (6 + Math.sin(t / 22) * 4) * Sd(n.y) : 0;
    c.save();
    n._top = y - fl - h - (o.orb ? HH() * Sd(y) * 0.5 : 0); n._otop = 1;   /* r3.409.0：不畫影子；名牌貼著物件頂端（殘頁在光球上方） */
    if (o.moon) { c.globalAlpha = 0.26 * fade; c.translate(x, y); c.transform(1, 0, -1.1, -0.32, 0, 0); c.drawImage(sil(i, k), -w / 2, -h, w, h); c.setTransform(1, 0, 0, 1, 0, 0); c.restore(); c.save(); x = n.x; }   /* 月影往右下斜倒 */
    if (o.glow) { c.globalCompositeOperation = 'lighter'; glowAt(c, x, y - fl - h * 0.5, Math.max(w, h) * 0.75, o.glow, (o.a ? 0.18 : 0.32) * fade * (0.85 + 0.15 * Math.sin(t / 18))); c.globalCompositeOperation = 'source-over'; }
    c.globalAlpha = (o.a || 1) * fade;
    if (o.sway) { c.translate(x, y); c.transform(1, 0, Math.sin(t / 26) * 0.025, 1, 0, 0); c.drawImage(i, -w / 2, -h, w, h); c.setTransform(1, 0, 0, 1, 0, 0); }
    else c.drawImage(i, x - w / 2, y - fl - h, w, h);
    c.globalAlpha = fade;
    if (o.lamp) { c.globalCompositeOperation = 'lighter'; glowAt(c, x, y - h * o.lamp, HH() * Sd(y) * 0.9, '255,190,110', 0.42 * (0.9 + 0.1 * Math.sin(t / 9))); c.globalCompositeOperation = 'source-over'; }
    if (o.fox) { c.globalCompositeOperation = 'lighter'; for (let q = 0; q < 6; q++) { const px = x - w * 0.4 + (q + 0.5) * w * 0.8 / 6 + Math.sin(t / 13 + q) * 3, py = y - h * 0.97 - Math.abs(Math.sin(t / 17 + q * 1.7)) * h * 0.05; glowAt(c, px, py, h * 0.05, '140,210,255', 0.55); } c.globalCompositeOperation = 'source-over'; }
    if (o.ember) { c.globalCompositeOperation = 'lighter'; for (let q = 0; q < 4; q++) { const u = ((t / 40 + q * 0.27) % 1), px = x + Math.sin(q * 2.3 + t / 30) * w * 0.3, py = y - h * 0.3 - u * h * 0.9; glowAt(c, px, py, 3 * Sd(y), '255,140,40', 0.9 * (1 - u)); } c.globalCompositeOperation = 'source-over'; }
    if (o.snow) { for (let q = 0; q < 7; q++) { const u = ((t / 160 + q / 7) % 1), px = x + Math.sin(q * 1.9) * w * 0.55 + Math.sin(t / 40 + q) * 6, py = y - h * 1.05 + u * h; c.fillStyle = `rgba(255,255,255,${0.8 * Math.sin(u * Math.PI)})`; c.beginPath(); c.arc(px, py, 1.8 * Sd(y), 0, 6.283); c.fill(); } }
    if (o.orb) {   /* r3.408.0：殘頁上方的紫色光球（暗地上也找得到），主角靠近時變亮 */
      const dd = Math.hypot(G.H.x - x, G.H.y - y), near = Math.max(0, Math.min(1, 1 - (dd - HH() * 1.2) / (HH() * 3))), bob = Math.sin(t / 25) * 5 * Sd(y), ox = x, oy = y - fl - h - HH() * Sd(y) * 0.35 + bob, r0 = HH() * Sd(y) * (0.11 + 0.03 * near), pul = 0.85 + 0.15 * Math.sin(t / 11);
      c.globalCompositeOperation = 'lighter'; glowAt(c, ox, oy, r0 * 5.5, '150,90,230', (0.22 + 0.3 * near) * pul * fade); glowAt(c, ox, oy, r0 * 2.2, '190,140,255', (0.5 + 0.35 * near) * pul * fade); glowAt(c, ox, oy, r0, '245,230,255', 0.95 * fade);
      for (let q = 0; q < 4; q++) { const a = t / 30 + q * 1.57, px = ox + Math.cos(a) * r0 * 2.6, py = oy + Math.sin(a) * r0 * 1.1; glowAt(c, px, py, r0 * 0.45, '200,160,255', 0.6 * fade); }
      c.globalCompositeOperation = 'source-over'; }
    if (o.smoke) { for (let q = 0; q < 6; q++) { const u = ((t / 90 + q / 6) % 1), px = x + Math.sin(q * 2.1) * w * 0.35, py = y - h * (0.15 + u * 0.9); c.fillStyle = `rgba(20,18,24,${0.28 * Math.sin(u * Math.PI)})`; c.beginPath(); c.arc(px, py, (6 + u * 12) * Sd(y), 0, 6.283); c.fill(); } }
    c.restore(); }
  const dN3 = G.drawNpc; G.drawNpc = function (n) { if (!n || !n.objd || n.objd.slice(0, 4) !== 'img:') return dN3.apply(this, arguments);
    let k = n.objd.slice(4); if (k === 'obj_torii_small_b' && SC.id === 'W_R03_07') k = 'obj_torii_fake'; const o = FX[k];
    if (!o) return dN3.apply(this, arguments); n.t = (n.t || 0) + 1; const L = n.m && n.m.label, lf = L && LIFT[L] ? LIFT[L] * HH() * Sd(n.y) : 0;
    if (lf) { G.ctx.save(); G.ctx.translate(0, -lf); } try { drawFx(n, k, o); } finally { if (lf) { G.ctx.restore(); n._top -= lf; } } };
  /* 避難期間砂狐也搬到神社（勾玉研究不中斷） */
  (function hkA() { const A = G.AMB; if (!A || !A.enter || !G.NPCD || !G.NPCD.CAST) return setTimeout(hkA, 80); const e0 = A.enter;
    A.enter = function (id) { try { if (id === 'hub_shrine' && SC.id === id) maskSet(refugeNow()); } catch (e) {} const C = G.NPCD.CAST, keep = C[id]; if (id !== 'hub_shrine' || !refugeNow() || !keep) return e0.apply(this, arguments);
      if (G.PLACE && G.PLACE.hub_shrine && G.PLACE.hub_shrine.shops && !G.PLACE.hub_shrine.shops.curio_city) G.PLACE.hub_shrine.shops.curio_city = [1180, 700];
      C[id] = Object.assign({}, keep, { s: (keep.s || []).concat([['n_sagitsune', 'curio_city']]) }); try { return e0.apply(this, arguments); } finally { C[id] = keep; } }; })();
  /* r3.278.0：A05／A11 互動對象分開站——會走動的路人／委託人離店家、互動點、彼此太近時往外讓開（每 6 格一次，最多 2px） */
  (function hkSep() { if (!G.NPCLIFE || !G.NPCLIFE.step || !G.AMB) return setTimeout(hkSep, 80); const l0 = G.NPCLIFE.step; let t = 0;
    G.NPCLIFE.step = function () { const r = l0.apply(this, arguments); if (++t % 3 || G.mode !== 'play') return r;
      try { const A = G.AMB.list.filter(n => !n.an && !n.fly && n.alpha > 0.3), marks = (G.HUB && G.HUB.marks || []).filter(m => m.x > -999 && !m.hide), fixed = A.filter(n => n.shop || n.hold).map(n => [n.x, n.y, n]).concat(marks.map(m => [m.x, m.y, m]));
        for (const n of A) { if (n.shop || n.hold || n.follow || n.tk) continue; const R2 = 2 * 44 * SC.depth(n.y);
          for (const [x, y, o] of fixed.concat(A.filter(q => q !== n && !q.shop && !q.hold).map(q => [q.x, q.y, q]))) { if (o === n || o.n === n) continue; const dx = n.x - x, dy = (n.y - y) * 1.6, d = Math.hypot(dx, dy); if (d >= R2 || d < 0.01) continue;
            const k = Math.min(3, R2 - d), nx = n.x + dx / d * k, ny = n.y + dy / d * k / 1.6; if (SC.walkable(nx, ny)) { n.x = nx; n.y = ny; } } } } catch (e) {} return r; }; })();
  G.MAPART = { build, refuge, refugeNow, npcs, POS, tk: () => tk };
})();
