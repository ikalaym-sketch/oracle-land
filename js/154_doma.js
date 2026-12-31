/* ==========================================================================
 * 神諭之地 — 154_doma.js
 * 版本    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 道摩與三家臣
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            640　62_doma
 *           1460　154_doma
 *           1630　177_fumu
 *           1640　178_fumu2
 *           1860　201_majin
 *           2750　293_doma_more
 * ========================================================================== */

/* ■ 62_doma
 * 說明    : 道摩前期出場（企劃書 v3.2）：在既有任務最後加一段過場（加在最後，不影響進行中的存檔步驟）。
 *           第 1 章 後山人影撿走碎片／第 2 章 水閘上正面對話／第 5 章 夜襲後在鳥居外／第 6 章 只聞其聲／
 *           第 7 章 紙閣抉擇後／第 8 章 刺客失敗後。說話時由 59_stage 用頭目圖集站上畫面。
 *           台詞為初版，之後由對話擴寫（slot＝doma:chNN）取代。
 * 依賴    : 53_quest（Q.by、Q.say）、59_stage。
 */
G.MOD(640, '62_doma', (function () {
  'use strict';
  const Q = G.QST; if (!Q) return; const say = Q.say, C = k => Q.choice ? Q.choice(k) : null;
  const ADD = {
    c1_after: { map: 'hub_mountain', text: '到神社後山看看封印石', lines: G.LN('62_doma.1') },
    c2_m3: { map: 'W_R02_04', text: '水閘上的黑衣人', lines: G.LN('62_doma.2') },
    c5_after: { map: 'hub_shrine', text: '鳥居外的人影', lines: G.LN('62_doma.3') },
    c6_after: { map: 'hub_shrine', text: '拜殿前的符紙', lines: G.LN('62_doma.4') },
    c7_m3: { map: 'W_R07_05', text: '紙閣外的影子', lines: [
      ...G.LN('62_doma.5'), say('doma', () => C('c7_paper') === 'seal' ? '封印？……你總是選比較難的那條路。' : '燒了也好。那些紙，留著只會招來更多人。'),
      ...G.LN('62_doma.6')] },
    c8_m2: { map: 'Q_post_nikko', text: '密信的主人', lines: G.LN('62_doma.7') } };
  const fix = L => L.map(l => typeof l.text === 'function' ? Object.assign({}, l, { text: l.text() }) : l);
  for (const id in ADD) { const q = Q.by[id], a = ADD[id]; if (!q || q._doma) continue; q._doma = 1;
    q.steps.push({ t: 'cut', map: a.map, text: a.text, slot: 'doma:' + id, lines: () => fix(a.lines) }); }
}));

/* ■ 154_doma
 * 154_doma.js
 * 說明    : 劇情補完・支線第 4 批「道摩的記憶」（5 段）。
 *           ‧ 主線推進到指定章節後，章節地圖出現「舊記憶的殘頁」；調查後播回憶（舊紙色濾鏡），最後回到現在由夥伴說一句。
 *             1 善良（第 2 章後・沉根沼澤）2 失望（第 5 章後・炭里大街）3 被拒絕（第 7 章後・古都晝之町）
 *             4 失去（第 9 章後・古都夜之町）5 相信力量（第 11 章後・黃泉之門）
 *           ‧ 讀完 5 段：立約殿與道摩開戰時多一個選項「把你的記憶說給他聽」。
 *             非魔化：道摩血量 −50%（戰鬥縮短），結局後日談多一段道摩離開；魔化：血量 −20%，戰後恢復神智說最後一句。
 *           ‧ 記錄：flags.domaMem（讀到第幾段）、flags.domaTold。
 * 依賴    : 53_quest、26_boss（B.start／onEnd）、102_fstory（enc.majin）、54_story_c（c12_end）
 */
