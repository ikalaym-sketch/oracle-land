/* ==========================================================================
 * 神諭之地 — 07_rpg.js
 * 版本    : r3.897.0  (2027-01-03)　鐵心磨刀石重排：第一次只看刀、交石頭給鐵心本人、刀只給一次、鍛冶舖只開一次；野外圖看板精英與討伐不再被清掉或出不來；任務牌子一直在要找的人頭上；不撓、剛勁、療傷、五行數值修正
 * 舊版    : r3.896.0  (2027-01-03)　修練與天命重新規劃：基礎、進階、輔助、身法、天命各 10 項，舊點數退回，巔峰每級多 1 點技能點；進階頁也有圓圈；跳過鍵只在說話時出現；回到標題的確認畫面修正
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 等級、裝備、難度與平衡
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *             80　07_rpg
 *            750　73_diff
 *           1190　122_bal
 *           1290　133_bal10
 *           1650　179_eqgrow
 *           1710　186_tune
 *           2660　284_balance
 * ========================================================================== */

/* ■ 07_rpg
 * 說明    : 成長與裝備——等級／經驗／技能點、6 部位裝備、96 件模板（6 部位×16）、6 品質、8 套裝、隨機詞綴、
 *           掉落（經驗・錢・裝備）、背包、10 種武器資料、打刀四招、夥伴名冊。
 *           屬性只在「裝備／升級／學技」時重算一次並快取（G.RPG.S），戰鬥中不重算。
 *           存檔：S.rpg；只 markDirty，由換場景／對話結束／關選單時統一寫入。
 */
