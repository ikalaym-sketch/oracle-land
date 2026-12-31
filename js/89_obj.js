/* ==========================================================================
 * 神諭之地 — 89_obj.js
 * 版本    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 場景物件：可打破的物件、雜物、調查點
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            880　89_obj
 *            890　90_fix
 *           1320　137_props
 *           1740　189_mapart
 * ========================================================================== */

/* ■ 89_obj
 *           1. 氣紋（G.AURA）：ChatGPT 交付的手繪精英氣焰（背焰一張＋前流兩縷），6 色（朱紅／金赭／青翠／蒼藍／藤紫／月白）。
 *              開機把底材依亮度上色一次（每色一張快取），之後逐格只 drawImage。原型模組改寫成遊戲內版本（不用 ES module）。
 *           2. 精英：所有模式的精英敵人（e.elite：任務精英、副本／事件精英、無間全精英）畫氣紋＋頭上冠標；章節頭目、小頭目不畫。
 *              顏色依精英種類：任務／事件金赭、無間藤紫、其他朱紅。
 *           3. 爆氣（88_rune）：主角背後畫氣紋（怒氣爆發朱紅、鬥氣金赭）。
 *           4. 調查物件：任務「調查／收集」點依標籤擺上第二代物件圖（x2_obj，30 種），收集後跟著標記一起消失。
 * 依賴    : 12_anim、86_fx2（VX.draw2／x2）、03_actors（drawOni／drawHero／drawNpc）、53_quest（Q.marks）、52_hub（HUB.marks）。
 */
