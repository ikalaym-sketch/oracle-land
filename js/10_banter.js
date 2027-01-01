/* ==========================================================================
 * 神諭之地 — 10_banter.js
 * 版本    : r3.889.0  (2027-01-02)　對話、閒聊、站在地圖上的人、物件圖全部用編號對應（半身像不再用名字找）；補人物與物件編號，發佈前檢查漏編號；妖怪與夥伴音效加大、音效大小改在最後輸出調；馬牛不能穿過；宙斯影子；妖怪村樹根；石像之庭三人與碎石；同行的人在場時任務說不到話修好
 * 舊版    : r3.888.0  (2027-01-02)　外傳、守護之龍、終章的物件不能再穿過去，終章 53 張圖重擺物件；終章妖怪縮到跟本傳同級；諸神、德古拉、英靈隊長與天京六位新居民，走動、聊天、名牌跟本傳同一套；士兵會上前打妖怪；西域商人；頭目變身不再被震開打斷
 * 舊版    : r3.885.0  (2027-01-01)　所有人都會走動、開場不再衝到面前、名牌跟人不重疊、頭目兩段狂暴與免疫冰凍、招式警戒重做、全部招式音效與擊退、留守夥伴、神社守城戰、五個小任務
 * 舊版    : r3.884.0  (2027-01-01)　新居民、兩座橋分層、夥伴轉向一條規則、劇情排同一條隊、新台詞、舊圖移到備用分支
 * 舊版    : r3.879.0  (2026-12-31)　章節開場、回報、走近的劇情改成點了才說；說話的人到齊才開口；人物光不再自己消失
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 說明    : 夥伴閒聊與台詞檔匯入
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *            170　10_banter
 *            650　63_text
 *            660　64_fix
 *            680　66_lines
 *           1170　119_banter2
 * ========================================================================== */

/* ■ 10_banter
 * 說明    : 夥伴閒聊——待機太久、進入地圖、開戰、低血量、升級、清場、撿到稀有裝備、回到神社時，
 *           隊伍中的夥伴會說一句話（畫面左上、頭像＋對話泡泡，約 4 秒）。
 *           台詞資料先建好主線 5 位（白丸／颯／葛葉／茨木童子／汐音），未入隊的不會出聲；
 *           同一句不會連續重複；冷卻 25 秒（待機觸發 18 秒無操作）。只讀不寫存檔（「看過的地圖」存在記憶體）。
 *           依賴：00_core、04_ui（G.IN.lastAct）、03_actors（G.RPG/G.E）。
 */
