/* ==========================================================================
 * 檔案    : js/275_gd_fix.js
 * 版本    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.482.0  (2026-12-01)　外傳：安全區標示、對話人物不再跑來跑去、女神大小、多餘台詞
 * 舊版    : r3.447.0  (2026-12-05)　村民過吊橋；莉莉安／阿斯蒙德劇情動作
 * 舊版    : r3.446.0  (2026-12-05)　新增：北歐篇＋諸神黃昏企劃對照修正（排查見 2026-12-05_1530_GD_RG_AUDIT_v1）
 * 說明    : 一、莉莉安同行：山頂（赫拉斯瓦爾格戰前後）、密林最後、平原士兵、港口、海岸、大船，原本步驟沒掛同行 → 補上（第 6～12 場她都在場說話）。
 *              她的小貓「灰灰」跟在她腳邊（n_gd_lilian_cat，第 3 場）。
 *           二、大船甲板（gd_m3 第 9 步）：阿斯蒙德一起戰鬥（企劃：共同戰鬥，少年為友軍）——站在甲板上砍最近的怪。
 *           三、諸神黃昏・渡鴉：改用福金本人（n_gd_huginn，停在鳥居上的動作），原本是一般烏鴉。
 *           四、尾聲（rg_m6）：奧丁改用重傷半身像（RAGNAROK_PLAN 第 6 段「胸口纏著繃帶」）。
 *           五、最終決戰開場（rg_m5）：對話中畫出奧丁（舉槍）與芙蕾雅（原本只有字）。
 *           八、謁見奧丁（gd_m12）：芙蕾雅、詩蔻蒂站在奧丁兩側（270 tale），阿斯蒙德（英靈）單膝跪在王座前。
 *           七、靈脈入侵・渡鴉（gd_ley5）：靈脈旁畫一隻渡鴉（福金）停在地上，調查完飛走（原本只有字）。
 *           六、炎之巨人姆斯貝爾（精英）：冥界之門、裂空之丘進圖時各 1 隻（GAIDEN_MOBS 第三節）；有劇情或頭目戰時不出。
 *           九、吊橋：守橋時村民站在士兵後面，守住後往右走上橋、走遠淡出（第 4 場「士兵與村民過橋」）。
 *           十、劇情動作：密林靈氣湧出＝莉莉安 aura；被擊倒＝faint；山頂、海岸望海＝gaze；大船拿出碎片＝阿斯蒙德 hold_fragment。
 * 依賴    : 225_gaiden（gd_m1～m3）、234_ragnarok（rg_m2／m5／m6、G.RAGNAROK）、264_gdroam（busy）、20_npc（AMB）、48_occlude、26_boss
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, A = G.ANIM, F = () => G.SAVE.data.flags, HH = () => G.HERO_H, TK = 1000 / 60;
  const LIL = { u: 'n_gd_lilian', name: '莉莉安' };
  const ld = u => { const x = A.get(u); if (!x && !(A.wait && A.wait[u])) Promise.resolve(A.load(u)).catch(() => {}); return x; };
  const qAt = (id, a, b) => { try { const s = G.QST.state(id); return !!(s && !s.done && s.s >= a && (b === undefined || s.s <= b)); } catch (e) { return false; } };
  /* ---------- 一、莉莉安同行 ---------- */
  const ESC = { gd_m1: [8, 9, 10], gd_m2: [6, 9], gd_m3: [0, 1, 2, 3, 5, 6, 7, 8] };
  (function hk() { const Q = G.QST; if (!Q || !Q.by || !Q.by.gd_m3 || !Q.by.rg_m6) return setTimeout(hk, 100);
    for (const id in ESC) for (const i of ESC[id]) { const s = Q.by[id].steps[i]; if (s && !s.escort) s.escort = LIL; }
    /* 三、福金 */ const r2 = Q.by.rg_m2.steps[0]; if (r2) r2.u = 'n_gd_huginn';
    /* 四、重傷半身像 */ for (const L of Q.by.rg_m6.steps[0].lines || []) if (L && L.who === '奧丁') L.pid = 'gd_odin_wounded'; })();
  /* 灰灰：跟在莉莉安腳邊 */
  function drawCat(n) { const u = ld('n_gd_lilian_cat'); if (!u) return; const mv = n._cx !== undefined && Math.abs(n._cx - n.x) > 0.3; n._cx = n.x; const c = (mv && u.act.walk) || u.act.idle; if (!c) return;
    const f = n.face || (G.H.x < n.x ? -1 : 1), x = n.x - f * HH() * 0.28, y = n.y + 6, s = SC.depth(y); A.draw(u, A.frameAt(c, G.t * TK), x, y, HH() * s / (u.refH || 130) * 1.1, f < 0, 1); }
  /* ---------- 二、阿斯蒙德參戰（大船） ---------- */
  let AS = null;
  function asStep() { const on = SC.id === 'G08' && qAt('gd_m3', 8, 8); if (!on) { AS = null; return; } const H = G.H;
    if (!AS) AS = { x: H.x + 90, y: H.y + 10, face: 1, st: 'idle', t: 0, cd: 30 };
    const a = AS; a.t++; if (a.cd > 0) a.cd--;
    let e = null, bd = 1e9; for (const o of G.E) { if (o.st === 'dead' || !(o.hp > 0) || o.delay > 0) continue; const d = Math.hypot(o.x - a.x, (o.y - a.y) * 1.4); if (d < bd) { bd = d; e = o; } }
    if (a.st === 'atk') { if (a.t === 18 && e && bd < 110) G.damageOni(e, 0.9, false, false); if (a.t >= 34) { a.st = 'idle'; a.t = 0; } return; }
    if (!e) { const dx = H.x + 80 - a.x; if (Math.abs(dx) > 40) { a.x += Math.sign(dx) * 2.2; a.face = Math.sign(dx); a.st = 'walk'; } else a.st = 'idle'; return; }
    const dx = e.x - a.x, dy = e.y - a.y; a.face = Math.sign(dx) || a.face;
    if (bd < 90) { if (a.cd <= 0) { a.st = 'atk'; a.t = 0; a.cd = 50; } else a.st = 'idle'; }
    else { const n = Math.hypot(dx, dy) || 1, nx = a.x + dx / n * 2.4, ny = a.y + dy / n * 1.8; if (SC.walkable(nx, ny)) { a.x = nx; a.y = ny; } a.st = 'walk'; } }
  function drawAs() { const u = ld('n_gd_asmund'); if (!u || !AS) return; const c = (AS.st === 'atk' ? u.act.attack : AS.st === 'walk' ? (u.act.run || u.act.walk) : u.act.idle) || u.act.idle; if (!c) return;
    const fr = AS.st === 'atk' ? A.frameAt(c, AS.t * TK * 1.3) : A.frameAt(c, G.t * TK), s = SC.depth(AS.y); A.draw(u, fr, AS.x, AS.y, HH() * s / (u.refH || 130) * 1.1, AS.face < 0, 1); }
  /* ---------- 五、最終決戰開場：奧丁、芙蕾雅 ---------- */
  let IP = null, fought = null; const intro = () => { if (SC.id !== 'G13' || !G.QST.active('rg_m5')) { fought = null; return false; } const fb = G.RAGNAROK && G.RAGNAROK.FB && G.RAGNAROK.FB(); if (fb && !fb.wait) return false;   /* 說完「化成金光消失」就真的不在了 */ if ((G.BOSS && G.BOSS.enc) || G.E.some(e => e.boss && e.st !== 'dead')) fought = SC.id; return fought !== SC.id; };   /* 開打後就不畫（奧丁已被甩飛、芙蕾雅帶走） */
  function drawIntro(c) { const o = ld('n_gd_odin'), fy = ld('n_gd_freyja'), s = SC.depth(c[1]);
    if (o) { const k = o.act.raise_spear_nr || o.act.raise_spear || o.act.idle; if (k) A.draw(o, A.frameAt(k, G.t * TK), c[0] + 60, c[1], HH() * s / (o.refH || 130) * 1.15, false, 1); }
    if (fy) { const k = fy.act.idle; if (k) A.draw(fy, A.frameAt(k, G.t * TK), c[0] - 90, c[1] + 20, HH() * s / (fy.refH || 130) * 1.1, false, 1); } }
  /* ---------- 六、姆斯貝爾 ---------- */
  const MSP = { G16: 'mspG16', G13: 'mspG13' };
  (function hk2() { if (!G.STORY || !G.STORY.onEnter) return setTimeout(hk2, 80); const en0 = G.STORY.onEnter.bind(G.STORY);
    G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); if (!MSP[id] || !F().gd_end) return r;
      try { Promise.resolve(G.ASSET.enemies(['gd_muspell'])).then(() => G.STORY.later(150, () => { if (SC.id !== id) return; const busy = G.GDROAM && G.GDROAM.busy && G.GDROAM.busy(id); if (busy || G.E.some(e => e.boss && e.st !== 'dead')) return;
        const c = (SC.def.nodes && SC.def.nodes.center) || [G.H.x + 300, G.H.y], p = (SC.snap && SC.snap(c[0] + 220, c[1], 'walk', 200)) || c; const e = G.spawnOni(p[0], p[1], 40, (SC.def.lv || 60) + 2, 'gd_muspell');
        if (e) { e.elite = '炎之巨人姆斯貝爾'; e.hp = e.hpMax = e.hpMax * 3; G.UI.banner('炎之巨人姆斯貝爾', '熔岩大劍的精英'); } })); } catch (e) {} return r; }; })();
  function drawRaven(x, y) { const u = ld('n_gd_huginn'); if (!u) return; const c = u.act.perch_idle || u.act.land; if (!c) return; A.draw(u, A.frameAt(c, G.t * TK), x, y, HH() * SC.depth(y) / (u.refH || 130) * 1.1, G.H.x < x, 1); }
  /* 第 27 場：阿斯蒙德（英靈）單膝跪在奧丁前 */
  function drawKneel(x, y) { const u = ld('n_gd_asmund_ein'); if (!u) return; const c = u.act.kneel || u.act.idle; if (!c) return; A.draw(u, A.frameAt(c, G.t * TK), x, y, HH() * SC.depth(y) / (u.refH || 130) * 1.1, false, 1); }
  /* ---------- 掛勾 ---------- */
  (function hk3() { if (!G.fxStep || !G.OCC || !G.OCC.add) return setTimeout(hk3, 80);
    const fs0 = G.fxStep; G.fxStep = function () { const r = fs0.apply(this, arguments); try { asStep(); vilStep(); lineHook(); } catch (e) {} return r; };
    const oa = G.OCC.add.bind(G.OCC); G.OCC.add = function (L) { oa(L);
      for (const n of G.NPC) if (n && n.u === 'n_gd_lilian' && n.x > -999 && n.x < 1e5) L.push({ y: n.y + 5, oc: { fn: () => drawCat(n) } });
      if (AS) L.push({ y: AS.y, oc: { fn: drawAs } });
      if (vs) for (const v of vs) if (v.a > 0) L.push({ y: v.y, oc: { fn: () => drawVil(v) } });
      if (SC.id === 'G11' && G.QST.active('gd_m12')) { const od = G.NPC.find(n => n && n.u === 'n_gd_odin' && n.x > -999) || { x: 1400, y: 548 }; L.push({ y: od.y + 30, oc: { fn: () => drawKneel(od.x - HH() * 0.5, od.y + 30) } }); }
      if (SC.id === 'W_R09_07' && G.QST.active('gd_ley5')) { const c = (SC.def.nodes && SC.def.nodes.center) || [G.H.x + 200, G.H.y]; L.push({ y: c[1] - 40, oc: { fn: () => drawRaven(c[0] + 160, c[1] - 40) } }); }
      try { if (intro()) { if (!IP || IP.sid !== SC.id) IP = { sid: SC.id, c: [G.H.x + HH() * 1.6, G.H.y] }; const c = IP.c; L.push({ y: c[1], oc: { fn: () => drawIntro(c) } }); } else IP = null; } catch (e) {}   /* 站在主角右前方（芬里爾從右邊來） */ }; })();
  /* ---------- 九、r3.447.0：村民過吊橋（第 4 場） ---------- */
  const VIL = [['n_t_human_townswoman', 470, 610], ['n_t_human_elder', 420, 640], ['n_t_human_carrier', 500, 660]];
  let vs = null;
  function vilStep() { const on = SC.id === 'G02' && !F().gd_bridge_broken && qAt('gd_m1', 5, 7); if (!on) { vs = null; return; }
    if (!vs) vs = VIL.map(([u, x, y], i) => ({ u, x, y, a: 1, mv: 0, i }));
    const go = qAt('gd_m1', 7, 7);   /* 守橋結束後的過場：往右走上橋，走遠淡出 */
    for (const v of vs) { if (!go) continue; const tx = v.x < 740 ? 760 : 1320, ty = v.x < 740 ? 560 : 520, dx = tx - v.x, dy = ty - v.y, d = Math.hypot(dx, dy);
      if (v.x > 900) v.a = Math.max(0, v.a - 0.02); if (d > 3) { v.x += dx / d * 1.6; v.y += dy / d * 1.1; v.mv = 1; } } }
  function drawVil(v) { const u = ld(v.u); if (!u || v.a <= 0) return; const c = (v.mv && u.act.walk) || u.act.idle || u.act.walk; if (!c) return; A.draw(u, A.frameAt(c, G.t * TK + v.i * 300), v.x, v.y, HH() * SC.depth(v.y) / (u.refH || 130) * 1.05, false, v.a); }
  /* ---------- 十、r3.447.0：莉莉安、阿斯蒙德的劇情動作 ---------- */
  let seen = new Set(), seenSid = null;
  function lineHook() { if (seenSid !== SC.id) { seenSid = SC.id; seen = new Set(); } const D = G.DLG, L = D.list && D.list[D.i]; if (L && L.text) for (const k of ['莉莉安倒下', '取出一片發光', '巨鷹從天而降', '望向海', '望著海', '停在沙灘上']) if (L.text.indexOf(k) >= 0) seen.add(k); }
  function lilAct() { if (SC.id === 'G04' && qAt('gd_m2', 0, 5)) return 'aura';   /* 第 7 場：靈氣湧出引來怪物 */
    if (SC.id === 'G04' && qAt('gd_m4', 1, 1) && seen.has('莉莉安倒下')) return 'faint';   /* 第 14 場：被奧斯林擊倒 */
    if ((SC.id === 'G03' && qAt('gd_m1', 8, 8)) || (SC.id === 'G07' && qAt('gd_m3', 3, 3))) return 'gaze';   /* 第 6、11 場：望著海 */ return null; }
  function asmAct() { if (SC.id === 'G08' && qAt('gd_m3', 9, 9) && seen.has('取出一片發光') && !seen.has('巨鷹從天而降')) return 'hold_fragment'; return null; }   /* 第 12 場：拿出碎片 */
  (function hkN() { if (!G.drawNpc) return setTimeout(hkN, 80); const dn = G.drawNpc; G.drawNpc = function (n) { const k = n && (n.u === 'n_gd_lilian' ? lilAct() : n.u === 'n_gd_asmund' ? asmAct() : null);
      if (!k || !n.un || !n.un.act[k]) return dn.apply(this, arguments); const a0 = n.act, m0 = n.ms; if (n._sk !== k) { n._sk = k; n._sk0 = G.t; } n.act = k; n.ms = (G.t - n._sk0) * TK;
      try { return dn.apply(this, arguments); } finally { n.act = a0; n.ms = m0; } }; })();
  /* 場景自己畫的人物：對話時舞台系統不要再生一個（59 讀 G.STAGEHERE） */
  G.STAGEHERE = () => { const L = []; try { if (G.GDSCENE && G.GDSCENE.tale && G.GDSCENE.tale()) L.push('芙蕾雅', '詩蔻蒂'); if (SC.id === 'G10' && !F().gd_dark) L.push('詩蔻蒂');   /* 水晶裡的詩蔻蒂（233 畫的） */ if (SC.id === 'G11' && G.QST.active('gd_m12')) L.push('阿斯蒙德');
      if (SC.id === 'G11' && G.GDSIG && F().gd_meadow) L.push('希格倫'); if (intro()) L.push('奧丁', '芙蕾雅'); if (SC.id === 'G09' && (G.HUB.marks || []).some(m => m.id === 'gdasm' && m.x > -999)) L.push('阿斯蒙德', '詩蔻蒂');   /* r3.482.0：花原的兩人是場景自己畫的，對話時不另外生（原本多一個便服阿斯蒙德跑過來） */ if (AS) L.push('阿斯蒙德'); } catch (e) {} return L; };
  G.GDFIX = { ESC };
})();
