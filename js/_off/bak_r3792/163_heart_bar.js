/* ==========================================================================
 * 神諭之地 重製版 — 163_heart.js
 * Version : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.796.0  (2026-12-17)　任務演出：渡船護送、狐嫁送行、三個雷脈閥、守護小雷獸、工人下山（356 共用系統擴充：船、落雷、守護、停留）
 * 舊版    : r3.793.0  (2026-12-17)　台詞審視：改得更白話（夥伴心事、龍篇用字）
 * 舊版    : r3.789.0  (2026-12-17)　任務「可接」改卡片（委託人頭像、前往直接傳到委託人旁）
 * 舊版    : r3.753.0  (2026-12-14)　掃墳回響 id 改 h6b（原與還白羽共用 h6），舊檔一次性轉換
 * 舊版    : r3.713.0  (2026-12-12)　報告收尾：開場先提失蹤、田埂、狐嫁停頓、筆跡伏筆、立約殿與尾聲精簡、城戰喘息、心結兩套門檻、外傳接回主線、守島碑、旅途日誌、雪與道滿等重逢後才在場
 * 內容    : 1. 八位夥伴的心事改由「夥伴本人開口」起頭：條件到了，回到神社／城鎮時夥伴會主動說話（每件心事只主動問一次）。
 *              選「晚點再說」之後，夥伴頭上留著「…」，可到 選單›夥伴›心事 再聽。
 *           2. 原本的委託人（澄岳／冬乃／天狗長者／汀江）改成心事的第一站。
 *           3. 標題統一成「〔夥伴〕的心事：標題」；颯、汐音解開後也有傷害 +10%（結局的「心」照舊）。
 *           4. 給夥伴頁（51）與任務頁（107）用的資料：G.HEART.of／state／page／openRows。
 * 依賴    : 53_quest、49_party、05_dialog、52_hub、08_menu。
 * 存檔    : flags.hq_<任務> 已答應聽；flags.ha_<任務> 已主動問過；flags.heartTip 已提示過；qs[id].h 步驟已對齊新版。
 * ========================================================================== */
