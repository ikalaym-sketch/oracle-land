/* ==========================================================================
 * 檔案    : js/352_sz_gear.js
 * 版本    : r3.774.0  (2026-12-16)　新增：終章・神州大陸 十件神器＋混鐵棍、墮天大劍（名物裝備）、神器覺醒（器冢 6～10 層、鎮妖塔覺醒石）
 * 說明    : 一、十件神器都是名物（G.MEIBUTSU.UQ 加 sz_*；不進隨機掉落）。
 *              ・虛空之陣五件（軒轅劍、東皇鐘、昊天塔、盤古斧、煉妖壺）：終章通關（sz_end）時拿到。
 *              ・失卻之陣五件（崆峒印、神農鼎、伏羲琴、女媧石、崑崙鏡）：器冢第 1～5 層第一次打贏時拿到。
 *              ・器冢第 6～10 層第一次打贏：對應的虛空神器覺醒一階（6 壺、7 塔、8 斧、9 鐘、10 劍）。
 *              ・混鐵棍（薙刀）＝打倒牛魔王；墮天大劍（野太刀）＝打倒撒旦。
 *           二、覺醒（it.aw 0～5）：每階詞條 ×1.08、特效強度 +10%；名字後面加「・覺醒 N」。鎮妖塔代幣可換覺醒石（351 守塔老兵）。
 *           三、取得用旗標判斷，每 2 秒檢查一次（舊存檔也會補發）；背包滿了先不給，空出位置再放（提示一次）。
 *           四、特效全部用現有 ELFX 粒子（不自己畫圖形）。
 * 旗標    : szg_<代號>＝已發；szg_aw<層>＝該層覺醒已給；szg_awq{代號:次數}＝神器不在身上時先記著，拿回來再補。
 * 依賴    : 100_meibutsu（UQ／make／ON）、07_rpg（addItem／recalc／name）、88_rune（lines）、03_actors（damageOni／hurtHero）、351（qz_floor、zy_tok）
 * ========================================================================== */
