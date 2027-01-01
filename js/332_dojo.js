/* ==========================================================================
 * 神諭之地 — 332_dojo.js
 * 版本    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 舊版    : r3.886.0  (2027-01-01)　四種結局與終章結局改成到各地實際演出、夥伴信物八件與晚上的小劇情、介面省電、第一章光柱拿掉、白丸休息一定在神社
 * 舊版    : r3.884.0  (2027-01-01)　新居民、兩座橋分層、夥伴轉向一條規則、劇情排同一條隊、新台詞、舊圖移到備用分支
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 道場：段位、地圖、任務、掛札、事件
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           2980　332_dojo
 *           2990　333_dojo_map
 *           3000　334_dojo_quest
 *           3010　335_dojo_board
 *           3050　340_dojo_events
 * ========================================================================== */

/* ■ 332_dojo
 * 說明    : 一、段位（d.dojo.r：-1 未入門、0 入門、1 初段 … 5 五段、6 免許皆傳）
 *               ・技能開放：技 1～4 依序在 入門／初段／二段／三段；奧義在五段。
 *               ・技能等級上限：入門 3、初段 4、二段 5、三段 6、四段 8、五段 9、免許皆傳 10。
 *               ・12 招由師父依段位傳授（r3.850.0；mvOpen），招式等級也看段位（mvLv）；武器熟練度＝該武器傷害（12 級 +20%，在 58_forge）。
 *               ・已學會、已升級的技能保留（不收回）；舊存檔已練過的職業保留。
 *           二、道場心法（被動、不佔欄位）
 *               ・心眼（入門）：揮擊中被遠距離攻擊（來源 > 1.5 身高）打中，依段位機率打落（10／20／30／45／60／80／100%）。
 *               ・無刀取（四段）：揮擊中被正面近戰打中＝抵消，對方彈開硬直；冷卻 4 秒（免許皆傳 2 秒）；頭目改成傷害減半。
 *           三、劍豪心得（「修練 › 心得」裝備；欄位＝初段 1、每段 +1、免許皆傳 6）
 *               居合／一之太刀／一刀／雲耀／奪刀／燕返／二天／活人劍（效果見 KG 表）。
 *           四、武士段位被動（目前職業是武士才生效）：踏込／殘心／氣合／見切／不動心（心技體沿用武士 Lv100）。
 *           五、轉職條件：劍聖＝免許皆傳；修羅＝困難以上擊敗 5 位不同劍豪；天照、明王＝修羅以上擊敗 13 位劍豪。
 *           六、制度開關：道場地圖還沒接上前（第二批），整套「段位限制」預設關閉（G.DOJO.LIVE=false），
 *               舊玩法不受影響；測試頁「道場」可開啟並設定段位、取得心得。
 * 存檔    : rpg.dojo = { on, r, kg:{id:1}, eq:[id], kw:{劍豪id:最高勝利難度}, hk:{ }, ls:{段位:1 拿過獎勵｜2 看過傳授}, k12 改制前 12 招全會, mk:{武器:改制前熟練度}, ml／mx 改制前招式等級／滿級倍率 }
 * 依賴    : 13_weapons（unlocked／mvOk 呼叫）、126_peak（canLearn 上限）、58_forge（熟練度）、243_job2（reqOk）、03_actors（parry 呼叫、hurtHero）、
 *           16_growth（GROW.taken）、331_movecombo（MCOMBO）、08_menu（修練頁）、72_testui（工具頁）
 */
G.MOD(2980, '332_dojo', (function () {
  'use strict';
  const R = G.RPG, H = G.H; if (!R) return;
  const rd = () => R.d(), HH = G.FN.hh, S = G.FN.depth;
  const D = () => { const r = rd(); const o = r.dojo || (r.dojo = { on: 0, r: -1, kg: {}, eq: [], kw: {} }); o.kg = o.kg || {}; o.eq = o.eq || []; o.kw = o.kw || {}; if (!o.v4) keep(o, r); return o; };
  /* r3.850.0：舊存檔轉換（一次）——改制前已經會的 12 招、已經有的招式等級都記下來，不收回；已升過的段位記成「獎勵拿過、傳授沒看過」 */
  function keep(o, r) { o.v4 = 1; o.ls = o.ls || {}; o.mk = {}; const J = (r.job && r.job.lv) || {}, L = Math.max(1, ...Object.keys(J).filter(k => k !== 'leon').map(k => J[k] || 0));
    o.ml = L >= 80 ? 5 : L >= 60 ? 4 : L >= 40 ? 3 : L >= 20 ? 2 : 1; o.mx = L >= 100 ? 1 : 0;
    if (o.on && o.r >= 0) { if (o.r < 4) o.k12 = 1; for (let i = 0; i <= o.r; i++) o.ls[i] = 1; } else for (const w in r.wp || {}) if (r.wp[w] && r.wp[w].lv >= 3) o.mk[w] = r.wp[w].lv; }
  const RANKN = ['入門', '初段', '二段', '三段', '四段', '五段', '免許皆傳'];
  const CAP = [3, 4, 5, 6, 8, 9, 10], SHIN = [10, 20, 30, 45, 60, 80, 100];
  const KGN = { hayashizaki: '林崎甚助', bokuden: '塚原卜傳', ittosai: '伊東一刀齋', togo: '東郷重位', sekishusai: '柳生石舟齋', kojiro: '佐佐木小次郎', musashi: '宮本武藏', nobutsuna: '上泉信綱',
    seijuro: '吉岡清十郎', denshichiro: '吉岡傳七郎', zenki: '小野善鬼', tokaku: '根岸兔角', baiken: '宍戶梅軒' };
  /* 心得 */
  const KG = G.DATA['332_dojo'].KG;
  const SAMU = [null, ['踏込', '普攻第 1 段前衝距離 +30%'], ['殘心', '收尾招後 1 秒內受到傷害 −20%'], ['氣合', '招式連段打中 5 招以上時，奧義集氣 +15%'],
    ['見切', '在敵人出手的瞬間閃身，下一擊必定會心'], ['不動心', '生命低於 30% 時攻擊 +15%'], ['心技體', '攻擊、防禦、生命 +5%（武士 Lv100）']];

  const DJ = G.DOJO = { LIVE: false, RANKN, CAP, SHIN, KG, KGN, SAMU,
    st: D,
    rank: () => D().r,
    gated: () => !!(DJ.LIVE || D().on),
    cap: () => CAP[Math.max(0, Math.min(6, DJ.gated() ? D().r : 0))],
    /* 心法、被動只在制度啟用後依段位生效（未啟用＝沒有） */
    real: () => DJ.gated() ? D().r : -1,
    slots: () => { const r = DJ.real(); return r >= 1 ? r : 0; },
    has: id => DJ.gated() && D().eq.indexOf(id) >= 0 && !!D().kg[id],
    samu: () => { try { const c = G.GROW && G.GROW.cur && G.GROW.cur(); return !!c && (c === 'samurai' || c.id === 'samurai'); } catch (x) { return false; } } };

  /* ---------- 一、技能開放 ---------- */
  const now = () => DJ.gated() ? D().r : -1;   /* 目前段位；還沒入門＝−1（只有起手招與技 1） */
  DJ.skillOpen = function (s) {
    if (G.CHEAT && G.CHEAT.on.unlock) return true;
    if (G.WPN.lv(s.id) > 0) return true;   /* 已學的保留 */
    const r = Math.max(0, now());
    if (s.t === '奧義') return r >= 5;
    const L = (G.WPN.cur().sk || []).filter(q => q.t !== '奧義'), i = L.findIndex(q => q.id === s.id);
    return i >= 0 && r >= i; };
  DJ.lockText = function (s) { if (s.t === '奧義') return '道場五段開放'; const L = (G.WPN.cur().sk || []).filter(q => q.t !== '奧義'), i = L.findIndex(q => q.id === s.id); return '道場' + (RANKN[i] || '入門') + '開放'; };
  /* r3.850.0：12 招由師父依段位傳授（六把武器同一張表）：入門前＝起手 3 招；入門＝連段 2、初段＝收尾 2、二段＝連段 2、三段＝收尾 2、四段＝架勢。m.r 由 77_moves 註冊時算好 */
  DJ.mvOpen = function (m) { if (G.CHEAT && G.CHEAT.on.unlock) return true; if (!m) return false; const o = D(), r = now(); if (m.r === undefined || r >= m.r || o.k12) return true; return (o.mk[G.WPN.curId()] || 0) >= m.u; };
  DJ.mvText = m => m.r === undefined || m.r < 0 ? '一開始就會' : '道場' + RANKN[m.r] + '傳授';
  /* 招式等級看段位：入門／初段 1、二段 2、三段 3、四段 4、五段以上 5；免許皆傳倍率 2.6。改制前已經比較高的照舊 */
  DJ.mvLv = () => Math.max(D().ml || 1, [1, 1, 2, 3, 4, 5, 5][Math.max(0, now())]);
  DJ.mvTop = () => !!D().mx || now() >= 6;

  /* ---------- 五、轉職條件 ---------- */
  const wins = lv => Object.keys(D().kw).filter(k => (D().kw[k] || 0) >= lv).length;
  DJ.jobOk = id => id === 'kensei' ? D().r >= 6 : id === 'shura' ? wins(2) >= 5 : (id === 'amaterasu' || id === 'myoo') ? wins(3) >= 13 : true;
  DJ.jobText = id => id === 'kensei' ? '道場免許皆傳開放' : id === 'shura' ? '困難以上擊敗 5 位不同劍豪（' + Math.min(5, wins(2)) + '／5）' : (id === 'amaterasu' || id === 'myoo') ? '修羅以上擊敗 13 位劍豪（' + Math.min(13, wins(3)) + '／13）' : '';
  DJ.win = function (kid, di) { const o = D(); o.kw[kid] = Math.max(o.kw[kid] || 0, di || 1); G.SAVE.markDirty(); };

  /* ---------- 二、道場心法 ---------- */
  let tk = 0, mutoCD = 0, lastAtkT = -99, lastFin = -99, katsuUsed = 0, dodgeT = -99, nextCrit = 0;
  const swinging = () => { const a = H.act; if (!a || H.st === 'hurt') return false; if (a.kind === 'atk' || a.mvx || a.kind === 'skill' || a.kind === 'move') return true; return a.name !== 'hurt' && a.name !== 'dodge' && a.name !== 'sheathe' && !!a.ev; };
  function spark(x, y, big) { try { const k = HH() * S(H.y); G.spawnFx && G.spawnFx('feedback_guard_a', 0, x, y, H.face, S(H.y) * (big ? 1.6 : 1.2)); G.hitstop = Math.max(G.hitstop || 0, big ? 6 : 3); G.SC.shake = Math.max(G.SC.shake || 0, big ? 4 : 2); G.AU && G.AU.sfx('heavy'); } catch (x) {} }
  DJ.parry = function (srcX, e, atk) {
    const r = DJ.real(); if (r < 0 || srcX === undefined || srcX === null || !(H.hp > 0)) return false;
    if (!swinging()) { if (H.act && H.act.name === 'dodge') dodgeT = tk; return false; }
    const k = HH() * S(H.y), dist = Math.abs(srcX - H.x), y0 = H.y - k * 0.55;
    if (dist > k * 1.5) { /* 心眼：遠距離 */
      if (DJ.lsn || Math.random() * 100 < SHIN[Math.min(6, r)]) { spark(H.x + H.face * k * 0.35, y0, 0); return true; } return false; }
    if (r < 4 || Math.sign(srcX - H.x) !== H.face || tk < mutoCD) return false;   /* 無刀取：正面近戰 */
    const boss = e ? (e.boss || e.bb) : !!(G.BOSS && G.BOSS.enc && !G.BOSS.enc.done);
    mutoCD = tk + Math.round((DJ.lsn ? 30 : r >= 6 ? 120 : 240) * (DJ.mutoK ? DJ.mutoK() : 1));   /* 337 無刀之手甲：冷卻 −50% */
    if (boss) { DJ._half = tk; return false; }   /* 頭目：不抵消，傷害減半（GROW.taken 讀 _half） */
    spark(H.x + H.face * k * 0.4, y0, 1);
    if (e) { e.stun = Math.max(e.stun || 0, 30); e.kb = (e.kb || 0) + H.face * 6; e.atkHit = true; }
    if (DJ.has('datto')) { H.hp = Math.min(H.hpMax, H.hp + Math.round(H.hpMax * 0.05)); if (e) e._djWeak = tk + 300; }
    if (DJ.onMuto) DJ.onMuto(e);
    return true; };
  (function hk() { if (!G.hurtHero) return G.WAIT(hk, 80); const h0 = G.hurtHero; G.hurtHero = function (atk, srcX) { if (DJ.parry(srcX, null, atk)) return false; return h0.apply(this, arguments); }; })();

  /* 受傷倍率：殘心、奪刀、二天、頭目無刀取、活人劍 */
  (function hk2() { if (!G.GROW || !G.GROW.taken) return G.WAIT(hk2, 80); const t0 = G.GROW.taken; G.GROW.taken = function (d, e) { let v = t0.apply(this, arguments);
    try { if (DJ._half === tk) v = Math.round(v * 0.5);
      if (DJ.samu() && DJ.real() >= 2 && tk - lastFin < 60) v = Math.round(v * 0.8);
      if (e && e._djWeak > tk) v = Math.round(v * 0.5);
      if (DJ.has('niten') && G.MCOMBO && G.MCOMBO.tk - G.MCOMBO.last < 36 && G.MCOMBO.n >= 1) v = Math.round(v * 0.75);
      if (DJ.has('katsujin') && !katsuUsed && H.hp - v <= 0 && H.hp > 1) { katsuUsed = 1; v = H.hp - 1; G.STORY.later(1, () => { H.inv = Math.max(H.inv || 0, 120); spark(H.x, H.y - HH() * S(H.y) * 0.5, 1); G.UI.banner('活人劍', ''); }); }
    } catch (x) {} return v; }; })();

  /* ---------- 三、心得＋武士被動：傷害 ---------- */
  (function hk3() { if (!G.damageOni) return G.WAIT(hk3, 80); const d0 = G.damageOni; G.damageOni = function (e, m, big, fc, opt) {
    if (!DJ.gated() || !e || e.ally) return d0.apply(this, arguments);
    const a = H.act, act = a && (a.kind === 'atk' || a.mvx || a.kind === 'skill'); let mm = m;
    if (act) {
      if (DJ.has('iai') && tk - lastAtkT > 60) { fc = true; mm *= 1.5; }
      if (nextCrit) { fc = true; nextCrit = 0; }
      if (DJ.has('ichino') && !e._djFirst) { e._djFirst = 1; mm *= 2; }
      if (DJ.has('unyo') && ((a.kind === 'atk' && H.combo >= 2) || (a.mvx && isFin(a)))) mm *= 1.4;
      if (DJ.samu() && DJ.real() >= 5 && H.hp < H.hpMax * 0.3) mm *= 1.15;
      lastAtkT = tk; }
    const r = d0.call(this, e, mm, big, fc, opt);
    if (act && DJ.has('niten') && a.kind === 'atk' && !opt?._nt) { const em = e; G.STORY.later(5, () => { if (em && em.hp > 0 && em.st !== 'dead') { try { d0.call(G, em, m * 0.3, false, false, { _nt: 1 }); } catch (x) {} } }); }
    return r; }; })();

  /* ---------- heroStep：計時、一刀加速、燕返、踏込、氣合、見切 ---------- */
  let prev = null, accel = 0, chain5 = 0;
  (function hk4() { if (!G.heroStep) return G.WAIT(hk4, 80); const s0 = G.heroStep; G.heroStep = function () { tk++;
    const a0 = H.act, x0 = H.x; const r = s0.apply(this, arguments); if (!DJ.gated()) { prev = H.act; return r; }
    try { const a = H.act, k = HH() * S(H.y);
      /* 收尾招結束：殘心計時、燕返 */
      if (prev && prev !== a && prev.mvx && isFin(prev)) { lastFin = tk; if (DJ.has('tsubame')) tsubame(prev); }
      /* 一刀：連段越多越快（多跑幾格） */
      if (DJ.has('itto') && a && a.mvx && G.MCOMBO && G.MCOMBO.tk - G.MCOMBO.last < 36) { accel += Math.min(0.25, 0.05 * (G.MCOMBO.n || 0)); while (accel >= 1 && H.act === a) { accel -= 1; s0.apply(this, arguments); } }
      /* 踏込：普攻第 1 段前衝 +30% */
      if (DJ.samu() && DJ.real() >= 1 && a && a.kind === 'atk' && (H.combo || 0) === 0 && a === a0 && H.t < 12) { const dx = H.x - x0; if (dx * H.face > 0) H.x += dx * 0.3; }
      /* 氣合：連段打中 5 招 */
      if (DJ.samu() && DJ.real() >= 3 && G.MCOMBO) { const n = G.MCOMBO.n || 0; if (n >= 5 && !chain5) { chain5 = 1; const d = rd(); d.qi = Math.min(100, (d.qi || 0) + 15); } if (n < 5) chain5 = 0; }
      /* 見切：閃身中有敵人出手 */
      if (DJ.samu() && DJ.real() >= 4 && a && a.name === 'dodge' && G.E.some(e => e.st === 'atk' && !e.ally && Math.abs(e.x - H.x) < k * 1.6 && e.t < 4)) nextCrit = 1;
    } catch (x) {} prev = H.act; return r; }; })();
  function isFin(a) { try { const md = G.MV2 && G.MV2.D && a.mvx && G.MV2.D[a.mvx.wid || G.WPN.curId()]; const df = md && md[a.name]; return !!(df && df.cat === '收'); } catch (x) { return false; } }
  function tsubame(a) { const k = HH() * S(H.y), f = a.face0 || H.face, mul = (a.mvx && a.mvx.c && a.mvx.c.mul) || 1;
    G.STORY.later(2, () => { try { if (G.SLASHFX && G.SLASHFX.spawnAs) G.SLASHFX.spawnAs('rise', true, H.x + f * k * 0.5, H.y, f, 'tsubame');
      for (const e of G.E) { if (e.st === 'dead' || e.ally || e.delay > 0) continue; const rel = (e.x - H.x) * f; if (rel > -k * 0.2 && rel < k * 1.4 && Math.abs(e.y - H.y) < k * 0.5) G.damageOni(e, 0.5 * mul, false, false); } } catch (x) {} }); }
  /* 每場戰鬥（換地圖）重置活人劍 */
  (function hk5() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hk5, 80); const e0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { katsuUsed = 0; return e0.apply(this, arguments); }; })();

  /* ---------- 四、修練 › 心得 頁 ---------- */
  (function hkM() { const M = G.MENU, O = M && M.OPTS && M.OPTS['修練']; if (!O || !O._pk) return G.WAIT(hkM, 300); if (O._dj) return; O._dj = 1;
    const l0 = O.list;
    O.list = () => DJ.gated() ? l0().concat([['心得', '#f0a878']]) : l0();
     
    /* r3.827.0：裝上／卸下心得（水墨修練頁 442 共用） */
    DJ.wear = q => { const o = D(), n = DJ.slots(), own = !!o.kg[q.id]; if (!own) return; if (G.mode === 'play' && G.E.some(e => !e.ally && e.st !== 'dead' && e.hp > 0 && Math.abs(e.x - H.x) < 900)) return G.UI.toast('戰鬥中不能更換心得');
          const j = o.eq.indexOf(q.id); if (j >= 0) o.eq.splice(j, 1); else if (o.eq.filter(id => o.kg[id]).length < n) o.eq.push(q.id); else return G.UI.toast(n ? '心得欄已滿（' + n + ' 格）' : '初段開放心得欄'); G.SAVE.markDirty(); };
    })();

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page) return G.WAIT(hkT, 400); if (I.page._dj) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'dojo') return r;
    try { const o = D(); u.head('道場（測試）');
      u.grid([['道場制度：' + (o.on ? '開' : '關'), () => { o.on = o.on ? 0 : 1; if (o.on && o.r < 0) o.r = 0; G.SAVE.markDirty(); G.RPG.recalc && G.RPG.recalc(); }],
        ['段位：' + (o.r < 0 ? '未入門' : RANKN[o.r]) + '（點一下升）', () => { o.on = 1; o.r = o.r >= 6 ? -1 : o.r + 1; G.SAVE.markDirty(); G.RPG.recalc && G.RPG.recalc(); }],
        ['心得全取得', () => { o.on = 1; KG.forEach(q => { o.kg[q.id] = 1; }); G.SAVE.markDirty(); }],
        ['劍豪勝場：困難 5／修羅 13', () => { o.on = 1; Object.keys(KGN).forEach((id, i) => { o.kw[id] = i < 5 ? 3 : 3; }); G.SAVE.markDirty(); }]], u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._dj = 1; })();
}));

/* ■ 333_dojo_map
 * 說明    : 一、地圖：T_dojo（本館，D01）、T_dojo_yard（庭院，D02）。河岸町左側掛注連繩大屋門口進本館；本館西＝庭院、南＝河岸町；庭院東＝本館、南＝河岸町。
 *           二、人物（CAST）：玄齋、堅田、鬼塚、千鶴、新八都已是正式動作包（n_dj_<代號>＝地圖人物、dj_<代號>＝敵人圖，r3.702.0 換上）。
 *               之後新人物：python3 tools/pack_unit.py <資料夾> n_<代號>（會讀動作包自己的畫布錨點）→ npcs.json 加一行 → RAT 加身高比例 → CAST 填 npc／foe。
 *           三、事件（全部只看 rpg.dojo，不受測試頁「跳劇情」影響；只有測試頁「道場」區塊會改段位）：
 *               ・第 1 章第 2 張地圖（W_R01_02）：未入門且還沒遇過 → 三個弟子正在打 6 隻妖怪（主角走近再來 4 隻）；打完才對話（期間不生怪），選擇後恢復生怪。
 *               ・入門：鬼塚帶到道場 → 玄齋 → 對新八（入門測試）→ 傳授・入門。
 *               ・傳授（r3.850.0，LESSON）：入門與每次升段後，師父示範、主角當場做出來；中斷或要重看找玄齋。
 *               ・升段試合：找堅田申請；推薦條件（第三、四批任務／劍豪完成前，暫以主角等級代替：初段 15、二段 30、三段 45、四段 60、五段 75；免許皆傳＝劍豪 8 位＋第 11 章）。
 *               ・弟子切磋：找各弟子；打到對方 30% 血結束、主角不會死；戰中弟子喊操作提示。
 *           四、決鬥：單挑（夥伴退場），對手 30% 血＝落敗跪下，主角 30% 血＝輸（不扣東西）。
 * 存檔    : rpg.dojo.met（第 1 章遇過）、rpg.dojo.r（段位）
 * 依賴    : 332_dojo（G.DOJO）、295_newmaps（河岸町）、20_npc（G.AMB）、49_party（DUEL.on solo）、53_quest（QST.load）、05_dialog、02_scene（auto 生怪）
 */
