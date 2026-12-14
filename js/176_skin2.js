/* ============================================================
 * 檔名    : 176_skin2.js
 * 版本    : r3.749.0  (2026-12-14)　原本三套外觀（斯特恩、蒙特、拉薩姆）可由測試頁「外觀全部解鎖」打開（旗標 sk_old3）；所有外觀畫面身高統一 1.12
 * 舊版    : r3.508.2  (2026-12-06)　原本三個外觀只在測試全部解鎖時出現；新外觀未取得不顯示取得方式
 * 舊版    : r3.435.0  (2026-12-05)　外觀跑步／跳躍格高度校到主角比例（原本跑起來縮一截）、跑步一輪長度對齊主角
 * 舊版    : r3.433.0  (2026-12-05)　外觀清單：狀態改逐列判斷（原本全部顯示使用中）、未解鎖列顯示取得方式
 * 舊版    : r3.424.0  (2026-12-05)　外觀可各自設解鎖條件（IDS[id].lock／how）；新動作包（idle～cast_2h 標準 32 段）的招式改對到同類動作
 * 舊版    : r3.271.0  (2026-11-30)　蒙特、拉薩姆換成修整後的新圖（舊圖移除）；新圖各動作站立身高一致（約 182），同樣以腳底定位點對齊
 * 舊版    : r3.255.0  (2026-11-28)　r3.255.0：新增外觀「拉薩姆」（通關後開放，只換外觀）
 * 舊版    : r3.249.0  (2026-11-29)　r3.249.0：殘影、分身（身法分身、誘敵分身、秘傳分身、風神／月上剪影）也換成選擇的外觀
 * 舊版    : r3.248.0  (2026-11-29)　r3.248.0：新增。外觀「斯特恩」「蒙特」（只換外觀，招式／特效／判定照目前武器）
 * 內容    : ・角色 › 職業 清單（里歐上面）多兩格；任一難度通關一次後解鎖（同里歐）。右側：預覽＋「換此外觀」。
 *           ・選用後任何武器都顯示這個外觀；職業不變。換回其他職業外觀／開里歐＝自動關掉。
 *           ・圖集 a/p/sk_sterne、sk_mont（原圖 0.75 倍、腳底定位點對齊）；refH＝站立身高；畫出來站立身高＝主角實際身高（HERO_H×0.87，實測主角待機頭頂），所有動作同一倍率，不逐格縮放。
 *           ・動作對應：待機／走／跑；普攻 1～3 段＝attack_1～3；招式依類型（突進類＝attack_3、範圍揮掃＝attack_2、架式／施放＝cast、射擊＝attack_1）；
 *             受擊＝hurt；閃身＝jump_start；空中＝air；對話中站著＝talk。動作長度跟著招式本身時間播完（不改招式節奏）。
 * 依賴    : 03_actors（drawHero）、12_anim（G.ANIM）、16_growth（GROW.jd／setSkin／portrait）、08_menu（M.PAGE['職業']）、145_leon（職業頁包裝）。
 * ============================================================ */
