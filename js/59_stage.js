/* ==========================================================================
 * 神諭之地 重製版 — 59_stage.js
 * Version : r3.844.0  (2026-12-25)　任務改版第一批（第 1、2、8、9 章、東村）與第二批（地圖上的妖怪、變異的人和劍豪、整條路堵住、千代丸和鈴）
 * 舊版    : r3.490.0  (2026-12-01)　窟之鬼王對話改用自己的圖（不再借本篇鬼王）
 * 舊版    : r3.484.0  (2026-12-01)　外傳兌換店改商店頁；場景人物對話不再多生一個；世界樹詩蔻蒂通關後撤
 * 舊版    : r3.482.0  (2026-12-05)　連續幾段對話人物不再退場又跑進來（2.5 秒內留著、15 秒內回原位）；外傳頭目圖對話大小對齊、三女神各自外觀
 * 舊版    : r3.446.0  (2026-12-05)　場景自己畫出的人物（G.STAGEHERE() 回傳名字，例如奧丁兩側的芙蕾雅、詩蔻蒂）說話時不再另外生一個
 * 舊版    : r3.292.0  (2026-12-01)　頭目打完後在本圖說話可指定外觀（D.stage）
 *           只有「本圖的頭目」說完話才留在原地，其他頭目圖（如第 2 章的道摩）對話後照常退場；走位不再用 tryMove（擠住時來回抖），最多 1.5 秒到位
 * 舊版    : r3.30.0  (2026-11-16)　r3.30.0：說話者以別名比對（五平＝東村・五平）；同圖已有此人就不另生，路人在畫面外改成走過來
 * 舊版    : r3.27.0  (2026-11-14)
 * 變更    : r3.27.0 夥伴用自身身高比例；已加入／白丸不另外生成；頭目說話後留在原地直到真正開打。
 * 變更    : r3.21.0 新增。對話登場：任何對話開始時，說話者若不在畫面上，就讓他從畫面邊走／跑到主角身旁再說話；
 *           對話結束後退場（接續對話若同一人還在說話則保留）。頭目：站在頭目出場位置；頭目倒下後的台詞站在倒下處。
 *           名稱→圖集：夥伴（PARTY.DEF）、任務 NPC（任務步驟的 u）、委託人立繪（Q.STAT）、頭目（BOSS.DEF 與其 actors）。
 * 依賴    : 05_dialog、20_npc（AMB）、26_boss、49/50_party、53_quest。
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, A = G.ANIM, ST = G.STAGE = { on: [], miss: {} };
  const SKIP = new Set(['蒼真', '', '旁白', '？？？', '眾人', '村人們']);
  let IDX = null;
  function build() { IDX = {};
    const put = (n, v) => { if (n && !IDX[n]) IDX[n] = v; };
    for (const [n, id] of [['小雪', 'xue'], ['阿松', 'matsu'], ['權爺', 'gen'], ['小太', 'kota'], ['鐵心', 'smith']]) if (G.D.npc && G.D.npc[id]) put(n, { k: 'npc', npc: id });
    const PD = G.PARTY && G.PARTY.DEF || {}; for (const id in PD) { const D = PD[id]; if (D && D.name && D.unit) put(D.name, { k: 'pa', id, hk: D.ratio || 1, key: () => D.unit({ id }) }); }
    const S = G.QST && G.QST.STAT || {}; for (const n in S) { const [k, hk, cn, nat] = S[n]; put(n, { k: 'an', key: typeof k === 'function' ? k : () => k, hk, cn, nat }); }
    for (const q of (G.QST && G.QST.L) || []) for (const s of [q.giver, q.after2, ...(q.steps || [])]) if (s && s.u && s.name) put(s.name, { k: 'amb', u: s.u });
    const BD = G.BOSS && G.BOSS.DEF || {}; for (const id in BD) { const d = BD[id]; for (const a of d.actors || []) if (a.name && a.unit) put(a.name, { k: 'an', key: () => a.unit, hk: HK(a.name, Math.min(1.3, a.size || 1.15)), boss: id });
      if (d.name && d.unit) for (const n of String(d.name).split(/[・（(]/)) put(n.trim(), { k: 'an', key: () => d.unit, hk: HK(n.trim(), Math.min(1.3, d.size || 1.2)), boss: id }); }
    for (const n of Object.keys(IDX)) { const m = n.match(/^(.+?)(童子|大將|長兄|王)$/); if (m && m[1].length >= 2) put(m[1], IDX[n]); } }
  /* r3.266.1：頭目非戰鬥時的體型統一（戰後、對話、委託、妖怪村同一個數值，取妖怪村居民的設定）；原本戰後 1.20、村裡 1.10、一般對話 1.00 */
  const CANON = { '鎌鼬長兄': 1.1, '鎌鼬次兄': 1.0, '鎌鼬三弟': 0.95, '河童大將': 1.1, '九尾': 1.1, '雷獸': 1.0, '須佐之男': 1.15, '長壁姬': 1.05, '酒吞童子': 1.15, '綿津見': 1.15, '鬼王': 1.1, '道摩': 1.0 }, HK = (n, v) => CANON[n] || v;
  /* r3.266.0：名稱部分相符只認稱號差（大人、童子、東村・…），不認「部下、兵、使者、副將」——原本「道摩兵／道摩的使者」會被當成道摩本人登場 */
  const SUB = /兵|軍|使|副將|部下|手下|家臣|眾|的|之/, near = (a, b) => { if (a === b) return true; if (a.length < 2 || b.length < 2) return false; const [s, l] = a.length < b.length ? [a, b] : [b, a]; if (!(l.startsWith(s) || l.endsWith(s))) return false; return !SUB.test(l.startsWith(s) ? l.slice(s.length) : l.slice(0, l.length - s.length)); };
  const find = n => { if (!IDX) build(); if (IDX[n]) return IDX[n]; for (const k in IDX) if (near(k, n)) return IDX[k]; return null; };
  /* 本圖的頭目：說話者名稱對上頭目（或其 actors）就用頭目圖集站在出場點 */
  function bossHere(n) { const B = G.BOSS, id = B && B.MAP && B.MAP[SC.id], d = id && B.DEF[id]; if (!d) return null; const hit = s => s && near(s, n);
    const sg = d.stage; if (sg && (!sg.after || sg.after()) && sg.names.some(hit)) return { k: 'an', key: () => sg.unit, hk: sg.hk || 1, cn: sg.cn, nat: 1, boss: id };   /* r3.292.0：頭目打完後在本圖說話時改用指定外觀（九尾＝人形） */
    for (const a of d.actors || []) if (hit(a.name) && a.unit) return { k: 'an', key: () => a.unit, hk: HK(a.name, Math.min(1.3, a.size || 1.15)), boss: id };
    if (String(d.name || '').split(/[・（(]/).some(x => hit(x.trim())) && d.unit) return { k: 'an', key: () => d.unit, hk: HK(n, Math.min(1.3, d.size || 1.2)), boss: id }; return null; }
  const nm = o => o && (o.name || o.label || '');
  const same = (a, b) => G.CAST ? G.CAST.same(a, b) : a === b;   /* r3.30.0：別名視為同一人（五平＝東村・五平） */
  function visible(n) { const { vw } = SC.view ? SC.view() : { vw: 900 }, H = G.H, inV = o => o && Math.abs(o.x - H.x) < vw * 0.6;
    try { if (G.STAGEHERE && G.STAGEHERE().some(k => same(k, n))) return true; } catch (e) {}
    /* r3.484.0：本圖有「場景自己畫的人物」說話點（名牌＝名字，或「名字、名字」「名字的商店」「名字・…」）→ 視為已在場，不另外生（奧丁、芙蕾雅、各外傳常駐人物） */
    try { for (const m of (G.HUB && G.HUB.marks) || []) { if (!m || m.x <= -999 || m.kind !== 'talk' || !m.label) continue; for (const t of String(m.label).split(/[、・]/)) if (t === n || same(t, n) || t.startsWith(n + '的')) return true; } } catch (e) {}
    const here = G.NPC.find(o => same(nm(o), n) && o.x > -999); if (here) { if (!inV(here) && here.amb && !here.shop) { const t = spot(n, {}, ST.on.length); here.x = t[0]; here.y = t[1]; here.alpha = 1; here.st = 'idle'; here.hold = true; here.face = G.H.x < here.x ? -1 : 1; } return true; }   /* r3.30.0：同圖已有此人 → 不另生；路人在畫面外就走過來 */
    const PY = G.PARTY; if (PY && PY.list && PY.list.some(m => { const D = PY.DEF && PY.DEF[m.id]; return D && same(D.name, n) && inV(m); })) return true;
    if (G.E.some(e => e.st !== 'dead' && (e.name === n || e.elite === n || (e.name && e.name.indexOf(n) >= 0)) && inV(e))) return true;
    return false; }
  const clipOf = (u, re) => { const ks = Object.keys(u.act || {}).filter(k => re.test(k)), ok = ks.filter(k => !/arm|baba|missing|shadow|tail|fx|_to_/.test(k)); return (ok.length ? ok : ks).sort((a, b) => a.length - b.length)[0]; };
  /* 目標位置：頭目→頭目出場點／倒下處；其他→主角兩側錯開 */
  function spot(n, f, i) { const H = G.H;
    if (f.boss) { const dead = G.E.find(e => e.bb && (e.name === n || (e.name || '').indexOf(n) >= 0)); if (dead) return [dead.x, dead.y];
      const c = SC.def.nodes && SC.def.nodes.center; if (G.BOSS.MAP && G.BOSS.MAP[SC.id] === f.boss && c) { const vw = SC.view ? SC.view().vw : 900, x = Math.max(H.x - vw * 0.38, Math.min(H.x + vw * 0.38, c[0] + 160)); return (SC.snap && SC.snap(x, H.y, 'walk', 160)) || [x, H.y]; } }   /* 拉進畫面內 */
    const s0 = H.x < SC.def.w / 2 ? 1 : -1, side = i % 2 ? -s0 : s0, x0 = H.x + side * (120 + Math.floor(i / 2) * 70); let x = x0 < 60 || x0 > SC.def.w - 60 ? 2 * H.x - x0 : x0; const y = H.y + (i % 2 ? 16 : -12);
    for (let k = 0; k < 4 && (G.NPC.some(o => o.name && o.x > -999 && Math.abs(o.x - x) < 44 && Math.abs(o.y - y) < 40) || ST.on.some(q => q.t && Math.abs(q.t[0] - x) < 44 && Math.abs(q.t[1] - y) < 40)); k++) x += (x >= H.x ? 1 : -1) * 64;   // r3.41.0：不和已站著的人疊在一起
    return (SC.snap && SC.snap(x, y, 'walk', 160)) || [x, y]; }
  function from(t) { const { vw } = SC.view ? SC.view() : { vw: 900 }, side = t[0] >= G.H.x ? 1 : -1, x = Math.max(30, Math.min(SC.def.w - 30, G.H.x + side * vw * 0.55));
    return (SC.snap && SC.snap(x, t[1], 'walk', 260)) || t; }
  const GHOST = { '劍士的亡魂': 0.55 };
  const RC = {};
  const GDCN = { '兀兒德': 'urd_idle', '薇兒丹蒂': 'ver_idle', '詩蔻蒂': 'sku_idle' }, GDH = { '希格倫': 1.2, '奧斯林': 1.1, '洛基': 1.05, '兀兒德': 1.08, '薇兒丹蒂': 1.04, '詩蔻蒂': 1.1, '窟之鬼王': 1.9 };   // r3.141.0
  const mapBoss = f => !!(f.boss && G.BOSS && G.BOSS.MAP && G.BOSS.MAP[SC.id] === f.boss);
  function enter(n, f, i) { const fb = mapBoss(f), rc = RC[n], back = !fb && rc && rc.sid === SC.id && G.t - rc.t < 900, t = back ? [rc.x, rc.y] : spot(n, fb ? f : {}, i), p0 = fb || back ? t : from(t), sid = SC.id;   /* r3.482.0：15 秒內同一張圖剛下場的人，直接站回原位（不再從畫面邊跑過來） */
    const o = { name: n, stg: 1, sid, boss: fb, t };
    if (f.k === 'amb') { if (!G.AMB) return; G.AMB.add(f.u, t[0], t[1], { name: n, hold: true }).then(a => { if (!a) return; o.a = a; if (!ST.on.includes(o)) { G.AMB.remove(a); return; } a.alpha = GHOST[n] || 1; a.st = 'idle'; a.face = G.H.x < a.x ? -1 : 1; }); ST.on.push(o); return; }
    if (f.k === 'npc') { const a = o.a = { npc: f.npc, name: n, x: p0[0], y: p0[1], face: 1, walking: true, stg: 1 }; G.NPC.push(a); ST.on.push(o); let k = 0;
      const go = () => { if (!ST.on.includes(o) || SC.id !== sid) return; const dx = t[0] - a.x, dy = t[1] - a.y, d = Math.hypot(dx, dy); if (d < 6 || ++k > 220) { a.walking = false; return; } const s = Math.min(d, 4.2); if (k > 90) { a.x = t[0]; a.y = t[1]; } else { a.x += dx / d * s; a.y += dy / d * s; } a.face = Math.sign(dx) || a.face; requestAnimationFrame(go); }; go(); return; }
    const key = f.key && f.key(); if (!key) { ST.miss[n] = 1; return; }
    const a = o.a = { anim: key, hk: f.boss && !fb ? 1 : f.hk || 1, nat: f.nat || 1, name: n, x: p0[0], y: p0[1], face: -1 }; G.NPC.push(a); ST.on.push(o);
    Promise.resolve(A.load(key)).then(u => { if (!u || !u.act) return; a.u = u; if (f.k === 'pa' && G.PARTY && G.PARTY.DEF[f.id]) { const D = G.PARTY.DEF[f.id]; a.hk = D.ratio * (u.refH || 130) / (D.refH({ id: f.id }) || 130); }
      const idle = (f.cn && u.act[f.cn]) || u.act.idle || u.act[clipOf(u, /idle|stand|wait/)] || u.act[Object.keys(u.act)[0]], mv = u.act.run || u.act.walk || u.act[clipOf(u, /run|walk|step/)] || idle;   // r3.56.0：夥伴登場用和戰鬥相同的身高基準（原本用圖集 refH → 變大）
      /* r3.482.0：外傳頭目圖集（b_gd_*）對話登場：三女神各用自己的待機（原本都拿到兀兒德）；身高照實際人形高度對齊主角（原本有的大到頭被切掉、有的偏小） */
      let idl = idle; if (/^b_(gd|ts)_/.test(key)) { const cn = GDCN[n] && u.act[GDCN[n]]; if (cn) idl = cn; let h = 0; for (const q of idl.f) h = Math.max(h, q[3] * (q[8] || 1)); if (h > 0) a.hk = (GDH[n] || 1.05) * (u.refH || 130) / h; }
      if (fb) { a.clip = idl; return; } a.clip = idl === idle ? mv : idl; let k = 0; const go = () => { if (!ST.on.includes(o) || SC.id !== sid) return; const dx = t[0] - a.x, dy = t[1] - a.y, d = Math.hypot(dx, dy);
        if (d < 6 || ++k > 90) { a.x = t[0]; a.y = t[1]; a.clip = idl; return; } const s = Math.min(d, 5); a.x += dx / d * s; a.y += dy / d * s; requestAnimationFrame(go); }; go(); }, () => 0); }
  /* r3.843.0：任務現場（356 S.star）用：把有專屬圖的角色（酒吞、茨木、道摩…）站在指定位置；身高算法和上面登場相同 */
  G.STAGEPUT = function (n, x, y, p) { const f = (G.CAST && G.CAST.unit(n)) || find(n), key = f && f.k !== 'amb' && f.k !== 'npc' && f.key && f.key(); if (!key) return null; const a = Object.assign({ anim: key, hk: f.hk || 1, nat: f.nat || 1, name: n, x, y, face: -1 }, p || {}); G.NPC.push(a);
    Promise.resolve(A.load(key)).then(u => { if (!u || !u.act) return; a.u = u; if (f.k === 'pa' && G.PARTY && G.PARTY.DEF[f.id]) { const D = G.PARTY.DEF[f.id]; a.hk = D.ratio * (u.refH || 130) / (D.refH({ id: f.id }) || 130); }
      a._idle = (f.cn && u.act[f.cn]) || u.act.idle || u.act[clipOf(u, /idle|stand|wait/)] || u.act[Object.keys(u.act)[0]]; a._walk = u.act.walk || u.act.run || u.act[clipOf(u, /walk|run|step/)] || a._idle; a.clip = a._idle; }, () => 0); return a; };
  function leave(o) { ST.on = ST.on.filter(x => x !== o); if (!o.a) return; if (o.a.x > -999) RC[o.name] = { x: o.a.x, y: o.a.y, t: G.t, sid: o.sid }; if (o.a.anim || o.a.npc) G.NPC = G.NPC.filter(x => x !== o.a); else if (G.AMB) G.AMB.remove(o.a); }   /* 借用的路人不會被移除（67_cast） */
  function speakers(list) { const s = []; for (const L of list || []) { if (L && L.choice) for (const c of L.choice) s.push(...speakers(c.then)); else if (L && L.who && !SKIP.has(L.who) && !s.includes(L.who)) s.push(L.who); } return s; }
  const st0 = G.DLG.start; G.DLG.start = function (list, done) {
    try { const ws = speakers(list); for (const o of ST.on.slice()) if (!ws.some(w => same(w, o.name)) || o.sid !== SC.id) leave(o);
      let i = ST.on.length; for (const n of ws) { if (ST.on.some(o => same(o.name, n)) || visible(n)) continue; const f = bossHere(n) || (G.CAST && G.CAST.unit(n)) || find(n); if (!f) { ST.miss[n] = 1; continue; } if (f.k === 'pa' && (f.id === 'shiro' || G.PARTY.list.some(m => m.id === f.id) || (G.PARTY.joined && G.PARTY.joined(f.id)))) continue; enter(n, f, i++); } }
    catch (e) { console.warn('stage', e); }
    return st0.call(this, list, function () { const r = done && done.apply(this, arguments); G.STORY.later(150, () => { if (!G.DLG.list && !G.DLG.active()) for (const o of ST.on.slice()) if (!o.boss) leave(o); });   /* r3.482.0：一段對話完 2.5 秒內接下一段 → 人留著（原本 0.4 秒就退場、下一段又跑進來） */ return r; }); };
  const en0 = SC.enter; SC.enter = function () { for (const o of ST.on.slice()) leave(o); return en0.apply(this, arguments); };
  /* r3.27.0：頭目說完話留在原地，等真正的頭目出現才退場（避免「出現兩次」） */
  const ls0 = G.NPCLIFE.step; let tk = 0; G.NPCLIFE.step = function () { ls0(); if (++tk % 15 || !ST.on.length) return; const up = (G.BOSS && G.BOSS.enc) || G.E.some(e => e.boss && e.st !== 'dead' && e.hp > 0);
    const beat = !!G.SAVE.data.flags['boss_' + SC.id];   // r3.141.0：本圖頭目已打倒 → 說完話就退場
    for (const o of ST.on.slice()) if (o.boss && (up || o.sid !== SC.id || (beat && !G.DLG.active()))) leave(o); };
  /* r3.141.0：說話的人到位才出對話框：登場者還在載入／走位 → 對話框不畫、點擊無效、字不跑（最多 2 秒） */
  let wait = 0, last = new Map();
  const ready = () => { for (const o of ST.on) { const a = o.a; if (!a) return false; if (a.npc) { if (a.walking) return false; continue; } if (a.amb) continue;
      if (!a.u) return false; const p = last.get(a), mv = !p || Math.abs(p[0] - a.x) > 0.5 || Math.abs(p[1] - a.y) > 0.5; last.set(a, [a.x, a.y]); if (mv) return false; } return true; };
  const D = G.DLG, ds0 = D.start; D.start = function () { const r = ds0.apply(this, arguments); last = new Map(); wait = ST.on.length ? 120 : 0; return r; };
  const dst0 = D.step, dt0 = D.tap, dd0 = D.draw;
  D.step = function () { if (wait && (--wait <= 0 || ready())) wait = 0; if (wait) return; return dst0.apply(this, arguments); };
  D.tap = function () { if (wait) return; return dt0.apply(this, arguments); };
  D.draw = function () { if (wait) return; return dd0.apply(this, arguments); };
  ST.build = build; ST.find = n => (G.CAST && G.CAST.unit(n)) || find(n);
})();
