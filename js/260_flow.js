/* ==========================================================================
 * 檔案    : js/260_flow.js
 * 版本    : r3.861.0  (2026-12-29)　新鏡頭用到全部地圖（第 2～12 章、探索、任務、副本、外傳、守護之龍、終章；城鎮用等比例縮小）；橋的前排欄杆會遮住人、不能站在欄杆上；地面斜線不再有鋸齒、地圖兩端不再有對稱花紋；59 張地圖改名
 * 舊版    : r3.858.0  (2026-12-28)　第 11 章照新順序（分藥、送亡魂、小雪失蹤、後山遺物、下黃泉）；漲潮重做、避潮台用得到；奪回兩岸城改 8 波；潮汐祭重做；同一張圖一次只打一件；說話與打鬥的人原地交接、同一人不再站兩個；普攻漏傷害補回；轉生後外傳不再直接開
 * 舊版    : r3.787.0  (2026-12-17)　劇情夜晚自動夜色；下一步提示不再在劇情換圖時亂跳；任務人物一定有身體（含仙鶴、傘妖、無名武士）；野外任務人物不再因附近有怪而消失；路人索引缺漏自動補
 * 舊版    : r3.786.0  (2026-12-17)　下一步前往：劇情自己在換圖（行旅卡片、過場）時不問；問了還沒選人就被帶過去 → 收掉選項
 * 舊版    : r3.767.0  (2026-12-16)　祈願、任務傳送回兩岸城統一落在城南出入口（走不到就移到最近能走的地方）；合戰結束照舊在時雨旁邊
 * 舊版    : r3.413.0  (2026-12-01)　第三章月夜稻田打完補收尾：假新娘變回紙人；揭穿路線在此拿到半張符，跟隨路線不重複；任務步驟可加 outro 台詞
 * 說明    : 一、任務步驟完成後，下一步在別張圖，而且目前不在該章的地圖上（夜間／外出地圖、祕境、兩岸城、合戰）：
 *               對話框「（下一步：…）」＋「前往〇〇（地名）／先留下」；選前往直接送到下一步的位置旁。章節地圖之間照舊自己走過去。
 *           二、HUB.goCityAt(kind)：'shigure'＝傳送役・時雨旁邊（合戰結束）；其他＝城南出入口（r3.767.0 起，原本往神社出入口右側）。落點走不到就移到最近能走的地方。
 *           三、步驟可加 outro（台詞），該步完成後先播（例：c3_m3 月夜稻田打完，假新娘變回紙人）。
 * 依賴    : 53_quest（Q.cur、next → G.QFLOW）、52_hub／65_maps（chOf、goCity、SC.enter 的城南落點 keep）、24_nav（回兩岸城）、93_kassen（結算回城）
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, H = G.H, Q = G.QST, HUB = G.HUB; if (!Q || !HUB) return;
  const nar = t => ({ who: '', text: t });
  const nm = id => (G.D.scenes[id] || {}).name || id;
  /* ---------- 二、回城落點 ---------- */
  let after = null;
  const SOUTH_AT = () => [812, 860];   /* r3.767.0：祈願、任務傳送回城一律落在城南出入口（原本宮門右下，城的外觀換了會卡在房子裡）；合戰結束照舊在時雨旁邊 */
  HUB.goCityAt = kind => { after = kind === 'shigure' ? 'shigure' : 'south'; SC.trans = { t: 0, to: 'hub_city', at: kind === 'shigure' ? [175, 652] : SOUTH_AT(), keep: 1 }; };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0(id); if (id === 'hub_city' && after) { const k = after; after = null;
      const fix = n => { if (SC.id !== 'hub_city') return; let p = null; if (k === 'shigure') { const o = (G.NPC || []).find(q => q && q.name && /時雨/.test(q.name)); if (o) p = [o.x + 75, o.y + 6]; else if (n < 15) return G.STORY.later(10, () => fix(n + 1)); }
        if (!p && k !== 'shigure') return; if (!p) p = SOUTH_AT(); const q = SC.snap ? SC.snap(p[0], p[1], 'walk', 120) : null; if (q) p = q; H.x = p[0]; H.y = p[1]; };
      G.STORY.later(8, () => fix(0)); if (k === 'south') G.STORY.later(4, () => { if (SC.id === 'hub_city' && SC.snap && !SC.walkable(H.x, H.y)) { const q = SC.snap(H.x, H.y, 'walk', 160); if (q) { H.x = q[0]; H.y = q[1]; } } }); }
    return r; };
  /* ---------- 一、下一步直接前往 ---------- */
  function target(step) { const d = G.D.scenes[step.map]; if (!d) return null; const n = d.nodes || {}; let p = step.at ? (Array.isArray(step.at) ? step.at : n[step.at]) : null; p = p || n.center || d.start || [d.w / 2, d.h * 0.66];
    return [p[0] + (step.dx || 0) - 90, p[1] + (step.dy || 0) + 10]; }
  const sameCh = (a, b) => { try { const ca = HUB.chOf(a), cb = HUB.chOf(b); return !!ca && ca === cb && !/^(Q_|X_|WAR_|T_)/.test(a); } catch (x) { return false; } };
  let pend = null;
  G.QFLOW = function (q) { const st = Q.cur(q.id), pv = q.steps[q.steps.indexOf(st) - 1]; if (pv && pv.outro) G.STORY.later(20, () => G.DLG.start(typeof pv.outro === 'function' ? pv.outro() : pv.outro));   /* r3.413.0：步驟收尾台詞（outro） */ if (!st || !st.map || st.map === SC.id || !G.D.scenes[st.map]) return; if (sameCh(SC.id, st.map)) return; pend = { q, st, t: G.t }; G.STORY.later(pv && pv.outro ? 45 : 30, ask); };
  function ask() { const p = pend; if (!p) return; if (Q.cur(p.q.id) !== p.st || SC.id === p.st.map) { pend = null; return; }
    if (G.DLG.active() || SC.trans || HUB.card || G.STORY.cut || (G.MENU && G.MENU.open) || (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done)) {   /* r3.786.0：劇情自己在換圖（行旅卡片 HUB.card、過場）時不問 */ if (G.t - p.t < 60 * 60) G.STORY.later(30, ask); else pend = null; return; }
    pend = null; const to = p.st.map, at = target(p.st), txt = p.st.text || p.q.title;
    G.DLG.start([nar('（下一步：' + txt + '）'), { choice: [{ label: '前往' + nm(to), then: [{ do: () => { if (Q.cur(p.q.id) !== p.st || SC.id === to) return; if (to === 'hub_city') HUB.goCityAt('south'); else SC.trans = { t: 0, to, at, keep: 1 };   /* 回兩岸城一律落在城南出入口 */ } }] }, { label: '先留下', then: [] }] }]); shown = { list: G.DLG.list, to }; }
  /* r3.786.0：問完還沒選、人已經被劇情帶到那張圖（或換到別張）→ 收掉這個選項，不會「到了後山還問要不要去後山」 */
  let shown = null; { const e1 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = e1(id); if (shown) { if (G.DLG.list === shown.list) { G.DLG.list = null; G.DLG.choice = null; } shown = null; } return r; }; }
  G.FLOW = { ask, target };
})();
