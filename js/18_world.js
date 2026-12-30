/* ==========================================================================
 * 神諭之地 重製版 — 18_world.js
 * Version : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.865.0  (2026-12-29)　第11章逃出黃泉（一直跑的地圖、由右往左）、兩岸城夜間／戰火／戰場／重建與後山夜間改成地面＋物件分層、沒有居民的地圖對話泡泡修正
 * 舊版    : r3.863.0  (2026-12-29)　六武器秘傳／奧義／技的特效與運鏡重做；14 張地圖改成分層（遠近縮放、建築不變形）；神社內殿與收容版同步
 * 舊版    : r3.860.0  (2026-12-29)　第 1 章新鏡頭（遠近自然縮放，走路、劇情、頭目戰同一套）；78 張地圖改好懂的名字，台詞、任務、天下爭霸據點一起改；章末由小雪帶你一起回神社、直接接後山封印檢查；披肩、古錢當場說
 * 舊版    : r3.846.0  (2026-12-25)　第四批（劍豪的後來 8 段、道場、陌生人）＋後期難度調整＋介面與文字清理
 * 舊版    : r3.665.0  (2026-12-11)　頭目契約：全部頭目（章節、副本、外傳、隱藏、小頭目、世界頭目、五條再戰、蘇爾特、霜巨人王、合戰大將、嵐丸殘影）血量改成『普通難度同等級標準主角持續普攻』小頭目 60／章節 180／外傳 300／隱藏 420 秒；攻擊改標準主角生命 10%×級別；頭目吃難度減傷；五條再戰等級＝主角等級×難度倍率；世界頭目拿掉 ×1.5
 * 變更    : r3.9.1 進場 3 秒後背景預先下載相鄰地圖與其妖怪所在的素材包；釋放地圖圖時一併釋放 blob 網址。
 * 變更    : r3.8.1 章節頭目地圖若有 P3 頭目（G.BOSS.MAP）改由 26_boss 生成，舊的放大妖怪只當後備。
 * 變更    : r3.5.1 記憶體：世界地圖圖只留最近 3 張、妖怪圖集只留最近 16 種（手機記憶體不足會讓圖閃爍）；載入地圖時顯示「地圖載入中」。
 * 變更    : r3.5.0 章節／副本頭目擊敗後 1 小時復活（不再封路），復活頭目必掉精品以上裝備。
 * 變更    : r3.3.0 第 7～12 章＋兩岸城＋曙火營地＋4 副本；終點（END）東側封住。
 *           r3.2.0 新增。第 2～6 章地圖串接（a/world.json：可走範圍、出入口、等級、妖怪表）＋葦穗村、炭里村。
 * 說明    : ・地圖圖檔 a/m/<id>.webp 進場時才載入（換場淡出期間等待，載完才進入），妖怪圖集同時載入。
 *           ・各章最後一張地圖有章節頭目（P3 頭目圖未到 → 以大型妖怪強化版代替），擊敗前東側出口封住。
 *           ・第一章結束（護巢）後，風口河灘東側改通往第二章。
 *           ・劇情第 2 章起尚未撰寫：進章時只顯示章節標題與區域名。
 * 依賴    : 01_assets（G.ASSET）、02_scene（G.SC）、03_actors（spawnOni／damageOni）、06_story（G.STORY）、07_rpg（onKill）。
 * ========================================================================== */
