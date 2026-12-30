/* ==========================================================================
 * 神諭之地 重製版 — 196_jobskin.js
 * Version : r3.869.0  (2026-12-30)　打烊的店收掉名牌；屋前燈光不再忽然變暗；一個人一道影子、光從背景照過來；說話與大招換焦點；霧有前後
 * 舊版    : r3.827.0  (2026-12-22)　劇情模式水墨介面：對話框、選單、店舖、圖鑑、合戰面板；城內縮放移動修正；百鬼夜行兩隻快妖會停下喘氣
 * 舊版    : r3.747.0  (2026-12-14)　外觀可帶自己的半身像（SKIN2.IDS[id].bust，磐守龍鎧）
 * 舊版    : r3.344.0  (2026-12-01)　主角職業外觀暫停（劍聖等六職全套動作與舊職業待機外觀都不顯示，存檔裡選了職業外觀自動換回武士）；里歐與純外觀（拉薩姆等）照舊
 * 舊版    : r3.336.0  (2026-12-01)　劍聖六武器全套動作換成重製版（依定稿肖像重繪白衣、高馬尾、白髮帶，武器逐格定位）
 * 舊版    : r3.294.1  (2026-12-01)　修正：讀職業存檔後再換回武士（重新開始、換外觀），半身像卡在職業圖 → 武士原圖另外載入並換回
 * 內容    : ・外觀選了六職之一、武器是打刀／野太刀／薙刀／長槍／和弓／火繩槍時，主角的所有動作（待機、走、跑、普攻、技能、奧義、受擊、閃身、跳躍衝刺）
 *             都改用 a/p/soma_{職業}_{武器}.json。動作名稱、時間、命中格跟原本武士一樣，所以只換圖，招式節奏和判定不變。
 *           ・圖集載入完成前、或某個動作在職業圖集裡沒有（例如別的模組自己塞的特殊動作），照原本的畫法。
 *           ・大小：refH＝200，倍率＝HERO_H × 深度 ÷ refH（第 9 欄的逐格倍率由播放器套用），不再乘武士的 WPN.actK。
 *             出招時明顯變大的 45 段（羅剎打刀／野太刀／長槍、修羅薙刀等），在 json 第 9 欄已縮回跟待機同一身高（誤差 ±12% 內）。
 *           ・殘影、分身（G.LEON.ghost、G.SKIN2.pose）也換成職業的圖。
 *           ・半身像：對話與角色頁的蒼真改用 a/bust/bust_soma_{職業}.webp；武士或其他外觀用原本的。
 *           ・金棒、斧、鎖鎌、錫杖沒有職業全套動作，維持原本（待機／走路用舊的職業外觀）。
 * 依賴    : 03_actors（drawHero）、12_anim、16_growth（GROW.jd）、176_skin2、145_leon。
 * ========================================================================== */
'use strict';
/* r3.336.0：劍聖六武器動作換成重製版（12/1 交接：依定稿肖像重繪，武器逐格定位；高度稽核無過大出招，不需縮放） */
(function () {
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
  (function hk() { if (!G.LEON || !G.LEON.ghost || !G.SKIN2) return setTimeout(hk, 100);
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
  G.JOBSKIN = { key, unit, pose, bust };
})();
