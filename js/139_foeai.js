/* ==========================================================================
 * 神諭之地 — 139_foeai.js
 * 版本    : r3.896.0  (2027-01-03)　修練與天命重新規劃：基礎、進階、輔助、身法、天命各 10 項，舊點數退回，巔峰每級多 1 點技能點；進階頁也有圓圈；跳過鍵只在說話時出現；回到標題的確認畫面修正
 * 舊版    : r3.891.0  (2027-01-02)　擊飛倒地與擊退煙塵；新招改成聚氣、重招改成停頓，地上紅框拿掉；修妖怪排隊不出手
 * 舊版    : r3.890.0  (2027-01-02)　妖怪在空中用受擊動作並傾斜、連段最後一下把空中的妖怪往後打飛、奧丁大廳與天京新居民三位、地圖障礙物試玩（測試頁開關）
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.883.0  (2027-01-01)　名牌與地上的光都跟著自己的人或物件；大型物件不再比人小；人與物件不可穿越、同伴鬆散站位；新音效上線（受擊、倒下、出招、環境音）；名牌換人、音樂換場、追蹤箭、迎親隊與燈籠修正
 * 舊版    : r3.881.0  (2027-01-01)　圖集改用顯示卡直接讀的壓縮圖（記憶體約一半以下、手機不必解圖），修正換地圖後顯示卡記憶體沒放掉；縮小備份真的縮小畫時才做；弓、鎚追蹤；人物光；任務三波、妖怪依章節；人物不走進牆後、NPC 站位
 * 說明    : 一般敵人與菁英：等級、分配、招式、詞綴、出手順序、戰術、霸體
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           1270　131_foes
 *           1340　139_foeai
 *           1720　187_norm2
 *           2670　285_slots
 *           2800　300_anlock
 *           3190　353_elite_ai
 *           3300　364_foe_poise
 * ========================================================================== */

/* ■ 131_foes
 * 說明    : 平衡第 9 步：武器類型、傷害相剋、妖怪類型與屬性、精英詞綴、頭目分級與韌性條。
 *           ・武器：傷害類型（斬／突／打／射）＋破甲（防禦無視%）。打刀 0、野太刀 20、金棒 25、斧 15、薙刀 10、槍 15、鎖鎌 5、錫杖 0、和弓 0、鐵砲 40。
 *           ・妖怪 7 類（群聚／雜兵／突擊／重甲／遠程／術士靈體／巨體）：血、防、速度、擊退抗性不同；傷害類型相剋 ±25%（表 TY）。
 *             突擊類：距離 1.5～4 個身高時會衝刺（4 秒一次）。
 *           ・屬性：妖怪與頭目各有主屬性（火冰雷風聖冥或無）。元素勾玉的屬性傷害依相剋：火↔冰、雷↔風、聖↔冥 對立＝×1.5；同屬性＝×0.5（天命五行 10 級 ×0.9）。
 *           ・精英詞綴 9 種（迅捷／鐵壁／狂暴／護盾／分裂／吸血／詛咒／元素／召喚），數量依難度 0／0／1／2／3；天命破魔 10 級：詞綴效果 −30%。
 *             精英頭上顯示詞綴圖示（130_icons）。
 *           ・頭目 4 級：中頭目（mb_）、章節（血量總和 10→18 倍基準，第 1～12 章遞增）、副本（D_ 地圖）、隱藏（h_／t_）。
 *           ・韌性條（頭目血條下方金色細條）：命中扣韌性（打擊、鐵砲、野太刀較多；大招 ×1.5；剛勁每級 +3%）；歸零＝破韌倒地 2 秒＋破綻 2.5 秒，
 *             之後韌性上限 ×1.25；5 秒沒被打開始回復。破韌倒地不受控制縮短影響（122_bal e._ccRaw）。
 *           ・效能：類型／詞綴只在生成時決定一次；每格只處理有詞綴的精英（清單 AF）；韌性只在命中時計算。
 * 依賴    : 03_actors（spawnOni／oniStep／damageOni／hurtHero／DZ）、13_weapons（W.curId）、26_boss（start／enc）、73_diff（GDIFF）、
 *           122_bal（ccWrap e._ccRaw）、126_peak（PEAK.fl）、129_magatama（elK 呼叫端）、130_icons（ICO）。
 */
G.MOD(1270, '131_foes', (function () {
  'use strict';
  const H = G.H, SC = G.SC, HH = G.FN.hh, S = G.FN.depth, W = G.WPN, B = G.BOSS, rnd = G.FN.rnd, pick = G.FN.pick;
  const fate = id => (G.PEAK && G.PEAK.fl ? G.PEAK.fl(id) : 0), gi = G.FN.diff;
  /* ---------- 武器 ---------- */
  const WP = { katana: ['斬', 0], nodachi: ['斬', 20], kanabo: ['打', 25], ono: ['斬', 15], naginata: ['斬', 10], yari: ['突', 15], kusarigama: ['斬', 5], staff: ['打', 0], yumi: ['突', 0], teppo: ['射', 40] };
  /* r3.105.0：普攻每秒傷害校正（實測：打刀 90、野太刀 47、薙刀 76、槍 82、和弓 57、鐵砲 36；目標比例 100／108／96／99／95／108；校正後實測約 100／106／96／98／94／104） */
  const WF = {"nodachi": 1.215, "naginata": 1.087, "yari": 0.683, "yumi": 1.115, "teppo": 0.308, "katana": 1.017};
  /* r3.832.0：武技、奧義逐級校正（1～10 級） */
  const SKF = G.DATA['131_foes'].SKF;
  /* 校正後的單體實測倍率（攻擊力的幾倍，1～10 級；召喚鐵炮隊＝30 秒合計、大筒＝10 秒合計），技能頁顯示用。改了武技或 SKF 要一起重量 */
  const SKW = G.DATA['131_foes'].SKW;
  function calOf(a) { if (!a) return 1; if (a.kind === 'atk') return WF[wid()] || 1; if (!a.sk || a.chainK != null || (a.mvx && a.mvx.hd)) return 1;
    const T = SKF[a.sk.id]; return T ? T[Math.max(0, Math.min(9, (W.lv(a.sk.id) || 1) - 1))] : 1; }
  const BRK = { '打': 1.5, '射': 1.3, '斬': 1, '突': 1 }, wid = () => (W && W.curId ? W.curId() : 'katana'), wp = () => WP[wid()] || WP.katana;
  /* ---------- 妖怪類型 ---------- */
  /* [名, 血, 防, 速, 擊退倍率] */
  /* [名稱, 生命, 防禦, 移速, 擊退, 攻擊, 出手間隔, 前搖]　r3.450.0：加攻擊／間隔／前搖三欄，移速微調（群聚快碎、重甲巨體慢重） */
  const CLS = { swarm: ['群聚', 0.6, 0.5, 1.15, 1.3, 0.6, 0.7, 0.8], grunt: ['雜兵', 1, 1, 1, 1, 1, 1, 1], assault: ['突擊', 0.9, 0.9, 1.15, 1, 1.1, 0.85, 0.9], armor: ['重甲', 1.3, 2, 0.85, 0.5, 1.2, 1.3, 1.25],
    ranged: ['遠程', 0.8, 0.8, 1, 1.1, 1.1, 1, 1], spirit: ['術士靈體', 0.9, 0.6, 0.95, 0.9, 1.2, 1.1, 1.1], giant: ['巨體', 1.6, 1.4, 0.8, 0.15, 1.8, 1.5, 1.4] };
  /* 傷害類型相剋（+＝對該類多 25%，−＝少 25%） */
  const TY = { swarm: { '斬': 1.25, '突': 0.75 }, grunt: {}, assault: { '突': 1.25, '打': 0.75 }, armor: { '打': 1.25, '射': 1.25, '斬': 0.75 },
    ranged: { '突': 1.25, '射': 1.25 }, spirit: { '斬': 0.75, '打': 0.75, '射': 0.75 }, giant: { '突': 1.25, '射': 1.25, '斬': 0.75 } };
  const LST = G.DATA['131_foes'].LST;
  const ELS = G.DATA['131_foes'].ELS;
  const CL = {}, EL = {}; for (const c in LST) for (const t of LST[c].split(' ')) CL[t] = c;
  (function gd() { if (!G.ENEMY_IDX) return G.WAIT(gd, 300); for (const t in G.ENEMY_IDX) { const u = G.ENEMY_IDX[t]; if (u && u.gd && u.cls && !CL[t]) CL[t] = u.cls; } })();   /* r3.362.0：外傳北歐怪的類別 */ for (const k in ELS) for (const t of ELS[k].split(' ')) EL[t] = k;
  const BEL = { kama: 'wind', kappa: 'ice', kyubi: 'fire', raiju: 'thunder', oni: 'fire', orochi: 'dark', osakabe: 'dark', shuten: 'fire', tsuchigumo: 'dark', watatsumi: 'ice', izanami: 'dark', omagatsuhi: 'dark',
    ibaraki: 'fire', doma: 'dark', yoshitsune: 'wind', susanoo: 'thunder', seimei: 'holy', ezo: 'ice', gojo_benkei: '', takemikazuchi: 'thunder', owl: 'wind', yorimitsu: 'holy', enno: 'wind', katashiro: 'dark', chigaeshi: 'dark', komakin: 'holy', kinhannya: 'dark', akaorochi: 'fire' };
  const ELN = { fire: '火', ice: '冰', thunder: '雷', wind: '風', water: '水', holy: '聖', dark: '冥' }, OPP = { fire: 'ice', ice: 'fire', thunder: 'wind', wind: 'thunder', water: 'fire', holy: 'dark', dark: 'holy' };   /* r3.512.0：水屬性玉（剋火） */
  const aff = (k, el) => !el ? 1 : OPP[k] === el ? 1.5 : k === el ? (fate('gogyo') >= 10 ? 0.9 : 0.5) : 1;
  /* 元素勾玉：依身上各屬性勾玉顆數分配屬性傷害，再乘相剋（129 呼叫） */
  function elK(e, cnt) { let n = 0, s = 0; for (const k in ELN) { const c = (cnt && cnt[k]) || 0; n += c; s += c * aff(k, e && e.fel); } return n ? s / n : 1; }
  function initFoe(e) { if (!e || e._fc || e.bb || e.boss) return; const c = CLS[CL[e.type]] ? CL[e.type] : 'grunt', C = CLS[c]; e._fc = c; e.fel = EL[e.type] || '';
    if (C[1] !== 1) { e.hpMax = Math.max(1, Math.round(e.hpMax * C[1])); e.hp = Math.min(e.hpMax, Math.round(e.hp * C[1])); } e.def = (e.def || 0) * C[2]; e._csp = C[3]; e._kbk = C[4]; e.atk = Math.round((e.atk || 0) * C[5]); e._cit = C[6]; e._cwu = C[7];
    /* r3.477.0：個體差異——類型倍率附近隨機（平均不變）：生命 ±15%、攻擊 ±8%、移速 ±10%、出手間隔 ±12%、前搖 ±10%；精英範圍減半；生命高的體型略大（±5%） */
    const q = e.elite ? 0.5 : 1, v = a => 1 + (Math.random() * 2 - 1) * a * q, rh = v(0.15), ra = v(0.08), rs = v(0.10), ri = v(0.12), rw = v(0.10);
    e.hpMax = Math.max(1, Math.round(e.hpMax * rh)); e.hp = Math.min(e.hpMax, Math.round(e.hp * rh)); e.atk = Math.round((e.atk || 0) * ra); e._csp *= rs; e._cit *= ri; e._cwu *= rw; { const i = gi(); e._cwu *= [1.1, 1, 0.9, 0.8, 0.7][i] || 1; e._cit *= [1.2, 1, 0.85, 0.75, 0.65][i] || 1; }   /* r3.807.0：難度影響出手動作／間隔 */
    if (e.ratio) e.ratio *= 1 + (rh - 1) / 3; e._rv = [rh, ra, rs, ri, rw]; if (e.elite) e._rvh = 1; }
  /* r3.105.0：困難以上，自然出怪時提高遠程／突擊比例（只從本圖已載入的妖怪挑）：困難 10％、修羅 20％、無間 30％ */
  const MORE = [0, 0, 0.1, 0.2, 0.3];
  const sp0 = G.spawnOni; G.spawnOni = function (x, y, delay, lv, type) { if (!type && SC.def && Math.random() < (MORE[gi()] || 0)) { const L = (SC.def.foes || []).filter(t => (CL[t] === 'ranged' || CL[t] === 'assault') && G.enemyUnit(t)); if (L.length) arguments[4] = pick(L); }
    const e = sp0.apply(this, arguments); try { if (e && !e.train && !e.kz) initFoe(e); } catch (x) { console.warn('foe', x); } return e; };
  if (G.GDIFF && G.GDIFF.spOf) { const so0 = G.GDIFF.spOf; G.GDIFF.spOf = e => so0(e) * ((e && e._csp) || 1) * (e && e._dash > G.t ? 2.2 : 1); }
  /* ---------- 精英詞綴 ---------- */
  const AFX = { swift: '迅捷', iron: '鐵壁', berserk: '狂暴', shield: '護盾', split: '分裂', leech: '吸血', curse: '詛咒', element: '元素', summon: '召喚', blink: '瞬影', combo: '連擊', command: '統率', thorns: '荊棘', undying: '不屈', scorch: '焦土' }, AK = Object.keys(AFX);   /* r3.807.0：+6 種（瞬影／連擊／統率／荊棘／不屈／焦土） */
  const AIC = { blink: 'swift', combo: 'berserk', command: 'summon', thorns: 'curse', undying: 'leech', scorch: 'element' }, aic = k => 'ico_elite_' + (AIC[k] || k);   /* 新詞綴借現有圖示 */
  const NAF = [0, 1, 2, 2, 3],   /* r3.807.0：普通 1、困難 2（原 0／1） */ AF = [], FXE = { fire: 'fxp_ember_leaf', ice: 'fxp_ice_shard', thunder: 'fxp_rock_chip', wind: 'fxp_feather_jade', holy: 'fxp_talisman', dark: 'fxp_petal_spider' };
  const fk = () => (fate('hama') >= 10 ? 0.7 : 1);
  function initAff(e, extra) { e._afi = 1; if (e._summ || e.bb || e.boss || e.kz) return; const n = Math.min(4, (NAF[gi()] || 0) + (extra || 0)); if (!n) return; /* r3.108.0：extra＝額外詞綴（封印精英） */ const L = AK.slice(), a = [];
    for (let i = 0; i < n && L.length; i++) a.push(L.splice(Math.floor(Math.random() * L.length), 1)[0]); e._af = a; const k = fk();
    if (a.includes('swift')) e._csp = (e._csp || 1) * (1 + 0.35 * k);
    if (a.includes('iron')) { e._dr = 0.25 * k; e._kbk = (e._kbk || 1) * 0.2; }
    if (a.includes('element') && !e.fel) e.fel = pick(Object.keys(ELN));
    e._nx = G.t + 240; e._shT = G.t + 60; AF.push(e); }   // 護盾等難度血量套完（1 秒後）再產生
  const has = (e, k) => e._af && e._af.includes(k);
  function near(e, r) { return Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < HH() * S(e.y) * r; }
  function affStep(e) { const k = fk(), t = G.t;
    if (has(e, 'berserk') && !e._bz && e.hp < e.hpMax * 0.5) { e._bz = 1; e.atk = Math.round(e.atk * (1 + 0.4 * k)); e._csp = (e._csp || 1) * (1 + 0.2 * k); pop(e, '狂暴', '#ff6a50'); }
    if (has(e, 'shield') && !(e._sh > 0) && t >= (e._shT || 0)) { e._sh = e._shM = Math.round(e.hpMax * 0.15 * k); e._shT = 1e12; e._shA = G.t; pop(e, '護盾', '#9fd8ff'); }   // r3.104.1：破盾後才開始算 10 秒
    if (has(e, 'leech') && e.hp < e.hpMax && t % 60 === 0) e.hp = Math.min(e.hpMax, e.hp + e.hpMax * 0.006 * k);
    if (has(e, 'combo')) { if (e._pst === 'atk' && e.st !== 'atk' && e.st !== 'dead') { if (!e._cmb) { e._cmb = 1; e.cd = 6; } else e._cmb = 0; } e._pst = e.st; }   /* 連擊：每次出手後馬上再補一下 */
    if (has(e, 'thorns')) { if (!e._thN) e._thN = t + 300; if (t >= e._thN && !(e._thA > t)) { e._thA = t + 30 + 120; e._thN = t + 480; e._thS = t + 30; pop(e, '荊棘', '#ff8a9a'); e.flash = 10; }
      if (e._thA > t && t >= (e._thS || 0) && t % 12 === 0 && G.ICO) G.ICO.burst({ x: e.x, y: e.y }, 'fxp_petal_spider', 2, { z: 0.4 }); }   /* 荊棘：預兆 0.5 秒後反傷 2 秒 */
    if (has(e, 'scorch')) { const P = e._scP = (e._scP || []).filter(q => t < q.e); if (e.st === 'walk' && t % 30 === 0 && P.length < 6) P.push({ x: e.x, y: e.y, e: t + 180 });
      for (const q of P) { if (t % 15 === 0 && G.ICO) G.ICO.burst({ x: q.x, y: q.y }, 'fxp_ember_leaf', 1, { z: 0.1 }); if (t % 30 === 0 && Math.hypot(H.x - q.x, (H.y - q.y) * 1.6) < HH() * S(q.y) * 0.45) G.hurtHero(e.atk * 0.25 * k, q.x); } }   /* 焦土：走過留火 3 秒 */
    if (has(e, 'command') && t % 60 === 0) { const r = HH() * S(e.y) * 4; for (const o of G.E) if (o !== e && !o.elite && !o.bb && !o.boss && !o.ally && o.st !== 'dead' && Math.hypot(o.x - e.x, o.y - e.y) < r) o._cmdT = t + 70; if (t % 120 === 0 && G.ICO) G.ICO.burst({ x: e.x, y: e.y }, 'fxp_talisman', 4, { z: 0.6 }); }
    if (has(e, 'blink') && (e._blT || 0) <= t && e.st !== 'atk' && !(e.stun > 0) && near(e, 6) && !near(e, 1.5)) { const k2 = HH() * S(H.y), bx = H.x - (H.face || 1) * k2 * 0.8;   /* 瞬影：閃到主角背後 */
      if (SC.walkable(bx, H.y)) { e._blT = t + Math.round(360 / k); if (G.ICO) G.ICO.burst({ x: e.x, y: e.y }, 'fxp_petal_spider', 6, { z: 0.5 }); e.x = bx; e.y = H.y; e.face = H.face || 1; e.cd = 0; e.flash = 10; pop(e, '瞬影', '#c8a0ff'); } }
    if (t < e._nx) return; e._nx = t + 60;
    if (has(e, 'element') && (e._elT || 0) <= t && near(e, 2.2)) { e._elT = t + 420; G.hurtHero(e.atk * 0.9 * k, e.x); if (G.ICO) G.ICO.burst({ x: e.x, y: e.y }, FXE[e.fel] || 'fxp_rock_chip', 6, { z: 0.3 }); pop(e, ELN[e.fel] + '爆', '#ffd08a'); }
    if (has(e, 'summon') && (e._smT || 0) <= t) { e._smT = t + 720; const mine = G.E.filter(o => o._own === e && o.st !== 'dead' && o.hp > 0).length, n = Math.min(Math.round(2 * k), 4 - mine);
      const L = (SC.def.foes || []).filter(q => (CL[q] === 'swarm' || CL[q] === 'grunt') && G.enemyUnit(q)); const ty = L.length ? pick(L) : e.type;
      for (let i = 0; i < n; i++) { const x = e.x + rnd(-1, 1) * HH(), y = e.y + rnd(-0.4, 0.4) * HH(), p = SC.walkable(x, y) ? [x, y] : [e.x, e.y]; const o = G.spawnOni(p[0], p[1], 10, Math.max(1, (e.lv || 1) - 1), ty); if (o) { o._summ = 1; o._own = e; } }
      if (n > 0) pop(e, '召喚', '#d0a0ff'); } }
  const pop = (e, v, col) => G.NUMS.push({ x: e.x, y: e.y - HH() * S(e.y) * (e.ratio || 1) - 18, v, t: 0, col });
  /* 突擊類衝刺 */
  function dash(e) { if (e._fc !== 'assault' || e.st === 'atk' || (e._dashT || 0) > G.t) return; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) / (HH() * S(e.y));
    if (d > 1.5 && d < 4) { e._dash = G.t + 30; e._dashT = G.t + 240; } }
  /* r3.885.0：血剩一半就急了（每一種敵人、每個難度；頭目在 26_boss）：身上冒紅光、馬上反擊一次，之後出手間隔 ×0.35、招式冷卻 ×0.5（cd2、205 的技能和加招）、起手快兩成、走快兩成五。
   * 一隻打不了幾下就倒，所以門檻放在一半，而且一到就先出手，不然看不到 */
  function hurry(e) { e._hu = 1; e._cit = (e._cit || 1) * 0.35; e._cwu = (e._cwu || 1) * 0.8; e._csp = (e._csp || 1) * 1.25; e.cd = Math.min(e.cd || 0, 3); const t = G.t; for (const k of ['_m1', '_m2', '_m3', '_fireT']) if (e[k] > t + 14) e[k] = t + 14 + Math.random() * 20; if (e._ys > t + 30) e._ys = t + 30; if (e._xT > t + 60) e._xT = t + 60; if (e._wt > t) e._wt = 0;
    e.flash = 10; if (G.KF && G.KF.use && onScr(e)) try { G.KF.use('ember', () => { G.KF.glint(e.x, e.y, 1.1 * Math.min(1.8, e.ratio || 1), 0.6, 16); }); } catch (x) {} }
  /* 一般妖怪放大的頭目：兩段狂暴（跟 26_boss 同樣的血量），狂暴時先震開一大圈 */
  function mbRage(e) { const q = e.hp / e.hpMax, lo = q <= 0.3 ? 2 : q <= 0.7 ? 1 : 0; if (e.stun > 0 && e.stun < 1e8 && !(e._brkT > G.t) && !(e._pbT > G.t)) e.stun = 0; if (lo <= (e._lo || 0)) return; const o9 = e._lo || 0; e._lo = lo;
    const c = [1, 0.6, 0.38], w = [1, 0.9, 0.82], v = [1, 1.2, 1.4]; e._cit = (e._cit || 1) * c[lo] / c[o9]; e._cwu = (e._cwu || 1) * w[lo] / w[o9]; e._csp = (e._csp || 1) * v[lo] / v[o9]; e.cd = 0; for (const k of ['_m1', '_m2', '_m3', '_ys', '_xT', '_fireT']) if (e[k] > G.t + 30) e[k] = G.t + 30 + Math.random() * 30;
    SC.shake = Math.max(SC.shake || 0, lo === 2 ? 10 : 6); e.flash = 12; const B = G.BOSS; if (B && B.roarFx) try { B.roarFx(e, null, e.face); } catch (x) {} if (lo === 2) { e.atk = Math.round(e.atk * 1.2); e._rq = 1; G.UI.banner((e.name || '頭目') + '　狂暴', ''); } }
  const os0 = G.oniStep; G.oniStep = function (e) { if (e && e.boss && e.hp > 0 && e.st !== 'dead' && !(e.delay > 0) && G.MBOSS && G.MBOSS(e)) mbRage(e); if (e && !e._hu && e.hp < e.hpMax * 0.5 && e.hp > 0 && e._fc && !e.bb && !e.boss && !e.ally && !e.kz && !e.train && !(e.delay > 0) && e.st !== 'dead' && !(G.TK && G.TK.LIVE && G.TK.LIVE.on)) hurry(e); if (e && e._cmdT > G.t && e.cd > 0) e.cd -= 0.2;   /* r3.807.0：統率範圍內出手間隔 −20%（多扣 0.2 格） */ if (e && !e.bb && !e.boss) { if (!e._fc && !e.kz && !e.train) initFoe(e); if (e.elite && e._rv && !e._rvh) { e._rvh = 1; const R = e._rv, h = x => (1 + (x - 1) / 2) / x; e.hpMax = Math.max(1, Math.round(e.hpMax * h(R[0]))); e.hp = Math.min(e.hpMax, Math.round(e.hp * h(R[0]))); e.atk = Math.round(e.atk * h(R[1])); e._csp *= h(R[2]); e._cit *= h(R[3]); e._cwu *= h(R[4]); }   /* r3.477.0：精英（出生後才標記）個體差異減半 */ if (e.elite && !e._afi) initAff(e); if (e._fc === 'assault' && G.t % 15 === 0) dash(e);
      if (e._fc === 'ranged' && !e.kz && ranged(e)) return; }
    const hp0 = H.hp, r = os0.apply(this, arguments); if (e && H.hp < hp0 && (e._af || G.t < curseT)) heroHit(e, hp0 - H.hp, true); return r; };
  /* ---------- r3.105.0：遠程妖怪——保持距離、射箭（6 個身高內接手，太近會後退） ---------- */
  const TK = 1000 / 60;
  const onScr = e => { if (!SC.toScreen) return true; const p = SC.toScreen(e.x, e.y); return p.x > 10 && p.x < G.LW - 10 && p.y > 10 && p.y < G.LH - 4; };   /* r3.719.0：畫面外只走近、不開火 */
  G.FOES_ONSCR = onScr;
  function ranged(e) { if (e.st === 'dead' || e.st === 'hurt' || e.delay > 0 || e.stun > 0 || H.hp <= 0) return false; const T = e.cmp && G.PARTY ? G.PARTY.targetOf(e) : H;   /* 攻寨：射最近的人（士兵、夥伴、主角） */ if (T === H && e.st !== 'atk' && G.QLURE && G.PARTY && G.QLURE(e) && G.PARTY.targetOf(e) !== H) return false;   /* r3.812.0：目標是終章盟友／任務保護對象 → 交回一般行動（走過去打），不再朝主角放箭 */ const s = S(e.y), k = HH() * s, dx = T.x - e.x, dy = T.y - e.y, d = Math.hypot(dx, dy * 1.6) / k;
    if (d > 4.5 * (e._rgk || 1) && e.st !== 'atk') return false;   /* r3.719.0：射程 6 → 4.5 身高（手機畫面寬約 6 身高，原本畫面外就開火） */
    e.t++; if (e.flash > 0) e.flash--; G.KBX(e); if (G.enemyDebStep) G.enemyDebStep(e);
    if (e.st === 'atk') { if (e.t * TK >= e.atkMs) { e.st = 'walk'; e.t = 0; } return true; }
    if (Math.abs(dx) > 4) e.face = Math.sign(dx); const sp = (e._csp || 1) /* r3.295.0 緩速改由 197_slow 整體放慢 */;
    if (d < 2.4 * (e._rgk || 1)) { const nx = e.x - Math.sign(dx || 1) * 1.0 * sp; if (SC.walkable(nx, e.y)) e.x = nx; } else if (Math.abs(dy) > 10) { const ny = e.y + Math.sign(dy) * 0.5 * sp; if (SC.walkable(e.x, ny)) e.y = ny; }
    if (G.t >= (e._fireT || 0) && d > 1.2 * (e._rgk || 1) && (T !== H || onScr(e)) && (!G.SLOT || G.SLOT.ok(e, T, true))) { e._fireT = G.t + (100 + Math.random() * 60) * (e._hu ? 0.55 : 1);   /* r3.564：遠程間隔 150～240 → 100～160 格 */ e.st = 'atk'; e.t = 0; e.atkHit = true; e.atkMs = 900; e.atkMs = 1200; const tx = T.x, ty = T.y, sq = G.shotXY && G.shotXY(e.type, e.x, e.y, e.face, e.ratio); G.STORY.later(sq ? Math.round(sq[3] * e.atkMs / TK) : 38, () => {   /* r3.214.0：遠程單發從舉弓到放箭 0.43 → 0.63 秒 */ if (e.st !== 'dead' && e.hp > 0) shoot(e, tx, ty, T); }); }
    return true; }
  function shoot(e, tx, ty, T) { const VX = G.VX; if (!VX || !VX.custom) return; let s = S(e.y), k = HH() * s, gun = /gun/.test(e.type), z = 0.55 * k, ang = Math.atan2(ty - e.y, tx - e.x), sp = (gun ? 9 : 6) * Math.max(0.6, s), atk = e.atk * (gun ? 1 : 0.8);
    let x = e.x + e.face * 0.3 * k, y = e.y, dist = 0; const sq = G.shotXY && G.shotXY(e.type, e.x, e.y, e.face, e.ratio); if (sq) { x = sq[0]; z = sq[2]; } if (G.SFX) { e._sfA = G.t; G.SFX.play(gun ? 'e05' : 'e01', { cl: 'foeShot', x, y: e.y, p: e.kz || e._rg ? undefined : 1 }); }   /* r3.298.1：從放箭點／槍口射出 */
    const P = { x, y, z, dead: 0, gun }; const EP = G.EPROJ = (G.EPROJ || []).filter(p => !p.dead); EP.push(P);   /* r3.719.0：敵方飛行道具登記（疾駆打散用）；P.dead＝1 就消失 */
    const va = Math.atan2(Math.sin(ang) * 0.6, Math.cos(ang));   /* r3.252.0：畫的角度＝實際飛行方向（上下位移有壓 0.6，原本用沒壓的角度，看起來斜得怪） */
    VX.custom((q, c) => { if (!gun && G.AFX) { const lf = Math.cos(va) < 0; const ag = lf ? Math.PI - va : va; G.AFX.fr('b_mb_ise', 'ise_yoshimori_arrow_trail', 1 + Math.floor(G.t / 4) % 2, x - Math.cos(va) * k * 0.42, y - z - Math.sin(va) * k * 0.42, { size: k * 0.85, by: 'w', ang: ag, flip: lf, a: 0.75 });   /* r3.200.0：箭後面拖一道手繪的光痕、箭放大，飛行中看得清楚 */ if (G.AFX.fr('fx_common', 'projectile_arrow_a', Math.floor(G.t / 4) % 4, x, y - z, { size: k * 0.5, by: 'w', ang: ag, flip: lf })) return; }   /* r3.252.0：箭長約半個身高（原本 1.2 個身高太大） */   /* r3.199.0：遠程敵人的箭＝手繪箭矢 */ c.save(); c.translate(x, y - z); c.rotate(va); if (VX.arrow2) VX.arrow2(c, k * (gun ? 0.3 : 0.5), '', false); c.restore(); }, 200, 'o',
      { step: q => { if (P.dead) { q.t = q.life; return; } x += Math.cos(ang) * sp; y += Math.sin(ang) * sp * 0.6; dist += sp; P.x = x; P.y = y; P.z = z; if (q.t + 1 >= q.life || (G.OBST && G.OBST.shot(x, y, z))) { P.dead = 1; if (q.t + 1 < q.life) { q.t = q.life; return; } } if (Math.abs(H.x - x) < 0.25 * k && Math.abs(H.y - y) < 18) { const hp0 = H.hp; G.PRJ = 1; G.RE9 = [e, { kd: '箭' }]; try { G.hurtHero(atk, e.x); } finally { G.PRJ = 0; G.RE9 = null; } if (e._af && H.hp < hp0) heroHit(e, hp0 - H.hp, true); q.t = q.life; P.dead = 1; } else if (T && T !== H && T.hp > 0 && Math.abs(T.x - x) < 0.28 * k && Math.abs(T.y - y) < 20) { G.PARTY.hurt(T, atk, e.x, e); q.t = q.life; P.dead = 1; } else if (dist > 9 * k) { q.t = q.life; P.dead = 1; } } }); }
  /* 每格：只跑有詞綴的精英 */
  (function hk() { if (!G.heroStep) return G.WAIT(hk, 50); const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments);
      for (let i = AF.length - 1; i >= 0; i--) { const e = AF[i]; if (e.st === 'dead' || !(e.hp > 0) || !G.E.includes(e)) { AF.splice(i, 1); continue; } try { affStep(e); } catch (x) { AF.splice(i, 1); } } return r; }; })();
  /* 分裂 */
  const R = G.RPG; const k0 = R.onKill; R.onKill = function (e) { const r = k0.apply(this, arguments); try { if (e && has(e, 'split') && !e._sp2) { e._sp2 = 1; for (let i = 0; i < 2; i++) { const o = G.spawnOni(e.x + (i ? 1 : -1) * HH() * 0.5, e.y, 6, e.lv || 1, e.type);
        if (o) { o._summ = 1; o.hpMax = o.hp = Math.max(1, Math.round(o.hpMax * 0.35 * fk())); o.ratio = (o.ratio || 1) * 0.8; } } pop(e, '分裂', '#ffd08a'); } } catch (x) {} return r; };
  /* 吸血／詛咒：受擊時找最近、正在出手的詞綴精英 */
  /* 吸血／詛咒：一般妖怪的近戰直接扣血（不經 hurtHero），所以在 oniStep 量血量差；頭目／其他經 hurtHero 的找最近、正在出手的詞綴精英 */
  let curseT = 0;
  function heroHit(src, dealt, direct) { if (!(dealt > 0)) return;
    if (direct && G.t < curseT && (!G.HDEB || G.HDEB.left('curse') > 0)) H.hp = Math.max(1, H.hp - Math.round(dealt * 0.15 * fk()));
    if (has(src, 'leech')) src.hp = Math.min(src.hpMax, src.hp + Math.max(dealt, src.hpMax * 0.02) * fk());
    if (has(src, 'curse')) { if (G.t >= curseT) G.UI.toast('受到詛咒：5 秒內受到的傷害提高'); curseT = G.t + 300; G.HDEB && G.HDEB.set('curse', 300); } }
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { let src = null, bd = 1e9;
    if (AF.length) for (const e of AF) { if (e.st !== 'atk') continue; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.6); if (d < bd && d < HH() * S(e.y) * 2.6) { bd = d; src = e; } }
    if (G.t < curseT) atk *= 1 + 0.15 * fk(); const hp0 = H.hp, r = hh0.call(this, atk, srcX), dealt = Math.max(0, hp0 - H.hp);
    if (src && dealt > 0 && src._fc !== 'ranged') heroHit(src, dealt, false); return r; };
  /* ---------- 頭目分級、韌性 ---------- */
  const TIER = ['中頭目', '章節頭目', '副本頭目', '隱藏頭目'];
  const bid = id => String(id || '').replace(/^(h_|t_|mb_)/, '');
  function tierOf(id, D) { if (/^mb_/.test(id)) return 0; if (/^(h_|t_)/.test(id)) return 3; if (D && D.map && /^D_/.test(D.map[0] || '')) return 2; return 1; }
  function chOf(id, D) { if (id === 'kama') return 1; if (id === 'gojo_benkei') return 7; const m = D && D.map && /R(\d\d)/.exec(D.map[0] || ''); return m ? Math.max(1, Math.min(12, +m[1])) : 0; }
  if (B && B.start) { const bs0 = B.start; B.start = function (id, o) { const enc = bs0.apply(this, arguments); try { if (!enc || !enc.units) return enc; const D = enc.D || {}, t = tierOf(id, D), c = chOf(id, D), n = enc.units.length;
        enc.tier = t; enc.ch = c; enc.fel = BEL[bid(id)] !== undefined ? BEL[bid(id)] : '';
        if (t === 1 && c && D.hpK) { const f = Math.max(0.75, Math.min(1.5, (10 + (c - 1) * 8 / 11) / (n * D.hpK))); for (const e of enc.units) { e.hpMax = Math.round(e.hpMax * f); e.hp = Math.round(e.hp * f); } }
        const tg = [80, 100 + 10 * c, 200, 260][t]; for (const e of enc.units) { e.fel = enc.fel; e._tgm = Math.round(tg / Math.sqrt(n)); e._tg = e._tgm; e._tgHit = 0; } } catch (x) { console.warn('boss tier', x); } return enc; }; }
  function tough(e, mult, big, pa) { if (!(e._tgm > 0) || e.st === 'dead' || G.t < (e._brkT || 0)) return; const d = 6 * Math.min(4, Math.max(0.3, mult || 1)) * (pa ? 0.5 : (BRK[wp()[0]] || 1) * (wid() === 'nodachi' ? 1.3 : 1)) * (big ? 1.5 : 1) * (!pa && G.GROW && G.GROW.tgK ? G.GROW.tgK() : 1);
    e._tg -= d; e._tgHit = G.t; if (e._tg > 0) return; e._tgm = Math.round(e._tgm * 1.25); e._tg = e._tgm; e._brkT = G.t + 240; e._ccRaw = 1; const oT = [240, 210, 180, 150, 120][Math.max(0, Math.min(4, G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1))]; e.open = Math.max(e.open || 0, oT); e._openEnd = G.t + oT;   /* r3.803.0：破韌不再讓頭目硬直（霸體），只留破綻；破綻秒數依難度 4／3.5／3／2.5／2 秒，照時間結束 */
    /* r3.636.0：破韌倒地 → 破防：硬直 0.5 秒；4 秒內防禦 −50%、受到傷害 +30%（r3.636.1：原本歸零太強）（頭目沒有倒地動作，原本的「倒地」名不副實） */
    e.db = e.db || {}; e.db.def = Math.max(e.db.def || 0, 50); e.db.defT = Math.max(e.db.defT || 0, 240); e.db.vuln = Math.max(e.db.vuln || 0, 30); e.db.vulnT = Math.max(e.db.vulnT || 0, 240); e._pfT = G.t + 240;
    G.UI.banner('破防！', (e.name || '頭目') + ' 防禦崩潰 4 秒'); SC.shake = Math.max(SC.shake || 0, 8); if (G.STFX2 && G.STFX2.armorPop && G.STFX_V2) G.STFX2.armorPop(e, true); else if (G.ICO) G.ICO.burst({ x: e.x, y: e.y }, 'fxp_rock_chip', 8, { z: 0.2, k: 1.3 }); }
  /* 韌性回復：5 秒沒被打，每秒回 4% */
  (function hk2() { if (!G.heroStep) return G.WAIT(hk2, 50); const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments);
      if (G.t % 30 === 0 && B && B.enc && !B.enc.done) for (const e of B.enc.units) if (e._tgm > 0 && e._tg < e._tgm && G.t - (e._tgHit || 0) > 300) e._tg = Math.min(e._tgm, e._tg + e._tgm * 0.02); return r; }; })();
  /* ---------- 傷害：相剋、破甲、鐵壁、護盾、韌性、擊退抗性 ---------- */
  const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (e && e._cmdT > G.t && !e.elite) mult *= 0.85;   /* r3.807.0：統率範圍內受傷 −15% */
    if (e && e._af && e.st !== 'dead' && (has(e, 'undying') && !e._und || (has(e, 'thorns') && e._thA > G.t && G.t >= (e._thS || 0)))) { const BUF = e.hpMax * 1000, h0 = e.hp; e.hp += BUF; let r;   /* 不屈／荊棘：先墊血量算出實際傷害 */
      try { r = dmIn.call(this, e, mult, big, fc, opt); } finally { const dealt = Math.max(0, h0 + BUF - e.hp); e.hp = h0 - dealt;
        if (e.st === 'dead' && e.hp > 0) e.st = 'walk';
        if (has(e, 'thorns') && e._thA > G.t && G.t >= (e._thS || 0) && dealt > 0 && !(opt && (opt.party || opt.mg))) G.hurtHero(dealt * 0.3 * fk(), e.x);
        if (e.hp <= 0 && has(e, 'undying') && !e._und) { e._und = 1; e.hp = Math.round(e.hpMax * 0.3); e.st = 'walk'; e.t = 0; e.flash = 14; pop(e, '不屈', '#ffe08a'); if (G.ICO) G.ICO.burst({ x: e.x, y: e.y }, 'fxp_talisman', 8, { z: 0.6 }); }
        else if (e.hp <= 0 && e.st !== 'dead') { e.hp = 0; e.st = 'dead'; e.t = 0; G.RPG.onKill(e); G.STORY.onKill(e); } }
      return r; }
    return dmIn.call(this, e, mult, big, fc, opt); };
  function dmIn(e, mult, big, fc, opt) { if (!e || e.st === 'dead' || (opt && (opt.party || opt.mg)) || G._bleedTick) { const r = dm0.apply(this, arguments); if (e && opt && opt.party && (e.bb || e.boss)) tough(e, mult, big, 1); return r; }
    /* r3.105.0：普攻乘 WF 每秒傷害校正；r3.832.0：武技、奧義乘 SKF 逐級校正。只乘「招式本身的命中」，觸發特效、召喚物不乘 */
    const [ty, pen] = wp(); const ck = G.HITN ? calOf(G.HITA) : 1; if (G.HITN) G._calk = ck; G.HITN = 0; let m = mult * ck; const c = e._fc || (e.bb || e.boss ? (e.size >= 1.4 ? 'giant' : '') : ''); const tm = (c && TY[c] && TY[c][ty]) || 1; m *= tm; if (e._dr) m *= 1 - e._dr;
    if (pen) opt = Object.assign({}, opt || {}, { ign: Math.max((opt && opt.ign) || 0, Math.min(60, ((opt && opt.ign) || 0) + pen)) });   /* 招式本身就無視護甲（瓶割 100%）時不能反而被壓回 60 */
    /* r3.104.1：護盾先吃傷害（暫時把護盾加到血量上再算，致命一擊也會先被盾擋） */
    const sh = e._sh > 0 ? e._sh : 0, hp0 = e.hp; if (sh) e.hp += sh; const r = dm0.call(this, e, m, big, fc, opt);
    if (sh) { e._shHit = { t: G.t, side: Math.sign(H.x - e.x) || 1 }; if (e.hp > hp0) { e._sh = e.hp - hp0; e.hp = hp0; } else shBreak(e); }
    if (e._kbk !== undefined && e.kb) e.kb *= e._kbk;
    if (e.bb || e.boss) tough(e, mult, big);
    return r; };
  /* 破盾：恢復原本氣焰顏色、碎冰片＋格擋素材、10 秒後再生 */
  /* 護罩尺寸：包住整個身體 */
  const dim = e => { const h = HH() * (e.ratio || 1) * S(e.y) * 1.05; return [h * 0.5, h * 0.62, e.y - (e.lift || 0) - h * 0.5]; };
  function shBreak(e) { e._sh = 0; e._shT = G.t + 600; pop(e, '破盾', '#9fd8ff'); const [rx, ry, cy] = dim(e); if (G.SHFX) G.SHFX.shatter(e.x, cy, rx, ry, '120,190,255'); SC.shake = Math.max(SC.shake || 0, 3); }
  /* 精英護罩（132_shieldfx）：畫在身體上面 */
  const dO = G.drawOni; G.drawOni = function (e) { const r = dO.apply(this, arguments); if (e && e._sh > 0 && e.st !== 'dead' && G.SHFX) { const [rx, ry, cy] = dim(e), a = Math.min(1, (G.t - (e._shA || 0)) / 14), h = e._shHit;
      G.SHFX.dome(G.ctx, e.x, cy, rx, ry, '110,185,255', '200,235,255', G.t + (e._pid || 0) * 37, a, h ? { age: G.t - h.t, side: h.side } : null); } return r; };
  /* ---------- 繪製：精英詞綴（下方血條上面）；頭目韌性條 ---------- */
  const ui0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ui0(); const enc = B && B.enc; if (!enc || enc.done || G.mode !== 'play' || !enc.units) return; const c = G.ctx;
    const BC = G.UI.BCARD; if (!BC) return; const n = enc.units.length, one = BC.n === 1 && n === 1;   /* r3.762.0：跟著頭目卡：韌性條在各自血條正下方、屬性圖示在名字左邊 */
    enc.units.forEach((e, i) => { if (!(e._tgm > 0) || e.st === 'dead') return; const sx = one ? BC.x + 10 : BC.sx(i), sw = one ? BC.w - 20 : BC.sw, y = BC.barY + BC.barH + 1; c.fillStyle = 'rgba(255,240,208,.14)'; c.fillRect(sx + 3, y + 1, sw - 6, 2); c.fillStyle = G.t < (e._brkT || 0) ? '#FFF0D0' : '#E8BB60'; c.fillRect(sx + 3, y + 1, (sw - 6) * Math.max(0, e._tg) / e._tgm, 2); });
    if (enc.fel && G.ICO) G.ICO.drawC('ico_el_' + enc.fel, BC.icon[0], BC.icon[1], 15); };   /* r3.296.0：不顯示頭目分級文字，只留屬性圖示 */
  G.FOES = { skw: (id, lv) => (SKW[id] ? SKW[id][Math.max(0, Math.min(9, (lv || 1) - 1))] : null), aic, WP, CLS, TY, CL, EL, AFX, AF, TIER, ELN, aff, elK, beats: (a, b) => OPP[a] === b, initFoe, initAff, tierOf, classOf: t => CL[t] || 'grunt' };
}));