'use strict';
(function () {
  const S = () => G.SAVE.data, F = () => G.SAVE.data.flags;
  const WD = G.WORLD = { meta: {}, chapters: {}, ready: null,
    load() { return WD.ready || (WD.ready = fetch('a/world.json?v=' + G.VER).then(r => r.json()).then(j => {
      WD.meta = j.meta; WD.chapters = j.chapters; WD.dungeons = j.dungeons || {};
      for (const id in j.scenes) G.D.scenes[id] = Object.assign(j.scenes[id], j.meta[id]); })); },
    is: id => !!WD.meta[id], RESPAWN: 3600000,   // 頭目復活：1 小時
    CH: ['', '第一章', '第二章', '第三章', '第四章', '第五章', '第六章', '第七章', '第八章', '第九章', '第十章', '第十一章', '終章'],
    RG: { 2: '河岸、水閘與水田', 3: '迎親路、鳥居與狐社', 4: '山道、礦場與雷原', 5: '炭里、大灶與雙井爐殿', 6: '書庫、雲海與八岐試煉', 7: '碼頭、布行街與千扇紙閣', 8: '鬼宴、山路與避難山谷',
      9: '織坊、水閘與八絃蛛窟', 10: '漁港、礁岸與珊瑚海灘', 11: '石窟、崖路與黃泉', 12: '鳥居、花鏡殿與立約' }
  };
  /* 開機：data.json 之後合併 world.json */
  const boot0 = G.ASSET.boot.bind(G.ASSET);
  G.ASSET.boot = function () { return boot0().then(r => WD.load().then(() => r)); };

  /* 進場：圖檔＋妖怪圖集沒載好就先等（換場淡出停在全黑） */
  const enter0 = G.SC.enter;
  G.SC.enter = function (id, at) {
    const d = G.D.scenes[id];
    if (d && WD.is(id) && !d._ready) {
      let T = this.trans; if (!T) T = this.trans = { t: 24, to: id, at: at, hold: true }; T.hold = true;
      const list = (d.foes || []).concat(d.boss ? [d.boss] : []);
      Promise.all([G.ASSET.img(id, 'a/m/' + id + '.webp'), G.ASSET.enemies(list), G.OCC.load(id)].concat((d.more || []).map(k => G.ASSET.img(k, 'a/m/' + k + '.webp')))).then(() => { d._ready = true; G.SC._pin = !!(T && T.pin); let ok2; try { ok2 = enter0.call(G.SC, id, at); } finally { G.SC._pin = false; } if (ok2) WD.onEnter(id);   /* r3.168.0：載入完才進圖時也保留「進場靠上」 */ if (T) { T.hold = false; } })
        .catch(e => { if (T) T.hold = false; G.UI.toast('地圖載入失敗，請重試'); console.warn(e); });
      return true;
    }
    const ok = enter0.call(this, id, at); if (ok) WD.onEnter(id); return ok;
  };
  const step0 = G.SC.step.bind(G.SC);
  G.SC.step = function () { if (this.trans && this.trans.hold) return; return step0(); };

  const spawnOk0 = G.STORY.autoSpawnOk;
  G.STORY.autoSpawnOk = id => WD.is(id) ? !G.D.scenes[id].safe : spawnOk0(id);

  /* 記憶體回收：地圖圖 LRU 3、妖怪圖集 LRU 16（只在換場時做，當下地圖用到的不動） */
  WD.mLRU = []; WD.eLRU = [];
  function trim(id, d) {
    if (WD.is(id)) { WD.mLRU = WD.mLRU.filter(k => k !== id).concat(id);
      while (WD.mLRU.length > 3) { const k = WD.mLRU.shift(), im = G.IMG[k]; if (im) { G.PACK.drop(im); im.src = ''; delete G.IMG[k]; } G.OCC.free(k); const q = G.D.scenes[k]; if (q) { q._ready = false; for (const m of q.more || []) { const i2 = G.IMG[m]; if (i2) { G.PACK.drop(i2); i2.src = ''; delete G.IMG[m]; } } } } }
    const use = (d.foes || []).concat(d.boss ? [d.boss] : []); WD.eLRU = WD.eLRU.filter(t => !use.includes(t)).concat(use);
    const keep = new Set((G.FOES_BOOT || []).concat(['akaoni'], use));   // 第一章開機預載的妖怪不釋放
    while (WD.eLRU.length > 16) { const t = WD.eLRU.shift(); if (!keep.has(t) && !G.E.some(e => e.type === t)) { G.ANIM.free('e_' + t); for (const k in WD.meta) { const s = G.D.scenes[k]; if (s && ((s.foes || []).includes(t) || s.boss === t)) s._ready = false; } } }   // 下次進場重新載入
  }
  const ud0 = G.UI.draw.bind(G.UI); G.UI.draw = function () { ud0(); const T = G.SC.trans; if (T && T.hold) G.txt('地圖載入中…', G.LW / 2, G.LH / 2, 14, G.C.sub, 'center', G.FONT, 700); };
  /* 背景預先下載：相鄰地圖的圖＋妖怪所在的素材包（進場 3 秒後，不搶目前地圖的頻寬） */
  function warm(d) { setTimeout(() => { for (const p of d.portals || []) { const n = G.D.scenes[p.to]; if (!n) continue; G.PACK.warm('a/m/' + p.to + '.webp');
    for (const t of (n.foes || []).concat(n.boss ? [n.boss] : [])) { const u = G.ENEMY_IDX && G.ENEMY_IDX[t]; if (u && u.pages) for (const pg of u.pages) G.PACK.warm('a/p/' + pg); } } }, 3000); }
  /* r3.353.0：走近出口（約 320 單位內）就先把下一張地圖的底圖與妖怪圖集解碼好，並排進 WebGL 預先上傳——進場不再卡一下 */
  const PRE = {}; function nearPre() { const S = G.SC, d = S.def, H = G.H; if (G.mode !== 'play' || !d || S.trans) return;
    for (const p of d.portals || []) { const to = p.to, n = G.D.scenes[to]; if (!to || PRE[to] || !n || !WD.is(to)) continue;
      const c = p.rect ? [(p.rect[0] + p.rect[2]) / 2, (p.rect[1] + p.rect[3]) / 2] : p.line ? [(p.line[0][0] + p.line[1][0]) / 2, (p.line[0][1] + p.line[1][1]) / 2] : null; if (!c || Math.hypot(H.x - c[0], (H.y - c[1]) * 1.5) > 320) continue;
      PRE[to] = 1; const list = (n.foes || []).concat(n.boss ? [n.boss] : []); if (G.MEM && G.MEM.pinned) for (const k of G.MEM.pinned(to)) if (!G.ANIM.U[k] && !/^e_/.test(k)) G.ANIM.load(k).catch(() => 0);   /* r3.455.0：照地圖→圖集清單先載下一張的人物、物件、頭目 */ try { const AM = G.AMB, C = G.NPCD && G.NPCD.CAST && G.NPCD.CAST[to]; if (C && AM && AM.idx) for (const u of [...(C.h || []), ...(C.s || []).map(q => q[0]), ...(C.a || [])]) if (AM.idx[u]) G.ANIM.load(u).catch(() => 0); } catch (x) {}   /* r3.360.0：下一張的城鎮 NPC 也先載 */
      Promise.all([G.ASSET.img(to, 'a/m/' + to + '.webp'), G.ASSET.enemies(list), G.OCC.load(to)]).then(([im]) => { const R = G.GLR; if (!R || !R.warm) return; R.warm(im); for (const t of list) { const u = G.ANIM.get('e_' + t); if (u) u.imgs.forEach(R.warm); } }).catch(() => {}); } }
  (function hkP() { if (!G.UI || !G.UI.step) return setTimeout(hkP, 100); const us = G.UI.step; G.UI.step = function () { const r = us.apply(this, arguments); if (!(G.t % 20)) try { nearPre(); } catch (e) {} return r; }; })();
  WD.onEnter = function (id) { for (const k in PRE) delete PRE[k];
    const d = G.D.scenes[id]; trim(id, d); warm(d);
    if (id === 'W_R01_07' && F().nest) { const p = d.portals.find(q => q.id === 'east'); if (p) p.to = 'W_R02_01'; delete G.SC.lock.east; }   // 第一章結束 → 通往第二章
    if (!WD.is(id)) return;
    if (d.portals.some(q => q.to === 'END')) d._end = d.dungeon ? '副本盡頭：從西側返回' : '旅途盡頭';
    if (d._end) G.SC.lock.east = d._end;
    const c = d.ch, ids = WD.chapters[c] || [];
    if (ids[0] === id && !F()['ch' + c] && (c <= 1 || F()['op' + c] || (G.HUB && G.HUB.done(c - 1)))) { F()['ch' + c] = 1; G.SAVE.markDirty(); G.UI.banner(WD.CH[c] + '　' + (WD.RG[c] || ''), d.name); G.STORY.later(2, () => { if (G.SC.id === id && G.QST && G.QST.build) G.QST.build(); }); }   /* r3.52.0：章節旗標在任務建置之後才設 → 立刻重建，第一個任務不用換圖才出現 */
    const first = !F()['boss_' + id], bt = (S().bossT || {})[id], re = !first && (!bt || Date.now() - bt >= WD.RESPAWN);
    if (d.boss && (first || re)) { if (first) G.SC.lock.east = '強大的妖氣擋住了去路';
      setTimeout(() => { if (G.SC.id !== id) return;
        if (re && ((G.QST && G.QST.mapBusy && G.QST.mapBusy(id)) || (G.QSTAGE && G.QSTAGE.Z) || G.DLG.active() || (G.QST.marks || []).some(m => m.q && m.x > -999 && !/:after$/.test(m.id || '') && G.STAGE.isBoss(m.label)))) return;   /* 復活的頭目：這張圖有任務要做、正在演戲或說話 → 這次先不出來，做完再進來才有（原本跟住在這裡的本人同時出現兩個，還把來說話的人趕走） */
        if (re && G.QST && G.QST.marks) G.QST.marks = G.QST.marks.filter(m => { if (!/:after$/.test(m.id || '') || !G.STAGE.isBoss(m.label)) return true; G.QST.drop(m); m.dead = 1; return false; });   /* 任務做完還站在這裡的本人，就是要打的那一個：開打先收，下次進來再站回去 */
        if (G.BOSS && G.BOSS.mapStart(id, d, { re, sub: re ? '頭目復活・再次擊敗可得精品以上裝備' : d.dungeon ? '副本頭目' : '章節頭目・擊敗牠才能前進' })) return;   // P3 頭目
        const n = d.nodes.center, e = G.spawnOni(n[0] + 160, n[1], 20, d.lv + 3, d.boss);
        e.boss = true; e.re = re; e.ratio *= 1.25; e.hp = e.hpMax = Math.round(e.hpMax * 12); e.atk = Math.round(e.atk * 1.6); if (G.BAL && G.BAL.applyBoss) G.BAL.applyBoss(e, 'ch', { keepAtk: 1 });   /* r3.665.0 頭目契約 */
        G.UI.banner(re ? '頭目復活' : d.dungeon ? '副本頭目' : '章節頭目', re ? '再次擊敗可得精品以上裝備' : d.dungeon ? '擊敗牠完成副本' : '擊敗牠才能前進'); }, 900); }
  };
  const kill0 = G.RPG.onKill;
  G.RPG.onKill = function (e) { kill0(e); const d = G.SC.def;
    if (e.boss && d && d.boss) { (S().bossT = S().bossT || {})[G.SC.id] = Date.now(); G.SAVE.markDirty(); }
    if (e.boss && e.re && d && d.boss) { let it = null; for (let k = 0; k < 80; k++) { it = G.RPG.roll(e.lv, d.region || 'wind'); if (it.q >= 2) break; } if (it.q < 2) it.q = 2;
      G.LOOT.push({ x: e.x, y: e.y, t: 0, kind: 'item', it }); G.UI.banner('頭目討伐', '1 小時後復活'); }
    if (e.boss && d && d.boss && !F()['boss_' + G.SC.id]) { F()['boss_' + G.SC.id] = 1; delete G.SC.lock.east; G.SAVE.markDirty();
      if (d._end) { G.SC.lock.east = d._end; G.UI.banner((d.dungeon ? d.name : WD.CH[d.ch]) + '　制霸', d.dungeon ? '副本頭目已擊敗' : '終章頭目已擊敗'); } else if (d.dungeon) G.UI.banner(d.name + '　突破', '東側的路打開了'); else if (!(G.POSTB && G.POSTB.has(G.SC.id))) G.UI.banner((e.name || '頭目') + '　討伐', ''); } };   // r3.39.0：章節頭目有戰後對話的，橫幅等對話後才出
})();
