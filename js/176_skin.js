/* ==========================================================================
 * 神諭之地 — 176_skin.js
 * 版本    : r3.891.0  (2027-01-02)　擊飛倒地與擊退煙塵；新招改成聚氣、重招改成停頓，地上紅框拿掉；修妖怪排隊不出手
 * 舊版    : r3.886.0  (2027-01-01)　四種結局與終章結局改成到各地實際演出、夥伴信物八件與晚上的小劇情、介面省電、第一章光柱拿掉、白丸休息一定在神社
 * 舊版    : r3.876.0  (2026-12-31)　白天地圖、空手圖、里歐特效、天候、鎌鼬之羽、程式合併
 * 舊版    : r3.875.0  (2026-12-31)　合併前各檔的版本歷史在 git
 * 說明    : 外觀：職業、獎勵、武器圖
 * 內容    : 每一段的執行先後看順位號碼，跟在檔案裡的位置無關
 *           1620　176_skin2
 *           1810　196_jobskin
 *           2430　261_soma_wpn
 *           2440　262_skin3
 * ========================================================================== */

/* ■ 176_skin2
 * 內容    : ・角色 › 職業 清單（里歐上面）多兩格；任一難度通關一次後解鎖（同里歐）。右側：預覽＋「換此外觀」。
 *           ・選用後任何武器都顯示這個外觀；職業不變。換回其他職業外觀／開里歐＝自動關掉。
 *           ・圖集 a/p/sk_sterne、sk_mont（原圖 0.75 倍、腳底定位點對齊）；refH＝站立身高；畫出來站立身高＝主角實際身高（HERO_H×0.87，實測主角待機頭頂），所有動作同一倍率，不逐格縮放。
 *           ・動作對應：待機／走／跑；普攻 1～3 段＝attack_1～3；招式依類型（突進類＝attack_3、範圍揮掃＝attack_2、架式／施放＝cast、射擊＝attack_1）；
 *             受擊＝hurt；閃身＝jump_start；空中＝air；對話中站著＝talk。動作長度跟著招式本身時間播完（不改招式節奏）。
 * 依賴    : 03_actors（drawHero）、12_anim（G.ANIM）、16_growth（GROW.jd／setSkin／portrait）、08_menu（M.PAGE['職業']）、145_leon（職業頁包裝）。
 */