/* ■ 139_foeai
 * 說明    : 敵人等級與招式（企劃：每類至少 2 招，預警沿用頭目素材）。
 *           1. 等級：困難以上 敵人 Lv＝地圖等級＋主角等級＋難度加成（困難 +5／修羅 +15／無間 +30），頭目同。輕鬆／普通維持地圖等級。
 *              呼叫端已帶高等級（≥ 主角＋加成，例如召喚、分裂）就不再加，避免一代一代往上疊。
 *           2. 第 1 章：W_R01_03／04／07 改 Lv3／5／7，鎌鼬頭目 Lv9；敵人清單加入赤鬼、木靈、狒狒（突擊）、山姥（術士）。
 *              各章補齊：第 2 章加山賊弓手、短刀山賊改突擊；第 5 章轆轤首改術士；第 6 章加犬神；第 7 章加影弓；
 *              第 8 章野武士改突擊；第 9 章蜘蛛兵改突擊；第 10 章磯女改術士；第 11 章醜女改突擊；出雲副本加犬神。
 *           3. 預警：一般近戰原本的紅色外框橢圓改成頭目同款（x2_boss 的 fx_warn_target／circle／line＋由內往外填色）。
 *              顏色：物理紅、法術紫、重擊橘；精英預警時間 ×0.8、第 2 招冷卻 ×0.5。
 *           4. 招式（r3.111：群聚／雜兵／突擊／遠程／術士；重甲／巨體 r3.112）
 *              群聚　撲咬（原近戰）｜圍攻：附近同伴一起撲向主角腳下（小圈 0.5 秒）
 *              雜兵　砍擊（原近戰）｜踏步斬：往前短直線（0.6 秒）
 *              突擊　衝刺：直線約 4 個身高（0.6 秒）｜迴身斬：衝過頭折返再衝一次（0.4 秒，精英必接）
 *              遠程　單發：細直線預警（0.4 秒）＋箭｜拋射：主角周圍 3 個小圈（1.0 秒）
 *              術士　法球：紫色細直線（0.8 秒）後慢速追蹤（精英 3 顆）｜地爆：主角腳下紫色中圈（0.9 秒）
 *              術士會保持 2.8～5.5 個身高的距離（不瞬移），貼身時才用原本近戰。
 *           5. 妖怪村入口：完成「鎌鼬的巡山」、聽到搬村消息（flags.yv_c1_b_patrol）後才出現在兩岸城。
 *           ・效能：招式只在出手時建立物件；預警／法球各自一份清單，換圖清空。
 * 依賴    : 03_actors（spawnOni／oniStep／hurtHero／drawOni）、131_foes（FOES.CL／_fc）、26_boss（BOSS.tinted、start）、73_diff（GDIFF.i）、86_fx2（VX.x2）、52_hub。
 */
