/* ==========================================================================
 * 神諭之地 重製版 — 129_magatama.js
 * Version : r3.777.0  (2026-12-16)　終章：器魂勾玉 12 顆（鎮妖塔代幣購買／升級、挑戰影子刷代幣）、SZ_Redraw 地圖與物件接入、鎮妖塔詞綴每次隨機、器紋要先和凌寒說話
 * 舊版    : r3.776.0  (2026-12-16)　器魂勾玉：K[k][5]='sz' 的勾玉顯示完整名稱、分行說明、限定武器種類；不能精煉／合成／刻印（只能用鎮妖塔代幣升級）
 * 舊版    : r3.644.0  (2026-12-11)　預先上傳只在換場、對話、選單或主角停住時進行（修神社往出口走會卡）；勾玉鑲嵌頁：卡片改和紙底色（不再被自動反色成灰黑）、選取改紅框淡紅底，派系／屬性篩選改成兩個下拉選單（含顆數）
 * 舊版    : r3.630  (2026-12-10)　勾玉單顆分解：玉匣詳情「鎖定」旁加「分解」（按兩次確認）
 * 舊版    : r3.608  (2026-12-09)　砂狐新增刻印（隨機／指定屬性印）、精煉花費調高
 * 舊版    : r3.608.0  (2026-12-09)　砂狐新增「刻印」（隨機：玉屑30＋錢2000；指定：妖玉5＋錢5000）；精煉花費調高
 * 變更    : r3.102.0 新增。勾玉重做（平衡第 8 步，含夥伴孔）。
 *           ・勾玉 28 種：基礎 10（剛堅命銳烈疾迅玄吸福）、元素 6（火雷冰風聖冥，附全抗）、秘法 12（每件裝備限 1 顆，同名只取最高）。
 *           ・每顆：品階 1～9（7～9 只在修羅／無間掉落）、品質凡～神、品相 80～120%、詞綴 0～4（預算 160／125+35／100+30×2／85+26×3／70+25×4）、
 *             特殊詞綴（增傷／對頭目／對精英／減傷，普通 5% 起）、玉銘（頭目掉落：輕鬆 3／普通 5／困難 8／修羅 12／無間 18%，隱藏頭目 ×1.5）。
 *           ・共鳴：身上同種 2／4／6 顆三段實際效果（燃燒、落雷、冰凍、護盾、回血…）；天命「共鳴專精」選一種 +3%／級，10 級計數 +1。
 *           ・夥伴孔：2 孔，Lv30、Lv60 各 +1（最多 4）；只能鑲剛堅命銳烈與元素；夥伴自己 3 顆同種有小共鳴，不算主角共鳴。
 *           ・神社小雪：第一輪第 8 章完成後解封（第二輪直接開放）；之前掉的是「未淨化勾玉」。舊存檔有舊勾玉的直接開放並轉換。
 *           ・玉屑（分解）＋素材製作七種道具：玉砥石（淬鍊）、玉髓（升品）、合玉符（合成）、洗玉水（洗詞綴）、護玉符（防掉級）、純化香（品相）、轉銘印（轉玉銘）。
 *             穿玉錐：隱藏頭目 2～12%，15 次保底；直接替裝備多開 1 孔（上限 6）。
 *           ・介面：選單 › 裝備 › 勾玉，分頁「玉匣／精煉／製作／共鳴／玉銘／夥伴」；所有清單都可上下捲動（右側捲動條）。
 *             角色 › 狀態另加「共鳴」「玉銘」分頁；鍛冶舖「鑲嵌勾玉」改用新清單。
 *           ・效能：數值只在 recalc 時彙整一次（AG），戰鬥掛點只讀彙整好的旗標；觸發都有內部冷卻（G.PROC）。
 * 存檔    : rpg.mg { on, inv[], un[], it{}, dust, pity, uid, spec }；裝備 it.sock[i]＝勾玉物件；夥伴 comp[id].gem[]。
 * 依賴    : 07_rpg、08/17_menu（PAGE／GROUPS／ui）、16_growth（apply／A）、58_forge（holes／drill／shrineCh）、49_party（stats／data）、
 *           26_boss（onEnd）、73_diff（GDIFF）、03_actors（damageOni／hurtHero／heroStep／PROC／DZ）、124_statui（CTABX）、126_peak（天命 resonance）。
 * ========================================================================== */
