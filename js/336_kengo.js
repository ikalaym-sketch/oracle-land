/* ==========================================================================
 * 神諭之地 — 336_kengo.js
 * 版本    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 劍豪：框架、八位劍豪、敵方劍豪、裝備
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           3020　336_kengo
 *           3030　338_kengo2
 *           3040　339_kengo_enemy
 *           3060　337_kengo_gear
 * ========================================================================== */

/* ■ 336_kengo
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
 */
G.MOD(3020, '336_kengo', (function () {
  'use strict';
  const DJ = G.DOJO, SC = G.SC, H = G.H, A = G.ANIM; if (!DJ) return;
  const HPK = 1.8, ATKK = 0.6;   /* 頭目規格血量／攻擊係數（實測：普通難度約 120 下普攻打倒；一般斬一下約主角血量 13%） */
  const TK = 1000 / 60, S = G.FN.depth, K = G.FN.hhAt;
  const say = G.FN.say, nar = G.FN.nar, 蒼 = t => say('soma', t), act = G.FN.act;
  const st = () => DJ.st(), KS = () => (st().kgs = st().kgs || {}), ks = id => (KS()[id] = KS()[id] || { ru: 0, sc: 0, miss: 0 });
  const rnd = G.FN.rnd, sgn = v => v < 0 ? -1 : 1;
  const RAT = { hayashizaki: 1, bokuden: 0.975, ittosai: 1 };
  const NAME = { hayashizaki: '林崎甚助', bokuden: '塚原卜傳', ittosai: '伊東一刀齋' };
  const SHORT = { hayashizaki: '甚助', bokuden: '卜傳', ittosai: '一刀齋' };
  const KGID = { hayashizaki: 'iai', bokuden: 'ichino', ittosai: 'itto' };
  const DIFF = [null, { n: '普通', hp: 1, atk: 1, sp: 1 }, { n: '困難', hp: 1.3, atk: 1.2, sp: 1.05 }, { n: '修羅', hp: 1.7, atk: 1.45, sp: 1.1 }, { n: '無間', hp: 2.2, atk: 1.7, sp: 1.15 }];

  /* ---------- 圖集：地圖人物 n_kg_*、敵人 kg_* ---------- */
  const FILE = {};   /* 敵方劍豪的圖集檔名是 n_ek_*（339 填） */
  function regFoe(k) { if (!G.ENEMY_IDX) return G.WAIT(() => regFoe(k), 200); const id = 'kg_' + k; if (G.ENEMY_IDX[id]) return;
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
  const SIG = G.DATA['336_kengo'].SIG;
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
  function arc(e, r, col, o) { o = o || {}; curE = e; if (G.SFX) G.SFX.land(e, { kd: o.big || r >= 1.7 ? '重斬' : '斬' }); const [el] = palOf(e), up = o.a0 !== undefined && o.a1 !== undefined && o.a0 > o.a1, big = o.big || r >= (e.kid === 'kojiro' ? 2.05 : 1.7), k = Math.max(0.85, Math.min(1.9, r / 1.45));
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
  function crack(x, y, r) { if (G.SFX && curE) G.SFX.land(curE, { kd: '砸', add: 1, x, y, r: (r || 1.2) * K(y) }); if (V(curE, 'crack', { x, y, r: r || 1.2 })) return; if (VX() && VX().crack) VX().crack({ x, y, r: r || 1.2, n: 9 }); EL('stone_crack', x, y, {}, 50); }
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
  function hurt(e, m, o) { o = o || {}; G.RE9 = [e, { kd: m >= 1.5 || o.brk || o.kb >= 2 ? '重斬' : '斬' }]; let ok; try { ok = G.hurtHero(Math.round(e.atk * m), e.x); } finally { G.RE9 = null; } if (!ok) return false; const kb = (o.kb || 0.5) * K(H.y) * 0.25;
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
    for (const h of a.hits) if (!h.done && el >= h.at) { h.done = 1; if (G.SFX) G.SFX.land(e, { kd: (h.m || 1) >= 1.5 || h.brk ? '重斬' : '斬' }); if (h.fx) h.fx(e); if (h.r && front(e, h.r, h.back)) { hurt(e, h.m || 1, h); if (h.onHit) h.onHit(e); } }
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
      play(e, 'idle', { ms: 380, cut: 380, armor: 1, end: e => { 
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
  const ST = G.DATA['336_kengo'].ST;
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
    fwPlay(e, anOr(e, 'guard', 'idle'), 560, { ev: [{ ms: 300, fn: e2 => { curE = e2; if (G.SFX) G.SFX.land(e2, { kd: '砸', add: 1, r: k * 1.8 }); const nw = V(e2, 'push', { k: sty[2] === 'power' ? 2 : 0 }); if (!nw) EL(P[0], e2.x, e2.y, {}, 50); SC.shake = Math.max(SC.shake || 0, 6);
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
  (function hkF() { if (!G.STORY || !G.STORY.step || !G.drawFx || !G.hurtHero || !G.damageOni) return G.WAIT(hkF, 120);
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
  (function hkT() { if (!G.GROW || !G.GROW.taken) return G.WAIT(hkT, 80); const t0 = G.GROW.taken; G.GROW.taken = function () { let v = t0.apply(this, arguments); if (KD.on && H.hp - v < 1) { v = Math.max(0, H.hp - 1); KD.on.lost = 1; } return v; }; })();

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
      else G.DLG.start([...G.LN('336_kengo.1'), say(SHORT[D0.id], '……再來？'), { choice: [{ label: '再來一次', then: [act(() => G.STORY.later(20, () => KD.start(D0.id, D0.o)))] }, { label: '先到這裡', then: [act(() => D0.o.onLose && D0.o.onLose())] }] }]); }); }
  (function hkS() { if (!G.step) return G.WAIT(hkS, 80); const s0 = G.step; G.step = function () { const r = s0.apply(this, arguments); const D0 = KD.on; if (!D0 || G.mode !== 'play') return r; D0.t++;
    if (D0.bub && --D0.bub.life <= 0) D0.bub = null;
    if (!G.E.includes(D0.e) || SC.id !== G.DUEL.on?.map) { KD.on = null; G.DUEL.on = null; try { G.PARTY.sync(); } catch (x) {} return r; }
    if (D0.lost) { finish(false); return r; } if (D0.e.kDown && G.t - D0.e.kDown > 50) { finish(true); return r; }
    if (D0.t % 600 === 300 && !D0.bub) { const L = M[D0.id].line; bubble(D0.e, L[Math.floor(Math.random() * L.length)]); } return r; }; })();
  /* 上方血條＋對話泡泡 */
  (function hkU() { if (!G.UI || !G.UI.draw) return G.WAIT(hkU, 80); const u0 = G.UI.draw; G.UI.draw = function () { const r = u0.apply(this, arguments); const D0 = KD.on; if (!D0 || G.mode !== 'play') return r;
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
  const PT = G.DATA['336_kengo'].PT;
  function partyLines(id) { const out = []; try { const P = G.PARTY, sl = (P && P.slots ? P.slots() : []) || []; for (const pid of sl) { if (!pid) continue; const def = (P.DEF && P.DEF[pid]) || {}, nm = def.name || def.n || '', key = Object.keys(PT[id]).find(k => nm.indexOf(k) >= 0); if (key) out.push(say(nm, PT[id][key])); } } catch (x) {} return out; }
  function won(id) { const s = ks(id); s.won = 1; s.sc = 99; const o = st(); o.kg = o.kg || {}; if (KGID[id]) o.kg[KGID[id]] = 1; DJ.win(id, 1); G.SAVE.markDirty(); }

  const road = id => !!ks(id).road;   /* r3.844.0：先在路上跟他一起救過變異的人（338 G.KENGO.ROAD） */
  const STORY = {
    hayashizaki: { ch: 2, rank: 1, by: '鬼塚', rumor: '聽說南邊海邊那頭，有個劍士一直在問人「有沒有看到一個左手有疤的浪人」。', maps: ['W_R02_02', 'W_R02_04'],
      scene: [
        (done) => npc('hayashizaki', 2.4, 0).then(() => dlg([...G.LN('336_kengo.2'), say('kg_hayashizaki', road('hayashizaki') ? '……又是你們。那個足輕，手好了沒有？……那就好。我繼續找人了。' : '……你們看起來不像他的人。抱歉，打擾了。')], () => { clearNpc(); done(); })),
        (done) => npc('hayashizaki', 1.8, 0.2).then(() => dlg(G.LN('336_kengo.3'),
          () => waves([[['nobushi', 'bushi'], 4], [['nobushi', 'yaribushi'], 5]], () => G.QST.load(['nobushi']).then(() => { const k = K(H.y), sz = G.spawnOni(H.x + H.face * k * 3.6, H.y, 0, G.RPG.d().lv || 1, 'nobushi'); if (sz) { sz.name = '坂上主膳'; sz.kgS = 'actor'; sz.hp = sz.hpMax = 1e9; sz.st = 'walk'; sz.cd = 9999; }
            dlg([...G.LN('336_kengo.4'),
              act(() => { const n = ppl[0]; if (n && sz) { beam(n.x, n.y - K(n.y) * 0.55, sz.x + sgn(sz.x - n.x) * K(n.y), sz.y - K(sz.y) * 0.55, 5, '190,220,255', 22); n.x = sz.x + sgn(sz.x - n.x) * K(n.y) * 0.9; if (VX() && VX().flash) VX().flash(2); G.slowT = 30; SC.shake = 6; sz.hp = 0; sz.st = 'dead'; sz.t = 0; } }),
              ...G.LN('336_kengo.5')], () => { clearNpc(); done(); }); }), 'w')))],
      duel: { open: '我只出一刀。你接住，就算你贏。', post: [...G.LN('336_kengo.6'), LEARN('居合', '林崎甚助')] } },
    bokuden: { ch: 3, rank: 1, by: '新八', rumor: '聽漁夫說，有個光頭老爺爺坐渡船，結果把要找他打架的浪人丟在河中間的沙洲上！', maps: ['T_kawagishi', 'W_R03_01'],
      scene: [
        (done) => npc('bokuden', 2.2, 0).then(() => dlg([...G.LN('336_kengo.7'), say('kg_bokuden', road('bokuden') ? '（看見蒼真）喔，是你。你笑什麼？覺得我狡猾？' : '（看見蒼真）年輕人，你笑什麼？覺得我狡猾？'), ...G.LN('336_kengo.8')], () => { clearNpc(); done(); })),
        (done) => npc('bokuden', -1.4, 0.3, H.face).then(() => dlg(G.LN('336_kengo.9'),
          () => waves([[['kitsunebi', 'yokyubi'], 4], [['kitsunebi_ao', 'yokyubi'], 4], [['yokyubi'], 4]], () => dlg(G.LN('336_kengo.10'), () => { clearNpc(); done(); }), 'w')))],
      duel: { open: '這次，我不先動。你什麼時候出手，我就什麼時候出手。', post: [...G.LN('336_kengo.11'), LEARN('一之太刀', '塚原卜傳')] } },
    ittosai: { ch: 4, rank: 2, by: '堅田', rumor: '一刀流的伊東一刀齋，好像帶著兩個徒弟往雷原去了。', maps: ['W_R04_05', 'W_R04_04'],
      scene: [
        (done) => npc('ittosai', 2.4, 0).then(() => dlg([...G.LN('336_kengo.12'), say('kg_ittosai', road('ittosai') ? '（看見蒼真）喔！是你小子！剛好。明天你來當見證。' : '（看見蒼真）外人？剛好。明天你來當見證。')], () => { clearNpc(); done(); })),
        (done) => dlg(ks('ittosai').n2 ? G.LN('336_kengo.13') : [{ do: () => { ks('ittosai').n2 = 1; G.SAVE.markDirty(); } }, ...G.LN('336_kengo.14'),
          { choice: [{ label: '告訴典膳', then: G.LN('336_kengo.15') }, { label: '直接去攔浪人', then: [] }] }],
          () => waves([[['nobushi', 'bushi'], 4], [['nobushi', 'yaribushi', 'bushi'], 5]], () => npc('ittosai', 2.6, -0.3).then(() => dlg(G.LN('336_kengo.16'), () => { clearNpc(); done(); })), 'w'))],
      duel: { open: '一刀流，只有一招。一刀。但是這一刀，可以一直接下去。', post: [...G.LN('336_kengo.17'), LEARN('一刀', '伊東一刀齋')] } } };
  KD.STORY = STORY;
  /* 給 338（後五位劍豪）用 */
  Object.assign(KD, { M, PT, RAT, NAME, SHORT, KGID, NPCK, FILE, regFoe, spec, outer, U: { play, runAct, faceHero, walkTo, dashIn, sideStep, backStep, guardThen, arc, beam, ring, lane, ghost, spark, dust, crack, iaiLine, slashMark, V, setE: e => { curE = e; }, bubble, front, hurt, near, K, S, rnd, sgn, fx, npc, clearNpc, waves, dlg, say, nar, 蒼, act, ppl, unit, hitMs, totMs, TK } });

  /* 傳聞：回道場時（一次一則） */
  const chDone = c => { try { return G.HUB.done ? G.HUB.done(c) : (G.HUB.cur() > c); } catch (x) { return false; } };
  const ready = id => { const S0 = STORY[id], o = st(); return o.on && o.r >= S0.rank && chDone(S0.ch) && (!S0.need || S0.need()); };   /* need：例 武藏要先打贏小次郎 */
  G.QST && G.QST.extra && G.QST.extra.push(() => Object.keys(STORY).filter(id => { const s = ks(id); return s.ru && !s.won; }).map(id => { const S0 = STORY[id], s = ks(id), m = S0.maps[Math.min(s.sc || 0, S0.maps.length - 1)];   /* r3.743.0：聽到的劍豪傳聞列進任務頁 */
    return { kind: '劍豪傳聞', title: NAME[id], text: '去「' + ((G.D.scenes[m] || {}).name || '') + '」找他', map: m }; }));
  function rumor() { if (SC.id !== 'T_dojo') return; for (const id in STORY) { const s = ks(id); if (s.ru || !ready(id)) continue; s.ru = 1; G.SAVE.markDirty(); const S0 = STORY[id];
      return G.STORY.later(60, () => { if (!G.DLG.active() && !(G.DOJO && G.DOJO.LS && G.DOJO.LS.on)) dlg([say(S0.by, S0.rumor)].concat(id === 'bokuden' && (st().strg || {}).bokuden ? G.LN('336_kengo.18') : [], road(id) ? G.LN('336_kengo.19') : []), () => G.UI.banner(NAME[id], '在「' + ((G.D.scenes[S0.maps[0]] || {}).name || '') + '」')); else { s.ru = 0; } }); } }
  /* 遭遇：聽到傳聞後，到了地方就一定遇得到（r3.842.0；原本每次只有 20%） */
  function busy() { const E = G.EV, w = G.SAVE.data.wb2, c = E && E.cur; return (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || KD.on || G.DLG.active() || (G.DOJO && ((G.DOJO.LS && G.DOJO.LS.on) || (G.DOJO.DUEL && G.DOJO.DUEL.on))) || (G.QST && G.QST.mapBusy ? G.QST.mapBusy(SC.id) : G.QST.L.some(q => q.main && G.QST.active(q.id) && G.QST.cur(q.id) && G.QST.cur(q.id).map === SC.id))
      || !!(c && !c.done) || !!(w && !w.done && w.until > Date.now() && w.map === SC.id); }   /* r3.767.0：主線以外的任務、世界事件、世界頭目在這張圖時也不出 */
  function encounter() { for (const id in STORY) { const S0 = STORY[id], s = ks(id); if (!s.ru || s.won) continue; const i = s.sc; if (i >= S0.scene.length + 1) continue;
      const map = i < S0.scene.length ? S0.maps[i] : S0.maps[S0.maps.length - 1]; if (SC.id !== map) continue; if (busy()) { G.STORY.later(150, () => { if (SC.id === map) encounter(); }); return; }   /* 這張圖正忙（世界事件、任務）：忙完再出來 */
      return G.STORY.later(40, () => { if (SC.id !== map) return; if (busy()) encounter(); else run(id); }); } }
  function run(id) { const S0 = STORY[id], s = ks(id);
    if (s.sc < S0.scene.length) { const i = s.sc; return S0.scene[i](() => { s.sc = i + 1; G.SAVE.markDirty(); if (s.sc >= S0.scene.length) G.STORY.later(30, () => duel(id)); }); }
    duel(id); }
  function duel(id) { const S0 = STORY[id]; KD.start(id, { di: 1, open: S0.duel.open, onWin: () => { won(id); G.STORY.later(60, () => dlg(S0.duel.post.concat(id === 'bokuden' && G.SAVE.data.flags.nest ? G.LN('336_kengo.20') : [], partyLines(id)))); }, onLose: () => {} }); }
  KD.run = run; KD.ks = ks; KD.won = won;
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); clearNpc(); G.STORY.later(80, () => { rumor(); encounter(); }); };

  /* ======================= 師範處「劍豪再戰」 ======================= */
  const RE = KD.RE = { hayashizaki: '又來？好，這次我拔快一點。', bokuden: '年輕人就是精神好。', ittosai: '哈！來吧！' };
  DJ.rematch = function () { const L = Object.keys(STORY).filter(id => ks(id).won);
    if (!L.length) return G.LN('336_kengo.21');
    return [...G.LN('336_kengo.22'), { choice: L.map(id => ({ label: NAME[id] + '（最高：' + (DIFF[st().kw[id] || 0] ? DIFF[st().kw[id]].n : '—') + '）', then: [{ choice: [1, 2, 3, 4].map(di => ({ label: DIFF[di].n,
      then: [say('dj_gensai|玄齋', di >= 2 ? '……難度這麼高？好，有骨氣。' : '先熱熱身也好。'), act(() => G.STORY.later(30, () => { if (SC.id === 'T_dojo') { H.x = 700; H.y = 680; H.face = 1; } KD.start(id, { di, open: RE[id], onWin: () => { DJ.win(id, di); G.STORY.later(40, () => dlg(G.LN('336_kengo.23'))); } }); }))] })).concat([{ label: '算了', then: [] }]) }] })).concat([{ label: '算了', then: [] }]) }]; };

  /* r3.752.0：劍豪再戰頁（跟五條大橋再戰同一種畫面）：左已擊敗名單、右難度／敵人倍率／獎勵／戰績、右下出戰。名單再長也只是往下捲 */
  let RT = 0;
  /* r3.827.0：給水墨再戰頁用的一個分頁（五條大橋也用）；f＝要列哪些人 */
  DJ.rtab = function (f) { const EN = KD.EN || [], MB = G.MEIBUTSU, GO = KD.GEAROF || {}, gearN = id => { const u = MB && MB.UQ && MB.UQ[GO[id]]; return u ? u[0] : '專屬裝備'; };
    return { items: () => Object.keys(STORY).filter(id => ks(id).won && f(EN.indexOf(id) >= 0)).map(id => ({ id, n: NAME[id], tag: DIFF[st().kw[id] || 0] ? DIFF[st().kw[id] || 0].n : '' })),
      dif: { L: () => [1, 2, 3, 4].map(i => ({ t: DIFF[i].n })), get: () => RT, set: i => { RT = i; } }, art: it => ({ b: [FILE[it.id] || 'kg_' + it.id], u: [], id: it.id }), seal: () => '單挑',
      rows: (it, i) => { const di = i + 1, D0 = DIFF[di], best = st().kw[it.id] || 0, got = !!(st().kgg || {})[it.id]; return [['敵人', '生命 ×' + D0.hp + '　攻擊 ×' + D0.atk + '　速度 ×' + D0.sp, di > 1 ? '#A02E1E' : undefined], ['獎勵', di >= 3 && got ? '高品質（傳說以上）裝備' : gearN(it.id)], ['品質', di >= 3 ? (got ? '傳說以上' : '完整版（固定特效＋裝備技）') : '稀品版'], ['最高紀錄', DIFF[best] ? DIFF[best].n : '還沒有'], ['出戰方式', '只有主角']]; },
      go: (it, i) => { const di = i + 1, id = it.id, D0 = DIFF[di], dojo = SC.id === 'T_dojo', fight = () => G.STORY.later(30, () => { if (SC.id === 'T_dojo') { H.x = 700; H.y = 680; H.face = 1; } KD.start(id, { di, open: RE[id], onWin: () => { DJ.win(id, di); if (dojo) G.STORY.later(40, () => dlg(G.LN('336_kengo.24'))); } }); });
        if (!dojo) return fight(); G.STORY.later(10, () => G.DLG.start([say('dj_gensai|玄齋', di >= 3 ? '……' + D0.n + '？好，有骨氣。' : '先熱熱身也好。'), act(fight)])); } }; };
  DJ.rpage = function () { const IP = G.INKP, all = Object.keys(STORY), won2 = () => all.filter(id => ks(id).won).length; if (!IP) return G.DLG.start(DJ.rematch());
    if (!won2()) return G.DLG.start(G.LN('336_kengo.25'));
    IP.rematch({ icon: 'battle', title: '劍豪再戰', head: '玄齋的帖子', stat: () => ['已勝', won2() + '／' + all.length], tabs: [Object.assign(DJ.rtab(e => !e), { t: '劍豪' }), Object.assign(DJ.rtab(e => e), { t: '敵方劍豪' })] }); };

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page || !I.page._dj4) return G.WAIT(hkT, 500); if (I.page._kg) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'dojo') return r;
    try { u.head('劍豪（第四批測試）'); const L = Object.keys(STORY);
      u.grid(L.map(id => ['決鬥：' + NAME[id], () => { G.MENU && G.MENU.close && G.MENU.close(); G.STORY.later(20, () => KD.start(id, { di: 1, open: STORY[id].duel.open, onWin: () => won(id) })); }])
        .concat(L.map(id => ['故事下一場：' + SHORT[id] + '（' + Math.min(ks(id).sc, 9) + '）', () => { const s = ks(id); s.ru = 1; G.MENU && G.MENU.close && G.MENU.close(); const S0 = STORY[id], m = s.sc < S0.maps.length ? S0.maps[s.sc] : S0.maps[S0.maps.length - 1]; KD.force = 1; if (SC.id === m) G.STORY.later(20, () => run(id)); else G.HUB.travel(0, '', [], m); }]))
        .concat([['劍豪故事全部重置', () => { st().kgs = {}; G.SAVE.markDirty(); G.UI.toast('劍豪故事已重置'); }]]), u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._kg = 1; I.page._dj4 = 1; I.page._dj3 = 1; I.page._dj2 = 1; I.page._dj = 1; })();
}));

/* ■ 338_kengo2
 * 說明    : 一、沿用 336 的劍豪框架（G.KENGO.U 工具、霸體、踉蹌、跪地、單挑、再戰、傳聞與遭遇）；本檔只放五位的招式、故事與台詞。
 *           二、招式
 *               ・東郷重位（示現流）：蜻蛉架勢大吼蓄力（霸體、地面震動）→ 雲耀直劈（縱向光柱＋大地裂＋停格）；連續劈打三段往前壓；不架擋，被打就更兇地往前砍；半血以下雲耀連兩次。
 *               ・柳生石舟齋（新陰流・無刀）：無刀取架勢（被打中＝空手夾刀、奪刀摔出，打斷主角）、轉身繞到側面斬、穩重三段。
 *               ・佐佐木小次郎（巖流・物干竿）：長刀連擊（攻擊距離比別人長）、燕返（斬下再斬上兩段）、長距離突刺（直線預兆）、拉開距離後突刺。
 *               ・宮本武藏（二天一流）：二刀連擊（每段兩道刀光）、二刀交叉斬（X 字光）、五連斬突進、擲短刀（飛刀旋轉）後貼近交叉斬；會故意停下來拖時間再突然爆發。
 *               ・上泉信綱（新陰流・轉）：袋竹刀三段（金色柔光）、轉（看穿你的招，閃到你身後反擊）、活人劍架勢（被打中＝反斬；沒被打＝繞到你身後）。
 *           三、故事地圖（章節主題和原稿不同的，用該章最接近的地圖，台詞跟著改）
 *               東郷重位：炭里大街（鬼族的街）→ 工匠坡（黃泉兵夜襲）
 *               柳生石舟齋：雲上參道（參道旁的村子被山賊佔了）→ 松林山坡（不殺）
 *               佐佐木小次郎：布行街（夜裡押貨的保鏢）→ 月下渡口（決鬥）
 *               宮本武藏：山路宿場（吉岡一門）→ 歸帆灣（第 2 章海邊＝巖流島的沙灘）；要先打贏小次郎
 *               上泉信綱：玄武館（來訪；打贏過石舟齋會多一場石舟齋對信綱）
 * 依賴    : 336_kengo（G.KENGO）、332_dojo（心得 unyo／datto／tsubame／niten／katsujin）
 */
G.MOD(3030, '338_kengo2', (function () {
  'use strict';
(function () {
  const LEARN = (n, who) => ({ do: () => (G.KG_LEARN ? G.KG_LEARN(n, who).do() : 0) });
  const KD = G.KENGO, H = G.H, SC = G.SC; if (!KD || !KD.U) return;
  const U = KD.U, { play, faceHero, dashIn, sideStep, backStep, guardThen, arc, beam, ring, lane, ghost, spark, dust, crack, V, bubble, front, near, K, rnd, npc, clearNpc, waves, dlg, say, nar, 蒼, act, TK } = U;
  const VX = () => G.VX || {};
  const ADD = { togo: ['東郷重位', '重位', 'unyo', 0.9625], sekishusai: ['柳生石舟齋', '石舟齋', 'datto', 0.975], kojiro: ['佐佐木小次郎', '小次郎', 'tsubame', 1], musashi: ['宮本武藏', '武藏', 'niten', 1], nobutsuna: ['上泉信綱', '信綱', 'katsujin', 0.975] };
  for (const k in ADD) { const [n, sh, kg, r] = ADD[k]; KD.NAME[k] = n; KD.SHORT[k] = sh; KD.KGID[k] = kg; KD.RAT[k] = r; KD.NPCK[k] = 'n_kg_' + k; KD.regFoe(k); }
  const M = KD.M, C = { togo: '255,150,90', seki: '235,240,255', koji: '220,200,255', musa: '255,225,190', nobu: '255,235,170' };
  const flash = n => { if (VX().flash) VX().flash(n || 1); };
  const vbeam = (e, col, h) => { const x = e.x + e.face * K(e.y) * 0.8; beam(x, e.y - K(e.y) * (h || 1.4), x, e.y, 6, col, 18); };

  /* ---------- 東郷重位：示現流 ---------- */
  M.togo = { spd: 2.0, keep: 1.8, lowSpd: 1.1, line: ['喝啊啊啊——！', '……', '一刀。'],
    think(e) { const d = near(e) / K(e.y), low = e.hp < e.hpMax * 0.5;
      if (d > 3) return Math.random() < 0.5 ? dashIn(e, () => this.kakari(e), 1.2) : this.tonbo(e, low);
      const r = Math.random(); if (r < 0.4) return this.tonbo(e, low); if (r < 0.75) return d > 1.8 ? dashIn(e, () => this.kakari(e), 1.1) : this.kakari(e); return this.combo(e); },
    combo(e) { faceHero(e); play(e, 'atk1', { ak: 1.1, mv: [[60, 300, 0.45]], hits: [{ r: 1.6, m: 1.0, fx: e => arc(e, 1.5, C.togo, { a0: -2.0, a1: 0.6, sq: 0.8 }) }], cut: 450,
      end: e => play(e, 'atk2', { ak: 1.1, mv: [[60, 300, 0.4]], hits: [{ r: 1.65, m: 1.1, kb: 1.5, fx: e => { arc(e, 1.6, C.togo, { a0: -2.1, a1: 0.7, sq: 0.85 }); SC.shake = 3; } }] }) }); },
    kakari(e) { faceHero(e); play(e, 'kakari', { armor: 1, mv: [[100, 1200, 1.9, 0, 1]], hits: [0, 1, 2].map(i => ({ r: 1.6, m: i < 2 ? 0.8 : 1.3, kb: i < 2 ? 0.6 : 2.5, fx: e => { arc(e, 1.5 + i * 0.1, C.togo, { a0: -2.1, a1: 0.7, sq: 0.85, life: 10 }); SC.shake = 2 + i * 2; if (i === 2) crack(e.x + e.face * K(e.y) * 0.8, e.y, 1.0); } })) }); },
    tonbo(e, low, again) { faceHero(e); const hold = (low ? 500 : rnd(750, 1100)) / (e.sp || 1), n = Math.round(hold / TK); bubble(e, '喝啊啊啊——！'); const nw = V(e, 'unyoPre', { life: n });
      if (!nw && G.AFX) G.AFX.play('b_susanoo', 'fx_sword_charge', { at: () => [e.x, e.y], size: K(e.y) * 2.2, by: 'h', anc: 'b', add: 1, tint: '255,190,120', tpf: 4, loop: Math.max(1, Math.round(n / 16)) }); for (let i = 0; i < n; i += 10) G.STORY.later(i, () => { SC.shake = Math.max(SC.shake || 0, 2); });
      if (!nw) ring(e.x, e.y, 0.3, 2.2, '255,150,90', n, 3); lane(e, 2.4, 1.0, n, '255,90,40');
      play(e, 'tonbo', { armor: 1, ms: hold, cut: hold, end: e => this.unpyo(e, low && !again) }); },
    unpyo(e, twice) { faceHero(e); play(e, 'unpyo', { armor: 1, mv: [[120, 420, 1.5, 0, 1]], hits: [{ r: 2.1, m: 2.8, kb: 3, brk: 1, fx: e => { if (!V(e, 'unyo', { x: e.x + e.face * K(e.y) * 0.8, y: e.y })) { vbeam(e, '255,170,120', 1.6); crack(e.x + e.face * K(e.y) * 0.8, e.y, 1.9); dust(e.x + e.face * K(e.y), e.y, 8); } SC.shake = 9; G.hitstop = Math.max(G.hitstop || 0, 7); flash(2); } }],
      end: e => { if (twice) this.tonbo(e, true, true); } }); },
    react(e) { if (H.act && !e.ka && front(e, 1.9) && Math.random() < 0.4) { this.kakari(e); return true; } return false; } };

  /* ---------- 柳生石舟齋：無刀 ---------- */
  M.sekishusai = { spd: 1.8, keep: 1.7, line: ['看清楚，刀是從哪裡來的。', '刀太重了。拿著累，就放下吧。', '……'],
    think(e) { const d = near(e) / K(e.y); if (d > 3) return dashIn(e, () => this.combo(e), 1.3);
      const r = Math.random(); if (r < 0.35) return this.combo(e); if (r < 0.6) return this.tenkan(e); if (r < 0.85) return this.stance(e, 1200); return sideStep(e); },
    combo(e) { faceHero(e); play(e, 'atk1', { mv: [[80, 300, 0.3]], hits: [{ r: 1.55, m: 1.0, fx: e => arc(e, 1.4, C.seki, { a0: -1.4, a1: 1.0 }) }], cut: 500,
      end: e => play(e, 'atk2', { mv: [[60, 300, 0.3]], hits: [{ r: 1.6, m: 1.05, fx: e => arc(e, 1.45, C.seki, { a0: 1.3, a1: -1.0, rot: 0.25 }) }], cut: 520,
        end: e => play(e, 'atk3', { mv: [[200, 500, 0.4]], hits: [{ r: 1.8, m: 1.3, kb: 2, fx: e => { arc(e, 1.7, C.seki, { a0: -1.7, a1: 1.5, sq: 0.4, life: 14 }); SC.shake = 3; } }] }) }) }); },
    stance(e, ms) { faceHero(e); e.waitT = G.t + Math.round(ms / TK / (e.sp || 1)); bubble(e, '……'); ring(e.x, e.y, 0.3, 1.6, '235,240,255', 30, 2); play(e, 'guard', { loop: 1, armor: 1, ms: 500, cut: 99999 }); e.ka.cut = 99999; },
    waitStep(e) { if (e.waitT && G.t >= e.waitT) { e.waitT = 0; e.ka = null; this.tenkan(e); } },
    onWait(e) { e.waitT = 0; faceHero(e); bubble(e, '刀太重了。'); G.slowT = Math.max(G.slowT || 0, 24); flash(1);
      play(e, 'muto', { armor: 1, hits: [{ r: 1.6, m: 0.9, brk: 1, fx: e => { if (!(front(e, 1.6) && V(e, 'mutoGrab', { x: H.x, y: H.y }))) spark(e.x + e.face * K(e.y) * 0.4, e.y, 16); G.hitstop = 6; } }, { r: 1.8, m: 1.6, kb: 4, brk: 1, fx: e => { if (!V(e, 'mutoThr', { x: e.x + e.face * K(e.y) * 1.1, y: e.y })) { arc(e, 1.6, '255,255,255', { a0: 1.5, a1: -1.6, sq: 0.6 }); dust(H.x, H.y, 6); } SC.shake = 5; } }] }); },
    tenkan(e) { faceHero(e); const side = (Math.random() < 0.5 ? -1 : 1) * K(e.y) * 0.8; play(e, 'tenkan', { armor: 1, mv: [[0, 450, 0.9, side, 1]], hits: [{ r: 1.7, back: 0.8, m: 1.4, kb: 2, fx: e => { faceHero(e); arc(e, 1.6, C.seki, { a0: -1.8, a1: 1.3, sq: 0.45 }); } }] }); },
    react(e) { if (H.act && !e.ka && front(e, 1.7) && Math.random() < 0.45) { this.stance(e, 400); return true; } return false; } };

  /* ---------- 佐佐木小次郎：燕返 ---------- */
  M.kojiro = { spd: 2.6, keep: 2.3, lowSpd: 1.1, line: ['燕返！', '燕子飛下來，再飛上去。', '你太慢了。'],
    think(e) { const d = near(e) / K(e.y);
      if (d > 3) return Math.random() < 0.55 ? this.thrust(e) : dashIn(e, () => this.combo(e), 1.8);
      const r = Math.random(); if (r < 0.4) return d > 2.4 ? dashIn(e, () => this.combo(e), 1.8) : this.combo(e); if (r < 0.65) return d > 2.4 ? dashIn(e, () => this.tsubame(e), 1.8) : this.tsubame(e);
      if (r < 0.85) return backStep(e, 1.3, () => this.thrust(e)); return sideStep(e); },
    combo(e) { faceHero(e); play(e, 'atk1', { ak: 1.15, mv: [[60, 300, 0.4]], hits: [{ r: 2.2, m: 0.95, fx: e => arc(e, 1.9, C.koji, { a0: -1.5, a1: 1.0, ox: 0.6 }) }], cut: 440,
      end: e => play(e, 'atk2', { ak: 1.15, mv: [[60, 300, 0.35]], hits: [{ r: 2.2, m: 1.0, fx: e => arc(e, 1.9, C.koji, { a0: 1.3, a1: -1.1, rot: 0.25, ox: 0.6 }) }], cut: 450,
        end: e => play(e, 'atk3', { ak: 1.1, mv: [[200, 500, 0.5, 0, 1]], hits: [{ r: 2.4, m: 1.25, kb: 2, fx: e => { arc(e, 2.1, C.koji, { a0: -1.8, a1: 1.4, sq: 0.38, life: 14, ox: 0.6 }); SC.shake = 3; } }], end: e => Math.random() < 0.5 ? this.tsubame(e) : null }) }) }); },
    tsubame(e) { faceHero(e); bubble(e, '燕返！'); play(e, 'tsubame', { armor: 1, mv: [[100, 400, 0.6, 0, 1]],
      hits: [{ r: 2.3, m: 1.2, fx: e => V(e, 'dn') || arc(e, 2.0, C.koji, { a0: -2.0, a1: 0.8, sq: 0.7, ox: 0.6 }) }, { r: 2.3, m: 1.6, kb: 2.6, brk: 1, fx: e => { if (!V(e, 'up')) arc(e, 2.1, '255,255,255', { a0: 0.9, a1: -2.1, sq: 0.7, ox: 0.6, life: 15 }); G.hitstop = Math.max(G.hitstop || 0, 5); flash(1); } }] }); },
    thrust(e) { faceHero(e); const tl = Math.round(350 / TK / (e.sp || 1)); lane(e, 3.4, 0.7, tl, '200,170,255');
      play(e, 'idle', { ms: 350, cut: 350, armor: 1, end: e => play(e, 'long_thrust', { armor: 1, mv: [[250, 600, 2.2, 0, 1]], hits: [{ r: 2.7, m: 1.8, kb: 2, fx: e => { const y = e.y - K(e.y) * 0.55; beam(e.x, y, e.x + e.face * K(e.y) * 2.8, y, 4, C.koji, 14); } }] }) }); },
    react(e) { if (H.act && !e.ka && front(e, 2.0) && Math.random() < 0.3) { backStep(e, 1.2, () => this.tsubame(e)); return true; } return false; } };

  /* ---------- 宮本武藏：二天一流 ---------- */
  const KP = [], img = new Image(); img.src = 'a/p/kg_fx_short_blade.webp?v=' + (G.VER || 1);
  M.musashi = { spd: 2.4, keep: 2.0, lowSpd: 1.1, line: ['這邊。', '……還有這邊。', '我用兩把刀。'],
    think(e) { const d = near(e) / K(e.y), r = Math.random();
      if (d > 3) return r < 0.4 ? this.throwBlade(e) : r < 0.7 ? this.rush(e) : dashIn(e, () => this.combo(e), 1.2);
      if (r < 0.15) return this.stall(e); if (r < 0.5) return this.combo(e); if (r < 0.7) return dashIn(e, () => this.cross(e), 1.1); if (r < 0.85) return backStep(e, 1.4, () => this.throwBlade(e)); return sideStep(e, () => this.combo(e)); },
    dual(e, a0, a1, big) { arc(e, 1.45, C.musa, { a0, a1 }); arc(e, 1.25, '255,250,235', { a0: -a1, a1: -a0, cy: 0.45, rot: 0.3, p: 'silver' }); if (big) SC.shake = 3; },
    combo(e) { faceHero(e); play(e, 'atk1', { ak: 1.2, mv: [[60, 300, 0.45]], hits: [{ r: 1.6, m: 0.9, fx: e => this.dual(e, -1.5, 0.9) }], cut: 420,
      end: e => play(e, 'atk2', { ak: 1.2, mv: [[60, 300, 0.4]], hits: [{ r: 1.6, m: 0.95, fx: e => this.dual(e, 1.2, -1.0) }], cut: 430,
        end: e => play(e, 'atk3', { ak: 1.1, mv: [[200, 500, 0.5, 0, 1]], hits: [{ r: 1.8, m: 1.25, kb: 2, fx: e => this.dual(e, -1.8, 1.4, 1) }], end: e => Math.random() < 0.4 ? this.cross(e) : null }) }) }); },
    cross(e) { faceHero(e); play(e, 'nito_x', { armor: 1, mv: [[150, 450, 0.6, 0, 1]], hits: [{ r: 1.9, m: 2.0, kb: 2.5, brk: 1, fx: e => { const x = e.x + e.face * K(e.y) * 0.9, y = e.y - K(e.y) * 0.6, L = K(e.y) * 0.75;
      if (!V(e, 'niX')) { beam(x - L, y - L, x + L, y + L, 5, C.musa, 16); beam(x - L, y + L, x + L, y - L, 5, C.musa, 16, 3); } G.hitstop = Math.max(G.hitstop || 0, 6); SC.shake = 5; flash(1); } }] }); },
    rush(e) { faceHero(e); lane(e, 3.2, 0.9, 22, '255,200,140'); play(e, 'nito_rush', { armor: 1, mv: [[150, 1250, 3.0, 0, 1]],
      hits: [0, 1, 2, 3, 4].map(i => ({ r: 1.5, back: 0.5, m: i < 4 ? 0.6 : 1.3, kb: i < 4 ? 0.3 : 3, fx: e => { this.dual(e, i % 2 ? 1.2 : -1.4, i % 2 ? -1.0 : 1.0, i === 4); } })) }); },
    throwBlade(e) { faceHero(e); bubble(e, '……'); play(e, 'throw', { hits: [{ r: 0, m: 0, fx: e => { KP.push({ e, x0: e.x + e.face * K(e.y) * 0.5, y: e.y, f: e.face, t0: G.t, hit: 0 }); } }], end: e => dashIn(e, () => this.cross(e), 1.1) }); },
    stall(e) { faceHero(e); bubble(e, '……'); play(e, 'talk', { ms: 800, cut: 800, end: e => this.rush(e) }); },
    react(e) { if (H.act && !e.ka && front(e, 1.6) && Math.random() < 0.3) { guardThen(e, 320, e => { faceHero(e); play(e, 'counter', { ak: 1.15, hits: [{ r: 1.7, m: 1.5, kb: 2, fx: e => this.dual(e, 1.4, -1.2, 1) }] }); }); return true; } return false; } };
  /* 飛刀：每格移動、碰到主角就打 */
  const KSP = 10;
  (function hkS() { if (!G.step) return G.WAIT(hkS, 80); const s0 = G.step; G.step = function () { const r = s0.apply(this, arguments); if (!KP.length || G.mode !== 'play' || G.DLG.active()) return r;
    for (let i = KP.length - 1; i >= 0; i--) { const p = KP[i], t = G.t - p.t0, x = p.x0 + p.f * KSP * t; if (t > 70 || !KD.on) { KP.splice(i, 1); continue; }
      if (!p.hit && Math.abs(H.x - x) < K(p.y) * 0.35 && Math.abs(H.y - p.y) < K(p.y) * 0.6) { p.hit = 1; if (G.hurtHero(Math.round(p.e.atk * 1.2), x)) { spark(H.x, H.y, 10); H.act = null; } KP.splice(i, 1); } } return r; }; })();
  (function hkDraw() { if (!G.drawLoot) return G.WAIT(hkDraw, 80); const d0 = G.drawLoot; G.drawLoot = function () { const r = d0.apply(this, arguments); if (!KP.length || !img.complete) return r;
    try { const c = G.ctx; for (const p of KP) { const t = G.t - p.t0, x = p.x0 + p.f * KSP * t, y = p.y - K(p.y) * 0.55, fr = Math.floor(t / 3) % 8, sz = K(p.y) * 0.8; c.save(); c.translate(x, y); if (p.f < 0) c.scale(-1, 1);
      c.globalAlpha = 0.35; c.drawImage(img, (fr % 4) * 128, Math.floor(fr / 4) * 128, 128, 128, -sz / 2 - p.f * 10, -sz / 2, sz, sz); c.globalAlpha = 1; c.drawImage(img, (fr % 4) * 128, Math.floor(fr / 4) * 128, 128, 128, -sz / 2, -sz / 2, sz, sz); c.restore(); } } catch (x) {} return r; }; })();

  /* ---------- 上泉信綱：轉 ---------- */
  M.nobutsuna = { spd: 2.0, keep: 2.0, line: ['轉。', '不要只看我的刀。', '劍，是用來讓人活下去的。'],
    think(e) { const d = near(e) / K(e.y); if (d > 3) return dashIn(e, () => this.combo(e), 1.2);
      const r = Math.random(); if (r < 0.4) return this.combo(e); if (r < 0.65) return this.stance(e, 'katsujin', 900); if (r < 0.85) return this.turn(e); return sideStep(e); },
    combo(e) { faceHero(e); play(e, 'atk1', { ak: 1.1, mv: [[60, 300, 0.35]], hits: [{ r: 1.6, m: 0.95, fx: e => arc(e, 1.45, C.nobu, { a0: -1.4, a1: 1.0 }) }], cut: 460,
      end: e => play(e, 'atk2', { ak: 1.1, mv: [[60, 300, 0.35]], hits: [{ r: 1.65, m: 1.0, fx: e => arc(e, 1.5, C.nobu, { a0: 1.3, a1: -1.0, rot: 0.25 }) }], cut: 470,
        end: e => play(e, 'atk3', { mv: [[200, 500, 0.45]], hits: [{ r: 1.8, m: 1.3, kb: 2, fx: e => { arc(e, 1.75, C.nobu, { a0: -1.7, a1: 1.5, sq: 0.4, life: 14 }); SC.shake = 3; } }] }) }) }); },
    stance(e, kind, ms) { faceHero(e); e.stance = kind; e.waitT = G.t + Math.round(ms / TK / (e.sp || 1)); bubble(e, kind === 'katsujin' ? '……' : '轉。'); if (!V(e, 'tenSt', { life: e.waitT - G.t })) ring(e.x, e.y, 0.3, 1.8, '255,235,170', 36, 2); play(e, 'guard', { loop: 1, armor: 1, ms: 500, cut: 99999 }); e.ka.cut = 99999; },
    waitStep(e) { if (e.waitT && G.t >= e.waitT) { e.waitT = 0; e.ka = null; this.turn(e); } },
    onWait(e) { e.waitT = 0; if (e.stance === 'katsujin') { faceHero(e); bubble(e, '劍，是用來讓人活下去的。'); G.slowT = Math.max(G.slowT || 0, 24); flash(1);
        play(e, 'katsujin', { armor: 1, hits: [{ r: 1.9, m: 2.2, kb: 3, brk: 1, fx: e => { if (front(e, 1.9)) V(e, 'tenCtr', { x: H.x, y: H.y }); arc(e, 1.8, '255,245,210', { a0: -1.8, a1: 1.5, sq: 0.45, life: 16 }); ring(e.x, e.y, 0.2, 2.4, '255,230,150', 24, 4); G.hitstop = 6; } }] }); }
      else this.turn(e, 1); },
    turn(e, fast) { /* 轉：閃到主角身後再斬 */ ghost(e, 16); const bx = H.x - (H.face || 1) * K(H.y) * 1.0, q = (SC.snap && SC.snap(bx, H.y + 4, 'walk', 120)) || null; if (q && SC.walkable(q[0], q[1])) { for (let i = 0; i < 3; i++) G.STORY.later(i * 2, () => ghost(e, 12)); e.x = q[0]; e.y = q[1]; }
      faceHero(e); if (fast) bubble(e, '轉。'); play(e, 'marobashi', { armor: 1, ak: fast ? 1.2 : 1, hits: [{ r: 1.8, back: 0.6, m: 1.6, kb: 2, fx: e => { faceHero(e); arc(e, 1.7, C.nobu, { a0: 1.6, a1: -1.4, sq: 0.5 }); G.hitstop = 4; } }] }); },
    react(e) { if (H.act && !e.ka && front(e, 1.8) && Math.random() < 0.45) { this.stance(e, 'turn', 260); return true; } return false; } };

  /* ---------- 夥伴感想 ---------- */
  Object.assign(KD.PT, G.DATA['338_kengo2'].T);
  Object.assign(KD.RE, { togo: '……', sekishusai: '請指教。', kojiro: '上次是我大意。', musashi: '……吃完這個飯糰就來。', nobutsuna: '讓我看看你又學了什麼。' });

  /* ---------- 故事 ---------- */
  const ks = KD.ks, ST = KD.STORY;
  ST.togo = { ch: 5, rank: 2, by: '鬼塚', rumor: '有個薩摩來的劍士，說要找鬼族裡最強的單挑！好猛！', maps: ['W_R05_01', 'W_R05_06'],
    scene: [
      done => npc('togo', 2.4, 0).then(() => dlg([nar('（鬼族的街口，一個矮壯的劍士把刀舉在右耳邊，對面圍著十幾個鬼。）'), say('kg_togo', '哪一個最強？出來。我只打一個。'), say('oni_man', '這傢伙從早上就站在這裡……'),
        蒼('你在幹什麼？'), say('kg_togo', ks('togo').road ? '……是你。我在修行。我的劍只有一刀。我想知道這一刀，砍不砍得過鬼。' : '修行。我的劍只有一刀。我想知道這一刀，砍不砍得過鬼。'), say('oni_elder', '人類，我們現在不想打架。'), say('kg_togo', '……那我等。等到有人想打。')], () => { clearNpc(); done(); })),
      done => npc('togo', -1.6, 0.2, H.face).then(() => dlg([Object.assign(nar('（夜裡，黃泉兵從地底冒出來，包圍了鬼族的坡道。）'), { sky: 'n' }), say('oni_man', '是黃泉的兵！怎麼會在這裡……'), say('kg_togo', '（舉刀）這些可以砍嗎？'), 蒼('可以。'), say('kg_togo', '好。')],
        () => waves([[['yomigun'], 4], [['yomigun'], 5], [['yomigun'], 5]], () => dlg([say('oni_elder', '……人類。謝謝。'), say('kg_togo', '不用謝。我只是想砍。'), say('oni_elder', '（笑）這種人類，比較好懂。')], () => { clearNpc(); done(); }), 'w')))],
    duel: { open: '示現流沒有第二刀。我砍下去，你要不躲開，要不就接住。', post: [say('kg_togo', '……接住了。'), say('kg_togo', '我回薩摩以後，要跟大家說：兩岸城有個人，接住了我的刀。'), LEARN('雲耀', '東郷重位')] } };
  /* 一個都不能殺：倒了就算數；還對著倒下的人揮刀，石舟齋會攔下來 */
  let NK = null; function noKill(on) { if (!on) { const n = NK ? NK.n : 0; NK = null; return n; } NK = { n: 0, cd: 0, down: [], seen: 0 }; if (G.QSTAGE && G.QSTAGE.tick) G.QSTAGE.tick(() => { const z = NK; if (!z) return false; if (z.cd > 0) z.cd--; if (G.DLG.active()) return; const H = G.H;
      for (const e of G.E) if (e.kgS === 'nk' && e.st === 'dead' && !e._nk) { e._nk = 1; z.down.push({ x: e.x, y: e.y, t: G.t, u: e.type }); G.UI.toast('倒下了一個'); }
      const atk = H.act && H.st === 'act' || H.st === 'atk'; if (atk && !z.was && z.cd <= 0) { const k = K(H.y), near = z.down.some(d => G.t - d.t > 34 && Math.hypot(d.x - H.x, (d.y - H.y) * 1.4) < k * 1.3 && (d.x - H.x) * H.face > -k * 0.2), foe = G.E.some(e => e.st !== 'dead' && e.hp > 0 && !e.ally && !(e.delay > 0) && Math.hypot(e.x - H.x, (e.y - H.y) * 1.4) < k * 2.4);
        if (near && !foe) { z.n++; z.cd = 200; G.DLG.start(z.n === 1 ? [nar('（石舟齋的手，按在你的刀背上。）'), say('kg_sekishusai', '夠了。他已經倒了。')] : [say('kg_sekishusai', '砍下去很快。收回來，才要練。')]); } } z.was = atk; }); }
  ST.sekishusai = { ch: 6, rank: 3, by: '千鶴', rumor: '參道旁的村子被山賊佔了，可是聽說有個老先生一個人進村，一刀都沒拔。', maps: ['W_R06_01', 'W_R06_06'],
    scene: [
      done => npc('sekishusai', 2.2, 0).then(() => dlg([nar('（參道旁的村口，山賊拿著刀，一個灰髮老人空著手走過去。）'), say('bandit_man', '老頭子，回去！'), say('kg_sekishusai', '村裡有孩子在哭。我進去看看。'), say('bandit_man', '（揮刀）找死！'),
        nar('（老人側身，一手抓住對方手腕。刀掉在地上。）'), say('kg_sekishusai', '刀太重了。拿著累，就放下吧。'), 蒼('你一個人進去？'), say('kg_sekishusai', '裡面有三十幾個人。殺了他們很簡單，可是他們也有家人。'), say('kg_sekishusai', ks('sekishusai').road ? '年輕人，又要麻煩你了。跟上次一樣，一個都不能殺。' : '年輕人，你願意幫我嗎？條件是：一個都不能殺。')], () => { clearNpc(); done(); })),
      done => npc('sekishusai', -1.5, 0.2, H.face).then(() => dlg([say('kg_sekishusai', '記得，打倒就好。')], () => { noKill(1); waves([[['nobushi', 'bushi'], 4], [['nobushi', 'yaribushi'], 5], [['bushi', 'nobushi', 'yaribushi'], 5]],
        () => { const bad = noKill(0); dlg([nar('（被打倒的山賊一個個跪在地上。）'), say('bandit_boss', '你們……為什麼不殺我？'), say('kg_sekishusai', '因為你還能種田。村子的田荒了一年，需要人手。'), say('bandit_boss', '……'), say('kg_sekishusai', '刀放下，鋤頭拿起來。秋天的時候，我來看看收成。')].concat(bad ? [] : [say('kg_sekishusai', '……你收得很好。誰教的？')]), () => { clearNpc(); done(); }); }, 'nk'); }))],
    duel: { open: '我不拔刀。你只要讓我拔刀，就算你贏。', post: [say('kg_sekishusai', '（拔刀，又收回）……被你逼出來了。'), say('kg_sekishusai', '三十年前，有個人也這樣逼我拔刀。我輸了，跟他學了一輩子。'), say('kg_sekishusai', '他叫上泉信綱。以後你要是遇到他，替我問聲好。'), LEARN('奪刀', '柳生石舟齋')] } };
  ST.kojiro = { ch: 7, rank: 3, by: '千鶴', rumor: '有個背著很長的刀的劍士，替鐵藏的人當保鏢，晚上在布街押貨。', maps: ['W_R07_03', 'W_R07_07'],
    scene: [
      done => npc('kojiro', 2.6, -0.2).then(() => dlg([Object.assign(nar('（夜裡的布街，鐵藏的手下押著一車貨，旁邊跟著一個背著長刀的年輕劍士。）'), { sky: 'n' }), say('foe_man', '小次郎大人，有人跟過來了！'), say('kg_kojiro', '……看到了。'),
        say('kg_kojiro', ks('kojiro').road ? '……是你。原來你是玄武館的。' : '你是玄武館的？玄齋的弟子？'), 蒼('你為什麼替鐵藏做事？'), say('kg_kojiro', '錢多。而且他說，跟著他，就能遇到我想打的人。'), say('kg_kojiro', '讓開。我今天只收保鏢的錢，不想殺人。')],
        () => waves([[['ashigun', 'bushi'], 4], [['ashigun', 'yaribushi'], 5]], () => dlg([say('kg_kojiro', '（沒出手，看完全場）……不錯。改天，我們單獨打一場。')], () => { clearNpc(); done(); }), 'w'))),
      done => npc('kojiro', 2.4, 0).then(() => dlg([say('kg_kojiro', '我等你很久了。'), say('kg_kojiro', '這把刀叫物干竿，比一般的刀長一尺。很多人說太長，用不了。'), say('kg_kojiro', '我說，用不了，是因為他們太慢。')], () => { clearNpc(); done(); }))],
    duel: { open: '燕子飛下來，再飛上去。看你接不接得住。', post: [say('kg_kojiro', '（跪下）……接住了第二刀。'), say('kg_kojiro', '你不是我在等的人。可是你很強。'), 蒼('你在等誰？'), say('kg_kojiro', '一個說要跟我決鬥、卻一直沒來的人。宮本武藏。'),
      say('kg_kojiro', '鐵藏的錢，我不要了。告訴他，我走了。'), LEARN('燕返', '佐佐木小次郎')] } };
  ST.musashi = { ch: 8, rank: 3, need: () => !!ks('kojiro').won, by: '堅田', rumor: '吉岡一門的人在城裡到處找一個叫宮本武藏的人。……聽說他往山路的宿場去了。', maps: ['W_R08_04', 'W_R02_02'],
    scene: [
      done => npc('musashi', 2.4, 0).then(() => dlg([nar('（宿場外，一群穿著柿色衣服的劍士包圍了一個頭髮蓬亂的劍士。）'), say('yoshioka_man', '宮本武藏！你打敗了清十郎師兄、打斷傳七郎師兄的手，今天吉岡一門跟你算帳！'),
        say('kg_musashi', '……我只是跟他們比試。他們輸了。'), say('yoshioka_man', '上！'), say('kg_musashi', ks('musashi').road ? '（看見蒼真）……飯糰的那個。你，要幫哪一邊？' : '（看見蒼真）你，要幫哪一邊？'),
        { choice: [{ label: '幫武藏', then: [] }, { label: '叫雙方住手', then: [say('yoshioka_man', '外人閉嘴！')] }] }],
        () => waves([[['bushi', 'yaribushi'], 4], [['bushi', 'nobushi'], 5], [['yaribushi', 'bushi', 'nobushi'], 5]], () => dlg([say('kg_musashi', '一對幾十個，本來就打得贏。只是會累。'), say('kg_musashi', '謝了。我要去海島，有人在等我。'), 蒼('佐佐木小次郎？'), say('kg_musashi', '……你認識他？')], () => { clearNpc(); done(); }), 'w'))),
      done => Promise.all([npc('kojiro', 2.6, -0.2), npc('musashi', 1.2, 0.3, H.face)]).then(() => dlg([nar('（海邊的沙灘。小次郎站著，物干竿已經出鞘。）'), say('kg_kojiro', '武藏。你遲到了兩個時辰。'),
        nar('（小船靠岸。武藏手裡拿的不是刀，是一支削過的船槳。）'), say('kg_musashi', '抱歉。我在船上削這個。'), say('kg_kojiro', '……船槳？你在看不起我？'), say('kg_musashi', '沒有。這支比你的刀長一點。'),
        say('kg_kojiro', '（甩掉刀鞘）受死吧！'), say('kg_musashi', '小次郎，你把鞘丟了。不打算收刀了嗎？'),
        act(() => { const [a, b] = KD.U.ppl; if (a && b) { U.setE(null); beam(a.x, a.y - K(a.y) * 0.6, b.x, b.y - K(b.y) * 0.6, 5, '255,240,210', 20); flash(2); G.slowT = 34; SC.shake = 6; } }),
        nar('（燕返落下。武藏退了半步，船槳劈下。小次郎倒在沙上。）'), say('kg_kojiro', '（倒在沙上）……又輸了。'), say('kg_musashi', '你還活著。我不想殺你。'), say('kg_kojiro', '為什麼？'),
        say('kg_musashi', '上一次……我故意遲到，是想讓你急。我怕你。'), say('kg_musashi', '這次，我只是想用自己的方法贏你。'), say('kg_kojiro', '（看著天空，笑了）……原來你也會怕。'), say('kg_kojiro', '那我等的這幾年，不算白等。'), say('kg_musashi', '（轉向蒼真）接下來，換你。')],
        () => { clearNpc(); done(); }))],
    duel: { open: '我用兩把刀。你看好，兩把是一起的。', post: [say('kg_musashi', '（收刀）我輸了。'), say('kg_musashi', '我一個人打了六十幾場，從來沒輸。也從來沒有人跟我一起吃過飯。'), say('kg_musashi', '你身邊的人很多。……這就是你贏的原因吧。'), LEARN('二天', '宮本武藏')] } };
  ST.nobutsuna = { ch: 10, rank: 5, by: '玄齋', rumor: '……有個老朋友要來。這次，你也在旁邊看著。', maps: ['T_dojo'],
    scene: [
      done => npc('nobutsuna', 2.2, 0).then(() => dlg([nar('（玄武館門口，一位穿深藍和服的老人。）'), say('kg_nobutsuna', '玄齋在嗎？'), say('dj_shinpachi', '請、請問是哪位？'), say('kg_nobutsuna', '老朋友。他會知道的。'),
        say('dj_gensai|玄齋', '（走出來，停住）……信綱先生。'), say('kg_nobutsuna', '三十年了。你的道場，比我想的大。'), say('dj_gensai|玄齋', '先生來，是為了什麼？'), say('kg_nobutsuna', '聽說你收了一個有趣的徒弟。')].concat(ks('sekishusai').won ? [
          act(() => npc('sekishusai', -1.6, 0.3, H.face)), say('kg_sekishusai', '信綱先生！'), say('kg_nobutsuna', '宗嚴，你也來了。'), say('kg_sekishusai', '三十年前，我輸給您。今天，請再指教一次。'), say('kg_nobutsuna', '好。用這個。'),
          nar('（信綱遞出袋竹刀。石舟齋的刀被打落，他空手抓住了信綱的袋竹刀。）'), act(() => { flash(1); G.slowT = 20; }), say('kg_nobutsuna', '……無刀取。你做到了。'), say('kg_sekishusai', '（行禮）是先生教的。'), say('kg_nobutsuna', '（轉向蒼真）接下來，換你。')]
          : [say('kg_nobutsuna', ks('nobutsuna').road ? '（轉向蒼真）原來是你。那天在海邊，我就在想是誰教的。來，讓我看看。' : '（轉向蒼真）你就是那個徒弟？來，讓我看看。')]), () => { clearNpc(); done(); }))],
    duel: { open: '劍，是用來讓人活下去的。你讓我看看，你的劍是做什麼的。', post: [say('kg_nobutsuna', '（收起袋竹刀）好劍。'), say('kg_nobutsuna', '玄齋，你教得很好。'), say('dj_gensai|玄齋', '……是他自己學的。'), say('kg_nobutsuna', '等他免許皆傳的那天，我再來。'), LEARN('活人劍', '上泉信綱')] } };
})();

/* ==========================================================================
 * 路上的變異者和劍豪 G.KENGO.ROAD（r3.844.0）
 *   ・八章各一場（2 甚助、3 卜傳、4 一刀齋、5 重位、6 石舟齋、7 小次郎、8 武藏、10 信綱），台詞：2026-12-25_0920_DIALOGUE_B2_KENGO_v1。
 *   ・時機：該章主線做到一半以後，第二次走進那一章的野外一定遇到，每章一次；沒加入道場、沒聽過傳聞也遇得到。輸了再進圖重來。
 *   ・變異的人用守護之龍的怪（fuka_*、kyocho、yoko_tora）；打倒以後人會醒。劍豪用走路圖進場，打的時候是地圖友軍（281）。
 *   ・遇過＝rpg.dojo.kgs[劍豪].road：之後他的故事第一次見面換一句（336、338 的 STORY）、道場聽傳聞多一句。
 *   ・守護之龍結束後：常見事件，變異的人和劍豪都隨機，只有打贏過的劍豪會來。
 *   ・抽選由 355 G.MYE.enter 先問這裡；「之後」的人放在 G.MYE.AF。
 * ========================================================================== */
(function bootR() {
  const KD = G.KENGO; if (!KD || !KD.ks || !G.QSTAGE || !G.QSTAGE.scene || !G.MYE || !G.MALLY || !G.QST || !G.QST.Lx) return G.WAIT(bootR, 150);
  const SC = G.SC, H = G.H, Q = G.QST, F = G.FN.flags, HK = G.FN.hhAt, ks = KD.ks, rnd = G.FN.pick;
  const say = G.FN.say, ifp = Q.ifp, elx = (n, x, y, l) => { try { G.YSK.ELFX.go({ x, y, face: 1 }, n, x, y, { g: 1 }, l || 40); } catch (_) {} };
  const near = (x, y, r) => (SC.snap && SC.snap(x, y, 'walk', r || 200)) || [x, y], inX = x => Math.max(175, Math.min(SC.def.w - 175, x)), dojo = () => { try { return !!G.DOJO.st().on; } catch (_) { return false; } };
  /* 變異的 → 醒來的樣子：[圖, 名字, 身高, 躺法] */
  const MAN = { fuka_ashigaru: ['ashigun', '足輕', 1.02, 'lie'], fuka_kikori: ['n_t_human_carrier', '樵夫', 1, 'rot'], fuka_kaji: ['n_grey_elder', '鍛冶', 1, 'rot'], fuka_sohei: ['sohei', '僧兵', 1.05, 'lie'], fuka_ryoshi: ['n_gd_ferryman', '漁夫', 1, 'rot'] };

  /* w1＝靠近時（主角還沒看清楚）、join＝劍豪進來以後、post＝打完、un／won＝還沒打過／打贏過、mob＝同伴、n＝同伴人數、boss＝帶頭的 */
  const R = {
    hayashizaki: { ch: 2, lead: 'fuka_ashigaru', mob: ['fuka_ashigaru'], n: 4, name: '足輕', w1: G.LN('338_kengo2.1'),
      join: G.LN('338_kengo2.2'),
      post: G.LN('338_kengo2.3'),
      un: G.LN('338_kengo2.4'), won: G.LN('338_kengo2.5') },
    bokuden: { ch: 3, lead: 'fuka_kikori', mob: ['fuka_kikori'], n: 4, name: '樵夫', prop: ['a/p/objs/obj_hacked_stump.webp', 46, 4, 0.9], w1: G.LN('338_kengo2.6'),
      join: G.LN('338_kengo2.7'),
      post: G.LN('338_kengo2.8'),
      un: G.LN('338_kengo2.9'), unStay: 1, won: G.LN('338_kengo2.10') },
    ittosai: { ch: 4, lead: 'fuka_kaji', mob: ['fuka_kaji'], n: 4, name: '鍛冶', spark: 1, w1: G.LN('338_kengo2.11'),
      join: G.LN('338_kengo2.12'),
      post: G.LN('338_kengo2.13'),
      un: G.LN('338_kengo2.14'), won: G.LN('338_kengo2.15') },
    togo: { ch: 5, lead: 'kyocho', mob: null, n: 1, name: '狂豬', bossK: 9, w1: G.LN('338_kengo2.16'), helper: ['n_t_human_carrier', '炭里的人'], charge: 1,
      join: G.LN('338_kengo2.17'), roar: 1,
      post: G.LN('338_kengo2.18'),
      un: G.LN('338_kengo2.19'), won: G.LN('338_kengo2.20') },
    sekishusai: { ch: 6, lead: 'fuka_sohei', mob: ['fuka_sohei'], n: 7, name: '僧兵', row: 1, w1: [...G.LN('338_kengo2.21'), ifp('shiro', '……經是倒著唸的。'), ...G.LN('338_kengo2.22')],
      join: G.LN('338_kengo2.23'),
      post: G.LN('338_kengo2.24'),
      un: G.LN('338_kengo2.25'), won: G.LN('338_kengo2.26') },
    kojiro: { ch: 7, lead: 'fuka_ryoshi', mob: ['fuka_ryoshi'], n: 4, name: '漁夫', w1: G.LN('338_kengo2.27'),
      join: G.LN('338_kengo2.28'),
      post: G.LN('338_kengo2.29'),
      un: G.LN('338_kengo2.30'), won: G.LN('338_kengo2.31') },
    musashi: { ch: 8, lead: 'yoko_tora', mob: ['fuka_ashigaru'], n: 5, name: '妖虎', bossK: 7, w1: G.LN('338_kengo2.32'),
      join: G.LN('338_kengo2.33'),
      post: G.LN('338_kengo2.34'),
      un: G.LN('338_kengo2.35'), won: G.LN('338_kengo2.36'), wonStay: 1 },
    nobutsuna: { ch: 10, lead: 'fuka_ashigaru', mob: ['fuka_sohei', 'fuka_ryoshi', 'fuka_kikori', 'fuka_kaji'], n: 4, name: '足輕', all: 1, sea: 1, maps: ['W_R10_01', 'W_R10_02', 'W_R10_03', 'W_R10_05'], alias: () => ks('nobutsuna').won ? '上泉信綱' : '老人',
      w1: G.LN('338_kengo2.37'),
      join: n => [say(n, '借過一下。（拿出一把包著皮的竹刀）'), say(n, '年輕人，你把他們攔下來。我叫醒他們。')],
      post: n => [...G.LN('338_kengo2.38'), Object.assign(say(n, '天亮了。起來。'), { sky: 'd' }), ...G.LN('338_kengo2.39'), say(n, '走了十二天，都走到同一片海。……海的那一頭，有東西在叫他們。'), ...G.LN('338_kengo2.40'), say(n, '我也不知道。（看著海）只聽得出來，它很累。')],
      un: () => G.LN('338_kengo2.41').concat(dojo() ? G.LN('338_kengo2.42') : G.LN('338_kengo2.43')), won: G.LN('338_kengo2.44') } };
  const KN = KD.NAME, NPCK = KD.NPCK;

  /* ---------- 一場 ---------- */
  function play(k, o, id, rand) { const nm = o.alias ? o.alias() : KN[k], won = !!ks(k).won, u = NPCK[k] || 'n_kg_' + k, V = v => (typeof v === 'function' ? v(nm) : v);
    G.QSTAGE.scene({ q: { id: 'road', title: '', steps: [] }, map: id, quiet: false }, S => { ST.last = k; ST.at = 'wait'; const hy = H.y, dir = H.x < SC.def.w / 2 ? 1 : -1, p = near(inX(H.x + dir * 360), hy, 260), kk = HK(p[1]), L = [], EDK = t => { const i = G.ENEMY_IDX && G.ENEMY_IDX[t], r = (i && i.ratio) || 1; return r * (G.EDK ? G.EDK({ type: t, ratio: r, r0: r }) : 1.1); };
      G.ASSET.enemies([o.lead].concat(o.mob || [])).catch(() => {}); for (const t of [o.lead].concat(o.mob || [])) if (MAN[t]) (/^n_/.test(MAN[t][0]) ? G.ANIM.load(MAN[t][0]).catch(() => {}) : G.ASSET.enemies([MAN[t][0]]).catch(() => {})); G.ANIM.load(u).catch(() => {});
      S.here(o.name, '炭里的人', '僧兵', '僧兵隊長', '漁夫', '樵夫', '鍛冶', '足輕'); const seaF = o.sea ? 1 : 0;
      const ld = S.pet(o.lead, p[0], p[1], EDK(o.lead), { face: seaF ? 1 : o.prop ? 1 : -dir, act: o.charge || seaF || o.row ? 'idle' : o.lead === 'yoko_tora' ? 'idle' : 'attack', spdK: o.lead === 'fuka_ashigaru' && !seaF ? 1.3 : 0.8 }); L.push(ld); if (o.prop) S.prop(o.prop[0], p[0] + o.prop[1], p[1] + o.prop[2], { wk: o.prop[3] });
      const spots = o.row ? [[-1, -26], [-1, 22], [-2, -26], [-2, 22], [-3, -26], [-3, 22], [-4, 0]].map(([a, b]) => [p[0] - a * dir * 56, p[1] + b]) : seaF ? [[1, 8], [2, -6], [3, 10], [-1, 6]].map(([a, b]) => [p[0] + a * 58, p[1] + b]) : null;
      if (spots) spots.forEach((q, i) => { const t = o.mob[i % o.mob.length], a = near(q[0], q[1], 60); L.push(S.pet(t, a[0], a[1], EDK(t), { face: seaF ? 1 : -dir, act: 'idle', spdK: 0.3, ph: i * 130 })); }); if (seaF || o.row) ld.spdK = 0.3;
      if (o.spark) S.every(() => { if (ld.act === 'attack' && S.t % 40 === 20) G.QSTAGE.play('x2_core', 'fx_hit_blunt', { x: ld.x + ld.face * kk * 0.6, y: ld.y - kk * 0.4, size: kk * 0.6, by: 'h', tpf: 2, add: 1 }); });
      const f = S.every(() => { if (!S.near(p[0], p[1], 3.0)) return; S.off(f); ST.at = 'talk'; S.hush(true); H.face = dir; S.cam(p[0] - dir * kk * 1.2, (p[1] + H.y) / 2);
        let hp = null; if (o.helper) hp = S.who(o.helper[0], o.helper[1], H.x - dir * 40, H.y + 26, { face: dir });
        const enter = () => { ld.act = 'idle'; ld.face = -dir; for (const n of L) n.face = -dir; if (!spots && o.mob) for (let i = 0; i < Math.min(4, o.n); i++) { const t = o.mob[i % o.mob.length], q = near(inX(p[0] + dir * (70 + i * 46)), p[1] + [-34, 26, -12, 40][i], 90), n = S.pet(t, q[0] + dir * 160, q[1], EDK(t), { face: -dir }); L.push(n); S.go(n, q[0], q[1], null, 1.7); }
          if (o.charge) { SC.shake = 6; S.go(ld, p[0] - dir * kk * 0.9, p[1], null, 3.2); }
          S.later(o.mob && !spots ? 70 : 40, () => { const kx = near(inX(H.x - dir * kk * 2.6), H.y - 10, 160), g = S.who(u, nm, kx[0], kx[1], { face: dir }); if (o.roar) S.later(20, () => { elx('howl', kx[0], kx[1] - kk, 40); SC.shake = 9; });
            const kp = near(inX(H.x + dir * kk * 0.2), H.y + (H.y > p[1] ? 30 : -30), 120); S.walk(g, kp[0], kp[1], () => S.say(V(o.join), () => battle(g, hp)), 2.2); }); };
        S.say(V(o.w1), enter); });
      function battle(g, hp) { ST.at = 'fight'; S.cam(); const gx = g.n ? [g.n.x, g.n.y] : [H.x - dir * 50, H.y]; for (const n of L) S.drop(n); S.gone(g); if (hp) S.walk(hp, H.x - dir * 300, H.y + 20, () => S.gone(hp), 2);
        const lv = Math.max((SC.def.lv || 1), (G.RPG.d().lv || 1) - 1), m = G.MALLY.spawn({ map: id, u, x: gx[0], y: gx[1], lv, hpK: 6, atkK: 1.2, leash: G.HERO_H * 12, name: nm, cl: { attack: 'atk1' } }), man = o.lead !== 'kyocho' && o.lead !== 'yoko_tora';
        const wv = o.mob ? [{ t: o.mob, n: o.n }].concat(o.all || o.row ? [] : [{ t: o.mob, n: 3 }]) : [{ t: [o.lead], n: 0 }], last = wv[wv.length - 1]; Object.assign(last, { elite: o.name, eliteT: o.lead, eliteSub: '', eliteK: o.bossK || 4 });
        S.fight(man ? '變異的人' : o.name, wv, () => { const i = G.MALLY.list.indexOf(m); if (i >= 0) G.MALLY.list.splice(i, 1); after(gx, m); });
        if (o.all || o.row) { const seen = new Set(), h = S.every(() => { for (const e of G.E) if (e.hwq && !e.elite && !seen.has(e)) { seen.add(e); e.hp = e.hpMax = Math.round(e.hpMax * 1.8); } }); void h; } }
      function after(gx, m) { ST.at = 'post'; const c = near(inX(H.x + dir * kk * 1.5), H.y - 6, 200), D = []; const put = (t, x, y) => { const M = MAN[t], q = near(x, y, 80), n = S.pet(M[0], q[0], q[1], M[2], M[3] === 'lie' ? { lie: 1, face: -dir } : { rot: 1.45, act: 'idle', spdK: 0.1, face: -dir }); D.push(n); elx('holy_glint', q[0], q[1] - 10, 50); return n; }, up = n => { n.lie = 0; n.rot = 0; n.act = 'idle'; n.spdK = 1; n.face = H.x < n.x ? -1 : 1; };
        const T = o.lead === 'kyocho' ? [] : o.lead === 'yoko_tora' ? ['fuka_ashigaru', 'fuka_ashigaru', 'fuka_ashigaru'] : o.all ? [o.lead].concat(o.mob) : o.row ? Array(6).fill(o.lead) : [o.lead, o.mob[0], o.mob[0]]; T.forEach((t, i) => put(t, c[0] + dir * [0, 62, 120, 176, 90, 150][i], c[1] + [0, -26, 18, -10, 40, 52][i]));
        let bz = null; if (o.lead === 'kyocho' || o.lead === 'yoko_tora') bz = S.pet(o.lead, c[0] + dir * (o.lead === 'yoko_tora' ? 40 : 10), c[1] - 24, EDK(o.lead), { face: -dir, lie: o.lead === 'kyocho' ? 1 : 0, dye: o.lead === 'kyocho' ? 'rgb(126,88,56)' : 'rgb(196,122,48)' });
        const g = S.who(u, nm, m.x || gx[0], m.y || gx[1], { face: dir }), gp = near(inX(H.x - dir * kk * 0.7), H.y + 10, 120); S.walk(g, o.all ? c[0] - dir * 30 : gp[0], o.all ? c[1] + 10 : gp[1], () => S.face(g, dir), 1.8); S.cam((H.x + c[0]) / 2, H.y - 10);
        S.later(70, () => { const P = V(o.post), first = P.slice(0, 1), rest = P.slice(1); const go = () => S.say(first, () => {
              if (bz && o.lead === 'kyocho') { bz.lie = 0; [0, 1, 2].forEach(i => { const q = S.pet('kyocho', c[0] + dir * 260, c[1] - 10 + i * 16, EDK('kyocho') * 0.34, { face: -dir, dye: 'rgb(150,104,62)' }); S.go(q, c[0] + dir * (52 + i * 26), c[1] - 6 + i * 14, () => { q.hop = 2; }, 2.2); D.push(q); }); }
              else if (bz) S.off2(bz, dir, null, 5); for (const n of D) if (n !== bz && !n.dye) up(n);
              S.later(bz ? 80 : 36, () => S.say(rest, () => tail(g, D, bz))); });
          if (o.all) { let i = 0; const tap = () => { if (i >= D.length) return S.later(20, go); const n = D[i++]; S.walk(g, n.x - 26, n.y + 4, () => { S.do(g, 'atk1'); S.later(16, () => { G.QSTAGE.play('x2_core', 'fx_hit_blunt', { x: n.x, y: n.y - 14, size: kk * 0.5, by: 'h', tpf: 2 }); up(n); tap(); }); }, 3); }; tap(); } else go(); }); }
      function tail(g, D, bz) { const w9 = won ? o.won : o.un, stay = won ? o.wonStay : o.unStay; if (k === 'musashi') { const n = D[0], q = near(n.x - dir * 24, n.y + 6, 60); S.prop('a/ic2/gift_onigiri.webp', q[0], q[1], { wk: 0.42 }); }
        S.say(V(w9), () => { S.cam(); ks(k).road = 1; if (rand) ST.rand = k; G.SAVE.markDirty(); G.EV.H.reward({ lv: SC.def.lv || 1 }, 3, 2); if (!stay) S.later(20, () => S.walk(g, inX(H.x - dir * 520), H.y + 10, () => S.gone(g), 2));
          D.forEach((n, i) => S.later(60 + i * 14, () => { if (!stay) S.off2(n, dir, null, 5); })); void bz; S.later(stay ? 260 : 220, () => { ST.at = 'end'; S.end(); }); }); } }); }

  /* ---------- 守護之龍之後：隨機 ---------- */
  const RD = { hayashizaki: ['刀我來打掉。', '學生還在等我。'], bokuden: ['又是這個啊。慢慢來。', '下次換你請我喝茶。'], ittosai: ['哈！算我一個！', '痛快！走了！'], togo: ['退後。我要喊了。', '……喉嚨有點痛。'], sekishusai: ['老規矩，一個都不能殺。', '都平安。那就好。'], kojiro: ['又擋路。', '不用謝。'], musashi: ['……我剛好路過。', '有飯糰的話，我可以留下來。'], nobutsuna: ['你攔住，我叫醒。', '你越來越不需要我了。'] };
  const WAKE = ['我夢到一條龍。牠一直跟我說對不起。', '夢裡有人在唱歌哄孩子睡覺。……我也跟著睡著了。', '我在這裡站多久了？……糟了，家裡的火沒關！'];
  function random(id) { const W = Object.keys(RD).filter(k => ks(k).won); if (!W.length) return false; const k = rnd(W), t = rnd(Object.keys(MAN)), nm = MAN[t][1], ln = RD[k];
    play(k, { ch: 0, lead: t, mob: [t], n: 4, name: nm, w1: G.LN('338_kengo2.45'), join: [say(KN[k], ln[0])], roar: k === 'togo', post: [...G.LN('338_kengo2.46'), say(nm, rnd(WAKE))], won: [say(KN[k], ln[1])], un: [], spark: t === 'fuka_kaji' }, id, 1); return true; }

  /* ---------- 時機 ---------- */
  const half = ch => { const M = Q.L.filter(q => q.main && q.ch === ch); if (!M.length) return false; return M.filter(q => Q.isDone(q.id)).length >= Math.ceil(M.length / 2); }, ST = {};
  const go = (f, id, n) => { if (SC.id !== id) return; if (SC.trans || G.DLG.active() || G.mode !== 'play' || (G.HUB && G.HUB.card)) return n < 60 ? G.STORY.later(10, () => go(f, id, n + 1)) : 0; if (G.QSTAGE.Z || KD.on || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done)) return; f(); };
  function enter(id) { if (!G.MYE.okMap(id)) return false; const g = G.MYE.grp(id); if (ST.force) { const k = ST.force; ST.force = null; G.STORY.later(46, () => go(() => (k === 'rand' ? random(id) : play(k, R[k], id)), id, 0)); return true; }
    const k = Object.keys(R).find(k => R[k].ch === g); if (k && !ks(k).road && (!R[k].maps || R[k].maps.includes(id)) && half(g)) { const s = ks(k); s.rn = (s.rn || 0) + 1; G.SAVE.markDirty(); if (s.rn >= 2) { G.STORY.later(46, () => go(() => play(k, R[k], id), id, 0)); return true; } }
    if (F().dr_done && typeof g === 'number' && Math.random() < 0.08) { G.STORY.later(46, () => go(() => random(id), id, 0)); return true; } return false; }

  /* 之後：在那一帶遇得到醒來的人 */
  const af = (k, map, u, name, at, L) => G.MYE.AF.push({ id: 'rd_' + k, ok: () => !!ks(k).road, map, u, name, at, L: [L] });
  af('hayashizaki', 'T_ashihomura', 'n_t_human_guard', '足輕', [180, 40], '手好了。現在拔刀之前，我會先數到三。'); af('bokuden', 'W_R03_03', 'n_t_human_carrier', '樵夫', [-160, 30], '我現在砍一棵，種兩棵。動手前先挖開來，看看根是什麼顏色。');
  af('ittosai', 'W_R04_03', 'n_grey_elder', '鍛冶', [170, 20], '現在用河水淬火。刀沒那麼硬，人比較清醒。'); af('togo', 'W_R05_01', 'n_t_human_carrier', '炭里的人', [-170, 30], '那頭山豬又來了。帶著三隻小的，在門口等剩飯。');
  af('sekishusai', 'W_R06_01', 'n_chogaku', '僧兵', [160, 20], '本堂的地板鋪了三層。……半夜還是聽得到一點。'); af('kojiro', 'T_kawagishi', 'n_gd_ferryman', '漁夫', [-190, 40], '我改在河邊撒網了。小魚就好。大的，我撈不動。');
  af('musashi', 'W_R08_04', 'n_t_human_guard', '足輕', [170, 30], '現在巡山都兩個人一組。看到縫，就跑。'); af('nobutsuna', 'W_R10_01', 'n_t_human_carrier', '樵夫', [-170, 30], '我們五個約好了，明年再來這裡吃烤魚。這次，慢慢走過來。');

  /* ---------- 地圖偶遇（r3.846.0）：打贏過的劍豪，八位各一種 ----------
   *   跟地圖事件一起抽（355 G.MYE.BL：看過次數少的先來，不會連續同一位）；正在做他的後續故事時不出現。台詞：2026-12-25_1855_DIALOGUE_B4_KENGO_AFTER_v1 第十節。 */
  { const X9 = G.MYE.X, QP = (...a) => G.QSTAGE.play(...a), OBJ = G.FN.objImg, W9 = n => t => say(n, t), again = (S, e, g, w) => X9.fin(S, e, { again: 1, gift: g, q: 0, wait: w === undefined ? 90 : w });
    const bub = (x, y, t, life) => { try { G.AMB.bubble({ x, y, r: 1, un: { refH: 100 }, fly: 0 }, t, life || 60); } catch (_) {} }, at9 = (d, dy) => { const dir = H.x < SC.def.w / 2 ? 1 : -1; return near(inX(H.x + dir * d), H.y + (dy || 0), 220).concat(dir); };
    const come = (S, x, y, r, cb) => { const f = S.every(() => { if (S.near(x, y, r)) { S.off(f); S.hush(true); H.face = x < H.x ? -1 : 1; cb(); } }); };
    const mt = (k, run, maps) => G.MYE.BL.push({ id: 'mt_' + k, g: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], can: id => !!ks(k).won && !Q.active('kga_' + k) && (!maps || maps.includes(id)), run });
    const bye = (S, h, dir, after) => S.later(30, () => S.walk(h, inX(H.x + dir * 560), H.y + 10, () => { S.gone(h); after && after(); }, 1.8));

    mt('hayashizaki', (S, e) => { const [x, y, dir] = at9(300, -6), 甚 = W9('林崎甚助'), U9 = NPCK.hayashizaki; let h = S.who(U9, KN.hayashizaki, x, y, { face: -dir }), t = 0; const f = S.every(() => { if (++t % 110 === 30) { S.do(h, 'iai_draw'); S.later(12, () => { elx('leaf_smoke', x - dir * 40, y - HK(y) * 0.7, 34); elx('cross_cut', x - dir * 40, y - HK(y) * 0.6, 22); }); } });
      come(S, x, y, 2.6, () => { S.off(f); X9.ask(S, G.LN('338_kengo2.47'), [['好', [], () => { S.gone(h); KD.start('hayashizaki', { di: 1, hpk: 0.2, spar: w => { h = S.who(U9, KN.hayashizaki, near(inX(H.x + dir * 90), H.y, 120)[0], H.y, { face: -dir }); S.say([甚(w ? '……手上的力氣比上次輕。是好事。' : '你剛才在想別的事。')], () => { bye(S, h, dir); again(S, e, w ? 1.6 : 0.6, 200); }); } }); }], ['今天趕路', G.LN('338_kengo2.48'), () => again(S, e, 0)]]); }); });

    mt('bokuden', (S, e) => { const [x, y, dir] = at9(440, 0), 卜 = W9('塚原卜傳'), q = near(inX(H.x + dir * 90), H.y + 26, 120), h = S.who(NPCK.bokuden, KN.bokuden, q[0], q[1], { face: -dir }); G.ASSET.enemies(['sanzoku']).catch(() => {}); S.here('山賊'); const loot = S.prop('a/p/objs/camp_ban_loot.webp', x, y - 4, { wk: 1.0 }), B = [[-84, -10, 1], [-66, 34, 1], [80, -14, -1], [72, 32, -1], [4, 48, 1]].map(([a, b, f]) => { const z = near(x + a, y + b, 60); return S.pet('sanzoku', z[0], z[1], X9.kOf('sanzoku'), { face: f }); });
      come(S, q[0], q[1], 1.9, () => { S.cam((H.x + x) / 2, y - 30); X9.ask(S, G.LN('338_kengo2.49'), [
        ['走過去，站在他們旁邊', [], () => { const z = near(x - dir * 34, y + 40, 60); H.x = z[0]; H.y = z[1]; H.face = dir; S.cam(x, y - 30); B.forEach(n => { n.face = H.x < n.x ? -1 : 1; n.hop = 1; }); S.later(30, () => S.say(G.LN('338_kengo2.50'), () => { B.forEach((n, i) => S.later(i * 6, () => S.off2(n, dir, null, 5))); S.walk(h, x - dir * 90, y + 20, () => S.say(G.LN('338_kengo2.51'), () => { S.cam(); again(S, e, 2.0); }), 2); })); }],
        ['大喊「捕快來了」', [], () => { SC.shake = 3; B.forEach((n, i) => S.later(i * 4, () => { n.hop = 1; S.off2(n, dir, null, 7); })); S.later(70, () => S.say(G.LN('338_kengo2.52'), () => { S.cam(); again(S, e, 1.4); })); }],
        ['拔刀', [], () => { S.cam(); B.forEach(S.drop); S.fight('山賊', [{ t: ['sanzoku'], n: 5 }], () => S.say(G.LN('338_kengo2.53'), () => again(S, e, 1))); }]]); }); void loot; });

    mt('ittosai', (S, e) => { const [x, y, dir] = at9(380, -20), 刀 = W9('伊東一刀齋'), F9 = X9.foes(), r = S.pet('n_kg_ittosai_rest', x, y, 1.047, { act: 'idle', face: 1 }), B = [[-150, 0, 1], [-120, 52, 1], [150, 4, -1], [118, 54, -1], [6, 66, 1]].map(([a, b, f], i) => { const z = near(x + a, y + b, 60), t = F9[i % F9.length]; return S.pet(t, z[0], z[1], X9.kOf(t), { face: f }); }); let zt = 0; const f = S.every(() => { if (++zt % 120 === 20) bub(x - 60, y - 34, 'Zzz……', 90); }); S.here('伊東一刀齋');
      come(S, x, y, 3.6, () => { S.off(f); S.cam(x - dir * 60, y - 40); const go = () => { S.cam(); B.forEach(S.drop); S.fight('妖怪', [{ t: F9, n: 6 }], () => { r.act = 'wake'; r.ph = -G.t * 16.7; S.cam(x - dir * 40, y - 40); S.later(80, () => S.say(G.LN('338_kengo2.54'), () => { S.cam(); again(S, e, 1.6); })); }); };
        X9.ask(S, G.LN('338_kengo2.55'), [['叫他起來', G.LN('338_kengo2.56'), go], ['不吵他', [], go]]); }); });

    mt('togo', (S, e) => { const [x, y, dir] = at9(320, 0), 重 = W9('東郷重位'), k = HK(y); let post = S.prop(OBJ('tategi'), x + dir * 54, y - 2, { wk: 0.4 }), t = 0; const h = S.who(NPCK.togo, KN.togo, x, y, { face: dir }), chip = () => { QP('x2_core', 'fx_hit_blunt', { x: post.x - dir * 10, y: y - k * 0.6, size: k * 0.6, by: 'h', tpf: 2 }); QP('x2_core', 'fx_dust', { x: post.x, y, size: k * 0.5, by: 'w', tpf: 3, a: 0.6 }); }, f = S.every(() => { if (++t % 54 === 20) { S.do(h, 'atk1'); S.later(12, chip); } });
      come(S, x, y, 2.5, () => { X9.ask(S, G.LN('338_kengo2.57'), [
        ['幫他數', [], () => { let i = 0; const N = ['一', '二', '三', '……三十五', '三十六', '三十八', '……九十七']; const g = S.every(() => { if (S.t % 26 === 0 && i < N.length) bub(H.x, H.y, N[i++], 26); if (i >= N.length && S.t % 26 === 25) { S.off(g); S.off(f); S.say(G.LN('338_kengo2.58'), () => again(S, e, 1.2)); } }); }],
        ['跟他一起砍', [], () => { S.off(f); S.hush(true); let n = 0; const m = S.pt('chop', post.x + dir * 40, y + 6, '砍木樁', () => { n++; S.cut(post.x, y, 0.6); chip(); S.do(h, 'atk1'); m.label = '砍木樁　' + n + '／10'; if (n < 10) return; S.rm('chop'); S.drop(post); post = S.prop(OBJ('tategi_worn'), x + dir * 54, y - 2, { wk: 0.4 }); QP('x2_core', 'fx_dust', { x: post.x, y, size: k * 1.4, by: 'w', tpf: 3, a: 0.8 }); SC.shake = 5; S.later(40, () => S.say(G.LN('338_kengo2.59'), () => again(S, e, 1.6))); }, { obj: null }); m.label = '砍木樁　0／10'; }]]); }); });

    mt('sekishusai', (S, e) => { const [x, y, dir] = at9(340, 0), 石 = W9('柳生石舟齋'), 甲 = W9('挑夫甲'), 乙 = W9('挑夫乙'), a = S.who('n_t_human_carrier', '挑夫甲', x - 26, y, { face: 1 }), b = S.who('n_p_heihachi', '挑夫乙', x + 26, y + 2, { face: -1 }), pa = S.prop(OBJ('peddler_basket'), x - 78, y + 14, { wk: 0.42 }), pb = S.prop(OBJ('fish_basket'), x + 80, y + 14, { wk: 0.42 }), q = near(x - dir * 120, y - 34, 90), h = S.who(NPCK.sekishusai, KN.sekishusai, q[0], q[1], { face: dir }); let t = 0; const f = S.every(() => { t++; const s = Math.sin(t * 0.35) * 5; if (a.n) a.n.x = x - 22 + s; if (b.n) b.n.x = x + 22 + s; if (t % 60 === 10) QP('x2_core', 'fx_dust', { x, y: y + 4, size: HK(y) * 0.7, by: 'w', tpf: 3, a: 0.5 }); });
      come(S, x, y, 2.8, () => { S.cam(x - dir * 40, y - 40); X9.ask(S, G.LN('338_kengo2.60'), [
        ['問他們在吵什麼', G.LN('338_kengo2.61'), () => { S.off(f); if (a.n) a.n.x = x - 34; if (b.n) b.n.x = x + 34; S.later(24, () => S.say(G.LN('338_kengo2.62'), () => { S.go(pa, x + 80, y + 20, null, 2); S.go(pb, x - 78, y + 8, null, 2); end9(); })); }],
        ['站到兩個人中間', [], () => { S.off(f); if (a.n) a.n.x = x - 48; if (b.n) b.n.x = x + 48; H.x = x; H.y = y + 1; H.face = -1; S.later(16, () => S.say(G.LN('338_kengo2.63'), end9)); }]]);
        const end9 = () => S.later(50, () => S.say(G.LN('338_kengo2.64'), () => { S.cam(); S.walk(a, inX(x + dir * 520), y, null, 1.6); S.walk(b, inX(x - dir * 520), y + 14, null, 1.6); again(S, e, 1.6, 150); })); }); });

    mt('kojiro', (S, e) => { const [x, y, dir] = at9(320, -40), 次 = W9('佐佐木小次郎'), h = S.who(NPCK.kojiro, KN.kojiro, x, y, { face: dir }), d9 = Q.isDone('kga_kojiro'); G.ANIM.load('n_a_sparrow').catch(() => {}); const bd = S.pet('n_a_sparrow', x + dir * 74, y - 12, 0.22, { face: -dir });
      come(S, x, y, 2.4, () => S.say(G.LN('338_kengo2.65'), () => { bd.act = 'fly'; let t = 0; const f = S.every(() => { t++; bd.z = (bd.z || 0) + 2; bd.x += dir * 2.4; bd.a = Math.max(0, 1 - t / 70); if (t > 70) { S.off(f); S.drop(bd); } }); S.later(60, () => { if (d9) return S.say(G.LN('338_kengo2.66'), () => { const z = near(inX(x - dir * 40), y - 60, 200); bub(z[0], z[1] - 10, 'Zzz……', 110); S.later(70, () => S.say(G.LN('338_kengo2.67'), () => again(S, e, 1.4))); });
        X9.ask(S, G.LN('338_kengo2.68'), [['還沒', G.LN('338_kengo2.69'), () => again(S, e, 1.2)], ['他大概又睡過頭了', G.LN('338_kengo2.70'), () => again(S, e, 1.2)]]); }); })); }, ['W_R02_01', 'W_R02_02', 'W_R02_04', 'W_R02_06', 'W_R05_03', 'W_R07_07', 'W_R10_01', 'W_R10_02', 'W_R10_05', 'W_R10_07']);

    mt('musashi', (S, e) => { const [x, y, dir] = at9(320, 0), 武 = W9('宮本武藏'), m = S.pet('n_kg_musashi_rest', x + dir * 50, y, 1, { act: 'idle', face: -dir }); S.prop(OBJ('onigiri_fire'), x - dir * 24, y + 8, { wk: 0.72 }); S.here('宮本武藏');
      const eat = () => { H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.3); elx('shrine_heal', H.x, H.y, 50); m.act = 'idle'; again(S, e, 1.2, 130); };
      come(S, x, y, 2.3, () => { m.act = 'offer'; m.ph = -G.t * 16.7; X9.ask(S, G.LN('338_kengo2.71'), [['好，一起吃', G.LN('338_kengo2.72'), eat], ['我有帶鹽', G.LN('338_kengo2.73'), eat]]); }); });

    mt('nobutsuna', (S, e) => { const x = 1130, y = 600, 信 = W9('上泉信綱'), 甲 = W9('農夫甲'), 乙 = W9('農夫乙'), h = S.who(NPCK.nobutsuna, KN.nobutsuna, x, y, { face: -1 }), a = S.who('n_p_heihachi', '農夫甲', x - 76, y + 8, { face: 1 }), b = S.who('n_t_human_carrier', '農夫乙', x + 76, y + 8, { face: -1 }), bowl = S.prop(OBJ('banquet_guest_table'), x, y + 22, { wk: 0.62 }); void bowl; let t = 0; const f = S.every(() => { if (++t % 150 === 30) bub(x - 76, y, '我的田先放水！', 80); if (t % 150 === 100) bub(x + 76, y, '我的田先！', 80); });
      come(S, x, y, 2.9, () => { S.off(f); S.say(G.LN('338_kengo2.74'), () => { S.pt('door', 566, 548, '借碗筷', () => { S.rm('door'); G.AU && G.AU.sfx && G.AU.sfx('ui'); let c9 = S.prop(OBJ('banquet_food_tray'), H.x, H.y, { wk: 0.26 }); S.every(() => { c9.x = H.x + H.face * 20; c9.y = H.y + 1; c9.bob = -HK(H.y) * 0.45; }); S.bub(h, '這邊！', 120); come(S, x, y, 2.4, () => { S.drop(c9); S.prop(OBJ('banquet_food_tray'), x - 44, y + 26, { wk: 0.24 }); S.prop(OBJ('banquet_food_tray'), x + 44, y + 26, { wk: 0.24 }); S.say(G.LN('338_kengo2.75'), () => again(S, e, 1.8, 140)); }); }, { obj: null }); }); }); }, ['W_R03_03']); }
  KD.ROAD = { R, enter, play, random, half, ST };
})();
}));

/* ■ 339_kengo_enemy
 * 說明    : 一、敵方劍豪（沿用 336 框架）
 *               ・吉岡清十郎（京八流）：快速袈裟連斬、京八流三連斬往前壓、突刺；側移、衝刺貼近。
 *               ・吉岡傳七郎（鐵環木刀）：體型大、走得慢；鐵環砸地（地裂、打斷）、大橫掃（身後也打得到）、蠻衝。
 *               ・小野善鬼（瓶割刀）：蠻力四連斬、抓人（撲上來抓住，摔在地上）；半血以下更快。
 *               ・根岸兔角（天狗）：天狗跳斬（地上先出落點圈，跳到你頭上劈下）、上段斬；一直跳來跳去、殘影。
 *               ・宍戶梅軒（鎖鎌）：甩鏈（鏈子飛出去，打中就把你拉過去）→ 拉回斬、旋轉鎖鏈（周身圈）；保持中距離。
 *           二、合戰守家（93_kassen）：入門後才會出現。
 *               ・第一輪：每場合戰抽一位（抽過的這一輪不再抽），第 3、6、8 波出場；第 3、6 波打到三成血撤退，第 8 波打到跪下為止；每次出場都是滿血。
 *               ・5 位都打過一輪後，第二輪起：每場抽三位（第 3、6、8 波各一位），都不撤退，血量 1.5 倍。
 *               ・討伐令指名的劍豪，下一場合戰一定出場、不撤退。打到跪下＝勝場（難度依合戰難度），道場師範處可再戰。
 *               ・只有主角對付劍豪（劍豪只追主角）；士兵、防禦物的攻擊照樣打得到他。
 *           三、小野善鬼要先打完伊東一刀齋的故事才會出現。
 * 存檔    : rpg.dojo.war = { round, used:[] }；勝場沿用 rpg.dojo.kw
 * 依賴    : 336_kengo（G.KENGO）、93_kassen（G.KASSEN）、335_dojo_board（討伐令 DJ.bdKengoWin／bdKengoWant）
 */
G.MOD(3040, '339_kengo_enemy', (function () {
  'use strict';
  const KD = G.KENGO, DJ = G.DOJO, H = G.H, SC = G.SC; if (!KD || !KD.U || !DJ) return;
  const U = KD.U, { play, faceHero, dashIn, sideStep, backStep, guardThen, arc, beam, ring, lane, ghost, spark, dust, crack, V, bubble, front, near, K, fx, TK } = U;
  const VX = () => G.VX || {}, flash = n => { if (VX().flash) VX().flash(n || 1); };
  /* r3.750.0：招式素材特效（ELFX），用出招者本人當來源（大小跟體型走） */
  const EL = (e, n, x, y, o, l) => { try { const mv0 = e.mv; e.mv = e.mv || {}; G.YSK.ELFX.go(e, n, x, y, Object.assign({ g: 1 }, o || {}), l || 40); e.mv = mv0; } catch (_) {} };
  const fwd = (e, d) => e.x + e.face * K(e.y) * d;
  const EN = { seijuro: ['吉岡清十郎', '清十郎', 1], denshichiro: ['吉岡傳七郎', '傳七郎', 1.1], zenki: ['小野善鬼', '善鬼', 1.1], tokaku: ['根岸兔角', '兔角', 1], baiken: ['宍戶梅軒', '梅軒', 1] };
  for (const k in EN) { KD.NAME[k] = EN[k][0]; KD.SHORT[k] = EN[k][1]; KD.RAT[k] = EN[k][2]; KD.FILE[k] = 'ek_' + k; KD.NPCK[k] = 'n_ek_' + k; KD.regFoe(k); }
  KD.EN = Object.keys(EN);
  const C = { sei: '255,120,90', den: '255,190,120', zen: '200,120,255', tok: '170,230,255', bai: '210,200,170' };
  const LINE = G.DATA['339_kengo_enemy'].LINE;

  /* ---------- 吉岡清十郎 ---------- */
  const M = KD.M;
  M.seijuro = { spd: 2.4, keep: 1.9, line: LINE.seijuro.mid,
    think(e) { const d = near(e) / K(e.y), r = Math.random(); if (d > 3) return r < 0.5 ? dashIn(e, () => this.kyo(e), 1.2) : this.thrust(e);
      if (r < 0.4) return this.combo(e); if (r < 0.7) return d > 1.8 ? dashIn(e, () => this.kyo(e), 1.1) : this.kyo(e); if (r < 0.85) return this.thrust(e); return sideStep(e, () => this.combo(e)); },
    combo(e) { faceHero(e); play(e, 'atk1', { ak: 1.25, mv: [[60, 300, 0.45]], hits: [{ r: 1.6, m: 0.9, fx: e => arc(e, 1.45, C.sei, { a0: -1.7, a1: 0.9, rot: 0.3 }) }], cut: 420,
      end: e => play(e, 'atk2', { ak: 1.25, mv: [[60, 300, 0.4]], hits: [{ r: 1.6, m: 0.95, fx: e => arc(e, 1.45, C.sei, { a0: 1.3, a1: -1.1, rot: -0.3 }) }], cut: 420,
        end: e => play(e, 'atk3', { ak: 1.15, mv: [[200, 500, 0.5, 0, 1]], hits: [{ r: 1.8, m: 1.2, kb: 2, fx: e => { arc(e, 1.7, C.sei, { a0: -1.8, a1: 1.4, sq: 0.4 }); SC.shake = 3; } }] }) }) }); },
    kyo(e) { faceHero(e); bubble(e, '京八流！'); play(e, 'kyo_slash', { armor: 1, mv: [[100, 1200, 2.2, 0, 1]], hits: [0, 1, 2].map(i => ({ r: 1.6, m: i < 2 ? 0.75 : 1.3, kb: i < 2 ? 0.5 : 2.5, fx: e => { if (!V(e, 'kyo', { i: i * 2, last: i === 2 })) arc(e, 1.5 + i * 0.1, C.sei, { a0: i % 2 ? 1.3 : -1.7, a1: i % 2 ? -1.1 : 0.9, rot: i % 2 ? -0.35 : 0.35 }); if (i === 2) { SC.shake = 4; G.hitstop = 4; } } })) }); },
    thrust(e) { faceHero(e); lane(e, 3.0, 0.7, 20, '255,140,110'); play(e, 'thrust', { armor: 1, mv: [[300, 700, 2.0, 0, 1]], hits: [{ r: 2.4, m: 1.6, kb: 2, fx: e => { const y = e.y - K(e.y) * 0.55; beam(e.x, y, e.x + e.face * K(e.y) * 2.5, y, 4, C.sei, 14); } }] }); },
    react(e) { if (H.act && !e.ka && front(e, 1.6) && Math.random() < 0.3) { guardThen(e, 300, e => { faceHero(e); play(e, 'counter', { ak: 1.15, hits: [{ r: 1.7, m: 1.4, kb: 2, fx: e => arc(e, 1.6, C.sei, { a0: 1.4, a1: -1.2 }) }] }); }); return true; } return false; } };

  /* ---------- 吉岡傳七郎 ---------- */
  M.denshichiro = { spd: 1.6, keep: 1.7, line: LINE.denshichiro.mid,
    think(e) { const d = near(e) / K(e.y), r = Math.random(); if (d > 3) return r < 0.5 ? this.charge(e) : null;
      if (r < 0.35) return this.combo(e); if (r < 0.65) return this.smash(e); if (r < 0.9) return this.sweep(e); return this.charge(e); },
    combo(e) { faceHero(e); play(e, 'atk1', { mv: [[60, 300, 0.3]], hits: [{ r: 1.8, m: 1.1, kb: 1, fx: e => { if (!V(e, 'blunt')) { EL(e, 'kick_impact', fwd(e, 1.0), e.y); dust(fwd(e, 1.0), e.y); } SC.shake = 3; } }], cut: 520,
      end: e => play(e, 'atk3', { armor: 1, mv: [[200, 500, 0.4]], hits: [{ r: 2.0, m: 1.5, kb: 3, fx: e => { if (!V(e, 'blunt', { last: 1 })) { EL(e, 'bone_crush', fwd(e, 1.0), e.y); crack(fwd(e, 1.0), e.y, 1.1); dust(fwd(e, 1.0), e.y, 5); } SC.shake = 6; G.hitstop = Math.max(G.hitstop || 0, 4); } }] }) }); },
    smash(e) { faceHero(e); bubble(e, '砸爛你！'); ring(e.x + e.face * K(e.y) * 1.1, e.y, 1.6, 0.2, '255,120,80', 30, 3);
      play(e, 'iron_smash', { armor: 1, mv: [[100, 450, 0.6]], hits: [{ r: 2.1, m: 2.2, kb: 2, brk: 1, fx: e => { const x = e.x + e.face * K(e.y) * 1.1; if (!V(e, 'tetsu', { x, y: e.y })) { crack(x, e.y, 2.0); EL(e, 'cart_crash', x, e.y); EL(e, 'press_dust', x, e.y, {}, 50); ring(x, e.y, 0.2, 2.0, '255,200,140', 20, 5); dust(x, e.y, 8); } SC.shake = 9; G.hitstop = Math.max(G.hitstop || 0, 7); flash(1); } }] }); },
    sweep(e) { faceHero(e); play(e, 'iron_sweep', { armor: 1, hits: [{ r: 2.3, back: 1.6, m: 1.6, kb: 3, fx: e => { if (!V(e, 'round')) { EL(e, 'cart_crash', fwd(e, 1.1), e.y); EL(e, 'cart_crash', fwd(e, -1.0), e.y); EL(e, 'tail_dust', e.x, e.y); dust(e.x, e.y, 6); } SC.shake = 5; } }] }); },
    charge(e) { faceHero(e); lane(e, 3.2, 1.0, 24, '255,150,90'); play(e, 'dash', { ak: 0.9, armor: 1, mv: [[120, 440, 3.0, (H.y - e.y) * 0.9, 1]], hits: [{ at: 300, r: 1.4, m: 1.2, kb: 3, fx: e => dust(e.x, e.y, 6) }], end: e => this.combo(e) }); },
    react(e) { return false; } };

  /* ---------- 小野善鬼 ---------- */
  M.zenki = { spd: 2.3, keep: 1.6, lowSpd: 1.2, line: LINE.zenki.mid,
    think(e) { const d = near(e) / K(e.y), r = Math.random(); if (d > 2.8) return r < 0.6 ? dashIn(e, () => this.brute(e), 1.1) : this.grab(e);
      if (r < 0.45) return this.brute(e); if (r < 0.7) return this.grab(e); return this.combo(e); },
    combo(e) { faceHero(e); play(e, 'atk1', { ak: 1.2, mv: [[60, 300, 0.5]], hits: [{ r: 1.7, m: 1.0, fx: e => arc(e, 1.6, C.zen, { a0: -1.8, a1: 0.9, sq: 0.6 }) }], cut: 430,
      end: e => play(e, 'atk2', { ak: 1.2, mv: [[60, 300, 0.45]], hits: [{ r: 1.7, m: 1.05, fx: e => arc(e, 1.6, C.zen, { a0: 1.3, a1: -1.1 }) }], cut: 430, end: e => this.brute(e) }) }); },
    brute(e) { faceHero(e); play(e, 'brute_combo', { armor: 1, mv: [[100, 1000, 2.0, 0, 1]], hits: [0, 1, 2, 3].map(i => ({ r: 1.6, m: i < 3 ? 0.65 : 1.4, kb: i < 3 ? 0.4 : 3, fx: e => { arc(e, 1.5, C.zen, { a0: i % 2 ? 1.3 : -1.8, a1: i % 2 ? -1.2 : 1.0, sq: 0.55, life: 10 }); if (i === 3) { SC.shake = 6; G.hitstop = 4; if (!V(e, 'kame', { x: e.x + e.face * K(e.y) * 0.8, y: e.y })) crack(e.x + e.face * K(e.y) * 0.8, e.y, 1.1); } } })) }); },
    grab(e) { faceHero(e); bubble(e, '抓到你了！'); lane(e, 2.6, 0.8, 22, '200,120,255');
      play(e, 'grab', { armor: 1, mv: [[200, 520, 2.2, (H.y - e.y) * 0.8, 1]], hits: [{ r: 1.4, m: 1.8, kb: 0, brk: 1, fx: e => { spark(e.x + e.face * K(e.y) * 0.5, e.y, 12); },
        onHit: e => { G.hitstop = Math.max(G.hitstop || 0, 6); V(e, 'grab', { x: H.x, y: H.y }) || EL(e, 'lightning_strike', H.x, H.y); flash(1); G.STORY.later(10, () => { H.x = e.x + e.face * K(e.y) * 0.9; SC.shake = 8; crack(H.x, H.y, 1.6); if (!V(e, 'blunt', { last: 1 })) { dust(H.x, H.y, 8); EL(e, 'cart_crash', H.x, H.y); } G.hitstop = 6; }); } }] }); },
    react(e) { if (H.act && !e.ka && front(e, 1.8) && Math.random() < 0.3) { this.brute(e); return true; } return false; } };

  /* ---------- 根岸兔角 ---------- */
  M.tokaku = { spd: 2.8, keep: 2.2, line: LINE.tokaku.mid,
    think(e) { const r = Math.random(); if (r < 0.4) return this.leap(e); if (r < 0.65) return dashIn(e, () => this.combo(e), 1.1); if (r < 0.85) return this.high(e); return backStep(e, 1.6, () => this.leap(e)); },
    combo(e) { faceHero(e); play(e, 'atk1', { ak: 1.3, mv: [[60, 300, 0.45]], hits: [{ r: 1.55, m: 0.85, fx: e => arc(e, 1.4, C.tok, { a0: -1.6, a1: 0.9 }) }], cut: 400,
      end: e => play(e, 'atk2', { ak: 1.3, mv: [[60, 300, 0.4]], hits: [{ r: 1.55, m: 0.9, fx: e => arc(e, 1.4, C.tok, { a0: 1.2, a1: -1.0 }) }], cut: 400, end: e => Math.random() < 0.6 ? backStep(e, 1.5, () => this.leap(e)) : null }) }); },
    leap(e) { faceHero(e); bubble(e, '上面！'); const tx = H.x, ty = H.y, x0 = e.x, y0 = e.y; ring(tx, ty, 1.4, 0.2, '170,230,255', 40, 3);
      V(e, 'tenUp') || EL(e, 'wing_gust', e.x, e.y); play(e, 'tengu_leap', { armor: 1, hits: [{ r: 1.3, back: 1.0, m: 1.9, kb: 2.5, brk: 1, fx: e => { if (!V(e, 'tenDn', { x: e.x, y: e.y })) { ring(e.x, e.y, 0.2, 1.8, '200,240,255', 20, 5); EL(e, 'spin_gust', e.x, e.y); EL(e, 'leaf_smoke', e.x, e.y, {}, 50); dust(e.x, e.y, 8); } SC.shake = 6; G.hitstop = 5; } }] });
      const a = e.ka; if (a) a.mv = []; e.leapF = { x0, y0, tx: tx - e.face * K(ty) * 0.3, ty, t0: G.t }; },
    leapStep(e) { const L = e.leapF; if (!L || !e.ka || e.ka.an !== 'tengu_leap') { e.leapF = null; e.lift = 0; return; } const el = (G.t - e.ka.t0) * TK * e.ka.ak, k = Math.max(0, Math.min(1, (el - 250) / 450));
      e.x = L.x0 + (L.tx - L.x0) * k; e.y = L.y0 + (L.ty - L.y0) * k; if (G.t % 3 === 0 && k > 0 && k < 1) ghost(e, 12, 1); },
    high(e) { faceHero(e); play(e, 'high_guard_cut', { armor: 1, mv: [[150, 450, 0.6]], hits: [{ r: 1.8, m: 1.5, kb: 2, fx: e => { arc(e, 1.7, C.tok, { a0: -2.2, a1: 0.7, sq: 0.8 }); G.hitstop = 3; } }] }); },
    react(e) { if (H.act && !e.ka && front(e, 1.7) && Math.random() < 0.35) { backStep(e, 1.8, () => this.leap(e)); return true; } return false; } };

  /* ---------- 宍戶梅軒 ---------- */
  const chainImg = new Image(); chainImg.src = 'a/p/kg_fx_chain.webp?v=' + (G.VER || 1);
  function chainFx(e, len, life) { const x = e.x + e.face * K(e.y) * 0.3, y = e.y - K(e.y) * 0.6, f = e.face; fx((q, c) => { if (!chainImg.complete) return; const k = q.t < life * 0.4 ? q.t / (life * 0.4) : 1 - (q.t - life * 0.4) / (life * 0.6), L = len * K(e.y) * Math.max(0, k), fr = Math.floor(q.t / 2) % 8;
      c.save(); c.translate(x, y); c.scale(f, 1); c.drawImage(chainImg, (fr % 2) * 307, Math.floor(fr / 2) * 72, 307, 72, 0, -K(e.y) * 0.2, Math.max(1, L), K(e.y) * 0.4); c.restore(); }, life);
    EL(e, 'water_jet', x, e.y, {}, life + 8); }   /* r3.750.0：鎖鏈加粗、拖水色光尾 */
  /* r3.750.0：轉鏈：鎖鏈繞身體轉一圈（同一張鎖鏈圖） */
  function chainSpin(e) { const y = e.y - K(e.y) * 0.5, life = 20; fx((q, c) => { if (!chainImg.complete) return; const a = q.t / life * Math.PI * 2.2 * e.face, L = 1.9 * K(e.y), fr = Math.floor(q.t / 2) % 8, al = q.t < life * 0.7 ? 1 : 1 - (q.t - life * 0.7) / (life * 0.3);
      c.save(); c.globalAlpha = Math.max(0, al); c.translate(e.x, y); c.scale(1, 0.45); c.rotate(a); c.drawImage(chainImg, (fr % 2) * 307, Math.floor(fr / 2) * 72, 307, 72, 0, -K(e.y) * 0.2, L, K(e.y) * 0.4); c.restore(); }, life); }
  M.baiken = { spd: 2.1, keep: 2.6, line: LINE.baiken.mid,
    think(e) { const d = near(e) / K(e.y), r = Math.random(); if (d > 4.5) return dashIn(e, null, 3.0);
      if (d > 2.0 && r < 0.55) return this.chain(e); if (d < 1.8 && r < 0.45) return this.spin(e); if (r < 0.75) return this.combo(e); return backStep(e, 1.4, () => this.chain(e)); },
    combo(e) { faceHero(e); play(e, 'atk1', { ak: 1.15, mv: [[60, 300, 0.4]], hits: [{ r: 1.7, m: 0.95, fx: e => arc(e, 1.5, C.bai, { a0: -1.6, a1: 0.9 }) }], cut: 440,
      end: e => play(e, 'atk3', { ak: 1.1, mv: [[200, 500, 0.4]], hits: [{ r: 1.9, m: 1.2, kb: 2, fx: e => { arc(e, 1.8, C.bai, { a0: -1.8, a1: 1.4, sq: 0.4 }); SC.shake = 3; } }] }) }); },
    chain(e) { faceHero(e); bubble(e, '過來！'); lane(e, 4.2, 0.6, 22, '210,200,170');
      play(e, 'chain_throw', { armor: 1, hits: [{ r: 4.3, m: 1.0, kb: 0, fx: e => V(e, 'maThr', { x: e.x + e.face * K(e.y) * 4.2, y: e.y }) || chainFx(e, 4.2, 22), onHit: e => { const tx = e.x + e.face * K(e.y) * 1.0; V(e, 'maTie', { e: H, x: H.x, y: H.y, life: 26 }) || EL(e, 'landing_splash', H.x, H.y); G.hitstop = Math.max(G.hitstop || 0, 4); for (let i = 0; i < 8; i++) G.STORY.later(i, () => { const nx = H.x + (tx - H.x) * 0.3; if (SC.walkable(nx, H.y)) H.x = nx; if (i % 3 === 0) dust(H.x, H.y); }); H.act = null; G.STORY.later(12, () => { e.ka = null; this.pull(e); }); } }] }); },
    pull(e) { faceHero(e); play(e, 'pull_cut', { armor: 1, hits: [{ r: 1.8, m: 1.6, kb: 2.5, fx: e => { arc(e, 1.7, C.bai, { a0: 1.4, a1: -1.6, sq: 0.6 }); if (front(e, 1.8)) V(e, 'maCut', { x: H.x, y: H.y }); G.hitstop = 5; SC.shake = 4; } }] }); },
    spin(e) { faceHero(e); bubble(e, '轉起來了！'); ring(e.x, e.y, 2.0, 0.3, '210,200,170', 22, 3);
      play(e, 'spin', { armor: 1, hits: [{ r: 1.9, back: 1.9, m: 1.5, kb: 3, fx: e => { if (!V(e, 'whirl')) { EL(e, 'waterspout', e.x, e.y, {}, 36); EL(e, 'spin_gust', e.x, e.y); } chainSpin(e); SC.shake = 4; } }] }); },
    react(e) { if (H.act && !e.ka && front(e, 1.6) && Math.random() < 0.35) { this.spin(e); return true; } return false; } };

  /* 兔角跳躍：每格位置（336 kStep 會呼叫 tick） */
  M.tokaku.tick = e => { if (e.leapF) M.tokaku.leapStep(e); };

  /* ---------- 劇情殼（只用來再戰列表）、夥伴感想、再戰開場 ---------- */
  for (const k in EN) KD.STORY[k] = KD.STORY[k] || { ch: 99, rank: 99, need: () => false, maps: [], scene: [], duel: { open: LINE[k].open, post: [say(KD.NAME[k], LINE[k].down)] } };
  function say(who, text) { return { who, text }; }
  Object.assign(KD.RE, { seijuro: LINE.seijuro.open, denshichiro: LINE.denshichiro.open, zenki: LINE.zenki.open, tokaku: LINE.tokaku.open, baiken: LINE.baiken.open });
  for (const k in EN) KD.PT[k] = KD.PT[k] || {};
  DJ.kengoPool = () => KD.EN.filter(k => k !== 'zenki' || (KD.ks('ittosai').won));

  /* ======================= 合戰守家 ======================= */
  const pick = G.FN.pick;
  const W = () => { const o = DJ.st(); return o.war || (o.war = { round: 1, used: [] }); };
  const KZ = { on: null };
  function plan(c) { const w = W(), pool = DJ.kengoPool(); if (!pool.length || !DJ.st().on) return null; const want = DJ.bdKengoWant && DJ.bdKengoWant();
    let L; if (w.round <= 1) { let left = pool.filter(k => !w.used.includes(k)); if (!left.length) { w.round = 2; w.used = []; return plan(c); } const k = want && pool.includes(want) ? want : pick(left); L = [k, k, k]; }
    else { const P = pool.slice().sort(() => Math.random() - 0.5); L = [P[0], P[1 % P.length], P[2 % P.length]]; if (want && pool.includes(want)) L[2] = want; }
    G.SAVE.markDirty(); return { L, r2: w.round > 1, want, waves: { 3: 0, 6: 1, 8: 2 }, done: {}, e: null }; }
  function spawnWar(c, P, w) { const id = P.L[P.waves[w]], type = 'kg_' + id; if (!id || !LINE[id]) return; (G.QST.load([type]) || Promise.resolve()).then(() => { if (!G.KASSEN.c || G.KASSEN.c !== c || c.done) return;
      const di = (c.diff || 0) + 1, S0 = KD.spec(id, di, 'mini'), k = K(H.y), x = H.x + (H.face || 1) * k * 3.5, q = (SC.snap && SC.snap(x, H.y, 'open', 260)) || [x, H.y];
      if (KD.outer) KD.outer(); const e = G.spawnOni(q[0], q[1], 0, S0.lv, type); if (!e) return; const hpK = P.r2 ? 1.5 : 1;
      Object.assign(e, { kid: id, name: KD.NAME[id], hp: Math.round(S0.hp * hpK), hpMax: Math.round(S0.hp * hpK), stg: S0.hp / 90 * 1.5, atk: S0.atk, lv: S0.lv, def: G.LVS.def(S0.lv), sp: S0.sp, noDrop: 1, noExp: 1, kz: 1, kzh: false, cd: 50, kgWar: { w, retreat: !P.r2 && w < 8 && id !== P.want } });
      if (e.r0) e.ratio = e.r0 = KD.RAT[id]; P.e = e; try { G.BESTIARY && G.BESTIARY.pSee('ek_' + id); } catch (x) {} G.UI.banner('敵方劍豪　' + KD.NAME[id], e.kgWar.retreat ? '打到三成就會撤退' : '出陣！'); bubble2(e, id === 'zenki' && G.QST && G.QST.isDone && G.QST.isDone('kga_ittosai') ? '這是工作。別放水。' : LINE[id].open); }); }
  function bubble2(e, t) { G.STORY.later(20, () => { if (G.KENGO.on) return; KZ.bub = { e, t, life: 150 }; }); }
  (function hkS() { if (!G.step) return G.WAIT(hkS, 80); const s0 = G.step; G.step = function () { const r = s0.apply(this, arguments); const K0 = G.KASSEN, c = K0 && K0.on && K0.c; if (KZ.bub && --KZ.bub.life <= 0) KZ.bub = null;
    if (!c || c.done) { if (KZ.on) { KZ.on = null; } return r; } if (G.mode !== 'play') return r;
    if (!KZ.on || KZ.on.c !== c) { KZ.on = { c, P: plan(c) }; if (KZ.on.P) { const w = W(); if (w.round <= 1) { w.used.push(KZ.on.P.L[0]); } } }
    const P = KZ.on.P; if (!P) return r;
    if (c.ph === 'wave' && P.waves[c.wave] !== undefined && !P.done[c.wave] && c.ready && c.t > 0) { const w = c.wave; P.done[w] = 1; G.STORY.later(240, () => spawnWar(c, P, w)); }   /* w 要先存起來：240 格後波數可能已經變了 */
    const e = P.e; if (e && G.E.includes(e)) {
      if (e.kgWar.retreat && e.hp <= e.hpMax * 0.3 && !e.kDown) { bubble2(e, LINE[e.kid].retreat); if (VX().smoke) VX().smoke({ x: e.x, y: e.y, z: 0.5 * K(e.y), n: 10 }); G.E.splice(G.E.indexOf(e), 1); P.e = null; G.UI.toast(KD.NAME[e.kid] + '撤退了'); }
      else if (e.kDown && G.t - e.kDown > 70) { const id = e.kid; KZ.bub = { e, t: LINE[id].down, life: 150 }; G.E.splice(G.E.indexOf(e), 1); P.e = null; const di = (c.diff || 0) + 1;
        if (KD.won) KD.won(id); DJ.win(id, di); if (DJ.bdKengoWin) DJ.bdKengoWin(id); if (KD.gear) KD.gear(id, di); G.UI.banner('擊退劍豪　' + KD.NAME[id], '道場師範處可再戰'); } }
    return r; }; })();
  /* 合戰中劍豪說話的泡泡 */
  (function hkU() { if (!G.UI || !G.UI.draw) return G.WAIT(hkU, 80); const u0 = G.UI.draw; G.UI.draw = function () { const r = u0.apply(this, arguments); const b = KZ.bub; if (!b || G.mode !== 'play') return r;
    try { const p = SC.overPt(b.e, K(b.e.y) * 1.2); G.SUMI.bub(p.x, G.SUMI.bubY(p.y), b.t, { a: b.life / 20, z: 13, keep: 1, max: 260 * G.FS() }); } catch (x) {} return r; }; })();
  KD.war = { W, plan, KZ };

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page || !I.page._kg) return G.WAIT(hkT, 500); if (I.page._ek) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'dojo') return r;
    try { u.head('敵方劍豪（第五批測試）'); u.grid(KD.EN.map(id => ['決鬥：' + KD.NAME[id], () => { G.MENU && G.MENU.close && G.MENU.close(); G.STORY.later(20, () => KD.start(id, { di: 2, open: LINE[id].open, onWin: () => { KD.won(id); DJ.win(id, 2); } })); }])
      .concat([['合戰劍豪：第二輪', () => { const w = W(); w.round = 2; w.used = []; G.SAVE.markDirty(); G.UI.toast('下一場合戰起是第二輪'); }], ['合戰劍豪：重置', () => { DJ.st().war = { round: 1, used: [] }; G.SAVE.markDirty(); G.UI.toast('已重置'); }]]), u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._ek = 1; I.page._kgg = 1; I.page._kg = 1; I.page._dj4 = 1; I.page._dj3 = 1; I.page._dj2 = 1; I.page._dj = 1; })();
}));

/* ■ 337_kengo_gear
 * 說明    : 一、比照名物：固定名稱、固定 5 條強化詞條＋2 條 Lv3 靈紋，等級＝主角等級＋難度加成；特效強度 ×(1＋等級/100)×靈紋強度。名字顯示「【劍豪】」。
 *           二、掉落（336 決鬥打贏時呼叫 G.KENGO.gear）：
 *               ・修羅以上第一次打贏：必掉完整版（固定特效＋裝備技）。之後修羅以上：改掉一件高品質一般裝備。
 *               ・修羅以下（含故事決鬥）：掉同名稀品版（沒有固定特效、沒有裝備技）。
 *           三、固定特效
 *               ・居合之鞘（護符）：站定 0.5 秒後的普攻第 1 段＝居合拔刀：必定會心、傷害 +150%，刀前一線白光。
 *               ・鹿島之草鞋（腳）：架擋或用身法後 0.3 秒內被攻擊，自動反擊身前的敵人 250%（0.5 秒一次）。
 *               ・一刀之鍔（護符）：招式連段每接一招，下一招 +12%（最多 +60%，斷招重算）。
 *           四、裝備技（走 257 的「裝」鍵；受測試頁「技能無冷卻」影響）
 *               ・卍拔（居合之鞘）15 秒：收刀蓄勢 0.6 秒（無敵）→ 前衝斬穿 3 身高，路徑上的敵人 900%。
 *               ・一之太刀（鹿島之草鞋）15 秒：架勢 0.8 秒；期間被打＝不受傷，反斬攻擊者 1200%；沒被打＝結束時斬身前 600%。
 *               ・一刀・切落（一刀之鍔）20 秒：往前直線連斬 5 刀各 240%，最後一刀 600%。
 * 存檔    : 物品 it.uq＝kg_saya／kg_waraji／kg_tsuba（完整版）；it.kgR＝稀品版；rpg.dojo.kgg[劍豪]＝已拿過完整版
 * 依賴    : 100_meibutsu（G.MEIBUTSU：UQ、make、ON）、257_eqskill（G.ESK.L）、336_kengo（G.KENGO）、331_movecombo（G.MCOMBO）、03_actors、76_vfx
 */
G.MOD(3060, '337_kengo_gear', (function () {
  'use strict';
  const R = G.RPG, H = G.H, SC = G.SC, MB = G.MEIBUTSU, DJ = G.DOJO; if (!R || !MB || !DJ) return;
  const K = G.FN.hhAt, alive = e => e && !e.ally && e.st !== 'dead' && e.hp > 0, VX = () => G.VX || {};
  const GEAR = G.DATA['337_kengo_gear'].GEAR;
  const OF = { hayashizaki: 'kg_saya', bokuden: 'kg_waraji', ittosai: 'kg_tsuba', togo: 'kg_hachigane', sekishusai: 'kg_tekko', kojiro: 'kg_monohoshi', musashi: 'kg_niten', nobutsuna: 'kg_haori', seijuro: 'kg_somebaori', denshichiro: 'kg_tetsuwa', zenki: 'kg_kamewari', tokaku: 'kg_ipponba', baiken: 'kg_kusari' };
  for (const k in GEAR) MB.UQ[k] = GEAR[k];   /* 不放進 UK：不會被一般名物隨機抽到 */
  const nm0 = R.name.bind(R); R.name = function (it) { if (it && it.uq && GEAR[it.uq]) return '【劍豪】' + GEAR[it.uq][0]; if (it && it.kgR && GEAR[it.kgR]) return GEAR[it.kgR][0]; return nm0(it); };
  const ON = id => (MB.ON() || {})[id];
  const kOf = it => (1 + Math.min(100, it.lv || 1) / 200) * (1 + ((it.rk || 1) - 1) * 0.5);   /* r3.832.0：同 100（名物強度） */

  /* ---------- 掉落 ---------- */
  const diffOff = di => [0, 0, 5, 12, 20][di || 1];
  function give(it, why) { if (!it) return; G.LOOT.push({ x: H.x + 30, y: H.y + 6, t: 0, kind: 'item', it }); G.UI.banner(why, R.name(it)); }
  function rare(id, lv) { const it = MB.make(id, lv); if (!it) return null; delete it.uq; delete it.rn; it.kgR = id; it.q = 3; it.aff = (it.aff || []).slice(0, R.QUAL[3].aff); it.bv = 1; it.rk = 1; return it; }
  setInterval(() => { try { const o = DJ.st(), P = o && o.kgp; if (!P || !P.length || !G.SAVE.data) return; const d = R.d(); let mv = 0; while (P.length && d.bag.length < d.bagMax) { const it = P.shift(); d.bag.push(it); mv++; G.UI.toast('玄齋寄放的【' + R.name(it) + '】已放進背包'); } if (mv) G.SAVE.markDirty(); } catch (e) {} }, 2000);   /* r3.753.0 寄放領回 */
  G.KENGO.GEAROF = OF;   /* r3.752.0：給再戰頁顯示專屬裝備名 */
  G.KENGO.gear = function (kid, di) { const id = OF[kid]; if (!id) return; const o = DJ.st(), got = (o.kgg = o.kgg || {}), lv = (R.d().lv || 1) + diffOff(di);
    if (di >= 3 && !got[kid]) { got[kid] = 1; const it = MB.make(id, lv); if (it) { const d = R.d(); if (d.bag.length < d.bagMax) { d.bag.push(it); G.UI.banner('劍豪專屬裝備！已放進背包', R.name(it)); } else { (o.kgp = o.kgp || []).push(it); G.UI.banner('背包滿了——玄齋先替你保管', R.name(it)); } } G.SAVE.markDirty(); return; }   /* r3.753.0：專屬裝備不掉地上（離開地圖會消失），直接進背包；滿了先寄放 */
    if (di >= 3) { let it = null; for (let i = 0; i < 120; i++) { it = R.roll(lv, (SC.def && SC.def.region) || 'wind'); if (it && it.q >= 4) break; } if (it && it.q < 4) it.q = 4; give(it, '劍豪的謝禮'); return; }
    give(rare(id, lv), '劍豪留下的東西'); };

  /* ---------- 固定特效 ---------- */
  let still = 0, lx = 0, ly = 0, lastDef = -99, waCd = 0;
  (function hkS() { if (!G.STORY || !G.STORY.step) return G.WAIT(hkS, 80); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0();
    if (!H.act && Math.abs(H.x - lx) < 0.5 && Math.abs(H.y - ly) < 0.5) still++; else if (!H.act) still = 0; lx = H.x; ly = H.y;
    const a = H.act; if (a && !a._kgS) { a._kgS = 1; a._still = still; still = 0; }
    if (H.guard || (a && (a.kind === 'dodge' || a.kind === 'dash'))) lastDef = G.t;
    const ib = ON('kg_ipponba'); if (ib && a && (a.kind === 'dodge' || a.kind === 'dash') && !a._ib) { a._ib = 1; H.inv = Math.max(H.inv || 0, Math.round((a.T || 24) * 0.5) + 12); X.crit = 1; }
    stepEsk(); }; })();
  { const R2 = G.RPG, k0 = R2.onKill.bind(R2); let kn = 0; R2.onKill = function (e) { k0(e); const it = ON('kg_kamewari'); if (it && e && !e.ally && G.BUFF) { G.BUFF.add('atk', 6, 600, 'kamewari' + (kn++ % 10)); } }; }
  (function hkD() { if (!G.damageOni) return G.WAIT(hkD, 80); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
    if (!opt || !opt.party) { const a = H.act, Z = G.DZ;
      const sy = ON('kg_saya'); if (sy && a && a.kind === 'atk' && H.combo === 0 && (a._still || 0) >= 30) { fc = true; Z.add(1.5 * kOf(sy)); if (!a._iaiFx) { a._iaiFx = 1; const y = H.y - K(H.y) * 0.55; line(H.x, y, H.x + H.face * K(H.y) * 2.2, y, 4, '190,220,255', 14); } arguments[3] = true; }
      const ts = ON('kg_tsuba'), MC = G.MCOMBO; if (ts && a && a._mc && MC && MC.n > 1) Z.add(Math.min(0.6, 0.12 * (MC.n - 1)) * kOf(ts));
      const hc = ON('kg_hachigane'); if (hc && a && a.kind === 'atk' && H.combo === 2) { Z.add(0.8 * kOf(hc)); if (!a._unyo) { a._unyo = 1; if (VX().crack) VX().crack({ x: e.x, y: e.y, r: 1.2, n: 8 }); SC.shake = Math.max(SC.shake || 0, 4); } }
      if (X.boost && !X.inExtra) { X.boost = 0; Z.add(1.0); }
      const nt = ON('kg_niten'); if (nt && a && a.kind === 'atk' && !X.inExtra && !a._nt) { a._nt = 1; const tg = e; G.STORY.later(5, () => extra(tg, 0.4 * kOf(nt), '255,240,220', 0)); }
      const sb = ON('kg_somebaori'); if (sb && a && a.kind === 'atk' && H.combo === 1 && !X.inExtra && !a._sb) { a._sb = 1; const tg = e; for (let i = 1; i <= 2; i++) G.STORY.later(i * 5, () => extra(tg, 0.5 * kOf(sb), '255,120,90', i % 2)); }
      const tw = ON('kg_tetsuwa'); if (tw && a && a.kind === 'atk' && !X.inExtra) { const W2 = G.WPN && G.WPN.cur && G.WPN.cur(), last2 = W2 && W2.combo ? W2.combo.length - 1 : 2; if ((H.combo === 2 || H.combo === last2) && !(e.boss || e.bb)) e.stun = Math.max(e.stun || 0, 48); }
      const kw2 = ON('kg_kamewari'); if (kw2 && a && a.kind === 'skill' && H.hp < H.hpMax * 0.5) { const hp0 = e.hp; G.STORY.later(1, () => { const dd = hp0 - e.hp; if (dd > 0) H.hp = Math.min(H.hpMax, H.hp + dd * 0.05 * kOf(kw2)); }); }
      if (X.crit) { X.crit = 0; arguments[3] = true; }
      const ks2 = ON('kg_kusari'); if (ks2 && a && a.kind === 'skill' && !a._ks && Math.random() < 0.2) { a._ks = 1; let b = null, bd = 1e9; for (const q of G.E) { if (!alive(q) || q === e || q.boss || q.bb) continue; const dd = Math.hypot(q.x - H.x, q.y - H.y); if (dd < K(H.y) * 3 && dd < bd) { bd = dd; b = q; } }
        if (b) { const tx = H.x + H.face * K(H.y) * 0.8; line(H.x, H.y - K(H.y) * 0.5, b.x, b.y - K(b.y) * 0.5, 2, '210,200,170', 10); if (SC.walkable(tx, H.y)) { b.x = tx; b.y = H.y + 4; } b.stun = Math.max(b.stun || 0, 30); } }
      const mh = ON('kg_monohoshi'); if (mh && a && a.kind === 'atk' && !X.inExtra && !a._mh) { const W = G.WPN && G.WPN.cur && G.WPN.cur(), last = W && W.combo ? W.combo.length - 1 : 2; if (H.combo === last) { a._mh = 1; const tg = e; G.STORY.later(8, () => extra(tg, 0.8 * kOf(mh), '220,200,255', 1)); } } }
    return d0.apply(this, arguments); }; })();
  const X = { boost: 0, inExtra: 0 };
  function extra(e, m, col, up) { if (!alive(e)) return; X.inExtra = 1; try { G.damageOni(e, m, !!up); } finally { X.inExtra = 0; } arcFx({ x: H.x, y: H.y, face: H.face }, 1.5, col, up); }
  (function hkH() { if (!G.hurtHero) return G.WAIT(hkH, 80); const h0 = G.hurtHero; G.hurtHero = function (atk, srcX) {
    ESKS.src = srcX;
    const r = h0.apply(this, arguments); const w = ON('kg_waraji'); if (r && w && G.t - lastDef <= 18 && G.t >= waCd) { waCd = G.t + 30; counter(nearest(srcX), 2.5 * kOf(w)); } return r; }; })();
  /* 一之太刀：在扣血管線（GROW.taken）攔下——hurtHero 外層還有別的模組，放這裡最穩 */
  let haCd = 0;
  (function hkG2() { if (!G.GROW || !G.GROW.taken) return G.WAIT(hkG2, 80); const t0 = G.GROW.taken; G.GROW.taken = function (d) { const src = G.CURFOE;
    if (ESKS.ten > G.t) { if (G.t >= (ESKS.tenCd || 0)) { ESKS.tenCd = G.t + 20; const e = alive(src) ? src : nearest(ESKS.src), it = ON('kg_haori'); H.inv = Math.max(H.inv || 0, 12); if (KU().spark) KU().spark(H.x + (H.face || 1) * K(H.y) * 0.4, H.y, 12); G.STORY.later(1, () => { turnTo(e); counter(e, 3.75 * (it ? kOf(it) : 1)); }); } return 0; }   /* 每 1/3 秒最多反擊一次 */
    const ha = ON('kg_haori'); if (ha && G.t >= haCd && Math.random() < 0.15) { haCd = G.t + 180; const e = alive(src) ? src : nearest(ESKS.src); G.STORY.later(1, () => { turnTo(e); counter(e, 2 * kOf(ha)); }); G.UI.toast('轉'); return 0; }
    let v = t0.apply(this, arguments); const tk = ON('kg_tekko'); if (tk && src && src._weakT > G.t) v = Math.round(v * 0.7);
    const nt = ON('kg_niten'), MC = G.MCOMBO; if (nt && MC && MC.n > 1 && H.act && H.act._mc) v = Math.round(v * 0.75); return v; }; })();
  function turnTo(e) { if (!e) return; const side = Math.random() < 0.5 ? -1 : 1, nx = e.x + side * K(e.y) * 1.0; if (VX().ghost) VX().ghost(12); if (SC.walkable(nx, e.y)) { H.x = nx; H.y = e.y + 4; } H.face = Math.sign(e.x - H.x) || H.face; }
  DJ.mutoK = () => ON('kg_tekko') ? 0.5 : 1;
  DJ.onMuto = e => { if (!ON('kg_tekko')) return; X.boost = 1; if (e) e._weakT = G.t + 600; };
  (function hkG() { if (!G.GROW || !G.GROW.taken) return G.WAIT(hkG, 80); const t0 = G.GROW.taken; G.GROW.taken = function () { if (ESKS.ichi) { const e = nearest(ESKS.src), it = ON('kg_waraji'); ESKS.ichi = 0; ESKS.ichiT = 0; H.inv = 30; G.STORY.later(1, () => counter(e, 12 * (it ? kOf(it) : 1), '一之太刀')); return 0; } return t0.apply(this, arguments); }; })();
  function nearest(srcX) { let b = null, bd = 1e9; for (const e of G.E) { if (!alive(e)) continue; const d = Math.hypot(e.x - (srcX === undefined ? H.x : srcX), (e.y - H.y) * 1.5) + Math.abs(e.x - H.x) * 0.3; if (d < bd && Math.abs(e.x - H.x) < K(H.y) * 3) { bd = d; b = e; } } return b; }
  function counter(e, m, ban) { if (!e) return; H.face = Math.sign(e.x - H.x) || H.face; const v = ban ? V('kg_ichi', 'ctr', P9(e)) : ESKS.ten > G.t - 6 && V('kg_ten', 'ctr', P9(e)); if (ban) pose('downward_finish', 'slam'); G.damageOni(e, m, true, true); if (!v) arcFx(H, 1.6, '255,230,170'); G.hitstop = Math.max(G.hitstop || 0, 4); if (ban) G.UI.banner(ban, '反斬'); }

  /* ---------- 特效小工具 ---------- */
  function fx(draw, life, l) { if (VX().custom) VX().custom(draw, life, l || 'o'); }
  /* r3.751.0：自畫線／圈／弧全部換成招式素材（336 的 KD.U：突刺光痕、義經劍氣、踏地波；304 刀光素材；205 ELFX） */
  const KU = () => { const u = (G.KENGO && G.KENGO.U) || {}; if (u.setE) u.setE(null); return u; }, AF = () => G.AFX;
  const COLEL = { '170,210,255': 'ice', '255,170,150': 'fire', '255,150,90': 'fire', '255,170,120': 'thunder', '220,200,255': 'water', '255,120,90': 'fire', '200,120,255': 'thunder', '200,240,255': 'wind', '210,200,170': 'water' };
  const elOf = col => COLEL[col] || 'none';
  const EL = (n, x, y, o, l) => { try { G.YSK.ELFX.go({ x, y, face: H.face || 1, mv: {}, kind: 'oni' }, n, x, y, Object.assign({ g: 1 }, o || {}), l || 40); } catch (_) {} };
  const SLF = (x, y, f, o) => G.SLASHFX && G.SLASHFX.foe ? G.SLASHFX.foe(x, y, f, o) : null;
  /* 主角出招動作（只播動作、不帶命中事件；傷害照裝備技本身算） */
  function pose() { if (!G.heroStartAct || H.hp <= 0) return; for (const n of arguments) if (G.heroStartAct(n, 'skill', { ev: [], mult: 0, _eqsk: 1 })) return; }
  function line(x0, y0, x1, y1, w, col, life) { const u = KU(), vert = Math.abs(y1 - y0) > Math.abs(x1 - x0);
    if (u.beam) u.beam(x0, y0, x1, y1, w, col, life);
    if (vert) { const gx = (x0 + x1) / 2, gy = Math.max(y0, y1); SLF(gx - (H.face || 1) * K(gy) * 0.2, gy, H.face || 1, { el: elOf(col), k: Math.min(1.9, Math.max(1, w / 4)), heavy: true, idx: 1 }); }
    else if (w >= 5 && AF()) AF().play('b_yoshitsune', 'fx_yoshitsune_sheath_flash', { x: x0, y: y0, size: K(y0) * 1.4, add: 1, tpf: 3 }); }
  function arcFx(o, r, col, up) { const f = o.face || 1; if (!SLF(o.x, o.y, f, { el: elOf(col), k: Math.max(0.85, Math.min(1.9, r / 1.45)), heavy: r >= 1.9, idx: up ? 1 : 0 }) && KU().arc) KU().arc(o, r, col, { a0: up ? 1.3 : -1.6, a1: up ? -1.2 : 0.9 }); }
  function ring(x, y, r0, r1, col, life) { const u = KU();
    if (r1 > r0 && life >= 48) { const n = col === '255,235,170' ? 'protective_ward' : col === '255,150,90' ? '' : 'shrine_heal'; if (n) for (let t = 0; t < life; t += 24) later(t, () => EL(n, H.x, H.y, {}, 40)); return; }   /* 架勢：身上持續護光（活人劍＝金色護罩、一之太刀＝白光；雲耀已有蓄劍光） */
    if (u.ring) u.ring(x, y, r0, r1, col, life); }
  /* 鎖鏈（跟梅軒同一張鎖鏈圖） */
  const chainImg = new Image(); chainImg.src = 'a/p/kg_fx_chain.webp?v=' + (G.VER || 1);
  function chainTo(x0, y0, x1, life) { const f = Math.sign(x1 - x0) || 1, L1 = Math.abs(x1 - x0), y = y0, k = K(H.y); fx((q, c) => { if (!chainImg.complete) return; const p = q.t < life * 0.4 ? q.t / (life * 0.4) : 1 - (q.t - life * 0.4) / (life * 0.6), fr = Math.floor(q.t / 2) % 8;
      c.save(); c.translate(x0, y); c.scale(f, 1); c.drawImage(chainImg, (fr % 2) * 307, Math.floor(fr / 2) * 72, 307, 72, 0, -k * 0.2, Math.max(1, L1 * Math.max(0, p)), k * 0.4); c.restore(); }, life); }
  const inLane = (e, x0, x1, y) => e.x >= Math.min(x0, x1) - 12 && e.x <= Math.max(x0, x1) + 12 && Math.abs(e.y - y) < K(y) * 0.7;

  /* ---------- 裝備技 ----------
   * 畫面在 VF（431／436 的招式圖，跟天下爭霸同一套）；傷害、距離、異常照說明寫。V()＝圖還沒到時回 false，改畫原本的刀光
   * pin：出招動作自己帶的前衝、後退不算數，位移只照這裡寫的走 */
  const ESKS = { ichi: 0, ichiT: 0, q: [], pin: null, glide: null }, V = (id, seg, o) => !!(G.ESK && G.ESK.vf && G.ESK.vf(id, seg, o));
  const cutArea = (r, m, y9) => { for (const e of G.E) if (alive(e) && (e.x - H.x) * H.face > -K(H.y) * 0.3 && Math.abs(e.x - H.x) < K(H.y) * r && Math.abs(e.y - H.y) < K(H.y) * (y9 || 0.7)) m(e); };
  function stepEsk() { if (G.mode !== 'play' || G.DLG.active()) return; for (const j of ESKS.q.slice()) if (--j.t <= 0) { ESKS.q.splice(ESKS.q.indexOf(j), 1); try { j.f(); } catch (x) { console.warn('kgesk', x); } }
    const pl = ESKS.pull; if (pl) { const u = Math.min(1, ++pl.t / 10); if (!alive(pl.e)) ESKS.pull = null; else { pl.e.x = pl.x0 + (pl.x1 - pl.x0) * u; pl.e.y = pl.y0 + (pl.y1 - pl.y0) * u; pl.e.kb = 0; if (u >= 1) ESKS.pull = null; } }
    const g = ESKS.glide; if (g) { const u = Math.min(1, ++g.t / g.T); H.x = g.x0 + (g.x1 - g.x0) * u; H.y = g.y0 + (g.y1 - g.y0) * u; H.hop = Math.sin(u * Math.PI) * (g.hop || 0) * K(H.y); if (u >= 1) { H.hop = 0; ESKS.glide = null; if (ESKS.pin) { ESKS.pin.x = H.x; ESKS.pin.y = H.y; } } }
    else { const p = ESKS.pin; if (p) { if (--p.t <= 0 || !(H.act && H.act._eqsk)) ESKS.pin = null; else { H.x = p.x; H.y = p.y; } } }
    if (ESKS.ichiT > 0 && --ESKS.ichiT === 0 && ESKS.ichi) { ESKS.ichi = 0; const it = ON('kg_waraji'), k = it ? kOf(it) : 1; pose('downward_finish', 'slam'); if (!V('kg_ichi', 'cut', {})) arcFx(H, 1.9, '255,230,170'); cutArea(1.9, e => G.damageOni(e, 6 * k, true)); } }
  const later = (t, f) => ESKS.q.push({ t, f }), pin = t => { ESKS.pin = { x: H.x, y: H.y, t }; };
  /* 往前走 d 個身高（走得到的地方為止），回傳終點 */
  const reach = (x0, y, f, d) => { const n = Math.max(4, Math.ceil(d * 4)); let x1 = x0; for (let i = 0; i < n; i++) { const nx = x1 + f * K(y) * d / n; if (!SC.walkable(nx, y)) break; x1 = nx; } return x1; };
  const step1 = d => { const x1 = reach(H.x, H.y, H.face, d); H.x = x1; pin(8); return x1; }, big = e => !!(e.boss || e.bb), P9 = e => ({ x: e.x, y: e.y });
  const SK = [
    { id: 'kg_manji', n: '卍拔', src: '居合之鞘', cd: 15, ok: () => !!ON('kg_saya'), run() { const it = ON('kg_saya'), k = it ? kOf(it) : 1; pose('sheathe', 'charge'); if (H.act) H.act.T = Math.max(H.act.T, 40); pin(37); G.UI.banner('卍拔', '收刀蓄勢'); H.inv = Math.max(H.inv || 0, 60); if (!V('kg_manji', 'pre', { life: 36 })) ring(H.x, H.y, 2.2, 0.2, '170,210,255', 36);
      later(36, () => { const x0 = H.x, f = H.face, y = H.y, x1 = reach(x0, y, f, 3); if (VX().ghost) VX().ghost(14); H.x = x1; pose('iai_master', 'dash_attack'); pin(30); const L = G.E.filter(e => alive(e) && inLane(e, x0, x1, y));
        if (!V('kg_manji', 'cut', { x0, x1, y })) line(x0, y - K(y) * 0.55, x1, y - K(y) * 0.55, 6, '170,210,255', 20); for (const e of L) { V('kg_manji', 'hit', P9(e)); G.damageOni(e, 9 * k, true, true); }
        if (VX().flash) VX().flash(2); G.hitstop = Math.max(G.hitstop || 0, 6); G.slowT = Math.max(G.slowT || 0, 20); SC.shake = 6; }); } },
    { id: 'kg_ichi', n: '一之太刀', src: '鹿島之草鞋', cd: 15, ok: () => !!ON('kg_waraji'), run() { pose('open_guard', 'guard'); if (H.act) H.act.T = Math.max(H.act.T, 50); pin(48); G.UI.banner('一之太刀', '架勢——等對方先動'); ESKS.ichi = 1; ESKS.ichiT = 48; if (!V('kg_ichi', 'st', { life: 48 })) ring(H.x, H.y, 0.3, 1.8, '230,240,255', 48); } },
    { id: 'kg_kiri', n: '一刀・切落', src: '一刀之鍔', cd: 20, ok: () => !!ON('kg_tsuba'), run() { const it = ON('kg_tsuba'), k = it ? kOf(it) : 1; G.UI.banner('一刀・切落', '直線連斬'); H.inv = Math.max(H.inv || 0, 56);
      for (let i = 0; i < 6; i++) later(i < 5 ? 1 + i * 7 : 42, () => { const last = i === 5; step1(last ? 0.4 : 0.6); pose(last ? 'downward_finish' : i % 2 ? 'normal_2' : 'normal_1', last ? 'slam' : i % 2 ? 'attack_2' : 'attack_1'); pin(last ? 30 : 8); const f = H.face, y = H.y, cx = H.x + f * K(y) * 0.6;
        if (last) { if (!V('kg_kiri', 'end', {})) { EL('stone_crack', cx, y, {}, 50); line(cx, y - K(y) * 1.3, cx, y, 5, '255,170,150', 16); } SC.shake = 6; G.hitstop = 5; } else if (!V('kg_kiri', 'cut', { i })) line(cx - K(y) * 0.5, y - K(y) * (0.3 + 0.4 * (i % 2)), cx + K(y) * 0.5, y - K(y) * (0.7 - 0.4 * (i % 2)), 3.5, '255,170,150', 12);
        cutArea(1.6, e => G.damageOni(e, (last ? 6 : 2.4) * k, last, last)); }); } },
    { id: 'kg_unyo', n: '雲耀', src: '蜻蛉之鉢金', cd: 25, ok: () => !!ON('kg_hachigane'), run() { const it = ON('kg_hachigane'), k = it ? kOf(it) : 1; pose('charge', 'special_breath'); if (H.act) H.act.T = Math.max(H.act.T, 64); pin(61); G.UI.banner('雲耀', '喝啊啊啊——！'); H.inv = Math.max(H.inv || 0, 72);
      if (!V('kg_unyo', 'pre', { life: 60 })) { ring(H.x, H.y, 0.3, 2.4, '255,150,90', 60); if (AF()) AF().play('b_susanoo', 'fx_sword_charge', { x: H.x, y: H.y - K(H.y) * 0.9, size: K(H.y) * 1.8, add: 1, tint: '255,190,120', tpf: 3, loop: 3 }); }
      for (let i = 0; i < 6; i++) later(1 + i * 10, () => { SC.shake = Math.max(SC.shake || 0, 2); });
      later(60, () => { pose('downward_finish', 'slam'); pin(34); const y = H.y, x = H.x + H.face * K(y) * 1.2; if (!V('kg_unyo', 'cut', { x, y })) { line(x, y - K(y) * 1.6, x, y, 7, '255,170,120', 20); EL('lightning_strike', x, y); EL('stone_crack', x, y, {}, 60); } if (VX().flash) VX().flash(2); SC.shake = 10; G.hitstop = Math.max(G.hitstop || 0, 8);
        for (const e of G.E) if (alive(e) && Math.hypot(e.x - x, (e.y - y) * 1.5) < K(y) * 2.4) G.damageOni(e, 18 * k, true, true); }); } },
    { id: 'kg_muto', n: '無刀取', src: '無刀之手甲', cd: 15, ok: () => !!ON('kg_tekko'), can: () => mutoT() ? '' : '前方沒有敵人', run() { const it = ON('kg_tekko'), k = it ? kOf(it) : 1, e = mutoT(); pose('step_cut', 'thrust'); pin(26); G.UI.banner('無刀取', '奪刀'); if (!e) return; const hx = H.x + H.face * K(H.y) * 0.62;
      if (!big(e) && SC.walkable(hx, H.y)) { e.x = hx; e.y = H.y + 3; } e.stun = Math.max(e.stun || 0, big(e) ? 0 : 30); H.inv = Math.max(H.inv || 0, 30); if (!V('kg_muto', 'grab', P9(e))) { if (KU().spark) KU().spark(e.x, e.y, 14); EL('kick_impact', e.x, e.y); } G.hitstop = Math.max(G.hitstop || 0, 6);
      later(14, () => { if (!alive(e)) return; pose('turning_sweep', 'sweep'); pin(26); if (!V('kg_muto', 'thr', P9(e)) && VX().smoke) VX().smoke({ x: e.x, y: e.y, n: 6 }); G.damageOni(e, 4.5 * k, true, true); if (!big(e)) e.stun = Math.max(e.stun || 0, 180); SC.shake = 6; }); } },
    { id: 'kg_tsubame', n: '燕返・祕', src: '物干竿', cd: 20, ok: () => !!ON('kg_monohoshi'), run() { const it = ON('kg_monohoshi'), k = it ? kOf(it) : 1; pose('tsubame_master', 'multi'); pin(39); G.UI.banner('燕返・祕', ''); H.inv = Math.max(H.inv || 0, 24);
      later(5, () => { if (!V('kg_tsubame', 'dn', {})) arcFx(H, 2.2, '220,200,255'); cutArea(2.4, e => G.damageOni(e, 7.5 * k, true)); });
      later(18, () => { if (!V('kg_tsubame', 'up', {})) arcFx(H, 2.3, '255,255,255', 1); G.hitstop = Math.max(G.hitstop || 0, 5); SC.shake = Math.max(SC.shake || 0, 5); cutArea(2.4, e => { G.damageOni(e, 7.5 * k, true, true); if (!big(e)) { e.kb = H.face * 7; if (G.KT && G.KT.lift) G.KT.lift(e, 1.3); } }); }); } },
    { id: 'kg_nitenesk', n: '二天・擲刀', src: '二天之鍔', cd: 20, ok: () => !!ON('kg_niten'), run() { const it = ON('kg_niten'), k = it ? kOf(it) : 1, f = H.face, y = H.y, x0 = H.x, x1 = x0 + f * K(y) * 6, hs = []; pose('thrust', 'release'); pin(20); G.UI.banner('二天・擲刀', ''); H.inv = Math.max(H.inv || 0, 46); const v = V('kg_nitenesk', 'thr', { x0, x1, y, t: 14 }); if (!v) line(x0, y - K(y) * 0.55, x1, y - K(y) * 0.55, 3, '255,225,190', 14);
      /* 短刀飛到哪打到哪 */
      for (let i = 1; i <= 7; i++) later(1 + i * 2, () => { const xx = x0 + (x1 - x0) * i / 7; for (const e of G.E) if (alive(e) && !hs.includes(e) && inLane(e, x0, xx, y)) { hs.push(e); G.damageOni(e, 4.5 * k, false); if (!big(e)) { e.stun = Math.max(e.stun || 0, 180); e.kb = 0; } V('kg_nitenesk', 'pin', { x: e.x, y: e.y, e }); } });
      later(24, () => { let b = null, bd = 1e9; for (const e of hs) if (alive(e)) { const d = Math.abs(e.x - H.x); if (d < bd) { bd = d; b = e; } } if (b && bd > K(H.y) * 1.2) { const tx = b.x - f * K(b.y) * 0.8; if (VX().ghost) VX().ghost(12); if (SC.walkable(tx, b.y)) { H.x = tx; H.y = b.y; } H.face = Math.sign(b.x - H.x) || H.face; }   /* 接上去：釘住的人在遠處就衝到他面前 */
        pose('combo_finish_2', 'attack_3'); pin(36); });
      later(30, () => { if (!V('kg_nitenesk', 'x', {})) { arcFx(H, 2.0, '255,225,190'); arcFx(H, 2.0, '255,225,190', 1); } G.hitstop = Math.max(G.hitstop || 0, 6); SC.shake = 5; cutArea(2.0, e => G.damageOni(e, 9 * k, true, true)); }); } },
    { id: 'kg_kyo', n: '京八流・連斬', src: '吉岡染羽織', cd: 20, ok: () => !!ON('kg_somebaori'), run() { const it = ON('kg_somebaori'), k = it ? kOf(it) : 1; G.UI.banner('京八流・連斬', ''); H.inv = Math.max(H.inv || 0, 50);
      for (let i = 0; i < 6; i++) later(1 + i * 6, () => { step1(0.45); pose(i % 2 ? 'normal_2' : 'normal_1', i % 2 ? 'attack_2' : 'attack_1'); pin(i === 5 ? 20 : 7); if (!V('kg_kyo', 'cut', { i, last: i === 5 })) arcFx(H, 1.6, '255,120,90', i % 2); cutArea(1.8, e => G.damageOni(e, 2.25 * k, i === 5)); }); } },
    { id: 'kg_tetsu', n: '鐵環砸地', src: '鐵環木刀', cd: 25, ok: () => !!ON('kg_tetsuwa'), run() { const it = ON('kg_tetsuwa'), k = it ? kOf(it) : 1; pose('slam', 'downward_finish'); pin(44); G.UI.banner('鐵環砸地', ''); H.inv = Math.max(H.inv || 0, 30); V('kg_tetsu', 'pre', { life: 14 });
      later(14, () => { const x = H.x + H.face * K(H.y) * 0.9, y = H.y; if (!V('kg_tetsu', 'hit', { x, y })) { if (VX().crack) VX().crack({ x, y, r: 2.2, n: 11 }); ring(x, y, 0.2, 2.2, '255,200,140', 22); EL('press_dust', x, y, {}, 50); } SC.shake = 9; G.hitstop = Math.max(G.hitstop || 0, 7);
        for (const e of G.E) if (alive(e) && Math.hypot(e.x - x, (e.y - y) * 1.5) < K(y) * 2.2) { G.damageOni(e, 13.5 * k, true); if (!big(e)) e.stun = Math.max(e.stun || 0, 120); } }); } },
    { id: 'kg_kame', n: '瓶割', src: '瓶割刀', cd: 20, ok: () => !!ON('kg_kamewari'), run() { const it = ON('kg_kamewari'), k = it ? kOf(it) : 1; pose('downward_finish', 'slam'); pin(40); G.UI.banner('瓶割', ''); H.inv = Math.max(H.inv || 0, 30);
      later(10, () => { const x = H.x + H.face * K(H.y) * 1.0, y = H.y; if (!V('kg_kame', 'hit', { x, y })) { line(x, y - K(y) * 1.4, x, y, 6, '200,120,255', 18); EL('fk_chop', x, y); } SC.shake = 7; G.hitstop = Math.max(G.hitstop || 0, 6);
        cutArea(2.0, e => { const o = { _sh: e._sh, _dr: e._dr, _drT: e._drT, guardT: e.guardT, waitT: e.waitT, face: e.face }; if (o._sh > 0) e._sh = 0; if (o._dr) e._dr = 0; if (o._drT) e._drT = 0; if (o.guardT > 0) e.guardT = 0; if (o.waitT) e.waitT = 0; e.face = -(Math.sign(H.x - e.x) || 1); V('kg_kame', 'brk', P9(e));
          try { G.damageOni(e, 15 * k, true, true, { ign: 100 }); } finally { if (o._sh > 0) e._sh = o._sh; if (o._dr) e._dr = o._dr; if (o.waitT) e.waitT = o.waitT; if (o.guardT > 0) e.guardT = 1; e.face = o.face; } }); }); } },   /* 護盾、減傷、正面架擋、護甲都不算；架擋中的會被劈開 */
    { id: 'kg_tengu', n: '天狗跳斬', src: '天狗之一本齒', cd: 15, ok: () => !!ON('kg_ipponba'), run() { const it = ON('kg_ipponba'), k = it ? kOf(it) : 1; let b = null, bd = 1e9; for (const q of G.E) { if (!alive(q)) continue; const dd = Math.hypot(q.x - H.x, q.y - H.y); if (dd < K(H.y) * 6 && dd < bd) { bd = dd; b = q; } }
      if (b) H.face = Math.sign(b.x - H.x) || H.face; pose('jump_dash', 'rising'); if (H.act) H.act.T = Math.max(H.act.T, 24); G.UI.banner('天狗跳斬', ''); H.inv = Math.max(H.inv || 0, 40); if (VX().ghost) VX().ghost(14); if (!V('kg_tengu', 'up', {})) EL('wing_gust', H.x, H.y); let tx = b ? b.x - H.face * K(b.y) * 0.5 : reach(H.x, H.y, H.face, 2), ty = b ? b.y : H.y; if (!SC.walkable(tx, ty)) { tx = H.x; ty = H.y; }
      ESKS.glide = { t: 0, T: 17, x0: H.x, y0: H.y, x1: tx, y1: ty, hop: 1.5 };   /* 真的跳過去（原本是瞬間換位置） */
      later(18, () => { H.x = tx; H.y = ty; H.hop = 0; if (b && alive(b)) H.face = Math.sign(b.x - H.x) || H.face; pose('slam', 'land'); pin(34); const cx = H.x + H.face * K(H.y) * 0.5; if (!V('kg_tengu', 'dn', { x: cx, y: H.y })) { ring(H.x, H.y, 0.2, 1.6, '200,240,255', 20); EL('spin_gust', H.x, H.y); } SC.shake = 6; G.hitstop = Math.max(G.hitstop || 0, 5);
        for (const e of G.E) if (alive(e) && Math.hypot(e.x - cx, (e.y - H.y) * 1.5) < K(H.y) * 1.7) G.damageOni(e, 12 * k, true, true); }); } },
    { id: 'kg_matoi', n: '鎖鎌・纏', src: '鎖鎌之鏈', cd: 15, ok: () => !!ON('kg_kusari'), can: () => matoiT() ? '' : '前方沒有敵人', run() { const it = ON('kg_kusari'), k = it ? kOf(it) : 1, f = H.face, y = H.y, x0 = H.x, b = matoiT(); pose('thrust', 'release'); pin(30); G.UI.banner('鎖鎌・纏', ''); if (!b) return; H.inv = Math.max(H.inv || 0, 30);
      if (!V('kg_matoi', 'thr', { x: b.x, y: b.y })) chainTo(x0, y - K(y) * 0.5, b.x, 14);
      later(9, () => { if (!alive(b)) return; b.stun = Math.max(b.stun || 0, big(b) ? 48 : 120); const tx = x0 + f * K(y) * 0.9; V('kg_matoi', 'tie', { x: b.x, y: b.y, e: b, life: big(b) ? 48 : 120 }); if (!big(b) && SC.walkable(tx, y)) ESKS.pull = { e: b, t: 0, x0: b.x, y0: b.y, x1: tx, y1: y + 2 }; });
      later(24, () => { pose('turning_sweep', 'sweep'); pin(40); if (!V('kg_matoi', 'cut', P9(b))) arcFx(H, 1.7, '210,200,170'); if (alive(b)) { const st = b.stun; G.damageOni(b, 6 * k, true); if (!big(b)) b.kb = 0; b.stun = Math.max(b.stun || 0, st || 0); } SC.shake = Math.max(SC.shake || 0, 4); }); } },
    { id: 'kg_ten', n: '活人劍・轉', src: '新陰之羽織', cd: 25, ok: () => !!ON('kg_haori'), run() { pose('open_guard', 'guard'); G.UI.banner('活人劍・轉', '2 秒內化解所有攻擊'); ESKS.ten = G.t + 120; if (!V('kg_ten', 'st', { life: 120 })) ring(H.x, H.y, 0.3, 2.0, '255,235,170', 120); } }];
  function mutoT() { let e = null, bd = 1e9; for (const q of G.E) if (alive(q) && (q.x - H.x) * H.face > -K(H.y) * 0.3 && Math.abs(q.x - H.x) < K(H.y) * 1.8 && Math.abs(q.y - H.y) < K(H.y) * 0.7) { const d = Math.abs(q.x - H.x); if (d < bd) { bd = d; e = q; } } return e; }
  function matoiT() { let b = null, bd = 1e9; const x1 = H.x + H.face * K(H.y) * 5; for (const e of G.E) if (alive(e) && inLane(e, H.x, x1, H.y)) { const d = Math.abs(e.x - H.x); if (d < bd) { bd = d; b = e; } } return b; }
  /* 說明：跟裝備上那一段同一份文字（原本「裝備技」頁這 13 招是空白） */
  const GID = { kg_manji: 'kg_saya', kg_ichi: 'kg_waraji', kg_kiri: 'kg_tsuba', kg_unyo: 'kg_hachigane', kg_muto: 'kg_tekko', kg_tsubame: 'kg_monohoshi', kg_nitenesk: 'kg_niten', kg_kyo: 'kg_somebaori', kg_tetsu: 'kg_tetsuwa', kg_kame: 'kg_kamewari', kg_tengu: 'kg_ipponba', kg_matoi: 'kg_kusari', kg_ten: 'kg_haori' };
  const VFK = {
    kg_manji: { pre(X, o) { const T = o.life || 36; X.gather('b.star', 14, T - 4, 1.5, { p: 'moon' }); X.g('P24', X.s.x, X.s.y, 2.4, { p: 'moon', life: T, s0: 1.4, sd: T, a: 0.9 }); X.follow('fxsoft', 0.18, 0.42, 1.0, { p: 'moon', life: T, s0: 0.15, sd: T, a: 0.75 }); X.follow('BD5', 0, 0.45, 1.5, { p: 'moon', life: T, spin: 0.12, a: 0.7 }); },
      cut(X, o) { const y = o.y, D = Math.abs(o.x1 - o.x0) / X.K(y), mx = (o.x0 + o.x1) / 2; X.c('yrbeam', mx, y - 0.52 * X.h, D + 1.8, { p: 'moon', life: 26, s0: 1, sy: 1.5, gl: 0.5 }); X.c('SL6', o.x0, y - 0.52 * X.h, D * 1.15 + 0.4, { an: 'l', p: 'moon', life: 20, wipe: 'x', wd: 4, s0: 1, gl: 0.3 }); X.m('sKat', 0.3, 0.62, 2.8, { life: 24, s0: 0.75, gl: 0.4 }); for (let i = 0; i < 4; i++) X.b('eDust', o.x0 + (o.x1 - o.x0) * (i + 0.5) / 4, y, 1.4, { life: 28, wt: i * 2 }); },
      hit(X, o) { const y = o.y - 0.55 * X.K(o.y); X.c('ktM09', o.x, y, 2.1, { p: 'moon', life: 20, wt: 6, wipe: '-y', wd: 4, s0: 1, gl: 0.3 }); X.c('ktP08', o.x, y, 2.1, { p: 'moon', life: 20, wt: 10, wipe: 'y', wd: 4, s0: 1, gl: 0.3 }); X.c('SL3', o.x, y, 2.4, { p: 'moon', life: 26, wt: 15, s0: 0.5, gl: 0.5 }); X.bits('b.star', o.x, y, 7, { p: 'moon', sp: 4.6, wt: 15 }); } },
    kg_ichi: { st(X, o) { const T = o.life || 48; X.g('P24', X.s.x, X.s.y, 2.6, { p: 'gold', life: T, s0: 0.3, sd: 12 }); X.g('ngB2', X.s.x, X.s.y, 3.2, { p: 'gold', life: T, s0: 1.5, sd: T, a: 0.7 }); X.follow('lEmp', 0, 0.5, 1.7, { life: T, lp: 6, a: 0.4 }); X.gather('b.star', 8, T - 8, 1.4, { p: 'gold' }); },
      cut(X) { X.m('sGold', 1.15, 0.55, 3.0, { life: 24, wipe: 'x', wd: 5, s0: 1, gl: 0.4 }); X.m('ktM01', 1.1, 0.6, 2.8, { p: 'gold', life: 20, wt: 2, wipe: 'x', wd: 4, s0: 1 }); X.dust(X.x(1.2), X.s.y, 1.9, 2); X.bits('b.star', X.x(1.2), X.y(0.55), 6, { p: 'gold', sp: 4.4 }); },
      ctr(X, o) { const y = o.y - 0.55 * X.K(o.y); X.c('sIai', o.x, y, 2.8, { life: 24, s0: 0.6, gl: 0.3 }); X.m('sRise', 0.8, 0.7, 2.4, { life: 20, s0: 0.7 }); X.c('SL3', o.x, y, 2.9, { p: 'gold', life: 26, wt: 4, s0: 0.4, gl: 0.5 }); X.g('ngB2', o.x, o.y, 4.0, { p: 'gold', life: 28, s0: 0.2, sd: 14, wt: 3 }); X.b('eBImp', o.x, o.y, 2.0, { life: 28, wt: 4 }); X.bits('b.star', o.x, y, 14, { p: 'gold', sp: 6, wt: 3 }); X.shake(7); } },
    kg_kiri: { $: 'ktM07 ktM04 ktP08 ktU09 ktM01', cut(X, o) { const i = (o.i || 0) % 5, S9 = [['ktM07', 'y'], ['ktM04', '-y'], ['ktP08', 'y'], ['ktU09', '-x'], ['ktM01', 'x']][i]; X.m(S9[0], 1.0, 0.6, 2.2, { p: 'crimson', life: 17, wipe: S9[1], wd: 4, s0: 1, gl: 0.35 }); X.m('SL6', 0.9, 0.55, 2.0, { p: 'ember', life: 13, s0: 0.8, a: 0.6 }); X.dust(X.s.x, X.s.y, 1.2); X.bits('b.ember', X.x(1.1), X.y(0.55), 4, { p: 'ember', sp: 4 }); },
      end(X) { const x = X.x(1.1), y = X.s.y; X.b('ngA3', x, y, 0, { h: 3.2 * X.h, p: 'crimson', life: 32, wipe: 'y', wd: 4, s0: 1, gl: 0.4 }); X.m('sZen', 1.0, 0.8, 2.8, { life: 22, s0: 0.8, gl: 0.3 }); X.at(3, () => { X.b('eBImp', x, y, 2.4, { life: 30 }); X.g('eGlow', x, y, 2.4, { life: 60, flat: 0.5 }); X.crack(x, y, 2.8); X.bits('b.rock', x, y, 7, { p: 'stone', sp: 4.6, up: 2.4 }); }); } },
    kg_unyo: { pre(X, o) { const T = o.life || 60; X.b('uAura', X.s.x, X.s.y, 0, { h: 2.1 * X.h, rc: 'bolt', life: T, lp: 5, s0: 0.5, sd: 30, a: 0.8, zy: -6 }); X.g('P19', X.s.x, X.s.y, 3.0, { p: 'bolt', life: T, s0: 0.3, sd: 40 }); X.gather('b.bolt', 16, T - 8, 1.8, { p: 'bolt' }); for (let i = 0; i < 5; i++) X.at(8 + i * 10, () => { X.b('tLit', X.s.x + X.rnd(-0.8, 0.8) * X.h, X.s.y + X.rnd(-0.1, 0.2) * X.h, 0, { h: X.rnd(1.2, 1.9) * X.h, life: 14, f: i % 2 ? 1 : -1 }); X.g('ngB2', X.s.x, X.s.y, 2.6 + i * 0.3, { p: 'bolt', life: 18, s0: 0.4, sd: 10, a: 0.7 }); X.bits('b.rock', X.s.x, X.s.y, 2, { p: 'stone', sp: 2, up: 2.6, g: 1 }); }); },
      cut(X, o) { const x = o.x, y = o.y; X.b('ngA3', x, y, 0, { h: 4.4 * X.h, p: 'bolt', life: 38, wipe: 'y', wd: 3, s0: 1, gl: 0.6 }); X.b('tThun', x, y, 0, { h: 6.0 * X.h, life: 26, gl: 0.4, fi: 1 }); X.m('sDown', 0.9, 1.0, 1.5, { life: 22, s0: 0.9, gl: 0.4 }); X.at(3, () => { X.b('hImp', x, y, 4.2, { life: 40 }); X.g('eGlow', x, y, 4.6, { life: 90, flat: 0.5, s0: 0.3, sd: 10 }); X.g('eCrk', x, y, 5.0, { life: 110, fo: 40, s0: 0.3, sd: 9 }); X.g('P19', x, y, 4.6, { p: 'bolt', life: 44, s0: 0.3 }); X.c('TD9', x, y - 0.4 * X.h, 3.2, { p: 'bolt', life: 22, s0: 0.4 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.3; X.b('eErup', x + Math.cos(a) * 1.9 * X.h, y + Math.sin(a) * 0.85 * X.h, 1.3, { life: 30, wt: 2 + i % 3 * 2 }); } X.bits('b.rock', x, y, 12, { p: 'stone', sp: 6, up: 3 }); X.shake(12); }); } },
    kg_muto: { grab(X, o) { const y = o.y - 0.55 * X.K(o.y); X.c('hHit', o.x, y, 1.9, { life: 20, s0: 0.5 }); X.c('BD5', o.x, y, 1.6, { p: 'snow', life: 24, spin: 0.35, s0: 1.3, sd: 10 }); X.c('kKnife', o.x, y, 0.9, { life: 26, spin: 0.5, vx: X.f * 0.03 * X.h, vy: -0.075 * X.h, ay: 0.0045 * X.h, s0: 1 }); X.bits('b.star', o.x, y, 6, { p: 'silver', sp: 4.4 }); },
      thr(X, o) { X.m('sCyOv', 0.9, 0.7, 2.6, { life: 22, s0: 0.7, gl: 0.3 }); X.b('hImp', o.x, o.y, 2.8, { life: 34, wt: 3 }); X.g('eSlam', o.x, o.y, 2.6, { life: 30, wt: 3, s0: 0.3 }); X.at(3, () => { X.crack(o.x, o.y, 2.2); X.bits('b.rock', o.x, o.y, 6, { p: 'stone', sp: 4, up: 2.4 }); }); } },
    kg_tsubame: { dn(X) { X.m('sZen', 1.35, 0.75, 3.4, { life: 24, wipe: 'y', wd: 5, s0: 1, gl: 0.3 }); X.m('ktM07', 1.4, 0.7, 3.2, { p: 'moon', life: 20, wipe: 'y', wd: 4, s0: 1 }); X.dust(X.x(1.5), X.s.y, 2.2, 3); },
      up(X) { X.m('sCyUp', 1.35, 0.85, 3.6, { life: 28, s0: 0.75, gl: 0.45 }); X.m('ktM04', 1.45, 0.85, 3.4, { p: 'moon', life: 24, wipe: '-y', wd: 4, s0: 1, gl: 0.4 }); const x0 = X.x(1.2), y0 = X.y(0.7); for (let i = 0; i < 3; i++) X.c('ktM02', x0, y0, 1.5 - i * 0.25, { p: 'moon', life: 30, wt: 3 + i * 4, rot: -0.7, s0: 0.8, gl: 0.3, at: t => [x0 + X.f * t * 0.085 * X.h, y0 - t * 0.075 * X.h] }); X.g('aRing', X.x(1.4), X.s.y, 3.6, { life: 26, s0: 0.3 }); X.bits('b.star', X.x(1.4), X.y(0.7), 9, { p: 'moon', sp: 5, up: 2.4 }); } },
    kg_nitenesk: { thr(X, o) { const x0 = o.x0 === undefined ? o.x : o.x0, x1 = o.x1, y = o.y - 0.52 * X.K(o.y), f = x1 >= x0 ? 1 : -1, T = o.t || 14, at = t => [x0 + (x1 - x0) * Math.min(1, t / T), y]; X.c('kKnife', x0, y, 1.35, { f, life: T + 2, s0: 1, fo: 2, gl: 0.35, at }); X.c('SL6', x0, y, Math.abs(x1 - x0) / X.h, { an: 'l', p: 'gold', f, life: T + 10, wipe: 'x', wd: T, s0: 1, sy: 0.5, a: 0.8 }); for (let i = 0; i < 4; i++) X.c('yrbeam', x0, y, 1.6, { p: 'silver', f, life: 12, wt: i * 3, s0: 1, at: t => at(t + i * 3) }); X.m('ktM01', 0.7, 0.6, 1.9, { p: 'gold', life: 16, wipe: 'x', wd: 4, s0: 1 }); },
      pin(X, o) { const e = o.e, y9 = () => (e || o).y - 0.5 * X.K((e || o).y); X.c('ktF09', o.x, y9(), 1.5, { p: 'gold', life: 18, s0: 0.4, gl: 0.3 }); X.c('kKnife', o.x, y9(), 0.95, { life: 160, s0: 1, fo: 14, rot: 0.5, at: () => e ? (e.st === 'dead' || e.hp <= 0 || !(e.stun > 0) ? null : [e.x, y9()]) : [o.x, o.y] }); X.g('P24', o.x, o.y, 1.4, { p: 'gold', life: 60, a: 0.8 }); },
      x(X) { X.m('ktP08', 1.05, 0.62, 2.9, { p: 'gold', life: 22, wipe: 'y', wd: 4, s0: 1, gl: 0.4 }); X.m('ktM09', 1.05, 0.62, 2.9, { p: 'silver', life: 22, wt: 3, wipe: 'y', wd: 4, s0: 1, gl: 0.4 }); X.m('SL3', 1.1, 0.62, 3.1, { p: 'gold', life: 28, wt: 6, s0: 0.5, gl: 0.6 }); X.at(6, () => { X.dust(X.x(1.2), X.s.y, 2.2); X.g('ngB2', X.x(1.1), X.s.y, 3.4, { p: 'gold', life: 26, s0: 0.3, sd: 12 }); X.bits('b.star', X.x(1.1), X.y(0.6), 12, { p: 'gold', sp: 5.4 }); }); } },
    kg_kyo: { $: 'ktU02 ktM07 ktU09 ktM04 ktP08 ktM01 sBlood DV8 aPet', cut(X, o) { const i = (o.i || 0) % 6, S9 = [['ktU02', '-y'], ['ktM07', 'y'], ['ktU09', '-x'], ['ktM04', '-y'], ['ktP08', 'y'], ['ktM01', 'x']][i]; X.m(S9[0], 1.0, 0.62, 2.0 + i * 0.12, { p: i % 2 ? 'rose' : 'crimson', life: 18, wipe: S9[1], wd: 4, s0: 1, gl: 0.35 }); X.bits('b.leaf2', X.x(1.1), X.y(0.6), 4, { p: 'rose', sp: 3.6, up: 1 }); X.dust(X.s.x, X.s.y, 1.1); if (o.last) { X.m('sBlood', 1.2, 0.65, 3.2, { life: 28, s0: 0.7, gl: 0.4, wt: 2 }); X.m('DV8', 1.2, 0.7, 2.6, { p: 'rose', life: 44, s0: 0.4, grow: 0.5, wt: 3 }); X.b('aPet', X.x(1.3), X.s.y, 1.9, { life: 40, wt: 4 }); } } },
    kg_tetsu: { pre(X, o) { X.gather('b.rock', 8, o.life || 14, 1.3, { p: 'earth' }); X.g('eSlam', X.s.x, X.s.y, 1.8, { life: 18, s0: 1.4, sd: 14, a: 0.7 }); },
      hit(X, o) { const x = o.x, y = o.y; X.b('hImp', x, y, 4.0, { life: 44 }); X.b('eStomp', x, y, 4.2, { life: 36 }); X.g('eSlam', x, y, 4.8, { life: 36, s0: 0.3, sd: 10 }); X.g('eCrk', x, y, 4.0, { life: 100, fo: 36, s0: 0.4, sd: 8 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; X.b('eErup', x + Math.cos(a) * 1.75 * X.h, y + Math.sin(a) * 0.8 * X.h, 1.3, { life: 30, wt: 3 + i % 3 * 2 }); } X.m('ngA1', 0.9, 0.55, 2.6, { p: 'earth', life: 18, wipe: 'x', wd: 4, s0: 1 }); X.bits('b.rock', x, y, 12, { p: 'stone', sp: 5.6, up: 3 }); X.shake(11); } },
    kg_kame: { hit(X, o) { const x = o.x, y = o.y; X.b('ngA3', x, y, 0, { h: 3.8 * X.h, p: 'dusk', life: 36, wipe: 'y', wd: 3, s0: 1, gl: 0.5 }); X.m('sMoon', 1.0, 0.85, 3.0, { life: 24, s0: 0.8, gl: 0.3 }); X.at(3, () => { X.b('eBImp', x, y, 2.4, { life: 30 }); X.crack(x, y, 3.0); X.g('eGlow', x + X.f * 1.0 * X.h, y, 2.4, { life: 60, flat: 0.45 }); }); },
      brk(X, o) { const y = o.y - 0.55 * X.K(o.y); X.c('uAegis', o.x, y, 1.7, { life: 12, s0: 1, fo: 4, gl: 0.4 }); X.c('ktF09', o.x, y, 2.2, { p: 'dusk', life: 22, wt: 3, s0: 0.4, gl: 0.4 }); X.bits('b.shard', o.x, y, 10, { p: 'gold', sp: 5.4, up: 1.6, wt: 3 }); } },
    kg_tengu: { up(X) { X.b('aPhase', X.s.x, X.s.y, 1.6, { life: 28 }); X.b('aLeaf', X.s.x, X.s.y, 1.9, { life: 34 }); X.g('aRing', X.s.x, X.s.y, 3.0, { life: 24, s0: 0.3 }); X.follow('aRib', -0.3, 0.6, 1.8, { life: 18, wt: 4 }); X.dust(X.s.x, X.s.y, 1.7); },
      dn(X, o) { const x = o.x, y = o.y; X.b('ngA3', x, y, 0, { h: 3.0 * X.h, p: 'wind', life: 30, wipe: 'y', wd: 3, s0: 1, gl: 0.4 }); X.m('sDown', 0.7, 0.95, 1.3, { life: 20, s0: 0.9, gl: 0.3 }); X.g('aSpin', x, y, 3.9, { life: 40, lp: 5, s0: 0.3, sd: 10 }); X.g('aRing', x, y, 4.4, { life: 30, s0: 0.2, sd: 13 }); X.b('eDust', x, y, 2.6, { life: 34 }); X.crack(x, y, 2.4); X.b('aLeaf', x, y, 2.6, { life: 44, wt: 3 }); X.bits('b.leaf', x, y - 0.3 * X.h, 14, { p: 'wind', sp: 5.4, up: 2, g: 1.4 }); X.shake(6); } },
    kg_matoi: { thr(X, o) { const x0 = X.x(0.4), y0 = X.y(0.5), x1 = o.x1 !== undefined && o.i !== undefined ? o.x1 : o.x, y1 = o.y - 0.5 * X.K(o.y), D = Math.max(0.6, Math.hypot(x1 - x0, y1 - y0) / X.h), f = x1 >= x0 ? 1 : -1, an = Math.atan2(y1 - y0, Math.abs(x1 - x0) || 1), n = Math.max(1, Math.ceil(D / 0.7)); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; X.c('hChain', x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, D / n * 1.12, { f, rot: an, wt: Math.round(u * 8), life: 20 - Math.round(u * 6), s0: 1, fo: 4 }); } X.at(8, () => { X.c('hHit', x1, y1, 1.5, { life: 18, s0: 0.5 }); X.bits('b.star', x1, y1, 4, { p: 'silver', sp: 4 }); }); },
      tie(X, o) { const e = o.e || o, L9 = o.life || 120; for (let i = 0; i < 3; i++) X.c('hChain', o.x, o.y, 0.7, { life: L9, s0: 0.6, rot: [0.16, -0.14, 0.12][i], fo: 10, a: 0.95, at: () => o.e && (e.st === 'dead' || e.hp <= 0) ? null : [e.x, e.y - (0.34 + i * 0.17) * X.K(e.y)] }); },
      cut(X, o) { const y = o.y - 0.55 * X.K(o.y); X.m('sNag', 0.9, 0.6, 2.4, { life: 24, s0: 0.7, gl: 0.3 }); X.c('CL9', o.x, y, 2.1, { p: 'silver', life: 20, spin: 0.4, s0: 0.5 }); X.c('sCrim', o.x, y, 2.0, { life: 22, wt: 4, s0: 0.6, gl: 0.3 }); X.bits('b.drop', o.x, y, 6, { p: 'blood', sp: 4, wt: 4 }); } },
    kg_ten: { st(X, o) { const T = o.life || 120; X.g('P24', X.s.x, X.s.y, 3.0, { p: 'gold', life: T, s0: 0.3, at: () => [X.s.x, X.s.y] }); X.follow('lKai', 0, 0.52, 2.0, { life: T, lp: 7, spin: 0.06, a: 0.75, fo: 14 }); X.follow('CL9', 0, 0.5, 1.8, { p: 'gold', life: T, spin: 0.14, a: 0.5 }); X.bits('b.star', X.s.x, X.y(0.5), 8, { p: 'gold', sp: 3.6 }); },
      ctr(X, o) { const y = o.y - 0.55 * X.K(o.y); X.follow('lHit', 0.35, 0.6, 1.5, { life: 16, s0: 0.3 }); X.c('sKat', o.x, y, 2.6, { life: 22, s0: 0.7, gl: 0.4 }); X.c('ktF03', o.x, y, 2.0, { p: 'gold', life: 20, wt: 3, s0: 0.4, gl: 0.4 }); X.bits('b.star', o.x, y, 6, { p: 'gold', sp: 4.6, wt: 2 }); } } };
  (function reg() { const E = G.ESK; if (!E || !E.L || !E.DESC || !E.VF) return G.WAIT(reg, 200); for (const s of SK) if (!E.L.some(q => q.id === s.id)) { s.pw = () => { const it = ON(GID[s.id]); return it ? kOf(it) : 1; }; E.L.push(s); } Object.assign(E.VF, VFK);   /* pw＝裝備強度（隨等級變強），裝備技頁顯示 */ for (const id in GID) { const t = GEAR[GID[id]][5].split('｜裝備技「')[1]; if (t) E.DESC[id] = t.replace(/^[^」]*」：/, '').replace(/（\d+ 秒）$/, ''); } })();

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page || !I.page._kg) return G.WAIT(hkT, 500); if (I.page._kgg) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'none') return r;   /* r3.748.0：劍豪裝備改由測試頁「裝備」分頁的專屬裝備分組提供 */
    try { u.grid(Object.keys(OF).map(kid => ['取得：' + GEAR[OF[kid]][0] + '（完整）', () => { const it = MB.make(OF[kid], R.d().lv || 1); if (R.addItem(it)) G.UI.toast('已放進背包：' + R.name(it)); }]), u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._kgg = 1; I.page._kg = 1; I.page._dj4 = 1; I.page._dj3 = 1; I.page._dj2 = 1; I.page._dj = 1; })();
}));
