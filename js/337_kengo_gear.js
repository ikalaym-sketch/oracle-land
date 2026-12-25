/* ==========================================================================
 * 檔案    : js/337_kengo_gear.js
 * 版本    : r3.848.0  (2026-12-26)　身法改 8 系 27 招、身法天賦 7 項重做、劍聖判定補上；第一章加 5 種小型怪與等級調整；33 段任務開場；修幻步三閃飛到地圖邊、招式衝出邊界、合戰大將不下令
 * 舊版    : r3.838.0  (2026-12-24)　劇情模式特效全面換新：頭目 98、劍豪對決、龍篇、夥伴 8、一般妖怪改用天下爭霸同一套特效；裝備技 29 招照說明修正效果並換新特效；裝備技頁補說明、圖示、強度
 * 舊版    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.753.0  (2026-12-14)　修羅首勝專屬裝備直接進背包（不再掉地上），背包滿先寄放、有空位自動領回
 * 舊版    : r3.752.0  (2026-12-14)　匯出 KENGO.GEAROF 給再戰頁顯示專屬裝備名
 * 舊版    : r3.751.0  (2026-12-14)　劍豪裝備技 13 招：自畫線／圈／弧換成招式素材（突刺光痕、刀光素材、義經居合斬、裂地爆裂、風壓、水花、鎖鏈），架勢改成身上護光；每招加主角出招動作
 * 說明    : 一、比照名物：固定名稱、固定 5 條強化詞條＋2 條 Lv3 靈紋，等級＝主角等級＋難度加成；特效強度 ×(1＋等級/100)×靈紋強度。名字顯示「【劍豪】」。
 *           二、掉落（336 決鬥打贏時呼叫 G.KENGO.gear）：
 *               ・修羅以上第一次打贏：必掉完整版（固定特效＋裝備技）。之後修羅以上：改掉一件高品質一般裝備。
 *               ・修羅以下（含故事決鬥）：掉同名稀品版（沒有固定特效、沒有裝備技）。
 *           三、固定特效
 *               ・居合之鞘（護符）：站定 0.5 秒後的普攻第 1 段＝居合拔刀：必定會心、傷害 +150%，刀前一線白光。
 *               ・鹿島之草鞋（腳）：架擋或用身法後 0.3 秒內被攻擊，自動反擊身前的敵人 250%（0.5 秒一次）。
 *               ・一刀之鍔（護符）：招式連段每接一招，下一招 +12%（最多 +60%，斷招重算）。
 *           四、裝備技（走 257 的「裝」鍵；受測試頁「技能無冷卻」影響）
 *               ・卍拔（居合之鞘）15 秒：收刀蓄勢 0.6 秒（無敵）→ 前衝斬穿 3 身高，路徑上的敵人 900%。
 *               ・一之太刀（鹿島之草鞋）15 秒：架勢 0.8 秒；期間被打＝不受傷，反斬攻擊者 1200%；沒被打＝結束時斬身前 600%。
 *               ・一刀・切落（一刀之鍔）20 秒：往前直線連斬 5 刀各 240%，最後一刀 600%。
 * 存檔    : 物品 it.uq＝kg_saya／kg_waraji／kg_tsuba（完整版）；it.kgR＝稀品版；rpg.dojo.kgg[劍豪]＝已拿過完整版
 * 依賴    : 100_meibutsu（G.MEIBUTSU：UQ、make、ON）、257_eqskill（G.ESK.L）、336_kengo（G.KENGO）、331_movecombo（G.MCOMBO）、03_actors、76_vfx
 * ========================================================================== */