G.MOD(1340, '139_foeai', (function () {
  'use strict';
  let H = G.H; const SC = G.SC, HH = G.FN.hh, S = G.FN.depth, rnd = G.FN.rnd, F = G.FN.flags, TK = 1000 / 60;
  const gi = G.FN.diff, hlv = () => (G.RPG && G.RPG.effLv ? G.RPG.effLv() : (G.RPG && G.RPG.d() && G.RPG.d().lv) || 1);   /* r3.268.0：敵人看有效等級（含巔峰） */
  /* ======================= 1. 等級 ======================= */
  const ADD = [0, 0, 2, 6, 12], on = () => gi() >= 2;   /* r3.222.0：困難以上敵人等級加成 +5／+15／+30 → +2／+6／+12（打不動） */
  /* 呼叫端帶的等級：接近地圖等級（±10）＝以地圖為基準 → 加主角＋難度；已經 ≥ 主角＋難度−6（召喚、分裂、頭目小兵）＝已換算過 → 不再加 */
  /* r3.119.0：轉生輪次加成 rb（第二輪 +20／三 +50／四 +75／五以後 +100），加在地圖等級上，且敵人不低於主角（輕鬆／普通也適用） */
  function lvOf(lv) { const rb = (G.REBIRTH && G.REBIRTH.bonus()) || 0, m0 = (SC.def && SC.def.lv) || 1, m = m0 + rb, a = ADD[gi()] || 0, h = hlv(); if (G.TRAIN && G.TRAIN.on) return lv || m0;
    if (G.BAL && G.BAL.chap(SC.id)) return lv || m0;   /* r3.469.0：主線、外傳地圖改用章節等級（284：底線／固定、轉生、難度倍率都已算進地圖等級），不再跟主角＋難度加等級 */
    if (lv) { if (Math.abs(lv - m0) <= 10) lv += rb; else if (lv >= h + a - 6 + rb) return lv; else lv += rb; }
    const b = lv || m; if (!on()) return rb ? Math.max(b, h) : b; return MODE.max ? Math.max(b, h) + a : b + h + a; }
  const MODE = { max: 1 };   /* r3.112.0：使用者同意改「取地圖與主角較高者＋難度」；max:0＝舊的三者相加 */
  (function hkS() { if (!G.spawnOni || !G.FOES) return G.WAIT(hkS, 50); const sp0 = G.spawnOni; G.spawnOni = function (x, y, delay, lv, type, ...rest) { return sp0.call(this, x, y, delay, lvOf(lv), type, ...rest); }; })();
  (function hkB() { const B = G.BOSS; if (!B || !B.start) return G.WAIT(hkB, 50); const bs0 = B.start; B.start = function (id, o) { o = Object.assign({}, o || {});
      if (id === 'kama' && !o.lv) o.lv = 9; if (G.BAL && G.BAL.chap(SC.id)) { o.lv = G.BAL.bossLv(SC.id); return bs0.call(this, id, o); }   /* r3.469.0：主線、外傳頭目＝章固定＋5（含轉生、難度倍率） */
      if (on() || (G.REBIRTH && G.REBIRTH.bonus())) o.lv = lvOf(o.lv || (SC.def.lv || 1) + 2); return bs0.call(this, id, o); }; })();
  /* ======================= 2. 第 1 章等級、各章敵人清單 ======================= */
  const C1 = { W_R01_03: 3, W_R01_04: 5, W_R01_07: 7 }, ADDD = { IZUMO: ['inugami'] };
  const RECL = { bandit_knife: 'assault', rokuro: 'spirit', nobushi: 'assault', isoonna: 'spirit', shikome: 'assault', yamauba: 'spirit' };   /* 狒狒、木魂、白骨蜘蛛照 204 妖怪表的定位 */
  /* 出怪組合：每章好幾組，每張圖每次進去抽一組（離開後重抽，不連續同一組）；一組只有 3 種，載入也比較快。
   *  前面的字：a／b／c＝第 1 章第一張／第二張／後面幾張（由小到大）；h＝人類（祕境不出）；d＝守護之龍結束後才會出現 */
  const SETS = G.DATA['139_foeai'].SETS;
  for (const c in SETS) SETS[c] = SETS[c].map(l => { const w = l.split(' '), f = w[0].length === 1 ? w.shift() : ''; return { f, t: w }; });
  const chM = id => { const m = /^(?:W_R|E)(\d\d)_/.exec(id || ''); return m ? +m[1] : 0; }, TIER = { W_R01_02: 'a', W_R01_03: 'a', W_R01_04: 'b' };
  function setsOf(id) { const c = chM(id), D = G.D.scenes[id] || {}, tr = c === 1 ? (TIER[id] || (/^E/.test(id) ? 'b' : 'c')) : ''; return (SETS[c] || []).filter(q => q.t.every(t => G.ENEMY_IDX[t]) && !(q.f === 'h' && D.hidden) && (q.f === 'd' || c !== 1 || q.f === tr)); }
  function roll(id) { const d = G.D.scenes[id]; if (!d || d.safe || !SETS[chM(id)] || !(C1[id] || (d.foes && d.foes.length))) return; const all = setsOf(id), L = all.filter(q => q.f !== 'd' || F().dr_done); if (!L.length) return;
    const N = L.filter(q => q !== d._fset), q = (N.length ? N : L)[Math.floor(Math.random() * (N.length || L.length))]; d._fset = q; d.foes = q.t.slice(); d.foesAll = [...new Set([].concat(...all.map(o => o.t)))];
    const mt = G.WORLD && G.WORLD.meta && G.WORLD.meta[id]; if (mt) mt.foes = d.foes; d._ready = false; }   /* _ready＝false：下次進圖先把這組的圖載好 */
  /* 任務地圖（Q_、訓練場）自己沒有怪物清單，原本一律退回赤鬼：改成用「在這裡的那個任務是第幾章」的組合，每次進圖抽一組。
   * 沒有任務在這裡＝用現在這一章。只抽妖怪（人類的組合不抽：任務列寫的是「擊退妖怪」） */
  const isQ = id => /^Q_|^D_TRAIN$/.test(id || '');
  function questCh(id) { const Q = G.QST, qs = (G.SAVE.data && G.SAVE.data.qs) || {}, at = q => { const s = qs[q.id], c = s && !s.done && q.steps[s.s]; return !!(c && c.map === id); }, L = Q ? Q.L.filter(q => q.ch >= 1 && q.ch <= 12 && at(q)) : [], q = L.find(o => o.main) || L[0]; return q ? q.ch : Math.max(1, Math.min(12, (G.HUB && G.HUB.cur && G.HUB.cur()) || 1)); }
  function quest(id) { const d = G.D && G.D.scenes[id]; if (!d || !isQ(id) || !G.ENEMY_IDX || (!d._fset && d.foes && d.foes.length)) return; const c = questCh(id), all = (SETS[c] || []).filter(q => q.f !== 'h' && q.f !== 'd' && q.f !== 'a' && q.t.every(t => G.ENEMY_IDX[t])), N = all.filter(q => q !== d._fset), L = N.length ? N : all; if (!L.length) return;
    const q = L[Math.floor(Math.random() * L.length)]; d._fset = q; d.foes = q.t.slice(); const mt = G.WORLD && G.WORLD.meta && G.WORLD.meta[id]; if (mt) { mt.foes = d.foes; d._ready = false; } }
  G.FOESET = { roll, sets: setsOf, quest };
  function patch() { const D = G.D && G.D.scenes; if (!D || !G.FOES || !G.ENEMY_IDX) return false; for (const t in RECL) G.FOES.CL[t] = RECL[t];
    for (const id in C1) if (D[id]) D[id].lv = C1[id];
    const meta = (G.WORLD && G.WORLD.meta) || {};
    for (const id in D) { const d = D[id]; if (chM(id)) continue; const dg = /^D_([A-Z]+)_/.exec(id), add = dg ? ADDD[dg[1]] : null; if (!add || !d.foes) continue;
      for (const t of add) if (!d.foes.includes(t)) d.foes.push(t); if (meta[id] && meta[id].foes && meta[id].foes !== d.foes) for (const t of add) if (!meta[id].foes.includes(t)) meta[id].foes.push(t); }
    return true; }
  (function hkP() { if (!G.WORLD || !G.WORLD.ready || !G.ENEMY_IDX || !G.D || !G.D.scenes || !G.D.scenes.W_R02_01) return G.WAIT(hkP, 200); patch();
    let n = 0; const all = () => { for (const id in G.D.scenes) if (!G.D.scenes[id]._fset && id !== SC.id) roll(id); if (++n < 20) setTimeout(all, 500); }; all(); })();   /* 探索圖比較晚才建好，前 10 秒補抽 */
  /* 換圖：離開的那張重抽；第 1 章三張圖不在 world.json（進圖不會等載圖），隔壁先載好 */
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hkE, 60); const en0 = G.STORY.onEnter.bind(G.STORY); let last = null; G.STORY.onEnter = function (id) { W.length = 0; ORB.length = 0; const d = G.D.scenes[id];
      if (last && last !== id) roll(last); last = id; const ld = L => { if (L && G.ASSET && G.ASSET.enemies) Promise.resolve(G.ASSET.enemies(L)).catch(() => 0); };
      if (C1[id] && d) { d.lv = C1[id]; ld(d.foes); }
      for (const p of (d && d.portals) || []) if (C1[p.to] && G.D.scenes[p.to]) ld(G.D.scenes[p.to].foes);
      return en0(id); }; })();
  /* ======================= 3. 預警（頭目同款） ======================= */
  const W = [], ORB = [], RED = '230,60,40', MAG = '170,90,255', HEV = '255,150,40';
  const lane = (e, x0, y0, x1, y1, w, life, col) => { const t = { k: 'lane', e, x0, y0, x1, y1, w, t: 0, life, col: col || RED, hid: H !== G.H, mv: !!(e && e.mv) }; W.push(t); return t; };   /* hid：這招瞄的不是主角（夥伴）→ 不畫 */
  const circ = (e, x, y, r, life, col) => { const t = { k: 'circle', e, x, y, r, t: 0, life, col: col || RED, hid: H !== G.H, mv: !!(e && e.mv) }; W.push(t); return t; };
  function art(u, n, fi, col, x, y, sx, sy, rot, a) { const T = G.BOSS && G.BOSS.tinted; if (!T) return; const [c, fr] = T(u, n, fi, col), ctx = G.ctx; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(sx, sy); ctx.drawImage(c, -fr[4], -fr[5]); ctx.restore(); }
  function drawWarn(t, u) { const q = Math.min(1, t.t / t.life), pul = (0.3 + 0.5 * Math.max(0, (q - 0.65) / 0.35)) * (0.85 + 0.15 * Math.sin(t.t * 0.35));   /* r3.145.0：預警調淡，出手前 35% 才變亮 */
    if (t.k === 'lane') { const ang = Math.atan2(t.y1 - t.y0, t.x1 - t.x0), L = Math.hypot(t.x1 - t.x0, t.y1 - t.y0), bh = t.w * 0.6;
      if (u) art(u, 'fx_warn_line', 0, t.col, (t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2, L / 610, bh / 88, ang, pul * (t._vis || 0) * (G.WARNFX ? G.WARNFX.pulse(t) : 1)); return; }
    if (!u) return; const pv = pul * (t._vis || 0) * (G.WARNFX ? G.WARNFX.pulse(t) : 1); if (t.r <= HH() * 0.8) { const fi = Math.min(3, Math.floor(q / 0.35 * 4)), k = 2 * t.r / 80; art(u, 'fx_warn_target', fi, t.col, t.x, t.y, k, k * 0.42, 0, pv); }
    else { const k = 2 * t.r / 300; art(u, 'fx_warn_circle', 0, t.col, t.x, t.y, k, k * 0.42, 0, pv); } }
  /* r3.198.0：地面預警減量——
   * A 普通攻擊（近戰、遠程單發）不畫地面，改成怪物身上起手閃光＋紅色氣焰（越接近出手越亮，出手前再閃一次）；
   * B 招式預警在出手前 45% 才出現（原本一起手就畫）；
   * C 同色預警疊在一起時合成一塊，不再越疊越深；
   * D 底色改成很淡，只有出手前一瞬間才填亮，平常以邊框圖為主。 */
  const SHOW = 0.2;
  /* r3.891.0：妖怪（精英也算）出招一律不畫地面，靠動作看：新招聚氣、重招停一下揚塵（下面 4b）。劍豪、龍篇那些自己走流程的對手照頭目的規矩，只畫大範圍的 */
  const seenW = t => !t.basic && !(t.e && t.mv) && G.WARNFX.big(t);
  function drawAll(u) { const ctx = G.ctx, GP = {}, DL = [];
    for (const t of W) { if (t.hid || !seenW(t)) { t._vis = 0; continue; } const q = Math.min(1, t.t / t.life); t._vis = 0; const t0 = t.one ? 0 : Math.min(t.life * SHOW, Math.max(0, t.life - 34)); if (t.t < t0) continue; const vis = Math.min(1, (t.t - t0 + 1) / 4),   /* r3.213.0：預警提早出現（起手 20% 後就畫，且至少留約 0.55 秒可見）——上一版出手前 45% 才出現，短招只剩 0.25 秒，來不及反應 */ fin = t.life - t.t <= 5; t._vis = vis;
      /* r3.359.0：底色交給 221（同色合成一塊、WebGL 時畫在腳下）＋由內往外的進度層 */
      const WF = G.WARNFX, ab = vis * (fin ? 0.2 : u ? 0.06 : 0.12), pq = WF ? WF.prog(q) : q, ap = vis * (fin ? 0.3 : 0.14);
      if (WF && WF.draw) { t._v = vis; DL.push(t); continue; }   /* r3.594.0：交給統一畫法 */
      if (WF) { if (t.k === 'lane') { WF.lane(t.col, 0, ab, t.x0, t.y0, t.x1, t.y1, t.w * 0.3); WF.lane(t.col, 1, ap, t.x0, t.y0, t.x0 + (t.x1 - t.x0) * pq, t.y0 + (t.y1 - t.y0) * pq, t.w * 0.3); }
        else { WF.ell(t.col, 0, ab, t.x, t.y, t.r, t.r * 0.42); WF.ell(t.col, 1, ap, t.x, t.y, t.r * pq, t.r * 0.42 * pq); } continue; }
      const g = GP[t.col] || (GP[t.col] = { p: new Path2D(), a: 0 }); g.a = Math.max(g.a, vis * (fin ? 0.26 : u ? 0.06 : 0.12));
      if (t.k === 'lane') { const dx = t.x1 - t.x0, dy = t.y1 - t.y0, L = Math.hypot(dx, dy) || 1, h = t.w * 0.3, ux = dx / L, uy = dy / L, nx = -uy * h, ny = ux * h; g.p.moveTo(t.x0 - nx, t.y0 - ny); g.p.lineTo(t.x1 - nx, t.y1 - ny); g.p.lineTo(t.x1 + nx, t.y1 + ny); g.p.lineTo(t.x0 + nx, t.y0 + ny); g.p.closePath(); }
      else { g.p.moveTo(t.x + t.r, t.y); g.p.ellipse(t.x, t.y, t.r, t.r * 0.42, 0, 0, 6.283); g.p.closePath(); } }
    if (DL.length) { G.WARNFX.draw(ctx, DL); return; }
    if (G.WARNFX) G.WARNFX.flush(ctx);
    for (const c in GP) { ctx.save(); ctx.fillStyle = `rgba(${c},${GP[c].a.toFixed(3)})`; ctx.fill(GP[c].p, 'nonzero'); ctx.restore(); }
    for (const t of W) if (!t.basic && t._vis > 0) drawWarn(t, u); }

  /* ======================= 4. 招式 ======================= */
  const dist = e => Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) / (HH() * S(e.y));
  const CQ = G.DATA['139_foeai'].CHG; let LK = 0;   /* LK：聚氣完要放招的那一刻＝起手固定幾格 */
  const el = e => !!e.elite || !!(e.boss && !e.bb && !e.enc), wk = (e, f) => LK || Math.max(20, Math.round(f * 0.72 * (el(e) ? 0.7 : 1))), cd2 = (e, f) => Math.round(f * 0.75 * (el(e) ? 0.5 : 1) * (e._fc === 'spirit' ? 0.8 : 1) * (e._hu || e._lo === 1 ? 0.5 : e._lo === 2 ? 0.35 : 1));   /* r3.564：招式前搖 ×0.72（最少 20 格）、招式冷卻 ×0.75；外傳怪（對馬、吸血鬼、希臘）也用 wk */   /* r3.450.0：術士招式冷卻 ×0.8 */
  const inLaneAt = (hx, hy, x0, y0, x1, y1, w) => { const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((hx - x0) * dx + (hy - y0) * dy) / L2)), px = x0 + dx * u, py = y0 + dy * u; return Math.abs(hx - px) < w * 0.5 && Math.abs(hy - py) < Math.max(18, w * 0.35); };
  const inCircAt = (hx, hy, x, y, r) => Math.hypot(hx - x, (hy - y) / 0.42) < r;
  /* r3.720.0：閃避中，原位置會被打到而現在位置躲開 → 通知完美判定 */
  const dodgeO = () => { const a = G.H.act; return H === G.H && a && a.kind === 'dodge' && a.ox != null ? a : null; };
  const inLane = (x0, y0, x1, y1, w) => { const r = inLaneAt(H.x, H.y, x0, y0, x1, y1, w); if (!r) { const a = dodgeO(); if (a && G.FOEHIT && inLaneAt(a.ox, a.oy, x0, y0, x1, y1, w)) G.FOEHIT(null); } return r; };
  const inCirc = (x, y, r) => { const q = inCircAt(H.x, H.y, x, y, r); if (!q) { const a = dodgeO(); if (a && G.FOEHIT && inCircAt(a.ox, a.oy, x, y, r)) G.FOEHIT(null); } return q; };
  /* r3.221.0：kb＝擊退（身高倍數）；ox,oy＝從哪裡推開（預設敵人位置）；dir＝固定方向（衝刺） */
  const hurt = (e, m, kb, ox, oy, dir) => { if (H.hp <= 0) return; if (H !== G.H) { if (G.PARTY && G.PARTY.hurt) G.PARTY.hurt(H, e.atk * m, e.x, e); if (kb && G.knockAlly) G.knockAlly(H, ox === undefined ? e.x : ox, oy === undefined ? e.y : oy, kb, 0); return; }   /* r3.289.0：被嘲諷時招式打夥伴 */ const hp0 = H.hp; G.hurtHero(e.atk * m, e.x); if (kb >= 0.5 && H.hp < hp0 && G.SFX) G.SFX.land(e, { kd: '撞', x: H.x, y: H.y }); if (kb && H.hp < hp0 && G.knockHero) G.knockHero(ox === undefined ? e.x : ox, oy === undefined ? e.y : oy, kb, dir); };
  const dust = (x, y) => G.FX.push({ k: 'dust', x, y, t: 0, life: 20 });
  function begin(e, k, Wf, o) { if (!LK && CQ.P[k] && MV[k] && !/^(ys|vp|ts)_/.test(k)) Wf = CQ.W; e.mv = Object.assign({ k, t: 0, W: Wf }, o || {}); e.st = 'atk'; e.t = 0; e.atkHit = true; e.hm = Wf * TK; e.hold = 200; e.atkMs = Math.max(500, Wf * TK / 0.48); if (Math.abs(H.x - e.x) > 4) e.face = Math.sign(H.x - e.x); e._atkA = Math.atan2(H.y - e.y, H.x - e.x); }   /* r3.266.1：出招當下鎖定方向，特效照這個方向畫 */
  function finish(e) { const m = e.mv; e.mv = null; e._cg = null; for (const t of W) if (t.e === e) t.t = t.life; if (e.st === 'atk') { e.st = 'walk'; e.t = 0; } e.cd = (32 + Math.random() * 26) * (e._cit || 1); return m; }   /* r3.564：50～90 → 32～58 格 */
  const walkTo = (e, x, y) => { if (SC.walkable(x, y)) { e.x = x; e.y = y; return true; } return false; };
  /* r3.289.0：突進改成「從目前位置往路線上的點走，每格最多走 v」——原本直接把位置設到路線上，被擠開或卡一下之後會瞬間跳回來（一格跳 40 多 px） */
  const glide = (e, m, x, y, L, n) => { const v = m.v || (m.v = Math.max(1.2, L / n * 1.15)), dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy); if (d < 0.5) return true; const s = Math.min(d, v); return walkTo(e, e.x + dx / d * s, e.y + dy / d * s); };
  /* 招式表：pick(e,d) 回傳是否開始 */
  const NF = (d, y, f) => Math.max(10, Math.round(d / (2.75 * Math.min(f, f >= 1.3 ? 0.9 : 0.8) * S(y))));   /* r3.289.0：突進類一律主角跑速 ×0.8（巨體衝撞 ×0.9） */   /* r3.127.2：位移格數（主角跑速約 2.75×深度 px／格） */
  const scr = e => (G.FOES_ONSCR ? G.FOES_ONSCR(e) : true);
  const MV = {
    /* 群聚：圍攻 */
    /* r3.127.2：位移招式統一速度：距離 ÷（主角跑速 × 倍率）＝格數；突進／跳撲／盾擊 1.1 倍、巨體衝撞 1.3 倍 */
    pack: { ok: (e, d) => d > 1.2 && d < 3.5, start(e) { const k = HH() * S(e.y), mates = [];   /* r3.289.0：群撲不再帶同伴一起跳（全場同時只 1 隻突進） */
        for (const o of [e].concat(mates)) { const tx = H.x + rnd(-0.3, 0.3) * k, ty = H.y + rnd(-10, 10), Wf = wk(o, 30); begin(o, 'leap', Wf, { tx, ty, sx: o.x, sy: o.y, n: NF(Math.hypot(tx - o.x, ty - o.y), o.y, 1.1) }); o.mv.w = circ(o, tx, ty, k * 0.45, Wf); o._m2 = G.t + cd2(o, 360); } } },
    leap: { step(e, m) { if (m.t < m.W) return; const n = m.n || 12, q = Math.min(1, (m.t - m.W) / n), k = HH() * S(e.y); glide(e, m, m.sx + (m.tx - m.sx) * q, m.sy + (m.ty - m.sy) * q, Math.hypot(m.tx - m.sx, m.ty - m.sy), n);
        if (q >= 1 && !m.hit) { m.hit = 1; meleeFx(e, 0, m.tx, m.ty); if (inCirc(m.tx, m.ty, k * 0.45)) hurt(e, 1.0, 0.35); dust(m.tx, m.ty); } return m.t > m.W + n + 20; } },
    /* 雜兵：踏步斬 */
    stepcut: { ok: (e, d) => d > 1.0 && d < 1.7,   /* r3.832.0：各招的出手距離改成「真的打得到」的距離（原本踏步斬 2.3、衝刺 4.8、橫掃 1.8、盾擊 2.4、重踩 2.2，站著不動也常打空） */
      start(e) { const k = HH() * S(e.y), a = Math.atan2(H.y - e.y, H.x - e.x), L = k * 1.5, x1 = e.x + Math.cos(a) * L, y1 = e.y + Math.sin(a) * L * 0.6, Wf = wk(e, 36);
        begin(e, 'cut', Wf, { sx: e.x, sy: e.y, x1, y1, L, n: NF(L * 0.85, e.y, 1.1) }); lane(e, e.x, e.y, x1, y1, k * 0.55, Wf); e._m2 = G.t + cd2(e, 300); } },
    cut: { step(e, m) { if (m.t < m.W) return; const n = m.n || 10, q = Math.min(1, (m.t - m.W) / n), k = HH() * S(e.y); glide(e, m, m.sx + (m.x1 - m.sx) * q * 0.85, m.sy + (m.y1 - m.sy) * q * 0.85, Math.hypot(m.x1 - m.sx, m.y1 - m.sy) * 0.85, n);
        if (!m.fx && q > 0.5) { m.fx = 1; meleeFx(e); } if (!m.hit && q > 0.5 && inLane(m.sx, m.sy, m.x1, m.y1, k * 0.55)) { m.hit = 1; hurt(e, 1.2, 0.4); } if (q >= 1 && !m.d) { m.d = 1; dust(e.x + e.face * k * 0.4, e.y); } return m.t > m.W + n + 24; } },
    /* 突擊：衝刺＋迴身斬 */
    dash: { ok: (e, d) => d > 1.8 && d < 3.1 && G.E.filter(o => o.mv && o.mv.k === 'run').length < 2, start(e, turn) { const k = HH() * S(e.y), a = Math.atan2(H.y - e.y, H.x - e.x), L = Math.min(k * 2.5, dist(e) * k + k), x1 = e.x + Math.cos(a) * L, y1 = e.y + Math.sin(a) * L * 0.6, Wf = wk(e, turn ? 44 : 60), n = Math.max(14, Math.round(Math.hypot(x1 - e.x, y1 - e.y) / (2.75 * 0.8 * S(e.y))));   /* r3.214.0：衝刺放慢——起手 44 → 60 格（迴身 30 → 44），衝過來的速度約降兩成（跟主角跑步差不多） */   /* 實測約主角跑步 ×1.2（含縱向位移） */
        begin(e, 'run', Wf, { sx: e.x, sy: e.y, x1, y1, turn, n }); lane(e, e.x, e.y, x1, y1, k * 0.6, Wf); if (!turn) e._m1 = G.t + 240; } },
    run: { step(e, m) { if (m.t < m.W) return; const n = m.n || 16, q = Math.min(1, (m.t - m.W) / n), k = HH() * S(e.y); if (!glide(e, m, m.sx + (m.x1 - m.sx) * q, m.sy + (m.y1 - m.sy) * q, Math.hypot(m.x1 - m.sx, m.y1 - m.sy), n)) m.t = Math.max(m.t, m.W + n);
        if (!m.hit && inLane(m.sx, m.sy, e.x, e.y, k * 0.6) && Math.hypot(H.x - e.x, H.y - e.y) < k * 0.7) { m.hit = 1; meleeFx(e); hurt(e, m.turn ? 1.1 : 1.3, 0.9, 0, 0, [e.x - m.sx, e.y - m.sy]); }
        if (m.t === m.W + n) dust(e.x, e.y);
        if (m.t > m.W + n + 6) { if (!m.turn && H.hp > 0 && (el(e) || Math.random() < 0.25) && G.t >= (e._m2 || 0)) { e._m2 = G.t + cd2(e, 420); e.mv = null; MV.dash.start(e, 1); return false; } return true; } return false; } },
    /* 遠程：拋射 */
    /* r3.719.0：遠距離招式 4.5 身高內、而且敵人在畫面內才出 */
    lob: { ok: (e, d) => d > 2.5 && d < 4.5 && scr(e), start(e) { const k = HH() * S(H.y), Wf = wk(e, 60), P = [];
        for (let i = 0; i < 3; i++) { const a = i * 2.094 + rnd(0, 1), r = i ? k * 0.55 : 0, x = H.x + Math.cos(a) * r, y = H.y + Math.sin(a) * r * 0.42; P.push([x, y]); }
        const C = [P.reduce((s, p) => s + p[0], 0) / 3, P.reduce((s, p) => s + p[1], 0) / 3]; circ(e, C[0], C[1], k * 1.0, Wf);   /* r3.269.0：三支箭合成一個預警範圍 */
        begin(e, 'rain', Wf, { P, C }); e._m2 = G.t + cd2(e, 420); } },
    rain: { step(e, m) { const k = HH() * S(H.y); if (m.t === Math.max(1, m.W - 14)) for (const p of m.P) fall(p[0], p[1], 14, k);
        if (m.t === m.W) { let hit = 0; for (const p of m.P) { dust(p[0], p[1]); if (G.AFX) for (let i = 0; i < 3; i++) G.AFX.play('x2_core', 'fx_arrow_s', { x: p[0] + rnd(-0.22, 0.22) * k, y: p[1] - k * 0.4 + rnd(-0.06, 0.06) * k, size: k * 0.95, by: 'w', ang: 1.5708 + rnd(-0.22, 0.22), tpf: 34, fade: 12, layer: 'o' });   /* r3.200.0：落地後箭插在地上半秒 */ if (!hit && (m.C ? inCirc(m.C[0], m.C[1], k * 1.0) : inCirc(p[0], p[1], k * 0.4))) { hit = 1; hurt(e, 0.7); } } } return m.t > m.W + 20; } },
    /* 術士：法球 */
    orb: { ok: (e, d) => d > 1.6 && d < 4.5 && scr(e), start(e) { const k = HH() * S(e.y), Wf = wk(e, 48), a = Math.atan2((H.y - e.y) / 0.6, H.x - e.x), L = Math.max(Math.min(dist(e), 6) * k, Math.hypot(H.x - e.x, (H.y - e.y) / 0.6));   /* r3.213.0：法球直飛後，瞄準線要真的通過主角起手時的位置（上下方向原本只走六成，靠追蹤補回來） */
        const st = styOf(e), P = STY[st].p.filter(q => q !== e._lp || STY[st].p.length < 2), pt = P[Math.floor(Math.random() * P.length)]; e._lp = pt;   /* r3.790.0：彈種依妖怪、招式隨機輪換（不連出同一招） */
        begin(e, 'cast', Wf, { a, pt, tx: H.x, ty: H.y });
        if (pt === 'lob') circ(e, H.x, H.y, k * 0.5, Wf + 30, MAG); else if (pt === 'seek') lane(e, e.x, e.y, e.x + Math.cos(a) * L * 0.45, e.y + Math.sin(a) * L * 0.27, k * 0.2, Wf, MAG);
        else if (pt === 'fan3') for (const da of [-0.3, 0, 0.3]) lane(e, e.x, e.y, e.x + Math.cos(a + da) * L, e.y + Math.sin(a + da) * L * 0.6, k * 0.2, Wf, MAG);
        else lane(e, e.x, e.y, e.x + Math.cos(a) * L * (pt === 'pierce' ? 1.4 : 1), e.y + Math.sin(a) * L * 0.6 * (pt === 'pierce' ? 1.4 : 1), k * (pt === 'pierce' ? 0.18 : 0.3), Wf, MAG); e._m1 = G.t + 200; } },
    cast: { step(e, m) { if (m.t === m.W) { const pt = m.pt || 'line';
        if (pt === 'fan3') { const n = el(e) ? 5 : 3; for (let i = 0; i < n; i++) orb(e, m.a + (i - (n - 1) / 2) * 0.3, { pt, m: 0.7 }); }
        else if (pt === 'lob') orb(e, m.a, { pt, tx: m.tx, ty: m.ty, m: 1.1 });
        else { const n = el(e) && pt === 'line' ? 3 : 1; for (let i = 0; i < n; i++) orb(e, m.a + (i - (n - 1) / 2) * 0.35, { pt, m: pt === 'seek' ? 0.8 : pt === 'pierce' ? 0.9 : 1 }); } } return m.t > m.W + 24; } },
    /* 術士：地爆 */
    burst: { ok: (e, d) => d > 1.5 && d < 7, start(e) { const k = HH() * S(H.y), Wf = wk(e, 54), x = H.x, y = H.y; begin(e, 'boom', Wf, { x, y, r: k * 0.75 }); circ(e, x, y, k * 0.75, Wf, MAG); e._m2 = G.t + cd2(e, 420); } },
    boom: { step(e, m) { if (m.t === m.W) { boomFx(m.x, m.y, m.r, e); if (inCirc(m.x, m.y, m.r)) hurt(e, 1.3, 0.8, m.x, m.y); } return m.t > m.W + 24; } },
    /* r3.112.0 重甲：橫掃 */
    sweep: { ok: (e, d) => d < 1.45, start(e) { const k = HH() * S(e.y), Wf = wk(e, 48); if (Math.abs(H.x - e.x) > 4) e.face = Math.sign(H.x - e.x); const x = e.x + e.face * k * 0.6, y = e.y;
        begin(e, 'swing', Wf, { x, y, r: k * 0.95 }); circ(e, x, y, k * 0.95, Wf); e._m1 = G.t + 240; } },
    swing: { step(e, m) { if (m.t === m.W) { meleeFx(e, 1, m.x, m.y); dust(m.x, m.y); G.SC.shake = Math.max(G.SC.shake || 0, 4); if (inCirc(m.x, m.y, m.r)) hurt(e, 1.3, 0.8, m.x, m.y); } return m.t > m.W + 28; } },
    /* 重甲：盾擊（擊退＋暈 0.5 秒） */
    bash: { ok: (e, d) => d > 0.8 && d < 1.9, start(e) { const k = HH() * S(e.y), a = Math.atan2(H.y - e.y, H.x - e.x), L = k * 1.6, x1 = e.x + Math.cos(a) * L, y1 = e.y + Math.sin(a) * L * 0.6, Wf = wk(e, 36);
        begin(e, 'shove', Wf, { sx: e.x, sy: e.y, x1, y1, a, n: NF(L * 0.8, e.y, 1.1) }); lane(e, e.x, e.y, x1, y1, k * 0.6, Wf); e._m2 = G.t + cd2(e, 420); } },
    shove: { step(e, m) { if (m.t < m.W) return; const n = m.n || 10, q = Math.min(1, (m.t - m.W) / n), k = HH() * S(e.y); glide(e, m, m.sx + (m.x1 - m.sx) * q * 0.8, m.sy + (m.y1 - m.sy) * q * 0.8, Math.hypot(m.x1 - m.sx, m.y1 - m.sy) * 0.8, n);
        if (!m.hit && inLane(m.sx, m.sy, m.x1, m.y1, k * 0.6) && Math.hypot(H.x - e.x, H.y - e.y) < k * 0.8) { m.hit = 1; meleeFx(e); const hp0 = H.hp; hurt(e, 1.0, 0.5);
          if (H.hp < hp0) { for (let i = 0; i < 6; i++) { const nx = H.x + Math.cos(m.a) * k * 0.12; if (SC.walkable(nx, H.y)) H.x = nx; } H._stn = 30; G.NUMS.push({ x: H.x, y: H.y - HH() * S(H.y) - 20, v: '暈', t: 0, col: '#ffd08a' }); } }
        return m.t > m.W + n + 20; } },
    /* 巨體：重踩（自身大圈＋震波） */
    stomp: { ok: (e, d) => d < 1.45, start(e) { const k = HH() * S(e.y), Wf = wk(e, 60); begin(e, 'quake', Wf, { x: e.x, y: e.y, r: k * 1.5 }); circ(e, e.x, e.y, k * 1.5, Wf, HEV); e._m1 = G.t + 300; } },
    quake: { step(e, m) { if (m.t === m.W) { if (!shock(m.x, m.y, m.r, e)) { const N2 = G.NORM2, kk = HH() * S(m.y) * Math.min(1.8, e.ratio || 1); if (N2 && N2.crack) { N2.crack(m.x, m.y, kk * 2.4, 'fx_crack_l'); N2.debris(m.x, m.y, kk, 12); } }   /* r3.270.0：踩地加地裂＋碎石噴飛 */ if (inCirc(m.x, m.y, m.r)) hurt(e, 1.5, 1.0, m.x, m.y); } return m.t > m.W + 30; } },
    /* 巨體：衝撞（撞牆暈 1 秒） */
    ram: { ok: (e, d) => d > 2 && d < 6, start(e) { const k = HH() * S(e.y), a = Math.atan2(H.y - e.y, H.x - e.x), L = Math.min(k * 5, dist(e) * k + k), x1 = e.x + Math.cos(a) * L, y1 = e.y + Math.sin(a) * L * 0.6, Wf = wk(e, 54);
        begin(e, 'charge', Wf, { sx: e.x, sy: e.y, x1, y1, n: NF(Math.hypot(x1 - e.x, y1 - e.y), e.y, 1.3) }); lane(e, e.x, e.y, x1, y1, k * 0.9, Wf, HEV); e._m2 = G.t + cd2(e, 480); } },
    charge: { step(e, m) { if (m.t < m.W) return; if (m.t === m.W) BXF('dash', e, { x: m.sx, y: m.sy, x1: m.x1, y1: m.y1 }, 'earth'); const n = m.n || 22, q = Math.min(1, (m.t - m.W) / n), k = HH() * S(e.y);
        if (!m.wall && !glide(e, m, m.sx + (m.x1 - m.sx) * q, m.sy + (m.y1 - m.sy) * q, Math.hypot(m.x1 - m.sx, m.y1 - m.sy), n)) { m.wall = 1; shock(e.x, e.y, k * 0.8, e); e.stun = 60; G.NUMS.push({ x: e.x, y: e.y - HH() * S(e.y) * (e.ratio || 1) - 18, v: '撞牆・暈', t: 0, col: '#ffd08a' }); return true; }
        if (!m.hit && Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < k * 0.8) { m.hit = 1; hurt(e, 1.6, 1.2); }
        if (m.t === m.W + n) dust(e.x, e.y); return m.t > m.W + n + 18; } } };
  /* ======================= 4b. 出手前的樣子（r3.891.0） =======================
   * 聚氣（新招，205_xcast）：光點從四周往身上聚，身體發黃閃爍，越閃越快就是要放了。時間看招式多長（CHG.T），最後 CHG.LOCK 格才鎖定位置。被擊飛、打高、打暈就斷，普攻打不斷。
   * 停頓（原本的重招：衝刺、衝撞、重踩、震地、重劈、法陣、地爆、專屬技能裡的衝刺和大範圍）：揮起來 → 停住，腳邊沙塵（法術是氣）往外散 → 打下去，共 CHG.P 格。
   * e._cg＝正在聚氣 { t 開始, n 共幾格 }：03 畫身體的黃光、下面 hkDm 擋住普攻的硬直。 */
  const chN = () => { let n = 0; for (const o of G.E) if (o._cg && o.mv && o.hp > 0 && o.st === 'atk') n++; return n; }, MF = () => (G.MFX && G.MFX.on && G.MFX.on('chg') ? G.MFX : null);
  const midY = e => e.y - (e._fx3 ? e._fx3[1][3] * (e._fx3[1][8] || 1) * e._fx3[2] : HH() * S(e.y) * (e.ratio || 1)) * 0.5, bodyR = e => (e._fx3 ? Math.max(e._fx3[1][3], e._fx3[1][2] * 0.72) * (e._fx3[1][8] || 1) * e._fx3[2] : HH() * S(e.y) * (e.ratio || 1));
  /* L＝招式多長（身高）；o＝{ an 動作名, q1 停在動作的哪裡, need() 主角現在要幾格才跑得出去, go() 真的出手 } */
  function chargeUp(e, L, o) { if (chN() >= CQ.MAX) return false; const T = (CQ.T.find(q => L <= q[0]) || CQ.T[CQ.T.length - 1])[1]; begin(e, 'chg', T, Object.assign({ pz: 0, lk: CQ.LOCK, ak: 1 }, o)); const cg = e._cg = { t: G.t, n: T, c: 0 }, M = MF(); if (M) M.run(e, 1, X => { cg.X = X; }); return true; }
  function spark(e) { const cg = e._cg, X = cg && cg.X, lf = X ? cg.n - (G.t - cg.t) : 0; if (lf < 14) return; cg.c += 0.9 - 0.5 * lf / cg.n;   /* 光點越來越密，放招前剛好吸完 */
    for (; cg.c >= 1; cg.c--) { const R = bodyR(e), r0 = R * rnd(0.75, 1.35), a = rnd(0, 6.283), T = Math.min(lf, Math.round(rnd(22, 36))), st = Math.random() < 0.25;
      X.c(st ? 'b.star' : 'b.ball', e.x, e.y, st ? rnd(0.24, 0.34) : rnd(0.12, 0.22), { p: 'holy', life: T, fi: 4, fo: 2, s0: 1, gl: 0.1, at: t => { if (e._cg !== cg) return null; const u = Math.min(1, t / T), r = r0 * (1 - u * u); return [e.x + Math.cos(a) * r, midY(e) + Math.sin(a) * r * 0.8, 0]; } }); } }
  MV.chg = { step(e, m) { if (e.kb) G.KBX(e); if (Math.abs(H.x - e.x) > 4) e.face = Math.sign(H.x - e.x); if (m.need && m.t === m.W - 96) m.lk = Math.max(CQ.LOCK, Math.min(96, Math.round(m.need()))); if (m.W - m.t > m.lk) return false;
      const cg = e._cg; e.mv = null; e.st = 'walk'; LK = m.lk; let ok = false; try { ok = m.go(); } catch (x) { console.warn('chg', e.type, x); } finally { LK = 0; }
      if (!ok || !e.mv) { finish(e); return false; } e.mv.q0 = m.q1; e.mv.pz = 0; if (cg) cg.n = G.t - cg.t + e.mv.W; return false; } };
  /* 這一招要不要停一下：回傳從起手到打下去共幾格（0＝不用） */
  const spell = k => !/spin|leap|melee|charge|combo|bite|roll|grab|rope/.test(k);
  function holdT(e, m) { if (CQ.P[m.k]) return CQ.P[m.k]; if (!/^(ys|vp|ol)_/.test(m.k) || m.k === 'ys_xc' || m.k === 'ys_collapse') return 0; let L = 0; for (const t of W) if (t.e === e && !t.basic) L = Math.max(L, t.k === 'lane' ? Math.hypot(t.x1 - t.x0, t.y1 - t.y0) : t.r * 2); return L < CQ.BIG * HH() * S(e.y) ? 0 : m.glide || !spell(m.k) ? 60 : 90; }
  function holdOn(e, m) { const T = holdT(e, m); m.pz = T ? Math.max(12, T - m.W) : 0; if (!m.pz) return; m.pzS = T > 60; m.pzA = m.glide ? 1 : Math.round(m.W * (/leap|lunge/.test(m.k) ? 0.38 : 0.7)); for (const t of W) if (t.e === e) t.life += T - m.W; }
  function hold(e, m) { if (!m.pzF) { m.pzF = 1; const M = MF(), w = bodyR(e) * (m.pzS ? 1.5 : 1.7) / (HH() * S(e.y)); if (M) M.run(e, 1, X => { const k = w / (X.zz || 1); if (m.pzS) { const th = BXP(e); for (let i = 0; i < 2; i++) X.g('ngB2', e.x, e.y, k * (1 + i * 0.25), { p: th, life: 30, wt: i * 14, s0: 0.25, sd: 16, a: 0.85 }); } else X.b('eDust', e.x, e.y + 2, k, { life: 34, a: 0.9, s0: 0.6, sd: 14 }); }); else dust(e.x, e.y); }
    if (e.flash > 0) e.flash--; if (m.pzS && m.pz > 20) { const A9 = m.k === 'boom' ? ['x', 'y'] : m.k === 'sigilS' ? ['tx', 'ty'] : null; if (A9) { m[A9[0]] = H.x; m[A9[1]] = H.y; for (const t of W) if (t.e === e) { t.x = H.x; t.y = H.y; } if (Math.abs(H.x - e.x) > 4) e.face = Math.sign(H.x - e.x); } }   /* 法陣、地爆：打下去前半秒才定在哪裡 */
    m.pz--; }
  const BXP = e => (G.DATA['436_tk_skillcards']['B.T'][stbOf(e)] || {}).p || 'dark';   /* 氣的顏色：照這種妖怪的屬性 */
  /* ======================= r3.270.0：各類型新招＋精英加招 ======================= */
  const PX = (u, n, o) => G.AFX && G.AFX.play(u, n, o), NM2 = () => G.NORM2 || {};
  function swing(e, n, second, mul) { if (G.SFX) G.SFX.land(e, { kd: /blunt/.test(n) ? '重揮' : '揮' }); const k = HH() * S(e.y) * Math.min(1.8, e.ratio || 1), ang = second ? -0.75 : 0.55;
    PX('fx_common', n, { x: e.x + e.face * k * 0.55, y: e.y - k * 0.45, size: k * 1.4 * (mul || 1), by: 'w', flip: e.face < 0, ang: e.face < 0 ? -ang : ang, tpf: 3 }); }
  Object.assign(MV, {
    /* 雜兵：二連斬（X 字） */
    x2cut: { ok: (e, d) => d < 1.5, start(e) { const k = HH() * S(e.y), Wf = wk(e, 40); begin(e, 'x2cutS', Wf); const cx = e.x + e.face * k * 0.7; e.mv.cx = cx; circ(e, cx, e.y, k * 0.6, Wf); e._m1 = G.t + cd2(e, 330); } },
    x2cutS: { step(e, m) { const k = HH() * S(e.y); if (m.t === m.W + 12) { if (Math.abs(H.x - e.x) > 4) e.face = Math.sign(H.x - e.x); e.t = 0; e.hm = 30 * TK; m.cx = e.x + e.face * k * 0.7; }
        if (m.t === m.W || m.t === m.W + 42) { swing(e, 'weapon_cut_b', m.t > m.W); if (inCirc(m.cx, e.y, k * 0.6)) hurt(e, 0.9, 0.2); } return m.t > m.W + 60; } },
    /* 雜兵精英：重劈 */
    heavy: { ok: (e, d) => d < 1.7, start(e) { const k = HH() * S(e.y), Wf = wk(e, 52); begin(e, 'heavyS', Wf); e.mv.cx = e.x + e.face * k * 0.8; circ(e, e.mv.cx, e.y, k * 0.85, Wf); } },
    heavyS: { step(e, m) { const k = HH() * S(e.y); if (m.t === m.W) { swing(e, 'weapon_blunt_a', 0, 1.5); dust(m.cx, e.y); G.SC.shake = Math.max(G.SC.shake || 0, 5); if (inCirc(m.cx, e.y, k * 0.85)) hurt(e, 1.5, 0.6); } return m.t > m.W + 26; } },
    /* 群聚：撲咬（精英：連撲＝再撲一次） */
    pounce: { ok: (e, d) => d > 1.1 && d < 3, start(e, rep) { const k = HH() * S(e.y), Wf = wk(e, 36); begin(e, 'pounceS', Wf, { rep: rep ? 1 : 0 }); aimP(e, e.mv, k); e._m1 = G.t + cd2(e, 300); } },
    pounce2: { ok: (e, d) => d > 1.1 && d < 3, start(e) { MV.pounce.start(e, 1); e._m3 = G.t + 540; } },
    pounceS: { step(e, m) { const k = HH() * S(e.y);
        const pn = m.pn || (m.pn = NF(Math.hypot(m.x1 - m.sx, m.y1 - m.sy), e.y, 0.8));   /* r3.289.0：撲擊原本 12 格衝完（約主角跑速 8 倍），改成跑速 ×0.8 */
        if (m.t > m.W && m.t <= m.W + pn) { const q = (m.t - m.W) / pn; glide(e, m, m.sx + (m.x1 - m.sx) * q, m.sy + (m.y1 - m.sy) * q, Math.hypot(m.x1 - m.sx, m.y1 - m.sy), pn); }
        if (m.t === m.W + pn) { swing(e, 'weapon_claw_b', m.rep === 2); if (inCirc(e.x, e.y, k * 0.7)) hurt(e, 1.0, 0.3); }
        if (m.rep === 1 && m.t === m.W + pn + 28) { m.rep = 2; aimP(e, m, k); m.pn = 0; m.v = 0; m.W = m.t + 18; e.t = 0; }
        return m.t > m.W + pn + 18 && m.rep !== 1; } },
    /* 突擊：回身斬（精英：三連突） */
    turncut: { ok: (e, d) => d < 1.3, start(e) { const k = HH() * S(e.y), Wf = wk(e, 34); begin(e, 'turnS', Wf); circ(e, e.x, e.y, k * 0.85, Wf); e._m2 = G.t + cd2(e, 300); } },
    turnS: { step(e, m) { const k = HH() * S(e.y); if (m.t === m.W) { e.face = -e.face; swing(e, 'weapon_cut_a', 0, 1.3); e.face = -e.face; swing(e, 'weapon_cut_a', 1, 1.3); if (inCirc(e.x, e.y, k * 0.85)) hurt(e, 1.0, 0.3); } return m.t > m.W + 22; } },
    tri: { ok: (e, d) => d < 2.6, start(e) { const k = HH() * S(e.y), Wf = wk(e, 40), a = Math.atan2(H.y - e.y, H.x - e.x), L = k * 2.2; begin(e, 'triS', Wf, { x1: e.x + Math.cos(a) * L, y1: e.y + Math.sin(a) * L * 0.6, a }); lane(e, e.x, e.y, e.mv.x1, e.mv.y1, k * 0.6, Wf); e._m3 = G.t + 540; } },
    triS: { step(e, m) { const k = HH() * S(e.y); for (const t of [m.W, m.W + 30, m.W + 60]) if (m.t === t) { if (G.SFX) G.SFX.land(e, { kd: '刺' }); if (t > m.W) { e.t = 0; e.hm = 10 * TK; }
          PX('fx_common', 'weapon_thrust_b', { x: (e.x + m.x1) / 2, y: (e.y + m.y1) / 2 - k * 0.45, size: k * 2.2, by: 'w', ang: Math.atan2((m.y1 - e.y), m.x1 - e.x) * (e.face < 0 ? -1 : 1), flip: e.face < 0, tpf: 2 }); if (inLane(e.x, e.y, m.x1, m.y1, k * 0.6)) hurt(e, 0.7, 0.15); }
        return m.t > m.W + 76; } },
    /* 重甲精英：震地（碎石噴飛） */
    equake: { ok: (e, d) => d < 1.8, start(e) { const k = HH() * S(e.y), Wf = wk(e, 50); begin(e, 'equakeS', Wf); circ(e, e.x, e.y, k * 1.4, Wf); e._m3 = G.t + 600; } },
    equakeS: { step(e, m) { const k = HH() * S(e.y) * Math.min(1.6, e.ratio || 1); if (m.t === m.W) { if (NM2().crack) NM2().crack(e.x, e.y, k * 2.2, 'fx_crack_m'); if (NM2().debris) NM2().debris(e.x, e.y, k, 12); G.SC.shake = Math.max(G.SC.shake || 0, 6); if (inCirc(e.x, e.y, HH() * S(e.y) * 1.4)) hurt(e, 1.3, 0.5); } return m.t > m.W + 26; } },
    /* 遠程精英：三連射（扇形三箭） */
    tri3: { ok: (e, d) => d > 2 && d < 4.5 && scr(e), start(e) { const k = HH() * S(e.y), Wf = wk(e, 46), a = Math.atan2(H.y - e.y, H.x - e.x), L = k * 6, P = [-0.25, 0, 0.25].map(o => [e.x + Math.cos(a + o) * L, e.y + Math.sin(a + o) * L * 0.6]);
        begin(e, 'tri3S', Wf, { P }); for (const q of P) lane(e, e.x, e.y, q[0], q[1], k * 0.25, Wf); e._m3 = G.t + 540; } },
    tri3S: { step(e, m) { const k = HH() * S(e.y); if (m.t === m.W) { let hit = 0; for (const q of m.P) { const sx = e.x, sy = e.y - k * 0.5, dx = q[0] - sx, dy = q[1] - k * 0.5 - sy, an = Math.atan2(dy, dx);
            PX('x2_core', 'fx_arrow_f', { at: u => u > 16 ? null : [sx + dx * u / 16, sy + dy * u / 16, an], size: k * 0.8, by: 'w', tpf: 4, loop: 6 }); if (!hit && inLane(e.x, e.y, q[0], q[1], k * 0.35)) { hit = 1; hurt(e, 0.8); } } } return m.t > m.W + 20; } },
    /* 術士精英：法陣（指定地點落下） */
    sigil: { ok: (e, d) => d < 4.5 && scr(e), start(e) { const k = HH() * S(H.y), Wf = wk(e, 54); begin(e, 'sigilS', Wf, { tx: H.x, ty: H.y }); circ(e, H.x, H.y, k * 0.9, Wf); e._m3 = G.t + 600; } },
    sigilS: { step(e, m) { const k = HH() * S(m.ty); if (m.t === m.W) { if (BXF('sigil', e, { x: m.tx, y: m.ty, w: k * 1.8, life: 34 })) BXF('impact', e, { x: m.tx, y: m.ty, w: k * 1.5, own: 1 }); else { PX('x2_core', 'fx_sigil_onmyo', { x: m.tx, y: m.ty, size: k * 2, by: 'w', sy: 0.45, tpf: 4, layer: 'g' }); PX('fx_common', 'skill_dark_strike_a', { x: m.tx, y: m.ty, size: k * 1.4, by: 'h', anc: 'b', tpf: 3 }); } if (inCirc(m.tx, m.ty, k * 0.9)) hurt(e, 1.2); } return m.t > m.W + 20; } },
    /* 巨體精英：連踩（震地兩次） */
    stomp2: { ok: (e, d) => d < 2.4, start(e) { const k = HH() * S(e.y), Wf = wk(e, 54); begin(e, 'stomp2S', Wf); circ(e, e.x, e.y, k * 1.6, Wf); e._m3 = G.t + 600; } },
    stomp2S: { step(e, m) { const k = HH() * S(e.y), kk = k * Math.min(1.8, e.ratio || 1), RR = m.R || k * 1.6; if (m.t === m.W + 18) circ(e, e.x, e.y, RR, 30);
        if (m.t === m.W || m.t === m.W + 48) { if (G.SFX) G.SFX.land(e, { kd: '砸', r: k * 1.6 }); if (m.t > m.W) { e.t = 0; } if (NM2().crack) NM2().crack(e.x, e.y, kk * 2.4, 'fx_crack_glow_l'); if (NM2().debris) NM2().debris(e.x, e.y, kk, 14); G.SC.shake = Math.max(G.SC.shake || 0, 7); if (inCirc(e.x, e.y, RR)) hurt(e, 1.2, 0.5); }
        return m.t > m.W + 70; } } });
  function aimP(e, m, k) { m.sx = e.x; m.sy = e.y; const a = Math.atan2(H.y - e.y, H.x - e.x), L = Math.max(0, Math.hypot(H.x - e.x, H.y - e.y) - k * 0.4); m.x1 = e.x + Math.cos(a) * L; m.y1 = e.y + Math.sin(a) * L; if (Math.abs(H.x - e.x) > 4) e.face = Math.sign(H.x - e.x); lane(e, e.x, e.y, m.x1, m.y1, k * 0.5, 30); }
  const KIT3 = { grunt: 'heavy', swarm: 'pounce2', assault: 'tri', armor: 'equake', ranged: 'tri3', spirit: 'sigil', giant: 'stomp2' };
  /* 每類：[招式 1, 招式 2]；null＝原本近戰 */
  const KIT = { swarm: ['pounce', 'pack'], grunt: ['x2cut', 'stepcut'], assault: ['dash', 'turncut'], ranged: [null, 'lob'], spirit: ['orb', 'burst'], armor: ['sweep', 'bash'], giant: ['stomp', 'ram'] };
  /* r3.112.0：重甲正面受傷 −30%、輕攻擊不硬直；巨體完全不硬直 */
  (function hkDm() { if (!G.damageOni) return G.WAIT(hkDm, 50); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (!e || skip(e) || (e._fc !== 'armor' && e._fc !== 'giant' && !e._cg)) return d0.apply(this, arguments); const cg = e._cg, mv0 = e.mv;
      const st = e.st, t = e.t, src = (opt && opt.party && opt.party.x !== undefined) ? opt.party : H; let m = mult; if (e._fc === 'armor' && Math.sign(src.x - e.x) === e.face) m *= 0.7;
      const r = d0.call(this, e, m, big, fc, opt); if (e.st === 'hurt' && st !== 'hurt' && e.hp > 0 && (cg || e._fc === 'giant' || !big)) { e.st = st; e.t = t; if (cg) e.mv = mv0; else e.kb = (e.kb || 0) * 0.2; } if (cg && e.hp > 0 && G.GROW && G.GROW.cgCut && G.GROW.cgCut(opt)) { e.stun = Math.max(e.stun || 0, 45); e._psn = e.stun; } return r; }; })();   /* 聚氣中：照樣被推開，但不會斷（破氣 5 級：普攻最後一擊能斷） */
  /* r3.197.0：敵人招式改用手繪素材（原本近戰沒有特效、法球／地爆／震波是漸層色塊）。素材第一次用到才下載；沒載好的那一次維持舊畫法 */
  const AX = () => G.AFX, CLAW = /raiju|inugami|hihi|kasha|nue|wani|neko|kumo|okami|gaki|kappa|kodama|karasu|kitsune|itsumade|ningyo|mizuchi|kuma|ushioni/;
  /* 近戰揮擊：獸類＝爪痕；其餘＝橫掃弧光。big＝重甲橫掃 */
  /* r3.266.1：爪痕／斬光改成八方向——用出招時鎖定的方向（命中判定同一個向量）算位置與角度；畫面上下被壓扁 0.6，角度限制在 ±50° 內 */
  function meleeFx(e, big, x, y) { if (G.SFX) G.SFX.land(e, { kd: big ? '重揮' : e.mv ? '揮' : '', basic: 1 }); const A2 = AX(); if (!A2) return; const k = HH() * S(e.y) * Math.min(1.8, e.ratio || 1), a = e.mv && e._atkA !== undefined && Math.sign(Math.cos(e._atkA)) === (e.face < 0 ? -1 : 1) ? e._atkA : Math.atan2((H.y - e.y) * 0.5, e.face < 0 ? -Math.abs(H.x - e.x) - 1 : Math.abs(H.x - e.x) + 1), ca = Math.cos(a), sa = Math.sin(a);
    const v = Math.atan2(sa * 0.6, Math.abs(ca)), vv = Math.max(-0.87, Math.min(0.87, v)), fl = ca < 0, ang = vv;
    const px = x === undefined ? e.x + ca * k * 0.55 : x, py = (y === undefined ? e.y + sa * k * 0.33 : y) - k * 0.5;
    const EL = G.YSK && G.YSK.ELFX; if (EL && EL.melee && EL.melee(e, big, px, py, ang, fl, CLAW.test(e.type || '') && !big ? 'claw' : ({ grunt: 'cut', swarm: 'claw', assault: 'thrust', armor: 'blunt' })[e._fc] || 'arc')) return;   /* r3.571.0：普攻改 Gemini 單格圖（205 ELFX.melee），失敗才用舊圖 */
    if (CLAW.test(e.type || '') && !big) A2.play('fx_common', 'weapon_claw_a', { x: px, y: py, size: k * 1.1, flip: fl, ang, tpf: 3, hold: 1 });
    else if (!big && CFX[e._fc]) A2.play('fx_common', CFX[e._fc], { x: px, y: py, size: k * 1.4, by: 'w', flip: fl, ang, tpf: 3, hold: 1 });   /* r3.270.0：依類型用選定的普攻特效 */
    else A2.play('b_mb_benkei', 'benkei_sweep_arc', { x: px, y: py + k * 0.1, size: k * (big ? 2.5 : 1.7), by: 'w', flip: fl, ang, tpf: 3, hold: 1 }); }
  const CFX = { grunt: 'weapon_cut_a', swarm: 'weapon_claw_a', assault: 'weapon_thrust_a', armor: 'weapon_blunt_a' };
  function shock(x, y, r, e) { if (G.SFX) G.SFX.land(e, { kd: '砸', x, y, r }); const VX = G.VX; G.SC.shake = Math.max(G.SC.shake || 0, 7); if (BXF('nquake', e, { x, y, r: r / (HH() * S(y)) }, 'earth')) return true;   /* 裂地＋揚塵，大小＝紅圈 */ dust(x - r * 0.4, y); dust(x + r * 0.4, y); if (G.ICO && G.ICO.burst) G.ICO.burst({ x, y }, 'fxp_rock_chip', 6, { z: 0.2 });
    if (AX() && AX().play('b_ibaraki', 'ibaraki_shock_wave', { x, y, size: u => r * (1.9 + u * 0.05), by: 'w', layer: 'g', tpf: 4 })) return;   /* 重踩震波＝茨木的手繪衝擊波 */
    if (VX && VX.custom) VX.custom((q, c) => { const u = q.t / q.life, R = r * (0.3 + u * 0.9), a = (1 - u) * 0.8; c.save(); c.translate(x, y); c.scale(1, 0.42);
      const g = c.createRadialGradient(0, 0, R * 0.55, 0, 0, R); g.addColorStop(0, 'rgba(255,170,60,0)'); g.addColorStop(0.7, `rgba(255,170,60,${a * 0.55})`); g.addColorStop(0.88, `rgba(255,220,150,${a})`); g.addColorStop(1, 'rgba(255,150,40,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 6.283); c.fill(); c.restore(); }, 24, 'o'); }
  /* r3.289.0：突進類（拉近距離的招）——要先追 1.5 秒、每 0.5 秒擲一次 35%、全場同時只有 1 隻在突進 */
  const GAP = new Set(['pack', 'pounce', 'pounce2', 'dash', 'stepcut', 'bash', 'ram']), GAPM = new Set(['leap', 'pounceS', 'run', 'cut', 'shove', 'charge']);
  const gapBusy = () => G.E.some(o => o.mv && GAPM.has(o.mv.k) && o.st !== 'dead');
  function gapOk(e, k) { if (!GAP.has(k)) return true; if (!e._seenT || G.t - e._seenT < 90) return false; if (gapBusy()) return false;
    if (G.t >= (e._rollT || 0)) { e._rollT = G.t + 30; e._roll = Math.random() < 0.35; } return !!e._roll; }
  function tryMove(e) { if (e._rq && H.hp > 0) { e._rq = 0; MV.stomp2.start(e); e.mv.R = HH() * S(e.y) * 2.4; for (const t of W) if (t.e === e) t.r = e.mv.R; return true; }   /* 狂暴：先震開 */ if (G.SLOT && !G.SLOT.can(e, H)) return false;   /* r3.470.0：出手名額。這裡只看有沒有空位，真的出招才佔（原本走過來的路上每格都在佔，排在後面的永遠等不到，一整排不出手） */
    const r = pick(e); if (r && G.SLOT) G.SLOT.ok(e, H); return r; }
  function pick(e) { if (H.hp > 0 && G.XC && G.XC.tryX(e, dist(e))) return true;   /* r3.877.0：加招（205） */ if (H.hp > 0 && G.YSK && G.YSK.tryS(e, dist(e))) return true;   /* r3.314.0：新版妖怪圖的專屬技能（205_yskill） */
    const kit = KIT[e._fc]; if (!kit || H.hp <= 0) return false; const d = dist(e);
    const k2 = kit[1], k1 = kit[0];
    const k3 = el(e) && KIT3[e._fc]; if (k3 && G.t >= (e._m3 || e._m2i || 0) && MV[k3].ok(e, d) && gapOk(e, k3)) { MV[k3].start(e); return true; }   /* r3.270.0：精英加招 */
    if (k2 && G.t >= (e._m2 || e._m2i || 0) && MV[k2].ok(e, d) && gapOk(e, k2)) { MV[k2].start(e); return true; }
    if (k1 && G.t >= (e._m1 || 0) && MV[k1].ok(e, d) && gapOk(e, k1)) { MV[k1].start(e); return true; }
    return false; }
  /* ---------- 箭雨、法球、爆裂（程式繪製：漸層柔邊，不畫外框線） ---------- */
  function fall(x, y, n, k) { const VX = G.VX; if (!VX || !VX.custom) return; for (let i = 0; i < 3; i++) { const ox = rnd(-0.15, 0.15) * k, dl = i * 2;
      VX.custom((q, c) => { if (q.t < dl) return; const u = Math.min(1, (q.t - dl) / (n - dl)), z = (1 - u) * k * 2.2; if (G.AFX && z > 2) G.AFX.fr('b_mb_ise', 'ise_yoshimori_arrow_trail', 1 + Math.floor(q.t / 3) % 2, x + ox, y - z - k * 0.75, { size: k * 1.5, by: 'w', ang: 1.5708, a: 0.85 });   /* r3.200.0：箭雨的箭放大、拖光痕 */ if (G.AFX && G.AFX.fr('x2_core', 'fx_arrow_s', 0, x + ox, y - z - k * 0.42, { size: k * 0.95, by: 'w', ang: 1.5708 })) return;   /* r3.199.0：箭雨的箭＝手繪箭矢 */ c.save(); c.translate(x + ox, y - z); c.rotate(1.5708); if (VX.arrow2) VX.arrow2(c, k * 0.55, '', false); c.restore(); }, n, 'o'); } }
  /* r3.790.0：妖怪遠程彈種——圖＝fx_foeorb（各頭目飛行彈剪成的小圖集，tools/pack_foeorb.py）
     p＝可用招式：line 直射／fan3 扇形三連／seek 慢速追蹤（前 1.5 秒會轉彎）／lob 拋物落點（地上先出圈）／pierce 貫穿快彈
     r＝圖的朝向：dir 依飛行方向轉／tail 火焰尾巴拖在後面／spin 自轉／up 不轉；hit＝落地或命中時播的圖 */
  const STY = G.DATA['139_foeai'].STY;
  const STY_T = [[/kitsune|kyubi|yokyubi|kuda/, 'fox'], [/tengu|feilian/, 'fan'], [/jiufeng|cockatrice|karasu|harpy|feiyi|stymph/, 'feather'], [/jorogumo|kumo/, 'net'],
    [/isoonna|ningyo|shen\b|shen_|fuzhu|umibozu|kappa|siren/, 'water'], [/hanba|zhuyin|yamauba|kasha|chochin/, 'fire'], [/gorgon|huashe|sunakake|fuhai/, 'poison'],
    [/yukionna|yuki/, 'ice'], [/biwa|domeki|yushiqie|maikubi/, 'needle'], [/doma|kurofu|onmyo|miko|shikigami|gensaku|volva/, 'talisman'], [/onryo|banshee|rokuro|aoandon|baku|kodama|konaki|bride|villager/, 'wisp']];
  const FEL = { fire: 'fire', ice: 'ice', wind: 'fan', holy: 'talisman', thunder: 'needle' };
  const styOf = e => e._sty || (e._sty = (STY_T.find(r => r[0].test(e.type || '')) || [])[1] || FEL[e.fel] || 'dark');
  function orb(e, a, o) { o = o || {}; const k = HH() * S(e.y), pt = o.pt || 'line', st = styOf(e); if (G.SFX) G.SFX.land(e, { kd: '放', el: STE[st] || 'dark' }); const x0 = e.x + e.face * k * 0.3;
    const q = { e, tg: H, x: x0, y: e.y, z: k * 0.6, a, sp: k * 0.04 * (pt === 'pierce' ? 2 : pt === 'seek' ? 0.7 : 1), t: 0, life: pt === 'pierce' ? 120 : pt === 'seek' ? 230 : 200, atk: Math.round(e.atk * (o.m || 1)), tr: [], pt, st };
    if (pt === 'lob') { q.x0 = x0; q.y0 = e.y; q.tx = o.tx; q.ty = o.ty; q.life = 42; q.lr = k * 0.5; } ORB.push(q); }
  /* 新特效庫（436 BX）：法球命中、地爆、符陣照彈種的屬性畫；圖還沒到才用下面的舊圖 */
  const STE = { fox: 'fox', wisp: 'fox', fan: 'wind', feather: 'wind', net: 'beast', water: 'water', fire: 'fire', poison: 'poison', needle: 'steel', ice: 'ice', dark: 'dark', talisman: 'paper' }, STB = [[/bride/, 'rose'], [/kodama|mandrake|treant/, 'leaf'], [/konaki/, 'earth'], [/baku|vp_/, 'dark'], [/onmyo|doma|gensaku/, 'seal']], stbOf = e => e._stb || (e._stb = (STB.find(r => r[0].test(e.type || '')) || [])[1] || STE[styOf(e)] || 'dark'),   /* 地爆、符陣：先看這種妖怪本身，再看彈種 */
    BXF = (sh, e, o, el) => { const B = G.BOSS; return !!(e && B && B.mz && B.mz(sh, e, Object.assign({ gy: o.y }, o), null, el ? el : sh === 'impact' && !o.own ? STE[styOf(e)] || 'dark' : stbOf(e))); };
  function hitFx(o, x, y, k) { if (G.SFX) G.SFX.land(o.e, { kd: '著', el: STE[o.st] || 'dark', x, y }); if (BXF('impact', o.e, { x, y, w: k * 1.15 })) { G.SC.shake = Math.max(G.SC.shake || 0, 3); return; } const s = STY[o.st] || STY.dark; if (s.hit && AX() && AX().play('fx_foeorb', s.hit, { x, y, size: k * (s.hit === 'ice' ? 0.9 : 0.75), by: 'h', anc: 'b', tpf: 3, tint: s.tint })) { G.SC.shake = Math.max(G.SC.shake || 0, 3); return; } boomFx(x, y, k * 0.3); }
  function boomFx(x, y, r, e) { if (G.SFX && e) G.SFX.land(e, { kd: '術', el: stbOf(e), x, y, r }); const VX = G.VX; G.SC.shake = Math.max(G.SC.shake || 0, 4); if (BXF('zone', e, { x, y, r: r / (HH() * S(y)) })) return; if (G.ICO && G.ICO.burst) G.ICO.burst({ x, y }, 'fxp_talisman', 5, { z: 0.2 });
    if (AX() && AX().play('b_doma', 'domac_devouring_domain_fx', { x, y, size: r * 3, by: 'w', anc: [0.5, 0.8], tpf: 3 })) return;   /* 地爆＝道摩的手繪咒域 */
    if (VX && VX.custom) VX.custom((q, c) => { const u = q.t / q.life, R = r * (0.5 + u * 0.8), a = (1 - u) * 0.85; c.save(); c.translate(x, y); c.scale(1, 0.42); c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, `rgba(235,210,255,${a})`); g.addColorStop(0.45, `rgba(170,90,255,${a * 0.7})`); g.addColorStop(1, 'rgba(90,30,160,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 6.283); c.fill(); c.restore();
      c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const an = i * 1.2566 + q.t * 0.05, hx = x + Math.cos(an) * r * 0.5 * u, hy = y - u * r * 1.2 - i * 3; const g2 = c.createRadialGradient(hx, hy, 0, hx, hy, r * 0.25); g2.addColorStop(0, `rgba(210,160,255,${a * 0.8})`); g2.addColorStop(1, 'rgba(120,50,200,0)'); c.fillStyle = g2; c.beginPath(); c.arc(hx, hy, r * 0.25, 0, 6.283); c.fill(); } c.restore(); }, 26, 'o'); }
  function orbStep() { for (let i = ORB.length - 1; i >= 0; i--) { const o = ORB[i]; o.t++; /* r3.213.0：直射照發射時瞄準的方向直飛；r3.790.0：追蹤彈只在前 90 格慢慢轉彎、拋物彈落地才判定 */
      const T = o.tg && o.tg !== G.H && o.tg.st !== 'down' && o.tg.hp > 0 ? o.tg : G.H;   /* r3.289.0：瞄準夥伴的法球打夥伴 */
      const hurt = () => { G.RE9 = [o.e, { kd: '著', el: STE[o.st] || 'dark' }]; try { if (T === G.H) G.hurtHero(o.atk, o.x); else if (G.PARTY) G.PARTY.hurt(T, o.atk, o.x, o.e); } finally { G.RE9 = null; } };
      if (o.pt === 'lob') { const u = o.t / o.life, k = HH() * S(o.ty); o.x = o.x0 + (o.tx - o.x0) * u; o.y = o.y0 + (o.ty - o.y0) * u; o.z = k * 0.6 * (1 - u) + Math.sin(u * Math.PI) * k * 1.6;
        if (o.t >= o.life) { if (T.hp > 0 && Math.hypot(T.x - o.tx, (T.y - o.ty) * 1.6) < o.lr) hurt(); hitFx(o, o.tx, o.ty, k); ORB.splice(i, 1); } continue; }
      if (o.pt === 'seek' && o.t < 90 && T.hp > 0) { const want = Math.atan2((T.y - o.y) / 0.6, T.x - o.x); let d = want - o.a; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; o.a += Math.max(-0.03, Math.min(0.03, d)); }
      o.x += Math.cos(o.a) * o.sp; o.y += Math.sin(o.a) * o.sp * 0.6; o.tr.push([o.x, o.y]); if (o.tr.length > 8) o.tr.shift(); const k = HH() * S(o.y);
      if (!o.hit && Math.abs(T.x - o.x) < k * 0.28 && Math.abs(T.y - o.y) < 20 && T.hp > 0) { hurt(); if (o.pt === 'pierce') { o.hit = 1; continue; } hitFx(o, o.x, o.y, k); ORB.splice(i, 1); continue; }
      if (o.t > o.life || !SC.walkable(o.x, o.y)) { if (o.t <= o.life) hitFx(o, o.x, o.y, k * 0.8); ORB.splice(i, 1); } } }
  function orbDraw() { const c = G.ctx; for (const o of ORB) { const k = HH() * S(o.y), R = k * 0.13, a = Math.min(1, (o.life - o.t) / 15);
      const sy = STY[o.st] || STY.dark, va = Math.atan2(Math.sin(o.a) * 0.6, Math.cos(o.a)), R2 = AX() && AX().rec('fx_foeorb', sy.a), nf = R2 ? R2[1].f.length : 1, fi = sy.a === 'dark' ? (o.t < 4 ? 0 : 1 + Math.floor(o.t / 5) % 2) : Math.floor(o.t / 4) % nf;
      const vang = o.pt === 'lob' ? Math.atan2(o.ty - o.y0, o.tx - o.x0) : va, op = sy.r === 'dir' ? { ang: Math.cos(vang) < 0 ? Math.PI - vang : vang, flip: Math.cos(vang) < 0 } : sy.r === 'tail' ? { ang: vang + Math.PI * 1.5 } : sy.r === 'spin' ? { ang: o.t * 0.15 } : { flip: Math.cos(vang) < 0 };
      if (R2 && AX().fr('fx_foeorb', sy.a, fi, o.x, o.y - o.z, Object.assign({ size: k * sy.sz * (o.pt === 'pierce' ? 1.15 : 1), a, tint: sy.tint }, op))) { c.save(); c.fillStyle = `rgba(30,10,40,${0.18 * a})`; c.beginPath(); c.ellipse(o.x, o.y, R * 1.2, R * 0.4, 0, 0, 6.283); c.fill(); c.restore(); continue; }   /* r3.790.0：彈種圖 */
      if (AX() && AX().fr('b_omagatsuhi', 'omagatsuhi_dark_orb', o.t < 4 ? 0 : 1 + Math.floor(o.t / 5) % 2, o.x, o.y - o.z, { size: k * 0.8, flip: Math.cos(o.a) < 0, a })) { c.save(); c.fillStyle = `rgba(30,10,40,${0.18 * a})`; c.beginPath(); c.ellipse(o.x, o.y, R * 1.2, R * 0.4, 0, 0, 6.283); c.fill(); c.restore(); continue; }   /* 法球＝大禍津日的手繪黑球 */
      c.save(); c.globalCompositeOperation = 'lighter';
      o.tr.forEach((p, i) => { const f = (i + 1) / o.tr.length, rr = R * (0.4 + 0.6 * f); const g = c.createRadialGradient(p[0], p[1] - o.z, 0, p[0], p[1] - o.z, rr); g.addColorStop(0, `rgba(190,120,255,${0.35 * f * a})`); g.addColorStop(1, 'rgba(110,40,200,0)'); c.fillStyle = g; c.beginPath(); c.arc(p[0], p[1] - o.z, rr, 0, 6.283); c.fill(); });
      const pu = 1 + 0.15 * Math.sin(o.t * 0.4), g = c.createRadialGradient(o.x, o.y - o.z, 0, o.x, o.y - o.z, R * 1.8 * pu); g.addColorStop(0, `rgba(250,235,255,${a})`); g.addColorStop(0.3, `rgba(190,110,255,${0.9 * a})`); g.addColorStop(1, 'rgba(100,30,190,0)');
      c.fillStyle = g; c.beginPath(); c.arc(o.x, o.y - o.z, R * 1.8 * pu, 0, 6.283); c.fill(); c.restore();
      c.save(); c.fillStyle = `rgba(30,10,40,${0.18 * a})`; c.beginPath(); c.ellipse(o.x, o.y, R * 1.2, R * 0.4, 0, 0, 6.283); c.fill(); c.restore(); } }
  /* ---------- 術士保持距離（不瞬移） ---------- */
  function kite(e) { if (e.st !== 'walk' || e.delay > 0 || e.stun > 0 || H.hp <= 0) return false; const d = dist(e); if (d < 1.3 || d > 8) return false;
    e.t++; if (e.flash > 0) e.flash--; G.KBX(e); if (G.enemyDebStep) G.enemyDebStep(e);
    const dx = H.x - e.x, dy = H.y - e.y, sp = (e._csp || 1) /* r3.295.0 緩速改由 197_slow 整體放慢 */; if (Math.abs(dx) > 4) e.face = Math.sign(dx);
    if (d < 2.8) { const nx = e.x - Math.sign(dx || 1) * 0.9 * sp; if (SC.walkable(nx, e.y)) e.x = nx; } else if (d > 5.5) { const nx = e.x + Math.sign(dx) * 0.9 * sp; if (SC.walkable(nx, e.y)) e.x = nx; }
    if (Math.abs(dy) > 10) { const ny = e.y + Math.sign(dy) * 0.45 * sp; if (SC.walkable(e.x, ny)) e.y = ny; } return true; }
  /* ---------- 接上 oniStep ---------- */
  /* r3.885.0：用一般妖怪放大做的頭目（第 2 章蛟幼體、嵐丸殘影、旱魃、世界首領…）以前整個跳過出招，只會普攻、也不會把人打退。
   * 現在跟精英一樣有自己的技能、共用招、加招（含大招），一樣兩段狂暴（70%、30%），打中重一級、會震飛 */
  const MB = G.MBOSS = e => !!(e && e.boss && !e.bb && !e.enc && !e.kz && !e._rg && !e.ally && !e.hw7 && !e.doll && !e.train && e.type && G.enemyUnit(e.type));
  const skip = e => !e || e.bb || (e.boss && !MB(e)) || e.kz || e.train || e.doll;
  /* r3.289.0：被夥伴嘲諷中（鎖定目標是夥伴）→ 招式的瞄準、距離、命中都對那位夥伴 */
  const tgt = e => { const P = G.PARTY, T = e.tgO; return P && P.list && T && T !== G.H && e.tgT > 0 && T.st !== 'down' && (P.list.includes(T) || T.lure) ? T : G.H; };   /* r3.796.0：T.lure＝任務要保護的對象（356） */
  /* r3.289.0：要先「發現」主角才開始追：6 個身高內、被打到、波次／任務敵人一出來就算；進圖頭 1.5 秒不出招 */
  let enT = 0; (function hkEn() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hkEn, 50); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { enT = G.t; return en0.apply(this, arguments); }; })();
  function seen(e) { if (e._seenT) return true; if (!e._bornT) { e._bornT = G.t; e._sns = 240 + Math.random() * 360; }   /* r3.596.0：出現 4～10 秒後，遠處的也會察覺主角、照尋路走過來（原本 6 個身高外一直在原地晃） */
    if (e.hwq || e.wv || e.qid || e.hp < e.hpMax || e.flash > 0 || G.t - e._bornT > e._sns || Math.hypot(G.H.x - e.x, (G.H.y - e.y) * 1.6) < HH() * S(e.y) * 6) { e._seenT = G.t; return true; } return false; }
  (function hkO() { if (!G.oniStep || !G.FOES) return G.WAIT(hkO, 50); const os0 = G.oniStep;
    G.oniStep = function (e) { if (skip(e)) return os0.apply(this, arguments);
      if (!seen(e)) { if (e.st === 'walk' && !(e.delay > 0)) { e.t++; if (e.flash > 0) e.flash--; G.KBX(e);
        if (!(G.t < (e._wdT || 0))) { e._wdT = G.t + 90 + Math.random() * 150; e._wd = Math.random() < 0.35 ? null : Math.random() * 6.283; } if (e._wd != null) { const nx = e.x + Math.cos(e._wd) * 0.45, ny = e.y + Math.sin(e._wd) * 0.25; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; if (Math.abs(Math.cos(e._wd)) > 0.2) e.face = Math.sign(Math.cos(e._wd)); } else e._wd = null; } return; } return os0(e); }   /* 還沒發現：慢慢閒晃，不追 */
      if (G.t - enT < 90 && !e.mv) { e._m1 = Math.max(e._m1 || 0, enT + 90); e._m2 = Math.max(e._m2 || 0, enT + 90); e._m3 = Math.max(e._m3 || 0, enT + 90); }
      H = tgt(e); try { return step2(e); } finally { H = G.H; } };
    function step2(e) { if (e._cg && !e.mv) e._cg = null;
      if (!e._fc && G.FOES.initFoe) G.FOES.initFoe(e); if (e._fc === 'assault' && !e._ai) { e._ai = 1; e._dashT = 1e12; } if (!e._ai) { e._ai = 1; e._m2i = G.t + 120 + Math.random() * 180; }
      if (e.mv) { if (e.st !== 'atk' || e.hp <= 0) { finish(e); return os0(e); } const m = e.mv;
        if (e._cg && (e.lz > 0 || e.lzv > 0 || e.stun >= 20)) { finish(e); e.st = 'hurt'; e.t = 0; if (G.GROW && G.GROW.cgBreak) G.GROW.cgBreak(e); return os0(e); }   /* 聚氣被打斷 */
        if (e._cg) spark(e); if (m.pz === undefined) holdOn(e, m); if (m.pz > 0 && m.t >= m.pzA) return hold(e, m);
        e.t++; if (e.flash > 0) e.flash--; m.t++; if (e._cg && m.k !== 'chg' && m.t >= m.W) e._cg = null; const done = MV[m.k].step(e, m); if (m.t === m.W) { m._lw = 1; if (G.SFX) G.SFX.land(e, { el: m.sel }); }   /* 出手時間到：沒有預警圈的招也會響 */ if (done && e.mv === m) finish(e); return; }
      if (e.st === 'walk' && !(e.delay > 0) && !(e.stun > 0) && tryMove(e)) return;
      if (e._fc === 'spirit' && kite(e)) return;
      const r = os0(e);
      /* 原本近戰／遠程單發：開始出手時補上頭目同款預警 */
      if (e.st === 'atk' && !e.mv && e.t <= 1 && e._wk !== e.atkMs + '@' + e._fireT && aimHero(e)) { e._wk = e.atkMs + '@' + e._fireT; const s = S(e.y), k = HH() * s;
        if (e._fc === 'ranged') lane(e, e.x, e.y, H.x, H.y, k * 0.22, 26).basic = 1;
        else { const rr = e.ratio / 1.38, bx = G.bodyX ? G.bodyX(e) : 0, reach = Math.max(54, 104 * Math.min(rr, 1.05)) + bx; circ(e, e.x + e.face * reach * 0.5, e.y, Math.max(k * 0.35, reach * 0.5), Math.max(10, Math.round(e.atkMs * 0.48 / TK))).basic = 1; } }
      if (e.st !== 'atk') e._wk = null;
      return r; } })();
  /* r3.445.0：這一下是不是打主角（合戰：e.kt 有目標且不是主角＝打士兵／建築／本陣；一般：夥伴系統挑的目標不是主角） */
  function aimHero(e) { if ((e.kz || e._rg) && e.kt && !e.kt.hero) return false; if (H !== G.H) return false; const T = e.tgO; if (T && T !== G.H && e.tgT > 0 && T.st !== 'down') return false; return true; }   /* H＝這一步的目標（290 tgt） */
  /* ---------- 每格：預警計時、法球 ---------- */
  (function hkH() { if (!G.heroStep) return G.WAIT(hkH, 50); const hs0 = G.heroStep; G.heroStep = function () {
      for (let i = W.length - 1; i >= 0; i--) { const t = W[i]; t.t++; if (G.SFX && t.t >= t.life && !t.basic && t.e && t.e.hp > 0 && t.e.mv && !(t.e.stun > 0) && !(t.e.mv.t < (t.e.mv.W || 0) - 3)) G.SFX.land(t.e, { x: t.k === 'lane' ? t.e.x : t.x, y: t.k === 'lane' ? t.e.y : t.y, r: t.r, lane: t.k === 'lane', el: t.e.mv.sel, late: t.e.mv._lw && t.e.mv.t > t.e.mv.W + 12 ? 1 : 0 });   /* 紅色預警時間到＝打下去 */ if (t.t >= t.life + (t.e ? 0 : t.hold || 0) || (t.e && (t.e.st === 'dead' || !(t.e.hp > 0) || (t.basic && t.e.st !== 'atk')))) W.splice(i, 1); }
      if (ORB.length) orbStep(); if (H._stn > 0) { H._stn--; return; } return hs0.apply(this, arguments); }; })();   /* r3.112.0：盾擊暈眩＝主角停 0.5 秒 */
  (function hkD() { if (!G.drawLoot) return G.WAIT(hkD, 50); const d0 = G.drawLoot; G.drawLoot = function () { if (W.length) { const u2 = G.ANIM.get('x2_boss'); if (!u2 && G.VX && G.VX.x2) G.VX.x2('x2_boss'); drawAll(u2 && u2.fx && u2.fx.fx_warn_circle ? u2 : null); }
      d0.apply(this, arguments); if (ORB.length) orbDraw(); }; })();
  /* ======================= 5. 妖怪村入口 ======================= */
  let tk = 0; (function hkY() { if (!G.STORY || !G.STORY.step) return G.WAIT(hkY, 60); const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0();
      if (++tk % 20 || SC.id !== 'hub_city' || F().yv_c1_b_patrol || !G.HUB || !G.HUB.marks) return; if (G.HUB.marks.some(m => m.id === 'yokai_path')) G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'yokai_path'); }; })();
  G.FOEAI = { MODE, on, lvOf, ADD, KIT, MV, W, ORB, tryMove, patch, meleeFx, shock, boomFx, orb, GAPM,
    U: { begin, finish, chargeUp, chN, get lk() { return LK; }, lane, circ, hurt, inLane, inCirc, dust, glide, NF, wk, cd2, dist, walkTo, el, tgt: () => H } };   /* r3.314.0：給 205_yskill 用 */
  /* r3.197.0：場上有哪類敵人，就先備好那類招式的手繪素材（每秒看一次；已載入的不重讀） */
  setInterval(() => { try { if (G.mode !== 'play' || !G.AFX || !G.E.length) return; const L = {}; for (const e of G.E) { const c = e._fc; if (c === 'ranged') L.b_mb_ise = 1; if (c === 'spirit') { L.fx_foeorb = 1; L.b_doma = 1; } else if (c === 'giant') L.b_ibaraki = 1; if (c && c !== 'spirit' && c !== 'ranged' && !CLAW.test(e.type || '')) L.b_mb_benkei = 1; } G.AFX.pre(Object.keys(L)); } catch (x) {} }, 1000);
  /* ---------- r3.154.0：受擊後仰（敵人互相推開在 04_ui 的 106_play） ---------- */
  /* 受擊後仰：重擊（big）打中一般妖怪 → 往被打的方向後仰約 0.2 秒（12 格）；頭目、大型單位不仰 */
  (function hkLean() { if (!G.damageOni || !G.drawOni) return G.WAIT(hkLean, 50);
    const dm = G.damageOni; G.damageOni = function (e, mult, big) { const r = dm.apply(this, arguments);
      if (big && e && !e.bb && !e.boss && e.st !== 'dead' && e.hp > 0) { e.lean = 12; e.leanD = Math.sign(e.kb || 0) || -(e.face || 1); } return r; };
    const dw = G.drawOni; G.drawOni = function (e) { if (!e || !(e.lean > 0) || e.st === 'dead') return dw.apply(this, arguments);
      const k = e.lean / 12, a = e.leanD * 0.2 * Math.sin(k * Math.PI * 0.5 + 0.35); e.lean--;
      const ctx = G.ctx; ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a); ctx.translate(-e.x, -e.y); try { return dw.apply(this, arguments); } finally { ctx.restore(); } }; })();
  /* ---------- r3.221.0：擊退（主角、夥伴被打）與夥伴出手的命中停格 ---------- */
  { const PY = G.PARTY, HH = G.HERO_H, KB = { x: 0, y: 0 };
    const armored = () => (G.BUFF && G.BUFF.get('armor')) || (G.GROW && G.GROW.armor && G.GROW.armor()) || (PY && PY.armorT > 0);
    /* 從 (ox,oy) 往外推 kb 個身高；dir＝[dx,dy] 指定方向。霸體不退、架擋只退三成 */
    G.knockHero = function (ox, oy, kb, dir) { if (!kb || armored()) return; let dx = dir ? dir[0] : H.x - ox, dy = dir ? dir[1] : (H.y - oy) * 0.6; const L = Math.hypot(dx, dy) || 1, d = kb * HH * SC.depth(H.y) * (H.guard ? 0.3 : 1) / 5; if (KB.t === G.t && KB.d > d) return; KB.t = G.t; KB.d = d;   /* 同一格被推兩次：算大的 */
      H._koH = Math.sign(dx) || -H.face || 1; H._koHT = G.t; KB.x = dx / L * d; KB.y = dy / L * d * 0.6; };
    /* ---------- 被打的反應：停頓、擊退、擊飛 ----------
     * 妖怪的每一招共用一條規則：輕重看「這一下怎麼打」（跟聲音同一張表，146 SX.kindOf；等級表 RC.LV）。
     * 等級 1 輕、2 中、3 重、4 擊飛 → RC.R＝[停頓格數, 擊退（身高）, 擊飛（身高）, 夥伴停住不能動的格數]。
     * 被 2 級以上打到後 50 格內再被打，只算輕的，不會被連到動不了；架勢、霸體、跳在空中、已經定身的不推不飛。
     * 頭目照自己的規則（26／42 的擊退表）；合戰的兵不算。 */
    const RC = G.DATA['139_foeai'].RC;
    const lvOfHit = (e, o) => { const k = G.SFX && G.SFX.kindOf ? G.SFX.kindOf(e, o || (e.mv ? {} : { basic: 1 })) : null; if (!k) return 1; let l = k.el ? RC.EL[k.el] || 2 : k.kd === '砸' ? Math.min(4, k.s + 1) : RC.LV[k.kd]; if (l === undefined) l = 1; if (l && k.W > 1 && /^(揮|刺|衝|撲|撞)$/.test(k.kd)) l++; return Math.min(4, l); };
    G.HITLV = lvOfHit;
    G.REACT = function (srcX, e0) { const q = G.RE9, e = e0 || (q && q[0]) || G.CURFOE; const mb = e && e.boss && G.MBOSS(e); if (!e || e.bb || (e.boss && !mb) || e.kz || e._rg || e.ally || (G.TK && G.TK.LIVE && G.TK.LIVE.on)) return false; if (H.guard) return false;
      const l00 = lvOfHit(e, q ? q[1] : undefined), l01 = mb && l00 && (e.mv || q) ? Math.min(4, l00 + 1) : l00, l0 = l01 === 4 && mb && G.t - (H._lcT || -999) < 170 ? 3 : l01, g = (H._rcT || 0) > G.t, l = g ? Math.min(1, l0) : l0; if (!l) return false; const R = RC.R[l]; if (l === 4 || R[2]) H._lcT = G.t;
      G.hitstop = Math.max(G.hitstop | 0, g ? 3 : R[0]); if (l > 2) SC.shake = Math.max(SC.shake || 0, 3 + l); if (l > 1) H._rcT = G.t + 50;
      if (armored()) return true; if (R[1]) G.knockHero(srcX === undefined ? e.x : srcX, e.y, R[1]); if (R[2] && !(H._stn > 0) && !(G.BODY2 && G.BODY2.air()) && G.BOSS && G.BOSS.launchHero) G.BOSS.launchHero(R[2]); return true; };
    const push = (o, v) => { if (!v.x && !v.y) return; const nx = o.x + v.x, ny = o.y + v.y; if (o === H && SC.atExit(nx, ny)) { v.x = v.y = 0; return; }   /* r3.877.0：不會被打退到下一張地圖 */ if (G.MAPFX && !(o === H && H._koF > 0)) G.MAPFX.skid(o, v.x, 1); if (SC.walkable(nx, ny)) { o.x = nx; o.y = ny; } else if (SC.walkable(nx, o.y)) o.x = nx; else { v.x = v.y = 0; return; } v.x *= 0.8; v.y *= 0.8; if (Math.abs(v.x) < 0.2 && Math.abs(v.y) < 0.2) v.x = v.y = 0; };
    /* 夥伴、地圖盟友被頭目／精英擊退、震飛：跟主角同一套距離（kb 身高）；lift＝震飛高度（身高）；期間不能行動 */
    G.knockAlly = function (o, ox, oy, kb, lift) { if (!o || o.st === 'down' || o.st === 'dead' || o.armor > 0 || (o._kbG || 0) > G.t) return; o._kbG = G.t + 12; const dx = o.x - ox, dy = (o.y - oy) * 0.6, L = Math.hypot(dx, dy) || 1, d = (kb || 0) * HH * SC.depth(o.y) / 5; o._koH = Math.sign(dx) || -o.face || 1; o._kb0 = G.t; if (lift > 0 || kb >= 0.8) o.face = -o._koH;   /* 被重的打到：轉向打過來的那邊（跟主角一樣） */
      if (d) o.kbv = { x: (dx / L || (Math.random() < 0.5 ? -1 : 1)) * d, y: dy / L * d * 0.6 }; let f = Math.round((kb || 0) * 7);
      if (lift > 0) { const v = Math.sqrt(2 * 0.55 * lift * HH * SC.depth(o.y)); o.air = { z: 0.01, v, h: lift }; f = Math.max(f, Math.round(v / 0.55 * 2) + 18); }
      o._kbT = Math.max(o._kbT || 0, G.t + f); };
    const air = o => { const a = o.air; if (!a) return; a.z += a.v; a.v -= 0.55; if (a.z <= 0) { o.air = null; if (a.h >= G.KOD.H && o.st !== 'down' && o.st !== 'dead' && !(G.TK && G.TK.LIVE && G.TK.LIVE.on)) { o._koD = G.t; o._kbT = Math.max(o._kbT || 0, G.t + G.KOD.T); } } };
    const st0 = G.STORY.step.bind(G.STORY); G.KBPHYS = function () { if (G.mode !== 'play' || SC.trans) { KB.x = KB.y = H._kbM = 0; return; } push(H, KB); H._kbM = Math.abs(KB.x) + Math.abs(KB.y);   /* 還在往後滑多快（03 G.HKO 用） */
      if (G.MALLY) for (const s of G.MALLY.list) { if (s.kbv) { push(s, s.kbv); if (!s.kbv.x && !s.kbv.y) s.kbv = null; } air(s); }
      if (PY && PY.list) for (const P of PY.list) { air(P); if (P.kbv) { push(P, P.kbv); if (!P.kbv.x && !P.kbv.y) P.kbv = null; }
        if (P.hold > 0) { P.hold--; if (P.st === 'cast' && P.cur) { P.ms = Math.max(0, P.ms - TK); P.cur.t = Math.max(0, P.cur.t - TK); } } } };   // 夥伴命中停格：動作與時間軸一起停
    G.STORY.step = function () { st0(); G.KBPHYS(); };   /* 擊退、浮空物理另外拿出來（天下爭霸合戰擋劇情時照樣跑，430） */
    if (PY && PY.hurt) { const ph0 = PY.hurt; PY.hurt = function (P, atk, srcX, src) { const r = ph0.apply(this, arguments); if (r && P && P.st !== 'down' && !(P.armor > 0)) { const q9 = G.RE9, s9 = src && !src.bb && !src.boss && !src.kz && !src._rg && !(G.TK && G.TK.LIVE && G.TK.LIVE.on) ? src : null; if (s9) { const g = (P._rcT || 0) > G.t, l0 = lvOfHit(s9, q9 && q9[0] === s9 ? q9[1] : undefined), l = g ? Math.min(1, l0) : s9.elite ? Math.max(2, l0) : l0, R = RC.R[l || 1]; if (l > 1) P._rcT = G.t + 50; G.knockAlly(P, srcX, s9.y === undefined ? P.y : s9.y, R[1], R[2]); P._kbT = Math.max(P._kbT || 0, G.t + (g ? 4 : R[3])); }   /* 夥伴：跟主角同一張表 */
      else if (src && (src.elite || src.bb || src.boss)) { if (!(P._kbT > G.t)) G.knockAlly(P, srcX, src.y === undefined ? P.y : src.y, src.bb || src.boss ? 1.4 : 1.0, 0); } else { const k = src && (src.ratio || 1) > 1.25 ? 0.5 : 0.25, d = k * HH * SC.depth(P.y) / 5; P.kbv = { x: (Math.sign(P.x - srcX) || 1) * d, y: 0 }; } } return r; }; }   /* 頭目／精英打到夥伴：真的擊退 */
    const dmK = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const P = opt && opt.party, h0 = e && e.hp, r = dmK.apply(this, arguments);
      if (P && typeof P === 'object' && !opt.rune && e && e.hp < h0 && P.st === 'cast' && !(P.hold > 0) && (P._hT || 0) < G.t) { P.hold = big ? 12 : 7; P._hT = G.t + 40; } return r; }; }
}));

