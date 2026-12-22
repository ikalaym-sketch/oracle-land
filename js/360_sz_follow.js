/* ==========================================================================
 * 檔案    : js/360_sz_follow.js
 * 版本    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.811.0  (2026-12-18)　通關後同行：夥伴›同行分頁（請他同行／先回去、頭像）、說話距離放寬、同名站樁人物同行時藏起來
 * 舊版    : r3.797.0  (2026-12-18)　新增：洛千機、李長歌隨行與招募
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
 * ========================================================================== */
'use strict';
(function () {
  const H = G.H, SC = G.SC, F = () => G.SAVE.data.flags, K = y => G.HERO_H * SC.depth(y), done = id => !!(G.QST && G.QST.isDone && G.QST.isDone(id));
  const say = (who, text) => ({ who, text }), nar = t => ({ who: '', text: t }), act = f => ({ do: f });
  const 李 = t => say('li_changge', t), 洛 = t => say('luo_qianji', t), 三 = t => say('柳三娘', t), 蒼 = t => say('soma', t), 雪 = t => say('xue', t), 奧 = t => say('gd_odin', t);
  const CL = { idle: 'idle', walk: 'run', attack: 'atk1', hurt: 'hurt' }, Q = ['atk1', 'atk2', 'atk3', 'skill1'];
  const WHO = {
    li: { name: '李長歌', u: 'n_sz_li_changge', story: () => done('sz7') && !done('sz15'), home: 'SZ28', homeN: '湖岸客棧',
      chat: ['（晃了晃酒葫蘆）……這個聲音，我好像聽了很多年。', '你出刀的時候，肩膀先動。……我怎麼會知道這個？', '走吧。路上有酒館的話，叫我。', '那把劍，你用得還順手嗎？……我只是問問。'] },
    luo: { name: '洛千機', u: 'n_sz_luo_qianji', story: () => done('sz1') && !F().sz_luo_gone, home: 'G12', homeN: '世界樹丘陵',
      chat: ['落葉掃到第三千片了。奧丁說，跟你出來走走也算數。……他說的。真的。', '（轉著槍）這次我走在你後面。你回頭的時候，我會在。', '別這樣看我。……我知道，我欠你們的，掃不完。', '天京的酒，我還欠你一頓。這次是真的。'] } };
  const post = () => done('szep');
  const want = k => { const f = F(), w = WHO[k]; if (post()) return !!f['sz_fol_' + k]; return /^SZ/.test(SC.id || '') && w.story(); };
  const OWN = {};
  const busy = () => G.mode !== 'play' || (G.KASSEN && G.KASSEN.on) || (G.DUEL && G.DUEL.on) || (G.HW && G.HW.sc) || (G.STORY && G.STORY.cut);
  const statics = nm => (G.NPC || []).concat(G.AMB && G.AMB.list ? G.AMB.list : []).filter(n => n && n.name === nm);
  const clash = (k, s) => { const nm = WHO[k].name; if (post()) return G.MALLY.list.some(o => o !== s && o.name === nm && o.map === SC.id && o.st !== 'dead');   /* r3.811.0：通關後同名的站樁人物改成藏起來（見 hideDup），不再讓隨行的消失 */
    return statics(nm).some(n => n.x > -999 && n.alpha !== 0) || G.MALLY.list.some(o => o !== s && o.name === nm && o.map === SC.id && o.st !== 'dead'); };
  function hideDup() { if (!post()) return; for (const k in WHO) { const on = !!OWN[k], nm = WHO[k].name;   /* 同行中：地圖上同名的站樁人物先藏起來；不同行了再放回來 */
      for (const n of statics(nm)) { if (on && !n._folHx) { n._folHx = 1; n._folX = n.x; n.x = -9999; } else if (!on && n._folHx) { n._folHx = 0; n.x = n._folX; } } } }
  function drop(k) { const s = OWN[k]; OWN[k] = null; if (s) { const i = G.MALLY.list.indexOf(s); if (i >= 0) G.MALLY.list.splice(i, 1); } }
  function spawn(k) { const w = WHO[k], M = G.MALLY, kk = K(H.y), lv = Math.max(SC.def.lv || 1, G.RPG.d().lv || 1), i = k === 'li' ? 1 : -1;
    const s = M.spawn({ map: SC.id, x: H.x - H.face * kk * 1.1, y: H.y + i * 18, u: w.u, lv, hpK: 6, atkK: 2.2, leash: G.HERO_H * 12, name: w.name, hk: 0.96, cl: Object.assign({}, CL),
      hfx: o => { o.cl.attack = Q[(Q.indexOf(o.cl.attack) + 1) % Q.length]; } }); if (s) { s._fol = k; s.face = H.face; } OWN[k] = s; }
  function tick() { if (!G.MALLY || !SC.def) return; for (const k in WHO) { const s = OWN[k];
      if (!want(k) || busy() || clash(k, s)) { if (s) drop(k); continue; }
      if (s && (s.map !== SC.id || !G.MALLY.list.includes(s))) drop(k); if (!OWN[k]) spawn(k); } hideDup(); }
  /* 每格：沒有敵人時跟在主角後面（太遠就直接到身邊） */
  function follow() { const kk = K(H.y), fight = G.E.some(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally && Math.hypot(e.x - H.x, (e.y - H.y) * 1.4) < kk * 6);
    for (const k in OWN) { const s = OWN[k]; if (!s) continue; const i = k === 'li' ? 1 : -1; s.hx = H.x - H.face * kk * (k === 'li' ? 1.0 : 1.6); s.hy = H.y + i * 18;
      if (Math.hypot(s.x - H.x, s.y - H.y) > kk * 11) { s.x = s.hx; s.y = s.hy; }
      if (!fight && post() && !G.UI.near && !(G.DLG && G.DLG.active()) && Math.hypot(s.x - H.x, (s.y - H.y) * 1.4) < kk * 2.0) G.UI.near = { label: WHO[k].name, kind: 'talk', run: () => talk(k) }; } }
  function talk(k) { const w = WHO[k], f = F(), n = (f['sz_fol_n_' + k] = ((f['sz_fol_n_' + k] || 0) + 1)), sp = k === 'li' ? 李 : 洛;
    G.DLG.start([sp(w.chat[n % w.chat.length]), { choice: [{ label: '繼續一起走', then: [] }, { label: '先回' + w.homeN + '等', then: [sp(k === 'li' ? '好。我回客棧。……三娘會多擺一個碗吧。' : '行。我回去掃葉子。……想我了就來。'), act(() => { f['sz_fol_' + k] = 0; drop(k); G.SAVE.markDirty(); })] }] }]); }

  /* ---------- 招募：李長歌（柳三娘的舊物委託） ---------- */
  const ITEMS = { a: ['SZ01', '劍穗', '（碼頭邊的繩堆裡，纏著一條褪色的青色劍穗。）'], b: ['SZ05', '詩稿', '（茶館後面的竹簍裡，有一疊被酒漬染黃的紙。字很亂，最後一行寫著「長歌」。）'], c: ['SZ22', '酒葫蘆', '（城牆下的石縫裡，卡著一個舊酒葫蘆。底下刻了兩個字：「兩碗」。）'] };
  const got = () => ['a', 'b', 'c'].filter(x => F()['sz_li_' + x]).length;
  function liMark() { const f = F(); if (!f.sz_li_q) return G.DLG.start([三('客官，有件事想拜託你。'), 三('那位劍客……每天來，喝完就睡。可他睡著的時候，手總是在找什麼。'), 三('他以前身上有三樣東西：一條青色的劍穗、一疊寫壞的詩稿、一個舊酒葫蘆。'),
      三('打完仗以後，三樣都不見了。聽說最後一次有人看到，是在琅琊港、天京、還有拒馬關。'), 三('他不會全想起來的。……我知道。可是至少，讓他的手別再空著。'), act(() => { f.sz_li_q = 1; G.SAVE.markDirty(); G.UI.banner('舊物', '琅琊港的劍穗、天京的詩稿、拒馬關的酒葫蘆'); })]);
    if (got() < 3) return G.DLG.start([三('還差 ' + (3 - got()) + ' 樣。……不急，他每天都在。')]);
    if (!f.sz_rec_li) return G.DLG.start([nar('（客棧裡。李長歌趴在桌上，面前擺著兩個碗。）'), 三('長歌。有人幫你把東西找回來了。'), 李('……嗯？'), nar('（你把劍穗、詩稿、酒葫蘆放在他面前。他看了很久。）'),
      李('（拿起酒葫蘆，在手裡轉了一圈）……兩碗。'), 李('我想不起來另一碗是給誰的。'), 李('可是這個葫蘆拿在手上，我的手不抖了。'), 李('（看著你）你們要去的地方，路上有酒嗎？'), 蒼('有。'), 李('那我跟你們走一段。……反正劍法還記得。'),
      三('（多擺了一個碗，又收了回去）去吧。回來的時候，我溫好酒等你們。'), act(() => { f.sz_rec_li = 1; f.sz_fol_li = 1; G.SAVE.markDirty(); G.UI.banner('李長歌　同行', '走到他身邊可以說話；要他先回去，之後回客棧找他'); })]);
    if (!f.sz_fol_li) return G.DLG.start([三('長歌在後面睡呢。……要叫他嗎？'), { choice: [{ label: '請李長歌同行', then: [李('……又要出門？好。等我把這碗喝完。'), act(() => { f.sz_fol_li = 1; G.SAVE.markDirty(); })] }, { label: '讓他睡吧', then: [] }] }]);
    G.DLG.start([三('他跟著你們，我就放心了。')]); }
  /* ---------- 招募：洛千機（信的存檔） ---------- */
  function luoMark() { const f = F(); if (!f.sz_rec_luo) return G.DLG.start([nar('（世界樹的根底下，一個紅頭髮的青年拿著掃帚，一片一片地掃落葉。）'), 洛('……喲。'), 洛('別這樣看我。我現在只是掃葉子的。'), 洛('另一半回深淵了。剩下的這一半——就是你信的那一半。'),
      奧('（從樹後走出來）他每天掃一萬片。今天已經掃完了。'), 奧('……帶他出去走走吧。贖罪，不一定只能待在這裡。'), 洛('（愣了一下，笑出來）……老頭子，你今天心情很好啊。'), 洛('蒼真。你信我一次了。這次換我走在你後面。'),
      act(() => { f.sz_rec_luo = 1; f.sz_fol_luo = 1; G.SAVE.markDirty(); G.UI.banner('洛千機　同行', '走到他身邊可以說話；要他先回去，之後回世界樹丘陵找他'); })]);
    if (!f.sz_fol_luo) return G.DLG.start([洛('（把掃帚靠在樹根上）要出門？……等我，馬上來。'), act(() => { f.sz_fol_luo = 1; G.SAVE.markDirty(); })]);
    G.DLG.start([洛('我就在你後面。')]); }
  function marks() { const HB = G.HUB; if (!HB || !HB.marks || !SC.def) return; const f = F(), id = SC.id, has = mid => HB.marks.some(m => m.id === mid), N = SC.def.nodes || {}, at = (x, y) => (SC.snap && SC.snap(x, y, 'walk', 160)) || [x, y];
    const put = (mid, p, label, kind, run) => { if (!has(mid)) HB.marks.push({ id: mid, keep: id, x: p[0], y: p[1], label, kind, main: false, run }); };
    const rm = mid => { HB.marks = HB.marks.filter(m => m.id !== mid); };
    if (!post()) return;
    if (id === 'SZ28') { if (!f.sz_rec_li || !f.sz_fol_li) put('sz_li_q', at(...(N.center || [SC.def.w / 2, SC.def.h * 0.6])), f.sz_rec_li ? '找李長歌同行' : f.sz_li_q ? '柳三娘（舊物）' : '柳三娘有事相求', 'talk', liMark); else rm('sz_li_q'); }
    if (f.sz_li_q && !f.sz_rec_li) for (const x of ['a', 'b', 'c']) { const [m, nm, line] = ITEMS[x]; if (id !== m) continue; if (f['sz_li_' + x]) { rm('sz_li_' + x); continue; }
      const c = N.center || [SC.def.w / 2, SC.def.h * 0.6]; put('sz_li_' + x, at(c[0] + 260, c[1] + 40), '（發光的東西）', 'look', () => G.DLG.start([nar(line), act(() => { f['sz_li_' + x] = 1; G.SAVE.markDirty(); rm('sz_li_' + x); G.UI.banner('找到了　' + nm, '舊物 ' + got() + '／3'); })])); }
    if (id === 'G12' && f.sz_trust === 1) { if (!f.sz_rec_luo || !f.sz_fol_luo) put('sz_luo_r', at(...(N.center || [SC.def.w / 2, SC.def.h * 0.6])), f.sz_rec_luo ? '找洛千機同行' : '紅髮的掃葉人', 'talk', luoMark); else rm('sz_luo_r'); } }
  (function hk() { if (!G.STORY || !G.STORY.step || !G.MALLY || !G.HUB) return setTimeout(hk, 120); const s0 = G.STORY.step.bind(G.STORY); let tk = 0;
    G.STORY.step = function () { s0(); try { if (++tk % 20 === 0) { tick(); marks(); tabSync(); } follow(); } catch (e) { if (tk % 600 === 0) console.warn('szfol', e); } };
    const en0 = G.STORY.onEnter && G.STORY.onEnter.bind(G.STORY); if (en0) G.STORY.onEnter = function () { for (const k in OWN) drop(k); return en0.apply(this, arguments); }; })();
  /* ---------- r3.811.0：選單「夥伴 › 同行」——通關後招募的人，在這裡請他同行或先回去 ---------- */
  const REC = { li: () => !!F().sz_rec_li, luo: () => !!F().sz_rec_luo }, CAN = { li: () => true, luo: () => F().sz_trust === 1 };
  const HINT = { li: '湖岸客棧的柳三娘，好像有事想拜託人。', luo: '世界樹丘陵，有個掃落葉的紅髮青年。' };
  const DESC = { li: '醉仙湖畔的劍客。喝完就睡，醒了又喝；劍法倒是一點也沒忘。', luo: '在世界樹下掃落葉贖罪的槍客。說這次要走在你後面。' };
  const PG = { sel: 0 };
  const BI = {}, BF = { li: 'bust_li_changge', luo: 'bust_luo_qianji' }, bust = k => { let im = BI[k]; if (!im) { im = BI[k] = new Image(); im.src = 'a/bust/' + BF[k] + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  function setFol(k, on) { const f = F(); f['sz_fol_' + k] = on ? 1 : 0; if (!on) drop(k); G.SAVE.markDirty(); hideDup();
    G.UI.toast(on ? WHO[k].name + ' 一起走了' : WHO[k].name + ' 回' + WHO[k].homeN + '了'); }
  function page(x, y, w, h) { const M = G.MENU, U = M.ui, C = G.C, fs = G.FS(), ctx = G.ctx;
    if (!post()) { U.box(x, y, w, h); G.txt('終章結束以後開放', x + w / 2, y + h / 2 - 10, 15, C.dim, 'center', G.FONT_S, 900); G.txt('在神州各地遇到的人，之後可以請他們同行。', x + w / 2, y + h / 2 + 18, 11, C.sub, 'center', G.FONT, 600); return; }
    const ks = Object.keys(WHO).filter(k => CAN[k]()), lw = Math.min(300, w * 0.38), RH = 50 * fs, sel = Math.min(ks.length - 1, PG.sel);
    U.box(x, y, lw, h); ks.forEach((k, i) => { const yy = y + 6 + i * RH, r = REC[k](), on = r && !!F()['sz_fol_' + k];
      if (i === sel) { ctx.fillStyle = 'rgba(120,80,30,.45)'; G.rr(x + 6, yy + 2, lw - 12, RH - 4, 6); ctx.fill(); }
      const ps = RH - 14, pcx = x + 16 + ps / 2, pcy = yy + RH / 2, im = r ? bust(k) : null;   /* 圓形頭像（同夥伴頁） */
      ctx.save(); ctx.beginPath(); ctx.arc(pcx, pcy, ps / 2, 0, 6.283); ctx.fillStyle = '#d9c9aa'; ctx.fill(); if (im) { ctx.clip(); ctx.drawImage(im, 146, 34, 220, 220, pcx - ps / 2, pcy - ps / 2, ps, ps); } ctx.restore();
      ctx.beginPath(); ctx.arc(pcx, pcy, ps / 2, 0, 6.283); ctx.strokeStyle = 'rgba(160,120,60,.7)'; ctx.lineWidth = 1.5; ctx.stroke(); const tx = x + 24 + ps;
      G.txt(r ? WHO[k].name : '？？？', tx, yy + RH * 0.36, 14, r ? C.ink : C.dim, 'left', G.FONT_S, 900);
      G.txt(!r ? '尚未相遇' : on ? '同行中' : '在' + WHO[k].homeN + '等', tx, yy + RH * 0.70, 11, on ? '#86cf8f' : C.sub, 'left', G.FONT, 600);
      U.hit(x + 6, yy + 2, lw - 12, RH - 4, () => { PG.sel = i; }); });
    const k = ks[sel], cx = x + lw + 8, cw = w - lw - 8; U.box(cx, y, cw, h); if (!k) return; const r = REC[k](), on = r && !!F()['sz_fol_' + k];
    if (!r) { G.txt('尚未相遇', cx + cw / 2, y + 60, 16, C.dim, 'center', G.FONT_S, 900); G.txt(HINT[k], cx + cw / 2, y + 92, 12, C.sub, 'center', G.FONT, 600); return; }
    let ty = y + 30; G.txt(WHO[k].name, cx + 18, ty, 17, C.ink, 'left', G.FONT_S, 900); ty += 28;
    ctx.font = `600 ${12 * fs}px ${G.FONT}`; for (const l of G.wrap(DESC[k], cw - 36)) { G.txt(l, cx + 18, ty, 12, C.sub, 'left', G.FONT, 600); ty += 20 * fs; }
    ty += 8; G.txt(on ? '現在跟你一起走。去任何地方都會跟著，遇到敵人會一起打。' : '現在在' + WHO[k].homeN + '等你。', cx + 18, ty, 11, C.sub, 'left', G.FONT, 600); ty += 30;
    U.button(cx + 18, ty, 150, 32, on ? '請他先回去' : '請他同行', () => setFol(k, !on), on ? '' : 'main');
    G.txt('旁邊沒有敵人時，走到他身邊也能說話。', cx + 18, ty + 50, 10, C.dim, 'left', G.FONT, 500); }
  (function mn() { const M = G.MENU; if (!M || !M.PAGE || !M.GROUPS || !M.ui) return setTimeout(mn, 150); M.PAGE['同行'] = page; })();
  function tabSync() { const M = G.MENU; if (!M || !M.GROUPS) return; const g = M.GROUPS.find(q => q[0] === '夥伴'); if (!g) return; const i = g[1].findIndex(q => q[1] === '同行');   /* 通關後才出現分頁（不提前爆雷） */
    if (post() && i < 0) g[1].push(['同行', '同行']); else if (!post() && i >= 0) g[1].splice(i, 1); }
  G.SZFOL = { OWN, WHO, drop, tick, post, REC, CAN, HINT, DESC, setFol };   /* r3.827.0：後六個給水墨同行頁（444）用 */
})();