'use strict';
(function () {
  const Q = G.QST, PY = G.PARTY, SC = G.SC; if (!Q || !PY) return;
  const F = () => G.SAVE.data.flags, say = Q.say, HUB = G.HUB, ctx = G.ctx;
  const L = [
    { pid: 'shiro', who: '白丸', qid: 'c6_s_shiro', sub: '守門的理由', eff: '白丸傷害 +10%',
      open: ['蒼真。……試煉場的那扇門，我想再去看一次。', '不會太久。陪我走一趟。'], later: '……嗯。我等你。' },
    { pid: 'kuzuha', who: '葛葉', qid: 'c5_s_kuzuha', sub: '狐火與爐火', eff: '葛葉傷害 +10%',
      open: ['……蒼真。共灶的火，我點不起來。', '狐火明明也是火。……你陪我回去看看，好不好？'], later: '……沒關係。我再自己想一下。' },
    { pid: 'hayate', who: '颯', qid: 'c9_s_hayate', sub: '天狗族的叛徒', eff: '颯傷害 +10%',
      open: ['喂，蒼真。高原的長者託人帶話，說有師父的事要講。', '……我一個人去，怕會直接掀了他的屋頂。你也來。'], later: '哼。反正那老頭也跑不掉。' },
    { pid: 'shion', who: '汐音', qid: 'c10_s_shion', sub: '汐音的母親', eff: '汐音傷害 +10%',
      open: ['蒼真……澪都有位汀江婆婆，說她記得我娘。', '我想去問。可是……一個人，不太敢聽。'], later: '嗯……等你有空的時候。' },
    { pid: 'ibaraki', who: '茨木', qid: 'c11_s_ibaraki', sub: '霧裡的野菊', eff: '茨木傷害 +10%',
      open: ['蒼真。黃泉的霧裡……我好像看到一個人。', '一個不該在那裡的人。陪我去確認。'], later: '……隨你。我不急。' },
    { pid: 'yorimitsu', who: '源賴光', qid: 'pt_yorimitsu', sub: '童子切的重量', eff: '依你的選擇：酒吞的葫蘆／對鬼族與頭目傷害 +25%',
      open: ['蒼真殿。有一筆舊帳，我想親自去算。', '是我這把童子切欠下的。可否陪我走一趟？'], later: '無妨。帳放了這麼多年，不差這幾天。' },
    { pid: 'takemikazuchi', who: '建御雷', qid: 'pt_takemi', sub: '雷神的誓', eff: '小雷獸跟隨，建御雷傷害 +30%',
      open: ['蒼真。雷原上有一隻小雷獸，一見到我就發抖。', '……神，也會怕被害怕。說來可笑。陪我去一趟。'], later: '好。牠大概也還沒準備好。' },
    { pid: 'enno', who: '役小角', qid: 'pt_enno', sub: '前鬼與後鬼', eff: '役小角傷害 +15%',
      open: ['蒼真——前鬼和後鬼吵架，離家出走了。', '我叫不回來。他們只聽打贏他們的人……幫我。'], later: '唔……那我先去把他們的碗洗了。' }];
  const HT = G.HEART = { L, by: {} };
  for (const h of L) { const q = Q.by[h.qid]; if (!q) continue; HT.by[h.pid] = h; h.q = q; h.name = h.who + '的心事'; q.heart = h.pid; q.title = h.name + '：' + h.sub;
    const g = q.giver, n0 = g ? g.need : q.need; h.cond = () => !n0 || !!n0();
    if (g) { q.steps.unshift({ t: 'talk', map: g.map, at: g.at, dx: g.dx, u: g.u, name: g.name, text: '找' + g.name + '問清楚', lines: g.lines }); delete q.giver; h.shift = 1; }
    q.need = () => !!F()['hq_' + h.qid]; }
  { const add = (id, t, d) => { const q = Q.by[id]; if (q && !q.done) q.done = () => G.UI.banner(t, d); };   // 颯、汐音：解開後也有加成
    add('c9_s_hayate', '颯的心事', '颯傷害 +10%'); add('c10_s_shion', '汐音的心事', '汐音傷害 +10%');
    const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { const P = opt && opt.party;
      if (P && typeof P === 'object' && ((P.id === 'hayate' && Q.isDone('c9_s_hayate')) || (P.id === 'shion' && Q.isDone('c10_s_shion')))) mult *= 1.1; return dm0.call(this, e, mult, big, fc, opt); }; }
  const chOk = q => !q.ch || (HUB && (HUB.open(q.ch) || q.ch <= HUB.cur()));
  /* 狀態：0 還沒到時候｜1 想跟你說｜2 進行中｜3 已解開；-1＝尚未加入 */
  HT.state = function (pid) { const h = HT.by[pid]; if (!h || !PY.joined(pid)) return -1; const s = Q.state(h.qid); if (s) return s.done ? 3 : 2; return chOk(h.q) && h.cond() ? 1 : 0; };
  HT.of = pid => HT.by[pid];
  const safe = () => { const id = SC.id || ''; return id === 'hub_shrine' || id === 'hub_city' || id.indexOf('T_') === 0; };
  HT.safe = safe;
  function mig() { const qs = G.SAVE.data.qs || {}; for (const h of L) { const s = qs[h.qid]; if (s && !s.h) { if (h.shift && !s.done) s.s = (s.s || 0) + 1; s.h = 1; } } }   // 舊存檔：進行中的步驟往後一格（多了第一站）
  function accept(h) { F()['hq_' + h.qid] = true; F()['ha_' + h.qid] = true; Q.start(h.qid); const s = Q.state(h.qid); if (s) s.h = 1; G.RPG.d().track = h.qid; G.SAVE.markDirty(); }
  /* 夥伴開口：兩句話＋選項。ask＝主動問（可晚點再說） */
  HT.talk = function (pid) { const h = HT.by[pid]; if (!h || HT.state(pid) !== 1 || G.DLG.active()) return false; F()['ha_' + h.qid] = true; let yes = 0;
    G.DLG.start([say(h.who, h.open[0]), say(h.who, h.open[1]),
      { choice: [{ label: '聽' + h.who + '說', then: [{ do: () => { yes = 1; } }, say('蒼真', '好。我陪你去。')] }, { label: '晚點再說', then: [say(h.who, h.later)] }] }],
      () => { if (yes) accept(h); else if (!F().heartTip) { F().heartTip = true; G.UI.toast('想聽的時候，到 選單›夥伴›心事 可以再聽他說'); } G.SAVE.markDirty(); }); return true; };
  const busy = () => { try { if (G.DLG._endT && G.t - G.DLG._endT < 180) return true; if (G.EV && G.EV.cur) return true; if (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) return true; if (G.KASSEN && G.KASSEN.on) return true;
      if (Q.L.some(q => { const s = Q.cur && Q.cur(q.id); return s && (q.main || s.t === 'cut' || s.t === 'fn' || s.t === 'hold') && (s.map === SC.id || (Array.isArray(s.at) && s.map === SC.id)); })) return true;
      if (Q.hold) return true; } catch (x) {} return false; };
  let enT = 0; const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { try { mig(); } catch (e) { } enT = G.t; return en0(id); };
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0();
    if (G.t % 30 || G.t - enT < 100 || G.mode !== 'play' || !safe() || G.DLG.active() || SC.trans || (G.MENU && G.MENU.open)) return;
    if (busy()) return;   /* r3.407.0：本圖有主線／劇情步驟、世界事件、頭目戰、剛結束對話 3 秒內：先不開口 */
    const away = pid => F().post_bye && !(PY.slots && PY.slots().includes(pid));   /* r3.557：結局告別後，不在隊伍裡的夥伴（回到各自的地方）不主動開口 */
    for (const h of L) { if (F()['ha_' + h.qid] || HT.state(h.pid) !== 1 || away(h.pid)) continue; HT.talk(h.pid); break; } };
  /* 頭上的「…」：有心事還沒聽的夥伴（跟任務記號同一種字樣） */
  const BUB = new Image(); BUB.src = 'a/p/objs/ui_heart_bubble.webp?v=' + G.VER;
  /* r3.598.0：泡泡保險——每次進地圖最多顯示 20 秒、同一位最多出現在 3 張地圖（夥伴一直沒機會開口時，不會整場掛著） */
  const BT = {}; let bubMap = null; function bubOk(pid) { if (bubMap !== SC.id) { bubMap = SC.id; for (const k in BT) delete BT[k]; } const f = F(), ck = 'hb_' + pid;
    if (!BT[pid]) { if ((f[ck] | 0) >= 3) return false; BT[pid] = G.t; f[ck] = (f[ck] | 0) + 1; } return G.t - BT[pid] < 1200; }
  const dr0 = PY.draw; PY.draw = function (P) { dr0.call(this, P); if (!P || !P.r || HT.state(P.id) !== 1) return; { const h = HT.by[P.id]; if (h && F()['ha_' + h.qid]) return; if (!bubOk(P.id)) return; }   /* r3.557：夥伴主動問過一次就不再顯示（之後到 選單›夥伴›心事 再聽） */ const def = PY.DEF[P.id], s = SC.depth(P.y), top = P.y - G.HERO_H * def.ratio * s * 1.12 + Math.sin(G.t / 18) * 2;
    if (BUB.complete && BUB.naturalWidth) { const w = 30 * s, h = w * BUB.naturalHeight / BUB.naturalWidth; ctx.drawImage(BUB, P.x - w / 2, top - h, w, h); return; }   /* r3.231.0：和紙泡泡圖 */
    ctx.save(); ctx.translate(P.x, top); const fs = 8.5 * s; ctx.fillStyle = 'rgba(250,240,220,.95)'; ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-fs * 1.1, -fs * 1.5); ctx.quadraticCurveTo(0, -fs * 1.9, fs * 1.1, -fs * 1.5); ctx.quadraticCurveTo(fs * 1.5, -fs * 0.9, fs * 1.0, -fs * 0.4); ctx.lineTo(fs * 0.25, -fs * 0.35); ctx.lineTo(0, 0); ctx.lineTo(-fs * 0.2, -fs * 0.35); ctx.lineTo(-fs * 1.0, -fs * 0.4); ctx.quadraticCurveTo(-fs * 1.5, -fs * 0.9, -fs * 1.1, -fs * 1.5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b0452c'; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(i * fs * 0.5, -fs * 0.95 + Math.sin(G.t / 9 + i) * fs * 0.08, fs * 0.14, 0, 6.283); ctx.fill(); } ctx.restore(); };
  /* 夥伴頁「心事」分頁 */
  const SN = ['還沒到時候', '想跟你說', '進行中', '已解開'], SCOL = ['#9a9488', '#ffd65a', '#6fb0f0', '#86cf8f'];
  HT.mark = pid => HT.state(pid) === 1;
  HT.page = function (pid, x, y, w, h) { const C = G.C, M = G.MENU, U = M.ui, fs = G.FS(), hh = HT.by[pid], def = PY.DEF[pid];
    if (!hh) { G.txt('這位夥伴目前沒有心事。', x + w / 2, y + 40, 13, C.sub, 'center', G.FONT_S, 700); return; }
    const st = HT.state(pid), q = hh.q, fim = G.IMG[def.face], PW = 64; if (fim) { ctx.save(); G.rr(x + w - PW - 14, y + 2, PW, PW, 8); ctx.clip(); ctx.drawImage(fim, x + w - PW - 14, y + 2, PW, PW); ctx.restore(); ctx.strokeStyle = 'rgba(227,194,122,.5)'; ctx.lineWidth = 1; G.rr(x + w - PW - 13.5, y + 2.5, PW - 1, PW - 1, 8); ctx.stroke(); }
    G.txt(st >= 2 ? q.title : hh.name, x + 14, y + 12, 16, '#fff3d6', 'left', G.FONT_S, 900);
    if (G.UIV2 && G.UIV2.on) G.UIV2.plaque(SN[st], x + 14, y + 26, 10);   /* r3.275.0：狀態改漆木牌 */
    else { ctx.font = `800 ${10 * fs}px ${G.FONT}`; const t = SN[st], tw = ctx.measureText(t).width + 14, bh = 17 * fs; ctx.fillStyle = SCOL[st]; G.rr(x + 14, y + 26, tw, bh, 4); ctx.fill(); G.txt(t, x + 14 + tw / 2, y + 26 + bh / 2 + 1, 10, '#1c1410', 'center', G.FONT, 800); }
    const bx = x + 14, bw = w - 28, by = y + PW + 14, bh = Math.min(h - PW - 60, 150 * fs); ctx.fillStyle = 'rgba(0,0,0,.32)'; G.rr(bx, by, bw, bh, 8); ctx.fill(); ctx.strokeStyle = 'rgba(227,194,122,.25)'; G.rr(bx + .5, by + .5, bw - 1, bh - 1, 8); ctx.stroke();
    const lines = []; const put = (t, col, sz, wt) => { ctx.font = `${wt || 500} ${(sz || 12) * fs}px ${G.FONT}`; for (const l of G.wrap(t, bw - 28)) lines.push([l, col || C.ink, sz || 12, wt || 500]); };
    if (st === 0) { put(hh.who + '好像有話放在心裡，只是還沒到開口的時候。', C.ink); }
    else if (st === 1) { put('「' + hh.open[0] + '」', '#fff3d6', 13, 700); put(safe() ? '現在就可以聽他說。' : '回到神社或城鎮，就可以聽他說。', C.sub, 11); }
    else if (st === 2) { const s = Q.state(hh.qid), step = q.steps[s.s] || {}; put(q.desc || '', C.ink); put('▶ ' + (step.text || step.label || '繼續前進') + (step.map && G.D.scenes[step.map] ? '　｜' + G.D.scenes[step.map].name : ''), '#ffd65a', 12, 700); }
    else { put(q.desc || '', C.sub, 11); put('這件事，你陪他走完了。', C.ink); put('效果：' + hh.eff, '#86cf8f', 12, 700); }
    let ly = by + 14 + 6 * fs; for (const [l, col, sz, wt] of lines) { if (ly > by + bh - 8) break; G.txt(l, bx + 14, ly, sz, col, 'left', G.FONT, wt); ly += (sz + 7) * fs; }
    const byb = by + bh + 8, bwid = Math.max(110, 96 * fs);
    if (st === 1 && safe()) U.button(x + w - 14 - bwid, byb, bwid, 32, '聽' + hh.who + '說', () => { M.close(); HT.talk(pid); }, 'main');
    if (st === 2) { const d = G.RPG.d(), tr = d.track === hh.qid; U.button(x + w - 14 - bwid, byb, bwid, 32, tr ? '追蹤中 ✓' : '追蹤這件事', () => { d.track = tr ? null : hh.qid; G.SAVE.markDirty(); }, tr ? 'main' : ''); } };
  /* 任務頁「可接」：心事排最前，其餘是地圖上有人在等的委託 */
  HT.openRows = function () { const R = [];
    for (const h of L) if (HT.state(h.pid) === 1) R.push({ k: '心事', t: h.name, d: h.who + '有話想跟你說　｜　回神社或城鎮時會開口', heart: h.pid, nm: h.who, pid: h.pid });
    for (const q of Q.L) { const g = q.giver; if (!g || Q.state(q.id) || !Q.avail || !Q.avail(q) || (g.need && !g.need())) continue;
      R.push({ k: q.boss ? '委託' : '支線', t: q.title, d: (g.name || '？') + '　｜　' + ((G.D.scenes[g.map] || {}).name || '') + (q.ch ? '・第 ' + q.ch + ' 章' : ''), ch: q.ch || 0, q, nm: g.name, pid: g.pid }); }
    return R; };
  /* r3.789.0：「可接」改卡片：委託人頭像＋分類牌＋任務名、委託人｜地圖・章，右側「前往」直接傳到委託人旁邊 */
  const goWhy = q => { const SC = G.SC; if (G.HW && (G.HW.fight || G.HW.sc)) return '戰鬥中，無法前往';
    if ((G.EV && G.EV.bossLock && G.EV.bossLock()) || G.E.some(e => e.boss && e.st !== 'dead' && e.hp > 0)) return '頭目戰中，無法前往';
    if ((G.STORY && G.STORY.cut) || (G.HUB && G.HUB.card) || SC.trans) return '劇情進行中';
    if (!q.giver || !G.D.scenes[q.giver.map]) return '地圖未開放'; return null; };
  HT.goGiver = function (q) { const w = goWhy(q); if (w) { G.UI.toast(w); return; } const g = q.giver; G.MENU.close(); HT.goQ = { id: q.id, map: g.map, t: G.t };
    if (G.SC.id !== g.map) G.HUB.travel(0, '前往 ' + ((G.D.scenes[g.map] || {}).name || '') + '，' + (g.name || '委託人') + '在等你', null, g.map); };
  setInterval(() => { const gq = HT.goQ; if (!gq) return; const SC = G.SC, H = G.H; if (G.t - gq.t > 1500) { HT.goQ = null; return; } if (SC.id !== gq.map || SC.trans || (G.HUB && G.HUB.card)) return;
    const m = (G.QST.marks || []).find(m => m.id === gq.id + ':giver' && m.x > -999); if (!m) return; const L = SC.def.w || 2000, dx = m.x > L / 2 ? -70 : 70;
    H.x = m.x + dx; H.y = m.y + 6; H.face = dx > 0 ? -1 : 1; if (SC.snapCam) SC.snapCam(); HT.goQ = null; }, 200);
  const qRank = r => r.heart ? -1 : (r.q && r.q.giver.map === G.SC.id ? 0 : 1);
  HT.openPage = function (x, top, w, hgt) { const C = G.C, U = G.MENU.ui, fs = G.FS(), CH = Math.round(62 * fs), GAP = 8, AV = CH - 14;
    const R = HT.openRows().map((r, i) => Object.assign(r, { i })).sort((a, b) => qRank(a) - qRank(b) || (a.ch || 0) - (b.ch || 0) || a.i - b.i);
    const off = U.scrollArea('qopen', x, top, w, hgt, R.length * (CH + GAP) + 16); U.clip(x, top, w, hgt); let yy = top + 10 + off;
    if (!R.length) G.txt('目前沒有等著你的委託。', x + w / 2, top + 40, 13, C.sub, 'center', G.FONT_S, 700);
    for (const r of R) { if (yy > top + hgt || yy + CH < top) { yy += CH + GAP; continue; } const hot = !!r.heart, cx = x + 10, cw = w - 20;
      ctx.fillStyle = hot ? 'rgba(170,110,40,.20)' : r.q && qRank(r) === 0 ? 'rgba(120,150,80,.13)' : 'rgba(110,80,50,.08)'; G.rr(cx, yy, cw, CH, 8); ctx.fill();
      ctx.strokeStyle = hot ? 'rgba(170,110,40,.55)' : 'rgba(110,80,50,.25)'; ctx.lineWidth = 1; G.rr(cx + .5, yy + .5, cw - 1, CH - 1, 8); ctx.stroke();
      const ax = cx + 7, ay = yy + 7; ctx.fillStyle = 'rgba(60,40,24,.16)'; G.rr(ax, ay, AV, AV, 6); ctx.fill();
      const BK = G.DLG.bustKey, bk = BK ? (r.nm && BK(r.nm)) || (r.pid && BK('#' + r.pid)) : null, im = bk && G.IMG[bk];
      if (im) { const sw = im.width * 0.62, sx = (im.width - sw) / 2, sy = im.height * 0.04; ctx.save(); G.rr(ax, ay, AV, AV, 6); ctx.clip(); ctx.drawImage(im, sx, sy, sw, sw, ax, ay, AV, AV); ctx.restore(); }
      else G.txt((r.nm || r.t || '？').replace(/^[（(]/, '').slice(0, 1), ax + AV / 2, ay + AV / 2 + 1, 18, C.sub, 'center', G.FONT_S, 900);
      const tx = ax + AV + 12, bw = Math.round(84 * Math.min(fs, 1.15)), tw = cw - (tx - cx) - bw - 20;
      ctx.font = `800 ${11 * fs}px ${G.FONT}`; const kw = ctx.measureText(r.k).width + 14, kh = 18 * fs, ky = yy + CH * 0.33 - kh / 2;
      ctx.fillStyle = hot ? '#b0742c' : r.k === '委託' ? '#8a3a2a' : '#5a6a3a'; G.rr(tx, ky, kw, kh, 4); ctx.fill(); G.txt(r.k, tx + kw / 2, ky + kh / 2 + 1, 11, '#fbf0d8', 'center', G.FONT, 800);
      ctx.font = `900 ${14 * fs}px ${G.FONT_S}`; let t = r.t; while (t.length > 2 && ctx.measureText(t).width > tw - kw - 10) t = t.slice(0, -1); if (t !== r.t) t = t.slice(0, -1) + '…';
      G.txt(t, tx + kw + 10, yy + CH * 0.33, 14, C.ink, 'left', G.FONT_S, 900);
      G.txt(r.d, tx, yy + CH * 0.72, 11, C.sub, 'left', G.FONT, 600);
      const bx = cx + cw - bw - 10, by = yy + (CH - 30) / 2;
      if (hot) U.button(bx, by, bw, 30, '去夥伴頁', () => { const ids = Object.keys(PY.DEF); G.MENU.sel.pt = ids.indexOf(r.heart); G.MENU.sel.ptab = 4; const i = G.MENU.TABS.indexOf('夥伴'); if (i >= 0) G.MENU.show(i); }, '');
      else if (r.q) { const why = goWhy(r.q); U.button(bx, by, bw, 30, why ? '無法前往' : G.SC.id === r.q.giver.map ? '找委託人' : '前往', () => why ? G.UI.toast(why) : HT.goGiver(r.q), why ? 'off' : 'main'); }
      yy += CH + GAP; }
    ctx.restore(); };
  HT.openCount = () => HT.openRows().length; HT.goWhy = goWhy; HT.qRank = qRank;
})();

/* ===== r3.560 合併：原 164_heart2.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const Q = G.QST, PY = G.PARTY, SC = G.SC, H = G.H, HT = G.HEART; if (!Q || !PY || !HT) return;
  const F = () => G.SAVE.data.flags, say = Q.say, nar = t => say('', t), act = fn => ({ do: fn }), ctx = G.ctx;
  const qc = () => (G.SAVE.data.qc = G.SAVE.data.qc || {}), setC = (k, v) => act(() => { qc()[k] = v; G.SAVE.markDirty(); });
  const inP = id => !!(PY.list && PY.list.some(p => p && p.id === id)), later = (n, f) => G.STORY.later(n, f), D = id => Q.isDone(id);
  const pick = (label, k, v, lines) => ({ label, then: [setC(k, v)].concat(lines) });

  /* ============================ 颯 ============================ */
  const CLIFF = 'Q_mountain_redcliff'; let RF = null;
  const elder = () => [say('tengu_elder', '來了啊。還帶著人類。……跟你師父一個樣。'), say('hayate', '少廢話。你說師父是叛徒，憑什麼。'),
    say('tengu_elder', '三百年前，嵐丸把族裡的「風切羽」偷出去，交給了一個人類女子。'), say('tengu_elder', '那是天狗一族渡過雷雲的命。少了它，那年冬天，高原摔死了七個孩子。'), say('hayate', '…………'),
    say('tengu_elder', '那個女子，叫雪。三百年前走進寶珠的巫女。')]
    .concat(inP('shiro') ? [say('shiro', '……雪。'), say('hayate', '你認識？'), say('shiro', '我在門前，等了她三百年。')] : [])
    .concat([{ choice: [pick('你師父一定有理由。', 'hayate_a', 'trust', [say('hayate', '……你倒是比我還相信他。')]),
      pick('七個孩子，是真的嗎？', 'hayate_a', 'ask', [say('hayate', '……是真的。墳就在崖邊。我小時候，每年都被師父帶去掃。')]),
      pick('（不說話，把手放在他肩上。）', 'hayate_a', 'hand', [say('hayate', '……別碰。'), say('hayate', '……算了，放著吧。')])] },
    say('tengu_elder', '他最後待的地方，是赤壁雲棧的斷羽崖。東西應該還在。你自己去看。')]);
  function ranFight(q, done) { G.DLG.start([nar('（崖上起風。一個戴著舊面具的天狗身影，落在崖頂。）'), say('arashimaru', '——這風亂成這樣……是你吧，颯。'), say('hayate', '師父……！'),
      say('arashimaru', '不用叫。我只是留在羽毛裡的一口氣。打完就散。'), say('arashimaru', '來。讓我看看，我走了以後，你有沒有偷懶。')], () => {
    G.ASSET.enemies(['kintengu']).then(() => { if (SC.id !== CLIFF || RF) return; if (G.AFX) G.AFX.pre(['fx_common']);
      if (!inP('hayate') && PY.joined('hayate')) { const s = PY.slots(); PY.setSlot(s[0] ? 1 : 0, 'hayate'); G.UI.toast('颯自己站了出來'); }
      const p = (SC.snap && SC.snap(H.x + 260, H.y, 'open', 300)) || [H.x + 220, H.y], e = G.spawnOni(p[0], p[1], 20, (SC.def.lv || 1) + 2, 'kintengu');
      e.elite = 1; e.boss = true; e.name = '嵐丸的殘影'; e.hp = e.hpMax = Math.round(e.hpMax * 14); e.atk = Math.round(e.atk * 1.25); e.ratio *= 1.3; e.qh = 1; if (G.BAL && G.BAL.applyBoss) G.BAL.applyBoss(e, 'mini', { keepAtk: 1 });   /* r3.665.0 頭目契約 */
      RF = { e, done, wind: 1, t: 0, said: {} }; G.UI.banner('嵐丸的殘影', '站到上風處，颯的箭會順著風貫穿'); }); }); }
  const upwind = () => RF && (H.x - RF.e.x) * RF.wind < 0;
  function ranStep() { const f = RF, e = f.e; if (SC.id !== CLIFF) { RF = null; return; } f.t++;
    if (f.t % 540 === 0) { f.wind = -f.wind; G.UI.toast('風向變了——往' + (f.wind > 0 ? '東' : '西') + '吹'); }
    if (f.t % 26 === 0 && G.AFX) { const x0 = G.H.x - f.wind * 420, y0 = H.y - 60 - Math.random() * 160, t0 = G.t, w = f.wind;
      G.AFX.play('fx_common', 'skill_wind_vortex_a', { at: () => [x0 + w * (G.t - t0) * 9, y0, 0], size: 70, by: 'h', flip: w < 0, tpf: 4, fb: () => { } }); }
    const r = e.hp / e.hpMax, sh = (k, t) => { if (!f.said[k]) { f.said[k] = 1; G.UI.toast('嵐丸的殘影：「' + t + '」'); } };
    if (r <= 0.7) sh(7, '太直了！風是用繞的！'); if (r <= 0.5) sh(5, '……嗯。這一箭，像樣。');
    if (r <= 0.3 || e.st === 'dead' || G.E.indexOf(e) < 0) { const i = G.E.indexOf(e); if (i >= 0) G.E.splice(i, 1);
      if (G.AFX) G.AFX.play('fx_common', 'skill_wind_vortex_a', { x: e.x, y: e.y - 40, size: 150, by: 'h', tpf: 4, fb: () => { } });
      G.UI.banner('嵐丸收手了', '「夠了。」'); RF = null; later(50, () => ranEnd(f.done)); } }
  function ranEnd(done) { G.DLG.start([say('arashimaru', '七個孩子的事，是我的錯。這個，不用替我洗。'), say('arashimaru', '但我不後悔。那個女孩一個人走進黃泉的時候，回頭對我笑了一下。'),
      say('arashimaru', '颯。你身邊那個人，會不會也有那一天？'), say('hayate', '……會。'), say('arashimaru', '那你，借不借？'),
      { choice: [pick('不要借。我要他活著。', 'hayate_end', 'live', [say('hayate', '……哈。你這傢伙。'), say('hayate', '師父。我跟你不一樣。我不借命。我要兩個都活著回來。'), say('arashimaru', '……貪心。'), say('arashimaru', '……好。比我強。')]),
        pick('那是颯自己的事。我不替他答。', 'hayate_end', 'lend', [say('hayate', '……借。'), say('hayate', '但是師父，我會自己回來拿。不會讓誰替我刻三百年的名字。'), say('arashimaru', '……嘴硬。'), say('arashimaru', '……好。像我。')])] },
      say('arashimaru', '回去告訴那個老頭。叛徒兩個字，留著。我擔得起。'), say('arashimaru', '但是，替我多掃一次墳。'),
      nar('（殘影散成一片白羽。其中一根，落在颯的手裡。）'), say('hayate', '…………'), say('hayate', '蒼真。回去的路上，別跟我講話。'), say('hayate', '……走慢一點就好。')], done); }
  { const q = Q.by.c9_s_hayate; if (q) { q.desc = '颯的師父，被族裡說成叛徒。颯想自己去問清楚。';
    q.steps = [{ t: 'talk', map: 'W_R04_04', at: 'center', dx: 100, u: 'n_t_tengu_elder', name: '天狗長者', pid: 'tengu_elder', text: '到雷原井場找天狗長者', lines: elder },
      { t: 'look', map: CLIFF, at: 'center', dx: -300, label: '折斷的木屐', text: '在斷羽崖找師父留下的東西（1／3）', lines: [nar('（崖邊的草叢裡，有一隻斷了齒的高木屐。）'), say('hayate', '師父的。左腳那隻，帶子是我綁壞的。'), say('hayate', '……他一直沒換。')] },
      { t: 'look', map: CLIFF, at: 'center', dx: -60, label: '崖壁上的刻痕', text: '在斷羽崖找師父留下的東西（2／3）', lines: [nar('（崖壁上有七道很深的刻痕。每一道底下，各刻著一個名字。）'), say('hayate', '是那七個孩子。'), say('hayate', '……他每年來刻一次。刻了幾百年。'), say('xue', '刻痕旁邊，有放過花的痕跡……')] },
      { t: 'look', map: CLIFF, at: 'center', dx: 200, label: '石縫裡的白羽', text: '在斷羽崖找師父留下的東西（3／3）', lines: [nar('（石縫裡夾著一根白色的羽毛。羽根上，纏著一條褪色的紅線。）'), say('xue', '這條線……跟我頭髮上的，是同一種結。'),
        say('hayate', '所以他不是把風切羽「給」了她。'), say('hayate', '她要下黃泉。沒有翅膀的人，過不了那道風。'), say('hayate', '……他是把自己的命，借給她了。')] },
      { t: 'fn', map: CLIFF, text: '在斷羽崖面對崖頂的身影', run: ranFight }]; } }

  /* ============================ 汐音 ============================ */
  const BAY = 'W_R10_02', REEF = 'W_R10_05'; let TD = null, CH = null;
  const migiwa = () => [say('migiwae', '妳就是澪的女兒。……眉毛像她。哭之前先皺眉，也像她。'), say('shion', '我、我沒有要哭。'),
    say('migiwae', '那年潮亂，海神發怒，共岸要沉。她自己走進海裡，說要跟海神談。'), say('shion', '……大家都說，她是被帶走的。'), say('migiwae', '是我們這樣說的。對一個六歲的孩子，說不出口「妳娘是自己選的」。'),
    { choice: [pick('妳想繼續聽嗎？', 'shion_a', 'ask', [say('shion', '……想。蒼真，你站我旁邊。近一點。')]), pick('今天先到這裡也可以。', 'shion_a', 'rest', [say('shion', '不行。今天不問，我就再也不敢問了。')])] },
    say('migiwae', '她走之前，留了三樣東西。一樣在共岸，一樣在破船礁灣的灣底，一樣……她帶進海裡了。')];
  function tideRun(q, done) { G.DLG.start([say('shion', '潮退了……娘的東西，在灣底。'), say('shion', '可是這裡的潮很快就會回來。蒼真，我們用跑的。')], () => { if (SC.id !== BAY) return;
    const d = SC.def, st = d.start || [150, 690], foes = (d.foes || []).slice(0, 3);
    G.ASSET.enemies(foes).then(() => { if (SC.id !== BAY) return; for (let i = 0; i < 5; i++) { const p = (SC.snap && SC.snap(480 + i * 190, st[1] + (i % 2 ? 40 : -30), 'open', 200)) || [480 + i * 190, st[1]]; G.spawnOni(p[0], p[1], 20 + i * 10, null, foes[i % Math.max(1, foes.length)]); }
      TD = { done, t: 40 * 60, st, goal: (d.w || 1672) - 240, n: 0 }; G.UI.banner('退潮', '40 秒內走到灣底，漲潮會被推回來'); }); }); }
  function tideStep() { const f = TD; if (SC.id !== BAY) { TD = null; return; } if (G.DLG.active()) return;
    if (H.x >= f.goal) { TD = null; G.DLG.start(tideEnd(), f.done); return; }
    if (--f.t <= 0) { f.t = 40 * 60; f.n++; H.x = f.st[0]; H.y = f.st[1]; for (const P of PY.list || []) { P.x = H.x - 30; P.y = H.y + 6; } SC.shake = 8;
      G.UI.banner('漲潮了', '海水把你們推回了灣口'); if (f.n === 1) G.UI.toast('汐音：「再一次……！這次我跑前面！」'); } }
  const tideEnd = () => [nar('（灣底的石縫裡，有一個小木盒。裡面是一件沒做完的小巫女服——袖子，只縫了一邊。）'), say('shion', '……這是六歲的尺寸。'), say('shion', '她做到一半，就去了。'),
    { choice: [pick('她是想回來把它做完的。', 'shion_b', 'back', [say('shion', '……嗯。針還插在上面。'), say('shion', '沒有人會把針留在不打算回來的地方。')]),
      pick('另一邊袖子，妳自己縫吧。', 'shion_b', 'sew', [say('shion', '……我手很笨的。會縫歪。'), say('shion', '…………'), say('shion', '……歪了，她也會說好看吧。')])] },
    say('shion', '第三樣，在海裡。……蒼真，陪我去珊庭。')];
  const SONG = [['汐音', '河啊河，你從山上來——'], ['海裡的聲音', '海啊海，你把河收下——'], ['汐音', '……河不見了……'], ['海裡的聲音', '——水還在啊。']];
  function chorRun(q, done) { G.DLG.start([say('shion', '第三樣，她帶進海裡了。我想……是她的聲音。'), say('shion', '蒼真。我唱上半段。如果海裡有人接……你不要出聲。'), nar('（海面的光最亮的時候，點一下畫面，陪她把這一句唱完。）')],
    () => { if (SC.id !== REEF) return; if (G.AFX) G.AFX.pre(['p_shion_fx']); G.E.length = 0; CH = { done, i: 0, t: 0, hits: 0, got: 0, fl: 0 }; }); }
  const LEN = 170, PEAK = 120;
  function chorStep() { const f = CH; if (SC.id !== REEF) { CH = null; return; } if (G.E.length) G.E.length = 0; f.t++;   /* 合唱時不出怪 */ if (f.fl > 0) f.fl--;
    if (f.t >= LEN) { f.t = 0; f.got = 0; if (++f.i >= SONG.length) { CH = null; later(20, () => G.DLG.start(chorEnd(f.hits >= 4), f.done)); } } }
  function chorTap() { const f = CH; if (!f || f.got) return; f.got = 1; if (Math.abs(f.t - PEAK) <= 26) { f.hits++; f.fl = 30; } }
  function chorDraw() { const f = CH, W = G.LW, Hh = G.LH, fs = G.FS(), cx = W / 2, cy = Hh * 0.42, k = Math.min(1, f.t / PEAK), s = SONG[f.i]; if (!s) return;
    ctx.save(); const g = ctx.createLinearGradient(0, Hh * 0.55, 0, Hh); g.addColorStop(0, 'rgba(6,14,30,0)'); g.addColorStop(1, 'rgba(6,14,30,.78)'); ctx.fillStyle = g; ctx.fillRect(0, Hh * 0.55, W, Hh * 0.45);
    if (G.AFX && G.AFX.ok('p_shion_fx', 'heal_main')) { G.AFX.fr('p_shion_fx', 'heal_main', Math.floor(G.t / 5), cx, cy, { size: (150 + 260 * k) * (f.fl ? 1.25 : 1), by: 'h', anc: 'c', a: 0.35 + 0.6 * k, add: true }); }
    else { ctx.globalAlpha = 0.3 + 0.6 * k; ctx.fillStyle = '#bfe8ff'; ctx.beginPath(); ctx.arc(cx, cy, 20 + 50 * k, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1; }
    for (let i = 0; i < 4; i++) { const on = i < f.i || (i === f.i && f.got && f.fl), x = cx + (i - 1.5) * 26; ctx.fillStyle = i < f.i ? '#bfe8ff' : 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(x, Hh * 0.72, on ? 6 : 4, 0, 6.283); ctx.fill(); }
    G.txt(s[0], cx, Hh * 0.79, 12, '#9fd0f0', 'center', G.FONT_S, 800); G.txt(s[1], cx, Hh * 0.86, 20, '#fff3d6', 'center', G.FONT_S, 900);
    G.txt(f.got ? (f.fl || Math.abs(f.t - PEAK) <= 40 ? '……' : '') : (Math.abs(f.t - PEAK) <= 26 ? '就是現在' : '等光最亮的時候，點一下畫面'), cx, Hh * 0.94, 11, 'rgba(255,255,255,.7)', 'center', G.FONT, 600); ctx.restore(); }
  const chorEnd = all => (all ? [say('海裡的聲音', '……汐音。長高了。')] : [nar('（歌聲停了。海面上，有一圈光慢慢靠過來。）')]).concat([say('mio', '對不起。娘選了海。'), say('shion', '我一直以為，是我不夠乖，妳才不要我。'), say('mio', '不是。是因為有妳，娘才捨不得讓共岸沉下去。'),
    { choice: [pick('汐音，把妳想說的說出來。', 'shion_end', 'angry', [say('shion', '娘。我很生氣。氣了十年。'), say('shion', '可是我現在也有想守的人了。所以……我懂了。'), say('shion', '但我還是氣。'), say('mio', '嗯。可以氣。'), say('mio', '氣到妳自己也當了娘，再來原諒我。')]),
      pick('（什麼都不說，站在她身後。）', 'shion_end', 'shore', [say('shion', '娘。我也要自己選。'), say('shion', '我選留在岸上。跟大家一起。妳在海裡，看著就好。'), say('mio', '好。娘在海裡，哪裡都看得到。')])] },
    nar('（海面的光，慢慢散開了。）'), say('shion', '……蒼真。'), say('shion', '我可以哭了嗎。'), say('soma', '可以。'), say('shion', '那你轉過去。')]);
  { const q = Q.by.c10_s_shion; if (q) { q.desc = '汐音想知道，母親走進海裡那天的事。';
    q.steps = [{ t: 'talk', map: 'W_R10_01', at: 'west_arrival', dx: 160, u: 'n_migiwae', name: '汀江', pid: 'migiwae', text: '到泊岸漁港找汀江', lines: migiwa },
      { t: 'talk', map: 'T_ashihomura', at: 'center', dx: 120, u: 'n_p_otoku', name: '阿德婆婆', pid: 'otoku', text: '回葦穗村問阿德婆婆', lines: [say('otoku', '這首歌，妳會唱上半段吧？「河啊河，你從山上來」。'), say('shion', '會。娘只教到這裡。'),
        say('otoku', '下半段，她教給我了。她說：「等汐音自己來問，再教她。」'), say('otoku', '「海啊海，你把河收下。河不見了，水還在啊。」'), say('shion', '…………'), say('shion', '她早就知道，我會來問。'),
        say('xue', '汐音，妳的手在抖。'), say('shion', '嗯。……小雪，借我握一下。')] },
      { t: 'fn', map: BAY, text: '趁退潮走到破船礁灣的灣底', run: tideRun },
      { t: 'fn', map: REEF, text: '在三潮珊庭，陪汐音唱那首河歌', run: chorRun }]; } }

  /* ============================ 回響 ============================ */
  const C = k => qc()[k], shrine = () => SC.id === 'hub_shrine', safe = () => HT.safe();
  const EC = [
    { id: 'h1', q: 'c9_s_hayate', ok: shrine, L: () => [nar('（颯坐在鳥居上，手裡轉著那根白羽。）'), C('hayate_end') === 'lend' ? say('hayate', '欠著的東西，才會記得回家。……師父大概是這個意思。') : say('hayate', '兩個都活著。我說的。你也給我記住。'), say('hayate', '……看什麼。我沒有在哭。是風。')] },
    { id: 'h2', q: 'c9_s_hayate', ok: () => safe() && D('c6_s_shiro') && inP('shiro') && inP('hayate'), L: () => [say('shiro', '你師父，替她擋過風。'), say('hayate', '你，替她守過門。'), say('shiro', '……都沒等到。'), say('hayate', '所以這次，換我們不等了。直接跟去。'), say('shiro', '……嗯。')] },
    { id: 'h3', q: 'c9_s_hayate', ok: () => safe() && !!F().ch10, L: () => [say('hayate', '喂。我去掃過墳了。七個，都掃了。'), say('hayate', '那個老頭也在。拿著掃把，裝作只是路過。'), say('hayate', '……天狗啊，嘴都很硬。')] },
    { id: 'h4', q: 'c9_s_hayate', ok: () => SC.id === 'W_R11_01', L: () => [say('hayate', '這道風……'), say('hayate', '師父。你當年，就是在這裡轉身的吧。'), C('hayate_end') === 'lend' ? say('hayate', '我比你多走一步。看著。') : say('hayate', '我不轉身。也不借命。我帶人回去。')] },
    { id: 'h5', q: 'c9_s_hayate', ok: () => safe() && !!F().ch12, L: () => [say('hayate', '蒼真。出陣前，把這個帶著。'), nar('（颯把那根白羽，塞進你的衣襟裡。）'), say('hayate', '不是送你。是借你。'), say('hayate', '……打完，自己拿來還。')] },
    { id: 'h6', q: 'c9_s_hayate', ok: () => safe() && !!F().he_h5 && !!(F().gameClear || F().ending) && inP('hayate'), L: () => [nar('（衣襟裡那根白羽，還在。）'), { choice: [{ label: '把白羽還給颯', then: [nar('（蒼真把白羽遞過去。颯看了很久，才伸手接。）'), say('hayate', '……還真的拿來還了。'), say('hayate', '師父沒等到的，你等到了。……這樣就好。')] }] }] },   /* r3.712.0：借出的白羽，戰後親手還 */
    { id: 's1', q: 'c10_s_shion', ok: shrine, L: () => [nar('（汐音坐在拜殿的台階上縫東西，指頭貼了兩塊布。）'), say('shion', '不准看。……還沒好。'), say('shion', '……是給小雪的。跟我那件一樣，袖子會歪。'), say('xue', '歪的也喜歡。'), ...(C('c7_date') === 'cloth' ? [nar('（小雪伸手摸了一下布邊。）'), say('xue', '……這是布街的雨廊藍。那天，我摸過的。')] : [])] },   /* r3.713.0：第 7 章逛過布街 */
    { id: 's2', q: 'c10_s_shion', ok: () => SC.id === 'T_ashihomura', L: () => [nar('（河邊的孩子們先唱起了下半段。汐音沒有開口，等他們唱完，才跟著從頭唱。）'), say('shion', '下半段，是我教的喔。'), say('shion', '……娘教阿德婆婆，阿德婆婆教我，我教他們。'), say('shion', '這樣，河就不會不見了。')] },
    { id: 's3', q: 'c10_s_shion', ok: () => safe() && D('c6_s_shiro') && inP('shiro') && inP('shion'), L: () => [say('shiro', '等的人，沒有回來。'), say('shion', '我的也是。'), say('shion', '可是白丸，我們等到了別的。'), say('shiro', '……嗯。')] },
    { id: 's4', q: 'c10_s_shion', ok: () => SC.id === 'W_R11_01', L: () => [nar('（汐音走到小雪前面，站定。）'), say('shion', '這次，我不躲後面。'), C('shion_end') === 'angry' ? say('shion', '娘，妳看著。我還在氣，可是我會做得比妳好。') : say('shion', '娘，妳在海裡看著。岸上的事，交給我。')] },
    { id: 's5', q: 'c10_s_shion', ok: () => safe() && !!F().ch12, L: () => [say('shion', '蒼真。巫女服，我縫好了。'), say('shion', '袖子……真的歪了。'), say('shion', '可是穿起來，很暖。'), say('shion', '打完以後，我想穿著它，去海邊給娘看。……你也來。')] }];
  let enT = 0, fired = 0, doneAt = 0; const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { enT = G.t; fired = 0; return en0(id); };
  function echo() { if (fired || G.t - enT < 160 || G.t - doneAt < 600 || G.DLG.active() || SC.trans || (G.MENU && G.MENU.open) || G.E.some(e => e.st !== 'dead')) return;
    /* r3.753.0：掃墳回響原本與還白羽共用 id h6，舊檔若在破關前就有 he_h6，那一定是掃墳 → 轉成 h6b */
    if (F().he_h6 && !F().he_h6b && !F().he_h6m) { F().he_h6m = 1; if (!(F().gameClear || F().ending)) { F().he_h6b = 1; delete F().he_h6; } }
    for (const e of EC) { if (F()['he_' + e.id] || !D(e.q)) continue; const hp = Q.by[e.q] && Q.by[e.q].heart; if (hp && G.PARTY && !G.PARTY.joined(hp)) continue; if (!e.ok()) continue;   /* r3.495.0：夥伴還沒加入（或已退出）不播回響 */ F()['he_' + e.id] = true; fired = 1; G.DLG.start(e.L(), () => G.SAVE.markDirty()); return; } }
  for (const id of ['c9_s_hayate', 'c10_s_shion']) { const q = Q.by[id], d0 = q && q.done; if (q) q.done = function () { doneAt = G.t; fired = 1; d0 && d0.apply(this, arguments); }; }

  /* ============================ 接線 ============================ */
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); if (G.mode !== 'play') return; try { if (RF) ranStep(); if (TD) tideStep(); if (CH) chorStep(); else if (G.t % 30 === 0) echo(); } catch (e) { console.warn('heart2', e); RF = TD = CH = null; } };
  const dm0 = G.damageOni; G.damageOni = function (e, mult, big, fc, opt) { if (RF && e === RF.e && opt && opt.party && opt.party.id === 'hayate' && upwind()) mult *= 1.8; return dm0.call(this, e, mult, big, fc, opt); };
  const ud0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ud0(); if (G.mode !== 'play' || G.DLG.active()) return;
    if (CH) chorDraw();
    if (RF) { const up = upwind(); G.txt('風向 ' + (RF.wind > 0 ? '→→→' : '←←←') + (up ? '　順風！颯的箭貫穿中' : '　站到上風處'), G.LW / 2, 64 * G.FS(), 13, up ? '#9ff0c0' : '#fff3d6', 'center', G.FONT_S, 900); }
    if (TD) { const s = Math.ceil(TD.t / 60); G.txt('走到灣底　剩 ' + s + ' 秒', G.LW / 2, 96 * G.FS(), 15, s <= 10 ? '#ff9a7a' : '#bfe8ff', 'center', G.FONT_S, 900); } };
  const chOn = () => CH && G.mode === 'play' && !G.DLG.active() && !(G.MENU && G.MENU.open);
  window.addEventListener('pointerdown', e => { if (chOn()) { chorTap(); e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  window.addEventListener('keydown', e => { if (chOn() && !e.repeat) { chorTap(); e.stopImmediatePropagation(); } }, true);
  HT.T = { rf: () => RF, td: () => TD, ch: () => CH, echo: EC };
})();
} catch (e) { console.error('163_heart 原164段', e); }

