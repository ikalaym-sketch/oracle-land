/* ==========================================================================
 * 神諭之地 重製版 — 23_warp.js
 * Version : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.817.0  (2026-12-20)　天下爭霸戰鬥改用本傳引擎：攻城守城、探索試煉、出征武將全上場、自動作戰、倒下重整、野戰限時
 * 舊版    : r3.669.0  (2026-12-11)　時雨教學：第一次到兩岸城（舊存檔下次進城或第一次找他）自我介紹、傳送，並說明右上小地圖（分頁看任務、再點收起、鏡頭遠近、點小圖開行旅繪圖・還在畫）；說明時小地圖外框閃金光；守家改名防衛；時雨自稱改「我」；頭上標籤傳送役改渡口；合戰判斷改用 G.KZA()（含天下爭霸 431）
 * 舊版    : r3.668.0  (2026-12-11)　祕境：副本改由妖怪村河童長者帶路（初見與之後不同對話）、和風驛站畫面（木札清單、首領層縮圖＋半身像、①～④層預覽、首勝朱印、難度膠囊）；時雨改名、選項改成搭渡船／送我去任務的地方／出陣・合戰／前往妖怪村（妖怪村開放後才有，初次有引導對話）；合戰畫面同一套和風版型
 * 舊版    : r3.562.0  (2026-12-08)　JS整理⑬：刪除 32 支檔裡宣告了卻沒人用的 59 個小函式
 * 舊版    : r3.472.0  (2026-12-01)　挑戰內容難度對齊：副本／合戰＝主角等級×難度倍率（1/1.2/1.5/2）、減傷照挑戰難度（不疊全域）；丘陵合戰＝主角有效等級×1.5（修羅級）；小雪轉身／跑步圖補回大小；薙刀／長槍／和弓／火槍跑步錨點對齊（不再前後跳）
 * 變更    : r3.10.1 傳送：頭目戰中禁止。
 * 變更    : r3.5.0 新增。傳送役（各城鎮＋神社）：副本／合戰入口，難度 普通／困難／地獄／無間（＝主角等級 +0／+10／+20／+30）。
 * 說明    : ・副本：選副本＋難度 → 傳到第 1 張；難度存 G.SAVE.data.diff，離開副本即清除（22_event 套用等級與倍率）。
 *           ・合戰：殲滅戰（5 波）／守城戰（守住陣旗 120 秒）／限時討伐（150 秒內擊敗大將）；戰場＝已到過章節的地圖。
 *             合戰中出口封住；完成或失敗後解除。存 G.SAVE.data.war，換地圖即清除。
 *           ・畫面借用選單框架（M.warp 有值時改畫傳送頁）。
 * 依賴    : 08_menu／17_menu2（M.ui）、18_world（WORLD）、20_npc（AMB.P）、22_event（EV、事件工具）。
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx, C = G.C, M = G.MENU, S = () => G.SAVE.data, fs = () => G.FS();
  /* r3.107.0：副本難度改疊等級（敵人等級＝主角＋off）：困難 +12、地獄 +28、無間 +45，換算原本的血／攻倍率；不再另乘血量攻擊 */
  const DIFF = [{ n: '普通', off: 0, hp: 1, atk: 1, drop: 0, q: 0, c: '#cdbf9c', t: '敵人和你差不多強。', dt: '一般' }, { n: '困難', off: 12, hp: 1, atk: 1, drop: 0.5, q: 1, c: '#e3b56a', t: '敵人比你強一截，要用心打。', dt: '比較好' },
    { n: '地獄', off: 28, hp: 1, atk: 1, drop: 1, q: 2, c: '#e08a55', t: '需要好裝備和技巧。', dt: '很好，一定有好東西' }, { n: '無間', off: 45, hp: 1, atk: 1, drop: 2, q: 3, c: '#d0605a', t: '極限挑戰，稍有閃失就會倒下。', dt: '最好，一定有精品' }];
  const DUNG = [['EZO', '雪原', '雪女、白鬼與熊。暖爐小屋裡住著熊童子。'], ['FUJI', '樹海火山', '天狗與山姥的地盤，山頂鳥居有青天狗。'], ['IZUMO', '出雲神域', '陰陽師與式神守著大注連繩殿，鬼女在最深處。'], ['SKY', '天空', '浮島上的雷神眾，天空神殿的伏雷是最強的對手。']];
  const MODE = [['home', '防衛', '守住據點 8 波，第 8 波敵將親自出陣。'], ['wipe', '殲滅戰', '擊退 5 波敵軍，最後一波由大將率領。'], ['timed', '限時討伐', '150 秒內打倒敵方大將。']];
  const WMAP = [['WAR_MOMIJI', '紅葉河原', 0, '白天・守本陣'], ['WAR_MOON', '月夜城', 0, '夜晚・守城門']];   // r3.60.0：一開始就能打（強度跟主角等級）
  const ARMY = ['ashigun', 'ashiyumi', 'bushi', 'yaribushi', 'onihei', 'sohei', 'akazonae'], LEAD = ['murataisho', 'taisho', 'kengo', 'kagemusha'];
  const W = G.WARP = { tab: 0, sel: 0, diff: 0, ch: 1, wm: 0, npc: null, DIFF,
    open(n, kind) { W.npc = n; W.sel = 0; W.fl = null; W.kind = kind || 'war'; W.tab = W.kind === 'war' ? 1 : 0; M.warp = 1; M.show(); },   /* r3.668.0：kind＝'hikyo'（祕境，河童長者）／'war'（合戰，時雨） */
    go(id, data) { const L = G.EV && G.EV.bossLock(); if (L) { G.UI.toast(L); return; } M.close(); if (data.war) S().war = data.war; else delete S().war; if (data.diff) S().diff = data.diff; else delete S().diff; G.SAVE.markDirty(); G.SC.trans = { t: 0, to: id, at: null }; }
  };
  const close0 = M.close.bind(M); M.close = function () { M.warp = 0; close0(); };
  const lvH = () => G.RPG.d().lv;
  const P = () => (G.AMB ? G.AMB.P() : 1);
  /* ---------- 畫面 ---------- */
  const draw0 = M.draw;
  /* ---------- r3.827.0：畫面改水墨（447 IP.warp）；這裡只留資料 ---------- */
  const floors = k => [1, 2, 3, 4].map(i => 'D_' + k + '_0' + i).filter(m => G.D.scenes[m]);
  W.X = { DUNG, MODE, WMAP, floors, P, lvH };
  M.draw = function () { if (!M.warp) return draw0(); G.INKP.frame(G.INKP.warp); };
  /* ---------- r3.668.0：妖怪村河童長者＝祕境帶路人（副本從時雨移過來） ---------- */
  (function hkK() { if (!G.STORY || !G.STORY.step) return setTimeout(hkK, 80); let tk = 0; const s0 = G.STORY.step.bind(G.STORY);
    G.STORY.step = function () { s0(); if (++tk % 30 || G.SC.id !== 'T_yokai') return; try { for (const n of G.NPC) { if (n.name !== '河童長者') continue; if (n._hik) { if (!n.onTalk && n.ferTalk) n.onTalk = n.ferTalk; continue; } n._hik = 1; n.fer = 1; n.hold = true;   /* fer＋ferTalk：67_cast 收回借用時改還原成祕境對話 */
          n.onTalk = n.ferTalk = () => { const f = S().flags, first = !f.hik_kappa, say = (t) => ({ who: 'kappa_elder', text: t }), rnd = a => a[Math.floor(Math.random() * a.length)];
            const open = () => { f.hik_kappa = 1; G.SAVE.markDirty(); W.open(n, 'hikyo'); };
            const L = first ? [say('人類的劍士？時雨那丫頭說你會來。'), say('山裡有幾處地方，人走不到——雪原、樹海、出雲的神域、天上的浮島。河童叫它們「祕境」。'), say('水路只有河童知道。要去的話，河童帶路。')]
              : [say(rnd(['又想去祕境？河童的皿今天很亮，帶路沒問題。', '祕境裡的東西不講理。打不贏就回來，河童不笑你。', '要哪一處？河童記得每一條水路。']))];
            G.DLG.start(L.concat([{ choice: [{ label: '帶我去祕境', then: [{ do: open }] }, { label: '祕境是什麼地方', then: [say('每處祕境有好幾層，最深處住著那裡的首領，中途也有守路的傢伙。'), say('越難的走法，敵人越強，帶回來的東西也越好。Lv 40 以上河童才放心帶你去。')] }, { label: '走了', then: [] }] }])); }; } } catch (e) {} }; })();
  /* ---------- 合戰本體（由 22_event 進場時呼叫） ---------- */
  W.battle = function (w, h) {
    if (w.tk && G.TK && G.TK.KZ) { w.mode = 'home'; return G.TK.KZ.start(w, h); }   /* 天下爭霸的仗（430／431） */
    if (w.mode === 'home' || w.mode === 'hold') { if (G.KASSEN) { w.mode = 'home'; const k = G.KASSEN.start(w, h); if (k) return k; } return null; }
    const SC = G.SC, d = SC.def, lv = G.BAL ? Math.round(lvH() * G.BAL.wmul(w.diff)) : lvH() + w.diff.off, i = w.diff.i,   /* r3.472.0：等級倍率 */ mode = MODE.find(m => m[0] === w.mode);
    const c = { n: mode[1], k: 'war', lv, t: 0, war: 1 }; G.EV.cur = c;
    SC.lock.east = SC.lock.west = '合戰中，無法離開'; SC.auto = false;
    const army = ARMY.concat(h.foesOf(d)), lead = LEAD.filter(h.has);
    const end = ok => { delete SC.lock.east; delete SC.lock.west; delete S().war; G.SAVE.markDirty();
      if (ok) { h.reward(c, 3 * (1 + i * 0.7), Math.min(4, 1 + i), 1 + i * 2); h.finish(c, mode[1] + '　勝利', DIFF[i].n + '・妖玉 +' + (1 + i * 2)); } else h.fail(c, '出口已解除'); };
    G.UI.banner('合戰　' + mode[1], DIFF[i].n + '・敵人 Lv ' + lv);
    if (w.mode === 'wipe') { h.waves(c, [[army, 6], [army, 7], [army, 8], [army, 9], [army, 5, { elite: lead[0] || army[0], ek: 8 }]], () => end(true)); c.obj = () => '殲滅戰（第 ' + (c.wi + 1) + '／5 波）'; }
    else if (w.mode === 'hold') { const p = h.spot(0, 40, d.w / 2, (SC.y0 + SC.y1) / 2); c.flag = { x: p[0], y: p[1] }; c.T = 7200; c.out = 0;
      G.NPC.push(Object.assign({ prop: 1, k: 'sign_village_idle', x: p[0], y: p[1], face: 1, alpha: 0, glow: 1 })); G.EV.props.push(G.NPC[G.NPC.length - 1]);
      h.load(army).then(() => { c.spawned = 1; });
      c.step = () => { c.T--; const far = Math.hypot(G.H.x - c.flag.x, (G.H.y - c.flag.y) * 1.5) > 170; if (!far || c.T < 7200 - 1500) c.reached = 1; c.out = far && c.reached ? c.out + 1 : 0;   // 先走到陣旗（最多 25 秒寬限）才開始算
        if (c.out > 480) return end(false); if (c.spawned && c.T % 300 === 0 && h.alive() < 10) h.wave(c, army, 3, { cx: c.flag.x, cy: c.flag.y, r0: 260, r1: 380 });
        if (c.T <= 0) end(true); };
      c.obj = () => '守城戰：守住陣旗 ' + Math.ceil(c.T / 60) + ' 秒' + (c.out > 60 ? '（離太遠！' + Math.ceil((480 - c.out) / 60) + '）' : ''); }
    else { c.T = 9000; h.load(army.concat(lead)).then(() => { if (G.EV.cur !== c) return; h.wave(c, army, 6, { elite: lead[0] || army[0], ek: 9 }); c.spawned = 1; });
      c.step = () => { c.T--; if (c.spawned && c.bossE && c.bossE.st === 'dead') return end(true); if (c.T <= 0) end(false); };
      c.obj = () => '限時討伐：打倒大將（剩 ' + Math.ceil(c.T / 60) + ' 秒）'; }
    return c;
  };
})();