G.MOD(1460, '154_doma', (function () {
  const Q = G.QST, B = G.BOSS, SC = G.SC, ctx = G.ctx; if (!Q || !B) return;
  const F = G.FN.flags, D = G.FN.isDone, act = G.FN.act;
  let mem = false; const on = act(() => { mem = true; }), off = act(() => { mem = false; });
  const P = id => !!(G.PARTY && G.PARTY.list && G.PARTY.list.some(p => p && p.id === id));
  const M = [
    { need: () => !!F().boss_W_R02_06, map: 'W_R02_03', dx: 200, title: '殘頁・善良', lines: [...G.LN('154_doma.1'), off,
      ...G.LN('154_doma.2')] },
    { need: () => !!F().boss_W_R05_07, map: 'W_R05_01', dx: -220, title: '殘頁・失望', lines: [...G.LN('154_doma.3'), off,
      ...G.LN('154_doma.4')] },
    { need: () => !!F().boss_R07_OSAKABE_TRIAL, map: 'Q_kyoto_day', dx: 200, title: '殘頁・被拒絕', lines: [...G.LN('154_doma.5'), off,
      ...G.LN('154_doma.6')] },
    { need: () => !!F().boss_BG_R09_TS01, map: 'Q_kyoto_night', dx: -200, title: '殘頁・失去', lines: [...G.LN('154_doma.7'), off,
      ...G.LN('154_doma.8')] },
    { need: () => !!F().boss_BG_R11_IZ01, map: 'W_R11_05', dx: 200, title: '殘頁・相信力量', lines: [...G.LN('154_doma.9'), off,
      ...(P('ibaraki') ? G.LN('154_doma.11') : []), ...(P('kuzuha') ? G.LN('154_doma.12') : []),
      ...(P('hayate') ? G.LN('154_doma.13') : []), ...G.LN('154_doma.10')] }];
  /* 殘頁的調查點 */
  M.forEach((m, i) => Q.add({ id: 'dm_mem' + (i + 1), ch: [2, 5, 7, 9, 11][i], title: '道摩的記憶・' + m.title.replace('殘頁・', ''), desc: '某個地方，留著一張不屬於現在的紙。',
    need: () => m.need() && (i === 0 || D('dm_mem' + i)), reward: { exp: 300 + i * 100 },
    steps: [{ t: 'look', map: m.map, at: 'center', dx: m.dx, label: '舊記憶的殘頁', text: '調查「舊記憶的殘頁」', lines: [on, ...m.lines] }],
    done() { F().domaMem = i + 1; if (i === 4) G.UI.banner('道摩的記憶', '五段都讀完了——立約殿多了一個選項'); } }));
  /* 回憶濾鏡 */
  const dw0 = G.drawWorld; G.drawWorld = function () { dw0.apply(this, arguments); if (!mem) return; if (!G.DLG.active()) { mem = false; return; }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const W = ctx.canvas.width, Hh = ctx.canvas.height; ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(230,200,150,.85)'; ctx.fillRect(0, 0, W, Hh);
    ctx.globalCompositeOperation = 'source-over'; const g = ctx.createRadialGradient(W / 2, Hh / 2, Hh * 0.3, W / 2, Hh / 2, Hh * 0.9); g.addColorStop(0, 'rgba(60,40,20,0)'); g.addColorStop(1, 'rgba(60,40,20,.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh); ctx.restore(); };
  /* 立約殿：把記憶說給他聽 */
  if (B.start) { const bs0 = B.start; B.start = function (id) { const enc = bs0.apply(this, arguments);
    if (enc && id === 'doma' && SC.id === 'W_R12_04' && (F().domaMem || 0) >= 5 && !F().boss_W_R12_04) { enc._mem = 1;
      G.STORY.later(40, () => { if (B.enc !== enc) return; G.DLG.start([...G.LN('154_doma.14'), { choice: [
        { label: '把你的記憶說給他聽', then: [...G.LN('154_doma.15'),
          act(() => { F().domaTold = 1; G.SAVE.markDirty(); for (const u of enc.units) { const k = enc.majin ? 0.8 : 0.5; u.hp = Math.round(u.hp * k); }
            G.UI.banner('道摩動搖了', enc.majin ? '魔化的力量鬆動了　血量 −20%' : '他握刀的手在發抖　血量 −50%'); })] },
        { label: '拔刀', then: G.LN('154_doma.16') }] }]); }); }
    return enc; }; }
  const oe0 = B.onEnd; B.onEnd = function (enc) { if (oe0) oe0.apply(this, arguments); if (enc && enc.id === 'doma' && SC.id === 'W_R12_04') F().domaMajinEnd = !!enc.majin;
    if (enc && enc._mem && F().domaTold) G.STORY.later(220, () => { if (G.DLG.active()) return; G.DLG.start(enc.majin ? G.LN('154_doma.17')
      : G.LN('154_doma.18')); }); };
  /* 結局後日談：道摩離開 */
  { const q = Q.by.c12_end, s = q && q.steps[0]; if (s) { const L0 = s.lines; s.lines = function () { const L = (typeof L0 === 'function' ? L0.apply(this, arguments) : L0 || []).slice();
      if (F().domaTold && !F().domaMajinEnd) L.push(...G.LN('154_doma.19'));
      return L; }; } }
}));

/* ■ 177_fumu
 * 內容    : ・三人：玄朔（冷靜寡言、用符）、鐵藏（大嗓門、扛旗持槍）、朱鷺（女，身手快、嘴巴毒）。
 *           ・寶珠被奪：改由該章負責的家臣衝進來搶玉、轉身逃走（取代黑紙鶴）；第一次見到某人時白丸／小雪會介紹。
 *           ・追回：道摩軍事件最後一波由「拿著那顆玉的家臣」帶隊，打完他丟下玉逃走。
 *           ・道摩抓捕妖怪第 2 波、妖怪村外敵來襲第 3 波：精英換成家臣（附出場與撤退台詞）。
 * 存檔    : flags.fumuSeen（{gensaku:1,…} 見過誰）；flags.jw[c].who（玉在誰手上，由 173 寫入）。
 * 依賴    : 173_jewels（G.JW）、22_event（G.EV.H.wave 的 onE）、12_anim、88_rune（G.AFX）。
 */
G.MOD(1630, '177_fumu', (function () {
  'use strict';
  const F = G.FN.flags, SC = G.SC, ctx = G.ctx, say = G.FN.say, nar = G.FN.nar, rnd = G.FN.pick;
  const KEYS = ['gensaku', 'tetsuzo', 'toki'];
  const R = {
    gensaku: { n: '玄朔', intro: [['shiro', '戴烏帽的那個……是道摩的家臣。封務眾的玄朔。'], ['xue', '（護符裡傳來小雪的聲音）他身上的符，全是封東西用的。……小心，他從不多說一句話。']],
      sn: j => '（一個戴烏帽的男人無聲地走近。一張黑符貼上' + j + '，玉光一暗，就落進了他的袖子裡。）', s: ['……收。'], run: ['……（他轉身，像影子一樣退進了人群。）'],
      app: ['……結陣。', '……封。', '……上次的符，還你。'], lose: ['……今日，到此。', '……退。'], give: '……玉，還你。今日，到此。',
      drop: j => '（玄朔袖中的黑符燒成了灰，' + j + '滾了出來。抬頭時，他已經不在了。）', again: ['shiro', '又是玄朔。……那傢伙連腳步聲都沒有。'] },
    tetsuzo: { n: '鐵藏', intro: [['shiro', '扛旗的那個大個子——道摩的家臣，封務眾的鐵藏。'], ['xue', '（護符裡傳來小雪的聲音）封務眾……專門替道摩搶東西、抓妖怪的人。']],
      sn: j => '（一個扛著軍旗的壯漢踏地衝來，一把抓起了' + j + '。）', s: ['哈哈哈！' + '到手了！封務眾鐵藏，給我記住這個名字！'], run: ['想搶回去？去立約殿找我啊！'],
      app: ['封務眾鐵藏在此！誰敢擋路！', '小妖一隻也不許放！', '上回的帳，今天在這村子一起算！'], lose: ['痛痛痛……！好、好啊，你給我記著！', '撤、撤退！下次絕對不會輸！'], give: '拿去拿去！這破玉老子不要了！……你給我記著！',
      drop: j => '（鐵藏把' + j + '往地上一丟，扛起軍旗就跑。）', again: ['shiro', '又是那個大嗓門。……耳朵好痛。'] },
    toki: { n: '朱鷺', intro: [['shiro', '那道紅影是人！……道摩的家臣，封務眾的朱鷺。'], ['xue', '（護符裡傳來小雪的聲音）朱鷺……我聽過這個名字。她跑得比風還快。']],
      sn: j => '（一道紅影從高處掠下，刀背一挑，' + j + '就落進了她的手心。）', s: ['借走了。……反正你們也守不住。'], run: ['追得上就來啊，慢吞吞的巫女護衛。'],
      app: ['道摩大人要的東西，我來收。', '這隻小妖，我先訂了。', '上次被你追著跑，這次換我。'], lose: ['……嘖。今天算你運氣好。', '別得意，下次換我追你。'], give: '……嘖。這顆就還你，下次我連你的刀一起拿。',
      drop: j => '（朱鷺甩下' + j + '，翻身躍上屋頂，不見了。）', again: ['shiro', '朱鷺……又是她。'] } };
  /* 每章被奪時負責搶玉的人（第 1 章黑衣人早就偷走、第 9 章道摩親自帶走：只記帳，不演出） */
  const BY = { 1: 'toki', 2: 'gensaku', 3: 'gensaku', 4: 'toki', 5: 'tetsuzo', 6: 'gensaku', 7: 'gensaku', 8: 'toki', 9: 'toki', 10: 'gensaku', 11: 'gensaku' };   /* r3.508.0：第 3 章符＝玄朔、第 8 章扮僕從＝朱鷺（跟旁白一致） */
  const seen = () => F().fumuSeen || (F().fumuSeen = {}), mark = () => { G.SAVE.markDirty && G.SAVE.markDirty(); };
  const ok = k => !!(G.ENEMY_IDX && G.ENEMY_IDX[k]);
  function pre() { if (!G.ASSET || !G.ASSET.enemies || !G.ENEMY_IDX) return G.WAIT(pre, 400); G.ASSET.enemies(KEYS.filter(ok)); }
  pre();
  const holder = c => { const s = G.JW && G.JW.get(c); return (s && s.who) || BY[c] || 'toki'; };
  /* 第一次見到：介紹；之後：白丸一句 */
  function meet(k) { const r = R[k], L = []; if (!seen()[k]) { seen()[k] = 1; mark(); for (const l of r.intro) L.push(say(l[0], l[1])); } else if (Math.random() < 0.5) L.push(say(r.again[0], r.again[1])); return L; }
  /* ---------- 寶珠被奪：家臣衝進來搶玉、轉身逃走 ---------- */
  let CN = null;
  function steal(c, col) { const k = holder(c), u = G.ANIM.get('e_' + k); if (!u) { pre(); return false; }
    CN = { k, u, t0: G.t, col, f: G.H.face || 1, x0: G.H.x, y0: G.H.y, map: SC.id }; return true; }
  function stealLines(c, jn) { const k = holder(c), r = R[k]; return [nar(r.sn(jn)), say(r.n, r.s[0]), ...meet(k), say(r.n, r.run[0])]; }
  const T1 = 26, T2 = 40, T3 = 76;   /* 衝進來／搶／逃走（173 在第 80 格開對話） */
  function drawCine() { const c = CN; if (!c) return; const t = G.t - c.t0; if (t > T3 || SC.id !== c.map) { CN = null; return; }
    const u = c.u, X = u.act, d = SC.depth(c.y0), k = G.HERO_H * d, sc = G.HERO_H * d / (u.vm || u.refH || 140), f = c.f;
    const xa = c.x0 + f * k * 4.6, xb = c.x0 + f * k * 0.75; let x, face, rec, ms, al = 1, ghost = 0;
    if (t < T1) { const p = t / T1, e = 1 - (1 - p) * (1 - p); x = xa + (xb - xa) * e; face = -f; rec = X.walk; ms = t * 50; ghost = 1; al = Math.min(1, t / 6); }
    else if (t < T2) { x = xb; face = -f; rec = X.attack || X.idle || X.walk; ms = (t - T1) * 40; }
    else { const p = (t - T2) / (T3 - T2); x = xb + f * k * 5.2 * p * p; face = f; rec = X.walk; ms = t * 55; ghost = 1; al = 1 - Math.max(0, (t - (T3 - 14)) / 14); }
    const fr = G.ANIM.frameAt(rec, ms);
    if (ghost) for (let g = 2; g >= 1; g--) G.ANIM.draw(u, fr, x - face * k * 0.28 * g, c.y0, sc, face < 0, 0.18 * al / g);
    ctx.save(); ctx.globalAlpha = 0.3 * al; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, c.y0, 22 * d, 6 * d, 0, 0, 7); ctx.fill(); ctx.restore();
    G.ANIM.draw(u, fr, x, c.y0, sc, face < 0, al);
    /* 玉：先浮在主角面前，被抓走後跟著手 */
    const A = G.AFX; if (!A) return; const hx = c.x0 + f * k * 0.35, hy = c.y0 - k * 0.9 + Math.sin(t * 0.2) * 3;
    const q = t < T1 + 4 ? 0 : Math.min(1, (t - T1 - 4) / 8), mx = t < T2 ? hx + (x - face * k * 0.25 - hx) * q : x + face * k * 0.22, my = t < T2 ? hy + (c.y0 - k * 0.62 - hy) * q : c.y0 - k * 0.62;
    A.fr('x2_ling', 'fx_magatama', 0, mx, my, { size: k * 0.3, tint: c.col, a: al, add: 1 }); }
  const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); try { drawCine(); } catch (e) { console.warn('fumu', e); CN = null; } return r; };
  /* ---------- 追回：家臣丟下玉 ---------- */
  function recLines(c, jn, L) { const k = holder(c), r = R[k]; const rest = (L || []).filter((l, i) => !(i === 0 && !l.who && /灰|燼/.test(l.text)));
    return [say(r.n, r.give), nar(r.drop(jn)), ...rest]; }
  /* ---------- 事件用：精英換成家臣 ---------- */
  const name = k => '封務眾・' + R[k].n;
  function boss(k, kind, quiet) { return { elite: ok(k) ? k : 'doma_ritualist', onE: e => { if (!ok(k)) return; e.nmE = name(k); e.fumu = k; const r = R[k], a = r.app[kind] || r.app[0];
    if (quiet) G.UI.toast(name(k) + '：「' + a + '」'); else G.UI.banner(name(k), '「' + a + '」');   /* 合戰、城內爭奪畫面上方有血條，改用小提示 */ const L = meet(k); if (L.length && G.DLG && !G.DLG.active()) G.DLG.start([say(r.n, a), ...L]); } }; }
  const loseLine = k => say(R[k].n, rnd(R[k].lose));
  const tag = (e, k, kind, quiet) => boss(k, kind, quiet).onE(e);
  /* 道摩軍開場：帶隊的家臣先喊一句（之後每波換一句） */
  const ARMY = { gensaku: ['……前隊，進。', '……左翼，包。', '……結陣。'], tetsuzo: ['給我衝！一個都別放過！', '第二隊跟上！慢吞吞的晚飯沒得吃！', '老子親自上！'], toki: ['散開，從兩邊咬。', '別發呆，後面的跟上。', '……我自己來。'] };
  function armyIntro(k) { G.UI.banner('道摩軍・帶隊：' + name(k), '「' + ARMY[k][0] + '」'); }
  function armyWave(k, i) { const a = ARMY[k][Math.min(i, 2)]; if (a) G.UI.banner(name(k), '「' + a + '」'); }
  /* ---------- 懸賞（95 告示牌）：見過的家臣才貼；打倒後 20 小時再貼 ---------- */
  const BCD = 20 * 3600e3, bst = () => F().fumuB || (F().fumuB = {});
  function bountyOffer(map, lv) { const s = seen(), L = KEYS.filter(k => s[k] && ok(k) && Date.now() - (bst()[k] || 0) > BCD); if (!L.length || !map) return null; const k = rnd(L), r = R[k];
    return { id: 'fb' + k + Date.now().toString(36), t: 'elite', fk: k, map, lv, k: 0, n: 1, title: '懸賞：' + name(k), desc: '奉行所懸賞。道摩的家臣' + r.n + '在「' + ((G.D.scenes[map] || {}).name || map) + '」出沒，帶著手下搶東西。' }; }
  function bountyDone(k) { bst()[k] = Date.now(); mark(); }
  /* 道摩軍：最後一波＝拿著下一顆可追回寶珠的家臣（沒有就隨機一人） */
  function armyKey() { const J = G.JW; if (J && J.nextRec) { const c = J.nextRec(); if (c) return holder(c); } return rnd(KEYS); }
  /* ---------- 第 12 章：立約殿門前（被奪的玉越多，守門的家臣越多） ---------- */
  const GATE = G.DATA['177_fumu'].GATE;
  const GORD = ['tetsuzo', 'toki', 'gensaku'];
  function gateWho() { const J = G.JW, z = J ? J.count() : { stolen: 0, majin: 0 }, n = z.majin || z.stolen >= 4 ? 3 : z.stolen >= 2 ? 2 : 1, hold = [];
    if (J) for (let c = 1; c <= 11; c++) { const s = J.get(c); if (s && s.s === 'stolen' && !s.rec) { const k = s.who || BY[c]; if (k && !hold.includes(k)) hold.push(k); } }
    const L = hold.concat(GORD.filter(k => !hold.includes(k))).slice(0, n); return { on: GORD.filter(k => L.includes(k)), off: GORD.filter(k => !L.includes(k)), majin: !!z.majin, n }; }
  const gatePending = () => false && (() => { const sv = G.SAVE.data.qs && G.SAVE.data.qs.c12_m4; return !!(sv && !sv.done && sv.s === 0 && !F().fumuGate); })();   /* r3.259.0：門前守門停用，改成 178 的單挑＋道摩戰亂入 */
  function gateRun(q, done) { if (F().fumuGate) return done(); const g = gateWho(), L = [nar('（立約殿的石階下，站著' + (['', '一個', '兩個', '三個'][g.on.length]) + '熟悉的身影。）')];
    for (const k of g.off) L.push(...GATE[k].off.map(l => say(l[0], l[1])));
    for (const k of g.on) L.push(...GATE[k].hi.map(l => say(l[0], l[1])));
    for (const k of g.on) if (!seen()[k]) { seen()[k] = 1; L.push(say('shiro', '那是道摩的家臣——封務眾的' + R[k].n + '。')); }
    if (g.majin) L.push(say('shiro', '他們身上……也有黑氣。道摩把玉的力量分給了手下。'));
    else if (g.n === 1) L.push(say('shiro', '只剩' + R[g.on[0]].n + '一個。……玉大多在我們手上，他的人也散了。'));
    L.push(say('xue', '你們知道道摩想做什麼嗎？他會被所有人忘記的！'), say(R[g.on[0]].n, GATE[g.on[0]].ans), say('soma', '那就讓開。我們是去救他的。'));
    mark(); G.DLG.start(L, () => gateFight(g, done)); }
  function gateFight(g, done) { const id = SC.id, sol = ['doma_soldier', 'doma_spear_soldier', 'doma_shield_soldier'].filter(ok); G.QST.load(g.on.concat(sol)).then(() => { if (SC.id !== id) return;
      const c = (SC.def.nodes && SC.def.nodes.center) || [G.H.x + 260, G.H.y], lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1)) + 2, out = [];
      g.on.forEach((k, i) => { const e = G.spawnOni(c[0] + 150 + i * 70, c[1] + (i - 1) * 46, 20 + i * 20, lv + 1, k); if (!e) return; e.qid = 'c12_m4'; e.hp = e.hpMax = Math.round(e.hpMax * (g.majin ? 7 : 5.5)); e.atk = Math.round(e.atk * 1.4); e.ratio *= 1.12; e.elite = name(k); e.nmE = name(k); e.fumu = k; out.push(e); });
      for (let i = 0; i < 2 + g.on.length * 2 && sol.length; i++) { const e = G.spawnOni(c[0] + 60 + (i % 3) * 60, c[1] + ((i / 3 | 0) - 1) * 60, 40 + i * 14, lv - 1, sol[i % sol.length]); if (e) e.qid = 'c12_m4'; }
      G.UI.banner('立約殿・門前', '封務眾 ' + g.on.map(k => R[k].n).join('、'));
      const chk = () => { if (SC.id !== id) return; if (out.some(e => e.st !== 'dead' && G.E.includes(e))) return G.STORY.later(20, chk);
        F().fumuGate = 1; for (const k of g.on) F()['fumuG_' + k] = 1; mark(); const B = []; for (const k of g.on) B.push(...GATE[k].bye.map(l => say(l[0], l[1])));
        B.push(say('shiro', (g.on.length > 1 ? '他們' : '他') + '不是壞人。……只是跟了一個太會一個人承擔的人。'), nar('（石階上方，立約殿的門開了一條縫。）'));
        G.STORY.later(40, () => G.DLG.start(B, () => { for (const e of G.E) if (e.qid === 'c12_m4' && e.st !== 'dead') { e.hp = 0; e.st = 'dead'; } done(); })); };
      G.STORY.later(60, chk); }); }
  /* 不插新步驟（a/text 的 c12_m4:s0、173 的由來段都綁在第 1 步）：門前還沒打完時，第 1 步暫時當成自訂步驟（fn），打完再照原本的「前往」播台詞 */
  (function hookGate(n) { n = n || 0; const q = G.QST && G.QST.by && G.QST.by.c12_m4; if (!q || !G.BOSS || !G.BOSS.mapStart) { if (n < 300) setTimeout(() => hookGate(n + 1), 100); return; } if (q._fumu) return; q._fumu = 1;
    const st = q.steps[0], t0 = st.t; Object.defineProperty(st, 't', { get: () => gatePending() ? 'fn' : t0, set: v => {}, configurable: true });
    st.run = (qq, done) => gateRun(qq, () => { if (G.QST.build) G.QST.build(); });
    const ms0 = G.BOSS.mapStart; G.BOSS.mapStart = function (id, d, o) { if (id === 'W_R12_04' && gatePending()) { let k = 0; const tryGo = () => { if (SC.id !== id || ++k > 4000) return; if (gatePending() || G.DLG.active()) return G.STORY.later(30, tryGo); ms0.call(G.BOSS, id, d, o); }; G.STORY.later(30, tryGo); return true; } return ms0.apply(this, arguments); }; })();
  /* ---------- 真結局：回神社的後日談，三人後來的下落 ---------- */
  const EPI = [['shiro', '對了。道摩的那三個家臣，後來……'],
    ['soma', '鐵藏在兩岸城當起了守門的足輕。景綱說他嗓門大，喊開門最好用。', 0], ['soma', '朱鷺在各地送信。跑得比誰都快，嘴巴還是一樣毒。', 0], ['soma', '玄朔留在立約殿，每天把門前的落葉掃乾淨。……好像在等誰回來。', 0], ['xue', '……他們都在等道滿吧。', 0],
    ['soma', '鐵藏把軍旗插在立約殿前，再也沒有拔起來。', 1], ['soma', '朱鷺不見了。有人說，在黃泉比良坂看過一道紅影。', 1], ['soma', '玄朔在共岸的河邊立了一塊沒有字的碑。他說，名字他記著，不用刻。', 1], ['xue', '……那我們也記著。道滿的，還有他們的。', 1]];
  (function hookEpi(n) { n = n || 0; const Tx = G.TEXT, sl = Tx && Tx.slots && Tx.slots['xue_end:ch12']; if (!sl || !sl._c12) { if (n < 600) setTimeout(() => hookEpi(n + 1), 250); return; } if (sl._fumu) return; sl._fumu = 1;
    const add = EPI.map(l => ({ who: l[0], text: l[1], cond: l[2] === 1 ? { ending: 'true', flag: 'domaMajinEnd' } : l[2] === 0 ? { ending: 'true', noflag: 'domaMajinEnd' } : { ending: 'true' } }));
    let i = -1; sl.lines.forEach((l, j) => { if (l.cond && l.cond.ending === 'true' && /道滿/.test(l.text || '')) i = j; }); sl.lines.splice(i >= 0 ? i + 1 : sl.lines.length, 0, ...add); })();
  G.FUMU = { R, BY, KEYS, pre, holder, steal, stealLines, recLines, boss, loseLine, armyKey, name, meet, tag, armyIntro, armyWave, bountyOffer, bountyDone, ok, gateWho };
}));