G.MOD(80, '07_rpg', (function () {
  'use strict';
  const QUAL = [
    { n: '凡品', c: '#cfc8bb', m: 1.00, aff: 0, w: 55 }, { n: '良品', c: '#86cf8f', m: 1.22, aff: 1, w: 28 },
    { n: '精品', c: '#6fb0f0', m: 1.50, aff: 2, w: 12 }, { n: '稀品', c: '#c095f0', m: 1.85, aff: 3, w: 2 },
    { n: '傳說', c: '#f0ad52', m: 2.30, aff: 4, w: 0.4 }, { n: '神話', c: '#f0624f', m: 2.90, aff: 5, w: 0.05 }];   /* r3.794.0：稀品 4→2、傳說 0.9→0.4、神話 0.1→0.05 */
  const SLOT = ['weapon', 'head', 'body', 'hands', 'feet', 'charm'];
  const SLOTN = { weapon: '武器', head: '頭', body: '胴', hands: '手', feet: '足', charm: '御守' };
  const GLYPH = { weapon: '刀', head: '兜', body: '胴', hands: '手', feet: '足', charm: '守' };
  const NAMES = G.DATA['07_rpg'].NAMES;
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
  const SETS = G.DATA['07_rpg'].SETS;
  const COMP = [
    { id: 'shiro', n: '白丸', who: '石狛犬・神社守門者', ch: 1, face: 'face_shiro', d: '守門的石狛犬，鼻子比誰都靈。會自動撲咬附近的敵人。', sk: [['石牙', '每 4 秒撲咬附近敵人'], ['守門吠', '（Lv5）低吼吸引敵人注意'], ['嗅跡', '找出藏起來的線索']] },
    { id: 'hayate', n: '颯', who: '天狗弓手', ch: 2 }, { id: 'kuzuha', n: '葛葉', who: '狐巫女', ch: 3 },
    { id: 'ibaraki', n: '茨木童子', who: '背著債的鬼', ch: 6 }, { id: 'shion', n: '汐音', who: '人魚', ch: 10 },
  ];   // r3.10.0 河童／鎌鼬／雷獸的特殊招募已取消

  const rnd = G.FN.rnd, ri = (a, b) => Math.floor(rnd(a, b + 1));
  const need0 = lv => Math.round(40 * Math.pow(lv, 1.6));
  const XPK = 1 / 0.6;   /* r3.506.0：整體升級速度 ×0.6（改成所需經驗 ÷0.6，獲得數字照舊顯示） */
  const need = lv => Math.round(XPK * 40 * Math.pow(lv, 1.6) * (lv > 20 ? 1 + (lv - 20) * 0.025 : 1) * (lv < 20 ? 1 + (20 - lv) * 0.1 : 1));   /* r3.469.0：1～19 級升級需求提高（1 級 ×2.9 → 19 級 ×1.1） */   // r3.400.0：Lv21 起每級多 2.5%（Lv50 累計約 1.4 倍）
  let uid = 1;
  const needP = pk => Math.round(XPK * need0(100) * (1 + 0.03 * pk));   // r3.54.0 巔峰等級：Lv100 後每級所需經驗
  const R = G.RPG = { RT, rtPer, rtDR, rtPct: (v, lv) => (v || 0) / rtPer(lv || (R.d() || {}).lv), MATS, QUAL, SLOT, SLOTN, GLYPH, TPL, AFF, AFB, affVal, affBase, STATN, SETS, COMP, need, needP, needNow: () => { const d = R.d(); return d.lv >= 100 ? needP(d.pk || 0) : need(d.lv); }, S: null,
    fresh() { return { lv: 1, exp: 0, gold: 0, sp: 2, tr2: 1, qi: 0, weapon: 'katana', wp: { katana: { lv: 1, exp: 0 } }, wsk: {}, wslot: {}, eq: { weapon: R.make(0, 0, 1, [], null) }, bag: [], bagMax: 60, mats: {}, keys: {}, comp: { shiro: { lv: 1, exp: 0 } }, uid: 2 }; },
    d() { return G.SAVE.data ? G.SAVE.data.rpg : null; },   /* r3.564：開機時 09_main 最後才讀存檔，之前的計時器先回空（13 curId 等都會處理空值） */
    make(tid, q, lv, aff, set) { const o = { u: uid++, t: tid, q, lv, aff, set, bv: Math.round((0.75 + Math.random() * 0.5) * 100) / 100 };   /* r3.506.0：bv＝基礎值 ±25%（舊裝備沒有＝1） */ try { const d = G.SAVE.data && G.SAVE.data.rpg; if (d) d.uid = uid; } catch (x) {} return o; },   /* r3.461.0：每次產生都記下編號（原本只在放進背包時記，直接塞進背包的獎勵裝備重開後會撞號） */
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
      let pu = 0; while (d.lv >= 100 && d.exp >= needP(d.pk || 0)) { d.exp -= needP(d.pk || 0); d.pk = (d.pk || 0) + 1; d.pp = (d.pp || 0) + 1; d.sp += 1; pu = 1; }   // r3.99.0：巔峰等級改給巔峰點數 +1（126_peak）
      if (pu && !up) { R.recalc(); G.H.hp = G.H.hpMax; G.UI.banner('巔峰等級　' + d.pk, '巔峰點數 +1　技能點 +1'); G.FX.push({ k: 'lvup', x: G.H.x, y: G.H.y, t: 0, life: 60 }); }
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
}));

/* ■ 73_diff
 * 說明    : 全遊戲難度（主線／野外／頭目都套用；副本、合戰的難度疊在上面）。
 *           ┌──────┬──────┬──────┬──────┬──────────┬──────────┬──────┬────────────┬──────────────┐
 *           │ 難度 │ 生命 │ 攻擊 │ 防禦 │ 敵人動作 │ 精英     │ 經驗 │ 稀品以上   │ 頭目         │
 *           │ 輕鬆 │ ×0.7 │ ×0.6 │ ×0.7 │ 慢 30%   │ 少（半數變一般） │ ×1 │ —     │ —            │
 *           │ 普通 │ ×1   │ ×1   │ ×1   │ 照舊     │ 照舊     │ ×1   │ —          │ —            │
 *           │ 困難 │ ×1.4 │ ×1.3 │ ×1.3 │ 快 15%   │ 8% 變精英│ ×1.3 │ +10%       │ —            │
 *           │ 修羅 │ ×3   │ ×2   │ ×2   │ 快 25%   │ 15% 變精英│ ×1.6 │ +15%      │ 血量首次 <25% 回滿一次 │
 *           │ 無間 │ ×8   │ ×4   │ ×4   │ 快 35%   │ 全部精英 │ ×2   │ +20%       │ 回滿一次＋無間招式 │
 *           └──────┴──────┴──────┴──────┴──────────┴──────────┴──────┴────────────┴──────────────┘
 *           ・修羅：以困難通關後開放；無間：以修羅通關後開放（r3.89.0）。設定頁切換，頭目戰中不能切。
 *           ・敵人動作快慢＝每隻敵人（含頭目）每幀的行動次數累加（0.7／1.15／1.25／1.35），移動與出招一起變。
 *           ・HUD 左上顯示「敵 Lv・難度」，副本另有難度時顯示「＋副本難度」。
 * 存檔    : save.gdiff（0～4，預設 1＝普通）、flags.clear_shura（修羅通關）、flags.clear_d0～clear_d4（各難度通關，r3.89.0）。
 * 依賴    : 03_actors（spawnOni、oniStep）、26_boss（start、單位）、07_rpg（roll、onKill、QUAL）、16_growth（設定頁 G.SET_EXTRA）、04_ui（HUD）、70_ending。
 */
G.MOD(750, '73_diff', (function () {
  'use strict';
  const R = G.RPG, F = G.FN.flags;
  const DF = G.GDIFF = G.DATA['73_diff'].GDIFF;
  const gi = () => { const v = G.SAVE.data.gdiff; return v === undefined ? 1 : v; }, cur = () => DF[gi()];
  /* r3.89.0：各難度通關旗標 clear_d0～clear_d4（通關某難度＝該難度與以下都算通關）；修羅＝以困難通關、無間＝以修羅通關。
     舊存檔：gameClear 視為普通通關；clear_shura 視為修羅通關；已經選在修羅以上的存檔保持可選。測試模式（解鎖）全部開放。 */
  const cleared = i => !!F()['clear_d' + i] || (i <= 1 && !!(F().gameClear || F().everClear)) || (i <= 3 && !!F().clear_shura);
  const open = i => i <= 2 || (G.CHEAT && G.CHEAT.on.unlock) || gi() >= i || cleared(i - 1);
  const NEED = ['', '', '', '以困難難度通關後開放', '以修羅難度通關後開放'];
  G.GDIFF.cur = cur; G.GDIFF.i = gi;
  function elite(e) { if (e.elite || e.bb || e.boss) return; e.elite = '精英'; e.hp = e.hpMax = Math.round(e.hpMax * 3); e.atk = Math.round(e.atk * 1.3); e.ratio = (e.ratio || 1) * 1.15; }
  function scale(e, d) { if (!e || e._gd) return; e._gd = 1; e.hp = e.hpMax = Math.max(1, Math.round(e.hpMax * d.hp)); e.atk = Math.max(1, Math.round(e.atk * d.atk)); e.def = (e.def || 0) * d.def; }
  /* ---------- 一般敵人 ---------- */
  const sp0 = G.spawnOni; G.spawnOni = function () { const e = sp0.apply(this, arguments); if (!e || e.train) return e; const d = cur();
    G.STORY.later(1, () => { if (e._gd) return; if (d.el >= 1) elite(e); else if (d.el > 0 && !e._nel && ((G.SC.def && G.SC.def.lv) || 1) >= 10 && Math.random() < d.el) elite(e);   /* r3.225.0：隨機精英機率減半以上；第 1 章（地圖 Lv10 以下）不出隨機精英 */ else if (d.el < 0 && e.elite && !e.boss && Math.random() < -d.el) { e.hp = e.hpMax = Math.round(e.hpMax / 3); e.atk = Math.round(e.atk / 1.3); e.elite = null; } scale(e, d); });   // 等其他模組把精英設定好再套
    return e; };
  /* ---------- 頭目 ---------- */
  const B = G.BOSS;
  if (B && B.start) { const bs0 = B.start; B.start = function (id, o) { const d = cur(); o = Object.assign({}, o || {}); if (d.inf || d.rage) o.diff = Math.max(o.diff || 0, 3);   /* r3.581.0：修羅也開放「修羅大招」（原本只有無間才有的四階招） */
      const enc = bs0.call(this, id, o); if (enc && enc.units) for (const u of enc.units) scale(u, d); return enc; }; }
  /* ---------- 動作快慢、頭目回滿 ---------- */
  /* r3.96.0：修羅／無間頭目 30% 狂暴（攻擊 ×1.25、動作 +15%、出招間隔 ×0.7）；無間頭目 50% 第二型態（出招間隔 ×0.85，並已使出全部招式）。
     前搖不受影響（123_btempo 以 G.BT.sp(e) 補償）。 */
  const isB = e => e.bb || e.boss;
  function phase(e, d) { if (!isB(e) || e.st === 'dead' || !(e.hp > 0) || e.doll) return; const nm = e.name || '頭目';
    if (d.form2 && !e._f2 && e.hp < e.hpMax * 0.5) { e._f2 = 1; if (e.enc) e.enc._f2 = 1; G.UI.banner(nm + '　第二型態', '出招更頻繁'); G.SC.shake = 7; }
    if (d.rage && !e._rage && e.hp < e.hpMax * 0.3) { e._rage = 1; e.atk = Math.round(e.atk * 1.25); if (e.enc) e.enc._rage = 1; G.SC.shake = 8; }
    }   /* r3.885.0：出招間隔統一在 26_boss encStep 算（原本這裡每格蓋回去，剩兩成五血的加快沒有作用） */
  G.GDIFF.spOf = e => cur().sp * (e && e._rage ? 1.15 : 1) * (e && e._lo && e.enc && !(G.TK && G.TK.LIVE && G.TK.LIVE.on) ? [1, 1.2, 1.4][e._lo] : 1);
  const st0 = G.oniStep; G.oniStep = function (e) { const d = cur(); if (d.rage) phase(e, d); const sp = G.GDIFF.spOf(e); if (sp === 1 || (e.mv && e.mv.t >= (e.mv.W || 0) && G.FOEAI && G.FOEAI.GAPM && G.FOEAI.GAPM.has(e.mv.k))) return st0(e);   /* r3.289.0：突進移動中不套難度加速 */
    e._sp = (e._sp || 0) + sp; let n = 0; while (e._sp >= 1 && n < 2) { e._sp -= 1; n++; st0(e); } };
  /* ---------- 經驗、稀品以上掉率 ---------- */
  const k0 = R.onKill.bind(R); R.onKill = function (e) { const n0 = G.LOOT.length; k0(e); const d = cur();
    if (e && d.exp !== 1) R.gainExp(Math.round((10 + (e.lv || 1) * 6) * (d.exp - 1)));
    if (d.gold !== 1) for (let i = n0; i < G.LOOT.length; i++) { const L = G.LOOT[i]; if (L && L.kind === 'gold') L.v = Math.max(1, Math.round(L.v * d.gold)); } };   // r3.96.0：錢倍率
  const rl0 = R.roll.bind(R); R.roll = function (lv, region) { const d = cur(); lv = Math.max(1, (lv || 1) + (d.dlv || 0));   // r3.96.0：掉落等級加成
    if (!d.rare) return rl0(lv, region); const Q = R.QUAL, w0 = Q.map(q => q.w);
    for (let i = 3; i < Q.length; i++) Q[i].w = w0[i] * (1 + d.rare); try { return rl0(lv, region); } finally { Q.forEach((q, i) => { q.w = w0[i]; }); } };
  /* ---------- 通關記錄：修羅通關開放無間 ---------- */
  /* r3.96.0：本輪最低難度（flags.runMin）：本輪曾經切到的最低難度；通關以它為準 */
  const runMin = () => { const f = F(); if (f.runMin === undefined) f.runMin = gi(); return f.runMin; };
  const end0 = () => { const i = Math.min(gi(), runMin()); for (let k = 0; k <= i; k++) F()['clear_d' + k] = 1; if (i >= 3) F().clear_shura = 1; G.SAVE.markDirty(); };
  (function wait() { if (G.MAIN && G.MAIN.end) { const e0 = G.MAIN.end; G.MAIN.end = function () { end0(); return e0.apply(this, arguments); }; } else setTimeout(wait, 20); })();   // 結局開始時記錄
  /* ---------- 設定頁 ---------- */
  /* r3.89.0：5 個難度輪流顯示（含未開放）；未開放的只顯示條件、不套用，再按一次往下一個 */
  let vi = -1, viT = 0;
  G.SET_EXTRA = (G.SET_EXTRA || []).concat([() => { if (vi >= 0 && G.t - viT > 240) vi = -1; const v = vi >= 0 ? vi : gi(), lk = !open(v);   // 停在未開放的選項 4 秒後自動回到目前難度
    const rm = runMin(); return ['難度', DF[v].n + (lk ? '　未開放' : ''), () => { if (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) { G.UI.toast('頭目戰中不能切換難度'); return; }
      const i = ((vi >= 0 ? vi : gi()) + 1) % 5, d = DF[i]; vi = i; viT = G.t;
      if (!open(i)) { G.UI.toast(d.n + '：' + NEED[i]); return; }
      vi = -1; const rm = runMin(); G.SAVE.data.gdiff = i; if (i < rm) F().runMin = i; G.SAVE.markDirty();
      G.UI.toast('難度：' + d.n + '　' + d.t + (i < rm ? '　本輪以「' + d.n + '」計算' : '')); }, 'ico_diff_' + ['easy', 'normal', 'hard', 'shura', 'mugen'][v]]; }]);
  /* r3.96.0：無間回復 −15%（藥水；吸血上限在 122_bal） */
  (function hq() { const S = G.SHOP; if (!S || !S.quick) return G.WAIT(hq, 50); const q0 = S.quick; S.quick = function () { const h0 = G.H.hp, r = q0.apply(this, arguments), k = cur().healK || 1;
      if (k < 1 && G.H.hp > h0) G.H.hp = Math.round(h0 + (G.H.hp - h0) * k); if (G.H.hp > h0 && G.AFX && G.AFX.lv) { const kq = G.HERO_H * G.SC.depth(G.H.y); G.AFX.lv('ring', G.H.x, G.H.y, { w: kq * 1.7, p: 'jade', tpf: 3, at: () => [G.H.x, G.H.y] }); }   /* 喝藥：腳下一圈綠光 */ return r; }; })();
  G.GDIFF.runMin = runMin;
  G.GDIFF.open = open; G.GDIFF.cleared = cleared;
}));

/* ■ 122_bal
 * 說明    : 平衡第 1 步＋進階修煉補完。
 *           ・倒下規則（03_actors 呼叫 G.heroDown）：
 *             修練「復甦」Lv1 以上＝每場戰鬥原地站起 1 次（生命 20%＋10%×等級；Lv5 另有 3 秒無敵＋震退）。
 *             沒有可用的站起＝小雪把你救回神社（生命全滿、沒有損失），頭目戰中斷，抵達後小雪關心對話。
 *             戰鬥計算：場上沒有活著的敵人、也沒有頭目戰，持續 5 秒＝離開戰鬥，站起次數重算；換地圖也重算。
 *             合戰、單挑照舊（由各自模組判輸）。
 *           ・吸血上限：每秒最多回復最大生命 4%；打頭目的吸血減半。
 *           ・閃避反擊（counter）：閃身／瞬步無敵中被攻擊＝完美閃避，自動反擊 100%＋25%×等級（冷卻 0.5 秒）；
 *             Lv5 反擊附帶暈眩 1 秒（頭目 0.5 秒）。
 *           ・破綻追擊（breach，取代切換斬）：對暈眩、破綻、昏眩中的敵人傷害 +6%×等級；Lv5 必定會心。
 *             舊存檔的切換斬點數自動轉到破綻追擊。
 * 依賴    : 03_actors（G.heroDown 掛點、oniStep、damageOni）、16_growth（GR.st、修練表）、26_boss（G.BOSS）、
 *           93_kassen（G.KASSEN.on）、94_gojo（G.DUEL.on）、05_dialog（G.DLG）。
 */
G.MOD(1190, '122_bal', (function () {
  'use strict';
(function () {
  const H = G.H, SC = G.SC;
  const tr = () => { const d = G.RPG && G.RPG.d && G.RPG.d(); if (!d) return {}; d.train = d.train || {}; return d.train; };
  const lv = id => tr()[id] || 0;
  const st = { revUsed: 0, calmT: 0, scene: null, rescue: 0, lsBud: 0, ctrCd: 0 };
  G.BAL = st;

  /* ---------- 舊存檔：切換斬 → 破綻追擊 ---------- */
  function migrate() { const t = tr(); if (t.switch) { t.breach = Math.min(5, (t.breach || 0) + t.switch); delete t.switch; G.SAVE.markDirty(); if (G.RPG.recalc) G.RPG.recalc(); } }

  /* ---------- 倒下 ---------- */
  const XUE = [
    G.LN('122_bal.1'),
    G.LN('122_bal.2'),
    G.LN('122_bal.3')];
  const BOSS_XUE = { who: 'xue', text: '那個對手還在原地等著。整理好裝備、想好對策，再去一次吧。' };
  function abortBoss() { const B = G.BOSS; if (!B || !B.enc) return false; const enc = B.enc; enc.done = true;
    G.E = G.E.filter(e => !enc.units.includes(e)); B.enc = null; ['fx', 'tg', 'zones', 'proj'].forEach(k => { if (B[k]) B[k].length = 0; }); return true; }
  G.heroDown = function () {
    if (G.KZA() || (G.DUEL && G.DUEL.on)) return false;           // 合戰、單挑：照舊判輸
    if (st.rescue) { H.hp = H.hpMax; return true; }
    if (G.CAMP && G.CAMP.on && G.CAMP.on.ph !== 'end') return G.CAMP.down();   /* 攻寨：退到寨子外面重來，不送回神社 */
    const L = lv('revive');
    st.calmT = 0;
    if (L > 0 && st.revUsed < (G.PEAK && G.PEAK.fl('tenacity') >= 10 ? 2 : 1)) { st.revUsed++;   /* 不撓 10 級：每場多站起 1 次 */ H.hp = Math.round(H.hpMax * (0.1 + 0.1 * L)); H.inv = Math.max(H.inv, L >= 5 ? 180 : 90);
      if (L >= 5) for (const e of G.E) if (e.st !== 'dead' && Math.hypot(e.x - H.x, e.y - H.y) < 200) e.kb = Math.sign(e.x - H.x || 1) * 12;
      G.UI.banner('復甦', st.revUsed < (G.PEAK && G.PEAK.fl('tenacity') >= 10 ? 2 : 1) ? '還能再站起 1 次' : '本場戰鬥的站起已用掉'); return true; }
    const boss = abortBoss(); H.hp = H.hpMax; H.inv = 240; H.act = null; H.st = 'idle';
    st.rescue = boss ? 2 : 1; G.UI.banner('倒下了……', '小雪趕來把你帶回神社');
    const xn = (G.D.scenes.hub_shrine.nodes || {}).xue_stand, xp = xn && G.SAVE.data.flags.prologue ? [880, 470] : (xn || [880, 470]);   // r3.323：68_xue 站位 [880,470]，面向左
    G.SC.trans = { t: 0, to: 'hub_shrine', at: [xp[0] - 90, xp[1] + 4] }; return true; };   /* r3.128.1：救回神社時出現在小雪面前（原本在鳥居後方入口） */

  /* ---------- 每格：戰鬥判定、抵達對話、吸血額度、反擊冷卻 ---------- */
  const hs0 = G.heroStep; G.heroStep = function () {
    if (st.scene !== SC.id) { st.scene = SC.id; st.revUsed = 0; st.calmT = 0; try { migrate(); } catch (x) { console.warn('bal migrate', x); } }   // 先判換圖，再跑本格（倒下在 hs0 內處理）
    hs0.apply(this, arguments);
    const fight = (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || G.E.some(e => e.st !== 'dead' && e.hp > 0 && !(e.delay > 0));
    if (fight) st.calmT = 0; else if (++st.calmT === 300) st.revUsed = 0;   // 離開戰鬥那一刻才重算
    const cap = H.hpMax * (di() >= 4 ? 0.025 : 0.04); st.lsBud = Math.min(cap, st.lsBud + cap / 60);
    if (st.ctrCd > 0) st.ctrCd--;
    bossRegen();
    if (st.rescue && SC.id === 'hub_shrine' && !SC.trans && G.mode === 'play' && !G.DLG.active()) {
      const list = XUE[Math.floor(Math.random() * XUE.length)].slice(); if (st.rescue === 2) list.push(BOSS_XUE); st.rescue = 0; H.hp = H.hpMax; H.face = 1; G.DLG.start(list, trainHint); } };
  /* r3.506.0：第一次被擊倒，小雪說完後，夥伴提起妖怪村東邊深谷的修練場（只一次） */
  function trainHint() { const f = G.SAVE.data.flags; if (f.trainHint) return; f.trainHint = 1; G.SAVE.markDirty();
    const y = (G.YOKAIMORE && G.YOKAIMORE.unlocked && G.YOKAIMORE.unlocked()), 蒼 = t => ({ who: 'soma', text: t }), go = y ? 蒼('……下次到妖怪村，去問問天狗長者吧。') : 蒼('妖怪村……總有一天，會有機會過去的。');
    const L = f.shiroJoin ? [...G.LN('122_bal.4'), go, ...G.LN('122_bal.5')]
      : [...G.LN('122_bal.6'), go, ...G.LN('122_bal.7')];
    G.STORY.later(30, () => G.DLG.start(L)); }

  /* ---------- 傷害：破綻追擊＋吸血上限 ---------- */
  const weak = e => e.stun > 0 || e.open > 0 || !!e.dizzy;
  let depth = 0;
  const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
    if (!e || e.st === 'dead') { if (!depth) G.DZ.reset(); return dm0.apply(this, arguments); }
    const party = opt && opt.party, B = lv('breach');
    if (!party && B && weak(e)) { G.DZ.add(0.06 * B); if (B >= 5) fc = true; }   // r3.94.0：增傷區
    const h0 = H.hp, eh0 = e.hp, bd = e.body, bh0 = bd && bd.hp; depth++; let r; try { r = dm0.call(this, e, mult, big, fc, opt); } finally { if (--depth === 0) G.DZ.reset(); }   // 最外層結束：清掉沒被用到的登記
    if (e.hp < eh0) e._hitT = G.t;   // 頭目回血計時
    if (bd && bd.hp < bh0) bd._hitT = G.t;   /* r3.625.0：分身／部位（八岐蛇頭）傷害轉到本體時，本體也算受擊；原本本體計時永遠停在開場 → 無間每秒回 3% → 八岐打不死 */
    const gain = H.hp - h0;
    if (gain > 0 && h0 > 0) { const want = gain * (e.boss || e.bb ? 0.5 : 1), ok = Math.min(want, st.lsBud); st.lsBud -= ok; H.hp = Math.min(H.hpMax, h0 + ok); }
    return r; };

  /* ---------- 修羅以上：頭目回血（r3.95.0） ----------
     頭目（bb／boss）10 秒沒受到傷害 → 每秒回 3% 最大生命；被打就重新計時。 */
  function bossRegen() { if (di() < 3 || !(G.t % 60 === 0)) return; const t = G.t;
    for (const e of G.E) { if (!(e.bb || e.boss) || e.doll || e.noRegen || e.st === 'dead' || !(e.hp > 0) || e.hp >= e.hpMax) continue;
      if (e._hitT === undefined) { e._hitT = t; continue; } if (t - e._hitT < 600) continue;
      const v = Math.min(e.hpMax - e.hp, Math.round(e.hpMax * 0.03)); e.hp += v;
      G.NUMS.push({ x: e.x, y: e.y - G.HERO_H * (e.size || e.ratio || 1) * SC.depth(e.y) - 6, v: '+' + v, heal: true, t: 0 }); } }
  /* ---------- 控制縮短與遞減（r3.94.0） ----------
     頭目／精英被暈眩、冰凍、定身（都寫在 e.stun）：時間依難度縮短；10 秒內同一隻第 2 次減半、第 3 次起免疫 3 秒。 */
  const CC_B = [0.15, 0.3, 0.45, 0.6, 0.75], CC_E = [0, 0.15, 0.25, 0.35, 0.45];
  const di = () => Math.max(0, Math.min(4, (G.GDIFF && G.GDIFF.i && G.GDIFF.i()) || 0));
  function ccWrap(e) { if (!e || e._ccw) return e; let v = e.stun || 0; e._ccw = 1;
    Object.defineProperty(e, 'stun', { configurable: true, enumerable: true, get: () => v,
      set(n) { n = +n || 0; if (e._ccRaw) { e._ccRaw = 0; v = n; return; }   // r3.104.0：破韌倒地不縮短（131_foes）
        if (n <= v + 1) { v = n; return; }   // 遞減／不變：照常
        const boss = e.bb || e.boss, elite = e.elite; if (boss && n < 1e8 && !((e._stunOK || 0) > (G.t || 0))) return;   /* r3.885.0：頭目只有破防會停（破防走 _ccRaw），暈眩、冰凍、定身一律無效 */ if (!boss && !elite) { v = n; return; }
        const t = G.t || 0; if ((e._ccImm || 0) > t) return;
        const c = e._cc && t - e._cc.t < 600 ? e._cc : (e._cc = { n: 0, t }); c.n++; c.t = t;
        if (c.n >= 3) { e._ccImm = t + 180; e._cc = null; return; }
        let k = 1 - (boss ? CC_B : CC_E)[di()]; if (c.n === 2) k *= 0.5;
        v = Math.max(v, Math.round(v + (n - v) * k)); } });
    return e; }
  const sp0 = G.spawnOni; G.spawnOni = function () { return ccWrap(sp0.apply(this, arguments)); };
  (function hookBoss() { const B = G.BOSS; if (!B || !B.start) return G.WAIT(hookBoss, 50); if (B.start._cc) return;
    const s0 = B.start; B.start = function () { const enc = s0.apply(this, arguments); if (enc && enc.units) enc.units.forEach(ccWrap); return enc; }; B.start._cc = 1; })();
  G.BAL.ccWrap = ccWrap;

  /* r3.848.0：閃避反擊改成「後之先」（342），不再自動反擊 */
  (function wait() { if (!G.SAVE || !G.SAVE.data || !G.RPG || !G.RPG.d) return G.WAIT(wait, 50); try { migrate(); } catch (x) { console.warn('bal migrate', x); } })();
})();

/* ===== r3.555 合併：原 123_btempo.js 全文（逐字搬入；載入位置緊鄰，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  /* 實測表：頭目 id → { 'actor:招式': [前搖格數 W, 傷害倍率, 有無危險區 1/0] }（r3.94.0 量測，普通難度、tk 前） */
  const TAB = G.DATA['122_bal'].TAB;
  const DK = [1.3, 1, 0.9, 0.8, 0.7];
  const di = () => Math.max(0, Math.min(4, (G.GDIFF && G.GDIFF.i && G.GDIFF.i()) || 0));
  const BT = G.BT = { TAB, DK, log: [], dk: () => DK[di()],
    sp: e => { if (G.GDIFF && G.GDIFF.spOf) return G.GDIFF.spOf(e) || 1; const c = G.GDIFF && G.GDIFF.cur && G.GDIFF.cur(); return c && c.sp > 0 ? c.sp : 1; },   // r3.96.0：含狂暴加速
    key: (e, m) => e.actor + ':' + m.k + (m.s && m.s.c ? ':' + m.s.c : ''),
    row(e, m) { const t = e.enc && TAB[e.enc.id]; return t ? t[BT.key(e, m)] : null; },
    big(e, m) { if (/ult|storm|mugen/.test(m.k)) return true; if (m.s) return (m.s.m || 0) >= 1.6 || !!m.s.ult; const r = BT.row(e, m); return !!(r && r[1] >= 1.6); },
    /* 目標預警秒數 */
    target(rawSec, big) { const fl = big ? 1.4 : 0.8, hard = big ? 0.9 : 0.5; return Math.max(Math.max(rawSec, fl) * BT.dk(), hard); } };

  (function hook() { const B = G.BOSS; if (!B || !B.api) return G.WAIT(hook, 50);
    B.onBegin = function (e, m) { m._big = BT.big(e, m); };
    B.onBegun = function (e, m) { if (!e.mv || e.mv !== m) return;
      let W = 0, legacy = 1; const r = BT.row(e, m);
      if (m.k === 'mini' && m.at > 0) W = m.at;
      else if (r && r[0] > 0) { W = r[0]; if (r[2] && e.enc && e.enc.tk0 < 1) legacy = 1 / e.enc.tk0; }
      if (!W) return;
      const T = BT.target(W / 60 * legacy, m._big), k = Math.min(1, W / (T * 60) / BT.sp(e));
      m._W = W; m._k = k; m._T = T; m._warn = m._big && !(r && r[2]) && m.k !== 'mini';
      BT.log.push([e.enc && e.enc.id, BT.key(e, m), W, +(W / 60 * legacy).toFixed(2), +T.toFixed(2), +k.toFixed(2), m._big ? 1 : 0]); if (BT.log.length > 200) BT.log.shift(); };
    /* 表上沒有的招（狂暴、第二型態新招）：第一次出手時記下前搖，之後就套用 */
    const hh0 = G.hurtHero; G.hurtHero = function (atk, sx) { const enc = B.enc;
      if (enc && !enc.done) { const u = enc.units.find(q => Math.abs(q.x - sx) < 0.01), m = u && u.mv;
        if (m && !m._lw && m.k !== 'mini' && m.t > 0) { m._lw = 1; const t = TAB[enc.id] || (TAB[enc.id] = {}), k = BT.key(u, m);
          if (!t[k]) t[k] = [m.t, +(atk / Math.max(1, u.atk)).toFixed(2), B.tg.some(q => q.e === u) ? 1 : 0]; } }
      return hh0.apply(this, arguments); };
    /* 沒有危險區的大招：前搖時頭上紅色「！」 */
    const d0 = G.drawOni; G.drawOni = function (e) { const r = d0.apply(this, arguments); const m = e && e.bb && e.mv;
      if (m && m._warn && m.t < m._W && e.st !== 'dead') { const s = G.SC.depth(e.y), y = e.y - G.HERO_H * (e.size || 1) * s - 14, a = 0.6 + 0.4 * Math.sin(G.t * 0.4);
        G.ctx.save(); G.ctx.globalAlpha = a; G.txt('！', e.x, y, 26 * s + 6, '#ff5a46', 'center', G.FONT_S, 900); G.ctx.restore(); }
      return r; };
  })();
})();
} catch (e) { console.error('122_bal 原123_btempo段', e); }
}));

