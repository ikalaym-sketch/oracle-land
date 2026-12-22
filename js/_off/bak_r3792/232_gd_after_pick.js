/* ==========================================================================
 * 檔案    : js/232_gd_after.js
 * 版本    : r3.509.0  (2026-12-06)　名物／兌換品：詞條、基礎、靈紋強度往上加且無上限；外傳兌換費×5、名物售價×10
 * 舊版    : r3.484.0  (2026-12-01)　外傳兌換店改商店頁；場景人物對話不再多生一個；世界樹詩蔻蒂通關後撤
 * 舊版    : r3.482.0  (2026-12-01)　外傳：安全區標示、對話人物不再跑來跑去、女神大小、多餘台詞
 * 舊版    : r3.476.0  (2026-12-05)　天槍：瞄準前方最近敵人、落地時間對齊爆破、擊飛（頭目只擊退）、震動加大
 * 舊版    : r3.475.0  (2026-12-05)　雷神鐵手套：落雷改看連擊數第 4 下起（普攻只有 3 段，原本永遠不觸發）
 * 舊版    : r3.474.0  (2026-12-01)　烏勒爾之弓：普攻箭改畫成追魂箭（白色魂羽、轉彎追蹤）；新出手流程的投射物也接上名物專屬圖
 * 舊版    : r3.473.0  (2026-12-01)　烏勒爾之弓：和弓每一下普攻的箭都改成追蹤（原本接錯地方，普攻沒套到）
 * 舊版    : r3.446.0  (2026-12-05)　奧丁王座兩側加雙狼基利、庫力奇
 * 舊版    : r3.443.0  (2026-12-05)　奧丁說明由來時，芙蕾雅改站奧丁旁（商店那邊先不畫）
 * 舊版    : r3.430.0  (2026-12-05)　天槍範圍 1.9 → 3.2 個身高、落點前移、地裂碎石放大
 * 舊版    : r3.404.0  (2026-12-01)　裝備技補4個：陽陣號令、英靈降臨（3英靈戰士20秒）、天槍、命運女神（後兩者改按鍵發動）
 * 舊版    : r3.401.0  (2026-12-01)　兌換貨幣（獵魔徽章／神諭石）、限時道具9種、裝備›道具分頁、左上效果倒數；希臘野外不再顯示安全區
 * 舊版    : r3.388.0  (2026-12-01)　補充素材接入：外傳半身像 9＋奧丁重傷／蘇爾特、名物圖示 12、裝備特效圖、指南車本體與零件、守島之碑、諸神黃昏（蘇爾特、淨化英靈兵、女武神、本陣／符文石、圖示、場地特效）
 * 舊版    : r3.379.0  (2026-12-04)　新增：外傳後內容——奧丁試煉、英靈之證、芙蕾雅商店（北歐神話裝備 12 件）、諾倫之線、港口／花原後續對話
 * 說明    : 一、英靈之證：外傳頭目第一次打贏 +30；奧丁試煉（再戰）第一次 +20、之後 +5（每天最多 50）。
 *           二、奧丁（G11 王座）：「命運的試煉」＝三女神戰；「挑選對手」＝外傳頭目 B1～B7 再戰（到各自的地圖開打）。八場都在試煉中贏過＝奧丁試煉全勝。
 *           三、芙蕾雅商店（G11 攤位）：用英靈之證換北歐神話裝備。全部是名物（it.uq＝gd_*）：固定詞條、靈紋、專屬特效，
 *               跟名物一樣隨「主角等級＋巔峰」成長（179_eqgrow 自動處理）；特效強度隨物品等級變強。
 *               武器 6：打刀・提爾鋒、野太刀・格拉墨、薙刀・冥冰鐮、槍・昆古尼爾、和弓・烏勒爾之弓、鐵砲・雷神之鎚。
 *               防具 4（英靈殿套裝）：頭・恐懼之盔、手・雷神鐵手套、身・力量腰帶、腳・八足神駒蹄（2 件受傷 −8%；4 件每場戰鬥倒下時復活一次 50%）。
 *               飾品 2：金環・德羅普尼爾、諾倫之線（戰鬥 10 秒後隨機召喚一位命運女神助戰 30 秒，離開 30 秒後再召喚；加入與離開各有台詞）。
 *           四、外傳後對話：港口與力、船長（航行古老島嶼＝對馬篇，之後開放）；白鈴花原阿斯蒙德、詩蔻蒂。
 * 存檔    : rpg.eiyu（英靈之證）、flags.gd_win_<id>、gd_tr_<id>（試煉勝）、gd_trial_all、gd_norns_win、eiyuDay／eiyuToday
 * 依賴    : 100_meibutsu（G.MEIBUTSU.UQ／make／ON）、179_eqgrow（成長）、26_boss（start／onEnd／allyStart）、230_gd_norns（G.NORNS）、226（OCC 排序掛勾）、52_hub（marks）
 * ========================================================================== */