/* ■ 178_fumu2
 * 內容    : ・單挑：月下鳥居＝鐵藏（夥伴談話做完後）、花鏡殿＝朱鷺、月下小社＝玄朔（守點打完後）。
 *             開打前說自己為什麼跟道摩，打完說退場的話。用 45 小頭目招式模板（有預兆、有破綻）。
 *           ・立約殿：道摩血量剩一半時無敵，三人衝進來一起打；三人都倒下才解除無敵。
 *             沒被寶珠吞掉＝道摩看到家臣倒下就收手（接 102 的收手）；被吞掉＝道摩連家臣都不認得，繼續打（之後照常變身）。
 *           ・被奪的玉多（魔化）：三人身上有黑氣，血量、攻擊較高，台詞也不同。
 * 存檔    : flags.fumuD_<id>（單挑打完）。
 * 依賴    : 26_boss（reg／start／api）、45_boss_mini（招式模板、helper）、177_fumu（R、meet）、40_boss_doma、102_fstory（收手）。
 * 圖集    : a/p/b_fumu_<id>.json（頁面共用 e_<id>_0／e_<id>_1）。
 */
G.MOD(1640, '178_fumu2', (function () {
  'use strict';
  const B = G.BOSS, Q = G.QST, SC = G.SC, F = G.FN.flags; if (!B || !B.MINI || !Q) return;
  const MN = B.MINI, { S, play, HH } = B.api, say = G.FN.say, mark = () => { G.SAVE.markDirty && G.SAVE.markDirty(); };
  const majin = () => !!(G.JW && G.JW.count().majin);
  /* ---------- 招式（45 模板）：t 類型、c 動作、r／len 範圍（身高倍）、at 預兆秒、m 倍率 ---------- */
  const MD = G.DATA['178_fumu2'].MD;
  for (const k in MD) { MD[k].noMugen = 1; MD[k].idleN = () => 'idle'; MD[k].onPick = (e, s) => { if (s.call) call(e); }; MN.DEF[k] = MD[k]; }
  /* 鐵藏揮旗：叫 2 名道摩兵 */
  function call(e) { const L = ['doma_soldier', 'doma_spear_soldier'].filter(t => G.ENEMY_IDX && G.ENEMY_IDX[t]); if (!L.length) return; if (G.E.filter(x => x._fumuCall && x.st !== 'dead').length >= 4) return;
    G.ASSET.enemies(L).then(() => { for (let i = 0; i < 2; i++) { const p = SC.snap(e.x + (i ? 1 : -1) * HH() * 1.5, e.y + (i ? 30 : -30), 'open', 200) || [e.x, e.y]; const s = G.spawnOni(p[0], p[1], 30 + i * 10, Math.max(1, e.lv - 2), L[i % L.length]); if (s) s._fumuCall = 1; } }); }
  /* ---------- r3.585.0：普攻（無地面警示）、衝刺近身、新大招（一般／修羅） ----------
   * 朱鷺「影縫連斬」：3 段突進斬（修羅以上 5 段，最後一段從主角背後）；結束破綻 2 秒
   * 鐵藏「封務旗陣」：插軍旗（修羅以上兩支、拉開距離）；旗立著＝鐵藏減傷 50%＋每 7 秒叫兵，打倒旗才解
   * 玄朔「封陣・四方」：主角四周 4 張封札連成網（修羅以上八方、8 張），網內移動變慢＋持續傷害；打掉一半封札解除 */
  const { lane, circle, inLane, hit, sgn, rnd, begin, dashEnd } = B.api, H = G.BTGT, dI = () => (G.GDIFF ? G.GDIFF.i() : 1);
  const WP = ['#6fdcc0', '#e0fff6', '#0c2a22'], SP = ['#a24bff', '#f3dcff', '#24143a'], QP = ['#c49a5a', '#f0d9ad', '#2e2010'];
  const KIT = {
    toki: { melee: { an: 'horizontal_cut', off: 0.9, r: 1.4, n: 2, at0: 0.32, at1: 0.18, part: 'SL2', w: 1.8, P: WP, m: 0.7 }, close: { an: 'run', at: 0.18, max: 4.2, v: 30 } },
    tetsuzo: { melee: { an: 'spear_thrust', off: 1.2, r: 1.5, n: 1, at0: 0.45, part: 'TH1', w: 2.0, P: QP, m: 0.9, kb: 1.2 }, close: { an: 'run', at: 0.3, max: 3.4, v: 22 } },
    gensaku: { melee: { an: 'cancel_seals', off: 0.8, r: 1.3, n: 1, at0: 0.35, part: 'TH1', w: 1.4, P: SP, m: 0.6, kb: 1.0 } } };
  const ULT = { toki: 'kage', tetsuzo: 'flag', gensaku: 'net' }, ULTN = { kage: '影縫連斬', flag: '封務旗陣', net: '封陣・四方' };
  let PROPS = [], NETS = [];
  const stp = (n, x, y, w, P, o) => B.stp && B.stp(n, x, y, w, P, o);
  /* 可被打倒的場上物（軍旗／封札）：沿用頭目單位（有血、可被打），不會動、自己畫 */
  function prop(owner, kind, x, y, hp) { const D = Object.assign({}, owner.D, { mv: {}, idle: p => { p.x = p.px; p.y = p.py; p.st = 'walk'; return true; }, drawSelf: drawProp, preDamage: null, onDamage: null, floor: null, kit: null, underBody: null });
    const p = Object.assign({}, owner, { D, actor: kind, kind, own: owner, px: x, py: y, x, y, mv: null, st: 'walk', boss: false, hp, hpMax: hp, nobar: 1, inv: 0, open: 0, shield: 0, flash: 0, kb: 0, idx: 90, an: 'idle', aloop: true, at: 0, summoned: 1, prop: 1, mates: [], _vulnT: 0, t0: G.t, name: kind === 'flag' ? '封務軍旗' : '封札', md: null });
    G.E.push(p); PROPS.push(p); return p; }
  let OF = null; const ofuda = () => { if (!OF) { OF = new Image(); OF.src = 'a/p/objs/obj_ofuda.webp?v=' + G.VER; } return OF.complete && OF.naturalWidth ? OF : null; };
  function drawProp(p) { const c = G.ctx, k = HH() * SC.depth(p.y), a = p.st === 'dead' ? Math.max(0, 1 - p.t / 20) : 1; if (a <= 0) return true; const fl = p.flash > 0 ? p.flash / 12 : 0; c.save(); c.globalAlpha = a;
    c.fillStyle = 'rgba(20,14,10,.3)'; c.beginPath(); c.ellipse(p.x, p.y, k * 0.35, k * 0.1, 0, 0, 6.283); c.fill();
    const VX = G.VX; let drawn = false;   /* r3.586.0：用現有素材：軍旗＝合戰敵方旗（x2_war war_banner_enemy，4 格飄動）、封札＝鳥居護符（objs/obj_ofuda）；素材未載入時才用程式畫 */
    if (p.kind === 'flag' && VX && VX.draw2) { if (fl) c.filter = 'brightness(1.8)'; drawn = VX.draw2(c, 'war_banner_enemy', Math.floor(G.t / 9) % 4, p.x, p.y, 1.75 * 160 / 354); c.filter = 'none'; }
    else if (p.kind === 'seal') { const im = ofuda(); if (im) { const y = p.y - k * (0.95 + Math.sin(G.t * 0.07 + p.px) * 0.08), h = k * 0.7, w = h * im.naturalWidth / im.naturalHeight;
        c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(p.x, y, 0, p.x, y, k * 0.6); g.addColorStop(0, 'rgba(180,110,255,.5)'); g.addColorStop(1, 'rgba(120,60,220,0)'); c.fillStyle = g; c.beginPath(); c.arc(p.x, y, k * 0.6, 0, 6.283); c.fill(); c.globalCompositeOperation = 'source-over';
        if (fl) c.filter = 'brightness(1.8)'; c.drawImage(im, p.x - w / 2, y - h / 2, w, h); c.filter = 'none'; drawn = true; } }
    if (drawn) {}
    else if (p.kind === 'flag') { const top = p.y - k * 2.3, w = Math.sin(G.t * 0.08) * k * 0.05;
      c.strokeStyle = '#3a2618'; c.lineWidth = Math.max(2, k * 0.07); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x, top); c.stroke();
      c.fillStyle = fl ? '#ffb0a0' : '#9c2226'; c.beginPath(); c.moveTo(p.x, top + k * 0.05); c.lineTo(p.x + k * 0.62 + w, top + k * 0.1); c.lineTo(p.x + k * 0.6 - w, top + k * 1.15); c.lineTo(p.x, top + k * 1.1); c.closePath(); c.fill();
      c.strokeStyle = '#2a0c0c'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#f3e6c8'; c.beginPath(); c.arc(p.x + k * 0.31, top + k * 0.6, k * 0.2, 0, 6.283); c.fill();
      c.fillStyle = '#6a1010'; c.font = 'bold ' + Math.round(k * 0.26) + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('封', p.x + k * 0.31, top + k * 0.62); }
    else { const y = p.y - k * (0.9 + Math.sin(G.t * 0.07 + p.px) * 0.08), w = k * 0.3, h = k * 0.62;
      c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(p.x, y, 0, p.x, y, k * 0.6); g.addColorStop(0, 'rgba(180,110,255,.55)'); g.addColorStop(1, 'rgba(120,60,220,0)'); c.fillStyle = g; c.beginPath(); c.arc(p.x, y, k * 0.6, 0, 6.283); c.fill(); c.globalCompositeOperation = 'source-over';
      c.fillStyle = fl ? '#fff' : '#efe2c0'; c.fillRect(p.x - w / 2, y - h / 2, w, h); c.strokeStyle = '#8a2a2a'; c.lineWidth = 1.5; c.strokeRect(p.x - w / 2, y - h / 2, w, h);
      c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(p.x - w * 0.25, y - h * 0.32 + i * h * 0.2); c.lineTo(p.x + w * 0.25, y - h * 0.3 + i * h * 0.2); } c.moveTo(p.x, y - h * 0.4); c.lineTo(p.x, y + h * 0.4); c.stroke(); }
    if (p.st !== 'dead') { const bw = k * 0.7, by = p.y - k * (p.kind === 'flag' ? 1.9 : 1.45); c.fillStyle = 'rgba(10,6,6,.75)'; c.fillRect(p.x - bw / 2 - 1, by - 1, bw + 2, 5); c.fillStyle = '#e0a640'; c.fillRect(p.x - bw / 2, by, bw * Math.max(0, p.hp / p.hpMax), 3); }
    c.restore(); return true; }
  const FMV = Object.assign({}, MN.MV, {
    kage: { go(e, m) { m.n = dI() >= 3 ? 5 : 3; m.i = 0; m.s0 = 1; m.ph = 0; B.kit.burstCue(e, '朱鷺　' + ULTN.kage + '！'); e.shield = 0; },
      step(e, m) { const k = m.t - m.s0, W = S(m.i ? 0.42 : 0.6), D = S(0.16);
        if (k === 1) { const back = m.n === 5 && m.i === 4; if (back) { const hf = (G.H.face || 1), p = SC.snap(H.x - hf * HH() * 2.2, H.y, 'walk', 120); if (p) { stp('WI2', e.x, e.y - HH() * 0.6, HH() * 1.4, WP, { life: 300 }); e.x = p[0]; e.y = p[1]; } }
          const d = Math.hypot(H.x - e.x, H.y - e.y) || 1, dx = (H.x - e.x) / d, dy = (H.y - e.y) / d, L = d + HH() * 1.6; m.x0 = e.x; m.y0 = e.y; [m.ex, m.ey] = dashEnd(e.x, e.y, dx, dy, L);
          m.L = [e.x, e.y, m.ex, m.ey]; lane(...m.L, HH() * 0.45, W, '200,240,230'); e.face = sgn(dx) || e.face; play(e, 'pursuit_thrust'); m.hit = 0; }
        if (k < W) { e.at = Math.min(e.at, 160); return false; }
        if (k <= W + D) { const q = (k - W) / D; e.x = m.x0 + (m.ex - m.x0) * q; e.y = m.y0 + (m.ey - m.y0) * q; if (k % 2 === 0) stp('SL2', e.x, e.y - HH() * 0.5, HH() * 1.6, WP, { f: e.face, life: 220 }); 
          if (!m.hit && inLane(...m.L, HH() * 0.45) && Math.hypot(H.x - e.x, H.y - e.y) < HH() * 1.2) { m.hit = 1; if (hit(e, m.i + 1 === m.n ? 1.2 : 0.8) && G.knockHero) G.knockHero(e.x, e.y, m.i + 1 === m.n ? 1.4 : 0.6); } return false; }
        if (k < W + D + S(0.12)) return false;
        if (++m.i < m.n) { m.s0 = m.t + 1; return false; }
        if (!m.br) { m.br = m.t; play(e, 'idle', true); B.kit.breach(e, 2.0); e.open = S(2.0); } return m.t > m.br + S(0.3); } },
    flag: { go(e, m) { play(e, 'flag_command'); B.kit.burstCue(e, '鐵藏　' + ULTN.flag + '！'); if (G.VX && G.VX.x2) G.VX.x2('x2_war'); const two = dI() >= 3;
        const bk = sgn(H.x - e.x) || 1; m.pts = (two ? [-1, 1] : [1]).map(s => SC.snap(two ? e.x + s * HH() * 3.0 : e.x + bk * HH() * 0.9, e.y + (two ? s * 24 : HH() * 0.5), 'walk', 160) || [e.x + s * 60, e.y]);
        for (const p of m.pts) circle(p[0], p[1], HH() * 0.7, S(0.8), '230,200,90'); },
      step(e, m) { if (m.t === S(0.8)) { const hp = Math.round(e.hpMax * 0.07); for (const p of m.pts) { const f = prop(e, 'flag', p[0], p[1], hp); stp('IM7', p[0], p[1], HH() * 1.6, QP, { g: 1, lift: 0.3, life: 360 }); if (B.crack) B.crack(p[0], p[1], 1.0); f.callT = S(3); }
          SC.shake = Math.max(SC.shake || 0, 4); call(e); G.UI.toast('軍旗立起：鐵藏減傷、還會叫兵——打倒軍旗！'); }
        return m.t > S(1.3); } },
    net: { go(e, m) { play(e, 'road_seals'); B.kit.burstCue(e, '玄朔　' + (dI() >= 3 ? '封陣・八方' : ULTN.net) + '！'); ofuda(); const n = dI() >= 3 ? 8 : 4, R = HH() * (n > 4 ? 2.4 : 2.1); m.cx = H.x; m.cy = H.y;
        m.pts = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (n === 4 ? 0.785 : 0); m.pts.push(SC.snap(m.cx + Math.cos(a) * R, m.cy + Math.sin(a) * R / 1.6, 'walk', 80) || [m.cx + Math.cos(a) * R, m.cy + Math.sin(a) * R / 1.6]); }
        for (const p of m.pts) circle(p[0], p[1], HH() * 0.45, S(1.0), '180,120,255'); },
      step(e, m) { if (m.t === S(1.0)) { const hp = Math.round(e.hpMax * (m.pts.length > 4 ? 0.025 : 0.035)), L = m.pts.map(p => prop(e, 'seal', p[0], p[1], hp));
          NETS.push({ own: e, L, need: Math.ceil(L.length / 2), t: 0, life: S(12) }); for (const p of m.pts) stp('P2_5', p[0], p[1] - HH() * 0.9, HH() * 0.8, SP, { life: 500 });
          G.UI.toast('封札連成網：網內移動變慢——打掉一半的封札！'); }
        return m.t > S(1.4); } } });
  /* 每格：普攻／近身／大招的選擇（在 45 模板待機之前） */
  function fIdle(e) { const md = e.md; if (!md || e.st === 'hurt' || e.open > 0 || e.mv) return false; const k = e.actor || e.fumuK, mates = (e.mates || e.enc.units).filter(u => u !== e && u.st !== 'dead');
    if (mates.some(u => u.mv) || !(e.mcd <= 1)) return false; const d = Math.hypot(H.x - e.x, (H.y - e.y) * 1.5), c = e._fc || (e._fc = { ult: G.t + S(9), close: 0 });
    const ultBusy = (k === 'tetsuzo' && PROPS.some(p => p.own === e && p.st !== 'dead')) || (k === 'gensaku' && NETS.some(n => n.own === e));
    if (ULT[k] && G.t > c.ult && !ultBusy && d < HH() * 6 && !mates.some(u => u._ulting)) { c.ult = G.t + S(dI() >= 3 ? 16 : 22); e._ulting = 1; begin(e, ULT[k]); e.mcd = S(1.6); return true; }
    const kt = KIT[k]; if (!kt) return false;
    if (kt.close && d > HH() * 3.6 && G.t > c.close && Math.random() < 0.5) { c.close = G.t + S(5); begin(e, '__close'); e.mcd = S(1.0); return true; }
    if (kt.melee && d < HH() * 2.0 && Math.random() < 0.5) { begin(e, '__melee'); e.mcd = S(rnd(1.0, 1.5) * (md.cdK || 1)); return true; }
    return false; }
  /* 場上物、封網的每格處理（單挑與立約殿亂入共用） */
  function fTick() { const enc = B.enc; if (!enc) { if (PROPS.length) { for (const p of PROPS) { p.st = 'dead'; } G.E = G.E.filter(x => !PROPS.includes(x)); PROPS = []; NETS = []; } return; }
    for (const u of G.E) if (u._ulting && !u.mv) u._ulting = 0;
    for (const p of PROPS) { if (p.flash > 0) p.flash--; if (p.st === 'dead') { if (!p._gone) { p._gone = 1; p.t = 0; stp('IM7', p.x, p.y, HH() * 1.4, p.kind === 'flag' ? QP : SP, { g: 1, lift: 0.3, life: 360 }); } else p.t++; continue; }
      if (p.own.st === 'dead') { p.hp = 0; p.st = 'dead'; continue; }
      if (p.kind === 'flag' && --p.callT <= 0) { p.callT = S(7); call(p.own); } }
    for (const e of new Set(PROPS.filter(p => p.kind === 'flag').map(p => p.own))) { const on = PROPS.some(p => p.own === e && p.kind === 'flag' && p.st !== 'dead');
      if (on) { e.shield = Math.max(e.shield || 0, 0.5); e._fsh = 1; if (G.t % 40 === 0) stp('P2_4', e.x, e.y, HH() * 1.8, ['#e8c050', '#fff4c8', '#3a2a08'], { sy: 0.42, life: 700, a: 0.6 }); }
      else if (e._fsh) { e._fsh = 0; if (!(e.mv && e.mv.s && e.mv.s.t === 'guard')) e.shield = 0; G.UI.toast('軍旗倒了——鐵藏的守勢破了！'); B.kit.breach(e, 1.5); e.open = S(1.5); } }
    for (const n of NETS) { n.t++; const L = n.L.filter(p => p.st !== 'dead'); if (n.L.length - L.length >= n.need || n.t > n.life || n.own.st === 'dead') { n.done = 1; for (const p of n.L) if (p.st !== 'dead') { p.hp = 0; p.st = 'dead'; }
        if (n.t <= n.life && n.own.st !== 'dead') { G.UI.toast('封網破了！'); B.kit.breach(n.own, 1.5); n.own.open = S(1.5); } continue; }
      n.poly = L.map(p => [p.x, p.y]); if (L.length >= 3 && inPoly(H.x, H.y, n.poly)) { if (n.px !== undefined) { H.x = n.px + (H.x - n.px) * 0.5; H.y = n.py + (H.y - n.py) * 0.5; } if (n.t % 36 === 0) hit(n.own, 0.25); }
      n.px = H.x; n.py = H.y; }
    NETS = NETS.filter(n => !n.done); PROPS = PROPS.filter(p => !(p.st === 'dead' && p.t > 24)); G.E = G.E.filter(x => !x.prop || PROPS.includes(x)); }
  function inPoly(x, y, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  function drawNet() { const c = G.ctx; for (const n of NETS) { if (!n.poly || n.poly.length < 2) continue; const P = n.poly;
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(140,80,230,' + (0.12 + 0.05 * Math.sin(n.t * 0.15)) + ')'; c.strokeStyle = 'rgba(200,150,255,.75)'; c.lineWidth = 3;
      c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); c.stroke(); c.restore(); } }
  const NM = { toki: '朱鷺', tetsuzo: '鐵藏', gensaku: '玄朔' };
  { const k0 = G.RPG && G.RPG.onKill; if (k0) G.RPG.onKill = function (e) { if (e && e.prop) return; return k0.apply(this, arguments); }; }   /* 軍旗／封札被打倒不給經驗、掉落 */
  { const dl0 = G.drawLoot; G.drawLoot = function () { const r = dl0.apply(this, arguments); try { drawNet(); } catch (x) {} return r; }; }   /* 封網畫在地面層（單挑、亂入共用） */
  for (const k in MD) B.reg('fumu_' + k, { name: '封務眾・' + NM[k], sub: '道摩的家臣', unit: MD[k].u, hpK: 4, atkK: 1.3, nat: 1, dir: 'right3q', map: [],
    actors: [{ id: k, name: NM[k], size: MD[k].size, unit: MD[k].u, moves: [] }], mv: FMV, kit: KIT[k], director: MN.director, drawOver: MN.drawOver,
    idle: e => fIdle(e) || MN.idle(e), init(enc) { ofuda(); if (G.VX && G.VX.x2) G.VX.x2('x2_war'); enc.v = { mshots: [], t: 0 }; enc.units.forEach(e => { e.md = MD[e.actor]; e.mcd = S(1.2); e.mgc = 0; }); },
    finish(enc) { enc.v.mshots = []; enc.v.bindT = 0; for (const x of G.E) if (x._fumuCall && x.st !== 'dead') { x.hp = 0; x.st = 'dead'; } },
    preDamage: e => MN.preGuard(e), onDamage(e) { if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; } });
  /* ---------- 單挑台詞 ---------- */
  const DUEL = {
    tetsuzo: { map: 'W_R12_01', ok: () => Q.isDone('c12_m1'),
      pre: [['', '（月下鳥居下，鐵藏把軍旗往地上一插。）'], ['tetsuzo', '劍士！就在這裡分個高下！立約殿門前太窄，老子的槍施展不開！'], ['soma', '……你為什麼要跟著道摩？'],
        ['tetsuzo', '為什麼？哈！十二年前，北邊鬧饑荒。領主把米倉封了，說那是神社的祭米，一粒都不准動。'], ['tetsuzo', '我娘餓死在倉門口。……整村的人，連名字都沒人記，就那樣被埋了。'],
        ['tetsuzo', '是主上一刀劈開了倉門。他說：「餓死的人，也有名字。」'], ['tetsuzo', '老子不懂什麼寶珠、什麼守珠者。主上說要讓誰都不被忘記——那老子就替他扛這面旗！'],
        ['shiro', '……他不是壞人。只是嗓門太大。'], ['tetsuzo', '少囉嗦！來！']],
      post: [['tetsuzo', '……哈、哈……好槍法……不對，是好刀。'], ['tetsuzo', '劍士，老子輸了。可是主上那裡，老子還是會去。……那是老子的命。'], ['xue', '……你娘的名字，叫什麼？'],
        ['tetsuzo', '（愣了一下）……阿芳。'], ['xue', '阿芳。我記住了。'], ['', '（鐵藏低下頭，扛起軍旗，往立約殿的方向走了。）']] },
    toki: { map: 'W_R12_02', ok: () => Q.isDone('c12_m1'),
      pre: [['', '（花鏡殿的鏡子裡，一道紅影從這面跳到那面。）'], ['toki', '慢吞吞的。等你們等到鏡子都看膩了。'], ['soma', '朱鷺。妳為什麼替道摩做事？'],
        ['toki', '「替」？說得好像我是他養的狗。……我是自己要跟的。'], ['toki', '我小時候在一座山寺長大。寺裡養了十幾個女孩，沒有名字，只有號碼——等哪一代巫女被寶珠吞掉，就拿去補位。'],
        ['toki', '我是七號。'], ['xue', '……「器」的候補……'], ['toki', '對，就是妳那個位子的備用品。主上燒了那座寺，把我們一個一個背出來，還給了我名字。'],
        ['toki', '他說，等他當上守珠者，世上就再也不需要備用品了。……妳懂嗎？他要承擔的，也有我們那一份。'], ['shiro', '……所以妳才一直替他搶玉。'],
        ['toki', '少廢話。打贏我，再來跟我說什麼「一起分擔」。']],
      post: [['toki', '……嘖。被你追上了。'], ['toki', '（她看著小雪）妳……真的不怕被忘記？'], ['xue', '怕。可是我有名字，也有記得我的人。……七號那些女孩，也會有。'],
        ['toki', '……哼。說得好聽。'], ['', '（紅影一閃，鏡子裡只剩下你們。地上留著一片朱鷺的羽毛。）']] },
    gensaku: { map: 'W_R12_03', ok: () => Q.isDone('c12_m3'),
      pre: [['', '（月下小社的石燈旁，玄朔不知道什麼時候，已經站在那裡了。）'], ['gensaku', '……'], ['soma', '你是來攔我們的？'], ['gensaku', '……封務眾，本是神社的封印役。'],
        ['gensaku', '三百年前，族人守的是一位巫女。……名字，族裡沒有一個人記得。'], ['gensaku', '只有主上記得。'], ['shiro', '……雪。'], ['gensaku', '（他第一次抬起眼睛）……是。雪大人。'],
        ['gensaku', '族人守了三百年的封，卻不知道在守誰。是主上告訴我們的。……此恩，以命還。'], ['xue', '那你更該知道——道摩這樣做，他自己也會被忘記。'], ['gensaku', '……知道。所以，由我們記。'], ['gensaku', '……請。']],
      post: [['gensaku', '……雪大人的劍士。果然。'], ['gensaku', '（他把一張泛黃的舊符放在地上）族裡最後一張，雪大人親手寫的封符。……給你們。'], ['xue', '……這是，雪的字。'],
        ['gensaku', '主上……就拜託了。'], ['', '（玄朔轉身，往立約殿走去。）']] } };
  const T = A => A.map(l => say(l[0], l[1]));
  /* ---------- 觸發：進圖、這張圖沒有進行中的劇情時 ---------- */
  let busy = null;
  const storyHere = id => { const qs = G.SAVE.data.qs || {}; return Q.L.some(q => { const s = qs[q.id], st = s && !s.done && q.steps[s.s]; return st && st.map === id; }); };
  function want(id) { if (!F().ch12 || F().boss_W_R12_04 || (G.SAVE.data.qs && G.SAVE.data.qs.c12_m4 && G.SAVE.data.qs.c12_m4.done)) return null;
    for (const k in DUEL) { const d = DUEL[k]; if (d.map === id && !F()['fumuD_' + k] && d.ok()) return k; } return null; }
  function tryDuel(n) { n = n || 0; const id = SC.id, k = want(id); if (!k || busy) return; if (n > 300) return;
    if (G.DLG.active() || B.enc || storyHere(id) || (G.EV && G.EV.cur && !G.EV.cur.done) || SC.trans) return G.STORY.later(40, () => { if (SC.id === id) tryDuel(n + 1); });
    busy = k; const d = DUEL[k], L = T(d.pre); if (majin()) L.splice(L.length - 1, 0, say('shiro', '小心。他身上……也有寶珠的黑氣。'));
    if (G.FUMU) { const s = F().fumuSeen || (F().fumuSeen = {}); s[k] = 1; }
    B.load('fumu_' + k).then(() => { if (SC.id !== id) { busy = null; return; } G.DLG.start(L, () => start(k, id)); }, () => { busy = null; }); }
  function start(k, id) { if (SC.id !== id) { busy = null; return; } const n = (SC.def.nodes && SC.def.nodes.center) || [G.H.x + 200, G.H.y], mj = majin();
    const enc = B.start('fumu_' + k, { x: G.H.x + (G.H.x < n[0] ? 1 : -1) * HH() * 3.2, y: G.H.y, lv: Math.max(SC.def.lv || 1, G.RPG.d().lv || 1) + 2, sub: mj ? '寶珠的黑氣纏在身上' : '道摩的家臣',
      onWin: () => { F()['fumuD_' + k] = 1; mark(); busy = null; G.STORY.later(30, () => G.DLG.start(T(DUEL[k].post))); } });
    if (!enc) { busy = null; return; } if (mj) for (const e of enc.units) { e.hp = e.hpMax = Math.round(e.hpMax * 1.25); e.atk = Math.round(e.atk * 1.2); e.dk = 1; } }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); busy = null; G.STORY.later(90, () => { if (SC.id === id) tryDuel(); }); return r; };
  /* 敗北後重進圖：B.enc 被清掉、busy 釋放 */
  /* ---------- 立約殿：道摩半血，三人亂入 ---------- */
  const IN = {
    tetsuzo: { met: '主上！鐵藏，來遲了！', new: '主上！封務眾鐵藏，參上！', down: '……主上……旗……還立著嗎……' },
    toki: { met: '說好了不原諒你們的。……主上，我來了。', new: '主上，別一個人逞強。', down: '……主上……七號……沒有被忘記……' },
    gensaku: { met: '……主上。', new: '……封務眾玄朔，參上。', down: '……雪大人……主上……就……' } };
  let RUSH = null;
  function rush(enc, dm) { const ks = ['tetsuzo', 'toki', 'gensaku'].filter(k => G.ENEMY_IDX && G.ENEMY_IDX[k]), mj = !!enc.majin; if (!ks.length) return;
    RUSH = { enc, dm, hs: [], done: 0, t: 0, mj }; dm.inv = 1e9; if (dm.mv) { try { B.api.end(dm); } catch (x) {} }
    Promise.all(ks.map(k => B.load('fumu_' + k))).then(() => { if (!RUSH || RUSH.enc !== B.enc) return;
      const hp = Math.round(dm.hpMax * (mj ? 0.11 : 0.09));
      /* r3.796.0：家臣由 MN.helper 從道摩複製，原本連道摩的階段鎖血 D.floor（血量 45% 以下鎖住）也繼承 → 三人永遠打不死、道摩永遠無敵。floor 清掉。 */
      ks.forEach((k, i) => { const p = SC.snap(G.H.x + (i - 1) * HH() * 2.6, G.H.y + [-40, 50, -10][i], 'open', 300) || [G.H.x + (i - 1) * 90, G.H.y]; const h = MN.helper(dm, k, p[0], p[1], hp); if (!h) return;
        h.D = Object.assign({}, h.D, { floor: null, mv: Object.assign({}, h.D.mv, FMV), kit: KIT[k], idle: e => fIdle(e) || MN.idle(e), onDamage(e) { if (e.open > 0) { e.st = e.mv ? 'atk' : 'walk'; return true; } return false; }, preDamage: e => MN.preGuard(e) });
        h.name = NM[k]; h.atk = Math.round(dm.atk * (mj ? 0.75 : 0.6)); h.fumuK = k; h.mcd = S(1.5 + i * 0.8); h.face = G.H.x < h.x ? -1 : 1; RUSH.hs.push(h); });
      RUSH.hs.forEach(h => { h.mates = RUSH.hs; });
      const L = G.LN('178_fumu2.1');
      for (const h of RUSH.hs) L.push(say(h.name, F()['fumuD_' + h.fumuK] ? IN[h.fumuK].met : IN[h.fumuK].new));
      const unseen = RUSH.hs.filter(h => !F()['fumuD_' + h.fumuK]); if (unseen.length) L.push(say('shiro', unseen.map(h => h.name).join('、') + '……路上沒交過手的，也來了。'));
      if (mj) L.push(...G.LN('178_fumu2.2'));
      else L.push(...G.LN('178_fumu2.3'));
      G.UI.banner('封務眾　亂入', '道摩無敵：先擊倒三名家臣'); G.DLG.start(L); }); }
  function step() { const enc = B.enc; if (RUSH && RUSH.enc !== enc) { for (const h of RUSH.hs) { h.st = 'dead'; h.alpha = 0; } G.E = G.E.filter(x => !RUSH.hs.includes(x)); RUSH = null; }
    if (!enc || enc.id !== 'doma' || SC.id !== 'W_R12_04' || enc.done) return; const dm = enc.units[0]; if (!dm || dm.st === 'dead') return;
    if (!RUSH && !enc._fumu && dm.hp < dm.hpMax * 0.55) { enc._fumu = 1; rush(enc, dm); return; }
    if (!RUSH || RUSH.done) return; RUSH.t++; dm.inv = 1e9; enc.cd = Math.max(enc.cd || 0, 30);   /* 家臣在場時道摩不出招，只站著 */
    for (const h of RUSH.hs) { if (h.inv > 0 && h.inv < 1e8) h.inv--; if (h.open > 0) h.open--; if (h.st === 'dead' && !h._dn) { h._dn = 1; G.UI.toast(h.name + '：「' + IN[h.fumuK].down + '」'); } if (h.st === 'dead' && h.t > 60) h.alpha = Math.max(0, h.alpha - 0.04); }
    if (RUSH.hs.length && RUSH.hs.every(h => h.st === 'dead')) { RUSH.done = 1; dm.inv = S(0.5); const mj = RUSH.mj;
      const L = mj ? G.LN('178_fumu2.4')
        : G.LN('178_fumu2.5');
      G.STORY.later(50, () => { G.DLG.start(L, () => { if (!mj && dm.st !== 'dead' && dm.hp >= dm.hpMax * 0.5) dm.hp = Math.round(dm.hpMax * 0.49); }); }); } }   /* 沒被吞掉：把血壓到一半以下 → 102 的收手接手 */
  /* 一刀把血打穿一半（102 會直接收手）：先卡在 55%，交給亂入 */
  const dg0 = G.damageOni; G.damageOni = function (e) { const r = dg0.apply(this, arguments); try { const enc = e && e.bb && e.enc;
      if (enc && enc.id === 'doma' && !enc._fumu && SC.id === 'W_R12_04' && e === enc.units[0] && e.st !== 'dead' && e.hp < e.hpMax * 0.55) { e.hp = Math.ceil(e.hpMax * 0.55); enc._fumu = 1; rush(enc, e); } } catch (x) { console.warn(x); } return r; };
  const fs0 = G.fxStep; G.fxStep = function () { fs0(); try { step(); } catch (x) { console.warn('fumu rush', x); } try { fTick(); } catch (x) { console.warn('fumu tick', x); } };
}));