G.MOD(2990, '333_dojo_map', (function () {
  'use strict';
  const DJ = G.DOJO, H = G.H, SC = G.SC; if (!DJ) return;
  const DM = 'T_dojo', DY = 'T_dojo_yard', KA = 'T_kawagishi', CH1 = 'W_R01_02';
  const say = G.FN.say, act = G.FN.act, HH = G.FN.hh, S = G.FN.depth, st = () => DJ.st();
  /* DJ.LIVE 維持 false：存檔入門後（rpg.dojo.on＝1）才對該存檔啟用制度，舊存檔不會突然鎖技能 */

  /* ---------- 二、人物 ---------- */
  const CAST = DJ.CAST = {
    gensai: { n: '嶽山玄齋', npc: 'n_dj_gensai', foe: 'dj_gensai', fs: 1, at: [1115, 266], pose: 'seiza' },
    katada: { n: '堅田', npc: 'n_dj_katada', foe: 'dj_katada', fs: 1, at: [700, 640] },
    onizuka: { n: '鬼塚', npc: 'n_dj_onizuka', foe: 'dj_onizuka', fs: 1, at: [600, 520] },
    chizuru: { n: '千鶴', npc: 'n_dj_chizuru', foe: 'dj_chizuru', fs: 1, at: [1000, 460] },
    shinpachi: { n: '新八', npc: 'n_dj_shinpachi', foe: 'dj_shinpachi', fs: 1, at: [740, 520] } };
  const HINT = {
    chizuru: ['打中就馬上按下一招，別等！', '先挑起來，再往下砸！', '招式可以接成一串，三個鍵輪著按看看。'],
    onizuka: ['第二下按住不放——看，招變了吧？', '停一下再按，也會變！', '蓄力的時候不要怕，撐住！'],
    katada: ['奧義條滿了就放，別存著。', '等我出完招再放，才打得到。', '技能有冷卻，按完記得換招式接。'],
    shinpachi: ['鬼塚師兄說，被打之前先閃！', '舉刀架住，再還手！', '被包圍的時候，先往旁邊跑！'],
    gensai: ['慢了。', '眼睛不要看刀，看肩膀。', '……就是這樣。'] };
  const OPEN = { onizuka: '來啊！今天我一定贏！', chizuru: '請指教。', katada: '把你上次的壞習慣改掉了沒有？', shinpachi: '蒼真哥！我想到一招新的！', gensai: '來。' };
  const END = { onizuka: '再來一場！……不了，我腳在抖。', chizuru: '謝謝指教。下次我會贏。', katada: '還行。明天繼續。', shinpachi: '我有沒有進步？有吧？有吧！', gensai: '嗯。' };

  /* 玄齋的敵人圖（同一張圖集，動作改名對應敵人 idle／walk／attack／hit／death） */
  /* 敵人圖：同一張人物圖集，動作改名對應敵人 idle／walk／attack／hit／death（有動作包的人才建） */
  const RAT = { gensai: 0.975, katada: 1, chizuru: 0.9375, shinpachi: 0.8125, onizuka: 1.1 };
  (function regFoe() { if (!G.ENEMY_IDX) return G.WAIT(regFoe, 200);
    for (const k in RAT) { const id = 'dj_' + k; if (G.ENEMY_IDX[id]) continue;
      fetch('a/p/n_' + id + '.json?v=' + G.VER).then(r => r.json()).then(j => { const a = j.act;
        G.ENEMY_IDX[id] = { pages: j.pages, vm: j.refH, v2: 1, ratio: RAT[k], act: Object.assign({}, a, { attack: a.atk1, hit: a.hurt, death: a.kneel }) }; }).catch(() => {}); } })();

  /* ---------- 一、地圖 ---------- */
  const SCN = {
    [DM]: { name: '玄武館・本館', w: 1672, h: 941, outer: [[255, 288], [1035, 288], [1035, 296], [1200, 296], [1200, 288], [1428, 288], [1520, 330], [1636, 405], [1636, 842], [1330, 842], [1030, 852], [1030, 941], [640, 941], [640, 852], [330, 842], [32, 842], [32, 420], [150, 360]],   /* r3.729.0：本館換新圖（比例修正），重描可走範圍 */
      obstacles: [], nodes: { south_arrival: [836, 800], west_arrival: [200, 430], center: [836, 560] }, start: [836, 800],
      portals: [{ id: 'south', to: KA, rect: [640, 905, 1030, 941], arrival: [836, 800] }, { id: 'west', to: DY, rect: [36, 330, 150, 425], arrival: [200, 430] }] },
    [DY]: { name: '玄武館・庭院', w: 1672, h: 941, outer: G.DATA['333_dojo_map']['SCN.DY.outer'],
      obstacles: [], nodes: { east_arrival: [1452, 506], south_arrival: [870, 860], center: [800, 560] }, start: [1452, 506],
      portals: [{ id: 'east', to: DM, rect: [1480, 395, 1578, 450], arrival: [1452, 506] }, { id: 'south', to: KA, rect: [692, 900, 1055, 941], arrival: [870, 860] }] } };
  function inPoly(x, y, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  function reg() { const SS = G.D && G.D.scenes; if (!SS || !SS[KA]) return G.WAIT(reg, 200);
    for (const id in SCN) { if (SS[id]) continue; const d = JSON.parse(JSON.stringify(SCN[id])); Object.assign(d, { ch: 0, region: 'wind', town: true, safe: true }); SS[id] = d; if (G.WORLD && G.WORLD.meta) G.WORLD.meta[id] = { ch: 0, region: 'wind', town: true, safe: true };
      const W = G.WALK; if (W && W.M) { const s = 4, w = Math.ceil(d.w / s), h = Math.ceil(d.h / s), m = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inPoly(x * s + 2, y * s + 2, d.outer)) m[y * w + x] = 1;
        const k = { w, h, s, m, portals: {} }; k.d = W.dist(k.m, k.w, k.h); W.M[id] = k; try { W.apply(id); } catch (x) {} } }
    const P = SS[KA].portals = SS[KA].portals || []; if (!P.find(p => p.id === 'dojo')) P.push({ id: 'dojo', to: DM, rect: [180, 468, 300, 504], arrival: [240, 548] }, { id: 'dojo_yard', to: DY, rect: [-99, -99, -98, -98], arrival: [240, 548] }); }   /* arrival＝在本圖的出現點；dojo_yard 只給庭院回來時定位用 */
  reg();

  /* ---------- 人物站位 ---------- */
  const live = {}; let gen = 0;
  function cast() { if (SC.id !== DM || !G.AMB) return; for (const k in CAST) { if (DJ.away && DJ.away(k)) continue;   /* r3.752.0：跟主角出任務的弟子不在道場 */ if (live[k] === 1 || (live[k] && G.NPC.includes(live[k]))) continue; const c = CAST[k], g = gen; live[k] = 1;   /* 1＝載入中，避免重複生；g＝進圖世代，換圖後才回來的就收掉 */
      G.AMB.add(c.npc, c.at[0], c.at[1], { name: c.n, hold: 1, pace: 0, onTalk: () => talk(k) }).then(n => { if (!n) { delete live[k]; return; } if (SC.id !== DM || g !== gen) { if (g === gen) delete live[k]; G.AMB.remove(n); return; } n.djc = k; n.onTalk = () => talk(k);   /* 67_cast 會把 onTalk 換成委託選單，這裡蓋回來 */ n.face = k === 'gensai' || k === 'katada' ? -1 : 1; if (c.pose) { n.act = c.pose; n.lockAct = c.pose; } if (c.fs !== 1) n.r = (n.r || 1) * c.fs; live[k] = n; }).catch(() => { delete live[k]; }); } }
  function regrid(id) { const d = G.D && G.D.scenes && G.D.scenes[id], src = SCN[id], W = G.WALK; if (!d || !src || !W || !W.M) return; d.outer = JSON.parse(JSON.stringify(src.outer)); d.portals = JSON.parse(JSON.stringify(src.portals)); d.nodes = Object.assign({}, src.nodes);   /* r3.732.0：每次進館都照本檔外框重建可走格（舊快取外框只到地板中段） */
    const s = 4, w = Math.ceil(d.w / s), h = Math.ceil(d.h / s), m = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inPoly(x * s + 2, y * s + 2, d.outer)) m[y * w + x] = 1;
    const k = { w, h, s, m, portals: {} }; k.d = W.dist(k.m, k.w, k.h); W.M[id] = k; try { W.apply(id); } catch (x) {} if (SC.id === id) { SC.def = d; try { SC.y0 = Math.min(...d.outer.map(p => p[1])); SC.y1 = Math.max(...d.outer.map(p => p[1])); } catch (x) {} } }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); gen++; if (id === DM || id === DY) regrid(id); for (const k in live) delete live[k]; for (const k in DJ.GST) delete DJ.GST[k]; GR = []; GRK = ''; GRI = Math.random() < 0.5 ? 0 : 1; for (const k in LF) delete LF[k]; if (id === DM) G.STORY.later(30, cast); if (id === CH1) G.STORY.later(40, ch1); };

  /* ---------- 二之二、道場生活（r3.875.0 重做）----------
   * 每個人都有事做，不再站著等：分成一組一組（單練、對打、教學、下棋、喝茶、打木樁），每組有自己的位置，彼此錯開。
   * 劍豪來訪（340 把人放進 DJ.GST）→ 一定找道場的人一起做事；兩位同時在＝各在一邊，或兩位自己對打。沒有客人＝堅田對鬼塚、千鶴帶新八，過一陣子換組。
   * 一組的內容＝一串動作 gen() → [{ a:{ 誰:動作 }, n:幾格（或看誰的動作長度）, hit:誰打中, say:[誰, 話] }…]，做完再產生下一輪。
   * 主角走近其中一人：那一組停下來，那個人轉過來看主角；走開就接著做。切磋隱藏中不管；傳授中由 LS.c 指揮。 */
  const TALK = { katada: ['腰再低一點。', '刀不要只用手揮。', '呼吸跟著刀走。', '不要停。'], gensai: ['……', '嗯。', '慢了。', '眼睛看肩膀。'] };
  const LIFE = { katada: { pts: [[760, 760], [1000, 700], [560, 700], [880, 420]] }, gensai: { seat: [1115, 266], step: [1115, 330], pts: [[960, 430], [760, 700], [900, 540]] } };
  const GST = DJ.GST = {};   /* 劍豪代號 → 人（340 放） */
  let GR = [], GRT = 0, GRI = 0, GRK = '';
  const who9 = k => { const n = live[k] || GST[k]; return n && n !== 1 && G.NPC.includes(n) ? n : null; };
  const SD = [], one = a => { const L = a.filter(x => !SD.includes(Array.isArray(x) ? x[1] : x)), v = (L.length ? L : a)[Math.floor(Math.random() * (L.length || a.length))], s9 = Array.isArray(v) ? v[1] : v; if (/[^a-z_0-9]/.test(s9)) { SD.push(s9); if (SD.length > 14) SD.shift(); } return v; }, mv3 = k => { const n = who9(k), A = ['atk1', 'atk2', 'atk3'].filter(a => n && hasA(n, a)); return one(A.length ? A : ['idle']); };
  /* 對打：輪流出手，對方架住；偶爾打中；打幾回合互相行禮、喘口氣。sp＝各自的拿手招 */
  const duo = (a, b, sp, L) => () => { const S9 = []; let at = Math.random() < 0.5 ? a : b; for (let i = 0; i < 5; i++) { const df = at === a ? b : a, m = sp[at] && i % 3 === 2 ? sp[at] : mv3(at), ok = Math.random() < 0.2; S9.push({ a: {}, n: 26 + Math.random() * 30 }, { a: { [at]: m, [df]: ok ? '>hurt' : 'guard' }, n: at, hit: at, say: i % 2 === 0 && Math.random() < 0.4 ? one(L) : null }); if (Math.random() < 0.7) at = df; } S9.push({ a: {}, n: 40 }, { a: { [a]: 'bow', [b]: 'bow' }, n: a }, { a: {}, n: 110 }); return S9; };
  /* 教學：師父做一次 → 學的人跟著做 → 師父講一句 */
  const teach = (a, b, mv, L) => () => { const S9 = []; for (const m of mv) S9.push({ a: { [a]: m }, n: a }, { a: {}, n: 24 }, { a: { [b]: mv3(b) }, n: b }, { a: { [a]: 'talk' }, n: 80, say: Math.random() < 0.6 ? one(L) : null }); S9.push({ a: {}, n: 60 }); return S9; };
  const solo = (k, L) => () => { const S9 = []; for (let i = 0; i < 7; i++) S9.push({ a: { [k]: ['atk1', 'atk2', 'atk3'][i % 3] }, n: k }); S9.push({ a: {}, n: 90 + Math.random() * 90, say: Math.random() < 0.4 ? one(L) : null }); return S9; };
  const PROP = G.FN.objImg;
  /* 劍豪各自的事：回傳 { 用到誰, 位置, 動作 } 或 null（要的人不在） */
  const VIS = {
    hayashizaki: () => who9('chizuru') && { pos: { hayashizaki: [450, 610, 1], chizuru: [595, 610, -1] }, gen: teach('hayashizaki', 'chizuru', ['iai_draw', 'iai_draw', 'dash_iai'], [['hayashizaki', '先吐氣，再拔。'], ['hayashizaki', '手不要急，它自己會快。'], ['chizuru', '……再一次。'], ['hayashizaki', '收刀也要慢慢來。'], ['chizuru', '慢了半拍。'], ['hayashizaki', '你比我當年快。'], ['hayashizaki', '拔出來之前，先想好要不要拔。']]) },
    bokuden: () => who9('gensai') && { pos: { gensai: [1130, 440, 1], bokuden: [1290, 440, -1] }, prop: [['medicine_tray', 1210, 446, 0.5]], gen: () => [{ a: { gensai: 'seiza', bokuden: 'talk' }, n: 120, say: ['bokuden', one(['你泡的茶，還是一樣苦。', '那個大個子，力氣用太多了。', '你這裡，比以前熱鬧。'])] }, { a: { gensai: 'seiza' }, n: 150 }, { a: { gensai: 'seiza' }, n: 130, say: ['gensai', one(['……你每次都喝完。', '嗯。', '吵。……不過，還好。'])] }, { a: { gensai: 'seiza', bokuden: 'wait' }, n: 220 }] },
    ittosai: () => who9('katada') && { pos: { katada: [770, 660, 1], ittosai: [915, 660, -1] }, gen: duo('katada', 'ittosai', { ittosai: 'kiriotoshi', katada: 'skill' }, [['ittosai', '好。再來。'], ['katada', '……領教。'], ['ittosai', '你的刀很直。人也是。'], ['katada', '還沒完。'], ['ittosai', '典膳要是看到，會想跟你打。'], ['katada', '剛才那一刀，我沒看清楚。']]) },
    togo: () => { let n = 300 + Math.floor(Math.random() * 60); return { pos: Object.assign({ togo: [470, 640, 1] }, who9('shinpachi') ? { shinpachi: [660, 700, -1] } : {}), prop: [['tategi_worn', 566, 642, 0.42]], gen: () => { const S9 = []; for (let i = 0; i < 6; i++) { n++; S9.push({ a: { togo: i % 3 === 2 ? 'tonbo' : 'idle' }, n: 24 }, { a: { togo: i % 3 === 2 ? 'unpyo' : mv3('togo') }, n: 'togo', post: 1, say: who9('shinpachi') && i % 2 ? ['shinpachi', num(n) + '！'] : null }); } if (who9('shinpachi') && Math.random() < 0.35) { n = 0; S9.push({ a: {}, n: 90, say: ['shinpachi', '三百……我剛剛數到哪了？'] }, { a: { togo: 'talk' }, n: 90, say: ['togo', '……重來。'] }, { a: {}, n: 90, say: ['shinpachi', '欸——！'] }); } else S9.push({ a: {}, n: 100 }); return S9; } }; },
    sekishusai: () => who9('shinpachi') && { pos: { shinpachi: [450, 740, 1], sekishusai: [585, 740, -1] }, gen: () => [{ a: {}, n: 40, say: ['shinpachi', one(['看招——！', '這次一定打得到！', '我、我來了喔！'])] }, { a: { shinpachi: one(['atk1', 'atk2']), sekishusai: 'muto' }, n: 'sekishusai', hit: 'shinpachi' }, { a: { shinpachi: 'hurt' }, n: 'shinpachi', say: ['shinpachi', one(['咦？我的刀呢！', '又被拿走了……'])] }, { a: { sekishusai: 'talk' }, n: 110, say: ['sekishusai', one(['在我手上。', '別急。慢慢來，再一次。', '你剛才，先看了我的手。'])] }, { a: { shinpachi: 'bow', sekishusai: 'bow' }, n: 'shinpachi' }, { a: {}, n: 90 }] },
    kojiro: () => (who9('musashi') && !GST.musashi._rest ? { pos: { musashi: [1090, 690, 1], kojiro: [1245, 690, -1] }, gen: duo('musashi', 'kojiro', { kojiro: 'tsubame', musashi: 'nito_x' }, [['kojiro', '今天總算沒有遲到。'], ['musashi', '……我先到的。'], ['kojiro', '再來。還沒分出來。']]) } : who9('onizuka') && { pos: { onizuka: [1090, 690, 1], kojiro: [1245, 690, -1] }, gen: duo('onizuka', 'kojiro', { kojiro: 'tsubame', onizuka: 'skill' }, [['onizuka', '我的刀也很長！'], ['kojiro', '長，不是這樣用的。'], ['onizuka', '再來！'], ['kojiro', '……力氣倒是不小。']]) }),
    musashi: () => (GST.musashi._rest ? { pos: { musashi: [1450, 620, -1] }, gen: () => [{ a: { musashi: 'paint' }, n: 420, say: Math.random() < 0.5 ? ['musashi', one(['……別動。快畫好了。', '……鬼塚，再揮一次。', '……'])] : null }] } : { pos: { musashi: [1450, 620, -1] }, gen: solo('musashi', [['musashi', '……']]) }),
    nobutsuna: () => who9('gensai') && { pos: { gensai: [1130, 440, 1], nobutsuna: [1290, 440, -1] }, prop: [['go_board', 1210, 450, 0.72]], gen: () => [{ a: { gensai: 'seiza', nobutsuna: 'kneel@7' }, n: 200, say: ['nobutsuna', one(['這一步，你想很久了喔。', '不用急。茶還是熱的。'])] }, { a: { gensai: 'seiza', nobutsuna: 'kneel@7' }, n: 170, say: ['gensai', '……還沒想好。'] }, { a: { gensai: 'seiza', nobutsuna: 'kneel@8' }, n: 100 }, { a: { gensai: 'seiza', nobutsuna: 'kneel@7' }, n: 190, say: Math.random() < 0.4 ? ['nobutsuna', '你又輸了。'] : null }, { a: { gensai: 'seiza', nobutsuna: 'kneel@7' }, n: 170, say: Math.random() < 0.6 ? ['gensai', '……再來一盤。'] : null }] } };
  const num = n => { const D = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'], h = Math.floor(n / 100), t9 = Math.floor(n / 10) % 10, o = n % 10; return (h ? D[h] + '百' : '') + (t9 ? D[t9] + '十' : h && o ? '零' : '') + D[o]; };
  /* 沒有客人：兩種分組輪流；看的位置（客人找不到伴）：站在旁邊看，講一句 */
  const watch = (k, x, y, f) => ({ pos: { [k]: [x, y, f] }, gen: () => [{ a: {}, n: 260 }, { a: { [k]: 'talk' }, n: 70 }, { a: {}, n: 200 }] });
  function plan() { const used = {}, out = [], add = g => { if (!g) return false; if (Object.keys(g.pos).some(k => used[k] || !who9(k))) return false; for (const k in g.pos) used[k] = 1; g.m = Object.keys(g.pos); g.S = null; g.i = 0; g.t = 0; out.push(g); return true; };
    const V9 = Object.keys(GST).filter(who9); let w = 0; for (const id of V9.sort((a, b) => (a === 'kojiro' ? -1 : b === 'kojiro' ? 1 : 0))) if (!used[id] && !add(VIS[id] && VIS[id]())) add(watch(id, 1400 - w++ * 160, 760, -1));
    const fr = k => who9(k) && !used[k];
    if (GRI % 2 === 0 && fr('katada') && fr('onizuka')) add({ pos: { katada: [770, 660, 1], onizuka: [915, 660, -1] }, gen: duo('katada', 'onizuka', { katada: 'skill', onizuka: 'skill' }, [['katada', '太用力了。'], ['onizuka', '哈！再來！'], ['katada', '腰，再低。'], ['onizuka', '是！'], ['katada', '你昨天也是這樣輸的。'], ['onizuka', '剛才那下有碰到吧！'], ['katada', '呼吸亂了。'], ['onizuka', '我還沒餓，可以再打！']]) });
    if (GRI % 2 && fr('onizuka') && fr('shinpachi')) add({ pos: { onizuka: [770, 660, 1], shinpachi: [905, 660, -1] }, gen: duo('onizuka', 'shinpachi', { onizuka: 'skill', shinpachi: 'skill' }, [['shinpachi', '鬼塚師兄，慢一點……'], ['onizuka', '擋得好！'], ['shinpachi', '痛……再一次！'], ['onizuka', '眼睛不要閉起來！'], ['shinpachi', '我、我有擋到！'], ['onizuka', '這次換你打我！']]) });
    if (fr('chizuru') && fr('shinpachi')) add({ pos: { chizuru: [595, 600, -1], shinpachi: [445, 620, 1] }, gen: teach('chizuru', 'shinpachi', ['atk1', 'atk2', 'atk3'], [['chizuru', '看腳，不要看刀。'], ['shinpachi', '一、二……啊，反了！'], ['chizuru', '再慢一點。'], ['shinpachi', '這樣嗎？'], ['chizuru', '……有比昨天好。'], ['shinpachi', '真的嗎！'], ['chizuru', '肩膀不要用力。'], ['shinpachi', '千鶴師姐，再做一次給我看！']]) });
    const ALN = { chizuru: [500, 540, -1], onizuka: [1060, 560, 1], shinpachi: [640, 780, 1] }, AT = { chizuru: [['chizuru', '……九十八、九十九。']], onizuka: [['onizuka', '喝！'], ['onizuka', '還有一百下！']], shinpachi: [['shinpachi', '四十一、四十二……'], ['shinpachi', '手好痠……']] };
    for (const k in ALN) if (fr(k)) add({ pos: { [k]: ALN[k] }, gen: solo(k, AT[k]) });
    GR = out; GRT = 2400 + Math.random() * 1200; GRK = keyG(); }
  const keyG = () => Object.keys(CAST).filter(who9).join() + '|' + Object.keys(GST).filter(who9).join();
  const LF = {}, rp = G.FN.pick;
  const hasA = (n, a) => !!(n.un && n.un.act && n.un.act[a]), durA = (n, a) => { const r = n.un && n.un.act && n.un.act[a]; return r ? r.f.reduce((t, f) => t + (f[6] || 100), 0) : 600; };
  function setA(n, a, loop) { const L = LF[n.djc]; L.fz = undefined; if (!hasA(n, a)) a = hasA(n, 'idle') ? 'idle' : a; if (L.a !== a) { L.a = a; L.ms = 0; L.loop = !!loop; } }
  function walkTo(n, L, x, y, sp) { const dx = x - n.x, dy = y - n.y, d = Math.hypot(dx, dy); if (d < 3) { n.x = x; n.y = y; return true; }
    const v = Math.min(d, sp * S(n.y)); if (!G.goStep(n, x, y, v)) { n.x += dx / d * v; n.y += dy / d * v; } if (Math.abs(dx) > 2) n.face = Math.sign(dx); setA(n, 'walk', 1); return false; }
  function say1(n, k, p) { if (Math.random() < p && G.AMB.bubble) G.AMB.bubble(n, rp(TALK[k]), 120); }
  const sayG = (k, s9) => { const n = who9(k); if (n && G.AMB.bubble) { G.AMB.bubs = (G.AMB.bubs || []).filter(b => b.n !== n); G.AMB.bubble(n, s9, 130); } };
  function spark(a, b) { if (!a || !b || !G.QSTAGE) return; const k = HH() * S(a.y); G.QSTAGE.play('x2_core', 'fx_hit_blunt', { x: (a.x + b.x) / 2, y: Math.max(a.y, b.y) - k * 0.55, size: k * 0.42, by: 'h', tpf: 2, a: 0.8 }); }
  /* 一組：全部走到位才開始；主角站在誰旁邊，那一組就停 */
  function grpStep(g) { const M = g.m.map(who9), sc = G.QSTAGE && G.QSTAGE.Z && G.QSTAGE.Z.map === DM; if (M.some(n => !n || n._djHide) || sc) { for (const k of g.m) { const n = who9(k); if (n && !n._djHide) setA(n, 'idle', 1); } return; }
    let ok = 1, stop = 0; g.m.forEach((k, i) => { const n = M[i], L = LF[k], [x, y, f] = g.pos[k]; if (Math.hypot(H.x - n.x, (H.y - n.y) * 1.5) < 74 && Math.hypot(n.x - x, n.y - y) < 40) { stop = 1; if (Math.abs(H.x - n.x) > 6) n.face = Math.sign(H.x - n.x); setA(n, hasA(n, 'idle') && !n._rest ? 'idle' : 'paint', 1); return; }
      if (Math.hypot(n.x - x, n.y - y) > 3) { ok = 0; if (n._rest) { n.x = x; n.y = y; } else walkTo(n, L, x, y, 1.5); } else n.face = f; });
    if (stop) { g.m.forEach((k, i) => { if (Math.hypot(H.x - M[i].x, (H.y - M[i].y) * 1.5) >= 74) setA(M[i], g.sit && g.sit[k] || 'idle', 1); }); g.i = 0; g.S = null; g.t = 40; return; } if (!ok) { g.m.forEach((k, i) => { const [x, y] = g.pos[k]; if (Math.hypot(M[i].x - x, M[i].y - y) <= 3) setA(M[i], 'idle', 1); }); return; }
    if (g.t > 0) { g.t--; if (g.t > 0) return; g.i++; } if (!g.S || g.i >= g.S.length) { g.S = g.gen(); g.i = 0; } const s = g.S[g.i]; g.m.forEach((k, i) => { let a = s.a[k] || 'idle'; const n = M[i]; if (a[0] === '>') { const a1 = a.slice(1); setA(n, 'idle', 1); G.STORY.later(20, () => { if (g.S && g.S[g.i] === s && who9(k)) setA(n, a1); }); return; } LF[k].a = ''; LF[k].fz = undefined; if (a.includes('@')) { const [a1, f] = a.split('@'); setA(n, a1); LF[k].fz = +f; return; } setA(n, a, a === 'idle' || a === 'seiza' || a === 'guard' || a === 'paint' || a === 'talk' || a === 'wait' ? 1 : 0); });
    g.t = Math.max(6, Math.round(typeof s.n === 'string' ? durA(who9(s.n), LF[s.n].a) / 16.7 : s.n)); if (s.say && s.say[1]) sayG(s.say[0], s.say[1]);
    if (s.hit && g.m.length > 1) { const [a, b] = M; G.STORY.later(Math.round(g.t * 0.48), () => { if (GR.includes(g) && SC.id === DM) spark(a, b); }); }
    if (s.post && g.prop) { const p = g.PN && g.PN[0]; G.STORY.later(Math.round(g.t * 0.5), () => { if (!p || SC.id !== DM) return; p.jit = 3; spark(M[0], { x: p.x + 40, y: p.y }); G.STORY.later(9, () => { p.jit = 0; }); }); } }
  /* 組裡用的東西（棋盤、茶盤、木樁）：跟著這一組出現、收掉 */
  let PRP = []; function props9() { const want = []; for (const g of GR) { if (!g.prop) continue; if (!g.PN) g.PN = g.prop.map(([n, x, y, wk]) => { const src = PROP(n), k = 'zs_' + src.replace(/\W/g, '_'); G.ASSET.img(k, src).catch(() => {}); return { qsimg: k, x, y, wk, base: 1, face: 1, name: '', deco: 1, hold: true, keep: 1, _evc: 1, _qsKeep: 1, _djp: 1 }; }); want.push(...g.PN); } G.NPC = G.NPC.filter(n => !n._djp || want.includes(n)); for (const p of want) if (!G.NPC.includes(p)) G.NPC.push(p); PRP = want; }
  function lifeStep() { if (SC.id !== DM || G.mode !== 'play') return; const Z9 = LS.on && LS.home && LS.i >= 0;
    for (const k of Object.keys(CAST).concat(Object.keys(GST))) { const n = who9(k); if (!n) continue; n.djc = k; if (n._djHide) { n.alpha = 0; continue; }   /* 正在跟主角比試的人：場邊的那一個一直藏著（原本會慢慢淡入，同一個人站兩個） */ const L = LF[k] || (LF[k] = { a: '', ms: 0, t: 60 + Math.random() * 120, ph: 0, i: 0 }); L.ms += 16.7; L.t--; }
    if (Z9) { for (const k in CAST) { const n = who9(k); if (n && !n._djHide) lsNpc(k, n, LF[k]); } }
    else if (G.E.some(e => !e.ally && !e._dj && !e._djL && !e._djk && e.st !== 'dead' && e.hp > 0)) {   /* 有人打進道場（鐵藏夜襲）：大家停下練習，拿刀對著最近的敵人 */
      for (const k of Object.keys(CAST).concat(Object.keys(GST))) { const n = who9(k); if (!n || n._djHide || n._rest) continue; let b = null, bd = 1e9; for (const e of G.E) { if (e.ally || e.st === 'dead' || !(e.hp > 0)) continue; const d = Math.hypot(e.x - n.x, e.y - n.y); if (d < bd) { bd = d; b = e; } } if (b) n.face = b.x < n.x ? -1 : 1; if (LF[k].a !== 'guard') setA(n, 'guard', 1); } GRK = ''; }
    else { if (keyG() !== GRK) plan(); else if (--GRT <= 0 && !(G.DLG && G.DLG.active())) { GRI++; plan(); } if (G.t % 15 === 0) props9(); for (const g of GR) grpStep(g);
      const inG = k => GR.some(g => g.m.includes(k)), kt = who9('katada'), gs = who9('gensai'); if (kt && !kt._djHide && !inG('katada')) patrol(kt, LF.katada); if (gs && !gs._djHide && !inG('gensai')) master(gs, LF.gensai); }
    /* 套用：動畫時間自己算（反向播起身＝坐下） */
    for (const k of Object.keys(CAST).concat(Object.keys(GST))) { const n = who9(k), L = LF[k]; if (!n || !L || n._djHide) continue; const rec = n.un && n.un.act && n.un.act[L.a]; if (rec) { const T = durA(n, L.a); let m = L.loop || rec.loop ? L.ms % T : Math.min(L.ms, T - 1); if (L.rev) m = T - 1 - m; if (L.fz !== undefined) m = rec.f.slice(0, L.fz).reduce((s9, f) => s9 + (f[6] || 100), 0) + 4;   /* 停在某一格（下棋的跪姿） */ n.act = L.a; n.ms = m; } n.st = 'idle'; n.lockAct = null; } }
  const nearH = n => Math.hypot(H.x - n.x, (H.y - n.y) * 1.5) < 70;
  /* 師範代：走到下一點 → 看著弟子講一句 → 下一點 */
  function patrol(n, L) { const P9 = LIFE.katada.pts; if (nearH(n) || G.DLG.active()) { if (nearH(n) && Math.abs(H.x - n.x) > 6) n.face = Math.sign(H.x - n.x); setA(n, 'idle', 1); L.t = Math.max(L.t, 40); return; }
    if (L.ph === 'stop') { const tg = ['chizuru', 'onizuka', 'shinpachi'].map(who9).filter(Boolean).sort((a, b) => Math.abs(a.x - n.x) - Math.abs(b.x - n.x))[0]; if (tg && Math.abs(tg.x - n.x) > 6) n.face = Math.sign(tg.x - n.x); setA(n, L.t > 90 ? 'talk' : 'idle', 1); if (L.t <= 0) { L.ph = 0; L.i = (L.i + 1) % P9.length; } }
    else { const q = P9[L.i % P9.length]; if (walkTo(n, L, q[0], q[1], 0.55)) { L.ph = 'stop'; L.t = 200 + Math.random() * 160; say1(n, 'katada', 0.6); } } }
  /* 師範：正坐 → 起身 → 下座走一圈看弟子 → 回座 */
  function master(n, L) { const C0 = LIFE.gensai, near = nearH(n), busy = G.DLG && G.DLG.active(); if (L.ph && !/^(seat|up|go|watch|back|sit)$/.test(L.ph)) L.ph = 0; if (!L.ph) { if (Math.hypot(n.x - C0.seat[0], n.y - C0.seat[1]) > 8 && L.sat) { L.ph = 'back'; L.bi = 0; } else { n.x = C0.seat[0]; n.y = C0.seat[1]; L.ph = 'seat'; L.sat = 1; L.t = 1500 + Math.random() * 1500; } }
    if ((near || busy) && L.ph !== 'seat') { if (near && Math.abs(H.x - n.x) > 6) n.face = Math.sign(H.x - n.x); setA(n, 'idle', 1); L.t = Math.max(L.t, 40); return; }
    if (L.ph === 'seat') { if (near || busy) { if (Math.abs(H.x - n.x) > 6) n.face = Math.sign(H.x - n.x); } else n.face = -1; setA(n, 'seiza', 1); if (L.t <= 0 && !busy && !near) { L.ph = 'up'; L.a = ''; } }
    else if (L.ph === 'up') { setA(n, 'stand'); if (L.ms >= durA(n, 'stand')) { L.ph = 'go'; L.i = 0; L.path = [C0.step].concat(C0.pts.slice().sort(() => Math.random() - 0.5).slice(0, 2)); } }
    else if (L.ph === 'go') { const q = L.path[L.i]; if (walkTo(n, L, q[0], q[1], 0.4)) { if (L.i === 0) L.i++; else { L.ph = 'watch'; L.t = 160 + Math.random() * 120; say1(n, 'gensai', 0.4); } } }
    else if (L.ph === 'watch') { setA(n, 'idle', 1); n.face = n.x > 700 ? -1 : 1; if (L.t <= 0) { L.i++; L.ph = L.i < L.path.length ? 'go' : 'back'; } }
    else if (L.ph === 'back') { const q = L.bi ? C0.seat : C0.step; if (walkTo(n, L, q[0], q[1], 0.4)) { if (!L.bi) L.bi = 1; else { L.bi = 0; L.ph = 'sit'; L.a = ''; } } }
    else if (L.ph === 'sit') { setA(n, 'stand'); L.rev = 1; if (L.ms >= durA(n, 'stand')) { L.rev = 0; L.ph = 'seat'; L.t = 2400 + Math.random() * 2400; } } }
  { const as0 = G.AMB.step; G.AMB.step = function () { as0.apply(this, arguments); try { lifeStep(); } catch (x) { console.warn('dojo life', x); } }; }
  /* 稽古掛札：在本館畫出看板（95_board 的 G.SIGN 會依深度排序畫） */
  { const dm1 = G.STORY.drawMarks.bind(G.STORY); G.STORY.drawMarks = function () { if (SC.id === DM && G.SIGN && st().on && st().r >= 0) { const m = (G.HUB && G.HUB.marks || []).find(q => q.id === 'djbd'); if (m) { const B = G.DOJO.board && G.DOJO.board.BD(), fresh = B && B.offer && B.offer.some(o => !o.acc && !o.done); G.SIGN(m.x, m.y, 1.5, fresh ? 1.9 : 0); m.lh = 1.62; } } return dm1.apply(this, arguments); }; }

  /* ---------- 三、對話 ---------- */
  function canRank() { const r = st().r; return r < 0 || r >= 6 || !DJ.req ? [false, '現在沒有事要交代你。'] : DJ.req(r); }   /* 條件與堅田說的話都在 334 */
  DJ.uncast = k => { const n = live[k]; if (n && n !== 1 && G.AMB) G.AMB.remove(n); delete live[k]; };   /* r3.752.0：接下同行任務後，那位弟子馬上離開道場 */
  function talk(k) { if (LS.on || DU.on) return; const o = st(), r = o.r; { const af = r >= 0 && DJ.after && DJ.after(k); if (af) return G.DLG.start(af, () => G.STORY.later(1, () => talk(k))); }   /* r3.752.0：後日談 */
    if (r < 0) { if (k === 'onizuka') return G.DLG.start([...G.LN('333_dojo_map.1'), { choice: [{ label: '入門', then: [act(() => G.STORY.later(1, entry))] }, { label: '再想想', then: G.LN('333_dojo_map.2') }] }]);
      const T = { gensai: '……', katada: '還不是門下的人，就別在道場裡亂走。', chizuru: '要入門，找鬼塚。', shinpachi: '你要入門嗎？鬼塚師兄在那邊！' }; return G.DLG.start([say(id(k), T[k])]); }
    const L = DJ.qOpts ? DJ.qOpts(k) : [];   /* 334：委託／回報 */
    if (k === 'katada') { const [ok, why] = canRank(); L.push({ label: '申請升段', then: [act(() => G.STORY.later(1, () => ok ? rankUp() : G.DLG.start([say('dj_katada', r >= 6 ? '你已經免許皆傳了。' : why)])))] }); }
    if (k === 'gensai' && G.CMB2 && G.CMB2.lesson) L.push({ label: '稽古・普攻的三條路', then: [...G.LN('333_dojo_map.3'),
      act(() => G.STORY.later(1, () => G.CMB2.lesson(() => { G.SAVE.data.flags.dj_brLesson = 1; G.SAVE.markDirty(); G.DLG.start(G.LN('333_dojo_map.4')); })))] });   /* r3.715.0 */
    if (k === 'gensai') { const T = DJ.RANKN.slice(0, r + 1).map((t, i) => i).filter(i => LESSON[i]), nx = T.find(i => !o.ls[i]); if (nx !== undefined) L.unshift({ label: '接著學・' + DJ.RANKN[nx], then: [act(() => G.STORY.later(1, () => lesson(nx)))] }); else if (T.length) L.push({ label: '再教我一次', then: [...G.LN('333_dojo_map.5'), { choice: T.slice().reverse().map(i => ({ label: DJ.RANKN[i], then: [act(() => G.STORY.later(1, () => lesson(i)))] })) }] });   /* r3.850.0：師父的傳授（中斷的接著學、學過的可以重看） */
      L.push({ label: '心得', then: [act(() => G.STORY.later(1, openKG))] }); L.push({ label: '劍豪再戰', then: [act(() => G.STORY.later(1, () => DJ.rpage ? DJ.rpage() : G.DLG.start(DJ.rematch ? DJ.rematch() : G.LN('333_dojo_map.6'))))] });   /* r3.752.0：改開再戰頁 */   /* 336 接手 */ }
    if (k !== 'gensai' || r >= 5) L.push({ label: '切磋', then: [act(() => G.STORY.later(1, () => spar(k)))] });
    L.push({ label: '離開', then: [] });
    G.DLG.start([say(id(k), k === 'gensai' ? '……什麼事。' : k === 'katada' ? '稽古不能停。有什麼事？' : k === 'onizuka' ? '蒼真！今天也來打一場嗎！' : k === 'chizuru' ? '……有事嗎？' : '蒼真哥！'), { choice: L }]); }
  const id = k => k === 'gensai' ? '玄齋' : CAST[k].n;
  function openKG() { try { const M = G.MENU; M.show(); M.goto('修練'); const n = M.OPTS['修練'].list().length; M.sel.tcat = n - 1; } catch (x) {} }

  /* ---------- 入門 ---------- */
  function entry() { if (SC.id !== DM) { G.HUB.travel(0, '鬼塚領著你們走進了玄武館……', [], DM); G.STORY.later(140, entry); return; }
    G.DLG.start([...G.LN('333_dojo_map.7'),
      act(() => duel([{ k: 'shinpachi', lv: -3, h: 0.5, a: 0.6 }], won => won ? G.DLG.start([...G.LN('333_dojo_map.8'),
        act(() => { const o = st(); o.on = 1; o.r = Math.max(o.r, 0); o.met = 1; G.SAVE.markDirty(); G.RPG.recalc && G.RPG.recalc(); G.UI.banner('玄武館　入門', ''); }),
        ...G.LN('333_dojo_map.9')], () => G.STORY.later(50, () => lesson(0))) : G.DLG.start(G.LN('333_dojo_map.10')), '入門測試')) ]); }

  /* ---------- 升段試合 ---------- */
  const RK = [
    { f: [{ k: 'chizuru', h: 0.8, a: 0.8 }], pre: G.LN('333_dojo_map.11'),
      post: G.LN('333_dojo_map.12') },
    { f: [{ k: 'onizuka', h: 1.0, a: 1.0 }], pre: G.LN('333_dojo_map.13'), post: G.LN('333_dojo_map.14') },
    { f: [{ k: 'katada', h: 1.2, a: 1.1 }], pre: G.LN('333_dojo_map.15'), post: G.LN('333_dojo_map.16') },
    { f: [{ k: 'katada', h: 0.9, a: 1.0 }, { k: 'onizuka', h: 0.9, a: 1.0 }], pre: G.LN('333_dojo_map.17'),
      post: G.LN('333_dojo_map.18') },
    { f: [{ k: 'gensai', lv: 6, t: 'ch', h: 0.7, a: 1.0 }], pre: G.LN('333_dojo_map.19'),
      post: G.LN('333_dojo_map.20') },
    { f: [{ k: 'gensai', lv: 12, t: 'ch', h: 1.0, a: 1.2 }], pre: G.LN('333_dojo_map.21'),
      post: G.LN('333_dojo_map.22'), note: '可以轉職劍聖' }];
  const guest = () => { if (!(G.QSTAGE && G.QSTAGE.Z)) return false; G.DLG.start(G.LN('333_dojo_map.23')); return true; };   /* 陌生人來訪的那段還在演：演完再開始 */
  function rankUp() { const o = st(), r = o.r, R = RK[r]; if (!R || guest()) return;
    G.DLG.start(R.pre.concat([act(() => duel(R.f.map(q => ({ k: q.k, lv: (q.lv || 0) + r })), won => {
      if (!won) return G.DLG.start(G.LN('333_dojo_map.24'));
      G.DLG.start(R.post.concat([act(() => { o.r = r + 1; G.SAVE.markDirty(); G.RPG.recalc && G.RPG.recalc(); G.UI.banner('玄武館　' + DJ.RANKN[o.r], R.note || ''); })]), () => G.STORY.later(110, () => lesson(r + 1))); }, DJ.RANKN[r + 1] + '試合'))])); }
  /* ---------- 傳授（r3.850.0） ----------
   * 入門與每次升段後接著演：對話 → 師父示範 → 主角當場做出來 → 師父講道理 → 學會。對話中世界是停的，所以示範與練習都在對話之間。
   * 內容表 LESSON[段位]()＝步驟陣列：['say',台詞]｜['demo',誰,[動作…]]｜['mv',誰,[招式代號…]] 對著誰練｜['eye',幾顆] 打下新八打過來的桃子｜['muto',誰,幾次] 無刀取｜
   * ['sk',誰] 這一段的技／奧義｜['copy'] 新八跟著學｜['back',誰] 往後退一步。招式依目前武器（mv.r＝這一段教的），六把武器共用一份台詞。
   * 練習時按鍵暫時換成正在教的招（W.lsn，不動存檔）；走出道場＝中斷，之後找玄齋接著學。rpg.dojo.ls[段位]：1 拿過獎勵、2 看過。 */
  const LS = DJ.LS = { on: 0, c: {}, fd: null }, W0 = () => G.WPN, MVN = id => (W0().cur().MV[id] || {}).n || '', mvR = r => W0().cur().mv.filter(m => m.r === r).map(m => m.id);
  const skR = r => { const L = W0().cur().sk; return r === 5 ? L.find(s => s.t === '奧義') : r <= 3 ? L.filter(s => s.t !== '奧義')[r] : null; }, q2 = L => L.map(i => '「' + MVN(i) + '」').join('，'), sam = (who, t) => DJ.samu() ? [say(who, t)] : [];
  const bare = () => !((G.LEON && G.LEON.on && G.LEON.on()) || (G.BEAST && G.BEAST.on && G.BEAST.on()));   /* 里歐外觀、魔獸化沒有這些招：只看示範 */
  const LESSON = [
    /* 入門：心眼、連段、技 1 */
    () => [['say', G.LN('333_dojo_map.25')],
      ['eye', 3],
      ['say', G.LN('333_dojo_map.26')],
      ['demo', 'chizuru', ['atk2', 'atk3']],
      ['say', [say('dj_chizuru', q2(mvR(0)) + '。這兩招，都是接在第一下後面的。'), ...G.LN('333_dojo_map.27')]],
      ['mv', 'chizuru', mvR(0)],
      ['say', [...G.LN('333_dojo_map.28'), say('dj_katada', '還有一招，「' + skR(0).n + '」。這招用完要喘口氣，才能再用。看準了再出。')]],
      ['sk', 'katada'],
      ['say', G.LN('333_dojo_map.29')]],
    /* 初段：收尾、技 2 */
    () => [['say', [say('dj_katada', '先讓我看看，千鶴教你的有沒有忘記。「' + MVN(mvR(0)[0]) + '」，做一次。')]],
      ['mv', 'katada', mvR(0).slice(0, 1)],
      ['say', [...G.LN('333_dojo_map.30'), ...sam('堅田', '第一步也踏得比以前遠了。就是這樣，別縮回去。'), ...G.LN('333_dojo_map.31')]],
      ['demo', 'katada', ['atk3', 'skill']],
      ['say', [say('dj_katada', q2(mvR(1)) + '。各一百次。'), ...G.LN('333_dojo_map.32')]],
      ['mv', 'katada', mvR(1)],
      ['say', [...G.LN('333_dojo_map.33'), say('dj_katada', '還有這招，「' + skR(1).n + '」。')]],
      ['sk', 'katada'],
      ['say', G.LN('333_dojo_map.34')]],
    /* 二段：連段、技 3 */
    () => [['say', G.LN('333_dojo_map.35')],
      ['mv', 'onizuka', mvR(1).slice(0, 1)],
      ['say', [...G.LN('333_dojo_map.36'), ...sam('堅田', '收尾之後，你沒有馬上鬆掉。很好，那一刻最容易挨打。'), ...G.LN('333_dojo_map.37')]],
      ['demo', 'onizuka', ['atk2', 'skill']],
      ['say', [say('dj_onizuka', q2(mvR(2)) + '！一邊走一邊打，停下來就輸了！'), ...G.LN('333_dojo_map.38')]],
      ['mv', 'onizuka', mvR(2)],
      ['say', [...G.LN('333_dojo_map.39'), say('dj_onizuka', '還有這招，「' + skR(2).n + '」！我學了半年，師兄你一定比我快！')]],
      ['sk', 'onizuka'],
      ['say', G.LN('333_dojo_map.40')]],
    /* 三段：收尾、技 4 */
    () => [['say', [say('dj_katada', '三段。先來一次「' + MVN(mvR(2)[0]) + '」。')]],
      ['mv', 'katada', mvR(2).slice(0, 1)],
      ['say', [...sam('堅田', '一路接下來，你的氣勢整個起來了。記住那個感覺。'), ...G.LN('333_dojo_map.41')]],
      ['demo', 'katada', ['skill', 'atk3']],
      ['say', [say('dj_katada', q2(mvR(3)) + '。來。')]],
      ['mv', 'katada', mvR(3)],
      ['say', [...G.LN('333_dojo_map.42'), say('dj_katada', '最後一招，「' + skR(3).n + '」。')]],
      ['sk', 'katada'],
      ['say', G.LN('333_dojo_map.43')]],
    /* 四段：無刀取、架勢 */
    () => [['say', G.LN('333_dojo_map.44')],
      ['muto', 'katada', 2],
      ['say', [...G.LN('333_dojo_map.45'), ...sam('千鶴', '你閃得很準。我一出手，你就不在那裡了。閃開之後那一下，最容易打中。'),
        say('dj_chizuru', '「' + MVN(mvR(4)[0]) + '」。架好，等我出手。')]],
      ['mv', 'chizuru', mvR(4)],
      ['say', G.LN('333_dojo_map.46')]],
    /* 五段：奧義 */
    () => [['say', G.LN('333_dojo_map.47')],
      ['muto', 'gensai', 1],
      ['say', [...G.LN('333_dojo_map.48'), ...sam('玄齋', '你快輸的時候，出手反而更重。很少有人做得到。'), ...G.LN('333_dojo_map.49')]],
      ['sk', 'gensai'],
      ['back', 'gensai'],
      ['say', [...G.LN('333_dojo_map.50'), say('dj_gensai|玄齋', '「' + skR(5).n + '」。這一招，以後就是你的了。'), ...G.LN('333_dojo_map.51')]]],
    /* 免許皆傳：教新八 */
    () => [['say', G.LN('333_dojo_map.52')],
      ['copy', 'onizuka', 0],
      ['say', G.LN('333_dojo_map.53')],
      ['copy', 'onizuka', 1],
      ['say', G.LN('333_dojo_map.54')]]];
  DJ.LESSON = LESSON;
  const HL = { chizuru: ['腳跟上。', '再來。', '別停。'], onizuka: ['來啊！', '往我這裡打！', '踩下去！'], katada: ['別發呆。', '再一次。', '手不要停。'], gensai: ['……來。', '不急。'], shinpachi: ['下一顆！', '看這顆！', '嘿！'] };
  const NPCx = k => { const n = live[k]; return n && n !== 1 && G.NPC.includes(n) ? n : null; }, LK = () => HH() * S(H.y), cueLS = k => { try { G.CMB2 && G.CMB2.cue && G.CMB2.cue(k); } catch (x) {} };
  const pushN = (k, dx) => { const n = NPCx(k), c = LS.c[k]; if (n && c && SC.walkable(n.x + dx, n.y)) { n.x += dx; c.X = n.x; } };
  const talkB = (k, t) => { const n = NPCx(k); if (n && G.AMB.bubble) { G.AMB.bubs = (G.AMB.bubs || []).filter(b => b.n !== n); G.AMB.bubble(n, t, 100); } };
  const actN = (k, a, cb, loop) => { const c = LS.c[k] || (LS.c[k] = {}); c.a = a; c.cb = cb || null; c.loop = loop; c.st = 1; }, goN = (k, x, y, f, sp) => { const c = LS.c[k] || (LS.c[k] = {}); c.to = [x, y]; c.f = f; c.sp = sp || 1.7; };
  /* 每格由 lifeStep 呼叫：傳授中，人物照 LS.c 走位、做動作 */
  function lsNpc(k, n, L) { const c = LS.c[k] || (LS.c[k] = {}); if (c.X !== undefined) { n.x = c.X; n.y = c.Y; }   /* 站位自己記：路人系統每隔一陣會把人放回原本的位置 */ if (c.to) { const ok = walkTo(n, L, c.to[0], c.to[1], c.sp); c.X = n.x; c.Y = n.y; if (!ok) return; c.to = null; if (c.f) n.face = c.f; } else if (c.X === undefined) { c.X = n.x; c.Y = n.y; }
    if (c.st) { c.st = 0; L.a = ''; } if (c.a) { setA(n, c.a, c.loop); if (!c.loop && L.ms >= durA(n, L.a)) { const f = c.cb; c.a = null; c.cb = null; if (f) f(); } } else { setA(n, 'idle', 1); if (!c.f && Math.abs(H.x - n.x) > 6) n.face = Math.sign(H.x - n.x); } }
  /* 隱形木人：跟著陪練的人，讓招式有目標可打、有打擊感，不會扣血 */
  function doll(k) { const n = NPCx(k); if (LS.e && LS.ek === k) return; undoll(); if (!n) return; const e = G.spawnOni(n.x, n.y, 0, Math.max(1, G.RPG.d().lv || 1), CAST[k].foe); if (!e) return; Object.assign(e, { hwObj: 'dj', _djL: k, noDrop: 1, noExp: 1, name: CAST[k].n, alpha: 0, delay: 0 }); LS.e = e; LS.ek = k; }
  function undoll() { if (LS.e) { const i = G.E.indexOf(LS.e); if (i >= 0) G.E.splice(i, 1); } LS.e = null; LS.ek = null; }
  /* 練習中的按鍵：只有正在教的招 */
  function keys(o) { const W = W0(); W.lsn = null; const sl = W.slots(), K3 = [0, 1, 2].map(i => { const v = (o.K && o.K[i]) || []; return [v[0] || null, v[1] || null, v[2] || null]; }); W.lsn = { A: o.A || null, B: null, C: K3.map(v => v[0]), K: K3, M: sl.M }; H.chainSt = null; H.chainBuf = null; }
  function lesson(r, cb) { if (LS.on || SC.id !== DM || guest()) return; LS.on = 1; LS.r = r; LS.cb = cb; LS.i = -1; LS.c = {}; LS.goal = null; LS.qi = G.RPG.d().qi; LS.wid = W0().curId(); LS.t = 0; DJ.lsn = 1; H.chainSt = null;
    G.DUEL.on = { solo: 1, map: SC.id, downs0: 1e9 }; try { G.PARTY.sync(); } catch (x) {}
    const place = () => { H.x = 700; H.y = 660; H.face = 1; const k = LK(), T = [[1.9, 0], [0.72, -88], [-0.45, -98], [-1.55, -62], [-2.5, -4]], M = { 0: ['shinpachi', 'gensai', 'chizuru', 'onizuka', 'katada'], 1: ['katada', 'gensai', 'chizuru', 'onizuka', 'shinpachi'], 2: ['onizuka', 'gensai', 'chizuru', 'katada', 'shinpachi'], 3: ['katada', 'gensai', 'chizuru', 'onizuka', 'shinpachi'], 4: ['katada', 'gensai', 'chizuru', 'onizuka', 'shinpachi'], 5: ['gensai', 'katada', 'chizuru', 'onizuka', 'shinpachi'], 6: ['onizuka', 'gensai', 'chizuru', 'katada', 'shinpachi'] }[r];
        LS.home = {}; M.forEach((c, i) => { let [dx, dy] = T[i];   /* 旁觀的人站左邊與後面，不被右上的小地圖、右下的按鍵蓋住 */ if (r === 0 && c === 'shinpachi') dx = 3.6; if (r === 6 && c === 'shinpachi') { dx = -0.15; dy = 62; } LS.home[c] = [H.x + dx * k, H.y + dy]; const n = NPCx(c), L = LF[c] || (LF[c] = { a: '', ms: 0, t: 60, ph: 0, i: 0, init: 1 }); if (!n) return; n.x = LS.home[c][0]; n.y = LS.home[c][1]; n.px = n.x; n.py = n.y; n.face = r === 6 && c === 'shinpachi' ? 1 : Math.sign(H.x - n.x) || -1; L.init = 1; L.a = ''; LS.c[c] = r === 6 && c === 'shinpachi' ? { f: 1 } : {}; }); if (r) { LS.home[M[0]] = [H.x + 3.0 * k, H.y - 18]; LS.nr = M[0]; } else LS.nr = null; };   /* 換人教時，前一位退到旁邊 */
    if (!G.IMG.dj_peach) G.ASSET.img('dj_peach', 'a/ic2/ic_sz_peach.webp').catch(() => {}); const miss = Object.keys(CAST).filter(c => !NPCx(c));   /* 出任務中、剛好不在的人也叫回來 */
    Promise.all(miss.map(c => live[c] === 1 ? 0 : (live[c] = 1, G.AMB.add(CAST[c].npc, CAST[c].at[0], CAST[c].at[1], { name: CAST[c].n, hold: 1, pace: 0, onTalk: () => talk(c) }).then(n => { if (!n || SC.id !== DM) { delete live[c]; return; } n.djc = c; live[c] = n; LS.tmp = (LS.tmp || []).concat(c); }).catch(() => { delete live[c]; }))).concat((G.QST.load(Object.keys(CAST).map(c => CAST[c].foe)) || Promise.resolve()).catch(() => {}))).then(() => fade(() => { if (LS.on) place(); }, next)); }
  function fade(mid, end) { LS.fd = { t: 0, mid, end }; }
  function next() { if (!LS.on) return; LS.goal = null; W0().lsn = null; LS.i++; const T = LS.T = LS.T && LS.Tw === W0().curId() ? LS.T : LESSON[LS.r](); LS.Tw = W0().curId(); const s = T[LS.i]; if (!s) return finishL();
    const [k, a, b] = s; if (k === 'say') return G.DLG.start(a, () => G.STORY.later(12, next));
    if (k === 'demo') { const L = b.slice(), one = () => { const c = L.shift(); if (!c) return G.STORY.later(14, next); actN(a, c, () => { G.STORY.later(10, one); }); const n = NPCx(a); if (n) G.STORY.later(18, () => { try { G.SC.shake = Math.max(G.SC.shake || 0, c === 'skill' ? 5 : 2); G.AU && G.AU.sfx(c === 'skill' ? 'heavy' : 'swing'); G.FX.push({ k: 'dust', x: n.x + n.face * LK() * 0.4, y: n.y, t: 0, life: 18 }); } catch (x) {} }); }; const n = NPCx(a), h = LS.home[a]; if (!n) return next(); if (h && (n.x < H.x + LK() || Math.abs(n.y - H.y) > 20 || Math.abs(n.x - H.x) > LK() * 2.5)) { LS.nr && LS.nr !== a && NPCx(LS.nr) && goN(LS.nr, LS.home[LS.nr][0], LS.home[LS.nr][1], 0); LS.nr = a; goN(a, H.x + LK() * 1.8, H.y, -1); return G.STORY.later(6, function w() { LS.on && (LS.c[a].to ? G.STORY.later(6, w) : one()); }); } return one(); }
    if (k === 'back') { const n = NPCx(a); if (!n) return next(); pushN(a, (Math.sign(n.x - H.x) || 1) * LK() * 0.55); try { G.FX.push({ k: 'dust', x: n.x, y: n.y, t: 0, life: 22 }); } catch (x) {} actN(a, 'guard'); return G.STORY.later(46, next); }
    if (!bare()) { if (k === 'sk') learn1(); return next(); }
    LS.goal = k === 'mv' ? { k, who: a, ids: b, done: {}, n: b.length, got: 0, t: 0 } : k === 'eye' ? { k, who: 'shinpachi', n: a, got: 0, t: 0 } : k === 'muto' ? { k, who: a, n: b, got: 0, t: 0, ph: 0 } : k === 'sk' ? { k, who: a, n: 1, got: 0, t: 0 } : { k, who: a, n: 3, got: 0, t: 0, rd: b };
    setup(); }
  function setup() { const g = LS.goal; if (!g) return; LS.wid = W0().curId(); H.chainSt = null;
    if (g.k === 'mv') { keys({ K: g.ids.map(i => [i]) }); near(g.who); } else if (g.k === 'sk') { const s = learn1(); g.sk = s; keys({ A: s && s.t !== '奧義' ? s.id : null }); near(g.who); } else if (g.k === 'muto') { keys({}); near(g.who); }
    else if (g.k === 'copy') { const L = [W0().cur().mv.find(m => m.r === -1).id, mvR(0)[0], mvR(1)[0]]; g.ids = L; g.got = 0; keys({ K: [L] }); near(g.who); } else keys({}); }
  function near(k) { const h = LS.home; for (const c in h) { const n = NPCx(c); if (n && c !== k && LS.nr === c) goN(c, h[c][0], h[c][1], 0); } LS.nr = k; goN(k, H.x + (H.x > 1250 ? -1 : 1) * LK() * 1.5, H.y, 0, 2.8); }
  /* 這一段的技：還沒學會就由師父直接教會（不花技能點）；已經會的留到最後一起升一級 */
  function learn1() { const s = skR(LS.r), W = W0(), o = st(); if (!s) return null; const l = W.lsn; W.lsn = null; if (!W.lv(s.id)) { const d = G.RPG.d(); d.wsk = d.wsk || {}; d.wsk[W.key(s.id)] = 1; o.fr = W.key(s.id); if (s.t !== '奧義') { const sl = W.slots(); if (!sl.A) sl.A = s.id; else if (!sl.B && sl.A !== s.id) sl.B = s.id; } G.SAVE.markDirty(); } W.lsn = l; return s; }
  function ok1(g) { g.got++; g.hit = 40; cueLS(g.got >= g.n ? 'kin' : 'ding'); if (g.got >= g.n) { g.end = 1; G.STORY.later(46, next); } }
  function lsStep() { if (LS.fd) { const f = LS.fd; f.t++; if (f.t === 16 && f.mid) f.mid(); if (f.t >= 34) { LS.fd = null; if (f.end) f.end(); } return; }
    if (!LS.on) return; if (SC.id !== DM) return abortL(); const g = LS.goal, k = LK(), d = G.RPG.d(); if (LS.e) { const n = NPCx(LS.ek); if (n) { LS.e.x = n.x; LS.e.y = n.y; } LS.e.hp = LS.e.hpMax; LS.e.alpha = 0; if (LS.e.st === 'dead') LS.e.st = 'walk'; }
    if (!g || g.end) return; g.t++; if (g.hit > 0) g.hit--; d.qi = 100; for (const c in H.cd) if (H.cd[c] > 20 && !/^m:/.test(c)) H.cd[c] = 20; if (LS.wid !== W0().curId()) { LS.T = null; LS.i--; return next(); }   /* 練到一半換武器：這一步照新武器重來 */
    const n = NPCx(g.who); if (g.t % 420 === 300) talkB(g.who, rp(HL[g.who])); if (n && g.k !== 'eye') { doll(g.who); const c = LS.c[g.who]; if (!c.to && !c.a && Math.hypot(n.x - H.x, (n.y - H.y) * 1.5) > k * (g.k === 'muto' ? 1.25 : 2.6)) goN(g.who, H.x + (Math.sign(n.x - H.x) || 1) * k * (g.k === 'muto' ? 1.05 : 1.5), H.y, 0, 2.2); }
    const a = H.act, D = G.MV2.D[LS.wid] || {};
    if (g.k === 'copy') { const m = NPCx('shinpachi'), c = LS.c.shinpachi; if (m && c && !c.to && !c.a && Math.abs(m.x - H.x + k * 0.15) > k * 0.8) goN('shinpachi', H.x - k * 0.15, Math.min(820, H.y + 62), 1, 2.8); }   /* 招式會往前衝，新八跟上來 */
    if (g.k === 'copy' && H.chainSt && g.got) H.chainSt.win = Math.max(H.chainSt.win, 40);   /* 慢慢按也接得下去 */
    if (g.k === 'mv' || g.k === 'copy') { const id = a && a.mvx && !a.mvx.hd && Object.keys(D).find(i => D[i] === a.mvx.def);
      const fin = q => { if (g.k === 'copy') copyStep(g, q); else if (g.ids.includes(q) && !g.done[q]) { g.done[q] = 1; ok1(g); } };
      if (a && a !== g.a && id) { if (g.a && g.id) { const q = g.id; g.id = null; fin(q); if (g.end) return; }   /* 接招會提早切斷上一招：上一招也算做完 */ g.a = a; g.id = id; if (D[id].cat === '架' && n) { actN(g.who, 'atk2'); G.STORY.later(8, () => { if (LS.on && LS.goal === g) try { G.hurtHero(1, n.x); } catch (x) {} }); } }
      if (g.a && (H.act !== g.a || H.t >= g.a.T - 3)) { const q = g.id; g.a = H.act === g.a ? g.a : null; if (q) { g.id = null; fin(q); } } }
    else if (g.k === 'sk') { if (a && a !== g.a && a.sk && g.sk && a.sk.id === g.sk.id) { g.a = a; G.STORY.later(Math.min(90, Math.max(30, (a.T || 40) - 6)), () => { if (LS.goal === g && !g.end) ok1(g); }); } }
    else if (g.k === 'eye') { if (n && g.t % 120 === 50 && g.got < g.n) { actN('shinpachi', 'atk1'); G.STORY.later(16, () => { if (LS.on && LS.goal === g) peach(n, g); }); if (g.t > 120 && Math.random() < 0.5) talkB('shinpachi', rp(HL.shinpachi)); } }
    else if (g.k === 'muto' && n) mutoStep(g, n, k); }
  /* 新八用木刀把桃子打過來；主角正在出手就會打落（真的走 DJ.parry 心眼那條路），沒出手就會被輕輕打到，不扣血 */
  function peach(n, g) { const im = G.IMG.dj_peach, k = LK(), f = Math.sign(H.x - n.x) || -1; let x = n.x + f * k * 0.5, y = n.y, z = k * 0.62, vz = -k * 0.012, rot = 0, end = 0, vx = f * k * 0.062; G.AU && G.AU.sfx('hit');
    const draw = (c, half) => { const s = k * 0.36, i = im || G.IMG.dj_peach; if (!i) return; c.rotate(rot); if (!half) return c.drawImage(i, -s / 2, -s / 2, s, s); const iw = i.width, ih = i.height, l = half < 0; c.drawImage(i, l ? 0 : iw / 2, 0, iw / 2, ih, l ? -s / 2 : 0, -s / 2, s / 2, s); };
    G.VX.custom((q, c) => { c.save(); c.translate(x, y - z); draw(c); c.restore(); }, 300, 'o', { step: q => { if (SC.id !== DM) { q.t = q.life; return; } x += vx; rot += f * 0.16; y += (H.y - y) * 0.06; if (end) { vz += k * 0.004; z -= vz; if (z <= k * 0.06) { z = k * 0.06; vx = 0; if (end < 100) end = 100; if (++end > 140) q.t = q.life; } return; }
        z += (k * 0.55 - z) * 0.05; const rel = (x - H.x) * -f;   /* 還差多遠：正＝還沒到 */ if (rel < k * 0.55 && rel > -k * 0.1 && Math.abs(y - H.y) < k * 0.4) { const face0 = H.face; if (Math.sign(n.x - H.x) !== 0 && DJ.parry(H.x - f * k * 3, null, 0)) { q.t = q.life; H.face = face0; split(x, y, z, k, f, im); if (LS.goal === g && !g.end) ok1(g); return; } }
        if (rel <= -k * 0.02) { end = 1; vx = f * -k * 0.02; vz = -k * 0.05; talkB('shinpachi', rp(['啊，對不起！', '痛不痛？'])); G.STORY.later(50, () => { if (LS.goal === g) talkB('gensai', rp(['太慢。手先動。', '它還在路上，就該出手了。'])); }); try { G.VX.spark && G.VX.spark({ x: H.x, y: H.y, z: k * 0.55, n: 4, spd: 1.4, g: 0.1, life: 10, col: '255,210,150' }); } catch (e) {} } } }); }
  function split(x0, y0, z0, k, f, im) { if (!im) return; const s = k * 0.36; [-1, 1].forEach(h => { let x = x0, z = z0, vx = -f * k * 0.012 + h * k * 0.02, vz = -k * (0.05 + Math.random() * 0.02), rot = 0, lie = 0; G.VX.custom((q, c) => { c.save(); c.globalAlpha = q.t > 100 ? Math.max(0, 1 - (q.t - 100) / 30) : 1; c.translate(x, y0 - z); c.rotate(rot); c.drawImage(im, h < 0 ? 0 : im.width / 2, 0, im.width / 2, im.height, h < 0 ? -s / 2 : 0, -s / 2, s / 2, s); c.restore(); }, 130, 'o', { step: () => { if (lie) return; x += vx; vz += k * 0.005; z -= vz; rot += h * 0.14; if (z <= k * 0.05) { z = k * 0.05; lie = 1; } } }); }); }
  /* 無刀取：對手先舉刀（停一拍）再砍；砍到的前後幾格主角正在出手＝成功（真的走 DJ.parry） */
  function mutoStep(g, n, k) { const c = LS.c[g.who], dx = Math.abs(n.x - H.x), close = dx < k * 1.45 && Math.abs(n.y - H.y) < k * 0.6;
    if (g.ph === 0) { if (close && !c.to && !c.a) { g.w = (g.w || 0) + 1; if (g.w > 50) { g.w = 0; g.sw = 0; g.ph = 1; g.pt = 0; n.face = Math.sign(H.x - n.x) || -1; actN(g.who, 'guard', null, 1); talkB(g.who, rp(g.who === 'gensai' ? ['……看好。'] : ['看肩膀！', '來了！', '別閉眼睛！'])); } } return; }
    if (H.act && g.ph < 3 && (g.ph === 1 || g.pt < g.hitAt - 8)) g.sw = 1;   /* 提早出手 */
    if (g.ph === 1) { if (++g.pt > 34) { g.ph = 2; g.pt = 0; actN(g.who, 'atk1'); g.hitAt = Math.round(durA(n, 'atk1') / 16.7 * 0.5); } return; }
    if (g.ph === 2) { g.pt++; const w = g.pt - g.hitAt; if (w >= -6 && w <= 6 && dx < k * 1.5) { if (Math.sign(n.x - H.x) !== H.face && H.act) H.face = Math.sign(n.x - H.x) || H.face; if (DJ.parry(n.x, null, 1)) { g.ph = 3; g.pt = 0; pushN(g.who, (Math.sign(n.x - H.x) || 1) * k * 0.35); actN(g.who, 'hurt'); ok1(g); return; } }
      if (w > 6) { g.ph = 3; g.pt = 0; if (dx < k * 1.5) { const hp = H.hp; try { G.hurtHero(1, n.x); } catch (x) {} H.hp = Math.max(H.hp, hp); } talkB(g.who === 'gensai' ? 'gensai' : g.t % 2 ? 'gensai' : g.who, rp(g.who === 'gensai' ? ['再來。'] : g.sw ? ['太早了。', '再來。'] : ['太慢了。', '再來。'])); } return; }
    if (g.ph === 3 && ++g.pt > 46 && !g.end) g.ph = 0; }
  /* 免許皆傳：主角做一下，新八跟著做一下；第一輪最後一下會跌倒，第二輪做成 */
  function copyStep(g, q) { if (q !== g.ids[g.got]) { if (q === g.ids[0]) g.got = 0; else { g.got = 0; H.chainSt = null; return; } } const j = g.got, last = j === 2; G.STORY.later(6, () => { if (!LS.on) return; actN('shinpachi', ['atk1', 'atk2', 'atk3'][j], () => { if (last && !g.rd) { actN('shinpachi', 'kneel'); talkB('shinpachi', '哇啊！'); } else if (last) talkB('shinpachi', '成功了！'); }); try { G.AU && G.AU.sfx('swing'); } catch (x) {} });
    if (last) { g.got = 3; g.hit = 40; g.end = 1; cueLS('kin'); G.STORY.later(110, next); } else { g.got++; g.hit = 40; cueLS('ding'); } }
  function clearL() { W0().lsn = null; undoll(); LS.on = 0; LS.goal = null; LS.T = null; LS.c = {}; DJ.lsn = 0; G.DUEL.on = null; H.chainSt = null; H.chainBuf = null; if (LS.qi !== undefined) G.RPG.d().qi = LS.qi; for (const c of LS.tmp || []) if (DJ.away && DJ.away(c)) DJ.uncast(c); LS.tmp = null; try { G.PARTY.sync(); } catch (x) {} }
  function abortL() { clearL(); LS.fd = null; }   /* 走出道場：沒有收獎勵，之後找玄齋接著學 */
  function finishL() { const r = LS.r, cb = LS.cb, o = st(), W = W0(), d = G.RPG.d(), first = !o.ls[r]; clearL(); const nm = mvR(r).map(MVN), s = skR(r); if (s) nm.push(s.n); if (r === 0) nm.unshift('心眼'); if (r === 4) nm.unshift('無刀取'); let up = 0;
    if (first) { d.wsk = d.wsk || {}; if (r > 0) for (const q of W.cur().sk) { const lv = W.lv(q.id), key = W.key(q.id); if (lv >= 1 && lv < DJ.cap() && o.fr !== key) { d.wsk[key] = lv + 1; up++; } }
      /* 新教的連段、收尾自動接在空著的格子（六把武器都放；自己排過的不動） */
      for (const w of W.LIST) { if (!w.mv.some(m => m.r !== undefined)) continue; const sl = W.slots(w.id), M = rr => w.mv.filter(m => m.r === rr).map(m => m.id); if (!sl.K) sl.K = [0, 1, 2].map(j => [sl.C[j] || null, null, null]); const put = (i, j, id) => { if (id && !sl.K[i][j] && sl.K[i][j - 1]) sl.K[i][j] = id; }, L = M(r); if (r === 0) { put(0, 1, L[0]); put(1, 1, L[1]); } if (r === 1) { put(0, 2, L[0]); put(1, 2, L[1]); } if (r === 2) put(2, 1, L[0]); if (r === 3) put(2, 2, L[0]); } }
    o.ls[r] = 2; o.fr = null; G.SAVE.markDirty(); G.RPG.recalc && G.RPG.recalc(); if (G.VX && G.VX.ring) G.VX.ring({ x: H.x, y: H.y, r1: 2.2, life: 28, col: '255,220,150' });
    G.UI.banner('玄武館傳授　' + DJ.RANKN[r], nm.length ? nm.join('・') : '教人的人，也是學生'); if (up) G.STORY.later(150, () => G.UI.toast('已學會的技能各升 1 級')); if (cb) G.STORY.later(60, cb); }
  DJ.teach = lesson;
  /* 進行中的提示卡＋該按的鍵外圈亮光 */
  function lsDraw() { if (LS.fd) { const t = LS.fd.t, c = G.ctx; c.save(); c.globalAlpha = t < 14 ? t / 14 : t < 20 ? 1 : Math.max(0, 1 - (t - 20) / 14); c.fillStyle = '#0b0807'; c.fillRect(0, 0, G.LW, G.LH); c.restore(); }
    const g = LS.goal; if (!g || !LS.on || G.mode !== 'play' || (G.MENU && G.MENU.open)) return; const B = G.UI.B, ring = []; let t = '';
    if (g.k === 'mv') { const j = g.ids.findIndex(i => !g.done[i]), q = j < 0 ? g.ids[g.ids.length - 1] : g.ids[j]; t = MVN(q); if (j >= 0) ring.push('c' + (j + 1)); } else if (g.k === 'copy') { t = MVN(g.ids[Math.min(2, g.got)]); if (!g.end) ring.push('c1'); } else if (g.k === 'sk') { t = g.sk ? g.sk.n : ''; if (!g.end) ring.push(g.sk && g.sk.t === '奧義' ? 'ult' : 'skA'); } else if (g.k === 'eye') { t = '一邊揮，一邊把桃子打下來'; ring.push('atk'); } else { t = '對方出手時，迎上去'; if (g.ph === 2) ring.push('atk'); }
    G.SUMI.note('稽古 ' + Math.min(g.n, g.got + (g.end ? 0 : 1)) + '／' + g.n + '　' + t, g.hit ? '#9BE39B' : '#FFD678', 14);
    const c = G.ctx; for (const q of ring) { const b = B[q]; if (!b) continue; c.save(); c.globalAlpha = 0.6 + 0.4 * Math.sin(G.t * 0.15); c.strokeStyle = '#ffd98a'; c.lineWidth = 3; c.shadowColor = '#ffcf6a'; c.shadowBlur = 10; c.beginPath(); c.arc(b.x, b.y, b.r + 5, 0, 6.283); c.stroke(); c.restore(); } }

  /* ---------- 弟子切磋 ---------- */
  function spar(k) { G.DLG.start([say(id(k), OPEN[k]), act(() => duel([{ k, lv: 0, h: 1.0, a: 0.9 }], won => { G.DLG.start([say(id(k), END[k])]); if (won && DJ.onSpar) DJ.onSpar(k); if (won) { const d = G.RPG.d(); d.gold = (d.gold || 0) + 30 + (d.lv || 1) * 4; try { G.JXP && G.JXP.pct && G.JXP.pct(k === 'gensai' ? 0.10 : k === 'katada' ? 0.05 : 0.02, '切磋　' + id(k)); } catch (x) {}   /* r3.797.0：切磋給職業經驗（門生 2%／師範代 5%／師範 10%） */ G.SAVE.markDirty(); } }))]); }

  /* ---------- 四、決鬥 ---------- */
  const DU = DJ.DUEL = { on: null, test: (k, cb) => duel([{ k, lv: 0, h: 1.0, a: 0.9 }], cb || (() => {})) };
  /* r3.744.0 切磋／升段試合數值照頭目契約（284）：打到剩三成就結束，所以實際要打掉七成。
   *  q.t 契約級別（預設小頭目 60 秒）、q.h 血量倍率、q.a 攻擊倍率（小頭目攻擊 ×1.6 起跳，跟踢館者同一基準）。 */
  function djStat(e, q) { const B = G.BAL; if (!B || !B.bossHP) return; const d = G.RPG.d(), h = Math.max(1, (d.lv || 1) + (d.pk || 0)), t = q.t || 'mini';
    e.hp = e.hpMax = Math.max(1, Math.round(B.bossHP(h, t) * (q.h || 1))); e.atk = Math.max(1, Math.round(B.bossAtk(h, t) * 1.6 * (q.a || 1))); e.def = G.LVS.def(h); }
  function duel(L, done, ttl) { if (DU.on) return; const types = L.map(q => CAST[q.k].foe);
    (G.QST.load(types) || Promise.resolve()).then(() => { const lv = G.RPG.d().lv || 1, foes = [];
      G.DUEL.on = { solo: 1, map: SC.id, downs0: 1e9 }; try { G.PARTY.sync(); } catch (x) {}   /* map：94_gojo 換圖才結束；downs0：不走五條的敗北 */
      if (SC.id === DM) { H.x = 700; H.y = 680; H.face = 1; }   /* 本館：站到稽古場中央 */
      const k = HH() * S(H.y); L.forEach((q, i) => { const c = CAST[q.k], n = live[q.k]; if (n) n.alpha = 0, n._djHide = 1;
        const x = H.x + H.face * k * (1.6 + i * 0.6), y = H.y + (i ? 40 : 0), e = G.spawnOni(x, y, 0, Math.max(1, lv + (q.lv || 0)), c.foe); if (!e) return;
        e.name = c.n; e._dj = 1; e._djk = q.k; e.face = -H.face; e.noDrop = 1; e.noExp = 1; djStat(e, q); if (c.fs !== 1) e.scale = (e.scale || 1) * c.fs; foes.push(e); });
      DU.on = { foes, done, t: 0, hi: 0 }; G.STORY.later(2, () => G.UI.banner((ttl || '切磋') + '　' + L.map(q => CAST[q.k].n).join('・'), '木刀・打到對方站不穩為止')); }); }
  function finish(won) { const D0 = DU.on; if (!D0) return; DU.on = null; for (const e of D0.foes) { const i = G.E.indexOf(e); if (i >= 0) G.E.splice(i, 1); }
    for (const k in live) { const n = live[k]; if (n && n._djHide) { n.alpha = 1; n._djHide = 0; } }
    G.DUEL.on = null; try { G.PARTY.sync(); } catch (x) {} H.hp = Math.max(H.hp, Math.round(H.hpMax * 0.3)); H.inv = 60; G.STORY.later(20, () => D0.done && D0.done(won)); }
  /* 不會打死：對手扣到 30% 停、主角扣到 30% 停 */
  (function hkD() { if (!G.damageOni) return G.WAIT(hkD, 80); const d0 = G.damageOni; G.damageOni = function (e) { if (e && e._djL) { const r = d0.apply(this, arguments), c = LS.c[e._djL]; e.hp = e.hpMax; if (e.st === 'dead') e.st = 'walk'; if (c && !c.a && !c.to) actN(e._djL, 'guard'); return r; }   /* 傳授的陪練：架刀接下，不扣血 */
    if (!e || !e._dj) return d0.apply(this, arguments);
    const pad = e.hpMax; e.hp += pad; const r = d0.apply(this, arguments); e.hp -= pad; if (e.st === 'dead') e.st = 'idle';
    if (e.hp <= e.hpMax * 0.3) { e.hp = Math.ceil(e.hpMax * 0.3); e._djDown = 1; e.stun = 999; } return r; }; })();
  (function hkT() { if (!G.GROW || !G.GROW.taken) return G.WAIT(hkT, 80); const t0 = G.GROW.taken; G.GROW.taken = function (d) { let v = t0.apply(this, arguments); if (DU.on && H.hp - v < H.hpMax * 0.3) { v = Math.max(0, H.hp - Math.ceil(H.hpMax * 0.3)); DU.on.lost = 1; } return v; }; })();
  (function hkS() { if (!G.step) return G.WAIT(hkS, 80); const s0 = G.step; G.step = function () { const r = s0.apply(this, arguments); if ((LS.on || LS.fd) && G.mode === 'play' && !G.DLG.active() && !G.MENU.open) try { lsStep(); } catch (x) { console.warn('lesson', x); abortL(); } const D0 = DU.on; if (!D0 || G.mode !== 'play') return r;
    D0.t++; if (D0.lost) { finish(false); return r; } if (D0.foes.length && D0.foes.every(e => e._djDown || !G.E.includes(e))) { finish(true); return r; }
    if (D0.t % 300 === 120) { const e = D0.foes.find(q => !q._djDown && G.E.includes(q)); const L = e && HINT[e._djk]; if (L) bub(e, L[(D0.hi++) % L.length]); } return r; }; })();
  /* 戰鬥中的提示泡泡 */
  const BUB = []; function bub(e, t) { BUB.push({ e, t, life: 180 }); }
  (function hkU() { if (!G.UI || !G.UI.draw) return G.WAIT(hkU, 80); const u0 = G.UI.draw; G.UI.draw = function () { const r = u0.apply(this, arguments); if (LS.on || LS.fd) try { lsDraw(); } catch (x) {}
    try { for (let i = BUB.length - 1; i >= 0; i--) { const b = BUB[i]; if (--b.life <= 0 || !G.E.includes(b.e)) { BUB.splice(i, 1); continue; } const p = SC.overPt(b.e, HH() * S(b.e.y) * 1.15); G.SUMI.bub(Math.min(p.x, G.LW * 0.62), G.SUMI.bubY(p.y), b.t, { a: b.life / 20, z: 13, keep: 1, max: 260 * G.FS() });   /* 不壓到小地圖 */ } } catch (x) {} return r; }; })();

  /* ---------- 第 1 章：村裡的弟子（r3.875.0 重做） ----------
   * 一進圖，三個人已經在打：6 隻小妖怪圍上來，鬼塚擋最前面、千鶴補位、新八守著身後的村民；主角走近（或打到剩兩隻）再來 4 隻，一起打完才說話。
   * 三個人是 334 的隊伍（DJ.crewOn），真的會打倒妖怪；誰打倒幾隻有記，千鶴會照實說。
   * 有劇情怪還活著就先等（不動主線戰鬥）；結束後恢復原本的生怪狀態。 */
  let a0 = null;
  function ch1() { const o = st(); if (SC.id !== CH1 || o.r >= 0 || o.met) { a0 = null; return; } if (!DJ.crewOn) return G.STORY.later(60, ch1);
    if (a0 === null) { a0 = SC.auto; SC.auto = false; if (a0) G.E = G.E.filter(e => e.ally); }   /* 一般生怪的圖：清掉雜兵直接開始；劇情控制的圖：停生怪、等劇情戰打完 */
    if (G.DLG.active() || (G.QSTAGE && G.QSTAGE.Z) || G.E.some(e => !e.ally && e.st !== 'dead' && e.hp > 0)) return G.STORY.later(60, ch1);
    const T4 = ['karakasa', 'chochin', 'kogumo', 'gaki']; G.ASSET.enemies(T4).catch(() => {}).then(() => { if (SC.id !== CH1 || o.met) { a0 = null; return; }
      const k = HH() * S(H.y), d = H.x < SC.def.w / 2 ? 1 : -1, q = (SC.snap && SC.snap(H.x + d * k * 3.4, H.y, 'open', 200)) || [H.x + d * k * 3.4, H.y], cx = q[0], cy = q[1], P = (a, b) => (SC.snap && SC.snap(cx + d * a * k, cy + b * k, 'walk', 160)) || [cx + d * a * k, cy + b * k];
      const h1 = P(0.3, 0), h2 = P(-0.3, -0.6), h3 = P(-0.9, 0.35), v = P(-1.5, -0.15), C = DJ.crewOn([['onizuka', h1[0], h1[1], { home: h1, hf: d, dmg: 0.9, pct: 0.1, leash: k * 6 }], ['chizuru', h2[0], h2[1], { home: h2, hf: d, dmg: 0.9, pct: 0.1, leash: k * 6 }], ['shinpachi', h3[0], h3[1], { home: h3, hf: d, dmg: 0.7, pct: 0.08, leash: k * 2.4 }]]), [on, , sh] = C.L; let man = null, L = [], n = 0, w2 = 0, end = 0;
      G.AMB.add('n_sakubei', v[0], v[1], { name: '村民', hold: 1, noMerge: 1, own: 1, onTalk: () => {} }).then(m => { if (!m) return; if (SC.id !== CH1) return G.AMB.remove(m); m.face = d; man = m; }).catch(() => {});   /* 請他們來的村民 */
      const spawn = m => { for (let i = 0; i < m; i++) { const p = P(1.7 + (i % 3) * 0.75, (i % 2 ? 1 : -1) * (0.15 + (i >> 1) * 0.3)), e = G.spawnOni(p[0], p[1], 6 + i * 5, SC.def.lv || 1, T4[(n + i) % T4.length]); if (e) { e._djCh1 = 1; e._flee = DJ.onto(C.L[i % 3]); L.push(e); } } n += m; }, alive9 = () => L.filter(e => G.E.includes(e) && e.st !== 'dead' && e.hp > 0);
      spawn(6); DJ.say2(on, '來啊！全部一起上！'); G.STORY.later(70, () => DJ.say2(sh, '大、大叔，躲在我後面！'));
      const wait = () => { if (SC.id !== CH1) { a0 = null; C.off(); if (man) G.AMB.remove(man); return; } if (G.DLG.active()) return G.STORY.later(20, wait); const E = alive9(), by = Math.hypot(H.x - cx, (H.y - cy) * 1.4) < k * 2.8;
        if (by) E.forEach((e, i) => { if (i % 2) e._flee = null; });   /* 主角到了：一半的妖怪轉過來找他 */
        if (!w2 && (by || E.length <= 2)) { w2 = 1; spawn(4); DJ.say2(on, '還有！喂，那邊的！手有空就來幫忙！'); return G.STORY.later(30, wait); }
        if (E.length || !w2) return G.STORY.later(15, wait); if (end++) return;
        const mine = Math.max(0, n - C.L.reduce((s, a) => s + (a.n || 0), 0));
        G.STORY.later(24, () => DJ.lineUp([[C.L[0], 1.5, 0.05], [C.L[1], 2.3, -0.35], [C.L[2], 1.15, 0.55]].concat(man ? [[man, 3.1, 0.1]] : []), H.x < cx ? 1 : -1, () => G.DLG.start(G.LN('333_dojo_map.55').concat(mine ? [say('dj_chizuru', '他打倒了' + DJ.cnt(mine) + '隻。我有數。')] : G.LN('333_dojo_map.56'), [...G.LN('333_dojo_map.57'),
          { choice: [{ label: '好，我去看看', then: [...G.LN('333_dojo_map.58'), act(() => { o.met = 1; G.SAVE.markDirty(); G.STORY.later(30, entry); })] },
            { label: '現在沒空', then: [...G.LN('333_dojo_map.59'), act(() => { o.met = 1; G.SAVE.markDirty(); })] }] },
          act(() => { SC.auto = a0; a0 = null; SC.respawnT = 0; G.STORY.later(200, () => { C.off(); if (man) G.AMB.remove(man); }); })])))); };
      G.STORY.later(30, wait); }); }

  /* ---------- 測試頁：全武器技能／奧義學到（開關，存在 rpg.dojo.tall；開著時所有技能視為已開放、至少 Lv1，關掉就回到原本） ---------- */
  (function hkW() { const W = G.WPN; if (!W || !W.unlocked) return G.WAIT(hkW, 200); if (W._djT) return; W._djT = 1;
    const u0 = W.unlocked.bind(W), l0 = W.lv.bind(W);
    W.unlocked = function (s) { return st().tall ? true : u0(s); };
    W.lv = function (sid, w) { const v = l0(sid, w); return st().tall ? Math.max(1, v) : v; }; })();
  (function hkT2() { const I = G.ID; if (!I || !I.page || !I.page._dj) return G.WAIT(hkT2, 500); if (I.page._dj2) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'dojo') return r;
    try { const o = st(); u.grid([['全武器技能／奧義學到：' + (o.tall ? '開' : '關'), () => { o.tall = o.tall ? 0 : 1; G.SAVE.markDirty(); G.RPG.recalc && G.RPG.recalc(); }],
      ['傳送：玄武館', () => G.HUB.travel(0, '', [], DM)], ['改制前保留：' + (o.kp ? '關（像新玩家）' : '開'), () => { if (o.kp) { Object.assign(o, o.kp); delete o.kp; } else { o.kp = { k12: o.k12, mk: o.mk, ml: o.ml, mx: o.mx, ls: o.ls }; o.k12 = 0; o.mk = {}; o.ml = 1; o.mx = 0; o.ls = {}; } G.SAVE.markDirty(); G.RPG.recalc && G.RPG.recalc(); }], ['看傳授：' + DJ.RANKN[Math.max(0, o.r)], () => { G.MENU.close(); const r = Math.max(0, o.r); if (SC.id === DM) lesson(r); else { G.HUB.travel(0, '', [], DM); G.STORY.later(200, () => lesson(r)); } }], ['道場：重置第 1 章事件', () => { o.met = 0; G.SAVE.markDirty(); }]], u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._dj2 = 1; I.page._dj = 1; })();
}));