G.MOD(880, '89_obj', (function () {
  'use strict';
  const ctx = G.ctx, SC = G.SC, H = G.H, HH = G.FN.hh, S = G.FN.depth, VX = G.VX;
  /* ======================= 1. 氣紋 ======================= */
  const PAL = { crimson: '#c34d42', gold: '#d0a04d', emerald: '#54aa7d', azure: '#5a99c5', violet: '#a478c7', ivory: '#d9d4bf' };
  const AU = G.AURA = { ok: false, back: {}, wisp: {}, mark: {} };
  function tint(img, col) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const p = g.getImageData(0, 0, c.width, c.height), d = p.data, r = parseInt(col.slice(1, 3), 16) / 255, gg = parseInt(col.slice(3, 5), 16) / 255, b = parseInt(col.slice(5, 7), 16) / 255;
    for (let i = 0; i < d.length; i += 4) { const L = d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722; d[i] = Math.min(255, L * r * 1.25); d[i + 1] = Math.min(255, L * gg * 1.25); d[i + 2] = Math.min(255, L * b * 1.25); }
    g.putImageData(p, 0, 0); return c; }
  function marker(col) { const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d'); g.lineWidth = 2; g.strokeStyle = '#241c1a'; g.fillStyle = col;
    g.beginPath(); g.moveTo(5, 16); g.lineTo(3, 7); g.lineTo(9, 11); g.lineTo(12, 4); g.lineTo(15, 11); g.lineTo(21, 7); g.lineTo(19, 16); g.closePath(); g.fill(); g.stroke(); return c; }
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  Promise.all([load('a/p/aura_back.webp?v=' + G.VER), load('a/p/aura_wisp.webp?v=' + G.VER)]).then(([bk, ws]) => { for (const k in PAL) { AU.back[k] = tint(bk, PAL[k]); AU.wisp[k] = tint(ws, PAL[k]); AU.mark[k] = marker(PAL[k]); } AU.ok = true; }, e => console.warn('aura', e));
  /* x＝腳底中心、y＝腳底；w／h＝角色身形；a＝透明度；front＝順便畫前流 */
  /* r3.237.0：手繪氣焰（圖集 x2_st：身後實心火焰團＋身前火焰紗，8 格循環，依顏色染色）；還沒載好時用原本的兩道煙 */
  const RGB = h => [1, 3, 5].map(i => parseInt(PAL[h].slice(i, i + 2), 16)).join(','), ST = 'x2_st', aOK = () => G.AFX && G.AFX.ok(ST, 'aura_b') && G.AFX.ok(ST, 'aura_f');
  const aFr = (lay, c, x, y, h, pal, a) => { const fi = Math.floor((G.t + x * 0.37) / 4) % 8; return G.AFX.fr(ST, lay, fi, x, y + h * 0.04, { size: h * (lay === 'aura_b' ? 1.32 : 1.22), by: 'h', anc: 'b', a, tint: RGB(PAL[pal] ? pal : 'crimson'), add: lay === 'aura_f' }); };
  AU.back1 = (c, x, y, w, h, pal, a) => { if (!AU.ok) return; if (aOK() && aFr('aura_b', c, x, y, h, pal, Math.min(1, a * 0.62))) return; const t = G.t / 60, cyc = Math.sin(t * 0.9 * 6.283 + x * 0.01), sc = 1 + cyc * 0.025, W = w * 1.42 * sc, Hh = h * 1.17 * sc;
    c.save(); c.globalAlpha *= Math.max(0, Math.min(1, a * 0.58 * (1 + cyc * 0.08))); c.drawImage(AU.back[pal] || AU.back.crimson, x - W / 2, y + h * 0.025 - Hh, W, Hh); c.restore(); };
  AU.front1 = (c, x, y, w, h, pal, a) => { if (!AU.ok) return; if (aOK() && aFr('aura_f', c, x, y, h, pal, Math.min(1, a * 0.55))) return; const t = G.t / 60, ww = w * 0.2, wh = h * 0.4, img = AU.wisp[pal] || AU.wisp.crimson;
    c.save(); for (let i = 0; i < 2; i++) { const ph = (t * 0.58 + i * 0.49 + x * 0.003) % 1, side = i % 2 ? 1 : -1, px = x + w * side * (0.28 + Math.sin(ph * Math.PI) * 0.06), py = y - h * (0.08 + ph * 0.45) - wh;
      c.globalAlpha = Math.max(0, Math.min(1, a * 0.27 * Math.sin(ph * Math.PI))); c.drawImage(img, px - ww / 2, py, ww, wh); } c.restore(); };
  AU.draw = (c, x, y, w, h, pal, a, front) => { AU.back1(c, x, y, w, h, pal, a); if (front) AU.front1(c, x, y, w, h, pal, a); };
  /* ======================= 2. 精英 ======================= */
  const palOf = e => e._pal || (e._pal = /無間|精英/.test(e.elite) && G.GDIFF && G.GDIFF.i && G.GDIFF.i() >= 4 ? 'violet' : e.qid || e.ev ? 'gold' : 'crimson');
  const size = e => { const h = HH() * (e.ratio || 1) * S(e.y) * 1.05; return [h * 0.8, h]; };
  const dO = G.drawOni; G.drawOni = function (e) { const el = e && e.elite && !e.bb && !e.boss && !e.noAura && e.st !== 'dead';   /* r3.745.0：noAura＝不畫精英氣焰（行列一反木綿：布身被火焰團蓋住） */ if (!el || !AU.ok) return dO.apply(this, arguments);
    const [w, h] = size(e), a = Math.min(1, (e.alpha === undefined ? 1 : e.alpha)) * Math.min(1, (e.t || 30) / 18), pal = palOf(e), y = e.y - (e.lift || 0);
    const f0 = ctx.filter; ctx.filter = 'none'; AU.back1(ctx, e.x, y, w, h, pal, a); ctx.filter = f0; const r = dO.apply(this, arguments); ctx.filter = 'none'; AU.front1(ctx, e.x, y, w, h, pal, a); ctx.filter = f0;   /* r3.635.0：氣焰不吃外層濾鏡（冰霜變色） */
    return r; };   // r3.104.1：頭上冠標拿掉（精英改看下方血條與詞綴）
  /* ======================= 3. 主角爆氣 ======================= */
  const dH = G.drawHero; G.drawHero = function () { const Q = G.QIB; if (Q && Q.on() && AU.ok) { const h = HH() * S(H.y) * 1.1; AU.back1(ctx, H.x, H.y, h * 0.75, h, Q.big ? 'crimson' : 'gold', 1); }
    const r = dH.apply(this, arguments); if (Q && Q.on() && AU.ok) { const h = HH() * S(H.y) * 1.1; AU.front1(ctx, H.x, H.y, h * 0.75, h, Q.big ? 'crimson' : 'gold', 1); } return r; };
  if (G.QIB) G.QIB.draw = () => {};
  /* ======================= 4. 調查物件 ======================= */
  /* r3.90.0：補對應（委託公告板採集、探索區調查點、各章「找線索」支線）；「pr:包:名」＝用場景物件包（pr_*）的圖 */
  /* r3.92.0：Gemini 補圖（a/p/objs/*.webp，主角身高＝256px） */
  /* r3.658.0：第五批調查點物件（O14～O27、重出 R1～R5）；第三欄＝只在符合的地圖用 */
  const OBJ5 = [[/^神池的石台$/, 'img:obj_god_pool_stand'], [/崖壁上的刻痕/, 'img:obj_cliff_carving'], [/梅乃婆婆的帳篷/, 'img:obj_tent_umeno'], [/文也的帳冊/, 'img:obj_ledger_desk'],
    [/架瞭望竿/, 'img:obj_rb_watchpole'], [/^掛燈籠$/, 'img:obj_rb_lanterns'], [/^大樑$/, 'img:obj_rb_beam'], [/^清淤$/, 'img:obj_rb_mud'], [/種樹苗/, 'img:obj_rb_sapling'], [/貼護宅符/, 'img:obj_rb_talisman_post'],
    [/最高的鷹架/, 'img:obj_rb_scaffold'], [/柚吉家的牆角/, 'img:obj_rb_wall_corner'], [/河邊的舊石/, 'img:obj_old_river_stone'], [/^靈脈點$/, 'img:obj_leyline_node'], [/倒下的路標/, 'img:obj_signpost_fallen'],
    [/^小祠$/, 'img:obj_hokora_ts'], [/^(沙灘中央的巨石|金色的光陣)$/, () => { const f = G.SAVE.data.flags || {}; return 'img:obj_isle_boulder_' + (f.ol_gate ? 'open' : (f.ol_stone || 0) >= 12 ? 'lit' : 'idle'); }], [/廢墟裡的日記/, 'img:obj_vp_diary'], [/獵人小屋的殘骸/, 'img:obj_hunter_cabin_wall'], [/回音石/, 'img:obj_echo_stone'],
    [/溪邊/, 'img:obj_indoor_water_jar', () => /紡織大廳/.test(((G.D.scenes || {})[G.SC.id] || {}).name || '')], [/蛛網下|粗蛛絲/, 'img:obj_silk_thread'], [/鳥居（[一二三]）/, 'img:obj_torii_foot_charm']];
  const OBJ3 = [[/鳥居（[一二三]）|^鳥居旁$/, 'img:obj_torii_small_a'], [/月下鳥居/, 'img:obj_torii_broken'], [/稻草人/, 'img:obj_scarecrow'], [/水車旁/, 'img:obj_waterwheel_small'],
    [/舞台下/, 'img:obj_stage_edge'], [/雷脈閥/, 'img:obj_thunder_valve_off'], [/斷掉的刀/, 'img:obj_broken_katana'], [/^燈籠下$/, 'img:obj_lantern_pole_off'], [/^燈籠$/, 'img:obj_festival_lanterns'],
    [/宿場門口/, 'img:obj_post_gate_sign'], [/^草叢$/, 'img:obj_bush'], [/^探索・/, 'img:obj_explore_sign']];
  const OBJ2 = [[/^探索・/, 'pr:pr_ev:sign_village_idle'], [/草藥/, 'obj_herb_pack'], [/妖氣結晶/, 'obj_thunder_stone'], [/遺失的貨物|倒塌的貨箱|遺落的包袱/, 'pr:pr_ev:lost_parcel_static'], [/足跡/, 'obj_footprints'],
    [/燒焦的告示/, 'obj_paper_pile'], [/被翻過的米缸|井邊/, 'obj_bucket'], [/符紙/, 'obj_talisman_black'], [/餘燼/, 'obj_ash_trough'], [/灶房後/, 'obj_ash_trough_b'],
    [/河邊石頭|回音石|溪邊/, 'obj_bluestone'], [/小橋下|吊橋邊|棧道口/, 'obj_rope_post'], [/稻架下|蘆葦叢/, 'obj_lumber_b'], [/田埂|礁石間|牆角石縫/, 'obj_stone_shard_b'], [/雷石堆/, 'obj_thunder_stone'],
    [/坑道口/, 'obj_crate_fallen'], [/晾衣竿下/, 'obj_veil'], [/崖邊石碑/, 'obj_stone_shard'], [/倒塌的茶屋/, 'obj_shed_collapsed'], [/蛛網下|粗蛛絲/, 'obj_silk_thread'],
    [/船骸旁/, 'obj_sea_chest'], [/壓壞的車輪/, 'pr:pr_ev:broken_wheel_static'], [/竹林口/, 'obj_bamboo_dry'], [/倒下的籬笆/, 'pr:pr_nav:break_village_bamboo_fence_broken'],
    [/布行街|染坊後院/, 'pr:pr_deco:goods_cloth_static'], [/河邊晒場/, 'pr:pr_deco:rolled_mat_static'], [/驛站馬廄/, 'pr:pr_deco:feed_bowl_static'],
    [/枯樹下/, 'pr:pr_volcano:break_volcano_dead_wood_intact'], [/冥燈旁/, 'pr:pr_izumo:break_izumo_stone_lantern_intact'], [/杉並木下/, 'obj_lumber']];
  const OBJ = [[/枯竹/, 'obj_bamboo_dry'], [/青石/, 'obj_bluestone'], [/退熱草|安神香/, 'obj_herb_pack'], [/止血藤/, 'obj_herb_pack_b'], [/斷橋/, 'obj_rope_post'], [/黑符/, 'obj_talisman_black'],
    [/古箱/, 'obj_old_chest'], [/田土|稻草堆|水溝/, 'obj_stone_shard_b'], [/茶杯/, 'obj_teacup'], [/喜帕/, 'obj_veil'], [/腳印/, 'obj_footprints'], [/倒塌的棚子/, 'obj_shed_collapsed'], [/木箱/, 'obj_crate_fallen'],
    [/燒焦的門/, 'obj_door_burnt'], [/水桶/, 'obj_bucket'], [/雷紋石/, 'obj_thunder_stone'], [/白羽/, 'obj_feather_white'], [/鐵料/, 'obj_iron_ore'], [/鬼鐵/, 'obj_iron_ore_b'], [/冥火的灰/, 'obj_ash_trough'], [/爐灰/, 'obj_ash_trough_b'],
    [/「天」之架/, 'obj_shelf_sign_ten'], [/「地」之架/, 'obj_shelf_sign_chi'], [/「人」之架/, 'obj_shelf_sign_jin'], [/書庫屋簷/, 'obj_crane_nest'], [/黑紙堆/, 'obj_paper_pile'], [/補給棚/, 'obj_crate_fallen'],
    [/短籤/, 'obj_tanzaku'], [/書頁/, 'obj_book_page'], [/密信/, 'obj_letter_secret'], [/^木材$/, 'obj_lumber'], [/^稻草$/, 'obj_lumber_b'], [/芒草絲|封印絲/, 'obj_silk_thread'],
    [/早潮/, 'obj_tide_pillar_dawn'], [/午潮/, 'obj_tide_pillar_noon'], [/夜潮/, 'obj_tide_pillar_night'], [/水軍的寶箱/, 'obj_sea_chest'], [/封印石/, 'obj_stone_shard'], [/匣子/, 'obj_relic_box'], [/鈴(?!緒)/, 'obj_bell_small']];
  /* r3.843.0：調查點專用圖（O42～O122，每個調查點畫的就是名稱說的東西、大小照真人比例） */
  const OBJ6 = [
    [/^枯竹$/, 'dry_bamboo'], [/^退熱草$/, 'herb_fever'], [/^止血藤$/, 'herb_vine'], [/^安神香$/, 'incense_box'], [/掉落的黑符|^黑紙$|符紙/, 'black_talismans'], [/鳥居上的紙鶴|^廊橋$/, 'black_crane_rope'], [/白色的紙鶴/, 'crane_on_branch'],
    [/黑紙堆/, 'black_paper_heap'], [/門檻下/, 'threshold_page'], [/密信/, 'secret_letter'], [/燒了一半的帳冊/, 'burnt_ledger'], [/半張單據/, 'torn_receipt'], [/燒焦的告示/, 'burnt_notice'], [/^鎮釘$/, 'seal_nail'], [/斷掉的封繩/, 'broken_shimenawa'],
    [/^封符$/, 'seal_slips'], [/冥火的灰/, 'ghostfire_ash'], [/斷掉的封印絲/, 'seal_silk_cut'], [/牆角石縫/, 'wet_crack_silk'], [/芒草絲/, 'pampas_silk'], [/雷石堆/, 'thunder_cairn'], [/雷紋石/, 'thunder_rock'], [/^水溝$/, 'seal_fragment'],
    [/匣子/, 'buried_box'], [/車輪痕|^車痕$/, 'wheel_tracks'], [/酒桶後面|地上的拖痕/, 'drag_marks'], [/^雨廊下$/, 'prints_oni_child'], [/^腳印$/, 'prints_straw'], [/灰堆|餘燼/, 'burnt_pile'], [/^爐灰$|灶房後/, 'furnace_ash'],
    [/^黑灰$/, 'black_ash'], [/麻繩堆|^繩索$/, 'rope_pile'], [/米缸/, 'rice_jar_tipped'], [/^鎬頭$/, 'miner_tools'], [/平八的行李/, 'travel_bundle'], [/鐵料/, 'iron_heap'], [/鬼鐵/, 'oni_iron'], [/^木材$/, 'lumber_stack'],
    [/碼頭的木箱|路障後面的木箱|補給棚的貨/, 'dock_crate'], [/水軍的寶箱/, 'navy_chest'], [/井邊/, 'stone_well'], [/石頭後面/, 'mossy_boulder'], [/翻過的田土/, 'dug_soil'], [/稻草堆|^稻草$/, 'straw_heap'], [/稻架下/, 'rice_rack'], [/蘆葦叢/, 'flat_reeds'],
    [/礁石間/, 'tide_rocks'], [/杉並木下/, 'cedar_root_tag'], [/石壁後的水聲/, 'waterfall_rock'], [/水簾後的洞口/, 'waterfall_rock_open'], [/水桶後/, 'ore_cart_tipped'], [/空籠子|最裡面的舊籠/, 'old_cage'], [/新籠與新木牌/, 'new_cage'], [/石壁上的舊木牌/, 'old_name_tags'], [/^田埂$/, 'fox_cub_bell'],
    [/晾衣竿下/, 'peddler_basket'], [/染坊後院/, 'dye_vat'], [/河邊晒場/, 'indigo_basket'], [/^布行街$/, 'indigo_seeds'], [/小橋下/, 'bridge_pier_dish'], [/^坑道口$/, 'mine_post_cloth'], [/吊橋邊/, 'ropebridge_post'], [/棧道口/, 'plank_rail'],
    [/倒塌的茶屋/, 'collapsed_teahouse'], [/驛站馬廄/, 'hay_manger'], [/船骸旁/, 'mast_mask'], [/月下小社/, 'charm_table'], [/立約殿前/, 'charm_cloth'], [/城東的廢屋/, 'kitten_cabinet'], [/短籤/, 'tanabata_bamboo'], [/「天」之架/, 'shelf_heaven'],
    [/「人」之架/, 'shelf_human'], [/發光的紙片/, 'glow_paper']];
  const objOf = l => { if (/^碎裂的封印石$/.test(l || '')) return null;   /* r3.842.0：後山的大封印石本來就畫在那裡（182_hill），不再另外擺小石片 */ const x = G.OBJX && G.OBJX(l || ''); if (x) return x; for (const [re, n] of OBJ6) if (re.test(l || '')) return 'img:obj_' + n; for (const [re, n, ok] of OBJ5) if (re.test(l || '') && (!ok || ok())) return typeof n === 'function' ? n() : n;   /* r3.659.0：巨石依神石／光陣換圖 */ for (const [re, n] of OBJ3) if (re.test(l || '')) return n; for (const [re, n] of OBJ2) if (re.test(l || '')) return n; for (const [re, n] of OBJ) if (re.test(l || '')) return n; return null; };
  G.OBJOF = objOf;
  G.OBJIMG = (n, k) => { const o = n.objd; n.objd = 'img:' + k; n.t = (n.t || 0) + 1; try { drawImg(n); } finally { n.objd = o; } };   /* r3.658.0：給祈願石換外傳樣式用 */   /* r3.395.0：給物件盤點用（調查點 → 物件圖） */
  let OL = [], tk = 0;
  /* r3.56.0：調查物件不擋在路中間——往最近的路邊（上或下）移，離邊界 34px；只移一次（m._rs） */
  function roadside(m) { if (m._rs) return; m._rs = 1; const W = (x, y) => SC.walkable(x, y); if (!W(m.x, m.y)) return; let best = null;
    for (const dir of [-1, 1]) { let k = 0; while (k < 200 && W(m.x, m.y + dir * (k + 10))) k += 10; if (k >= 200) continue; if (!best || k < best.k) best = { k, dir }; }
    if (!best || best.k < 50) return; const ny = m.y + best.dir * Math.max(0, best.k - 34); m.y = ny; if (m.n === undefined) {} }
  function sync() { const marks = (G.QST && G.QST.marks || []).concat(G.HUB && G.HUB.marks || [], G.CH1LOOK ? G.CH1LOOK() : []), want = [];   /* r3.395.0：含第一章調查點 */
    for (const m of marks) { const tk2 = m.kind === 'talk'; if ((m.kind !== 'look' && !tk2) || !(m.x > -999) || m.hide) continue; const n = m.objk !== undefined ? m.objk : objOf(m.label); if (!n || (tk2 && n !== 'img:obj_bush')) continue; m._obj = 1; if (!tk2 && !/:door_/.test(n)) roadside(m);   /* r3.109.0：封印門留在原位 */ if (!want.some(o => o.m === m)) want.push({ m, n }); }
    /* r3.104.2：標記每秒會被重建（98 探索入口等），用 id（沒有 id 用名稱＋位置）配對同一個物件，不重新淡入＝不再一直閃 */
    const key = m => m.id || (m.label + '@' + Math.round(m.x / 20) + ',' + Math.round(m.y / 20)), same = (o, w) => o.m === w.m || (o.k === key(w.m) && o.objd === w.n);
    for (const o of OL) { const w = want.find(q => same(o, q)); if (w) { o.m = w.m; o.gone = 0; if (o.objd !== w.n) { o.objd = w.n; o.t = 0; } } else o.gone = 1; }
    for (const w of want) if (!OL.some(o => same(o, w))) { const o = { objd: w.n, m: w.m, k: key(w.m), x: w.m.x, y: w.m.y + 2, name: '', t: 0 }; OL.push(o); }
    const gone = OL.filter(o => o.gone); OL = OL.filter(o => !o.gone); if (gone.length) { G.NPC = G.NPC.filter(n => !gone.includes(n)); if (G.OBJGONE) for (const o of gone) try { G.OBJGONE(o); } catch (e) {} }
    for (const o of OL) { o.x = o.m.x; o.y = o.m.y + 2; if (!G.NPC.includes(o)) G.NPC.push(o); } }
  /* r3.90.0：場景物件包（pr_*）的圖：高度約 0.42 個主角、底部對齊地面 */
  const PRH = 0.42, prLoad = {}, PRK = { sign_village_idle: 0.8, break_izumo_stone_lantern_intact: 0.7, break_volcano_dead_wood_intact: 0.6, break_village_bamboo_fence_broken: 0.45 };
  function drawPr(n) { const [, pk, nm2] = n.objd.split(':'), U = G.ANIM.get(pk); if (!U) { if (!prLoad[pk]) { prLoad[pk] = 1; try { const q = G.ANIM.load(pk); if (q && q.catch) q.catch(() => { prLoad[pk] = 0; }); } catch (x) { prLoad[pk] = 0; } } return; }
    const r = (U.act && U.act[nm2]) || (U.fx && U.fx[nm2]); if (!r) return; const f = r.f[0], s = S(n.y), sc = HH() * s * (PRK[nm2] || (/^door_/.test(nm2) ? 1.3 : /^sign_/.test(nm2) ? 0.85 : PRH)) / f[3];
    n._top = n.y - f[3] * sc; n._otop = 1;   /* r3.409.0：不畫地面影子；名牌貼著物件頂端 */
    G.ANIM.draw(U, f, n.x, n.y, sc, false, Math.min(1, n.t / 15)); }
  const IMGS = {};
  function drawImg(n) { const k = n.objd.slice(4); let im = IMGS[k]; if (!im) { im = IMGS[k] = new Image(); im._try = (im._try || 0) + 1; im.onerror = () => { const t = im._try; if (t < 4) setTimeout(() => { if (IMGS[k] === im) { delete IMGS[k]; IMGS['_t' + k] = t; } }, 1500 * t); }; im.src = 'a/p/objs/' + k + '.webp?v=' + G.VER + (IMGS['_t' + k] ? '&r=' + IMGS['_t' + k] : ''); if (IMGS['_t' + k]) im._try = IMGS['_t' + k] + 1; }   /* r3.266.0：第一次載入失敗會隔一下重試（最多 3 次），原本失敗後永遠空白 */
    if (!im.complete || !im.naturalWidth) { if (n.objd && /hearth|stove|灶/.test(k)) { ctx.save(); ctx.fillStyle = 'rgba(60,44,34,.85)'; const s = HH() * S(n.y) * 0.5; G.rr(n.x - s * 0.6, n.y - s, s * 1.2, s, 4); ctx.fill(); ctx.restore(); } return; }
    const hg = n.m && n.m.hang, sc = HH() * S(n.y) / 256 * (hg ? hg[1] : 1), w = im.naturalWidth * sc, h = im.naturalHeight * sc, up = hg ? hg[0] : 0;   /* r3.843.0：hang＝[離地高度, 大小]，掛在橫木上的東西 */
    ctx.save(); n._top = n.y - h - up; n._otop = 1;   /* r3.409.0：不畫影子 */
    ctx.globalAlpha = Math.min(1, n.t / 15); if (!up && G.GLR && G.GLR.cast === n) G.GLR.foot(im, [0, 0, im.naturalWidth, im.naturalHeight, im.naturalWidth / 2, im.naturalHeight], n.x, n.y, sc, false, n, 0.7 * ctx.globalAlpha);   /* 東西貼著地面的一小圈暗影（219） */ ctx.drawImage(im, n.x - w / 2, n.y - h - up, w, h); ctx.restore(); }
  const dN = G.drawNpc; G.drawNpc = function (n) { if (!n.objd) return dN.apply(this, arguments); if (/^img:/.test(n.objd)) { n.t++; return drawImg(n); } if (/^pr:/.test(n.objd)) { n.t++; return drawPr(n); } if (!VX.draw2) return; n.t++;
    const R = VX.frames2 && VX.frames2(n.objd) ? 1 : 0; if (!R) return; const u = G.ANIM.get('x2_obj'), f = u && u.fx[n.objd] && u.fx[n.objd].f[0], mx = f ? Math.max(f[2], f[3]) / (u.pph || 160) : 0.3, k = Math.max(1, 0.34 / mx);
    if (f) { n._top = n.y - f[3] * k * HH() * S(n.y) / (u.pph || 160); n._otop = 1; }   /* r3.409.0：不畫影子；名牌貼著物件頂端 */
    VX.draw2(ctx, n.objd, 0, n.x, n.y, k, { a: Math.min(1, n.t / 15) });
    };   // r3.104.2：拿掉物件上方一閃一閃的亮點
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); if (++tk % 20 === 0) try { sync(); } catch (e) { console.warn('obj', e); } };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { OL = []; const r = en0(id); try { VX.x2 && VX.x2('x2_obj'); sync(); } catch (e) {} return r; };
}));