/* ■ 187_norm2
 * 內容    : ・四種出招：近身（X 斬）、飛出去（飛行物）、落下（預警圈→從上方落下→裂地碎石）、震地（腳下預警→地裂擴散→碎石噴飛）。
 *           ・二連：基本 40%，生命低於 50% 再 +30%；每下照單招傷害。
 *               近身：站定，兩下間隔約 0.7 秒，中間轉身並往前踏半步，第二下換角度（交叉成 X），收招完才能動。
 *               非近身：施放完就能動；1 秒後同一招再來一次（重新瞄準、有預警），不用再播施放動作。
 *           ・頭目在射程內超過 2.5 秒沒出招 → 強制從普攻 A／B 挑一招（只對有普攻表的頭目）。
 *           ・一般怪：普攻打完有同樣的二連機率，第二下換角度（交叉成 X），中間不移動。
 * 依賴    : 26_boss（B.api、B.enc、B.onBegin）、88_rune（G.AFX）、139_foeai（FOEAI.meleeFx）、03_actors（oniStep 的 atk 狀態）。
 */
G.MOD(1720, '187_norm2', (function () {
  'use strict';
  const H = G.H, SC = G.SC;
  const X2 = e => { const r = e.hp / e.hpMax; return Math.random() < 0.4 + (r < 0.5 ? 0.3 : 0); };   /* 二連機率 */
  /* ---------- 普攻表（頭目 id → 角色 id → [A, B]）：an＝動作、fx＝[圖集, 特效]、t＝類型 ---------- */
  const M = (an, u, f, t, o) => Object.assign({ an, fx: [u, f], t }, o || {}), C = 'fx_common', X = 'x2_core';
  const NA = {
    kama: { kama1: [M('spin', C, 'weapon_claw_b', 'melee'), M('storm', 'b_kama', 'kama_spin_wake', 'melee', { ring: 1 })],
      kama2: [M('throw', 'b_kama', 'kama_flying_sickle', 'proj'), M('bamboo', 'b_kama', 'kama_bamboo_impact', 'fall')] },
    kappa: { kappataisho: [M('bow', 'b_kappa', 'kappataisho_tide_wave', 'melee', { far: 1 }), M('shiko', 'b_kappa', 'kappataisho_falls_column', 'fall')] },
    kyubi: { kyubi: [M('whip', C, 'weapon_claw_a', 'melee'), M('howl', 'b_kyubi', 'kyubi_whip_arc', 'melee', { far: 1 })] },
    raiju: { raijuo: [M('claw', 'b_raiju', 'raijuo_claw_slash', 'melee'), M('dash', X, 'fx_dust', 'rush')] },
    oni: { oniking: [M('sweep', C, 'weapon_cut_b', 'melee'), M('slam', X, 'fx_crack_l', 'quake')] },
    orochi: { orochi: [M('head_fire', 'b_orochi', 'orochi_bite_impact', 'melee', { far: 1 }), M('head_water', 'b_orochi', 'orochi_water_beam', 'beam')] },
    osakabe: { osakabe: [M('fan', 'b_osakabe', 'osakabe_fan_orb', 'proj'), M('needle', 'b_osakabe', 'osakabe_needle', 'proj')] },
    shuten: { shuten: [M('combo', 'b_shuten', 'shuten_swing', 'melee'), M('slam', 'b_shuten', 'shuten_impact', 'quake')] },
    tsuchigumo: { tsuchigumo: [M('stab', 'b_tsuchigumo', 'tsuchigumo_leg_swish', 'melee'), M('bite', 'b_tsuchigumo', 'tsuchigumo_cocoon', 'melee', { bind: 48 })] },
    watatsumi: { watatsumi: [M('thrust', 'b_watatsumi', 'watatsumi_thrust_wake', 'melee', { far: 1 }), M('sweep', 'b_watatsumi', 'watatsumi_tail_wave', 'melee', { far: 1 })] },
    izanami: { izanami: [M('thunder', 'b_izanami', 'izanami_thunder', 'fall'), M('wisps', 'b_izanami', 'izanami_wisp', 'proj')] },
    omagatsuhi: { omagatsuhi: [M('sweep', 'b_omagatsuhi', 'omagatsuhi_sleeve', 'melee', { far: 1 }), M('omagatsuhi_magax_slam_right3q', 'b_omagatsuhi', 'omagatsuhi_impact', 'quake')],
      omagatsuhi_magaz: [M('omagatsuhi_magaz_slash1_right3q', 'b_omagatsuhi', 'omagatsuhi_slash', 'melee'), M('omagatsuhi_magaz_thrust_right3q', 'b_omagatsuhi', 'omagatsuhi_slash', 'melee', { far: 1 })] },
    ibaraki: { ibaraki: [M('claw', C, 'weapon_claw_a', 'melee'), M('slam', X, 'fx_crack_glow_l', 'quake')] },
    doma: { doma: [M('doma_edict_volley', C, 'skill_light_pillar_b', 'fall'), M('doma_paper_step', C, 'skill_lightning_strike_a', 'fall')] },
    yoshitsune: { yoshitsune: [M('yoshitsune_p1_diagonal_combo_right3q', C, 'weapon_cut_b', 'melee'), M('yoshitsune_p2_iai_right3q', X, 'fx_hit_pierce', 'melee', { far: 1 })] },
    susanoo: { susanoo: [M('susanoo_p2_slash2', C, 'weapon_cut_a', 'melee'), M('susanoo_p2_slash1', 'b_susanoo', 'fx_slash_horizontal', 'melee', { far: 1 })] },
    seimei: { seimei: [M('seimei_p2_fan_sweep', 'b_seimei', 'fx_fan_wave', 'melee', { far: 1 }), M('seimei_p1_talisman_cast', 'b_seimei', 'fx_talisman_bolt', 'proj')] },
    ezo: { bear: [M('bear_p1_claw_sweep', 'b_ezo', 'fx_claw_arc', 'melee')], hearth: [M('hearth_p2_hearth_sweep', 'b_ezo', 'fx_hearth_sweep', 'melee', { far: 1 })] },
    ezo_shadow: { bear: [M('bear_p1_claw_sweep', 'b_ezo', 'fx_claw_arc', 'melee')] }, ezo_shadow2: { hearth: [M('hearth_p2_hearth_sweep', 'b_ezo', 'fx_hearth_sweep', 'melee', { far: 1 })] },
    h_owl: { owl: [M('owl_O01', C, 'weapon_cut_a', 'melee'), M('owl_O13', X, 'fx_dust', 'melee')] },
    h_yorimitsu: { yorimitsu: [M('yorimitsu_R02', C, 'weapon_thrust_a', 'melee', { far: 1 }), M('yorimitsu_R04', C, 'weapon_cut_a', 'melee')] },
    h_takemikazuchi: { takemikazuchi: [M('takemikazuchi_T01', C, 'weapon_cut_a', 'melee'), M('takemikazuchi_boss_T09', C, 'weapon_cut_b', 'melee')] },
    h_enno: { enno: [M('enno_E01', C, 'projectile_release_b', 'proj'), M('enno_E13', C, 'skill_light_pillar_a', 'fall')] },
    h_chigaeshi: { chigaeshi: [M('stone_palm', 'b_chigaeshi', 'chigaeshi_boundary_press', 'melee'), M('stone_array', 'b_chigaeshi', 'chigaeshi_mugen_gate_trace', 'fall')] },
    h_katashiro: { katashiro: [M('staff_sweep', 'b_katashiro', 'katashiro_return_wave', 'melee', { far: 1 })]   /* r3.620.0：mugen_knot 是設結施法，不是橫掃；移除巨型紙刃 */ },
    fumu_gensaku: { gensaku: [M('cancel_seals', C, 'projectile_arrow_a', 'proj'), M('baton_line', C, 'weapon_cut_a', 'melee')] },
    fumu_tetsuzo: { tetsuzo: [M('flag_command', X, 'fx_muzzle', 'summon', { foe: 'ashigun', n: 2 }), M('spear_thrust', C, 'weapon_thrust_a', 'melee', { far: 1 })] },
    fumu_toki: { toki: [M('horizontal_cut', C, 'weapon_cut_a', 'melee'), M('return_cut', C, 'weapon_cut_b', 'melee')] } };
  const listOf = (enc, e) => { const T = NA[enc.id]; if (!T) return null; if (enc.id === 'omagatsuhi' && enc.v && enc.v.form === 'magaz') return T.omagatsuhi_magaz; return T[e.actor]; };
  G.NORM2 = { NA, X2 };
  const J = [];   /* 延後的第二下（非近身） */
  let A = null;   /* B.api */
  const AF = () => G.AFX;
  const S = G.FN.frames;
  const big = e => G.HERO_H * SC.depth(e.y) * (e.size || 1);
  const hk = G.FN.hhAt;
  function face(e) { if (Math.abs(H.x - e.x) > 4) e.face = Math.sign(H.x - e.x); }
  /* 共用：碎石噴飛＋揚塵＋震動 */
  /* 碎石：x2_core 的 fx_debris 是 4 種石塊（不是動畫）→ 當粒子拋出去：往外飛、拋物線落地、彈一下後淡出 */
  function debris(x, y, k, n) { n = n || 10; const F = AF(); if (G.ICO && G.ICO.burst) G.ICO.burst({ x, y }, 'fxp_rock_chip', Math.round(n / 2), { z: 0.35 });
    if (F) F.play('x2_core', 'fx_dust', { x, y, size: k * 2.2, by: 'w', sy: 0.45, tpf: 4, a: 0.7, tint: '196,168,128', layer: 'g' });   /* 貼地揚塵環（染成土色） */
    if (!F || !G.KF || !G.KF.add) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, sp = k * (0.025 + Math.random() * 0.035), vx = Math.cos(a) * sp, vy = Math.sin(a) * sp * 0.4, v0 = k * (0.05 + Math.random() * 0.05), g = k * 0.0035, fi = i % 4, sz = k * (0.12 + Math.random() * 0.12), rot = (Math.random() - 0.5) * 0.3, life = 46;
      G.KF.add(life, 'o', (c, u) => { let z = v0 * u - g * u * u / 2, bx = 0; const tl = 2 * v0 / g; if (u > tl) { const u2 = u - tl; z = Math.max(0, v0 * 0.3 * u2 - g * u2 * u2 / 2); bx = 1; }
        const px = x + vx * Math.min(u, tl * 1.3), py = y + vy * Math.min(u, tl * 1.3) - z; F.fr('x2_core', 'fx_debris', fi, px, py, { size: sz, ang: rot * Math.min(u, tl) * (bx ? 0.3 : 1), a: Math.min(1, (life - u) / 10) }); }); } }
  function crack(x, y, k, s, u) { if (AF()) AF().play(u || 'x2_core', s || 'fx_crack_m', { x, y, size: k, by: 'w', sy: 0.55, tpf: 5, hold: 20, layer: 'g' }); }
  G.NORM2.debris = (...a) => debris(...a); G.NORM2.crack = (...a) => crack(...a);
  /* ---------- 每一下的實際效果 ---------- */
  function meleeHit(e, d, second) { const k = big(e), x = e.x + e.face * k * 0.85, y = e.y - k * 0.45;
    const ang = (second ? -0.75 : 0.55) * (d.ring ? 0 : 1);   /* 第二下換角度 → 交叉成 X */
    if (G.BOSS.mf && G.BOSS.mf(e, 'jab', { x: d.ring ? e.x : e.x + e.face * k * (d.far ? 1.1 : 0.8), y: e.y, r: k * (d.far ? 1.2 : 0.95) / G.HERO_H, i: second ? 1 : 0, last: !!second, claw: /claw|bite/.test(d.fx[1]) })) { /* 新特效（頭目檔 D.vf.jab） */ } else if (AF()) AF().play(d.fx[0], d.fx[1], { x: d.ring ? e.x : x, y: d.ring ? e.y - k * 0.15 : y, size: k * (d.ring ? 2.2 : d.far ? 2.4 : 2.0), by: 'w', flip: e.face < 0, ang: e.face < 0 ? -ang : ang, tpf: 3, sy: d.ring ? 0.5 : undefined });
    const ok = d.ring ? A.inCircle(e.x, e.y, k * 1.25) : A.inCircle(e.x + e.face * k * (d.far ? 1.3 : 0.8), e.y, k * (d.far ? 1.2 : 0.95)); if (ok && A.hit(e, 1.1) && d.bind) { H._stn = Math.max(H._stn || 0, d.bind); if (AF()) AF().play(d.fx[0], d.fx[1], { x: H.x, y: H.y - hk(H.y) * 0.5, size: hk(H.y) * 1.1, by: 'h', tpf: 4, hold: d.bind - 16 }); } G.SC.shake = Math.max(G.SC.shake || 0, 3); }
  function fallAt(e, d, x, y) { const k = hk(y);
    if (AF()) AF().play(d.fx[0], d.fx[1], { x, y: y + k * 0.05, size: k * 1.9, by: 'h', anc: 'b', tpf: 3 });
    crack(x, y, k * 1.6); debris(x, y, k, 8); G.SC.shake = Math.max(G.SC.shake || 0, 5); if (A.inCircle(x, y, k * 0.9)) A.hit(e, 1.2); }
  function quakeAt(e, d, x, y) { const k = big(e);
    if (!(G.BOSS.mf && G.BOSS.mf(e, 'quake', { x, y, r: k * 1.7 / G.HERO_H, nm: 1 }))) { crack(x, y, k * 2.6, d.fx[1], d.fx[0]); setTimeout(() => crack(x + e.face * k * 0.6, y, k * 1.6, 'fx_crack_glow_m'), 120);   /* 地裂往外擴散 */
    debris(x, y, k, 16); } G.SC.shake = Math.max(G.SC.shake || 0, 8); if (A.inCircle(x, y, k * 1.7)) A.hit(e, 1.25); }
  function projFrom(e, d) { const k = big(e), sx = e.x + e.face * k * 0.6, sy = e.y - k * 0.5, tx = H.x, ty = H.y - hk(H.y) * 0.45, L = Math.hypot(tx - sx, ty - sy) || 1, sp = hk(H.y) * 0.16, life = Math.max(12, Math.min(90, Math.round(L / sp) + 8));
    const ux = (tx - sx) / L, uy = (ty - sy) / L, p = { e, x: sx, y: sy, t: 0, life, hit: 0 };
    if (AF()) AF().play(d.fx[0], d.fx[1], { at: u => { if (u > life || p.hit || p.gone) return null; return [sx + ux * sp * u, sy + uy * sp * u, 0]; }   /* r3.277.2：打中、飛完或戰鬥結束就消失（原本 loop 99 次停在終點） */, size: k * 0.9, by: 'w', flip: ux < 0, tpf: 3, loop: 99, fade: 4 });
    J.push({ k: 'proj', p, ux, uy, sp }); }
  function beamWarn(e, m) { const k = big(e), a = Math.atan2(H.y - e.y, H.x - e.x), L = k * 6; m.bx = e.x + Math.cos(a) * L; m.by = e.y + Math.sin(a) * L * 0.6; A.lane(e.x, e.y, m.bx, m.by, k * 0.6, m.W || S(0.6)); }
  function beamFire(e, d, m) { const k = big(e), ang = Math.atan2(m.by - e.y, m.bx - e.x), mx = (e.x + m.bx) / 2, my = (e.y + m.by) / 2 - k * 0.4;
    if (AF()) AF().play(d.fx[0], d.fx[1], { x: mx, y: my, size: Math.hypot(m.bx - e.x, m.by - e.y), by: 'w', ang, tpf: 3 }); if (A.inLane(e.x, e.y, m.bx, m.by, k * 0.6)) A.hit(e, 1.2); G.SC.shake = Math.max(G.SC.shake || 0, 4); }
  /* ---------- 登錄成頭目的招式 ---------- */
  const nb = t => { if (t) t.nb = 1; return t; };   /* 普攻（近身、單發）：地上不畫 */
  function mvDef(d) {
    if (d.t === 'melee') return {
      go(e, m) { face(e); A.play(e, d.an); const k = big(e); nb(A.circle(e.x + e.face * k * (d.ring ? 0 : 0.8), e.y, k * (d.ring ? 1.25 : d.far ? 1.2 : 0.95), S(0.55))); m.W = S(0.55); m.two = X2(e); },
      step(e, m) { if (m.t === m.W) meleeHit(e, d, 0);
        if (!m.two) return m.t >= m.W + S(0.45);
        const t2 = m.W + S(0.7); if (m.t === t2 - S(0.3)) { face(e); A.play(e, d.an); const k = big(e), nx = e.x + e.face * k * 0.3; if (SC.walkable(nx, e.y) && Math.abs(H.x - e.x) > k * 0.6) e.x = nx; }   /* 兩下中間：轉身、踏半步 */
        if (m.t === t2) meleeHit(e, d, 1); return m.t >= t2 + S(0.45); } };
    if (d.t === 'rush') return {   /* 衝撞：直線預警 → 0.3 秒衝到你原本的位置 → 揚塵 */
      go(e, m) { face(e); A.play(e, d.an); m.W = S(0.6); m.sx = e.x; m.sy = e.y; const k = big(e), L = Math.min(k * 4, Math.hypot(H.x - e.x, H.y - e.y) + k * 0.6), a = Math.atan2(H.y - e.y, H.x - e.x);
        m.x1 = e.x + Math.cos(a) * L; m.y1 = e.y + Math.sin(a) * L * 0.6; m.two = X2(e); A.lane(e.x, e.y, m.x1, m.y1, k * 0.8, m.W); },
      step(e, m) { if (m.t > m.W && m.t <= m.W + 18) { const q = (m.t - m.W) / 18, nx = m.sx + (m.x1 - m.sx) * q, ny = m.sy + (m.y1 - m.sy) * q; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; }
          if (!m.hit && A.inCircle(e.x, e.y, big(e) * 0.8)) { m.hit = 1; A.hit(e, 1.2); } }
        if (m.t === m.W + 18) { if (AF()) AF().play(d.fx[0], d.fx[1], { x: e.x, y: e.y, size: big(e) * 2, by: 'w', sy: 0.5, tpf: 4, tint: '196,168,128', layer: 'g' }); if (m.two) J.push({ k: 'again', e, d, t: S(1), warn: S(0.6) }); }
        return m.t >= m.W + 18 + S(0.4); } };
    if (d.t === 'beam') return {   /* 直線光束：預警帶 → 一出就打整條 */
      go(e, m) { face(e); A.play(e, d.an); m.W = S(0.75); m.two = X2(e); beamWarn(e, m); },
      step(e, m) { if (m.t === m.W) { beamFire(e, d, m); if (m.two) J.push({ k: 'beam', e, d, t: S(1), warn: S(0.6) }); } return m.t >= m.W + S(0.45); } };
    if (d.t === 'summon') return {   /* 召喚部下（鐵藏：火槍兵），場上最多 3 個 */
      go(e, m) { face(e); A.play(e, d.an); m.W = S(0.6); },
      step(e, m) { if (m.t === m.W) { const live = G.E.filter(o => o._sumBy === e && o.st !== 'dead').length; for (let i = 0; i < Math.min(d.n || 2, 3 - live); i++) { const k = big(e), x = e.x - e.face * k * (0.8 + i * 0.5), y = e.y + (i ? 30 : -30), o = G.spawnOni(x, y, 20, e.lv || 1, d.foe); if (o) { o._sumBy = e; o.qid = e.qid; } }
          if (AF()) AF().play(d.fx[0], d.fx[1], { x: e.x - e.face * big(e) * 0.8, y: e.y - big(e) * 0.4, size: big(e) * 0.8, by: 'w', tpf: 3 }); } return m.t >= m.W + S(0.5); } };
    if (d.t === 'proj') return {
      go(e, m) { face(e); A.play(e, d.an); m.W = S(0.5); m.two = X2(e); nb(A.lane(e.x, e.y, H.x, H.y, hk(H.y) * 0.4, m.W)); },
      step(e, m) { if (m.t === m.W) { projFrom(e, d); if (m.two) J.push({ k: 'again', e, d, t: S(1), warn: S(0.4) }); } return m.t >= m.W + S(0.35); } };
    if (d.t === 'fall') return {
      go(e, m) { face(e); A.play(e, d.an); m.W = S(0.7); m.x = H.x; m.y = H.y; m.two = X2(e); A.circle(m.x, m.y, hk(m.y) * 0.9, m.W); },
      step(e, m) { if (m.t === m.W) { fallAt(e, d, m.x, m.y); if (m.two) J.push({ k: 'again', e, d, t: S(1), warn: S(0.6) }); } return m.t >= m.W + S(0.4); } };
    if (d.t === 'quake') return {
      go(e, m) { face(e); A.play(e, d.an); m.W = S(0.7); m.two = X2(e); A.circle(e.x, e.y, big(e) * 1.7, m.W); },
      step(e, m) { if (m.t === m.W) { quakeAt(e, d, e.x, e.y); if (m.two) J.push({ k: 'again', e, d, t: S(1), warn: S(0.5) }); } return m.t >= m.W + S(0.4); } };
  }
  /* 延後第二下與飛行物（每格） */
  function tick() { const B = G.BOSS; for (const j of J) { j.t--;
      const e = j.e || (j.p && j.p.e), live = e && e.st !== 'dead' && B.enc && !B.enc.done;
      if (!live) { j.dead = 1; if (j.p) j.p.gone = 1; continue; }
      if (j.k === 'proj') { const p = j.p; p.t++; p.x += j.ux * j.sp; p.y += j.uy * j.sp; if (!p.hit && A.inCircle(p.x, p.y + hk(H.y) * 0.45, hk(H.y) * 0.5)) { p.hit = 1; A.hit(e, 1.0); } if (p.t >= p.life) j.dead = 1; continue; }
      if (j.k === 'beam') { if (j.t === j.warn) { j.m = {}; beamWarn(e, j.m); } if (j.t <= 0) { j.dead = 1; beamFire(e, j.d, j.m); } continue; }
      if (j.k === 'again') { const d = j.d;
        if (j.t === j.warn && d.t !== 'rush') { j.x = d.t === 'quake' ? e.x : H.x; j.y = d.t === 'quake' ? e.y : H.y; if (d.t === 'proj') nb(A.lane(e.x, e.y, H.x, H.y, hk(H.y) * 0.4, j.warn)); else A.circle(j.x, j.y, d.t === 'quake' ? big(e) * 1.7 : hk(j.y) * 0.9, j.warn); }
        if (j.t <= 0) { j.dead = 1; if (d.t === 'rush') { if (!e.mv) A.begin(e, 'nRush', { _d: d }); } else if (d.t === 'proj') projFrom(e, d); else if (d.t === 'fall') fallAt(e, d, j.x, j.y); else quakeAt(e, d, j.x, j.y); } } }
    for (let i = J.length - 1; i >= 0; i--) if (J[i].dead) J.splice(i, 1); }
  /* 強制出招：射程內 2.5 秒沒出招 */
  function force() { const B = G.BOSS, enc = B && B.enc; if (!enc || enc.done || G.DLG.active() || G.mode !== 'play' || !NA[enc.id]) return;
    for (const e of enc.units) { if (e.st === 'dead' || e.ally || !listOf(enc, e)) continue;
      if (e.mv || e.open > 0 || e.rec > 0 || e.stun > 0 || e.st === 'hurt' || e.dizzy) { e._idle = 0; continue; }
      const k = big(e), d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.6); if (d > k * 4.5) { e._idle = 0; continue; }
      if (++e._idle >= S([2.5, 1.4, 0.7][(G.TK && G.TK.LIVE && G.TK.LIVE.on ? 0 : e._lo) | 0])) {   /* r3.885.0：發怒、狂暴時不站著等 */ e._idle = 0; A.begin(e, Math.random() < 0.5 ? 'nA' : 'nB'); } } }
  const CACHE = new Map(), defOf = d => { let r = CACHE.get(d); if (!r) { r = mvDef(d); CACHE.set(d, r); } return r; };
  /* nA／nB：出招當下依頭目、角色（與型態）查表 */
  const WRAP = { nA: 0, nB: 1 }, mvW = { nRush: { go(e, m) { m._d = defOf(Object.assign({}, m._d, { _2: 1 })); m._d.go(e, m); m.two = 0; }, step(e, m) { return m._d.step(e, m); } } }; for (const k in WRAP) mvW[k] = { go(e, m) { const L = listOf(e.enc, e); const d = L && (L[WRAP[k]] || L[0]); if (!d) { m._x = 1; return; } m._d = defOf(d); return m._d.go(e, m); },
    step(e, m) { return m._x || !m._d ? true : m._d.step(e, m); } };
  (function hkB(n) { n = n || 0; const B = G.BOSS; if (!B || !B.api || !B.start || !G.fxStep) { if (n < 400) setTimeout(() => hkB(n + 1), 50); return; } A = B.api;
    const bs0 = B.start; B.start = function (id) { const enc = bs0.apply(this, arguments); try { const T = NA[id];
        if (enc && T) { const D = enc.D; D.mv = D.mv || {}; D.mv.nA = mvW.nA; D.mv.nB = mvW.nB; D.mv.nRush = mvW.nRush;
          for (const u of enc.units) if (u.def0 && u.def0.moves && !u.def0._n2 && listOf(enc, u)) { u.def0._n2 = 1; u.def0.moves = u.def0.moves.concat(['nA', 'nB']); } } }   /* 用共用派招的頭目（鎌鼬）：普攻也排進輪替 */
      catch (x) { console.warn('norm2', x); } return enc; };
    const ob0 = B.onBegin; B.onBegin = function (e, m) { if (e) e._idle = 0; return ob0 && ob0.apply(this, arguments); };
    const fs0 = G.fxStep; G.fxStep = function () { fs0.apply(this, arguments); try { if (J.length) tick(); force(); } catch (x) { console.warn('norm2 tick', x); } }; })();
  /* ======================= 受擊三級（D02） ======================= */
  /* 輕受擊：不打斷（一般怪的第二下照樣砍出來）；重擊（大招、big）：取消還沒出的第二下；破韌／倒地：整招中斷 */
  const drop = e => { for (const j of J) if (j.e === e && j.k !== 'proj') j.dead = 1; };
  (function hkDm() { if (!G.damageOni || !A) return G.WAIT(hkDm, 60); const d0 = G.damageOni; G.damageOni = function (e, mult, big) {
      if (!e || e.st === 'dead') return d0.apply(this, arguments);
      const brk0 = e._brkT, mob2 = !e.bb && e._x2 && e.st === 'atk' ? { t: e.t, h: e.atkHit, ms: e.atkMs, hold: e.hold } : null;
      const r = d0.apply(this, arguments);
      if (e.bb) { const m = e.mv; if (m && m._d) { if (e._brkT !== brk0 || e.st === 'dead') { drop(e); if (e.st !== 'dead') A.end(e); } else if (big) { m.two = false; drop(e); } } else if (big || e._brkT !== brk0) drop(e); }
      else if (mob2) { if (!big && e.st === 'hurt' && e.hp > 0) { e.st = 'atk'; e.t = mob2.t; e.atkHit = mob2.h; e.atkMs = mob2.ms; e.hold = mob2.hold; }   /* 輕受擊：第二下不被打斷 */
        else if (e.st !== 'atk') e._x2 = 0; }
      return r; }; })();
  /* ======================= 一般怪：普攻二連（交叉成 X） ======================= */
  (function hkO() { if (!G.oniStep || !G.FOEAI || !G.FOEAI.meleeFx) return G.WAIT(hkO, 60);
    const os0 = G.oniStep; G.oniStep = function (e) { const was = e && e.st === 'atk' && !e.mv && !e.bb && !e.boss; const r = os0.apply(this, arguments);
      if (was && e.st === 'walk' && !e.mv && e.hp > 0 && !e.ally && !e.stun) {
        if (!e._x2 && X2(e)) { e._x2 = 1; face(e); e.st = 'atk'; e.t = 0; e.atkHit = false; e.hold = 0; e.atkMs = 1400; }   /* 第二下：約 0.67 秒後判定，中間不移動 */
        else { e._x2 = 0; } }
      return r; };
    const mf0 = G.FOEAI.meleeFx; G.FOEAI.meleeFx = function (e) { if (!e || !e._x2) return mf0.apply(this, arguments); const A0 = G.AFX, p0 = A0 && A0.play;
      if (!p0) return mf0.apply(this, arguments); A0.play = function (u, n, o) { if (o && o.ang !== undefined) o = Object.assign({}, o, { ang: -(o.ang || 0) - (e.face < 0 ? -0.7 : 0.7) }); return p0.call(this, u, n, o); };
      try { return mf0.apply(this, arguments); } finally { A0.play = p0; } }; })();
}));

