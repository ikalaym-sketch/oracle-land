/* ============================================================
 * 檔名    : 177_fumu.js
 * Version : r3.508.0  (2026-12-06)　搶玉統一：一章一個家臣一種偷法；拿掉黑紙鶴；第一章風玉開場前就被偷；狀態一句講完
 * 舊版    : r3.306.3  (2026-12-01)　台詞改用人物編號（第四批：對話陣列、台詞檔）
 * 舊版    : r3.306.2  (2026-12-01)　台詞改用人物編號（第三批）
 * 舊版    : r3.282.0  (2026-12-01)　「扛」改成承擔／分擔
 * 舊版    : r3.259.0  (2026-11-29)　r3.259.0：門前守門停用（改由 178 單挑＋道摩戰亂入）
 * 舊版    : r3.258.0  (2026-11-29)　r3.258.0：第 12 章立約殿門前由封務眾守門（被奪越多守門越多）；真結局後日談加三人下落
 * 舊版    : r3.257.0  (2026-11-29)　r3.257.0：道摩軍帶隊喊話、合戰／城內爭奪用的 tag、告示牌懸賞
 * 舊版    : r3.256.0  (2026-11-29)　新增。封務眾（道摩的家臣：玄朔、鐵藏、朱鷺）
 * 內容    : ・三人：玄朔（冷靜寡言、用符）、鐵藏（大嗓門、扛旗持槍）、朱鷺（女，身手快、嘴巴毒）。
 *           ・寶珠被奪：改由該章負責的家臣衝進來搶玉、轉身逃走（取代黑紙鶴）；第一次見到某人時白丸／小雪會介紹。
 *           ・追回：道摩軍事件最後一波由「拿著那顆玉的家臣」帶隊，打完他丟下玉逃走。
 *           ・道摩抓捕妖怪第 2 波、妖怪村外敵來襲第 3 波：菁英換成家臣（附出場與撤退台詞）。
 * 存檔    : flags.fumuSeen（{gensaku:1,…} 見過誰）；flags.jw[c].who（玉在誰手上，由 173 寫入）。
 * 依賴    : 173_jewels（G.JW）、22_event（G.EV.H.wave 的 onE）、12_anim、88_rune（G.AFX）。
 * ============================================================ */
(function () {
  'use strict';
  const F = () => G.SAVE.data.flags, SC = G.SC, ctx = G.ctx, say = (who, text) => ({ who, text }), nar = t => say('', t), rnd = a => a[Math.floor(Math.random() * a.length)];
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
  function pre() { if (!G.ASSET || !G.ASSET.enemies || !G.ENEMY_IDX) return setTimeout(pre, 400); G.ASSET.enemies(KEYS.filter(ok)); }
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
  /* ---------- 事件用：菁英換成家臣 ---------- */
  const name = k => '封務眾・' + R[k].n;
  function boss(k, kind, quiet) { return { elite: ok(k) ? k : 'doma_ritualist', onE: e => { if (!ok(k)) return; e.nmE = name(k); e.fumu = k; const r = R[k], a = r.app[kind] || r.app[0];
    if (quiet) G.UI.toast(name(k) + '：「' + a + '」'); else G.UI.banner(name(k), '「' + a + '」');   /* 合戰、城內爭奪畫面上方有血條，改用小提示 */ const L = meet(k); if (L.length && G.DLG && !G.DLG.active()) G.DLG.start([say(r.n, a), ...L]); } }; }
  const loseLine = k => say(R[k].n, rnd(R[k].lose));
  const tag = (e, k, kind, quiet) => boss(k, kind, quiet).onE(e);
  /* 道摩軍開場：帶隊的家臣先喊一句（之後每波換一句） */
  const ARMY = { gensaku: ['……前隊，進。', '……左翼，包。', '……結陣。'], tetsuzo: ['給我衝！一個都別放過！', '第二隊跟上！慢吞吞的晚飯沒得吃！', '老子親自上！'], toki: ['散開，從兩邊咬。', '別發呆，後面的跟上。', '……我自己來。'] };
  function armyIntro(k) { const r = R[k]; G.UI.banner('道摩軍・帶隊：' + name(k), '「' + ARMY[k][0] + '」'); }
  function armyWave(k, i) { const a = ARMY[k][Math.min(i, 2)]; if (a) G.UI.banner(name(k), '「' + a + '」'); }
  /* ---------- 懸賞（95 告示牌）：見過的家臣才貼；打倒後 20 小時再貼 ---------- */
  const BCD = 20 * 3600e3, bst = () => F().fumuB || (F().fumuB = {});
  function bountyOffer(map, lv) { const s = seen(), L = KEYS.filter(k => s[k] && ok(k) && Date.now() - (bst()[k] || 0) > BCD); if (!L.length || !map) return null; const k = rnd(L), r = R[k];
    return { id: 'fb' + k + Date.now().toString(36), t: 'elite', fk: k, map, lv, k: 0, n: 1, title: '懸賞：' + name(k), desc: '奉行所懸賞。道摩的家臣' + r.n + '在「' + ((G.D.scenes[map] || {}).name || map) + '」出沒，帶著手下搶東西。' }; }
  function bountyDone(k) { bst()[k] = Date.now(); mark(); }
  /* 道摩軍：最後一波＝拿著下一顆可追回寶珠的家臣（沒有就隨機一人） */
  function armyKey() { const J = G.JW; if (J && J.nextRec) { const c = J.nextRec(); if (c) return holder(c); } return rnd(KEYS); }
  /* ---------- 第 12 章：立約殿門前（被奪的玉越多，守門的家臣越多） ---------- */
  const GATE = {
    tetsuzo: { hi: [['tetsuzo', '站住！主上在裡面辦正事，誰都不許過！'], ['tetsuzo', '……你就是一路追著我們跑的那個劍士？好！今天老子不跑了！']], ans: '忘記？主上救過我們的命，老子死都不會忘！',
      bye: [['tetsuzo', '……可惡……手、手不聽使喚了……'], ['tetsuzo', '喂，劍士。主上要是哭了，你、你別笑他。']],
      off: [['', '（門前插著一面倒下的軍旗，旁邊放著一壺沒開封的酒。）'], ['shiro', '大嗓門不在。……他大概是去找能讓道摩回頭的人了。']] },
    toki: { hi: [['toki', '又是你們。……一路上被你搶回去的玉，我都記著帳。'], ['toki', '主上說，今晚就結束了。在那之前，這道門我守。']], ans: '……知道。所以才守在這裡。',
      bye: [['toki', '……嘖。進去吧。'], ['toki', '要是主上回不來，我不會原諒你們。……一輩子都不會。']],
      off: [['toki', '（屋簷上傳來聲音）玉大多在你們手上……主上贏不了的。我才不守一扇會輸的門。'], ['', '（紅影一閃，不見了。屋簷上留著一片朱鷺的羽毛。）']] },
    gensaku: { hi: [['gensaku', '……'], ['gensaku', '主上吩咐：門，不開。']], ans: '……知道。',
      bye: [['gensaku', '（他把手裡的符一張一張收進袖子，跪了下來）……主上，就拜託了。']],
      off: [['', '（門柱上貼著一張黑符，墨跡還沒乾：「玉少，主上尚是道滿。我不擋。——玄朔」）']] } };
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
})();
