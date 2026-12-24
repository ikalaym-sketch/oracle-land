/* ==========================================================================
 * 檔案    : js/257_eqskill.js
 * 版本    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 舊版    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.829.0  (2026-12-23)　程式打包成四包；舊選單與舊戰鬥介面刪除；橫幅、提示框、名牌、地名、區域等級、招名、練習卡、下拉小窗改水墨；補回夥伴信物
 * 舊版    : r3.667.0  (2026-12-11)　任務頁重排：頂列類型（全部／主線／支線／委託／可接／已完成）、章節選單（預設本章、可選各章與全部、標未完成數）、指引設定收進選單；左清單（追蹤置頂、類型色標、目標＋進度條、地點）＋前面章節未完成可展開；右詳情（說明、步驟、地點、獎勵、追蹤鍵；主線目標是支線時可跳過去）。左欄「武器」改「技能」、可上下滑動、系統上方加「圖鑑」（妖怪・人物）
 * 舊版    : r3.658.0  (2026-12-11)　第二～六批素材接入：兌換／貨幣／裝備技／外觀圖示、四區寶箱、調查點物件與重出版、外傳祈願臺、兩岸城祭典夜（攤位亮燈、河燈漂流、煙火）
 * 舊版    : r3.606.0  (2026-12-09)　勾玉：屬性玉併入派系（屬性印）、數值保底、新鑲嵌頁；裝備技移到武器
 * 說明    : 一、規則：套裝 4 件湊齊、三神器三件同時裝備 → 可用裝備技。原本 4 件自動發動的效果收進裝備技（88 的 ON.own／ON.set）。
 *               同時有兩個以上：選單「裝備 › 裝備技」選一個生效（rpg.esel）。按鍵在奧義鍵上方，只有可用時出現，顯示冷卻；鍵盤 P。
 *           二、裝備技（v6 第十一節）：
 *               （疾風陣、狐之舞、天門開 的效果在 303；劍豪 13 招在 337、巨龍吐息在 346、埃癸斯之盾在 258、魔獸化在 259）
 *               水鏡結界（水鏡）5 秒內受到的攻擊不扣血，以 200% 反彈　60 秒
 *               萬雷（雷鳴）前方連劈 8 道落雷，各 180%；所有招式冷卻 −3 秒　45 秒
 *               鬼火纏身（鬼火）10 秒內身邊鬼火每 0.5 秒燒 60%；擊殺爆炸 200%　60 秒
 *               大潮（潮鳴）前方巨浪 300%，推開並倒地 1.5 秒；自己 5 秒減傷 30%　50 秒
 *               黃泉引（黃泉）範圍內血量低於 30% 的一般敵人直接倒下；頭目 600%　60 秒
 *               天照（三神器三件）光柱雨 10 道，各 400%　60 秒（原本每 60 秒自動）
 *           三、草薙劍「叢雲・疾風」改被動：攻擊速度 +25%、移動速度 +15%、攻擊 +30%（不再放巨大風斬）。
 *               陽陣號令（陽陣）10 秒內夥伴攻擊 +30%　90 秒（r3.404.0）　英靈降臨（英靈殿 4 件）3 名英靈戰士助戰 20 秒　90 秒（r3.404.0）
 *               天槍（昆古尼爾）往前砸下長槍 800%　60 秒（原本每 60 秒自動，r3.404.0）　命運女神（諾倫之線）召喚一位女神助戰 30 秒　60 秒（原本自動，r3.404.0）
 *           之後再接：埃癸斯之盾、魔獸化。
 * 存檔    : rpg.esel（選的裝備技）、rpg.escd（冷卻，跨地圖保留）
 * 依賴    : 88_rune（G.RUNE.ON／dmg／near／strike／tideFx／mirrorFx／s2）、04_ui（B.es、UI.vis）、15_skill（BUFF）、16_growth（spdBonus）、17_menu2（GROUPS）
 * ========================================================================== */