/* ===== r3.560 合併：原 165_heart3.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const Q = G.QST, PY = G.PARTY, SC = G.SC, H = G.H, HT = G.HEART; if (!Q || !PY || !HT) return;
  const F = () => G.SAVE.data.flags, say = Q.say, nar = t => say('', t), act = fn => ({ do: fn });
  const qc = () => (G.SAVE.data.qc = G.SAVE.data.qc || {}), setC = (k, v) => act(() => { qc()[k] = v; G.SAVE.markDirty(); }), C = k => qc()[k];
  const inP = id => !!(PY.list && PY.list.some(p => p && p.id === id)), later = (n, f) => G.STORY.later(n, f), D = id => Q.isDone(id);
  const pick = (label, k, v, lines) => ({ label, then: [setC(k, v)].concat(lines) });

  /* ============================ 白丸 ============================ */
  const GATE = 'W_R06_05';
  { const q = Q.by.c6_s_shiro; if (q) { q.desc = '白丸想再去看一次八岐試煉場的那扇門。';
    q.steps = [{ t: 'talk', map: GATE, at: 'center', dx: 160, u: 'n_chogaku', name: '澄岳', pid: 'chogaku', text: '到八岐試煉場找澄岳', lines: [say('chogaku', '又是你們。……白丸，你上次在那扇門前，站了一整夜。'), say('shiro', '……門，會開嗎。'),
        say('chogaku', '試煉場的門，只對「還有話沒說完的人」開。開了，出來的不一定是你想見的。'),
        { choice: [pick('白丸，你想見誰？', 'shiro_a', 'ask', [say('shiro', '……一個叫我等的人。')]), pick('不想說也沒關係。', 'shiro_a', 'rest', [say('shiro', '……要說。不說，門不會開。')])] },
        say('shiro', '三百年前，我還是一隻小狗。被丟在神社的石階下，是一個穿白衣的巫女撿到我的。'), say('shiro', '她叫雪。……跟小雪一樣的名字，一樣的臉。'),
        say('shiro', '走進寶珠的那天晚上，她摸著我的頭說：「白丸，幫我守著門。等我回來。」'), say('shiro', '我就一直守著。守到變成了妖，守到忘記自己原本是什麼樣子。'), say('shiro', '……她沒有回來。')] },
      /* r3.796.0：「沒說完的話」化成的影子衝向試煉場的門；門有安危條、剩餘秒數，門縫的白光隨時間變亮（356 ritual 守護模式，無施法者） */
      { t: 'fn', map: GATE, at: 'center', text: '守住門前 30 秒，一隻都不能過去', run: (q, done) => { if (!G.QSTAGE) return done(); const me = q.steps.find(x => x.text === '守住門前 30 秒，一隻都不能過去'), c = (SC.def.nodes || {}).center || [836, 692];
        G.QSTAGE.ritual({ map: GATE, p: (SC.snap && SC.snap(c[0], c[1] - 60, 'walk', 200)) || [c[0], c[1] - 60], caster: false, guard: 1, dur: 30, hitDmg: 6, foes: (SC.def.foes || []).slice(0, 2), maxN: 5, every: 360, elite: false, marks: [], shards: false, inflow: true, fin: 'calm', cam: 1.8,
          sigil: 'fx_sigil_shrine', sigK: 0.9, tint: '235,240,255', sfx: ['fx_foeorb', 'dark', '60,60,80', 1.0], intro: me && me.lines, title: '守住門前', sub: '一隻都不能過去', barLabel: '門', failTitle: '影子衝進門裡了', doneTitle: '門開了', voice: 'shiro',
          lines: { hit: { who: 'shiro', text: '……過去了一隻！' }, near: '影子撲向門了！' } }, done); }, lines: [nar('（門縫透出白光。「沒說完的話」化成了影子，從四周湧過來。）'), say('shiro', '蒼真。門開之前，一隻都不能過去。'),
        act(() => { later(90, () => { if (SC.id === GATE) G.UI.toast('白丸：「三百年，我一步都沒退過。」'); }); later(60 * 21, () => { if (SC.id === GATE && ((Q.hold && Q.hold.q === q) || (G.QSTAGE && G.QSTAGE.R))) G.UI.toast('白丸：「……門，在動。」'); }); })] },
      { t: 'cut', map: GATE, lines: [nar('（門開了一道縫。一個白衣的巫女，站在光裡。）'), say('yuki|雪的殘影', '……白丸？'), say('yuki|雪的殘影', '長這麼大了。我撿到你的時候，你還沒有我的手掌大。'), say('shiro', '…………'),
        say('shiro', '妳說，等妳回來。'), say('yuki|雪的殘影', '嗯。我說了。'), say('yuki|雪的殘影', '對不起。那句話，是我怕你跟進來，才說的。'), say('shiro', '……我知道。'), say('shiro', '明知道妳不會回來，我還是等了三百年。'),
        say('xue', '（小雪躲在你背後，看著那張跟自己一樣的臉。）……她，是我嗎？'), say('yuki|雪的殘影', '不是喔。妳是妳。只是剛好，也有一隻很固執的狗。'),
        say('yuki|雪的殘影', '白丸。門要關了。你可以跟我走。這一次，我不會叫你等。'),
        { choice: [pick('白丸，去吧。我們等你。', 'shiro_end', 'stay', [nar('（白丸往前走了一步。停住。）'), say('shiro', '……不。'), say('shiro', '蒼真。「我們等你」這句話，你不准再說。'), say('shiro', '等的人有多苦，我比誰都清楚。我不讓你們等。'), say('yuki|雪的殘影', '……這樣啊。你已經有，不想讓他們等的人了。')]),
          pick('（抓住白丸的鬃毛，不放手。）', 'shiro_end', 'touch', [say('shiro', '……蒼真。手放開。我不走。'), say('shiro', '我只是想走近一點。讓她摸一下頭。'), nar('（雪的手穿過光，放在白丸頭上。白丸閉上了眼睛。）'), say('yuki|雪的殘影', '辛苦了。門，不用再守了。'), say('shiro', '……我還是要守。只是換一扇門。')])] },
        say('yuki|雪的殘影', '那個孩子，拜託你了。'), say('shiro', '不用妳拜託。'), nar('（門關上了。白丸在門前站了很久，然後仰起頭，長長地嚎了一聲。）'),
        say('shiro', '……雪要我守的，不是一扇門。是門後面的人。'), say('shiro', '這一次，我不會讓任何人一個人走進去。'), say('shiro', '包括你，蒼真。你要是敢一個人衝到最前面，我就咬你。'), say('soma', '好。那我們一起守。'), nar('（白丸哼了一聲，轉身走回隊伍。尾巴輕輕晃了一下。）')] }]; }
    const hh0 = G.hurtHero; G.hurtHero = function (atk, srcX) { if (typeof atk === 'number' && Q.hold && Q.hold.q && Q.hold.q.id === 'c6_s_shiro' && inP('shiro')) arguments[0] = atk * 0.5; return hh0.apply(this, arguments); }; }

  /* ============================ 葛葉 ============================ */
  const SUMI = 'W_R05_01';
  { const q = Q.by.c5_s_kuzuha; if (q) { q.desc = '葛葉想點一口熱的灶。她一直覺得，自己什麼都沒給過婆婆。';   /* r3.291.2：主題改成「陪伴的溫暖」：暖不了婆婆的手 → 想起那晚自己一直坐在她身邊 */
    q.steps = [{ t: 'look', map: SUMI, at: 'center', dx: -60, label: '共灶', text: '陪葛葉到炭里的共灶前', lines: [nar('（葛葉蹲在灶口前，掌心浮著一團青白色的狐火。火碰到柴，柴卻連煙都不冒。）'),
        say('kuzuha', '狐火是冷的火。照得亮夜路，嚇得跑壞人，可是煮不熟一碗飯，也暖不了一個人的手。'), nar('（說到「手」的時候，她把手縮進了袖子裡。）'),
        say('kuzuha', '養大我的是一個燒炭的婆婆。她走的那晚，我把整間屋子照得跟白天一樣。'), say('kuzuha', '她的手，還是冰的。'),
        say('kuzuha', '她把我養這麼大，我連讓她暖一點都辦不到。……後來誰問起她，我就躲。'),
        { choice: [pick('那一晚，妳一直陪著她？', 'kuzuha_a', 'ask', [say('kuzuha', '……嗯。'), say('kuzuha', '陪著有什麼用。火都暖不了。')]),
          pick('想點一口熱的灶，給婆婆看？', 'kuzuha_a', 'shrine', [say('kuzuha', '……嗯。'), say('kuzuha', '用我自己的手點。這次要是熱的。')])] },
        say('kuzuha', '冬乃在那邊。……陪我去問，熱的灶要怎麼點。')] },
      { t: 'talk', map: SUMI, at: 'center', dx: 200, u: 'n_fuyuno', name: '冬乃', pid: 'fuyuno', text: '問冬乃該怎麼點灶', lines: [say('fuyuno', '點不著？那當然。灶火是要「借」的。'), say('fuyuno', '炭里的規矩：新來的人，要跟三戶鄰居各借一根炭。借了火，就是一家人了。'),
        say('fuyuno', '……等等，妳是炭婆婆家的小狐狸？她以前常拎著碗來我這兒坐。粥沒喝幾口，話倒講了一大鍋。'), say('kuzuha', '……她在家也是。'), nar('（葛葉的嘴角動了一下，又抿了回去。）'),
        say('fuyuno', '借火的人，得自己開口。別人不能替她說。'), say('fuyuno', '蒼真，你只能在旁邊陪著。'), say('kuzuha', '……那你就站旁邊。不准走遠。')] },
      { t: 'talk', map: SUMI, at: 'center', dx: -340, u: 'n_t_oni_veteran', name: '鬼鍛冶權六', pid: 'gonroku', text: '第一家：陪葛葉向鬼鍛冶借火', lines: [say('gonroku', '狐？狐來借火？妳自己不是有火嗎。'), say('kuzuha', '…………'),
        { choice: [pick('（輕推她的背：說實話。）', 'kuzuha_1', 'true', [say('kuzuha', '我的火是冷的。'), say('kuzuha', '……我想要熱的。'), say('gonroku', '……哈。老實。拿去。')]),
          pick('（什麼都不做，看她怎麼說。）', 'kuzuha_1', 'bluff', [say('kuzuha', '我、我只是看你們的火太弱，來幫你們顧一下！'), say('gonroku', '……耳朵都垂下來了，還嘴硬。'), say('gonroku', '拿去拿去。')])] },
        nar('（葛葉捧著第一根炭，回頭看了你一眼。確定你還在，才往下一家走。）')] },
      { t: 'look', map: SUMI, at: 'center', dx: 420, label: '阿澄的家門口', text: '第二家：陪葛葉向阿澄借火', lines: [say('sumi', '……妳是炭婆婆養的那隻小狐狸吧。'), say('kuzuha', '……妳認得我？'),
        say('sumi', '認得。婆婆每次來買鹽，都多買一塊糖。她說，家裡有個愛吃甜的。'), say('kuzuha', '…………'), say('kuzuha', '她都說，是買給自己的。'),
        say('sumi', '婆婆走的那晚，是我去熄的灶。屋裡亮得跟白天一樣，整條街都看得見。'), say('kuzuha', '……是我。我一直點火，停不下來。'),
        say('sumi', '我進門的時候，妳已經靠著床邊睡著了。婆婆的手，擱在妳手心裡。'), say('sumi', '她的臉是笑著的。這根炭從她的灶裡分出來，我一直留著。'),
        nar('（葛葉接過第二根炭。她沒有說話，只是一直低頭看著自己的手心。）')] },
      { t: 'look', map: SUMI, at: 'center', dx: 640, label: '塌了一半的舊屋', text: '第三家：炭婆婆的舊灶', lines: [nar('（屋子塌了一半。灶還在，裡面只有冷掉的灰。床的位置，只剩一塊磨亮的地板。）'),
        nar('（葛葉在那塊地板前站了很久，然後慢慢蹲下，背靠著牆。）'),
        say('kuzuha', '那晚，婆婆一直拉著我。我以為她冷，火就越點越大。'), say('kuzuha', '後來，她把扇子合起來了。我還以為，是嫌我吵。'),
        say('kuzuha', '我只要一起身去添火，她的手指就收緊一點。'), say('kuzuha', '我坐回來，她才鬆開。'),
        nar('（葛葉掌心的狐火晃了一下，暗了。）'), say('kuzuha', '……她要的不是火。'), say('kuzuha', '是我坐在那裡。'),
        say('kuzuha', '我陪了她一整晚。這件事，我自己都忘了。'),
        { choice: [pick('那就還火。把前兩根炭，先放進這裡。', 'kuzuha_b', 'give', [say('kuzuha', '……還火？'), nar('（葛葉把炭放進冷灶。狐火在旁邊照著。灶裡，慢慢亮了。）'), say('kuzuha', '婆婆。我回來了。'), say('kuzuha', '……這次我坐著，不走。')]),
          pick('灰也是火留下來的。帶一把走。', 'kuzuha_b', 'ash', [nar('（葛葉捧起一把灰，小心地包進袖子裡。）'), say('kuzuha', '……婆婆的灶，我帶著走。'), say('kuzuha', '以後我坐在哪裡，就在哪裡點。')])] },
        say('kuzuha', '……走吧。共灶那邊，大家還在等。')] },
      { t: 'cut', map: SUMI, lines: [nar('（葛葉把炭放進共灶。她的狐火在旁邊輕輕照著，像是在替它擋風。）'), nar('（灶裡「噗」地一聲，燒起來了。）'), say('kuzuha', '……點、點著了？'),
        say('fuyuno', '點著了。站著幹嘛？坐下吃飯。'), nar('（葛葉愣了一下。冬乃已經把一張凳子推到她腳邊。）'), nar('（她坐了下來。旁邊的鬼族工人挪了挪，讓出半張桌子。）'),
        say('kuzuha', '……蒼真。'), say('kuzuha', '我一直以為，我什麼都沒給婆婆。'),
        say('kuzuha', '可是她要我坐下，我坐下了。那一晚，我們兩個一直在一塊。'), say('kuzuha', '……原來那樣，也算數。'),
        { choice: [pick('有人陪著，就是暖的。', 'kuzuha_end', 'guard', [say('kuzuha', '……嗯。'), say('kuzuha', '那以後你守夜，我坐你旁邊。不准嫌我吵。')]),
          pick('妳本來就很暖了。', 'kuzuha_end', 'warm', [say('kuzuha', '！'), say('kuzuha', '笨、笨蛋！這種話不要突然說啦！'), nar('（葛葉的尾巴，整個炸開了。）')])] },
        say('soma', '神社的灶，也一直有妳的位置。'), say('kuzuha', '……笨蛋。這種話，要早點說啦。'), nar('（說完，她又往你這邊挪了一點。）')] }]; } }

  /* ============================ 茨木 ============================ */
  const FOG = 'W_R11_03'; let FR = null;
  const kiku1 = () => [nar('（霧裡站著一個人類少女，穿著很舊的農家衣服，手上拿著一束野菊。）'), say('ibaraki', '……阿菊？'), say('kiku', '小茨。妳的手臂……怎麼了？'), say('ibaraki', '被一個叫渡邊綱的人類砍掉的。……很久以前的事了。'), say('kiku', '妳還是那麼愛逞強。'),
    say('ibaraki', '（茨木轉向你，聲音很低。）……三百年前，我還是人類村子裡的孩子。長了角，大家都怕我，只有阿菊不怕。'), say('ibaraki', '後來領主說村子藏了鬼，放了火。我活下來了，阿菊沒有。'), say('ibaraki', '從那天起，我就恨人類。恨到現在。')]
    .concat(inP('yorimitsu') ? [say('yorimitsu', '……渡邊綱，是我的家臣。'), say('ibaraki', '我知道。'), say('yorimitsu', '砍妳手臂的命令，是我下的。'), say('ibaraki', '我也知道。從你入隊那天，就知道。'), say('yorimitsu', '那妳為何不動手。'),
      say('ibaraki', '因為那天晚上，我也正要去殺人。綱砍的，是一隻要殺人的鬼。……砍得沒錯。'), say('ibaraki', '可是我要去殺的那個領主，放火燒了我的村子。你的武士，護的是那種人。'), say('yorimitsu', '…………是。'),
      { choice: [pick('賴光，你欠她一句話。', 'ibaraki_a', 'sorry', [say('yorimitsu', '……茨木童子。那一刀，我不道歉。'), say('yorimitsu', '那個領主，我道歉。'), say('ibaraki', '……哼。分得真清楚。'), say('ibaraki', '……夠了。這樣就夠了。')]),
        pick('這筆帳，你們自己算。', 'ibaraki_a', 'duel', [say('ibaraki', '打完道摩，我跟你打一場。輸的請酒。'), say('yorimitsu', '一言為定。')])] },
      say('kiku', '小茨，妳又在跟人吵架。'), say('ibaraki', '……沒有吵。')] : []);
  { const q = Q.by.c11_s_ibaraki; if (q) { q.desc = '黃泉的霧裡，茨木看見了一個不該在這裡的人。';
    q.steps = [{ t: 'look', map: FOG, at: 'center', dx: -100, label: '霧裡的少女', text: '在覆聲雙崖找茨木看見的人', lines: kiku1 },
      { t: 'cut', map: FOG, lines: [nar('（霧，變成了火。三百年前的村子，在你們眼前燒了起來。）'), say('ibaraki', '……是那個晚上。'), say('kiku', '小茨——妳在哪裡——'), say('ibaraki', '蒼真。跟我來。我要再看一次。'), nar('（火勢很快。在火燒過來之前，依序找到三個地方。）')] },
      { t: 'look', map: FOG, at: 'center', dx: -360, label: '倒下的門', text: '在火裡找（1／3）：倒下的門', lines: [say('ibaraki', '這裡是阿菊家。'), say('ibaraki', '……門，是從外面被釘死的。')] },
      { t: 'look', map: FOG, at: 'center', dx: 140, label: '井邊', text: '在火裡找（2／3）：井邊', lines: [say('ibaraki', '她把我推進井裡。'), say('ibaraki', '說：「小茨有角，會被先殺。妳躲好。」')] },
      { t: 'look', map: FOG, at: 'center', dx: 400, label: '井蓋上的野菊', text: '在火裡找（3／3）：井蓋上的野菊', lines: [say('ibaraki', '……我在井底，聽了一整晚。'), say('ibaraki', '我有角，有爪，有力氣。那天晚上，我躲在井裡。'), say('ibaraki', '我恨的不是人類。'), say('ibaraki', '是那個不敢出來的自己。')] },
      { t: 'cut', map: FOG, lines: [nar('（火熄了。霧又回來。阿菊站在井邊。）'), say('kiku', '小茨，我一直想告訴妳。'), say('kiku', '那天晚上，我不是因為妳死的。是因為點火的人。'), say('kiku', '妳恨點火的人，沒關係。可是不要連我也一起恨進去——我也是人類啊。'),
        say('kiku', '還有。是我把妳推進去的。妳沒有躲。是我不讓妳出來。'), say('kiku', '那是我這輩子，做得最對的一件事。妳不可以說它是錯的。'), say('ibaraki', '…………'),
        { choice: [pick('茨木，謝謝她。', 'ibaraki_end', 'thanks', [say('ibaraki', '……阿菊。'), say('ibaraki', '謝謝妳。讓我活下來。'), say('ibaraki', '我活了三百年，都在浪費。剩下的，我好好用。'), say('kiku', '嗯。這才是小茨。')]),
          pick('茨木，妳可以哭。', 'ibaraki_end', 'cry', [say('ibaraki', '鬼不哭。'), say('kiku', '騙人。妳小時候，被蜜蜂叮了就哭。'), say('ibaraki', '……那是痛。'), nar('（茨木的肩膀，在抖。）'), say('ibaraki', '……現在，也很痛。')])] },
        say('kiku', '妳身邊的這些人，有幾個也是人類吧？他們看妳的眼神，跟我以前一樣。'), nar('（少女把野菊放在茨木手上，身影慢慢淡進霧裡。）'),
        say('ibaraki', '（茨木握著花，很久都沒有動。）……蒼真。'), say('ibaraki', '我還是不喜歡人類。……可是你們幾個，我不討厭。'), say('ibaraki', '最後一戰，我站在你旁邊。')] }]; } }
  const fireOn = () => { const s = Q.state('c11_s_ibaraki'); return !!s && !s.done && s.s >= 2 && s.s <= 4 && SC.id === FOG; };
  function fireStep() { if (!fireOn()) { FR = null; return; } if (G.DLG.active() || SC.trans) return;
    if (!FR) { const d = SC.def, st = [H.x, H.y], foes = (d.foes || []).slice(0, 2); FR = { t: 45 * 60, st, n: 0 }; G.UI.banner('火燒過來了', '45 秒內依序找到三個地方'); if (G.AFX) G.AFX.pre(['b_ezo']);
      if (foes.length) G.ASSET.enemies(foes).then(() => { if (!FR || SC.id !== FOG) return; for (let i = 0; i < 3; i++) { const p = (SC.snap && SC.snap(st[0] + 220 + i * 200, st[1], 'open', 200)) || [st[0] + 220 + i * 200, st[1]]; const e = G.spawnOni(p[0], p[1], 20 + i * 12, null, foes[i % foes.length]); if (e) e.name = '縱火武士的幻影'; } }); return; }
    if (G.AFX && FR.t % 14 === 0) G.AFX.play('b_ezo', 'fx_heat_embers', { x: H.x + (Math.random() - 0.5) * 900, y: H.y - 20 - Math.random() * 220, size: 150 + Math.random() * 90, by: 'h', tpf: 4, fb: () => { } });   /* 火星：沿用手繪素材 */
    if (--FR.t <= 0) { FR.t = 45 * 60; FR.n++; H.x = FR.st[0]; H.y = FR.st[1]; for (const P of PY.list || []) { P.x = H.x - 30; P.y = H.y + 6; } SC.shake = 8; G.UI.banner('火牆倒下來了', '你們被逼回了村口'); if (FR.n === 1) G.UI.toast('茨木：「……再一次。這次，我不躲。」'); } }

  /* ============================ 回響 ============================ */
  const shrine = () => SC.id === 'hub_shrine', safe = () => HT.safe(), EC = HT.T && HT.T.echo;
  if (EC) EC.push(
    { id: 'w1', q: 'c6_s_shiro', ok: shrine, L: () => C('shiro_end') === 'touch' ? [nar('（小雪坐在拜殿前，替白丸梳毛。）'), say('xue', '牠今天讓我摸頭了。以前都不給摸。'), say('shiro', '……只有今天。')] : [nar('（白丸沒有趴在鳥居下。牠趴在小雪的房門口。）'), say('shiro', '……門，換了。'), say('shiro', '這一扇，不會有人叫我等。')] },
    { id: 'w2', q: 'c6_s_shiro', ok: () => shrine() && !!F().ch7, L: () => [say('xue', '白丸。如果我也走進很遠的地方……'), say('shiro', '我跟進去。'), say('xue', '我叫你等呢？'), say('shiro', '不聽。'), say('xue', '（小雪把臉埋進白丸的毛裡。）……嗯。')] },
    { id: 'w3', q: 'c6_s_shiro', ok: () => SC.id === 'W_R11_01', L: () => [say('shiro', '這扇門後面，她走過。'), say('shiro', '這次，我走前面。')] },
    { id: 'w4', q: 'c6_s_shiro', ok: () => safe() && !!F().ch12, L: () => C('shiro_end') === 'touch' ? [say('shiro', '她摸過的地方，還是暖的。'), say('shiro', '……夠我打完這一仗。')] : [say('shiro', '誰都不准說「等我」。'), say('shiro', '要走，一起走。')] },
    { id: 'k1', q: 'c5_s_kuzuha', ok: shrine, L: () => [nar('（葛葉蹲在神社的灶前，用狐火替爐火擋風。）'), say('matsu', '這孩子最近天天來顧灶，飯都比較香。'), say('kuzuha', '……才沒有天天。')] },
    { id: 'k2', q: 'c5_s_kuzuha', ok: () => SC.id === SUMI, L: () => [say('fuyuno', '妳的碗，我放在架上第三格。'), say('kuzuha', '……我有碗？'), say('fuyuno', '借了火的人，都有。'), C('kuzuha_b') === 'ash' ? say('kuzuha', '（葛葉摸了摸袖子裡的那包灰。）……婆婆，我有碗了。') : say('kuzuha', '……那、那我下次帶糖來。')] },
    { id: 'k3', q: 'c5_s_kuzuha', ok: () => safe() && inP('kuzuha') && inP('ibaraki'), L: () => [say('ibaraki', '妳是被人類養大的狐。'), say('kuzuha', '妳是被人類燒掉家的鬼。'), say('ibaraki', '……我們為什麼，都還站在人類這邊。'), say('kuzuha', '因為有人分我們炭啊。')].concat(D('c11_s_ibaraki') ? [say('ibaraki', '……我也有人分過。很久以前。一束花。')] : []) },
    { id: 'k4', q: 'c5_s_kuzuha', ok: () => safe() && !!F().ch12, L: () => C('kuzuha_end') === 'warm' ? [say('kuzuha', '蒼真。打完回來，灶我先點好。'), say('kuzuha', '……不、不是為了你。是大家都要吃飯。')] : [say('kuzuha', '蒼真。打完回來，我坐你旁邊吃飯。'), say('kuzuha', '……所以你要回來。')] },
    { id: 'i1', q: 'c11_s_ibaraki', ok: shrine, L: () => [nar('（茨木的角上，綁著一朵乾掉的野菊。）'), say('xue', '茨木，那個花……'), say('ibaraki', '不准碰。'), say('ibaraki', '……看可以。')] },
    { id: 'i2', q: 'c11_s_ibaraki', ok: () => safe() && inP('ibaraki') && inP('yorimitsu') && !!C('ibaraki_a'), L: () => C('ibaraki_a') === 'sorry' ? [nar('（賴光把一壺酒放在茨木旁邊。兩個人都沒說話，各喝各的。）'), say('ibaraki', '……難喝。'), say('yorimitsu', '下次換妳帶。')] : [say('ibaraki', '喂。別死在道摩手上。'), say('ibaraki', '你欠我一場。'), say('yorimitsu', '彼此彼此。')] },
    { id: 'i3', q: 'c11_s_ibaraki', ok: () => SC.id === 'hub_city', L: () => [nar('（一個人類小孩，盯著茨木的角看。）'), nar('（茨木蹲了下來。）'), say('ibaraki', '……不怕？'), say('孩子', '不怕。'), say('ibaraki', '…………'), say('ibaraki', '以前也有一個人，這樣說。')] });

  /* ---------- r3.218.0：補齊回響（再訪、鬼宴、招式喊話、結局片段） ---------- */
  if (EC) EC.push(
    { id: 'h6b', q: 'c9_s_hayate', ok: () => SC.id === 'W_R04_04', L: () => [say('tengu_elder', '……他叫你掃墳？'), say('hayate', '嗯。'), say('tengu_elder', '哼。'), say('tengu_elder', '那我這把老骨頭，也去一趟。……只是順路。')] },
    { id: 's6', q: 'c10_s_shion', ok: () => SC.id === 'W_R10_01', L: () => [say('migiwae', '哭過了？'), say('shion', '嗯。'), say('migiwae', '那就好。眼睛腫的樣子，也像她。'), say('shion', '……婆婆！')] },
    { id: 'i4', q: 'c11_s_ibaraki', ok: () => safe() && inP('kuzuha') && inP('ibaraki') && !D('c5_s_kuzuha'), L: () => [say('kuzuha', '茨木，妳角上那朵花……'), say('ibaraki', '人類給的。'), say('kuzuha', '……人類也會給妳東西？'), say('ibaraki', '很久以前。一束。'), say('ibaraki', '……我到現在才敢戴。')] });
  { const q = Q.by.c8_m3, s = q && q.steps.find(x => x.t === 'choice'); if (s) { const L0 = s.lines; s.lines = () => { const L = (typeof L0 === 'function' ? L0() : L0).slice(), i = L.findIndex(x => x && (G.WN ? G.WN(x) : x.who) === '葛葉' && /鬼族的宴席上/.test(x.text || ''));   // 鬼宴：葛葉的話依抉擇加長
      if (i >= 0 && C('kuzuha_end')) L.splice(i + 1, 0, C('kuzuha_end') === 'warm' ? say('kuzuha', '……我、我今天可以坐裡面嗎。') : say('kuzuha', '我坐你旁邊。有人灌你酒，我就用狐火把杯子冰起來。')); return L; }; } }
  { const SH = { hayate: ['c9_s_hayate', '颯：「師父，看好了——！」'], shion: ['c10_s_shion', '汐音：「水還在——！」'], shiro: ['c6_s_shiro', '白丸：「這扇門，誰都別想過！」'], kuzuha: ['c5_s_kuzuha', '葛葉：「你的火，我來擋風！」'], ibaraki: ['c11_s_ibaraki', '茨木：「阿菊，看著——！」'] };
    const c0 = PY.cast; if (c0) PY.cast = function (P, ch) { const r = c0.apply(this, arguments); try { const h = P && SH[P.id]; if (r && h && ch === 'grandCombo' && D(h[0])) G.UI.toast(h[1]); } catch (e) { } return r; }; }   // 大連攜喊話
  const endWrap = () => { const q = Q.by.c12_end, s = q && q.steps[0]; if (s && !s._h3) { s._h3 = 1; const L0 = s.lines; s.lines = () => { const L = (typeof L0 === 'function' ? L0() : L0).slice(), X = [];   // 結局片段
      if (D('c9_s_hayate')) X.push(nar('（雷鳴高原的崖邊。七道刻痕旁，多了一束新的花。）'));
      if (D('c10_s_shion')) X.push(nar('（海邊，一個穿著歪袖巫女服的女孩，對著海，唱完了整首歌。）'));
      if (D('c6_s_shiro')) X.push(nar(G.SAVE.data.flags.ending === 'storm' && !G.SAVE.data.flags.endBreak ? '（神社的鳥居下，白丸每天都坐在那裡，望著後山的方向。雨淋濕了牠的毛，牠也不走。）' : '（神社的鳥居下，沒有白丸。牠趴在一扇房門前，睡得很沉。）'));
      if (D('c5_s_kuzuha')) X.push(nar('（炭里的架上，第三格的碗，還是溫的。）'));
      if (D('c11_s_ibaraki')) X.push(nar('（黃泉路口的井邊，有人放了一束野菊。）'));
      L.splice(Math.max(0, L.length - 1), 0, ...X); return L; }; } };
  { const bt0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => bt0().then(r => { try { endWrap(); } catch (e) { } return r; }); }   // 其他模組也在開機後改結局台詞：最後才包，保證在最外層

  /* ============================ 接線 ============================ */
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); if (G.mode !== 'play') return; try { if (FR || G.t % 20 === 0) fireStep(); } catch (e) { console.warn('heart3', e); FR = null; } };
  const ud0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ud0(); if (G.mode !== 'play' || G.DLG.active() || !FR) return; const s = Math.ceil(FR.t / 60); G.txt('火燒過來　剩 ' + s + ' 秒', G.LW / 2, 96 * G.FS(), 15, s <= 10 ? '#ff9a7a' : '#ffd6a0', 'center', G.FONT_S, 900); };
  /* 終章開戰：茨木的話依抉擇分版 */
  const to0 = G.UI.toast.bind(G.UI); G.UI.toast = function (m) { if (typeof m === 'string' && m.indexOf('茨木：「阿菊，妳看著。') === 0 && C('ibaraki_end') === 'cry') arguments[0] = '茨木：「阿菊。我出井了。」'; return to0.apply(G.UI, arguments); };
  HT.T3 = { fr: () => FR };
})();
} catch (e) { console.error('163_heart 原165段', e); }

