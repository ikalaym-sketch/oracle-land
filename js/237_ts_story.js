/* ==========================================================================
 * 檔案    : js/237_ts_story.js
 * 版本    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.842.0  (2026-12-25)　調查物件換成對的圖和大小；劍豪聽到傳聞後一定遇得到、會來道場；汐音的歌自己唱完；公告板委託名稱和地點一致；河岸町交任務的人站對位置；白羽交給颯；守護之龍列進任務頁
 * 舊版    : r3.796.0  (2026-12-18)　任務演出外傳與終章：救少女、守吊橋（村民過橋）、靈氣引怪三波、守路障、保小船、殺出重圍、守神社／港口（冰巨人）、守沙丘、守前庭、清攔船怪、攔巨人（追逐）、背靠背撐住
 * 舊版    : r3.713.0  (2026-12-12)　報告收尾：開場先提失蹤、田埂、狐嫁停頓、筆跡伏筆、立約殿與尾聲精簡、城戰喘息、心結兩套門檻、外傳接回主線、守島碑、旅途日誌、雪與道滿等重逢後才在場
 * 說明    : 外傳「來自遠方的神話」完（gd_end）後開放，任務章節＝第 14 組「外傳　對馬・壹岐」。
 *           ts_m1　古老的島（第 1～3 場：港口船長出航 → T01 登陸 → 守濱亡魂現身 → 與亡魂一起守濱 3 波）
 *           ts_m2　指南車（第 4～5 場：T02 海中鳥居下的人偶、文也的信、找車輪與底座、組裝）
 *           ts_m3　金田城跡（第 6～7 場，蚩尤；第二批接）
 *           ts_m4　壹岐（第 8～10 場：小茂田濱的船 → T04 廢村鬼凧 → T05 景隆之弓）
 *           ts_m5　鬼之窟（第 11～12 場，窟之鬼王；第三批接）
 *           往返：港口船長「出航」（對馬／壹岐）；T01 棧橋、T04 海邊的船可回港口或往另一座島。
 *           守濱同戰：宗助國的亡魂在守點時一起作戰（射出靈光箭、偶爾騎馬衝鋒），不會倒下。
 *           小雪進度對話：神社找小雪 →「聊聊島上的事」（K27～K32）。
 *           指南車：本體與零件圖還沒到，零件先用文字；人偶手臂（八方向）沿用 B9 素材。
 * 旗標    : ts_open → ts_landing → ts_beach → ts_figure → ts_wheel／ts_base → ts_chariot → ts_chiyou → ts_tsushima_end → ts_iki → ts_kite → ts_bow → ts_oni → ts_end；ts_k（小雪說過的段）
 * 依賴    : 53_quest、225_gaiden（隊伍台詞寫法）、236_ts_mobs（怨靈兵）、20_npc（AMB：亡魂 NPC）、58_forge（神社小雪選單 shrineCh）、52_hub（章節／行旅繪圖）
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST; if (!Q || !Q.add) return;
  const F = () => G.SAVE.data.flags, SC = G.SC, act = Q.act, A = G.ANIM, ctx = G.ctx, TK = 1000 / 60, HH = () => G.HERO_H;
  const say = (who, text) => ({ who, text }), nar = t => ({ who: '', text: t }), 蒼 = t => say('蒼真', t);
  const 助 = t => say('ts_sukekuni|亡魂', t), 景 = t => say('ts_kagetaka|亡魂', t), 船 = t => say('船長', t), 文 = t => say('文也', t);
  const flag = k => Object.assign(act(() => { F()[k] = 1; G.SAVE.markDirty(); }), { _flag: k });   /* r3.488.0：_flag＝測試跳章補旗標用 */
  const go = (to, at) => act(() => { SC.trans = { t: 0, to, at: at || null }; });
  const gdTrue = () => !!((F().endSeen_true || F().ending === 'true') && F().ng2_done);   /* r3.713.0：雪與道滿要等「雪的歸來」之後才在場 */
  const PN = { shiro: '白丸', kuzuha: '葛葉', ibaraki: '茨木', hayate: '颯', shion: '汐音', yorimitsu: '源賴光', enno: '役小角', takemikazuchi: '建御雷' };
  const team = () => ((G.PARTY && G.PARTY.list) || []).map(P => P.id).filter(id => PN[id]);
  /* 〔隊伍〕：隊伍第一位說；沒帶人就白丸 */
  const any = (t, w) => () => { const L = team(); return say(L.length ? PN[L[0]] : G.DOGHERE() ? '白丸' : w || G.SOLOWHO(), t); };
  const moment = d => () => { const L = team().filter(i => d[i]); return (L.length ? L : G.DOGHERE() ? ['shiro'] : []).map(i => say(PN[i], d[i])); };
  const L = (...a) => () => a.flatMap(x => typeof x === 'function' ? [].concat(x()) : [x]);
  const TSM = G.TSMAPS = ['T01', 'T02', 'T03', 'T04', 'T05', 'T06'];
  const YG = ['ts_yuan_spear', 'ts_yuan_bow', 'ts_yuan_bomb'];

  /* ---------- 半身像：兩位亡魂（台詞顯示「亡魂」，用「編號|名字」只換半身像） ---------- */
  (function bn() { const ID = G.ID; if (!ID || !ID.CH) return setTimeout(bn, 60);
    for (const [b, n] of [['ts_sukekuni', '宗助國'], ['ts_kagetaka', '平景隆']]) if (!ID.CH[b]) ID.CH[b] = { id: b, n: '亡魂', bust: b, names: [n] }; })();

  /* ---------- 章節：第 14 組「外傳　對馬・壹岐」 ---------- */
  (function hn() { const H = G.HUB; if (!H || !H.chName || !H.maxCh) return setTimeout(hn, 80);
    const c0 = H.chName, o0 = H.open, ids0 = H.ids, f0 = H.firstOf, ch0 = H.chOf, m0 = H.maxCh;
    H.chName = c => c === 14 ? '外傳　對馬・壹岐' : c0(c); H.open = c => c === 14 ? !!F().gd_end : o0(c);
    H.ids = c => c === 14 ? TSM.slice() : ids0(c); H.firstOf = c => c === 14 ? 'T01' : f0(c); H.chOf = id => TSM.includes(id) ? 14 : ch0(id); H.maxCh = () => F().gd_end ? 14 : m0(); })();

  /* ---------- 守濱同戰：宗助國的亡魂（靈光箭＋騎馬衝鋒，不會倒下） ---------- */
  const GH = { on: false, x: 0, y: 0, face: -1, cd: 60, ch: null, arrows: [] };
  const holdOn = () => Q.hold && Q.hold.q && Q.hold.q.id === 'ts_m1' && SC.id === 'T01';
  const foes = () => G.E.filter(e => e.st !== 'dead' && e.hp > 0 && !(e.delay > 0) && !e.bb);
  function ghStep() { if (!holdOn()) { GH.on = false; GH.ch = null; GH.arrows.length = 0; return; }
    if (!GH.on) { GH.on = true; GH.x = 980; GH.y = 640; GH.cd = 60; GH.ch = null; }
    const k = HH() * SC.depth(GH.y);
    if (GH.ch) { const c = GH.ch; c.t++; const q = Math.min(1, c.t / c.n); GH.x = c.x0 + (c.x1 - c.x0) * q;
      for (const e of foes()) if (!c.hit.has(e) && Math.abs(e.x - GH.x) < k * 0.6 && Math.abs(e.y - GH.y) < 34) { c.hit.add(e); G.damageOni(e, 2.2, true, false, { rune: 1 }); e.kb = (e.kb || 0) + c.d * 6; }
      if (q >= 1) GH.ch = null; return; }
    if (--GH.cd > 0) return; const L = foes(); if (!L.length) { GH.cd = 30; return; }
    L.sort((a, b) => Math.hypot(a.x - GH.x, a.y - GH.y) - Math.hypot(b.x - GH.x, b.y - GH.y));
    const t = L[0]; GH.face = t.x < GH.x ? -1 : 1;
    /* 敵人擠成一排＝騎馬衝鋒；否則射一箭 */
    const row = L.filter(e => Math.abs(e.y - t.y) < 40).length;
    if (row >= 3 && Math.random() < 0.45) { const d = GH.face, x1 = Math.max(200, Math.min(1550, GH.x + d * k * 5)); GH.y = Math.max(560, Math.min(820, t.y)); GH.ch = { x0: GH.x, x1, n: 40, t: 0, d, hit: new Set() }; GH.cd = 150; return; }
    GH.arrows.push({ x: GH.x + GH.face * k * 0.5, y: GH.y, z: k * 1.1, e: t, t: 0 }); GH.cd = 70; }
  function arrStep() { for (let i = GH.arrows.length - 1; i >= 0; i--) { const a = GH.arrows[i]; a.t++; const e = a.e; if (!e || e.st === 'dead' || !(e.hp > 0) || a.t > 60) { GH.arrows.splice(i, 1); continue; }
      const tz = HH() * SC.depth(e.y) * 0.55, dx = e.x - a.x, dy = e.y - a.y, dz = tz - a.z, d = Math.hypot(dx, dy, dz), sp = 16; a.px = a.x; a.py = a.y - a.z;
      if (d < sp) { G.damageOni(e, 1.4, false, false, { rune: 1 }); GH.arrows.splice(i, 1); continue; } a.x += dx / d * sp; a.y += dy / d * sp; a.z += dz / d * sp; } }
  (function hkH() { if (!G.heroStep) return setTimeout(hkH, 60); const hs0 = G.heroStep; G.heroStep = function () { try { ghStep(); if (GH.arrows.length) arrStep(); } catch (x) { GH.on = false; } return hs0.apply(this, arguments); }; })();
  /* 畫：亡魂（依地面 y 排序）＋靈光箭 */
  function drawGhost(key, x, y, an, ms, flip, a) { const u = A.get(key); if (!u) { if (!drawGhost[key]) { drawGhost[key] = 1; Promise.resolve(A.load(key)).catch(() => {}); } return; }
    const c = u.act[an] || u.act.idle; if (!c) return; const s = HH() * SC.depth(y) / (u.refH || 130); A.draw(u, A.frameAt(c.loop ? c : Object.assign({}, c, { loop: an !== 'fade' }), ms), x, y, s, flip, a === undefined ? 0.92 : a); }
  (function hkO() { const O = G.OCC; if (!O || !O.add) return setTimeout(hkO, 80); const oa = O.add.bind(O);
    O.add = function (Ls) { oa(Ls); if (GH.on && SC.id === 'T01') Ls.push({ y: GH.y, oc: { fn: () => drawGhost('n_ts_sukekuni', GH.x, GH.y, 'idle', G.t * TK, GH.face < 0, 0.9) } });
      for (const s of SCN) if (s.map === SC.id && s.on()) Ls.push({ y: s.y, oc: { fn: () => s.draw() } }); }; })();
  (function hkD() { if (!G.drawFx) return setTimeout(hkD, 60); const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments);
      if (GH.arrows.length) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const a of GH.arrows) { if (a.px === undefined) continue; const x = a.x, y = a.y - a.z, g = ctx.createLinearGradient(a.px, a.py, x, y);
          g.addColorStop(0, 'rgba(150,210,255,0)'); g.addColorStop(1, 'rgba(210,240,255,.95)'); ctx.strokeStyle = g; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a.px - (x - a.px) * 2, a.py - (y - a.py) * 2); ctx.lineTo(x, y); ctx.stroke(); } ctx.restore(); }
      if (GH.ch && GH.on) { const k = HH() * SC.depth(GH.y); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(GH.x - GH.ch.d * k * 2, 0, GH.x, 0); g.addColorStop(0, 'rgba(140,200,255,0)'); g.addColorStop(1, 'rgba(170,220,255,.35)');
        ctx.fillStyle = g; ctx.fillRect(Math.min(GH.x, GH.x - GH.ch.d * k * 2), GH.y - k * 1.3, k * 2, k * 1.3); ctx.restore(); }
      if (KITE) kiteDraw(); return r; }; })();

  /* ---------- 場景擺設：守濱武士站在石壘、樋詰城的老樟樹下（劇情步驟外也看得到） ---------- */
  const SCN = [
    { map: 'T05', x: 1095, y: 539, on: () => F().ts_bow && !F().ts_oni, draw() { drawGhost('n_ts_kagetaka', 1095, 539, 'idle', G.t * TK, true); } }];

  /* ---------- 第 9 場：鬼凧被風吹走 ---------- */
  let KITE = null; const KI = []; for (let i = 0; i < 6; i++) { const im = new Image(); im.src = 'a/ts/kite_' + i + '.webp?v=' + G.VER; KI.push(im); }
  function kiteDraw() { const k = KITE; k.t++; if (k.t > 220) { KITE = null; return; } const q = k.t / 220, x = k.x + q * 520 + Math.sin(k.t * 0.08) * 30, y = k.y - q * 380 - Math.sin(k.t * 0.05) * 20, im = KI[Math.floor(k.t / 7) % 6], s = 64 * SC.depth(k.y) * (1 - q * 0.45);
    if (!im.complete || !im.naturalWidth) return; ctx.save(); ctx.globalAlpha = Math.min(1, (220 - k.t) / 30); ctx.translate(x, y); ctx.rotate(Math.sin(k.t * 0.1) * 0.25); ctx.drawImage(im, -s / 2, -s * 0.41, s, s);
    ctx.strokeStyle = 'rgba(240,230,210,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, s * 0.4); ctx.quadraticCurveTo(-s * 0.4, s * 1.2, -s * 0.9, s * 1.6); ctx.stroke(); ctx.restore(); }

  /* ============================ 第 1～3 場　對馬・小茂田海灘 ============================ */
  Q.add({ id: 'ts_m1', ch: 14, main: true, title: '古老的島', desc: '港口的船長說，有一座連海鳥都不叫的島。', reward: { exp: 700, gold: 500 }, need: () => !!F().gd_end,
    steps: [
      { t: 'talk', map: 'G06', at: 'center', dx: 240, u: 'n_gd_captain', name: '船長', text: '港口：找船長', lines: L(船('準備好了？那座島離這裡一天的海路。'), 船('老實說，我只在遠處看過。沙灘上全是舊船骨，像巨獸的肋骨。'), 船('還有……那座島上，連海鳥都不叫。'),
        any('死人的味道。很舊。很多。', '蒼真'), 船('怕的話現在還能回頭。'),
        { choice: [{ label: '出航', then: [船('好！升帆！'), flag('ts_open'), go('T01', [780, 570])] }, { label: '再準備一下', then: [船('想好了再來找我。'), flag('ts_open')] }] }) },
      { t: 'cut', map: 'T01', lines: [nar('（灰色的沙灘，海霧。半埋的古戰船船骨。）'), 船('我在船上等你們。天黑前回來。'), nar('（沙地隆起，元軍怨靈兵一個接一個爬出。）')] },
      { t: 'kill', map: 'T01', at: [900, 620], text: '擊退從沙裡爬出的怨靈兵', n: 5, foes: ['ts_yuan_spear', 'ts_yuan_bow', 'ts_yuan_spear', 'ts_yuan_bomb', 'skel'] },
      { t: 'talk', map: 'T01', at: [1080, 600], u: 'n_ts_sukekuni', name: '亡魂', text: '霧中的騎馬武士', lines: L(nar('（霧中傳來馬蹄聲。一名騎馬武士的亡魂停在眾人面前。）'), 助('……又來了嗎。'), 助('這次，我仍然在這裡。'), 蒼('我們不是來侵略的。'),
        助('（看了很久）……是啊。你們的刀，是朝著海的。'), 助('我是這片濱的守將。很久以前，我帶著不到百騎，在這裡等過一支很大的船隊。'), 助('我們沒有贏。可是我們沒有退。'),
        moment({ shiro: '他守的門……是整座島。', kuzuha: '好冷的靈氣……可是不可怕。像冬天的灶，熄了，還留著形狀。', ibaraki: '不到一百人擋一支船隊？……人類有時候，比鬼還不要命。', hayate: '他的眼睛一直看著海。七百年都沒移開過吧。',
          shion: '海把他們帶走了，又把他們送回來……海真的很殘忍。', yorimitsu: '（向亡魂一禮）武人之禮。前輩，辛苦了。', enno: '前鬼、後鬼，跪下。……對，你們也會跪。', takemikazuchi: '守島之魂。這片海的神，一定都記得。' }),
        助('異鄉的劍士。你們不是敵人。'), 助('那就幫我……再守一次這片濱。'), flag('ts_landing')) },
      /* r3.796.0：守濱的亡魂站在沙丘前，怨靈兵從海那頭衝向沙丘——你和他一起擋（上方「沙丘」安危條與剩餘秒數；356 ritual 守護） */
      { t: 'fn', map: 'T01', at: [900, 650], text: '和亡魂一起守住沙丘', lines: [助('牠們從海裡來，三次。每一次都比上一次多。'), 助('守住我身後那道沙丘。那後面，是村子的方向。')],
        run: (q, done) => { if (!G.QSTAGE) return done(); const me = q.steps.find(x => x.text === '和亡魂一起守住沙丘');
          G.QSTAGE.ritual({ map: 'T01', p: [900, 650], npc: { u: 'n_ts_sukekuni', name: '亡魂', face: 1 }, guard: 1, dur: 50, hitDmg: 3, foes: ['ts_yuan_spear', 'ts_yuan_bow', 'ts_yuan_bomb', 'ts_yuan_spear', 'skel'], maxN: 5, every: 400, elite: true, dist: 380,
            sigil: 'fx_sigil_shrine', sigK: 0.8, sigA: 0.55, tint: '170,200,230', aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.4, sfx: ['x2_core', 'fx_dust', '200,190,160', 1.3], intro: me && me.lines,
            title: '守住沙丘', sub: '怨靈兵從海裡爬上來', barLabel: '沙丘', failTitle: '沙丘被衝破了', doneTitle: '怨靈兵退回海裡了', lines: { hit: '……還沒完。', near: '怨靈兵衝向沙丘了！' } }, done); } },
      { t: 'talk', map: 'T01', at: [1080, 600], u: 'n_ts_sukekuni', name: '亡魂', text: '和守濱的亡魂說話', lines: L(助('……多謝。很久沒有人站在我旁邊了。'), 助('可是，這些不是我們當年的敵人。牠們只是被叫醒的死人。'), 助('叫醒牠們的東西，在霧裡。'),
        助('霧從那座山城的方向湧下來。山上有一座很老的石城，比我還老。'), 助('霧裡有一個不屬於這座島的東西。牠在數我們的死人。'), any('數死人？'), 助('一個、兩個……像在點兵。'), 助('往北，沿著海灣走。小心霧。'), flag('ts_beach')) }] });

  /* ============================ 第 4～5 場　淺茅灣海道・指南車 ============================ */
  const SCN9 = (q, done, run, o) => (G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done()), ifp = (i, t) => (Q.ifp ? Q.ifp(i, t) : null), HK = y => G.HERO_H * G.SC.depth(y);
  Q.add({ id: 'ts_m2', ch: 14, main: true, after: 'ts_m1', title: '指南車', desc: '沿著海灣往北。海中立著一排鳥居。', reward: { exp: 700, gold: 500 },
    steps: [
      { t: 'cut', map: 'T02', lines: L(nar('（曲折的海灣，松林小徑。海中立著一排鳥居。）'), any('海裡有鳥居。'), 蒼('退潮的時候，應該走得過去。'), nar('（灌木裡竄出兩頭異獸。）')) },
      { t: 'kill', map: 'T02', at: [700, 640], text: '擊退海道上的異獸', n: 4, foes: ['qiongqi', 'taowu', 'ts_yuan_spear', 'ts_yuan_bow'], elite: '窮奇與檮杌', eliteSub: '從大陸渡海而來的凶獸' },
      { t: 'look', map: 'T02', at: [900, 520], label: '海中鳥居', text: '調查海中鳥居', lines: L(nar('（海中鳥居下，半埋著一個青銅的小人偶，手臂伸得筆直。）'), 蒼('……人偶？'), nar('（不管怎麼轉，人偶的手臂都指著同一個方向。）'), any('牠的手，一直指著同一邊。'),
        nar('（寫信給文也。）'), 文('（書信）你畫的這個，很像古書裡的「指南車」。'), 文('（書信）傳說大陸上古時，有個戰神能召來大霧，讓敵軍自相殘殺。另一方造了一輛車，車上的人偶永遠指向南方，靠它在霧中找到了路。'),
        文('（書信）這座島在白村江之戰後築了山城，渡海來的人很多，古物流到這裡不奇怪。'), 文('（書信）如果你要進霧裡，把它修好帶著。車輪、底座應該就在附近。'), flag('ts_figure'), act(() => G.UI.banner('取得　指南車的人偶', '還差車輪與底座'))) },
      { t: 'gather', map: 'T02', text: '找到指南車的車輪與底座', spots: [
        { at: [330, 600], label: '倒下的路標', lines: L(nar('（倒下的路標木柱下，壓著一個青銅車輪。）'), any('輪子上刻著看不懂的字。'), flag('ts_wheel'), act(() => G.UI.toast('取得　指南車的車輪'))) },
        { at: [1380, 560], label: '小祠', lines: L(nar('（怨靈封印的小祠旁，埋著一塊青銅底座。）'), any('這個祠……是封住什麼的嗎？'), flag('ts_base'), act(() => G.UI.toast('取得　指南車的底座'))) }] },
      { t: 'cut', map: 'T02', lines: [nar('（組裝。）'), 蒼('……好了。'), nar('（人偶的手臂慢慢轉動，最後停下，指向山上的石城。）'), 蒼('不是南方。'), { text: '牠指的，是霧的中心。', get who() { return G.DOGHERE() ? '白丸' : G.SOLOWHO(); } }, flag('ts_chariot'),
        act(() => G.UI.banner('指南車修好了', '人偶的手臂指著金田城'))] },
      /* 走進濃霧：看人偶的手指哪邊就走哪邊 */
      { t: 'fn', map: 'T02', text: '推著指南車，走進濃霧', run: (q, done) => SCN9(q, done, S => { const H = G.H, FG = [0, 1, 2, 3, 4, 5, 6, 7].map(i => S.img('a/ts/fog_' + i + '.webp')), AR = {}, C0 = S.img('a/ts/chariot_idle.webp'); for (const d of ['E', 'W', 'N']) AR[d] = S.img('a/ts/arm_' + d + '.webp'); let dir = 'E', a = 0; const CH = [836, 640];
          const oc = document.createElement('canvas'); S.draw('o', c => { const V = G.SC.view(), k = 0.5, w = Math.ceil(V.vw * k), h = Math.ceil(V.vh * k); a = Math.min(1, a + 0.01); if (oc.width !== w || oc.height !== h) { oc.width = w; oc.height = h; } const g = oc.getContext('2d'), x0 = G.SC.cam.x - V.vw / 2, y0 = G.SC.cam.y - V.vh / 2; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(206,212,220,.72)'; g.fillRect(0, 0, w, h); const im = FG[Math.floor(G.t / 15) % 8](); if (im) { const ts = 512 * k * 1.6, ox = -((G.t * 0.25 + x0 * k * 0.5) % ts), oy = -((y0 * k * 0.5) % ts); g.globalAlpha = 0.85; for (let x = ox - ts; x < w; x += ts) for (let y = oy - ts; y < h; y += ts) g.drawImage(im, x, y, ts, ts); g.globalAlpha = 1; }
            g.globalCompositeOperation = 'destination-out'; const hx = (H.x - x0) * k, hy = (H.y - HK(H.y) * 0.5 - y0) * k, r = HK(H.y) * 2.6 * k, q9 = g.createRadialGradient(hx, hy, r * 0.35, hx, hy, r); q9.addColorStop(0, 'rgba(0,0,0,1)'); q9.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q9; g.fillRect(0, 0, w, h); c.globalAlpha = a; c.drawImage(oc, x0 - 2, y0 - 2, V.vw + 4, V.vh + 4); });
          const cart = { x: CH[0], y: CH[1], name: '', deco: 1, hold: true, keep: 1, _evc: 1, _qsKeep: 1, qsdraw: n => { const c = G.ctx, im = C0(), s9 = HK(n.y) * 1.2 / 438; if (im) c.drawImage(im, n.x - 256 * s9, n.y - 480 * s9, 512 * s9, 512 * s9); const ar = AR[dir](); if (ar) { const z = s9 * 0.66; c.drawImage(ar, n.x - 27 * s9 - 128 * z, n.y - 371 * s9 - 128 * z, 256 * z, 256 * z); } } }; S.z.props.push(cart); G.NPC.push(cart);
          /* 車跟著主角走：停在路口中間，等他看 */
          const P = ok => [[300, 640, '左邊的路', ok === 'W'], [880, 496, '什麼都沒有的地方', ok === 'N'], [1380, 640, '右邊的路', ok === 'E']], W = ['E', 'W', 'N'].map((d, i) => ({ P: P(d), set: () => { dir = d; }, L: i === 0 ? [nar('（霧濃到看不見自己的腳。）'), ...(G.DOGHERE() ? [say('白丸', '（打了個噴嚏）霧裡全是鐵的味道。鼻子沒用了。')] : []), 蒼('看它的手。')] : i === 2 ? [nar('（人偶的手，指著什麼都沒有的地方。）'), 蒼('……走。')] : null }));
          H.x = CH[0] - 70; H.y = CH[1] + 12; S.forks(W, { start: [CH[0] - 70, CH[1] + 12], wrong: n => Q.Lx(n === 1 ? ifp('shion', '這棵松樹，剛才看過了。') : ifp('shion', '它在跟我們打招呼了。'), () => (G.PARTY && G.PARTY.slots && G.PARTY.slots().includes('shion')) ? null : nar('（又看到了同一棵松樹。）'))() }, () => { S.say([nar('（霧薄了。石牆就在眼前。剛才左右兩條路，底下全是斷崖。）')], () => S.end()); }); }) }] });

  /* ============================ 第 8～10 場　壹岐 ============================ */
  Q.add({ id: 'ts_m4', ch: 14, main: true, after: 'ts_m3', title: '壹岐的怪火', desc: '船長說，壹岐那邊夜裡也冒起了怪火。', reward: { exp: 750, gold: 520 },
    steps: [
      { t: 'talk', map: 'T01', at: [760, 500], u: 'n_gd_captain', name: '船長', text: '小茂田海灘：回船上', lines: L(船('辛苦了！……霧散了，海鳥也回來了。'), 船('不過，壹岐那邊，這幾天夜裡也冒起了怪火。'), 船('要順路去看看嗎？反正你們應該也停不下來。'),
        { choice: [{ label: '前往壹岐', then: [flag('ts_iki'), go('T04', [260, 640])] }, { label: '先回港口', then: [flag('ts_iki'), go('G06')] }] }) },
      { t: 'cut', map: 'T04', lines: L(nar('（廢棄的漁村。屋頂塌陷，漁網腐爛。）'), any('這裡沒有人很久了。')) },
      { t: 'kill', map: 'T04', at: [800, 650], text: '擊退廢村裡的亡者', n: 5, foes: ['hone_onna', 'fuhai', 'ts_yuan_spear', 'ts_yuan_bomb', 'ts_yuan_bow'] },
      { t: 'look', map: 'T04', at: [1010, 590], label: '井邊的風箏', text: '調查井邊', lines: L(nar('（井邊，一個褪色的風箏卡在井口。）'), 蒼('風箏？'), any('上面畫著一個鬼……咬著武士的頭盔。'), any('是這座島的鬼凧吧。聽說是在講一個武士斬鬼的故事。'),
        act(() => { KITE = { x: 1180, y: 520, t: 0 }; }), nar('（風箏的繩子斷了，被風吹向山上的方向——一座燒毀的山城。）'), flag('ts_kite')) },
      { t: 'cut', map: 'T05', lines: [nar('（黃昏。燒焦的門柱、崩塌的土牆、一棵老樟樹。）'), nar('（城跡裡，白骨一具具站了起來。）')] },
      { t: 'kill', map: 'T05', at: [800, 640], text: '擊退城跡的白骨', n: 4, foes: ['skel', 'skel', 'gashadokuro', 'skel'], elite: '餓者髑髏', eliteT: 'gashadokuro', eliteSub: '城跡的白骨聚成一具巨骸' },
      { t: 'talk', map: 'T05', at: [1095, 545], u: 'n_ts_kagetaka', name: '亡魂', text: '老樟樹下的武將', lines: L(nar('（樟樹下，一名大鎧武將的亡魂拄著大弓。）'), 景('……你們，從對馬來。'), 景('那邊的霧散了。我感覺得到。'), 蒼('你是這座城的……'),
        景('我是守這座島的人。守不住，就留在這裡。'), 景('（看向遠處的山）那邊有一座很老的墳。巨石堆成的。'), 景('墳裡封著一個東西——很久以前，一位武士斬下的鬼頭。'), 景('這幾天，那顆頭在長出身體。'),
        景('我守不住這座城。……可那座墳，不能再失守。'), nar('（亡魂把大弓遞出。）'), 景('拿去吧，我的弓。'), 景('鬼頭會飛。用這把弓，射牠的頭。'), any('你不一起去？'), 景('我的腳，離不開這座城。'), 景('……替我，把那顆頭射下來。'),
        flag('ts_bow'), act(() => G.UI.banner('取得　景隆之弓', '窟之鬼王戰：用專鍵射擊飛起的鬼首'))) }] });

  /* ---------- 往返：港口船長出航；T01、T04 的船 ---------- */
  const goSea = (to, at) => [go(to, at)];
  const TRIP = {
    G06: [[330, 690], '船長・出航', () => F().ts_open, () => [{ label: '對馬・小茂田海灘', then: goSea('T01', [780, 570]) }].concat(F().ts_iki ? [{ label: '壹岐・瀨戶漁村', then: goSea('T04', [260, 640]) }] : [])],
    T01: [[700, 500], '船・回港口', () => true, () => [{ label: '回港口', then: goSea('G06') }].concat(F().ts_iki ? [{ label: '壹岐・瀨戶漁村', then: goSea('T04', [260, 640]) }] : [])],
    T04: [[230, 640], '船・回港口', () => true, () => [{ label: '回港口', then: goSea('G06') }, { label: '對馬・小茂田海灘', then: goSea('T01', [780, 570]) }]] };
  setInterval(() => { try { const H = G.HUB, b = TRIP[SC.id]; if (!H || !H.marks || !b || SC.trans) return; const ok = b[2](), has = H.marks.some(m => m.id === 'tstrip');
      if (!ok) { if (has) H.marks = H.marks.filter(m => m.id !== 'tstrip'); return; } if (has) return; const p = (SC.snap && SC.snap(b[0][0], b[0][1], 'walk', 200)) || b[0];
      H.marks.push({ id: 'tstrip', x: p[0], y: p[1], label: b[1], kind: 'look', main: false, run: () => G.DLG.start([nar('（要去哪裡？）'), { choice: b[3]().concat([{ label: '留下', then: [] }]) }]) }); } catch (x) {} }, 1000);

  /* ---------- 小雪・對馬壹岐進度對話 K27～K32（神社找小雪 →「聊聊島上的事」） ---------- */
  const tl = s => s.split('／').map(x => { const m = x.match(/^(〔真〕)?([^：]+)：(.*)$/); if (!m) return nar(x); return m[1] ? (gdTrue() ? say(m[2], m[3]) : null) : say(m[2], m[3]); }).filter(Boolean);
  const K = [
    ['K32', () => F().ts_end, '小雪：兩座島的亡魂，都去休息了吧。／小雪：我想在神社替他們立一塊小碑。不寫名字……寫「守島的人」。／〔真〕雪：守過的人，都不該被忘記。／〔真〕道滿：……我來刻。'],
    ['K31', () => F().ts_bow, '小雪：（摸著景隆之弓）好重……這是一個人守不住城、還是一直守到最後的重量。'],
    ['K30', () => F().ts_chiyou, '小雪：大陸的戰神，居然說「這座城築得好」。／小雪：……被敵人稱讚的城，一定是很多人一起守下來的。'],
    ['K29', () => F().ts_chariot, '小雪：那個會一直指著同一個方向的人偶……／小雪：好像白丸。不管我在哪，牠的鼻子都朝著我。'],
    ['K28', () => F().ts_beach, '小雪：守濱的亡魂，到現在還在守……／小雪：七百年。比雪等的還久。……他一定很累了。'],
    ['K27', () => F().ts_open, '小雪：古老的島……船長說連海鳥都不叫？／小雪：那裡死過很多人吧。到了島上，我要親口跟他們說一聲「辛苦了」。']];
  function xueLines() { const k = K.find(x => x[1]()); if (!k) return null; const seen = F().ts_k = F().ts_k || {}, L0 = tl(k[2]);
    if (seen[k[0]]) return [L0.filter(x => x.who === '小雪').pop() || L0[L0.length - 1]]; seen[k[0]] = 1; G.SAVE.markDirty(); return L0; }
  (function hk() { const FG = G.FORGE; if (!FG || !FG.shrineCh) return setTimeout(hk, 90); const ch0 = FG.shrineCh.bind(FG);
    FG.shrineCh = function () { const L0 = ch0.apply(this, arguments); if (!F().ts_open) return L0; return [{ label: '聊聊島上的事', then: [{ do: () => { const l = xueLines(); if (l) G.DLG.start(l); } }] }].concat(L0); }; })();

  G.TS = { GH, SCN, K, kite: (x, y) => { KITE = { x, y, t: 0 }; }, drawGhost, YG };
})();