G.MOD(1620, '176_skin2', (function () {
  'use strict';
  const ctx = G.ctx, H = G.H, SC = G.SC, A = G.ANIM, TK = 1000 / 60, M = G.MENU, GR = G.GROW;
  if (!GR || !M) return;
  const IDS = { sterne: { n: '斯特恩', key: 'sk_sterne', fac: '長劍', desc: '紅披風的劍士。' },
    mont: { n: '蒙特', key: 'sk_mont', fac: '龍首槍', desc: '白毛披肩的槍兵。' },
    ramza: { n: '拉薩姆', key: 'sk_ramza', fac: '細劍', desc: '藍衣白披風的劍士。' } };
  const F = () => G.SAVE.data.flags || {};
  let clT = -1e9, clV = false;
  const unlocked = () => { if (Math.abs(G.t - clT) >= 120) { clT = G.t; const f = F(); clV = !!f.gameClear || Object.keys(f).some(k => /^clear_/.test(k) && f[k]); } return clV || !!F().leonOpen || !!(G.CHEAT && G.CHEAT.on.unlock); };
  const testOn = () => !!(G.CHEAT && G.CHEAT.on && G.CHEAT.on.unlock) || !!F().sk_old3;   /* r3.749.0：測試頁「外觀全部解鎖」也打開原本三套（存檔旗標 sk_old3） */   /* r3.508.2：原本三個外觀（斯特恩／蒙特／拉薩姆）只在測試的「全部解鎖」開啟時出現 */
  const okId = id => IDS[id] && (IDS[id].lock ? (IDS[id].lock() || testOn()) : testOn());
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
    if (a && a.cn && a.anq !== undefined && ac[a.cn]) return [ac[a.cn], Math.min(0.999, a.anq) * A.dur(ac[a.cn]), 0];   /* 弓、鐵砲招式：指定動作＋播放進度，外觀也照做 */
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
    if (H.st === 'walk') return H.run ? [ac.run, H.ms, 0] : G.REST.on() ? [ac.run, H.ms * 0.55, 0] : [ac.walk, H.ms, 0];   /* 空手時慢走也用跑步圖（武器收著），放慢 */
    if (G.DLG && G.DLG.active && G.DLG.active()) return [ac.talk, H.ms, 0];
    return [ac.idle, H.ms, 0]; }

  function shadow(x, y, w) { if (G.shE) return G.shE(ctx, x, y, w, w * 0.32); ctx.fillStyle = 'rgba(30,20,10,.32)'; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.32, 0, 0, 6.283); ctx.fill(); }
  /* 主角原本的圖：頭頂實際約在 HERO_H 的 0.87（打刀 54／長槍 56／野太刀 57，HERO_H 64）；新外觀站立身高對齊到同一高度 */
  const HK = 0.87;
  const dh0 = G.drawHero;
  G.drawHero = function () { const u = on(); if (!u || G.REST.draw()) return u ? undefined : dh0.apply(this, arguments);   /* 空手時由 03 的 REST 畫 */
    const s = SC.depth(H.y), c = clipOf(u), r = c[0] || u.act.idle, fr = G.KOR(u, G.HKO(), '') || A.frameAt(r, c[1], c[2] || undefined), lf = G.KOR.fl;
    if (H.act) H._skLast = [r, r.loop ? c[1] : 1e9, 0];
    const bob = !H.act && H.st === 'walk' && !H.run && !G.REST.on() ? Math.abs(Math.sin(H.ms / 200 * Math.PI)) * 2.2 * s : 0, blink = H.inv > 0 && H.st === 'hurt' && (G.t >> 2) % 2;
    shadow(H.x, H.y, 15 * s * G.hopSh());
    G.bodyXf(() => A.draw(u, fr, H.x, H.y - (H.hop || 0) - bob, G.HERO_H * s / (u.refH || 130) * HK, (H.face < 0) !== lf, blink ? 0.45 : 1)); };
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
  /* 換職業不影響外觀；開里歐時（里歐的 setSkin 包裝）不會碰到這裡 */
  setInterval(() => { try { if (G.SAVE.data && cur() && okId(cur())) unit(cur()); } catch (e) { } }, 5000);   /* 存檔載入後預先下載 */
}));

/* ■ 196_jobskin
 * 內容    : ・外觀選了六職之一、武器是打刀／野太刀／薙刀／長槍／和弓／火繩槍時，主角的所有動作（待機、走、跑、普攻、技能、奧義、受擊、閃身、跳躍衝刺）
 *             都改用 a/p/soma_{職業}_{武器}.json。動作名稱、時間、命中格跟原本武士一樣，所以只換圖，招式節奏和判定不變。
 *           ・圖集載入完成前、或某個動作在職業圖集裡沒有（例如別的模組自己塞的特殊動作），照原本的畫法。
 *           ・大小：refH＝200，倍率＝HERO_H × 深度 ÷ refH（第 9 欄的逐格倍率由播放器套用），不再乘武士的 WPN.actK。
 *             出招時明顯變大的 45 段（羅剎打刀／野太刀／長槍、修羅薙刀等），在 json 第 9 欄已縮回跟待機同一身高（誤差 ±12% 內）。
 *           ・殘影、分身（G.LEON.ghost、G.SKIN2.pose）也換成職業的圖。
 *           ・半身像：對話與角色頁的蒼真改用 a/bust/bust_soma_{職業}.webp；武士或其他外觀用原本的。
 *           ・金棒、斧、鎖鎌、錫杖沒有職業全套動作，維持原本（待機／走路用舊的職業外觀）。
 * 依賴    : 03_actors（drawHero）、12_anim、16_growth（GROW.jd）、176_skin2、145_leon。
 */
