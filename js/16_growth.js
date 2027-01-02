/* ==========================================================================
 * 神諭之地 — 16_growth.js
 * 版本    : r3.896.0  (2027-01-03)　修練與天命重新規劃：基礎、進階、輔助、身法、天命各 10 項，舊點數退回，巔峰每級多 1 點技能點；進階頁也有圓圈；跳過鍵只在說話時出現；回到標題的確認畫面修正
 * 舊版    : r3.884.0  (2027-01-01)　新居民、兩座橋分層、夥伴轉向一條規則、劇情排同一條隊、新台詞、舊圖移到備用分支
 * 舊版    : r3.878.0  (2026-12-31)　武士空手跑步換新圖；天候效果照選的數量走；畫質、立體模型感、天候效果移到效能頁
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 成長：職業、修練、巔峰、稱號、掉落進度
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            120　16_growth
 *           1020　103_title
 *           1160　118_progress
 *           1220　126_peak
 *           1660　180_train10
 *           2250　243_job2
 * ========================================================================== */

/* ■ 16_growth
 * 說明    : 職業（7 職、特性／基本／特殊／極意／覺醒、外掛 3 格、陣營共鳴、總等級獎勵、外觀、頭像）、
 *           修練（共用技能點 26 項）、地圖分頁（章節移動＋未來章節／合戰／副本預留）、BGM／音效。
 * 說明    : 數值依「神諭之地 成長與裝備數值」職業／技能點頁。
 *           靜態加成只在 recalc 時合併進 G.RPG.S（不在每格重算）；觸發型效果走下列掛鉤：
 *             apply(s)        ← 07_rpg.recalc
 *             dmgMul/onHit    ← damageOni 包裝（本檔）
 *             taken/onHurt    ← 03_actors 受擊
 *             onDodge/onSkill ← 03_actors 出招
 *             step()          ← heroStep 包裝（本檔，每格 1 次、無配置）
 *           「未生效」：目前遊戲還沒有對應系統（完美閃避、倒地、藥水、同伴戰鬥、復活、職業終極主動技），UI 會標示。
 */
