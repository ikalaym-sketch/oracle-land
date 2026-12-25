/* ==========================================================================
 * 神諭之地 重製版 — 07_rpg.js
 * Version : r3.848.0  (2026-12-26)　身法改 8 系 27 招、身法天賦 7 項重做、劍聖判定補上；第一章加 5 種小型怪與等級調整；33 段任務開場；修幻步三閃飛到地圖邊、招式衝出邊界、合戰大將不下令
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.794.0  (2026-12-17)　稀品以上掉落下修（稀品2／傳說0.4／神話0.05，拿掉等級加成，寶物發現對稀品1/2、傳說神話1/6）
 * 舊版    : r3.772.0  (2026-12-16)　終章・神州大陸：第四段～尾聲、墨家、萬人大陣、通關後（器冢、鎮妖塔、牛魔王、撒旦）、地圖事件；Chara02/03 人物與赫連漠、壺公頭目；SZV2 敵人 6 種、地圖狀態、湖心亭、八卦台
 * 舊版    : r3.770.0  (2026-12-16)　神州（沒有套裝的區域）掉寶不帶套裝；名字讀不到套裝時不報錯
 * 變更    : r3.10.0 名冊移除小青／鎌鼬三兄弟／霹靂（特殊招募取消）。
 * 變更    : r3.0.0 武器與技能移到 13_weapons（10 武器×9 招、熟練度）；舊打刀技能存檔自動轉換；升級技能點 +2；擊殺得熟練度。
 * 變更    : r2.2.0 掉落改為「錢＋打造素材為主、裝備少量」：裝備基礎機率 6%，可被「寶物發現」詞綴提高並提升品質；
 *           新增詞綴 寶物發現(mf)／金錢加成(gf)；新增素材庫 mats 與專屬道具 keys（舊存檔自動補欄位）。
 * 變更    : r2.1.0 夥伴名冊改為「主線 5 位＋隱藏 3 位」：白丸／颯／葛葉／茨木童子／汐音；小青／鎌鼬三兄弟／霹靂收集道具後挑戰副本頭目加入。
 * 說明    : 成長與裝備——等級／經驗／技能點、6 部位裝備、96 件模板（6 部位×16）、6 品質、8 套裝、隨機詞綴、
 *           掉落（經驗・錢・裝備）、背包、10 種武器資料、打刀四招、夥伴名冊。
 *           屬性只在「裝備／升級／學技」時重算一次並快取（G.RPG.S），戰鬥中不重算。
 *           存檔：S.rpg；只 markDirty，由換場景／對話結束／關選單時統一寫入。
 * ========================================================================== */