/* ■ 334_dojo_quest
 * 說明    : 一、任務走既有任務系統（53_quest）：任務頁、指引箭頭、主線／支線分類照舊；委託人不在地圖上另生，改由道場裡的弟子／師範對話選單「委託」接（頭上金色「！」）。
 *           二、同行：buddy＝一個人、crew＝好幾個人（三人一起的任務、第 1 章初次見面）——在任務地圖上跟著主角打（不會受傷、不擋路）。
 *               D4 新八被圍在後山（站著發抖，不參戰）；M3 鐵藏用封務眾頭目圖，打到三成撤退。
 *           三、升段條件（DJ.req）＝只看道場任務，劍豪不算在內（r3.875.0）：
 *               初段←D1、D2、E1；二段←D4、E2、E3；三段←D5、D3、E4；四段←D7、D6、E5；五段←M1、M2、E6、E7；免許皆傳←E8、M3＋第 11 章結束。
 *               每件任務有 c＝主線走到第幾章才會有人來找（不會叫人去還沒開的地方）；段位比較高的舊存檔也接得到新任務。
 *           四、測試頁：道場任務全部完成／任務重置／解鎖到目前段位。
 * 存檔    : 沿用 save.qs[dj_d1…dj_m3、dj_e1…dj_e8]（任務系統）；不新增欄位
 * 依賴    : 332_dojo、333_dojo_map（DJ.CAST、對話選單）、53_quest、26_boss＋178_fumu2（fumu_tetsuzo）、87_story2（友軍繪製）
 */