/* ■ 90_fix
 *           1. 進圖生怪延後：進圖後 2 秒內若開始劇情對話（任務過場、事件對話），等對話全部結束再過 30 秒才生怪；沒有對話就照常 1.5 秒後生。
 *           2. 妖怪尺寸校正（每種妖怪第一次畫時算一次）：
 *              ・人形妖怪的圖集比例偏小（走路圖腳底到頭頂 < 118 像素：僧兵、山賊、醜女、一目、黃泉兵、產女、鬼兵、山童、餓鬼）→ 以走路圖身高為基準，和主角同高；
 *              ・同一隻的攻擊／受傷／倒地動作身高和走路差太多（>25%）→ 該動作縮放到和走路一致（倒地只縮大的，不放大）。
 * 依賴    : 02_scene（autoSpawn／enter）、03_actors（drawOni、enemyUnit）、05_dialog。
 */
G.MOD(890, '90_fix', (function () {
  'use strict';
  const SC = G.SC;
  /* ---------- 1. 生怪延後 ---------- */
  const P = G.SPAWNQ = { on: false, t: 0, dlg: false };
  const as0 = SC.autoSpawn.bind(SC); let entering = false;
  const en0 = SC.enter; SC.enter = function () { entering = true; P.on = false; try { return en0.apply(this, arguments); } finally { entering = false; } };
  SC.autoSpawn = function () { if (entering) { P.on = true; P.t = 0; P.dlg = false; P.sid = SC.id; this.auto = true; return; } return as0(); };
  const busy = () => G.DLG.active() || (G.STORY && G.STORY.cut);
  const ss0 = SC.step.bind(SC); SC.step = function () { const r = ss0.apply(this, arguments);
    if (P.on) { if (SC.id !== P.sid) P.on = false;
      else if (SC.trans) { }
      else if (busy()) { if (P.t < 120 || P.dlg) { P.dlg = true; P.t = 0; } }
      else if (++P.t >= (P.dlg ? 1800 : 90)) { P.on = false; if (!G.E.some(e => e.st !== 'dead')) as0(); } }
    return r; };
  /* ---------- 2. 妖怪尺寸校正 ---------- */
  const HUMAN = new Set(['sohei', 'sanzoku', 'shikome', 'hitotsume', 'yomigun', 'ubume', 'onihei', 'yamawaro', 'gaki']);
  const med = a => { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1] || 0; };
  function norm(t, u) { if (u._nm) return; u._nm = 1; const w = u.act.walk || u.act[Object.keys(u.act)[0]]; if (!w || !w.f || !w.f.length) return; const wa = med(w.f.map(f => f[5]));
    if (HUMAN.has(t) && wa > 30 && wa < 118) u.vm = wa;
    for (const k in u.act) { const r = u.act[k]; if (r === w || r.k || !r.f || !r.f.length || !r.f[0]) continue; const ca = med(r.f.map(f => f[5])); if (!ca) continue; const q = ca / wa;   // 已有人工校正（k）的動作不動
      const lying = /death|fall|down/.test(k); if (lying ? q > 1.25 : (q > 1.25 || q < 0.8)) r.k = Math.max(0.4, Math.min(2.5, wa / ca)); } }
  const dO = G.drawOni; G.drawOni = function (e) { if (e && !e.bb) { const u = G.enemyUnit(e.type); if (u && !u._nm) try { norm(e.type, u); } catch (x) {} } return dO.apply(this, arguments); };
}));