G.MOD(170, '10_banter', (function () {
  'use strict';
  const ctx = G.ctx;
  /* ---------- 台詞 ---------- */
  const L = G.DATA['10_banter'].L;
  /* 夥伴之間的對話（兩人都在隊伍時，待機觸發；先建好資料） */
  const PAIR = [
    [['hayate', '白丸，你真的是石頭做的？那你會不會沉下去？'], ['shiro', '……你要不要試試看，被石頭咬是什麼感覺。']],
    [['kuzuha', '茨木，你的手……還痛嗎？'], ['ibaraki', '不痛。……謝了。']],
    [['shion', '大家都會游泳嗎？'], ['shiro', '石頭不游泳。'], ['hayate', '天狗用飛的。']]
  ];

  const B = G.BANTER = { cur: null, cd: 600, last: {}, seen: {}, L, PAIR, extra: [] };
  const party = () => { const f = G.SAVE.data.flags, r = []; if (f.shiroJoin) r.push('shiro'); for (const id of ['hayate', 'kuzuha', 'ibaraki', 'shion'].concat(B.extra)) if (f['join_' + id]) r.push(id); const on = (G.PARTY && G.PARTY.slots ? G.PARTY.slots() : []).filter(Boolean); return r.filter(id => on.includes(id) && B.here(id)); };   /* r3.27.7：只算出戰位 */
  /* r3.486.0：夥伴要真的在場上（沒在休息／倒下）才說話；合戰（一般合戰、丘陵英靈合戰）中整個不說 */
  B.war = () => { try { if (G.CAMP && G.CAMP.on) return true; if (G.KASSEN && typeof G.KASSEN.on === 'function' && G.KASSEN.on()) return true; const W = G.RGWAR && G.RGWAR.W && G.RGWAR.W(); return !!(W && !W.done); } catch (x) { return false; } };
  B.here = id => { if (B.war()) return false; const PY = G.PARTY; if (!PY || !PY.list) return true; return PY.list.some(m => m.id === id && m.st !== 'down' && !m.rest && m.x > -999); };
  /* 劇情進度：前期（1–4 章）／中期（5–8）／後期（9–12）／通關後 */
  /* r3.793.0：進度改成七段——t1（1–3 章）t2（4–6）t3（7–9）t4（10–12）t5（通關後）t6／t6b／t6c（人在神州）t7（神州回來後）；舊鍵 early/mid/late/post 仍可用 */
  const inSZ = () => !!(G.SZM && G.SZM.SCN && G.SC && G.SZM.SCN[G.SC.id]), szEnd = () => !!(G.QST && G.QST.isDone && G.QST.isDone('szep'));
  B.tier = () => { const f = G.SAVE.data.flags; if (inSZ()) { const d = G.QST && G.QST.isDone; return d && d('sz16') ? 't6c' : d && d('sz6') ? 't6b' : 't6'; }   /* 神州再分三段：阿鳶被帶走前／後／洛千機真相後 */ if (szEnd()) return 't7'; if (f.boss_W_R12_06) return 't5'; let c = 1; for (let i = 12; i >= 1; i--) if (f['ch' + i]) { c = i; break; } return c >= 10 ? 't4' : c >= 7 ? 't3' : c >= 4 ? 't2' : 't1'; };
  B.stage = () => { const t = B.tier(); return t === 't1' ? 'early' : t === 't2' ? 'mid' : t === 't3' || t === 't4' ? 'late' : 'post'; };
  /* 場景類別（依地圖名）：雪／海／洞／林／黃泉／沙 */
  const CTX = [['snow', /雪|冰|天池/], ['yomi', /黃泉|冥界/], ['cave', /地底湖/], ['sea', /海|港|灣|潮|礁|濱|浦|灘|漁|湖/], ['cave', /洞|窟|岩屋|坑道|礦坑|地底|地下/], ['desert', /荒漠|綠洲|沙/], ['forest', /林|竹|杉|森|松|後山/]];
  const NOT = { sea: /樹海|東海道|雲海|海市|河灘|河港/, forest: /奧林匹斯/, snow: /雪見|岩漿/ };   /* 名字有這個字，可是圖上沒有 */
  B.ctx = () => { const n = ((G.D.scenes[G.SC.id] || {}).name) || ''; const c = CTX.find(([k, re]) => re.test(n) && !(NOT[k] && NOT[k].test(n))); return c ? c[0] : null; };
  /* r3.884.0：先看現在的天氣、早晚、這張圖有沒有話可說，沒有才說平常的；同一句 12 分鐘內不重複 */
  B.line = (id, here) => { const T = G.TEXT; if (!T || !T.L || !T.L.s.length) return null; const A = T.L.s.filter(r => r[0] === id && (!here || r[1].length) && T.fit(r, 1) && !(G.t - (B.pairT[r[7]] || -1e9) < 43200)); if (!A.length) return null;
    const g = [0, 1, 2].map(k => A.filter(r => T.spec(r, 1) === k)), q = Math.random(), L9 = [q < 0.45 ? 2 : q < 0.85 ? 1 : 0, 1, 2, 0].map(k => g[k]).find(x => x.length); const r = L9[Math.floor(Math.random() * L9.length)]; B.pairT[r[7]] = G.t; return r[7]; };
  const say1 = l => { const T = G.TEXT; return (l || []).filter(x => typeof x === 'string' || !x.c || !T || T.ok(x.c)).map(x => typeof x === 'string' ? x : x.s); };   /* 有條件的句子寫成 { s, c } */
  /* 抽籤袋：同一池整輪抽完才重洗，換池（台詞變多／換段）就重洗 */
  const BAG = B.bag = {}; B.pairT = {};
  B.bagPick = (key, arr) => { if (!arr || !arr.length) return null; let b = BAG[key];
    if (!b || b.n !== arr.length || b.f !== arr[0] || !b.o.length) { const o = arr.map((_, i) => i); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
      if (b && b.lastI != null && o.length > 1 && o[o.length - 1] === b.lastI) [o[0], o[o.length - 1]] = [o[o.length - 1], o[0]]; const lastI = b ? b.lastI : null; b = BAG[key] = { n: arr.length, f: arr[0], o, lastI }; }
    const i = b.o.pop(); b.lastI = i; return arr[i]; };
  const pick = (id, arr, k) => { const s = B.bagPick(id + ':' + (k || 'x'), arr); if (s) B.last[id] = s; return s; };
  const pairOk = (c, p) => { const L = Array.isArray(c) ? c : c.l; if (!L.every(([id]) => p.includes(id))) return false; if (Array.isArray(c)) return true;
    return (!c.t || c.t.includes(B.tier())) && (!c.c || !G.TEXT || G.TEXT.ok(c.c)); };
  B.say = function (id, text, force) {
    if (!text || (!force && (B.cur || B.cd > 0)) || (G.QSTAGE && G.QSTAGE.Z && G.QSTAGE.Z.hushB)) return false;   /* 現場戲自己有人說話時（z.hushB），夥伴不插閒話 */
    B.cur = { id, text, t: 0, life: Math.max(200, 90 + text.length * 7) }; B.cd = 25 * 60; return true;
  };
  /* 觸發：kind ∈ idle/enter/fight/low/lvup/clear/loot/home */
  B.trigger = function (kind, force) {
    const p = party(); if (!p.length || G.mode !== 'play') return;
    if (kind === 'enter') { const sid = G.SC.id, reg = sid.slice(0, 5); if (sid === 'hub_shrine' && !G.SAVE.data.flags.matsu) return;   // 剛開場不說「回來了」
      for (const id of p.slice().sort(() => Math.random() - 0.5)) { const key = 'n' + id + sid; if (B.seen[key] && Math.random() < 0.3) continue; const t = B.line(id, 1); if (!t) continue; B.seen[key] = 1; if (B.say(id, t, true)) return; }   /* 這張圖有話說的先說 */
      for (const id of p) { const e = L[id].enter, lines = e[sid] || e[reg]; if (!lines) continue;
        const key = id + sid; if (B.seen[key] && Math.random() < 0.6) continue; B.seen[key] = 1; if (B.say(id, pick(id, lines, 'e' + sid), true)) return; } return; }
    if (kind === 'idle' && p.length >= 2 && Math.random() < 0.35) { const ok = PAIR.filter(c => pairOk(c, p) && !(G.t - (B.pairT[(Array.isArray(c) ? c : c.l)[0][1]] || -1e9) < 15 * 3600)); if (ok.length) { const c = B.bagPick('pair:' + p.slice().sort().join('+') + ':' + B.tier(), ok); B.pairT[(Array.isArray(c) ? c : c.l)[0][1]] = G.t;   /* 同一組對話 15 分鐘內不再說 */ B.queue = (Array.isArray(c) ? c : c.l).slice(); const [id, t] = B.queue.shift(); B.say(id, t, true); return; } }
    const id = p[Math.floor(Math.random() * p.length)];
    if (kind === 'idle') { { const t = Math.random() < 0.72 ? B.line(id) : null; if (t) { B.say(id, t, force); return; } }
      const o = L[id], st = o.stage || {}, tr = B.tier(), tl = say1(st[tr] || st[B.stage()]), cx = B.ctx(), cl = cx && o.ctx ? o.ctx[cx] || [] : [];
      if (cl.length && Math.random() < 0.3) { B.say(id, pick(id, cl, 'c' + cx), force); return; }
      if (tl.length && Math.random() < 0.6) { B.say(id, pick(id, tl, tr), force); return; }   /* 這一段的劇情台詞優先 */
      B.say(id, pick(id, o.idle, 'idle'), force); return; }
    B.say(id, pick(id, L[id][kind], kind), force);
  };
  B.step = function () {
    if (B.cd > 0) B.cd--;
    if (B.cur && B.cur.id && G.PARTY && G.PARTY.DEF && G.PARTY.DEF[B.cur.id] && !B.here(B.cur.id)) { B.cur = null; B.queue = null; }   /* r3.486.0：說話的夥伴不在場／開打合戰 → 收掉泡泡 */
    if (B.cur && G.UI.ban && B.cur.t < 10) return;   // r3.145.0：有橫幅時，閒聊等橫幅結束再開始
    if (B.cur && ++B.cur.t >= B.cur.life) { B.cur = null; if (B.queue && B.queue.length) { const [id, t] = B.queue.shift(); B.say(id, t, true); } }
    if (G.DLG.active() || G.MENU.open) return;
    if (B.pendingEnter > 0 && --B.pendingEnter === 0) { B.trigger('enter'); if (G.SC.id === 'hub_shrine' && !B.cur && G.SAVE.data.flags.matsu) B.trigger('home', true); }
    if (G.t - (G.IN.lastAct || 0) > 18 * 60 && !B.cur && B.cd <= 0) { B.trigger('idle'); G.IN.lastAct = G.t; }
    const H = G.H; if (H.hp < H.hpMax * 0.3 && !B.lowSaid) { B.lowSaid = true; B.trigger('low', true); } if (H.hp > H.hpMax * 0.6) B.lowSaid = false;
    const alive = G.E.some(e => e.st !== 'dead' && e.delay <= 0); if (alive && !B.inFight) { B.inFight = true; B.trigger('fight'); } if (!alive && B.inFight) { B.inFight = false; if (G.E.length) B.trigger('clear'); }
  };
  /* r3.19.1：說話的夥伴在場時，改畫在夥伴頭頂的泡泡（不再與左側頭像重疊） */
  /* r3.146.0：左上頭像欄範圍（主角＋夥伴＋放招泡泡） */
  const hudRect = () => { const n = (G.PARTY && G.PARTY.list ? G.PARTY.list.length : 0); return { x1: Math.max(Math.min(G.SAFE.l, 6) + 8 + 44 + 46 + 120, (G.UI && G.UI.PR) || 0), y1: (G.SUMI && G.SUMI.bot && n ? G.SUMI.bot : G.SUMI && G.SUMI.top) || G.SAFE.t + 84 + n * 58 }; };
  function head(c, d, a) { const P = c.id === 'xue' ? (G.XUE && G.XUE.o && !G.XUE.o.hid && G.NPC.includes(G.XUE.o) ? G.XUE.o : G.NPC.find(n => n.npc === 'xue' && n.x > -900)) : G.PARTY && G.PARTY.list.find(q => q.id === c.id && q.st !== 'down'); if (!P || G.DLG.active()) return false;
    const sc = G.SC.depth(P.y), p = G.SC.overPt(P, G.HERO_H * sc * 1.25); if (p.x < 0 || p.x > G.LW || p.y < 0 || p.y > G.LH) return false;
    ctx.globalAlpha = Math.max(0, a); ctx.font = `700 ${12 * G.FS()}px ${G.FONT}`;
    const lines = G.wrap(c.text, Math.min(240, G.LW * 0.32)), lh = 16 * G.FS(), w = Math.max(...lines.map(l => ctx.measureText(l).width), ctx.measureText(d.name).width) + 22, h = 20 + lines.length * lh;
    let x = Math.max(8 + G.SAFE.l, Math.min(G.LW - w - 8 - G.SAFE.r, p.x - w / 2)), y = Math.max(8 + G.SAFE.t, G.SUMI.lowA() + 6, p.y - h - 10), dn = false;
    const hud = hudRect(); if (c._dn === undefined) c._dn = x < hud.x1 && y < hud.y1; if (c._dn) { const f = G.SC.toScreen(P.x, P.y); y = Math.min(G.LH - h - 8, f.y + 14); dn = true; }   // r3.168.0：上／下只在開頭決定一次
    if (c._bx === undefined) { c._bx = x; c._by = y; } else { c._bx += (x - c._bx) * 0.12; c._by += (y - c._by) * 0.12; } x = c._bx; y = c._by;   // r3.168.0：位置平滑，不跟著上下飄   // r3.146.0：會壓到左上頭像欄 → 改畫在腳下
    G.SUMI.both(x - 14, y - 4, w + 28, h + 9, 20);
    const tx = Math.max(x + 12, Math.min(x + w - 12, p.x)); ctx.fillStyle = 'rgba(24,21,18,.93)'; ctx.beginPath(); if (dn) { ctx.moveTo(tx - 6, y + 1); ctx.lineTo(tx + 6, y + 1); ctx.lineTo(tx, y - 8); } else { ctx.moveTo(tx - 6, y + h - 1); ctx.lineTo(tx + 6, y + h - 1); ctx.lineTo(tx, y + h + 8); } ctx.closePath(); ctx.fill();
    G.txt(d.name, x + 11, y + 11, 10, G.C.gold, 'left', G.FONT_S, 900); lines.forEach((l, i) => G.txt(l, x + 11, y + 11 + (i + 1) * lh, 12, G.C.ink, 'left', G.FONT, 700));
    ctx.globalAlpha = 1; return true; }
  B.draw = function () {
    const c = B.cur; if (!c) return; const d = L[c.id], a = Math.min(1, c.t / 10, (c.life - c.t) / 15);
    if (d && head(c, d, a)) return;
    ctx.globalAlpha = Math.max(0, a); ctx.font = `700 ${12 * G.FS()}px ${G.FONT}`;
    const lines = G.wrap(c.text, Math.min(320, G.LW * 0.42)), lh = 17 * G.FS(), w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 50, h = 22 + lines.length * lh;
    const bar = (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || G.E.some(e => (e.boss || e.elite) && e.st !== 'dead'), ov = (G.LW - w) / 2 < (G.UI.PR || 0) + 10, MD = ov && G.SUMI.mid(w + 28, 12, 1), x = ov ? Math.max(8 + G.SAFE.l, MD.cx - w / 2) : (G.LW - w) / 2, y = Math.max(ov ? MD.top + 4 : 0, G.SAFE.t + (bar ? 84 : 40) * G.FS(), G.SUMI.lowA() + 8);   // r3.146.0：講話的人不在畫面上 → 上方中央（避開頭像欄、頭目血條）
    G.SUMI.both(x - 14, y - 4, w + 28, h + 9, 20);
    if (d.face && G.IMG[d.face]) { ctx.save(); ctx.beginPath(); ctx.arc(x + 20, y + 20, 13, 0, 6.283); ctx.clip(); ctx.drawImage(G.IMG[d.face], x + 7, y + 7, 26, 26); ctx.restore(); }
    else { ctx.fillStyle = '#3a2a30'; ctx.beginPath(); ctx.arc(x + 20, y + 20, 13, 0, 6.283); ctx.fill(); G.txt(d.name[0], x + 20, y + 21, 12, G.C.gold, 'center', G.FONT_S, 900); }
    G.txt(d.name, x + 40, y + 12, 10, G.C.gold, 'left', G.FONT_S, 900);
    lines.forEach((l, i) => G.txt(l, x + 40, y + 12 + (i + 1) * lh, 12, G.C.ink, 'left', G.FONT, 700));
    ctx.globalAlpha = 1;
  };
  B.LINES = L;   // 供日後擴充／檢查
}));

/* ■ 63_text
 * 說明    : 對話擴寫匯入（a/text/chNN.json，格式見交接包 00 說明）。
 *           ・任務 slot（qid:giver／:sN／:sN:optM／:sN:spotM／:after、doma:qid）→ 開機時直接換掉任務資料的台詞（函式，播放當下才判斷條件）。
 *           ・寫死在流程裡的台詞（06_story_ch1／52_hub／11_npclife）→ 對話開始時，以「第一句原文」比對，整段連續台詞換掉；選項與動作保留。
 *           ・新空位：xue_end（章末回神社自動播放一次）、xue_idle（小雪「閒聊」依目前章節輪播）、
 *             town_npc（兩岸城具名 NPC 單句輪播）、party_talk（夥伴閒聊泡泡，依章節加入）。
 *           ・條件 cond：party（夥伴在隊上，或同名角色就在畫面上）、choice、flag、noflag；全部成立才出現。
 * 依賴    : 05_dialog、53_quest、52_hub、10_banter、20_npc、62_doma。
 */
G.MOD(650, '63_text', (function () {
  'use strict';
  const Q = G.QST, T = G.TEXT = { slots: {}, keys: {}, loaded: [] }, F = G.FN.flags;
  const PN = { shiro: '白丸', hayate: '颯', kuzuha: '葛葉', ibaraki: '茨木童子', shion: '汐音', yorimitsu: '源賴光', takemikazuchi: '建御雷', enno: '役小角' };
  const joined = id => id === 'shiro' ? !!F().shiroJoin : !!F()['join_' + id];
  const inParty = id => { const on = (G.PARTY && G.PARTY.slots ? G.PARTY.slots() : []).filter(Boolean); if (on.includes(id)) return true; if (joined(id)) return false;   /* r3.27.7：已加入但沒帶出門 → 不說話 */
    return G.NPC.some(n => n.name === PN[id]) || (id === 'shiro' && G.SC.id === 'hub_shrine'); };   /* 還沒加入：劇情 NPC 在場才說 */
  function ok(c) { if (!c) return true;
    if (c.party && !inParty(c.party)) return false;
    if (c.flag && !F()[c.flag]) return false; if (c.noflag && F()[c.noflag]) return false;
    if (c.choice) for (const k in c.choice) if ((Q.choice ? Q.choice(k) : null) !== c.choice[k]) return false;
    if (c.notchoice) for (const k in c.notchoice) if ((Q.choice ? Q.choice(k) : null) === c.notchoice[k]) return false;   /* r3.27.2：抉擇不是某值 */
    if (c.done && !Q.isDone(c.done)) return false; if (c.notdone && Q.isDone(c.notdone)) return false;   /* r3.27.2：任務完成／未完成 */
    if (c.joined && ![].concat(c.joined).every(joined)) return false; if (c.notjoined && F()['join_' + c.notjoined]) return false;   /* r3.27.6 */
    if (c.ending && ![].concat(c.ending).includes(F().ending)) return false;   /* r3.27.6：結局 */
    /* r3.884.0：city＝兩岸城沒有被佔；xue＝小雪在畫面上；home＝不在神州；dojo＝道場段位；hp＝血少的時候；wx／t＝天氣、早晚 */
    if (c.city && Q.isDone('hw1') && !Q.isDone('hw8')) return false; if (c.xue && !T.xueHere()) return false; if (c.home && G.SZM && G.SZM.SCN && G.SZM.SCN[G.SC.id]) return false;
    if (c.dojo !== undefined) { const d = G.RPG.d().dojo; if (!d || !(d.r >= c.dojo)) return false; } if (c.hp && !(G.H.hp < G.H.hpMax * 0.5)) return false; if ((c.wx !== undefined || c.t) && !T.tw(c.t || 'any', c.wx === undefined ? 'any' : c.wx)) return false;
    if (c.gte) for (const k in c.gte) if (!((Q[k] ? Q[k]() : 0) >= c.gte[k])) return false;   /* r3.27.4：數值 ≥ */
    if (c.lt) for (const k in c.lt) if (!((Q[k] ? Q[k]() : 0) < c.lt[k])) return false;   /* r3.27.4：數值 < */
    return true; }
  const pick = L => (G.ID && G.ID.norm ? G.ID.norm(L) : L).filter(l => ok(l.cond)).map(l => l.choice ? { choice: l.choice } : Object.assign({ who: l.who || '', text: l.text }, l.c ? { c: l.c } : null, l.pid ? { pid: l.pid } : null, l.sky ? { sky: l.sky } : null));   /* r3.266.0：保留 pid（指定半身像）；r3.710.0：保留選項行（後日談的小動作） */
  T.ok = ok; T.pick = pick;
  /* ---------- 看天氣、早晚、地點、進度的台詞（a/text/talk.json）----------
   * r 居民單句 [誰, 地圖[], 時段, 天氣, 進度起, 進度迄, 條件, 句子]；c 居民互聊 [[甲, 乙], 地圖[], …, [[0|1, 句子]…]]
   * s 夥伴單句 [夥伴, 地圖[], …, 句子]；y 夥伴互聊 [地圖[], 時段, 天氣, 起, 迄, 條件, [[說話的人, 句子]…]]
   * 地圖空的＝到處都會說；時段 dawn／day／dusk／night／any；天氣同 217（''晴 c 陰 r 雨 f 霧 R 大風雪 S 風沙，可寫兩種）／any */
  T.L = { r: [], c: [], s: [], y: [] };
  T.xueHere = () => { const X = G.XUE && G.XUE.o; return !!(X && !X.hid && !X.safe && X.x > -900 && G.NPC.includes(X)) || G.NPC.some(n => n.npc === 'xue' && n.x > -900 && !n.evOff); };
  T.tw = (t, wx) => { const MF = G.MAPFX, id = G.SC.id; if (!MF || !MF.can) return t === 'any' && wx === 'any';
    if (t !== 'any') { if (!MF.can(id)) { if (t !== 'night' || !(MF.isN && MF.isN(id))) return false; } else { const m = MF.clk(), b = m >= 19.1 || m < 1 ? 'dawn' : m < 8.4 ? 'day' : m < 10.9 ? 'dusk' : 'night'; if (b !== t) return false; } }
    if (wx !== 'any') { const w = MF.wxNow || ''; if (wx === '' ? w !== '' || !(MF.wxCan && MF.wxCan(id)) : !w || !wx.includes(w)) return false; } return true; };
  T.fit = (r, o) => { const m = r[o]; return (!m.length || m.includes(G.SC.id)) && (!G.AMB || !G.AMB.inP || G.AMB.inP(r[o + 3], r[o + 4])) && T.tw(r[o + 1], r[o + 2]) && (!r[o + 5] || ok(r[o + 5])); };
  T.spec = (r, o) => r[o + 1] !== 'any' || r[o + 2] !== 'any' ? 2 : r[o].length ? 1 : 0;   /* 2＝看現在的天氣早晚；1＝這張圖專屬；0＝哪裡都行 */
  /* r3.280.0：跟隊插話只留最相關的一位——連續兩句以上的夥伴插話，依專長關鍵字、本章主場挑一句 */
  const KW = { shiro: /味|聞|鼻|嗅/, kuzuha: /符|術|式神|狐|幻|墨|紙/, hayate: /路|風|天上|方向|傳|飛|前頭|看前/, shion: /水|潮|河|海|浪|傷|喘|吃|喝|累/, ibaraki: /鬼|人類|酒/, yorimitsu: /鬼|刀/, takemikazuchi: /雷/, enno: /山|符|修行/ };
  const HOST = { 2: 'shion', 3: 'kuzuha', 4: 'hayate', 5: 'ibaraki', 8: 'ibaraki', 10: 'shion' }, WEAK = /站穩|守後面|我守後|別走散|別分散/;
  const isP = l => { const w = G.WN ? G.WN(l) : l && l.who; return !!(l && l.cond && l.cond.party && w !== '小雪' && w !== '蒼真'); };
  function trimParty(L, ch) { const out = []; let i = 0;
    while (i < L.length) { if (!isP(L[i])) { out.push(L[i++]); continue; } let j = i; while (j < L.length && isP(L[j])) j++;
      let best = L[i], bs = -9; for (let k = i; k < j; k++) { const l = L[k], id = l.cond.party, sc = (KW[id] && KW[id].test(l.text) ? 2 : 0) + (HOST[ch] === id ? 1 : 0) - (WEAK.test(l.text) ? 1 : 0); if (sc > bs) { bs = sc; best = l; } }
      for (let k = i; k < j; k++) if (L[k].cond.party === best.cond.party) out.push(L[k]); i = j; }   /* 同一位夥伴連說的句子一起保留 */
    return out; }
  const pickT = (L, ch) => pick(trimParty(L.filter(l => ok(l.cond)), ch));
  T.trimParty = trimParty;
  /* ---------- 任務 slot 套用 ---------- */
  /* r3.27.0：保留原本台詞裡的指令（加入夥伴、設定旗標等），接在新台詞後面 */
  const keepDo = o => { const v = typeof o === 'function' ? o() : o; return (v || []).filter(e => e && e.do); };
  /* r3.493.0：重要劇情＝抉擇步驟／選項結果、頭目戰前（主線最後一個「前往」）、頭目戰後（cN_post）、後日談、結局 */
  function keySlot(slot) { if (/^c\d+_(after|post|end)\b|:opt\d/.test(slot)) return true; const p = slot.split(':'), q = Q.by[p[0]], m = /^s(\d+)$/.exec(p[1] || ''); if (!q || !m) return false;
    const st = q.steps.find(s => s && s._si === +m[1]) || q.steps[+m[1]]; return !!(st && (st.t === 'choice' || (st.t === 'goto' && q.main))); }
  function applyQuest(slot, L) { const p = slot.split(':'); const cm = /^c(\d+)_/.exec(slot), chn = cm ? +cm[1] : 0, pick = (slot.indexOf('c12_m1') === 0 || keySlot(slot)) ? T.pick : (X => pickT(X, chn));   /* r3.493.0：重要劇情（抉擇、頭目前後、後日談）出戰夥伴都能接話 */   /* r3.280.0：第 12 章鳥居送行不刪 */
    if (p[0] === 'doma') { const q = Q.by[p[1]]; const st = q && q.steps.find(s => s.slot === slot); if (st) { const o0 = st.lines; st.lines = () => { const k = keepDo(o0); return pick(L).concat(k); }; return true; } return false; }
    const q = Q.by[p[0]]; if (!q) return false;
    if (p[1] === 'giver' && q.giver) { const o0 = q.giver.lines; q.giver.lines = () => { const k = keepDo(o0); return pick(L).concat(k); }; return true; }
    if (p[1] === 'after' && q.after2) { const o0 = q.after2.lines; q.after2.lines = () => { const k = keepDo(o0); return pick(L).concat(k); }; return true; }
    const m = /^s(\d+)$/.exec(p[1] || ''), st = m && (q.steps.some(s => s && s._si !== undefined) ? q.steps.find(s => s && s._si === +m[1]) : q.steps[+m[1]]); if (!st) return false;   /* r3.266.0：依步驟原本位置（_si）對台詞；插入的步驟不會吃到別人的台詞（第 5、7、8、9、10 章掛錯） */
    if (!p[2]) { const o0 = st.lines; st.lines = () => { const k = keepDo(o0); return pick(L).concat(k); }; return true; }
    const o = /^opt(\d+)$/.exec(p[2]), sp = /^spot(\d+)$/.exec(p[2]);
    if (o && st.opts && st.opts[+o[1]]) { const k = st.key, v = st.opts[+o[1]].v;   /* 選項結果：抉擇值在台詞播完才寫入，所以本身這個抉擇的條件視為成立 */
      const L2 = L.map(l => { const c = l.cond && l.cond.choice; if (!c || !(k in c)) return l; if (c[k] !== v) return null; const cc = Object.assign({}, l.cond, { choice: Object.assign({}, c) }); delete cc.choice[k]; if (!Object.keys(cc.choice).length) delete cc.choice; return Object.assign({}, l, { cond: cc }); }).filter(Boolean);
      const o0 = st.opts[+o[1]].lines; st.opts[+o[1]].lines = () => { const k = keepDo(o0); return pick(L2).concat(k); }; return true; }
    if (sp && st.spots && st.spots[+sp[1]]) { const o0 = st.spots[+sp[1]].lines; st.spots[+sp[1]].lines = () => { const k = keepDo(o0); return pick(L).concat(k); }; return true; }
    return false; }
  function load(d) { let a = 0, k = 0; T.miss = T.miss || []; for (const s of d.slots || []) { if (!s || !s.slot || !Array.isArray(s.lines) || !s.lines.length) continue; if (G.ID && G.ID.norm) G.ID.norm(s.lines); T.slots[s.slot] = s;   /* r3.306.3：台詞檔改用人物編號，載入時換回顯示名 */
      if (/^(c\d+_|doma:)/.test(s.slot)) { if (applyQuest(s.slot, s.lines)) a++; else T.miss.push(s.slot); }
      else if (/^(06_|52_|11_)/.test(s.slot) && s.key) { T.keys[s.key] = s.lines; k++; } }
    T.loaded.push(d.ch); return a + '/' + k; }
  /* ---------- 寫死台詞：第一句比對、整段替換 ---------- */
  const xueKey = '告示這邊我會顧著。你只管把小太帶回來。';
  let idleI = 0;
  function idleSeg() { const s = T.slots['xue_idle:ch' + String(Math.min(12, G.HUB.cur())).padStart(2, '0')]; if (!s) return null; const L = pick(s.lines), segs = [];
    for (const l of L) { const cur = segs[segs.length - 1]; if (!cur || (G.ID.idOf(l) === 'xue' && cur.length >= 2) || cur.length >= 4) segs.push([l]); else cur.push(l); }
    return segs.length ? segs[idleI++ % segs.length] : null; }
  function rewrite(list) { const out = []; let i = 0;
    while (i < list.length) { const e = list[i];
      if (e && e.text && !e.choice && !e.do) { const rep = e.text === xueKey ? idleSeg() : null, L = rep || (T.keys[e.text] ? pickT(T.keys[e.text], G.HUB && G.HUB.cur ? G.HUB.cur() : 0) : null);
        if (L) { (T.hits = T.hits || {})[e.text] = 1; let j = i; while (j < list.length && list[j] && list[j].text && !list[j].choice && !list[j].do) j++; out.push(...L); i = j; continue; } }
      if (e && e.choice) out.push(Object.assign({}, e, { choice: e.choice.map(c => c.then ? Object.assign({}, c, { then: rewrite(c.then) }) : c) })); else out.push(e);
      i++; }
    return out; }
  /* ---------- 城鎮 NPC 單句輪播 ---------- */
  const tnI = {};
  function townLine(name) { const s = T.slots['town_npc:ch' + String(Math.min(12, G.HUB.cur())).padStart(2, '0')]; if (!s) return null; const L = pick(s.lines).filter(l => l.who === name); if (!L.length) return null;
    tnI[name] = (tnI[name] || 0) + 1; return [L[tnI[name] % L.length]]; }
  const st0 = G.DLG.start.bind(G.DLG);
  G.DLG.start = function (list, done) { try { if (Array.isArray(list) && (Object.keys(T.keys).length || T.slots)) {
        const nr = G.UI.near && G.UI.near.amb; if (nr && G.SC.id === 'hub_city' && !list.some(e => e && (e.choice || e.do)) && list.length <= 3 && list.every(e => !e || !e.who || e.who === nr.name)) {   /* r3.164.0：只換「跟這個路人閒聊」的對話；劇情過場（含指令、多人、長段）不再被換掉 */ const t = townLine(nr.name); if (t) list = t; }
        else list = rewrite(list); } } catch (e) { console.warn('text', e); }
    return st0(list, done); };
  /* ---------- 章末封印檢查（r3.53.0：改在後山封印石前觸發；回神社只提示） ---------- */
  const busyQ = map => { const qs = G.SAVE.data.qs || {}; return Q.L.some(q => { const s = qs[q.id]; return s && !s.done && q.steps[s.s] && q.steps[s.s].map === map; }); };
  const xePend = () => { for (let c = 1; c <= 12; c++) { const s = T.slots['xue_end:ch' + String(c).padStart(2, '0')];
      if (s && G.HUB.done(c) && !F()['xe_' + c] && Q.L.filter(q => q.ch === c && q.main).every(q => Q.isDone(q.id))) return { c, s }; } return null; };
  const xeStand = () => { const n = G.SC.def && G.SC.def.nodes; return n && n.stone_stand; };
  /* r3.783.0：封印檢查一律直接到封印石下方（不再從後山入口往上跑） */
  const xeBelow = () => { const d = G.D.scenes.hub_mountain, n = d && d.nodes && d.nodes.stone_stand; return n ? [n[0] - 10, n[1] + 150] : null; };
  const xeDrop = () => { const t = xeBelow(); if (!t) return; const p = G.SC.walkable && G.SC.walkable(t[0], t[1]) ? t : (G.SC.snap && G.SC.snap(t[0], t[1], 'walk', 200)); if (p) { G.H.x = p[0]; G.H.y = p[1]; G.H.face = 1; } };
  /* r3.56.0：後山封印石旁固定站一個小雪（不靠跟隨），找她說話才開始；對話時鏡頭移到封印石 */
  let xeN = null;
  const xeSpot = () => { const n = xeStand(); if (!n) return null; return (G.SC.snap && G.SC.snap(n[0] - 110, n[1] - 30, 'open', 120)) || [n[0] - 110, n[1] - 30]; };
  function xePlace() { if (G.SC.id !== 'hub_mountain' || !xePend() || Q.acting('xe')) return; const p = xeSpot(); if (!p) return;
    if (!xeN || !G.NPC.includes(xeN)) { xeN = { npc: 'xue', xe: 1, name: '小雪', pid: 'xue', x: p[0], y: p[1], face: 1, keep: 1 }; G.NPC.push(xeN); }
    if (!G.HUB.marks.some(m => m.id === 'xue_end')) G.HUB.marks.push({ id: 'xue_end', n: xeN, x: xeN.x, y: xeN.y, label: xePend().c >= 11 ? '小雪・說說話' : '小雪・封印檢查', kind: 'talk', main: true, run: xeRun }); }
  let XB = 0;
  function xeRun() { const p = xePend(); if (!p || G.DLG.list) return; F()['xe_' + p.c] = 1; G.SAVE.markDirty(); XB = 1; const X = G.XUE, sn = xeStand();
    if (sn) G.CAMLOOK = { x: sn[0], y: sn[1] - 160 }; if (xeN) { G.H.x = xeN.x + 90; G.H.y = xeN.y + 6; G.H.face = -1; }   // 主角站到小雪旁
    if (xeN) xeN.face = 1; if (X && X.act) { X.act('lantern', 2.5); G.STORY.later(150, () => X.act('cast', 8)); }
    G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'xue_end'); if (p.c < 11) G.UI.banner('封印石', '裂痕又變深了……');
    G.STORY.later(140, () => { if (xeN) G.CAMLOOK = { x: xeN.x + 45, y: xeN.y - 40 };   // 先看封印石 2.3 秒，再拉回兩人開始對話
    G.DLG.start(pick(p.s.lines), () => { XB = 0; G.CAMLOOK = null; if (X) X.pose = null; G.STORY.later(120, () => { if (xeN) { G.NPC = G.NPC.filter(n => n !== xeN); xeN = null; } }); }); }); }
  /* r3.263.0：後日談回神社報告完，小雪直接邀你去後山（淡出到封印石前、自動開始）；第 11 章封印石已碎，就在神社說話；封印檢查做完才出「第X章 完」與下一章開場 */
  let XA = 0, PE = 0;   /* PE＝走進神社時就已經該去後山了 → 小雪頭上掛標記，等你找她說話（r3.879.0；原本一進神社就自動開口） */
  const xeMark = () => { if (G.SC.id !== 'hub_shrine' || G.HUB.marks.some(m => m.id === 'xue_inv')) return; const n = G.NPC.find(o => o.npc === 'xue' && o.x > -999); if (n) G.HUB.marks.push({ id: 'xue_inv', keep: 'hub_shrine', n, x: n.x, y: n.y, label: '小雪', kind: 'talk', main: true, run: () => { const p = xePend(); G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'xue_inv'); if (p) { F()['xi_' + p.c] = 1; G.SAVE.markDirty(); xeInvite(); } } }); };
  function xeInvite() { const p = xePend(); if (!p || G.DLG.list || Q.acting() || (G.HUB.pending && G.HUB.pending(p.c + 1) && false)) return;
    if (p.c >= 11) { G.STORY.later(30, () => { if (G.SC.id === 'hub_shrine' && xePend()) xeRun(); }); return; }
    G.DLG.start(G.LN('63_text.1'), () => { XA = p.c; G.SC.trans = { t: 0, to: 'hub_mountain', at: xeBelow() }; }); }
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) { en0(id); G.CAMLOOK = null; xeN = null; PE = id === 'hub_shrine' && !!xePend(); if (id !== 'hub_shrine' && id !== 'hub_mountain') return;
    if (id === 'hub_mountain' && xePend()) { if (!XA) xeDrop(); XA = 0;   /* r3.884.0：排進同一個隊伍、排最前面：後山還有別的任務（例：新八挖山鐵砂）就等封印石看完；原本只有「自己走進來」會檢查，小雪邀過來的沒檢查，兩件一起演 */
      Q.solo('xe', { pr: -1, title: '和小雪看封印石', alive: () => !!(XB || xePend()), go: () => { xePlace(); xeRun(); } }); }   /* r3.783.0：自己走進後山也一樣：站到封印石下方、直接開始 */
    G.STORY.later(80, () => { if (G.SC.id !== id || !xePend()) { XA = 0; return; }
      if (id === 'hub_mountain') xePlace(); }); };
  let xiT = 0; (function hkInv() { if (!G.STORY || !G.STORY.step) return G.WAIT(hkInv, 60); const s0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { s0(); if (G.SC.id === 'hub_shrine' && ++xiT % 45 === 0 && !G.DLG.list && G.mode === 'play' && xePend() && !G.SC.trans) { const p = xePend(); if (Q.acting()) return; if (PE || F()['xi_' + p.c]) xeMark(); else { F()['xi_' + p.c] = 1; xeInvite(); } } }; })();   /* 在神社報告完（同一張圖）時也邀一次 */
  G.XE = { pend: xePend, run: () => xeRun(), npc: () => xeN, busy: () => !!XB,
    /* 從外面直接一起過去（小雪開口邀的，68）：第 11 章起在神社說話，之前到封印石前直接開始 */
    go() { const p = xePend(); if (!p || G.SC.trans) return; F()['xi_' + p.c] = 1; if (p.c < 11) XA = p.c; G.SC.trans = p.c >= 11 ? { t: 0, to: 'hub_shrine', at: null } : { t: 0, to: 'hub_mountain', at: xeBelow() }; },
    need: c => { const s = T.slots['xue_end:ch' + String(c).padStart(2, '0')]; return !!(s && c >= 1 && c <= 11 && !F()['xe_' + c]); },
    guide() { const p = xePend(); if (!p) return null; const lab = p.c >= 11 ? '和小雪說說話' : '封印檢查', id = G.SC.id, H = G.HUB, pt = to => { const q = ((G.SC.def || {}).portals || []).find(k => k.to === to); return q && H.portalXY ? H.portalXY(q) : null; };
      { const m = id === 'hub_shrine' && H.marks.find(k => k.id === 'xue_inv'); if (m) return { text: '和小雪說話', x: m.x, y: m.y, label: '小雪' }; }
      if (p.c >= 11) { if (id === 'hub_shrine') return { text: lab }; const a = id === 'hub_city' && pt('hub_shrine'); return a ? { text: '和小雪一起回神社', x: a[0], y: a[1], label: '神社' } : { text: '和小雪一起回神社' }; }
      if (id === 'hub_mountain') return xeN ? { text: lab + '：和小雪說話', x: xeN.x, y: xeN.y, label: '小雪' } : { text: lab + '：在封印石前' };   /* r3.786.0：人已經在後山（直接站到石前），不再寫「到後山」 */
      if (id === 'hub_shrine') { const a = pt('hub_mountain'); return a ? { text: '和小雪一起去後山', x: a[0], y: a[1], label: '後山' } : { text: '和小雪一起去後山' }; }
      if (id === 'hub_city') { const a = pt('hub_shrine'); return a ? { text: '和小雪一起回神社', x: a[0], y: a[1], label: '神社' } : { text: '和小雪一起回神社' }; }
      const st = G.NAV && G.NAV.list && G.NAV.list.find(o => o.save); return st ? { text: '和小雪一起回神社', x: st.x, y: st.y, label: '祈願石' } : { text: '和小雪一起回神社' }; } };
  const sp0 = G.STORY.step.bind(G.STORY); let xeT = 0;
  G.STORY.step = function () { sp0(); if (G.SC.id === 'hub_mountain' && ++xeT % 30 === 0 && !G.DLG.list) xePlace(); };
  /* 鏡頭看向指定點（封印石） */
  const ct0 = G.SC.camTarget.bind(G.SC); G.SC.camTarget = function () { const L = G.CAMLOOK, d = this.def; if (!L || !d) return ct0(); const { vw, vh } = this.view();
    return { x: Math.max(vw / 2, Math.min(d.w - vw / 2, L.x)), y: Math.max(vh / 2, Math.min(d.h - vh / 2, L.y)) }; };
  const gd0 = Q.guide.bind(Q); Q.guide = function () { const g = gd0(); if (g && g.text) { const p = Q.pinned && Q.pinned(); if (!(p && p.ch >= 13 && !G.SAVE.data.flags.gameClear && G.RPG.d().track !== p.id && !(Q.inGd && Q.inGd()) && xePend())) return g; } if (!xePend()) return g;   /* r3.511.0：本篇的封印檢查還沒做 → 不讓自動追蹤的外傳主線蓋過去 */   // 主線做完、還沒封印檢查：指引去後山
    return G.XE.guide(); };
  /* ---------- 夥伴閒聊泡泡 ---------- */
  let bch = 0; const base = {};
  function banterSync() { const c = Math.min(12, G.HUB.cur()), B = G.BANTER; if (!B || !B.LINES || c === bch) return; bch = c;
    for (const id in PN) { const Ls = B.LINES[id]; if (!Ls) continue; if (!base[id]) base[id] = (Ls.idle || []).slice(); const extra = [];
      for (let k = 1; k <= c; k++) { const s = T.slots['party_talk:' + id + ':ch' + String(k).padStart(2, '0')]; if (s) for (const l of s.lines) if ((G.WN ? G.WN(l) : l.who) === PN[id] && l.text.length <= 30) extra.push(l.text); }
      Ls.idle = base[id].concat(extra.slice(-24)); } }
  const be0 = G.STORY.onEnter; G.STORY.onEnter = function (id) { be0(id); try { banterSync(); } catch (e) {} };
  /* ---------- 開機載入 ---------- */
  const boot0 = G.ASSET.boot.bind(G.ASSET);
  G.ASSET.boot = () => boot0().then(r => fetch('a/text/index.json?v=' + G.VER).then(x => x.ok ? x.json() : []).catch(() => [])
    .then(list => Promise.all(list.map(f => fetch('a/text/' + f + '?v=' + G.VER).then(x => x.ok ? x.json() : null).catch(() => null))))
    .then(ds => { for (const d of ds) if (d) T.report = (T.report || []).concat(load(d)); return r; }));
}));

