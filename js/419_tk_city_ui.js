/* ==========================================================================
 * 檔案    : js/419_tk_city_ui.js
 * 版本    : r3.859.0  (2026-12-28)　天下爭霸：三女神拆成三名武將、半身像換大圖、頭像方向、大型武將合戰大小、研究數量照研究所等級、談判重做（可要地、要名物）
 * 舊版    : r3.840.0  (2026-12-25)　天下爭霸：日期制（年月日、行軍天數、武將占用天數）、委任與出兵方針、出征可帶兵糧與軍資金、圍城斷糧與送糧、電腦會圍城、家臣交辦、多城合攻與改道、地圖部隊與旗幟新圖、據點大小與大地圖顯示、出征頁精簡、城內房屋與小道、居民走動；劇情：任務提示去括號、追蹤一致、海邊營火
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.837.0  (2026-12-24)　天下爭霸招式重做：普攻62種三段連段、招式283招16池三級變化、玩家電腦敵將同招；頭目不走劇情機關；每招自己的卡面
 * 舊版    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 說明    : 天下爭霸——城內畫面。邏輯在 420（TK.CG）。面板登記在 TK.UI.ext.city。
 *           場景（原圖 2880×1728，鏡頭 p.cam＝{x,y,z}：畫面中央對準的原圖座標與縮放）：
 *             底圖 2880×1728（四周鏡像補滿）→ 每圈地表（地表階 1–4）→ 範圍外壓暗 → 湖 → 大手道、小路、城外道路 → 冬天積雪疊色 →
 *             依地基 y 排序：地形格、町屋、空地樁、建築、本丸、城牆（1–3 道，沿格子邊，城門在大手道上；轉角塔；天然屏障處不蓋）、主街擺設、行人 → 黃昏疊色與燈火 → 雪 → 名牌 → 選取框、城名直條。
 *           素材：a/tk/cg（城內俯視素材三批 431 件；meta.json＝畫布、錨點、有效範圍）。底圖 city_base_<地形>、地表 ground_<jp|cn|west|gr>_1–4、道路 road_*_1–3、建築 city_<類>_<文化>_1–3、町屋 city_house_*、本丸 city_keep_*_1–5、牆 wall_*（seg／seg_br／post／gate／gate_br）、地形 tile_*、擺設 prop_*、行人 walker_*、船 boat_*；平面材質以 256 px＝一格貼成等角。
 *           操作：單指拖曳平移（放開有慣性）、雙指／滾輪縮放；點格子選取→右側面板滑出；左側圓鈕：開發、城主、小路（小路模式點格子鋪／拆）。
 *           .bg(p) 子面板開著時照畫場景；.pan／.zoom／.rel 由 413 的輸入呼叫。
 * 依賴    : 402（TK.MAP）、404（城內邏輯）、407（TK.PORT）、408（TK.KIT）、413（TK.UI.kit／ext）、420（TK.CG）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, U = TK.UI, K = TK.KIT, X = U.kit, P = K.P;
  const S = () => TK.S, D = () => TK.D, pf = () => TK.S.pf, ctx = () => G.ctx, M = () => TK.MAP, CG = () => TK.CG;
  const SW = 2880, SH = 1728, NN = () => CG().NN, CC = () => CG().C, CK = () => CG().CK;   /* r3.819：17×17 */
  const ART = { chaya: 'chaya', jinja: 'jinja', iyaku: 'iyaku', yagura: 'yagura', shinobi: 'shinobi', umaya: 'umaya', kawara: 'kawara', shuku: 'shuku', souko: 'warehouse', heiei: 'barracks', kobo: 'workshop', kenkyu: 'academy', kojo: 'training', minato: 'port', ta: 'field', ichi: 'market', bassai: 'lumber', ishi: 'quarry', kaji: 'forge', shuren: 'shuren' };   /* 修練所：r3.818.2 換上專屬圖 city_shuren_* */
  const EF = { chaya: '武將忠誠、登用', jinja: '治安', iyaku: '傷兵歸隊', yagura: '城防經驗、預警', shinobi: '偵察、計略', umaya: '補兵加快', kawara: '工期、修牆', shuku: '金、浪人來訪', souko: '倉庫儲量', heiei: '徵兵上限、訓練', kobo: '攻城器具等級', kenkyu: '研究點數、研發欄位', kojo: '學習特性、訓練', minato: '航路、港口通商', ta: '農業點', ichi: '商業點', bassai: '木材產量', ishi: '石材產量', kaji: '鐵產量', shuren: '武將能力修練' };
  const TRN = { water: '靠水', mount: '靠山', wood: '靠林', street: '主街', hill: '高台', mine: '鄰近礦山', quarry: '鄰近石場', onsen: '鄰近溫泉' };
  const TEF = { forest: '鄰格的伐木所有加成', bamboo: '鄰格的伐木所有加成', hill: '蓋在上面的研究所、兵營有加成', rock: '鄰格算靠山；擋在城牆外就是天然屏障', mine: '範圍內的鍛冶場鐵 +30%', quarry: '範圍內的石切場石材 +30%', lake: '鄰格算靠水；擋在城牆外就是天然屏障', onsen: '鄰格兵營、校場的傷兵恢復較快' };
  let PW = 272;   /* r3.826：側欄寬度照畫面寬（300～380），和卷軸卡同一套紙框 */
  const RI = { gold: 'icon_gold', food: 'icon_food', wood: 'icon_wood', stone: 'icon_stone', iron: 'icon_iron' };
  const num = v => (v >= 100000 ? Math.round(v / 10000) + '萬' : v >= 10000 ? (Math.floor(v / 1000) / 10) + '萬' : String(Math.floor(v)));
  const sty = id => M().rsty(D().S[id].r);

  /* 右側詳情窗開著？關掉它 */
  const SBX = () => 4 + Math.round(G.SAFE.l * 0.6);   /* 左側欄：安全區只讓 6 成（瀏海、相機孔只在一小段），不再空一大塊 */
  const paneOpen = p => !!(p.sel || p.tab !== 'b' || p.mode === 'build' || p.mode === 'move');
  const closePane = p => { p.sel = null; p.tab = 'b'; p.mode = null; p.cf = null; p.wp = null; };
  function xBtn(x, y, s, f) { if (TK.U2 && TK.U2.draw('u2_btn_close_red', x, y, s, s)) {} else if (!K.fix('ui_btn_close', x, y, s, s)) X.box(x, y, s, s, '#1a0f0c', '#c9a45c', s / 2); G.txt('×', x + s / 2, y + s / 2 + 1, s * 0.55, '#efe6d2', 'center', G.FONT, 900); const hx = Math.max(0, x - 8), hy = Math.max(0, y - 8); X.push({ x: hx, y: hy, w: Math.min(G.LW, x + s + 8) - hx, h: Math.min(G.LH, y + s + 8) - hy, t: '×', f }); }   /* 按得到的範圍不超出畫面 */
  /* 這一格只有說明、沒有可做的事（詳情窗縮成小卡） */
  function light(p) { if (!p.sel || p.mode || p.tab !== 'b') return false; const id = p.id, x = S().X[id], cg = CG(), [i, j] = cg.unkey(p.sel); if (cg.d(i, j) <= 1) return false; const bi = cg.bAt(x)[p.sel]; if (bi !== undefined && bi >= 0) return false; if (bi === -3 || bi === -2) return true;
    const t = cg.terAt(id, i, j); if (t && t !== 'hill') return !(t === 'forest' || t === 'bamboo'); if (cg.isRoad(x, i, j)) return true; return false; }
  /* ---------- 鏡頭 ---------- */
  function fitZ(p) { const x = S().X[p.id], R = CG().R(x); return Math.max(0.24, Math.min(1.2, (G.LH - 70) / ((4 * R + 2) * 48 + 140))); }
  function cam(p) { if (!p.cam) p.cam = { x: 1440, y: 864 - 30, z: fitZ(p) }; const c = p.cam, x = S().X[p.id], R = CG().R(x), Rv = CG().reach(x), hw = (Rv + 1.5) * 96, hh = (Rv + 1.5) * 48 + 80;
    c.z = Math.max(0.22, Math.min(1.6, c.z)); c.x = Math.max(1440 - hw, Math.min(1440 + hw, c.x)); c.y = Math.max(864 - hh, Math.min(864 + hh, c.y));
    const vw = G.LW - (p.sel || p.tab !== 'b' || p.mode === 'build' || p.mode === 'move' ? PW : 0); return { z: c.z, ox: vw / 2 - c.x * c.z, oy: (G.LH + 20) / 2 - c.y * c.z }; }
  const sx = (q, x) => q.ox + x * q.z, sy = (q, y) => q.oy + y * q.z;
  const tileS = (q, i, j) => { const [x, y] = CG().pos(i, j); return [sx(q, x), sy(q, y)]; };
  const toUV = (q, X0, Y0) => { const mx = (X0 - q.ox) / q.z, my = (Y0 - q.oy) / q.z, a = (mx - 1440) / 96, b = (my - CG().Y0) / 48; return [(a + b) / 2, (b - a) / 2]; };

  /* ---------- 俯視素材（a/tk/cg：底圖、地表、道路、建築、城牆、地形、擺設、行人；meta.json＝畫布寬高、錨點、有效範圍） ---------- */
  const CI = {}, ci = n => { let i = CI[n]; if (!i) { i = CI[n] = new Image(); i.src = 'a/tk/cg/' + n + '.webp?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; };
  let META = {}; fetch('a/tk/cg/meta.json?v=' + G.VER).then(r => r.json()).then(j => { META = j; }).catch(() => {});
  const GC = st => (st === 'no' || st === 'go' ? 'west' : st), EW = st => (st === 'jp' || st === 'cn' ? 'east' : 'west');
  const tierOf = lv => (lv >= 4 ? 3 : lv >= 2 ? 2 : 1);
  const PHA = { chaya: 'market', jinja: 'academy', iyaku: 'warehouse', yagura: 'training', shinobi: 'house', umaya: 'barracks', kawara: 'forge', shuku: 'market' };   /* 新建築的圖到之前先借用 */
  const bName = (k, st, lv) => { const n = 'city_' + ART[k] + '_' + st + '_' + tierOf(lv); return META[n] || !PHA[k] ? n : 'city_' + PHA[k] + '_' + st + '_' + tierOf(lv); };
  /* 房屋往格子中心縮，格與格之間空出小道：民居縮最多、建築縮一點、本丸不縮 */
  const HSC = 0.72, BSC = 0.86;
  /* 空出來的小道：有房子的格子四邊（主街、本丸除外）。只是畫面，不算道路加成 */
  function alleys(p, x) { const cg = CG(), T = cg.houses(p.id).concat((x.b || []).filter(b => b && b.t).map(b => b.t)), sig = T.join(); if (p._al && p._al.sig === sig) return p._al.seg; const O = new Set(), seg = []; for (const k of T) { const [i, j] = cg.unkey(k); if (cg.d(i, j) > cg.R(x)) continue; for (const e of [[i - 0.5, j - 0.5, i + 0.5, j - 0.5], [i - 0.5, j + 0.5, i + 0.5, j + 0.5], [i - 0.5, j - 0.5, i - 0.5, j + 0.5], [i + 0.5, j - 0.5, i + 0.5, j + 0.5]]) { const q = e.join(); if (!O.has(q)) { O.add(q); seg.push(e); } } } p._al = { sig, seg }; return seg; }
  /* 依錨點畫；o.cb＝改用有效範圍的底部中央當定位點（小擺設）；o.fl＝水平鏡像 */
  function put(q, n, x, y, o) { const im = ci(n); if (!im) return null; o = o || {}; const m = META[n], sc = (o.sc || 1) * q.z, c = ctx(), X0 = sx(q, x), Y0 = sy(q, y);
    let ax = m ? m[2] : im.naturalWidth / 2, ay = m ? m[3] : im.naturalHeight * 0.8; if (o.cb && m) { ax = m[4] + m[6] / 2; ay = m[5] + m[7]; }
    c.save(); if (o.al !== undefined) c.globalAlpha = o.al; c.translate(X0, Y0); if (o.fl) c.scale(-1, 1); c.drawImage(im, -ax * sc, -ay * sc, im.naturalWidth * sc, im.naturalHeight * sc); c.restore();
    if (!m) return null; let bx = (m[4] - ax) * sc; const bw = m[6] * sc; if (o.fl) bx = -bx - bw; const r = [X0 + bx, Y0 + (m[5] - ay) * sc, bw, m[7] * sc]; if (o.hits && o.hk) o.hits.push([r, o.hk]); return r; }
  /* 平面材質貼成等角：256 px＝一格 */
  const GP = {}; function gpat(n) { if (GP[n]) return GP[n]; const im = ci(n); if (!im) return null; return (GP[n] = ctx().createPattern(im, 'repeat')); }
  function isoFill(q, n) { const pt = gpat(n); if (!pt) return false; const a = 96 / 256 * q.z, b = 48 / 256 * q.z; pt.setTransform(new DOMMatrix([a, b, -a, b, sx(q, 1440), sy(q, 240)])); const c = ctx(); c.fillStyle = pt; c.fillRect(0, 0, G.LW, G.LH); return true; }
  /* 道路一段：沿 u（ax 0）或 v（ax 1）方向，從 s 到 e，寬半格 */
  function roadStrip(q, im, i, j, ax, s, e) { const c = ctx(), a = 96 / 256 * q.z, b = 48 / 256 * q.z, [ox, oy] = CG().pos(ax ? i - 0.25 : i + s, ax ? j + s : j - 0.25), L = (e - s) * 256;
    c.save(); if (ax) c.transform(-a, b, a, b, sx(q, ox), sy(q, oy)); else c.transform(a, b, -a, b, sx(q, ox), sy(q, oy));
    const t0 = ((s + 0.5) * 256) % 256; let d = 0; while (d < L - 0.5) { const sx0 = (t0 + d) % 256, w = Math.min(256 - sx0, L - d); c.drawImage(im, sx0, 0, w, 128, d, 0, w, 128); d += w; } c.restore(); }
  /* r3.820：細路一段（沿格子邊，寬 w 格；u0,v0→u1,v1 只會沿一個軸） */
  function laneSeg(q, im, u0, v0, u1, v1, w) { const c = ctx(), a = 96 / 256 * q.z, b = 48 / 256 * q.z, ax = u0 === u1 ? 1 : 0, s0 = ax ? Math.min(v0, v1) : Math.min(u0, u1), L = Math.abs(ax ? v1 - v0 : u1 - u0) * 256 + w * 256, H2 = w * 256;
    const [ox, oy] = ax ? CG().pos(u0 - w / 2, s0 - w / 2) : CG().pos(s0 - w / 2, v0 - w / 2); c.save(); if (ax) c.transform(-a, b, a, b, sx(q, ox), sy(q, oy)); else c.transform(a, b, -a, b, sx(q, ox), sy(q, oy));
    let d = 0; const t0 = ((s0 + 8) * 256) % 256; while (d < L - 0.5) { const sx0 = (t0 + d) % 256, ww = Math.min(256 - sx0, L - d); c.drawImage(im, sx0, 32, ww, 64, d, 0, ww, H2); d += ww; } c.restore(); }
  function roadPatch(q, im, i, j) { const c = ctx(), a = 96 / 256 * q.z, b = 48 / 256 * q.z, [ox, oy] = CG().pos(i - 0.25, j - 0.25); c.save(); c.transform(a, b, -a, b, sx(q, ox), sy(q, oy)); c.drawImage(im, 64, 24, 128, 80, 0, 0, 128, 128); c.restore(); }
  function diamond(c, q, r) { const lo = CC() - r - 0.5, hi = CC() + r + 0.5, P2 = [[lo, lo], [hi, lo], [hi, hi], [lo, hi]].map(([u, v]) => { const [x, y] = CG().pos(u, v); return [sx(q, x), sy(q, y)]; });
    c.moveTo(P2[0][0], P2[0][1]); for (let i = 1; i < 4; i++) c.lineTo(P2[i][0], P2[i][1]); c.closePath(); }
  function terName(ter, t, i, j, big, sea) { const sn = ter === 'snow' || sea === 3, h = (i * 7 + j * 13) % 2;
    switch (t) { case 'forest': return ter === 'snow' || ter === 'nordic' || ter === 'yokai' ? 'tile_forest_' + ter + (h ? '_b' : '') : ter === 'desert' ? 'tile_forest_desert' : 'tile_forest_' + (h ? 'b' : 'a');
      case 'bamboo': return sn && ci('tile_bamboo_snow') ? 'tile_bamboo_snow' : 'tile_bamboo'; case 'hill': return sn ? 'tile_hill_snow' : 'tile_hill'; case 'rock': return ter === 'desert' ? 'tile_rockhill_desert' : 'tile_rockhill';
      case 'mine': return sn ? 'tile_mine_iron_snow' : 'tile_mine_iron'; case 'quarry': return 'tile_mine_stone'; case 'onsen': return 'tile_onsen';
      case 'grove': if (!sn && ter === 'yokai' && ci('tile_yokai_mist')) return 'tile_yokai_mist'; if (!sn && ter !== 'desert' && (i * 5 + j * 3) % 6 === 0 && ci('tile_sakura_grove')) return 'tile_sakura_grove'; if (!sn && ter !== 'desert' && (i * 5 + j * 3) % 6 === 3 && ci('tile_maple_grove')) return 'tile_maple_grove'; return ci('tile_grove' + (sn ? '_snow' : '')) ? 'tile_grove' + (sn ? '_snow' : '') : terName(ter, 'forest', i, j + 1, big, sea);   /* r3.819 地形帶：新圖沒到前用現有的圖 */
      case 'thicket': return ci('tile_thicket' + (sn ? '_snow' : '')) ? 'tile_thicket' + (sn ? '_snow' : '') : ter === 'desert' ? 'tile_forest_desert' : 'tile_bamboo';
      case 'boulder': return ci('tile_boulder' + (sn ? '_snow' : '')) ? 'tile_boulder' + (sn ? '_snow' : '') : ter === 'desert' ? 'tile_rockhill_desert' : 'tile_rockhill';
      case 'reed': return ci('tile_reed' + (sn ? '_snow' : '')) ? 'tile_reed' + (sn ? '_snow' : '') : sn ? 'tile_lake_s_snow' : 'tile_lake_s';
      case 'fallen': return ci('tile_fallen' + (sn ? '_snow' : '')) ? 'tile_fallen' + (sn ? '_snow' : '') : 'prop_timber_2';
      case 'ruin': return ci('tile_ruin' + (sn ? '_snow' : '')) ? 'tile_ruin' + (sn ? '_snow' : '') : 'prop_stone_2';
      case 'pond': return ci('tile_pond' + (sn ? '_snow' : '')) ? 'tile_pond' + (sn ? '_snow' : '') : 'tile_lake_s';
      case 'cliff': return ci('tile_cliff' + (sn ? '_snow' : '')) ? 'tile_cliff' + (sn ? '_snow' : '') : 'tile_rockhill';
      case 'wild': if (ter === 'desert' && ci('tile_desert_dune')) return 'tile_desert_dune'; return ci('tile_wildfield' + (sn ? '_snow' : '')) ? 'tile_wildfield' + (sn ? '_snow' : '') : 'prop_haystack';
      case 'lake': return big ? (sn ? 'tile_lake_l_snow' : 'tile_lake_l') : sn ? 'tile_lake_s_snow' : ter === 'desert' ? 'tile_lake_s_desert' : ter === 'yokai' ? 'tile_lake_s_yokai' : 'tile_lake_s'; } return null; }
  const wallN = (st, tier, part) => 'wall_' + (tier <= 1 ? 'fence' : tier === 2 ? 'stockade' : st + '_' + ['earth', 'stone', 'bastion'][tier - 3]) + '_' + part;
  /* Q5 A6 介面零件：有圖用圖，沒圖照原本程式畫 */
  const chipBg = (x, y, w, h, fb, ln, r) => { if (!K.nine('ui_chip', x, y, w, h, 0.5)) X.box(x, y, w, h, fb, ln, r); };
  const PLR = [];   /* r3.819：名牌——拉近（≥0.8）或選取才顯示全名，平常只顯示首字；互相重疊的後畫那個不畫 */
  function plaque(q, x, y, name, lv, mode, sel) { const c = ctx(), X0 = sx(q, x), Y0 = sy(q, y); c.font = `900 ${10 * G.FS()}px ${G.FONT_S}`;
    if (!sel && q.z < 0.8 && mode !== 'work') { name = name.slice(0, 1); lv = 0; }
    const w = Math.round(c.measureText(name).width + (lv ? 28 : 0) + 16), h = 16, x0 = X0 - w / 2;
    if (!sel && PLR.some(r => x0 < r[0] + r[2] && x0 + w > r[0] && Y0 < r[1] + r[3] && Y0 + h > r[1])) return; PLR.push([x0, Y0, w, h]);
    if (mode === 'work' || !K.nine('ui_plaque', x0, Y0, w, h, 0.5)) X.box(x0, Y0, w, h, mode === 'work' ? 'rgba(84,56,26,.92)' : 'rgba(239,226,196,.92)', '#6a4a20', 3);
    G.txt(name, x0 + 8, Y0 + h / 2 + 1, 12, mode ? '#f0d896' : '#2a1d12', 'left', G.FONT_S, 900); if (lv) G.txt('Lv' + lv, x0 + w - 6, Y0 + h / 2 + 1, 12, mode ? '#f0d896' : '#854f0b', 'right', G.FONT, 900); }
  /* 格子提示：sel 選取、ok 可放／加成、ng 扣成、range 影響範圍（圖到了用圖，沒到用描邊） */
  const TCOL = { sel: ['#f0d896', 'rgba(240,216,150,.16)'], ok: ['rgba(140,230,110,.95)', 'rgba(140,230,110,.2)'], ng: ['rgba(240,110,90,.95)', 'rgba(240,110,90,.22)'], range: ['rgba(240,210,120,.35)', 'rgba(240,210,120,.10)'], swap: ['rgba(240,210,120,.8)', 'rgba(240,210,120,.14)'], here: ['#ffffff', null] };
  function tileGlow(q, i, j, kind, al) { const [x, y] = CG().pos(i, j); if (kind !== 'swap' && kind !== 'here' && ci('ui_tile_' + kind)) { put(q, 'ui_tile_' + kind, x, y, { al }); return; }
    const c = ctx(), [col, fill] = TCOL[kind], P2 = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => { const [u, v] = CG().pos(i + a, j + b); return [sx(q, u), sy(q, v)]; });
    c.save(); c.beginPath(); P2.forEach((v, k) => (k ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1]))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); }
    c.strokeStyle = col; c.lineWidth = 2; c.shadowColor = col; c.shadowBlur = 8; c.stroke(); c.restore(); }

  /* ---------- 居民（r3.840 重寫） ----------
   * 圖：a/tk/cg/walker_<身分>_<文化>.webp，單格 96×128（畫成 48×64，腳底 (24,56)），一列 14 格：0–7 走路、8–9 站、10–13 身分動作；
   *   第 0 列朝右下、第 1 列朝左上，往左下／右上用鏡像；老人四個方向都有（第 2 列左下、第 3 列右上），拐杖不換手。
   * 走法：路網＝大路小路的格子＋細路的格點；每個人有住處和去處（田、市場、工坊、寺…），走到門口停下做事，再換下一個。
   *   靠右走，迎面不會穿過；前面有人就慢下來。時間用實際秒數推進，螢幕更新率高低都一樣快。這些只在城內畫面，不影響日子。
   * 人數：看人口與營業中的建築，最多 28。敵軍壓境、被圍：平民回家，衛兵守門。黃昏後陸續收工。 */
  const WSP = { child: 1.25, elder: 0.62, refugee: 0.72, guard: 0.9, porter: 0.85, official: 0.85, scholar: 0.8, monk: 0.85, merchant: 0.92 }, TPS = 0.27, CYC = 36;   /* TPS＝每秒走幾格；CYC＝走一輪（左右腳各一步）前進幾個原圖像素 */
  const WGO = { farmer: ['ta', 'souko'], merchant: ['ichi', 'shuku', 'minato'], woman: ['ichi', 'H', 'chaya'], child: ['H', 'H'], artisan: ['kaji', 'kobo', 'ishi', 'bassai'], elder: ['chaya', 'H'], monk: ['jinja', 'H'], sailor: ['minato'], official: ['K', 'souko'], scholar: ['kenkyu', 'shuren'], porter: ['souko', 'ichi'], vendor: ['ichi'], ronin: ['shuku', 'chaya'], refugee: ['G'], guard: ['G', 'K'] };
  function wNet(p, x, NS) { const cg = CG(), LN = cg.lanes(p.id), sig = NS.size + '|' + LN.seg.length + '|' + (x.b || []).map(b => (b && b.t) || '').join() + '|' + cg.houses(p.id).length + '|' + cg.R(x); if (p._net && p._net.sig === sig) return p._net; const N = {}, E = {}, add = (k, u, v) => { if (!N[k]) { N[k] = [u, v]; E[k] = []; } }, ln = (a, b) => { if (a !== b && N[a] && N[b] && !E[a].includes(b)) { E[a].push(b); E[b].push(a); } };
    for (const k of NS) { const [i, j] = cg.unkey(k); add('t' + k, i, j); } for (const k of NS) { const [i, j] = cg.unkey(k); ln('t' + k, 't' + cg.key(i + 1, j)); ln('t' + k, 't' + cg.key(i, j + 1)); }
    const K0 = (u, v) => 'c' + u + ':' + v; for (const [u0, v0, u1, v1] of LN.seg.concat(alleys(p, x))) { add(K0(u0, v0), u0, v0); add(K0(u1, v1), u1, v1); ln(K0(u0, v0), K0(u1, v1)); }
    for (const k in N) if (k[0] === 'c') { const [u, v] = N[k]; for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) ln(k, 't' + cg.key(u + a, v + b)); }
    /* 被前面的房子擋住幾成（0～1）：房子高出格心約 85×縮放、半寬約 82×縮放，人高 52 */
    const BK = (x.b || []).filter(b => b && b.t).map(b => cg.unkey(b.t).concat(BSC)).concat(cg.houses(p.id).map(h => cg.unkey(h).concat(HSC))), OC = {}; for (const k in N) { const [u, v] = N[k]; let o = 0; for (const [i, j, z] of BK) { const a = i - u, b = j - v, q = a + b; if (q > 0.05 && q < 2 && Math.abs(a - b) * 96 < 82 * z) o = Math.max(o, Math.min(1, (85 * z - 48 * q) / 52)); } const [mx, my] = cg.pos(u, v), dx = Math.abs(mx - 1440); if (my < 800 && dx < 300 && my > 864 - 144 - (300 - dx) * 0.5 - 10) o = 1; OC[k] = Math.max(0, o); }   /* 本丸後面也看不到 */
    /* 門口：建築、民居旁邊最近、看得見的節點 */
    const near = (i, j, mx) => { let b = null, bd = 9; for (const k in N) { const d = Math.hypot(N[k][0] - i, N[k][1] - j); if (d >= (mx || 1.2)) continue; const e = d + OC[k] * 1.5; if (e < bd) { bd = e; b = k; } } return b; }, D = { H: [], K: [], G: [], A: [] };
    for (const b of x.b || []) if (b && b.t && !(b.off > S().t)) { const [i, j] = cg.unkey(b.t), n = near(i, j); if (n) (D[b.k] = D[b.k] || []).push({ n, u: i, v: j }); } for (const h of cg.houses(p.id)) { const [i, j] = cg.unkey(h), n = near(i, j, 1.6); if (n) D.H.push({ n, u: i, v: j }); }
    const R = cg.R(x), C = cg.C; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const g = 't' + cg.key(C + a * R, C + b * R), k = 't' + cg.key(C + a * 2, C + b * 2); if (N[g]) D.G.push({ n: g, u: C + a * (R + 1), v: C + b * (R + 1) }); if (N[k]) D.K.push({ n: k, u: C, v: C }); } { const A = Object.keys(N).filter(k => k[0] === 't'), A1 = Object.keys(N).filter(k => OC[k] < 0.35 && cg.d(Math.round(N[k][0]), Math.round(N[k][1])) <= R && !(k[0] === 'c' && E[k].length < 3)); D.A = (A1.length > 5 ? A1 : A).map(n => ({ n })); }   /* 隨便逛：只在城裡、看得見的路上 */
    /* 哪些地方走得到：主街四段中間隔著本丸，不相通的分開算 */
    const CP = {}; let cn = 0; for (const k in N) { if (CP[k]) continue; cn++; const Q = [k]; CP[k] = cn; while (Q.length) for (const n of E[Q.pop()]) if (!CP[n]) { CP[n] = cn; Q.push(n); } }
    return (p._net = { sig, N, E, D, CP, cn, OC }); }
  /* 走最近的路；被房子擋住的小巷算遠一點，能走大路就走大路 */
  function wPath(T, a, b) { if (a === b) return [a]; const C = { [a]: 0 }, P = { [a]: null }, Q = [a], dn = new Set(); while (Q.length) { let m = 0; for (let i = 1; i < Q.length; i++) if (C[Q[i]] < C[Q[m]]) m = i; const k = Q.splice(m, 1)[0]; if (dn.has(k)) continue; dn.add(k); if (k === b) { const o = []; let c = k; while (c) { o.unshift(c); c = P[c]; } return o; }
      for (const n of T.E[k]) { if (dn.has(n)) continue; const g = C[k] + Math.hypot(T.N[n][0] - T.N[k][0], T.N[n][1] - T.N[k][1]) * (1 + 5 * T.OC[n]); if (C[n] === undefined || g < C[n]) { C[n] = g; P[n] = k; Q.push(n); } } } return null; }
  function wCast(p, x, sec) { const nb = (x.b || []).filter(b => b && b.t && !(b.off > S().t)), has = k => nb.some(b => b.k === k), warn = !!(TK.besieger && TK.besieger(p.id)) || (TK.threats ? TK.threats().some(a => a.tgt === p.id && TK.eta(a) <= 5) : false), ron = TK.CL && TK.CL.active ? TK.CL.active(p.id).filter(e => /^r(onin|chal|tea|band|grudge|blade|broker)$|^roninbrawl$/.test(e.k)).length : 0;
    let n = 7 + Math.min(12, Math.floor((x.pop || 0) / 6000)) + Math.min(8, Math.floor(nb.length / 2)) + (has('souko') || has('ichi') ? 1 : 0); if (sec < 30) n = Math.ceil(n * 0.6); n = Math.min(28, n); const L = [];
    if (warn) { for (let i = 0; i < 4; i++) L.push('guard'); if (sec < 50) L.push('refugee'); return { L, warn, sig: 'W' + L.length }; }
    const pool = ['farmer', 'woman', has('ichi') || has('shuku') ? 'merchant' : 'farmer', 'child', has('souko') || has('ichi') ? 'porter' : 'farmer', has('kaji') || has('kobo') || has('ishi') || has('bassai') ? 'artisan' : 'woman', 'elder', has('ichi') ? 'vendor' : 'farmer', has('minato') ? 'sailor' : 'farmer', has('jinja') ? 'monk' : 'woman', 'official', has('kenkyu') ? 'scholar' : 'elder', 'farmer', has('ichi') ? 'merchant' : 'woman', 'woman', 'farmer', 'child', 'farmer'];
    L.push('guard'); if (sec >= 60) L.push('guard'); if (ron) L.push('ronin'); if (sec < 30) L.push('refugee', 'refugee'); for (let i = 0; L.length < n; i++) L.push(pool[i % pool.length]); return { L: L.slice(0, 28), warn, sig: L.join() }; }
  function walkers(p, x, live, NS, st, L, sec) { const cg = CG(); if (!NS.size) return; const T = wNet(p, x, NS), now = performance.now(), dt = p._wt && live ? Math.min(0.1, (now - p._wt) / 1000) : 0; p._wt = now; const dusk = Math.max(0, Math.min(1, (G.t - (p.t0 || G.t) - 1200) / 3600)); if (!p._cs || p._cs.t !== TK.day()) { p._cs = Object.assign(wCast(p, x, sec), { t: TK.day() }); }
    const CS = p._cs, rn = L2 => L2[Math.floor(Math.random() * L2.length)], pick = (r, at) => { const ok = q => !at || (T.CP[q.n] === T.CP[at] && q.n !== at), K = (WGO[r] || ['H']).map(k => (T.D[k] || []).filter(ok)).filter(q => q.length); if (K.length && (!at || Math.random() < 0.6)) { const k = rn(K), v = k.filter(q => T.OC[q.n] < 0.9); return rn(v.length ? v : k); } return rn(T.D.A.filter(ok)) || null; };   /* 只挑走得到的地方；四成的機會在大路上逛 */
    if (p._wks !== CS.sig + T.sig) { p._wks = CS.sig + T.sig; const old = p._wk || []; p._wk = CS.L.map((r, n) => { const o = old.find(q => q.r === r && !q._k && T.N[q.at]); if (o) { o._k = 1; o.P = null; return o; } const wk = pick(r) || T.D.A[0], s2 = n % 3 === 0 && T.OC[wk.n] < 0.9 ? wk : T.D.A[(n * 7919 + 13) % T.D.A.length] || wk, HH = T.D.H.filter(q => T.CP[q.n] === T.CP[s2.n]), h = r !== 'guard' && HH.length ? HH[(n * 7) % HH.length] : null; return { r, home: h, at: s2.n, u: T.N[s2.n][0], v: T.N[s2.n][1], P: null, st: 'idle', tm: n * 0.35, ph: n * 1.3, dir: 0, sp: 0.94 + (n % 5) * 0.03 }; }); p._wk.forEach(w => { w._k = 0; }); }
    for (const w of p._wk) { if (!T.N[w.at]) { const d = T.D.A[0]; w.at = d.n; [w.u, w.v] = T.N[d.n]; w.P = null; } if (!dt) continue;
      if (p._say && p._say.w === w) { w.talk = 1; continue; } w.talk = 0;   /* 正在跟主公說話：站住 */
      if (w.P) { const nx = T.N[w.P[0]]; if (!nx) { w.P = null; continue; } const du = nx[0] - w.u, dv = nx[1] - w.v, d = Math.hypot(du, dv); let v = TPS * (WSP[w.r] || 1) * w.sp;
        for (const o of p._wk) if (o !== w && o.P && o.dir === w.dir) { const a = o.u - w.u, b = o.v - w.v, f = a * Math.sign(du) + b * Math.sign(dv); if (f > 0 && f < 0.42 && Math.abs(a) + Math.abs(b) - f < 0.12) v = Math.min(v, TPS * (WSP[o.r] || 1) * o.sp * 0.96); }   /* 前面有人：跟著，不穿過去 */
        const m = Math.min(d, v * dt); if (d > 0.001) { w.u += du / d * m; w.v += dv / d * m; w.dir = Math.abs(du) > Math.abs(dv) ? (du > 0 ? 0 : 1) : dv > 0 ? 2 : 3; } w.ph += m * 107.3 / CYC * 8; if (d - m < 0.004) { w.at = w.P.shift(); if (!w.P.length) { w.P = null; w.st = w.ds && !CS.warn ? 'act' : 'idle'; w.tm = w.ds ? 3 + Math.random() * 4 : 1 + Math.random() * 2; if (w.go === 'home') { w.st = 'in'; w.tm = 6 + Math.random() * 10; } if (w.ds && w.ds.u !== undefined) { const a = w.ds.u - w.u, b = w.ds.v - w.v; if (Math.abs(a) + Math.abs(b) > 0.05) w.dir = Math.abs(a) >= Math.abs(b) ? (a > 0 ? 0 : 1) : b > 0 ? 2 : 3; } } } continue; }
      w.tm -= dt; w.an = (w.an || 0) + dt; if (w.tm > 0) continue; const late = dusk > 0.35 && w.r !== 'guard' && Math.random() < dusk, hm = (CS.warn && w.r !== 'guard') || late || (w.st === 'act' && Math.random() < 0.4); w.go = hm && w.home ? 'home' : ''; w.ds = w.go ? w.home : pick(w.r, w.at); if (late && w.st === 'in') { w.tm = 8; continue; } const q = w.ds && wPath(T, w.at, w.ds.n); if (q && q.length > 1) { q.shift(); w.P = q; w.st = 'walk'; } else { w.st = q ? 'act' : 'idle'; w.tm = 2 + Math.random() * 3; } }
    const RT = [[0, 1], [0, -1], [-1, 0], [1, 0]];   /* 靠右：面向前方的右手邊（畫面上） */
    for (const w of p._wk) { if (w.st === 'in') { w._s = null; continue; } const mv = !!w.P && !w.talk, o = RT[w.dir], [mx, my] = cg.pos(w.u + o[0] * 0.13, w.v + o[1] * 0.13), eld = w.r === 'elder', row = eld ? w.dir === 0 ? 0 : w.dir === 1 ? 1 : w.dir === 2 ? 2 : 3 : w.dir === 0 || w.dir === 2 ? 0 : 1, fl = !eld && w.dir >= 2, fr = mv ? Math.floor(w.ph) % 8 : w.st === 'act' && !w.talk ? 10 + Math.floor((w.an || 0) * 4) % 4 : 8 + Math.floor((w.an || now / 1000) * 2) % 2;
      L.push({ y: my, f: () => { const im = ci('walker_' + w.r + '_' + st), od = im ? null : ci('walker_' + w.r + '_' + EW(st)); if (!im && !od) return; const q = p._q, c = ctx(), z = q.z, X0 = sx(q, mx), Y0 = sy(q, my); if (X0 < -40 || Y0 < -10 || X0 > G.LW + 40 || Y0 > G.LH + 80) { w._s = null; return; }
        c.save(); c.translate(X0, Y0); c.fillStyle = 'rgba(20,14,8,.28)'; c.beginPath(); c.ellipse(0, 0, 11 * z, 4 * z, 0, 0, 7); c.fill(); if (im ? fl : w.dir >= 2) c.scale(-1, 1); if (im) c.drawImage(im, fr * 96, row * 128, 96, 128, -24 * z, -56 * z, 48 * z, 64 * z); else c.drawImage(od, (mv ? (w.dir % 2 ? 4 : 0) + Math.floor(w.ph / 2) % 4 : 8 + w.dir % 2) * 48, 0, 48, 64, -24 * z, -56 * z, 48 * z, 64 * z); c.restore();   /* 新圖還沒載好：先用舊圖 */
        w._s = [X0, Y0 - 50 * z]; const hw = Math.max(13, 22 * z), hh = Math.max(32, 58 * z); (p._wkS = p._wkS || []).push([X0 - hw, Y0 - hh, hw * 2, hh + 4, w]); } }); } }

  /* ---------- 場景 ---------- */
  function scene(p, live) { const id = p.id, x = S().X[id], st = sty(id), ter = CG().terOf(id), c = ctx(), R = CG().R(x), cg = CG(), gc = GC(st), hm = x.hm || 1;
    if (live && (p.vx || p.vy)) { p.cam.x -= p.vx / p.cam.z; p.cam.y -= p.vy / p.cam.z; p.vx *= 0.9; p.vy *= 0.9; if (Math.abs(p.vx) + Math.abs(p.vy) < 0.3) p.vx = p.vy = 0; }
    p._wkS = []; const q = p._q = cam(p), hits = p._hits = [], sea = TK.season ? TK.season() : 0, wint = sea === 3 && ter !== 'snow', sec = (x.dev && x.dev.sec) || 0, fs = S().F[x.o] || { res: {} };
    if (!p.t0) p.t0 = G.t; const dusk = Math.max(0, Math.min(1, (G.t - p.t0 - 1200) / 3600));   /* 打開 20 秒後開始轉黃昏，再 60 秒到底 */
    c.fillStyle = '#1e2418'; c.fillRect(0, 0, G.LW, G.LH);
    /* 底圖：2880×1728，四周鏡像補滿（縮小時不露底） */
    const b17 = ci('city_base17_' + ter) || ci('city_base17_plain'), base = b17 || ci('city_base_' + ter) || ci('city_base_plain'), BW2 = b17 ? 3712 : SW, BH2 = b17 ? 2176 : SH, BX = b17 ? 1440 - 1856 : 0, BY = b17 ? 864 - 1088 : 0;   /* r3.819：17×17 底圖，中心格對齊本丸 */
    if (base) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const X0 = sx(q, BX + a * BW2), Y0 = sy(q, BY + b * BH2), w = BW2 * q.z, h = BH2 * q.z; if (X0 > G.LW || Y0 > G.LH || X0 + w < 0 || Y0 + h < 0) continue;
      c.save(); c.translate(X0 + (a ? w : 0), Y0 + (b ? h : 0)); c.scale(a ? -1 : 1, b ? -1 : 1); c.drawImage(base, 0, 0, w, h); c.restore(); }
    /* 地表：每圈一層，越內圈越精緻；r3.819：畫進快取畫布（換城、升本丸、換季、開墾、縮放級距變了才重畫） */
    { const s0 = Math.min(0.75, Math.ceil(q.z * 4) / 4), gk = [id, hm, R, cg.reach(x), gc, sea, ter, (x.clr || []).length, s0, [1, 2, 3, 4].map(n => ci('ground_' + gc + '_' + n) ? 1 : 0).join('') + (ci('ground_wild_meadow') ? 1 : 0) + (ci('ground_clear_stumps') ? 1 : 0), Math.min(4, Math.floor((G.t - (p.t0 || G.t)) / 45)), (x.b || []).map(b => (b && b.t) || '').join(',') + ':' + (x.rb || []).join(',') + ':' + (x.lm || []).map(l => l.t).join(',') + ':' + alleys(p, x).length]   /* 剛打開前 3 秒每 0.75 秒重畫一次，等材質載完 */.join('|'), X0 = 1440 - NN() * 96, Y0 = 864 - NN() * 48, GW = NN() * 192, GH = NN() * 96;
      let GK = p._gnd; if (!GK || GK.k !== gk) { const cv = (GK && GK.cv) || document.createElement('canvas'); cv.width = Math.ceil(GW * s0); cv.height = Math.ceil(GH * s0);
        const c2 = cv.getContext('2d'), sv = [G.ctx, G.LW, G.LH], q2 = { ox: -X0 * s0, oy: -Y0 * s0, z: s0 }; c2.clearRect(0, 0, cv.width, cv.height); G.ctx = c2; G.LW = cv.width; G.LH = cv.height;
        try { ((q) => { const c = c2;
    for (let d = R; d >= 1; d--) { const tr = d <= 1 ? 4 : cg.gTier(x, d); c.save(); c.beginPath(); diamond(c, q, d); if (d > 1) diamond(c, q, d - 1); c.clip('evenodd'); isoFill(q, 'ground_' + gc + '_' + tr); c.restore(); }
    { const Rv = cg.reach(x), wg = sea === 3 || ter === 'snow' ? '_snow' : '';   /* 牆外到可蓋範圍：野地地表；再外面壓暗 */
      for (let d = CC(); d > R; d--) { c.save(); c.beginPath(); diamond(c, q, d); diamond(c, q, d - 1); c.clip('evenodd'); const WG = { plain: ['meadow', 'tallgrass'], river: ['meadow', 'marsh'], forest: ['moss', 'leaves'], harbor: ['meadow', 'sand'], desert: ['sand', 'scrub'], snow: ['meadow', 'tallgrass'], nordic: ['scrub', 'gravel'], yokai: ['moss', 'dirt'] }[ter] || ['meadow', 'tallgrass'];
        if (!isoFill(q, 'ground_wild_' + WG[d > 6 ? 1 : 0] + wg)) isoFill(q, 'ground_' + gc + '_1'); c.restore(); }
      { const LN = cg.lanes(id), lim = ci(hm >= 5 ? 'road_' + gc + '_3' : hm >= 3 ? 'road_' + gc + '_2' : 'road_path_' + gc) || ci('road_' + gc + '_1'); if (lim) { for (const [u0, v0, u1, v1] of alleys(p, x)) laneSeg(q, lim, u0, v0, u1, v1, 0.24); for (const [u0, v0, u1, v1] of LN.seg) laneSeg(q, lim, u0, v0, u1, v1, hm >= 3 ? 0.36 : 0.3); } }   /* r3.820：細路（本丸 Lv3 起石板） */
      { const CK2 = { forest: 'stumps', bamboo: 'stumps', grove: 'stumps', thicket: 'stumps', fallen: 'stumps', boulder: 'rubble', ruin: 'rubble', reed: 'drained', wild: 'tilled' };   /* 開墾過的格子 */
        for (const k2 of x.clr || []) { const kd = CK2[cg.clrOf(id, k2)]; if (!kd) continue; const [i, j] = cg.unkey(k2), P4 = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => { const [x2, y2] = cg.pos(i + a, j + b); return [sx(q, x2), sy(q, y2)]; });
          c.save(); c.beginPath(); P4.forEach(([x2, y2], n) => (n ? c.lineTo(x2, y2) : c.moveTo(x2, y2))); c.closePath(); c.clip(); isoFill(q, 'ground_clear_' + kd + wg); c.restore(); } }
      c.save(); c.beginPath(); diamond(c, q, CC()); diamond(c, q, Rv); c.fillStyle = 'rgba(10,8,4,.28)'; c.fill('evenodd'); c.restore(); c.save(); c.beginPath(); diamond(c, q, Rv); diamond(c, q, R); c.fillStyle = 'rgba(10,8,4,.12)'; c.fill('evenodd'); c.restore(); }
          })(q2); } finally { [G.ctx, G.LW, G.LH] = sv; } GK = p._gnd = { k: gk, cv }; }
      c.drawImage(GK.cv, sx(q, X0), sy(q, Y0), GW * q.z, GH * q.z); }
    const lakeL = cg.terrain(id).lakeL;
    for (let i = 0; i < NN(); i++) for (let j = 0; j < NN(); j++) { const t = cg.terAt(id, i, j); if (t !== 'lake') continue; const k = cg.key(i, j);   /* 湖是平的，先畫 */
      if (lakeL.includes(k)) { const [mx, my] = cg.pos(i + 0.5, j + 0.5); put(q, terName(ter, 'lake', i, j, 1, sea), mx, my); }
      else if (!lakeL.some(k2 => { const [a, b] = cg.unkey(k2); return i - a >= 0 && i - a <= 1 && j - b >= 0 && j - b <= 1; })) { const [mx, my] = cg.pos(i, j); put(q, terName(ter, 'lake', i, j, 0, sea), mx, my); } }
    /* 水岸（海港：左上、右上兩邊；河岸：左上一邊）：範圍外那一排畫成水，接著範圍邊緣（420 CG.water 的靠水格） */
    const WT = new Map(), wl = CC() - 1 - R, hiR = CC() + R;
    if (ter === 'harbor' || ter === 'river') { for (let s2 = wl; s2 <= hiR; s2++) WT.set(cg.key(wl, s2), s2 === wl && ter === 'harbor' ? 'out' : 'u'); if (ter === 'harbor') for (let s2 = wl + 1; s2 <= hiR; s2++) WT.set(cg.key(s2, wl), 'v'); }
    WT.forEach((kind, k2) => { const [i, j] = cg.unkey(k2); water(q, i, j, kind, ter, sea); });
    /* 道路：大手道（本丸 Lv3 碎石、Lv5 石板）、小路（土路）、外郭門外接城外道路 */
    const XR = [], NS = new Set(), isR = (i, j) => (cg.isRoad(x, i, j) || cg.isRd(x, i, j) || cg.isRb(x, i, j)), outR = (i, j) => cg.axis(i, j) && cg.d(i, j) > R && cg.d(i, j) <= CC();
    const rMain = ci('road_' + gc + '_' + (hm >= 5 ? 3 : hm >= 3 ? 2 : 1)), rDirt = ci('road_path_' + gc) || ci('road_' + gc + '_1'), rBig = ci('road_big_' + gc) || ci('road_' + gc + '_3') || rMain;
    for (let i = 0; i < NN(); i++) for (let j = 0; j < NN(); j++) { const on = isR(i, j), ou = outR(i, j); if (!on && !ou) continue; NS.add(cg.key(i, j)); const wet = WT.has(cg.key(i, j)) || cg.terAt(id, i, j) === 'lake' || cg.terAt(id, i, j) === 'reed';
      if (wet) { const [mx, my] = cg.pos(i, j), hz = cg.isRd(x, i - 1, j) || cg.isRd(x, i + 1, j) || cg.isRb(x, i - 1, j) || cg.isRb(x, i + 1, j) || (cg.axis(i, j) && j === CC()); const bg = cg.isRb(x, i, j) && ci('bridge_big_stone'), bn0 = bg ? 'bridge_big_stone' : hm >= 3 ? 'bridge_stone' : 'bridge_wood', sn2 = !bg && (sea === 3 || ter === 'snow') ? '_snow' : '', bn1 = bn0 + sn2 + (hz ? '' : '_l'); if (ci(bn1)) put(q, bn1, mx, my); else put(q, bn0, mx, my, { fl: !hz }); continue; }   /* r3.819：兩個方向、雪地版 */   /* 過水的路＝橋（本丸 Lv3 起石橋） */
      const im = cg.isRb(x, i, j) ? rBig : ou || !cg.isRoad(x, i, j) ? rDirt : rMain; if (!im) continue;
      const cn = (a, b) => { const ni = i + a, nj = j + b; return cg.d(ni, nj) <= 1 || isR(ni, nj) || outR(ni, nj) || ((ou || cg.d(i, j) === CC()) && (ni < 0 || nj < 0 || ni > NN() - 1 || nj > NN() - 1)); };
      const eu = (cn(1, 0) ? 0.5 : 0.25) + ((ou || cg.d(i, j) === CC()) && (i === 0 || i === NN() - 1) && j === CC() ? 0.6 : 0), su = (cn(-1, 0) ? -0.5 : -0.25) - ((ou || cg.d(i, j) === CC()) && i === 0 && j === CC() ? 0.6 : 0);
      const ev = (cn(0, 1) ? 0.5 : 0.25) + ((ou || cg.d(i, j) === CC()) && j === NN() - 1 && i === CC() ? 0.6 : 0), sv = (cn(0, -1) ? -0.5 : -0.25) - ((ou || cg.d(i, j) === CC()) && j === 0 && i === CC() ? 0.6 : 0);
      const hu = cn(1, 0) || cn(-1, 0), hv = cn(0, 1) || cn(0, -1);
      if (hu || !hv) roadStrip(q, im, i, j, 0, su, eu); if (hv) roadStrip(q, im, i, j, 1, sv, ev); if (hu && hv) roadPatch(q, im, i, j);
      if (cg.isRb(x, i, j) && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => cg.isRb(x, i + a, j + b) || cg.isRoad(x, i + a, j + b)).length >= 3) XR.push([i, j]); }   /* 大路路口：路標 */
    if (wint) { c.fillStyle = 'rgba(238,244,252,.34)'; c.fillRect(0, 0, G.LW, G.LH); }   /* 冬天積雪 */
    /* 依地基 y 排序的物件 */
    const L = [], PL = [], LI = [], bAt = cg.bAt(x), HS = cg.houses(id), H = new Set(HS), ht = hm >= 4 ? 3 : hm >= 2 ? 2 : 1, used = new Set();
    const prop = (n, u, v, o) => { const [mx, my] = cg.pos(u, v); L.push({ y: my + ((o && o.dy) || 0), f: () => put(q, n, mx, my, Object.assign({ cb: 1 }, o)) }); };
    XR.forEach(([i, j]) => prop('road_big_cross_' + gc, i, j, { dy: -2 }));
    { const LN = cg.lanes(id); LN.seg.forEach(([u0, v0, u1, v1], n) => { if (n % 3 !== 1) return; const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2, t1 = u0 === u1 ? [mu - 0.5, mv] : [mu, mv - 0.5], t2 = u0 === u1 ? [mu + 0.5, mv] : [mu, mv + 0.5];   /* r3.821：細路旁的燈籠樁 */
      if ([t1, t2].some(([a, b]) => bAt[cg.key(a, b)] !== undefined || H.has(cg.key(a, b)) || cg.terAt(id, a, b))) return; prop(sea === 3 ? 'prop_stone_1' : 'prop_lantern_row', mu, mv, { sc: 0.75 }); }); }
    const bTiles = k2 => (x.b || []).map(b => b && b.k === k2 && b.t && !(b.off > S().t) ? cg.unkey(b.t) : null).filter(Boolean);
    const hidK = (mx, my) => my < 864 && my > 864 - 300 && Math.abs(mx - 1440) < 300 && my + 26 > 864 - 144 - (300 - Math.abs(mx - 1440)) * 0.5 - 20;   /* 名牌會壓到本丸的格子：改貼在屋頂 */
    const lowSec = x.o && sec < 30, ruin = new Set(lowSec ? HS.filter((h, n) => n % 3 === 1) : []);
    for (let i = 0; i < NN(); i++) for (let j = 0; j < NN(); j++) { const d = cg.d(i, j); if (d <= 1 || WT.has(cg.key(i, j))) continue; const k = cg.key(i, j), [mx, my] = cg.pos(i, j), t = cg.terAt(id, i, j);
      if (t && t !== 'lake') { L.push({ y: my - 1, f: () => put(q, terName(ter, t, i, j, 0, sea), mx, my) }); if (t !== 'hill') continue; }
      if (t === 'lake') continue;
      const lift = t === 'hill' ? 24 : 0;
      if (d > cg.reach(x) || (d > R && bAt[k] === undefined && !H.has(k))) { if (!cg.axis(i, j) && !t && (i * 31 + j * 17 + id.length) % 7 === 0) { const n = decoT(ter, st, sea, (i + j) % 2); if (n) L.push({ y: my, f: () => put(q, n, mx, my) }); } continue; }   /* 範圍外：四季樹 */
      const bi = bAt[k];
      if (bi === -4) { used.add(k); const ZO = TK.ZONE, l = (x.lm || []).find(o => o.t === k), qq = l ? null : ZO.lmQ(x).find(o => o.to === 1 && o.t === k); if (!l && !qq) continue;   /* r3.819：2×2 地標只在左上格畫一次 */
        const zid = (l || qq).z, z = ZO.of(zid) || {}, lv = l ? l.lv : 1, [cx2, cy2] = cg.pos(i + 0.5, j + 0.5), [, by2] = cg.pos(i + 1, j + 1), dorm = l && !ZO.active(x, zid), up = TK.qs(x).some(o => o.k === 'lm' && o.z === zid && o.to > 1);
        L.push({ y: by2, f: () => { const n2 = 'city_lm_' + zid + '_' + st + '_' + lv, k1 = Object.keys(z.need || {})[0] || 'ichi';
          if (qq) put(q, 'site_scaffold', cx2, cy2, { sc: 1.9 }); else if (!put(q, n2, cx2, cy2, { al: dorm ? 0.55 : undefined, hits, hk: k })) { put(q, bName(k1, st, Math.max(1, lv * 2 - 1)), cx2, cy2, { sc: 1.75, al: dorm ? 0.55 : undefined }); }
          if (up) put(q, 'site_scaffold', cx2, cy2, { sc: 1.5 }); const w2 = 300 * q.z, X0 = sx(q, cx2), Y0 = sy(q, cy2); hits.push([[X0 - w2 / 2, Y0 - w2 * 0.6, w2, w2 * 0.75], k]);
          if (q.z >= 0.3 || p.sel === k) PL.push(() => plaque(q, cx2, cy2 + 60, z.ln || '', qq ? 0 : lv, qq || up ? 'work' : null, p.sel === k)); } }); continue; }
      if (bi === -3) { const fq = (x.ft || []).find(q => q.t === k), fe = ((D().N.city || {}).feat || {})[fq.id] || [''], fn = 'city_feat_' + fq.id; used.add(k);   /* 特色建築：俯視圖到之前用側面圖縮小 */
        L.push({ y: my, f: () => { if (ci(fn)) { put(q, fn, mx, my - lift, { hits, hk: k }); fxL(q, fn, mx, my - lift); } else { const w = 200 * q.z, X0 = sx(q, mx), Y0 = sy(q, my + 30 - lift); if (M().feat(fq.id, X0, Y0, w)) hits.push([[X0 - w * 0.4, Y0 - w * 0.55, w * 0.8, w * 0.6], k]); }
          if (q.z >= 0.42 || p.sel === k) PL.push(() => plaque(q, mx, my + 26, fe[0], 0, null)); } }); continue; }
      if (bi !== undefined) { const qt = bi === -2 ? TK.qTile(x, k) : null, b = bi === -2 ? { k: qt ? qt.b : 'ichi', lv: 1, nw: 1 } : x.b[bi], ing = bi === -2 || !!TK.qBld(x, bi), off = b.off > S().t; used.add(k);
        L.push({ y: my, f: () => { if (b.nw) put(q, 'site_scaffold', mx, my - lift, { hits, hk: k, sc: BSC }); else { const fl = b.k === 'minato' && portFlip(id, i, j); put(q, bName(b.k, st, b.lv), mx, my - lift, { hits, hk: k, fl, al: off ? 0.6 : undefined, sc: BSC }); if (ing) put(q, 'site_scaffold', mx, my - lift, { al: 0.9, sc: BSC }); }
          if (q.z >= 0.42 || p.sel === k) PL.push(() => plaque(q, mx, my + (hidK(mx, my) ? -78 : 26), D().N.bld[b.k].n, b.nw ? 0 : b.lv, ing ? 'work' : null, p.sel === k)); } }); continue; }
      if (isR(i, j)) continue;
      if (H.has(k)) { used.add(k); if (ruin.has(k)) { prop('prop_shack', i + 0.1, j + 0.1); prop('prop_refugee', i + 0.3, j - 0.15); continue; }
        const hz = cg.houseType ? cg.houseType(x, i, j) : null, hn = hz && ci('city_house_' + hz + '_' + st + '_' + ht) ? 'city_house_' + hz + '_' + st + '_' + ht : 'city_house_' + st + '_' + ht;   /* 民居外觀看附近的町 */
        L.push({ y: my, f: () => put(q, hn, mx, my - lift, { hits, hk: k, sc: HSC }) }); if (HS.indexOf(k) % 3 === 0) LI.push([mx, my - 40 - lift, 0.6]); }
      else L.push({ y: my, f: () => put(q, 'lot_stake', mx, my - lift, { hits, hk: k }) }); }
    /* 本丸（3×3） */
    L.push({ y: 864 + 1, f: () => { const r = put(q, 'city_keep_' + st + '_' + Math.max(1, Math.min(5, hm)), 1440, 864);   /* 本丸不登記圖框：點中央 3×3 格才算（圖太大會吃掉周圍格） */
      if (TK.qBld(x, -1)) put(q, 'site_scaffold', 1440, 864 - 60, { sc: 1.62 });   /* 升級中：鷹架搭在正殿上（原本放在右下角，壓住圍牆） */
      if (q.z >= 0.3 || p.sel === CK()) PL.push(() => plaque(q, 1440, 864 + 112, '本丸', hm, TK.qBld(x, -1) ? 'work' : null, true)); p._keepTop = r ? r[1] : sy(q, 600); } });
    LI.push([1440, 760, 2]);
    /* 主街上的格位：攤販（商業）、燈籠與巡邏（治安）、祭典（秋收） */
    const arms = [[1, 0], [-1, 0], [0, 1], [0, -1]], slots = [];
    for (let d = 2; d <= R; d++) for (const [a, b] of arms) for (const sd of [1, -1]) { const i = cg.C + a * d, j = cg.C + b * d; slots.push({ i, j, d, sd, ax: a ? 0 : 1, a, b }); }
    const take = f => { const n = slots.findIndex(f); return n < 0 ? null : slots.splice(n, 1)[0]; }, sPos = s => (s.ax ? [s.i + s.sd * 0.36, s.j] : [s.i, s.j + s.sd * 0.36]);
    const fest = (sea === 2 && x.o && ((x.dev && x.dev.agr) || 0) >= 600) || !!(x.buf && x.buf.fest && x.buf.fest.u > S().t);
    if (fest) { const s = take(s2 => s2.d === 2 && s2.b === 1 && s2.sd === -1) || take(s2 => s2.d === 2); if (s) { const [u, v] = sPos(s), [mx, my] = cg.pos(u, v); prop('prop_yagura', u, v); LI.push([mx, my - 50, 1.2]); }
      for (let d = 2; d <= R; d++) for (const [a, b] of arms) { const i = cg.C + a * d, j = cg.C + b * d; prop('prop_lantern_string', i, j, { fl: !!a, dy: 2 }); LI.push([cg.pos(i, j)[0], cg.pos(i, j)[1] - 30, 0.6]); } }
    if (x.o && sec >= 60) { for (const [a, b] of arms) for (const sd of [1, -1]) { const s = take(s2 => s2.d === 2 && s2.a === a && s2.b === b && s2.sd === sd); if (s) { const [u, v] = sPos(s); prop('prop_lantern_row', u, v, { fl: s.ax === 1 }); LI.push([cg.pos(u, v)[0], cg.pos(u, v)[1] - 30, 0.7]); } }
      if (R > 2) for (const [a, b] of arms) { const s = take(s2 => s2.d === R && s2.a === a && s2.b === b && s2.sd === 1); if (s) { const [u, v] = sPos(s); prop('prop_patrol_post', u, v); } } }
    const nStall = x.o ? Math.min(8, Math.round(((x.dev && x.dev.com) || 0) / 150)) : 0; slots.sort((s1, s2) => s1.d - s2.d || s2.sd - s1.sd);
    for (let n = 0; n < nStall && slots.length; n++) { const s = slots.shift(), [u, v] = sPos(s); prop('prop_stall_' + BW(st) + '_' + (1 + (n % 2)), u, v, { fl: s.sd < 0 }); }
    /* 農業：田地旁的季節擺設 */
    const farm = [null, 'prop_scarecrow', 'prop_hasa', 'prop_haystack'][sea]; if (farm) bTiles('ta').forEach(([i, j], n) => { prop(farm, i + 0.22, j + 0.22); if (sea === 2) prop('prop_rice_' + (1 + n % 3), i + 0.38, j - 0.02); });
    /* 庫存：倉庫格旁 0–3 堆 */
    const lvR = r => { const v = fs.res[r] || 0; return v >= 8000 ? 3 : v >= 3000 ? 2 : v >= 800 ? 1 : 0; };
    bTiles('souko').slice(0, 1).forEach(([i, j]) => { [['food', 'rice', 0.38, 0], ['wood', 'timber', 0, 0.38], ['stone', 'stone', 0.22, 0.22]].forEach(([r, n2, a, b]) => { const l = lvR(r); if (l) prop('prop_' + n2 + '_' + l, i + a, j + b); }); });
    /* 駐軍：兵營、校場格上 0–3 隊，旗套勢力色 */
    const nT = x.o ? Math.min(3, Math.ceil(TK.teams(x.tr) / 5)) : 0, tT = bTiles('heiei').concat(bTiles('kojo')), col = (M().fcol ? M().fcol(x.o) : '#c9a45c');
    for (let n = 0; n < (tT.length ? nT : Math.min(1, nT)); n++) { let u = 7.45, v = 7.45; if (tT.length) { const [i, j] = tT[n % tT.length], o = [[0.28, -0.08], [-0.08, 0.28], [0.18, 0.18]][Math.floor(n / tT.length) % 3]; u = i + o[0]; v = j + o[1]; } const [mx, my] = cg.pos(u, v);
      L.push({ y: my + 2, f: () => { const r = put(q, 'prop_troops_' + EW(st), mx, my, { cb: 1 }); if (!r) return; const fx = r[0] + r[2] * 0.82, fy = r[1] + r[3] * 0.05, z = q.z; c.fillStyle = '#3a2a1a'; c.fillRect(fx, fy - 26 * z, 2 * z, 30 * z); c.fillStyle = col; c.fillRect(fx + 2 * z, fy - 26 * z, 12 * z, 18 * z); } }); }
    /* 通商：港口附近的湖面上有船 */
    const ports = bTiles('minato'); if (ports.length && x.o) { const nb = Math.min(3, 1 + Object.keys(S().R || {}).filter(k => k.split('|').includes(x.o) && S().R[k].pt).length), lk = [];
      for (let i = 0; i < NN(); i++) for (let j = 0; j < NN(); j++) if (cg.terAt(id, i, j) === 'lake') lk.push([i, j]); WT.forEach((kd, k2) => { const [i, j] = cg.unkey(k2); if (!cg.axis(i, j)) lk.push([i, j]); });
      lk.sort((A, B) => Math.hypot(A[0] - ports[0][0], A[1] - ports[0][1]) - Math.hypot(B[0] - ports[0][0], B[1] - ports[0][1]));
      lk.slice(0, nb).forEach(([i, j], n) => { const bob = Math.sin((G.t + n * 40) / 50) * 0.04, [mx, my] = cg.pos(i + bob, j - bob * 0.5); L.push({ y: my - 2, f: () => put(q, 'boat_' + BW(st) + (n ? '_sail' : '_idle'), mx, my + 10, { sc: 0.62, fl: n % 2 === 1 }) }); }); }
    /* 城牆：直段、轉角塔、城門；被打壞的段換破口、冒煙、殘骸 */
    const W = cg.walls(id);
    for (const w of W) { const E = cg.wallEdges(id, w.r), HP = x.wall && x.wall[w.li], vtx = {};
      E.forEach((e, n) => { const [mx, my] = cg.pos((e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2), fl = e.a[1] === e.b[1], v = HP && HP.length ? HP[Math.min(HP.length - 1, Math.floor(n * HP.length / E.length))] : 1, br = e.gate ? w.br && v < 0.5 : v < 0.5;
        [e.a, e.b].forEach(pt => { const kk = pt.join(','); vtx[kk] = (vtx[kk] || 0) + 1; });
        const fr = e.side === 'sw' || e.side === 'se', inK = cg.key(Math.round(e.a[0] + e.b[0] - e.out[0]), Math.round(e.a[1] + e.b[1] - e.out[1])), see = fr && (used.has(inK) || p.sel === inK || (cg.d(...cg.unkey(inK)) <= 1));   /* 前排的牆擋到裡面的建物：半透明 */
        L.push({ y: my + (fr ? 1 : 0), f: () => put(q, wallN(st, w.tier, (e.gate ? 'gate' : 'seg') + (br ? '_br' : '')), mx, my, { fl, al: see && !e.gate ? 0.5 : undefined, hits: e.gate && x.o === pf() ? hits : null, hk: '_gate' }) });   /* 點城門＝打開城防 */
        if (br && !e.gate) { const o = [e.out[0] - (e.a[0] + e.b[0]) / 2, e.out[1] - (e.a[1] + e.b[1]) / 2]; prop('prop_debris', (e.a[0] + e.b[0]) / 2 + o[0] * 0.35, (e.a[1] + e.b[1]) / 2 + o[1] * 0.35); if (n % 2 === 0) L.push({ y: my + 3, f: () => put(q, 'site_smoke', mx, my - 30, { al: 0.85 }) }); } });
      const lo = cg.C - w.r - 0.5, hi = cg.C + w.r + 0.5;
      for (const kk in vtx) { const [u, v] = kk.split(',').map(Number), corner = (u === lo || u === hi) && (v === lo || v === hi); if (!corner && vtx[kk] > 1) continue; const [mx, my] = cg.pos(u, v); L.push({ y: my + 2, f: () => put(q, wallN(st, w.tier, 'post'), mx, my) }); } }
    walkers(p, x, live, NS, st, L, x.o ? sec : 40);
    L.sort((a, b) => a.y - b.y).forEach(o => o.f());
    /* 晝夜：黃昏疊色＋燈火 */
    if (dusk > 0) { c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${255 - 30 * dusk | 0},${255 - 85 * dusk | 0},${255 - 120 * dusk | 0})`; c.fillRect(0, 0, G.LW, G.LH); c.globalCompositeOperation = 'lighter';
      for (const [mx, my, s] of LI) { const X0 = sx(q, mx), Y0 = sy(q, my), r = 34 * s * q.z, g = c.createRadialGradient(X0, Y0, 1, X0, Y0, r); g.addColorStop(0, `rgba(255,170,80,${0.3 * dusk})`); g.addColorStop(1, 'rgba(255,140,60,0)'); c.fillStyle = g; c.fillRect(X0 - r, Y0 - r, r * 2, r * 2); } c.restore(); }
    /* 雪 */
    if (sea === 3 || ter === 'snow') { c.fillStyle = 'rgba(255,255,255,.75)'; for (let k = 0; k < 70; k++) { const fx = (k * 97.3 + G.t * (0.3 + (k % 3) * 0.15) + Math.sin((G.t + k * 20) / 40) * 6) % G.LW, fy = (k * 53.7 + G.t * (0.6 + (k % 5) * 0.12)) % G.LH; c.fillRect(fx, fy, 1.5 + (k % 2), 1.5 + (k % 2)); } }
    if (TK.ZONE && x.o === pf()) { p._ban = p._ban || []; for (const o of TK.ZONE.fresh(x)) p._ban.push(Object.assign({ t0: 0 }, o)); }   /* r3.819：町成立的橫幅只跳一次，之後在設施一覽查 */
    PLR.length = 0; PL.forEach(f => f());   /* 名牌最後畫，不被城牆、建築蓋住 */
    if (TK.CL) { TK.CL.sayDraw(q, p); p._evB = TK.CL.bubbles(q, p); }   /* 421：居民說話、事件氣泡 */
    if (p._ban && p._ban.length) { const bn = p._ban[0]; if (!bn.t0) bn.t0 = G.t; const e = G.t - bn.t0, al = Math.min(1, e / 15, Math.max(0, (210 - e) / 30)); if (e > 210) p._ban.shift();
      else { const c2 = ctx(), w2 = Math.min(G.LW - 80, 360), h2 = 58, bx = (G.LW - w2) / 2, by = G.LH - G.SAFE.b - 100; c2.save(); c2.globalAlpha = al; if (!K.h3('ui_banner_h', bx, by, w2, h2)) X.box(bx, by, w2, h2, 'rgba(40,24,12,.9)', '#f0d896', 8);
        G.txt(bn.n, G.LW / 2, by + 20, 17, '#f0d896', 'center', G.FONT_S, 900); G.txt(X.fit(bn.t, w2 - 24, 13), G.LW / 2, by + 42, 13, '#efe6d2', 'center', G.FONT_S, 900); c2.restore(); } }
    if (p.mode === 'lmb' && p.lz && TK.ZONE) { const ZO = TK.ZONE, ok = new Set(); for (let i = 0; i < NN(); i++) for (let j = 0; j < NN(); j++) { const t = cg.key(i, j); if (ZO.tileOk(id, p.lz, t) === true) ZO.cells(t).forEach(c2 => ok.add(c2)); } ok.forEach(c2 => { const [i, j] = cg.unkey(c2); tileGlow(q, i, j, 'ok', 0.8); }); }
    if (p.mode === 'road') for (let i = 0; i < NN(); i++) for (let j = 0; j < NN(); j++) { if (cg.isRb(x, i, j)) tileGlow(q, i, j, 'sel'); else if (cg.isRd(x, i, j) || cg.can(id, i, j) === true) tileGlow(q, i, j, 'ok', 0.7); }
    if (p.sel && p.sel !== CK()) { const [i, j] = cg.unkey(p.sel); tileGlow(q, i, j, 'sel'); }
    if (p.sel === CK()) { c.save(); c.beginPath(); diamond(c, q, 1); c.strokeStyle = '#f0d896'; c.lineWidth = 2; c.shadowColor = '#f0d896'; c.shadowBlur = 8; c.stroke(); c.restore(); }
    overlays(q, p); banner(q, p); return q; }
  /* 水岸格：A4 的圖到之前用程式畫（水面、護岸、波光） */
  /* 特色建築動件（_fx，與主圖同畫布錨點）：水輪、齒輪繞 pivot 轉；煙上下飄、淡入淡出；光脈動 */
  function fxL(q, fn, x, y) { const n = fn + '_fx', im = ci(n), m = META[n], pv = META[n + '@pv']; if (!im || !m) return; const c = ctx(), z = q.z, X0 = sx(q, x) - m[2] * z, Y0 = sy(q, y) - m[3] * z, t = G.t / 60;
    c.save(); const k = (FEATK[fn.replace('city_feat_', '')] || ''); if (/輪|齒/.test(k) && pv) { c.translate(X0 + pv[0] * z, Y0 + pv[1] * z); c.rotate(t * (/齒/.test(k) ? 1.2 : 0.8)); c.drawImage(im, -pv[0] * z, -pv[1] * z, m[0] * z, m[1] * z); }
      else if (/煙/.test(k)) { c.globalAlpha = 0.55 + 0.35 * Math.sin(t * 1.3); c.drawImage(im, X0, Y0 - (Math.sin(t * 0.9) + 1) * 3 * z, m[0] * z, m[1] * z); }
      else { c.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(t * 1.6)); c.globalCompositeOperation = 'lighter'; c.drawImage(im, X0, Y0, m[0] * z, m[1] * z); } c.restore(); }
  const FEATK = { '01_0': '水輪', '05_1': '煙', '05_2': '煙', '16_2': '煙', '20_2': '光', '23_1_b': '煙', '25_2': '光', '28_2': '齒輪' };
  function water(q, i, j, kind, ter, sea) { const [mx, my] = CG().pos(i, j), sea2 = ter === 'harbor' ? 'sea' : 'river', snow = sea === 3 || ter === 'snow', n = 'tile_shore_' + sea2 + '_' + (kind === 'out' ? 'out' : 'edge') + (snow && kind !== 'out' ? '_snow' : '');
    if (ci(n)) { put(q, n, mx, my, { fl: kind === 'v' }); return; }
    const c = ctx(), P2 = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => { const [u, v] = CG().pos(i + a, j + b); return [sx(q, u), sy(q, v)]; });
    c.save(); c.beginPath(); P2.forEach((v, k) => (k ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1]))); c.closePath(); const g = c.createLinearGradient(P2[0][0], P2[0][1], P2[2][0], P2[2][1]);
    g.addColorStop(0, sea2 === 'sea' ? (snow ? '#6f97ad' : '#2c6688') : (snow ? '#7d9c98' : '#3f7468')); g.addColorStop(1, sea2 === 'sea' ? (snow ? '#94b6c6' : '#4a8eab') : (snow ? '#a3bcb6' : '#5d9285')); c.fillStyle = g; c.fill(); c.clip();
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.2; for (let k = 0; k < 3; k++) { const ph = (G.t / 90 + k * 0.37 + (i * 3 + j) * 0.13) % 1, [u, v] = CG().pos(i - 0.3 + ph * 0.6, j + 0.3 - ph * 0.6 + (k - 1) * 0.25); c.beginPath(); c.ellipse(sx(q, u), sy(q, v), 9 * q.z, 2.5 * q.z, 0, 0, Math.PI); c.stroke(); } c.restore();
    const edge = (a, b) => { const [u1, v1] = CG().pos(a[0], a[1]), [u2, v2] = CG().pos(b[0], b[1]); c.beginPath(); c.moveTo(sx(q, u1), sy(q, v1)); c.lineTo(sx(q, u2), sy(q, v2)); c.stroke(); };
    c.save(); c.lineCap = 'round'; c.strokeStyle = sea2 === 'sea' ? 'rgba(120,108,92,.95)' : 'rgba(96,80,52,.9)'; c.lineWidth = 7 * q.z; if (kind !== 'v') edge([i + 0.5, j - 0.5], [i + 0.5, j + 0.5]); if (kind !== 'u') edge([i - 0.5, j + 0.5], [i + 0.5, j + 0.5]);
    c.strokeStyle = 'rgba(230,240,240,.5)'; c.lineWidth = 1.5 * q.z; c.setLineDash([4 * q.z, 5 * q.z]); c.lineDashOffset = -G.t / 6; if (kind !== 'v') edge([i + 0.42, j - 0.5], [i + 0.42, j + 0.5]); if (kind !== 'u') edge([i - 0.5, j + 0.42], [i + 0.5, j + 0.42]); c.restore(); }
  /* 範圍外的四季樹 */
  const decoT = (ter, st, sea, h) => ter === 'desert' ? (sea === 3 ? '' : 'tile_forest_desert') : ter === 'yokai' ? 'tile_forest_yokai' + (h ? '_b' : '') : ter === 'snow' || sea === 3 ? 'season_cedar'
    : st === 'jp' || st === 'cn' ? ['season_sakura', h ? 'season_bamboo' : 'season_summer', 'season_maple'][sea] : ter === 'nordic' ? (h ? 'season_pine_west' : 'tile_forest_nordic') : st === 'gr' ? (h ? 'season_olive' : ['season_apple', 'season_summer', 'season_olive'][sea]) : [h ? 'season_apple' : 'tile_forest_a', h ? 'season_summer' : 'tile_forest_b', 'season_maple'][sea];
  const BW = st => (st === 'jp' ? 'jp' : st === 'cn' ? 'cn' : 'west');
  /* 港口棧橋朝右上（−v）；水在左上（−u）時鏡像 */
  function portFlip(id, i, j) { const cg = CG(), lk = (a, b) => cg.terAt(id, i + a, j + b) === 'lake', R = cg.R(S().X[id]), lo = cg.C - R, ter = cg.terOf(id);
    if (lk(0, -1) || lk(1, -1) || lk(-1, -1)) return false; if (lk(-1, 0) || lk(-1, 1)) return true; if (ter === 'river') return true; return ter === 'harbor' && i === lo && j !== lo; }
  /* 影響範圍、加成來源、建造預覽、移建目標（第 2 期） */
  function partners(id, k, tile, lv, skip) { const x = S().X[id], cg = CG(), [ti, tj] = cg.unkey(tile), out = [];
    (x.b || []).forEach((b, n) => { if (!b || !b.t || n === skip || b.t === tile) return; const [i, j] = cg.unkey(b.t); if (!cg.inRange(ti, tj, lv, i, j)) return; const v = cg.ADJ.filter(a => a[0] === k && a[1] === b.k).reduce((s2, a) => s2 + a[2], 0); if (v) out.push([i, j, v]); });
    for (let i = 0; i < NN(); i++) for (let j = 0; j < NN(); j++) { const t = cg.terAt(id, i, j); if (((k === 'kaji' && t === 'mine') || (k === 'ishi' && t === 'quarry')) && cg.inRange(ti, tj, lv, i, j)) out.push([i, j, 0.3]); }
    return out; }
  function rangeGlow(q, id, k, tile, lv, skip) { const cg = CG(), [ti, tj] = cg.unkey(tile), r = cg.rng(lv);
    const c = ctx(); for (const [i, j, v] of partners(id, k, tile, lv, skip)) {   /* r3.819：只描有加成的格子＋小標，不再整片黃 */
      const P4 = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => tileS(q, i + a, j + b)), col = v > 0 ? '#8fe070' : '#ff8a70'; c.save(); c.beginPath(); P4.forEach(([x2, y2], n) => (n ? c.lineTo(x2, y2) : c.moveTo(x2, y2))); c.closePath();
      c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([6, 4]); c.stroke(); c.restore(); const [cx, cy] = tileS(q, i, j), t = (v > 0 ? '+' : '') + Math.round(v * 100) + '%'; c.font = `900 ${11 * G.FS()}px ${G.FONT}`; const w2 = c.measureText(t).width + 10;
      X.box(cx - w2 / 2, cy - 9, w2, 18, 'rgba(26,15,12,.82)', col, 9); G.txt(t, cx, cy + 1, 12, col, 'center', G.FONT, 900); } }
  function overlays(q, p) { const id = p.id, x = S().X[id], cg = CG(), st = sty(id);
    if (p.mode === 'build' && p.bt) { const [i, j] = cg.unkey(p.bt), [mx, my] = cg.pos(i, j); if (p.pick) { rangeGlow(q, id, p.pick, p.bt, 1); put(q, bName(p.pick, st, 1), mx, my, { al: 0.6, fl: p.pick === 'minato' && portFlip(id, i, j) }); }
      tileGlow(q, i, j, 'sel'); return; }
    if (p.mode === 'move' && p.mi !== undefined && x.b[p.mi]) { for (let i = 0; i < NN(); i++) for (let j = 0; j < NN(); j++) { const r = cg.moveOk(id, p.mi, cg.key(i, j)); if (r === true) tileGlow(q, i, j, 'ok', 0.8); else if (r === 'swap') tileGlow(q, i, j, 'swap'); }
      const b = x.b[p.mi], [bi, bj] = cg.unkey(b.t); tileGlow(q, bi, bj, 'here');
      if (p.mt) { rangeGlow(q, id, b.k, p.mt, b.lv, p.mi); const [i, j] = cg.unkey(p.mt), [mx, my] = cg.pos(i, j); put(q, bName(b.k, st, b.lv), mx, my, { al: 0.6, fl: b.k === 'minato' && portFlip(id, i, j) }); tileGlow(q, i, j, 'sel'); } return; }
    if (p.sel && p.sel !== CK()) { const bi = cg.bAt(x)[p.sel]; if (bi !== undefined && bi >= 0) rangeGlow(q, id, x.b[bi].k, p.sel, x.b[bi].lv, bi); } }
  /* 城名直條：本丸上方 */
  function banner(q, p) { if (p._bid !== p.id) { p._bid = p.id; p._bt = G.t; } const age = G.t - p._bt; if (age > 200) return; const c0 = ctx(); c0.save(); c0.globalAlpha = Math.min(1, (200 - age) / 40); banner0(q, p); c0.restore(); }   /* 城名旗：剛進城（或換城）時顯示約 3 秒，之後淡出 */
  function banner0(q, p) { const nm = [...M().siteName(p.id)], n = nm.length, w = 30, k = w / 40, top = 30 * k, bot = 16 * k, step = 17, h = Math.round(top + n * step + bot + 4), c = ctx();
    const f = S().X[p.id].o, col = (M().fcol ? M().fcol(f) : (D().FB[f] || {}).col) || '#c9a45c', x0 = sx(q, 1440) - w / 2, y0 = Math.max(G.SAFE.t + 42, (p._keepTop || sy(q, 640)) - h - 30); if (y0 + h + 30 > sy(q, 864 + 112) - 4) return;   /* 會蓋到本丸名牌就不畫 */   /* 原圖 40×240：上蓋 30、下蓋 16、左側色帶寬 6 */
    if (K.v3('ui_banner_v', x0, y0, w, h)) { c.fillStyle = col; c.fillRect(x0 + 4 * k, y0 + top - 4, 6 * k, h - top - bot + 6); } else { X.box(x0, y0, w, h, 'rgba(26,15,12,.86)', '#c9a45c', 3); c.fillStyle = col; c.fillRect(x0, y0, 4, h); }
    nm.forEach((ch, i) => G.txt(ch, x0 + w * 0.6, y0 + top + step / 2 + i * step, 14, '#f6ecd6', 'center', G.FONT_S, 900));
    M().crest(x0 + w / 2, y0 + h + 13, 13, col, M().crestOf ? M().crestOf(f) : null); }
  /* 特色建築的效果：[項目, 數值] */
  const FEN = { gold: '金收入', food: '糧收入', wood: '木材每月', stone: '石材每月', iron: '鐵每月', sec: '治安每月', rp: '研發點', wdT: '傷兵歸隊', rec: '補兵每月' }, featTxt = id => { const fe = ((D().N.city || {}).feat || {})[id] || ['', '', 0], pct = fe[1] === 'gold' || fe[1] === 'food' || fe[1] === 'rp'; return [FEN[fe[1]] || '', pct ? '+' + Math.round(fe[2] * 100) + '%' : fe[1] === 'wdT' ? '快 ' + fe[2] * 10 + ' 日' : fe[1] ? '+' + (/^(wood|stone|iron|sec|rec)$/.test(fe[1]) ? fe[2] * 3 : fe[2]) : '']; };
  /* ---------- 頂列、左下、左側圓鈕 ---------- */
  const cities = () => TK.sitesOf(pf()).filter(i => S().X[i].city).sort((a, b) => (S().X[b].cap - S().X[a].cap) || (a < b ? -1 : 1));
  function topBar(p, live) { const id = p.id, x = S().X[id], fs = S().F[pf()], inc = TK.mInc(id), c = ctx(), h = 34, y = G.SAFE.t;
    if (TK.U2 && TK.U2.meta && TK.U2.img('u2_bar_top')) { TK.U2.draw('u2_bar_top', 0, y - G.SAFE.t, G.LW, h + G.SAFE.t); } else if (!K.h3('ui_topbar', 0, y, G.LW, h)) { c.fillStyle = 'rgba(26,15,12,.88)'; c.fillRect(0, y, G.LW, h); }   /* r3.826：城內頂列＝清單頁同款深藍頂列 */
    let tx = 8 + G.SAFE.l; const lead = (D().FB[pf()] || {}).lead; if (lead && S().H[lead]) { face(lead, tx + 14, y + h / 2, 13); c.save(); c.strokeStyle = '#c9a45c'; c.lineWidth = 1.5; c.beginPath(); c.arc(tx + 14, y + h / 2, 13.5, 0, Math.PI * 2); c.stroke(); c.restore();
      if (live) X.push({ x: tx, y, w: 30, h, t: 'lordFace', f: () => X.panel({ k: 'heroes', sel: lead, back: p }) }); tx += 32; }
    const L = cities(), ix = L.indexOf(id), go = d => { if (L.length < 2) return; p.id = L[(ix + d + L.length) % L.length]; p.cam = null; p.sel = null; p.mode = null; };
    const arrow = d => { const c2 = ctx(), cx = tx + 11, cy = y + h / 2, on = L.length > 1; c2.fillStyle = on ? '#c9a45c' : 'rgba(201,164,92,.3)'; c2.beginPath(); c2.moveTo(cx - 5 * d, cy - 7); c2.lineTo(cx + 6 * d, cy); c2.lineTo(cx - 5 * d, cy + 7); c2.closePath(); c2.fill();
      if (live && on) X.push({ x: tx, y, w: 22, h, t: d < 0 ? 'prevCity' : 'nextCity', f: () => go(d) }); tx += 24; };
    arrow(-1); const nm = M().siteName(id); G.txt(nm, tx, y + h / 2, 15, '#f0d896', 'left', G.FONT_S, 900); c.font = `900 ${15 * G.FS()}px ${G.FONT_S}`; tx += c.measureText(nm).width + 6;
    X.box(tx, y + 9, 38, 17, x.cap ? '#b8352a' : 'rgba(201,164,92,.25)', '#c9a45c', 8); G.txt(x.cap ? '主城' : '分城', tx + 19, y + h / 2 + 1, 12, '#efe6d2', 'center', G.FONT, 900); tx += 42; arrow(1); tx += 6;
    const right = G.LW - 130 - G.SAFE.r, cw = (right - tx) / 5;
    { let bx = tx; const cmp = cw < 88; for (const r of TK.RES) { if (bx + (cmp ? 46 : 70) > right) break; const v = fs.res[r] || 0, d = Math.round(inc[r] || 0), u = X.resChip(r, bx, y + h / 2, v, d, cmp); bx += Math.max(u + (cmp ? 7 : 12), cmp ? 46 : Math.min(cw, 92)); } }   /* r3.825：窄畫面照實際寬度排，放不下的資源不畫（不再互相蓋住） */   /* 跟天下圖同一種：上色圖示＋金／糧…＋收支；沒有收支不畫「—」 */
    G.txt(TK.mdTxt(), G.LW - 44 - G.SAFE.r, y + h / 2 + 1, 13, '#f0d896', 'right', G.FONT_S, 900);
    xBtn(G.LW - 36 - G.SAFE.r, y + 2, 30, () => { if (live && paneOpen(p)) closePane(p); else X.back(); }); }   /* 詳情窗開著先關詳情窗，再按一次才離開城內 */
  function statusChips(p) { const x = S().X[p.id], y = G.LH - 30 - G.SAFE.b; let tx = SBX() + 4; const c = ctx(), sec = (x.dev && x.dev.sec) || 0, W = CG().walls(p.id), nb = x.b.filter(Boolean).length;
    const lim = G.LW - 8 - G.SAFE.r - 3 * 74 - 8;   /* r3.825：不壓到右下的設施一覽／收支／旬報 */
    const chip = (t, col) => { c.font = `900 ${11 * G.FS()}px ${G.FONT}`; const w = c.measureText(t).width + 18; if (tx + w > lim) { tx = 1e9; return; } chipBg(tx, y, w, 22, 'rgba(26,15,12,.78)', 'rgba(201,164,92,.55)', 11); G.txt(t, tx + w / 2, y + 12, 12, col || '#efe6d2', 'center', G.FONT, 900); tx += w + 6; };
    chip(TK.dateTxt(), '#f0d896'); chip('人口 ' + num(x.pop) + '／' + num(TK.popCap(x))); chip('治安 ' + Math.round(sec), sec < 30 ? '#e8806c' : sec < 60 ? '#e8c070' : '#a8d888');
    chip('城牆 ' + W.length + ' 道' + (W.some(w => w.dmg) ? '　修復中' : ''), W.some(w => w.dmg) ? '#e8c070' : '#efe6d2'); chip('建築 ' + nb + '／' + TK.slots(x)); }
  function sideBtns(p) { const y0 = G.SAFE.t + 40, x0 = SBX(), c = ctx(), B = [['hero', '人事', 'icon_cmd_jinji', 'u2_ic_busho'], ['mil', '軍事', 'icon_cmd_gunji', 'u2_ic_gunji'], ['d', '開發', 'icon_cmd_naisei', 'u2_ic_kaihatsu'], ['w', '城防', 'icon_tech_fortification', 'u2_ic_jobo'], ['road', '大路', 'icon_cmd_tansaku', 'u2_ic_road']];
    const vh = Math.max(48, G.LH - G.SAFE.b - 34 - y0), sp = Math.max(48, Math.min(58, Math.floor(vh / B.length))), tot = B.length * sp, cs = sp < 54 ? 36 : 42;   /* 間距照畫面高度算：6 顆都放得下（登用併進武將面板的「在野武將」） */ p._sb = tot > vh ? [x0 - 6, y0, 56, vh] : null; p.sbY = Math.max(0, Math.min(Math.max(0, tot - vh), p.sbY || 0)); const r0 = X.reg();   /* 同右側武將欄：固定間距，超出上下拖曳（p.sbY） */
    c.save(); c.beginPath(); c.rect(x0 - 8, y0 - 2, 60, vh + 2); c.clip();
    B.forEach(([k, t, ic, ic2], i) => { const cx = x0 + 22, cy = y0 + i * sp + cs / 2 - p.sbY; if (cy + 32 < y0 || cy - 22 > y0 + vh) return; X.setReg(r0 && cy - 22 >= y0 - 4 && cy + 30 <= y0 + vh + 4); const on = k === 'road' ? p.mode === 'road' : p.tab === k;
      const U2 = TK.U2; if (U2 && U2.meta && U2.img('u2_medal')) { U2.draw('u2_medal', cx - cs / 2, cy - cs / 2, cs, cs); if (on) U2.draw('u2_medal_on', cx - cs * 0.56, cy - cs * 0.56, cs * 1.12, cs * 1.12); U2.draw(ic2, cx - cs * 0.3, cy - cs * 0.34, cs * 0.6, cs * 0.6); chipBg(cx - 21, cy + cs / 2 - 3, 42, 15, 'rgba(26,15,12,.85)', 'rgba(201,164,92,.6)', 7); G.txt(t, cx, cy + cs / 2 + 4.5, 11, '#f6ecd6', 'center', G.FONT_S, 900); }   /* r3.826：城內左側也用圓形功能鍵 */
      else { if (!K.fix(on ? 'ui_round_on' : 'ui_round_n', cx - cs / 2, cy - cs / 2, cs, cs)) { c.save(); c.beginPath(); c.arc(cx, cy, cs / 2 - 3, 0, Math.PI * 2); c.fillStyle = on ? 'rgba(120,70,20,.92)' : 'rgba(26,15,12,.82)'; c.fill(); c.lineWidth = 2; c.strokeStyle = on ? '#f0d896' : '#c9a45c'; c.stroke(); c.restore(); }
      K.iconL(ic, cx, cy - 1, cs * 0.52, on ? '#fff0c0' : '#e8d4a0'); chipBg(cx - 21, cy + cs / 2 - 3, 42, 15, 'rgba(26,15,12,.85)', 'rgba(201,164,92,.6)', 7); G.txt(t, cx, cy + cs / 2 + 4.5, 11, '#efe6d2', 'center', G.FONT_S, 900); }
      X.push({ x: cx - 24, y: cy - cs / 2 - 2, w: 48, h: sp, t: 'side_' + k, f: () => { if (k === 'road') { p.mode = p.mode === 'road' ? null : 'road'; p.sel = null; p.tab = 'b'; }
        else if (k === 'hero') X.panel({ k: 'heroes', at: p.id, back: p }); else if (k === 'mil') X.panel({ k: 'mil', back: p }); else if (k === 'd' && U.ext.v2dev) X.panel({ k: 'v2dev', id: p.id, back: p });    /* r3.826：城主改卷軸卡 */   /* r3.826：開發改用新版卷軸卡 */
        else { p.tab = p.tab === k ? 'b' : k; p.wp = null; p.mode = null; p.sel = null; } } }); });
    c.restore(); X.setReg(r0); if (tot > vh) { const bh = Math.max(16, vh * vh / tot), by = y0 + (vh - bh) * (p.sbY / (tot - vh)); c.fillStyle = 'rgba(240,216,150,.55)'; c.fillRect(x0 - 5, by, 3, bh); } }

  /* ---------- 第 4 期：武將頭像列、即時訊息、下方分頁（設施一覽、收支、旬報） ---------- */
  const heroesAt = id => { const s = S(), x = s.X[id]; return Object.keys(s.H).filter(n => { const h = s.H[n]; return h.f === pf() && h.at === id && !h.cap && !h.dead; }).sort((a, b) => ((x.lord === b) - (x.lord === a)) || ((s.H[b].lv || 0) - (s.H[a].lv || 0))); };
  function face(n, cx, cy, r, dim) { const c = ctx(); c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fillStyle = '#2a1d12'; c.fill(); c.clip(); TK.PORT.draw(n, cx - r, cy - r, r * 2, r * 2); if (dim) { c.fillStyle = 'rgba(20,14,8,.5)'; c.fillRect(cx - r, cy - r, r * 2, r * 2); } c.restore(); }
  /* 右側武將欄：間距 60（名字不被下一個頭像蓋住），超出可上下拖曳捲動（p.hcY） */
  function heroCol(p, yMax) { const L = heroesAt(p.id).filter(n => !TK.isLord(n)),   /* 勢力主不列（點了會自己跟自己說話） */ x = S().X[p.id], c = ctx(), cx = G.LW - 28 - G.SAFE.r, y0 = G.SAFE.t + 44, sp = 64, vh = Math.max(sp, yMax - y0), tot = L.length * sp;
    p._hc = [cx - 30, y0, 60, vh]; p.hcY = Math.max(0, Math.min(Math.max(0, tot - vh), p.hcY || 0)); const r0 = X.reg();
    c.save(); c.beginPath(); c.rect(cx - 32, y0 - 2, 64, vh + 2); c.clip();
    L.forEach((n, i) => { const h = S().H[n], cy = y0 + i * sp + 22 - p.hcY; if (cy + 40 < y0 || cy - 24 > y0 + vh) return; X.setReg(r0 && cy - 22 >= y0 - 4 && cy + 36 <= y0 + vh + 4);
      const loy = TK.isLord(n) ? 100 : (h.loy || 0), col = loy >= 70 ? '#8cc86a' : loy >= 40 ? '#e8c070' : '#e8806c';
      face(n, cx, cy, 18, h.busy); K.fix('ui_face_ring', cx - 23, cy - 23, 46, 46); c.save(); c.lineWidth = 3; c.strokeStyle = 'rgba(26,15,12,.85)'; c.beginPath(); c.arc(cx, cy, 20.5, 0, Math.PI * 2); c.stroke(); c.strokeStyle = col; c.beginPath(); c.arc(cx, cy, 20.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * loy / 100); c.stroke(); c.restore();
      if (x.lord === n) { if (!K.fix('ui_badge_lord', cx + 7, cy + 8, 18, 16)) X.box(cx + 8, cy + 8, 16, 14, '#854f0b', '#f0d896', 7); G.txt('主', cx + 16, cy + 15.5, 11, '#fff0c0', 'center', G.FONT_S, 900); }
      chipBg(cx - 31, cy + 23, 62, 17, 'rgba(26,15,12,.82)', 'rgba(201,164,92,.5)', 6); G.txt(X.fit(n, 58, 12), cx, cy + 31.5, 12, h.busy ? '#a89a80' : '#efe6d2', 'center', G.FONT_S, 900);
      if (TK.CL && TK.CL.pv(n, p.id)) { if (!K.fix('ui_badge_alert', cx - 24, cy - 23, 18, 18)) { c.save(); c.beginPath(); c.arc(cx - 15, cy - 14, 8, 0, Math.PI * 2); c.fillStyle = '#b8352a'; c.fill(); c.strokeStyle = '#f0d896'; c.lineWidth = 1.5; c.stroke(); c.restore(); } G.txt('！', cx - 14.5, cy - 13.5, 12, '#fff0c0', 'center', G.FONT_S, 900); }
      X.push({ x: cx - 27, y: cy - 22, w: 54, h: 60, t: 'hc_' + n, f: () => (TK.CL ? TK.CL.heroTalk(p, n) : X.panel({ k: 'heroes', sel: n, back: p })) }); });
    c.restore(); X.setReg(r0);
    if (tot > vh) { const bh = Math.max(16, vh * vh / tot), by = y0 + (vh - bh) * (p.hcY / (tot - vh)); c.fillStyle = 'rgba(240,216,150,.55)'; c.fillRect(cx + 30, by, 3, bh); } }
  const RQ = q => { const n = D().N.bld; return q.k === 'lm' ? ((TK.ZONE && TK.ZONE.of(q.z)) || {}).ln + ' Lv' + q.to : q.k === 'b' ? n[q.b].n + ' Lv' + q.to : q.k === 'hm' ? '本丸 Lv' + q.to : q.k === 'pb' ? '產出建物 Lv' + q.to : q.k === 'lv' ? '據點 Lv' + q.to : '升為分城'; };
  const LIC = { rew: 'icon_food', unpaid: 'icon_gold', dev: 'icon_cmd_naisei', bst: 'icon_st_work', ust: 'icon_st_work', done: 'icon_st_work', demo: 'icon_st_work', mv: 'icon_st_work', clr: 'icon_cmd_tansaku', rec: 'icon_cmd_gunji', trn: 'icon_cmd_gunji', fort: 'icon_cmd_gunji', w: 'icon_cmd_shussei', lord: 'icon_st_lord', h: 'icon_cmd_jinji', ce: 'icon_cmd_naisei', big: 'icon_cmd_joho', exp: 'icon_cmd_tansaku', rb: 'icon_cmd_gunji' };
  function logTxt(e) { const B = k => (D().N.bld[k] || {}).n || k, q = e.q || {};
    switch (e.k) { case 'dev': return [e.hn, e.hn + ' 前往開發' + TK.DEV[e.item][0]]; case 'jb': return [e.hn, e.hn + '　' + (e.big ? '大成功　' : '') + e.r]; case 'bst': return [null, B(e.b) + ' 開工']; case 'ust': return [null, B(e.b) + ' 升級到 Lv' + e.to + '，開工'];
      case 'back': return [e.hn, e.hn + ' 歸隊'];
      case 'arrive': return [e.hn, e.hn + ' 調任到任'];
      case 'rin': return [e.hn, e.hn + ' 來到城裡'];
      case 'done': return [null, RQ(q) + ' 完工']; case 'lord': return [e.hn, e.hn + ' 就任城主']; case 'store': return [null, '倉庫放不下　' + Object.keys(e.lost || {}).map(r => TK.RN[r] + ' ' + e.lost[r]).join('、') + ' 損失']; case 'lordP': return [e.hn, e.hn + ' 依約就任城主']; case 'lordX': return [e.hn, '答應 ' + e.hn + ' 的城主沒兌現，忠誠 −15']; case 'unpaid': return [null, '兵餉發不出來，士兵逃走、治安下降']; case 'rew': return [null, '賞賜百姓　' + TK.RN[e.res] + ' ' + e.c + '，治安 +' + e.g]; case 'rec': return [null, '徵兵　' + TK.ttName(e.tt) + ' ' + e.n + ' 隊'];
      case 'trn': return [e.hn, e.hn + ' 訓練' + TK.ttName(e.tt)]; case 'fort': return [e.hn, e.hn + ' 加強城防' + (e.lv ? '，城防 Lv' + e.lv : '')]; case 'demo': return [null, B(e.b) + ' 拆除'];
      case 'mv': return [null, e.sw ? B(e.b) + '與' + B(e.sw) + '互換位置' : B(e.b) + ' 移建']; case 'clr': return [null, '開墾' + ((CG().TN || {})[e.t] || '') + (e.rr ? '，' + TK.RN[e.rr] + ' +' + e.rv : '')]; case 'lmfn': return [null, e.s]; case 'lmst': return [null, ((TK.ZONE && TK.ZONE.of(e.z)) || {}).ln + ' 開工']; case 'w': return [null, X.repTxt(e.e)];
      case 'ce': return [e.hn, e.n + (e.r ? '　' + e.r : '')];
      case 'big': return [null, e.n];
      case 'exp': return [e.hn, (e.m === 'trial' ? '試煉' : '探索') + M().siteName(e.at) + (e.win ? (e.m === 'trial' ? '通過' : '，清除完成') : e.m === 'trial' ? '，清掉 ' + e.done + '／' + e.n + ' 波' : '，清掉 ' + Math.round(e.done / Math.max(1, e.n) * 100) + '%') + (e.r ? '　' + e.r : '')];
      case 'rb': return [null, (e.at ? M().siteName(e.at) : '城外') + (e.rk === 'yokai' ? '出現妖怪巢穴' : '出現賊寨')];
      case 'cap': return [null, '遷都到' + M().siteName(e.id)];
      case 'h': return [q.n, q.k === 'learn' ? q.n + ' 學會「' + q.t + '」' : q.k === 'lvup' ? q.n + ' 升到 Lv' + q.lv : q.k === 'trait' ? q.n + ' 得到特性「' + q.t + '」' : q.k === 'defect' ? q.n + ' 離開了' : q.n]; }
    return [null, '']; }
  const logsOf = id => (S().LG || []).filter(e => e.id === id);
  function logIcon(e, who, cx, cy, r) { if (who && S().H[who]) face(who, cx, cy, r); else { const c = ctx(); c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fillStyle = 'rgba(90,60,30,.9)'; c.fill(); c.restore(); K.iconL(LIC[e.k] || 'icon_st_work', cx, cy, r * 1.5, '#f0d896'); } }
  function feed(p, yB) { const L = []; { const seen = new Set(); for (const e of logsOf(p.id).slice().reverse()) { if (L.length >= 3) break; if (e.t !== undefined && e.t < TK.S.t - 1) break; const k = logTxt(e)[1]; if (seen.has(k)) continue; seen.add(k); L.push(e); } }   /* r3.825：只放最近一回合、同一句只放一次（原本倉庫損失疊三則） */ if (!L.length) return yB; const c = ctx(), xr = G.LW - 8 - G.SAFE.r; let y = yB - 4;
    const FT = feed.T || (feed.T = new WeakMap()); L.forEach((e, i) => { if (!FT.has(e)) FT.set(e, G.t); const ag = G.t - FT.get(e), fa = Math.max(0, Math.min(1, (276 - ag) / 36)); if (fa <= 0) return; const [who, t] = logTxt(e);   /* r3.819：顯示 4 秒後淡出 */ c.font = `900 ${11 * G.FS()}px ${G.FONT}`; const tt = X.fit(t, 250, 12), w = c.measureText(tt).width + 40, h = 22; y -= h + 3;
      c.globalAlpha = (i ? 0.82 : 1) * fa; chipBg(xr - w, y, w, h, 'rgba(26,15,12,.8)', e.t === S().t || e.t === S().t - 1 ? 'rgba(240,216,150,.8)' : 'rgba(201,164,92,.45)', 11); logIcon(e, who, xr - w + 12, y + h / 2, 9);
      G.txt(tt, xr - w + 26, y + h / 2 + 1, 12, '#efe6d2', 'left', G.FONT, 900); c.globalAlpha = 1; X.push({ x: xr - w, y, w, h, t: 'feed' + i, f: () => { if (U.ext.v2cityinfo && TK.CARD) { X.panel({ k: 'v2cityinfo', id: p.id, tab: 'log', back: p }); return; } p.tab = 'log'; p.sel = null; p.mode = null; } }); });
    return y; }
  const TABS = [['fac', '設施一覽'], ['inc', '收支'], ['log', '近況']];
  function bottomTabs(p, open) { const y = G.LH - 30 - G.SAFE.b, w = 70, xr = G.LW - 8 - G.SAFE.r; if (open) return y;   /* 面板打開時改畫在面板頂端 */
    TABS.forEach(([k, t], i) => { const bx = xr - (TABS.length - i) * (w + 4), on = p.tab === k; if (!K.nine(on ? 'ui_tab2_on' : 'ui_tab2_n', bx, y, w, 22, 0.5)) X.box(bx, y, w, 22, on ? 'rgba(133,79,11,.95)' : 'rgba(26,15,12,.82)', on ? '#f0d896' : 'rgba(201,164,92,.6)', 11);
      G.txt(t, bx + w / 2, y + 12, 12, on ? '#fff0c0' : '#efe6d2', 'center', G.FONT_S, 900); X.push({ x: bx, y: y - 4, w, h: 30, t: 'tab_' + k, f: () => { if (U.ext.v2cityinfo && TK.CARD) { X.panel({ k: 'v2cityinfo', id: p.id, tab: k, back: p }); return; } p.tab = on ? 'b' : k; p.sel = null; p.mode = null; U.V.sc = 0; } }); });   /* r3.826：改開新版清單頁 */
    return y; }
  const thumb = (n, x0, y0, s, al) => { const im = ci(n), m = META[n]; if (!im) return; const bb = m ? [m[4], m[5], m[6], m[7]] : [0, 0, im.naturalWidth, im.naturalHeight], k = s / Math.max(bb[2], bb[3]), w = bb[2] * k, h = bb[3] * k, c = ctx();
    if (al !== undefined) c.globalAlpha = al; c.drawImage(im, bb[0], bb[1], bb[2], bb[3], x0 + (s - w) / 2, y0 + (s - h) / 2, w, h); c.globalAlpha = 1; };
  function goTile(p, t) { const [i, j] = CG().unkey(t), [mx, my] = CG().pos(i, j); p.tab = 'b'; p.sel = t; p.mode = null; if (p.cam) { p.cam.x = mx; p.cam.y = my - 40; p.vx = p.vy = 0; } }
  /* 設施一覽：點一列跳到那一格 */
  const LHs = s => Math.round(s * G.FS()) + 2;   /* 一行字的高度（跟字體設定走） */
  function facRows(id) { const x = S().X[id], cg = CG();
    const R = [{ k: 'honmaru', lv: x.hm || 1, t: CK(), i: -1 }].concat((x.b || []).map((b, i) => (b ? Object.assign({ i }, b) : null)).filter(Boolean).sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : b.lv - a.lv)));
    for (const qq of TK.qs(x)) if (qq.k === 'b' && qq.to === 1) R.push({ k: qq.b, lv: 0, t: qq.t, i: -2 }); (x.ft || []).forEach(q => { if (q.t) R.push({ k: '_ft', fid: q.id, lv: 0, t: q.t, i: -3 }); });
    const ZO = TK.ZONE; if (ZO && ZO.ready()) { const cb = ZO.combos(x), sz = cg.zonesOf(x), zr = [];   /* r3.819：町（單類町、組合町、差一棟、未發現） */
      sz.forEach(q => zr.push({ k: '_z1', q })); cb.forEach(o => zr.push({ k: '_zc', o }));
      const near = ZO.list().filter(z => !z.need._adj && !cb.some(o => o.z.id === z.id) && ZO.miss(x, z) === 1); near.slice(0, 3).forEach(z => zr.push({ k: '_zn', z }));
      const unk = ZO.list().length - cb.length - near.length; if (unk > 0) zr.push({ k: '_zu', n: unk }); R.unshift(...zr); }
    return R; }
  function pnFac(p, x0, y, w, bot) { const id = p.id, x = S().X[id], N = D().N, st = sty(id), cg = CG(), R = facRows(id);
    const RH = Math.max(38, LHs(13) + LHs(12) + 8), y1 = 4 + LHs(13) / 2, y2 = y1 + LHs(13) / 2 + LHs(12) / 2 + 1; X.scrollBox(x0 - 4, y, w + 8, bot - y, R.length * RH, oy => { const r0 = X.reg(); R.forEach((b, n) => { const yy = y + n * RH - oy; if (yy + RH < y || yy > bot) return; X.setReg(r0 && yy >= y - 1 && yy + RH - 2 <= bot + 1);
      if (b.k && b.k[0] === '_' && b.k[1] === 'z') { X.box(x0, yy + 1, w, RH - 4, 'rgba(240,226,190,.75)', 'rgba(133,79,11,.35)', 4); const ZO = TK.ZONE;
        if (b.k === '_z1') { G.txt(b.q.n, x0 + 8, yy + y1, 13, P.ink, 'left', G.FONT_S, 900); G.txt(b.q.size + ' 棟相連　+' + Math.round(b.q.k * 100) + '%', x0 + 8, yy + y2, 12, P.ok, 'left', G.FONT_S, 900); X.push({ x: x0, y: yy + 1, w, h: RH - 4, t: 'fz' + n, f: () => goTile(p, b.q.tiles[0]) }); return; }
        if (b.k === '_zc') { const z = b.o.z, l = b.o.lm, q = ZO.lmQ(x).find(q2 => q2.z === z.id); G.txt(z.n, x0 + 8, yy + y1, 13, P.ink, 'left', G.FONT_S, 900); G.txt(X.fit(Object.entries(z.zb).map(([k2, v]) => ZO.kn(k2, v)).join('、'), w - 96, 12), x0 + 8, yy + y2, 12, P.ok, 'left', G.FONT_S, 900);
          if (l) X.btn(x0 + w - 82, yy + 5, 78, RH - 12, z.ln + ' Lv' + l.lv, () => goTile(p, l.t), { fs: 11 }); else if (q) G.txt(z.ln + ' 施工中', x0 + w - 6, yy + RH / 2, 12, '#9a5a10', 'right', G.FONT_S, 900);
          else { const ok = ZO.canBuild(pf(), id, z.id); X.btn(x0 + w - 82, yy + 5, 78, RH - 12, '蓋' + z.ln, () => { p.mode = 'lmb'; p.lz = z.id; p.sel = null; p.tab = 'b'; }, { fs: 11, main: ok === true, off: ok !== true, why: ok }); } return; }
        if (b.k === '_zn') { G.txt(b.z.n, x0 + 8, yy + y1, 13, P.sub, 'left', G.FONT_S, 900); G.txt(X.fit('還差一棟：' + ZO.needTxt(x, b.z), w - 16, 12), x0 + 8, yy + y2, 12, P.sub, 'left'); return; }
        G.txt('？？？', x0 + 8, yy + y1, 13, P.sub, 'left', G.FONT_S, 900); G.txt('還有 ' + b.n + ' 種組合町未發現', x0 + 8, yy + y2, 12, P.sub, 'left'); return; }
      const ing = b.i === -2 || !!TK.qBld(x, b.i), off = b.off > S().t, mul = b.i >= 0 && !off ? cg.mul(x, b.i) : 1;
      X.box(x0, yy + 1, w, RH - 4, p.sel === b.t ? 'rgba(201,164,92,.28)' : 'rgba(255,250,236,.7)', 'rgba(133,79,11,.3)', 4);
      if (b.i === -3) { const fe = ((N.city || {}).feat || {})[b.fid] || ['']; const im = M().img('feat_' + b.fid, 'feat'); if (im) ctx().drawImage(im, 60, 80, 300, 280, x0 + 3, yy + 3, RH - 8, (RH - 8) * 280 / 300);
        G.txt(fe[0], x0 + RH + 2, yy + y1, 13, P.ink, 'left', G.FONT_S, 900); G.txt(featTxt(b.fid).join(' '), x0 + RH + 2, yy + y2, 12, P.sub, 'left'); X.push({ x: x0, y: yy + 1, w, h: RH - 4, t: 'fac' + n, f: () => goTile(p, b.t) }); return; }
      thumb(b.i === -1 ? 'city_keep_' + st + '_' + Math.max(1, Math.min(5, b.lv)) : b.i === -2 ? 'site_scaffold' : bName(b.k, st, b.lv), x0 + 3, yy + 3, RH - 8, off ? 0.5 : undefined);
      { const c = ctx(); c.font = `900 ${13 * G.FS()}px ${G.FONT_S}`; const nw = c.measureText(N.bld[b.k].n).width; G.txt(N.bld[b.k].n, x0 + RH + 2, yy + y1, 13, P.ink, 'left', G.FONT_S, 900); G.txt(b.lv ? 'Lv' + b.lv : '新建', x0 + RH + 2 + nw + 8, yy + y1, 12, P.acc, 'left', G.FONT, 900); }
      G.txt(X.fit(ing ? '施工中' : off ? '移建中' : b.i === -1 ? '建築上限 ' + TK.slots(x) + ' 棟' : EF[b.k] || '', w - RH - 60, 12), x0 + RH + 2, yy + y2, 12, ing || off ? '#9a5a10' : P.sub, 'left');
      if (b.i >= 0 && !off) G.txt('×' + mul.toFixed(2), x0 + w - 6, yy + RH / 2 - 1, 12, mul >= 1.005 ? P.ok : mul <= 0.995 ? P.ng : P.sub, 'right', G.FONT, 900);
      X.push({ x: x0, y: yy + 1, w, h: RH - 4, t: 'fac' + n, f: () => goTile(p, b.t) }); }); X.setReg(r0); }); }
  /* 城防：防禦設施格（427）。一格一張卡：圖、名稱、等級、狀態；升級、修理、更換。點空位或更換 → 選設施 */
  function pnWall(p, x0, y, w, bot) { const id = p.id, x = S().X[id], DF = TK.DFX, f = pf(), c = ctx(); if (!DF) return;
    const L = DF.of(id) || [], n = DF.slots(id), lv = DF.lvOf(id), fimg = k => M().img('def_' + k + '_A', 'war');
    const pic = (k, px, py, s2, al) => { const im = fimg(k); if (!im) return; c.save(); if (al !== undefined) c.globalAlpha = al; c.drawImage(im, px, py, s2, s2); c.restore(); };
    if (p.wp !== null && p.wp !== undefined && U.ext.v2wall) { const i = p.wp; p.wp = null; X.panel({ k: 'v2wall', id, i, back: p }); return; }   /* r3.826：更換、新建改用新版卷軸卡 */
    if (p.wp !== null && p.wp !== undefined) { const i = p.wp, cur = L[i], ks = DF.kinds(id).filter(k => !cur || k !== cur.k);
      G.txt(cur ? '更換「' + DF.name(cur.k) + '」' : '蓋新設施', x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); X.btn(x0 + w - 60, y - 2, 60, 32, '返回', () => { p.wp = null; U.V.sc = 0; }, { fs: 13 }); y += 30;
      const RH = Math.max(78, Math.round(6 + LHs(14) + LHs(12) * 2 + 28 + 16)); X.scrollBox(x0 - 4, y, w + 8, bot - y, ks.length * RH, oy => { const r0 = X.reg(); ks.forEach((k, m) => { const yy = y + m * RH - oy; if (yy + RH < y || yy > bot) return; X.setReg(r0 && yy >= y - 1 && yy + RH - 2 <= bot + 1);
        const cost = DF.cost(k, 1), can = TK.afford(f, cost); X.box(x0, yy + 1, w, RH - 6, 'rgba(255,250,236,.75)', 'rgba(133,79,11,.3)', 4); pic(k, x0 + 4, yy + 5, 62);
        const l1 = 6 + LHs(14) / 2, l2 = l1 + LHs(14) / 2 + LHs(12) / 2 + 2, l3 = l2 + LHs(12) / 2 + 12; G.txt(X.fit(DF.name(k), w - 76 - 70, 14), x0 + 72, yy + l1, 14, P.ink, 'left', G.FONT_S, 900); { const ds = ((D().N.dfx || {}).d || {})[k] || '', dw = w - 76 - 70; ctx().font = `400 ${12 * G.FS()}px ${G.FONT}`; const L2 = G.wrap ? G.wrap(ds, dw) : [ds]; if (L2.length > 1) { G.txt(X.fit(L2[0], dw, 12), x0 + 72, yy + l2, 12, P.sub, 'left'); G.txt(X.fit(L2.slice(1).join(''), w - 76 - 8, 12), x0 + 72, yy + l2 + LHs(12), 12, P.sub, 'left'); costRow(x0 + 72, yy + l3 + LHs(12), cost); } else { G.txt(ds, x0 + 72, yy + l2, 12, P.sub, 'left'); costRow(x0 + 72, yy + l3, cost); } }   /* r3.825（N12）：說明換兩行，不截斷 */
        X.btn(x0 + w - 66, yy + 5, 62, 30, '建造', () => { if (X.res(DF.build(f, id, i, k))) { p.wp = null; X.toast(DF.name(k) + ' 開工'); } }, { main: 1, fs: 13, off: !can, why: '資源不足' }); }); X.setReg(r0); }); return; }
    G.txt('城防', x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); G.txt(X.fit('Lv' + lv + '　可用 ' + Math.min(L.filter(q => q && !q.q && q.r > 0).length, n) + '／' + n, w - 50, 13), x0 + w, y + 10, 13, P.acc, 'right', G.FONT, 900); y += 28;
    const rows = []; for (let i = 0; i < n; i++) rows.push(i);
    const W1 = 6 + LHs(14) / 2, W2 = W1 + LHs(14) / 2 + LHs(12) / 2 + 2, W3 = W2 + LHs(12) + 2, WB = W3 + LHs(12) / 2 + 6, RH = Math.max(104, Math.round(WB + 32 + 10)); X.scrollBox(x0 - 4, y, w + 8, bot - y, rows.length * RH, oy => { const r0 = X.reg(); rows.forEach(i => { const yy = y + i * RH - oy, q = L[i]; if (yy + RH < y || yy > bot) return; X.setReg(r0 && yy >= y - 1 && yy + RH - 2 <= bot + 1);
      X.box(x0, yy + 1, w, RH - 6, 'rgba(255,250,236,.75)', 'rgba(133,79,11,.3)', 4);
      if (!q) { G.txt('空位', x0 + 14, yy + 22, 14, P.sub, 'left', G.FONT_S, 900); X.btn(x0 + 10, yy + 44, w - 20, 34, '蓋設施', () => { p.wp = i; U.V.sc = 0; }, { main: 1, fs: 14 }); return; }
      pic(q.k, x0 + 4, yy + 5, 58, q.r > 0 ? undefined : 0.45); G.txt(DF.name(q.k), x0 + 68, yy + W1, 14, P.ink, 'left', G.FONT_S, 900); G.txt('Lv' + q.lv, x0 + w - 8, yy + W1, 13, P.acc, 'right', G.FONT, 900);
      const st = q.q ? ['工程中，還要 ' + TK.dLeft(S().t + q.q) + ' 日', '#9a5a10'] : !q.r ? ['已毀，要修理', P.ng] : q.r < 1 ? ['耐久 ' + Math.round(q.r * 100) + '%，會慢慢修回', '#9a5a10'] : [((D().N.dfx || {}).d || {})[q.k] || '', P.sub];
      G.txt(X.fit(st[0], w - 76, 12), x0 + 68, yy + W2, 12, st[1], 'left');
      const bw = (w - 20 - 8) / 2, by2 = yy + WB - 6, cap = DF.cap(f, q.k);
      if (!q.r && !q.q) { const fc = DF.fixCost(q, S().X[id]); costRow(x0 + 68, yy + W3, fc); X.btn(x0 + 10, by2 + 6, bw, 32, '修理', () => X.res(DF.fix(f, id, i)), { main: 1, fs: 13, off: !TK.afford(f, fc), why: '資源不足' }); }
      else { const uc = q.lv < 3 ? DF.cost(q.k, q.lv + 1) : null; if (uc && !q.q && q.lv < cap) costRow(x0 + 68, yy + W3, uc); else if (q.lv < 3 && !q.q && q.lv >= cap) G.txt(X.fit('研發城防科技後可升級', w - 76, 12), x0 + 68, yy + W3, 12, P.sub, 'left'); const why = q.q ? '工程中' : q.lv >= 3 ? '已達最高等級' : q.lv >= cap ? '要先研發城防科技' : '資源不足';
        X.btn(x0 + 10, by2 + 6, bw, 32, q.lv >= 3 ? '最高等級' : '升級 Lv' + (q.lv + 1), () => X.res(DF.up(f, id, i)), { main: 1, fs: 13, off: !!q.q || q.lv >= cap || !uc || !TK.afford(f, uc), why }); }
      X.btn(x0 + 10 + bw + 8, by2 + 6, bw, 32, '更換', () => { p.wp = i; U.V.sc = 0; }, { fs: 13, off: !!q.q, why: '工程中' }); }); X.setReg(r0); }); }
  /* 收支：這座城每回合的收入，逐項列出來源 */
  function incRows(id) { const x = S().X[id], N = D().N, n = N, cg = CG(), inc = TK.siteIncome(id);
    const sf = TK.secF(x), E = TK.ecoOf(x), aut = TK.season() === 2 ? n.income.autumnFood : 1, gF = (E.pol + 50) * (n.income.gK || 3.7) / 1000 * sf, fF = (E.pol / 2 + 75) * (n.income.fK || 5.15) / 1000 * sf * aut, rows = [];
        rows.push(['商業 ' + Math.round(x.dev.com), 'gold', x.dev.com * gF, null]);
    rows.push(['農業 ' + Math.round(x.dev.agr) + (aut > 1 ? '　秋收' : ''), 'food', x.dev.agr * fF, null]);
    { const bf = n.income.baseFood; if (bf) rows.push([x.cap ? '主城基本糧' : '城基本糧', 'food', x.cap ? bf.cap : bf.city, null]); }
    (x.b || []).forEach((b, i) => { if (!b) return; const bd = N.bld[b.k], m = cg.mul(x, i), zs = cg.zoneAt ? cg.zoneAt(x, b.k, b.t, i) : null, srcs = cg.bonOf(x, i).src, sub = zs ? zs.n + ' +' + Math.round(zs.k * 100) + '%' : srcs && srcs[0] ? srcs[0][0] : null;
      if (bd.comPt) rows.push([bd.n + ' Lv' + b.lv, 'gold', bd.comPt * b.lv * m * gF, m, sub, b.t]);
      if (bd.agrPt) rows.push([bd.n + ' Lv' + b.lv, 'food', bd.agrPt * b.lv * m * fF, m, sub, b.t]);
      if (bd.goldF) rows.push([bd.n + ' Lv' + b.lv, 'gold', bd.goldF * b.lv * m * sf, m, sub, b.t]);
      for (const r of TK.RES) { if (!bd[r]) continue; const v = r === 'gold' || r === 'food' ? (r === 'gold' ? E.gold * sf : E.food * sf * aut) * bd[r] * b.lv * m : bd[r] * b.lv * m * sf; rows.push([bd.n + ' Lv' + b.lv, r, v, m, sub, b.t]); } });
    if (x.pb) { const PR = { 金: 'gold', 糧: 'food', 木: 'wood', 石: 'stone', 鐵: 'iron' }, r = PR[D().S[id].prod]; if (r) rows.push(['產出建物 Lv' + x.pb, r, N.siteProd[x.pb] || 0, null]); }
    const sum = {}; rows.forEach(rw => { sum[rw[1]] = (sum[rw[1]] || 0) + rw[2]; }); TK.RES.forEach(r => { const d = (inc[r] || 0) - Math.round(sum[r] || 0); if (Math.abs(d) >= 1) rows.push([d > 0 ? '研發、城主、武將加成' : '治安、災害減產', r, d, null]); });
    rows.forEach(rw => { rw[2] *= 3; }); return { rows, inc: TK.mInc(id), sf }; }   /* 畫面寫每月 */
  function pnInc(p, x0, y, w, bot) { const id = p.id, { rows, inc, sf } = incRows(id);
    const cw = w / 5; X.box(x0, y, w, 38, 'rgba(255,250,236,.75)', 'rgba(133,79,11,.3)', 4); TK.RES.forEach((r, i) => { const bx = x0 + i * cw + cw / 2; K.icon(RI[r], bx, y + 11, 17); G.txt('+' + num(inc[r] || 0), bx, y + 28, 12, (inc[r] || 0) > 0 ? P.ink : P.dim, 'center', G.FONT, 900); }); y += 44;
    if (sf < 1) G.txt(sf ? '治安偏低，產量減半' : '治安過低，城內停產', x0, y + 4, 12, P.ng, 'left', G.FONT_S, 900), y += 18;
    const RH = Math.max(36, LHs(13) + LHs(12) + 6), i1 = 3 + LHs(13) / 2, i2 = i1 + LHs(13) / 2 + LHs(12) / 2 + 1; X.scrollBox(x0 - 4, y, w + 8, bot - y, rows.length * RH, oy => { const r0 = X.reg(); rows.forEach((rw, k) => { const yy = y + k * RH - oy; if (yy + RH < y || yy > bot) return; X.setReg(r0 && yy >= y - 1 && yy + RH <= bot + 1);
      const [t, r, v, m, src, tile] = rw; if (k % 2 === 0) { ctx().fillStyle = 'rgba(133,79,11,.07)'; ctx().fillRect(x0, yy, w, RH); }
      G.txt(X.fit(t, 118, 13), x0 + 4, yy + (src ? i1 : RH / 2 + 1), 13, P.ink, 'left', G.FONT_S, 900); if (src) G.txt(X.fit(src, w - 8, 12), x0 + 4, yy + i2, 12, P.ok, 'left', G.FONT_S, 900);
      const vy = src ? yy + i1 : yy + RH / 2 + 1; K.icon(RI[r], x0 + 132, vy - 1, 16); G.txt((v >= 0 ? '+' : '') + Math.round(v), x0 + 144, vy, 13, v >= 0 ? P.ink : P.ng, 'left', G.FONT, 900);
      if (m) G.txt('×' + m.toFixed(2), x0 + w - 4, vy, 13, m >= 1.005 ? P.ok : m <= 0.995 ? P.ng : P.sub, 'right', G.FONT, 900);
      if (tile) X.push({ x: x0, y: yy, w, h: RH, t: 'inc' + k, f: () => goTile(p, tile) }); }); X.setReg(r0); }); }
  /* 旬報：這座城最近 10 件事 */
  function pnLog(p, x0, y, w, bot) { const L = logsOf(p.id).slice(-10).reverse(), sea = D().N.seasons;
    if (!L.length) { G.txt('還沒有消息', x0 + w / 2, y + 30, 12, P.dim, 'center', G.FONT_S, 900); return; }
    const RH = 40; X.scrollBox(x0 - 4, y, w + 8, bot - y, L.length * RH, oy => { L.forEach((e, k) => { const yy = y + k * RH - oy; if (yy + RH < y || yy > bot) return; const [who, t] = logTxt(e);
      X.box(x0, yy + 1, w, RH - 4, e.t >= S().t - 1 ? 'rgba(255,248,226,.9)' : 'rgba(255,250,236,.6)', 'rgba(133,79,11,.3)', 4); logIcon(e, who, x0 + 17, yy + RH / 2 - 1, 13);
      G.txt(TK.timeTxt(e.t), x0 + 36, yy + 11, 11, P.sub, 'left', G.FONT, 900); G.txt(X.fit(t, w - 42, 12), x0 + 36, yy + 25, 12, P.ink, 'left', G.FONT_S, 900); }); }); }
  /* ---------- 右側面板 ---------- */
  const costRow = (x0, y, c) => { let tx = x0; TK.RES.forEach(r => { if (!c || !c[r]) return; const ok = (S().F[pf()].res[r] || 0) >= c[r]; K.icon(RI[r], tx + 9, y, 18); G.txt(String(c[r]), tx + 20, y + 1, 12, ok ? P.ink : P.ng, 'left', G.FONT, 900);
    const g = ctx(); g.font = `900 ${12 * G.FS()}px ${G.FONT}`; tx += 26 + g.measureText(String(c[r])).width + 6; }); };
  function traits(id, i, j, x0, y, w) { const tr = CG().trait(id, i, j), ks = Object.keys(tr).filter(k => TRN[k]); let tx = x0; const c = ctx();
    const linked = CG().linked(id, i, j); ks.concat(linked ? [] : ['_nl']).forEach(k => { const t = k === '_nl' ? '沒接上道路' : TRN[k]; c.font = `900 ${11 * G.FS()}px ${G.FONT_S}`; const tw = c.measureText(t).width + 14; if (tx + tw > x0 + w) return;
      X.box(tx, y, tw, 18, k === '_nl' ? 'rgba(184,53,42,.14)' : 'rgba(59,109,17,.12)', k === '_nl' ? '#b8352a' : '#3b6d11', 9); G.txt(t, tx + tw / 2, y + 10, 12, k === '_nl' ? '#9a2a20' : '#2f5a0e', 'center', G.FONT_S, 900); tx += tw + 5; });
    return ks.length || !linked ? 24 : 0; }
  const Z4 = (t, k) => TK.ZONE.cells(t).includes(k);
  function pnSel(p, x0, y, w, bot) { const id = p.id, x = S().X[id], N = D().N, fs = S().F[pf()], cg = CG(), [i, j] = cg.unkey(p.sel), d = cg.d(i, j), k = p.sel;
    const head = (t, r) => { G.txt(t, x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); if (r) G.txt(r, x0 + w, y + 10, 13, P.acc, 'right', G.FONT, 900); y += 26; };
    if (d <= 1) return pnBld(p, -1, x0, y, w, bot);
    const bi = cg.bAt(x)[k]; if (bi !== undefined && bi >= 0) return pnBld(p, bi, x0, y, w, bot, i, j);
    if (bi === -4) { const ZO = TK.ZONE, zid = ZO.at(x, k), z = ZO.of(zid) || {}, l = (x.lm || []).find(o => Z4(o.t, k)), lv = l ? l.lv : 0, dorm = l && !ZO.active(x, zid);   /* r3.819：地標 */
      head(z.ln || '地標', l ? 'Lv ' + lv + '／3' : '建造中'); G.txt(z.n || '', x0, y + 4, 12, P.sub, 'left', G.FONT_S, 900); y += 22;
      if (dorm) { G.txt('休眠中', x0, y + 4, 13, P.ng, 'left', G.FONT_S, 900); y += 22; }
      Object.entries(z.lb || {}).forEach(([k2, v]) => { G.txt(ZO.kn(k2, v * [1, 1, 1.5, 2][Math.max(1, lv)]), x0, y + 4, 13, dorm ? P.sub : P.ok, 'left', G.FONT_S, 900); y += 20; });
      G.txt(z.fd || '', x0, y + 4, 13, dorm ? P.sub : P.ink, 'left', G.FONT_S, 900); y += 26; if (!l) return;
      const bw = (w - 8) / 2, fx = z.fn === 'katana' ? ['打造名刀', () => { const r = ZO.craft(pf(), id); if (typeof r === 'string' && r.length > 6) X.toast(r); else X.toast('打造了「' + r + '」'); }] : z.fn === 'nanban' ? ['購買南蠻貨', () => { const r = ZO.nanban(pf(), id); X.toast(typeof r === 'string' && r.length > 6 ? r : '購入「' + r + '」'); }] : z.fn === 'fx' ? ['糧 ' + ZO.FX[0] + ' 換金 ' + ZO.FX[1], () => X.res(ZO.fx(pf(), id))] : null;
      if (fx) { costRow(x0, bot - 76, z.fn === 'katana' ? ZO.KAT : z.fn === 'nanban' ? ZO.NB : {}); X.btn(x0 + bw + 8, bot - 40, bw, 34, fx[0], fx[1], { fs: 12, off: dorm, why: '休眠中' }); }
      const ok = ZO.canUp(pf(), id, zid); if (lv < 3) { if (!fx) costRow(x0, bot - 76, ZO.cost(lv + 1)); X.btn(x0, bot - 40, fx ? bw : w, 34, '升級 Lv' + (lv + 1), () => U.supPick('派誰監工「' + z.ln + '」升級？', n => ZO.up(pf(), id, zid, n), p), { main: 1, fs: 13, off: ok !== true, why: ok }); }
      return; }
    if (bi === -3) { const fq = (x.ft || []).find(q => q.t === k), fe = ((N.city || {}).feat || {})[fq.id] || ['', '', 0], ft = featTxt(fq.id);
      head(fe[0], '特色建築'); G.txt(ft[0], x0, y + 6, 13, P.ink, 'left', G.FONT_S, 900); G.txt(ft[1], x0 + w, y + 6, 13, P.ok, 'right', G.FONT, 900); return; }
    if (bi === -2) { const qq = TK.qTile(x, k); if (!qq) return; head(N.bld[qq.b].n, '建造中'); G.txt(EF[qq.b] || '', x0, y + 6, 12, P.sub); y += 24; X.secHead(x0, y, w, '完工', '剩 ' + TK.qDays(qq) + ' 日'); y += 16; K.bar(x0, y, w, 10, 1 - TK.qDays(qq) / Math.max(TK.qDays(qq), TK.timeOf(1, x) * 10)); return; }
    const t = cg.terAt(id, i, j);
    if (t && t !== 'hill') { head(cg.TN[t]); G.txt(TEF[t] || '', x0, y + 6, 12, P.sub);
      const cgn = cg.clearGain(t); if (cgn) { y += 26; K.icon(RI[cgn[0]], x0 + 8, y + 6, 16); G.txt('+' + cgn[1], x0 + 20, y + 7, 13, P.ok, 'left', G.FONT, 900); X.btn(x0, bot - 40, w, 34, '開墾　金' + ((N.city && N.city.clearGold) || 50), () => { if (X.res(cg.clear(pf(), id, i, j))) X.toast(TK.RN[cgn[0]] + ' +' + cgn[1]); }, { main: 1, fs: 13, off: !fs.cmd || cg.d(i, j) > cg.reach(x), why: !fs.cmd ? '命令不足' : '本丸等級不足' }); } return; }
    if (cg.isRoad(x, i, j)) { head('大手道'); G.txt('兩側的市場、倉庫有主街加成', x0, y + 6, 12, P.sub); return; }
    const BRC = (N.city && N.city.bigRoad) || 50;
    if (cg.isRd(x, i, j)) { head('小路'); X.btn(x0, bot - 40, w, 34, '改鋪大路　金' + BRC, () => X.res(cg.bigRoad(pf(), id, i, j)), { fs: 14 }); return; }
    if (cg.isRb(x, i, j)) { head('大路'); X.btn(x0, bot - 40, w, 34, '拆掉大路', () => X.res(cg.bigRoad(pf(), id, i, j)), { fs: 14 }); return; }
    const house = cg.houses(id).includes(k); head(house ? '町屋' : t === 'hill' ? '小山' : '空地'); y += traits(id, i, j, x0, y, w);
    const full = TK.freeSlot(x) < 0, bw = (w - 8) / 2;
    X.btn(x0, bot - 40, bw, 34, '建造', () => { p.mode = 'build'; p.bt = k; p.pick = null; }, { main: 1, fs: 14, off: TK.qFull(x) || full, why: full ? '建築已達上限' : '同時施工已滿（' + TK.qs(x).length + '／' + TK.qMax(x) + '）' });
    X.btn(x0 + bw + 8, bot - 40, bw, 34, '鋪大路　金' + ((N.city && N.city.bigRoad) || 50), () => X.res(cg.bigRoad(pf(), id, i, j)), { fs: 13 }); }
  function pnBld(p, i, x0, y, w, bot, ti, tj) { const id = p.id, x = S().X[id], N = D().N, fs = S().F[pf()], isK = i === -1, b = isK ? { k: 'honmaru', lv: x.hm || 1 } : x.b[i];
    const ing = TK.qBld(x, isK ? -1 : i), bd = N.bld[b.k], cap = isK ? bd.max : Math.min(bd.max, x.hm), max = b.lv >= cap, cost = max ? null : TK.bldCost(b.k, b.lv + 1, x);
    G.txt(bd.n, x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); G.txt('Lv ' + b.lv + '／' + bd.max, x0 + w, y + 10, 14, P.acc, 'right', G.FONT, 900); y += 22; K.bar(x0, y, w, 10, b.lv / bd.max); y += 18;
    if (!isK) y += traits(id, ti, tj, x0, y, w);
    const bn = isK ? null : CG().bonOf(x, i);
    const mul = isK ? 1 : CG().mul(x, i), base = bd.comPt ? ['商業', bd.comPt * b.lv, ''] : bd.agrPt ? ['農業', bd.agrPt * b.lv, ''] : bd.goldF ? ['金', bd.goldF * b.lv * 3, '／月'] : bd.gold ? ['金收入', bd.gold * 100 * b.lv, '%'] : bd.food ? ['糧產量', bd.food * 100 * b.lv, '%'] : bd.wood ? ['木材', bd.wood * b.lv * 3, '／月'] : bd.stone ? ['石材', bd.stone * b.lv * 3, '／月'] : bd.iron ? ['鐵', bd.iron * b.lv * 3, '／月'] : null;
    const ef = isK ? '影響範圍 ' + (2 * CG().R(x) + 1) + '×' + (2 * CG().R(x) + 1) + '・建築上限 ' + TK.slots(x) + ' 棟' : base ? base[0] + ' +' + Math.round(base[1] * mul) + base[2] : b.k === 'kenkyu' ? '同時研究 ' + Math.max(1, Math.min(5, b.lv)) + ' 項・研發點 ×' + (D().T.kc[b.lv] || 1) : EF[b.k] || '';
    G.txt(ef, x0, y + 6, 12, P.sub); if (!isK && Math.abs(mul - 1) > 0.005) G.txt('×' + mul.toFixed(2), x0 + w, y + 6, 12, mul < 1 ? P.ng : P.ok, 'right', G.FONT, 900); y += 20;
    if (bn && bn.src.length) { bn.src.slice(0, 4).forEach(([t, v]) => { G.txt(t, x0 + 8, y + 6, 12, P.sub); G.txt((v > 0 ? '+' : '') + Math.round(v * 100) + '%', x0 + w, y + 6, 12, v > 0 ? P.ok : P.ng, 'right', G.FONT, 900); y += LHs(12) + 2; }); }
    y += 12;   /* r3.826：加成列與「升級到」標題拉開，不再擠在一起 */
    if (ing) { X.secHead(x0, y, w, '升到 Lv' + ing.to + ' 工程中', '剩 ' + TK.qDays(ing) + ' 日'); y += 16; K.bar(x0, y, w, 10, 1 - TK.qDays(ing) / Math.max(TK.qDays(ing), TK.timeOf(ing.to, x) * 10)); y += 24; }
    X.secHead(x0, y, w, max ? '等級' : '升級到 Lv' + (b.lv + 1), max ? '' : '工期 ' + TK.timeOf(b.lv + 1, x) * 10 + ' 日'); y += 20;
    if (max) G.txt(b.lv >= bd.max ? '已達最高等級' : '要先把本丸升到 Lv' + (b.lv + 1), x0, y + 4, 12, P.sub); else costRow(x0, y + 4, cost);
    if (b.k === 'kenkyu' && !max) { y += 26; G.txt('升級後：同時研究 ' + Math.min(5, b.lv + 1) + ' 項・研發點 ×' + (D().T.kc[b.lv + 1] || 1), x0, y + 4, 12, P.ok); }
    if (isK && !max) { y += 26; G.txt('升級後：範圍擴到 ' + (2 * CG().R(x) + 3) + '×' + (2 * CG().R(x) + 3) + '・上限 ' + (((N.city && N.city.cap) || [])[b.lv + 1] || '') + ' 棟' + ([2, 4].includes(b.lv) ? '・多一道城牆' : ''), x0, y + 4, 12, P.ok); }
    if (p.cf === 'demo' && !isK) { const back = CG().demoRefund(x, b); X.box(x0 - 4, bot - 120, w + 8, 74, 'rgba(184,53,42,.08)', '#b8352a', 6); G.txt('拆除後退回', x0 + 4, bot - 106, 12, P.ink, 'left', G.FONT_S, 900); costRow(x0 + 4, bot - 84, back);
      const bw = (w - 8) / 2; X.btn(x0, bot - 40, bw, 34, '取消', () => { p.cf = null; }, { fs: 13 }); X.btn(x0 + bw + 8, bot - 40, bw, 34, '拆除', () => { if (X.res(CG().demolish(pf(), id, i))) { p.cf = null; p.sel = null; } }, { main: 1, fs: 13, off: !!ing || !fs.cmd, why: ing ? '這棟正在施工' : '命令不足' }); return; }
    if (isK && !x.cap) { const cc = (N.capMove && N.capMove.c) || { gold: 2000 }; X.btn(x0, bot - 78, w, 32, '遷都　金 ' + cc.gold, () => { if (X.res(TK.moveCap(pf(), id))) X.toast(M().siteName(id) + ' 成為主城'); }, { fs: 13, off: !fs.cmd || !TK.afford(pf(), cc), why: !fs.cmd ? '命令不足' : '資源不足' }); }   /* 遷都 */
    const by = isK ? bot - 40 : bot - 78; X.btn(x0, by, w, 34, '升級', () => U.supPick('派誰監工「' + bd.n + '」升級？', n => TK.upBld(pf(), id, i, 0, n), p), { main: 1, fs: 14, off: max || !!ing || TK.qFull(x) || !fs.cmd, why: max ? (b.lv >= bd.max ? '已達最高等級' : '建築等級不能超過本丸') : ing ? '這棟正在施工' : TK.qFull(x) ? '同時施工已滿（' + TK.qs(x).length + '／' + TK.qMax(x) + '）' : '命令不足' });
    if (b.k === 'shuren' && !ing) X.btn(x0, by - 40, w, 34, '修練武將', () => X.panel({ k: 'shuren', id, back: p }), { main: 1, fs: 14 });   /* 修練所：開修練畫面 */
    if (!isK) { const bw = (w - 8) / 2; X.btn(x0, bot - 38, bw, 32, '移建', () => { p.mode = 'move'; p.mi = i; p.mt = null; }, { fs: 13, off: !!ing || !fs.cmd, why: ing ? '這棟正在施工' : '命令不足' }); X.btn(x0 + bw + 8, bot - 38, bw, 32, '拆除', () => { p.cf = 'demo'; }, { fs: 13 }); } }
  /* 建築圖紙（建造）：4 欄卡片＋下方說明與這一格的加成預覽 */
  /* r3.826：側欄分頁＝清單頁同款墨色分頁 */
  function inkTabs(x0, y, w, L, cur, set, h) { h = h || 30; const c = ctx(), tw = w / L.length; L.forEach(([k, t], n) => { const bx = x0 + n * tw, on = cur === k; if (on && !(TK.U2 && TK.U2.draw('u2_tab_ink', bx + 1, y - 1, tw - 2, h + 2))) { c.fillStyle = '#2a1a10'; G.rr(bx + 2, y + 2, tw - 4, h - 4, 6); c.fill(); }
      G.txt(X.fit(t, tw - 6, 14), bx + tw / 2, y + h / 2 + 1, 14, on ? '#f3e3c0' : '#2a1a10', 'center', G.FONT_S, 900); X.push({ x: bx, y, w: tw, h, t, b: 1, f: () => set(k) }); }); return h; }
  function pnBlue(p, x0, y, w, bot) { const id = p.id, x = S().X[id], N = D().N, fs = S().F[pf()], cg = CG(), [ti, tj] = cg.unkey(p.bt), st = sty(id), c = ctx();
    G.txt('建築圖紙', x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); X.btn(x0 + w - 56, y, 56, 30, '返回', () => { p.mode = null; p.pick = null; }, { fs: 13 }); y += 28;
    const BC = [['生產', ['ta', 'ichi', 'bassai', 'ishi', 'kaji', 'minato']], ['內政', ['souko', 'shuku', 'kawara', 'chaya', 'jinja']], ['軍事', ['heiei', 'kojo', 'kobo', 'umaya', 'yagura', 'shinobi', 'iyaku']], ['研究', ['kenkyu']], ['修練', ['shuren']]];   /* 圖紙分類 */
    if (!p.bc) p.bc = '生產'; y += inkTabs(x0, y, w, BC.map(([t]) => [t, t]), p.bc, t => { p.bc = t; p.pick = null; }) + 6;
    const inC = (BC.find(q => q[0] === p.bc) || BC[0])[1];
    const ks = Object.keys(N.bld).filter(k => k !== 'honmaru' && inC.includes(k)).map(k => [k, cg.can(id, ti, tj, k), cg.bon(id, k, p.bt, 1).tot]).sort((a, b) => ((b[1] === true) - (a[1] === true)) || b[2] - a[2]);
    const cols = 3, gap = 6, cw = (w - gap * (cols - 1)) / cols, ch = Math.max(64, Math.min(84, cw * 0.82)),   /* r3.826：三欄大格 */ gy = y, gh = Math.max(ch, Math.floor((bot - y - (p.pick ? 132 : 6) + gap) / (ch + gap)) * (ch + gap) - gap),   /* 整列顯示，不切半格 */ tot = Math.ceil(ks.length / cols) * (ch + gap), r0 = X.reg();   /* 圖紙格：固定高度、可捲動，下方留給說明與建造鈕 */
    X.scrollBox(x0, gy, w + 4, gh, tot, oy => { ks.forEach(([k, ok, bv], n) => { const cx = x0 + (n % cols) * (cw + gap), cy = gy + Math.floor(n / cols) * (ch + gap) - oy, on = p.pick === k, im = ci(bName(k, st, 1)), mb = META[bName(k, st, 1)]; if (cy + ch < gy || cy > gy + gh) return; X.setReg(r0 && cy >= gy - 2 && cy + ch <= gy + gh + 2);
      c.fillStyle = ok === true ? 'rgba(255,250,236,.75)' : 'rgba(60,44,30,.18)'; G.rr(cx, cy, cw, ch, 4); c.fill(); c.lineWidth = on ? 2 : 1; c.strokeStyle = on ? '#b8352a' : bv > 0 && ok === true ? '#c9a45c' : 'rgba(133,79,11,.3)'; G.rr(cx + .5, cy + .5, cw - 1, ch - 1, 4); c.stroke();
      if (im) { const bb = mb ? [mb[4], mb[5], mb[6], mb[7]] : [40, 150, 176, 150], th = ch - 18, tw = Math.min(cw - 8, th * bb[2] / bb[3]), tH = tw * bb[3] / bb[2]; c.globalAlpha = ok === true ? 1 : 0.4; c.drawImage(im, bb[0], bb[1], bb[2], bb[3], cx + (cw - tw) / 2, cy + 2 + (th - tH) / 2, tw, tH); c.globalAlpha = 1; }
      G.txt(N.bld[k].n, cx + cw / 2, cy + ch - 10, 14, ok === true ? P.ink : P.dim, 'center', G.FONT_S, 900); if (bv > 0 && ok === true) G.txt('+' + Math.round(bv * 100) + '%', cx + cw - 4, cy + 10, 12, P.ok, 'right', G.FONT, 900);
      X.push({ x: cx, y: cy, w: cw, h: ch, t: 'bp_' + k, f: () => { p.pick = k; } }); }); X.setReg(r0); });
    y = gy + gh + 6; if (!p.pick) return;
    const k = p.pick, bd = N.bld[k], ok = cg.can(id, ti, tj, k), bn = cg.bon(id, k, p.bt, 1), cost = TK.bldCost(k, 1, x);
    G.txt(bd.n, x0, y + 9, 16, P.ink, 'left', G.FONT_S, 900); G.txt(X.fit(EF[k] || '', w * 0.6, 13), x0 + w, y + 9, 13, P.sub, 'right'); y += 22;
    if (bn.src.length) bn.src.slice(0, 3).forEach(([t, v]) => { G.txt(t, x0 + 8, y + 6, 12, P.sub); G.txt((v > 0 ? '+' : '') + Math.round(v * 100) + '%', x0 + w, y + 6, 12, v > 0 ? P.ok : P.ng, 'right', G.FONT, 900); y += LHs(12); });
    costRow(x0, bot - 54, cost); G.txt(TK.timeOf(1, x) * 10 + ' 日', x0 + w, bot - 54, 12, P.sub, 'right');
    X.btn(x0, bot - 38, w, 34, ok === true ? '建造' : ok, () => { const bt = p.bt; U.supPick('派誰監工「' + bd.n + '」？', n => { const r = TK.build(pf(), id, 0, k, 0, bt, n); if (r === true) { p.mode = null; p.pick = null; p.sel = bt; } return r; }, p); }, { main: 1, fs: 14, off: ok !== true || TK.qFull(x) || !fs.cmd || !TK.afford(pf(), cost), why: ok !== true ? ok : TK.qFull(x) ? '同時施工已滿（' + TK.qs(x).length + '／' + TK.qMax(x) + '）' : !fs.cmd ? '命令不足' : '資源不足' }); }
  /* 移建：點目標格 → 預覽加成變化 → 確定 */
  function pnMove(p, x0, y, w, bot) { const id = p.id, x = S().X[id], N = D().N, fs = S().F[pf()], cg = CG(), b = x.b[p.mi]; if (!b) { p.mode = null; return; }
    G.txt('移建：' + N.bld[b.k].n, x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); y += 30;
    const now = cg.bon(id, b.k, b.t, b.lv, p.mi).tot; G.txt('目前加成', x0, y + 6, 12, P.sub); G.txt((now >= 0 ? '+' : '') + Math.round(now * 100) + '%', x0 + w, y + 6, 12, P.ink, 'right', G.FONT, 900); y += 20;
    if (!p.mt) { X.btn(x0, bot - 38, w, 34, '取消', () => { p.mode = null; }, { fs: 13 }); return; }
    const r = cg.moveOk(id, p.mi, p.mt), nv = cg.bon(id, b.k, p.mt, b.lv, p.mi).tot, cost = cg.moveCost(x, b);
    if (r === 'swap') { const o = x.b[cg.bAt(x)[p.mt]], c2 = cg.moveCost(x, o); cost.gold += c2.gold; cost.wood += c2.wood; G.txt('和' + N.bld[o.k].n + '互換', x0, y + 6, 12, P.acc, 'left', G.FONT_S, 900); y += 18; }
    G.txt('新位置加成', x0, y + 6, 12, P.sub); G.txt((nv >= 0 ? '+' : '') + Math.round(nv * 100) + '%', x0 + w, y + 6, 13, nv > now ? P.ok : nv < now ? P.ng : P.ink, 'right', G.FONT, 900); y += 20;
    G.txt('移建期間不產出', x0, y + 6, 12, P.dim); costRow(x0, bot - 54, cost);
    const bw = (w - 8) / 2; X.btn(x0, bot - 38, bw, 34, '取消', () => { p.mode = null; p.mt = null; }, { fs: 13 });
    X.btn(x0 + bw + 8, bot - 38, bw, 34, '確定', () => { if (X.res(cg.move(pf(), id, p.mi, p.mt))) { p.sel = p.mt; p.mode = null; p.mt = null; } }, { main: 1, fs: 13, off: (r !== true && r !== 'swap') || !fs.cmd || !TK.afford(pf(), cost), why: r !== true && r !== 'swap' ? r : !fs.cmd ? '命令不足' : '資源不足' }); }
  function pnDev(p, x0, y, w) { const id = p.id, x = S().X[id], N = D().N, fs = S().F[pf()]; G.txt('開發', x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); y += 32;
    Object.keys(TK.DEV).forEach(k => { const v = x.dev[k], cp = TK.devCap(k);
      G.txt(TK.DEV[k][0], x0, y + 9, 13, P.ink, 'left', G.FONT_S, 900); G.txt(String(Math.round(v)), x0 + 96, y + 9, 13, P.acc, 'right', G.FONT, 900);
      K.bar(x0 + 104, y + 3, w - 104 - 62, 12, v / cp, k === 'sec' && v < 60 ? '#b8352a' : null);
      { const J = (S().JB || []).filter(o => o.k === 'dev' && o.id === id && o.item === k); if (J.length) { const add = J.reduce((a2, o) => a2 + (o.v || 0), 0); G.txt(J.map(o => o.n).join('、') + ' 執行中，做完約 ' + Math.round(Math.min(cp, v + add)), x0 + 104, y + 22, 10, P.ok, 'left', G.FONT, 800); } }   /* r3.825：派出去的開發看得到 */
      X.btn(x0 + w - 56, y - 2, 56, 32, '開發', () => X.panel({ k: 'pickH', id, item: k, back: p }), { fs: 13, off: v >= cp || !fs.cmd, why: v >= cp ? '已達上限' : '命令不足' }); y += 36; });
    y += 4; K.icon('icon_gold', x0 + 9, y + 6, 18); G.txt('每次 ' + N.dev.cost, x0 + 22, y + 7, 12, P.sub); y += 30;
    /* 賞賜人民 */
    G.txt('賞賜', x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); const wt = TK.reliefWait(x), gn = TK.reliefGain(x); G.txt(wt ? wt + ' 日後可再賞賜' : '治安 +' + gn, x0 + 60, y + 11, 12, wt ? P.dim : P.ok, 'left', G.FONT_S, 900); y += 28;
    const bw2 = (w - 8) / 2; [['gold', 'icon_gold'], ['food', 'icon_food']].forEach(([r, ic], i) => { const c = TK.reliefCost(x, r), bx = x0 + i * (bw2 + 8), ok = !wt && gn > 0 && fs.cmd > 0 && (fs.res[r] || 0) >= c;
      X.btn(bx, y, bw2, 30, '', () => X.res(TK.relief(pf(), id, r)), { fs: 13, off: !ok, why: wt ? '剛賞賜過' : gn <= 0 ? '治安已滿' : !fs.cmd ? '命令不足' : '資源不足' });
      K.icon(ic, bx + 22, y + 15, 18); G.txt(TK.RN[r] + ' ' + c, bx + bw2 / 2 + 8, y + 15.5, 12, ok ? P.ink : P.dim, 'center', G.FONT, 900); }); }
  function pnLord(p, x0, y, w) { const id = p.id, x = S().X[id], c = ctx(); G.txt('城主', x0, y + 10, 17, P.ink, 'left', G.FONT_S, 900); y += 32;
    const ps = 72; c.fillStyle = 'rgba(60,44,30,.12)'; G.rr(x0, y, ps, ps, 6); c.fill();
    if (x.lord) TK.PORT.draw(x.lord, x0, y, ps, ps, 1); else G.txt('—', x0 + ps / 2, y + ps / 2, 22, P.dim, 'center');
    if (!K.fix('ui_portrait_frame', x0 - 4, y - 4, ps + 8, ps + 8)) { c.strokeStyle = '#854f0b'; c.lineWidth = 1.5; G.rr(x0, y, ps, ps, 6); c.stroke(); }
    G.txt(x.lord || '未任命', x0 + ps + 12, y + 20, 16, P.ink, 'left', G.FONT_S, 900);
    if (x.lord) { const hs = TK.hs(x.lord); G.txt(X.fit('統 ' + hs[0] + '　政 ' + hs[3], w - ps - 12, 12), x0 + ps + 12, y + 20 + LHs(16) / 2 + LHs(12) / 2 + 2, 12, P.sub); }
    X.btn(x0 + w - 70, y + ps + 8, 70, 28, '任命', () => X.panel({ k: 'lord', id, back: p }), { fs: 13 }); y += ps + 44;
    if (x.cap) return; X.secHead(x0, y, w, '委任'); y += 16; const L = TK.DL, bw = (w - 3 * 6) / 4;
    L.forEach((d, i) => X.btn(x0 + i * (bw + 6), y, bw, 28, d || '不委任', () => X.res(TK.setDeleg(pf(), id, d)), { fs: 13, on: (x.dl || '') === d })); }

  /* ---------- 進入點 ---------- */
  /* 鏡頭遠中近（以畫面中心縮放；雙指、滾輪照舊） */
  /* 視距：一顆鈕輪流切換 遠→中→近（雙指、滾輪照樣能縮放） */
  function zoomBtns(p) { const q = cam(p), f0 = fitZ(p), L = [['遠', f0], ['中', Math.min(1.6, f0 * 1.8)], ['近', Math.min(1.6, f0 * 2.8)]], x0 = SBX() + 52, y0 = G.SAFE.t + 42;
    let k = 0, bd = 9; L.forEach(([t, z], i) => { const d = Math.abs(Math.log(p.cam.z / z)); if (d < bd) { bd = d; k = i; } });
    X.btn(x0, y0, 40, 30, L[k][0], () => { const n = L[(k + 1) % 3]; draw.zoom(n[1] / p.cam.z, { x: G.LW / 2, y: G.LH / 2 }); }, { fs: 14 }); }
  function draw(p) { PW = TK.U2 && TK.U2.meta ? Math.round(Math.max(300, Math.min(380, G.LW * 0.38))) : 272; if (!S().X[p.id]) { X.back(); return; } p.tab = p.tab || 'b'; if (p.tab === 'l' && TK.CARD) { p.tab = 'b'; X.panel({ k: 'heroes', at: p.id, back: p }); return; }   /* r3.826：城主任命併入城內人事 */ CG().fix(p.id);
    const q = scene(p, true);
    X.push({ x: 0, y: G.SAFE.t + 34, w: G.LW, h: G.LH, t: 'cityMap', f: pt => tapMap(p, q, pt) }); if (!p.mode) (p._evB || []).forEach(b => X.push(b));
    statusChips(p); sideBtns(p); zoomBtns(p); topBar(p, true); const open = !!(p.sel || p.tab !== 'b' || p.mode === 'build' || p.mode === 'move'), yT = bottomTabs(p, open); p._pane = null;
    if (!open) heroCol(p, feed(p, yT) - 8);
    if (open) { const x0 = G.LW - PW - 6 - G.SAFE.r, y0 = G.SAFE.t + 40, h = light(p) ? 112 : G.LH - y0 - 6 - G.SAFE.b; if (!(TK.U2 && TK.U2.draw('u2_card', x0, y0, PW, h))) K.washi(x0, y0, PW, h); p._pane = [x0, y0, PW, h]; X.push({ x: x0, y: y0, w: PW, h, t: 'pane', f: () => {} });
      const nu = TK.U2 && TK.U2.meta, ix = x0 + (nu ? 26 : 18), iw = PW - (nu ? 60 : 36), iy = y0 + (nu ? 24 : 14), bot = y0 + h - (nu ? 24 : 12); xBtn(x0 - 34, y0 + 4, 30, () => closePane(p));   /* 詳情窗自己的 ×（貼在左上外側，不壓內容） */
      if (p.mode === 'build') pnBlue(p, ix, iy, iw, bot); else if (p.mode === 'move') pnMove(p, ix, iy, iw, bot); else if (p.tab === 'd') pnDev(p, ix, iy, iw); else if (TABS.some(t => t[0] === p.tab)) { const bw = (iw - 8) / 3; TABS.forEach(([k, t], n) => X.btn(ix + n * (bw + 4), iy - 2, bw, 32, t, () => { p.tab = k; U.V.sc = 0; }, { fs: 13, on: p.tab === k })); const y2 = iy + 32; if (p.tab === 'fac') pnFac(p, ix, y2, iw, bot); else if (p.tab === 'inc') pnInc(p, ix, y2, iw, bot); else pnLog(p, ix, y2, iw, bot); } else if (p.tab === 'l') pnLord(p, ix, iy, iw); else if (p.tab === 'w') pnWall(p, ix, iy, iw, bot); else pnSel(p, ix, iy, iw, bot); } }
  function tapMap(p, q, pt) { if (!pt) return; const cg = CG(), x = S().X[p.id];
    if (!p.mode && TK.CL && p._sayB) { const [a, b, w, h, wk] = p._sayB; if (pt.x >= a && pt.x <= a + w && pt.y >= b && pt.y <= b + h) { TK.CL.walkerTap(p, wk); return; } }   /* 點頭上的話：接著聊，不用追人 */
    if (!p.mode && TK.CL && p._wkS) for (let n = p._wkS.length - 1; n >= 0; n--) { const [a, b, w, h, wk] = p._wkS[n]; if (pt.x >= a && pt.x <= a + w && pt.y >= b && pt.y <= b + h) { TK.CL.walkerTap(p, wk); return; } }   /* 點行人 */
    let hit = null; for (let n = p._hits.length - 1; n >= 0; n--) { const [r, k] = p._hits[n]; if (pt.x >= r[0] && pt.x <= r[0] + r[2] && pt.y >= r[1] && pt.y <= r[1] + r[3]) { hit = k; break; } }
    const isB = !!hit; if (!hit) { const [u, v] = toUV(q, pt.x, pt.y), i = Math.round(u), j = Math.round(v); if (i < 0 || j < 0 || i > NN() - 1 || j > NN() - 1) { if (!p.mode) closePane(p); return; } hit = cg.d(i, j) <= 1 ? CK() : cg.key(i, j); }
    if (hit === '_gate') { if (!p.mode) { p.tab = 'w'; p.sel = null; p.wp = null; U.V.sc = 0; } return; }
    if (p.mode === 'build') { const [i, j] = cg.unkey(hit); if (cg.d(i, j) > 1 && cg.can(p.id, i, j) === true) p.bt = hit; return; }
    if (p.mode === 'move') { const r = cg.moveOk(p.id, p.mi, hit); if (r === true || r === 'swap') p.mt = hit; return; }
    if (p.mode === 'lmb' && p.lz) { const ZO = TK.ZONE, z = ZO.of(p.lz), [i, j] = cg.unkey(hit), t = [[0, 0], [-1, 0], [0, -1], [-1, -1]].map(([a, b]) => cg.key(i + a, j + b)).find(t2 => ZO.tileOk(p.id, p.lz, t2) === true);   /* r3.819：點的那一格在 2×2 裡就行 */
      if (!t) { X.toast(ZO.tileOk(p.id, p.lz, hit)); return; } const lz = p.lz; U.supPick('派誰監工「' + z.ln + '」？', n => { const r = ZO.build(pf(), p.id, lz, t, n); if (r === true) { p.mode = null; p.lz = null; } return r; }, p); return; }
    if (p.mode === 'road') { const [i, j] = cg.unkey(hit); if (cg.d(i, j) > 1) { const r = cg.bigRoad(pf(), p.id, i, j); if (r !== true) X.toast(r); } return; }
    const bAt = cg.bAt(x)[hit], bld = isB || hit === CK() || (bAt !== undefined && bAt !== -1);   /* 建築、本丸、工地、特色建築 */
    if (paneOpen(p)) { if (bld && hit !== p.sel) { p.tab = 'b'; p.cf = null; p.sel = hit; } else closePane(p); return; }   /* 詳情窗開著：點建築＝換成那棟；點別處＝關掉 */
    p.tab = 'b'; p.cf = null; p.sel = hit; }
  draw.bg = p => { if (S().X[p.id]) { scene(p, false); topBar(p, false); } };
  draw.pan = function (dx, dy, pt) { const p = U.V && U.V.pnl; if (!p || p.k !== 'city' || !p.cam) return; const hc = p._hc; if (hc && pt && !p._pane && pt.x >= hc[0] && pt.y >= hc[1] && pt.y <= hc[1] + hc[3]) { p.hcY = (p.hcY || 0) - dy; return; }   /* 武將欄上下拖曳 */ const sb = p._sb; if (sb && pt && pt.x <= sb[0] + sb[2] && pt.y >= sb[1] && pt.y <= sb[1] + sb[3]) { p.sbY = (p.sbY || 0) - dy; return; }   /* 左側鈕上下拖曳 */ const r = p._pane; if (r && pt && pt.x >= r[0] && pt.y >= r[1]) { U.V.sc = Math.max(0, (U.V.sc || 0) - dy); return; }   /* 面板上拖曳＝捲動 */ p.cam.x -= dx / p.cam.z; p.cam.y -= dy / p.cam.z; p._v = [dx, dy]; };
  draw.rel = function () { const p = U.V && U.V.pnl; if (!p || p.k !== 'city' || !p._v) return; [p.vx, p.vy] = p._v.map(v => Math.max(-30, Math.min(30, v))); p._v = null; };
  draw.zoom = function (f, pt) { const p = U.V && U.V.pnl; if (!p || p.k !== 'city' || !p.cam) return; const r = p._pane; if (r && pt && pt.x >= r[0] && pt.y >= r[1]) return; const q = cam(p), mx = (pt.x - q.ox) / q.z, my = (pt.y - q.oy) / q.z, z0 = p.cam.z;
    p.cam.z = Math.max(0.22, Math.min(1.6, z0 * f)); p.cam.x = mx - (mx - p.cam.x) * z0 / p.cam.z; p.cam.y = my - (my - p.cam.y) * z0 / p.cam.z; };
  draw.esc = p => { if (p.k === 'city' && paneOpen(p)) { closePane(p); return true; } return false; };
  /* ---------- r3.826：設施一覽／收支／旬報（C 版型；「前往」回城內並跳到那一格） ---------- */
  U.ext.v2cityinfo = function (p) { const CARD = TK.CARD, id = p.id, x = S().X[id], N = D().N; if (!CARD || !x || x.o !== pf()) { U.V.pnl = p.back || null; return; } p.tab = p.tab || 'fac'; const st = sty(id), sea = N.seasons, cp = p.back;
    const INK = '#2a1a10', SUB = '#7a6a58', NAVY = '#1e3a6e', OK = '#2e7d32', NG = '#b8352a', AC = '#8a5a12', ctx2 = () => G.ctx;
    const goT = t => { U.V.pnl = cp || null; if (cp && t) goTile(cp, t); };
    let rows = [], cols = [], head = '', detail = null, act = null, hint = '', empty = '';
    if (p.tab === 'fac') { const R0 = facRows(id), R = R0.filter(b => b.k !== '_zu').concat(R0.filter(b => b.k === '_zu')), ZO = TK.ZONE;   /* 未發現的組合町放最後 */ head = '設施'; cols = [{ t: '加成', w: 70 }]; empty = '還沒有設施';
      rows = R.map((b, n) => { if (b.k[0] === '_' && b.k[1] === 'z') { const t = b.k === '_z1' ? b.q.n : b.k === '_zc' ? b.o.z.n : b.k === '_zn' ? b.z.n : '？？？', sub = b.k === '_z1' ? b.q.size + ' 棟相連' : b.k === '_zc' ? '組合町' : b.k === '_zn' ? '還差一棟' : '還有 ' + b.n + ' 種未發現';
          return { id: n, n: t, sub, ict: '町', icc: b.k === '_zu' || b.k === '_zn' ? SUB : AC, v: [b.k === '_z1' ? ['+' + Math.round(b.q.k * 100) + '%', OK] : b.k === '_zc' ? ['組合', OK] : ['', SUB]] }; }
        const off = b.off > S().t, mul = b.i >= 0 && !off ? CG().mul(x, b.i) : 1, nm = b.i === -3 ? ((((N.city || {}).feat || {})[b.fid]) || [''])[0] : N.bld[b.k].n, key = b.i === -1 ? 'city_keep_' + st + '_' + Math.max(1, Math.min(5, b.lv)) : b.i === -2 ? 'site_scaffold' : b.i === -3 ? null : bName(b.k, st, b.lv);
        return { id: n, n: nm, sub: b.i === -3 ? '特色建築' : b.lv ? 'Lv' + b.lv : '新建中', ic: key ? (x2, y2, s2) => thumb(key, x2, y2, s2, off ? 0.5 : undefined) : null, ict: '特', icc: AC, v: [b.i >= 0 && !off ? ['×' + mul.toFixed(2), mul >= 1.005 ? OK : mul <= 0.995 ? NG : SUB] : ['', SUB]] }; });
      if (p.sel == null || p.sel >= R.length) p.sel = R.length ? Math.max(0, R.findIndex(q => !(q.k[0] === '_' && q.k[1] === 'z'))) : null; const b = p.sel != null && R[p.sel];
      if (b) { const c = ctx2();
        if (b.k === '_z1') { detail = (x2, y, w) => CARD.kv(x2, y, w, [['町', b.q.n], ['相連', b.q.size + ' 棟'], ['加成', '+' + Math.round(b.q.k * 100) + '%', OK]], 30); act = ['前往', () => goT(b.q.tiles[0])]; }
        else if (b.k === '_zc') { const z = b.o.z, l = b.o.lm, q = ZO.lmQ(x).find(q2 => q2.z === z.id); detail = (x2, y, w) => { G.txt(z.n, x2, y + 14, 18, INK, 'left', G.FONT_S, 900); c.font = `800 ${14 * G.FS()}px ${G.FONT_S}`; CARD.lines(Object.entries(z.zb).map(([k2, v]) => ZO.kn(k2, v)).join('、'), w).slice(0, 3).forEach((s2, i) => G.txt(s2, x2, y + 44 + i * 21, 14, OK, 'left', G.FONT_S, 800)); CARD.kv(x2, y + 116, w, [['地標', z.ln + (l ? ' Lv' + l.lv : q ? '（施工中）' : '（未蓋）'), l ? NAVY : AC]], 30); };
          if (l) act = ['前往' + z.ln, () => goT(l.t)]; else if (!q) { const ok = ZO.canBuild(pf(), id, z.id); act = ['蓋' + z.ln, () => { U.V.pnl = cp; cp.mode = 'lmb'; cp.lz = z.id; cp.sel = null; cp.tab = 'b'; }, { off: ok !== true, why: String(ok) }]; } }
        else if (b.k === '_zn') detail = (x2, y, w) => { G.txt(b.z.n, x2, y + 14, 18, INK, 'left', G.FONT_S, 900); c.font = `800 ${14 * G.FS()}px ${G.FONT_S}`; CARD.lines('還差一棟：' + ZO.needTxt(x, b.z), w).slice(0, 3).forEach((s2, i) => G.txt(s2, x2, y + 44 + i * 21, 14, NAVY, 'left', G.FONT_S, 800)); };
        else if (b.k === '_zu') detail = (x2, y, w) => G.txt('還有 ' + b.n + ' 種組合町未發現', x2, y + 14, 15, SUB, 'left', G.FONT_S, 900);
        else { const off = b.off > S().t, ing = b.i === -2 || !!TK.qBld(x, b.i), mul = b.i >= 0 && !off ? CG().mul(x, b.i) : 1, src = b.i >= 0 ? (CG().bonOf(x, b.i).src || []) : [];
          detail = (x2, y, w, h) => { const nm = b.i === -3 ? ((((N.city || {}).feat || {})[b.fid]) || [''])[0] : N.bld[b.k].n; G.txt(nm, x2, y + 14, 18, INK, 'left', G.FONT_S, 900); if (b.lv) G.txt('Lv' + b.lv, x2 + w, y + 14, 15, AC, 'right', G.FONT_S, 900);
            CARD.kv(x2, y + 34, w, [['效果', b.i === -1 ? '建築上限 ' + TK.slots(x) + ' 棟' : b.i === -3 ? featTxt(b.fid).join(' ') : EF[b.k] || '—'], ['狀態', ing ? '施工中' : off ? '移建中' : '運作中', ing || off ? '#9a5a10' : OK], ...(b.i >= 0 ? [['加成', '×' + mul.toFixed(2), mul >= 1.005 ? OK : mul <= 0.995 ? NG : NAVY]] : []), ...src.slice(0, 2).map(q => ['來源', q[0] + (typeof q[1] === 'number' ? '　+' + Math.round(q[1] * 100) + '%' : q[1] ? '　' + q[1] : ''), OK])], 28); };
          act = ['前往', () => goT(b.t)]; } }
      hint = '點「前往」回城內看這一格'; }
    else if (p.tab === 'inc') { const { rows: L, inc, sf } = incRows(id); head = '收入來源'; cols = [{ t: '每月', w: 84 }, { t: '加成', w: 60 }]; empty = '沒有收入';
      rows = L.map(([t, r, v, m, src], n) => ({ id: n, n: t, sub: src || '', ic: (x2, y2, s2) => K.icon(RI[r], x2 + s2 / 2, y2 + s2 / 2, s2 - 8), v: [[TK.RN[r] + ' ' + (v >= 0 ? '+' : '') + Math.round(v), v >= 0 ? INK : NG], m ? ['×' + m.toFixed(2), m >= 1.005 ? OK : m <= 0.995 ? NG : SUB] : ['', SUB]] }));
      if (p.sel == null || p.sel >= L.length) p.sel = L.length ? 0 : null; const e = p.sel != null && L[p.sel];
      detail = (x2, y, w) => { CARD.kv(x2, y, w, TK.RES.map(r => [TK.RN[r], '+' + Math.round(inc[r] || 0), (inc[r] || 0) > 0 ? NAVY : SUB]), 26); if (e) CARD.kv(x2, y + 5 * 26 + 10, w, [[X.fit(e[0], w * 0.4, 14), TK.RN[e[1]] + ' ' + (e[2] >= 0 ? '+' : '') + Math.round(e[2]) + (e[3] ? '（×' + e[3].toFixed(2) + '）' : ''), e[2] >= 0 ? OK : NG]], 28); };
      if (e && e[5]) act = ['前往', () => goT(e[5])]; hint = sf < 1 ? (sf ? '治安偏低，產量減半' : '治安過低，城內停產') : '每月收入明細'; }
    else { const L = logsOf(id).slice(-20).reverse(); head = '消息'; cols = [{ t: '時間', w: 100 }]; empty = '還沒有消息';
      rows = L.map((e, n) => { const [who, t] = logTxt(e); return { id: n, n: X.fit(t, 220, 13), sub: '', ic: who && S().H[who] ? (x2, y2, s2) => TK.PORT.draw(who, x2, y2, s2, s2) : null, ict: '報', icc: AC, v: [[TK.timeTxt(e.t), e.t >= S().t - 1 ? NAVY : SUB]] }; });
      if (p.sel == null || p.sel >= L.length) p.sel = L.length ? 0 : null; const e = p.sel != null && L[p.sel];
      if (e) { const [who, t] = logTxt(e); detail = (x2, y, w) => { G.txt(TK.timeTxt(e.t), x2, y + 12, 14, SUB, 'left', G.FONT_S, 900); const c = ctx2(); c.font = `900 ${16 * G.FS()}px ${G.FONT_S}`; CARD.lines(t, w).slice(0, 4).forEach((s2, i) => G.txt(s2, x2, y + 44 + i * 26, 16, INK, 'left', G.FONT_S, 900)); if (who) G.txt(who, x2 + w, y + 12, 14, AC, 'right', G.FONT_S, 900); }; }
      hint = '這座城最近的消息'; }
    const inc = TK.mInc(id);
    CARD.split({ scene: 'workshop', cul: TK.CARD.cul ? TK.CARD.cul(id) : 'jp', title: { fac: '設施一覽', inc: '收支', log: '近況' }[p.tab], seal: '城', sub: M().siteName(id), stats: [['金', '+' + Math.round(inc.gold || 0)], ['糧', '+' + Math.round(inc.food || 0)]],
      tabs: [['fac', '設施一覽'], ['inc', '收支'], ['log', '近況']], tab: p.tab, onTab: k => { p.tab = k; p.sel = null; p.det = false; }, head, cols, rows, sel: p.sel, onSel: q => { p.sel = q; }, det: p.det, onDet: v => { p.det = v; }, empty, detail, hint, act, back: () => { U.V.pnl = cp || null; } }); };
  U.ext.city = p => { if (!S().X[p.id]) return draw(p); CG().fix(p.id); return CG().hold ? CG().hold(p.id, () => draw(p)) : draw(p); };   /* r3.826 效能：同一格畫面內，格子、加成只算一次 */
  for (const k of ['bg', 'pan', 'rel', 'zoom', 'esc']) U.ext.city[k] = draw[k];   /* r3.827：包一層之後，拖曳、縮放、慣性、返回也要帶過來（r3.826 漏了，城內不能縮放移動） */
})();