/* ■ 285_slots
 * 說明    : ・每個被打的對象同時只讓幾隻敵人出手（近戰、遠程分開算）：
 *             主角：近戰 3、遠程 2；建築、本陣：近戰 4、遠程 2；其他（夥伴、合戰士兵、英靈、守軍…）：近戰 2、遠程 1。
 *           ・敵人要先拿到名額才會起手（普攻、招式、放箭開槍）；拿到後保留 2 秒（涵蓋前搖到收招），再出手時續約。
 *             沒拿到就不出手、稍後再試（G.SLOT.ok 回 false），會去找別的目標（合戰）或在旁邊等。
 *           ・頭目、頭目戰小兵不受限。名額過期、敵人倒下自動釋放。
 *           ・r3.471.0：等不到名額的敵人退到外圈繞（起步錯開、速度方向不同、偶爾停下換向），每隔一陣子看有沒有空位；外圈半徑、主角名額、重試間隔隨難度。
 * 依賴    : 03_actors（oniStep 普攻起手）、131_foes（遠程放箭）、139_foeai（招式 tryMove）、93_kassen／235_rg_war（合戰 foeStep）
 */
G.MOD(2670, '285_slots', (function () {
  'use strict';
  const RG = new Set(['ashiyumi', 'ashigun', 'bandit_archer', 'doma_archer', 'skelgun']);
  const isR = e => e._fc === 'ranged' || RG.has(e.type);
  const CAP = { hero: [3, 2], struct: [4, 2], unit: [2, 1] };
  /* r3.471.0：難度影響——主角名額（輕鬆 2/1、普通 3/2、困難 3/2、修羅 4/2、無間 4/3）、外圈半徑、等待多久再試 */
  const di = () => { const v = G.SAVE && G.SAVE.data ? G.SAVE.data.gdiff : 1; return v === undefined ? 1 : Math.max(0, Math.min(4, v)); };
  const HCAP = [[3, 1], [4, 2], [5, 2], [6, 2], [6, 3]], RK = [2.0, 1.6, 1.5, 1.4, 1.3],   /* r3.807.0：困難以上近戰名額 +1；外圈繞得更近 */ RT = [49, 35, 27, 20, 14];   /* r3.564：各難度近戰名額 +1、等待反應 ×0.7（難度之間比例不變） */
  const M = new WeakMap(), HOLD = 120, GAP = [18, 12, 0, 0, 0];
  const kindOf = t => t === G.H || (t && t.hero) ? 'hero' : (t && (t.b || t.base || t.wo || t.camp)) ? 'struct' : 'unit';
  const keyOf = t => !t ? null : t.hero ? G.H : t._cu ? t : (t.u || t.b || t);
  function ok(e, t, rk) { if (!e || !t || e.boss || e.bb || e.elite === '霜巨人王') return true; const k = keyOf(t); if (!k || typeof k !== 'object') return true;
    let s = M.get(k); if (!s) M.set(k, s = { m: new Map(), r: new Map() }); const r = rk !== undefined ? rk : isR(e), L = r ? s.r : s.m, kd = kindOf(t), cap = (kd === 'hero' ? HCAP[di()] : CAP[kd])[r ? 1 : 0];
    for (const [o, x] of L) if (x < G.t || o.st === 'dead' || !(o.hp > 0)) L.delete(o);
    /* r3.832.0：輕鬆、普通——圍著主角的敵人錯開出手（輕鬆 18 格、普通 12 格）；困難以上不錯開，保留包圍壓力 */
    const gp = kd === 'hero' ? GAP[di()] : 0; if (gp && G.t - (s.last || -99) < gp && s.lastE !== e) { e.cd = Math.max(e.cd || 0, gp - (G.t - s.last) + Math.random() * 4); return false; }
    if (L.has(e) || L.size < cap + (e._hu ? 1 : 0)) { L.set(e, G.t + HOLD); s.last = G.t; s.lastE = e; return true; }
    e.cd = Math.max(e.cd || 0, 20 + Math.random() * 20); if (!e.kz && !e._rg && !(e._wt > G.t)) { e._wt = G.t + 99999; e._wd = G.t + Math.random() * 36; e._rt = G.t + RT[di()] * (0.7 + Math.random() * 0.6); e._ang = null; } return false; }
  /* 現在輪不輪得到：只看，不佔名額、不改冷卻 */
  function can(e, t, rk) { if (!e || !t || e.boss || e.bb || e.elite === '霜巨人王') return true; const k = keyOf(t), s = k && typeof k === 'object' && M.get(k); if (!s) return true; const gp = kindOf(t) === 'hero' ? GAP[di()] : 0; if (gp && G.t - (s.last || -99) < gp && s.lastE !== e) return false; const x = ((rk !== undefined ? rk : isR(e)) ? s.r : s.m).get(e); return x >= G.t || free(e, t, rk); }
  function free(e, t, rk) { const k = keyOf(t); if (!k || typeof k !== 'object') return true; const s = M.get(k); if (!s) return true; const r = rk !== undefined ? rk : isR(e), L = r ? s.r : s.m, kd = kindOf(t), cap = (kd === 'hero' ? HCAP[di()] : CAP[kd])[r ? 1 : 0];
    let n = 0; for (const [o, x] of L) if (x >= G.t && o.st !== 'dead' && o.hp > 0 && o !== e) n++; return n < cap; }
  /* ---------- 沒拿到名額：退到外圈、慢慢繞（各自起步時間、速度、方向、停頓都不同），每隔一陣子看有沒有空位 ---------- */
  const tgtOf = e => (G.PARTY && (G.PARTY.list.length || (G.DECOY && G.DECOY()) || (G.SUPT && G.SUPT().length) || (G.QLURE && G.QLURE(e))) ? G.PARTY.targetOf(e) : G.H);   /* r3.812.0：補上 QLURE（終章盟友、任務保護對象），等名額時繞目前的目標，不再一律繞主角 */
  function circle(e) { e.t++; if (e.flash > 0) e.flash--; G.enemyDebStep && G.enemyDebStep(e); const T = tgtOf(e); if (!T) { e._wt = 0; return; }
    if (e.cd > 0) e.cd--; const SC = G.SC, k = G.HERO_H * SC.depth(T.y), dx = e.x - T.x, dy = e.y - T.y;
    if (G.t >= e._rt) { e._rt = G.t + RT[di()] * (0.7 + Math.random() * 0.6); if (free(e, T) && Math.random() < 0.4 + 0.12 * di()) { e._wt = 0; return; } }   /* 有空位也不一定馬上上，錯開輪替 */
    e.face = Math.sign(-dx) || e.face; if (G.t < e._wd) { e.mv = 0; return; }   /* 起步錯開：先在原地站一下 */
    if (e._ang == null) { e._ang = Math.atan2(dy / 0.45, dx); e._av = (Math.random() < 0.5 ? -1 : 1) * (0.004 + Math.random() * 0.01); e._rr = RK[di()] * (0.85 + Math.random() * 0.3); e._pz = 0; }
    if (e._pz > 0) { e._pz--; e.mv = 0; return; } if (Math.random() < 0.006) { e._pz = 20 + Math.random() * 50; if (Math.random() < 0.4) e._av = -e._av; }   /* 偶爾停下、換方向 */
    e._ang += e._av; const R = e._rr * k + (G.bodyX ? G.bodyX(e) * 1.6 : 0) * (1 + 0.15 * (4 - di()) / 4), px = T.x + Math.cos(e._ang) * R, py = T.y + Math.sin(e._ang) * R * 0.45, mx = px - e.x, my = py - e.y, d = Math.hypot(mx, my);
    if (d < 4) { e.mv = 0; return; } const sp = (d > k * 0.8 ? 1.25 : e.sm ? 1.0 : 0.85) * Math.min(1, d / 20); if (G.tryMove) G.tryMove(e, mx / d * sp, my / d * sp * 0.6); e.face = Math.sign(-dx) || e.face; }
  (function hk() { if (!G.oniStep || !G.tryMove) return G.WAIT(hk, 60); const o0 = G.oniStep;
    G.oniStep = function (e) { if (e && e._ent && e.st !== 'dead' && e.hp > 0) return e._ent(e);   /* 攻寨：進場走位，走完才開始打 */ const r = (e && e._wt > G.t && e.st === 'walk' && !e.kz && !e._rg && !e.boss && !e.bb && !(e.delay > 0) && !(e.stun > 0) && !e.kb && e.hp > 0) ? circle(e) : o0.apply(this, arguments); if (G.EGUARD && e && !e.kz && !e._rg) G.EGUARD(e); return r; }; })();   /* r3.564：出口、NPC 保護區（03 的 G.EGUARD） */
  G.SLOT = { ok, can, free, CAP, HCAP, count: t => { const s = M.get(keyOf(t)); return s ? [s.m.size, s.r.size] : [0, 0]; } };
}));