/* ■ 64_fix
 *           ・封印門：本章主線全部完成、人又在頭目圖時，自動開門開打（不用再點一次門；頭目不會「出現兩次」），並套用抉擇加成（bossMod）。
 *           ・第二章頭目依抉擇：封印石交給河童（c2_stone=kappa）→ 改打「暴走的蛟幼體」（蛟 mizuchi 放大成頭目），河童們在旁助陣；
 *             交給東村 → 照舊打被黑符控制的河童大將。
 *           ・舊存檔修復：第二章後日談已過但汐音沒加入（r3.26 匯入對話時漏掉加入指令）→ 讀檔時補上加入。
 * 依賴    : 18_world（G.WORLD.onEnter）、53_quest（Q.gate、Q.gateNeed、Q.bossMod、Q.join）、26_boss（mapStart）。
 */
G.MOD(660, '64_fix', (function () {
  'use strict';
  const Q = G.QST, SC = G.SC, WD = G.WORLD, F = G.FN.flags; if (!Q || !WD) return;
  const C = k => (Q.choice ? Q.choice(k) : null);
  /* ---------- 封印門自動開啟 ---------- */
  let tk = 0; const ls0 = G.NPCLIFE.step;
  G.NPCLIFE.step = function () { ls0(); if (++tk % 30) return; const g = Q.gate; if (!g || g.id !== SC.id || G.DLG.list || SC.trans) return;
    if (Q.gateNeed(g.c).left.length) return; Q.gate = null; if (G.HUB && G.HUB.marks) G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'gate'); delete SC.lock.east;
    G.UI.banner('封印門開了', '裡面的東西出來了'); WD.onEnter(SC.id); };
  /* ---------- 第二章：交給河童 → 蛟幼體 ---------- */
  const MZ = 'W_R02_06';
  const en0 = WD.onEnter.bind(WD);
  WD.onEnter = function (id) { if (id === MZ && C('c2_stone') === 'kappa' && !F()['boss_' + MZ] && Q.load) Q.load(['mizuchi']); const r = en0(id);
    /* r3.767.0：舊存檔已經打過蛟幼體、水玉還沒結算（沒看過水玉對話）→ 這次進河灣補播一次 */
    if (id === MZ && F()['boss_' + MZ] && C('c2_stone') === 'kappa' && !F().jw2fix && G.JWT && G.JWT.safe[2]) { F().jw2fix = 1; G.SAVE.markDirty();   /* 讀檔時玉已經被靜默結算，這裡直接補播一次水玉對話 */
      const inP = id => ((G.PARTY && G.PARTY.list) || []).some(P => P.id === id);
      setTimeout(() => { if (SC.id !== MZ || G.DLG.active()) return; G.DLG.start(G.JWT.safe[2].filter(l => !l[2] || inP('shion')).map(l => ({ who: l[0], text: l[1] }))); }, 1500); }
    return r; };
  const ms0 = G.BOSS && G.BOSS.mapStart; if (ms0) G.BOSS.mapStart = function (id, d, o) {
    if (id === MZ && C('c2_stone') === 'kappa' && !(o && o.re)) { const b0 = d.boss; d.boss = 'mizuchi'; setTimeout(() => { d.boss = b0; }, 0);
      setTimeout(() => { const e = G.E.find(x => x.boss && x.st !== 'dead'); if (!e) return; e.ratio *= 1.35; e.elite = '暴走的蛟幼體'; e.name = '暴走的蛟幼體';
        G.UI.banner('暴走的蛟幼體', '河童們纏住了牠的尾巴'); if (G.AMB) for (const dx of [-90, 90]) G.AMB.add('n_t_kappa_mentor', e.x + dx, e.y + 30, { name: '河童', hold: true });
        /* r3.767.0：蛟幼體不走頭目系統，打倒時不會觸發「頭目結束」→ 水玉的結算與對話沒播。打倒後直接結算第 2 章的玉（交給河童＝守住，播水玉對話） */
        const wt = () => { if (SC.id !== MZ) return; if (e.st === 'dead' || e.hp <= 0) { F().jw2fix = 1; G.SAVE.markDirty(); if (G.JW && G.JW.settle) G.JW.settle(2, true); return; } setTimeout(wt, 300); }; setTimeout(wt, 300); }, 60);
      return false; }
    return ms0.call(this, id, d, o); };
  /* ---------- r3.27.1：颯改在救出工人（c4_m1 完成）後就加入（對話擴寫依此撰寫） ---------- */
  { const q = Q.by.c4_m1; if (q) { const d0 = q.done; q.done = function () { if (d0) d0.apply(this, arguments); Q.join('hayate'); }; } }
  /* ---------- 舊存檔：汐音補加入 ---------- */
  const boot0 = G.ASSET.boot.bind(G.ASSET);
  G.ASSET.boot = () => boot0().then(r => { setTimeout(() => { try { const s = (G.SAVE.data.qs || {}).c2_after; if (s && (s.done || s.s >= 2) && !F().join_shion) Q.join('shion'); const h = (G.SAVE.data.qs || {}).c4_m1; if (h && h.done && !F().join_hayate) Q.join('hayate'); } catch (e) {} }, 1500); return r; });
}));

