/* ==========================================================================
 * 檔案    : js/348_sz_maps.js
 * 版本    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.805.0  (2026-12-18)　招式耗氣；馬車/渡船搭乘鎖修正；通關後湖岸客棧→水中月；神州補圖接上（結界光牆、巴蛇、山𤢖、蚩尤未持斧、楓林封印坑、漁家阿鳶頭痛）；雜兵/精英血量跟巔峰等級、停用舊難度血攻倍率
 * 舊版    : r3.804.0  (2026-12-18)　神州補圖接上：結界光牆正式圖（七段待機/受擊/碎裂/低耐久裂紋/門開全碎）、巴蛇、山𤢖、蚩尤未持斧半身像、楓林封印坑、漁家阿鳶頭痛
 * 舊版    : r3.803.1  (2026-12-18)　通關後湖岸客棧東邊開放回水中月（SZ28→SZ29）
 * 舊版    : r3.777.0  (2026-12-16)　終章：器魂勾玉 12 顆（鎮妖塔代幣購買／升級、挑戰影子刷代幣）、SZ_Redraw 地圖與物件接入、鎮妖塔詞綴每次隨機、器紋要先和凌寒說話
 * 舊版    : r3.775.0  (2026-12-16)　SZ_Redraw 接入：SZ12 融冰版啟用（金丹後到湖面重新結冰）、SZ31 鐘被取走後、SZ38／SZ39 結界破（第十八段到第十九段打完）；物件：古木石門開關、八卦台就位版、蛟骨、天池冰裂縫兩態、赫爾那場的浮空盤古斧
 * 說明    : 一、地圖：SZ01～SZ10（a/m/SZxx.webp，1672×941）。可走範圍照圖描（外框多邊形 → 執行時算可走格，同 333_dojo_map）。
 *              路線（由左往右）：港外海岸 SZ02 ← 琅琊港 SZ01 → 官道 SZ03 → 外圍城鎮 SZ04 → 山道 SZ06 → 賊寨 SZ07（死路）
 *                外圍城鎮 SZ04 後方雙闕之間的城門 → 天京城內 SZ05（只從城門進出）
 *                山道 SZ06 右後方洞口 → 山脈洞穴 SZ08 → 地下宮殿入口 SZ09 → 陣法廳 SZ10（死路）
 *              據點（安全區）：SZ01、SZ04、SZ05；陣法廳 SZ10 也是安全區（劇情房）。其餘出神州妖怪（每次 3～5 隻）。
 *           二、物件（a/sz/props，出圖方原檔洋紅去背、錨點下緣、縮到 1 人＝66px）：
 *              SZO1 貨車（SZ03；旗標 sz_cart＝翻倒）、SZO2 寨門（SZ07；sz_gate＝破）、SZO3 結界石柱（SZ09；sz_ward＝亮）、
 *              SZO4 陣盤（SZ10；sz_array＝亮）、SZO5 告示牌（SZ04）、SZO6 寶箱（SZ08；sz_chest1＝開）。
 *           三、第 2、3 批（區內由左往右）：長白 SZ11→SZ12（冰面，死路）；岩漿洞 SZ13 只回 SZ12（入口等劇情）。
 *              神農架 SZ14（據點）→SZ15→SZ16。崑崙 SZ17→SZ18→SZ19→SZ20（九嬰）→SZ21（寶庫，死路）。
 *              西北 SZ22（據點）→SZ23→SZ24→SZ25（假綠洲）；SZ24 傳點（sz_portal）→ SZ26 真綠洲（相柳）。
 *              醉仙湖 SZ27→SZ28（客棧）；水中月 SZ29 只回客棧（入口等滿月劇情）。妖界 SZ32（支線）←SZ30→SZ31（壺心）。
 *              涿鹿 SZ33→SZ34（九黎寨）→SZ35（祭祀地）。高原 SZ36→SZ37（封印地）→SZ38（香格里拉）→SZ39（地淵戰場＋深淵大門）。
 *              物件旗標：sz_ice（冰柱碎）、sz_dan（丹爐亮）、sz_relic（神器台空）、sz_portal（荒漠傳點）、sz_altar（石壇破）、sz_seal（石封開）、sz_abyss（深淵門開）。
 *           四、終章還沒開（旗標 sz_open）前，舊地圖沒有通往這裡的出口；只能從測試頁進來。
 *           五、在神州地圖時不顯示本傳、外傳的世界事件與世界頭目（公告、右上提醒都不出），神州的世界事件之後另寫。
 * 介面    : G.SZM.go(id)、G.SZM.boss(id)（測試用）；G.SZM.IDS
 * 依賴    : 25_walk（WALK.dist／apply）、18_world（a/m 背景）、48_occlude（OCC.add 排序）、26_boss（頭目）、02_scene（autoSpawn）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, F = () => G.SAVE.data.flags;
  const L = (y0, y1, x0, x1) => [[x0 || 0, y0], [x1 || 1672, y0], [x1 || 1672, y1], [x0 || 0, y1]];
  const W_ = to => ({ id: 'west', to, line: [[8, 560], [8, 720]], arrival: [90, 640] }), E_ = to => ({ id: 'east', to, line: [[1664, 560], [1664, 720]], arrival: [1582, 640] });
  /* 外框：路的後緣 y0 到前景碎石帶 y1；死路右側照岩壁斜線收 */
  const SCN = {
    SZ01: { name: '琅琊港', lv: 110, town: 1, outer: L(352, 840), portals: [W_('SZ02'), E_('SZ03')] },
    SZ02: { name: '港外海岸', lv: 111, outer: [[0, 458], [1540, 458], [1600, 640], [1625, 812], [0, 812]], portals: [W_('SZ01')],
      foes: ['sz_gudiao', 'sz_kui', 'sz_zheng'] },
    SZ03: { name: '天京外圍官道', lv: 112, outer: L(448, 868), portals: [W_('SZ01'), E_('SZ04')], foes: ['sz_zheng', 'sz_bo', 'sz_xiqu'] },
    SZ04: { name: '天京外圍城鎮', lv: 113, town: 1, outer: L(482, 862), portals: [W_('SZ03'), E_('SZ06'),
      { id: 'gate', to: 'SZ05', rect: [1365, 470, 1465, 500], arrival: [1415, 540] }] },
    SZ05: { name: '天京城內', lv: 114, town: 1, outer: L(510, 868), portals: [W_('SZ04'), E_('SZ49')] },
    SZ06: { name: '天京山道', lv: 115, outer: L(448, 832), portals: [W_('SZ04'), E_('SZ07'),
      { id: 'cave', to: 'SZ08', rect: [1480, 432, 1585, 462], arrival: [1530, 500] }, { id: 'valley', to: 'SZ40', rect: [60, 448, 220, 476], arrival: [140, 520] }], foes: ['sz_huahuai', 'sz_feiyi', 'sz_mingshe', 'sz_zhuyan'] },
    SZ07: { name: '賊寨', lv: 117, outer: [[0, 430], [1530, 430], [1575, 600], [1612, 852], [0, 852]], portals: [W_('SZ06')],
      foes: ['sz_huahuai', 'sz_bingfeng', 'sz_paoxiao'] },
    SZ08: { name: '山脈洞穴', lv: 118, outer: L(402, 860), portals: [W_('SZ06'), E_('SZ09')], foes: ['sz_fei', 'sz_yayu', 'sz_feiyi'] },
    SZ09: { name: '地下宮殿入口', lv: 120, outer: L(428, 860), portals: [W_('SZ08'), E_('SZ10')], foes: ['sz_aoyin', 'sz_kui', 'sz_bingfeng'] },
    SZ10: { name: '地下宮殿・陣法廳', lv: 121, outer: [[0, 482], [1500, 482], [1500, 905], [0, 905]], portals: [W_('SZ09'), { id: 'array', to: 'SZ30', rect: [790, 484, 920, 520], arrival: [855, 580] }] },   /* r3.770.0：陣中央往妖界（第十一段見到禽小鈴後） */
    /* ---- 第 2 批：長白山、神農架、崑崙 ---- */
    SZ11: { name: '長白山雪原', lv: 122, outer: L(498, 820), portals: [E_('SZ12')], foes: ['sz_xueguai', 'sz_jueru', 'sz_mengji', 'sz_fuzhu', 'sz_bingcan'] },
    SZ12: { name: '天池冰面', lv: 123, outer: [[0, 458], [1478, 458], [1530, 650], [1580, 840], [0, 840]], portals: [W_('SZ11'), { id: 'crack', to: 'SZ13', rect: [770, 650, 890, 700], arrival: [830, 610] }] },   /* r3.770.0：湖心裂縫往岩漿洞（第十段起） */
    SZ13: { name: '天池岩漿洞', lv: 124, outer: L(410, 870), portals: [W_('SZ12'), { id: 'door', to: 'SZ46', rect: [740, 410, 940, 440], arrival: [840, 480] }] },
    SZ14: { name: '神農架入口村', lv: 125, town: 1, outer: L(486, 830), portals: [E_('SZ15')] },
    SZ15: { name: '神農架原始林', lv: 126, outer: L(492, 860), portals: [W_('SZ14'), E_('SZ16')], foes: ['sz_xiaoyang', 'sz_huashe', 'sz_fuhui', 'sz_pingpeng', 'sz_qinyuan'] },
    SZ16: { name: '古木內部・煉藥遺跡', lv: 127, outer: L(452, 900), portals: [W_('SZ15')] },
    SZ17: { name: '崑崙山下', lv: 128, outer: L(462, 860), portals: [E_('SZ18')], foes: ['sz_kaiming', 'sz_yingzhao', 'sz_toulou'] },
    SZ18: { name: '崑崙山道', lv: 129, outer: L(458, 850), portals: [W_('SZ17'), E_('SZ19')], foes: ['sz_luwu', 'sz_yingzhao', 'sz_toulou'] },
    SZ19: { name: '崑崙深處・女媧伏羲殿', lv: 130, outer: L(442, 870), portals: [W_('SZ18'), E_('SZ20')] },
    SZ20: { name: '瑤池', lv: 131, outer: L(472, 830), portals: [W_('SZ19'), E_('SZ21')], foes: ['sz_kaiming', 'sz_luwu', 'sz_yingzhao'] },
    SZ21: { name: '瑤池寶庫', lv: 132, outer: [[40, 452], [1530, 452], [1515, 840], [40, 840]], portals: [W_('SZ20')] },
    /* ---- 第 3 批：西北、醉仙湖、妖界、涿鹿、高原與終局 ---- */
    SZ22: { name: '拒馬關', lv: 133, town: 1, outer: L(482, 880), portals: [E_('SZ23')] },
    SZ23: { name: '關下山谷', lv: 134, outer: L(458, 850), portals: [W_('SZ22'), E_('SZ24')], foes: ['sz_shagui_blade', 'sz_shagui_bow'] },
    SZ24: { name: '西北荒漠', lv: 135, outer: L(442, 850), portals: [W_('SZ23'), E_('SZ25'), { id: 'oasis', to: 'SZ26', rect: [-99, -99, -98, -98], arrival: [867, 700] }, { id: 'fire', to: 'SZ51', rect: [1300, 442, 1460, 470], arrival: [1380, 500] }],
      foes: ['sz_shagui_blade', 'sz_shagui_bow', 'sz_shagui_rider', 'sz_dayuan'] },
    SZ25: { name: '海市蜃樓綠洲', lv: 136, outer: L(462, 870), portals: [W_('SZ24')], foes: ['sz_shen', 'sz_shagui_blade', 'sz_shagui_bow'] },
    SZ26: { name: '真綠洲', lv: 137, outer: [[0, 472], [1520, 472], [1520, 860], [0, 860]], portals: [W_('SZ24')], foes: ['sz_dayuan', 'sz_shen'] },
    SZ27: { name: '醉仙湖岸', lv: 138, outer: L(472, 870), portals: [E_('SZ28'), { id: 'lake', to: 'SZ45', rect: [160, 472, 340, 500], arrival: [250, 540] }], foes: ['sz_jiaoren', 'sz_jiao', 'sz_xuangui'] },
    SZ28: { name: '湖岸客棧', lv: 139, town: 1, outer: L(462, 870), portals: [W_('SZ27'), E_('SZ29')] },   /* r3.803.1：通關後客棧東邊可回水中月 */
    SZ29: { name: '水中月', lv: 140, outer: [[0, 458], [1590, 458], [1610, 840], [0, 840]], portals: [W_('SZ28')] },
    SZ30: { name: '妖界・外圍', lv: 141, outer: L(412, 860), portals: [W_('SZ32'), E_('SZ31'), { id: 'array', to: 'SZ10', rect: [790, 826, 920, 858], arrival: [855, 780] }], foes: ['sz_jiufeng', 'sz_tianwu', 'sz_zhuyin', 'sz_dijiang'] },
    SZ31: { name: '妖界・壺心', lv: 143, outer: [[0, 442], [1540, 442], [1590, 890], [0, 890]], portals: [W_('SZ30')] },
    SZ32: { name: '妖界・迷霧谷', lv: 142, outer: L(452, 860), portals: [E_('SZ30')], foes: ['sz_tianwu', 'sz_dijiang', 'sz_jiufeng'] },
    SZ33: { name: '涿鹿平原', lv: 144, outer: L(422, 880), portals: [E_('SZ34')], foes: ['sz_jiuli', 'sz_tongtou', 'sz_feilian', 'sz_chimei', 'sz_yushiqie'] },
    SZ34: { name: '九黎寨', lv: 145, town: 1, outer: L(452, 870), portals: [W_('SZ33'), E_('SZ35')] },
    SZ35: { name: '蚩尤祭祀地', lv: 146, outer: L(478, 850), portals: [W_('SZ34')] },
    SZ36: { name: '青藏高原', lv: 147, outer: L(432, 850), portals: [E_('SZ37')], foes: ['sz_paoxiao', 'sz_aoyin', 'sz_kui'] },
    SZ37: { name: '高原封印地', lv: 148, outer: L(462, 870), portals: [W_('SZ36'), E_('SZ38')] },
    SZ38: { name: '香格里拉', lv: 149, town: 1, outer: L(482, 895), portals: [W_('SZ37'), E_('SZ39')] },
    SZ39: { name: '地淵戰場・深淵大門', lv: 150, outer: [[0, 452], [1540, 452], [1540, 895], [0, 895]], portals: [W_('SZ38'), { id: 'crack', to: 'SZ52', rect: [860, 452, 1060, 480], arrival: [960, 520] }] },
    /* ---- r3.769.0 補件：機關城、天京地底／夜、鮫人村、器冢、鎮妖塔、蚩尤祭祀地楓林版、隱藏頭目（入口都等劇情接；先只有回程出口） ---- */
    SZ40: { name: '墨家機關谷', lv: 140, town: 1, outer: L(400, 860), portals: [W_('SZ06'), E_('SZ41')] },
    SZ41: { name: '機關城・外工坊', lv: 141, outer: L(410, 860), portals: [W_('SZ40'), E_('SZ42')], foes: ['sz_jiguan_guard'] },
    SZ42: { name: '機關城・核心', lv: 142, outer: [[0, 415], [1560, 415], [1560, 860], [0, 860]], portals: [W_('SZ41')] },
    SZ43: { name: '天京地底・陣眼', lv: 116, outer: L(478, 860), portals: [W_('SZ44')] },
    SZ44: { name: '天京城內・夜', lv: 114, town: 1, outer: L(510, 868), portals: [W_('SZ04'), E_('SZ43')] },
    SZ45: { name: '鮫人村', lv: 139, town: 1, outer: L(392, 870), portals: [W_('SZ27')] },
    SZ46: { name: '器冢・入口', lv: 151, outer: L(478, 860), portals: [W_('SZ13'), E_('SZ47')] },
    SZ47: { name: '器冢・中層', lv: 152, outer: L(462, 860), portals: [W_('SZ46'), E_('SZ48')] },
    SZ48: { name: '器冢・最深處', lv: 160, outer: [[0, 470], [1560, 470], [1560, 860], [0, 860]], portals: [W_('SZ47')] },
    SZ49: { name: '鎮妖塔・塔底', lv: 151, town: 1, outer: L(478, 870), portals: [W_('SZ05'), E_('SZ50')] },
    SZ50: { name: '鎮妖塔・上層', lv: 152, outer: L(478, 870), portals: [W_('SZ49')] },
    SZ35b: { name: '蚩尤祭祀地・楓林', lv: 146, outer: L(478, 850), portals: [W_('SZ34')] },
    SZ51: { name: '火焰山・芭蕉谷', lv: 160, outer: L(472, 880), portals: [W_('SZ24')] },
    SZ52: { name: '無盡深淵・最底', lv: 170, outer: [[0, 472], [1560, 472], [1560, 900], [0, 900]], portals: [W_('SZ39')] } };
  const IDS = Object.keys(SCN);
  /* 山道從洞穴回來時要落在洞口：洞穴的西出口指回山道，山道的 cave 口 arrival 就是落點（同 333 的做法：對方圖用 to 對到本圖的口） */

  function inPoly(x, y, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  function grid(id, d) { const W = G.WALK; if (!W || !W.M) return; const s = 4, w = Math.ceil(d.w / s), h = Math.ceil(d.h / s), m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inPoly(x * s + 2, y * s + 2, d.outer)) m[y * w + x] = 1;
    const k = { w, h, s, m, portals: {} }; k.d = W.dist(k.m, k.w, k.h); W.M[id] = k; try { W.apply(id); } catch (x) {} }
  function reg() { const SS = G.D && G.D.scenes, WD = G.WORLD; if (!SS || !G.WALK || !G.WALK.M || !WD || !WD.ready) return setTimeout(reg, 200);
    WD.ready.then(reg2); }   /* world.json 載入時會整個換掉 WORLD.meta，要等它之後再加（WORLD.is 靠 meta 決定要不要載背景） */
  function reg2() { const SS = G.D.scenes;
    for (const id of IDS) { if (SS[id]) continue; const c = SCN[id], safe = !c.foes, xs = c.portals.map(p => p.arrival);
      const d = { name: c.name, w: 1672, h: 941, outer: c.outer.map(p => p.slice()), obstacles: [], portals: JSON.parse(JSON.stringify(c.portals)),
        nodes: { center: [836, Math.round((c.outer[0][1] + c.outer[c.outer.length - 1][1]) / 2) + 60], west_arrival: xs[0] }, start: xs[0],
        ch: 0, region: 'sz', town: !!c.town, safe, lv: c.lv, spawn: safe ? [0, 0] : [3, 5], foes: (c.foes || []).slice(), mats: ['iron', 'bone', 'cloth', 'jade'], sz: 1 };   /* foes 一開始就給：沒給的話 02_scene 會先生預設的鬼 */
      SS[id] = d; if (G.WORLD && G.WORLD.meta) G.WORLD.meta[id] = { ch: 0, region: 'sz', town: !!c.town, lv: c.lv, spawn: d.spawn, mats: d.mats, foes: d.foes.slice(), safe, sz: 1 }; grid(id, d); } }
  reg();

  /* 出怪：同 264_gdroam——進圖後等妖怪圖到齊再交給 autoSpawn；頭目戰、任務中不生 */
  const busy = id => { const Q = G.QST; if (Q && Q.L.some(q => { const s = Q.cur(q.id); return s && s.map === id && s.t !== 'fn'; })) return true; if (Q && Q.hold) return true; return !!(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done); };
  const en0 = G.STORY.onEnter.bind(G.STORY);
  /* r3.769.1：新地圖的入口（照各段台詞稿的旗標）。cond 不成立：msg＝null → 入口藏起來（不顯示、走不進去）；有 msg → 鎖住並提示 */
  const GATE = { SZ12: { crack: [() => F().sz10_lake, null] }, SZ10: { array: [() => F().sz11_xiaoling, null] }, SZ06: { valley: [() => F().sz11_xiaoling, null] }, SZ27: { lake: [() => F().sz12_pavilion, null] }, SZ13: { door: [() => F().qz_open, null] },
    SZ24: { fire: [() => F().nm_token, null] }, SZ39: { crack: [() => F().sa_open, null] },
    SZ05: { east: [() => F().wr_done, '城北的鎮妖塔還封著。'] }, SZ44: { east: [() => F().wr_clue, '先在城裡找找，大家為什麼都睡著了。'] },
    SZ41: { east: [() => F().sz_mgate || F().mo_outer, '閘門關著——要先讓工坊裡的機關動起來。'] },
    SZ28: { east: [() => F().sz_end, '湖心起了霧，看不清往哪裡走。'] } };
  /* 會換目的地的出口：一個月後到萬人大陣破陣前，天京城門通往夜晚版（SZ44）；涿鹿決戰前九黎寨往祭祀地走楓林版（SZ35b），決戰起改走決戰版（SZ35） */
  const night = () => { const f = F(); return !!(f.szm_done && !f.wr_dawn); };
  function exits() { const S = G.D && G.D.scenes; if (!S) return; const f = F();
    const g = S.SZ04 && S.SZ04.portals.find(p => p.id === 'gate'); if (g) g.to = night() ? 'SZ44' : 'SZ05';
    const z = S.SZ34 && S.SZ34.portals.find(p => p.id === 'east'); if (z) z.to = f.sz14_plain ? 'SZ35' : 'SZ35b';
    for (const id in GATE) { const d = S[id]; if (!d) continue; for (const p of d.portals) { const G2 = GATE[id][p.id]; if (!G2 || G2[1]) continue; if (p.rect) { if (!p._r) p._r = p.rect.slice(); p.rect = G2[0]() ? p._r.slice() : [-99, -99, -98, -98]; } } } }
  G.SZM_EXITS = exits;
  G.STORY.onEnter = function (id) { try { exits(); } catch (x) {} const r = en0.apply(this, arguments); const c = SCN[id]; if (!c) return r; preO(id);
    try { const L0 = GATE[id]; if (L0) for (const k in L0) if (L0[k][1] && !L0[k][0]()) SC.lock[k] = L0[k][1]; } catch (x) {}
    try { const d = G.D.scenes[id]; if (d && G.WALK && G.WALK.M && !G.WALK.M[id]) grid(id, d); } catch (x) {}
    if (c.foes) { try { G.ASSET.enemies(c.foes); } catch (e) {} const t0 = G.t;
      const wait = () => { if (SC.id !== id) return; if (!c.foes.every(k => G.enemyUnit(k)) && G.t - t0 < 600) return G.STORY.later(20, wait); if (busy(id)) return;
        const d = SC.def; d.foes = c.foes.slice(); d.safe = false; d.spawn = [3, 5]; if (!G.E.some(e => e.st !== 'dead')) SC.autoSpawn(); };
      G.STORY.later(70, wait); }
    return r; };

  /* 野外隨機事件（22_event：竹林騷動、狐狸娶親、地藏……）是日本的，神州地圖不觸發：進圖那一下先把冷卻墊高，跑完再還原 */
  (function hkEv() { const EV = G.EV; if (!EV || !EV.enter) return setTimeout(hkEv, 100); const e0 = EV.enter;
    EV.enter = function (id) { if (!SCN[id]) return e0.call(EV, id); const c = EV.cool; EV.cool = 2; try { return e0.call(EV, id); } finally { EV.cool = c; } }; })();

  /* 物件：[地圖, 圖, x, y（底部中心）, 條件] */
  /* r3.772.0：地圖狀態圖（SZV2_01）：劇情進行到那一段就換背景（a/m/<圖>_<狀態>.webp，構圖同原圖、可走範圍沿用）；在圖裡旗標變了也會換（先載好再換，不會黑一下）
   *   SZ27 醉仙湖滿月薄冰＝第十二段滿月那晚到天亮；SZ34 九黎寨深夜＝第八段夜路那一場 */
  /* r3.775.0（SZ_Redraw）：SZ12 融冰重畫版啟用（後湖化開、前景冰面照舊可走）＝拿到金丹後到第十段湖面重新結冰；SZ31 鐘被取走後；SZ38／SZ39 第十八段結界破到第十九段打完 */
  const BGS = { SZ12: () => F().sz_dan && !F().sz10_ice ? 'melt' : '', SZ31: () => F().sz11_bell ? 'nobell' : '', SZ38: () => F().sz18_start && !F().sz19_done ? 'broken' : '', SZ39: () => F().sz18_start && !F().sz19_done ? 'broken' : '', SZ27: () => F().sz_heart_12 && !F().sz12_tower ? 'moon' : '', SZ34: () => F().sz8_lullaby && !F().sz8_night ? 'night' : '' };
  (function bg() { const AS = G.ASSET; if (!AS || !AS.img) return setTimeout(bg, 60); const i0 = AS.img.bind(AS);
    AS.img = function (k, src) { const fn = BGS[k]; if (!fn) return i0(k, src); const s = fn(); const im = G.IMG[k]; if (im && im._st !== s) delete G.IMG[k];
      return i0(k, s ? 'a/m/' + k + '_' + s + '.webp' : src).then(i => { if (i) i._st = s; return i; }); };
    const en0 = SC.enter; SC.enter = function (id, at) { AXE.on = 0; const fn = BGS[id]; if (fn) { const d = G.D.scenes[id], im = G.IMG[id]; if (d && d._ready && (!im || im._st !== fn())) d._ready = false; } return en0.call(this, id, at); };
    let busy = 0; setInterval(() => { const id = SC.id, fn = BGS[id]; if (!fn || busy || SC.trans) return; const s = fn(), im = G.IMG[id]; if (!im || im._st === s) return; busy = 1;
      const tmp = new Image(); tmp.onload = () => { busy = 0; if (SC.id !== id) return; tmp._st = s; G.IMG[id] = tmp; SC.img = tmp; }; tmp.onerror = () => { busy = 0; }; tmp.src = (s ? 'a/m/' + id + '_' + s : 'a/m/' + id) + '.webp?v=' + G.VER; }, 500); })();
  const IM = {}; const img = n => { let im = IM[n]; if (!im) { im = IM[n] = new Image(); im.src = 'a/sz/props/' + n + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  const f = k => !!F()[k], nf = k => !F()[k];
  /* r3.775.0：八卦台就位版、蛟骨位置、盤古斧（351 第八段赫爾那場用 G.SZAXE 開關）、古木石門凹槽位置（351 放藥草的光點用 G.SZDOOR.sock(i)） */
  const Q25F = () => f('sz15_five') && nf('sz16_price'), Q24P = [1250, 470];
  const AXE = G.SZAXE = { on: 0, x: 900, y: 380, a: 1, dy: () => Math.sin(G.t / 22) * 6 };
  G.SZDOOR = { sock: i => { const S = [[307, 404], [309, 312], [399, 268], [512, 251], [625, 268], [715, 312], [717, 404]][i], k = 0.1615; return [1500 - 393 * k + (S[0] - 119) * k, 500 - 860 * k + (S[1] - 40) * k]; } };
  const O = [['SZ03', 'SZO1_cart_intact', 980, 606, () => nf('sz_cart')], ['SZ03', 'SZO1_cart_overturned', 980, 606, () => f('sz_cart')],
    ['SZ07', 'SZO2_gate_closed', 530, 432, () => nf('sz_gate')], ['SZ07', 'SZO2_gate_broken', 530, 432, () => f('sz_gate')],
    ['SZ09', 'SZO3_pillar_off', 959, 492, () => nf('sz_ward')], ['SZ09', 'SZO3_pillar_on', 959, 492, () => f('sz_ward')],
    ['SZ10', 'SZO4_disc_off', 849, 610, () => nf('sz_array')], ['SZ10', 'SZO4_disc_on', 849, 610, () => f('sz_array')],
    ['SZ04', 'SZO5_notice', 822, 492],
    ['SZ02', 'obj_sz_wanghai', 560, 490],   /* r3.767.0：望海石（沿用外傳石碑圖，縮成半人多高） */
    ['SZ08', 'SZO6_chest_closed', 1300, 478, () => nf('sz_chest1')], ['SZ08', 'SZO6_chest_open', 1300, 478, () => f('sz_chest1')],
    /* 第 2、3 批事件物件（交接落點） */
    ['SZ13', 'obj_sz_O07', 870, 452, () => nf('sz_ice')], ['SZ13', 'obj_sz_O07_open', 870, 452, () => f('sz_ice')],
    ['SZ16', 'obj_sz_O08', 862, 508, () => nf('sz_dan')], ['SZ16', 'obj_sz_O08_lit', 862, 508, () => f('sz_dan')],
    ['SZ21', 'obj_sz_O09', 781, 417, () => nf('sz_relic')], ['SZ21', 'obj_sz_O09_empty', 781, 417, () => f('sz_relic')],
    ['SZ24', 'obj_sz_P04_lit', 867, 636, () => f('sz_portal')],
    ['SZ35', 'obj_sz_O10', 921, 382, () => nf('sz_altar')], ['SZ35', 'obj_sz_O10_broken', 921, 382, () => f('sz_altar')],
    ['SZ35b', 'obj_sz_maple_pit', 900, 410, () => nf('sz8_unseal')], ['SZ35b', 'obj_sz_maple_pit_broken', 900, 410, () => f('sz8_unseal')],   /* r3.804.0：楓林版封印坑正式圖 */   /* r3.770.0：第八段聖母用血解封 */
    ['SZ37', 'obj_sz_O11', 836, 438, () => nf('sz_seal')], ['SZ37', 'obj_sz_O11_open', 836, 438, () => f('sz_seal')],
    ['SZ39', 'obj_sz_O12', 975, 458, () => nf('sz_abyss')], ['SZ39', 'obj_sz_O12_open', 975, 458, () => f('sz_abyss')],
    /* r3.769.0：天京地底三個陣眼（sz_eye1～3＝已破）、機關城陣盤／齒輪／閘門（sz_mgate＝開）、鮫人珠（sz_pearl＝取走）；落點照交接試排 */
    ['SZ43', 'obj_sz_Q11_lit', 352, 557, () => nf('sz_eye1')], ['SZ43', 'obj_sz_Q11_broken', 352, 557, () => f('sz_eye1')],
    ['SZ43', 'obj_sz_Q11_lit', 844, 557, () => nf('sz_eye2')], ['SZ43', 'obj_sz_Q11_broken', 844, 557, () => f('sz_eye2')],
    ['SZ43', 'obj_sz_Q11_lit', 1331, 557, () => nf('sz_eye3')], ['SZ43', 'obj_sz_Q11_broken', 1331, 557, () => f('sz_eye3')],
    ['SZ41', 'obj_sz_Q12_000', 814, 640, () => nf('mo_dial')], ['SZ41', 'obj_sz_Q12_090', 814, 640, () => f('mo_dial')], ['SZ41', 'obj_sz_Q13_stop', 370, 522, () => nf('mo_gear')], ['SZ41', 'obj_sz_Q13_turn_02', 370, 522, () => f('mo_gear')],   /* r3.770.0：墨家支線——陣盤轉到乾南、齒輪接上 */
    ['SZ41', 'obj_sz_Q14_closed', 1410, 548, () => nf('sz_mgate')], ['SZ41', 'obj_sz_Q14_open', 1410, 548, () => f('sz_mgate')],
    ['SZ45', 'obj_sz_Q15_pearl', 774, 644, () => nf('sz_pearl')], ['SZ45', 'obj_sz_Q15_empty', 774, 644, () => f('sz_pearl')]];
  /* 擺設與調查點（r3.764.0 擺放草案，使用者確認）：[地圖, 圖, x, 底線 y] */
  const D = [
    ['SZ01', 'obj_sz_P24_lit', 650, 372], ['SZ01', 'obj_sz_P32', 540, 380], ['SZ01', 'obj_sz_P22', 760, 380], ['SZ01', 'obj_sz_P20', 990, 382], ['SZ01', 'obj_sz_P21', 870, 384], ['SZ01', 'obj_sz_P34', 1390, 384], ['SZ01', 'obj_sz_P33', 1190, 386], ['SZ01', 'obj_sz_P31', 300, 392], ['SZ01', 'obj_sz_P05', 1500, 580],
    ['SZ02', 'obj_sz_P32', 420, 470], ['SZ02', 'obj_sz_P61', 1320, 470], ['SZ02', 'obj_sz_P33', 1080, 472],
    ['SZ03', 'obj_sz_P05', 1480, 462], ['SZ03', 'obj_sz_P38', 300, 462], ['SZ03', 'obj_sz_P58', 700, 462],
    ['SZ04', 'obj_sz_P15', 640, 496], ['SZ04', 'obj_sz_P28', 300, 496], ['SZ04', 'obj_sz_P26', 1100, 496], ['SZ04', 'obj_sz_P30', 1250, 496], ['SZ04', 'obj_sz_P23_lit', 980, 496], ['SZ04', 'obj_sz_P27', 1500, 496],
    ['SZ05', 'obj_sz_P77', 700, 524], ['SZ05', 'obj_sz_P18', 400, 524], ['SZ05', 'obj_sz_P19', 1000, 524], ['SZ05', 'obj_sz_P29', 1250, 524], ['SZ05', 'obj_sz_P36', 1480, 524], ['SZ05', 'obj_sz_P35', 200, 524], ['SZ05', 'obj_sz_P24_lit', 860, 524],
    ['SZ06', 'obj_sz_P05', 1440, 462], ['SZ06', 'obj_sz_P46', 400, 462],
    ['SZ07', 'obj_sz_P39', 300, 444], ['SZ07', 'obj_sz_P40', 780, 444], ['SZ07', 'obj_sz_P41', 1100, 444], ['SZ07', 'obj_sz_P42_lit', 950, 444], ['SZ07', 'obj_sz_P78', 1350, 444],
    ['SZ08', 'obj_sz_P79', 1100, 416], ['SZ08', 'obj_sz_P43', 200, 416],
    ['SZ09', 'obj_sz_P80', 700, 442], ['SZ09', 'obj_sz_P46', 300, 442], ['SZ09', 'obj_sz_P44', 1250, 442],
    ['SZ10', 'obj_sz_P45', 350, 496], ['SZ10', 'obj_sz_P44', 1300, 496],
    ['SZ11', 'obj_sz_P48', 500, 512], ['SZ11', 'obj_sz_P49', 1200, 512],
    ['SZ12', 'obj_sz_P81', 800, 472], ['SZ12', 'obj_sz_P47', 400, 472], ['SZ12', 'obj_sz_P47', 1300, 472],
    ['SZ13', 'obj_sz_P82', 1200, 424],
    ['SZ14', 'obj_sz_P84', 800, 500], ['SZ14', 'obj_sz_P50', 400, 500], ['SZ14', 'obj_sz_P52', 1100, 500], ['SZ14', 'obj_sz_P28', 1350, 500], ['SZ14', 'obj_sz_P23_lit', 620, 500],
    ['SZ15', 'obj_sz_P51', 500, 506], ['SZ15', 'obj_sz_P52', 1200, 506],
    ['SZ16', 'obj_sz_P83', 600, 466], ['SZ16', 'obj_sz_P51', 1300, 466],
    ['SZ17', 'obj_sz_P53', 300, 476], ['SZ17', 'obj_sz_P53', 1400, 476],
    ['SZ18', 'obj_sz_P54', 900, 472],
    ['SZ19', 'obj_sz_P54', 500, 456], ['SZ19', 'obj_sz_P54', 1200, 456], ['SZ19', 'obj_sz_P55', 300, 456],
    ['SZ20', 'obj_sz_P55', 500, 486], ['SZ20', 'obj_sz_P60', 1200, 486],
    ['SZ21', 'obj_sz_P53', 300, 466],
    ['SZ22', 'obj_sz_P85', 800, 496], ['SZ22', 'obj_sz_P37', 400, 496], ['SZ22', 'obj_sz_P21', 1100, 496], ['SZ22', 'obj_sz_P59_lit', 1350, 496], ['SZ22', 'obj_sz_P38', 250, 496], ['SZ22', 'obj_sz_P17', 1000, 496],
    ['SZ23', 'obj_sz_P56', 500, 472], ['SZ23', 'obj_sz_P58', 1200, 472],
    ['SZ24', 'obj_sz_P57', 400, 456], ['SZ24', 'obj_sz_P56', 1300, 456],
    ['SZ25', 'obj_sz_P86', 900, 476], ['SZ25', 'obj_sz_P57', 400, 476],
    ['SZ26', 'obj_sz_P57', 500, 486],
    ['SZ27', 'obj_sz_P62', 600, 486], ['SZ27', 'obj_sz_P61', 1200, 486], ['SZ27', 'obj_sz_P60', 300, 486],
    ['SZ28', 'obj_sz_P87', 800, 476], ['SZ28', 'obj_sz_P20', 400, 476], ['SZ28', 'obj_sz_P25', 1050, 476], ['SZ28', 'obj_sz_P30', 1300, 476], ['SZ28', 'obj_sz_P16', 600, 476], ['SZ28', 'obj_sz_P23_lit', 1450, 476],
    ['SZ29', 'obj_sz_P88', 900, 472],
    ['SZ30', 'obj_sz_P63_lit', 400, 426], ['SZ30', 'obj_sz_P64', 1200, 426],
    ['SZ31', 'obj_sz_P65', 800, 456], ['SZ31', 'obj_sz_P63_lit', 300, 456],
    ['SZ32', 'obj_sz_P63_lit', 600, 466], ['SZ32', 'obj_sz_P64', 1100, 466], ['SZ32', 'obj_sz_P65', 300, 466],
    ['SZ33', 'obj_sz_P58', 500, 436], ['SZ33', 'obj_sz_P38', 1200, 436],
    ['SZ34', 'obj_sz_P89', 800, 466], ['SZ34', 'obj_sz_P66', 350, 466], ['SZ34', 'obj_sz_P67', 1100, 466], ['SZ34', 'obj_sz_P68', 1350, 466], ['SZ34', 'obj_sz_P23_lit', 600, 466],
    ['SZ35', 'obj_sz_P92', 600, 492], ['SZ35', 'obj_sz_P66', 300, 492],
    ['SZ40', 'obj_sz_Q20', 724, 610],   /* r3.769.0：墨家工作台 */
    ['SZ27', 'obj_sz_Q21_day', 1180, 522, () => !BGS.SZ27()], ['SZ27', 'obj_sz_Q21_night', 1180, 522, () => !!BGS.SZ27()],   /* r3.772.0：湖心亭（SZV2_01；滿月那晚點燈） */
    ['SZ19', 'obj_sz_Q25_empty', 840, 660, () => !Q25F()], ['SZ19', 'obj_sz_Q25_full', 840, 660, Q25F],   /* r3.772.0：崑崙殿中央的八卦台；r3.775.0：五件放上去（第十五段）到李長歌付代價（第十六段）之間換就位版 */
    ['SZ15', 'obj_sz_Q22_closed', 1500, 500, () => nf('sz9_door')], ['SZ15', 'obj_sz_Q22_open', 1500, 500, () => f('sz9_door')],   /* r3.775.0：古木石門（七個凹槽） */
    ['SZ12', 'obj_sz_Q26_crack', 830, 701, () => nf('sz10_lake')], ['SZ12', 'obj_sz_Q26_open', 830, 701, () => f('sz10_lake')],   /* r3.775.0：天池冰裂縫入口（中心對齊 (830,675)；平放） */
    ['SZ29', 'obj_sz_Q24', Q24P[0], Q24P[1]],   /* r3.775.0：蛟骨 */
    ['SZ35b', 'obj_sz_Q23', 900, 380, () => AXE.on, () => AXE],   /* r3.775.0：赫爾從黑氣裡浮出的盤古斧（只在那一場；上下飄、跟著她沉下去） */
    ['SZ27', 'obj_sz_Q16', 1180, 530],   /* r3.769.1：湖心亭的棋桌（台詞稿：湖心亭不另出地圖，用棋桌＋湖岸） */
    ['SZ35b', 'obj_sz_Q17', 120, 925], ['SZ35b', 'obj_sz_Q17', 1560, 925],   /* r3.769.1：楓林版前景楓樹（左右兩角） */
    ['SZ36', 'obj_sz_P69', 500, 446], ['SZ36', 'obj_sz_P70', 1200, 446],
    ['SZ37', 'obj_sz_P90', 500, 476], ['SZ37', 'obj_sz_P69', 1300, 476],
    ['SZ38', 'obj_sz_P72', 600, 496], ['SZ38', 'obj_sz_P70', 350, 496], ['SZ38', 'obj_sz_P71_lit', 900, 496], ['SZ38', 'obj_sz_P69', 1150, 496], ['SZ38', 'obj_sz_P28', 1350, 496], ['SZ38', 'obj_sz_P26', 800, 496],
    ['SZ39', 'obj_sz_P73', 350, 466], ['SZ39', 'obj_sz_P74', 650, 466], ['SZ39', 'obj_sz_P75', 1300, 466], ['SZ39', 'obj_sz_P76', 200, 466], ['SZ39', 'obj_sz_P91_lit', 1150, 466]];
  O.push(...D);
  const on = o => SC.id === o[0] && (!o[4] || o[4]());
  const FLAT = { SZO4_disc_off: 1, SZO4_disc_on: 1, obj_sz_P04_lit: 1, obj_sz_P91_lit: 1, obj_sz_Q25_empty: 1, obj_sz_Q26_crack: 1, obj_sz_Q26_open: 1 };   /* 平放在地上的：先畫，不跟人物排序 */
  function drawO(o) { const im = img(o[1]); if (!im) return; const c = G.ctx, w = im.width * 0.5, h = im.height * 0.5, m = o[5] ? o[5]() : null, x = m && m.x != null ? m.x : o[2], y = (m && m.y != null ? m.y : o[3]) + (m && m.dy ? m.dy() : 0);
    c.save(); c.globalAlpha = m && m.a != null ? Math.max(0, Math.min(1, m.a)) : 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.drawImage(im, x - w / 2, y - h, w, h); c.restore(); }
  (function hk() { const OC = G.OCC; if (!OC || !OC.add) return setTimeout(hk, 80); const oa = OC.add.bind(OC);
    OC.add = function (Ls) { oa(Ls); if (!SCN[SC.id]) return; for (const o of O) if (on(o)) Ls.push({ y: FLAT[o[1]] ? -1e6 : o[3], oc: { fn: () => drawO(o) } }); }; })();
  /* 只在進圖時載該圖的物件（不在開機時全載，避免拖慢） */
  function preO(id) { for (const o of O) if (o[0] === id) img(o[1]); }

  /* 荒漠傳點（SZ24）：旗標 sz_portal 後石圈亮起；站上去 → 真綠洲 SZ26（回程落在石圈旁） */
  setInterval(() => { try { if (SC.id !== 'SZ24' || SC.trans || !f('sz_portal') || (G.DLG && G.DLG.active())) return;
    if (Math.hypot(G.H.x - 867, (G.H.y - 620) * 1.6) < 60) SC.trans = { t: 0, to: 'SZ26', at: null }; } catch (x) {} }, 200);

  /* 神州大陸不顯示本傳、外傳的世界事件與世界頭目（終章另寫）：在 SZ 地圖時視為「沒有世界事件」，公告不跳 */
  (function wev() { const EV = G.EV, UI = G.UI; if (!EV || !EV.world || !EV.worldText || !UI || !UI.banner) return setTimeout(wev, 100);
    const inSZ = () => !!(SC.id && SCN[SC.id]);
    const w0 = EV.world; EV.world = function () { return inSZ() ? { k: null, until: 0 } : w0.apply(this, arguments); };
    const t0 = EV.worldText; EV.worldText = function () { return inSZ() ? '暫無' : t0.apply(this, arguments); };
    const g0 = EV.goWorld; EV.goWorld = function () { return inSZ() ? UI.toast('神州大陸目前沒有世界事件') : g0.apply(this, arguments); };
    const b0 = UI.banner; UI.banner = function (t) { if (inSZ() && /^世界(事件|頭目現身)/.test(t || '')) return; return b0.apply(this, arguments); }; })();

  /* 測試用 */
  G.SZM = { IDS, SCN, _img: n => img(n),
    go(id) { if (!G.D.scenes[id]) return; SC.trans = { t: 0, to: id, at: null }; },
    boss(id) { const B = G.BOSS; if (!B) return; B.load(id).then(() => { const c = (SC.def.nodes && SC.def.nodes.center) || [G.H.x, G.H.y]; B.start(id, { x: Math.min(1500, G.H.x + G.HERO_H * 3), y: c[1], lv: Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) + 2) }); }); } };
})();
