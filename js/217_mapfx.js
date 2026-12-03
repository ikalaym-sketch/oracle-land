/* ==========================================================================
 * 檔案    : js/217_mapfx.js
 * 版本    : r3.338.1  (2026-12-01)　同底圖場景設定統一（E05_1、E09_2、E05_2、A_HID_YORIMITSU）
 * 舊版    : r3.338.0  (2026-12-03)　逐張地圖環境設定：199 張地圖各自的天候粒子、霧帶、色調、光影、地面材質
 * 說明    : 1. 表 TAB：場景 id → '粒子|霧帶|色調|光|地面|選項'（逐張看圖分類；新地圖沒列到就照 215 的章節預設）。
 *              選項：w 地面濕（腳步、打擊改水花）、W 強風（陣風多、常態往左吹）、f 遠雷閃光、h 主角身邊補光（暗圖）。
 *           2. 粒子：接到 215 的 setup（AX.pick），另加「花瓣」一種（櫻色，借落葉動態）。
 *           3. 色調：14 種（暖、黃昏、夜、洞窟、黃泉、暴風、陰天、雪、高空、沼澤、紫霧、室內、冷、黎明），淡淡疊色＋暗角。
 *           4. 光：日光（左上暖光暈）、光束（斜射光柱，慢慢晃）、樹影光斑（地面亮斑，跟著鏡頭）、主角補光、遠雷閃光（6～14 秒一次，亮度壓低）。
 *           5. 地面：走路揚起對應顏色的塵（土、石、沙、雪、木、泥），濕地／水面改水圈；打中敵人時腳下也揚塵或濺水。
 *           6. 跟著設定頁「天候效果」：關＝全部不畫；數量乘畫質。
 * 依賴    : 215_ambient（AMBX：pick、E、glow、sprites）、02_scene（SC.end、toScreen、depth、view）、03_actors（damageOni）
 * ========================================================================== */
