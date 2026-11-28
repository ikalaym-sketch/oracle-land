/* ==========================================================================
 * 神諭之地 重製版 — 70_ending.js
 * Version : r3.242.1  (2026-11-28)　r3.242.1：打碎寶珠的結局圖改成「雨後天亮」＋「神社櫻花」（原本的暴雨圖看起來像大家都被打敗）
 * 舊版    : r3.242.0  (2026-11-28)　r3.242.0：結局圖每張加一句旁白；選「打碎寶珠」用自己的圖組（暴雨→雨停）與標題「雨停之後」
 * 舊版    : r3.32.0  (2026-11-17)　r3.32.0：等 09_main 載入完成才掛勾（修正偶發錯誤）
 * 舊版    : r3.31.0  (2026-11-17)
 * 變更    : r3.31.0 新增。結局畫面。
 *           ・第 12 章結局台詞播完 → 依結局（真／暴雨／無名）播放結局圖（a/end/*.webp：真 3 張、暴雨 2 張、無名 2 張），每張約 6 秒淡入淡出；
 *             接著捲動名單。點畫面＝下一張／加速名單。
 *           ・名單播完回神社，可以繼續玩（章末回神社的結局後日談會照常播放）。不再跳出舊的「第一章結束」畫面。
 *           ・存檔：flags.endSeen_<結局>、flags.gameClear。
 * 注意    : 09_main 在本檔之後載入，掛勾延到 setTimeout(0)。
 * 依賴    : 09_main（G.MAIN.end、G.step、G.render）、54_story_c（flags.ending）、01_assets（G.ASSET.img）。
 * ========================================================================== */