G.MOD(120, '16_growth', (function () {
  'use strict';
  const H = G.H, M = G.MENU;
  const R = () => G.RPG, d = G.FN.rpg, S = G.FN.save;
  /* ---------- 職業資料 ---------- */
  const J = (id, n, fac, max, req, trait, ab) => ({ id, n, fac, max, req, trait, ab });
  const JOBS = [
    J('samurai', '武士', '中', 20, null, ['武士之心', '攻擊、防禦 +5%；武器熟練度獲得 +20%', { atkP: 5, defP: 5, profP: 20 }], [
      [3, '基本', '鍛體', '生命 +5%', { hpP: 5 }], [5, '特殊', '構え', '站定 1 秒後，下一擊傷害 +40%', { rt: 'kamae' }],
      [7, '基本', '刀術', '攻擊 +3%', { atkP: 3 }], [10, '特殊', '不屈', '受致命傷時保留 1 點生命（冷卻 90 秒）', { rt: 'fukutsu' }],
      [11, '基本', '堅忍', '防禦 +5%', { defP: 5 }], [15, '特殊', '武者修行', '擊殺精英回復 50% 氣力', { rt: 'musha' }],
      [20, '極意', '一意專心', '同一把武器連續使用 30 秒後全傷害 +20%，招式冷卻 −20%', { rt: 'ichii' }]]),
    J('kensei', '劍聖', '光', 20, ['samurai', 10, 1], ['劍心', '完美閃避判定 +50%、攻速 +8%', { aspd: 8 }], [
      [3, '基本', '疎走', '攻速 +3%', { aspd: 3 }], [5, '特殊', '見切', '閃避後 1 秒內的下一擊必定會心', { rt: 'mikiri' }],
      [7, '基本', '心眼', '會心率 +2%', { crit: 2 }], [10, '特殊', '返刃', '防禦成功時自動反擊（150%）', { rt: 'kaeshi' }],
      [11, '基本', '輕身', '閃避冷卻 −5%', { dodgeCd: 5 }], [15, '特殊', '流水', '連段中受擊不中斷', { rt: 'ryusui' }],
      [20, '極意', '劍聖之境', '連段每段 +4%（上限 +40%）；招式冷卻 −30%', { rt: 'kensei', mvCdr: 30 }]]),
    J('tsukuyomi', '月讀', '光', 20, ['kensei', 20, 4], ['月影', '閃避距離 +30%、夜間或暗處傷害 +10%', { dodgeDist: 30 }], [
      [3, '基本', '月華', '會心傷害 +10%', { critD: 10 }], [5, '特殊', '朧', '閃避留下殘影，吸引敵人 2 秒', { rt: 'oboro' }],
      [7, '基本', '夜行', '移速 +3%', { spd: 3 }], [10, '特殊', '月影步', '閃避後 1.5 秒攻速 +20%', { rt: 'tsukihokage' }],
      [11, '基本', '虛影', '閃避無敵 +0.05 秒', { dodgeInv: 3 }], [15, '特殊', '満ち欠け', '會心命中回復 2 氣力', { rt: 'michikake' }],
      [20, '極意', '滿月', '每第 5 次閃避：周圍敵人緩速 40%、所有冷卻 −2 秒', { rt: 'mangetsu' }]]),
    J('amaterasu', '天照', '光', 30, ['tsukuyomi', 20, 8], ['日輪', '受傷 −10%、全抗 +10%', { dr: 10, res: 10 }], G.DATA['16_growth'].JOBS),
    J('shura', '修羅', '闇', 20, ['samurai', 10, 1], ['闘魂', '攻速 +12%、受傷 +5%', { aspd: 12, dr: -5 }], [
      [3, '基本', '猛攻', '攻擊 +3%', { atkP: 3 }], [5, '特殊', '修羅道', '每次命中攻速 +1%（疊 15 層）', { rt: 'shuradou' }],
      [7, '基本', '疾風', '攻速 +3%', { aspd: 3 }], [10, '特殊', '鬥氣', '擊殺後 3 秒移速 +20%、攻擊 +10%', { rt: 'touki' }],
      [11, '基本', '連斬', '連段終結技 +10%', { finP: 10 }], [15, '特殊', '追擊', '終結技後自動追加 1 擊（80%）', { rt: 'tsuigeki' }],
      [20, '極意', '阿修羅', '普攻連段 +1 段；招式不被打斷', { rt: 'ashura' }]]),
    J('rakshasa', '羅剎', '闇', 20, ['shura', 20, 4], ['飢鬼', '吸血 +2%、生命 −10%', { ls: 2, hpP: -10 }], [
      [3, '基本', '嗜血', '吸血 +1%', { ls: 1 }], [5, '特殊', '渴血', '每少 10% 生命，傷害 +4%', { rt: 'katsuketsu' }],
      [7, '基本', '鬼力', '攻擊 +4%', { atkP: 4 }], [10, '特殊', '啃食', '擊殺回復 5% 生命', { rt: 'konshoku' }],
      [11, '基本', '徹骨', '會心傷害 +10%', { critD: 10 }], [15, '特殊', '鬼面', '會心時對周圍濺射 50%', { rt: 'kimen' }],
      [20, '極意', '羅剎天', '生命低於 30% 時吸血 ×3、不受定身暈眩', { rt: 'rasetsuten' }]]),
    J('myoo', '明王', '闇', 30, ['rakshasa', 20, 8], ['憤怒相', '攻擊 +12%、防禦 −10%', { atkP: 12, defP: -10 }], G.DATA['16_growth'].JOBS_2)];
  const JB = {}; JOBS.forEach(j => JB[j.id] = j);
  const TOTAL = [[20, '攻擊、防禦、生命 +2%', { atkP: 2, defP: 2, hpP: 2 }], [40, '職業點獲得 +20%', { jxpP: 20 }], [60, '攻擊、防禦、生命 +3%', { atkP: 3, defP: 3, hpP: 3 }],
    [80, '「氣」獲得 +15%', { qiP: 15 }], [100, '攻擊、防禦、生命 +5%', { atkP: 5, defP: 5, hpP: 5 }], [120, '特殊能力格 +1（3 → 4 格）', { slot: 1 }],
    [140, '陣營共鳴效果 ×1.5', { resoX: 1 }], [160, '稱號「神諭者」：攻擊、防禦、生命 +5%', { atkP: 5, defP: 5, hpP: 5 }]];
  /* ---------- 修練（共用技能點） ---------- */
  const T = (id, cat, n, d1, d5, per, lv5, req, na) => ({ id, cat, n, d1, d5, per, lv5, req: req || 0, na: na || 0 });
  const TRAIN = [
    /* r3.848.0：身法天賦重做（效果都在 342_body2，8 系通用，不加攻擊） */
    T('dodge', '身法', '見切', '完美閃避的判定 +0.1 秒', '完美時，周圍變慢 0.7 秒', {}, null),
    T('dash', '身法', '連步', '身法接另一種身法，能更早接上', '接出來的那一招，多 0.1 秒無敵', {}, null),
    T('decoy', '身法', '受身', '被打中時按身法，翻身脫離；冷卻 −0.4 秒', '那一下只受一半傷害', {}, null),
    T('sprint', '身法', '疾走', '移動速度 +2%', '脫離戰鬥後，移動速度 +20%', { spd: 2 }, 'sprint'),
    T('light', '身法', '身輕', '身法冷卻 −8%', '用身法後，移動速度 +30%，0.5 秒', { dodgeCd: 8 }, 'lightRun'),
    T('leap', '身法', '輕功', '身法的距離、高度 +3%', '動作中，可以推搖桿改變落點', {}, null),
    T('after', '身法', '殘身', '身法無敵時間 +0.01 秒', '身法結束後，再無敵 0.2 秒', {}, null),
    T('spare', '身法', '備步', '每 12 秒多存 1 次身法，每級快 0.6 秒', '最多存 2 次', {}, null),
    T('unbind', '身法', '脫縛', '用身法後 1 秒內，受到的傷害 −2%', '用身法時，解除緩速、中毒、詛咒', {}, null),
    T('kaiki', '身法', '回息', '完美閃避回復 0.5% 生命', '完美閃避後 5 秒內，每秒回復 2 氣力', {}, null),
    T('body', '基礎', '體魄', '生命 +3%', '生命低於 30% 時受傷 −15%', { hpP: 3 }, 'lowDr'),
    T('power', '基礎', '力量', '攻擊 +2%', '會心傷害 +20%', { atkP: 2 }, 'critD20'),
    T('guard', '基礎', '硬氣', '防禦 +3%', '從背後被打，受到的傷害 −30%', { defP: 3 }, null),
    T('calm', '基礎', '靜心', '冷卻縮減 +1.5%', '普攻打中敵人，武技冷卻 −0.2 秒', { cdr: 1.5 }, null),
    T('qisea', '基礎', '氣海', '氣力獲得 +5%', '戰鬥中每秒回復 1 氣力', { qiP: 5 }, null),
    T('insight', '基礎', '洞察', '會心率 +1%', '從背後打敵人，會心率 +20%', { crit: 1 }, null),
    T('ward', '基礎', '護體', '全抗 +3%', '異常狀態時間 −50%', { res: 3 }, null),
    T('mend', '基礎', '療傷', '擊倒敵人回復 0.3% 生命', '離開戰鬥後，每秒回復 3% 生命', {}, null),
    T('swift', '基礎', '快手', '出手速度 +1%', '連續普攻 3 秒後，出手速度再 +10%', { aspd: 1 }, null),
    T('gokei', '基礎', '剛勁', '對韌性的傷害 +3%', '普攻最後一擊把小怪打退更遠', {}, null),
    T('combo', '進階', '連段延伸', '終結技 +5%', '普攻連段多 1 段', { finP: 5 }, null, 40),
    T('counter', '進階', '後之先', '完美閃避後，敵人站不穩的時間 +0.06 秒', '旁邊的敵人也站不穩', {}, null, 40),
    T('mvup', '進階', '招式精研', '招式傷害 +3%', '招式冷卻 −20%', {}, null, 50),
    T('breach', '進階', '破綻追擊', '對暈眩、破綻中的敵人傷害 +6%', '對暈眩、破綻中的敵人必定會心', {}, null, 50),
    T('hakki', '進階', '破氣', '對聚氣中的敵人傷害 +5%', '普攻最後一擊也能打斷聚氣', {}, null, 50),
    T('kuzan', '進階', '空斬', '對浮空的敵人傷害 +4%', '打中浮空的敵人，會再往上抬', {}, null, 60),
    T('wchain', '進階', '武技連鎖', '招式打中後 3 秒內，武技傷害 +5%', '武技打中後 3 秒內，招式傷害 +25%', {}, null, 60),
    T('skwide', '進階', '武技擴展', '武技範圍 +2%', '武技打中 3 個以上敵人，冷卻 −2 秒', {}, null, 60),
    T('hidenup', '進階', '秘傳精研', '秘傳傷害 +3%', '秘傳消耗的氣力減半', {}, null, 70),
    T('ultmas', '進階', '奧義精通', '奧義傷害 +4%', '施放奧義後，返還 30 氣力', {}, null, 70),
    T('potion', '輔助', '自動服藥', '生命低於 33% 時自動用藥，每級再早 3%', '快被擊倒的那一下，先用藥再扣血，並無敵 1 秒', { autoPot: 1 }, 'potInv'),
    T('medic', '輔助', '藥理', '藥水冷卻 −0.2 秒', '用藥時解除異常狀態', {}, null),
    T('gather', '輔助', '拾取', '掉落物會自己飛過來，每級更遠', '整個畫面的掉落物都飛過來', {}, null),
    T('ready', '輔助', '備戰', '開戰時氣力 +4', '頭目戰開始時，生命補滿，藥水馬上能用', {}, null),
    T('ransen', '輔助', '亂戰', '被 3 個以上敵人包圍時，受到的傷害 −1.5%', '被包圍時，普攻一刀打中 3 個以上，回復 1% 生命', {}, null),
    T('revive', '輔助', '復甦', '倒下可站起 1 次，生命 20%，每級 +10%；生命低於 25% 每秒回 1%', '站起時 3 秒無敵並震退周圍敵人', { regenLow: 1 }, 'reviveGuard'),
    T('ally', '輔助', '同伴強化', '同伴傷害 +6%', '同伴受到的傷害 −20%', { allyDmg: 6 }, 'allyGuard'),
    T('renkei', '輔助', '連攜', '大連攜集氣 +4%', '放出大連攜時，自己回復 15% 生命', {}, null),
    T('kyugo', '輔助', '救護', '扶起夥伴的時間 −0.1 秒', '扶起的夥伴，生命恢復到 60%', {}, null),
    T('engo', '輔助', '掩護', '敵人找上夥伴的機會 +3%', '自己生命低於 30% 時，夥伴引開敵人 5 秒', {}, null)];
  const TB = {}; TRAIN.forEach(t => TB[t.id] = t);

  /* ---------- 存檔 ---------- */
  function jd() { const r = d(); if (!r.job) r.job = { cur: 'samurai', lv: { samurai: 1 }, xp: { samurai: 0 }, ext: [null, null, null, null], skin: 'samurai', reset: 0 };
    const j = r.job; j.ext = j.ext || [null, null, null, null]; r.train = r.train || {}; return j; }
  const need = L => 10 + 9 * L;
  const jlv = id => (jd().lv[id] || 0);
  const total = () => { const j = jd(); let t = 0; for (const k in j.lv) if (k !== 'leon') t += j.lv[k]; return t; };   // r3.149.0：里歐外觀等級不算進職業總等級
  const learned = (job, a) => jlv(job.id) >= a[0];
  const reqOk = job => { if (!job.req) return true; const [pj, pl, ch] = job.req; return jlv(pj) >= pl && (G.GROW.chapter() >= ch); };

  const GR = G.GROW = { JOBS, JB, TRAIN, TB, F: {}, st: { kamaeT: 0, kamae: false, fukutsuCd: 0, iwatoCd: 0, shieldT: 0, shield: 0, stacks: 0, stackT: 0, rage: 0, berserk: 0, berserkCd: 0,
      wpnT: 0, wpnId: null, dodgeN: 0, chain: [], chainT: 0, toukiT: 0, combatT: 0, regenAcc: 0, as: 0, tsuigeki: null, auraT: 0, slowT: 0 },
    jd, jlv, total, need, chapter: () => (G.SAVE && G.SAVE.data && G.SAVE.data.flags && G.SAVE.data.flags.tJobAll) ? 99 : ((G.HUB && G.HUB.cur && G.HUB.cur()) || 1),   /* r3.293.2：原本固定回 1，月讀（第 4 章）、天照（第 8 章）永遠解不開；改成目前章節。測試「職業全滿」時不看章節 */
    cur() { return JB[jd().cur] || JOBS[0]; },
    /* 外掛特殊能力：其他職業已學會的「特殊」 */
    extList() { const out = []; for (const j of JOBS) if (j.id !== jd().cur) j.ab.forEach((a, i) => { if (a[1] === '特殊' && learned(j, a)) out.push(j.id + ':' + i); }); return out; },
    extSlots() { return 3 + (total() >= 120 ? 1 : 0); },
    abOf(key) { const [jid, i] = key.split(':'); return [JB[jid], JB[jid].ab[+i]]; },
    /* 收集目前生效的效果（recalc 時 1 次） */
    effects() { const j = jd(), cj = GR.cur(), E = [], lo = !!(G.LEON && G.LEON.on && G.LEON.on());   // r3.150.0：轉職為里歐時，原職業的特性／特殊／外掛不生效（基本能力照常）
      if (!lo) E.push(cj.trait[2]);
      for (const job of JOBS) for (const a of job.ab) if (a[1] === '基本' && learned(job, a)) E.push(a[4]);
      if (!lo) for (const a of cj.ab) if (a[1] !== '基本' && learned(cj, a)) E.push(a[4]);
      const fac = []; for (let i = 0; i < (lo ? 0 : GR.extSlots()); i++) { const k = j.ext[i]; if (!k || !GR.extList().includes(k)) continue; const [jb, a] = GR.abOf(k); E.push(a[4]); fac.push(jb.fac); }
      if (fac.length >= 3) { const x = total() >= 140 ? 1.5 : 1; const nonN = fac.filter(f => f !== '中');
        if (nonN.length && nonN.every(f => f === '光')) E.push({ dr: 8 * x, _reso: '光' }); else if (nonN.length && nonN.every(f => f === '闇')) E.push({ dmgP: 8 * x, _reso: '闇' }); }
      for (const t of TOTAL) if (total() >= t[0]) E.push(t[2]);
      for (const t of TRAIN) { const lv = d().train[t.id] || 0; if (!lv || t.na) continue; const o = {}; for (const k in t.per) o[k] = t.per[k] * (GR.tEff ? GR.tEff(lv) : lv); if (lv >= 5 && t.lv5) o.rt = t.lv5; E.push(o); }
      return E; },
    apply(s) { const A = {}, F = {}; for (const e of GR.effects()) for (const k in e) { if (k === 'rt') { if (!e.na) F[e.rt] = true; } else if (typeof e[k] === 'number') A[k] = (A[k] || 0) + e[k]; else if (k === '_reso') F.reso = e[k]; }
      s._atkP = (s._atkP || 0) + (A.atkP || 0); s.def *= 1 + (A.defP || 0) / 100; s.hp *= 1 + (A.hpP || 0) / 100;
      s.crit += A.crit || 0; s.critD += (A.critD || 0) + (F.critD20 ? 20 : 0); s.spd += A.spd || 0; s.cdr += A.cdr || 0; s.ls += A.ls || 0; s.mf += A.mf || 0; s.gf += A.gf || 0;
      s.aspd = (s.aspd || 0) + (A.aspd || 0); s.dr = Math.min(50, A.dr || 0); s.res = (s.res || 0) + (A.res || 0);
      GR.A = A; GR.F = F; return s; },
    /* ---------- 傷害倍率（造成） ---------- */
    dmgMul(e) { const F = GR.F, A = GR.A || {}, st = GR.st, a = H.act; let m = (A.dmgP || 0) / 100;   // r3.94.0：全部改相加（增傷區）；r3.832.0：a.gm 也併進同一區
      if (F.kamae && st.kamae) { m += 0.4; st.kamae = false; }
      if (F.ichii && st.wpnT >= 1800) m += 0.2;
      if (F.katsuketsu) m += 0.04 * Math.floor((1 - H.hp / H.hpMax) * 10);
      if (F.rage) m += 0.02 * st.rage;
      if (st.berserk > 0) m += 0.3;
      if (F.touki && st.toukiT > 0) m += 0.1;
      if (a && a.kind === 'atk') { const wp = G.WPN.cur(); if (H.combo === wp.combo.length - 1) m += (A.finP || 0) / 100; if (F.kensei) m += Math.min(0.4, 0.04 * (H.combo + 1)); }
      if (F.sunaura && e && Math.abs(e.x - H.x) < G.HERO_H * 2) m += 0.1;
      return 1 + m; },
    onHit(e, crit, big) { const F = GR.F, st = GR.st, rd = d(); st.combatT = 0;
      if (F.shuradou) { st.stacks = Math.min(15, st.stacks + 1); st.stackT = 180; }
      const noQi = GR._pr || (G.MVQI && G.MVQI.mvHit());   /* r3.832.0：夥伴、觸發特效、招式、秘傳、奧義的命中不回氣 */
      if (crit && F.michikake && !noQi) rd.qi = Math.min(100, rd.qi + 2);
      /* r3.832.0：「氣」獲得 +% 只在 58_forge 算一次（原本這裡也加，等於算兩次，而且夥伴命中也會加） */
      if (crit && F.kimen && !GR._splash) { GR._splash = true; for (const o of G.E) if (o !== e && o.st !== 'dead' && Math.hypot(o.x - e.x, (o.y - e.y) * 1.6) < G.HERO_H * 1.2) G.damageOni(o, 0.5, false); GR._splash = false; }
      const a = H.act, wp = G.WPN.cur();
      if (F.tsuigeki && a && a.kind === 'atk' && H.combo === wp.combo.length - 1 && st.tsuigeki !== a) { st.tsuigeki = a; st.followE = e; st.followT = 10; } },
    lsMul() { return GR.F.rasetsuten && H.hp < H.hpMax * 0.3 ? 3 : 1; },
    /* ---------- 受傷 ---------- */
    taken(d0, e) { const F = GR.F, st = GR.st, S2 = R().S; let m = 1 - (S2.dr || 0) / 100;
      if (F.lowDr && H.hp < H.hpMax * 0.3) m *= 0.85;
      if (st.berserk > 0) m *= 1.15;
      if (F.sunaura) m *= 0.9;
      let dmg = Math.max(1, Math.round(d0 * m));
      if (st.shield > 0) { const ab = Math.min(st.shield, dmg); st.shield -= ab; dmg -= ab; if (!(st.shield > 0) && GR.onShBreak) GR.onShBreak(); }
      return dmg; },
    onHurt() { const F = GR.F, st = GR.st; st.combatT = 0;
      if (F.rage) { st.rage = Math.min(10, st.rage + 1); if (F.berserk && st.rage >= 10 && st.berserkCd <= 0) { st.berserk = 480; st.berserkCd = 2700; G.UI.toast('明王降臨：狂暴 8 秒'); } }
      if (H.hp <= 0) {
        if (F.iwato && st.iwatoCd <= 0) { H.hp = Math.round(H.hpMax * 0.3); H.inv = 120; st.iwatoCd = 7200; G.UI.toast('天岩戶：無敵 2 秒並回復 30%'); }
        else if (F.fukutsu && st.fukutsuCd <= 0) { H.hp = 1; st.fukutsuCd = 5400; H.inv = 40; G.UI.toast('不屈：保留 1 點生命'); } } },
    armor() { const F = GR.F, a = H.act; if (!a) return false;
      if (F.ryusui && a.kind === 'atk') return true;
      if ((F.ashura || F.fudou) && (a.kind === 'skill' || a.kind === 'ult')) return true; return false; },
    onGuard(e) { const F = GR.F; if (F.kaeshi) G.damageOni(e, 1.5, true); if (F.shinkyo) G.damageOni(e, Math.max(0.3, e.atk * 0.3 / Math.max(1, R().S.atk)), false); },
    dodgeMul() { const A = GR.A || {}; return (1 - (A.dodgeCd || 0) / 100); },
    dodgeSub() { return Math.round(((GR.A || {}).dodgeSec || 0) * 60); },
    distMul(kind) { const A = GR.A || {}; return kind === 'dodge' ? 1 + (A.dodgeDist || 0) / 100 : kind === 'dash' ? 1 + (A.dashDist || 0) / 100 : 1; },
    onDodge() { const F = GR.F, st = GR.st, A = GR.A || {};
      if (A.dodgeInv) H.inv = Math.max(H.inv, 12 + A.dodgeInv);
      /* r3.720.0：閃避強化 Lv5 不再每次固定 1 秒無敵；改成完美判定 +2 格、完美後多保護 6 格（109） */
      if (F.tsukihokage) G.BUFF.add('aspd', 20, 90);
      if (F.oboro) { st.oboroX = H.x; st.oboroT = 120; G.FX.push({ k: 'ghost', u: G.WPN.unit() && G.WPN.unit().key, fr: G.heroFrame(), x: H.x, y: H.y, s: SCd(), face: H.face, t: 0, life: 120 }); }
      if (F.mangetsu && ++st.dodgeN % 5 === 0) { for (const e of G.E) if (e.st !== 'dead' && Math.abs(e.x - H.x) < G.HERO_H * 3) { e.db = e.db || {}; e.db.slow = 1; e.db.slowT = 180; }
        for (const k in H.cd) H.cd[k] = Math.max(0, H.cd[k] - 120); G.UI.toast('滿月：敵人緩速、冷卻 −2 秒'); } },
    /* 招式（組合技）冷卻倍率 */
    mvCdMul() { const F = GR.F, A = GR.A || {}; let m = 1 - (A.mvCdr || 0) / 100; if (F.ichii && GR.st.wpnT >= 1800) m *= 0.8; return m; },
    /* 招式等級 */
    mvLv() { return G.DOJO ? G.DOJO.mvLv() : 1; },   /* r3.850.0：招式等級看道場段位（332），不看職業等級 */
    mvMul() { return 1; },   /* 58_forge 接手 */
    onSkill(a, s, key) { const F = GR.F, A = GR.A || {}, st = GR.st, rd = d(); let gm = 1;
      if (F.rageHit && st.rage >= 10) { gm += 0.6; st.rage = 0; G.UI.toast('憤怒一擊 +60%'); }
      a.gm = gm; },
    /* ---------- 擊殺／經驗 ---------- */
    onKill(e) { const F = GR.F, st = GR.st, rd = d(), A = GR.A || {};
      const base = e.boss ? 80 : e.elite ? 15 : 3;   /* r3.797.0：職業經驗 1／5／30 → 3／15／80（原本 51→100 要打 4 萬隻） */ GR.gainJxp(base * (1 + (A.jxpP || 0) / 100));
      if (F.musha && (e.elite || e.boss)) rd.qi = Math.min(100, rd.qi + 50);
      if (F.mikou) H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.02);
      if (F.konshoku) H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.05);
      if (F.touki) st.toukiT = 180; },
    gainJxp(n) { const j = jd(), id = j.cur, job = JB[id]; j.xp[id] = (j.xp[id] || 0) + n; j.lv[id] = j.lv[id] || 1; let up = false;
      while (j.lv[id] < job.max && j.xp[id] >= need(j.lv[id])) { j.xp[id] -= need(j.lv[id]); j.lv[id]++; up = true; }
      if (j.lv[id] >= job.max) j.xp[id] = 0;
      if (up) { const L = j.lv[id], a = job.ab.find(x => x[0] === L); G.UI.banner(job.n + '　職業 Lv ' + L, a ? '習得【' + a[2] + '】' + a[3] : '每級加成提升'); R().recalc(); }
      G.SAVE.markDirty(); },
    /* ---------- 每格 ---------- */
    step() { const F = GR.F, st = GR.st, A = GR.A || {}, rd = d();
      if (G.mode !== 'play' || G.MENU.open) return;
      st.combatT++; if (st.fukutsuCd > 0) st.fukutsuCd--; if (st.iwatoCd > 0) st.iwatoCd--; if (st.berserk > 0) st.berserk--; if (st.berserkCd > 0) st.berserkCd--; if (st.toukiT > 0) st.toukiT--; if (st.chainT > 0) st.chainT--;
      if (st.stackT > 0 && --st.stackT <= 0) st.stacks = 0;
      const wid = G.WPN.curId(); if (wid !== st.wpnId) { st.wpnId = wid; st.wpnT = 0; } else st.wpnT++;
      if (F.kamae) { if (H.st === 'idle' && !H.act) { if (++st.kamaeT >= 60) st.kamae = true; } else st.kamaeT = 0; }
      if (A.regen) { st.regenAcc += H.hpMax * A.regen / 100 / 60; if (st.regenAcc >= 1) { const v = Math.floor(st.regenAcc); st.regenAcc -= v; H.hp = Math.min(H.hpMax, H.hp + v); } }
      if (F.shield && ++st.shieldT >= 900) { st.shieldT = 0; st.shield = Math.round(H.hpMax * 0.15); G.FX.push({ k: 'lvup', x: H.x, y: H.y, t: 0, life: 30 }); }
      if (st.followT > 0 && --st.followT === 0 && st.followE && st.followE.st !== 'dead') G.damageOni(st.followE, 0.8, false);
      if (st.oboroT > 0) { st.oboroT--; for (const e of G.E) if (e.st === 'walk' && Math.abs(e.x - st.oboroX) < G.HERO_H * 3) e.face = Math.sign(st.oboroX - e.x) || e.face; }
      if (F.fireaura && ++st.auraT >= 60) { st.auraT = 0; for (const e of G.E) if (e.st !== 'dead' && e.st !== 'hurt' && Math.abs(e.x - H.x) < G.HERO_H * 1.6 && Math.abs(e.y - H.y) < 30) { G.damageOni(e, 1.0, false); if (st.berserk > 0) { e.db = e.db || {}; e.db.def = Math.max(e.db.def || 0, 20); } } }
      /* 攻速：普攻動作多走一格（事件用 >= 判定，不會漏） */
      const as = Math.min(50, (R().S.aspd || 0) + G.BUFF.get('aspd') + st.stacks + (st.berserk > 0 ? 20 : 0));
      if (H.act && H.act.kind === 'atk') { const lo = G.LEON && G.LEON.on && G.LEON.on(), rk = lo ? 1.15 : (G.WPN.RHY && G.WPN.RHY[G.WPN.curId()]) || 1;   // r3.140.0：武器普攻節奏；r3.149.0：里歐普攻加快 ×1.15（約 15 幀一下，打刀約 19）
        if (!H.act._rk) { H.act._rk = 1; const ck = lo ? 0.7 : rk; if (ck < 1) H.act.mult = (H.act.mult || 1) / ck;   /* 里歐每下傷害與打刀相同（×1.43） */ const cb = G.WPN.CMB && G.WPN.CMB[G.WPN.curId()]; if (cb && cb[H.combo]) H.act.mult *= cb[H.combo]; }   // r3.142.0：連段加成 if (H.act.mvx && H.act.mvx.norm && !H.act.mvx._rk) { H.act.mvx._rk = 1; H.act.mvx.mul = H.act.mult || 1; }   // 85_normal 普攻用 mvx.mul（不論先後都對齊 act.mult）   // 變慢的武器補傷害（每秒輸出不變）
        st.as += rk * (1 + as / 100) - 1; if (st.as >= 1) { st.as -= 1; H.t++; } else if (st.as <= -1) { st.as += 1; if (H.t > 1) H.t--; } } else st.as = 0; },
    spdBonus() { const F = GR.F, st = GR.st; let v = 0; if (F.sprint && st.combatT > 180) v += 20; if (F.touki && st.toukiT > 0) v += 20; return v; },
    /* ---------- 轉職／外觀 ---------- */
    canChange() { return G.SC.id === 'hub_shrine' || (G.CHEAT && G.CHEAT.on.free); },
    change(id) { const j = jd(), job = JB[id]; if (!job || !reqOk(job)) return false; j.cur = id; j.lv[id] = j.lv[id] || 1; j.xp[id] = j.xp[id] || 0; j.ext = j.ext.map(k => k && k.split(':')[0] === id ? null : k);
      R().recalc(); GR.portrait(); G.SAVE.markDirty(); G.UI.toast('轉職為「' + job.n + '」'); return true; },
    reqOk, reqText(job) { if (!job.req) return '初始'; const [pj, pl, ch] = job.req; return JB[pj].n + ' Lv' + pl + (ch > 1 ? '＋第 ' + ch + ' 章' : ''); },
    skins: null, skinKey() { const j = jd(); return j.skin && j.skin !== 'samurai' ? j.skin + '_' + G.WPN.curId() : null; },
    skinUnit() { if (GR.JOBSKIN_OFF && JB[jd().skin] && jd().skin !== 'samurai') return null; const k = GR.skinKey(); if (!k || !GR.skins || !GR.skins[k]) return null; const u = G.ANIM.get('j_' + k); if (u) return u;
      if (!GR._sl) { GR._sl = k; G.ANIM.load('j_' + k, GR.skins[k]).catch(() => {}).then(() => { GR._sl = null; }); } return null; },
    setSkin(id) { const j = jd(); const prev = j.skin; j.skin = id; G.SAVE.markDirty();
      if (prev && prev !== id && prev !== 'samurai') for (const w of G.WPN.LIST) G.ANIM.free('j_' + prev + '_' + w.id);
      if (id !== 'samurai' && !GR.skins) fetch('a/p/skins.json?v=' + G.VER).then(r => r.json()).then(x => { GR.skins = x; }).catch(() => {}); GR.portrait(); },
    pt: {}, portrait() { const id = jd().skin || 'samurai'; if (!G.IMG.face_soma0) G.IMG.face_soma0 = G.IMG.face_soma;
      if (id === 'samurai') { G.IMG.face_soma = G.IMG.face_soma0; return; }
      const done = im => { const c = document.createElement('canvas'); c.width = c.height = 128; c.getContext('2d').drawImage(im, 0, 0, 128, 128, 0, 0, 128, 128); GR.pt[id] = c; if ((jd().skin || 'samurai') === id) G.IMG.face_soma = c; };
      if (GR.pt[id]) { G.IMG.face_soma = GR.pt[id]; return; } const im = new Image(); im.onload = () => done(im); im.src = 'a/p/pt_' + id + '.webp?v=' + G.VER; },
    /* ---------- 修練 ---------- */
    tLv: id => d().train[id] || 0,
    tLearn(id) { const t = TB[id], r = d(), lv = GR.tLv(id); if (lv >= 5) return; if (r.lv < t.req) { G.UI.toast('需要角色 Lv' + t.req); return; }
      if (r.sp < 1 && !(G.CHEAT && G.CHEAT.on.free)) { G.UI.toast('技能點不足'); return; } if (!(G.CHEAT && G.CHEAT.on.free)) r.sp--; r.train[id] = lv + 1; R().recalc(); G.SAVE.markDirty(); },
    tResetCost() { return jd().reset ? d().lv * 200 : 0; },
    tReset() { const r = d(), c = GR.tResetCost(); if (r.gold < c) { G.UI.toast('錢不足（' + c + '）'); return; } let n = 0; for (const k in r.train) n += r.train[k]; if (!n) return;
      r.gold -= c; r.sp += n; r.train = {}; jd().reset = (jd().reset || 0) + 1; R().recalc(); G.SAVE.markDirty(); G.UI.toast('修練已重置　+' + n + ' 點'); }
  };
  const SCd = () => G.SC.depth(H.y);

  /* ---------- 包裝既有函式（不改原檔邏輯） ---------- */
  const dmg0 = G.damageOni;
  G.damageOni = function (e, mult, big, forceCrit, opt) { if (!e || e.st === 'dead') return; const n0 = G.NUMS.length, ls0 = R().S.ls, lm = GR.lsMul();
    if (lm > 1) R().S.ls = ls0 * lm; const pr = opt && (opt.party || opt.rune); if (!pr) { const sa = G.HITA || H.act; G.DZ.add(GR.dmgMul(e) - 1 + (sa && sa.gm ? sa.gm - 1 : 0)); } dmg0(e, mult, big, forceCrit, opt); if (lm > 1) R().S.ls = ls0;
    const num = G.NUMS.length > n0 ? G.NUMS[G.NUMS.length - 1] : null; GR._pr = pr; try { GR.onHit(e, num && num.crit, big); } finally { GR._pr = null; } G.AU.sfx(num && num.crit ? 'crit' : big ? 'heavy' : 'hit'); };
  const kill0 = G.RPG.onKill; G.RPG.onKill = function (e) { kill0(e); GR.onKill(e); };
  const exp0 = G.RPG.gainExp; G.RPG.gainExp = function (n) { exp0(Math.round(n * (1 + ((GR.A && GR.A.expP) || 0) / 100))); };
  const prof0 = G.WPN.gainProf; G.WPN.gainProf = function (n, id) { return prof0.call(G.WPN, Math.round(n * (1 + ((GR.A && GR.A.profP) || 0) / 100)), id); };
  const hs0 = G.heroStep; G.heroStep = function () { hs0(); GR.step(); AU.tick(); if (G.SFX) G.SFX.step(); };
  G.WPN.mvLv = () => GR.mvLv();
  const enter0 = G.SC.enter; G.SC.enter = function (id, at) { const ok = enter0.call(this, id, at); if (ok) { const s = S(); s.seen = s.seen || {}; s.seen[id] = 1; G.AU.scene(id); } return ok; };

  /* ---------- 音訊 ---------- */
  const TRK = { title: 'bgm_title', village: 'bgm_village', shrine: 'bgm_shrine', field: 'bgm_field', battle: 'bgm_battle', boss: 'bgm_boss' };
  const VOL = [0, 0.25, 0.5, 0.8];
  const AU = G.AU = { el: {}, cur: null, ac: null, unlocked: false, last: {},
    vol() { const s = S(); return VOL[s && s.bgm !== undefined ? s.bgm : 2]; },
    sfxOn() { const s = S(); return !s || s.sfx === undefined || s.sfx; },
    unlock() { if (AU.unlocked) return; AU.unlocked = true; try { AU.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AU.ac = null; } if (AU.want) AU.play(AU.want, true); },
    play(k, force) { AU.want = k; if (!AU.unlocked) return; if (AU.cur === k && !force) return; const v = AU.vol();
      for (const n in AU.el) if (n !== k) AU.fade(AU.el[n], 0, true);
      if (!v) { AU.cur = k; return; }
      let a = AU.el[k]; if (!a) { a = AU.el[k] = new Audio('a/au/' + TRK[k] + '.mp3?v=' + G.VER); a.loop = true; a.preload = 'auto'; a.volume = 0; }
      AU.cur = k; const p = a.play(); if (p && p.catch) p.catch(() => {}); AU.fade(a, v, false); },
    fade(a, to, stop) { clearInterval(a._f); a._f = setInterval(() => { const dv = to - a.volume; if (Math.abs(dv) < 0.03) { a.volume = to; clearInterval(a._f); if (stop && to === 0) a.pause(); } else a.volume = Math.max(0, Math.min(1, a.volume + Math.sign(dv) * 0.03)); }, 40); },
    setVol() { const v = AU.vol(); if (!v) { for (const n in AU.el) AU.fade(AU.el[n], 0, true); } else if (AU.want) AU.play(AU.want, true); },
    scene(id) { const def = G.D.scenes[id] || {}; AU.play(id === 'hub_shrine' ? 'shrine' : def.foes ? 'field' : 'village'); },
    /* 戰鬥中（有敵人）切戰鬥曲，有頭目切頭目曲；每 30 格檢查一次 */
    tick() { if (G.mode === 'title') { AU.play('title'); return; } if (G.mode !== 'play' || (G.t % 30)) return; const sc = G.SC.id; if (!sc) return;
      let boss = false, n = 0; for (const e of G.E) if (e.st !== 'dead' && !(e.delay > 0)) { n++; if (e.boss || e.type === 'akaoni') boss = true; }
      const def = G.D.scenes[sc] || {}; const base = sc === 'hub_shrine' ? 'shrine' : def.foes ? 'field' : 'village';
      AU.play(boss ? 'boss' : n ? 'battle' : base); },
    /* 音效：WebAudio 合成（短、無檔案）；同種 50ms 內不重複，避免多段命中爆音 */
    sfx(k) { const ac = AU.ac; if (!ac || !AU.sfxOn()) return; const t = ac.currentTime; if (AU.last[k] && t - AU.last[k] < 0.05) return; AU.last[k] = t;
      const g = ac.createGain(); g.connect(ac.destination);
      const noise = (dur, f, q, vol) => { const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n);
        const s = ac.createBufferSource(); s.buffer = b; const bf = ac.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = f; bf.Q.value = q; s.connect(bf); bf.connect(g); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.start(t); };
      const tone = (f0, f1, dur, vol, type) => { const o = ac.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); o.connect(g); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.start(t); o.stop(t + dur); };
      if (k === 'swing') noise(0.12, 2400, 1.2, 0.18);
      else if (k === 'hit') { noise(0.08, 900, 0.8, 0.3); tone(180, 70, 0.08, 0.25); }
      else if (k === 'heavy') { noise(0.16, 500, 0.7, 0.4); tone(120, 40, 0.18, 0.4); }
      else if (k === 'crit') { noise(0.1, 1600, 1, 0.35); tone(900, 300, 0.12, 0.18, 'triangle'); }
      else if (k === 'hurt') { tone(220, 90, 0.18, 0.3, 'sawtooth'); }
      else if (k === 'shot') { noise(0.18, 300, 0.5, 0.5); tone(90, 40, 0.15, 0.3); }
      else if (k === 'bow') { tone(500, 180, 0.12, 0.2, 'triangle'); }
      else if (k === 'ui') tone(880, 660, 0.06, 0.12, 'triangle'); }
  };
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, () => AU.unlock(), { once: false, passive: true }));

  /* ---------- 選單分頁 ---------- */
  const idx = M.TABS.indexOf('設定'); M.TABS.splice(idx < 0 ? M.TABS.length : idx, 0, '職業', '修練');   // r3.166.0：拿掉「地圖」分頁（統一用行旅繪圖）
  M.OPTS = M.OPTS || {};
  const TCAT = [['基礎', '#e3c27a'], ['進階', '#e0866a'], ['輔助', '#86cf8f'], ['身法', '#6fb0f0']];
  M.OPTS['設定'] = { list: () => [['畫面', '#e3c27a'], ['聲音', '#e3c27a'], ['遊戲', '#e3c27a'], ['效能', '#e3c27a']], get: () => M.sel.setAcc || 0, set: j => { M.sel.setAcc = j; M.scroll.setAcc = 0; } };   /* r3.286.0 */
  M.OPTS['修練'] = { list: () => TCAT, get: () => M.sel.tcat || 0, set: j => { M.sel.tcat = j; M.scroll.train = 0; } };
  M.OPTS['背包'] = { list: () => [['全部', '#e3c27a'], ['武器', '#e0866a'], ['頭', '#6fb0f0'], ['胴', '#86cf8f'], ['手', '#c095f0'], ['足', '#e0c068'], ['御守', '#7fd6e6']],
    get: () => M.filter + 1, set: j => { M.filter = j - 1; M.scroll.bag = 0; } };
  /* r3.147.0：修練頁改版——左邊兩欄卡片（名稱、等級圓點、每級效果、Lv5 效果），右邊說明＋升級按鈕；鎖住的變暗排後面 */
  /* 地圖：據點（神社・城鎮）不屬章節；每章只能傳送到該章第一張地圖 */
  const CHAP = [['第一章　風之谷', 'W_R01_03'], ['第二章　共岸', 'W_R02_01'], ['第三章　狐路', 'W_R03_01'], ['第四章　雷原', 'W_R04_01'], ['第五章　爐殿', 'W_R05_01'], ['第六章　八岐試煉', 'W_R06_01'],
    ['第七章　千扇紙閣', 'W_R07_01'], ['第八章　宴盟山路', 'W_R08_01'], ['第九章　八絃蛛窟', 'W_R09_01'], ['第十章　珊瑚海灘', 'W_R10_01'], ['第十一章　黃泉', 'W_R11_01'], ['終章　立約', 'W_R12_01']];
  CHAP.forEach((c, i) => { const n0 = c[0]; Object.defineProperty(c, 0, { get: () => (G.HUB && G.HUB.chName ? G.HUB.chName(i + 1) : n0) }); });   /* r3.462.0：地圖頁章名統一用章名表 */
  /* 設定頁加 BGM／音效 */
  /* r3.19.2：設定頁重排——兩欄同高的設定格，存檔／回標題在最下方；觸控裝置不顯示鍵盤說明 */
  /* r3.203.0：設定頁改版——分「畫面／聲音／遊戲」三區、兩欄；選項少的直接把全部選項攤開（目前的亮起），點哪個就是哪個，不用一直點著輪；
   * 其他模組加進來的設定（難度、夥伴指令…）維持「點一下換下一個」，但樣式統一；存檔／回標題縮成底部一排。 */
  /* r3.827.0：設定改水墨頁（441）；這裡給每一列的資料：opts＋cur＋set（選一個）或 v＋f（點了換下一個） */
  M.setRows = function () { const s = S(), D = G.SAVE.data, dirty = G.FN.dirty;
    const seg = (n, opts, cur, set) => ({ n, opts, cur, set }), cyc = (n, v, f, ic) => ({ n, v, f, ic });
    const SCR = [seg('視角', G.ZOOMS.map(z => z.n), G.ZI(), i => G.setZI(i)), seg('鏡頭微調', ['更遠', '遠', '標準', '近', '更近'], D.zk === undefined ? 2 : D.zk, i => { D.zk = i; dirty(); }), seg('字體大小', ['小', '中', '大'], D.font, i => { D.font = i; dirty(); G.UI.layout(); }),
      ...(G.DEV === 'phone' ? [] : [seg('介面大小', ['小', '標準', '大'], D.uis === undefined ? 1 : D.uis, i => { D.uis = i; dirty(); G.resize(); })]),
      seg('打擊演出', ['關', '開'], D.juice === 0 ? 0 : 1, i => { D.juice = i; dirty(); }),   /* 214 鏡頭震／拉近／慢動作／地面墨跡 */ seg('按鍵位置', ['標準', '1', '2', '3', '貼角'], D.pad || 0, i => { D.pad = i; dirty(); G.UI.layout(); }), seg('全螢幕', ['關', '開'], document.fullscreenElement ? 1 : 0, i => { if (!!document.fullscreenElement !== !!i) G.UI.fullscreen(); })];
    const SND = [seg('背景音樂', ['關', '小', '中', '大'], s.bgm === undefined ? 2 : s.bgm, i => { s.bgm = i; dirty(); AU.setVol(); }), seg('音效', ['關', '開'], (s.sfx === undefined || s.sfx) ? 1 : 0, i => { s.sfx = !!i; dirty(); if (i) AU.sfx('ui'); }), seg('音效音量', ['小', '中', '大'], D.sfxV === undefined ? 1 : D.sfxV, i => { D.sfxV = i; dirty(); AU.sfx('ui'); }), seg('環境音', ['關', '小', '中', '大'], D.envV === undefined ? 2 : D.envV, i => { D.envV = i; dirty(); })];   /* r3.332.0：216_sfx 讀 D.sfxV */
    const GAME = [seg('對話速度', ['慢', '普通', '快'], D.textSpeed, i => { D.textSpeed = i; dirty(); })];
    /* r3.878.0：會影響順不順的（畫質、立體模型感、天候效果）從「畫面」移到「效能」最上面；「畫面」只留視角、大小、版面、演出 */
    const PERF = [seg('畫質', ['低', '中', '高'], D.gfx === undefined ? (G.DEV === 'tab' ? 1 : 2) : D.gfx, i => { D.gfx = i; dirty(); G.resize(); }), ...(G.GLR && G.GLR.hdSet && !G.GLR.hdNo() ? [seg('立體模型感', ['關', '淡', '標準'], [0, 2, 1][G.GLR.hdSet()], i => { D.hd2 = [0, 2, 1][i]; dirty(); })] : []), seg('天候效果', ['關', '少', '標準', '多', '超多'], D.amb === undefined ? 2 : D.amb, i => { D.amb = i; dirty(); })];   /* 天候效果：215 天候粒子的數量 */
    for (const f of G.SET_EXTRA || []) { const r = f(); (/音樂/.test(r[0]) ? SND : /效能|角色圖片|顯示卡|圖形加速/.test(r[0]) ? PERF : GAME).push(cyc(r[0], r[1], r[2], r[3])); }   /* r3.789.0：效能監看、圖片尺寸、顯示卡、WebGL 改到「效能」分頁 */
    PERF.sort((a, b) => (a.n === '效能監看') - (b.n === '效能監看')); return [['畫面', SCR], ['聲音', SND], ['遊戲', GAME], ['效能', PERF]]; };
  const init0 = G.RPG.init; G.RPG.init = function () { init0(); GR.init(); R().recalc(); };
  setInterval(() => { if (G.mode === 'title') AU.play('title'); }, 1000);
  GR.JOBSKIN_OFF = true;   /* r3.344.0：職業外觀先不接入；里歐（145）與純外觀（176，例：拉薩姆）不受影響 */
  GR.init = function () { jd(); const sk = jd().skin || 'samurai'; if (GR.JOBSKIN_OFF && sk !== 'samurai' && JB[sk]) { GR.setSkin('samurai'); return; } if (sk !== 'samurai') GR.setSkin(sk); else GR.portrait(); };
}));

