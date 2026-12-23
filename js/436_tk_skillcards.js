/* ==========================================================================
 * 檔案    : js/436_tk_skillcards.js
 * 版本    : r3.834.0  (2026-12-23)　天下爭霸 v5：開局發展期、出兵後休整、收入與人口重算、威風降治安與逃兵、合戰士氣與軍令、武將獨立行動、敵將放招式卡、鏡頭縮放、探索試煉波數；右上主線欄只列主線，支線與委託要自己追蹤；外觀等頁拿掉說明文字
 * 舊版    : r3.833.0  (2026-12-23)　天下爭霸：全武將招式特效、切換武將蒼真留場、蒼真換武器、出征統一、布陣站定、頭目走到前線；特效計數卡死修正；上色改走顯示卡
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.826.0  (2026-12-22)　新增：天下爭霸武將招式卡（A 階段：讀卡、武將相容表、升級參數種類）
 * 說明    : 規格見專案文件 2026-12-22_0540_TENKA_SKILLCARDS_PLAN_v1（依 Tenka_Cards 229 人配池）。
 *           對外只有 G.TK.CARDS。只在天下爭霸生效；劇情、蒼真、頭目型武將（第二批）都不經過這裡。
 *           資料：a/tk/cards.json（tools/cards_build.py 從卡池設計文件轉出，唯一正式定義，勿手改）。
 *             cards[卡鍵]＝{ n 名, cat 動作類 01–28, pool 'n'一般／'ult'奧義, tag 專長, cd 秒, up 升級項目, L [I,II,III], rule 限制, use 用途, srcs 原招來源 }
 *             heroes[]＝名冊順序：{ no, n, at, main, sub[], start[s1,s2,u], pool{main,sub}{n,u}, atk 固有普攻, src 原表 S1–S4/U }
 *           A 階段：
 *             CARDS.load()        讀卡（進天下爭霸時才讀，約 108KB 壓縮後）
 *             CARDS.prof(武將名)  相容表：起手、本人奧義、白名單、每張卡用他自己的哪段動作；沒有可用動作＝該卡不發
 *             CARDS.pk(升級項目)  226 種升級項目 → 17 種參數（半徑、寬度、扇角、距離、段數、人數、時間、擊退、緩速、減傷、盾量、破勢、無視防禦、吸血、回復、增幅、傷害）
 *             CARDS.on(武將名)    這位武將走不走卡制（第一批：一般武將與夥伴；頭目、蒼真不走）
 * 依賴    : 401（TK.D）、431（TK.KZ.fxLoad 載特效）、03_actors（G.ANIM、G.enemyUnit）
 * ========================================================================== */
