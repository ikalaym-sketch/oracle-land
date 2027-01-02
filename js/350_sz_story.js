/* ==========================================================================
 * 神諭之地 — 350_sz_story.js
 * 版本    : r3.894.0  (2027-01-03)　新手教學重做（五個人、選單教學、白丸陪練、鐵心強化）；任務追蹤全部任務共用一套指路；劇情走位被擋住時直接走過去；河童改用水妖叫聲
 * 舊版    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.887.0  (2027-01-01)　劇情人物都是居民：會走動、互相聊天、跟蒼真一來一往；同一個人不再出現兩個；人會找路，不走到水面、不穿過房子；河岸町可走範圍重做
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.879.0  (2026-12-31)　章節開場、回報、走近的劇情改成點了才說；說話的人到齊才開口；人物光不再自己消失
 * 說明    : 神州劇情前半、演出指令、閒聊、同行
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           3160　350_sz_story
 *           3230　357_sz_chat
 *           3260　360_sz_follow
 *           3280　362_sz_scnfx
 * ========================================================================== */

/* ■ 350_sz_story
 * 說明    : 一、站位劇情（stage）：同場人物全部生出來、圖載好、走到定點才開始講話（HW.run 的 until；逾時 10 秒直接放到定點）。
 *              人物兩種：新人物用單位圖（u，HW.add）；舊人物用名字（who，借 87 的 Q.stand）。主角走近焦點人物（near）才開始，或進圖就開始（near＝null）。
 *           二、前兆（不進任務）：前兆一 兩岸城（第十章、淪陷前）、前兆二 神社（守住避難所後、奪回前）、前兆三 港口 G06（奪回後）；終章沒開時，港口的阿鳶只說一句。
 *           三、任務（章節 17「終章　神州大陸」）：sz_pre 序章（港口 → 對馬金田城跡 → 出雲晴明 → 出航準備 → 船上 → 琅琊港）、sz1 到天京的路引、sz1_dock 碼頭工頭、
 *              sz2 天京的城門（官道翻車＋山賊兩波、洛千機登場協戰、茶館說書、藥鋪、城門昭寧、裴文正委託、屋頂、夥伴心事）。
 *           四、往返：序章完成後，港口 G06 與琅琊港 SZ01 碼頭都有伊莎貝拉，可以搭船來回。琅琊港往東（官道）要拿到路引才開。
 *           五、代用圖（r3.769.0 已換成正式圖：阿鳶＝黎鳶漁家衣服版 n_sz_liyuan_fisher、昭寧＝n_sz_zhaoning）。原註記：阿鳶＝黎鳶現有圖（漁家衣服版未到）；昭寧公主＝富家夫人圖＋客棧老闆娘半身像（第二段起；藥師的臉第二段也會出現，所以不用藥師）。只改下面 STAND_IN 兩行。
 * 旗標    : sz2_road／sz2_town／sz2_gate／sz2_quest／sz2_roof／sz_heart_2／sz_promise_lib；sz_cart（官道貨車翻倒）；szp1／szp2／szp3（前兆）、sz_open（終章開放）、sz_pre1／sz_pre_ts／sz_pre_seimei／sz_pre_quest／sz_pre_done、sz1_land／sz1_owner／sz1_dock／sz1_coast／sz1_pass、sz_heart_1；szv（去過的神州地圖）
 * 依賴    : 53_quest（Q.add／fn／kill）、87_story2（Q.stand）、157_hubwar（HW.add／npcGo／run until）、349_sz_folk（神州人物編號）、348_sz_maps、52_hub（章節）
 */
