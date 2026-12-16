/* ==========================================================================
 * 檔案    : js/350_sz_story.js
 * 版本    : r3.769.0  (2026-12-16)　阿鳶、昭寧換成正式圖（黎鳶漁家衣服版、昭寧公主）
 * 舊版    : r3.767.0  (2026-12-16)　新增：終章・神州大陸 劇情第一批——盤古少女前兆三段、序章五場、第一段琅琊港、第二段天京外圍（台詞照 SZ_PRELUDE／CH1／CH2 台詞稿）
 * 說明    : 一、站位劇情（stage）：同場人物全部生出來、圖載好、走到定點才開始講話（HW.run 的 until；逾時 10 秒直接放到定點）。
 *              人物兩種：新人物用單位圖（u，HW.add）；舊人物用名字（who，借 87 的 Q.stand）。主角走近焦點人物（near）才開始，或進圖就開始（near＝null）。
 *           二、前兆（不進任務）：前兆一 兩岸城（第十章、淪陷前）、前兆二 神社（守住避難所後、奪回前）、前兆三 港口 G06（奪回後）；終章沒開時，港口的阿鳶只說一句。
 *           三、任務（章節 17「終章　神州大陸」）：sz_pre 序章（港口 → 對馬金田城跡 → 出雲晴明 → 出航準備 → 船上 → 琅琊港）、sz1 到天京的路引、sz1_dock 碼頭工頭、
 *              sz2 天京的城門（官道翻車＋山賊兩波、洛千機登場協戰、茶館說書、藥鋪、城門昭寧、裴文正委託、屋頂、夥伴心事）。
 *           四、往返：序章完成後，港口 G06 與琅琊港 SZ01 碼頭都有伊莎貝拉，可以搭船來回。琅琊港往東（官道）要拿到路引才開。
 *           五、代用圖（r3.769.0 已換成正式圖：阿鳶＝黎鳶漁家衣服版 n_sz_liyuan_fisher、昭寧＝n_sz_zhaoning）。原註記：阿鳶＝黎鳶現有圖（漁家衣服版未到）；昭寧公主＝富家夫人圖＋客棧老闆娘半身像（第二段起；藥師的臉第二段也會出現，所以不用藥師）。只改下面 STAND_IN 兩行。
 * 旗標    : sz2_road／sz2_town／sz2_gate／sz2_quest／sz2_roof／sz_heart_2／sz_promise_lib；sz_cart（官道貨車翻倒）；szp1／szp2／szp3（前兆）、sz_open（終章開放）、sz_pre1／sz_pre_ts／sz_pre_seimei／sz_pre_quest／sz_pre_done、sz1_land／sz1_owner／sz1_dock／sz1_coast／sz1_pass、sz_heart_1；szv（去過的神州地圖）
 * 依賴    : 53_quest（Q.add／fn／kill）、87_story2（Q.stand）、157_hubwar（HW.add／npcGo／run until）、349_sz_folk（神州人物編號）、348_sz_maps、52_hub（章節）
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST; if (!Q || !Q.add) return;
  const F = () => G.SAVE.data.flags, SC = G.SC, H = G.H, act = Q.act, HW = () => G.HW, AMB = () => G.AMB;
  const say = (who, text) => ({ who, text }), nar = t => ({ who: '', text: t }), clean = L => L.filter(Boolean);
  const 蒼 = t => say('soma', t), 鳶 = t => say('sz_ayuan', t), 伊 = t => say('伊莎貝拉', t), 與 = t => say('與力', t), 太 = t => say('takichi', t);
  const xueHere = () => !(F().ending === 'storm' && !F().endBreak);
  const 雪 = t => say('xue', t), X = t => () => xueHere() ? say('xue', t) : say('shiro', t);   /* 〔白〕：暴雨結局時同一句由白丸說（播放當下才判斷，放在 L(...) 裡） */
  const PN = { shiro: '白丸', kuzuha: '葛葉', ibaraki: '茨木', hayate: '颯', shion: '汐音', yorimitsu: '源賴光', enno: '役小角', takemikazuchi: '建御雷' };
  const team = () => ((G.PARTY && G.PARTY.list) || []).map(P => P.id).filter(id => PN[id]);
  const P = (id, t) => () => team().includes(id) ? say(PN[id], t) : null;   /* 〔夥〕：這位在隊伍才說 */
  const L = (...a) => () => clean(a.flatMap(x => typeof x === 'function' ? [].concat(x()) : [x]));
  const flag = k => { F()[k] = 1; G.SAVE.markDirty(); };
  const go = (to, at) => act(() => { SC.trans = { t: 0, to, at: at || null }; });
  const DN = id => Q.isDone(id);

  /* ---------- 代用圖（到了一次換） ---------- */
  const STAND_IN = { ayuan: { u: 'n_sz_liyuan_fisher', bust: 'liyuan_fisher' }, zhaoning: { u: 'n_sz_zhaoning', bust: 'zhaoning' } };   /* r3.769.0：正式圖到了（黎鳶漁家衣服版、昭寧公主） */
  const U_AY = STAND_IN.ayuan.u;
  (function reg() { const BN = G.DLG && G.DLG.BN, ID = G.ID; if (!BN || !ID || !ID.CH) return setTimeout(reg, 60);
    ID.CH.sz_ayuan = { id: 'sz_ayuan', n: '阿鳶', bust: STAND_IN.ayuan.bust, names: ['阿鳶'] }; ID.NM['阿鳶'] = 'sz_ayuan';
    ID.CH.sz_zhaoning = { id: 'sz_zhaoning', n: '昭寧公主', bust: STAND_IN.zhaoning.bust, names: ['昭寧公主', '昭寧'] }; ID.NM['昭寧公主'] = ID.NM['昭寧'] = 'sz_zhaoning';
    ID.CH.sz_voice = { id: 'sz_voice', n: '聲音', bust: null, names: [] }; })();

  /* ======================= 一、站位劇情 ======================= */
  const ST = G.SZST = { cur: null };
  const snap = (x, y) => (SC.snap && SC.snap(x, y, 'walk', 160)) || [x, y];
  const okO = o => !!(o && (o.npc || (o.anim ? (o.u && o.clip) : o.u)));
  function spawn(s) { const m = { s, C: {}, sts: [], ns: [], re: [], id: SC.id, t0: G.t, fired: 0, armed: 0 };
    for (const c of s.cast) { const at = c.from || c.at, p = snap(at[0], at[1]);
      const kept = c.u && AMB().list.find(n => n.sz && n.u === c.u && !n._szM && G.NPC.includes(n));   /* 上一段留在場上的同一個人：直接接著用（走到新位置），不會出現兩個 */
      if (kept) { kept._szM = m; m.C[c.k] = kept; const q = snap(c.at[0], c.at[1]); if (Math.hypot(kept.x - q[0], kept.y - q[1]) > 24) HW().npcGo(kept, q[0], q[1], c.sp || 2); else if (c.face) kept.face = c.face; }
      else if (c.u) HW().add(c.u, p[0], p[1], c.name, { hk: c.hk }).then(n => { if (!n) return; if (m.dead || SC.id !== m.id) { AMB().remove(n); return; } n.sz = 1; n._szM = m; n.face = c.face || (H.x < n.x ? -1 : 1);
        if (c.from) { const q = snap(c.at[0], c.at[1]); HW().npcGo(n, q[0], q[1], c.sp || 2); } m.C[c.k] = n; });
      else if (c.who || c.anim) { const spec = c.anim ? { anim: c.anim, hk: c.hk || 1, nat: c.nat || 1, name: c.name || c.who, clip: c.clip } : { who: c.who }; const o = Q.stand(spec, p[0], p[1], m);
        if (o) { m.C[c.k] = o; if (c.ghost) o.szGhost = 1; if (c.face) o.face = c.face; } else m.wantAmb = (m.wantAmb || []).concat([[c.k, c.who]]); } }
    return m; }
  const ready = m => { for (const [k, w] of m.wantAmb || []) if (!m.C[k]) { const n = m.ns.find(o => o.name === w); if (n) m.C[k] = n; }
    return m.s.cast.every(c => okO(m.C[c.k])); };
  const settle = o => { if (o && o.amb && !o.march) { o.st = 'idle'; o.act = 'idle'; o.ms = 0; } };   /* 走到了：換回站姿（對話中路人不會自己換，不然會停在跨步那一格） */
  const arrived = m => { const ok = Object.values(m.C).every(o => okO(o) && !o.march); if (ok) Object.values(m.C).forEach(settle); return ok; };
  function late(m) { for (const c of m.s.cast) { const o = m.C[c.k]; if (!o) continue; const q = snap(c.at[0], c.at[1]); o.x = q[0]; o.y = q[1]; o.march = 0; o.hold = true; o.st = 'idle'; } }
  function clear(m, all) { m.dead = 1; for (const c of m.s.cast) { const o = m.C[c.k]; if (!o) continue; if (!all && (m.s.keep || []).includes(c.k)) { o._szM = null; continue; } if (o.amb) AMB().remove(o); else G.NPC = G.NPC.filter(x => x !== o); }
    for (const n of m.ns) if (n && !Object.values(m.C).includes(n)) AMB().remove(n); }
  function fire(m) { if (m.fired) return; m.fired = 1; G.UI.near = null; const s = m.s;
    const beats = [{ until: () => ready(m) && arrived(m), late: () => late(m), wait: 600 }].concat(s.beats(m.C, m));   /* 剛打完倒下的敵人：05 對話開始時會直接躺平 */
    HW().run(beats, () => { if (s.repeat) { m.fired = 0; m.armed = 0; } else { clear(m); if (ST.cur === m) ST.cur = null; } try { s.done && s.done(m.C); } catch (e) { console.warn('sz done', e); } }); }
  /* 同一張圖同時有兩段（例：主線＋碼頭工頭）：排隊，前一段演完再擺下一段；常駐的人（伊莎貝拉）讓位給任務劇情 */
  ST.q = [];
  ST.stage = (s, done) => { const c = ST.cur; if (c && !c.dead && c.id === SC.id) { if (c.s.free && !s.free) clear(c, true); else { ST.q.push([s, done, SC.id]); return null; } }
    const m = ST.cur = spawn(Object.assign({}, s, { done: C => { s.done && s.done(C); done && done(); if (!s.repeat) G.STORY.later(20, nextQ); } })); return m; };
  function nextQ() { while (ST.q.length) { const [s, done, id] = ST.q.shift(); if (id !== SC.id) continue; if (ST.cur && !ST.cur.dead && ST.cur.id === SC.id) { ST.q.unshift([s, done, id]); return; } ST.stage(s, done); return; } if (!busy()) freeScenes(); }
  const busy = () => G.mode !== 'play' || G.DLG.active() || SC.trans || (HW() && (HW().sc || HW().fight)) || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || (G.MENU && G.MENU.open);
  (function hk() { if (!G.STORY || !G.STORY.step || !G.STORY.onEnter || !G.HW || !G.AMB || !Q.stand) return setTimeout(hk, 80);
    const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { if (ST.cur) { ST.cur.dead = 1; ST.cur = null; } ST.q.length = 0; const r = en0.apply(this, arguments); onEnter(id); return r; };
    const sp0 = G.STORY.step.bind(G.STORY); let tk = 0; G.STORY.step = function () { sp0(); if (++tk % 4) return; const m = ST.cur; if (!m || m.dead || m.id !== SC.id) { if (tk % 60 === 0 && !busy()) freeScenes(); return; }
      for (const o of Object.values(m.C)) if (o && !o.amb && !G.NPC.includes(o)) G.NPC.push(o);   /* 舊人物站位：被別的系統清掉就補回 */
      if (m.fired || busy()) return; if (!ready(m)) return;
      if (!m.s.near) { fire(m); return; }
      const n = m.C[m.s.near]; if (!n) return; const d = Math.hypot(H.x - n.x, (H.y - n.y) * 1.4), R = m.s.r || 150;
      if (d >= R) { m.armed = 1; if (d < R + 90) G.UI.near = { label: m.s.label || n.name || '……', kind: 'talk', run: () => { if (!busy() && ready(m)) fire(m); } }; }
      else if (m.armed || !m.s.walkIn) fire(m); }; })();
  /* 演出用小工具 */
  const npcGo = (n, x, y, sp, gone) => { if (n) { const q = snap(x, y); HW().npcGo(n, q[0], q[1], sp || 2, gone); } };
  const pose = (n, a) => { if (n && n.un && n.un.act && n.un.act[a]) { n.st = 'act'; n.act = a; n.ms = 0; } };
  const faceTo = (n, o) => { if (n && o) n.face = o.x < n.x ? -1 : 1; };
  const bye = (n, dir) => { if (!n) return; const d = SC.def; npcGo(n, dir > 0 ? Math.min(d.w - 30, n.x + 760) : Math.max(30, n.x - 760), n.y, 2.4, true); };
    /* 對馬鏽影：同一張蚩尤圖，壓暗、半透明、偏青銅色 */
  (function gh() { const d0 = G.drawNpc; if (!d0) return setTimeout(gh, 80); G.drawNpc = function (n) { if (!n || !n.szGhost) return d0.apply(this, arguments); const c = G.ctx; c.save();
      c.globalAlpha = 0.55 + 0.1 * Math.sin(G.t * 0.06); try { c.filter = 'sepia(1) hue-rotate(95deg) saturate(.7) brightness(.55)'; } catch (e) {} const r = d0.apply(this, arguments); c.restore(); return r; }; })();

  /* ======================= 二、章節、終章開放、去過的地圖 ======================= */
  const SZIDS = () => (G.SZM && G.SZM.IDS) || [];
  const openNow = () => !!(F().gd_end && F().ol_end && F().vp_end && F().ts_end && F().dr_done);
  (function hn() { const HB = G.HUB; if (!HB || !HB.chName || !HB.maxCh || !G.SZM) return setTimeout(hn, 90);
    const c0 = HB.chName, o0 = HB.open, ids0 = HB.ids, f0 = HB.firstOf, ch0 = HB.chOf, m0 = HB.maxCh;
    HB.chName = c => c === 17 ? '終章　神州大陸' : c0(c); HB.open = c => c === 17 ? !!F().sz_open : o0(c);
    HB.ids = c => c === 17 ? SZIDS().filter(i => (F().szv || {})[i]) : ids0(c); HB.firstOf = c => c === 17 ? 'SZ01' : f0(c);
    HB.chOf = id => /^SZ\d/.test(id) ? 17 : ch0(id); HB.maxCh = () => F().sz_open ? Math.max(17, m0()) : m0(); })();
  function onEnter(id) { const f = F(); if (!f.sz_open && openNow()) { f.sz_open = 1; G.SAVE.markDirty(); }
    if (/^SZ\d/.test(id)) { (f.szv = f.szv || {})[id] = 1; G.SAVE.markDirty(); }
    if (id === 'SZ01' && !f.sz1_pass) SC.lock.east = '要先拿到往天京的路引。';
    if (id === 'SZ03' && !f.sz2_road) SC.lock.east = '貨車還翻在路上，先幫幫那個商人。';
    if (id === 'SZ04' && !f.sz2_gate) SC.lock.gate = '守門官在查路引，排隊的人很多。';
    if (id === 'SZ04' && !f.sz2_quest) SC.lock.east = '先進天京城裡看看。';
    if (id !== 'SZ03' && G.SZSTORY && G.SZSTORY.luoDrop) G.SZSTORY.luoDrop();
    G.STORY.later(50, () => { if (SC.id === id && !busy()) freeScenes(); }); }

  /* ======================= 三、前兆（不進任務）＋常駐 ======================= */
  const FREE = [];
  function freeScenes() { if (ST.cur && !ST.cur.dead && ST.cur.id === SC.id) return; const q = Q.L.find(q => { const s = Q.state(q.id); const st = s && !s.done && q.steps[s.s]; return st && st.map === SC.id && st.t === 'fn'; }); if (q) return;
    for (const s of FREE) { let ok = false; try { ok = s.map === SC.id && s.when(); } catch (e) { ok = false; } if (ok) { ST.stage(Object.assign({ free: 1 }, s)); return; } } }
  /* 前兆一　漁港的翻車（兩岸城，第十章、淪陷前） */
  FREE.push({ id: 'szp1', map: 'hub_city', when: () => !F().szp1 && G.HUB.cur() >= 10 && !Q.state('hw1'), near: 'ay', r: 170, label: '圍觀的人群',
    cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1130, 640], face: -1 }, { k: 'ta', u: 'n_t_human_carrier', name: '挑夫太吉', at: [1030, 650], face: 1 }],
    beats: (C, m) => [{ say: L(nar('（橋口圍了一群人。一輛滿載魚箱的板車翻倒在橋邊，車輪卡進石縫。）'), 太('一、二——起！……不行，動都不動。'), 太('再叫兩個人來！冰都要化了，魚就——'), 蒼('我來幫——'),
        nar('（一個穿著褪色漁家短衣的女孩從人群裡走出來。她把袖子往上一捲，蹲下去，雙手扣住車沿。）'), 鳶('讓開一點。')) },
      { fn: () => { pose(C.ay, 'lift'); }, wait: 70 },
      { say: L(nar('（她站起來。整輛板車連魚箱一起被抬離地面，穩穩放回路上。）'), nar('（圍觀的人全安靜了。）'), 太('……阿鳶，妳、妳又……'), 鳶('輪子卡住了而已。（拍拍手上的灰）太吉叔，下次繞右邊走，左邊的石頭鬆了。'),
        雪('（小聲）蒼真……那輛車，剛剛四個大人都抬不動。'), 蒼('妳一個人抬起來的？'), 鳶('嗯。從小就這樣。……大家都說我是吃魚吃大的。'),
        P('shion', '（看著她，又看看海）……妳身上，有很遠的地方的潮水味道。'), () => team().includes('shion') ? [鳶('（愣了一下）很遠的地方？'), say('汐音', '西邊。比對馬還西邊。')] : null,
        鳶('……（看向海，很久）……最近，我常常夢到有人在叫我。'), 雪('叫妳？'), 鳶('叫我的名字。可是叫的不是「阿鳶」，是另一個名字，我醒來就忘了。'),
        鳶('（笑了一下）大概是太累了。我還有三車貨要搬。謝謝你們停下來看。')) },
      { fn: () => { bye(C.ay, 1); }, wait: 50 },
      { say: L(雪('……蒼真，那個女孩子，不是普通人。'), 蒼('嗯。可是她自己好像也不知道。')) },
      { fn: () => { bye(C.ta, 1); }, wait: 20 }],
    done: () => flag('szp1') });
  /* 前兆二　避難所的水桶（神社，守住避難所之後、奪回之前） */
  FREE.push({ id: 'szp2', map: 'hub_shrine', when: () => !F().szp2 && DN('hw2') && !DN('hw8'), near: 'ay', r: 170, label: '提水的女孩',
    cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1010, 620], face: -1 }, { k: 'um', u: 'n_umeno', name: '梅乃婆婆', at: [880, 640], face: 1 }],
    beats: C => [{ say: L(nar('（天快亮了。避難的人擠在帳篷裡，只有井邊還有人在動。）'), nar('（阿鳶一手一桶水，一趟一趟從井邊提到傷兵的帳篷。）'), say('umeno', '那孩子從昨晚到現在，沒坐下來過。'),
        say('umeno', '漁港的人逃得最晚。她背了兩個走不動的老人，從城裡一路走上來。'), () => F().szp1 ? 雪('……是她。漁港的阿鳶。') : null,
        nar('（阿鳶把水桶放下，抬頭。看到蒼真和小雪，點點頭。）'), () => F().szp1 ? 鳶('你們也平安。……太吉叔也逃出來了，在那邊睡著。') : 鳶('你們是神社的人吧。謝謝你們守住鳥居。'),
        蒼('妳也該休息了。'), 鳶('再一趟。（但她沒有動，看著鳥居外）……蒼真，這裡看得到海嗎？'), 雪('從鳥居那邊，天晴的時候看得到一點點。')) },
      { fn: () => { npcGo(C.ay, 820, 590, 1.6); }, wait: 10 }, { until: () => C.ay && !C.ay.march && (settle(C.ay), true), late: () => { C.ay.x = 820; C.ay.y = 590; C.ay.march = 0; settle(C.ay); }, wait: 300 },
      { say: L(nar('（阿鳶走到鳥居下，看著西邊。天邊只有黑雲。）'), 鳶('城被黑水吞掉的時候，我一直聽到那個聲音。'), 鳶('不是死人的聲音。是更遠、更老的……像是有人站在海的那一邊，一直在叫。'),
        P('ibaraki', '（靠在柱子上）怕的話，就別聽。'), 鳶('不怕。（想了一下）……奇怪，一點都不怕。好像那個聲音，本來就是我的。'),
        nar('（她靠著鳥居坐下，輕輕哼起一段沒有詞的調子。很慢，像是哄孩子睡覺。）'), 雪('……這首歌，好好聽。是漁港的歌嗎？'), 鳶('（停下來，愣了一下）……不知道。從小就會哼，可是沒人教過我。'),
        say('umeno', '（拿著一塊飯糰走過來）孩子，先吃。神明不會因為妳餓著肚子就比較靈。'), 鳶('（接過飯糰，笑了）……婆婆說得對。'), 雪('（看著她的背影）她說的聲音……我聽不到。可是神社的鈴，剛剛自己響了一下。')) }],
    keep: ['um'], done: () => flag('szp2') });
  /* 前兆三　堤上的人（港口，奪回之後）——伊莎貝拉從碼頭那頭走過來，到了才講話 */
  FREE.push({ id: 'szp3', map: 'G06', when: () => !F().szp3 && DN('hw8'), near: 'ay', r: 170, label: '堤上的女孩',
    cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1230, 620], face: 1 }],
    beats: (C, m) => [{ say: L(nar('（港口的黃昏。堤防盡頭坐著一個女孩，腳懸在海上，旁邊放著一個小布包。）'), 蒼('……阿鳶？'),
        () => (F().szp1 || F().szp2) ? 鳶('啊，蒼真。') : 鳶('……你是兩岸城那個神社的劍士吧？大家都在說你。'), 鳶('城收回來了。太吉叔說，漁港下個月就能重新開市。'),
        X('那妳怎麼在這裡？這裡離兩岸城很遠。'), 鳶('（看著海）來看船。……這裡的船，可以去很遠的地方。'),
        鳶('我是被海送到兩岸城的。十年前，大潮的晚上，一艘小舟漂進漁港，我睡在裡面。手裡只握著這個。'), nar('（她從布包拿出一個很小的石斧墜子，邊緣磨得很亮。）'),
        鳶('舟上刻的花紋，兩岸城沒有人認得。'), 蒼('妳想去找刻那個花紋的地方？'), 鳶('……海的那邊，有人在等我。'), 鳶('我說不出為什麼知道。可是那個聲音，最近越來越近了。'),
        nar('（碼頭那頭傳來腳步聲。）')) },
      { fn: () => { HW().add('n_ep_isabella', 1560, 600, '伊莎貝拉', {}).then(n => { if (!n) return; n.sz = 1; m.C.is = n; m.ns.push(n); npcGo(n, 1300, 615, 1.8); }); }, wait: 10 },
      { until: () => m.C.is && !m.C.is.march && (settle(m.C.is), true), late: () => { const n = m.C.is; if (n) { n.x = 1300; n.y = 615; n.march = 0; settle(n); } }, wait: 420 },
      { fn: () => faceTo(m.C.is, C.ay), say: L(伊('又是妳。第三天了，小姑娘。每天坐在我的船旁邊看海，再看下去要收錢了。'), 鳶('……對不起。'), 伊('（看到蒼真）喔，是你。你的朋友？'), 蒼('算是。'),
        伊('（看了看阿鳶手裡的墜子，停了一下）……這個花紋，我看過。'), 鳶('（站起來）在哪裡？'), 伊('西邊。很西邊。過了對馬，再走好幾天的海，有一塊很大的陸地。港口的石頭上就刻著這種紋。'),
        伊('我年輕的時候去過一次。……那邊的人叫那塊陸地「神州」。'), 鳶('神州……'), 伊('別那個表情。我的船不載偷渡的。（轉身要走，又回頭）……不過，要是有人付得起船錢，又有官府的通行文書，那就是正經生意。')) },
      { fn: () => bye(m.C.is, 1), wait: 50 },
      { say: L(nar('（她走了。阿鳶握著墜子，看著海。）'), X('蒼真……'), 蒼('我知道。'), 鳶('（小聲）……我一個人去不了。')) }],
    done: () => flag('szp3') });
  /* 終章還沒開：港口的阿鳶每次只說一句 */
  FREE.push({ id: 'szp3w', map: 'G06', when: () => F().szp3 && !F().sz_open, near: 'ay', r: 120, label: '阿鳶', repeat: 1, walkIn: 1,
    cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1230, 620], face: 1 }], beats: () => [{ say: [鳶('船長說的那塊陸地……我每天都在想。')] }] });

  /* ======================= 四、序章（任務 sz_pre） ======================= */
  const fn = (map, text, spec) => ({ t: 'fn', map, text, run: (q, done) => ST.stage(spec, done) });
  Q.add({ id: 'sz_pre', ch: 17, main: true, title: '海的那邊', desc: '阿鳶要出海，去找刻著同樣花紋的地方。', reward: { exp: 1200, gold: 800 }, need: () => !!(F().sz_open && F().szp3),
    steps: [
      /* 第一場　出海的理由 */
      fn('G06', '港口：碼頭邊圍了一群人', { near: 'ay', r: 190, label: '碼頭邊的人群',
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1150, 640], face: 1 }, { k: 'is', u: 'n_ep_isabella', name: '伊莎貝拉', at: [1300, 630], face: -1 }, { k: 'yo', u: 'n_gd_magistrate', name: '與力', at: [1000, 650], face: 1 }],
        beats: C => [{ say: L(nar('（港口的早上。阿鳶不在堤上。碼頭邊圍了一群人。）'), 與('……又是那個姑娘。說要上外國船，連通行文書都沒有，跟船長吵了一早上。'), 伊('我沒有吵。我只是拒絕。拒絕了七次。'),
            鳶('（抱著布包）我可以搬貨、可以划槳、可以不吃飯——'), 伊('不吃飯的水手最麻煩，昏倒了還要別人扛。'), 鳶('（看到蒼真）……蒼真。'),
            鳶('昨晚，那個聲音說話了。不是叫我的名字。它說「快一點」。'), 鳶('然後我夢到一片很大的霧。霧裡有一個戴青銅面具的人在笑，笑完就散成鏽。'), X('青銅……的鏽？'), 蒼('……對馬。'),
            X('大陸的戰神。他被打倒的時候，也是化成青銅色的鏽。'), () => { const id = team()[0]; return id && F().ts_chiyou ? say(PN[id], '那傢伙最後在笑。……原來不是因為輸得甘心。') : null; },
            與('（臉色變了）對馬的事，我記得。……你們的意思是，那東西跟這個姑娘有關？'), 蒼('不知道。所以要去看看。'), 伊('（嘆氣）去對馬，我載。那是我熟的海。'),
            伊('可是對馬再往西，就是另一回事了。我要官府的文書、夠吃三個月的糧，還有——（看著阿鳶）一個不會在船上昏倒的小姑娘。'), 鳶('我不會。'), 伊('最好不會。'),
            與('文書的事，我去寫。……蒼真，港口最近也不太平，外海有怪物在攔船。你們先幫我把這邊清乾淨，糧食的事我也好開口。'),
            鳶('（對蒼真深深一鞠躬）……謝謝你。我一個人，真的去不了。'), 蒼('不是只有妳一個人。')) }],
        done: () => flag('sz_pre1') }),
      /* 第二場　去對馬（跟伊莎貝拉說） */
      fn('G06', '港口：請伊莎貝拉開船去對馬', { near: 'is', r: 130, label: '伊莎貝拉', walkIn: 0,
        cast: [{ k: 'is', u: 'n_ep_isabella', name: '伊莎貝拉', at: [1300, 630], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [1180, 650], face: 1 }],
        beats: () => [{ say: [伊('對馬？好。上船吧，一天就到。'), go('T01', [780, 570])] }] }),
      /* 船上 → 對馬・小茂田濱 */
      fn('T01', '對馬：往金田城跡', { cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 560], face: -1 }], near: null,
        beats: () => [{ say: L(nar('（伊莎貝拉的船。灰色的海，遠處是對馬的山。）'), 伊('小姑娘，臉色不錯嘛。我還以為妳第一天就會吐。'), 鳶('我在漁港長大的。'), 伊('漁港的船跟我的船不一樣。……算了，是我小看妳。'),
            鳶('（靠著船舷，看著對馬的方向）……那個聲音，變大了。'), X('從島上來的？'), 鳶('不是。從島的「後面」。島只是……擋在中間。'), 伊('我在船上等你們。往城跡那邊走吧。')) }] }),
      /* 第二場　霧裡的鏽（金田城跡） */
      fn('T03', '金田城跡：石壘下顏色比較深的地面', { near: 'ay', r: 160, label: '阿鳶',
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [860, 620], face: 1 }],
        beats: (C, m) => [{ say: L(nar('（霧已經散了很久。石壘綿延到海邊，草長得很高。）'), () => F().ts_chiyou && team()[0] ? say(PN[team()[0]], '上次來，這裡什麼都看不見。') : null,
            nar('（阿鳶停下腳步。她看著石壘下一塊顏色比較深的地面。）'), 鳶('……這裡。'), 蒼('那是蚩尤倒下的地方。'), nar('（地上的青銅色鏽，一粒一粒浮了起來。四周慢慢起霧。）'), X('霧……又來了？')) },
          { fn: () => { const gx = C.ay.x + 125, gy = C.ay.y - 14, o = Q.stand({ anim: 'b_ts_chiyou', hk: 1.15, nat: 1, name: '影子' }, gx, gy, m); if (o) { o.szGhost = 1; m.C.gh = o; } G.CAMFOCUS = { x: gx - 50, y: gy - 48, until: G.t + 900 }; SC.shake = 4; }, wait: 20 },
          { until: () => okO(m.C.gh), wait: 300 },
          { say: L(nar('（鏽在霧裡聚成一道很高的影子。牛角、四隻手臂，沒有臉，只有一對暗紅的光。）'), nar('（影子不動。它低頭，看著阿鳶。）'), say('sz_voice|影子', '……'), say('sz_voice|影子', '盤古的……')) },
          { fn: () => { const o = m.C.gh; if (o) { G.NPC = G.NPC.filter(x => x !== o); delete m.C.gh; } try { G.YSK.ELFX.go(H, 'dark_wave', C.ay.x + 125, C.ay.y - 14, { g: 1 }, 50); } catch (e) {} G.CAMFOCUS = null; }, wait: 50 },
          { say: L(nar('（話沒說完，影子就散了。鏽落回地上，霧也跟著退去。）'), nar('（很安靜。）'), 鳶('（握著墜子的手在發抖）……它在看的，是這個。'), X('牠說了「盤古」。'), 蒼('盤古是誰？'),
            X('……我只在神社的舊書裡看過。大陸的傳說，最早最早的神，用一把斧頭把天和地分開。'), 鳶('（看著手裡的小石斧）……斧頭。'),
            P('enno', '牠剛才沒有要打。牠只是想確定一件事。'), P('yorimitsu', '戰神低頭看人，我第一次見到。'), P('ibaraki', '那傢伙不是被打散了嗎？散了還能出來看人，代表本體根本不在這裡。'), P('kuzuha', '這鏽只是一縷殘念……真正的東西，在海的那一邊。'),
            蒼('（撿起一小塊鏽）帶回去，給晴明看。'), 鳶('……晴明？'), X('出雲的陰陽師。全日本最懂這種東西的人。')) },
          { fn: () => G.UI.toast('取得　青銅的鏽'), wait: 10 }],
        done: () => flag('sz_pre_ts') }),
      /* 第三場　開天的形狀（出雲大社最深處） */
      fn('D_IZUMO_04', '出雲大社最深處：把鏽給晴明看', { near: 'se', r: 170, label: '安倍晴明',
        cast: [{ k: 'se', who: '安倍晴明', at: [756, 560] }, { k: 'ay', u: U_AY, name: '阿鳶', at: [600, 600], face: 1 }],
        beats: () => [{ say: L(nar('（陣中央，晴明面前擺著一盆水。他沒有回頭。）'), say('seimei', '西邊的海，這個月起了三次霧。……你們從對馬來。'), 蒼('你知道？'), say('seimei', '水告訴我的。（轉身，看見阿鳶，停了一下）……這位是？'),
            鳶('兩岸城漁港的阿鳶。'), say('seimei', '漁港的人，身上不會有這麼老的氣味。……把妳手上的東西給我看看。'), nar('（阿鳶遞出石斧墜子。晴明沒有接，只是把它放進水盆。）'),
            nar('（水面一下子變得很深，深到看不見底。盆底浮出一道裂開的光。）'), say('seimei', '……'), X('晴明大人？'), say('seimei', '這不是這片土地的東西。'),
            say('seimei', '形狀是斧，可是不是砍樹的斧，也不是打仗的斧。這是開天的斧——把天和地分開的那一把，留下來的「形」。'), 蒼('（拿出青銅的鏽）對馬那個影子，看著這個墜子說了「盤古」。'),
            say('seimei', '（把鏽也放進水裡。水面發出很輕的聲響，像遠處有人在敲青銅）'), say('seimei', '這鏽是一縷殘念。本來的主人，還在別的地方好好活著。'),
            say('seimei', '殘念會醒，是因為本體醒了。本體會醒，是因為有人在大陸那邊，動了很老的封印。'), 鳶('……有人在叫我，就是因為這樣？'),
            say('seimei', '叫妳的，不一定是同一個人。（看著她）妳聽到的聲音，是溫柔的，還是急的？'), 鳶('……以前是溫柔的。最近，很急。'),
            say('seimei', '那就是了。溫柔的那個，在等妳；急的那個，在提醒妳——有別人也在找妳。'), P('shiro', '找她做什麼？'),
            say('seimei', '開天的斧要有人拿得動。……能扛起一整車魚箱的力氣，不是吃魚吃出來的。'), nar('（阿鳶低頭看著自己的手。）'), say('seimei', '我能看到的就到這裡。再往下，水也照不到。'),
            say('seimei', '去吧。趁封印還沒被別人打開，先到。'), say('seimei', '（把墜子還給阿鳶）收好。這東西認得主人，別讓它離開妳的手。'), X('晴明大人不一起去嗎？'),
            say('seimei', '我得守著這盆水。大陸那邊再有什麼動靜，我會讓式神去追你們。'), P('enno', '你只是懶得坐船吧。'), () => team().includes('enno') ? say('seimei', '……小角，妳說話還是這麼直。') : null) }],
        done: () => flag('sz_pre_seimei') }),
      /* 第四場　出航準備：接委託 */
      fn('G06', '港口：回報與力', { near: 'yo', r: 170, label: '與力',
        cast: [{ k: 'yo', u: 'n_gd_magistrate', name: '與力', at: [1000, 650], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [1120, 650], face: -1 }],
        beats: () => [{ say: L(與('晴明大人那邊，問到了？'), 蒼('要去大陸。越快越好。'), 與('（嘆氣）我就知道。……文書我已經在寫了，可是上面要我交代兩件事。'),
            與('第一，外海這幾天有東西在攔船，三艘漁船回不來。不清乾淨，上面不會放任何船出去。'), 與('第二，伊莎貝拉要三個月的糧。港口的米倉剛被淹過一次，我湊不出來。'),
            鳶('糧食我去搬。漁港的人我都認識，我去問。'), 與('……妳一個人？'), 鳶('搬東西的話，一個人就夠了。')) }] }),
      { t: 'kill', map: 'G07', at: [980, 660], text: '海岸：清除攔船的怪物', n: 8, foes: ['gd_sea_wyrmling', 'gd_draugr'], elite: '攔船的海妖', eliteT: 'gd_sea_wyrmling', eliteR: 1.35, eliteSub: '三艘漁船就是被牠攔下的' },
      /* 清完外海 → 收完糧（太吉推著米車走進港口，走到了才講話） */
      fn('G06', '港口：回報與力', { near: 'yo', r: 170, label: '與力',
        cast: [{ k: 'yo', u: 'n_gd_magistrate', name: '與力', at: [1000, 650], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [1120, 650], face: -1 }],
        beats: (C, m) => [{ say: L(與('三艘船都回來了。……船上的人說，最後是一個神社的劍士把怪物打下海的。'), 與('謝了。文書明天就能蓋印。')) },
          { fn: () => { HW().add('n_t_human_carrier', 140, 660, '挑夫太吉', {}).then(n => { if (!n) return; n.sz = 1; m.C.ta = n; m.ns.push(n); npcGo(n, 1060, 670, 2.2); }); }, wait: 10 },
          { until: () => m.C.ta && !m.C.ta.march && (settle(m.C.ta), true), late: () => { const n = m.C.ta; if (n) { n.x = 1060; n.y = 670; n.march = 0; settle(n); } }, wait: 600 },
          { fn: () => { faceTo(m.C.ta, C.ay); faceTo(C.ay, m.C.ta); }, say: L(太('（推著一車米袋走進港口，滿頭大汗）阿鳶！漁港的大家湊的！夠不夠？'), 鳶('太吉叔……你怎麼親自來了？'),
            太('妳要去那麼遠的地方，總不能讓妳一個人推車吧。（把一個小包塞給她）這是大家給妳的，曬乾的魚。路上吃。'), 鳶('……（抱著小包，說不出話）'), 太('去找妳家的人吧。找到了……要回來說一聲啊。'), 鳶('嗯。……一定。')) },
          { fn: () => bye(m.C.ta, -1), wait: 30 }],
        done: () => flag('sz_pre_quest') }),
      /* 第五場　往西的海（碼頭 → 船上 → 琅琊港） */
      fn('G06', '港口：跟伊莎貝拉說要出航', { near: 'is', r: 170, label: '伊莎貝拉',
        cast: [{ k: 'is', u: 'n_ep_isabella', name: '伊莎貝拉', at: [1300, 630], face: -1 }, { k: 'yo', u: 'n_gd_magistrate', name: '與力', at: [1060, 650], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [1180, 650], face: 1 }],
        beats: () => [{ say: L(與('（遞出一份蓋了朱印的文書）通行文書。到了那邊，給港口的官員看。……那邊的字跟我們的有點像，應該看得懂。'), 伊('糧食、文書、還有一個沒昏倒的小姑娘。……好，三樣都齊了。'),
            伊('上船。西邊的海風不等人。'), P('shiro', '神社那邊，我跟時雨說好了。有事她會想辦法傳話。'), P('kuzuha', '狐火在海上不太亮……不過，夜裡還是能幫你們照路。'), P('ibaraki', '大陸的鬼，不知道打起來怎麼樣。'),
            P('hayate', '風是往西吹的。好兆頭。'), P('shion', '這片海我熟。再過去……我也是第一次。'), P('yorimitsu', '遠征之前，刀要先磨。……已經磨好了。'), P('enno', '前鬼說要帶便當。後鬼說他上次把便當吃了。……我兩個都帶。'),
            P('takemikazuchi', '雷雲也跟著往西走了。看來那邊的天，也不太平靜。'), go('G08', [766, 560])) }] }),
      fn('G08', '船上：西邊的海', { near: null,
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 540], face: 1 }, { k: 'is', u: 'n_ep_isabella', name: '伊莎貝拉', at: [620, 560], face: 1 }],
        beats: () => [{ say: L(nar('（夜裡的海。船帆鼓滿了風。甲板上只剩阿鳶和伊莎貝拉。）'), nar('（阿鳶坐在船頭，輕輕哼著那首沒有詞的歌。）'), 伊('（站在舵旁，聽了一會兒）……那首歌。'), 鳶('（停下來）吵到妳了？'),
            伊('沒有。（停了很久）……我年輕的時候，在那邊的港口，聽過一個女人唱很像的調子。'), 鳶('（站起來）是什麼樣的人？'), 伊('太久了，記不得臉。只記得她唱完，把一艘很小的船推出海。……然後一直站在岸邊，看到天亮。'),
            鳶('……'), 伊('別想太多。那邊的港口，唱歌的女人很多。（轉回舵盤）去睡吧。明天開始，風會變大。'), nar('（阿鳶沒有回去睡。她握著墜子，看著西邊的黑暗。）'),
            nar('（第七天的早上。海面變成黃綠色，遠方出現一道長長的海岸線，岸上有石頭砌的高塔。）'), 伊('到了。那就是琅琊港。'), go('SZ01', [1300, 470])) }] }),
      fn('SZ01', '琅琊港', { near: null,
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1180, 480], face: -1 }, { k: 'is', u: 'n_ep_isabella', name: '伊莎貝拉', at: [1420, 440], face: -1 }],
        beats: () => [{ say: L(伊('你們看港口石頭上的花紋。'), nar('（碼頭的石階邊，刻著一圈一圈的紋樣。阿鳶低頭，看看墜子，再看看石頭。）'), 鳶('……一樣。'), X('蒼真，這裡就是……'), 蒼('神州。'),
            鳶('（深吸一口氣）……那個聲音，不在後面了。它就在這裡。在前面。')) }],
        keep: ['ay', 'is'], done: () => flag('sz_pre_done') })] });

  /* ======================= 五、第一段　琅琊港（任務 sz1、sz1_dock） ======================= */
  const 官 = t => say('sz_port_official', t), 老 = t => say('sz_ship_owner', t), 工 = t => say('sz_dock_foreman', t), 車 = t => say('sz_folk_driver', t), 船工 = t => say('船工', t);
  const ISA1 = { k: 'is', u: 'n_ep_isabella', name: '伊莎貝拉', at: [1420, 440], face: -1 };
  Q.add({ id: 'sz1', ch: 17, main: true, after: 'sz_pre', title: '到天京的路引', desc: '要往天京，得有本地人擔保才能辦路引。', reward: { exp: 1500, gold: 1000 },
    steps: [
      fn('SZ01', '琅琊港：港口官員要看文書', { near: 'of', r: 180, label: '港口官員',
        cast: [{ k: 'of', u: 'n_sz_port_official', name: '港口官員', at: [1060, 470], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [1180, 480], face: -1 }, ISA1],
        beats: C => [{ say: L(nar('（碼頭很熱鬧。挑夫來來去去，空氣裡都是魚和鹽的味道。說話的口音聽得懂一半。）'), 伊('我在這裡等。要回去的話，來碼頭找我。'),
            伊('（看了阿鳶一眼）……別跑太遠，小姑娘。這裡的人，不像兩岸城的人那麼好說話。'), 官('（抱著竹簡走過來）下船的，都過來。文書。'), nar('（蒼真遞出與力的文書。官員瞇著眼看了很久。）'),
            官('……字是看得懂一半。東邊來的？'), 蒼('從海的那邊來。'), 官('嗯。在琅琊，這張紙可以用。出了琅琊，就是廢紙。'), X('那要怎麼樣才能往裡面走？'),
            官('往天京？要路引。路引要本地人擔保——有店、有船、在官府有名字的人。'), 官('（壓低聲音）最近沒人敢擔保外地人。山裡在鬧，海上也在鬧。誰知道你們是不是……'),
            鳶('（指著碼頭石階邊的花紋）大人，那個花紋——是什麼？'), 官('那個？（看了一眼）老東西了。聽說是很久以前，從西邊山裡來的人刻的。誰刻的、什麼意思，沒人知道。'),
            官('怎麼，妳認得？'), 鳶('（握緊墜子）……不認得。只是覺得，很熟悉。'), 官('（擺擺手）要擔保，去問船行。船行的老闆這幾天正在發愁，說不定肯跟你們做生意。')) }],
        done: () => flag('sz1_land') }),
      fn('SZ01', '琅琊港：找船行老闆擔保', { near: 'ow', r: 170, label: '船行老闆',
        cast: [{ k: 'ow', u: 'n_sz_ship_owner', name: '船行老闆', at: [560, 470], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [700, 500], face: -1 }],
        beats: () => [{ say: L(老('（撥著算盤，頭也不抬）不租船、不收貨、不借錢。'), 蒼('我們要一個擔保。'), 老('（算盤停了）……擔保？我連自己的船都保不住，還保你們？'),
            老('港外那片海岸，這半個月有東西在攔船。像大鵰，頭上有角，叫起來像嬰兒在哭。'), 老('船工聽到哭聲，以為有孩子落水，一靠過去——（搖頭）三艘貨船，一個人都沒回來。'),
            X('叫聲像嬰兒、頭上有角的鳥……'), P('kuzuha', '是蠱雕。很老的書上有寫，牠會吃人。'), 老('管牠叫什麼。官府派過兵，兵也被叼走兩個。'), 老('（打量蒼真的刀）……你們看起來不像商人。'), 蒼('不是。'),
            老('好。港外那些東西清乾淨，我的船能出海，我就替你們擔保。做生意，一手交一手。'), 鳶('如果……有人還活著呢？'), 老('（沉默了一下）……那就把他們帶回來。帶回來的，我另外算錢給你們。')) }],
        done: () => flag('sz1_owner') }),
      fn('SZ02', '港外海岸：別往哭聲那邊靠', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [260, 640], face: 1 }],
        beats: () => [{ say: L(nar('（灰綠色的海。礁石上散著破掉的船板。遠處傳來細細的哭聲。）'), X('……真的像小孩子在哭。'), 蒼('別往聲音那邊靠。牠們就是要人靠過去。'), 鳶('（握緊拳頭）……那三艘船的人，就是這樣被騙的。')) }],
        keep: ['ay'] }),
      { t: 'kill', map: 'SZ02', at: [900, 640], text: '港外海岸：擊退蠱雕', n: 7, foes: ['sz_gudiao'] },
      fn('SZ02', '港外海岸：礁石頂上的大蠱雕', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [700, 640], face: 1 }], keep: ['ay'],
        beats: () => [{ say: L(P('hayate', '牠們在礁石後面繞。風一停，就會撲下來。'), P('shion', '海裡也有……不對，那不是魚。是牠們丟下去的東西。'),
          nar('（一隻比其他都大的蠱雕落在礁石頂上。角是黑的，羽毛上沾著船的漆。）'), nar('（牠張開嘴。哭聲變成很多個孩子一起哭。）'), X('蒼真，摀住耳朵——！')) }] }),
      { t: 'kill', map: 'SZ02', at: [1000, 620], text: '港外海岸：打倒大蠱雕', n: 5, foes: ['sz_gudiao'], elite: '大蠱雕', eliteT: 'sz_gudiao', eliteR: 1.45, eliteSub: '哭聲變成很多個孩子一起哭' },
      fn('SZ02', '港外海岸：礁石後面的岩洞', { near: 'ay', r: 190, label: '阿鳶',
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1240, 560], face: 1 }, { k: 'w1', u: 'n_sz_folk_dockman', name: '船工', at: [1420, 540], face: -1 }, { k: 'w2', u: 'n_sz_folk_dockman', name: '船工', at: [1470, 575], face: -1 }, { k: 'w3', u: 'n_sz_folk_dockman', name: '船工', at: [1390, 600], face: -1 }],
        beats: C => [{ say: L(nar('（哭聲停了。海風吹過礁石。）'), 鳶('……那邊。礁石後面。'), nar('（礁石之間的岩洞裡，三個船工被藤蔓綁著，還活著。）'), 船工('……有人？有人來了？'), 蒼('船行的老闆叫我們來的。走得動嗎？'), 船工('（哭了出來）走得動……爬也要爬回去……')) },
          { fn: () => { for (const k of ['w1', 'w2', 'w3']) bye(C[k], -1); }, wait: 40 }] }),
      fn('SZ02', '港外海岸：岸邊面向大海的石頭', { near: 'ay', r: 160, label: '望海石',
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [612, 502], face: -1 }],
        beats: () => [{ say: L(nar('（回程的岸邊，一塊半人高的石頭面向大海。石面上刻著一圈一圈的花紋——跟墜子一樣。）'), X('這裡也有……'), nar('（阿鳶伸手碰了石頭。）'), nar('（風一下子停了。海浪的聲音退得很遠。）'),
            say('sz_voice|聲音', '（很輕，像隔著很厚的水）……鳶……'), nar('（風又吹回來了。）'), 鳶('（收回手，臉色發白）……我聽到了。'), 蒼('說什麼？'),
            鳶('我的名字。……不是「阿鳶」。只有一個字，「鳶」。可是叫的人，在哭。'), P('kuzuha', '這塊石頭，是用來等人的。面向大海立著，等船回來。'), P('enno', '刻這個的人，大概也在等誰吧。'),
            鳶('（看著海）……等的是我嗎？'), 蒼('去了就知道。')) }],
        done: () => flag('sz1_coast') }),
      fn('SZ01', '琅琊港：回船行', { near: 'ow', r: 190, label: '船行老闆',
        cast: [{ k: 'ow', u: 'n_sz_ship_owner', name: '船行老闆', at: [600, 470], face: 1 }, { k: 'of', u: 'n_sz_port_official', name: '港口官員', at: [820, 470], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [720, 510], face: -1 },
          { k: 'w1', u: 'n_sz_folk_dockman', name: '船工', at: [470, 500], face: 1 }, { k: 'dr', u: 'n_sz_folk_driver', name: '驛站車夫', at: [980, 500], face: -1 }],
        beats: () => [{ say: L(nar('（三個船工走進船行的門。老闆的算盤掉在地上。）'), 船工('老闆……我們回來了。'), 老('（撿起算盤，咳了一聲）回來就好。去喝碗熱湯。……工錢照算。'), 老('（轉向蒼真）我說話算話。走，去官府。'),
            官('（看著擔保書）船行的老闆替外地人擔保？難得。'), 老('他們把我的船工從蠱雕嘴裡搶回來了。這種人，我保。'), 官('（拿出官印，蓋下去）路引。往天京，沿官道走。'), 官('……不過，官道上不太平。路引管得了守門的兵，管不了山賊。'),
            鳶('謝謝大人。'), 官('（看了她一眼）姑娘，石頭上的花紋，天京的書庫裡說不定有記載。到了天京，可以去問問。'),
            車('要去天京外圍的鎮上？我的車可以載。不過，第一趟我得跟著你們走一次路——山賊多，沒人護著，我不敢自己跑。'), P('ibaraki', '山賊？正好，手癢了。')) },
          { fn: () => { flag('sz1_pass'); delete SC.lock.east; G.UI.toast('取得　天京路引'); }, wait: 30 },
          /* 第六場　夥伴心事「第一次出國」（同一晚） */
          { say: L(nar('（夜裡的碼頭。燈籠一盞一盞亮著，海上有漁火。）'),
            () => xueHere() ? [雪('蒼真，你看，這裡的燈籠是方的。'), 蒼('嗯。'), 雪('說話的聲音不一樣，吃的東西不一樣，連月亮看起來都比較大。……我第一次離開日本。'), 雪('以前在神社，覺得世界就是後山到兩岸城那麼大。'),
              雪('（看著海）可是阿鳶，她十年前就是從這片海漂過去的。一個人，那麼小。'), 雪('……蒼真，我們一定要幫她找到。'), 蒼('嗯。'), 雪('（笑了一下）還有，你剛才吃那個包子的時候，臉被燙到了吧。我看到了。')]
              : [say('shiro', '（蹲在碼頭邊）……如果她在的話，一定會說「燈籠是方的」。'), say('shiro', '然後笑你吃包子燙到臉。……我替她說了。')],
            P('shiro', '海的味道不一樣。這裡的海比較鹹，也比較老。'), P('kuzuha', '狐族的老人說過，狐狸的祖先是從這片大陸過海去的。……我好像回到了一個從沒來過的家。'),
            P('ibaraki', '這裡的酒太淡了。……不過那個碼頭工頭，我喜歡。'), P('hayate', '這裡的風很大，帶著沙子。從很遠的地方吹過來的。'), P('shion', '海的另一邊，有我們的神社。這樣想，就不覺得遠了。'),
            P('yorimitsu', '刀在異國也是刀。……只是，我們在這裡斬的，是別人的鬼。要小心不要斬錯。'), P('enno', '前鬼想留在這裡開包子店。後鬼說他會把包子全吃掉。……今天也很吵。'),
            P('takemikazuchi', '雷在這裡的天上，聲音比較沉。這片土地的神，比我們老很多。')) }],
        done: () => flag('sz_heart_1') })] });
  /* 第三場　碼頭工頭（拿到入港許可後，任何時候） */
  Q.add({ id: 'sz1_dock', ch: 17, title: '斷掉的木架', desc: '碼頭的吊貨木架斷了，貨卡在船板上。', reward: { exp: 400, gold: 300 }, need: () => !!F().sz1_land,
    steps: [fn('SZ01', '琅琊港：碼頭工頭在發脾氣', { near: 'fo', r: 170, label: '碼頭工頭',
      cast: [{ k: 'fo', u: 'n_sz_dock_foreman', name: '碼頭工頭', at: [1240, 520], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [1100, 540], face: 1 }, { k: 'd1', u: 'n_sz_folk_dockman', name: '碼頭挑夫', at: [1330, 470], face: -1 }, { k: 'd2', u: 'n_sz_folk_dockman', name: '碼頭挑夫', at: [1380, 500], face: -1 }],
      beats: C => [{ say: L(工('（叉著腰）抬啊！一、二——！……抬不動就別抬！木架斷了，今天的貨誰都別想下船！'), nar('（吊貨的木架倒在地上，幾箱貨卡在船板上。四個挑夫怎麼搬都搬不下來。）'), 鳶('我來。'), 工('小姑娘，別開玩笑，那一箱是鐵器——')) },
        { fn: () => pose(C.ay, 'lift'), wait: 70 },
        { say: L(nar('（阿鳶把一箱鐵器扛上肩，走下船板，放在地上。再回去扛第二箱。）'), nar('（碼頭安靜了。）'), 工('……'), 工('（慢慢把叉著的手放下來）……妳是哪個碼頭出來的？'), 鳶('兩岸城的漁港。'),
          工('沒聽過。不過——（大笑）好！以後誰再說東邊的人沒力氣，我就把他丟進海裡！'), 工('你們要去天京？'), 蒼('正在辦路引。'), 工('那我多嘴一句。這些鐵器是要送去天京的，上一批在官道上被搶了。'),
          工('山裡有一夥山賊，頭頭紋了一隻黑老虎在頭上。官府剿了幾次，越剿越多。'), 工('還有，西邊的山最近常常在晃。不是大地震，就是晃一下、晃一下，像有什麼東西在底下翻身。'), nar('（阿鳶看向西邊。）'),
          工('（塞給她一個銅錢串）拿著，工錢。搬了貨就要給錢，這是碼頭的規矩。')) }],
      done: () => flag('sz1_dock') })] });

  /* ======================= 五之二、第二段　天京外圍（任務 sz2） ======================= */
  const 洛 = t => say('luo_qianji', t), 商 = t => say('sz_caravan_boss', t), 賊 = t => say('山賊', t), 茶 = t => say('sz_teahouse_owner', t), 書 = t => say('說書人', t), 藥 = t => say('藥師', t);
  const 門 = t => say('sz_gate_officer', t), 女 = t => say('sz_zhaoning|少女', t), 昭 = t => say('sz_zhaoning', t), 吏 = t => say('sz_clerk', t), 裴 = t => say('pei_wenzheng', t);
  const U_LUO = 'n_sz_luo_qianji', U_ZN = STAND_IN.zhaoning.u;
  /* 洛千機協戰：地圖友軍（不會倒，跟著打最近的敵人） */
  const LUO = { a: null };
  function luoJoin(x, y) { const M = G.MALLY; if (!M || LUO.a) return; const lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1));
    LUO.a = M.spawn({ map: SC.id, x, y, u: U_LUO, lv, hpK: 6, atkK: 2.2, leash: G.HERO_H * 12, name: '洛千機', hk: 0.96, cl: { idle: 'idle', walk: 'run', attack: 'atk1', hurt: 'hurt' },
      hfx: (s) => { const q = ['atk1', 'atk2', 'atk3', 'skill1']; s.cl.attack = q[(q.indexOf(s.cl.attack) + 1) % q.length]; } }); }
  function luoDrop() { const M = G.MALLY, a = LUO.a; LUO.a = null; if (M && a) { const i = M.list.indexOf(a); if (i >= 0) M.list.splice(i, 1); } }
  G.SZSTORY = Object.assign(G.SZSTORY || {}, { luoDrop });
  /* 神州的山賊：一般山賊圖還沒到，先用二當家的圖，名牌寫「山賊」 */
  (function rn() { const sp0 = G.spawnOni; if (!sp0) return setTimeout(rn, 80); G.spawnOni = function () { const e = sp0.apply(this, arguments); if (e && e.type === 'sz_bandit_second' && /^SZ0[3-7]$/.test(SC.id) && !e.boss) e.name = '山賊'; return e; }; })();
  Q.add({ id: 'sz2', ch: 17, main: true, after: 'sz1', title: '天京的城門', desc: '拿著路引，沿官道往天京走。', reward: { exp: 1800, gold: 1200 },
    steps: [
      fn('SZ03', '天京外圍官道：跟車夫一起走', { near: null, cast: [{ k: 'dr', u: 'n_sz_folk_driver', name: '驛站車夫', at: [300, 640], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [220, 660], face: 1 }], keep: ['ay'],
        beats: () => [{ say: L(車('（拉著空馬車跟在後面）這段路我熟。……熟到每個轉彎都知道哪裡會跳出人來。'), X('那還要走？'), 車('不走，天京的米就進不去。不走，我也沒飯吃。')) }],
        done: () => { F().sz_cart = 1; G.SAVE.markDirty(); } }),
      fn('SZ03', '天京外圍官道：路邊翻倒的貨車', { near: 'cb', r: 200, label: '抱著頭的商人',
        cast: [{ k: 'cb', u: 'n_sz_caravan_boss', name: '商隊老闆', at: [1050, 630], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [900, 650], face: 1 }], keep: ['ay', 'cb'],
        beats: C => [{ fn: () => pose(C.cb, 'panic'), say: L(nar('（官道轉彎處，一輛載滿木箱的貨車翻在路邊。一個戴寬簷帽的商人抱著頭蹲在車旁。）'), 商('完了完了完了……輪軸斷了，貨全倒了……'), 鳶('我來扶車——'),
            商('別！別碰！他們說好了，車翻了就在這裡等，他們會來「收」……'), 蒼('他們？'), nar('（坡上傳來口哨聲。十幾個蒙面的山賊從林子裡衝下來。）'), 賊('喲，今天多了幾個送貨的！')) }] }),
      { t: 'kill', map: 'SZ03', at: [1000, 640], text: '官道：擊退山賊', n: 6, foes: ['sz_bandit_second'] },
      fn('SZ03', '官道：山賊叫了後面的人', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 650], face: 1 }, { k: 'cb', u: 'n_sz_caravan_boss', name: '商隊老闆', at: [1050, 630], face: -1 }], keep: ['ay', 'cb'],
        beats: (C, m) => [{ say: L(賊('（退到坡上，吹口哨）兄弟們！硬點子！叫後面的上來！'), nar('（第二波山賊衝下來，數量比剛才多一倍。）'), nar('（坡頂上有人吹了一聲口哨，跟山賊吹的一模一樣。山賊們一起回頭。）')) },
          { fn: () => { HW().add(U_LUO, 1380, 470, '洛千機', {}).then(n => { if (!n) return; n.sz = 1; m.C.lu = n; m.ns.push(n); npcGo(n, 1120, 600, 2.6); }); }, wait: 10 },
          { until: () => m.C.lu && !m.C.lu.march && (settle(m.C.lu), true), late: () => { const n = m.C.lu; if (n) { n.x = 1120; n.y = 600; n.march = 0; settle(n); } }, wait: 420 },
          { fn: () => faceTo(m.C.lu, H), say: L(nar('（一個紅髮的男人從坡上跳下來，手裡的長槍槍頭是一顆青銅龍頭，龍嘴下面掛著一束紅纓。）'), 洛('抱歉抱歉，學得太像了。')) },
          { fn: () => pose(m.C.lu, 'skill1'), wait: 50 },
          { say: L(nar('（他一槍掃過去，三個山賊一起飛出去。）'), 洛('（回頭對蒼真笑）你們那邊，我這邊。比誰先打完？')) },
          { fn: () => { const n = m.C.lu; if (n) { luoJoin(n.x, n.y); AMB().remove(n); delete m.C.lu; } }, wait: 5 }] }),
      { t: 'kill', map: 'SZ03', at: [1050, 630], text: '官道：和洛千機一起擊退山賊', n: 10, foes: ['sz_bandit_second'] },
      fn('SZ03', '官道：山賊逃回林子裡', { near: null,
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 650], face: 1 }, { k: 'cb', u: 'n_sz_caravan_boss', name: '商隊老闆', at: [1050, 630], face: -1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1130, 620], face: -1 }], keep: ['ay', 'lu'],
        beats: C => [{ fn: () => luoDrop(), say: L(賊('（爬起來往林子裡逃）黑虎寨不會放過你們——！'), 洛('（把槍往肩上一扛）每次都說這句。換點新的嘛。'), 洛('在下洛千機。一個到處走的槍客。（看著蒼真的刀）……東邊來的？刀的形狀不一樣。'),
            蒼('蒼真。從海的那邊來。'), X('謝謝你幫忙。'), 洛('不謝。我本來就看那群山賊不順眼，剛好有人先動手，我就省事了。'), nar('（他的視線落在阿鳶胸前的石斧墜子上，停了一下。）'),
            洛('……小姑娘，那個墜子很少見。哪裡買的？'), 鳶('（握住墜子）不是買的。從小就戴著。'), 洛('（笑了）那就更少見了。收好，這一帶的人手腳不乾淨。'), 商('（終於站起來）恩、恩人！這車鐵器要送天京，要是丟了我全家都——')) },
          { fn: () => { pose(C.ay, 'lift'); }, wait: 60 },
          { fn: () => { delete F().sz_cart; G.SAVE.markDirty(); }, say: L(鳶('（一個人把貨車扶正）輪軸斷了，先綁起來，慢慢走還到得了。'), 洛('（吹了聲口哨）……好力氣。'),
            洛('你們要去天京？我也是。這條路我走過好幾次，哪裡有埋伏我大概都知道。一起走？'), P('ibaraki', '（小聲）這傢伙，打架的時候一直在笑。'), P('kuzuha', '（小聲）笑得很好看……所以才要小心。'), 蒼('……那就一起走。')) }],
        done: () => flag('sz2_road') }),
      fn('SZ04', '天京外圍城鎮：茶館', { near: 'te', r: 190, label: '茶館老闆',
        cast: [{ k: 'te', u: 'n_sz_teahouse_owner', name: '茶館老闆', at: [700, 520], face: 1 }, { k: 'st', u: 'n_sz_folk_storyteller', name: '說書人', at: [560, 520], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [860, 540], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [800, 560], face: -1 }], keep: ['lu', 'ay'],
        beats: C => [{ fn: () => pose(C.te, 'pour'), say: L(茶('（倒茶）外地來的？先喝一碗。天京城門前排隊，至少半天。'), 洛('老闆，給這位小姑娘多加一塊糕。她剛剛扛了一整車鐵器。'), 茶('（看著阿鳶，笑）那得加兩塊。')) },
          { fn: () => pose(C.st, 'tell'), say: L(書('（醒木一拍）——上回說到，蚩尤率八十一兄弟，銅頭鐵額，興雲作霧，黃帝之兵三年不得前進！'), 書('黃帝怎麼辦？造了一輛車！車上一個木頭人，不管霧多大，手永遠指向南方——指南車！'),
            () => F().ts_chariot && team()[0] ? say(PN[team()[0]], '……指南車。') : null, () => F().ts_chariot ? 蒼('（低聲）我們在對馬修過一輛。') : null,
            書('蚩尤被擒，身首異處，頭與身分開埋葬；身上的枷鎖丟在山上，長成了一片楓林，年年紅得像血——'), 鳶('（手按著額頭）……'), X('阿鳶？'),
            鳶('沒事。……好像聽過。很小很小的時候，有人講給我聽。可是講的人，說的不是「被擒」。'), X('那是什麼？'), 鳶('……我想不起來。'),
            洛('（喝茶，沒有說話。過了一會兒才笑）說書人的話聽一半就好。贏的人寫的故事，總是比較好聽。')) }] }),
      fn('SZ04', '天京外圍城鎮：藥鋪', { near: 'he', r: 170, label: '藥師',
        cast: [{ k: 'he', u: 'n_sz_folk_herbalist', name: '藥師', at: [1180, 540], face: -1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1080, 560], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [1000, 570], face: 1 }], keep: ['lu', 'ay'],
        beats: C => [{ fn: () => pose(C.he, 'weigh'), say: L(藥('要買藥？最近貴，別怪我。山裡的藥材進不來。'), 藥('而且神農架那邊出事了。聽說那裡的神女，一個月前突然倒下，到現在都沒醒。'),
            藥('神女身上本來有一件寶貝，聽說也不見了。……沒有神女，神農架的藥就不靈了。'), 鳶('神女……'), nar('（洛千機正在挑藥草的手停了一下，然後拿起一包，丟給藥師一枚錢。）'), 洛('這包止血的，給我。……山賊那邊用得到。')) }],
        done: () => flag('sz2_town') }),
      fn('SZ04', '天京城門：守門官要查路引', { near: 'go', r: 200, label: '守門官',
        cast: [{ k: 'go', u: 'n_sz_gate_officer', name: '守門官', at: [1360, 540], face: -1 }, { k: 'zn', u: U_ZN, name: '灰斗篷的少女', at: [1180, 560], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1120, 580], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [1240, 590], face: 1 }], keep: ['lu', 'ay', 'zn'],
        beats: (C, m) => [{ fn: () => pose(C.go, 'check'), say: L(門('路引。（看了很久）琅琊港的印……擔保人是船行。東邊來的？進城做什麼？'), 蒼('找人。'), 門('找誰？'), 鳶('……還不知道。'), 門('（皺眉）不知道找誰，那就——'),
            女('讓他們進去。'), nar('（一個穿灰色斗篷的少女從排隊的人群裡走出來，斗篷底下露出一角深紅的衣襬。）')) },
          { fn: () => { faceTo(C.zn, C.go); npcGo(C.zn, 1290, 560, 1.6); }, wait: 10 }, { until: () => !C.zn.march && (settle(C.zn), true), late: () => { C.zn.x = 1290; C.zn.march = 0; settle(C.zn); }, wait: 240 },
          { say: L(門('（臉色一變，馬上低頭）公——'), 女('（瞪他一眼）噓。'), 門('……是、是。（小聲）姑娘說讓進，就讓進。')) },
          { fn: () => faceTo(C.zn, H), say: L(女('（轉向蒼真，上下打量）官道上打退黑虎寨的，就是你們？'), 蒼('消息傳得真快。'), 女('被搶的那個商人，一進城就在大街上喊了三遍。（笑）想不知道都難。'), 女('我叫——（停了一下）……昭寧。')) },
          { fn: () => { HW().add('n_sz_clerk', 1415, 500, '書吏', {}).then(n => { if (!n) return; n.sz = 1; m.C.cl = n; m.ns.push(n); npcGo(n, 1340, 580, 2.6); }); }, wait: 10 },
          { until: () => m.C.cl && !m.C.cl.march && (settle(m.C.cl), true), late: () => { const n = m.C.cl; if (n) { n.x = 1340; n.y = 580; n.march = 0; settle(n); } }, wait: 360 },
          { fn: () => faceTo(m.C.cl, C.zn), say: L(吏('（抱著一大疊竹簡從後面追上來，氣喘吁吁）殿——小、小姐！您又一個人跑出來了！老師在找您！'), 昭('（嘆氣）……好吧，沒得裝了。'), 昭('天京的昭寧公主。（挺直身子）我有一件事，想請你們幫忙。'),
            洛('（吹了聲口哨）公主親自在城門口攔人？這可少見。'), 昭('宮裡的人，只會在宮裡開會。開了三個月，山賊越剿越多。（握緊拳頭）……我想找一個真的會去打的人。'), 昭('跟我來，老師會跟你們說清楚。')) }],
        done: () => { flag('sz2_gate'); if (SC.lock) delete SC.lock.gate; } }),
      fn('SZ05', '天京城內：裴文正交代黑虎寨', { near: 'pe', r: 200, label: '裴文正',
        cast: [{ k: 'pe', u: 'n_sz_pei_wenzheng', name: '裴文正', at: [860, 600], face: -1 }, { k: 'zn', u: U_ZN, name: '昭寧公主', at: [760, 610], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [600, 640], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [680, 650], face: 1 }], keep: ['lu'],
        beats: () => [{ say: L(裴('（行禮，一臉無奈）在下裴文正，教公主讀書的。……也負責把公主從城門口帶回來。'), 昭('老師，說正事。'), 裴('是。（攤開一張地圖）天京西邊的山脈裡，有一處山寨，叫黑虎寨。寨主叫屠剛，頭上紋了一隻黑老虎。'),
            裴('本來只是搶過路商隊的小賊，官府派兵一剿就散。可是這三個月——'), 裴('他們變了。被槍刺穿也不倒，被砍了手還會用牙咬。官兵說，那不像人，像野獸。'), X('……像被什麼附身了。'),
            裴('（看了她一眼）姑娘說得沒錯。我也這樣想，可是朝中沒人信。'), 昭('而且，西邊的山最近一直在晃。百姓說，是山裡的東西在翻身。'), 昭('我想知道山裡到底發生了什麼事。……蒼真，你們願意去嗎？'), 蒼('去。'),
            洛('我也去。（轉著槍）賊寨的路，我剛好知道一條沒人守的。'), 裴('（看著洛千機）……閣下對這一帶，似乎很熟。'), 洛('走得多而已。（笑）槍客嘛，到處接活。'),
            鳶('公主……我還想問一件事。（拿出墜子）這個花紋，琅琊港的大人說，天京的書庫裡可能有記載。'), 昭('（看著墜子）……我沒見過。（想了一下）書庫要宮裡的令牌才能進。'),
            昭('這樣吧——黑虎寨的事解決了，我親自帶妳進書庫。說好了。'), 鳶('……謝謝公主。'), 昭('叫我昭寧就好。（小聲）在宮外，公主兩個字很麻煩。')) }],
        done: () => { flag('sz2_quest'); flag('sz_promise_lib'); } }),
      fn('SZ05', '天京城內：夜裡，洛千機在屋頂上', { near: 'lu', r: 170, label: '洛千機',
        cast: [{ k: 'lu', u: U_LUO, name: '洛千機', at: [1250, 560], face: -1 }],
        beats: () => [{ say: L(nar('（夜裡的天京。屋瓦一層一層往遠處延伸，皇城的燈火在最中間。）'), nar('（洛千機坐在客棧屋頂，旁邊放著一壺酒。看到蒼真爬上來，把酒壺推過去。）'), 洛('睡不著？'), 蒼('你也是。'),
            洛('我很少睡。（看著皇城）……你知道嗎，天京的燈，從這裡看一千年都長這樣。'), 蒼('你來過很多次？'), 洛('算是吧。（喝了一口酒）蒼真，問你一件事。'), 洛('你信命嗎？'), 蒼('……什麼意思？'),
            洛('就是——有人早就把你的結局寫好了。你怎麼掙扎，最後都會走到那一頁。'), 蒼('我不知道有沒有人寫。可是我們那邊的人，都是自己走過來的。'), 洛('（看了他很久，然後笑了）……好答案。'),
            洛('我以前認識一個人，被綁在一個很深很冷的地方，綁了很久很久。他每天都在想一件事——如果結局早就寫好了，那他能不能，把那一頁燒掉。'), 蒼('他後來呢？'),
            洛('（站起來，伸懶腰）不知道。那是很久以前的故事了。'), 洛('睡吧。明天要上山。……那個扛鐵器的小姑娘，你們要看好她。'), 蒼('為什麼？'), 洛('（背對著他揮手）山上的人手腳不乾淨，我不是說過了嗎。')) },
          { fn: () => flag('sz2_roof'), say: L(nar('（客棧的窗邊。外面是皇城的燈，一層一層，看不到盡頭。）'),
            () => xueHere() ? [雪('好大。兩岸城整個放進來，大概只有這裡的一條街。'), 雪('……可是，兩岸城被黑水淹的時候，大家互相拉著手往神社跑。我在這裡走了一整天，沒有看到誰拉著誰的手。'), 蒼('昭寧公主一個人在城門口攔人。'),
              雪('嗯。（笑）所以我很喜歡她。這座城這麼大，她還是想親眼看看。'), 雪('蒼真……等這些事結束，我想帶她去看兩岸城的祭典。小小的，可是很熱鬧的那種。')]
              : [say('shiro', '（趴在窗邊）……這城太大了，風都吹不進來。'), say('shiro', '她會說「兩岸城整個放進來只有一條街」。然後說她喜歡那個公主。……我也喜歡。')],
            P('shiro', '皇城的屋頂上有好多石獸。牠們晚上不會動吧？……我只是問問。'), P('kuzuha', '這裡的狐狸，住在書肆的閣樓上，聽說會偷看書。我想去拜訪。'), P('ibaraki', '城這麼大，打起來一定很難守。……我只是想想。'),
            P('hayate', '皇城上空的風是繞著走的。有人在這座城底下畫了什麼東西。……說不上來。'), P('shion', '天京沒有海。我有點不習慣。'), P('yorimitsu', '天子腳下的兵，卻剿不了山賊。……這不是兵的錯。'),
            P('enno', '前鬼在書肆偷看了一本畫冊，被老闆追了三條街。後鬼說他活該。'), P('takemikazuchi', '這座城的天，太亮了。燈火遮住了星星。')) }],
        done: () => flag('sz_heart_2') })] });

  /* ======================= 六、往返：伊莎貝拉（序章之後常駐兩邊碼頭） ======================= */
  FREE.push({ id: 'sz_isa_g06', map: 'G06', when: () => !!F().sz_pre_done, near: 'is', r: 130, label: '伊莎貝拉', repeat: 1, walkIn: 1, cast: [{ k: 'is', u: 'n_ep_isabella', name: '伊莎貝拉', at: [1300, 630], face: -1 }],
    beats: () => [{ say: [伊('要去神州？'), { choice: [{ label: '出航（琅琊港）', then: [伊('好。升帆。'), go('SZ01', [1300, 470])] }, { label: '再等一下', then: [伊('想好了再來。')] }] }] }] });
  FREE.push({ id: 'sz_isa_sz01', map: 'SZ01', when: () => !!F().sz1_land, near: 'is', r: 130, label: '伊莎貝拉', repeat: 1, walkIn: 1, cast: [ISA1],
    beats: () => [{ say: [伊('要回去的話，跟我說。'), { choice: [{ label: '回兩岸城的港口', then: [伊('好。風是往東吹的。'), go('G06', [1250, 640])] }, { label: '再待一下', then: [伊('別跑太遠，小姑娘也是。')] }] }] }] });

  G.SZSTORY = Object.assign(G.SZSTORY || {}, { stage: ST.stage, free: FREE });
})();
