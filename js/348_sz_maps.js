/* ==========================================================================
 * 神諭之地 — 348_sz_maps.js
 * 版本    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.884.0  (2027-01-01)　新居民、兩座橋分層、夥伴轉向一條規則、劇情排同一條隊、新台詞、舊圖移到備用分支
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 神州：地圖、百姓、世界事件
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           3140　348_sz_maps
 *           3150　349_sz_folk
 *           3200　354_sz_wev
 * ========================================================================== */

/* ■ 348_sz_maps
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
 */
G.MOD(3140, '348_sz_maps', (function () {
  'use strict';
  const SC = G.SC, F = G.FN.flags;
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
  function reg() { const SS = G.D && G.D.scenes, WD = G.WORLD; if (!SS || !G.WALK || !G.WALK.M || !WD || !WD.ready) return G.WAIT(reg, 200);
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
      const wait = () => { if (SC.id !== id) return; if (!c.foes.every(k => G.enemyUnit(k)) && G.t - t0 < 600) return G.STORY.later(20, wait); if (/main|first/.test(G.QST && G.QST.hush ? G.QST.hush(id) : '')) return;
        const d = SC.def; d.foes = c.foes.slice(); d.safe = false; d.spawn = [3, 5]; if (!G.E.some(e => e.st !== 'dead')) SC.autoSpawn(); };
      G.STORY.later(70, wait); }
    return r; };

  /* 野外隨機事件（22_event：竹林騷動、狐狸娶親、地藏……）是日本的，神州地圖不觸發：進圖那一下先把冷卻墊高，跑完再還原 */
  (function hkEv() { const EV = G.EV; if (!EV || !EV.enter) return G.WAIT(hkEv, 100); const e0 = EV.enter;
    EV.enter = function (id) { if (!SCN[id]) return e0.call(EV, id); const c = EV.cool; EV.cool = 2; try { return e0.call(EV, id); } finally { EV.cool = c; } }; })();

  /* 物件：[地圖, 圖, x, y（底部中心）, 條件] */
  /* r3.772.0：地圖狀態圖（SZV2_01）：劇情進行到那一段就換背景（a/m/<圖>_<狀態>.webp，構圖同原圖、可走範圍沿用）；在圖裡旗標變了也會換（先載好再換，不會黑一下）
   *   SZ27 醉仙湖滿月薄冰＝第十二段滿月那晚到天亮；SZ34 九黎寨深夜＝第八段夜路那一場 */
  /* r3.775.0（SZ_Redraw）：SZ12 融冰重畫版啟用（後湖化開、前景冰面照舊可走）＝拿到金丹後到第十段湖面重新結冰；SZ31 鐘被取走後；SZ38／SZ39 第十八段結界破到第十九段打完 */
  const BGS = { SZ12: () => F().sz_dan && !F().sz10_ice ? 'melt' : '', SZ31: () => F().sz11_bell ? 'nobell' : '', SZ38: () => F().sz18_start && !F().sz19_done ? 'broken' : '', SZ39: () => F().sz18_start && !F().sz19_done ? 'broken' : '', SZ27: () => F().sz_heart_12 && !F().sz12_tower ? 'moon' : '', SZ34: () => F().sz8_lullaby && !F().sz8_night ? 'night' : '' };
  (function bg() { const AS = G.ASSET; if (!AS || !AS.img || !G.MAPFX || !G.MAPFX.DAY) return G.WAIT(bg, 60); for (const id in G.MAPFX.DAY) BGS[id] = () => G.MAPFX.pic(id);   /* 白天、晚上各一張的地方：照時鐘（217） */ const i0 = AS.img.bind(AS);
    AS.img = function (k, src) { const fn = BGS[k]; if (!fn) return i0(k, src); const s = fn(); const im = G.IMG[k]; if (im && im._st !== s) delete G.IMG[k];
      return i0(k, s ? 'a/m/' + k + '_' + s + '.webp' : src).then(i => { if (i) i._st = s; return i; }); };
    const en0 = SC.enter; SC.enter = function (id, at) { AXE.on = 0; const fn = BGS[id]; if (fn) { const d = G.D.scenes[id], im = G.IMG[id]; if (d && d._ready && (!im || im._st !== fn())) d._ready = false; } return en0.call(this, id, at); };
    let busy = 0; setInterval(() => { const id = SC.id, fn = BGS[id]; if (!fn || busy || SC.trans) return; const s = fn(), im = G.IMG[id]; if (!im || im._st === s) return; busy = 1;
      const tmp = new Image(); tmp.onload = () => { busy = 0; if (SC.id !== id) return; tmp._st = s; const old = SC.img; G.IMG[id] = tmp; SC.img = tmp; if (G.MAPFX.DAY[id]) { SC.P3.fadeFrom(old); G.MAPFX.swapped(); } }; tmp.onerror = () => { busy = 0; }; const b9 = (G.EXPLORE && G.EXPLORE.IMG[id]) || id; tmp.src = 'a/m/' + b9 + (s ? '_' + s : '') + '.webp?v=' + G.VER; }, 500); })();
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
  (function hk() { const OC = G.OCC; if (!OC || !OC.add) return G.WAIT(hk, 80); const oa = OC.add.bind(OC);
    OC.add = function (Ls) { oa(Ls); if (!SCN[SC.id]) return; for (const o of O) if (on(o)) Ls.push({ y: FLAT[o[1]] ? -1e6 : o[3], oc: { fn: () => drawO(o) } }); }; })();
  /* 只在進圖時載該圖的物件（不在開機時全載，避免拖慢） */
  function preO(id) { for (const o of O) if (o[0] === id) img(o[1]); }

  /* 荒漠傳點（SZ24）：旗標 sz_portal 後石圈亮起；站上去 → 真綠洲 SZ26（回程落在石圈旁） */
  setInterval(() => { try { if (SC.id !== 'SZ24' || SC.trans || !f('sz_portal') || (G.DLG && G.DLG.active())) return;
    if (Math.hypot(G.H.x - 867, (G.H.y - 620) * 1.6) < 60) SC.trans = { t: 0, to: 'SZ26', at: null }; } catch (x) {} }, 200);

  /* 神州大陸不顯示本傳、外傳的世界事件與世界頭目（終章另寫）：在 SZ 地圖時視為「沒有世界事件」，公告不跳 */
  (function wev() { const EV = G.EV, UI = G.UI; if (!EV || !EV.world || !EV.worldText || !UI || !UI.banner) return G.WAIT(wev, 100);
    const inSZ = () => !!(SC.id && SCN[SC.id]);
    const w0 = EV.world; EV.world = function () { return inSZ() ? { k: null, until: 0 } : w0.apply(this, arguments); };
    const t0 = EV.worldText; EV.worldText = function () { return inSZ() ? '暫無' : t0.apply(this, arguments); };
    const g0 = EV.goWorld; EV.goWorld = function () { return inSZ() ? UI.toast('神州大陸目前沒有世界事件') : g0.apply(this, arguments); };
    const b0 = UI.banner; UI.banner = function (t) { if (inSZ() && /^世界(事件|頭目現身)/.test(t || '')) return; return b0.apply(this, arguments); }; })();

  /* 測試用 */
  G.SZM = { IDS, SCN, _img: n => img(n),
    go(id) { if (!G.D.scenes[id]) return; SC.trans = { t: 0, to: id, at: null }; },
    boss(id) { const B = G.BOSS; if (!B) return; B.load(id).then(() => { const c = (SC.def.nodes && SC.def.nodes.center) || [G.H.x, G.H.y]; B.start(id, { x: Math.min(1500, G.H.x + G.HERO_H * 3), y: c[1], lv: Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) + 2) }); }); } };
}));