/* ■ 103_title
 * 說明    : 稱號系統：18 個稱號，達成條件就解鎖；角色頁點稱號可更換，同時只能戴一個，各有小加成。
 *           ・計數：擊殺總數、鬼族擊殺、到過的探索區（rpg.tt）。擊殺時只加數字，不即時檢查；開稱號頁與進場時才檢查解鎖（避免每格判斷）。
 * 存檔    : rpg.title（目前稱號）、rpg.titles（已解鎖）、rpg.tt { k, oni, ex: {} }。
 * 依賴    : 07_rpg（recalc／onKill）、08_menu（角色頁、M.ui）、102_fstory（SHARD）、93_kassen（KS best）、100_meibutsu、28_trial。
 */
G.MOD(1020, '103_title', (function () {
  'use strict';
  const R = G.RPG, M = G.MENU, F = G.FN.flags; if (!R || !M) return;
  const d = () => R.d(), tt = () => d().tt || (d().tt = { k: 0, oni: 0, ex: {} }), KS = () => G.SAVE.data.kz || {};
  const ONI = /oni|kijo|shuten|ibaraki|hannya|onryo/;
  const own = () => { const L = Object.values(d().eq || {}).concat(d().bag || []).filter(it => it && it.uq); return new Set(L.map(it => it.uq)).size; };
  const trials = () => ['komakin', 'kinhannya', 'akaorochi', 'yorimitsu', 'owl', 'takemikazuchi', 'enno', 'katashiro', 'chigaeshi'].filter(k => F()['trial_' + k]).length;
  /* [代號, 名稱, 條件說明, 判斷, 加成, 加成說明] */
  const T = [
    ['ronin', '流浪劍客', '一開始就有', () => true, {}, '—'],
    ['kappa', '河童之友', '第 2 章和河童結為朋友', () => !!F().kappaFriend, { hpP: 3 }, '生命 +3%'],
    ['fox', '狐之盟約', '打倒第 3 章頭目', () => !!F().boss_W_R03_07, { crit: 2 }, '會心率 +2%'],
    ['oni100', '斬鬼者', '打倒鬼族 300 隻', () => tt().oni >= 300, { atkP: 3 }, '攻擊 +3%'],
    ['k1000', '千人斬', '打倒敵人 1000 隻', () => tt().k >= 1000, { atkP: 4, critD: 5 }, '攻擊 +4%、會心傷害 +5%'],
    ['k5000', '修羅', '打倒敵人 5000 隻', () => tt().k >= 5000, { atkP: 6, critD: 10 }, '攻擊 +6%、會心傷害 +10%'],
    ['explore', '踏遍山河', '到過 12 個探索區', () => Object.keys(tt().ex).length >= 12, { gf: 10, mf: 10 }, '金錢、寶物發現 +10%'],
    ['kassen', '防衛大將', '防衛合戰勝利', () => Object.keys(KS().clr || {}).length > 0, { defP: 3 }, '防禦 +3%'],
    ['endless', '無限之壁', '無限防衛撐到第 20 波', () => Object.values(KS().best || {}).some(v => v >= 20), { defP: 5, hpP: 5 }, '防禦、生命 +5%'],
    ['meibutsu', '名物收藏家', '同時擁有 5 種名物', () => own() >= 5, { mf: 15 }, '寶物發現 +15%'],
    ['trial', '試煉踏破', '後山 9 場試煉全部達成', () => trials() >= 9, { atkP: 3, defP: 3, hpP: 3 }, '攻擊、防禦、生命 +3%'],
    ['peak', '巔峰之人', '巔峰等級 10', () => (d().pk || 0) >= 10, { cdr: 3 }, '冷卻 −3%'],
    ['guard', '寶珠守護者', '第 12 章時沒有任何碎片被奪', () => !!F().ch12 && G.SHARD && G.SHARD.count().stolen === 0, { atkP: 3, defP: 3, hpP: 3, crit: 2 }, '攻防血 +3%、會心率 +2%'],
    ['majin', '魔化見證者', '走上魔化路線', () => !!F().majinSeen, { atkP: 6, defP: -3 }, '攻擊 +6%、防禦 −3%'],
    ['true', '第三條路', '看到真結局', () => !!F().endSeen_true, { atkP: 5, defP: 5, hpP: 5 }, '攻擊、防禦、生命 +5%'],
    ['storm', '暴雨歸來', '看到暴雨結局', () => !!F().endSeen_storm, { critD: 15 }, '會心傷害 +15%'],
    ['nameless', '無名的守護者', '看到無名結局', () => !!F().endSeen_nameless, { hpP: 8 }, '生命 +8%'],
    ['oracle', '神諭者', '三種結局都看過', () => !!(F().endSeen_true && F().endSeen_storm && F().endSeen_nameless), { atkP: 6, defP: 6, hpP: 6, crit: 3 }, '攻防血 +6%、會心率 +3%'],
    ['hyakki', '百鬼之數', '百鬼夜行數完一百', () => !!F().hk_s1, { atkP: 3 }, '攻擊 +3%'],   /* r3.745.0：百鬼夜行（343） */
    ['yakou', '夜行頭', '百鬼夜行 3 分鐘內數完', () => (F().hk_best || 1e9) <= 180000, { atkP: 3, crit: 2 }, '攻擊 +3%、會心率 +2%'] ];
  const BY = {}; for (const t of T) BY[t[0]] = t;
  function check(silent) { const D = d(); D.titles = D.titles || { ronin: 1 }; let n = 0;
    for (const t of T) if (!D.titles[t[0]] && t[3]()) { D.titles[t[0]] = 1; n++; if (!silent) G.UI.banner('獲得稱號', '「' + t[1] + '」・' + t[5]); }
    if (n) G.SAVE.markDirty(); return n; }
  const cur = () => BY[d().title] && (d().titles || {})[d().title] ? d().title : 'ronin';
  /* 加成：recalc 時套用 */
  const rc0 = R.recalc.bind(R); R.recalc = function () { const r = rc0.apply(this, arguments), S = R.S, b = BY[cur()][4]; if (!S || !b) return r;
    if (b.atkP) R.addAtkP(b.atkP); if (b.defP) S.def = Math.round(S.def * (1 + b.defP / 100)); if (b.hpP) { S.hp = Math.round(S.hp * (1 + b.hpP / 100)); if (G.H) G.H.hpMax = S.hp; }
    for (const k of ['crit', 'critD', 'cdr', 'mf', 'gf']) if (b[k]) S[k] = (S[k] || 0) + b[k]; S.crit = Math.min(75, S.crit); S.cdr = Math.min(40, S.cdr); S.mf = Math.min(300, S.mf); S.gf = Math.min(300, S.gf); return r; };   /* r3.313.0：稱號加成也遵守上限 */
  /* 計數 */
  const ok0 = R.onKill; R.onKill = function (e) { ok0.apply(this, arguments); if (!e || e.kz) return; const c = tt(); c.k++; if (ONI.test(e.type || '')) c.oni++; };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); const sd = G.D.scenes[id]; if (sd && sd.explore) tt().ex[id] = 1; G.STORY.later(120, () => { try { check(); } catch (e) {} }); };
  /* 稱號頁 */
  const TL = G.TITLE = { T, check, name: () => BY[cur()][1], cur, sel: 0,
    add(t) { if (!t || BY[t[0]]) return; T.push(t); BY[t[0]] = t; },   /* r3.646.0：其他模組加稱號（325 妖怪圖鑑） */
    open() { check(true); TL.sel = Math.max(0, T.findIndex(t => t[0] === cur())); M.title = 1; } };
  const close0 = M.close.bind(M); M.close = function () { M.title = 0; close0(); };
  /* r3.827.0：稱號頁改水墨（441 IP.titlePage） */
  TL.prog = k => k === 'oni100' || k === 'k1000' || k === 'k5000' ? '擊殺 ' + tt().k + '・鬼族 ' + tt().oni : k === 'explore' ? Object.keys(tt().ex).length + '／12' : '';
  TL.wear = k => { const t = BY[k]; if (!t || !(d().titles || {})[k]) return; d().title = k; R.recalc(); G.SAVE.markDirty(); G.UI.toast('稱號：「' + t[1] + '」'); };
  const draw0 = M.draw; M.draw = function () { if (!M.title) return draw0.apply(this, arguments); G.INKP.frame(G.INKP.titlePage); };
}));

