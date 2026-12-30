/* ==========================================================================
 * 檔案    : js/336_kengo.js
 * 版本    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.850.0  (2026-12-26)　道場師父親自傳授：入門與每次升段有對話、示範、當場練習；12 招與招式等級改看段位；熟練度提示修正；定時世界頭目關閉
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.844.0  (2026-12-25)　任務改版第一批（第 1、2、8、9 章、東村）與第二批（地圖上的妖怪、變異的人和劍豪、整條路堵住、千代丸和鈴）
 * 說明    : 一、劍豪決鬥（G.KENGO）
 *               ・單挑（夥伴退場）；等級＝主角等級＋巔峰等級＋30、頭目規格血量 ×1.5；難度 普通／困難／修羅／無間 再乘血量、攻擊、出手速度。
 *               ・劍豪不會被一般攻擊打斷（霸體）；短時間累積傷害超過 10% 血量才踉蹌一次。血量打到 0＝跪地認輸；主角剩 1 血＝輸（沒有懲罰，可直接再打）。
 *               ・普攻是各自的連擊，配合快速移動（衝刺貼近、側移、後躍拉開），預兆、刀光、殘影、停頓、慢動作、地裂都在這支檔裡畫。
 *           二、三位劍豪
 *               ・林崎甚助（居合）：拔付三連、後躍→居合（收刀蓄勢 0.6～1 秒，橫向一線白光）、前衝居合（穿過 3 身高，斬痕晚一拍裂開）、架擋反擊；半血以下後躍接連續兩次前衝居合。
 *               ・塚原卜傳（無手勝流）：穩重三段、待勢 1.5 秒（被打中＝無傷反斬＋慢動作；沒被打＝低身掃步）、架擋反擊（機率高）、拉開距離。
 *               ・伊東一刀齋（一刀流）：一刀連（每招後 40% 直接接下一招）、直線四連斬、切落（主角出招瞬間對砍：打斷＋破防）；半血以下出手快 15%。
 *           三、故事：該章主線結束＋段位達標 → 回道場聽傳聞 → 進故事地圖每次 20%（沒遇到 +10%，第 5 次必遇）→ 場次（對話、清敵、演出）→ 決鬥。
 *               林崎甚助：歸帆灣 → 水閘木橋（走私者、主膳、決鬥；河灣小徑是第 2 章頭目圖，會有河童大將，改用這張）；塚原卜傳：河岸町（渡船）→ 紅葉狐徑（狐火、決鬥）；
 *               伊東一刀齋：雷鳴高原（繼承決鬥的約定）→ 雷原水井（前一晚埋伏、繼承決鬥、決鬥）。
 *               打贏：學會心得、道場可再戰；夥伴（出戰中的兩位）各說一句。
 *           四、師範處「劍豪再戰」：選劍豪、選難度，在道場開打；勝場記在 rpg.dojo.kw（轉職條件用）。
 * 存檔    : rpg.dojo.kgs[劍豪] = { ru 聽過傳聞, sc 已完成場次, miss 沒遇到次數, won }
 * 依賴    : 332_dojo（心得、kw、DJ.win）、333_dojo_map（道場、師範選單）、03_actors（spawnOni／damageOni／hurtHero）、76_vfx、49_party、94_gojo（G.DUEL 單挑）
 * ========================================================================== */