'use strict';
(function () {
  const R = G.RPG, RU = G.RUNE; if (!R || !RU) return;
  const d = () => R.d(), H = G.H, HH = () => G.HERO_H, SD = y => G.SC.depth(y), sec = s => Math.round(s * 60);
  const ON = () => RU.ON, BF = () => G.BUFF;
  const ESK = G.ESK = { act: {}, L: [] };
  /* 效果視窗：開 ON.set[k] 一段時間，結束關掉 */
  function win(k, s, setup, done) { ESK.act[k] = sec(s); ON().set[k] = 1; if (setup) setup(); ESK.end = ESK.end || {}; ESK.end[k] = done; }
  function stepWin() { for (const k in ESK.act) if (--ESK.act[k] <= 0) { delete ESK.act[k]; if (!(k in { mirror_g: 1, onibi_g: 1 })) delete ON().set[k]; const f = ESK.end && ESK.end[k]; if (f) { ESK.end[k] = null; f(); } } }
  const hz = () => HH() * SD(H.y);
  const banner = (n, s) => G.UI.banner(n, s);
  /* ---------- 裝備技的畫面：跟天下爭霸同一套招式圖（431 G.MFX、436 特效庫）----------
   * VF[招][段名] = (X, o) => …（只畫畫面，傷害照各招自己的程式）；只載「目前生效」那一招的圖。圖還沒到 → 回 false，呼叫端走原本的畫面 */
  const VF = ESK.VF = {}, BX = () => G.TK.KZ.FXK.BX; let vId = null;
  ESK.vf = (id, seg, o) => { const M = G.MFX, f = VF[id] && VF[id][seg]; if (!f || !M || !M.on || !M.use('esk:' + id)) return false; M.run(H, 2, f, o); return true; };
  function vNeed() { const M = G.MFX, s = ESK.cur(), id = s && VF[s.id] ? s.id : null; if (!M || !M.on) return; if (vId && vId !== id) M.free('esk:' + vId); vId = id; if (id && !M.on('esk:' + id, 1)) M.need('esk:' + id, VF[id]); }
  const vfx = ESK.vf, HX = X => () => [X.s.x, X.s.y];   /* HX：貼地的圖跟著主角走 */
  Object.assign(VF, {
    wind: { on(X) { X.b('aPhase', X.s.x, X.s.y, 2.0, { life: 36, s0: 0.5 }); X.g('aRing', X.s.x, X.s.y, 4.2, { life: 30, s0: 0.2, sd: 14 }); X.bits('b.leaf', X.s.x, X.y(0.5), 14, { p: 'wind', sp: 4.6, up: 1.4, g: 1 }); }, lp(X) { X.g('aSpin', X.s.x, X.s.y, 2.0, { life: 46, lp: 5, at: HX(X), a: 0.8 }); X.follow('aRib', -0.35, 0.5, 1.5, { life: 26, a: 0.75 }); X.bits('b.leaf', X.s.x, X.y(0.3), 2, { p: 'wind', sp: 2.4, up: 1.6, g: 0.6 }); } },
    mirror: { on(X, o) { const L9 = o.life || 300; X.b('wVeil', X.s.x, X.s.y, 2.0, { life: L9, lp: 7, s0: 0.4, sd: 10, a: 0.8, at: () => [X.s.x, X.s.y + 0.04 * X.h] }); X.g('wRing', X.s.x, X.s.y, 3.4, { life: 34, s0: 0.2, sd: 14 }); X.g('P24', X.s.x, X.s.y, 2.2, { p: 'water', life: L9, at: HX(X), a: 0.7 }); }, hit(X, o) { X.follow('wBurst', 0.5, 0.55, 1.5, { life: 20, s0: 0.4 }); X.c('CN7', X.s.x + X.f * 0.7 * X.h, X.y(0.55), 1.3, { p: 'ice', life: 16, s0: 0.4 }); X.c('wArc', o.x, o.y - 0.5 * X.K(o.y), 1.9, { life: 22, wt: 4, s0: 0.6 }); X.bits('b.drop', o.x, o.y - 0.5 * X.K(o.y), 7, { p: 'water', sp: 4, up: 1.4, wt: 4 }); } },
    foxfire: { on(X) { X.c('FI3', X.s.x, X.y(0.5), 2.2, { p: 'ghost', life: 26, s0: 0.3 }); for (let i = 0; i < 3; i++) X.at(4 + i * 5, () => { const x = X.s.x + [-1.1, 1.1, 0][i] * X.h, y = X.s.y + [-0.12, -0.12, 0.2][i] * X.h; X.b('FI4', x, y, 1.1, { p: 'ghost', life: 34, s0: 0.4 }); X.g('FI5', x, y, 1.5, { p: 'ghost', life: 40 }); }); X.bits('b.flame', X.s.x, X.y(0.6), 10, { p: 'ghost', sp: 3.6, up: 1.6, g: 0.4 }); } },
    thunder: { on(X) { X.follow('tLit', 0, 0.7, 1.3, { life: 22, a: 0.85 }); X.g('P19', X.s.x, X.s.y, 2.6, { p: 'bolt', life: 30 }); X.shake(3); }, bolt(X, o) { X.b('tThun', o.x, o.y, 0, { h: 4.4 * X.K(o.y), life: 24, gl: 0.3, fi: 1 }); X.g('P19', o.x, o.y, 2.0, { p: 'bolt', life: 30, wt: 1 }); X.c('TD9', o.x, o.y - 0.35 * X.K(o.y), 1.6, { p: 'bolt', life: 18, wt: 2, s0: 0.4 }); X.g('eCrk', o.x, o.y, 1.3, { life: 60, fo: 26, wt: 2 }); X.bits('b.bolt', o.x, o.y - 0.3 * X.h, 5, { p: 'bolt', sp: 5, up: 1.4 }); X.shake(5); } },
    onibi: { on(X, o) { X.g('FI5', X.s.x, X.s.y, 3.0, { p: 'ghost', life: 40, s0: 0.3, sd: 12 }); X.orbit('FI1', 6, o.life || 600, 1.25, { p: 'ghost', sz: 0.62, up: 1 }); X.b('FI6', X.s.x, X.s.y, 2.4, { p: 'ghost', life: 30, s0: 0.5 }); }, tick(X, o) { X.c('FI3', o.x, o.y - 0.4 * X.K(o.y), 1.2, { p: 'ghost', life: 18, s0: 0.4 }); X.bits('b.flame', o.x, o.y - 0.4 * X.K(o.y), 3, { p: 'ghost', sp: 2.6, up: 1.4, g: 0.4 }); }, boom(X, o) { BX().blast(X, { x: o.x, y: o.y - 0.45 * X.K(o.y), gy: o.y, el: 'fox', w: 2.6 * X.K(o.y) }); } },
    tide: { go(X) { const x0 = X.s.x, y0 = X.s.y, D = 5; X.g('wSum', x0, y0, 3.0, { life: 34 }); for (const [n, w, wt, dy] of [['wTid2', 4.4, 0, 0], ['wTsu', 3.2, 9, 0.35]]) X.b(n, x0, y0, w, { life: 46, lp: 7, wt, s0: 0.5, sd: 10, fo: 12, at: t => [x0 + X.f * (0.6 + (D - 0.6) * Math.min(1, t / 34)) * X.h, y0 + dy * X.h] }); for (let i = 1; i <= 4; i++) X.at(i * 8, () => { X.b('wSpl', x0 + X.f * i * 1.2 * X.h, y0 + (i % 2 ? 0.3 : -0.2) * X.h, 1.9, { life: 26 }); X.bits('b.drop', x0 + X.f * i * 1.2 * X.h, y0 - 0.5 * X.h, 5, { p: 'water', sp: 4, up: 2.2 }); }); X.shake(6); }, me(X, o) { X.b('wVeil', X.s.x, X.s.y, 1.8, { life: o.life || 300, lp: 8, a: 0.45, at: () => [X.s.x, X.s.y + 0.04 * X.h] }); } },
    yomi: { $: 'dSoul b.flame', on(X) { X.g('dMark', X.s.x, X.s.y, 6.0, { life: 60, s0: 0.2, sd: 18 }); X.g('P33', X.s.x, X.s.y, 5.0, { p: 'ghost', life: 60, s0: 0.3, sd: 16 }); X.shake(3); }, hand(X, o) { X.g('P33', o.x, o.y, o.big ? 3.2 : 1.8, { p: 'ghost', life: 56 }); X.b('dHand', o.x, o.y + 0.08 * X.h, o.big ? 3.4 : o.kill ? 2.1 : 1.4, { life: 52, s0: 0.5, sd: 9 }); if (o.kill || o.big) X.at(12, () => { X.c('dSoul', o.x, o.y - 0.6 * X.h, 1.3, { life: 34, vy: -1.4 }); X.bits('b.flame', o.x, o.y - 0.3 * X.h, 6, { p: 'ghost', sp: 3, up: 1.6, g: 0.2 }); }); } },
    tenmon: { on(X) { X.b('lWing', X.s.x, X.s.y - 0.05 * X.h, 2.8, { life: 54 }); X.g('P24', X.s.x, X.s.y, 4.0, { p: 'holy', life: 44, s0: 0.2, sd: 16 }); X.b('lPil2', X.s.x, X.s.y, 0, { h: 4.4 * X.h, life: 34 }); X.bits('b.star', X.s.x, X.y(0.6), 10, { p: 'holy', sp: 4, up: 1.6, g: 0.6 }); }, lp(X) { X.g('P24', X.s.x, X.s.y, 1.7, { p: 'holy', life: 62, at: HX(X), a: 0.75 }); X.bits('b.star', X.s.x, X.y(0.4), 1, { p: 'holy', sp: 1.6, up: 1.6, g: 0.2 }); }, rdy(X) { X.follow('lHit', 0.35, 0.65, 1.3, { life: 24, s0: 0.3 }); X.follow('fxsoft', 0.35, 0.65, 0.7, { p: 'holy', life: 90, a: 0.6 }); }, up(X, o) { X.b('lCross', o.x, o.y, 0, { h: 3.6 * X.K(o.y), life: 36, s0: 0.7 }); X.m('sRise', 1.0, 0.8, 2.6, { life: 22, s0: 0.7, gl: 0.3 }); X.g('P24', o.x, o.y, 2.6, { p: 'holy', life: 34, s0: 0.3 }); X.bits('b.star', o.x, o.y - 0.6 * X.h, 10, { p: 'holy', sp: 5, up: 2 }); X.shake(4); } },
    ama: { on(X) { X.c('lSun', X.s.x, X.s.y - 2.3 * X.h, 2.4, { life: 110, lp: 9, s0: 0.3, sd: 16 }); X.g('SP4', X.s.x, X.s.y, 5.2, { p: 'holy', life: 110, s0: 0.2, sd: 22 }); }, pil(X, o) { X.b('lPil2', o.x, o.y, 0, { h: 5.2 * X.K(o.y), life: 34, fi: 1 }); X.b('lCross', o.x, o.y, 1.5, { life: 30, wt: 2 }); X.g('P24', o.x, o.y, 2.2, { p: 'holy', life: 34, s0: 0.3 }); X.c('lHit', o.x, o.y - 0.4 * X.K(o.y), 1.7, { life: 22, wt: 2, s0: 0.4 }); X.shake(4); } },
    yojin: { on(X) { X.m('uSound', 0.7, 0.75, 1.7, { life: 28, s0: 0.5 }); for (let i = 0; i < 2; i++) X.g('uAegis', X.s.x, X.s.y, 6.0, { wt: i * 9, life: 36, flat: 0.45, s0: 0.2, sd: 16 }); X.b('uAura', X.s.x, X.s.y, 0, { h: 1.7 * X.h, rc: 'holy', life: 46, lp: 6, a: 0.8, zy: -6 }); X.shake(3); }, al(X, o) { X.b('uAura', o.x, o.y, 0, { h: 1.5 * X.K(o.y), rc: 'holy', life: 44, lp: 6, a: 0.8, zy: -6 }); X.b('uVow', o.x, o.y - 0.4 * X.h, 1.1, { life: 34 }); } },
    gung: { go(X, o) { const x = o.x, y = o.y, T = 24, f = -X.f, w = 6.0; X.g('P24', x, y, 5.6, { p: 'gold', life: 40, s0: 0.2, sd: 20 }); X.b('lPil2', X.s.x, X.s.y, 0, { h: 3.6 * X.h, life: 20 }); X.gather('b.star', 10, 16, 1.6, { p: 'gold' });
        X.b('pGung', x, y, w, { f, life: T + 1, fe: 99, s0: 1, fi: 6, fo: 1, gl: 0.3, at: t => { const u = t < 10 ? 0 : (t - 10) / (T - 10), q = 1 - Math.min(1, u * u); return [x - X.f * q * 2.6 * X.h, y + 0.04 * X.h - q * 4.2 * X.h]; } });   /* 第一格＝斜著往下的長槍；落地後從第二格（插地爆開）接著播 */
        X.at(T, () => { X.b('hImp', x, y, 5.0, { life: 46 }); X.b('pGung', x, y, w, { f, life: 44, s0: 1, fi: 1, gl: 0.3 }); X.c('lHit', x, y - 0.5 * X.h, 3.4, { life: 24, s0: 0.3 }); X.g('eCrk', x, y, 5.8, { life: 110, fo: 40, s0: 0.3, sd: 9 }); X.g('eGlow', x, y, 4.8, { life: 90, flat: 0.5 }); X.g('ngB2', x, y, 7.4, { p: 'gold', life: 34, s0: 0.2, sd: 16 }); for (let i = 0; i < 8; i++) { const b = i / 8 * 6.283; X.b('eErup', x + Math.cos(b) * 2.4 * X.h, y + Math.sin(b) * 1.05 * X.h, 1.5, { life: 32, wt: 2 + i % 3 * 2 }); } X.bits('b.rock', x, y, 12, { p: 'stone', sp: 6.4, up: 3 }); }); } },
    ein: { on(X, o) { X.b('lCross', o.x, o.y, 0, { h: 3.4 * X.K(o.y), life: 40, s0: 0.7 }); X.g('P24', o.x, o.y, 1.8, { p: 'holy', life: 44, s0: 0.3 }); X.bits('b.star', o.x, o.y - 0.5 * X.h, 6, { p: 'holy', sp: 3, up: 1.4, g: 0.4 }); } } });
  const SK = [
    { id: 'wind', n: '疾風陣', src: '風切', cd: 40, ok: () => ON().own.wind, run() { banner('疾風陣', '風球繞身'); vfx('wind', 'on'); win('wind', 10, () => { const O = ON(); O.windN = 6; O.windK = 1.5; const P = RU.PET; if (P) { P.ball = Array.from({ length: 6 }, (_, i) => ({ a: i * 6.2832 / 6, i, u: 0 })); P.ballT = 0; } BF().add('mspd', 20, sec(10)); }, () => { const O = ON(); O.windN = 0; O.windK = 0; }); } },
    { id: 'mirror', n: '水鏡結界', src: '水鏡', cd: 60, ok: () => ON().own.mirror, run() { banner('水鏡結界', '5 秒內攻擊全部反彈'); ESK.act.mirror_g = sec(5); if (!vfx('mirror', 'on', { life: sec(5) })) RU.s2 && RU.s2('fx_hikagami', { x: H.x, y: H.y, k: 1.1, life: 40, z: 0.8, add: 1 }); } },
    { id: 'foxfire', n: '狐火百鬼', src: '狐火', cd: 50, ok: () => ON().own.foxfire, run() { banner('狐火百鬼', '會心放出狐火'); win('foxfire', 8, () => { const O = ON(); O.foxK = 80 / 60; O.foxCd = 0.25; BF().add('crit', 30, sec(8)); }, () => { const O = ON(); O.foxK = 0; O.foxCd = 0; }); } },
    { id: 'thunder', n: '萬雷', src: '雷鳴', cd: 45, ok: () => ON().own.thunder, run() { banner('萬雷', '前方連劈 8 道落雷'); const f = H.face, x0 = H.x, y0 = H.y, k = hz(); vfx('thunder', 'on');
        for (let i = 0; i < 8; i++) G.STORY.later(i * 7, () => { const x = x0 + f * k * (0.8 + i * 0.55), y = y0 + (i % 2 ? 26 : -26); if (!vfx('thunder', 'bolt', { x, y })) RU.strike && RU.strike(x, y, 6); for (const e of RU.near(x, y, k * 0.9)) RU.dmg(e, 1.8, true); });
        for (const c in H.cd) if (H.cd[c] > 0) H.cd[c] = Math.max(0, H.cd[c] - 180); } },
    { id: 'onibi', n: '鬼火纏身', src: '鬼火', cd: 60, ok: () => ON().own.onibi, run() { banner('鬼火纏身', '身邊的鬼火燒灼敵人'); vfx('onibi', 'on', { life: sec(10) }); win('onibi', 10, () => { ON().onibiK = 200 / 150; }, () => { ON().onibiK = 0; }); ESK.act.onibi_g = sec(10); } },
    { id: 'tide', n: '大潮', src: '潮鳴', cd: 50, ok: () => ON().own.tide, run() { banner('大潮', '巨浪推開敵人'); const k = hz(), x0 = H.x, y0 = H.y, f = H.face, hs = new Set(); if (vfx('tide', 'go')) vfx('tide', 'me', { life: sec(5) }); else RU.tideFx && RU.tideFx(x0 + f * k * 1.4, y0);
        for (let i = 0; i < 6; i++) G.STORY.later(3 + i * 6, () => { const cx = x0 + f * k * (0.7 + i * 0.86); for (const e of RU.near(cx, y0, k * 1.5)) { if (hs.has(e) || (e.x - x0) * f < -k * 0.4) continue; hs.add(e); RU.dmg(e, 3.0, true); const hv = e.boss || e.bb || e.enc; e.kb = f * (hv ? 4 : 13) / (e.ratio || 1); if (!hv) { e.stun = Math.max(e.stun || 0, 90); if (G.KT && G.KT.lift) G.KT.lift(e, 0.35); e.stun = Math.max(e.stun || 0, 90); } } });
        BF().add('dr', 30, sec(5)); } },
    { id: 'yomi', n: '黃泉引', src: '黃泉', cd: 60, ok: () => ON().own.yomi, run() { banner('黃泉引', '黃泉之手把弱者拖走'); const k = hz(); vfx('yomi', 'on');
        for (const e of RU.near(H.x, H.y, k * 4)) { const boss = e.boss || e.bb || e.enc; if (!vfx('yomi', 'hand', { x: e.x, y: e.y, big: !!boss, kill: !boss && e.hp / e.hpMax < 0.3 })) RU.s2 && RU.s2('fx_yomi_hand', { x: e.x, y: e.y, k: 1.1, life: 34 });
          G.STORY.later(12, () => { if (!e || e.st === 'dead' || e.hp <= 0) return; if (!boss && e.hp / e.hpMax < 0.3) { e.hp = 1; RU.dmg(e, 99, true); } else if (boss) RU.dmg(e, 6.0, true); }); } } },
    { id: 'tenmon', n: '天門開', src: '天門', cd: 90, ok: () => ON().own.tenmon, run() { banner('天門開', '每次命中降下光柱'); win('tenmon', 12, () => { const O = ON(); O.tenN = 1; O.tenK = 0.5; BF().add('atk', 20, sec(12)); BF().add('armorP', 20, sec(12)); }, () => { const O = ON(); O.tenN = 0; O.tenK = 0; }); } },
    { id: 'ama', foe: 1, n: '天照', src: '三神器', cd: 60, ok: () => ON().jg3, run() { ON().amaGo = 1; } },
    { id: 'yojin', n: '陽陣號令', src: '陽陣', cd: 90, ok: () => ON().own.yojin, run() { banner('陽陣號令', '我方攻擊 +30%'); ESK.act.yojin_g = sec(10); G.AU && G.AU.sfx && G.AU.sfx('heavy');
        if (vfx('yojin', 'on')) { for (const a of ((G.PARTY && G.PARTY.list) || []).concat(G.BOSS ? [].concat(...G.BOSS.allies.map(q => q.units || [])) : [])) if (a && a.x !== undefined && a.hp > 0) vfx('yojin', 'al', { x: a.x, y: a.y }); } else G.VX && G.VX.ring && G.VX.ring({ x: H.x, y: H.y, r1: 3.5, life: 36, col: '255,210,120', lw: 0.07 }); } },
    { id: 'ein', foe: 1, n: '英靈降臨', src: '英靈殿', cd: 90, ok: () => G.GDX && G.GDX.einN() >= 4, run() { banner('英靈降臨', '三名英靈戰士前來助戰'); einCall(); } },
    { id: 'gung', n: '天槍', src: '昆古尼爾', cd: 60, ok: () => G.GDX && G.GDX.has('gd_gungnir'), pw: () => { const it = G.MEIBUTSU.ON().gd_gungnir; return it ? 1 + Math.min(100, it.lv || 1) / 200 : 1; }, run() { G.GDX.gung = 1; banner('天槍', '永恆之槍從天而降'); } },
    { id: 'norn', foe: 1, n: '命運女神', src: '諾倫之線', cd: 60, ok: () => G.GDX && G.GDX.has('gd_norn'), run() { G.GDX.norn = 1; } }];
  /* 英靈降臨：3 名英靈劍盾兵（第 21 批英靈兵圖），20 秒，不會被打倒；攻擊最近的敵人 */
  const EIN = G.EINS = []; const EU = 'rg_einherjar_sword';   /* r3.471.0：G.EINS 給 286（英靈也會被打） */
  function einCall() { if (G.ASSET && G.ASSET.enemies) G.ASSET.enemies([EU]); EIN.length = 0; for (let i = 0; i < 3; i++) { const a = -1.2 + i * 1.2, p = (G.SC.snap && G.SC.snap(H.x + Math.cos(a) * 70 - H.face * 30, H.y + Math.sin(a) * 30, 'walk', 120)) || [H.x, H.y];
      EIN.push({ _ein: 1, x: p[0], y: p[1], face: H.face, st: 'walk', t: 0, cd: 20 + i * 12, life: sec(20), ph: i * 300, a: 0 }); vfx('ein', 'on', { x: p[0], y: p[1] }); } }
  const eFoes = () => G.E.filter(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && e.alpha !== 0);   /* r3.541：訓練場的怪也打 */
  function einStep() { for (const u of EIN) { u.t++; u.life--; if (u.cd > 0) u.cd--; let b = null, bd = 520; for (const e of eFoes()) { const dd = Math.hypot(e.x - u.x, (e.y - u.y) * 1.4); if (dd < bd) { bd = dd; b = e; } }
      if (u.st === 'atk') { if (u.t * 16.7 >= 700) { u.st = 'walk'; u.t = 0; } else if (!u.hit && u.t * 16.7 >= 330 && u.tg && u.tg.st !== 'dead') { u.hit = 1; G.damageOni(u.tg, 2.2, false, false, { party: u, atk: R.S.atk, crit: 10, critD: 150 }); } continue; }
      const tx = b ? b.x : H.x - H.face * 50 + (u.ph % 60) - 30, ty = b ? b.y : H.y + ((u.ph / 60) % 3 - 1) * 24, dx = tx - u.x, dy = ty - u.y, dd = Math.hypot(dx, dy * 1.4);
      if (b && dd <= 58 + (G.bodyX ? G.bodyX(b) : 20)) { u.face = Math.sign(dx) || u.face; if (u.cd <= 0) { u.st = 'atk'; u.t = 0; u.hit = 0; u.tg = b; u.cd = 50; } continue; }
      if (dd > 10) { const sp = 2.4, nx = u.x + dx / dd * sp, ny = u.y + dy / dd * sp * 0.7; if (G.SC.walkable(nx, ny)) { u.x = nx; u.y = ny; } else if (G.SC.walkable(nx, u.y)) u.x = nx; if (Math.abs(dx) > 3) u.face = Math.sign(dx); u.mv = 1; } else u.mv = 0; }
    for (let i = EIN.length - 1; i >= 0; i--) if (EIN[i].life <= 0) EIN.splice(i, 1); }
  function einDraw(u) { const un = G.enemyUnit && G.enemyUnit(EU); if (!un) return; const X = un.act, s = SD(u.y), sc0 = HH() * (un.ratio || 1) * s / (un.vm || un.refE || 140), A = G.ANIM;
    const rec = u.st === 'atk' ? X.attack || X.walk : u.mv ? X.walk : X.idle || X.walk; if (!rec) return; const fr = A.frameAt(rec, u.st === 'atk' ? u.t * 16.7 : G.t * 16.7 + u.ph, u.st === 'atk' ? 700 : undefined);
    const al = Math.min(1, u.life / 30, (sec(20) - u.life) / 15 + 0.2);     A.draw(un, fr, u.x, u.y, sc0 * (rec.k || 1), u.face < 0, al); }
  (function hkO() { const Oc = G.OCC; if (!Oc || !Oc.add) return setTimeout(hkO, 80); const oa = Oc.add.bind(Oc); Oc.add = function (L) { oa(L); for (const u of EIN) L.push({ y: u.y, oc: { fn: () => einDraw(u) } }); }; })();
  /* 陽陣號令：夥伴（合戰中＝全體我方）造成的傷害 +30% */
  const dm0 = G.damageOni; G.damageOni = function (e, m, big, fc, opt) { if (ESK.act.yojin_g > 0 && opt && opt.party) { const a = Array.prototype.slice.call(arguments); a[1] = m * 1.3; return dm0.apply(this, a); } return dm0.apply(this, arguments); };
  ESK.L = SK;
  const avail = () => SK.filter(s => { try { return !!s.ok(); } catch (x) { return false; } });
  ESK.cur = () => { const L = avail(); if (!L.length) return null; const r = d(); return L.find(s => s.id === r.esel) || L[0]; };
  const cdOf = () => { const r = d(); return r.escd = r.escd || {}; };
  function fire() { const s = ESK.cur(); if (!s || G.mode !== 'play') return; const c = cdOf(), nocd = !!(G.CHEAT && G.CHEAT.on.nocd); if ((c[s.id] || 0) > 0 && !nocd) return;
    if (s.foe && !G.E.some(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && e.alpha !== 0 && Math.hypot(e.x - H.x, e.y - H.y) < HH() * 7)) { G.UI.toast('附近沒有敵人'); return; } if (s.can) { const w = s.can(); if (w) { G.UI.toast(w); return; } }   /* 打不到人的招：不發動、不進冷卻 */   /* r3.405.0：召喚類沒敵人不發動、不進冷卻 */
    if (G.DLG.active() || G.SC.trans || (H.act && /hurt|down/.test(H.act.kind || ''))) return; c[s.id] = nocd ? 0 : sec(s.cd); G.SAVE.markDirty();   /* r3.429.0：測試「技能無冷卻」含裝備技 */ try { s.run(); } catch (x) { console.warn('esk', x); } }
  /* 每格：輸入、冷卻、效果視窗、水鏡／鬼火 */
  let onT = 0;
  (function hh() { if (!G.heroStep || !G.IN) return setTimeout(hh, 60); const hs0 = G.heroStep; G.heroStep = function () { const IN = G.IN; if (IN.es) { IN.es = false; fire(); }
      try { if (G.mode === 'play' && !G.DLG.active()) { const c = cdOf(); for (const k in c) if (c[k] > 0) c[k]--; stepWin();
          if (EIN.length) einStep();
          if (ESK.act.onibi_g && ++onT % 30 === 0) for (const e of RU.near(H.x, H.y, hz() * 1.6)) { RU.dmg(e, 0.6, false); if (!vfx('onibi', 'tick', { x: e.x, y: e.y })) RU.s2 && RU.s2('fx_onibi', { x: e.x, y: e.y, k: 0.7, life: 18 }); } if (G.t % 45 === 0) vNeed(); if (ESK.act.wind2 && G.t % 26 === 0) vfx('wind', 'lp'); if (ESK.act.ten2 && G.t % 50 === 0) vfx('tenmon', 'lp'); } } catch (x) {}
      return hs0.apply(this, arguments); }; })();
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { if (ESK.act.mirror_g > 0) { const n = RU.nearest(srcX !== undefined ? srcX : H.x, H.y, hz() * 6); if (n && (n._mr || 0) < G.t) { n._mr = G.t + 20; if (!vfx('mirror', 'hit', { x: n.x, y: n.y })) RU.mirrorFx && RU.mirrorFx(n); G.STORY.later(4, () => RU.dmg(n, 2.0, true)); } H.inv = Math.max(H.inv || 0, 10); return false; } return hh0.apply(this, arguments); };
  /* 按鍵：用 04 的 round 畫，名稱取前兩字 */
  ESK.draw = function (b, round) { const s = ESK.cur(); if (!s || !b) return; const c = cdOf()[s.id] || 0; b.label = s.n.slice(0, 2); round(b, 'es', false, c ? c / sec(s.cd) : 0, s.n.slice(0, 4), c <= 0 && G.t % 120 < 60 && !!G.E.some(e => e && e.st !== 'dead' && !e.ally && e.hp > 0), false, 'sk_eq_' + s.id); };   /* r3.658.0：按鍵圖示 a/ic2/sk_eq_*（沒載到就照舊顯示字） */

  /* ---------- 草薙劍：被動（攻速 +25%、移速 +15%、攻擊 +30%） ---------- */
  const kusa = () => !!(ON().jg && ON().jg.akaorochi);
  const rc0 = R.recalc.bind(R); R.recalc = function () { const r = rc0.apply(this, arguments); try { if (kusa() && R.S) { R.S.aspd = (R.S.aspd || 0) + 25; R.S.atk = Math.round(R.S.atk * 1.3); } } catch (x) {} return r; };
  (function sp() { const GR = G.GROW; if (!GR || !GR.spdBonus) return setTimeout(sp, 80); const s0 = GR.spdBonus; GR.spdBonus = function () { return s0.apply(this, arguments) + (kusa() ? 15 : 0); }; })();

  /* ---------- 選單：裝備 › 裝備技 ---------- */
  (function mn() { const M = G.MENU; if (!M || !M.PAGE || !M.GROUPS || !M.ui) return setTimeout(mn, 120);
    const g = M.GROUPS.find(q => q[0] === '技能' || q[0] === '武器'), g0 = M.GROUPS.find(q => q[0] === '裝備'); if (g0) g0[1] = g0[1].filter(s => s[1] !== '裝備技'); if (g && !g[1].some(s => s[1] === '裝備技')) { const i = g[1].findIndex(s => s[1] === '按鍵'); g[1].splice(i >= 0 ? i : g[1].length, 0, ['裝備技', '裝備技']); }   /* r3.606.0：裝備技移到「武器」（放在按鍵前面） */
    })();
  const desc = { wind: '6 顆風球繞身 10 秒，碰到敵人 150%；移動速度 +20%', mirror: '5 秒內受到的攻擊不扣血，全部以 200% 反彈', foxfire: '8 秒內會心率 +30%，每次會心放 3 團追蹤狐火，各 80%',
    thunder: '前方連劈 8 道落雷，各 180%；所有招式冷卻 −3 秒', onibi: '10 秒內身邊鬼火每 0.5 秒燒 60%；擊殺時爆炸 200%', tide: '前方巨浪 300%，推開並倒地 1.5 秒；自己 5 秒減傷 30%',
    yomi: '範圍內血量低於 30% 的一般敵人直接倒下；頭目 600%', tenmon: '12 秒內每次命中降光柱 150%，攻擊、防禦 +20%', ama: '光柱雨 10 道，各 400%',
    yojin: '10 秒內夥伴（合戰中＝全體我方）攻擊 +30%', ein: '召喚 3 名英靈戰士助戰 20 秒；4 件的倒下復活仍是被動', gung: '巨大的長槍砸向前方最近的敵人，周圍 3 身高炸裂 800% 並擊飛', dr_breath: '身後浮現龍影，對前方吐息 3 秒，共 8 段、總計 900%', norn: '隨機召喚一位命運女神助戰 30 秒' };
  /* 換地圖：效果視窗收掉（冷卻保留） */
  const en0 = G.SC.enter; G.SC.enter = function () { EIN.length = 0; for (const k in ESK.act) { delete ESK.act[k]; const f = ESK.end && ESK.end[k]; if (f) { ESK.end[k] = null; f(); } } const O = ON(); for (const k of ['wind', 'foxfire', 'onibi', 'tenmon']) delete O.set[k]; return en0.apply(this, arguments); };
  ESK.fire = fire; ESK.avail = avail; ESK.DESC = desc; ESK.need = vNeed;
  /* 裝備說明上的那一行也讀這裡（88 用）：同一招只有一份說明 */
  ESK.line = id => { const s = ESK.L.find(q => q.id === id); return s ? s.n + '（' + s.cd + ' 秒）：' + (desc[id] || '') : ''; };
})();