/* ■ 137_props
 * 說明    : 未使用物件上場（第 22 項討論結果）。
 *           1. 封印門：章節頭目圖的「封印門」互動點畫成該地區的封印門（pr_<地區>:door_*_seal_locked），解開後換成開門圖（本次進圖有效）。
 *           2. 告示牌：探索區入口在出雲／火山／雪國／天空地區改用該地區告示牌（村莊、神社維持 obj_explore_sign）。
 *           3. 寶箱：事件／探索寶箱在非村莊地區改用該地區寶箱（普通／精緻／傳說），無間精緻寶箱不變。
 *           4. 紙燈籠（第 3 章「燈籠下」）：先熄燈，調查後點亮並存檔（flags.lit），之後回來都是亮的。
 *           5. 雷脈閥（第 4 章 W_R04_05）：一直在地圖中央；任務「三個雷脈閥」完成前是通電版，完成後換關閉版＋符紙飛散。
 *           6. 假鳥居（第 3 章 W_R03_07「找出真的三座」）：任務期間多 2 座假鳥居，調查＝狐火幻術散去（存檔，不再出現）。
 *           7. 試煉石（後山 hub_mountain）：磐座上立隱藏王封印石碑（obj_hidden_boss_seal），地面柔光由 28 畫。
 *           ・裝飾物件統一 n._dec，進圖時清掉重建；每 30 格檢查一次狀態，不逐格讀存檔。
 * 依賴    : 89_obj（G.OBJX／G.OBJGONE、img:／pr: 畫法）、53_quest（QST.isDone／marks）、22_event（事件寶箱 prop）、76_vfx（VX.custom）、130_icons（burst）。
 */