/* ■ 349_sz_folk
 * 說明    : 一、百姓（a/p/n_sz_folk_*，出圖方第 1～3 批）：照 2026-12-16_0120_SZ_FOLK_ART_PROMPT 的據點表放進 8 個據點。
 *              走 20_npc（G.AMB）原本的配置：h＝走動的人、s＝商店（雜貨 goods／藥 med／兵器 smith）；專屬動作由 20_npc 隨機播。
 *              職業台詞、地點台詞、路人對話都用神州專用的（進神州地圖時換掉日本那套路人對話，離開換回）。
 *           二、驛站：據點擺馬車（n_sz_carriage）＋車夫；琅琊港、湖岸客棧另有渡船（湖岸客棧畫在水面上；琅琊港船停在碼頭外，只放船夫）。
 *              點車夫／船夫：搭馬車（渡船）／送我去任務的地方／不了。出發：甩鞭（撐篙）→ 車船往右駛出 → 換圖。
 *              去過的據點才會出現在目的地；測試頁旗標 sz_t_all＝全部開放。附近有妖怪、頭目戰時不能搭。
 *           三、半身像：雜貨商、藥師、鐵匠、驛站車夫、渡船船夫、客棧老闆娘（a/bust/bust_sz_folk_*）。
 *           四、人物編號：CH＝預設半身像（名字對到這張）；ALT＝同一人的另一張（洛千機冷笑 luo_qianji_sneer、屠剛附身 sz_tu_gang_possessed），台詞寫 who:'luo_qianji_sneer' 才用。
 * 介面    : G.SZF = { TOWN, POST, open(id), ride(to, kind) }
 * 依賴    : 20_npc（G.AMB、G.NPCD、G.SHOPTALK）、348_sz_maps（G.SZM.SCN）、48_occlude（OCC.add 排序）、05_dialog（DLG.BN）
 */
