/* ==========================================================================
 * 檔案    : js/332_dojo.js
 * 版本    : r3.850.0  (2026-12-26)　道場師父親自傳授：入門與每次升段有對話、示範、當場練習；12 招與招式等級改看段位；熟練度提示修正；定時世界頭目關閉
 * 舊版    : r3.829.0  (2026-12-23)　程式打包成四包；舊選單與舊戰鬥介面刪除；橫幅、提示框、名牌、地名、區域等級、招名、練習卡、下拉小窗改水墨；補回夥伴信物
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.748.0  (2026-12-14)　赤糸威大鎧反彈改紅光回擊、測試頁重整 8 頁、素材總表＋14 張素材圖、任務頁頁籤合併
 * 舊版    : r3.706.0  (2026-12-12)　無刀取：冷卻倍率 DJ.mutoK、成功通知 DJ.onMuto（給 337 無刀之手甲）
 * 舊版    : r3.701.0  (2026-12-12)　修：測試頁「道場」按鈕補上 grid 參數（之前按鈕沒畫出來）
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
 * ========================================================================== */
'use strict';
(function () {
  const R = G.RPG, H = G.H; if (!R) return;
  const rd = () => R.d(), HH = () => G.HERO_H, S = y => G.SC.depth(y);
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
  const KG = [
    { id: 'iai', from: 'hayashizaki', n: '居合', d: '1 秒沒攻擊後的第一擊必定會心，傷害 +50%' },
    { id: 'ichino', from: 'bokuden', n: '一之太刀', d: '對每個敵人的第一擊傷害 +100%' },
    { id: 'itto', from: 'ittosai', n: '一刀', d: '招式連段每多一招，出招速度 +5%（最多 +25%）' },
    { id: 'unyo', from: 'togo', n: '雲耀', d: '普攻第 3 段、收尾招傷害 +40%' },
    { id: 'datto', from: 'sekishusai', n: '奪刀', d: '無刀取成功時回復 5% 生命，該敵人 5 秒內傷害減半' },
    { id: 'tsubame', from: 'kojiro', n: '燕返', d: '收尾招結束時自動多一記反斬（50% 傷害）' },
    { id: 'niten', from: 'musashi', n: '二天', d: '普攻每一下多一記副手斬（30% 傷害）' },
    { id: 'katsujin', from: 'nobutsuna', n: '活人劍', d: '每場戰鬥一次，受到致命傷時留 1 血並無敵 2 秒' }];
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
  const DI = { normal: 1, hard: 2, shura: 3, mugen: 4 };
  const wins = lv => Object.keys(D().kw).filter(k => (D().kw[k] || 0) >= lv).length;
  DJ.jobOk = id => id === 'kensei' ? D().r >= 6 : id === 'shura' ? wins(2) >= 5 : (id === 'amaterasu' || id === 'myoo') ? wins(3) >= 13 : true;
  DJ.jobText = id => id === 'kensei' ? '道場免許皆傳開放' : id === 'shura' ? '困難以上擊敗 5 位不同劍豪（' + Math.min(5, wins(2)) + '／5）' : (id === 'amaterasu' || id === 'myoo') ? '修羅以上擊敗 13 位劍豪（' + Math.min(13, wins(3)) + '／13）' : '';
  DJ.win = function (kid, di) { const o = D(); o.kw[kid] = Math.max(o.kw[kid] || 0, di || 1); G.SAVE.markDirty(); };

  /* ---------- 二、道場心法 ---------- */
  let tk = 0, mutoCD = 0, lastSwing = -99, lastAtkT = -99, lastFin = -99, katsuUsed = 0, dodgeT = -99, nextCrit = 0;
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
  (function hk() { if (!G.hurtHero) return setTimeout(hk, 80); const h0 = G.hurtHero; G.hurtHero = function (atk, srcX) { if (DJ.parry(srcX, null, atk)) return false; return h0.apply(this, arguments); }; })();

  /* 受傷倍率：殘心、奪刀、二天、頭目無刀取、活人劍 */
  (function hk2() { if (!G.GROW || !G.GROW.taken) return setTimeout(hk2, 80); const t0 = G.GROW.taken; G.GROW.taken = function (d, e) { let v = t0.apply(this, arguments);
    try { if (DJ._half === tk) v = Math.round(v * 0.5);
      if (DJ.samu() && DJ.real() >= 2 && tk - lastFin < 60) v = Math.round(v * 0.8);
      if (e && e._djWeak > tk) v = Math.round(v * 0.5);
      if (DJ.has('niten') && G.MCOMBO && G.MCOMBO.tk - G.MCOMBO.last < 36 && G.MCOMBO.n >= 1) v = Math.round(v * 0.75);
      if (DJ.has('katsujin') && !katsuUsed && H.hp - v <= 0 && H.hp > 1) { katsuUsed = 1; v = H.hp - 1; G.STORY.later(1, () => { H.inv = Math.max(H.inv || 0, 120); spark(H.x, H.y - HH() * S(H.y) * 0.5, 1); G.UI.banner('活人劍', ''); }); }
    } catch (x) {} return v; }; })();

  /* ---------- 三、心得＋武士被動：傷害 ---------- */
  (function hk3() { if (!G.damageOni) return setTimeout(hk3, 80); const d0 = G.damageOni; G.damageOni = function (e, m, big, fc, opt) {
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
  (function hk4() { if (!G.heroStep) return setTimeout(hk4, 80); const s0 = G.heroStep; G.heroStep = function () { tk++;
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
  (function hk5() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hk5, 80); const e0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { katsuUsed = 0; return e0.apply(this, arguments); }; })();

  /* ---------- 四、修練 › 心得 頁 ---------- */
  (function hkM() { const M = G.MENU, O = M && M.OPTS && M.OPTS['修練']; if (!O || !O._pk) return setTimeout(hkM, 300); if (O._dj) return; O._dj = 1;
    const l0 = O.list;
    O.list = () => DJ.gated() ? l0().concat([['心得', '#f0a878']]) : l0();
     
    /* r3.827.0：裝上／卸下心得（水墨修練頁 442 共用） */
    DJ.wear = q => { const o = D(), n = DJ.slots(), own = !!o.kg[q.id]; if (!own) return; if (G.mode === 'play' && G.E.some(e => !e.ally && e.st !== 'dead' && e.hp > 0 && Math.abs(e.x - H.x) < 900)) return G.UI.toast('戰鬥中不能更換心得');
          const j = o.eq.indexOf(q.id); if (j >= 0) o.eq.splice(j, 1); else if (o.eq.filter(id => o.kg[id]).length < n) o.eq.push(q.id); else return G.UI.toast(n ? '心得欄已滿（' + n + ' 格）' : '初段開放心得欄'); G.SAVE.markDirty(); };
    })();

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page) return setTimeout(hkT, 400); if (I.page._dj) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'dojo') return r;
    try { const o = D(); u.head('道場（測試）');
      u.grid([['道場制度：' + (o.on ? '開' : '關'), () => { o.on = o.on ? 0 : 1; if (o.on && o.r < 0) o.r = 0; G.SAVE.markDirty(); G.RPG.recalc && G.RPG.recalc(); }],
        ['段位：' + (o.r < 0 ? '未入門' : RANKN[o.r]) + '（點一下升）', () => { o.on = 1; o.r = o.r >= 6 ? -1 : o.r + 1; G.SAVE.markDirty(); G.RPG.recalc && G.RPG.recalc(); }],
        ['心得全取得', () => { o.on = 1; KG.forEach(q => { o.kg[q.id] = 1; }); G.SAVE.markDirty(); }],
        ['劍豪勝場：困難 5／修羅 13', () => { o.on = 1; Object.keys(KGN).forEach((id, i) => { o.kw[id] = i < 5 ? 3 : 3; }); G.SAVE.markDirty(); }]], u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._dj = 1; })();
})();