G.MOD(3160, '350_sz_story', (function () {
  'use strict';
  const Q = G.QST; if (!Q || !Q.add) return;
  const F = G.FN.flags, SC = G.SC, H = G.H, act = Q.act, HW = () => G.HW, AMB = () => G.AMB;
  const say = G.FN.say, nar = G.FN.nar, clean = L => L.filter(Boolean);
  const 蒼 = t => say('soma', t), 鳶 = t => say('sz_ayuan', t), 伊 = t => say('ep_isabella', t);
  const xueHere = () => !(F().ending === 'storm' && !F().endBreak);
  const 雪 = t => say('xue', t), X = t => () => xueHere() ? say('xue', t) : say('shiro', t);   /* 〔白〕：暴雨結局時同一句由白丸說（播放當下才判斷，放在 L(...) 裡） */
  const PN = { shiro: '白丸', kuzuha: '葛葉', ibaraki: '茨木', hayate: '颯', shion: '汐音', yorimitsu: '源賴光', enno: '役小角', takemikazuchi: '建御雷' };
  const team = () => ((G.PARTY && G.PARTY.list) || []).map(P => P.id).filter(id => PN[id]);
  const P = (id, t) => () => team().includes(id) ? say(PN[id], t) : null;   /* 〔夥〕：這位在隊伍才說 */
  const L = (...a) => () => clean(a.flatMap(x => typeof x === 'function' ? [].concat(x()) : [x]));
  const flag = k => { F()[k] = 1; G.SAVE.markDirty(); };
  const go = (to, at) => act(() => { SC.trans = { t: 0, to, at: at || null }; });
  const DN = G.FN.isDone;

  /* ---------- 代用圖（到了一次換） ---------- */
  const STAND_IN = { ayuan: { u: 'n_sz_liyuan_fisher', bust: 'liyuan_fisher' }, zhaoning: { u: 'n_sz_zhaoning', bust: 'zhaoning' } };   /* r3.769.0：正式圖到了（黎鳶漁家衣服版、昭寧公主） */
  const U_AY = STAND_IN.ayuan.u;
  (function reg() { const BN = G.DLG && G.DLG.BN, ID = G.ID; if (!BN || !ID || !ID.CH) return G.WAIT(reg, 60);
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
      if (kept) { kept._szM = m; m.C[c.k] = kept; hold(kept, c.act); const q = snap(c.at[0], c.at[1]); if (Math.hypot(kept.x - q[0], kept.y - q[1]) > 24) { if (G.EDGEIN) G.EDGEIN(kept, q[0], q[1]); HW().npcGo(kept, q[0], q[1], c.sp || 2.4); } else if (c.face) kept.face = c.face; }
      else if (c.u) HW().add(c.u, p[0], p[1], c.name, Object.assign({ hk: c.hk }, c.act || c.lift || s.cast.some(q => q !== c && q.name === c.name) ? { act9: 1 } : {})).then(n => { if (!n) return; if (m.dead || SC.id !== m.id) { AMB().remove(n); return; } n.sz = 1; n._szM = m; n.face = c.face || (H.x < n.x ? -1 : 1); if (c.act) hold(n, c.act); if (c.lift) { n._szLift = c.lift; n.x = c.at[0]; n.y = c.at[1]; }   /* r3.771.0：cast 的 act＝一開場就擺好的姿勢（躺著、冰封、跪著） */
        if (c.from) { const q = snap(c.at[0], c.at[1]); HW().npcGo(n, q[0], q[1], c.sp || 2); } if (s.near && !c.act && !c.from && !c.lift) { n.pace = n._w9 = 1; n._stay = 0; n.hx = n._tk9 ? p[0] : n.x; n.hy = n._tk9 ? p[1] : n.y; n.R = s.cast.length > 1 ? 90 : 160; }   /* r3.885.0：等主角過來說話的時候在附近走動；開演時走回戲裡的位置（fire） */ m.C[c.k] = n; });
      else if (c.glow) { const o = { name: c.name, x: p[0], y: p[1], face: c.face || -1, npc: { glow: 1 }, szGlow: c.glow, noName: 1 }; G.NPC.push(o); m.C[c.k] = o; (m.sts = m.sts || []).push(o); }   /* r3.770.0：還沒有圖的神祇＝只有光（不借別人的圖，免得認錯人） */
      else if (c.anim && /^e_/.test(c.anim)) Promise.resolve(G.ASSET && G.ASSET.enemies([c.anim.slice(2)])).then(() => { if (m.dead || SC.id !== m.id) return; const o = Q.stand({ anim: c.anim, hk: c.hk || 1, nat: c.nat || 1, name: c.name, clip: c.clip }, p[0], p[1], m);   /* r3.770.0：妖怪圖當站位人物：先載妖怪圖集 */
          if (o) { m.C[c.k] = o; if (c.face) o.face = c.face; } });
      else if (c.who || c.anim) { const spec = c.anim ? { anim: c.anim, hk: c.hk || 1, nat: c.nat || 1, name: c.name || c.who, clip: c.clip } : { who: c.who }; const o = Q.stand(spec, p[0], p[1], m);
        if (o) { m.C[c.k] = o; if (c.ghost) o.szGhost = 1; if (c.face) o.face = c.face; } else m.wantAmb = (m.wantAmb || []).concat([[c.k, c.who]]); } }
    return m; }
  const ready = m => { for (const [k, w] of m.wantAmb || []) if (!m.C[k]) { const n = m.ns.find(o => o.name === w); if (n) m.C[k] = n; }
    return m.s.cast.every(c => okO(m.C[c.k])); };
  const settle = o => { if (o && o.amb) o.alpha = 1; if (o && o.amb && !o.march) { o.st = 'idle'; o.act = 'idle'; o.ms = 0; } };   /* r3.770.0：路人淡入在對話中會停住（只剩 0.1 透明）→ 到位就直接顯示 */   /* 走到了：換回站姿（對話中路人不會自己換，不然會停在跨步那一格） */
  const arrived = m => { const ok = Object.values(m.C).every(o => okO(o) && !o.march); if (ok) Object.values(m.C).forEach(settle); for (const o of m.ns || []) if (o && o.amb) o.alpha = 1; return ok; };
  /* 等太久、走不過去的人：在定點淡入，不在眼前瞬間換位置 */
  function late(m) {
    for (const c of m.s.cast) { const o = m.C[c.k]; if (!o) continue; const q = snap(c.at[0], c.at[1]), far = Math.hypot(o.x - q[0], o.y - q[1]) > 30; o.x = q[0]; o.y = q[1]; if (far && o.amb) o.alpha = o._fa = 0.05; o.march = 0; o.hold = true; o.st = 'idle'; } }
  function clear(m, all) { m.dead = 1; for (const c of m.s.cast) { const o = m.C[c.k]; if (!o) continue; if (!all && (m.s.keep || []).includes(c.k)) { o._szM = null; continue; } if (o.amb) { if (!all && G.SZFOL && G.SZFOL.back) G.SZFOL.back(o); AMB().remove(o); } else G.NPC = G.NPC.filter(x => x !== o); }
    for (const o of m.sts || []) if (o && !o.amb) G.NPC = G.NPC.filter(x => x !== o);
    for (const n of m.ns) if (n && !Object.values(m.C).includes(n)) AMB().remove(n); }
  /* r3.800.0：劇情開場時主角離演出的人太遠（剛進圖、站在地圖邊）→ 先把主角和夥伴帶到人群旁邊，面向他們，鏡頭才拍得到 */
  function gather(m, chk) { const L = ((m.s && m.s.cast) || []).map(c => [m.C[c.k], c.at]).filter(([o, at]) => o && o.x > -999 && G.NPC.includes(o) && at).map(([o, at]) => ({ x: at[0], y: at[1] })); if (!L.length) return;   /* r3.800.0：用站位終點算（從畫面外走進來的人，現在位置還在地圖邊，會把主角帶到出口上被傳走） */
    const cx = L.reduce((a, o) => a + o.x, 0) / L.length, cy = L.reduce((a, o) => a + o.y, 0) / L.length, k = G.HERO_H * SC.depth(cy);
    if (Math.abs(H.x - cx) < k * 3.2 && Math.abs(H.y - cy) < k * 1.2) return 0; if (chk) return 1; const xs = L.map(o => o.x), W = (SC.def && SC.def.w) || 2400, ok = x => x > 300 && x < W - 300; let dir = H.x < cx ? -1 : 1, edge = dir < 0 ? Math.min(...xs) : Math.max(...xs);
    if (!ok(edge + dir * k * 1.6)) { dir = -dir; edge = dir < 0 ? Math.min(...xs) : Math.max(...xs); }   /* 太靠地圖邊（出口）就站另一邊 */
    const p = (SC.snap && SC.snap(edge + dir * k * 1.6, cy + 10, 'walk', 200)) || [edge + dir * k * 1.6, cy + 10]; H.x = p[0]; H.y = p[1]; H.face = -dir; H.st = 'idle';
    { const xs = G.NPC.find(n => n.npc === 'xue' && n.xf); if (xs && Math.abs(xs.x - H.x) > k * 4) { xs.x = H.x + dir * k * 1.5; xs.y = H.y - 8; } }
    for (const P of (G.PARTY && G.PARTY.list) || []) { P.x = H.x + dir * k * (0.7 + Math.random() * 0.6); P.y = H.y + (Math.random() - 0.5) * 30; P.face = -dir; }
    if (SC.snapCam) SC.snapCam(); }
  function fire(m) { if (m.fired) return; m.fired = 1; G.UI.near = null; const s = m.s; for (const c of s.cast) { const o = m.C[c.k]; if (!o || !o.amb || !o.pace || !c.at) continue; o.pace = 0; o._lw = 0; if (s.repeat) { o.st = 'idle'; continue; }   /* 平常找他說話：就在他站的地方說，不先走回原位 */ const q = snap(c.at[0], c.at[1]); if (Math.hypot(o.x - q[0], o.y - q[1]) > 20) HW().npcGo(o, q[0], q[1], 1.7); } let fd = 0; try { if (!s.noGather) { fd = gather(m, 1); if (!fd) gather(m); } } catch (e) {}
    /* 離得遠才開演（剛進圖、站在地圖邊）：畫面暗一下，主角和隊伍在暗的時候站過去（原本在眼前瞬間移動） */
    const dark = fd && G.SCRFADE ? [{ fn: () => { fd = 1; G.SCRFADE(() => { try { gather(m); } catch (e) {} fd = 0; }); }, until: () => !fd, late: () => { if (fd) gather(m); }, wait: 60 }, { wait: 18 }] : [];
    const beats = dark.concat([{ until: () => ready(m) && arrived(m), late: () => late(m), wait: 600 }], s.beats(m.C, m));   /* 剛打完倒下的敵人：05 對話開始時會直接躺平 */
    HW().run(beats, () => { if (s.repeat && s.near) { m.fired = 0; m.armed = 0; for (const c of s.cast) { const o = m.C[c.k]; if (o && o._w9) { o.pace = 1; o.hx = o.x; o.hy = o.y; } } } else {   /* 自動開場（near 空）的常駐段落演完就收掉，下次由 freeScenes 重新看 when，免得一打完又重播開場 */ clear(m); if (ST.cur === m) ST.cur = null; } try { s.done && s.done(m.C); } catch (e) { console.warn('sz done', e); } }); }
  /* 同一張圖同時有兩段（例：主線＋碼頭工頭）：排隊，前一段演完再擺下一段；常駐的人（伊莎貝拉）讓位給任務劇情 */
  ST.q = [];
  ST.stage = (s, done) => { const c = ST.cur; if (c && !c.dead && c.id === SC.id) { if (c.s.free && !s.free) clear(c, true); else { ST.q.push([s, done, SC.id]); return null; } }
    const m = ST.cur = spawn(Object.assign({}, s, { done: C => { s.done && s.done(C); done && done(); if (!s.repeat || !s.near) G.STORY.later(20, nextQ); } })); return m; };
  function nextQ() { while (ST.q.length) { const [s, done, id] = ST.q.shift(); if (id !== SC.id) continue; if (ST.cur && !ST.cur.dead && ST.cur.id === SC.id) { ST.q.unshift([s, done, id]); return; } ST.stage(s, done); return; } if (!busy()) freeScenes(); }
  const busy = () => G.mode !== 'play' || G.DLG.active() || SC.trans || (G.HUB && G.HUB.card) || (G.QSTAGE && G.QSTAGE.Z) ||   /* 換場卡片出來了、任務正在演：不插進去 */ (HW() && (HW().sc || HW().fight)) || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || (G.MENU && G.MENU.open);
  (function hk() { if (!G.STORY || !G.STORY.step || !G.STORY.onEnter || !G.HW || !G.AMB || !Q.stand) return G.WAIT(hk, 80);
    const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { if (ST.cur) { if (ST.cur.s.free && ST.cur.fired && HW().sc) HW().sc = null;   /* 演到一半就離開這張圖：停掉（原本會跟到下一張圖繼續演，人不在、話還在講） */ ST.cur.dead = 1; ST.cur = null; } ST.q.length = 0; const r = en0.apply(this, arguments); onEnter(id); return r; };
    const sp0 = G.STORY.step.bind(G.STORY); let tk = 0; G.STORY.step = function () { sp0(); const nk = ST.nearK;   /* r3.796.0：判定每 4 格才跑一次，名牌只在那一格出現 → 瘋狂閃爍；其他 3 格沿用同一個名牌 */
      if (nk && (nk.until <= tk || nk.m !== ST.cur || nk.m.fired || busy())) ST.nearK = null; else if (nk && (!G.UI.near || G.UI.near.amb)) G.UI.near = nk.k;
      if (++tk % 4) return; const m = ST.cur; if (!m || m.dead || m.id !== SC.id) { if (tk % 60 === 0 && !busy()) freeScenes(); return; }
      for (const o of Object.values(m.C)) if (o && !o.amb && !G.NPC.includes(o)) G.NPC.push(o);   /* 舊人物站位：被別的系統清掉就補回 */
      if (m.fired || busy()) return; if (!ready(m)) return;
      if (!m.s.near) { fire(m); return; }
      const n = m.C[m.s.near]; if (!n) return; const d = Math.hypot(H.x - n.x, (H.y - n.y) * 1.4), R = m.s.r || 150;
      /* 走近只出「對話」，點了才開始（r3.811.0 常駐人物；r3.879.0 全部） */
      if (d < (m.s.repeat ? Math.min(R, 140) : R)) {   /* 常駐人物：走到身邊（最多 140）才出對話鈕；劇情的照各自的距離 */ G.UI.near = { label: m.s.label || n.name || '……', own: n, kind: 'talk', run: () => { if (!busy() && ready(m)) fire(m); } }; ST.nearK = { k: G.UI.near, m, until: tk + 4 }; } }; })();
  /* r3.770.0：鏡頭跟著講話的人——畫面只有約 350 寬，講話的人離主角太遠就把鏡頭移到兩人中間（只動自己設的 CAMLOOK，別的系統設的不碰） */
  /* r3.798.0：對話鏡頭改成「整段固定」——開場算一次：主角＋場上人物都在畫面裡就不動；放不下才移到大家的中間（畫面拉遠），
   *  之後不跟著講話的人跑；只有人走出畫面時才重新取景一次。對話結束才放開。 */
  const CFI = { n: 0 };
  function camFrame() { const m = ST.cur, D = G.DLG, own = G.CAMLOOK && G.CAMLOOK.sz;
    if (m && m.id !== SC.id || CFI.map !== SC.id) { CFI.map = SC.id; if (own) G.CAMLOOK = null; CFI.n = 0; return; }   /* 換圖：馬上放開 */
    if (!m || m.dead || !m.fired || !D.active() || !D.list) { if (own && ++CFI.n > 90) { G.CAMLOOK = null; CFI.n = 0; } return; }   /* 同一場戲的兩段對話之間（走位、特效）先停在原處，不來回跑；超過 1.5 秒才放開 */
    CFI.n = 0;
    if (G.CAMLOOK && !own) return;
    const all = Object.values(m.C).concat((m.sts || []).filter(o => o && o._szShow)).filter(o => o && G.NPC.includes(o) && o.alpha !== 0 && !(o.alpha < 0.01) && o.x > -999); if (!all.length) return;   /* r3.798.0：劇情演出叫出來的大型角色也要入鏡 */
    let x0 = H.x, x1 = H.x, y0 = H.y, y1 = H.y; for (const o of all) { x0 = Math.min(x0, o.x); x1 = Math.max(x1, o.x); y0 = Math.min(y0, o.y); y1 = Math.max(y1, o.y); }
    const tall = all.reduce((t, o) => Math.max(t, o._szShow ? (o.hk || 1) : 1), 1), vw = SC.view().vw, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 - 40 - (tall > 1.5 ? G.HERO_H * SC.depth(y1) * (tall - 1) * 0.35 : 0);   /* 有很高的角色：鏡頭往上抬 */
    if (!own) { if (all.every(o => Math.abs(o.x - H.x) < vw * 0.36) && y1 - y0 < 160) return; G.CAMLOOK = { x: cx, y: cy, sz: 1 }; return; }
    const L = G.CAMLOOK, half = vw * 0.44; if (x0 < L.x - half || x1 > L.x + half) { L.x = cx; L.y = cy; }
    const need = (x1 - x0) * 1.15 + G.HERO_H; if (need > vw && (L.z || 1.3) < 2.4) L.z = Math.min(2.4, (L.z || 1.3) * 1.012); }   /* 放不下：慢慢再拉遠（最多 2.4 倍），全部入鏡為止 */
  (function hkCam() { if (!SC.camTarget || !SC.view) return G.WAIT(hkCam, 80); const ct0 = SC.camTarget.bind(SC);   /* 對話中 STORY.step 不跑 → 掛在鏡頭目標上，每格算 */
    SC.camTarget = function () { try { camFrame(); } catch (e) {} return ct0(); }; })();
  /* 演出用小工具 */
  const npcGo = (n, x, y, sp, gone) => { if (n) { const q = snap(x, y); HW().npcGo(n, q[0], q[1], sp || 2, gone); } };
  /* r3.771.0：固定姿勢 hold(人, 動作)：畫的時候換成這個動作（不跑完就換回待機；非循環的停在最後一格）；hold(人) 取消 */
  const hold = (n, a) => { if (!n) return; if (a && n.un && n.un.act && n.un.act[a]) { n._szAct = a; n._szMs = 0; } else n._szAct = null; };
  (function hd() { const d0 = G.drawNpc; if (!d0) return G.WAIT(hd, 80); G.drawNpc = function (n) { const rec = n && n._szAct && n.un && n.un.act && n.un.act[n._szAct]; if (!rec && !(n && n._szLift)) return d0.apply(this, arguments);
      const c = G.ctx, lf = (n._szLift || 0) * SC.depth(n.y); if (lf) { c.save(); c.translate(0, -lf); }   /* _szLift：畫高一點（躺在床上），排序仍照腳底 */
      if (!rec) { try { return d0.apply(this, arguments); } finally { if (lf) c.restore(); } }
      const du = rec.f.reduce((s, f) => s + f[6], 0); n._szMs = (n._szMs || 0) + 16.7; n._szMs = rec.loop ? n._szMs % du : Math.min(n._szMs, du - 1);
      const a0 = n.act, m0 = n.ms; n.act = n._szAct; n.ms = n._szMs; try { return d0.apply(this, arguments); } finally { n.act = a0; n.ms = m0; if (lf) c.restore(); } }; })();
  const pose = (n, a, k) => { if (!n) return; if (n.un && n.un.act && n.un.act[a]) { n.st = 'act'; n.act = a; n.ms = 0; n.lock = a === 'down' || a === 'kneel' || a === 'headache' ? a : 0; if (n.lock) n.ms = G.ANIM.dur(n.un.act[a]) - 1; } else if (!n.un && (k || 0) < 40) setTimeout(() => pose(n, a, (k || 0) + 1), 100); };   /* r3.800.0：倒地／跪下停在最後一格，不會自己站回來；對話中人物不更新動畫，直接跳到倒地那格 */
  const faceTo = (n, o) => { if (n && o) n.face = o.x < n.x ? -1 : 1; };
  const bye = (n, dir) => { if (!n) return; const d = SC.def; npcGo(n, dir > 0 ? Math.min(d.w - 30, n.x + 760) : Math.max(30, n.x - 760), n.y, 2.4, true); };
    /* 對馬鏽影：同一張蚩尤圖，壓暗、半透明、偏青銅色 */
  (function gh() { const d0 = G.drawNpc; if (!d0) return G.WAIT(gh, 80); G.drawNpc = function (n) { if (!n || !n.szGhost) return d0.apply(this, arguments); const c = G.ctx; c.save();
      c.globalAlpha = 0.55 + 0.1 * Math.sin(G.t * 0.06); try { c.filter = 'sepia(1) hue-rotate(95deg) saturate(.7) brightness(.55)'; } catch (e) {} const r = d0.apply(this, arguments); c.restore(); return r; }; })();

  /* ======================= 二、章節、終章開放、去過的地圖 ======================= */
  const SZIDS = () => (G.SZM && G.SZM.IDS) || [];
  const openNow = () => !!(F().gd_end && F().ol_end && F().vp_end && F().ts_end && F().dr_done);
  (function hn() { const HB = G.HUB; if (!HB || !HB.chName || !HB.maxCh || !G.SZM) return G.WAIT(hn, 90);
    const c0 = HB.chName, o0 = HB.open, ids0 = HB.ids, f0 = HB.firstOf, ch0 = HB.chOf, m0 = HB.maxCh;
    HB.chName = c => c === 17 ? '終章　神州大陸' : c0(c); HB.open = c => c === 17 ? !!F().sz_open : o0(c);
    HB.ids = c => c === 17 ? SZIDS().filter(i => (F().szv || {})[i]) : ids0(c); HB.firstOf = c => c === 17 ? 'SZ01' : f0(c);
    HB.chOf = id => /^SZ\d/.test(id) ? 17 : ch0(id); HB.maxCh = () => F().sz_open ? Math.max(17, m0()) : m0(); })();
  function onEnter(id) { const f = F(); if (id === 'SZ07' && Q.active('sz3')) G.ASSET.enemies(['sz_bandit_second']).catch(() => {});   /* 二當家先載好，說第一句時人就在 */ if (!f.sz_open && openNow()) { f.sz_open = 1; G.SAVE.markDirty(); }
    if (/^SZ\d/.test(id)) { (f.szv = f.szv || {})[id] = 1; G.SAVE.markDirty(); }
    if (id === 'SZ01' && !f.sz1_pass) SC.lock.east = '要先拿到往天京的路引。';
    if (id === 'SZ03' && !f.sz2_road) SC.lock.east = '貨車還翻在路上，先幫幫那個商人。';
    if (id === 'SZ04' && !f.sz2_gate) SC.lock.gate = '守門官在查路引，排隊的人很多。';
    if (id === 'SZ04' && !f.sz2_quest) SC.lock.east = '先進天京城裡看看。';
    if (id === 'SZ06' && !f.sz3_tiger) SC.lock.cave = '洞口黑漆漆的。先去黑虎寨。';   /* r3.770.0：第三段 */
    if (id === 'SZ09' && !f.sz11_open) SC.lock.east = '宮殿深處的門被落石堵住了。';
    if (G.SZK) for (const lk of G.SZK.LOCKS) { try { lk(id, f); } catch (e) { console.warn('sz lock', e); } }
    if (id !== 'SZ03' && G.SZSTORY && G.SZSTORY.luoDrop) G.SZSTORY.luoDrop();
    G.STORY.later(50, () => { if (SC.id === id && !busy()) freeScenes(); }); }

  /* ======================= 三、前兆（不進任務）＋常駐 ======================= */
  const FREE = [];
  function freeScenes() { if (ST.cur && !ST.cur.dead && ST.cur.id === SC.id) return; const q = Q.L.find(q => { const s = Q.state(q.id); const st = s && !s.done && q.steps[s.s]; return st && st.map === SC.id && st.t === 'fn'; }); if (q) return;
    for (const s of FREE) { let ok = false; try { ok = s.map === SC.id && s.when(); } catch (e) { ok = false; } if (ok) { ST.stage(Object.assign({ free: 1 }, s)); return; } } }
  /* 前兆一　漁港的翻車（兩岸城，第十章、淪陷前） */
  FREE.push({ id: 'szp1', map: 'hub_city', when: () => !F().szp1 && G.HUB.cur() >= 10 && !Q.state('hw1'), near: 'ay', r: 170, label: '圍觀的人群',
    cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1130, 640], face: -1 }, { k: 'ta', u: 'n_t_human_carrier', name: '挑夫太吉', at: [1030, 650], face: 1 }],
    beats: (C, m) => [{ say: L(...G.LN('szp1.1')) },
      { fn: () => { pose(C.ay, 'lift'); }, wait: 70 },
      { say: L(...G.LN('szp1.2'),
        P('shion', '（看著她，又看看海）……妳身上，有很遠的地方的潮水味道。'), () => team().includes('shion') ? G.LN('szp1.4') : null,
        ...G.LN('szp1.3')) },
      { fn: () => { bye(C.ay, 1); }, wait: 50 },
      { say: L(...G.LN('szp1.5')) },
      { fn: () => { bye(C.ta, 1); }, wait: 20 }],
    done: () => flag('szp1') });
  /* 前兆二　避難所的水桶（神社，守住避難所之後、奪回之前） */
  FREE.push({ id: 'szp2', map: 'hub_shrine', when: () => !F().szp2 && DN('hw2') && !DN('hw8') && !(G.XUE && G.XUE.away && G.XUE.away()), near: 'ay', r: 170, label: '提水的女孩',
    cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1010, 620], face: -1 }, { k: 'um', u: 'n_umeno', name: '梅乃婆婆', at: [880, 640], face: 1 }],
    beats: C => [{ say: L(...G.LN('szp2.1'), () => F().szp1 ? 雪('……是她。漁港的阿鳶。') : null,
        ...G.LN('szp2.2'), () => F().szp1 ? 鳶('你們也平安。……太吉叔也逃出來了，在那邊睡著。') : 鳶('你們是神社的人吧。謝謝你們守住鳥居。'),
        ...G.LN('szp2.3')) },
      { fn: () => { npcGo(C.ay, 820, 590, 1.6); }, wait: 10 }, { until: () => C.ay && !C.ay.march && (settle(C.ay), true), late: () => { C.ay.x = 820; C.ay.y = 590; C.ay.march = 0; settle(C.ay); }, wait: 300 },
      { say: L(...G.LN('szp2.4'),
        P('ibaraki', '（靠在柱子上）怕的話，就別聽。'), ...G.LN('szp2.5')) }],
    keep: ['um'], done: () => flag('szp2') });
  /* 前兆三　堤上的人（港口，奪回之後）——伊莎貝拉從碼頭那頭走過來，到了才講話 */
  FREE.push({ id: 'szp3', map: 'G06', when: () => !F().szp3 && DN('hw8'), near: 'ay', r: 170, label: '堤上的女孩',
    cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1230, 620], face: 1 }],
    beats: (C, m) => [{ say: L(...G.LN('szp3.1'),
        () => (F().szp1 || F().szp2) ? 鳶('啊，蒼真。') : 鳶('……你是兩岸城那個神社的劍士吧？大家都在說你。'), ...G.LN('szp3.2'),
        X('那妳怎麼在這裡？這裡離兩岸城很遠。'), ...G.LN('szp3.3')) },
      { fn: () => { HW().add('n_ep_isabella', 1560, 600, '伊莎貝拉', {}).then(n => { if (!n) return; n.sz = 1; m.C.is = n; m.ns.push(n); npcGo(n, 1300, 615, 1.8); }); }, wait: 10 },
      { until: () => m.C.is && !m.C.is.march && (settle(m.C.is), true), late: () => { const n = m.C.is; if (n) { n.x = 1300; n.y = 615; n.march = 0; settle(n); } }, wait: 420 },
      { fn: () => faceTo(m.C.is, C.ay), say: L(...G.LN('szp3.4')) },
      { fn: () => bye(m.C.is, 1), wait: 50 },
      { say: L(...G.LN('szp3.5'), X('蒼真……'), ...G.LN('szp3.6')) }],
    done: () => flag('szp3') });
  /* 終章還沒開：港口的阿鳶每次只說一句 */
  FREE.push({ id: 'szp3w', map: 'G06', when: () => F().szp3 && !F().sz_open, near: 'ay', r: 120, label: '阿鳶', repeat: 1, walkIn: 1,
    cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1230, 620], face: 1 }], beats: () => [{ say: G.LN('szp3w.1') }] });

  /* ======================= 四、序章（任務 sz_pre） ======================= */
  const fn = (map, text, spec) => ({ t: 'fn', map, text, run: (q, done) => ST.stage(spec, done) });
  const SCN = (q, done, run, o) => (G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done()), OB2 = n => 'a/p/objs/' + n + '.webp', HK9 = G.FN.hhAt;
  Q.add({ id: 'sz_pre', ch: 17, main: true, title: '海的那邊', desc: '阿鳶要出海，去找刻著同樣花紋的地方。', reward: { exp: 1200, gold: 800 }, need: () => !!(F().sz_open && F().szp3),
    steps: [
      /* 第一場　出海的理由 */
      fn('G06', '港口：碼頭邊圍了一群人', { near: 'ay', r: 190, label: '碼頭邊的人群',
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1150, 640], face: 1 }, { k: 'is', u: 'n_ep_isabella', name: '伊莎貝拉', at: [1300, 630], face: -1 }, { k: 'yo', u: 'n_gd_magistrate', name: '與力', at: [1000, 650], face: 1 }],
        beats: C => [{ say: L(...G.LN('sz_pre.1'), X('青銅……的鏽？'), ...G.LN('sz_pre.2'),
            X('大陸的戰神。他被打倒的時候，也是化成青銅色的鏽。'), () => { const id = team()[0]; return id && F().ts_chiyou ? say(PN[id], '那傢伙最後在笑。……原來不是因為輸得甘心。') : null; },
            ...G.LN('sz_pre.3')) }],
        done: () => flag('sz_pre1') }),
      /* 第二場　去對馬（跟伊莎貝拉說） */
      fn('G06', '港口：請伊莎貝拉開船去對馬', { near: 'is', r: 130, label: '伊莎貝拉', walkIn: 0,
        cast: [{ k: 'is', u: 'n_ep_isabella', name: '伊莎貝拉', at: [1300, 630], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [1180, 650], face: 1 }],
        beats: () => [{ say: [...G.LN('sz_pre.4'), go('T01', [780, 570])] }] }),
      /* 船上 → 對馬・小茂田海灘 */
      fn('T01', '對馬：往金田城跡', { cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 560], face: -1 }], near: null,
        beats: () => [{ say: L(...G.LN('sz_pre.5'), X('從島上來的？'), ...G.LN('sz_pre.6')) }] }),
      /* 第二場　霧裡的鏽（金田城跡） */
      fn('T03', '金田城跡：石壘下顏色比較深的地面', { near: 'ay', r: 160, label: '阿鳶',
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [860, 620], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz_pre.7'), () => F().ts_chiyou && team()[0] ? say(PN[team()[0]], '上次來，這裡什麼都看不見。') : null,
            ...G.LN('sz_pre.8'), X('霧……又來了？')) },
          { fn: () => { const gx = C.ay.x + 125, gy = C.ay.y - 14, o = Q.stand({ anim: 'b_ts_chiyou', hk: 1.15, nat: 1, name: '影子' }, gx, gy, m); if (o) { o.szGhost = 1; m.C.gh = o; } G.CAMFOCUS = { x: gx - 50, y: gy - 48, until: G.t + 900 }; SC.shake = 4; }, wait: 20 },
          { until: () => okO(m.C.gh), wait: 300 },
          { say: L(...G.LN('sz_pre.9')) },
          { fn: () => { const o = m.C.gh; if (o) { G.NPC = G.NPC.filter(x => x !== o); delete m.C.gh; } try { G.YSK.ELFX.go(H, 'dark_wave', C.ay.x + 125, C.ay.y - 14, { g: 1 }, 50); } catch (e) {} G.CAMFOCUS = null; }, wait: 50 },
          { say: L(...G.LN('sz_pre.10'), X('牠說了「盤古」。'), ...G.LN('sz_pre.11'),
            X('……我只在神社的舊書裡看過。大陸的傳說，最早最早的神，用一把斧頭把天和地分開。'), ...G.LN('sz_pre.12'),
            P('enno', '牠剛才沒有要打。牠只是想確定一件事。'), P('yorimitsu', '戰神低頭看人，我第一次見到。'), P('ibaraki', '那傢伙不是被打散了嗎？散了還能出來看人，代表本體根本不在這裡。'), P('kuzuha', '這鏽只是一縷殘念……真正的東西，在海的那一邊。'),
            ...G.LN('sz_pre.13'), X('出雲的陰陽師。全日本最懂這種東西的人。')) },
          { fn: () => G.UI.toast('取得　青銅的鏽'), wait: 10 }],
        done: () => flag('sz_pre_ts') }),
      /* 第三場　開天的形狀（出雲大社最深處） */
      fn('D_IZUMO_04', '出雲大社最深處：把鏽給晴明看', { near: 'se', r: 170, label: '安倍晴明',
        cast: [{ k: 'se', who: '安倍晴明', at: [756, 560] }, { k: 'ay', u: U_AY, name: '阿鳶', at: [600, 600], face: 1 }],
        beats: () => [{ say: L(...G.LN('sz_pre.14'),
            { do: () => { if (G.SZFX) G.SZFX.cue('waterDeep'); } }, ...G.LN('sz_pre.15'), X('晴明大人？'), ...G.LN('sz_pre.16'), P('shiro', '找她做什麼？'),
            ...G.LN('sz_pre.17'), X('晴明大人不一起去嗎？'),
            ...G.LN('sz_pre.18'), P('enno', '你只是懶得坐船吧。'), () => team().includes('enno') ? say('seimei', '……小角，妳說話還是這麼直。') : null) }],
        done: () => flag('sz_pre_seimei') }),
      /* 第四場　出航準備：接委託 */
      fn('G06', '港口：回報與力', { near: 'yo', r: 170, label: '與力',
        cast: [{ k: 'yo', u: 'n_gd_magistrate', name: '與力', at: [1000, 650], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [1120, 650], face: -1 }],
        beats: () => [{ say: L(...G.LN('sz_pre.19')) }] }),
      /* r3.796.0：被攔下的漁船擱在岸邊，海妖從水裡爬上來撞船——清完這一群（含攔船的海妖）才算保住（356 ritual 守護＋一波清完，船用 G01_boat 圖） */
      { t: 'fn', map: 'G07', at: [980, 660], text: '海岸：清除攔船的怪物', run: (q, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.ritual({ map: 'G07', p: [980, 640], prop: { k: 'szboat', src: 'a/gd/props/G01_boat.webp', wk: 2.6, base: 0.85 }, caster: false, guard: 1, wave: { foes: ['gd_sea_wyrmling', 'gd_draugr'], n: 8, elite: 1 }, hitDmg: 3, dist: 340,
          sigil: false, aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.3, sfx: ['b_kappa', 'kappataisho_water_splash', undefined, 1.2],
          title: '清除攔船的怪物', sub: '三艘漁船就是被牠們攔下的', barLabel: '漁船', failTitle: '漁船被撞碎了', doneTitle: '外海清乾淨了', lines: { hit: { who: 'shiro', text: '船身被撞了！' }, near: '海妖撲向漁船了！' } }, done); } },
      /* 清完外海 → 收完糧（太吉推著米車走進港口，走到了才講話） */
      fn('G06', '港口：回報與力', { near: 'yo', r: 170, label: '與力',
        cast: [{ k: 'yo', u: 'n_gd_magistrate', name: '與力', at: [1000, 650], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [1120, 650], face: -1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz_pre.20')) },
          { fn: () => { HW().add('n_t_human_carrier', 140, 660, '挑夫太吉', {}).then(n => { if (!n) return; n.sz = 1; m.C.ta = n; m.ns.push(n); npcGo(n, 1060, 670, 2.2); }); }, wait: 10 },
          { until: () => m.C.ta && !m.C.ta.march && (settle(m.C.ta), true), late: () => { const n = m.C.ta; if (n) { n.x = 1060; n.y = 670; n.march = 0; settle(n); } }, wait: 600 },
          { fn: () => { faceTo(m.C.ta, C.ay); faceTo(C.ay, m.C.ta); }, say: L(...G.LN('sz_pre.21')) },
          { fn: () => bye(m.C.ta, -1), wait: 30 }],
        done: () => flag('sz_pre_quest') }),
      /* 第五場　往西的海（碼頭 → 船上 → 琅琊港） */
      fn('G06', '港口：跟伊莎貝拉說要出航', { near: 'is', r: 170, label: '伊莎貝拉',
        cast: [{ k: 'is', u: 'n_ep_isabella', name: '伊莎貝拉', at: [1300, 630], face: -1 }, { k: 'yo', u: 'n_gd_magistrate', name: '與力', at: [1060, 650], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [1180, 650], face: 1 }],
        beats: () => [{ say: L(...G.LN('sz_pre.22'), P('shiro', '神社那邊，我跟時雨說好了。有事他會想辦法傳話。'), P('kuzuha', '狐火在海上不太亮……不過，夜裡還是能幫你們照路。'), P('ibaraki', '大陸的鬼，不知道打起來怎麼樣。'),
            P('hayate', '風是往西吹的。好兆頭。'), P('shion', '這片海我熟。再過去……我也是第一次。'), P('yorimitsu', '遠征之前，刀要先磨。……已經磨好了。'), P('enno', '前鬼說要帶便當。後鬼說他上次把便當吃了。……我兩個都帶。'),
            P('takemikazuchi', '雷雲也跟著往西走了。看來那邊的天，也不太平靜。'), go('G08', [766, 560])) }] }),
      fn('G08', '船上：西邊的海', { near: null,
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 540], face: 1 }, { k: 'is', u: 'n_ep_isabella', name: '伊莎貝拉', at: [620, 560], face: 1 }],
        beats: () => [{ say: L(...G.LN('sz_pre.23'), go('SZ01', [1300, 470])) }] }),
      fn('SZ01', '琅琊港', { near: null,
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1180, 480], face: -1 }, { k: 'is', u: 'n_ep_isabella', name: '伊莎貝拉', at: [1420, 440], face: -1 }],
        beats: () => [{ say: L(...G.LN('sz_pre.24'), X('蒼真，這裡就是……'), ...G.LN('sz_pre.25')) }],
        keep: ['ay', 'is'], done: () => flag('sz_pre_done') })] });

  /* ======================= 五、第一段　琅琊港（任務 sz1、sz1_dock） ======================= */
  const ISA1 = { k: 'is', u: 'n_ep_isabella', name: '伊莎貝拉', at: [1420, 440], face: -1 };
  Q.add({ id: 'sz1', ch: 17, main: true, after: 'sz_pre', title: '到天京的路引', desc: '要往天京，得有本地人擔保才能辦路引。', reward: { exp: 1500, gold: 1000 },
    steps: [
      fn('SZ01', '琅琊港：港口官員要看文書', { near: 'of', r: 180, label: '港口官員',
        cast: [{ k: 'of', u: 'n_sz_port_official', name: '港口官員', at: [1060, 470], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [1180, 480], face: -1 }, ISA1],
        beats: C => [{ say: L(...G.LN('sz1.1'), X('那要怎麼樣才能往裡面走？'),
            ...G.LN('sz1.2')) }],
        done: () => flag('sz1_land') }),
      fn('SZ01', '琅琊港：找船行老闆擔保', { near: 'ow', r: 170, label: '船行老闆',
        cast: [{ k: 'ow', u: 'n_sz_ship_owner', name: '船行老闆', at: [560, 470], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [700, 500], face: -1 }],
        beats: () => [{ say: L(...G.LN('sz1.3'),
            X('叫聲像嬰兒、頭上有角的鳥……'), P('kuzuha', '是蠱雕。很老的書上有寫，牠會吃人。'), ...G.LN('sz1.4')) }],
        done: () => flag('sz1_owner') }),
      fn('SZ02', '港外海岸：別往哭聲那邊靠', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [260, 640], face: 1 }],
        beats: () => [{ say: L(...G.LN('sz1.5'), X('……真的像小孩子在哭。'), ...G.LN('sz1.6')) }],
        keep: ['ay'] }),
      { t: 'kill', map: 'SZ02', at: [900, 640], text: '港外海岸：擊退蠱雕', n: 7, foes: ['sz_gudiao'] },
      fn('SZ02', '港外海岸：礁石頂上的大蠱雕', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [700, 640], face: 1 }], keep: ['ay'],
        beats: () => [{ say: L(P('hayate', '牠們在礁石後面繞。風一停，就會撲下來。'), P('shion', '海裡也有……不對，那不是魚。是牠們丟下去的東西。'),
          ...G.LN('sz1.7'), X('蒼真，摀住耳朵——！')) }] }),
      { t: 'kill', map: 'SZ02', at: [1000, 620], text: '港外海岸：打倒大蠱雕', n: 5, foes: ['sz_gudiao'], elite: '大蠱雕', eliteT: 'sz_gudiao', eliteR: 1.45, eliteSub: '哭聲變成很多個孩子一起哭' },
      fn('SZ02', '港外海岸：礁石後面的岩洞', { near: 'ay', r: 190, label: '阿鳶',
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1240, 560], face: 1 }, { k: 'w1', u: 'n_sz_folk_dockman', name: '船工', at: [1420, 540], face: -1 }, { k: 'w2', u: 'n_sz_folk_dockman', name: '船工', at: [1470, 575], face: -1 }, { k: 'w3', u: 'n_sz_folk_dockman', name: '船工', at: [1390, 600], face: -1 }],
        beats: C => [{ say: L(...G.LN('sz1.8')) },
          { fn: () => { for (const k of ['w1', 'w2', 'w3']) bye(C[k], -1); }, wait: 40 }] }),
      fn('SZ02', '港外海岸：岸邊面向大海的石頭', { near: 'ay', r: 160, label: '望海石',
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [612, 502], face: -1 }],
        beats: () => [{ say: L(...G.LN('sz1.9'), X('這裡也有……'), ...G.LN('sz1.10'), P('kuzuha', '這塊石頭，是用來等人的。面向大海立著，等船回來。'), P('enno', '刻這個的人，大概也在等誰吧。'),
            ...G.LN('sz1.11')) }],
        done: () => flag('sz1_coast') }),
      fn('SZ01', '琅琊港：回船行', { near: 'ow', r: 190, label: '船行老闆',
        cast: [{ k: 'ow', u: 'n_sz_ship_owner', name: '船行老闆', at: [600, 470], face: 1 }, { k: 'of', u: 'n_sz_port_official', name: '港口官員', at: [820, 470], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [720, 510], face: -1 },
          { k: 'w1', u: 'n_sz_folk_dockman', name: '船工', at: [470, 500], face: 1 }, { k: 'dr', u: 'n_sz_folk_driver', name: '驛站車夫', at: [980, 500], face: -1 }],
        beats: () => [{ say: L(...G.LN('sz1.12'), P('ibaraki', '山賊？正好，手癢了。')) },
          { fn: () => { flag('sz1_pass'); delete SC.lock.east; G.UI.toast('取得　天京路引'); }, wait: 30 },
          /* 第六場　夥伴心事「第一次出國」（同一晚） */
          { say: L(...G.LN('sz1.13'),
            () => xueHere() ? G.LN('sz1.14')
              : G.LN('sz1.15'),
            P('shiro', '海的味道不一樣。這裡的海比較鹹，也比較老。'), P('kuzuha', '狐族的老人說過，狐狸的祖先是從這片大陸過海去的。……我好像回到了一個從沒來過的家。'),
            P('ibaraki', '這裡的酒太淡了。……不過那個碼頭工頭，我喜歡。'), P('hayate', '這裡的風很大，帶著沙子。從很遠的地方吹過來的。'), P('shion', '海的另一邊，有我們的神社。這樣想，就不覺得遠了。'),
            P('yorimitsu', '刀在異國也是刀。……只是，我們在這裡斬的，是別人的鬼。要小心不要斬錯。'), P('enno', '前鬼想留在這裡開包子店。後鬼說他會把包子全吃掉。……今天也很吵。'),
            P('takemikazuchi', '雷在這裡的天上，聲音比較沉。這片土地的神，比我們老很多。')) }],
        done: () => flag('sz_heart_1') })] });
  /* 第三場　碼頭工頭（拿到入港許可後，任何時候） */
  Q.add({ id: 'sz1_dock', ch: 17, title: '斷掉的木架', desc: '碼頭的吊貨木架斷了，貨卡在船板上。', reward: { exp: 400, gold: 300 }, need: () => !!F().sz1_land,
    steps: [fn('SZ01', '琅琊港：碼頭工頭在發脾氣', { near: 'fo', r: 170, label: '碼頭工頭',
      cast: [{ k: 'fo', u: 'n_sz_dock_foreman', name: '碼頭工頭', at: [1240, 520], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [1100, 540], face: 1 }, { k: 'd1', u: 'n_sz_folk_dockman', name: '碼頭挑夫', at: [1330, 470], face: -1 }, { k: 'd2', u: 'n_sz_folk_dockman', name: '碼頭挑夫', at: [1380, 500], face: -1 }],
      beats: C => [{ say: L(...G.LN('sz1_dock.1')) },
        { fn: () => pose(C.ay, 'lift'), wait: 70 },
        { say: L(...G.LN('sz1_dock.2')) }],
      done: () => flag('sz1_dock') })] });

  /* ======================= 五之二、第二段　天京外圍（任務 sz2） ======================= */
  const 洛 = t => say('luo_qianji', t);
  const 昭 = t => say('sz_zhaoning', t), 吏 = t => say('sz_clerk', t), 裴 = t => say('pei_wenzheng', t);
  const U_LUO = 'n_sz_luo_qianji', U_ZN = STAND_IN.zhaoning.u;
  /* 洛千機協戰：地圖友軍（不會倒，跟著打最近的敵人） */
  const LUO = { a: null };
  function luoJoin(x, y) { const M = G.MALLY; if (!M || (LUO.a && M.list.includes(LUO.a))) return; const s9 = G.SEEN && G.SEEN('洛千機', 60); if (s9) { x = s9.x; y = s9.y; M.take('洛千機'); for (const n of G.NPC.filter(n => n.name === '洛千機' && n.amb && n.sz && !n._szM)) AMB().remove(n); } const lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1));
    LUO.a = M.spawn({ map: SC.id, x, y, u: U_LUO, lv, hpK: 6, atkK: 2.2, leash: G.HERO_H * 12, name: '洛千機', hk: 0.96, cl: { idle: 'idle', walk: 'run', attack: 'atk1', hurt: 'hurt' },
      hfx: (s) => { const q = ['atk1', 'atk2', 'atk3', 'skill1']; s.cl.attack = q[(q.indexOf(s.cl.attack) + 1) % q.length]; } }); }
  function luoDrop() { const M = G.MALLY, a = LUO.a; LUO.a = null; if (M && a) { const i = M.list.indexOf(a); if (i >= 0) M.list.splice(i, 1); } }
  G.SZSTORY = Object.assign(G.SZSTORY || {}, { luoDrop, scene: () => !!(ST.cur && !ST.cur.dead && ST.cur.id === SC.id), cur: () => ST.cur });   /* r3.798.0：scene()＝這張圖正在演終章劇情（外傳場景自己畫的人物先收起來，不重複） */
  /* 神州的山賊：一般山賊圖還沒到，先用二當家的圖，名牌寫「山賊」 */
  (function rn() { const sp0 = G.spawnOni; if (!sp0) return G.WAIT(rn, 80); G.spawnOni = function () { const e = sp0.apply(this, arguments); if (e && e.type === 'sz_bandit_second' && /^SZ0[3-7]$/.test(SC.id) && !e.boss) e.name = '山賊'; return e; }; })();
  Q.add({ id: 'sz2', ch: 17, main: true, after: 'sz1', title: '天京的城門', desc: '拿著路引，沿官道往天京走。', reward: { exp: 1800, gold: 1200 },
    steps: [
      fn('SZ03', '天京外圍官道：跟車夫一起走', { near: null, cast: [{ k: 'dr', u: 'n_sz_folk_driver', name: '驛站車夫', at: [300, 640], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [220, 660], face: 1 }], keep: ['ay'],
        beats: () => [{ say: L(...G.LN('sz2.1'), X('那還要走？'), ...G.LN('sz2.2')) }],
        done: () => { F().sz_cart = 1; G.SAVE.markDirty(); } }),
      fn('SZ03', '天京外圍官道：路邊翻倒的貨車', { near: 'cb', r: 200, label: '抱著頭的商人',
        cast: [{ k: 'cb', u: 'n_sz_caravan_boss', name: '商隊老闆', at: [1050, 630], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [900, 650], face: 1 }], keep: ['ay', 'cb'],
        beats: C => [{ fn: () => pose(C.cb, 'panic'), say: L(...G.LN('sz2.3')) }] }),
      { t: 'kill', map: 'SZ03', at: [1000, 640], text: '官道：擊退山賊', n: 6, foes: ['sz_bandit_second'] },
      fn('SZ03', '官道：山賊叫了後面的人', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 650], face: 1 }, { k: 'cb', u: 'n_sz_caravan_boss', name: '商隊老闆', at: [1050, 630], face: -1 }], keep: ['ay', 'cb'],
        beats: (C, m) => [{ say: L(...G.LN('sz2.4'), { do: () => { if (G.SZFX) G.SZFX.cue('bandit2'); } }, ...G.LN('sz2.5')) },
          { fn: () => { HW().add(U_LUO, 1380, 470, '洛千機', {}).then(n => { if (!n) return; n.sz = 1; m.C.lu = n; m.ns.push(n); npcGo(n, 1120, 600, 2.6); }); }, wait: 10 },
          { until: () => m.C.lu && !m.C.lu.march && (settle(m.C.lu), true), late: () => { const n = m.C.lu; if (n) { n.x = 1120; n.y = 600; n.march = 0; settle(n); } }, wait: 420 },
          { fn: () => faceTo(m.C.lu, H), say: L(...G.LN('sz2.6')) },
          { fn: () => pose(m.C.lu, 'skill1'), wait: 50 },
          { say: L(...G.LN('sz2.7')) },
          { fn: () => { const n = m.C.lu; if (n) { luoJoin(n.x, n.y); AMB().remove(n); delete m.C.lu; } }, wait: 5 }] }),
      { t: 'kill', map: 'SZ03', at: [1050, 630], text: '官道：和洛千機一起擊退山賊', n: 10, foes: ['sz_bandit_second'] },
      fn('SZ03', '官道：山賊逃回林子裡', { near: null,
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 650], face: 1 }, { k: 'cb', u: 'n_sz_caravan_boss', name: '商隊老闆', at: [1050, 630], face: -1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1130, 620], face: -1 }], keep: ['ay', 'lu'],
        beats: C => [{ fn: () => luoDrop(), say: L(...G.LN('sz2.8'), X('謝謝你幫忙。'), ...G.LN('sz2.9')) },
          { fn: () => { pose(C.ay, 'lift'); }, wait: 60 },
          { fn: () => { delete F().sz_cart; G.SAVE.markDirty(); }, say: L(...G.LN('sz2.10'), P('ibaraki', '（小聲）這傢伙，打架的時候一直在笑。'), P('kuzuha', '（小聲）笑得很好看……所以才要小心。'), ...G.LN('sz2.11')) }],
        done: () => flag('sz2_road') }),
      fn('SZ04', '天京外圍城鎮：茶館', { near: 'te', r: 190, label: '茶館老闆',
        cast: [{ k: 'te', u: 'n_sz_teahouse_owner', name: '茶館老闆', at: [700, 520], face: 1 }, { k: 'st', u: 'n_sz_folk_storyteller', name: '說書人', at: [560, 520], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [860, 540], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [800, 560], face: -1 }], keep: ['lu', 'ay'],
        beats: C => [{ fn: () => pose(C.te, 'pour'), say: L(...G.LN('sz2.12')) },
          { fn: () => pose(C.st, 'tell'), say: L(...G.LN('sz2.13'),
            () => F().ts_chariot && team()[0] ? say(PN[team()[0]], '……指南車。') : null, () => F().ts_chariot ? 蒼('（低聲）我們在對馬修過一輛。') : null,
            ...G.LN('sz2.14'), X('阿鳶？'),
            ...G.LN('sz2.15'), X('那是什麼？'), ...G.LN('sz2.16')) }] }),
      fn('SZ04', '天京外圍城鎮：藥鋪', { near: 'he', r: 170, label: '藥師',
        cast: [{ k: 'he', u: 'n_sz_folk_herbalist', name: '藥師', at: [1180, 540], face: -1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1080, 560], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [1000, 570], face: 1 }], keep: ['lu', 'ay'],
        beats: C => [{ fn: () => pose(C.he, 'weigh'), say: L(...G.LN('sz2.17')) }],
        done: () => flag('sz2_town') }),
      fn('SZ04', '天京城門：守門官要查路引', { near: 'go', r: 200, label: '守門官',
        cast: [{ k: 'go', u: 'n_sz_gate_officer', name: '守門官', at: [1360, 540], face: -1 }, { k: 'zn', u: U_ZN, name: '灰斗篷的少女', at: [1180, 560], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1120, 580], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [1240, 590], face: 1 }], keep: ['lu', 'ay', 'zn'],
        beats: (C, m) => [{ fn: () => pose(C.go, 'check'), say: L(...G.LN('sz2.18')) },
          { fn: () => { faceTo(C.zn, C.go); npcGo(C.zn, 1290, 560, 1.6); }, wait: 10 }, { until: () => !C.zn.march && (settle(C.zn), true), late: () => { C.zn.x = 1290; C.zn.march = 0; settle(C.zn); }, wait: 240 },
          { say: L(...G.LN('sz2.19')) },
          { fn: () => faceTo(C.zn, H), say: L(...G.LN('sz2.20')) },
          { fn: () => { HW().add('n_sz_clerk', 1415, 500, '書吏', {}).then(n => { if (!n) return; n.sz = 1; m.C.cl = n; m.ns.push(n); npcGo(n, 1340, 580, 2.6); }); }, wait: 10 },
          { until: () => m.C.cl && !m.C.cl.march && (settle(m.C.cl), true), late: () => { const n = m.C.cl; if (n) { n.x = 1340; n.y = 580; n.march = 0; settle(n); } }, wait: 360 },
          { fn: () => { C.zn.name = '昭寧公主'; faceTo(m.C.cl, C.zn); }, say: L(...G.LN('sz2.21')) }],   /* 她報上名字：換成本人的名字（原本另外又走來一位公主） */
        done: () => { flag('sz2_gate'); if (SC.lock) delete SC.lock.gate; } }),
      fn('SZ05', '天京城內：裴文正交代黑虎寨', { near: 'pe', r: 200, label: '裴文正',
        cast: [{ k: 'pe', u: 'n_sz_pei_wenzheng', name: '裴文正', at: [860, 600], face: -1 }, { k: 'zn', u: U_ZN, name: '昭寧公主', at: [760, 610], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [600, 640], face: 1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [680, 650], face: 1 }], keep: ['lu'],
        beats: () => [{ say: L(...G.LN('sz2.22'), X('……像被什麼附身了。'),
            ...G.LN('sz2.23')) }],
        done: () => { flag('sz2_quest'); flag('sz_promise_lib'); } }),
      fn('SZ05', '天京城內：夜裡，洛千機在屋頂上', { near: 'lu', r: 170, label: '洛千機',
        cast: [{ k: 'lu', u: U_LUO, name: '洛千機', at: [1250, 560], face: -1 }],
        beats: () => [{ say: L(...G.LN('sz2.24')) },
          { fn: () => flag('sz2_roof'), say: L(...G.LN('sz2.25'),
            () => xueHere() ? G.LN('sz2.26')
              : G.LN('sz2.27'),
            P('shiro', '皇城的屋頂上有好多石獸。牠們晚上不會動吧？……我只是問問。'), P('kuzuha', '這裡的狐狸，住在書肆的閣樓上，聽說會偷看書。我想去拜訪。'), P('ibaraki', '城這麼大，打起來一定很難守。……我只是想想。'),
            P('hayate', '皇城上空的風是繞著走的。有人在這座城底下畫了什麼東西。……說不上來。'), P('shion', '天京沒有海。我有點不習慣。'), P('yorimitsu', '天子腳下的兵，卻剿不了山賊。……這不是兵的錯。'),
            P('enno', '前鬼在書肆偷看了一本畫冊，被老闆追了三條街。後鬼說他活該。'), P('takemikazuchi', '這座城的天，太亮了。燈火遮住了星星。')) }],
        done: () => flag('sz_heart_2') })] });

  /* ======================= 五之三、第三段　天京山脈（任務 sz3；台詞稿 2026-12-16_0550_SZ_CH3_MOUNTAIN_SCRIPT_v1） ======================= */
  const 二 = t => say('sz_bandit_second', t), 屠 = t => say('sz_tu_gang', t);
  /* 頭目步驟（同 225）：進圖後開打，打贏才往下 */
  const bossStep = (map, id, text, at) => ({ t: 'fn', map, text, run(q, done) { const B = G.BOSS, D = B && B.DEF[id]; if (!D) { done(); return; }
      Promise.resolve(B.load(id)).then(() => G.ASSET.enemies(D.foes || [])).then(() => { if (SC.id !== map) return; const c = (SC.def.nodes && SC.def.nodes.center) || [G.H.x, G.H.y], p = at || [c[0] + 180, c[1]];
        B.start(id, { x: p[0], y: p[1], lv: Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1) + 2), onWin: () => G.STORY.later(30, done) }); }); } });
  /* 洛千機協戰：從站位的人換成地圖友軍（打完下一段再站回來） */
  const luoFight = (m, k) => ({ fn: () => { const n = m.C[k || 'lu']; if (n) { luoJoin(n.x, n.y); AMB().remove(n); delete m.C[k || 'lu']; } }, wait: 5 });
  /* r3.866.0：洞要塌了（一直跑的地圖，規則在 356）：往左跑到洞口；後面一路塌過來，青銅人偶在追 */
  const boulder = (S, x, y, k) => G.QSTAGE.rockHit(['150,128,100', '176,156,126'])(S, x, y, k);
  (G.RUNMAPS = G.RUNMAPS || {}).Q_run_cave = { name: '崩塌的地宮', dir: -1, from: 'SZ09', hpK: 0.42, band: [540, 830], seq: ['e', 'b', 'a', 'b', 'a', 'b', 'a', 'b', 'a'], cam: { yt: 412, yb: 840, k: 420, sq: 0.8 }, out: '#f3efe6', units: ['x2_core'], lamps: [[70, 560, 8, 0.8], [30, 640, 6, 0.8]],
    rk: [['a/p/objs/run_rock_cave1.webp', 168], ['a/p/objs/run_rock_cave2.webp', 118, 0.9]], rocks: [[1300, 610, 1], [1850, 790, 2], [2400, 700, 1], [2950, 600, 1], [3400, 800, 2], [5150, 630, 1], [5650, 790, 1], [6150, 600, 2], [6650, 720, 1], [7200, 800, 1], [7700, 620, 1], [8250, 720, 2], [10200, 780, 1], [10700, 620, 1], [11200, 710, 1], [11700, 800, 2], [12200, 610, 1], [12750, 740, 1], [13300, 640, 1]],
    gates: [[4400, ['sz_jiguan_guard', 'sz_jiguan_guard', 'sz_jiguan_guard']], [9300, ['sz_jiguan_guard', 'sz_jiguan_guard', 'sz_jiguan_guard', 'sz_jiguan_guard']]], cpt: [420, 3500, 4500, 8400, 9400],
    chase: { cl: ['#43372a', '#54452f', '#30271d', '#6a583e', '#221b14'], ev: 9, pack: { k: 1.1, L: [['sz_jiguan_guard', 80, 0], ['sz_jiguan_guard', 220, 60], ['sz_jiguan_guard', 150, 140]] },
      amb: (S, x, y, g) => { const k = HK9(y); S.fx('x2_core', 'fx_debris', { x, y: y - k * 0.3, size: k * 0.95, by: 'w', tpf: 4, tint: '150,128,100' }); if (!g && S.t % 27 === 0) SC.shake = Math.max(SC.shake || 0, 2.5); },
      grab: (S, x, y, n, r) => { for (let i = 0; i < Math.min(4, n); i++) { const x1 = x + (Math.random() - 0.5) * r * 1.6, y1 = y + (Math.random() - 0.5) * r * 0.5; S.fx('x2_core', 'fx_debris', { x: x1, y: y1 - HK9(y1) * 0.5, size: HK9(y1) * 1.8, by: 'w', tpf: 3, delay: i * 5, tint: '150,128,100' }); } } },
    wall: { pet: 'sz_jiguan_guard', k: 1.12 }, fall: { kind: 'drop', im: 'a/p/objs/run_rock_cave1.webp', w: 150, hit: boulder },
    mates: [{ id: 'ay', u: U_AY, name: '阿鳶', bk: 84, dy: 14 }], fell: ['ay', '蒼真！起來！洞要塌了！'], start: ['快跑！', '往左，洞口的方向'], shut: ['人偶擋住了路', '打倒前面的人偶'], go: ['讓開了！', '快跑！後面又塌了'], bar: ['離洞口還有 # 步', '擋路的人偶還有 # 個'],
    talk: [[1800, ['ay', '後面的路沒了！全塌下來了！'], ['soma', '別看後面，看腳下！']], [6200, ['ay', '那些人偶……還在追！'], ['soma', '牠們不會累。我們不能停。']], [11600, ['ay', '有風！前面有風！'], ['soma', '看到光了，再撐一下！']]] };
  Q.add({ id: 'sz3', ch: 17, main: true, after: 'sz2', title: '黑虎寨', desc: '跟著洛千機，從沒人守的小路上山。', reward: { exp: 2400, gold: 1600 }, mig: { v: 1, m: Array.from({ length: 40 }, (_, i) => i < 20 ? i : i + 2) },
    steps: [
      /* 第一場　沒人守的小路 */
      fn('SZ06', '天京山道：洛千機帶路', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [260, 660], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [380, 630], face: -1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz3.1'), X('你怎麼知道後門？'), ...G.LN('sz3.2'), P('kuzuha', '肥遺……書上說，牠一出現就會大旱。'), ...G.LN('sz3.3')) }, luoFight(m)],
        done: () => flag('sz3_path') }),
      /* 挑水的挑夫：肥遺爬過的地方，水全乾了 */
      { t: 'fn', map: 'SZ06', at: [800, 640], text: '天京山道：幫挑水的人趕走肥遺', run: (q, done) => SCN(q, done, S => { S.here('洛千機', '挑夫'); const M = [[700, 640], [770, 700], [850, 650]].map(([x, y], i) => { S.prop(OB2('obj_mine_bucket'), x + 34, y + 4, { wk: 0.3 }); return S.who(['n_sz_folk_dockman', 'n_sz_folk_drinker', 'n_sz_folk_dockman'][i], '挑夫', x, y, { pid: 'porter_man', face: -1 }); });
          S.pt('m', 760, 690, '挑夫', () => { S.rm('m'); S.say(G.LN('sz3.4'), () => S.fight('肥遺', [{ t: ['sz_feiyi'], n: 4 }], () => { let i = 0; const f = S.every(() => { if (++i % 12 === 0) S.fx('b_kappa', 'kappataisho_water_splash', { x: 560 + Math.random() * 520, y: 480 + Math.random() * 20, size: HK9(490) * 0.9, by: 'w', anc: 'b', tpf: 4, a: 0.9 }); });
              S.later(40, () => S.say(G.LN('sz3.5'), () => { S.off(f); S.end(); })); })); }, { obj: null, free: 1, kind: 'talk' }); }) },
      /* 第二場　黑虎寨 */
      fn('SZ07', '黑虎寨：從後門進去', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [280, 660], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [380, 630], face: 1 }],
        beats: (C, m) => [{ fn: () => luoDrop(), say: L(...G.LN('sz3.6'), P('ibaraki', '血的味道。不是人的。是野獸。'),
            ...G.LN('sz3.7')) }, luoFight(m)] }),
      { t: 'kill', map: 'SZ07', at: [820, 640], text: '黑虎寨：打倒二當家', n: 6, foes: ['sz_bandit_second'], elite: '二當家', eliteT: 'sz_bandit_second', eliteR: 1.15, eliteSub: '黑虎寨' },
      fn('SZ07', '黑虎寨：籠子裡的人', { near: 'hf', r: 190, label: '木籠',
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [980, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [880, 620], face: 1 }, { k: 'hf', u: 'n_sz_hostage_f', name: '被擄的姑娘', at: [1220, 600], face: -1 }, { k: 'hm', u: 'n_sz_hostage_m', name: '被擄的青年', at: [1300, 620], face: -1 }],
        keep: ['ay', 'lu'],
        beats: C => [{ fn: () => { luoDrop(); pose(C.hf, 'bound'); pose(C.hm, 'bound'); }, say: L(...G.LN('sz3.8')) },
          { fn: () => { pose(C.hf, 'freed'); pose(C.hm, 'freed'); }, say: L(...G.LN('sz3.9')) },
          { fn: () => { SC.shake = 8; bye(C.hf, -1); bye(C.hm, -1); }, wait: 40 }],
        done: () => flag('sz3_camp') }),
      /* 第三場　黑虎與窮奇 */
      fn('SZ07', '聚義廳前：黑虎寨主', { near: null,
        cast: [{ k: 'tg', u: 'n_sz_tu_gang', name: '屠剛', at: [1150, 560], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [900, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [820, 620], face: 1 }],
        beats: C => [{ say: L(...G.LN('sz3.10')) },
          { fn: () => { if (C.lu) { npcGo(C.lu, 960, 630, 2.6); pose(C.lu, 'guard'); } }, wait: 30 },
          { say: L(...G.LN('sz3.11')) }], keep: ['ay', 'lu'] }),
      bossStep('SZ07', 'sz_tu_gang', '聚義廳前：打倒屠剛', [1150, 600]),
      fn('SZ07', '聚義廳前：從屠剛背上撕出來的東西', { near: null,
        cast: [{ k: 'tg', u: 'n_sz_tu_gang', name: '屠剛', at: [1150, 600], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [880, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [960, 630], face: 1 }],
        beats: C => [{ fn: () => pose(C.tg, 'down'), say: L(...G.LN('sz3.12'), { do: () => { if (G.SZFX) G.SZFX.cue('qiongqi'); } }, ...G.LN('sz3.13'), X('那是……！'),
            P('kuzuha', '窮奇。四凶之一。專門吃好人、幫壞人的那隻。'), ...G.LN('sz3.14')) }, { fn: () => { SC.shake = 10; }, wait: 20 }], keep: ['ay', 'lu', 'tg'] }),
      bossStep('SZ07', 'sz_qiongqi', '聚義廳前：打倒窮奇', [1250, 600]),
      fn('SZ07', '聚義廳前：屠剛怎麼處置', { near: null,
        cast: [{ k: 'tg', u: 'n_sz_tu_gang', name: '屠剛', at: [1150, 600], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [880, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1240, 540], face: -1 }],
        beats: C => [{ fn: () => pose(C.tg, 'down'), say: L(...G.LN('sz3.15'),
            P('yorimitsu', '這個男人做的事，不能全怪那塊石頭。可是也不能全怪他。'),
            { choice: [
              { label: '殺了屠剛', then: [{ do: () => { F().sz_tugang = 'kill'; G.SAVE.markDirty(); } }, ...G.LN('sz3.16'),
                { do: () => { if (G.SZFX) G.SZFX.fall(C.tg); } }, ...G.LN('sz3.17')] },
              { label: '放了屠剛', then: [{ do: () => { F().sz_tugang = 'spare'; G.SAVE.markDirty(); } }, ...G.LN('sz3.18')] }] }) },
          { fn: () => { if (F().sz_tugang === 'spare') { C.tg.st = 'idle'; bye(C.tg, 1); } else if (C.tg) C.tg.alpha = 0.0001; }, wait: 30 }],
        done: () => flag('sz3_tiger'), keep: ['ay', 'lu'] }),
      /* 第四場　深坑 */
      fn('SZ08', '山脈洞穴：往宮殿走', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [260, 660], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [380, 630], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz3.19'), X('……你又知道？'), ...G.LN('sz3.20')) }, luoFight(m)] }),
      /* 洞裡有嬰兒在哭：過去看，或先丟一塊石頭 */
      { t: 'fn', map: 'SZ08', at: [800, 640], text: '山脈洞穴：往哭聲那邊走', run: (q, done) => SCN(q, done, S => { S.here('洛千機', '阿鳶'); const eye = [0, 1, 2, 3, 4].map(i => S.pet('sz_yayu', 1180 + (i % 3) * 90, 560 + i * 46, 0.9, { face: -1, a: 0, ph: i * 200 }));  S.lamp(() => [G.H.x, G.H.y - HK9(G.H.y) * 0.6], 2.6, 0.4);
          S.pt('c', 900, 640, '哭聲', () => { S.rm('c'); S.ask(G.LN('sz3.21'), [['過去看看', G.LN('sz3.22'), 1], ['先丟一塊石頭', G.LN('sz3.23'), 2]], v => { let a = 0; const f = S.every(() => { a += 0.04; eye.forEach(n => { n.a = Math.min(1, a); }); if (a < 1) return; S.off(f); eye.forEach(n => S.drop(n)); const fin = () => S.later(20, () => S.say(G.LN('sz3.24'), () => {  S.end(); }));
                S.fight(v === 1 ? '被猰貐圍住了' : '搶先動手', [{ t: ['sz_yayu'], n: v === 1 ? 5 : 4 }], fin); if (v === 2) { let k = 0; const g = S.every(() => { k++; for (const e of G.E) if (e.type === 'sz_yayu' && !e._st9 && !(e.delay > 0) && e.st !== 'dead') { e._st9 = 1; e.stun = Math.max(e.stun || 0, 130); } if (k > 200) S.off(g); }); } }); }); }, { obj: null, free: 1 }); }) },
      fn('SZ08', '山脈洞穴：地面塌陷', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1100, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1000, 620], face: 1 }],
        beats: C => [{ fn: () => { luoDrop(); SC.shake = 6; }, say: L(...G.LN('sz3.25')) },
          { fn: () => { npcGo(C.ay, 900, 650, 3); pose(C.lu, 'fall'); SC.shake = 10; }, wait: 10 },
          { until: () => !C.ay.march && (settle(C.ay), true), late: () => { C.ay.x = 900; C.ay.march = 0; settle(C.ay); }, wait: 240 },
          { fn: () => { if (C.lu) C.lu.alpha = 0.0001; }, say: L({ do: () => { if (G.SZFX) G.SZFX.cue('collapse'); } }, ...G.LN('sz3.26'), X('……太深了。下不去。'), P('hayate', '底下有風。很深，可是有出口。……他不一定死了。'), ...G.LN('sz3.27')) }],
        done: () => flag('sz3_fall') }),
      /* 第五場　守印的巨獸 */
      fn('SZ09', '地下宮殿入口：青銅大門', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [300, 660], face: 1 }],
        beats: () => [{ say: L(...G.LN('sz3.28'), P('enno', '這些不是神像。……是機關。有人做的。'),
            ...G.LN('sz3.29'), X('一條腿……是夔。'), P('takemikazuchi', '牠吼起來，會是雷。'),
            ...G.LN('sz3.30')) }, { fn: () => { SC.shake = 9; }, wait: 20 }], keep: ['ay'] }),
      bossStep('SZ09', 'sz_kui_king', '地下宮殿入口：打倒守護巨獸・夔王', [1150, 620]),
      fn('SZ09', '地下宮殿入口：夔王趴下了', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 640], face: 1 }],
        beats: () => [{ say: L(...G.LN('sz3.31'), X('牠在守這扇門。守了很久很久。'),
            ...G.LN('sz3.32'), P('enno', '做這個機關的人，很講道理。只要照著印的方向轉，就會開。')) }], keep: ['ay'] }),
      { t: 'look', map: 'SZ09', at: [1060, 470], label: '左邊的封印石', text: '轉正三塊封印石　1／3', lines: G.LN('sz3.33') },
      { t: 'look', map: 'SZ09', at: [1150, 470], label: '中間的封印石', text: '轉正三塊封印石　2／3', lines: G.LN('sz3.34') },
      { t: 'look', map: 'SZ09', at: [1240, 470], label: '右邊的封印石', text: '轉正三塊封印石　3／3', lines: G.LN('sz3.35') },
      fn('SZ09', '地下宮殿入口：整座山在搖', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1000, 640], face: 1 }],
        beats: C => [{ fn: () => { flag('sz_ward'); SC.shake = 14; }, say: L(...G.LN('sz3.36'), X('蒼真！洞要塌了！'),
            ...G.LN('sz3.37'),
            P('ibaraki', '那些人偶在動——！'), ...G.LN('sz3.38')) },
          { fn: () => { SC.shake = 16; }, wait: 30 }],
        done: () => { flag('sz3_quake'); } }),
      /* r3.866.0：洞塌下來，往洞口跑 */
      { t: 'fn', map: 'SZ09', text: '往洞口跑', run: (q, done) => G.QSTAGE.runTo('Q_run_cave', q, () => { done(); SC.trans = { t: 0, to: 'SZ06', at: [420, 600] }; }) },
      { t: 'cut', map: 'SZ06', lines: L(...G.LN('sz3.39')) },
      /* 第六場　被刮掉的名字 */
      fn('SZ05', '天京城內：回報地下宮殿的事', { near: 'zn', r: 210, label: '昭寧公主',
        cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [760, 610], face: 1 }, { k: 'pe', u: 'n_sz_pei_wenzheng', name: '裴文正', at: [880, 600], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [640, 650], face: 1 },
          { k: 'hf', u: 'n_sz_hostage_f', name: '被擄的姑娘', at: [420, 620], face: 1 }, { k: 'hm', u: 'n_sz_hostage_m', name: '被擄的青年', at: [340, 640], face: 1 }],
        beats: (C, m) => [{ say: L(...G.LN('sz3.40')) },
          { fn: () => { bye(C.hf, -1); bye(C.hm, -1); }, wait: 20 },
          { say: L(() => F().sz_tugang === 'spare' ? G.LN('sz3.42')
              : G.LN('sz3.43'),
            ...G.LN('sz3.41')) },
          { say: L(...G.LN('sz3.44')) },
          { fn: () => { HW().add('n_sz_clerk', 1500, 560, '書吏', {}).then(n => { if (!n) return; n.sz = 1; m.C.cl = n; m.ns.push(n); npcGo(n, 990, 620, 2.8); }); }, wait: 10 },
          { until: () => m.C.cl && !m.C.cl.march && (settle(m.C.cl), true), late: () => { const n = m.C.cl; if (n) { n.x = 990; n.y = 620; n.march = 0; settle(n); } }, wait: 360 },
          { fn: () => faceTo(m.C.cl, C.zn), say: L(...G.LN('sz3.45')) },
          { fn: () => { npcGo(C.ay, 260, 640, 3); HW().add(U_LUO, 60, 630, '洛千機', {}).then(n => { if (!n) return; n.sz = 1; m.C.lu = n; m.ns.push(n); npcGo(n, 180, 630, 2); }); }, wait: 10 },
          { until: () => m.C.lu && !m.C.lu.march && !C.ay.march && (settle(m.C.lu), settle(C.ay), true), late: () => { const n = m.C.lu; if (n) { n.x = 180; n.y = 630; n.march = 0; settle(n); } C.ay.x = 260; C.ay.march = 0; settle(C.ay); }, wait: 420 },
          { fn: () => { faceTo(C.ay, m.C.lu); faceTo(m.C.lu, C.ay); }, say: L(...G.LN('sz3.46'),
            X('長白山……很遠嗎？'), ...G.LN('sz3.47'), P('kuzuha', '（小聲）……他掉下去的時候，風是往下吹的。可是他說他往上爬了一整晚。'),
            P('hayate', '（小聲）底下有出口的。我說過。……他只是找到了而已吧。')) }],
        done: () => { flag('sz3_done'); flag('sz_lib1'); } })] });

  /* ======================= 六、往返：伊莎貝拉（序章之後常駐兩邊碼頭） ======================= */
  FREE.push({ id: 'sz_isa_g06', map: 'G06', when: () => !!F().sz_pre_done, near: 'is', r: 130, label: '伊莎貝拉', repeat: 1, walkIn: 1, cast: [{ k: 'is', u: 'n_ep_isabella', name: '伊莎貝拉', at: [1300, 630], face: -1 }],
    beats: () => [{ say: [伊('要去神州？'), { choice: [{ label: '前往琅琊港', then: [伊('好。升帆。'), go('SZ01', [1300, 470])] }, { label: '再等一下', then: [伊('想好了再來。')] }] }] }] });
  FREE.push({ id: 'sz_isa_sz01', map: 'SZ01', when: () => !!F().sz1_land, near: 'is', r: 130, label: '伊莎貝拉', repeat: 1, walkIn: 1, cast: [ISA1],
    beats: () => [{ say: [...G.LN('sz_isa_sz01.1'), { choice: [{ label: '回兩岸城的港口', then: [...G.LN('sz_isa_sz01.2'), go('G06', [1250, 640])] }, { label: '再待一下', then: G.LN('sz_isa_sz01.3') }] }] }] });

  G.SZSTORY = Object.assign(G.SZSTORY || {}, { stage: ST.stage, free: FREE });
  /* r3.770.0：第四段以後寫在 351_sz_story2（同一套站位劇情與小工具，從這裡交出去） */
  G.SZK = { Q, F, SC, H, act, HW, AMB, say, nar, L, X, P, PN, team, xueHere, flag, go, fn, bossStep, ST, FREE, pose, hold, npcGo, bye, faceTo, settle, snap, luoJoin, luoDrop, luoFight,
    U_AY, U_LUO, U_ZN, STAND_IN, LOCKS: [], 蒼, 鳶, 雪, 洛, 昭, 裴, 吏, 屠, 二 };
}));

