/* ==========================================================================
 * 檔案    : js/281_mapally.js
 * 版本    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.853.0  (2026-12-26)　攻寨重新設計：白天／晚上、五波增援、士兵會被打與退回本陣、本陣旗、撞門車會壞；任務人物遇妖怪躲避與退後；任務點不再多補人；天下爭霸卡片文字小修
 * 舊版    : r3.852.0  (2026-12-26)　攻寨城牆整段都打得到、潛入有破口和方向提示、葛葉等夥伴跑步大小、天下爭霸點城牆看耐久與瞄準箭頭
 * 舊版    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.845.0  (2026-12-25)　攻寨 8 場、引導合戰 2 場、26 張半身像
 * 舊版    : r3.839.0  (2026-12-25)　天下爭霸：合戰高潮（突入、擊破、總攻、潰逃）與電腦指揮、士氣與城牆調整、戰前戰術；玩測報告修正；浪人來訪、具申提案人輪替；探索戰報、盟約到期、委任保留金；本丸升級鷹架
 * 說明    : ・地圖友軍＝屬於地圖／事件的士兵（外傳吊橋、沿岸平原路障的守軍；世界事件「士兵討伐精英」的士兵）。
 *           ・數值照地圖等級（03 G.LVS 成長曲線 × 全域難度）：生命＝LVS.hp × EHP × hpK、攻擊＝LVS.atk × atkK，跟合戰士兵同一套。
 *           ・行為：在守備範圍（home 周圍 leash）內找最近的敵人 → 走過去 → 播攻擊動作，命中格打一下（火槍兵＝遠距開槍）；
 *             沒有敵人就回原位待機。敵人靠近時會受傷（每 1.5 秒，依該敵人的攻擊）；
 *             mortal＝0（守軍）：血量低於 25% 退回原位、每秒回 3%，回到 70% 再上；mortal＝1（事件士兵）：歸零就倒下退場。
 *           ・畫法：動作圖（有 attack／hurt 的士兵圖），跟著場景前後排序（48 OCC），頭上小血條。
 * 介面    : G.MALLY.spawn(o) → 單位；o = { map, x, y, u（圖集）, lv, hpK, atkK, rg（遠距）, leash, mortal, name, hk（身高倍率） }
 *           G.MALLY.clear(map)、G.MALLY.hurt(s, d)、G.MALLY.list
 * 依賴    : 03_actors（damageOni、LVS、EHP）、12_anim、48_occlude（OCC.add）、73_diff（GDIFF）
 * ========================================================================== */
