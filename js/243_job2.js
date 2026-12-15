/* ==========================================================================
 * 檔案    : js/243_job2.js
 * 版本    : r3.764.0  (2026-12-16)　外觀分頁：「原本外觀」改名「武士」（第二行寫原本外觀）；右側改成跟其他外觀同一版型（標題「武士」＋說明＋右上按鈕＋全身動作預覽），拿掉半身像
 * 舊版    : r3.720.0  (2026-12-13)　身法第一批修正：完美閃避改讀真的打中原位置的時點（基礎 8 格、閃避強化 Lv5 +2）、見切改差 1～3 格補判、滿級被動恢復、身法預輸入 6 格、中立側閃位移 0 修正、輕身／飛燕誤耗、連按保護間隔 24 格、Lv5 取消固定 1 秒無敵
 * 舊版    : r3.700.0  (2026-12-12)　道場制度第一批（系統，預設關閉、測試頁可開）：技能依段位開放（技1～4：入門～三段、奧義：五段）與等級上限（3／4／5／6／8／9／10）、12 招式一開始全可用、熟練度改為該武器傷害（12 級 +20%）；道場心法 心眼（揮擊中打落遠距離攻擊）、無刀取（揮擊中抵消正面近戰，頭目減半）；修練 › 心得 頁與 8 個劍豪心得；武士段位被動；轉職條件改看段位與劍豪勝場（已練過的職業保留）
 * 舊版    : r3.433.0  (2026-12-05)　外觀分頁：點清單換不了選取（被 sel.look 蓋回）→ 修正
 * 舊版    : r3.390.0  (2026-12-01)　職業調整（明王坦職、武士職業經驗、天照支援、修羅猛攻 15%）；普攻節奏依武器分（重擊倍率＋收招間隔、攻速縮短整套）
 * 舊版    : r3.389.0  (2026-12-04)　新增：職業系統改造（依 2026-12-04_1715_JOB_REWORK_PLAN_v2）＋職業頁重做＋外觀分頁
 * 說明    : 一、五職：武士（初始）、劍聖、修羅、天照、明王；各 Lv1～100。每級固定加成（只在目前職業）；每 10 級一個能力（7 被動＋3 專屬）。
 *               劍聖、修羅、天照、明王：第 2 章起可以轉職（在神社）。月讀、羅剎移除（舊存檔：月讀→劍聖、羅剎→修羅，等級 ×2）。
 *           二、兼修能力：從其他職業「已學會的被動」選，3 格；本職 Lv50、Lv100 各 +1 格（最多 5）。
 *           三、突破上限：職業給的會心率／會心傷害／冷卻／減傷／吸血，另外加在一般上限之外；絕對上限：會心率 100%、冷卻 60%、減傷 80%、吸血 30%。
 *           四、職業頁：上排五張職業卡；左下等級加成合計＋轉職；右側能力路線（10 點）＋點選說明；右下兼修格（點＋選、點卡片卸下）。
 *               外觀分頁：原本外觀（武士）、里歐、斯特恩、蒙特、拉薩姆（沿用原本的外觀清單畫法）。
 * 存檔    : rpg.job：{ cur, lv, xp, ext[5], skin, v2 }
 * 依賴    : 16_growth（GROW：JOBS／JB 原地替換、effects／apply／dmgMul／onSkill…包裝）、58_forge（mvMul）、186_tune（會心傷害上限＋JX）、
 *           17_menu2（GROUPS）、145_leon、176_skin2（外觀清單）、111_katana_fx（KF 特效）、49_party（PY.hurt）
 * ========================================================================== */