/* ■ 357_sz_chat
 * 內容    : ・劇情人物（阿鳶、洛千機、昭寧、李長歌、蒙驍、九黎眾人、姜芷、壺公……）在劇情外被點到時，照劇情進度說話。
 *           ・進度用終章任務是否完成（done／notdone）分段；同一段有好幾句時輪流說。
 *           ・只換這些人的職業台詞組（role＝szc_編號），百姓、商店照 349 原本那套。
 *           ・借用別處圖集的人物（眾神、伊莎貝拉、壺公……）在神州地圖上照名字配台詞。
 *           ・這些人說話只用自己的台詞，不混進地點台詞（地點台詞是路人說的）。
 * 依賴    : 20_npc（G.NPCD.UNIT／ROLE、G.AMB.roleLine）、63_text（台詞第 4 欄條件）、349_sz_folk（人物名字）。
 */
G.MOD(3230, '357_sz_chat', (function () {
  'use strict';
  const D = G.NPCD; if (!D || !G.AMB) return;
  const A = 12;   /* 起始章：終章時 AM.P() 已是 13，起值 ≥12 才算「本章新台詞」優先輪播 */
  const d = id => ({ done: id }), nd = id => ({ notdone: id }), dn = (a, b) => ({ done: a, notdone: b });
  /* 人物：[圖集, 名字, [[台詞, 條件], …]]；台詞裡的「｜」分成好幾句，「>」開頭＝蒼真說的 */
  const P = [
    ['n_sz_liyuan_fisher', '阿鳶', [
      ['海那邊的城，比兩岸城大好多……可是聞起來，好像在哪裡聞過。', nd('sz1')],
      ['伊莎貝拉船長說，這個紋路她年輕的時候看過。……就在這片大陸上。', nd('sz1')],
      ['搬東西的話，叫我一聲就好。我閒不下來。', nd('sz2')],
      ['那個紅頭髮的人，一直在笑。……笑得很好看，可是我看不懂。', dn('sz2', 'sz6')],
      ['這幾天晚上，夢裡的聲音越來越清楚了。它說「回來」。', dn('sz3', 'sz6')],
      ['頭有點痛……沒事，走路的時候就不痛了。', dn('sz4', 'sz6')],
      ['>還好嗎？｜嗯。你們在旁邊，我就不怕。', d('sz1')]]],
    ['n_sz_liyuan', '黎鳶', [
      ['我想起來了一點點。小舟、海浪，還有一首歌。', nd('sz18')],
      ['那扇門後面……有東西在敲。我聽得到。', dn('sz17', 'sz19')],
      ['這把斧頭，我拿起來一點都不重。好像它本來就是我的。', nd('szep')],
      ['我會留在這裡守著門。……你們回去以後，要記得寫信。', d('sz19')],
      ['娘還是常常叫錯我的名字。可是她叫錯的時候，都在笑。', d('szep')],
      ['兩岸城的魚市，現在是不是還那麼吵？……我有點想念。', d('szep')]]],
    ['n_sz_luo_qianji', '洛千機', [
      ['你們那邊的刀，砍起來是什麼感覺？改天借我摸摸。', nd('sz6')],
      ['（轉著槍）天京的酒太淡，下次帶你們去喝真正的。', nd('sz6')],
      ['小姑娘那個墜子，收好。這一帶的人手腳不乾淨。……我說的是別人。', nd('sz6')],
      ['>你到底從哪裡來？｜（笑）很遠的地方。遠到我自己都快忘了。', nd('sz6')],
      ['……我在世界樹根下掃落葉。奧丁說，掃完一萬片，就能說一句對不起。', d('szep')],
      ['我還欠你一頓酒。這次是真的。', d('szep')]]],
    ['n_sz_zhaoning', '昭寧公主', [
      ['噓——別跟裴老師說你在這裡看到我。', nd('sz15')],
      ['宮裡的書我都看完了。外面的事，書上一個字都沒寫。', nd('sz15')],
      ['你們打過的山賊，城裡的人都在講。說書的還把你講得比老虎還高。', dn('sz3', 'sz15')],
      ['那幾天全城的人都睡著了，只有我醒著。……我數了好多遍，每個人都還在呼吸。', d('sz15')],
      ['鎮妖塔的影子，我會一層一層記下來。打不贏的那層，就先別去。', d('sz15')],
      ['我現在可以光明正大出城了。……不過偷溜比較好玩。', d('szep')]]],
    ['n_sz_pei_wenzheng', '裴文正', [
      ['公主殿下又不見了……你們要是看到她，拜託說一聲。', nd('sz15')],
      ['路引辦好了，路上有人盤查，就說是天京裴某擔保。', nd('sz3')],
      ['殿下這次是真的長大了。……我卻還是習慣在她身後收拾。', d('sz15')],
      ['老夫教了她十年的書，最後是她教了我什麼叫守城。', d('szep')]]],
    ['n_sz_tu_gang', '屠剛', [
      ['那隻鳥在我身體裡的時候，我什麼都記得。……這才是最難受的。', nd('szep')],
      ['寨子散了，兄弟們都在驛站幫忙。搬貨比搶貨累多了。', nd('szep')],
      ['你那時候沒殺我。……我會記一輩子。', null],
      ['官道上要是有人鬧事，報屠剛的名字。現在這名字，是用來擋人的。', d('szep')]]],
    ['n_sz_port_official', '港口官員', [
      ['東邊來的船，文書要蓋三個印。……我知道很麻煩，可規矩就是規矩。', nd('sz1')],
      ['路引的事辦妥了？那就快走吧，天京的城門不等人。', d('sz1')],
      ['港口最近太平多了。聽說是你們在外面打出來的。', d('szep')]]],
    ['n_sz_ship_owner', '船行老闆', [
      ['那艘大船的帆，我這輩子第一次看到。能不能讓我量一下尺寸？', nd('sz1')],
      ['你們的船長很會砍價。……我虧了。', null],
      ['要回東邊的話，船行隨時有位子。不收錢——伊莎貝拉船長說的。', d('szep')]]],
    ['n_sz_dock_foreman', '碼頭工頭', [
      ['木架斷了以後，那姑娘一個人就把貨扛下來了。我到現在還不敢相信。', d('sz1_dock')],
      ['碼頭缺人手，那個力氣大的姑娘要是想留下，我天天給她加菜。', d('sz1_dock')],
      ['貨要卸、船要修，忙得腳不沾地。', nd('sz1_dock')]]],
    ['n_sz_caravan_boss', '商隊老闆', [
      ['車輪綁好了，慢慢走還到得了天京。……那姑娘的力氣，真是嚇死人。', nd('sz3')],
      ['這條官道，我走了二十年。第一次被人救。', null],
      ['黑虎寨散了以後，路上安全多了。我那車鐵器，總算一件沒少。', d('sz3')]]],
    ['n_sz_teahouse_owner', '茶館老闆', [
      ['（倒茶）外地來的？先喝一碗。天京城門前排隊，至少半天。', nd('sz3')],
      ['說書的最近講的都是你們。我店裡的生意好了一倍。', d('sz3')],
      ['那陣子大家都睡著，醒來第一件事就是來我這裡喝茶。……我也不知道為什麼。', d('sz15')],
      ['有個醉醺醺的劍客，喝完就說要去湖邊。你們認得嗎？', dn('sz7', 'szep')]]],
    ['n_sz_folk_storyteller', '說書人', [
      ['上回說到——黑虎寨的寨主，背上長出了翅膀！', dn('sz3', 'sz7')],
      ['今天這一回：東海來的劍士，一刀劈開了長白山的雪！……有點誇張？說書嘛。', dn('sz4', 'szep')],
      ['你們的故事，我要講三年。……你們可別比我先講完。', d('szep')],
      ['客官要聽哪一段？三皇五帝、山海異獸，還是天京最新的？', null]]],
    ['n_sz_gate_officer', '守門官', [
      ['有路引的，往這邊；沒有的，往那邊排。', nd('sz3')],
      ['原來你們就是公主說的那些人。……請進。', d('sz3')],
      ['那幾天守城的只有公主一個人。我醒來的時候，她就坐在城門口。', d('sz15')]]],
    ['n_sz_clerk', '書吏', [
      ['全城醒來的人，名字我都記下來了。一個都沒少。', d('sz15')],
      ['公主殿下交代，你們進出城門不用排隊。', d('sz15')],
      ['卷宗堆得比人還高……今晚又睡不了了。', nd('sz15')]]],
    ['n_sz_meng_xiao', '蒙驍', [
      ['拒馬關守了三十年，沒見過這麼多不會流血的兵。', nd('sz7')],
      ['那一仗，背靠背的感覺，我會記住。', d('sz7')],
      ['沙鬼散了，可關還是要守。這是我的事。', d('sz7')],
      ['伙夫說要加菜加到你們回來。……他是認真的。', d('szep')]]],
    ['n_sz_vice_general', '副將', [
      ['將軍嘴上不說，其實很高興你們來。', null],
      ['城牆補好了，箭也補齊了。這次換我們等它們來。', d('sz7')]]],
    ['n_sz_cook', '伙夫', [
      ['打仗打得再兇，飯還是要吃。來，多盛一碗。', null],
      ['那天在綠洲，我還以為回不來了。……今天的湯多放了肉，別問為什麼。', d('sz7')],
      ['將軍說要等你們回來才開那罈酒。我已經偷聞了三次。', d('szep')]]],
    ['n_sz_li_changge', '李長歌', [
      ['（打了個酒嗝）劍？在這裡啊。……它今天比較重。', nd('sz14')],
      ['我好像忘了什麼很重要的事。……算了，忘了的就是不重要的。', nd('sz14')],
      ['涿鹿那一劍，我砍得很痛快。可是劍好像不太高興。', dn('sz14', 'sz16')],
      ['代價我來付。反正我這種人，忘掉一點也沒什麼。', dn('sz15', 'szep')],
      ['（看著兩碗酒）……為什麼每次都點兩碗呢。', d('szep')],
      ['你好面熟。……我們以前一起喝過酒嗎？', d('szep')]]],
    ['n_sz_jiuli_elder', '長老', [
      ['祖靈說，風的味道不對。九黎寨要守住祭祀地。', nd('sz8')],
      ['聖母大人昏過去以前，一直在念一個名字。……我們都沒聽清楚。', dn('sz8', 'szep')],
      ['十年前送走的那孩子，回來了。祖靈終於肯閉上眼睛了。', d('szep')]]],
    ['n_sz_jiuli_shaman', '巫祝', [
      ['神農架最深的古木裡，有一座能把魂叫回來的藥爐。', dn('sz8', 'sz9')],
      ['楓林的葉子紅得太快了。蚩尤醒得比我們想的還早。', nd('sz14')],
      ['聖母大人的魂回來了，可是記憶還在路上。……要一個一個說給她聽。', dn('sz14', 'szep')],
      ['今年的祭典，聖女會親自跳。全寨的人都在等。', d('szep')]]],
    ['n_sz_jiuli_guard', '守封印的戰士', [
      ['外人不能靠近祭祀地。……你們是聖女帶來的，那就例外。', null],
      ['那天在祭祀地，是她擋在我們前面。……我們以前都叫她災星。', d('sz14')]]],
    ['n_sz_jiuli_oldman', '老人', [
      ['那孩子……十年前我說她是災星。我錯了。', d('sz14')],
      ['老人家的話，聽聽就好。我們這把年紀，什麼都怕。', null]]],
    ['n_sz_folk_jiuli_child', '孩童', [
      ['你們是東邊來的？東邊的海是什麼顏色？', null],
      ['聖女姐姐好厲害！她一個人就把大石頭搬開了！', d('sz14')]]],
    ['n_sz_li_suxin', '黎素心', [
      ['……我好像在等一個人。可是我想不起來是誰。', nd('szep')],
      ['你們說的那個小舟，我好像……見過。', dn('sz14', 'szep')],
      ['那首歌，是我唱的。……原來她都記得。', d('szep')],
      ['她小時候，力氣就大得不像孩子。這一點，一點都沒變。', d('szep')]]],
    ['n_sz_jiang_zhi', '姜芷', [
      ['山裡的藥草，我都認得。……只是我睡了好久，有些名字想不起來。', nd('szep')],
      ['金丹的味道好苦。可是醒來的時候，第一眼看到你們，我就知道值得。', null],
      ['我會一直在結界後面。你們受傷了，就往我這邊退。', dn('sz17', 'szep')],
      ['今天採到一株很少見的草，送給小雪姐姐。', d('szep')]]],
    ['n_sz_old_nurse', '婆婆', [
      ['神女一直睡著。我每天替她擦臉、換衣服……就像小時候那樣。', nd('sz9')],
      ['神女醒過來那天，我哭得比她還大聲。', d('sz9')],
      ['山裡的路滑，下山要小心。', null]]],
    ['n_sz_village_chief', '村老', [
      ['神農架入口村，進山前最後一個落腳的地方。……先吃頓熱的。', null],
      ['神女醒過來以後，村裡的藥田長得特別好。', d('sz9')]]],
    ['n_sz_hugong', '壺公', [
      ['（膝蓋嘎吱一聲）這副身體什麼都好，就是下雨天會生鏽。', null],
      ['壺裡有天地，壺外也有。……我在壺裡待太久了，出來走走。', null],
      ['那小丫頭修東西的時候，嘴巴一刻都不停。……吵是吵，修得倒是挺好。', d('sz11')]]],
    ['n_sz_qin_xiaoling', '禽小鈴', [
      ['這個齒輪如果反過來裝……（拆）……咦？', null],
      ['鉅子說機關不能上戰場。……可是守人的話，應該可以吧？', nd('sz17')],
      ['機關衛士都運到香格里拉了！鉅子最後點頭了喔！', d('sz17')],
      ['壺公爺爺的膝蓋又卡住了，我得去上油。', d('sz11')]]],
    ['n_sz_moshou', '墨守', [
      ['非攻。……墨家的機關，不為殺人而造。', nd('sz17')],
      ['這一次，是守。……老夫點頭了。', d('sz17')]]],
    ['n_sz_folk_innkeeper', '柳三娘', [
      ['客官裡面坐，酒是剛溫好的。', null],
      ['那位劍客天天來，喝完就睡，醒了又喝。……我也習慣了。', nd('szep')],
      ['他每次都點兩碗。我每天多擺一個碗，從來不問。', d('szep')]]],
    ['n_sz_lake_sage', '湖心亭的仙人', [
      ['這一局棋，下了三百年。……你急什麼。', nd('sz12')],
      ['滿月那晚，水裡的月亮才是真的。', nd('sz12')],
      ['那個醉鬼又睡著了。替他蓋件衣服吧，湖上風大。', d('sz12')]]],
    ['n_sz_jiao_chief', '鮫人族長', [
      ['湖水不能結冰。結了冰，我們就回不了家了。', nd('sz12')],
      ['珠子回來了，湖水又暖了。鮫人記得你們。', d('sz12')]]],
    ['n_sz_jiao_girl', '鮫人少女', [
      ['陸地上的人，走路的時候腳不會痛嗎？', null],
      ['我今天上岸了！市集好吵，可是好好玩！', d('szep')]]],
    ['n_sz_linghan', '凌寒仙子', [
      ['我腳下的冰，壓著長白山的火。……走不開，也不能走。', nd('sz13')],
      ['女媧姐姐說，原來我還在。……我一直都在啊。', d('sz15')],
      ['洛基我會看著。冰化之前，他哪裡都去不了。', d('szep')],
      ['器紋找齊了，就來找我。天池底下的門，我替你們開。', d('szep')]]],
    ['n_sz_nuwa', '女媧', [
      ['人間的路，比天上難走多了。……所以才好玩。', null],
      ['盤古大哥的血，在那孩子身上。我們等了好久。', nd('szep')],
      ['（捏著泥人）這個像不像你？……眼睛好像捏太大了。', d('szep')]]],
    ['n_sz_fuxi', '伏羲', [
      ['八卦說，今天往東走會遇到好事。……也可能是壞事。卦象都這麼說。', null],
      ['神器要拿一段人生來換。……這句話，我說了幾千年，還是不習慣。', nd('szep')],
      ['新琴的弦還沒調好。等調好了，彈給你們聽。', d('szep')]]],
    ['n_sz_kunlun_page', '崑崙仙童', [
      ['崑崙不讓外人進來的。……可是娘娘說你們可以。', null],
      ['瑤池的水好冰，不要偷喝喔。', null]]],
    ['n_sz_divine_guard', '守堡的神兵', [
      ['香格里拉的門，只為守門的人開。', null],
      ['各地的神都到了。……這種事，上一次是上古諸神之戰。', nd('sz19')]]],
    ['n_sz_frontier_scout', '斥候', [
      ['沙丘那邊又起風了。……風裡有馬蹄聲。', nd('sz7')],
      ['荒漠看起來都一樣，可是我認得每一座沙丘。', null]]],
    ['n_sz_owl_messenger', '貓頭鷹', [['（歪頭）……咕？', null]]],
    ['n_sz_wounded', '傷兵', [['我還能拿刀……只是，手一直在抖。', null], ['謝謝……這點傷，養幾天就好。', d('sz7')]]]
  ];
  const ROLE = {};
  for (const [u, name, L] of P) { const key = 'szc_' + u.replace(/^n_sz_/, ''); ROLE[key] = 1;
    const m = D.UNIT[u]; D.UNIT[u] = [m && m[0] ? m[0] : name, key];   /* 名字沿用原本的（劇情裡另外指定的名字照劇情） */
    D.ROLE[key] = L.map(([t, c]) => c ? [A, 99, t, c] : [A, 99, t]); }
  /* 共用別處圖集的人物（眾神、伊莎貝拉、壺公的機關身體……）：在神州地圖上照名字配台詞 */
  const N = [
    ['伊莎貝拉', [
      ['船隨時能開。要回東邊，跟我說一聲就好。', null],
      ['這片大陸，我年輕的時候來過一次。那時候我還不會看海圖。', nd('sz8')],
      ['九黎的紋路……原來那孩子是從那裡漂出去的。海真會開玩笑。', d('sz8')],
      ['甲板上的人都在問你們什麼時候回來。我說，回來的時候自然就回來了。', d('sz7')]]],
    ['壺公', [
      ['（膝蓋嘎吱一聲）這副身體什麼都好，就是下雨天會生鏽。', null],
      ['壺裡有天地，壺外也有。……我在壺裡待太久了，出來走走。', null],
      ['五件湊齊了。……拿一段人生來換，這個價錢，老夫也付過。', dn('sz15', 'szep')]]],
    ['兀兒德', [['過去的線，我一根一根都記得。……洛基剪斷的那一根，也記得。', nd('szep')], ['線接上了。只是接口的地方，永遠會有一個結。', d('szep')]]],
    ['薇兒丹蒂', [['現在的線正在織。……別看我，看你的劍。', nd('szep')], ['這次的結局，我們沒有織。是你們自己走出來的。', d('szep')]]],
    ['詩蔻蒂', [['未來的線，我看不清。……這還是第一次。', nd('szep')], ['看不清也好。看得太清楚，就沒有人肯往前走了。', d('szep')]]],
    ['阿斯蒙德', [['北方的冰，我砍過；東方的沙，我也砍得動。', null], ['那個紅頭髮的……我早就覺得他笑得太多。', d('sz16')]]],
    ['洛基', [['別這樣看我。……我只是想自己寫一次結局。', nd('szep')], ['我會在深淵底下等。等你們哪天守不住這扇門。', d('szep')]]],
    ['宙斯', [['泰坦是我的父輩。……這種事，總得由兒子來收拾。', nd('szep')], ['東方的神比我想的還固執。我喜歡。', null]]],
    ['雅典娜', [['戰爭不是勇氣比賽。先看地形，再看人心。', null], ['這一仗的陣形，我會帶回奧林帕斯好好研究。', d('sz19')]]],
    ['芙蕾雅', [['世界樹的根，連到這麼遠的地方……我們以前都不知道。', null], ['洛基的事……謝謝你們，沒有只把他當成敵人。', d('szep')]]],
    ['奧丁', [['我用一隻眼睛換來智慧，也沒能看穿洛基。……他畢竟是我的兄弟。', nd('szep')], ['掃落葉的那一個，我會看著。一萬片，一片都不能少。', d('szep')]]],
    ['須佐之男', [['深淵？……八岐那傢伙，原來也是從那裡爬上來的。', null], ['小雪的信，八咫烏送得很快。下次記得寫長一點。', d('sz17')]]],
    ['伊邪那美', [['黃泉只是蓋子。蓋子底下是什麼，我比誰都清楚。', null], ['回去以後，替我向兩岸城的海問好。', d('sz19')]]],
    ['九黎戰士', [['祭祀地的楓葉，是祖先的枷鎖。踩的時候輕一點。', null], ['聖女擋在我們前面的時候，我才知道我們錯了。', d('sz14')]]],
    ['九黎獵手', [['山裡的路我熟。要上祭祀地，跟著我。', null], ['第一個向聖女跪下的是我。我不後悔。', d('sz14')]]],
    ['採藥少女', [['這株草要連根挖，根才是藥。', null], ['神女醒了！村裡的藥田又綠了。', d('sz9')]]],
    ['官兵', [['公主殿下有令，城裡城外都要巡。', null], ['那陣子全城都睡著了……醒來的時候，我還握著槍。', d('sz15')]]],
    ['守塔老兵', [['鎮妖塔裡的影子，一層比一層兇。量力而為。', null]]]
  ];
  const NAME = {};
  for (const [name, L] of N) { const key = 'szn_' + Object.keys(NAME).length; NAME[name] = key; ROLE[key] = 1; D.ROLE[key] = L.map(([t, c]) => c ? [A, 99, t, c] : [A, 99, t]); }
  /* 這些人只說自己的話：不混地點台詞；當下這一段（條件成立）的台詞優先 */
  const rl0 = G.AMB.roleLine; G.AMB.roleLine = function (n) { if (n && !ROLE[n.role] && NAME[n.name] && G.SC && /^SZ/.test(G.SC.id || '')) n.role = NAME[n.name];
    if (!n || !ROLE[n.role]) return rl0.apply(this, arguments);
    n.lt = (n.lt == null ? 0 : n.lt) + 1; const t9 = n.lt % 3 ? G.AMB.talkR(n) : null; if (t9) return t9;   /* 三句裡兩句是有來有往的閒聊（talk.json），一句是下面的 */
    const T = G.TEXT, all = (D.ROLE[n.role] || []).filter(l => !l[3] || !T || !T.ok || T.ok(l[3])); if (!all.length) return null;
    const cur = all.filter(l => l[3]); n.li = (n.li == null ? Math.floor(Math.random() * 997) : n.li) + 1;
    const src = cur.length && n.li % 3 ? cur : all; return src[n.li % src.length][2]; };
}));