/* r3.336.0：劍聖六武器動作換成重製版（12/1 交接：依定稿肖像重繪，武器逐格定位；高度稽核無過大出招，不需縮放） */
G.MOD(1810, '196_jobskin', (function () {
  'use strict';
  const A = G.ANIM, H = G.H, SC = G.SC, TK = 1000 / 60, GR = G.GROW; if (!A || !GR) return;
  const JOBS = { kensei: 1, tsukuyomi: 1, amaterasu: 1, shura: 1, myoo: 1, rakshasa: 1 }, WPNS = { katana: 1, nodachi: 1, naginata: 1, yari: 1, yumi: 1, teppo: 1 };
  const skin = () => { try { return GR.jd().skin || 'samurai'; } catch (e) { return 'samurai'; } };
  let curK = null, loading = {};
  function key() { if (GR.JOBSKIN_OFF) return null;   /* r3.344.0：職業外觀暫停 */ const s = skin(), w = G.WPN && G.WPN.curId && G.WPN.curId(); if (!JOBS[s] || !WPNS[w]) return null;
    if (G.SKIN2 && G.SKIN2.cur && G.SKIN2.cur()) return null; if (G.LEON && G.LEON.on && G.LEON.on()) return null; return 'soma_' + s + '_' + w; }
  function unit() { const k = key(); if (k !== curK) { if (curK && A.free) A.free(curK); curK = k; } if (!k) return null; const u = A.get(k); if (u) return u;
    if (!loading[k]) { loading[k] = 1; A.load(k).catch(() => {}).then(() => { loading[k] = 0; }); } return null; }
  /* 這一格：跟 03 的 heroFrame 同樣的時間算法，只是動作改從職業圖集取 */
  function frame(u) { const a = H.act;
    if (a) { const r = u.act[a.name]; if (!r) return null; const nat = A.dur(r); H._jsLast = r;
      return a.beh && a.T * TK > nat * 1.4 ? A.frameAt(r, (H.t * TK) % nat, nat) : A.frameAt(r, H.t * TK, a.T * TK); }
    if (H.recov > 0 && H.st === 'idle' && H._jsLast) { const r = H._jsLast; return r.f[r.f.length - 1]; }
    const r = H.st === 'walk' ? (H.run ? u.act.run || u.act.walk : u.act.walk) : u.act.idle; return r ? A.frameAt(r, H.ms) : null; }
  const ctx = G.ctx;
  const dh0 = G.drawHero;
  G.drawHero = function () { const u = unit(); if (!u) return dh0.apply(this, arguments); const fr = frame(u); if (!fr) return dh0.apply(this, arguments);
    const s = SC.depth(H.y), bob = !H.act && H.st === 'walk' && !H.run ? Math.abs(Math.sin(H.ms / 200 * Math.PI)) * 2.2 * s : 0, blink = H.inv > 0 && H.st === 'hurt' && (G.t >> 2) % 2;
    if (G.shE) G.shE(ctx, H.x, H.y, 15 * s, 15 * s * 0.32); else { ctx.fillStyle = 'rgba(30,20,10,.32)'; ctx.beginPath(); ctx.ellipse(H.x, H.y, 15 * s, 15 * s * 0.32, 0, 0, 6.283); ctx.fill(); }
    A.draw(u, fr, H.x, H.y - (H.hop || 0) - bob, G.HERO_H * s / (u.refH || 200), H.face < 0, blink ? 0.45 : 1); };
  /* 殘影、分身 */
  function pose(clip, q) { const u = unit(); if (!u) return null; let fr;
    if (clip) { const r = u.act[clip] || u.act.normal_3 || u.act.idle, n = r.f.length; fr = r.f[Math.max(0, Math.min(n - 1, Math.round((q === undefined || q === null ? 0.55 : q) * (n - 1))))]; }
    else fr = frame(u); if (!fr) return null; return { u, fr, k: 1 / (u.refH || 200) }; }
  (function hk() { if (!G.LEON || !G.LEON.ghost || !G.SKIN2) return G.WAIT(hk, 100);
    const lg0 = G.LEON.ghost; G.LEON.ghost = function (f) { const p = pose(); if (p) return { u: p.u, fr: p.fr, k: G.HERO_H * SC.depth(f ? f.y : H.y) * p.k, flip: (f ? f.face : H.face) < 0 }; return lg0.apply(this, arguments); };
    const ps0 = G.SKIN2.pose; G.SKIN2.pose = function () { return pose.apply(this, arguments) || ps0.apply(this, arguments); }; })();
  /* 半身像：對話與角色頁 */
  const req = {};
  function bust() { const I = G.IMG; if (!I) return; if (I.bust_soma && !I.bust_soma._job) I.bust_soma0 = I.bust_soma;
    const s = skin(), sk2 = G.SKIN2 && G.SKIN2.cur && G.SKIN2.cur(), want = JOBS[s] && !sk2 ? 'bust_soma_' + s : (sk2 && G.SKIN2.IDS[sk2] && G.SKIN2.IDS[sk2].bust) || null;   /* r3.747.0：外觀可帶自己的半身像（磐守龍鎧） */
    /* r3.294.1：讀職業存檔時，武士半身像是懶載入、還沒進來就先被換成職業圖 → 之後換回武士（重新開始、換外觀）找不到原圖。
       沒有原圖時另外載一份 bust_soma0，載好前先拿掉職業圖（對話暫用頭像） */
    if (!want) { if (I.bust_soma0) { if (I.bust_soma !== I.bust_soma0) I.bust_soma = I.bust_soma0; return; }
      if (I.bust_soma && I.bust_soma._job) delete I.bust_soma;
      if (!req.o && G.ASSET && G.ASSET.img) { req.o = 1; G.ASSET.img('bust_soma0', 'a/bust/bust_soma.webp?v=' + G.VER).then(im => { if (!G.IMG.bust_soma) G.IMG.bust_soma = im; }, () => { req.o = 0; }); } return; }
    let im = I[want]; if (!im) { if (!req[want] && G.ASSET && G.ASSET.img) { req[want] = 1; G.ASSET.img(want, 'a/bust/' + want + '.webp?v=' + G.VER).catch(() => {}); } return; }
    if (LEFT[want]) im = im._fl || (im._fl = flip(im));   /* r3.827.0：這三張半身像原圖朝左，統一轉成朝右（對話、角色頁都以朝右為準） */
    if (I.bust_soma !== im) { im._job = 1; I.bust_soma = im; } if (sk2 && I.face_soma !== im) { if (!I.face_soma0) I.face_soma0 = I.face_soma; I.face_soma = im; }   /* 小頭像也跟著外觀走（磐守龍鎧原本沒換） */ }
  const LEFT = { bust_sk_norse: 1, bust_sk_hoplite: 1, bust_sk_hunter: 1 };
  function flip(im) { const c = document.createElement('canvas'), w = im.naturalWidth || im.width, h = im.naturalHeight || im.height; c.width = w; c.height = h; const g = c.getContext('2d'); g.translate(w, 0); g.scale(-1, 1); g.drawImage(im, 0, 0); return c; }
  setInterval(() => { try { bust(); } catch (e) {} }, 400);
}));