/* ■ 66_lines
 * 說明    : 匯入三份補充台詞（a/text/npc_daily.json、party_banter.json、battle_yokai.json）。
 *           ・路人：ROLE／GREET／CONV／SHOPHI 整份換新（CONV 的炭里改到「炭里長屋」W_R05_05）；FIELD／CAST／PLACE 不動。
 *           ・夥伴閒聊：8 位的 idle／enter／home／stage／lvup／loot 換新，夥伴對話（含三人）換新；舊的 place 區域台詞停用。
 *           ・戰鬥喊話：開戰、大招、主角低血、自己低血、扶起同伴、擊倒、清場（險勝／輕鬆）、換武器、背包滿、各頭目開戰。
 *             只有出戰位上的夥伴會喊；戰鬥喊話冷卻 8 秒，不擋閒聊太久。
 *           ・妖怪村：善良頭目可以「交談」（第一次閒聊→第二次提示隱藏頭目→之後兩段閒聊輪流），頭上泡泡換新台詞。
 *             可接「妖怪委託」：到已開放章節的一張野外地圖清掉 3～5 隻精英，回村回報拿錢與經驗；同一位頭目完成後 30 分鐘才有新委託，同時只能接一件。
 * 依賴    : 10_banter（G.BANTER）、63_text（G.TEXT.ok／slots）、20_npcdata（G.NPCD）、49_party（G.PARTY）、58_forge（妖怪村頭目）、52_hub（HUB.ids）。
 */