(function () {
  'use strict';
  const ctx = G.ctx, H = G.H, SC = G.SC, A = G.ANIM, TK = 1000 / 60, M = G.MENU, GR = G.GROW;
  if (!GR || !M) return;
  const IDS = { sterne: { n: '斯特恩', key: 'sk_sterne', fac: '長劍', desc: '紅披風的劍士。換上後，任何武器都會顯示這個外觀（招式與特效不變）。' },
    mont: { n: '蒙特', key: 'sk_mont', fac: '龍首槍', desc: '白毛披肩的槍兵。換上後，任何武器都會顯示這個外觀（招式與特效不變）。' },
    ramza: { n: '拉薩姆', key: 'sk_ramza', fac: '細劍', desc: '藍衣白披風的劍士。換上後，任何武器都會顯示這個外觀（招式與特效不變）。' } };
  const F = () => G.SAVE.data.flags || {};
  let clT = -1e9, clV = false;
  const unlocked = () => { if (Math.abs(G.t - clT) >= 120) { clT = G.t; const f = F(); clV = !!f.gameClear || Object.keys(f).some(k => /^clear_/.test(k) && f[k]); } return clV || !!F().leonOpen || !!(G.CHEAT && G.CHEAT.on.unlock); };
  const testOn = () => !!(G.CHEAT && G.CHEAT.on && G.CHEAT.on.unlock) || !!F().sk_old3;   /* r3.749.0：測試頁「外觀全部解鎖」也打開原本三套（存檔旗標 sk_old3） */   /* r3.508.2：原本三個外觀（斯特恩／蒙特／拉薩姆）只在測試的「全部解鎖」開啟時出現 */
  const okId = id => IDS[id] && (IDS[id].lock ? (IDS[id].lock() || testOn()) : testOn());
  const listed = id => IDS[id] && (IDS[id].lock ? true : testOn());   /* 新外觀一直列出（未取得只顯示？？？）；原本三個不在清單 */
  void unlocked;   /* r3.424.0：外觀各自的解鎖條件 */
  const cur = () => { const s = GR.jd().skin; return IDS[s] ? s : null; };
  const leonOn = () => !!(G.LEON && G.LEON.on && G.LEON.on());
  /* r3.435.0：外觀動作包的跑步／跳躍格常比待機小一截（蒙特、拉薩姆約 7 成、斯特恩 76%、新外觀 9 成）→ 載入時把高度校到主角的比例；跑步一輪長度也對齊主角（約 0.88 秒） */
  const RT = { run: 0.96, air: 0.92, jump_start: 0.92, land: 0.92, walk: 1.0 };
  function norm(u) { if (!u || u._norm || !u.act || !u.act.idle) return; u._norm = 1; const avg = c => { const L = c.f.map(f => f[3] * (f[8] || 1)); return L.reduce((a, b) => a + b, 0) / L.length; }, h0 = avg(u.act.idle);
    for (const k in RT) { const c = u.act[k]; if (!c || !c.f.length) continue; const r = avg(c) / h0; if (r < RT[k] * 0.97) { const m = RT[k] / r; for (const f of c.f) f[8] = (f[8] || 1) * m; } }
    const rc = u.act.run; if (rc) { const T = rc.f.reduce((a, f) => a + f[6], 0), want = 880; if (T < want * 0.8 || T > want * 1.25) { const m = want / T; for (const f of rc.f) f[6] *= m; } } }
  const unit = id => { const k = IDS[id].key, u = A.get(k); if (!u) A.load(k).catch(() => {}); else norm(u); return u; };
  const on = () => { const id = cur(); return id && okId(id) && !leonOn() ? unit(id) : null; };

  /* ---------- 動作對應 ---------- */
  const B3 = /^(dash|charge|behind|blink|leap|line|pierce|back|side|cross|lunge|thrust)$/, B2 = /^(spin|sweep|multi|frenzy|orbit|wave|storm|turn|nova|tenchi)$/,
    BC = /^(stance|buff|zone|seal|rain|thunder|trap|mark|qi|sun|hold|pull|bomb|shard|sk|summon)$/;
  function clipOf(u) { const a = H.act, ac = u.act;
    if ((H.hop || 0) > 2) return [ac.air, H.ms, 0];
    if (a) { const k = a.kind, dur = Math.max(1, a.T * TK), t = H.t * TK;
      if (k === 'hurt') return [ac.hurt, t, dur];
      if (k === 'dodge') return [ac.dodge || ac.jump_start, t, dur];
      if (k === 'dash') return [ac.run, H.t * TK, 0];
      if (k === 'atk') return [ac['attack_' + ((((H.combo || 0) % 3) + 3) % 3 + 1)] || ac.attack_1, t, dur];
      const b = typeof a.beh === 'string' ? a.beh : '', wid = G.WPN.curId();
      const STD = !!ac.cast_1h, shot = b === 'shot' || b === 'throw' || wid === 'teppo' || wid === 'yumi';   /* r3.424.0：新動作包（有 cast_1h）用標準動作 */
      const r = STD ? (k === 'ult' ? ac.cast_2h : shot ? ac.cast_1h : /^(dash|leap|line|lunge|blink|behind|side|cross|back)$/.test(b) ? ac.dash_attack : /^(thrust|pierce)$/.test(b) ? ac.thrust : /^(spin|sweep|turn|nova|orbit|tenchi)$/.test(b) ? ac.sweep
          : /^(multi|frenzy|storm|wave)$/.test(b) ? ac.multi : /^(charge)$/.test(b) ? ac.release : /^(stance|hold)$/.test(b) ? ac.guard : BC.test(b) ? ac.cast : ac.attack_2) || ac.attack_1
        : B3.test(b) ? ac.attack_3 : B2.test(b) ? ac.attack_2 : BC.test(b) ? ac.cast : shot ? ac.attack_1 : k === 'ult' ? ac.attack_3 : ac.attack_1;
      if (a.beh && a.T * TK > A.dur(r) * 1.4) return [r, t % A.dur(r), 0];   /* 長時間招式：原速播完一輪後停在原地循環 */
      return [r, t, dur]; }
    if (H.recov > 0 && H._skLast) return H._skLast;
    if (H.st === 'walk') return [H.run ? ac.run : ac.walk, H.ms, 0];
    if (G.DLG && G.DLG.active && G.DLG.active()) return [ac.talk, H.ms, 0];
    return [ac.idle, H.ms, 0]; }

  function shadow(x, y, w) { ctx.fillStyle = 'rgba(30,20,10,.32)'; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.32, 0, 0, 6.283); ctx.fill(); }
  /* 主角原本的圖：頭頂實際約在 HERO_H 的 0.87（打刀 54／長槍 56／野太刀 57，HERO_H 64）；新外觀站立身高對齊到同一高度 */
  const HK = 0.87;
  const dh0 = G.drawHero;
  G.drawHero = function () { const u = on(); if (!u) return dh0.apply(this, arguments);
    const s = SC.depth(H.y), c = clipOf(u), r = c[0] || u.act.idle, fr = A.frameAt(r, c[1], c[2] || undefined);
    if (H.act) H._skLast = [r, r.loop ? c[1] : 1e9, 0];
    const bob = !H.act && H.st === 'walk' && !H.run ? Math.abs(Math.sin(H.ms / 200 * Math.PI)) * 2.2 * s : 0, blink = H.inv > 0 && H.st === 'hurt' && (G.t >> 2) % 2;
    shadow(H.x, H.y, 15 * s);
    A.draw(u, fr, H.x, H.y - (H.hop || 0) - bob, G.HERO_H * s / (u.refH || 130) * HK, H.face < 0, blink ? 0.45 : 1); };
  /* 殘影／分身用的主角圖（有的話也換） */
  /* 殘影／分身／剪影用：pose()＝此刻的外觀格；pose(主角動作名, 進度 0～1)＝指定動作（普攻 1／2 段→attack_1／2，其他→attack_3）。k＝畫面倍率（乘 HERO_H×深度） */
  function pose(clip, q) { const u = on(); if (!u) return null; let fr;
    if (clip) { const r = /normal_1$/.test(clip) ? u.act.attack_1 : /normal_2$/.test(clip) ? u.act.attack_2 : u.act.attack_3, n = r.f.length; fr = r.f[Math.max(0, Math.min(n - 1, Math.round((q === undefined || q === null ? 0.55 : q) * (n - 1))))]; }
    else { const c = clipOf(u); fr = A.frameAt(c[0] || u.act.idle, c[1], c[2] || undefined); }
    return { u, fr, k: HK / (u.refH || 130) }; }
  G.SKIN2 = { on, cur, IDS, pose, okId };
  /* 殘影（G.FX ghost）、誘敵分身（58）都走 G.LEON.ghost：有選外觀時回傳外觀的格 */
  if (G.LEON && G.LEON.ghost) { const lg0 = G.LEON.ghost; G.LEON.ghost = function (f) { const p = pose(); if (p) return { u: p.u, fr: p.fr, k: G.HERO_H * SC.depth(f ? f.y : H.y) * p.k, flip: (f ? f.face : H.face) < 0 }; return lg0.apply(this, arguments); }; }

  /* ---------- 頭像：沒有專屬頭像，用主角原本的 ---------- */
  const pt0 = GR.portrait; GR.portrait = function () { if (cur()) { if (G.IMG.face_soma0) G.IMG.face_soma = G.IMG.face_soma0; return; } return pt0.apply(this, arguments); };
  /* 換外觀：選這兩個時不去下載職業外觀圖；開里歐時關掉 */
  const ss0 = GR.setSkin; GR.setSkin = function (id) { const r = ss0.apply(this, arguments); if (IDS[id]) { unit(id); G.UI.toast('外觀：' + IDS[id].n); } return r; };

  /* ---------- 選單：角色 › 職業 清單（里歐上面兩格） ---------- */
  const T = (s, x, y, sz, c, al, w) => G.txt(s, x, y, sz, c || G.C.ink, al || 'left', G.FONT, w || 600);
  function panel(id, x, y, w, h) { const U = M.ui, C = G.C, d = IDS[id]; ctx.fillStyle = '#16100f'; ctx.fillRect(x, y, w, h); U.box(x, y, w, h); U.hit(x, y, w, h, () => {});
    if (!okId(id)) { T('？？？', x + w / 2, y + h * 0.35, 18, C.gold, 'center', 900); T('尚未取得', x + w / 2, y + h * 0.35 + 34, 12, C.sub, 'center'); return; }
    let yy = y + 20; T(d.n + '（外觀）', x + 14, yy, 16, C.gold, 'left', 900);
    const used = cur() === id && !leonOn(), bw = Math.round(104 * Math.max(1, G.FS()));
    U.button(x + w - bw - 10, yy - 12, bw, 26, used ? '外觀使用中' : '換此外觀', used ? null : () => { if (leonOn() && G.LEON.setOn) G.LEON.setOn(0); GR.setSkin(id); }, used ? 'main' : '');
    yy += 24; ctx.font = `600 ${11 * G.FS()}px ${G.FONT}`; for (const l of G.wrap(d.desc, w - 28)) { T(l, x + 14, yy, 11, C.ink, 'left', 600); yy += 17 * G.FS(); }
    if (used) { yy += 4; U.button(x + 14, yy, bw + 20, 26, '換回原本外觀', () => GR.setSkin('samurai'), ''); yy += 34; }
    /* 預覽：待機＋三段普攻輪播 */
    const u = unit(id), py = y + h - 16, ph = Math.min(h - (yy - y) - 30, 170); if (!u || ph < 60) { if (!u) T('載入中…', x + w / 2, py - 40, 11, C.sub, 'center'); return; }
    const seq = ['idle', 'attack_1', 'attack_2', 'attack_3', 'cast'], tt = performance.now(), per = 1600, n = Math.floor(tt / per) % seq.length, rec = u.act[seq[n]];
    const fr = A.frameAt(rec, rec.loop ? tt % per : (tt % per) * 1.2), sc = ph * 0.78 / u.refH;
    ctx.save(); ctx.beginPath(); ctx.rect(x + 2, yy, w - 4, py - yy + 8); ctx.clip(); shadow(x + w * 0.42, py, 22); A.draw(u, fr, x + w * 0.42, py, sc, false, 1); ctx.restore(); }
  const pj0 = M.PAGE['職業'];
  if (pj0) M.PAGE['職業'] = function (x, y, w, h) { const ul = unlocked(), j = GR.jd(), sel = IDS[M.sel.job] ? M.sel.job : null, add = [];
    for (const id in IDS) { if (!listed(id)) continue; const ok = okId(id), fk = { id, n: ok ? IDS[id].n : '？？？', fac: '外觀' + id, max: 0, req: ok ? null : [id, 1, 1], ab: [], trait: ['—', ''] }; GR.JOBS.push(fk); GR.JB[id] = fk; add.push(id); }
    const lv0 = {}; for (const id of add) { lv0[id] = j.lv[id]; j.lv[id] = 0; }   /* 0 級：不算進職業總等級 */
    /* 清單文字：「外觀xx系・Lv 0／0」→ 外觀說明；緊接的狀態「已滿級」→ 使用中／可換 */
    const tx0 = G.txt; let rowId = null, ptr = 0; const NM = add.map(id => GR.JB[id].n);
    G.txt = function (t) { if (typeof t === 'string') { const m = /^外觀(\w+)系・Lv 0／0$/.exec(t);
        if (m && IDS[m[1]]) { rowId = m[1]; arguments[0] = '外觀（' + IDS[m[1]].fac + '）・只換外觀'; }
        else if (ptr < NM.length && t === NM[ptr]) rowId = add[ptr++];   /* r3.433.0：清單改成「名字／Lv 0／0／狀態」分開畫 → 依順序用名字認列 */
        else if (rowId && /^解鎖：/.test(t)) arguments[0] = '尚未取得';   /* r3.508.2：不寫怎麼拿 */
        else if (rowId && /^Lv 0／0$/.test(t)) arguments[0] = '外觀（' + IDS[rowId].fac + '）';
        else if (rowId && (t === '已滿級' || t === '目前' || t === '可轉職')) { arguments[0] = okId(rowId) ? (cur() === rowId && !leonOn() ? '使用中' : '可換') : '未解鎖'; rowId = null; } } return tx0.apply(this, arguments); };
    const rq0 = GR.reqText; GR.reqText = function (job) { return job && IDS[job.id] ? '尚未取得' : rq0.call(GR, job); };
    const ro0 = GR.reqOk; if (ro0) GR.reqOk = function (job) { return job && IDS[job.id] ? okId(job.id) : ro0.call(GR, job); };
    try { pj0.apply(this, arguments); }
    finally { G.txt = tx0; for (const id of add) { const i = GR.JOBS.findIndex(q => q.id === id); if (i >= 0) GR.JOBS.splice(i, 1); delete GR.JB[id]; if (lv0[id] === undefined) delete j.lv[id]; else j.lv[id] = lv0[id]; } GR.reqText = rq0; if (ro0) GR.reqOk = ro0; }
    if (sel) { const lw = Math.min(280, w * 0.44); if (M.area) M.area = M.area.filter(a => a.key !== 'job'); panel(sel, x + lw + 10, y, w - lw - 10, h); } };
  /* 換職業不影響外觀；開里歐時（里歐的 setSkin 包裝）不會碰到這裡 */
  setInterval(() => { try { if (G.SAVE.data && cur() && okId(cur())) unit(cur()); } catch (e) { } }, 5000);   /* 存檔載入後預先下載 */
})();