G.MOD(3000, '334_dojo_quest', (function () {
  'use strict';
  const DJ = G.DOJO, Q = G.QST, SC = G.SC, H = G.H, B = G.BOSS; if (!DJ || !Q || !Q.add) return;
  const say = (who, text, pid) => pid ? { who, text, pid } : { who, text }, nar = t => say('', t), act = G.FN.act, W = (n, pid) => t => say(n, t, pid);
  const st = () => DJ.st(), HH = G.FN.hh, DM = 'T_dojo', 塚 = W('dj_onizuka'), 千 = W('dj_chizuru'), 新 = W('dj_shinpachi'), 堅 = W('dj_katada');
  const N = { gensai: '玄齋', katada: '堅田', onizuka: '鬼塚', chizuru: '千鶴', shinpachi: '新八' };

  /* ---------- 任務表 ---------- */
  const K = (map, n, foes, o) => Object.assign({ t: 'kill', map, n, foes }, o || {});
  const TELL = lines => (q, nx) => settle(null, () => G.DLG.start(typeof lines === 'function' ? lines() : lines, nx)), END = (map, lines) => ({ t: 'goto', map, lines, play: TELL(lines) });   /* r3.875.0：開口前先站開 */
  /* r3.752.0：任務改五段（接任務→到現場→2～3 波＋名牌頭目→結尾→後日談）；台詞依 DOJO_QUEST_SCRIPT_v3。D4 換成「新八的第一把真刀」（同行，不再失蹤） */
  const ARR = (map, lines, play) => ({ t: 'goto', map, lines, play: play || TELL(lines) });
  /* 每件多一條規則（RL.bad＝犯了幾次）：任務重接就歸零 */
  const RL = {}; const rs = id => (RL[id] && RL[id].bad) || 0;
  /* 砂谷：谷口翻倒的推車（打完才收） */
  const ORE = 'a/p/objs/obj_ore_cart_tipped.webp', oreAt = () => RL.ore || (RL.ore = (SC.snap && SC.snap(H.x + 200, H.y - 60, 'open', 200)) || [H.x + 200, H.y - 60]);
  const ore = (q, nx) => { const L0 = q.steps[0].lines; RL.ore = null; if (!G.QSTAGE) return G.DLG.start(L0, nx); G.QSTAGE.scene({ q, done: nx, quiet: false }, S => { const p = oreAt(); S.prop(ORE, p[0], p[1], { wk: 1.05 }); S.say(L0, () => S.end()); }); };
  /* 師父的墓：先走到墓前，玄齋放下酒，再開口 */
  /* 墓和那壺酒：祭拜開始以後一直在（打的時候、最後擦墓碑的時候都看得到） */
  { const go = () => (G.QSTAGE && G.QSTAGE.DECO ? G.QSTAGE.DECO.push({ map: 'Q_road_fuji', when: () => { const s = (G.SAVE.data.qs || {}).dj_m2; return !!s && (s.s >= 1 || !!s.done) && !(G.QSTAGE.Z && G.QSTAGE.Z._gv); }, props: [[OBJ('sword_grave'), 836, 470, { wk: 0.75 }], [OBJ('sake_jar'), 884, 476, { wk: 0.3 }]] }) : setTimeout(go, 60)); setTimeout(go, 60); }
  /* 打完：師範走回墓前，說完話，用袖子擦墓碑 */
  const graveEnd = (q, nx) => { const A = G.LN('dj_m2.3'), Z = rs('dj_m2') ? [] : G.LN('dj_m2.4'); if (!G.QSTAGE) return G.DLG.start(A.concat(Z), nx); G.QSTAGE.scene({ q, done: nx, quiet: true }, S => { S.here('玄齋', '嶽山玄齋'); S.fade(() => { H.x = 740; H.y = 560; H.face = 1; H.st = 'idle'; S.cam(806, 500); if (bud) { bud.x = 906; bud.y = 536; bud.home = [906, 536]; bud.hf = -1; const b9 = bud; S.onEnd(() => { b9.home = null; b9.hf = 0; }); } }, () => S.later(24, () => S.say(A, () => { if (!Z.length) { S.cam(); return S.end(); }
        const last = () => S.later(20, () => S.say(Z, () => S.later(30, () => { S.cam(); S.end(); }))); if (!bud) return last(); go9(bud, 872, 490, () => { bud.home = [872, 490]; bud.hf = -1; last(); }, 1.3); }))); }); };
  const grave = (q, nx) => { const L0 = q.steps[0].lines; if (!G.QSTAGE) return G.DLG.start(L0, nx); G.QSTAGE.scene({ q, done: nx, quiet: false }, S => { S.here('玄齋', '嶽山玄齋'); S.fade(() => { S.prop(OBJ('sword_grave'), 836, 470, { wk: 0.75 }); H.x = 740; H.y = 560; H.face = 1; S.cam(800, 500); if (bud) { bud.x = 900; bud.y = 540; bud.face = -1; } }, () => S.later(20, () => { S.prop(OBJ('sake_jar'), 884, 476, { wk: 0.3 }); S.fx('x2_core', 'fx_dust', { x: 884, y: 476, size: 50, by: 'w', tpf: 3, a: 0.6 }); S.later(20, () => S.say(L0, () => { S.cam(); S.end(); })); })); }); };
  /* 古都夜街：先跟著鐵藏的手下，找到小頭目；太近他會回頭，太遠會跟丟 */
  const tail = (q, nx) => { const L0 = q.steps[0].lines; if (!G.QSTAGE) return G.DLG.start(L0, nx); G.QSTAGE.scene({ q, done: nx, quiet: false }, S => { S.here('手下', '源太', '舊門生'); const P0 = [320, 690]; G.DLG.start(L0, () => { const n = S.pet('ashigun', P0[0], P0[1], 1, { face: 1 }); H.x = 150; H.y = 730; H.face = 1; let seen = 0, run = null; const go = () => { let far = 0; run = S.lead(n, [[560, 660, 50], [760, 750, 60], [980, 690, 50], [1220, 640]], { spd: 1.15, near: 2.1, far: 7.5, onNear: () => { n.face = H.x < n.x ? -1 : 1; if (!seen++) S.say(G.LN('334_dojo_quest.1')); else G.UI.toast('太近了，會被發現'); }, onFar: () => { far++; run.stop(); S.fade(() => { n.x = P0[0]; n.y = P0[1]; n.face = 1; n._far = 0; H.x = 150; H.y = 730; H.face = 1; }, () => S.say(G.LN('334_dojo_quest.2'), go)); } }, () => { const b = S.pet('fuka_ashigaru', 1330, 650, 1.05, { face: -1 }); n.act = 'idle'; S.cam(1200, 640); S.later(30, () => S.say(G.LN('334_dojo_quest.3'), () => { S.cam(); S.drop(n); S.drop(b); S.end(); })); }); }; G.UI.banner('跟著他', '保持一段距離'); go(); }); }); };
  /* r3.796.0：護送的一段路（356 convoy）；stay＝走到這段終點就停住，下一段從這裡接著走 */
  const MEDMEM = [{ u: 'n_t_human_clerk', name: '藥舖學徒', off: 0, dy: 6, lead: 1 }, { u: 'n_t_human_carrier', name: '挑藥箱的', off: 0.7, dy: -12 }];
  const LEG = (map, path, amb, text, stay) => ({ t: 'fn', map, text, djLeg: 1, run: (q, done) => { if (!G.QSTAGE) return done(); if (G.AMB) G.AMB.list.filter(n => n._medLeg).forEach(n => G.AMB.remove(n));
    G.QSTAGE.convoy({ map, path, members: MEDMEM, speed: 0.7, stay, title: '護送藥箱', sub: '炭里有人在等藥', barLabel: '藥箱安危', failTitle: '藥箱被打翻了', hitOrb: ['x2_core', 'fx_dust'], ambush: [amb],
      lines: { start: '走、走中間……', wait: '蒼真先生，別、別走太快……', low: '藥箱被撞到了！', end: stay ? '……還、還有一段。' : '……到了！炭里就在前面！' } }, L => { for (const n of L || []) n._medLeg = 1; done(); }); } });
  /* ---------- r3.875.0：升段用的 8 件新任務（dj_e1…e8）。道場三人用 DJ.crewOn 的人當演員，同一個人從說話到打完都是他 ---------- */
  const pose = (o, a, once) => { o.pose = a || null; o.once = once ? 1 : 0; o.st = 'idle'; o.clip9 = ''; if (!a && o.u) { o.clip = o.u.act.idle; o.t0 = G.t; } };
  const go9 = (o, x, y, cb, v) => { o.to = [x, y, cb, v || 2.4]; };
  const scn = (map, text, run) => ({ t: 'fn', map, text, run: (q, done) => (G.QSTAGE ? G.QSTAGE.scene({ q, map, done }, S => { S.empty(); const s0 = S.say; S.say = (L, cb) => settle(S, () => s0(L, cb)); run(S); }) : done()) });
  /* 開口前：等隊伍的人走到位子（最多 2 秒），主角、隊友、小雪跟別人疊在一起就往旁邊讓一步 → 才說話（原本人還在走就開始講，兩個人疊在一起、名字飄在別人頭上） */
  function settle(S, cb) { let w9 = 0, mv = null; const A = () => (CW ? CW.L : []).concat(crew, bud ? [bud] : [], S ? S.z.ppl : G.AMB.list.filter(n => n.own)).filter(n => n && n.x > -900), us = () => [H].concat((G.PARTY && G.PARTY.list || []).filter(m => m.st !== 'down'), G.NPC.filter(n => n.npc === 'xue' && !n.ghost));
    const bad = (x, y, L) => { const k = HH() * SC.depth(y); return L.some(n => Math.abs(n.x - x) < k * 0.52 && Math.abs(n.y - y) < k * (n.y > y ? 0.75 : 0.45)); };
    const go = () => { if (S && !S.on) return; if ((CW ? CW.L : []).some(o => o.to) && w9++ < 120) return G.STORY.later(1, go);
      if (!mv) { mv = []; const L = A(), put = []; for (const m of us()) { const all = L.concat(put); if (!bad(m.x, m.y, all)) { put.push(m); continue; } const k = HH() * SC.depth(m.y); let q = null; for (const [a, b] of [[-0.7, 0.05], [0.7, 0.05], [-0.7, 0.4], [0.7, 0.4], [-1.3, 0.1], [1.3, 0.1], [-1.9, 0.1], [1.9, 0.1], [-2.5, 0.1], [2.5, 0.1]]) { const x = m.x + a * k, y = m.y + b * k; if (SC.walkable(x, y) && !bad(x, y, all)) { q = { x, y }; break; } } if (q) { mv.push([m, q.x, q.y]); put.push(q); } else put.push(m); } mv.t = 0; }
      let on = 0; for (const [m, x, y] of mv) { const dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy); if (d < 4) continue; on = 1; const s = Math.min(d, 6); if (!G.goStep(m, x, y, s)) { m.x += dx / d * s; m.y += dy / d * s; } } if (!on || mv.t++ > 34) return cb(); G.STORY.later(1, go); }; go(); }
  const troop = (S, L) => { const c = DJ.crewOn(L); S.onEnd(c.off); S.here(...L.map(a => N[a[0]])); return c.L; };
  const come = (S, x, y, r9, cb) => { const f = S.every(() => { if (S.near(x, y, r9)) { S.off(f); cb(); } }); return f; };
  /* 守著這個人：把演員交給守點用（泡泡要用的欄位在這裡補） */
  const body = (o, name) => ({ n: { get x() { return o.x; }, get y() { return o.y; }, get un() { return o.u; }, r: o.hk, name } });
  /* 守點進度到了就做一件事 */
  const at9 = (S, T) => { const d9 = {}, f = S.every(() => { const r = G.QSTAGE.R; if (!r) return; for (const k in T) if (r.prog >= +k && !d9[k]) { d9[k] = 1; T[k](); } }); return f; };
  /* 三個人（crew）在主角身後站開來，一起面向說話的人；說完恢復跟著走 */
  const gather = (S, cb, tx) => { const go = () => { if (!S.on) return; if (crew.length < 3 || crew.some(o => !o.u)) return G.STORY.later(10, go); const e9 = S.end; S.end = () => { for (const o of crew) { o.home = null; o.hf = 0; } e9(); }; DJ.lineUp([[crew[0], -1.6, 0.1], [crew[1], -2.3, -0.25], [crew[2], -0.9, 0.5]], tx === undefined || tx > H.x ? 1 : -1, cb); }; go(); };
  /* 隊友先不過來（偷偷跟著、遠遠看著的時候，免得替他們把妖怪打完）；回傳＝叫隊友回來 */
  const alone = S => { G.DUEL.on = { solo: 1, map: SC.id, downs0: 1e9 }; const back = () => { if (G.DUEL.on && G.DUEL.on.solo) { G.DUEL.on = null; try { G.PARTY.sync(); } catch (x) {} } }; try { G.PARTY.sync(); } catch (x) {} S.onEnd(back); return back; };
  const PLAIN = { guard: 1, keepHero: 1, sigil: false, aura: false, inflow: false, shards: false, marks: [], fin: 'plain', doneTitle: '' };
  const pre9 = (...L) => { G.ASSET.enemies(L.filter(x => !/^[nbx]_|^x2/.test(x))).catch(() => {}); for (const u of L) if (/^[nb]_|^x2/.test(u) && !G.ANIM.get(u)) G.ANIM.load(u).catch(() => {}); };
  /* 敵人先去打這個人（主角打到牠才回頭）；hit＝他被打到 */
  const onto = (o, hit) => ({ lure: 1, get x() { return o.x; }, get y() { return o.y; }, st: 'ok', hp: 1, hpMax: 1, id: 'djl', onHit: () => hit && hit() });
  const live9 = L => L.filter(e => G.E.includes(e) && e.st !== 'dead' && e.hp > 0);
  const CNT = ['零', '一', '兩', '三', '四', '五', '六', '七', '八', '九', '十'], cnt = n => (n <= 10 ? CNT[n] : '十' + (n % 10 ? CNT[n % 10].replace('兩', '二') : '')).replace(/^十$/, '十');
  function NEWQ() { const 伯 = W('field_uncle', 'mohei'), 嬸 = W('farm_aunt', 'farm_wife'), 農 = W('farm_wife', 'farm_wife'), 老 = W('blade_elder', 'old_man'), 蓮 = W('renta', 'renta'), 娘 = W('tea_lady', 'landlady'), 漁 = W('fisherman', 'res_fisher_jp'), 狸 = W('化狸', 'tk_baketanuki'); return [
    { id: 'dj_e1', by: 'onizuka', r: 0, c: 1, gone: ['onizuka'], title: '道場・竹子比他硬', desc: '鬼塚在竹林舊社旁邊找到一根很粗的竹子，說今天一定要劈斷它。',
      lines: G.LN('dj_e1.1'),
      steps: [scn('W_R01_04', '到竹林舊社看鬼塚劈竹子', S => { pre9('bamboo', 'kodama'); const P = [470, 610], B = S.prop(OBJ('dry_bamboo'), P[0] + 58, P[1] - 6, { wk: 1.75 }), [o] = troop(S, [['onizuka', P[0], P[1], { home: P, hf: 1, pose: 'guard', dmg: 0.8 }]]); let stuck = 1; S.every(() => { B.jit = stuck && S.t % 80 < 26 ? Math.sin(S.t) * 2 : 0; if (stuck) o.x = P[0] - (S.t % 80 < 26 ? 4 : 0); });
          come(S, P[0], P[1], 3, () => { S.cam(P[0] + 20, P[1] - 50); S.say(G.LN('dj_e1.2'), () => { S.cam();
            at9(S, { 25: () => say2(o, '動了！動了一點點！'), 55: () => say2(o, '再一下！連腳也用上！'), 82: () => say2(o, '快了快了快了！') });
            S.guard(Object.assign({}, PLAIN, { who: body(o, '鬼塚'), title: '鬼塚的木刀卡住了', sub: '別讓竹精打到他', barLabel: '拔刀', hitDmg: 5, dur: 32, foes: ['bamboo', 'kodama'], maxN: 4, dist: 320, lines: { start: '我、我再拔一下！', hit: '好痛！不要打我屁股！', near: '竹精靠近鬼塚了' }, failTitle: '鬼塚被趕跑了' }), () => { stuck = 0; B.jit = 0; go9(o, P[0] - 70, P[1] + 8, () => { pose(o, 'hurt', 1); S.fx('x2_core', 'fx_dust', { x: o.x, y: o.y, size: HH() * 1.2, by: 'w', tpf: 3 });
              S.later(34, () => { pose(o); S.say(G.LN('dj_e1.3'), () => { S.smoke(B.x, B.y, 1.8); S.drop(B); let old = null;
                S.drive('劈錯了', '打到牠們消氣為止', [{ t: 'bamboo', k: 1.7, hp: 5, at: [B.x, B.y + 6] }, { t: 'bamboo', n: 2 }, { t: 'kodama', n: 2 }], () => { const T = old || { x: P[0] + 90, y: P[1] }; go9(o, T.x - 84, T.y + 6, () => { o.face = 1; pose(o, 'bow', 1); S.cam(T.x - 30, T.y - 50);
                  S.say(G.LN('dj_e1.4'), () => { pose(o); S.cam(); if (old) S.off2(old, 1); S.later(80, () => S.end()); }); }); }, { each: (n, e) => { if (e._k0 > 1.5) old = n; S.later(26, () => { n.act = 'idle'; if (n !== old) S.off2(n); }); } }); }); }); }, 6); }); }); }); })],
      after: G.LN('dj_e1.5') },
    { id: 'dj_e2', by: 'chizuru', r: 1, c: 1, gone: ['chizuru'], title: '道場・水不流了', desc: '水車工坊的水道被堵住，田裡快乾了。千鶴說她要去清。',
      lines: G.LN('dj_e2.1'),
      steps: [scn('W_R01_02', '到水車工坊清水道', S => { pre9('tesso', 'b_kappa'); const P = [1212, 426], LG = [[1176, 408, 0.9, 0.05], [1222, 416, 1.0, -0.08], [1262, 408, 0.85, 0.12]].map(([x, y, k, a]) => S.prop(OBJ('drift_log'), x, y, { wk: k, rot: a })), mud = S.prop(OBJ('dug_soil'), 1218, 422, { wk: 1.1 }), old = S.who('n_mohei', '看田的老伯', 1070, 478, { pid: 'mohei', face: 1 }), [o] = troop(S, [['chizuru', H.x - 60, H.y + 10, { dmg: 0.8 }]]);
          come(S, 1090, 478, 2.6, () => { o.home = [1132, 470]; o.hf = 1; S.cam(1160, 430); S.say(G.LN('dj_e2.2'), () => { S.cam(); go9(o, P[0], P[1], () => { o.home = P; o.hf = 1; pose(o, 'guard');
            const take = i => { S.smoke(LG[i].x, LG[i].y, 0.8); S.drop(LG[i]); S.fx('b_kappa', 'kappataisho_tide_wave', { x: LG[i].x, y: 412, size: HH() * 0.5, by: 'w', anc: 'b', tpf: 5, a: 0.8 }); };
            at9(S, { 30: () => { take(0); say2(o, '一根。'); }, 60: () => { take(1); say2(o, '兩根。……好重。'); }, 88: () => { take(2); say2(o, '最底下還有東西，在動。'); } });
            S.guard(Object.assign({}, PLAIN, { who: body(o, '千鶴'), title: '千鶴在清水道', sub: '別讓鐵鼠咬到她', barLabel: '水道', hitDmg: 5, dur: 36, foes: ['tesso'], maxN: 5, dist: 300, lines: { start: '我這邊很快。', hit: '別管我，看前面。', near: '鐵鼠靠近千鶴了' }, failTitle: '千鶴被咬傷了，先退回岸上' }), () => { pose(o); S.cam(1200, 430); S.say(G.LN('dj_e2.3'), () => { S.cam(); S.smoke(mud.x, mud.y, 1.2); S.drop(mud);
              S.drive('鐵鼠的窩', '趕走就好', [{ t: 'tesso', k: 1.7, hp: 5, at: [1240, 452] }, { t: 'tesso', n: 3 }], () => { for (let i = 0; i < 12; i++) S.later(i * 7, () => S.fx('b_kappa', 'kappataisho_tide_wave', { x: 1160 + i * 12, y: 412, size: HH() * 0.6, by: 'w', anc: 'b', tpf: 5, a: 0.85 })); go9(o, 1150, 470, () => { o.home = [1150, 470]; o.hf = -1; S.cam(1120, 440);
                S.say(G.LN('dj_e2.4'), () => { S.cam(); S.end(); }); }); }); }); }); }); }); }); })],
      after: G.LN('dj_e2.5') },
    { id: 'dj_e3', by: 'onizuka', r: 1, c: 2, gone: ['onizuka'], title: '道場・田裡的大腳印', desc: '有人把水田小路的田踩爛了。腳印很大，大家都說是鬼塚。',
      lines: G.LN('dj_e3.1'),
      steps: [scn('W_R02_05', '陪鬼塚到水田小路找踩田的人', S => { pre9('baketanuki', 'banditanuki', 'chadanuki'); const A = [430, 604], F9 = [[640, 640], [880, 566], [1110, 636]], C9 = [1296, 574], PR = F9.map(([x, y]) => S.prop(OBJ('prints_straw'), x, y, { wk: 1.5, base: 0.5 })), hay = S.prop(OBJ('straw_heap'), C9[0], C9[1], { wk: 1.5 }), w = S.who('n_farm_wife', '種田的大嬸', A[0], A[1], { pid: 'farm_wife', face: -1 }), [o] = troop(S, [['onizuka', H.x - 60, H.y + 10, { dmg: 0.8 }]]);
          const last = () => { S.cam(C9[0] - 40, C9[1] - 40); S.say(G.LN('dj_e3.2'), () => { S.smoke(C9[0], C9[1], 2); S.drop(hay); const T = S.pet('baketanuki', C9[0], C9[1], 1.35, { face: -1 }); S.here('化狸'); S.later(24, () => S.say(G.LN('dj_e3.3'), () => { S.cam(); S.drop(T); let boss = null;
              S.drive('踩田的狸貓', '打到牠們認錯', [{ t: 'baketanuki', k: 1.35, hp: 5, at: C9 }, { t: 'banditanuki', n: 2 }, { t: 'chadanuki', n: 2 }], () => { const b = boss || { x: C9[0], y: C9[1] }; S.act(w, n => { n.x = Math.max(120, b.x - 230); n.y = b.y + 20; n.px = n.x; n.py = n.y; }); go9(o, b.x - 90, b.y + 8, () => { o.face = 1; o.home = [b.x - 90, b.y + 8]; o.hf = 1; S.cam(b.x - 60, b.y - 40);
                S.say([...G.LN('dj_e3.4'), act(() => { S.prop('a/p/objs/item_onigiri_one.webp', b.x - 44, b.y + 12, { wk: 0.32 }); }), ...G.LN('dj_e3.5')], () => { S.cam(); for (const n of S.z.props.slice()) if (n.pet) S.off2(n, 1); S.later(80, () => S.end()); }); }); }, { each: (n, e) => { if (e._k0 > 1.3) boss = n; S.later(26, () => { n.act = 'idle'; if (n !== boss) S.go(n, C9[0] + (n.x < C9[0] ? -30 : 40), C9[1] + 26, null, 2); }); } }); })); }); };
          const T9 = [() => S.say(G.LN('dj_e3.6'), () => next(1)), () => S.say(G.LN('dj_e3.7'), () => next(2)), () => { S.rm('f2'); last(); }];
          const next = i => { if (i) S.rm('f' + (i - 1)); S.pt('f' + i, F9[i][0], F9[i][1] + 8, '大腳印', () => T9[i](), { obj: null, free: 1 }); };
          come(S, A[0], A[1], 2.6, () => S.say(G.LN('dj_e3.8'), () => next(0))); })],
      after: G.LN('dj_e3.9') },
    { id: 'dj_e4', by: 'katada', r: 2, c: 3, gone: ['shinpachi'], title: '道場・一個人也可以', desc: '新八第一次自己接下工作：到稻架農家守一晚。堅田要你遠遠跟著。',
      lines: G.LN('dj_e4.1'),
      steps: [scn('W_R03_03', '偷偷跟著新八，去稻架農家', S => { pre9('kitsunebi', 'yokyubi'); const P = [960, 640], HD = [560, 716]; S.sky({ night: 1 }); const back = alone(S);   /* 偷偷跟來的：隊友先不過來，免得替新八把妖怪打完 */ let hp = 100, mode = 0, L = [], early = 0, t9 = 0, solo = 0; const [o] = troop(S, [['shinpachi', P[0], P[1], { home: P, hf: -1, dmg: 0.75, pct: 0.12, leash: 400 }]]), tgt = onto(o, () => { if (mode < 3) hp = Math.max(12, hp - 5); say2(o, ['哇！', '好、好燙！', '我不怕！'][Math.random() * 3 | 0]); }); S.lamp(() => [o.x, o.y - 40], 1.6, 0.35);
          const mob = (Q9, cb) => S.mob(Q9, E => { L = L.concat(E); for (const e of E) if (mode < 3) e._flee = tgt; cb && cb(); });
          const join = () => { back(); mode = 3; o.leash = 0; o.home = null; o.dmg = 1; for (const e of L) e._flee = null; S.z.bar = null; G.UI.banner('和新八一起守住', ''); };
          S.z.bar = () => (mode > 0 && mode < 3 ? ['新八', hp, hp > 50 ? '#9fd8ff' : '#f07a5a'] : null);
          S.fade(() => { H.x = HD[0]; H.y = HD[1]; H.face = 1; S.prop(OBJ('bush'), HD[0] + 6, HD[1] + 22, { wk: 1.5 }); }, () => { S.cam((HD[0] + P[0]) / 2, 640); S.say(G.LN('dj_e4.2'), () => { S.cam(); mode = 1; G.UI.banner('遠遠看著', '他沒有叫你，就不要出去'); mob([{ t: 'kitsunebi', at: [P[0] + 330, 620], hp: 0.5 }, { t: 'kitsunebi', at: [P[0] + 380, 690], hp: 0.5 }], () => { t9 = S.t + 1; });
            const f = S.every(() => { if (mode > 0 && mode < 3) { H.inv = Math.max(H.inv || 0, 4); const x0 = P[0] - HH() * 2; for (const e of L) if (e.x < x0) e.x += Math.min(3, x0 - e.x); if (o.x < x0) o.x += Math.min(3, x0 - o.x); }   /* 躲著的時候不會被打到；妖怪和新八都留在田那一邊 */ if (!t9 || G.DLG.active()) return; L = live9(L); const near9 = Math.hypot(H.x - o.x, (H.y - o.y) * 1.4) < HH() * 2.2 && Math.hypot(H.x - HD[0], H.y - HD[1]) > HH() * 1.6;   /* 主角自己走出來才算；新八打到草叢旁邊不算 */
              if (mode < 3 && near9) { early = 1; t9 = 0; mode = 3; return S.say(G.LN('dj_e4.3'), () => { t9 = 1; join(); if (solo < 2) mob([{ t: 'kitsunebi', n: 3 }, { t: 'yokyubi', n: 1, k: 1.12, hp: 2.2 }], () => {}); solo = 2; }); }
              if (mode === 1 && !L.length) { mode = 2; solo = 1; t9 = 0; pose(o, 'talk'); S.later(20, () => S.say(G.LN('dj_e4.4'), () => { pose(o); mob([{ t: 'kitsunebi', at: [P[0] + 340, 600] }, { t: 'kitsunebi', at: [P[0] + 380, 660] }, { t: 'kitsunebi', at: [P[0] + 330, 720] }, { t: 'yokyubi', at: [P[0] + 440, 650], k: 1.12, hp: 2.2 }], () => { t9 = S.t + 1; solo = 2; say2(o, '不可以退……後面是人家一整年的飯！'); }); })); return; }
              if (mode === 2 && solo === 2 && L.length && (hp <= 45 || S.t - t9 > 60 * 14)) { t9 = 0; mode = 3; return S.say(G.LN('dj_e4.5'), () => { t9 = 1; join(); }); }
              if (mode === 3 && solo === 2 && !L.length) { S.off(f); S.later(40, () => S.fade(() => { G.MAPFX.go('d'); H.x = P[0] - 90; H.y = P[1] + 14; H.face = 1; o.x = P[0]; o.y = P[1]; o.home = P; o.hf = -1; o.face = -1; S.who('n_maho', '農婦', P[0] + 120, P[1] - 6, { pid: 'farm_wife', face: -1 }); }, () => { S.cam(P[0], P[1] - 50); S.say((early ? G.LN('dj_e4.6') : G.LN('dj_e4.7')).concat(G.LN('dj_e4.8')), () => { S.cam(); S.end(); }); })); } }); }); }); })],
      after: G.LN('dj_e4.9') },
    { id: 'dj_e5', by: 'chizuru', r: 3, c: 6, gone: ['chizuru'], title: '道場・爸爸的木刀', desc: '有個老人每天在雲上參道擦一把木刀。千鶴說，那把刀是她爸爸的。',
      lines: G.LN('dj_e5.1'),
      steps: [scn('W_R06_01', '陪千鶴到雲上參道，找擦刀的老人', S => { pre9('yuki_doji', 'yukionna'); const P = [900, 636], K9 = S.prop(OBJ('fukuro_shinai'), P[0], P[1], { wk: 1.05 }), m = S.who('n_old_man', '擦刀的老人', P[0] - 92, P[1] + 8, { pid: 'old_man', face: 1 }), [o] = troop(S, [['chizuru', H.x - 60, H.y + 10, { dmg: 0.95 }]]);
          come(S, P[0] - 60, P[1] + 10, 3, () => { go9(o, P[0] - 190, P[1] + 12, () => { o.home = [P[0] - 190, P[1] + 12]; o.hf = 1; }, 3); S.cam(P[0] - 60, P[1] - 50); S.say([...G.LN('dj_e5.2'), act(() => S.face(m, -1)), ...G.LN('dj_e5.3')], () => { S.cam(); o.home = [P[0] + 96, P[1] + 14]; o.hf = 1; o.leash = 520; S.walk(m, P[0] - 210, P[1] - 30, null, 2);
              const g = (foes, n, el) => Object.assign({}, PLAIN, { caster: false, p: [P[0], P[1] + 8], title: '守住爸爸的木刀', sub: '', barLabel: '木刀', hitDmg: 5, wave: { foes, n, elite: el }, dist: 320, lines: { hit: '木刀被打到了！', near: '牠們要搶木刀！' }, failTitle: '木刀被搶走了' });
              S.guard(g(['yuki_doji'], 5), () => { say2(o, '還有。……我不會讓你們碰到。'); S.guard(g(['yuki_doji', 'yukionna'], 6, 1), () => { S.walk(m, P[0] - 70, P[1] + 10, null, 2); go9(o, P[0] + 70, P[1] + 12, () => { o.home = [P[0] + 70, P[1] + 12]; o.hf = -1; S.face(m, 1); S.cam(P[0], P[1] - 50);
                S.say([...G.LN('dj_e5.4'), act(() => S.drop(K9)), ...G.LN('dj_e5.5')], () => S.ask(G.LN('dj_e5.6'), [['跟他打一場', G.LN('dj_e5.7'), 1], ['拿回家給你爸爸', G.LN('dj_e5.8'), 2]], () =>
                  S.say(G.LN('dj_e5.9'), () => { S.cam(); S.end(); }))); }); }); }); }); }); })],
      after: G.LN('dj_e5.10') },
    { id: 'dj_e6', by: 'onizuka', r: 4, c: 8, crew: ['onizuka', 'chizuru', 'shinpachi'], cdmg: 1.2, cpct: 0.18, title: '道場・誰打得比較多', desc: '紅葉茶屋的糰子被山童搶光了。四個人比賽，打最少的請客。',
      lines: G.LN('dj_e6.1'),
      steps: [scn('W_R08_03', '到紅葉茶屋看看', S => { const v = S.who('n_stall_vendor', '茶屋老闆娘', 520, 640, { pid: 'landlady', face: -1 }); S.prop(OBJ('fest_dango_stall'), 640, 612, { wk: 1.5 }); come(S, 470, 650, 3, () => gather(S, () => S.say(G.LN('dj_e6.2'), () => S.end()), 520)); }),
        K('W_R08_03', 8, ['yamawaro', 'kodama'], { text: '比賽：趕走搶糰子的山童' }),
        K('W_R08_03', 9, ['yamawaro', 'kodama'], { text: '比賽：趕走搶糰子的山童', elite: '抱著糰子的大山童', eliteSub: '山童的老大', eliteT: 'yamawaro', eliteR: 1.6 }),
        scn('W_R08_03', '比賽打完了，回茶屋吃糰子', S => { const x9 = 560, y9 = 650; S.prop(OBJ('fest_dango_stall_on'), x9 + 90, y9 - 34, { wk: 1.5 }); S.who('n_stall_vendor', '茶屋老闆娘', x9 - 20, y9 - 14, { pid: 'landlady', face: -1 }); const C9 = (RL.dj_e6 && RL.dj_e6.C) || {}, A = [['蒼真', C9.soma || 0], ['鬼塚', C9.onizuka || 0], ['千鶴', C9.chizuru || 0], ['新八', C9.shinpachi || 0]], mn = Math.min(...A.map(q => q[1])), low = A.filter(q => q[1] === mn).map(q => q[0]), lo = low[low.length - 1];
          come(S, x9 - 60, y9, 3, () => gather(S, () => { S.say([...G.LN('dj_e6.3'), 新('蒼真哥' + cnt(A[0][1]) + '隻，鬼塚師兄' + cnt(A[1][1]) + '隻，千鶴師姐' + cnt(A[2][1]) + '隻，我' + cnt(A[3][1]) + '隻！')].concat(low.length > 1 ? [塚(low.join('跟') + '一樣少！猜拳！'), nar('（剪刀、石頭、布。' + lo + '輸了。）')] : []).concat({
            新八: G.LN('dj_e6.4'),
            鬼塚: G.LN('dj_e6.5'),
            千鶴: G.LN('dj_e6.6'),
            蒼真: G.LN('dj_e6.7') }[lo], G.LN('dj_e6.8')), () => S.end()); }, x9 - 20)); })],
      bark: [[['onizuka', '那隻是我的！'], ['chizuru', '……我先到的。'], ['shinpachi', '等、等我！']], [['shinpachi', '好大！牠還抱著糰子！'], ['onizuka', '糰子還來！！']]],
      after: G.LN('dj_e6.9') },
    { id: 'dj_e7', by: 'shinpachi', r: 4, c: 9, gone: ['shinpachi'], title: '道場・想拜師的孩子', desc: '蓮太想拜新八當師父，為了證明自己，一個人跑去瀑布染坊打妖怪。',
      lines: G.LN('dj_e7.1'),
      steps: [scn('W_R09_03', '和新八趕到瀑布染坊，找蓮太', S => { pre9('kumohei', 'kogumo'); const P = [1080, 620], B = [[-86, 30, 1], [92, 26, -1], [70, -34, -1]].map(([a, b, f], i) => S.pet(i ? 'kogumo' : 'kumohei', P[0] + a, P[1] + b, i ? 0.5 : 0.9, { face: f })), k = S.who('n_renta', '蓮太', P[0], P[1], { pid: 'renta', face: -1 }), [o] = troop(S, [['shinpachi', H.x - 60, H.y + 10, { dmg: 0.85 }]]);
          come(S, P[0] - 60, P[1], 3.4, () => { S.cam(P[0] - 40, P[1] - 50); go9(o, P[0] - 70, P[1] + 16, null, 4); S.say(G.LN('dj_e7.2'), () => { S.cam(); B.forEach(S.drop); o.home = [P[0] - 40, P[1] + 34]; o.leash = 420;
            const g = (n, el) => Object.assign({}, PLAIN, { who: k, title: '守住蓮太', sub: '', barLabel: '蓮太', hitDmg: 5, wave: { foes: ['kumohei', 'kogumo'], n, elite: el }, dist: 300, lines: { start: '師父加油！', hit: '哇啊！', near: '蜘蛛靠近蓮太了' }, failTitle: '蓮太受傷了' });
            S.guard(g(5), () => { S.bub(k, '師父，你的手在抖！'); S.later(70, () => say2(o, '我、我知道！')); S.guard(g(7, 1), () => { go9(o, P[0] - 74, P[1] + 6, () => { o.home = [P[0] - 74, P[1] + 6]; o.hf = 1; S.face(k, -1); S.cam(P[0] - 40, P[1] - 50);
              S.say(G.LN('dj_e7.3'), () =>
                S.ask(G.LN('dj_e7.4'), [['你自己決定', G.LN('dj_e7.5'), 1], ['你剛進來都在做什麼', G.LN('dj_e7.6'), 2]], () =>
                  S.say(G.LN('dj_e7.7'), () => { S.cam(); S.end(); }))); }); }); }); }); }); })],
      after: G.LN('dj_e7.8') },
    { id: 'dj_e8', by: 'katada', r: 5, c: 10, pre: 1, gone: ['onizuka', 'chizuru', 'shinpachi'], need: () => ['dj_e6', 'dj_e7', 'dj_e5', 'dj_d6', 'dj_d4', 'dj_d5'].every(Q.isDone), title: '道場・蒼真不在的時候', desc: '鬼塚、千鶴、新八天還沒亮就出門了，只留下一張紙條。',
      lines: G.LN('dj_e8.1'),
      steps: [scn('W_R10_01', '到泊岸漁港，找他們三個', S => { pre9('isoonna', 'aokappa', 'umibozu'); const C9 = [900, 640], A = [['onizuka', C9[0] + 70, C9[1] + 10, { home: [C9[0] + 70, C9[1] + 10], hf: 1, dmg: 0.9, leash: 420 }], ['chizuru', C9[0] - 10, C9[1] - 50, { home: [C9[0] - 10, C9[1] - 50], hf: 1, dmg: 0.9, leash: 420 }], ['shinpachi', C9[0] - 30, C9[1] + 60, { home: [C9[0] - 30, C9[1] + 60], hf: 1, dmg: 0.8, leash: 380 }]], T = troop(S, A), [o, c, s] = T, fh = S.who('n_koroku', '漁夫', C9[0] - 150, C9[1] - 40, { pid: 'res_fisher_jp', face: 1 });
          S.noTide(); const back = alone(S); let L = [], ph = 0; const mob = (Q9, cb) => S.mob(Q9, E => { L = live9(L).concat(E); E.forEach((e, i) => { e._flee = onto(T[i % 3]); }); cb && cb(); });
          /* 三個人（和漁夫）跑到主角面前站開 */
          const line9 = (f9, cb) => DJ.lineUp([[o, 1.5, 0.05], [c, 2.2, -0.3], [s, 1.0, 0.5]].concat(f9 && fh.n ? [[fh.n, 3.0, 0.1]] : []), H.x < SC.def.w * 0.55 ? 1 : -1, cb);
          const big = () => { ph = 2; for (const e of L) e._flee = null; for (const a of T) { a.leash = 0; a.home = null; } S.fight('海裡的大傢伙', [{ t: ['aokappa', 'isoonna'], n: 5, elite: '漁港的海坊主', eliteT: 'umibozu', eliteSub: '從海底上來了', eliteK: 4 }], () => S.later(40, () => line9(1, () => {
            S.say(G.LN('dj_e8.2'), () => S.end()); }))); };
          const rise = () => { S.cam(1240, 560); SC.shake = 8; for (let i = 0; i < 6; i++) S.later(i * 8, () => S.fx('b_kappa', 'kappataisho_tide_wave', { x: 1160 + i * 40, y: 470, size: HH() * 1.3, by: 'w', anc: 'b', tpf: 5, a: 0.9 })); S.later(50, () => S.say(G.LN('dj_e8.3'), () => { S.cam(); big(); })); };
          pre9('b_kappa'); S.fade(() => { H.x = 520; H.y = 706; H.face = 1; }, () => { mob([[260, 600, 'aokappa'], [300, 690, 'aokappa'], [330, 640, 'isoonna'], [220, 740, 'aokappa']].map(([a, y, t9]) => ({ t: t9, at: [C9[0] + a, y], hp: 0.4 })), () => { ph = 1; }); S.cam(780, 640); S.say(G.LN('dj_e8.4'), () => S.ask(G.LN('dj_e8.5'), [['過去幫忙', [], 1], ['再看一下', [], 2]], v => { S.cam();
            const met = v1 => { ph = 2; back(); const near9 = () => line9(0, () => S.say(v1 ? G.LN('dj_e8.6') : G.LN('dj_e8.7'), rise)); if (v1) return near9();
              for (const a of T) go9(a, a.home[0], a.home[1], null, 3); S.cam((H.x + C9[0]) / 2, 650); S.say(G.LN('dj_e8.8'), () => { S.cam(); near9(); }); };
            /* 選「再看一下」：三個人自己打完；選「過去幫忙」或自己走過去：打完才說話 */
            if (v === 2) { G.UI.banner('看著他們', ''); for (const a of T) a.pct = 0.2; } let in9 = 0; const f = S.every(() => { if (G.DLG.active() || !ph) return; const E = live9(L); if (!in9 && Math.hypot(H.x - C9[0], (H.y - C9[1]) * 1.4) < HH() * 2.6) { in9 = 1; back(); for (const e of E) e._flee = null; } if (E.length) return; S.off(f); S.later(40, () => met(in9)); }); })); }); })],
      after: G.LN('dj_e8.9') }]; }
  /* 四個人比賽：誰打倒的算誰的（夥伴打倒的算蒼真這邊） */
  function NEWR() { return { dj_e6: { on(r) { r.C = r.C || {}; r.seen = r.seen || new Set(); }, tick(r, d) { for (const e of G.E) if (e.qid === d.id && (e.st === 'dead' || e.hp <= 0) && !r.seen.has(e)) { r.seen.add(e); const k = e._kb || 'soma'; r.C[k] = (r.C[k] || 0) + 1; } const c = r.C; rNote = '蒼真 ' + (c.soma || 0) + '　鬼塚 ' + (c.onizuka || 0) + '　千鶴 ' + (c.chizuru || 0) + '　新八 ' + (c.shinpachi || 0); } } }; }
  const QS = [
    { id: 'dj_d1', by: 'shinpachi', r: 0, c: 1, buddy: 'shinpachi', title: '道場・回舟灘的小鬼', desc: '新八想去趕走回舟灘偷漁網的小鬼，可是一個人有點怕。',
      lines: G.LN('dj_d1.1'),
      steps: [ARR('W_R01_06', G.LN('dj_d1.2')),
        K('W_R01_06', 7, ['kioni', 'midorioni'], { text: '和新八趕走小鬼' }),
        K('W_R01_06', 9, ['kioni', 'midorioni'], { text: '和新八趕走小鬼', elite: '大鬼丸', eliteSub: '偷網的小鬼頭', eliteT: 'akaoni', eliteR: 1.3 }),
        END('W_R01_06', G.LN('dj_d1.3'))],
      bark: [['來、來了！', '好大一隻！'], '蒼真哥好厲害……不對，我也有打到！'],
      after: G.LN('dj_d1.4') },
    { id: 'dj_d2', by: 'chizuru', r: 0, c: 1, buddy: 'chizuru', title: '道場・古道的山賊', desc: '杉影古道有山賊攔路搶貨。師範叫千鶴去處理，也要你跟。',
      lines: G.LN('dj_d2.1'),
      steps: [ARR('W_R01_03', G.LN('dj_d2.2')),
        K('W_R01_03', 7, ['nobushi', 'bushi'], { text: '打退山賊' }),
        K('W_R01_03', 9, ['nobushi', 'yaribushi'], { text: '打退山賊', elite: '大斧的權三', eliteSub: '古道的山賊頭', eliteT: 'bandit_axe', eliteR: 1.25 }),
        END('W_R01_03', () => [...(rs('dj_d2') ? G.LN('dj_d2.4') : G.LN('dj_d2.5')), ...G.LN('dj_d2.3')])],
      bark: [['左邊我的。', '斧頭很慢。看清楚就好。'], '……結束了。'],
      after: G.LN('dj_d2.6') },
    { id: 'dj_d3', by: 'onizuka', r: 2, c: 4, buddy: 'onizuka', title: '道場・雷原試刀', desc: '鬼塚想找真正的妖怪試他的長木刀。',
      lines: G.LN('dj_d3.1'),
      steps: [ARR('W_R04_04', G.LN('dj_d3.2')),
        K('W_R04_04', 7, ['enemy_raiju'], { text: '和鬼塚打退雷獸群' }),
        K('W_R04_04', 9, ['enemy_raiju'], { text: '和鬼塚打退雷獸群', elite: '雷尾大獸', eliteSub: '雷原的群首', eliteT: 'muraiju', eliteR: 1.3 }),
        END('W_R04_04', G.LN('dj_d3.3'))],
      bark: [['看我的長木刀——！', '哇，那隻毛都在發光！'], '打、打贏了！……手好麻。'],
      after: G.LN('dj_d3.4') },
    { id: 'dj_d4', by: 'shinpachi', r: 1, c: 1, buddy: 'shinpachi', title: '道場・新八的第一把真刀', desc: '新八想打一把真刀，要去神社後山的谷裡挖山鐵砂。',
      lines: G.LN('dj_d4.1'),
      steps: [ARR('hub_mountain', G.LN('dj_d4.2'), ore),
        K('hub_mountain', 7, ['gaki', 'kodama'], { text: '和新八打退餓鬼' }),
        K('hub_mountain', 8, ['gaki', 'kurooni'], { text: '和新八打退餓鬼' }),
        K('hub_mountain', 7, ['gaki', 'kodama'], { text: '和新八打退餓鬼', elite: '谷底的大餓鬼', eliteSub: '守砂的餓鬼', eliteT: 'gaki', eliteR: 1.5 }),
        END('hub_mountain', () => G.LN('dj_d4.3').concat(rs('dj_d4') ? [] : G.LN('dj_d4.4')))],
      bark: [['我、我站前面！', '還有！谷底還有！', '好、好可怕……可是我不退！'], '我……我守住了！'],
      after: G.LN('dj_d4.5') },
    { id: 'dj_d5', by: 'chizuru', r: 2, c: 3, buddy: 'chizuru', title: '道場・狐路修行', desc: '千鶴想出去修行幾天，堅田說一個人不行。',
      lines: G.LN('dj_d5.1'),
      steps: [ARR('W_R03_01', G.LN('dj_d5.2')),
        K('W_R03_01', 7, ['kitsunebi', 'yokyubi'], { text: '修行：第一波' }), K('W_R03_01', 8, ['yokyubi', 'kitsunebi_ao'], { text: '修行：第二波' }),
        K('W_R03_01', 8, ['yokyubi', 'kitsunebi'], { text: '修行：第三波', elite: '迷路的妖狐', eliteSub: '狐路的主人', eliteT: 'yokyubi', eliteR: 1.45 }),
        END('W_R03_01', G.LN('dj_d5.3'))],
      bark: [['一。', '二。……還很穩。', '三。這隻是頭。'], '……呼吸還在。'],
      after: G.LN('dj_d5.4') },
    { id: 'dj_d6', by: 'onizuka', r: 3, c: 5, buddy: 'onizuka', title: '道場・橋頭的踢館浪人', desc: '一群浪人在河岸町橋頭說玄武館的人都是膽小鬼。',
      lines: G.LN('dj_d6.1'),
      steps: [ARR('T_kawagishi', G.LN('dj_d6.2')),
        K('T_kawagishi', 7, ['nobushi', 'bushi'], { text: '把踢館浪人請走', at: 'center' }),
        K('T_kawagishi', 9, ['bushi', 'yaribushi'], { text: '把踢館浪人請走', at: 'center', elite: '踢館的黑田', eliteSub: '橋頭的浪人頭', eliteT: 'bandit_leader', eliteR: 1.2 }),
        END('T_kawagishi', G.LN('dj_d6.3'))],
      bark: [['這是你們自己說的！', '就是你！'], '哼！玄武館才不是膽小鬼！'],
      after: G.LN('dj_d6.4') },
    { id: 'dj_d7', by: 'katada', r: 3, c: 5, buddy: 'katada', title: '道場・送藥到炭里', desc: '藥舖要送一批藥到炭里，路上有鬼族的散兵。',
      lines: G.LN('dj_d7.1'),
      steps: [ARR('W_R05_07', G.LN('dj_d7.2')),
        /* r3.796.0：三波改成三段護送——學徒和挑藥箱的照路走，每段路上遇一次遊兵（356 convoy；步驟數不變，舊存檔不受影響） */
        LEG('W_R05_07', ['west_arrival', [600, 645]], { at: 0.4, foes: ['kurooni', 'shirooni'], n: 5, title: '鬼族遊兵', sub: '別讓牠們碰到藥箱' }, '護送：打退鬼族遊兵・第一波', 1),
        LEG('W_R05_07', [[600, 645], [1000, 641]], { at: 0.35, foes: ['kurooni', 'kanakuma'], n: 5, side: 'front', title: '前面又來了', sub: '堅田守左，你守右' }, '護送：打退鬼族遊兵・第二波', 1),
        LEG('W_R05_07', [[1000, 641], 'east_arrival'], { at: 0.3, foes: ['kurooni', 'shirooni'], n: 5, elite: 1, title: '燒炭的鬼頭', sub: '鬼族的遊兵頭' }, '護送：打退鬼族遊兵・第三波', 0),
        END('W_R05_07', G.LN('dj_d7.3'))],
      bark: [['守住，別追。', '右邊！', '這隻我來壓，你砍。'], '……好。'],
      after: G.LN('dj_d7.4') },
    { id: 'dj_m1', by: 'gensai', r: 4, c: 7, title: '師範・古都夜街', desc: '古都夜街有人在找玄武館的人麻煩。',
      lines: G.LN('dj_m1.1'),
      steps: [ARR('Q_kyoto_night', G.LN('dj_m1.2'), tail),
        K('Q_kyoto_night', 7, ['ashigun', 'bushi'], { text: '清掉鐵藏的手下' }), K('Q_kyoto_night', 8, ['ashigun', 'yaribushi'], { text: '清掉鐵藏的手下' }),
        K('Q_kyoto_night', 7, ['ashigun', 'bushi'], { text: '清掉鐵藏的手下', elite: '小頭目源太', eliteSub: '鐵藏的手下', eliteT: 'fuka_ashigaru', eliteR: 1.2 }),
        END('Q_kyoto_night', G.LN('dj_m1.3'))],
      bark: [['', '', ''], ''], bossLine: '鐵藏大人……會親自來的……',
      after: G.LN('dj_m1.4') },
    { id: 'dj_m2', by: 'gensai', r: 4, c: 7, buddy: 'gensai', title: '師範・老朋友的墓', desc: '陪師範走一趟街道，去看一個老朋友。',
      lines: G.LN('dj_m2.1'),
      steps: [ARR('Q_road_fuji', G.LN('dj_m2.2'), grave),
        K('Q_road_fuji', 7, ['yomigun'], { text: '和師範擋下黃泉兵' }), K('Q_road_fuji', 8, ['yomigun'], { text: '和師範擋下黃泉兵' }),
        K('Q_road_fuji', 7, ['yomigun'], { text: '和師範擋下黃泉兵', elite: '黃泉的墓守', eliteSub: '被引來的墓守', eliteT: 'yomigun', eliteR: 1.5 }),
        { t: 'goto', map: 'Q_road_fuji', lines: () => G.LN('dj_m2.3').concat(rs('dj_m2') ? [] : G.LN('dj_m2.4')), play: graveEnd }],
      bark: [['站到我旁邊。', '……有人在引這些東西過來。', '動墓的人，不可原諒。'], '……睡吧。'],
      after: G.LN('dj_m2.5') },
    { id: 'dj_m3', by: 'gensai', r: 5, c: 10, title: '師範・鐵藏的戰帖', desc: '鐵藏約師範在雪見舊神社見面。師範不去，派你去。',
      lines: G.LN('dj_m3.1'),
      steps: [ARR('T_yukimi', G.LN('dj_m3.2')),
        K('T_yukimi', 7, ['ashigun', 'yaribushi'], { text: '擊退鐵藏的手下' }), K('T_yukimi', 8, ['ashigun', 'bushi'], { text: '擊退鐵藏的手下' }),
        { t: 'fn', map: 'T_yukimi', text: '對付鐵藏', run: (q, done) => tetsu(done) },
        END('T_yukimi', G.LN('dj_m3.3'))],
      bark: [['', ''], ''],
      after: G.LN('dj_m3.4') }]
    .concat(NEWQ());
  const BY = {}; for (const d of QS) BY[d.id] = d;

  const rk = () => st().r, chNow = () => (G.HUB && G.HUB.cur ? G.HUB.cur() : 1), crewOf = d => d.crew || (d.buddy ? [d.buddy] : []);
  for (const d of QS) Q.add({ id: d.id, title: d.title, desc: d.desc, need: () => st().on && rk() >= d.r && chNow() >= d.c && (!d.need || d.need()),
    giver: { map: DM, name: N[d.by], u: 'n_dj_' + d.by, need: () => false, lines: d.lines },   /* need:false＝任務系統不另生委託人，由道場對話選單接 */
    steps: d.steps, reward: { gold: 1, exp: 1, mat: { jade: d.id[3] === 'm' ? 3 : 2 } } });

  /* ---------- 道場對話選單（333 呼叫） ---------- */
  const avail = by => QS.filter(d => d.by === by && Q.avail(Q.by[d.id]));
  DJ.qOpts = function (k) { return avail(k).map(d => ({ label: '委託：' + d.title.replace(/^(道場|師範)・/, ''),
    then: [act(() => G.STORY.later(1, () => G.DLG.start(d.lines.concat([{ choice: [{ label: '接下', then: [act(() => { Q.start(d.id); G.UI.toast('接下任務：' + d.title); try { Q.build(); } catch (x) {} if (DJ.uncast) crewOf(d).concat(d.gone || []).forEach(DJ.uncast); })] }, { label: '晚點再說', then: [] }] }]))))] })); };
  DJ.qMark = k => avail(k).length > 0;

  /* r3.752.0：同行弟子任務進行中不在道場；後日談（完成後第一次跟委託人說話播一次） */
  DJ.away = k => QS.some(d => (crewOf(d).includes(k) || (d.gone || []).includes(k)) && (Q.active(d.id) || (d.pre && Q.avail(Q.by[d.id]))));   /* pre＝還沒接就已經出門了（三個人自己跑去漁港） */
  DJ.after = k => { const x9 = G.KENGO && G.KENGO.after1 && G.KENGO.after1(k); if (x9) return x9; const qs = G.SAVE.data.qs || {}; for (const d of QS) { const o = qs[d.id]; if (d.by === k && d.after && o && o.done && !o.af) { o.af = 1; G.SAVE.markDirty(); return d.after.slice(); } } return null; };

  /* ---------- 升段條件 ---------- */
  const REQ = [null, { q: ['dj_d1', 'dj_d2', 'dj_e1'] }, { q: ['dj_d4', 'dj_e2', 'dj_e3'] }, { q: ['dj_d5', 'dj_d3', 'dj_e4'] }, { q: ['dj_d7', 'dj_d6', 'dj_e5'] }, { q: ['dj_m1', 'dj_m2', 'dj_e6', 'dj_e7'] }, { q: ['dj_e8', 'dj_m3'], ch: 11 }];
  /* 堅田說的話：有人在找你 → 去聽他說；答應了還沒做完 → 先做完；故事還沒走到 → 等一等 */
  DJ.req = function (r) { const R = REQ[r + 1]; if (!R) return [false, '']; const L = R.q.filter(id => !Q.isDone(id)), any = f => (L.length ? (QS.find(d => f(d.id)) || {}).id : null), on = L.find(id => Q.active(id)), nx = on ? null : L.find(id => Q.avail(Q.by[id])) || any(id => Q.avail(Q.by[id])), nm = id => (BY[id].by === 'gensai' ? '師範' : N[BY[id].by]);
    if (on) { const b = BY[on].by; return [false, b === 'katada' ? '我交代你的事，還沒做完。做完再來。' : '你答應' + nm(on) + '的事，還沒做完。做完再來找我。']; }
    if (nx) { const b = BY[nx].by; return [false, b === 'katada' ? '還不行。我這裡有件事要你去辦，先聽我說。' : b === 'gensai' ? '還不行。師範有話要跟你說，你先過去。' : '還不行。' + nm(nx) + '找你好幾次了，先去聽聽' + (b === 'chizuru' ? '她' : '他') + '要說什麼。']; }
    if (L.length) return [false, '現在沒有事要交代你。路還長，走一段再回來。'];
    if (R.ch) { const done = G.HUB && G.HUB.done ? G.HUB.done(R.ch) : chNow() > R.ch; if (!done) return [false, '你的刀夠了。可是外頭還這麼亂，師範不會點頭。']; }
    return [true, '']; };

  /* ---------- 同行者（討伐步驟中跟著打） ---------- */
  const RAT = { gensai: 0.975, katada: 1, chizuru: 0.9375, shinpachi: 0.8125, onizuka: 1.1 };
  let bud = null, kid = null, crew = [], CW = null;   /* CW＝別的檔案借用的隊伍（第 1 章初次見面，333） */
  const curDef = () => { for (const d of QS) if (Q.active(d.id)) { const s = Q.cur(d.id); if (s && s.map === SC.id) return [d, s]; } return null; };
  function mk(k, x, y, still, p) { const o = { ally: 1, djB: 1, name: N[k] === '玄齋' ? '嶽山玄齋' : N[k], hk: RAT[k] * (G.HVK || 1), nat: 1, x, y, face: 1, st: 'idle', t0: G.t, alpha: 0, cd: 60, still, k, sid: SC.id }; Object.assign(o, p || {});
    Promise.resolve(G.ANIM.load('n_dj_' + k)).then(u => { if (!u || !u.act || !u.act.idle) return; o.u = u; const L = u.act.idle.f.map(f => f[5]).sort((p, q) => p - q); o.vh = u.refH || L[L.length >> 1] || 200;   /* r3.732.0：跟道場內 NPC／切磋同一身高基準 */
      o.clip = still ? (u.act.guard || u.act.idle) : u.act.idle; }, () => 0); G.NPC.push(o); return o; }
  const alive = e => e && !e.ally && e.st !== 'dead' && e.hp > 0 && G.E.includes(e);
  /* 好幾個人一起打：盡量不追同一隻；o.leash＝不離開 o.home 太遠（守著身後的人） */
  function near(o) { let b = null, bd = 1e9; const T = crew.concat(CW ? CW.L : []); for (const e of G.E) { if (!alive(e) || e._dj || e.delay > 0) continue; if (o.leash && Math.hypot(e.x - o.home[0], (e.y - o.home[1]) * 1.4) > o.leash) continue; const d = Math.hypot(e.x - o.x, (e.y - o.y) * 1.4) + (T.some(q => q !== o && q.tg0 === e) ? HH() * 2.4 : 0); if (d < bd) { bd = d; b = e; } } return (o.tg0 = b); }
  function budStep(o) { if (!G.NPC.includes(o)) G.NPC.push(o); o.alpha = Math.min(1, o.alpha + 0.06); const u = o.u; if (!u) return; if (o.still) { o.face = H.x > o.x ? 1 : -1; return; }
    if (o.to) { const [x, y, cb, v] = o.to, dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy), s = Math.min(d, v * SC.depth(o.y)); o.st = 'idle'; if (d < 3) { o.to = null; o.clip = u.act.idle; o.t0 = G.t; if (o.hf) o.face = o.hf; cb && cb(); return; } if (!G.goStep(o, x, y, s)) { o.x += dx / d * s; o.y += dy / d * s; } if (Math.abs(dx) > 2) o.face = dx > 0 ? 1 : -1; if (o.clip !== u.act.walk) { o.clip = u.act.walk; o.t0 = G.t; } return; }   /* 走過去（go9） */
    if (o.pose) { if (o.clip9 !== o.pose) { o.clip9 = o.pose; o.clip = u.act[o.pose] || u.act.idle; o.t0 = G.t; o.st = o.once ? 'atk' : 'idle'; } return; }   /* 固定動作（pose） */
    if (o.st === 'atk') { const ms = (G.t - o.t0) * 16.7, dur = G.ANIM.dur(o.clip) || 700;
      if (!o.hit && ms >= dur * 0.45) { o.hit = 1; const e = o.tg; if (alive(e) && Math.hypot(e.x - o.x, (e.y - o.y) * 1.4) < HH() * 2.2) { if (o.pct && !e.boss) e.hp = Math.max(1, e.hp - e.hpMax * o.pct * (e.elite ? 0.3 : 1));   /* pct＝每一下至少扣這個比例：不管等級，他們都真的打得倒妖怪 */ G.damageOni(e, o.dmg || (o.k === 'gensai' ? 1.1 : 0.6), false); if (!alive(e)) { e._kb = o.k; o.n = (o.n || 0) + 1; } if (G.VX && G.VX.impact) G.VX.impact({ x: e.x, y: e.y, z: 0.6 }); } }
      if (ms >= dur) { o.st = 'idle'; o.clip = u.act.idle; o.t0 = G.t; o.cd = 40 + Math.random() * 40; } return; }
    o.cd--; const e = near(o); let tx, ty, reach = false;
    if (e) { [tx, ty] = G.STAND.SPOT(o, e, HH() * 1.1);   /* 一起打同一隻：分站左右前後（69_stand），原本三個人算出來是同一點 */ G.STAND.turn(o, e.x - o.x); reach = Math.hypot(e.x - o.x, (e.y - o.y) * 1.4) < HH() * 1.5; }
    else if (o.home) { tx = o.home[0]; ty = o.home[1]; } else [tx, ty] = G.STAND.TAIL(o);
    const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
    if (reach && o.cd <= 0) { o.st = 'atk'; o.hit = 0; o.tg = e; G.STAND.turn(o, e.x - o.x, 1); const A = ['atk1', 'atk2', 'atk3'].filter(a => u.act[a]); o.clip = u.act[A[Math.floor(Math.random() * A.length)]]; o.t0 = G.t; return; }
    if (e ? d > 8 : G.AMB.gait(o, d, 6, 40)) { const s = Math.min(d, e ? 3 : 2.8); if (d > 0.5) G.goStep(o, tx, ty, s, 1); if (!e) { if (o.home) G.STAND.turn(o, dx); else G.STAND.head(o, dx, d); }
      if (o.clip !== u.act.walk) { o.clip = u.act.walk || u.act.idle; o.t0 = G.t; } }
    else { if (!e) { if (o.hf) o.face = o.hf; else if (!o.home && Math.abs(H.x - o.x) > 6) G.STAND.turn(o, H.x - o.x); } if (o.clip !== u.act.idle) { o.clip = u.act.idle; o.t0 = G.t; } } }
  function drop(o) { if (o) G.NPC = G.NPC.filter(n => n !== o); return null; }
  /* 借隊伍：DJ.crewOn([[誰, x, y, 其他設定]…]) → { L, off() }；說話時人站在原地，off() 收掉 */
  DJ.crewOn = L => { if (CW) CW.L.forEach(drop); const c = CW = { sid: SC.id, L: L.map(([k, x, y, p]) => mk(k, x, y, 0, p)) }; c.off = () => { c.L.forEach(drop); if (CW === c) CW = null; }; return c; };
  DJ.say2 = (o, t9) => say2(o, t9); DJ.onto = onto; DJ.cnt = cnt; DJ.go9 = go9; DJ.pose = pose;
  /* 說話前站好：L＝[[人, 往前幾個人高, 上下幾個人高]…]，以主角面前為準，各站各的位子；全部走到（最多 3 秒）才叫 cb。人可以是隊伍的演員，也可以是 AMB 的人 */
  DJ.lineUp = (L, dir, cb) => { const k = HH() * SC.depth(H.y), W9 = SC.def.w; let n = 0; const d9 = (dir > 0 ? H.x + k * 3.6 > W9 - 90 : H.x - k * 3.6 < 90) ? -dir : dir, T0 = G.t; H.face = d9;
    for (const [o, a, b] of L) { const f9 = a < 0 ? d9 : -d9, oth = G.AMB.list.filter(m => m !== o && m.x > -900 && !L.some(q9 => q9[0] === m)); let q = null; for (const c of [0, 0.7, 1.4, -0.6]) { const x = H.x + d9 * (a + Math.sign(a) * c) * k, y = H.y + b * k, s9 = (SC.snap && SC.snap(x, y, 'walk', 140)) || [x, H.y]; if (!q) q = s9; if (!oth.some(m => Math.abs(m.x - s9[0]) < k * 0.6 && Math.abs(m.y - s9[1]) < k * 0.6)) { q = s9; break; } }   /* 位子上已經有人就再往外一點 */ if (o.djB) { o.leash = 0; o.home = q; o.hf = f9; go9(o, q[0], q[1], () => { o.face = f9; n++; }, 3.6); } else { o.hold = false; o.st = 'walk'; o.tx = q[0]; o.ty = q[1]; const s0 = o.spd; o.spd = 2.4; o.onArrive = m => { m.hold = true; m.px = m.x; m.py = m.y; m.spd = s0; m.face = f9; n++; }; } }
    const w = () => { if (n >= L.length || G.t - T0 > 180) { for (const [o] of L) if (o.djB && o.to) { o.x = o.to[0]; o.y = o.to[1]; o.to = null; o.face = o.hf; } return settle(null, cb); } G.STORY.later(6, w); }; w(); };
  (function hk() { if (!G.STORY || !G.STORY.step) return G.WAIT(hk, 80); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0();
    const c = curDef(), d = c && c[0], s = c && c[1], fight = s && (s.t === 'kill' || s.t === 'fn' || s.t === 'goto');
    const want = (fight && d.buddy) || (DJ.bdBuddy && DJ.bdBuddy()) || null, wk = fight && d.kid;   /* 335 稽古掛札的同行討伐也用這裡 */
    { const w = (fight && d.crew) || [], C = d && d.id + ':' + SC.id; if (crew.length && (!w.length || crew.key !== C)) { crew.forEach(drop); crew = []; } if (w.length && !crew.length) { crew = w.map((k, i) => mk(k, H.x - (H.face || 1) * HH() * (1.1 + i * 0.6), H.y + [12, -18, 32][i], 0, { dmg: d.cdmg || 0.85, pct: d.cpct || 0 })); crew.key = C; } }
    if (CW && CW.sid !== SC.id) CW = null;
    if (bud && (!want || bud.k !== want || bud.sid !== SC.id)) bud = drop(bud);
    if (kid && (!wk || kid.sid !== SC.id)) kid = drop(kid);
    if (want && !bud) bud = mk(want, H.x - (H.face || 1) * HH() * 1.2, H.y + 12);
    if (wk && !kid) { const p = SC.def.nodes && SC.def.nodes.center || [H.x + 200, H.y]; kid = mk('shinpachi', p[0], p[1] + 20, 1); }
    if (G.mode !== 'play' || G.DLG.active()) return; if (bud) budStep(bud); if (kid) budStep(kid); for (const o of crew) if (!o.hide) budStep(o); if (CW) for (const o of CW.L) budStep(o); barkStep(d, s); ruleStep(d, s); mig(); }; })();
  /* ---------- 每件任務的規則（討伐步驟進行中每格跑） ---------- */
  const up = e => e && e.st !== 'dead' && e.hp > 0 && !(e.delay > 0), mine = d => G.E.filter(e => e.qid === d.id && up(e)), K9 = G.FN.hhAt, OBJ = G.FN.objImg;
  const say9 = (L, cb) => { if (!G.DLG.active()) G.DLG.start(L, cb); }, qfx = (u, c, o) => { if (G.QSTAGE) G.QSTAGE.play(u, c, o); }, warn1 = (r, i, L) => { r.said = r.said || {}; if (r.said[i]) return 0; r.said[i] = 1; say9(L); return 1; };
  let RP = [], rNote = null;   /* 擺出來的東西、畫面上的一行提示 */
  const rProp = (src, x, y, o) => { if (o && o.wk) o = Object.assign({}, o, { wk: G.STAND.fitW(src, o.wk) }); const k = 'zs_' + src.replace(/\W/g, '_'); G.ASSET.img(k, src).catch(() => {}); const n = Object.assign({ qsimg: k, x, y, base: 1, face: 1, name: '', deco: 1, hold: true, keep: 1, _evc: 1, _qsKeep: 1 }, o || {}); G.NPC.push(n); RP.push(n); return n; };
  const RULE = {
    /* 保住漁網；大鬼丸的最後一下留給新八 */
    dj_d1: { on(r) { r.net = rProp(OBJ('net_tangle'), 640, 560, { wk: 1.2 }); r.hp = 100; }, tick(r, d, s) { const [x, y] = [r.net.x, r.net.y]; let n = 0; for (const e of mine(d)) { if (Math.hypot(e.x - x, (e.y - y) * 1.4) < K9(y) * 1.1) n++; else if (!e._net && (G.t + (e.x | 0)) % 240 === 0 && Math.hypot(e.x - H.x, e.y - H.y) > 160) e._net = 200; if (e._net > 0) { e._net--; const dx = x - e.x, dy = y - e.y, D = Math.hypot(dx, dy); if (D > 30 && (e.st === 'walk' || e.st === 'idle')) { const nx = e.x + dx / D * 1.3, ny = e.y + dy / D * 1.0; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } } } }
        if (n) { r.hp = Math.max(0, r.hp - n * 0.12); r.net.jit = Math.sin(G.t) * 2; warn1(r, 0, G.LN('334_dojo_quest.4')); if (r.hp <= 0) { r.hp = 60; r.bad++; G.UI.toast('網被扯破了一角，漁夫趕緊補上'); } } else r.net.jit = 0; rNote = '漁網　' + Math.ceil(r.hp) + '%';
        const b = s.elite && mine(d).find(e => e.elite === s.elite); if (!b || r.fin) return; b.spare = 1; if (b.hp > b.hpMax * 0.12) return; r.fin = 1; b.stun = 9999; b._net = 0; for (const e of mine(d)) if (e !== b) { e.hp = 0; e.st = 'dead'; e.t = 0; try { G.RPG.onKill(e); } catch (x9) {} }
        say9(G.LN('334_dojo_quest.5'), () => { const o = bud, hit = () => { b.spare = 0; b.stun = 0; b.hp = 1; G.damageOni(b, 50, true); if (up(b)) { b.hp = 0; b.st = 'dead'; b.t = 0; try { G.RPG.onKill(b); } catch (x9) {} } }; if (!o || !o.u) return hit(); let t = 0; const st9 = () => { if (!up(b)) return; if (++t > 160 || Math.hypot(o.x - b.x, o.y - b.y) < HH() * 1.2) { o.face = b.x > o.x ? 1 : -1; o.st = 'atk'; o.hit = 1; o.clip = o.u.act.atk3 || o.u.act.atk1; o.t0 = G.t; return G.STORY.later(14, hit); } const dx = b.x - o.x, dy = b.y - o.y, D = Math.hypot(dx, dy) || 1; G.goStep(o, b.x, b.y, 3, 1); G.STORY.later(1, st9); }; G.STORY.later(2, st9); }); } },
    /* 千鶴守左邊，你守右邊 */
    dj_d2: { on(r) { r.x = 836; rProp(OBJ('survey_stake'), 836, 560, { wk: 0.36 }); rProp(OBJ('survey_stake'), 836, 780, { wk: 0.36 }); if (H.x < 900) H.x = 980; }, tick(r) { rNote = '你守右邊'; if (bud && bud.x > 800) bud.x = Math.max(700, bud.x - 4); if (r.cd > 0) { r.cd--; return; } if (H.x < r.x - 40) { r.t = (r.t || 0) + 1; if (r.t < 40) return; r.t = 0; r.cd = 240; r.bad++; if (r.bad === 1) say9(G.LN('334_dojo_quest.6')); else if (r.bad === 2) say9(G.LN('334_dojo_quest.7')); else say2(bud, '……左邊。'); } else r.t = 0; } },
    /* 站在水窪裡打雷獸，整灘水一起麻 */
    dj_d3: { on(r) { r.W = [[560, 650], [1040, 690]]; r.W.forEach(([x, y]) => rProp('a/p/objs/tide_puddle.webp', x, y + 30, { aw: 390, ah: 112, a: 0.9 })); r.cd = 0; }, tick(r, d) { rNote = '把雷獸引到水窪裡'; const inW = (o, w) => Math.abs(o.x - w[0]) < 160 && Math.abs(o.y - w[1]) < 42; if (r.cd > 0) { r.cd--; return; }
        for (const w of r.W) { const L = mine(d).filter(e => inW(e, w)), hb = bud && inW(bud, w), hh = inW(H, w); if (G.t % 40 === 0) qfx('b_kappa', 'kappataisho_tide_wave', { x: w[0] + (Math.random() - 0.5) * 220, y: w[1] + 10, size: K9(w[1]) * 0.9, by: 'w', anc: 'b', tpf: 6, a: 0.4 }); if (!L.length || !(hb || hh) || !L.some(e => e.flash > 0 || e.st === 'hurt')) continue; r.cd = 260; r.n = (r.n || 0) + 1;
          const zap = () => { for (let i = 0; i < 6; i++) G.STORY.later(i * 5, () => qfx('b_gd_eqfx', 'fx_thunder_hit', { x: w[0] + (Math.random() - 0.5) * 280, y: w[1] + (Math.random() - 0.5) * 50, size: K9(w[1]) * 1.4, by: 'w', tpf: 2, add: 1 })); SC.shake = 6; for (const e of L) { e.stun = Math.max(e.stun || 0, 150); G.damageOni(e, 3, true); } if (hb && bud) { bud.st = 'idle'; bud.cd = 150; bud.clip = bud.u && (bud.u.act.hurt || bud.u.act.idle) || bud.clip; } if (inW(H, w) && G.hurtHero) G.hurtHero(Math.round(H.hpMax * 0.06), H.x); };
          if (r.n === 1) say9([...G.LN('334_dojo_quest.8'), { do: zap }, ...G.LN('334_dojo_quest.9')]); else zap(); return; } } },
    /* 新八站前面，你護住他的背後 */
    dj_d4: { on(r) { if (RL.ore) rProp(ORE, RL.ore[0], RL.ore[1], { wk: 1.05 }); say9(G.LN('334_dojo_quest.10')); r.cd = 0; }, tick(r, d) { rNote = '護住新八的背後'; if (!bud || !bud.u) return; if (r.cd > 0) { r.cd--; return; } const k = K9(bud.y), b = mine(d).find(e => (e.x - bud.x) * (bud.face || 1) < -10 && Math.hypot(e.x - bud.x, (e.y - bud.y) * 1.4) < k * 1.3); if (!b) { r.t = 0; return; } r.t = (r.t || 0) + 1; if (r.t < 130) return; r.t = 0; r.cd = 300; r.bad++; qfx('x2_core', 'fx_hit_blunt', { x: bud.x, y: bud.y - k * 0.5, size: k * 0.8, by: 'h', tpf: 2 }); if (r.bad === 1) say9(G.LN('334_dojo_quest.11')); else say2(bud, '哇！'); } },
    /* 三群狐火，只有一群是真的 */
    dj_d5: { on(r) { r.set = 0; }, tick(r, d) { const L = mine(d); if (!r.set) { if (L.length < 4 || G.E.some(e => e.qid === d.id && e.delay > 0)) return; r.set = 1; r.real = Math.random() * 3 | 0; const C = [[-300, 10], [0, -70], [300, 10]]; L.forEach((e, i) => { e._g = e.elite ? r.real : i % 3; const c = C[e._g], p = SC.snap(H.x + c[0] + (i % 2) * 46, H.y + c[1] + (i % 4) * 14, 'walk', 260); if (p) { e.x = p[0]; e.y = p[1]; } e.hp0 = e.hp; });
          G.STORY.later(16, () => say9([say('dj_chizuru', '一、二、三……' + ['左邊', '後面', '右邊'][r.real] + '那群，沒有跟著我的呼吸動。那是真的。')])); return; }
        rNote = '只有一群是真的'; const br = Math.sin(G.t * 0.05); for (const e of L) { if (e._g === undefined) continue; if (e._g === r.real) continue; e.alpha = 0.72 + br * 0.24; e.atk = 1; if (e.hp < e.hp0) { qfx('fx_foeorb', 'fox', { x: e.x, y: e.y - 30, size: K9(e.y) * 1.2, tpf: 3, add: 1 }); e.hp = 0; e.st = 'dead'; e.t = 90; try { G.RPG.onKill(e); } catch (x9) {} r.bad++; if (G.hurtHero) G.hurtHero(Math.round(H.hpMax * 0.03), e.x); warn1(r, 0, G.LN('334_dojo_quest.12')); } }
        if (!L.some(e => e._g === r.real || e._g === undefined)) for (const e of L) { qfx('x2_core', 'fx_smoke', { x: e.x, y: e.y - 20, size: K9(e.y), by: 'w', tpf: 3, a: 0.7 }); e.hp = 0; e.st = 'dead'; e.t = 90; try { G.RPG.onKill(e); } catch (x9) {} } } },
    /* 別把人打下橋；最後跟黑田一對一 */
    dj_d6: { on(r, d, s) { r.cd = 0; }, tick(r, d, s) { const L = mine(d); rNote = s.elite && r.duel ? null : '別把人打下橋'; if (r.cd > 0) r.cd--; for (const e of L) { if (r.cd > 0 || !(e.st === 'hurt' || e.kb || e.flash > 0)) continue; const k = K9(e.y), dir = Math.sign(e.x - H.x) || 1; if (SC.walkable(e.x + dir * k * 0.55, e.y) && SC.walkable(e.x, e.y + k * 0.4) && SC.walkable(e.x, e.y - k * 0.4)) continue; r.cd = 260; r.bad++; e.kb = 0; e.stun = Math.max(e.stun || 0, 50); const p = SC.snap(e.x - dir * k * 1.1, e.y, 'walk', 120); if (p) { e.x = p[0]; e.y = p[1]; } if (bud) { bud.x = e.x - dir * 20; bud.y = e.y + 6; bud.face = dir; } if (r.bad === 1) say9(G.LN('334_dojo_quest.13')); else say2(bud, '喂！會掉下去！'); break; }
        const b = s.elite && L.find(e => e.elite === s.elite); if (b && !r.duel && L.length > 1) { r.duel = 1; G.STORY.later(20, () => say9(G.LN('334_dojo_quest.14'), () => { for (const e of mine(d)) if (e !== b) { qfx('x2_core', 'fx_smoke', { x: e.x, y: e.y - 20, size: K9(e.y), by: 'w', tpf: 3, a: 0.7 }); e.hp = 0; e.st = 'dead'; e.t = 90; try { G.RPG.onKill(e); } catch (x9) {} } if (bud) bud.cd = 9e4; })); } } },
    /* 守住墓碑 */
    dj_m2: { on(r) { r.g = rProp(OBJ('sword_grave'), 836, 470, { wk: 0.75 }); rProp(OBJ('sake_jar'), 884, 476, { wk: 0.3 }); r.cd = 0; say9(G.LN('334_dojo_quest.15')); }, tick(r, d) { rNote = '別讓牠們碰到墓碑'; const { x, y } = r.g; if (r.cd > 0) { r.cd--; r.g.jit = r.cd > 240 ? Math.sin(G.t) * 2 : 0; }
        for (const e of mine(d)) { if (!e._gv && (G.t + (e.x | 0)) % 260 === 0) e._gv = 220; if (e._gv > 0) { e._gv--; const dx = x - e.x, dy = y + 20 - e.y, D = Math.hypot(dx, dy); if (D > 24 && (e.st === 'walk' || e.st === 'idle')) { const nx = e.x + dx / D * 1.2, ny = e.y + dy / D; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } } }
          if (r.cd <= 0 && Math.hypot(e.x - x, (e.y - y) * 1.4) < K9(y) * 0.75) { r.cd = 280; r.bad++; e._gv = 0; if (r.bad === 1) say9(G.LN('334_dojo_quest.16')); } } } } };
  Object.assign(RULE, NEWR());
  let RN = null;
  function ruleStep(d, s) { const R9 = d && s && s.t === 'kill' && RULE[d.id], i = R9 ? d.steps.indexOf(s) : -1, key = R9 ? d.id + ':' + i + ':' + SC.id : ''; if (!R9) { if (RN && d && s && s.t === 'goto' && RN.key.startsWith(d.id + ':') && RN.key.endsWith(':' + SC.id)) { rNote = null; for (const n of RP) if (!G.NPC.includes(n)) G.NPC.push(n); return; } if (RN) ruleOff(); return; }   /* 打完講話的時候，擺出來的東西還在 */
    if (RN && RN.key !== key) ruleOff(); if (!RN) { const r = RL[d.id] = RL[d.id] && i > 1 ? RL[d.id] : { bad: 0 }; r.set = 0; r.duel = 0; r.fin = 0; r.cd = 0; RN = { key, r, R9 }; R9.on(r, d, s); }
    for (const n of RP) if (!G.NPC.includes(n)) G.NPC.push(n); try { R9.tick(RN.r, d, s); } catch (x) { console.warn('djrule', x); } }
  function ruleOff() { RN = null; rNote = null; G.NPC = G.NPC.filter(n => !RP.includes(n)); RP = []; }
  (function hkN() { if (!G.UI || !G.UI.draw || !G.SUMI) return G.WAIT(hkN, 90); const u0 = G.UI.draw; G.UI.draw = function () { const r = u0.apply(this, arguments); if (rNote && RN && G.mode === 'play' && !G.DLG.active() && !(G.QSTAGE && G.QSTAGE.Z && G.QSTAGE.Z.note)) try { G.SUMI.note(rNote); } catch (x) {} return r; }; })();
  /* r3.752.0：同行喊話（每波開打一句、頭目倒下一句） */
  const BK = { key: '', boss: null };
  function say2(o, t) { if (!o || !o.u || !t || !G.AMB || !G.AMB.bubs) return; const px = { get x() { return o.x; }, get y() { return o.y; }, r: o.hk, un: o.u }; G.AMB.bubs = G.AMB.bubs.filter(b => !b.n || b.n.un !== o.u); G.AMB.bubs.push({ n: px, text: t, t: 0, life: 110 + t.length * 7 }); }
  function barkStep(d, s) { if (!d || !s || (s.t !== 'kill' && !s.djLeg)) { BK.key = ''; BK.boss = null; return; } const i = d.steps.indexOf(s), key = d.id + ':' + i + ':' + SC.id;
    if (BK.key !== key) { BK.key = key; BK.boss = null; const w = d.steps.slice(0, i).filter(x => x.t === 'kill' || x.djLeg).length, L = (d.bark && d.bark[0]) || []; if (bud && L[w]) G.STORY.later(40, () => say2(bud, L[w])); if (crew.length && L[w]) L[w].forEach(([k, s9], j) => G.STORY.later(40 + j * 90, () => say2(crew.find(o => o.k === k), s9))); }
    if (!s.elite) return; const e = G.E.find(x => x.qid === d.id && x.elite === s.elite); if (e && e.hp > 0 && e.st !== 'dead') { BK.boss = e; return; }
    if (BK.boss && !BK.boss.on) { BK.boss.on = 1; if (bud && d.bark && d.bark[1]) say2(bud, d.bark[1]); if (d.bossLine) G.STORY.later(20, () => G.DLG.start([say(s.elite, d.bossLine)])); } }
  /* 舊存檔：任務改成五段後步驟編號變了——進行中的道場任務從頭開始（已完成的不動） */
  let migDone = false;
  function mig() { if (migDone) return; const sv = G.SAVE && G.SAVE.data; if (!sv) return; migDone = true; const f = sv.flags = sv.flags || {}; if (f.djq3) return; f.djq3 = 1;
    let n = 0; for (const d of QS) { const o = (sv.qs || {})[d.id]; if (o && !o.done) { o.s = 0; o.k = 0; delete o.got; n++; } } G.SAVE.markDirty(); if (n) try { Q.build(); } catch (x) {} }

  /* ---------- M3：鐵藏（打到三成撤退） ---------- */
  let TZ = null;
  function tetsu(done) { if (!B || !B.DEF || !B.DEF.fumu_tetsuzo) { done(); return; } if (B.enc && !B.enc.done) return;
    B.load('fumu_tetsuzo').then(() => { if (SC.id !== 'T_yukimi') return; const c = SC.def.nodes && SC.def.nodes.center || [H.x + 200, H.y];
      G.DLG.start(G.LN('334_dojo_quest.17'), () => {
        const enc = B.start('fumu_tetsuzo', { x: c[0] + 220, y: c[1], lv: (G.RPG.d().lv || 1) + 3, sub: '道摩的家臣', onWin: () => { TZ = null; done(); } }); if (!enc) { done(); return; }
        enc.v.summoned = 1; TZ = { enc, done }; }); }, () => done()); }
  (function hkR() { if (!G.NPCLIFE || !G.NPCLIFE.step) return G.WAIT(hkR, 80); const s0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { s0(); if (!TZ) return; const { enc, done } = TZ;
    if (SC.id !== 'T_yukimi' || enc.done) { TZ = null; return; } const u = enc.units[0]; if (!u || u.hp > u.hpMax * 0.3) return;
    TZ = null; enc.done = true; G.E = G.E.filter(e => !enc.units.includes(e)); B.enc = null; if (B.fx) B.fx.length = 0; if (G.VX && G.VX.smoke) G.VX.smoke({ x: u.x, y: u.y, z: 0.5 * HH(), n: 8 });
    G.UI.banner('鐵藏撤退了', ''); done(); }; })();

  /* ---------- 頭上「！」：道場裡有委託可接的人 ---------- */
  (function hkU() { if (!G.UI || !G.UI.draw) return G.WAIT(hkU, 80); const u0 = G.UI.draw; G.UI.draw = function () { const r = u0.apply(this, arguments);
    if (SC.id !== DM || G.mode !== 'play' || G.DLG.active() || !st().on || (DJ.LS && DJ.LS.on) || G.E.some(alive)) return r;   /* 有人打進來的時候不畫 */
    try { const ctx = G.ctx; for (const n of G.NPC) { if (!n.djc || n._djHide || n.x < -900 || n._top === undefined || !(n.alpha > 0.05) || !DJ.qMark(n.djc)) continue;   /* 人還沒出現就不畫記號，跟著人一起淡入 */ const dp = SC.depth(n.y), h0 = (n.y - n._top) / dp; n._hh = n._hh === undefined ? h0 : n._hh + (h0 - n._hh) * (h0 < n._hh ? 0.2 : 0.01);   /* 頭的高度：坐著就低、揮刀時不跟著刀尖跳 */
      const p = SC.overPt(n, n._hh * dp),   /* 第三個值＝他站的那一排：遠近鏡頭要用它換算（原本沒給，記號掉到身上、跑到旁邊） */ fs = 18 * G.FS(), b = Math.sin(G.t * 0.12) * 3 - fs * 0.7 - (G.UI.near && G.UI.near.amb === n ? 24 * G.FS() : 0);   /* 靠近時頭上有名牌：放在名牌上面 */
      ctx.save(); ctx.globalAlpha *= Math.min(1, n.alpha); ctx.font = '900 ' + fs + 'px ' + G.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(40,24,8,.85)'; ctx.strokeText('！', p.x, p.y + b); ctx.fillStyle = '#f3c84a'; ctx.fillText('！', p.x, p.y + b); ctx.restore(); } } catch (x) {}
    return r; }; })();

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page || !I.page._dj2) return G.WAIT(hkT, 500); if (I.page._dj3) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'dojo') return r;
    try { const qs = () => (G.SAVE.data.qs = G.SAVE.data.qs || {}), fin = ids => { for (const id of ids) qs()[id] = { s: Q.by[id].steps.length, k: 0, done: 1, t: Date.now() }; G.SAVE.markDirty(); try { Q.build(); } catch (x) {} };
      u.grid([['道場任務全部完成', () => { fin(QS.map(d => d.id)); G.UI.toast('道場任務 ' + QS.length + ' 條已完成'); }],
        ['道場任務重置', () => { for (const d of QS) delete qs()[d.id]; G.SAVE.markDirty(); try { Q.build(); } catch (x) {} G.UI.toast('道場任務已重置'); }],
        ['解鎖到目前段位', () => { const r = rk(); fin(QS.filter(d => d.r < r).map(d => d.id)); G.UI.toast('目前段位以前的任務已完成'); }]], u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._dj3 = 1; I.page._dj2 = 1; I.page._dj = 1; })();
}));

