/* ==========================================================================
 * 檔案    : js/337_kengo_gear.js
 * 版本    : r3.832.0  (2026-12-23)　戰鬥成長改制（裝備點數、會心、修練、武技係數）；白丸護衛改頭目減傷；困難以上舊章節敵人跟上主角等級；傷害數字重新設計；圖鑑補齊外傳與守護之龍；四套舊外觀換 400px
 * 舊版    : r3.753.0  (2026-12-14)　修羅首勝專屬裝備直接進背包（不再掉地上），背包滿先寄放、有空位自動領回
 * 舊版    : r3.752.0  (2026-12-14)　匯出 KENGO.GEAROF 給再戰頁顯示專屬裝備名
 * 舊版    : r3.751.0  (2026-12-14)　劍豪裝備技 13 招：自畫線／圈／弧換成招式素材（突刺光痕、刀光素材、義經居合斬、裂地爆裂、風壓、水花、鎖鏈），架勢改成身上護光；每招加主角出招動作
 * 舊版    : r3.748.0  (2026-12-14)　赤糸威大鎧反彈改紅光回擊、測試頁重整 8 頁、素材總表＋14 張素材圖、任務頁頁籤合併
 * 舊版    : r3.707.0  (2026-12-12)　敵方劍豪專屬裝備 5 件：吉岡染羽織、鐵環木刀、瓶割刀、天狗之一本齒、鎖鎌之鏈
 * 說明    : 一、比照名物：固定名稱、固定 5 條強化詞條＋2 條 Lv3 靈紋，等級＝主角等級＋難度加成；特效強度 ×(1＋等級/100)×靈紋強度。名字顯示「【劍豪】」。
 *           二、掉落（336 決鬥打贏時呼叫 G.KENGO.gear）：
 *               ・修羅以上第一次打贏：必掉完整版（固定特效＋裝備技）。之後修羅以上：改掉一件高品質一般裝備。
 *               ・修羅以下（含故事決鬥）：掉同名稀品版（沒有固定特效、沒有裝備技）。
 *           三、固定特效
 *               ・居合之鞘（護符）：站定 0.5 秒後的普攻第 1 段＝居合拔刀：必定會心、傷害 +150%，刀前一線白光。
 *               ・鹿島之草鞋（腳）：架擋或閃身後 0.3 秒內被攻擊，自動反擊身前的敵人 250%（0.5 秒一次）。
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
    kg_waraji: ['鹿島之草鞋', 'feet', null, ['def', 'hp', 'spd', 'crit', 'critD'], [['goho', 3], ['kaze', 3]], '架擋或閃身後 0.3 秒內被攻擊，自動反擊 250%｜裝備技「一之太刀」：架勢 0.8 秒，被打＝無傷反斬 1200%，沒被打＝斬 600%（15 秒）'],
    kg_tsuba: ['一刀之鍔', 'charm', null, ['atk', 'spd', 'critD', 'crit', 'cdr'], [['zan', 3], ['ikari', 3]], '招式連段每接一招，下一招 +12%（最多 +60%）｜裝備技「一刀・切落」：直線連斬 5 刀各 240%＋最後 600%（20 秒）'],
    kg_hachigane: ['蜻蛉之鉢金', 'head', null, ['atk', 'critD', 'hp', 'def', 'crit'], [['ikari', 3], ['shin', 3]], '普攻第 3 段變「雲耀」：傷害 +80%、地裂｜裝備技「雲耀」：大吼蓄力 1 秒（無敵）→ 直劈 1800%、大範圍地裂（25 秒）'],
    kg_tekko: ['無刀之手甲', 'hands', null, ['def', 'hp', 'crit', 'atk', 'cdr'], [['goho', 3], ['mi', 3]], '無刀取冷卻 −50%；成功後下一擊 +100%，該敵人 10 秒攻擊 −30%｜裝備技「無刀取」：抓住前方一敵 450%＋暈 3 秒（頭目只受傷害）（15 秒）'],
    kg_monohoshi: ['物干竿', 'weapon', 'nodachi', ['atk', 'crit', 'critD', 'spd', 'cdr'], [['kaze', 3], ['zan', 3]], '普攻最後一段打中後追加「燕返」80%｜裝備技「燕返・祕」：斬下、斬上各 750%，第二刀擊飛（20 秒）'],
    kg_niten: ['二天之鍔', 'charm', null, ['atk', 'spd', 'crit', 'hp', 'critD'], [['zan', 3], ['goho', 3]], '普攻每下追加副手短刀斬 40%；招式連段中受到的傷害 −25%｜裝備技「二天・擲刀」：擲刀貫穿直線 450%＋釘住 3 秒，接二刀交叉斬 900%（20 秒）'],
    kg_haori: ['新陰之羽織', 'body', null, ['def', 'hp', 'hp', 'crit', 'cdr'], [['toki', 3], ['goho', 3]], '被攻擊時 15% 機率「轉」：不受傷，閃到側面反擊 200%（3 秒一次）｜裝備技「活人劍・轉」：2 秒內化解所有攻擊，每次反擊 375%（25 秒）'],
    kg_somebaori: ['吉岡染羽織', 'body', null, ['atk', 'crit', 'def', 'hp', 'spd'], [['zan', 3], ['en', 3]], '普攻第 2 段變三連袈裟斬（每下 50%）｜裝備技「京八流・連斬」：前進連斬 6 刀各 225%（20 秒）'],
    kg_tetsuwa: ['鐵環木刀', 'weapon', 'nodachi', ['atk', 'critD', 'hp', 'def', 'crit'], [['shin', 3], ['ikari', 3]], '普攻第 3 段與最後一段暈眩 0.8 秒｜裝備技「鐵環砸地」：砸地 1350%，周圍暈 2 秒（25 秒）'],
    kg_kamewari: ['瓶割刀', 'weapon', 'katana', ['atk', 'atk', 'critD', 'ls', 'crit'], [['ikari', 3], ['kon', 3]], '每擊殺攻擊 +6%（最多 10 層、10 秒）；生命低於 50% 時招式吸血 5%｜裝備技「瓶割」：劈落 1500%，無視護甲與架擋（20 秒）'],
    kg_ipponba: ['天狗之一本齒', 'feet', null, ['spd', 'crit', 'critD', 'hp', 'cdr'], [['kaze', 3], ['toki', 3]], '閃身無敵時間 +50%，閃身後下一擊必定會心｜裝備技「天狗跳斬」：跳到最近的敵人頭上劈下 1200%＋衝擊（15 秒）'],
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
  function counter(e, m, ban) { if (!e) return; H.face = Math.sign(e.x - H.x) || H.face; G.damageOni(e, m, true, true); arcFx(H, 1.6, '255,230,170'); G.hitstop = Math.max(G.hitstop || 0, 4); if (ban) G.UI.banner(ban, '反斬'); }

  /* ---------- 特效小工具 ---------- */
  function fx(draw, life, l) { if (VX().custom) VX().custom(draw, life, l || 'o'); }
  /* r3.751.0：自畫線／圈／弧全部換成招式素材（336 的 KD.U：突刺光痕、義經劍氣、踏地波；304 刀光素材；205 ELFX） */
  const KU = () => (G.KENGO && G.KENGO.U) || {}, AF = () => G.AFX;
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

  /* ---------- 裝備技 ---------- */
  const ESKS = { ichi: 0, ichiT: 0, q: [] };
  function stepEsk() { if (G.mode !== 'play' || G.DLG.active()) return; for (const j of ESKS.q.slice()) if (--j.t <= 0) { ESKS.q.splice(ESKS.q.indexOf(j), 1); try { j.f(); } catch (x) { console.warn('kgesk', x); } }
    if (ESKS.ichiT > 0 && --ESKS.ichiT === 0 && ESKS.ichi) { ESKS.ichi = 0; const it = ON('kg_waraji'), k = it ? kOf(it) : 1; arcFx(H, 1.9, '255,230,170'); for (const e of G.E) if (alive(e) && (e.x - H.x) * H.face > -K(H.y) * 0.3 && Math.abs(e.x - H.x) < K(H.y) * 1.9 && Math.abs(e.y - H.y) < K(H.y) * 0.7) G.damageOni(e, 6 * k, true); } }
  const later = (t, f) => ESKS.q.push({ t, f });
  const SK = [
    { id: 'kg_manji', n: '卍拔', src: '居合之鞘', cd: 15, ok: () => !!ON('kg_saya'), run() { const it = ON('kg_saya'), k = it ? kOf(it) : 1; pose('sheathe', 'charge'); G.UI.banner('卍拔', '收刀蓄勢'); H.inv = Math.max(H.inv || 0, 60); ring(H.x, H.y, 2.2, 0.2, '170,210,255', 36);
      later(36, () => { const x0 = H.x, f = H.face, y = H.y; let x1 = x0; for (let i = 0; i < 12; i++) { const nx = x1 + f * K(y) * 3 / 12; if (SC.walkable(nx, y)) x1 = nx; } if (VX().ghost) VX().ghost(14); H.x = x1; pose('iai_master', 'iai_basic', 'dash_attack'); if (AF()) AF().play('b_yoshitsune', 'fx_yoshitsune_iai_slash', { x: x1 - f * K(y) * 1.2, y: y - K(y) * 0.55, size: K(y) * 2.4, flip: f < 0, add: 1, tint: '170,210,255', tpf: 3 });
        line(x0, y - K(y) * 0.55, x1, y - K(y) * 0.55, 6, '170,210,255', 20); for (const e of G.E) if (alive(e) && inLane(e, x0, x1, y)) G.damageOni(e, 9 * k, true, true);
        if (VX().flash) VX().flash(2); G.hitstop = Math.max(G.hitstop || 0, 6); G.slowT = Math.max(G.slowT || 0, 20); SC.shake = 6; }); } },
    { id: 'kg_ichi', n: '一之太刀', src: '鹿島之草鞋', cd: 15, ok: () => !!ON('kg_waraji'), run() { pose('guard', 'open_guard'); G.UI.banner('一之太刀', '架勢——等對方先動'); ESKS.ichi = 1; ESKS.ichiT = 48; ring(H.x, H.y, 0.3, 1.8, '230,240,255', 48); } },
    { id: 'kg_kiri', n: '一刀・切落', src: '一刀之鍔', cd: 20, ok: () => !!ON('kg_tsuba'), run() { const it = ON('kg_tsuba'), k = it ? kOf(it) : 1; G.UI.banner('一刀・切落', '直線連斬'); H.inv = Math.max(H.inv || 0, 50);
      for (let i = 0; i < 6; i++) later(1 + i * 7, () => { const f = H.face, y = H.y, x0 = H.x; let x1 = x0; for (let j = 0; j < 4; j++) { const nx = x1 + f * K(y) * 0.7 / 4; if (SC.walkable(nx, y)) x1 = nx; } H.x = x1;
        const last = i === 5, cx = x1 + f * K(y) * 0.6; pose(last ? 'downward_finish' : i % 2 ? 'normal_2' : 'normal_1', last ? 'slam' : 'attack_1'); if (last) { EL('stone_crack', cx, y, {}, 50); line(cx, y - K(y) * 1.3, cx, y, 5, '255,170,150', 16); if (VX().crack) VX().crack({ x: cx, y, r: 1.3, n: 9 }); SC.shake = 6; G.hitstop = 5; } else line(cx - K(y) * 0.5, y - K(y) * (0.3 + 0.4 * (i % 2)), cx + K(y) * 0.5, y - K(y) * (0.7 - 0.4 * (i % 2)), 3.5, '255,170,150', 12);
        for (const e of G.E) if (alive(e) && (e.x - x1) * f > -K(y) * 0.3 && Math.abs(e.x - x1) < K(y) * 1.5 && Math.abs(e.y - y) < K(y) * 0.7) G.damageOni(e, (last ? 6 : 2.4) * k, last, last); }); } }];
  const front = (e, r) => alive(e) && (e.x - H.x) * H.face > -K(H.y) * 0.3 && Math.abs(e.x - H.x) < K(H.y) * r && Math.abs(e.y - H.y) < K(H.y) * 0.7;
  SK.push(
    { id: 'kg_unyo', n: '雲耀', src: '蜻蛉之鉢金', cd: 25, ok: () => !!ON('kg_hachigane'), run() { const it = ON('kg_hachigane'), k = it ? kOf(it) : 1; pose('charge', 'special_breath'); if (AF()) AF().play('b_susanoo', 'fx_sword_charge', { x: H.x, y: H.y - K(H.y) * 0.9, size: K(H.y) * 1.8, add: 1, tint: '255,190,120', tpf: 3, loop: 3 }); G.UI.banner('雲耀', '喝啊啊啊——！'); H.inv = Math.max(H.inv || 0, 72); ring(H.x, H.y, 0.3, 2.4, '255,150,90', 60);
      for (let i = 0; i < 6; i++) later(i * 10, () => { SC.shake = Math.max(SC.shake || 0, 2); });
      later(60, () => { pose('downward_finish', 'slam'); const x = H.x + H.face * K(H.y) * 0.9, y = H.y; line(x, y - K(y) * 1.6, x, y, 7, '255,170,120', 20); EL('cart_crash', x, y); EL('lightning_strike', x, y); EL('stone_crack', x, y, {}, 60); if (VX().crack) VX().crack({ x, y, r: 2.2, n: 11 }); if (VX().flash) VX().flash(2); SC.shake = 10; G.hitstop = Math.max(G.hitstop || 0, 8);
        for (const e of G.E) if (front(e, 2.4)) G.damageOni(e, 18 * k, true, true); }); } },
    { id: 'kg_muto', n: '無刀取', src: '無刀之手甲', cd: 15, ok: () => !!ON('kg_tekko'), run() { const it = ON('kg_tekko'), k = it ? kOf(it) : 1; let e = null, bd = 1e9; for (const q of G.E) if (front(q, 1.8)) { const d = Math.abs(q.x - H.x); if (d < bd) { bd = d; e = q; } }
      pose('step_cut', 'thrust'); G.UI.banner('無刀取', e ? '奪刀' : '……'); if (!e) return; if (KU().spark) KU().spark(e.x, e.y, 14); EL('kick_impact', e.x, e.y); G.hitstop = Math.max(G.hitstop || 0, 6);
      later(10, () => { G.damageOni(e, 4.5 * k, true, true); if (!(e.boss || e.bb)) e.stun = Math.max(e.stun || 0, 180); if (VX().smoke) VX().smoke({ x: e.x, y: e.y, n: 6 }); SC.shake = 5; }); } },
    { id: 'kg_tsubame', n: '燕返・祕', src: '物干竿', cd: 20, ok: () => !!ON('kg_monohoshi'), run() { const it = ON('kg_monohoshi'), k = it ? kOf(it) : 1; pose('tsubame_master', 'tsubame', 'turning_sweep'); G.UI.banner('燕返・祕', '');
      arcFx(H, 2.2, '220,200,255'); for (const e of G.E) if (front(e, 2.4)) G.damageOni(e, 7.5 * k, true);
      later(12, () => { arcFx(H, 2.3, '255,255,255', 1); G.hitstop = Math.max(G.hitstop || 0, 5); for (const e of G.E) if (front(e, 2.4)) { G.damageOni(e, 7.5 * k, true, true); if (!(e.boss || e.bb)) e.kb = H.face * 12; } }); } },
    { id: 'kg_nitenesk', n: '二天・擲刀', src: '二天之鍔', cd: 20, ok: () => !!ON('kg_niten'), run() { const it = ON('kg_niten'), k = it ? kOf(it) : 1, f = H.face, y = H.y, x0 = H.x, x1 = x0 + f * K(y) * 6; pose('thrust', 'release'); G.UI.banner('二天・擲刀', '');
      line(x0, y - K(y) * 0.55, x1, y - K(y) * 0.55, 3, '255,225,190', 14); for (const e of G.E) if (alive(e) && inLane(e, x0, x1, y)) { G.damageOni(e, 4.5 * k, false); if (!(e.boss || e.bb)) e.stun = Math.max(e.stun || 0, 180); }
      later(20, () => { pose('combo_finish_2', 'attack_3'); const cx = H.x + H.face * K(H.y) * 0.9, cy = H.y - K(H.y) * 0.6, L = K(H.y) * 0.8; arcFx(H, 2.0, '255,225,190'); arcFx(H, 2.0, '255,225,190', 1); line(cx - L, cy - L, cx + L, cy + L, 5, '255,225,190', 16); line(cx - L, cy + L, cx + L, cy - L, 5, '255,225,190', 16); G.hitstop = Math.max(G.hitstop || 0, 6); SC.shake = 5;
        for (const e of G.E) if (front(e, 2.0)) G.damageOni(e, 9 * k, true, true); }); } },
    { id: 'kg_kyo', n: '京八流・連斬', src: '吉岡染羽織', cd: 20, ok: () => !!ON('kg_somebaori'), run() { const it = ON('kg_somebaori'), k = it ? kOf(it) : 1; G.UI.banner('京八流・連斬', ''); H.inv = Math.max(H.inv || 0, 50);
      for (let i = 0; i < 6; i++) later(1 + i * 6, () => { const f = H.face, y = H.y; let x1 = H.x; for (let j = 0; j < 4; j++) { const nx = x1 + f * K(y) * 0.45 / 4; if (SC.walkable(nx, y)) x1 = nx; } H.x = x1; pose(i % 2 ? 'normal_2' : 'normal_1', 'attack_1'); arcFx(H, 1.6, '255,120,90', i % 2); for (const e of G.E) if (front(e, 1.7)) G.damageOni(e, 2.25 * k, i === 5); }); } },
    { id: 'kg_tetsu', n: '鐵環砸地', src: '鐵環木刀', cd: 25, ok: () => !!ON('kg_tetsuwa'), run() { const it = ON('kg_tetsuwa'), k = it ? kOf(it) : 1; pose('slam', 'downward_finish'); G.UI.banner('鐵環砸地', ''); H.inv = Math.max(H.inv || 0, 30);
      later(14, () => { const x = H.x + H.face * K(H.y) * 0.9, y = H.y; if (VX().crack) VX().crack({ x, y, r: 2.2, n: 11 }); ring(x, y, 0.2, 2.2, '255,200,140', 22); EL('cart_crash', x, y); EL('press_dust', x, y, {}, 50); SC.shake = 9; G.hitstop = Math.max(G.hitstop || 0, 7);
        for (const e of G.E) if (alive(e) && Math.hypot(e.x - x, (e.y - y) * 1.5) < K(y) * 2.2) { G.damageOni(e, 13.5 * k, true); if (!(e.boss || e.bb)) e.stun = Math.max(e.stun || 0, 120); } }); } },
    { id: 'kg_kame', n: '瓶割', src: '瓶割刀', cd: 20, ok: () => !!ON('kg_kamewari'), run() { const it = ON('kg_kamewari'), k = it ? kOf(it) : 1; pose('downward_finish', 'slam'); G.UI.banner('瓶割', ''); H.inv = Math.max(H.inv || 0, 30);
      later(10, () => { const x = H.x + H.face * K(H.y) * 0.9, y = H.y; line(x, y - K(y) * 1.4, x, y, 6, '200,120,255', 18); EL('fk_chop', x, y); if (VX().crack) VX().crack({ x, y, r: 1.6, n: 9 }); SC.shake = 7; G.hitstop = Math.max(G.hitstop || 0, 6);
        for (const e of G.E) if (front(e, 2.0)) G.damageOni(e, 15 * k, true, true, { ign: 100 }); }); } },
    { id: 'kg_tengu', n: '天狗跳斬', src: '天狗之一本齒', cd: 15, ok: () => !!ON('kg_ipponba'), run() { const it = ON('kg_ipponba'), k = it ? kOf(it) : 1; let b = null, bd = 1e9; for (const q of G.E) { if (!alive(q)) continue; const dd = Math.hypot(q.x - H.x, q.y - H.y); if (dd < K(H.y) * 6 && dd < bd) { bd = dd; b = q; } }
      pose('jump_dash', 'rising'); G.UI.banner('天狗跳斬', ''); H.inv = Math.max(H.inv || 0, 40); if (VX().ghost) VX().ghost(14); EL('wing_gust', H.x, H.y); const tx = b ? b.x - Math.sign(b.x - H.x || 1) * K(b.y) * 0.4 : H.x + H.face * K(H.y) * 2, ty = b ? b.y : H.y;
      later(16, () => { if (SC.walkable(tx, ty)) { H.x = tx; H.y = ty; } if (b) H.face = Math.sign(b.x - H.x) || H.face; pose('slam', 'land'); ring(H.x, H.y, 0.2, 1.6, '200,240,255', 20); EL('spin_gust', H.x, H.y); EL('leaf_smoke', H.x, H.y, {}, 50); SC.shake = 6; G.hitstop = Math.max(G.hitstop || 0, 5);
        for (const e of G.E) if (alive(e) && Math.hypot(e.x - H.x, (e.y - H.y) * 1.5) < K(H.y) * 1.6) G.damageOni(e, 12 * k, true, true); }); } },
    { id: 'kg_matoi', n: '鎖鎌・纏', src: '鎖鎌之鏈', cd: 15, ok: () => !!ON('kg_kusari'), run() { const it = ON('kg_kusari'), k = it ? kOf(it) : 1, f = H.face, y = H.y, x0 = H.x, x1 = x0 + f * K(y) * 5; let b = null, bd = 1e9;
      for (const e of G.E) if (alive(e) && inLane(e, x0, x1, y)) { const dd = Math.abs(e.x - x0); if (dd < bd) { bd = dd; b = e; } } pose('thrust', 'release'); G.UI.banner('鎖鎌・纏', b ? '' : '……');
      chainTo(x0, y - K(y) * 0.5, b ? b.x : x1, 14); EL('water_jet', x0, y, {}, 20); if (!b) return; EL('landing_splash', b.x, b.y); const tx = x0 + f * K(y) * 0.8; if (!(b.boss || b.bb) && SC.walkable(tx, b.y)) b.x = tx; b.stun = Math.max(b.stun || 0, (b.boss || b.bb) ? 48 : 120);
      later(14, () => { pose('turning_sweep', 'sweep'); arcFx(H, 1.7, '210,200,170'); if (alive(b)) G.damageOni(b, 6 * k, true); }); } },
    { id: 'kg_ten', n: '活人劍・轉', src: '新陰之羽織', cd: 25, ok: () => !!ON('kg_haori'), run() { pose('open_guard', 'guard'); G.UI.banner('活人劍・轉', '2 秒內化解所有攻擊'); ESKS.ten = G.t + 120; ring(H.x, H.y, 0.3, 2.0, '255,235,170', 120); } });
  (function reg() { const E = G.ESK; if (!E || !E.L) return setTimeout(reg, 200); for (const s of SK) if (!E.L.some(q => q.id === s.id)) E.L.push(s); })();

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page || !I.page._kg) return setTimeout(hkT, 500); if (I.page._kgg) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'none') return r;   /* r3.748.0：劍豪裝備改由測試頁「裝備」分頁的專屬裝備分組提供 */
    try { u.grid(Object.keys(OF).map(kid => ['取得：' + GEAR[OF[kid]][0] + '（完整）', () => { const it = MB.make(OF[kid], R.d().lv || 1); if (R.addItem(it)) G.UI.toast('已放進背包：' + R.name(it)); }]), u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._kgg = 1; I.page._kg = 1; I.page._dj4 = 1; I.page._dj3 = 1; I.page._dj2 = 1; I.page._dj = 1; })();
})();