'use strict';
(function () {
  const QUAL = [
    { n: '凡品', c: '#cfc8bb', m: 1.00, aff: 0, w: 55 }, { n: '良品', c: '#86cf8f', m: 1.22, aff: 1, w: 28 },
    { n: '精品', c: '#6fb0f0', m: 1.50, aff: 2, w: 12 }, { n: '稀品', c: '#c095f0', m: 1.85, aff: 3, w: 2 },
    { n: '傳說', c: '#f0ad52', m: 2.30, aff: 4, w: 0.4 }, { n: '神話', c: '#f0624f', m: 2.90, aff: 5, w: 0.05 }];   /* r3.794.0：稀品 4→2、傳說 0.9→0.4、神話 0.1→0.05 */
  const SLOT = ['weapon', 'head', 'body', 'hands', 'feet', 'charm'];
  const SLOTN = { weapon: '武器', head: '頭', body: '胴', hands: '手', feet: '足', charm: '御守' };
  const GLYPH = { weapon: '刀', head: '兜', body: '胴', hands: '手', feet: '足', charm: '守' };
  const NAMES = {
    weapon: ['野鍛打刀', '竹節打刀', '杉影', '風見丸', '水鏡', '朧月', '狐火丸', '雷切', '鬼包丁', '紅蓮', '潮鳴', '黃泉路', '天門', '八雲', '村雨', '天叢雲'],
    head: ['草笠', '編笠', '鉢金', '陣笠', '風切兜', '水鏡面', '狐面', '雷紋兜', '鬼角兜', '炎兜', '潮騷冠', '冥府頭巾', '天門冠', '鳳凰兜', '龍頭兜', '神樂冠'],
    body: ['麻衣', '刺子衣', '皮胴', '鎖帷子', '風切胴', '水干', '狐火羽織', '雷紋具足', '鬼鎧', '紅蓮具足', '潮鳴羽衣', '黃泉白衣', '天門鎧', '鳳凰羽織', '龍鱗鎧', '神衣'],
    hands: ['布手甲', '革籠手', '鐵籠手', '鎖籠手', '風切籠手', '水鏡籠手', '狐爪', '雷紋籠手', '鬼腕', '炎籠手', '潮籠手', '冥籠手', '天門籠手', '鳳籠手', '龍爪', '神籠手'],
    feet: ['草鞋', '足袋', '脛巾', '革足袋', '風切草履', '水渡足袋', '狐步履', '雷紋脛當', '鬼足', '炎脛當', '潮踏', '黃泉草履', '天門履', '鳳履', '龍脛當', '神履'],
    charm: ['平安御守', '交通御守', '開運御守', '風之御守', '水之御守', '狐之鈴', '雷之勾玉', '鬼之角', '炎之勾玉', '潮之珠', '黃泉之鈴', '天門鏡片', '八咫之羽', '九尾之毛', '龍之鱗', '神之勾玉'] };
  /* 部位基礎屬性（每階 tier 0..7 線性成長） */
  const BASE = { weapon: t => ({ atk: 8 + t * 9 }), head: t => ({ def: 2 + t * 2.2, hp: 8 + t * 10 }), body: t => ({ def: 4 + t * 3.4, hp: 16 + t * 16 }),
    hands: t => ({ atk: 2 + t * 2.4, crit: 0.3 + t * 0.08 }), feet: t => ({ def: 1.5 + t * 1.6, spd: 1 + t * 0.2 }), charm: t => ({ hp: 10 + t * 12, crit: 0.3 + t * 0.08, cdr: 0.6 + t * 0.16 }) };
  /* r3.832.0：會心、冷卻、移速改成「點數」（魔獸式評等）：裝備給點數，依角色等級換算成 %（1%＝1.5＋0.0135×等級 點，100 級封頂），
     裝備＋勾玉合計超過 30% 分段遞減；基礎 5%、修練、職業、套裝、稱號、增益＝固定 %，不遞減 */
  const RT = { crit: 1, cdr: 1, spd: 1 }, RTB = [[30, 1], [39, 0.9], [47, 0.8], [54, 0.7], [66, 0.6], [126, 0.5]];
  const rtPer = lv => 1.5 + 0.0135 * Math.max(1, Math.min(100, lv || 1)), rtDR = p => { let o = 0, a = 0; for (const [b, k] of RTB) { if (p <= a) break; o += (Math.min(p, b) - a) * k; a = b; } return o; };
  const TPL = [];   // 96 件：id = 部位序*16 + i；tier = i>>1；需求等級 = 1 + tier*5
  SLOT.forEach((s, si) => NAMES[s].forEach((n, i) => TPL.push({ id: si * 16 + i, slot: s, n, tier: i >> 1, req: 1 + (i >> 1) * 5 })));
  const AFF = { atk: ['攻擊', 1.6, ''], def: ['防禦', 1.4, ''], hp: ['生命', 9, ''], crit: ['會心', 0.45, ''], critD: ['會心傷害', 2.2, '%'], spd: ['移速', 0.5, ''], cdr: ['冷卻', 0.5, ''], ls: ['吸血', 0.18, '%'], mf: ['寶物發現', 2.5, '%'], gf: ['金錢加成', 3, '%'] };
  /* r3.607.0：詞條數值＝等級基本值（Lv1 保底 → Lv100 維持原本）× 0.8～1.2；R.affVal 統一計算（掉落、打造、任務、重鑄、洗鍊、特殊道具共用） */
  const AFB = { atk: [3, 30], def: [3, 27], hp: [20, 171], crit: [1, 8.6], critD: [4, 10], spd: [1, 9.5], cdr: [1, 9.5], ls: [0.5, 3.4], mf: [6, 47], gf: [8, 57], gdr: [0.5, 2.9], gsdr: [0.8, 4.8], gdmg: [1, 6.7], gboss: [1.2, 8.6], gelite: [1.2, 8.6] };
  /* r3.832.0：攻擊、防禦、生命詞條中後期追上本體成長（40 級前幾乎不變，65 級約 1.7 倍、100 級約 3.3／3.3／2.3 倍；一條約 +4%）；會心傷害詞條改小、總上限改 250%（186） */
  const AFG = { atk: 70, def: 63, hp: 222 };
  const affBase = (k, lv) => { const b = AFB[k]; if (!b) return (AFF[k] ? AFF[k][1] : 1) * (1 + (lv || 1) * 0.18); const L = Math.max(1, Math.min(100, lv || 1)); const x = (L - 1) / 99; return b[0] + (b[1] - b[0]) * x + (AFG[k] || 0) * Math.pow(x, 3.5); };
  const affVal = (k, lv, mul, roll) => Math.round(affBase(k, lv) * (roll === undefined ? 0.8 + Math.random() * 0.4 : roll) * (mul || 1) * 10) / 10;
  /* 舊裝備換算：原本的隨機比例 r（0.75～1.25，打造加成會更高）→ 新的 0.2＋0.8r（0.8～1.2） */
  /* r3.832.0：舊存檔的攻擊、防禦、生命、會心傷害詞條換成新表（隨機比例、加成倍率不變），只換一次 */
  const OLDB = { atk: [3, 30], def: [3, 27], hp: [20, 171], critD: [5, 42] };
  const uqFix = o => { if (!o.uq) return; if (o.bv > 1) o.bv = Math.round((1 + (o.bv - 1) * 0.6) * 100) / 100; for (const a of o.aff) if (a && (OLDB[a[0]] || RT[a[0]])) a[1] = Math.round(a[1] * 0.69 * 10) / 10; };   /* 名物詞條倍率 1.6 → 1.1 */
  function affMig3(d) { if (!d || d.affv >= 3) return; d.affv = 3; const seen = new WeakSet(), cv = (a, lv) => { const o = Array.isArray(a) && OLDB[a[0]]; if (!o || typeof a[1] !== 'number') return; const L = Math.max(1, Math.min(100, lv || 1)); a[1] = Math.round(a[1] / (o[0] + (o[1] - o[0]) * (L - 1) / 99) * affBase(a[0], L) * 10) / 10; };
    const walk = o => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); if (Array.isArray(o)) { for (const x of o) walk(x); return; }
      if (Array.isArray(o.aff) && typeof o.lv === 'number' && o.t !== undefined && o.q !== undefined) { for (const a of o.aff) cv(a, o.lv); if (o.affX) cv(o.affX, o.lv); uqFix(o); return; } for (const k in o) if (o[k] && typeof o[k] === 'object' && k !== 'mg') walk(o[k]); };
    walk(d); }
  function affMig(d) { if (!d || d.affv >= 2) return; d.affv = 3; const seen = new WeakSet();
    const walk = o => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); if (Array.isArray(o)) { for (const x of o) walk(x); return; }
      if (Array.isArray(o.aff) && typeof o.lv === 'number' && o.t !== undefined && o.q !== undefined) { o.aff.forEach(a => { if (!Array.isArray(a) || !AFF[a[0]] || typeof a[1] !== 'number') return; const ob = AFF[a[0]][1] * (1 + o.lv * 0.18), r = ob > 0 ? a[1] / ob : 1; a[1] = Math.round(affBase(a[0], o.lv) * (0.2 + 0.8 * r) * 10) / 10; }); if (o.affX && AFF[o.affX[0]]) { const ob = AFF[o.affX[0]][1] * (1 + o.lv * 0.18), r = ob > 0 ? o.affX[1] / ob : 1; o.affX[1] = Math.round(affBase(o.affX[0], o.lv) * (0.2 + 0.8 * r) * 10) / 10; } uqFix(o); return; }
      for (const k in o) if (o[k] && typeof o[k] === 'object' && k !== 'mg') walk(o[k]); };
    walk(d); }
  const STATN = { atk: '攻擊', def: '防禦', hp: '生命', crit: '會心', critD: '會心傷害', spd: '移速', cdr: '冷卻', ls: '吸血', mf: '寶物發現', gf: '金錢加成' };
  /* 打造素材（城鎮鐵匠用，第四批開放打造） */
  const MATS = { iron: { n: '鐵砂', c: '#a9bccb' }, bone: { n: '妖骨', c: '#eadfc4' }, cloth: { n: '靈布', c: '#9fd8b4' }, jade: { n: '勾玉原石', c: '#7fd6e6' }, ember: { n: '鬼火炭', c: '#f09a66' } };
  const SETS = {
    wind: { n: '風切', region: '第一章', b2: { spd: 8 }, b4: { atk: 12, cdr: 10 }, d2: '移動速度 +8%', d4: '攻擊 +12、冷卻縮減 +10%' },
    mirror: { n: '水鏡', region: '第二章', b2: { def: 10 }, b4: { hp: 120, ls: 2 }, d2: '防禦 +10', d4: '生命 +120、吸血 +2%' },
    foxfire: { n: '狐火', region: '第三章', b2: { crit: 6 }, b4: { critD: 30 }, d2: '會心率 +6%', d4: '會心傷害 +30%' },
    thunder: { n: '雷鳴', region: '第四章・出雲', b2: { atk: 15 }, b4: { cdr: 18 }, d2: '攻擊 +15', d4: '冷卻縮減 +18%' },
    onibi: { n: '鬼火', region: '第五、六、八章・富士', b2: { hp: 150 }, b4: { atk: 30, ls: 3 }, d2: '生命 +150', d4: '攻擊 +30、吸血 +3%' },
    tide: { n: '潮鳴', region: '第七、十章', b2: { def: 25 }, b4: { hp: 300, def: 20 }, d2: '防禦 +25', d4: '生命 +300、防禦 +20' },
    yomi: { n: '黃泉', region: '第九、十一章・蝦夷', b2: { critD: 25 }, b4: { crit: 12, atk: 25 }, d2: '會心傷害 +25%', d4: '會心率 +12%、攻擊 +25' },
    tenmon: { n: '天門', region: '第十二章・天空', b2: { atk: 40 }, b4: { atk: 40, def: 40, hp: 400 }, d2: '攻擊 +40', d4: '攻擊・防禦 +40、生命 +400' } };
  const COMP = [
    { id: 'shiro', n: '白丸', who: '石狛犬・神社守門者', ch: 1, face: 'face_shiro', d: '守門的石狛犬，鼻子比誰都靈。會自動撲咬附近的敵人。', sk: [['石牙', '每 4 秒撲咬附近敵人'], ['守門吠', '（Lv5）低吼吸引敵人注意'], ['嗅跡', '找出藏起來的線索']] },
    { id: 'hayate', n: '颯', who: '天狗弓手', ch: 2 }, { id: 'kuzuha', n: '葛葉', who: '狐巫女', ch: 3 },
    { id: 'ibaraki', n: '茨木童子', who: '背著債的鬼', ch: 6 }, { id: 'shion', n: '汐音', who: '人魚', ch: 10 },
  ];   // r3.10.0 河童／鎌鼬／雷獸的特殊招募已取消

  const rnd = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1));
  const need0 = lv => Math.round(40 * Math.pow(lv, 1.6));
  const XPK = 1 / 0.6;   /* r3.506.0：整體升級速度 ×0.6（改成所需經驗 ÷0.6，獲得數字照舊顯示） */
  const need = lv => Math.round(XPK * 40 * Math.pow(lv, 1.6) * (lv > 20 ? 1 + (lv - 20) * 0.025 : 1) * (lv < 20 ? 1 + (20 - lv) * 0.1 : 1));   /* r3.469.0：1～19 級升級需求提高（1 級 ×2.9 → 19 級 ×1.1） */   // r3.400.0：Lv21 起每級多 2.5%（Lv50 累計約 1.4 倍）
  let uid = 1;
  const needP = pk => Math.round(XPK * need0(100) * (1 + 0.03 * pk));   // r3.54.0 巔峰等級：Lv100 後每級所需經驗
  const R = G.RPG = { RT, rtPer, rtDR, rtPct: (v, lv) => (v || 0) / rtPer(lv || (R.d() || {}).lv), MATS, QUAL, SLOT, SLOTN, GLYPH, TPL, AFF, AFB, affVal, affBase, STATN, SETS, COMP, need, needP, needNow: () => { const d = R.d(); return d.lv >= 100 ? needP(d.pk || 0) : need(d.lv); }, S: null,
    fresh() { return { lv: 1, exp: 0, gold: 0, sp: 2, qi: 0, weapon: 'katana', wp: { katana: { lv: 1, exp: 0 } }, wsk: {}, wslot: {}, eq: { weapon: R.make(0, 0, 1, [], null) }, bag: [], bagMax: 60, mats: {}, keys: {}, comp: { shiro: { lv: 1, exp: 0 } }, uid: 2 }; },
    d() { return G.SAVE.data ? G.SAVE.data.rpg : null; },   /* r3.564：開機時 09_main 最後才讀存檔，之前的計時器先回空（13 curId 等都會處理空值） */
    make(tid, q, lv, aff, set) { const t = TPL[tid]; const o = { u: uid++, t: tid, q, lv, aff, set, bv: Math.round((0.75 + Math.random() * 0.5) * 100) / 100 };   /* r3.506.0：bv＝基礎值 ±25%（舊裝備沒有＝1） */ try { const d = G.SAVE.data && G.SAVE.data.rpg; if (d) d.uid = uid; } catch (x) {} return o; },   /* r3.461.0：每次產生都記下編號（原本只在放進背包時記，直接塞進背包的獎勵裝備重開後會撞號） */
    tpl(it) { return TPL[it.t]; },
    name(it) { return (it.set && SETS[it.set] ? SETS[it.set].n + '・' : '') + TPL[it.t].n; },
    /* 單件裝備屬性＝部位基礎×品質倍率×(1+等級成長)＋詞綴 */
    itemStats(it) { const t = TPL[it.t], q = QUAL[it.q], o = {}, b = BASE[t.slot](t.tier), g = 1 + (Math.min(100, it.lv) - 1) * 0.04 + Math.max(0, it.lv - 100) * 0.012;   // r3.105.0：100 級以後每級 +1.2%
      for (const k in b) o[k] = b[k] * q.m * g * (it.bv || 1);
      for (const [k, v] of it.aff) o[k] = (o[k] || 0) + v;
      for (const k in o) o[k] = Math.round(o[k] * 10) / 10; return o; },
    power(it) { const s = R.itemStats(it); return Math.round((s.atk || 0) * 2 + (s.def || 0) * 1.6 + (s.hp || 0) * 0.2 + R.rtPct(s.crit) * 3 + (s.critD || 0) + R.rtPct(s.spd) * 2 + R.rtPct(s.cdr) * 2 + (s.ls || 0) * 4 + (s.mf || 0) + (s.gf || 0) * 0.5); },
    /* 重算屬性：只在變更時呼叫 */
    addAtkP(p) { const S = R.S; if (!S || !p) return; S._atkP = (S._atkP || 0) + p; S.atk = Math.round((S._atk0 || S.atk) * (1 + S._atkP / 100) * 10) / 10; },
    recalc() {
      const d = R.d(), lv = d.lv, pk = d.pk || 0, s = { atk: 14 + 3 * (lv - 1) + 2 * pk, def: 4 + 1.5 * (lv - 1) + pk, hp: 120 + 18 * (lv - 1) + 12 * pk, crit: 5, critD: 150, spd: 0, cdr: 0, ls: 0, mf: 0, gf: 0, gdr: 0, gsdr: 0, gdmg: 0, gboss: 0, gelite: 0, _rt: { crit: 0, cdr: 0, spd: 0 } }, sets = {};   // r3.101.0：新詞條（127_forge3）
      for (const k of SLOT) { const it = d.eq[k]; if (!it) continue; const st = R.itemStats(it); for (const a in st) { if (RT[a]) s._rt[a] += st[a] / rtPer(lv); else s[a] += st[a]; } if (it.set) sets[it.set] = (sets[it.set] || 0) + 1; }
      const act = [];
      for (const k in sets) { const S2 = SETS[k]; if (sets[k] >= 2) { for (const a in S2.b2) s[a] += S2.b2[a]; act.push(S2.n + '（2）' + S2.d2); } if (sets[k] >= 4) { for (const a in S2.b4) s[a] += S2.b4[a]; act.push(S2.n + '（4）' + S2.d4); } }
      if (G.GROW) G.GROW.apply(s); for (const a in RT) s[a] += rtDR(s._rt[a]);   /* 裝備＋勾玉（129 加進 _rt）一起算遞減 */   // 16_growth：職業／修練加成
      s._atk0 = s.atk; if (s._atkP) s.atk *= 1 + s._atkP / 100;   // r3.94.0：攻擊%（修練、職業、武器熟練、神社、稱號、名物）同區相加
      s.crit = Math.min(75, s.crit); s.cdr = Math.min(40, s.cdr); s.spd = Math.min(40, s.spd); s.ls = Math.min(15, s.ls); s.mf = Math.min(300, s.mf); s.gf = Math.min(300, s.gf);
      for (const a in s) if (typeof s[a] === 'number') s[a] = Math.round(s[a] * 10) / 10;
      s.sets = act; s.setCount = sets; R.S = s;
      const H = G.H, old = H.hpMax; H.hpMax = Math.round(s.hp); H.hp = Math.min(H.hpMax, H.hp + Math.max(0, H.hpMax - old));
      return s;
    },
    init() { const S = G.SAVE.data; if (!S.rpg) S.rpg = R.fresh(); const d = S.rpg; d.mats = d.mats || {}; d.keys = d.keys || {}; uid = d.uid || 2; try { affMig(d); affMig3(d); } catch (e) { console.warn('affMig', e); }
      { const all = (d.bag || []).concat(Object.values(d.eq || {}).filter(Boolean)), seen = new Set(); uid = Math.max(uid, 1 + Math.max(0, ...all.map(it => it.u || 0)));   /* r3.461.0：修舊存檔撞號：重複的編號重新給號（選 A 卻顯示 B 的原因） */
        for (const it of all) { if (!it.u || seen.has(it.u)) it.u = uid++; seen.add(it.u); } d.uid = uid; }
      d.weapon = d.weapon || 'katana'; d.wp = d.wp || { katana: { lv: 1, exp: 0 } }; d.wsk = d.wsk || {}; d.wslot = d.wslot || {};
      if (d.skills) { const MAP = { iai: 'iai', issen: 'issen', tsubame: 'tsubame', sakura: 'sakuramai' };   // 舊版打刀四招 → 新資料
        for (const k in d.skills) if (MAP[k]) d.wsk['katana:' + MAP[k]] = d.skills[k];
        d.wslot.katana = { A: MAP[d.slotA] || null, B: MAP[d.slotB] || null }; d.wp.katana.lv = Math.max(d.wp.katana.lv, 8); delete d.skills; delete d.slotA; delete d.slotB; }
      R.recalc(); },
    gainExp(n) { const d = R.d(); d.exp += n; let up = false;
      while (d.exp >= need(d.lv) && d.lv < 100) { d.exp -= need(d.lv); d.lv++; d.sp += 2; up = true; }
      let pu = 0; while (d.lv >= 100 && d.exp >= needP(d.pk || 0)) { d.exp -= needP(d.pk || 0); d.pk = (d.pk || 0) + 1; d.pp = (d.pp || 0) + 1; pu = 1; }   // r3.99.0：巔峰等級改給巔峰點數 +1（126_peak）
      if (pu && !up) { R.recalc(); G.H.hp = G.H.hpMax; G.UI.banner('巔峰等級　' + d.pk, '巔峰點數 +1'); G.FX.push({ k: 'lvup', x: G.H.x, y: G.H.y, t: 0, life: 60 }); }
      if (up) { R.recalc(); G.H.hp = G.H.hpMax; G.UI.banner('等級提升　Lv ' + d.lv, '技能點 +2'); G.FX.push({ k: 'lvup', x: G.H.x, y: G.H.y, t: 0, life: 60 }); G.BANTER && G.BANTER.trigger('lvup', true); }
      G.SAVE.markDirty(); },
    /* 掉落：品質依權重；稀品以上可帶本區套裝 */
    roll(lv, region) {
      let tot = 0; const mf = (R.S && R.S.mf || 0) / 100, w = QUAL.map((q, i) => (tot += q.w * (i >= 4 ? 1 + mf / 6 : i === 3 ? 1 + mf / 2 : i === 2 ? 1 + mf : 1), tot));   /* r3.794.0：拿掉稀品的等級加成；寶物發現對稀品只算 1/2、傳說／神話 1/6 */   /* r3.506.0：傳說／神話不隨等級放大、寶物發現只算 1/3；稀品等級加成最多 ×2 */ let r = Math.random() * tot, q = 0; while (r > w[q]) q++;
      const tier = Math.max(0, Math.min(7, Math.floor((lv - 1) / 5) - (Math.random() < 0.35 ? 1 : 0))), slot = ri(0, 5), tid = slot * 16 + tier * 2 + ri(0, 1);
      const keys = Object.keys(AFF), aff = [];
      for (let i = 0; i < QUAL[q].aff; i++) { const k = keys[ri(0, keys.length - 1)], base = AFF[k][1]; aff.push([k, affVal(k, lv)]); void base; }   /* r3.607.0：等級基本值 ±20% */
      const set = q >= 3 && region && SETS[region] && Math.random() < 0.6 ? region : null;   /* r3.770.0：沒有套裝的區域（神州 sz）不帶套裝，否則名字讀不到會報錯 */
      return R.make(tid, q, Math.max(1, lv + ri(-1, 1)), aff, set);
    },
    addItem(it) { const d = R.d(); if (d.bag.length >= d.bagMax) { const g = R.value(it); d.gold += g; G.UI.toast('背包已滿，自動分解　錢 +' + g); return false; }
      d.bag.push(it); d.uid = uid; G.SAVE.markDirty(); return true; },
    reqOf(it) { const t = TPL[it.t] || {}; return it && it.rq != null ? Math.min(it.rq, t.req || 1) : (t.req || 1); },
    value(it) { return Math.round((4 + it.lv * 2) * (1 + it.q * it.q * 0.8)); },
    equip(i) { const d = R.d(), it = d.bag[i]; if (!it) return; const t = TPL[it.t];
      const rq = R.reqOf(it); if (rq > d.lv) { G.UI.toast('需要等級 ' + rq); return false; }   /* r3.260.0：需求＝取得時的主角等級（it.rq），不超過款式需求 */
      d.bag.splice(i, 1); if (d.eq[t.slot]) d.bag.push(d.eq[t.slot]); d.eq[t.slot] = it; R.recalc(); G.SAVE.markDirty(); return true; },
    unequip(slot) { const d = R.d(); if (!d.eq[slot] || slot === 'weapon') return; if (d.bag.length >= d.bagMax) { G.UI.toast('背包已滿'); return; } d.bag.push(d.eq[slot]); d.eq[slot] = null; R.recalc(); G.SAVE.markDirty(); },
    salvage(i) { const d = R.d(), it = d.bag[i]; if (!it || it.lk) return 0;   /* r3.753.0：鎖定的任何入口都不分解 */ const g = R.value(it); d.bag.splice(i, 1); d.gold += g; G.SAVE.markDirty(); return g; },
    salvageBelow(q) { const d = R.d(); let g = 0; d.bag = d.bag.filter(it => { if (it.q <= q && !it.set && !it.lk) {   /* r3.147.0：鎖定的不分解 */ g += R.value(it); return false; } return true; }); d.gold += g; G.SAVE.markDirty(); return g; },
    /* 敵人死亡結算 */
    onKill(e) { const lv = e.lv || 1, xl = e.xlv || lv, d = R.d();
      R.gainExp(Math.round((10 + xl * 6) * (1.2 + xl / 200)));   /* r3.568：野外擊殺經驗 ×(1.2＋等級/200)（Lv12 約 ×1.26、Lv44 ×1.42、Lv80 ×1.6）：章節等級連續打怪約 7～12 分鐘升一級 */ G.WPN.gainProf(5 + lv);
      const S = R.S, sp = () => ({ x: e.x + (Math.random() - 0.5) * 40, y: e.y + (Math.random() - 0.5) * 14, t: 0 });
      G.LOOT.push(Object.assign(sp(), { kind: 'gold', v: Math.round((ri(3, 6) + lv * 2) * (1 + S.gf / 100)) }));          // 錢：必掉
      if (Math.random() < 0.5) { const keys = Object.keys(MATS), ml = G.SC.def.mats && G.SC.def.mats.length ? G.SC.def.mats : keys, m = ml[ri(0, ml.length - 1)];
        G.LOOT.push(Object.assign(sp(), { kind: 'mat', id: m, n: ri(1, 2) })); }                                            // 素材：50%
      if (Math.random() < 0.06 * (1 + S.mf / 100)) G.LOOT.push(Object.assign(sp(), { kind: 'item', it: R.roll(lv, G.SC.def.region || 'wind') }));   // 裝備：6%×寶物發現
      const c = d.comp.shiro; if (c && G.SAVE.data.flags.shiroJoin) { c.exp += 6 + lv * 3; while (c.exp >= need(c.lv)) { c.exp -= need(c.lv); c.lv++; } } }
  };
  G.LOOT = [];
})();