G.MOD(3150, '349_sz_folk', (function () {
  'use strict';
  const SC = G.SC, A = G.ANIM, ctx = G.ctx, F = G.FN.flags, D = G.NPCD;
  if (!D || !G.AMB) return;
  const u = k => 'n_sz_folk_' + k;

  /* ---------- 名字／職業（職業＝神州專用台詞組） ---------- */
  const NM = G.DATA['349_sz_folk'].NM;
  for (const k in NM) D.UNIT[u(k)] = NM[k];
  D.UNIT.n_sz_carriage = ['驛站馬車']; D.UNIT.n_sz_frontier_soldier = NM.frontier;   /* r3.771.0：戍卒換成拒馬關官兵的圖（Chara03） */ D.UNIT.n_sz_ferry = ['渡船'];
  /* ---------- 人物編號＝半身像編號（202_ids 在載入時就建好表，這裡另外補進 G.ID，台詞可寫 who:'luo_qianji'） ---------- */
  const CH = G.DATA['349_sz_folk'].CH;
  /* 同一人另一張半身像（劇情指定才用）：洛千機冷笑、屠剛附身——編號不同、名字相同，不搶預設 */
  const ALT = { luo_qianji_sneer: '洛千機', sz_tu_gang_possessed: '屠剛', linghan_fake: '女仙', li_suxin_possessed: '黎素心', sz_folk_hunter: '獵戶', sz_folk_fisher: '漁夫', sz_jiuli_oldman: '老人' };   /* r3.771.0：獵戶、漁夫名字跟道場任務重複 → 只用編號叫 */
  (function reg() { const BN = G.DLG && G.DLG.BN, ID = G.ID; if (!BN) return;
    for (const id in CH) { BN[CH[id]] = id; if (ID) { ID.CH[id] = { id, n: CH[id], bust: id, names: [CH[id]] }; ID.NM[CH[id]] = id; } }
    if (ID) for (const id in ALT) ID.CH[id] = { id, n: ALT[id], bust: id, names: [] }; })();

  /* ---------- 劇情人物演完以後都住下來（349 表 STAY）：跟居民同一套走動、聊天；有新劇情要用就是他本人（原本演完就不見了） ---------- */
  const DW = {}; let dwId = null; const dn9 = s => s.split('|').some(q => !!(G.QST && G.QST.isDone(q)));
  setInterval(() => { try { if (SC.trans || !G.AMB.dwell || !G.QST) return; if (dwId !== SC.id) { dwId = SC.id; for (const k in DW) delete DW[k]; }
      for (const [map, un, name, from, to, R9, ex] of G.DATA['349_sz_folk'].STAY) { if (map !== SC.id) continue; const k = 'stay_' + un, ok = dn9(from) && !(to && (to[0] === '*' ? F()[to.slice(1)] : dn9(to))), o = DW[k] || (DW[k] = { id: k, u: un, name, R: R9, ex }); o.ok = o.ok || ok; }
      for (const k in DW) { const o = DW[k], ok = o.ok; o.ok = 0; if (ok || o.on) G.AMB.dwell(o, ok); } } catch (x) { console.warn('stay', x); } }, 400);

  /* ---------- 各據點配置（照據點表） ---------- */
  const SHOP3 = id => [[u('grocer'), 'goods_' + id], [u('herbalist'), 'med_' + id], [u('smith'), 'smith_' + id]];
  const CAST = {
    SZ01: { h: [u('fisher'), u('netwife'), u('dockman'), u('soldier')], s: SHOP3('sz01') },
    SZ04: { h: [u('scholar'), u('soldier'), u('lady')], s: SHOP3('sz04') },
    SZ05: { h: [u('scholar'), u('constable'), u('storyteller'), u('lady')], s: [[u('grocer'), 'goods_sz05']] },
    SZ11: { h: [u('hunter')] },
    SZ14: { h: [u('herbfarmer'), u('herbgirl'), u('villageelder')], s: SHOP3('sz14') },
    SZ22: { h: ['n_sz_frontier_soldier', u('westtrader'), u('cameleer')], s: SHOP3('sz22') },
    SZ28: { h: [u('innkeeper'), u('waiter'), u('drinker'), u('fisher')], s: SHOP3('sz28') },
    SZ34: { h: [u('jiuli_hunter'), u('jiuli_weaver'), u('jiuli_child')], s: SHOP3('sz34') },
    SZ38: { h: [u('herder'), u('highland_woman'), u('highland_elder')], s: SHOP3('sz38') } };
  Object.assign(D.CAST, CAST);

  /* ---------- 台詞（神州專用） ---------- */
  const R = (...L) => L.map(t => [1, 99, t]);
  /* r3.811.0：分段台詞（前期／中期／通關後）與三種店各自的台詞放在 a/text/npc_daily.json（66_lines 開機時覆蓋）；這裡只留基本句當後備 */
  const RN = (...L) => L.map(t => [12, 99, t]);   /* 地點台詞：也算本章台詞，跟分段台詞一起輪流 */
  Object.assign(D.ROLE, {
    sz_shop: R('東邊來的客人？難得。看看貨吧，價錢好商量。', '最近路上不太平，進貨要多繞好幾天。', '出門在外，傷藥、乾糧都別省。'),
    sz_post: R('官道、山路、水路，我都跑過。想去哪裡，說一聲。', '馬認得路，人反倒容易迷。', '去過的地方，我都能再送你一趟。'),
    sz_city: R('天京的城門一天只開兩次，誤了時辰就得在外面過夜。', '聽說山裡的賊寨越來越大膽了。', '說書的講的那些兇獸，最近好像真的有人看到。'),
    sz_guard: R('沒有通關文書的，一律不准進城。', '巡了一整夜，連個影子都沒有。……這樣最好。', '夜裡別出城，路上的東西不是人。'),
    sz_port: R('你們是坐那艘大船來的吧？那種船，我這輩子第一次看到。', '海上起霧的時候，誰也不敢出港。', '今天的漁獲還行。要是天天這樣就好了。'),
    sz_herb: R('這山裡的藥草，認不得的千萬別碰。', '神農架的樹，比天京的城牆還老。', '村裡的人都在等神女醒過來。'),
    sz_snow: R('長白山的雪，一年到頭都不會化。', '天池那邊別走太近，冰面看著結實，底下可不一定。'),
    sz_west: R('過了拒馬關，就是看不到邊的沙。', '駝隊走一趟西邊，要好幾個月。', '荒漠裡看到綠洲，先別高興。'),
    sz_inn: R('客官裡面坐，酒是剛溫好的。', '湖上的月亮，滿月那晚最好看。', '有個劍客天天來喝，喝完就睡，醒了又喝。'),
    sz_jiuli: R('這裡是九黎的寨子。外人來，要先拜過祖靈。', '聖母說，最近的風聞起來不對。', '祭祀地那邊，大人不讓我們靠近。'),
    sz_high: R('這裡離天很近，說話要輕一點。', '從山口來的路很難走吧？先喝口熱的。', '經幡被風吹動的時候，就是在替人祈福。') });
  D.ROLE.sz_shop_g = D.ROLE.sz_shop_h = D.ROLE.sz_shop_s = D.ROLE.sz_shop;
  Object.assign(D.PLACE, {
    SZ01: RN('琅琊港的船，往東可以到很遠的地方。'), SZ04: RN('再往前就是天京的城門了。'), SZ05: RN('天京城裡，什麼東西都買得到。'),
    SZ14: RN('神農架入口村，進山前最後一個落腳的地方。'), SZ22: RN('拒馬關守著西北的門戶。'), SZ28: RN('醉仙湖，連神仙都會喝醉的湖。'),
    SZ34: RN('九黎寨的人，世世代代守著這片地。'), SZ38: RN('香格里拉，聽說是神仙住的地方。') });
  const CONV_SZ = [
    { p: [1, 99], l: [[0, '今天吃什麼？'], [1, '還能吃什麼，昨天剩的餅。'], [0, '……我也是。']] },
    { p: [1, 99], l: [[0, '聽說官道又有人被搶了。'], [1, '又是山上那群賊？'], [0, '不只。有人說，看到長著翅膀的老虎。']] },
    { p: [1, 99], l: [[0, '那幾個東邊來的人，穿的衣服好怪。'], [1, '噓，人家聽得到。'], [0, '……我是說，挺好看的。']] },
    { p: [1, 99], l: [[0, '最近地常常在搖。'], [1, '我家的罈子又破了一個。'], [0, '換木桶吧。']] }];
  let conv0 = null;
  const swapConv = on => { if (on && !conv0) { conv0 = D.CONV._; D.CONV._ = CONV_SZ; } else if (!on && conv0) { D.CONV._ = conv0; conv0 = null; } };

  /* ---------- 驛站：馬車／渡船位置（x＝車船中心、y＝地面或水線）、車夫／船夫站位 ---------- */
  const TOWN = { SZ01: '琅琊港', SZ04: '天京外圍城鎮', SZ14: '神農架入口村', SZ22: '拒馬關', SZ28: '湖岸客棧', SZ34: '九黎寨', SZ38: '香格里拉' };
  const POST = {
    SZ01: { car: [1250, 410], drv: [1090, 420], boat: null, man: [1500, 392] },
    SZ04: { car: [820, 540], drv: [660, 548] },
    SZ14: { car: [1200, 545], drv: [1040, 552] },
    SZ22: { car: [600, 540], drv: [440, 548] },
    SZ28: { car: [260, 520], drv: [420, 528], boat: [1200, 452], man: [1050, 486] },
    SZ34: { car: [1230, 510], drv: [1070, 518] },
    SZ38: { car: [1250, 540], drv: [1090, 548] } };
  /* r3.797.0：區域站——送到該區第一張地圖；該區任何一張地圖走過，或那一段劇情已開始就開放（舊存檔直接補開） */
  const AREA = [['SZ05', '天京城內', ['SZ05', 'SZ43', 'SZ44'], 'sz2'], ['SZ06', '天京山道', ['SZ06', 'SZ07', 'SZ08', 'SZ09', 'SZ10'], 'sz3'], ['SZ11', '長白山雪原', ['SZ11', 'SZ12', 'SZ13'], 'sz4'],
    ['SZ17', '崑崙山下', ['SZ17', 'SZ18', 'SZ19', 'SZ20', 'SZ21'], 'sz6'], ['SZ33', '涿鹿平原', ['SZ33', 'SZ35', 'SZ35b'], 'sz8'], ['SZ27', '醉仙湖岸', ['SZ27', 'SZ29', 'SZ45'], 'sz12'],
    ['SZ40', '墨家機關谷', ['SZ40', 'SZ41', 'SZ42'], 'mo'], ['SZ36', '青藏高原', ['SZ36', 'SZ37'], 'sz16']];
  /* r3.799.0：照劇情進度開——走過、或劇情已經走到那一段（最遠開始過的終章任務＋下一段）就能搭，沒去過的新任務區也能直接去 */
  const ORD = ['sz_pre', 'sz1', 'sz1_dock', 'sz2', 'sz3', 'sz4', 'sz5', 'sz6', 'szm', 'sz7', 'sz8', 'sz9', 'sz10', 'sz11', 'mo', 'sz12', 'sz13', 'sz14', 'sz15', 'wr', 'sz16', 'sz17', 'sz18', 'sz19', 'szep'];
  const TQ = { SZ01: 'sz1', SZ04: 'sz2', SZ14: 'sz5', SZ22: 'sz7', SZ34: 'sz8', SZ28: 'sz12', SZ38: 'sz17' };
  const reach = q => { const qs = G.SAVE.data.qs || {}, Q = G.QST, o = Q && Q.by[q]; if (qs[q]) return true; if (!o) return false; const i = ORD.indexOf(q); if (ORD.slice(i + 1).some(k => qs[k])) return true; return (!o.after || [].concat(o.after).every(a => Q.isDone(a))) && (!o.need || !!o.need()); };   /* r3.800.1：不再照 ORD 順序卡（墨家是支線，沒接就把醉仙湖卡住）——開始過、後面的任務開始過、或前置任務都完成（可接）就開 */
  const areaOpen = A0 => !!(F().sz_t_all || A0[2].some(m => F()['sz_v_' + m]) || reach(A0[3]));
  const SEEN = id => 'sz_t_' + id;
  const opened = id => !!(F()[SEEN(id)] || F().sz_t_all || F()['sz_v_' + id] || (TQ[id] && reach(TQ[id])));
  const VEH = {};   /* 目前地圖上的車船：{ car:{x,y,ms,go,vx}, boat:{…} } */
  const units = ['n_sz_carriage', 'n_sz_ferry'];

  function spawnPost(id) { const P = POST[id]; for (const k in VEH) delete VEH[k]; if (!P) return;
    VEH.car = { u: 'n_sz_carriage', x: P.car[0], y: P.car[1], ms: Math.random() * 1600, go: 0, vx: 0 };
    if (P.boat) VEH.boat = { u: 'n_sz_ferry', x: P.boat[0], y: P.boat[1], ms: 0, go: 0, vx: 0 };
    for (const k of units) if (!A.get(k)) A.load(k).catch(() => {});
    G.AMB.add(u('driver'), P.drv[0], P.drv[1], { name: '驛站車夫', hold: true, pace: 1, px: P.drv[0], py: P.drv[1], R: 170, onTalk: n => talk(n, 'car'), fer: 1, ferTalk: n => talk(n || G.AMB.list.find(o => o.name === '驛站車夫'), 'car') }).then(n => { if (n) { n.face = P.drv[0] < P.car[0] ? 1 : -1; strip(n); } });
    if (P.man) G.AMB.add(u('boatman'), P.man[0], P.man[1], { name: '渡船船夫', hold: true, pace: 1, px: P.man[0], py: P.man[1], R: 170, onTalk: n => talk(n, 'boat'), fer: 1, ferTalk: n => talk(n || G.AMB.list.find(o => o.name === '渡船船夫'), 'boat') }).then(n => { if (n) { n.face = -1; strip(n); } }); }
  /* 甩鞭、撐篙只在出發時播：從隨機動作裡拿掉 */
  function strip(n) { const a = n.un && n.un.act; if (!a || n.un._sz) return; n.un._sz = { whip_up: a.whip_up, punt: a.punt }; delete a.whip_up; delete a.punt; }

  /* ---------- 對話選單 ---------- */
  const say = G.FN.say, later = f => [{ do: () => G.STORY.later(2, f) }];
  function busy() { if (G.EV && G.EV.bossLock && G.EV.bossLock()) return '頭目戰中，走不開。'; if (G.TRAVEL_BUSY) { const t = G.TRAVEL_BUSY(); if (t && !/劇情進行中/.test(t)) return t; } return null; }   /* r3.798.0：跟行旅繪圖一樣——只擋頭目戰、波次、城戰（一般野怪在場也能搭） */
  function questSpots() { const Q = G.QST, qs = G.SAVE.data.qs || {}, S = G.SZM && G.SZM.SCN, out = [];
    if (!Q || !S) return out; for (const q of Q.L) { const s = qs[q.id]; if (!s || s.done) continue; const st = q.steps && q.steps[s.s]; if (st && st.map && S[st.map] && st.map !== SC.id && !out.includes(st.map)) out.push(st.map); }
    for (const k of ORD) { const q = Q.by[k]; if (!q || qs[k] || !reach(k)) continue; const st = q.steps && q.steps[0]; if (st && st.map && S[st.map] && st.map !== SC.id && !out.includes(st.map)) out.push(st.map); }   /* r3.799.0：可接但還沒開始的終章任務，第一步的地方也列出來 */
    return out; }
  /* r3.797.0：目的地改在選單頁（頁籤：據點／區域／任務），不擠在對話框裡 */
  function talk(n, kind) { const who = n.name, b = busy(); if (b) { G.DLG.start([say(who, b)]); return; }
    G.DLG.start([say(who, kind === 'boat' ? '要搭船嗎？水路平穩，坐穩了就好。' : '要搭車嗎？要去哪裡，說一聲。'), { choice: [{ label: kind === 'boat' ? '搭渡船' : '搭馬車', then: later(() => pickPage(kind)) }, { label: '不了', then: [] }] }]); }
  const PG = { tab: 0 };
  /* r3.798.0：目的地頁改成行旅繪圖樣式——地圖縮圖卡片（頁籤：據點／區域／任務）＋下方資訊與「出發」；任務要去的據點就算還沒去過也能搭 */
  function pickPage(kind) { const M = G.MENU, RT = G.ROUTE;
    const nm = id => (G.SZM && G.SZM.SCN[id] && G.SZM.SCN[id].name) || TOWN[id] || id, boat = kind === 'boat', QS = questSpots();
    const tabs = boat ? ['據點'] : ['據點', '區域', '任務']; PG.tab = Math.min(PG.tab, tabs.length - 1); PG.pick = null;
    const list = t => { if (t === 0) return Object.keys(TOWN).filter(id => G.D.scenes[id] && (!boat || POST[id].man)).map(id => { const q = QS.includes(id), op = opened(id) || q; return { id, n: TOWN[id], ok: op && id !== SC.id, q, why: id === SC.id ? '現在' : op ? '' : '還沒去過' }; });
      if (t === 1) return AREA.filter(A0 => G.D.scenes[A0[0]]).map(A0 => { const q = A0[2].some(m => QS.includes(m)), op = areaOpen(A0) || q; return { id: A0[0], n: A0[1], ok: op && A0[0] !== SC.id, q, why: A0[0] === SC.id ? '現在' : op ? '' : '還沒去過' }; });
      return QS.map(id => ({ id, n: nm(id), ok: true, q: true, why: '' })); };
    /* r3.827.0：水墨頁——左分頁據點／區域／任務，中間地圖縮圖牆（可捲），下面是選中的地方與出發 */
    const IP = G.INKP; IP.open({ icon: 'journey', title: boat ? '渡船' : '驛站馬車', host: boat ? 'sz_folk_boatman' : null, stat: () => ['現在', (G.D.scenes[SC.id] && G.D.scenes[SC.id].name) || nm(SC.id)], tabs: () => tabs.length > 1 ? tabs.map((t, i) => ({ t, on: i === PG.tab, dot: i === 2 && QS.length > 0, f: () => { PG.tab = i; PG.pick = null; M.scroll.inkst = 0; } })) : [], draw(a) { const c = G.ctx, C = IP.C, z = a.z, U = M.ui, L = list(PG.tab), hy = Math.max(a.y + 14 * z, a.brush(a.x + 14 * z) - 2);
        const top = IP.head('要去哪裡', a.x, hy, Math.min(a.w * .5, 260 * z)), bh = IP.BH(), fy = a.bot - bh - 6 * z, vh = fy - top - 10 * z, gap = 12 * z, COLS = Math.max(3, Math.min(5, Math.floor(a.w / (150 * z)))), cw = (a.w - gap * (COLS - 1)) / COLS, nh = 24 * z * Math.max(1, G.FS0() * .95), rows = Math.ceil(L.length / COLS), chh = Math.min(cw * .5, rows === 2 ? (vh - 6) / 2 - nh : 1e9), rh = chh + nh;
        if (!PG.pick || !L.some(o => o.id === PG.pick)) PG.pick = (L.find(o => o.ok) || L[0] || {}).id;
        if (!L.length) { IP.txt(PG.tab === 2 ? '目前沒有要去辦事的地方。' : '還沒有可以去的地方。', a.x + a.w / 2, a.y + a.h / 2, 15, C.sub, 'center'); return; }
        const off = U.scrollArea('inkst', a.x, top, a.w, vh, rows * rh + 4), tag = (x, y, t, col) => { const w = IP.wid(t, 10, 700) + 9 * z; c.fillStyle = col; G.rr(x, y, w, 15 * z, 2); c.fill(); IP.txt(t, x + w / 2, y + 8 * z, 10, C.cream, 'center', 700); return w + 3 * z; }; U.clip(a.x - 4, top, a.w + 8, vh);
        L.forEach((o, i) => { const px = a.x + (i % COLS) * (cw + gap), py = top + 4 + off + Math.floor(i / COLS) * rh, pk = o.id === PG.pick, vis = o.why !== '還沒去過'; if (py > top + vh || py + rh < top) return; const im = vis && RT && RT.thumb ? RT.thumb(o.id) : null;
          if (pk) { c.strokeStyle = C.red; c.lineWidth = 2 * z; c.strokeRect(px - 1, py - 1, cw + 2, chh + 2); } c.save(); c.beginPath(); c.rect(px, py, cw, chh); c.clip(); if (im) { const s2 = Math.max(cw / im.width, chh / im.height); c.drawImage(im, px + (cw - im.width * s2) / 2, py + (chh - im.height * s2) * .12, im.width * s2, im.height * s2); if (!o.ok) { c.fillStyle = 'rgba(236,214,186,.5)'; c.fillRect(px, py, cw, chh); } } else { c.fillStyle = vis ? 'rgba(90,66,46,.35)' : 'rgba(60,44,32,.5)'; c.fillRect(px, py, cw, chh); if (!vis) IP.txt('未踏', px + cw / 2, py + chh / 2 + 1, 15, C.cream, 'center', 900); } c.restore();
          let tx = px + 4; if (o.why === '現在') tx += tag(tx, py + 4, '現在', '#2F6B8C'); if (o.q) tag(tx, py + 4, '任務', '#A8741C');
          if (pk) IP.brush('red', px - 4 * z, py + chh + 2 * z, cw + 6 * z, rh - chh - 5 * z, 18 * z, ''); IP.fit(o.n, px + 5 * z, py + chh + (rh - chh) / 2 + 1, cw - 8 * z, 13, pk ? C.cream : vis ? C.ink : C.dim, 'left', pk ? 900 : 700);
          const t0 = Math.max(py, top), b0 = Math.min(py + rh, top + vh); if (b0 > t0) M.hits.push({ x: px, y: t0, w: cw, h: b0 - t0, f: () => { PG.pick = o.id; } }); }); c.restore(); IP.more(a.x + a.w / 2, top + vh, -off + vh < rows * rh - 4);
        const o = L.find(q => q.id === PG.pick); if (!o) return; const sc = (G.SZM && G.SZM.SCN[o.id]) || {}, bw = Math.min(176 * z, a.w * .34); IP.line(a.x, fy - 5 * z, a.w);
        const lb = o.why === '還沒去過' ? '還沒去過' : (TOWN[o.id] ? '據點　可以休息、補給' : '區域 Lv ' + (sc.lv || '?')) + (o.q ? '　任務要去的地方' : PG.tab === 1 ? '　沒有車站，回程走到附近據點' : ''); IP.fit(o.n, a.x + 2, fy + bh * .28, a.w - bw - 14 * z, 17, C.ink, 'left', 900); IP.fit(lb, a.x + 2, fy + bh * .8, a.w - bw - 14 * z, 12, C.sub, 'left', 700, 9);
        IP.btn(a.x + a.w - bw, fy, bw, bh, o.ok ? '出發　〉' : o.why === '現在' ? '就在這裡' : '還沒去過', () => { if (!o.ok) return G.UI.toast(o.why === '現在' ? '已經在這裡了' : '還沒去過那裡'); const b = busy(); if (b) return G.UI.toast(b); M.close(); G.STORY.later(4, () => ride(o.id, kind)); }, o.ok ? 'main' : 'off'); } }); }

  /* ---------- 出發：甩鞭／撐篙 → 往右駛出 → 換圖 ---------- */
  let riding = 0;
  function ride(to, kind) { if (riding > G.t || !G.D.scenes[to]) return; const b = busy(); if (b) return G.UI.toast(b); riding = G.t + 240;   /* r3.803.1：以時間鎖代替 later 解鎖（換場會清空 later，舊寫法搭一次後就再也搭不了） */
    const V = kind === 'boat' ? (VEH.boat || null) : VEH.car, who = G.AMB.list.find(n => n.u === u(kind === 'boat' ? 'boatman' : 'driver'));
    if (who && who.un && who.un._sz) { const k = kind === 'boat' ? 'punt' : 'whip_up', a = who.un._sz[k]; if (a) { who.un.act[k] = a; who.act = k; who.ms = 0; who.st = 'act'; who.face = 1; } if (kind === 'boat' && V) { who.x = V.x + 70; who.y = V.y - 2; V.rider = who; } }   /* 船夫跳上船尾撐篙，跟著船走 */
    G.UI.toast(kind === 'boat' ? '渡船離岸了……' : '馬車出發了……');
    G.STORY.later(30, () => { if (V) { V.go = 1; V.ms = 0; } });
    const P2 = POST[to], sc2 = G.D.scenes[to], cn = sc2 && sc2.nodes && (sc2.nodes.center || sc2.nodes.start), at = P2 ? (kind === 'boat' && P2.man ? [P2.man[0] - 40, P2.man[1] + 70] : [P2.drv[0] + 30, P2.drv[1] + 80]) : cn ? [cn[0], cn[1]] : null;   /* 區域站：地圖中央（不落在傳送點上） */   /* 到站：站在車夫（船夫）旁邊 */
    G.STORY.later(80, () => { SC.trans = { t: 0, to, at }; }); }

  /* ---------- 畫車船（跟人物一起排前後） ---------- */
  function drawV(v) { const un = A.get(v.u); if (!un || !un.act) return; const rec = un.act[v.go ? 'go' : 'idle'] || un.act.idle; if (!rec) return;
    const s = SC.depth(v.y), sc = G.HERO_H * 0.96 * s / (un.refH || 132), fr = A.frameAt(rec, v.ms);
    if (v.u === 'n_sz_carriage') { ctx.fillStyle = 'rgba(30,20,10,.26)'; ctx.beginPath(); ctx.ellipse(v.x, v.y, 120 * s, 12 * s, 0, 0, 6.283); ctx.fill(); }
    A.draw(un, fr, v.x, v.y, sc, false, 1); }
  (function hk() { const OC = G.OCC; if (!OC || !OC.add) return G.WAIT(hk, 80); const oa = OC.add.bind(OC);
    OC.add = function (Ls) { oa(Ls); if (!POST[SC.id]) return; for (const k in VEH) { const v = VEH[k]; Ls.push({ y: v.y, oc: { fn: () => drawV(v) } }); } }; })();
  (function tick() { const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); for (const k in VEH) { const v = VEH[k]; v.ms += 1000 / 60; if (v.go) { v.vx = Math.min(v.vx + 0.12, 4.2); v.x += v.vx; if (v.rider) { v.rider.x += v.vx; v.rider.hx = v.rider.x; } } } }; })();

  /* ---------- 進圖 ---------- */
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { const sz = !!(G.SZM && G.SZM.SCN && G.SZM.SCN[id]); swapConv(sz); const r = en0.apply(this, arguments);
    if (TOWN[id] && !F()[SEEN(id)]) { F()[SEEN(id)] = 1; G.SAVE.markDirty(); }
    if (sz && !F()['sz_v_' + id]) { F()['sz_v_' + id] = 1; G.SAVE.markDirty(); }
    spawnPost(id); return r; };
}));