'use strict';
(function () {
  const R = G.RPG, M = G.MENU, C = G.C, ctx = G.ctx, GR = G.GROW, PY = G.PARTY, H = G.H, F = G.FORGE; if (!R || !M || !M.PAGE || !GR || !F) return;
  const U = M.ui, rd = () => R.d(), dirty = () => G.SAVE.markDirty(), fs = () => G.FS(), rnd = (a, b) => a + Math.random() * (b - a), pick = L => L[Math.floor(Math.random() * L.length)];
  const di = () => (G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1), HH = () => G.HERO_H, SC = G.SC;
  const TN = ['', '壹', '貳', '參', '肆', '伍', '陸', '柒', '捌', '玖'], GREEN = '#7fd36b', RED = '#e07a6a', GOLD = '#e3c27a', CAP = 300;
  const fmt = v => { const a = Math.abs(v); return a >= 10 ? String(Math.round(v * 10) / 10) : (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, ''); };   /* r3.606.0：不再顯示兩位小數 */

  /* ---------- 種類 ---------- */
  /* [系, 名, 色, 主屬性, 每階基準] */
  const K = {
    gou: ['b', '剛', '#c8463c', 'atkP', 0.25], ken: ['b', '堅', '#a8977c', 'defP', 0.3], mei: ['b', '命', '#3fae6a', 'hpP', 0.3], ei: ['b', '銳', '#bfe3f0', 'crit', 0.12], retsu: ['b', '烈', '#f08a3a', 'critD', 0.5],
    shitsu: ['b', '疾', '#6fd0d8', 'aspd', 0.12], jin: ['b', '迅', '#9fe08a', 'spd', 0.15], gen: ['b', '玄', '#5a6ad0', 'cdr', 0.1], kyu: ['b', '吸', '#b03a72', 'ls', 0.05], fuku: ['b', '福', '#e8c050', 'mf', 0.8],
    fire: ['e', '火', '#f0603a', 'el', 0.25], thunder: ['e', '雷', '#9a7af0', 'el', 0.25], ice: ['e', '冰', '#8fd8f8', 'el', 0.25], wind: ['e', '風', '#5fd0a0', 'el', 0.25], water: ['e', '水', '#4a90e0', 'el', 0.25], holy: ['e', '聖', '#f3e08a', 'el', 0.25, 'old'], dark: ['e', '冥', '#8a5ab0', 'el', 0.25, 'old'],   /* r3.512.0：屬性玉＝火風雷水冰；聖→水、冥→火（舊玉自動轉換） */
    kikoku: ['h', '鬼哭', '#4a3038'], raimei: ['h', '雷鳴', '#8a6ae0'], fukutsu: ['h', '不屈', '#efe6d0'], haji: ['h', '破陣', '#4aa0a0'], zanyo: ['h', '斬妖', '#d0403a'], ryumyaku: ['h', '龍脈', '#3a9a6a'],
    kitsunebi: ['h', '狐火', '#f0a040'], kaishun: ['h', '回春', '#f0a0c0'], jouka: ['h', '淨化', '#f0e0a0'], kenrei: ['h', '堅靈', '#8aa0b0'], kagami: ['h', '映鏡', '#d0d8e0'], yoroi: ['h', '護身', '#d05a4a'], seicho: ['h', '長生', '#7ae0b0'] };
  const KS = Object.keys(K), SER = { b: '基礎', e: '元素', h: '秘法' }, ofS = s => KS.filter(k => K[k][0] === s && !K[k][5]);
  const PALLOW = ['gou', 'ken', 'mei', 'ei', 'retsu'];   // 夥伴可鑲
  /* 秘法：[基準, 每階, 說明] */
  const HI = {
    kikoku: [1.5, 0.4, v => '擊殺後 5 秒增傷 +' + v + '%（最多 5 層）'], raimei: [12, 1.5, v => '對感電中的敵人 +' + v + '%'],
    fukutsu: [8, 1.5, v => '生命低於 35% 時受到的傷害 −' + v + '%'], haji: [4, 1.2, v => '對精英 +' + v + '%'], zanyo: [3, 1, v => '對頭目 +' + v + '%'],
    ryumyaku: [0.6, 0.15, v => '戰鬥中每 5 秒回復 ' + v + '% 生命'], kitsunebi: [12, 1.5, v => '對燃燒中的敵人 +' + v + '%'],
    kaishun: [0.5, 0.12, v => '擊殺回復 ' + v + '% 生命'], jouka: [4, 1.2, v => '全抗 +' + v + '%（控制時間縮短）'], kenrei: [3, 0.8, v => '頭目招式減傷 +' + v + '%'],
    kagami: [60, 10, v => '受擊 20% 機率反射 ' + v + '% 傷害給附近敵人'], yoroi: [4, 0.8, v => '每 20 秒護盾，吸收 ' + v + '% 最大生命'], seicho: [0, 0, () => '鑲嵌的裝備隨主角等級成長'] };   /* r3.260.0：長生勾玉（不會隨機掉落） */
  /* 屬性名（套用到角色的） */
  const SN = { atkP: '攻擊%', defP: '防禦%', hpP: '生命%', crit: '會心率', critD: '會心傷害', aspd: '出手速度', spd: '移動速度', cdr: '冷卻縮減', ls: '吸血', mf: '寶物發現', gf: '金錢加成',
    res: '全抗', el: '屬性傷害', gdmg: '增傷', gboss: '對頭目', gelite: '對精英', gdr: '減傷', gsdr: '招式減傷', dmgP: '增傷', allyDmg: '夥伴傷害' };
  /* 觸發效果說明 */
  const PN = { vuln: '攻擊附帶易傷 +{v}%', regen: '戰鬥中每 5 秒回復 {v}% 生命', save: '致命傷留 1 血（120 秒一次）', killHeal: '擊殺回復 {v}% 生命', gemDrop: '勾玉掉落 +{v}%',
    burn: '命中 {v}% 機率燃燒 3 秒', thun: '命中 12% 機率落雷打附近敵人（{v}% 傷害）', thun2: '落雷改打 2 個敵人', frz: '命中 {v}% 機率冰凍 0.6 秒', frzV: '冰凍中的敵人受傷 +{v}%',
    holy: '命中回復 {v}% 生命（1 秒一次）', dk: '擊殺後 3 秒增傷 +{v}%' };
  /* 共鳴：同種 2／4／6 顆 */
  const RS = {
    gou: [{ atkP: 3 }, { dmgP: 5 }, { vuln: 8 }], ken: [{ defP: 6 }, { gsdr: 5 }, { gdr: 5 }], mei: [{ hpP: 6 }, { regen: 1 }, { save: 1 }],
    ei: [{ crit: 3 }, { critD: 15 }, { crit: 5 }], retsu: [{ critD: 12 }, { critD: 20 }, { dmgP: 8 }], shitsu: [{ aspd: 4 }, { cdr: 4 }, { aspd: 8 }],
    jin: [{ spd: 4 }, { spd: 6 }, { gdr: 4 }], gen: [{ cdr: 3 }, { cdr: 4 }, { cdr: 3, dmgP: 4 }], kyu: [{ ls: 0.5 }, { killHeal: 2 }, { ls: 1, dmgP: 4 }],
    fuku: [{ mf: 15 }, { gf: 20 }, { gemDrop: 30 }], fire: [{ el: 4 }, { burn: 20 }, { el: 8 }], thunder: [{ el: 4 }, { thun: 50 }, { thun2: 1, el: 4 }],
    ice: [{ el: 4 }, { frz: 8 }, { frzV: 15 }], wind: [{ el: 4 }, { aspd: 6 }, { spd: 6, aspd: 6 }], holy: [{ el: 4 }, { holy: 0.4 }, { gdr: 5 }], dark: [{ el: 4 }, { vuln: 5 }, { dk: 10 }] };
  /* r3.512.0：共鳴改成「系」：同系的勾玉（含秘法）合計 2／4／6 顆生效；同一素質可以疊加，但總和不超過 MCAP */
  const GRP = {
    pogun: { n: '破軍', c: '#e0503a', ks: ['gou', 'ei', 'retsu'], hk: ['kikoku', 'haji', 'zanyo', 'kitsunebi', 'raimei'], fx: [{ crit: 5 }, { critD: 30 }, { pg6: 1 }] },
    teppeki: { n: '鐵壁', c: '#a8977c', ks: ['ken', 'mei'], hk: ['fukutsu', 'kenrei', 'kagami', 'yoroi', 'jouka'], fx: [{ gdr: 6 }, { gsdr: 12, tp4: 1 }, { tp6: 1 }] },
    shippu: { n: '疾風', c: '#6fd0d8', ks: ['shitsu', 'jin', 'gen'], hk: [], fx: [{ aspd: 8 }, { cdr: 10, sp4: 1 }, { sp6: 1 }] },
    ketsu: { n: '血脈', c: '#b03a72', ks: ['kyu'], hk: ['ryumyaku', 'kaishun'], fx: [{ ls: 2 }, { killHeal: 3 }, { save: 1, kt6: 1 }] },
    fire: { n: '火', c: '#f0603a', ks: ['fire'], hk: [], el: 1, fx: [{ el: 10 }, { wel_fire: 1 }, { e6_fire: 1 }] },
    wind: { n: '風', c: '#5fd0a0', ks: ['wind'], hk: [], el: 1, fx: [{ el: 10 }, { wel_wind: 1 }, { e6_wind: 1 }] },
    thunder: { n: '雷', c: '#9a7af0', ks: ['thunder'], hk: [], el: 1, fx: [{ el: 10 }, { wel_thunder: 1 }, { e6_thunder: 1 }] },
    water: { n: '水', c: '#4a90e0', ks: ['water'], hk: [], el: 1, fx: [{ el: 10 }, { wel_water: 1 }, { e6_water: 1 }] },
    ice: { n: '冰', c: '#8fd8f8', ks: ['ice'], hk: [], el: 1, fx: [{ el: 10 }, { wel_ice: 1 }, { e6_ice: 1 }] },
    fuku: { n: '福', c: '#e8c050', ks: ['fuku'], hk: [], fx: [{ mf: 15 }, { gf: 20 }, { gemDrop: 30 }] } };
  const GOF = {}; for (const gk in GRP) for (const k of GRP[gk].ks.concat(GRP[gk].hk)) GOF[k] = gk;
  /* 素質上限（勾玉、共鳴、玉銘加總後） */
  const MCAP = { atkP: 60, defP: 80, hpP: 80, crit: 25, critD: 100, aspd: 25, spd: 25, cdr: 25, ls: 6, mf: 200, gf: 200, el: 60, res: 60, gdr: 20, gsdr: 30, gdmg: 40, gboss: 40, gelite: 40, dmgP: 40, allyDmg: 60 };
  const GTX = { pg6: '連續 5 次會心 → 10 秒會心傷害 +100%（可超過上限；冷卻 30 秒）', tp4: '出手時不會被小怪打斷', tp6: '3 秒內受擊 5 次 → 8 秒減傷 30%，期間下一次重擊 +150%（冷卻 30 秒）',
    sp4: '閃避後 2 秒出手速度 +20%', sp6: '連段 30 下 → 8 秒出手速度 +30%、移速 +20%、技能冷卻加倍流速（冷卻 30 秒）', kt6: '致命傷保留 1 血，接著 5 秒吸血 ×3（冷卻 120 秒）',
    wel: '武器攻擊帶{n}屬性', e6: '{n}屬性追加攻擊（重擊必定、普攻 20%、技能第一下）' };
  const fxTxt = (o, mul, gn) => Object.keys(o).map(q => { const b = q.replace(/_\w+$/, ''); if (GTX[b]) return GTX[b].replace('{n}', gn); if (q === 'save') return null; if (SN[q]) return (q === 'el' ? gn + '屬性傷害' : SN[q]) + ' +' + fmt(o[q] * mul) + unit(q); return PN[q] ? PN[q].replace('{v}', fmt(o[q] * mul)) : q; }).filter(Boolean).join('、');
  /* 玉銘：[頭目 id, 頭目名, 銘名, 屬性, 基準, 每階] */
  const INS = [['kappa', '河童大將', '水流', 'hpP', 1, 0.5], ['kyubi', '白九尾', '妖狐', 'crit', 0.5, 0.25], ['raiju', '雷獸王', '迅雷', 'aspd', 0.6, 0.3], ['oni', '鬼王', '剛力', 'atkP', 0.6, 0.3],
    ['orochi', '八岐大蛇', '毒牙', 'gboss', 1, 0.4], ['osakabe', '長壁姬', '幻城', 'cdr', 0.5, 0.25], ['shuten', '酒吞童子', '醉宴', 'ls', 0.1, 0.05], ['tsuchigumo', '土蜘蛛', '縛絲', 'gelite', 1, 0.4],
    ['watatsumi', '綿津見大神', '潮守', 'defP', 1, 0.5], ['izanami', '伊邪那美', '黃泉', 'gdr', 0.4, 0.15], ['omagatsuhi', '大禍津日神', '禍津', 'critD', 2, 1], ['ibaraki', '茨木童子', '斷臂', 'gdmg', 0.8, 0.3],
    ['doma', '道摩', '咒縛', 'res', 1, 0.5], ['yoshitsune', '源義經', '八艘', 'spd', 0.6, 0.3], ['susanoo', '素戔嗚尊', '天叢雲', 'gsdr', 0.6, 0.25], ['seimei', '安倍晴明', '式神', 'allyDmg', 1, 0.5],
    ['ezo', '熊靈', '爐火', 'mf', 3, 1.5], ['gojo_benkei', '武藏坊弁慶', '立往生', 'gf', 3, 1.5]];
  const INSB = {}; INS.forEach(q => INSB[q[0]] = q);
  const INSRATE = [0.03, 0.05, 0.08, 0.12, 0.18], AWLRATE = [0.02, 0.03, 0.05, 0.08, 0.12];
  /* 數值 */
  const BUD = [[160, 0], [125, 35], [100, 30], [85, 26], [70, 25]], QK = [1, 1.1, 1.22, 1.38, 1.56, 1.8];
  const AB = { atkP: 0.25, defP: 0.3, hpP: 0.3, crit: 0.12, critD: 0.5, aspd: 0.12, spd: 0.15, cdr: 0.1, ls: 0.05, mf: 0.8, gdmg: 0.25, gboss: 0.35, gelite: 0.35, gdr: 0.1 };
  const BASEA = ['atkP', 'defP', 'hpP', 'crit', 'critD', 'aspd', 'spd', 'cdr', 'ls', 'mf'], SPK = ['gdmg', 'gboss', 'gelite', 'gdr'];
  const mOf = g => QK[g.q] * g.f / 100 * (1 + 0.06 * (g.lv || 0)), nA = g => Math.min(4, (g.a || []).length);
  /* r3.606.0：數值改「每階基本值 ±20%」：基本值＝1 階～9 階線性；±20% 由品相換算（75～125% → ×0.8～1.2）；品質、淬鍊照舊相乘 */
  const MT = { atkP: [2, 10], defP: [3, 12], hpP: [3, 12], crit: [1, 4.5], critD: [4, 18], aspd: [1, 4.5], spd: [1.5, 6], cdr: [1, 4], ls: [0.6, 2.4], mf: [8, 40] };
  const AT = { atkP: [1, 4], defP: [1.2, 5], hpP: [1.2, 5], crit: [0.5, 2], critD: [2, 7], aspd: [0.5, 2], spd: [0.6, 2.5], cdr: [0.5, 1.8], ls: [0.5, 1], mf: [4, 16], gdmg: [1, 4], gboss: [1, 4], gelite: [1, 4], gdr: [0.5, 2] };
  const SEAL = { el: [1, 5], res: [1, 4] }, ELS = ['fire', 'wind', 'thunder', 'water', 'ice'];
  const lerp = (r, t) => r[0] + (r[1] - r[0]) * (Math.max(1, Math.min(9, t)) - 1) / 8, rOf = g => 0.8 + (Math.max(75, Math.min(125, g.f || 100)) - 75) / 50 * 0.4, kOf = g => QK[g.q] * (1 + 0.06 * (g.lv || 0));
  const elV = g => g.el ? lerp(SEAL.el, g.t) * rOf(g) * kOf(g) : 0, sealRes = g => g.el ? lerp(SEAL.res, g.t) * rOf(g) * kOf(g) : 0;
  const mainV = g => { const k = K[g.k]; if (k[0] === 'h') { const h = HI[g.k]; return (h[0] + h[1] * g.t) * mOf(g) * BUD[nA(g)][0] / 160; } const r = MT[k[3]]; if (!r) return k[4] * g.t * mOf(g) * BUD[nA(g)][0] / 100; const b = lerp(r, g.t) * rOf(g) * kOf(g); return Math.max(b * BUD[nA(g)][0] / 160, r[0] * 0.7); };
  const affV = (g, a) => AT[a[0]] ? lerp(AT[a[0]], g.t) * a[1] * kOf(g) : AB[a[0]] * g.t * mOf(g) * a[1] * BUD[nA(g)][1] / 100;
  const resV = g => K[g.k][0] === 'e' ? 0.25 * g.t * mOf(g) : 0;
  function gStats(g) { const o = {}, k = K[g.k]; if (k[0] !== 'h') o[k[3]] = mainV(g); if (k[0] === 'e') o.res = resV(g); if (g.el) { o.el = (o.el || 0) + elV(g); o.res = (o.res || 0) + sealRes(g); }   /* 屬性印 */
    for (const a of g.a || []) o[a[0]] = (o[a[0]] || 0) + affV(g, a); return o; }
  /* r3.776.0：終章器魂勾玉（352 登記）：K[k][5]＝'sz'、K[k][6]＝完整名稱、K[k][7]＝限定武器種類；HI[k][3](g)＝依品階的說明；不掉落、不能精煉／合成／刻印 */
  const SPX = g => !!(g && K[g.k] && K[g.k][5] === 'sz');
  const gName = g => SPX(g) ? K[g.k][6] : (GOF[g.k] && GRP[GOF[g.k]] && !GRP[GOF[g.k]].el && GRP[GOF[g.k]].n !== K[g.k][1] ? GRP[GOF[g.k]].n + '・' : '') + (K[g.k][0] === 'h' ? K[g.k][1] + '秘玉' : K[g.k][1] + '之勾玉') + (g.el ? '〔' + K[g.el][1] + '〕' : '');   /* r3.606.0：派系・名〔屬性印〕 */
  const sealTxt = g => g.el ? '・' + K[g.el][1] + '印：' + K[g.el][1] + '屬性傷害 +' + fmt(elV(g)) + '%・全抗 +' + fmt(sealRes(g)) + '%' : '';
  const gMain = g => { const k = K[g.k]; if (SPX(g)) return HI[g.k][3](g); if (k[0] === 'h') return HI[g.k][2](fmt(mainV(g))) + sealTxt(g); return (k[0] === 'e' ? k[1] : '') + SN[k[3]] + ' +' + fmt(mainV(g)) + (k[3] === 'mf' ? '' : '%') + (k[0] === 'e' ? '・全抗 +' + fmt(resV(g)) + '%' : '') + sealTxt(g); };
  const unit = s => s === 'mf' || s === 'gf' ? '' : '%';
  const insTxt = (q, L) => '玉銘・' + q[2] + '：' + SN[q[3]] + ' +' + fmt(q[4] + q[5] * L) + unit(q[3]);
  const dustOf = g => Math.max(1, Math.round(g.t * (g.q + 1) * 2 * (K[g.k][0] === 'h' ? 1.5 : 1)));

  /* ---------- 存檔 ---------- */
  const OLD = { atk: 'gou', def: 'ken', hp: 'mei', crit: 'ei', critD: 'retsu', ls: 'kyu' };
  /* r3.512.0：聖、冥屬性玉 → 水、火（品階、品質、詞綴照舊；存檔裡所有勾玉一次轉完） */
  function migEl(d, m) { if (m.mgv >= 2) return; m.mgv = 2; const MAP = { holy: 'water', dark: 'fire' }, seen = new WeakSet();
    const walk = o => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); if (Array.isArray(o)) { for (const x of o) walk(x); return; }
      if (typeof o.k === 'string' && MAP[o.k] && o.u !== undefined && o.t !== undefined) o.k = MAP[o.k]; for (const k in o) if (o[k] && typeof o[k] === 'object') walk(o[k]); };
    walk(d); if (m.spec && MAP[m.spec]) m.spec = MAP[m.spec]; }
  /* r3.606.0：屬性玉併入派系玉——舊屬性玉改成派系玉（看最高詞條；沒有詞條＝剛）並帶原屬性印；其他舊玉屬性印＝無 */
  const A2K = { atkP: 'gou', crit: 'ei', critD: 'retsu', defP: 'ken', hpP: 'mei', aspd: 'shitsu', spd: 'jin', cdr: 'gen', ls: 'kyu' };
  function migSeal(d, m) { if (m.mgv >= 3) return; m.mgv = 3; const seen = new WeakSet();
    const walk = o => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); if (Array.isArray(o)) { for (const x of o) walk(x); return; }
      if (typeof o.k === 'string' && K[o.k] && o.u !== undefined && o.t !== undefined) { if (K[o.k][0] === 'e') { const el = o.k, A = (o.a || []).filter(a => A2K[a[0]]).sort((a, b) => b[1] - a[1]); const nk = A.length ? A2K[A[0][0]] : 'gou'; o.k = nk; o.a = (o.a || []).filter(a => a[0] !== K[nk][3]); o.el = el; } else if (o.el === undefined) o.el = null; return; }
      for (const k in o) if (o[k] && typeof o[k] === 'object') walk(o[k]); };
    walk(d); if (m.spec && K[m.spec] && K[m.spec][0] === 'e') m.spec = 'pogun'; }
  function data() { const d = rd(); let m = d.mg; if (m) { if (!(m.mgv >= 2)) migEl(d, m); if (!(m.mgv >= 3)) migSeal(d, m); return m; }
    m = d.mg = { v: 1, on: 0, inv: [], un: [], it: {}, dust: 0, pity: 0, uid: 1, spec: null }; let old = 0;
    const conv = s => { const [ty, t] = String(s).split(':'); old++; return { u: m.uid++, k: OLD[ty] || 'gou', t: Math.max(1, Math.min(9, +t || 1)), q: 1, f: 100, a: [], lv: 0 }; };
    for (const k in d.gems || {}) for (let i = 0; i < (d.gems[k] || 0) && m.inv.length < CAP; i++) m.inv.push(conv(k));
    const fix = it => { if (it && it.sock) it.sock = it.sock.map(g => typeof g === 'string' ? conv(g) : g); };
    R.SLOT.forEach(s => fix(d.eq[s])); (d.bag || []).forEach(fix); for (const id in d.comp || {}) for (const s in (d.comp[id].eq || {})) fix(d.comp[id].eq[s]);
    if (old) { m.on = 1; d.gems = {}; }   // 舊存檔已經在用勾玉：直接開放
    if (G.SAVE.data.rb && G.SAVE.data.rb.n) m.on = 1;   // 轉生後的新一輪：直接開放
    m.mgv = 3; return m; }
  const newG = o => Object.assign({ u: data().uid++, lv: 0, a: [] }, o);

  /* ---------- 掉落 ---------- */
  const fateL = id => ((rd().fate || {})[id]) || 0;
  function tierCap() { const i = di(); return i >= 4 ? 9 : i >= 3 ? 8 : 6; }
  function mergeCap() { const c = G.GDIFF && G.GDIFF.cleared; return c && c(4) ? 9 : c && c(3) ? 8 : c && c(2) ? 7 : 6; }
  function rollGem(lv, o) { o = o || {}; const i = di(), cap = tierCap();
    const t = Math.max(1, Math.min(cap, 1 + Math.floor((lv || 1) / 14) + (Math.random() < 0.35 ? 1 : 0) + (o.boss ? 1 : 0)));
    const r = Math.random(), s = r < (o.boss ? 0.22 : 0.07) ? 'h' : 'b', k = pick(ofS(s).filter(x => x !== 'seicho'));   /* r3.606.0：不再掉屬性玉；改成隨機屬性印（福系沒有） */
    const W = [40, 30, 17, 9, 3.5, 0.5].map((w, q) => q >= 2 ? w * (1 + 0.15 * Math.max(0, i - 1)) * (1 + 0.12 * fateL('treasure')) * (o.boss ? 1.5 : o.elite ? 1.2 : 1) : w);
    let x = Math.random() * W.reduce((a, b) => a + b), q = 0; while (q < 5 && (x -= W[q]) > 0) q++;
    if (o.boss) q = Math.max(1, q);
    const n = Math.min(s === 'h' ? 2 : 4, [0, Math.random() < 0.5 ? 0 : 1, 1, 1 + (Math.random() < 0.5 ? 1 : 0), 2 + (Math.random() < 0.5 ? 1 : 0), 3 + (Math.random() < 0.5 ? 1 : 0)][q]);
    const g = newG({ k, t, q, f: Math.round(rnd(75, 125)), el: k === 'fuku' || k === 'seicho' ? null : pick(ELS) });   /* r3.506.0：品相 ±25% */ g.a = rollAff(g, n); return g; }
  function rollAff(g, n) { const main = K[g.k][3], A = [], sp = [0.03, 0.05, 0.08, 0.12, 0.18][di()];
    for (let j = 0; j < n; j++) { const pool = (Math.random() < sp ? SPK : BASEA).filter(k => k !== main && !A.some(a => a[0] === k)); if (!pool.length) break; A.push([pick(pool), Math.round(rnd(0.8, 1.2) * 100) / 100]); }
    return A; }
  /* r3.286.0：打怪、頭目掉的一律是未淨化勾玉（詞綴已經決定好，交給砂狐鑑定才看得到）；身上有三神器時多掉一顆的機率 50% */
  const UCAP = 999;
  function drop(g) { const m = data(); let n = 0; const put = x => { if (m.un.length < UCAP) { m.un.push(x); n++; } else m.dust += dustOf(x); };
    put(g); if (G.NG2 && G.NG2.own && G.NG2.own() && Math.random() < 0.5) put(rollGem(Math.max(1, ((g.t || 1) - 1) * 14), { boss: !!g.m }));
    if (n) G.UI.toast('獲得未淨化勾玉' + (n > 1 ? ' ×' + n : '')); dirty(); }
  function give(g, quiet) { const m = data();
    if (!m.on) { if (m.un.length < CAP) m.un.push(g); if (!quiet) G.UI.toast('獲得未淨化勾玉'); }
    else if (m.inv.length >= CAP) { const n = dustOf(g); m.dust += n; G.UI.toast('玉匣已滿，' + gName(g) + ' 自動分解：玉屑 +' + n); }
    else { m.inv.push(g); if (!quiet) G.UI.toast('獲得 ' + gName(g) + '（' + TN[g.t] + '階・' + R.QUAL[g.q].n + '）' + (g.m ? '・玉銘 ' + INSB[g.m][2] : '')); }
    dirty(); }

  /* ---------- 位置與鑲嵌 ---------- */
  const heroItems = () => R.SLOT.map(s => rd().eq[s]).filter(Boolean);
  const pSlots = id => { const c = PY && PY.data(id); if (!c) return 0; return 2 + (c.lv >= 30 ? 1 : 0) + (c.lv >= 60 ? 1 : 0); };
  const pGems = id => { const c = PY.data(id); c.gem = c.gem || []; while (c.gem.length < 4) c.gem.push(null); return c.gem; };
  const pIds = () => PY && PY.DEF ? Object.keys(PY.DEF).filter(id => PY.joined(id)) : [];
  function locate(g) { if (!g) return null; const m = data(); if (m.inv.includes(g)) return { w: 'inv' };
    for (const it of heroItems().concat(rd().bag || [])) { const i = (it.sock || []).indexOf(g); if (i >= 0) return { w: 'eq', it, i, on: heroItems().includes(it) }; }
    for (const id of pIds()) { const i = pGems(id).indexOf(g); if (i >= 0) return { w: 'pt', id, i }; } return null; }
  const take = g => { const m = data(), i = m.inv.indexOf(g); if (i >= 0) m.inv.splice(i, 1); };
  const putBack = g => { const m = data(); if (m.inv.length < CAP) m.inv.push(g); else m.dust += dustOf(g); };
  const unCost = g => 30 * g.t;
  function canItem(it, i, g) { if (SPX(g) && K[g.k][7] && it.wk !== K[g.k][7]) return '只能鑲在' + ({ naginata: '薙刀', nodachi: '野太刀' }[K[g.k][7]] || K[g.k][7]) + '上'; if (K[g.k][0] === 'h' && (it.sock || []).some((x, j) => x && j !== i && K[x.k][0] === 'h')) return '每件裝備只能鑲 1 顆秘法勾玉'; return ''; }
  function sockIn(it, i, g) { if (!it.sock || i >= it.sock.length) return G.UI.toast('這個孔還沒打開'); const why = canItem(it, i, g); if (why) return G.UI.toast(why);
    const old = it.sock[i]; if (old) { if (rd().gold < unCost(old)) return G.UI.toast('替換需要 ' + unCost(old) + ' 錢'); rd().gold -= unCost(old); putBack(old); }
    take(g); it.sock[i] = g; R.recalc(); dirty(); G.UI.toast('鑲嵌：' + gName(g)); return true; }
  function sockOut(loc) { const g = loc.w === 'eq' ? loc.it.sock[loc.i] : pGems(loc.id)[loc.i]; if (!g) return; if (data().inv.length >= CAP) return G.UI.toast('玉匣已滿');
    if (rd().gold < unCost(g)) return G.UI.toast('拆下需要 ' + unCost(g) + ' 錢'); rd().gold -= unCost(g);
    if (loc.w === 'eq') loc.it.sock[loc.i] = null; else pGems(loc.id)[loc.i] = null; putBack(g); R.recalc(); dirty(); G.UI.toast('已拆下 ' + gName(g)); }
  function pIn(id, i, g) { if (i >= pSlots(id)) return G.UI.toast('夥伴 Lv' + (i === 2 ? 30 : 60) + ' 開放'); if (!PALLOW.includes(g.k)) return G.UI.toast('夥伴只能鑲：剛、堅、命、銳、烈');
    const L = pGems(id), old = L[i]; if (old) { if (rd().gold < unCost(old)) return G.UI.toast('替換需要 ' + unCost(old) + ' 錢'); rd().gold -= unCost(old); putBack(old); }
    take(g); L[i] = g; dirty(); G.UI.toast(PY.DEF[id].name + '：鑲嵌 ' + gName(g)); return true; }
  function useAwl(it) { const m = data(); if (!(m.it.awl > 0)) return; if (F.holes(it) >= 6) return G.UI.toast('孔數已達上限 6'); m.it.awl--; it.awl = (it.awl || 0) + 1; it.sock = it.sock || []; it.sock.push(null); dirty(); G.UI.toast('穿玉錐：' + R.name(it) + ' 多開 1 孔'); }

  /* ---------- 彙整（只在 recalc 時算） ---------- */
  let AG = { st: {}, cnt: {}, hi: {}, ins: {}, E: {}, gc: {} }; const PE = {};
  const APPLY = new Set(Object.keys(SN));
  function compute() { const m = data(), st = {}, cnt = {}, hi = {}, ins = {}, E = {}, add = (k, v) => { if (APPLY.has(k)) st[k] = (st[k] || 0) + v; else E[k] = (E[k] || 0) + v; };
    for (const it of heroItems()) for (const g of it.sock || []) { if (!g || typeof g !== 'object' || !K[g.k]) continue; const o = gStats(g); for (const k in o) add(k, o[k]);
      if (K[g.k][0] === 'h') { const v = mainV(g); if (!(hi[g.k] >= v)) hi[g.k] = v; } cnt[g.k] = (cnt[g.k] || 0) + 1; if (g.el) cnt[g.el] = (cnt[g.el] || 0) + 1;   /* r3.606.0：屬性印算屬性共鳴 */
      if (g.m && INSB[g.m] && !(ins[g.m] >= g.t)) ins[g.m] = g.t; }
    const gc = {}; for (const k in cnt) { const gk = GOF[k]; if (gk) gc[gk] = (gc[gk] || 0) + cnt[k]; }
    const fk = GRP[m.spec] ? m.spec : GOF[m.spec], fL = fateL('resonance'); if (fk && fL >= 10 && gc[fk]) gc[fk]++;
    if (G.RUNE && G.RUNE.ON && G.RUNE.ON.jg && G.RUNE.ON.jg.kinhannya) for (const gk in gc) gc[gk] += 2;   /* 三神器・八尺瓊勾玉：共鳴件數 +2 */
    for (const gk in gc) { const mul = gk === fk ? 1 + 0.03 * fL : 1; GRP[gk].fx.forEach((o, i) => { if (gc[gk] >= (i + 1) * 2) for (const q in o) add(q, typeof o[q] === 'number' && !/^(pg6|tp4|tp6|sp4|sp6|kt6|save|wel_|e6_)/.test(q) ? o[q] * mul : o[q]); }); }
    const HM = { kikoku: 'kik', raimei: 'rai', fukutsu: 'fuk', haji: 'gelite', zanyo: 'gboss', ryumyaku: 'regen', kitsunebi: 'kit', kaishun: 'killHeal', jouka: 'res', kenrei: 'gsdr', kagami: 'kag', yoroi: 'yor', seicho: 'grow' };
    for (const k in hi) add(HM[k], hi[k]);
    for (const k in ins) { const q = INSB[k]; add(q[3], q[4] + q[5] * ins[k]); }
    for (const k in st) if (MCAP[k] != null && st[k] > MCAP[k]) st[k] = MCAP[k];   /* r3.512.0：同素質疊加，但不超過上限 */
    E.el = st.el || 0; AG = { st, cnt, hi, ins, E, gc }; return AG; }
  const ap0 = GR.apply.bind(GR); GR.apply = function (s) { const r = ap0(s); try { compute(); const t = AG.st, A = GR.A || (GR.A = {});
      s._atkP = (s._atkP || 0) + (t.atkP || 0); s.def *= 1 + (t.defP || 0) / 100; s.hp *= 1 + (t.hpP || 0) / 100;
      for (const k of ['crit', 'critD', 'aspd', 'spd', 'cdr', 'ls', 'mf', 'gf', 'res', 'gdmg', 'gboss', 'gelite', 'gsdr']) if (t[k]) s[k] = (s[k] || 0) + t[k];
      if (t.gdr) { const g0 = s.gdr || 0; s.gdr = g0 + t.gdr; s.dr = Math.min(50, (s.dr || 0) + Math.min(25, s.gdr) - Math.min(25, g0)); }
      A.dmgP = (A.dmgP || 0) + (t.dmgP || 0); A.allyDmg = (A.allyDmg || 0) + (t.allyDmg || 0); } catch (x) { console.warn('maga', x); } return r; };
  /* 夥伴 */
  function pStats(id) { const st = {}, cnt = {}; for (const g of pGems(id).slice(0, pSlots(id))) { if (!g) continue; const o = gStats(g); for (const k in o) st[k] = (st[k] || 0) + o[k]; cnt[g.k] = (cnt[g.k] || 0) + 1; if (g.el) cnt[g.el] = (cnt[g.el] || 0) + 1; }
    const pg = {}; for (const k in cnt) if (GOF[k]) pg[GOF[k]] = (pg[GOF[k]] || 0) + cnt[k]; for (const gk in pg) if (pg[gk] >= 3) { const o = GRP[gk].fx[0]; for (const q in o) if (typeof o[q] === 'number') st[q] = (st[q] || 0) + o[q]; }   /* r3.512.0：夥伴同系 3 顆＝小共鳴 */
    PE[id] = st.el || 0; return { st, cnt }; }
  if (PY && PY.stats) { const ps0 = PY.stats; PY.stats = function (id) { const s = ps0.apply(this, arguments); try { const t = pStats(id).st;
      s.atk *= 1 + (t.atkP || 0) / 100; s.def *= 1 + (t.defP || 0) / 100; s.hp *= 1 + (t.hpP || 0) / 100; s.crit += t.crit || 0; s.critD += t.critD || 0; } catch (x) {} return s; }; }
  /* 裝備自己的數值不含勾玉（勾玉改由上面彙整） */
  const is0 = R.itemStats; R.itemStats = function (it) { const s = it && it.sock; if (!s || !s.length) return is0.apply(this, arguments); it.sock = null; try { return is0.apply(this, arguments); } finally { it.sock = s; } };

  /* ---------- 戰鬥掛點 ---------- */
  const near = (e, R2, n) => { const L = []; for (const o of G.E) if (o !== e && o.st !== 'dead' && o.hp > 0) { const d = Math.hypot(o.x - e.x, (o.y - e.y) * 1.4); if (d < R2) L.push([d, o]); } return L.sort((a, b) => a[0] - b[0]).slice(0, n).map(q => q[1]); };
  const FXP = { '燃': 'fxp_ember_leaf', '凍': 'fxp_ice_shard', '雷': 'fxp_rock_chip', '雷鳴': 'fxp_rock_chip', '映': 'fxp_talisman' };
  const pop = (e, v, col) => { G.NUMS.push({ x: e.x, y: e.y - HH() * SC.depth(e.y) * (e.ratio || 1) - 14, v, t: 0, col }); if (FXP[v] && G.ICO) G.ICO.burst(e, FXP[v], 4); };
  const heal = p => { if (H.hp <= 0) return; const v = Math.round(H.hpMax * p / 100); if (v > 0) H.hp = Math.min(H.hpMax, H.hp + v); };
  let kikS = 0, kikT = 0, dkT = 0, shield = 0, shT = 0, saveT = 0, tick = 0;
  let pgN = 0, pgCd = 0, tpHits = [], tpCd = 0, tpEnd = 0, tpNext = 0, spAct = null, spFast = 0, spCd = 0, spN = 0, spLast = 0, e6T = 0;
  const ELK = ['fire', 'wind', 'thunder', 'water', 'ice'];
  /* r3.512.0：共鳴 6 顆效果（破軍、疾風、屬性） */
  function reso6(e, big, crit) { const E = AG.E;
    if (E.pg6) { pgN = crit ? pgN + 1 : 0; if (pgN >= 5 && G.t >= pgCd) { pgN = 0; pgCd = G.t + 600 + 1800; if (G.BUFF) G.BUFF.add('critD', 100, 600); G.UI.toast('破軍共鳴：會心傷害 +100%（10 秒）'); SC.shake = Math.max(SC.shake || 0, 3); } }
    if (E.sp6) { spN = G.t - spLast < 120 ? spN + 1 : 1; spLast = G.t; if (spN >= 30 && G.t >= spCd) { spN = 0; spCd = G.t + 480 + 1800; spFast = G.t + 480; if (G.BUFF) { G.BUFF.add('aspd', 30, 480); G.BUFF.add('spd', 20, 480); } G.UI.toast('疾風共鳴：8 秒加速'); } }
    for (const k of ELK) if (E['e6_' + k]) { if (E6.go(e, big, k)) break; if (!E6.on() && big && G.t >= e6T) { e6T = G.t + 60; elBurst(e, k); } break; } }
  /* r3.603.0：屬性玉 6 顆追加攻擊（只算主角）。
   * 觸發：重擊必定；普攻 20%（觸發後冷卻 0.5 秒）；技能／招式／奧義／秘傳每次施放第一下必定。每個動作只判定一次。
   * 程度：小／中／大 70／25／5%，傷害 ×1／1.6／2.5、範圍 ×1／1.2／1.45。傷害＝倍率 × 主角攻擊 ×（1＋屬性攻擊%）。
   * 火：近戰前方燃燒 5 秒（形狀依武器）／遠程命中爆炸＋短燃燒；雷：近戰落雷 1／2／3 道／遠程連鎖 2～4 隻；
   * 冰：近戰前方冰原 4 秒（減速 40%、受傷 +15%）／遠程命中點小冰原；風：風刃 2／3／5 道穿透（遠程從命中點分裂）；水：近戰前方湧浪擊退／遠程命中水爆。
   * 地面效果每種同時最多 3 個，滿了只打一次傷害不留地面（避免特效堆積卡頓）。 */
  const E6 = (() => {
    const EL = () => G.YSK && G.YSK.ELFX, on = () => { const L = EL(); return !!(L && L.on && L.KIND && L.T); }, Kp = y => HH() * SC.depth(y);
    const LV = [1, 1.6, 2.5], SZ = [1, 1.2, 1.45], FLD = [], RN = () => G.RUNE; let cdN = 0;
    const roll = () => { const r = Math.random(); return r < 0.05 ? 2 : r < 0.3 ? 1 : 0; };
    const ok = o => o && o.st !== 'dead' && o.hp > 0 && !o.ally && !o.allyU && !o.prop && !o.bb_pass;
    const boss = o => o.boss || o.bb;
    function hit(o, m, k) { const E = AG.E; if (E.el) G.DZ.add(E.el / 100 * (G.FOES && G.FOES.elK ? G.FOES.elK(o, { [k]: 1 }) : 1)); G.damageOni(o, m, false, false, { rune: 1, mg: 1 }); }
    const inC = (o, C) => C.some(c => Math.hypot(o.x - c.x, (o.y - c.y) * 1.6) < c.R);
    const isR = () => /yumi|teppo/.test(G.WPN && G.WPN.curId ? G.WPN.curId() : '');
    /* 近戰形狀：d＝前方距離、R＝半徑、dy＝上下（身高倍） */
    const SH = { katana: [[1.1, 1.0, 0]], nodachi: [[1.3, 1.5, 0]], naginata: [[0.5, 1.05, -0.45], [1.3, 1.1, 0], [0.5, 1.05, 0.45]], yari: [[1.0, 0.65, 0], [2.1, 0.65, 0], [3.2, 0.65, 0]] };
    function shape(s) { const w = G.WPN.curId(), L = SH[w] || SH.katana, f = H.face || 1, k = Kp(H.y);
      return L.map(([d, R, dy]) => ({ x: H.x + f * d * s * k, y: H.y + dy * 0.6 * k, R: R * s * k })); }
    function field(kind, C, life, tk) { const n = FLD.filter(z => z.kind === kind && z.end > G.t).length; if (n >= 3) return false;
      const z = { kind, C, end: G.t + life }; FLD.push(z); while (FLD.length > 12) FLD.shift();
      G.VX.custom(() => {}, life + 1, 'o', { step: (q, tt) => { if (tt % 30 === 0) for (const o of G.E) if (ok(o) && inC(o, C)) tk(o); } }); return true; }
    const vis = (kind, C, life, P) => { const L = EL(); for (const c of C) L.KIND[kind](null, { p: P }, L.PAL[P], c.x, c.y, Kp(c.y), life, c.y, c.R / Kp(c.y) * 0.9); };
    function burstAt(x, y, R, m, k, fn) { for (const o of G.E) if (ok(o) && Math.hypot(o.x - x, (o.y - y) * 1.6) < R) { hit(o, m, k); fn && fn(o); } }
    /* ---- 火 ---- */
    function fire(e, lv, rg) { const m = LV[lv], s = SZ[lv], burn = o => { const r = RN(); if (r && r.burn) r.burn(o); };
      if (!rg) { const C = shape(s); if (field('fire', C, 300, o => hit(o, 0.2 * m, 'fire'))) vis('field', C, 300, 'fire'); else { for (const o of G.E) if (ok(o) && inC(o, C)) hit(o, 0.8 * m, 'fire'); vis('nova', C.slice(0, 1), 0, 'fire'); } return; }
      const tp = G.WPN.curId() === 'teppo', k = Kp(e.y), R = (tp ? 1.3 : 0.9) * s * k, L = EL();
      L.KIND.nova(null, { p: 'fire' }, L.PAL.fire, e.x, e.y, k, 0, e.y, R / k); burstAt(e.x, e.y, R * 1.2, 1.0 * m, 'fire', burn); if (lv) G.SC.shake = Math.max(G.SC.shake || 0, 3 + lv * 2);
      const C = [{ x: e.x, y: e.y, R: R * 0.9 }]; if (field('fire', C, 120, o => hit(o, 0.2 * m, 'fire'))) vis('field', C, 120, 'fire'); }
    /* ---- 雷 ---- */
    function thunder(e, lv, rg) { const m = LV[lv], L = EL(), P = L.PAL.thunder, st = o => { const r = RN(); if (r && r.shock) r.shock(o); if (!boss(o)) o.stun = Math.max(o.stun || 0, 18); };
      const strike = (o, i, R) => L.T.later(i * 5, () => { if (!ok(o)) return; const k = Kp(o.y); L.KIND.strike(null, {}, P, o.x, o.y, k, 0, o.y, R); hit(o, 0.9 * m, 'thunder'); st(o); });
      if (!rg) { const n = lv + 1, k0 = Kp(H.y), T = G.E.filter(o => ok(o) && Math.hypot(o.x - H.x, (o.y - H.y) * 1.4) < 4.5 * k0).sort((a, b) => Math.hypot(a.x - H.x, a.y - H.y) - Math.hypot(b.x - H.x, b.y - H.y)).slice(0, n);
        if (!T.length && e) T.push(e); T.forEach((o, i) => strike(o, i, 0.7 * SZ[lv])); return; }
      const n = lv + 2, seen = new Set([e]), T = [e]; let c = e;
      for (let i = 0; i < n; i++) { const k = Kp(c.y); let b = null, bd = 3.5 * k; for (const o of G.E) if (ok(o) && !seen.has(o)) { const d = Math.hypot(o.x - c.x, (o.y - c.y) * 1.4); if (d < bd) { bd = d; b = o; } } if (!b) break; seen.add(b); T.push(b); c = b; }
      T.forEach((o, i) => strike(o, i, 0.5 * SZ[lv])); }
    /* ---- 冰 ---- */
    function ice(e, lv, rg) { const m = LV[lv], s = SZ[lv], tk = o => { o.__iceT = G.t + 35; o.db = o.db || {}; o.db.slow = Math.max(o.db.slow || 0, 40); o.db.slowT = Math.max(o.db.slowT || 0, 35); const r = RN(); if (r && r.frost) r.frost(o); };
      const C = rg ? [{ x: e.x, y: e.y, R: 0.9 * s * Kp(e.y) }] : shape(s), life = rg ? 150 : 240;
      for (const o of G.E) if (ok(o) && inC(o, C)) hit(o, 0.6 * m, 'ice');
      if (field('ice', C, life, tk)) vis('pool', C, life, 'ice'); else vis('pool', C.slice(0, 1), 40, 'ice'); }
    /* ---- 風 ---- */
    function wind(e, lv, rg) { const n = [2, 3, 5][lv], m = [1, 1.2, 1.4][lv], f = H.face || 1, x0 = rg ? e.x : H.x + f * 0.3 * Kp(H.y), y0 = rg ? e.y : H.y, L = EL();
      for (let i = 0; i < n; i++) { const b = { dy: n === 1 ? 0 : (i / (n - 1) - 0.5) * 0.8, t: -i * 2, hit: new Set(rg ? [e] : []) }, sp = 0.26, D = 5;
        G.VX.custom((o, ctx) => { if (b.t < 0) return; const k = Kp(y0), x = x0 + f * b.t * sp * k, y = y0 + b.dy * k; L.prjAt('fan_blade', b, x, y - 0.55 * k, y, f * sp * k, 0, b.t, Math.round(D / sp) + 2, null); }, Math.round(D / sp) + 2 * n + 2, 'o',
          { step: () => { b.t++; if (b.t < 0) return; const k = Kp(y0), x = x0 + f * b.t * sp * k, y = y0 + b.dy * k; for (const o of G.E) if (ok(o) && !b.hit.has(o) && Math.abs(o.x - x) < 0.35 * k * (o.ratio || 1) && Math.abs(o.y - y) < 0.4 * k) { b.hit.add(o); hit(o, 0.5 * m, 'wind'); } } }); } }
    /* ---- 水 ---- */
    function water(e, lv, rg) { const m = LV[lv], s = SZ[lv], L = EL(), P = L.PAL.water, kb = (o, dir) => { if (!boss(o)) o.kb = dir * HH() * SC.depth(o.y) / 3 / (o.ratio || 1); };
      if (rg) { const k = Kp(e.y), R = 1.3 * s * k; L.T.part('WA8', e.x, e.y - 0.45 * R, 1.6 * R, { life: 520, col: P[0], mode: 'lighter', a: 0.85, grow: 0.15, fi: 0.05 }); L.T.part('WA8', e.x, e.y - 0.45 * R, 1.2 * R, { life: 420, col: P[1], mode: 'lighter', a: 0.9, fi: 0.05 });
        L.T.ring(e.x, e.y, k, R / k, P, 420); L.T.pt('water_drop', e.x, e.y, k, 10, { sp: 6, rx: R / k }); burstAt(e.x, e.y, R, 1.0 * m, 'water', o => kb(o, Math.sign(o.x - e.x) || H.face || 1)); return; }
      const f = H.face || 1, x0 = H.x + f * 0.4 * Kp(H.y), y0 = H.y, D = 3.5 * s, sp = 0.2, N = Math.round(D / sp), hs = new Set(), h = {}, nm = ['e6_wave', 'e6_wave2', 'e6_wave3'][lv];
      G.VX.custom((o, ctx) => { const k = Kp(y0), t = h.t || 0; L.prjAt(nm, h, x0 + f * t * sp * k, y0 - 0.1 * k, y0, f * sp * k, 0, t, N, null); }, N + 1, 'o',
        { step: () => { h.t = (h.t || 0) + 1; const k = Kp(y0), x = x0 + f * h.t * sp * k; for (const o of G.E) if (ok(o) && !hs.has(o) && Math.abs(o.x - x) < 0.5 * k * s * (o.ratio || 1) && Math.abs(o.y - y0) < 0.7 * k * s) { hs.add(o); hit(o, 1.0 * m, 'water'); kb(o, f); } } }); }
    const FN = { fire, thunder, ice, wind, water };
    /* 判定：每個動作只判一次；技能類第一下必定、重擊必定、普攻 20%（觸發後冷卻 30 格） */
    function go(e, big, k) { if (!on() || !e) return false; const A = H.act, kind = A && A.kind, rg = isR(); let yes = false;
      if (A && (kind === 'skill' || kind === 'ult')) { if (!A.__e6) yes = A.__e6 = 1; }
      else if (A && kind === 'atk') { if (big) { if (!A.__e6) yes = A.__e6 = 1; } else if (!A.__e6 && !A.__e6r && G.t >= cdN) { A.__e6r = 1; if (Math.random() < 0.2) { yes = A.__e6 = 1; cdN = G.t + 30; } } }
      else if (!A && rg) { if (big || (G.t >= cdN && Math.random() < 0.2)) { yes = true; cdN = G.t + 30; } }
      else return true;   /* 其他來源（道具、地面傷害）不觸發 */
      if (!yes) return true; try { FN[k](e, roll(), rg); } catch (x) { console.warn('e6', x); } return true; }
    G.E6 = { go, FN, force: k => { for (const q of ELK) AG.E['e6_' + q] = q === k ? 1 : 0; } };   /* 測試用 */
    return { go, on, FLD };
  })();
  /* r3.603.0：冰原內的敵人受傷 +15%（在 damageOni 掛鉤裡讀 __iceT） */
  const ELC = { fire: '255,120,60', wind: '120,230,180', thunder: '190,160,255', water: '90,160,240', ice: '170,225,255' };
  function elBurst(e0, k) { const x = e0.x, y = e0.y, R0 = HH() * SC.depth(y) * 1.6, RN = G.RUNE;
    try { G.VX.spark({ x, y, z: HH() * 0.4, n: 14, spd: 6, col: ELC[k] }); G.VX.s2('fx_dust', { x, y, k: 1.1, sy: 0.6, life: 20, a: 0.6 }); } catch (x2) {}
    for (const o of G.E) { if (o.st === 'dead' || o.hp <= 0 || o.ally || Math.hypot(o.x - x, (o.y - y) * 1.4) > R0) continue;
      G.damageOni(o, 1.5, false, false, { rune: 1, mg: 1 }); const big2 = o.boss || o.bb;
      if (k === 'fire' && RN && RN.burn) RN.burn(o); else if (k === 'ice' && RN && RN.frost) RN.frost(o); else if (k === 'thunder') { if (RN && RN.shock) RN.shock(o); if (!big2) o.stun = Math.max(o.stun || 0, 30); }
      else if (k === 'wind' && !big2 && G.KT && G.KT.lift) G.KT.lift(o, 0.8); else if (k === 'water' && !big2) o.kb = Math.sign(o.x - x || H.face) * HH() * SC.depth(o.y) / 3 / (o.ratio || 1); } }
  const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
    if (!e || e.st === 'dead' || (opt && opt.mg)) return dm0.apply(this, arguments);
    if (opt && opt.party) { const v = opt.party.id && PE[opt.party.id]; if (v) G.DZ.add(v / 100); return dm0.apply(this, arguments); }
    const E = AG.E; if (E.el) G.DZ.add(E.el / 100 * (G.FOES ? G.FOES.elK(e, AG.cnt) : 1)); if (E.kik && kikS && G.t < kikT) G.DZ.add(E.kik * kikS / 100); if (E.dk && G.t < dkT) G.DZ.add(E.dk / 100);
    if (E.vuln) G.DZ.vuln(E.vuln / 100); if (e.__iceT > G.t) G.DZ.vuln(0.15); if (E.frzV && e.stun > 0) G.DZ.vuln(E.frzV / 100);
    const s2 = e.st2 || {}, raw = !(opt && (opt.rune || opt.dot)) && !G._bleedTick;
    if (E.rai && s2.sk > 0) G.DZ.add(E.rai / 100); if (E.kit && (s2.bn > 0 || e.bleed > 0)) G.DZ.add(E.kit / 100);   /* r3.512.0：雷鳴／狐火＝對感電／燃燒中的敵人增傷 */
    if (raw) { for (const k of ELK) if (E['wel_' + k]) G.DZ.add(0.10 * (G.FOES && G.FOES.elK ? G.FOES.elK(e, { [k]: 1 }) : 1));   /* 4 顆：武器攻擊帶屬性 */
      if (big && tpNext && G.t < tpEnd) { tpNext = 0; G.DZ.add(1.5); } }
    const n0 = G.NUMS.length, hp0 = e.hp;
    const r = dm0.apply(this, arguments); if (opt && (opt.rune || opt.dot)) return r;
    if (raw && e.hp < hp0) try { reso6(e, big, G.NUMS.length > n0 && G.NUMS[G.NUMS.length - 1] && G.NUMS[G.NUMS.length - 1].crit); } catch (x) { console.warn('reso6', x); }
    try { if (E.burn && Math.random() < E.burn / 100 && G.PROC('mgBurn', 180, e)) { e.bleed = Math.max(e.bleed || 0, 180); pop(e, '燃', '#ff8a50'); }
      if (E.frz && e.hp > 0 && Math.random() < E.frz / 100 && G.PROC('mgFrz', 240, e)) { e.stun = Math.max(e.stun || 0, 36); pop(e, '凍', '#9fe0ff'); }
      if (E.thun && Math.random() < 0.12 && G.PROC('mgThun', 90)) for (const o of near(e, HH() * 3, E.thun2 ? 2 : 1)) { G.damageOni(o, E.thun / 100, false, false, { mg: 1 }); pop(o, '雷', '#c8b0ff'); }
      if (E.holy && G.PROC('mgHoly', 60)) heal(E.holy);
    } catch (x) {}
    return r; };
  const k0 = R.onKill; R.onKill = function (e) { const r = k0.apply(this, arguments); try { const E = AG.E;
      if (E.kik) { kikS = G.t < kikT ? Math.min(5, kikS + 1) : 1; kikT = G.t + 300; } if ((E.kik || E.dk) && e && G.ICO) G.ICO.burst(e, 'fxp_petal_spider', 5); if (E.dk) dkT = G.t + 180; if (E.killHeal) heal(E.killHeal);
      if (e && !e.boss && !e.bb && !e.train && !(G.KASSEN && G.KASSEN.on)) { const ch = (e.elite ? 0.10 : 0.025) * (1 + (E.gemDrop || 0) / 100); if (Math.random() < ch) drop(rollGem(e.lv || rd().lv, { elite: !!e.elite })); } } catch (x) { console.warn('maga kill', x); } return r; };
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { const E = AG.E, hp0 = H.hp; if (E.fuk && H.hp < H.hpMax * 0.35) atk *= 1 - Math.min(60, E.fuk) / 100;
    if (E.tp4 && H.act && (H.act.kind === 'skill' || H.act.kind === 'atk') && G.BUFF && !(G.E || []).some(o => (o.boss || o.bb) && o.st !== 'dead' && Math.abs(o.x - srcX) < HH() * 2.5)) G.BUFF.add('armor', 1, 2);   /* 鐵壁 4：小怪打不斷出手 */
    const r = hh0.call(this, atk, srcX); if (!r || H.hp >= hp0) return r;
    if (E.tp6) { tpHits = tpHits.filter(t => G.t - t < 180); tpHits.push(G.t); if (tpHits.length >= 5 && G.t >= tpCd) { tpHits = []; tpCd = G.t + 1800 + 480; tpEnd = G.t + 480; tpNext = 1; if (G.BUFF) G.BUFF.add('dr', 30, 480); G.UI.toast('鐵壁共鳴：減傷 +30%，下一次重擊 +150%'); } }
    if (shield > 0) { const a = Math.min(shield, hp0 - H.hp); H.hp += a; shield -= a; }
    if (H.hp <= 0 && E.save && G.t > saveT) { H.hp = 1; saveT = G.t + 7200; G.UI.toast('血脈共鳴：撐住了！'); if (E.kt6 && G.BUFF) G.BUFF.add('ls', Math.max(2, ((R.S && R.S.ls) || 0) * 2), 300); }
    if (E.kag && Math.random() < 0.2) { const o = near({ x: H.x, y: H.y }, HH() * 2.5, 1)[0]; if (o) { G.damageOni(o, E.kag / 100, false, false, { mg: 1 }); pop(o, '映', '#e8f0ff'); } }
    return r; };
  const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments); const E = AG.E;
    if (E.sp4 && H.act && H.act !== spAct && (H.act.kind === 'dodge' || H.act.kind === 'dash')) { spAct = H.act; if (G.BUFF) G.BUFF.add('aspd', 20, 120); }
    if (spFast > G.t) for (const k in H.cd) if (H.cd[k] > 0) H.cd[k]--;   /* 疾風 6：冷卻加倍流速 */
    if (++tick % 60 === 0 && (E.regen || E.yor)) { const fight = G.E.some(e => e.st !== 'dead' && e.hp > 0);
      if (E.regen && fight && tick % 300 === 0) heal(E.regen);
      if (E.yor && (shT += 60) >= 1200) { shT = 0; shield = Math.round(H.hpMax * E.yor / 100); } }
    return r; };

  /* ---------- 頭目掉落、穿玉錐 ---------- */
  if (G.BOSS) { const oe0 = G.BOSS.onEnd; G.BOSS.onEnd = function (enc) { const r = oe0 && oe0.apply(this, arguments); try { bossDrop(enc); } catch (x) { console.warn('maga boss', x); } return r; }; }
  function bossDrop(enc) { if (!enc || (G.KASSEN && (G.KASSEN.c || G.KASSEN.on))) return; const id = enc.id || '', hid = /^h_/.test(id), i = di(), m = data();
    const g = rollGem(Math.max(rd().lv, enc.lv || 1), { boss: 1 }), q = INS.find(x => id.indexOf(x[0]) === 0);
    if ((q || hid) && Math.random() < INSRATE[i] * (hid ? 1.5 : 1)) g.m = q ? q[0] : pick(INS)[0];
    drop(g);
    if (hid) { m.pity = (m.pity || 0) + 1; if (m.pity >= 15 || Math.random() < AWLRATE[i]) { m.pity = 0; m.it.awl = (m.it.awl || 0) + 1; G.UI.banner('穿玉錐', '裝備可多開 1 孔（選單 › 裝備 › 勾玉）'); } dirty(); } }

  /* ---------- 精煉與製作 ---------- */
  const ITEMS = { whet: ['玉砥石', '淬鍊用'], marrow: ['玉髓', '升品用'], fuse: ['合玉符', '4 階以上合成用'], wash: ['洗玉水', '重洗詞綴'], guard: ['護玉符', '淬鍊失敗不掉級'], incense: ['純化香', '重抽品相（只升不降）'], seal: ['轉銘印', '轉移玉銘'], awl: ['穿玉錐', '裝備多開 1 孔'] };
  const RECIPE = { awl: { dust: 60, dm: { mugen: 2 }, g: 5000 }, whet: { dust: 6, m: { iron: 2 }, g: 100 }, marrow: { dust: 25, m: { jade: 4 }, g: 400 }, fuse: { dust: 10, m: { bone: 3 }, g: 200 }, wash: { dust: 12, m: { cloth: 3 }, g: 200 },
    guard: { dust: 18, y: 1, g: 0 }, incense: { dust: 14, m: { ember: 3 }, g: 300 }, seal: { dust: 40, y: 3, g: 800 } };
  const have = k => data().it[k] || 0, use = (k, n) => { data().it[k] -= n; };
  const EC = () => G.ECON, dmN = (r, n) => { const o = {}; for (const k in r.dm || {}) o[k] = r.dm[k] * n; return o; };   // r3.106.0：難度素材（134_econ）
  const rcTxt = r => ['玉屑 ' + r.dust].concat(Object.keys(r.m || {}).map(k => R.MATS[k].n + ' ' + r.m[k])).concat(Object.keys(r.dm || {}).map(k => (EC() ? EC().name(k) : k) + ' ' + r.dm[k])).concat(r.y ? ['妖玉 ' + r.y] : []).concat(r.g ? ['錢 ' + r.g] : []).join('・');
  const rcOk = (r, n) => { const d = rd(), m = data(); return m.dust >= r.dust * n && Object.keys(r.m || {}).every(k => (d.mats[k] || 0) >= r.m[k] * n) && (!r.dm || (EC() && EC().dmOk(dmN(r, n)))) && (d.yg || 0) >= (r.y || 0) * n && d.gold >= (r.g || 0) * n; };
  function make(k, n) { const r = RECIPE[k]; if (!rcOk(r, n)) return G.UI.toast('材料不夠'); const d = rd(), m = data(); m.dust -= r.dust * n; if (r.dm) EC().dmPay(dmN(r, n)); for (const q in r.m || {}) d.mats[q] -= r.m[q] * n; d.yg = (d.yg || 0) - (r.y || 0) * n; d.gold -= (r.g || 0) * n;
    m.it[k] = (m.it[k] || 0) + n; dirty(); G.UI.toast('製作 ' + ITEMS[k][0] + ' ×' + n); }
  const TR = [1, 1, 0.85, 0.65, 0.45];   // 淬鍊成功率（升到 1～5 級）
  const OPS = {
    temper: { n: '淬鍊', d: g => '全部數值 +6%（目前 +' + (g.lv || 0) + '／5）', c: g => Object.assign({ whet: (g.lv || 0) + 1, g: 300 * g.t * ((g.lv || 0) + 1) }, EC() ? EC().gemDM(g, 'temper') : {}), ok: g => (g.lv || 0) < 5, rate: g => TR[g.lv || 0],
      run(g) { const L = g.lv || 0; if (Math.random() < TR[L]) { g.lv = L + 1; return '淬鍊成功 +' + g.lv; } if (L >= 3) { if (have('guard') > 0) { use('guard', 1); return '淬鍊失敗（護玉符保住等級）'; } g.lv = L - 1; return '淬鍊失敗，掉到 +' + g.lv; } return '淬鍊失敗'; } },
    rank: { n: '升品', d: g => g.q < 5 ? R.QUAL[g.q].n + ' → ' + R.QUAL[g.q + 1].n + '（全部數值 ×' + (QK[g.q + 1] / QK[g.q]).toFixed(2) + '）' : '已是神話', c: g => Object.assign({ marrow: g.q + 2, g: 1000 * g.t }, EC() ? EC().gemDM(g, 'rank') : {}), ok: g => g.q < 5,
      run(g) { g.q++; return '升品：' + R.QUAL[g.q].n; } },
    wash: { n: '洗詞綴', d: g => '詞綴種類與數值重抽（' + nA(g) + ' 條）', c: () => ({ wash: 2, g: 1500 }), ok: g => nA(g) > 0, run(g) { g.a = rollAff(g, nA(g)); return '詞綴已重洗'; } },
    pure: { n: '純化品相', d: g => '品相 ' + g.f + '% → 重抽 75～125%，只升不降', c: () => ({ incense: 2, g: 2000 }), ok: g => g.f < 125, run(g) { const f = g.f; g.f = Math.max(g.f, Math.round(rnd(75, 125))); return g.f > f ? '品相提升到 ' + g.f + '%' : '品相沒有變化'; } },
    fuse: { n: '合成', d: g => { const n = mates(g).length; return '再用 2 顆同種同階（玉匣有 ' + n + ' 顆）→ ' + TN[Math.min(9, g.t + 1)] + '階' + (g.t >= mergeCap() ? '（上限 ' + mergeCap() + ' 階，通關更高難度開放）' : ''); },
      c: g => Object.assign(g.t >= 4 ? { fuse: 1, g: 600 * g.t } : { g: 600 * g.t }, EC() ? EC().gemDM(g, 'fuse') : {}), ok: g => mates(g).length >= 2 && g.t < mergeCap(),
      run(g) { const L = mates(g).sort((a, b) => a.q - b.q || a.f - b.f).slice(0, 2); for (const x of L) { take(x); if (x.q > g.q) g.q = x.q; if (x.f > g.f) g.f = x.f; if (!g.m && x.m) g.m = x.m; } g.t++; return '合成成功：' + TN[g.t] + '階'; } },
    seal: { n: '轉銘', d: g => { const s = S().src; return s ? '把「' + INSB[s.m][2] + '」從 ' + gName(s) + ' 轉到這顆' + (g.m ? '（覆蓋原本的 ' + INSB[g.m][2] + '）' : '') : (g.m ? '這顆已有玉銘；' : '') + '玉匣沒有可轉的玉銘'; },
      c: () => ({ seal: 1, g: 500 }), ok: g => !!S().src && S().src !== g, run(g) { const s = S().src; g.m = s.m; s.m = null; S().src = null; return '玉銘已轉移'; } } };
  const mates = g => data().inv.filter(x => x !== g && x.k === g.k && x.t === g.t && !x.lk);
  const isDM = k => k.startsWith('dm:'), hv = k => isDM(k) ? EC().have(k) : k === 'dust' ? data().dust : k === 'yg' ? (rd().yg || 0) : have(k);   /* r3.608.0：刻印用玉屑／妖玉 */
  const opCost = c => Object.keys(c).map(k => k === 'g' ? '錢 ' + c.g : (isDM(k) ? EC().name(k) : k === 'dust' ? '玉屑' : k === 'yg' ? '妖玉' : ITEMS[k][0]) + ' ' + c[k] + '（有 ' + hv(k) + '）').join('・');
  const opPay = c => { for (const k in c) if (k === 'g' ? rd().gold < c.g : hv(k) < c[k]) return false; for (const k in c) if (k === 'g') rd().gold -= c.g; else if (isDM(k)) EC().dmPay({ [k]: c[k] }); else if (k === 'dust') data().dust -= c[k]; else if (k === 'yg') rd().yg -= c[k]; else use(k, c[k]); return true; };
  /* r3.608.0：刻印——換掉或補上屬性印（派系、數值不變；福系不能刻） */
  for (const q in OPS) { const ok0 = OPS[q].ok; OPS[q].ok = g => !SPX(g) && (ok0 ? ok0(g) : true); }   /* r3.776.0：器魂勾玉只能用鎮妖塔代幣升級 */
  const noSeal = g => SPX(g) || g.k === 'fuku' || g.k === 'seicho';
  const ENG = { rnd: { n: '隨機刻印', c: () => ({ dust: 30, g: 2000 }), d: g => g.el ? '從另外 4 種屬性隨機換一個' : '隨機刻上 5 種屬性之一' }, pick: { n: '指定刻印', c: () => ({ yg: 5, g: 5000 }), d: () => '選一個屬性直接刻上' } };
  function engrave(id, g, el) { if (!g || noSeal(g)) return; if (id === 'pick' && (!el || el === g.el)) return G.UI.toast('先選一個屬性'); if (!opPay(ENG[id].c())) return G.UI.toast('道具或錢不夠');
    g.el = id === 'pick' ? el : pick(ELS.filter(k => k !== g.el)); S().pe = null; G.UI.toast('刻上〔' + K[g.el][1] + '〕印'); R.recalc(); dirty(); }
  function runOp(id, g) { const o = OPS[id]; if (!o.ok(g)) return; if (!opPay(o.c(g))) return G.UI.toast('道具或錢不夠'); G.UI.toast(o.run(g)); R.recalc(); dirty(); }
  function smashQ(q) { const m = data(); let n = 0, c = 0; m.inv = m.inv.filter(g => { if (g.q <= q && !g.lk && !g.m && K[g.k][0] !== 'h') { n += dustOf(g); c++; return false; } return true; }); m.dust += n; dirty(); G.UI.toast(c ? '分解 ' + c + ' 顆：玉屑 +' + n : '沒有可分解的'); }

  /* ---------- 小雪（神社） ---------- */
  const canOpen = () => { const f = G.SAVE.data.flags || {}; return !!(f.gameClear || (G.HUB && G.HUB.done && G.HUB.done(8)) || (G.CHEAT && G.CHEAT.on && G.CHEAT.on.unlock)); };
  function purify() { const m = data(); let n = 0; while (m.un.length && m.inv.length < CAP) { m.inv.push(m.un.shift()); n++; } dirty(); return n; }
  const sc0 = F.shrineCh.bind(F); F.shrineCh = function () { const L = sc0.apply(this, arguments) || [], m = data();
    void m; return L; };   /* r3.277.0：小雪不處理勾玉 */
  /* ---------- r3.277.0：砂狐的研究（支線 sg_research）----------
   * 身上有未淨化勾玉、靠近砂狐時他會叫住你（只叫一次）→ 答應＝接下支線；之後在珍品屋「勾玉研究」分頁交出未淨化勾玉，累計 100 顆完成。
   * 完成：勾玉解封（m.on＝1），剩下的未淨化勾玉一起醒過來。已經解封的存檔不出現。 */
  const RN = 100, say = (who, text) => ({ who, text });
  const rs = () => (data().rs = data().rs || { q: 0, n: 0, call: 0 });
  const QID = 'sg_research';
  (function hkQ() { const Q = G.QST; if (!Q || !Q.add) return setTimeout(hkQ, 80); if (Q.by[QID]) return;
    const st0 = { t: 'fn', map: '__sg', run: () => {} }; Object.defineProperty(st0, 'text', { get: () => '把未淨化勾玉交給珍品屋的砂狐　' + Math.min(RN, rs().n) + '／' + RN });
    Q.add({ id: QID, noAuto: 1, title: '砂狐的研究', desc: '砂狐說，被封住的勾玉裡，力量只是睡著了。', need: () => false, steps: [st0] }); })();
  function accept() { const r = rs(); r.q = 1; dirty(); const Q = G.QST; if (Q && Q.start) Q.start(QID); }
  const ASK = () => [say('sagitsune', '喂，那邊的劍士——等一下。'), say('sagitsune', '你身上有股很悶的味道。……像是被泥封住的狐火。'),
    say('soma', '（拿出路上撿到的黑色勾玉）你是說這個？'), say('sagitsune', '就是它。這不是普通的石頭，是被封住的勾玉。裡面的力量還在，只是睡著了。'),
    say('sagitsune', '能借我看看嗎？我們狐族有些老方法，說不定叫得醒它。'), say('sagitsune', '不過一兩顆不夠我研究。……多帶一些來，大概一百顆吧。'),
    { choice: [{ label: '交給你', then: [{ do: accept }, say('sagitsune', '好。之後撿到的，都拿來珍品屋給我。')] }, { label: '下次吧', then: [say('sagitsune', '嘿，不急。想好了就來珍品屋找我。')] }] }];
  function done() { const m = data(), r = rs(); if (m.on) return; r.q = 2; m.on = 1; R.recalc(); dirty(); const Q = G.QST; if (Q && Q.next && Q.active && Q.active(QID)) Q.next(QID);
    G.MENU.close(); G.STORY.later(2, () => G.DLG.start([say('sagitsune', '……你看。'), { who: '', text: '（砂狐掌心的勾玉裂開一層黑殼，裡面透出溫溫的光。）' },
      say('sagitsune', '醒了。法子我找到了。'), say('sagitsune', '以後撿到的黑勾玉，都拿來珍品屋。我一顆一顆替你叫醒。')], () => G.UI.banner('勾玉', '砂狐可以鑑定未淨化勾玉了'))); }
  function hand() { const m = data(), r = rs(), k = Math.min(m.un.length, RN - r.n); if (k <= 0) return; m.un.splice(0, k); r.n += k; dirty(); if (r.n >= RN) done(); else G.UI.toast('交給砂狐 ' + k + ' 顆'); }
  /* 經過砂狐身邊：他會叫住你（身上有未淨化勾玉、還沒解封、還沒叫過） */
  (function hkN() { if (!G.NPCLIFE || !G.NPCLIFE.step || !G.AMB) return setTimeout(hkN, 80); const l0 = G.NPCLIFE.step; let tk = 0;
    G.NPCLIFE.step = function () { const r0 = l0.apply(this, arguments); if (++tk % 15) return r0; try { const m = data(), r = rs();
        if (m.on || r.call || r.q || !m.un.length || G.mode !== 'play' || G.DLG.active() || G.MENU.open || G.STORY.cut || G.SC.trans) return r0;
        const n = G.AMB.list.find(q => (q.u && (q.u.key || q.u)) === 'n_sagitsune' || q.name === '砂狐'); if (!n || Math.hypot(G.H.x - n.x, (G.H.y - n.y) * 1.4) > 170) return r0;
        r.call = 1; dirty(); n.face = G.H.x < n.x ? -1 : 1; G.DLG.start(ASK()); } catch (e) {} return r0; }; })();
  (function hkS() { const SH = G.SHOP; if (!SH || !SH.type) return setTimeout(hkS, 80);
    const XT = () => data().on ? ['鑑定', '精煉', '刻印', '製作'] : ['勾玉研究'];   /* r3.608.0：+刻印 */   /* r3.286.0：解封後砂狐負責鑑定、精煉、製作、分解 */
    const xt0 = SH.xtabs; SH.xtabs = ty => { const L = xt0 ? xt0(ty).slice() : []; if (ty === 'curio') for (const t of XT()) if (!L.includes(t)) L.push(t); return L; };
    const xp0 = SH.xpage; SH.xpage = function (ty, tab, L, top, lw, h, cx, cw) { const t = SH.xtabs(ty)[tab - 2];
      if (t === '勾玉研究') return research(L, top, lw, h, cx, cw); if (t === '鑑定') return appraise(L, top, lw, h, cx, cw);
      if (t === '精煉' || t === '製作' || t === '刻印') { const s = S(); s.ro = 0; return (t === '精煉' ? refineTab : t === '刻印' ? engraveTab : craftTab)(L, top, cx + cw - L, h); }
      return xp0 ? xp0.apply(this, arguments) : undefined; }; })();
  /* 鑑定：未淨化勾玉 → 勾玉（詞綴在撿到時已經決定）；分解也在這裡 */
  function reveal(n) { const m = data(); let k = 0; while (k < n && m.un.length && m.inv.length < CAP) { const g = m.un.shift(); m.inv.push(g); k++; } dirty(); R.recalc();
    if (!k) return G.UI.toast(m.un.length ? '玉匣滿了（' + CAP + '），先分解一些' : '沒有未淨化勾玉');
    const L = m.inv.slice(-k), best = L.reduce((a, b) => (b.q > a.q || (b.q === a.q && b.t > a.t)) ? b : a, L[0]);
    G.UI.toast('鑑定 ' + k + ' 顆・最好的：' + gName(best) + '（' + TN[best.t] + '階・' + R.QUAL[best.q].n + '）' + (best.m ? '・玉銘' : '')); }
  function appraise(x, y, lw, h, cx, cw) { const UV = G.UIV2, m = data(), f = fs(), n = m.un.length; if (!UV || !UV.card) return; const C2 = UV.C;
    UV.rawRun(() => { UV.card(x, y, lw, h); UV.card(cx, y, cw, h);
      const cy0 = y + h * 0.42; if (!(G.ICO && G.ICO.drawC('gem_unpurified', x + lw / 2, cy0, 104 * f))) mag(x + lw / 2, cy0, 40 * f, '#5a5560', false, true);
      G.txt('未淨化勾玉', x + lw / 2, cy0 + 66 * f, 14, C2.SUB, 'center', G.FONT, 700); G.txt('×' + n, x + lw / 2, cy0 + 90 * f, 20, C2.INK, 'center', G.FONT_S, 900);
      const P = 12, RH = Math.max(26, 26 * f); let yy = y + P; UV.plaque('鑑定', cx + P, yy); yy += 20 * f + 8;
      [['玉匣', m.inv.length + '／' + CAP, C2.INK], ['玉屑', String(m.dust), C2.INK]].forEach(([l, v, c], i) => { UV.row(i, cx + P, yy, cw - 2 * P, RH, l, v, c); yy += RH + 2; });
      ctx.font = `500 ${12 * f}px ${G.FONT}`; let ly = yy + 14 * f; for (const l of G.wrap(n ? '「黑殼底下是什麼，敲開才知道。」' : '「沒帶黑勾玉來？打妖怪的時候留意一下。」', cw - 2 * P - 8)) { G.txt(l, cx + P + 4, ly, 12, C2.SUB, 'left', G.FONT, 500); ly += 18 * f; }
      const bh = 34, gap = 6, bw = (cw - 2 * P - 2 * gap) / 3, by = y + h - P - bh, by2 = by - bh - gap;
      [['鑑定 1 顆', 1], ['鑑定 10 顆', 10], ['全部鑑定', 9999]].forEach(([t, k], i) => UV.button(cx + P + i * (bw + gap), by2, bw, bh, t, n ? () => reveal(k) : null, n ? 'main' : 'off'));
      [['分解凡品', 0], ['分解良品以下', 1], ['分解精品以下', 2]].forEach(([t, q], i) => UV.button(cx + P + i * (bw + gap), by, bw, bh, t, () => smashQ(q))); }); }
  function research(x, y, lw, h, cx, cw) { const UV = G.UIV2, m = data(), f = fs(), on = !!m.on, r = rs(), n = m.un.length;
    if (!UV || !UV.card) return; const C2 = UV.C;
    UV.rawRun(() => { UV.card(x, y, lw, h); UV.card(cx, y, cw, h);
      const cy0 = y + h * 0.42; if (!(G.ICO && G.ICO.drawC('gem_unpurified', x + lw / 2, cy0, 104 * f))) mag(x + lw / 2, cy0, 40 * f, '#5a5560', false, true);
      G.txt('未淨化勾玉', x + lw / 2, cy0 + 66 * f, 14, C2.SUB, 'center', G.FONT, 700); G.txt('×' + n, x + lw / 2, cy0 + 90 * f, 20, C2.INK, 'center', G.FONT_S, 900);
      const P = 12, RH = Math.max(26, 26 * f); let yy = y + P; UV.plaque('砂狐的研究', cx + P, yy); yy += 20 * f + 8;
      if (r.q || on) { const rows = on ? [['研究', '完成', C2.UP]] : [['已經交給砂狐', Math.min(RN, r.n) + '／' + RN, C2.INK], ['身上', n + ' 顆', n ? C2.INK : C2.DIM]];
        rows.forEach(([l, v, c], i) => { UV.row(i, cx + P, yy, cw - 2 * P, RH, l, v, c); yy += RH + 2; });
        if (!on) { const p = Math.min(1, r.n / RN), bw = cw - 2 * P - 16; G.rr(cx + P + 8, yy + 6, bw, 8, 4); ctx.fillStyle = 'rgba(90,60,30,.18)'; ctx.fill(); if (p > 0) { UV.lacquer(cx + P + 8, yy + 6, Math.max(8, bw * p), 8, 4); } yy += 22; } }
      const said = on ? '「你撿到的勾玉，現在都是醒著的。……可別說是我教的。」' : r.q ? (n ? '「又帶來了？放著，我一顆一顆看。」' : '「身上沒有了？打怪的時候留意一下，牠們身上常帶著。」') : '「你身上那些黑色的勾玉……能借我看看嗎？我想研究一下。」';
      ctx.font = `500 ${12 * f}px ${G.FONT}`; let ly = yy + 14 * f; for (const l of G.wrap(said, cw - 2 * P - 8)) { G.txt(l, cx + P + 4, ly, 12, C2.SUB, 'left', G.FONT, 500); ly += 18 * f; }
      const bw = 110, bh = 36, bx = cx + cw - P - bw, by = y + h - P - bh;
      if (on) return;
      if (!r.q) UV.button(bx, by, bw, bh, '借給砂狐', accept, 'main');
      else UV.button(bx, by, bw, bh, '交出', n ? hand : null, n ? 'main' : 'off'); }); }

  /* ==================== 介面 ==================== */
  const T = (t, x, y, s, c, a, f, w) => G.txt(t, x, y, s, c || C.ink, a || 'left', f || G.FONT, w || 600);
  function fit(t, w, s, wt, f) { ctx.font = `${wt || 600} ${s * fs()}px ${f || G.FONT}`; if (ctx.measureText(t).width <= w) return t; while (t.length > 1 && ctx.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
  const TF = (t, x, y, w, s, c, a, wt, f) => T(fit(t, w, s, wt, f), x, y, s, c, a, f, wt);
  /* 可捲動區＋右側捲動條 */
  function SA(key, x, y, w, h, tot) { const off = U.scrollArea(key, x, y, w, h, tot);
    if (tot > h + 2) { const bh = Math.max(22, h * h / tot), by = y + (-off) / (tot - h) * (h - bh); ctx.fillStyle = 'rgba(227,194,122,.10)'; G.rr(x + w - 7, y + 2, 4, h - 4, 2); ctx.fill(); ctx.fillStyle = 'rgba(227,194,122,.62)'; G.rr(x + w - 7, by, 4, bh, 2); ctx.fill();
      if (-off < tot - h - 4) { ctx.fillStyle = 'rgba(227,194,122,.7)'; ctx.beginPath(); ctx.moveTo(x + w - 18, y + h - 9); ctx.lineTo(x + w - 12, y + h - 3); ctx.lineTo(x + w - 6 - 0, y + h - 9); ctx.fill(); } }
    return off; }
  const shade = (c, k) => { const n = parseInt(c.slice(1), 16), f = v => Math.round(v * (k || 0.42)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  function mag(cx, cy, r, col, hi, dim) { const hx = cx - 0.12 * r, hy = cy - 0.24 * r, hr = 0.58 * r; ctx.save(); if (dim) ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 0.7, true); ctx.quadraticCurveTo(hx - 0.25 * r, hy + 1.3 * r, hx + 0.85 * r, hy + 1.08 * r); ctx.quadraticCurveTo(hx + 0.5 * r, hy + 0.6 * r, hx + hr, hy); ctx.closePath();
    const gr = ctx.createRadialGradient(hx - hr * 0.35, hy - hr * 0.45, hr * 0.08, hx, hy + r * 0.25, r * 1.25); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.2, col); gr.addColorStop(1, shade(col)); ctx.fillStyle = gr; ctx.fill();
    ctx.lineWidth = hi ? 1.6 : 1; ctx.strokeStyle = hi ? '#f3c44a' : 'rgba(0,0,0,.5)'; ctx.stroke();
    ctx.beginPath(); ctx.arc(hx + hr * 0.08, hy - hr * 0.02, hr * 0.27, 0, 6.283); ctx.fillStyle = 'rgba(12,8,10,.6)'; ctx.fill(); ctx.restore(); }
  function icon(x, y, s, g, on, glow) { ctx.fillStyle = on ? 'rgba(120,80,30,.6)' : 'rgba(255,255,255,.05)'; G.rr(x, y, s, s, 8); ctx.fill();
    ctx.strokeStyle = glow ? '#ffd65a' : g ? R.QUAL[g.q].c : 'rgba(227,194,122,.25)'; ctx.lineWidth = on || glow ? 2.2 : 1.3; G.rr(x + .5, y + .5, s - 1, s - 1, 8); ctx.stroke();
    if (!g) return; if (!(G.ICO && G.ICO.drawC(G.ICO.gem(g.k), x + s / 2, y + s / 2, s * 0.86))) mag(x + s / 2, y + s / 2, s * 0.36, K[g.k][2], K[g.k][0] === 'h');
    T(TN[g.t], x + s - 4, y + s - 8, 9, '#f6ecd6', 'right', G.FONT_S, 900);
    if (g.m) { ctx.fillStyle = '#f3c44a'; ctx.beginPath(); ctx.arc(x + 7, y + 7, 3.6, 0, 6.283); ctx.fill(); }
    if (g.lv) T('+' + g.lv, x + s - 4, y + 9, 8, '#f3d98a', 'right', G.FONT_S, 900); if (g.lk) T('鎖', x + 4, y + s - 8, 8, '#cbbfa8', 'left', G.FONT, 700); }
  const S = () => M.sel.mg || (M.sel.mg = { tab: 0, f: 0, so: 0, sel: null, sk: null, pt: null, ps: null, src: null, inc: 1 });
  const FL = ['全部', '基礎', '有印', '秘法', '有銘'], SO = ['品階', '品質', '種類'];
  function filt(L, f) { return f === 1 ? L.filter(g => K[g.k][0] === 'b') : f === 2 ? L.filter(g => g.el) : f === 3 ? L.filter(g => K[g.k][0] === 'h') : f === 4 ? L.filter(g => g.m) : L; }
  function sorted(L, so) { const ki = g => KS.indexOf(g.k); return L.slice().sort(so === 0 ? (a, b) => b.t - a.t || b.q - a.q || ki(a) - ki(b) : so === 1 ? (a, b) => b.q - a.q || b.t - a.t || ki(a) - ki(b) : (a, b) => ki(a) - ki(b) || b.t - a.t || b.q - a.q); }
  /* 勾玉格：回傳實際高度 */
  function grid(key, x, y, w, h, list, isOn, onPick, glow) { const ts = Math.round(48 * fs()), gap = 6, cols = Math.max(2, Math.floor((w - 22 + gap) / (ts + gap))), rows = Math.ceil(list.length / cols);
    const off = SA(key, x, y, w, h, rows * (ts + gap) + 6); U.clip(x, y, w - 8, h);
    list.forEach((g, i) => { const tx = x + 10 + (i % cols) * (ts + gap), ty = y + 4 + Math.floor(i / cols) * (ts + gap) + off; if (ty > y + h || ty + ts < y) return;
      icon(tx, ty, ts, g, isOn(g), glow && glow(g)); U.hit(tx, Math.max(ty, y), ts, Math.min(ts, y + h - Math.max(ty, y)), () => onPick(g)); });
    ctx.restore(); }
  /* 費用／按鈕列 */
  function btns(x, y, w, L) { const n = L.length, bw = (w - 6 * (n - 1)) / n; L.forEach(([t, f, k], i) => U.button(x + i * (bw + 6), y, bw, 30, fit(t, bw - 10, 12, 700), f, k || '')); }
  const locTxt = l => !l ? '' : l.w === 'inv' ? '在玉匣' : l.w === 'eq' ? (l.on ? '鑲在 ' + R.SLOTN[R.TPL[l.it.t].slot] + '：' : '鑲在背包裝備：') + R.name(l.it) : '夥伴 ' + PY.DEF[l.id].name + ' 第 ' + (l.i + 1) + ' 孔';

  /* 詳情（共用）：回傳內容高度 */
  function detailBody(x, y, w, g, cmp) { const L = []; let yy = y; const line = (t, c, s, wt) => { L.push([t, c, s, wt]); };
    if (cmp) { const a = gStats(g), b = gStats(cmp), ks = Array.from(new Set(Object.keys(a).concat(Object.keys(b)))); line('換上後（相對 ' + gName(cmp) + ' ' + TN[cmp.t] + '階）', GOLD, 11, 800);
      for (const k of ks) { const dv = (a[k] || 0) - (b[k] || 0); if (Math.abs(dv) >= 0.005) line((dv > 0 ? '▲ ' : '▼ ') + SN[k] + ' ' + (dv > 0 ? '+' : '') + fmt(dv) + unit(k), dv > 0 ? GREEN : RED, 12, 800); }
      if (K[g.k][0] === 'h' || K[cmp.k][0] === 'h') line('秘法：' + (K[g.k][0] === 'h' ? K[g.k][1] : '無') + '（原：' + (K[cmp.k][0] === 'h' ? K[cmp.k][1] : '無') + '）', C.sub, 11, 600);
      if (g.m !== cmp.m) line('玉銘：' + (g.m ? INSB[g.m][2] : '無') + '（原：' + (cmp.m ? INSB[cmp.m][2] : '無') + '）', C.sub, 11, 600);
      if (g.k !== cmp.k) line('共鳴：' + ((GRP[GOF[cmp.k]] || {}).n || K[cmp.k][1]) + ' −1、' + ((GRP[GOF[g.k]] || {}).n || K[g.k][1]) + ' +1', C.sub, 11, 600); }
    if (SPX(g)) { for (const [t2, c2, s2] of HI[g.k][4](g)) line(t2, c2 || C.ink, s2 || 12, 700); } else if (K[g.k][0] === 'h') line(gMain(g), C.ink, 12, 800);   /* r3.776.0：器魂勾玉分行說明 */
    if ((g.a || []).length) { line('詞綴（' + nA(g) + ' 條・預算 ' + BUD[nA(g)][0] + '%＋' + BUD[nA(g)][1] + '%×' + nA(g) + '）', GOLD, 11, 800);
      for (const a of g.a) line((SPK.includes(a[0]) ? '◆ ' : '・') + SN[a[0]] + ' +' + fmt(affV(g, a)) + unit(a[0]), SPK.includes(a[0]) ? '#f3d98a' : C.ink, 12, 700); }
    else if (!SPX(g)) line('無詞綴（主效果 160%）', C.dim, 11, 500);
    if (g.m) line(insTxt(INSB[g.m], g.t) + '（' + INSB[g.m][1] + '）', '#f3c44a', 12, 800);
    { const gk = GOF[g.k], n = (AG.gc || {})[gk] || 0; if (gk) line('共鳴：' + GRP[gk].n + '系　身上 ' + n + ' 顆' + (n >= 2 ? '（' + (n >= 6 ? 3 : n >= 4 ? 2 : 1) + ' 段生效）' : '') + '　2／4／6 顆生效', C.sub, 11, 500); }
    if (K[g.k][0] === 'h') line('秘法：每件裝備限 1 顆；同名只取最高', C.sub, 11, 500);
    const LH = 19 * fs(); for (const [t, c, s, wt] of L) { if (yy > -1e4) TF(t, x, yy, w, s, c, 'left', wt); yy += (s >= 13 ? 23 : LH); }
    return yy - y; }
  const HDH = () => 56 * fs();
  function header(x, y, w, g, nw) { icon(x, y + 2, 46 * fs(), g, false); const tx = x + 46 * fs() + 10, tw = w - 46 * fs() - 14;
    TF(gName(g), tx, y + 10 * fs(), nw || tw, 14, R.QUAL[g.q].c, 'left', 900, G.FONT_S);
    TF(TN[g.t] + '階・' + R.QUAL[g.q].n + '・' + SER[K[g.k][0]] + '・品相 ' + g.f + '%' + (g.lv ? '・淬鍊 +' + g.lv : ''), tx, y + 28 * fs(), tw, 10, C.sub, 'left', 600);
    TF(K[g.k][0] === 'h' ? '秘法：' + HI[g.k][2](fmt(mainV(g))) : gMain(g), tx, y + 45 * fs(), tw, 12, '#f6ecd6', 'left', 800); }
  function detail(x, y, w, h) { const s = S(); U.box(x, y, w, h); const g = s.sel, l = locate(g); if (!g || !l) { s.sel = null;
      T('勾玉詳情', x + 14, y + 20, 14, GOLD, 'left', G.FONT_S, 900);
      ['① 點左邊的勾玉看詳情', '② 下方發光的孔＝可以鑲，點一下就鑲進去', '③ 點已鑲的勾玉可以拆下或比較', '④ 同種 2／4／6 顆有共鳴；秘法每件限 1 顆'].forEach((t, i) => TF(t, x + 16, y + 48 + i * 22 * fs(), w - 30, 12, C.sub, 'left', 500));
      return; }
    header(x + 12, y + 8, w - 24, g, w * 0.5); const t0 = y + 8 + HDH(), bh = 36, ch = h - (t0 - y) - bh - 6, key = 'mgD';
    const cmp = s.sk && l.w === 'inv' ? (s.sk.w === 'eq' ? s.sk.it.sock[s.sk.i] : pGems(s.sk.id)[s.sk.i]) : null;
    const tot = (s._dh || 0) + 8, off = SA(key, x, t0, w, ch, tot); U.clip(x, t0, w - 8, ch); s._dh = detailBody(x + 16, t0 + 8 + off, w - 34, g, cmp); ctx.restore();
    TF(locTxt(l), x + w - 14, y + 18, w * 0.45, 10, l.w === 'inv' ? C.dim : GREEN, 'right', 600);
    const by = y + h - bh + 2, bw = w - 24;
    if (l.w === 'inv') { const L = [];
      if (cmp && s.sk) L.push(['替換 ' + unCost(cmp) + '錢', () => { if (s.sk.w === 'eq' ? sockIn(s.sk.it, s.sk.i, g) : pIn(s.sk.id, s.sk.i, g)) s.sk = null; }, 'main']);
      L.push([g.lk ? '解除鎖定' : '鎖定', () => { g.lk = !g.lk; s.cfS = null; dirty(); }]);
      /* r3.630.0：單顆分解（鎖定旁）：鎖定中不能分解；按一次變「確定分解？」，3 秒內再按才分解（刻印／秘法也可，但會先提醒） */
      { const n = dustOf(g), arm = s.cfS === g && G.t - (s.cfT || 0) < 180, warn = g.m ? '（含刻印）' : K[g.k][0] === 'h' ? '（秘法）' : '';
        L.push([arm ? '確定分解' + warn + '？' : '分解（玉屑 +' + n + '）', () => { if (g.lk) return G.UI.toast('鎖定中，先解除鎖定'); if (!(s.cfS === g && G.t - (s.cfT || 0) < 180)) { s.cfS = g; s.cfT = G.t; return; }
          take(g); data().dust += n; s.cfS = null; s.sel = null; dirty(); G.UI.toast('已分解 ' + gName(g) + '：玉屑 +' + n); }, arm ? 'main' : undefined]); }
      btns(x + 12, by, bw, L); }
    else btns(x + 12, by, bw, [['拆下（錢 ' + unCost(g) + '）', () => { sockOut(l); }, 'main']]); }

  /* 身上裝備的孔 */
  function board(x, y, w, h) { const s = S(), m = data(), cs = Math.round(26 * fs()), two = w - 6 * (cs + 6) - 100 < 110, RH = Math.round(two ? 18 * fs() + cs + 14 : Math.max(38 * fs(), cs + 12)), d = rd(), sg = s.sel && data().inv.includes(s.sel) ? s.sel : null; U.box(x, y, w, h);
    T('身上裝備的孔', x + 14, y + 16, 13, GOLD, 'left', G.FONT_S, 900); TF((sg ? '發光＝可以鑲　' : '') + '穿玉錐 ' + (m.it.awl || 0), x + w - 14, y + 16, w * 0.55, 10, sg ? '#ffd65a' : C.sub, 'right', 600);
    const t0 = y + 30, ch = h - 34, off = SA('mgB', x, t0, w, ch, R.SLOT.length * RH + 6); U.clip(x, t0, w - 8, ch);
    const nameW = two ? w - 120 : w - 6 * (cs + 6) - 62;
    R.SLOT.forEach((sl, r) => { const it = d.eq[sl], yy = t0 + 3 + r * RH + off; if (yy > t0 + ch || yy + RH < t0) return;
      ctx.fillStyle = 'rgba(255,255,255,.035)'; G.rr(x + 8, yy, w - 20, RH - 5, 6); ctx.fill();
      T(R.GLYPH[sl], x + 22, yy + (RH - 5) / 2, 14, it ? R.QUAL[it.q].c : C.dim, 'center', G.FONT_S, 900);
      if (!it) { T('（未裝備）', x + 38, yy + (RH - 5) / 2, 11, C.dim); return; }
      const hol = F.holes(it), n = (it.sock || []).length;
      if (two) { TF(R.name(it), x + 38, yy + 10 * fs(), nameW - 40, 11, R.QUAL[it.q].c, 'left', 800); T('孔 ' + n + '／' + hol, x + w - (hol < 6 && m.it.awl > 0 ? 74 : 22), yy + 10 * fs(), 9, C.dim, 'right'); }
      else { TF(R.name(it), x + 38, yy + (RH - 5) * 0.32, nameW - 40, 11, R.QUAL[it.q].c, 'left', 800); T('孔 ' + n + '／' + hol, x + 38, yy + (RH - 5) * 0.76, 9, C.dim); }
      for (let i = 0; i < Math.max(n, hol) && i < 6; i++) { const cx = two ? x + 38 + i * (cs + 6) : x + nameW + i * (cs + 6), cy = two ? yy + 18 * fs() + 2 : yy + (RH - 5 - cs) / 2;
        if (i < n) { const g = it.sock[i], ok = sg && !canItem(it, i, sg), on = s.sk && s.sk.w === 'eq' && s.sk.it === it && s.sk.i === i;
          icon(cx, cy, cs, g, on || (g && g === s.sel), ok && !g);
          if (ok && !g) { ctx.fillStyle = 'rgba(255,214,90,' + (0.18 + 0.12 * Math.sin(G.t / 8)) + ')'; G.rr(cx, cy, cs, cs, 8); ctx.fill(); }
          U.hit(cx, Math.max(cy, t0), cs, cs, () => { if (sg) { if (!g) { sockIn(it, i, sg); s.sel = null; } else s.sk = { w: 'eq', it, i }; } else if (g) { s.sel = g; s.sk = null; } else G.UI.toast('先從左邊選一顆勾玉'); }); }
        else { ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(227,194,122,.45)'; ctx.lineWidth = 1; G.rr(cx + .5, cy + .5, cs - 1, cs - 1, 8); ctx.stroke(); ctx.setLineDash([]);
          T('打', cx + cs / 2, cy + cs / 2, 10, C.sub, 'center', G.FONT_S, 900); U.hit(cx, Math.max(cy, t0), cs, cs, () => F.drill(it)); } }
      if (hol < 6 && m.it.awl > 0) U.button(x + w - 66, two ? yy + 2 : yy + (RH - 5 - 24) / 2, 50, 22, '+錐', () => useAwl(it)); });
    ctx.restore(); }
  /* 玉匣 */
  function boxTab(x, y, w, h) { const s = S(), m = data(), lw = Math.round(Math.max(240, Math.min(w * 0.42, 430))), rx = x + lw + 8, rw = w - lw - 8;
    U.box(x, y, lw, h); const fw = (lw - 20 - 16) / 5; FL.forEach((t, i) => U.button(x + 10 + i * (fw + 4), y + 8, fw, 26, t, () => { s.f = i; M.scroll.mgL = 0; }, s.f === i ? 'main' : ''));
    const list = sorted(filt(m.inv, s.f), s.so); T('玉匣 ' + m.inv.length + '／' + CAP + (s.f ? '・顯示 ' + list.length : ''), x + 12, y + 48, 11, C.sub);
    U.button(x + lw - 92, y + 38, 82, 22, '排序：' + SO[s.so], () => { s.so = (s.so + 1) % 3; });
    if (!list.length) T(m.inv.length ? '這個分類沒有勾玉' : '玉匣是空的（撿到的未淨化勾玉，交給砂狐鑑定）', x + lw / 2, y + 100, 11, C.dim, 'center');
    grid('mgL', x, y + 64, lw, h - 70, list, g => g === s.sel, g => { s.sel = s.sel === g ? null : g; s.sk = null; M.scroll.mgD = 0; });
    const dh = Math.round(s.sel ? Math.max(180, Math.min(h * 0.62, 270 * fs())) : Math.max(150, Math.min(h * 0.5, 230 * fs()))); detail(rx, y, rw, dh); board(rx, y + dh + 8, rw, h - dh - 8); }

  /* 精煉 */
  function refineTab(x, y, w, h) { const s = S(), m = data(), lw = Math.round(Math.max(240, Math.min(w * 0.42, 430))), rx = x + lw + 8, rw = w - lw - 8;
    U.box(x, y, lw, h); U.button(x + 10, y + 8, 120, 26, s.inc ? '含身上的 ✓' : '只看玉匣', () => { s.inc = s.inc ? 0 : 1; M.scroll.mgR = 0; }, s.inc ? 'main' : '');
    const eqG = []; heroItems().forEach(it => (it.sock || []).forEach(g => g && eqG.push(g))); if (PY) pIds().forEach(id => pGems(id).forEach(g => g && eqG.push(g)));
    const list = (s.inc ? sorted(eqG, 0) : []).concat(sorted(m.inv, s.so)); T('身上 ' + eqG.length + '・玉匣 ' + m.inv.length, x + lw - 12, y + 21, 10, C.sub, 'right');
    grid('mgR', x, y + 40, lw, h - 46, list, g => g === s.sel, g => { s.sel = g; s.src = null; M.scroll.mgO = 0; });
    U.box(rx, y, rw, h); const g = s.sel && locate(s.sel) ? s.sel : null;
    { const L = ['whet', 'marrow', 'fuse', 'wash', 'guard', 'incense', 'seal'].filter(k => have(k)).map(k => ITEMS[k][0] + ' ' + have(k)); TF(L.length ? '道具：' + L.join('・') : '還沒有精煉道具（到「製作」做）', rx + 14, y + 16, rw - 28, 10, C.sub); }
    if (!g) { T('從左邊選一顆勾玉', rx + rw / 2, y + h / 2 - 8 * fs(), 13, C.dim, 'center'); T('身上的也可以直接精煉', rx + rw / 2, y + h / 2 + 12 * fs(), 11, C.dim, 'center'); return; }
    header(rx + 12, y + 28, rw - 24, g); const t0 = y + 28 + HDH() + 4, ch = h - (t0 - y) - 6, RH = Math.round(66 * fs()), ids = Object.keys(OPS);
    const srcs = m.inv.filter(x => x.m && x !== g); if (s.src && !srcs.includes(s.src)) s.src = null;
    const off = SA('mgO', rx, t0, rw, ch, ids.length * RH + 10); U.clip(rx, t0, rw - 8, ch);
    ids.forEach((id, i) => { const o = OPS[id], yy = t0 + 4 + i * RH + off; if (yy > t0 + ch || yy + RH < t0) return; const ok = o.ok(g), c = o.c(g), bw = Math.min(110, rw * 0.26);
      ctx.fillStyle = 'rgba(255,255,255,.04)'; G.rr(rx + 8, yy, rw - 20, RH - 6, 6); ctx.fill();
      T(o.n, rx + 18, yy + 14 * fs(), 13, ok ? GOLD : C.dim, 'left', G.FONT_S, 900); if (o.rate) TF('成功率 ' + Math.round(o.rate(g) * 100) + '%' + ((g.lv || 0) >= 3 ? '・失敗掉 1 級（有護玉符不掉）' : ''), rx + 70, yy + 14 * fs(), rw - bw - 100, 10, C.sub, 'left', 600);
      TF(o.d(g), rx + 18, yy + 32 * fs(), rw - bw - 44, 11, C.ink, 'left', 600); TF(opCost(c), rx + 18, yy + 49 * fs(), rw - bw - 44, 10, C.dim, 'left', 500);
      if (id === 'seal' && srcs.length) U.button(rx + rw - bw - 22 - 70, yy + (RH - 6 - 26) / 2, 64, 26, '換來源', () => { const k = srcs.indexOf(s.src); s.src = srcs[(k + 1) % srcs.length]; });
      U.button(rx + rw - bw - 18, yy + (RH - 6 - 32) / 2, bw, 32, o.n, ok ? () => runOp(id, g) : null, ok ? 'main' : 'off'); });
    ctx.restore(); }

  /* r3.608.0：刻印 */
  function engraveTab(x, y, w, h) { const s = S(), m = data(), d = rd(), lw = Math.round(Math.max(240, Math.min(w * 0.42, 430))), rx = x + lw + 8, rw = w - lw - 8;
    U.box(x, y, lw, h); U.button(x + 10, y + 8, 120, 26, s.inc ? '含身上的 ✓' : '只看玉匣', () => { s.inc = s.inc ? 0 : 1; M.scroll.mgE = 0; }, s.inc ? 'main' : '');
    const eqG = []; heroItems().forEach(it => (it.sock || []).forEach(g => g && eqG.push(g))); if (PY) pIds().forEach(id => pGems(id).forEach(g => g && eqG.push(g)));
    const list = (s.inc ? sorted(eqG, 0) : []).concat(sorted(m.inv, s.so)); T('身上 ' + eqG.length + '・玉匣 ' + m.inv.length, x + lw - 12, y + 21, 10, C.sub, 'right');
    grid('mgE', x, y + 40, lw, h - 46, list, g => g === s.sel, g => { s.sel = g; s.pe = null; });
    U.box(rx, y, rw, h); const g = s.sel && locate(s.sel) ? s.sel : null;
    TF('玉屑 ' + m.dust + '・妖玉 ' + (d.yg || 0) + '・錢 ' + d.gold, rx + 14, y + 16, rw - 28, 10, C.sub);
    if (!g) { T('從左邊選一顆勾玉', rx + rw / 2, y + h / 2 - 8 * fs(), 13, C.dim, 'center'); T('身上的也可以直接刻印', rx + rw / 2, y + h / 2 + 12 * fs(), 11, C.dim, 'center'); return; }
    header(rx + 12, y + 28, rw - 24, g); let yy = y + 28 + HDH() + 8; const bw = Math.min(110, rw * 0.26), f = fs();
    if (noSeal(g)) { TF('福系勾玉不能刻印（福系沒有屬性印）。', rx + 18, yy + 14, rw - 36, 12, C.dim, 'left', 600); return; }
    T('目前：' + (g.el ? K[g.el][1] + '印' : '無印'), rx + 18, yy + 8, 12, GOLD, 'left', G.FONT_S, 900); yy += 20;
    [['rnd', Math.round(66 * f)], ['pick', Math.round(104 * f)]].forEach(([id, RH]) => { const o = ENG[id], c = o.c(), canPay = Object.keys(c).every(k => k === 'g' ? d.gold >= c.g : hv(k) >= c[k]), ok = canPay && (id === 'rnd' || (s.pe && s.pe !== g.el));
      ctx.fillStyle = 'rgba(255,255,255,.04)'; G.rr(rx + 8, yy, rw - 20, RH - 6, 6); ctx.fill();
      T(o.n, rx + 18, yy + 14 * f, 13, canPay ? GOLD : C.dim, 'left', G.FONT_S, 900); TF(o.d(g), rx + 18, yy + 32 * f, rw - bw - 44, 11, C.ink, 'left', 600);
      if (id === 'pick') { const cs = Math.round(34 * f); ELS.forEach((k, j) => { const bx = rx + 18 + j * (cs + 6), by = yy + 42 * f, dis = k === g.el, on = s.pe === k;
          ctx.fillStyle = on ? 'rgba(179,64,42,.35)' : 'rgba(255,255,255,.08)'; G.rr(bx, by, cs, cs, 6); ctx.fill(); if (on) { ctx.strokeStyle = '#d8573a'; ctx.lineWidth = 2; G.rr(bx, by, cs, cs, 6); ctx.stroke(); }
          ctx.save(); if (dis) ctx.globalAlpha = 0.3; if (!elIco(k, bx + cs / 2, by + cs / 2, cs - 6)) T(K[k][1], bx + cs / 2, by + cs / 2, 12, C.ink, 'center'); ctx.restore();
          if (!dis) U.hit(bx, by, cs, cs, () => { s.pe = s.pe === k ? null : k; }); }); }
      TF(opCost(c), rx + 18, yy + RH - 16 * f, rw - bw - 44, 10, C.dim, 'left', 500);
      U.button(rx + rw - bw - 18, yy + (RH - 6 - 32) / 2, bw, 32, '刻印', ok ? () => engrave(id, g, s.pe) : null, ok ? 'main' : 'off'); yy += RH; });
    if (yy + 20 < y + h) TF('屬性印算屬性共鳴：同屬性 2 顆傷害提升、4 顆武器帶屬性、6 顆追加攻擊。', rx + 18, yy + 10, rw - 36, 10, C.sub, 'left', 500); }

  /* 製作 */
  function craftTab(x, y, w, h) { const m = data(), d = rd(), lw = Math.round(Math.max(240, Math.min(w * 0.38, 380))), rx = x + lw + 8, rw = w - lw - 8;
    U.box(x, y, lw, h); const lt = (m._lh || 300), lo = SA('mgCL', x, y + 4, lw, h - 8, lt); U.clip(x, y + 4, lw - 8, h - 8); y += lo; const yA = y;
    T('材料', x + 14, y + 18, 13, GOLD, 'left', G.FONT_S, 900);
    const own = [['玉屑', m.dust], ['妖玉', d.yg || 0], ['錢', d.gold]].concat(Object.keys(R.MATS).map(k => [R.MATS[k].n, d.mats[k] || 0])), cw2 = (lw - 28) / 2;
    own.forEach(([n, v], i) => { const xx = x + 14 + (i % 2) * cw2, yy = y + 42 + Math.floor(i / 2) * 20 * fs(); T(n, xx, yy, 11, C.sub); T(String(v), xx + cw2 - 10, yy, 12, C.ink, 'right', G.FONT_S, 800); });
    const by0 = y + 42 + Math.ceil(own.length / 2) * 20 * fs() + 6; T('一鍵分解', x + 14, by0 + 6, 11, GOLD, 'left', G.FONT_S, 800); TF('未鎖、沒有玉銘、不含秘法', x + 14 + 48 * fs(), by0 + 6, lw - 24 - 48 * fs(), 9, C.dim);
    [[0, '凡品'], [1, '良品以下'], [2, '精品以下']].forEach(([q, t], i) => { const n = m.inv.filter(g => g.q <= q && !g.lk && !g.m && K[g.k][0] !== 'h').length;
      U.button(x + 12, by0 + 20 + i * 36, lw - 24, 30, t + '（' + n + ' 顆）', n ? () => smashQ(q) : null, n ? '' : 'off'); });
    T('分解單顆：玉匣選勾玉 › 分解', x + 14, by0 + 20 + 3 * 36 + 8, 10, C.dim); m._lh = by0 + 20 + 3 * 36 + 24 - yA; ctx.restore(); y -= lo;
    U.box(rx, y, rw, h); T('製作勾玉道具', rx + 14, y + 18, 13, GOLD, 'left', G.FONT_S, 900); const ks = Object.keys(RECIPE), RH = Math.round(60 * fs()), t0 = y + 32, ch = h - 36;
    const off = SA('mgC', rx, t0, rw, ch, ks.length * RH + 54); U.clip(rx, t0, rw - 8, ch);
    ks.forEach((k, i) => { const r = RECIPE[k], yy = t0 + 4 + i * RH + off; if (yy > t0 + ch || yy + RH < t0) return; const ok1 = rcOk(r, 1), ok5 = rcOk(r, 5), bw = Math.min(70, rw * 0.15);
      ctx.fillStyle = 'rgba(255,255,255,.04)'; G.rr(rx + 8, yy, rw - 20, RH - 6, 6); ctx.fill();
      const iw = G.ICO && G.ICO.drawC(G.ICO.item(k), rx + 14 + (RH - 12) / 2, yy + (RH - 6) / 2, RH - 12) ? RH - 6 : 0;
      T(ITEMS[k][0], rx + 18 + iw, yy + 14 * fs(), 13, C.ink, 'left', G.FONT_S, 900); const nrw = rw - 2 * bw - 50 - iw; TF('持有 ' + have(k) + (nrw > 230 ? '・' + ITEMS[k][1] : ''), rx + 90 * (nrw > 230 ? 1 : fs()) + iw, yy + 14 * fs(), rw - 2 * bw - 120 - iw, 10, C.sub);
      { const ps = rcTxt(r).split('・'), L = ['']; ctx.font = `700 ${10 * fs()}px ${G.FONT}`; for (const p0 of ps) { const t = (L[L.length - 1] ? L[L.length - 1] + '・' : '') + p0; if (L[L.length - 1] && ctx.measureText(t).width > nrw) L.push(p0); else L[L.length - 1] = t; } const two = L.length > 1; L.slice(0, 2).forEach((t, j) => TF(j === 1 && L.length > 2 ? L.slice(1).join('・') : t, rx + 18 + iw, yy + (two ? 30 + j * 13 : 36) * fs(), nrw, 10, ok1 ? C.ink : RED)); }   /* r3.827.0：窄欄時材料折兩行，不截斷 */
      U.button(rx + rw - 2 * bw - 26, yy + (RH - 6 - 30) / 2, bw, 30, '×1', ok1 ? () => make(k, 1) : null, ok1 ? 'main' : 'off');
      U.button(rx + rw - bw - 20, yy + (RH - 6 - 30) / 2, bw, 30, '×5', ok5 ? () => make(k, 5) : null, ok5 ? '' : 'off'); });
    const yy = t0 + 4 + ks.length * RH + off + 8; TF('穿玉錐 ' + have('awl') + '：隱藏頭目會掉（' + AWLRATE.map(v => Math.round(v * 100) + '%').join('／') + '，15 次保底），也能用無間之核製作；在玉匣的孔列表按「+錐」使用', rx + 16, yy, rw - 30, 10, C.sub); ctx.restore(); }

  /* 共鳴（也給角色頁用） */
  function resoTab(x, y, w, h) { const s = S(), m = data(), fL = fateL('resonance'), spk = GRP[m.spec] ? m.spec : GOF[m.spec]; U.box(x, y, w, h);
    TF('共鳴：同系勾玉（含秘法）2／4／6 顆生效；同素質可疊加但有上限（夥伴的不算）' + (fL ? '・專精 ' + (spk ? GRP[spk].n : '未選') + '（+' + 3 * fL + '%' + (fL >= 10 ? '、計數 +1' : '') + '）' : '・天命「共鳴專精」可強化一系'), x + 14, y + 16, w - 28, 11, C.sub);
    const ks = Object.keys(GRP), RH = Math.round(92 * fs()), hiK = Object.keys(AG.hi), t0 = y + 30, ch = h - 34, tot = ks.length * RH + 40 + Math.max(1, hiK.length) * 22 * fs() + 40;
    const off = SA('mgS', x, t0, w, ch, tot); U.clip(x, t0, w - 8, ch); const tw = w - 150;
    ks.forEach((k, i) => { const yy = t0 + 4 + i * RH + off; if (yy > t0 + ch || yy + RH < t0) return; const Gp = GRP[k], n = (AG.gc || {})[k] || 0, sp = spk === k, mul = sp ? 1 + 0.03 * fL : 1;
      ctx.fillStyle = n >= 2 ? 'rgba(120,80,30,.28)' : 'rgba(255,255,255,.03)'; G.rr(x + 8, yy, w - 22, RH - 6, 6); ctx.fill(); if (sp) { ctx.strokeStyle = '#ffd65a'; ctx.lineWidth = 1.4; G.rr(x + 8.5, yy + .5, w - 23, RH - 7, 6); ctx.stroke(); }
      mag(x + 30, yy + (RH - 6) / 2 - 8, 14 * fs(), Gp.c, false, !n); T(Gp.n + (Gp.el ? '玉' : '') + (sp ? '★' : ''), x + 30, yy + RH - 16, 11, n ? C.ink : C.dim, 'center', G.FONT_S, 900);
      T(n + ' 顆', x + 56, yy + 26 * fs(), 14, n >= 2 ? GOLD : C.dim, 'left', G.FONT_S, 900);
      for (let p = 0; p < 6; p++) { ctx.fillStyle = p < n ? Gp.c : 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(x + 60 + p * 9, yy + 46 * fs(), 3, 0, 6.283); ctx.fill(); }
      TF('計入：' + Gp.ks.concat(Gp.hk).map(q => K[q][1]).join('・'), x + 130, yy + 70 * fs(), tw - (fL ? 90 : 10), 10, C.dim, 'left', 500);
      Gp.fx.forEach((o, j) => { const on = n >= (j + 1) * 2; TF(['②', '④', '⑥'][j] + ' ' + fxTxt(o, mul, Gp.n), x + 130, yy + (12 + j * 19) * fs(), tw - (fL ? 90 : 10), 11, on ? GREEN : C.dim, 'left', on ? 800 : 500); });
      if (fL && !s.ro) U.button(x + w - 96, yy + (RH - 6 - 26) / 2, 76, 26, sp ? '專精中' : '設為專精', sp ? null : () => { m.spec = k; R.recalc(); dirty(); }, sp ? 'main' : ''); });
    let yy = t0 + 4 + ks.length * RH + off + 14; T('秘法（同名只取最高；每件裝備限 1 顆）', x + 14, yy, 13, GOLD, 'left', G.FONT_S, 900); yy += 24 * fs();
    if (!hiK.length) { T('身上沒有秘法勾玉', x + 20, yy, 11, C.dim); yy += 22 * fs(); }
    for (const k of hiK) { TF(K[k][1] + '：' + HI[k][2](fmt(AG.hi[k])), x + 20, yy, w - 40, 12, GREEN, 'left', 700); yy += 22 * fs(); }
    ctx.restore(); }
  /* 玉銘（也給角色頁用） */
  function insTab(x, y, w, h) { const m = data(); U.box(x, y, w, h); const own = {};
    m.inv.forEach(g => { if (g.m) own[g.m] = Math.max(own[g.m] || 0, g.t); }); heroItems().forEach(it => (it.sock || []).forEach(g => { if (g && g.m) own[g.m] = Math.max(own[g.m] || 0, g.t); }));
    TF('點一下玉銘看取得方式', x + 14, y + 16, w - 28, 11, C.dim);   /* r3.278.0：說明改成點卡片才顯示 */
    const cols = w > 720 ? 2 : 1, cw = (w - 24 - (cols - 1) * 8) / cols, RH = Math.round(50 * fs()), t0 = y + 30, ch = h - 34, rows = Math.ceil(INS.length / cols);
    const off = SA('mgI', x, t0, w, ch, rows * RH + 8); U.clip(x, t0, w - 8, ch);
    INS.forEach((q, i) => { const xx = x + 10 + (i % cols) * (cw + 8), yy = t0 + 4 + Math.floor(i / cols) * RH + off; if (yy > t0 + ch || yy + RH < t0) return; const L = AG.ins[q[0]], o = own[q[0]];
      ctx.fillStyle = L ? 'rgba(120,80,30,.3)' : 'rgba(255,255,255,.03)'; G.rr(xx, yy, cw - 6, RH - 6, 6); ctx.fill();
      if (yy >= t0 - 4) U.hit(xx, yy, cw - 6, RH - 6, () => G.UI.toast('玉銘・' + q[2] + '：擊敗' + q[1] + '時，掉落的勾玉有機會帶著它。同名只算最高的一條，可用轉銘印移到別顆。'));
      T('玉銘・' + q[2], xx + 10, yy + 14 * fs(), 13, L ? '#f3c44a' : o ? C.ink : C.dim, 'left', G.FONT_S, 900); TF(q[1], xx + cw - 16, yy + 14 * fs(), cw * 0.4, 10, C.dim, 'right');
      TF(L ? '生效 ' + TN[L] + '階：' + SN[q[3]] + ' +' + fmt(q[4] + q[5] * L) + unit(q[3]) : o ? '持有（' + TN[o] + '階）未鑲：' + SN[q[3]] + ' +' + fmt(q[4] + q[5] * o) + unit(q[3]) : '未取得・' + SN[q[3]] + ' +' + fmt(q[4] + q[5]) + unit(q[3]) + ' 起',
        xx + 10, yy + 32 * fs(), cw - 26, 11, L ? GREEN : o ? C.sub : C.dim, 'left', 600); });
    ctx.restore(); }
  /* 夥伴 */
  function partyTab(x, y, w, h) { const s = S(), ids = pIds(), lw = Math.round(Math.max(150, Math.min(w * 0.22, 220))); U.box(x, y, lw, h);
    if (!ids.length) { T('還沒有夥伴', x + lw / 2, y + 40, 12, C.dim, 'center'); return; } if (!ids.includes(s.pt)) { s.pt = ids[0]; s.ps = null; }
    const RH = Math.round(44 * fs()), off = SA('mgP', x, y + 6, lw, h - 12, ids.length * RH + 4); U.clip(x, y + 6, lw - 8, h - 12);
    ids.forEach((id, i) => { const yy = y + 8 + i * RH + off, on = id === s.pt; if (yy > y + h || yy + RH < y) return; ctx.fillStyle = on ? 'rgba(120,80,30,.5)' : 'rgba(255,255,255,.04)'; G.rr(x + 6, yy, lw - 18, RH - 4, 6); ctx.fill();
      T(PY.DEF[id].name, x + 14, yy + RH * 0.34, 13, C.ink, 'left', G.FONT_S, 900); const n = pGems(id).slice(0, pSlots(id)).filter(Boolean).length; T('Lv ' + PY.data(id).lv + '・勾玉 ' + n + '／' + pSlots(id), x + 14, yy + RH * 0.7, 10, C.sub);
      U.hit(x + 6, Math.max(yy, y + 6), lw - 18, RH - 4, () => { s.pt = id; s.ps = null; }); }); ctx.restore();
    const id = s.pt, rx = x + lw + 8, rw = w - lw - 8, L = pGems(id), ns = pSlots(id), P = pStats(id); U.box(rx, y, rw, h);
    T(PY.DEF[id].name + ' 的勾玉孔', rx + 14, y + 18, 14, GOLD, 'left', G.FONT_S, 900); TF('只能鑲：剛、堅、命、銳、烈', rx + rw - 14, y + 18, rw * 0.5, 10, C.sub, 'right');
    const cs = Math.round(Math.min(48 * fs(), (rw - 70) / 4)), sw = rw - 30 - 4 * (cs + 10), side = sw >= 200; for (let i = 0; i < 4; i++) { const cx = rx + 16 + i * (cs + 10), cy = y + 34, g = L[i], open = i < ns, on = s.ps === i;
      if (!open) { ctx.fillStyle = 'rgba(0,0,0,.35)'; G.rr(cx, cy, cs, cs, 8); ctx.fill(); T('Lv' + (i === 2 ? 30 : 60), cx + cs / 2, cy + cs / 2, 11, C.dim, 'center', G.FONT_S, 900); continue; }
      icon(cx, cy, cs, g, on, !g && s.ps === null); U.hit(cx, cy, cs, cs, () => { s.ps = s.ps === i ? null : i; }); }
    const pgc = {}; for (const k in P.cnt) if (GOF[k]) pgc[GOF[k]] = (pgc[GOF[k]] || 0) + P.cnt[k]; const cntTxt = Object.keys(pgc).filter(gk => pgc[gk] >= 3).map(gk => GRP[gk].n + '×' + pgc[gk] + '：' + fxTxt(GRP[gk].fx[0], 1, GRP[gk].n));
    const sx = side ? rx + 16 + 4 * (cs + 10) + 6 : rx + 16, sy = side ? y + 44 : y + 34 + cs + 16, tw = rw - (sx - rx) - 14, LH = 18 * fs();
    TF('小共鳴（同系 3 顆）：' + (cntTxt.length ? cntTxt.join('；') : '目前沒有'), sx, sy, tw, 11, cntTxt.length ? GREEN : C.sub, 'left', 700);
    const st = Object.keys(P.st).filter(k => ['atkP', 'defP', 'hpP', 'crit', 'critD', 'el', 'res'].includes(k)).map(k => SN[k] + ' +' + fmt(P.st[k]) + unit(k)).join('・');
    TF('合計：' + (st || '無'), sx, sy + LH, tw, 10, C.sub, 'left', 600);
    const t0 = side ? y + 34 + cs + 16 : sy + 2 * LH + 6, sel = s.ps !== null && s.ps < ns ? L[s.ps] : null;
    if (s.ps === null) { T('點上面一個孔，再從下面選勾玉', rx + 16, t0 + 8, 12, C.sub); return; }
    if (sel) { TF('第 ' + (s.ps + 1) + ' 孔：' + gName(sel) + '　' + gMain(sel), rx + 16, t0 + 8, rw - 160, 12, C.ink, 'left', 700); U.button(rx + rw - 136, t0 - 6, 120, 28, '拆下（錢 ' + unCost(sel) + '）', () => sockOut({ w: 'pt', id, i: s.ps }), 'main'); }
    else T('第 ' + (s.ps + 1) + ' 孔：空的 — 點下面的勾玉鑲進去', rx + 16, t0 + 8, 12, '#ffd65a', 'left', G.FONT, 700);
    const list = sorted(data().inv.filter(g => PALLOW.includes(g.k)), 0);
    if (!list.length) T('玉匣沒有夥伴可用的勾玉', rx + rw / 2, t0 + 50, 11, C.dim, 'center');
    grid('mgPG', rx, t0 + 24, rw, h - (t0 + 24 - y) - 6, list, () => false, g => { pIn(id, s.ps, g); }); }
  /* 未解封 */
  function lockedPage(x, y, w, h) { const m = data(); U.box(x, y, w, h); const cy0 = y + h * 0.42; if (!(G.ICO && G.ICO.drawC('gem_unpurified', x + w / 2, cy0, 104 * fs()))) mag(x + w / 2, cy0, 40 * fs(), '#5a5560', false, true);   /* r3.274.2：圖和字一起往下，置中偏下 */
    T('未開啟', x + w / 2, cy0 + 70 * fs(), 18, GOLD, 'center', G.FONT_S, 900); }   /* r3.273.1：只寫未開啟（說明拿掉） */
  /* 頁面 */
  /* ---------- r3.606.0：鑲嵌頁（橫向三欄）：① 選裝備 → ② 選孔 → ③ 選勾玉；上方派系／屬性共鳴印章 ---------- */
  const FAC = ['pogun', 'teppeki', 'shippu', 'ketsu', 'fuku'], FGL = { pogun: '軍', teppeki: '壁', shippu: '風', ketsu: '血', fuku: '福' };
  const ELC2 = { fire: '#e0532d', wind: '#3f9a6e', thunder: '#7b5fd8', water: '#2f7fd0', ice: '#7cc3e6' };
  const facG = g => GOF[g.k] && !GRP[GOF[g.k]].el ? GOF[g.k] : null;
  function elIco(el, cx, cy, sz) { if (!G.ICO) return false; if (el === 'water') { ctx.save(); ctx.filter = 'hue-rotate(25deg) saturate(1.6) brightness(.85)'; const r = G.ICO.drawC('ico_el_ice', cx, cy, sz); ctx.restore(); return r; } return G.ICO.drawC('ico_el_' + el, cx, cy, sz); }
  function mtTargets() { const d = rd(); return R.SLOT.map(sl => ({ k: 'eq', sl, it: d.eq[sl] })).filter(o => o.it).concat(pIds().map(id => ({ k: 'pt', id }))); }
  function mtSocks(tg) { if (tg.k === 'eq') { const it = tg.it, n = (it.sock || []).length, hol = F.holes(it), L = []; for (let i = 0; i < Math.max(n, hol); i++) L.push(i < n ? { st: 'open', g: it.sock[i] } : { st: 'drill' }); if (Math.max(n, hol) < 6) L.push({ st: 'awl' }); return L; }
    const P = pGems(tg.id), ns = pSlots(tg.id); return [0, 1, 2, 3].map(i => i < ns ? { st: 'open', g: P[i] } : { st: 'plv', lv: i === 2 ? 30 : 60 }); }
  /* r3.644.0：和紙介面會把顏色自動深淺反轉；鑲嵌頁的卡片底色改直接給和紙色（原本淺色底被反成灰黑，看起來像不能用、選到的反而最暗） */
  const rawFill = c => { const V = G.UIV2; if (V && V.on) { V.raw++; try { ctx.fillStyle = c; } finally { V.raw--; } } else ctx.fillStyle = c; }, rawStroke = c => { const V = G.UIV2; if (V && V.on) { V.raw++; try { ctx.strokeStyle = c; } finally { V.raw--; } } else ctx.strokeStyle = c; };
  const PAPER = { card: 'rgba(255,251,242,.92)', sel: 'rgba(253,231,214,1)', off: 'rgba(120,98,70,.10)', line: 'rgba(160,130,90,.55)', red: '#b3402a' };
  function mountTab(x, y, w, h) { const s = S(), m = data(), f = fs(), TG = mtTargets(); if (!TG.length) { U.box(x, y, w, h); T('還沒有裝備', x + w / 2, y + h / 2, 13, C.dim, 'center'); return; }
    if (!(s.mt < TG.length)) s.mt = 0; const tg = TG[s.mt], SK = mtSocks(tg); if (!(s.ms < SK.length) || SK[s.ms].st !== 'open') { const j = SK.findIndex(q => q.st === 'open'); s.ms = Math.max(0, j); }
    const cur = SK[s.ms] && SK[s.ms].st === 'open' ? SK[s.ms].g : null, hero = tg.k === 'eq', pg = s.mpg && m.inv.includes(s.mpg) ? s.mpg : (s.mpg = null);
    /* 共鳴預覽：換掉這孔的玉 */
    const gc = AG.gc || {}, dl = {}; if (hero && pg) { const add = (g, v) => { if (!g) return; const fk = facG(g); if (fk) dl[fk] = (dl[fk] || 0) + v; if (g.el) dl[g.el] = (dl[g.el] || 0) + v; }; add(cur, -1); add(pg, 1); }
    /* ---- 共鳴印章列 ---- */
    const RH = Math.round(60 * f); U.box(x, y, w, RH); const keys = FAC.concat(ELS), cw = (w - 70) / keys.length;
    T('派系', x + 14, y + RH * 0.36, 10, GOLD, 'left', G.FONT_S, 900); T('屬性', x + 14, y + RH * 0.72, 10, GOLD, 'left', G.FONT_S, 900);
    keys.forEach((k, i) => { const cx = x + 52 + i * cw + (i >= 5 ? 10 : 0), cy = y + RH / 2, r = Math.min(RH * 0.34, cw * 0.22), n = gc[k] || 0, n2 = n + (dl[k] || 0), on = s.rp === k;
      if (on) { ctx.fillStyle = 'rgba(227,194,122,.18)'; G.rr(cx - 6, y + 5, cw - 6, RH - 10, 8); ctx.fill(); }
      ctx.save(); if (!n && !n2) ctx.globalAlpha = 0.5; const ccx = cx + r + 2;
      if (i < 5) { const gr = ctx.createRadialGradient(ccx - r * 0.3, cy - r * 0.3, r * 0.1, ccx, cy, r); gr.addColorStop(0, '#fff6'); gr.addColorStop(0.35, GRP[k].c); gr.addColorStop(1, shade(GRP[k].c, 0.5)); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(ccx, cy, r, 0, 6.283); ctx.fill(); T(FGL[k], ccx, cy + 1, 14, '#fff', 'center', G.FONT_S, 900); }
      else { ctx.fillStyle = '#2a1c12'; ctx.beginPath(); ctx.arc(ccx, cy, r, 0, 6.283); ctx.fill(); ctx.save(); ctx.beginPath(); ctx.arc(ccx, cy, r - 1, 0, 6.283); ctx.clip(); if (!elIco(k, ccx, cy, r * 2)) T(K[k][1], ccx, cy + 1, 14, '#fff', 'center', G.FONT_S, 900); ctx.restore(); }
      ctx.strokeStyle = '#e2c07e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ccx, cy, r, 0, 6.283); ctx.stroke(); ctx.restore();
      const tx = ccx + r + 8; T(String(n), tx, cy - r * 0.35, 14, C.ink, 'left', G.FONT_S, 900); if (n2 > n) T('+' + (n2 - n), tx + 14 * f, cy - r * 0.35, 10, '#5fbf4c', 'left', G.FONT_S, 900);
      [2, 4, 6].forEach((v, j) => { const bx = tx + j * 11 * f + 4, by = cy + r * 0.45; ctx.fillStyle = n >= v ? '#e8b856' : n2 >= v ? 'rgba(95,191,76,' + (0.55 + 0.45 * Math.sin(G.t / 5)) + ')' : 'rgba(80,60,40,.45)'; ctx.beginPath(); ctx.arc(bx, by, 3.6 * f, 0, 6.283); ctx.fill(); });
      U.hit(cx - 6, y + 4, cw - 6, RH - 8, () => { s.rp = s.rp === k ? null : k; }); });
    /* ---- 三欄 ---- */
    const ty = y + RH + 8, th = h - RH - 8, lw = Math.round(Math.max(150, Math.min(w * 0.19, 210))), pw = Math.round(Math.max(250, Math.min(w * 0.33, 400))), mx = x + lw + 8, mw = w - lw - pw - 16, px = mx + mw + 8;
    /* ① 裝備 */
    U.box(x, ty, lw, th); T('① 裝備', x + 12, ty + 16, 12, GOLD, 'left', G.FONT_S, 900); const eh = Math.round(46 * f), ey0 = ty + 30, eoff = SA('mtE', x, ey0, lw, th - 34, TG.length * (eh + 5) + 18); U.clip(x, ey0, lw - 8, th - 34);
    let lastK = ''; let yy = ey0 + eoff; TG.forEach((o, q) => { if (o.k !== lastK && o.k === 'pt') { T('夥伴（不算主角共鳴）', x + 12, yy + 8, 9, C.dim); yy += 16; } lastK = o.k; const sel = q === s.mt;
      rawFill(sel ? PAPER.sel : PAPER.card); G.rr(x + 6, yy, lw - 20, eh, 7); ctx.fill(); if (sel) { rawStroke(PAPER.red); ctx.lineWidth = 1.6; G.rr(x + 6.5, yy + .5, lw - 21, eh - 1, 7); ctx.stroke(); rawFill(PAPER.red); ctx.fillRect(x + 6, yy + 4, 3, eh - 8); }
      if (o.k === 'eq') { U.tile(x + 12, yy + 4, eh - 8, o.it, false); TF(R.name(o.it), x + 12 + eh, yy + eh * 0.34, lw - eh - 30, 11, R.QUAL[o.it.q].c, 'left', 800); }
      else { ctx.fillStyle = '#3a2a1b'; G.rr(x + 12, yy + 4, eh - 8, eh - 8, 6); ctx.fill(); T(PY.DEF[o.id].name.slice(0, 1), x + 12 + (eh - 8) / 2, yy + eh / 2, 14, '#f0dcb2', 'center', G.FONT_S, 900); TF(PY.DEF[o.id].name, x + 12 + eh, yy + eh * 0.34, lw - eh - 30, 11, C.ink, 'left', 800); }
      mtSocks(o).forEach((q2, j) => { const dx = x + 12 + eh + j * 11 * f + 4, dy = yy + eh * 0.72, rr = 4 * f; ctx.beginPath(); ctx.arc(dx, dy, rr, 0, 6.283); if (q2.st === 'open' && q2.g) { ctx.fillStyle = q2.g.el ? ELC2[q2.g.el] : '#fff'; ctx.fill(); const fk = facG(q2.g); ctx.strokeStyle = fk ? GRP[fk].c : '#9b8869'; ctx.lineWidth = 2; ctx.stroke(); } else { ctx.setLineDash(q2.st === 'open' ? [] : [2, 2]); ctx.strokeStyle = 'rgba(155,136,105,' + (q2.st === 'open' ? 0.9 : 0.5) + ')'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.setLineDash([]); } });
      U.hit(x + 6, Math.max(yy, ey0), lw - 20, eh, () => { s.mt = q; s.ms = 0; s.mpg = null; s.rp = null; }); yy += eh + 5; }); ctx.restore();
    /* ② 孔 */
    U.box(mx, ty, mw, th); const nm = hero ? R.name(tg.it) : PY.DEF[tg.id].name; TF('② ' + nm + ' 的孔', mx + 12, ty + 16, mw * 0.6, 12, GOLD, 'left', 900, G.FONT_S);
    T('穿玉錐 ' + (m.it.awl || 0), mx + mw - 12, ty + 16, 10, C.sub, 'right');
    const rows = th > 330 * f ? 2 : 1, cols = Math.max(3, Math.ceil(SK.length / rows)), gap = 8, cwS = (mw - 24 - gap * (cols - 1)) / cols, chS = Math.min(cwS * 1.25, (th - 80) / rows - gap), sy0 = ty + 30, soff = SA('mtS', mx, sy0, mw, th - 76, Math.ceil(SK.length / cols) * (chS + gap)); U.clip(mx, sy0, mw - 8, th - 76);
    SK.forEach((q2, i) => { const cx = mx + 12 + (i % cols) * (cwS + gap), cy = sy0 + Math.floor(i / cols) * (chS + gap) + soff, sel = i === s.ms && q2.st === 'open';
      rawFill(q2.st === 'open' ? (sel ? PAPER.sel : PAPER.card) : PAPER.off); G.rr(cx, cy, cwS, chS, 9); ctx.fill(); rawStroke(sel ? PAPER.red : PAPER.line); ctx.lineWidth = sel ? 2.4 : 1.2; if (q2.st !== 'open') ctx.setLineDash([4, 3]); G.rr(cx + .5, cy + .5, cwS - 1, chS - 1, 9); ctx.stroke(); ctx.setLineDash([]);
      const g = q2.g, ic = Math.min(chS * 0.46, cwS * 0.5);
      if (q2.st === 'open' && g) { if (!(G.ICO && G.ICO.drawC(G.ICO.gem(g.k), cx + cwS / 2, cy + chS * 0.38, ic))) mag(cx + cwS / 2, cy + chS * 0.38, ic * 0.4, K[g.k][2], K[g.k][0] === 'h');
        const fk = facG(g); if (fk) { ctx.fillStyle = GRP[fk].c; G.rr(cx + 6, cy + 6, 34 * f, 15 * f, 7); ctx.fill(); T(GRP[fk].n, cx + 6 + 17 * f, cy + 6 + 7.5 * f, 9, '#fff', 'center', G.FONT_S, 900); }
        if (g.el) elIco(g.el, cx + cwS - 6 - 11 * f, cy + 6 + 11 * f, 22 * f);
        TF(gName(g), cx + cwS / 2, cy + chS * 0.74, cwS - 10, 10, R.QUAL[g.q].c, 'center', 800); TF(TN[g.t] + '階・' + R.QUAL[g.q].n, cx + cwS / 2, cy + chS * 0.88, cwS - 10, 9, C.sub, 'center'); }
      else if (q2.st === 'open') { ctx.setLineDash([4, 3]); ctx.strokeStyle = 'rgba(180,150,110,.8)'; ctx.beginPath(); ctx.arc(cx + cwS / 2, cy + chS * 0.4, ic * 0.42, 0, 6.283); ctx.stroke(); ctx.setLineDash([]); T('＋', cx + cwS / 2, cy + chS * 0.4, 16, C.sub, 'center', G.FONT_S, 900); T('空孔', cx + cwS / 2, cy + chS * 0.78, 10, C.sub, 'center'); }
      else { G.ICO && G.ICO.drawC('item_awl_gem', cx + cwS / 2, cy + chS * 0.4, ic * 0.7); T(q2.st === 'drill' ? '開孔' : q2.st === 'awl' ? (m.it.awl > 0 ? '用穿玉錐多開一孔' : '穿玉錐可多開一孔') : '夥伴 Lv' + q2.lv + ' 開放', cx + cwS / 2, cy + chS * 0.78, 9, C.dim, 'center'); }
      U.hit(cx, Math.max(cy, sy0), cwS, chS, () => { if (q2.st === 'open') { s.ms = i; s.mpg = null; } else if (q2.st === 'drill') F.drill(tg.it); else if (q2.st === 'awl' && m.it.awl > 0) useAwl(tg.it); }); });
    ctx.restore();
    const iy = ty + th - 40; rawFill(PAPER.card); G.rr(mx + 10, iy, mw - 20, 30, 6); ctx.fill();
    TF(pg ? '換上 ' + gName(pg) + '：' + gMain(pg) + ((pg.a || []).length ? '・' + pg.a.map(a => SN[a[0]] + ' +' + fmt(affV(pg, a)) + unit(a[0])).join('・') : '') + (cur ? '（替換要 ' + unCost(cur) + ' 錢）' : '') : cur ? '這個孔：' + gName(cur) + '　' + gMain(cur) + ((cur.a || []).length ? '・' + cur.a.map(a => SN[a[0]] + ' +' + fmt(affV(cur, a)) + unit(a[0])).join('・') : '') : '這個孔是空的，從右邊挑一顆', mx + 18, iy + 15, mw - 36, 10, C.ink);
    /* ③ 勾玉 */
    U.box(px, ty, pw, th); T('③ 勾玉', px + 12, ty + 16, 12, GOLD, 'left', G.FONT_S, 900); T('玉匣 ' + m.inv.length + '／' + CAP, px + pw - 12, ty + 16, 10, C.sub, 'right');
    /* r3.644.0：派系／屬性篩選改成兩個下拉選單（原本 13 顆小圓鈕擠一排） */
    const fy = ty + 28, fy2 = fy, ddw = (pw - 26) / 2, ok0 = g => hero || PALLOW.includes(g.k);
    const fOpt = ['all'].concat(FAC).map(k => ({ k, n: k === 'all' ? '全部派系' : GRP[k].n, c: m.inv.filter(g => ok0(g) && (k === 'all' || facG(g) === k)).length }));
    const eOpt = ['all'].concat(ELS, ['none']).map(k => ({ k, n: k === 'all' ? '全部屬性' : k === 'none' ? '無屬性' : K[k][1], c: m.inv.filter(g => ok0(g) && (k === 'all' || (k === 'none' ? !g.el : g.el === k))).length }));
    const ddBtn = (bx, key, opts, cur0) => { const o = opts.find(q => q.k === cur0) || opts[0], op = s.mdd === key; rawFill(op ? PAPER.sel : PAPER.card); G.rr(bx, fy, ddw, 24, 7); ctx.fill(); rawStroke(op ? PAPER.red : PAPER.line); ctx.lineWidth = 1.2; G.rr(bx + .5, fy + .5, ddw - 1, 23, 7); ctx.stroke();
      let tx = bx + 8; if (ELS.includes(o.k) && elIco(o.k, bx + 16, fy + 12, 18)) tx = bx + 28; else if (FAC.includes(o.k)) { ctx.fillStyle = GRP[o.k].c; ctx.beginPath(); ctx.arc(bx + 16, fy + 12, 8, 0, 6.283); ctx.fill(); T(FGL[o.k], bx + 16, fy + 13, 9, '#fff', 'center', G.FONT_S, 900); tx = bx + 28; }
      TF(o.n, tx, fy + 12, ddw - (tx - bx) - 22, 10, C.ink, 'left', 800); T('▼', bx + ddw - 10, fy + 12, 9, C.sub, 'center'); U.hit(bx, fy, ddw, 24, () => { s.mdd = op ? null : key; }); };
    ddBtn(px + 10, 'f', fOpt, s.mf || 'all'); ddBtn(px + 16 + ddw, 'e', eOpt, s.me || 'all');
    const mf = s.mf || 'all', me = s.me || 'all', L = sorted(m.inv.filter(g => (hero || PALLOW.includes(g.k)) && (mf === 'all' || facG(g) === mf) && (me === 'all' || (me === 'none' ? !g.el : g.el === me))), 0);
    const ly0 = fy2 + 30, lh = th - (ly0 - ty) - 48, rh = Math.round(44 * f), loff = SA('mtG', px, ly0, pw, lh, L.length * (rh + 4)); U.clip(px, ly0, pw - 8, lh);
    if (!L.length) T(m.inv.length ? '沒有符合的勾玉' : '玉匣是空的', px + pw / 2, ly0 + 30, 11, C.dim, 'center');
    L.forEach((g, j) => { const yy2 = ly0 + j * (rh + 4) + loff; if (yy2 > ly0 + lh || yy2 + rh < ly0) return; const on = g === pg;
      rawFill(on ? PAPER.sel : PAPER.card); G.rr(px + 8, yy2, pw - 24, rh, 7); ctx.fill(); if (on) { rawStroke(PAPER.red); ctx.lineWidth = 1.6; G.rr(px + 8.5, yy2 + .5, pw - 25, rh - 1, 7); ctx.stroke(); }
      if (!(G.ICO && G.ICO.drawC(G.ICO.gem(g.k), px + 10 + rh / 2, yy2 + rh / 2, rh - 6))) mag(px + 10 + rh / 2, yy2 + rh / 2, rh * 0.3, K[g.k][2], K[g.k][0] === 'h');
      TF(gName(g), px + 14 + rh, yy2 + rh * 0.3, pw - rh - 90, 10, R.QUAL[g.q].c, 'left', 800); TF(TN[g.t] + '階・' + gMain(g).split('・')[0], px + 14 + rh, yy2 + rh * 0.7, pw - rh - 90, 9, C.sub);
      if (g.el) elIco(g.el, px + pw - 30, yy2 + rh * 0.3, 18 * f);
      if (hero) { const fk = facG(g), t2 = [fk && (!cur || facG(cur) !== fk) ? GRP[fk].n + '+1' : '', g.el && (!cur || cur.el !== g.el) ? K[g.el][1] + '+1' : ''].filter(Boolean).join(' '); if (t2) T(t2, px + pw - 20, yy2 + rh * 0.74, 9, '#3f7d3a', 'right', G.FONT_S, 900); }
      U.hit(px + 8, Math.max(yy2, ly0), pw - 24, rh, () => { s.mpg = on ? null : g; }); }); ctx.restore();
    const bw = (pw - 22) / 2, by = ty + th - 42;
    U.button(px + 8, by, bw, 34, cur ? '卸下（' + unCost(cur) + ' 錢）' : '卸下', cur ? () => { sockOut(hero ? { w: 'eq', it: tg.it, i: s.ms } : { w: 'pt', id: tg.id, i: s.ms }); s.mpg = null; } : null, cur ? '' : 'off');
    U.button(px + 14 + bw, by, bw, 34, '鑲入', pg ? () => { const ok = hero ? sockIn(tg.it, s.ms, pg) : pIn(tg.id, s.ms, pg); if (ok) { s.mpg = null; const SK2 = mtSocks(tg), nx = SK2.findIndex(q => q.st === 'open' && !q.g); if (nx >= 0) s.ms = nx; } } : null, pg ? 'main' : 'off');
    /* 共鳴說明卡 */
    if (s.rp && GRP[s.rp]) { const k = s.rp, gp = GRP[k], n = gc[k] || 0, n2 = n + (dl[k] || 0), cw2 = Math.min(480, w * 0.58), chh = 128 * f, cx2 = Math.min(x + w - cw2 - 8, x + 40 + keys.indexOf(k) * cw), cy3 = y + RH + 4;
      U.box(cx2, cy3, cw2, chh); T(gp.n + (gp.el ? '屬性' : '派系') + '共鳴　身上 ' + n + ' 顆', cx2 + 12, cy3 + 16, 12, GOLD, 'left', G.FONT_S, 900);
      gp.fx.forEach((o, i) => { const v = (i + 1) * 2, yy3 = cy3 + 38 * f + i * 26 * f, got = n >= v, nx = !got && n2 >= v; T(v + ' 顆', cx2 + 14, yy3, 10, got ? GOLD : nx ? '#3f7d3a' : C.dim, 'left', G.FONT_S, 900); TF(fxTxt(o, 1, gp.n) + (nx ? '（鑲入後生效）' : ''), cx2 + 56, yy3, cw2 - 66, 10, got ? C.ink : nx ? '#3f7d3a' : C.dim); });
      U.hit(cx2, cy3, cw2, chh, () => { s.rp = null; }); }
    /* 下拉選單展開（畫在最上層；點外面收起） */
    if (s.mdd === 'f' || s.mdd === 'e') { const isF = s.mdd === 'f', opts = isF ? fOpt : eOpt, bx = isF ? px + 10 : px + 16 + ddw, avail = G.LH - 8 - (fy + 26), oh = Math.max(22, Math.min(28 * f, (Math.max(avail, G.LH * 0.6) - 8) / opts.length)), lh2 = opts.length * oh + 8, ly = Math.max(8, Math.min(fy + 26, G.LH - 8 - lh2));   /* 放不下就縮列高、往上移，整個清單都在畫面內 */
      U.hit(x, y, w, h, () => { s.mdd = null; });
      rawFill('rgba(60,40,20,.22)'); G.rr(bx + 2, ly + 3, ddw, lh2, 8); ctx.fill(); rawFill('rgba(255,251,242,1)'); G.rr(bx, ly, ddw, lh2, 8); ctx.fill(); rawStroke(PAPER.line); ctx.lineWidth = 1.2; G.rr(bx + .5, ly + .5, ddw - 1, lh2 - 1, 8); ctx.stroke();
      opts.forEach((o, i) => { const oy = ly + 4 + i * oh, on = (isF ? (s.mf || 'all') : (s.me || 'all')) === o.k; if (on) { rawFill(PAPER.sel); G.rr(bx + 4, oy, ddw - 8, oh - 2, 6); ctx.fill(); }
        let tx = bx + 12; if (ELS.includes(o.k) && elIco(o.k, bx + 22, oy + oh / 2, 20)) tx = bx + 36; else if (FAC.includes(o.k)) { ctx.fillStyle = GRP[o.k].c; ctx.beginPath(); ctx.arc(bx + 22, oy + oh / 2, 9, 0, 6.283); ctx.fill(); T(FGL[o.k], bx + 22, oy + oh / 2 + 1, 10, '#fff', 'center', G.FONT_S, 900); tx = bx + 36; }
        T(o.n, tx, oy + oh / 2, 11, o.c ? C.ink : C.dim, 'left', G.FONT_S, 800); T(o.c + ' 顆', bx + ddw - 12, oy + oh / 2, 10, o.c ? C.sub : C.dim, 'right');
        U.hit(bx, oy, ddw, oh, () => { if (isF) s.mf = o.k; else s.me = o.k; s.mdd = null; M.scroll.mtG = 0; }); }); } }
  const TABS = ['鑲嵌', '玉匣', '共鳴', '玉銘'], PAGES = [mountTab, boxTab, resoTab, insTab];   /* r3.606.0：新鑲嵌頁放第一；夥伴也在鑲嵌頁裡選 */   /* r3.286.0：精煉、製作、分解搬到砂狐（珍品屋）；選單只留鑲嵌與查看 */
  M.PAGE['勾玉'] = function (x, y, w, h) { data(); const s = S(); s.ro = 0; if (!data().on) return lockedPage(x, y, w, h);
    if (!G.UIV2) { const n = TABS.length, cw = Math.min(86, (w - 140 - 6 * (n - 1)) / n); TABS.forEach((t, i) => U.button(x + i * (cw + 6), y, cw, 28, t, () => { s.tab = i; }, i === s.tab ? 'main' : '')); }   /* r3.275.0：分頁改頂列下拉（M.OPTS） */
    TF('玉屑 ' + data().dust + (data().un.length ? '・未淨化 ' + data().un.length : ''), x + w - 4, y + 14, 130, 11, C.sub, 'right', 700);
    if (!(s.tab < PAGES.length)) s.tab = 0; PAGES[s.tab](x, y + 36, w, h - 36); };
  if (M.GROUPS) { const g = M.GROUPS.find(q => q[0] === '裝備'); if (g && !g[1].some(q => q[1] === '勾玉')) g[1].push(['勾玉', '勾玉']); }
  /* 角色 › 狀態：共鳴、玉銘分頁（124_statui） */
  /* r3.275.0：共鳴、玉銘只留在 裝備›勾玉（狀態頁不再重複）；分頁改頂列下拉 */
  if (M.OPTS) { const OP = { list: () => TABS.map(t => [t, '#e3c27a']), get: () => S().tab || 0, set: j => { S().tab = j; } }; Object.defineProperty(M.OPTS, '勾玉', { configurable: true, enumerable: true, get: () => (data().on ? OP : null) }); }
  /* 鍛冶舖：鑲嵌勾玉彈窗 */
  function pickPop(it, close) { const m = data(), W2 = Math.min(560, G.LW - 60), H2 = Math.min(G.LH - 40, 340 * fs()), x = (G.LW - W2) / 2, y = (G.LH - H2) / 2, i = (it.sock || []).indexOf(null);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, G.LW, G.LH); M.hits.length = 0; M.area.length = 0; U.hit(0, 0, G.LW, G.LH, close); U.box(x, y, W2, H2); U.hit(x, y, W2, H2, () => {});
    T('選擇要鑲嵌的勾玉', x + 16, y + 22, 14, GOLD, 'left', G.FONT_S, 900); U.button(x + W2 - 70, y + 8, 58, 26, '關閉', close);
    if (!m.on) { TF('未開啟', x + 16, y + 60, W2 - 32, 12, C.sub); return; }
    const list = sorted(m.inv.filter(g => !canItem(it, i, g)), 0); if (!list.length) T('玉匣沒有可鑲的勾玉', x + W2 / 2, y + 80, 12, C.dim, 'center');
    TF('詳細比較、拆下、共鳴：選單 › 裝備 › 勾玉', x + 16, y + 44, W2 - 32, 10, C.dim);
    const cols = W2 > 480 ? 2 : 1, cw = (W2 - 28 - (cols - 1) * 8) / cols, RH = Math.round(46 * fs()), t0 = y + 56, ch = H2 - 62, off = SA('mgPop', x, t0, W2, ch, Math.ceil(list.length / cols) * RH + 6); U.clip(x, t0, W2 - 8, ch);
    list.forEach((g, k) => { const xx = x + 12 + (k % cols) * (cw + 8), yy = t0 + 2 + Math.floor(k / cols) * RH + off; if (yy > t0 + ch || yy + RH < t0) return;
      ctx.fillStyle = 'rgba(255,255,255,.04)'; G.rr(xx, yy, cw, RH - 4, 6); ctx.fill(); icon(xx + 3, yy + 3, RH - 10, g, false);
      TF(gName(g) + '　' + TN[g.t] + '階・' + R.QUAL[g.q].n, xx + RH, yy + (RH - 4) * 0.32, cw - RH - 8, 11, R.QUAL[g.q].c, 'left', 800);
      TF(gMain(g) + ((g.a || []).length ? '・詞綴 ' + g.a.length : '') + (g.m ? '・玉銘' : ''), xx + RH, yy + (RH - 4) * 0.72, cw - RH - 8, 10, C.sub, 'left', 600);
      U.hit(xx, Math.max(yy, t0), cw, RH - 4, () => { sockIn(it, i, g); close(); }); }); ctx.restore(); }
  Object.assign(MG(), { data, compute, give, rollGem, gStats, gName, gMain, locate, sockIn, sockOut, pIn, pStats, purify, canOpen, pickPop,
    X: { TN, GOF, FAC, FGL, ELS, SN, SPK, PALLOW, CAP, FL, SO, INSB, BUD, nA, affV, unit, fmt, insTxt, fxTxt, fateL, dustOf, take, canItem, useAwl, unCost, mtTargets, mtSocks, facG, sorted, filt, elIco, mag, locTxt, S },   /* r3.827.0：X 給水墨勾玉頁（446）共用 */ AG: () => AG, K, HI, SPX, heroItems, INS, RS, GRP, MCAP,
    glyph: g => (g && K[g.k] ? K[g.k][1][0] : '玉'),
    sumGem() { const o = {}; for (const k in AG.st) o[k] = { nm: SN[k] + (unit(k) && SN[k].indexOf('%') < 0 ? '（%）' : ''), v: AG.st[k], n: '' }; return o; } });
  function MG() { return G.MAGA || (G.MAGA = {}); }
  /* 裝備被賣出／分解／移轉消耗時，鑲在上面的勾玉退回玉匣（存檔前、選單畫面、每格檢查；只有存檔標記變動後才做） */
  let HOLD = [], pend = 1;
  function rescue() { pend = 0; const D = G.SAVE.data; if (!D || !D.rpg || !D.rpg.mg) return; const d = D.rpg, S2 = new Set(); R.SLOT.forEach(s => d.eq[s] && S2.add(d.eq[s])); (d.bag || []).forEach(i => S2.add(i));
    for (const id in d.comp || {}) for (const s in (d.comp[id].eq || {})) if (d.comp[id].eq[s]) S2.add(d.comp[id].eq[s]);
    let n = 0; for (const it of HOLD) if (!S2.has(it)) { (it.sock || []).forEach((g, i) => { if (g && typeof g === 'object') { putBack(g); it.sock[i] = null; n++; } }); }
    HOLD = []; for (const it of S2) if (it.sock && it.sock.some(Boolean)) HOLD.push(it);
    if (n) { G.UI.toast('裝備離開了，' + n + ' 顆勾玉已退回玉匣'); G.SAVE.dirty = true; } }
  const md0 = G.SAVE.markDirty; G.SAVE.markDirty = function () { pend = 1; return md0.apply(this, arguments); };
  const fl0 = G.SAVE.flush; G.SAVE.flush = function () { if (pend) try { rescue(); } catch (x) {} return fl0.apply(this, arguments); };
  for (const f of ['load', 'newGame']) { const o = G.SAVE[f]; G.SAVE[f] = function () { HOLD = []; pend = 1; return o.apply(this, arguments); }; }
  const hs1 = G.heroStep; G.heroStep = function () { if (pend) try { rescue(); } catch (x) {} return hs1.apply(this, arguments); };
  const dr0 = M.draw; M.draw = function () { if (pend) try { rescue(); } catch (x) {} return dr0.apply(this, arguments); };
  /* 讀檔後轉換一次 */
  const in0 = R.init.bind(R); R.init = function () { const r = in0.apply(this, arguments); try { data(); R.recalc(); } catch (x) { console.warn('maga init', x); } return r; };
})();