'use strict';
(function () {
  const GR = G.GROW, M = G.MENU, R = () => G.RPG, H = G.H, ctx = G.ctx, HH = () => G.HERO_H; if (!GR || !M) return;
  const C = G.C, d = () => R().d();
  /* ============================ 一、資料 ============================ */
  const P = (lv, n, desc, eff, ex) => [lv, ex ? '專屬' : '被動', n, desc, eff];
  const NJ = [
    { id: 'samurai', n: '武士', fac: '中', role: '均衡・熟練', max: 100, req: null, per: { atkP: 0.2, defP: 0.2, hpP: 0.2, jxpP: 0.15 }, perT: '攻擊、防禦、生命 +0.2%；職業經驗 +0.15%', ab: [
      P(10, '鍛體', '生命 +5%', { hpP: 5 }, 1), P(20, '構え', '站定 1 秒後，下一擊傷害 +40%', { rt: 'kamae' }, 1), P(30, '武者修行', '職業經驗獲得 +15%（練職業更快）', { jxpP: 15 }, 1),
      P(40, '刀術', '攻擊 +5%', { atkP: 5 }, 1), P(50, '堅忍', '防禦 +8%', { defP: 8 }, 1), P(60, '一意專心', '同一把武器連續用 30 秒後，全傷害 +20%、招式冷卻 −20%', { rt: 'ichii' }, 1),
      P(70, '不屈', '受到致命傷害時留 1 點生命（冷卻 90 秒）', { rt: 'fukutsu' }, 1), P(80, '百戰', '全抗 +10%', { res: 10 }, 1), P(90, '一心一念', '職業經驗獲得 +30%', { jxpP: 30 }),
      P(100, '心技體', '攻擊、防禦、生命 +5%', { atkP: 5, defP: 5, hpP: 5 }, 1)] },
    { id: 'kensei', n: '劍聖', fac: '光', role: '技巧・會心', max: 100, req: ['samurai', 1, 2], per: { crit: 0.15, critD: 0.5, cdr: 0.1 }, perT: '會心率 +0.15%、會心傷害 +0.5%、冷卻 −0.1%', ab: [
      P(10, '明鏡', '會心率 +5%', { crit: 5 }), P(20, '流水', '閃身後 2 秒內，下一擊必定會心', { rt: 'j2_ryusui' }), P(30, '心眼', '對頭目的會心傷害 +20%', { rt: 'j2_shingan' }, 1),
      P(40, '疾風', '冷卻縮減 +8%', { cdr: 8 }), P(50, '連綿', '普攻最後一段傷害 +20%', { rt: 'j2_renmen' }), P(60, '一刀', '每 10 秒，下一個招式必定會心，傷害 +50%', { rt: 'j2_itto' }, 1),
      P(70, '破綻', '會心時 15% 讓敵人破防 2 秒（受到傷害 +15%）', { rt: 'j2_haten' }), P(80, '殘心', '擊殺時所有招式冷卻 −1 秒', { rt: 'j2_zanshin' }), P(90, '達人', '會心傷害 +25%', { critD: 25 }),
      P(100, '劍聖之境', '會心時追加一道藍白水刃斬擊（50%）', { rt: 'j2_mizu' }, 1)] },
    { id: 'shura', n: '修羅', fac: '闇', role: '狂攻・吸血', max: 100, req: ['samurai', 1, 2], per: { atkP: 0.3, ls: 0.03 }, perT: '攻擊 +0.3%、吸血 +0.03%', ab: [
      P(10, '怒氣', '生命每少 10%，傷害 +3%', { rt: 'j2_ikari' }), P(20, '嗜血', '擊殺時回 2% 生命', { rt: 'j2_shiketsu' }), P(30, '血祭', '招式消耗 3% 生命，傷害 +25%', { rt: 'j2_kessai' }, 1),
      P(40, '猛攻', '攻擊速度 +15%', { aspd: 15 }), P(50, '捨身', '防禦 −10%，攻擊 +12%', { defP: -10, atkP: 12 }), P(60, '死戰', '受到致命傷害時留 1 點生命（每場戰鬥 1 次）', { rt: 'j2_shisen' }, 1),
      P(70, '追擊', '對生命低於 30% 的敵人傷害 +20%', { rt: 'j2_tsuigeki' }), P(80, '狂血', '吸血 +3%', { ls: 3 }), P(90, '破軍', '對精英、頭目傷害 +15%', { rt: 'j2_hagun' }),
      P(100, '修羅暴走', '生命低於 30% 時暴走 10 秒：攻速 +30%、吸血加倍（冷卻 90 秒）', { rt: 'j2_bousou' }, 1)] },
    { id: 'amaterasu', n: '天照', fac: '光', role: '守護・支援', max: 100, req: ['samurai', 1, 2], per: { hpP: 0.3, regen: 0.002, allyDmg: 0.2 }, perT: '生命 +0.3%、每秒回復 +0.002%、夥伴傷害 +0.2%', ab: [
      P(10, '日輪', '受到的傷害 −5%', { dr: 5 }), P(20, '慈光', '夥伴受到的傷害 −10%', { rt: 'j2_jikou' }), P(30, '天岩戶', '生命低於 40% 時展開光盾，吸收最大生命 20%（冷卻 60 秒）', { rt: 'j2_iwato' }, 1),
      P(40, '晨曦', '藥水回復量 +30%', { rt: 'j2_shoko' }), P(50, '堅守', '受擊後 2 秒內受到的傷害 −15%', { rt: 'j2_kenshu' }), P(60, '御光', '每 15 秒自動淨化一次負面狀態', { rt: 'j2_mikou' }, 1),
      P(70, '照拂', '附近夥伴每秒回 1% 生命', { rt: 'j2_shoufu' }), P(80, '暖光', '使用藥水時，附近夥伴也回復一半的量', { rt: 'j2_danko' }), P(90, '長生', '生命 +10%', { hpP: 10 }),
      P(100, '大御神', '倒下時復活一次（50%），腳下留日輪 8 秒：敵人灼傷、我方回血', { rt: 'j2_omikami' }, 1)] },
    { id: 'myoo', n: '明王', fac: '闇', role: '坦・鎮壓', max: 100, req: ['samurai', 1, 2], per: { dr: 0.3, hpP: 0.5 }, perT: '減傷 +0.3%（突破上限）、生命 +0.5%', ab: [
      P(10, '鐵身', '生命 +8%', { hpP: 8 }), P(20, '怒目', '命中時 5% 讓敵人暈眩 1.5 秒（頭目 0.5 秒）', { rt: 'j2_dokume' }), P(30, '金剛不壞', '生命低於 50% 時，受到的傷害再 −15%', { rt: 'j2_kongou' }, 1),
      P(40, '調息', '每 5 秒回 2% 生命', { rt: 'j2_chosoku' }), P(50, '不動', '不會被擊退，受到的控制時間 −50%', { rt: 'j2_fudo' }), P(60, '降魔印', '每 15 秒，下一擊讓周圍敵人暈眩 1 秒', { rt: 'j2_gomain' }, 1),
      P(70, '威壓', '周圍有敵人時，受到的傷害 −10%', { rt: 'j2_iatsu' }), P(80, '重甲', '防禦 +20%', { defP: 20 }), P(90, '怒相', '對暈眩中的敵人傷害 +25%', { rt: 'j2_nusou' }),
      P(100, '倶利伽羅', '生命低於 30% 時 8 秒：受到傷害 −50%、每秒回 5% 生命、背後火輪（冷卻 120 秒）', { rt: 'j2_kurikara' }, 1)] }];
  for (const j of NJ) j.trait = [j.role, j.perT, {}];
  const OLD = { tsukuyomi: 'kensei', rakshasa: 'shura' };
  /* 原地替換（16_growth 的閉包都指向同一個陣列／物件） */
  GR.JOBS.length = 0; NJ.forEach(j => GR.JOBS.push(j)); for (const k in GR.JB) delete GR.JB[k]; NJ.forEach(j => { GR.JB[j.id] = j; });
  const JB = GR.JB, jd = GR.jd, jlv = id => (jd().lv[id] || 0);
  const learned = (job, a) => jlv(job.id) >= a[0];
  /* 經驗曲線：Lv100 ≈ 長期目標（一般怪 1、精英 5、頭目 30） */
  const need = L => Math.round(12 + 1.6 * Math.pow(L, 1.45));
  GR.need = need;

  /* ============================ 舊存檔轉換 ============================ */
  function migrate() { const r = d(); if (!r) return; const j = jd(); if (j.v2) return;
    const lv = {}, xp = {};
    for (const k in j.lv) { if (k === 'leon') { lv.leon = j.lv.leon; continue; } const to = OLD[k] || k; if (!JB[to]) continue; lv[to] = Math.max(lv[to] || 0, Math.min(100, (j.lv[k] || 0) * 2)); xp[to] = 0; }
    lv.samurai = Math.max(1, lv.samurai || 1); j.lv = lv; j.xp = Object.assign({}, xp, { leon: (j.xp || {}).leon }); j.cur = OLD[j.cur] || j.cur; if (!JB[j.cur]) j.cur = 'samurai';
    if (j.skin && JB[j.skin] && j.skin !== 'samurai') j.skin = 'samurai'; if (j.skin && OLD[j.skin]) j.skin = 'samurai';
    j.ext = [null, null, null, null, null]; j.v2 = 1; G.SAVE.markDirty(); try { R().recalc(); } catch (x) {} }
  setInterval(() => { try { if (G.SAVE && G.SAVE.data && G.mode !== 'title') migrate(); } catch (x) {} }, 500);

  /* ============================ 二、規則覆寫 ============================ */
  GR.reqOk = job => !job.req || (G.DOJO && G.DOJO.gated() ? G.DOJO.jobOk(job.id) || jlv(job.id) > 0 : GR.chapter() >= job.req[2]);   /* r3.700.0：道場制度下轉職看段位／劍豪（已練過的職業保留） */
  GR.reqText = job => !job.req ? '初始職業' : G.DOJO && G.DOJO.gated() ? G.DOJO.jobText(job.id) : '第 ' + job.req[2] + ' 章開放';
  GR.extSlots = () => { const L = jlv(jd().cur); return 3 + (L >= 50 ? 1 : 0) + (L >= 100 ? 1 : 0); };
  GR.extList = () => { const out = []; for (const j of NJ) if (j.id !== jd().cur) j.ab.forEach((a, i) => { if (a[1] === '被動' && learned(j, a)) out.push(j.id + ':' + i); }); return out; };
  GR.mvLv = () => { const L = jlv(jd().cur); return L >= 80 ? 5 : L >= 60 ? 4 : L >= 40 ? 3 : L >= 20 ? 2 : 1; };
  (function hm() { const W = G.WPN; if (!W || !GR.mvMul) return setTimeout(hm, 80); const mm0 = GR.mvMul, T = [1, 1.25, 1.5, 1.8, 2.2];
    GR.mvMul = function () { const L = jlv(jd().cur); if (W._mvLv) return mm0.apply(this, arguments); const base0 = L >= 30 ? 2.6 : T[W.mvLv() - 1], f = mm0.apply(this, arguments) / base0; return (L >= 100 ? 2.6 : T[GR.mvLv() - 1]) * f; }; })();
  GR.gainJxp = function (n) { const j = jd(), id = j.cur, job = JB[id]; if (!job) return; if (G.LEON && G.LEON.on && G.LEON.on()) return;
    j.xp[id] = (j.xp[id] || 0) + n; j.lv[id] = j.lv[id] || 1; let up = false;
    while (j.lv[id] < job.max && j.xp[id] >= need(j.lv[id])) { j.xp[id] -= need(j.lv[id]); j.lv[id]++; up = true; }
    if (j.lv[id] >= job.max) j.xp[id] = 0;
    if (up) { const L = j.lv[id], a = job.ab.find(x => x[0] === L); G.UI.banner(job.n + '　職業 Lv ' + L, a ? '習得【' + a[2] + '】' + a[3] : '每級加成提升'); R().recalc(); }
    G.SAVE.markDirty(); };
  /* 生效的效果：目前職業每級加成＋本職能力＋兼修＋修練。會破上限的屬性另外收進 GR.JX */
  const BRK = ['crit', 'critD', 'cdr', 'dr', 'ls'];
  GR.JX = {};
  GR.effects = function () { const j = jd(), cj = GR.cur(), E = [], lo = !!(G.LEON && G.LEON.on && G.LEON.on()), JX = { crit: 0, critD: 0, cdr: 0, dr: 0, ls: 0 };
    const push = e => { const o = {}; for (const k in e) { if (BRK.includes(k)) JX[k] += e[k]; else o[k] = e[k]; } E.push(o); };
    if (!lo) { const L = jlv(cj.id), o = {}; for (const k in cj.per) o[k] = cj.per[k] * L; push(o);
      for (const a of cj.ab) if (learned(cj, a)) push(a[4]);
      for (let i = 0; i < GR.extSlots(); i++) { const k = j.ext[i]; if (!k || !GR.extList().includes(k)) continue; const [, a] = GR.abOf(k); push(a[4]); } }
    for (const t of GR.TRAIN) { const lv = d().train[t.id] || 0; if (!lv || t.na) continue; const o = {}; for (const k in t.per) o[k] = t.per[k] * (GR.tEff ? GR.tEff(lv) : lv); if (lv >= 5 && t.lv5) o.rt = t.lv5; E.push(o); const l10 = (GR.TB && GR.TB[t.id] && GR.TB[t.id].lv10) || t.lv10; if (lv >= 10 && l10) E.push({ rt: l10 }); }   /* r3.720.0：滿級特效原本在這裡被洗掉 */
    GR.JX = JX; return E; };
  /* 突破上限：所有 recalc 包裝之後再加（延後安裝，確保在最外層） */
  setTimeout(function hr() { const R0 = R(); if (!R0 || !R0.recalc) return setTimeout(hr, 100); const rc0 = R0.recalc;
    R0.recalc = function () { const r = rc0.apply(this, arguments), S = R0.S, X = GR.JX || {}; if (!S) return r;
      S.crit = Math.min(100, (S.crit || 0) + (X.crit || 0)); S.critD = (S.critD || 0) + (X.critD || 0); S.cdr = Math.min(60, (S.cdr || 0) + (X.cdr || 0));
      S.dr = Math.min(80, (S.dr || 0) + (X.dr || 0)); S.ls = Math.min(30, (S.ls || 0) + (X.ls || 0)); S._jx = X; return r; };
    try { R0.recalc(); } catch (x) {} }, 1500);

  /* ============================ 三、能力效果 ============================ */
  const F = () => GR.F || {}, A = () => GR.A || {}, st = GR.st;
  const alive = e => e && e.st !== 'dead' && e.hp > 0 && !e.ally;
  const KU = (pal, fn) => { const K = G.KF; if (K && K.use) try { K.use(pal, fn); } catch (x) {} };
  const isYokai = e => { const t = e.type || ''; if (/^(ashigaru|samurai|ronin|sanzoku|sohei|h_|teppo|yumi|ninja|bushi|gd_|ts_yuan|rg_)/.test(t)) return false; return !(G.ENEMY_IDX && G.ENEMY_IDX[t] && /soldier|human/.test(G.ENEMY_IDX[t].cls || '')); };
  const brk = (e, f) => { const was = e._j2b && e._j2b > G.t; e._j2b = Math.max(e._j2b || 0, G.t + f); if (!was) G.NUMS.push({ x: e.x, y: e.y - HH() * SC().depth(e.y) * (e.ratio || 1) * 1.1, v: '破防', t: 0 }); };
  const SC = () => G.SC;
  st.j2 = { last: null, tenkaT: 0, ryuT: 0, ittoCd: 0, hurtT: -999, shisen: 0, omi: 0, omiT: 0, bouT: 0, bouCd: 0, iwCd: 0, mkT: 0, kaenT: 0, kaenOn: 0, goma: 0, mzT: 0 };
  const J = st.j2;
  /* 傷害倍率 */
  const dm0 = GR.dmgMul; GR.dmgMul = function (e) { let m = dm0.apply(this, arguments) - 1; const f = F(), a = H.act;
    if (f.j2_tenka && J.tenkaT > G.t) m += 0.3;
    if (f.j2_renmen && a && a.kind === 'atk') { const wp = G.WPN.cur(); if (wp && H.combo === wp.combo.length - 1) m += 0.2; }
    if (f.j2_ikari) m += 0.03 * Math.floor((1 - H.hp / H.hpMax) * 10);
    if (e && f.j2_tsuigeki && e.hp < e.hpMax * 0.3) m += 0.2;
    if (e && f.j2_hagun && (e.elite || e.boss || e.bb)) m += 0.15;
    if (e && f.j2_chinkon && isYokai(e)) m += 0.12;
    if (e && e._j2b > G.t) m += 0.15;
    if (e && f.j2_nusou && (e.stun > 0 || e.dizzy)) m += 0.25;
    if (a && a._j2h && a._j2h.size >= 2 && A().aoeP) m += A().aoeP / 100;
    return 1 + m; };
  /* 命中：強制會心、心眼、破綻、水刃、廣目、破防率、範圍計數 */
  let inner = 0;
  (function hd() { if (!G.damageOni) return setTimeout(hd, 50); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
      const hero = e && alive(e) && !(opt && (opt.party || opt.rune)) && !inner; if (!hero) return d0.apply(this, arguments);
      const f = F(), a = H.act, S = R().S; let cd0 = null;
      if (f.j2_ryusui && J.ryuT > G.t) { fc = true; J.ryuT = 0; }
      if (a && a._itto) fc = true;
      if (f.j2_shingan && (e.boss || e.bb) && S) { cd0 = S.critD; S.critD += 20; }
      const n0 = G.NUMS.length, h0 = e.hp; let r;
      try { r = d0.call(this, e, mult, big, fc, opt); } finally { if (cd0 !== null) S.critD = cd0; }
      try { if (!(e.hp < h0)) return r; const num = G.NUMS.length > n0 ? G.NUMS[G.NUMS.length - 1] : null, crit = !!(num && num.crit);
        if (a) { a._j2h = a._j2h || new Set(); a._j2h.add(e); if (f.j2_goma && (a.kind === 'skill' || a.kind === 'ult') && a._j2h.size >= 3 && !a._j2g) { a._j2g = 1; J.goma = 1; } }
        if (crit && f.j2_haten && Math.random() < 0.15) brk(e, 120);
        if (f.j2_dokume && Math.random() < 0.05) { e.stun = Math.max(e.stun || 0, e.boss || e.bb ? 30 : 90); G.NUMS.push({ x: e.x, y: e.y - HH() * 1.2, v: '暈眩', t: 0 }); }
        if (f.j2_gomain && G.t >= (J.gmCd || 0)) { J.gmCd = G.t + 900; for (const q of G.E) if (alive(q) && Math.hypot(q.x - e.x, (q.y - e.y) * 1.4) < HH() * 2) q.stun = Math.max(q.stun || 0, 60); KU('ember', () => G.KF.burst(e.x, e.y - HH() * 0.4, HH() * 0.3, 1.4, 0)); }
        if (big && f.j2_saikou) brk(e, 300);
        if (A().brkC && Math.random() < A().brkC / 100) brk(e, 180);
        inner = 1;
        if (crit && f.j2_mizu && G.t - J.mzT > 20) { J.mzT = G.t; G.damageOni(e, 0.5, false, false, { rune: 1 }); KU('moon', () => G.KF.scar(e.x, e.y - HH() * 0.5, H.face, 1.4)); }
        if (f.j2_koumoku) { let b = null, bd = HH() * 1.6; for (const q of G.E) if (q !== e && alive(q)) { const dd = Math.hypot(q.x - e.x, (q.y - e.y) * 1.6); if (dd < bd) { bd = dd; b = q; } } if (b) G.damageOni(b, mult * 0.3, false, false, { rune: 1 }); }
      } catch (x) {} finally { inner = 0; }
      return r; }; })();
  /* 招式 */
  const os0 = GR.onSkill; GR.onSkill = function (a, s, key) { const r = os0.apply(this, arguments); const f = F();
    try { if (f.j2_tenka && s && J.last && J.last !== s.id) { J.tenkaT = G.t + 300; KU('holy', () => G.KF.aura(40)); } if (s) J.last = s.id;
      if (f.j2_kessai && H.hp > H.hpMax * 0.05) { H.hp -= Math.round(H.hpMax * 0.03); a.gm = (a.gm || 1) * 1.25; }
      if (f.j2_itto && G.t >= J.ittoCd) { a._itto = 1; a.gm = (a.gm || 1) * 1.5; J.ittoCd = G.t + 600; }
      if (J.goma && key) { J.goma = 0; G.STORY.later(1, () => { if (H.cd && H.cd[key]) H.cd[key] = Math.round(H.cd[key] * 0.5); }); }
      if (f.j2_shinsetsu && s && (s.t === '奧義' || /秘傳/.test(s.t || ''))) G.STORY.later(40, () => { for (const q of G.E) if (alive(q) && Math.hypot(q.x - H.x, q.y - H.y) < HH() * 3) q.stun = Math.max(q.stun || 0, 60); });
    } catch (x) {} return r; };
  /* 擊殺 */
  const ok0 = GR.onKill; GR.onKill = function (e) { ok0.apply(this, arguments); const f = F();
    if (f.j2_shiketsu) H.hp = Math.min(H.hpMax, H.hp + Math.round(H.hpMax * 0.02));
    if (f.j2_zanshin && H.cd) for (const k in H.cd) H.cd[k] = Math.max(0, H.cd[k] - 60); };
  /* 閃身 */
  const od0 = GR.onDodge; GR.onDodge = function () { od0.apply(this, arguments); if (F().j2_ryusui) J.ryuT = G.t + 120; };
  /* 受傷 */
  const near = r => G.E.filter(q => alive(q) && Math.hypot(q.x - H.x, (q.y - H.y) * 1.4) < HH() * r).length;
  const tk0 = GR.taken; GR.taken = function (d0, e) { const f = F(); let k = 1;
    if (f.j2_kenshu && G.t - J.hurtT < 120) k *= 0.85; if (f.j2_iatsu && near(2) > 0) k *= 0.9; if (f.j2_kongou && H.hp < H.hpMax * 0.5) k *= 0.85; if (J.kuriT > G.t) k *= 0.5; if (f.j2_kongo && near(2.5) >= 3) k *= 0.85;
    return tk0.call(this, d0 * k, e); };
  const oh0 = GR.onHurt; GR.onHurt = function () { oh0.apply(this, arguments); const f = F(); J.hurtT = G.t;
    if (H.hp <= 0 && f.j2_shisen && !J.shisen) { J.shisen = 1; H.hp = 1; H.inv = Math.max(H.inv || 0, 40); G.UI.toast('死戰：保留 1 點生命'); KU('ember', () => G.KF.aura(40)); }
    if (H.hp <= 0 && f.j2_omikami && !J.omi) { J.omi = 1; H.hp = Math.round(H.hpMax * 0.5); H.inv = Math.max(H.inv || 0, 90); J.omiT = G.t + 480; J.omiX = H.x; J.omiY = H.y; G.UI.banner('大御神', '日輪升起——再站起來'); KU('holy', () => G.KF.light(H.x, H.y, 2.2, 40, 1)); }
    const ring = () => { inner = 1; try { for (const q of G.E) if (alive(q) && Math.hypot(q.x - H.x, (q.y - H.y) * 1.4) < HH() * 1.8) G.damageOni(q, 1.2, true, false, { rune: 1 }); } finally { inner = 0; } KU('ember', () => G.KF.burst(H.x, H.y, HH() * 0.5, 1.6, 0)); };
    if (H.hp > 0 && f.j2_fudomyo && Math.random() < 0.15) ring();
    else if (H.hp > 0 && A().ctrC && Math.random() < A().ctrC / 100) ring(); };
  const ls0 = GR.lsMul; GR.lsMul = function () { return ls0.apply(this, arguments) * (J.bouT > G.t ? 2 : 1); };
  const reset = () => { J.shisen = 0; J.omi = 0; J.omiT = 0; J.kaenOn = 0; };
  { const en0 = G.SC.enter; G.SC.enter = function () { reset(); return en0.apply(this, arguments); }; }
  (function hb() { const B = G.BOSS; if (!B || !B.start) return setTimeout(hb, 80); const bs0 = B.start; B.start = function () { J.shisen = 0; J.omi = 0; return bs0.apply(this, arguments); }; })();
  (function hk() { if (!G.knockHero) return setTimeout(hk, 80); const k0 = G.knockHero; G.knockHero = function () { if (F().j2_fudo) return; return k0.apply(this, arguments); }; })();
  (function hp() { const PY = G.PARTY; if (!PY || !PY.hurt) return setTimeout(hp, 80); const h0 = PY.hurt; PY.hurt = function (Pp, atk) { if (F().j2_jikou) arguments[1] = atk * 0.9; return h0.apply(this, arguments); }; })();
  (function hs() { const SH = G.SHOP; if (!SH || !SH.quick) return setTimeout(hs, 120); const q0 = SH.quick; SH.quick = function () { const h0 = H.hp, r = q0.apply(this, arguments); const gain = H.hp - h0; if (F().j2_shoko && gain > 0) H.hp = Math.min(H.hpMax, H.hp + Math.round(gain * 0.3));
      if (F().j2_danko && gain > 0 && G.PARTY && G.PARTY.list) for (const Pp of G.PARTY.list) { if (!Pp || Pp.st === 'down') continue; const mx = Pp.hpMax || (G.PARTY.stats && G.PARTY.stats(Pp.id).hp) || 0; if (mx && Math.hypot(Pp.x - H.x, Pp.y - H.y) < HH() * 4) Pp.hp = Math.min(mx, Pp.hp + gain * 0.5); } return r; }; })();
  /* 每格 */
  const sp0 = GR.step; GR.step = function () { sp0.apply(this, arguments); if (G.mode !== 'play' || G.MENU.open) return; const f = F();
    try {
      if (f.j2_chosoku && G.t % 300 === 0 && H.hp > 0) H.hp = Math.min(H.hpMax, H.hp + Math.round(H.hpMax * 0.02));
      if (f.j2_kurikara && H.hp > 0 && H.hp < H.hpMax * 0.3 && G.t >= (J.kuriCd || 0)) { J.kuriCd = G.t + 7200; J.kuriT = G.t + 480; G.UI.banner('倶利伽羅', '8 秒：受到傷害減半、持續回血'); }
      if (J.kuriT > G.t) { if (G.t % 60 === 0) H.hp = Math.min(H.hpMax, H.hp + Math.round(H.hpMax * 0.05)); if (G.t % 18 === 0) KU('ember', () => G.KF.aura(24)); }
      if (f.j2_fudo && H._ys) { const Y = H._ys, P0 = J.ys0 || (J.ys0 = {}); for (const k in Y) { if (k === 'psnA') continue; const v = Y[k] || 0, o = P0[k] || 0; if (v > o + 1) Y[k] = o + Math.round((v - o) / 2); P0[k] = Y[k]; } }
      if (f.j2_iwato && H.hp > 0 && H.hp < H.hpMax * 0.4 && G.t >= J.iwCd) { J.iwCd = G.t + 3600; st.shield = Math.max(st.shield || 0, Math.round(H.hpMax * 0.2)); G.UI.toast('天岩戶：光盾'); KU('holy', () => G.KF.light(H.x, H.y, 1.4, 30, 0.9)); }
      if (f.j2_mikou && ++J.mkT >= 900) { J.mkT = 0; const Y = H._ys; let n = 0; if (Y) for (const k in Y) if (Y[k] > 0 && k !== 'psnA') { Y[k] = 0; n++; } if (n) { G.UI.toast('御光：淨化'); KU('holy', () => G.KF.glint(H.x, H.y - HH() * 0.6, 0, 1, 16)); } }
      if (f.j2_shoufu && G.t % 60 === 0 && G.PARTY && G.PARTY.list) for (const Pp of G.PARTY.list) { if (!Pp || Pp.st === 'down' || !(Pp.hp > 0)) continue; const mx = Pp.hpMax || (G.PARTY.stats && G.PARTY.stats(Pp.id).hp) || 0; if (mx && Math.hypot(Pp.x - H.x, Pp.y - H.y) < HH() * 4) Pp.hp = Math.min(mx, Pp.hp + mx * 0.01); }
      if (f.j2_bousou && H.hp > 0 && H.hp < H.hpMax * 0.3 && G.t >= J.bouCd) { J.bouCd = G.t + 5400; J.bouT = G.t + 600; G.BUFF.add('aspd', 30, 600); G.UI.banner('修羅暴走', '10 秒：攻速 +30%、吸血加倍'); }
      if (J.bouT > G.t && G.t % 20 === 0) KU('ember', () => G.KF.aura(22));
      if (J.tenkaT > G.t && G.t % 24 === 0) KU('holy', () => G.KF.aura(26));
      if (J.omiT > G.t) { if (G.t % 30 === 0) { inner = 1; try { for (const q of G.E) if (alive(q) && Math.hypot(q.x - J.omiX, (q.y - J.omiY) * 1.4) < HH() * 2.2) G.damageOni(q, 0.5, false, false, { rune: 1 }); } finally { inner = 0; }
          if (Math.hypot(H.x - J.omiX, H.y - J.omiY) < HH() * 2.2) H.hp = Math.min(H.hpMax, H.hp + Math.round(H.hpMax * 0.01)); }
        if (G.t % 40 === 0) KU('holy', () => G.KF.light(J.omiX, J.omiY, 2.2, 44, 0.7)); }
      const foes = G.E.some(q => alive(q) && Math.hypot(q.x - H.x, q.y - H.y) < HH() * 6);
      if (f.j2_kaen && foes && ++J.kaenT >= 1200) { J.kaenT = 0; J.kaenOn = G.t + 300; G.UI.toast('火焰光'); }
      if (J.kaenOn > G.t) { if (G.t % 30 === 0) { inner = 1; try { for (const q of G.E) if (alive(q) && Math.hypot(q.x - H.x, (q.y - H.y) * 1.4) < HH() * 1.9) G.damageOni(q, 0.4, false, false, { rune: 1 }); } finally { inner = 0; } }
        if (G.t % 15 === 0) KU('ember', () => G.KF.burst(H.x, H.y - HH() * 0.6, HH() * 0.3, 1, 0)); }
    } catch (x) { console.warn('job2', x); } };

  /* ============================ 四、職業頁 ============================ */
  const chain = M.PAGE['職業'];   /* 原本的清單頁（含里歐、純外觀）→ 外觀分頁用 */
  const UV = () => G.UIV2;
  const PAL = { samurai: '#8a6a3a', kensei: '#3c6a9a', shura: '#9a2f2a', amaterasu: '#b8862a', myoo: '#7a3a6a' };
  const fmt = v => (Math.round(v * 100) / 100).toString();
  const STN = { atkP: ['攻擊', '%'], defP: ['防禦', '%'], hpP: ['生命', '%'], profP: ['熟練度獲得', '%'], crit: ['會心率', '%'], critD: ['會心傷害', '%'], cdr: ['冷卻縮減', '%'], ls: ['吸血', '%'], regen: ['每秒回復', '%'], aoeP: ['範圍傷害', '%'], brkC: ['破防率', '%'], ctrC: ['反擊率', '%'], jxpP: ['職業經驗', '%'], allyDmg: ['夥伴傷害', '%'], dr: ['減傷', '%'] };
  let pick = null;   /* 兼修選單：{ i } */
  const RAW = f => function () { const U = UV(), a = arguments, t = this; return U && U.on && U.rawRun ? U.rawRun(() => f.apply(t, a)) : f.apply(t, a); };
  M.PAGE['職業'] = RAW(function (x, y, w, h) { const { hit, button } = M.ui, j = jd(), U = UV(), cur = j.cur, sel = JB[M.sel.jobN] ? M.sel.jobN : cur, job = JB[sel], L = jlv(sel), fs = G.FS();
    /* 頂部：五張職業卡 */
    const ch = 58 * Math.min(1.15, fs), gap = 6, cw = (w - gap * 4) / 5;
    NJ.forEach((jb, i) => { const cx = x + i * (cw + gap), ok = GR.reqOk(jb), lv = jlv(jb.id), on = jb.id === sel, isCur = jb.id === cur;
      if (U && U.on) U.card(cx, y, cw, ch); else { ctx.fillStyle = 'rgba(239,229,210,.95)'; G.rr(cx, y, cw, ch, 8); ctx.fill(); }
      if (isCur) { ctx.fillStyle = 'rgba(246,227,189,.9)'; G.rr(cx + 2, y + 2, cw - 4, ch - 4, 7); ctx.fill(); }
      ctx.strokeStyle = on ? '#7a3a1a' : isCur ? '#c9902f' : 'rgba(0,0,0,0)'; ctx.lineWidth = on ? 2.5 : 2; G.rr(cx + 1, y + 1, cw - 2, ch - 2, 8); ctx.stroke();
      ctx.fillStyle = PAL[jb.id]; ctx.fillRect(cx + 8, y + 8, 4, ch * 0.42);
      G.txt(jb.n, cx + 18, y + 8 + ch * 0.2, 15, ok ? '#2a1d10' : '#9a8a70', 'left', G.FONT_S, 900);
      G.txt(ok ? 'Lv ' + lv : '🔒', cx + cw - 8, y + 8 + ch * 0.2, 12, ok ? '#5a3220' : '#9a8a70', 'right', G.FONT, 800);
      G.txt(ok ? jb.role : GR.reqText(jb), cx + 18, y + ch * 0.62, 10, '#7a5a3a', 'left', G.FONT, 600);
      const bw = cw - 16, r = lv >= jb.max ? 1 : Math.min(1, (j.xp[jb.id] || 0) / need(Math.max(1, lv))); ctx.fillStyle = 'rgba(120,90,50,.2)'; G.rr(cx + 8, y + ch - 10, bw, 4, 2); ctx.fill(); ctx.fillStyle = PAL[jb.id]; G.rr(cx + 8, y + ch - 10, bw * (ok ? r : 0), 4, 2); ctx.fill();
      if (isCur) { ctx.fillStyle = '#7a3a1a'; G.rr(cx + cw - 38, y + ch * 0.46, 32, 15, 7); ctx.fill(); G.txt('目前', cx + cw - 22, y + ch * 0.46 + 8, 9, '#fff3d6', 'center', G.FONT, 800); }
      hit(cx, y, cw, ch, () => { M.sel.jobN = jb.id; M.sel.abN = null; pick = null; }); });
    const y2 = y + ch + 8, h2 = h - ch - 8, lw = Math.max(170, Math.min(240, w * 0.3)), rx = x + lw + 8, rw = w - lw - 8;
    /* 左：加成合計＋轉職 */
    if (U && U.on) { U.card(x, y2, lw, h2); U.plaque(job.n + ' Lv' + L + ' 加成', x + 10, y2 + 8, 12); } else G.txt(job.n + ' Lv' + L, x + 10, y2 + 16, 13, C.gold, 'left');
    let yy = y2 + 40 * fs; const RW = 24 * fs;
    for (const k in job.per) { const [n, u] = STN[k] || [k, '']; const v = job.per[k] * L, neg = k === 'cdr'; if (U && U.zebra) U.zebra(Object.keys(job.per).indexOf(k), x + 6, yy - RW / 2, lw - 12, RW - 2);
      G.txt(n, x + 12, yy, 12, '#3a2a18', 'left', G.FONT, 700); G.txt((neg ? '−' : '+') + fmt(v) + u, x + lw - 12, yy, 13, '#7a3a1a', 'right', G.FONT, 900); yy += RW; }
    G.txt(L >= job.max ? '已滿級' : '下一級 ' + Math.floor(j.xp[sel] || 0) + '／' + need(Math.max(1, L)), x + 12, yy + 2, 10, '#7a5a3a', 'left', G.FONT, 600);
    const ok = GR.reqOk(job), canC = GR.canChange(), lo = !!(G.LEON && G.LEON.on && G.LEON.on());
    const blabel = sel === cur && !lo ? '目前職業' : !ok ? GR.reqText(job) : canC ? '轉職為' + job.n : '轉職需在神社';
    button(x + 10, y2 + h2 - 40, lw - 20, 30, blabel, sel === cur && !lo || !ok || !canC ? null : () => { if (GR.change(sel)) { pick = null; } }, sel === cur && !lo || !ok || !canC ? 'off' : 'main');
    /* 右上：能力路線 */
    const rh1 = Math.round(h2 * 0.6); if (U && U.on) { U.card(rx, y2, rw, rh1); U.plaque('能力路線', rx + 10, y2 + 8, 12); }
    const nw = (rw - 20 - 9 * 4) / 10, nh = Math.min(rh1 - 96 * fs, 54 * fs), ny = y2 + 34 * fs, abSel = M.sel.abN !== null && M.sel.abN !== undefined ? M.sel.abN : job.ab.findIndex(a => L < a[0]) - 1;
    job.ab.forEach((a, i) => { const nx = rx + 10 + i * (nw + 4), got = L >= a[0], ex = a[1] === '專屬', on = i === abSel;
      ctx.fillStyle = got ? 'rgba(246,227,189,.95)' : 'rgba(210,198,175,.75)'; G.rr(nx, ny, nw, nh, 6); ctx.fill();
      if (ex) { ctx.strokeStyle = '#b8442f'; ctx.lineWidth = 2; G.rr(nx + 1, ny + 1, nw - 2, nh - 2, 6); ctx.stroke(); }
      if (on) { ctx.strokeStyle = '#2a1d10'; ctx.lineWidth = 2.5; G.rr(nx, ny, nw, nh, 6); ctx.stroke(); }
      ctx.fillStyle = got ? (ex ? '#b8442f' : PAL[job.id]) : '#c9b28a'; ctx.beginPath(); ctx.arc(nx + nw / 2, ny + nh * 0.32, Math.min(nw, nh) * 0.2, 0, 6.283); ctx.fill();
      G.txt(String(a[0]), nx + nw / 2, ny + nh * 0.32 + 1, 9, '#fff', 'center', G.FONT, 900);
      const [t, s] = U && U.fit ? U.fit(a[2], nw - 4, 11, 800) : [a[2], 11]; G.txt(t, nx + nw / 2, ny + nh * 0.74, s, got ? '#2a1d10' : '#8a7a64', 'center', G.FONT_S, 800);
      hit(nx, ny, nw, nh, () => { M.sel.abN = i; }); });
    const A0 = job.ab[Math.max(0, abSel)]; if (A0) { const got = L >= A0[0], ty = ny + nh + 13 * fs;
      G.txt('Lv' + A0[0] + ' ' + A0[2] + '（' + (A0[1] === '專屬' ? '專屬' : '被動・可兼修') + (got ? '' : '・未學會') + '）', rx + 12, ty, 12, A0[1] === '專屬' ? '#b8442f' : '#3c5a7a', 'left', G.FONT, 900);
      G.wrap(A0[3], rw - 24).slice(0, 2).forEach((l, i) => G.txt(l, rx + 12, ty + 17 * fs + i * 15 * fs, 11.5, '#2a1d10', 'left', G.FONT, 600)); }
    /* 右下：兼修能力 */
    const y3 = y2 + rh1 + 6, h3 = h2 - rh1 - 6, nS = GR.extSlots(); if (U && U.on) { U.card(rx, y3, rw, h3); U.plaque('兼修能力 ' + j.ext.slice(0, nS).filter(Boolean).length + '／' + nS + (sel !== cur ? '（目前職業：' + JB[cur].n + '）' : ''), rx + 10, y3 + 8, 12); }
    const sw = (rw - 20 - 4 * 6) / 5, sh = h3 - 40 * fs, sy = y3 + 32 * fs, lvC = jlv(cur), valid = GR.extList();
    for (let i = 0; i < 5; i++) { const sx = rx + 10 + i * (sw + 6), open = i < nS, k = j.ext[i] && valid.includes(j.ext[i]) ? j.ext[i] : null;
      ctx.fillStyle = !open ? 'rgba(200,188,165,.7)' : k ? 'rgba(246,227,189,.95)' : 'rgba(225,214,190,.9)'; G.rr(sx, sy, sw, sh, 6); ctx.fill();
      if (pick && pick.i === i) { ctx.strokeStyle = '#7a3a1a'; ctx.lineWidth = 2.5; G.rr(sx, sy, sw, sh, 6); ctx.stroke(); }
      if (!open) { G.txt('🔒', sx + sw / 2, sy + sh * 0.35, 13, '#8a7a64', 'center'); G.txt(JB[cur].n + ' Lv' + (i === 3 ? 50 : 100), sx + sw / 2, sy + sh * 0.7, 10, '#8a7a64', 'center', G.FONT, 700); continue; }
      if (!k) { G.txt('＋', sx + sw / 2, sy + sh / 2, 22, '#9a8a70', 'center', G.FONT, 500); hit(sx, sy, sw, sh, () => { pick = pick && pick.i === i ? null : { i }; }); continue; }
      const [jb, a] = GR.abOf(k); G.txt(a[2], sx + 8, sy + 14 * fs, 13, '#2a1d10', 'left', G.FONT_S, 900);
      ctx.fillStyle = PAL[jb.id]; G.rr(sx + sw - 36, sy + 6, 30, 15, 4); ctx.fill(); G.txt(jb.n, sx + sw - 21, sy + 14, 9, '#fff', 'center', G.FONT, 800);
      G.wrap(a[3], sw - 14).slice(0, Math.max(1, Math.floor((sh - 26 * fs) / (14 * fs)))).forEach((l, q) => G.txt(l, sx + 7, sy + 32 * fs + q * 14 * fs, 10, '#3a2a18', 'left', G.FONT, 600));
      hit(sx, sy, sw, sh, () => { pick = { i }; }); }
    if (pick) drawPick(x, y, w, h); });
  /* 兼修選單（蓋在職業頁上） */
  function drawPick(x, y, w, h) { const { hit, button } = M.ui, j = jd(), U = UV(), i = pick.i, list = GR.extList().filter(k => !j.ext.some((e, q) => q !== i && e === k)), fs = G.FS();
    const pw = Math.min(520, w - 40), ph = h - 30, px = x + (w - pw) / 2, py = y + 15; hit(x, y, w, h, () => {});
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x, y, w, h); if (U && U.on) { U.card(px, py, pw, ph); U.plaque('選擇兼修能力（第 ' + (i + 1) + ' 格）', px + 12, py + 10, 12); }
    const RH = 34 * fs, top = py + 40 * fs, off = M.ui.scrollArea('j2pick', px, top, pw, ph - 90 * fs, list.length * RH + 6); M.ui.clip(px, top, pw, ph - 90 * fs);
    if (!list.length) G.txt('還沒有可以兼修的被動——練其他職業到 Lv10 以上', px + pw / 2, top + 30, 12, '#7a5a3a', 'center', G.FONT, 700);
    list.forEach((k, n) => { const yy = top + n * RH + off; if (yy + RH < top || yy > top + ph) return; const [jb, a] = GR.abOf(k), on = j.ext[i] === k; if (U && U.zebra) U.zebra(n, px + 8, yy, pw - 16, RH - 2);
      if (on) { ctx.strokeStyle = '#7a3a1a'; ctx.lineWidth = 2; G.rr(px + 8, yy, pw - 16, RH - 2, 5); ctx.stroke(); }
      ctx.fillStyle = PAL[jb.id]; G.rr(px + 14, yy + RH / 2 - 8, 34, 16, 4); ctx.fill(); G.txt(jb.n, px + 31, yy + RH / 2, 10, '#fff', 'center', G.FONT, 800);
      G.txt(a[2], px + 56, yy + RH / 2, 13, '#2a1d10', 'left', G.FONT_S, 900); G.txt(G.wrap(a[3], pw - 150)[0], px + 120, yy + RH / 2, 11, '#3a2a18', 'left', G.FONT, 600);
      hit(px + 8, yy, pw - 16, RH - 2, () => { j.ext[i] = k; pick = null; R().recalc(); G.SAVE.markDirty(); }); });
    ctx.restore();
    const by = py + ph - 42 * fs; button(px + 12, by, (pw - 36) / 2, 30, '卸下', j.ext[i] ? () => { j.ext[i] = null; pick = null; R().recalc(); G.SAVE.markDirty(); } : null, j.ext[i] ? null : 'off');
    button(px + 24 + (pw - 36) / 2, by, (pw - 36) / 2, 30, '關閉', () => { pick = null; }); }
  /* 外觀分頁：原本的清單頁，只留武士（原本外觀）＋里歐＋純外觀 */
  if (!M.TABS.includes('外觀')) { const i = M.TABS.indexOf('修練'); M.TABS.splice(i < 0 ? M.TABS.length : i + 1, 0, '外觀'); }
  if (M.GROUPS && M.GROUPS[0] && !M.GROUPS[0][1].some(s => s[1] === '外觀')) M.GROUPS[0][1].push(['外觀', '外觀']);
  let lookRestore;   /* r3.433.0：點清單是在畫面之外觸發（寫進 sel.job），下一格又被 sel.look 蓋掉 → 換不了外觀。偵測 sel.job 被點過就收進 sel.look */
  M.PAGE['外觀'] = function (x, y, w, h) { if (!chain) return; if (lookRestore !== undefined && M.sel.job !== lookRestore.v) { M.sel.look = M.sel.job; M.sel.job = lookRestore.v; } const JS = GR.JOBS.slice(), keep = GR.JOBS.filter(q => q.id === 'samurai'), sj = M.sel.job, j = jd(), n0 = M.hits.length;
    GR.JOBS.length = 0; keep.forEach(q => GR.JOBS.push(q)); M.sel.job = M.sel.look || 'samurai';
    const tx0 = G.txt; G.txt = function (t) { if (typeof t === 'string') { if (/^職業總等級/.test(t)) arguments[0] = '外觀（只換樣子，招式與能力不變）'; else if (/^Lv \d+／100$/.test(t)) arguments[0] = '原本外觀'; else if (t === '目前' || t === '可轉職' || t === '已滿級') arguments[0] = (j.skin || 'samurai') === 'samurai' && !(G.LEON && G.LEON.on && G.LEON.on()) ? '使用中' : '可換'; } return tx0.apply(this, arguments); };
    try { chain.call(this, x, y, w, h); } finally { G.txt = tx0; M.sel.look = M.sel.job; M.sel.job = sj; lookRestore = { v: sj }; GR.JOBS.length = 0; JS.forEach(q => GR.JOBS.push(q)); }
    if (!M.sel.look || M.sel.look === 'samurai') (() => { const lw = Math.min(280, w * 0.44), rx = x + lw + 10, rw = w - lw - 10, C = G.C, A = G.ANIM;
      M.hits = M.hits.filter((b, q) => q < n0 || b.x < rx - 2); ctx.fillStyle = '#16100f'; ctx.fillRect(rx, y, rw, h); M.ui.box(rx, y, rw, h);   /* 不走 RAW：讓羊皮紙主題照常換色（同 176 panel） */
      /* r3.764.0：跟其他外觀同一版型（176_skin2 panel）：標題、右上按鈕、說明、全身預覽 */
      let yy = y + 20; G.txt('武士', rx + 14, yy, 16, C.gold, 'left', G.FONT, 900);
      const using = (j.skin || 'samurai') === 'samurai' && !(G.LEON && G.LEON.on && G.LEON.on()) && !(G.SKIN2 && G.SKIN2.cur && G.SKIN2.cur()), bw = Math.round(104 * Math.max(1, G.FS()));
      M.ui.button(rx + rw - bw - 10, yy - 12, bw, 26, using ? '外觀使用中' : '換此外觀', using ? null : () => { if (G.LEON && G.LEON.on && G.LEON.on() && G.LEON.setOn) G.LEON.setOn(0); GR.setSkin('samurai'); R().recalc(); G.UI.toast('外觀：武士'); }, using ? 'main' : '');
      yy += 24; ctx.font = `600 ${11 * G.FS()}px ${G.FONT}`; for (const l of G.wrap('紅頭帶、朱紅鎧甲的武士。換上後，任何武器都會顯示這個外觀（招式與特效不變）。', rw - 28)) { G.txt(l, rx + 14, yy, 11, C.ink, 'left', G.FONT, 600); yy += 17 * G.FS(); }
      /* 預覽：主角本身的動作（待機＋普攻輪播），用目前武器 */
      const u = G.WPN && G.WPN.unit && G.WPN.unit(), py = y + h - 16, ph = Math.min(h - (yy - y) - 30, 170); if (!u || !A || ph < 60) return;
      const seq = ['idle', 'attack_1', 'attack_2', 'attack_3'].filter(k => u.act[k]); if (!seq.length) return;
      const tt = performance.now(), per = 1600, rec = u.act[seq[Math.floor(tt / per) % seq.length]], fr = A.frameAt(rec, rec.loop ? tt % per : (tt % per) * 1.2), sc = ph * 0.78 / (u.refH || 130), cx = rx + rw * 0.42;
      ctx.save(); ctx.beginPath(); ctx.rect(rx + 2, yy, rw - 4, py - yy + 8); ctx.clip(); ctx.fillStyle = 'rgba(30,20,10,.32)'; ctx.beginPath(); ctx.ellipse(cx, py, 22, 7, 0, 0, 6.283); ctx.fill(); A.draw(u, fr, cx, py, sc, false, 1); ctx.restore(); })(); };
  G.JOB2 = { NJ, need, migrate, J, pick: i => { pick = i === null ? null : { i }; } };
})();