G.MOD(680, '66_lines', (function () {
  'use strict';
  const B = G.BANTER, T = G.TEXT, PY = G.PARTY, R = G.RPG, HUB = G.HUB, F = G.FN.flags; if (!B || !T) return;
  const PN = { shiro: '白丸', hayate: '颯', kuzuha: '葛葉', ibaraki: '茨木童子', shion: '汐音', yorimitsu: '源賴光', takemikazuchi: '建御雷', enno: '役小角' };
  const ok = l => (!l.t || l.t.includes(B.tier())) && (!l.cond || T.ok(l.cond)), nm = G.FN.mapName, rnd = G.FN.pick;
  const LN = G.LINES = { npc: 0, banter: 0, battle: 0, yokai: 0 };
  /* ---------- 1. 路人 ---------- */
  /* r3.793.0：按身分／地點逐鍵覆蓋，不整份換掉（整份換會把 349 神州路人的台詞一起清掉） */
  function npc(d) { const D = G.NPCD; if (!D || !d) return; for (const k of ['ROLE', 'GREET', 'CONV', 'SHOPHI']) if (d[k]) Object.assign(D[k] = D[k] || {}, d[k]); D.CONV._ = D.CONV._ || []; LN.npc = 1; }
  /* ---------- 2. 夥伴閒聊 ---------- */
  function banter(d) { if (!d || !d.lines) return;
    for (const id in d.lines) { const s = d.lines[id], o = B.L[id] || (B.L[id] = { face: null, name: PN[id] || id }); for (const k of ['idle', 'enter', 'home', 'stage', 'ctx', 'lvup', 'loot']) if (s[k]) o[k] = s[k]; delete o.place; }
    if (Array.isArray(d.pairs) && d.pairs.length) { B.PAIR.length = 0; for (const p of d.pairs) B.PAIR.push(p); } LN.banter = 1; }
  /* ---------- 3. 戰鬥喊話 ---------- */
  const BT = {}, last = {}; let bcd = 0, bagCd = 0, wpnPend = 0;
  function battle() { for (const id in PN) { const s = T.slots['battle:' + id]; if (!s) continue; const m = BT[id] = {}; for (const l of s.lines) (m[l.tag] = m[l.tag] || []).push(l); } LN.battle = Object.keys(BT).length; }
  const joined = id => id === 'shiro' ? !!F().shiroJoin : !!F()['join_' + id];
  const party = () => (PY && PY.slots ? PY.slots() : []).filter(id => id && BT[id] && joined(id));
  function bark(tag, who, force, ex) { if (G.mode !== 'play' || B.cur || G.DLG.active()) return false; if (bcd > 0 && !force) return false;
    const c = (who ? [who] : party()).filter(id => id !== ex && party().includes(id) && (BT[id][tag] || []).some(ok)); if (!c.length) return false;
    const id = rnd(c), L = BT[id][tag].filter(ok), l = B.bagPick('b:' + id + ':' + tag + ':' + B.tier(), L); last[id] = l.text;   /* r3.793.0：抽籤袋，整輪說完才重複 */
    const cd0 = B.cd; if (!B.say(id, l.text, true)) return false; B.cd = Math.max(cd0, 6 * 60); bcd = 8 * 60; return true; }
  G.LINES.bark = bark;
  const BN = { '白九尾': '九尾', '雷獸王': '雷獸', '綿津見大神': '綿津見', '大禍津日神': '大禍津日' };   // 頭目註冊名 → 台詞 tag 名
  const tr0 = B.trigger.bind(B);
  B.trigger = function (kind, force) { if (!LN.battle) return tr0(kind, force);
    if (kind === 'fight') return void bark('start');
    if (kind === 'low') return void bark('heroLow', null, true);
    if (kind === 'clear') { const H = G.H, r = H.hp / H.hpMax; return void bark(r < 0.35 ? 'close' : r > 0.85 ? 'easy' : 'clear', null, true); }
    if (kind === 'boss') { const e = G.BOSS && G.BOSS.enc; if (e && bark('boss:' + (BN[e.name] || e.name), null, true)) return; return void bark('start', null, true); }
    return tr0(kind, force); };
  /* r3.793.0：連殺（4 秒內倒 3 隻以上）、精英現身也會喊 */
  let kills = [];
  const k0 = R.onKill.bind(R); R.onKill = function (e) { k0(e); try { yKill(e); if (!e || e.bb || !LN.battle) return; kills = kills.filter(t => G.t - t < 240); kills.push(G.t);
    if (kills.length >= 3) { kills = []; if (bark('multi', null, true)) return; }
    if (Math.random() > 0.3) return; if (G.E.some(o => o !== e && o.st !== 'dead' && o.delay <= 0)) bark('kill'); } catch (x) {} };
  if (PY && PY.cast) { const c0 = PY.cast; PY.cast = function (P, mv) { const r = c0.apply(this, arguments); if (r && mv === 'grandCombo' && P) bark('ult', P.id, true); return r; }; }
  if (G.WPN && G.WPN.equip) { const w0 = G.WPN.equip.bind(G.WPN); G.WPN.equip = function (id) { const a = G.WPN.curId && G.WPN.curId(), r = w0(id); if (id !== a && G.mode === 'play') wpnPend = 30; return r; }; }
  const eq0 = R.equip.bind(R); R.equip = function (i) { const it = R.d().bag[i], r = eq0(i); if (r && it && R.TPL[it.t] && R.TPL[it.t].slot === 'weapon') wpnPend = 30; return r; };
  const to0 = G.UI.toast.bind(G.UI); G.UI.toast = function (m) { to0.apply(G.UI, arguments); if (typeof m === 'string' && /背包已滿/.test(m) && bagCd <= 0) { if (bark('bagFull', null, true)) bagCd = 40 * 60; } };
  const bn0 = G.UI.banner.bind(G.UI); G.UI.banner = function (t) { bn0.apply(G.UI, arguments); if (t === '暴走的蛟幼體') setTimeout(() => { B.cur = null; bark('boss:暴走的蛟幼體', null, true); }, 1200); };   // 第二章交給河童的路線不經過頭目開場
  const st0 = B.step.bind(B); B.step = function () { st0(); if (bcd > 0) bcd--; if (bagCd > 0) bagCd--;
    if (wpnPend > 0 && !G.MENU.open && --wpnPend === 0) bark('weapon', null, true);
    if (LN.battle && G.t % 30 === 0 && G.mode === 'play') { const H = G.H, el = G.E.find(o => o.elite && !o.eliteSaid && o.st !== 'dead' && o.delay <= 0 && Math.hypot(o.x - H.x, o.y - H.y) < 520); if (el) { el.eliteSaid = 1; bark('elite', null, true); } }
    if (!LN.battle || !PY || !PY.list) return;
    for (const P of PY.list) { const dn = P.st === 'down';
      if (P.wasDown && !dn) bark('revive', null, true, P.id); P.wasDown = dn;
      if (!dn && P.hpMax && P.hp < P.hpMax * 0.3 && !P.lowSaid) { P.lowSaid = 1; bark('selfLow', P.id, true); } if (P.hpMax && P.hp > P.hpMax * 0.6) P.lowSaid = 0; } };
  /* ---------- 4. 妖怪村：交談、提示、委託 ---------- */
  const YV = { '鎌鼬長兄': 'c1_b_patrol', '河童大將': 'c2_b_mud', '九尾': 'c3_b_gift', '雷獸': 'c4_b_guard', '須佐之男': 'c6_b_sword', '長壁姬': 'c7_b_pages', '酒吞童子': 'c8_b_sake', '綿津見': 'c10_b_fest' };
  const yl = (q, k, tag) => { const s = T.slots['yokai:' + q + ':' + k]; return s ? s.lines.filter(l => (!tag || l.tag === tag) && ok(l)).map(l => ({ who: l.who || '', text: l.text })) : []; };
  const CD = 30 * 60 * 1000, RQ = () => G.SAVE.data.yreq || null, live = () => G.NPC.filter(n => n.anim && n.hx !== undefined && YV[n.name]);
  function pickMap() { const S = G.D.scenes, M = (G.WORLD && G.WORLD.meta) || {}, out = [];
    for (let c = 1; c <= Math.min(12, HUB.cur()); c++) for (const id of HUB.ids(c)) { const d = S[id], m = M[id] || {}; if (d && !d.boss && !d.town && !d.safe && !m.safe && !d.quest && (m.foes || []).length) out.push(id); }
    return out.length ? rnd(out) : null; }
  function accept(q, map, title) { const n = 3 + Math.floor(Math.random() * 3); G.SAVE.data.yreq = { q, map, n, k: 0, title }; G.SAVE.markDirty(); G.UI.banner('妖怪委託・' + title, '到「' + nm(map) + '」清掉 ' + n + ' 隻精英妖怪'); }
  function finish(q, who) { const d = R.d(), lv = d.lv || 1, g = 80 + lv * 12, x = 60 + lv * 10; d.gold += g; R.gainExp(x);
    (G.SAVE.data.yreqT = G.SAVE.data.yreqT || {})[q] = Date.now(); G.SAVE.data.yreq = null; G.SAVE.markDirty(); G.UI.toast(who + '的委託完成　錢 +' + g + '　經驗 +' + x); }
  function reqMenu(o, q) { const r = RQ(), t0 = (G.SAVE.data.yreqT || {})[q] || 0;
    if (r && r.q === q) { if (r.k >= r.n) return { choice: [{ label: '回報委託', then: yl(q, 'req', 'done').concat([{ do: () => finish(q, o.name) }]) }, { label: '之後再說', then: [] }] };
      return { choice: [{ label: '委託進度', then: [{ who: '', text: '（「' + r.title + '」：到「' + nm(r.map) + '」清掉精英妖怪　' + r.k + '／' + r.n + '）' }] },
        { label: '放棄委託', then: [{ do: () => { G.SAVE.data.yreq = null; G.SAVE.markDirty(); G.UI.toast('已放棄委託'); } }] }, { label: '離開', then: [] }] }; }
    if (r || Date.now() - t0 < CD) return null;
    const map = pickMap(), T3 = yl(q, 'req', 'title'); if (!map || !T3.length) return null; const title = rnd(T3).text;
    return { choice: [{ label: '接委託・' + title, then: yl(q, 'req', 'ask').concat([{ do: () => accept(q, map, title) }]) }, { label: '不了', then: [] }] }; }
  function ytalk(o) { const q = YV[o.name], f = F(), k = 'yt_' + q, v = f[k] || 0; f[k] = v + 1; G.SAVE.markDirty(); o.tx = null; o.say = null;
    let seg = v === 0 ? 'talk1' : v === 1 && !f['yh_' + q] ? 'hint' : v % 2 ? 'talk1' : 'talk2'; let L = yl(q, seg);
    if (seg === 'hint') { if (L.length) f['yh_' + q] = 1; else L = yl(q, 'talk2'); }
    if (!L.length) L = [{ ...G.ID.sp(o), text: (o.lines || ['……'])[0] }];
    const m = reqMenu(o, q); G.DLG.start(L.concat(m ? [m] : [])); }
  const sy0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { sy0(); if (G.SC.id !== 'T_yokai' || (G.UI.near && !G.UI.near.amb) || G.DLG.active()) return; let best = 70, p = null;
    for (const o of live()) { const d = Math.hypot(G.H.x - o.x, (G.H.y - o.y) * 1.6); if (d < best) { best = d; p = o; } }
    if (p) { const r = RQ(), tag = r && r.q === YV[p.name] ? (r.k >= r.n ? '（回報委託）' : '（委託中）') : ''; G.UI.near = { label: p.name + tag, own: p, tag: p.name + tag, kind: 'talk', run: () => ytalk(p) }; } };
  /* 委託目標地圖：進場生精英；擊倒計數 */
  function spawnReq() { const r = RQ(); if (!r || G.SC.id !== r.map || r.k >= r.n || (G.SPAWNHOLD && G.SPAWNHOLD(r.map))) return; const m = (G.WORLD.meta[r.map] || {}), foes = (m.foes || []).slice(); if (!foes.length) return;
    G.UI.banner('妖怪委託・' + r.title, '精英妖怪　' + r.k + '／' + r.n);
    Promise.resolve(G.ASSET.enemies(foes)).then(() => { const r2 = RQ(); if (!r2 || G.SC.id !== r2.map) return; const H = G.H, lv = (G.FOEAI && G.FOEAI.on() ? (G.SC.def.lv || 1) : Math.max(G.SC.def.lv || 1, R.d().lv || 1)) + 1;   /* r3.111.0：困難以上交給 139 換算 */
      for (let i = r2.k; i < r2.n; i++) for (let t = 0; t < 30; t++) { const a = Math.random() * 6.283, d = 280 + Math.random() * 280, x = H.x + Math.cos(a) * d, y = H.y + Math.sin(a) * d * 0.5;
        if (!G.SC.walkable(x, y)) continue; const e = G.spawnOni(x, y, 40 + i * 20, lv, rnd(foes)); if (!e) break; e.elite = 1; e.yq = 1; e.hp = e.hpMax = Math.round(e.hpMax * 4); e.atk = Math.round(e.atk * 1.3); e.ratio = (e.ratio || 1) * 1.15; break; } }, () => 0); }
  function yKill(e) { const r = RQ(); if (!e || !e.yq || !r || G.SC.id !== r.map || r.k >= r.n) return; r.k++; G.SAVE.markDirty();
    if (r.k >= r.n) { const who = Object.keys(YV).find(k => YV[k] === r.q); G.UI.banner('委託完成', '回妖怪村向' + who + '回報'); } else G.UI.toast('精英妖怪　' + r.k + '／' + r.n); }
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { en0(id); try {
    if (id === 'T_yokai') for (const o of live()) { const b = yl(YV[o.name], 'bubble').map(l => l.text); if (b.length) o.lines = b; }
    if (RQ() && RQ().map === id) G.STORY.later ? G.STORY.later(60, spawnReq) : spawnReq(); } catch (x) { console.warn('lines', x); } };
  const ud0 = G.UI.draw; G.UI.draw = function () { ud0(); const r = RQ(); if (!r || G.SC.id !== r.map || G.mode !== 'play') return;
    if (!G.DLG.active()) G.SUMI.note('妖怪委託・' + r.title + '　精英 ' + r.k + '／' + r.n + (r.k >= r.n ? '　回妖怪村回報' : ''), '#E8BB60', 13); };
  /* ---------- 5. 開機載入 ---------- */
  const get = f => fetch('a/text/' + f + '?v=' + G.VER).then(x => x.ok ? x.json() : null).catch(() => null);
  const boot0 = G.ASSET.boot.bind(G.ASSET);
  G.ASSET.boot = () => boot0().then(r => Promise.all([get('npc_daily.json'), get('party_banter.json'), get('talk.json')]).then(([a, b, c]) => { try { npc(a); banter(b); battle(); if (c && c.y) Object.assign(T.L, c); } catch (x) { console.warn('lines', x); } LN.yokai = Object.keys(T.slots).filter(k => /^yokai:/.test(k)).length; return r; }));
}));

