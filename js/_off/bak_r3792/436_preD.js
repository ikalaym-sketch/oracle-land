/* ==========================================================================
 * 檔案    : js/436_tk_skillcards.js
 * 版本    : r3.826.0  (2026-12-22)　新增：天下爭霸武將招式卡（A 階段：讀卡、武將相容表、升級參數種類）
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
  function index(d) { const by = {}, tag = {}, ban = new Set(d.ban || []); for (const k in d.cards) { const c = d.cards[k]; c.k = k; if (!c.tag) continue; (tag[c.tag] = tag[c.tag] || []).push(k); }
    for (const h of d.heroes) by[h.n] = h; C.D = d; C.HB = by; C.TAG = tag; C.BAN = ban; C.ok = true; C._pf = {}; }
  /* 可以發的卡：用途「可抽」、不是秘傳、不是排除 */
  C.drawable = k => { const c = C.D && C.D.cards[k]; return !!(c && c.use === '可抽' && !C.BAN.has(k) && c.cat !== '27'); };   /* 27 召喚與分身：先停發（之後改寫成天下爭霸我方召喚物再開） */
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
  function actsOf(at) { const A = G.ANIM, u = (A && A.get(at)) || (G.enemyUnit && G.enemyUnit(at)); return u && u.act ? Object.keys(u.act) : null; }
  C.clip = function (n, k) { const p = C.prof(n), c = C.D.cards[k]; if (!p || !p.acts || !c) return null;
    const own = (c.srcs || []).map(s => String(s.clips || '').split(',')).flat().find(x => x && p.acts.includes(x) && !/idle|walk|run$/.test(x)); if (own) return own;   /* 原招本人的動作 */
    for (const re of PREF[CATK[c.cat] || 'melee']) { const a = p.acts.find(x => re.test(x)); if (a) return a; }
    return p.acts.find(x => COMBAT.test(x)) || p.acts.find(x => NEAR.test(x)) || p.acts.find(x => !/^(idle|walk|run|death|dead|down|hurt|hit|talk|dialogue|sleep|sit)/.test(x)) || 'idle'; };   /* 沒有戰鬥動作：找最接近的（舉矛、祈禱、號令…），再沒有就原地出招 */
  const NEAR = /raise_spear|bless|pray|command|point|call|work|forge|lift|cheer|clap|wave|give|caw|inspect|gaze/;
  /* ---------- 武將相容表 ---------- */
  C.prof = function (n) { if (!C.ok) return null; if (C._pf[n] && C._pf[n].acts) return C._pf[n]; const h = C.HB[n]; if (!h) return null;
    const acts = actsOf(h.at), st = h.start || [], p = { n, no: h.no, at: h.at, main: h.main, sub: h.sub || [], s1: st.find(e => e.slot === 's1'), s2: st.find(e => e.slot === 's2'), u: st.find(e => e.slot === 'u'), pool: h.pool, atk: h.atk, acts };
    p.combat = !!(acts && acts.some(x => COMBAT.test(x)));
    const all = new Set(); for (const side of ['main', 'sub']) for (const ty of ['n', 'u']) for (const k of (h.pool[side] || {})[ty] || []) all.add(k);
    p.white = [...all].filter(C.drawable);   /* 白名單（只留可發的） */
    C._pf[n] = p; return p; };
  /* 走不走卡制：第一批＝一般武將＋夥伴；頭目型、蒼真、只有對話動作的（37 位）不走 */
  C.on = function (n) { const S = TK.S; if (!C.ok || !S || !(S.cards && S.cards.on)) return false; const b = (TK.D.HB || {})[n]; if (!b || !b.at || b.at === 'hero') return false;
    if (/^b_/.test(b.at) && G.BOSS && G.BOSS.DEF[b.at.slice(2)]) return false; return !!C.HB[n]; };   /* 只有對話動作的武將也走卡制：用最接近的動作出招（Laymu 定案：不等動作圖，特效要出來） */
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
  /* 新局：開卡制、給種子（舊存檔沒有 S.cards＝不開） */
  C.newGame = function () { const S = TK.S; if (!S) return; S.cards = { on: true, seed: ((S.rs >>> 0) ^ 0x5bd1e995) >>> 0 || 7 }; };
  /* 升級通知（412 gainXp 每升一級呼叫）：排里程碑；電腦勢力直接自動選 */
  C.onLv = function (n, lv) { if (!C.ok || !TK.S || !TK.S.cards || !TK.S.cards.on) return; const r = C.rec(n); if (!r) return; const h = H(n);
    if (h.f !== TK.S.pf) C.auto(n); };
  /* 合法候選 */
  function poolOf(n, kind) { const p = C.prof(n), r = C.rec(n), out = { main: [], sub: [] }; if (!p || !r) return out;
    for (const side of ['main', 'sub']) for (const k of ((p.pool[side] || {})[kind] || [])) if (C.drawable(k) && !r.known[k] && !out.main.includes(k) && !out.sub.includes(k)) out[side].push(k);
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
  /* ======================================================================
   * C 階段：施放資料——把出征快照變成 431 的招式表（kit），431 kitCast 照這份放
   *   形狀沿用 431 已驗證的施放（arc 前方斬、ring 周圍、shot 落點、dash 突進、circle 陣區、pillar 天降、heal 補血、buff 護盾、rally 號令、ult／ultR／ultS 奧義）
   *   每張卡多帶 card＝{ k, lv, pk 參數種類, v 當級值, v1 一級值, n 段數, tgt 人數上限, cap 多段總額倍率, ep 原招特效片 }
   * ====================================================================== */
  const SHP = { '01': 'dash', '02': 'arc', '03': 'shot', '04': 'circle', '05': 'arc', '06': 'arc', '07': 'ring', '08': 'dash', '09': 'arc', '10': 'arc', '11': 'dash', '12': 'dash', '13': 'dash', '14': 'arc',
    '15': 'buff', '16': 'shot', '17': 'shot', '18': 'circle', '19': 'arc', '20': 'pillar', '21': 'ring', '22': 'ring', '23': 'ring', '24': 'ring', '25': 'circle', '26': 'shot', '27': 'circle', '28': 'heal' };
  const ULT = { '01': 'ultR', '02': 'ultR', '05': 'ultR', '06': 'ultR', '07': 'ultR', '08': 'ultR', '09': 'ultR', '10': 'ultR', '11': 'ultR', '12': 'ultR', '13': 'ultR', '14': 'ultR', '19': 'ultR', '22': 'ultR', '23': 'ultR', '03': 'ultS', '16': 'ultS', '17': 'ultS' };
  const RTY = { heal: 'heal', buff: 'buff', shot: 'shot', arc: 'arc', ring: 'ring', dash: 'dash' };
  const CAP = [1, 1.2, 1.35];   /* 多段：同一目標總額上限（I／II／III） */
  function shapeOf(n, k, c, slot) { const pk = C.pk(c.up); if (slot !== 'ult' && /號令|鼓舞|旗令|軍令|激勵|戰吼/.test(c.n || '')) return 'rally';   /* 號令類＝周圍友軍攻擊 +25% */
    if (slot === 'ult') return c.cat && ULT[c.cat] ? ULT[c.cat] : 'ult';
    if (c.own) { const p = C.prof(n), e = p && p[k === (C.keys(n) || {}).s2 ? 's2' : 's1'], m = e && /^(S[1-4])\b/.exec(e.src || ''), r = m && p.src && p.src[m[1]]; if (r && RTY[r.ty]) return RTY[r.ty]; }   /* 本人原名冊招：照原表類型 */
    if (c.cat) { let a = SHP[c.cat] || 'arc'; if (c.cat === '28' && /shield|dr|buff/.test(pk)) a = 'buff'; if (c.cat === '15' && pk === 'heal') a = 'heal'; return a; }
    const p = C.prof(n), e = p && p[k.slice(1)], m = e && /^(S[1-4]|U)\b/.exec(e.src || ''), r = m && p.src && p.src[m[1]];   /* 原名冊招（沒有卡號）：照原表類型 */
    return (r && RTY[r.ty]) || (pk === 'heal' ? 'heal' : pk === 'shield' || pk === 'dr' ? 'buff' : 'arc'); }
  function epOf(n, k, c) { const out = []; for (const s of (c.srcs || [])) for (const t of String(s.fx || '').split(',')) { const m = /^ep_([A-Z]{1,3}\d(?:_\d+)?)$/.exec(t.trim()); if (m && !out.includes(m[1])) out.push(m[1]); } return out.slice(0, 4); }
  function rosterFx(n, k) { const p = C.prof(n); if (!p) return null; const e = p[k === (C.keys(n) || {}).u ? 'u' : k === (C.keys(n) || {}).s2 ? 's2' : 's1'], m = e && /·\s*(\S+)$/.exec(e.src || ''); return m ? m[1].replace('／', '|') : null; }
  C.kit = function (q, base) { const sn = q._snap || (q._snap = C.snap(q.n)); if (!sn) return null; const sk = [], SL = ['c1', 'c2', 'c3', 'skA'];
    const mk = (e, slot) => { const c = C.card(q.n, e.k); if (!c) return null; const lv = Math.max(1, Math.min(3, e.lv)), pk = C.pk(c.up), num = v => typeof v === 'number' ? v : v && typeof v.v === 'number' ? v.v : 1;
      const v = num((c.L || [])[lv - 1]), v1 = num((c.L || [])[0]), ai = shapeOf(q.n, e.k, c, slot), cd = Math.max(4, typeof c.cd === 'number' ? c.cd : slot === 'ult' ? 30 : 8) * 60;
      const card = { k: e.k, lv, pk, v, v1, cap: CAP[lv - 1], n: pk === 'n' ? Math.max(1, Math.round(v)) : 1, tgt: pk === 'tgt' ? Math.max(1, Math.round(v)) : 0, ep: c.nocard ? [] : epOf(q.n, e.k, c), up: c.up, rule: c.rule };
      const fx = (c.own && rosterFx(q.n, e.k)) || null;
      return { s: slot, n: c.n.replace(/^奧義〔(.+)〕$/, '$1'), cd, ai, clip: C.clip(q.n, e.k) || (base && base.sk[0] && base.sk[0].clip), fx: fx && fx.includes('|') ? fx : null, card }; };
    sn.slots.forEach((e, i) => { if (!e) return; const x = mk(e, SL[i]); if (x) sk.push(x); });
    if (sn.ult) { const x = mk(sn.ult, 'ult'); if (x) { x.n = x.n === '奧義' ? '奧義' : x.n; sk.push(x); } }
    return Object.assign({}, base || {}, { sk, cards: 1, alv: sn.alv }); };
})();
