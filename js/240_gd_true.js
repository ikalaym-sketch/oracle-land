/* ==========================================================================
 * 檔案    : js/240_gd_true.js
 * 版本    : r3.713.0  (2026-12-12)　報告收尾：開場先提失蹤、田埂、狐嫁停頓、筆跡伏筆、立約殿與尾聲精簡、城戰喘息、心結兩套門檻、外傳接回主線、守島碑、旅途日誌、雪與道滿等重逢後才在場
 * 舊版    : r3.387.0  (2026-12-04)　新增：真結局前先玩了外傳的存檔，看完真結局後，神社多一段「雪與道滿：外傳的事」（補上當時沒出現的雪、道滿台詞）
 * 說明    : 外傳在第七章結束就開放（225），那時雪、道滿還沒回來，劇情裡他們的台詞由小雪、白丸代替。
 *           ・在真結局前碰過外傳（gd_open）＝記 gd_preTrue；碰過對馬・壹岐篇＝記 ts_preTrue。
 *           ・看完真結局後回神社：小雪旁邊出現「雪與道滿：外傳的事」／「雪與道滿：島上的事」，依當時走到的進度，補說雪、道滿的台詞（各看一次）。
 *           ・小雪的「聊聊外傳的事」「聊聊島上的事」照原設計保留；真結局後，裡面標〔真〕的雪、道滿句子本來就會一起出現。
 * 旗標    : gd_preTrue、ts_preTrue、gd_truek、ts_truek
 * 依賴    : 225_gaiden、231_gaiden2、237_ts_story（旗標）、52_hub（神社標記）
 * ========================================================================== */
'use strict';
(function () {
  const F = () => G.SAVE.data.flags, SC = G.SC, say = (who, text) => ({ who, text }), nar = t => ({ who: '', text: t });
  const gdTrue = () => !!((F().endSeen_true || F().ending === 'true') && F().ng2_done);   /* r3.713.0：雪與道滿要等「雪的歸來」之後才在場 */
  const 雪 = t => say('雪', t), 道 = t => say('道滿', t);
  /* 依進度補說（只列走到的段落） */
  const GD = [
    [() => F().gd_open, [雪('小雪都跟我說了。異國的船……那時候港口那股氣，很冷。不是妖，也不是神社認得的東西。'), 道('從海的另一頭來的。很遠、很老的東西。'), 雪('沒有恨、沒有餓……只是冷。')]],
    [() => F().gd_port, [道('那些怪物在翻有靈氣的地方？讓牠們來。三百年來想動神社的東西，我都見過了。')]],
    [() => F().gd_leyline_start, [雪('靈脈的位置，神社有記錄。各地的頭目……守過的地方，靈脈最濃。'), 道('（不看人）拿別人的命去換一個人……我做過一樣的事。那個術士，不會回頭的。'), 雪('（輕聲）……你也回頭了啊。')]],
    [() => F().gd_brother_back, [雪('那個叫阿斯蒙德的人……他在想著一個人。很久了。比我等道滿的時間還久。'), 道('……別拿我比。')]],
    [() => F().gd_end, [雪('莉莉安是女神，還讓小雪梳過頭髮？（輕笑）她一定很喜歡。'), 道('三百年等一個人，我懂。……但那個術士用錯了方法。'), 雪('你也是。'), 道('……我知道。'), 雪('下次芙蕾雅大人來，小雪說要做三個飯糰。……那就做四個。一個給她，一個給她的貓。')]]];
  const TS = [
    [() => F().ts_end, [雪('守島的人……小雪說要在神社立一塊碑，不寫名字。'), 雪('守過的人，都不該被忘記。'), 道('……碑，我來刻。'), 道('（停了一下）字刻深一點。這種東西，要放很久。')]]];
  function lines(L, open) { const out = [nar(open)]; for (const [ok, l] of L) if (ok()) out.push(...l); return out.length > 1 ? out : null; }
  /* 真結局前碰過外傳＝記下來（之後才補台詞） */
  setInterval(() => { try { const f = F(); if (!f || gdTrue()) return; if (f.gd_open && !f.gd_preTrue) { f.gd_preTrue = 1; G.SAVE.markDirty(); } if (f.ts_open && !f.ts_preTrue) { f.ts_preTrue = 1; G.SAVE.markDirty(); } } catch (x) {} }, 2000);
  /* 神社：小雪旁的補述標記 */
  const MK = [['gdtruek', '雪與道滿：外傳的事', 'gd_preTrue', 'gd_truek', () => lines(GD, '（雪和道滿聽小雪說了外傳的事。）'), -110, 95],
    ['tstruek', '雪與道滿：島上的事', 'ts_preTrue', 'ts_truek', () => lines(TS, '（雪和道滿聽小雪說了對馬、壹岐的事。）'), 120, 85]];
  setInterval(() => { try { const H = G.HUB; if (!H || !H.marks || SC.id !== 'hub_shrine' || SC.trans) return; const f = F(), n = SC.def.nodes && SC.def.nodes.xue_stand || SC.def.start;
      for (const [id, label, pre, done, get, dx, dy] of MK) { const want = gdTrue() && f[pre] && !f[done] && !!get(), has = H.marks.some(m => m.id === id);
        if (!want) { if (has) H.marks = H.marks.filter(m => m.id !== id); continue; } if (has) continue;
        const p = (SC.snap && SC.snap(n[0] + dx, n[1] + dy, 'walk', 120)) || [n[0] + dx, n[1] + dy]; H.marks.push({ id, x: p[0], y: p[1], label, kind: 'talk', main: false, run: () => { const l = get(); if (l) G.DLG.start(l, () => { F()[done] = 1; G.SAVE.markDirty(); }); } }); } } catch (x) {} }, 1000);
  G.GDTRUE = { GD, TS, lines };
})();