/* ■ 300_anlock
 * 說明    : 原本外傳怪（對馬、吸血鬼、希臘）與部分妖怪的現身動作用 e.stun 定住；stun 只在沒受傷時才倒數，
 *           被夥伴打到時動作已播完、暈眩還在 → 站著不動、頭上出暈眩。
 *           改成：G.ANLOCK(e, n) 記下結束時間（G.t），期間不跑 AI；被打到（受傷動作）立刻解除，照常反應。
 * 依賴    : 03_actors（G.oniStep、drawOni 的 e._an）；呼叫端：236、248、250、210、212
 */
G.MOD(2800, '300_anlock', (function () {
  'use strict';
  G.ANLOCK = (e, n) => { if (!e) return; e._anL = Math.max(e._anL || 0, G.t + n); };
  (function hk() { if (!G.oniStep) return G.WAIT(hk, 60); const s0 = G.oniStep;
    G.oniStep = function (e) {
      if (e && e._anL) {
        if (e.st === 'dead' || G.t >= e._anL) e._anL = 0;
        else if (e.st === 'hurt' || (e.hp < (e._anHp == null ? (e._anHp = e.hp) : e._anHp))) { e._anL = 0; e._an = null; e._anHp = null; }   /* 被打到：中斷登場，照常反應 */
        else { e.t = (e.t || 0) + 1; if (e.flash > 0) e.flash--; return; } }
      if (e && !e._anL) e._anHp = null;
      return s0.apply(this, arguments); };
  })();
}));

