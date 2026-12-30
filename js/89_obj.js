/* ==========================================================================
 * 神諭之地 重製版 — 89_obj.js
 * Version : r3.870.0  (2026-12-30)　日夜輪替 20 分鐘一輪；人物邊緣光與腳底陰影；雲影與陽光光束；對話時名牌收起、旁人稍暗；秘傳的月亮太陽不再灰掉、換手繪滿月；室內不起霧
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.844.0  (2026-12-25)　任務改版第一批（第 1、2、8、9 章、東村）與第二批（地圖上的妖怪、變異的人和劍豪、整條路堵住、千代丸和鈴）
 * 舊版    : r3.842.0  (2026-12-25)　調查物件換成對的圖和大小；劍豪聽到傳聞後一定遇得到、會來道場；汐音的歌自己唱完；公告板委託名稱和地點一致；河岸町交任務的人站對位置；白羽交給颯；守護之龍列進任務頁
 * 舊版    : r3.745.0  (2026-12-14)　百鬼夜行・龍篇第一批：百鬼夜行（第一章村子）、行列精英三種、新妖怪 12 種、腐化外觀、海邊平原（防守戰、據點、八咫烏）、圖鑑與稱號
 * 變更    : r3.40.0 新增。
 *           1. 氣紋（G.AURA）：ChatGPT 交付的手繪精英氣焰（背焰一張＋前流兩縷），6 色（朱紅／金赭／青翠／蒼藍／藤紫／月白）。
 *              開機把底材依亮度上色一次（每色一張快取），之後逐格只 drawImage。原型模組改寫成遊戲內版本（不用 ES module）。
 *           2. 精英：所有模式的精英敵人（e.elite：任務精英、副本／事件精英、無間全精英）畫氣紋＋頭上冠標；章節頭目、小頭目不畫。
 *              顏色依精英種類：任務／事件金赭、無間藤紫、其他朱紅。
 *           3. 爆氣（88_rune）：主角背後畫氣紋（怒氣爆發朱紅、鬥氣金赭）。
 *           4. 調查物件：任務「調查／收集」點依標籤擺上第二代物件圖（x2_obj，30 種），收集後跟著標記一起消失。
 * 依賴    : 12_anim、86_fx2（VX.draw2／x2）、03_actors（drawOni／drawHero／drawNpc）、53_quest（Q.marks）、52_hub（HUB.marks）。
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx, SC = G.SC, H = G.H, HH = () => G.HERO_H, S = y => SC.depth(y), VX = G.VX;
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
})();