/* ■ 360_sz_follow
 * 內容    : 一、劇情中自動隨行（只在神州地圖）：
 *               洛千機：第一段（琅琊港）完成後～崑崙被帶走前（sz_luo_gone）。
 *               李長歌：第七段（荒漠）完成後～第十五段（崑崙會合，交出記憶）完成前。
 *               劇情場面裡已經有同名人物（演出、協戰）時，隨行的那位先退下，演完再回來。
 *           二、通關後招募（終章尾聲完成後；任何地圖都能帶）：
 *               李長歌：湖岸客棧（SZ28）柳三娘的「舊物」委託——找回劍穗（琅琊港）、詩稿（天京城內）、酒葫蘆（拒馬關）。
 *               洛千機：只有選過「信」的存檔——世界樹丘陵（G12）的紅髮掃葉人。
 *               隨行中走到他身邊（附近沒有敵人）可以說話：閒聊／先回去；回去後到原地點再找他同行。
 *           三、戰鬥：用地圖友軍（G.MALLY）——不會倒、跟著打最近的敵人；專屬大招由 359_sz_ally 處理。
 * 存檔    : flags.sz_li_q（委託進度 1 接下）、sz_li_a／b／c（三件舊物）、sz_rec_li／sz_rec_luo（已招募）、sz_fol_li／sz_fol_luo（目前同行）
 * 依賴    : 281_mapally（G.MALLY）、52_hub（HUB.marks keep）、53_quest（QST.isDone）、359_sz_ally。
 */