/* ■ 353_elite_ai
 * 說明    : 一、對象：e.elite 的一般妖怪。不套用：頭目、劍豪／道場（kg_／dj_，已有自己的劍豪 AI）、重甲類、體型很大的（ratio＞2.2）、
 *              訓練假人、合戰建物、正在放技能的（e.mv）。
 *           二、快速移動：離主角 2.6～7 身高、走路中時，每 0.1 秒 30% 判定（冷卻 5 秒）→ 衝到主角面前 1 身高（遠程類改成往後拉開）；
 *              只用原本的走路動作，加速＋殘影（原本圖的半透明殘影）＋揚塵。主角被暈時不追。
 *           三、閃避：主角開始出手（新的攻擊／技能動作）且精英在主角前方 2.2 身高內 → 依機率側閃或後跳（冷卻 4 秒），
 *              閃避中 0.3 秒打不到（e._ivT，205 的判定）；開始時身上閃白光。
 *              機率：本傳 15%、外傳 20%、終章 30%；技能／絕招算重擊，一般攻擊減半；難度每高一級 +3%。
 *           四、反擊：閃開後先試自己的妖怪技能（205 YSK.tryS）；放不出來就衝上前接普通攻擊。
 *           五、同時最多 2 隻精英在閃避／衝刺。
 *           六、重甲「鐵壁」（重甲類精英）：每 6～8 秒舉盾（先舉 0.4 秒）2.5 秒：正面受傷 −60%；舉盾中正面被打 3 下＝盾反（短衝撞擊退）；
 *              舉盾中正面吃到 2 次重擊＝破防，踉蹌 2 秒、受傷 +30%。一般攻擊打不斷；出手前多 0.5 秒預兆；血量 −10%。
 *           七、大型「壓制」（體型很大的精英）：貼身＝震地（預警圈 1 秒後爆開擊退）；中距離＝直線衝撞（地上預警線，撞到牆自己暈 1 秒）；
 *              站在牠身後＝甩尾掃擊；剩 30% 血＝狂暴（移速、出手加快，預警時間 ×0.7，冒紅光）。
 *              觸發頻率依地區：終章最頻繁，外傳次之，本傳最少（跟閃避同一套倍率）。頭目不套用。
 * 依賴    : 03_actors（oniStep／damageOni／bodyX）、12_anim（G.ANIM.draw）、205_yskill（YSK.tryS／ELFX）、VX.custom（殘影）、73_diff（GDIFF.i）
 */