/* ===== r3.560 合併：原 166_heart4.js 全文（逐字搬入；本來就緊鄰載入，順序不變。原檔移到 js/_off 保留） ===== */
try {
(function () {
  const Q = G.QST, PY = G.PARTY, SC = G.SC, H = G.H, HT = G.HEART; if (!Q || !PY || !HT) return;
  const F = () => G.SAVE.data.flags, say = Q.say, nar = t => say('', t), act = fn => ({ do: fn });
  const qc = () => (G.SAVE.data.qc = G.SAVE.data.qc || {}), setC = (k, v) => act(() => { qc()[k] = v; G.SAVE.markDirty(); }), C = k => qc()[k];
  const inP = id => !!(PY.list && PY.list.some(p => p && p.id === id)), later = (n, f) => G.STORY.later(n, f), D = id => Q.isDone(id);
  const pick = (label, k, v, lines) => ({ label, then: [setC(k, v)].concat(lines) });
  /* 限時選項：tl 格內沒選＝走 silent */
  const TM = {}, timed = (opts, silent) => { TM[opts[0].label] = silent; return { choice: opts }; };   /* 以第一個選項的字認（對話清單會被其他模組複製，不能掛屬性） */
  let TL = null; const tmOf = () => { const ch = G.DLG.choice, k = ch && ch[0] && ch[0].label; return k && TM[k] ? k : null; };

  /* ============================ 源賴光 ============================ */
  const ROAD = 'W_R08_04'; let quiet = 0;
  { const q = Q.by.pt_yorimitsu, s0 = q && q.steps[0]; if (q && s0) { q.desc = '源賴光說，有一筆舊帳想親自去算。';
    const L0 = s0.lines, askQ = (k, t, a, b) => [say('shuten', t), timed([pick(a, k, 'a', []), pick(b, k, 'b', [])], [setC(k, 'none'), act(() => { quiet++; }), nar('（賴光沒有回答。杯子裡的酒，晃了一下。）')])];
    s0.lines = () => [say('shuten', '……源賴光。'), say('yorimitsu', '酒吞童子。'), nar('（兩個人隔著篝火對望。周圍的鬼族，一下子全安靜了。）'), say('shuten', '三百年前，你帶著四天王上山，在酒裡下了毒，砍了我的頭。'), say('yorimitsu', '……是。'),
      say('shuten', '我不氣你砍我。打輸了，頭給你，天經地義。'), say('shuten', '我氣的是那杯酒。你坐在我的席上，喝我的酒，叫我一聲「主人家」——然後下毒。'),
      nar('（酒吞倒了一杯酒，推過去。）'), say('shuten', '這杯，跟那晚一樣。我沒下毒。你敢不敢喝？'), nar('（賴光端起了杯子。酒吞開口問，他只有一口酒的時間可以回答。）'), act(() => { quiet = 0; })]
      .concat(askQ('yori_q1', '那一晚，你有沒有猶豫？', '「沒有。」', '「有。」'), askQ('yori_q2', '再來一次，你還砍不砍？', '「砍。」', '「不知道。」'), askQ('yori_q3', '你恨不恨鬼？', '「恨過。」', '「不恨。」'))
      .concat([{ do: () => { const D2 = G.DLG; D2.list.splice(D2.i, 0, ...(quiet ? [say('shuten', '答不出來？'), say('shuten', '……也好。比說謊強。')] : [say('shuten', '……哈。'), say('shuten', '至少這次，你是看著我的眼睛喝的。')])); } },
        say('yorimitsu', '那時候，我相信鬼就是要斬的。童子切砍下去的時候，我一點都沒有猶豫。'), say('yorimitsu', '（賴光轉向你。）蒼真，這一刀……我該道歉嗎？')]);
    const tail = [nar('（回程的山路上，賴光在第五座石塔前停了下來。）'), say('yorimitsu', '蒼真殿。這座塔，我不刻了。'), say('yorimitsu', '刀還有要砍的東西。等砍完，再說。')];
    for (const o of s0.opts || []) { const l0 = o.lines || []; o.lines = l0.concat(o.v === 'sorry' ? [say('yorimitsu', '不是為那一刀。是為那杯酒。'), say('shuten', '……這句，才對。')] : [say('yorimitsu', '但是酒吞。下次我上山，走正門，報本名。'), say('shuten', '哼。那我就開門，擺兩個杯子。')]).concat(tail); }
    q.steps = [{ t: 'look', map: ROAD, at: 'center', dx: -220, label: '路邊的石塔', text: '陪賴光走大江山的舊山道（1／2）', lines: [nar('（路邊有五座小石塔。四座刻了名字，一座沒有。）'), say('yorimitsu', '綱、金時、貞光、季武。我的四天王。'), say('yorimitsu', '第五座是我的。我自己立的。還沒刻字。'),
        { choice: [pick('為什麼給自己立塔？', 'yori_a', 'why', [say('yorimitsu', '砍下酒吞的頭那晚，我就該死在山上。'), say('yorimitsu', '……只是沒死成。')]), pick('他們，是怎麼走的？', 'yori_a', 'how', [say('yorimitsu', '老死的。在榻上。'), say('yorimitsu', '……只有我，被神留了下來，繼續當刀。')])] }] },
      { t: 'look', map: ROAD, at: 'center', dx: 240, label: '草裡的酒甕', text: '陪賴光走大江山的舊山道（2／2）', lines: [nar('（草叢裡倒著一只酒甕。甕口的封泥，早就裂了。）'), say('yorimitsu', '神便鬼毒酒。人喝了長力氣，鬼喝了動不了。'), say('yorimitsu', '那一晚，我們扮成迷路的山伏。酒吞開了門，給我們肉，給我們位子。'),
        say('yorimitsu', '他把我們當客人。'), say('yorimitsu', '我把他當獵物。'), say('xue', '……賴光大人，你的手握得好緊。')] }, s0]; } }

  /* ============================ 建御雷 ============================ */
  const RAI = 'W_R04_05', NAMES = ['小鳴', '豆雷', '閃閃'], RN = () => C('rai_name') || '小雷獸'; let AP = null;
  function apRun(q, done) { G.DLG.start([nar('（建御雷往前走了一步。小雷獸「嗶」地一聲，縮得更裡面了。）'), say('takemikazuchi', '…………'), say('takemikazuchi', '蒼真。我不能過去。你去。'),
      { choice: [pick('你想讓我跟牠說什麼？', 'takemi_a', 'say', [say('takemikazuchi', '說……那個很大的、很吵的，不會打牠。')]), pick('你自己說啊。', 'takemi_a', 'self', [say('takemikazuchi', '我一開口就打雷。'), say('xue', '……建御雷大人，你剛剛已經很小聲了。'), say('takemikazuchi', '……是嗎。')])] },
      nar('（慢慢走過去。每靠近一段，就停下來等牠。衝刺、出招，或是沒停就往前，都會嚇到牠。）')], () => { if (SC.id !== RAI) return; if (G.AFX) G.AFX.pre(['x2_pt']); G.E.length = 0;
    const c = (SC.def.nodes && SC.def.nodes.center) || [836, H.y], tx = Math.max(H.x + 520, c[0] + 200), ty = c[1];
    AP = { done, x: tx, y: ty, st: [H.x, H.y], k: 0, still: 0, lx: H.x, ly: H.y, jit: 0, fx: 0 }; G.UI.banner('靠近小雷獸', '用走的，每一段都停下來等牠'); }); }
  const RING = [380, 250, 120];
  function apFx() { if (!G.AFX || !G.AFX.ok('x2_pt', 'rai_pup_idle')) return; const a = AP; a.fx = 1;   /* r3.231.0：小雷獸自己的圖 */
    G.AFX.play('x2_pt', 'rai_pup_idle', { at: () => AP === a ? [a.x + (a.jit > 0 ? Math.sin(G.t * 1.7) * 3 : 0), a.y, 0] : null, size: () => G.HERO_H * 0.42 * SC.depth(a.y), by: 'h', anc: 'b', flip: true, loop: 900, tpf: 9, fb: () => { } }); }
  function apStep() { const a = AP; if (SC.id !== RAI) { AP = null; return; } if (G.DLG.active() || SC.trans) return; if (G.E.length) G.E.length = 0; if (!a.fx) apFx(); if (a.jit > 0) a.jit--;
    const d = Math.hypot(H.x - a.x, H.y - a.y), sp = Math.hypot(H.x - a.lx, H.y - a.ly); a.lx = H.x; a.ly = H.y; a.still = sp < 0.3 ? a.still + 1 : 0;
    const busy = H.st !== 'idle' && H.st !== 'walk', scare = busy || sp > 7 || d < RING[a.k] - 70;
    if (scare && d < 520) { a.k = 0; a.still = 0; a.jit = 60; H.x = a.st[0]; H.y = a.st[1]; a.lx = H.x; a.ly = H.y; for (const P of PY.list || []) { P.x = H.x - 30; P.y = H.y + 6; } G.UI.toast('小雷獸嚇得縮了回去。……慢慢來'); return; }
    if (d <= RING[a.k] && a.still >= 55) { a.still = 0; a.k++;
      if (a.k === 1) G.UI.toast('小雪：「慢一點……牠在看你的手。」'); else if (a.k === 2) G.UI.toast('建御雷（遠遠地）：「……牠的耳朵，跟牠爹一樣，尖的。」');
      else { AP = null; G.DLG.start([nar('（你伸出手。小雷獸聞了聞，舔了一下。）'), say('soma', '牠不怕人。牠只是怕雷聲。'), say('takemikazuchi', '…………'), say('takemikazuchi', '那我，一輩子都靠近不了。'), say('xue', '先幫牠取個名字吧。有名字，就不是「那隻雷獸」了。'),
          { choice: NAMES.map(n => pick(n, 'rai_name', n, [])) }, { do: () => { const D2 = G.DLG; D2.list.splice(D2.i, 0, say('takemikazuchi', '……' + RN() + '。'), nar('（建御雷很小聲、很小聲地，唸了一次。）')); } }, say('xue', '啊——雷妖！牠們聞到' + '牠身上的雷了！')], a.done); } } }
  { const q = Q.by.pt_takemi; if (q) { const c0 = q.steps[0], h0 = q.steps[1];
    h0.text = '守住小雷獸 30 秒'; h0.lines = () => [say('takemikazuchi', '雷妖們要來搶牠了。牠身上的雷，還很純。'), say('takemikazuchi', '蒼真，幫我守住牠。不用讓牠喜歡我。'),
      act(() => { later(90, () => { if (SC.id === RAI) G.UI.toast('建御雷：「' + RN() + '！不要看我！看蒼真！」'); }); later(60 * 21, () => { const QR = G.QSTAGE && G.QSTAGE.R; if (SC.id === RAI && ((Q.hold && Q.hold.q === q) || QR)) { G.UI.toast('建御雷用背擋下了劈向' + RN() + '的雷：「——這種雷，不痛。」'); SC.shake = 6;
        if (QR && G.AFX) { const [x, y] = QR.p, k = G.HERO_H * SC.depth(y); G.AFX.play('x2_boss', 'fx_warn_circle', { x, y, size: k * 1.5, by: 'w', sy: 0.45, tpf: 6, loop: 6, layer: 'g', a: 0.9, tint: '255,225,120', fb: () => {} }); G.AFX.play('fx_common', 'skill_lightning_strike_b', { x: x + k * 0.3, y, size: k * 2.4, by: 'h', anc: 'b', tpf: 2, add: 1, fb: () => {} }); } } }); })];   /* r3.796.0：守點改成 356 守護模式後也要觸發 */
    q.steps = [{ t: 'cut', map: RAI, lines: [nar('（一隻只有貓那麼大的小雷獸，躲在岩石後面，全身的毛都豎起來了。）'), say('takemikazuchi', '……就是牠。我一靠近，牠就發抖。'), say('takemikazuchi', '雷獸王是我的舊識。我把牠跟雷脈一起封起來的時候，這孩子還在蛋裡。'), say('takemikazuchi', '牠大概記得，是我讓牠的爹再也沒回來。'), say('xue', '建御雷大人……')] },
      { t: 'fn', map: RAI, text: '慢慢靠近岩石後的小雷獸', run: apRun }, h0,
      { t: 'cut', map: RAI, lines: () => [nar('（雷妖散了。' + RN() + '從岩石後面探出頭，看看你，又看看建御雷。）'), nar('（然後牠慢慢走過去，用頭蹭了蹭建御雷的腳。）'), say('takemikazuchi', '（建御雷蹲下來，小心翼翼地伸出手。他的手指在發抖。）'), say('takemikazuchi', '牠……不怕了？'),
        { choice: [pick('因為你剛才替牠擋雷，沒有出聲。', 'takemi_end', 'quiet', [say('takemikazuchi', '……原來，不出聲也可以。'), say('takemikazuchi', '我當了幾千年的雷。第一次知道。')]),
          pick('牠只是發現，你比牠還緊張。', 'takemi_end', 'nervous', [say('takemikazuchi', '我沒有緊——'), nar('（' + RN() + '打了個噴嚏，冒出一點電。建御雷整個人彈了一下。）'), say('xue', '（小雪笑出了聲。）'), say('takemikazuchi', '……有一點。')])] },
        say('takemikazuchi', '……蒼真。我發過誓，雷要用來守人。'), say('takemikazuchi', '這孩子，我也守。')] }];
    q.done = function () { F().raiPet = 1; G.UI.banner('守住了' + RN(), '牠留在建御雷身邊'); }; } }   /* r3.459.0：小雷獸支援效果拿掉 */

  /* ============================ 役小角 ============================ */
  const BRIDGE = 'W_R06_02'; let EN = null;
  function ennoRun(q, done) { const FT = G.SIDE3 && G.SIDE3.fight; G.DLG.start([say('xue', '他們在那裡！……啊，打起來了。'), say('zenki', '誰要自由啊！役小鬼，妳是不是睡糊塗了！'), say('goki', '三百年了！現在才說可以走！那這三百年算什麼！'), say('enno', '……誰是小鬼。'), say('enno', '蒼真，幫我把他們打醒。')], () => {
    const fin = () => { EN = null; G.DLG.start(ennoEnd(), done); }; if (!FT) return fin(); EN = { said: {} }; FT('mb_izumo3', BRIDGE, { hp: 0.8, sub: '離家出走的式鬼' }, fin); }); }
  function ennoStep() { if (SC.id !== BRIDGE) { EN = null; return; } const enc = G.BOSS && G.BOSS.enc, u = enc && enc.units && enc.units[0]; if (!u || !u.hpMax) return; const r = u.hp / u.hpMax;
    if (r <= 0.56 && !EN.said.a) { EN.said.a = 1; G.UI.toast('前鬼：「妳的飯糰太鹹了！……可是只有妳會捏給我們！」'); } if (r <= 0.32 && !EN.said.b) { EN.said.b = 1; G.UI.toast('後鬼：「打呼是因為在妳旁邊才睡得著啦！」'); } }
  const ennoEnd = () => [say('zenki', '……痛痛痛。'), say('goki', '都是你害的！'), say('enno', '（役小角走過去，一人敲了一下頭。）都閉嘴。'), say('enno', '三百年前，你們兩個是山裡的惡鬼，搶村子的糧、拆村子的橋。'),
    say('enno', '我把你們打趴的時候，前鬼說「要殺就殺」，後鬼說「殺我就好，放過他」。'), say('enno', '……所以我才沒殺你們。'), say('enno', '前鬼。後鬼。契約，我現在就解。'), nar('（役小角撕掉了兩張符。）'), say('enno', '你們自由了。想去哪裡，就去哪裡。'), say('zenki', '…………'), say('goki', '…………'),
    { choice: [pick('你們自己選。', 'enno_end', 'choose', [say('zenki', '……那我選，回去吃飯糰。'), say('goki', '我選，睡她旁邊。'), say('enno', '……那是契約的內容。'), say('zenki', '不是契約。是我要的。')]),
      pick('（把便當盒遞給他們。）', 'enno_end', 'meal', [nar('（前鬼拿了一個。後鬼拿了一個。剩下的那個，兩人一起推回給役小角。）'), say('goki', '妳的。'), say('zenki', '三個人吃，才叫一餐。'), say('enno', '（役小角咬了一口，別過頭去。）……太鹹了。')])] },
    say('enno', '蒼真。我活了很久。收過很多式神，都是用符綁的。'), say('enno', '不用符還留下來的，就這兩個笨蛋。')];
  { const q = Q.by.pt_enno; if (q) { q.steps = [{ t: 'cut', map: BRIDGE, lines: [say('enno', '……真是的，那兩個笨蛋。'), say('enno', '前鬼說後鬼搶他的飯糰，後鬼說前鬼打呼太大聲。吵到最後，兩個都跑了。'), say('enno', '我收服他們三百年了，還是第一次這樣。'),
        nar('（橋頭掉著一個便當盒。裡面三個飯糰，一個都沒動。）'), say('enno', '……我早上捏的。三個。一人一個。'), say('enno', '他們吵的，不是飯糰。'),
        { choice: [pick('那是吵什麼？', 'enno_a', 'ask', [say('enno', '……昨晚我說，這趟旅程很危險。要是我回不來，他們的契約就自己解開。'), say('enno', '我以為他們會高興。')]), pick('妳其實知道吧。', 'enno_a', 'know', [say('enno', '……知道。'), say('enno', '只是不想承認，是我先說了蠢話。')])] }] },
      { t: 'fn', map: BRIDGE, text: '在雙軌押運橋打醒前鬼與後鬼', run: ennoRun }]; } }

  /* ============================ 回響 ============================ */
  const shrine = () => SC.id === 'hub_shrine', safe = () => HT.safe(), EC = HT.T && HT.T.echo;
  if (EC) EC.push(
    { id: 'y1', q: 'pt_yorimitsu', ok: shrine, L: () => C('pt_yori') === 'sorry' ? [nar('（賴光在擦刀。酒吞的葫蘆，掛在他的腰上。）'), say('yorimitsu', '這酒，我還沒捨得開。'), say('yorimitsu', '……等一個配得上的日子。')] : [nar('（賴光在擦刀。旁邊放著兩個杯子。）'), say('yorimitsu', '一個是我的。'), say('yorimitsu', '另一個……等一個走正門的客人。')] },
    { id: 'y2', q: 'pt_yorimitsu', ok: () => safe() && inP('yorimitsu') && inP('ibaraki') && D('c11_s_ibaraki'), L: () => [say('yorimitsu', '茨木。綱的塔，我帶妳去看。'), say('yorimitsu', '要吐口水，隨妳。'), say('ibaraki', '……無聊。'), say('ibaraki', '……哪一座？')] },
    { id: 'y3', q: 'pt_yorimitsu', ok: () => SC.id === 'W_R08_05', L: () => [say('shuten', '又來？'), say('shuten', '這次帶下酒菜沒有。'), say('yorimitsu', '……下次。')] },
    { id: 'y4', q: 'pt_yorimitsu', ok: () => safe() && !!F().ch12, L: () => [say('yorimitsu', '童子切今天只砍一樣東西。'), say('yorimitsu', '砍完，我請大家喝酒。'), say('yorimitsu', '……沒下毒的。')] },
    { id: 't1', q: 'pt_takemi', ok: shrine, L: () => [nar('（建御雷盤腿坐著。' + RN() + '睡在他的頭上。）'), say('takemikazuchi', '（極小聲）……不要叫我。'), say('takemikazuchi', '（極小聲）牠剛睡。')] },
    { id: 't2', q: 'pt_takemi', ok: () => safe() && inP('takemikazuchi'), L: () => [say('xue', '建御雷大人，最近講話好小聲。'), say('takemikazuchi', '在練。'), say('xue', '練什麼？'), say('takemikazuchi', '……不打雷地講話。')] },
    { id: 't3', q: 'pt_takemi', ok: () => SC.id === RAI, L: () => [nar('（' + RN() + '對著封印雷脈的方向，叫了一聲。）'), say('takemikazuchi', '……你爹在那裡。'), say('takemikazuchi', '等事情結束，我帶你去看他。'), say('takemikazuchi', '我跟他，也有話要說。')] },
    { id: 't4', q: 'pt_takemi', ok: () => safe() && !!F().ch12, L: () => [nar('（建御雷把' + RN() + '塞進小雪懷裡。）'), say('takemikazuchi', '這一仗，雷會很大聲。'), say('takemikazuchi', '幫我捂住牠的耳朵。')] },
    { id: 'e1', q: 'pt_enno', ok: shrine, L: () => [nar('（役小角在捏飯糰。四個。）'), say('enno', '一個是你的。'), say('enno', '……別告訴他們我多捏了。')] },
    { id: 'e2', q: 'pt_enno', ok: () => safe() && inP('enno'), L: () => [say('zenki', '喂，沒有契約了，妳還叫我前鬼？'), say('enno', '不然叫什麼。'), say('goki', '……叫名字就好。'), say('enno', '你們的名字，就是我取的。'), say('zenki', '……也是。')] },
    { id: 'e3', q: 'pt_enno', ok: () => shrine() && !!F().ch7, L: () => [say('xue', '役小角大人。「自己選留下來」，是什麼感覺？'), say('enno', '妳以後會知道。'), say('enno', '……妳身邊那個，也是自己選的。')] },
    { id: 'e4', q: 'pt_enno', ok: () => safe() && !!F().ch12, L: () => [say('zenki', '役小鬼，這次妳要是敢說「回不來」——'), say('goki', '我們就先把妳扛回來。'), say('enno', '……誰是小鬼。')] });
  const endWrap = () => { const q = Q.by.c12_end, s = q && q.steps[0]; if (s && !s._h4) { s._h4 = 1; const L0 = s.lines; s.lines = () => { const L = (typeof L0 === 'function' ? L0() : L0).slice(), X = [];
      if (D('pt_yorimitsu')) X.push(nar('（山道上的第五座石塔，還是沒有刻字。旁邊，多了一只空酒杯。）'));
      if (D('pt_takemi')) X.push(nar('（雷原上，一大一小兩個影子，坐在封印石前面。很久，都沒有打雷。）'));
      if (D('pt_enno')) X.push(nar('（山道上，一個小小的身影走在中間。一左一右兩個大個子，手上各拿著半個飯糰。）'));
      L.splice(Math.max(0, L.length - 1), 0, ...X); return L; }; } };
  { const bt0 = G.ASSET.boot.bind(G.ASSET); G.ASSET.boot = () => bt0().then(r => { try { endWrap(); } catch (e) { } return r; }); }

  /* ============================ 接線 ============================ */
  const st0 = G.STORY.step.bind(G.STORY); G.STORY.step = function () { st0(); if (G.mode !== 'play') return; try { if (AP) apStep(); if (EN) ennoStep();
    } catch (e) { console.warn('heart4', e); AP = EN = null; } };
  /* 限時選項的倒數掛在對話的繪製上（對話中劇情步進會停） */
  const dd0 = G.DLG.draw; G.DLG.draw = function () { const r = dd0.apply(this, arguments); try {
      const D2 = G.DLG, k = D2.active() ? tmOf() : null; if (!k) TL = null; else { if (!TL || TL.k !== k) TL = { k, t0: performance.now() }; if (performance.now() - TL.t0 >= 5000) { TL = null; D2.list.splice(D2.i, 1, ...TM[k]); if (D2.i >= D2.list.length) D2.finish(); else D2.prep(); } }
    } catch (e) { } return r; };
  const ud0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ud0(); if (G.mode !== 'play') return; const ch = G.DLG.choice;
    if (ch && TL && tmOf()) { const s = Math.max(0, 1 - (performance.now() - TL.t0) / 5000), w = 220, x = (G.LW - w) / 2, y = G.LH * 0.16, c = G.ctx; c.fillStyle = 'rgba(0,0,0,.55)'; G.rr(x - 6, y - 16, w + 12, 34, 8); c.fill(); G.txt('一口酒的時間', G.LW / 2, y - 4, 11, '#ffd6a0', 'center', G.FONT_S, 800); c.fillStyle = 'rgba(255,255,255,.18)'; G.rr(x, y + 6, w, 6, 3); c.fill(); c.fillStyle = s < 0.3 ? '#ff9a7a' : '#e3c27a'; G.rr(x, y + 6, Math.max(4, w * s), 6, 3); c.fill(); }
    if (AP && !G.DLG.active()) { const d = Math.hypot(H.x - AP.x, H.y - AP.y), near = d <= RING[AP.k]; G.txt('靠近 ' + AP.k + '／3　' + (near ? (AP.still > 5 ? '停著，等牠……' : '停下來等牠') : '用走的，慢慢靠近'), G.LW / 2, 96 * G.FS(), 14, near ? '#9ff0c0' : '#fff3d6', 'center', G.FONT_S, 900); } };
  HT.T4 = { ap: () => AP, en: () => EN };
})();
} catch (e) { console.error('163_heart 原166段', e); }