G.MOD(1320, '137_props', (function () {
  'use strict';
  const SC = G.SC, H = G.H, S = G.FN.depth, F = () => (G.SAVE.data.flags = G.SAVE.data.flags || {}), rnd = G.FN.rnd;
  const REG = (d, id) => { d = d || SC.def || {}; id = id || SC.id; if (d.dungeon) return { EZO: 'snow', FUJI: 'volcano', IZUMO: 'izumo', SKY: 'sky' }[d.dungeon] || 'village'; if (id === 'hub_shrine') return 'shrine';
    const c = d.ch || 1; return c === 4 || c === 5 ? 'volcano' : c === 6 || c === 11 ? 'izumo' : c === 3 ? 'shrine' : 'village'; };
  const rg = () => REG(SC.def, SC.id), asked = {};
  /* r3.658.0：外傳地區寶箱（第四批，只換寶箱）：對馬・壹岐＝china、北歐＝norse、希臘／無名之島＝greek、吸血鬼篇＝gothic */
  const crg = () => { const id = SC.id || '', d = SC.def || {}; if (/^T\d/.test(id)) return 'china'; if (/^G\d/.test(id)) return 'norse'; if (/^O\d/.test(id)) return 'greek'; if (/^E\d/.test(id)) return /無名之島/.test(d.name || '') ? 'greek' : 'gothic'; return rg(); };
  const need = pk => { if (G.ANIM.get(pk) || asked[pk]) return; asked[pk] = 1; try { const q = G.ANIM.load(pk); if (q && q.catch) q.catch(() => { asked[pk] = 0; }); } catch (e) { asked[pk] = 0; } };
  /* ---------- 1／2. 物件對應 ---------- */
  G.OBJX = l => { if (l === '封印門') { const r = rg(); return 'pr:pr_' + r + ':door_' + r + '_seal_locked'; }
    if (/^探索・/.test(l)) { const r = rg(); if (r !== 'village' && r !== 'shrine') return 'pr:pr_' + r + ':sign_' + r + '_idle'; } return null; };
  /* ---------- 裝飾物件 ---------- */
  let DEC = [], tk = 0;
  const mk = (objd, x, y, o) => Object.assign({ objd, x, y, name: '', t: 0, _dec: 1 }, o || {});
  const put = n => { DEC.push(n); G.NPC.push(n); return n; };
  const drop = n => { DEC = DEC.filter(q => q !== n); G.NPC = G.NPC.filter(q => q !== n); };
  const clear = () => { G.NPC = G.NPC.filter(n => !n._dec); DEC = []; };
  const ctr = () => { const d = SC.def, n = d.nodes || {}; return n.center || d.start || [d.w / 2, d.h * 0.66]; };
  const VDX = [-470, 470, 0];   /* 三個雷脈閥的位置（相對地圖中央）：356 的「守住鎮雷符」照這個順序一個一個關 */
  const VALVE = 'W_R04_05', TORII = 'W_R03_07', vDone = () => !!(G.QST && G.QST.isDone && G.QST.isDone('c4_m3'));
  function build() { clear(); const id = SC.id, d = SC.def; if (!d) return; need('pr_' + rg());
    const L = F().lit || {}; for (const k in L) if (k.indexOf(id + '|') === 0) put(mk(L[k][2], L[k][0], L[k][1]));
    if (id === VALVE) { const c = ctr(), n = vDone() ? 3 : (F().c4valve || 0);   /* r3.796.0：三個雷脈閥（左、右、中）；任務中一個一個關 */
      VDX.forEach((dx, i) => { const p = (SC.snap && SC.snap(c[0] + dx, c[1] - 40 + (dx ? 30 : 0), 'walk', 160)) || [c[0] + dx, c[1] - 40]; put(mk(i < n ? 'img:obj_thunder_valve_off' : 'img:obj_thunder_valve_on', p[0], p[1], { valve: 1, vi: i })); }); }
    if (id === 'hub_mountain' && !G.HILL) { const p = d.nodes && d.nodes.stone_stand; if (p) put(mk('img:obj_hidden_boss_seal', p[0], p[1] - 4)); }
    if (id === TORII) torii(); }
  /* ---------- 6. 假鳥居 ---------- */
  function torii() { if (DEC.some(n => n.fake !== undefined)) return; const M = ((G.QST && G.QST.marks) || []).filter(m => /^鳥居（[一二三]）$/.test(m.label || '') && m.x > -999).sort((a, b) => a.x - b.x);
    if (M.length < 2) return;
    for (let i = 0; i < 2; i++) { if (F()['fakeTorii' + i]) continue; const a = M[Math.min(i, M.length - 2)], b = M[Math.min(i, M.length - 2) + 1], dy = i ? 80 : -80;
      const p = (SC.snap && SC.snap((a.x + b.x) / 2, (a.y + b.y) / 2 + dy, 'open', 160)) || [(a.x + b.x) / 2, (a.y + b.y) / 2 + dy]; put(mk('img:obj_torii_small_b', p[0], p[1], { fake: i })); } }
  function foxfire(x, y) { if (!G.VX || !G.VX.custom) return; const k = G.HERO_H * S(y);
    for (let i = 0; i < 8; i++) { let fx = x + rnd(-0.4, 0.4) * k, fz = rnd(0.1, 0.8) * k; const vx = rnd(-0.004, 0.004) * k, vz = rnd(0.006, 0.012) * k, sz = rnd(0.13, 0.2) * k, ph = rnd(0, 6.28), dl = Math.floor(rnd(0, 12));
      G.VX.custom((q, c) => { if (q.t < dl) return; const u = (q.t - dl) / (q.life - dl), a = Math.sin(Math.min(1, u) * Math.PI) * 0.9, w = sz * (1 - u * 0.5), sw = Math.sin(G.t * 0.25 + ph) * w * 0.35;
        c.save(); c.translate(fx, y - fz); c.globalCompositeOperation = 'lighter';
        const g = c.createRadialGradient(0, 0, 0, 0, -w * 0.4, w * 1.4); g.addColorStop(0, `rgba(235,250,255,${a})`); g.addColorStop(0.35, `rgba(120,200,255,${a * 0.8})`); g.addColorStop(1, 'rgba(60,110,255,0)');
        c.fillStyle = g; c.beginPath(); c.moveTo(sw, -w * 2.2); c.bezierCurveTo(w * 0.9, -w * 0.9, w, w * 0.5, 0, w * 0.7); c.bezierCurveTo(-w, w * 0.5, -w * 0.9, -w * 0.9, sw, -w * 2.2); c.fill(); c.restore(); }, 60, 'o',
        { step: () => { fx += vx + Math.sin(G.t * 0.1 + ph) * 0.3; fz += vz; } }); } }
  function dispel(n) { if (n.fade) return; n.fade = 1; F()['fakeTorii' + n.fake] = 1; G.SAVE.markDirty && G.SAVE.markDirty(); foxfire(n.x, n.y); G.AU && G.AU.sfx && G.AU.sfx('magic');
    G.UI.toast('狐火幻術——這座鳥居是假的'); }
  /* ---------- 4／1. 互動點消失時：燈籠點亮、封印門打開 ---------- */
  function ember(x, y) { if (G.ICO && G.ICO.burst) G.ICO.burst({ x, y }, 'fxp_ember_leaf', 4, { z: 0.9, k: 0.6 }); }
  G.OBJGONE = o => { const d = o.objd || '';
    if (/^img:.*lantern.*_off$/.test(d)) { const on = d.replace(/_off$/, '_on'), L = F().lit = F().lit || {}; L[SC.id + '|' + o.m.label] = [o.x, o.y, on]; G.SAVE.markDirty && G.SAVE.markDirty(); put(mk(on, o.x, o.y, { t: 15 })); ember(o.x, o.y); }
    else if (/_seal_locked$/.test(d)) put(mk(d.replace(/locked$/, 'open'), o.x, o.y, { t: 15 })); };
  /* ---------- 逐格：淡出、靠近互動；每 30 格：雷脈閥狀態 ---------- */
  (function hookStep() { if (!G.STORY || !G.STORY.step) return G.WAIT(hookStep, 60); const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0();
      for (const n of DEC) if (n.fade) { n.fade++; n.t = Math.max(0, Math.floor(15 * (1 - n.fade / 30)) - 1); if (n.fade > 30) drop(n); }
      if (++tk % 30 === 0) { const v = DEC.find(n => n.valve); if (v && vDone() && /_on$/.test(v.objd)) { v.objd = 'img:obj_thunder_valve_off'; if (G.ICO && G.ICO.burst) G.ICO.burst({ x: v.x, y: v.y }, 'fxp_talisman', 6, { z: 0.8 }); G.UI.toast('雷脈閥關上了'); }
        if (SC.id === TORII) torii(); }
      if (G.UI.near && !G.UI.near.amb) return; let best = 62, pk = null;
      for (const n of DEC) { if (n.fake === undefined || n.fade) continue; const dd = Math.hypot(H.x - n.x, (H.y - n.y) * 1.6); if (dd < best) { best = dd; pk = n; } }
      if (pk) G.UI.near = { label: '鳥居', kind: 'look', run: () => dispel(pk) }; }; })();
  (function hookEnter() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hookEnter, 60); const en0 = G.STORY.onEnter.bind(G.STORY);
    G.STORY.onEnter = function (id) { clear(); const r = en0(id); G.STORY.later(15, () => { if (SC.id === id) build(); }); return r; }; })();
  /* ---------- 3. 地區寶箱 ---------- */
  const CK = { normal: 22, rare: 24, legend: 28 };
  function drawChest(U, n, k2, rec) { const c = G.ctx, tier = /legend/.test(k2) ? 'legend' : /rare/.test(k2) ? 'rare' : 'normal', cl = U.act[k2.replace('_open', '_closed')] || rec, fC = cl.f[cl.f.length - 1], f = rec.f[rec.f.length - 1], s = S(n.y), sc = CK[tier] * s / fC[3];
    const sh = U.act[k2.replace(/_(open|closed)$/, '_shadow')]; if (sh) G.ANIM.draw(U, sh.f[sh.f.length - 1], n.x, n.y, sc, false, n.alpha * 0.8);
    else { if (G.shE) G.shE(c, n.x, n.y, f[2] * sc * 0.42, f[2] * sc * 0.12, null, 0.28 * n.alpha); }
    if (n.glow) { const a = 0.3 + 0.2 * Math.sin(G.t * 0.12), R = fC[2] * sc * 0.8; c.save(); c.translate(n.x, n.y); c.scale(1, 0.32); const g = c.createRadialGradient(0, 0, 0, 0, 0, R);
      g.addColorStop(0, `rgba(255,220,120,${a})`); g.addColorStop(1, 'rgba(255,220,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 6.283); c.fill(); c.restore(); }
    G.ANIM.draw(U, f, n.x, n.y, sc, false, n.alpha); }
  (function hookDraw() { if (!G.drawNpc) return G.WAIT(hookDraw, 60); const d0 = G.drawNpc;
    G.drawNpc = function (n) { if (n && n.prop && !n.mugenChest && /^chest_village_/.test(n.k || '')) { const r = crg(); if (r !== 'village') { const U = G.ANIM.get('pr_' + r), k2 = n.k.replace('village', r), rec = U && U.act[k2];
          if (rec) { const A = G.ANIM.draw, c = G.ctx; G.ANIM.draw = () => {}; c.save(); c.globalAlpha = 0; try { d0.apply(this, arguments); } finally { c.restore(); G.ANIM.draw = A; }
            if (G.NPC.includes(n)) drawChest(U, n, k2, rec); return; }
          need('pr_' + r); } }
      return d0.apply(this, arguments); }; })();
  G.PROPS = { REG, rg, crg, need, build, dispel, foxfire, list: () => DEC, valves: () => DEC.filter(n => n.valve).sort((a, b) => a.vi - b.vi) };
}));