/* ■ 119_banter2
 * 說明    : 第 2 批：夥伴對話＋D5。
 *           夥伴雙人對話：原本只在「18 秒完全不操作」且 30% 才觸發，實際遊玩幾乎看不到 → 改成：
 *             進入地圖（安全區或場上沒有敵人）約 6 秒後 55%、清場後約 2 秒 45%、安全區走動每 60～90 秒一次；戰鬥中不插話、對話／選單／過場時不插話。
 *             同一組不會連續出現（輪完一輪才重抽）；兩組雙人對話之間至少 40 秒。
 *           三人對話：出戰位只有 2 個，原本永遠不會出現 → 隊上有其中兩人就成立，缺席那位的台詞改由主角（蒼真）說，泡泡畫在主角頭上。
 *           D5 斷岳之後第一次按招式鍵沒反應：原因是斷岳最後一段連續 8～10 下重擊，每下都把命中停頓重設 10 格，招式被拖長到按鍵時還沒結束。
 *             → 命中停頓改成「14 格內連續命中只延長 2 格」，單發重擊不變（全武器共用）。
 * 依賴    : 10_banter（G.BANTER：say／queue／PAIR／L／draw）、49_party（PARTY.slots／list）、111_katana_fx（VX.impact 停頓表）。
 */
G.MOD(1170, '119_banter2', (function () {
  'use strict';
  const B = G.BANTER, VX = G.VX, H = G.H; if (!B) return;
  /* ---------- D5：命中停頓不連續疊加 ---------- */
  let hsT = -1e9;
  const im0 = VX.impact; VX.impact = function () { const h0 = G.hitstop || 0, chain = G.t - hsT < 14; const r = im0.apply(this, arguments);
    if ((G.hitstop || 0) > h0) { if (chain) G.hitstop = Math.max(h0, Math.min(G.hitstop, h0 + 2)); else hsT = G.t; } return r; };
  /* ---------- 夥伴雙人對話 ---------- */
  B.L.xue = B.L.xue || { face: null, name: '小雪', pid: 'xue' };
  const HERO = 'soma'; B.L[HERO] = B.L[HERO] || { face: 'face_soma', name: '蒼真', pid: 'soma' };
  const F = G.FN.flags, joined = id => id === 'shiro' ? !!F().shiroJoin : !!F()['join_' + id];
  const party = () => (G.PARTY && G.PARTY.slots ? G.PARTY.slots() : []).filter(id => id && joined(id) && B.L[id] && (!B.here || B.here(id)));   /* r3.486.0：不在場／合戰中不算 */
  const busy = () => G.mode !== 'play' || B.cur || (B.queue && B.queue.length) || G.DLG.active() || (G.MENU && G.MENU.open) || (G.STORY && G.STORY.cut) || G.SC.trans;
  const fighting = () => G.E.some(e => e.st !== 'dead' && !(e.delay > 0) && !e.npc && !e.train);
  let wn = 0, bag = [], lastPair = -1e9, nextWalk = 0, pendT = 0, wasFight = false, lastScene = null;
  /* r3.793.0：對話組可寫成 { t:[進度段], c:條件, l:[[id,句]…] }（舊的純陣列照用） */
  const PL = c => Array.isArray(c) ? c : c.l, gate = c => Array.isArray(c) || ((!c.t || !B.tier || c.t.includes(B.tier())) && (!c.c || !G.TEXT || G.TEXT.ok(c.c)));
  function usable(c, p) { if (!gate(c)) return false; c = PL(c); const sp = [...new Set(c.map(l => l[0]))], have = sp.filter(id => p.includes(id)); return have.length >= 2 || (sp.length === 2 && have.length === 2); }
  /* r3.884.0：talk.json 的夥伴互聊——說話的人（最多兩位夥伴＋小雪＋主角）都在畫面上才說；看天氣早晚的、這張圖的優先 */
  function talkY(p) { const T = G.TEXT; if (!T || !T.L || !T.L.y.length) return false; const xh = T.xueHere(), A = T.L.y.filter(r => r[6].every(([w]) => w === HERO || (w === 'xue' ? xh : p.includes(w))) && T.fit(r, 0) && !(G.t - (B.pairT[r[6][0][1]] || -1e9) < 54000)); if (!A.length) return false;
    const g = [0, 1, 2].map(k => A.filter(r => T.spec(r, 0) === k)), q = Math.random(), L9 = [q < 0.4 ? 2 : q < 0.8 ? 1 : 0, 1, 2, 0].map(k => g[k]).find(x => x.length), r = L9[Math.floor(Math.random() * L9.length)]; B.pairT[r[6][0][1]] = G.t; B.queue = r[6].slice(1); B.say(r[6][0][0], r[6][0][1], true); lastPair = G.t; return true; }
  function pair() { if (busy() || fighting() || G.t - lastPair < 25 * 60) return false; const p = party(); if (!p.length) return false; if (Math.random() < 0.75 && talkY(p)) return true; if (p.length < 2) return talkY(p);
    if (!bag.length) bag = B.PAIR.map((_, i) => i).sort(() => Math.random() - 0.5);
    for (let n = bag.length; n > 0; n--) { const i = bag.shift(), c = B.PAIR[i]; if (!c || !usable(c, p)) { bag.push(i); continue; }
      if (B.pairT && G.t - (B.pairT[PL(c)[0][1]] || -1e9) < 15 * 3600) { bag.push(i); continue; } if (B.pairT) B.pairT[PL(c)[0][1]] = G.t;
      const lines = PL(c).map(([id, t]) => [p.includes(id) ? id : HERO, t]); B.queue = lines.slice(1); B.say(lines[0][0], lines[0][1], true); lastPair = G.t; return true; }
    return talkY(p); }
  B.pairNow = pair;
  const st0 = B.step; B.step = function () { st0.apply(this, arguments); if (G.mode !== 'play') return;
    const f = fighting(), safe = G.SC.def && G.SC.def.safe;
    if (G.SC.id !== lastScene) { lastScene = G.SC.id; pendT = (safe || !f) && Math.random() < 0.8 ? G.t + 360 : 0; nextWalk = G.t + (38 + Math.random() * 22) * 60; }
    if (wasFight && !f && Math.random() < 0.45) pendT = Math.max(pendT, G.t + 120); wasFight = f;
    if (pendT && G.t >= pendT) { if (pair() || G.t - pendT > 600) pendT = 0; }
    if ((safe || !f) && G.t >= nextWalk) { const moving = H.st === 'walk' || G.t - (G.IN.lastAct || 0) < 120; if (!moving) nextWalk = G.t + 600; else { nextWalk = G.t + (38 + Math.random() * 22) * 60; if (!(wn++ % 3 === 2 ? 0 : pair()) && !busy()) B.trigger('idle', true); } } };   /* 走路時大約 50 秒一次：兩次互聊、一次單句 */
  /* 主角說的那句：泡泡畫在主角頭上 */
  const dr0 = B.draw; B.draw = function () { const c = B.cur; if (!c || c.id !== HERO) return dr0.apply(this, arguments); if (G.DLG.active()) return;
    const ctx = G.ctx, d = B.L[HERO], a = Math.max(0, Math.min(1, c.t / 10, (c.life - c.t) / 15)), sc = G.SC.depth(H.y), p = G.SC.overPt(H, G.HERO_H * sc * 1.25);
    ctx.save(); ctx.globalAlpha = a; ctx.font = `700 ${12 * G.FS()}px ${G.FONT}`;
    const lines = G.wrap(c.text, Math.min(240, G.LW * 0.32)), lh = 16 * G.FS(), w = Math.max(...lines.map(l => ctx.measureText(l).width), ctx.measureText(d.name).width) + 22, h = 20 + lines.length * lh;
    const x = Math.max(8 + G.SAFE.l, Math.min(G.LW - w - 8 - G.SAFE.r, p.x - w / 2)), y = Math.max(8 + G.SAFE.t, G.SUMI.lowA() + 6, p.y - h - 10);
    G.SUMI.both(x - 14, y - 4, w + 28, h + 9, 20);
    const tx = Math.max(x + 12, Math.min(x + w - 12, p.x)); ctx.fillStyle = 'rgba(24,21,18,.93)'; ctx.beginPath(); ctx.moveTo(tx - 6, y + h - 1); ctx.lineTo(tx + 6, y + h - 1); ctx.lineTo(tx, y + h + 8); ctx.closePath(); ctx.fill();
    G.txt(d.name, x + 11, y + 11, 10, G.C.gold, 'left', G.FONT_S, 900); lines.forEach((l, i) => G.txt(l, x + 11, y + 11 + (i + 1) * lh, 12, G.C.ink, 'left', G.FONT, 700)); ctx.restore(); };
  /* ---------- r3.885.0：風景前面聊一段（talk.json 的 k：{ 地圖: { at, L:[[先開口的人, 進度起, 迄, 時段, 天氣, [[說話的人, 句子]…]]…] } }） ----------
   * 走到那附近、四周沒有敵人 → 隊裡還沒在這裡聊過的一位先走過去等，點他就聊；每張圖每個人一次（flags.cs_圖_人）。等的時候不出新的妖怪（最多 40 秒） */
  const SAME = { E07_2: 'E01_2' }, CS = G.CHATSPOT = { cur: null, t0: 0, hold: () => !!CS.cur && G.t - CS.t0 < 2400 && near(460) };
  const spotOf = () => { const k = G.TEXT && G.TEXT.L && G.TEXT.L.k, id = SAME[G.SC.id] || G.SC.id; return k && k[id] ? { id, at: k[id].at, L: k[id].L } : null; }, near = r => !!CS.cur && Math.hypot(H.x - CS.cur.at[0], (H.y - CS.cur.at[1]) * 1.3) < r;
  const foeNear = (x, y, r) => G.E.some(e => e.st !== 'dead' && e.hp > 0 && !e.ally && !e.train && !(e.delay > 0) && Math.hypot(e.x - x, (e.y - y) * 1.3) < r), key = (m, w) => 'cs_' + m + '_' + w;
  const csEnd = () => { const c = CS.cur; if (!c) return; c.dead = 1; CS.cur = null; if (G.HUB && G.HUB.marks) G.HUB.marks = G.HUB.marks.filter(m => m.id !== 'cspot'); };
  function csTalk(c) { const L = c.r[5].map(([w, t]) => G.FN.say(w === 'ibaraki' ? '茨木' : (B.L[w] || {}).name || w, t)); G.DLG.start(L, () => { F()[key(c.id, c.who)] = 1; if (G.HEART && G.HEART.warm) G.HEART.warm(c.who, 2); G.SAVE.markDirty(); csEnd(); }); }
  function csStep() { const c = CS.cur, S9 = spotOf(); if (c && (!S9 || c.sid !== G.SC.id)) return csEnd(); if (!S9 || G.mode !== 'play' || G.SC.trans || G.DLG.active() || (G.STORY && G.STORY.cut) || (G.QSTAGE && G.QSTAGE.Z) || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) || B.war()) return;
    if (c) { if (foeNear(H.x, H.y, 420) || foeNear(c.at[0], c.at[1], 420) || !near(640) || (c.who !== 'xue' && !party().includes(c.who))) csEnd(); return; }
    const d = Math.hypot(H.x - S9.at[0], (H.y - S9.at[1]) * 1.3); if (d > 400 || foeNear(H.x, H.y, 480) || foeNear(S9.at[0], S9.at[1], 480)) return;
    const T = G.TEXT, p = party(), xh = T.xueHere(), A = S9.L.filter(r => !F()[key(S9.id, r[0])] && (r[0] === 'xue' ? xh : p.includes(r[0])) && r[5].every(([w]) => w === HERO || (w === 'xue' ? xh : p.includes(w))) && (!G.AMB || !G.AMB.inP || G.AMB.inP(r[1], r[2])) && T.tw(r[3], r[4])); if (!A.length) return;
    const r = A.find(r => r[0] !== 'xue') || A[0], q = (G.SC.snap && G.SC.snap(S9.at[0], S9.at[1], 'walk', 160)) || S9.at, me = CS.cur = { id: S9.id, sid: G.SC.id, at: [q[0], q[1]], who: r[0], r }; CS.t0 = G.t; const nm = (B.L[r[0]] || {}).name || r[0], X = r[0] === 'xue' && G.XUE && G.XUE.o; if (!X && G.STAGE && G.STAGE.lead) G.STAGE.lead(nm, q[0], q[1], () => !me.dead && CS.cur === me);
    const P = !X && G.PARTY.list.find(m => m.id === r[0]), o = X || P; if (!o || !G.HUB || !G.HUB.marks) return csEnd(); G.HUB.marks.push({ id: 'cspot', get x() { return o.x; }, set x(v) {}, get y() { return o.y; }, set y(v) {}, label: nm + '・說說話', pid: r[0], kind: 'talk', main: false, lh: 1.25, run: () => csTalk(me) }); }
  const st1 = B.step; B.step = function () { st1.apply(this, arguments); if (G.t % 20 === 0) try { csStep(); } catch (x) { console.warn('chatspot', x); } };
}));
