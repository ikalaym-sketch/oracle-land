/* ==========================================================================
 * 檔案    : js/334_dojo_quest.js
 * 版本    : r3.875.0  (2026-12-31)　所有地圖屋簷滴水、室內不再下雨；攻寨守軍看到人就動；道場升段改成只看任務（新增 8 件）、第一次見面重做、劍豪來訪有事做；稱呼修正；怪物分配、第 5 章鬼王加大；河岸町小路
 * 舊版    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.850.0  (2026-12-26)　道場師父親自傳授：入門與每次升段有對話、示範、當場練習；12 招與招式等級改看段位；熟練度提示修正；定時世界頭目關閉
 * 說明    : 一、任務走既有任務系統（53_quest）：任務頁、指引箭頭、主線／支線分類照舊；委託人不在地圖上另生，改由道場裡的弟子／師範對話選單「委託」接（頭上金色「！」）。
 *           二、同行：buddy＝一個人、crew＝好幾個人（三人一起的任務、第 1 章初次見面）——在任務地圖上跟著主角打（不會受傷、不擋路）。
 *               D4 新八被圍在後山（站著發抖，不參戰）；M3 鐵藏用封務眾頭目圖，打到三成撤退。
 *           三、升段條件（DJ.req）＝只看道場任務，劍豪不算在內（r3.875.0）：
 *               初段←D1、D2、E1；二段←D4、E2、E3；三段←D5、D3、E4；四段←D7、D6、E5；五段←M1、M2、E6、E7；免許皆傳←E8、M3＋第 11 章結束。
 *               每件任務有 c＝主線走到第幾章才會有人來找（不會叫人去還沒開的地方）；段位比較高的舊存檔也接得到新任務。
 *           四、測試頁：道場任務全部完成／任務重置／解鎖到目前段位。
 * 存檔    : 沿用 save.qs[dj_d1…dj_m3、dj_e1…dj_e8]（任務系統）；不新增欄位
 * 依賴    : 332_dojo、333_dojo_map（DJ.CAST、對話選單）、53_quest、26_boss＋178_fumu2（fumu_tetsuzo）、87_story2（友軍繪製）
 * ========================================================================== */