'use strict';
(function () {
  const R = G.RPG, MB = G.MEIBUTSU, B = G.BOSS; if (!R || !MB || !B) return;
  const F = () => G.SAVE.data.flags, d = () => R.d(), SC = G.SC, H = G.H, HH = () => G.HERO_H, S = y => SC.depth(y), ctx = G.ctx;
  const say = (who, text) => ({ who, text }), nar = t => ({ who: '', text: t });
  const alive = e => e && e.st !== 'dead' && e.hp > 0 && !e.ally;
  const KU = (p, fn) => { const k = G.RFX && G.RFX.KU; if (k) k(p, fn); };
  const ON = () => MB.ON(), on = id => ON()[id], kk = it => 1 + ((it && it.lv) || 1) / 100;
  const GX = (k, a) => !!(G.GDFX && G.GDFX.ev(k, a));   /* r3.388.0：裝備特效圖（241）；圖還沒載好就用原本的程式光效 */

  /* ============================ 一、英靈之證 ============================ */
  const coin = () => d().eiyu || 0;
  function give(n, why) { const r = d(); r.eiyu = (r.eiyu || 0) + n; G.SAVE.markDirty(); G.STORY.later(100, () => G.UI.banner('英靈之證 +' + n, why + '　持有 ' + r.eiyu)); }
  let RE = null;   /* 目前是不是奧丁試煉開的戰 */
  const oe0 = B.onEnd; B.onEnd = function (enc) { const r = oe0 && oe0.apply(this, arguments); try { const id = enc && enc.id; if (!id || !/^gd_/.test(id) || enc.ally) return r; const f = F();
      if (!f['gd_win_' + id]) { f['gd_win_' + id] = 1; give(30, '初次擊敗' + (B.DEF[id] && B.DEF[id].name || '')); }
      else if (RE === id) { const day = new Date().toDateString(); if (f.eiyuDay !== day) { f.eiyuDay = day; f.eiyuToday = 0; } const first = !f['gd_tr_' + id]; const n = first ? 20 : Math.max(0, Math.min(5, 50 - (f.eiyuToday || 0)));
        if (!first) f.eiyuToday = (f.eiyuToday || 0) + n; if (n) give(n, first ? '試煉首勝' : '試煉'); else G.UI.toast('今天的英靈之證已經拿滿了'); }
      if (RE === id) { f['gd_tr_' + id] = 1; if (id === 'gd_norns') f.gd_norns_win = 1; if (TR.every(t => f['gd_tr_' + t[0]])) { if (!f.gd_trial_all) G.STORY.later(160, () => G.UI.banner('奧丁試煉全勝', '芙蕾雅的商店多了一件寶物')); f.gd_trial_all = 1; } }
      if (id === 'gd_norns') f.gd_norns_win = f.gd_norns_win || (RE === id ? 1 : 0); G.SAVE.markDirty(); } catch (x) { console.warn('eiyu', x); } RE = null; return r; };

  /* ============================ 二、奧丁試煉 ============================ */
  const TR = [['gd_hraes', '赫拉斯瓦爾格', 'gd_summit'], ['gd_sigrun', '希格倫', 'gd_meadow'], ['gd_oslin', '奧斯林', 'gd_crystal'], ['gd_fenrir', '芬里爾', 'gd_fenrir'], ['gd_jorm', '耶夢加得', 'gd_jorm'],
    ['gd_hel', '赫爾與加姆', 'gd_hel'], ['gd_loki', '洛基', 'gd_loki'], ['gd_norns', '命運三女神', 'gd_end']];
  function trial(id) { const L = G.GDB && G.GDB.L[id]; if (!L) return; const go = () => Promise.resolve(B.load(id)).then(() => G.ASSET && G.ASSET.enemies ? G.ASSET.enemies(B.DEF[id].foes || []) : 0).then(() => { if (SC.id !== L.map) return;
      for (const e of G.E) { e.hp = 0; e.st = 'dead'; } G.H.x = L.at[0] - HH() * 3.5; G.H.y = L.at[1]; RE = id; const enc = B.start(id, { x: L.at[0], y: L.at[1], lv: (R.effLv ? R.effLv() : d().lv) + 3, sub: '奧丁試煉', onWin: () => G.STORY.later(60, () => { if (SC.id !== 'G11') SC.trans = { t: 0, to: 'G11', at: null }; }) });
      if (enc && id === 'gd_oslin') { enc.v.rm = 1; enc.v.crystal = null; } });
    if (SC.id === L.map) return go(); SC.trans = { t: 0, to: L.map, at: null }; let n = 0; const iv = setInterval(() => { if (SC.id === L.map && !SC.trans) { clearInterval(iv); setTimeout(go, 400); } else if (++n > 100) clearInterval(iv); }, 150); }
  function odinTalk() { const f = F(), open = TR.filter(t => f[t[2]] && t[0] !== 'gd_norns');
    G.DLG.start([say('奧丁', f.gd_trial_all ? '人間的劍士。你的刀，已經讓英靈殿都記住了。' : '要試試你的命運嗎？'), { choice: [
      { label: '命運的試煉（三女神）', then: [say('奧丁', '過去、現在、未來。三個都贏，才算贏。'), { do: () => trial('gd_norns') }] },
      { label: '挑選對手', then: [{ choice: open.map(t => ({ label: t[1] + (f['gd_tr_' + t[0]] ? '　✓' : ''), then: [{ do: () => trial(t[0]) }] })).concat([{ label: '算了', then: [] }]) }] },
      { label: '離開', then: [] }] }]); }

  /* ============================ 三、北歐神話裝備（名物） ============================ */
  /* [名稱, 部位, 武器種類, 詞條, 靈紋, 特效說明]＋價格、解鎖條件 */
  const UQ = MB.UQ;
  const GD = {
    gd_tyrfing: [['魔劍・提爾鋒', 'weapon', 'katana', ['crit', 'critD', 'atk', 'atk', 'spd'], [['ikari', 3], ['zan', 3]], '必定會心；每次出手扣自己 1% 生命；生命低於 30% 時傷害 +40%'], 120, 'gd_loki', '擊敗洛基'],
    gd_gram: [['屠龍劍・格拉墨', 'weapon', 'nodachi', ['atk', 'critD', 'hp', 'crit', 'cdr'], [['zan', 3], ['shin', 3]], '對頭目傷害 +25%；頭目破綻、暈眩中命中時追加一斬 300%（3 秒一次）'], 120, 'gd_fenrir', '擊敗芬里爾'],
    gd_helscythe: [['冥冰鐮', 'weapon', 'naginata', ['atk', 'hp', 'critD', 'def', 'crit'], [['hyo', 3], ['kon', 3]], '重擊在地上留下冰痕 2 秒：踩到的敵人被冰霜減速、每 0.3 秒受 30% 傷害'], 120, 'gd_hel', '擊敗赫爾'],
    gd_gungnir: [['永恆之槍・昆古尼爾', 'weapon', 'yari', ['atk', 'atk', 'critD', 'crit', 'cdr'], [['rai', 3], ['ha', 3]], '裝備技「天槍」（冷卻 60 秒）：槍升上天空，往前方砸下，中範圍炸裂 800%（地裂碎石）'], 200, 'gd_trial_all', '奧丁試煉全勝'],
    gd_ullr: [['烏勒爾之弓', 'weapon', 'yumi', ['atk', 'crit', 'critD', 'spd', 'mf'], [['kaze', 3], ['un', 3]], '普攻改為追魂箭（自動追蹤）；越遠的敵人傷害越高（最多 +40%）'], 120, 'gd_summit', '擊敗赫拉斯瓦爾格'],
    gd_mjolnir: [['雷神之鎚（雷彈）', 'weapon', 'teppo', ['atk', 'cdr', 'critD', 'crit', 'gf'], [['rai', 3], ['den', 3]], '子彈化為雷彈：命中時連鎖電擊附近 3 名敵人，各 60%'], 120, 'gd_jorm', '擊敗耶夢加得'],
    gd_aegis: [['恐懼之盔', 'head', null, ['hp', 'def', 'hp', 'cdr', 'ls'], [['goho', 3], ['kon', 3]], '受擊時，周圍每名敵人 10% 機率陷入恐懼 1 秒（停止行動）【英靈殿套裝】'], 80, 'gd_meadow', '擊敗希格倫'],
    gd_jarn: [['雷神鐵手套', 'hands', null, ['atk', 'crit', 'critD', 'def', 'hp'], [['rai', 3], ['den', 3]], '連段第 4 下起，每下追加落雷 80%【英靈殿套裝】'], 80, 'gd_jorm', '擊敗耶夢加得'],
    gd_megin: [['力量腰帶', 'body', null, ['def', 'hp', 'atk', 'hp', 'ls'], [['ikari', 3], ['goho', 3]], '生命越低傷害越高（最多 +30%）【英靈殿套裝】'], 80, 'gd_crystal', '擊敗奧斯林'],
    gd_sleipnir: [['八足神駒蹄', 'feet', null, ['spd', 'cdr', 'hp', 'def', 'crit'], [['kaze', 3], ['toki', 3]], '翻滾距離 +30%；翻滾後 1 秒移動速度 +20%【英靈殿套裝】'], 80, 'gd_hel', '擊敗赫爾'],
    gd_draupnir: [['金環・德羅普尼爾', 'charm', null, ['mf', 'gf', 'atk', 'crit', 'hp'], [['un', 3], ['en', 3]], '擊殺時 20% 機率多掉一份錢'], 60, 'gd_end', '外傳通關'],
    gd_norn: [['諾倫之線', 'charm', null, ['atk', 'hp', 'cdr', 'crit', 'def'], [['toki', 3], ['un', 3]], '裝備技「命運女神」（冷卻 60 秒）：隨機召喚一位命運女神助戰 30 秒（用她自己的招式）'], 250, 'gd_norns_win', '在奧丁試煉打贏命運三女神'] };
  for (const k in GD) GD[k][1] *= 5;   /* r3.509.0：外傳兌換費 ×5 */
  for (const id in GD) UQ[id] = GD[id][0];
  const SETS = ['gd_aegis', 'gd_jarn', 'gd_megin', 'gd_sleipnir'];
  const nm0 = R.name.bind(R); R.name = function (it) { return it && it.uq && GD[it.uq] ? '【英靈】' + GD[it.uq][0][0] : nm0(it); };
  (function hl() { if (!G.RUNE || !G.RUNE.lines) return setTimeout(hl, 60); const l0 = G.RUNE.lines; G.RUNE.lines = function (it) { const L = l0.apply(this, arguments) || [];
      if (it && GD[it.uq] && SETS.includes(it.uq)) { const n = SETS.filter(s => on(s)).length; L.push(['英靈殿（' + n + '／4）　2 件：受到的傷害 −8%　4 件：每場戰鬥倒下時復活一次（50% 生命）', n >= 2 ? '#ffe28a' : '#9a8f7c']); } return L; }; })();

  /* ---------- 商店 ---------- */
  const unlocked = id => !!F()[GD[id][2]];
  function buy(id) { const g = GD[id]; if (!unlocked(id)) { G.UI.toast('還不能換：' + g[3]); return; } if (coin() < g[1]) { G.UI.toast('英靈之證不夠（' + coin() + '／' + g[1] + '）'); return; }
    d().eiyu -= g[1]; const it = MB.make(id, R.effLv ? R.effLv() : d().lv); R.addItem(it); G.SAVE.markDirty(); G.UI.banner('換到了　' + g[0][0], '隨你的等級與巔峰成長　剩餘英靈之證 ' + coin()); }
  const row = id => { const g = GD[id], ok = unlocked(id); return { label: g[0][0] + '　' + g[1] + (ok ? '' : '　🔒' + g[3]), then: [{ do: () => G.DLG.start([nar(g[0][5]), { choice: [{ label: ok ? '交換（' + g[1] + '）' : '還不能換', then: [{ do: () => buy(id) }] }, { label: '再看看', then: [{ do: shop }] }] }]) }] }; };
  function shop() { G.DLG.start([say('芙蕾雅', '用那些孩子掉下來的東西，來換點好東西吧。（英靈之證 ' + coin() + '）'), { choice: [
    { label: '武器', then: [{ choice: ['gd_tyrfing', 'gd_gram', 'gd_helscythe', 'gd_gungnir', 'gd_ullr', 'gd_mjolnir'].map(row).concat([{ label: '返回', then: [{ do: shop }] }]) }] },
    { label: '防具（英靈殿套裝）', then: [{ choice: SETS.map(row).concat([{ label: '返回', then: [{ do: shop }] }]) }] },
    { label: '飾品', then: [{ choice: ['gd_draupnir', 'gd_norn'].map(row).concat([{ label: '返回', then: [{ do: shop }] }]) }] },
    { label: '道具', then: [{ do: () => { if (G.ITEMS) G.DLG.start([{ choice: G.ITEMS.rows('eiyu', shop).concat([{ label: '返回', then: [{ do: shop }] }]) }]); } }] },   /* r3.401.0：限時道具（256） */
    { label: '離開', then: [] }] }]); }

  /* ---------- 特效：主角命中 ---------- */
  const cdk = {}; const ready = (k, s) => { if ((cdk[k] || 0) > G.t) return false; cdk[k] = G.t + Math.round(s * 60); return true; };
  const rd = (e, m) => { if (alive(e)) G.damageOni(e, m, true, false, { rune: 1 }); };
  const area = (x, y, r, m) => { for (const q of G.E.slice()) if (alive(q) && Math.hypot(q.x - x, (q.y - y) * 1.6) < r) rd(q, m); };
  const FXL = [];   /* 自己畫的短效：雷鏈、落槍、冰痕 */
  const ICE = [];
  const do0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
    const hero = e && e.st !== 'dead' && !e.ally && !(opt && (opt.party || opt.rune)) && !G._bleedTick && !e.kz && !e.fake && !e.scl && !e.lnk && !e.soul;
    if (!hero) return do0.apply(this, arguments); let up = 0; const lo = H.hp / Math.max(1, H.hpMax);
    if (on('gd_tyrfing')) { fc = true; if (lo < 0.3) up += 0.4 * kk(on('gd_tyrfing')); }
    if (on('gd_gram') && (e.bb || e.boss)) up += 0.25 * kk(on('gd_gram'));
    if (on('gd_ullr') && G.WPN.curId() === 'yumi') up += Math.min(0.4, Math.hypot(e.x - H.x, e.y - H.y) / (HH() * 8) * 0.4) * kk(on('gd_ullr'));
    if (on('gd_megin')) up += 0.3 * (1 - lo) * kk(on('gd_megin'));
    if (up && G.DZ && G.DZ.add) G.DZ.add(up);
    const h0 = e.hp, r = do0.call(this, e, mult, big, fc, opt); if (!(e.hp < h0)) return r;
    try {
      if (on('gd_tyrfing') && ready('tyr', 0.33)) { GX('tyr', e); if (H.hp > H.hpMax * 0.02) H.hp = Math.max(1, H.hp - Math.round(H.hpMax * 0.01)); }
      if (on('gd_gram') && (e.bb || e.boss) && (e.open > 0 || e.dizzy || e.stun > 0 || e.an === 'stunned') && ready('gram', 3)) { G.STORY.later(5, () => { rd(e, 3 * kk(on('gd_gram'))); GX('gram', e) || KU('moon', () => G.KF.scar && G.KF.scar(e.x, e.y, 1.2, 3)); }); }
      if (on('gd_helscythe') && big && G.WPN.curId() === 'naginata' && ready('ice', 0.5)) { const c = { x: e.x, y: e.y, t: 0, life: 120 }; c.gx = GX('ice', c); ICE.push(c); }
      if (on('gd_mjolnir') && G.WPN.curId() === 'teppo' && ready('mj', 0.25)) { let p = e; const hit = [e];
        for (let i = 0; i < 3; i++) { let b = null, bd = HH() * 3.2; for (const q of G.E) if (alive(q) && !hit.includes(q)) { const dd = Math.hypot(q.x - p.x, q.y - p.y); if (dd < bd) { bd = dd; b = q; } } if (!b) break;
          { const o = { k: 'bolt', x0: p.x, y0: p.y - HH() * 0.5, x1: b.x, y1: b.y - HH() * 0.5, t: 0, life: 10 }; GX('chain', o) || FXL.push(o); } rd(b, 0.6 * kk(on('gd_mjolnir'))); hit.push(b); p = b; } }
      if (on('gd_jarn') && ((H.combo || 0) >= 3 || (G.INK && G.INK.combo.n >= 3 && G.t - G.INK.combo.t <= 110)) && ready('jarn', 0.22))   /* r3.475.0：普攻段數最多 3 段 → 改看連擊數（第 4 下起） */ { rd(e, 0.8 * kk(on('gd_jarn'))); GX('jarn', e) || KU('moon', () => G.KF.bolt && G.KF.bolt(e.x, e.y - HH() * 4, e.x, e.y - HH() * 0.2, 10, 3)); }
    } catch (x) { console.warn('gd uq', x); }
    return r; };
  /* 受傷：恐懼之盔、英靈殿套裝 */
  let revived = 0; const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { const n = SETS.filter(s => on(s)).length; if (n >= 2) atk *= 0.92;
    const h0 = H.hp, r = hh0.call(this, atk, srcX);
    if (H.hp < h0 && on('gd_aegis')) for (const q of G.E) if (alive(q) && !q.bb && Math.hypot(q.x - H.x, q.y - H.y) < HH() * 2.2 && Math.random() < 0.1 * kk(on('gd_aegis'))) { q.stun = Math.max(q.stun || 0, 60); GX('fear', q); G.NUMS.push({ x: q.x, y: q.y - HH(), v: '恐懼', t: 0 }); }
    if (H.hp <= 0 && n >= 4 && !revived) { revived = 1; H.hp = Math.round(H.hpMax * 0.5); H.inv = Math.max(H.inv || 0, 90); G.UI.banner('英靈殿', '英靈的加護——再站起來一次'); GX('revive') || KU('holy', () => G.KF.glint && G.KF.glint(H.x, H.y, 1.2, 0.8, 20)); }
    return r; };
  const en0 = SC.enter.bind(SC); SC.enter = function () { revived = 0; ICE.length = 0; FXL.length = 0; NORN.cur = null; NORN.t = 0; return en0.apply(SC, arguments); };
  const bs0 = B.start; B.start = function () { revived = 0; return bs0.apply(this, arguments); };
  /* 擊殺：金環 */
  const ok0 = R.onKill; R.onKill = function (e) { ok0.apply(this, arguments); if (on('gd_draupnir') && e && !e.kz && Math.random() < 0.2 * kk(on('gd_draupnir'))) { const g = Math.round((8 + (e.lv || 1) * 3) * kk(on('gd_draupnir'))); d().gold += g; GX('gold', e); G.NUMS.push({ x: e.x, y: e.y - HH() * 1.2, v: '+' + g + ' 錢', t: 0 }); } };
  /* 烏勒爾之弓：普攻的箭改成追蹤 */
  (function hs() { const W = G.WPN; if (!W || !W.shoot) return setTimeout(hs, 80); const sh0 = W.shoot; W.shoot = function (ev, a) { const n0 = G.PROJ.length, r = sh0.apply(this, arguments);
      if (on('gd_ullr') && W.curId() === 'yumi' && a && a.kind === 'atk') for (let i = n0; i < G.PROJ.length; i++) { G.PROJ[i].home = 1; G.PROJ[i].left = Math.max(G.PROJ[i].left || 0, HH() * 9); } return r; }; })();

  /* r3.473.0：和弓普攻實際走 85 的普攻時間軸（c.shoot），上面 W.shoot 那段接不到 → 每一下普攻的箭都改成追蹤（找 9 身高內最近的敵人、會轉彎） */
  setInterval(() => { try { const L = G.MV2 && G.MV2.N && G.MV2.N.yumi; if (!L) return; for (const q of L) { if (!q || q.__ull || !q.run) continue; const r0 = q.run; q.__ull = 1;
        q.run = function (c, t) { if (!on('gd_ullr') || !c || !c.shoot) return r0.apply(this, arguments); const sh = c.shoot;
          c.shoot = function (k, o) { const e = G.MV2.near ? G.MV2.near(c, 9) : null; const p = sh.call(c, k, Object.assign({}, o, e ? { home: e, turn: 0.12, range: Math.max((o && o.range) || 9, 11) } : {})); if (p && typeof p === 'object') p.gdA = 'soul'; return p; };   /* r3.474.0：畫成追魂箭（241） */
          try { return r0.apply(this, arguments); } finally { c.shoot = sh; } }; } } catch (x) {} }, 1000);
  /* ---------- 每格：昆古尼爾、八足神駒、冰痕、諾倫之線 ---------- */
  let wasDodge = false, gT = 0;
  const NORN = { cur: null, t: 0, cd: 0, fight: 0 };
  const GDX = G.GDX = { gung: 0, norn: 0, has: id => !!on(id), einN: () => SETS.filter(s => on(s)).length, nornOn: () => !!NORN.cur };   /* r3.404.0：給裝備技（257） */
  const LINE = { urd: [['兀兒德', '過去的帳，我來替你算。'], ['兀兒德', '……這段，已經寫進過去了。']], ver: [['薇兒丹蒂', '此刻，我站在你這邊。'], ['薇兒丹蒂', '線我收回去了。別鬆手喔。']],
    sku: [['詩蔻蒂', '我看見了——你贏的那個未來。'], ['詩蔻蒂', '……接下來的路，你自己走。']] };
  const ls0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { ls0(); if (G.mode !== 'play') return; gT++;
    const foes = G.E.filter(e => alive(e) && !e.fake && !e.scl && !e.lnk && !e.soul), near = foes.filter(e => Math.hypot(e.x - H.x, e.y - H.y) < HH() * 7);
    try {
      /* 昆古尼爾：附近有敵人時，每 60 秒一次 */
      if (on('gd_gungnir') && GDX.gung) { GDX.gung = 0;   /* r3.404.0：天槍改裝備技（257，按鍵發動） */ /* r3.476.0：瞄準正前方 6 身高內最近的敵人（沒有就前方 3 身高）；巨槍從主角斜前上方砸下（第 24 格落地），落地爆破＋擊飛 */
        let tx = H.x + H.face * HH() * 3, ty = H.y; { let bd = HH() * 6; for (const q of foes) { const dx = (q.x - H.x) * H.face, dd = Math.hypot(q.x - H.x, (q.y - H.y) * 1.4); if (dx > -HH() * 0.3 && dd < bd) { bd = dd; tx = q.x; ty = q.y; } } }
        const f0 = H.face; GX('gung', { x: tx, y: ty, f: f0 }) || FXL.push({ k: 'spear', x: tx, y: ty, t: 0, life: 34, f: f0 });
        G.STORY.later(24, () => { const R = HH() * 3.2; area(tx, ty, R, 8 * kk(on('gd_gungnir')));   /* r3.430.0：範圍 1.9 → 3.2 個身高 */
          for (const q of G.E) { if (!q || q.st === 'dead' || q.hp <= 0 || q.ally || Math.hypot(q.x - tx, (q.y - ty) * 1.6) > R) continue; const dir = Math.sign(q.x - tx) || f0, hv = q.bb || q.boss;
            q.kb = dir * (hv ? 2 : 7) * HH() * SC.depth(q.y) / 6 / (q.ratio || 1); if (!hv) { q.stun = Math.max(q.stun || 0, 50); q.air = Math.max(q.air || 0, 50); } }
          SC.shake = Math.max(SC.shake || 0, 18); G.hitstop = 7; if (G.VX && G.VX.flash) G.VX.flash(3); KU('lance', () => { G.KF.crack(tx, ty, 3.6, 110, true); G.KF.rocks(tx, ty, 46, 3.4); }); }); }
      /* 八足神駒：翻滾一開始往前多推一段、之後 1 秒加速 */
      const dg = !!(H.act && /dodge|dash/.test(H.act.kind || '')); if (dg && !wasDodge && on('gd_sleipnir')) { const nx = H.x + (H.ux !== undefined ? H.ux : H.face) * HH() * 0.6, ny = H.y + (H.uy || 0) * HH() * 0.3; if (SC.walkable(nx, ny)) { H.x = nx; H.y = ny; } GX('dash'); G.BUFF.add('mspd', Math.round(20 * kk(on('gd_sleipnir'))), 60); } wasDodge = dg;
      /* 冰痕 */
      for (let i = ICE.length - 1; i >= 0; i--) { const c = ICE[i]; if (++c.t >= c.life) { ICE.splice(i, 1); continue; } if (c.t % 18 === 0) for (const q of foes) if (Math.hypot(q.x - c.x, (q.y - c.y) * 1.6) < HH() * 1.1) { if (G.RUNE && G.RUNE.frost) G.RUNE.frost(q); rd(q, 0.3 * kk(on('gd_helscythe'))); } }
      /* 諾倫之線 */
      nornStep(foes);
    } catch (x) { console.warn('gd tick', x); }
    for (let i = FXL.length - 1; i >= 0; i--) if (++FXL[i].t >= FXL[i].life) FXL.splice(i, 1); };
  function nornStep(foes) { const it = on('gd_norn'), N = NORN; if (N.cd > 0) N.cd--;
    if (!it || SC.def.safe && !foes.length) { if (N.cur) nornEnd(); N.fight = 0; return; }
    N.fight = foes.length ? N.fight + 1 : Math.max(0, N.fight - 2);
    if (N.cur) { if (!B.allies.includes(N.cur.enc) || --N.cur.life <= 0 || !foes.length && N.cur.life < 1500) nornEnd(); return; }
    if (GDX.norn) { GDX.norn = 0; if (foes.length) nornStart(); } }   /* r3.404.0：命運女神改裝備技（257，按鍵召喚） */
  function nornStart() { const ids = ['urd', 'ver', 'sku'], id = ids[Math.floor(Math.random() * 3)]; Promise.resolve(B.load('gd_norns')).then(() => { if (NORN.cur || !on('gd_norn')) return;
      const enc = B.allyStart('gdn_' + id, { x: H.x - H.face * HH() * 1.2, y: H.y, hpk: 1.5, name: LINE[id][0][0] }); if (!enc) return; NORN.cur = { enc, id, life: 1800 }; GX('nornIn', enc.units[0]);
      G.UI.toast(LINE[id][0][0] + '：「' + LINE[id][0][1] + '」'); KU('holy', () => G.KF.glint && G.KF.glint(enc.units[0].x, enc.units[0].y, 1, 0.6, 16)); }); }
  function nornEnd() { const c = NORN.cur; NORN.cur = null; NORN.cd = 1800; if (!c) return; { const u = c.enc.units && c.enc.units[0]; if (u) GX('nornOut', { x: u.x, y: u.y }); } if (B.allies.includes(c.enc)) B.allyEnd(c.enc); G.UI.toast(LINE[c.id][1][0] + '：「' + LINE[c.id][1][1] + '」'); }
  /* 助戰女神：各一位、用 230 的招式（同一套繪製） */
  (function reg() { const NR = G.NORNS; if (!NR) return setTimeout(reg, 80);
    const KIT = { urd: ['lash'], ver: ['shuttle', 'shuttle'], sku: ['thrust', 'prophecy'] }, SZ = { urd: 1.08, ver: 1.04, sku: 1.1 }   /* r3.482.0：召喚出來比主角高一截 → 縮到跟主角差不多 */, NMN = { urd: '兀兒德', ver: '薇兒丹蒂', sku: '詩蔻蒂' };
    for (const id of ['urd', 'ver', 'sku']) B.reg('gdn_' + id, { name: NMN[id], unit: 'b_gd_norns', hpK: 3, atkK: 1, nat: 1, dir: 'r', gd: 1, actors: [{ id, name: NMN[id], size: SZ[id], moves: [] }], mv: NR.MV,
      director(enc) { const v = enc.v; v.t = (v.t || 0) + 1; NR.fxStep(enc); if (enc.cd > 0) { enc.cd--; return; } const e = enc.units[0]; if (!e || e.mv || e.st === 'dead') return;
        const tg = G.E.filter(alive)[0]; if (!tg) return; B.api.begin(e, KIT[id][Math.floor(Math.random() * KIT[id].length)]); enc.cd = Math.round(60 * (1.4 + Math.random())); },
      init(enc) { enc.v = { t: 0, cd: {}, hist: [], webs: [], marks: [], shots: [], threads: [], echoes: [], snaps: [], link: null }; } });
    const df1 = G.drawFx; G.drawFx = function (Z) { const r = df1.apply(this, arguments); for (const enc of B.allies) if (/^gdn_/.test(enc.id)) { try { NR.drawUnder(enc); NR.drawOver(enc); } catch (x) {} } drawFxl(); return r; }; })();
  function drawFxl() { const WF = G.WARNFX;
    for (const c of ICE) { if (c.gx) continue; const a = Math.min(1, c.t / 8, (c.life - c.t) / 20); if (WF) WF.soft(ctx, c.x, c.y, HH() * 1.1, HH() * 0.4, '160,220,255', 0.45 * a); }
    for (const o of FXL) { const q = o.t / o.life;
      if (o.k === 'bolt') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(190,220,255,' + (1 - q) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(o.x0, o.y0);
        for (let i = 1; i < 6; i++) { const u = i / 6; ctx.lineTo(o.x0 + (o.x1 - o.x0) * u + (Math.random() - 0.5) * 14, o.y0 + (o.y1 - o.y0) * u + (Math.random() - 0.5) * 14); } ctx.lineTo(o.x1, o.y1); ctx.stroke(); ctx.restore(); }
      else if (o.k === 'spear') { const up = Math.min(1, o.t / 12), fall = Math.max(0, (o.t - 16) / 10), hgt = HH() * (fall > 0 ? 5 * (1 - Math.min(1, fall)) : 1.2 + 3.8 * up), x = o.x - o.f * HH() * 1.2 * (1 - Math.min(1, fall)), y = o.y - hgt, L = HH() * 2.4, ang = fall > 0 ? Math.PI / 2 - 0.35 * o.f : -Math.PI / 2;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.rotate(ang); const g = ctx.createLinearGradient(-L / 2, 0, L / 2, 0); g.addColorStop(0, 'rgba(255,220,120,0)'); g.addColorStop(0.6, 'rgba(255,236,170,.9)'); g.addColorStop(1, 'rgba(255,255,255,1)');
        ctx.strokeStyle = g; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-L / 2, 0); ctx.lineTo(L / 2, 0); ctx.stroke(); ctx.restore();
        if (o.t < 26 && WF) WF.soft(ctx, o.x, o.y, HH() * 1.9, HH() * 0.7, '255,210,120', 0.25 + 0.2 * Math.sin(o.t)); } } }

  /* ============================ 四、G11 人物、商店、外傳後對話 ============================ */
  const DRAW = [['n_gd_odin', 'throne_idle', 1470, 470, 1], ['n_gd_freyja', 'idle', 470, 520, -1], ['n_gd_freyja_cat_ash', 'idle', 520, 530, -1], ['n_gd_freyja_cat_silver', 'idle', 430, 536, 1], ['n_gd_geri', 'idle', 1340, 492, 1], ['n_gd_freki', 'idle', 1600, 492, -1]];   /* r3.446.0：王座兩側雙狼基利、庫力奇（GAIDEN_NPC P07） */
  (function hkO() { const O = G.OCC, A = G.ANIM; if (!O || !O.add || !A) return setTimeout(hkO, 80); const oa = O.add.bind(O);
    O.add = function (L) { oa(L); if (SC.id !== 'G11' || !F().gd_odin || (B.enc)) return;
      for (const [k, an, x, y, f] of DRAW) { if (/^n_gd_freyja/.test(k) && G.GDSCENE && G.GDSCENE.tale && G.GDSCENE.tale()) continue; const u = A.get(k); if (!u) { if (!A.wait || !A.wait[k]) Promise.resolve(A.load(k)).catch(() => {}); continue; } const c = u.act[an] || u.act.idle; if (!c) continue;
        L.push({ y: y + 1, oc: { fn: () => { const fr = A.frameAt(c, G.t * 16.7, null, true) || c.f[0]; A.draw(u, fr, x, y, HH() * S(y) / (u.refH || 130) * 1.1, f < 0, 1); } } }); } }; })();
  const SPOTS = { G11: [['gdodin', 1430, 520, '奧丁', () => F().gd_odin, odinTalk], ['gdshop', 470, 545, '芙蕾雅的商店', () => F().gd_odin, shop]],
    G09: [['gdasm', 760, 640, '阿斯蒙德、詩蔻蒂', () => F().gd_end, () => G.DLG.start([say('阿斯蒙德', '我們在人間的事情做完，就會回這裡。'), say('詩蔻蒂', '（眼上的薄紗輕輕晃動）你的未來……我現在不看了。看了，會想改。'), say('詩蔻蒂', '人類的「不知道」，原來這麼好。')])]],
    G06: [['gdport', 700, 650, '港口的近況', () => F().gd_end, () => G.DLG.start([say('與力', '怪物一天比一天少了。……聽說有人看見，一個穿藍色鎧甲的女武士，和一個紅色鎧甲的戰士，在海岸邊收拾那些東西。'),
      say('船長', '航運恢復啦！今天出了三艘船！'), say('船長', '對了——我前幾天跑遠一點，看到一座古老的島。岸上全是戰爭留下的痕跡，舊船骨、斷旗，一大片。'), say('白丸', '會有很多怨靈。'),
      say('船長', '想去的話，跟我說一聲。'), { choice: [{ label: '航行古老島嶼', then: [say('船長', '那片海這陣子風浪大。等天氣好一點，我再帶你們去。')] }, { label: '改天', then: [] }] }])]] };
  setInterval(() => { try { const HB = G.HUB, L = SPOTS[SC.id]; if (!HB || !HB.marks || !L || SC.trans) return;
      for (const [id, x, y, label, ok, run] of L) { const has = HB.marks.some(m => m.id === id); if (!ok()) { if (has) HB.marks = HB.marks.filter(m => m.id !== id); continue; } if (has) continue;
        const p = (SC.snap && SC.snap(x, y, 'walk', 200)) || [x, y]; HB.marks.push({ id, x: p[0], y: p[1], label, kind: 'talk', main: false, run }); } } catch (x) {} }, 1000);

  G.GDSHOP = { GD, give, coin, shop, odinTalk, trial, NORN, buy, unlocked, SETS };
})();