/* ■ 133_bal10
 * 說明    : 平衡第 10 步：經驗依等級差、自動分解。
 *           ・經驗等級差（擊殺經驗，含難度加成）：
 *             敵人比主角高 → 每高 1 級 +3%，最多 +30%。
 *             敵人比主角低 10 級以上 → 第 10 級起每低 1 級 −10%，最低 10%（低 9 級以內不扣）。
 *           ・自動分解（選單 › 系統 › 設定「自動分解」：關／凡品／良品以下／精品以下）：
 *             撿到符合品質、沒有套裝的裝備直接換成錢（精品另給精煉石 1）；3 秒內合併成一則提示。
 *           ・另見：07_rpg 裝備 100 級以後每級 +1.2%；03_actors 傷害數字「萬」。
 * 存檔    : save.autoSalv（0～3）。
 * 依賴    : 07_rpg（onKill／gainExp／addItem／value／QUAL）、16_growth（設定頁 G.SET_EXTRA）、105_forge2（精煉石 rpg.fm.stone）。
 */
G.MOD(1290, '133_bal10', (function () {
  'use strict';
(function () {
  const R = G.RPG; if (!R) return;
  /* ---------- 經驗等級差 ---------- */
  function expK(elv) { const lv = (R.d() && R.d().lv) || 1, d = (elv || 1) - lv; if (d > 0) return 1 + Math.min(0.15, Math.round(d / 5) * 0.03);   /* r3.469.0：每 5 級一級距 +3%、上限 15% */ if (d <= -10) return Math.max(0.1, 1 - (-d - 9) * 0.1); return 1; }
  const k0 = R.onKill; R.onKill = function (e) { const k = e && !e.train ? expK(e.lv) * (1 + (G.INK && G.INK.expBonus ? G.INK.expBonus() : 0)) : 1; if (k === 1) return k0.apply(this, arguments);   /* r3.567：乘上連擊經驗加成 */
    const g0 = R.gainExp; R.gainExp = function (n) { return g0.call(R, Math.max(1, Math.round(n * k))); }; try { return k0.apply(this, arguments); } finally { R.gainExp = g0; } };
  /* ---------- 自動分解 ---------- */
  const AS = ['關', '凡品', '良品以下', '精品以下'], lvA = () => G.SAVE.data.autoSalv | 0;
  let acc = null;
  const ad0 = R.addItem; R.addItem = function (it) { const m = lvA(); if (!it || !m || it.set || it.lk || it.uq || it.kzg || it.q > m - 1) return ad0.apply(this, arguments);
    const g = R.value(it), d = R.d(); d.gold += g; let st = 0; if (it.q >= 2) { const f = d.fm || (d.fm = { stone: 0, guard: 0, luck: 0 }); f.stone = (f.stone || 0) + 1; st = 1; } G.SAVE.markDirty();
    if (!acc) { acc = { n: 0, g: 0, st: 0 }; setTimeout(() => { const a = acc; acc = null; if (a && a.n) G.UI.toast('自動分解 ' + a.n + ' 件　錢 +' + a.g + (a.st ? '　精煉石 +' + a.st : '')); }, 3000); }
    acc.n++; acc.g += g; acc.st += st; return true; };
  G.SET_EXTRA = (G.SET_EXTRA || []).concat([() => ['自動分解', AS[lvA()], () => { G.SAVE.data.autoSalv = (lvA() + 1) % 4; G.SAVE.markDirty(); G.UI.toast(lvA() ? '自動分解：' + AS[lvA()] : '自動分解：關'); }]]);
})();

/* ===== r3.555 合併：原 135_bal12.js 全文（逐字搬入；中間只有 134_econ，它不碰頭目目標選擇。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const H = G.H, gi = G.FN.diff;
  const glare = e => { if (gi() < 3 || !(e && (e.bb || e.boss))) return false; const ph = (G.t + (e.idx || 0) * 97) % 540; if (ph === 0 && e.st !== 'dead') G.NUMS.push({ x: e.x, y: e.y - G.HERO_H * (e.size || e.ratio || 1) * G.SC.depth(e.y) - 16, v: '怒視', t: 0, col: '#ff7a5a' }); return ph < 180; };
  (function hook() { const PY = G.PARTY; if (!PY || !PY.targetOf) return G.WAIT(hook, 80); if (PY.targetOf._glare) return;
    const t0 = PY.targetOf; PY.targetOf = function (e) { return glare(e) ? H : t0.apply(this, arguments); }; PY.targetOf._glare = 1; })();
})();
} catch (e) { console.error('133_bal10 原135_bal12段', e); }
}));

/* ■ 179_eqgrow
 * 內容    : ・需求等級：掉落等級與數值算法不變；放進背包時記下 it.rq＝當下主角等級（不超過款式原本需求）。舊存檔背包、身上的裝備一次補記。
 *           ・名物：主角等級＋難度加成（同掉落）高於物品等級時自動成長（詞條等比例放大、款式換到該等級的階級）；靈紋、強化、鑲嵌、鎖定都保留。
 *           ・長生勾玉（秘法）：鑲在哪件裝備，那件就隨主角等級成長（上限＝主角等級）。不會隨機掉落：隱藏王第一次擊敗必得，之後 5%。
 * 存檔    : 物品 it.rq；rpg.rqMig（補記一次）；flags.seichoFirst。
 * 依賴    : 07_rpg（addItem／TPL／recalc／reqOf）、100_meibutsu（名物 it.uq）、118_progress（高階款式）、129_magatama（rollGem／give）、26_boss（onEnd）。
 */
G.MOD(1650, '179_eqgrow', (function () {
  'use strict';
  const R = G.RPG; if (!R || !R.TPL) return;
  const T = R.TPL, d = () => R.d(), F = G.FN.flags;
  /* ---------- 需求等級 ---------- */
  const setRq = it => { if (!it || it.rq != null) return; const t = T[it.t]; if (!t) return; it.rq = Math.min(t.req || 1, Math.max(1, d().lv || 1)); };
  const ai0 = R.addItem.bind(R); R.addItem = function (it) { try { setRq(it); } catch (x) {} return ai0(it); };
  function migrate() { const r = d(); if (!r || r.rqMig) return; r.rqMig = 1; for (const it of (r.bag || []).concat(R.SLOT.map(s => r.eq && r.eq[s]).filter(Boolean))) setRq(it); G.SAVE.markDirty(); }
  /* ---------- 成長 ---------- */
  const f = lv => 1 + lv * 0.18;
  const di = G.FN.diff, off = () => [-3, 0, 5, 12, 20][di()] || 0;
  const hasSeicho = it => (it.sock || []).some(g => g && g.k === 'seicho');
  function tplFor(it, lv) { const t0 = T[it.t]; if (!t0 || t0.jingi) return it.t; const L = T.filter(x => x.slot === t0.slot && !x.jingi && (x.req || 1) <= lv && x.tier >= t0.tier); if (!L.length) return it.t;
    const top = Math.max(...L.map(x => x.tier)); if (top === t0.tier) return it.t; const C = L.filter(x => x.tier === top); const par = it.uq ? 1 : it.t % 2; return (C.find(x => x.id % 2 === par) || C[0]).id; }
  function grow(it, lv) { if (!it || lv <= (it.lv || 1)) return false; const k = f(lv) / f(it.lv || 1);
    void k; if (it.l0) { scale(it, Math.min(it.lv || 1, it.l0), Math.min(lv, it.l0)); if (lv >= it.l0) { delete it.l0; delete it.sc; } } it.t = tplFor(it, lv);   /* r3.506.0：詞條固定在取得時（不隨等級成長），只長基礎值與款式 */ it.lv = lv; it.rq = Math.min(T[it.t].req || 1, d().lv || 1); return true; }
  /* 轉生（主角回到 1 級）：名物、軍功裝備也跟著降回目前等級，再一起長回來。款式換回那個等級穿得上的同一部位（原本停在轉生前的等級，需求等級太高穿不上） */
  /* 詞條也照等級降，長回取得時的等級就跟原本一樣（不會超過）：it.l0＝原本等級，it.sc＝每條詞條對該等級基本值的倍率與上次算出的值（中途洗過的詞條，從洗出來的值重新算） */
  function scale(it, from, to) { const L = (it.aff || []).concat(it.affX ? [it.affX] : []), ab = R.affBase; if (!ab) return; const s0 = it.sc || []; it.sc = L.map((a, i) => { const p = s0[i], r = p && p[0] === a[0] && p[2] === a[1] ? p[1] : a[1] / (ab(a[0], from) || 1), v = Math.round(r * ab(a[0], to) * 10) / 10; a[1] = v; return [a[0], r, v]; }); }
  function fit(it, lv) { const t0 = T[it.t]; if (!t0) return false; lv = Math.max(1, lv); if (!it.l0) it.l0 = it.lv; scale(it, Math.min(it.lv, it.l0), lv); let t = t0; if (!t0.jingi) { const L = T.filter(x => x.slot === t0.slot && !x.jingi && (x.req || 1) <= lv && !(x.uq && !t0.uq)); if (L.length) { const top = Math.max(...L.map(x => x.tier)), C = L.filter(x => x.tier === top), par = it.uq ? 1 : it.t % 2; t = C.find(x => x.id % 2 === par) || C[0]; } }
    it.t = t.id; it.lv = lv; it.rq = Math.min(t.req || 1, d().lv || 1); return true; }
  function pass() { const r = d(); if (!r || !r.bag) return; const L = R.effLv ? R.effLv() : (r.lv || 1),   /* r3.268.0：名物成長看有效等級 */ eq = R.SLOT.map(s => r.eq && r.eq[s]).filter(Boolean); let ch = 0, eqc = 0;
    for (const it of eq.concat(r.bag)) { const tgt = it.uq ? L + off() : (it.kzg || it.shin) ? L : hasSeicho(it) ? L : 0;   /* r3.312.0：軍功裝備、真・三神器跟著主角成長 */ if (tgt && ((it.lv || 1) > tgt + 25 ? fit(it, tgt) : grow(it, tgt))) { ch++; if (eq.includes(it)) eqc++; } }
    if (ch) { if (eqc) R.recalc(); G.SAVE.markDirty(); if (pass.lv && L > pass.lv) G.UI.toast('名物、長生裝備成長了　' + ch + ' 件'); } pass.lv = L; }
  setInterval(() => { try { if (G.mode === 'play' && G.SAVE && G.SAVE.data) { migrate(); pass(); } } catch (x) { console.warn('eqgrow', x); } }, 1500);
  /* ---------- 長生勾玉：隱藏王掉落 ---------- */
  (function hk(n) { n = n || 0; const B = G.BOSS, M = G.MAGA; if (!B || !B.onEnd || !M || !M.rollGem || !M.give) { if (n < 200) setTimeout(() => hk(n + 1), 150); return; }
    const oe0 = B.onEnd; B.onEnd = function (enc) { const r = oe0 && oe0.apply(this, arguments); try { if (enc && /^h_/.test(enc.id || '') && !(G.KASSEN && G.KASSEN.c)) {
        const first = !F().seichoFirst; if (first || Math.random() < 0.05) { F().seichoFirst = 1; const g = M.rollGem(Math.max(d().lv || 1, enc.lv || 1), { boss: 1 }); g.k = 'seicho'; g.a = (g.a || []).slice(0, 1);
          G.STORY.later(120, () => { M.give(g); G.UI.banner('長生勾玉', '鑲在裝備上，那件裝備就會隨你的等級成長'); }); G.SAVE.markDirty(); } } } catch (x) { console.warn('seicho', x); } return r; }; })();
}));

/* ■ 186_tune
 * 內容    : ・會心傷害隱藏上限 250%（主角與夥伴；畫面上的數值也會停在 250%）。
 *           ・主角承傷的防禦常數改看有效等級（本級＋巔峰）：60＋9×（有效等級−1）。
 *           ・敵人倍率（只在困難／修羅／無間）：巔峰 300 以下用基準值，之後每 50 巔峰一階往上加。
 *               血量　一般 0.3／0.27／0.2（每階 +0.1）　精英 2.6／3.5／3.5（每階 +0.33）　頭目 2.7／3／3.6（每階 +0.08）　（實測校正）
 *               攻擊　一般 ×2（每階 +0.1）　精英 ×3（每階 +0.15）　頭目 ×3（每階 +0.15）
 *             目標（巔峰 300 滿配）：困難 3 刀／30 秒／1.5 分，修羅 4 刀／1 分／2.5 分，無間 5 刀／2 分／約 5 分。
 * 依賴    : 07_rpg（recalc／S）、03_actors（DEFK、oniStep）、73_diff（e._gd、精英）、26_boss（B.start）、118_progress（R.effLv）。
 */
G.MOD(1710, '186_tune', (function () {
  'use strict';
  const R = G.RPG, CAP = 250;   /* r3.832.0：200 → 250 */
  const gi = G.FN.diff, pk = () => (R.d() && R.d().pk) || 0, eff = () => (R.effLv ? R.effLv() : (R.d().lv || 1));
  /* 困難 2、修羅 3、無間 4 */
  const HP = { n: [0.3, 0.27, 0.2, 0.1], e: [2.6, 3.5, 3.5, 0.33], b: [2.7, 3, 3.6, 0.08] }, AT = { n: [2, 2, 2, 0.1], e: [3, 3, 3, 0.15], b: [3, 3, 3, 0.15] };
  const step = () => Math.max(0, Math.floor((pk() - 300) / 50));
  const mul = (T, k) => { const i = gi(); if (i < 2) return 1; const r = T[k]; return r[i - 2] + r[3] * step(); };
  /* r3.309.0：真・三神器突破會心傷害上限（只算主角）：身上穿 1 件 310%、2 件 370%（御守只有一格，最多穿 2 件）；三件都喚醒過再 +80% */
  const jg = it => it && it.shin && R.TPL[it.t] && R.TPL[it.t].jingi;
  const capJ = () => (G.GROW && G.GROW.JX && G.GROW.JX.critD) || 0;   /* r3.389.0：職業的會心傷害另外突破上限（243） */
  const capH = () => capJ() + capH0();
  const capH0 = () => { const d = R.d && R.d(); if (!d || !d.eq) return CAP; let n = 0; for (const it of Object.values(d.eq)) if (jg(it)) n++; if (!n) return CAP;
    const own = new Set(); for (const it of (d.bag || []).concat(Object.values(d.eq))) if (jg(it)) own.add(R.TPL[it.t].jingi); return CAP + [0, 60, 120][Math.min(2, n)] + (own.size >= 3 ? 80 : 0); };
  G.TUNE = { CAP, capH, mul: (k, w) => mul(w === 'atk' ? AT : HP, k) };
  /* ---------- 會心傷害上限 ---------- */
  (function hkR(n) { n = n || 0; if (!R.recalc || !R.effLv) { if (n < 400) setTimeout(() => hkR(n + 1), 50); return; }
    const rc0 = R.recalc; R.recalc = function () { const r = rc0.apply(this, arguments); const S = R.S; const cap = capH0(); if (S && S.critD > cap) { S.critD0 = S.critD; S.critD = cap; } return r; };
    try { R.recalc(); } catch (x) {} })();
  (function hkD() { if (!G.damageOni) return G.WAIT(hkD, 50); const d0 = G.damageOni; G.damageOni = function (e, m, big, fc, opt) {
      if (opt && opt.party && opt.critD > CAP) arguments[4] = Object.assign({}, opt, { critD: CAP });   /* 夥伴 */
      const BF = G.BUFF, S = R.S; if (!(opt && opt.party) && S && BF && BF.get && BF.get('critD') && S.critD + BF.get('critD') > capH()) { const c0 = S.critD; S.critD = capH() - BF.get('critD'); try { return d0.apply(this, arguments); } finally { S.critD = c0; } }
      return d0.apply(this, arguments); }; })();
  /* ---------- 主角防禦常數 ---------- */
  /* r3.846.0：只看本級。原本連巔峰一起算，巔峰越高，同樣的防禦擋得越少（天下爭霸的仗照舊） */
  G.DEFK = () => 60 + 9 * ((G.TK && G.TK.KZ && (G.TK.KZ.on === true || G.TK.KZ.c) ? eff() : Math.max(1, (R.d() && R.d().lv) || 1)) - 1);
  /* ---------- 敵人倍率 ---------- */
  const skip = e => !e || e.hwObj || e.kz || e.train || e.ally || e.wo === 'hw';
  function tune(e, kind) { if (e._t4 || skip(e)) return; e._t4 = 1; return;   /* r3.805.0：停用——困難以上的血攻倍率已由 284 等級倍率＋減傷負責，再疊會變成雜兵一刀、精英幾十刀 */ if (gi() < 2) return;
    const h = mul(HP, kind), a = mul(AT, kind), r = e.hpMax > 0 ? e.hp / e.hpMax : 1;
    e.hpMax = Math.max(1, Math.round(e.hpMax * h)); e.hp = Math.max(1, Math.round(e.hpMax * r)); e.atk = Math.max(1, Math.round(e.atk * a)); e._tk = kind; }
  const kindOf = e => e.bb || e.boss || e.wb ? 'b' : e.elite ? 'e' : 'n';
  (function hkO() { if (!G.oniStep) return G.WAIT(hkO, 50); const os0 = G.oniStep; G.oniStep = function (e) { if (e && !e._t4 && (e._gd || e.bb || e.boss) && e.st !== 'dead') tune(e, kindOf(e)); return os0.apply(this, arguments); }; })();
  (function hkB(n) { n = n || 0; const B = G.BOSS; if (!B || !B.start) { if (n < 400) setTimeout(() => hkB(n + 1), 50); return; }
    const bs0 = B.start; B.start = function () { const enc = bs0.apply(this, arguments); try { if (enc && enc.units) enc.units.forEach(u => tune(u, 'b')); } catch (x) { console.warn('tune', x); } return enc; }; })();
}));

/* ■ 284_balance
 * 說明    : 一、標準主角表 STD：每個等級「一般玩家的裝備」（照遊戲實際掉落規則，依該等級前後打怪掉到的件數、每部位取最好的一件，15 次取中位數），
 *               主角的攻擊、生命、減傷（def/(def+DEFK)）。量測腳本：scratchpad stdhero.js（改掉落或裝備後重跑、貼回 STD）。
 *           二、雜兵契約（普通難度、同等級、標準主角）：普通攻擊 5 下打死、被打一下扣 7%。
 *               雜兵血量 ＝ 5 × 標準攻擊 × 1.4（實測普通攻擊平均倍率，含暴擊）×（1 − 基礎減傷）÷ EHP（03 再乘 EHP）。
 *               雜兵攻擊 ＝ 0.07 × 標準生命 ÷（1 − 主角減傷）。各族群（131 CLS）、大小、精英、頭目倍率照舊另乘。
 *               G.LVS（敵人、合戰士兵、英靈、守軍共用的成長曲線）改成照這張表，兩邊一起對齊。
 *           三、敵人減傷 ＝ 等級基礎（1 級 10% → 100 級 30% → 300 級 50%，之後 50%）＋ 難度（輕鬆 −5／普通 0／困難 +10／修羅 +20／無間 +30%）
 *               ＋ 級距（敵人比主角高：每級距 +3%；比主角低：每級距 −3%），合計 0～90%。換算回 def（傷害公式 def/(def+80)）。
 *           四、級距：等級差四捨五入到 5 級一級（差 3～7＝1 級距、8～12＝2…），每級距敵人攻擊 ±3%、減傷 ±3%，最多 ±50%。
 *           五、章節等級（方案 A）：主線整章共用「底線／固定」——主角低於底線＝底線、在中間＝主角等級、高於固定＝固定；頭目＝固定＋5。
 *               外傳整區共用：北歐 60／80、對馬 80／92、吸血鬼 80／92、希臘 92／100。
 *               轉生等級先加（＋20／＋50／＋75／＋100），再乘難度等級倍率（輕鬆 0.85／普通 1／困難 1.2／修羅 1.5／無間 2）。
 *           六、難度原本的血、攻、防倍率拿掉（73 表改 1）；速度、精英機率、狂暴、掉落照舊。
 * 依賴    : 03_actors（G.LVS、spawnOni、EHP）、73_diff（GDIFF）、139_foeai（lvOf 改呼叫本檔）、144_rebirth（REBIRTH.bonus）、265_gdlv（外傳等級改本檔）
 */
G.MOD(2660, '284_balance', (function () {
  'use strict';
(function () {
  /* ---------- 一、標準主角表（等級, 攻擊, 生命, 主角減傷） ---------- */
  const STD = [[1, 25, 121, 0.06], [5, 42, 193, 0.09], [10, 70, 294, 0.11], [15, 107, 374, 0.12], [20, 160, 464, 0.12], [25, 207, 662, 0.19], [30, 273, 848, 0.21],
    [40, 453, 1134, 0.24], [50, 616, 1607, 0.30], [60, 745, 2089, 0.34], [70, 904, 2691, 0.37], [80, 1073, 3098, 0.37], [90, 1365, 3622, 0.37], [100, 1678, 4293, 0.42],
    [130, 1981, 6066, 0.45], [160, 2175, 6355, 0.44], [200, 2589, 7391, 0.39], [250, 2751, 8780, 0.36]];
  function std(L) { L = Math.max(1, L); let a = STD[0], b = STD[STD.length - 1]; if (L >= b[0]) { const r = L / b[0]; return [b[1] * r, b[2] * r, b[3]]; }
    for (let i = 1; i < STD.length; i++) if (L <= STD[i][0]) { a = STD[i - 1]; b = STD[i]; break; } const t = (L - a[0]) / ((b[0] - a[0]) || 1); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t]; }
  /* ---------- 二、三、契約與減傷 ---------- */
  const HITS = 5, PCT = 0.07, HK = 1.4;
  const baseMit = L => L <= 100 ? 0.10 + 0.20 * (Math.max(1, L) - 1) / 99 : L <= 300 ? 0.30 + 0.20 * (L - 100) / 200 : 0.50;
  const DMIT = [-0.05, 0, 0.10, 0.20, 0.30], DLV = [0.85, 1, 1.5, 2, 4];   /* r3.794.0：等級倍率 困難 1.2→1.5、修羅 1.5→2、無間 2→4 */
  /* r3.794.0：實測校正——標準主角表只算掉落裝備，實際玩家（熟練度、暴擊、職業等）普攻 2～3 下就打死雜兵、一招打掉 1.5 隻。
   *   雜兵血量 ×3.4（實測正常玩家普攻約 9 下）、頭目血量 ×3.0（實測普攻每秒輸出約為契約的 3 倍）。精英另外 ×1.5 血量與攻擊（見下方）。 */
  const CAL = 3.4, ELK = 1.5, RCAP = [0, 0, 10, 20, 30];
  const ELH = 1;   /* r3.805.0：雜兵契約 5→6 刀（只套敵人，不動盟友／士兵共用的 LVS）；巔峰每級 +1.7% 血量（實測：巔峰 100 名物全身，普通雜兵 7～9 刀） */
  const di = () => { const v = G.SAVE && G.SAVE.data ? G.SAVE.data.gdiff : 1; return v === undefined ? 1 : Math.max(0, Math.min(4, v)); };
  const defOf = m => 80 * m / Math.max(0.05, 1 - m);
  /* ---------- r3.832.0：實力表 ----------
   * 用「每個等級的一般裝備」（5 級凡品 → 15 良 → 30 精 → 65 稀 → 100 稀 +22 → 巔峰 50／100 傳說 → 巔峰 200 神話，六把武器平均）實測主角輸出與承傷，重定敵人。
   *   MH 雜兵有效血量（扣減傷前；普通難度約普攻 8～10 刀、武技一招不死） MA 雜兵攻擊（普通約挨 14～21 下倒）
   *   BF 主角全循環每秒輸出（普攻＋武技＋招式＋奧義） BA 主角「被打 1 點攻擊扣幾成」的倒數（生命 ÷ 承傷率）
   *   巔峰：血 PH、攻 PA、頭目血 PB 依「算進去的巔峰」放大。
   *   r3.846.0：算進去的巔峰＝主角巔峰 × KP（輕鬆、普通 0；困難 25%；修羅 50%；無間 100%）。原本每個難度都全算，巔峰越高雜兵越硬、打得越痛，普通也打不動。
   *             65 級以後的四張表照「稀品 +10」重定（原本照 +12～+22，第 8～12 章每章都硬一大截）。天下爭霸的仗照舊表（TBL.o）。
   *   DR／DA：各難度的有效血量、攻擊倍率（輕鬆、普通、困難、修羅、無間）。 */
  const lerp = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } const a = T[T.length - 2], b = T[T.length - 1]; return b[1] + (b[1] - a[1]) * (x - b[0]) / (b[0] - a[0]); };
  const MH = [[1, 457], [5, 790], [10, 1368], [15, 2112], [20, 3400], [30, 7864], [45, 15152], [65, 39000], [85, 78000], [92, 112000], [100, 190000]],
    MA = [[1, 14.8], [5, 24], [10, 44], [15, 60], [20, 85], [30, 213], [45, 393], [65, 900], [85, 1700], [92, 2250], [100, 3200]],
    BF = [[1, 70], [5, 177], [10, 455], [15, 711], [20, 1162], [30, 2783], [45, 5775], [65, 16600], [85, 30300], [92, 43700], [100, 73900]],
    BA = [[1, 129], [5, 278], [10, 653], [15, 1014], [20, 1528], [30, 3829], [45, 7469], [65, 18000], [85, 34000], [92, 46200], [100, 67200]],
    TBL = { n: { MH, MA, BF, BA }, o: { MH: MH.slice(0, 7).concat([[65, 46000], [85, 120000], [100, 245000]]), MA: MA.slice(0, 7).concat([[65, 954], [85, 2131], [100, 3426]]), BF: BF.slice(0, 7).concat([[65, 19547], [85, 46580], [100, 95355]]), BA: BA.slice(0, 7).concat([[65, 19080], [85, 42626], [100, 71945]]) } },
    KP = [0, 0, 0.25, 0.5, 1], tkOn = () => !!(G.TK && G.TK.KZ && (G.TK.KZ.on === true || G.TK.KZ.c)), T9 = () => tkOn() ? TBL.o : TBL.n, kp = ci => tkOn() ? 1 : KP[ci],
    PH = [[0, 1], [50, 2.36], [100, 3.65], [200, 7.5]], PB = [[0, 1], [50, 2.63], [100, 4.39], [200, 8.31]], PA = [[0, 1], [50, 1.55], [100, 2.07], [200, 3.43]],
    DR = [0.75, 1, 1.4, 1.9, 2.75], DA = [0.7, 1, 1.25, 1.5, 1.9], TYH = 1.6, TYA = 1.64;
  const pkOf = () => (G.RPG && G.RPG.d() && G.RPG.d().pk) || 0;
  /* 地圖等級超過 100（轉生、神州）時，不足的巔峰照地圖等級補；有的地圖等級是照主角（本級＋巔峰）定的，那一部分的巔峰也照 KP 打折 */
  const pkAt = (L, own, ci) => { const P = pkOf(), k = kp(ci); if (!own && P && L >= baseLv() + P - 6) L -= P * (1 - k); return Math.max(P * k, L - (own ? 100 : 112), 0); };
  const L0 = Object.assign({}, G.LVS);
  G.LVS.hp = L => CAL * HITS * std(L)[0] * HK * (1 - baseMit(L)) / (G.EHP || 2.5);
  G.LVS.atk = L => { const s = std(L); return PCT * s[1] / (1 - s[2]); };
  G.LVS.def = L => defOf(baseMit(L));
  /* ---------- 四、級距 ---------- */
  const heroLv = () => (G.RPG && G.RPG.effLv ? G.RPG.effLv() : (G.RPG && G.RPG.d() && G.RPG.d().lv) || 1);
  const baseLv = () => (G.RPG && G.RPG.d() && G.RPG.d().lv) || 1;
  const band = d => Math.max(-16, Math.min(16, Math.sign(d) * Math.round(Math.abs(d) / 5)));   /* 差 3～7＝1、8～12＝2…；±16 級距＝±48%（上限 50%） */
  /* r3.472.0：挑戰內容（副本、合戰、丘陵合戰）用自己的難度：傳送役 普通／困難／地獄／無間 → 等級 ×1／×1.2／×1.5／×2、減傷 0／+10／+20／+30%（不疊全域難度）；丘陵合戰固定修羅級 */
  const WOFF = { 0: 1, 12: 2, 28: 3, 45: 4 }, wIdx = D => (D && WOFF[D.off]) || (D && D.i !== undefined ? Math.min(4, D.i + 1) : 1), wmul = D => DLV[wIdx(D)] || 1;
  const SC0 = () => G.SC;
  function ctxOwn(e) { try { if (e._rg || (G.RGWAR && G.RGWAR.on && G.RGWAR.on())) return 3; const K = G.KASSEN; if (K && K.c && !K.c.done && K.c.w && G.SC.id === K.c.id) return wIdx(K.c.w.diff);
      const d = G.SC.def; if (d && d.dungeon && G.SAVE.data.diff) return wIdx(G.SAVE.data.diff); const c = G.EV && G.EV.cur; if (c && c.war && c.w && c.w.diff) return wIdx(c.w.diff); } catch (x) {} return null; }
  const ctxIdx = e => { const w = ctxOwn(e); return w == null ? di() : w; };
  /* r3.832.0：只有「等級真的乘過難度倍率」的地方才除回來（主線與外傳地圖、副本、合戰、丘陵合戰）；神州、龍篇、八絃蛛窟、黃泉淨化之地、月下渡口等地圖是「取地圖與主角較高者＋難度」，沒有乘過，原本照除 → 被當成低 100 多級、減傷與攻擊大減 */
  function lvK(e) { if (range(SC0().id)) return DLV[ctxIdx(e)] || 1; const w = ctxOwn(e); return w == null ? 1 : DLV[w] || 1; }
  /* r3.832.0：同一張圖、同等級的雜兵，血與攻被放大幾倍（地圖友軍 281 照這個比例跟著放大，友軍跟敵人互打的強弱不變） */
  function foeK(lv) { const e = { lv: Math.max(1, lv || 1) }, own = !!range(SC0().id), Lb = Math.max(1, e.lv / lvK(e)), ci = ctxIdx(e), L = Math.min(100, Lb), pk = pkAt(Lb, own, ci), T = T9(), m0 = Math.max(0, Math.min(0.9, baseMit(e.lv) + DMIT[ci]));
    return [lerp(T.MH, L) * lerp(PH, pk) * DR[ci] * (1 - m0) / (G.LVS.hp(e.lv) * TYH), lerp(T.MA, L) * lerp(PA, pk) * DA[ci] / (G.LVS.atk(e.lv) * TYA)]; }
  (function hk() { if (!G.spawnOni || !G.FOEAI) return G.WAIT(hk, 60); const sp0 = G.spawnOni;
    G.spawnOni = function () { const e = sp0.apply(this, arguments); if (!e || e.bb || e.boss) return e; try {
        const own = !!range(SC0().id), Lb = Math.max(1, (e.lv || 1) / lvK(e));
        if (!e._pkH && !(e.hwObj || e.kz || e.train || e.ally)) { e._pkH = 1;   /* r3.832.0：雜兵／精英的血、攻照實力表（體型、種類、精英的係數照乘）；頭目、合戰士兵不套 */
          const [k, ka] = foeK(e.lv);
          e.hpMax = Math.max(1, Math.round(e.hpMax * k)); e.hp = Math.max(1, Math.round(e.hp * k)); e.atk = Math.max(1, Math.round(e.atk * ka)); }
        const b = band(Math.round(Lb) - (own ? baseLv() : Math.min(heroLv(), Math.max(baseLv(), Math.round(Lb))))),   /* r3.832.0：只跟主角本級比，巔峰不再讓敵人降級（神州等取高者的地圖，敵人比主角＋巔峰還高時才算往上的級距） */   /* r3.794.0：難度造成的等級差不算級距（只算地圖本身比主角高或低） */ m = Math.max(0, Math.min(0.9, baseMit(e.lv || 1) + DMIT[ctxIdx(e)] + 0.03 * b)); e.def = defOf(m); if (own && range(SC0().id) === CH[1]) e.xlv = Math.max(5, e.lv || 1);   /* 第 1 章的怪等級降了，經驗照原本 5 級給，升級不變慢 */ e._band = b; if (b) e.atk = Math.round(e.atk * Math.max(0.5, 1 + 0.03 * b)); } catch (x) {} return e; }; })();
  /* ---------- 五、章節等級 ---------- */
  /* r3.848.0：第 1 章底線 5 → 1（新存檔 1～4 級時，怪跟主角同級；原本一律 5 級，1 級主角 7 下就倒） */
  const CH = [null, [1, 10], [10, 15], [15, 20], [24, 29], [33, 38], [42, 47], [51, 56], [60, 65], [69, 74], [78, 83], [87, 92], [95, 100]];
  const GD = { G: [60, 80], T: [80, 92], E: [80, 92], O: [92, 100] };
  function range(id) { if (!id) return null; let m = /^W_R(\d\d)_/.exec(id); if (m) return CH[+m[1]] || null;
    m = /^E(\d\d)_(\d)(B?)$/.exec(id); if (m) { const r = CH[+m[1]]; if (!r) return null; const a = 3 + (m[3] || ((+m[1] === 2 || +m[1] === 5) && m[2] === '2') ? 3 : 0); return [r[0] + a, r[1] + a]; }   /* r3.507.1：探索、祕境也用底線／固定（該章 +3，深處再 +3） */ m = /^([GTEO])\d\d$/.exec(id); return m ? GD[m[1]] : null; }
  const rb = () => (G.REBIRTH && G.REBIRTH.bonus()) || 0;
  /* r3.832.0：困難以上，舊章節、外傳的敵人至少跟主角同級（再加轉生、乘難度倍率）；輕鬆、普通照章節上限 */
  const hLv = () => di() >= 2 ? baseLv() : 0;
  const mapLv = id => { const r = range(id); if (!r) return null; return Math.max(1, Math.round((Math.max(r[0], Math.min(r[1], baseLv()), hLv()) + rb()) * DLV[di()])); };
  const bossLv = id => { const r = range(id); if (!r) return null; return Math.max(1, Math.round((Math.max(r === CH[1] ? Math.min(r[1], baseLv() + 1) : r[1], hLv()) + 5 + rb()) * DLV[di()])); };   /* r3.848.0：第 1 章頭目也跟主角走（實力＝主角＋1 級，最高照舊 10 級）；原本 2 級就要打 15 級的鎌鼬 */
  function fix() { const S = G.D && G.D.scenes; if (!S) return; for (const id in S) { const d = S[id]; if (!d || d._lv2 || !range(id)) continue;
      let base = d.lv; Object.defineProperty(d, 'lv', { configurable: true, enumerable: true, get: () => mapLv(id), set(v) { base = v; } }); Object.defineProperty(d, '_lv2', { value: 1 }); d._lvDesign = () => base; } }
  const en0 = G.SC.enter.bind(G.SC); G.SC.enter = function () { try { fix(); } catch (e) {} return en0.apply(this, arguments); };
  (function hkb() { if (!G.ASSET || !G.ASSET.boot) return G.WAIT(hkb, 50); const b0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => b0().then(r => { try { fix(); } catch (e) {} return r; }); })();
  setTimeout(() => { try { fix(); } catch (e) {} }, 1500);
  /* ---------- 七、頭目契約（r3.665.0；r3.832.0 起血、攻改照實力表，見下方 bossE／bossA；下面這段是舊算法的說明）：普通難度、同等級標準主角「持續普攻」幾秒打倒（小頭目 60／章節 180／外傳 300／隱藏 420 秒）
   *   標準普攻輸出＝標準攻擊 × 1.4（含暴擊）× 每秒 2 下（打刀實測 1.98）；頭目減傷＝等級基礎＋難度（同雜兵），所以普通難度剛好是目標秒數，
   *   困難以上靠等級倍率（×1.2／1.5／2）＋減傷（+10／20／30%）自然變長。攻擊：招式倍率 1＝打掉標準主角 10% 生命（扣主角減傷前），依級別 ×0.9／1／1.1／1.2。
   *   套用：B.start 開打時（全部頭目引擎的頭目、世界頭目、五條再戰）；spawnOni 做出來的頭目（蘇爾特、霜巨人王、合戰大將、嵐丸殘影、野外首領）呼叫 G.BAL.applyBoss。多隻同場按原本血量比例分總血量。 */
  const TTK = { mini: 60, ch: 180, gd: 300, hid: 420 }, AK = { mini: 0.9, ch: 1, gd: 1.1, hid: 1.2 };
  const MINI = /^(kama|ibaraki|ezo_shadow|mb_|gojo_benkei|fumu_|t_)/;
  const tierOf = id => /^h_/.test(id) ? 'hid' : /^(gd_|ts_|vp_|ol_|sz_)/.test(id) ? 'gd' : MINI.test(id || '') ? 'mini' : 'ch';
  /* r3.832.0：頭目血量＝主角全循環輸出 × 秒數（章節頭目 170 秒 → 65 級以後 105 秒；小頭目 1/3、外傳 5/3、隱藏 7/3）；實戰要閃招、走位，約再 ×1.5。
     攻擊倍率 1 的一招＝打掉一般主角 5.5～6.5% 生命。L 超過 100＝本級 100＋巔峰 */
  const TTF = [[10, 170], [45, 125], [65, 105]], BP = [[10, 0.065], [45, 0.055]], split = (L, ci) => [Math.min(100, Math.max(1, L)), Math.max(0, L - 100) * kp(ci === undefined ? di() : ci)];   /* 本級 100＋巔峰；劍豪、道場、守護之龍照挑的難度（沒給＝全域難度）打折 */
  const bossE = (l, pk, t) => lerp(T9().BF, l) * lerp(PB, pk) * lerp(TTF, Math.min(65, l)) * TTK[t] / 180, bossA = (l, pk, t) => lerp(BP, Math.min(45, l)) * AK[t] * lerp(T9().BA, l) * lerp(PA, pk);
  const bossHP = (L, t, ci) => bossE(...split(L, ci), t) * (1 - baseMit(L)), bossAtk = (L, t, ci) => bossA(...split(L, ci), t);
  function applyBoss(e, t, o) { if (!e || e.ally) return; o = o || {}; const L = Math.max(1, e.lv || 1), own = !!range(SC0().id), ci = ctxIdx(e), Lb = Math.max(1, L / lvK(e) - (own ? 5 : 0)), l = Math.min(100, Lb), pk = pkAt(Lb, own, ci), mt = Math.max(0, Math.min(0.9, baseMit(L) + DMIT[ci]));   /* 主線、外傳頭目等級＝該區上限＋5，實力照上限算 */
    const hp = Math.round(bossE(l, pk, t) * DR[ci] * (1 - mt) * (o.share == null ? 1 : o.share) * (o.k || 1));
    e.hp = e.hpMax = Math.max(1, hp); if (!o.keepAtk) e.atk = Math.max(1, Math.round(bossA(l, pk, t) * DA[ci] * (o.ak || 1))); e.def = defOf(Math.max(0, Math.min(0.9, baseMit(L) + DMIT[ctxIdx(e)]))); e._bal = t; }
  (function hkB() { const B = G.BOSS; if (!B || !B.start) return G.WAIT(hkB, 60); const bs0 = B.start; B.start = function (id, o) { const enc = bs0.apply(this, arguments);
      try { if (enc && enc.units && enc.units.length) { const t = tierOf(id), U = enc.units.filter(u => !u.ally), sum = U.reduce((a, u) => a + (u.hpMax || 1), 0); for (const u of U) applyBoss(u, t, { share: (u.hpMax || 1) / sum }); enc.tier = t; } } catch (x) { console.warn('bal boss', x); }
      return enc; }; })();
  /* r3.794.0：精英（任何來源標成精英的雜兵）血量、攻擊再 ×1.5，只套一次 */
  (function hkE() { if (!G.STORY || !G.STORY.step) return G.WAIT(hkE, 60); const st0 = G.STORY.step.bind(G.STORY);
    G.STORY.step = function () { st0(); if (G.t % 10) return; for (const e of G.E) if (e.elite && !e._el15 && !e.boss && !e.bb && !e.ally && e.st !== 'dead') { e._el15 = 1; const r = e.hpMax ? e.hp / e.hpMax : 1; e.hpMax = Math.round(e.hpMax * ELH); e.hp = Math.round(e.hpMax * r); e.atk = Math.round(e.atk * ELK); } }; })();   /* r3.805.0：精英血量不再額外 ×1.5（雜兵已跟巔峰拉高），攻擊照舊 ×1.5 */
  /* r3.794.0：獎勵等級上限——經驗、錢、裝備等級最多比主角高 10／20／30 級（困難／修羅／無間）；放在最外層，擊殺結算時暫時換成上限等級 */
  (function hkR() { if (!G.ASSET || !G.ASSET.boot) return G.WAIT(hkR, 50); const b0 = G.ASSET.boot.bind(G.ASSET);
    G.ASSET.boot = () => b0().then(r => { const R = G.RPG, k0 = R.onKill; R.onKill = function (e) { const cap = e && !e.boss ? RCAP[ctxIdx(e)] : 0; if (!cap || !e.lv) return k0.apply(this, arguments);
        const lv0 = e.lv, top = heroLv() + cap; if (lv0 <= top) return k0.apply(this, arguments); e.lv = top; try { return k0.apply(this, arguments); } finally { e.lv = lv0; } }; return r; }); })();
  G.BAL = { KP, foeK, wmul, wIdx, ctxIdx, STD, std, baseMit, band, mapLv, bossLv, range, chap: id => !!range(id), fix, DLV, DMIT, L0, HITS, PCT, HK, TTK, CAL, ELK, RCAP, tierOf, bossHP, bossAtk, applyBoss, di };
})();

/* ===== r3.555 合併：原 296_gearbal.js 全文（逐字搬入；中間 285～295 都不碰裝備數值、擊殺掉落。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const R = G.RPG; if (!R || !R.itemStats) return;
  /* ---------- 單一詞條上限（實際數值：品質、淬鍊都算進去） ---------- */
  const CAPA = { atk: 300, def: 270, hp: 1200, critD: 30, ls: 3, mf: 40, gf: 50, gdr: 4, gsdr: 6, gdmg: 8, gboss: 10, gelite: 10 };
  const QMOf = it => { const Q = G.FORGE && G.FORGE.QM; return Q ? Q[it.q] || 1 : 1; };
  R.AFFCAP = CAPA;
  R.affLine = (it, i) => { const a = i === 'x' ? it.affX : (it.aff || [])[i]; if (!a) return 0; const L = i === 'x' ? 0 : ((it.aq || [])[i] || 0); return a[1] * (QMOf(it) + 0.1 * L); };
  R.affShow = (it, i) => { const a = i === 'x' ? it.affX : (it.aff || [])[i]; if (!a) return 0; const c = it.uq ? 0 : CAPA[a[0]], v = R.affLine(it, i); return Math.round((c ? Math.min(c, v) : v) * 10) / 10; };
  const is0 = R.itemStats; R.itemStats = function (it) { const o = is0.apply(this, arguments); if (!it || !it.aff || it.uq) return o;   /* r3.509.0：名物、兌換品沒有上限 */
    const idx = it.aff.map((a, i) => i); if (it.affX) idx.push('x');
    for (const i of idx) { const a = i === 'x' ? it.affX : it.aff[i], c = CAPA[a[0]]; if (!c) continue; const v = R.affLine(it, i); if (v > c && o[a[0]] != null) o[a[0]] = Math.round((o[a[0]] - (v - c)) * 10) / 10; }
    return o; };

  /* ---------- 妖怪訓練場：掉落只有道具或錢 ---------- */
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = L => L[Math.floor(Math.random() * L.length)];
  /* [名稱, 最低難度, 權重, 給法] 難度：0 普通／1 困難／2 修羅／3 無間 */
  const mg = () => { const d = R.d(); return d.mg && d.mg.on ? d.mg : null; };
  const giveMg = (k, n) => () => { const m = mg(); if (!m) return null; m.it[k] = (m.it[k] || 0) + n; return n; };
  const POOL = [
    ['精煉石', 0, 30, () => { const d = R.d(), f = d.fm || (d.fm = { stone: 0, guard: 0, luck: 0 }); const n = rnd(1, 2); f.stone += n; return n; }],
    ['素材', 0, 30, (e) => { const k = pick(Object.keys(R.MATS)), n = rnd(2, 4); G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'mat', id: k, n }); return -1; }],
    ['玉屑', 0, 20, () => { const m = mg(); if (!m) return null; const n = rnd(5, 12); m.dust = (m.dust || 0) + n; return n; }],
    ['玉砥石', 0, 14, giveMg('whet', 1)], ['洗玉水', 0, 10, giveMg('wash', 1)], ['純化香', 0, 8, giveMg('incense', 1)],
    ['玉髓', 1, 8, giveMg('marrow', 1)], ['合玉符', 1, 6, giveMg('fuse', 1)], ['護玉符', 1, 5, giveMg('guard', 1)],
    ['妖玉', 1, 6, () => { const d = R.d(); d.yg = (d.yg || 0) + 1; return 1; }],
    ['轉銘印', 2, 3, giveMg('seal', 1)],
    ['靈砂', 1, 5, e => { G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'dm', id: 'reisa', n: 1 }); return -1; }],
    ['妖晶', 2, 3, e => { G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'dm', id: 'yosho', n: 1 }); return -1; }],
    ['修羅之魂', 3, 1.5, e => { G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'dm', id: 'shura', n: 1 }); return -1; }],
    ['穿玉錐', 3, 0.3, giveMg('awl', 1)]];
  function trainDrop(e) { const T = G.TRAIN, d = T ? T.d || 0 : 0, lv = e.lv || R.d().lv;
    if (Math.random() < 0.30 + 0.05 * d) { const L = POOL.filter(p => p[1] <= d), tot = L.reduce((a, p) => a + p[2], 0);
      for (let k = 0; k < 6; k++) { let x = Math.random() * tot, p = L[0]; for (const q of L) { if ((x -= q[2]) <= 0) { p = q; break; } }
        const n = p[3](e); if (n == null) continue; if (n > 0) G.UI.toast(p[0] + ' +' + n); G.SAVE.markDirty(); return; } }
    G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'gold', v: Math.round((rnd(4, 8) + lv * 3) * (1 + ((R.S && R.S.gf) || 0) / 100)) }); }
  /* 最後一層包裝：訓練中的擊殺，把其他系統這一下丟出來的掉落收掉，改成上面的規則 */
  (function hk(n) { n = n || 0; if (!G.TRAIN || !G.LOOT) { if (n < 200) setTimeout(() => hk(n + 1), 100); return; }
    setTimeout(() => { const k0 = R.onKill; R.onKill = function (e) { const T = G.TRAIN; if (!(e && e.train && T && T.on && G.SC.id === 'D_TRAIN')) return k0.apply(this, arguments);
      const n0 = G.LOOT.length, r = k0.apply(this, arguments); G.LOOT.splice(n0); try { trainDrop(e); } catch (x) { console.warn('train drop', x); } return r; }; }, 3000); })();
  /* ---------- 茶點放進背包「道具」頁（101 買、256 使用） ---------- */
  (function tea(n) { n = n || 0; const I = G.ITEMS, S2 = G.SHOP2; if (!I || !I.IT || !S2 || !S2.TEA) { if (n < 200) setTimeout(() => tea(n + 1), 120); return; }
    for (const f of S2.TEA) I.IT['tea_' + f.k] = { n: f.n, e: 'tea', tea: f.k, get d() { return (S2.txt ? S2.txt(f) : f.u) + '，' + (S2.mins ? S2.mins() : 10) + ' 分鐘（' + (f.c === 'food' ? '食物' : '飲品') + '同時只能有一種）'; }, ic: f.ic }; })();
  G.GEARBAL = { CAPA, POOL, trainDrop };
})();
} catch (e) { console.error('284_balance 原296_gearbal段', e); }
}));