'use strict';
(function () {
  const R = G.RPG, MB = G.MEIBUTSU; if (!R || !MB) return;
  const H = G.H, SC = G.SC, F = () => G.SAVE.data.flags, alive = e => e && e.st !== 'dead' && e.hp > 0;
  const fx = (n, x, y, life) => { try { G.YSK.ELFX.go({ x, y, face: H.face || 1 }, n, x, y, { g: 1 }, life || 40); } catch (e) {} };
  /* ---------- 一、名物表 [名稱, 部位, 武器種類, 詞條, 靈紋, 特效說明] ---------- */
  const T = {
    sz_xuanyuan: ['軒轅劍', 'weapon', 'katana', ['atk', 'crit', 'critD', 'atk', 'cdr'], [['zan', 3], ['kaze', 3]], '對頭目傷害 +20%；重擊時 20% 放出劍氣（前方直線 150%，2 秒一次）'],
    sz_pangu: ['盤古斧', 'weapon', 'nodachi', ['atk', 'critD', 'atk', 'hp', 'ls'], [['shin', 3], ['ha', 3]], '重擊時劈開大地：前方 1.4 身高內 180%（5 秒一次）'],
    sz_donghuang: ['東皇鐘', 'body', null, ['def', 'hp', 'hp', 'def', 'cdr'], [['tsuru', 3], ['goho', 3]], '受到致命傷時鐘響：留下 1 點生命、無敵 2 秒（90 秒一次）'],
    sz_haotian: ['昊天塔', 'head', null, ['def', 'hp', 'crit', 'def', 'cdr'], [['hyo', 3], ['tsuru', 3]], '每 10 秒鎮住身邊 1.6 身高內的敵人 1 秒'],
    sz_lianyao: ['煉妖壺', 'charm', null, ['atk', 'crit', 'mf', 'gf', 'hp'], [['kon', 3], ['kitsu', 3]], '打倒敵人時 25% 收進壺裡：回 3% 生命、氣 +3'],
    sz_kongtong: ['崆峒印', 'hands', null, ['def', 'hp', 'atk', 'crit', 'cdr'], [['goho', 3], ['mi', 3]], '站穩 1 秒沒有移動時，受到的傷害 −20%'],
    sz_shennong: ['神農鼎', 'feet', null, ['hp', 'spd', 'def', 'ls', 'cdr'], [['kon', 3], ['tsuru', 3]], '每 5 秒回 2% 生命；生命低於 30% 時回 4%'],
    sz_fuxi: ['伏羲琴', 'hands', null, ['atk', 'cdr', 'crit', 'critD', 'spd'], [['den', 3], ['toki', 3]], '每 8 秒奏一聲：身邊 1.8 身高內的敵人受 90% 傷害、停頓 0.5 秒'],
    sz_nuwa: ['女媧石', 'body', null, ['hp', 'def', 'hp', 'def', 'ls'], [['goho', 3], ['mi', 3]], '生命低於 50% 時，受到的傷害 −25%'],
    sz_kunlun: ['崑崙鏡', 'charm', null, ['crit', 'critD', 'cdr', 'atk', 'mf'], [['toki', 3], ['den', 3]], '受到傷害時 20% 把傷害反照給最近的敵人（100%）'],
    sz_hunshi: ['混鐵棍', 'weapon', 'naginata', ['atk', 'critD', 'hp', 'def', 'atk'], [['shin', 3], ['ikari', 3]], '重擊時 25% 再打一下 100%'],
    sz_duotian: ['墮天大劍', 'weapon', 'nodachi', ['atk', 'crit', 'critD', 'ls', 'atk'], [['en', 3], ['kon', 3]], '打倒敵人後 3 秒內攻擊 +15%（最多疊 3 層）'] };
  for (const id in T) MB.UQ[id] = T[id];
  const RELIC = ['sz_xuanyuan', 'sz_donghuang', 'sz_haotian', 'sz_pangu', 'sz_lianyao', 'sz_kongtong', 'sz_shennong', 'sz_fuxi', 'sz_nuwa', 'sz_kunlun'];
  const AWMAX = 5, awOf = it => (it && it.aw) || 0;
  const k = it => (1 + (it.lv || 1) / 100) * (it.rk || 1) * (1 + 0.1 * awOf(it));
  /* 名字、說明 */
  const nm0 = R.name.bind(R); R.name = function (it) { const n = nm0(it); return it && T[it.uq] && awOf(it) ? n + '・覺醒 ' + awOf(it) : n; };
  (function hl() { if (!G.RUNE || !G.RUNE.lines) return setTimeout(hl, 60); const l0 = G.RUNE.lines; G.RUNE.lines = function (it) { const L = l0.apply(this, arguments) || [];
      if (it && T[it.uq] && L[0] && /^◆ 名物特效/.test(L[0][0])) L[0] = [L[0][0].replace(/強度 ×[\d.]+/, '強度 ×' + k(it).toFixed(2)), L[0][1]];
      if (it && T[it.uq] && RELIC.includes(it.uq)) L.push(['◇ 神器覺醒 ' + awOf(it) + '／' + AWMAX + '（每階詞條 ×1.08、特效 +10%）', '#f3d98a']); return L; }; })();
  /* ---------- 二、取得與覺醒 ---------- */
  const all = () => { const d = R.d(); return Object.values(d.eq || {}).concat(d.bag || []).filter(it => it && it.uq); };
  const find = id => all().filter(it => it.uq === id).sort((a, b) => awOf(b) - awOf(a))[0] || null;
  const lvNow = () => (R.effLv ? R.effLv() : R.d().lv);
  let fullT = 0;
  function give(id, why) { const f = F(), d = R.d(); if (f['szg_' + id]) return true; if (d.bag.length >= d.bagMax) { if (Date.now() - fullT > 60000) { fullT = Date.now(); G.UI.toast('背包滿了——空出位置後，「' + T[id][0] + '」會自動放進去'); } return false; }
    const it = MB.make(id, lvNow()); if (!it) return false; R.addItem(it); f['szg_' + id] = 1; G.SAVE.markDirty(); G.UI.banner('取得　' + T[id][0], why || '名物裝備，已放進背包'); applyQ(id); return true; }
  function awaken(id, why) { const it = find(id); if (!it) { const q = F().szg_awq = F().szg_awq || {}; q[id] = (q[id] || 0) + 1; G.SAVE.markDirty(); return false; }
    if (awOf(it) >= AWMAX) { G.UI.toast(T[id][0] + ' 已經是最高覺醒'); return false; }
    const a0 = awOf(it), r = (1 + 0.08 * (a0 + 1)) / (1 + 0.08 * a0); it.aff = (it.aff || []).map(a => [a[0], Math.round(a[1] * r * 10) / 10]); it.aw = a0 + 1;
    R.recalc(); G.SAVE.markDirty(); fx('holy_burst', H.x, H.y - 60, 50); G.UI.banner(T[id][0] + '　覺醒 ' + it.aw, why || '詞條 ×1.08、特效 +10%'); return true; }
  function applyQ(id) { const q = F().szg_awq; if (!q || !q[id]) return; let n = q[id]; delete q[id]; while (n-- > 0) awaken(id, '器冢的覺醒補上了'); }
  const LOST = ['sz_kongtong', 'sz_shennong', 'sz_fuxi', 'sz_nuwa', 'sz_kunlun'], VOIDAW = { 6: 'sz_lianyao', 7: 'sz_haotian', 8: 'sz_pangu', 9: 'sz_donghuang', 10: 'sz_xuanyuan' };
  function check() { const f = F(); if (!f || !G.SAVE.data.rpg) return; if (G.DLG && G.DLG.active()) return;
    if (f.sz_end) for (const id of ['sz_xuanyuan', 'sz_donghuang', 'sz_haotian', 'sz_pangu', 'sz_lianyao']) if (!f['szg_' + id] && !give(id, '虛空之陣的神器，回到了你手上')) return;
    const fl = f.qz_floor || 0; for (let i = 0; i < 5; i++) if (fl >= i + 1 && !f['szg_' + LOST[i]] && !give(LOST[i], '器冢・失卻之陣的力量')) return;
    for (let n = 6; n <= 10; n++) if (fl >= n && !f['szg_aw' + n] && f['szg_' + VOIDAW[n]]) { f['szg_aw' + n] = 1; G.SAVE.markDirty(); awaken(VOIDAW[n], '器冢第 ' + n + ' 層的器魂，把力量交給了你'); }
    if (f.nm_clear && !f.szg_sz_hunshi && !give('sz_hunshi', '牛魔王的混鐵棍')) return;
    if (f.sa_clear && !f.szg_sz_duotian) give('sz_duotian', '撒旦的墮天大劍'); }
  setInterval(() => { try { check(); } catch (e) {} }, 2000);
  /* ---------- 三、特效 ---------- */
  let ON = {}; const rc0 = R.recalc.bind(R); R.recalc = function () { const r = rc0.apply(this, arguments); ON = {}; const d = R.d(); for (const s in d.eq) { const it = d.eq[s]; if (it && T[it.uq]) ON[it.uq] = it; } return r; };
  const on = id => ON[id];
  const ST = {}, st = (key, v) => { const o = ST[key] || (ST[key] = { n: 0, v: 0 }); o.n++; o.v += v || 0; };
  const cd = {}; const ready = (key, s) => { if ((cd[key] || 0) > G.t) return false; cd[key] = G.t + Math.round(s * 60); return true; };
  const rdmg = (e, m, big, key) => { if (alive(e)) { const h0 = e.hp; G.damageOni(e, m, !!big, false, { rune: 1 }); if (key) st(key, h0 - e.hp); } };
  const HK = () => G.HERO_H * SC.depth(H.y);
  /* 打中敵人（只算主角自己的攻擊） */
  const do0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const own = !(opt && (opt.party || opt.rune)) && e && !e.ally;
    if (own && on('sz_xuanyuan') && (e.boss || e.bb) && G.DZ) { G.DZ.add(0.2 * k(on('sz_xuanyuan'))); st('xyBoss'); }
    const r = do0.apply(this, arguments); if (!own || !big) return r;
    try { const hk = HK(), f = H.face || 1;
      if (on('sz_xuanyuan') && Math.random() < 0.2 && ready('xy', 2)) { const m = 1.5 * k(on('sz_xuanyuan')); fx('holy_glint', H.x + f * hk, H.y - hk * 0.5, 30); for (const q of G.E) if (alive(q) && (q.x - H.x) * f > 0 && Math.abs(q.x - H.x) < hk * 2.5 && Math.abs(q.y - H.y) < hk * 0.4) rdmg(q, m, true, 'xy'); }
      if (on('sz_pangu') && ready('pg', 5)) { const m = 1.8 * k(on('sz_pangu')), cx = H.x + f * hk * 0.8; fx('stone_crack', cx, H.y, 40); G.SC.shake = Math.max(G.SC.shake || 0, 4); for (const q of G.E) if (alive(q) && Math.hypot(q.x - cx, (q.y - H.y) * 1.6) < hk * 1.4) rdmg(q, m, true, 'pg'); }
      if (on('sz_hunshi') && Math.random() < 0.25) { const m = 1.0 * k(on('sz_hunshi')); setTimeout(() => { rdmg(e, m, true, 'hs'); fx('kick_impact', e.x, e.y - 40, 25); }, 120); } } catch (x) { G.SZGEAR && (G.SZGEAR.err = String(x.stack || x)); }
    return r; };
  /* 打倒敵人 */
  const ok0 = R.onKill; R.onKill = function (e) { const r = ok0.apply(this, arguments); try {
      if (on('sz_lianyao') && Math.random() < 0.25) { H.hp = Math.min(H.hpMax, H.hp + Math.ceil(H.hpMax * 0.03 * k(on('sz_lianyao')))); st('ly'); const dq = R.d(); dq.qi = Math.min(100, (dq.qi || 0) + 3); fx('inward_vortex', e.x, e.y - 30, 30); }
      if (on('sz_duotian') && G.BUFF) { const L = G.BUFF.list('atk').filter(q => /^dt/.test(q.src)).length; G.BUFF.add('atk', Math.round(15 * k(on('sz_duotian'))), 180, 'dt' + (L % 3)); st('dt'); fx('dark_wave', H.x, H.y - 30, 25); } } catch (x) {} return r; };
  /* 受到傷害 */
  let still = 0, lx = 0, ly = 0;
  const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) {
    if (on('sz_kongtong') && still >= 10) { atk *= 1 - 0.2 * Math.min(1.5, k(on('sz_kongtong'))); st('kt'); }
    if (on('sz_nuwa') && H.hp < H.hpMax * 0.5) { atk *= 1 - 0.25 * Math.min(1.4, k(on('sz_nuwa'))); st('nw'); }
    const hp0 = H.hp, r = hh0.apply(this, arguments);
    try { if (on('sz_donghuang') && hp0 > 0 && H.hp <= 0 && ready('dh', 90)) { H.hp = 1; H.inv = Math.max(H.inv || 0, 120); st('dh'); fx('holy_burst', H.x, H.y - 60, 50); G.UI.banner('東皇鐘響了', '時間停了一瞬——你還站著'); }
      if (on('sz_kunlun') && H.hp < hp0 && Math.random() < 0.2) { let best = null, bd = HK() * 3; for (const q of G.E) if (alive(q)) { const dd = Math.hypot(q.x - H.x, q.y - H.y); if (dd < bd) { bd = dd; best = q; } } if (best) { fx('holy_glint', best.x, best.y - 40, 25); rdmg(best, 1.0 * k(on('sz_kunlun')), false, 'kl'); } } } catch (x) {}
    return r; };
  /* 計時：站穩、鎮住、琴聲、回血 */
  setInterval(() => { try { if (!G.SAVE.data.rpg || G.mode !== 'play' || (G.DLG && G.DLG.active())) return;
      if (Math.abs(H.x - lx) < 1 && Math.abs(H.y - ly) < 1) still++; else still = 0; lx = H.x; ly = H.y;
      const hk = HK();
      if (on('sz_haotian') && ready('ht', 10)) { let n = 0; for (const q of G.E) if (alive(q) && Math.hypot(q.x - H.x, (q.y - H.y) * 1.6) < hk * 1.6) { q.stun = Math.max(q.stun || 0, Math.round(60 * Math.min(1.5, k(on('sz_haotian'))))); n++; } if (n) st('ht', n); if (n) fx('ice_spires', H.x, H.y, 35); }
      if (on('sz_fuxi') && ready('fx', 8)) { const m = 0.9 * k(on('sz_fuxi')); let n = 0; for (const q of G.E) if (alive(q) && Math.hypot(q.x - H.x, (q.y - H.y) * 1.6) < hk * 1.8) { rdmg(q, m, false, 'fx'); q.stun = Math.max(q.stun || 0, 30); n++; } if (n) fx('wail', H.x, H.y - hk * 0.4, 35); }
      if (on('sz_shennong') && ready('sn', 5) && H.hp > 0 && H.hp < H.hpMax) { const p = (H.hp < H.hpMax * 0.3 ? 0.04 : 0.02) * Math.min(1.5, k(on('sz_shennong'))); const a = Math.ceil(H.hpMax * p); H.hp = Math.min(H.hpMax, H.hp + a); st('sn', a); fx('shrine_heal', H.x, H.y - 30, 25); }
    } catch (x) {} }, 100);
  /* ---------- 四、給 351（鎮妖塔兌換）與測試用 ---------- */
  G.SZGEAR = { T, RELIC, AWMAX, find, awaken, give, check, owned: () => RELIC.filter(id => find(id)).map(id => ({ id, n: T[id][0], aw: awOf(find(id)) })), on: id => !!on(id), ST, cd, still: v => (v == null ? still : (still = v)) };
})();