'use strict';
(function () {
  const DJ = G.DOJO, Q = G.QST, SC = G.SC, H = G.H, B = G.BOSS; if (!DJ || !Q || !Q.add) return;
  const say = (who, text, pid) => pid ? { who, text, pid } : { who, text }, nar = t => say('', t), 蒼 = t => say('蒼真', t), act = fn => ({ do: fn }), W = (n, pid) => t => say(n, t, pid);
  const st = () => DJ.st(), HH = () => G.HERO_H, DM = 'T_dojo', 塚 = W('鬼塚'), 千 = W('千鶴'), 新 = W('新八'), 堅 = W('堅田');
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
  const grave = (q, nx) => { const L0 = q.steps[0].lines; if (!G.QSTAGE) return G.DLG.start(L0, nx); G.QSTAGE.scene({ q, done: nx, quiet: false }, S => { S.here('玄齋', '嶽山玄齋'); S.fade(() => { S.prop(OBJ('sword_grave'), 836, 470, { wk: 0.75 }); H.x = 740; H.y = 560; H.face = 1; S.cam(800, 500); if (bud) { bud.x = 900; bud.y = 540; bud.face = -1; } }, () => S.later(20, () => { S.prop(OBJ('sake_jar'), 884, 476, { wk: 0.3 }); S.fx('x2_core', 'fx_dust', { x: 884, y: 476, size: 50, by: 'w', tpf: 3, a: 0.6 }); S.later(20, () => S.say(L0, () => { S.cam(); S.end(); })); })); }); };
  /* 古都夜街：先跟著鐵藏的手下，找到小頭目；太近他會回頭，太遠會跟丟 */
  const tail = (q, nx) => { const L0 = q.steps[0].lines; if (!G.QSTAGE) return G.DLG.start(L0, nx); G.QSTAGE.scene({ q, done: nx, quiet: false }, S => { S.here('手下', '源太', '舊門生'); const P0 = [320, 690]; G.DLG.start(L0, () => { const n = S.pet('ashigun', P0[0], P0[1], 1, { face: 1 }), 手 = t => say('foe_man|手下', t); H.x = 150; H.y = 730; H.face = 1; let seen = 0, run = null; const go = () => { let far = 0; run = S.lead(n, [[560, 660, 50], [760, 750, 60], [980, 690, 50], [1220, 640]], { spd: 1.15, near: 2.1, far: 7.5, onNear: () => { n.face = H.x < n.x ? -1 : 1; if (!seen++) S.say([手('（邊走邊回頭）……誰？')]); else G.UI.toast('太近了，會被發現'); }, onFar: () => { far++; run.stop(); S.fade(() => { n.x = P0[0]; n.y = P0[1]; n.face = 1; n._far = 0; H.x = 150; H.y = 730; H.face = 1; }, () => S.say([蒼('……回剛才的巷口等。他還會再出來。')], go)); } }, () => { const b = S.pet('fuka_ashigaru', 1330, 650, 1.05, { face: -1 }); n.act = 'idle'; S.cam(1200, 640); S.later(30, () => S.say([手('源太大哥，那個老頭子還是不出門。'), say('源太', '那就再打一個。打到他出來。'), 蒼('不用等他了。')], () => { S.cam(); S.drop(n); S.drop(b); S.end(); })); }); }; G.UI.banner('跟著他', '保持一段距離'); go(); }); }); };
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
      let on = 0; for (const [m, x, y] of mv) { const dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy); if (d < 4) continue; on = 1; const s = Math.min(d, 6); m.x += dx / d * s; m.y += dy / d * s; } if (!on || mv.t++ > 34) return cb(); G.STORY.later(1, go); }; go(); }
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
  function NEWQ() { const 伯 = W('看田的老伯', 'mohei'), 嬸 = W('種田的大嬸', 'farm_wife'), 農 = W('農婦', 'farm_wife'), 老 = W('擦刀的老人', 'old_man'), 蓮 = W('蓮太', 'renta'), 娘 = W('茶屋老闆娘', 'landlady'), 漁 = W('漁夫', 'res_fisher_jp'), 狸 = W('化狸', 'tk_baketanuki'); return [
    { id: 'dj_e1', by: 'onizuka', r: 0, c: 1, gone: ['onizuka'], title: '道場・竹子比他硬', desc: '鬼塚在竹林舊社旁邊找到一根很粗的竹子，說今天一定要劈斷它。',
      lines: [塚('蒼真！我找到練刀的好地方了！竹林舊社旁邊，有一根比我手臂還粗的竹子！'), 千('他昨天劈了一整天，一根都沒斷。'), 塚('今天一定會斷！我先過去，你等一下來看！'), 堅('……你跟去看著。別讓他把人家的社也劈了。')],
      steps: [scn('W_R01_04', '到竹林舊社看鬼塚劈竹子', S => { pre9('bamboo', 'kodama'); const P = [470, 610], B = S.prop(OBJ('dry_bamboo'), P[0] + 58, P[1] - 6, { wk: 1.75 }), [o] = troop(S, [['onizuka', P[0], P[1], { home: P, hf: 1, pose: 'guard', dmg: 0.8 }]]); let stuck = 1; S.every(() => { B.jit = stuck && S.t % 80 < 26 ? Math.sin(S.t) * 2 : 0; if (stuck) o.x = P[0] - (S.t % 80 < 26 ? 4 : 0); });
          come(S, P[0], P[1], 3, () => { S.cam(P[0] + 20, P[1] - 50); S.say([nar('（鬼塚兩隻手抓著木刀，整個人往後仰。木刀卡在竹子裡。）'), 塚('蒼真！你來得正好！……拔不出來。'), 蒼('什麼時候卡住的？'), 塚('第一下。'), nar('（竹林忽然沙沙地響。旁邊的竹子，一根一根轉了過來。）'), 塚('……蒼真，竹子會自己動嗎？'), 蒼('不會。你繼續拔，牠們我來。')], () => { S.cam();
            at9(S, { 25: () => say2(o, '動了！動了一點點！'), 55: () => say2(o, '再一下！連腳也用上！'), 82: () => say2(o, '快了快了快了！') });
            S.guard(Object.assign({}, PLAIN, { who: body(o, '鬼塚'), title: '鬼塚的木刀卡住了', sub: '別讓竹精打到他', barLabel: '拔刀', hitDmg: 5, dur: 32, foes: ['bamboo', 'kodama'], maxN: 4, dist: 320, lines: { start: '我、我再拔一下！', hit: '好痛！不要打我屁股！', near: '竹精靠近鬼塚了' }, failTitle: '鬼塚被趕跑了' }), () => { stuck = 0; B.jit = 0; go9(o, P[0] - 70, P[1] + 8, () => { pose(o, 'hurt', 1); S.fx('x2_core', 'fx_dust', { x: o.x, y: o.y, size: HH() * 1.2, by: 'w', tpf: 3 });
              S.later(34, () => { pose(o); S.say([nar('（啵的一聲，木刀拔出來了。鬼塚往後翻了兩圈。）'), 塚('出來了！哈哈哈哈！'), nar('（那根粗竹子抖了抖，慢慢轉過身。上面有一張很生氣的臉。）'), 塚('……蒼真。我劈了一整天的，好像不是竹子。')], () => { S.smoke(B.x, B.y, 1.8); S.drop(B); let old = null;
                S.drive('劈錯了', '打到牠們消氣為止', [{ t: 'bamboo', k: 1.7, hp: 5, at: [B.x, B.y + 6] }, { t: 'bamboo', n: 2 }, { t: 'kodama', n: 2 }], () => { const T = old || { x: P[0] + 90, y: P[1] }; go9(o, T.x - 84, T.y + 6, () => { o.face = 1; pose(o, 'bow', 1); S.cam(T.x - 30, T.y - 50);
                  S.say([塚('對不起！！我真的以為你是竹子！'), nar('（老竹精彎下腰，看了他很久。然後從自己身上折下一小枝，放在地上。）'), 塚('……要給我的？'), 蒼('牠說，要練就拿這個練，別再劈牠了。'), 塚('好！我每天練！')], () => { pose(o); S.cam(); if (old) S.off2(old, 1); S.later(80, () => S.end()); }); }); }, { each: (n, e) => { if (e._k0 > 1.5) old = n; S.later(26, () => { n.act = 'idle'; if (n !== old) S.off2(n); }); } }); }); }); }, 6); }); }); }); })],
      after: [塚('堅田師兄說，出刀之前，要先想好怎麼收刀。'), 塚('他說他早就跟我講過了。……我那時候在想午餐。')] },
    { id: 'dj_e2', by: 'chizuru', r: 1, c: 1, gone: ['chizuru'], title: '道場・水不流了', desc: '水車工坊的水道被堵住，田裡快乾了。千鶴說她要去清。',
      lines: [千('水車工坊那邊，水道堵住了。田裡沒有水，村裡的人來找我們幫忙。'), 塚('清水溝？那又不是我們的事。'), 千('沒有水，秋天就沒有飯。你可以不吃。'), 塚('……我去拿鏟子。'), 千('不用。你會把水溝挖成河。……蒼真，你跟我去。')],
      steps: [scn('W_R01_02', '到水車工坊清水道', S => { pre9('tesso', 'b_kappa'); const P = [1212, 426], LG = [[1176, 408, 0.9, 0.05], [1222, 416, 1.0, -0.08], [1262, 408, 0.85, 0.12]].map(([x, y, k, a]) => S.prop(OBJ('drift_log'), x, y, { wk: k, rot: a })), mud = S.prop(OBJ('dug_soil'), 1218, 422, { wk: 1.1 }), old = S.who('n_mohei', '看田的老伯', 1070, 478, { pid: 'mohei', face: 1 }), [o] = troop(S, [['chizuru', H.x - 60, H.y + 10, { dmg: 0.8 }]]);
          come(S, 1090, 478, 2.6, () => { o.home = [1132, 470]; o.hf = 1; S.cam(1160, 430); S.say([伯('前天晚上開始，水就不來了。我走過來一看，裡面塞滿了樹枝，還有好多眼睛在看我。'), 千('眼睛？'), 伯('紅的，一整排。'), 千('我下去搬。蒼真，你站岸上。'), 蒼('不用換手？'), 千('你拿刀比我快。搬東西，我比你快。')], () => { S.cam(); go9(o, P[0], P[1], () => { o.home = P; o.hf = 1; pose(o, 'guard');
            const take = i => { S.smoke(LG[i].x, LG[i].y, 0.8); S.drop(LG[i]); S.fx('b_kappa', 'kappataisho_tide_wave', { x: LG[i].x, y: 412, size: HH() * 0.5, by: 'w', anc: 'b', tpf: 5, a: 0.8 }); };
            at9(S, { 30: () => { take(0); say2(o, '一根。'); }, 60: () => { take(1); say2(o, '兩根。……好重。'); }, 88: () => { take(2); say2(o, '最底下還有東西，在動。'); } });
            S.guard(Object.assign({}, PLAIN, { who: body(o, '千鶴'), title: '千鶴在清水道', sub: '別讓鐵鼠咬到她', barLabel: '水道', hitDmg: 5, dur: 36, foes: ['tesso'], maxN: 5, dist: 300, lines: { start: '我這邊很快。', hit: '別管我，看前面。', near: '鐵鼠靠近千鶴了' }, failTitle: '千鶴被咬傷了，先退回岸上' }), () => { pose(o); S.cam(1200, 430); S.say([nar('（樹枝底下鑽出一隻很大的鐵鼠。牠後面，躲著一窩小的。）'), 千('……原來是牠們的窩。'), 蒼('要怎麼做？'), 千('趕走就好。小的還不會跑，別踩到。')], () => { S.cam(); S.smoke(mud.x, mud.y, 1.2); S.drop(mud);
              S.drive('鐵鼠的窩', '趕走就好', [{ t: 'tesso', k: 1.7, hp: 5, at: [1240, 452] }, { t: 'tesso', n: 3 }], () => { for (let i = 0; i < 12; i++) S.later(i * 7, () => S.fx('b_kappa', 'kappataisho_tide_wave', { x: 1160 + i * 12, y: 412, size: HH() * 0.6, by: 'w', anc: 'b', tpf: 5, a: 0.85 })); go9(o, 1150, 470, () => { o.home = [1150, 470]; o.hf = -1; S.cam(1120, 440);
                S.say([nar('（水嘩啦嘩啦地流進田裡。千鶴走上岸，滿臉都是泥。）'), 伯('有水了！有水了！……姑娘，你的臉。'), 千('沒事。'), 蒼('這裡，還有。'), 千('……不准跟鬼塚說。'), 伯('等收割了，第一袋米一定送去道場！')], () => { S.cam(); S.end(); }); }); }); }); }); }); }); }); })],
      after: [千('那個老伯來過了。他說等不到秋天，先拿了一小袋去年的米來。'), 千('……很好吃。')] },
    { id: 'dj_e3', by: 'onizuka', r: 1, c: 2, gone: ['onizuka'], title: '道場・田裡的大腳印', desc: '有人把水田小路的田踩爛了。腳印很大，大家都說是鬼塚。',
      lines: [塚('蒼真，你看我的腳。'), 蒼('……看到了。'), 塚('大不大？'), 千('很大。'), 塚('可是真的不是我！水田小路有人把田踩爛了，腳印跟我一樣大，他們就跑來道場罵我！'), 堅('你前天去過那裡。'), 塚('我只是去跑步！'), 堅('蒼真，你跟他去一趟。找不到人，就是他賠。')],
      steps: [scn('W_R02_05', '陪鬼塚到水田小路找踩田的人', S => { pre9('baketanuki', 'banditanuki', 'chadanuki'); const A = [430, 604], F9 = [[640, 640], [880, 566], [1110, 636]], C9 = [1296, 574], PR = F9.map(([x, y]) => S.prop(OBJ('prints_straw'), x, y, { wk: 1.5, base: 0.5 })), hay = S.prop(OBJ('straw_heap'), C9[0], C9[1], { wk: 1.5 }), w = S.who('n_farm_wife', '種田的大嬸', A[0], A[1], { pid: 'farm_wife', face: -1 }), [o] = troop(S, [['onizuka', H.x - 60, H.y + 10, { dmg: 0.8 }]]);
          const last = () => { S.cam(C9[0] - 40, C9[1] - 40); S.say([nar('（稻草堆前面，腳印就沒有了。稻草堆抖了一下。）'), 塚('……蒼真，稻草會抖嗎？'), 蒼('不會。')], () => { S.smoke(C9[0], C9[1], 2); S.drop(hay); const T = S.pet('baketanuki', C9[0], C9[1], 1.35, { face: -1 }); S.here('化狸'); S.later(24, () => S.say([nar('（一隻大狸貓跳了出來。腳上套著一雙比牠還大的草鞋。）'), 狸('嘿嘿，被找到了。人類看到大腳印，就不敢來田裡。這裡的東西，就都是我們的！'), 塚('就是你害我被罵！！')], () => { S.cam(); S.drop(T); let boss = null;
              S.drive('踩田的狸貓', '打到牠們認錯', [{ t: 'baketanuki', k: 1.35, hp: 5, at: C9 }, { t: 'banditanuki', n: 2 }, { t: 'chadanuki', n: 2 }], () => { const b = boss || { x: C9[0], y: C9[1] }; S.act(w, n => { n.x = Math.max(120, b.x - 230); n.y = b.y + 20; n.px = n.x; n.py = n.y; }); go9(o, b.x - 90, b.y + 8, () => { o.face = 1; o.home = [b.x - 90, b.y + 8]; o.hf = 1; S.cam(b.x - 60, b.y - 40);
                S.say([塚('把田弄好，才准走！'), 狸('……我們只是肚子餓。'), 塚('……肚子餓啊。'), act(() => { S.prop('a/p/objs/item_onigiri_one.webp', b.x - 44, b.y + 12, { wk: 0.32 }); }), nar('（鬼塚從懷裡掏出一顆飯糰，放在狸貓前面。）'), 塚('拿去。可是明天要來幫忙插秧！'), 狸('（咬了一口）……好好吃。'), 嬸('喂，那我的田……'), 塚('我也來！我跟牠們一起弄到好！'), 嬸('……你這孩子。明天早點來，我煮飯給你們吃。')], () => { S.cam(); for (const n of S.z.props.slice()) if (n.pet) S.off2(n, 1); S.later(80, () => S.end()); }); }); }, { each: (n, e) => { if (e._k0 > 1.3) boss = n; S.later(26, () => { n.act = 'idle'; if (n !== boss) S.go(n, C9[0] + (n.x < C9[0] ? -30 : 40), C9[1] + 26, null, 2); }); } }); })); }); };
          const T9 = [() => S.say([nar('（很大的草鞋印，踩得很深。）'), 塚('你看，跟我的一樣大！……咦，這樣是在幫我，還是在害我？'), 蒼('把腳放上去。'), 塚('……我的比較小！大嬸！我的比較小！！')], () => next(1)), () => S.say([nar('（腳印歪歪扭扭的，旁邊掉了一撮褐色的毛。）'), 塚('這個人的腿毛好多！'), 蒼('那不是人。')], () => next(2)), () => { S.rm('f2'); last(); }];
          const next = i => { if (i) S.rm('f' + (i - 1)); S.pt('f' + i, F9[i][0], F9[i][1] + 8, '大腳印', () => T9[i](), { obj: null, free: 1 }); };
          come(S, A[0], A[1], 2.6, () => S.say([嬸('就是你！這麼大的腳，還會有誰！'), 塚('不是我啦！我一餐吃五碗飯，我怎麼可能去踩田！'), 嬸('……你這樣說，我更想打你了。'), 蒼('先看腳印。')], () => next(0))); })],
      after: [塚('那幾隻狸貓每天都來插秧，插得比我還直！大嬸說，牠們比我有用……'), 塚('可是她也有煮我的飯！')] },
    { id: 'dj_e4', by: 'katada', r: 2, c: 3, gone: ['shinpachi'], title: '道場・一個人也可以', desc: '新八第一次自己接下工作：到稻架農家守一晚。堅田要你遠遠跟著。',
      lines: [堅('稻架農家的人，請我們去守一晚稻子。新八說，他要一個人去。'), 塚('一個人？新八？他昨天還被蟑螂嚇到跳起來耶！'), 堅('我答應他了。今天晚上就去。'), 蒼('……所以，我要跟去。'), 堅('遠遠地看就好。他沒有叫你，你就不要出去。'), 千('他早上出來掃地，草鞋就穿反了。')],
      steps: [scn('W_R03_03', '偷偷跟著新八，去稻架農家', S => { pre9('kitsunebi', 'yokyubi'); const P = [960, 640], HD = [560, 716]; S.sky({ night: 1 }); const back = alone(S);   /* 偷偷跟來的：隊友先不過來，免得替新八把妖怪打完 */ let hp = 100, mode = 0, L = [], early = 0, t9 = 0, solo = 0; const [o] = troop(S, [['shinpachi', P[0], P[1], { home: P, hf: -1, dmg: 0.75, pct: 0.12, leash: 400 }]]), tgt = onto(o, () => { if (mode < 3) hp = Math.max(12, hp - 5); say2(o, ['哇！', '好、好燙！', '我不怕！'][Math.random() * 3 | 0]); }); S.lamp(() => [o.x, o.y - 40], 1.6, 0.35);
          const mob = (Q9, cb) => S.mob(Q9, E => { L = L.concat(E); for (const e of E) if (mode < 3) e._flee = tgt; cb && cb(); });
          const join = () => { back(); mode = 3; o.leash = 0; o.home = null; o.dmg = 1; for (const e of L) e._flee = null; S.z.bar = null; G.UI.banner('和新八一起守住', ''); };
          S.z.bar = () => (mode > 0 && mode < 3 ? ['新八', hp, hp > 50 ? '#9fd8ff' : '#f07a5a'] : null);
          S.fade(() => { H.x = HD[0]; H.y = HD[1]; H.face = 1; S.prop(OBJ('bush'), HD[0] + 6, HD[1] + 22, { wk: 1.5 }); }, () => { S.cam((HD[0] + P[0]) / 2, 640); S.say([nar('（稻架前面，新八一個人站著，兩隻手緊緊抓著刀。）'), 新('不、不怕。稻子而已。稻子不會咬人。'), 蒼('（……先躲在這裡。）')], () => { S.cam(); mode = 1; G.UI.banner('遠遠看著', '他沒有叫你，就不要出去'); mob([{ t: 'kitsunebi', at: [P[0] + 330, 620], hp: 0.5 }, { t: 'kitsunebi', at: [P[0] + 380, 690], hp: 0.5 }], () => { t9 = S.t + 1; });
            const f = S.every(() => { if (mode > 0 && mode < 3) { H.inv = Math.max(H.inv || 0, 4); const x0 = P[0] - HH() * 2; for (const e of L) if (e.x < x0) e.x += Math.min(3, x0 - e.x); if (o.x < x0) o.x += Math.min(3, x0 - o.x); }   /* 躲著的時候不會被打到；妖怪和新八都留在田那一邊 */ if (!t9 || G.DLG.active()) return; L = live9(L); const near9 = Math.hypot(H.x - o.x, (H.y - o.y) * 1.4) < HH() * 2.2 && Math.hypot(H.x - HD[0], H.y - HD[1]) > HH() * 1.6;   /* 主角自己走出來才算；新八打到草叢旁邊不算 */
              if (mode < 3 && near9) { early = 1; t9 = 0; mode = 3; return S.say([新('蒼、蒼真哥！？你怎麼在這裡！'), 蒼('……路過。'), 新('這裡是人家的田耶！')], () => { t9 = 1; join(); if (solo < 2) mob([{ t: 'kitsunebi', n: 3 }, { t: 'yokyubi', n: 1, k: 1.12, hp: 2.2 }], () => {}); solo = 2; }); }
              if (mode === 1 && !L.length) { mode = 2; solo = 1; t9 = 0; pose(o, 'talk'); S.later(20, () => S.say([新('打、打倒了……蒼真哥！我打倒——'), nar('（新八回過頭。後面一個人都沒有。）'), 新('……啊。對喔，今天只有我。'), nar('（田的另一頭，又亮起好幾團火。）')], () => { pose(o); mob([{ t: 'kitsunebi', at: [P[0] + 340, 600] }, { t: 'kitsunebi', at: [P[0] + 380, 660] }, { t: 'kitsunebi', at: [P[0] + 330, 720] }, { t: 'yokyubi', at: [P[0] + 440, 650], k: 1.12, hp: 2.2 }], () => { t9 = S.t + 1; solo = 2; say2(o, '不可以退……後面是人家一整年的飯！'); }); })); return; }
              if (mode === 2 && solo === 2 && L.length && (hp <= 45 || S.t - t9 > 60 * 14)) { t9 = 0; mode = 3; return S.say([nar('（新八的腳一直在抖。可是他沒有往後退。）'), 新('……蒼真哥。'), nar('（聲音很小。可是蒼真聽見了。）')], () => { t9 = 1; join(); }); }
              if (mode === 3 && solo === 2 && !L.length) { S.off(f); S.later(40, () => S.fade(() => { G.MAPFX.sky(null); H.x = P[0] - 90; H.y = P[1] + 14; H.face = 1; o.x = P[0]; o.y = P[1]; o.home = P; o.hf = -1; o.face = -1; S.who('n_maho', '農婦', P[0] + 120, P[1] - 6, { pid: 'farm_wife', face: -1 }); }, () => { S.cam(P[0], P[1] - 50); S.say((early ? [新('蒼真哥。……下次，讓我自己再撐久一點，好不好？'), 蒼('好。'), 新('我會怕。可是我想知道，我一個人可以站多久。')] : [新('蒼真哥……你是什麼時候來的？'), 蒼('剛到。'), 新('騙人。你頭上有稻草。'), 新('那……前面那兩隻，是我一個人打倒的。你有看到嗎？'), 蒼('看到了。'), 新('……嘿嘿。那就好。')]).concat([農('天亮了！稻子一把都沒少！小師父，謝謝你！'), 新('小、小師父……！'), nar('（新八的耳朵整個紅了。）')]), () => { S.cam(); S.end(); }); })); } }); }); }); })],
      after: [堅('新八把農家送的米，自己扛回來了。一路上沒喊重。'), 堅('……你也辛苦了。頭上的稻草，拿掉。')] },
    { id: 'dj_e5', by: 'chizuru', r: 3, c: 6, gone: ['chizuru'], title: '道場・爸爸的木刀', desc: '有個老人每天在雲上參道擦一把木刀。千鶴說，那把刀是她爸爸的。',
      lines: [千('……有件事，想請你陪我。'), 千('雲上參道有個老人，每天都在擦一把木刀。聽說刀柄上，刻著一個「千」字。'), 蒼('千？'), 千('我出生那年，我爸爸刻上去的。'), 千('踢館的人，把它拿走了。')],
      steps: [scn('W_R06_01', '陪千鶴到雲上參道，找擦刀的老人', S => { pre9('yuki_doji', 'yukionna'); const P = [900, 636], K9 = S.prop(OBJ('fukuro_shinai'), P[0], P[1], { wk: 1.05 }), m = S.who('n_old_man', '擦刀的老人', P[0] - 92, P[1] + 8, { pid: 'old_man', face: 1 }), [o] = troop(S, [['chizuru', H.x - 60, H.y + 10, { dmg: 0.95 }]]);
          come(S, P[0] - 60, P[1] + 10, 3, () => { go9(o, P[0] - 190, P[1] + 12, () => { o.home = [P[0] - 190, P[1] + 12]; o.hf = 1; }, 3); S.cam(P[0] - 60, P[1] - 50); S.say([nar('（參道邊，一個老人正在擦一把木刀。擦得很慢，很仔細。）'), 千('那把刀，是誰的？'), 老('……一個很強的人的。'), 千('你贏了他。'), nar('（老人的手停了下來。）'), act(() => S.face(m, -1)), 老('你長得像他。……你是那天，站在門邊的那個孩子。'), 千('你記得我。'), 老('怎麼會忘。那一場，本來是我要輸的。他的刀，已經到我脖子旁邊了。'), 老('然後你跑了出來，喊了一聲「爸爸」。'), 老('他怕嚇到你，刀就停了一下。我就在那一下，打中了他。'), 千('……他從來沒有跟我說過。'), 老('他當然不會說。'),
              老('我贏了，拿走他的刀。走到山下就後悔了。十年了，我一直不敢拿回去還。'), nar('（參道上的霧，忽然變得很冷。）'), 老('又來了。山上的東西，也想要這把刀。……我老了，快要守不住了。'), 千('讓開。'), 千('這是我爸爸的。')], () => { S.cam(); o.home = [P[0] + 96, P[1] + 14]; o.hf = 1; o.leash = 520; S.walk(m, P[0] - 210, P[1] - 30, null, 2);
              const g = (foes, n, el) => Object.assign({}, PLAIN, { caster: false, p: [P[0], P[1] + 8], title: '守住爸爸的木刀', sub: '', barLabel: '木刀', hitDmg: 5, wave: { foes, n, elite: el }, dist: 320, lines: { hit: '木刀被打到了！', near: '牠們要搶木刀！' }, failTitle: '木刀被搶走了' });
              S.guard(g(['yuki_doji'], 5), () => { say2(o, '還有。……我不會讓你們碰到。'); S.guard(g(['yuki_doji', 'yukionna'], 6, 1), () => { S.walk(m, P[0] - 70, P[1] + 10, null, 2); go9(o, P[0] + 70, P[1] + 12, () => { o.home = [P[0] + 70, P[1] + 12]; o.hf = -1; S.face(m, 1); S.cam(P[0], P[1] - 50);
                S.say([老('……跟你爸爸一樣。腳先到，刀才到。'), nar('（老人用兩隻手把木刀捧起來，遞給千鶴。）'), act(() => S.drop(K9)), 老('對不起。晚了十年。'), nar('（千鶴抱著木刀，很久沒有說話。）')], () => S.ask([千('……蒼真。我現在，應該怎麼做？')], [['跟他打一場', [千('……不用了。這十年，他每天都在輸。')], 1], ['拿回家給你爸爸', [千('……嗯。我想看看他的臉。')], 2]], () =>
                  S.say([千('老先生。下個月，你來我家。'), 老('……我？'), 千('不是踢館，是喝茶。我爸爸泡的茶很難喝，你要喝完。'), nar('（老人低下頭，肩膀一直在抖。）'), 老('……好。我一定去。'), 千('蒼真。那天，我爸爸沒有輸。對吧。'), 蒼('沒有。'), 千('（把臉轉過去）……風好大。')], () => { S.cam(); S.end(); }))); }); }); }); }); }); })],
      after: [千('爸爸摸著那個「千」字，摸了很久。'), 千('然後他說，明天早上陪他練刀。……十年了，第一次。')] },
    { id: 'dj_e6', by: 'onizuka', r: 4, c: 8, crew: ['onizuka', 'chizuru', 'shinpachi'], cdmg: 1.2, cpct: 0.18, title: '道場・誰打得比較多', desc: '紅葉茶屋的糰子被山童搶光了。四個人比賽，打最少的請客。',
      lines: [塚('紅葉茶屋的糰子，聽說一天只做三十串！'), 新('我要吃！'), 千('那邊最近妖怪很多，茶屋沒辦法開門。'), 塚('那就打完再吃！打最少的人請客！'), 千('……幼稚。'), 千('（已經拿好刀了）打幾隻算贏？')],
      steps: [scn('W_R08_03', '到紅葉茶屋看看', S => { const v = S.who('n_stall_vendor', '茶屋老闆娘', 520, 640, { pid: 'landlady', face: -1 }); S.prop(OBJ('fest_dango_stall'), 640, 612, { wk: 1.5 }); come(S, 470, 650, 3, () => gather(S, () => S.say([娘('幾位客人，今天沒開喔。後面山裡的山童跑下來，把糰子全搶走了。'), 塚('搶糰子？！不可原諒！'), 新('那、那我們幫你趕走！'), 塚('蒼真也要算！好——開始！')], () => S.end()), 520)); }),
        K('W_R08_03', 8, ['yamawaro', 'kodama'], { text: '比賽：趕走搶糰子的山童' }),
        K('W_R08_03', 9, ['yamawaro', 'kodama'], { text: '比賽：趕走搶糰子的山童', elite: '抱著糰子的大山童', eliteSub: '山童的老大', eliteT: 'yamawaro', eliteR: 1.6 }),
        scn('W_R08_03', '比賽打完了，回茶屋吃糰子', S => { const x9 = 560, y9 = 650; S.prop(OBJ('fest_dango_stall_on'), x9 + 90, y9 - 34, { wk: 1.5 }); S.who('n_stall_vendor', '茶屋老闆娘', x9 - 20, y9 - 14, { pid: 'landlady', face: -1 }); const C9 = (RL.dj_e6 && RL.dj_e6.C) || {}, A = [['蒼真', C9.soma || 0], ['鬼塚', C9.onizuka || 0], ['千鶴', C9.chizuru || 0], ['新八', C9.shinpachi || 0]], mn = Math.min(...A.map(q => q[1])), low = A.filter(q => q[1] === mn).map(q => q[0]), lo = low[low.length - 1];
          come(S, x9 - 60, y9, 3, () => gather(S, () => { S.say([塚('打完了！來算！'), 新('蒼真哥' + cnt(A[0][1]) + '隻，鬼塚師兄' + cnt(A[1][1]) + '隻，千鶴師姐' + cnt(A[2][1]) + '隻，我' + cnt(A[3][1]) + '隻！')].concat(low.length > 1 ? [塚(low.join('跟') + '一樣少！猜拳！'), nar('（剪刀、石頭、布。' + lo + '輸了。）')] : []).concat({
            新八: [塚('新八請客！'), 新('（翻口袋）我、我只有三文錢……'), 娘('三文啊。剛剛好，今天四串三文。'), 新('真的嗎！'), 千('（小聲）……一串就要十文了。'), 蒼('（小聲）我知道。')],
            鬼塚: [新('鬼塚師兄請客！'), 塚('不可能！再算一次！'), 千('老闆娘，十串。'), 塚('喂！不要趁機點十串！')],
            千鶴: [塚('千鶴請客！哈哈哈哈！'), 千('……我讓你們的。'), 新('千鶴師姐，耳朵紅了……'), 千('吃。再笑就自己付。')],
            蒼真: [塚('蒼真請客！你都站在那邊看我們打吧！'), 千('他剛才一直在擋我們後面的。……我有看到。'), 蒼('老闆娘，四份。'), 塚('……再加兩份，我付！')] }[lo], [娘('以後你們來，都算半價。'), nar('（四個人坐在紅葉底下吃糰子。鬼塚一個人吃了七串。）')]), () => S.end()); }, x9 - 20)); })],
      bark: [[['onizuka', '那隻是我的！'], ['chizuru', '……我先到的。'], ['shinpachi', '等、等我！']], [['shinpachi', '好大！牠還抱著糰子！'], ['onizuka', '糰子還來！！']]],
      after: [塚('我後來又去了一次！老闆娘說，我們四個坐過的那張椅子，她要留著，不給別人坐！')] },
    { id: 'dj_e7', by: 'shinpachi', r: 4, c: 9, gone: ['shinpachi'], title: '道場・想拜師的孩子', desc: '蓮太想拜新八當師父，為了證明自己，一個人跑去瀑布染坊打妖怪。',
      lines: [新('蒼、蒼真哥！糟了！'), 新('蓮太每天都來道場門口，說要拜我當師父。我就跟他說，「等你打倒妖怪再說」……'), 新('我只是開玩笑的！可是他真的去了！一個人，去瀑布染坊！'), 千('……話不可以亂講。'), 新('我知道！蒼真哥，拜託，快點！')],
      steps: [scn('W_R09_03', '和新八趕到瀑布染坊，找蓮太', S => { pre9('kumohei', 'kogumo'); const P = [1080, 620], B = [[-86, 30, 1], [92, 26, -1], [70, -34, -1]].map(([a, b, f], i) => S.pet(i ? 'kogumo' : 'kumohei', P[0] + a, P[1] + b, i ? 0.5 : 0.9, { face: f })), k = S.who('n_renta', '蓮太', P[0], P[1], { pid: 'renta', face: -1 }), [o] = troop(S, [['shinpachi', H.x - 60, H.y + 10, { dmg: 0.85 }]]);
          come(S, P[0] - 60, P[1], 3.4, () => { S.cam(P[0] - 40, P[1] - 50); go9(o, P[0] - 70, P[1] + 16, null, 4); S.say([蓮('師父！我打倒一隻了！……很小的。'), 新('蹲下！躲到我後面！快點！')], () => { S.cam(); B.forEach(S.drop); o.home = [P[0] - 40, P[1] + 34]; o.leash = 420;
            const g = (n, el) => Object.assign({}, PLAIN, { who: k, title: '守住蓮太', sub: '', barLabel: '蓮太', hitDmg: 5, wave: { foes: ['kumohei', 'kogumo'], n, elite: el }, dist: 300, lines: { start: '師父加油！', hit: '哇啊！', near: '蜘蛛靠近蓮太了' }, failTitle: '蓮太受傷了' });
            S.guard(g(5), () => { S.bub(k, '師父，你的手在抖！'); S.later(70, () => say2(o, '我、我知道！')); S.guard(g(7, 1), () => { go9(o, P[0] - 74, P[1] + 6, () => { o.home = [P[0] - 74, P[1] + 6]; o.hf = 1; S.face(k, -1); S.cam(P[0] - 40, P[1] - 50);
              S.say([新('你為什麼一個人跑來！受傷了怎麼辦！'), 蓮('……因為師父說，打倒妖怪，就收我。'), 新('……'), 新('（聲音變小）對不起。是我亂講話。'), 蓮('師父，你剛才手一直抖。'), 新('嗯。我很怕。'), 蓮('怕也可以打嗎？'), 新('可以。堅田師兄跟我說過，知道怕，才會看清楚。'), 蓮('那……我可以當你的徒弟了嗎？'), nar('（新八轉過頭，看著蒼真。）')], () =>
                S.ask([nar('（要怎麼跟他說？）')], [['你自己決定', [蒼('他找的是你，不是我。你自己決定。'), 新('……嗯。')], 1], ['你剛進來都在做什麼', [蒼('你剛進道場的時候，每天都在做什麼？'), 新('……掃地！')], 2]], () =>
                  S.say([新('我還不能當師父。我自己都還在學。'), 新('可是，每個月初一，你來道場。我教你掃地。'), 蓮('掃地？'), 新('我剛進來的時候，每天都在掃地！很重要的！'), 蓮('好！師父！'), 新('就說不是師父啦——！')], () => { S.cam(); S.end(); }))); }); }); }); }); }); })],
      after: [新('蓮太掃地，掃得比我還乾淨……'), 新('蒼真哥，我是不是快被超過了？')] },
    { id: 'dj_e8', by: 'katada', r: 5, c: 10, pre: 1, gone: ['onizuka', 'chizuru', 'shinpachi'], need: () => ['dj_e6', 'dj_e7', 'dj_e5', 'dj_d6', 'dj_d4', 'dj_d5'].every(Q.isDone), title: '道場・蒼真不在的時候', desc: '鬼塚、千鶴、新八天還沒亮就出門了，只留下一張紙條。',
      lines: [堅('他們三個，天還沒亮就出門了。只留了這個。'), nar('（一張紙，字歪歪扭扭的：「我們去漁港打妖怪，中午回來。不要跟蒼真說。」）'), 堅('字這麼醜，是鬼塚寫的。'), 蒼('……泊岸漁港？'), 堅('去看看。先不要讓他們發現。')],
      steps: [scn('W_R10_01', '到泊岸漁港，找他們三個', S => { pre9('isoonna', 'aokappa', 'umibozu'); const C9 = [900, 640], A = [['onizuka', C9[0] + 70, C9[1] + 10, { home: [C9[0] + 70, C9[1] + 10], hf: 1, dmg: 0.9, leash: 420 }], ['chizuru', C9[0] - 10, C9[1] - 50, { home: [C9[0] - 10, C9[1] - 50], hf: 1, dmg: 0.9, leash: 420 }], ['shinpachi', C9[0] - 30, C9[1] + 60, { home: [C9[0] - 30, C9[1] + 60], hf: 1, dmg: 0.8, leash: 380 }]], T = troop(S, A), [o, c, s] = T, fh = S.who('n_koroku', '漁夫', C9[0] - 150, C9[1] - 40, { pid: 'res_fisher_jp', face: 1 });
          S.noTide(); const back = alone(S); let L = [], ph = 0; const mob = (Q9, cb) => S.mob(Q9, E => { L = live9(L).concat(E); E.forEach((e, i) => { e._flee = onto(T[i % 3]); }); cb && cb(); });
          /* 三個人（和漁夫）跑到主角面前站開 */
          const line9 = (f9, cb) => DJ.lineUp([[o, 1.5, 0.05], [c, 2.2, -0.3], [s, 1.0, 0.5]].concat(f9 && fh.n ? [[fh.n, 3.0, 0.1]] : []), H.x < SC.def.w * 0.55 ? 1 : -1, cb);
          const big = () => { ph = 2; for (const e of L) e._flee = null; for (const a of T) { a.leash = 0; a.home = null; } S.fight('海裡的大傢伙', [{ t: ['aokappa', 'isoonna'], n: 5, elite: '漁港的海坊主', eliteT: 'umibozu', eliteSub: '從海底上來了', eliteK: 4 }], () => S.later(40, () => line9(1, () => {
            S.say([塚('……本來想打完，再跟你說的。'), 千('你快要免許皆傳了。'), 新('拿到免許皆傳的人，都會去很遠的地方，對不對？'), 新('所以我們想試試看。蒼真哥不在的時候，我們三個，守不守得住。'), 蒼('守住了。'), 新('（用袖子擦臉）……嗯。守住了。'), 塚('可是有蒼真在，比較快啦！'), 千('……也比較安心。'), 蒼('我去再遠，都會回來。'), 新('真的喔！說好了喔！'), 漁('那個……四位。魚烤好了，先來吃吧？'), 塚('吃！！')], () => S.end()); }))); };
          const rise = () => { S.cam(1240, 560); SC.shake = 8; for (let i = 0; i < 6; i++) S.later(i * 8, () => S.fx('b_kappa', 'kappataisho_tide_wave', { x: 1160 + i * 40, y: 470, size: HH() * 1.3, by: 'w', anc: 'b', tpf: 5, a: 0.9 })); S.later(50, () => S.say([nar('（海面鼓了起來。有個很大的影子，正往岸上來。）'), 新('……好、好大。'), 塚('蒼真！一起上！')], () => { S.cam(); big(); })); };
          pre9('b_kappa'); S.fade(() => { H.x = 520; H.y = 706; H.face = 1; }, () => { mob([[260, 600, 'aokappa'], [300, 690, 'aokappa'], [330, 640, 'isoonna'], [220, 740, 'aokappa']].map(([a, y, t9]) => ({ t: t9, at: [C9[0] + a, y], hp: 0.4 })), () => { ph = 1; }); S.cam(780, 640); S.say([塚('左邊！'), 千('看到了。'), 新('後、後面我守！'), nar('（三個人背靠著背，一步都沒有退。）')], () => S.ask([nar('（他們還沒發現蒼真。）')], [['過去幫忙', [], 1], ['再看一下', [], 2]], v => { S.cam();
            const met = v1 => { ph = 2; back(); const near9 = () => line9(0, () => S.say(v1 ? [新('蒼真哥！？'), 塚('啊——！堅田師兄怎麼說出去了！'), 千('你把「不要跟蒼真說」，寫在給他的信上。'), 塚('……啊。')] : [塚('蒼真！？你看多久了！'), 蒼('從頭看到尾。'), 新('那、那我剛才有沒有很帥！')], rise)); if (v1) return near9();
              for (const a of T) go9(a, a.home[0], a.home[1], null, 3); S.cam((H.x + C9[0]) / 2, 650); S.say([塚('哈！沒有蒼真也行嘛！'), 新('……可是，如果蒼真哥也在就好了。'), 千('他在。'), 新('欸？'), nar('（千鶴往這邊看了一眼。）')], () => { S.cam(); near9(); }); };
            /* 選「再看一下」：三個人自己打完；選「過去幫忙」或自己走過去：打完才說話 */
            if (v === 2) { G.UI.banner('看著他們', ''); for (const a of T) a.pct = 0.2; } let in9 = 0; const f = S.every(() => { if (G.DLG.active() || !ph) return; const E = live9(L); if (!in9 && Math.hypot(H.x - C9[0], (H.y - C9[1]) * 1.4) < HH() * 2.6) { in9 = 1; back(); for (const e of E) e._flee = null; } if (E.length) return; S.off(f); S.later(40, () => met(in9)); }); })); }); })],
      after: [堅('他們三個自己跑來領罰，說要掃地一個月。'), 堅('……我說，掃三天就好。'), 堅('那張紙條，我收起來了。')] }]; }
  /* 四個人比賽：誰打倒的算誰的（夥伴打倒的算蒼真這邊） */
  function NEWR() { return { dj_e6: { on(r) { r.C = r.C || {}; r.seen = r.seen || new Set(); }, tick(r, d) { for (const e of G.E) if (e.qid === d.id && (e.st === 'dead' || e.hp <= 0) && !r.seen.has(e)) { r.seen.add(e); const k = e._kb || 'soma'; r.C[k] = (r.C[k] || 0) + 1; } const c = r.C; rNote = '蒼真 ' + (c.soma || 0) + '　鬼塚 ' + (c.onizuka || 0) + '　千鶴 ' + (c.chizuru || 0) + '　新八 ' + (c.shinpachi || 0); } } }; }
  const QS = [
    { id: 'dj_d1', by: 'shinpachi', r: 0, c: 1, buddy: 'shinpachi', title: '道場・回舟灘的小鬼', desc: '新八想去趕走回舟灘偷漁網的小鬼，可是一個人有點怕。',
      lines: [say('新八', '蒼真哥！回舟灘那邊，有小鬼在偷漁夫的網！'), say('鬼塚', '小鬼？一拳就飛了吧。'), say('新八', '可、可是有很多隻……我一個人有點怕……'), say('堅田', '怕是對的。知道怕，才會看清楚。蒼真，你陪他去。')],
      steps: [ARR('W_R01_06', [say('漁夫', '又來了！昨晚整排網都被扯爛了，牠們連魚簍都偷！'), say('漁夫的妻子', '聽說是從礁石那邊爬上來的，一群一群的……'), say('新八', '（握緊木刀）……蒼真哥，我、我會跟在你後面的！')]),
        K('W_R01_06', 7, ['kioni', 'midorioni'], { text: '和新八趕走小鬼' }),
        K('W_R01_06', 9, ['kioni', 'midorioni'], { text: '和新八趕走小鬼', elite: '大鬼丸', eliteSub: '偷網的小鬼頭', eliteT: 'akaoni', eliteR: 1.3 }),
        END('W_R01_06', [say('新八', '我打中了！蒼真哥你看到了嗎！我真的打中了！'), say('漁夫', '謝啦，小劍士！網總算保住了。'), say('新八', '（臉紅）我、我是劍士……嘿嘿。'), say('漁夫的妻子', '拿去，今天剛撈的。帶回去給你們師父。')])],
      bark: [['來、來了！', '好大一隻！'], '蒼真哥好厲害……不對，我也有打到！'],
      after: [say('新八', '我把魚交給師範了！師範說「嗯」。……就一個「嗯」！可是他有吃喔！')] },
    { id: 'dj_d2', by: 'chizuru', r: 0, c: 1, buddy: 'chizuru', title: '道場・古道的山賊', desc: '杉影古道有山賊攔路搶貨。師範叫千鶴去處理，也要你跟。',
      lines: [say('千鶴', '杉影古道最近有山賊攔路搶商人的貨。師範叫我去處理。'), say('千鶴', '……你也來。'), say('鬼塚', '千鶴要人陪？太陽打西邊出來了！'), say('千鶴', '不是我需要幫忙。是師範說要他跟。')],
      steps: [ARR('W_R01_03', [nar('（古道邊停著一台貨車，商人一個人守在旁邊。）'), say('商人', '前、前面幾車全被搶了，就剩這一車……他們說明天還要再來收「過路錢」……'), say('千鶴', '幾個人？'), say('商人', '十幾個！還有一個扛大斧的頭頭！'), say('千鶴', '……好。不用跑了，在這裡等。')]),
        K('W_R01_03', 7, ['nobushi', 'bushi'], { text: '打退山賊' }),
        K('W_R01_03', 9, ['nobushi', 'yaribushi'], { text: '打退山賊', elite: '大斧的權三', eliteSub: '古道的山賊頭', eliteT: 'bandit_axe', eliteR: 1.25 }),
        END('W_R01_03', () => [...(rs('dj_d2') ? [say('千鶴', '……你剛才幫我擋了一下。'), say('千鶴', '謝了。'), say('千鶴', '下次不用。我自己來得及。')] : [say('千鶴', '你一次都沒有過來。'), say('千鶴', '……有一次，我以為你會。')]), say('商人', '兩位，貨找回來了！這、這點心意……'), say('千鶴', '交給道場就好。我們不收錢。')])],
      bark: [['左邊我的。', '斧頭很慢。看清楚就好。'], '……結束了。'],
      after: [say('千鶴', '商人把一整箱點心送來道場。鬼塚一個人吃了一半。……我沒吃。只吃了兩個。')] },
    { id: 'dj_d3', by: 'onizuka', r: 2, c: 4, buddy: 'onizuka', title: '道場・雷原試刀', desc: '鬼塚想找真正的妖怪試他的長木刀。',
      lines: [say('鬼塚', '我想找真正的妖怪試試我的長木刀！聽說雷原那邊有很多雷獸！'), say('堅田', '用木刀打雷獸？'), say('鬼塚', '對啊！很帥吧！'), say('堅田', '……蒼真，你去看著他。別讓他把自己烤熟。')],
      steps: [ARR('W_R04_04', [say('獵戶', '喂！你們要過去？雷獸最近成群了，連牛都被電倒好幾頭。'), say('鬼塚', '太好了！數量多才夠試！'), say('獵戶', '……這小子是認真的嗎？')]),
        K('W_R04_04', 7, ['enemy_raiju'], { text: '和鬼塚打退雷獸群' }),
        K('W_R04_04', 9, ['enemy_raiju'], { text: '和鬼塚打退雷獸群', elite: '雷尾大獸', eliteSub: '雷原的群首', eliteT: 'muraiju', eliteR: 1.3 }),
        END('W_R04_04', [say('鬼塚', '（頭髮全豎起來）……木刀會導電，我現在才知道。'), 蒼('木刀會導電嗎？'), say('鬼塚', '會！我剛剛整隻手都麻了！'), say('獵戶', '哈哈哈！小子，下次記得帶乾的木頭。')])],
      bark: [['看我的長木刀——！', '哇，那隻毛都在發光！'], '打、打贏了！……手好麻。'],
      after: [say('鬼塚', '堅田師兄說我頭髮炸開的樣子像刺蝟。他笑了！堅田師兄笑了耶！')] },
    { id: 'dj_d4', by: 'shinpachi', r: 1, c: 1, buddy: 'shinpachi', title: '道場・新八的第一把真刀', desc: '新八想打一把真刀，要去神社後山的谷裡挖山鐵砂。',
      lines: [say('新八', '蒼真哥……我想要一把真刀。'), say('千鶴', '你連木刀都拿不穩。'), say('新八', '所、所以才要練啊！河岸町的鍛冶師說，只要我帶「山鐵砂」去，他就幫我打一把小的。'),
        say('堅田', '山鐵砂在神社後山的谷裡。那裡最近餓鬼很多。'), say('新八', '……蒼真哥，你陪我去好不好？這次我不會躲在你後面！')],
      steps: [ARR('hub_mountain', [nar('（谷口翻倒著一台推車，礦砂撒了一地。）'), say('新八', '推車還在……挖砂的人都跑掉了。'), 蒼('谷裡有東西在動。'), say('新八', '（深呼吸）……我站前面。蒼真哥，你在後面看著。')], ore),
        K('hub_mountain', 7, ['gaki', 'kodama'], { text: '和新八打退餓鬼' }),
        K('hub_mountain', 8, ['gaki', 'kurooni'], { text: '和新八打退餓鬼' }),
        K('hub_mountain', 7, ['gaki', 'kodama'], { text: '和新八打退餓鬼', elite: '谷底的大餓鬼', eliteSub: '守砂的餓鬼', eliteT: 'gaki', eliteR: 1.5 }),
        END('hub_mountain', () => [nar('（新八捧著一袋鐵砂。）'), say('新八', '蒼真哥，剛才那隻撲過來的時候，我沒有閉眼睛。'), 蒼('我看到了。'), say('新八', '……嘿嘿。'), say('新八', '鍛冶師說，真刀很重。我現在覺得，拿得動了。')].concat(rs('dj_d4') ? [] : [say('新八', '我一次都沒有回頭。因為你在後面。')]))],
      bark: [['我、我站前面！', '還有！谷底還有！', '好、好可怕……可是我不退！'], '我……我守住了！'],
      after: [say('新八', '鍛冶師打好的不是刀，是一把小小的脇差。他說：「先學會守，再學會砍。」……我每天都有擦它喔。')] },
    { id: 'dj_d5', by: 'chizuru', r: 2, c: 3, buddy: 'chizuru', title: '道場・狐路修行', desc: '千鶴想出去修行幾天，堅田說一個人不行。',
      lines: [say('千鶴', '我想出去修行幾天。'), say('堅田', '一個人不行。'), say('千鶴', '……我知道。所以——你有空嗎？'), say('鬼塚', '千鶴又找蒼真！你們是不是——'), say('千鶴', '（木刀指著鬼塚的鼻子）說完它。')],
      steps: [ARR('W_R03_01', [say('千鶴', '這條路，狐火會一直跟著人走。走不出去的，就變成牠們的一部分。'), say('千鶴', '我小時候，爸爸帶我走過一次。他說：「怕的時候，就數自己的呼吸。」')]),
        K('W_R03_01', 7, ['kitsunebi', 'yokyubi'], { text: '修行：第一波' }), K('W_R03_01', 8, ['yokyubi', 'kitsunebi_ao'], { text: '修行：第二波' }),
        K('W_R03_01', 8, ['yokyubi', 'kitsunebi'], { text: '修行：第三波', elite: '迷路的妖狐', eliteSub: '狐路的主人', eliteT: 'yokyubi', eliteR: 1.45 }),
        END('W_R03_01', [nar('（千鶴坐在石頭上休息。）'), say('千鶴', '我小時候，家裡的道場被人踢館。爸爸輸了，道場就關了。'), say('千鶴', '那天之後，爸爸再也沒拿過刀。'), say('千鶴', '所以我想變強。強到誰來都不會輸。'), say('千鶴', '……說這些幹嘛。走吧，回去了。')])],
      bark: [['一。', '二。……還很穩。', '三。這隻是頭。'], '……呼吸還在。'],
      after: [say('千鶴', '……那天的事，不准跟鬼塚說。'), say('千鶴', '（小聲）謝謝你聽。')] },
    { id: 'dj_d6', by: 'onizuka', r: 3, c: 5, buddy: 'onizuka', title: '道場・橋頭的踢館浪人', desc: '一群浪人在河岸町橋頭說玄武館的人都是膽小鬼。',
      lines: [say('鬼塚', '有一群浪人在河岸町橋頭，說玄武館的人都是膽小鬼！我忍不住了！'), say('堅田', '不准在城裡鬧事。'), say('鬼塚', '可是——'), say('堅田', '……去把他們「請」走就好。蒼真，別讓他拆了橋。'), say('千鶴', '（低聲）……踢館。')],
      steps: [ARR('T_kawagishi', [say('浪人', '喲，玄武館的？那個老頭子是不是嚇得不敢出門了？'), say('鬼塚', '你再說一次！'), say('浪人頭', '說幾次都一樣。打贏我們，再來講道理。')]),
        K('T_kawagishi', 7, ['nobushi', 'bushi'], { text: '把踢館浪人請走', at: 'center' }),
        K('T_kawagishi', 9, ['bushi', 'yaribushi'], { text: '把踢館浪人請走', at: 'center', elite: '踢館的黑田', eliteSub: '橋頭的浪人頭', eliteT: 'bandit_leader', eliteR: 1.2 }),
        END('T_kawagishi', [say('浪人頭', '你們……不是說只會揮木刀嗎……'), say('鬼塚', '木刀也很痛喔。'), say('路人', '好耶——！'), say('鬼塚', '（被拍手拍到不好意思）……蒼真，我們是不是太出風頭了？'), 蒼('堅田會念。')])],
      bark: [['這是你們自己說的！', '就是你！'], '哼！玄武館才不是膽小鬼！'],
      after: [say('鬼塚', '堅田師兄念了我一個時辰。……可是念完，他說「打得不錯」。只有一句！我記住了！')] },
    { id: 'dj_d7', by: 'katada', r: 3, c: 5, buddy: 'katada', title: '道場・送藥到炭里', desc: '藥舖要送一批藥到炭里，路上有鬼族的散兵。',
      lines: [say('堅田', '藥舖要送一批藥到炭里。路上最近有鬼族的散兵。'), say('堅田', '我跟你一起去。'), say('鬼塚', '堅田師兄親自出門？'), say('堅田', '炭里有人在等藥。等不起。')],
      steps: [ARR('W_R05_07', [say('藥舖學徒', '堅田先生……前面的路上，有好多鬼……'), say('堅田', '箱子抱好。我們走中間，你走我們後面。'), say('堅田', '蒼真，我守左，你守右。別追太遠。')]),
        /* r3.796.0：三波改成三段護送——學徒和挑藥箱的照路走，每段路上遇一次遊兵（356 convoy；步驟數不變，舊存檔不受影響） */
        LEG('W_R05_07', ['west_arrival', [600, 645]], { at: 0.4, foes: ['kurooni', 'shirooni'], n: 5, title: '鬼族遊兵', sub: '別讓牠們碰到藥箱' }, '護送：打退鬼族遊兵・第一波', 1),
        LEG('W_R05_07', [[600, 645], [1000, 641]], { at: 0.35, foes: ['kurooni', 'kanakuma'], n: 5, side: 'front', title: '前面又來了', sub: '堅田守左，你守右' }, '護送：打退鬼族遊兵・第二波', 1),
        LEG('W_R05_07', [[1000, 641], 'east_arrival'], { at: 0.3, foes: ['kurooni', 'shirooni'], n: 5, elite: 1, title: '燒炭的鬼頭', sub: '鬼族的遊兵頭' }, '護送：打退鬼族遊兵・第三波', 0),
        END('W_R05_07', [nar('（炭里的老婆婆接過藥。）'), say('老婆婆', '孫子的燒，總算能退了……'), say('堅田', '我年輕的時候，也像鬼塚一樣衝。是師範把我打醒的。'), say('堅田', '現在換我看著他們。……這比自己打還累。'), say('堅田', '可是，看到這種臉，就覺得值得。')])],
      bark: [['守住，別追。', '右邊！', '這隻我來壓，你砍。'], '……好。'],
      after: [say('堅田', '炭里送了一袋炭來。說是謝禮。……今年冬天，道場不會冷了。')] },
    { id: 'dj_m1', by: 'gensai', r: 4, c: 7, title: '師範・古都夜街', desc: '古都夜街有人在找玄武館的人麻煩。',
      lines: [say('玄齋', '古都的夜街，有人在找穿玄武館衣服的人麻煩。'), say('玄齋', '動手的，是一個叫鐵藏的人的手下。'), 蒼('鐵藏？道摩的家臣？'), say('玄齋', '……你認識？'), say('玄齋', '去把人清掉。不要殺。')],
      steps: [ARR('Q_kyoto_night', [nar('（巷子裡，一名穿玄武館衣服的人靠在牆邊。）'), say('舊門生', '你……你是玄武館的？快走……他們專找我們這身衣服……'), say('舊門生', '他們說，鐵藏大人要讓玄齋知道，躲在道場裡也沒用。')], tail),
        K('Q_kyoto_night', 7, ['ashigun', 'bushi'], { text: '清掉鐵藏的手下' }), K('Q_kyoto_night', 8, ['ashigun', 'yaribushi'], { text: '清掉鐵藏的手下' }),
        K('Q_kyoto_night', 7, ['ashigun', 'bushi'], { text: '清掉鐵藏的手下', elite: '小頭目源太', eliteSub: '鐵藏的手下', eliteT: 'fuka_ashigaru', eliteR: 1.2 }),
        END('Q_kyoto_night', [say('手下', '鐵藏大人說……玄武館的老頭子，欠他一筆帳……'), say('舊門生', '小兄弟，替我跟師範說……我沒丟玄武館的臉。')])],
      bark: [['', '', ''], ''], bossLine: '鐵藏大人……會親自來的……',
      after: [say('玄齋', '……他還穿著那件衣服啊。'), say('玄齋', '（轉過身）去吧。今天不練了。')] },
    { id: 'dj_m2', by: 'gensai', r: 4, c: 7, buddy: 'gensai', title: '師範・老朋友的墓', desc: '陪師範走一趟街道，去看一個老朋友。',
      lines: [say('玄齋', '陪我走一趟街道。我要去看一個老朋友。'), say('堅田', '師範，這次讓我——'), say('玄齋', '蒼真去。你看家。')],
      steps: [ARR('Q_road_fuji', [nar('（街道旁一座小墓，玄齋放下一壺酒。）'), say('玄齋', '我跟鐵藏，以前是同一個道場的師兄弟。這裡埋的，是我們的師父。'),
          say('玄齋', '師父說：刀是用來讓人活下去的。鐵藏說：活下去的只有強的人。'), say('玄齋', '我們吵了一整晚，第二天他就走了。'), nar('（四周的地面冒出黑氣。）')], grave),
        K('Q_road_fuji', 7, ['yomigun'], { text: '和師範擋下黃泉兵' }), K('Q_road_fuji', 8, ['yomigun'], { text: '和師範擋下黃泉兵' }),
        K('Q_road_fuji', 7, ['yomigun'], { text: '和師範擋下黃泉兵', elite: '黃泉的墓守', eliteSub: '被引來的墓守', eliteT: 'yomigun', eliteR: 1.5 }),
        END('Q_road_fuji', () => [say('玄齋', '（收刀）……他知道我每年今天會來。'), say('玄齋', '黃泉兵不會自己找到這裡。是有人放的。'), say('玄齋', '蒼真。如果有一天，我必須跟他拔刀——'), say('玄齋', '……算了。回去吧。')].concat(rs('dj_m2') ? [] : [say('玄齋', '（用袖子擦了擦墓碑）師父，這是我的徒弟。……還可以吧。')]))],
      bark: [['站到我旁邊。', '……有人在引這些東西過來。', '動墓的人，不可原諒。'], '……睡吧。'],
      after: [say('玄齋', '那壺酒，是師父生前最喜歡的。……鐵藏也知道。')] },
    { id: 'dj_m3', by: 'gensai', r: 5, c: 10, title: '師範・鐵藏的戰帖', desc: '鐵藏約師範在雪見舊神社見面。師範不去，派你去。',
      lines: [say('堅田', '師範，門口有人送來這個。'), say('玄齋', '（看完）鐵藏約我在雪見舊神社見面。'), say('玄齋', '我不去。'), say('堅田', '師範！'),
        say('玄齋', '我去了，就會拔刀。蒼真，你替我去。告訴他：玄武館不接他的帖。')],
      steps: [ARR('T_yukimi', [nar('（石階上插著一把刀，刀上綁著一張紙：「玄齋，上來。」）'), say('手下', '喂！不是那個老頭子？'), say('手下', '鐵藏大人在上面。想過去，先過我們。')]),
        K('T_yukimi', 7, ['ashigun', 'yaribushi'], { text: '擊退鐵藏的手下' }), K('T_yukimi', 8, ['ashigun', 'bushi'], { text: '擊退鐵藏的手下' }),
        { t: 'fn', map: 'T_yukimi', text: '對付鐵藏', run: (q, done) => tetsu(done) },
        END('T_yukimi', [say('鐵藏', '玄齋那傢伙，連自己來都不敢？'), 蒼('他說不接你的帖。'), say('鐵藏', '（大笑）還是一樣。好，那就換我去找他。'), say('鐵藏', '小子，你的刀……是玄齋教的？'), say('鐵藏', '……難怪。跟他一樣，只會守。'), nar('（鐵藏轉身離開。）')])],
      bark: [['', ''], ''],
      after: [say('玄齋', '他說我只會守？……他說得對。'), say('玄齋', '（看著自己的手）所以，我一直贏不了他。')] }]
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
    if (o.to) { const [x, y, cb, v] = o.to, dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy), s = Math.min(d, v * SC.depth(o.y)); o.st = 'idle'; if (d < 3) { o.to = null; o.clip = u.act.idle; o.t0 = G.t; if (o.hf) o.face = o.hf; cb && cb(); return; } o.x += dx / d * s; o.y += dy / d * s; if (Math.abs(dx) > 2) o.face = dx > 0 ? 1 : -1; if (o.clip !== u.act.walk) { o.clip = u.act.walk; o.t0 = G.t; } return; }   /* 走過去（go9） */
    if (o.pose) { if (o.clip9 !== o.pose) { o.clip9 = o.pose; o.clip = u.act[o.pose] || u.act.idle; o.t0 = G.t; o.st = o.once ? 'atk' : 'idle'; } return; }   /* 固定動作（pose） */
    if (o.st === 'atk') { const ms = (G.t - o.t0) * 16.7, dur = G.ANIM.dur(o.clip) || 700;
      if (!o.hit && ms >= dur * 0.45) { o.hit = 1; const e = o.tg; if (alive(e) && Math.hypot(e.x - o.x, (e.y - o.y) * 1.4) < HH() * 2.2) { if (o.pct && !e.boss) e.hp = Math.max(1, e.hp - e.hpMax * o.pct * (e.elite ? 0.3 : 1));   /* pct＝每一下至少扣這個比例：不管等級，他們都真的打得倒妖怪 */ G.damageOni(e, o.dmg || (o.k === 'gensai' ? 1.1 : 0.6), false); if (!alive(e)) { e._kb = o.k; o.n = (o.n || 0) + 1; } if (G.VX && G.VX.impact) G.VX.impact({ x: e.x, y: e.y, z: 0.6 }); } }
      if (ms >= dur) { o.st = 'idle'; o.clip = u.act.idle; o.t0 = G.t; o.cd = 40 + Math.random() * 40; } return; }
    o.cd--; const e = near(o); let tx, ty, reach = false;
    if (e) { const sd = o.x < e.x ? -1 : 1; tx = e.x + sd * HH() * 1.1; ty = e.y + 6; o.face = e.x > o.x ? 1 : -1; reach = Math.hypot(e.x - o.x, (e.y - o.y) * 1.4) < HH() * 1.5; }
    else if (o.home) { tx = o.home[0]; ty = o.home[1]; } else { const i = Math.max(0, crew.indexOf(o)); tx = H.x - (H.face || 1) * HH() * (1.2 + i * 0.55); ty = H.y + [14, -16, 34][i]; }
    const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
    if (reach && o.cd <= 0) { o.st = 'atk'; o.hit = 0; o.tg = e; const A = ['atk1', 'atk2', 'atk3'].filter(a => u.act[a]); o.clip = u.act[A[Math.floor(Math.random() * A.length)]]; o.t0 = G.t; return; }
    if (d > (e ? 8 : 40)) { const s = Math.min(d, e ? 3 : 2.8), nx = o.x + dx / d * s, ny = o.y + dy / d * s; if (!SC.walkable || SC.walkable(nx, ny)) { o.x = nx; o.y = ny; } else o.x = nx; if (!e) o.face = dx > 0 ? 1 : -1;
      if (o.clip !== u.act.walk) { o.clip = u.act.walk || u.act.idle; o.t0 = G.t; } }
    else { if (!e && o.hf) o.face = o.hf; if (o.clip !== u.act.idle) { o.clip = u.act.idle; o.t0 = G.t; } } }
  function drop(o) { if (o) G.NPC = G.NPC.filter(n => n !== o); return null; }
  /* 借隊伍：DJ.crewOn([[誰, x, y, 其他設定]…]) → { L, off() }；說話時人站在原地，off() 收掉 */
  DJ.crewOn = L => { if (CW) CW.L.forEach(drop); const c = CW = { sid: SC.id, L: L.map(([k, x, y, p]) => mk(k, x, y, 0, p)) }; c.off = () => { c.L.forEach(drop); if (CW === c) CW = null; }; return c; };
  DJ.say2 = (o, t9) => say2(o, t9); DJ.onto = onto; DJ.cnt = cnt; DJ.go9 = go9; DJ.pose = pose;
  /* 說話前站好：L＝[[人, 往前幾個人高, 上下幾個人高]…]，以主角面前為準，各站各的位子；全部走到（最多 3 秒）才叫 cb。人可以是隊伍的演員，也可以是 AMB 的人 */
  DJ.lineUp = (L, dir, cb) => { const k = HH() * SC.depth(H.y), W9 = SC.def.w; let n = 0; const d9 = (dir > 0 ? H.x + k * 3.6 > W9 - 90 : H.x - k * 3.6 < 90) ? -dir : dir, T0 = G.t; H.face = d9;
    for (const [o, a, b] of L) { const f9 = a < 0 ? d9 : -d9, oth = G.AMB.list.filter(m => m !== o && m.x > -900 && !L.some(q9 => q9[0] === m)); let q = null; for (const c of [0, 0.7, 1.4, -0.6]) { const x = H.x + d9 * (a + Math.sign(a) * c) * k, y = H.y + b * k, s9 = (SC.snap && SC.snap(x, y, 'walk', 140)) || [x, H.y]; if (!q) q = s9; if (!oth.some(m => Math.abs(m.x - s9[0]) < k * 0.6 && Math.abs(m.y - s9[1]) < k * 0.6)) { q = s9; break; } }   /* 位子上已經有人就再往外一點 */ if (o.djB) { o.leash = 0; o.home = q; o.hf = f9; go9(o, q[0], q[1], () => { o.face = f9; n++; }, 3.6); } else { o.hold = false; o.st = 'walk'; o.tx = q[0]; o.ty = q[1]; const s0 = o.spd; o.spd = 2.4; o.onArrive = m => { m.hold = true; m.px = m.x; m.py = m.y; m.spd = s0; m.face = f9; n++; }; } }
    const w = () => { if (n >= L.length || G.t - T0 > 180) { for (const [o] of L) if (o.djB && o.to) { o.x = o.to[0]; o.y = o.to[1]; o.to = null; o.face = o.hf; } return settle(null, cb); } G.STORY.later(6, w); }; w(); };
  (function hk() { if (!G.STORY || !G.STORY.step) return setTimeout(hk, 80); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0();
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
  const up = e => e && e.st !== 'dead' && e.hp > 0 && !(e.delay > 0), mine = d => G.E.filter(e => e.qid === d.id && up(e)), K9 = y => HH() * SC.depth(y), OBJ = n => 'a/p/objs/obj_' + n + '.webp';
  const say9 = (L, cb) => { if (!G.DLG.active()) G.DLG.start(L, cb); }, qfx = (u, c, o) => { if (G.QSTAGE) G.QSTAGE.play(u, c, o); }, warn1 = (r, i, L) => { r.said = r.said || {}; if (r.said[i]) return 0; r.said[i] = 1; say9(L); return 1; };
  let RP = [], rNote = null;   /* 擺出來的東西、畫面上的一行提示 */
  const rProp = (src, x, y, o) => { const k = 'zs_' + src.replace(/\W/g, '_'); G.ASSET.img(k, src).catch(() => {}); const n = Object.assign({ qsimg: k, x, y, base: 1, face: 1, name: '', deco: 1, hold: true, keep: 1, _evc: 1, _qsKeep: 1 }, o || {}); G.NPC.push(n); RP.push(n); return n; };
  const RULE = {
    /* 保住漁網；大鬼丸的最後一下留給新八 */
    dj_d1: { on(r) { r.net = rProp(OBJ('net_tangle'), 640, 560, { wk: 1.2 }); r.hp = 100; }, tick(r, d, s) { const [x, y] = [r.net.x, r.net.y]; let n = 0; for (const e of mine(d)) { if (Math.hypot(e.x - x, (e.y - y) * 1.4) < K9(y) * 1.1) n++; else if (!e._net && (G.t + (e.x | 0)) % 240 === 0 && Math.hypot(e.x - H.x, e.y - H.y) > 160) e._net = 200; if (e._net > 0) { e._net--; const dx = x - e.x, dy = y - e.y, D = Math.hypot(dx, dy); if (D > 30 && (e.st === 'walk' || e.st === 'idle')) { const nx = e.x + dx / D * 1.3, ny = e.y + dy / D * 1.0; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } } } }
        if (n) { r.hp = Math.max(0, r.hp - n * 0.12); r.net.jit = Math.sin(G.t) * 2; warn1(r, 0, [say('漁夫', '網！別讓牠們碰到網！')]); if (r.hp <= 0) { r.hp = 60; r.bad++; G.UI.toast('網被扯破了一角，漁夫趕緊補上'); } } else r.net.jit = 0; rNote = '漁網　' + Math.ceil(r.hp) + '%';
        const b = s.elite && mine(d).find(e => e.elite === s.elite); if (!b || r.fin) return; b.spare = 1; if (b.hp > b.hpMax * 0.12) return; r.fin = 1; b.stun = 9999; b._net = 0; for (const e of mine(d)) if (e !== b) { e.hp = 0; e.st = 'dead'; e.t = 0; try { G.RPG.onKill(e); } catch (x9) {} }
        say9([蒼('新八。最後一下，你來。'), say('新八', '我、我嗎？……（閉上眼睛，又趕快張開）喝啊！')], () => { const o = bud, hit = () => { b.spare = 0; b.stun = 0; b.hp = 1; G.damageOni(b, 50, true); if (up(b)) { b.hp = 0; b.st = 'dead'; b.t = 0; try { G.RPG.onKill(b); } catch (x9) {} } }; if (!o || !o.u) return hit(); let t = 0; const st9 = () => { if (!up(b)) return; if (++t > 160 || Math.hypot(o.x - b.x, o.y - b.y) < HH() * 1.2) { o.face = b.x > o.x ? 1 : -1; o.st = 'atk'; o.hit = 1; o.clip = o.u.act.atk3 || o.u.act.atk1; o.t0 = G.t; return G.STORY.later(14, hit); } const dx = b.x - o.x, dy = b.y - o.y, D = Math.hypot(dx, dy) || 1; o.x += dx / D * 3; o.y += dy / D * 2; G.STORY.later(1, st9); }; G.STORY.later(2, st9); }); } },
    /* 千鶴守左邊，你守右邊 */
    dj_d2: { on(r) { r.x = 836; rProp(OBJ('survey_stake'), 836, 560, { wk: 0.36 }); rProp(OBJ('survey_stake'), 836, 780, { wk: 0.36 }); if (H.x < 900) H.x = 980; }, tick(r) { rNote = '你守右邊'; if (bud && bud.x > 800) bud.x = Math.max(700, bud.x - 4); if (r.cd > 0) { r.cd--; return; } if (H.x < r.x - 40) { r.t = (r.t || 0) + 1; if (r.t < 40) return; r.t = 0; r.cd = 240; r.bad++; if (r.bad === 1) say9([say('千鶴', '那邊是我的。')]); else if (r.bad === 2) say9([say('千鶴', '……左邊。你拿筷子的反邊。')]); else say2(bud, '……左邊。'); } else r.t = 0; } },
    /* 站在水窪裡打雷獸，整灘水一起麻 */
    dj_d3: { on(r) { r.W = [[560, 650], [1040, 690]]; r.W.forEach(([x, y]) => rProp('a/p/objs/tide_puddle.webp', x, y + 30, { aw: 390, ah: 112, a: 0.9 })); r.cd = 0; }, tick(r, d) { rNote = '把雷獸引到水窪裡'; const inW = (o, w) => Math.abs(o.x - w[0]) < 160 && Math.abs(o.y - w[1]) < 42; if (r.cd > 0) { r.cd--; return; }
        for (const w of r.W) { const L = mine(d).filter(e => inW(e, w)), hb = bud && inW(bud, w), hh = inW(H, w); if (G.t % 40 === 0) qfx('b_kappa', 'kappataisho_tide_wave', { x: w[0] + (Math.random() - 0.5) * 220, y: w[1] + 10, size: K9(w[1]) * 0.9, by: 'w', anc: 'b', tpf: 6, a: 0.4 }); if (!L.length || !(hb || hh) || !L.some(e => e.flash > 0 || e.st === 'hurt')) continue; r.cd = 260; r.n = (r.n || 0) + 1;
          const zap = () => { for (let i = 0; i < 6; i++) G.STORY.later(i * 5, () => qfx('b_gd_eqfx', 'fx_thunder_hit', { x: w[0] + (Math.random() - 0.5) * 280, y: w[1] + (Math.random() - 0.5) * 50, size: K9(w[1]) * 1.4, by: 'w', tpf: 2, add: 1 })); SC.shake = 6; for (const e of L) { e.stun = Math.max(e.stun || 0, 150); G.damageOni(e, 3, true); } if (hb && bud) { bud.st = 'idle'; bud.cd = 150; bud.clip = bud.u && (bud.u.act.hurt || bud.u.act.idle) || bud.clip; } if (inW(H, w) && G.hurtHero) G.hurtHero(Math.round(H.hpMax * 0.06), H.x); };
          if (r.n === 1) say9([say('鬼塚', '我站在水裡打，會怎樣？'), nar('（啪滋——）'), { do: zap }, say('獵戶', '他自己也倒了！')]); else zap(); return; } } },
    /* 新八站前面，你護住他的背後 */
    dj_d4: { on(r) { if (RL.ore) rProp(ORE, RL.ore[0], RL.ore[1], { wk: 1.05 }); say9([say('新八', '蒼真哥，後、後面交給你了！')]); r.cd = 0; }, tick(r, d) { rNote = '護住新八的背後'; if (!bud || !bud.u) return; if (r.cd > 0) { r.cd--; return; } const k = K9(bud.y), b = mine(d).find(e => (e.x - bud.x) * (bud.face || 1) < -10 && Math.hypot(e.x - bud.x, (e.y - bud.y) * 1.4) < k * 1.3); if (!b) { r.t = 0; return; } r.t = (r.t || 0) + 1; if (r.t < 130) return; r.t = 0; r.cd = 300; r.bad++; qfx('x2_core', 'fx_hit_blunt', { x: bud.x, y: bud.y - k * 0.5, size: k * 0.8, by: 'h', tpf: 2 }); if (r.bad === 1) say9([say('新八', '哇！……我沒有回頭！')]); else say2(bud, '哇！'); } },
    /* 三群狐火，只有一群是真的 */
    dj_d5: { on(r) { r.set = 0; }, tick(r, d) { const L = mine(d); if (!r.set) { if (L.length < 4 || G.E.some(e => e.qid === d.id && e.delay > 0)) return; r.set = 1; r.real = Math.random() * 3 | 0; const C = [[-300, 10], [0, -70], [300, 10]]; L.forEach((e, i) => { e._g = e.elite ? r.real : i % 3; const c = C[e._g], p = SC.snap(H.x + c[0] + (i % 2) * 46, H.y + c[1] + (i % 4) * 14, 'walk', 260); if (p) { e.x = p[0]; e.y = p[1]; } e.hp0 = e.hp; });
          G.STORY.later(16, () => say9([say('千鶴', '一、二、三……' + ['左邊', '後面', '右邊'][r.real] + '那群，沒有跟著我的呼吸動。那是真的。')])); return; }
        rNote = '只有一群是真的'; const br = Math.sin(G.t * 0.05); for (const e of L) { if (e._g === undefined) continue; if (e._g === r.real) continue; e.alpha = 0.72 + br * 0.24; e.atk = 1; if (e.hp < e.hp0) { qfx('fx_foeorb', 'fox', { x: e.x, y: e.y - 30, size: K9(e.y) * 1.2, tpf: 3, add: 1 }); e.hp = 0; e.st = 'dead'; e.t = 90; try { G.RPG.onKill(e); } catch (x9) {} r.bad++; if (G.hurtHero) G.hurtHero(Math.round(H.hpMax * 0.03), e.x); warn1(r, 0, [say('千鶴', '不是那群。你沒在聽。')]); } }
        if (!L.some(e => e._g === r.real || e._g === undefined)) for (const e of L) { qfx('x2_core', 'fx_smoke', { x: e.x, y: e.y - 20, size: K9(e.y), by: 'w', tpf: 3, a: 0.7 }); e.hp = 0; e.st = 'dead'; e.t = 90; try { G.RPG.onKill(e); } catch (x9) {} } } },
    /* 別把人打下橋；最後跟黑田一對一 */
    dj_d6: { on(r, d, s) { r.cd = 0; }, tick(r, d, s) { const L = mine(d); rNote = s.elite && r.duel ? null : '別把人打下橋'; if (r.cd > 0) r.cd--; for (const e of L) { if (r.cd > 0 || !(e.st === 'hurt' || e.kb || e.flash > 0)) continue; const k = K9(e.y), dir = Math.sign(e.x - H.x) || 1; if (SC.walkable(e.x + dir * k * 0.55, e.y) && SC.walkable(e.x, e.y + k * 0.4) && SC.walkable(e.x, e.y - k * 0.4)) continue; r.cd = 260; r.bad++; e.kb = 0; e.stun = Math.max(e.stun || 0, 50); const p = SC.snap(e.x - dir * k * 1.1, e.y, 'walk', 120); if (p) { e.x = p[0]; e.y = p[1]; } if (bud) { bud.x = e.x - dir * 20; bud.y = e.y + 6; bud.face = dir; } if (r.bad === 1) say9([say('鬼塚', '（抓住他的衣領）喂！堅田師兄說，不可以把人弄濕！')]); else say2(bud, '喂！會掉下去！'); break; }
        const b = s.elite && L.find(e => e.elite === s.elite); if (b && !r.duel && L.length > 1) { r.duel = 1; G.STORY.later(20, () => say9([say('浪人頭', '你們都退開。我跟他打。'), say('鬼塚', '……蒼真，不准輸喔。')], () => { for (const e of mine(d)) if (e !== b) { qfx('x2_core', 'fx_smoke', { x: e.x, y: e.y - 20, size: K9(e.y), by: 'w', tpf: 3, a: 0.7 }); e.hp = 0; e.st = 'dead'; e.t = 90; try { G.RPG.onKill(e); } catch (x9) {} } if (bud) bud.cd = 9e4; })); } } },
    /* 守住墓碑 */
    dj_m2: { on(r) { r.g = rProp(OBJ('sword_grave'), 836, 470, { wk: 0.75 }); rProp(OBJ('sake_jar'), 884, 476, { wk: 0.3 }); r.cd = 0; say9([say('玄齋', '酒可以灑。石頭，不能倒。')]); }, tick(r, d) { rNote = '別讓牠們碰到墓碑'; const { x, y } = r.g; if (r.cd > 0) { r.cd--; r.g.jit = r.cd > 240 ? Math.sin(G.t) * 2 : 0; }
        for (const e of mine(d)) { if (!e._gv && (G.t + (e.x | 0)) % 260 === 0) e._gv = 220; if (e._gv > 0) { e._gv--; const dx = x - e.x, dy = y + 20 - e.y, D = Math.hypot(dx, dy); if (D > 24 && (e.st === 'walk' || e.st === 'idle')) { const nx = e.x + dx / D * 1.2, ny = e.y + dy / D; if (SC.walkable(nx, ny)) { e.x = nx; e.y = ny; } } }
          if (r.cd <= 0 && Math.hypot(e.x - x, (e.y - y) * 1.4) < K9(y) * 0.75) { r.cd = 280; r.bad++; e._gv = 0; if (r.bad === 1) say9([say('玄齋', '……師父，失禮了。')]); } } } } };
  Object.assign(RULE, NEWR());
  let RN = null;
  function ruleStep(d, s) { const R9 = d && s && s.t === 'kill' && RULE[d.id], i = R9 ? d.steps.indexOf(s) : -1, key = R9 ? d.id + ':' + i + ':' + SC.id : ''; if (!R9) { if (RN && d && s && s.t === 'goto' && RN.key.startsWith(d.id + ':') && RN.key.endsWith(':' + SC.id)) { rNote = null; for (const n of RP) if (!G.NPC.includes(n)) G.NPC.push(n); return; } if (RN) ruleOff(); return; }   /* 打完講話的時候，擺出來的東西還在 */
    if (RN && RN.key !== key) ruleOff(); if (!RN) { const r = RL[d.id] = RL[d.id] && i > 1 ? RL[d.id] : { bad: 0 }; r.set = 0; r.duel = 0; r.fin = 0; r.cd = 0; RN = { key, r, R9 }; R9.on(r, d, s); }
    for (const n of RP) if (!G.NPC.includes(n)) G.NPC.push(n); try { R9.tick(RN.r, d, s); } catch (x) { console.warn('djrule', x); } }
  function ruleOff() { RN = null; rNote = null; G.NPC = G.NPC.filter(n => !RP.includes(n)); RP = []; }
  (function hkN() { if (!G.UI || !G.UI.draw || !G.SUMI) return setTimeout(hkN, 90); const u0 = G.UI.draw; G.UI.draw = function () { const r = u0.apply(this, arguments); if (rNote && RN && G.mode === 'play' && !G.DLG.active() && !(G.QSTAGE && G.QSTAGE.Z && G.QSTAGE.Z.note)) try { G.SUMI.note(rNote); } catch (x) {} return r; }; })();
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
      G.DLG.start([say('鐵藏', '玄齋的徒弟？……他自己不敢來？'), say('鐵藏', '好啊。讓我看看他教出了什麼。')], () => {
        const enc = B.start('fumu_tetsuzo', { x: c[0] + 220, y: c[1], lv: (G.RPG.d().lv || 1) + 3, sub: '道摩的家臣', onWin: () => { TZ = null; done(); } }); if (!enc) { done(); return; }
        enc.v.summoned = 1; TZ = { enc, done }; }); }, () => done()); }
  (function hkR() { if (!G.NPCLIFE || !G.NPCLIFE.step) return setTimeout(hkR, 80); const s0 = G.NPCLIFE.step; G.NPCLIFE.step = function () { s0(); if (!TZ) return; const { enc, done } = TZ;
    if (SC.id !== 'T_yukimi' || enc.done) { TZ = null; return; } const u = enc.units[0]; if (!u || u.hp > u.hpMax * 0.3) return;
    TZ = null; enc.done = true; G.E = G.E.filter(e => !enc.units.includes(e)); B.enc = null; if (B.fx) B.fx.length = 0; if (G.VX && G.VX.smoke) G.VX.smoke({ x: u.x, y: u.y, z: 0.5 * HH(), n: 8 });
    G.UI.banner('鐵藏撤退了', ''); done(); }; })();

  /* ---------- 頭上「！」：道場裡有委託可接的人 ---------- */
  (function hkU() { if (!G.UI || !G.UI.draw) return setTimeout(hkU, 80); const u0 = G.UI.draw; G.UI.draw = function () { const r = u0.apply(this, arguments);
    if (SC.id !== DM || G.mode !== 'play' || G.DLG.active() || !st().on || (DJ.LS && DJ.LS.on) || G.E.some(alive)) return r;   /* 有人打進來的時候不畫 */
    try { const ctx = G.ctx; for (const n of G.NPC) { if (!n.djc || n._djHide || n.x < -900 || n._top === undefined || !(n.alpha > 0.05) || !DJ.qMark(n.djc)) continue;   /* 人還沒出現就不畫記號，跟著人一起淡入 */ const dp = SC.depth(n.y), h0 = (n.y - n._top) / dp; n._hh = n._hh === undefined ? h0 : n._hh + (h0 - n._hh) * (h0 < n._hh ? 0.2 : 0.01);   /* 頭的高度：坐著就低、揮刀時不跟著刀尖跳 */
      const p = SC.overPt(n, n._hh * dp),   /* 第三個值＝他站的那一排：遠近鏡頭要用它換算（原本沒給，記號掉到身上、跑到旁邊） */ fs = 18 * G.FS(), b = Math.sin(G.t * 0.12) * 3 - fs * 0.7 - (G.UI.near && G.UI.near.amb === n ? 24 * G.FS() : 0);   /* 靠近時頭上有名牌：放在名牌上面 */
      ctx.save(); ctx.globalAlpha *= Math.min(1, n.alpha); ctx.font = '900 ' + fs + 'px ' + G.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(40,24,8,.85)'; ctx.strokeText('！', p.x, p.y + b); ctx.fillStyle = '#f3c84a'; ctx.fillText('！', p.x, p.y + b); ctx.restore(); } } catch (x) {}
    return r; }; })();

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page || !I.page._dj2) return setTimeout(hkT, 500); if (I.page._dj3) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'dojo') return r;
    try { const qs = () => (G.SAVE.data.qs = G.SAVE.data.qs || {}), fin = ids => { for (const id of ids) qs()[id] = { s: Q.by[id].steps.length, k: 0, done: 1, t: Date.now() }; G.SAVE.markDirty(); try { Q.build(); } catch (x) {} };
      u.grid([['道場任務全部完成', () => { fin(QS.map(d => d.id)); G.UI.toast('道場任務 ' + QS.length + ' 條已完成'); }],
        ['道場任務重置', () => { for (const d of QS) delete qs()[d.id]; G.SAVE.markDirty(); try { Q.build(); } catch (x) {} G.UI.toast('道場任務已重置'); }],
        ['解鎖到目前段位', () => { const r = rk(); fin(QS.filter(d => d.r < r).map(d => d.id)); G.UI.toast('目前段位以前的任務已完成'); }]], u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._dj3 = 1; I.page._dj2 = 1; I.page._dj = 1; })();
})();