G.MOD(3190, '353_elite_ai', (function boot() {
  'use strict';
  if (!G.oniStep || !G.ANIM || !G.YSK || !G.SC || !G.H) return G.WAIT(boot, 80);
  const H = G.H, SC = G.SC, A = G.ANIM;
  const HK = G.FN.hhAt;
  const ST = {}, st = k => { ST[k] = (ST[k] || 0) + 1; };
  const elx = (n, x, y, life, face) => { try { G.YSK.ELFX.go({ x, y, face: face || 1 }, n, x, y, { g: 1 }, life || 26); } catch (_) {} };
  const ghost = e => { const g = e._fx3; if (!g || !G.VX || !G.VX.custom) return; const [u, fr, sc] = g, x = e.x, y = e.y, fl = e.face < 0;
    G.VX.custom((q, c) => { const a = 0.45 * (1 - q.t / 14); if (a <= 0) return; c.save(); A.draw(u, fr, x, y, sc, fl, a); c.restore(); }, 14, 'o'); };
  /* 地區機率 */
  const GAIDEN = /^(G|E|O|N|D|HK)(\d|_)/;
  const baseP = () => { const id = SC.id || ''; const b = /^SZ/.test(id) ? 0.30 : GAIDEN.test(id) ? 0.20 : 0.15, di = G.GDIFF && G.GDIFF.i ? G.GDIFF.i() : 1; return Math.max(0.05, b + 0.03 * (di - 1)); };
  const OK = e => !!(e && e.elite && !e.boss && !e.bb && !e.ally && !e.train && !e.kz && !e.hwObj && e.st !== 'dead' && e.hp > 0 && !/^(kg_|dj_)/.test(e.type || '') && e._fc !== 'armor' && !((e.ratio || 1) > 2.2));
  const busy = () => G.E.reduce((n, q) => n + (q._etM ? 1 : 0), 0);
  /* 開始一段移動：type＝dash／dodge；(tx,ty)＝目標點；n＝格數 */
  function go(e, type, tx, ty, n, then) { e._etM = { type, x0: e.x, y0: e.y, tx, ty, n, i: 0, then }; e.st = 'walk'; e.t = 0; e.face = Math.sign(H.x - e.x) || e.face;
    elx(type === 'dash' ? 'rush_dust' : 'drop_dust', e.x, e.y, 24, e.face); st(type); }
  function stepMv(e) { const m = e._etM; m.i++; const k = Math.min(1, m.i / m.n), ease = 1 - Math.pow(1 - k, 2);
    const nx = m.x0 + (m.tx - m.x0) * ease, ny = m.y0 + (m.ty - m.y0) * ease; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } else if (SC.walkable(nx, e.y)) e.x = nx;
    if (m.i % 3 === 1) ghost(e); if (m.i >= m.n) { e._etM = null; if (m.then) try { m.then(e); } catch (_) {} } }
  /* 反擊：先試自己的妖怪技能，放不出來就衝上前接普攻 */
  function counter(e) { e.face = Math.sign(H.x - e.x) || e.face; const d = Math.hypot(H.x - e.x, H.y - e.y) / HK(e.y);
    let ok = false; try { e._ys = 0; ok = !!G.YSK.tryS(e, d); } catch (_) {} if (ok) { st('counterSkill'); return; }
    if (d > 1.3) { const f = Math.sign(H.x - e.x) || 1; go(e, 'dash', H.x - f * HK(e.y) * 0.8, H.y, 10, q => { q.cd = 0; }); st('counterDash'); } else { e.cd = 0; st('counterAtk'); } }
  /* 一、閃避（主角開始出手時判定） */
  let lastAct = null;
  function onHeroSwing() { const a = H.act; if (!a || a === lastAct) return; lastAct = a; if (!/^(atk|skill|ult)$/.test(a.kind)) return;
    const heavy = a.kind !== 'atk' || /heavy|charge|finish|ult/.test(a.name || ''), p = baseP() * (heavy ? 1 : 0.5);
    for (const e of G.E) { if (!OK(e) || e._etM || e.mv || e.stun > 0 || e.st === 'hurt' || (e.st === 'atk' && e.atkHit)) continue; const hk = HK(e.y), dx = e.x - H.x;
      if (Math.sign(dx) !== (H.face || 1) || Math.abs(dx) > hk * 2.2 || Math.abs(e.y - H.y) > hk * 0.6) continue;
      if ((e._etDg || 0) > G.t || busy() >= 2 || Math.random() >= p) continue;
      e._etDg = G.t + 240; e._ivT = G.t + 18; e.flash = 6; const side = Math.random() < 0.5, f = Math.sign(dx) || 1;
      const tx = side ? e.x + f * hk * 0.3 : e.x + f * hk * 1.4, ty = side ? e.y + (Math.random() < 0.5 ? -1 : 1) * hk * 0.55 : e.y;
      go(e, 'dodge', tx, ty, side ? 10 : 12, q => { st('dodgeEnd'); counter(q); }); }
  }
  /* 二、快速移動（走路中判定） */
  function tryDash(e) { if (e.st !== 'walk' || e._etM || e.mv || e.stun > 0 || (H._stn || 0) > 0 || (e._etDs || 0) > G.t || busy() >= 2) return;
    const hk = HK(e.y), d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.4) / hk; if (d < 2.6 || d > 7 || Math.random() >= 0.3) return;
    e._etDs = G.t + 300; const f = Math.sign(H.x - e.x) || 1;
    if (e._fc === 'ranged') go(e, 'dash', e.x - f * hk * 1.5, e.y, 12, null);
    else go(e, 'dash', H.x - f * hk * 1.0, H.y + (e.y - H.y) * 0.3, 14, q => { q.cd = Math.min(q.cd || 0, 4); }); }
  /* 掛在妖怪每格的步驟最外層 */
  const os0 = G.oniStep; G.oniStep = function (e) {
    if (e && e._etM) { if (!OK(e) || e.st === 'dead' || e.stun > 0 || e.delay > 0) e._etM = null; else { e.t++; if (e.flash > 0) e.flash--; stepMv(e); return; } }
    const r = os0.apply(this, arguments);
    try { if (OK(e) && (e._etN = (e._etN || 0) + 1) % 6 === 0) tryDash(e); } catch (_) {}
    return r; };
  /* 主角出手偵測：每格一次（只看 H.act 是否換了一個新的） */
  let lastT = -1;
  const hs0 = G.heroStep; if (hs0) G.heroStep = function () { const r = hs0.apply(this, arguments); try { if (G.t !== lastT) { lastT = G.t; onHeroSwing(); } } catch (_) {} return r; };
  /* ---------- 六、重甲「鐵壁」與七、大型「壓制」 ---------- */
  const OKX = e => !!(e && e.elite && !e.boss && !e.bb && !e.ally && !e.train && !e.kz && !e.hwObj && e.st !== 'dead' && e.hp > 0 && !/^(kg_|dj_)/.test(e.type || ''));
  const ARM = e => OKX(e) && e._fc === 'armor' && !((e.ratio || 1) > 2.2), BIG = e => OKX(e) && (e.ratio || 1) > 2.2;
  const rate = () => Math.min(1, baseP() / 0.3);   /* 終章 1、外傳約 0.67、本傳 0.5 */
  const front = e => Math.sign(H.x - e.x) === (e.face || 1);
  /* 震地、衝撞：揮起來停住，腳邊揚塵，時間到才打（跟其他重招一樣，地上不畫） */
  const poise = (e, n) => { const u = G.enemyUnit(e.type), an = u && ['attack', 'atk'].find(a => u.act[a]); if (an) e._an = { n: an, t0: G.t, u: G.t + n, q1: 0.34 }; later2(n * 0.45, () => { if (e.st === 'dead' || e.hp <= 0) return; const M = G.MFX; if (M && M.on && M.on('chg')) M.run(e, 1, X => X.b('eDust', e.x, e.y + 2, 1.7 * (e.ratio || 1) / (X.zz || 1), { life: 34, a: 0.9, s0: 0.6, sd: 14 })); else elx('drop_dust', e.x, e.y, 24, e.face); }); };
  const hitHero = (e, k, kb) => { try { G.hurtHero(e.atk * k, e.x); if (G.knockHero && kb) G.knockHero(e.x, e.y, kb); } catch (_) {} };
  function init(e) { if (e._etI) return; e._etI = 1; if (ARM(e)) { e.hp = e.hpMax = Math.round(e.hpMax * 0.9); e._cwu = (e._cwu || 1) * 1.35; e._gdNext = G.t + 240 + Math.random() * 180; } }
  /* 鐵壁：舉盾週期 */
  function armStep(e) { const t = G.t;
    if (e._brkT > t) return;   /* 破防踉蹌中 */
    if (e._gdUp && t >= e._gdUp) { e._gdUp = 0; e._gdT = t + 150; e._gdHits = 0; e._gdHv = 0; try { G.spawnFx('feedback_guard_a', 0, e.x + e.face * 20, e.y - HK(e.y) * 0.6, e.face, SC.depth(e.y) * 1.5); } catch (_) {} st('guard'); }
    if (e._gdT && t >= e._gdT) { e._gdT = 0; e._gdNext = t + Math.round((360 + Math.random() * 120) / rate()); }
    if (e._gdT > t) { e.cd = Math.max(e.cd || 0, 10); if (e.mv && !/^(ys_|chg$)/.test(e.mv.k || '')) { e.mv = null; e.st = 'walk'; } if (t % 30 === 0) elx('shield_contact', e.x + e.face * 20, e.y, 16, e.face); }   /* 舉盾中：不出手，定時冒盾光 */
    if (!e._gdT && !e._gdUp && t >= (e._gdNext || 0) && e.st !== 'hurt' && !(e.mv && /^(ys_|chg$)/.test(e.mv.k || '')) && !(e.stun > 0)) { e.mv = null; e.st = 'walk'; e.t = 0;   /* 到時間就收招舉盾（妖怪技能放完才舉） */ e._gdUp = t + 24; e.flash = 8; e.face = Math.sign(H.x - e.x) || e.face; elx('shield_contact', e.x + e.face * 20, e.y, 20, e.face); } }
  function bash(e) { e._gdT = 0; e._gdNext = G.t + Math.round(360 / rate()); const f = Math.sign(H.x - e.x) || e.face, hk = HK(e.y); e.face = f; st('bash');
    elx('shield_rush', e.x + f * 30, e.y, 24, f); go(e, 'dash', e.x + f * hk * 1.3, e.y + (H.y - e.y) * 0.5, 10, q => { if (Math.hypot(H.x - q.x, H.y - q.y) < HK(q.y) * 1.1) { hitHero(q, 1.3, 0.8); elx('shoulder_impact', H.x, H.y, 22, f); } }); }
  function guardBreak(e) { e._gdT = 0; e._brkT = G.t + 120; e.stun = Math.max(e.stun || 0, 120); e._gdNext = G.t + Math.round(480 / rate()); st('break');
    elx('bone_crush', e.x, e.y - HK(e.y) * 0.4, 30); try { G.spawnFx('feedback_hit_b', 0, e.x, e.y - HK(e.y) * 0.6, e.face, SC.depth(e.y) * 1.8); } catch (_) {} G.UI.toast('破防！'); }
  /* 壓制：震地／衝撞／甩尾／狂暴 */
  function bigStep(e) { const t = G.t, hk = HK(e.y), bx = G.bodyX ? G.bodyX(e) : hk * 0.5, d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.4), r = rate(), wk = e._rage ? 0.7 : 1;
    if (!e._rage && e.hp < e.hpMax * 0.3) { e._rage = 1; e.sm = 1; e._cwu = (e._cwu || 1) * 0.8; elx('eruption', e.x, e.y, 50); e.flash = 12; st('rage'); }
    if (e._rage && t % 90 === 0) elx('heat_wave', e.x, e.y - hk * 0.3, 30, e.face);
    if (e._bgAct || e._etM || e.mv || e.stun > 0 || e.st !== 'walk' || H.hp <= 0) return;
    if (d < bx + hk * 0.9 && t >= (e._bgStomp || 0) && Math.random() < 0.5 * r) { e._bgStomp = t + Math.round(360 / r); const R0 = bx + hk * 1.2, life = Math.round(60 * wk), x = e.x, y = e.y;
      e._bgAct = t + life + 10; poise(e, life); st('stomp');
      setLater(e, life, () => { elx('stomp_wave', x, y, 34); elx('wall_impact', x, y, 30); SC.shake = Math.max(SC.shake || 0, 8); if (Math.hypot(H.x - x, (H.y - y) * 1.6) < R0) hitHero(e, 1.4, 0.9); }); return; }
    if (d > hk * 3 && d < hk * 6.5 && t >= (e._bgCh || 0) && Math.random() < 0.25 * r) { e._bgCh = t + Math.round(480 / r); const f = Math.sign(H.x - e.x) || 1, x0 = e.x, y0 = e.y, L = Math.min(d + hk * 1.2, hk * 7),
        x1 = x0 + (H.x - x0) / d * L, y1 = y0 + (H.y - y0) / d * L * 0.7, life = Math.round(50 * wk); e.face = f; e._bgAct = t + life + 26; poise(e, life);
      st('charge'); setLater(e, life, () => { let hitOnce = 0; const ok = SC.walkable(x1, y1); go(e, 'dash', ok ? x1 : x0 + (x1 - x0) * 0.6, ok ? y1 : y0 + (y1 - y0) * 0.6, 16, q => { if (!ok) { q.stun = Math.max(q.stun || 0, 60); elx('wall_impact', q.x + f * 30, q.y, 30, f); SC.shake = Math.max(SC.shake || 0, 6); st('wallStun'); } });
        const chk = () => { if (!e._etM || hitOnce) return; if (Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < hk * 0.8) { hitOnce = 1; hitHero(e, 1.6, 1); elx('cart_crash', H.x, H.y, 26, f); } else later2(1, chk); }; later2(1, chk); }); return; }
    if (!front(e) && d < bx + hk * 1.2 && t >= (e._bgTail || 0) && Math.random() < 0.3 * r) { e._bgTail = t + Math.round(300 / r); const life = Math.round(22 * wk); e.flash = 8; e._bgAct = t + life + 8; st('tail');
      setLater(e, life, () => { e.face = Math.sign(H.x - e.x) || -e.face; elx('club_sweep', e.x + e.face * hk * 0.6, e.y, 26, e.face); if (Math.hypot(H.x - e.x, (H.y - e.y) * 1.6) < bx + hk * 1.1) hitHero(e, 1.2, 0.7); }); } }
  const later2 = (f, fn) => { f = Math.max(2, Math.round(f)); if (G.STORY && G.STORY.later) G.STORY.later(f, fn); else setTimeout(fn, f * 17); };
  const setLater = (e, f, fn) => later2(f, () => { if (e.st === 'dead' || e.hp <= 0) return; fn(); });
  /* 受擊：鐵壁的格擋、盾反、破防；一般攻擊打不斷 */
  const do0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (!e || e.st === 'dead') return do0.apply(this, arguments);
    const arm = ARM(e), st0 = e.st, t0 = e.t, mv0 = e.mv, h0 = e.hp, fr = arm && !(opt && opt.party) && front(e), gd = arm && e._gdT > G.t && fr;
    if (arm && e._brkT > G.t && G.DZ) G.DZ.add(0.3);
    const r = do0.apply(this, arguments);
    try { if (arm && e.st !== 'dead') {
        if (gd) { const dealt = Math.max(0, h0 - e.hp); e.hp = Math.min(e.hpMax, e.hp + dealt * 0.6); if (G.t % 3 === 0) try { G.spawnFx('feedback_guard_b', 0, e.x + e.face * 16, e.y - HK(e.y) * 0.55, e.face, SC.depth(e.y) * 1.2); } catch (_) {}
          e._gdHits = (e._gdHits || 0) + 1; if (big && !(opt && opt.rune)) e._gdHv = (e._gdHv || 0) + 1; st('blocked');
          if (e._gdHv >= 2) guardBreak(e); else if (e._gdHits >= 3) { e.st = 'walk'; e.t = 0; bash(e); return r; } }
        if (!big && e.st === 'hurt' && st0 !== 'hurt' && !(e._brkT > G.t)) { e.st = st0; e.t = t0; e.mv = mv0; e.kb = 0; } } } catch (_) {}
    return r; };
  const os1 = G.oniStep; G.oniStep = function (e) { if (e && e._bgAct > G.t && !e._etM && BIG(e) && !(e.stun > 0)) { e.t++; if (e.flash > 0) e.flash--; try { bigStep(e); } catch (_) {} return; }   /* 預警中站定 */
    const r = os1.apply(this, arguments);
    try { if (e && e.elite && !e._etI) init(e); if (ARM(e)) armStep(e); else if (BIG(e)) bigStep(e); } catch (x) { ST.err = String(x && x.stack || x).slice(0, 300); } return r; };
}));

/* ■ 364_foe_poise
 * 說明    : 一、精英韌性（霸體）
 *              ・韌性 16 點（困難以上 ×1.3；天命破魔 10 級 ×0.7）；普攻扣 1、重擊 2.5、技能 2.5×倍率（上限 2 倍）、夥伴／盟友 0.5。
 *              ・韌性還在：任何攻擊都打不出硬直（擊退 ×0.3），暈眩時間減半；身上金色輪廓。
 *              ・韌性歸零＝破韌：倒地 1.5 秒＋破綻 3 秒（受傷 +30%），甲片碎裂；之後韌性回滿。3 秒沒被打，每秒回 20%。
 *           二、一般怪霸體
 *              ・重甲、巨體、突擊類：起手後（出招中）重擊也打不斷。
 *              ・群聚、雜兵以外的類別：2 秒內被打 3 下 → 接下來 1 秒不硬直（頂刀）。
 *           三、閃避
 *              ・精英：連續被打 4 下（間隔 1 秒內）就脫身（側閃或後跳，0.3 秒打不到），冷卻 5 秒；破韌／暈眩中不會。
 *              ・突擊類一般怪：主角在面前出手時 8% 後跳（冷卻 6 秒）。
 *           四、震開
 *              ・精英：貼身 2 秒，或 2 秒內被打 6 下 → 紅光預兆 0.4 秒（不會被打斷）→ 震開主角＋0.5 倍攻擊傷害；冷卻 8 秒（困難以上 6 秒）。
 *              ・重甲、巨體類一般怪：貼身 2 秒觸發，冷卻 12 秒（困難以上 10 秒）。天命破魔 10 級：冷卻 ×1.3。
 *           五、不套用：頭目、頭目戰小兵、合戰建物／士兵、訓練假人、劍豪／道場（kg_／dj_）、召喚物、盟友。
 * 依賴    : 03_actors（damageOni／oniStep／drawOni／hurtHero）、131_foes（e._fc 類別、e.db 易傷）、139_foeai（knockHero）、
 *           26_boss（stompFx）、324_stfx2（armorPop）、353_elite_ai（ELITEAI.go 閃避位移）、12_anim（white 剪影）。
 */
G.MOD(3300, '364_foe_poise', (function () {
  'use strict';
  const H = G.H, SC = G.SC, A = G.ANIM, K = G.FN.hhAt;
  const di = G.FN.diff, fate = id => (G.PEAK && G.PEAK.fl ? G.PEAK.fl(id) : 0), brk = () => (fate('hama') >= 10 ? 0.7 : 1);
  const OKF = e => !!(e && !e.boss && !e.bb && !e.ally && !e.train && !e.kz && !e.hwObj && !e._summ && !e._rg && e.st !== 'dead' && e.hp > 0 && !/^(kg_|dj_)/.test(e.type || ''));
  const ARMC = c => c === 'armor' || c === 'giant' || c === 'assault', TOPC = c => !!c && c !== 'swarm' && c !== 'grunt', PUSHC = c => c === 'armor' || c === 'giant';
  const dist = e => Math.hypot(H.x - e.x, (H.y - e.y) * 1.6);
  const pop = (e, v, col) => G.NUMS.push({ x: e.x, y: e.y - K(e.y) * (e.ratio || 1) - 18, v, t: 0, col });
  const ST = { brk: 0, esc: 0, back: 0, push: 0, sa: 0, bk: 0 };   /* 測試統計 */
  const elx = (n, x, y, life, face) => { try { G.YSK.ELFX.go({ x, y, face: face || 1 }, n, x, y, { g: 1 }, life || 26); } catch (_) {} };   /* 同 353 */

  /* ---------- 一、精英韌性 ---------- */
  function ptInit(e) { if (e._pqm) return; e._pqm = Math.round(16 * (di() >= 2 ? 1.3 : 1) * brk() * 10) / 10; e._pq = e._pqm; e._pqHit = 0; }
  const intact = e => e.elite && e._pqm > 0 && !(e._pbT > G.t);
  function hitVal(big, mult, opt) { if (opt && (opt.party || opt.mg)) return 0.5; const a = H.act; if (a && (a.kind === 'skill' || a.kind === 'ult')) return 2.5 * Math.min(2, Math.max(0.5, mult || 1)); return big ? 2.5 : 1; }
  function breakPt(e) { ST.brk++; const up = G.GROW && G.GROW.lieUp ? G.GROW.lieUp() : 0; e._pbT = G.t + 90 + up; e.stun = Math.max(e.stun || 0, 90 + up); e._psn = e.stun; e._ccRaw = 1; e.st = 'hurt'; e.t = 0; e._pushT = 0; e._pm = null;
    e.db = e.db || {}; e.db.vuln = Math.max(e.db.vuln || 0, 30); e.db.vulnT = Math.max(e.db.vulnT || 0, 180); e._pq = e._pqm;
    pop(e, '破韌', '#ffd36a'); if (G.STFX2 && G.STFX2.armorPop) try { G.STFX2.armorPop(e, false); } catch (_) {} SC.shake = Math.max(SC.shake || 0, 4); G.hitstop = Math.max(G.hitstop || 0, 4); }

  /* ---------- 受擊：霸體、頂刀、連擊計數 ---------- */
  const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (!OKF(e)) return d0.apply(this, arguments);
    const st0 = e.st, t0 = e.t, mv0 = e.mv, r = d0.apply(this, arguments);
    try { if (e.st === 'dead' || e.hp <= 0) return r; const c = e._fc, t = G.t, hero = !(opt && (opt.party || opt.mg));
      e._hq = (e._hq || []).filter(x => t - x < 120); e._hq.push(t); if (hero) { e._chain = t - (e._chLast || -999) < 60 ? (e._chain || 0) + 1 : 1; e._chLast = t; }
      let keep = false;
      if (e.elite) { ptInit(e); if (!(e._pbT > t)) { e._pq -= hitVal(big, mult, opt) * (hero && G.GROW && G.GROW.tgK ? G.GROW.tgK() : 1); e._pqHit = t; if (e._pq <= 0) breakPt(e); else keep = true; } }
      else { if (ARMC(c) && st0 === 'atk') keep = true; if (TOPC(c)) { if (e._saT > t) keep = true; else if (e._hq.length >= 3) { e._saT = t + 60; e._hq = []; keep = true; ST.sa++; } } }
      if (e._pushT > t) keep = true;   /* 震開預兆中不會被打斷 */
      if (keep && e.st === 'hurt' && st0 !== 'hurt') { e.st = st0; e.t = t0; e.mv = mv0; if (e.kb) e.kb *= 0.3; }
      if (e.elite && hero && !e._cg && e._chain >= 4 && !(e._escT > t) && !(e._pbT > t) && !(e.stun > 0) && !(e._pushT > t)) escape(e);
    } catch (x) { ST.err = String(x && x.stack || x).slice(0, 300); }
    return r; };

  /* ---------- 二、閃避位移 ---------- */
  function move(e, tx, ty, n) { if (!SC.walkable(tx, ty)) { if (SC.walkable(tx, e.y)) ty = e.y; else return false; } e._pm = { x0: e.x, y0: e.y, tx, ty, n, i: 0 }; e.st = 'walk'; e.t = 0; e._ivT = G.t + Math.min(n, 18); e.flash = 6; return true; }
  function escape(e) { const k = K(e.y), f = Math.sign(e.x - H.x) || 1, side = Math.random() < 0.5;
    const tx = side ? e.x + f * k * 0.4 : e.x + f * k * 1.5, ty = side ? e.y + (Math.random() < 0.5 ? -1 : 1) * k * 0.6 : e.y;
    if (move(e, tx, ty, side ? 10 : 12)) { e._escT = G.t + 300; e._chain = 0; ST.esc++; elx('drop_dust', e.x, e.y, 24, e.face); } }
  let lastAct = null;
  function swing() { const a = H.act; if (!a || a === lastAct) return; lastAct = a; if (!/^(atk|skill|ult)$/.test(a.kind)) return;
    for (const e of G.E) { if (!OKF(e) || e.elite || e._fc !== 'assault' || e._pm || e.stun > 0 || e.st === 'atk' || (e._bkT || 0) > G.t) continue;
      const k = K(e.y), dx = e.x - H.x; if (Math.sign(dx) !== (H.face || 1) || Math.abs(dx) > k * 2 || Math.abs(e.y - H.y) > k * 0.6) continue;
      if (Math.random() >= 0.08 * brk()) continue; e._bkT = G.t + 360; if (move(e, e.x + (Math.sign(dx) || 1) * k * 1.2, e.y, 12)) ST.back++; } }

  /* ---------- 三、震開 ---------- */
  function pushCd(e) { const hard = di() >= 2; return Math.round((e.elite ? (hard ? 360 : 480) : (hard ? 600 : 720)) / brk()); }
  function pushTick(e) { const t = G.t, c = e._fc; if (!(e.elite || PUSHC(c))) return;
    if (e._pushT) { if (t < e._pushT) return; e._pushT = 0; doPush(e); return; }
    if ((e._puCd || 0) > t || e.stun > 0 || e._pm || e._cg || (e._pbT > t)) { e._ct = 0; return; }   /* 聚氣中不脫身、不震開：那是玩家打斷牠的機會 */
    const rr = (G.bodyX ? G.bodyX(e) : 0) + K(e.y) * 0.9, near = dist(e) < rr || allies().some(o => Math.hypot(o.x - e.x, (o.y - e.y) * 1.6) < rr);   /* 夥伴、盟友貼身也算 */ e._ct = near ? (e._ct || 0) + 1 : Math.max(0, (e._ct || 0) - 2);
    const many = e.elite && (e._hq || []).filter(x => t - x < 120).length >= 6;
    if (e._ct >= 120 || many) { e._pushT = t + 24; e._ct = 0; e._hq = []; e.st = 'walk'; e.t = 0; e.face = Math.sign(H.x - e.x) || e.face; } }
  function doPush(e) { const k = K(e.y), R = (G.bodyX ? G.bodyX(e) : 0) + k * 1.6; e._puCd = G.t + pushCd(e); ST.push++;
    const B = G.BOSS; try { if (!(B && B.stompFx && B.stompFx(e.x, e.y, R))) elx('rush_dust', e.x, e.y, 30, e.face); } catch (_) {}
    SC.shake = Math.max(SC.shake || 0, 7);
    if (dist(e) < R) { const hit = G.hurtHero(e.atk * 0.5, e.x); if (hit !== false && G.knockHero) G.knockHero(e.x, e.y, 2.4); }
    for (const o of allies()) { if (Math.hypot(o.x - e.x, (o.y - e.y) * 1.6) >= R) continue; if (G.MALLY && G.MALLY.list.includes(o)) G.MALLY.hurt(o, e.atk * 0.25); else if (G.PARTY && G.PARTY.hurt) G.PARTY.hurt(o, e.atk * 0.5, e.x, e); if (G.knockAlly) { o._kbG = 0; G.knockAlly(o, e.x, e.y, 2.4, 0.5); } } }
  const allies = () => (G.PARTY ? G.PARTY.list.filter(P => P.st !== 'down') : []).concat(G.MALLY ? G.MALLY.list.filter(s => s.map === SC.id && s.st !== 'dead' && !s.off) : []);

  /* ---------- 四、包抄 ---------- */
  const FLP = [0.15, 0.3, 0.5, 0.7, 0.7], RNG = c => c === 'ranged' || c === 'spirit';
  function flank(e) { const t = G.t; if (e.elite || RNG(e._fc) || e.st !== 'walk' || e.stun > 0 || H.hp <= 0) { e._flk = 0; return false; }
    if (G.PARTY && G.PARTY.targetOf && (G.PARTY.list.length || (G.QLURE && G.QLURE(e))) && G.PARTY.targetOf(e) !== H) { e._flk = 0; return false; }   /* r3.812.0：目標是終章盟友／任務保護對象時不包抄主角 */
    const k = K(e.y), d = dist(e) / k;
    if (!e._flk) { if (d > 3.2 || (e._flkN || 0) > t) return false; e._flkN = t + 150;
      const n = G.E.reduce((c, o) => c + (o !== e && OKF(o) && !RNG(o._fc) && dist(o) < k * 3.2 ? 1 : 0), 0);
      if (n < 1 || Math.random() >= FLP[di()]) return false; e._flk = 1; e._flkEnd = t + 150; e._flkS = Math.random() < 0.5 ? -1 : 1; ST.flk = (ST.flk || 0) + 1; }
    const back = Math.sign(e.x - H.x) === -(H.face || 1); if (back || t > e._flkEnd) { e._flk = 0; return false; }   /* 已經在背後（或逾時）→ 交回原本的近戰 */
    const tx = H.x - (H.face || 1) * k * 0.7, ty = H.y + e._flkS * k * (Math.abs(e.x - H.x) > k * 0.5 ? 0.55 : 0), dx = tx - e.x, dy = ty - e.y, L = Math.hypot(dx, dy) || 1, sp = 1.5 * SC.depth(e.y) * (e._csp || 1);
    const nx = e.x + dx / L * sp, ny = e.y + dy / L * sp * 0.7; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } else { e._flk = 0; return false; }
    e.face = Math.sign(dx) || e.face; e.t++; if (e.cd > 0) e.cd--; if (e.flash > 0) e.flash--; return true; }

  /* ---------- 每格 ---------- */
  const os0 = G.oniStep; G.oniStep = function (e) { if (!OKF(e)) return os0.apply(this, arguments);
    try { if (e.elite) { ptInit(e); if (e._pq < e._pqm && !(e._pbT > G.t) && G.t - (e._pqHit || 0) > 180 && G.t % 30 === 0) e._pq = Math.min(e._pqm, e._pq + e._pqm * 0.1);
        if (e.stun > 0 && e.stun < 1e8 && e.stun > (e._psn || 0) + 1 && intact(e)) e.stun = Math.ceil(e.stun * 0.5); }   /* 暈眩減半（新上的暈眩才算） */
      if (e._pm) { const m = e._pm; m.i++; const q = Math.min(1, m.i / m.n), ez = 1 - Math.pow(1 - q, 2), nx = m.x0 + (m.tx - m.x0) * ez, ny = m.y0 + (m.ty - m.y0) * ez;
        if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } if (m.i >= m.n) { e._pm = null; e.cd = Math.min(e.cd || 0, 10); } e.t++; if (e.flash > 0) e.flash--; e._psn = e.stun || 0; return; }
      if (e._pushT > G.t) { e.t++; if (e.flash > 0) e.flash--; e.face = Math.sign(H.x - e.x) || e.face; e._psn = e.stun || 0; return; }   /* 預兆：站定 */
      pushTick(e);
      /* 假動作：修羅以上 20% 出手時停頓 0.25 秒（起手到一半定住） */
      if (e.st === 'atk' && e._pst4 !== 'atk') e._dly = di() >= 3 && Math.random() < 0.2 ? 15 : 0; e._pst4 = e.st;
      if (e.st === 'atk' && e._dly > 0 && !e.atkHit && e.t * (1000 / 60) >= (e.atkMs || 0) * 0.3) { e._dly--; if (e.flash > 0) e.flash--; e._psn = e.stun || 0; return; }
      /* 包抄：近戰一般怪出手前有機率繞到主角背後（附近要有 2 隻以上近戰） */
      if (flank(e)) { e._psn = e.stun || 0; return; }
    } catch (x) { ST.err = String(x && x.stack || x).slice(0, 300); }
    const r = os0.apply(this, arguments); e._psn = e.stun || 0; return r; };
  /* 背擊：一般怪／精英近戰從背後打中 +25%（架勢本來就只擋正面） */
  let MEL = null; const os1 = G.oniStep; G.oniStep = function (e) { MEL = OKF(e) ? e : null; try { return os1.apply(this, arguments); } finally { MEL = null; } };
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { if (MEL && srcX !== undefined && Math.sign(srcX - H.x) === -(H.face || 1)) { atk *= 1.25; ST.bk++; } return hh0.call(this, atk, srcX); };
  (function hk() { if (!G.heroStep) return G.WAIT(hk, 60); const hs0 = G.heroStep; G.heroStep = function () { const r = hs0.apply(this, arguments); try { swing(); } catch (_) {} return r; }; })();

  /* ---------- 輪廓：霸體金色、震開預兆紅色 ---------- */
  function rim(e, u, fr, sc0, fl, col, a) { const sc = sc0 * (fr[8] || 1); const im = u.imgs[fr[7] || 0], R = G.GLR; if (!im) return; const ctx = G.ctx, P = 2.4 / (G.SC.zAt ? G.SC.zAt(e.y) || 1 : 1), X = e.x - fr[4] * sc, Y = e.y - fr[5] * sc, W = fr[2] * sc, H9 = fr[3] * sc;   /* 螢幕上約 2.5px */
    /* 往八個方向各偏一點、整片染色（顯示卡直接染，不必每一格動作做一張剪影再上傳） */
    ctx.save(); ctx.globalAlpha = a * 0.42 * (e.alpha === undefined ? 1 : e.alpha); if (fl) { ctx.translate(e.x * 2, 0); ctx.scale(-1, 1); }
    for (let i = 0; i < 8; i++) { const dx = Math.cos(i * 0.785) * P, dy = Math.sin(i * 0.785) * P; if (!R || !R.tint || !R.tint(im, col, X + dx, Y + dy, W, H9, fr)) { if (i === 0) { ctx.globalAlpha *= 1.6; const w = A.white(u, fr); if (w && w.width > 2) ctx.drawImage(w, X - P, Y - P, W + P * 2, H9 + P * 2); } break; } } ctx.restore(); }
  /* 03 畫身體之前叫（同一格、同一個位置）。原本在外面畫，拿到的是上一格的動作，換動作的瞬間旁邊會多出一塊黃色的影子 */
  G.OUTL = (e, u, fr, sc, fl) => { if (!OKF(e) || e.st === 'dead') return;
    if (e._pushT > G.t) rim(e, u, fr, sc, fl, '#ff4a3a', 0.55 + 0.35 * Math.sin(G.t * 0.8));
    else if (intact(e) || e._saT > G.t || (ARMC(e._fc) && !e.elite && e.st === 'atk')) rim(e, u, fr, sc, fl, '#ffd36a', e.elite ? 0.5 : 0.4); };
  /* 聚氣：身體發黃閃爍，越來越亮、越閃越快，放招前 4 格全亮 */
  G.CGLOW = (e, u, fr, sc0, fl) => { const c = e._cg, n = c.n || 1, q = Math.max(0, Math.min(1, (G.t - c.t) / n)), ph = Math.min(n, 150) * (0.1 * q + 0.183 * q * q * q) * 1.1, a = n - (G.t - c.t) <= 4 ? 0.9 : (0.2 + 0.7 * q) * (0.5 - 0.5 * Math.cos(ph)), R = G.GLR, im = u.imgs[fr[7] || 0], sc = sc0 * (fr[8] || 1), ctx = G.ctx; if (!im || a < 0.02) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * (e.alpha === undefined ? 1 : e.alpha); if (fl) { ctx.translate(e.x * 2, 0); ctx.scale(-1, 1); } const X = e.x - fr[4] * sc, Y = e.y - fr[5] * sc, W = fr[2] * sc, H9 = fr[3] * sc;
    if (!R || !R.tint || !R.tint(im, '#ffb020', X, Y, W, H9, fr)) { ctx.globalAlpha *= 0.5; A.whiteAt(u, fr, X, Y, W, H9); } ctx.restore(); };
}));