/* ■ 118_progress
 * 說明    : 掉落與進度（待辦 D1～D3）：
 *           D2 掉落等級：敵人／頭目掉的裝備等級＝max（地圖等級，主角等級＋巔峰等級）＋全遊戲難度加成（困難 +5、修羅 +12、無間 +20）。
 *              副本、合戰、名物原本的加成不動（它們自己傳入較高的等級時取較高者）。
 *           D3 裝備階級：每部位加 4 階（共 12 階），需求等級 52／68／84／100；圖示沿用同部位圖示換色（每階一色）。
 *           D1 跳章：選單測試跳章時，前面章節已標完成的任務會補跑「完成處理」（例：五條大橋 → flags.gojoDone，弁慶再戰、五條月夜才會出現）；補跑期間不跳橫幅。
 * 依賴    : 07_rpg（R.roll／onKill／TPL／make）、69_items（R.roll 包裝、R.icon、BOSS.onEnd）、73_diff（GDIFF）、72_testui（G.TEST.jump）、53_quest（G.QST）。
 */
G.MOD(1160, '118_progress', (function () {
  'use strict';
  const R = G.RPG; if (!R || !R.TPL) return;
  const T = R.TPL, rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  /* ---------- D3：新增 4 階（每階 2 款，換色） ---------- */
  const NEW = {
    weapon: ['天羽羽斬', '布都御魂', '十拳劍', '天之尾羽張', '大典太', '數珠丸', '三日月宗近', '童子切安綱'],
    head: ['天狗兜', '雷神冠', '月讀面', '八幡兜', '金剛冠', '鬼神兜', '天照冠', '須佐兜'],
    body: ['天狗羽織', '雷神鎧', '月讀衣', '八幡大鎧', '金剛具足', '鬼神鎧', '天照衣', '須佐具足'],
    hands: ['天狗手甲', '雷神籠手', '月讀籠手', '八幡籠手', '金剛籠手', '鬼神腕', '天照籠手', '須佐籠手'],
    feet: ['天狗下駄', '雷神脛當', '月讀履', '八幡脛當', '金剛履', '鬼神足', '天照履', '須佐脛當'],
    charm: ['天狗之扇', '雷神之鼓', '月讀之鏡', '八幡之矢', '金剛杵', '鬼神之角', '天照之玉', '須佐之勾玉'] };
  const REQ = [1, 6, 11, 16, 21, 26, 31, 36, 52, 68, 84, 100], TINT = { 8: '70,190,200', 9: '160,110,230', 10: '220,70,70', 11: '235,190,80' };
  const HI = {};   // HI[slot][tier] = [id, id]
  for (const s of Object.keys(NEW)) { HI[s] = {}; NEW[s].forEach((n, i) => { const tier = 8 + (i >> 1), id = T.length; T.push({ id, slot: s, n, tier, req: REQ[tier] }); (HI[s][tier] = HI[s][tier] || []).push(id); }); }
  const tierOf = lv => { let t = 0; for (let i = 0; i < REQ.length; i++) if (lv >= REQ[i]) t = i; return t; };
  /* 掉落：等級夠高時換成高階款式（同部位；35% 機率低一階，與原本規則相同） */
  const rl0 = R.roll.bind(R); R.roll = function (lv, region) { let L = lv; if (inDrop > 0) L = dropLv(lv); const it = rl0(L, region); try { const t = T[it.t]; if (t && t.tier <= 7 && !t.jingi) { let tier = tierOf(L) - (Math.random() < 0.35 ? 1 : 0); if (tier >= 8 && HI[t.slot] && HI[t.slot][tier]) { const ids = HI[t.slot][tier]; it.t = ids[rnd(0, ids.length - 1)]; } } } catch (x) {} return it; };
  /* 圖示：高階沿用同部位圖示，疊一層該階顏色（只染在圖示本身） */
  const ic0 = R.icon; if (ic0) R.icon = it => { const n = ic0(it), t = it && T[it.t]; return t && t.tier >= 8 && TINT[t.tier] && n ? n + '#' + t.tier : n; };
  (function di() { if (!G.drawIcon || !G.UI8) return G.WAIT(di, 50); const d0 = G.drawIcon, U = G.UI8, cache = {};
    G.drawIcon = function (name, x, y, s, alpha) { if (typeof name !== 'string' || name.indexOf('#') < 0) return d0.apply(this, arguments); const [base, tr] = name.split('#');
      if (!U.ready || !U.img.icons) return d0.call(this, base, x, y, s, alpha); const k = U.resolve(base), I = U.J.icons, p = I.i[k]; if (!p) return d0.call(this, base, x, y, s, alpha);
      const key = k + '#' + tr; let c = cache[key]; if (!c) { c = document.createElement('canvas'); c.width = c.height = I.s; const g = c.getContext('2d'); g.drawImage(U.img.icons, p[0], p[1], I.s, I.s, 0, 0, I.s, I.s);
        g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(' + TINT[tr] + ',.45)'; g.fillRect(0, 0, I.s, I.s); cache[key] = c; }   // 換色：只染圖示本身
      const ctx = G.ctx; if (alpha !== undefined) { ctx.save(); ctx.globalAlpha *= alpha; } ctx.drawImage(c, x, y, s, s); if (alpha !== undefined) ctx.restore(); return true; }; })();
  /* ---------- D2：掉落等級 ---------- */
  const DB = [0, 0, 5, 12, 20];   // 輕鬆／普通／困難／修羅／無間
  let inDrop = 0;
  R.effLv = () => { const d = R.d() || {}; return (d.lv || 1) + (d.pk || 0); };   /* r3.268.0：有效等級＝本級＋全部巔峰（敵人、掉落、名物成長、事件共用） */
  function dropLv(lv) { void lv; void DB; return R.effLv(); }   /* r3.795.0：擊殺／頭目掉落等級只看主角有效等級（本級＋巔峰），不看敵人等級；難度加成（困難 +5／修羅 +12／無間 +20）由 73_diff 加一次（原本這裡也加，等於加兩次） */
  const ok0 = R.onKill.bind(R); R.onKill = function () { inDrop++; try { return ok0.apply(this, arguments); } finally { inDrop--; } };
  (function be() { if (!G.BOSS || !G.BOSS.onEnd) return G.WAIT(be, 100); const oe = G.BOSS.onEnd; G.BOSS.onEnd = function () { inDrop++; try { return oe.apply(this, arguments); } finally { inDrop--; } }; })();
  R.dropLv = dropLv;
  /* ---------- D1：跳章補跑任務完成處理 ---------- */
  let quietT = -1;
  (function bn() { if (!G.UI || !G.UI.banner) return G.WAIT(bn, 50); const b0 = G.UI.banner; G.UI.banner = function () { if (G.t < quietT) return; return b0.apply(this, arguments); }; })();
  (function jw() { const TU = G.TEST || G.TESTUI; const T0 = TU && TU.jump; if (!T0) return G.WAIT(jw, 100);
    TU.jump = function (q) { const r = T0.apply(this, arguments); const Q = G.QST, qs = G.SAVE.data.qs || {}; quietT = G.t + 400;
      for (const o of Q.L) { if (o === q || o.id === 'c12_end' || !(qs[o.id] && qs[o.id].done) || typeof o.done !== 'function') continue;   /* r3.372.0：結局的 done 會切到片尾畫面，跳到外傳時不執行 */ try { o.done(); } catch (x) { console.warn('jump done', o.id, x); } }
      if (G.DLG) G.DLG.list = null; G.SAVE.markDirty(); return r; }; })();
}));

/* ■ 126_peak
 * 說明    : 巔峰點數（平衡第 6 步）。
 *           ・取得：巔峰每升 1 級＋1 點（07_rpg），舊存檔補發＝目前巔峰等級。
 *           ・用途：
 *             武器技能 6～10 級：費用 3／4／5／6／8 點；每級傷害 +10%（以 Lv5 倍率為底）；Lv10 極：範圍 +20%、多 1 段（15_skill）、冷卻 −15%。
 *             修練 6～10 級：每級 2 點；6～9 級效果為 1～5 級的一半，Lv10 極：效果翻倍（＝Lv5 的 2 倍）。
 *             天命 10 項（角色 › 修練 › 天命）：每級 3 點、最多 10 級；10 級有極效果。數值在 data/table/126_peak.json，效果：號令、破魔、五行、迴響在這一段，
 *             氣脈、不撓、鬥志、玄甲、借勢在 180_train10，共鳴專精在 129。
 *           ・洗點：神社找小雪「巔峰點數重置」，退回全部巔峰點數；每週第一次免費，之後 錢 300 × 巔峰等級。
 * 存檔    : rpg.pp（未用點數）、rpg.fate{ id: lv }、rpg.ppWeek（本週已免費重置的週次）。
 * 依賴    : 13_weapons（W.lv／learn／mult／cd）、16_growth（GR.apply／tLearn／tReset）、15_skill、58_forge（shrineCh、同伴強化）、21_shop、49_party、122_bal（heroDown）、26_boss（onEnd）。
 */
G.MOD(1220, '126_peak', (function () {
  'use strict';
  const R = G.RPG, W = G.WPN, GR = G.GROW, M = G.MENU; if (!R || !W || !GR) return;
  const d = () => R.d(), dirty = G.FN.dirty, free = () => G.CHEAT && G.CHEAT.on.free;
  const pp = () => d().pp || 0, fate = () => d().fate || (d().fate = {}), fl = id => fate()[id] || 0;
  /* r3.896.0：修練、天命重新規劃——換掉的項目把點數退回來；巔峰每級多給 1 點技能點，已經升過的一次補齊。rpg.tr2＝做過了 */
  const GONE = ['breath', 'treasure', 'study', 'fortune', 'burst', 'chain', 'ultup'], GONEF = ['antimagic', 'command', 'treasure', 'breaker', 'slayer', 'gale'];
  function migrate() { const r = d(); if (!r) return; if (r.pp === undefined) { r.pp = r.pk || 0; dirty(); } if (r.tr2) return;
    let n = 0, b = 0, p = 0; const t = r.train || (r.train = {}), ft = fate();
    for (const k of GONE) if (t[k]) { n += Math.min(5, t[k]); b += 2 * Math.max(0, t[k] - 5); delete t[k]; }
    for (const k of GONEF) if (ft[k]) { p += 3 * ft[k]; delete ft[k]; }
    const q = Math.min(b, r.tsp || 0); r.tsp = (r.tsp || 0) - q; r.sp = (r.sp || 0) + n + q + (r.pk || 0); r.pp += b - q + p; r.tr2 = 1; R.recalc(); dirty(); }
  const SKC = [0, 0, 0, 0, 0, 0, 3, 4, 5, 6, 8];
  W.ppCost = lv => SKC[lv] || 0;

  /* ---------- 武器技能 6～10 ---------- */
  const can0 = W.canLearn.bind(W), learn0 = W.learn.bind(W), mult0 = W.mult.bind(W), cd0 = W.cd.bind(W);
  /* r3.231.0：武器技能直接用一般技能點升到 Lv10（不再用巔峰點數） */
  W.canLearn = function (s) { const lv = W.lv(s.id), cap = G.DOJO ? G.DOJO.cap() : 10; return W.unlocked(s) && lv < cap && (d().sp > 0 || free()); };   /* r3.700.0：等級上限跟道場段位（G.DOJO.cap） */
  W.learn = function (s) { if (!W.canLearn(s)) { const cap = G.DOJO ? G.DOJO.cap() : 10; if (W.unlocked(s) && W.lv(s.id) >= cap && cap < 10) G.UI.toast('等級上限 ' + cap + '：道場升段後才能再升'); else if (W.lv(s.id) < 10 && W.unlocked(s)) G.UI.toast('技能點不足'); return false; } return learn0(s); };
  W.mult = function (s, lv) { lv = lv || 1; return lv <= 5 ? mult0(s, lv) : mult0(s, 5) * (1 + 0.1 * (Math.min(10, lv) - 5)); };
  W.cd = function (s) { const v = cd0(s); return s && W.lv(s.id) >= 10 ? v * 0.85 : v; };

  /* ---------- 修練 6～10 ---------- */
  GR.tMax = () => 10;   /* r3.261.0：修練一律可升到 10 級（6～10 級每級 2 個技能點，跟武器技能一樣不用巔峰點數） */
  GR.tEff = lv => lv <= 5 ? lv : lv >= 10 ? 10 : 5 + 0.5 * (lv - 5);
  const tl0 = GR.tLearn.bind(GR);
  GR.tLearn = function (id) { const lv = GR.tLv(id); if (lv < 5) return tl0(id); if (lv >= 10) return; if (d().lv < (GR.TB[id].req || 0)) return;
    const r = d(); if ((r.sp || 0) < 2 && !free()) { G.UI.toast('技能點不足（需要 2）'); return; } if (!free()) { r.sp -= 2; r.tsp = (r.tsp || 0) + 2; } r.train[id] = lv + 1; R.recalc(); dirty();
  };   /* r3.261.0：升到 Lv10 不跳提示（擋畫面），極效果看右側說明 */
  const tr0 = GR.tReset.bind(GR);
  GR.tReset = function () { const r = d(); let back = 0; for (const k in r.train) if (r.train[k] > 5) { back += 2 * (r.train[k] - 5); r.train[k] = 5; }   /* 6～10 級：用技能點升的退技能點，舊存檔用巔峰點數升的退巔峰點數 */
    if (back) { const s = Math.min(back, r.tsp || 0); r.sp = (r.sp || 0) + s; r.tsp = 0; if (back - s) r.pp = pp() + back - s; G.UI.toast('修練 6～10 級點數退回 ' + back); } return tr0(); };

  /* ---------- 天命 ---------- */
  /* [id, 名稱, 每級說明, 極說明, 極是否已生效] */
  const FATE = G.DATA['126_peak'].FATE;
  const FB = {}; FATE.forEach(f => FB[f[0]] = f);
  /* 迴響：連續發動——第一次出招結束後，同一招（技／奧義／秘傳）再自動放一次，不耗冷卻與氣 */
  let prevA = null, rep = null, repNext = false;
  const hsG = G.heroStep; G.heroStep = function () { const r = hsG.apply(this, arguments), H = G.H, a = H.act, L = fl('echo');
    if (a && a !== prevA) { if (repNext) { a._rep = 1; repNext = false; }
      else if (L && !a._rep && !rep) { const ch = 0.03 * L + (L >= 10 ? 0.1 : 0); let c = null;
        if (a.mvx && a.mvx.hiden && a.mvx.def && a.mvx.def.id) c = { t: 'hd', id: a.mvx.def.id, n: a.mvx.def.n };
        else if (a.sk && (a.kind === 'skill' || a.kind === 'ult')) c = { t: 'sk', s: a.sk };
        if (c && Math.random() < ch) rep = c; } }
    prevA = a;
    if (rep && !H.act && !G.DLG.active()) { const c = rep; rep = null; repNext = true;
      if (c.t === 'hd' && G.MV2 && G.MV2.play) { G.MV2.play(c.id); G.UI.banner('迴響', '秘傳・' + (c.n || '')); }
      else if (c.t === 'sk') { const s = c.s, sl = W.slots(), key = s.t === '奧義' ? 'ult' : sl.A === s.id ? 'skA' : sl.B === s.id ? 'skB' : null;
        if (key) { H.cd[s.id] = 0; if (key === 'ult') R.d().qi = 100; G.IN[key] = true; G.UI.toast('迴響：' + s.n); } else repNext = false; } }
    return r; };
  /* 號令 10：夥伴用主角的會心率、會心傷害（自己比較高就用自己的） */
  if (G.PARTY && G.PARTY.stats) { const ps0 = G.PARTY.stats; G.PARTY.stats = function (id) { const s = ps0.apply(this, arguments), S = R.S; if (!s || !S || fl('gourei') < 10) return s; return Object.assign({}, s, { crit: Math.max(s.crit || 0, S.crit || 0), critD: Math.max(s.critD || 0, S.critD || 0) }); }; }
  /* 破魔、五行（五行的克制關係看 139 的 elK） */
  const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (e && e.st !== 'dead' && !(opt && opt.party)) {
      if ((e.elite || e.boss || e.bb) && fl('hama')) G.DZ.add(0.04 * fl('hama'));
      if (fl('gogyo') && e.fel && G.SLASHFX && G.FOES && G.FOES.beats && G.FOES.beats(G.SLASHFX.curEl(), e.fel)) G.DZ.add(0.03 * fl('gogyo')); }
    return dm0.apply(this, arguments); };
  /* 不撓 10：每場第 2 次站起 */
  (function hd() { if (!G.heroDown || !G.BAL) return G.WAIT(hd, 50); const h0 = G.heroDown; G.heroDown = function () { const B = G.BAL;
      if (!B.revUsed) B._r2 = 0; else if (fl('tenacity') >= 10 && !B._r2 && (GR.tLv('revive') || 0) > 0) { B._r2 = 1; B.revUsed = false; } return h0.apply(this, arguments); }; })();
  function fLearn(id) { const L = fl(id); if (L >= 10) return; if (pp() < 3 && !free()) { G.UI.toast('巔峰點數不足（需要 3）'); return; }
    if (!free()) d().pp -= 3; fate()[id] = L + 1; R.recalc(); dirty(); G.UI.toast(FB[id][1] + ' Lv' + (L + 1) + (L + 1 === 10 ? '　極：' + FB[id][3] : '')); }

  /* ---------- 洗點（神社小雪） ---------- */
  const week = () => Math.floor((Date.now() / 864e5 + 3) / 7);
  function spentPP() { const r = d(); let n = 0; for (const k in r.fate || {}) n += 3 * r.fate[k]; for (const k in r.train || {}) if (r.train[k] > 5) n += 2 * (r.train[k] - 5);
    return n; }
  const ppResetCost = () => d().ppWeek === week() ? 300 * (d().pk || 0) : 0;
  function ppReset() { const r = d(), n = spentPP(); if (!n) { G.UI.toast('目前沒有使用中的巔峰點數'); return; } const c = ppResetCost(); if (r.gold < c) { G.UI.toast('錢不足（需要 ' + c + '）'); return; }
    r.gold -= c; if (!c) r.ppWeek = week(); r.fate = {}; for (const k in r.train || {}) if (r.train[k] > 5) r.train[k] = 5;
    r.pp = pp() + n; R.recalc(); dirty(); G.UI.toast('巔峰點數已重置　+' + n + ' 點'); }
  (function sh() { const F = G.FORGE; if (!F || !F.shrineCh) return G.WAIT(sh, 50); const s0 = F.shrineCh.bind(F);
    F.shrineCh = function () { return s0.apply(this, arguments) || []; }; void ppReset; void ppResetCost; })();   /* r3.277.0：G01 取消巔峰重置（小雪不再提供） */
  /* 連攜：大連攜集氣每級 +4%（每格比對集氣量，增加的部分多加） */
  (function lk() { if (!G.lootStep) return G.WAIT(lk, 100); const ls0 = G.lootStep; G.lootStep = function () { const r = ls0.apply(this, arguments), L = (G.PARTY && G.PARTY.list) || [], up = 0.04 * GR.tEff(GR.tLv('renkei'));
      for (const P of L) { if (up && P._lk != null && P.link > P._lk && P.link < 100) P.link = Math.min(100, P.link + (P.link - P._lk) * up); P._lk = P.link; } return r; }; })();
  /* r3.250.0：修練分類加「天命」：選到時右邊整頁換成天命頁 */
  (function hookTrain() { const O = M && M.OPTS && M.OPTS['修練']; if (!O) return G.WAIT(hookTrain, 200); if (O._pk) return; O._pk = 1;
    const l0 = O.list; O.list = () => l0().concat([['天命', '#c095f0']]); 
    })();
  G.PEAK = { FATE, fl, fLearn, ppReset, spentPP, ppResetCost };


  (function wait() { if (!G.SAVE || !G.SAVE.data || !d()) return G.WAIT(wait, 100); migrate(); })();
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); try { migrate(); } catch (x) {} };
}));