(function () {
  'use strict';
  const SC = G.SC, AX = G.AMBX, rnd = (a, b) => a + Math.random() * (b - a), pick = L => L[(Math.random() * L.length) | 0];
  if (!AX) return;
  const lvl = () => { const D = G.SAVE && G.SAVE.data; const v = D && D.amb !== undefined ? D.amb : 2; return [0, 0.5, 1, 1.5][v] || 0; };
  /* ---------- 1. 逐張地圖表（199 個場景 id；同一張底圖的場景設定相同；編號 M001～M164 依底圖，見專案文件 MAP_FX_TABLE_v2） ---------- */
  const TAB = {
    hub_city:'dust,mote|0.08|day|sun|stone|', hub_mountain:'maple,mote|0.2|warm|dapple|dirt|', hub_shrine:'maple,mote|0.12|warm|sun|stone|', hub_shrine_inner:'mote|0.05|interior|none|wood|h',
    W_R01_01:'leaf,mote|0.15|day|sun|dirt|', W_R01_02:'leaf,mote|0.15|day|ray|dirt|', W_R01_03:'leaf,mote|0.25|day|ray|dirt|', W_R01_04:'leaf,mote|0.25|day|ray|dirt|',
    W_R01_05:'dust,leaf|0.3|overcast|none|stone|W', W_R01_05B:'dust,leaf|0.3|overcast|none|stone|W', W_R01_06:'mote,fly|0.18|dusk|none|sand|', W_R01_07:'leaf,dust|0.15|day|sun|sand|W',
    W_R02_01:'leaf,mote|0.15|day|sun|dirt|', W_R02_02:'spray,mote|0.3|day|ray|sand|', W_R02_03:'fly,silk|0.45|swamp|none|mud|w', W_R02_04:'leaf,mote|0.18|day|sun|wood|',
    W_R02_05:'dust,mote|0.15|day|sun|dirt|', W_R02_06:'leaf,mote|0.15|day|dapple|dirt|', W_R02_07:'leaf,mote|0.15|day|sun|dirt|w', W_R02_07B:'leaf,mote|0.15|day|sun|dirt|w',
    W_R03_01:'maple,mote|0.2|warm|dapple|dirt|', W_R03_02:'maple,mote|0.2|dusk|none|dirt|', W_R03_03:'maple,dust|0.15|warm|sun|dirt|', W_R03_04:'mote|0.05|interior|none|wood|h',
    W_R03_05:'maple,wisp|0.25|night|none|dirt|h', W_R03_06:'maple,fly|0.22|night|none|dirt|h', W_R03_07:'maple,wisp|0.25|night|none|dirt|h', W_R04_01:'rain|0.3|storm|none|stone|wf',
    W_R04_02:'rain|0.3|storm|none|stone|wf', W_R04_03:'maple,ember|0.2|night|none|dirt|h', W_R04_04:'dust|0.25|storm|none|stone|fW', W_R04_05:'dust|0.25|storm|none|stone|fW',
    W_R04_06:'fly,mote|0.18|night|none|wood|h', W_R04_07:'dust,spray|0.25|storm|none|stone|f', W_R05_01:'ember,ash|0.25|overcast|none|dirt|', W_R05_02:'ember,maple|0.2|dusk|none|dirt|',
    W_R05_03:'spray,leaf|0.22|overcast|none|wood|', W_R05_04:'ember,ash|0.25|overcast|none|stone|', W_R05_05:'ash,leaf|0.25|overcast|none|dirt|', W_R05_06:'ember,maple|0.18|dusk|none|dirt|',
    W_R05_07:'ember,ash|0.25|overcast|none|stone|', W_R06_01:'snow,mote|0.35|snow|sun|snow|', W_R06_02:'snow,spray|0.35|snow|none|snow|', W_R06_03:'mote|0.05|warm|ray|wood|',
    W_R06_04:'mote,silk|0.2|day|none|wood|', W_R06_05:'mote,dust|0.3|overcast|none|stone|', W_R06_06:'leaf,mote|0.3|day|sun|stone|', W_R06_07:'dust,mote|0.4|overcast|none|stone|W',
    W_R07_01:'dust,leaf|0.15|overcast|none|stone|', W_R07_02:'dust,leaf|0.12|day|sun|dirt|', W_R07_03:'rain|0.25|overcast|none|stone|w', W_R07_04:'maple,mote|0.12|warm|sun|stone|',
    W_R07_05:'rain|0.22|overcast|none|stone|w', W_R07_06:'dust,leaf|0.2|overcast|none|stone|w', W_R07_06B:'leaf|0.2|overcast|none|stone|', W_R07_07:'fly,mote|0.2|night|none|sand|h',
    W_R08_01:'maple|0.18|warm|sun|dirt|', W_R08_02:'leaf,mote|0.2|day|ray|dirt|', W_R08_03:'maple|0.18|warm|sun|dirt|', W_R08_04:'maple,mote|0.18|warm|none|dirt|',
    W_R08_05:'maple,ember|0.18|warm|none|dirt|', W_R08_06:'maple,fly|0.22|night|none|dirt|h', W_R08_07:'maple,dust|0.18|dusk|none|dirt|', W_R09_01:'silk,dust|0.3|violet|none|stone|fh',
    W_R09_02:'silk,mote|0.12|warm|ray|wood|', W_R09_03:'silk,spray|0.3|violet|none|stone|', W_R09_04:'rain|0.3|overcast|none|stone|w', W_R09_05:'silk|0.2|violet|none|wood|h',
    W_R09_06:'maple,mote|0.18|dusk|none|dirt|', W_R09_06B:'maple,mote|0.18|dusk|ray|stone|', W_R09_07:'silk,dust|0.35|cool|none|stone|', W_R10_01:'spray,mote|0.15|day|sun|sand|',
    W_R10_02:'spray|0.3|overcast|ray|sand|W', W_R10_03:'spray|0.2|day|sun|sand|', W_R10_03B:'spray|0.2|day|sun|sand|', W_R10_04:'spray|0.18|day|sun|wood|',
    W_R10_05:'spray,mote|0.2|day|sun|sand|', W_R10_06:'spray,mote|0.25|night|none|sand|wh', W_R10_06B:'spray|0.25|night|none|stone|wh', W_R10_07:'spray,mote|0.2|dusk|none|water|w',
    W_R11_01:'wisp,ash|0.45|under|none|stone|h', W_R11_02:'ash,wisp|0.45|under|none|stone|', W_R11_03:'wisp,ash|0.45|under|none|stone|h', W_R11_04:'ash,wisp|0.5|under|none|stone|',
    W_R11_05:'wisp,ash|0.5|under|none|stone|h', W_R11_06:'wisp,dust|0.3|cave|none|dirt|h', W_R11_07:'mote,leaf|0.25|day|ray|dirt|', W_R11_07B:'leaf,mote|0.2|dusk|none|dirt|',
    W_R12_01:'mote,maple|0.25|night|none|stone|h', W_R12_02:'mote|0.08|warm|ray|wood|', W_R12_02B:'mote|0.1|interior|none|wood|h', W_R12_03:'mote,ash|0.25|night|none|stone|h',
    W_R12_04:'mote|0.1|interior|none|wood|h', W_R12_05:'ash,dust|0.3|night|none|stone|hW', W_R12_06:'ash,dust|0.35|night|none|stone|fhW', W_R12_07:'petal,mote|0.2|dawn|ray|stone|',
    W_R12_07B:'petal,mote|0.2|dawn|ray|stone|', A_HID_CHIGAESHI:'petal,dust|0.25|dusk|none|stone|', A_HID_ENNO:'mote,wisp|0.15|day|sun|sand|', A_HID_KATASHIRO:'mote,silk|0.08|warm|ray|wood|',
    A_HID_OWL:'snow|0.35|snow|none|snow|', A_HID_TAKEMI:'mote,silk|0.45|sky|sun|stone|W', A_HID_YORIMITSU:'dust,snow|0.3|cool|sun|stone|W', A_TRIAL_KUSANAGI:'leaf,mote|0.2|dusk|ray|dirt|',
    A_TRIAL_YASAKANI:'leaf,petal|0.15|warm|sun|dirt|', A_TRIAL_YATA:'mote|0.15|day|sun|stone|', BG_R09_TS01:'silk,dust|0.35|violet|none|stone|fh', BG_R11_IZ01:'wisp,ash|0.5|under|none|stone|',
    D_EZO_01:'snow|0.35|snow|none|snow|', D_EZO_02:'snow|0.35|snow|none|snow|', D_EZO_03:'snow|0.45|snow|none|snow|W', D_EZO_04:'snow|0.35|snow|none|snow|',
    D_FUJI_01:'leaf,mote|0.25|day|dapple|dirt|', D_FUJI_02:'dust,ash|0.2|day|sun|stone|W', D_FUJI_03:'ash,ember|0.35|cool|none|stone|W', D_FUJI_04:'dust,snow|0.3|cool|sun|stone|W',
    D_IZUMO_01:'leaf,mote|0.15|day|sun|sand|', D_IZUMO_02:'mote,wisp|0.15|day|sun|sand|', D_IZUMO_03:'mote,wisp|0.15|day|sun|sand|', D_IZUMO_04:'mote,wisp|0.15|day|sun|sand|',
    D_SKY_01:'mote,silk|0.45|sky|sun|stone|W', D_SKY_02:'mote,maple|0.45|sky|sun|stone|W', D_SKY_03:'mote,maple|0.45|sky|sun|stone|W', D_SKY_04:'mote,silk|0.45|sky|sun|stone|W',
    D_TRAIN:'leaf,spray|0.2|day|sun|dirt|', E01_1:'leaf,mote|0.3|day|ray|dirt|', E01_2:'fly|0.3|night|none|dirt|h', E01_2B:'fly,wisp|0.3|night|none|dirt|h',
    E02_1:'spray|0.2|day|sun|sand|', E02_2:'spray|0.2|day|sun|sand|', E03_1:'wisp,dust|0.25|cave|none|stone|h', E03_2:'spray,mote|0.3|day|ray|dirt|',
    E03_2B:'spray,dust|0.25|cave|none|stone|h', E04_1:'dust,ember|0.2|cave|none|dirt|h', E04_2:'leaf,maple|0.2|day|dapple|stone|', E05_1:'leaf,dust|0.15|day|sun|stone|W',
    E05_2:'leaf,spray|0.2|day|sun|dirt|', E06_1:'leaf,mote|0.25|day|sun|dirt|', E06_2:'ash,wisp|0.35|overcast|none|dirt|', E06_2B:'wisp,dust|0.25|cave|none|dirt|h',
    E07_1:'dust,mote|0.2|cave|ray|stone|wh', E07_2:'fly|0.3|night|none|dirt|h', E07_2B:'fly,wisp|0.3|night|none|dirt|h', E08_1:'maple,mote|0.2|warm|ray|dirt|',
    E08_2:'spray,mote|0.3|day|ray|dirt|', E08_2B:'spray,dust|0.25|cave|none|stone|h', E09_1:'silk,leaf|0.35|overcast|none|dirt|', E09_2:'leaf,mote|0.15|day|sun|dirt|',
    E10_1:'spray,dust|0.25|cave|none|stone|wh', E10_2:'spray|0.2|day|sun|sand|', E11_1:'wisp,ash|0.4|under|none|stone|h', E11_2:'ash,wisp|0.35|overcast|none|dirt|',
    E11_2B:'wisp,dust|0.25|cave|none|dirt|h', E12_1:'maple,mote|0.3|dusk|ray|stone|', E12_2:'maple,mote|0.35|day|sun|wood|W', N_EX01:'leaf,mote|0.3|day|ray|dirt|',
    N_EX03:'wisp,dust|0.25|cave|none|stone|h', N_EX04:'dust,ember|0.2|cave|none|dirt|h', N_EX06:'leaf,mote|0.25|day|sun|dirt|', N_EX07:'dust,mote|0.2|cave|ray|stone|wh',
    N_EX08:'maple,mote|0.2|warm|ray|dirt|', N_EX09:'silk,leaf|0.35|overcast|none|dirt|', N_EX10:'spray,dust|0.25|cave|none|stone|wh', N_EX11:'wisp,ash|0.4|under|none|stone|h',
    N_EX12:'maple,mote|0.3|dusk|ray|stone|', Q_coast_cliff_muster:'spray|0.2|day|sun|sand|', Q_coast_supply_camp:'spray|0.2|day|sun|sand|', Q_field_seal_forest:'leaf,mote|0.25|day|dapple|dirt|',
    Q_gojo_bridge_duel:'fly,mote|0.25|night|none|wood|h', Q_kyoto_day:'dust,maple|0.12|day|sun|dirt|', Q_kyoto_night:'mote,fly|0.15|night|none|dirt|h', Q_mountain_cedar:'leaf,mote|0.25|day|ray|dirt|',
    Q_mountain_redcliff:'maple,mote|0.35|day|sun|wood|W', Q_mountain_valley:'leaf,spray|0.2|day|sun|dirt|', Q_night_rice:'fly|0.25|night|none|dirt|h', Q_night_susuki:'fly,leaf|0.25|night|none|dirt|hW',
    Q_post_hakone:'maple,dust|0.12|warm|sun|stone|', Q_post_nikko:'leaf,mote|0.15|day|dapple|dirt|', Q_post_seki:'dust|0.1|day|sun|dirt|', Q_reef_naval_base:'spray|0.2|day|sun|sand|',
    Q_road_cedar:'leaf,mote|0.25|day|ray|dirt|', Q_road_fuji:'leaf,dust|0.15|day|sun|stone|W', Q_road_moss:'leaf,maple|0.2|day|dapple|stone|', Q_road_pine:'leaf,dust|0.12|day|sun|dirt|',
    Q_road_rice:'leaf,dust|0.12|warm|sun|dirt|', Q_road_willow:'leaf,mote|0.15|day|sun|dirt|', R07_OSAKABE_TRIAL:'mote,fly|0.25|night|none|stone|wh', T_akebi:'ember,dust|0.18|day|sun|dirt|',
    T_ashihomura:'leaf,mote|0.15|day|sun|dirt|', T_kayamori:'ember,maple|0.18|warm|sun|dirt|', T_yokai:'leaf,mote|0.15|day|sun|dirt|', WAR_MOMIJI:'maple,ember|0.2|warm|sun|dirt|',
    WAR_MOON:'fly,mote|0.25|night|none|dirt|h', X_HIDE1A:'fly|0.3|night|none|dirt|h', X_HIDE1B:'fly,wisp|0.3|night|none|dirt|h', X_HIDE2A:'spray,mote|0.3|day|ray|dirt|',
    X_HIDE2B:'spray,dust|0.25|cave|none|stone|h', X_HIDE3A:'ash,wisp|0.35|overcast|none|dirt|', X_HIDE3B:'wisp,dust|0.25|cave|none|dirt|h',
  };
  const MF = G.MAPFX = { TAB, cur: null, sid: null, puffs: [], rings: [], fl: 0, flT: 400, dap: [], hx: null, hy: null, acc: 0 };
  function parse(id) { const s = TAB[id]; if (!s) return null; const [p, f, t, l, g, o] = s.split('|');
    return { parts: p.split(','), fog: +f, tone: t, light: l, ground: g, wet: o.includes('w') || g === 'water', wind: o.includes('W'), flash: o.includes('f'), hero: o.includes('h') }; }
  MF.conf = parse;
  AX.pick = function (id) { const c = parse(id); MF.cur = c; MF.sid = id; MF.puffs = []; MF.rings = []; MF.hx = null; MF.flT = rnd(200, 500); MF.fl = 0; MF.dap = [];
    if (!c) return null; AX.wk = c.wind ? 2.2 : 1;
    if (c.light === 'dapple') for (let i = 0; i < 11; i++) MF.dap.push({ x: rnd(0, 1200), y: rnd(0.5, 0.95), w: rnd(34, 86), ph: rnd(0, 6.28), sp: rnd(0.6, 1.4) });
    return [c.parts, c.fog]; };
  /* ---------- 2. 花瓣 ---------- */
  const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  let PET = null;
  function petals() { if (PET) return PET; PET = ['#f6c9d6', '#f9dbe4', '#eeb4c6', '#fbe8ee', '#f3bccd'].map(col => mk(18, 20, (g, w, h) => { g.translate(w / 2, h / 2); const s = 7.5;
      g.beginPath(); g.moveTo(0, s * 1.15); g.bezierCurveTo(s * 1.1, s * 0.4, s * 0.9, -s * 0.9, s * 0.22, -s * 1.1); g.lineTo(0, -s * 0.78); g.lineTo(-s * 0.22, -s * 1.1); g.bezierCurveTo(-s * 0.9, -s * 0.9, -s * 1.1, s * 0.4, 0, s * 1.15); g.closePath();
      const gr = g.createLinearGradient(0, s, 0, -s); gr.addColorStop(0, '#fff4f6'); gr.addColorStop(1, col); g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(214,130,160,.45)'; g.lineWidth = 0.6; g.stroke(); })); return PET; }
  if (AX.E && AX.E.leaf) AX.E.petal = Object.assign({}, AX.E.leaf, { n: 14, make(p, init) { AX.E.leaf.make(p, init); p.img = pick(petals()); p.s *= 0.85; p.vy *= 0.75; } });
  /* ---------- 3. 色調：[混合, 顏色, 濃度, 暗角] ---------- */
  const TONE = { day: [null, '', 0, 0.1], warm: ['soft-light', '255,170,90', 0.22, 0.12], dusk: ['multiply', '255,178,130', 0.18, 0.26], night: ['multiply', '96,110,165', 0.2, 0.32],
    cave: ['multiply', '104,104,130', 0.15, 0.4], under: ['multiply', '115,78,140', 0.16, 0.4], storm: ['multiply', '112,128,160', 0.2, 0.3], overcast: ['multiply', '178,186,194', 0.14, 0.16],
    snow: ['screen', '216,228,242', 0.07, 0.1], sky: ['screen', '224,236,255', 0.06, 0.08], swamp: ['multiply', '128,160,112', 0.16, 0.28], violet: ['multiply', '140,114,178', 0.16, 0.32],
    interior: ['multiply', '196,148,100', 0.12, 0.32], cool: ['multiply', '146,162,186', 0.12, 0.18], dawn: ['soft-light', '255,192,160', 0.2, 0.12] };
  let VIG = null, vigK = '';
  function vig(w, h) { const k = w + 'x' + h; if (VIG && vigK === k) return VIG; vigK = k;
    VIG = mk(Math.ceil(w), Math.ceil(h), (g, W, H) => { const r = Math.hypot(W, H) / 2, gr = g.createRadialGradient(W / 2, H * 0.55, r * 0.45, W / 2, H * 0.55, r); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }); return VIG; }
  let RAY = null;
  function ray() { return RAY || (RAY = mk(64, 512, (g, w, h) => { const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(255,240,205,0)'); gx.addColorStop(0.5, 'rgba(255,240,205,1)'); gx.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = gx; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-in'; const gy = g.createLinearGradient(0, 0, 0, h); gy.addColorStop(0, 'rgba(0,0,0,1)'); gy.addColorStop(0.7, 'rgba(0,0,0,.35)'); gy.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gy; g.fillRect(0, 0, w, h); })); }
  /* ---------- 4. 地面材質：[顏色, 揚塵量] ---------- */
  const GROUND = { dirt: ['190,152,108', 1], stone: ['172,166,157', 0.55], sand: ['220,200,160', 1.2], snow: ['244,246,250', 1.2], wood: ['206,188,152', 0.35], mud: ['112,94,72', 0.7], water: ['220,235,245', 0], grass: ['170,160,110', 0.5] };
  const W = () => G.LW, Hh = () => G.LH;
  function puff(x, y, n, big, dir) { const c = MF.cur; if (!c) return; const gd = GROUND[c.ground] || GROUND.dirt, k = (G.FXK || 1) * lvl();
    if (c.wet) { if (MF.rings.length < 30) MF.rings.push({ x, y, t: 0, L: big ? 32 : 24, r: big ? 34 : 20, d: Array.from({ length: big ? 5 : 2 }, () => [rnd(-1.6, 1.6) + (dir || 0) * 0.8, rnd(-3.2, -1.6)]) }); if (c.ground === 'water' || c.ground === 'mud') return; }
    const m = Math.round(n * gd[1] * Math.max(0.5, k)); for (let i = 0; i < m && MF.puffs.length < 70; i++) MF.puffs.push({ x: x + rnd(-6, 6), y: y + rnd(-2, 2), vx: ((dir || 0) * rnd(0.3, 1.2) + rnd(-0.5, 0.5)) * (big ? 1.6 : 1), vy: rnd(-0.45, -0.1), s: rnd(9, 15) * (big ? 1.6 : 1), t: 0, L: rnd(28, 44) * (big ? 1.3 : 1), col: gd[0], a: c.ground === 'snow' ? 0.7 : 0.55 }); }
  MF.puff = puff;
  /* ---------- 每格更新 ---------- */
  function step() { const c = MF.cur; if (!c || SC.id !== MF.sid || lvl() <= 0) return; const H = G.H;
    if (H && H.x !== undefined) { if (MF.hx === null) { MF.hx = H.x; MF.hy = H.y; } const d = Math.hypot(H.x - MF.hx, H.y - MF.hy); if (d < 30) MF.acc += d; MF.hx = H.x; MF.hy = H.y;
      const gap = H.run ? 24 : 32; if (MF.acc > gap) { MF.acc = 0; puff(H.x - (H.face || 1) * 4, H.y, H.run ? 3 : 2, false, -(H.face || 1)); } }
    for (let i = MF.puffs.length - 1; i >= 0; i--) { const p = MF.puffs[i]; p.t++; p.x += p.vx; p.y += p.vy; p.vx *= 0.94; p.vy *= 0.96; if (p.t > p.L) MF.puffs.splice(i, 1); }
    for (let i = MF.rings.length - 1; i >= 0; i--) if (++MF.rings[i].t > MF.rings[i].L) MF.rings.splice(i, 1);
    if (c.flash) { if (MF.fl > 0) MF.fl--; if (--MF.flT <= 0) { MF.fl = 22; MF.flT = rnd(360, 840); } } }
  /* ---------- 畫 ---------- */
  function draw() { const c = MF.cur; if (!c || SC.id !== MF.sid || lvl() <= 0) return; const ctx = G.ctx, w = W(), h = Hh(), t = G.t || 0, V = SC.view(), Z = V.Z;
    /* 地面：塵、水圈（世界座標換畫面） */
    if (MF.puffs.length || MF.rings.length) { const gw = AX.glow; for (const p of MF.puffs) { const k = SC.depth(p.y), q = SC.toScreen(p.x, p.y), s = p.s * (1 + p.t / p.L * 1.4) * k * Z, a = p.a * Math.min(1, p.t / 4) * (1 - p.t / p.L);
        ctx.globalAlpha = a; const g = gw(p.col); ctx.drawImage(g, q.x - s, q.y - s * 0.7, s * 2, s * 1.4); }
      ctx.lineWidth = 1; for (const r of MF.rings) { const k = SC.depth(r.y), q = SC.toScreen(r.x, r.y), u = r.t / r.L, R = (2 + u * r.r) * k * Z, X = q.x, Y = q.y;
        ctx.globalAlpha = 0.7 * (1 - u); ctx.lineWidth = 1.4; ctx.strokeStyle = '#e6f0f8'; ctx.beginPath(); ctx.ellipse(X, Y, R, R * 0.3, 0, 0, 6.283); ctx.stroke();
        if (u < 0.6) { ctx.fillStyle = '#eef6ff'; for (const d of r.d) { const f = r.t; ctx.globalAlpha = 0.7 * (1 - u / 0.6); ctx.beginPath(); ctx.arc(X + d[0] * f * 0.7, Y + d[1] * f * 0.7 + 0.09 * f * f, 1.3, 0, 6.283); ctx.fill(); } } }
      ctx.globalAlpha = 1; }
    /* 色調＋暗角 */
    const T = TONE[c.tone] || TONE.day; if (T[0]) { ctx.save(); ctx.globalCompositeOperation = T[0]; ctx.globalAlpha = T[2]; ctx.fillStyle = `rgb(${T[1]})`; ctx.fillRect(0, 0, w, h); ctx.restore(); }
    if (T[3] > 0) { ctx.globalAlpha = T[3]; ctx.drawImage(vig(w, h), 0, 0, w, h); ctx.globalAlpha = 1; }
    /* 光 */
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (c.light === 'sun' || c.light === 'ray') { const r = w * 0.55, g = AX.glow('255,232,180'); ctx.globalAlpha = 0.13 + 0.02 * Math.sin(t * 0.01); ctx.drawImage(g, -r * 0.6, -r * 0.75, r * 2, r * 1.6); }
    if (c.light === 'ray') { const R = ray(); for (let i = 0; i < 5; i++) { const x0 = w * (0.08 + i * 0.19) + Math.sin(t * 0.004 + i * 1.7) * 18, a = 0.08 + 0.05 * Math.sin(t * 0.007 + i * 2.3);
        ctx.save(); ctx.translate(x0, -20); ctx.rotate(-0.42); ctx.globalAlpha = Math.max(0.015, a); ctx.drawImage(R, -(22 + i * 7 % 18), 0, 44 + i * 9 % 30, h * 1.35); ctx.restore(); } }
    if (c.light === 'dapple' && MF.dap.length) { const g = AX.glow('255,236,190'), cx = SC.cam.x * Z; for (const d of MF.dap) { const x = ((d.x - cx) % (w + 200) + w + 200) % (w + 200) - 100, y = h * d.y, a = 0.07 + 0.05 * Math.sin(t * 0.012 * d.sp + d.ph);
        ctx.globalAlpha = a; ctx.drawImage(g, x - d.w / 2, y - d.w * 0.18, d.w, d.w * 0.36); } }
    if (c.hero && !(SC.def && SC.def.dark) && G.H && G.H.x !== undefined) { const H = G.H, k = SC.depth(H.y), q = SC.toScreen(H.x, H.y - G.HERO_H * 0.45 * k), r = G.HERO_H * 1.3 * k * Z;
      ctx.globalAlpha = 0.16; ctx.drawImage(AX.glow('255,222,170'), q.x - r, q.y - r, r * 2, r * 2); }
    ctx.restore();
    /* 遠雷：兩下閃，亮度壓低 */
    if (c.flash && MF.fl > 0) { const f = MF.fl, a = f > 16 ? (f - 16) / 6 : f > 10 ? 0 : f > 2 ? (f - 2) / 8 * 0.7 : 0; if (a > 0) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = a * 0.22; ctx.fillStyle = '#dfe6ff'; ctx.fillRect(0, 0, w, h); ctx.restore(); } } }
  /* ---------- 掛點 ---------- */
  (function hk() { if (!SC.end || !G.UI || !G.UI.step || !AX.pick) return setTimeout(hk, 60);
    const e0 = SC.end; SC.end = function () { if (AX.on && G.mode === 'play' && SC.id) { const ctx = G.ctx; ctx.save(); ctx.setTransform(G.cv.width / G.LW, 0, 0, G.cv.height / G.LH, 0, 0); try { draw(); } catch (x) { if (!MF.err) { MF.err = 1; console.warn('mapfx', x); } } ctx.restore(); } return e0.apply(this, arguments); };
    const s0 = G.UI.step; G.UI.step = function () { const r = s0.apply(this, arguments); if (AX.on && G.mode === 'play' && SC.id && !(G.MENU && G.MENU.open)) try { step(); } catch (x) { if (!MF.err2) { MF.err2 = 1; console.warn('mapfx step', x); } } return r; }; })();
  (function hkD() { if (!G.damageOni) return setTimeout(hkD, 60); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const h0 = e && e.hp, r = d0.apply(this, arguments);
      try { if (AX.on && MF.cur && lvl() > 0 && e && e.hp < h0 && e.x !== undefined) { const src = (opt && opt.party) || G.H, dir = src ? (Math.sign(e.x - src.x) || 1) : 0; puff(e.x, e.y, big ? 5 : 2, !!big, dir); } } catch (x) { /* 揚塵失敗不影響傷害 */ }
      return r; }; })();
})();
