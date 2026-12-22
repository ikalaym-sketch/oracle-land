/* ==========================================================================
 * 檔案    : js/333_dojo_map.js
 * 版本    : r3.797.0  (2026-12-18)　切磋給職業經驗；升段後老師稽古（招式各 +1 級）
 * 舊版    : r3.752.0  (2026-12-14)　師範「劍豪再戰」改開再戰頁；出任務的弟子不在道場（DJ.away／uncast）、後日談
 * 舊版    : r3.749.0  (2026-12-14)　切磋測試入口 DUEL.test；道場五人共用步伐、擊昏技、震波
 * 舊版    : r3.748.0  (2026-12-14)　赤糸威大鎧反彈改紅光回擊、測試頁重整 8 頁、素材總表＋14 張素材圖、任務頁頁籤合併
 * 舊版    : r3.744.0  (2026-12-14)　劍豪與道場戰鬥照頭目契約：劍豪決鬥約 270 秒、合戰劍豪約 90 秒、切磋／升段逐段變難、踢館者、踉蹌門檻改時間制
 * 舊版    : r3.743.0  (2026-12-14)　道場／劍豪：人物身高以主角為基準統一、對話去章節字眼、敵方劍豪登錄圖鑑、劍豪圖鑑補故事與原型、任務頁列出道場任務／稽古掛札／劍豪傳聞、玄武館加入據點
 * 說明    : 一、地圖：T_dojo（本館，D01）、T_dojo_yard（庭院，D02）。河岸町左側掛注連繩大屋門口進本館；本館西＝庭院、南＝河岸町；庭院東＝本館、南＝河岸町。
 *           二、人物（CAST）：玄齋、堅田、鬼塚、千鶴、新八都已是正式動作包（n_dj_<代號>＝地圖人物、dj_<代號>＝敵人圖，r3.702.0 換上）。
 *               之後新人物：python3 tools/pack_unit.py <資料夾> n_<代號>（會讀動作包自己的畫布錨點）→ npcs.json 加一行 → RAT 加身高比例 → CAST 填 npc／foe。
 *           三、事件（全部只看 rpg.dojo，不受測試頁「跳劇情」影響；只有測試頁「道場」區塊會改段位）：
 *               ・第 1 章第 2 張地圖（W_R01_02）：未入門且還沒遇過 → 弟子正在打 1 隻妖怪；打倒後對話（期間不生怪），選擇後恢復生怪。
 *               ・入門：鬼塚帶到道場 → 玄齋 → 對新八（入門測試）→ 學會心眼、技 1。
 *               ・升段試合：找堅田申請；推薦條件（第三、四批任務／劍豪完成前，暫以主角等級代替：初段 15、二段 30、三段 45、四段 60、五段 75；免許皆傳＝劍豪 8 位＋第 11 章）。
 *               ・弟子切磋：找各弟子；打到對方 30% 血結束、主角不會死；戰中弟子喊操作提示。
 *           四、決鬥：單挑（夥伴退場），對手 30% 血＝落敗跪下，主角 30% 血＝輸（不扣東西）。
 * 存檔    : rpg.dojo.met（第 1 章遇過）、rpg.dojo.r（段位）
 * 依賴    : 332_dojo（G.DOJO）、295_newmaps（河岸町）、20_npc（G.AMB）、49_party（DUEL.on solo）、53_quest（QST.load）、05_dialog、02_scene（auto 生怪）
 * ========================================================================== */