G.MOD(3260, '360_sz_follow', (function () {
  'use strict';
  const H = G.H, SC = G.SC, F = G.FN.flags, K = G.FN.hhAt, done = id => !!(G.QST && G.QST.isDone && G.QST.isDone(id));
  const say = G.FN.say, nar = G.FN.nar, act = f => ({ do: f });
  const 李 = t => say('li_changge', t), 洛 = t => say('luo_qianji', t), 三 = t => say('sz_liu3', t);
  const CL = { idle: 'idle', walk: 'run', attack: 'atk1', hurt: 'hurt' }, Q = ['atk1', 'atk2', 'atk3', 'skill1'];
  const WHO = {
    li: { name: '李長歌', u: 'n_sz_li_changge', story: () => done('sz7') && !done('sz15'), home: 'SZ28', homeN: '湖岸客棧',
      chat: ['（晃了晃酒葫蘆）……這個聲音，我好像聽了很多年。', '你出刀的時候，肩膀先動。……我怎麼會知道這個？', '走吧。路上有酒館的話，叫我。', '那把劍，你用得還順手嗎？……我只是問問。', '你走路的時候，會先看別人有沒有跟上，才邁下一步。｜>被你發現了。｜我以前好像也這樣走過。可是回頭的時候，想不起來我是在等誰。', '這壺酒我只喝一半，另一半先留著。｜>是要留給誰的？｜不知道。可是每次倒滿兩碗，心裡就會安靜一點，所以我就照做了。', '你的同伴很吵，一路上都在講話。｜>要不要我請他們小聲一點？｜不用。太安靜的時候，我會聽見一些叫我名字的聲音，那個我比較不喜歡。'] },
    luo: { name: '洛千機', u: 'n_sz_luo_qianji', story: () => done('sz1') && !F().sz_luo_gone, home: 'G12', homeN: '世界樹丘陵',
      chat: ['落葉掃到第三千片了。奧丁說，跟你出來走走也算數。……他說的。真的。', '（轉著槍）這次我走在你後面。你回頭的時候，我會在。', '別這樣看我。……我知道，我欠你們的，掃不完。', '天京的酒，我還欠你一頓。這次是真的。', '你有沒有發現，這一路上都是我走後面？｜>發現了。你以前都喜歡走在最前面。｜走前面的人，不知道後面的人是什麼表情。我以前就是看得太少了。', '剛才那一槍，我本來可以刺得更深，後來收回來了。｜>為什麼收回來？｜牠後面還有一隻小的。……你別笑，掃了這麼久的葉子，人是會變的。', '要是哪一天我又說謊了，你會看得出來嗎？｜>你說謊的時候，會先笑一下。｜……糟糕，那我以後得多笑幾次，讓你分不出來。開玩笑的。'] } };
  const post = () => done('szep');
  /* 吸血鬼獵人：主線「海那邊的獵人」結束後就能同行（不用等終章）；任何地圖都跟 */
  WHO.vm = { vh: 1, name: '亞瑟', u: 'n_ep_hunter_m', home: 'E02', homeN: '聖露西亞港', chat: ['艾琳說，河童又送她黃瓜。……她排成一排，每天數。', '我以前走路，只看地上有沒有血。現在會看到別的。花什麼的。', '你的刀，磨過了嗎。……現在磨。明天不一定有空。', '塞拉說，我最近話變多了。……有嗎。'], two: ['塞拉走在後面。所以我不用回頭。', '她拿起十字架的時候，記得閉眼睛。……我試過不閉。'], bye: '嗯。我去看看艾琳。……有事就來找我。' };
  WHO.vs = { vh: 1, she: 1, name: '塞拉', u: 'n_ep_hunter_f', home: 'E02', homeN: '聖露西亞港', chat: ['你們這裡的糰子有三種顏色。我每一種都要吃到。', '腳好痠。……可是我不想先說要休息。你來說，好不好？', '受傷要講喔。亞瑟每次都不講，血滴到地上我才知道。', '今天的月亮好大。……以前看到這種月亮，我都睡不著。'], two: ['他昨天笑了一下。我數過了，今年第三次。', '你看，他又把最後一個留給我，還說他不餓。……騙人。'], bye: '好！那我去買花。諾拉今天應該還在。' };
  /* 不同行的時候住在哪裡：跟居民同一套（會走動、名牌跟著人、有閒聊），要請他同行就找他本人說（原本名牌單獨插在地圖正中央，人在別的地方） */
  const LUO3 = () => G.FN.pick([G.LN('351_sz_story2.74'), G.LN('351_sz_story2.75'), G.LN('351_sz_story2.76')]);
  const HOME = { luo: { ok: () => SC.id === 'G12' && !!(F().ep_luo_north || (post() && F().sz_trust === 1)), id: 'sz_luo_r', u: 'n_sz_luo_qianji', name: '洛千機', x: 1040, y: 650, R: 300, face: -1, label: () => post() && !F().sz_rec_luo ? '紅髮的掃葉人' : '洛千機', run: () => home('luo') },
    li: { stay: 'stay_n_sz_li_changge', ok: () => SC.id === 'SZ28' && post(), run: () => home('li') } };   /* 李長歌本來就住在客棧（349 表 STAY），只換點他之後說什麼 */
  let hm = ''; function homes() { if (!G.AMB || !G.AMB.dwell) return; if (hm !== SC.id) { hm = SC.id; for (const k in HOME) { HOME[k].n = null; HOME[k].on = 0; HOME[k].pend = 0; HOME[k].bb = 0; } }
    for (const k in HOME) { const o = HOME[k]; if (o.stay) { const m = o.ok() && F().sz_rec_li && G.HUB.marks.find(q => q.id === o.stay); o.n = m ? m.n : null; if (m) m.run = o.run; continue; } const ok = o.ok() && !OWN[k] && !on(k); if (ok || o.on) { const n = G.AMB.dwell(o, ok); if (k === 'luo' && n && !o.bb) { o.bb = 1; G.AMB.bubble(n, '（叩、叩、叩）', 160); } } } }
  /* 跟住在這裡的他說話：還沒同行過＝第一次邀請那一段；之後＝閒聊，再問要不要一起走 */
  function home(k) { const f = F(), w = WHO[k], can = post() && (k === 'li' || f.sz_trust === 1); if (k === 'luo' && can && !f.sz_rec_luo) return luoMark();
    const c = Math.random() < 0.7 && G.AMB.dayLine ? G.AMB.dayLine(HOME[k].n || { name: w.name }) : null, L = (c || (k === 'luo' ? LUO3() : G.LN('360_sz_follow.3'))).slice();
    if (can) L.push({ choice: [{ label: '請' + w.name + '同行', then: full(k) ? [act(() => G.UI.toast('最多兩位一起走。先請一位回去吧'))] : [...(k === 'li' ? [...G.LN('360_sz_follow.4'), ...G.LN('360_sz_follow.5')] : [...G.LN('360_sz_follow.7'), ...G.LN('360_sz_follow.8')]), act(() => join(k))] }, { label: '下次吧', then: [] }] }); G.DLG.start(L); }
  const full = k => Object.keys(WHO).filter(q => q !== k && on(q)).length >= MAX;
  /* 加入：住在這裡的他就地變成同行的那一位，位置不變 */
  function join(k) { const f = F(), o = HOME[k], n = o && o.n; if (full(k)) return G.UI.toast('最多兩位一起走。先請一位回去吧'); f[fk(k)] = 1; G.SAVE.markDirty(); if (n && n.x > -900 && !OWN[k]) { const p = { x: n.x, y: n.y, face: n.face }; if (!o.stay) G.AMB.dwell(o, 0); spawn(k, p); hideDup(); } }
  /* 離開：淡出；這裡剛好是他住的地方，就從那裡留下來 */
  function goHome(k) { const s = OWN[k], o = HOME[k]; if (s && o && !o.stay && o.ok()) { o.x = s.x; o.y = s.y; } drop(k, 1); hideDup(); homes(); }
  const fk = k => (WHO[k].vh ? 'vh_fol_' : 'sz_fol_') + k, free = k => !!WHO[k].vh || post(), on = k => !!(WHO[k] && F()[fk(k)] && (WHO[k].vh ? F().vh_rec : post())), MAX = 2;
  const story = k => !WHO[k].vh && !post() && /^SZ/.test(SC.id || '') && WHO[k].story();
  const want = k => { if (!free(k)) return story(k); if (!on(k)) return false; const ks = Object.keys(WHO); return ks.filter(q => q !== k && (story(q) || (on(q) && ks.indexOf(q) < ks.indexOf(k)))).length < MAX; };   /* 同行最多兩位；神州劇情裡一定要在的人先算 */
  const OWN = {};
  const busy = () => G.mode !== 'play' || (G.KASSEN && G.KASSEN.on) || (G.DUEL && G.DUEL.on) || (G.HW && G.HW.sc) || (G.STORY && G.STORY.cut);
  const statics = nm => (G.NPC || []).concat(G.AMB && G.AMB.list ? G.AMB.list : []).filter(n => n && n.name === nm);
  /* 任務的現場戲裡有同一個人（Z.here、Z.ppl）：隨行的那位先退下，演完再回來 */
  const staged = nm => { const Z = G.QSTAGE && G.QSTAGE.Z; return !!(Z && Z.map === SC.id && ((Z.here || []).includes(nm) || (Z.ppl || []).some(n => n.name === nm))) || G.NPC.some(n => n && n.mev && n.name === nm) || ((G.QST && G.QST.marks) || []).some(m => m.q && m.kind === 'talk' && (m.name || m.label) === nm); };   /* 任務要找他說話：也由任務的那一位接手（同行時原本會被藏起來，任務按不到） */
  /* 這張圖馬上要演的戲裡有他（圖還在載）：也算 */
  const soon = nm => { const m = G.SZSTORY && G.SZSTORY.cur && G.SZSTORY.cur(); return !!(m && !m.dead && m.id === SC.id && m.s && (m.s.cast || []).some(c => c.name === nm)); };
  const clash = (k, s) => { const nm = WHO[k].name; if (staged(nm) || soon(nm)) return true; if (free(k)) return G.MALLY.list.some(o => o !== s && o.name === nm && o.map === SC.id && o.st !== 'dead');   /* r3.811.0：通關後同名的站樁人物改成藏起來（見 hideDup），不再讓隨行的消失 */
    return statics(nm).some(n => n.x > -999 && n.alpha !== 0) || G.MALLY.list.some(o => o !== s && o.name === nm && o.map === SC.id && o.st !== 'dead'); };
  function hideDup() { for (const k in WHO) { if (!free(k)) continue; const own = !!OWN[k], nm = WHO[k].name;   /* 同行中：地圖上同名的站樁人物先藏起來；不同行了再放回來 */
      for (const n of statics(nm)) { if (own && !n._folHx) { n._folHx = 1; n._folX = n.x; n.x = -9999; } else if (!own && n._folHx) { const w = WAS[k] && WAS[k].m === SC.id ? WAS[k] : null; n._folHx = 0; n.x = w ? w.x : n._folX; if (w) n.y = w.y; n.alpha = n._fa = 0.05; } } } }
  /* 收掉：同一個人換成劇情裡的樣子接手（或換圖）＝馬上收；其他（演出裡沒有他、先回去）＝淡出，記住站哪裡，等一下從那裡淡入 */
  const WAS = {};
  function drop(k, soft) { const s = OWN[k]; OWN[k] = null; if (!s) return; if (soft) { WAS[k] = { x: s.x, y: s.y, face: s.face, m: SC.id }; G.MALLY.leave(s); return; } const i = G.MALLY.list.indexOf(s); if (i >= 0) G.MALLY.list.splice(i, 1); }
  const slot = k => Object.keys(WHO).filter(q => q === k || OWN[q]).indexOf(k);   /* 站位：第一位貼身後，第二位再後面一點 */
  /* 從哪裡開始：剛剛還看得到他（劇情裡的、住在這裡的）→ 就從那裡接著走；剛剛淡出過、離主角不遠 → 原地淡入；其他 → 主角身後淡入 */
  function spawn(k, at) { const w = WHO[k], M = G.MALLY, kk = K(H.y), g9 = at || G.SEEN(w.name), w9 = !g9 && WAS[k] && WAS[k].m === SC.id && Math.hypot(WAS[k].x - H.x, WAS[k].y - H.y) < kk * 6 ? WAS[k] : null, p9 = g9 || w9, lv = Math.max(SC.def.lv || 1, G.RPG.d().lv || 1), i = slot(k) ? -1 : 1, V = w.vh && G.VHUN && G.VHUN[w.name];
    const s = M.spawn(Object.assign({ map: SC.id, x: p9 ? p9.x : H.x - H.face * kk * (i > 0 ? 1.1 : 1.6), y: p9 ? p9.y : H.y + i * 18, u: w.u, lv, hpK: 6, atkK: 2.2, leash: G.HERO_H * 12, name: w.name, hk: 0.96, cl: Object.assign({}, CL),
      hfx: o => { o.cl.attack = Q[(Q.indexOf(o.cl.attack) + 1) % Q.length]; } }, V ? { cl: Object.assign({}, V.cl), hfx: V.hfx, rg: !!V.rg, hk: 1 } : {})); if (s) { s._fol = k; s.face = p9 ? p9.face || H.face : H.face; if (!g9) s.fi = G.t; } delete WAS[k]; OWN[k] = s; }
  /* 劇情演完、那個人要收掉的時候：同行的從他站的地方接著走（同一格交接，中間不會消失） */
  const back = o => { for (const k in WHO) if (WHO[k].name === o.name && !OWN[k] && want(k) && !busy() && !staged(WHO[k].name)) { const a = o.name; o.name = ''; if (!clash(k, null)) spawn(k, o); o.name = a; } };
  function tick() { if (!G.MALLY || !SC.def) return; for (const k in WHO) { const s = OWN[k];
      const c9 = clash(k, s); if (!want(k) || busy() || c9) { if (s) drop(k, !c9); continue; }
      if (s && (s.map !== SC.id || !G.MALLY.list.includes(s))) drop(k); if (!OWN[k]) spawn(k); } hideDup(); heal(); }
  /* 塞拉：你血少的時候補一次，45 秒才能再補 */
  let healT = 0; function heal() { const s = OWN.vs; if (!s || !(H.hp > 0) || H.hp > H.hpMax * 0.45 || G.t < healT) return; healT = G.t + 2700; const k = K(H.y); s.face = H.x < s.x ? -1 : 1; try { G.YSK.ELFX.go(H, 'shrine_heal', H.x, H.y, {}, 50); } catch (x) {} H.hp = Math.min(H.hpMax, H.hp + H.hpMax * 0.25); G.UI.toast('塞拉替你治療了傷口'); if (G.AMB && G.AMB.bubs) G.AMB.bubs.push({ n: { get x() { return s.x; }, get y() { return s.y; }, r: 1.12, un: { refH: 1 } }, text: '別動。……好了。', t: 0, life: 150 }); }
  /* 每格：沒有敵人時跟在主角後面（太遠就從畫面邊跑進來） */
  function follow() { const kk = K(H.y), fight = G.E.some(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && Math.hypot(e.x - H.x, (e.y - H.y) * 1.4) < kk * 6);
    for (const k in OWN) { const s = OWN[k]; if (!s) continue; const i = slot(k) ? -1 : 1; s.hx = H.x - H.face * kk * (i > 0 ? 1.0 : 1.6); s.hy = H.y + i * 18;
      if (Math.hypot(s.x - H.x, s.y - H.y) > kk * 11 && !G.EDGEIN(s, s.hx, s.hy)) { s.x = s.hx; s.y = s.hy; s.fi = G.t; }   /* 跟丟了：從畫面邊跑進來，不在旁邊憑空出現 */
      if (!fight && free(k) && !G.UI.near && !(G.DLG && G.DLG.active()) && Math.hypot(s.x - H.x, (s.y - H.y) * 1.4) < kk * 2.0) G.UI.near = { label: WHO[k].name, kind: 'talk', run: () => talk(k) };   /* 同行的人跟夥伴一樣：頭上不掛名牌 */ } }
  function talk(k) { const w = WHO[k], f = F(), nk = (w.vh ? 'vh_fol_n_' : 'sz_fol_n_') + k, n = (f[nk] = (f[nk] || 0) + 1), sp = w.vh ? t => say(w.name, t) : k === 'li' ? 李 : 洛, both = w.vh && OWN.vm && OWN.vs, C = both ? w.chat.concat(w.two) : w.chat;
    const bye = w.vh ? w.bye : k === 'li' ? '好。我回客棧。……三娘會多擺一個碗吧。' : '行。我回去掃葉子。……想我了就來。';
    G.DLG.start([...C[n % C.length].split('｜').map(t => t[0] === '>' ? say('soma', t.slice(1)) : sp(t)), { choice: [{ label: '繼續一起走', then: [] }].concat(k === 'vm' ? [{ label: '獵魔兌換', then: [act(() => G.ITEMS && G.ITEMS.shopVP && G.ITEMS.shopVP())] }] : [], [{ label: '先回' + w.homeN + '等', then: [sp(bye), act(() => { f[fk(k)] = 0; goHome(k); hideDup(); G.SAVE.markDirty(); })] }]) }]); }

  /* ---------- 招募：李長歌（柳三娘的舊物委託） ---------- */
  const ITEMS = { a: ['SZ01', '劍穗', '（碼頭邊的繩堆裡，纏著一條褪色的青色劍穗。）'], b: ['SZ05', '詩稿', '（茶館後面的竹簍裡，有一疊被酒漬染黃的紙。字很亂，最後一行寫著「長歌」。）'], c: ['SZ22', '酒葫蘆', '（城牆下的石縫裡，卡著一個舊酒葫蘆。底下刻了兩個字：「兩碗」。）'] };
  const got = () => ['a', 'b', 'c'].filter(x => F()['sz_li_' + x]).length;
  function liMark() { const f = F(); if (!f.sz_li_q) return G.DLG.start([...G.LN('360_sz_follow.1'), act(() => { f.sz_li_q = 1; G.SAVE.markDirty(); G.UI.banner('舊物', '琅琊港的劍穗、天京的詩稿、拒馬關的酒葫蘆'); })]);
    if (got() < 3) return G.DLG.start([三('還差 ' + (3 - got()) + ' 樣。……不急，他每天都在。')]);
    if (!f.sz_rec_li) return G.DLG.start([...G.LN('360_sz_follow.2'), act(() => { f.sz_rec_li = 1; G.SAVE.markDirty(); if (!full('li')) G.UI.banner('李長歌　同行', ''); join('li'); })]);
  }
  /* ---------- 招募：洛千機（信的存檔） ---------- */
  function luoMark() { const f = F(); if (!f.sz_rec_luo) return G.DLG.start([...G.LN('360_sz_follow.6'),
      act(() => { f.sz_rec_luo = 1; G.SAVE.markDirty(); if (!full('luo')) G.UI.banner('洛千機　同行', ''); join('luo'); })]); }
  function marks() { const HB = G.HUB; if (!HB || !HB.marks || !SC.def) return; const f = F(), id = SC.id, has = mid => HB.marks.some(m => m.id === mid), N = SC.def.nodes || {}, at = (x, y) => (SC.snap && SC.snap(x, y, 'walk', 160)) || [x, y];
    const put = (mid, p, label, kind, run) => { if (!has(mid)) HB.marks.push({ id: mid, keep: id, x: p[0], y: p[1], label, kind, main: false, run }); };
    const rm = mid => { HB.marks = HB.marks.filter(m => m.id !== mid); };
    if (!post()) return;
    if (id === 'SZ28') { const n = G.NPC.find(q => q.name === '柳三娘' && q.x > -900), m = HB.marks.find(q => q.id === 'sz_li_q'); if (f.sz_rec_li || !n) rm('sz_li_q'); else { const lb = f.sz_li_q ? '柳三娘（舊物）' : '柳三娘有事相求'; if (!m) put('sz_li_q', [n.x, n.y], lb, 'talk', liMark); const q = HB.marks.find(q => q.id === 'sz_li_q'); q.n = n; q.label = lb; } }   /* 名牌綁在柳三娘身上 */
    if (f.sz_li_q && !f.sz_rec_li) for (const x of ['a', 'b', 'c']) { const [m, nm, line] = ITEMS[x]; if (id !== m) continue; if (f['sz_li_' + x]) { rm('sz_li_' + x); continue; }
      const c = N.center || [SC.def.w / 2, SC.def.h * 0.6]; put('sz_li_' + x, at(c[0] + 260, c[1] + 40), '（發光的東西）', 'look', () => G.DLG.start([nar(line), act(() => { f['sz_li_' + x] = 1; G.SAVE.markDirty(); rm('sz_li_' + x); G.UI.banner('找到了　' + nm, '舊物 ' + got() + '／3'); })])); }
  }
  (function hk() { if (!G.STORY || !G.STORY.step || !G.MALLY || !G.HUB) return G.WAIT(hk, 120); const s0 = G.STORY.step.bind(G.STORY); let tk = 0;
    G.STORY.step = function () { s0(); try { if (++tk % 20 === 0) { tick(); homes(); marks(); tabSync(); } follow(); } catch (e) { if (tk % 600 === 0) console.warn('szfol', e); } };
    const en0 = G.STORY.onEnter && G.STORY.onEnter.bind(G.STORY); if (en0) G.STORY.onEnter = function () { for (const k in OWN) drop(k); return en0.apply(this, arguments); }; })();
  /* ---------- r3.811.0：選單「夥伴 › 同行」——通關後招募的人，在這裡請他同行或先回去 ---------- */
  const REC = { li: () => !!F().sz_rec_li, luo: () => !!F().sz_rec_luo, vm: () => !!F().vh_rec, vs: () => !!F().vh_rec }, CAN = { li: () => post(), luo: () => post() && F().sz_trust === 1, vm: () => !!F().vp_end, vs: () => !!F().vp_end };
  const HINT = { li: '湖岸客棧的柳三娘，好像有事想拜託人。', luo: '世界樹丘陵，有個掃落葉的紅髮青年。', vm: '海那邊的獵人，好像一直在找一個人。', vs: '海那邊的獵人，好像一直在找一個人。' };
  const DESC = { li: '醉仙湖畔的劍客。喝完就睡，醒了又喝；劍法倒是一點也沒忘。', luo: '在世界樹下掃落葉贖罪的槍客。說這次要走在你後面。', vm: '用鞭子的吸血鬼獵人。話很少，會把最後一個留給別人。鞭子上綁著妹妹的緞帶。', vs: '用光的吸血鬼獵人，亞瑟的搭檔。看到傷口會先治，看到糰子會先停。' };
  /* 請他同行（v＝1）／先回去；同行最多兩位。q＝不跳提示。回傳有沒有成功 */
  function setFol(k, v, q) { const f = F(); if (v && !on(k) && Object.keys(WHO).filter(on).length >= MAX) { G.UI.toast('最多兩位一起走。先請一位回去吧'); return false; } f[fk(k)] = v ? 1 : 0; if (!v) goHome(k); G.SAVE.markDirty(); hideDup();
    if (!q) G.UI.toast(v ? WHO[k].name + ' 一起走了' : WHO[k].name + ' 回' + WHO[k].homeN + '了'); return true; }
  const openTab = () => post() || !!F().vh_rec;
  function tabSync() { const M = G.MENU; if (!M || !M.GROUPS) return; const g = M.GROUPS.find(q => q[0] === '夥伴'); if (!g) return; const i = g[1].findIndex(q => q[1] === '同行');   /* 有人可以同行才出現分頁（不提前爆雷） */
    if (openTab() && i < 0) g[1].push(['同行', '同行']); else if (!openTab() && i >= 0) g[1].splice(i, 1); }
  G.SZFOL = { OWN, WHO, drop, back, tick, post, on, open: openTab, MAX, REC, CAN, HINT, DESC, setFol };   /* r3.827.0：後六個給水墨同行頁（444）用 */
}));