/* ■ 189_mapart
 * 內容    : ・調查點換正式物件（G.OBJX，依地圖＋標籤）；不在地上的物件往上抬（鳥居護符、屋簷紙人）。
 *           ・第 7 章紙人：還沒燒的載體上貼紙人；燒掉的地方留載體＋灰燼。
 *           ・擺設（不能調查）：狐宴廳客席、礦坑口擔架、押運橋便當盒。
 *           ・調查點位置照新地圖重排：狐宴廳三證、礦坑口四處受困點。
 *           ・神社收容版：避難期間換底圖，原本的帳篷物件不畫。
 *           ・阿澄（炭里大街家門口）、搬運工阿吉（米埠）站在地圖上。
 * 物件大小 : a/p/objs 圖高 256px＝1 人高（89_obj drawImg），依 v7 的人高縮好。
 * 依賴    : 89_obj（G.OBJX／drawNpc img:）、184_carrier（暫用物件）、53_quest（state／by）、157_hubwar（HW.phase、camp_*）、20_npc（G.AMB）。
 */
G.MOD(1740, '189_mapart', (function () {
  'use strict';
  const SC = G.SC, F = () => (G.SAVE.data.flags || {}), HH = G.FN.hh, Sd = G.FN.depth;
  const Q = () => G.QST, st = id => (Q() && Q().state ? Q().state(id) : null), act = id => { const s = st(id); return !!(s && !s.done); };
  /* ---------- 1. 標籤 → 正式物件 ---------- */
  const MAPX = G.DATA['189_mapart'].MAPX;
  const ANYX = G.DATA['189_mapart'].ANYX;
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
  (function hkW() { if (!G.drawWorld) return G.WAIT(hkW, 60); const w0 = G.drawWorld; G.drawWorld = function () { const r = w0.apply(this, arguments); try { fw(); } catch (e) {} return r; }; })();
  function fw() { if (!festOn() || G.mode !== 'play') { FW.length = 0; return; } const now = performance.now();
    for (const n of DEC) if (n._toro) { const [x, y, p] = n._toro, t = now / 1000 + p; n.x = x + Math.sin(t * 0.25) * 14; n.y = y + Math.sin(t * 0.6) * 3; }
    if (FW.length < 3 && Math.random() < 0.012) FW.push({ k: 'fx_fireworks_' + 'abc'[Math.random() * 3 | 0], x: G.LW * (0.15 + Math.random() * 0.7), y: G.LH * (0.12 + Math.random() * 0.2), s: 0.55 + Math.random() * 0.4, t0: now });
    const c = G.ctx; c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = FW.length - 1; i >= 0; i--) { const f = FW[i], u = (now - f.t0) / 2200; if (u >= 1) { FW.splice(i, 1); continue; } const im = fwImg(f.k); if (!im.complete || !im.naturalWidth) continue;
      const g = 1 - Math.pow(1 - Math.min(1, u / 0.35), 3), sz = Math.min(G.LW, G.LH) * 0.42 * f.s * (0.25 + 0.75 * g);
      c.globalAlpha = u < 0.35 ? 0.6 + 0.4 * g : Math.max(0, 1 - (u - 0.35) / 0.65); c.drawImage(im, f.x - sz / 2, f.y - sz / 2 + u * u * sz * 0.12, sz, sz); }
    c.restore(); }
  const key = () => { const c = c7(); return (festOn() ? 'F' : '') + (G.MAPFX && G.MAPFX.dark() > 0.3 ? 'N' : '') + (SC.id === 'hub_shrine' && refugeNow() ? 'R' : '') + (SC.id === 'E01' ? (F().ol_stone_seen ? 1 : 0) + '.' + (F().ol_put || 0) + '.' + (F().ol_gate ? 1 : 0) : '') + SC.id + '|' + (c ? c.s.got || 0 : '-') + '|' + (act('c4_m1') ? 1 : 0) + (act('pt_enno') ? 1 : 0); };
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY);
    G.STORY.onEnter = function (id) { try { if (id === 'hub_shrine') maskSet(refugeNow()); } catch (e) {} const r = en0(id); gk = ''; G.STORY.later(6, () => { try { gk = key(); build(); refuge(); npcs(); } catch (e) { console.warn('mapart', e); } }); return r; };
    const tick = () => { if (++tk % 20) return; try { const k = key(); if (k !== gk) { gk = k; build(); } for (const n of DEC) if (!G.NPC.includes(n)) G.NPC.push(n); if (tk % 40 === 0) npcs(); } catch (e) {} };
    (function hkL() { if (!G.NPCLIFE || !G.NPCLIFE.step) return G.WAIT(hkL, 60); const l0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { const r = l0.apply(this, arguments); tick(); return r; }; })(); })();   /* 過場中也會跑（09_main） */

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
  (function hkA() { const A = G.AMB; if (!A || !A.enter || !G.NPCD || !G.NPCD.CAST) return G.WAIT(hkA, 80); const e0 = A.enter;
    A.enter = function (id) { try { if (id === 'hub_shrine' && SC.id === id) maskSet(refugeNow()); } catch (e) {} const C = G.NPCD.CAST, keep = C[id]; if (id !== 'hub_shrine' || !refugeNow() || !keep) return e0.apply(this, arguments);
      if (G.PLACE && G.PLACE.hub_shrine && G.PLACE.hub_shrine.shops && !G.PLACE.hub_shrine.shops.curio_city) G.PLACE.hub_shrine.shops.curio_city = [1180, 700];
      C[id] = Object.assign({}, keep, { s: (keep.s || []).concat([['n_sagitsune', 'curio_city']]) }); try { return e0.apply(this, arguments); } finally { C[id] = keep; } }; })();
  /* r3.278.0：A05／A11 互動對象分開站——會走動的路人／委託人離店家、互動點、彼此太近時往外讓開（每 6 格一次，最多 2px） */
  (function hkSep() { if (!G.NPCLIFE || !G.NPCLIFE.step || !G.AMB) return G.WAIT(hkSep, 80); const l0 = G.NPCLIFE.step; let t = 0;
    G.NPCLIFE.step = function () { const r = l0.apply(this, arguments); if (++t % 3 || G.mode !== 'play') return r;
      try { const A = G.AMB.list.filter(n => !n.an && !n.fly && n.alpha > 0.3), marks = (G.HUB && G.HUB.marks || []).filter(m => m.x > -999 && !m.hide), fixed = A.filter(n => n.shop || n.hold).map(n => [n.x, n.y, n]).concat(marks.map(m => [m.x, m.y, m]));
        for (const n of A) { if (n.shop || n.hold || n.follow || n.tk) continue; const R2 = 2 * 44 * SC.depth(n.y);
          for (const [x, y, o] of fixed.concat(A.filter(q => q !== n && !q.shop && !q.hold).map(q => [q.x, q.y, q]))) { if (o === n || o.n === n) continue; const dx = n.x - x, dy = (n.y - y) * 1.6, d = Math.hypot(dx, dy); if (d >= R2 || d < 0.01) continue;
            const k = Math.min(3, R2 - d), nx = n.x + dx / d * k, ny = n.y + dy / d * k / 1.6; if (SC.walkable(nx, ny)) { n.x = nx; n.y = ny; } } } } catch (e) {} return r; }; })();
  G.MAPART = { build, refuge, refugeNow, npcs, POS, tk: () => tk };
}));