'use strict';
(function () {
  const A = G.ANIM, SC = G.SC, HH = () => G.HERO_H, TK = 1000 / 60, L = [];
  const gd = () => (G.GDIFF && G.GDIFF.cur ? G.GDIFF.cur() : { hp: 1, atk: 1 });
  const unit = k => A.get(k) || (G.enemyUnit && G.enemyUnit(k));
  function spawn(o) { const lv = Math.max(1, o.lv || 1), fk = !o.rg && G.BAL && G.BAL.foeK && !(G.WARLITE && G.WARLITE()) && !(G.TK && G.TK.KZ && (G.TK.KZ.on === true || G.TK.KZ.c)) ? G.BAL.foeK(lv) : [1, 1],   /* r3.832.0：跟著同圖敵人的血、攻放大（敵人攻高→友軍血厚，敵人血厚→友軍攻高） */
      hp = o.hp || G.LVS.hp(lv) * (G.EHP || 2.5) * (o.hpK || 0.6) * gd().hp * fk[1];
    const s = { map: o.map || SC.id, x: o.x, y: o.y, hx: o.x, hy: o.y, u: o.u, lv, hp, hpMax: hp, atk: G.LVS.atk(lv) * (o.atkK || 1) * gd().atk * fk[0], rg: !!o.rg, leash: o.leash || HH() * 5,
      mortal: !!o.mortal, name: o.name || '士兵', hk: o.hk || 1, cl: o.cl || null, fitH: o.fitH || 0, nat: o.nat || 1, atkFn: o.atkFn || null, hfx: o.hfx || null, sw: o.sw || null, ak: o.ak || 1, face: o.face || 1, st: 'idle', t: 0, cd: 30 + Math.random() * 40, hurtCd: 0, tg: null, ph: Math.random() * 999, back: 0, ret: 0 };
    if (!A.get(o.u) && !(G.enemyUnit && G.enemyUnit(o.u))) { if (/^n_/.test(o.u)) A.load(o.u).catch(() => {}); else if (G.ASSET && G.ASSET.enemies) G.ASSET.enemies([o.u]); }
    L.push(s); return s; }
  const foes = () => { const L = G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train && !e.hOnly && !e.tkHold && !(e.body && e.body.tkHold) && (e.delay || 0) <= 0 && e.alpha !== 0);
    const B = G.BOSS && G.BOSS.enc; if (B && !B.done && B.units) for (const u of B.units) if (u && !u.ally && !u.tkHold && u.st !== 'dead' && u.hp > 0 && u.alpha !== 0 && !L.includes(u)) L.push(u);   /* r3.806.0：頭目也算目標（原本頭目不在 G.E，盟友完全不打頭目） */
    return L; };
  const clip0 = (un, n) => un && un.act && (un.act[n] || (n === 'attack' && (un.act.atk || un.act.attack_1)) || (n === 'hurt' && un.act.hit));
  const clip = (un, n, s) => (s && s.cl && un && un.act && un.act[s.cl[n]]) || clip0(un, n);   /* r3.483.0：o.cl＝動作名對照（外傳頭目圖集 sku_idle 等） */
  function hurt(s, d, src) { if (s.hp <= 0 || s.off || s.tkInv > G.t) return; if (s.tkSh > G.t) d *= 0.6;   /* 閃身無敵 */   /* 天下爭霸・加盾 */ s.hp -= d; s.fl = 6; if (s.onHurt) try { s.onHurt(s, d); } catch (x) {}
    if (s.hp <= 0) { if (s.onDown) { s.hp = 1; try { s.onDown(s); } catch (x) {} } else if (s.mortal) { s.hp = 0; s.st = 'dead'; s.t = 0; } else { s.hp = 1; s.ret = 1; } } else if (!s.mortal && !s.onDown && s.hp < s.hpMax * 0.25) s.ret = 1;   /* r3.801.0：onDown＝沒血時交給呼叫端（363 守結界：退回結界裡） */
    if (s.st !== 'atk' && s.st !== 'dead' && !(s.name && s.name !== '士兵' && s.hp > s.hpMax * 0.3)) { s.st = 'hurt'; s.t = 0; } }   /* 有名字的盟友：血多時被打只閃一下、不中斷動作 */
  function step(s) { s.t++; if (s.fl > 0) s.fl--; const un = unit(s.u); if (s.st === 'dead') return; const k = HH() * SC.depth(s.y);
    if (s.air || s._kbT > G.t) { s.mv = 0; if (s.st === 'atk') { s.st = 'idle'; s.t = 0; } return; }   /* 被擊退／震飛 */
    if (s.kn > 0) { s.kn--; s.mv = 0; s.st = 'idle'; return; }   /* 攻寨：倒下跪著，等一下才退回本陣 */
    if (s.st === 'hurt') { if (s.t > 14) { s.st = 'idle'; s.t = 0; } return; }
    const nm = s.name && s.name !== '士兵'; if (nm && s.st === 'atk' && s.cd > 0) s.cd--;   /* 有名字的盟友：冷卻跟夥伴一樣從出手就開始算 */
    if (s.st === 'atk') { const c = clip(un, 'attack', s), dur = c ? Math.max(500, A.dur(c)) : 600, ms = s.t * TK * (s._asp || 1);
      if (!s.hit && ms >= dur * (s.rg ? 0.55 : 0.45)) { s.hit = 1; const e = s.tg;
        if (!s.rg && G.TK && G.TK.LIVE && G.TK.LIVE.on) { const R = k * 1.9 * (1 + ((s.tks && s.tks.hx && s.tks.hx.genReach) || 0)), L = foes().filter(o => o.st !== 'dead' && o.hp > 0 && (o.x - s.x) * s.face > -k * 0.3 && (o.x - s.x) * s.face < R && Math.abs(o.y - s.y) < k * 0.75);   /* 天下爭霸：普攻照刀光的範圍（面向前方的扇面）打，不是只打鎖定的那一個 */
          for (const o of L) G.damageOni(o, (s._rk || 1) * (s.tkAtkB > G.t ? 1.25 : 1) * s.ak * (o.bb || o.boss ? 0.15 : 1), false, false, { party: { face: s.face, mally: 1, x: s.x, y: s.y }, atk: s.atkFn ? s.atkFn() : s.atk, crit: s.atkFn ? 0 : 5, critD: 150 });
          if (s.sw) { try { s.sw(s, L, k); } catch (x) {} } else if (L.length && s.hfx) { try { s.hfx(s, L[0], k); } catch (x) {} } else if (L.length && s.cmb && G.spawnFx) G.spawnFx(['weapon_cut_a', 'weapon_cut_b', 'weapon_thrust_a'][s._rq || 0], 0, L[0].x, L[0].y - k * 0.45, s.face, SC.depth(L[0].y) * (s._rq === 2 ? 1.5 : 1.15));   /* r3.824：天下爭霸武將普攻三段，每段有刀光 */ }
        else if (s.rg && s.hfx && s.hfx.fly && G.TK && G.TK.LIVE && G.TK.LIVE.on) { const ok = e && e.st !== 'dead' && e.hp > 0, tx = ok ? e : { x: s.x + s.face * k * 5, y: s.y }, rk = s._rk || 1; try { s.hfx(s, tx, k); } catch (x) {}   /* 天下爭霸遠程普攻：飛到才算傷害；沒有目標也打得出來 */
          if (ok) G.TK.KZ.later(s.hfx.fly, () => { if (e.st !== 'dead' && e.hp > 0) G.damageOni(e, 1.4 * rk * (s.tkAtkB > G.t ? 1.25 : 1) * s.ak * (e.bb || e.boss ? 0.15 : 1), false, false, { party: { face: s.face, mally: 1, x: s.x, y: s.y }, atk: s.atk, crit: 5, critD: 150 }); }); }
        else if (s.rg && !s.hfx && e && e.st !== 'dead' && e.hp > 0 && G.CAMP && G.CAMP.on && G.CAMP.arrow) G.CAMP.arrow(s, e, () => { if (e.st !== 'dead' && e.hp > 0) G.damageOni(e, 1.4 * s.ak * (e.bb || e.boss ? 0.15 : 1), false, false, { party: { face: s.face, mally: 1, x: s.x, y: s.y }, atk: s.atk, crit: 5, critD: 150 }); });   /* 攻寨：看得到箭，飛到才算 */
        else if (e && e.st !== 'dead' && e.hp > 0) {
          G.damageOni(e, (s.rg ? 1.4 : 1) * (s._rk || 1) * (s.tkAtkB > G.t ? 1.25 : 1) * s.ak * (e.bb || e.boss ? 0.15 : 1), false, false, { party: { face: s.face, mally: 1, x: s.x, y: s.y }, atk: s.atkFn ? s.atkFn() : s.atk, crit: s.atkFn ? 0 : 5, critD: 150 });
          if (s.hfx) { try { s.hfx(s, e, k); } catch (x) {} } else if (s.rg && G.spawnFx) G.spawnFx('feedback_hit_a', 0, e.x, e.y - k * 0.5, 1, SC.depth(e.y)); } }   /* r3.626.0：o.hfx＝自訂命中特效（外傳清怪 NPC） */
      if (ms >= dur) { s.st = 'idle'; s.t = 0; if (!nm) s.cd = (s.rg ? 110 : 60) + Math.random() * 40; } return; }   /* 有名字的盟友（劇情、隨行、協戰）出手間隔縮短 */
    if (s.cd > 0) s.cd--;
    if (s.tkCtl) { const c = s.tkCtl; if (c.k && s.cd <= 0) { c.k = null; let b = null, bd = 1e9; for (const e of foes()) { const d = Math.hypot(e.x - s.x, (e.y - s.y) * 1.4); if (d < bd) { bd = d; b = e; } }   /* 天下爭霸（431）：玩家操作——按鍵出手打最近的敵人，搖桿移動 */
        if (b && bd < k * (s.rg ? 6 : 2.2)) { s.tg = b; s.face = b.x >= s.x ? 1 : -1; } else s.tg = s.rg ? null : s.tg; const lv9 = !!(G.TK && G.TK.LIVE && G.TK.LIVE.on);   /* 按了就出手：附近有敵人轉過去，沒有就照面向揮 */
        if (!s.rg || s.tg || lv9) { if (s.rg && s.hfx && s.hfx.pre) try { s.hfx.pre(s); } catch (x) {} s.st = 'atk'; s.t = 0; s.hit = 0; s.mv = 0; s.cd = 18; if (s.cmb) { rot(s, un); if (s._rq < 2) s.cd = 8; } return; } }
      c.k = null; if (Math.hypot(c.vx, c.vy) > 0.15) { move(s, s.x + c.vx * 80, s.y + c.vy * 80, k); s.hx = s.x; s.hy = s.y; } else s.mv = 0; return; }
    /* 守軍：低血量退回原位回血 */
    if (s.off) { s.tg = null; move(s, s.hx, s.hy, k, 1); return; }   /* r3.801.0：退場（363）：走回結界裡待著，不參戰 */
    if (s.ret) { if (s.hp < s.hpMax && s.t % 60 === 0) s.hp = Math.min(s.hpMax, s.hp + s.hpMax * 0.03); if (s.hp >= s.hpMax * 0.7) s.ret = 0; else { move(s, s.hx, s.hy, k, 1); return; } }
    /* 找目標：守備範圍內最近 */
    if (!s.tg || s.tg.st === 'dead' || s.tg.hp <= 0 || s.t % 15 === 0) { let b = null, bd = 1e9; for (const e of foes()) { if (s.rg && G.CAMP && G.CAMP.on && G.CAMP.see && s.map === SC.id && !G.CAMP.see(s, e)) continue; if (Math.hypot(e.x - s.hx, (e.y - s.hy) * 1.4) > s.leash * (e.bb || e.boss ? 2.5 : 1)) continue;   /* r3.806.0：頭目站得遠，守備範圍放寬 */ const d = Math.hypot(e.x - s.x, (e.y - s.y) * 1.4) + (G.MALLY.bias ? G.MALLY.bias(s, e) : 0); if (d < bd) { bd = d; b = e; } } s.tg = b; }   /* bias：天下爭霸各武將分開找敵人（431） */
    let e = s.tg; if (!e) { move(s, s.hx, s.hy, k, 1); return; }
    if (G.TK && G.TK.SG && G.TK.SG.viaM) { const v = G.TK.SG.viaM(s, e); if (v && v.mp) { move(s, v.x, v.y, k); if (v.cross) v.cross(s); return; } if (v) e = s.tg = v; }
    if (G.CAMP && G.CAMP.on && s.map === SC.id) { const v = G.CAMP.via(s, e); if (v && v.mp) { move(s, v.x, v.y, k); return; } if (v) e = s.tg = v; }   /* 攻寨：牆擋住就走缺口，沒有缺口就打門 */   /* 天下爭霸攻城戰：牆擋住改走破口／雲梯、打牆、守牆內側 */
    const bx = G.bodyX ? G.bodyX(e) : k * 0.3, reach = s.rg ? k * 4 : k * 0.7 + bx,   /* 站位點在 0.5，命中判定放寬到 0.7（原本 0.55，小景深時站到定點也搆不到，就一直站著等） */ dx = e.x - s.x, dy = e.y - s.y, d = Math.hypot(dx, dy * 1.4);
    s.face = Math.sign(dx) || s.face;
    if (d <= reach && (s.rg || Math.abs(dy) < 30)) { s.mv = 0; if (s.cd <= 0) { if (s.rg && s.hfx && s.hfx.pre) try { s.hfx.pre(s); } catch (x) {} s.st = 'atk'; s.t = 0; s.hit = 0; if (nm) { s.cd = (s.rg ? 60 : 42) + Math.random() * 10; rot(s, un); } } }   /* 夥伴普攻 40～60 格一次 */
    else move(s, e.x - Math.sign(dx || 1) * (s.rg ? k * 3 : k * 0.5 + bx), e.y + ((s.ph % 3) - 1) * 6, k);
    /* 被附近的敵人打 */
    if (!s.noTick && --s.hurtCd <= 0) { s.hurtCd = 90; const near = foes().filter(o => Math.hypot(o.x - s.x, (o.y - s.y) * 1.4) < k * 1.1); if (near.length) { const o = near[Math.floor(Math.random() * near.length)]; hurt(s, (o.atk || 10) * 0.7 * (0.85 + Math.random() * 0.3)); if ((o.elite || o.bb || o.boss) && G.knockAlly) G.knockAlly(s, o.x, o.y, o.bb || o.boss ? 1.4 : 1.0, 0); } } }
  /* 有名字的盟友：普攻輪流用 atk1→atk2→atk3（圖集有才用；o.hfx 自己換招的不動），第三段傷害 ×1.6 */
  const RQ = ['atk1', 'atk2', 'atk3'];
  function rot(s, un) { if (s.cmb && un && un.act) { const L = s.cmb.filter(n => un.act[n]); s._rq = ((s._rq === undefined ? -1 : s._rq) + 1) % 3; if (L.length) s.cl = Object.assign({}, s.cl || {}, { attack: L[s._rq % L.length] }); s._asp = L.length >= 3 ? 1 : [1, 1.3, 0.8][s._rq]; if (s.tkN) { const c9 = clip(un, 'attack', s), d9 = c9 ? Math.max(500, A.dur(c9)) : 600; s._asp = Math.max(0.8, Math.min(2.4, d9 / ((s.rg ? [30, 28, 40] : [26, 24, 36])[s._rq] * TK))); }   /* 天下爭霸：三段普攻照企劃的節奏（輕、輕、重），不受原圖動作長短影響 */ s._rk = s._rq === 2 ? 1.6 : 1; if (s._rq < 2) s.cd = 14; return; }   /* r3.824：天下爭霸武將：普攻三段（招式表的普攻動作輪流；只有一段的用不同快慢），前兩段接得快、第三段 ×1.6 */
    if (s.hfx || !s.cl || !un || !un.act) return; const L = RQ.filter(k => un.act[k]); if (L.length < 2) return; s._rq = ((s._rq || 0) + 1) % L.length; s.cl = Object.assign({}, s.cl, { attack: L[s._rq] }); s._rk = L[s._rq] === 'atk3' ? 1.6 : 1; }
  /* 走去某一點：攻寨時目的地在牆的另一邊，先走到缺口再過去（原本只有找到敵人才會繞，沒敵人就直直撞牆、卡在門口） */
  /* soft＝跟著隊伍、走回原位：步態同 20（不會走一下停一下）；追敵人、玩家操作照舊 */
  function move(s, tx, ty, k, soft) { if (G.CAMP && G.CAMP.on && s.map === SC.id && G.CAMP.way) { const w = G.CAMP.way(s, tx); if (w) { tx = w[0]; ty = w[1]; } } const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy); if (soft ? !G.AMB.gait(s, d, 6, k * 0.35, 24) : d < 6) { s.mv = 0; return; } const sp = (soft ? Math.min(d, 2.4 + Math.max(0, Math.min(1, (d - k * 1.5) / k)), Math.max(0.5, d * 0.08)) : d > k * 3 ? 3.4 : 2.4) * SC.depth(s.y);
    s.wm = (s.wm || 0) + TK * G.AMB.pace(sp, k); s._wt = G.t; if (soft && d < 1) { s.mv = 1; return; } const   /* 原 1.6（主角跑 3.1、夥伴 2.4）：平常跟夥伴一樣快，離太遠追上主角 */ nx = s.x + dx / d * sp, ny = s.y + dy / d * sp * 0.7;
    if (SC.walkable(nx, ny)) { s.x = nx; s.y = ny; } else if (SC.walkable(nx, s.y)) s.x = nx; else { const u = sp * 0.8, a = Math.sign(dy) || 1; if (SC.walkable(s.x, s.y + a * u)) s.y += a * u; else if (SC.walkable(s.x, s.y - a * u)) s.y -= a * u; }   /* 前面擋住：貼著邊滑過去 */ if (!soft || Math.abs(dx) > 6) s.face = Math.sign(dx) || s.face; s.mv = 1; }
  function draw(s) { const inSc = G.SZSTORY && G.SZSTORY.scene && G.SZSTORY.scene(); if (s.scHide && inSc) return;   /* r3.801.0：scHide＝劇情演出時一律不畫（守結界的盟友，劇情另有站位） */ if (s.szHide) { if (inSc) return; s.szHide = 0; }   /* r3.800.0：終章劇情演出中被打飛／退場的同伴先不畫，劇情結束再出現 */ const un = unit(s.u); if (!un) return; const X = un.act, sd = SC.depth(s.y);
    const I = clip(un, 'idle', s) || X.idle, c = s.kn > 0 ? X.kneel || X.death || X.down || clip(un, 'hurt', s) || I : s.st === 'dead' ? (X.death || clip(un, 'hurt', s) || I) : s.st === 'atk' ? clip(un, 'attack', s) || I : s.st === 'hurt' ? clip(un, 'hurt', s) || I : s.mv ? clip(un, 'walk', s) || X.walk || X.run || I : I || X.walk;
    if (!c) return; const fr = s.kn > 0 ? A.frameAt(Object.assign({}, c, { loop: false }), Math.min(50 - s.kn, s.kn, 25) / 25 * Math.max(1, A.dur(c) - 1)) : A.frameAt(c, s.st !== 'atk' && s.st !== 'hurt' && s.st !== 'dead' && s.mv && G.t - s._wt < 3 ? s.wm + s.ph : s.st === 'idle' || s.mv ? G.t * TK + s.ph : s.t * TK * (s.st === 'atk' ? (s._asp || 1) : 1)); const ref = un.refH || un.vm || un.refE || 140;
    const al = s.st === 'dead' ? Math.max(0, 1 - s.t / 60) : s.off && !s._cu ? 0.55 : 1; let sc = HH() * sd * s.hk * (un.ratio && !un.refH ? un.ratio : 1) / ref * (c.k || 1);
    if (s.fitH) { if (!s._ih) { const ic = I || c; let h = 0; for (const q of ic.f) h = Math.max(h, q[3] * (q[8] || 1)); s._ih = h || 100; } sc = HH() * sd * s.fitH / s._ih; }   /* r3.483.0：fitH＝照待機實際人形高度定身高 */
    const W = c.wp === undefined ? (c.wp = X['whip_' + Object.keys(X).find(k => X[k] === c)] || null) : c.wp, wi = W ? c.f.indexOf(fr) : -1, wf = wi >= 0 && W.f[wi], yy = s.y - (s.air ? s.air.z : 0), fl = s.face * s.nat < 0;   /* 亞瑟的鞭子是另一層圖：依每格的前後畫在身體前面或後面 */
    if (wf && !W.front[wi]) A.draw(un, wf, s.x, yy, sc, fl, al); A.draw(un, fr, s.x, yy, sc, fl, al); if (wf && W.front[wi]) A.draw(un, wf, s.x, yy, sc, fl, al);
    if (s.tag && s.st !== 'dead') { const w = 34 * sd, y = s.y - HH() * (s.tagH || 1.25) * sd, ctx = G.ctx;   /* r3.801.0：tag＝頭上名字＋血條（守結界的盟友） */
      ctx.save(); ctx.globalAlpha = s.off ? 0.6 : 1; G.txt(s.name, s.x, y - 7, 8, s.off ? '#b8b0a0' : '#f4e6c0', 'center', G.FONT, 700); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(s.x - w / 2, y, w, 4); ctx.fillStyle = s.off ? '#7a7466' : s.hp < s.hpMax * 0.3 ? '#e0705a' : '#8fd38f'; ctx.fillRect(s.x - w / 2, y, w * Math.max(0, s.hp / s.hpMax), 4); ctx.restore(); }
    else if (s.st !== 'dead' && s.hp < s.hpMax) { const w = 26 * sd, y = s.y - HH() * 1.2 * sd * s.hk, ctx = G.ctx; ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(s.x - w / 2, y, w, 3); const rs = s.off && s._cu; ctx.fillStyle = s.ret || rs ? '#e0b060' : '#8fd38f'; ctx.fillRect(s.x - w / 2, y, w * Math.max(0, rs ? Math.min(1, (s.rt || 0) / 900) : s.hp / s.hpMax), 3); }   /* 攻寨退回本陣休息的人：黃條＝還要休息多久 */ }
  const fs0 = G.fxStep; G.fxStep = function () { fs0(); for (let i = L.length - 1; i >= 0; i--) { const s = L[i]; if (s.map !== SC.id || (s.st === 'dead' && s.t > 60)) { if (s.map !== SC.id || s.st === 'dead') L.splice(i, 1); continue; } if (s.st === 'dead') { s.t++; continue; } step(s); } };
  (function hk() { const O = G.OCC; if (!O || !O.add) return setTimeout(hk, 80); const oa = O.add.bind(O);
    O.add = function (Ls) { oa(Ls); for (const s of L) if (s.map === SC.id) Ls.push({ y: s.y, oc: { ma: s, fn: () => draw(s) } }); }; })();
  G.MALLY = { spawn, hurt, list: L, clear: map => { for (let i = L.length - 1; i >= 0; i--) if (!map || L[i].map === map) L.splice(i, 1); }, on: map => L.some(s => s.map === (map || SC.id) && s.st !== 'dead') };
})();
