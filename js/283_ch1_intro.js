/* ==========================================================================
 * 檔案    : js/283_ch1_intro.js
 * 版本    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.852.0  (2026-12-26)　攻寨城牆整段都打得到、潛入有破口和方向提示、葛葉等夥伴跑步大小、天下爭霸點城牆看耐久與瞄準箭頭
 * 舊版    : r3.817.0  (2026-12-20)　天下爭霸戰鬥改用本傳引擎：攻城守城、探索試煉、出征武將全上場、自動作戰、倒下重整、野戰限時
 * 舊版    : r3.793.0  (2026-12-17)　序章蒼真台詞改白話（台詞審視第一批）；r3.817.0：天下爭霸合戰中不跳進城字幕橫幅
 * 舊版    : r3.713.0  (2026-12-12)　報告收尾：開場先提失蹤、田埂、狐嫁停頓、筆跡伏筆、立約殿與尾聲精簡、城戰喘息、心結兩套門檻、外傳接回主線、守島碑、旅途日誌、雪與道滿等重逢後才在場
 * 說明    : 新遊戲的流程改成：
 *           1. 黑底字幕（點一下換下一句）：神諭與結界的由來、人妖大體和睦、最近各地妖怪狂暴、一位武士結束修行回到兩岸城。
 *           2. 兩岸城（從南邊大街進城）：5 位城裡的人，走近就自動開始對話（每人一次）——
 *              守門衛兵（現況）、藥舖蓬庵（商店介紹）、鬼鍛冶權六（操作教學，可選「知道了」跳過）、笹音（傳聞：孩子失蹤、黑衣人）、冬馬（傳聞：不明大船）。
 *           3. 都說完 → 旁白「天色暗了……該回神社了」；往西穿過鳥居回神社。
 *           4. 神社夜晚旁白 → 字幕「翌日」→ 接原本的第一章序幕（小雪、尋人告示）。
 *           ・只影響新遊戲（flags.intro0，新存檔才有）；舊存檔照原本從神社開始。
 * 旗標    : intro0（新遊戲）、introSub（字幕看過）、introT{n}（各 NPC 談過）、introCity（城裡談完）、introDone（過夜完成）
 * 依賴    : 00_core（SAVE.fresh）、06_story_ch1（STORY.onEnter 神社序幕）、20_npc（AMB.add／remove／bubble）、05_dialog、04_ui（banner）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, H = G.H, F = () => (G.SAVE.data && G.SAVE.data.flags) || {};
  const say = (who, text) => ({ who, text }), nar = t => say('', t), act = fn => ({ do: fn });
  /* ---------- 新遊戲從兩岸城南邊開始 ---------- */
  const f0 = G.SAVE.fresh.bind(G.SAVE); G.SAVE.fresh = function () { const d = f0(); d.scene = 'hub_city'; d.x = 810; d.y = 880; d.flags.intro0 = 1; return d; };
  const active = () => F().intro0 && !F().introDone && !F().prologue;
  /* ---------- 字幕畫面 ---------- */
  const SUBS = ['很久以前，眾神把「神諭」刻進了這片土地。', '人與妖，各守其界，互不相犯——\n各地的神社立起結界，守著這份古老的約定。', '人們把這裡，叫做「神諭之地」。',
    '千百年來，妖怪偶爾也會傷人。\n但市集裡有河童賣魚，山路上有天狗指路，\n人與妖，大體上相安無事。', '直到這一年。', '各地的妖怪接連狂暴，襲擊村莊。\n結界的光，一處接一處地黯淡下去。',
    '秋天，一位結束修行的年輕武士，\n回到了兩岸城。'];
  /* r3.465.0：字幕改成蓋在畫布上的網頁層（原本畫在畫布上，跟 WebGL 層交錯時會閃） */
  let SUB = null, el = null, tm = null;
  function ensure() { if (el) return el; el = document.createElement('div');
    el.style.cssText = 'position:fixed;inset:0;background:#060406;display:none;z-index:60;align-items:center;justify-content:center;transition:opacity .6s;opacity:1;user-select:none;-webkit-user-select:none';
    el.innerHTML = '<div class="t" style="text-align:center;white-space:pre-line;line-height:1.9;color:#efe2c4;font-family:\'Noto Serif TC\',serif;font-weight:700;font-size:clamp(15px,4.4vh,24px);transition:opacity .45s;opacity:0;padding:0 24px"></div><div style="position:absolute;right:16px;bottom:10px;font-size:11px;color:#cdbf9f;opacity:.5;font-family:sans-serif">點一下繼續</div>';
    document.body.appendChild(el); return el; }
  const T_ = () => el.querySelector('.t');
  function arm() { clearTimeout(tm); tm = setTimeout(subNext, 4600); }
  function subStart(L, done) { ensure(); SUB = { L, i: 0, done, t0: Date.now(), out: 0 }; el.style.display = 'flex'; el.style.opacity = 1; const t = T_(); t.style.opacity = 0; t.textContent = L[0]; setTimeout(() => { t.style.opacity = 1; }, 60); arm(); }
  function subNext() { if (!SUB || SUB.out || Date.now() - SUB.t0 < 400) return; SUB.t0 = Date.now(); const t = T_();
    if (SUB.i < SUB.L.length - 1) { SUB.i++; t.style.opacity = 0; const k = SUB.i; setTimeout(() => { if (!SUB || SUB.i !== k) return; t.textContent = SUB.L[k]; t.style.opacity = 1; }, 380); arm(); }
    else { SUB.out = 1; clearTimeout(tm); el.style.opacity = 0; setTimeout(() => { el.style.display = 'none'; const d = SUB && SUB.done; SUB = null; if (d) d(); }, 650); } }
  const tap = e => { if (!SUB || G.mode !== 'play' || (G.TK && G.TK.LIVE && G.TK.LIVE.on)) return; e.stopImmediatePropagation(); e.preventDefault(); subNext(); };
  window.addEventListener('pointerdown', tap, true); window.addEventListener('keydown', e => { if (SUB && G.mode === 'play' && !(G.TK && G.TK.LIVE && G.TK.LIVE.on)) { e.stopImmediatePropagation(); if (e.key === ' ' || e.key === 'Enter' || e.key === 'j') subNext(); } }, true);
  /* ---------- 兩岸城：走近自動對話 ---------- */
  const TALK = [
    { k: 1, u: 'n_t_human_guard', name: '守門的衛兵', at: [810, 830], lines: [say('衛兵', '站住——……咦？你是神社的蒼真？修行回來了啊！'), say('soma', '三年了。城裡還好嗎？'),
      say('衛兵', '好？……你在山上大概沒聽說。這半年，各地的妖怪一隻接一隻發狂，見人就撲。'), say('衛兵', '對了，笹音一直在城門口等你。山腳那邊……有孩子不見了。'),
      { choice: [{ label: '我先去找她。', then: [say('衛兵', '去吧。')] }, { label: '城裡還有什麼要注意的？', then: [say('衛兵', '城門晚上提早關，別在外頭待太晚。'),
        say('衛兵', '城裡缺人手，告示牌上貼滿了委託，打妖怪、找東西、跑腿送信，辦完就有賞錢。'), say('衛兵', '妖怪成群打過來的時候，守城的隊伍也會招人幫忙。立的功越大，賞得越多。')] }] }] },   /* r3.713.0：先提孩子失蹤，說明改成主動詢問 */   /* r3.507.2：委託告示牌、守城（合戰） */
    { k: 2, u: 'n_hoan', name: '藥舖・蓬庵', at: [760, 705], lines: [say('hoan', '喲，這不是蒼真嗎？長高了。'), say('hoan', '……最近傷藥賣得特別快。唉，不是什麼好兆頭。'),
      { choice: [{ label: '受傷了再來。', then: [say('hoan', '最好別來。')] }, { label: '城裡的店，還在原來的地方嗎？', then: [say('hoan', '受了傷就來我這兒拿藥。武器鈍了找鬼鍛冶權六，旅途用的雜貨找鈴緒的鋪子。'),
        say('hoan', '要趕遠路就找渡口的時雨——她是傳送役，去過一次的地方，她都能送你過去。')] }] }] },
    { k: 3, u: 'n_t_oni_veteran', name: '鬼鍛冶・權六', at: [855, 705], lines: () => [say('gonroku', '修行回來的小子？刀還握得穩嗎？'),
      { choice: [{ label: '當然，不用操心。', then: [say('gonroku', '好，那就不囉嗦了。')] },
        { label: '……你幫我提點一下吧。', then: [say('gonroku', '聽好了。左半邊畫面按住拖曳就能走，拖遠一點就是跑。'), say('gonroku', '「斬」是攻擊，連按能接成連段。'),
          say('gonroku', '「閃」是閃避。抓準時機閃開，還能接著反擊。'), say('gonroku', '右下是招式鍵，學會的招式放在那裡，用完要等冷卻。'),
          say('gonroku', '打不過就別硬撐——祈願石能讓你回到據點。命只有一條。')] }] },
      say('gonroku', '我們鬼族在這城裡打鐵，也有幾十年了。……最近連我的同族裡，都有人發了狂。'), say('gonroku', '你在外頭，小心點。')] },
    { k: 4, u: 'n_sasane', name: '笹音', at: [640, 625], lines: [say('sasane', '蒼真大哥！你回來了……你聽說了嗎？山腳的聚落，有孩子不見了，已經好幾個了。'),
      say('sasane', '還有人說，夜裡在城外看到穿黑衣的人……斗笠壓得低低的，一句話都不說。'), say('soma', '……黑衣的人。')] },
    { k: 5, u: 'n_toma', name: '冬馬', at: [420, 625], lines: [say('toma', '渡口的船夫說，前幾天港外漂來一艘從沒見過的大船。'),
      say('toma', '灰色的帆，船頭雕著不知道是什麼的怪獸……不過這也是聽說的啦。'), say('toma', '這陣子怪事一樁接一樁，你剛回來就碰上，運氣真不好。')] }];
  const NS = []; let talking = 0, lastId = null;
  function spawnTalkers() { if (NS.length || !G.AMB) return; for (const t of TALK) { if (F()['introT' + t.k]) continue; const q = (SC.snap && SC.snap(t.at[0], t.at[1], 'walk', 160)) || t.at;
      G.AMB.add(t.u, q[0], q[1], { hold: 1, name: t.name, qnew: 1, noMerge: 1 }).then(n => { if (!n) return; n.introK = t.k; n.introAt = q; n.x = q[0]; n.y = q[1]; n.px = q[0]; n.py = q[1]; n.pace = 0; NS.push(n); }); } }
  function clearTalkers() { for (const n of NS) G.AMB && G.AMB.remove(n); NS.length = 0; }
  function cityStep() { if (G.DLG.active() || talking || SUB) return;
    pin(); for (const n of NS) { const t = TALK.find(q => q.k === n.introK); if (!t || F()['introT' + t.k]) continue; if (Math.hypot(n.x - H.x, (n.y - H.y) * 1.4) > G.HERO_H * 2.3) continue;
      talking = 1; n.face = H.x < n.x ? -1 : 1; F()['introT' + t.k] = 1; G.SAVE.markDirty();
      G.DLG.start(typeof t.lines === 'function' ? t.lines() : t.lines.slice(), () => { talking = 0; checkAll(); }); return; }
    if (!(G.t % 300) && G.AMB && G.AMB.bubble) { const n = NS.find(q => !F()['introT' + q.introK]); if (n) G.AMB.bubble(n, '……', 90); } }
  /* r3.502.0：還沒談的人釘在原位（不會晃走；城裡原本就有的店主也拉過來站好） */
  function pin() { for (const n of NS) { if (F()['introT' + n.introK] || !n.introAt) continue; const [x, y] = n.introAt; if (Math.hypot(n.x - x, n.y - y) > 6) { n.x = x; n.y = y; n.px = x; n.py = y; n.tx = null; n.ty = null; n.path = null; if (n.st === 'walk') n.st = 'idle'; } n.pace = 0; n.hold = 1; } }
  const left = () => TALK.filter(t => !F()['introT' + t.k]);
  /* 頭上「！」（還沒談的人） */
  const dm0 = G.STORY.drawMarks; G.STORY.drawMarks = function () { dm0.apply(G.STORY, arguments); try { if (SC.id !== 'hub_city' || !active() || F().introCity) return; const ctx = G.ctx, Z = SC.zoom();
    for (const n of NS) { if (F()['introT' + n.introK]) continue; const dp = SC.depth ? SC.depth(n.y) : 1, y0 = n.y - G.HERO_H * 1.45 * dp, y = (G.markTop ? G.markTop(n.x, n.y, y0) : y0) - Math.sin(G.t * 0.1) * 3;
      if (n.alpha < 0.05) continue; SC.over(n, y, () => { ctx.globalAlpha *= n.alpha === undefined ? 1 : n.alpha; ctx.fillStyle = '#ffd65a'; ctx.strokeStyle = 'rgba(20,10,6,.9)'; ctx.lineWidth = 3; ctx.font = `900 ${22 * G.FS()}px ${G.FONT}`; ctx.textAlign = 'center'; ctx.strokeText('！', 0, 0); ctx.fillText('！', 0, 0); }); } } catch (e) {} };
  /* 右上主線欄：打招呼進度 */
  const ob0 = G.STORY.objective.bind(G.STORY); G.STORY.objective = function () { if (active() && SC.id === 'hub_city') { if (!F().introCity) { const L = left(); return '【主線】跟大家打聲招呼 ' + (TALK.length - L.length) + '／' + TALK.length + (L.length ? '（還沒：' + L.map(t => t.name.replace(/^.*・/, '')).join('、') + '）' : ''); } return '【主線】回神社休息：往西穿過鳥居'; } return ob0(); };
  function checkAll() { if (F().introCity || !TALK.every(t => F()['introT' + t.k])) return;
    G.STORY.later(30, () => G.DLG.start([nar('（不知不覺，天色暗了。城門邊一盞一盞點起了燈籠。）'), say('soma', '……該回神社了。'), act(() => { F().introCity = 1; G.SAVE.markDirty(); })],
      () => G.UI.banner('回神社休息', '往西走，穿過鳥居回到環谷神社'))); }
  /* ---------- 進場 ---------- */
  const en0 = G.STORY.onEnter.bind(G.STORY);
  G.STORY.onEnter = function (id) {
    if (id === 'hub_shrine' && active() && F().introCity) {   /* 回到神社：夜晚 → 翌日 → 原本序幕 */
      /* r3.504.0：這一夜不跑神社的進場流程，前一張圖（城裡／上一輪留在記憶裡）的人物與互動點要先清掉，不然會站在神社裡 */
      G.NPC = G.NPC.filter(n => n && !n.nav && !n.deco && (n.party || n.ally || n.follow || n.comp)); if (G.AMB && G.AMB.list) G.AMB.list.length = 0; if (G.NAV) G.NAV.list = []; if (G.HUB) G.HUB.marks = []; NS.length = 0;
      G.STORY.later(20, () => G.DLG.start([nar('（環谷神社。拜殿的燈還亮著，社務所裡傳來翻書的聲音。）'), nar('（蒼真沒有出聲，在社務所的舊房間躺下。窗外的風，一整夜都沒有停。）'),
          ...(F().tsuba ? [] : [nar('（蒼真的拇指停在刀鍔的雪花紋上。）'), say('soma', '家裡要我回神社，說是要守住「下一個人」。……可到現在，我還是不知道那個人是誰。'), act(() => { F().tsuba = 1; G.SAVE.markDirty(); })])],   /* r3.710.0：刀鍔（與鐵心還刀擇一，先到先演） */
        () => subStart(['翌日'], () => { F().introDone = 1; G.SAVE.markDirty(); en0(id); })));
      return; }
    if (id === 'hub_shrine' && active() && !F().introCity) { G.STORY.later(5, () => { SC.trans = { t: 0, to: 'hub_city', at: [810, 880] }; }); return; }   /* 城裡還沒走完：先回城 */
    const r = en0(id); lastId = id;
    if (id === 'hub_city' && active()) { if (SC.snap && !SC.walkable(H.x, H.y)) { const q = SC.snap(H.x, H.y, 'walk', 400); if (q) { H.x = q[0]; H.y = q[1]; } }
      if (!F().introSub) subStart(SUBS, () => { if (G.TK && G.TK.LIVE && G.TK.LIVE.on) return;   /* 字幕播到一半進了天下爭霸合戰：不在合戰裡跳，下次進城再播 */ F().introSub = 1; G.SAVE.markDirty(); G.UI.banner('兩岸城', '在城裡走走，跟大家打聲招呼'); });
      G.STORY.later(30, spawnTalkers); }
    else clearTalkers();
    return r; };
  setInterval(() => { try { if (G.mode === 'play' && SC.id === 'hub_city' && active() && !F().introCity) cityStep(); } catch (x) {} }, 100);
  /* r3.501.0：城裡還沒談完 → 往神社的出口走不過去（不切圖），蒼真自己說一句；記住上一個安全位置推回去 */
  let safe = null, sayT = 0;
  const inPortal = p => { const h = G.H; if (p.rect) { const [x0, y0, x1, y1] = p.rect; return h.x >= x0 - 30 && h.x <= x1 + 30 && h.y >= y0 - 30 && h.y <= y1 + 30; }
    const [[lx, ya], [, yb]] = p.line, inY = h.y >= Math.min(ya, yb) - 20 && h.y <= Math.max(ya, yb) + 20; return inY && (p.id === 'west' ? h.x < lx + 40 : h.x > lx - 40); };
  const cp0 = SC.checkPortals.bind(SC);
  SC.checkPortals = function () {
    if (!this.trans && this.id === 'hub_city' && active() && !F().introCity && this.def) { const p = (this.def.portals || []).find(q => q.to === 'hub_shrine');
      if (p && inPortal(p)) { if (safe) { G.H.x = safe[0]; G.H.y = safe[1]; } else G.H.x += p.id === 'west' ? 24 : -24;
        if (!G.DLG.active() && Date.now() - sayT > 6000) { sayT = Date.now(); const lf = left().map(t => t.name.replace(/^.*・/, ''));
          G.DLG.start([say('soma', '……時間還早。難得回來，多找幾個熟人聊聊吧。'), say('soma', '（還沒打過招呼：' + lf.join('、') + '）')]); }
        return; }
      safe = [G.H.x, G.H.y]; }
    return cp0(); };
  G.INTRO = { active, subStart, TALK, sub: () => SUB };
})();