/* ■ 335_dojo_board
 * 說明    : 一、位置：玄武館本館，名札牆下（地上標記「稽古掛札」）。入門後開放。
 *           二、規則：一次掛 3 張，接幾張都可以；3 張都完成後自動換新的 3 張（不看時間）。
 *           三、種類：
 *               ・同行討伐：隨機一位弟子跟你到某張圖，打倒 N 隻妖怪（弟子跟著打，用 334 的同行者）。
 *               ・驅逐浪人：到某張圖，會出現浪人一群＋浪人頭，全部打倒。
 *               ・指導稽古：在道場跟指定弟子切磋並打贏。
 *               ・精英討伐：到某張圖，會出現一隻強化精英。
 *           四、地圖：只挑已走過、可戰鬥的章節地圖（同城裡告示牌的規則）；等級＝地圖等級。
 *           五、報酬：經驗、錢、妖玉（浪人／精英多一顆）。
 * 存檔    : rpg.dojo.bd = { gen, offer:[{ id, t, map, n, k, who, lv, acc, done }] }
 * 依賴    : 332_dojo、333_dojo_map（切磋 DJ.onSpar）、334_dojo_quest（同行者 DJ.bdBuddy）、52_hub（marks）、07_rpg（onKill）
 */
G.MOD(3010, '335_dojo_board', (function () {
  'use strict';
  const DJ = G.DOJO, SC = G.SC, HUB = G.HUB, R = G.RPG; if (!DJ || !HUB || !R) return;
  const say = G.FN.say, DM = 'T_dojo', AT = [470, 300];
  const N = { katada: '堅田', onizuka: '鬼塚', chizuru: '千鶴', shinpachi: '新八' }, DIS = Object.keys(N);
  const TN = { kill: '同行討伐', ronin: '驅逐浪人', spar: '指導稽古', elite: '精英討伐', kengo: '討伐令' };
  const rnd = G.FN.pick;
  const BD = () => { const o = DJ.st(); return o.bd || (o.bd = { gen: 0, offer: [] }); };
  const nm = id => (G.D.scenes[id] && G.D.scenes[id].name) || id;

  function pool() { const P = Math.min(12, HUB.cur ? HUB.cur() : 1), seen = G.SAVE.data.seen || {}, out = [];
    for (const id of ['W_R01_03', 'W_R01_04']) if (seen[id] || P > 1) out.push(id);
    for (let c = 2; c <= P; c++) for (const id of ((G.WORLD.chapters || {})[c] || [])) { const d = G.D.scenes[id]; if (d && !d.boss && !d.safe && !d.dungeon && seen[id]) out.push(id); }
    return out.filter(id => G.D.scenes[id]); }
  /* r3.752.0：每張委託從同類的幾套劇情裡抽一套（委託人、接下、到現場、頭目、結尾）；怪改成分波，最後一波帶名牌頭目。台詞依 DOJO_QUEST_SCRIPT_v3 第三節 */
  const TPL = G.DATA['335_dojo_board'].TPL;
  const WV = { kill: [7, 7], ronin: [6, 7], elite: [7] };   /* 每波數量（最後一波含頭目） */
  const tpl = o => { const L = TPL[o.t]; if (!Array.isArray(L)) return null; if (o.v === undefined || !L[o.v]) { o.v = Math.floor(Math.random() * L.length); G.SAVE.markDirty(); } return L[o.v]; };
  const sayL = (o, t) => t[0] === '@' ? say(N[o.who] || '弟子', t.slice(1)) : say(tpl(o).c, t);
  function make() { const b = BD(), P = pool(); b.gen++; b.offer = [];
    const kinds = ['kill', 'ronin', 'spar', 'elite'].sort(() => Math.random() - 0.5).slice(0, 3);
    kinds.forEach((t, i) => { const P1 = P.filter(m => !b.offer.some(o => o.map === m)), map = t === 'spar' ? DM : rnd(P1.length ? P1 : P.length ? P : ['W_R01_03']),   /* 三張不抽同一張圖 */ lv = Math.max(1, (G.D.scenes[map] || {}).lv || 1), L = TPL[t];
      b.offer.push({ id: b.gen + '_' + i, t, map, lv, who: rnd(DIS), n: WV[t] ? WV[t].reduce((a, c) => a + c, 0) : 1, v: Array.isArray(L) ? Math.floor(Math.random() * L.length) : 0, k: 0, acc: 0, done: 0 }); });
    const EK = DJ.kengoPool ? DJ.kengoPool() : [];   /* 339：敵方劍豪討伐令，35% 換掉一張 */
    if (EK.length && Math.random() < 0.35) { const o = b.offer[b.offer.length - 1]; o.t = 'kengo'; o.who = rnd(EK); const P2 = P.filter(m => !b.offer.some(x => x !== o && x.map === m)); o.map = rnd(P2.length ? P2 : P.length ? P : ['W_R01_03']); o.lv = Math.max(1, (G.D.scenes[o.map] || {}).lv || 1); o.n = 1; }
    G.SAVE.markDirty(); }
  const ensure = () => { const b = BD(); if (!b.offer.length || b.offer.every(o => o.done)) make(); for (const o of b.offer) if (WV[o.t] && !o.done) { const n = WV[o.t].reduce((p, c) => p + c, 0); if (o.n !== n) { o.n = n; o.k = Math.min(o.k, n - 1); G.SAVE.markDirty(); } } return b; };   /* 舊存檔的委託換成新的波數 */
  const desc = o => { const T = tpl(o), cl = T ? T.c + '的委託：' : ''; return o.t === 'kengo' ? '敵方劍豪「' + (G.KENGO && G.KENGO.NAME[o.who] || o.who) + '」：到「' + nm(o.map) + '」單挑，或在下一場合戰打倒他'
    : o.t === 'kill' ? cl + '和' + N[o.who] + '到「' + nm(o.map) + '」打退妖怪' : o.t === 'ronin' ? cl + '到「' + nm(o.map) + '」趕走浪人一群' : o.t === 'spar' ? '在道場跟' + N[o.who] + '切磋並打贏' : cl + '到「' + nm(o.map) + '」打倒出沒的精英'; };
  const act0 = () => ensure().offer.filter(o => o.acc && !o.done);

  /* ---------- 報酬、進度 ---------- */
  function reward(o) { const d = R.d(), lv = Math.max(o.lv, Math.min(d.lv || 1, o.lv + 6)), k = o.t === 'kengo' ? 24 : o.t === 'elite' ? 16 : o.t === 'ronin' ? 14 : o.t === 'spar' ? 8 : 10 + o.n * 0.4;
    const exp = Math.round((10 + lv * 6) * k), gold = Math.round((20 + lv * 8) * (k / 3)), jade = o.t === 'kengo' ? 4 : o.t === 'ronin' || o.t === 'elite' ? 2 : 1;
    R.gainExp(exp); d.gold = (d.gold || 0) + gold; d.mats = d.mats || {}; d.mats.jade = (d.mats.jade || 0) + jade; G.SAVE.markDirty();
    return '經驗 +' + exp + '　錢 +' + gold + '　妖玉 +' + jade; }
  function done(o) { o.done = 1; o.k = o.n; HUB.marks = (HUB.marks || []).filter(m => m.djb !== o.id); G.UI.banner('稽古掛札完成　' + TN[o.t], reward(o));
    const T = tpl(o); if (T && T.e && o.map === SC.id) G.STORY.later(50, () => G.DLG.start([say(T.c, T.e)]));
    const b = BD(); if (b.offer.every(x => x.done)) { make(); G.STORY.later(120, () => G.UI.toast('稽古掛札換上了新的三張')); } G.SAVE.markDirty(); }
  const wEnd = o => { const W = WV[o.t] || [o.n]; let a = 0; for (let i = 0; i < W.length; i++) { a += W[i]; if (o.k < a) return [i, a]; } return [W.length - 1, a]; };
  function prog(o) { o.k++; G.SAVE.markDirty(); if (o.k >= o.n) return done(o); G.UI.toast(TN[o.t] + '　' + o.k + '／' + o.n);
    const W = WV[o.t]; if (W && W.length > 1 && o.k === W[0]) G.STORY.later(50, () => { if (SC.id === o.map && !o.done) wave(o); }); }
  { const k0 = R.onKill.bind(R); R.onKill = function (e) { k0(e); if (!e || e.qid || e.train || e._dj) return; for (const o of act0()) if (e.djb === o.id) prog(o); }; }   /* r3.752.0：只算委託生出來的怪 */
  G.QST && G.QST.extra && G.QST.extra.push(() => act0().map(o => ({ kind: '稽古掛札', title: TN[o.t], text: desc(o) + (o.t === 'kill' || o.t === 'ronin' || o.t === 'elite' ? '（' + o.k + '／' + o.n + '）' : ''), map: o.t === 'spar' ? DM : o.map })));   /* r3.743.0：接下的掛札列進任務頁 */
  DJ.onSpar = k => { for (const o of act0()) if (o.t === 'spar' && o.who === k) { done(o); if (TPL.spar[k]) G.STORY.later(60, () => G.DLG.start([say(N[k], TPL.spar[k][1])])); } };
  DJ.sparLine = k => { const o = act0().find(x => x.t === 'spar' && x.who === k); return o && TPL.spar[k] ? TPL.spar[k] : null; };
  DJ.bdBuddy = () => { const o = act0().find(x => x.t === 'kill' && x.map === SC.id); return o ? o.who : null; };
  const PEND = [];
  function accept(o) { const T = tpl(o), L = o.t === 'spar' ? [say(N[o.who], (TPL.spar[o.who] || ['請多指教。'])[0])] : T ? T.o.map(t => sayL(o, t)) : []; return L; }

  /* ---------- 目標地圖：分波生怪（第一次到現場先播一句） ---------- */
  const spawned = {};
  DJ.bdKengoWin = id => { for (const o of act0()) if (o.t === 'kengo' && o.who === id) done(o); };
  DJ.bdKengoWant = () => { const o = act0().find(x => x.t === 'kengo'); return o ? o.who : null; };
  function wave(o) { if (G.t - (o._wt || -9999) < 240) return; o._wt = G.t; const [wi, end] = wEnd(o), W = WV[o.t] || [o.n], last = wi === W.length - 1, n = end - o.k, T = tpl(o) || {}, c = (SC.def.nodes && SC.def.nodes.center) || [SC.def.w / 2, SC.def.h * 0.6], lv = Math.max(o.lv, (R.d().lv || 1) - 2);
    const types = o.t === 'ronin' ? ['nobushi', 'bushi', 'yaribushi'] : null, bossN = o.t === 'ronin' ? '浪人頭' : o.t === 'elite' ? '精英' : T.b || '妖群之首';
    const go = () => { if (SC.id !== o.map || o.done) return; for (let i = 0; i < n; i++) { const a = i / Math.max(1, n) * 6.283, e = G.spawnOni(c[0] + Math.cos(a) * 160, c[1] + Math.sin(a) * 60, 20 + i * 12, lv, types ? types[i % 3] : undefined); if (!e) continue; e.djb = o.id;
        if (last && i === 0) { e.hp = e.hpMax = Math.round(e.hpMax * 4); e.atk = Math.round(e.atk * 1.4); e.ratio *= 1.25; e.elite = bossN; e.name = bossN; } }
      G.UI.banner(last ? bossN : o.t === 'ronin' ? '踢館浪人' : '妖怪來了', '稽古掛札・' + TN[o.t]);
      if (last && (o.t === 'ronin' || o.t === 'elite') && T.b) G.STORY.later(30, () => G.DLG.start([say(bossN, T.b)])); };
    if (types && G.QST && G.QST.load) G.QST.load(types).then(go, go); else G.STORY.later(20, go); }
  const turn = o => !G.TURN || G.TURN('djb:' + o.id, { pr: () => 4, alive: () => !!o.acc && !o.done && BD().offer.includes(o) });   /* 同一張圖的打鬥排隊（53 TURN） */
  function setup() { for (const o of act0()) { if (o.t === 'kengo' && o.map === SC.id && spawned[o.id] !== SC.id && G.KENGO && !G.KENGO.on && G.mode === 'play' && !G.DLG.active()) { if (!turn(o)) continue; spawned[o.id] = SC.id;
        G.STORY.later(60, () => { if (SC.id === o.map && !G.KENGO.on) G.KENGO.start(o.who, { di: 2, open: G.KENGO.RE[o.who], onWin: () => { if (G.KENGO.won) G.KENGO.won(o.who); DJ.win(o.who, 2); done(o); } }); }); continue; }
      if (o.map !== SC.id || !WV[o.t] || spawned[o.id] === SC.id || G.DLG.active() || !turn(o)) continue; spawned[o.id] = SC.id;
      const T = tpl(o); if (!o.ar && T && T.a) { o.ar = 1; G.SAVE.markDirty(); G.DLG.start([say(T.c, T.a)], () => G.STORY.later(20, () => wave(o))); } else wave(o); } }
  function mark() { if (SC.id !== DM || !DJ.st().on || DJ.st().r < 0) return; HUB.marks = (HUB.marks || []).filter(m => m.id !== 'djbd');
    HUB.marks.push({ id: 'djbd', x: AT[0], y: AT[1], label: '稽古掛札', kind: 'look', main: false, _obj: 1, run: open }); }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); for (const k in spawned) delete spawned[k]; G.STORY.later(50, () => { mark(); setup(); }); };   /* 換圖就清掉「已生過」，再進來會補這一波剩下的 */
  /* 卡關保險：委託地圖上沒有委託生的怪超過 3 秒，就把這一波剩下的補回來 */
  let idle = 0;
  { const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); if (G.t % 60 === 0) { if (SC.id === DM && !(HUB.marks || []).some(m => m.id === 'djbd')) mark(); if (G.mode === 'play' && !SC.trans) setup(); }
      if (G.mode !== 'play' || G.DLG.active() || SC.trans) return; const o = act0().find(x => WV[x.t] && x.map === SC.id && spawned[x.id] === SC.id); if (!o) { idle = 0; return; }
      if (G.E.some(e => e.djb === o.id && e.st !== 'dead' && e.hp > 0)) { idle = 0; return; } if (++idle < 180) return; idle = 0; wave(o); }; }

  /* ---------- 看板：r3.827.0 改水墨頁（438 IP.board），跟兩岸城委託同一種畫面 ---------- */
  const est = o => { const d = R.d(), lv = Math.max(o.lv, Math.min(d.lv || 1, o.lv + 6)), k = o.t === 'kengo' ? 24 : o.t === 'elite' ? 16 : o.t === 'ronin' ? 14 : o.t === 'spar' ? 8 : 10 + o.n * 0.4;
    return { exp: Math.round((10 + lv * 6) * k), gold: Math.round((20 + lv * 8) * (k / 3)), jade: o.t === 'kengo' ? 4 : o.t === 'ronin' || o.t === 'elite' ? 2 : 1 }; };
  function open() { ensure(); const IP = G.INKP, C = IP.C;
    IP.board({ title: '稽古掛札', host: 'dj_gensai', head: '今天的掛札', stat: () => ['完成', BD().offer.filter(o => o.done).length + '／' + BD().offer.length], note: () => '三張都完成就換新',
      onClose: () => { if (PEND.length) { const L = [].concat(...PEND.splice(0).map(accept)); if (L.length) G.STORY.later(5, () => G.DLG.start(L)); } },   /* r3.752.0：關掉看板後才播接下委託的對話 */
      tabs: [{ t: '掛札', items: () => ensure().offer.map(o => { const r = est(o), busy = o.acc && !o.done, cnt = o.k + '／' + o.n; return { id: o.id, n: TN[o.t], map: o.map, seal: o.done ? '完成' : busy ? '進行中' : null, tag: o.done ? '完成' : busy ? cnt : '', tagc: o.done ? C.up : C.red, text: desc(o),
        rows: [['地點', nm(o.map)]].concat(o.t === 'kill' || o.t === 'spar' ? [[o.t === 'spar' ? '對手' : '同行', N[o.who]]] : [], [['等級', 'Lv ' + o.lv], ['經驗', String(r.exp)], ['錢・妖玉', r.gold + '・' + r.jade]]),
        btns: [o.done || busy ? { t: o.done ? '已完成' : '進行中　' + cnt, k: 'off', f: null } : { t: '接下', f: () => { o.acc = 1; G.SAVE.markDirty(); G.UI.toast('接下：' + TN[o.t]); spawned[o.id] = null; PEND.push(o); if (o.map === SC.id) setup(); } }] }; }) }] }); }
  DJ.board = { BD, make, open, act: act0 };

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page || !I.page._dj3) return G.WAIT(hkT, 500); if (I.page._dj4) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'dojo') return r;
    try { u.grid([['稽古掛札：換新 3 張', () => { make(); G.UI.toast('稽古掛札已換新'); }], ['稽古掛札：全部完成', () => { for (const o of ensure().offer.slice()) if (!o.done) { o.acc = 1; done(o); } }]], u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._dj4 = 1; I.page._dj3 = 1; I.page._dj2 = 1; I.page._dj = 1; })();
}));