/* ■ 362_sz_scnfx
 * 內容    : G.SZFX
 *           ・foes(types, n, o)：對話中生出演出用的敵人（_scn：不打人、不掉寶、不算任務擊殺）。o.at＝圍繞點、o.r 半徑、o.from＝從哪裡跑進來
 *           ・wave(n, tx, ty, o)：劍氣——人物播技能動作，劍氣從他面前一路推到目標點，路上的演出敵人一隻一隻被打飛、化成沙／煙
 *           ・dash(n, tx, ty, o)：突刺——人物拖著光衝到目標點，路上的演出敵人被撞飛
 *           ・fall(n, o)：倒下——播倒下動作＋化沙／化光／化零件
 *           ・quake(v)：地震——鏡頭震＋落石塵土
 *           ・clash(a, b)：兵器相擊——火花＋停格
 *           ・arrive(x, y, o)：大型登場——畫面一閃、地面震、塵土與光
 *           ・burst(x, y, name, size)：單發特效（ELFX 名稱）
 *           ・clear()：收掉剩下的演出敵人（化煙）
 *           全部用現有 ELFX 特效，不自己畫線。
 * 依賴    : 205_yskill（ELFX）、03_actors（spawnOni、hitstop、flash）、350（G.SZSTORY）
 */
G.MOD(3280, '362_sz_scnfx', (function () {
  'use strict';
  const H = G.H, SC = G.SC, K = G.FN.hhAt;
  /* ELFX 以「施放者」決定大小：拿一個假的頭目級施放者（有 mv、boss），特效才會是招式大小；圖集第一次用時還沒到 → 一開始先預載 */
  const AC = { x: 0, y: 0, mv: { k: 'scn' }, boss: 1, face: 1, _ysk: null };
  let FXT = 0;
  const fx = (n, x, y, o, life) => { FXT = Math.max(FXT, (life || 45) + 20); if (SC.cam && G.DLG.active()) { const hw = SC.view().vw * 0.42; x = Math.max(SC.cam.x - hw, Math.min(SC.cam.x + hw, x)); }   /* r3.800.0：對話中特效拉回畫面內（落在鏡頭外等於沒演） */ try { const c = Object.assign({}, AC, { x, y, mv: { k: 'scn' } }); G.YSK.ELFX.go(c, n, x, y, Object.assign({ g: 1 }, o || {}), life || 45); } catch (e) {} };   /* r3.800.0：每次特效各用一個假施放者（共用一個會讓前面的特效跟著跳到最後一個位置）*/
  const USE = G.DATA['362_sz_scnfx'].USE;
  (function pre() { const E = G.YSK && G.YSK.ELFX; if (!E || !E.R || !E.ep) return G.WAIT(pre, 300); for (const n of USE) { const c = E.R[n]; if (c && c.im) c.im.forEach(i => { try { E.ep(i); } catch (e) {} }); } })();
  const TQ0 = [];
  const later = (t, f) => { TQ0.push({ t: Math.max(1, t | 0), f }); };
  const L = [];   /* 演出敵人 */
  const live = e => e && e.st !== 'dead' && G.E.includes(e);
  const pose = (n, a) => { if (n && n.un && n.un.act && n.un.act[a]) { n.st = 'act'; n.act = a; n.ms = 0; n.lock = 0; if (a === 'down' || a === 'kneel') { n.lock = a; n.ms = G.ANIM.dur(n.un.act[a]) - 1; } return true; } if (n && n.anim && n.u && n.u.act) { const k = Object.keys(n.u.act).find(q => q === a || q.endsWith('_' + a) || q.indexOf(a) >= 0); if (k) { n.clip = n.u.act[k]; n.ms = 0; return true; } } return false; };   /* 頭目圖集站位（anim）：找名字含這個動作的片段 */
  function kill(e, how, dir) { if (!live(e)) return; const k = K(e.y); e.kb = (dir || (e.x > H.x ? 1 : -1)) * k * 0.5; e.hp = 0; e.st = 'dead'; e.t = 0; e.stun = 0;
    fx(how === 'smoke' ? 'dark_wave' : how === 'light' ? 'holy_burst' : 'burrow_dust', e.x, e.y - k * 0.2, { g: 1 }, 40); if (how !== 'smoke') fx('blood_burst', e.x, e.y - k * 0.45, {}, 30); }
  const S = G.SZFX = {
    L, later: (t, f) => later(t, f), fx: (n, x, y, o, life) => fx(n, x, y, o, life),   /* r3.801.0：給 363 守結界用 */
    foes(types, n, o) { o = o || {}; const T = [].concat(types), lv = Math.max(SC.def.lv || 1, (G.RPG.d().lv || 1)), c = o.at || [H.x + 300, H.y], r = o.r || 260, out = [];
      if (o.cam !== false) S.cam((H.x + c[0]) / 2, (H.y + c[1]) / 2 - K(H.y) * 0.4, o.camT || 150);   /* 鏡頭帶到主角和衝進來的敵人中間 */
      return Promise.resolve(G.ASSET && G.ASSET.enemies ? G.ASSET.enemies(T) : 0).catch(() => 0).then(() => {
        for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + (o.a0 || 0), tx = c[0] + Math.cos(a) * r, ty = c[1] + Math.sin(a) * r * 0.35, p = (SC.snap && SC.snap(tx, ty, 'walk', 160)) || [tx, ty];
          const sx = o.from ? o.from[0] + (Math.random() - 0.5) * 120 : p[0], sy = o.from ? o.from[1] + (Math.random() - 0.5) * 60 : p[1];
          const e = G.spawnOni(sx, sy, 0, lv, T[i % T.length]); if (!e) continue; Object.assign(e, { _scn: 1, noDrop: 1, noExp: 1, stun: 1e8, face: c[0] > e.x ? 1 : -1, _to: o.from ? [p[0], p[1]] : null }); L.push(e); out.push(e); }
        return out; }); },
    wave(n, tx, ty, o) { o = o || {}; if (!n) return; const k = K(n.y), dir = tx >= n.x ? 1 : -1, steps = o.steps || 10, x0 = n.x + dir * k * 0.6, y0 = n.y;
      { const vw = SC.view().vw * 1.3; S.cam(n.x + dir * Math.min(Math.abs(tx - n.x) / 2, vw * 0.3), (n.y + ty) / 2 - k * 0.4, 30 + steps * 3 + 60); }   /* 出手的人一定在畫面裡（站在畫面左右約 2 成的位置） */
      n.face = dir; pose(n, o.clip || 'skill1'); later(2, () => { fx('holy_glint', n.x, n.y - k * 0.6, {}, 30); });
      for (let i = 0; i <= steps; i++) later(8 + i * 3, () => { const u = i / steps, x = x0 + (tx - x0) * u, y = y0 + (ty - y0) * u; fx(o.fx || 'holy_trail', x, y - k * 0.45, { fx: dir }, 40); fx('wing_gust', x, y - k * 0.3, { fx: dir }, 30); if (i % 2 === 0) fx('blade_dance', x, y - k * 0.5, {}, 30);
        for (const e of L) if (live(e) && Math.abs(e.x - x) < k * 0.9 && Math.abs(e.y - y) < k * (o.band || 1.4)) kill(e, o.how || 'sand', dir);
        if (i === 0) { G.hitstop = 6; SC.shake = Math.max(SC.shake || 0, 10); G.flash = 6; } if (i === steps) SC.shake = Math.max(SC.shake || 0, 8); }); },
    dash(n, tx, ty, o) { o = o || {}; if (!n) return; const k = K(n.y), x0 = n.x, y0 = n.y, dir = tx >= x0 ? 1 : -1, N = o.frames || 10; S.cam((x0 + tx) / 2, (y0 + ty) / 2 - k * 0.4, N + 70); n.face = dir; pose(n, o.clip || 'dash') || pose(n, 'skill1');
      fx(o.start || 'fire_burst', x0, y0, { g: 1 }, 34);
      for (let i = 1; i <= N; i++) later(i, () => { const u = i / N; n.x = x0 + (tx - x0) * u; n.y = y0 + (ty - y0) * u; if (n.hx !== undefined) { n.hx = n.x; n.hy = n.y; } if (n.px !== undefined) { n.px = n.x; n.py = n.y; }
        if (i % 2 === 0) fx(o.trail || 'fire_wave', n.x, n.y, { g: 1, fx: dir }, 30); for (const e of L) if (live(e) && Math.hypot(e.x - n.x, (e.y - n.y) * 1.4) < k * 0.9) kill(e, o.how || 'sand', dir); });
      later(N + 1, () => { fx(o.end || 'lightning_strike', tx, ty, { g: 1 }, 38); SC.shake = Math.max(SC.shake || 0, 9); G.hitstop = 5; }); },
    fall(n, o) { o = o || {}; if (!n) return; const k = K(n.y); pose(n, o.clip || 'down') || pose(n, 'hurt'); later(o.delay || 18, () => { fx(o.fx || (o.how === 'light' ? 'holy_burst' : o.how === 'parts' ? 'bone_crush' : 'burrow_dust'), n.x, n.y - k * 0.3, { g: 1 }, 50); SC.shake = Math.max(SC.shake || 0, 5); });
      if (o.fade) later((o.delay || 18) + 10, () => { n.alpha = 0; }); },
    quake(v) { SC.shake = Math.max(SC.shake || 0, v || 10); const k = K(H.y); for (let i = 0; i < 5; i++) later(i * 5, () => fx(i % 2 ? 'drop_dust' : 'press_dust', H.x + (Math.random() - 0.5) * k * 6, H.y - k * (0.5 + Math.random()), { g: 1 }, 40)); },
    clash(a, b, o) { o = o || {}; const x = a && b ? (a.x + b.x) / 2 : (a || b).x, y = a && b ? (a.y + b.y) / 2 : (a || b).y, k = K(y); if (a) pose(a, o.a || 'guard'); if (b) pose(b, o.b || 'atk1');
      later(6, () => { fx('kick_impact', x, y - k * 0.55, {}, 40); fx('cross_cut', x, y - k * 0.6, {}, 45); fx('blast', x, y - k * 0.5, {}, 45); G.hitstop = 3; SC.shake = Math.max(SC.shake || 0, 9); G.flash = 6; });
      later(14, () => { fx('holy_burst', x, y - k * 0.6, {}, 45); fx('stomp_wave', x, y, { g: 1 }, 45); S.quake(6); }); },   /* r3.800.0：對撞加大、兩段（原本太小太短，停格又吃掉特效） */
    arrive(x, y, o) { o = o || {}; const k = K(y); G.flash = 8; SC.shake = Math.max(SC.shake || 0, o.shake || 12); fx(o.fx || 'stomp_wave', x, y, { g: 1 }, 50); fx('dark_wave', x, y, { g: 1 }, 50); later(6, () => fx('drop_dust', x, y, { g: 1 }, 40)); if (o.roar) later(10, () => fx('howl', x, y - k * 0.8, {}, 40)); if (o.h) { fx(o.top || 'holy_glint', x, y - k * o.h * 0.7, {}, 40); later(8, () => fx(o.top2 || 'fire_burst', x, y - k * o.h * 0.55, {}, 45)); } },   /* o.h＝身高（主角倍數）：上半身也冒光 */
    /* 演出鏡頭：看向這個點一段時間（不被對話鏡頭改掉），時間到才放開 */
    /* 往演出敵人那一群推過去：目標＝敵群中心再往外 dist */
    toward(n, dist) { const A = L.filter(live); if (!n || !A.length) return null; const cx = A.reduce((s2, e) => s2 + e.x, 0) / A.length, cy = A.reduce((s2, e) => s2 + e.y, 0) / A.length, dx = cx - n.x, dy = cy - n.y, d = Math.hypot(dx, dy) || 1;
      return [cx + dx / d * (dist || 300), cy + dy / d * (dist || 300) * 0.5]; },
    cam(x, y, dur) { const L0 = G.CAMLOOK = { x, y, scn: 1 }; later(dur || 90, () => { if (G.CAMLOOK === L0) G.CAMLOOK = null; }); },
    /* 依名字找場上的人／頭目（劇情人物、AMB、敵人、頭目戰單位） */
    who(nm) { const ok = o => o && o.x > -999 && o.alpha !== 0 && o.st !== 'dead', vis = o => ok(o) && !(o.alpha < 0.3), nmOk = o => o.name === nm || (o.D && o.D.name === nm);
      const pool = G.NPC.concat(G.E, (G.HW && G.HW.actors) || [], ((G.MALLY && G.MALLY.list) || []).filter(o => o.map === SC.id)), v = pool.find(o => vis(o) && nmOk(o)); if (v) return v;   /* 先找看得到的（淡入卡住的 0.0001 透明度不算） */
      const n = G.NPC.find(o => ok(o) && o.name === nm); if (n) return n;
      const e = G.E.find(o => ok(o) && (o.name === nm || (o.D && o.D.name === nm))); if (e) return e; const enc = G.BOSS && G.BOSS.enc; return enc && enc.name === nm ? enc.units.find(ok) || null : null; },
    /* 劇情裡寫到、但畫面上沒有的大型角色：用頭目圖集站出來（場景結束時跟著收掉）。k＝圖集、hk＝身高（主角倍數） */
    need(nm, k, hk, dx, face) { const o = S.who(nm); if (o) return o; const Q = G.QST, m = G.SZSTORY && G.SZSTORY.cur && G.SZSTORY.cur(); if (!Q || !Q.stand || !m) return null;
      const d = dx == null ? 340 : dx, x = H.x + H.face * d, n = Q.stand({ anim: k, hk: hk || 1.2, nat: 1, name: nm }, x, H.y - 10, m); if (n) { n.face = face || -H.face; n._szShow = 1; n._hkT = hk || 1.2; SH.push(n); } return n; },
    kneel(n) { pose(n, 'kneel') || pose(n, 'down') || pose(n, 'hurt'); },
    burst(x, y, name, life) { fx(name, x, y, { g: 1 }, life || 45); },
    clear() { for (const e of L) if (live(e)) { e.hp = 0; e.st = 'dead'; e.t = 0; fx('dark_wave', e.x, e.y, { g: 1 }, 30); } L.length = 0; } };

  /* ---------- B 級：劇本裡「衝過來」「撞」的地方，一個名字一段演出（351／350 用 { do: () => G.SZFX.cue('名字') }） ---------- */
  const sky = () => SC.cam ? SC.cam.y - SC.view().vh * 0.28 : H.y - 260;
  const front = d => { d = d || 320; const v = SC.view(), cx = SC.cam ? SC.cam.x : H.x, dir = Math.abs(H.x - cx) > 40 ? (H.x < cx ? 1 : -1) : H.face, x = cx + dir * Math.min(d, v.vw * 0.28); return [x, H.y]; };   /* r3.800.0：放在畫面裡、主角的另一側（不再固定離主角 320，常跑到畫面外或被立繪擋住）*/
  const CUE = {
    bandit2: () => { const [x, y] = front(360); S.foes(['sz_bandit_second'], 8, { at: [x, y], r: 220, from: [x + H.face * 260, y - 140] }); S.quake(4); },
    snow: () => { const [x, y] = front(340); burstR(x, y, 'frost_breath', 3); S.foes(['sz_xueguai', 'sz_mengji'], 6, { at: [x, y], r: 240, from: [x + H.face * 300, y] }); },
    shanxiao: () => { const n = S.who('山𤢖'); if (n) S.dash(n, H.x - H.face * 60, H.y, { trail: 'rush_dust', start: 'drop_dust', end: 'kick_impact' }); else { const [x, y] = front(300); S.foes(['sz_xiaoyang'], 1, { at: [x, y], r: 1, from: [x + H.face * 200, y] }); } },
    steam: () => { const [x, y] = front(320); burstR(x, y, 'heat_wave', 3); S.foes(['sz_jueru', 'sz_mengji'], 6, { at: [x, y], r: 230, from: [x, y - 200] }); },
    icewall: () => { const [x, y] = front(380); for (let i = 0; i < 3; i++) later(i * 22, () => { S.quake(9); fx('stone_crack', x, y - 60, {}, 40); fx('ice_spires', x + 40, y, {}, 40); fx('eruption', x - 30, y + 10, {}, 40); }); },
    jiufeng: () => { const [x, y] = front(360); S.foes(['sz_jiufeng'], 1, { at: [x, y], r: 1, from: [x, y - 420] }); later(14, () => S.arrive(x, y, { h: 2.4, top: 'wing_gust', top2: 'holy_glint', shake: 10 })); },
    dijiang: () => { const n = S.who('帝江之影') || S.who('帝江'); if (n) S.dash(n, H.x + H.face * 80, H.y, { trail: 'wing_gust', start: 'dark_wave', end: 'kick_impact' }); else { const [x, y] = front(320); S.foes(['sz_dijiang'], 1, { at: [x, y], r: 1, from: [x + H.face * 240, y] }); } },
    jiaoren: () => { const n = S.who('鮫人'); if (n) S.dash(n, H.x + H.face * 80, H.y, { trail: 'landing_splash', start: 'water_jet', end: 'kick_impact' }); else { const [x, y] = front(300); S.foes(['sz_jiaoren'], 1, { at: [x, y], r: 1, from: [x + H.face * 220, y] }); } },
    jiaoBreath: () => { const n = S.who('蛟'), x = n ? n.x : front(340)[0], y = n ? n.y : H.y; for (let i = 0; i < 5; i++) later(i * 3, () => fx('water_jet', x + (H.x - x) * i / 5, y - 40, {}, 36)); later(16, () => { fx('landing_splash', H.x, H.y, {}, 40); S.quake(5); }); },
    jiaoHit: () => { const n = S.who('蛟'), x = n ? n.x : front(340)[0], y = n ? n.y : H.y; fx('wall_impact', x, y, {}, 45); fx('landing_splash', x, y, {}, 45); S.quake(10); G.hitstop = 6; },
    moonFoes: () => { const [x, y] = front(320); burstR(x, y, 'holy_glint', 4); S.foes(['sz_shuihu', 'sz_jiao'], 6, { at: [x, y], r: 230, from: [x, y + 160] }); },
    /* r3.801.0：地淵戰場的結界在 x=300 一道直線（363）；演出都打在線上 */
    barrierUp: () => { const B = G.SZBAR; if (B) B.up(); for (let i = 0; i < 7; i++) later(i * 5, () => { if (!B) fx('protective_ward', 300, 492 + i * 64, {}, 60); if (i % 2) fx('holy_glint', 300, 470 + i * 64, {}, 40); }); },   /* r3.804.0：光牆正式圖 */
    barrierCrack: () => { const y = Math.max(520, Math.min(840, H.y)); fx('kick_impact', 300, y - 70, {}, 40); fx('stone_crack', 300, y - 40, {}, 50); if (G.SZBAR) G.SZBAR.crack(y); else fx('protective_ward', 300, y, {}, 50); S.quake(10);
      later(34, () => { for (let i = 0; i < 4; i++) later(i * 4, () => { fx('holy_trail', 300, y - 120 + i * 50, {}, 40); fx('holy_glint', 300, y - 100 + i * 50, {}, 36); }); }); },   /* 拳頭打出裂痕 → 伏羲矩尺一劃補回去 */
    shieldRock: () => { for (let i = 0; i < 4; i++) later(i * 7, () => { const y = 520 + i * 95; fx('bone_crush', 300, y - 60, {}, 45); fx('stone_crack', 300, y - 30, {}, 45); if (G.SZBAR) G.SZBAR.crack(y); else fx('protective_ward', 300, y, {}, 40); S.quake(9); });
      later(30, () => { const w = S.who('女媧'); if (w) S.kneel(w); }); },   /* 巨石砸在結界上，女媧跪下一隻膝蓋 */
    shieldDark: () => { for (let i = 0; i < 3; i++) later(i * 8, () => { const y = 560 + i * 120; fx('dark_wave', 330, y, {}, 50); fx('rot_mist', 310, y - 60, {}, 55); fx('stone_crack', 300, y, {}, 45); if (G.SZBAR) G.SZBAR.crack(y); S.quake(7); }); later(26, () => { G.flash = 6; }); },   /* 觸手從地裂竄出打在結界上 */
    potYokai: () => { const p = S.who('壺公'), x0 = p ? p.x : 250, y0 = p ? p.y : 690; fx('inward_vortex', x0, y0 - 80, {}, 40); for (let i = 0; i < 4; i++) later(8 + i * 6, () => { fx('bat_swarm', 300, 560 + i * 80, {}, 45); fx('holy_glint', 300, 540 + i * 80, {}, 36); }); },   /* 壺口飛出小妖補破口 */
    barrierShatter: () => { if (G.SZBAR) G.SZBAR.shatter(); S.quake(14); G.flash = 8; },   /* r3.804.0：門開、結界整片碎 */
    shieldHole: () => { const y = Math.max(520, Math.min(840, H.y)); if (G.SZBAR) G.SZBAR.crack(y, 240); else fx('protective_ward', 300, y, {}, 60); fx('blast', 300, y - 80, {}, 45); S.quake(12); G.flash = 6; later(30, () => { fx('holy_burst', 300, y - 160, {}, 50); fx('holy_burst', 300, y + 40, {}, 50); }); },
    goldCloud: () => { const [x] = front(300), y = sky(); fx('holy_glint', x, y, {}, 60); fx('holy_burst', x, y + 20, {}, 60); later(6, () => fx('holy_trail', x, y + 60, {}, 60)); }
  };
  function burstR(x, y, n, k) { for (let i = 0; i < (k || 3); i++) later(i * 5, () => fx(n, x + (Math.random() - 0.5) * 300, y + (Math.random() - 0.5) * 80, {}, 45)); }

  /* ---------- C 級＋加強（r3.799.0） ---------- */
  const at = (nm, d) => { const n = nm && S.who(nm); return n ? [n.x, n.y] : front(d || 300); };
  Object.assign(CUE, {
    waterDeep: () => { const [x, y] = front(220); fx('waterspout', x, y, {}, 50); later(10, () => fx('holy_glint', x, y - 30, {}, 40)); },
    bloodDoor: () => { const [x, y] = front(160); fx('blood_burst', x, y - 120, {}, 40); later(12, () => { fx('holy_glint', x, y - 160, {}, 50); fx('holy_burst', x, y - 140, {}, 50); S.quake(4); }); },
    circle: () => { const [x, y] = front(300); fx('gd_rune', x, y, {}, 70); fx('dark_wave', x, y, {}, 50); },
    cloudCity: () => { const [x] = front(360), y = sky(); fx('wing_gust', x, y, {}, 60); fx('holy_burst', x, y - 40, {}, 60); later(8, () => fx('holy_glint', x, y - 60, {}, 60)); later(14, () => fx('holy_glint', x - 120, y + 20, {}, 60)); },   /* r3.800.0：天空位置照鏡頭算 */
    iceStair: () => { const [x, y] = front(240); fx('stone_crack', x, y, {}, 45); fx('ice_spires', x + 40, y + 10, {}, 45); S.quake(5); },
    roar: () => { const [x, y] = front(320); fx('howl', x, y - 120, {}, 45); S.quake(12); later(6, () => fx('drop_dust', x, y, {}, 40)); },
    shadowHit: () => { const [x, y] = front(260); fx('dark_wave', x, y, {}, 45); later(8, () => { fx('kick_impact', x - H.face * 80, y - 60, {}, 35); S.quake(6); }); },
    crack: () => { const [x, y] = front(280); fx('stone_crack', x, y, {}, 50); fx('dark_wave', x, y - 20, {}, 50); },
    seal: () => { const [x, y] = at('凌寒仙子', 200); fx('holy_burst', x, y - 40, {}, 55); later(10, () => fx('protective_ward', x, y, {}, 55)); },
    fireSplit: () => { const [x, y] = front(300); fx('fire_wave', x - 120, y, { fx: -1 }, 50); fx('fire_wave', x + 120, y, { fx: 1 }, 50); fx('dark_wave', x, y - 60, {}, 45); },
    qiongqi: () => { const [x, y] = at('屠剛', 260); fx('dark_wave', x, y - 60, {}, 50); later(6, () => { fx('blood_burst', x, y - 120, {}, 40); fx('wing_gust', x, y - 200, {}, 45); S.quake(10); G.flash = 6; });
      later(10, () => { const q = S.need('窮奇', 'b_sz_qiongqi', 2.2, 0); if (q) { q.x = x + (H.x < x ? 1 : -1) * 220; q.y = y - 20; q.face = H.x < q.x ? -1 : 1; S.arrive(q.x, q.y, { h: 2.2, top: 'wing_gust', top2: 'dark_wave', shake: 8 }); } }); },   /* 窮奇真的從他背上撕出來、落在旁邊 */
    collapse: () => { const n = S.who('洛千機'); const [x, y] = n ? [n.x, n.y] : front(200); fx('stone_crack', x, y, {}, 50); later(6, () => { fx('drop_dust', x, y, {}, 45); fx('press_dust', x, y - 20, {}, 45); S.quake(12); if (n) S.fall(n, { delay: 4 }); }); },
    luoFly: () => { const n = S.who('洛千機'); if (!n) return; const dir = n.x > H.x ? 1 : -1; fx('kick_impact', n.x, n.y - 60, {}, 35); G.hitstop = 8; S.dash(n, n.x + dir * 260, n.y - 10, { trail: 'dark_wave', start: 'blood_burst', end: 'drop_dust', clip: 'hurt', frames: 8 }); later(22, () => { fx('rot_mist', n.x, n.y - 40, {}, 50); n.alpha = 0.0001; for (const o of (G.MALLY && G.MALLY.list) || []) if (o.name === '洛千機' && o.map === SC.id) o.szHide = 1; }); },   /* r3.800.0：先飛出去再消失在霧裡（地圖上的洛千機同伴也一起收起來）*/
    heroFly: () => { fx('kick_impact', H.x, H.y - 60, {}, 40); fx('dark_wave', H.x, H.y - 40, {}, 40); G.hitstop = 12; G.flash = 8; S.quake(14); },
    liWave: () => { const n = S.who('李長歌'), t = at('蚩尤', 400); if (n) S.wave(n, t[0], t[1], { steps: 12, band: 1.4 }); },
    clashLi: () => { const a = S.who('李長歌'), b = S.who('蚩尤'); S.clash(a, b, { a: 'skill1', b: 'atk1' }); if (a && b) later(4, () => fx('holy_trail', (a.x + b.x) / 2, a.y - 60, {}, 40)); },
    zeusBolt: () => { const z = S.who('宙斯'), t = at('許珀里翁', 380); if (z) { fx('thunderbolt', z.x, z.y, {}, 30); fx('thunderbolt', (z.x + t[0]) / 2, (z.y + t[1]) / 2, {}, 35); } for (let i = 0; i < 8; i++) later(3 + i * 4, () => fx(i % 2 ? 'thunderbolt' : 'lightning_strike', t[0] + ((i * 37) % 120 - 60), t[1], {}, 50)); later(8, () => { fx('blast', t[0], t[1] - 260, {}, 60); fx('holy_burst', t[0], t[1] - 260, {}, 60); fx('bone_crush', t[0], t[1] - 220, {}, 50); S.quake(14); G.flash = 10; G.hitstop = 8; }); later(20, () => { fx('blast', t[0] - 60, t[1] - 200, {}, 50); S.quake(8); }); },   /* r3.800.0：雷矛加強：落點連打＋日輪位置爆開（雷擊本身很短，靠連打撐住畫面）*/
    iapRock: () => { const s0 = at('伊阿珀托斯', 420); for (let i = 0; i < 6; i++) later(i * 4, () => { const x = s0[0] + (H.x - s0[0]) * i / 6; fx('stone_crack', x, s0[1], {}, 40); fx('stomp_wave', x, s0[1], {}, 36); if (i % 2) S.quake(6); }); },
    hypLance: () => { for (let i = 0; i < 6; i++) later(i * 4, () => fx('holy_strike', H.x + (Math.random() - 0.5) * 500, H.y + (Math.random() - 0.5) * 80, {}, 40)); later(20, () => S.quake(8)); },
    scythe: () => { const k0 = at('克洛諾斯', 380); fx('cross_cut', (k0[0] + H.x) / 2, H.y - 120, {}, 45); later(4, () => { fx('blade_dance', (k0[0] + H.x) / 2, H.y - 100, {}, 45); S.quake(14); G.flash = 8; G.hitstop = 10; }); },
    timeStop: () => { const cx = SC.cam ? SC.cam.x : H.x, vw = SC.view().vw, k0 = at('克洛諾斯', 380); G.flash = 12; fx('gd_rune', cx, H.y + 10, {}, 90); fx('holy_burst', cx, H.y - 150, {}, 60); fx('inward_vortex', k0[0], k0[1] - 120, {}, 70); for (let i = 0; i < 6; i++) later(i * 6, () => fx('holy_glint', cx + (((i * 53) % 100) / 100 - 0.5) * vw * 0.7, H.y - 100 - ((i * 37) % 120), {}, 50)); },   /* r3.800.0：時停：畫面中央地上一圈時紋＋四處閃光 */
  });
  S.cue = k => { const D = G.DLG; if (D && D.list) G.BUSTHIDE = { list: D.list, i: D.i };   /* r3.800.0：演出這兩句旁白先收起半身像，特效不被擋 */ try { CUE[k] && CUE[k](); } catch (e) { console.warn('szfx cue', k, e); } };
  /* 演出敵人：劇情場面（對話與走位）結束就收掉（化煙），不跟正式戰鬥的敵人混在一起 */
  (function hkEnd() { let was = false; const chk = () => { const on = !!((G.DLG && G.DLG.active()) || (G.HW && G.HW.sc)); if (was && !on && L.some(live)) S.clear(); was = on; }; setInterval(() => { try { chk(); } catch (e) {} }, 200); })();
  /* 跑進來的演出敵人：每格往目標點走（對話中照樣動） */
  /* 劇情場景中 STORY.step、STORY.later 都不跑 → 自己的計時器＋每格步進，掛在鏡頭目標（每格一定會算），用 G.t 確保一格只跑一次 */
  const TQ = TQ0; let lastT = -1;
  (function hk() { if (!SC.camTarget) return G.WAIT(hk, 100); const c0 = SC.camTarget.bind(SC); SC.camTarget = function () { if (G.t !== lastT) { lastT = G.t; try { tick(); } catch (e) { console.warn('szfx', e); } } return c0(); }; })();
  function tick() { for (let i = TQ.length - 1; i >= 0; i--) { const q = TQ[i]; if (--q.t <= 0) { TQ.splice(i, 1); try { q.f(); } catch (e) { console.warn('szfx later', e); } } } scnStep(); fixH();
    if (FXT > 0) { FXT--; if (G.DLG && G.DLG.active() && G.fxStep) { try { G.fxStep(); } catch (e) {} } } }   /* 對話中特效不會動 → 演出特效播放期間自己推進 */
  /* 叫出來的頭目圖集：身高照實際待機圖的人形高度換算（hk＝主角身高的幾倍），不然會大得離譜 */
  const SH = [];
  function fixH() { for (let i = SH.length - 1; i >= 0; i--) { const n = SH[i]; if (!G.NPC.includes(n)) { SH.splice(i, 1); continue; } if (!n.u || !n.clip || n._hkOk) continue;
      const f = n.clip.f || []; let vh = 0; for (const q of f) vh = Math.max(vh, q[5] || 0); if (!vh) continue; n.hk = n._hkT * (n.u.refH || 130) / vh; n._hkOk = 1; SH.splice(i, 1); } }
  function scnStep() { for (let i = L.length - 1; i >= 0; i--) { const e = L[i]; if (!G.E.includes(e)) { L.splice(i, 1); continue; } if (e.st === 'dead' || !e._to) continue; const dx = e._to[0] - e.x, dy = e._to[1] - e.y, d = Math.hypot(dx, dy), sp = 7 * SC.depth(e.y);
      if (d < sp) { e.x = e._to[0]; e.y = e._to[1]; e._to = null; e.face = H.x > e.x ? 1 : -1; continue; } e.x += dx / d * sp; e.y += dy / d * sp * 0.7; e.face = dx > 0 ? 1 : -1; } }
  /* 演出敵人不算擊殺、不掉寶；換圖就清掉 */
  (function hkE() { if (!G.STORY || !G.STORY.onEnter) return G.WAIT(hkE, 100); const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function () { L.length = 0; return en0.apply(this, arguments); }; })();
  (function hkK() { const R = G.RPG; if (!R || !R.onKill) return G.WAIT(hkK, 100); const k0 = R.onKill; R.onKill = function (e) { if (e && e._scn) return; return k0.apply(this, arguments); }; })();
}));