/* ■ 201_majin
 * 說明    : 道摩被寶珠吞掉的路線，全破後：
 *           ・地圖事件「封務眾・討公道」：三家臣輪流帶道摩軍來找主角（家臣清醒前才有）。
 *           ・世界事件「黑紙鶴・入侵」：道摩軍攻進兩岸城（偶爾是神社）；三波後三家臣齊上，倒下後魔化道摩現身。
 *           ・打贏 3 次：家臣清醒（「……那不是師父。」），之後不再來找主角，改住進兩岸城／水車村；魔化道摩照樣會來。
 * 存檔    : flags.majinWin（打贏入侵次數）、flags.fumuWake（家臣清醒）、flags.fumuJ（討公道被打退次數）。
 * 依賴    : 22_event（EV.RAND／WEV／H／fort）、177_fumu（G.FUMU）、26_boss＋40_boss_doma（G.BOSS.start('doma')）、198_hubrestore（G.HWR3）
 * 注意    : 事件名稱不能含「道摩」：102_fstory 會把放棄的道摩事件算進被奪的玉。
 */
G.MOD(1860, '201_majin', (function () {
  const EV = G.EV, FU = G.FUMU, SC = G.SC; if (!EV || !EV.RAND || !EV.WEV || !EV.H || !FU) return;
  const X = EV.H, F = G.FN.flags, mark = G.FN.dirty;
  const say = G.FN.say, nar = G.FN.nar, 蒼 = t => say('soma', t);
  const on = () => !!(F().gameClear || F().end) && !!F().domaMajinEnd;
  const nm = G.FN.mapName;
  const KEYS = FU.KEYS || ['gensaku', 'tetsuzo', 'toki'];

  /* ---------- 地圖事件：封務眾・討公道 ---------- */
  const JUST = {
    gensaku: { in: G.LN('201_majin.1'),
      out: G.LN('201_majin.2') },
    tetsuzo: { in: G.LN('201_majin.3'),
      out: G.LN('201_majin.4') },
    toki: { in: G.LN('201_majin.5'),
      out: G.LN('201_majin.6') } };
  const rj = { k: 'fumuJ', n: '封務眾・討公道', ch: [1, 12], start(c) {
      const k = X.rnd(KEYS), p = X.spot(300, 440); c.fk = k; EV.fort && EV.fort(p, 'doma', c);
      const B = Object.assign({ cx: p[0], cy: p[1], ek: 10 }, FU.boss(k, 1, true)), oe = B.onE;
      B.onE = e => { e.hp = e.hpMax = Math.round(e.hpMax * 1.4); e.atk = Math.round(e.atk * 1.2); e.majinFx = 1; oe && oe(e); };
      X.waves(c, [[X.DOMA, 8, { cx: p[0], cy: p[1] }], [X.DOMA, 10, { cx: p[0], cy: p[1] }], [X.DOMA, 5, B]], () => {
        F().fumuJ = (F().fumuJ || 0) + 1; mark(); X.reward(c, 4, 2, 3); X.finish(c, '擊退封務眾', FU.R[k].n + '退走了'); G.STORY.later(30, () => G.DLG.start(JUST[k].out)); });
      c.obj = () => '封務眾・討公道（第 ' + (c.wi + 1) + '／3 波）　帶隊：' + FU.R[k].n;
      G.UI.banner('封務眾・' + FU.R[k].n, '為道摩討公道'); G.STORY.later(40, () => G.DLG.start(G.LN('201_majin.7').concat(JUST[k].in))); } };
  Object.defineProperty(rj, 'w', { get: () => on() && !F().fumuWake ? 7 : 0 });
  EV.RAND.push(rj);

  /* ---------- 世界事件：黑紙鶴・入侵 ---------- */
  const W = EV.WEV.majin = { n: '黑紙鶴・入侵', T: '防衛', need: on, d: m => '黑色的紙鶴落在「' + nm(m) + '」，道摩軍攻進來了',
    get map() { return Math.random() < 0.8 ? 'hub_city' : 'hub_shrine'; },
    start(c) {
      const p = X.spot(300, 440), wake = !!F().fumuWake; EV.fort && EV.fort([G.H.x, G.H.y], 'invade', c);
      if (G.AMB && G.AMB.list) G.AMB.list.forEach(n => { if (!n.an && Math.random() < 0.5) G.AMB.bubble(n, X.rnd(['黑色的紙鶴……！', '快躲起來！', '是道摩軍！']), 140); });
      const last = wake ? [X.DOMA, 6, { cx: p[0], cy: p[1], elite: 'doma_general', ek: 9 }] : [X.DOMA, 4, { cx: p[0], cy: p[1], elite: 'gensaku', ek: 10, onE: e => trio(c, e, p) }];
      X.load(KEYS.concat(['doma_general'])).then(() => 0);
      X.waves(c, [[X.DOMA, 10, { cx: p[0], cy: p[1] }], [X.DOMA, 12, { cx: p[0], cy: p[1] }], last], () => boss(c, p));
      c.obj = () => c.ph === 'boss' ? '黑紙鶴・入侵：擊倒魔化道摩' : '黑紙鶴・入侵（第 ' + (c.wi + 1) + '／3 波）';
      G.STORY.later(40, () => G.DLG.start([nar('（天色暗了下來。一隻黑色的紙鶴，停在' + (SC.id === 'hub_shrine' ? '神社的鳥居' : '城門的樑') + '上。）'), 蒼('……是他。'),
        ...(wake ? G.LN('201_majin.8') : [])])); } };
  /* 第三波：三家臣同時上場 */
  function trio(c, e, p) { const set = (x, k) => { FU.tag(x, k, 0, true); x.hp = x.hpMax = Math.round(x.hpMax * 1.3); x.majinFx = 1; };
    set(e, 'gensaku');
    ['tetsuzo', 'toki'].forEach((k, i) => { if (!X.has(k)) return; const q = X.spot(150, 260, p[0], p[1]), x = X.elite(G.spawnOni(q[0], q[1], 40, c.lv + 2, k), 10); x.ev = 1; set(x, k); });
    G.STORY.later(20, () => G.DLG.start(G.LN('201_majin.9'))); }
  /* 三家臣倒下 → 魔化道摩 */
  function boss(c, p) { if (c.ph === 'boss') return; c.ph = 'boss'; const wake = !!F().fumuWake;
    G.DLG.start([...G.LN('201_majin.10'),
      ...(wake ? G.LN('201_majin.11')
        : G.LN('201_majin.12'))], () => {
      G.BOSS.load('doma').then(() => { if (EV.cur !== c || c.done) return;
        const enc = G.BOSS.start('doma', { x: G.H.x + 260, y: G.H.y, lv: c.lv + 3, sub: '黑紙鶴', onWin: () => win(c) }); if (!enc) win(c); }); }); }
  function win(c) { F().majinWin = (F().majinWin || 0) + 1; mark(); X.reward(c, 6, 3, 6); X.finish(c, '擊退魔化道摩', '黑紙鶴飛走了');
    const wakeNow = !F().fumuWake && F().majinWin >= 3;
    G.STORY.later(60, () => G.DLG.start(G.LN('201_majin.13').concat(wakeNow ? WAKE : []), () => {
      if (wakeNow) { F().fumuWake = 1; mark(); G.UI.banner('封務眾', '玄朔、鐵藏、朱鷺不再為道摩討公道'); } })); }
  const WAKE = G.LN('201_majin.14');
}));