/* ■ 340_dojo_events
 * 說明    : 一、踢館：三段以後；每天（真實日期）3～5 次；進本館時、距離上次超過 3 分鐘才會來。
 *               來者隨機：浪人流派頭、吉岡門人、小野善鬼（打完一刀齋故事後才會來，用敵方劍豪決鬥）。先由鬼塚出戰落敗，再由主角接手（單挑）。
 *               勝：錢＋妖玉；敗：沒有懲罰（主角留 1 血）。
 *           二、劍豪來訪：打贏過的八位劍豪，進本館時 35% 有一位在館裡，可以對話（不開打）。
 *           三、鐵藏夜襲：師範任務 M3 完成後，進本館時固定一次。守 5 波黃泉兵（打贏過的劍豪隨機 2 位來援），最後鐵藏打到結束；結束對話後鐵藏離開。
 *           四、奪回兩岸城：攻南方本陣時，玄齋、堅田、鬼塚、千鶴到本陣旁一起打（入門後才有）；開打前一段對話。
 *               南方本陣拿下後回城，新八在城門迎接（一次）。
 * 存檔    : rpg.dojo.kick = { day, n, max, last }、rpg.dojo.yashu、flags.dj_hw7、flags.dj_gate
 * 依賴    : 332～339（道場、劍豪）、157_hubwar（HW.W7：addAmbAlly、W）、26_boss＋178_fumu2（fumu_tetsuzo）、49_party
 */
G.MOD(3050, '340_dojo_events', (function () {
  'use strict';
(function () {
  const DJ = G.DOJO, KD = G.KENGO, SC = G.SC, H = G.H, Q = G.QST; if (!DJ || !KD) return;
  const say = G.FN.say, nar = G.FN.nar;
  const st = () => DJ.st(), DM = 'T_dojo', K = G.FN.hhAt, F = G.FN.flags, pick = G.FN.pick;
  const busy = () => G.DLG.active() || KD.on || KK.on || (DJ.LS && DJ.LS.on) || (DJ.DUEL && DJ.DUEL.on) || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done);
  const MAIN8 = ['hayashizaki', 'bokuden', 'ittosai', 'togo', 'sekishusai', 'kojiro', 'musashi', 'nobutsuna'];
  const won = id => !!(KD.ks && KD.ks(id).won);
  const KK = { on: null };

  /* ======================= 一、踢館 ======================= */
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const kick = () => { const o = st(); if (!o.kick || o.kick.day !== today()) o.kick = { day: today(), n: 0, max: 3 + Math.floor(Math.random() * 3), last: (o.kick && o.kick.last) || 0 }; return o.kick; };
  const WHO = [{ n: '浪人流派頭', open: '我們是天流的！聽說玄武館很有名，來請教一下！', type: 'nobushi' }, { n: '吉岡門人', open: '吉岡一門，前來討教！', type: 'bushi' }];
  function kickStart() { const o = st(), k = kick(); if (o.r < 3 || k.n >= k.max || Date.now() - k.last < 180000 || busy()) return false; if (Math.random() > 0.6) return false;
    k.n++; k.last = Date.now(); G.SAVE.markDirty(); const zen = won('ittosai') && Math.random() < 0.3, w = zen ? null : pick(WHO);
    const L = [...G.LN('340_dojo_events.1'), zen ? say('ek_zenki', Q.isDone('kga_ittosai') ? '小野善鬼！今天沒有流派，就我一個人！' : '一刀流在這裡！有誰敢來？') : say(w.n, w.open), ...G.LN('340_dojo_events.2')];
    G.STORY.later(60, () => busy() ? (k.n--, k.last = 0) : G.DLG.start(L, () => { H.x = 700; H.y = 680; H.face = 1;
      if (zen) KD.start('zenki', { di: 2, open: Q.isDone('kga_ittosai') ? '這是我自己的刀。來，試試看！' : '瓶割刀在我手上！我才是一刀流！', onWin: () => { KD.won && KD.won('zenki'); DJ.win('zenki', 2); winLines('小野善鬼'); }, onLose: loseLines });
      else duel(w); }));
    return true; }
  function winLines(n) { const d = G.RPG.d(), g = 200 + (d.lv || 1) * 20; d.gold = (d.gold || 0) + g; d.mats = d.mats || {}; d.mats.jade = (d.mats.jade || 0) + 2; G.SAVE.markDirty();
    G.STORY.later(40, () => G.DLG.start([say(n, '……玄武館，名不虛傳。告辭。'), ...G.LN('340_dojo_events.3'), nar('（錢 +' + g + '　妖玉 +2）')])); }
  function loseLines() { G.STORY.later(20, () => G.DLG.start(G.LN('340_dojo_events.4'))); }
  function duel(w) { (G.QST.load([w.type]) || Promise.resolve()).then(() => { const lv = (G.RPG.d().lv || 1) + 6, k = K(H.y), e = G.spawnOni(H.x + k * 3, H.y, 0, lv, w.type); if (!e) return;
      { const B = G.BAL, h = Math.max(1, (G.RPG.d().lv || 1) + (G.RPG.d().pk || 0)); if (B && B.bossHP) { e.hp = e.hpMax = Math.round(B.bossHP(h, 'mini') * 0.8); e.atk = Math.round(B.bossAtk(h, 'mini') * 1.6); } else { e.hp = e.hpMax = Math.round(e.hpMax * 8); e.atk = Math.round(e.atk * 1.3); } }   /* r3.744.0：踢館者照小頭目契約（約 48 秒） */ e.elite = w.n; e.name = w.n; e.ratio *= 1.1; e.noDrop = 1; e._djk = 1;
      G.DUEL.on = { solo: 1, map: SC.id, downs0: 1e9 }; try { G.PARTY.sync(); } catch (x) {} KK.on = { e, w }; G.UI.banner('踢館　' + w.n, '單挑'); }); }
  function kkEnd(won) { const D0 = KK.on; KK.on = null; G.DUEL.on = null; try { G.PARTY.sync(); } catch (x) {} H.hp = Math.max(H.hp, Math.round(H.hpMax * 0.5)); H.inv = 60;
    const i = G.E.indexOf(D0.e); if (!won && i >= 0) G.E.splice(i, 1); if (won) winLines(D0.w.n); else loseLines(); }
  (function hkT() { if (!G.GROW || !G.GROW.taken) return G.WAIT(hkT, 80); const t0 = G.GROW.taken; G.GROW.taken = function () { let v = t0.apply(this, arguments); if (KK.on && H.hp - v < 1) { v = Math.max(0, H.hp - 1); KK.on.lost = 1; } return v; }; })();

  /* ======================= 二、劍豪來訪 ======================= */
  const VISIT = {
    hayashizaki: G.LN('340_dojo_events.5'), bokuden: G.LN('340_dojo_events.6'), ittosai: G.LN('340_dojo_events.7'),
    togo: G.LN('340_dojo_events.8'), sekishusai: G.LN('340_dojo_events.9'), kojiro: G.LN('340_dojo_events.10'),
    musashi: G.LN('340_dojo_events.11'), nobutsuna: G.LN('340_dojo_events.12') };
  const guests = [];
  /* r3.842.0：打贏之後，下一次進道場一定來；之後每三次來一位，不會連續同一位（原本 35%，常常一直沒看到）
   * r3.846.0：後續故事還沒做的，照章節順序先來一位等（每次都在）。走過去＝選項（下面第五節 menu）
   * r3.875.0：同時最多兩位；一來就找道場的人做事（333 的 VIS：教拔刀、喝茶、對打、打木樁、空手接刀、下棋、畫畫），站的位置跟著那件事走，不再排在右邊。武藏一個人來＝在角落畫畫；小次郎也在＝兩個人對打 */
  const clear = () => { for (const n of guests.splice(0)) try { G.AMB.remove(n); } catch (x) {} for (const k in DJ.GST) delete DJ.GST[k]; };
  function put(id, rest) { const x0 = Math.random() < 0.5 ? 836 : 220, y0 = x0 === 836 ? 800 : 430; G.AMB.add(rest ? 'n_kg_musashi_rest' : KD.NPCK[id], x0, y0, { name: KD.NAME[id], hold: 1, pace: 0, onTalk: () => {} }).then(n => { if (!n) return; if (SC.id !== DM) { G.AMB.remove(n); return; } n._rest = rest ? 1 : 0; n.onTalk = () => KD.AF ? KD.AF.menu(id, n) : G.DLG.start(VISIT[id]); guests.push(n); DJ.GST[id] = n; }).catch(() => {}); }
  function visit() { if (SC.id !== DM || busy() || (G.QSTAGE && G.QSTAGE.Z)) return; const AF = KD.AF; if (AF && AF.stranger()) return; const first = AF ? AF.pend()[0] : null, L = MAIN8.filter(k => won(k) && k !== first && !(AF && Q.active(AF.qid(k)))), o = st(), V = o.vis = o.vis || { seen: {}, n: 0, last: '' }, come = [];
    if (first) { V.seen[first] = 1; come.push(first); }
    if (L.length) { const fresh = L.filter(k => !V.seen[k]); if (!fresh.length && ++V.n < 3) G.SAVE.markDirty(); else { const R = fresh.length ? fresh : L.length > 1 ? L.filter(k => k !== V.last) : L, id = pick(R); V.n = 0; V.last = id; V.seen[id] = 1; G.SAVE.markDirty(); come.push(id); } }
    for (const id of come) put(id, id === 'musashi' && !come.includes('kojiro')); }

  /* ======================= 三、鐵藏夜襲 ======================= */
  const HELP = { hayashizaki: '聽到聲音就來了。', bokuden: '我老了，只能顧門口。', ittosai: '善鬼在不在？不在啊。那就砍這些。', togo: '喝啊啊啊——！', sekishusai: '不殺人的話，就交給我。這些不是人，交給你們。', kojiro: '鐵藏，你欠我的保鏢錢還沒給。', musashi: '……我剛好路過。', nobutsuna: '玄齋，我來看棋。' };
  const AL = [];
  function ally(id, x, y) { const o = { ally: 1, djB: 1, name: KD.NAME[id], hk: (KD.RAT[id] || 1) * (G.HVK || 1), nat: 1, x, y, face: 1, st: 'idle', t0: G.t, alpha: 0, cd: 40, k: id, sid: SC.id };
    Promise.resolve(G.ANIM.load(KD.NPCK[id])).then(u => { if (!u || !u.act || !u.act.idle) return; o.u = u; const L = u.act.idle.f.map(f => f[5]).sort((p, q) => p - q); o.vh = u.refH || L[L.length >> 1] || 200;   /* r3.732.0：跟道場內 NPC／切磋同一身高基準 */ o.clip = u.act.idle; }, () => 0); G.NPC.push(o); AL.push(o); return o; }
  const alive = e => e && !e.ally && e.st !== 'dead' && e.hp > 0 && G.E.includes(e);
  function allyStep(o) { if (!G.NPC.includes(o)) G.NPC.push(o); o.alpha = Math.min(1, o.alpha + 0.06); const u = o.u; if (!u) return;
    if (o.st === 'atk') { const ms = (G.t - o.t0) * 16.7, dur = G.ANIM.dur(o.clip) || 700; if (!o.hit && ms >= dur * 0.45) { o.hit = 1; if (alive(o.tg) && Math.abs(o.tg.x - o.x) < K(o.y) * 2) { G.damageOni(o.tg, 1.4, true); if (G.VX && G.VX.impact) G.VX.impact({ x: o.tg.x, y: o.tg.y, z: 0.6 }); } } if (ms >= dur) { o.st = 'idle'; o.clip = u.act.idle; o.t0 = G.t; o.cd = 30 + Math.random() * 30; } return; }
    o.cd--; let e = null, bd = 1e9; for (const q of G.E) { if (!alive(q)) continue; const d = Math.hypot(q.x - o.x, q.y - o.y); if (d < bd) { bd = d; e = q; } } if (!e) { if (o.clip !== u.act.idle) { o.clip = u.act.idle; o.t0 = G.t; } return; }
    G.STAND.turn(o, e.x - o.x); const [tx, ty] = G.STAND.SPOT(o, e, K(e.y) * 1.1), dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
    if (d < 14 && o.cd <= 0) { o.st = 'atk'; o.hit = 0; o.tg = e; G.STAND.turn(o, e.x - o.x, 1); const A = ['atk1', 'atk2', 'atk3'].filter(a => u.act[a]); o.clip = u.act[pick(A)]; o.t0 = G.t; return; }
    if (d > 6) { const s = Math.min(d, 3.4); G.goStep(o, tx, ty, s, 1); if (o.clip !== u.act.walk) { o.clip = u.act.walk || u.act.idle; o.t0 = G.t; } } }
  function yashu() { const o = st(); if (o.yashu || SC.id !== DM || busy() || !(Q && Q.isDone('dj_m3'))) return false; o.yashu = 1; G.SAVE.markDirty();
    const help = MAIN8.filter(won).sort(() => Math.random() - 0.5).slice(0, 2);
    G.STORY.later(60, () => G.DLG.start(G.LN('340_dojo_events.13'), () => nights(help)));
    return true; }
  function nights(help) { const W = [4, 5, 5, 6, 6]; let i = 0; G.UI.banner('鐵藏夜襲', '守住玄武館（5 波）');
    const next = () => { if (SC.id !== DM) return; if (i >= W.length) return boss(); const n = W[i++];
      if (i === 2) help.forEach((id, j) => { ally(id, H.x - (j ? -1 : 1) * K(H.y) * 1.6, H.y + 20); G.STORY.later(10 + j * 40, () => G.UI.banner(KD.NAME[id], HELP[id])); });
      (G.QST.load(['yomigun']) || Promise.resolve()).then(() => { const L = []; for (let j = 0; j < n; j++) { const a = j / n * 6.283, e = G.spawnOni(836 + Math.cos(a) * 260, 640 + Math.sin(a) * 90, 20 + j * 14, Math.max(1, (G.RPG.d().lv || 1)), 'yomigun'); if (e) L.push(e); }
        G.UI.toast('第 ' + i + '／5 波'); const wait = () => { if (SC.id !== DM) return; if (L.some(e => G.E.includes(e) && e.st !== 'dead' && e.hp > 0)) return G.STORY.later(20, wait); G.STORY.later(60, next); }; G.STORY.later(60, wait); }); };
    next(); }
  function boss() { const B = G.BOSS; if (!B || !B.DEF || !B.DEF.fumu_tetsuzo) return end();
    B.load('fumu_tetsuzo').then(() => { if (SC.id !== DM) return; G.DLG.start(G.LN('340_dojo_events.14'), () => { const enc = B.start('fumu_tetsuzo', { x: H.x + K(H.y) * 3, y: H.y, lv: (G.RPG.d().lv || 1) + 4, sub: '夜襲・打到結束', onWin: end }); if (enc && enc.v) enc.v.summoned = 1; }); }, end); }
  function end() { for (const o of AL.splice(0)) G.NPC = G.NPC.filter(n => n !== o);
    G.STORY.later(60, () => G.DLG.start(G.LN('340_dojo_events.15'))); }

  /* ======================= 四、奪回兩岸城：南方據點支援 ======================= */
  const DJA = [['n_dj_gensai', '嶽山玄齋'], ['n_dj_katada', '堅田'], ['n_dj_onizuka', '鬼塚'], ['n_dj_chizuru', '千鶴']];
  function hw7() { const W7 = G.HW && G.HW.W7, W = W7 && W7.W; if (!W || !W.on || SC.id !== 'hub_city' || st().r < 0) return; const s = Q && Q.cur && Q.cur('hw7'); if (!s || !/南方/.test(s.text || '')) return;
    if (W.allies.some(a => a.dj)) return; if (G.DLG.active()) return;
    const place = () => DJA.forEach(([u, n], i) => { const a = W7.addAmbAlly(u, H.x - K(H.y) * (1.2 + i * 0.4), H.y + (i % 2 ? 30 : -30), n, 'oni'); a.dj = 1; });
    if (F().dj_hw7) return place(); F().dj_hw7 = 1; G.SAVE.markDirty();
    G.DLG.start(G.LN('340_dojo_events.16'), place); }
  function gate() { if (F().dj_gate || st().r < 0 || SC.id !== 'hub_city') return; const s7 = F().hw7s; if (!(s7 && s7.south) || !F().dj_hw7) return; if (G.HW && G.HW.W7 && G.HW.W7.W && G.HW.W7.W.on) return;
    G.QST.solo('dj_gate', { pr: 2, go: end => { F().dj_gate = 1; G.SAVE.markDirty(); G.DLG.start(G.LN('340_dojo_events.17'), end); } }); }

  /* ---------- 每格／進圖 ---------- */
  (function hkS() { if (!G.step) return G.WAIT(hkS, 80); const s0 = G.step; G.step = function () { const r = s0.apply(this, arguments); if (G.mode !== 'play') return r;
    const D0 = KK.on; if (D0) { if (D0.lost) kkEnd(false); else if (!G.E.includes(D0.e) || D0.e.st === 'dead' || D0.e.hp <= 0) kkEnd(true); else if (SC.id !== DM) { KK.on = null; G.DUEL.on = null; try { G.PARTY.sync(); } catch (x) {} } }
    if (AL.length && !G.DLG.active()) for (const o of AL) { if (o.sid !== SC.id) { AL.splice(0); break; } allyStep(o); }
    if (G.t % 60 === 0 && !G.DLG.active()) { try { hw7(); } catch (x) {} } return r; }; })();
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); guests.length = 0; AL.length = 0;
    if (id === DM) G.STORY.later(140, function go() { if (SC.id !== DM) return; if (G.DLG.active() || SC.trans) return G.STORY.later(30, go); if (yashu()) return; if (KD.AF && KD.AF.menkyo()) return; if (G.QSTAGE && G.QSTAGE.Z) return; if (kickStart()) return; visit(); }); if (id === 'hub_city') gate(); };

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page || !I.page._ek) return G.WAIT(hkT, 500); if (I.page._dev) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'dojo') return r;
    try { u.grid([['踢館：馬上來一次', () => { const o = st(); o.r = Math.max(3, o.r); o.on = 1; const kk = kick(); kk.n = 0; kk.last = 0; G.MENU.close(); if (SC.id === DM) { const r0 = Math.random; Math.random = () => 0; try { kickStart(); } finally { Math.random = r0; } } else G.HUB.travel(0, '', [], DM); }],
      ['鐵藏夜襲：重置', () => { st().yashu = 0; G.SAVE.markDirty(); G.UI.toast('下次進本館（M3 完成後）會觸發'); }], ['奪回支援：重置對話', () => { F().dj_hw7 = 0; F().dj_gate = 0; G.SAVE.markDirty(); }]], u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._dev = 1; I.page._ek = 1; I.page._kgg = 1; I.page._kg = 1; I.page._dj4 = 1; I.page._dj3 = 1; I.page._dj2 = 1; I.page._dj = 1; })();
  KD.ev = { kickStart, yashu, visit, hw7, KK, VISIT, clear, put };
})();

