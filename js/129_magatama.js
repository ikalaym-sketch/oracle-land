/* ==========================================================================
 * 神諭之地 重製版 — 129_magatama.js
 * Version : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.829.0  (2026-12-23)　程式打包成四包；舊選單與舊戰鬥介面刪除；橫幅、提示框、名牌、地名、區域等級、招名、練習卡、下拉小窗改水墨；補回夥伴信物
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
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
  const R = G.RPG, M = G.MENU, ctx = G.ctx, GR = G.GROW, PY = G.PARTY, H = G.H, F = G.FORGE; if (!R || !M || !M.PAGE || !GR || !F) return;
  const rd = () => R.d(), dirty = () => G.SAVE.markDirty(), rnd = (a, b) => a + Math.random() * (b - a), pick = L => L[Math.floor(Math.random() * L.length)];
  const di = () => (G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1), HH = () => G.HERO_H, SC = G.SC;
  const TN = ['', '壹', '貳', '參', '肆', '伍', '陸', '柒', '捌', '玖'], CAP = 300;
  const fmt = v => { const a = Math.abs(v); return a >= 10 ? String(Math.round(v * 10) / 10) : (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, ''); };   /* r3.606.0：不再顯示兩位小數 */

  /* ---------- 種類 ---------- */
  /* [系, 名, 色, 主屬性, 每階基準] */
  const K = {
    gou: ['b', '剛', '#c8463c', 'atkP', 0.25], ken: ['b', '堅', '#a8977c', 'defP', 0.3], mei: ['b', '命', '#3fae6a', 'hpP', 0.3], ei: ['b', '銳', '#bfe3f0', 'crit', 0.12], retsu: ['b', '烈', '#f08a3a', 'critD', 0.5],
    shitsu: ['b', '疾', '#6fd0d8', 'aspd', 0.12], jin: ['b', '迅', '#9fe08a', 'spd', 0.15], gen: ['b', '玄', '#5a6ad0', 'cdr', 0.1], kyu: ['b', '吸', '#b03a72', 'ls', 0.05], fuku: ['b', '福', '#e8c050', 'mf', 0.8],
    fire: ['e', '火', '#f0603a', 'el', 0.25], thunder: ['e', '雷', '#9a7af0', 'el', 0.25], ice: ['e', '冰', '#8fd8f8', 'el', 0.25], wind: ['e', '風', '#5fd0a0', 'el', 0.25], water: ['e', '水', '#4a90e0', 'el', 0.25], holy: ['e', '聖', '#f3e08a', 'el', 0.25, 'old'], dark: ['e', '冥', '#8a5ab0', 'el', 0.25, 'old'],   /* r3.512.0：屬性玉＝火風雷水冰；聖→水、冥→火（舊玉自動轉換） */
    kikoku: ['h', '鬼哭', '#4a3038'], raimei: ['h', '雷鳴', '#8a6ae0'], fukutsu: ['h', '不屈', '#efe6d0'], haji: ['h', '破陣', '#4aa0a0'], zanyo: ['h', '斬妖', '#d0403a'], ryumyaku: ['h', '龍脈', '#3a9a6a'],
    kitsunebi: ['h', '狐火', '#f0a040'], kaishun: ['h', '回春', '#f0a0c0'], jouka: ['h', '淨化', '#f0e0a0'], kenrei: ['h', '堅靈', '#8aa0b0'], kagami: ['h', '映鏡', '#d0d8e0'], yoroi: ['h', '護身', '#d05a4a'], seicho: ['h', '長生', '#7ae0b0'] };
  const KS = Object.keys(K), ofS = s => KS.filter(k => K[k][0] === s && !K[k][5]);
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
    ['doma', '道摩', '咒縛', 'res', 1, 0.5], ['yoshitsune', '源義經', '八艘', 'spd', 0.6, 0.3], ['susanoo', '須佐之男', '天叢雲', 'gsdr', 0.6, 0.25], ['seimei', '安倍晴明', '式神', 'allyDmg', 1, 0.5],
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
      for (const k of ['crit', 'critD', 'aspd', 'spd', 'cdr', 'ls', 'mf', 'gf', 'res', 'gdmg', 'gboss', 'gelite', 'gsdr']) if (t[k]) { if (R.RT[k] && s._rt) s._rt[k] += t[k]; else s[k] = (s[k] || 0) + t[k]; }   /* r3.832.0：會心、冷卻、移速和裝備一起算遞減（07 recalc） */
      if (t.gdr) { const g0 = s.gdr || 0; s.gdr = g0 + t.gdr; s.dr = Math.min(50, (s.dr || 0) + Math.min(25, s.gdr) - Math.min(25, g0)); }
      A.dmgP = (A.dmgP || 0) + (t.dmgP || 0); A.allyDmg = (A.allyDmg || 0) + (t.allyDmg || 0); } catch (x) { console.warn('maga', x); } return r; };
  /* 夥伴 */
  function pStats(id) { const st = {}, cnt = {}; for (const g of pGems(id).slice(0, pSlots(id))) { if (!g) continue; const o = gStats(g); for (const k in o) st[k] = (st[k] || 0) + o[k]; cnt[g.k] = (cnt[g.k] || 0) + 1; if (g.el) cnt[g.el] = (cnt[g.el] || 0) + 1; }
    const pg = {}; for (const k in cnt) if (GOF[k]) pg[GOF[k]] = (pg[GOF[k]] || 0) + cnt[k]; for (const gk in pg) if (pg[gk] >= 3) { const o = GRP[gk].fx[0]; for (const q in o) if (typeof o[q] === 'number') st[q] = (st[q] || 0) + o[q]; }   /* r3.512.0：夥伴同系 3 顆＝小共鳴 */
    PE[id] = st.el || 0; return { st, cnt }; }
  if (PY && PY.stats) { const ps0 = PY.stats; PY.stats = function (id) { const s = ps0.apply(this, arguments); try { const t = pStats(id).st;
      s.atk *= 1 + (t.atkP || 0) / 100; s.def *= 1 + (t.defP || 0) / 100; s.hp *= 1 + (t.hpP || 0) / 100; if (t.crit) { const q = s.rtc || 0; s.crit += R.rtDR(q + t.crit) - R.rtDR(q); s.rtc = q + t.crit; } s.critD += t.critD || 0; } catch (x) {} return s; }; }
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
    if (hid) { m.pity = (m.pity || 0) + 1; if (m.pity >= 15 || Math.random() < AWLRATE[i]) { m.pity = 0; m.it.awl = (m.it.awl || 0) + 1; G.UI.banner('穿玉錐', '裝備可多開 1 孔'); } dirty(); } }

  /* ---------- 精煉與製作 ---------- */
  const ITEMS = { whet: ['玉砥石', '淬鍊用'], marrow: ['玉髓', '升品用'], fuse: ['合玉符', '4 階以上合成用'], wash: ['洗玉水', '重洗詞綴'], guard: ['護玉符', '淬鍊失敗不掉級'], incense: ['純化香', '重抽品相（只升不降）'], seal: ['轉銘印', '轉移玉銘'], awl: ['穿玉錐', '裝備多開 1 孔'] };
  const RECIPE = { awl: { dust: 60, dm: { mugen: 2 }, g: 5000 }, whet: { dust: 6, m: { iron: 2 }, g: 100 }, marrow: { dust: 25, m: { jade: 4 }, g: 400 }, fuse: { dust: 10, m: { bone: 3 }, g: 200 }, wash: { dust: 12, m: { cloth: 3 }, g: 200 },
    guard: { dust: 18, y: 1, g: 0 }, incense: { dust: 14, m: { ember: 3 }, g: 300 }, seal: { dust: 40, y: 3, g: 800 } };
  const have = k => data().it[k] || 0, use = (k, n) => { data().it[k] -= n; };
  const EC = () => G.ECON, dmN = (r, n) => { const o = {}; for (const k in r.dm || {}) o[k] = r.dm[k] * n; return o; };   // r3.106.0：難度素材（134_econ）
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
  const canOpen = () => { const f = G.SAVE.data.flags || {}; return !!(f.gameClear || f.everClear || (G.HUB && G.HUB.done && G.HUB.done(8)) || (G.CHEAT && G.CHEAT.on && G.CHEAT.on.unlock)); };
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
        const n = G.AMB.list.find(q => q.name === '砂狐' || q.pid === 'sagitsune');   /* 認人不認圖：路上的行商長得像他，也不是他 */ if (!n || Math.hypot(G.H.x - n.x, (G.H.y - n.y) * 1.4) > 170) return r0;
        r.call = 1; dirty(); n.face = G.H.x < n.x ? -1 : 1; G.DLG.start(ASK()); } catch (e) {} return r0; }; })();
  (function hkS() { const SH = G.SHOP; if (!SH || !SH.type) return setTimeout(hkS, 80);
    const XT = () => data().on ? ['鑑定', '精煉', '刻印', '製作'] : ['勾玉研究'];   /* r3.608.0：+刻印 */   /* r3.286.0：解封後砂狐負責鑑定、精煉、製作、分解 */
    const xt0 = SH.xtabs; SH.xtabs = ty => { const L = xt0 ? xt0(ty).slice() : []; if (ty === 'curio') for (const t of XT()) if (!L.includes(t)) L.push(t); return L; };
  })();
  /* 鑑定：未淨化勾玉 → 勾玉（詞綴在撿到時已經決定）；分解也在這裡 */
  function reveal(n) { const m = data(); let k = 0; while (k < n && m.un.length && m.inv.length < CAP) { const g = m.un.shift(); m.inv.push(g); k++; } dirty(); R.recalc();
    if (!k) return G.UI.toast(m.un.length ? '玉匣滿了（' + CAP + '），先分解一些' : '沒有未淨化勾玉');
    const L = m.inv.slice(-k), best = L.reduce((a, b) => (b.q > a.q || (b.q === a.q && b.t > a.t)) ? b : a, L[0]);
    G.UI.toast('鑑定 ' + k + ' 顆・最好的：' + gName(best) + '（' + TN[best.t] + '階・' + R.QUAL[best.q].n + '）' + (best.m ? '・玉銘' : '')); }
  /* ==================== 介面 ==================== */
  /* 可捲動區＋右側捲動條 */
  const shade = (c, k) => { const n = parseInt(c.slice(1), 16), f = v => Math.round(v * (k || 0.42)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  function mag(cx, cy, r, col, hi, dim) { const hx = cx - 0.12 * r, hy = cy - 0.24 * r, hr = 0.58 * r; ctx.save(); if (dim) ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 0.7, true); ctx.quadraticCurveTo(hx - 0.25 * r, hy + 1.3 * r, hx + 0.85 * r, hy + 1.08 * r); ctx.quadraticCurveTo(hx + 0.5 * r, hy + 0.6 * r, hx + hr, hy); ctx.closePath();
    const gr = ctx.createRadialGradient(hx - hr * 0.35, hy - hr * 0.45, hr * 0.08, hx, hy + r * 0.25, r * 1.25); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.2, col); gr.addColorStop(1, shade(col)); ctx.fillStyle = gr; ctx.fill();
    ctx.lineWidth = hi ? 1.6 : 1; ctx.strokeStyle = hi ? '#f3c44a' : 'rgba(0,0,0,.5)'; ctx.stroke();
    ctx.beginPath(); ctx.arc(hx + hr * 0.08, hy - hr * 0.02, hr * 0.27, 0, 6.283); ctx.fillStyle = 'rgba(12,8,10,.6)'; ctx.fill(); ctx.restore(); }
  const S = () => M.sel.mg || (M.sel.mg = { tab: 0, f: 0, so: 0, sel: null, sk: null, pt: null, ps: null, src: null, inc: 1 });
  const FL = ['全部', '基礎', '有印', '秘法', '有銘'], SO = ['品階', '品質', '種類'];
  function filt(L, f) { return f === 1 ? L.filter(g => K[g.k][0] === 'b') : f === 2 ? L.filter(g => g.el) : f === 3 ? L.filter(g => K[g.k][0] === 'h') : f === 4 ? L.filter(g => g.m) : L; }
  function sorted(L, so) { const ki = g => KS.indexOf(g.k); return L.slice().sort(so === 0 ? (a, b) => b.t - a.t || b.q - a.q || ki(a) - ki(b) : so === 1 ? (a, b) => b.q - a.q || b.t - a.t || ki(a) - ki(b) : (a, b) => ki(a) - ki(b) || b.t - a.t || b.q - a.q); }
  /* 勾玉格：回傳實際高度 */
  /* 費用／按鈕列 */
  const locTxt = l => !l ? '' : l.w === 'inv' ? '在玉匣' : l.w === 'eq' ? (l.on ? '鑲在 ' + R.SLOTN[R.TPL[l.it.t].slot] + '：' : '鑲在背包裝備：') + R.name(l.it) : '夥伴 ' + PY.DEF[l.id].name + ' 第 ' + (l.i + 1) + ' 孔';

  /* 詳情（共用）：回傳內容高度 */

  /* 身上裝備的孔 */
  /* 玉匣 */

  /* 共鳴（也給角色頁用） */
  /* 玉銘（也給角色頁用） */
  /* 夥伴 */
  /* 未解封 */
  /* 頁面 */
  /* ---------- r3.606.0：鑲嵌頁（橫向三欄）：① 選裝備 → ② 選孔 → ③ 選勾玉；上方派系／屬性共鳴印章 ---------- */
  const FAC = ['pogun', 'teppeki', 'shippu', 'ketsu', 'fuku'], FGL = { pogun: '軍', teppeki: '壁', shippu: '風', ketsu: '血', fuku: '福' };
  const facG = g => GOF[g.k] && !GRP[GOF[g.k]].el ? GOF[g.k] : null;
  function elIco(el, cx, cy, sz) { if (!G.ICO) return false; if (el === 'water') { ctx.save(); ctx.filter = 'hue-rotate(25deg) saturate(1.6) brightness(.85)'; const r = G.ICO.drawC('ico_el_ice', cx, cy, sz); ctx.restore(); return r; } return G.ICO.drawC('ico_el_' + el, cx, cy, sz); }
  function mtTargets() { const d = rd(); return R.SLOT.map(sl => ({ k: 'eq', sl, it: d.eq[sl] })).filter(o => o.it).concat(pIds().map(id => ({ k: 'pt', id }))); }
  function mtSocks(tg) { if (tg.k === 'eq') { const it = tg.it, n = (it.sock || []).length, hol = F.holes(it), L = []; for (let i = 0; i < Math.max(n, hol); i++) L.push(i < n ? { st: 'open', g: it.sock[i] } : { st: 'drill' }); if (Math.max(n, hol) < 6) L.push({ st: 'awl' }); return L; }
    const P = pGems(tg.id), ns = pSlots(tg.id); return [0, 1, 2, 3].map(i => i < ns ? { st: 'open', g: P[i] } : { st: 'plv', lv: i === 2 ? 30 : 60 }); }
  /* r3.644.0：和紙介面會把顏色自動深淺反轉；鑲嵌頁的卡片底色改直接給和紙色（原本淺色底被反成灰黑，看起來像不能用、選到的反而最暗） */
  const TABS = ['鑲嵌', '玉匣', '共鳴', '玉銘'];   /* r3.606.0：新鑲嵌頁放第一；夥伴也在鑲嵌頁裡選 */   /* r3.286.0：精煉、製作、分解搬到砂狐（珍品屋）；選單只留鑲嵌與查看 */
  if (M.GROUPS) { const g = M.GROUPS.find(q => q[0] === '裝備'); if (g && !g[1].some(q => q[1] === '勾玉')) g[1].push(['勾玉', '勾玉']); }
  /* 角色 › 狀態：共鳴、玉銘分頁（124_statui） */
  /* r3.275.0：共鳴、玉銘只留在 裝備›勾玉（狀態頁不再重複）；分頁改頂列下拉 */
  if (M.OPTS) { const OP = { list: () => TABS.map(t => [t, '#e3c27a']), get: () => S().tab || 0, set: j => { S().tab = j; } }; Object.defineProperty(M.OPTS, '勾玉', { configurable: true, enumerable: true, get: () => (data().on ? OP : null) }); }
  /* 鍛冶舖：鑲嵌勾玉彈窗 */
  Object.assign(MG(), { data, compute, give, rollGem, gStats, gName, gMain, locate, sockIn, sockOut, pIn, pStats, purify, canOpen,
    X: { TN, GOF, FAC, FGL, ELS, SN, SPK, PALLOW, CAP, FL, SO, INSB, BUD, nA, affV, unit, fmt, insTxt, fxTxt, fateL, dustOf, take, canItem, useAwl, unCost, mtTargets, mtSocks, facG, sorted, filt, elIco, mag, locTxt, S, ITEMS, RECIPE, OPS, ENG, RN, have, hv, isDM, rcOk, make, runOp, engrave, noSeal, smashQ, reveal, accept, hand, rs, locate, pIds, pGems },   /* r3.827.0：X 給水墨勾玉頁（446）共用 */ AG: () => AG, K, HI, SPX, heroItems, INS, RS, GRP, MCAP,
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