/* ■ 180_train10
 * 內容    : 修練各項 5 級、10 級的效果，以及天命裡跟出招、受傷有關的效果（r3.896.0 重新規劃）。項目與說明在 16_growth 的 TRAIN、data/table/180_train10.json、126_peak.json。
 *           ・基礎：力量（會心再斬 50%，2 秒一次）、硬氣（背後 −30%、不動）、靜心（普攻減武技冷卻、明鏡）、氣海（戰鬥中回氣、招式耗氣 −25%）、洞察（背後會心、看破）、
 *             護體（異常減半、不壞）、療傷、快手、剛勁、體魄（金剛）。
 *           ・進階：連段延伸（多 1 段、終擊）、後之先（殘心）、招式精研、破綻追擊（崩勢）、破氣、空斬、武技連鎖（連環）、武技擴展（存 2 次）、秘傳精研、奧義精通（餘韻）。
 *           ・輔助：自動服藥（58 判斷血量；這裡是「先用藥再扣血」、妙藥）、藥理（21 呼叫）、拾取（03 lootStep 呼叫）、備戰、亂戰、連攜、救護（49 呼叫）、掩護、同伴強化（連心）、復甦（再起）。
 *           ・天命：氣脈、不撓、鬥志、玄甲、借勢、破魔的減傷。
 *           ・身法的效果在 342_body2。
 *           給別段呼叫的：GR.backCrit、mvCost、mvPay、onMove、hidenCost、rangeK、spareSk、lastSip、pullR、onPick、potCd、potFree、onShBreak、onGrand、teamK、tgK、lieUp、cgCut、cgBreak、seek、kyuT。
 * 依賴    : 16_growth（GR.TRAIN／effects／F／st／taken／dmgMul／onHit／onSkill／onKill）、126_peak（G.PEAK.fl、tEff）、109_katana（G.BODY.perfect、G.KT.lift）、304_slashfx（刀光）、305（G.NDFX.fly）、129（G.AFX）。
 */
