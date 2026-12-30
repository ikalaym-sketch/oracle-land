/* ============================================================
 * 檔名    : 182_hill.js
 * Version : r3.868.0  (2026-12-30)　晚上：真的燈光與影子、招式照亮四周；休息切換白天晚上、店家打烊、三個夜攤；立體模型感預設開啟
 * 舊版    : r3.865.0  (2026-12-29)　第11章逃出黃泉（一直跑的地圖、由右往左）、兩岸城夜間／戰火／戰場／重建與後山夜間改成地面＋物件分層、沒有居民的地圖對話泡泡修正
 * 舊版    : r3.863.0  (2026-12-29)　六武器秘傳／奧義／技的特效與運鏡重做；14 張地圖改成分層（遠近縮放、建築不變形）；神社內殿與收容版同步
 * 舊版    : r3.831.0  (2026-12-23)　首頁全新（赤富士曙光開場、風起楓落、和紙鋪開；四個入口各有對句與轉場）；61 張地圖換成角色比例並重描範圍、出口、遮擋；平板與電腦畫面重新排版、滾輪換視角、介面大小
 * 舊版    : r3.306.2  (2026-12-01)　台詞改用人物編號（第三批）
 * 舊版    : r3.278.1  (2026-12-01)　用詞統一：守珠巫女→守珠者
 * 內容    : ・底圖：平常白天；夢境（第 4 章）或有封印檢查待做時換夜景（只在進場時判斷，不做每幀檢查）。
 *           ・封印石（石台中央）：第 1～3 章 s1、4～6 章 s2、7～9 章 s3、10 章起 s4、第 11 章封印崩毀後 s5；
 *             結局後：真結局 end_true、暴雨 end_storm、打碎寶珠 end_break、無名守護者回到 s1。
 *           ・裂縫脈動：s1～s4 沿主裂縫發光，越後面越亮。封印檢查開始時播修補光。
 *           ・碎裂：封印崩毀後第一次來後山，播一次碎裂（播放時藏起原石）。
 *           ・石燈籠：夜裡點亮。木札牆：可查看，真結局後多兩塊新木札。修補台：有封印檢查時擺在小雪旁。
 *           ・前景繩柱：畫在角色上方（右下角，不擋南口）。
 *           ・G.HILL.slots(ALT)：寶珠祭壇 v2 的 11 個玉槽與小雪鈴槽（173_jewels 用）。
 * 依賴    : 58_forge（後山節點）、63_text（G.XE）、12_anim（A.load／frameAt／draw）、20_npc（G.drawNpc）、147_hubview 的換圖手法。
 * 存檔    : flags.hillShat（看過碎裂）。
 * ============================================================ */