'use strict';
(function () {
  const DJ = G.DOJO, SC = G.SC, H = G.H, A = G.ANIM; if (!DJ) return;
  const HPK = 1.8, ATKK = 0.6;   /* 頭目規格血量／攻擊係數（實測：普通難度約 120 下普攻打倒；一般斬一下約主角血量 13%） */
  const TK = 1000 / 60, HH = () => G.HERO_H, S = y => SC.depth(y), K = y => HH() * S(y);
  const say = (who, text) => ({ who, text }), nar = t => say('', t), 蒼 = t => say('蒼真', t), act = fn => ({ do: fn });
  const st = () => DJ.st(), KS = () => (st().kgs = st().kgs || {}), ks = id => (KS()[id] = KS()[id] || { ru: 0, sc: 0, miss: 0 });
  const rnd = (a, b) => a + Math.random() * (b - a), sgn = v => v < 0 ? -1 : 1;
  const RAT = { hayashizaki: 1, bokuden: 0.975, ittosai: 1 };
  const NAME = { hayashizaki: '林崎甚助', bokuden: '塚原卜傳', ittosai: '伊東一刀齋' };
  const SHORT = { hayashizaki: '甚助', bokuden: '卜傳', ittosai: '一刀齋' };
  const KGID = { hayashizaki: 'iai', bokuden: 'ichino', ittosai: 'itto' };
  const DIFF = [null, { n: '普通', hp: 1, atk: 1, sp: 1 }, { n: '困難', hp: 1.3, atk: 1.2, sp: 1.05 }, { n: '修羅', hp: 1.7, atk: 1.45, sp: 1.1 }, { n: '無間', hp: 2.2, atk: 1.7, sp: 1.15 }];

  /* ---------- 圖集：地圖人物 n_kg_*、敵人 kg_* ---------- */
  const FILE = {};   /* 敵方劍豪的圖集檔名是 n_ek_*（339 填） */
  function regFoe(k) { if (!G.ENEMY_IDX) return setTimeout(() => regFoe(k), 200); const id = 'kg_' + k; if (G.ENEMY_IDX[id]) return;
    fetch('a/p/n_' + (FILE[k] || id) + '.json?v=' + G.VER).then(r => r.json()).then(j => { const a = j.act;
      G.ENEMY_IDX[id] = { pages: j.pages, vm: j.refH, v2: 1, ratio: RAT[k], act: Object.assign({}, a, { attack: a.atk1, hit: a.hurt, death: a.kneel }) }; }).catch(() => {}); }
  for (const k in RAT) regFoe(k);
  const unit = e => G.enemyUnit(e.type);
  const hitMs = (rec, i) => { let t = 0; for (let k = 0; k < i && k < rec.f.length; k++) t += rec.f[k][6]; return t; };
  const totMs = rec => rec.f.reduce((s, f) => s + f[6], 0);

  /* ======================= 特效 ======================= */
  const VX = () => G.VX;
  function fx(draw, life, l, ex) { if (VX() && VX().custom) VX().custom(draw, life, l || 'o', ex); }
  /* ---------- r3.749.0：特效全部改用素材（原本程式畫的白線、弧線、圓圈拿掉） ----------
   * 刀光＝主角打刀交接刀光（304 SLASHFX.foe：每位劍豪固定屬性與顏色）；直線光＝須佐之男突刺光痕；斬痕＝龜井迴旋斬；
   * 蓄力＝義經劍氣＋收刀閃光；擴散圈＝踏地波；火花＝格擋火花；揚塵＝衝刺揚塵；預警＝遊戲標準預警。 */
  const PAL = { hayashizaki: ['ice', '190,220,255'], bokuden: ['wind', '220,236,210'], ittosai: ['fire', '255,170,150'], togo: ['thunder', '255,225,150'], sekishusai: ['wind', '205,240,215'],
    kojiro: ['water', '215,200,255'], musashi: ['none', '236,226,210'], nobutsuna: ['none', '255,218,150'], seijuro: ['fire', '255,140,120'], denshichiro: ['none', '235,195,145'],
    zenki: ['thunder', '205,160,255'], tokaku: ['wind', '190,240,220'], baiken: ['water', '170,200,255'] };
  const palOf = e => PAL[(e && e.kid) || ''] || ['none', '236,226,210'];
  const AF = () => G.AFX, EL = (n, x, y, o, l) => { try { G.YSK.ELFX.go(H, n, x, y, Object.assign({ g: 1 }, o || {}), l || 40); } catch (x) {} };
  let curE = null;   /* 目前出招的劍豪（給沒有傳 e 的特效取顏色） */
  /* ---------- 新特效（431 G.MFX＋337 劍豪裝備技的招式表：同名的招同一套畫面） ----------
   * 每位一組圖，第一格就開始載；圖到了用新的，沒到用下面的舊素材。只管畫面：傷害、位移、預警不動 */
  const KP9 = { hayashizaki: 'moon', bokuden: 'gold', ittosai: 'crimson', togo: 'bolt', sekishusai: 'snow', kojiro: 'moon', musashi: 'gold', nobutsuna: 'holy', seijuro: 'rose', denshichiro: 'earth', zenki: 'dusk', tokaku: 'wind', baiken: 'tide',
    dj_gensai: 'silver', dj_onizuka: 'bronze', dj_katada: 'wind', dj_chizuru: 'snow', dj_shinpachi: 'ember' };
  const SIG = { hayashizaki: { iaiPre: 'kg_manji.pre', iai: 'kg_manji.cut', iaiHit: 'kg_manji.hit' }, bokuden: { st: 'kg_ichi.st', ctr: 'kg_ichi.ctr', cut: 'kg_ichi.cut' }, ittosai: { kiri: 'kg_kiri.cut', kiriEnd: 'kg_kiri.end' }, togo: { unyoPre: 'kg_unyo.pre', unyo: 'kg_unyo.cut' },
    sekishusai: { mutoGrab: 'kg_muto.grab', mutoThr: 'kg_muto.thr' }, kojiro: { dn: 'kg_tsubame.dn', up: 'kg_tsubame.up' }, musashi: { niX: 'kg_nitenesk.x' }, nobutsuna: { tenSt: 'kg_ten.st', tenCtr: 'kg_ten.ctr' }, seijuro: { kyo: 'kg_kyo.cut' }, denshichiro: { tetsuPre: 'kg_tetsu.pre', tetsu: 'kg_tetsu.hit' },
    zenki: { kame: 'kg_kame.hit', grab: 'kg_muto.grab' }, tokaku: { tenUp: 'kg_tengu.up', tenDn: 'kg_tengu.dn' }, baiken: { maThr: 'kg_matoi.thr', maTie: 'kg_matoi.tie', maCut: 'kg_matoi.cut' } };
  const DN = [['ktM07', 'y'], ['ktP08', 'y'], ['ktM01', 'x']], UP = [['ktM04', '-y'], ['ktU02', '-y']], TB = {};
  function tabOf(e) { const id = e.kid || e.type; if (TB[id]) return TB[id]; const p = KP9[id] || 'silver', E = (G.ESK && G.ESK.VF) || {};
    const T = { $: 'ktM07 ktP08 ktM01 ktM04 ktU02 SL3 ngA3',
      arc(X, o) { const r = Math.max(1.1, o.r || 1.5), S9 = (o.up ? UP[(o.i || 0) % 2] : DN[(o.i || 0) % 3]), dx = r * 0.66 + ((o.ox || 0.35) - 0.35); X.m(S9[0], dx, 0.6, r * 1.5, { p: o.p || p, life: 18, wipe: S9[1], wd: 4, s0: 1, gl: 0.35 }); X.dust(X.x(dx * 0.6), X.s.y, 1.1, 2); X.bits('b.star', X.x(dx), X.y(0.6), o.big ? 7 : 3, { p, sp: 4.2 });
        if (o.big) { X.m('SL3', dx, 0.6, r * 1.45, { p, life: 24, wt: 3, s0: 0.5, gl: 0.5 }); X.g('ngB2', X.x(dx), X.s.y, r * 1.9, { p, life: 24, s0: 0.3, sd: 12, wt: 2 }); } },
      beam(X, o) { const x0 = o.x0 === undefined ? o.x : o.x0, x1 = o.x1, y0 = o.y0 === undefined ? o.y : o.y0, y1 = o.y1, f = x1 >= x0 ? 1 : -1, D = Math.hypot(x1 - x0, y1 - y0) / X.h, rot = Math.atan2(y1 - y0, Math.abs(x1 - x0) || 1); X.c('SL6', x0, y0, D * 1.08, { an: 'l', p, f, rot, life: 20, wipe: 'x', wd: 4, s0: 1, gl: 0.35 }); X.c('yrbeam', (x0 + x1) / 2, (y0 + y1) / 2, D, { p, f, rot, life: 18, s0: 1, sy: 1.1, gl: 0.45 }); X.c('ktF09', x1, y1, 1.2, { p, life: 16, wt: 3, s0: 0.4 }); X.bits('b.star', x1, y1, 5, { p, sp: 4.4, wt: 3 }); },
      charge(X, o) { const T9 = Math.max(16, o.life || 30), w = Math.max(1.6, (o.r || 1.8) * 1.7); X.g('P24', o.x, o.y, w, { p, life: T9, s0: 1.4, sd: T9, a: 0.9 }); X.g('ngB2', o.x, o.y, w * 1.1, { p, life: T9, s0: 1.3, sd: T9, a: 0.6 }); if (o.me) { X.gather('b.star', 12, T9 - 4, 1.5, { p }); X.follow('fxsoft', 0.05, 0.45, 1.1, { p, life: T9, s0: 0.2, sd: T9, a: 0.65 }); } },
      wave(X, o) { const w = (o.r || 1.6) * 2; X.g('ngB2', o.x, o.y, w, { p, life: 28, s0: 0.15, sd: 14 }); X.g('aRing', o.x, o.y, w * 0.9, { life: 26, s0: 0.25, a: 0.7 }); X.b('eDust', o.x, o.y, w * 0.55, { life: 28, a: 0.7 }); },
      crack(X, o) { const r = o.r || 1.2; X.b('eBImp', o.x, o.y, r * 1.7, { life: 30 }); X.g('eCrk', o.x, o.y, r * 2.2, { life: 90, fo: 30, s0: 0.3, sd: 8 }); X.bits('b.rock', o.x, o.y, 6, { p: 'stone', sp: 4.4, up: 2.4 }); X.dust(o.x, o.y, r * 1.5, 2); },
      mark(X, o) { X.c((o.i || 0) % 2 ? 'ktM09' : 'ktP08', o.x, o.y - 0.5 * X.h, (o.len || 1.3) * 1.55, { p, life: 20, wt: o.wt || 0, wipe: 'y', wd: 4, s0: 1, gl: 0.35 }); X.bits('b.star', o.x, o.y - 0.5 * X.h, 3, { p, sp: 4, wt: o.wt || 0 }); },
      hit(X, o) { X.c('ktF09', o.x, o.y, o.w || 1.5, { p, life: 16, s0: 0.4, gl: 0.3 }); X.bits('b.star', o.x, o.y, 5, { p, sp: 4.4 }); },
      dust(X, o) { X.b('eDust', o.x, o.y, 1.5, { life: 26, a: 0.75 }); },
      cue(X, o) { X.c('lStar', o.x, o.y, 1.3, { rc: p, life: 22, s0: 0.3, spin: 0.08 }); X.gather('b.star', 8, 20, 1.2, { p }); },
      push(X, o) { const k = o.k || 0; X.g('ngB2', X.s.x, X.s.y, 3.6, { p, life: 30, s0: 0.12, sd: 13 }); X.g('eSlam', X.s.x, X.s.y, 3.4, { life: 30, s0: 0.3, sd: 9, a: 0.85 }); X.b('eDust', X.s.x, X.s.y, 2.4, { life: 30, a: 0.8 }); if (k !== 2) { X.m('ngA1', 0.9, 0.55, 2.4, { p, life: 18, wipe: 'x', wd: 4, s0: 1, gl: 0.3 }); X.c('ngA1', X.x(-0.9), X.y(0.55), 2.4, { p, f: -X.f, life: 18, wt: 2, wipe: 'x', wd: 4, s0: 1, gl: 0.3 }); } else { X.crack(X.s.x, X.s.y, 3.2); X.b('hImp', X.s.x, X.s.y, 3.2, { life: 36 }); } X.bits('b.star', X.s.x, X.y(0.5), 9, { p, sp: 5.2, up: 1.4 }); X.shake(6); },
      blunt(X, o) { const w = o.last ? 2.7 : 2.2, x = X.x(1.0), y = X.s.y; X.m('ngA1', 0.9, 0.55, w, { p, life: 18, wipe: 'x', wd: 4, s0: 1, gl: 0.3 }); X.b(o.last ? 'hImp' : 'eBImp', x, y, w * 0.85, { life: 30, wt: 2 }); X.g('eSlam', x, y, w, { life: 26, s0: 0.3, sd: 8 }); X.bits('b.rock', x, y, o.last ? 8 : 4, { p: 'stone', sp: 4.6, up: 2.4 }); X.dust(x, y, w * 0.8, 2); },
      round(X, o) { X.m('ngA1', 0.95, 0.5, 2.9, { p, life: 20, wipe: 'x', wd: 4, s0: 1, gl: 0.3 }); X.c('ngA1', X.x(-0.85), X.y(0.5), 2.6, { p, f: -X.f, life: 20, wt: 4, wipe: 'x', wd: 4, s0: 1, gl: 0.3 }); X.g('eSlam', X.s.x, X.s.y, 3.8, { life: 28, s0: 0.3, sd: 9 }); X.b('eDust', X.s.x, X.s.y, 2.6, { life: 32, a: 0.8 }); X.bits('b.rock', X.s.x, X.s.y, 7, { p: 'stone', sp: 5, up: 2 }); },
      whirl(X, o) { X.g('aSpin', X.s.x, X.s.y, 3.8, { life: 34, lp: 5, s0: 0.3, sd: 9, a: 0.85 }); X.follow('CL9', 0, 0.5, 3.0, { p, life: 26, spin: 0.38, s0: 0.5, sd: 6, sy: 0.6 }); for (let i = 0; i < 3; i++) X.c('ngA1', X.x(i % 2 ? -0.7 : 0.7), X.y(0.5), 2.3, { p, f: i % 2 ? -X.f : X.f, life: 14, wt: i * 6, wipe: 'x', wd: 4, s0: 1, a: 0.85 }); X.b('eDust', X.s.x, X.s.y, 2.2, { life: 30, a: 0.7 }); } };
    for (const k in SIG[id] || {}) { const [g, n] = SIG[id][k].split('.'), t = E[g]; if (t && t[n]) { T[k] = t[n]; if (t.$ && !T.$.includes(t.$)) T.$ += ' ' + t.$; } }
    if (E.kg_ten) TB[id] = T; return T; }
  let lastG = '';   /* 上一位劍豪的圖：換人就放掉 */
  const V = (e, fn, o) => { const M9 = G.MFX; if (!M9 || !M9.on || !e || !(e.kid || KP9[e.type])) return false; const id = 'kg:' + (e.kid || e.type); if (!M9.on(id)) { const w9 = M9.on(id, 1); if (!w9) { if (e.kid) { if (lastG && lastG !== id && M9.free) M9.free(lastG); lastG = id; } M9.need(id, tabOf(e)); } if (!M9.use(id)) return false; } const f = fn && tabOf(e)[fn]; if (!f) return false; M9.run(e, 2, f, o || {}); return true; };
  function arc(e, r, col, o) { o = o || {}; curE = e; const [el] = palOf(e), up = o.a0 !== undefined && o.a1 !== undefined && o.a0 > o.a1, big = o.big || r >= (e.kid === 'kojiro' ? 2.05 : 1.7), k = Math.max(0.85, Math.min(1.9, r / 1.45));
    if (V(e, 'arc', { r, up, big, ox: o.ox, p: o.p, i: (e._arcN = (e._arcN || 0) + 1) })) return;
    const sl = G.SLASHFX && G.SLASHFX.foe && G.SLASHFX.foe(e.x + e.face * K(e.y) * ((o.ox || 0.35) - 0.35), e.y, e.face, { el, k, heavy: big, idx: up ? 1 : 0 });
    if (!sl && AF()) AF().play('b_mb_kamei', up ? 'kamei_shigekiyo_return_arc' : 'kamei_shigekiyo_turn_arc', { x: e.x + e.face * K(e.y) * 0.7, y: e.y - K(e.y) * 0.55, size: r * K(e.y) * 1.2, flip: e.face < 0, add: 1, tint: palOf(e)[1], tpf: 3 }); }
  function beam(x0, y0, x1, y1, w, col, life, d) { const L = Math.hypot(x1 - x0, y1 - y0); if (L < 4 || !AF()) return; if (KD.on && V(curE, 'beam', { x0, y0, x1, y1 })) return; const ang = Math.atan2(y1 - y0, x1 - x0), tint = col || palOf(curE)[1];
    AF().play('b_susanoo', 'fx_thrust_streak', { x: (x0 + x1) / 2, y: (y0 + y1) / 2, size: L * 1.08, by: 'w', ang, add: 1, tint, sy: Math.max(0.7, Math.min(1.8, (w || 4) / 4)), tpf: Math.max(2, Math.round((life || 14) / 4)), delay: d || 0 }); }
  /* 地面圈：收縮＝蓄力（義經劍氣），擴散＝踏地波 */
  function ring(x, y, r0, r1, col, life) { const c9 = curE; if (c9 && V(c9, r1 < r0 ? 'charge' : 'wave', { x, y, r: Math.max(r0, r1), life: life || 28, me: Math.hypot(x - c9.x, y - c9.y) < 8 })) return; if (r1 < r0) { if (AF()) AF().play('b_yoshitsune', 'fx_yoshitsune_sword_aura', { x, y: y - K(y) * 0.6, size: Math.max(1.2, r0 * 0.8) * K(y), add: 1, tint: col || palOf(curE)[1], tpf: Math.max(2, Math.round((life || 20) / 8)), loop: 2 }); }
    else EL(r1 > 1.6 ? 'stomp_wave' : 'drop_dust', x, y, {}, life || 30); }
  const U2 = () => G.FOEAI && G.FOEAI.U;
  function lane(e, len, w, life) { const u = U2(); if (u && u.lane) u.lane(e, e.x, e.y, e.x + e.face * len * K(e.y), e.y, w * K(e.y), life); }
  /* 殘影：抓當下這一格 */
  function ghost(e, life, tint) { const g = e._fx3; if (!g) return; const [u, fr, sc] = g, x = e.x, y = e.y, fl = e.face < 0; fx((q, c) => { const a = 0.5 * (1 - q.t / (life || 14)); if (a <= 0) return; c.save(); if (tint) c.filter = 'brightness(1.6) sepia(1) hue-rotate(170deg) saturate(3)'; A.draw(u, fr, x, y, sc, fl, a); c.restore(); }, life || 14); }
  function spark(x, y, n) { if (V(curE, 'hit', { x, y: y - 0.55 * K(y), w: n > 10 ? 2 : 1.5 })) return; if (G.spawnFx) G.spawnFx('feedback_guard_a', 0, x, y - 0.55 * K(y), H.face, S(y) * (n > 10 ? 1.5 : 1.15)); }
  function dust(x, y) { if (V(curE, 'dust', { x, y })) return; EL('rush_dust', x, y, {}, 30); }
  function crack(x, y, r) { if (V(curE, 'crack', { x, y, r: r || 1.2 })) return; if (VX() && VX().crack) VX().crack({ x, y, r: r || 1.2, n: 9 }); EL('stone_crack', x, y, {}, 50); }
  /* 居合一線：收刀閃光＋整條光痕＋命中處居合斬 */
  function iaiLine(e) { const y = e.y - K(e.y) * 0.55, W = Math.min(1400, (G.LW || 1600) / (SC.view ? SC.view().Z : 1)); curE = e; const k9 = K(e.y), nw = V(e, 'iai', { x0: e.x - e.face * 0.4 * k9, x1: e.x + e.face * 3.0 * k9, y: e.y }); if (nw && front(e, 2.9, 0.6)) V(e, 'iaiHit', { x: H.x, y: H.y });
    if (!nw && AF()) { AF().play('b_yoshitsune', 'fx_yoshitsune_sheath_flash', { x: e.x, y, size: K(e.y) * 1.6, add: 1, tpf: 3 }); beam(e.x - e.face * W * 0.2, y, e.x + e.face * W, y, 6, palOf(e)[1], 22);
      AF().play('b_yoshitsune', 'fx_yoshitsune_iai_slash', { x: H.x, y: H.y - K(H.y) * 0.55, size: K(H.y) * 2.2, flip: e.face < 0, add: 1, tint: palOf(e)[1], tpf: 3 }); }
    if (VX() && VX().flash) VX().flash(2); G.hitstop = Math.max(G.hitstop || 0, 6); G.slowT = Math.max(G.slowT || 0, 26); SC.shake = Math.max(SC.shake || 0, 6); }
  /* 斬痕：空中留下的斜向刀痕（龜井迴旋斬素材，順著角度轉） */
  function slashMark(x, y, ang, len, d, col) { if (V(curE, 'mark', { x, y, len, wt: d || 0, i: ang < 0 ? 1 : 0 })) return; if (!AF()) return; AF().play('b_mb_kamei', 'kamei_shigekiyo_turn_arc', { x, y: y - K(y) * 0.5, size: len * K(y) * 1.1, by: 'w', ang: ang - 0.62, add: 1, tint: col || palOf(curE)[1], tpf: 3, delay: d || 0 }); }

  /* ======================= 決鬥狀態 ======================= */
  const KD = G.KENGO = { on: null };
  const near = e => Math.hypot(H.x - e.x, (H.y - e.y) * 1.5);
  function front(e, r, back) { const dx = (H.x - e.x) * e.face, dy = Math.abs(H.y - e.y); return dx > -(back || 0.3) * K(e.y) && dx < r * K(e.y) && dy < 0.62 * K(e.y); }
  function hurt(e, m, o) { o = o || {}; if (!G.hurtHero(Math.round(e.atk * m), e.x)) return false; const kb = (o.kb || 0.5) * K(H.y) * 0.25;
    for (let i = 0; i < 6; i++) { const nx = H.x + e.face * kb / 6; if (SC.walkable(nx, H.y)) H.x = nx; }
    if (o.brk) { H.act = null; if (G.VX && G.VX.flash) G.VX.flash(1); } spark(H.x - e.face * K(H.y) * 0.15, H.y, 8, e.face > 0 ? Math.PI : 0); return true; }
  function bubble(e, t) { if (KD.on) KD.on.bub = { e, t, life: 150 }; }

  /* ---------- 動作執行器 ----------
   * an 動作、ak 播放速度、mv 位移段 [從 ms, 到 ms, 身高倍（+往前／−往後）, 側移 y 像素]、hits [{ at ms（不給＝圖集命中格）, r 身高, m 倍率, kb, brk, fx }]、cut 提早接下一招的 ms、armor 霸體、end 結束時呼叫 */
  function play(e, an, o) { const u = unit(e); o = o || {}; const rec = u && u.act[an]; if (!rec) return false; const tot = o.ms || totMs(rec), ak = (o.ak || 1) * (e.sp || 1) * (e.hurry || 1);
    const hits = (o.hits || []).map((h, i) => Object.assign({ at: h.at !== undefined ? h.at : hitMs(rec, (rec.hits ? rec.hits[i] : rec.hit) || Math.floor(rec.f.length / 2)), done: 0 }, h));
    e.ka = { an, rec, t0: G.t, tot, ak, mv: o.mv || [], hits, cut: o.cut || tot, end: o.end, armor: o.armor, hold: o.hold, loop: o.loop, last: 0 };
    e._an = { n: an, t0: G.t, u: G.t + 99999 }; e.st = 'walk'; return true; }
  function runAct(e) { const a = e.ka; if (!a) return false; const el = (G.t - a.t0) * TK * a.ak;
    for (const m of a.mv) { if (el < m[0] || a.last > m[1]) continue; const s0 = Math.max(m[0], a.last), s1 = Math.min(m[1], el); if (s1 <= s0) continue; const k = (s1 - s0) / (m[1] - m[0]);
      const nx = e.x + e.face * m[2] * K(e.y) * k, ny = e.y + (m[3] || 0) * k; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } else if (SC.walkable(nx, e.y)) e.x = nx;
      if (m[4] && (G.t % 3 === 0)) ghost(e, 12, m[4] === 2); }
    for (const h of a.hits) if (!h.done && el >= h.at) { h.done = 1; if (h.fx) h.fx(e); if (h.r && front(e, h.r, h.back)) { hurt(e, h.m || 1, h); if (h.onHit) h.onHit(e); } }
    if (!e._an || e._an.n !== a.an) e._an = { n: a.an, t0: G.t, u: G.t + 99999 }; e._an.t0 = G.t - el / TK;   /* 播放速度跟著 ak：畫面同步到邏輯時間 */
    if (a.loop && el >= a.tot) { a.t0 = G.t; a.last = 0; for (const h of a.hits) h.done = 0; return true; }
    a.last = el; if (el >= a.cut) { const f = a.end; e.ka = null; e._an = null; if (f) f(e); return false; } return true; }

  /* ---------- 共通移動 ---------- */
  function faceHero(e) { e.face = sgn(H.x - e.x); }
  function walkTo(e, tx, ty, sp) { const dx = tx - e.x, dy = (ty - e.y), d = Math.hypot(dx, dy); if (d < 3) return true; const s = Math.min(d, sp * S(e.y)), nx = e.x + dx / d * s, ny = e.y + dy / d * s;
    if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } else if (SC.walkable(nx, e.y)) e.x = nx; else if (SC.walkable(e.x, ny)) e.y = ny; e._an = null; e.st = 'walk'; return false; }
  const dashIn = (e, then, dist) => { faceHero(e); const d = Math.max(0, (near(e) - (dist || 1.2) * K(e.y)) / K(e.y)); play(e, 'dash', { ak: 1.25, mv: [[0, 380, Math.min(4.5, d), (H.y - e.y) * 0.9, 1]], cut: 330, end: then }); dust(e.x, e.y, 3); };
  const sideStep = (e, then) => { faceHero(e); const dy = (Math.random() < 0.5 ? -1 : 1) * K(e.y) * 0.6; play(e, 'dash', { ak: 1.3, mv: [[0, 380, rnd(-0.6, 0.4), dy, 1]], cut: 300, end: then }); };
  const backStep = (e, dist, then) => { faceHero(e); play(e, 'retreat', { ak: 1.25, mv: [[80, 700, -(dist || 1.8), 0, 1]], cut: 760, end: then }); dust(e.x, e.y, 3); };
  const guardThen = (e, ms, then) => { faceHero(e); e.guardT = Math.round(ms / TK); play(e, 'guard', { loop: 1, ms: 500, cut: 99999 }); e.ka.cut = 99999; e.gThen = then; };

  /* ======================= 三位劍豪 ======================= */
  const HC = '200,225,255', GC = '255,215,150', RC = '255,140,120';
  const M = {};
  /* ---------- 林崎甚助：居合 ---------- */
  M.hayashizaki = {
    spd: 2.2, keep: 2.0,
    line: ['……還沒結束。', '我只出一刀。', '十年，只練這一件事。'],
    think(e) { const d = near(e) / K(e.y), low = e.hp < e.hpMax * 0.5;
      if (low && e.cnt % 3 === 2) return backStep(e, 1.6, () => this.dashIai(e, () => { faceHero(e); this.dashIai(e); }));
      if (d > 3.6) return Math.random() < 0.6 ? this.dashIai(e) : dashIn(e, () => this.combo(e));
      if (d < 1.8 && Math.random() < 0.45) return this.combo(e);
      const r = Math.random(); if (r < 0.35) return backStep(e, 1.3, () => this.iai(e)); if (r < 0.55) return this.dashIai(e); if (r < 0.75) return sideStep(e); return dashIn(e, () => this.combo(e)); },
    combo(e) { faceHero(e); play(e, 'atk1', { ak: 1.2, mv: [[60, 300, 0.45]], hits: [{ r: 1.55, m: 0.9, fx: e => arc(e, 1.4, HC, { a0: -1.6, a1: 0.9 }) }], cut: 430,
      end: e => play(e, 'atk2', { ak: 1.2, mv: [[40, 320, 0.35]], hits: [{ r: 1.6, m: 0.95, fx: e => arc(e, 1.45, HC, { a0: 1.2, a1: -1.0, rot: 0.3 }) }], cut: 430,
        end: e => play(e, 'atk3', { ak: 1.1, mv: [[200, 520, 0.6, 0, 1]], hits: [{ r: 1.8, m: 1.25, kb: 2, fx: e => { arc(e, 1.7, HC, { a0: -1.8, a1: 1.4, sq: 0.38, life: 14 }); SC.shake = 3; } }],
          end: e => Math.random() < 0.5 ? backStep(e, 1.6) : null }) }) }); },
    iai(e) { faceHero(e); curE = e; const hold = rnd(600, 1000) / (e.sp || 1), nw = V(e, 'iaiPre', { life: Math.round(hold / TK) }); if (!nw) ring(e.x, e.y, 2.4, 0.2, '170,210,255', Math.round(hold / TK)); bubble(e, '……'); if (!nw && AF()) AF().play('b_yoshitsune', 'fx_yoshitsune_sheath_flash', { at: () => [e.x - e.face * K(e.y) * 0.1, e.y - K(e.y) * 0.45], size: K(e.y) * 0.9, add: 1, tint: palOf(e)[1], tpf: 4, loop: Math.max(1, Math.round(hold / TK / 16)) });
      play(e, 'iai_ready', { armor: 1, ms: hold, cut: hold, end: e => { faceHero(e); play(e, 'iai_draw', { armor: 1, hits: [{ r: 2.9, back: 0.6, m: 2.4, kb: 3, fx: e => { iaiLine(e); } }] }); } }); },
    dashIai(e, then) { faceHero(e); const tl = Math.round(420 / TK / (e.sp || 1)); lane(e, 3.4, 0.9, tl); const x0 = e.x;
      play(e, 'iai_ready', { armor: 1, ms: 420, cut: 420, end: e => play(e, 'dash_iai', { armor: 1, mv: [[380, 640, 3.3, 0, 2]],
        hits: [{ at: 560, r: 0.1, m: 0, fx: e => { const y = e.y; if (!V(e, 'iai', { x0, x1: e.x + e.face * 0.6 * K(y), y })) for (let i = 0; i < 3; i++) slashMark(x0 + e.face * K(y) * (0.8 + i * 0.9), y, rnd(-0.5, 0.5), 1.3, 10 + i * 3, '190,220,255'); G.STORY.later(12, () => { SC.shake = 5; if (VX() && VX().flash) VX().flash(1); }); } }],
        end: e => { if (then) then(e); } }) });
      /* 前衝的判定：路徑上 */ e.path = { x0, f: e.face, t: G.t, done: 0 }; },
    pathCheck(e) { const p = e.path; if (!p || p.done || !e.ka || e.ka.an !== 'dash_iai') return; const el = (G.t - e.ka.t0) * TK * e.ka.ak; if (el < 380 || el > 680) return;
      const a = Math.min(p.x0, e.x), b = Math.max(p.x0, e.x); if (H.x >= a - 10 && H.x <= b + 10 && Math.abs(H.y - e.y) < 0.62 * K(e.y)) { p.done = 1; e.face = p.f; if (hurt(e, 2.0, { kb: 1.5 })) V(e, 'iaiHit', { x: H.x, y: H.y }); G.hitstop = 5; } },
    react(e) { if (H.act && !e.ka && front(e, 1.7) && Math.random() < 0.35) { guardThen(e, 420, e => { faceHero(e); play(e, 'counter', { ak: 1.15, mv: [[100, 300, 0.4]], hits: [{ r: 1.7, m: 1.6, kb: 2, fx: e => { arc(e, 1.6, HC, { a0: 1.4, a1: -1.2 }); G.hitstop = 4; } }] }); }); return true; } return false; } };

  /* ---------- 塚原卜傳：後發先至 ---------- */
  M.bokuden = {
    spd: 1.7, keep: 2.0,
    line: ['急了。', '等一下，再等一下……', '年輕人就是精神好。'],
    think(e) { const d = near(e) / K(e.y), low = e.hp < e.hpMax * 0.5;
      if (d > 3.4) return Math.random() < 0.5 ? dashIn(e, () => this.combo(e), 1.4) : null;
      const r = Math.random(); if (r < (low ? 0.5 : 0.35)) return this.wait(e, low ? 1000 : 1500); if (r < 0.7) return d > 1.9 ? dashIn(e, () => this.combo(e), 1.3) : this.combo(e); if (r < 0.85) return backStep(e, 1.6); return sideStep(e); },
    combo(e) { faceHero(e); play(e, 'atk1', { mv: [[80, 300, 0.25]], hits: [{ r: 1.55, m: 1.0, fx: e => arc(e, 1.4, GC, { a0: -1.4, a1: 1.0 }) }], cut: 520,
      end: e => play(e, 'atk2', { mv: [[60, 300, 0.25]], hits: [{ r: 1.6, m: 1.05, fx: e => arc(e, 1.45, GC, { a0: 1.3, a1: -1.0, rot: 0.25 }) }], cut: 540,
        end: e => play(e, 'atk3', { mv: [[200, 500, 0.4]], hits: [{ r: 1.8, m: 1.35, kb: 2.2, fx: e => { arc(e, 1.8, GC, { a0: -1.7, a1: 1.5, sq: 0.4, life: 15 }); SC.shake = 4; } }], end: e => Math.random() < 0.4 ? backStep(e, 1.5) : null }) }) }); },
    wait(e, ms) { faceHero(e); e.waitT = G.t + Math.round(ms / TK / (e.sp || 1)); bubble(e, '……'); const life = e.waitT - G.t; if (!V(e, 'st', { life }))
      for (let i = 0; i < 3; i++) G.STORY.later(1 + i * Math.round(life / 3), () => { if (e.waitT) ring(e.x, e.y, 0.3, 2.2, '200,230,255', 40, 2); });
      play(e, 'wait', { loop: 1, armor: 1, ms: 900, cut: 99999 }); e.ka.cut = 99999; },
    waitStep(e) { if (!e.waitT) return; if (G.t >= e.waitT) { e.waitT = 0; e.ka = null; this.sweep(e); } },
    waitCut(e) { e.waitT = 0; faceHero(e); bubble(e, '急了。'); G.slowT = Math.max(G.slowT || 0, 30); if (VX() && VX().flash) VX().flash(2);
      play(e, 'wait_cut', { armor: 1, ak: 1.2, mv: [[150, 420, 0.5, 0, 1]], hits: [{ r: 1.9, m: 2.6, kb: 3, brk: 1, fx: e => { if (front(e, 1.9)) V(e, 'ctr', { x: H.x, y: H.y }); if (!V(e, 'cut')) arc(e, 1.9, '255,255,255', { a0: -1.9, a1: 1.6, sq: 0.42, life: 16 }); G.hitstop = 7; SC.shake = 6; } }] }); },
    sweep(e) { faceHero(e); lane(e, 2.4, 0.7, 18, '255,190,90'); play(e, 'sweep_step', { armor: 1, mv: [[250, 640, 2.2, 0, 1]], hits: [{ r: 1.4, back: 0.8, m: 1.5, kb: 1.6, fx: e => { arc(e, 1.6, GC, { a0: -0.3, a1: 2.6, sq: 0.25, cy: 0.18, life: 14 }); dust(e.x, e.y, 6); dust(e.x - e.face * K(e.y), e.y, 4); } }] }); },
    react(e) { if (H.act && !e.ka && front(e, 1.7) && Math.random() < 0.5) { guardThen(e, 360, e => { faceHero(e); play(e, 'counter', { mv: [[100, 300, 0.35]], hits: [{ r: 1.7, m: 1.7, kb: 2, fx: e => { arc(e, 1.6, GC, { a0: 1.4, a1: -1.2 }); G.hitstop = 4; } }] }); }); return true; } return false; } };

  /* ---------- 伊東一刀齋：一刀流 ---------- */
  M.ittosai = {
    spd: 2.5, keep: 1.8,
    line: ['還有！', '別停！', '哈！痛快！'],
    think(e) { const d = near(e) / K(e.y);
      if (d > 2.6) return Math.random() < 0.45 ? this.rush(e) : dashIn(e, () => this.combo(e, 0), 1.1);
      const r = Math.random(); if (r < 0.6) return this.combo(e, 0); if (r < 0.8) return this.rush(e); return sideStep(e, () => this.combo(e, 0)); },
    chain(e, i) { if (Math.random() < 0.4) { const r = Math.random(); return r < 0.5 ? this.rush(e) : this.kiri(e); } return i < 2 ? null : (Math.random() < 0.5 ? sideStep(e) : null); },
    combo(e, i) { faceHero(e); const L = [['atk1', 1.3, [-1.6, 0.9], 0.9], ['atk2', 1.3, [1.2, -1.0], 0.95], ['atk3', 1.2, [-1.8, 1.4], 1.2]], c = L[i];
      play(e, c[0], { ak: c[1], mv: [[40, 300, 0.5, (H.y - e.y) * 0.3]], hits: [{ r: 1.65, m: c[3], kb: i === 2 ? 2 : 0.5, fx: e => { arc(e, 1.45 + i * 0.12, RC, { a0: c[2][0], a1: c[2][1], sq: i === 2 ? 0.4 : 0.5 }); if (i === 2) SC.shake = 3; } }],
        cut: i < 2 ? 380 : 700, end: e => i < 2 ? (Math.random() < 0.4 ? this.chain(e, i) : this.combo(e, i + 1)) : this.chain(e, i) }); },
    rush(e) { faceHero(e); const tl = Math.round(380 / TK / (e.sp || 1)); lane(e, 4.0, 0.9, tl); bubble(e, '一刀流，只有一招。');
      play(e, 'idle', { ms: 380, cut: 380, armor: 1, end: e => { const x0 = e.x;
        play(e, 'line_rush', { armor: 1, mv: [[200, 1100, 3.6, 0, 1]], hits: [0, 1, 2, 3].map(i => ({ r: 1.4, back: 0.5, m: i < 3 ? 0.7 : 1.4, kb: i < 3 ? 0.3 : 3,
          fx: e => { curE = e; if (!V(e, 'kiri', { i })) slashMark(e.x + e.face * K(e.y) * 0.5, e.y, i % 2 ? -0.6 : 0.6, 1.4, 0, '255,170,150'); if (i === 3) { ring(e.x + e.face * K(e.y) * 0.7, e.y, 0.2, 2.0, '255,190,160', 22, 4); SC.shake = 5; G.hitstop = 4; } } })) }); } }); },
    kiri(e) { faceHero(e); play(e, 'kiriotoshi', { armor: 1, ak: 1.3, mv: [[120, 380, 0.55]], hits: [{ r: 1.85, m: 1.8, kb: 2.5, brk: 1, fx: e => { const x = e.x + e.face * K(e.y) * 0.75; curE = e; if (!V(e, 'kiriEnd')) { beam(x, e.y - K(e.y) * 1.25, x, e.y, 5, '255,170,150', 16); crack(x, e.y, 1.3); } SC.shake = 6; G.hitstop = 5; } }] }); },
    react(e) { if (H.act && !e.ka && front(e, 2.2) && G.t > (e.kiriCd || 0) && Math.random() < 0.45) { e.kiriCd = G.t + 240; bubble(e, '切落！'); this.kiri(e); return true; }
      if (H.act && !e.ka && front(e, 1.6) && Math.random() < 0.25) { guardThen(e, 300, e => { faceHero(e); play(e, 'counter', { ak: 1.2, hits: [{ r: 1.7, m: 1.5, kb: 2, fx: e => arc(e, 1.6, RC, { a0: 1.4, a1: -1.2 }) }] }); }); return true; } return false; } };

  /* ======================= r3.749.0：步伐（間合、突進、閃避）、擊昏技、震波——劍豪與道場五人共用 =======================
   * 閃避：主角出招的前幾格、在 2.4 身高內 → 依難度機率側閃／後閃／繞背（閃身中不受傷），部分人閃完立刻反擊；冷卻 1.5～2.5 秒。
   * 突進：主角收招後 0.3 秒內、或距離比間合遠 1.2 身高以上 → 帶殘影衝到面前，馬上出招。間合：平時小碎步前後進退。
   * 擊昏技：起手刀尖閃光＋預警圈 0.5 秒 → 命中暈眩（被擊昏後 3 秒內不會再被擊昏；暈眩中劍豪最多追打一下且傷害有上限）。
   * 震波：2.5 秒內挨 7 下、主角貼身 → 起手 0.3 秒＋預警圈 → 原地震開（小傷）；冷卻 6 秒。 */
  const ST = { hayashizaki: ['back', 0.5, 'sword', 'iai_draw', 1.0], bokuden: ['guard', 0.3, 'base', 'wait_cut', 1.2], ittosai: ['side', 0.4, 'base', 'kiriotoshi', 0.8], togo: ['back', 0.2, 'power', 'unpyo', 1.2],
    sekishusai: ['side', 0.4, 'base', 'muto', 1.5], kojiro: ['back', 0.3, 'sword', 'tsubame', 0.8], musashi: ['side', 0.6, 'twin', 'nito_x', 1.0], nobutsuna: ['behind', 0.6, 'sword', 'marobashi', 1.0],
    seijuro: ['side', 0.5, 'base', 'kyo_slash', 1.0], denshichiro: ['back', 0.3, 'power', 'iron_smash', 1.5], zenki: ['side', 0.5, 'power', 'grab', 1.0], tokaku: ['back', 0.5, 'base', 'high_guard_cut', 1.0], baiken: ['side', 0.4, 'twin', 'chain_throw', 1.2],
    dj_gensai: ['side', 0.5, 'base', 'counter', 1.0, 0.4], dj_onizuka: ['back', 0.2, 'power', 'skill', 1.0, 0.2], dj_katada: ['side', 0.3, 'base', 'skill', 0.8, 0.25], dj_chizuru: ['side', 0.4, 'base', 'skill', 0.8, 0.3], dj_shinpachi: ['back', 0.3, 'base', 'atk3', 0.8, 0.3] };
  const DCH = [0, 0.2, 0.3, 0.45, 0.55];
  const FW = { hAct: 0, hEnd: -99, stunBy: null, stunHits: 0 };
  const styleOf = e => ST[e.kid || e.type] || ST.dj_katada;
  const fwOn = e => e && e.st !== 'dead' && (M[e.kid] || (e._dj && ST[e.type]));
  const hasAn = (e, n) => { const u = unit(e); return !!(u && u.act && u.act[n]); };
  const anOr = (e, ...L) => L.find(n => hasAn(e, n)) || 'idle';
  function fwPlay(e, an, dur, o) { o = o || {}; e.fwA = { an, t0: G.t, dur, mv: o.mv || [], ev: (o.ev || []).map(v => Object.assign({ done: 0 }, v)), last: 0, then: o.then, gh: o.gh }; e._an = { n: an, t0: G.t, u: G.t + 99999 }; e.st = 'walk'; }
  function fwRun(e) { const a = e.fwA; if (!a) return false; const el = (G.t - a.t0) * TK;
    for (const m of a.mv) { const s0 = Math.max(m[0], a.last), s1 = Math.min(m[1], el); if (s1 <= s0) continue; const k = (s1 - s0) / (m[1] - m[0]), nx = e.x + m[2] * k, ny = e.y + (m[3] || 0) * k; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } else if (SC.walkable(nx, e.y)) e.x = nx; }
    if (a.gh && G.t % 2 === 0) ghost(e, 12);
    for (const v of a.ev) if (!v.done && el >= v.ms) { v.done = 1; try { v.fn(e); } catch (x) { console.warn('kgfw', x); } }
    a.last = el; if (!e._an || e._an.n !== a.an) e._an = { n: a.an, t0: a.t0, u: G.t + 99999 };
    if (el >= a.dur) { e.fwA = null; e._an = null; if (a.then) a.then(e); return false; } return true; }
  const diffOf = e => e._dj ? (styleOf(e)[5] || 0.25) : DCH[(KD.on && KD.on.o && KD.on.o.di) || 1];
  function dodge(e) { const sty = styleOf(e), k = K(e.y), f = sgn(H.x - e.x); e.face = f; e._ivT = G.t + 22; e.dodgeCd = G.t + Math.round(rnd(90, 150));
    if (sty[0] === 'guard' && M[e.kid]) return guardThen(e, 360, e2 => { e2.cd = 0; });
    if (sty[0] === 'behind') { const tx = H.x + f * k * 0.9; ghost(e, 16); if (SC.walkable(tx, H.y)) { e.x = tx; e.y = H.y + 4; } e.face = -f; dust(e.x, e.y); fwPlay(e, anOr(e, 'dash', 'walk'), 260, { gh: 1, then: e2 => { if (Math.random() < sty[1]) e2.cd = 0; } }); return; }
    const side = sty[0] === 'side', dy = side ? (Math.random() < 0.5 ? -1 : 1) * k * 0.55 : 0, dx = side ? -f * k * 0.4 : -f * k * 1.5;
    dust(e.x, e.y); fwPlay(e, anOr(e, side ? 'dash' : 'retreat', 'dash', 'walk'), 300, { mv: [[0, 260, dx, dy]], gh: 1, then: e2 => { if (Math.random() < sty[1]) { if (M[e2.kid]) e2.cd = 0; else stunStrike(e2); } } }); }
  function fwDash(e2, then) { const k = K(e2.y), f = sgn(H.x - e2.x), d = Math.max(0, Math.hypot(H.x - e2.x, H.y - e2.y) - k * 1.1); e2.face = f; e2.dashCd = G.t + Math.round(rnd(150, 240)); dust(e2.x, e2.y);
    fwPlay(e2, anOr(e2, 'dash', 'walk'), 300, { mv: [[0, 260, f * Math.min(d, k * 4.5), (H.y - e2.y) * 0.85]], gh: 1, then }); }
  /* 擊昏技 */
  function stunStrike(e) { const sty = styleOf(e), k = K(e.y), an = anOr(e, sty[3], 'atk3'), u = unit(e), rec = u && u.act[an], tot = rec ? Math.min(1100, totMs(rec)) : 700, hitAt = Math.max(420, Math.min(tot - 120, 520)), cx = e.x + sgn(H.x - e.x) * k * 0.8;
    e.face = sgn(H.x - e.x); e.stunCd = G.t + Math.round(rnd(420, 600)); const uu = U2(); if (uu && uu.circ) uu.circ(e, cx, e.y, k * 1.1, Math.round(hitAt / TK));
    if (!V(e, 'cue', { x: e.x + e.face * k * 0.45, y: e.y - k * 0.75 }) && AF()) AF().play('b_yoshitsune', 'fx_yoshitsune_sheath_flash', { x: e.x + e.face * k * 0.45, y: e.y - k * 0.75, size: k * 1.1, add: 1, tint: palOf(e)[1], tpf: 3 });
    fwPlay(e, an, tot, { mv: [[hitAt - 200, hitAt, e.face * k * 0.4, 0]], ev: [{ ms: hitAt, fn: e2 => { curE = e2; arc(e2, 1.9, null, { big: 1 }); SC.shake = Math.max(SC.shake || 0, 4);
      if (Math.hypot(H.x - cx, (H.y - e2.y) * 1.5) < k * 1.15 && G.hurtHero(Math.round(e2.atk * 1.1), e2.x) && G.t >= (FW.imm || 0)) { const n = Math.round(sty[4] * 60); H._stn = Math.max(H._stn || 0, n); FW.imm = G.t + n + 180; FW.stunBy = e2; FW.stunHits = 0; FW.stunEnd = G.t + n; G.hitstop = Math.max(G.hitstop || 0, 6); } } }], then: e2 => { if (M[e2.kid]) e2.cd = 0; } }); }
  /* 震波 */
  const PUSH = { sword: ['stomp_wave', 1], power: ['stone_crack', 0], twin: ['stomp_wave', 2], base: ['stomp_wave', 0] };
  function push(e) { const sty = styleOf(e), k = K(e.y), P = PUSH[sty[2]] || PUSH.base; e.pushCd = G.t + 360; e.hits = []; e.ka = null; e.face = sgn(H.x - e.x); e._ivT = G.t + 12;
    const uu = U2(); if (uu && uu.circ) uu.circ(e, e.x, e.y, k * 1.8, 18); curE = e; dust(e.x, e.y);
    fwPlay(e, anOr(e, 'guard', 'idle'), 560, { ev: [{ ms: 300, fn: e2 => { curE = e2; const nw = V(e2, 'push', { k: sty[2] === 'power' ? 2 : 0 }); if (!nw) EL(P[0], e2.x, e2.y, {}, 50); SC.shake = Math.max(SC.shake || 0, 6);
      if (!nw && sty[2] === 'power') { crack(e2.x, e2.y, 1.4); if (VX() && VX().debris2) VX().debris2({ x: e2.x, y: e2.y, n: 8, spd: 1.2, up: 1.6 }); }
      if (!nw && P[1] && G.SLASHFX && G.SLASHFX.foe) { const [el] = palOf(e2); G.SLASHFX.foe(e2.x, e2.y, 1, { el, k: 1.5, heavy: 1 }); G.SLASHFX.foe(e2.x, e2.y, -1, { el, k: 1.5, heavy: P[1] === 2 ? 1 : 0, idx: 1 }); }
      if (Math.hypot(H.x - e2.x, (H.y - e2.y) * 1.5) < k * 1.8) { G.hurtHero(Math.round(e2.atk * 0.3), e2.x); if (G.knockHero) G.knockHero(e2.x, e2.y, 3.2); } } }] }); }
  /* 每格：回傳 true＝這一格由步伐接管 */
  function fwStep(e, D) { curE = e; if (!D && G.t % 30 === 0) V(e); if (e.fwA) return fwRun(e); if (H.hp <= 0 || e.kDown || e.stagT > 0 || e.guardT > 0) return false;
    const k = K(e.y), d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), busy = !!e.ka || e.st === 'atk' || !!e.mv;
    const L = e.hits || []; while (L.length && G.t - L[0] > 150) L.shift();
    if (L.length >= 7 && d < k * 1.6 && G.t >= (e.pushCd || 0) && (!busy || (e.ka && (G.t - e.ka.t0) * TK < e.ka.tot * 0.3))) { push(e); return true; }
    if (busy) return false;
    const ha = H.act, atk = ha && (ha.kind === 'atk' || ha.kind === 'skill' || ha.kind === 'ult');
    if (atk && (H.t || 0) <= 6 && d < k * 2.4 && G.t >= (e.dodgeCd || 0) && Math.random() < diffOf(e)) { dodge(e); return true; }
    if (G.t - FW.hEnd < 18 && d < k * 3.2 && d > k * 1.3 && G.t >= (e.dashCd || 0) && Math.random() < 0.5) { fwDash(e, e2 => { if (M[e2.kid]) e2.cd = 0; }); return true; }
    if (D && d > (D.keep + 1.2) * k && G.t >= (e.dashCd || 0)) { fwDash(e, e2 => { e2.cd = 0; }); return true; }
    if (d < k * 1.5 && G.t >= (e.stunCd || (e.stunCd = G.t + 240)) && Math.random() < 0.02) { stunStrike(e); return true; }
    if (D && G.t >= (e.stepT || 0)) { e.stepT = G.t + Math.round(rnd(40, 75)); const f = sgn(H.x - e.x), keep = D.keep * k, dir = d > keep ? 1 : -1; e.face = f;
      fwPlay(e, anOr(e, 'walk'), 220, { mv: [[0, 200, f * dir * k * rnd(0.35, 0.6), rnd(-0.15, 0.15) * k]] }); return true; }
    return false; }
  KD.FW = { step: fwStep, push, stunStrike, dodge, ST, PAL };
  /* 主角狀態：收招時間；暈眩頭上圖示；暈眩中最多被追打一下 */
  (function hkF() { if (!G.STORY || !G.STORY.step || !G.drawFx || !G.hurtHero || !G.damageOni) return setTimeout(hkF, 120);
    const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); const ha = H.act, atk = !!(ha && (ha.kind === 'atk' || ha.kind === 'skill' || ha.kind === 'ult')); if (FW.hAct && !atk) FW.hEnd = G.t; FW.hAct = atk; };
    const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); try { if (H._stn > 0 && FW.stunEnd > G.t && AF()) AF().fr('x2_st', 'stun', (G.t >> 2) % 8, H.x, H.y - K(H.y) * 1.12, { size: K(H.y) * 0.75, add: 1 }); } catch (x) {} return r; };
    const hh0 = G.hurtHero; G.hurtHero = function (atk, sx) { if (H._stn > 0 && FW.stunEnd > G.t && FW.stunBy) { if (FW.stunHits >= 1) return false; FW.stunHits++; atk = Math.min(atk, (FW.stunBy.atk || atk) * 1.2); arguments[0] = atk; } return hh0.apply(this, arguments); };
    const dm0 = G.damageOni; G.damageOni = function (e) { if (e && fwOn(e) && e.st !== 'dead') { (e.hits || (e.hits = [])).push(G.t); } return dm0.apply(this, arguments); };
    /* 道場五人（一般敵人 AI）：每格先給步伐 */
    const os0 = G.oniStep; G.oniStep = function (e) { if (e && e._dj && ST[e.type] && e.st !== 'dead' && !(e.delay > 0) && !e._djHide) { try { if (fwStep(e, null)) return; } catch (x) { console.warn('djfw', x); } } return os0.apply(this, arguments); }; })();

  /* ---------- 共通思考 ---------- */
  function kStep(e) { const D = M[e.kid]; if (!D) return; curE = e; if (e.t % 30 === 0) V(e); e.t++; if (D.tick) D.tick(e); if (e.flash > 0) e.flash--; if (e.kb) { const nx = e.x + e.kb * 0.25; if (SC.walkable(nx, e.y)) e.x = nx; e.kb *= 0.7; if (Math.abs(e.kb) < 0.2) e.kb = 0; }
    if (e.kDown) { if (e.st !== 'dead') { e.st = 'walk'; e._an = { n: 'kneel', t0: e.kDown, u: G.t + 99999 }; } return; }
    e.hurry = e.hp < e.hpMax * 0.5 ? (D.lowSpd || (e.kid === 'ittosai' ? 1.15 : 1)) : 1;
    if (e.stagT > 0) { e.stagT--; if (!e.stagT) e._an = null; return; }
    if (e.guardT > 0) { e.guardT--; faceHero(e); if (!e.guardT) { e.ka = null; e._an = null; const f = e.gThen; e.gThen = null; if (f) f(e); } return; }
    if (fwStep(e, D)) return;   /* r3.749.0：步伐、閃避、突進、擊昏、震波 */
    if (D.waitStep) D.waitStep(e); if (D.pathCheck) D.pathCheck(e);
    if (e.ka) { runAct(e); return; }
    if (e.cd > 0) e.cd--;
    if (D.react && G.t > (e.reactCd || 0) && H.act) { e.reactCd = G.t + 50; if (D.react(e)) return; }
    const d = near(e), keep = D.keep * K(e.y);
    if (e.cd <= 0) { e.cnt = (e.cnt || 0) + 1; e.cd = Math.round(rnd(28, 55) / (e.sp || 1)); D.think(e); if (!e.ka) e.cd = 10; return; }
    faceHero(e); const ang = Math.atan2(e.y - H.y, e.x - H.x) + (e.orb || (e.orb = Math.random() < 0.5 ? 0.012 : -0.012)) * 8;
    const tx = H.x + Math.cos(ang) * keep, ty = H.y + Math.max(-0.45, Math.min(0.45, Math.sin(ang) * 0.4)) * K(H.y);   /* 上下別離主角太遠（手機畫面會被按鍵擋住） */ if (Math.abs(d - keep) > 12 || Math.random() < 0.3) walkTo(e, tx, ty, D.spd); else { e._an = null; e.st = 'walk'; } }

  /* oniStep：劍豪全部自己控制 */
  /* 別的模組有的用輪詢晚一點才包 oniStep／damageOni（例：139 怪物 AI），會把劍豪接走；開打前確認自己在最外層 */
  let OS = null, OD = null;
  function outer() { if (G.oniStep && G.oniStep !== OS) { const o0 = G.oniStep; OS = function (e) { if (e && e.kid && M[e.kid] && e.st !== 'dead') { if (e.delay > 0) { e.delay--; return; } return kStep(e); } return o0.apply(this, arguments); }; G.oniStep = OS; }
    if (G.damageOni && G.damageOni !== OD) { OD = mkDmg(G.damageOni); G.damageOni = OD; } }
  setTimeout(outer, 3000);
  /* 受傷：霸體、架擋、待勢、踉蹌、跪地 */
  function mkDmg(d0) { return function (e) { if (!e || !e.kid || !M[e.kid]) return d0.apply(this, arguments);
    if (e.kDown || e.st === 'dead') return; const hp0 = e.hp, ka = e.ka, an = e._an, fr = sgn(H.x - e.x) === e.face;
    if (e.waitT && fr) { e.ka = null; spark(e.x + e.face * K(e.y) * 0.3, e.y, 14); const D = M[e.kid]; (D.onWait || M.bokuden.waitCut).call(D, e); return; }   /* 待勢類（卜傳待勢、石舟齋無刀取、信綱活人劍）被打中 */
    e.hp += e.hpMax * 2; const r = d0.apply(this, arguments); e.hp -= e.hpMax * 2; let dmg = hp0 - e.hp;
    if (e.guardT > 0 && fr) { const back = Math.round(dmg * 0.85); e.hp += back; dmg -= back; spark(e.x + e.face * K(e.y) * 0.3, e.y, 10); }
    e.st = 'walk'; e.ka = ka; e._an = an; e.kb *= 0.25;
    e.acc = (e.acc || 0) * Math.pow(0.985, G.t - (e.accT || G.t)) + dmg; e.accT = G.t;
    if (e.acc > (e.stg || e.hpMax * 0.1) && !(ka && ka.armor)) {   /* r3.744.0：踉蹌門檻＝約 1.5 秒的標準輸出（血量照契約變多後，原本 10% 血量會永遠打不出踉蹌） */ e.acc = 0; e.ka = null; e.waitT = 0; e.guardT = 0; e.stagT = 33; e._an = { n: 'hurt', t0: G.t, u: G.t + 34 }; }
    if (e.hp <= 0) { e.hp = 1; e.kDown = G.t; e.ka = null; e._an = { n: 'kneel', t0: G.t, u: G.t + 99999 }; G.slowT = Math.max(G.slowT || 0, 40); if (VX() && VX().flash) VX().flash(2); }
    if (KD.on && !KD.on.mid && e.hp < e.hpMax * 0.5) { KD.on.mid = 1; const L = M[e.kid].line; bubble(e, L[0]); }
    return r; }; }
  /* 主角不會死：剩 1 血＝輸 */
  (function hkT() { if (!G.GROW || !G.GROW.taken) return setTimeout(hkT, 80); const t0 = G.GROW.taken; G.GROW.taken = function () { let v = t0.apply(this, arguments); if (KD.on && H.hp - v < 1) { v = Math.max(0, H.hp - 1); KD.on.lost = 1; } return v; }; })();

  /* ---------- 開打／結束 ---------- */
  /* r3.744.0 劍豪數值改照頭目契約（284）：血量＝同等級標準主角打完章節頭目的秒數（180 秒）×1.5，並補回「等級 +30」帶來的減傷；
   *  攻擊＝章節頭目攻擊 × KATK（維持原本實測「一般斬一下約主角血量 13%」的手感，且隨等級成長；原本 100 級封頂、高等級只剩十幾秒就倒）。
   *  tier：'ch' 決鬥（故事、再戰、踢館的善鬼）；'mini' 合戰守家（一場出場三次，60 秒 ×1.5）。 */
  const KATK = 2.35;
  function spec(id, di, tier) { const d = G.RPG.d(), h = Math.max(1, (d.lv || 1) + (d.pk || 0)), lv = h + 30, D = DIFF[di || 1], B = G.BAL, t = tier || 'ch';
    if (!B || !B.bossHP) { const base = (70 + 30 * (Math.min(lv, 100) - 1)) * 3 * HPK * 1.5; return { lv, hp: Math.round(base * D.hp), atk: Math.round((10 + 4 * (lv - 1)) * ATKK * D.atk), sp: D.sp }; }
    const hp = B.bossHP(h, t, di || 1) * 1.5 * (1 - B.baseMit(lv)) / (1 - B.baseMit(h));
    return { lv, hp: Math.round(hp * D.hp), atk: Math.round(B.bossAtk(h, t, di || 1) * KATK * D.atk), sp: D.sp }; }
  KD.start = function (id, o) { o = o || {}; if (KD.on || KD.ld > performance.now()) return; KD.ld = performance.now() + 9000; outer(); V({ kid: id }); try { G.BESTIARY && G.BESTIARY.pSee(FILE[id] || 'kg_' + id); } catch (x) {}   /* r3.743.0：決鬥一開始就登錄人物圖鑑（敵方劍豪只用泡泡說話，不會經過對話框） */ const type = 'kg_' + id;
    Promise.all([G.QST.load([type]), G.MFX && G.MFX.wait && G.MFX.wait('kg:' + id)]).then(() => { KD.ld = 0; if (KD.on) return; const P = spec(id, o.di); G.DUEL.on = { solo: 1, map: SC.id, downs0: 1e9 }; try { G.PARTY.sync(); } catch (x) {}
      const k = K(H.y), q = (SC.snap && SC.snap(H.x + H.face * k * 3.2, H.y, 'open', 200)) || [H.x + H.face * k * 3.2, H.y];
      const e = G.spawnOni(q[0], q[1], 0, P.lv, type); if (!e) { G.DUEL.on = null; try { G.PARTY.sync(); } catch (x) {} return; }
      Object.assign(e, { kid: id, name: NAME[id], hp: P.hp, hpMax: P.hp, stg: P.hp / (270 * DIFF[o.di || 1].hp) * 1.5, atk: P.atk, lv: P.lv, def: G.LVS.def(P.lv), sp: P.sp, noDrop: 1, noExp: 1, _nobar: 1, cd: 50, face: sgn(H.x - q[0]) });
      if (e.r0) e.ratio = e.r0 = RAT[id];
      if (o.hpk) { e.hp = e.hpMax = Math.max(1, Math.round(P.hp * o.hpk)); }   /* r3.846.0：路上切磋一小段 */
      KD.on = { id, e, o, t: 0, hp0: H.hp }; H.hp = H.hpMax; G.UI.banner('劍豪　' + NAME[id], (o.di && o.di > 1 ? DIFF[o.di].n + '・' : '') + '單挑'); if (o.open) G.STORY.later(30, () => bubble(e, o.open)); }); };
  function finish(won) { const D0 = KD.on; if (!D0) return; KD.on = null; const e = D0.e; G.STORY.later(won ? 70 : 20, () => { const i = G.E.indexOf(e); if (i >= 0) G.E.splice(i, 1); G.DUEL.on = null; try { G.PARTY.sync(); } catch (x) {}
      H.hp = Math.max(H.hp, Math.round(H.hpMax * 0.5)); H.inv = 60; if (D0.o.spar) return D0.o.spar(won); if (won) { G.UI.banner('勝負', '蒼真　勝'); if (D0.o.onWin) D0.o.onWin(); if (KD.gear) KD.gear(D0.id, D0.o.di || 1); }   /* 337：專屬裝備掉落 */
      else G.DLG.start([nar('（膝蓋撐不住了。）'), say(SHORT[D0.id], '……再來？'), { choice: [{ label: '再來一次', then: [act(() => G.STORY.later(20, () => KD.start(D0.id, D0.o)))] }, { label: '先到這裡', then: [act(() => D0.o.onLose && D0.o.onLose())] }] }]); }); }
  (function hkS() { if (!G.step) return setTimeout(hkS, 80); const s0 = G.step; G.step = function () { const r = s0.apply(this, arguments); const D0 = KD.on; if (!D0 || G.mode !== 'play') return r; D0.t++;
    if (D0.bub && --D0.bub.life <= 0) D0.bub = null;
    if (!G.E.includes(D0.e) || SC.id !== G.DUEL.on?.map) { KD.on = null; G.DUEL.on = null; try { G.PARTY.sync(); } catch (x) {} return r; }
    if (D0.lost) { finish(false); return r; } if (D0.e.kDown && G.t - D0.e.kDown > 50) { finish(true); return r; }
    if (D0.t % 600 === 300 && !D0.bub) { const L = M[D0.id].line; bubble(D0.e, L[Math.floor(Math.random() * L.length)]); } return r; }; })();
  /* 上方血條＋對話泡泡 */
  (function hkU() { if (!G.UI || !G.UI.draw) return setTimeout(hkU, 80); const u0 = G.UI.draw; G.UI.draw = function () { const r = u0.apply(this, arguments); const D0 = KD.on; if (!D0 || G.mode !== 'play') return r;
    try { const e = D0.e, SU = G.SUMI, bb = G.UI.bossBar(), v = Math.max(0, e.hp / e.hpMax), y = bb.y;   /* 跟頭目同一種血條 */
      SU.card(bb.x + 10, y, bb.w - 20, { n: NAME[D0.id], r: Math.round(v * 100) + '%', mid: D0.o.di > 1 ? DIFF[D0.o.di].n : '', v }); SU.hold(y + SU.cardH() + 8);
      if (D0.bub) { const b = D0.bub, p = SC.overPt(e, K(e.y) * RAT[D0.id] * 1.15); SU.bub(Math.min(p.x, G.LW * 0.62), SU.bubY(p.y), b.t, { a: b.life / 20, z: 13, keep: 1, max: 260 * G.FS() }); } } catch (x) {} return r; }; })();

  /* ======================= 故事 ======================= */
  const NPCK = { hayashizaki: 'n_kg_hayashizaki', bokuden: 'n_kg_bokuden', ittosai: 'n_kg_ittosai' };
  const ppl = [];
  function npc(id, dx, dy, face) { const k = K(H.y), x = H.x + H.face * k * dx, y = H.y + (dy || 0) * k, q = (SC.snap && SC.snap(x, y, 'open', 200)) || [x, y];
    return G.AMB.add(NPCK[id], q[0], q[1], { name: NAME[id], hold: 1 }).then(n => { if (n) { n.face = face || -H.face; ppl.push(n); } return n; }).catch(() => null); }
  function clearNpc() { for (const n of ppl.splice(0)) try { G.AMB.remove(n); } catch (x) {} }
  /* 清敵：waves＝[[types, n], …]；帶夥伴 */
  function waves(W, done, tag) { let i = 0; const next = () => { if (i >= W.length) return done(); const [types, n] = W[i++];
      G.QST.load(types).then(() => { const k = K(H.y), list = []; for (let j = 0; j < n; j++) { const a = j / n * 6.283, e = G.spawnOni(H.x + H.face * k * 2.5 + Math.cos(a) * 130, H.y + Math.sin(a) * 50, 20 + j * 12, Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) - 1), types[j % types.length]); if (e) { e.kgS = tag; list.push(e); } }
        const wait = () => { if (list.some(e => G.E.includes(e) && e.st !== 'dead' && e.hp > 0)) return G.STORY.later(20, wait); G.STORY.later(30, next); }; G.STORY.later(40, wait); }, next); };
    next(); }
  const dlg = (L, then) => G.DLG.start(L, then);
  /* 學會心得：畫面上方的橫幅，不再用旁白 */
  const LEARN = (n, who) => ({ do: () => G.STORY.later(20, () => G.UI.banner('學會心得・' + n, '可以在道場再和' + who + '比試')) }); G.KG_LEARN = LEARN;
  /* 夥伴感想（出戰中的兩位） */
  const PT = {
    hayashizaki: { 白丸: '報完仇的人，常常不知道接下來要幹嘛。他還好，有刀可以練。', 葛葉: '十年……要是我，大概早就放棄了。', 茨木: '仇人死了，心裡空空的。……這種事，我知道。', 颯: '他拔刀的時候，風都停了。', 汐音: '他最後笑了一下。很小很小，可是有笑。', 賴光: '好刀。也是好人。', 役小角: '前鬼說他想學拔刀。後鬼說你先學會拿刀吧。', 建御雷: '快。比雷還快的，不多。' },
    bokuden: { 白丸: '那個老頭子，很狡猾。我喜歡。', 葛葉: '把人丟在沙洲上……這招狐族也會用耶。', 茨木: '不打就贏，這種贏法我學不來。', 颯: '他站著不動的時候，比動起來還可怕。', 汐音: '那個浪人，後來有人去接他嗎？……有吧？', 賴光: '知道何時不戰，才是真正的兵法。', 役小角: '他走路的樣子，跟修驗的老前輩一樣。腳很穩。', 建御雷: '贏了，卻沒有傷到任何人。……這很難。' },
    ittosai: { 白丸: '搶來的刀，用起來不會順手的。', 葛葉: '師兄弟打成這樣……好難過。', 茨木: '那個善鬼，我記住他的臉了。', 颯: '典膳最後那一聲「是」，聲音在抖。', 汐音: '一刀齋爺爺明明很生氣，可是他沒有罵人。', 賴光: '流派傳的是心，不是刀。', 役小角: '師父被徒弟背叛……嗯，前鬼你不准學。', 建御雷: '刀可以搶，劍不能。' } };
  function partyLines(id) { const out = []; try { const P = G.PARTY, sl = (P && P.slots ? P.slots() : []) || []; for (const pid of sl) { if (!pid) continue; const def = (P.DEF && P.DEF[pid]) || {}, nm = def.name || def.n || '', key = Object.keys(PT[id]).find(k => nm.indexOf(k) >= 0); if (key) out.push(say(nm, PT[id][key])); } } catch (x) {} return out; }
  function won(id) { const s = ks(id); s.won = 1; s.sc = 99; const o = st(); o.kg = o.kg || {}; if (KGID[id]) o.kg[KGID[id]] = 1; DJ.win(id, 1); G.SAVE.markDirty(); }

  const road = id => !!ks(id).road;   /* r3.844.0：先在路上跟他一起救過變異的人（338 G.KENGO.ROAD） */
  const STORY = {
    hayashizaki: { ch: 2, rank: 1, by: '鬼塚', rumor: '聽說南邊海邊那頭，有個劍士一直在問人「有沒有看到一個左手有疤的浪人」。', maps: ['W_R02_02', 'W_R02_04'],
      scene: [
        (done) => npc('hayashizaki', 2.4, 0).then(() => dlg([nar('（海邊，一個瘦長的劍士抓著浪人的領子。）'), say('林崎甚助', '左手有疤，四十多歲，叫坂上主膳。看過沒有？'), say('浪人', '沒、沒有！放開我！'),
          蒼('你在找人？'), say('林崎甚助', '找仇人。他殺了我爹。我找了十年。'), say('林崎甚助', road('hayashizaki') ? '……又是你們。那個足輕，手好了沒有？……那就好。我繼續找人了。' : '……你們看起來不像他的人。抱歉，打擾了。')], () => { clearNpc(); done(); })),
        (done) => npc('hayashizaki', 1.8, 0.2).then(() => dlg([say('林崎甚助', '問到了。他躲在水閘木橋這一帶，替走私的人當保鏢。'), say('林崎甚助', '他身邊人很多，我一個人進去，可能出不來。'), say('林崎甚助', '……幫我把路清出來就好。他，我自己來。')],
          () => waves([[['nobushi', 'bushi'], 4], [['nobushi', 'yaribushi'], 5]], () => G.QST.load(['nobushi']).then(() => { const k = K(H.y), sz = G.spawnOni(H.x + H.face * k * 3.6, H.y, 0, G.RPG.d().lv || 1, 'nobushi'); if (sz) { sz.name = '坂上主膳'; sz.kgS = 'actor'; sz.hp = sz.hpMax = 1e9; sz.st = 'walk'; sz.cd = 9999; }
            dlg([say('坂上主膳', '林崎家的小鬼？長這麼大了啊。'), say('林崎甚助', '十年了。我每天都在練同一件事。'), say('坂上主膳', '練什麼？'), say('林崎甚助', '拔刀。'),
              act(() => { const n = ppl[0]; if (n && sz) { beam(n.x, n.y - K(n.y) * 0.55, sz.x + sgn(sz.x - n.x) * K(n.y), sz.y - K(sz.y) * 0.55, 5, '190,220,255', 22); n.x = sz.x + sgn(sz.x - n.x) * K(n.y) * 0.9; if (VX() && VX().flash) VX().flash(2); G.slowT = 30; SC.shake = 6; sz.hp = 0; sz.st = 'dead'; sz.t = 0; } }),
              nar('（一瞬間。主膳的刀還沒出鞘，人已經倒下。）'), say('林崎甚助', '（收刀，站了很久）……結束了。'), say('林崎甚助', '我以為報了仇，心裡會輕鬆一點。'), say('林崎甚助', '結果什麼都沒有。只剩這把刀。'),
              say('林崎甚助', '你的刀很快。陪我打一場吧。我想知道，這十年練出來的東西，除了殺他，還能做什麼。')], () => { clearNpc(); done(); }); }), 'w')))],
      duel: { open: '我只出一刀。你接住，就算你贏。', post: [say('林崎甚助', '被接住了。……原來還有人接得住。'), say('林崎甚助', '謝謝你。我想，我會開一間道場。教人拔刀，不教人報仇。'), LEARN('居合', '林崎甚助')] } },
    bokuden: { ch: 3, rank: 1, by: '新八', rumor: '聽漁夫說，有個光頭老爺爺坐渡船，結果把要找他打架的浪人丟在河中間的沙洲上！', maps: ['T_kawagishi', 'W_R03_01'],
      scene: [
        (done) => npc('bokuden', 2.2, 0).then(() => dlg([nar('（渡船上，一個年輕浪人對著光頭老人大吼。）'), say('浪人', '你就是塚原卜傳？在這裡跟我比一場！'), say('塚原卜傳', '船上這麼窄，打起來會翻船。……前面有個沙洲，我們上去比吧。'), say('浪人', '好！'),
          nar('（浪人跳上沙洲。卜傳用船槳一撐，船離開了沙洲。）'), say('浪人', '喂！喂——！'), say('塚原卜傳', '這就叫「無手勝流」。不用出手，也能贏。'), say('塚原卜傳', road('bokuden') ? '（看見蒼真）喔，是你。你笑什麼？覺得我狡猾？' : '（看見蒼真）年輕人，你笑什麼？覺得我狡猾？'), 蒼('覺得很聰明。'), say('塚原卜傳', '哈哈哈！會說話。')], () => { clearNpc(); done(); })),
        (done) => npc('bokuden', -1.4, 0.3, H.face).then(() => dlg([nar('（一群狐火包圍了等船的人。）'), say('塚原卜傳', '年輕人，你來得剛好。我老了，跑不動。'), 蒼('你不拔刀？'), say('塚原卜傳', '我在看。你先打，我看你怎麼打。')],
          () => waves([[['kitsunebi', 'yokyubi'], 4], [['kitsunebi_ao', 'yokyubi'], 4], [['yokyubi'], 4]], () => dlg([say('塚原卜傳', '嗯。你出手太早了。'), say('塚原卜傳', '每一次，你都比對方先動。這樣很容易被騙。')], () => { clearNpc(); done(); }), 'w')))],
      duel: { open: '這次，我不先動。你什麼時候出手，我就什麼時候出手。', post: [say('塚原卜傳', '好。你剛才等了。'), say('塚原卜傳', '我打了一輩子，真刀比試加上上戰場，幾十次，一次都沒輸。你知道為什麼嗎？'), say('塚原卜傳', '因為我只打會贏的。不會贏的，就把他留在沙洲上。'), LEARN('一之太刀', '塚原卜傳')] } },
    ittosai: { ch: 4, rank: 2, by: '堅田', rumor: '一刀流的伊東一刀齋，好像帶著兩個徒弟往雷原去了。', maps: ['W_R04_05', 'W_R04_04'],
      scene: [
        (done) => npc('ittosai', 2.4, 0).then(() => dlg([nar('（雷原上，一個披頭散髮的劍士坐在石頭上，前面站著兩個年輕人：一個高大粗壯，一個清瘦安靜。）'), say('伊東一刀齋', '我老了。一刀流只能傳給一個人。'),
          say('伊東一刀齋', '明天中午，你們兩個在這裡比一場。贏的人，拿這把瓶割刀。'), say('小野善鬼', '師父，這還用比嗎？我跟您最久。'), say('神子上典膳', '……弟子明白。'), say('伊東一刀齋', road('ittosai') ? '（看見蒼真）喔！是你小子！剛好。明天你來當見證。' : '（看見蒼真）外人？剛好。明天你來當見證。')], () => { clearNpc(); done(); })),
        (done) => dlg(ks('ittosai').n2 ? [nar('（浪人們又在半路埋伏了。這次，先把他們攔下來。）')] : [{ do: () => { ks('ittosai').n2 = 1; G.SAVE.markDirty(); } }, nar('（夜裡，善鬼和幾個浪人在說話。）'), say('小野善鬼', '明天典膳出來的時候，你們在半路攔他。打斷手就好。'), say('浪人', '錢呢？'), say('小野善鬼', '刀拿到手，要多少有多少。'),
          { choice: [{ label: '告訴典膳', then: [say('神子上典膳', '……我知道善鬼師兄會這樣做。'), say('神子上典膳', '可是我不想用告狀的方式贏。我照原本的路走。你……能在旁邊看著就好。')] }, { label: '直接去攔浪人', then: [] }] }],
          () => waves([[['nobushi', 'bushi'], 4], [['nobushi', 'yaribushi', 'bushi'], 5]], () => npc('ittosai', 2.6, -0.3).then(() => dlg([nar('（隔天中午。善鬼對典膳。打到一半，善鬼趁亂搶走插在地上的瓶割刀。）'), say('小野善鬼', '什麼繼承！刀在誰手上，誰就是一刀流！'),
            nar('（善鬼砍倒兩個浪人開路，逃進雷雨裡。）'), say('神子上典膳', '師父！'), say('伊東一刀齋', '……不用追。'), say('伊東一刀齋', '刀被拿走了，流派還在。典膳，從今天起，一刀流是你的。'), say('神子上典膳', '……是。'),
            say('伊東一刀齋', '（轉向蒼真）今天讓你看了難看的東西。補償你，跟我打一場吧。')], () => { clearNpc(); done(); })), 'w'))],
      duel: { open: '一刀流，只有一招。一刀。但是這一刀，可以一直接下去。', post: [say('伊東一刀齋', '哈！痛快！'), say('伊東一刀齋', '善鬼那傢伙……以後會去找你們麻煩。他的刀不差，就是心歪了。'), LEARN('一刀', '伊東一刀齋')] } } };
  KD.STORY = STORY;
  /* 給 338（後五位劍豪）用 */
  Object.assign(KD, { M, PT, RAT, NAME, SHORT, KGID, NPCK, FILE, regFoe, spec, outer, U: { play, runAct, faceHero, walkTo, dashIn, sideStep, backStep, guardThen, arc, beam, ring, lane, ghost, spark, dust, crack, iaiLine, slashMark, V, setE: e => { curE = e; }, bubble, front, hurt, near, K, S, rnd, sgn, fx, npc, clearNpc, waves, dlg, say, nar, 蒼, act, ppl, unit, hitMs, totMs, TK } });

  /* 傳聞：回道場時（一次一則） */
  const chDone = c => { try { return G.HUB.done ? G.HUB.done(c) : (G.HUB.cur() > c); } catch (x) { return false; } };
  const ready = id => { const S0 = STORY[id], o = st(); return o.on && o.r >= S0.rank && chDone(S0.ch) && (!S0.need || S0.need()); };   /* need：例 武藏要先打贏小次郎 */
  G.QST && G.QST.extra && G.QST.extra.push(() => Object.keys(STORY).filter(id => { const s = ks(id); return s.ru && !s.won; }).map(id => { const S0 = STORY[id], s = ks(id), m = S0.maps[Math.min(s.sc || 0, S0.maps.length - 1)];   /* r3.743.0：聽到的劍豪傳聞列進任務頁 */
    return { kind: '劍豪傳聞', title: NAME[id], text: '去「' + ((G.D.scenes[m] || {}).name || '') + '」找他', map: m }; }));
  function rumor() { if (SC.id !== 'T_dojo') return; for (const id in STORY) { const s = ks(id); if (s.ru || !ready(id)) continue; s.ru = 1; G.SAVE.markDirty(); const S0 = STORY[id];
      return G.STORY.later(60, () => { if (!G.DLG.active() && !(G.DOJO && G.DOJO.LS && G.DOJO.LS.on)) dlg([say(S0.by, S0.rumor)].concat(id === 'bokuden' && (st().strg || {}).bokuden ? [say('新八', '……該不會就是那天來看棋的老爺爺吧？')] : [], road(id) ? [蒼('……這個人，我好像見過。')] : []), () => G.UI.banner(NAME[id], '在「' + ((G.D.scenes[S0.maps[0]] || {}).name || '') + '」')); else { s.ru = 0; } }); } }
  /* 遭遇：聽到傳聞後，到了地方就一定遇得到（r3.842.0；原本每次只有 20%） */
  function busy() { const E = G.EV, w = G.SAVE.data.wb2, c = E && E.cur; return (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || KD.on || G.DLG.active() || (G.DOJO && ((G.DOJO.LS && G.DOJO.LS.on) || (G.DOJO.DUEL && G.DOJO.DUEL.on))) || (G.QST && G.QST.mapBusy ? G.QST.mapBusy(SC.id) : G.QST.L.some(q => q.main && G.QST.active(q.id) && G.QST.cur(q.id) && G.QST.cur(q.id).map === SC.id))
      || !!(c && !c.done) || !!(w && !w.done && w.until > Date.now() && w.map === SC.id); }   /* r3.767.0：主線以外的任務、世界事件、世界頭目在這張圖時也不出 */
  function encounter() { for (const id in STORY) { const S0 = STORY[id], s = ks(id); if (!s.ru || s.won) continue; const i = s.sc; if (i >= S0.scene.length + 1) continue;
      const map = i < S0.scene.length ? S0.maps[i] : S0.maps[S0.maps.length - 1]; if (SC.id !== map) continue; if (busy()) { G.STORY.later(150, () => { if (SC.id === map) encounter(); }); return; }   /* 這張圖正忙（世界事件、任務）：忙完再出來 */
      return G.STORY.later(40, () => { if (SC.id !== map) return; if (busy()) encounter(); else run(id); }); } }
  function run(id) { const S0 = STORY[id], s = ks(id);
    if (s.sc < S0.scene.length) { const i = s.sc; return S0.scene[i](() => { s.sc = i + 1; G.SAVE.markDirty(); if (s.sc >= S0.scene.length) G.STORY.later(30, () => duel(id)); }); }
    duel(id); }
  function duel(id) { const S0 = STORY[id]; KD.start(id, { di: 1, open: S0.duel.open, onWin: () => { won(id); G.STORY.later(60, () => dlg(S0.duel.post.concat(id === 'bokuden' && G.SAVE.data.flags.nest ? [蒼('……以前有個孩子喊我住手，我慢了一步。'), say('塚原卜傳', '所以你今天等了。……那就夠了。')] : [], partyLines(id)))); }, onLose: () => {} }); }
  KD.run = run; KD.ks = ks; KD.won = won;
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); clearNpc(); G.STORY.later(80, () => { rumor(); encounter(); }); };

  /* ======================= 師範處「劍豪再戰」 ======================= */
  const RE = KD.RE = { hayashizaki: '又來？好，這次我拔快一點。', bokuden: '年輕人就是精神好。', ittosai: '哈！來吧！' };
  DJ.rematch = function () { const L = Object.keys(STORY).filter(id => ks(id).won);
    if (!L.length) return [say('玄齋', '……還沒有你能請來的人。先去外面走走吧。')];
    return [say('玄齋', '想再跟誰打一場？我替你寫帖子請他們來。'), { choice: L.map(id => ({ label: NAME[id] + '（最高：' + (DIFF[st().kw[id] || 0] ? DIFF[st().kw[id]].n : '—') + '）', then: [{ choice: [1, 2, 3, 4].map(di => ({ label: DIFF[di].n,
      then: [say('玄齋', di >= 2 ? '……難度這麼高？好，有骨氣。' : '先熱熱身也好。'), act(() => G.STORY.later(30, () => { if (SC.id === 'T_dojo') { H.x = 700; H.y = 680; H.face = 1; } KD.start(id, { di, open: RE[id], onWin: () => { DJ.win(id, di); G.STORY.later(40, () => dlg([say('玄齋', '不錯。')])); } }); }))] })).concat([{ label: '算了', then: [] }]) }] })).concat([{ label: '算了', then: [] }]) }]; };

  /* r3.752.0：劍豪再戰頁（跟五條大橋再戰同一種畫面）：左已擊敗名單、右難度／敵人倍率／獎勵／戰績、右下出戰。名單再長也只是往下捲 */
  let RT = 0;
  /* r3.827.0：給水墨再戰頁用的一個分頁（五條大橋也用）；f＝要列哪些人 */
  DJ.rtab = function (f) { const EN = KD.EN || [], MB = G.MEIBUTSU, GO = KD.GEAROF || {}, gearN = id => { const u = MB && MB.UQ && MB.UQ[GO[id]]; return u ? u[0] : '專屬裝備'; };
    return { items: () => Object.keys(STORY).filter(id => ks(id).won && f(EN.indexOf(id) >= 0)).map(id => ({ id, n: NAME[id], tag: DIFF[st().kw[id] || 0] ? DIFF[st().kw[id] || 0].n : '' })),
      dif: { L: () => [1, 2, 3, 4].map(i => ({ t: DIFF[i].n })), get: () => RT, set: i => { RT = i; } }, art: it => ({ b: [FILE[it.id] || 'kg_' + it.id], u: [], id: it.id }), seal: () => '單挑',
      rows: (it, i) => { const di = i + 1, D0 = DIFF[di], best = st().kw[it.id] || 0, got = !!(st().kgg || {})[it.id]; return [['敵人', '生命 ×' + D0.hp + '　攻擊 ×' + D0.atk + '　速度 ×' + D0.sp, di > 1 ? '#A02E1E' : undefined], ['獎勵', di >= 3 && got ? '高品質（傳說以上）裝備' : gearN(it.id)], ['品質', di >= 3 ? (got ? '傳說以上' : '完整版（固定特效＋裝備技）') : '稀品版'], ['最高紀錄', DIFF[best] ? DIFF[best].n : '還沒有'], ['出戰方式', '只有主角']]; },
      go: (it, i) => { const di = i + 1, id = it.id, D0 = DIFF[di], dojo = SC.id === 'T_dojo', fight = () => G.STORY.later(30, () => { if (SC.id === 'T_dojo') { H.x = 700; H.y = 680; H.face = 1; } KD.start(id, { di, open: RE[id], onWin: () => { DJ.win(id, di); if (dojo) G.STORY.later(40, () => dlg([say('玄齋', '不錯。')])); } }); });
        if (!dojo) return fight(); G.STORY.later(10, () => G.DLG.start([say('玄齋', di >= 3 ? '……' + D0.n + '？好，有骨氣。' : '先熱熱身也好。'), act(fight)])); } }; };
  DJ.rpage = function () { const IP = G.INKP, all = Object.keys(STORY), won2 = () => all.filter(id => ks(id).won).length; if (!IP) return G.DLG.start(DJ.rematch());
    if (!won2()) return G.DLG.start([say('玄齋', '……還沒有你能請來的人。先去外面走走吧。')]);
    IP.rematch({ icon: 'battle', title: '劍豪再戰', head: '玄齋的帖子', stat: () => ['已勝', won2() + '／' + all.length], tabs: [Object.assign(DJ.rtab(e => !e), { t: '劍豪' }), Object.assign(DJ.rtab(e => e), { t: '敵方劍豪' })] }); };

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page || !I.page._dj4) return setTimeout(hkT, 500); if (I.page._kg) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'dojo') return r;
    try { u.head('劍豪（第四批測試）'); const L = Object.keys(STORY);
      u.grid(L.map(id => ['決鬥：' + NAME[id], () => { G.MENU && G.MENU.close && G.MENU.close(); G.STORY.later(20, () => KD.start(id, { di: 1, open: STORY[id].duel.open, onWin: () => won(id) })); }])
        .concat(L.map(id => ['故事下一場：' + SHORT[id] + '（' + Math.min(ks(id).sc, 9) + '）', () => { const s = ks(id); s.ru = 1; G.MENU && G.MENU.close && G.MENU.close(); const S0 = STORY[id], m = s.sc < S0.maps.length ? S0.maps[s.sc] : S0.maps[S0.maps.length - 1]; KD.force = 1; if (SC.id === m) G.STORY.later(20, () => run(id)); else G.HUB.travel(0, '', [], m); }]))
        .concat([['劍豪故事全部重置', () => { st().kgs = {}; G.SAVE.markDirty(); G.UI.toast('劍豪故事已重置'); }]]), u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._kg = 1; I.page._dj4 = 1; I.page._dj3 = 1; I.page._dj2 = 1; I.page._dj = 1; })();
})();