/* ■ 354_sz_wev
 * 說明    : 一、開放：「一個月」結束（szm_done）後；只在神州地圖出現（本傳、外傳的世界事件照舊只在原本的地圖）。
 *              每 10 分鐘輪替一次、同類型不連續；只挑去過的地圖。右上提醒、點了傳送都照原本的世界事件。
 *           二、六種：
 *              防衛・兇獸侵村（天京外圍城鎮、神農架入口村、九黎寨）：3 波＋精英。
 *              防衛・沙鬼攻關（拒馬關）：8 波沙鬼兵；第 3、6 波多一隻沙鬼百夫長；第 8 波旱魃收尾；蒙驍＋官兵 4 名出城迎戰；
 *                   關門耐久（沒人擋的沙鬼會往關門推，貼到門上就扣耐久），歸零＝失敗。
 *              剿滅・沙鬼兵營（關下山谷、西北荒漠）：3 波＋百夫長。
 *              救援・官兵圍攻精英（外圍官道、關下山谷）：4 名官兵圍攻強化精英；官兵全倒＝失敗。
 *              奪還・水虎搶珠（醉仙湖岸）／魑魅搶祭品（涿鹿平原）：150 秒內打退 2 波。
 *              護送・商隊（外圍官道、西北荒漠）：車往右走（主角離太遠會停），路上 3 次埋伏；車耐久歸零＝失敗，到達依耐久給獎勵。
 *           三、世界頭目：每 30 分鐘宣告一次、15 分鐘內有效：饕餮、檮杌（放大＋血 ×25），以及打倒過的終章頭目幻影（夔王、九嬰、相柳、修蛇）。
 * 存檔    : G.SAVE.data.szw { k, map, until, done, last }、szwb { id, map, n, until, next, done }
 * 依賴    : 22_event（EV.WEV／H／world／tryWorld／enter）、348_sz_maps（G.SZM.SCN、EV.world 在神州時的處理）、281_mapally（G.MALLY）、
 *           349_sz_folk（n_sz_carriage）、26_boss（B.start）、351（G.SZZY.open：打倒過的頭目）
 */