/* ■ 293_doma_more
 * 說明    : ・第 2 章後日談：河童長者講清楚「玉跟著看守者的心」——人跟妖互相猜疑時，玉就會鬆，道摩等的就是這個（依水玉守住／被奪兩種說法）。
 *           ・第 3～8、10 章抉擇前：多一句提示（看守者在看、這個選擇會影響玉）。
 *           ・第 3 章：假新娘的式神散掉時飛出黑紙鶴（道摩的手法）。第 4 章：雷井的石欄上貼著黑符。
 *           ・封務眾（道摩的家臣＝道摩軍的臉）一定會在劇情裡露面：第 5 章夜襲＝鐵藏；第 7 章海崖＝朱鷺；第 8 章驛站＝玄朔（道摩身後）。
 *             第一次見面的介紹沿用 177（FUMU.meet）；已經在搶玉時見過的，改說「又是他」。
 *           ・第 11 章黃泉之門前：玄朔、鐵藏擋路，說出道摩手上有幾顆玉、為什麼要打兩岸城（人和妖同住的城；城破就互相怪罪）。
 * 做法    : 等 63_text 的台詞檔都套完，再把台詞接在原步驟前／後（不改原本台詞與存檔步驟）。
 * 依賴    : 53_quest、63_text（G.TEXT.loaded）、173_jewels（G.JW.state／count）、177_fumu（G.FUMU.meet）
 */