/* ======================= 五、來訪的三個選項、八段後續故事 G.KENGO.AF（r3.846.0） =======================
 *   ・台詞：2026-12-25_1855_DIALOGUE_B4_KENGO_AFTER_v1。
 *   ・來訪：過兩招（劍豪再戰）、一起吃飯、最近怎麼樣（後續故事的開頭；做完改講近況）。後續故事還沒做的，照章節順序一定有一位在道場等。
 *   ・後續故事＝任務 kga_<代號>（53），每一步是 356 的任務現場；中途離開從那一步重來。上泉信綱那段在免許皆傳以後，下一次進道場自己開始。
 *   ・還沒打過的卜傳、武藏會先來一次（不報名字）：dojo.strg。
 * 存檔 : rpg.dojo.kgs[劍豪].af＝選了什麼；rpg.dojo.strg＝{ bokuden, musashi }；其餘看任務完成記錄
 * ========================================================================== */
(function bootA() {
  const DJ = G.DOJO, KD = G.KENGO, Q = G.QST; if (!DJ || !KD || !KD.ks || !KD.ev || !Q || !Q.add || !Q.Lx || !Q.ifp || !G.QSTAGE || !G.QSTAGE.scene || !G.MALLY || !G.MEV || !G.AMB || !G.MYE || !G.MYE.X) return G.WAIT(bootA, 150);
  const SC = G.SC, H = G.H, QS = G.QSTAGE, DM = 'T_dojo', ks = KD.ks, KN = KD.NAME, UN = KD.NPCK, ifp = Q.ifp, st = () => DJ.st(), HK = G.FN.hhAt, dirty = G.FN.dirty;
  const OBJ = G.FN.objImg, CMP = n => 'a/p/objs/camp_' + n + '.webp', ONI3 = 'a/p/objs/item_three_onigiri.webp', { elx, kOf } = G.MYE.X;
  const say = (who, text, pid) => pid ? { who, text, pid } : { who, text }, nar = t => say('', t), W = (n, pid) => t => say(n, t, pid), act = G.FN.act;
  const 蒼 = W('soma'), 甚 = W('kg_hayashizaki'), 卜 = W('kg_bokuden'), 刀 = W('kg_ittosai'), 重 = W('kg_togo'), 石 = W('kg_sekishusai'), 次 = W('kg_kojiro'), 武 = W('kg_musashi'), 信 = W('kg_nobutsuna'), 典 = W('tenzen'), 善 = W('ek_zenki'),
    新 = W('dj_shinpachi'), 塚 = W('dj_onizuka'), 千 = W('dj_chizuru'), 堅 = W('dj_katada'), 玄 = W('dj_gensai|玄齋'), 直 = W('naoki'), 宗 = W('sohachi'), 浪 = W('ronin_man'), 頭 = W('ronin_boss');
  const MAIN8 = ['hayashizaki', 'bokuden', 'ittosai', 'togo', 'sekishusai', 'kojiro', 'musashi', 'nobutsuna'], won = k => !!ks(k).won, qid = k => 'kga_' + k, fin9 = k => Q.isDone(qid(k)), on9 = k => !!Q.active(qid(k));

  /* ---------- 現場小工具 ---------- */
  const inX = x => Math.max(130, Math.min(SC.def.w - 130, x)), near = (x, y, r) => (SC.snap && SC.snap(inX(x), y, 'walk', r || 160)) || [inX(x), y], dirIn = () => H.x < SC.def.w / 2 ? 1 : -1;
  const come = (S, x, y, r, cb, q) => { const f = S.every(() => { if (S.near(x, y, r) || (q && S.near(q[0], q[1], q[2]))) { S.off(f); S.hush(true); cb(); } }); return f; };
  const fol = (S, k) => { const p = near(H.x - (H.face || 1) * 56, H.y + 12, 120), h = S.who(UN[k], KN[k], p[0], p[1], { face: H.face }); S.follow(h, true); return h; };
  const to = (S, h, x, y, cb, spd) => { S.follow(h, false); S.walk(h, x, y, cb, spd || 1.9); };
  const pose = (S, h, a) => S.act(h, n => { n._fz = -1; n.act = a; n.lock = a; n.ms = 0; n.st = 'act'; }), free = (S, h) => S.act(h, n => { n._fz = -1; n.lock = null; n.act = 'idle'; n.ms = 0; n.st = 'idle'; });
  /* 停在出手的那一格（刀停在半空中）；i 沒寫＝圖集記的命中格 */
  const freeze = (S, h, a, i) => S.act(h, n => { const R9 = n.un && n.un.act && n.un.act[a]; if (!R9) return; const k = i === undefined ? (R9.hits ? R9.hits[R9.hits.length - 1] : R9.hit === undefined ? R9.f.length >> 1 : R9.hit) : i < 0 ? R9.f.length + i : i; n._fz = R9.f.slice(0, k).reduce((t, f) => t + f[6], 0) + 4; n.act = a; n.lock = a; n.ms = n._fz; n.st = 'act'; }), thaw = (S, h) => { S.act(h, n => { n._fz = -1; }); free(S, h); };
  /* 戲演到一半，主角站定（不會走進兩個人中間）；stand(S) ＝可以走了 */
  const stand = (S, x, y, f) => { if (x === undefined) { S.st9 = null; return; } const p = near(x, y, 90); S.st9 = [p[0], p[1], f]; const on = () => { const q = S.st9; if (!q) return; H.x = q[0]; H.y = q[1]; if (q[2]) H.face = q[2]; G.IN.mx = G.IN.my = 0; G.IN.stick = null; }; on(); if (!S.stF) S.stF = S.every(on); };
  const once1 = (n, a) => { n.act = a; n.spdK = 1; n.ph = -G.t * 16.7; };   /* pet：從第一格播一次 */
  const pre = (...L) => { const E = L.filter(x => !/^n_/.test(x)); if (E.length) G.ASSET.enemies(E).catch(() => {}); for (const u of L) if (/^n_/.test(u)) G.ANIM.load(u).catch(() => {}); };
  const foe = (S, t, x, y, p) => S.pet(t, x, y, kOf(t), p), run2 = n => { n.lie = 0; n.rot = 0; n.act = 'idle'; };
  /* 夥伴下場打：現場的人換成地圖友軍，打完換回來 */
  function allies(S, L) { const lv = Math.max((SC.def && SC.def.lv) || 1, (G.RPG.d().lv || 1) - 1), A = L.map(a => { const p = a.h && a.h.n ? [a.h.n.x, a.h.n.y] : near(H.x - 50, H.y, 120); if (a.h) { S.follow(a.h, false); S.gone(a.h); } return { a, m: G.MALLY.spawn({ map: SC.id, u: a.u, x: p[0], y: p[1], lv, hpK: 6, atkK: 1.2, leash: G.HERO_H * 14, name: a.n, cl: { attack: 'atk1' } }) }; });
    const off = () => { for (const q of A) { const i = G.MALLY.list.indexOf(q.m); if (i >= 0) G.MALLY.list.splice(i, 1); } }; S.onEnd(off);
    return () => { off(); return A.map(q => { const p = near(q.m.x, q.m.y, 120); return S.who(q.a.u, q.a.n, p[0], p[1], { pid: q.a.pid, face: H.x < p[0] ? -1 : 1 }); }); }; }
  const K1 = (h, k) => ({ h, u: UN[k], n: KN[k] });
  /* 兩把刀碰一下 */
  function clash(S, a, b, big) { if (!a.n || !b.n) return; const x = (a.n.x + b.n.x) / 2, y = (a.n.y + b.n.y) / 2, k = HK(y); QS.play('x2_core', 'fx_hit_blunt', { x, y: y - k * 0.6, size: k * (big ? 1.2 : 0.7), by: 'h', tpf: 2, add: 1 }); elx('cross_cut', x, y - k * 0.55, 26); SC.shake = Math.max(SC.shake || 0, big ? 6 : 3); if (big) G.slowT = Math.max(G.slowT || 0, 26); G.AU && G.AU.sfx && G.AU.sfx('hit'); }
  const bub = (x, y, t, life) => { try { G.AMB.bubble({ x, y, r: 1, un: { refH: 100 }, fly: 0 }, t, life || 150); } catch (_) {} };
  /* 天色、暗房、黑幕：一段戲用完就收 */
  let SKY = null; const sky = (S, o) => { const m = SKY = Object.assign({ map: SC.id, vig: 0, bk: 0 }, o || {}); m.to = {}; S.onEnd(() => { if (SKY === m) SKY = null; }); return m; };
  const skyTo = o => { if (SKY) Object.assign(SKY.to, o); };
  { const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); const m = SKY; if (!m) return; for (const k in m.to) { const d = m.to[k] - m[k], v = k === 'bk' ? 0.05 : 0.012; if (Math.abs(d) <= v) { m[k] = m.to[k]; delete m.to[k]; } else m[k] += Math.sign(d) * v; } };
    const d0 = G.drawWorld; G.drawWorld = function () { d0.apply(this, arguments); const m = SKY; if (!m || m.map !== SC.id) return; const c = G.ctx, w = c.canvas.width, h = c.canvas.height; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const F9 = (col, a) => { if (a > 0.004) { c.globalAlpha = a; c.fillStyle = col; c.fillRect(0, 0, w, h); } };
      if (m.vig > 0.01) { const g = c.createRadialGradient(w / 2, h * 0.52, h * 0.2, w / 2, h * 0.52, h * 0.78); g.addColorStop(0, 'rgba(12,8,4,0)'); g.addColorStop(1, 'rgba(12,8,4,0.94)'); c.globalAlpha = m.vig; c.fillStyle = g; c.fillRect(0, 0, w, h); F9('#1A1008', m.vig * 0.3); } F9('#000000', m.bk); c.restore(); }; }
  /* 黑一下：全黑的時候做 f，再亮回來 */
  const black = (S, f, cb) => { if (!SKY) sky(S); skyTo({ bk: 1 }); S.later(28, () => { f(); S.later(14, () => { skyTo({ bk: 0 }); S.later(26, cb); }); }); };
  /* 下雨（215 天候） */
  let RAIN = ''; { const A = G.AMBX; if (A) { const p0 = A.pick; A.pick = id => RAIN && RAIN === id ? [['rain', 'rain', 'rain', 'rain'], 0.5] : p0 ? p0(id) : null; } }
  const rain = (S, on) => { RAIN = on ? SC.id : ''; if (G.AMBX) G.AMBX.sid = ''; if (G.AMBX) G.AMBX.heavy = on ? 1 : 0; if (on) S.onEnd(() => { RAIN = ''; if (G.AMBX) { G.AMBX.sid = ''; G.AMBX.heavy = 0; } }); };
  /* 抱著、背著的東西：跟著人走 */
  const carry = (S, h, src, wk, dx, up, o) => { const p = S.prop(src, -900, 0, Object.assign({ wk }, o || {})); p.h = h; S.every(() => { const n = p.h && p.h.n; if (!n || p.off) return; p.x = n.x + (n.face || 1) * dx * HK(n.y); p.y = n.y + (p.z === undefined ? 1 : p.z); p.bob = -up * HK(n.y); p.face = n.face || 1; }); return p; };
  const drop9 = (S, p, x, y, rot) => { p.off = 1; const b0 = p.bob || 0; let t = 0; const f = S.every(() => { t++; const q = Math.min(1, t / 14); p.bob = b0 * (1 - q * q); p.x += (x - p.x) * 0.25; p.y += (y - p.y) * 0.25; if (rot !== undefined) { p.rot = rot; p.base = 0.5; } if (q >= 1) { p.bob = 0; S.off(f); QS.play('x2_core', 'fx_dust', { x: p.x, y: p.y, size: HK(p.y) * 0.6, by: 'w', tpf: 3, a: 0.6 }); } }); };

  /* ---------- 任務登記 ---------- */
  const T = {}, REW = { gold: 1, exp: 1, mat: { jade: 2 } };
  const scn = (map, text, run) => ({ t: 'fn', map, text, run: (q, done) => QS.scene({ q, map, done }, S => run(S)) });
  const pend = () => MAIN8.filter(k => T[k] && !T[k].auto && won(k) && !fin9(k) && !on9(k) && (!T[k].pre || T[k].pre()));
  const story = (k, title, desc, lines, steps, o) => { T[k] = Object.assign({ title, lines }, o || {}); Q.add({ id: qid(k), title: '劍豪・' + title, desc, need: () => st().on && (T[k].auto ? false : pend()[0] === k), giver: { map: DM, name: KN[k], u: UN[k], need: () => false, lines }, steps, reward: REW }); };
  const pick9 = (k, v) => { ks(k).af = v; dirty(); };

  /* ======================= 林崎甚助〈第一個學生〉 ======================= */
  const NAO = 'n_naoki_jp';   /* 圖裡就抱著刀；cower 縮著、draw／draw_hold 拔到一半在抖、cry 刀在腳邊擦眼淚 */
  story('hayashizaki', '第一個學生', '第一個來道場報名的，是個孩子。他想學的，是殺人。',
    G.LN('340_dojo_events.18'), [
      scn('W_R02_04', '去水閘木橋，找那個孩子', S => { pre('nobushi', 'sanzoku'); const h = fol(S, 'hayashizaki'), c = [860, 616], kid = S.who(NAO, '阿直', c[0], c[1], { face: -1 }), B = [[-96, -18, 1], [-74, 42, 1], [94, -22, -1], [80, 40, -1]].map(([a, b, f], i) => foe(S, i % 2 ? 'sanzoku' : 'nobushi', c[0] + a, c[1] + b, { face: f })); S.here('野盜'); pose(S, kid, 'cower');
        come(S, c[0], c[1], 3.2, () => { S.cam(c[0], c[1] - 40); S.say(G.LN('340_dojo_events.19'), () => { S.cam(); B.forEach(S.drop); const back = allies(S, [K1(h, 'hayashizaki')]);
          const g = n => ({ who: kid, title: '守住阿直', sub: '', barLabel: '阿直', guard: 1, hitDmg: 4, wave: { foes: ['nobushi', 'sanzoku'], n }, dist: 150, keepHero: 1, sigil: false, aura: false, inflow: false, shards: false, marks: [], fin: 'plain', doneTitle: '', lines: { hit: '放開我！', near: '別讓他們靠近阿直！' }, failTitle: '阿直被抓走了' });
          S.guard(g(4), () => S.guard(g(5), () => { const [h2] = back(); free(S, kid); to(S, h2, c[0] - 70, c[1] + 6, () => { S.face(h2, 1); S.face(kid, -1); S.say(G.LN('340_dojo_events.20'), () => {
            S.walk(kid, SC.def.w - 140, 620, () => S.gone(kid), 2.3); S.later(50, () => S.say(G.LN('340_dojo_events.21'), () => S.later(60, () => S.end()))); }); }, 2.4); })); }); }); }),
      scn('W_R02_06', '跟著阿直，去河灣小徑', S => { const h = fol(S, 'hayashizaki'), g = [1126, 474]; S.prop(OBJ('sword_grave'), g[0], g[1], { wk: 0.95 }); const man = S.who('n_sakubei', '男人', g[0] - 62, g[1] + 16, { pid: 'res_ronin_jp', face: 1 }), kid = S.who(NAO, '阿直', 938, 560, { face: 1 }), 男 = W('grave_man', 'res_ronin_jp'); S.later(20, () => pose(S, man, 'work'));
        come(S, 940, 566, 3.0, () => { S.cam(1040, 470); S.say(G.LN('340_dojo_events.22'), () => { stand(S, 862, 548, 1); to(S, h, 912, 590, () => S.face(h, 1)); S.walk(kid, g[0] - 132, g[1] + 20, () => { S.face(kid, 1); S.say([...G.LN('340_dojo_events.23'), act(() => { free(S, man); S.face(man, -1); }), ...G.LN('340_dojo_events.24')], () => { freeze(S, kid, 'draw', 1);
          S.ask(G.LN('340_dojo_events.25'), [['我認識一個報了仇的人', [...G.LN('340_dojo_events.26'), act(() => thaw(S, kid)), ...G.LN('340_dojo_events.27')], 1], ['什麼都不說，站到他旁邊', [], 2]], v => { pick9('hayashizaki', v);
            const tail = () => S.say([...G.LN('340_dojo_events.28'), ifp('ibaraki', '那個男的，每個月都在等人來砍他。……他一定也很累。'), ifp('shion', '他剛才抱刀，像抱著石頭。現在比較輕了。'), ifp('shiro', '收刀比拔刀難。那個孩子會學很久。'), ifp('hayate', '我還以為他會砍下去。……還好。')], () => { stand(S); S.cam(); S.walk(h, 700, 590, null, 1.4); S.walk(kid, 760, 580, null, 1.5); S.later(110, () => S.end()); });
            if (v === 1) return tail(); thaw(S, kid); const n = kid.n || { x: 1000, y: 494 }; stand(S, n.x - 78, n.y + 20, 1);
            S.do(kid, 'draw'); S.later(54, () => { pose(S, kid, 'draw_hold'); elx('holy_glint', n.x + 0.16 * HK(n.y), n.y - 0.46 * HK(n.y), 26); S.say(G.LN('340_dojo_events.29'), () => { pose(S, kid, 'cry'); QS.play('x2_core', 'fx_dust', { x: n.x, y: n.y, size: HK(n.y) * 0.6, by: 'w', tpf: 3, a: 0.6 }); S.later(40, () => S.say(G.LN('340_dojo_events.30'), () => { free(S, kid); tail(); })); }); }); }); }); }, 1.7); }); }); })]);

  /* ======================= 塚原卜傳〈留在沙洲上的人〉 ======================= */
  story('bokuden', '留在沙洲上的人', '以前被丟在沙洲上的浪人，帶了一群人堵住渡口，說要等塚原卜傳。',
    [...G.LN('340_dojo_events.31'), ifp('shion', '老爺爺。那天，後來有人去接他嗎？'), ...G.LN('340_dojo_events.32')], [
      scn('W_R02_02', '去歸帆灣，把渡口的人勸開', S => { pre('nobushi', 'sanzoku', 'kengo', 'bandit_leader', 'bandit_knife'); let fought = 0; const p0 = near(1420, 690, 160); if (H.x < 1100) { H.x = p0[0]; H.y = p0[1]; H.face = -1; SC.snapCam && SC.snapCam(); } const h = fol(S, 'bokuden'), zo = S.who('n_sohachi', '宗八', 1290, 670, { face: 1 }); S.here('浪人', '年輕浪人', '浪人頭');
        const G1 = [['kengo', 1020, 640], ['nobushi', 996, 706], ['sanzoku', 1040, 584]].map(([t, x, y]) => foe(S, t, x, y, { face: 1 })), pot = S.prop(OBJ('big_pot_empty'), 1086, 612, { wk: 0.62 });
        const yg = S.who('n_t_human_clerk', '年輕浪人', 730, 650, { pid: 'res_ronin_jp', face: 1 }), ysw = carry(S, yg, OBJ('long_sword'), 0.17, 0.18, 0.06), 年 = W('young_ronin', 'res_ronin_jp');
        const G3 = [['bandit_leader', 420, 560], ['nobushi', 372, 516], ['sanzoku', 368, 612]].map(([t, x, y]) => foe(S, t, x, y, { face: 1 })), pass = (x, cb) => { const f = S.every(() => { if (H.x < x) { S.off(f); cb(); } }); };
        const sit = (L, d) => L.forEach((n, i) => S.go(n, n.x + (i - 1) * 16, n.y + (n.y > 660 ? 60 : -46) * (d || 1), () => { n.face = 1; }, 1.3));
        const lay = (T9, P) => T9.map((t, i) => { const q = near(P[i][0], P[i][1], 90); return foe(S, t, q[0], q[1], { lie: 1, face: i % 2 ? 1 : -1 }); });
        S.later(20, () => { S.cam((H.x + 1290) / 2, 640); S.say(G.LN('340_dojo_events.33'), () => { S.cam(); pass(1190, one); }); });
        /* 卜傳先往前走，看得出要往哪裡去 */
        const lead = (x, y, th, cb) => { to(S, h, x, y, () => S.face(h, -1), 2.2); S.bub(h, '走吧。', 100); return pass(th, cb); };
        function one() { S.cam(1080, 640); S.say(G.LN('340_dojo_events.34'), () => S.ask(G.LN('340_dojo_events.35'), [['你們多久沒吃飯了？', G.LN('340_dojo_events.36'), 1], ['讓開', [浪('上！')], 2]], v => { S.cam(); if (v === 1) { S.prop(ONI3, 1096, 700, { wk: 0.4 }); sit(G1); return lead(872, 668, 900, two); }
          fought++; const P = G1.map(n => [n.x, n.y]), T9 = G1.map(n => n.pet.type); G1.forEach(S.drop); S.fight('浪人', [{ t: T9, n: 4 }], () => { lay(T9, P); lead(872, 668, 900, two); }); })); }
        function two() { S.cam(790, 640); S.say(G.LN('340_dojo_events.37'), () => S.ask(G.LN('340_dojo_events.38'), [['你的刀拔不出來', G.LN('340_dojo_events.39'), 1], ['那就來吧', G.LN('340_dojo_events.40'), 2]], v => { S.cam(); if (v === 1) { S.walk(yg, 1540, 700, () => { S.gone(yg); ysw.off = 1; S.drop(ysw); }, 1.8); return lead(600, 610, 620, three); }
          fought++; ysw.off = 1; S.drop(ysw); S.gone(yg); S.fight('年輕浪人', [{ t: ['bandit_knife'], n: 0, elite: '年輕浪人', eliteT: 'bandit_knife', eliteSub: '', eliteK: 1.6 }], () => { const n = S.pet('n_t_human_clerk', 740, 640, 1, { rot: 1.45, spdK: 0.1, face: -1 }); S.later(70, () => { run2(n); S.off2(n, 1, null, 6); }); lead(600, 610, 620, three); }); })); }
        function three() { const hp = near(H.x - 40, H.y + 34, 90); to(S, h, 520, 566, () => S.face(h, -1)); S.cam(450, 540); void hp; S.say(G.LN('340_dojo_events.41'), () => { const wait = S.every(() => { if (!h.n || h.n.st === 'walk') return; S.off(wait); pose(S, h, 'kneel'); S.prop(OBJ('long_sword'), h.n.x - 30, h.n.y + 16, { wk: 0.18, rot: 1.5708, base: 0.5 });
          S.later(60, () => S.say(G.LN('340_dojo_events.42'), () => { const b = G3[0]; b.act = 'attack'; b.spdK = 1e-6; b.ph = 150;
            S.later(70, () => S.say(G.LN('340_dojo_events.43'), () => { b.act = 'idle'; b.spdK = 1; b.ph = 0; free(S, h); S.say([...G.LN('340_dojo_events.44'), 卜(fought ? '年輕人，今天你比以前少拔了幾次刀。' : '年輕人，今天你都沒有拔刀。'), ...G.LN('340_dojo_events.45'), ifp('shion', '太好了。這次有人去接他了。'), ifp('kuzuha', '我以前也覺得，丟下他那招很聰明。……我收回。'), ifp('yorimitsu', '低頭比拔刀需要力氣。'), ifp('enno', '前鬼，你看。活到那個年紀，還肯跪下來。')], () => { pick9('bokuden', fought + 1); S.cam(); G3.slice(1).forEach(n => S.off2(n, 1, null, 4)); S.later(80, () => S.end()); }); })); })); }); }); }
        void pot; })]);

  /* ======================= 伊東一刀齋〈瓶割刀〉 ======================= */
  const UT = 'n_kg_tenzen', UZ = 'n_ek_zenki';
  story('ittosai', '瓶割刀', '善鬼要跟典膳再比一次。贏的人，一刀流就歸他。',
    G.LN('340_dojo_events.46'), [
      scn('W_R04_05', '去雷鳴高原，當見證人', S => { pre('nobushi', 'bushi', 'kengo', 'yaribushi', UZ); const d = dirIn(), cx = 836 + d * 120, t0 = S.who(UT, '神子上典膳', cx + d * 30, 650, { face: -d }), rx = cx + d * 210, rock = S.pet('n_kg_ittosai_rest', rx, 506, 1.047, { act: 'idle', face: 1 }); S.prop(OBJ('two_sake_jars'), rx + 118, 512, { wk: 0.36 }); S.here('浪人', '伊東一刀齋');
        come(S, cx + d * 30, 650, 3.0, () => { S.cam(cx + d * 100, 575); S.say(G.LN('340_dojo_events.47'), () => { const z0 = S.who(UZ, '小野善鬼', cx + d * 480, 700, { face: -d }); S.walk(z0, cx + d * 150, 665, () => { S.face(z0, -d); S.face(t0, d); S.say(G.LN('340_dojo_events.48'), () => {
          const gang = ['nobushi', 'kengo', 'bushi', 'kengo'].map((t, i) => { const n = foe(S, t, cx + d * (520 + i * 40), 640 + (i % 2) * 80, { face: -d }); S.go(n, cx + d * (280 + i * 46), 640 + (i % 2) * 70, null, 2.2); return n; }); S.later(95, () => S.say(G.LN('340_dojo_events.49'), () => { S.cam(); gang.forEach(S.drop); const back = allies(S, [{ h: t0, u: UT, n: '神子上典膳' }, { h: z0, u: UZ, n: '小野善鬼' }]);
            S.fight('討債的浪人', [{ t: ['nobushi', 'kengo'], n: 4 }, { t: ['nobushi', 'bushi'], n: 5 }, { t: ['kengo', 'yaribushi', 'nobushi'], n: 5 }], () => { const [t, z] = back(); let k = 0; const ok = () => { if (++k === 2) talk(t, z); }; to(S, t, cx - d * 52, 655, () => { S.face(t, d); ok(); }, 2.2); to(S, z, cx + d * 52, 655, () => { S.face(z, -d); ok(); }, 2.2); }); })); }); }, 2.0); }); }, [rx, 560, 2.6]);
        function talk(t, z) { stand(S, cx - d * 170, 690, d); S.cam(cx + d * 60, 585); S.say(G.LN('340_dojo_events.50'), () => { S.face(z, d); S.later(26, () => S.ask(G.LN('340_dojo_events.51'), [['開始', [], 1], ['善鬼，看前面', [], 2]], v => { pick9('ittosai', v);
            const end9 = () => { S.walk(t, cx - d * 10, 661, () => { S.face(t, d); S.do(t, 'atk1'); S.later(16, () => { freeze(S, t, 'atk1', 2); S.face(z, -d); clash(S, t, z, 1); S.later(34, () => S.say(v === 1 ? G.LN('340_dojo_events.52') : G.LN('340_dojo_events.53'), () => { thaw(S, t); S.face(z, d); after(t, z); })); }); }, 6); };
            if (v === 1) return S.later(20, end9); S.face(z, -d); S.later(24, () => S.say(G.LN('340_dojo_events.54'), () => { let i = 0; const go = () => { if (i >= 4) return S.later(26, end9); S.do(i % 2 ? t : z, ['atk2', 'atk1', 'atk3', 'atk1'][i]); S.later(16, () => { clash(S, t, z); }); i++; S.later(34, go); }; go(); })); })); }); }
        function after(t, z) { S.say(G.LN('340_dojo_events.55'), () => { S.cam(cx + d * 120, 560); once1(rock, 'wake'); S.later(90, () => S.say(G.LN('340_dojo_events.56'), () => S.walk(z, rx - d * 60, 528, () => { S.face(z, d); S.prop(OBJ('long_sword'), rx + d * 60, 514, { wk: 0.19, rot: 1.5708, base: 0.5, bob: -0.2 * HK(512) });
          S.later(26, () => S.say(G.LN('340_dojo_events.57'), () => S.walk(z, cx + d * 330, 665, () => { S.say([善('……改天。'), ifp('shiro', '他走的時候，腳步比來的時候輕。'), ifp('kuzuha', '他剛才明明就跟典膳配合得很好……'), ifp('ibaraki', '我記過他的臉。……今天這張，跟上次不一樣。'), ifp('takemikazuchi', '刀還了，人也回來了一半。')], () => { S.cam(); S.walk(z, cx + d * 600, 700, () => S.gone(z), 1.6); S.later(110, () => S.end()); }); }, 1.5))); }, 1.6))); }); } })]);

  /* ======================= 東郷重位〈早上的叫聲〉 ======================= */
  story('togo', '早上的叫聲', '炭里的坡上，每天天還沒亮就有可怕的叫聲。大家不敢出門挑炭。',
    G.LN('340_dojo_events.58'), [
      scn('W_R05_06', '去工匠坡，找出那些叫聲', S => { pre('amanojaku', 'n_dj_onizuka'); const 天 = W('天邪鬼'), h = fol(S, 'togo'); S.here('天邪鬼'); G.MAPFX.go('a');
        const P = [[250, 640], [836, 566], [1420, 640]].sort((a, b) => Math.abs(a[0] - H.x) - Math.abs(b[0] - H.x)), E = [{ p: P[0], t: '喝啊啊啊啊——啊——啊——' }, { p: P[1], t: '喝、喝啊……咳咳咳！' }, { p: P[2], t: '喝啊啊啊——嘻。' }];
        S.prop(OBJ('lumber_stack'), E[1].p[0], E[1].p[1] + 12, { wk: 1.1 }); const oz = S.who('n_dj_onizuka', '鬼塚', E[1].p[0] + 8, E[1].p[1] - 14, { face: -1 }), C = E[2].p, coal = [[-62, 0, 0], [0, 1, 0], [62, 0, 0], [-31, 2, 24], [31, 2, 24], [0, 3, 48]].map(([a, b, z]) => S.prop(OBJ('iron_heap'), C[0] + a, C[1] + b, { wk: 0.8, bob: -z })); let oni = 0, left = [0, 1, 2]; void coal;
        S.hush(true); S.later(16, () => S.say(G.LN('340_dojo_events.59'))); let bt = 0; const bf = S.every(() => { if (bt++ % 130 === 40) { const L = left; if (!L.length) return; const e = E[L[Math.floor(bt / 130) % L.length]]; bub(e.p[0], e.p[1] - 30, e.t, 120); } });
        const mk = (i, f) => S.pt('e' + i, E[i].p[0] + (i === 1 ? -50 : i === 2 ? -Math.sign(C[0] - 836) * 80 : 0), E[i].p[1] + 26, '叫聲', () => { S.rm('e' + i); left = left.filter(x => x !== i); f(); }, { obj: null });
        mk(0, () => S.say(G.LN('340_dojo_events.60'))); mk(1, () => meet()); mk(2, () => { S.off(bf); S.rm('e0'); S.rm('e1'); fake(); });
        function meet(cb) { oni = 1; S.act(oz, n => { n.x = E[1].p[0] - 66; n.y = E[1].p[1] + 30; n.face = H.x < n.x ? -1 : 1; }); S.later(4, () => S.say(G.LN('340_dojo_events.61'), () => { S.follow(oz, true); cb && cb(); })); }
        function fake() { const L = [0, 1, 2, 3].map(i => { const n = foe(S, 'amanojaku', C[0] + [-70, 74, -28, 40][i], C[1] + [24, 20, 34, 40][i], { face: H.x < C[0] ? -1 : 1, hop: 2 }); S.smoke(n.x, n.y, 1); return n; }); S.cam(C[0], C[1] - 60); S.later(26, () => S.say(G.LN('340_dojo_events.62'), () => { S.cam(); L.forEach(S.drop); const back = allies(S, [K1(h, 'togo')]); S.follow(oz, false);
          S.fight('天邪鬼', [{ t: ['amanojaku'], n: 5 }, { t: ['amanojaku'], n: 6 }], () => { const [h2] = back(), dx = H.x < C[0] ? -1 : 1, b = S.pet('amanojaku', C[0], C[1] + 6, kOf('amanojaku', 1.55), { face: dx, z: 66 }), s3 = [0, 1, 2].map(i => foe(S, 'amanojaku', C[0] + [-86, 90, 60][i], C[1] + [20, 26, -14][i], { face: dx })); const go2 = () => { S.cam(C[0] + dx * 60, C[1] - 60); to(S, h2, C[0] + dx * 170, C[1] + 34, () => S.face(h2, -dx), 2.4); S.follow(oz, false); S.walk(oz, C[0] + dx * 226, C[1] + 58, () => S.face(oz, -dx), 2.6); S.later(60, () => S.ask(G.LN('340_dojo_events.63'), [['鬼塚，你來喊', [], 1], ['東郷，交給你', [], 2]], v => { pick9('togo', v);
              const roll = () => { G.MAPFX.go('d'); b.act = 'hit'; let t = 0; const f = S.every(() => { t++; b.rot = (b.rot || 0) + 0.24; b.z = Math.max(0, (b.z || 0) - 2.2); b.x -= dx * -1.6; b.y += 0.5; for (const n of s3) { n.rot = (n.rot || 0) - 0.2; n.x -= dx * 1.2; } if (t > 46) { S.off(f); for (const n of [b, ...s3]) { S.smoke(n.x, n.y, 1); S.drop(n); } S.later(40, () => tail(h2)); } }); };
              if (v === 1) { S.do(oz, 'skill'); S.later(16, () => S.say(G.LN('340_dojo_events.64'), roll)); }
              else { S.do(h2, 'tonbo'); S.say(G.LN('340_dojo_events.65'), () => { const n = h2.n || H; elx('howl', n.x, n.y - HK(n.y) * 0.8, 50); QS.play('x2_core', 'fx_dust', { x: n.x, y: n.y, size: HK(n.y) * 2.2, by: 'w', tpf: 3, a: 0.7, layer: 'g' }); SC.shake = 12; S.later(20, () => S.say(G.LN('340_dojo_events.66'), roll)); }); } })); }; if (oni) go2(); else meet(go2); }); })); }
        function tail(h2) { S.cam(); const x0 = near(H.x + dirIn() * -260, H.y - 20, 160), m = S.who('n_t_human_carrier', '炭里的人', x0[0], x0[1], { face: 1 }), a = near(H.x - 80, H.y - 14, 120); S.walk(m, a[0], a[1], () => { S.face(m, 1); to(S, h2, H.x + 60, H.y - 10, () => { S.face(h2, -1); S.say(G.LN('340_dojo_events.67'), () => { carry(S, h2, OBJ('travel_bundle'), 0.34, -0.2, 0.42, { z: -1 });
          S.later(10, () => { S.walk(h2, h2.n ? h2.n.x + 10 : H.x, 838, () => S.gone(h2), 1.2); S.later(50, () => S.say([...G.LN('340_dojo_events.68'), ifp('hayate', '我的耳朵……還在嗡嗡叫。'), ifp('shiro', '下次要喊之前，先講一聲。'), ifp('takemikazuchi', '好聲音。那個小個子，不錯。'), ifp('enno', '後鬼躲到我背後去了。')], () => S.later(60, () => S.end()))); }); }); }, 2.4); }, 2.2); } })]);

  /* ======================= 柳生石舟齋〈還了九戶〉 ======================= */
  story('sekishusai', '還了九戶', '以前的山賊頭，現在是村長。捕快帶著名冊來抓他。',
    G.LN('340_dojo_events.69'), [
      scn('W_R06_06', '去松林山坡，攔住捕快', S => { pre('yaribushi', 'bushi'); const VP = 'res_bandit_jp', 村 = W('village_chief', VP), 捕 = W('constable_head', 'res_constable_jp'), 門 = W('behind_door'), h = fol(S, 'sekishusai'); S.here('門裡的人', '捕快');
        S.prop(CMP('granary'), 1190, 512, { wk: 2.0 }); S.prop(OBJ('small_huts'), 930, 498, { wk: 2.6 }); S.prop(OBJ('rice_rack'), 1370, 520, { wk: 1.5 }); const HX = 262; S.prop(OBJ('long_hut'), HX, 506, { wk: 2.9 });
        const cap = S.who('n_t_human_guard', '捕快頭', 836, 640, { pid: 'res_constable_jp', face: 1 }), C = [[780, 590], [776, 650], [782, 712], [726, 616], [722, 684]].map(([x, y]) => foe(S, 'yaribushi', x, y, { face: 1 }));
        const V = [['n_t_human_carrier', 1010, 620], ['n_t_human_townswoman', 1046, 668], ['n_p_heihachi', 1006, 706]].map(([u, x, y], i) => { const n = S.who(u, i ? '' : '村民', x, y, { face: -1 }); carry(S, n, OBJ('hoe'), 0.42, 0.2, 0.12); return n; }), boss = S.who('n_jinzo', '村長', 1120, 640, { pid: VP, face: -1 }), hoe = carry(S, boss, OBJ('hoe'), 0.44, 0.24, 0.12);
        come(S, 880, 650, 3.6, () => { S.cam(910, 590); S.say(G.LN('340_dojo_events.70'), () => { S.cam(); C.forEach(S.drop); S.act(cap, n => { n.x = -900; }); V.concat([boss]).forEach((n, i) => S.walk(n, 1180 + i * 46, 580 + (i % 2) * 40, () => S.face(n, -1), 2.4)); const back = allies(S, [K1(h, 'sekishusai')]);
          S.fight('捕快', [{ t: ['yaribushi'], n: 4 }, { t: ['yaribushi'], n: 4, elite: '捕快頭', eliteT: 'bushi', eliteSub: '', eliteK: 3 }], () => { const [h2] = back(), D = [[760, 610], [716, 668], [772, 716], [690, 596]].map(([x, y], i) => foe(S, 'yaribushi', x, y, { lie: 1, face: i % 2 ? 1 : -1 })); S.act(cap, n => { n.x = 850; n.y = 664; n.face = 1; }); S.cam(900, 600); to(S, h2, 880, 700, () => S.face(h2, 1), 2.2);
            S.say([村('夠了！都住手！')], () => { S.walk(boss, 948, 650, () => { drop9(S, hoe, 990, 668, 1.4); freeze(S, boss, 'calm_ox', 1); D.forEach(run2); S.later(26, () => S.say([...G.LN('340_dojo_events.71'), 村('我跟你們走。別為了我打架。')], () => S.ask(G.LN('340_dojo_events.72'), [['請捕快看糧倉', [], 1], ['問村長：你想怎麼做？', [], 2]], v => { pick9('sekishusai', v); { const kk = HK(562); for (let i = 0; i < 9; i++) { const c9 = i % 3, r9 = Math.floor(i / 3), x = 1096 + (c9 - 1) * 0.52 * kk, y = 562 - (2 - r9) * 0.02, z = r9 * 0.36 * kk; S.prop(OBJ('rice_bag'), x, y + i * 0.1, { wk: 0.56, bob: -z }); S.prop(OBJ('name_paper'), x, y + i * 0.1 + 0.05, { wk: 0.17, bob: -z - 0.09 * kk }); } }
              const L1 = [...G.LN('340_dojo_events.73'), 村('一戶搬走了，找不到。一戶就在坡下。他們不肯開門。'), ...G.LN('340_dojo_events.74')]; S.cam(1090, 540); S.later(40, () => S.say(v === 1 ? [...G.LN('340_dojo_events.75'), 村('我搶過的人家。一共十一戶。秋天收了米，一戶一戶還。還了九戶。')] : [村('我搶過十一戶人家。米還了九戶。剩下的還完，我自己去兩岸城。不用你們來抓。'), ...G.LN('340_dojo_events.76')], () => { S.cam(900, 600); S.later(20, () => S.say(L1, () => door(h2))); })); }))); }, 2.0); }); }); }); });
        function door(h2) { S.cam(); thaw(S, boss); const bag = carry(S, boss, OBJ('rice_bag'), 0.5, -0.2, 0.62, { z: 2 }); S.walk(boss, HX + 40, 560, () => S.face(boss, -1), 1.7); to(S, h2, HX + 190, 612, () => S.face(h2, -1), 1.7); S.walk(cap, HX + 250, 580, () => S.face(cap, -1), 1.6); S.pt('house', HX + 96, 584, '坡下的人家', () => {}, { obj: null }); come(S, HX + 100, 594, 2.6, () => { S.rm('house'); const f = S.every(() => { if (!boss.n || boss.n.st === 'walk') return; S.off(f); S.cam(HX + 90, 530); S.say(G.LN('340_dojo_events.77'), () => { drop9(S, bag, HX + 6, 548); S.later(24, () => S.say([村('米，我放在門口。'), ...G.LN('340_dojo_events.78')], () => { freeze(S, boss, 'place_board', 1); rain(S, true); S.later(150, () => S.say(G.LN('340_dojo_events.79'), () => {
          let t = 0; const g = S.every(() => { t++; bag.x += (HX - 8 - bag.x) * 0.05; bag.y -= 0.32; bag.a = t > 60 ? Math.max(0, 1 - (t - 60) / 40) : 1; if (t > 104) { S.off(g); S.drop(bag); S.say([...G.LN('340_dojo_events.80'), act(() => { thaw(S, boss); S.face(boss, 1); }), 村('……他收了。'), ...G.LN('340_dojo_events.81'), 村('我知道。明年我再來。'), ...G.LN('340_dojo_events.82'),
            ifp('ibaraki', '要是有人這樣來敲我的門，我會罵他。然後把米收下。'), ifp('yorimitsu', '我以前，只會問他是不是山賊。'), ifp('shion', '那隻手，拖米袋的時候很小心。'), ifp('shiro', '十一戶，他每個名字都記得。')], () => { S.cam(); S.walk(cap, HX + 620, 640, null, 1.5); S.later(110, () => S.end()); }); } }); })); })); }); }); }); } })]);

  /* ======================= 佐佐木小次郎〈這次不要遲到〉 ======================= */
  const MR = 'n_kg_musashi_rest';
  /* 吉岡一門：柿色羽織的劍士（浪人劍士的換色圖），第一次用到才登記 */
  const yoshi = () => { const E = G.ENEMY_IDX; if (E && E.kengo && !E.yoshioka) E.yoshioka = Object.assign({}, E.kengo, { pages: ['e_yoshioka_0.webp'] }); pre('yoshioka'); };
  story('kojiro', '這次不要遲到', '小次郎寫了一封信給武藏。只有一件事：這次不要遲到。',
    G.LN('340_dojo_events.83'), [
      scn('W_R08_03', '去紅葉茶屋，把信交給武藏', S => { const p = [430, 606], m = S.pet(MR, p[0], p[1], 1, { act: 'paint', face: 1 }); S.here('宮本武藏'); [[-78, 4, 0.5], [-52, 30, 0.42], [96, 10, 0.46], [70, 34, 0.5], [6, 40, 0.4], [-104, 26, 0.38], [118, 32, 0.36], [32, 48, 0.44]].forEach(([a, b, w], i) => S.prop(OBJ('torn_receipt'), p[0] + a, p[1] + b, { wk: w * 0.8, face: i % 2 ? 1 : -1 }));
        come(S, p[0], p[1], 2.8, () => { S.cam(p[0] + 40, p[1] - 50); H.face = H.x < p[0] ? 1 : -1; S.say(G.LN('340_dojo_events.84'), () => { once1(m, 'idle'); S.say(G.LN('340_dojo_events.85'), () => S.ask(G.LN('340_dojo_events.86'), [['我去叫你', [], 1], ['你自己想辦法', [], 2]], v => { pick9('kojiro', v); S.cam(); S.later(30, () => S.end()); })); }); }); }),
      scn('W_R02_02', '三天後的日出，去歸帆灣', S => { yoshi(); const v = ks('kojiro').af || 1, 吉 = W('yoshioka_man'); G.MAPFX.go('n'); S.prop(OBJ('tide_rocks'), 1330, 560, { wk: 2.0 }); S.here('吉岡門人');
        const c = [820, 640]; let mu = null, sit = null; const p0 = near(700, 700, 160); H.x = p0[0]; H.y = p0[1]; H.face = 1; SC.snapCam && SC.snapCam(); S.hush(true);
        if (v === 1) mu = S.who(UN.musashi, KN.musashi, 650, 690, { face: 1 }); else { sit = S.pet(MR, c[0], c[1], 1, { act: 'idle', face: 1 }); S.here('宮本武藏'); }
        S.later(24, () => { S.cam(c[0], c[1] - 40); const beg = v === 1 ? G.LN('340_dojo_events.87') : G.LN('340_dojo_events.88'); if (mu) S.walk(mu, c[0], c[1], () => S.face(mu, 1), 1.4); S.later(v === 1 ? 70 : 10, () => S.say(beg, () => { if (sit) { S.drop(sit); mu = S.who(UN.musashi, KN.musashi, c[0], c[1], { face: 1 }); }
          const ko = S.who(UN.kojiro, KN.kojiro, 1540, 660, { face: -1 }); G.MAPFX.go('a'); S.cam(1000, 600); S.walk(ko, 1010, 640, () => { S.face(ko, -1); S.say(G.LN('340_dojo_events.89'), () => { const G5 = [0, 1, 2, 3, 4].map(i => { const n = foe(S, 'yoshioka', 1330 + (i % 2) * 40, 548 + i * 4, { face: -1 }); S.go(n, 1190 + (i % 3) * 58, 580 + i * 34, null, 1.9); return n; }); S.cam(1130, 590); S.later(90, () => S.say(G.LN('340_dojo_events.90'), () => { S.cam(); G5.forEach(S.drop); const back = allies(S, [K1(ko, 'kojiro'), K1(mu, 'musashi')]);
            S.fight('吉岡門人', [{ t: ['yoshioka'], n: 4 }, { t: ['yoshioka'], n: 5 }, { t: ['yoshioka'], n: 6 }], () => { const [k, m] = back(); black(S, () => { G.MAPFX.go('d'); SKY.bk = 1; for (const [h, x, f] of [[k, 906, -1], [m, 770, 1]]) S.act(h, n => { n.x = x; n.y = 640; n.face = f; }); H.x = 610; H.y = 720; H.face = 1; S.cam(838, 590); }, () => duel(k, m)); }); })); }); }, 1.7); })); });
        function duel(k, m) { stand(S, 640, 706, 1); const go = () => S.say(G.LN('340_dojo_events.91'), () => S.ask(G.LN('340_dojo_events.92'), [['開始', [], 1]], () => { S.later(20, () => { S.walk(k, 882, 640, null, 5); S.walk(m, 796, 640, null, 5); S.later(14, () => { S.face(k, -1); S.face(m, 1); S.do(k, 'tsubame'); S.do(m, 'nito_x'); if (k.n) { k.n.kid = 'kojiro'; KD.U.V(k.n, 'dn'); } S.later(22, () => clash(S, k, m)); S.later(44, () => { if (k.n) KD.U.V(k.n, 'up'); freeze(S, k, 'tsubame', 7); freeze(S, m, 'atk1', 4); clash(S, k, m, 1); }); S.later(96, () => S.say(G.LN('340_dojo_events.93'), () => { thaw(S, k); thaw(S, m); S.later(26, () => S.say(G.LN('340_dojo_events.94'), () => { S.prop(ONI3, 838, 668, { wk: 0.46 }); S.later(16, () => S.say([...G.LN('340_dojo_events.95'), ifp('shion', '他們兩個，剛才一起看日出耶。'), ifp('hayate', '第二刀真的比上次快。我有在數。'), ifp('kuzuha', '三個飯糰……他連你的份都算進去了。'), ifp('takemikazuchi', '平手。這種平手，很難得。')], () => { stand(S); S.later(60, () => S.end()); })); })); })); }); }); }));
          go(); } })]);
  T.kojiro.pre = () => won('musashi');

  /* ======================= 宮本武藏〈畫到一半〉 ======================= */
  story('musashi', '畫到一半', '武藏想畫人。可是他畫的人，每個都像要砍人。',
    G.LN('340_dojo_events.96'), [
      scn('W_R08_04', '去山路宿場，幫忙顧那鍋飯', S => { pre('gaki', 'n_oni_child'); const h = fol(S, 'musashi'), 老 = W('post_owner'), 鬼 = W('oni_child'), raid = Q.choice('c8_feast') === 'raid', c = [836, 664], pot = S.prop(OBJ('big_pot'), c[0], c[1], { wk: 1.0 }), ow = S.who('n_sakubei', '宿場的老闆', c[0] + 96, c[1] - 26, { face: -1 }); S.here('小餓鬼');
        const kid = S.who('n_oni_child', '鬼族的孩子', raid ? 1420 : 1010, raid ? 610 : 700, { pid: 'oni_child', face: -1 }), E = [['n_t_human_carrier', 690, 640], ['n_t_human_townswoman', 706, 712], ['n_oni_uncle', 996, 640]].map(([u, x, y]) => S.who(u, '', x, y, { face: x < c[0] ? 1 : -1 })); void pot;
        come(S, c[0], c[1], 3.0, () => { S.cam(c[0], c[1] - 50); S.say(G.LN('340_dojo_events.97'), () => { const nx = () => S.say(G.LN('340_dojo_events.98'), () => { S.cam(); const back = allies(S, [K1(h, 'musashi')]); [ow, kid].concat(E).forEach((n, i) => S.walk(n, 640 + i * 78, 580, () => S.face(n, 1), 2.4));
          const g = n => ({ p: [c[0], c[1]], caster: false, title: '守住大鍋', sub: '', barLabel: '大鍋', guard: 1, hitDmg: 4, wave: { foes: ['gaki'], n }, dist: 340, keepHero: 1, sigil: false, aura: false, inflow: false, shards: false, marks: [], fin: 'plain', doneTitle: '', lines: { hit: '鍋子要翻了！', near: '餓鬼靠近鍋子了！' }, failTitle: '鍋子被搬走了' });
          S.guard(g(5), () => S.guard(g(6), () => { const [m] = back(); to(S, m, c[0] - 110, c[1] + 20, () => S.face(m, 1), 2.2); const s = S.pet('gaki', c[0] + 76, c[1] + 26, kOf('gaki', 0.6), { face: -1, spdK: 0.6 }); S.here('小餓鬼'); S.cam(c[0], c[1] - 40); S.later(50, () => S.ask(G.LN('340_dojo_events.99'), [['分牠一個飯糰', [], 1], ['看武藏怎麼做', [], 2]], v => { pick9('musashi', v);
            const eat = () => { S.prop('a/ic2/gift_onigiri.webp', s.x - 34, s.y + 8, { wk: 0.36 }); s.hop = 3; S.later(26, () => S.say(v === 1 ? G.LN('340_dojo_events.100') : G.LN('340_dojo_events.101'), () => black(S, () => { S.gone(m); dinner(); }, () => {}))); };
            if (v === 1) eat(); else S.walk(m, s.x - 62, s.y + 12, () => { S.face(m, 1); eat(); }, 1.6); })); })); });
          if (!raid) return nx(); S.cam(1180, 600); S.later(30, () => S.say(G.LN('340_dojo_events.102'), () => { S.cam(); S.walk(kid, 1010, 700, () => nx(), 1.8); })); }); });
        function dinner() { const tr = [1212, 598], P = S.pet(MR, tr[0], tr[1], 1, { act: 'paint', face: -1 }); S.prop(OBJ('banquet_guest_table'), c[0] - 4, c[1] + 66, { wk: 1.0 }); const at = (n, x, y, f) => S.act(n, q => { q.x = x; q.y = y; q.face = f; q.st = 'idle'; }); at(ow, c[0] + 96, c[1] - 20, -1); at(E[0], c[0] - 120, c[1] + 30, 1); at(E[1], c[0] - 92, c[1] + 84, 1); at(E[2], c[0] + 118, c[1] + 60, -1); at(kid, c[0] + 74, c[1] + 96, -1); pose(S, kid, 'eat'); S.cam(1070, 650);
          S.later(80, () => S.say(G.LN('340_dojo_events.103'), () => { free(S, kid); S.walk(kid, tr[0] - 96, tr[1] + 16, () => { S.face(kid, 1); S.cam(tr[0] - 60, tr[1] - 50); S.say([...G.LN('340_dojo_events.104'), act(() => { P.spdK = 1e-6; P.ph = 0; }), ...G.LN('340_dojo_events.105')], () => black(S, () => { S.drop(P); S.prop(OBJ('musashi_scroll'), tr[0], tr[1] + 4, { wk: 1.05 }); at(kid, c[0] + 74, c[1] + 96, -1); pose(S, kid, 'eat'); const m = S.pet(MR, c[0] + 150, c[1] + 104, 1, { act: 'idle', face: -1 }); void m; S.act(E[2], q => { q.x = c[0] + 40; q.y = c[1] - 40; }); }, () => S.say(G.LN('340_dojo_events.106'), () => { S.cam(); S.hush(true);
            S.pt('pic', tr[0], tr[1] + 34, '一張紙', () => { S.rm('pic'); S.cam(tr[0], tr[1] - 40); S.say(G.LN('340_dojo_events.107'), () => { S.cam(c[0] + 100, c[1] + 20); S.later(50, () => S.say([...G.LN('340_dojo_events.108'), ifp('ibaraki', '他把那孩子的角，畫得很仔細。'), ifp('shiro', '畫到一半跑去吃飯。我喜歡。'), ifp('kuzuha', '這張他沒有撕掉耶。'), ifp('yorimitsu', '人跟鬼，同一鍋飯。……以前我不信。')], () => S.later(50, () => { S.cam(); S.end(); }))); }); }, { obj: null }); }))); }, 1.7); })); } })]);
  T.musashi.pre = () => fin9('kojiro');

  /* ======================= 上泉信綱〈免許皆傳那天〉 ======================= */
  story('nobutsuna', '免許皆傳那天', '免許皆傳那天，上泉信綱來了。外面卻有人在喊救命。', [], [
      scn('W_R07_02', '去河港糧倉，救出那個孩子', S => { pre('n_dj_shinpachi', 'n_t_human_guard'); const D = [474, 506], FP = 'res_farmer_jp', h = fol(S, 'nobutsuna'), sh = S.who('n_dj_shinpachi', '新八', near(H.x - (H.face || 1) * 110, H.y + 26, 120)[0], H.y + 26, { face: H.face }); S.follow(sh, false); S.here('裡面的男人', '男人', '巡檢'); sky(S);
        const CR = [['n_t_human_townswoman', 566, 566, '孩子的娘'], ['n_t_human_carrier', 600, 612, ''], ['n_p_heihachi', 632, 560, ''], ['n_t_human_elder', 668, 604, '']].map(([u, x, y, n]) => S.who(u, n, x, y, { face: -1 })); let sw9 = null;
        come(S, D[0] + 60, 580, 3.4, () => { S.cam(D[0] + 60, 540); S.walk(sh, 640, 660, () => S.face(sh, -1), 2.2); to(S, h, 610, 650, () => S.face(h, -1)); S.say([...G.LN('340_dojo_events.109'), say('granary_man', '不要過來！誰帶刀進來，我就動手！', FP)], () => ask1()); });
        const ask1 = () => S.ask(G.LN('340_dojo_events.110'), [['踢開門衝進去', [], 1], ['帶著刀，慢慢走進去', [], 2], ['把刀交給上泉信綱', [], 3]], v => { if (v === 1) { SC.shake = 4; return S.say(G.LN('340_dojo_events.111'), ask1); } if (v === 2) return S.say([say('granary_man', '刀！我看到刀了！退後！', FP), ...G.LN('340_dojo_events.112')], ask1);
            sw9 = carry(S, h, OBJ('long_sword'), 0.18, 0.2, 0.18); S.later(14, () => S.say(G.LN('340_dojo_events.113'), () => S.walk(sh, 560, 610, () => S.say(G.LN('340_dojo_events.114'), () => S.say(G.LN('340_dojo_events.115'), inside)), 3))); });
        function inside() { let man = null, kid = null, on1 = null; const I = [];
          S.onEnd(() => { QS.dim = 0; }); black(S, () => { SKY.vig = 0.85; QS.dim = 1; for (const n of CR.concat([h, sh])) S.act(n, q => { q._x9 = q.x; q.x = -3000; }); if (sw9) sw9.off = 1, sw9.x = -3000; I.push(S.prop(OBJ('carrier_rice'), 1180, 540, { wk: 1.15 }), S.prop(OBJ('carrier_rice'), 1560, 548, { wk: 1.2 }), S.prop(OBJ('carrier_rice'), 1130, 610, { wk: 1.2 }), S.prop(OBJ('straw_heap'), 1590, 620, { wk: 1.0 })); man = S.who('n_p_gohei', '男人', 1452, 552, { pid: FP, face: -1 }); kid = S.who('n_yuzukichi', '孩子', 1426, 564, { face: -1 }); on1 = S.prop(OBJ('relic_blade'), 1432, 558, { wk: 0.12, rot: 1.2, base: 0.5, bob: -46 }); stand(S, 1290, 576, 1); S.cam(1390, 505); }, () => S.say([...G.LN('340_dojo_events.116'), say('grave_man', '……放在地上！退後！', FP), ...G.LN('340_dojo_events.117')], () => { const o = [S.prop('a/ic2/gift_onigiri.webp', 1356, 578, { wk: 0.34 }), S.prop('a/ic2/gift_onigiri.webp', 1388, 586, { wk: 0.34 })];
            S.later(30, () => { on1.x += 36; on1.bob = -26; S.act(kid, n => { n.x -= 26; }); S.say(G.LN('340_dojo_events.118'), () => S.ask(G.LN('340_dojo_events.119'), [['抓住他的手', [], 1], ['等他吃完', [], 2]], v => { pick9('nobutsuna', v); if (v === 1) { stand(S, 1402, 576, 1); drop9(S, on1, 1482, 572, 1.5); SC.shake = 2; } S.later(20, () => { if (v === 2) { o[1].gone = 1; S.drop(o[1]); drop9(S, on1, 1362, 562, 1.5); }
              S.say(v === 1 ? G.LN('340_dojo_events.120') : G.LN('340_dojo_events.121'), () => S.say([say('grave_man', '……我的田被水沖掉了。我去問要找誰，每個人都叫我明天再來。', FP), say('grave_man', '我去了二十幾天。……我只是想要有人聽我講完。', FP)], () => { let pt = null; black(S, () => { SKY.vig = 0; QS.dim = 0; I.concat(o, [on1]).forEach(S.drop); for (const n of CR.concat([h, sh])) S.act(n, q => { q.x = q._x9 || q.x; }); if (sw9) sw9.off = 0; stand(S, 500, 590, 1); S.act(man, n => { n.x = 560; n.y = 566; n.face = 1; }); S.act(kid, n => { n.x = 520; n.y = 580; }); pt = S.who('n_t_human_guard', '巡檢', 606, 566, { face: -1 }); S.cam(580, 540); }, () => { S.say(G.LN('340_dojo_events.122'), () => { S.walk(man, 1180, 640, null, 1.3); S.walk(pt, 1130, 646, null, 1.3); S.walk(kid, CR[0].n ? CR[0].n.x - 26 : 546, CR[0].n ? CR[0].n.y + 6 : 572, () => S.say(G.LN('340_dojo_events.123'), () => { S.cam(); S.later(70, () => S.end()); }), 3); }); }); })); }); })); }); })); } }),
      scn(DM, '回玄武館', S => { const RS = { '嶽山玄齋': [930, 470, 1], '堅田': [330, 640, 1], '鬼塚': [330, 740, 1], '千鶴': [1330, 640, -1], '新八': [640, 530, 1] }, keep = []; const find = nm => G.NPC.find(n => n && n.name && (n.name === nm || n.name.includes(nm)) && n.x > -900); sky(S, { bk: 1 }); S.hush(true); S.here('玄齋', '堅田', '鬼塚', '千鶴', '新八');
        for (const k in RS) { const n = find(k); if (n) { keep.push([n, n.x, n.y, n.face, n.lock, n.hold]); n.x = RS[k][0]; n.y = RS[k][1]; n.face = RS[k][2]; n.hold = true; } } S.onEnd(() => { for (const [n, x, y, f, l, h] of keep) { n.x = x; n.y = y; n.face = f; n.lock = l; n.hold = h; } });
        const p0 = near(800, 520, 90); H.x = p0[0]; H.y = p0[1]; H.face = 1; const no = S.who(UN.nobutsuna, KN.nobutsuna, 868, 486, { face: -1 }); S.later(20, () => { skyTo({ bk: 0 }); S.cam(860, 450); S.later(40, () => S.say(G.LN('340_dojo_events.124'), () => { const b = S.prop(SHI, 834, 512, { wk: 0.7 }); elx('holy_glint', 834, 488, 40); S.say(G.LN('340_dojo_events.125'), () => { S.drop(b); ks('nobutsuna').gift = 1; dirty(); black(S, () => dine(no), () => talk()); }); })); });
        const EX = {}; function dine(no2) { const seat = { hayashizaki: [596, 572, 1], ittosai: [716, 572, 1], bokuden: [596, 668, 1], togo: [716, 668, 1], sekishusai: [956, 572, -1], kojiro: [1076, 572, -1], nobutsuna: [956, 668, -1] };   /* 矮桌擋住腳＝坐著；拿行禮的第一格（刀收在腰上） */
          for (const k in seat) { const q = seat[k]; EX[k] = k === 'nobutsuna' ? no2 : S.who(UN[k], KN[k], q[0], q[1], { face: q[2] }); S.act(EX[k], n => { n.x = q[0]; n.y = q[1]; n.face = q[2]; }); freeze(S, EX[k], 'bow', 0); S.prop(OBJ('banquet_guest_table'), q[0] + q[2] * 16, q[1] + 6, { wk: 1.0 }); } S.prop(OBJ('banquet_guest_table'), 1060, 674, { wk: 1.0 });
          { const mid = fin9('musashi'); S.pet(MR, mid ? 836 : 1190, mid ? 612 : 700, 1, { act: 'idle', face: mid ? 1 : -1 }); S.here('宮本武藏'); }
          if (fin9('ittosai')) { EX.tz = S.who(UT, '神子上典膳', 790, 548, { face: -1 }); EX.zk = S.who(UZ, '小野善鬼', 836, 846, { face: 1 }); } const PL9 = { '嶽山玄齋': [1076, 668, -1], '堅田': [500, 540, 1], '鬼塚': [656, 516, 1], '千鶴': [1016, 516, -1], '新八': [866, 540, 1] }; for (const k in PL9) { const n = find(k); if (n) { n.x = PL9[k][0]; n.y = PL9[k][1]; n.face = PL9[k][2]; } } stand(S, 836, 706); S.cam(836, 620); }
        function talk() { const F9 = k => fin9(k), A9 = [F9('hayashizaki') ? 甚('阿直也想來。我叫他先把刀收好。') : 甚('恭喜。'), F9('bokuden') ? 卜('我坐那個浪人的船來的。這次他沒有停。') : 卜('玄齋，茶還是太苦。'), 刀('喂！酒呢？')], L = [].concat(F9('togo') ? G.LN('340_dojo_events.126') : G.LN('340_dojo_events.127'), F9('sekishusai') ? G.LN('340_dojo_events.128') : G.LN('340_dojo_events.129'), G.LN('340_dojo_events.130'), F9('kojiro') ? G.LN('340_dojo_events.131') : [], [nar(F9('musashi') ? '（宮本武藏坐在大家中間。）' : '（宮本武藏坐在最角落。）'), ...G.LN('340_dojo_events.132')]), last = () => S.say(L, () => { S.cam(); black(S, () => { S.clear(); S.end(); }, () => {}); }); S.say(A9, () => { if (!F9('ittosai')) return last(); S.say(G.LN('340_dojo_events.133'), () => { S.cam(836, 800); S.later(40, () => S.say(G.LN('340_dojo_events.134'), () => { S.cam(836, 620); S.later(40, last); })); }); }); } })], { auto: 1 });
  const SHI = OBJ('fukuro_shinai');   /* 刀架連袋竹刀一整件，寬 0.7 人高 */
  /* 免許皆傳以後，下一次走進本館 */
  function menkyo() { if (!st().on || st().r < 6 || fin9('nobutsuna') || on9('nobutsuna') || !won('nobutsuna') || G.DLG.active()) return false; QS.scene({ q: { id: 'kg_menkyo', title: '', steps: [] }, map: DM, quiet: false }, S => { S.here('村民', '玄齋', '新八', '鬼塚'); const n = S.who(UN.nobutsuna, KN.nobutsuna, 900, 640, { face: -1 }); void n; const v = S.who('n_t_human_carrier', '村民', 700, 846, { face: 1 }); S.act(v, q => { q.x = -3000; }); S.cam(836, 690); S.later(50, () => S.say(G.LN('340_dojo_events.135'), () => { S.act(v, q => { q.x = 760; q.y = 846; }); S.walk(v, 780, 700, () => S.say(G.LN('340_dojo_events.136'), () => { S.cam(); S.end(); Q.start(qid('nobutsuna')); G.UI.toast('接下任務：' + Q.by[qid('nobutsuna')].title); }), 2.6); })); }); return true; }

  /* ======================= 來訪：三個選項 ======================= */
  const EAT = { hayashizaki: G.LN('340_dojo_events.137'), bokuden: G.LN('340_dojo_events.138'), ittosai: G.LN('340_dojo_events.139'), togo: G.LN('340_dojo_events.140'), sekishusai: G.LN('340_dojo_events.141'), kojiro: G.LN('340_dojo_events.142'), musashi: G.LN('340_dojo_events.143'), nobutsuna: G.LN('340_dojo_events.144') };
  const NEWS = { hayashizaki: G.LN('340_dojo_events.145'), bokuden: G.LN('340_dojo_events.146'), ittosai: G.LN('340_dojo_events.147'), togo: G.LN('340_dojo_events.148'), sekishusai: G.LN('340_dojo_events.149'), kojiro: G.LN('340_dojo_events.150'), musashi: G.LN('340_dojo_events.151'), nobutsuna: G.LN('340_dojo_events.152') };
  const DI = ['普通', '困難', '修羅', '無間'];
  const duel9 = id => G.DLG.start([W(KN[id])(KD.RE[id]), { choice: DI.map((n, i) => ({ label: n, then: [act(() => G.STORY.later(20, () => { if (SC.id !== DM) return; H.x = 700; H.y = 680; H.face = 1; KD.ev.clear && KD.ev.clear(); KD.start(id, { di: i + 1, open: KD.RE[id], onWin: () => { DJ.win(id, i + 1); G.STORY.later(40, () => G.DLG.start([玄('不錯。')])); } }); }))] })).concat([{ label: '算了', then: [] }]) }]);
  const begin = (id, n) => { const t = T[id]; G.DLG.start(t.lines.concat([{ choice: [{ label: '一起去', then: [act(() => { Q.start(qid(id)); G.UI.toast('接下任務：' + Q.by[qid(id)].title); try { Q.build(); } catch (x) {} if (n) G.STORY.later(20, () => G.AMB.remove(n)); })] }, { label: '晚點再說', then: [] }] }])); };
  /* 一起吃飯：兩個人中間擺一張矮桌 */
  const eat9 = (id, n) => QS.scene({ q: { id: 'dj_eat', title: '', steps: [] }, map: DM, quiet: false }, S => { S.here(KN[id], '玄齋', '堅田', '鬼塚', '千鶴', '新八'); const x = (H.x + n.x) / 2, y = Math.max(H.y, n.y) + 8; if (Math.abs(H.x - n.x) < 96) H.x = near(n.x + (H.x < n.x ? -1 : 1) * 96, H.y, 80)[0]; H.face = H.x < n.x ? 1 : -1; n.face = -H.face;
    S.prop(OBJ('banquet_guest_table'), x, y, { wk: 0.95 }); S.later(26, () => S.say(EAT[id], () => { if (id === 'musashi') n.x += n.face * 12; S.later(50, () => S.end()); })); });
  function menu(id, n) { n.face = H.x < n.x ? -1 : 1; if (n.un && n.un.act && n.un.act.talk) { n.act = 'talk'; n.ms = 0; n.st = 'act'; } const can = T[id] && !T[id].auto && won(id) && !fin9(id) && !on9(id) && (!T[id].pre || T[id].pre());
    G.DLG.start([nar('（' + KN[id] + '看了過來。）'), { choice: [{ label: '最近怎麼樣', then: can ? [act(() => G.STORY.later(1, () => begin(id, n)))] : fin9(id) ? NEWS[id] : KD.ev.VISIT[id] }, { label: '一起吃飯', then: [act(() => G.STORY.later(1, () => eat9(id, n)))] }, { label: '過兩招', then: [act(() => G.STORY.later(1, () => duel9(id)))] }, { label: '沒事', then: [] }] }]); }

  /* 還沒打過的人先來一次（不報名字） */
  const strg = () => { const o = st(); return o.strg = o.strg || {}; };
  /* 道場的人先站到戲要的位置，演完放回去 */
  const seats = (S, RS) => { const keep = []; for (const k in RS) { const n = G.NPC.find(q => q && q.name && (q.name === k || q.name.includes(k)) && q.x > -900); if (!n) continue; keep.push([n, n.x, n.y, n.face, n.lock, n.hold]); [n.x, n.y, n.face] = RS[k]; n.hold = true; if (n.st !== 'act') { n.st = 'idle'; n.act = 'idle'; } } S.onEnd(() => { for (const [n, x, y, f, l, h] of keep) { n.x = x; n.y = y; n.face = f; n.lock = l; n.hold = h; } }); };
  function stranger() { const s = strg(), o = st(); if (!o.on || o.r < 0) return false; const k = !s.bokuden && !won('bokuden') && !ks('bokuden').ru ? 'bokuden' : !s.musashi && !won('musashi') && !ks('musashi').ru && o.r >= 1 && (G.SAVE.data.flags.ch5 || G.SAVE.data.flags.ch6) ? 'musashi' : null; if (!k) return false;
    QS.scene({ q: { id: 'dj_strg', title: '', steps: [] }, map: DM, quiet: false }, S => { S.here('鬼塚', '堅田', '新八', '千鶴', '老人', '浪人'); s[k] = 1; dirty();
      if (k === 'bokuden') { S.prop(OBJ('go_board'), 650, 598, { wk: 0.72 }); seats(S, { '鬼塚': [586, 600, 1], '堅田': [714, 600, -1] }); const p = [650, 552], n = S.who(UN.bokuden, '老人', p[0], p[1], { pid: 'kg_bokuden', face: 1 }), 老 = W('old_man|老人', 'kg_bokuden'); const f = S.every(() => { if (!S.near(p[0], p[1], 3.4)) return; S.off(f); S.cam(660, 590); S.say(G.LN('340_dojo_events.153'), () => { S.cam(); S.later(60, () => S.walk(n, 836, 838, () => { S.gone(n); S.later(200, () => S.end()); }, 1.2)); }); }); }
      else { seats(S, { '新八': [756, 742, 1], '千鶴': [930, 738, -1] }); const n = S.who(UN.musashi, '浪人', 836, 790, { pid: 'kg_musashi', face: 1 }), 客 = W('ronin_man', 'kg_musashi'); const f = S.every(() => { if (!S.near(836, 780, 3.4)) return; S.off(f); S.cam(836, 722); S.say(G.LN('340_dojo_events.154'), () => { S.prop('a/ic2/ic_tea_mugicha.webp', 872, 796, { wk: 0.3 }); S.later(70, () => S.say(G.LN('340_dojo_events.155'), () => { S.walk(n, 836, 842, () => S.gone(n), 1.3); S.later(50, () => S.say(G.LN('340_dojo_events.156'), () => { S.cam(); S.later(100, () => S.end()); })); })); }); }); } });
    return true; }

  /* ======================= 之後：地圖上看得到的 ======================= */
  const DECO = QS.DECO; DECO.push({ map: 'W_R02_06', when: () => fin9('hayashizaki'), props: [[OBJ('sword_grave'), 1126, 474, { wk: 0.95 }]], who: [[NAO, '阿直', 1064, 490, ['叔叔種的花活了。我澆的水比較多。'], { face: 1 }]] },
    { map: 'W_R02_02', when: () => fin9('bokuden') && !on9('kojiro'), who: [['n_gd_ferryman', '浪人頭', 470, 528, ['要過河嗎？放心，我不會把你丟在沙洲上。'], { pid: 'res_ronin_boss_jp', face: 1 }]] },
    { map: 'W_R05_01', when: () => fin9('togo'), who: [['n_t_human_carrier', '炭里的人', 1010, 640, ['聽到那一聲，就知道該起床了。'], { face: -1 }]] },
    { map: 'W_R08_04', when: () => fin9('musashi'), props: [[OBJ('musashi_scroll'), 1212, 602, { wk: 1.05 }]] }, { map: DM, when: () => !!ks('nobutsuna').gift, props: [[SHI, 1000, 262, { wk: 0.86, bob: -36 }]] });
  Q.more && Q.more.push(() => { const o = []; if (SC.id === 'W_R08_04' && fin9('musashi')) o.push(['kgpic', 1212, 636, '武藏的畫', '（角落有一行小字：「飯很好吃。」）']); if (SC.id === DM && ks('nobutsuna').gift && !on9('nobutsuna')) o.push(['kgshi', 1000, 318, '袋竹刀', '（是那把包著皮的袋竹刀。握把的地方，已經磨得發亮。）']);
    return o.map(([id, x, y, label, t]) => ({ id, _rs: 1, x, y, label, kind: 'look', objk: null, run: () => { if (!G.DLG.active()) G.DLG.start([nar(t)]); } })); });
  /* 弟子聽過就改口一次（334 DJ.after 先問這裡） */
  KD.after1 = k => { const s = strg(); if (k === 'onizuka' && fin9('togo') && !s.oz) { s.oz = 1; dirty(); return G.LN('340_dojo_events.157'); } return null; };
  KD.AF = { T, pend, menu, begin, menkyo, stranger, strg, fin9, qid };
})();
}));