G.MOD(1660, '180_train10', (function () {
  'use strict';
  const GR = G.GROW, H = G.H, SC = G.SC; if (!GR || !GR.TB) return;
  const rd = G.FN.rpg, HH = () => G.HERO_H * SC.depth(H.y), sec = G.FN.frames;
  /* [修練, 旗標, 說明, 儲存：{每幾秒, 最多}] */
  const X = G.DATA['180_train10'].X;
  for (const id in X) { const t = GR.TB[id]; if (t) { t.lv10 = X[id][0]; t.d10 = X[id][1]; } }
  /* LV＝幾級；EF＝換算後的級數（6～9 級每級算半級、10 級＝10）；FL＝天命幾級 */
  const LV = id => ((rd() && rd().train) || {})[id] || 0, EF = id => GR.tEff(LV(id)), FL = id => (G.PEAK ? G.PEAK.fl(id) : 0);
  const qiUp = n => { const r = rd(); r.qi = Math.min(100, (r.qi || 0) + n); }, heal = p => { if (H.hp > 0) H.hp = Math.min(H.hpMax, H.hp + H.hpMax * p); };
  const alive = e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && !(e.delay > 0), dist = e => Math.hypot(e.x - H.x, (e.y - H.y) * 1.6), PY = () => (G.PARTY && G.PARTY.list) || [];
  const isCd = k => !/^[km]:/.test(k);   /* H.cd 的鍵：k:＝招式鍵、m:＝身法，其他＝武技 */
  /* ---------- 儲存次數 ---------- */
  const CH = {}; const chOf = id => CH[id] || (CH[id] = { n: 0, t: 0 });
  const on = k => !!(GR.F && GR.F[k]);
  function use(id) { const c = chOf(id); if (c.n <= 0) return false; c.n--; return true; }
  /* r3.724.0：補上沒有實裝的 Lv5 效果
     護體 Lv5：異常狀態時間 −50%（暈眩 _stn 多扣一格；其他異常的計時減半）
     連段延伸 Lv5：普攻連段多 1 段（在收招前多插一次第二段動作） */
  (function wardCombo() { if (!G.heroStep || !G.HDEB || !G.WPN) return G.WAIT(wardCombo, 120);
    const hs0 = G.heroStep; G.heroStep = function () { if (LV('ward') >= 5 && H._stn > 0) H._stn = Math.max(0, H._stn - 1);
      try { const w = G.WPN.cur(); if (w && w.combo) { if (!w._combo0) w._combo0 = w.combo.slice(); const want = LV('combo') >= 5 && w._combo0.length >= 3 ? w._combo0.slice(0, -1).concat([w._combo0[1], w._combo0[w._combo0.length - 1]]) : w._combo0; if (w.combo.length !== want.length && !(H.act && H.act.kind === 'atk')) w.combo = want.slice(); } } catch (x) {}
      return hs0.apply(this, arguments); };
    const st0 = G.HDEB.set; G.HDEB.set = function (k, f) { return st0.call(this, k, LV('ward') >= 5 ? Math.ceil(f / 2) : f); }; })();
  G.TRAIN10 = { mikiri: () => LV('dodge') >= 10 && use('dodge') };   /* 其他身法 10 級效果在 342 */
  const ST = { pf: 0, zan: 0, ren: 0, yoin: 0, ins: null, insN: 0, kongo: 0, cdFix: [], fight: 0, t0: -9999, calm: 300, near: 0, ring: 0, enc: null, iss: 0, issT: 0, atk0: 0, atkT: 0, mvT: -999, skT: -999, used: [], spk: {}, gdT: 0, engT: 0, rsT: 0, kimT: 0, dou: 0, douT: 0, store: 0, pot3: 0, sip: 0 };
  /* ---------- 這一下是哪一招打的：atk 普攻、mv 招式、sk 武技、hd 秘傳、ult 奧義 ---------- */
  const actOf = () => { const p = G.CMB2 && G.CMB2.curProj; return G.HITA || (p && p.a) || H.act; };
  const kindOf = a => !a ? '' : a.mvx && a.mvx.hd ? 'hd' : a.kind === 'ult' || (a.sk && a.sk.t === '奧義') ? 'ult' : a.chainK != null ? 'mv' : a.sk ? 'sk' : a.kind === 'atk' ? 'atk' : '';
  const isLast = a => a._last !== undefined ? a._last : a === H.act && H.combo === G.WPN.cur().combo.length - 1;
  function lane(f, len, w, mult, col) { const k = HH(), x0 = H.x, y0 = H.y; let n = 0; for (const e of G.E) { if (e.st === 'dead' || e.ally) continue; const dx = (e.x - x0) * f; if (dx < -k * 0.2 || dx > k * len || Math.abs(e.y - y0) > k * w) continue; G.damageOni(e, mult, true); n++; }
    try { G.WFX && G.WFX.arc && G.WFX.arc({ x: x0 + f * k * len * 0.45, y: y0, f, free: 1, a0: -2.75, a1: 0.5, sq: 0.2, rot: 0, r: len * 0.5, dur: 8 }, 1); } catch (x) {} return n; }
  /* ---------- 每格 ---------- */
  function onFight() { ST.t0 = G.t; if (LV('ready')) qiUp(4 * EF('ready')); for (const P of PY()) P._kyu = 0; }
  function tick() { if (G.mode !== 'play' || (G.DLG && G.DLG.active())) return; const tr = rd().train || {}, st = GR.st, a = H.act, T = G.t;
    for (const id in X) { const c = X[id][2]; if (!c || (tr[id] || 0) < 10) continue; const s = chOf(id); if (s.n >= c.m) { s.t = 0; continue; } if (++s.t >= sec(c.s)) { s.t = 0; s.n++; } }
    /* 戰鬥開始、結束；身邊有幾個敵人 */
    if (T % 6 === 0) { const k = HH(); let n = 0, r = 0; for (const e of G.E) { if (!alive(e)) continue; if (Math.abs(e.x - H.x) < 900) n++; if (dist(e) < k * 2.6) r++; } ST.near = n; ST.ring = r; }
    if (ST.near) { ST.calm = 0; if (!ST.fight) { ST.fight = 1; onFight(); } } else if (++ST.calm >= 300) ST.fight = 0;
    const enc = G.BOSS && G.BOSS.enc; if (enc && !enc.done && ST.enc !== enc) { ST.enc = enc; if (LV('ready') >= 5 && H.hp > 0) { H.hp = H.hpMax; if (G.SHOP) G.SHOP.qcd = 0; } }
    /* 金剛：每 45 秒護盾 */
    if (on('x_kongo') && ++ST.kongo >= sec(45)) { ST.kongo = 0; const v = Math.round(H.hpMax * 0.12); if ((st.shield || 0) < v) { st.shield = v; G.FX.push({ k: 'lvup', x: H.x, y: H.y, t: 0, life: 30 }); } }
    /* 殘心：完美閃避次數變化 */
    const B = G.BODY; if (B && B.pf !== ST.pf) { if (on('x_zanshin') && B.pf > ST.pf) ST.zan = T + sec(3); ST.pf = B.pf; }
    if (ST.cdFix.length) { for (const [k, m] of ST.cdFix) if (H.cd[k] > 0) H.cd[k] = Math.round(H.cd[k] * m); ST.cdFix = []; }
    if (ST.ren > 0) ST.ren--;
    if (T % 60 === 0) { if (ST.near && LV('qisea') >= 5) qiUp(1); if (!ST.near && LV('mend') >= 5 && st.combatT > 180) heal(0.03); }
    /* 快手 5：連續普攻 3 秒 */
    if (a && a.kind === 'atk') { if (a._last === undefined) a._last = H.combo === G.WPN.cur().combo.length - 1; if (!ST.atk0) ST.atk0 = T; ST.atkT = T; if (LV('swift') >= 5 && T - ST.atk0 >= 180 && T % 30 === 0) G.BUFF.add('aspd', 10, 50); } else if (T - ST.atkT > 30) ST.atk0 = 0;
    /* 武技擴展 10：每個武技多存 1 次 */
    if (LV('skwide') >= 10) { const W = G.WPN, sl = W.slots(), w = W.cur(); for (const q of ['A', 'B']) { const s = w.SK[sl[q]]; if (!s) continue; const c = ST.spk[s.id] || (ST.spk[s.id] = { n: 1, t: 0 }); if (c.n < 1 && ++c.t >= W.cd(s) * 60) { c.n = 1; c.t = 0; } } }
    /* 掩護 5：自己快倒了，最近的夥伴引開敵人 */
    if (LV('engo') >= 5 && ST.near && H.hp > 0 && H.hp < H.hpMax * 0.3 && T >= ST.engT) { const P = PY().filter(p => p.st !== 'down').sort((p, q) => Math.hypot(p.x - H.x, p.y - H.y) - Math.hypot(q.x - H.x, q.y - H.y))[0];
      if (P) { ST.engT = T + sec(30); P.taunt = sec(5); for (const e of G.E) if (alive(e) && !e.boss && !e.bb && dist(e) < HH() * 6) { e.tgO = P; e.tgT = sec(5); } } }
    if (ST.dou && T - ST.douT > 180) ST.dou = 0;
    if (FL('kimyaku') >= 10 && ST.near && T >= ST.kimT && rd().qi < 8) { ST.kimT = T + sec(60); qiUp(50); G.UI.toast('氣脈：氣力 +50'); }
    if (ST.sip) { ST.sip = 0; H.inv = Math.max(H.inv, 60); }
    if (FL('genkou') >= 10 && st.shield > 0 && T % 120 === 0 && G.AFX) G.AFX.pre(['b_rg_fx']);   /* 護盾在身上才把破盾的圖準備好 */
  }
  (function inst(n) { n = n || 0; if (!G.heroStep || (!(G.BODY && G.BODY.perfect) && n < 100)) return G.WAIT(() => inst(n + 1), 60);   /* 等 109 先包好（後跳旗標 a.back 由 109 設） */
    const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments); try { tick(); } catch (x) { console.warn('train10', x); } return r; }; })();
  /* ---------- 受傷 ---------- */
  const tk0 = GR.taken.bind(GR); GR.taken = function (d0, e) { let k = 1; const a = H.act, sx = GR.srcX;
    if (LV('guard') >= 5 && sx !== undefined && Math.sign(sx - H.x) === -(H.face || 1)) k *= 0.7;
    if (LV('ransen') && ST.ring >= 3) k *= 1 - 0.015 * EF('ransen');
    if (LV('engo') >= 10 && PY().some(p => p.st !== 'down' && Math.hypot(p.x - H.x, p.y - H.y) < HH() * 3)) k *= 0.9;
    if (LV('unbind') && G.BODY2 && G.BODY2.soft && G.BODY2.soft()) k *= 1 - 0.02 * LV('unbind');
    if (FL('tenacity') && a && /^(atk|skill|ult)$/.test(a.kind)) k *= 1 - 0.02 * FL('tenacity');
    if (FL('genkou') && GR.st.shield > 0) k *= 1 - 0.02 * FL('genkou');
    if (FL('hama') >= 10 && ((e && (e.boss || e.bb)) || (!e && G.BOSS && G.BOSS.enc && !G.BOSS.enc.done))) k *= 0.9;
    if (on('x_fudo') && use('guard')) { G.UI.toast('不動：完全格擋'); return 0; }
    const v = tk0(d0 * k, e); if (on('x_fue') && v > H.hpMax * 0.2 && use('ward')) { G.UI.toast('不壞：抵銷重擊'); return 0; }
    if (v > 0) { if (FL('shakusei')) ST.store = Math.min(H.hpMax * 0.3, ST.store + v * 0.03 * FL('shakusei')); if (FL('toushi') < 10) ST.dou = 0; }
    return v; };
  /* 自動服藥 5：會被擊倒的那一下，先用藥再扣血（03 扣血前呼叫） */
  GR.lastSip = d => { const S = G.SHOP; if (LV('potion') < 5 || d < H.hp || !(H.hp > 0) || !S || S.qcd > 0) return; const c = S.cons(); if (!((c.herb || 0) + (c.herb2 || 0) > 0)) return; const h0 = H.hp; S.quick(); if (H.hp > h0) ST.sip = 1; };
  /* ---------- 造成傷害 ---------- */
  const dm0 = GR.dmgMul.bind(GR); GR.dmgMul = function (e) { let m = dm0(e); const k = kindOf(actOf()), T = G.t;
    if (on('x_zanshin') && T < ST.zan) m += 0.25;
    if (on('x_kanpa') && e && ST.ins === e && ST.insN >= 5) { m += 1; ST.insN = 0; G.NUMS.push({ x: e.x, y: e.y - HH() - 10, v: '看破', t: 0, col: '#ffd76a' }); }
    if (k === 'mv') { m += 0.03 * EF('mvup'); if (LV('wchain') >= 5 && T - ST.skT < 180) m += 0.25; }
    else if (k === 'sk') { if (T - ST.mvT < 180) m += 0.05 * EF('wchain'); }
    else if (k === 'hd') m += 0.03 * EF('hidenup'); else if (k === 'ult') m += 0.04 * EF('ultmas');
    if (e && e._cg) m += 0.05 * EF('hakki'); if (e && e.lz > 4) m += 0.04 * EF('kuzan');
    if (T < ST.gdT) m += 0.15;
    if (FL('toushi') && ST.dou >= 10) m += 0.005 * FL('toushi') * Math.min(5, Math.floor(ST.dou / 10));
    return m; };
  /* 從背後打（敵人臉朝另一邊）：03 算會心時加上去 */
  GR.backCrit = e => LV('insight') >= 5 && e.face && Math.sign(H.x - e.x) === -Math.sign(e.face) ? 20 : 0;
  const oh0 = GR.onHit.bind(GR); GR.onHit = function (e, crit, big) { oh0(e, crit, big); if (GR._pr || ST.iss || !e) return; try {
      const a = actOf(), k = kindOf(a), T = G.t, r = rd(), mine = a === H.act;
      if (on('x_kanpa')) { if (ST.ins === e) ST.insN++; else { ST.ins = e; ST.insN = 1; } }
      if (on('x_isshen') && crit && T >= ST.issT && alive(e)) { ST.issT = T + 120; G.STORY.later(5, () => { if (!alive(e)) return; ST.iss = 1; try { G.damageOni(e, 0.5, true); } finally { ST.iss = 0; } slashAt(e); }); }
      if (!a || !k) return; const hs = a._trH || (a._trH = new Set()), first = !hs.size, fresh = !hs.has(e); hs.add(e); const last = k === 'atk' && isLast(a);
      if (k === 'mv') ST.mvT = T; else if (k === 'sk') ST.skT = T;
      if (FL('toushi')) { ST.dou++; ST.douT = T; }
      if (k === 'atk') {
        if (first && LV('calm') >= 5) for (const q in H.cd) if (isCd(q) && H.cd[q] > 0) H.cd[q] = Math.max(0, H.cd[q] - 12);
        if (last && mine && on('x_shugeki') && !a._shu) { a._shu = 1; G.STORY.later(2, () => lane(H.face, 3.2, 0.5, 1.5)); }
        if (last && first && LV('mend') >= 10 && H.hp < H.hpMax * 0.5) heal(0.02);
        if (last && fresh && LV('gokei') >= 5 && !e.elite && !e.boss && !e.bb && e.kb) e.kb *= 1.8;
        if (ST.ring >= 3 && LV('ransen') >= 5 && hs.size >= 3 && !a._rs) { a._rs = 1; heal(0.01); }
        if (last && first && ST.ring >= 3 && LV('ransen') >= 10 && T >= ST.rsT) { ST.rsT = T + sec(8); G.STORY.later(3, pushRansen); } }
      if ((k === 'atk' || k === 'sk') && e.lz > 4 && fresh && LV('kuzan') >= 5 && G.KT && G.KT.lift) { if (e._kzT !== e._lfT) { e._kzT = e._lfT; e._kzN = 0; } if (e._kzN++ < 3) G.KT.lift(e, e.lz / HH() + 0.35); }   /* 一次浮空最多再抬 3 次 */
      if (k === 'mv' && e.lz > 4 && LV('kuzan') >= 10 && a._qc && !a._kz) { a._kz = 1; qiUp(a._qc / 2); }
      if (k === 'sk' && hs.size >= 3 && LV('skwide') >= 5 && !a._sw && a.sk) { a._sw = 1; if (H.cd[a.sk.id] > 0) H.cd[a.sk.id] = Math.max(0, H.cd[a.sk.id] - 120); }
      /* 借勢：存下來的傷害跟這一次奧義一起打出去（打到的每個敵人各一下） */
      if (k === 'ult') { if (a._sj === undefined) { a._sj = ST.store; ST.store = 0; } if (a._sj > 1 && fresh) { const v = a._sj; G.STORY.later(4, () => { if (alive(e)) { G.damageOni(e, v / Math.max(1, G.RPG.S.atk), true, false, { rune: 1 }); slashAt(e); } }); } }
    } catch (x) { console.warn(x); } };
  const slashAt = e => { try { if (G.SLASHFX && G.SLASHFX.genHit) G.SLASHFX.genHit(e, 'heavy'); } catch (x) {} };
  /* ---------- 招式、武技、秘傳：耗氣、範圍、存次數 ---------- */
  GR.mvCost = (seg, c) => !c ? 0 : (LV('ready') >= 10 && ST.fight && G.t - ST.t0 < 600) || (seg === 2 && LV('mvup') >= 10) ? 0 : LV('qisea') >= 10 ? Math.ceil(c * 0.75) : c;
  GR.mvPay = c => c && FL('kimyaku') && Math.random() < 0.03 * FL('kimyaku') ? 0 : c;
  GR.hidenCost = c => LV('hidenup') >= 5 ? Math.ceil(c / 2) : c;
  const mc0 = GR.mvCdMul.bind(GR); GR.mvCdMul = () => mc0() * (LV('mvup') >= 5 ? 0.8 : 1);
  function usedOne(id) { if (!on('x_renkan')) return; ST.used = ST.used.filter(q => G.t - q[1] < 600 && q[0] !== id); ST.used.push([id, G.t]);
    if (ST.used.length >= 4 && ST.ren <= 0) { ST.ren = sec(10); ST.used = []; for (const k in H.cd) if (!/^m:/.test(k)) ST.cdFix.push([k, 0.7]); G.UI.toast('連環：冷卻 −30%'); } }
  GR.onMove = (a, mv, seg, c) => { if (!a) return; a._qc = c; usedOne('v:' + mv.id); };
  GR.rangeK = a => { const k = kindOf(a); if (k === 'sk') return 1 + 0.02 * EF('skwide'); if (k !== 'ult') return 1; if (a._rkU === undefined) a._rkU = FL('shakusei') >= 10 && ST.store >= H.hpMax * 0.3 - 1 ? 1.5 : 1; return a._rkU; };
  GR.spareSk = (id, take) => { const c = LV('skwide') >= 10 && ST.spk[id]; if (!c || c.n < 1) return false; if (take) { c.n = 0; c.t = 0; c.left = H.cd[id]; } return true; };
  const os0 = GR.onSkill.bind(GR); GR.onSkill = function (a, s, key) { os0(a, s, key); try { const isU = s && s.t === '奧義', c = s && ST.spk[s.id];
      if (c && c.left > 0) { H.cd[s.id] = c.left; c.left = 0; }   /* 用的是多存的那一次：原本的冷卻照舊走，不重來 */
      else if (on('x_meikyo') && !isU && s && use('calm')) { ST.cdFix.push([s.id, 0]); G.NUMS.push({ x: H.x, y: H.y - HH() - 12, v: '明鏡', t: 0, col: '#cfe8ff' }); }
      if (isU) { if (LV('ultmas') >= 5) qiUp(30); if (on('x_yoin')) ST.yoin = G.t + sec(5); } else if (s) { usedOne('s:' + s.id); if (on('x_yoin') && G.t < ST.yoin) ST.cdFix.push([s.id, 0.5]); }
    } catch (x) { console.warn(x); } };
  /* ---------- 擊倒 ---------- */
  const ok0 = GR.onKill.bind(GR); GR.onKill = function (e) { ok0(e); try { const a = actOf();
      if (LV('mend')) heal(0.003 * EF('mend'));
      if (on('x_hidenup') && kindOf(a) === 'hd' && !a._hq) { a._hq = 1; qiUp(a._qc === undefined ? GR.hidenCost(15) : a._qc); }
      if (on('x_hosei') && e && ((e.stun || 0) > 0 || (e.open || 0) > 0)) { const k = HH(); for (const o of G.E) if (o !== e && o.st !== 'dead' && !o.ally && Math.hypot(o.x - e.x, (o.y - e.y) * 1.6) < k * 2.5) o.stun = Math.max(o.stun || 0, o.boss || o.bb ? 20 : 60); }
      if (on('x_renshin')) for (const P of PY()) if (P && P.hp > 0 && P.hpMax) P.hp = Math.min(P.hpMax, P.hp + P.hpMax * 0.05);
    } catch (x) { console.warn(x); } };
  /* ---------- 韌性、倒地、聚氣（139、109 呼叫） ---------- */
  GR.tgK = () => 1 + 0.03 * EF('gokei');
  GR.lieUp = () => (LV('gokei') >= 10 ? 60 : 0);
  GR.cgCut = opt => { const a = actOf(); return LV('hakki') >= 5 && !(opt && (opt.party || opt.mg || opt.rune)) && kindOf(a) === 'atk' && isLast(a); };
  GR.cgBreak = e => { if (LV('hakki') < 10 || !alive(e)) return; e.stun = Math.max(e.stun || 0, 180); e._psn = e.stun; qiUp(20); };
  /* ---------- 掉落物、藥水、夥伴 ---------- */
  GR.pullR = () => { const L = LV('gather'); return !L ? 0 : L >= 5 ? 1e9 : SC.view().vw * (0.1 + 0.09 * L); };
  GR.onPick = () => { if (LV('gather') >= 10) { heal(0.01); qiUp(1); } };
  GR.potCd = n => Math.round(n - 12 * EF('medic'));
  GR.potFree = () => { if (LV('medic') < 10) return false; ST.pot3 = (ST.pot3 + 1) % 3; return ST.pot3 === 0; };
  GR.potClean = () => { if (LV('medic') >= 5 && G.HDEB.clear) G.HDEB.clear(); };
  GR.seek = () => 1 + 0.03 * EF('engo');
  GR.kyuT = () => 120 - 6 * EF('kyugo'); GR.kyuHp = () => (LV('kyugo') >= 5 ? 0.6 : 0.3); GR.kyuUp = P => LV('kyugo') >= 10 && !P._kyu && P.down >= 60 && (P._kyu = 1);
  GR.onGrand = () => { if (LV('renkei') >= 5) heal(0.15); if (LV('renkei') >= 10) ST.gdT = G.t + 600; };
  GR.teamK = () => (G.t < ST.gdT ? 0.15 : 0);
  /* ---------- 震退：亂戰 10（一圈大橫掃）、玄甲 10（護盾炸開） ---------- */
  function shove(R, all, up, back) { const k = HH(), L = [], NF = G.NDFX; for (const e of G.E) if (alive(e) && !e.boss && !e.bb && (all || !e.elite) && (e.ratio || 1) < 2.2 && dist(e) < R * k) L.push(e);
    for (const e of L) { const f = Math.sign(e.x - H.x) || H.face || 1; if (NF && NF.fly) NF.fly(e, up, back, f, 1); else e.kb = f * 14; if (G.AFX) G.AFX.lv('dust', e.x, e.y, { w: k * 1.5, sh: 1 }); } return L; }
  function pushRansen() { const k = HH(), SF = G.SLASHFX, f = H.face || 1; if (SF && SF.free) { SF.free({ x: H.x, y: H.y, f, hold: 60, a0: -2.6, a1: 3.65, r: 2.5, w: 0.62, sq: 0.3, cy: 0.55, dur: 8, life: 18, tier: 2, lv: 'heavy' }); SF.free({ x: H.x, y: H.y, f: -f, hold: 40, a0: -2.2, a1: 2.4, r: 1.9, w: 0.34, sq: 0.34, cy: 0.8, dur: 7, life: 14, lv: 'mid', solo: 0 }); }
    if (G.NDFX && G.NDFX.dust) G.NDFX.dust(H.x, H.y, k, 1.1); SC.shake = Math.max(SC.shake || 0, 7); G.hitstop = Math.max(G.hitstop || 0, 5); G.AU && G.AU.sfx && G.AU.sfx('heavy'); shove(3.4, 0, 0.55, 2.4); }
  GR.onShBreak = () => { if (FL('genkou') < 10) return; qiUp(30); const k = HH(), x = H.x, y = H.y, AF = G.AFX;
    if (AF) { AF.play('b_rg_fx', 'fx_norn_barrier', { x, y: y + k * 0.18, size: k * 3.4, by: 'w', anc: 'b', tint: 'jade', fr: [1, 6], tpf: 3, a: 0.95, fade: 8, gy: y + 1 }); AF.lv('col', x, y + k * 0.1, { w: k * 2.2, p: 'jade', tpf: 2, sh: 1 }); }
    if (G.STFX2 && G.STFX2.armorPop) for (const d of [0, 4]) G.STORY.later(d, () => G.STFX2.armorPop({ x, y, ratio: 1.15, lz: 0 }, true));
    SC.shake = Math.max(SC.shake || 0, 8); G.hitstop = Math.max(G.hitstop || 0, 5); G.AU && G.AU.sfx && G.AU.sfx('heavy'); G.STORY.later(3, () => shove(3.4, 1, 0.6, 2.6)); };
  /* ---------- 用藥（妙藥）、再起 ---------- */
  (function hq(n) { n = n || 0; const S = G.SHOP; if (!S || !S.quick) { if (n < 200) setTimeout(() => hq(n + 1), 80); return; } const q0 = S.quick; S.quick = function () { const h0 = H.hp, r = q0.apply(this, arguments);
      try { if (on('x_myoyaku') && H.hp > h0) { heal(0.15); ST.potT = sec(5); } } catch (x) {} return r; }; })();
  (function reg() { const st = (function step() { try { if (G.mode !== 'play' || (G.DLG && G.DLG.active())) return;
      if (ST.potT > 0) { ST.potT--; if (ST.potT % 60 === 0) heal(0.02); }
      if (ST.saiki > 0) ST.saiki--; else if (on('x_saiki') && H.hp > 0 && H.hp < H.hpMax * 0.25) { ST.saiki = sec(60); H.inv = Math.max(H.inv, 180); heal(0.15); G.UI.toast('再起：無敵 3 秒並回復 15%'); }
    } catch (x) {} }); const hs = G.heroStep; if (!hs || !(G.BODY && G.BODY.perfect)) return G.WAIT(reg, 120); G.heroStep = function () { const r = hs.apply(this, arguments); st(); return r; }; })();
  Object.assign(G.TRAIN10, { X, CH, ST, kindOf, actOf, pushRansen });
}));

