/* ==========================================================================
 * 檔案    : js/334_dojo_quest.js
 * 版本    : r3.748.0  (2026-12-14)　赤糸威大鎧反彈改紅光回擊、測試頁重整 8 頁、素材總表＋14 張素材圖、任務頁頁籤合併
 * 舊版    : r3.743.0  (2026-12-14)　道場／劍豪：人物身高以主角為基準統一、對話去章節字眼、敵方劍豪登錄圖鑑、劍豪圖鑑補故事與原型、任務頁列出道場任務／稽古掛札／劍豪傳聞、玄武館加入據點
 * 舊版    : r3.732.0  (2026-12-13)　同行弟子身高基準改用 refH（跟道場內一致）
 * 舊版    : r3.725.0  (2026-12-13)　道場任務：新八的小鬼任務改到第一章誓紙回舟灘
 * 舊版    : r3.704.0  (2026-12-12)　同行者也給 335 稽古掛札用（DJ.bdBuddy）
 * 舊版    : r3.703.0  (2026-12-12)　新增：道場第三批——弟子／師範任務 D1～D7、M1～M3（台詞依 DOJO_SCRIPT_v1/v2）＋升段推薦條件
 * 說明    : 一、任務走既有任務系統（53_quest）：任務頁、指引箭頭、主線／支線分類照舊；委託人不在地圖上另生，改由道場裡的弟子／師範對話選單「委託」接（頭上金色「！」）。
 *           二、同行：D1 新八、D2 千鶴、D3 鬼塚、D5 千鶴、D6 鬼塚、D7 堅田、M2 玄齋——任務討伐步驟的地圖上會跟著主角打（不會受傷、不擋路）。
 *               D4 新八被圍在後山（站著發抖，不參戰）；M3 鐵藏用封務眾頭目圖，打到三成撤退。
 *           三、升段推薦（DJ.req）：初段←D1、D2；二段←D3、D4＋劍豪 1；三段←D5、D6＋劍豪 3；四段←D7、M1＋劍豪 5；五段←M2＋劍豪 7；
 *               免許皆傳←M3＋劍豪 8＋主線第 11 章結束。劍豪（第四批）完成前，「劍豪 N」暫以主角等級 30／45／60／75 代替。
 *           四、測試頁：道場任務全部完成／任務重置／解鎖到目前段位。
 * 存檔    : 沿用 save.qs[dj_d1…dj_m3]（任務系統）；不新增欄位
 * 依賴    : 332_dojo、333_dojo_map（DJ.CAST、對話選單）、53_quest、26_boss＋178_fumu2（fumu_tetsuzo）、87_story2（友軍繪製）
 * ========================================================================== */