(function () {
  'use strict';
  const ID = 'hub_mountain', SC = G.SC, A = G.ANIM, ctx = G.ctx, F = () => (G.SAVE.data && G.SAVE.data.flags) || {};
  const STONE = [1180, 410], ALTAR = [1425, 388], LAMPS = [[950, 548], [1410, 548]], PLAQ = [735, 342], SHIME = [1290, 968];
  const now = () => performance.now(), Q = () => G.QST;
  /* ---------- 底圖：日／夜 ---------- */
  const night = G.HILLN = () => !!(F().dream4 || (G.XE && G.XE.pend && G.XE.pend()) || (G.MAPFX && G.MAPFX.tod()));
  const img0 = G.ASSET.img.bind(G.ASSET);
  G.ASSET.img = function (k, src) { if (k !== ID) return img0(k, src); const s = night() ? 'n' : 'd', im = G.IMG[ID];
    if (im && im._st !== s) { G.PACK.drop(im); delete G.IMG[ID]; }
    G.HILLN.cur = s === 'n' ? 'n' : '';   /* 現在載的是哪一張（48 分層資料照這個選） */
    return img0(k, s === 'n' ? 'a/m/' + ID + '_night_g.webp' : 'a/m/' + ID + '.webp').then(i => { i._st = s; if (s === 'n') i._lay = 1; return i; }); };
  const en0 = SC.enter; SC.enter = function (id, at) { if (id === ID) { const d = G.D.scenes[ID], im = G.IMG[ID]; if (d && d._ready && (!im || im._st !== (night() ? 'n' : 'd'))) d._ready = false; } return en0.call(this, id, at); };
  /* ---------- 封印石狀態 ---------- */
  function state() { const f = F(); if (f.endBreak) return 'end_break'; if (f.ending === 'true') return 'end_true'; if (f.ending === 'storm') return 'end_storm'; if (f.ending) return 's1';
    const q = Q(); if (q && q.isDone && q.isDone('c11_m3')) return 's5'; const c = (G.HUB && G.HUB.cur && G.HUB.cur()) || 1; return c >= 10 ? 's4' : c >= 7 ? 's3' : c >= 4 ? 's2' : 's1'; }
  const PULSE = { s1: [[336.9, 155.4], [319.3, 248.7], 0.35], s2: [[336.6, 155.2], [319.0, 249.9], 0.5], s3: [[348.6, 150.7], [342.7, 233.8], 0.7], s4: [[339.9, 161.0], [320.8, 230.0], 0.95] };
  /* ---------- 圖 ---------- */
  const IM = {}; function im(k) { let i = IM[k]; if (!i) { i = IM[k] = new Image(); i.src = 'a/p/objs/' + k + '.webp?v=' + G.VER; } return i.complete && i.naturalWidth ? i : null; }
  const OB = { altar: [192, 242, 225, 1.9], lamp: [192, 242, 223, 1.1], table: [192, 242, 225, 0.7], plaq: [192, 242, 212, 2.4], shime: [192, 242, 118, 1.25] };   // 半尺寸圖：根點 x、y、可見高、目標身高（成人＝1）
  const HS = y => 0.7 * G.HERO_H * SC.depth(y), stoneSc = y => 0.48 * HS(y) / 66;   // 成人可見身高≈0.7×HERO_H；stoneSc＝原尺寸 640 畫布的倍率（石身約 3 個人高）
  function blit(k, o, x, y, a) { const i = im(k); if (!i) return; const s = o[3] * HS(y) / o[2]; ctx.save(); if (a !== undefined) ctx.globalAlpha = a; ctx.drawImage(i, x - o[0] * s, y - o[1] * s, i.width * s, i.height * s); ctx.restore(); }
  const U = k => { const u = A.get(k); if (!u && !U[k]) { U[k] = 1; A.load(k).then(() => { U[k] = 0; }, () => { U[k] = 0; }); } return u; };
  let FX = null;   // { k:'mend'|'shatter', t0 }
  function drawStone(n) { const st = state(), sc = stoneSc(n.y), x = n.x, y = n.y, big = U('fx_seal_big');
    if (FX && FX.k === 'shatter' && big) { const r = big.act.shatter, t = now() - FX.t0; if (t < A.dur(r) + 400) { A.draw(big, A.frameAt(r, t), x, y, sc / 0.5, false); return; } FX = null; }
    const i = im('obj_seal_stone_' + st); if (i) { const s = sc * 2; ctx.drawImage(i, x - 160 * s, y - 270 * s, i.width * s, i.height * s); }
    const P = PULSE[st], pu = P && U('fx_seal_pulse');
    if (pu) { const mx = (P[0][0] + P[1][0]) / 2, my = (P[0][1] + P[1][1]) / 2, span = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), k = sc * span / 131;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; A.draw(pu, A.frameAt(pu.act.pulse, now() + n.hx), x + (mx - 320) * sc, y + (my - 540) * sc, k, false, P[2] * (0.75 + 0.25 * Math.sin(G.t * 0.06))); ctx.restore(); }
    if (FX && FX.k === 'mend' && big) { const r = big.act.mend, t = now() - FX.t0; if (t < A.dur(r)) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; A.draw(big, A.frameAt(r, t), x, y, sc / 0.5, false, 0.95); ctx.restore(); } else FX = null; } }
  function drawObj(n) { switch (n._hill) {
      case 'stone': return drawStone(n);
      case 'altar': return blit('obj_magatama_altar_v2', OB.altar, n.x, n.y, Math.min(1, n.t / 15));
      case 'lamp': return blit('obj_stone_lantern_' + (night() ? 'on' : 'off'), OB.lamp, n.x, n.y);
      case 'plaq': return blit('obj_miko_plaques_' + (F().ending === 'true' ? 'new' : 'old'), OB.plaq, n.x, n.y);
      case 'table': return (G.XE && (G.XE.pend() || G.XE.busy())) ? blit('obj_xue_mend_table', OB.table, n.x, n.y) : null; } }
  const dn0 = G.drawNpc; G.drawNpc = function (n) { if (!n || !n._hill) return dn0.apply(this, arguments); n.t = (n.t || 0) + 1; try { drawObj(n); } catch (x) { console.warn('hill', x); } };
  /* 前景繩柱：角色之上 */
  const df0 = G.drawFx; G.drawFx = function () { const r = df0.apply(this, arguments); if (SC.id === ID && G.mode === 'play') try { blit('obj_shimenawa_post_fg', OB.shime, SHIME[0], SHIME[1]); } catch (x) {} return r; };
  /* ---------- 擺放 ---------- */
  const mk = (k, p) => ({ objd: 'hill:' + k, _hill: k, x: p[0], y: p[1], name: '', t: 0, hx: Math.random() * 999 });
  function place(id) { G.NPC = G.NPC.filter(n => !n._hill || n._hill === 'altar'); if (id !== ID) return;
    const L = [mk('stone', STONE), mk('plaq', PLAQ), mk('lamp', LAMPS[0]), mk('lamp', LAMPS[1])], sp = xueSpot(); if (sp) L.push(mk('table', [sp[0] - 78, sp[1] + 6]));
    G.NPC.push(...L); U('fx_seal_pulse'); U('fx_seal_big'); }
  const xueSpot = () => { const n = SC.def && SC.def.nodes && SC.def.nodes.stone_stand; if (!n) return null; return (SC.snap && SC.snap(n[0] - 110, n[1] - 30, 'open', 120)) || [n[0] - 110, n[1] - 30]; };
  (function hk() { if (!G.STORY || !G.STORY.onEnter || !G.STORY.step) return setTimeout(hk, 60); const e0 = G.STORY.onEnter.bind(G.STORY);
    G.STORY.onEnter = function (id) { const r = e0.apply(this, arguments); FX = null; place(id); G.STORY.later(25, () => { if (SC.id === id && !G.NPC.some(n => n._hill === 'stone')) place(id); }); return r; };
    let busy0 = false, tk = 0; const s0 = G.STORY.step.bind(G.STORY);
    G.STORY.step = function () { s0(); if (SC.id !== ID) { busy0 = false; return; }
      const b = !!(G.XE && G.XE.busy && G.XE.busy()); if (b && !busy0) G.STORY.later(30, () => { if (SC.id === ID && state() !== 's5') FX = { k: 'mend', t0: now() }; }); busy0 = b;
      if (++tk % 20 === 0 && state() === 's5' && !F().hillShat && !G.DLG.list && !FX && G.mode === 'play') { F().hillShat = 1; G.SAVE.markDirty(); FX = { k: 'shatter', t0: now() }; G.SC.shake = Math.max(G.SC.shake || 0, 6);
        G.STORY.later(110, () => G.UI.toast('封印石……碎了。')); }
      /* 木札牆查看 */
      const H = G.H; if ((!G.UI.near || G.UI.near.amb) && Math.hypot(H.x - PLAQ[0], (H.y - PLAQ[1] - 20) * 1.6) < 90) G.UI.near = { label: '巫女木札', kind: 'look', run: plaqTalk }; }; })();
  const nar = t => ({ who: '', text: t }), say = (w, t) => ({ who: w, text: t });
  function plaqTalk() { const tr = F().ending === 'true';
    G.DLG.start(tr ? [nar('（歷代守珠者的木札排成一列，墨色有深有淺。最右邊多了兩塊新的白木札。）'), nar('（一塊寫著「雪」，一塊寫著「小雪」。字跡很工整，看得出是文也寫的。）'), say('xue', '……兩個名字，都留下來了呢。')]
      : [nar('（歷代守珠者的木札排成一列。年代久的那幾塊，字已經被風雨磨得看不清了。）'), nar('（最右邊空著一格，釘子還在。）'), say('shiro', '每一代都在這裡。……只是大家都忘了她們叫什麼。')]); }
  /* ---------- 祭壇 v2 玉槽 ---------- */
  const SLOT = [[137.5, 285.9], [180.3, 248.0], [226.5, 220.2], [276.8, 195.3], [328.5, 183.8], [384.2, 171.9], [440.0, 183.3], [494.2, 197.3], [543.0, 220.7], [590.7, 247.6], [633.0, 286.4], [384.2, 93.2]];
  function slots(n) { const s = OB.altar[3] * HS(n.y) / OB.altar[2] / 2; return SLOT.map(p => [n.x + (p[0] - 384) * s, n.y + (p[1] - 484) * s, s]); }   // 原尺寸座標 → 世界
  G.HILL = { state, night, slots, ALTAR, STONE, play: k => { FX = { k, t0: now() }; }, U };
})();