G.MOD(2750, '293_doma_more', (function () {
  'use strict';
  const Q = G.QST; if (!Q) return;
  const say = G.FN.say;
  const meet = k => { try { return G.FUMU && G.FUMU.meet ? G.FUMU.meet(k) : []; } catch (e) { return []; } };
  const jst = c => { try { return G.JW && G.JW.state ? G.JW.state(c) : null; } catch (e) { return null; } };
  const stolen = () => { try { return G.JW.count().stolen; } catch (e) { return 0; } };

  const INJ = [
    /* 第 2 章：規則講明 */
    ['c2_after', 0, null, () => jst(2) === 'stolen' ? G.LN('293_doma_more.1') : G.LN('293_doma_more.2')],
    /* 抉擇前的提示 */
    ['c3_m2', 1, null, () => G.LN('293_doma_more.3')],
    ['c4_m3', 1, null, () => G.LN('293_doma_more.4')],
    ['c5_m1', 3, null, () => G.LN('293_doma_more.5')],
    ['c6_m3', 0, null, () => G.LN('293_doma_more.6')],
    ['c7_m3', 0, null, () => G.LN('293_doma_more.7')],
    ['c8_m3', 1, null, () => G.LN('293_doma_more.8')],
    ['c10_m3', 0, null, () => G.LN('293_doma_more.9')],
    /* 第 3 章：黑紙鶴 */
    ['c3_after', 0, null, () => G.LN('293_doma_more.10')],
    /* 第 4 章：雷井的黑符 */
    ['c4_m3', 0, () => G.LN('293_doma_more.11'), null],
    /* 第 5 章：夜襲＝封務眾・鐵藏；道摩承認 */
    ['c5_after', 1, null, () => [...G.LN('293_doma_more.12'), ...meet('tetsuzo').map(l => Object.assign({}, l, { text: String(l.text).replace('（護符裡傳來小雪的聲音）', '') })),
      ...G.LN('293_doma_more.13')]],
    ['c5_after', 4, null, () => G.LN('293_doma_more.14')],
    /* 第 7 章：海崖＝朱鷺 */
    ['c7_m2', s => s.t === 'cut' && s.map === 'Q_coast_cliff_muster', () => [...G.LN('293_doma_more.15'), ...meet('toki'), ...G.LN('293_doma_more.16')], null],
    /* 第 8 章：驛站＝玄朔 */
    ['c8_m2', 2, null, () => [...G.LN('293_doma_more.17'), ...meet('gensaku'), ...G.LN('293_doma_more.18')]],
    /* 第 11 章：黃泉之門前 */
    ['c11_m4', 'n0', () => { const n = stolen(); return [...G.LN('293_doma_more.19'),
      say('gensaku', '……大人手上的玉，' + (n ? '已有 ' + n + ' 顆。' : '一顆都沒有。……你們守得很好。')), n >= 4 ? say('gensaku', '……夠了。大人說，夠了。') : say('gensaku', '……所以大人，換了別的辦法。'),
      ...G.LN('293_doma_more.20')]; }, null]];

  function inject() { let n = 0; for (const [id, si, pre, post] of INJ) { const q = Q.by[id]; if (!q) continue; const st = typeof si === 'function' ? q.steps.find(s => s && si(s)) : (q.steps.find(s => s && s._si === si) || q.steps[si]); if (!st || st._dm) continue; st._dm = 1;
      const l0 = st.lines; st.lines = function () { const base = typeof l0 === 'function' ? l0.apply(this, arguments) : (l0 || []); return [].concat(pre ? pre() : [], base, post ? post() : []); }; n++; }
    return n; }
  /* 等 a/text 的 12 章台詞都套上去（63 會整段換掉步驟台詞），再接 */
  (function wait(k) { k = k || 0; const T = G.TEXT; if (!T || !T.loaded || T.loaded.length < 12) { if (k < 400) return G.WAIT(() => wait(k + 1), 150); } G.DOMAMORE = { n: inject(), INJ }; })();
}));
