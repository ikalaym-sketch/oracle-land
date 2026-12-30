/* ==========================================================================
 * 檔案    : js/350_sz_story.js
 * 版本    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.866.0  (2026-12-29)　五段一直跑的地圖（第7章追長壁姬、第10章逃往神社、外傳黑松林、終章地宮崩塌、龍的體內）、14張分層地圖縮圖修正
 * 舊版    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.851.0  (2026-12-26)　第七批任務 45 件、獵魔人亞瑟與塞拉（主線、支線、同行）、道場每件一條規則、終章夜晚、擊退任務補怪
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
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
      if (kept) { kept._szM = m; m.C[c.k] = kept; hold(kept, c.act); const q = snap(c.at[0], c.at[1]); if (Math.hypot(kept.x - q[0], kept.y - q[1]) > 24) HW().npcGo(kept, q[0], q[1], c.sp || 2); else if (c.face) kept.face = c.face; }
      else if (c.u) HW().add(c.u, p[0], p[1], c.name, { hk: c.hk }).then(n => { if (!n) return; if (m.dead || SC.id !== m.id) { AMB().remove(n); return; } n.sz = 1; n._szM = m; n.face = c.face || (H.x < n.x ? -1 : 1); if (c.act) hold(n, c.act); if (c.lift) { n._szLift = c.lift; n.x = c.at[0]; n.y = c.at[1]; }   /* r3.771.0：cast 的 act＝一開場就擺好的姿勢（躺著、冰封、跪著） */
        if (c.from) { const q = snap(c.at[0], c.at[1]); HW().npcGo(n, q[0], q[1], c.sp || 2); } m.C[c.k] = n; });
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
  function late(m) { for (const c of m.s.cast) { const o = m.C[c.k]; if (!o) continue; const q = snap(c.at[0], c.at[1]); o.x = q[0]; o.y = q[1]; o.march = 0; o.hold = true; o.st = 'idle'; } }
  function clear(m, all) { m.dead = 1; for (const c of m.s.cast) { const o = m.C[c.k]; if (!o) continue; if (!all && (m.s.keep || []).includes(c.k)) { o._szM = null; continue; } if (o.amb) AMB().remove(o); else G.NPC = G.NPC.filter(x => x !== o); }
    for (const o of m.sts || []) if (o && !o.amb) G.NPC = G.NPC.filter(x => x !== o);
    for (const n of m.ns) if (n && !Object.values(m.C).includes(n)) AMB().remove(n); }
  /* r3.800.0：劇情開場時主角離演出的人太遠（剛進圖、站在地圖邊）→ 先把主角和夥伴帶到人群旁邊，面向他們，鏡頭才拍得到 */
  function gather(m) { const L = ((m.s && m.s.cast) || []).map(c => [m.C[c.k], c.at]).filter(([o, at]) => o && o.x > -999 && G.NPC.includes(o) && at).map(([o, at]) => ({ x: at[0], y: at[1] })); if (!L.length) return;   /* r3.800.0：用站位終點算（從畫面外走進來的人，現在位置還在地圖邊，會把主角帶到出口上被傳走） */
    const cx = L.reduce((a, o) => a + o.x, 0) / L.length, cy = L.reduce((a, o) => a + o.y, 0) / L.length, k = G.HERO_H * SC.depth(cy);
    if (Math.abs(H.x - cx) < k * 3.2 && Math.abs(H.y - cy) < k * 1.2) return; const xs = L.map(o => o.x), W = (SC.def && SC.def.w) || 2400, ok = x => x > 300 && x < W - 300; let dir = H.x < cx ? -1 : 1, edge = dir < 0 ? Math.min(...xs) : Math.max(...xs);
    if (!ok(edge + dir * k * 1.6)) { dir = -dir; edge = dir < 0 ? Math.min(...xs) : Math.max(...xs); }   /* 太靠地圖邊（出口）就站另一邊 */
    const p = (SC.snap && SC.snap(edge + dir * k * 1.6, cy + 10, 'walk', 200)) || [edge + dir * k * 1.6, cy + 10]; H.x = p[0]; H.y = p[1]; H.face = -dir; H.st = 'idle';
    for (const P of (G.PARTY && G.PARTY.list) || []) { P.x = H.x + dir * k * (0.7 + Math.random() * 0.6); P.y = H.y + (Math.random() - 0.5) * 30; P.face = -dir; }
    if (SC.snapCam) SC.snapCam(); }
  function fire(m) { if (m.fired) return; m.fired = 1; G.UI.near = null; const s = m.s; try { if (!s.noGather) gather(m); } catch (e) {}
    const beats = [{ until: () => ready(m) && arrived(m), late: () => late(m), wait: 600 }].concat(s.beats(m.C, m));   /* 剛打完倒下的敵人：05 對話開始時會直接躺平 */
    HW().run(beats, () => { if (s.repeat && s.near) { m.fired = 0; m.armed = 0; } else {   /* 自動開場（near 空）的常駐段落演完就收掉，下次由 freeScenes 重新看 when，免得一打完又重播開場 */ clear(m); if (ST.cur === m) ST.cur = null; } try { s.done && s.done(m.C); } catch (e) { console.warn('sz done', e); } }); }
  /* 同一張圖同時有兩段（例：主線＋碼頭工頭）：排隊，前一段演完再擺下一段；常駐的人（伊莎貝拉）讓位給任務劇情 */
  ST.q = [];
  ST.stage = (s, done) => { const c = ST.cur; if (c && !c.dead && c.id === SC.id) { if (c.s.free && !s.free) clear(c, true); else { ST.q.push([s, done, SC.id]); return null; } }
    const m = ST.cur = spawn(Object.assign({}, s, { done: C => { s.done && s.done(C); done && done(); if (!s.repeat || !s.near) G.STORY.later(20, nextQ); } })); return m; };
  function nextQ() { while (ST.q.length) { const [s, done, id] = ST.q.shift(); if (id !== SC.id) continue; if (ST.cur && !ST.cur.dead && ST.cur.id === SC.id) { ST.q.unshift([s, done, id]); return; } ST.stage(s, done); return; } if (!busy()) freeScenes(); }
  const busy = () => G.mode !== 'play' || G.DLG.active() || SC.trans || (G.HUB && G.HUB.card) || (G.QSTAGE && G.QSTAGE.Z) ||   /* 換場卡片出來了、任務正在演：不插進去 */ (HW() && (HW().sc || HW().fight)) || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || (G.MENU && G.MENU.open);
  (function hk() { if (!G.STORY || !G.STORY.step || !G.STORY.onEnter || !G.HW || !G.AMB || !Q.stand) return setTimeout(hk, 80);
    const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { if (ST.cur) { if (ST.cur.s.free && ST.cur.fired && HW().sc) HW().sc = null;   /* 演到一半就離開這張圖：停掉（原本會跟到下一張圖繼續演，人不在、話還在講） */ ST.cur.dead = 1; ST.cur = null; } ST.q.length = 0; const r = en0.apply(this, arguments); onEnter(id); return r; };
    const sp0 = G.STORY.step.bind(G.STORY); let tk = 0; G.STORY.step = function () { sp0(); const nk = ST.nearK;   /* r3.796.0：判定每 4 格才跑一次，名牌只在那一格出現 → 瘋狂閃爍；其他 3 格沿用同一個名牌 */
      if (nk && (nk.until <= tk || nk.m !== ST.cur || nk.m.fired || busy())) ST.nearK = null; else if (nk && (!G.UI.near || G.UI.near.amb)) G.UI.near = nk.k;
      if (++tk % 4) return; const m = ST.cur; if (!m || m.dead || m.id !== SC.id) { if (tk % 60 === 0 && !busy()) freeScenes(); return; }
      for (const o of Object.values(m.C)) if (o && !o.amb && !G.NPC.includes(o)) G.NPC.push(o);   /* 舊人物站位：被別的系統清掉就補回 */
      if (m.fired || busy()) return; if (!ready(m)) return;
      if (!m.s.near) { fire(m); return; }
      const n = m.C[m.s.near]; if (!n) return; const d = Math.hypot(H.x - n.x, (H.y - n.y) * 1.4), R = m.s.r || 150;
      const tapOnly = m.s.repeat && m.s.near;   /* r3.811.0：常駐的服務型人物（船長、凌寒、守塔老兵、伏羲、昭寧…）走近只出「對話」，點了才開始 */
      if (d >= R || tapOnly) { m.armed = 1; if (d < (tapOnly ? Math.min(R, 140) : R + 90)) {   /* 常駐人物：走到身邊（最多 140）才出對話鈕 */ G.UI.near = { label: m.s.label || n.name || '……', kind: 'talk', run: () => { if (!busy() && ready(m)) fire(m); } }; ST.nearK = { k: G.UI.near, m, until: tk + 4 }; } }
      else if (m.armed || !m.s.walkIn) fire(m); }; })();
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
  (function hkCam() { if (!SC.camTarget || !SC.view) return setTimeout(hkCam, 80); const ct0 = SC.camTarget.bind(SC);   /* 對話中 STORY.step 不跑 → 掛在鏡頭目標上，每格算 */
    SC.camTarget = function () { try { camFrame(); } catch (e) {} return ct0(); }; })();
  /* 演出用小工具 */
  const npcGo = (n, x, y, sp, gone) => { if (n) { const q = snap(x, y); HW().npcGo(n, q[0], q[1], sp || 2, gone); } };
  /* r3.771.0：固定姿勢 hold(人, 動作)：畫的時候換成這個動作（不跑完就換回待機；非循環的停在最後一格）；hold(人) 取消 */
  const hold = (n, a) => { if (!n) return; if (a && n.un && n.un.act && n.un.act[a]) { n._szAct = a; n._szMs = 0; } else n._szAct = null; };
  (function hd() { const d0 = G.drawNpc; if (!d0) return setTimeout(hd, 80); G.drawNpc = function (n) { const rec = n && n._szAct && n.un && n.un.act && n.un.act[n._szAct]; if (!rec && !(n && n._szLift)) return d0.apply(this, arguments);
      const c = G.ctx, lf = (n._szLift || 0) * SC.depth(n.y); if (lf) { c.save(); c.translate(0, -lf); }   /* _szLift：畫高一點（躺在床上），排序仍照腳底 */
      if (!rec) { try { return d0.apply(this, arguments); } finally { if (lf) c.restore(); } }
      const du = rec.f.reduce((s, f) => s + f[6], 0); n._szMs = (n._szMs || 0) + 16.7; n._szMs = rec.loop ? n._szMs % du : Math.min(n._szMs, du - 1);
      const a0 = n.act, m0 = n.ms; n.act = n._szAct; n.ms = n._szMs; try { return d0.apply(this, arguments); } finally { n.act = a0; n.ms = m0; if (lf) c.restore(); } }; })();
  const pose = (n, a, k) => { if (!n) return; if (n.un && n.un.act && n.un.act[a]) { n.st = 'act'; n.act = a; n.ms = 0; n.lock = a === 'down' || a === 'kneel' || a === 'headache' ? a : 0; if (n.lock) n.ms = G.ANIM.dur(n.un.act[a]) - 1; } else if (!n.un && (k || 0) < 40) setTimeout(() => pose(n, a, (k || 0) + 1), 100); };   /* r3.800.0：倒地／跪下停在最後一格，不會自己站回來；對話中人物不更新動畫，直接跳到倒地那格 */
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
  FREE.push({ id: 'szp2', map: 'hub_shrine', when: () => !F().szp2 && DN('hw2') && !DN('hw8') && !(G.XUE && G.XUE.away && G.XUE.away()), near: 'ay', r: 170, label: '提水的女孩',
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
  const SCN = (q, done, run, o) => (G.QSTAGE ? G.QSTAGE.scene(Object.assign({ q, done }, o || {}), run) : done()), OB2 = n => 'a/p/objs/' + n + '.webp', HK9 = y => G.HERO_H * SC.depth(y);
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
      /* 船上 → 對馬・小茂田海灘 */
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
            { do: () => { if (G.SZFX) G.SZFX.cue('waterDeep'); } }, nar('（水面一下子變得很深，深到看不見底。盆底浮出一道裂開的光。）'), say('seimei', '……'), X('晴明大人？'), say('seimei', '這不是這片土地的東西。'),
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
      /* r3.796.0：被攔下的漁船擱在岸邊，海妖從水裡爬上來撞船——清完這一群（含攔船的海妖）才算保住（356 ritual 守護＋一波清完，船用 G01_boat 圖） */
      { t: 'fn', map: 'G07', at: [980, 660], text: '海岸：清除攔船的怪物', run: (q, done) => { if (!G.QSTAGE) return done();
        G.QSTAGE.ritual({ map: 'G07', p: [980, 640], prop: { k: 'szboat', src: 'a/gd/props/G01_boat.webp', wk: 2.6, base: 0.85 }, caster: false, guard: 1, wave: { foes: ['gd_sea_wyrmling', 'gd_draugr'], n: 8, elite: 1 }, hitDmg: 3, dist: 340,
          sigil: false, aura: false, shards: false, inflow: false, marks: [], fin: 'calm', cam: 1.3, sfx: ['b_kappa', 'kappataisho_water_splash', undefined, 1.2],
          title: '清除攔船的怪物', sub: '三艘漁船就是被牠們攔下的', barLabel: '漁船', failTitle: '漁船被撞碎了', doneTitle: '外海清乾淨了', lines: { hit: { who: 'shiro', text: '船身被撞了！' }, near: '海妖撲向漁船了！' } }, done); } },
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
  G.SZSTORY = Object.assign(G.SZSTORY || {}, { luoDrop, scene: () => !!(ST.cur && !ST.cur.dead && ST.cur.id === SC.id), cur: () => ST.cur });   /* r3.798.0：scene()＝這張圖正在演終章劇情（外傳場景自己畫的人物先收起來，不重複） */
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
        beats: (C, m) => [{ say: L(賊('（退到坡上，吹口哨）兄弟們！硬點子！叫後面的上來！'), { do: () => { if (G.SZFX) G.SZFX.cue('bandit2'); } }, nar('（第二波山賊衝下來，數量比剛才多一倍。）'), nar('（坡頂上有人吹了一聲口哨，跟山賊吹的一模一樣。山賊們一起回頭。）')) },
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

  /* ======================= 五之三、第三段　天京山脈（任務 sz3；台詞稿 2026-12-16_0550_SZ_CH3_MOUNTAIN_SCRIPT_v1） ======================= */
  const 二 = t => say('sz_bandit_second', t), 屠 = t => say('sz_tu_gang', t), 屠魔 = t => say('sz_tu_gang_possessed', t), 質女 = t => say('被擄的姑娘', t), 質男 = t => say('被擄的青年', t);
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
        beats: (C, m) => [{ say: L(洛('大路上有三道哨。走這邊，從溪谷繞上去，直接到寨子後門。'), X('你怎麼知道後門？'), 洛('上次接活的時候，被他們追著跑了一整晚。（笑）逃跑的路，記得最清楚。'),
            nar('（溪谷裡，一條長著六隻腳的蛇從石縫爬出來。）'), P('kuzuha', '肥遺……書上說，牠一出現就會大旱。'), 洛('牠出現的時候，通常已經在旱了。……這座山，最近不太對。')) }, luoFight(m)],
        done: () => flag('sz3_path') }),
      /* 挑水的挑夫：肥遺爬過的地方，水全乾了 */
      { t: 'fn', map: 'SZ06', at: [800, 640], text: '天京山道：幫挑水的人趕走肥遺', run: (q, done) => SCN(q, done, S => { S.here('洛千機', '挑夫'); const 挑 = t => say('porter_man|挑夫', t); const M = [[700, 640], [770, 700], [850, 650]].map(([x, y], i) => { S.prop(OB2('obj_mine_bucket'), x + 34, y + 4, { wk: 0.3 }); return S.who(['n_sz_folk_dockman', 'n_sz_folk_drinker', 'n_sz_folk_dockman'][i], '挑夫', x, y, { pid: 'porter_man', face: -1 }); });
          S.pt('m', 760, 690, '挑夫', () => { S.rm('m'); S.say([nar('（溪谷裡一滴水都沒有。三個挑夫坐在石頭上，水桶全是空的。）'), 挑('剛才還有水的！那條蛇一爬過去，溪就乾了！'), 挑('連桶子裡的都乾了。我們挑了半天，在挑空氣！')], () => S.fight('肥遺', [{ t: ['sz_feiyi'], n: 4 }], () => { let i = 0; const f = S.every(() => { if (++i % 12 === 0) S.fx('b_kappa', 'kappataisho_water_splash', { x: 560 + Math.random() * 520, y: 480 + Math.random() * 20, size: HK9(490) * 0.9, by: 'w', anc: 'b', tpf: 4, a: 0.9 }); });
              S.later(40, () => S.say([nar('（石縫裡，慢慢滲出水來。）'), 挑('水回來了！大俠，先喝一口！'), 洛('（接過去，喝了一大口）好水。'), 挑('……我是給他的。')], () => { S.off(f); S.end(); })); })); }, { obj: null, free: 1, kind: 'talk' }); }) },
      /* 第二場　黑虎寨 */
      fn('SZ07', '黑虎寨：從後門進去', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [280, 660], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [380, 630], face: 1 }],
        beats: (C, m) => [{ fn: () => luoDrop(), say: L(nar('（寨子很安靜。安靜得不像有幾百個人住的地方。）'), 鳶('……好臭。'), P('ibaraki', '血的味道。不是人的。是野獸。'),
            二('（從木樓上跳下來，兩把短刀在手上轉）從後門進來？誰告訴你們的？'), 洛('（舉手）我。'), 二('……是你！上次那個紅頭髮的！'), 二('寨主說了，再看到你，就把你的頭掛在門上。'), 洛('寨主說的話這麼多，你都記得？')) }, luoFight(m)] }),
      { t: 'kill', map: 'SZ07', at: [820, 640], text: '黑虎寨：打倒二當家', n: 6, foes: ['sz_bandit_second'], elite: '二當家', eliteT: 'sz_bandit_second', eliteR: 1.15, eliteSub: '黑虎寨' },
      fn('SZ07', '黑虎寨：籠子裡的人', { near: 'hf', r: 190, label: '木籠',
        cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [980, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [880, 620], face: 1 }, { k: 'hf', u: 'n_sz_hostage_f', name: '被擄的姑娘', at: [1220, 600], face: -1 }, { k: 'hm', u: 'n_sz_hostage_m', name: '被擄的青年', at: [1300, 620], face: -1 }],
        keep: ['ay', 'lu'],
        beats: C => [{ fn: () => { luoDrop(); pose(C.hf, 'bound'); pose(C.hm, 'bound'); }, say: L(二('（跪倒，喘氣）……寨主……寨主以前不是這樣的……'), 蒼('什麼意思？'), 二('以前寨主只搶貨，不殺人。三個月前，他從山上回來，眼睛就變紅了……'),
            二('他開始吃生肉。開始……把抓來的人關在籠子裡。'), nar('（寨子深處傳來哭聲。木籠裡關著一對年輕男女，手被麻繩綁著。）')) },
          { fn: () => { pose(C.hf, 'freed'); pose(C.hm, 'freed'); }, say: L(鳶('（一把扯開木籠的門）別怕。'), 質女('你們……你們不是山賊？'), 質男('快走！寨主會聽到——他聽得到所有聲音——'),
            nar('（寨子正中央，一聲像老虎又不像老虎的吼聲。整座木寨都在震。）')) },
          { fn: () => { SC.shake = 8; bye(C.hf, -1); bye(C.hm, -1); }, wait: 40 }],
        done: () => flag('sz3_camp') }),
      /* 第三場　黑虎與窮奇 */
      fn('SZ07', '聚義廳前：黑虎寨主', { near: null,
        cast: [{ k: 'tg', u: 'n_sz_tu_gang', name: '屠剛', at: [1150, 560], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [900, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [820, 620], face: 1 }],
        beats: C => [{ say: L(nar('（一個頭上紋著黑老虎的大漢坐在虎皮椅上。他的眼睛是紅的，背後的影子有一對黑色的翅膀。）'), 屠魔('……後門。（慢慢站起來）我說過，後門要有人守。'), 屠魔('守後門的人呢？'),
            二('（在後面喊）寨主！醒醒啊！寨主！'), 屠魔('（歪著頭）……醒？我從來沒有這麼清醒過。'), 屠魔('我聽得到山裡每一隻老鼠的心跳。我聞得到你們身上……（看向阿鳶，鼻子動了動）……喔？'), 屠魔('好香。……那個小姑娘，留下來。')) },
          { fn: () => { if (C.lu) { npcGo(C.lu, 960, 630, 2.6); pose(C.lu, 'guard'); } }, wait: 30 },
          { say: L(洛('（槍尖一轉，擋在阿鳶前面）這個不行。')) }], keep: ['ay', 'lu'] }),
      bossStep('SZ07', 'sz_tu_gang', '聚義廳前：打倒屠剛', [1150, 600]),
      fn('SZ07', '聚義廳前：從屠剛背上撕出來的東西', { near: null,
        cast: [{ k: 'tg', u: 'n_sz_tu_gang', name: '屠剛', at: [1150, 600], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [880, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [960, 630], face: 1 }],
        beats: C => [{ fn: () => pose(C.tg, 'down'), say: L(屠魔('（單膝跪地，抱著頭）……出去……從我身體裡……出去……！'), { do: () => { if (G.SZFX) G.SZFX.cue('qiongqi'); } }, nar('（他的背裂開一道黑光。一隻長著翅膀的猛虎從他背上撕出來，落在屋頂上。）'), X('那是……！'),
            P('kuzuha', '窮奇。四凶之一。專門吃好人、幫壞人的那隻。'), nar('（窮奇張開翅膀，對著底下的人吼了一聲。）')) }, { fn: () => { SC.shake = 10; }, wait: 20 }], keep: ['ay', 'lu', 'tg'] }),
      bossStep('SZ07', 'sz_qiongqi', '聚義廳前：打倒窮奇', [1250, 600]),
      fn('SZ07', '聚義廳前：屠剛怎麼處置', { near: null,
        cast: [{ k: 'tg', u: 'n_sz_tu_gang', name: '屠剛', at: [1150, 600], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [880, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1240, 540], face: -1 }],
        beats: C => [{ fn: () => pose(C.tg, 'down'), say: L(nar('（窮奇化成黑煙，被風吹散。屠剛躺在地上，紋身褪成灰色，眼睛恢復成普通人的顏色。）'), 屠('（喘著氣）……我……做了什麼……'), 二('寨主！'),
            屠('（看著自己的手）……籠子。我把人關進籠子……'), 蒼('那股力量，是哪裡來的？'), 屠('三個月前……我在山上被官兵追，一個人逃到山頂。'), 屠('有個人坐在石頭上等我。看不清臉……聲音很好聽，一直在笑。'),
            屠('他給我一塊黑色的石頭，說「吞下去，你就再也不會輸了」。'), 屠('（苦笑）……我吞了。然後就什麼都不記得了。'), nar('（洛千機靠在柱子上，沒有說話。）'), 鳶('……一直在笑的人。'),
            P('yorimitsu', '這個男人做的事，不能全怪那塊石頭。可是也不能全怪他。'),
            { choice: [
              { label: '殺了屠剛', then: [{ do: () => { F().sz_tugang = 'kill'; G.SAVE.markDirty(); } }, 蒼('（拔刀）……那些被你關進籠子的人，不會說「不能全怪你」。'), 屠('（閉上眼睛）……動手吧。這樣比較乾淨。'),
                { do: () => { if (G.SZFX) G.SZFX.fall(C.tg); } }, nar('（屠剛倒下。二當家跪在旁邊，沒有出聲。）'), 二('……寨子散了。兄弟們，各自回家吧。')] },
              { label: '放了屠剛', then: [{ do: () => { F().sz_tugang = 'spare'; G.SAVE.markDirty(); } }, 蒼('（收刀）你走吧。把寨子散了，把搶來的東西還回去。'), 屠('（愣住）……你不殺我？'),
                蒼('殺你的那塊石頭已經碎了。剩下的，你自己還。'), 屠('（慢慢跪下，對著寨子裡的木籠磕了一個頭）……屠剛這條命，記下了。'), 二('寨主……'), 屠('不是寨主了。……走，把籠子拆了。')] }] }) },
          { fn: () => { if (F().sz_tugang === 'spare') { C.tg.st = 'idle'; bye(C.tg, 1); } else if (C.tg) C.tg.alpha = 0.0001; }, wait: 30 }],
        done: () => flag('sz3_tiger'), keep: ['ay', 'lu'] }),
      /* 第四場　深坑 */
      fn('SZ08', '山脈洞穴：往宮殿走', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [260, 660], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [380, 630], face: 1 }],
        beats: (C, m) => [{ say: L(洛('二當家說，寨主三個月前就是從這個洞的方向下山的。'), 洛('洞裡往下走，有一座很老的宮殿。山下的人都說那是「天京的根」。'), X('……你又知道？'), 洛('（聳肩）槍客嘛，到處聽故事。'),
            nar('（洞越走越深。牆上開始出現刻痕——跟墜子不一樣的花紋，是一個一個方形的印。）')) }, luoFight(m)] }),
      /* 洞裡有嬰兒在哭：過去看，或先丟一塊石頭 */
      { t: 'fn', map: 'SZ08', at: [800, 640], text: '山脈洞穴：往哭聲那邊走', run: (q, done) => SCN(q, done, S => { S.here('洛千機', '阿鳶'); const eye = [0, 1, 2, 3, 4].map(i => S.pet('sz_yayu', 1180 + (i % 3) * 90, 560 + i * 46, 0.9, { face: -1, a: 0, ph: i * 200 })); S.sky({ night: 1, k: 0.75 }); S.lamp(() => [G.H.x, G.H.y - HK9(G.H.y) * 0.6], 2.6, 0.4);
          S.pt('c', 900, 640, '哭聲', () => { S.rm('c'); S.ask([鳶('有小孩！'), 洛('等等。這種地方，哪來的小孩。')], [['過去看看', [nar('（哭聲停了。黑暗裡，亮起好幾雙眼睛。）')], 1], ['先丟一塊石頭', [nar('（石頭落地。哭聲停了一下，又哭得更大聲。）'), 洛('被石頭打到的小孩，不是這樣哭的。')], 2]], v => { let a = 0; const f = S.every(() => { a += 0.04; eye.forEach(n => { n.a = Math.min(1, a); }); if (a < 1) return; S.off(f); eye.forEach(n => S.drop(n)); const fin = () => S.later(20, () => S.say([鳶('……牠學的，是誰的哭聲？'), nar('（沒有人回答。）')], () => { S.sky({}); S.end(); }));
                S.fight(v === 1 ? '被猰貐圍住了' : '搶先動手', [{ t: ['sz_yayu'], n: v === 1 ? 5 : 4 }], fin); if (v === 2) { let k = 0; const g = S.every(() => { k++; for (const e of G.E) if (e.type === 'sz_yayu' && !e._st9 && !(e.delay > 0) && e.st !== 'dead') { e._st9 = 1; e.stun = Math.max(e.stun || 0, 130); } if (k > 200) S.off(g); }); } }); }); }, { obj: null, free: 1 }); }) },
      fn('SZ08', '山脈洞穴：地面塌陷', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1100, 640], face: 1 }, { k: 'lu', u: U_LUO, name: '洛千機', at: [1000, 620], face: 1 }],
        beats: C => [{ fn: () => { luoDrop(); SC.shake = 6; }, say: L(nar('（腳下一陣晃動。阿鳶站的那塊地面裂開了。）'), 鳶('——！'), 洛('小心！')) },
          { fn: () => { npcGo(C.ay, 900, 650, 3); pose(C.lu, 'fall'); SC.shake = 10; }, wait: 10 },
          { until: () => !C.ay.march && (settle(C.ay), true), late: () => { C.ay.x = 900; C.ay.march = 0; settle(C.ay); }, wait: 240 },
          { fn: () => { if (C.lu) C.lu.alpha = 0.0001; }, say: L({ do: () => { if (G.SZFX) G.SZFX.cue('collapse'); } }, nar('（洛千機一把將阿鳶推回蒼真那邊。他自己腳下的地面整塊塌下去。）'), 蒼('洛千機！'), nar('（黑暗裡傳來很遠很遠的落地聲。然後什麼都聽不到了。）'),
            鳶('（趴在坑邊）洛千機！洛千機——！'), X('……太深了。下不去。'), P('hayate', '底下有風。很深，可是有出口。……他不一定死了。'), 鳶('（握緊拳頭，手在發抖）……他是為了推開我。'), 蒼('往下走。找別的路下去。')) }],
        done: () => flag('sz3_fall') }),
      /* 第五場　守印的巨獸 */
      fn('SZ09', '地下宮殿入口：青銅大門', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [300, 660], face: 1 }],
        beats: () => [{ say: L(nar('（洞底是一座半埋在岩石裡的古老宮殿。青銅大門緊閉，門前站著一排青銅鑄成的人偶，眼睛是空的。）'), P('enno', '這些不是神像。……是機關。有人做的。'),
            nar('（大門前，一隻只有一條腿的巨獸慢慢站起來。牠的皮像生了銅綠的青銅，眼睛一隻像太陽、一隻像月亮。）'), X('一條腿……是夔。'), P('takemikazuchi', '牠吼起來，會是雷。'),
            nar('（夔王低下頭，聞了聞空氣。牠的視線越過蒼真，停在阿鳶身上。牠停了很久。）'), nar('（然後牠抬起頭，吼了一聲。洞頂的石頭紛紛落下。）')) }, { fn: () => { SC.shake = 9; }, wait: 20 }], keep: ['ay'] }),
      bossStep('SZ09', 'sz_kui_king', '地下宮殿入口：打倒守護巨獸・夔王', [1150, 620]),
      fn('SZ09', '地下宮殿入口：夔王趴下了', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [900, 640], face: 1 }],
        beats: () => [{ say: L(nar('（夔王跪倒，沒有死。牠用頭輕輕頂了一下青銅大門，然後趴下，閉上眼睛。）'), 鳶('……牠不是要殺我們。'), X('牠在守這扇門。守了很久很久。'),
            nar('（青銅大門上有三塊圓形的封印石，每塊刻著不同的方位，都轉錯了方向。）'), P('enno', '做這個機關的人，很講道理。只要照著印的方向轉，就會開。')) }], keep: ['ay'] }),
      { t: 'look', map: 'SZ09', at: [1060, 470], label: '左邊的封印石', text: '轉正三塊封印石　1／3', lines: [nar('（封印石轉了半圈，跟門上的方印紋對齊了。石頭亮了一下。）')] },
      { t: 'look', map: 'SZ09', at: [1150, 470], label: '中間的封印石', text: '轉正三塊封印石　2／3', lines: [nar('（第二塊封印石轉正。大門上的方印紋又亮起一個。）')] },
      { t: 'look', map: 'SZ09', at: [1240, 470], label: '右邊的封印石', text: '轉正三塊封印石　3／3', lines: [nar('（第三塊封印石轉正。三個方印紋一起亮起來。門開了一條縫。）')] },
      fn('SZ09', '地下宮殿入口：整座山在搖', { near: null, cast: [{ k: 'ay', u: U_AY, name: '阿鳶', at: [1000, 640], face: 1 }],
        beats: C => [{ fn: () => { flag('sz_ward'); SC.shake = 14; }, say: L(nar('（——整座山在搖。）'), nar('（不是一下、兩下。是從很深很深的地底，一路往上翻。）'), X('蒼真！洞要塌了！'),
            nar('（宮殿的大門被震開。裡面最深處，有一座空空的石台——上面什麼都沒有。）'), 鳶('（被搖得站不穩）那個石台……本來有東西……'), nar('（門兩邊的青銅人偶，一個接一個，睜開了眼睛。）'),
            P('ibaraki', '那些人偶在動——！'), 蒼('走！先出去！')) },
          { fn: () => { SC.shake = 16; }, wait: 30 }],
        done: () => { flag('sz3_quake'); } }),
      /* r3.866.0：洞塌下來，往洞口跑 */
      { t: 'fn', map: 'SZ09', text: '往洞口跑', run: (q, done) => G.QSTAGE.runTo('Q_run_cave', q, () => { done(); SC.trans = { t: 0, to: 'SZ06', at: [420, 600] }; }) },
      { t: 'cut', map: 'SZ06', lines: L(nar('（一行人從山腳的岩縫裡爬出來。天快亮了。回頭看，整座山的半邊塌了下去。）'), nar('（遠處的林子裡，幾個青銅人偶搖搖晃晃地往山外走去。）')) },
      /* 第六場　被刮掉的名字 */
      fn('SZ05', '天京城內：回報地下宮殿的事', { near: 'zn', r: 210, label: '昭寧公主',
        cast: [{ k: 'zn', u: U_ZN, name: '昭寧公主', at: [760, 610], face: 1 }, { k: 'pe', u: 'n_sz_pei_wenzheng', name: '裴文正', at: [880, 600], face: -1 }, { k: 'ay', u: U_AY, name: '阿鳶', at: [640, 650], face: 1 },
          { k: 'hf', u: 'n_sz_hostage_f', name: '被擄的姑娘', at: [420, 620], face: 1 }, { k: 'hm', u: 'n_sz_hostage_m', name: '被擄的青年', at: [340, 640], face: 1 }],
        beats: (C, m) => [{ say: L(質女('是你們！謝謝……謝謝你們！'), 質男('我們回家了。真的回家了。')) },
          { fn: () => { bye(C.hf, -1); bye(C.hm, -1); }, wait: 20 },
          { say: L(() => F().sz_tugang === 'spare' ? [昭('你放了屠剛？（想了很久）……我想親自去見他一面。問他，為什麼要把人關進籠子。')]
              : [昭('……屠剛死了。（沉默）我會讓人把寨子裡的人一個一個問清楚。被逼的，就放回家。')],
            裴('（臉色很差）昨晚的地震，整座城都感覺到了。'), 裴('剛剛宮裡收到消息……山裡的地下宮殿，本來供著「崆峒印」——天京建城時就在的神器，傳說是龍族的寶物。'), 裴('印不見了。石台是空的。'),
            蒼('我們到的時候，石台已經是空的。'), 裴('（看著他）……我相信你們。可是朝中有人不會信。'), 昭('誰敢說是他們拿的，我第一個不答應。'),
            鳶('（小聲）……那個時候，地震是從底下開始的。不是山自己在動。好像有人在下面，把什麼東西拉開了。')) },
          { say: L(昭('說好的。跟我來。'), nar('（宮中書庫。竹簡和絲帛一層一層疊到屋頂。昭寧踩著木梯，抽出一卷很舊的地圖。）'), 昭('找到了。……這個花紋，跟妳的墜子一樣。'), 昭('上面寫著，這是「西南山裡的一個古老部族」的紋。'),
            鳶('族名呢？'), 昭('（把絲帛攤開，族名的地方被刀刮掉了）……被刮掉了。很久以前就被刮掉了。'), 裴('（低聲）打輸的那一邊，名字常常會被刮掉。'), 鳶('（手指按在被刮掉的地方）……西南。'),
            昭('我會再幫妳找。書庫很大，總會有別的記載。')) },
          { fn: () => { HW().add('n_sz_clerk', 1500, 560, '書吏', {}).then(n => { if (!n) return; n.sz = 1; m.C.cl = n; m.ns.push(n); npcGo(n, 990, 620, 2.8); }); }, wait: 10 },
          { until: () => m.C.cl && !m.C.cl.march && (settle(m.C.cl), true), late: () => { const n = m.C.cl; if (n) { n.x = 990; n.y = 620; n.march = 0; settle(n); } }, wait: 360 },
          { fn: () => faceTo(m.C.cl, C.zn), say: L(吏('（跑進來）小、小姐！城門口有個紅頭髮的人，一身都是灰，說要找東邊來的劍士！')) },
          { fn: () => { npcGo(C.ay, 260, 640, 3); HW().add(U_LUO, 60, 630, '洛千機', {}).then(n => { if (!n) return; n.sz = 1; m.C.lu = n; m.ns.push(n); npcGo(n, 180, 630, 2); }); }, wait: 10 },
          { until: () => m.C.lu && !m.C.lu.march && !C.ay.march && (settle(m.C.lu), settle(C.ay), true), late: () => { const n = m.C.lu; if (n) { n.x = 180; n.y = 630; n.march = 0; settle(n); } C.ay.x = 260; C.ay.march = 0; settle(C.ay); }, wait: 420 },
          { fn: () => { faceTo(C.ay, m.C.lu); faceTo(m.C.lu, C.ay); }, say: L(nar('（洛千機靠在牆上，衣服破了好幾處，臉上都是土，看到阿鳶，笑了。）'), 洛('喲。……沒事吧，小姑娘？'), 鳶('（停在他面前，眼眶紅了）……你才是。'),
            洛('我在底下繞了一整晚。（拍拍身上的灰）底下很深，有一座很大的宮殿，然後地就開始搖，我就一路往上爬，爬到天亮。'), 蒼('你在底下，有看到什麼嗎？'),
            洛('（看著他，笑容沒變）黑漆漆的，什麼都看不到。……怎麼，你們看到了什麼？'), 蒼('一座空的石台。'), 洛('空的啊。（嘆氣）那可麻煩了。'), 洛('對了，小姑娘的墜子，有查到什麼嗎？'),
            鳶('西南山裡的古老部族……名字被刮掉了。'), 洛('（想了一下）這樣的話……我聽過一個傳說。北邊的長白山上，有一位女仙，活了很久很久，天下的古事她都知道。'), 洛('去問她，說不定比翻書快。'),
            X('長白山……很遠嗎？'), 洛('有點遠。（伸懶腰）不過，我陪你們去。反正我也閒著。'), P('kuzuha', '（小聲）……他掉下去的時候，風是往下吹的。可是他說他往上爬了一整晚。'),
            P('hayate', '（小聲）底下有出口的。我說過。……他只是找到了而已吧。')) }],
        done: () => { flag('sz3_done'); flag('sz_lib1'); } })] });

  /* ======================= 六、往返：伊莎貝拉（序章之後常駐兩邊碼頭） ======================= */
  FREE.push({ id: 'sz_isa_g06', map: 'G06', when: () => !!F().sz_pre_done, near: 'is', r: 130, label: '伊莎貝拉', repeat: 1, walkIn: 1, cast: [{ k: 'is', u: 'n_ep_isabella', name: '伊莎貝拉', at: [1300, 630], face: -1 }],
    beats: () => [{ say: [伊('要去神州？'), { choice: [{ label: '前往琅琊港', then: [伊('好。升帆。'), go('SZ01', [1300, 470])] }, { label: '再等一下', then: [伊('想好了再來。')] }] }] }] });
  FREE.push({ id: 'sz_isa_sz01', map: 'SZ01', when: () => !!F().sz1_land, near: 'is', r: 130, label: '伊莎貝拉', repeat: 1, walkIn: 1, cast: [ISA1],
    beats: () => [{ say: [伊('要回去的話，跟我說。'), { choice: [{ label: '回兩岸城的港口', then: [伊('好。風是往東吹的。'), go('G06', [1250, 640])] }, { label: '再待一下', then: [伊('別跑太遠，小姑娘也是。')] }] }] }] });

  G.SZSTORY = Object.assign(G.SZSTORY || {}, { stage: ST.stage, free: FREE });
  /* r3.770.0：第四段以後寫在 351_sz_story2（同一套站位劇情與小工具，從這裡交出去） */
  G.SZK = { Q, F, SC, H, act, HW, AMB, say, nar, L, X, P, PN, team, xueHere, flag, go, fn, bossStep, ST, FREE, pose, hold, npcGo, bye, faceTo, settle, snap, luoJoin, luoDrop, luoFight,
    U_AY, U_LUO, U_ZN, STAND_IN, LOCKS: [], 蒼, 鳶, 雪, 洛, 昭, 裴, 吏, 屠, 二 };
})();