/* ■ 261_soma_wpn
 * 說明    : ・圖集 w_katana／w_nodachi（v3）：舊招式名稱對到新標準動作（普攻 attack_1～3、招式 dash_attack／sweep／thrust…），見打包腳本對照表。
 *           ・普攻：打刀改 3 段（一段、二段、重擊），出手／可接續／收招時間照動作圖（收招格畫在圖裡 → 不再另外鎖 0.1 秒）。
 *             打刀 0.40／0.40／0.80 秒；野太刀 0.60／0.65／1.35 秒。重擊倍率不變。
 *           ・刀光錨點：圖集 tip 欄（逐格刀尖，換算成舊錨點單位）優先，沒有才用舊表。
 *           ・r3.419.0：夥伴身高倍率（颯 1.04、葛葉 0.99、茨木 1.20、建御雷 1.20）；小雪 0.96 改在 68_xue、雪 194_ng2。
 * 依賴    : 13_weapons（W.BY／bladePt）、55_wpn_v2（bladePt 舊表）、244_rhythm（G.RHYTHM.T）
 */
G.MOD(2430, '261_soma_wpn', (function () {
  'use strict';
  const W = G.WPN, H = G.H, SC = G.SC; if (!W) return;
  const v3 = () => { const u = W.unit && W.unit(); return u && u.v3 ? u : null; };
  /* 普攻 3 段 */
  const FIN = { katana: 'normal_3', nodachi: 'normal_3', naginata: 'combo_finisher_2', yari: 'combo_finisher_1', yumi: 'combo_finisher_1', teppo: 'combo_finisher_1' };
  for (const w in FIN) if (W.BY && W.BY[w]) W.BY[w].combo = ['normal_1', 'normal_2', FIN[w]];
  /* r3.682.0：打刀、薙刀改 4 段（打刀：袈裟→逆袈裟→橫一文字→突刺收刀；薙刀：橫薙→返し→迴旋→挑上） */
  if (W.BY && W.BY.katana) W.BY.katana.combo = ['normal_1', 'normal_2', 'normal_3', 'combo_finish_1'];
  if (W.BY && W.BY.naginata) W.BY.naginata.combo = ['normal_1', 'normal_2', 'normal_3', 'combo_finisher_2'];
  /* 普攻時間軸（85_normal MV2.N）原本對 4 段：薙刀／長槍拿掉第 3 段（留收尾重擊）；火槍改成 一段、一段、散彈收尾 */
  (function nfix(n) { const N = G.MV2 && G.MV2.N; if (!N || !N.naginata || !N.yari || !N.teppo) { if ((n || 0) < 300) setTimeout(() => nfix((n || 0) + 1), 50); return; }
    for (const w of ['yari']) {   /* r3.682.0：薙刀保留第 3 段（迴旋） */ const L = N[w]; if (L.length === 4 && !L._s3) { L.splice(2, 1); L._s3 = 1; } }
    const T = N.teppo; if (T.length === 2 && !T._s3) { T.splice(1, 0, T[0]); T._s3 = 1; } })();
  /* 節奏：播放長度＝動作圖長度、收招不另外鎖 */
  (function rt() { const R = G.RHYTHM; if (!R) return G.WAIT(rt, 60);
    Object.assign(R.T.katana, [0.40, 0.40, 0.80, 0, 1.6]); Object.assign(R.T.nodachi, [0.60, 0.65, 1.35, 0, 2.2]);
    Object.assign(R.T.naginata, [0.55, 0.55, 1.20, 0, 1.9]); Object.assign(R.T.yari, [0.45, 0.45, 1.05, 0, 1.8]); Object.assign(R.T.yumi, [0.50, 0.50, 1.10, 0, 1.8]); Object.assign(R.T.teppo, [0.55, 0.55, 1.40, 0, 2.3]); })();
  /* 刀尖錨點 */
  const OLDREF = { katana: 125.3, nodachi: 127.8, naginata: 133.2, yari: 124.2, yumi: 137.2, teppo: 134.3 };
  const bp0 = W.bladePt;
  W.bladePt = function () { const u = v3(), a = H.act; if (!u || !a || !u.tip || !OLDREF[W.curId()]) return bp0.apply(this, arguments);
    const L = u.tip[a.name]; if (!L) return bp0.apply(this, arguments);
    const fr = G.heroFrame(), i = a.r.f.indexOf(fr); if (i < 0) return null; let p = L[i];
    for (let d = 1; !p && d < L.length; d++) p = L[i - d] || L[i + d];
    if (!p) return null; const sc = G.HERO_H * SC.depth(H.y) / OLDREF[W.curId()] * W.HERO_K;
    return [H.x + H.face * p[0] * sc, H.y - (H.hop || 0) + p[1] * sc]; };
  /* 槍口／出箭點：火槍 muzzle_px、和弓 release_px（打包時存在 tip 欄） */
  const mz0 = W.muzzle; if (mz0) W.muzzle = function () { const u = v3(), a = H.act; if (!u || !a || !u.tip || !u.tip[a.name] || !(W.curId() === 'teppo' || W.curId() === 'yumi')) return mz0.apply(this, arguments); return W.bladePt(); };
  /* r3.419.0：主角放大後，夥伴身高跟著調（對主角：颯 0.95、葛葉 0.90、茨木 1.10、建御雷 1.10；汐音、白丸、賴光、役小角不變） */
  (function pr(n) { const D = G.PARTY && G.PARTY.DEF; if (!D || !D.ibaraki) { if ((n || 0) < 300) setTimeout(() => pr((n || 0) + 1), 50); return; }
    const R = { hayate: 1.04, kuzuha: 0.99, ibaraki: 1.2, takemikazuchi: 1.2 }; for (const k in R) if (D[k]) D[k].ratio = R[k]; })();
  /* r3.666.0：測試頁「主角調色」開關（對齊新外觀畫風；切換後重新載入） */
  (function hkT() { const I = G.ID; if (!I || !I.page) return G.WAIT(hkT, 400); if (I.page._hg) return; const p0 = I.page; I.page = function (k, u) { const r = p0.apply(this, arguments); if (k !== 'tools') return r;
      try { const HG = G.HGRADE; if (HG) { u.head('主角畫風'); u.grid([['主角調色：' + (HG.on() ? '開（點一下關閉）' : '關（點一下開啟）'), () => { HG.set(!HG.on()); try { G.SAVE.flush(); } catch (e) {} G.UI.toast('重新載入中…'); setTimeout(() => location.reload(), 400); }]]); } } catch (e) {} return r; }; I.page._hg = 1; })();
}));