/* ■ 243_job2
 * 說明    : 一、五職：武士（初始）、劍聖、修羅、天照、明王；各 Lv1～100。每級固定加成（只在目前職業）；每 10 級一個能力（7 被動＋3 專屬）。
 *               劍聖、修羅、天照、明王：第 2 章起可以轉職（在神社）。月讀、羅剎移除（舊存檔：月讀→劍聖、羅剎→修羅，等級 ×2）。
 *           二、兼修能力：從其他職業「已學會的被動」選，3 格；本職 Lv50、Lv100 各 +1 格（最多 5）。
 *           三、突破上限：職業給的會心率／會心傷害／冷卻／減傷／吸血，另外加在一般上限之外；絕對上限：會心率 100%、冷卻 60%、減傷 80%、吸血 30%。
 *           四、職業頁：上排五張職業卡；左下等級加成合計＋轉職；右側能力路線（10 點）＋點選說明；右下兼修格（點＋選、點卡片卸下）。
 *               外觀分頁：原本外觀（武士）、里歐、斯特恩、蒙特、拉薩姆（沿用原本的外觀清單畫法）。
 * 存檔    : rpg.job：{ cur, lv, xp, ext[5], skin, v2 }
 * 依賴    : 16_growth（GROW：JOBS／JB 原地替換、effects／apply／dmgMul／onSkill…包裝）、58_forge（mvMul）、186_tune（會心傷害上限＋JX）、
 *           17_menu2（GROUPS）、145_leon、176_skin2（外觀清單）、111_katana_fx（KF 特效）、49_party（PY.hurt）
 */