'use strict';
(function () {
  const DJ = G.DOJO, H = G.H, SC = G.SC; if (!DJ) return;
  const DM = 'T_dojo', DY = 'T_dojo_yard', KA = 'T_kawagishi', CH1 = 'W_R01_02';
  const say = (who, text) => ({ who, text }), act = fn => ({ do: fn }), HH = () => G.HERO_H, S = y => SC.depth(y), st = () => DJ.st();
  /* DJ.LIVE 維持 false：存檔入門後（rpg.dojo.on＝1）才對該存檔啟用制度，舊存檔不會突然鎖技能 */

  /* ---------- 二、人物 ---------- */
  const CAST = DJ.CAST = {
    gensai: { n: '嶽山玄齋', npc: 'n_dj_gensai', foe: 'dj_gensai', fs: 1, at: [1115, 266], pose: 'seiza' },
    katada: { n: '堅田', npc: 'n_dj_katada', foe: 'dj_katada', fs: 1, at: [700, 640] },
    onizuka: { n: '鬼塚', npc: 'n_dj_onizuka', foe: 'dj_onizuka', fs: 1, at: [600, 520] },
    chizuru: { n: '千鶴', npc: 'n_dj_chizuru', foe: 'dj_chizuru', fs: 1, at: [1000, 460] },
    shinpachi: { n: '新八', npc: 'n_dj_shinpachi', foe: 'dj_shinpachi', fs: 1, at: [740, 520] } };
  const HINT = {
    chizuru: ['打中就馬上按下一招，別等！', '先挑起來，再往下砸！', '招式可以接成一串，三個鍵輪著按看看。'],
    onizuka: ['第二下按住不放——看，招變了吧？', '停一下再按，也會變！', '蓄力的時候不要怕，撐住！'],
    katada: ['奧義條滿了就放，別存著。', '等我出完招再放，才打得到。', '技能有冷卻，按完記得換招式接。'],
    shinpachi: ['師兄說，被打之前先閃！', '舉刀架住，再還手！', '被包圍的時候，先往旁邊跑！'],
    gensai: ['慢了。', '眼睛不要看刀，看肩膀。', '……就是這樣。'] };
  const OPEN = { onizuka: '來啊！今天我一定贏！', chizuru: '請指教。', katada: '把你上次的壞習慣改掉了沒有？', shinpachi: '師兄！我想到一招新的！', gensai: '來。' };
  const END = { onizuka: '再來一場！……不了，我腳在抖。', chizuru: '謝謝指教。下次我會贏。', katada: '還行。明天繼續。', shinpachi: '我有沒有進步？有吧？有吧！', gensai: '嗯。' };

  /* 玄齋的敵人圖（同一張圖集，動作改名對應敵人 idle／walk／attack／hit／death） */
  /* 敵人圖：同一張人物圖集，動作改名對應敵人 idle／walk／attack／hit／death（有動作包的人才建） */
  const RAT = { gensai: 0.975, katada: 1, chizuru: 0.9375, shinpachi: 0.8125, onizuka: 1.1 };
  (function regFoe() { if (!G.ENEMY_IDX) return setTimeout(regFoe, 200);
    for (const k in RAT) { const id = 'dj_' + k; if (G.ENEMY_IDX[id]) continue;
      fetch('a/p/n_' + id + '.json?v=' + G.VER).then(r => r.json()).then(j => { const a = j.act;
        G.ENEMY_IDX[id] = { pages: j.pages, vm: j.refH, v2: 1, ratio: RAT[k], act: Object.assign({}, a, { attack: a.atk1, hit: a.hurt, death: a.kneel }) }; }).catch(() => {}); } })();

  /* ---------- 一、地圖 ---------- */
  const SCN = {
    [DM]: { name: '玄武館・本館', w: 1672, h: 941, outer: [[255, 288], [1035, 288], [1035, 296], [1200, 296], [1200, 288], [1428, 288], [1520, 330], [1636, 405], [1636, 842], [1330, 842], [1030, 852], [1030, 941], [640, 941], [640, 852], [330, 842], [32, 842], [32, 420], [150, 360]],   /* r3.729.0：本館換新圖（比例修正），重描可走範圍 */
      obstacles: [], nodes: { south_arrival: [836, 800], west_arrival: [200, 430], center: [836, 560] }, start: [836, 800],
      portals: [{ id: 'south', to: KA, rect: [640, 905, 1030, 941], arrival: [836, 800] }, { id: 'west', to: DY, rect: [36, 330, 150, 425], arrival: [200, 430] }] },
    [DY]: { name: '玄武館・庭院', w: 1672, h: 941, outer: [[120, 571], [239, 518], [263, 428], [629, 401], [990, 394], [1266, 439], [1342, 486], [1414, 430], [1488, 391], [1574, 415], [1538, 455], [1488, 434], [1421, 507], [1442, 558], [1584, 640], [1534, 708], [1185, 731], [1155, 671], [1073, 671], [1055, 742], [1055, 941], [692, 941], [692, 742], [676, 671], [591, 671], [572, 737], [328, 737], [217, 682], [224, 612]],
      obstacles: [], nodes: { east_arrival: [1440, 470], south_arrival: [870, 860], center: [800, 560] }, start: [1440, 470],
      portals: [{ id: 'east', to: DM, rect: [1480, 395, 1578, 450], arrival: [1440, 470] }, { id: 'south', to: KA, rect: [692, 900, 1055, 941], arrival: [870, 860] }] } };
  function inPoly(x, y, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  function reg() { const SS = G.D && G.D.scenes; if (!SS || !SS[KA]) return setTimeout(reg, 200);
    for (const id in SCN) { if (SS[id]) continue; const d = JSON.parse(JSON.stringify(SCN[id])); Object.assign(d, { ch: 0, region: 'wind', town: true, safe: true }); SS[id] = d; if (G.WORLD && G.WORLD.meta) G.WORLD.meta[id] = { ch: 0, region: 'wind', town: true, safe: true };
      const W = G.WALK; if (W && W.M) { const s = 4, w = Math.ceil(d.w / s), h = Math.ceil(d.h / s), m = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inPoly(x * s + 2, y * s + 2, d.outer)) m[y * w + x] = 1;
        const k = { w, h, s, m, portals: {} }; k.d = W.dist(k.m, k.w, k.h); W.M[id] = k; try { W.apply(id); } catch (x) {} } }
    const P = SS[KA].portals = SS[KA].portals || []; if (!P.find(p => p.id === 'dojo')) P.push({ id: 'dojo', to: DM, rect: [180, 468, 300, 504], arrival: [240, 548] }, { id: 'dojo_yard', to: DY, rect: [-99, -99, -98, -98], arrival: [240, 548] }); }   /* arrival＝在本圖的出現點；dojo_yard 只給庭院回來時定位用 */
  reg();

  /* ---------- 人物站位 ---------- */
  const live = {}; let gen = 0;
  function cast() { if (SC.id !== DM || !G.AMB) return; for (const k in CAST) { if (DJ.away && DJ.away(k)) continue;   /* r3.752.0：跟主角出任務的弟子不在道場 */ if (live[k] === 1 || (live[k] && G.NPC.includes(live[k]))) continue; const c = CAST[k], g = gen; live[k] = 1;   /* 1＝載入中，避免重複生；g＝進圖世代，換圖後才回來的就收掉 */
      G.AMB.add(c.npc, c.at[0], c.at[1], { name: c.n, hold: 1, pace: 0, onTalk: () => talk(k) }).then(n => { if (!n) { delete live[k]; return; } if (SC.id !== DM || g !== gen) { if (g === gen) delete live[k]; G.AMB.remove(n); return; } n.djc = k; n.onTalk = () => talk(k);   /* 67_cast 會把 onTalk 換成委託選單，這裡蓋回來 */ n.face = k === 'gensai' || k === 'katada' ? -1 : 1; if (c.pose) { n.act = c.pose; n.lockAct = c.pose; } if (c.fs !== 1) n.r = (n.r || 1) * c.fs; live[k] = n; }).catch(() => { delete live[k]; }); } }
  function regrid(id) { const d = G.D && G.D.scenes && G.D.scenes[id], src = SCN[id], W = G.WALK; if (!d || !src || !W || !W.M) return; d.outer = JSON.parse(JSON.stringify(src.outer)); d.portals = JSON.parse(JSON.stringify(src.portals)); d.nodes = Object.assign({}, src.nodes);   /* r3.732.0：每次進館都照本檔外框重建可走格（舊快取外框只到地板中段） */
    const s = 4, w = Math.ceil(d.w / s), h = Math.ceil(d.h / s), m = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inPoly(x * s + 2, y * s + 2, d.outer)) m[y * w + x] = 1;
    const k = { w, h, s, m, portals: {} }; k.d = W.dist(k.m, k.w, k.h); W.M[id] = k; try { W.apply(id); } catch (x) {} if (SC.id === id) { SC.def = d; try { SC.y0 = Math.min(...d.outer.map(p => p[1])); SC.y1 = Math.max(...d.outer.map(p => p[1])); } catch (x) {} } }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); gen++; if (id === DM || id === DY) regrid(id); for (const k in live) delete live[k]; if (id === DM) G.STORY.later(30, cast); if (id === CH1) G.STORY.later(40, ch1); };

  /* ---------- 二之二、道場生活（r3.726.0）：弟子練習、師範代巡場、師範偶爾下座走動 ----------
   * AMB.step 之後接手動作與位置（ms 自己累加，不被 idle 重設）；主角靠近或對話中就停下面向主角；切磋隱藏中不管。
   * 站位用 LIFE 表（換新本館圖後只改這裡的座標）。 */
  const LIFE = {
    chizuru: { at: [1000, 460], face: -1, mode: 'suburi' },
    onizuka: { at: [600, 520], face: 1, mode: 'pairA' },
    shinpachi: { at: [740, 520], face: -1, mode: 'pairB' },
    katada: { mode: 'patrol', pts: [[700, 640], [900, 560], [540, 610], [860, 420]] },
    gensai: { mode: 'master', seat: [1115, 266], step: [1115, 330], pts: [[960, 430], [760, 620], [900, 540]] } };
  const TALK = {
    katada: ['腰再低一點。', '刀不要只用手揮。', '呼吸跟著刀走。', '新八，腳！', '鬼塚，太用力了。', '千鶴，好。再來一百下。'],
    gensai: ['……', '嗯。', '慢了。', '眼睛看肩膀。'],
    onizuka: ['喝！', '再來！'], shinpachi: ['痛……再一次！', '師兄，慢一點……'], chizuru: ['……九十八、九十九。'] };
  const LF = {}, rp = a => a[Math.floor(Math.random() * a.length)];
  const hasA = (n, a) => !!(n.un && n.un.act && n.un.act[a]), durA = (n, a) => { const r = n.un && n.un.act && n.un.act[a]; return r ? r.f.reduce((t, f) => t + (f[6] || 100), 0) : 600; };
  function setA(n, a, loop) { const L = LF[n.djc]; if (!hasA(n, a)) a = hasA(n, 'idle') ? 'idle' : a; if (L.a !== a) { L.a = a; L.ms = 0; L.loop = !!loop; } }
  function walkTo(n, L, x, y, sp) { const dx = x - n.x, dy = y - n.y, d = Math.hypot(dx, dy); if (d < 3) { n.x = x; n.y = y; return true; }
    const v = Math.min(d, sp * S(n.y)); n.x += dx / d * v; n.y += dy / d * v; if (Math.abs(dx) > 2) n.face = Math.sign(dx); setA(n, 'walk', 1); return false; }
  function say1(n, k, p) { if (Math.random() < p && G.AMB.bubble) G.AMB.bubble(n, rp(TALK[k]), 120); }
  function lifeStep() { if (SC.id !== DM || G.mode !== 'play') return;
    for (const k in LIFE) { const n = live[k]; if (!n || n === 1 || !G.NPC.includes(n) || n._djHide) continue;
      const C0 = LIFE[k], L = LF[k] || (LF[k] = { a: '', ms: 0, t: 60 + Math.random() * 120, ph: 0, i: 0 });
      if (!L.init) { L.init = 1; if (C0.at) { n.x = C0.at[0]; n.y = C0.at[1]; n.px = n.x; n.py = n.y; n.face = C0.face; } }
      L.ms += 16.7; L.t--;
      const near = Math.hypot(H.x - n.x, (H.y - n.y) * 1.5) < 70, busy = G.DLG && G.DLG.active();
      if ((near || busy) && L.ph !== 'seat') { if (Math.abs(H.x - n.x) > 6) n.face = Math.sign(H.x - n.x); setA(n, 'idle', 1); L.t = Math.max(L.t, 40); }
      else if (C0.mode === 'suburi') {   /* 素振り：一二三段 → 喘口氣 */
        if (L.ph === 'rest') { setA(n, 'idle', 1); if (L.t <= 0) { L.ph = 0; L.i = 0; } }
        else { const a = ['atk1', 'atk2', 'atk3'][L.i % 3]; setA(n, a); if (L.ms >= durA(n, a)) { L.i++; L.a = ''; if (L.i >= 6 + Math.floor(Math.random() * 4)) { L.ph = 'rest'; L.t = 90 + Math.random() * 120; say1(n, k, 0.25); } } }
        n.face = C0.face; }
      else if (C0.mode === 'pairA' || C0.mode === 'pairB') {   /* 對打：鬼塚打、新八擋；偶爾換手；新八偶爾被打中 */
        const P = LF.pair || (LF.pair = { t: 0, atk: 'onizuka', n: 0, hit: 0 }), me = C0.mode === 'pairA' ? 'onizuka' : 'shinpachi';
        if (me === 'onizuka') { P.t++; if (P.t > 150) { P.t = 0; P.n++; P.hit = Math.random() < 0.3; if (P.n % 4 === 0) P.atk = P.atk === 'onizuka' ? 'shinpachi' : 'onizuka'; } }
        n.face = C0.face; const ph = P.t;
        if (ph < 40) setA(n, 'idle', 1);
        else if (P.atk === me) { const a = me === 'onizuka' && P.n % 3 === 2 ? 'skill' : ['atk1', 'atk2'][P.n % 2]; if (ph < 40 + durA(n, a) / 16.7) setA(n, a); else setA(n, 'idle', 1); if (ph === 60) say1(n, k, 0.15); }
        else { if (P.hit && ph >= 58 && ph < 58 + durA(n, 'hurt') / 16.7) setA(n, 'hurt'); else if (ph >= 44 && ph < 110) setA(n, 'guard', 1); else setA(n, 'idle', 1); } }
      else if (C0.mode === 'patrol') {   /* 師範代：走到下一點 → 看著弟子講一句 → 下一點 */
        if (L.ph === 'stop') { const tg = ['chizuru', 'onizuka', 'shinpachi'].map(q => live[q]).filter(q => q && q !== 1).sort((a, b) => Math.abs(a.x - n.x) - Math.abs(b.x - n.x))[0]; if (tg && Math.abs(tg.x - n.x) > 6) n.face = Math.sign(tg.x - n.x);
          setA(n, L.t > 90 ? 'talk' : 'idle', 1); if (L.t <= 0) { L.ph = 0; L.i = (L.i + 1) % C0.pts.length; } }
        else { const q = C0.pts[L.i]; if (walkTo(n, L, q[0], q[1], 0.55)) { L.ph = 'stop'; L.t = 200 + Math.random() * 160; say1(n, k, 0.6); } } }
      else if (C0.mode === 'master') {   /* 師範：正坐 → 起身 → 下座走一圈看弟子 → 回座 */
        if (!L.ph) { n.x = C0.seat[0]; n.y = C0.seat[1]; L.ph = 'seat'; L.t = 1500 + Math.random() * 1500; }
        if (L.ph === 'seat') { if (near || busy) { if (Math.abs(H.x - n.x) > 6) n.face = Math.sign(H.x - n.x); } else n.face = -1; setA(n, 'seiza', 1); if (L.t <= 0 && !busy && !near) { L.ph = 'up'; L.a = ''; } }
        else if (L.ph === 'up') { setA(n, 'stand'); if (L.ms >= durA(n, 'stand')) { L.ph = 'go'; L.i = 0; L.path = [C0.step].concat(C0.pts.slice().sort(() => Math.random() - 0.5).slice(0, 2)); } }
        else if (L.ph === 'go') { const q = L.path[L.i]; if (walkTo(n, L, q[0], q[1], 0.4)) { if (L.i === 0) L.i++; else { L.ph = 'watch'; L.t = 160 + Math.random() * 120; say1(n, k, 0.4); } } }
        else if (L.ph === 'watch') { setA(n, 'idle', 1); n.face = n.x > 700 ? -1 : 1; if (L.t <= 0) { L.i++; L.ph = L.i < L.path.length ? 'go' : 'back'; } }
        else if (L.ph === 'back') { const q = L.bi ? C0.seat : C0.step; if (walkTo(n, L, q[0], q[1], 0.4)) { if (!L.bi) L.bi = 1; else { L.bi = 0; L.ph = 'sit'; L.a = ''; } } }
        else if (L.ph === 'sit') { setA(n, 'stand'); L.rev = 1; if (L.ms >= durA(n, 'stand')) { L.rev = 0; L.ph = 'seat'; L.t = 2400 + Math.random() * 2400; } } }
      /* 套用：動畫時間自己算（反向播起身＝坐下） */
      const rec = n.un && n.un.act && n.un.act[L.a]; if (rec) { const T = durA(n, L.a); let m = L.loop || rec.loop ? L.ms % T : Math.min(L.ms, T - 1); if (L.rev) m = T - 1 - m; n.act = L.a; n.ms = m; }
      n.st = 'idle'; n.lockAct = null; } }
  { const as0 = G.AMB.step; G.AMB.step = function () { as0.apply(this, arguments); try { lifeStep(); } catch (x) { console.warn('dojo life', x); } }; }
  /* 稽古掛札：在本館畫出看板（95_board 的 G.SIGN 會依深度排序畫） */
  { const dm1 = G.STORY.drawMarks.bind(G.STORY); G.STORY.drawMarks = function () { if (SC.id === DM && G.SIGN && st().on && st().r >= 0) { const m = (G.HUB && G.HUB.marks || []).find(q => q.id === 'djbd'); if (m) { const B = G.DOJO.board && G.DOJO.board.BD(), fresh = B && B.offer && B.offer.some(o => !o.acc && !o.done); G.SIGN(m.x, m.y, 1.5, fresh ? 1.9 : 0); m.lh = 1.62; } } return dm1.apply(this, arguments); }; }

  /* ---------- 三、對話 ---------- */
  const REQ = [0, 15, 30, 45, 60, 75];   /* 推薦條件暫代：主角等級（第三、四批任務／劍豪完成後換成正式條件） */
  function canRank() { const r = st().r; if (r < 0 || r >= 6) return [false, '']; if (DJ.req) return DJ.req(r);   /* 334 接手：任務＋劍豪推薦條件 */ const lv = G.RPG.d().lv || 1;
    if (r === 5) { const k = Object.keys(st().kw || {}).filter(id => /^(hayashizaki|bokuden|ittosai|togo|sekishusai|kojiro|musashi|nobutsuna)$/.test(id)).length, ch = G.HUB && G.HUB.cur ? G.HUB.cur() : 1; return [k >= 8 && ch >= 12, '八位劍豪都要過手，眼前這場大亂也得先平定。']; }
    return [lv >= REQ[r + 1], '再多練一陣子。']; }
  DJ.uncast = k => { const n = live[k]; if (n && n !== 1 && G.AMB) G.AMB.remove(n); delete live[k]; };   /* r3.752.0：接下同行任務後，那位弟子馬上離開道場 */
  function talk(k) { const o = st(), r = o.r; { const af = r >= 0 && DJ.after && DJ.after(k); if (af) return G.DLG.start(af, () => G.STORY.later(1, () => talk(k))); }   /* r3.752.0：後日談 */
    if (r < 0) { if (k === 'onizuka') return G.DLG.start([say('鬼塚', '喔！你來了！要入門的話，我帶你去見師範！'), { choice: [{ label: '入門', then: [act(() => G.STORY.later(1, entry))] }, { label: '再想想', then: [say('鬼塚', '想通了再來找我！')] }] }]);
      const T = { gensai: '……', katada: '還不是門下的人，就別在道場裡亂走。', chizuru: '要入門，找鬼塚。', shinpachi: '你要入門嗎？鬼塚師兄在那邊！' }; return G.DLG.start([say(id(k), T[k])]); }
    const L = DJ.qOpts ? DJ.qOpts(k) : [];   /* 334：委託／回報 */
    if (k === 'katada') { const [ok, why] = canRank(); L.push({ label: '申請升段', then: [act(() => G.STORY.later(1, () => ok ? rankUp() : G.DLG.start([say('堅田', r >= 6 ? '你已經免許皆傳了。' : '還不夠。' + why)])))] }); }
    if (k === 'gensai' && G.CMB2 && G.CMB2.lesson) L.push({ label: '稽古・普攻的三條路', then: [say('玄齋', '普攻不是只有一條路。連點、壓住、停半拍——三種按法，三種刀。'), say('玄齋', '不用對手。對著空氣出刀就好。'),
      act(() => G.STORY.later(1, () => G.CMB2.lesson(() => { G.SAVE.data.flags.dj_brLesson = 1; G.SAVE.markDirty(); G.DLG.start([say('玄齋', '……三條路都走過了。'), say('玄齋', '壓住的，重；停一下的，快。看場面選。')]); })))] });   /* r3.715.0 */
    if (k === 'gensai') { L.push({ label: '心得', then: [act(() => G.STORY.later(1, openKG))] }); L.push({ label: '劍豪再戰', then: [act(() => G.STORY.later(1, () => DJ.rpage ? DJ.rpage() : G.DLG.start(DJ.rematch ? DJ.rematch() : [say('玄齋', '……還沒有你能請來的人。先去外面走走吧。')])))] });   /* r3.752.0：改開再戰頁 */   /* 336 接手 */ }
    if (k !== 'gensai' || r >= 5) L.push({ label: '切磋', then: [act(() => G.STORY.later(1, () => spar(k)))] });
    L.push({ label: '離開', then: [] });
    G.DLG.start([say(id(k), k === 'gensai' ? '……什麼事。' : k === 'katada' ? '稽古不能停。有什麼事？' : k === 'onizuka' ? '師兄！今天也來打一場嗎！' : k === 'chizuru' ? '……有事嗎？' : '師兄！'), { choice: L }]); }
  const id = k => k === 'gensai' ? '玄齋' : CAST[k].n;
  function openKG() { try { const M = G.MENU; M.show(); M.goto('修練'); const n = M.OPTS['修練'].list().length; M.sel.tcat = n - 1; } catch (x) {} }

  /* ---------- 入門 ---------- */
  function entry() { if (SC.id !== DM) { G.HUB.travel(0, '鬼塚領著你們走進了玄武館……', [], DM); G.STORY.later(140, entry); return; }
    G.DLG.start([say('鬼塚', '師範！我帶了一個人來！'), say('玄齋', '……聽見了。不用那麼大聲。'), say('玄齋', '你叫什麼名字？'), say('蒼真', '蒼真。'), say('玄齋', '那把刀，是你的？'),
      say('蒼真', '家裡傳下來的。'), say('玄齋', '……嗯。新八，你跟他打一場。'), say('新八', '欸？我？'), say('玄齋', '用木刀。蒼真，你也用木刀。打到誰先站不穩為止。'), say('千鶴', '（小聲）師範是想看你怎麼對付比你弱的人。'),
      act(() => duel([{ k: 'shinpachi', lv: -3, h: 0.5, a: 0.6 }], won => won ? G.DLG.start([say('新八', '哇啊……我連碰都碰不到……'), say('玄齋', '你剛才有好幾次可以直接打倒他，你都收手了。為什麼？'), say('蒼真', '他是小孩。'),
        say('玄齋', '……那就好。刀很快的人很多，知道什麼時候不用砍的人很少。'), say('玄齋', '今天起，你是玄武館的人。先從最基本的學起。'),
        act(() => { const o = st(); o.on = 1; o.r = Math.max(o.r, 0); o.met = 1; G.SAVE.markDirty(); G.RPG.recalc && G.RPG.recalc(); G.UI.banner('玄武館　入門', '學會心眼・技 1 開放'); }),
        say('堅田', '我是師範代堅田。之後的稽古由我負責。偷懶的話，我會讓你知道。'), say('新八', '師兄，你剛才好強！之後教我好不好？')]) : G.DLG.start([say('玄齋', '……再來一次。')]), '入門測試')) ]); }

  /* ---------- 升段試合 ---------- */
  const RK = [
    { f: [{ k: 'chizuru', h: 0.8, a: 0.8 }], pre: [say('堅田', '你最近出去辦了不少事。師範說可以讓你試初段了。'), say('千鶴', '對手是我。不要以為我是女的就會讓你。')],
      post: [say('千鶴', '……哼。比之前像樣多了。'), say('玄齋', '初段。從今天起，你可以在稽古場教新八了。'), say('新八', '真的嗎！')] },
    { f: [{ k: 'onizuka', h: 1.0, a: 1.0 }], pre: [say('鬼塚', '終於輪到我了！我等這天很久了！'), say('堅田', '鬼塚，不准用全力把地板打穿。上次修了三天。')], post: [say('鬼塚', '哈哈哈！好痛！可是好爽快！'), say('玄齋', '二段。')] },
    { f: [{ k: 'katada', h: 1.2, a: 1.1 }], pre: [say('堅田', '我不會手下留情。你要是輸了，下個月的掃除全歸你。'), say('新八', '師兄加油！地板很大喔！')], post: [say('堅田', '……可以。三段，名副其實。')] },
    { f: [{ k: 'katada', h: 0.9, a: 1.0 }, { k: 'onizuka', h: 0.9, a: 1.0 }], pre: [say('玄齋', '四段，兩個一起上。'), say('鬼塚', '欸？師範，這樣不公平吧——對他不公平！'), say('玄齋', '真正的戰場，沒有人會排隊等你。'), say('堅田', '鬼塚，左邊。'), say('鬼塚', '好！')],
      post: [say('玄齋', '四段。今天教你一件事——'), say('玄齋', '對方的刀砍過來的時候，你的刀也正在動，那就別躲。迎上去。')], note: '學會無刀取' },
    { f: [{ k: 'gensai', lv: 6, t: 'ch', h: 0.7, a: 1.0 }], pre: [say('玄齋', '今天我來。'), say('千鶴', '（小聲）師範已經五年沒有親自下場了……'), say('玄齋', '我只用七成。你要是連七成都接不住，就回去再練。')],
      post: [say('玄齋', '……五段。'), say('玄齋', '你的奧義，我看過了。太急。從今天起，好好學。')], note: '奧義開放' },
    { f: [{ k: 'gensai', lv: 12, t: 'ch', h: 1.0, a: 1.2 }], pre: [say('玄齋', '今天，我用全力。'), say('千鶴', '師範……'), say('玄齋', '蒼真。你第一次來的時候，我問你那把刀是誰的。你說是家裡傳下來的。'),
      say('玄齋', '我年輕的時候，跟著師父去過一次環谷神社。那裡的老神主給我們看過一把刀的刀路圖。'), say('玄齋', '說是三百年前，守在神社的一個劍士留下來的。'), say('玄齋', '你揮刀的方式，跟那張圖一模一樣。'),
      say('玄齋', '我不知道那個劍士是誰。可是我知道，他的刀，是守人的刀。'), say('玄齋', '來。讓我看看，你守得住什麼。')],
      post: [say('玄齋', '……我輸了。'), say('玄齋', '蒼真。免許皆傳。'), say('玄齋', '從今天起，你可以教別人了。'), say('新八', '師兄！第一個徒弟是我！'), say('鬼塚', '喂！我先來的！'), say('千鶴', '……恭喜。'),
        say('堅田', '掃除的事，我會幫你跟新八說，以後他負責。'), say('新八', '欸——！')], note: '免許皆傳・可轉職劍聖' }];
  function rankUp() { const o = st(), r = o.r, R = RK[r]; if (!R) return;
    G.DLG.start(R.pre.concat([act(() => duel(R.f.map(q => ({ k: q.k, lv: (q.lv || 0) + r })), won => {
      if (!won) return G.DLG.start([say('堅田', '起來。輸一次，不會死。準備好了再來申請。')]);
      G.DLG.start(R.post.concat([act(() => { o.r = r + 1; G.SAVE.markDirty(); G.RPG.recalc && G.RPG.recalc(); G.UI.banner('玄武館　' + DJ.RANKN[o.r], R.note || ('技能等級上限 ' + DJ.CAP[o.r])); })]), () => G.STORY.later(90, () => teach(r + 1))); }, DJ.RANKN[r + 1] + '試合'))])); }
  /* r3.797.0：升段後的稽古——老師親自教一招，目前這把武器已學會的招式各 +1 級（不超過新段位的上限、不花技能點） */
  const TEACH = [null,
    [say('堅田', '初段了。那今天起，教你收刀。'), say('堅田', '你的招式打完，刀總是停在外面。對面要是還站著，你就空了一拍。'), say('堅田', '最後一下砍完，刀尖回到對方的喉嚨。……對，再一次。'), say('堅田', '一百次。做完再走。')],
    [say('鬼塚', '師兄！二段了！我教你我最拿手的！'), say('鬼塚', '踩下去！不是用腳尖，是整個腳掌！地板會響，刀才會重！'), say('堅田', '……鬼塚，地板。'), say('鬼塚', '我、我很小力了啦！'), say('鬼塚', '師兄你也來！一、二——踩！')],
    [say('堅田', '三段。招式已經會了，現在要讓它變成你的。'), say('堅田', '同一招，對著木樁打三百次。第一百次會累，第兩百次會煩，第三百次——'), say('堅田', '手會自己動。那才叫型。'), say('新八', '（小聲）師兄，我幫你數！')],
    [say('千鶴', '師範教了你怎麼迎上去。我教你另一半。'), say('千鶴', '什麼時候不要迎。'), say('千鶴', '對方的刀比你長，就往裡走半步；比你短，就退半步。間合不是量出來的，是感覺出來的。'), say('千鶴', '……來，拿長木刀的是我。你試試。')],
    [say('玄齋', '奧義不是一招。是你整個人。'), say('玄齋', '你出奧義之前，會先吸一口氣。對手也看得到。'), say('玄齋', '把那口氣藏起來。吸的時候，刀已經在路上了。'), say('玄齋', '……再來。這次，我看不到你吸氣。')],
    [say('玄齋', '最後一課。'), say('玄齋', '新八，過來。蒼真，你來教他今天那一招。'), say('新八', '欸！師兄要教我了嗎！'), say('玄齋', '教人的時候，你會發現自己哪裡還不懂。'), say('玄齋', '那些不懂的地方，就是你接下來要走的路。')]];
  function teach(r) { const L = TEACH[r]; if (!L) return; G.DLG.start(L.concat([act(() => { const W = G.WPN, d = G.RPG.d(); if (!W || !W.LIST) return; const cap = DJ.CAP[r] || 10; d.wsk = d.wsk || {}; let n = 0;
      for (const sk of ((W.cur() && W.cur().sk) || [])) { const lv = W.lv(sk.id); if (lv >= 1 && lv < cap) { d.wsk[W.key(sk.id)] = lv + 1; n++; } }
      G.SAVE.markDirty(); G.RPG.recalc && G.RPG.recalc(); if (G.VX && G.VX.ring) G.VX.ring({ x: H.x, y: H.y, r1: 2.2, life: 28, col: '255,220,150' });
      G.UI.banner('稽古　' + DJ.RANKN[r], n ? '這把武器已學會的招式各升 1 級（' + n + ' 招）' : '先學會招式，下次稽古就能升級'); })])); }
  DJ.teach = teach;

  /* ---------- 弟子切磋 ---------- */
  function spar(k) { G.DLG.start([say(id(k), OPEN[k]), act(() => duel([{ k, lv: 0, h: 1.0, a: 0.9 }], won => { G.DLG.start([say(id(k), END[k])]); if (won && DJ.onSpar) DJ.onSpar(k); if (won) { const d = G.RPG.d(); d.gold = (d.gold || 0) + 30 + (d.lv || 1) * 4; try { G.JXP && G.JXP.pct && G.JXP.pct(k === 'gensai' ? 0.10 : k === 'katada' ? 0.05 : 0.02, '切磋　' + id(k)); } catch (x) {}   /* r3.797.0：切磋給職業經驗（門生 2%／師範代 5%／師範 10%） */ G.SAVE.markDirty(); } }))]); }

  /* ---------- 四、決鬥 ---------- */
  const DU = DJ.DUEL = { on: null, test: (k, cb) => duel([{ k, lv: 0, h: 1.0, a: 0.9 }], cb || (() => {})) };
  /* r3.744.0 切磋／升段試合數值照頭目契約（284）：打到剩三成就結束，所以實際要打掉七成。
   *  q.t 契約級別（預設小頭目 60 秒）、q.h 血量倍率、q.a 攻擊倍率（小頭目攻擊 ×1.6 起跳，跟踢館者同一基準）。 */
  function djStat(e, q) { const B = G.BAL; if (!B || !B.bossHP) return; const d = G.RPG.d(), h = Math.max(1, (d.lv || 1) + (d.pk || 0)), t = q.t || 'mini';
    e.hp = e.hpMax = Math.max(1, Math.round(B.bossHP(h, t) * (q.h || 1))); e.atk = Math.max(1, Math.round(B.bossAtk(h, t) * 1.6 * (q.a || 1))); e.def = G.LVS.def(h); }
  function duel(L, done, ttl) { if (DU.on) return; const types = L.map(q => CAST[q.k].foe);
    (G.QST.load(types) || Promise.resolve()).then(() => { const lv = G.RPG.d().lv || 1, foes = [];
      G.DUEL.on = { solo: 1, map: SC.id, downs0: 1e9 }; try { G.PARTY.sync(); } catch (x) {}   /* map：94_gojo 換圖才結束；downs0：不走五條的敗北 */
      if (SC.id === DM) { H.x = 700; H.y = 680; H.face = 1; }   /* 本館：站到稽古場中央 */
      const k = HH() * S(H.y); L.forEach((q, i) => { const c = CAST[q.k], n = live[q.k]; if (n) n.alpha = 0, n._djHide = 1;
        const x = H.x + H.face * k * (1.6 + i * 0.6), y = H.y + (i ? 40 : 0), e = G.spawnOni(x, y, 0, Math.max(1, lv + (q.lv || 0)), c.foe); if (!e) return;
        e.name = c.n; e._dj = 1; e._djk = q.k; e.face = -H.face; e.noDrop = 1; e.noExp = 1; djStat(e, q); if (c.fs !== 1) e.scale = (e.scale || 1) * c.fs; foes.push(e); });
      DU.on = { foes, done, t: 0, hi: 0 }; G.STORY.later(2, () => G.UI.banner((ttl || '切磋') + '　' + L.map(q => CAST[q.k].n).join('・'), '木刀・打到對方站不穩為止')); }); }
  function finish(won) { const D0 = DU.on; if (!D0) return; DU.on = null; for (const e of D0.foes) { const i = G.E.indexOf(e); if (i >= 0) G.E.splice(i, 1); }
    for (const k in live) { const n = live[k]; if (n && n._djHide) { n.alpha = 1; n._djHide = 0; } }
    G.DUEL.on = null; try { G.PARTY.sync(); } catch (x) {} H.hp = Math.max(H.hp, Math.round(H.hpMax * 0.3)); H.inv = 60; G.STORY.later(20, () => D0.done && D0.done(won)); }
  /* 不會打死：對手扣到 30% 停、主角扣到 30% 停 */
  (function hkD() { if (!G.damageOni) return setTimeout(hkD, 80); const d0 = G.damageOni; G.damageOni = function (e) { if (!e || !e._dj) return d0.apply(this, arguments);
    const pad = e.hpMax; e.hp += pad; const r = d0.apply(this, arguments); e.hp -= pad; if (e.st === 'dead') e.st = 'idle';
    if (e.hp <= e.hpMax * 0.3) { e.hp = Math.ceil(e.hpMax * 0.3); e._djDown = 1; e.stun = 999; } return r; }; })();
  (function hkT() { if (!G.GROW || !G.GROW.taken) return setTimeout(hkT, 80); const t0 = G.GROW.taken; G.GROW.taken = function (d) { let v = t0.apply(this, arguments); if (DU.on && H.hp - v < H.hpMax * 0.3) { v = Math.max(0, H.hp - Math.ceil(H.hpMax * 0.3)); DU.on.lost = 1; } return v; }; })();
  (function hkS() { if (!G.step) return setTimeout(hkS, 80); const s0 = G.step; G.step = function () { const r = s0.apply(this, arguments); const D0 = DU.on; if (!D0 || G.mode !== 'play') return r;
    D0.t++; if (D0.lost) { finish(false); return r; } if (D0.foes.length && D0.foes.every(e => e._djDown || !G.E.includes(e))) { finish(true); return r; }
    if (D0.t % 300 === 120) { const e = D0.foes.find(q => !q._djDown && G.E.includes(q)); const L = e && HINT[e._djk]; if (L) bub(e, L[(D0.hi++) % L.length]); } return r; }; })();
  /* 戰鬥中的提示泡泡 */
  const BUB = []; function bub(e, t) { BUB.push({ e, t, life: 180 }); }
  (function hkU() { if (!G.UI || !G.UI.draw) return setTimeout(hkU, 80); const u0 = G.UI.draw; G.UI.draw = function () { const r = u0.apply(this, arguments);
    try { const ctx = G.ctx; for (let i = BUB.length - 1; i >= 0; i--) { const b = BUB[i]; if (--b.life <= 0 || !G.E.includes(b.e)) { BUB.splice(i, 1); continue; } const p = SC.toScreen(b.e.x, b.e.y - HH() * S(b.e.y) * 1.15), fs = 13 * G.FS(); p.y = Math.max(p.y, 170 + fs); p.x = Math.min(p.x, G.LW * 0.62);   /* 不壓到小地圖 */
      ctx.save(); ctx.globalAlpha = Math.min(1, b.life / 20); ctx.font = '700 ' + fs + 'px ' + G.FONT; const w = ctx.measureText(b.t).width + 18; ctx.fillStyle = 'rgba(250,244,230,.95)'; G.rr(p.x - w / 2, p.y - fs - 14, w, fs + 14, 8); ctx.fill();
      ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = '#3a2a1a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.t, p.x, p.y - fs / 2 - 7); ctx.restore(); } } catch (x) {} return r; }; })();

  /* ---------- 第 1 章：村裡的弟子 ---------- */
  /* 有劇情怪還活著就先等（不動主線戰鬥），清空後才開始；結束後恢復原本的生怪狀態 */
  let a0 = null;
  function ch1() { const o = st(); if (SC.id !== CH1 || o.r >= 0 || o.met) { a0 = null; return; }
    if (a0 === null) { a0 = SC.auto; SC.auto = false; if (a0) G.E = G.E.filter(e => e.ally); }   /* 一般生怪的圖：清掉雜兵直接開始；劇情控制的圖：停生怪、等劇情戰打完 */
    if (G.DLG.active() || G.E.some(e => !e.ally && e.st !== 'dead' && e.hp > 0)) return G.STORY.later(60, ch1);
    { const k = HH() * S(H.y), q = (SC.snap && SC.snap(H.x + H.face * k * 3, H.y, 'open', 200)) || [H.x + H.face * k * 3, H.y], cx = q[0], cy = q[1], ppl = []; const T = [['onizuka', -0.9, -0.3], ['chizuru', -0.6, 0.5], ['shinpachi', -1.5, 0.2]];
      T.forEach(([c, dx, dy]) => G.AMB.add(CAST[c].npc, cx + dx * k, cy + dy * k, { name: CAST[c].n, hold: 1, onTalk: () => {} }).then(n => { if (n) { n.face = 1; if (CAST[c].fs !== 1) n.r = (n.r || 1) * CAST[c].fs; ppl.push(n); } }).catch(() => {}));
      const e = G.spawnOni(cx + k * 0.6, cy, 0, SC.def.lv || 1); if (!e) { SC.auto = a0; a0 = null; return; } e._djCh1 = 1; e.noDrop = 0;
      G.UI.toast('前方有人在跟妖怪打鬥！');
      const wait = () => { if (SC.id !== CH1) { a0 = null; for (const n of ppl) G.AMB.remove(n); return; } if (G.E.includes(e) && e.st !== 'dead' && e.hp > 0) return G.STORY.later(20, wait);
        G.DLG.start([say('村民', '就是山那邊，晚上一直有怪聲……'), say('鬼塚', '放心！我們就是聽說這邊有妖怪，才特地從兩岸城趕過來的！'), say('千鶴', '……是師範叫我們來的。你別講得好像是自己要來。'),
          say('新八', '啊！是那個在山裡打妖怪的劍士！'), say('鬼塚', '喔？就是你？我是兩岸城玄武館的鬼塚。這是千鶴，那個小不點是新八。'), say('新八', '我不是小不點！'), say('千鶴', '你的刀，是誰教的？'),
          say('蒼真', '沒人教。自己揮出來的。'), say('千鶴', '……難怪。力氣很夠，可是浪費了一半。'), say('鬼塚', '千鶴說話就是這樣，別在意。不過說真的——要不要來我們道場看看？'), say('鬼塚', '師範很兇，但是很厲害。你要是學會了，打妖怪會輕鬆很多。'),
          { choice: [{ label: '好，我去看看', then: [say('新八', '太好了！那我們一起回去！'), say('千鶴', '河岸町左邊那間掛著注連繩的大屋子就是。先說好，師範不是誰都收的。'), act(() => { o.met = 1; G.SAVE.markDirty(); G.STORY.later(30, entry); })] },
            { label: '現在沒空', then: [say('鬼塚', '沒關係，想通了就到兩岸城的玄武館找我們。'), act(() => { o.met = 1; G.SAVE.markDirty(); })] }] },
          act(() => { SC.auto = a0; a0 = null; SC.respawnT = 0; G.STORY.later(200, () => { for (const n of ppl) G.AMB.remove(n); }); })]); };
      G.STORY.later(30, wait); } }

  /* ---------- 測試頁：全武器技能／奧義學到（開關，存在 rpg.dojo.tall；開著時所有技能視為已開放、至少 Lv1，關掉就回到原本） ---------- */
  (function hkW() { const W = G.WPN; if (!W || !W.unlocked) return setTimeout(hkW, 200); if (W._djT) return; W._djT = 1;
    const u0 = W.unlocked.bind(W), l0 = W.lv.bind(W);
    W.unlocked = function (s) { return st().tall ? true : u0(s); };
    W.lv = function (sid, w) { const v = l0(sid, w); return st().tall ? Math.max(1, v) : v; }; })();
  (function hkT2() { const I = G.ID; if (!I || !I.page || !I.page._dj) return setTimeout(hkT2, 500); if (I.page._dj2) return; const p0 = I.page; I.page = function (k, u, btn) { const r = p0.apply(this, arguments); if (k !== 'dojo') return r;
    try { const o = st(); u.grid([['全武器技能／奧義學到：' + (o.tall ? '開' : '關'), () => { o.tall = o.tall ? 0 : 1; G.SAVE.markDirty(); G.RPG.recalc && G.RPG.recalc(); }],
      ['傳送：玄武館', () => G.HUB.travel(0, '', [], DM)], ['道場：重置第 1 章事件', () => { o.met = 0; G.SAVE.markDirty(); }]], u.cols, ([n, f], bx, by, bw) => btn(bx, by, bw, u.RH, n, f)); } catch (x) {}
    return r; }; I.page._dj2 = 1; I.page._dj = 1; })();
})();