'use strict';
(function () {
  const R = G.RPG, H = G.H, SC = G.SC, MB = G.MEIBUTSU, DJ = G.DOJO; if (!R || !MB || !DJ) return;
  const HH = () => G.HERO_H, K = y => HH() * SC.depth(y), alive = e => e && !e.ally && e.st !== 'dead' && e.hp > 0, sec = s => Math.round(s * 60), VX = () => G.VX || {};
  const GEAR = {
    kg_saya: ['居合之鞘', 'charm', null, ['crit', 'critD', 'atk', 'cdr', 'hp'], [['zan', 3], ['toki', 3]], '站定 0.5 秒後的普攻第 1 段變居合拔刀：必定會心、傷害 +150%｜裝備技「卍拔」：收刀蓄勢後前衝斬穿 3 身高，路徑 900%（15 秒）'],
    kg_waraji: ['鹿島之草鞋', 'feet', null, ['def', 'hp', 'spd', 'crit', 'critD'], [['goho', 3], ['kaze', 3]], '架擋或用身法後 0.3 秒內被攻擊，自動反擊 250%｜裝備技「一之太刀」：架勢 0.8 秒，被打＝無傷反斬 1200%，沒被打＝斬 600%（15 秒）'],
    kg_tsuba: ['一刀之鍔', 'charm', null, ['atk', 'spd', 'critD', 'crit', 'cdr'], [['zan', 3], ['ikari', 3]], '招式連段每接一招，下一招 +12%（最多 +60%）｜裝備技「一刀・切落」：直線連斬 5 刀各 240%＋最後 600%（20 秒）'],
    kg_hachigane: ['蜻蛉之鉢金', 'head', null, ['atk', 'critD', 'hp', 'def', 'crit'], [['ikari', 3], ['shin', 3]], '普攻第 3 段變「雲耀」：傷害 +80%、地裂｜裝備技「雲耀」：大吼蓄力 1 秒（無敵）→ 直劈 1800%，周圍 2.4 身高地裂（25 秒）'],
    kg_tekko: ['無刀之手甲', 'hands', null, ['def', 'hp', 'crit', 'atk', 'cdr'], [['goho', 3], ['mi', 3]], '無刀取冷卻 −50%；成功後下一擊 +100%，該敵人 10 秒攻擊 −30%｜裝備技「無刀取」：抓住前方一個敵人摔出去 450%＋暈 3 秒（頭目只受傷害）（15 秒）'],
    kg_monohoshi: ['物干竿', 'weapon', 'nodachi', ['atk', 'crit', 'critD', 'spd', 'cdr'], [['kaze', 3], ['zan', 3]], '普攻最後一段打中後追加「燕返」80%｜裝備技「燕返・祕」：斬下、斬上各 750%，第二刀把敵人挑飛（20 秒）'],
    kg_niten: ['二天之鍔', 'charm', null, ['atk', 'spd', 'crit', 'hp', 'critD'], [['zan', 3], ['goho', 3]], '普攻每下追加副手短刀斬 40%；招式連段中受到的傷害 −25%｜裝備技「二天・擲刀」：擲刀貫穿直線 450%＋釘住 3 秒，再衝到被釘住的敵人面前二刀交叉斬 900%（20 秒）'],
    kg_haori: ['新陰之羽織', 'body', null, ['def', 'hp', 'hp', 'crit', 'cdr'], [['toki', 3], ['goho', 3]], '被攻擊時 15% 機率「轉」：不受傷，閃到側面反擊 200%（3 秒一次）｜裝備技「活人劍・轉」：2 秒內化解所有攻擊，每次反擊 375%（25 秒）'],
    kg_somebaori: ['吉岡染羽織', 'body', null, ['atk', 'crit', 'def', 'hp', 'spd'], [['zan', 3], ['en', 3]], '普攻第 2 段變三連袈裟斬（每下 50%）｜裝備技「京八流・連斬」：前進連斬 6 刀各 225%（20 秒）'],
    kg_tetsuwa: ['鐵環木刀', 'weapon', 'nodachi', ['atk', 'critD', 'hp', 'def', 'crit'], [['shin', 3], ['ikari', 3]], '普攻第 3 段與最後一段暈眩 0.8 秒｜裝備技「鐵環砸地」：砸地 1350%，周圍暈 2 秒（25 秒）'],
    kg_kamewari: ['瓶割刀', 'weapon', 'katana', ['atk', 'atk', 'critD', 'ls', 'crit'], [['ikari', 3], ['kon', 3]], '每擊殺攻擊 +6%（最多 10 層、10 秒）；生命低於 50% 時招式吸血 5%｜裝備技「瓶割」：劈落 1500%，無視護甲、架擋與護盾（20 秒）'],
    kg_ipponba: ['天狗之一本齒', 'feet', null, ['spd', 'crit', 'critD', 'hp', 'cdr'], [['kaze', 3], ['toki', 3]], '身法無敵時間 +50%，用身法後下一擊必定會心｜裝備技「天狗跳斬」：跳到最近的敵人頭上劈下 1200%＋衝擊（15 秒）'],
    kg_kusari: ['鎖鎌之鏈', 'hands', null, ['atk', 'crit', 'cdr', 'hp', 'def'], [['den', 3], ['goho', 3]], '招式打中時 20% 甩鏈，把 3 身高內最近的另一個敵人拉到面前｜裝備技「鎖鎌・纏」：鏈纏直線第一個敵人拉回、束縛 2 秒（頭目 0.8 秒），接鐮刀斬 600%（15 秒）'] };
  const OF = { hayashizaki: 'kg_saya', bokuden: 'kg_waraji', ittosai: 'kg_tsuba', togo: 'kg_hachigane', sekishusai: 'kg_tekko', kojiro: 'kg_monohoshi', musashi: 'kg_niten', nobutsuna: 'kg_haori', seijuro: 'kg_somebaori', denshichiro: 'kg_tetsuwa', zenki: 'kg_kamewari', tokaku: 'kg_ipponba', baiken: 'kg_kusari' };
  for (const k in GEAR) MB.UQ[k] = GEAR[k];   /* 不放進 UK：不會被一般名物隨機抽到 */
  const nm0 = R.name.bind(R); R.name = function (it) { if (it && it.uq && GEAR[it.uq]) return '【劍豪】' + GEAR[it.uq][0]; if (it && it.kgR && GEAR[it.kgR]) return GEAR[it.kgR][0]; return nm0(it); };
  const ON = id => (MB.ON() || {})[id];
  const kOf = it => (1 + Math.min(100, it.lv || 1) / 200) * (1 + ((it.rk || 1) - 1) * 0.5);   /* r3.832.0：同 100（名物強度） */

  /* ---------- 掉落 ---------- */
  const diffOff = di => [0, 0, 5, 12, 20][di || 1];
  function give(it, why) { if (!it) return; G.LOOT.push({ x: H.x + 30, y: H.y + 6, t: 0, kind: 'item', it }); G.UI.banner(why, R.name(it)); }
  function rare(id, lv) { const it = MB.make(id, lv); if (!it) return null; delete it.uq; delete it.rn; it.kgR = id; it.q = 3; it.aff = (it.aff || []).slice(0, R.QUAL[3].aff); it.bv = 1; it.rk = 1; return it; }
  setInterval(() => { try { const o = DJ.st(), P = o && o.kgp; if (!P || !P.length || !G.SAVE.data) return; const d = R.d(); let mv = 0; while (P.length && d.bag.length < d.bagMax) { const it = P.shift(); d.bag.push(it); mv++; G.UI.toast('玄齋寄放的【' + R.name(it) + '】已放進背包'); } if (mv) G.SAVE.markDirty(); } catch (e) {} }, 2000);   /* r3.753.0 寄放領回 */
  G.KENGO.GEAROF = OF;   /* r3.752.0：給再戰頁顯示專屬裝備名 */
  G.KENGO.gear = function (kid, di) { const id = OF[kid]; if (!id) return; const o = DJ.st(), got = (o.kgg = o.kgg || {}), lv = (R.d().lv || 1) + diffOff(di);
    if (di >= 3 && !got[kid]) { got[kid] = 1; const it = MB.make(id, lv); if (it) { const d = R.d(); if (d.bag.length < d.bagMax) { d.bag.push(it); G.UI.banner('劍豪專屬裝備！已放進背包', R.name(it)); } else { (o.kgp = o.kgp || []).push(it); G.UI.banner('背包滿了——玄齋先替你保管', R.name(it)); } } G.SAVE.markDirty(); return; }   /* r3.753.0：專屬裝備不掉地上（離開地圖會消失），直接進背包；滿了先寄放 */
    if (di >= 3) { let it = null; for (let i = 0; i < 120; i++) { it = R.roll(lv, (SC.def && SC.def.region) || 'wind'); if (it && it.q >= 4) break; } if (it && it.q < 4) it.q = 4; give(it, '劍豪的謝禮'); return; }
    give(rare(id, lv), '劍豪留下的東西'); };

  /* ---------- 固定特效 ---------- */
  let still = 0, lx = 0, ly = 0, lastDef = -99, waCd = 0;
  (function hkS() { if (!G.STORY || !G.STORY.step) return setTimeout(hkS, 80); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0();
    if (!H.act && Math.abs(H.x - lx) < 0.5 && Math.abs(H.y - ly) < 0.5) still++; else if (!H.act) still = 0; lx = H.x; ly = H.y;
    const a = H.act; if (a && !a._kgS) { a._kgS = 1; a._still = still; still = 0; }
    if (H.guard || (a && (a.kind === 'dodge' || a.kind === 'dash'))) lastDef = G.t;
    const ib = ON('kg_ipponba'); if (ib && a && (a.kind === 'dodge' || a.kind === 'dash') && !a._ib) { a._ib = 1; H.inv = Math.max(H.inv || 0, Math.round((a.T || 24) * 0.5) + 12); X.crit = 1; }
    stepEsk(); }; })();
  { const R2 = G.RPG, k0 = R2.onKill.bind(R2); let kn = 0; R2.onKill = function (e) { k0(e); const it = ON('kg_kamewari'); if (it && e && !e.ally && G.BUFF) { G.BUFF.add('atk', 6, 600, 'kamewari' + (kn++ % 10)); } }; }
  (function hkD() { if (!G.damageOni) return setTimeout(hkD, 80); const d0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) {
    if (!opt || !opt.party) { const a = H.act, Z = G.DZ;
      const sy = ON('kg_saya'); if (sy && a && a.kind === 'atk' && H.combo === 0 && (a._still || 0) >= 30) { fc = true; Z.add(1.5 * kOf(sy)); if (!a._iaiFx) { a._iaiFx = 1; const y = H.y - K(H.y) * 0.55; line(H.x, y, H.x + H.face * K(H.y) * 2.2, y, 4, '190,220,255', 14); } arguments[3] = true; }
      const ts = ON('kg_tsuba'), MC = G.MCOMBO; if (ts && a && a._mc && MC && MC.n > 1) Z.add(Math.min(0.6, 0.12 * (MC.n - 1)) * kOf(ts));
      const hc = ON('kg_hachigane'); if (hc && a && a.kind === 'atk' && H.combo === 2) { Z.add(0.8 * kOf(hc)); if (!a._unyo) { a._unyo = 1; if (VX().crack) VX().crack({ x: e.x, y: e.y, r: 1.2, n: 8 }); SC.shake = Math.max(SC.shake || 0, 4); } }
      if (X.boost && !X.inExtra) { X.boost = 0; Z.add(1.0); }
      const nt = ON('kg_niten'); if (nt && a && a.kind === 'atk' && !X.inExtra && !a._nt) { a._nt = 1; const tg = e; G.STORY.later(5, () => extra(tg, 0.4 * kOf(nt), '255,240,220', 0)); }
      const sb = ON('kg_somebaori'); if (sb && a && a.kind === 'atk' && H.combo === 1 && !X.inExtra && !a._sb) { a._sb = 1; const tg = e; for (let i = 1; i <= 2; i++) G.STORY.later(i * 5, () => extra(tg, 0.5 * kOf(sb), '255,120,90', i % 2)); }
      const tw = ON('kg_tetsuwa'); if (tw && a && a.kind === 'atk' && !X.inExtra) { const W2 = G.WPN && G.WPN.cur && G.WPN.cur(), last2 = W2 && W2.combo ? W2.combo.length - 1 : 2; if ((H.combo === 2 || H.combo === last2) && !(e.boss || e.bb)) e.stun = Math.max(e.stun || 0, 48); }
      const kw2 = ON('kg_kamewari'); if (kw2 && a && a.kind === 'skill' && H.hp < H.hpMax * 0.5) { const hp0 = e.hp; G.STORY.later(1, () => { const dd = hp0 - e.hp; if (dd > 0) H.hp = Math.min(H.hpMax, H.hp + dd * 0.05 * kOf(kw2)); }); }
      if (X.crit) { X.crit = 0; arguments[3] = true; }
      const ks2 = ON('kg_kusari'); if (ks2 && a && a.kind === 'skill' && !a._ks && Math.random() < 0.2) { a._ks = 1; let b = null, bd = 1e9; for (const q of G.E) { if (!alive(q) || q === e || q.boss || q.bb) continue; const dd = Math.hypot(q.x - H.x, q.y - H.y); if (dd < K(H.y) * 3 && dd < bd) { bd = dd; b = q; } }
        if (b) { const tx = H.x + H.face * K(H.y) * 0.8; line(H.x, H.y - K(H.y) * 0.5, b.x, b.y - K(b.y) * 0.5, 2, '210,200,170', 10); if (SC.walkable(tx, H.y)) { b.x = tx; b.y = H.y + 4; } b.stun = Math.max(b.stun || 0, 30); } }
      const mh = ON('kg_monohoshi'); if (mh && a && a.kind === 'atk' && !X.inExtra && !a._mh) { const W = G.WPN && G.WPN.cur && G.WPN.cur(), last = W && W.combo ? W.combo.length - 1 : 2; if (H.combo === last) { a._mh = 1; const tg = e; G.STORY.later(8, () => extra(tg, 0.8 * kOf(mh), '220,200,255', 1)); } } }
    return d0.apply(this, arguments); }; })();
  const X = { boost: 0, inExtra: 0 };
  function extra(e, m, col, up) { if (!alive(e)) return; X.inExtra = 1; try { G.damageOni(e, m, !!up); } finally { X.inExtra = 0; } arcFx({ x: H.x, y: H.y, face: H.face }, 1.5, col, up); }
  (function hkH() { if (!G.hurtHero) return setTimeout(hkH, 80); const h0 = G.hurtHero; G.hurtHero = function (atk, srcX) {
    ESKS.src = srcX;
    const r = h0.apply(this, arguments); const w = ON('kg_waraji'); if (r && w && G.t - lastDef <= 18 && G.t >= waCd) { waCd = G.t + 30; counter(nearest(srcX), 2.5 * kOf(w)); } return r; }; })();
  /* 一之太刀：在扣血管線（GROW.taken）攔下——hurtHero 外層還有別的模組，放這裡最穩 */
  let haCd = 0;
  (function hkG2() { if (!G.GROW || !G.GROW.taken) return setTimeout(hkG2, 80); const t0 = G.GROW.taken; G.GROW.taken = function (d) { const src = G.CURFOE;
    if (ESKS.ten > G.t) { if (G.t >= (ESKS.tenCd || 0)) { ESKS.tenCd = G.t + 20; const e = alive(src) ? src : nearest(ESKS.src), it = ON('kg_haori'); H.inv = Math.max(H.inv || 0, 12); if (KU().spark) KU().spark(H.x + (H.face || 1) * K(H.y) * 0.4, H.y, 12); G.STORY.later(1, () => { turnTo(e); counter(e, 3.75 * (it ? kOf(it) : 1)); }); } return 0; }   /* 每 1/3 秒最多反擊一次 */
    const ha = ON('kg_haori'); if (ha && G.t >= haCd && Math.random() < 0.15) { haCd = G.t + 180; const e = alive(src) ? src : nearest(ESKS.src); G.STORY.later(1, () => { turnTo(e); counter(e, 2 * kOf(ha)); }); G.UI.toast('轉'); return 0; }
    let v = t0.apply(this, arguments); const tk = ON('kg_tekko'); if (tk && src && src._weakT > G.t) v = Math.round(v * 0.7);
    const nt = ON('kg_niten'), MC = G.MCOMBO; if (nt && MC && MC.n > 1 && H.act && H.act._mc) v = Math.round(v * 0.75); return v; }; })();
  function turnTo(e) { if (!e) return; const side = Math.random() < 0.5 ? -1 : 1, nx = e.x + side * K(e.y) * 1.0; if (VX().ghost) VX().ghost(12); if (SC.walkable(nx, e.y)) { H.x = nx; H.y = e.y + 4; } H.face = Math.sign(e.x - H.x) || H.face; }
  DJ.mutoK = () => ON('kg_tekko') ? 0.5 : 1;
  DJ.onMuto = e => { if (!ON('kg_tekko')) return; X.boost = 1; if (e) e._weakT = G.t + 600; };
  (function hkG() { if (!G.GROW || !G.GROW.taken) return setTimeout(hkG, 80); const t0 = G.GROW.taken; G.GROW.taken = function () { if (ESKS.ichi) { const e = nearest(ESKS.src), it = ON('kg_waraji'); ESKS.ichi = 0; ESKS.ichiT = 0; H.inv = 30; G.STORY.later(1, () => counter(e, 12 * (it ? kOf(it) : 1), '一之太刀')); return 0; } return t0.apply(this, arguments); }; })();
  function nearest(srcX) { let b = null, bd = 1e9; for (const e of G.E) { if (!alive(e)) continue; const d = Math.hypot(e.x - (srcX === undefined ? H.x : srcX), (e.y - H.y) * 1.5) + Math.abs(e.x - H.x) * 0.3; if (d < bd && Math.abs(e.x - H.x) < K(H.y) * 3) { bd = d; b = e; } } return b; }
  function counter(e, m, ban) { if (!e) return; H.face = Math.sign(e.x - H.x) || H.face; const v = ban ? V('kg_ichi', 'ctr', P9(e)) : ESKS.ten > G.t - 6 && V('kg_ten', 'ctr', P9(e)); if (ban) pose('downward_finish', 'slam'); G.damageOni(e, m, true, true); if (!v) arcFx(H, 1.6, '255,230,170'); G.hitstop = Math.max(G.hitstop || 0, 4); if (ban) G.UI.banner(ban, '反斬'); }

  /* ---------- 特效小工具 ---------- */
  function fx(draw, life, l) { if (VX().custom) VX().custom(draw, life, l || 'o'); }
  /* r3.751.0：自畫線／圈／弧全部換成招式素材（336 的 KD.U：突刺光痕、義經劍氣、踏地波；304 刀光素材；205 ELFX） */
  const KU = () => { const u = (G.KENGO && G.KENGO.U) || {}; if (u.setE) u.setE(null); return u; }, AF = () => G.AFX;
  const COLEL = { '170,210,255': 'ice', '255,170,150': 'fire', '255,150,90': 'fire', '255,170,120': 'thunder', '220,200,255': 'water', '255,120,90': 'fire', '200,120,255': 'thunder', '200,240,255': 'wind', '210,200,170': 'water' };
  const elOf = col => COLEL[col] || 'none';
  const EL = (n, x, y, o, l) => { try { G.YSK.ELFX.go({ x, y, face: H.face || 1, mv: {}, kind: 'oni' }, n, x, y, Object.assign({ g: 1 }, o || {}), l || 40); } catch (_) {} };
  const SLF = (x, y, f, o) => G.SLASHFX && G.SLASHFX.foe ? G.SLASHFX.foe(x, y, f, o) : null;
  /* 主角出招動作（只播動作、不帶命中事件；傷害照裝備技本身算） */
  function pose() { if (!G.heroStartAct || H.hp <= 0) return; for (const n of arguments) if (G.heroStartAct(n, 'skill', { ev: [], mult: 0, _eqsk: 1 })) return; }
  function line(x0, y0, x1, y1, w, col, life) { const u = KU(), vert = Math.abs(y1 - y0) > Math.abs(x1 - x0);
    if (u.beam) u.beam(x0, y0, x1, y1, w, col, life);
    if (vert) { const gx = (x0 + x1) / 2, gy = Math.max(y0, y1); SLF(gx - (H.face || 1) * K(gy) * 0.2, gy, H.face || 1, { el: elOf(col), k: Math.min(1.9, Math.max(1, w / 4)), heavy: true, idx: 1 }); }
    else if (w >= 5 && AF()) AF().play('b_yoshitsune', 'fx_yoshitsune_sheath_flash', { x: x0, y: y0, size: K(y0) * 1.4, add: 1, tpf: 3 }); }
  function arcFx(o, r, col, up) { const f = o.face || 1; if (!SLF(o.x, o.y, f, { el: elOf(col), k: Math.max(0.85, Math.min(1.9, r / 1.45)), heavy: r >= 1.9, idx: up ? 1 : 0 }) && KU().arc) KU().arc(o, r, col, { a0: up ? 1.3 : -1.6, a1: up ? -1.2 : 0.9 }); }
  function ring(x, y, r0, r1, col, life) { const u = KU();
    if (r1 > r0 && life >= 48) { const n = col === '255,235,170' ? 'protective_ward' : col === '255,150,90' ? '' : 'shrine_heal'; if (n) for (let t = 0; t < life; t += 24) later(t, () => EL(n, H.x, H.y, {}, 40)); return; }   /* 架勢：身上持續護光（活人劍＝金色護罩、一之太刀＝白光；雲耀已有蓄劍光） */
    if (u.ring) u.ring(x, y, r0, r1, col, life); }
  /* 鎖鏈（跟梅軒同一張鎖鏈圖） */
  const chainImg = new Image(); chainImg.src = 'a/p/kg_fx_chain.webp?v=' + (G.VER || 1);
  function chainTo(x0, y0, x1, life) { const f = Math.sign(x1 - x0) || 1, L1 = Math.abs(x1 - x0), y = y0, k = K(H.y); fx((q, c) => { if (!chainImg.complete) return; const p = q.t < life * 0.4 ? q.t / (life * 0.4) : 1 - (q.t - life * 0.4) / (life * 0.6), fr = Math.floor(q.t / 2) % 8;
      c.save(); c.translate(x0, y); c.scale(f, 1); c.drawImage(chainImg, (fr % 2) * 307, Math.floor(fr / 2) * 72, 307, 72, 0, -k * 0.2, Math.max(1, L1 * Math.max(0, p)), k * 0.4); c.restore(); }, life); }
  const inLane = (e, x0, x1, y) => e.x >= Math.min(x0, x1) - 12 && e.x <= Math.max(x0, x1) + 12 && Math.abs(e.y - y) < K(y) * 0.7;

  /* ---------- 裝備技 ----------
   * 畫面在 VF（431／436 的招式圖，跟天下爭霸同一套）；傷害、距離、異常照說明寫。V()＝圖還沒到時回 false，改畫原本的刀光
   * pin：出招動作自己帶的前衝、後退不算數，位移只照這裡寫的走 */
  const ESKS = { ichi: 0, ichiT: 0, q: [], pin: null, glide: null }, V = (id, seg, o) => !!(G.ESK && G.ESK.vf && G.ESK.vf(id, seg, o));
  const cutArea = (r, m, y9) => { for (const e of G.E) if (alive(e) && (e.x - H.x) * H.face > -K(H.y) * 0.3 && Math.abs(e.x - H.x) < K(H.y) * r && Math.abs(e.y - H.y) < K(H.y) * (y9 || 0.7)) m(e); };
  function stepEsk() { if (G.mode !== 'play' || G.DLG.active()) return; for (const j of ESKS.q.slice()) if (--j.t <= 0) { ESKS.q.splice(ESKS.q.indexOf(j), 1); try { j.f(); } catch (x) { console.warn('kgesk', x); } }
    const pl = ESKS.pull; if (pl) { const u = Math.min(1, ++pl.t / 10); if (!alive(pl.e)) ESKS.pull = null; else { pl.e.x = pl.x0 + (pl.x1 - pl.x0) * u; pl.e.y = pl.y0 + (pl.y1 - pl.y0) * u; pl.e.kb = 0; if (u >= 1) ESKS.pull = null; } }
    const g = ESKS.glide; if (g) { const u = Math.min(1, ++g.t / g.T); H.x = g.x0 + (g.x1 - g.x0) * u; H.y = g.y0 + (g.y1 - g.y0) * u; H.hop = Math.sin(u * Math.PI) * (g.hop || 0) * K(H.y); if (u >= 1) { H.hop = 0; ESKS.glide = null; if (ESKS.pin) { ESKS.pin.x = H.x; ESKS.pin.y = H.y; } } }
    else { const p = ESKS.pin; if (p) { if (--p.t <= 0 || !(H.act && H.act._eqsk)) ESKS.pin = null; else { H.x = p.x; H.y = p.y; } } }
    if (ESKS.ichiT > 0 && --ESKS.ichiT === 0 && ESKS.ichi) { ESKS.ichi = 0; const it = ON('kg_waraji'), k = it ? kOf(it) : 1; pose('downward_finish', 'slam'); if (!V('kg_ichi', 'cut', {})) arcFx(H, 1.9, '255,230,170'); cutArea(1.9, e => G.damageOni(e, 6 * k, true)); } }
  const later = (t, f) => ESKS.q.push({ t, f }), pin = t => { ESKS.pin = { x: H.x, y: H.y, t }; };
  /* 往前走 d 個身高（走得到的地方為止），回傳終點 */
  const reach = (x0, y, f, d) => { const n = Math.max(4, Math.ceil(d * 4)); let x1 = x0; for (let i = 0; i < n; i++) { const nx = x1 + f * K(y) * d / n; if (!SC.walkable(nx, y)) break; x1 = nx; } return x1; };
  const step1 = d => { const x1 = reach(H.x, H.y, H.face, d); H.x = x1; pin(8); return x1; }, big = e => !!(e.boss || e.bb), P9 = e => ({ x: e.x, y: e.y });
  const SK = [
    { id: 'kg_manji', n: '卍拔', src: '居合之鞘', cd: 15, ok: () => !!ON('kg_saya'), run() { const it = ON('kg_saya'), k = it ? kOf(it) : 1; pose('sheathe', 'charge'); if (H.act) H.act.T = Math.max(H.act.T, 40); pin(37); G.UI.banner('卍拔', '收刀蓄勢'); H.inv = Math.max(H.inv || 0, 60); if (!V('kg_manji', 'pre', { life: 36 })) ring(H.x, H.y, 2.2, 0.2, '170,210,255', 36);
      later(36, () => { const x0 = H.x, f = H.face, y = H.y, x1 = reach(x0, y, f, 3); if (VX().ghost) VX().ghost(14); H.x = x1; pose('iai_master', 'dash_attack'); pin(30); const L = G.E.filter(e => alive(e) && inLane(e, x0, x1, y));
        if (!V('kg_manji', 'cut', { x0, x1, y })) line(x0, y - K(y) * 0.55, x1, y - K(y) * 0.55, 6, '170,210,255', 20); for (const e of L) { V('kg_manji', 'hit', P9(e)); G.damageOni(e, 9 * k, true, true); }
        if (VX().flash) VX().flash(2); G.hitstop = Math.max(G.hitstop || 0, 6); G.slowT = Math.max(G.slowT || 0, 20); SC.shake = 6; }); } },
    { id: 'kg_ichi', n: '一之太刀', src: '鹿島之草鞋', cd: 15, ok: () => !!ON('kg_waraji'), run() { pose('open_guard', 'guard'); if (H.act) H.act.T = Math.max(H.act.T, 50); pin(48); G.UI.banner('一之太刀', '架勢——等對方先動'); ESKS.ichi = 1; ESKS.ichiT = 48; if (!V('kg_ichi', 'st', { life: 48 })) ring(H.x, H.y, 0.3, 1.8, '230,240,255', 48); } },
    { id: 'kg_kiri', n: '一刀・切落', src: '一刀之鍔', cd: 20, ok: () => !!ON('kg_tsuba'), run() { const it = ON('kg_tsuba'), k = it ? kOf(it) : 1; G.UI.banner('一刀・切落', '直線連斬'); H.inv = Math.max(H.inv || 0, 56);
      for (let i = 0; i < 6; i++) later(i < 5 ? 1 + i * 7 : 42, () => { const last = i === 5; step1(last ? 0.4 : 0.6); pose(last ? 'downward_finish' : i % 2 ? 'normal_2' : 'normal_1', last ? 'slam' : i % 2 ? 'attack_2' : 'attack_1'); pin(last ? 30 : 8); const f = H.face, y = H.y, cx = H.x + f * K(y) * 0.6;
        if (last) { if (!V('kg_kiri', 'end', {})) { EL('stone_crack', cx, y, {}, 50); line(cx, y - K(y) * 1.3, cx, y, 5, '255,170,150', 16); } SC.shake = 6; G.hitstop = 5; } else if (!V('kg_kiri', 'cut', { i })) line(cx - K(y) * 0.5, y - K(y) * (0.3 + 0.4 * (i % 2)), cx + K(y) * 0.5, y - K(y) * (0.7 - 0.4 * (i % 2)), 3.5, '255,170,150', 12);
        cutArea(1.6, e => G.damageOni(e, (last ? 6 : 2.4) * k, last, last)); }); } },
    { id: 'kg_unyo', n: '雲耀', src: '蜻蛉之鉢金', cd: 25, ok: () => !!ON('kg_hachigane'), run() { const it = ON('kg_hachigane'), k = it ? kOf(it) : 1; pose('charge', 'special_breath'); if (H.act) H.act.T = Math.max(H.act.T, 64); pin(61); G.UI.banner('雲耀', '喝啊啊啊——！'); H.inv = Math.max(H.inv || 0, 72);
      if (!V('kg_unyo', 'pre', { life: 60 })) { ring(H.x, H.y, 0.3, 2.4, '255,150,90', 60); if (AF()) AF().play('b_susanoo', 'fx_sword_charge', { x: H.x, y: H.y - K(H.y) * 0.9, size: K(H.y) * 1.8, add: 1, tint: '255,190,120', tpf: 3, loop: 3 }); }
      for (let i = 0; i < 6; i++) later(1 + i * 10, () => { SC.shake = Math.max(SC.shake || 0, 2); });
      later(60, () => { pose('downward_finish', 'slam'); pin(34); const y = H.y, x = H.x + H.face * K(y) * 1.2; if (!V('kg_unyo', 'cut', { x, y })) { line(x, y - K(y) * 1.6, x, y, 7, '255,170,120', 20); EL('lightning_strike', x, y); EL('stone_crack', x, y, {}, 60); } if (VX().flash) VX().flash(2); SC.shake = 10; G.hitstop = Math.max(G.hitstop || 0, 8);
        for (const e of G.E) if (alive(e) && Math.hypot(e.x - x, (e.y - y) * 1.5) < K(y) * 2.4) G.damageOni(e, 18 * k, true, true); }); } },
    { id: 'kg_muto', n: '無刀取', src: '無刀之手甲', cd: 15, ok: () => !!ON('kg_tekko'), can: () => mutoT() ? '' : '前方沒有敵人', run() { const it = ON('kg_tekko'), k = it ? kOf(it) : 1, e = mutoT(); pose('step_cut', 'thrust'); pin(26); G.UI.banner('無刀取', '奪刀'); if (!e) return; const hx = H.x + H.face * K(H.y) * 0.62;
      if (!big(e) && SC.walkable(hx, H.y)) { e.x = hx; e.y = H.y + 3; } e.stun = Math.max(e.stun || 0, big(e) ? 0 : 30); H.inv = Math.max(H.inv || 0, 30); if (!V('kg_muto', 'grab', P9(e))) { if (KU().spark) KU().spark(e.x, e.y, 14); EL('kick_impact', e.x, e.y); } G.hitstop = Math.max(G.hitstop || 0, 6);
      later(14, () => { if (!alive(e)) return; pose('turning_sweep', 'sweep'); pin(26); if (!V('kg_muto', 'thr', P9(e)) && VX().smoke) VX().smoke({ x: e.x, y: e.y, n: 6 }); G.damageOni(e, 4.5 * k, true, true); if (!big(e)) e.stun = Math.max(e.stun || 0, 180); SC.shake = 6; }); } },
    { id: 'kg_tsubame', n: '燕返・祕', src: '物干竿', cd: 20, ok: () => !!ON('kg_monohoshi'), run() { const it = ON('kg_monohoshi'), k = it ? kOf(it) : 1; pose('tsubame_master', 'multi'); pin(39); G.UI.banner('燕返・祕', ''); H.inv = Math.max(H.inv || 0, 24);
      later(5, () => { if (!V('kg_tsubame', 'dn', {})) arcFx(H, 2.2, '220,200,255'); cutArea(2.4, e => G.damageOni(e, 7.5 * k, true)); });
      later(18, () => { if (!V('kg_tsubame', 'up', {})) arcFx(H, 2.3, '255,255,255', 1); G.hitstop = Math.max(G.hitstop || 0, 5); SC.shake = Math.max(SC.shake || 0, 5); cutArea(2.4, e => { G.damageOni(e, 7.5 * k, true, true); if (!big(e)) { e.kb = H.face * 7; if (G.KT && G.KT.lift) G.KT.lift(e, 1.3); } }); }); } },
    { id: 'kg_nitenesk', n: '二天・擲刀', src: '二天之鍔', cd: 20, ok: () => !!ON('kg_niten'), run() { const it = ON('kg_niten'), k = it ? kOf(it) : 1, f = H.face, y = H.y, x0 = H.x, x1 = x0 + f * K(y) * 6, hs = []; pose('thrust', 'release'); pin(20); G.UI.banner('二天・擲刀', ''); H.inv = Math.max(H.inv || 0, 46); const v = V('kg_nitenesk', 'thr', { x0, x1, y, t: 14 }); if (!v) line(x0, y - K(y) * 0.55, x1, y - K(y) * 0.55, 3, '255,225,190', 14);
      /* 短刀飛到哪打到哪 */
      for (let i = 1; i <= 7; i++) later(1 + i * 2, () => { const xx = x0 + (x1 - x0) * i / 7; for (const e of G.E) if (alive(e) && !hs.includes(e) && inLane(e, x0, xx, y)) { hs.push(e); G.damageOni(e, 4.5 * k, false); if (!big(e)) { e.stun = Math.max(e.stun || 0, 180); e.kb = 0; } V('kg_nitenesk', 'pin', { x: e.x, y: e.y, e }); } });
      later(24, () => { let b = null, bd = 1e9; for (const e of hs) if (alive(e)) { const d = Math.abs(e.x - H.x); if (d < bd) { bd = d; b = e; } } if (b && bd > K(H.y) * 1.2) { const tx = b.x - f * K(b.y) * 0.8; if (VX().ghost) VX().ghost(12); if (SC.walkable(tx, b.y)) { H.x = tx; H.y = b.y; } H.face = Math.sign(b.x - H.x) || H.face; }   /* 接上去：釘住的人在遠處就衝到他面前 */
        pose('combo_finish_2', 'attack_3'); pin(36); });
      later(30, () => { if (!V('kg_nitenesk', 'x', {})) { arcFx(H, 2.0, '255,225,190'); arcFx(H, 2.0, '255,225,190', 1); } G.hitstop = Math.max(G.hitstop || 0, 6); SC.shake = 5; cutArea(2.0, e => G.damageOni(e, 9 * k, true, true)); }); } },
    { id: 'kg_kyo', n: '京八流・連斬', src: '吉岡染羽織', cd: 20, ok: () => !!ON('kg_somebaori'), run() { const it = ON('kg_somebaori'), k = it ? kOf(it) : 1; G.UI.banner('京八流・連斬', ''); H.inv = Math.max(H.inv || 0, 50);
      for (let i = 0; i < 6; i++) later(1 + i * 6, () => { step1(0.45); pose(i % 2 ? 'normal_2' : 'normal_1', i % 2 ? 'attack_2' : 'attack_1'); pin(i === 5 ? 20 : 7); if (!V('kg_kyo', 'cut', { i, last: i === 5 })) arcFx(H, 1.6, '255,120,90', i % 2); cutArea(1.8, e => G.damageOni(e, 2.25 * k, i === 5)); }); } },
    { id: 'kg_tetsu', n: '鐵環砸地', src: '鐵環木刀', cd: 25, ok: () => !!ON('kg_tetsuwa'), run() { const it = ON('kg_tetsuwa'), k = it ? kOf(it) : 1; pose('slam', 'downward_finish'); pin(44); G.UI.banner('鐵環砸地', ''); H.inv = Math.max(H.inv || 0, 30); V('kg_tetsu', 'pre', { life: 14 });
      later(14, () => { const x = H.x + H.face * K(H.y) * 0.9, y = H.y; if (!V('kg_tetsu', 'hit', { x, y })) { if (VX().crack) VX().crack({ x, y, r: 2.2, n: 11 }); ring(x, y, 0.2, 2.2, '255,200,140', 22); EL('press_dust', x, y, {}, 50); } SC.shake = 9; G.hitstop = Math.max(G.hitstop || 0, 7);
        for (const e of G.E) if (alive(e) && Math.hypot(e.x - x, (e.y - y) * 1.5) < K(y) * 2.2) { G.damageOni(e, 13.5 * k, true); if (!big(e)) e.stun = Math.max(e.stun || 0, 120); } }); } },
    { id: 'kg_kame', n: '瓶割', src: '瓶割刀', cd: 20, ok: () => !!ON('kg_kamewari'), run() { const it = ON('kg_kamewari'), k = it ? kOf(it) : 1; pose('downward_finish', 'slam'); pin(40); G.UI.banner('瓶割', ''); H.inv = Math.max(H.inv || 0, 30);
      later(10, () => { const x = H.x + H.face * K(H.y) * 1.0, y = H.y; if (!V('kg_kame', 'hit', { x, y })) { line(x, y - K(y) * 1.4, x, y, 6, '200,120,255', 18); EL('fk_chop', x, y); } SC.shake = 7; G.hitstop = Math.max(G.hitstop || 0, 6);
        cutArea(2.0, e => { const o = { _sh: e._sh, _dr: e._dr, _drT: e._drT, guardT: e.guardT, waitT: e.waitT, face: e.face }; if (o._sh > 0) e._sh = 0; if (o._dr) e._dr = 0; if (o._drT) e._drT = 0; if (o.guardT > 0) e.guardT = 0; if (o.waitT) e.waitT = 0; e.face = -(Math.sign(H.x - e.x) || 1); V('kg_kame', 'brk', P9(e));
          try { G.damageOni(e, 15 * k, true, true, { ign: 100 }); } finally { if (o._sh > 0) e._sh = o._sh; if (o._dr) e._dr = o._dr; if (o.waitT) e.waitT = o.waitT; if (o.guardT > 0) e.guardT = 1; e.face = o.face; } }); }); } },   /* 護盾、減傷、正面架擋、護甲都不算；架擋中的會被劈開 */
    { id: 'kg_tengu', n: '天狗跳斬', src: '天狗之一本齒', cd: 15, ok: () => !!ON('kg_ipponba'), run() { const it = ON('kg_ipponba'), k = it ? kOf(it) : 1; let b = null, bd = 1e9; for (const q of G.E) { if (!alive(q)) continue; const dd = Math.hypot(q.x - H.x, q.y - H.y); if (dd < K(H.y) * 6 && dd < bd) { bd = dd; b = q; } }
      if (b) H.face = Math.sign(b.x - H.x) || H.face; pose('jump_dash', 'rising'); if (H.act) H.act.T = Math.max(H.act.T, 24); G.UI.banner('天狗跳斬', ''); H.inv = Math.max(H.inv || 0, 40); if (VX().ghost) VX().ghost(14); if (!V('kg_tengu', 'up', {})) EL('wing_gust', H.x, H.y); let tx = b ? b.x - H.face * K(b.y) * 0.5 : reach(H.x, H.y, H.face, 2), ty = b ? b.y : H.y; if (!SC.walkable(tx, ty)) { tx = H.x; ty = H.y; }
      ESKS.glide = { t: 0, T: 17, x0: H.x, y0: H.y, x1: tx, y1: ty, hop: 1.5 };   /* 真的跳過去（原本是瞬間換位置） */
      later(18, () => { H.x = tx; H.y = ty; H.hop = 0; if (b && alive(b)) H.face = Math.sign(b.x - H.x) || H.face; pose('slam', 'land'); pin(34); const cx = H.x + H.face * K(H.y) * 0.5; if (!V('kg_tengu', 'dn', { x: cx, y: H.y })) { ring(H.x, H.y, 0.2, 1.6, '200,240,255', 20); EL('spin_gust', H.x, H.y); } SC.shake = 6; G.hitstop = Math.max(G.hitstop || 0, 5);
        for (const e of G.E) if (alive(e) && Math.hypot(e.x - cx, (e.y - H.y) * 1.5) < K(H.y) * 1.7) G.damageOni(e, 12 * k, true, true); }); } },
    { id: 'kg_matoi', n: '鎖鎌・纏', src: '鎖鎌之鏈', cd: 15, ok: () => !!ON('kg_kusari'), can: () => matoiT() ? '' : '前方沒有敵人', run() { const it = ON('kg_kusari'), k = it ? kOf(it) : 1, f = H.face, y = H.y, x0 = H.x, b = matoiT(); pose('thrust', 'release'); pin(30); G.UI.banner('鎖鎌・纏', ''); if (!b) return; H.inv = Math.max(H.inv || 0, 30);
      if (!V('kg_matoi', 'thr', { x: b.x, y: b.y })) chainTo(x0, y - K(y) * 0.5, b.x, 14);
      later(9, () => { if (!alive(b)) return; b.stun = Math.max(b.stun || 0, big(b) ? 48 : 120); const tx = x0 + f * K(y) * 0.9; V('kg_matoi', 'tie', { x: b.x, y: b.y, e: b, life: big(b) ? 48 : 120 }); if (!big(b) && SC.walkable(tx, y)) ESKS.pull = { e: b, t: 0, x0: b.x, y0: b.y, x1: tx, y1: y + 2 }; });
      later(24, () => { pose('turning_sweep', 'sweep'); pin(40); if (!V('kg_matoi', 'cut', P9(b))) arcFx(H, 1.7, '210,200,170'); if (alive(b)) { const st = b.stun; G.damageOni(b, 6 * k, true); if (!big(b)) b.kb = 0; b.stun = Math.max(b.stun || 0, st || 0); } SC.shake = Math.max(SC.shake || 0, 4); }); } },
    { id: 'kg_ten', n: '活人劍・轉', src: '新陰之羽織', cd: 25, ok: () => !!ON('kg_haori'), run() { pose('open_guard', 'guard'); G.UI.banner('活人劍・轉', '2 秒內化解所有攻擊'); ESKS.ten = G.t + 120; if (!V('kg_ten', 'st', { life: 120 })) ring(H.x, H.y, 0.3, 2.0, '255,235,170', 120); } }];
  function mutoT() { let e = null, bd = 1e9; for (const q of G.E) if (alive(q) && (q.x - H.x) * H.face > -K(H.y) * 0.3 && Math.abs(q.x - H.x) < K(H.y) * 1.8 && Math.abs(q.y - H.y) < K(H.y) * 0.7) { const d = Math.abs(q.x - H.x); if (d < bd) { bd = d; e = q; } } return e; }
  function matoiT() { let b = null, bd = 1e9; const x1 = H.x + H.face * K(H.y) * 5; for (const e of G.E) if (alive(e) && inLane(e, H.x, x1, H.y)) { const d = Math.abs(e.x - H.x); if (d < bd) { bd = d; b = e; } } return b; }
  /* 說明：跟裝備上那一段同一份文字（原本「裝備技」頁這 13 招是空白） */
  const GID = { kg_manji: 'kg_saya', kg_ichi: 'kg_waraji', kg_kiri: 'kg_tsuba', kg_unyo: 'kg_hachigane', kg_muto: 'kg_tekko', kg_tsubame: 'kg_monohoshi', kg_nitenesk: 'kg_niten', kg_kyo: 'kg_somebaori', kg_tetsu: 'kg_tetsuwa', kg_kame: 'kg_kamewari', kg_tengu: 'kg_ipponba', kg_matoi: 'kg_kusari', kg_ten: 'kg_haori' };
  const VFK = {
    kg_manji: { pre(X, o) { const T = o.life || 36; X.gather('b.star', 14, T - 4, 1.5, { p: 'moon' }); X.g('P24', X.s.x, X.s.y, 2.4, { p: 'moon', life: T, s0: 1.4, sd: T, a: 0.9 }); X.follow('fxsoft', 0.18, 0.42, 1.0, { p: 'moon', life: T, s0: 0.15, sd: T, a: 0.75 }); X.follow('BD5', 0, 0.45, 1.5, { p: 'moon', life: T, spin: 0.12, a: 0.7 }); },
      cut(X, o) { const y = o.y, D = Math.abs(o.x1 - o.x0) / X.K(y), mx = (o.x0 + o.x1) / 2; X.c('yrbeam', mx, y - 0.52 * X.h, D + 1.8, { p: 'moon', life: 26, s0: 1, sy: 1.5, gl: 0.5 }); X.c('SL6', o.x0, y - 0.52 * X.h, D * 1.15 + 0.4, { an: 'l', p: 'moon', life: 20, wipe: 'x', wd: 4, s0: 1, gl: 0.3 }); X.m('sKat', 0.3, 0.62, 2.8, { life: 24, s0: 0.75, gl: 0.4 }); for (let i = 0; i < 4; i++) X.b('eDust', o.x0 + (o.x1 - o.x0) * (i + 0.5) / 4, y, 1.4, { life: 28, wt: i * 2 }); },
      hit(X, o) { const y = o.y - 0.55 * X.K(o.y); X.c('ktM09', o.x, y, 2.1, { p: 'moon', life: 20, wt: 6, wipe: '-y', wd: 4, s0: 1, gl: 0.3 }); X.c('ktP08', o.x, y, 2.1, { p: 'moon', life: 20, wt: 10, wipe: 'y', wd: 4, s0: 1, gl: 0.3 }); X.c('SL3', o.x, y, 2.4, { p: 'moon', life: 26, wt: 15, s0: 0.5, gl: 0.5 }); X.bits('b.star', o.x, y, 7, { p: 'moon', sp: 4.6, wt: 15 }); } },
    kg_ichi: { st(X, o) { const T = o.life || 48; X.g('P24', X.s.x, X.s.y, 2.6, { p: 'gold', life: T, s0: 0.3, sd: 12 }); X.g('ngB2', X.s.x, X.s.y, 3.2, { p: 'gold', life: T, s0: 1.5, sd: T, a: 0.7 }); X.follow('lEmp', 0, 0.5, 1.7, { life: T, lp: 6, a: 0.4 }); X.gather('b.star', 8, T - 8, 1.4, { p: 'gold' }); },
      cut(X) { X.m('sGold', 1.15, 0.55, 3.0, { life: 24, wipe: 'x', wd: 5, s0: 1, gl: 0.4 }); X.m('ktM01', 1.1, 0.6, 2.8, { p: 'gold', life: 20, wt: 2, wipe: 'x', wd: 4, s0: 1 }); X.dust(X.x(1.2), X.s.y, 1.9, 2); X.bits('b.star', X.x(1.2), X.y(0.55), 6, { p: 'gold', sp: 4.4 }); },
      ctr(X, o) { const y = o.y - 0.55 * X.K(o.y); X.c('sIai', o.x, y, 2.8, { life: 24, s0: 0.6, gl: 0.3 }); X.m('sRise', 0.8, 0.7, 2.4, { life: 20, s0: 0.7 }); X.c('SL3', o.x, y, 2.9, { p: 'gold', life: 26, wt: 4, s0: 0.4, gl: 0.5 }); X.g('ngB2', o.x, o.y, 4.0, { p: 'gold', life: 28, s0: 0.2, sd: 14, wt: 3 }); X.b('eBImp', o.x, o.y, 2.0, { life: 28, wt: 4 }); X.bits('b.star', o.x, y, 14, { p: 'gold', sp: 6, wt: 3 }); X.shake(7); } },
    kg_kiri: { $: 'ktM07 ktM04 ktP08 ktU09 ktM01', cut(X, o) { const i = (o.i || 0) % 5, S9 = [['ktM07', 'y'], ['ktM04', '-y'], ['ktP08', 'y'], ['ktU09', '-x'], ['ktM01', 'x']][i]; X.m(S9[0], 1.0, 0.6, 2.2, { p: 'crimson', life: 17, wipe: S9[1], wd: 4, s0: 1, gl: 0.35 }); X.m('SL6', 0.9, 0.55, 2.0, { p: 'ember', life: 13, s0: 0.8, a: 0.6 }); X.dust(X.s.x, X.s.y, 1.2); X.bits('b.ember', X.x(1.1), X.y(0.55), 4, { p: 'ember', sp: 4 }); },
      end(X) { const x = X.x(1.1), y = X.s.y; X.b('ngA3', x, y, 0, { h: 3.2 * X.h, p: 'crimson', life: 32, wipe: 'y', wd: 4, s0: 1, gl: 0.4 }); X.m('sZen', 1.0, 0.8, 2.8, { life: 22, s0: 0.8, gl: 0.3 }); X.at(3, () => { X.b('eBImp', x, y, 2.4, { life: 30 }); X.g('eGlow', x, y, 2.4, { life: 60, flat: 0.5 }); X.crack(x, y, 2.8); X.bits('b.rock', x, y, 7, { p: 'stone', sp: 4.6, up: 2.4 }); }); } },
    kg_unyo: { pre(X, o) { const T = o.life || 60; X.b('uAura', X.s.x, X.s.y, 0, { h: 2.1 * X.h, rc: 'bolt', life: T, lp: 5, s0: 0.5, sd: 30, a: 0.8, zy: -6 }); X.g('P19', X.s.x, X.s.y, 3.0, { p: 'bolt', life: T, s0: 0.3, sd: 40 }); X.gather('b.bolt', 16, T - 8, 1.8, { p: 'bolt' }); for (let i = 0; i < 5; i++) X.at(8 + i * 10, () => { X.b('tLit', X.s.x + X.rnd(-0.8, 0.8) * X.h, X.s.y + X.rnd(-0.1, 0.2) * X.h, 0, { h: X.rnd(1.2, 1.9) * X.h, life: 14, f: i % 2 ? 1 : -1 }); X.g('ngB2', X.s.x, X.s.y, 2.6 + i * 0.3, { p: 'bolt', life: 18, s0: 0.4, sd: 10, a: 0.7 }); X.bits('b.rock', X.s.x, X.s.y, 2, { p: 'stone', sp: 2, up: 2.6, g: 1 }); }); },
      cut(X, o) { const x = o.x, y = o.y; X.b('ngA3', x, y, 0, { h: 4.4 * X.h, p: 'bolt', life: 38, wipe: 'y', wd: 3, s0: 1, gl: 0.6 }); X.b('tThun', x, y, 0, { h: 6.0 * X.h, life: 26, gl: 0.4, fi: 1 }); X.m('sDown', 0.9, 1.0, 1.5, { life: 22, s0: 0.9, gl: 0.4 }); X.at(3, () => { X.b('hImp', x, y, 4.2, { life: 40 }); X.g('eGlow', x, y, 4.6, { life: 90, flat: 0.5, s0: 0.3, sd: 10 }); X.g('eCrk', x, y, 5.0, { life: 110, fo: 40, s0: 0.3, sd: 9 }); X.g('P19', x, y, 4.6, { p: 'bolt', life: 44, s0: 0.3 }); X.c('TD9', x, y - 0.4 * X.h, 3.2, { p: 'bolt', life: 22, s0: 0.4 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.3; X.b('eErup', x + Math.cos(a) * 1.9 * X.h, y + Math.sin(a) * 0.85 * X.h, 1.3, { life: 30, wt: 2 + i % 3 * 2 }); } X.bits('b.rock', x, y, 12, { p: 'stone', sp: 6, up: 3 }); X.shake(12); }); } },
    kg_muto: { grab(X, o) { const y = o.y - 0.55 * X.K(o.y); X.c('hHit', o.x, y, 1.9, { life: 20, s0: 0.5 }); X.c('BD5', o.x, y, 1.6, { p: 'snow', life: 24, spin: 0.35, s0: 1.3, sd: 10 }); X.c('kKnife', o.x, y, 0.9, { life: 26, spin: 0.5, vx: X.f * 0.03 * X.h, vy: -0.075 * X.h, ay: 0.0045 * X.h, s0: 1 }); X.bits('b.star', o.x, y, 6, { p: 'silver', sp: 4.4 }); },
      thr(X, o) { X.m('sCyOv', 0.9, 0.7, 2.6, { life: 22, s0: 0.7, gl: 0.3 }); X.b('hImp', o.x, o.y, 2.8, { life: 34, wt: 3 }); X.g('eSlam', o.x, o.y, 2.6, { life: 30, wt: 3, s0: 0.3 }); X.at(3, () => { X.crack(o.x, o.y, 2.2); X.bits('b.rock', o.x, o.y, 6, { p: 'stone', sp: 4, up: 2.4 }); }); } },
    kg_tsubame: { dn(X) { X.m('sZen', 1.35, 0.75, 3.4, { life: 24, wipe: 'y', wd: 5, s0: 1, gl: 0.3 }); X.m('ktM07', 1.4, 0.7, 3.2, { p: 'moon', life: 20, wipe: 'y', wd: 4, s0: 1 }); X.dust(X.x(1.5), X.s.y, 2.2, 3); },
      up(X) { X.m('sCyUp', 1.35, 0.85, 3.6, { life: 28, s0: 0.75, gl: 0.45 }); X.m('ktM04', 1.45, 0.85, 3.4, { p: 'moon', life: 24, wipe: '-y', wd: 4, s0: 1, gl: 0.4 }); const x0 = X.x(1.2), y0 = X.y(0.7); for (let i = 0; i < 3; i++) X.c('ktM02', x0, y0, 1.5 - i * 0.25, { p: 'moon', life: 30, wt: 3 + i * 4, rot: -0.7, s0: 0.8, gl: 0.3, at: t => [x0 + X.f * t * 0.085 * X.h, y0 - t * 0.075 * X.h] }); X.g('aRing', X.x(1.4), X.s.y, 3.6, { life: 26, s0: 0.3 }); X.bits('b.star', X.x(1.4), X.y(0.7), 9, { p: 'moon', sp: 5, up: 2.4 }); } },
    kg_nitenesk: { thr(X, o) { const x0 = o.x0 === undefined ? o.x : o.x0, x1 = o.x1, y = o.y - 0.52 * X.K(o.y), f = x1 >= x0 ? 1 : -1, T = o.t || 14, at = t => [x0 + (x1 - x0) * Math.min(1, t / T), y]; X.c('kKnife', x0, y, 1.35, { f, life: T + 2, s0: 1, fo: 2, gl: 0.35, at }); X.c('SL6', x0, y, Math.abs(x1 - x0) / X.h, { an: 'l', p: 'gold', f, life: T + 10, wipe: 'x', wd: T, s0: 1, sy: 0.5, a: 0.8 }); for (let i = 0; i < 4; i++) X.c('yrbeam', x0, y, 1.6, { p: 'silver', f, life: 12, wt: i * 3, s0: 1, at: t => at(t + i * 3) }); X.m('ktM01', 0.7, 0.6, 1.9, { p: 'gold', life: 16, wipe: 'x', wd: 4, s0: 1 }); },
      pin(X, o) { const e = o.e, y9 = () => (e || o).y - 0.5 * X.K((e || o).y); X.c('ktF09', o.x, y9(), 1.5, { p: 'gold', life: 18, s0: 0.4, gl: 0.3 }); X.c('kKnife', o.x, y9(), 0.95, { life: 160, s0: 1, fo: 14, rot: 0.5, at: () => e ? (e.st === 'dead' || e.hp <= 0 || !(e.stun > 0) ? null : [e.x, y9()]) : [o.x, o.y] }); X.g('P24', o.x, o.y, 1.4, { p: 'gold', life: 60, a: 0.8 }); },
      x(X) { X.m('ktP08', 1.05, 0.62, 2.9, { p: 'gold', life: 22, wipe: 'y', wd: 4, s0: 1, gl: 0.4 }); X.m('ktM09', 1.05, 0.62, 2.9, { p: 'silver', life: 22, wt: 3, wipe: 'y', wd: 4, s0: 1, gl: 0.4 }); X.m('SL3', 1.1, 0.62, 3.1, { p: 'gold', life: 28, wt: 6, s0: 0.5, gl: 0.6 }); X.at(6, () => { X.dust(X.x(1.2), X.s.y, 2.2); X.g('ngB2', X.x(1.1), X.s.y, 3.4, { p: 'gold', life: 26, s0: 0.3, sd: 12 }); X.bits('b.star', X.x(1.1), X.y(0.6), 12, { p: 'gold', sp: 5.4 }); }); } },
    kg_kyo: { $: 'ktU02 ktM07 ktU09 ktM04 ktP08 ktM01 sBlood DV8 aPet', cut(X, o) { const i = (o.i || 0) % 6, S9 = [['ktU02', '-y'], ['ktM07', 'y'], ['ktU09', '-x'], ['ktM04', '-y'], ['ktP08', 'y'], ['ktM01', 'x']][i]; X.m(S9[0], 1.0, 0.62, 2.0 + i * 0.12, { p: i % 2 ? 'rose' : 'crimson', life: 18, wipe: S9[1], wd: 4, s0: 1, gl: 0.35 }); X.bits('b.leaf2', X.x(1.1), X.y(0.6), 4, { p: 'rose', sp: 3.6, up: 1 }); X.dust(X.s.x, X.s.y, 1.1); if (o.last) { X.m('sBlood', 1.2, 0.65, 3.2, { life: 28, s0: 0.7, gl: 0.4, wt: 2 }); X.m('DV8', 1.2, 0.7, 2.6, { p: 'rose', life: 44, s0: 0.4, grow: 0.5, wt: 3 }); X.b('aPet', X.x(1.3), X.s.y, 1.9, { life: 40, wt: 4 }); } } },
    kg_tetsu: { pre(X, o) { X.gather('b.rock', 8, o.life || 14, 1.3, { p: 'earth' }); X.g('eSlam', X.s.x, X.s.y, 1.8, { life: 18, s0: 1.4, sd: 14, a: 0.7 }); },
      hit(X, o) { const x = o.x, y = o.y; X.b('hImp', x, y, 4.0, { life: 44 }); X.b('eStomp', x, y, 4.2, { life: 36 }); X.g('eSlam', x, y, 4.8, { life: 36, s0: 0.3, sd: 10 }); X.g('eCrk', x, y, 4.0, { life: 100, fo: 36, s0: 0.4, sd: 8 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; X.b('eErup', x + Math.cos(a) * 1.75 * X.h, y + Math.sin(a) * 0.8 * X.h, 1.3, { life: 30, wt: 3 + i % 3 * 2 }); } X.m('ngA1', 0.9, 0.55, 2.6, { p: 'earth', life: 18, wipe: 'x', wd: 4, s0: 1 }); X.bits('b.rock', x, y, 12, { p: 'stone', sp: 5.6, up: 3 }); X.shake(11); } },
    kg_kame: { hit(X, o) { const x = o.x, y = o.y; X.b('ngA3', x, y, 0, { h: 3.8 * X.h, p: 'dusk', life: 36, wipe: 'y', wd: 3, s0: 1, gl: 0.5 }); X.m('sMoon', 1.0, 0.85, 3.0, { life: 24, s0: 0.8, gl: 0.3 }); X.at(3, () => { X.b('eBImp', x, y, 2.4, { life: 30 }); X.crack(x, y, 3.0); X.g('eGlow', x + X.f * 1.0 * X.h, y, 2.4, { life: 60, flat: 0.45 }); }); },
      brk(X, o) { const y = o.y - 0.55 * X.K(o.y); X.c('uAegis', o.x, y, 1.7, { life: 12, s0: 1, fo: 4, gl: 0.4 }); X.c('ktF09', o.x, y, 2.2, { p: 'dusk', life: 22, wt: 3, s0: 0.4, gl: 0.4 }); X.bits('b.shard', o.x, y, 10, { p: 'gold', sp: 5.4, up: 1.6, wt: 3 }); } },
    kg_tengu: { up(X) { X.b('aPhase', X.s.x, X.s.y, 1.6, { life: 28 }); X.b('aLeaf', X.s.x, X.s.y, 1.9, { life: 34 }); X.g('aRing', X.s.x, X.s.y, 3.0, { life: 24, s0: 0.3 }); X.follow('aRib', -0.3, 0.6, 1.8, { life: 18, wt: 4 }); X.dust(X.s.x, X.s.y, 1.7); },
      dn(X, o) { const x = o.x, y = o.y; X.b('ngA3', x, y, 0, { h: 3.0 * X.h, p: 'wind', life: 30, wipe: 'y', wd: 3, s0: 1, gl: 0.4 }); X.m('sDown', 0.7, 0.95, 1.3, { life: 20, s0: 0.9, gl: 0.3 }); X.g('aSpin', x, y, 3.9, { life: 40, lp: 5, s0: 0.3, sd: 10 }); X.g('aRing', x, y, 4.4, { life: 30, s0: 0.2, sd: 13 }); X.b('eDust', x, y, 2.6, { life: 34 }); X.crack(x, y, 2.4); X.b('aLeaf', x, y, 2.6, { life: 44, wt: 3 }); X.bits('b.leaf', x, y - 0.3 * X.h, 14, { p: 'wind', sp: 5.4, up: 2, g: 1.4 }); X.shake(6); } },
    kg_matoi: { thr(X, o) { const x0 = X.x(0.4), y0 = X.y(0.5), x1 = o.x1 !== undefined && o.i !== undefined ? o.x1 : o.x, y1 = o.y - 0.5 * X.K(o.y), D = Math.max(0.6, Math.hypot(x1 - x0, y1 - y0) / X.h), f = x1 >= x0 ? 1 : -1, an = Math.atan2(y1 - y0, Math.abs(x1 - x0) || 1), n = Math.max(1, Math.ceil(D / 0.7)); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; X.c('hChain', x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, D / n * 1.12, { f, rot: an, wt: Math.round(u * 8), life: 20 - Math.round(u * 6), s0: 1, fo: 4 }); } X.at(8, () => { X.c('hHit', x1, y1, 1.5, { life: 18, s0: 0.5 }); X.bits('b.star', x1, y1, 4, { p: 'silver', sp: 4 }); }); },
      tie(X, o) { const e = o.e || o, L9 = o.life || 120; for (let i = 0; i < 3; i++) X.c('hChain', o.x, o.y, 0.7, { life: L9, s0: 0.6, rot: [0.16, -0.14, 0.12][i], fo: 10, a: 0.95, at: () => o.e && (e.st === 'dead' || e.hp <= 0) ? null : [e.x, e.y - (0.34 + i * 0.17) * X.K(e.y)] }); },
      cut(X, o) { const y = o.y - 0.55 * X.K(o.y); X.m('sNag', 0.9, 0.6, 2.4, { life: 24, s0: 0.7, gl: 0.3 }); X.c('CL9', o.x, y, 2.1, { p: 'silver', life: 20, spin: 0.4, s0: 0.5 }); X.c('sCrim', o.x, y, 2.0, { life: 22, wt: 4, s0: 0.6, gl: 0.3 }); X.bits('b.drop', o.x, y, 6, { p: 'blood', sp: 4, wt: 4 }); } },
    kg_ten: { st(X, o) { const T = o.life || 120; X.g('P24', X.s.x, X.s.y, 3.0, { p: 'gold', life: T, s0: 0.3, at: () => [X.s.x, X.s.y] }); X.follow('lKai', 0, 0.52, 2.0, { life: T, lp: 7, spin: 0.06, a: 0.75, fo: 14 }); X.follow('CL9', 0, 0.5, 1.8, { p: 'gold', life: T, spin: 0.14, a: 0.5 }); X.bits('b.star', X.s.x, X.y(0.5), 8, { p: 'gold', sp: 3.6 }); },
      ctr(X, o) { const y = o.y - 0.55 * X.K(o.y); X.follow('lHit', 0.35, 0.6, 1.5, { life: 16, s0: 0.3 }); X.c('sKat', o.x, y, 2.6, { life: 22, s0: 0.7, gl: 0.4 }); X.c('ktF03', o.x, y, 2.0, { p: 'gold', life: 20, wt: 3, s0: 0.4, gl: 0.4 }); X.bits('b.star', o.x, y, 6, { p: 'gold', sp: 4.6, wt: 2 }); } } };
  (function reg() { const E = G.ESK; if (!E || !E.L || !E.DESC || !E.VF) return setTimeout(reg, 200); for (const s of SK) if (!E.L.some(q => q.id === s.id)) { s.pw = () => { const it = ON(GID[s.id]); return it ? kOf(it) : 1; }; E.L.push(s); } Object.assign(E.VF, VFK);   /* pw＝裝備強度（隨等級變強），裝備技頁顯示 */ for (const id in GID) { const t = GEAR[GID[id]][5].split('｜裝備技「')[1]; if (t) E.DESC[id] = t.replace(/^[^」]*」：/, '').replace(/（\d+ 秒）$/, ''); } })();

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page || !I.page._kg) return setTimeout(hkT, 500); if (I.page._kgg) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'none') return r;   /* r3.748.0：劍豪裝備改由測試頁「裝備」分頁的專屬裝備分組提供 */
    try { u.grid(Object.keys(OF).map(kid => ['取得：' + GEAR[OF[kid]][0] + '（完整）', () => { const it = MB.make(OF[kid], R.d().lv || 1); if (R.addItem(it)) G.UI.toast('已放進背包：' + R.name(it)); }]), u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._kgg = 1; I.page._kg = 1; I.page._dj4 = 1; I.page._dj3 = 1; I.page._dj2 = 1; I.page._dj = 1; })();
})();