'use strict';
(function () {
  const DJ = G.DOJO, Q = G.QST, SC = G.SC, H = G.H, B = G.BOSS; if (!DJ || !Q || !Q.add) return;
  const say = (who, text) => ({ who, text }), nar = t => say('', t), 蒼 = t => say('蒼真', t), act = fn => ({ do: fn });
  const st = () => DJ.st(), HH = () => G.HERO_H, DM = 'T_dojo';
  const N = { gensai: '玄齋', katada: '堅田', onizuka: '鬼塚', chizuru: '千鶴', shinpachi: '新八' };

  /* ---------- 任務表 ---------- */
  const K = (map, n, foes, o) => Object.assign({ t: 'kill', map, n, foes }, o || {});
  const END = (map, lines) => ({ t: 'goto', map, lines });
  const QS = [
    { id: 'dj_d1', by: 'shinpachi', r: 0, buddy: 'shinpachi', title: '道場・回舟灘的小鬼', desc: '新八想去趕走誓紙回舟灘偷漁網的小鬼，可是一個人有點怕。',
      lines: [say('新八', '師兄！誓紙回舟灘那邊，有小鬼在偷漁夫的網！我想去趕走牠們……可是一個人有點怕……')],
      steps: [K('W_R01_06', 5, ['kioni', 'midorioni'], { text: '和新八趕走回舟灘的小鬼' }),
        END('W_R01_06', [say('新八', '我、我打中了！師兄你看到了嗎！'), say('漁夫', '謝啦，小劍士！網總算保住了。'), say('新八', '（臉紅）我是劍士……嘿嘿。')])] },
    { id: 'dj_d2', by: 'chizuru', r: 0, buddy: 'chizuru', title: '道場・古道的山賊', desc: '杉影古道有山賊攔路搶貨。師範叫千鶴去處理，也要你跟。',
      lines: [say('千鶴', '杉影古道最近有山賊攔路搶商人的貨。師範叫我去處理。……你也來。'), say('千鶴', '不是我需要幫忙。是師範說要你跟。')],
      steps: [K('W_R01_03', 4, ['nobushi', 'bushi'], { text: '打退山賊（第一波）' }), K('W_R01_03', 4, ['nobushi', 'yaribushi'], { text: '打退山賊（第二波）', elite: '山賊頭', eliteSub: '古道的山賊' }),
        END('W_R01_03', [say('千鶴', '……你剛才幫我擋了一下。謝了。'), say('千鶴', '下次不用。我自己來得及。')])] },
    { id: 'dj_d3', by: 'onizuka', r: 1, buddy: 'onizuka', title: '道場・雷原試刀', desc: '鬼塚想找真正的妖怪試他的長木刀。',
      lines: [say('鬼塚', '我想找真正的妖怪試試我的長木刀！聽說雷原那邊有很多雷獸！'), say('堅田', '用木刀打雷獸？'), say('鬼塚', '對啊！很帥吧！')],
      steps: [K('W_R04_04', 6, ['enemy_raiju'], { text: '和鬼塚打退雷獸群' }), END('W_R04_04', [say('鬼塚', '（頭髮都豎起來）……木刀會導電，我現在才知道。')])] },
    { id: 'dj_d4', by: 'chizuru', r: 1, kid: 1, title: '道場・後山救人', desc: '新八說要「一個人修行」，結果不見了。',
      lines: [say('千鶴', '新八不見了。他昨天說要「一個人修行」。'), say('千鶴', '……他提過神社後山。我去城裡找，你去山上。')],
      steps: [K('hub_mountain', 4, ['gaki', 'kodama'], { text: '救出被圍住的新八（第一波）' }), K('hub_mountain', 4, ['gaki', 'kodama'], { text: '救出被圍住的新八（第二波）' }),
        K('hub_mountain', 4, ['kurooni', 'gaki'], { text: '救出被圍住的新八（第三波）' }),
        END('hub_mountain', [say('新八', '對不起……我只是想快點變強……'), 蒼('變強不急。活著回來比較重要。'), say('新八', '……嗯。')])] },
    { id: 'dj_d5', by: 'chizuru', r: 2, buddy: 'chizuru', title: '道場・狐路修行', desc: '千鶴想出去修行幾天，堅田說一個人不行。',
      lines: [say('千鶴', '我想出去修行幾天。堅田師兄說一個人不行。……你有空嗎？')],
      steps: [K('W_R03_01', 4, ['kitsunebi', 'yokyubi'], { text: '修行：第一波' }), K('W_R03_01', 4, ['yokyubi', 'kitsunebi_ao'], { text: '修行：第二波' }), K('W_R03_01', 5, ['yokyubi', 'kitsunebi'], { text: '修行：第三波' }),
        END('W_R03_01', [nar('（千鶴坐在石頭上休息。）'), say('千鶴', '我小時候，家裡的道場被人踢館，爸爸輸了，道場就關了。'), say('千鶴', '所以我想變強。強到誰來都不會輸。'), say('千鶴', '……說這些幹嘛。走吧，回去了。')])] },
    { id: 'dj_d6', by: 'onizuka', r: 2, buddy: 'onizuka', title: '道場・橋頭的踢館浪人', desc: '一群浪人在河岸町橋頭說玄武館的人都是膽小鬼。',
      lines: [say('鬼塚', '有一群浪人在河岸町橋頭，說玄武館的人都是膽小鬼！我忍不住了！'), say('堅田', '不准在城裡鬧事。……去把他們「請」走就好。')],
      steps: [K('T_kawagishi', 6, ['nobushi', 'bushi', 'yaribushi'], { text: '把踢館浪人請走', at: 'center', elite: '浪人頭', eliteSub: '踢館浪人' }),
        END('T_kawagishi', [say('浪人頭', '你們……不是說只會揮木刀嗎……'), say('鬼塚', '木刀也很痛喔。')])] },
    { id: 'dj_d7', by: 'katada', r: 3, buddy: 'katada', title: '道場・送藥到炭里', desc: '藥舖要送一批藥到炭里，路上有鬼族的散兵。',
      lines: [say('堅田', '藥舖要送一批藥到炭里，路上最近有鬼族的散兵。我跟你一起去。')],
      steps: [K('W_R05_07', 4, ['kurooni', 'shirooni'], { text: '護送：打退鬼族遊兵（第一波）' }), K('W_R05_07', 5, ['kurooni', 'kanakuma'], { text: '護送：打退鬼族遊兵（第二波）' }),
        END('W_R05_07', [say('堅田', '我年輕的時候，也像鬼塚一樣衝。是師範把我打醒的。'), say('堅田', '現在換我看著他們。……這比自己打還累。')])] },
    { id: 'dj_m1', by: 'gensai', r: 3, title: '師範・古都夜街', desc: '古都夜街有人在找玄武館的人麻煩。',
      lines: [say('玄齋', '古都的夜街，有人在找穿玄武館衣服的人麻煩。'), say('玄齋', '動手的，是一個叫鐵藏的人的手下。'), 蒼('鐵藏？道摩的家臣？'), say('玄齋', '……你認識？'), say('玄齋', '去把人清掉。不要殺。')],
      steps: [K('Q_kyoto_night', 4, ['ashigun', 'bushi'], { text: '清掉鐵藏的手下（第一波）' }), K('Q_kyoto_night', 5, ['ashigun', 'yaribushi'], { text: '清掉鐵藏的手下（第二波）' }),
        END('Q_kyoto_night', [say('手下', '鐵藏大人說……玄武館的老頭子，欠他一筆帳……')])] },
    { id: 'dj_m2', by: 'gensai', r: 4, buddy: 'gensai', title: '師範・老朋友的墓', desc: '陪師範走一趟街道，去看一個老朋友。',
      lines: [say('玄齋', '陪我走一趟街道。我要去看一個老朋友。')],
      steps: [END('Q_road_fuji', [nar('（街道旁一座小墓，玄齋放下一壺酒。）'), say('玄齋', '我跟鐵藏，以前是同一個道場的師兄弟。這裡埋的，是我們的師父。'),
          say('玄齋', '師父說：刀是用來讓人活下去的。鐵藏說：活下去的只有強的人。'), say('玄齋', '我們吵了一整晚，第二天他就走了。'), nar('（四周的地面冒出黑氣。）')]),
        K('Q_road_fuji', 6, ['yomigun'], { text: '和師範擋下黃泉兵' }), END('Q_road_fuji', [say('玄齋', '（收刀）……他知道我每年今天會來。')])] },
    { id: 'dj_m3', by: 'gensai', r: 5, title: '師範・鐵藏的戰帖', desc: '鐵藏約師範在雪見社跡見面。師範不去，派你去。',
      lines: [say('堅田', '師範，門口有人送來這個。'), say('玄齋', '（看完）鐵藏約我在雪見社跡見面。'), say('玄齋', '我不去。'), say('堅田', '師範！'),
        say('玄齋', '我去了，就會拔刀。蒼真，你替我去。告訴他：玄武館不接他的帖。')],
      steps: [K('T_yukimi', 4, ['ashigun', 'yaribushi'], { text: '擊退鐵藏的手下' }),
        { t: 'fn', map: 'T_yukimi', text: '對付鐵藏', run: (q, done) => tetsu(done) },
        END('T_yukimi', [say('鐵藏', '玄齋那傢伙，連自己來都不敢？'), 蒼('他說不接你的帖。'), say('鐵藏', '（大笑）還是一樣。好，那就換我去找他。')])] }];
  const BY = {}; for (const d of QS) BY[d.id] = d;

  const rk = () => st().r;
  for (const d of QS) Q.add({ id: d.id, title: d.title, desc: d.desc, need: () => st().on && rk() >= d.r,
    giver: { map: DM, name: N[d.by], u: 'n_dj_' + d.by, need: () => false, lines: d.lines },   /* need:false＝任務系統不另生委託人，由道場對話選單接 */
    steps: d.steps, reward: { gold: 1, exp: 1, mat: { jade: d.id[3] === 'm' ? 3 : 2 } } });

  /* ---------- 道場對話選單（333 呼叫） ---------- */
  const avail = by => QS.filter(d => d.by === by && Q.avail(Q.by[d.id]));
  DJ.qOpts = function (k) { return avail(k).map(d => ({ label: '委託：' + d.title.replace(/^(道場|師範)・/, ''),
    then: [act(() => G.STORY.later(1, () => G.DLG.start(d.lines.concat([{ choice: [{ label: '接下', then: [act(() => { Q.start(d.id); G.UI.toast('接下任務：' + d.title); try { Q.build(); } catch (x) {} })] }, { label: '晚點再說', then: [] }] }]))))] })); };
  DJ.qMark = k => avail(k).length > 0;

  /* ---------- 升段推薦 ---------- */
  const REQ = [null, { q: ['dj_d1', 'dj_d2'], k: 0 }, { q: ['dj_d3', 'dj_d4'], k: 1, lv: 30 }, { q: ['dj_d5', 'dj_d6'], k: 3, lv: 45 }, { q: ['dj_d7', 'dj_m1'], k: 5, lv: 60 }, { q: ['dj_m2'], k: 7, lv: 75 }, { q: ['dj_m3'], k: 8, ch: 11 }];
  const KG8 = /^(hayashizaki|bokuden|ittosai|togo|sekishusai|kojiro|musashi|nobutsuna)$/;
  const kgN = () => Object.keys(st().kw || {}).filter(id => KG8.test(id)).length;
  DJ.req = function (r) { const R = REQ[r + 1]; if (!R) return [false, '']; const miss = [];
    /* r3.743.0：講給玩家聽的話用堅田的口氣（不出現章節、等級、計數這類系統字眼） */
    const qs = R.q.filter(id => !Q.isDone(id)).map(id => '「' + BY[id].title.replace(/^(道場|師範)・/, '') + '」');
    const lv = G.RPG.d().lv || 1, kn = kgN(), CN = ['', '一', '兩', '三', '四', '五', '六', '七', '八'];
    if (qs.length) miss.push('先把' + qs.join('、') + (qs.length > 1 ? '這幾件事' : '那件事') + '辦妥');
    if (R.k && kn < R.k && !(R.lv && lv >= R.lv)) miss.push('外頭那些成名的劍豪，你還得再去會會' + CN[Math.min(8, R.k - kn)] + '位' + (R.lv ? '——不然就再多磨一陣子刀' : ''));
    if (R.ch) { const done = G.HUB && G.HUB.done ? G.HUB.done(R.ch) : ((G.HUB && G.HUB.cur && G.HUB.cur()) || 1) > R.ch; if (!done) miss.push('眼前這場大亂沒平定之前，師範不會點頭'); }
    return [!miss.length, miss.length ? miss.join('；') + '。' : '']; };

  /* ---------- 同行者（討伐步驟中跟著打） ---------- */
  const RAT = { gensai: 0.975, katada: 1, chizuru: 0.9375, shinpachi: 0.8125, onizuka: 1.1 };
  let bud = null, kid = null;
  const curDef = () => { for (const d of QS) if (Q.active(d.id)) { const s = Q.cur(d.id); if (s && s.map === SC.id) return [d, s]; } return null; };
  function mk(k, x, y, still) { const o = { ally: 1, djB: 1, name: N[k] === '玄齋' ? '嶽山玄齋' : N[k], hk: RAT[k] * (G.HVK || 1), nat: 1, x, y, face: 1, st: 'idle', t0: G.t, alpha: 0, cd: 60, still, k, sid: SC.id };
    Promise.resolve(G.ANIM.load('n_dj_' + k)).then(u => { if (!u || !u.act || !u.act.idle) return; o.u = u; const L = u.act.idle.f.map(f => f[5]).sort((p, q) => p - q); o.vh = u.refH || L[L.length >> 1] || 200;   /* r3.732.0：跟道場內 NPC／切磋同一身高基準 */
      o.clip = still ? (u.act.guard || u.act.idle) : u.act.idle; }, () => 0); G.NPC.push(o); return o; }
  const alive = e => e && !e.ally && e.st !== 'dead' && e.hp > 0 && G.E.includes(e);
  function near(o) { let b = null, bd = 1e9; for (const e of G.E) { if (!alive(e) || e._dj) continue; const d = Math.hypot(e.x - o.x, (e.y - o.y) * 1.4); if (d < bd) { bd = d; b = e; } } return b; }
  function budStep(o) { if (!G.NPC.includes(o)) G.NPC.push(o); o.alpha = Math.min(1, o.alpha + 0.06); const u = o.u; if (!u) return; if (o.still) { o.face = H.x > o.x ? 1 : -1; return; }
    if (o.st === 'atk') { const ms = (G.t - o.t0) * 16.7, dur = G.ANIM.dur(o.clip) || 700;
      if (!o.hit && ms >= dur * 0.45) { o.hit = 1; const e = o.tg; if (alive(e) && Math.hypot(e.x - o.x, (e.y - o.y) * 1.4) < HH() * 2.2) { G.damageOni(e, o.k === 'gensai' ? 1.1 : 0.6, false); if (G.VX && G.VX.impact) G.VX.impact({ x: e.x, y: e.y, z: 0.6 }); } }
      if (ms >= dur) { o.st = 'idle'; o.clip = u.act.idle; o.t0 = G.t; o.cd = 40 + Math.random() * 40; } return; }
    o.cd--; const e = near(o); let tx, ty, reach = false;
    if (e) { const sd = o.x < e.x ? -1 : 1; tx = e.x + sd * HH() * 1.1; ty = e.y + 6; o.face = e.x > o.x ? 1 : -1; reach = Math.hypot(e.x - o.x, (e.y - o.y) * 1.4) < HH() * 1.5; }
    else { tx = H.x - (H.face || 1) * HH() * 1.2; ty = H.y + 14; }
    const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
    if (reach && o.cd <= 0) { o.st = 'atk'; o.hit = 0; o.tg = e; const A = ['atk1', 'atk2', 'atk3'].filter(a => u.act[a]); o.clip = u.act[A[Math.floor(Math.random() * A.length)]]; o.t0 = G.t; return; }
    if (d > (e ? 8 : 40)) { const s = Math.min(d, e ? 3 : 2.8), nx = o.x + dx / d * s, ny = o.y + dy / d * s; if (!SC.walkable || SC.walkable(nx, ny)) { o.x = nx; o.y = ny; } else o.x = nx; if (!e) o.face = dx > 0 ? 1 : -1;
      if (o.clip !== u.act.walk) { o.clip = u.act.walk || u.act.idle; o.t0 = G.t; } }
    else if (o.clip !== u.act.idle) { o.clip = u.act.idle; o.t0 = G.t; } }
  function drop(o) { if (o) G.NPC = G.NPC.filter(n => n !== o); return null; }
  (function hk() { if (!G.STORY || !G.STORY.step) return setTimeout(hk, 80); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0();
    const c = curDef(), d = c && c[0], s = c && c[1], fight = s && (s.t === 'kill' || s.t === 'fn' || s.t === 'goto');
    const want = (fight && d.buddy) || (DJ.bdBuddy && DJ.bdBuddy()) || null, wk = fight && d.kid;   /* 335 稽古掛札的同行討伐也用這裡 */
    if (bud && (!want || bud.k !== want || bud.sid !== SC.id)) bud = drop(bud);
    if (kid && (!wk || kid.sid !== SC.id)) kid = drop(kid);
    if (want && !bud) bud = mk(want, H.x - (H.face || 1) * HH() * 1.2, H.y + 12);
    if (wk && !kid) { const p = SC.def.nodes && SC.def.nodes.center || [H.x + 200, H.y]; kid = mk('shinpachi', p[0], p[1] + 20, 1); }
    if (G.mode !== 'play' || G.DLG.active()) return; if (bud) budStep(bud); if (kid) budStep(kid); }; })();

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
    if (SC.id !== DM || G.mode !== 'play' || G.DLG.active() || !st().on) return r;
    try { const ctx = G.ctx; for (const n of G.NPC) { if (!n.djc || !DJ.qMark(n.djc)) continue; const p = SC.toScreen(n.x, n.y - HH() * SC.depth(n.y) * (RAT[n.djc] || 1) * 1.0), fs = 18 * G.FS(), b = Math.sin(G.t * 0.12) * 3;
      ctx.save(); ctx.font = '900 ' + fs + 'px ' + G.FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(40,24,8,.85)'; ctx.strokeText('！', p.x, p.y + b); ctx.fillStyle = '#f3c84a'; ctx.fillText('！', p.x, p.y + b); ctx.restore(); } } catch (x) {}
    return r; }; })();

  /* ---------- 測試頁 ---------- */
  (function hkT() { const I = G.ID; if (!I || !I.page || !I.page._dj2) return setTimeout(hkT, 500); if (I.page._dj3) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'dojo') return r;
    try { const qs = () => (G.SAVE.data.qs = G.SAVE.data.qs || {}), fin = ids => { for (const id of ids) qs()[id] = { s: Q.by[id].steps.length, k: 0, done: 1, t: Date.now() }; G.SAVE.markDirty(); try { Q.build(); } catch (x) {} };
      u.grid([['道場任務全部完成', () => { fin(QS.map(d => d.id)); G.UI.toast('道場任務 10 條已完成'); }],
        ['道場任務重置', () => { for (const d of QS) delete qs()[d.id]; G.SAVE.markDirty(); try { Q.build(); } catch (x) {} G.UI.toast('道場任務已重置'); }],
        ['解鎖到目前段位', () => { const r = rk(); fin(QS.filter(d => d.r < r).map(d => d.id)); G.UI.toast('目前段位以前的任務已完成'); }]], u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._dj3 = 1; I.page._dj2 = 1; I.page._dj = 1; })();
})();