G.MOD(3200, '354_sz_wev', (function boot() {
  'use strict';
  const EV = G.EV; if (!EV || !EV.WEV || !EV.H || !EV.world || !G.SZM || !G.SZM.SCN || !G.STORY || !G.OCC) return G.WAIT(boot, 100);
  const X = EV.H, WEV = EV.WEV, SC = G.SC, H = G.H, A = G.ANIM, S = G.FN.save, F = G.FN.flags, AM = G.AMB;
  const nm = G.FN.mapName, rnd = G.FN.pick, HK = G.FN.hhAt;
  const inSZ = () => !!(SC.id && G.SZM.SCN[SC.id]), open = () => !!F().szm_done;
  const elx = (n, x, y, life) => { try { G.YSK.ELFX.go({ x, y, face: 1 }, n, x, y, { g: 1 }, life || 30); } catch (_) {} };
  const SG = ['sz_shagui_blade', 'sz_shagui_bow', 'sz_shagui_rider'];
  const foesAt = id => ((G.SZM.SCN[id] || {}).foes || []).filter(X.has);
  const eliteOf = L => { const e = L.map(t => t + '_elite').find(X.has); return e || L[0]; };

  /* ---------- 一、六種事件（掛進 WEV；need＝false：本傳的輪替不會抽到） ---------- */
  const D = {
    sz_invade: { n: '兇獸侵村', T: '防衛', maps: ['SZ04', 'SZ14', 'SZ34'], d: m => '山海經的兇獸攻進了「' + nm(m) + '」！', start(c) {
        const src = { SZ04: 'SZ03', SZ14: 'SZ15', SZ34: 'SZ33' }[SC.id] || 'SZ03', f = foesAt(src).length ? foesAt(src) : ['sz_zheng', 'sz_bo'];
        AM.list.forEach(n => { if (!n.an && Math.random() < 0.5) AM.bubble(n, rnd(['救命啊！', '妖怪進村了！', '快把門關上！']), 140); });
        X.waves(c, [[f, 6], [f, 8], [f, 5, { elite: eliteOf(f), ek: 7 }]], () => { X.reward(c, 4, 2, 3); X.finish(c, '守住了' + nm(SC.id), '妖玉 +3');
          AM.list.forEach(n => { if (!n.an && Math.random() < 0.5) AM.bubble(n, rnd(['得救了！', '謝謝你們！', '今晚加菜！']), 140); }); });
        c.obj = () => '兇獸侵村（第 ' + (c.wi + 1) + '／3 波）'; } },
    sz_pass: { n: '沙鬼攻關', T: '防衛', maps: ['SZ22'], d: () => '沙鬼兵又來攻拒馬關了！', start(c) { passStart(c); } },
    sz_camp: { n: '沙鬼兵營', T: '剿滅', maps: ['SZ23', 'SZ24'], d: m => '沙鬼兵在「' + nm(m) + '」紮了營', start(c) { const p = X.spot(280, 420);
        X.waves(c, [[SG, 7, { cx: p[0], cy: p[1] }], [['sz_shagui_bow', 'sz_shagui_rider'], 8, { cx: p[0], cy: p[1] }], [SG, 5, { cx: p[0], cy: p[1], elite: 'sz_shagui_rider', ek: 8, onE: e => { e.name = '沙鬼百夫長'; } }]],
          () => { X.reward(c, 4, 2, 3); X.finish(c, '剿滅沙鬼兵營', '妖玉 +3'); });
        c.obj = () => '沙鬼兵營（第 ' + (c.wi + 1) + '／3 波）'; } },
    sz_bandit: { n: '山賊殘部', T: '剿滅', maps: ['SZ06', 'SZ07'], d: m => '黑虎寨的殘黨又在「' + nm(m) + '」聚起來了', start(c) { const p = X.spot(260, 420), B = X.BANDIT;   /* r3.781.0：先借本傳的山賊圖 */
        X.waves(c, [[B, 7, { cx: p[0], cy: p[1] }], [['bandit_archer', 'bandit_axe'], 8, { cx: p[0], cy: p[1] }], [B, 5, { cx: p[0], cy: p[1], elite: 'bandit_leader', ek: 8, onE: e => { e.name = '殘黨頭目'; } }]],
          () => { X.reward(c, 4, 2, 3); X.finish(c, '剿滅山賊殘部', '妖玉 +3'); });
        c.obj = () => '山賊殘部（第 ' + (c.wi + 1) + '／3 波）'; } },
    sz_rescue: { n: '官兵圍攻精英', T: '救援', maps: ['SZ03', 'SZ23'], d: m => '「' + nm(m) + '」的官兵正在圍攻一隻大妖怪', start(c) { rescueStart(c); } },
    sz_snatch: { n: '搶回寶物', T: '奪還', maps: ['SZ27', 'SZ33'], d: m => m === 'SZ27' ? '水虎搶走了鮫人的珠子！' : '魑魅搶走了九黎的祭品！', start(c) { snatchStart(c); } },
    sz_escort: { n: '護送商隊', T: '護送', maps: ['SZ03', 'SZ24'], d: m => '商隊要穿過「' + nm(m) + '」，需要人護送', start(c) { escortStart(c); } } };
  for (const k in D) WEV[k] = Object.assign({ need: () => false }, D[k]);

  /* 沙鬼攻關 */
  function passStart(c) { const gx = 260, gy = 660; c.gate = 100; c.ally = [];
    const sold = [['n_sz_meng_xiao', '蒙驍', 1.6], ['n_sz_frontier_soldier', '官兵', 1], ['n_sz_frontier_soldier', '官兵', 1], ['n_sz_frontier_soldier', '官兵', 1], ['n_sz_frontier_soldier', '官兵', 1]];
    if (G.MALLY) sold.forEach(([u, n, k], i) => { try { c.ally.push(G.MALLY.spawn({ map: SC.id, u, x: 420 + i * 40, y: 600 + (i % 2) * 70, lv: c.lv, hpK: 2 * k, atkK: 0.6 * k, leash: G.HERO_H * 10, name: n })); } catch (_) {} });
    G.DLG.start(G.LN('354_sz_wev.1'));
    const W = []; for (let i = 0; i < 8; i++) { const o = { cx: 1450, cy: 650, r0: 60, r1: 200 }; if (i === 2 || i === 5) Object.assign(o, { elite: 'sz_shagui_rider', ek: 5, lvUp: 0, onE: e => { e.name = '沙鬼百夫長'; } });
      if (i === 7) Object.assign(o, { elite: X.has('hanba') ? 'hanba' : 'sz_shagui_rider', ek: 14, onE: e => { e.name = '旱魃'; e.boss = true; e.ratio *= 1.4; elx('drought', e.x, e.y, 60); G.UI.banner('旱魃', '沙鬼的舊主……全場變熱了'); G.DLG.start(G.LN('354_sz_wev.2')); } });
      W.push([SG, i === 7 ? 4 : 10, o]); }
    if (F().szy_zhuyan) W.splice(3, 1);   /* 355：朱厭結緣＝少一波 */
    X.waves(c, W, () => { X.reward(c, 6, 3, 5); X.finish(c, '守住拒馬關', '妖玉 +5'); G.DLG.start(G.LN('354_sz_wev.3')); });
    c.obj = () => '沙鬼攻關（第 ' + (c.wi + 1) + '／' + W.length + ' 波）　關門耐久 ' + Math.max(0, Math.ceil(c.gate)) + '%';
    c.step = () => { if (c.done) return; const cap = new Map();   /* 每名官兵最多擋住 1 隻；擋不住的沙鬼會往關門推 */
      for (const e of G.E) { if (!e.ev || e.st === 'dead' || e.hp <= 0 || e.boss) continue;
        const al = c.ally.find(a => a && a.hp > 0 && Math.hypot(a.x - e.x, a.y - e.y) < HK(e.y) * 1.6 && (cap.get(a) || 0) < 1); if (al) cap.set(al, (cap.get(al) || 0) + 1);
        const far = Math.hypot(e.x - H.x, e.y - H.y) > HK(e.y) * 2 && !al;
        if (far && e.st === 'walk' && !e.mv) { const nx = e.x - 1.6; if (nx > gx + 40 && SC.walkable(nx, e.y)) { e.x = nx; e.face = -1; } }
        if (e.x < gx + 120) { c.gate -= 0.012; if (G.t % 45 === 0) elx('wall_impact', gx + 40, gy, 20); } }
      if (c.gate <= 0) { X.fail(c, '關門被攻破了'); for (const e of G.E) if (e.ev && e.st !== 'dead') { e.hp = 0; e.st = 'dead'; } } }; }
  /* 救援 */
  function rescueStart(c) { const p = X.spot(240, 340), f = foesAt(SC.id).length ? foesAt(SC.id) : SG; c.sold = []; c.obj = () => '救援：打倒精英（官兵 ' + c.sold.filter(s => s && s.hp > 0).length + '／4）';
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.4, x = p[0] + Math.cos(a) * 130, y = p[1] + Math.sin(a) * 50, q = (SC.snap && SC.snap(x, y, 'walk', 120)) || [x, y];
      if (G.MALLY) try { c.sold.push(G.MALLY.spawn({ map: SC.id, u: 'n_sz_frontier_soldier', x: q[0], y: q[1], lv: c.lv, hpK: 2, atkK: 0.6, mortal: 1, leash: G.HERO_H * 9, face: q[0] < p[0] ? 1 : -1, name: '官兵' })); } catch (_) {} }
    X.load([eliteOf(f)]).then(() => { if (EV.cur !== c) return; const e = X.elite(G.spawnOni(p[0], p[1], 30, c.lv + 3, eliteOf(f)), 5); e.ev = 1; c.boss = e; c.spawned = 1; });
    G.DLG.start(G.LN('354_sz_wev.4'));
    c.step = () => { if (c.done || !c.spawned) return; const live = c.sold.filter(s => s && s.hp > 0).length;
      if (c.boss.st === 'dead' || c.boss.hp <= 0) { X.reward(c, 2.5 + live * 0.5, 2, 2 + live); X.finish(c, '救援成功', '官兵 ' + live + ' 名平安・妖玉 +' + (2 + live)); return; }
      if (c.sold.length && !live) { c.boss.hp = 0; c.boss.st = 'dead'; X.fail(c, '官兵都倒下了，大妖怪帶傷逃走'); } }; }
  /* 奪還 */
  function snatchStart(c) { const lake = SC.id === 'SZ27', f = lake ? ['sz_shuihu'] : ['sz_chimei'], who = lake ? 'n_sz_jiao_girl' : 'n_sz_jiuli_elder', wn = lake ? '鮫人少女' : '九黎長老';
    const p = X.spot(160, 260); AM.add(who, p[0], p[1], { hold: 1, name: wn }).then(n => { if (n) { c.npc = n; AM.bubble(n, lake ? '珠子被搶走了！' : '祭品……被搶走了！', 160); } });
    c.t0 = G.t; c.obj = () => '奪還：' + Math.max(0, 150 - Math.floor((G.t - c.t0) / 60)) + ' 秒內打退（第 ' + (c.wi + 1) + '／2 波）';
    X.waves(c, [[f, 7], [f, 5, { elite: eliteOf(f), ek: 5, onE: e => { e.name = lake ? '水虎頭目' : '魑魅頭目'; } }]], () => { X.reward(c, 3.5, 2, 3);
      try { if (G.ITEMS) G.ITEMS.add(lake ? 'sz_pearl' : 'sz_specialty', 1); } catch (_) {}
      if (c.npc) AM.bubble(c.npc, lake ? '珠子回來了！謝謝你們！' : '祖先保佑……謝謝。', 180); X.finish(c, '搶回來了', '妖玉 +3'); });
    c.step = () => { if (!c.done && G.t - c.t0 > 150 * 60) { for (const e of G.E) if (e.ev && e.st !== 'dead') { e.hp = 0; e.st = 'dead'; } X.fail(c, lake ? '水虎帶著珠子逃進湖裡了' : '魑魅帶著祭品跑了'); } }; }
  /* 護送 */
  const CART = { on: 0, x: 0, y: 0, ms: 0, go: 0 };
  function escortStart(c) { const w = SC.def.w || 1672, y = 680; Object.assign(CART, { on: 1, x: 140, y, ms: 0, go: 0, hp: 100, end: w - 160 }); if (!A.get('n_sz_carriage')) A.load('n_sz_carriage').catch(() => {});
    const spare = F().sz_tugang && F().sz_tugang !== 'kill'; c.amb = spare ? [0.4, 0.8] : [0.3, 0.6, 0.85]; c.ai = 0; c.keepSpawn = 0; c.esc = 1;
    G.DLG.start(spare ? G.LN('354_sz_wev.5') : G.LN('354_sz_wev.6'));
    c.obj = () => '護送商隊：' + Math.round((CART.x - 140) / (CART.end - 140) * 100) + '%　車耐久 ' + Math.max(0, Math.ceil(CART.hp)) + '%';
    c.step = () => { if (c.done) return; const near = Math.abs(H.x - CART.x) < HK(CART.y) * 4, busy = G.E.some(e => e.ev && e.st !== 'dead' && e.hp > 0);
      CART.go = near && !busy ? 1 : 0; if (CART.go) CART.x += 0.9; CART.ms += 1000 / 60;
      const pr = (CART.x - 140) / (CART.end - 140); if (c.ai < c.amb.length && pr >= c.amb[c.ai]) { c.ai++; const f = foesAt(SC.id).length ? foesAt(SC.id) : SG;
        X.load(f).then(() => { for (let i = 0; i < 5 + c.ai; i++) { const q = X.spot(140, 260, CART.x + 200, CART.y), e = G.spawnOni(q[0], q[1], 20 + i * 15, c.lv, rnd(f)); e.ev = 1; } G.UI.toast('埋伏！保護車子'); }); }
      for (const e of G.E) if (e.ev && e.st !== 'dead' && e.hp > 0 && Math.hypot(e.x - CART.x, (e.y - CART.y) * 1.6) < HK(CART.y) * 1.2) CART.hp -= 0.02;
      if (CART.hp <= 0) { CART.on = 0; X.fail(c, '車子被毀了'); for (const e of G.E) if (e.ev && e.st !== 'dead') { e.hp = 0; e.st = 'dead'; } return; }
      if (CART.x >= CART.end) { const k = CART.hp / 100; CART.go = 0; X.reward(c, 2.5 + 2.5 * k, k > 0.6 ? 3 : 2, 2 + Math.round(3 * k)); X.finish(c, '商隊平安抵達', '車耐久 ' + Math.ceil(CART.hp) + '%'); G.STORY.later(120, () => { CART.on = 0; }); } }; }
  (function hk() { const OC = G.OCC, oa = OC.add.bind(OC); OC.add = function (Ls) { oa(Ls); if (!CART.on || !inSZ()) return; Ls.push({ y: CART.y, oc: { fn: drawCart } }); }; })();
  function drawCart() { const un = A.get('n_sz_carriage'); if (!un || !un.act) return; const rec = un.act[CART.go ? 'go' : 'idle'] || un.act.idle; if (!rec) return; const s = SC.depth(CART.y), sc = G.HERO_H * 0.96 * s / (un.refH || 132);
    A.draw(un, A.frameAt(rec, CART.ms), CART.x, CART.y, sc, false, 1);
    const c = G.ctx, w = 90 * s; c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(CART.x - w / 2, CART.y - 150 * s, w, 6); c.fillStyle = CART.hp > 40 ? '#7fd36b' : '#e07a6a'; c.fillRect(CART.x - w / 2, CART.y - 150 * s, w * Math.max(0, CART.hp) / 100, 6); }

  /* ---------- 二、輪替 ---------- */
  const KS = Object.keys(D);
  function szWorld() { const s = S(), now = Date.now(); let w = s.szw; if (w && w.until > now) return w; if (!open()) return { k: null, map: null, until: now + 60000, done: 1 };
    const seen = s.seen || {}, busy = EV.busyX || (() => false), last = w && w.k ? WEV[w.k].T : null;
    const L = []; for (const k of KS) { if (last && D[k].T === last && KS.some(q => D[q].T !== last)) continue; for (const m of D[k].maps) if (seen[m] && G.D.scenes[m] && !busy(m)) L.push([k, m]); }
    if (!L.length) { w = s.szw = { k: null, map: null, until: now + 2 * 60000, done: 1 }; return w; }
    const [k, map] = rnd(L); w = s.szw = { k, map, until: now + 10 * 60000, done: 0 }; G.SAVE.markDirty();
    if (G.mode === 'play' && inSZ()) G.UI.banner('世界事件：' + D[k].n, D[k].d(map)); return w; }
  const w0 = EV.world; EV.world = function () { return inSZ() ? szWorld() : w0.apply(this, arguments); };
  const t0 = EV.worldText; EV.worldText = function () { if (!inSZ()) return t0.apply(this, arguments); const w = szWorld(), m = Math.max(0, Math.ceil((w.until - Date.now()) / 60000));
    let t = !w.k ? (open() ? '暫無' : '一個月後開放') : (w.done ? '（已完成）' : '') + D[w.k].T + '・' + D[w.k].n + '・' + nm(w.map) + '　剩 ' + m + ' 分'; const b = wbNow(); if (b) t += '　｜　世界頭目：' + b.n + '・' + nm(b.map) + '　剩 ' + Math.max(0, Math.ceil((b.until - Date.now()) / 60000)) + ' 分'; return t; };
  const g0 = EV.goWorld; EV.goWorld = function () { if (!inSZ()) return g0.apply(this, arguments); const w = szWorld(), b = wbNow();
    const tgt = w.k && !w.done ? w.map : b ? b.map : null; if (!tgt) return G.UI.toast(open() ? '神州大陸目前沒有世界事件' : '神州的世界事件，一個月後開放');
    const lk = EV.bossLock && EV.bossLock(); if (lk) return G.UI.toast(typeof lk === 'string' ? lk : '頭目戰中，不能離開'); if (EV.cur && !EV.cur.done && !EV.cur.quiet) return G.UI.toast('目前的事件還沒結束');
    if (SC.id === tgt) { if (EV.tryWorld) EV.tryWorld(); return; } if (G.HUB && G.HUB.travel) G.HUB.travel(0, '你們趕往「' + nm(tgt) + '」……', [], tgt); else SC.trans = { t: 0, to: tgt }; };

  /* ---------- 三、世界頭目 ---------- */
  const WB = [['taotie', '饕餮', 0], ['taowu', '檮杌', 0], ['sz_kui_king', '夔王的幻影', 1], ['sz_jiuying', '九嬰的幻影', 1], ['sz_xiangliu', '相柳的幻影', 1], ['sz_xiushe', '修蛇的幻影', 1], ['sz_zaochi', '鑿齒', 2], ['sz_fengxi', '封豨', 2]];
  const WBMAP = ['SZ03', 'SZ06', 'SZ11', 'SZ15', 'SZ18', 'SZ23', 'SZ24', 'SZ27', 'SZ33', 'SZ36'];
  const beaten = id => { try { return G.SZZY && G.SZZY.open().some(z => z[0] === id); } catch (_) { return false; } };
  function wbNow() { const b = S().szwb; return b && !b.done && b.until > Date.now() ? b : null; }
  function wbWorld(force) { if (!open()) return null; const s = S(), now = Date.now(); let b = s.szwb; if (b && now < b.next && !force) return wbNow();
    const seen = s.seen || {}, maps = WBMAP.filter(m => seen[m] && G.D.scenes[m]), L = WB.filter(q => q[2] === 2 ? !!(G.BOSS && G.BOSS.DEF[q[0]]) : q[2] ? (G.BOSS && G.BOSS.DEF[q[0]] && beaten(q[0])) : X.has(q[0]));
    if (!maps.length || !L.length) { s.szwb = { next: now + 5 * 60000, done: 1, until: 0 }; return null; }
    const q = rnd(L), map = rnd(maps); b = s.szwb = { id: q[0], n: q[1], ph: q[2], map, until: now + 15 * 60000, next: now + 30 * 60000, done: 0 }; G.SAVE.markDirty();
    if (G.mode === 'play' && inSZ()) G.UI.banner('世界頭目現身：' + q[1], '出現在「' + nm(map) + '」・15 分鐘內有效'); if (SC.id === map) wbSpawn(map); return b; }
  let wbBusy = 0;
  function wbSpawn(id) { const b = wbNow(); if (!b || b.map !== id || wbBusy || G.E.some(e => e.szwb && e.st !== 'dead') || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done)) return; wbBusy = 1;
    const lv = Math.max((G.D.scenes[id] || {}).lv || 1, G.RPG.effLv ? G.RPG.effLv() : G.RPG.d().lv) + 3, p = X.spot(260, 380);
    const done = () => { const bb = S().szwb; if (bb) bb.done = 1; G.SAVE.markDirty(); X.reward({ lv }, 6, 3, 6); G.UI.banner('世界頭目　' + b.n, '討伐成功・妖玉 +6'); wbBusy = 0; wbWon(b.id, b.n, lv); };
    if (b.ph) { Promise.resolve(G.BOSS.load(b.id)).then(() => G.STORY.later(140, () => { if (SC.id !== id) { wbBusy = 0; return; } G.UI.banner('世界頭目　' + b.n, '打倒過的頭目，影子回來了');
      G.BOSS.start(b.id, { x: p[0], y: p[1], lv, onWin: done }); })); return; }
    X.load([b.id]).then(() => G.STORY.later(140, () => { if (SC.id !== id) { wbBusy = 0; return; } const e = G.spawnOni(p[0], p[1], 30, lv, b.id); e.szwb = 1; e.boss = true; e.name = b.n; e.ratio *= 1.5; e.hp = e.hpMax = Math.round(e.hpMax * 25); e.atk = Math.round(e.atk * 1.8);
      G.UI.banner('世界頭目　' + b.n, '強大的氣息……'); wbBusy = 0; })); }
  const ok0 = G.RPG.onKill; G.RPG.onKill = function (e) { const r = ok0.apply(this, arguments); try { if (e && e.szwb) { const bb = S().szwb; if (bb && !bb.done) { bb.done = 1; G.SAVE.markDirty(); X.reward({ lv: e.lv || 1 }, 6, 3, 6); G.UI.banner('世界頭目　' + bb.n, '討伐成功・妖玉 +6'); wbWon(bb.id, bb.n, e.lv || 1); } } } catch (_) {} return r; };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); try { if (CART.on && id !== SC.id) CART.on = 0; if (G.SZM.SCN[id]) { wbBusy = 0; wbWorld(); wbSpawn(id); } } catch (_) {} };
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); if (G.t % 600 === 300 && inSZ()) { szWorld(); wbWorld(); } if (CART.on && (!EV.cur || !EV.cur.esc) && G.t % 60 === 0) CART.on = 0;
    const c = EV.cur, w = S().szw; if (c && c.done && c.world && w && !w.done && w.map === SC.id && inSZ()) { w.done = 1; G.SAVE.markDirty(); } };
  /* r3.781.0：懸賞（昭寧在天京城內收）＋器紋 5% */
  const BT = () => S().szb || (S().szb = { cnt: {}, claim: [] });
  function wbWon(id, n, lv) { const b = BT(); b.cnt[id] = (b.cnt[id] || 0) + 1; if (F().ep_tianjing) { b.claim.push({ id, n, lv }); G.UI.toast('去天京找昭寧領懸賞'); } G.SAVE.markDirty();
    if (Math.random() < 0.05 && G.SZMK && G.SZMK.give) G.SZMK.give(); }
  const BS = { s: 0 };
  function bountyPanel() { const IP = G.INKP; BS.s = Math.max(0, WB.findIndex(q => (wbNow() || {}).id === q[0]));   /* r3.827.0：水墨頁 */
    IP.open({ icon: 'quest', title: '兇獸懸賞', host: 'zhaoning', stat: () => ['待領', BT().claim.length + ' 份'], draw(a) { const C = IP.C, z = a.z, { lw, rx, rw, hy } = IP.cols(a), M = G.MENU, b = BT(), now = wbNow(), q = WB[BS.s], here = now && now.id === q[0];
      IP.art(IP.boss(q[0], q[1].replace('的幻影', '')), a.x + lw + 2 * z, a.y + 34 * z, rx - a.x - lw - 10 * z, a.h - 32 * z);
      const top = IP.head('懸賞名單', a.x, hy, lw); IP.list('inkwb', a.x, top, lw, a.bot - top - 14 * z, WB.map(w => ({ n: w[1], tag: now && now.id === w[0] ? '出沒中' : b.cnt[w[0]] ? '×' + b.cnt[w[0]] : '', tagc: now && now.id === w[0] ? C.red : C.sub })), BS.s, i => { BS.s = i; });
      let y = IP.name(q[1], rx, a.y + 48 * z, rw, here ? '出沒中' : null); const rh = IP.rh() + 2 * z;
      for (const [l, v, c] of [['現在', here ? nm(now.map) : '沒有消息', here ? C.red : C.dim]].concat(here ? [['還會待', Math.max(0, Math.ceil((now.until - Date.now()) / 60000)) + ' 分']] : [], [['討伐', (b.cnt[q[0]] || 0) + ' 次'], ['懸賞', '錢與妖玉'], ['待領', b.claim.length + ' 份', b.claim.length ? C.up : C.dim]])) y = IP.row(l, v, rx, y, rw, rh, c);
      const bh = IP.BH(), by = a.bot - bh - 4 * z, n = (here ? 1 : 0) + (b.claim.length ? 1 : 0), bw = Math.min((rw - 8 * z * (n - 1)) / Math.max(1, n), 170 * z), x0 = rx + (rw - bw * n - 8 * z * (n - 1)) / 2;
      if (here) IP.btn(x0, by, bw, bh, '前往', () => { M.close(); if (G.HUB && G.HUB.travel) G.HUB.travel(0, '你們趕往「' + nm(now.map) + '」……', [], now.map); else SC.trans = { t: 0, to: now.map }; }, b.claim.length ? 'sub' : 'main');
      if (b.claim.length) IP.btn(x0 + (here ? bw + 8 * z : 0), by, bw, bh, '領賞　' + b.claim.length, () => { const L2 = b.claim.splice(0); let g = 0, y2 = 0; for (const c of L2) { g += Math.round(300 + (c.lv || 100) * 40); y2 += 3; }
        G.RPG.d().gold += g; G.RPG.d().yg = (G.RPG.d().yg || 0) + y2; G.SAVE.markDirty(); G.UI.banner('兇獸懸賞', '錢 +' + g + '・妖玉 +' + y2); }, 'main'); } }); }
  /* 昭寧的龍紋玉（飾品，名物）：對世界頭目、兇獸、頭目 +15% */
  (function jade() { const MB = G.MEIBUTSU, R = G.RPG; if (!MB || !MB.UQ || !MB.make || !R.addItem) return G.WAIT(jade, 150);
    MB.UQ.sz_dragonjade = ['昭寧的龍紋玉', 'charm', null, ['hp', 'def', 'crit', 'atk', 'cdr'], [['goho', 3], ['tsuru', 3]], '對世界頭目、兇獸、頭目的傷害 +15%'];
    const on = () => { const it = R.d().eq && R.d().eq.charm; return !!(it && it.uq === 'sz_dragonjade'); };
    const do0 = G.damageOni; G.damageOni = function (e, m, big, fc, opt) { if (e && on() && !(opt && opt.party) && (e.szwb || e.boss || e.bb) && G.DZ) G.DZ.add(0.15); return do0.apply(this, arguments); };
    setInterval(() => { try { const f = F(); if (!G.SAVE.data.rpg || !f.ep_tianjing || f.szg_dragonjade) return; const d = R.d(); if (d.bag.length >= d.bagMax) return;
        const it = MB.make('sz_dragonjade', R.effLv ? R.effLv() : d.lv); if (!it) return; R.addItem(it); f.szg_dragonjade = 1; G.SAVE.markDirty(); G.UI.banner('取得　昭寧的龍紋玉', '飾品，已放進背包'); } catch (_) {} }, 3000); })();
  G.SZWEV = { bountyPanel, BT, wbWon, D, szWorld, wbWorld, wbNow, CART, force: (k, map) => { S().szw = { k, map, until: Date.now() + 10 * 60000, done: 0, test: 1 }; G.SAVE.markDirty(); }, forceWb: i => { const q = WB[i]; S().szwb = { id: q[0], n: q[1], ph: q[2], map: SC.id, until: Date.now() + 9e5, next: Date.now() + 18e5, done: 0 }; wbBusy = 0; wbSpawn(SC.id); } };   /* 測試用 */
}));