'use strict';
G.TK = G.TK || {};
(function () {
  const TK = G.TK, C = TK.CARDS = { D: null, ok: false };
  let pend = null;
  /* ---------- 讀卡 ---------- */
  C.load = function () {
    if (C.D) return Promise.resolve(C.D); if (pend) return pend;
    pend = fetch('a/tk/cards.json?v=' + G.VER).then(r => { if (!r.ok) throw new Error('cards.json ' + r.status); return r.json(); }).then(d => { index(d); return C.D; });
    pend.catch(e => { pend = null; console.warn('tk cards', e); });
    return pend; };
  /* ---------- 隱藏奧義（文件「獨立三級表」開放的 6 招）：天下爭霸「秘傳試煉」打贏該頭目才解鎖 ---------- */
  const HID = {
    '00002': { n: '玉藻前九重', boss: '白九尾', cat: '17', catn: '吐息與光束', up: '光束寬度', L: [1, 1.1, 1.2], rule: '先顯示間隙，分身只畫殘影，本體光束一次。' },
    '00003': { n: '雷神降臨', boss: '雷獸王', cat: '20', catn: '落雷與電擊', up: '雷暴波數', L: [{ v: 2, u: '波' }, { v: 3, u: '波' }, { v: 4, u: '波' }], rule: '先出地點預警，分波分攤總額。' },
    '00005': { n: '天叢雲劍氣', boss: '八岐大蛇', cat: '03', catn: '直射與散射', up: '劍氣扇面', L: [{ v: 45, u: '度' }, { v: 60, u: '度' }, { v: 75, u: '度' }], rule: '三道共用一個命中段，近身不三倍。' },
    '00007': { n: '鬼神亂舞', boss: '酒吞童子', cat: '06', catn: '連擊與多段', up: '末震半徑', L: [1, 1.1, 1.2], rule: '兩輪折返，阻擋就停。' },
    '00013': { n: '吞噬領域', boss: '道摩', cat: '25', catn: '吸入與牽引', up: '領域半徑', L: [1, 1.08, 1.15], rule: '只拉小兵一次。主將不移位，城牆與器具免拉。' },
    '00014': { n: '八艘飛', boss: '源義經', cat: '12', catn: '跳擊與俯衝', up: '索敵上限', L: [{ v: 2, u: '人' }, { v: 3, u: '人' }, { v: 4, u: '人' }], rule: '總共八跳，單人可重訪但共用總額，末跳有硬直。' } };
  C.HID = HID; C.hidByName = nm => Object.keys(HID).find(k => HID[k].n === nm) || null;
  C.hidOpen = k => !!(TK.S && TK.S.cards && TK.S.cards.hid && TK.S.cards.hid[k]);
  /* 這位武將可以抽的隱藏（名冊有候選、已解鎖、還沒學） */
  C.hidFor = function (n) { const h = C.HB[n], r = H(n) && H(n).cards; if (!h || !r || !(h.hid || []).length) return []; return h.hid.map(C.hidByName).filter(k => k && C.hidOpen(k) && !r.known[k]); };
  function index(d) { const by = {}, tag = {}, ban = new Set(d.ban || []); for (const k in d.cards) { const c = d.cards[k]; c.k = k; if (!c.tag) continue; (tag[c.tag] = tag[c.tag] || []).push(k); }
    for (const k in HID) { const z = HID[k]; d.cards[k] = Object.assign({ k, use: '隱藏', pool: 'ult', hid: 1, cd: 45, tag: '' }, z); }   /* 隱藏奧義：不進一般抽選，只走獨立隱藏席 */
    for (const h of d.heroes) by[h.n] = h; C.D = d; C.HB = by; C.TAG = tag; C.BAN = ban; C.ok = true; C._pf = {}; }
  /* 可以發的卡：用途「可抽」、不是秘傳、不是排除 */
  /* 兄弟、雙人合擊、變身類（文件列排除／待適配）：天下爭霸改寫成單人版，只發給原本的主人（照 Laymu 決定：複製出來修改） */
  const OWNX = { '10006': { h: ['鎌鼬長兄', '鎌鼬次兄', '鎌鼬三弟'], ty: 'n' }, '17019': { h: ['赫灼', '沙霧'], ty: 'u' }, '17002': { h: ['赫灼'], ty: 'n' }, '17007': { h: ['沙霧'], ty: 'n' },
    '08012': { h: ['命運三女神'], ty: 'u' }, '15046': { h: ['雅典娜'], ty: 'n' }, '15057': { h: ['宙斯'], ty: 'u' }, '08014': { h: ['德古拉', '吸血鬼新娘'], ty: 'u' } };
  C.OWNX = OWNX; C.drawFor = (n, k) => C.drawable(k) || !!(OWNX[k] && OWNX[k].h.includes(n));
  C.drawable = k => { const c = C.D && C.D.cards[k]; return !!(c && c.use === '可抽' && !C.BAN.has(k) && (c.cat !== '27' || !!C.sumOf(k))); };   /* 27 召喚與分身：先停發（之後改寫成天下爭霸我方召喚物再開） */
  /* ---------- 升級項目 → 參數種類 ---------- */
  const PK = [
    [/震波強度|地格傷害|揭露衝擊|火焰傷害/, 'dmg'], [/封印節點|可移除增益|炎印灼燒|後跳追魂箭|雷域脈衝/, 'n'],
    [/擊退|震退|拉回/, 'kb'], [/緩速|牽制緩速/, 'slow'], [/減傷/, 'dr'], [/盾量/, 'shield'], [/破勢|失衡/, 'brk'], [/無視防禦/, 'pen'], [/吸血/, 'steal'],
    [/回復|自療|復起生命|每秒回復|回復損失/, 'heal'], [/增幅|下招減冷/, 'buff'],
    [/半徑|直徑|覆蓋/, 'r'], [/扇角|扇面|展開角|夾角|弧寬|散射角/, 'ang'], [/寬|厚度/, 'w'],
    [/距離|射程|長度|行程|鏈長|路徑|軌跡/, 'dist'],
    [/人數|上限|目標|對象|敵人|穿透/, 'tgt'],
    [/時間|時長|存續|持續|窗口|停留/, 'dur'],
    [/數|段|次|輪|圈|密度|連射|齊射|連刺|連段|追擊|回掃|連發/, 'n'] ];
  C.pk = up => { for (const [re, k] of PK) if (re.test(up || '')) return k; return 'misc'; };
  /* 某張卡某一級的值：L 是 I／II／III 的最終值（不逐級累乘）；數字或 {v,u} */
  C.val = (k, lv) => { const c = C.D.cards[k]; if (!c || !c.L) return 1; const v = c.L[Math.max(0, Math.min(2, (lv || 1) - 1))]; return typeof v === 'number' ? v : v && typeof v.v === 'number' ? v.v : 1; };
  /* ---------- 動作：卡的動作類別 → 這位武將自己圖集裡的哪段 ---------- */
  const ATK = /^(atk\d|attack\d?|normal_\d|slash\d?|strike|combo)$/, SKL = /^(skill\d?|cast|special|magic|spell|sk_[A-Z]\d|sk_(autonomous|command|smallCombo|grandCombo))$/;
  const PREF = {   /* 動作類 → 想用的動作（照順序找，找到第一個存在的） */
    move: [/^(dash|run|rush|charge)$/, ATK, SKL], melee: [ATK, SKL], shoot: [/^(bow|shoot|throw|aim)$/, SKL, ATK], cast: [SKL, /^(bless|pray|command|raise_spear|point|call)$/, ATK],
    guard: [/^(guard|counter|brace|barrier)$/, SKL, ATK], roar: [/^(roar|howl|cheer|caw)$/, SKL, ATK] };
  const CATK = { '01': 'move', '12': 'move', '13': 'move', '02': 'melee', '05': 'melee', '06': 'melee', '07': 'melee', '08': 'melee', '09': 'melee', '10': 'melee', '11': 'melee', '14': 'guard',
    '03': 'shoot', '16': 'shoot', '15': 'guard', '24': 'roar', '04': 'cast', '17': 'cast', '18': 'cast', '19': 'melee', '20': 'cast', '21': 'cast', '22': 'melee', '23': 'cast', '25': 'cast', '26': 'cast', '27': 'cast', '28': 'cast' };
  const COMBAT = /atk|attack|slash|strike|cut|skill|cast|bow|shoot|throw|dash|swing|punch|kick|spell|magic|sk_|claw|bite|normal|thrust|counter|guard|roar|smash|stab|combo/;
  function actsOf(at) { const A = G.ANIM, u = (A && A.get(at)) || (G.enemyUnit && G.enemyUnit(at)); return u && u.act ? Object.keys(u.act).filter(x => { const f = u.act[x] && u.act[x].f; return !f || f.length >= 2; }) : null; }   /* 單張圖（道具、碎石、牌位）不是動作 */
  C.clip = function (n, k) { const p = C.prof(n), c = C.D.cards[k]; if (!p || !p.acts || !c) return null;
    const own = (c.srcs || []).map(s => String(s.clips || '').split(',')).flat().find(x => x && p.acts.includes(x) && !/idle|walk|run$/.test(x)); if (own) return own;   /* 原招本人的動作 */
    for (const re of PREF[CATK[c.cat] || 'melee']) { const a = p.acts.find(x => re.test(x)); if (a) return a; }
    return p.acts.find(x => COMBAT.test(x)) || p.acts.find(x => NEAR.test(x)) || p.acts.find(x => !/^(idle|walk|run|death|dead|down|hurt|hit|talk|dialogue|sleep|sit)/.test(x)) || 'idle'; };   /* 沒有戰鬥動作：找最接近的（舉矛、祈禱、號令…），再沒有就原地出招 */
  const NEAR = /raise_spear|bless|pray|command|point|call|work|forge|lift|cheer|clap|wave|give|caw|inspect|gaze/;
  /* ---------- 武將相容表 ---------- */
  C.prof = function (n) { if (!C.ok) return null; if (C._pf[n] && C._pf[n].acts) return C._pf[n]; const h = C.HB[n]; if (!h) return null;
    const acts = actsOf(h.at), st = h.start || [], p = { n, no: h.no, at: h.at, main: h.main, sub: h.sub || [], s1: st.find(e => e.slot === 's1'), s2: st.find(e => e.slot === 's2'), u: st.find(e => e.slot === 'u'), pool: h.pool, atk: h.atk, src: h.src || null, acts };   /* src＝原名冊招的類型表（S1～S4、U）：原本漏帶，「射」「旋」「突」的起手招全被當成前方斬 */
    p.combat = !!(acts && acts.some(x => COMBAT.test(x)));
    const all = new Set(); for (const side of ['main', 'sub']) for (const ty of ['n', 'u']) for (const k of (h.pool[side] || {})[ty] || []) all.add(k);
    for (const k in OWNX) if (OWNX[k].h.includes(n)) { const L = ((p.pool = JSON.parse(JSON.stringify(p.pool))).main = p.pool.main || {}); (L[OWNX[k].ty] = L[OWNX[k].ty] || []).includes(k) || L[OWNX[k].ty].push(k); all.add(k); }
    p.white = [...all].filter(k => C.drawFor(n, k));   /* 白名單（只留可發的） */
    C._pf[n] = p; return p; };
  /* 走不走卡制：第一批＝一般武將＋夥伴；頭目型、蒼真、只有對話動作的（37 位）不走 */
  C.on = function (n) { const S = TK.S; if (!C.ok || !S || !(S.cards && S.cards.on)) return false; const b = (TK.D.HB || {})[n]; if (!b || !b.at || b.at === 'hero') return false;
    return !!C.HB[n]; };   /* r3.826：頭目也走卡制（原招能用的用頭目原招，其餘由 431 照卡施放） */   /* 只有對話動作的武將也走卡制：用最接近的動作出招（Laymu 定案：不等動作圖，特效要出來） */
  /* ======================================================================
   * B 階段：升級發牌、三選一、提交、存檔
   *   TK.S.cards＝{ on, seed }；TK.S.H[武將].cards＝{ v, known{卡鍵:級}, slots[4], ult, got[已領等級], q[待處理里程碑], offer, rev }
   *   起手沒有卡號（原名冊招）的卡鍵＝'@s1'／'@s2'，本人奧義沒有卡號＝'@u'。
   *   一般手 Lv5、8、10、13、15、18、20、23、25、32、42；奧義手 Lv30、35、40、45、50。
   * ====================================================================== */
  const NLV = [5, 8, 10, 13, 15, 18, 20, 23, 25, 32, 42], ULV = [30, 35, 40, 45, 50];
  C.NLV = NLV; C.ULV = ULV;
  const H = n => TK.S && TK.S.H && TK.S.H[n];
  const skey = (e, d) => (e && e.code) || d;   /* 起手、本人奧義的卡鍵 */
  C.keys = n => { const p = C.prof(n); if (!p) return null; const s1 = skey(p.s1, '@s1'), s2 = skey(p.s2, '@s2'), u = skey(p.u, '@u');   /* 共用演出組（颯、汐音、白丸）：同一卡鍵出現在兩格＝各自獨立，後面那格改用格位鍵 */
    return { s1, s2: s2 === s1 ? '@s2' : s2, u: u === s1 || u === s2 ? '@u' : u }; };
  /* 卡的顯示資料（起手原名冊招也有：名稱、升級項目、三級值） */
  C.card = function (n, k) { if (k && k[0] === '@') { const p = C.prof(n), e = p && p[k.slice(1)]; return e ? { k, n: e.n, up: e.up, L: e.L, pool: k === '@u' ? 'ult' : 'n', own: 1, src: e.src } : null; }
    const c = C.D.cards[k], p = C.prof(n), ks = C.keys(n), sl = ks ? (k === ks.u ? 'u' : k === ks.s1 ? 's1' : k === ks.s2 ? 's2' : null) : null, e = sl && p && p[sl];
    if (e) return Object.assign({}, c || {}, { k, n: e.n || (c && c.n), up: e.up || (c && c.up), L: e.L || (c && c.L), pool: sl === 'u' ? 'ult' : 'n', own: 1, src: e.src, nocard: !c });   /* 本人起手、奧義：格位決定一般或奧義；共用庫沒有這組（待補畫面）也照個人頁 */
    return c || null; };
  C.lvOf = (n, k) => { const r = H(n) && H(n).cards; return (r && r.known[k]) || 0; };
  /* 專用亂數：跟策略亂數 S.rs 分開；同一位武將、同一個里程碑永遠同一手（重開、切畫面不重擲） */
  function rng(n, lv, kind) { let h = ((TK.S.cards && TK.S.cards.seed) || 1) >>> 0; const str = n + '|' + lv + '|' + kind; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 2654435761) >>> 0;
    return () => { h = (h + 0x6D2B79F5) | 0; let a = h; a = Math.imul(a ^ a >>> 15, a | 1); a ^= a + Math.imul(a ^ a >>> 7, a | 61); return ((a ^ a >>> 14) >>> 0) / 4294967296; }; }
  /* 武將的卡資料（第一次要用時才建）；等級已過的里程碑補排 */
  C.rec = function (n) { const h = H(n); if (!h || !C.on(n)) return null; let r = h.cards; const ks = C.keys(n); if (!ks) return null;
    if (!r) { r = h.cards = { v: 1, known: {}, slots: [ks.s1, ks.s2, null, null], ult: null, got: [], q: [], offer: null, rev: 0 }; r.known[ks.s1] = 1; r.known[ks.s2] = 1; }
    for (const L of NLV.concat(ULV)) if ((h.lv || 1) >= L && !r.got.includes(L) && !r.q.includes(L) && !(r.offer && r.offer.lv === L)) r.q.push(L);
    r.q.sort((a, b) => a - b); return r; };
  /* 只看不寫（武將資訊的技能分頁；在野、敵方武將沒有紀錄時顯示起手兩招） */
  C.peek = function (n) { const h = H(n); if (!h || !C.on(n)) return null; if (h.cards) return h.cards; const ks = C.keys(n); if (!ks) return null; const kn = {}; kn[ks.s1] = 1; kn[ks.s2] = 1; return { known: kn, slots: [ks.s1, ks.s2, null, null], ult: null }; };
  /* 新局：開卡制、給種子（舊存檔沒有 S.cards＝不開） */
  C.newGame = function () { const S = TK.S; if (!S) return; S.cards = { on: true, seed: ((S.rs >>> 0) ^ 0x5bd1e995) >>> 0 || 7 }; };
  /* 升級通知（412 gainXp 每升一級呼叫）：排里程碑；電腦勢力直接自動選 */
  C.onLv = function (n, lv) { if (!C.ok || !TK.S || !TK.S.cards || !TK.S.cards.on) return; const r = C.rec(n); if (!r) return; const h = H(n);
    if (h.f !== TK.S.pf) C.auto(n); };
  /* 合法候選 */
  function poolOf(n, kind) { const p = C.prof(n), r = C.rec(n), out = { main: [], sub: [] }; if (!p || !r) return out;
    for (const side of ['main', 'sub']) for (const k of ((p.pool[side] || {})[kind] || [])) if (C.drawFor(n, k) && !r.known[k] && !out.main.includes(k) && !out.sub.includes(k)) out[side].push(k);
    return out; }
  const tagOf = k => (C.D.cards[k] || {}).tag || '';
  function pickN(P, R, cnt) { const res = [], A = { main: P.main.slice(), sub: P.sub.slice() };   /* 主副池 3:1；池內先等機率挑標籤，再挑一張；不放回 */
    while (res.length < cnt && (A.main.length || A.sub.length)) { const side = !A.sub.length ? 'main' : !A.main.length ? 'sub' : (R() < 0.75 ? 'main' : 'sub'), L = A[side];
      const tags = [...new Set(L.map(tagOf))], tg = tags[Math.floor(R() * tags.length)], T = L.filter(k => tagOf(k) === tg), k = T[Math.floor(R() * T.length)]; res.push(k); L.splice(L.indexOf(k), 1); }
    return res; }
  /* 做出一手（存在 r.offer；同一手只做一次） */
  C.offer = function (n) { const r = C.rec(n); if (!r) return null; if (r.offer) return r.offer; if (!r.q.length) return null;
    const lv = r.q[0], kind = ULV.includes(lv) ? 'u' : 'n', R = rng(n, lv, kind), opts = [];
    if (kind === 'n') { const up = r.slots.filter(k => k && (r.known[k] || 0) < 3); if (up.length) opts.push({ t: 'up' });
      const P = poolOf(n, 'n'); for (const k of pickN(P, R, up.length ? 2 : 3)) opts.push({ t: 'new', k }); }
    else { const ks = C.keys(n); if (r.ult && (r.known[r.ult] || 0) < 3) opts.push({ t: 'up', k: r.ult });
      const HC = H(n).f === TK.S.pf ? C.hidFor(n) : []; if (HC.length) { r.hm = r.hm || 0; if (R() < 0.1 || r.hm >= 4) { opts.push({ t: 'new', k: HC[Math.floor(R() * HC.length)], hid: 1 }); r.hm = 0; } else r.hm++; }   /* 獨立隱藏席：每手 10%，連四手沒出第五手必出；沒資格不計 */
      const P = poolOf(n, 'u'), L = P.main.concat(P.sub).filter(k => k !== ks.u); const own = !r.known[ks.u];
      const bag = (own ? [ks.u] : []).concat(L), w = k => (k === ks.u ? 3 : 1);   /* 本人奧義權重 3，其他 1；不放回 */
      while (opts.length < 3 && bag.length) { const tot = bag.reduce((a, k) => a + w(k), 0); let x = R() * tot, i = 0; for (; i < bag.length; i++) { x -= w(bag[i]); if (x <= 0) break; } const k = bag.splice(Math.min(i, bag.length - 1), 1)[0]; opts.push({ t: 'new', k }); } }
    r.offer = { id: n + '#' + lv, lv, kind, opts, rev: r.rev }; return r.offer; };
  /* 提交：choice＝{ i 選第幾項, k 強化哪招（'up' 時）, slot 新招放哪格（可替換）}；先在副本算，驗完才換；存檔失敗整個還原 */
  C.pick = function (n, id, choice) { const h = H(n), r0 = h && h.cards; if (!r0 || !r0.offer || r0.offer.id !== id || r0.offer.rev !== r0.rev) return { ok: false, why: '這一手已經處理過' };
    const o = r0.offer, op = o.opts[choice.i]; if (!op) return { ok: false, why: '沒有這個選項' };
    const r = JSON.parse(JSON.stringify(r0));
    if (op.t === 'up') { const k = op.k || choice.k; if (!k || !(o.kind === 'u' ? r.ult === k : r.slots.includes(k)) || (r.known[k] || 0) >= 3) return { ok: false, why: '這招不能再強化' }; r.known[k]++; }
    else if (o.kind === 'u') { r.known[op.k] = r.known[op.k] || 1; r.ult = op.k; }
    else { const sl = choice.slot != null ? choice.slot : r.slots.indexOf(null); if (sl < 0 || sl > 3) return { ok: false, why: '請選要替換的格子' }; r.known[op.k] = r.known[op.k] || 1; r.slots[sl] = op.k; }
    r.got.push(o.lv); r.q = r.q.filter(x => x !== o.lv); r.offer = null; r.rev++;
    if (new Set(r.slots.filter(Boolean)).size !== r.slots.filter(Boolean).length) return { ok: false, why: '同一招不能裝兩格' };
    h.cards = r; if (h.f === TK.S.pf && !TK.save('auto')) { h.cards = r0; return { ok: false, why: '存檔失敗，請再試一次' }; }
    return { ok: true }; };
  /* 戰前換裝：已學的招自由換（不重抽、不消耗） */
  C.equip = function (n, slot, k) { const h = H(n), r = h && h.cards; if (!r) return false; if (slot === 'u') { if (!r.known[k] || (C.card(n, k) || {}).pool !== 'ult') return false; r.ult = k; r.rev++; return true; }
    if (k && (!r.known[k] || r.slots.includes(k) || (C.card(n, k) || {}).pool === 'ult')) return false; r.slots[slot] = k || null; r.rev++; return true; };
  /* 電腦（和玩家委任）：有空格學新招；格子滿了只強化，不換招（Laymu 定案）；全部 III 才略過 */
  C.auto = function (n) { let g = 0; while (g++ < 20) { const o = C.offer(n); if (!o) return; const r = C.rec(n);
      let ch = null; const upI = o.opts.findIndex(x => x.t === 'up'), newI = o.opts.findIndex(x => x.t === 'new');
      if (o.kind === 'u') ch = !r.ult && newI >= 0 ? { i: newI } : upI >= 0 ? { i: upI } : null;   /* 奧義：沒有就學，有了只強化 */
      else if (r.slots.includes(null) && newI >= 0) ch = { i: newI };
      else if (upI >= 0) { const k = r.slots.filter(x => x && (r.known[x] || 0) < 3).sort((a, b) => (r.known[b] || 0) - (r.known[a] || 0))[0]; ch = { i: upI, k }; }
      if (!ch) { r.got.push(o.lv); r.q = r.q.filter(x => x !== o.lv); r.offer = null; r.rev++; continue; }   /* 沒有可做的：結清這一手 */
      const res = C.pick(n, o.id, ch); if (!res.ok) { r.offer = null; r.got.push(o.lv); r.q = r.q.filter(x => x !== o.lv); r.rev++; } } };
  /* 玩家待處理的武將 */
  C.pend = () => { const S = TK.S; if (!C.ok || !S || !S.cards || !S.cards.on) return []; return Object.keys(S.H).filter(n => S.H[n].f === S.pf && C.on(n) && C.rec(n) && (C.rec(n).q.length || C.rec(n).offer)); };
  /* 出征快照（戰場只讀） */
  C.snap = function (n) { const r = C.rec(n); if (!r) return null; return { n, slots: r.slots.map(k => k ? { k, lv: r.known[k] || 1 } : null), ult: r.ult && (H(n).lv || 1) >= 30 ? { k: r.ult, lv: r.known[r.ult] || 1 } : null, alv: (H(n).lv || 1) >= 30 ? 3 : (H(n).lv || 1) >= 15 ? 2 : 1 }; };
  /* ---------- 接點（不改別的檔：包一層） ----------
   * TK.load 讀完天下資料後順便讀卡；TK.newGame 之後開卡制；TK.gainXp 每升一級通知 onLv */
  (function hk() { if (!TK.load || !TK.newGame || !TK.gainXp) return setTimeout(hk, 50);
    const ld = TK.load; TK.load = function () { return ld.apply(this, arguments).then(d => C.load().then(() => d, () => d)); };
    const ng = TK.newGame; TK.newGame = function () { const r = ng.apply(this, arguments); try { C.newGame(); } catch (e) { console.warn('tk cards newGame', e); } return r; };
    const gx = TK.gainXp; TK.gainXp = function (n) { const h = TK.S && TK.S.H[n], lv0 = h ? h.lv || 1 : 0, r = gx.apply(this, arguments);
      if (h && (h.lv || 1) > lv0) try { for (let L = lv0 + 1; L <= h.lv; L++) C.onLv(n, L); } catch (e) { console.warn('tk cards lv', e); } return r; }; })();
  /* ---------- 滿級熟練（Lv50 後每三場有效勝利，升一個在裝未滿的招；只升級，不發新牌） ----------
   * 有效勝利＝野戰、攻城、守城分出勝負且對方有兵；同一場（戰果序號）只算一次；撤退方不算勝。 */
  C.mastery = function (n, key) { const h = H(n), r = h && h.cards; if (!r || (h.lv || 1) < 50 || !C.on(n)) return null; r.mwK = r.mwK || []; if (r.mwK.includes(key)) return null; r.mwK.push(key); if (r.mwK.length > 6) r.mwK.shift();
    r.mw = (r.mw || 0) + 1; if (r.mw % 3) return null; const L = r.slots.concat([r.ult]).filter(k => k && (r.known[k] || 0) < 3).sort((a, b) => r.known[a] - r.known[b]); if (!L.length) return null;
    r.known[L[0]]++; r.rev = (r.rev || 0) + 1; return L[0]; };
  (function hkR() { if (!TK.resolve || !TK.battleOf) return setTimeout(hkR, 50); const rs = TK.resolve;
    TK.resolve = function (p, res) { let b = null; try { b = p && p.k !== 'exp' ? TK.battleOf(p) : null; } catch (e) {} const ev = rs.apply(this, arguments);
      try { const S = TK.S, e = (ev || []).find(q => q.k === 'siege' || q.k === 'field'); if (S && S.cards && S.cards.on && b && e) { const W = e.win && e.win === b.A.f ? b.A : e.win && e.win === b.B.f ? b.B : null, Lo = W === b.A ? b.B : b.A;
        if (W && Lo && TK.teams(Lo.tr || {}) + (e.lB || 0) + (e.lA || 0) > 0) { const key = (p.k || '') + ':' + (p.id || p.A || p.a || '') + ':' + S.t; for (const n of (W.H || [])) { const k = C.mastery(n, key); if (k && H(n).f === S.pf && G.UI && G.UI.toast) G.UI.toast(n + '・' + C.nm(n, k) + ' 熟練 → ' + ['', '壹', '貳', '參'][H(n).cards.known[k]]); } } } } catch (x) { console.warn('tk mastery', x); }
      return ev; }; })();
  /* ---------- 快進權重：在裝招式等級讓武將貢獻多一點（一般每級 0.5%、奧義每級 1%，每人最多 9%，取全體平均；未啟用者算 0） ---------- */
  C.quickK = function (Hs) { if (!Hs || !Hs.length || !TK.S || !TK.S.cards || !TK.S.cards.on) return 0; let t = 0;
    for (const n of Hs) { const r = C.on(n) && H(n) && H(n).cards; if (!r) continue; const nv = r.slots.reduce((a, k) => a + (k ? r.known[k] || 0 : 0), 0), u = r.ult ? r.known[r.ult] || 0 : 0; t += Math.min(0.09, nv * 0.005 + u * 0.01); }
    return t / Hs.length; };
  (function hkP() { if (!TK.power || !TK.hs) return setTimeout(hkP, 50); const pw = TK.power, MN = () => TK.D.N.mil || {};
    TK.power = function (side, foe) { const p = pw.apply(this, arguments); try { const q = side && side.H && side.H.length ? C.quickK(side.H) : 0; if (!q) return p; const L = side.H.reduce((a, n) => a + TK.hs(n)[0], 0) / side.H.length, lk = (MN().leadK || 0) * L;   /* 只乘武將那一項（統率加成），不放大兵力與城牆 */
      return lk > 0 ? p * (1 + lk * (1 + q)) / (1 + lk) : p; } catch (e) { return p; } }; })();
  /* ======================================================================
   * C 階段：施放資料——把出征快照變成 431 的招式表（kit），431 kitCast 照這份放
   *   形狀沿用 431 已驗證的施放（arc 前方斬、ring 周圍、shot 落點、dash 突進、circle 陣區、pillar 天降、heal 補血、buff 護盾、rally 號令、ult／ultR／ultS 奧義）
   *   每張卡多帶 card＝{ k, lv, pk 參數種類, v 當級值, v1 一級值, n 段數, tgt 人數上限, cap 多段總額倍率, ep 原招特效片 }
   * ====================================================================== */
  /* ---------- 天下爭霸召喚（第 27 類、變身類改寫）：我方限時小兵／殘影，劇情的召喚程式不動 ----------
   * u：召出的單位（敵人圖集）；clone：照施放者自己的圖集出殘影；n／dur：預設數量、秒數（卡的「同場上限」改數量、「存續」加秒數）。
   * 狐火、往昔之影這類「追蹤彈／延遲爆」不是召喚，照一般型態（shot／circle）放。 */
  const SUM = { 'kappa / summon': { u: 'aokappa' }, 'kyubi / summon': { u: 'kitsunebi_ao' }, 'raiju / summon': { u: 'enemy_raiju' }, 'oni / summon': { u: 'onihei' },
    'osakabe / puppet': { u: 'shikigami_doll' }, 'shuten / summon': { u: ['akaoni', 'kurooni', 'shirooni', 'midorioni'], n: 2 }, 'izanami / summon': { u: 'shikome' }, 'izanami / army': { u: 'yomigun', n: 3 },
    'doma / summon': { u: 'doma_soldier' }, 'seimei / summon': { u: 'shikigami' }, 'enno / E05': { u: ['akaoni', 'kurooni'], n: 2 }, 'gd_oslin / summon': { u: 'gd_homunculus' }, 'gd_hel / gate': { u: 'gd_draugr', n: 2 },
    'vp_dracula / summon': { u: 'vp_ghoul' }, 'vp_dracula / bats': { u: 'vp_bats', n: 2 }, 'vampire': { u: 'vp_bats', n: 2 }, 'gd_loki / flies': { u: 'vp_bats', n: 2 }, 'sz_helian_mo / skill2': { u: 'skelgun' },
    'sz_satan_fallen / skill2': { u: 'imp', n: 2 }, 'sz_av_lianyao / skill2': { u: 'gaki' }, 'ein': { u: 'gd_einherjar_sword' },
    'sz_av_xuanyuan / skill4': { clone: 1, n: 2 }, 'kama / trio': { clone: 1, n: 2 }, 'twins': { clone: 1, n: 1 }, 'norn': { clone: 1, n: 2 }, 'ol_athena / owl': { u: 'toki', n: 2 }, 'ol_zeus / eagle': { u: 'griffin', n: 1 }, 'beast': { u: 'vp_werewolf', n: 1 }, 'kyubi / clone': { clone: 1 }, 'osakabe / clone': { clone: 1 }, 'omagatsuhi / summon': { clone: 1 }, 'gd_loki / split': { clone: 1, n: 2 }, 'vp_bride': { clone: 1, n: 2 } };
  const NOTSUM = { 'foxfire': 'shot', 'komakin / wisps': 'shot', 'enno / E09': 'shot', 'gd_norns / echo': 'circle' };
  C.sumOf = function (k) { const c = C.D && C.D.cards[k]; if (!c || (c.cat !== '27' && !OWNX[k])) return null; for (const s of (c.srcs || [])) { const z = SUM[String(s.key || '').trim()]; if (z) return z; } return null; };
  const SHP = { '01': 'dash', '02': 'arc', '03': 'shot', '04': 'circle', '05': 'arc', '06': 'arc', '07': 'ring', '08': 'dash', '09': 'arc', '10': 'arc', '11': 'dash', '12': 'dash', '13': 'dash', '14': 'arc',
    '15': 'buff', '16': 'shot', '17': 'shot', '18': 'circle', '19': 'arc', '20': 'pillar', '21': 'ring', '22': 'ring', '23': 'ring', '24': 'ring', '25': 'circle', '26': 'shot', '27': 'circle', '28': 'heal' };
  const ULT = { '01': 'ultR', '02': 'ultR', '05': 'ultR', '06': 'ultR', '07': 'ultR', '08': 'ultR', '09': 'ultR', '10': 'ultR', '11': 'ultR', '12': 'ultR', '13': 'ultR', '14': 'ultR', '19': 'ultR', '22': 'ultR', '23': 'ultR', '03': 'ultS', '16': 'ultS', '17': 'ultS' };
  const RTY = { heal: 'heal', buff: 'buff', shot: 'shot', arc: 'arc', ring: 'ring', dash: 'dash' };
  const CAP = [1, 1.2, 1.35];   /* 多段：同一目標總額上限（I／II／III） */
  function shapeOf(n, k, c, slot) { const pk = C.pk(c.up); if (slot !== 'ult' && /號令|鼓舞|旗令|軍令|激勵|戰吼/.test(c.n || '')) return 'rally';   /* 號令類＝周圍友軍攻擊 +25% */
    if (slot === 'ult') return c.cat && ULT[c.cat] ? ULT[c.cat] : 'ult';
    if (c.own) { const p = C.prof(n), e = p && p[k === (C.keys(n) || {}).s2 ? 's2' : 's1'], m = e && /^(S[1-4])\b/.exec(e.src || ''), r = m && p.src && p.src[m[1]]; if (r && RTY[r.ty]) return RTY[r.ty]; }   /* 本人原名冊招：照原表類型 */
    if (c.cat === '27' || OWNX[k]) { if (C.sumOf(k)) return 'summon'; for (const s of (c.srcs || [])) if (NOTSUM[String(s.key || '').trim()]) return NOTSUM[String(s.key || '').trim()]; }   /* 召喚：天下爭霸我方限時小兵 */
    if (c.cat) { let a = SHP[c.cat] || 'arc'; if (c.cat === '28' && /shield|dr|buff/.test(pk)) a = 'buff'; if (c.cat === '15' && pk === 'heal') a = 'heal'; return a; }
    const p = C.prof(n), e = p && p[k.slice(1)], m = e && /^(S[1-4]|U)\b/.exec(e.src || ''), r = m && p.src && p.src[m[1]];   /* 原名冊招（沒有卡號）：照原表類型 */
    return (r && RTY[r.ty]) || (pk === 'heal' ? 'heal' : pk === 'shield' || pk === 'dr' ? 'buff' : 'arc'); }
  /* 招式說明（照合戰裡實際的打法） */
  const WH = { dash: '往前衝，打到一路上的敵人', arc: '攻擊前方近處的敵人', shot: '射向遠處，打中前方的敵人', circle: '在敵人腳下放出範圍攻擊', ring: '攻擊四周的敵人', pillar: '落雷攻擊敵人', buff: '給附近的隊友護盾', heal: '替附近的隊友補血', rally: '附近的隊友攻擊提高', summon: '召喚同伴一起戰鬥', ultR: '四周大範圍攻擊', ultS: '往遠處大範圍攻擊', ult: '大範圍攻擊' };
  C.what = (n, k) => { try { const c = C.card(n, k) || (C.D && C.D.cards[k]); if (!c) return ''; const u = k === '@u' || c.pool === 'ult' || k === (C.keys(n) || {}).u; return WH[shapeOf(n, k, c, u ? 'ult' : '')] || ''; } catch (e) { return ''; } };
  function epOf(n, k, c) { const out = []; for (const s of (c.srcs || [])) for (const t of String(s.fx || '').split(',')) { const m = /^ep_([A-Z]{1,3}\d(?:_\d+)?)$/.exec(t.trim()); if (m && !out.includes(m[1])) out.push(m[1]); } return out.slice(0, 4); }
  function rosterFx(n, k) { const p = C.prof(n); if (!p) return null; const e = p[k === (C.keys(n) || {}).u ? 'u' : k === (C.keys(n) || {}).s2 ? 's2' : 's1'], m = e && /·\s*(\S+)$/.exec(e.src || ''); return m ? m[1].replace('／', '|') : null; }
  C.kit = function (q, base) { const sn = q._snap || (q._snap = C.snap(q.n)); if (!sn) return null; const sk = [], SL = ['c1', 'c2', 'c3', 'skA'];
    const mk = (e, slot) => { const c = C.card(q.n, e.k); if (!c) return null; const lv = Math.max(1, Math.min(3, e.lv)), pk = C.pk(c.up), num = v => typeof v === 'number' ? v : v && typeof v.v === 'number' ? v.v : 1;
      const v = num((c.L || [])[lv - 1]), v1 = num((c.L || [])[0]), ai0 = shapeOf(q.n, e.k, c, slot), ai = ai0 === 'ult' && !c.cat && /斬|擊|刀|劍|槍|刺|拳|爪|咬|砸|旋|砍|劈|突|踏|震/.test(c.n || '') && G.TK.KZ.atkRg && !G.TK.KZ.atkRg(q) ? 'ultR' : ai0,   /* 近戰武將的本人奧義＝身邊連環旋斬，不是法術光柱 */ cd = Math.max(4, typeof c.cd === 'number' ? c.cd : slot === 'ult' ? 30 : 8) * 60;
      const card = { k: e.k, lv, pk, v, v1, cap: CAP[lv - 1], n: pk === 'n' ? Math.max(1, Math.round(v)) : 1, tgt: pk === 'tgt' ? Math.max(1, Math.round(v)) : 0, ep: c.nocard ? [] : epOf(q.n, e.k, c), up: c.up, rule: c.rule, hid: c.hid ? 1 : 0 };
      const fx = (c.own && rosterFx(q.n, e.k)) || null;
      const ks = C.keys(q.n) || {}, pch = q.kind === 'party' ? (e.k === ks.s1 ? 'autonomous' : e.k === ks.s2 ? 'command' : e.k === ks.u ? 'grandCombo' : null) : null;   /* 夥伴：本人起手、奧義＝本傳夥伴原招（自主、指令、大連攜） */
      if (ai === 'summon') { const z = C.sumOf(e.k) || {}, cnt = pk === 'n' || /上限|數/.test(c.up || '') ? Math.max(1, Math.round(v)) : (z.n || 1), dur = 5 + (/存續|時間/.test(c.up || '') ? v : 0); card.sum = { u: z.u, clone: !!z.clone, n: Math.min(3, Math.max(cnt, z.n || 1)), dur }; }
      return { s: slot, n: c.n.replace(/^奧義〔(.+)〕$/, '$1'), cd, ai, clip: C.clip(q.n, e.k) || (base && base.sk && base.sk[0] && base.sk[0].clip), fx: fx && fx.includes('|') ? fx : null, card, pch }; };
    sn.slots.forEach((e, i) => { if (!e) return; const x = mk(e, SL[i]); if (x) sk.push(x); });
    { const rg = base && base.rg; sk.push({ s: 'atkN', n: '斬', cd: 50, ai: rg ? 'shot' : 'arc', clip: base && base.sk && base.sk[0] && base.sk[0].clip, card: { k: '', lv: 1, pk: 'misc', v: 1, v1: 1, cap: 1, n: 1, tgt: 3, ep: [] }, hide: 1 }); }   /* 頭目原招都打不到時的普攻（不佔鍵） */
    if (sn.ult) { const x = mk(sn.ult, 'ult'); if (x) { x.n = x.n === '奧義' ? '奧義' : x.n; sk.push(x); } }
    return Object.assign({}, base || {}, { sk, cards: 1, alv: sn.alv }); };
  /* ======================================================================
   * D 階段：介面（卷軸卡 C 版型；卡面插畫、卡框素材到之前用程式畫的卡）
   *   v2cards：升級的三選一（新招／強化／奧義）→ 選放哪格／強化哪招 → 確認
   *   v2cslot：人事 → 招式：四格、奧義分頁、已學未裝的招戰前自由換
   * ====================================================================== */
  const ROM = ['', '壹', '貳', '參'];
  C.cdS = (n, k) => { const c = C.card(n, k); return c && typeof c.cd === 'number' ? c.cd : null; };
  const fmt = v => v == null ? '' : typeof v === 'number' ? (v > 0 && v < 3 && v !== Math.round(v) ? Math.round(v * 100) + '%' : String(v)) : (v.v + (v.u || '') + (v.t || ''));
  C.lvTxt = (n, k, lv) => { const c = C.card(n, k); if (!c || !c.L) return ''; const v = c.L[Math.max(0, Math.min(2, lv - 1))], nums = c.L.every(x => typeof x === 'number'), pct = nums && Math.max(...c.L) <= 3 && c.L.some(x => x !== Math.round(x));   /* 三級都是 0～3 的小數＝百分比（1 → 100%） */
    return pct ? Math.round(v * 100) + '%' : fmt(v); };
  C.nm = (n, k) => { const c = C.card(n, k); return c ? String(c.n).replace(/^奧義〔(.+)〕$/, '$1') : ''; };   /* 顯示名：奧義〔聖十字〕→ 聖十字 */
  /* 下一級變化：「返斬弧寬 100% → 115%」 */
  C.upTxt = (n, k) => { const lv = C.lvOf(n, k), c = C.card(n, k); if (!c) return ''; if (lv >= 3) return c.up + '　已滿級'; return c.up + '　' + (lv ? C.lvTxt(n, k, lv) + ' → ' : '') + C.lvTxt(n, k, Math.max(1, lv + (lv ? 1 : 0))); };
  /* 普攻（固有）：等級 */
  /* 分類插畫編號：有卡號照卡號的類別；原名冊招（沒有卡號）照招名，再不行照招式型態（斬 02、旋 07、射 03、突 01、補血 28、護盾 15、號令 24） */
  const KW = [[/補血|治癒|回復|癒|照護/, '28'], [/號令|鼓舞|軍令|激勵|戰吼|誓願/, '24'], [/嘯|吼|咆|回音/, '24'], [/雷/, '20'], [/龍捲|旋風|風渦|風暴|沙暴|風/, '21'], [/重震|震|踏地|波環/, '22'], [/爆|火環|衝擊波/, '23'], [/吐息|光束|水柱|水龍/, '17'], [/落|雨|天降|聖十字|光印/, '18'], [/裂地|地裂/, '19'],
    [/吞|吸|牽/, '25'], [/抓|鍊|拉扯|擒/, '26'], [/召喚|分身/, '27'], [/護|盾|守|架|結界|持/, '15'], [/迎擊|反擊|截/, '14'], [/瞬移|弧步|換位|步/, '13'], [/爪/, '10'], [/咬|啄/, '11'], [/躍|跳|俯衝/, '12'], [/刺|槍/, '08'], [/連擊|連斬/, '06'], [/橫掃|尾擊|回身|掃/, '05'], [/旋/, '07'],
    [/箭|射|連發|遠擊|弩|鐵炮|霰|劍氣/, '03'], [/擲|投|拋/, '16'], [/封印|法陣|陣|符|法術|光球|冰霜|狼嘯/, '04'], [/突|衝|撲|一閃|掠/, '01'], [/斬|居合|劈|擊/, '02']];
  const SHC = { arc: '02', ring: '07', shot: '03', dash: '01', heal: '28', buff: '15', rally: '24', circle: '04', pillar: '18', ult: '22', ultR: '22', ultS: '17' };
  C.catNo = function (n, k) { if (!k) return null; const c = C.card(n, k); if (!c) return null; if (c.cat && /^\d\d$/.test(c.cat)) return c.cat;
    const nm = String(c.n || '').replace(/^奧義〔|〕$/g, ''); for (const [re, v] of KW) if (re.test(nm)) return v; try { return SHC[shapeOf(n, k, c, c.pool === 'ult' ? 'ult' : 'n')] || '02'; } catch (e) { return '02'; } };
  C.atkLv = n => { const h = H(n), lv = (h && h.lv) || 1; return lv >= 30 ? 3 : lv >= 15 ? 2 : 1; };
  /* 回合面板：有人待選招式、這回合沒按暫緩＝自動打開 */
  C.autoOpen = () => { const S = TK.S; if (!S || !S.cards || !S.cards.on || S.cards.defer === S.t) return false; return C.pend().length > 0; };
  (function ui() { const TK2 = G.TK; if (!TK2.UI || !TK2.UI.ext || !TK2.CARD || !TK2.UI.kit) return setTimeout(ui, 80);
    const U = TK2.UI, X = U.kit, CARD = TK2.CARD, U2 = TK2.U2, ctx = () => G.ctx, D = () => TK2.D, S = () => TK2.S;
    const INK = '#2a1c12', SUB = '#6b5640', NAVY = '#1f2f5a', RED = '#a8321f', GOLD = '#c9a45c';
    const cul = n => { const at = (H(n) || {}).at; return (at && D().S[at] && TK2.MAP.rsty(D().S[at].r)) || 'jp'; };
    const bust = (n, x, y, w, h, bot) => { const bu = (D().HB[n] || {}).bu; if (TK2.CL && TK2.CL.drawBust) { const s = Math.min(h, w + 8); TK2.CL.drawBust(bu, n, x + w - s, y + h - s, s, false, false); } };
    const toast = t => G.UI.toast(t), res = r => (r && r.ok ? true : (toast((r && r.why) || '沒有成功'), false));
    /* ---------- 卡面（美術素材 a/tk/card：28 類插畫＋4 框，1024×1440 原稿縮成 512×720；定位照美術交接表的比例） ----------
     * 框：n 青銅＝一般新招／up 赤金＝強化／u 鎏金＝奧義新招／h 黑金＝隱藏奧義（預留）。吊牌、卡名、等級印由程式畫。圖沒載好時退回程式畫的底。 */
    const FR = { n: ['#6a5034', '#b08a58'], up: ['#8a2418', '#e0a050'], u: ['#8a6a20', '#f0d080'], h: ['#2a1a2a', '#c9a45c'] }, FRI = { n: 'frame_bronze', up: 'frame_redgold', u: 'frame_gilt', h: 'frame_blackgold' };
    const IMC = {}, img = k => { let i = IMC[k]; if (!i) { i = IMC[k] = new Image(); i.src = 'a/tk/card/' + k + '.webp?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; };
    function face(x, y, w, h, o) { const c = ctx(), F = FR[o.fr] || FR.n, fi = img(FRI[o.fr] || FRI.n), ci = o.ci ? img('cat' + o.ci) : null; c.save();
      if (o.sel) { c.shadowColor = 'rgba(240,200,90,.9)'; c.shadowBlur = 18; } else { c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 6; }
      c.fillStyle = '#1a1814'; G.rr(x + w * 0.03, y + h * 0.03, w * 0.94, h * 0.94, 6); c.fill(); c.restore();
      /* 插畫：左 4.4%、上 5.1%、寬高 91.2%，六點裁切 */
      const ix = x + w * 0.044, iy = y + h * 0.051, iw = w * 0.912, ih = h * 0.912; c.save(); c.beginPath(); c.moveTo(ix + iw * 0.06, iy); c.lineTo(ix + iw * 0.94, iy); c.lineTo(ix + iw, iy + ih * 0.05); c.lineTo(ix + iw, iy + ih * 0.92); c.lineTo(ix, iy + ih * 0.92); c.lineTo(ix, iy + ih * 0.05); c.closePath(); c.clip();
      if (ci) c.drawImage(ci, ix, iy, iw, ih); else { const g = c.createLinearGradient(0, iy, 0, iy + ih); g.addColorStop(0, '#22304e'); g.addColorStop(1, '#1a1410'); c.fillStyle = g; c.fillRect(ix, iy, iw, ih); } c.restore();
      if (fi) c.drawImage(fi, x, y, w, h);
      else { c.lineWidth = 2; c.strokeStyle = F[1]; G.rr(x + 2, y + 2, w - 4, h - 4, 7); c.stroke(); c.fillStyle = '#efe2c4'; G.rr(x + w * 0.06, y + h * 0.66, w * 0.88, h * 0.28, 4); c.fill(); }
      if (o.sel) { c.save(); c.lineWidth = 2.5; c.strokeStyle = '#f3d27a'; G.rr(x + 1, y + 1, w - 2, h - 2, 8); c.stroke(); c.fillStyle = '#f3d27a'; c.beginPath(); c.moveTo(x + w / 2, y - 3); c.lineTo(x + w / 2 + 7, y - 12); c.lineTo(x + w / 2, y - 21); c.lineTo(x + w / 2 - 7, y - 12); c.closePath(); c.fill(); c.restore(); }
      /* 吊牌：中心 (142,315)/(1024,1440)，兩字直排 */
      if (o.tag) { const tx = x + w * 0.1387, ty = y + h * 0.2188, tf = Math.max(9, h * 0.0646 * 0.92); [...o.tag].slice(0, 2).forEach((ch, i) => G.txt(ch, tx, ty + (i - 0.5) * tf * 1.06, tf, '#f6ecd6', 'center', G.FONT_S, 900)); }
      /* 卡名＋等級印：整組置中在 (512,1169)，可用寬 840 */
      const cy = y + h * 0.8118, aw = w * 0.82, nm = String(o.name || ''), seal = o.lv ? String(o.lv).trim().slice(-1) : '', sw = seal ? w * 0.114 : 0, gap = seal ? sw * 0.25 : 0;
      const two = nm.length > 5, L = two ? (nm.includes('／') ? [nm.slice(0, nm.indexOf('／')), nm.slice(nm.indexOf('／'))] : [nm.slice(0, Math.ceil(nm.length / 2)), nm.slice(Math.ceil(nm.length / 2))]) : [nm];
      const per = Math.max(...L.map(t => t.length)), fs = Math.max(8, Math.min(h * (two ? 0.072 : nm.length <= 2 ? 0.115 : nm.length === 3 ? 0.103 : 0.094), (aw - sw - gap) / Math.max(1, per) / G.FS() * 0.98));
      c.font = `900 ${fs * G.FS()}px ${G.FONT_S}`; const tw = Math.max(...L.map(t => c.measureText(t).width)), gx = x + w / 2 - (tw + gap + sw) / 2;
      L.forEach((t, i) => G.txt(t, gx + tw / 2, cy + (i - (L.length - 1) / 2) * fs * G.FS() * 1.08, fs, INK, 'center', G.FONT_S, 900));
      if (seal) { const sh = sw * 1.05, sx = gx + tw + gap, sy = cy - sh / 2; c.fillStyle = '#a8321f'; G.rr(sx, sy, sw, sh, 2); c.fill(); c.strokeStyle = 'rgba(255,225,190,.75)'; c.lineWidth = 1; G.rr(sx + 2, sy + 2, sw - 4, sh - 4, 1); c.stroke(); G.txt(seal, sx + sw / 2, cy + 1, sw * 0.74 / G.FS(), '#fbefd9', 'center', G.FONT_S, 900); }
      if (o.lock) { c.fillStyle = 'rgba(10,8,6,.55)'; G.rr(x, y, w, h, 8); c.fill(); G.txt(o.lock, x + w / 2, y + h / 2, 14, '#f3e3c0', 'center', G.FONT_S, 900); } }
    C.face = face;
    /* 合戰按鍵用：這一類招式的插畫（取中間偏上） */
    C.thumb = (no, x, y, w, a) => { const i = img('cat' + no); if (!i) return false; const c = ctx(), iw = i.naturalWidth, ih = i.naturalHeight, s = Math.min(iw, ih) * 0.72; c.save(); c.globalAlpha *= a === undefined ? 1 : a; c.drawImage(i, (iw - s) / 2, ih * 0.38 - s / 2, s, s, x, y, w, w); c.restore(); return true; };
    const wrap = (t, x, y, w, fs, col, max, lh) => { const c = ctx(); c.font = `800 ${fs * G.FS()}px ${G.FONT_S}`; let L = []; if (String(t).includes('　')) { let cur = ''; for (const tk of String(t).split('　')) { const nx = cur ? cur + '　' + tk : tk; if (c.measureText(nx).width > w && cur) { L.push(cur); cur = tk; } else cur = nx; } if (cur) L.push(cur); L = L.flatMap(q => c.measureText(q).width > w ? CARD.lines(q, w) : [q]); } else L = CARD.lines(t, w); L = L.slice(0, max || 3);   /* 有全形空白就在空白處換行（數值不拆開） */ L.forEach((q, i) => G.txt(q, x, y + i * (lh || fs + 6), fs, col, 'left', G.FONT_S, 800)); return L.length * (lh || fs + 6); };
    const catN = (n, k) => C.catNo(n, k);
    const optName = (n, o) => o.t === 'up' ? (o.k ? C.nm(n, o.k) : '強化招式') : C.nm(n, o.k);
    /* ---------- 三選一 ---------- */
    U.ext.v2cards = function (p) { const L = C.pend(); let n = p.n && L.includes(p.n) ? p.n : L[0]; if (!n) { U.V.pnl = p.back || null; return; } p.n = n;
      const h = H(n), r = C.rec(n), o = C.offer(n); if (!o) { U.V.pnl = null; return; } if (p.oid !== o.id) { p.oid = o.id; p.i = 0; p.step = 0; p.slot = null; }
      const op = o.opts[p.i] || o.opts[0], uk = o.kind === 'u', W = G.LW, nar = W < 700;
      /* 第二步：新招放哪格／強化哪招 */
      if (p.step === 1) { const up = op.t === 'up';
        const rows = r.slots.map((k, i) => { const lv = k ? C.lvOf(n, k) : 0, mx = up && k && lv >= 3; return { id: i, n: (i + 1) + '　' + (k ? C.nm(n, k) + ' ' + ROM[lv] : '空位'), sub: k ? (mx ? '已滿級' : up ? C.upTxt(n, k) : (C.cdS(n, k) ? '冷卻 ' + C.cdS(n, k) + ' 秒' : '')) : (up ? '' : '放在這格'), nc: mx || (up && !k) ? SUB : null }; });
        if (p.slot == null) p.slot = up ? r.slots.findIndex(k => k && C.lvOf(n, k) < 3) : Math.max(0, r.slots.indexOf(null));
        const k0 = r.slots[p.slot], nk = op.k, bad = up ? (!k0 || C.lvOf(n, k0) >= 3) : false;
        CARD.split({ scene: 'hall', cul: cul(n), title: up ? '強化招式' : '替換招式', seal: up ? '強' : '換', sub: n + '　Lv ' + h.lv, head: up ? '選擇要強化的招式' : '選擇要放的格子', rows, sel: p.slot, onSel: i => { p.slot = i; }, det: p.det, onDet: v => { p.det = v; }, lwk: 0.56, noX: 1,
          right: (x2, y, w, hh, bot) => bust(n, x2, y, w, hh, bot), rtitle: n + '　Lv ' + h.lv,
          detail: (x2, y, w, hh) => { const fw = Math.min(110, w * 0.34), fh = fw * 1.4; if (up) { if (k0) face(x2, y, fw, fh, { name: C.nm(n, k0), lv: ROM[Math.min(3, C.lvOf(n, k0) + 1)], tag: '強化', fr: 'up', ci: catN(n, k0) }); }
              else face(x2, y, fw, fh, { name: C.nm(n, nk), lv: '壹', tag: '新招', fr: uk ? 'u' : 'n', ci: catN(n, nk) });
              const tx = x2 + fw + 14, tw = w - fw - 14; let yy = y + 14;
              if (up) { if (k0) { yy += wrap(C.nm(n, k0), tx, yy, tw, 16, INK, 1); yy += wrap(C.upTxt(n, k0), tx, yy, tw, 14, NAVY, 3); G.txt('只強化選中的一招', tx, yy + 4, 12, SUB, 'left', G.FONT_S, 800); } }
              else { yy += wrap((k0 ? C.nm(n, k0) + ' ' + ROM[C.lvOf(n, k0)] + ' → ' : '') + C.nm(n, nk) + ' 壹', tx, yy, tw, 15, INK, 2);
                const cdA = k0 ? C.cdS(n, k0) : null, cdB = C.cdS(n, nk); if (cdB != null) { G.txt('冷卻 ' + (cdA != null ? cdA + ' 秒 → ' : '') + cdB + ' 秒', tx, yy, 14, NAVY, 'left', G.FONT_S, 900); yy += 22; }
                { const wt = C.what(n, nk); if (wt) yy += wrap(wt, tx, yy, tw, 14, INK, 2); } yy += wrap(C.card(n, nk).up + '　' + C.lvTxt(n, nk, 1), tx, yy, tw, 13, SUB, 2);
                if (k0) wrap(C.nm(n, k0) + '保留原等級，戰前可換回', tx, yy, tw, 12, '#8a5a12', 2); } },
          hint: up ? (bad ? (k0 ? '這招已滿級' : '空位不能強化') : C.nm(n, k0) + ' ' + ROM[C.lvOf(n, k0)] + ' → ' + ROM[C.lvOf(n, k0) + 1]) : (k0 ? '換下 ' + C.nm(n, k0) : '放進第 ' + (p.slot + 1) + ' 格'),
          backT: '返回', back: () => { p.step = 0; p.slot = null; },
          act: [up ? '確認強化' : '確認替換', () => { if (res(C.pick(n, o.id, up ? { i: p.i, k: k0 } : { i: p.i, slot: p.slot }))) { toast(n + (up ? ' 強化「' + C.nm(n, k0) + '」' : ' 習得「' + C.nm(n, nk) + '」')); p.step = 0; p.oid = null; } }, { off: bad, why: '這招不能強化' }] });
        return; }
      /* 第一步：三張卡 */
      const leftBody = (ix, y, iw, hh) => { const L2 = o.opts, k = nar ? 1 : L2.length, gap = 12, cw = Math.min(170, (iw - gap * (k - 1)) / k), ch = Math.min(hh - (nar ? 24 : 8), cw * 1.45), cw2 = ch / 1.45, x0 = ix + (iw - (cw2 * k + gap * (k - 1))) / 2;
        const show = nar ? [p.i] : L2.map((_, i) => i);
        show.forEach((i, j) => { const q = L2[i], x = x0 + j * (cw2 + gap), up = q.t === 'up', fr = up ? 'up' : q.hid || (q.k && (C.card(n, q.k) || {}).hid) ? 'h' : uk ? 'u' : 'n', nm = optName(n, q), lv = up ? (q.k ? ROM[Math.min(3, C.lvOf(n, q.k) + 1)] : '') : '壹';
          face(x, y, cw2, ch, { name: nm, lv, tag: up ? '強化' : '新招', fr, sel: p.i === i, ci: q.k ? catN(n, q.k) : '28' });
          X.push({ x, y, w: cw2, h: ch, t: 'card_' + i, f: () => { p.i = i; } }); });
        if (nar && L2.length > 1) { CARD.btn(ix, y + ch / 2 - 16, 32, 32, '‹', () => { p.i = (p.i + L2.length - 1) % L2.length; }, { fs: 16 }); CARD.btn(ix + iw - 32, y + ch / 2 - 16, 32, 32, '›', () => { p.i = (p.i + 1) % L2.length; }, { fs: 16 }); G.txt((p.i + 1) + '／' + L2.length, ix + iw / 2, y + ch + 12, 12, SUB, 'center', G.FONT_S, 900); } };
      const up = op.t === 'up', k1 = up ? op.k : op.k, more = L.length - 1;
      const hint = up ? (op.k ? C.upTxt(n, op.k) : '選一招在裝、未滿級的招式強化') : ((C.what(n, op.k) ? C.what(n, op.k) + '　' : '') + C.card(n, op.k).up + '　' + C.lvTxt(n, op.k, 1) + (C.cdS(n, op.k) != null ? '　冷卻 ' + C.cdS(n, op.k) + ' 秒' : ''));
      CARD.split({ scene: 'hall', cul: cul(n), title: uk ? '習得奧義' : '習得招式', seal: uk ? '奧' : '招', sub: n + '　Lv ' + h.lv + (more ? '　（另有 ' + more + ' 位）' : ''), lwk: 0.66, noX: 1, leftBody, sel: 0, rows: [],
        right: (x2, y, w, hh, bot) => bust(n, x2, y, w, hh, bot), rtitle: n + '　Lv ' + h.lv,
        detail: (x2, y, w, hh) => { let yy = y + 10; yy += wrap(optName(n, op), x2, yy, w, 17, INK, 2) + 4; yy += wrap(hint, x2, yy, w, 13, NAVY, 3) + 4;
          if (!up && op.k) { const c = C.card(n, op.k); yy += wrap('壹 ' + C.lvTxt(n, op.k, 1) + '　貳 ' + C.lvTxt(n, op.k, 2) + '　參 ' + C.lvTxt(n, op.k, 3), x2, yy, w, 13, SUB, 2) + 2; if (c.rule) wrap(c.rule, x2, yy, w, 12, SUB, Math.max(1, Math.floor((y + hh - 24 - yy) / 18)), 18); }
          if (!uk && r.slots.every(Boolean) && !up) G.txt('四格已滿：確認後選要換掉哪一招', x2, y + hh - 6, 12, '#8a5a12', 'left', G.FONT_S, 800); },
        hint: up ? '強化' : uk ? '學會後放進奧義格' : '新招', backT: '暫緩', back: () => { S().cards.defer = S().t; U.V.pnl = p.back || null; },
        act: [up ? '選擇強化' : uk ? '確認習得' : '確認', () => {
          if (uk) { if (res(C.pick(n, o.id, { i: p.i, k: op.k || r.ult }))) { toast(n + (up ? ' 強化奧義' : ' 習得奧義「' + C.nm(n, op.k) + '」')); p.oid = null; } return; }
          if (!up && r.slots.includes(null)) {   /* 有空格：直接放進第一個空格；四格滿了才選要換哪招 */ if (res(C.pick(n, o.id, { i: p.i, slot: r.slots.indexOf(null) }))) { toast(n + ' 習得「' + C.nm(n, op.k) + '」'); p.oid = null; } return; }
          p.step = 1; p.slot = null; }] }); };
    /* ---------- 秘傳試煉（出征目標 → 秘傳）：挑戰原頭目，打贏解鎖該隱藏奧義（本局、我方勢力） ----------
     * 第一步選招；第二步選出陣武將（最多 3 名、Lv30 以上才有意義但不限制）；花 1 點命令，打的是幻影，不扣兵、不影響外交。 */
    const busy = h => !!(h.arm || h.cap || h.dead || h.mv || h.hurt > (S().t || 0));
    C.hidTab = function (p, TB, onTab) { const S0 = S(), f = S0.pf, fs = S0.F[f], K = Object.keys(HID), sel = p.sel && HID[p.sel] ? p.sel : (p.sel = K[0]), z = HID[sel], open = C.hidOpen(sel);
      const fit = q => (TK.heroesOf(f) || []).filter(n => ((C.HB[n] || {}).hid || []).includes(HID[q].n));
      if (p.step === 1) { const L = (TK.heroesOf(f) || []).filter(n => !busy(H(n))).sort((a, b) => (H(b).lv || 1) - (H(a).lv || 1)); p.pick = (p.pick || []).filter(n => L.includes(n));
        const rows = L.map(n => ({ id: n, n, sub: 'Lv ' + (H(n).lv || 1) + (((C.HB[n] || {}).hid || []).includes(z.n) ? '　可學' : ''), v: [p.pick.includes(n) ? ['出陣', RED] : ['—', SUB]], ic: (x, y, s2) => { if (TK.PORT && TK.PORT.draw) TK.PORT.draw(n, x, y, s2, s2); } }));
        return CARD.split({ scene: 'shrine', cul: 'jp', title: '秘傳試煉', seal: '秘', sub: z.n, stats: [['命令', String(fs.cmd)], ['出陣', p.pick.length + '／3']], head: '出陣武將', cols: [{ t: '狀態', w: 70 }], rows, sel: p.hs && L.includes(p.hs) ? p.hs : (p.pick[0] || L[0] || null),
          onSel: n => { p.hs = n; const i = p.pick.indexOf(n); if (i >= 0) p.pick.splice(i, 1); else if (p.pick.length < 3) p.pick.push(n); else toast('最多 3 名'); }, det: p.det, onDet: v => { p.det = v; }, empty: '沒有可出陣的武將',
          right: (x2, y, w, hh, bot) => bust(z.boss, x2, y, w, hh, bot), rtitle: '敵將　' + z.boss,
          detail: (x2, y, w, hh) => CARD.kv(x2, y, w, [['敵將', z.boss, RED], ['出陣', p.pick.length ? p.pick.join('、') : '點左邊的武將', p.pick.length ? NAVY : SUB], ['代價', '命令 1（不扣兵）'], ['獎勵', '解鎖「' + z.n + '」']], 28),
          hint: '點武將加入或取消，最多 3 名', backT: '返回', back: () => { p.step = 0; },
          act: ['出陣', () => { const TL = TK.LIVE; if (!TL || !TL.start) return toast('現在不能開戰'); const gens = p.pick.map(n => ({ n, k: 'spear', teams: 2 })), hero = (p.pick.find(n => (TK.D.HB[n] || {}).at === 'hero') || p.pick[0]);
            const ok = TL.start({ map: 'WAR_MOMIJI', hero, lv: 40, gens, foe: { spear: 3, bow: 2 }, fg: [{ n: z.boss }], noRe: 1, title: '秘傳試煉', sub: z.n,
              done: r2 => { const S1 = TK.S; if (r2 && r2.ok) { (S1.cards.hid = S1.cards.hid || {})[sel] = 1; TK.save && TK.save('auto'); toast('秘傳「' + z.n + '」解鎖：可學的武將在奧義手有機會抽到'); } else toast('秘傳試煉失敗'); } });
            if (ok === false) return toast('現在不能開戰'); fs.cmd--; p.step = 0; U.V.pnl = null; }, { off: !p.pick.length || fs.cmd < 1, why: fs.cmd < 1 ? '命令不足' : '至少選 1 名武將' }] }); }
      const rows = K.map(k => ({ id: k, n: HID[k].n, sub: '頭目　' + HID[k].boss, ict: '秘', icc: '#4a2a5a', v: [C.hidOpen(k) ? ['已解鎖', '#2e7d32'] : ['未解鎖', SUB], String(fit(k).length)] }));
      return CARD.split({ scene: 'shrine', cul: 'jp', title: '出征目標', seal: '征', sub: '軍事', stats: [['已解鎖', K.filter(C.hidOpen).length + '／' + K.length], ['命令', String(fs.cmd)]], tabs: TB, tab: p.m, onTab,
        head: '秘傳', cols: [{ t: '狀態', w: 70 }, { t: '可學', w: 50 }], rows, sel, onSel: k => { p.sel = k; }, det: p.det, onDet: v => { p.det = v; },
        right: (x2, y, w, hh, bot) => bust(z.boss, x2, y, w, hh, bot), rtitle: '頭目　' + z.boss,
        detail: (x2, y, w, hh) => { const fw = w >= 260 ? Math.min(92, w * 0.28, (hh - 8) / 1.406) : 0; if (fw) { face(x2, y + 4, fw, fw * 1.406, { name: z.n, lv: '壹', fr: 'h', ci: z.cat }); x2 += fw + 12; w -= fw + 12; }
          const F = fit(sel); let yy = y + 4; yy += wrap(z.n, x2, yy, w, 17, INK, 1) + 2; yy += wrap(z.up + '　' + [0, 1, 2].map(i => ROM[i + 1] + ' ' + C.lvTxt('', sel, i + 1)).join('　'), x2, yy, w, 13, NAVY, 2) + 2;
          yy += wrap('可學：' + (F.length ? F.join('、') : '我方沒有'), x2, yy, w, 13, F.length ? INK : SUB, 2) + 2; wrap(open ? '已解鎖：可學的武將 Lv30 後，奧義手每次有機會抽到' : '打贏 ' + z.boss + ' 就解鎖', x2, yy, w, 12, open ? '#2e7d32' : SUB, 2); },
        hint: open ? '已解鎖' : '挑戰頭目，打贏解鎖這招隱藏奧義', back: () => { U.V.pnl = p.back || null; },
        act: open ? null : ['挑戰', () => { p.step = 1; p.pick = []; p.hs = null; }, { off: fs.cmd < 1, why: '命令不足' }] }); };
    /* ---------- 人事 → 招式 ---------- */
    U.ext.v2cslot = function (p) { const n = p.n, h = H(n), r = C.rec(n); if (!h || !r) { U.V.pnl = p.back || null; return; } p.tab = p.tab || 'n';
      const known = Object.keys(r.known), isU = k => (C.card(n, k) || {}).pool === 'ult';
      let rows, sel; if (p.tab === 'n') { if (p.pick == null) { rows = r.slots.map((k, i) => ({ id: i, n: (i + 1) + '　' + (k ? C.nm(n, k) + ' ' + ROM[r.known[k]] : '空位'), sub: k ? C.card(n, k).up + '　' + C.lvTxt(n, k, r.known[k]) : '' })); sel = p.slot = p.slot == null ? 0 : p.slot; }
          else { const L = known.filter(k => !isU(k) && !r.slots.includes(k)); rows = [{ id: '_none', n: '卸下', sub: '這格空著' }].concat(L.map(k => ({ id: k, n: C.nm(n, k) + ' ' + ROM[r.known[k]], sub: C.card(n, k).up + '　' + C.lvTxt(n, k, r.known[k]) }))); sel = p.pk = p.pk || (rows[1] ? rows[1].id : '_none'); } }
      else { const L = known.filter(isU); rows = L.map(k => ({ id: k, n: C.nm(n, k) + ' ' + ROM[r.known[k]] + (r.ult === k ? '　（裝備中）' : ''), sub: C.card(n, k).up + '　' + C.lvTxt(n, k, r.known[k]) })); sel = p.uk = p.uk && L.includes(p.uk) ? p.uk : (r.ult || L[0]); }
      const lock = (h.lv || 1) < 30, pend = r.q.length || r.offer;
      CARD.split({ scene: 'hall', cul: cul(n), title: '招式', seal: '招', sub: n + '　Lv ' + h.lv, stats: [['普攻', ROM[C.atkLv(n)] + (C.atkLv(n) < 3 ? '　下次 Lv' + (C.atkLv(n) === 1 ? 15 : 30) : '')]],
        tabs: [['n', '一般招式'], ['u', '奧義' + (lock ? '（Lv30）' : '')]], tab: p.tab, onTab: k => { p.tab = k; p.pick = null; }, rows, sel, onSel: id => { if (p.tab === 'u') p.uk = id; else if (p.pick == null) p.slot = id; else p.pk = id; }, det: p.det, onDet: v => { p.det = v; }, lwk: 0.52,
        empty: p.tab === 'u' ? (lock ? 'Lv30 開放奧義' : '還沒有習得奧義') : '沒有可換的招式', head: p.tab === 'n' ? (p.pick == null ? '四格' : '換成') : '奧義',
        right: (x2, y, w, hh, bot) => bust(n, x2, y, w, hh, bot), rtitle: n,
        detail: (x2, y, w, hh) => { const k = p.tab === 'u' ? sel : p.pick == null ? r.slots[sel] : (sel === '_none' ? null : sel); if (!k) { G.txt(p.pick == null ? '空位' : '這格空著', x2, y + 14, 16, SUB, 'left', G.FONT_S, 900); return; } const c = C.card(n, k), lv = r.known[k];
          const fw = w >= 260 ? Math.min(96, w * 0.3, (hh - 8) / 1.406) : 0; if (fw) { face(x2, y + 4, fw, fw * 1.406, { name: C.nm(n, k), lv: ROM[lv], fr: c.hid ? 'h' : isU(k) ? 'u' : 'n', ci: catN(n, k) }); x2 += fw + 12; w -= fw + 12; }   /* 卡面縮圖（寬度夠才放） */
          let yy = y + 4; yy += wrap(C.nm(n, k) + ' ' + ROM[lv], x2, yy, w, 17, INK, 2) + 4; { const wt = C.what(n, k); if (wt) yy += wrap(wt, x2, yy, w, 14, INK, 2) + 2; } yy += wrap(c.up + '　' + ['壹', '貳', '參'].map((t, i) => t + ' ' + C.lvTxt(n, k, i + 1)).join('　'), x2, yy, w, 13, NAVY, 3) + 2;
          if (C.cdS(n, k) != null) yy += wrap('冷卻 ' + C.cdS(n, k) + ' 秒', x2, yy, w, 13, SUB, 1); if (c.rule) wrap(c.rule, x2, yy + 2, w, 12, SUB, Math.max(1, Math.floor((y + hh - yy - 6) / 18)), 18); },
        hint: pend ? '有待選的招式' : p.tab === 'u' ? '奧義只能裝一招' : p.pick == null ? '點格子，戰前可自由換已學的招' : '選要放進第 ' + (p.slot + 1) + ' 格的招',
        sec: pend ? ['選招式', () => { U.V.pnl = { k: 'v2cards', n, back: p }; }] : null,
        backT: p.pick != null ? '返回' : '返回', back: p.pick != null ? () => { p.pick = null; } : (p.back ? () => { U.V.pnl = p.back; } : null),
        act: p.tab === 'u' ? ['裝備', () => { if (C.equip(n, 'u', sel)) toast('裝備奧義「' + C.nm(n, sel) + '」'); }, { off: !sel || r.ult === sel, why: '已經裝備' }]
          : p.pick == null ? ['更換', () => { p.pick = 1; p.pk = null; }] : ['確定', () => { if (C.equip(n, p.slot, sel === '_none' ? null : sel)) { toast('已更換'); p.pick = null; } else toast('不能這樣換'); }] }); };
  })();
})();
