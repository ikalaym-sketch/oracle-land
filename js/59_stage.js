/* ==========================================================================
 * 神諭之地 重製版 — 59_stage.js
 * Version : r3.870.0  (2026-12-30)　日夜輪替 20 分鐘一輪；人物邊緣光與腳底陰影；雲影與陽光光束；對話時名牌收起、旁人稍暗；秘傳的月亮太陽不再灰掉、換手繪滿月；室內不起霧
 * 舊版    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.844.0  (2026-12-25)　任務改版第一批（第 1、2、8、9 章、東村）與第二批（地圖上的妖怪、變異的人和劍豪、整條路堵住、千代丸和鈴）
 * 舊版    : r3.490.0  (2026-12-01)　窟之鬼王對話改用自己的圖（不再借本篇鬼王）
 * 舊版    : r3.484.0  (2026-12-01)　外傳兌換店改商店頁；場景人物對話不再多生一個；世界樹詩蔻蒂通關後撤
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
    { const U = (G.NPCD && G.NPCD.UNIT) || {}; for (const u in U) if (!/^n_a_/.test(u) && U[u][0]) put(U[u][0], { k: 'amb', u }); }   /* 城鎮的住戶：說話時用他自己的圖（原本沒查，臨時補的人會變成挑夫） */
    for (const n of Object.keys(IDX)) { const m = n.match(/^(.+?)(童子|大將|長兄|王)$/); if (m && m[1].length >= 2) put(m[1], IDX[n]); } }
  /* r3.266.1：頭目非戰鬥時的體型統一（戰後、對話、委託、妖怪村同一個數值，取妖怪村居民的設定）；原本戰後 1.20、村裡 1.10、一般對話 1.00 */
  const CANON = { '鎌鼬長兄': 1.1, '鎌鼬次兄': 1.0, '鎌鼬三弟': 0.95, '河童大將': 1.1, '九尾': 1.1, '雷獸': 1.0, '須佐之男': 1.15, '長壁姬': 1.05, '酒吞童子': 1.15, '綿津見': 1.15, '鬼王': 1.1, '道摩': 1.0 }, HK = (n, v) => CANON[n] || v;
  /* r3.266.0：名稱部分相符只認稱號差（大人、童子、東村・…），不認「部下、兵、使者、副將」——原本「道摩兵／道摩的使者」會被當成道摩本人登場 */
  const SUB = /兵|軍|使|副將|部下|手下|家臣|眾|的|之|^郎$|^娘$|^爺$|^婆$/,   /* 小太郎不是小太 */ near = (a, b) => { if (a === b) return true; if (a.length < 2 || b.length < 2) return false; const [s, l] = a.length < b.length ? [a, b] : [b, a]; if (!(l.startsWith(s) || l.endsWith(s))) return false; return !SUB.test(l.startsWith(s) ? l.slice(s.length) : l.slice(0, l.length - s.length)); };
  const find = n => { if (!IDX) build(); if (IDX[n]) return IDX[n]; for (const k in IDX) if (near(k, n)) return IDX[k]; return null; };
  /* 本圖的頭目：說話者名稱對上頭目（或其 actors）就用頭目圖集站在出場點 */
  function bossHere(n) { const B = G.BOSS, id = B && B.MAP && B.MAP[SC.id], d = id && B.DEF[id]; if (!d) return null; const hit = s => s && near(s, n);
    const sg = d.stage; if (sg && (!sg.after || sg.after()) && sg.names.some(hit)) return { k: 'an', key: () => sg.unit, hk: sg.hk || 1, cn: sg.cn, nat: 1, boss: id };   /* r3.292.0：頭目打完後在本圖說話時改用指定外觀（九尾＝人形） */
    for (const a of d.actors || []) if (hit(a.name) && a.unit) return { k: 'an', key: () => a.unit, hk: HK(a.name, Math.min(1.3, a.size || 1.15)), boss: id };
    if (String(d.name || '').split(/[・（(]/).some(x => hit(x.trim())) && d.unit) return { k: 'an', key: () => d.unit, hk: HK(n, Math.min(1.3, d.size || 1.2)), boss: id }; return null; }
  ST.isBoss = n => { try { return !!bossHere(n); } catch (e) { return false; } };   /* 這個名字就是這張圖的頭目本人嗎（18 頭目復活用） */
  const nm = o => o && (o.name || o.label || o._as || '');   /* _as＝戲裡沒寫名字、其實就是住在這裡的那個人（356） */
  const same = (a, b) => G.CAST ? G.CAST.same(a, b) : a === b;   /* r3.30.0：別名視為同一人（五平＝東村・五平） */
  function visible(n) { const { vw } = SC.view ? SC.view() : { vw: 900 }, H = G.H, inV = o => o && Math.abs(o.x - H.x) < vw * 0.6;
    /* 剛才附近有妖怪、先躲開的人：輪到他說話就回來（原本只有頭像在說）。要排在最前面：有名牌的人（鐵藏）下一行就當成在場、直接回去了 */
    for (const o of G.NPC) if (o && o.evOff && o.x > -999 && same(nm(o), n)) { o.evOff = 0; if (o.hold0 !== undefined) o.hold = o.hold0; }
    try { if (G.STAGEHERE && G.STAGEHERE().some(k => same(k, n))) return true; } catch (e) {}
    /* r3.484.0：本圖有「場景自己畫的人物」說話點（名牌＝名字，或「名字、名字」「名字的商店」「名字・…」）→ 視為已在場，不另外生（奧丁、芙蕾雅、各外傳常駐人物） */
    try { for (const m of (G.HUB && G.HUB.marks) || []) { if (!m || m.x <= -999 || m.kind !== 'talk' || !m.label) continue; for (const t of String(m.label).split(/[、・]/)) if (t === n || same(t, n) || t.startsWith(n + '的')) return true; } } catch (e) {}
    const here = G.NPC.find(o => same(nm(o), n) && o.x > -999); if (here) { if (!inV(here) && here.amb && !here.shop) { const t = spot(n, {}, ST.on.length); here.x = t[0]; here.y = t[1]; here.alpha = 1; here.st = 'idle'; here.hold = true; here.face = G.H.x < here.x ? -1 : 1; } return true; }   /* r3.30.0：同圖已有此人 → 不另生；路人在畫面外就走過來 */
    const PY = G.PARTY; if (PY && PY.list && PY.list.some(m => { const D = PY.DEF && PY.DEF[m.id]; return D && same(D.name, n) && inV(m); })) return true;
    if (G.E.some(e => e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && (isHe(e, n) || (e.name && e.name.indexOf(n) >= 0)))) return true;   /* 已經在場上打了：說話的就是他，不再放一個 */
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
  /* 一群人的名字＝每一個人 */
  const GROUP = { '鎌鼬三兄弟': ['鎌鼬長兄', '鎌鼬次兄', '鎌鼬三弟'] }, TRIO = GROUP['鎌鼬三兄弟'];
  /* 同一個人的兩種樣子：新的樣子出現，舊的在同一個位置收掉 */
  const FORM = [['莉莉安', '芙蕾雅']];
  const GHOST = { '劍士的亡魂': 0.55 };
  const RC = {};
  const GDCN = { '兀兒德': 'urd_idle', '薇兒丹蒂': 'ver_idle', '詩蔻蒂': 'sku_idle' }, GDH = { '希格倫': 1.2, '奧斯林': 1.1, '洛基': 1.05, '兀兒德': 1.08, '薇兒丹蒂': 1.04, '詩蔻蒂': 1.1, '窟之鬼王': 1.9 };   // r3.141.0
  const mapBoss = f => !!(f.boss && G.BOSS && G.BOSS.MAP && G.BOSS.MAP[SC.id] === f.boss);
  /* o.at＝直接站在這裡（變身）；o.mid＝對話中途才登場：從旁邊走兩步、淡入，不讓對話停下來等 */
  const fadeIn = a => { let k = 0; const g = () => { a.alpha = Math.min(1, ++k / 16); if (k < 16) requestAnimationFrame(g); }; a.alpha = 0; g(); };
  function enter(n, f, i, op) { op = op || {}; const fb = mapBoss(f), rc = RC[n], back = !fb && !op.at && rc && rc.sid === SC.id && G.t - rc.t < 900, t = op.at || (back ? [rc.x, rc.y] : spot(n, fb ? f : {}, i)), sd0 = t[0] >= G.H.x ? 1 : -1, p0 = fb || back || op.at ? t : op.mid ? ((SC.snap && SC.snap(t[0] + sd0 * 70, t[1], 'walk', 60)) || t) : from(t), sid = SC.id;   /* r3.482.0：15 秒內同一張圖剛下場的人，直接站回原位（不再從畫面邊跑過來） */
    const o = { name: n, stg: 1, sid, boss: fb, t, mid: op.mid, _up: 0 };
    if (f.k === 'amb') { if (!G.AMB) return; G.AMB.add(f.u, t[0], t[1], { name: n, hold: true }).then(a => { if (!a) return; o.a = a; if (!ST.on.includes(o)) { G.AMB.remove(a); return; } a._spk = 1; const nw = a.qnew && !(a._ref > 1);   /* 本來就站在這裡的人不重新淡入 */ if (op.mid && nw && !GHOST[n]) fadeIn(a); else a.alpha = GHOST[n] || 1; a.st = 'idle'; a.face = G.H.x < a.x ? -1 : 1; }); ST.on.push(o); return; }
    if (f.k === 'npc') { const a = o.a = { npc: f.npc, name: n, x: p0[0], y: p0[1], face: 1, walking: true, stg: 1, _spk: 1 }; G.NPC.push(a); ST.on.push(o); let k = 0;
      const go = () => { if (!ST.on.includes(o) || SC.id !== sid) return; const dx = t[0] - a.x, dy = t[1] - a.y, d = Math.hypot(dx, dy); if (d < 6 || ++k > 220) { a.walking = false; return; } const s = Math.min(d, 4.2); if (k > 90) { a.x = t[0]; a.y = t[1]; } else { a.x += dx / d * s; a.y += dy / d * s; } a.face = Math.sign(dx) || a.face; requestAnimationFrame(go); }; go(); return; }
    const key = f.key && f.key(); if (!key) { ST.miss[n] = 1; return; }
    const a = o.a = { anim: key, hk: f.boss && !fb ? 1 : f.hk || 1, nat: f.nat || 1, name: n, x: p0[0], y: p0[1], face: -1, _spk: 1 }; if (op.mid) fadeIn(a); G.NPC.push(a); ST.on.push(o);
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
  function leave(o) { ST.on = ST.on.filter(x => x !== o); if (!o.a) return; if (o.a.x > -999) RC[o.name] = { x: o.a.x, y: o.a.y, t: G.t, sid: o.sid }; if (o.a.anim || o.a.npc) G.NPC = G.NPC.filter(x => x !== o.a); else if (G.AMB) { if (!o.a.qnew || o.a._ref > 1) o.a._spk = 0; G.AMB.remove(o.a); } }   /* 借用的路人不會被移除（67_cast） */
  function speakers(list) { const s = []; for (const L of list || []) { if (L && L.choice) for (const c of L.choice) s.push(...speakers(c.then)); else if (L && L.who && !SKIP.has(L.who) && !s.includes(L.who)) s.push(L.who); } return s; }
  /* 誰一開始就在場：第一段旁白（或選項）以前說過話的人；台詞一開頭寫著「（走進來）」這類動作的，輪到他說話才登場。
   * 其他人說到他才走出來（原本第一句就把整段會說話的人全放上來，還沒登場的人先站在那裡） */
  const COME = /^（[^）]*(走進|走來|走過來|走出|跑|衝|趕來|落在|落下|跳|飛|推開|探出|出現|現身|爬|進來|過來|回來|冒出|浮|降)/;
  function opening(list) { const out = []; let said = 0; for (const L of list || []) { if (!L) continue; if (L.choice) break; if (!L.text) continue; if (!L.who) { if (said) break; continue; } said = 1; if (SKIP.has(L.who) || out.includes(L.who)) continue; if (COME.test(L.text)) { if (out.length || ST.on.length) continue; } out.push(L.who); } return out; }
  const joined = f => f.k === 'pa' && ((f.id === 'shiro' && SC.id !== 'hub_shrine') || G.PARTY.list.some(m => m.id === f.id) || (f.id !== 'shiro' && G.PARTY.joined && G.PARTY.joined(f.id)));   /* 白丸沒跟來、人在神社：在神社說話就走出來 */
  /* 外傳的隊伍台詞：沒帶夥伴時原本固定由白丸說；破關後白丸也離隊回神社，變成人不在、只有半身像在說。
   * 白丸在隊伍裡或人在神社 → 照樣由他說；都不在 → 誰都能說的句子換一直跟在旁邊的小雪說（暴雨結局她不在 → 蒼真），只有白丸會說的句子不出現（各外傳檔自己判斷） */
  G.SOLOWHO = () => { const f = G.SAVE.data.flags || {}; return f.ending === 'storm' && !f.endBreak ? '蒼真' : '小雪'; };
  G.DOGHERE = () => { const P = G.PARTY; return SC.id === 'hub_shrine' || !!P && ((P.list || []).some(m => m.id === 'shiro') || ((P.slots && P.slots()) || []).includes('shiro')); };
  const drop = a => { G.NPC = G.NPC.filter(x => x !== a); if (G.AMB) G.AMB.list = G.AMB.list.filter(x => x !== a); };
  function ensure(n, mid) { if (GROUP[n]) return GROUP[n].forEach(k => ensure(k, mid)); if (SKIP.has(n) || ST.on.some(o => same(o.name, n))) return;
    const pr = FORM.find(p => p.includes(n)), old = pr && pr.find(k => k !== n), oo = old && ST.on.find(o => o.name === old && o.a), on = oo ? oo.a : old && G.NPC.find(o => o.name === old && o.x > -999);
    if (visible(n)) { if (oo) leave(oo); return; }
    const f = bossHere(n) || (G.CAST && G.CAST.unit(n)) || find(n); if (!f) { ST.miss[n] = 1; return; } if (joined(f)) return;
    enter(n, f, ST.on.length, { mid, at: on ? [on.x, on.y] : null }); if (oo) ST.on = ST.on.filter(x => x !== oo); if (on) drop(on); }
  /* 先把等一下才登場的人的圖載好 */
  const preload = ws => { for (const n of ws.flatMap(n => GROUP[n] || [n])) try { const f = (G.CAST && G.CAST.unit(n)) || find(n); if (!f) continue; if (f.k === 'amb') A.load(f.u).catch(() => {}); else if (f.key) { const k = f.key(); if (k) A.load(k).catch(() => {}); } } catch (x) {} };
  let curL = null;
  const st0 = G.DLG.start; G.DLG.start = function (list, done) { curL = null;
    try { const ws = speakers(list).flatMap(n => GROUP[n] || [n]); if (ws.filter(n => TRIO.includes(n)).length > 1) ST.trio = 1; else ST.trio = 0;
      for (const o of ST.on.slice()) if (!(ws.some(w => same(w, o.name)) || (ST.trio && TRIO.includes(o.name))) || o.sid !== SC.id) leave(o); preload(ws); for (const n of opening(list)) ensure(n, 0); if (ST.trio && opening(list).some(n => TRIO.includes(n))) TRIO.forEach(n => ensure(n, 0)); }
    catch (e) { console.warn('stage', e); }
    return st0.call(this, list, function () { const r = done && done.apply(this, arguments); G.STORY.later(150, () => { if (!G.DLG.list && !G.DLG.active()) for (const o of ST.on.slice()) if (!o.boss) leave(o); });   /* r3.482.0：一段對話完 2.5 秒內接下一段 → 人留著（原本 0.4 秒就退場、下一段又跑進來） */ return r; }); };
  /* 換到新的一句：輪到誰說話，誰就登場；旁白的下一句是還沒上場的人，旁白時就先走出來 */
  const GO = /^[^，。沒]{0,16}(散去|消失|不見了|離去|離開了|走遠了?|飛走|退去|散了)/; let bye = [];   /* 旁白說他走了 → 念完這一句就退場 */
  /* 聽的人看向說話的人：隊伍裡的夥伴、這段話上場站著的人；主角在演出、過場時不動 */
  const turn = () => { const sp = SC.speaker && SC.speaker(); if (!sp || !(sp.x > -900)) return; const f = o => { if (o !== sp && Math.abs(sp.x - o.x) > 16 && Math.abs(sp.x - o.x) < 700) o.face = sp.x < o.x ? -1 : 1; }; for (const m of (G.PARTY && G.PARTY.list) || []) if (m.st !== 'down' && m.x > -900) f(m); for (const o of ST.on) if (o.a && !o.boss && o.a.x > -900 && o.a.st !== 'walk' && !o.a.lock) f(o.a); if (!G.STORY.cut && !(G.QSTAGE && G.QSTAGE.Z) && !G.H.act) f(G.H); };
  function onLine() { const D = G.DLG, L = D.list && D.list[D.i]; if (!L || L === curL) return; curL = L; if (L.who) turn(); for (const o of bye) if (ST.on.includes(o)) leave(o); bye = []; if (L.text && !L.who) for (const o of ST.on) { const i = L.text.indexOf(o.name); if (i >= 0 && GO.test(L.text.slice(i + o.name.length).replace(/^[^，]{0,4}化成[^，]*，/, ''))) bye.push(o); } let w = L.text && L.who; if (L.text && !L.who) for (let i = D.i + 1; i < D.list.length; i++) { const q = D.list[i]; if (!q || q.choice) break; if (q.text && q.who) { if (L.text.includes(q.who) || i === D.i + 1) w = q.who; break; } if (q.text) break; }
    if (!w) return; ensure(w, 1); if (ST.trio && TRIO.includes(w)) TRIO.forEach(n => ensure(n, 1)); }
  /* 交接：說話的和打鬥的（或入隊後跟著走的）是同一個人 → 打鬥的一出來，說話的就在同一刻、同一個位置收掉；只說話的人，開打時退場 */
  const isHe = (e, n) => { if ([e.name, e.elite].some(k => k && same(k, n))) return true; const k9 = n9(n); if (k9 && (k9 === 'e_' + e.type || (k9 === e.unit && e.enc && e.enc.units.length === 1))) return true;   /* 名字不同、圖是同一個人（牛若丸＝源義經） */ const B = G.BOSS && G.BOSS.enc; return !!(B && B.units && B.units.includes(e) && String(B.name || (G.BOSS.DEF[B.id] || {}).name || '').split(/[・（(]/).some(x => same(x.trim(), n))); }, n9 = n => { const f = (G.CAST && G.CAST.unit(n)) || find(n); return (f && f.key && f.key()) || ''; };
  function hand() { const P = (G.PARTY && G.PARTY.list) || [];
    /* 入隊：跟隨的出現時，直接從說話的那個位置接著走 */
    for (const m of P) { const D = G.PARTY.DEF[m.id]; if (!D || !m.r || m._hd === SC.id) continue; const o = ST.on.find(o => o.a && same(o.name, D.name)), a = o ? o.a : m._jn && G.t - m._jn < 240 && G.NPC.find(n => n.name && n.x > -900 && !n.fer && same(n.name, D.name)); if (!a) continue; m._hd = SC.id; m.x = a.x; m.y = a.y; if (a.face) m.face = a.face; if (o) leave(o); else drop(a); }
    if (!ST.on.length || G.DLG.active()) return; const B = G.BOSS && G.BOSS.enc, U = (B && !B.done && B.units) || [], L = [...new Set(G.E.concat(U))].filter(e => e && !e.ally && !e.train && e.st !== 'dead' && e.hp > 0);
    for (const o of ST.on.slice()) { const a = o.a, e = a && a.x > -900 && L.find(e => isHe(e, o.name)); if (!e) continue; const big = (e.ratio || 1) > 1.6 || (B && U.includes(e) && ((G.BOSS.DEF[B.id] || {}).size || 1) > 1.6);
      if (!big && !e._hd) { e._hd = 1; const q = (SC.snap && SC.snap(a.x, a.y, 'walk', 120)) || [a.x, a.y]; e.x = q[0]; e.y = q[1]; e.face = G.H.x < e.x ? -1 : 1; } if (e.delay > 0) e.delay = 0; if (e.alpha !== undefined) e.alpha = 1; e.cd = Math.max(e.cd || 0, 60); leave(o); }
    if (L.some(e => (e.qid || e.boss || e.bb || e._qstg || e.hwq || e.elite) && !(e.delay > 0))) for (const o of ST.on.slice()) if (!o.boss) leave(o); }
  /* 每格（對話中也跑，09_main）；沒人管的說話者（別的系統把名單收起來又放回去）一律收掉 */
  let ot = 0; ST.tick = () => { try { if (G.DLG.active()) { onLine(); for (const n of (G.AMB && G.AMB.list) || []) if (n.alpha < 1 && n._fa === n.alpha) n.alpha = n._fa = Math.min(1, n.alpha + 0.08); }   /* 對話中才登場的人：淡入照樣走完（路人的淡入在對話中會停住，人是透明的）；別人另外設過透明度的（亡魂）不動 */ hand(); if (++ot % 15 === 0) for (const n of G.NPC.slice()) if (n && n._spk && !ST.on.some(o => o.a === n)) { if (n.amb && !n.qnew) n._spk = 0; else drop(n); } } catch (x) { console.warn('stage tick', x); } };
  ST.clear = () => { for (const o of ST.on.slice()) leave(o); };
  /* 夥伴就在隊伍裡：標記要他站在哪裡說話，就由他本人走過去等，不另外放一個 */
  ST.lead = (name, x, y, live) => { const P = ((G.PARTY && G.PARTY.list) || []).find(m => { const D = G.PARTY.DEF[m.id]; return D && same(D.name, name) && m.st !== 'down'; }); if (!P) return null;
    const f = P.led = () => { if (!live() || SC.id !== sid) { if (P.led === f) P.led = null; return false; } if (Math.hypot(G.H.x - x, (G.H.y - y) * 1.4) > 460) return false; const dx = x - P.x, dy = y - P.y, d = Math.hypot(dx, dy); if (d < 4) { if (Math.abs(G.H.x - P.x) > 6) P.face = G.H.x < P.x ? -1 : 1; return 0; } const v = Math.min(d, 2.6 * SC.depth(P.y)); P.x += dx / d * v; P.y += dy / d * v; if (Math.abs(dx) > 4) P.face = Math.sign(dx); return 1; }, sid = SC.id; return P; };
  const en0 = SC.enter; SC.enter = function () { for (const o of ST.on.slice()) leave(o); return en0.apply(this, arguments); };
  /* r3.27.0：頭目說完話留在原地，等真正的頭目出現才退場（避免「出現兩次」） */
  const ls0 = G.NPCLIFE.step; let tk = 0; G.NPCLIFE.step = function () { ls0(); if (++tk % 15 || !ST.on.length) return; const up = (G.BOSS && G.BOSS.enc) || G.E.some(e => e.boss && e.st !== 'dead' && e.hp > 0);
    const beat = !!G.SAVE.data.flags['boss_' + SC.id];   // r3.141.0：本圖頭目已打倒 → 說完話就退場
    for (const o of ST.on.slice()) if (o.boss && (o.sid !== SC.id || (beat && !G.DLG.active()) || (up && !G.DLG.active() && ++o._up > 8))) leave(o); };   /* 正常由 hand() 交接；頭目開打 2 秒後還對不上名字的也收掉 */
  /* r3.141.0：說話的人到位才出對話框：登場者還在載入／走位 → 對話框不畫、點擊無效、字不跑（最多 2 秒） */
  let wait = 0, last = new Map();
  const ready = () => { for (const o of ST.on) { if (o.mid) continue; const a = o.a; if (!a) return false; if (a.npc) { if (a.walking) return false; continue; } if (a.amb) continue;
      if (!a.u) return false; const p = last.get(a), mv = !p || Math.abs(p[0] - a.x) > 0.5 || Math.abs(p[1] - a.y) > 0.5; last.set(a, [a.x, a.y]); if (mv) return false; } return true; };
  const D = G.DLG, ds0 = D.start; D.start = function () { const r = ds0.apply(this, arguments); last = new Map(); wait = ST.on.length ? 120 : 0; return r; };
  const dst0 = D.step, dt0 = D.tap, dd0 = D.draw;
  D.step = function () { if (wait && (--wait <= 0 || ready())) wait = 0; if (wait) return; return dst0.apply(this, arguments); };
  D.tap = function () { if (wait) return; return dt0.apply(this, arguments); };
  D.draw = function () { if (wait) return; return dd0.apply(this, arguments); };
  ST.GROUP = GROUP; ST.build = build; ST.find = n => (G.CAST && G.CAST.unit(n)) || find(n);
})();