/* ■ 262_skin3
 * 更新    : r3.657.0 三套外觀動作圖換新版（sk_*_v2_s*.webp，25 動作重出；缺的 rising／slam／charge／guard_break／backstep／shunpo／sheathe 以相近動作代替）；舊圖記在 a/deprecated.json
 * 說明    : ・圖集 a/p/sk_norse、sk_hoplite（標準 32 段：含 cast_1h 弓槍射擊、cast_2h 奧義）；尺寸與主角新圖相同（高 ×1.18、寬 ×1.30）。
 *           ・解鎖：買下外觀＝flags.sk_norse／sk_hoplite；測試「全部解鎖」也開。買完可以直接換上；之後在 角色 › 職業 清單切換。
 *           ・頭像：換上後 HUD 頭像改用外觀的半身像（a/bust/bust_sk_*.webp）。
 *           ・希臘套裝 4 件＋佩利翁之槍的道具圖示（a/gd/relic/icon_ol_*.webp）。
 * 依賴    : 176_skin2（G.SKIN2.IDS／okId）、232_gd_after（芙蕾雅商店）、258_rewards（雅典娜兌換）、16_growth（GROW.setSkin／portrait）、241_gd_art（名物圖示 gdrelic:）
 */
G.MOD(2440, '262_skin3', (function () {
  'use strict';
  const F = G.FN.flags, d = G.FN.rpg;
  const cheat = () => !!(G.CHEAT && G.CHEAT.on.unlock);
  const SK = G.DATA['262_skin3'].SK;
  (function reg(n) { const S = G.SKIN2; if (!S || !S.IDS) { if ((n || 0) < 300) setTimeout(() => reg((n || 0) + 1), 50); return; }
    for (const id in SK) S.IDS[id] = Object.assign({}, SK[id], { lock: () => !!F()['sk_' + id] || cheat() }); })();
  /* ---------- 商店：芙蕾雅／雅典娜的選單多一項「外觀」 ---------- */
  const has = id => !!F()['sk_' + id];
  for (const k in SK) { SK[k].cost *= 5; if (SK[k].how) SK[k].how = SK[k].how.replace(/(\d+)）$/, (m, n) => (+n * 5) + '）'); }   /* r3.509.0：外傳兌換費 ×5 */
  function buy(id, back) { const s = SK[id], R = d(); if (has(id)) return; if ((R[s.cur] || 0) < s.cost) { G.UI.toast(({ eiyu: '英靈之證', olk: '神諭石', vpk: '獵魔徽章' })[s.cur] + '不夠（' + (R[s.cur] || 0) + '／' + s.cost + '）'); return back && G.STORY.later(4, back); }
    R[s.cur] -= s.cost; F()['sk_' + id] = 1; G.SAVE.markDirty();
    const line = id === 'norse' ? G.LN('262_skin3.1')
      : id === 'hunter' ? G.LN('262_skin3.2')
      : G.LN('262_skin3.3');
    G.DLG.start(line.concat([{ choice: [{ label: '現在換上', then: [{ do: () => { if (G.LEON && G.LEON.on && G.LEON.on() && G.LEON.setOn) G.LEON.setOn(0); G.GROW.setSkin(id); } }] }, { label: '之後再換', then: [] }] }]));
    G.UI.banner('獲得外觀　' + s.n, ''); }
  G.SKIN3X = { SK, has, buy };   /* r3.484.0：兌換店頁（289）用 */
  const opt = (id, back) => ({ label: '外觀：' + SK[id].n + (has(id) ? '（已擁有）' : '　' + SK[id].cost), then: [{ do: () => { if (has(id)) { G.UI.toast('已經擁有了'); return back && back(); }
    G.DLG.start([{ who: '', text: '（' + SK[id].desc + '）' }, { choice: [{ label: '交換（' + SK[id].cost + '）', then: [{ do: () => buy(id, back) }] }, { label: '再看看', then: [{ do: back }] }] }]); } }] });
  const ds0 = G.DLG.start; G.DLG.start = function (list, done) { if (this === G.DLG && G.ENDING && G.ENDING.cine && G.mode === 'play' && !G.ENDING.cn.mine) return;   /* 結局演出中：別處（第一次進圖、路過搭話）不插話 */
    if (this === G.DLG && G.DLG.late(list, done)) return;   /* 最外層先擋：前一段還沒說完就排隊（05_dialog late） */ try { const L0 = Array.isArray(list) && list[0], ch = Array.isArray(list) && list[1] && list[1].choice;
      if (L0 && ch && !ch._sk) { const t = String(L0.text || '');
        const id = /用那些孩子掉下來的東西/.test(t) ? 'norse' : /神諭石，是眾神認可的證明/.test(t) ? 'hoplite' : /徽章帶來了/.test(t) ? 'hunter' : null;
        if (id) { const back = id === 'norse' ? (G.GDSHOP && G.GDSHOP.shop) : id === 'hunter' ? (G.ITEMS && G.ITEMS.shopVP) : (G.ITEMS && G.ITEMS.shopOL); const i = ch.findIndex(c => /離開|返回|算了/.test(c.label)); const c2 = ch.slice(); c2.splice(i < 0 ? c2.length : i, 0, opt(id, back)); c2._sk = 1; list = list.slice(); list[1] = Object.assign({}, list[1], { choice: c2 }); } } } catch (e) {}
    return ds0.call(this, list, done); };
  /* ---------- 頭像 ---------- */
  const BI = {}; const bust = k => { let im = BI[k]; if (!im) { im = BI[k] = new Image(); im.onload = () => { try { if (G.SKIN2.cur()) G.GROW.portrait(); } catch (e) {} }; im.src = 'a/bust/bust_' + k + '.webp?v=' + G.VER; } return im.complete && im.naturalWidth ? im : null; };
  (function pt(n) { const GR = G.GROW; if (!GR || !GR.portrait || !G.SKIN2) { if ((n || 0) < 300) setTimeout(() => pt((n || 0) + 1), 50); return; }
    const p0 = GR.portrait; GR.portrait = function () { const c = G.SKIN2.cur(); if (c && SK[c] && G.SKIN2.okId(c)) { const im = bust(SK[c].key); if (im) { G.IMG.face_soma = im; return; } } return p0.apply(this, arguments); }; })();
  /* ---------- 希臘套裝圖示 ---------- */
  const OLI = ['ol_laurel', 'ol_cuirass', 'ol_bracer', 'ol_greaves', 'ol_pelion', 'vp_alucard', 'vp_ring'];
  (function ic(n) { const R = G.RPG; if (!R || !R.icon || !G.drawIcon) { if ((n || 0) < 300) setTimeout(() => ic((n || 0) + 1), 80); return; }
    const i0 = R.icon; R.icon = it => { const k = i0(it); return it && OLI.includes(it.uq) && !(typeof k === 'string' && k.startsWith('gdrelic:')) ? 'gdrelic:' + it.uq + '|' + (k || '') : k; }; })();
  G.SKIN3 = { SK, buy, has };
}));