'use strict';
(function () {
  const ctx = G.ctx, F = () => G.SAVE.data.flags;
  const SET = { true: ['true_01', 'true_02', 'true_03'], storm: ['storm_01', 'storm_02'], nameless: ['nameless_01', 'nameless_02'] };
  const TITLE = { true: '真結局・第三條路', storm: '結局・暴雨歸來', nameless: '結局・無名的守護者' };
  /* r3.242.0：每張結局圖加一句旁白；選「打碎寶珠」改用自己的圖組與標題 */
  const SETB = ['nameless_01', 'true_02'], CAP = { true_01: '大禍津日倒下的那天，人、妖、神，站在同一片天空下。', true_02: '神社的櫻花開了。這一次，守珠巫女不是一個人。', true_03: '祭典的夜裡，大家坐在一起吃飯——就像出發前說好的那樣。',
    storm_01: '封印守住了。可是雨，一直沒有停。', storm_02: '他回到神社。門口的燈還亮著，卻沒有人應門。', nameless_01: '天亮了。大家都回到了自己的地方。', nameless_02: '日子一天天過去。神社裡，有一位大家叫不出名字的守護者。' },
    CAPB = { nameless_01: '寶珠碎成光點，散進了天地。雨下了七天，第八天早上，雲裂開了。', true_02: '雨停了。這一次，沒有人被忘記。' };
  const CRED = ['神諭之地', '', '— 劇情 —', '蒼真・小雪・白丸', '颯・葛葉・茨木童子・汐音', '源賴光・建御雷・役小角', '', '— 守護這片土地的妖怪們 —', '鎌鼬・河童・九尾・雷獸', '須佐之男・長壁姬・酒吞童子・綿津見', '', '— 以及所有記得名字的人 —', '', '感謝遊玩'];
  const SL = 360, FD = 60;   // 每張 6 秒、淡入淡出各 1 秒
  const E = G.ENDING = { on: false, k: null, i: 0, t: 0, ph: 'img', cy: 0 };
  const key = n => 'end_' + n;
  function play(k) { k = SET[k] ? k : 'nameless'; Object.assign(E, { on: true, k, i: 0, t: 0, ph: 'img', cy: 0, set: F().endBreak ? SETB : SET[k], cap: F().endBreak ? CAPB : CAP, title: F().endBreak ? '結局・雨停之後' : TITLE[k] }); G.mode = 'ending'; G.DLG.list = null; G.MENU.open = false;
    for (const n of E.set) if (!G.IMG[key(n)]) G.ASSET.img(key(n), 'a/end/' + n + '.webp?v=' + G.VER); }
  function finish() { const k = E.k; E.on = false; F()['endSeen_' + k] = 1; F().gameClear = 1; G.SAVE.markDirty(); G.SAVE.flush();
    G.mode = 'play'; G.playT = 0; G.SC.trans = { t: 0, to: 'hub_shrine' }; G.UI.banner('旅途仍在繼續', '可以回到各地，或挑戰後山的試煉'); }
  function next() { if (!E.on) return; if (E.ph === 'img') { if (E.t < FD) { E.t = FD; return; } E.i++; E.t = 0; if (E.i >= E.set.length) { E.ph = 'cred'; E.t = 0; } } else E.t += 240; }
  E.play = play; E.next = next;
  /* 原本的結束畫面只留給沒有結局的情況 */
  function install() {   // 09_main 最後才載入，所以等全部腳本載完再掛
  const end0 = G.MAIN.end.bind(G.MAIN); G.MAIN.end = function () { const k = F().ending; if (k && SET[k]) return play(k); return end0(); };
  const st0 = G.step; G.step = function () { if (G.mode !== 'ending') return st0(); G.UI.step(); E.t++;
    if (E.ph === 'img' && E.t >= SL) { E.i++; E.t = 0; if (E.i >= E.set.length) { E.ph = 'cred'; E.t = 0; } }
    else if (E.ph === 'cred' && E.t > CRED.length * 46 + G.LH + 120) finish(); };
  const rd0 = G.render; G.render = function () { if (G.mode !== 'ending') return rd0(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, G.LW, G.LH);
    if (E.ph === 'img') { const n = E.set[E.i], im = G.IMG[key(n)], a = Math.min(1, E.t / FD, (SL - E.t) / FD);
      if (im && im.width) { const s = Math.max(G.LW / im.width, G.LH / im.height) * (1 + E.t / SL * 0.04), w = im.width * s, h = im.height * s;   // 緩慢推近
        ctx.globalAlpha = Math.max(0, a); ctx.drawImage(im, (G.LW - w) / 2, (G.LH - h) / 2, w, h); ctx.globalAlpha = 1; }
      { const ta = Math.max(0, Math.min(1, (E.t - 40) / 40, (SL - E.t) / FD)); ctx.globalAlpha = ta; const g = ctx.createLinearGradient(0, G.LH * 0.62, 0, G.LH); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.78)'); ctx.fillStyle = g; ctx.fillRect(0, G.LH * 0.62, G.LW, G.LH * 0.38);
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 12; const cp = E.cap && E.cap[n]; if (cp) G.txt(cp, G.LW / 2, G.LH - (E.i === 0 ? 86 : 50) - G.SAFE.b, 15, '#f3e7c8', 'center', G.FONT_S, 700);
        if (E.i === 0) G.txt(E.title || TITLE[E.k], G.LW / 2, G.LH - 46 - G.SAFE.b, 24, '#f3e7c8', 'center', G.FONT_S, 900); ctx.restore(); ctx.globalAlpha = 1; } }
    else { const y0 = G.LH + 30 - E.t * 0.9; CRED.forEach((l, i) => { const y = y0 + i * 46; if (y < -40 || y > G.LH + 40) return; const big = i === 0 || i === CRED.length - 1;
        G.txt(l, G.LW / 2, y, big ? 30 : 16, /^—/.test(l) ? G.C.gold : '#f3e7c8', 'center', G.FONT_S, big ? 900 : 700); }); }
    G.txt('點一下：下一張', G.LW - 14 - G.SAFE.r, G.LH - 14 - G.SAFE.b, 10, 'rgba(243,231,200,.45)', 'right', G.FONT, 600); };
  }
  (function wait() { if (G.MAIN && G.step && G.render) install(); else setTimeout(wait, 20); })();   /* r3.32.0：09_main 可能還沒下載完，等它載入再掛（原本 setTimeout(0) 偶爾太早） */
  window.addEventListener('pointerdown', () => { if (G.mode === 'ending') next(); });
  window.addEventListener('keydown', e => { if (G.mode === 'ending' && (e.key === ' ' || e.key === 'Enter')) next(); });
})();