G.MOD(2250, '243_job2', (function () {
  'use strict';
  const GR = G.GROW, M = G.MENU, R = () => G.RPG, H = G.H, HH = G.FN.hh; if (!GR || !M) return;
  const d = () => R().d();
  /* ============================ 一、資料 ============================ */
  const P = (lv, n, desc, eff, ex) => [lv, ex ? '專屬' : '被動', n, desc, eff];
  const NJ = [
    { id: 'samurai', n: '武士', fac: '中', role: '均衡・熟練', max: 100, req: null, per: { atkP: 0.2, defP: 0.2, hpP: 0.2, jxpP: 0.15 }, perT: '攻擊、防禦、生命 +0.2%；職業經驗 +0.15%', ab: [
      P(10, '鍛體', '生命 +5%', { hpP: 5 }, 1), P(20, '構え', '站定 1 秒後，下一擊傷害 +40%', { rt: 'kamae' }, 1), P(30, '武者修行', '職業經驗獲得 +15%', { jxpP: 15 }, 1),
      P(40, '刀術', '攻擊 +5%', { atkP: 5 }, 1), P(50, '堅忍', '防禦 +8%', { defP: 8 }, 1), P(60, '一意專心', '同一把武器連續用 30 秒後，全傷害 +20%、招式冷卻 −20%', { rt: 'ichii' }, 1),
      P(70, '不屈', '受到致命傷害時留 1 點生命（冷卻 90 秒）', { rt: 'fukutsu' }, 1), P(80, '百戰', '全抗 +10%', { res: 10 }, 1), P(90, '一心一念', '職業經驗獲得 +30%', { jxpP: 30 }),
      P(100, '心技體', '攻擊、防禦、生命 +5%', { atkP: 5, defP: 5, hpP: 5 }, 1)] },
    { id: 'kensei', n: '劍聖', fac: '光', role: '技巧・會心', max: 100, req: ['samurai', 1, 2], per: { crit: 0.1, critD: 0.3, cdr: 0.05 }, perT: '會心率 +0.1%、會心傷害 +0.3%、冷卻 −0.05%', ab: [
      P(10, '明鏡', '會心率 +5%', { crit: 5 }), P(20, '流水', '用身法後 2 秒內，下一擊必定會心', { rt: 'j2_ryusui' }), P(30, '心眼', '對頭目的會心傷害 +20%', { rt: 'j2_shingan' }, 1),
      P(40, '疾風', '冷卻縮減 +8%', { cdr: 8 }), P(50, '連綿', '普攻最後一段傷害 +20%', { rt: 'j2_renmen' }), P(60, '一刀', '每 10 秒，下一個招式必定會心，傷害 +50%', { rt: 'j2_itto' }, 1),
      P(70, '破綻', '會心時 15% 讓敵人破防 2 秒（受到傷害 +15%）', { rt: 'j2_haten' }), P(80, '殘心', '擊殺時所有招式冷卻 −1 秒', { rt: 'j2_zanshin' }), P(90, '達人', '會心傷害 +15%', { critD: 15 }),
      P(100, '劍聖之境', '會心時追加一道藍白水刃斬擊（50%）', { rt: 'j2_mizu' }, 1)] },
    { id: 'shura', n: '修羅', fac: '闇', role: '狂攻・吸血', max: 100, req: ['samurai', 1, 2], per: { atkP: 0.3, ls: 0.03 }, perT: '攻擊 +0.3%、吸血 +0.03%', ab: [
      P(10, '怒氣', '生命每少 10%，傷害 +3%', { rt: 'j2_ikari' }), P(20, '嗜血', '擊殺時回 2% 生命', { rt: 'j2_shiketsu' }), P(30, '血祭', '招式消耗 3% 生命，傷害 +25%', { rt: 'j2_kessai' }, 1),
      P(40, '猛攻', '攻擊速度 +15%', { aspd: 15 }), P(50, '捨身', '防禦 −10%，攻擊 +12%', { defP: -10, atkP: 12 }), P(60, '死戰', '受到致命傷害時留 1 點生命（每場戰鬥 1 次）', { rt: 'j2_shisen' }, 1),
      P(70, '追擊', '對生命低於 30% 的敵人傷害 +20%', { rt: 'j2_tsuigeki' }), P(80, '狂血', '吸血 +3%', { ls: 3 }), P(90, '破軍', '對精英、頭目傷害 +15%', { rt: 'j2_hagun' }),
      P(100, '修羅暴走', '生命低於 30% 時暴走 10 秒：攻速 +30%、吸血加倍（冷卻 90 秒）', { rt: 'j2_bousou' }, 1)] },
    { id: 'amaterasu', n: '天照', fac: '光', role: '守護・支援', max: 100, req: ['samurai', 1, 2], per: { hpP: 0.5, regen: 0.002, allyDmg: 0.2 }, perT: '生命 +0.5%、每秒回復 +0.002%、夥伴傷害 +0.2%', ab: [
      P(10, '日輪', '受到的傷害 −10%', { dr: 10 }), P(20, '慈光', '夥伴受到的傷害 −10%', { rt: 'j2_jikou' }), P(30, '天岩戶', '生命低於 40% 時展開光盾，吸收最大生命 20%（冷卻 60 秒）', { rt: 'j2_iwato' }, 1),
      P(40, '晨曦', '藥水回復量 +30%', { rt: 'j2_shoko' }), P(50, '堅守', '受擊後 2 秒內受到的傷害 −15%', { rt: 'j2_kenshu' }), P(60, '御光', '每 15 秒自動淨化一次負面狀態', { rt: 'j2_mikou' }, 1),
      P(70, '照拂', '附近夥伴每秒回 1% 生命', { rt: 'j2_shoufu' }), P(80, '暖光', '使用藥水時，附近夥伴也回復一半的量', { rt: 'j2_danko' }), P(90, '長生', '生命 +15%', { hpP: 15 }),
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
  setTimeout(function hr() { const R0 = R(); if (!R0 || !R0.recalc) return G.WAIT(hr, 100); const rc0 = R0.recalc;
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
  (function hd() { if (!G.damageOni) return G.WAIT(hd, 50); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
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
      if (f.j2_kessai && H.hp > H.hpMax * 0.05) { H.hp -= Math.round(H.hpMax * 0.03); a.gm = (a.gm || 1) + 0.25; }
      if (f.j2_itto && G.t >= J.ittoCd) { a._itto = 1; a.gm = (a.gm || 1) + 0.5; J.ittoCd = G.t + 600; }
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
  (function hb() { const B = G.BOSS; if (!B || !B.start) return G.WAIT(hb, 80); const bs0 = B.start; B.start = function () { J.shisen = 0; J.omi = 0; return bs0.apply(this, arguments); }; })();
  (function hk() { if (!G.knockHero) return G.WAIT(hk, 80); const k0 = G.knockHero; G.knockHero = function () { if (F().j2_fudo) return; return k0.apply(this, arguments); }; })();
  (function hp() { const PY = G.PARTY; if (!PY || !PY.hurt) return G.WAIT(hp, 80); const h0 = PY.hurt; PY.hurt = function (Pp, atk) { if (F().j2_jikou) arguments[1] = atk * 0.9; return h0.apply(this, arguments); }; })();
  (function hs() { const SH = G.SHOP; if (!SH || !SH.quick) return G.WAIT(hs, 120); const q0 = SH.quick; SH.quick = function () { const h0 = H.hp, r = q0.apply(this, arguments); const gain = H.hp - h0; if (F().j2_shoko && gain > 0) H.hp = Math.min(H.hpMax, H.hp + Math.round(gain * 0.3));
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
  /* 兼修選單（蓋在職業頁上） */
  /* 外觀分頁：原本的清單頁，只留武士（原本外觀）＋里歐＋純外觀 */
  if (!M.TABS.includes('外觀')) { const i = M.TABS.indexOf('修練'); M.TABS.splice(i < 0 ? M.TABS.length : i + 1, 0, '外觀'); }
  if (M.GROUPS && M.GROUPS[0] && !M.GROUPS[0][1].some(s => s[1] === '外觀')) M.GROUPS[0][1].push(['外觀', '外觀']);
  G.JOB2 = { NJ, need, migrate, J };
}));
