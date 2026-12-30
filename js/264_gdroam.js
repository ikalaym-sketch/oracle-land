/* ==========================================================================
 * 檔案    : js/264_gdroam.js
 * 版本    : r3.867.0  (2026-12-30)　人物站位、名牌與對話修正；21 位居民換新圖（頭身比例修正，阿紺、平八的娘、阿鈴、阿春、權太、小太郎、小六改用自己的圖，小六加半身像）；神木大小；外傳隊友台詞；測試頁新增立體模型感開關（預設關）
 * 舊版    : r3.489.0  (2026-12-01)　北歐港口船長、與力改成常駐（不再消失）
 * 舊版    : r3.482.0  (2026-12-01)　外傳：安全區標示、對話人物不再跑來跑去、女神大小、多餘台詞
 * 舊版    : r3.446.0  (2026-12-05)　北歐怪配置照 GAIDEN_MOBS_v1：花原＝狼皮、女巫、墮落女武神；丘陵＝亡屍、狼皮、霜巨人、黑暗精靈、霧狼、符文石守衛、英靈；
 *                                      湖中孤島＝霜巨人、霧狼；暴風海＝海蛇幼體；冥界＝亡屍、火巨人兵、亡魂；裂空之丘＝英靈、火巨人兵（原本墮落女武神、符文石守衛沒出現）
 * 舊版    : r3.443.0  (2026-12-05)　港口有怪時常駐居民躲起來
 * 舊版    : r3.442.0  (2026-12-05)　船長站碼頭、與力站番所前（照企劃）
 * 舊版    : r3.438.0  (2026-12-05)　與力不再搬到字牌上（字牌收進對話，見 267）
 * 舊版    : r3.433.0  (2026-12-05)　與力站到「港口的近況」點上、名字不重複
 * 舊版    : r3.431.0  (2026-12-05)　港口船長只留一個（常駐船長兼「回兩岸城」）；劇情船長出現時常駐的收起
 * 舊版    : r3.428.0  (2026-12-05)　北歐港口 G06 常駐居民
 * 舊版    : r3.427.0  (2026-12-01)　世界樹丘陵三扇門改用北歐頭目物件圖（世界樹根拱／耶夢加得蛇身拱／冥界之門）、東側未開放處畫糾纏樹根；合戰中三扇門與傳點一起拿掉
 * 舊版    : r3.426.0  (2026-12-05)　新增：外傳野外地圖常駐出怪；世界樹丘陵合戰期間收起三扇門
 * 說明    : ・北歐（G01～G05、G07～G09、G12～G16）、對馬・壹岐（T01～T06）、古堡王座廳（E06）：
 *             這張圖沒有任務步驟、沒有頭目戰、沒有合戰時，進圖約 1 秒後開始出怪（地圖等級照該圖）。
 *             港口、神殿、奧丁大廳、水晶殿維持安全區。吸血鬼 E03～E05、希臘 O01～O03 原本就有（245、252），不重複。
 *           ・對馬・壹岐原本要 ts_end 之後才出怪 → 改成隨時（沒有劇情在這張圖時）。
 *           ・G12 世界樹丘陵：三扇門放上北歐頭目的物件圖（芬里爾＝世界樹根拱、耶夢加得＝蛇身拱、赫爾＝冥界之門；東側未開＝糾纏樹根）；
 *             英靈合戰進行中，三扇門的傳點和門一起拿掉，打完再出現。
 *           ・北歐港口 G06：常駐居民（船長、與力、守衛定點；居民、運工、老漁夫、貓狗走動）。
 * 依賴    : 02_scene（autoSpawn、lock）、225_gaiden（北歐怪物）、239_ts_oni、245_vp_base、235_rg_war（G.RGWAR）、53_quest、26_boss
 * ========================================================================== */
'use strict';
(function () {
  const SC = G.SC, F = () => G.SAVE.data.flags;
  const V = ['gd_draugr', 'gd_lost_soul'], BR = ['gd_draugr', 'gd_ulfhednar'], FR = ['gd_dark_elf', 'gd_volva', 'gd_ulfhednar'], PL = ['gd_draugr', 'gd_ulfhednar', 'gd_einherjar_axe'],
    CO = ['gd_sea_wyrmling', 'gd_draugr'], SH = ['gd_einherjar_sword', 'gd_draugr', 'gd_ulfhednar'], LY = ['gd_draugr', 'gd_ulfhednar', 'gd_dark_elf', 'gd_einherjar_sword'];
  const MD = ['gd_ulfhednar', 'gd_volva', 'gd_valkyrie'], HL = ['gd_draugr', 'gd_ulfhednar', 'gd_frost_giant', 'gd_dark_elf', 'gd_mistwolf', 'gd_rune_golem', 'gd_einherjar_sword', 'gd_einherjar_twin'],
    LK = ['gd_frost_giant', 'gd_mistwolf'], SEA = ['gd_sea_wyrmling'], HEL = ['gd_draugr', 'gd_fire_giant', 'gd_lost_soul'], TOP = ['gd_einherjar_sword', 'gd_einherjar_great', 'gd_einherjar_axe', 'gd_fire_giant'];
  const FOES = { G01: V, G02: BR, G03: PL, G04: FR, G05: PL, G07: CO, G08: SH, G09: MD, G12: HL, G13: TOP, G14: LK, G15: SEA, G16: HEL,
    T01: ['ts_yuan_spear', 'ts_yuan_bow', 'ts_yuan_bomb', 'skel'], T02: ['qiongqi', 'taowu', 'ts_yuan_spear', 'ts_yuan_bow'], T03: ['hundun', 'xingtian', 'ts_yuan_spear', 'ts_yuan_bomb'],
    T04: ['hone_onna', 'fuhai', 'ts_yuan_spear', 'ts_yuan_bow'], T05: ['skel', 'gashadokuro', 'hanba', 'skelred'], T06: ['gaki', 'onryo', 'taotie', 'gaki'],
    E06: ['vp_knight', 'vp_gargoyle', 'vp_bats'] };
  G.ROAMIDS = new Set(Object.keys(FOES).concat(['E03', 'E04', 'E05', 'O01', 'O02', 'O03']));   /* r3.482.0：會出怪的外傳野外（行旅繪圖不再標安全區） */
  const war = () => { const W = G.RGWAR && G.RGWAR.W && G.RGWAR.W(); return !!(W && !W.done); };
  const busy = id => { const Q = G.QST; if (Q && Q.L.some(q => { const s = Q.cur(q.id); return s && s.map === id && s.t !== 'fn'; })) return true;
    if (Q && Q.hold) return true; if (G.BOSS && G.BOSS.enc && !G.BOSS.enc.done) return true; if (id === 'G12' && war()) return true; if (G.KASSEN && typeof G.KASSEN.on === 'function' && G.KASSEN.on()) return true; return false; };
  const en0 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en0.apply(this, arguments); const L = FOES[id]; if (!L) return r;
    try { G.ASSET.enemies(L); } catch (e) {}
    G.STORY.later(70, () => { if (SC.id !== id) return; const t0 = G.t; const wait = () => { if (SC.id !== id) return; if (!L.every(k => G.enemyUnit(k)) && G.t - t0 < 600) return G.STORY.later(20, wait);
        if (busy(id)) return; const d = SC.def; if (d.foes && d.foes.length && !d.safe) return;   /* 別的模組已經接手 */
        d.foes = L.slice(); d.safe = false; d.spawn = [3, 5]; if (!G.E.some(e => e.st !== 'dead')) SC.autoSpawn(); };
      wait(); });
    return r; };
  /* 世界樹丘陵：三扇門＋東側樹根用北歐頭目的物件圖（pr_gd_gates：赫爾之門、耶夢加得拱身、世界樹根拱、糾纏樹根）
   * 合戰進行中：三扇門的傳點與門一起拿掉（不畫、不觸發），打完放回 */
  const GATES = ['p14', 'p15', 'p16'], ART = { p14: ['gate_root', 0.9], p15: ['gate_jorm', 1.1], p16: ['gate_hel', 1.6] };
  let gu = null; const gunit = () => gu || (gu = G.ANIM.get('pr_gd_gates')) || (G.ANIM.load('pr_gd_gates').catch(() => {}), null);
  setInterval(() => { try { const d = G.D.scenes.G12; if (!d) return; const on = war();
      if (on && !d._gp) { d._gp = d.portals; d.portals = d.portals.filter(p => !GATES.includes(p.id)); }
      else if (!on && d._gp) { d.portals = d._gp; d._gp = null; } } catch (e) {} }, 300);
  (function hx(n) { if (!SC.drawExits || !G.ANIM) { if ((n || 0) < 300) setTimeout(() => hx((n || 0) + 1), 50); return; }
    const dx0 = SC.drawExits; SC.drawExits = function () { try { if (this.id === 'G12') { const u = gunit(); if (u) for (const p of this.def.portals) { const a = ART[p.id] || (p.id === 'p13' && this.lock.p13 ? ['gate_knot', 1.0] : null); if (!a) continue;
          const pos = p.arrow || [(p.rect[0] + p.rect[2]) / 2, p.rect[3]], f = u.act[a[0]].f[0], s = this.depth(pos[1]); G.ANIM.draw(u, f, pos[0], pos[1] + 4 * s, G.HERO_H * a[1] * s / f[3], false, 1); } } } catch (e) {}
      return dx0.apply(this, arguments); }; })();
  /* 北歐港口 G06：常駐居民（船長、與力站定點；居民、運工、守衛、貓狗走動）——原本只有任務步驟時才有人 */
  const PORT = [['n_gd_captain', 260, 670, '船長', 1], ['n_gd_magistrate', 930, 560, '與力', 1], ['n_t_human_guard', 780, 600, '守衛', 1],
    ['n_t_human_townswoman', 980, 690, '居民'], ['n_t_human_townswoman', 1240, 700, '居民'], ['n_t_human_carrier', 520, 710, '運工'], ['n_t_human_carrier', 1420, 690, '運工'],
    ['n_old_man', 1120, 640, '老漁夫'], ['n_a_cat', 860, 720, '貓'], ['n_a_dog', 400, 720, '犬']];
  let portNPC = [];
  const en1 = G.STORY.onEnter.bind(G.STORY); G.STORY.onEnter = function (id) { const r = en1.apply(this, arguments); portNPC = [];
    if (id === 'G06' && G.AMB && G.AMB.add) G.STORY.later(30, () => { if (SC.id !== 'G06') return;
      for (const [u, x, y, name, hold] of PORT) { if (hold && G.NPC.some(n => n && n.x > -999 && (n.name === name || n.u === u))) continue; const q = (SC.snap && SC.snap(x, y, 'walk', 160)) || [x, y];
        if (u === 'n_gd_captain' || u === 'n_gd_magistrate') continue;   /* r3.489.0：船長、與力改由 270 自己畫的常駐 */
        const o = Object.assign({ name }, hold ? { hold: true, pace: 1, px: q[0], py: q[1] } : { R: 140 });
        G.AMB.add(u, q[0], q[1], o).then(n => { if (n) portNPC.push(n); }).catch(() => {}); } });
    return r; };
  /* r3.431.0：船長只留一個——常駐船長站在「回兩岸城」點上，跟他說話就能回去（拿掉另外那個只有字的點）；劇情要用船長時，常駐的先收起來 */
  function capTalk() { G.DLG.start([{ who: '船長', text: '要回兩岸城嗎？船隨時可以開。' }, { choice: [{ label: '回兩岸城', then: [{ do: () => { SC.trans = { t: 0, to: 'hub_city', at: null }; } }] }, { label: '留下', then: [] }] }]); }
  let capPend = 0;
  setInterval(() => { try { if (SC.id !== 'G06' || SC.trans) return; const isCap = n => n && n.x > -999 && (n.u === 'n_gd_captain' || n.name === '船長');
      const me = portNPC.find(n => n.pcap && G.NPC.includes(n)), other = G.NPC.some(n => n !== me && isCap(n));
      if (me && other) { G.AMB.remove(me); portNPC = portNPC.filter(n => n !== me); }
      else if (false && !me && !other && !capPend && G.AMB && G.AMB.add) {   /* r3.489.0：停用（改 270 常駐） */ capPend = 1; const q = (SC.snap && SC.snap(1250, 620, 'walk', 160)) || [1250, 620];   /* 劇情船長走了 → 常駐船長回來 */
        G.AMB.add('n_gd_captain', q[0], q[1], { name: '船長', hold: true, pace: 1, px: q[0], py: q[1], onTalk: capTalk, fer: 1, ferTalk: capTalk, pcap: 1 }).then(n => { capPend = 0; if (n && SC.id === 'G06') portNPC.push(n); else if (n) G.AMB.remove(n); }).catch(() => { capPend = 0; }); }
      const HB = G.HUB, bm = HB && HB.marks && HB.marks.find(m => m.id === 'gdback');
      const pm = HB && HB.marks && HB.marks.find(m => m.id === 'gdport'), mg = portNPC.find(n => n.u === 'n_gd_magistrate' && G.NPC.includes(n));   /* r3.433.0：與力站在「港口的近況」點上，名字只顯示一次 */
      /* r3.438.0：與力＋港口的近況改由 267 收進對話 */ if (bm && (me || other) && bm.x > -999) { bm.x0 = bm.x; bm.x = -9999; } else if (bm && !me && !other && bm.x0) { bm.x = bm.x0; bm.x0 = 0; } }   /* 點留著（移到畫面外），225 才不會一直補回來 */ catch (e) {} }, 400);
  /* r3.443.0：港口有怪（諸神黃昏預兆・守港口等）時，常駐居民先躲起來，打完再出來 */
  setInterval(() => { try { if (SC.id !== 'G06') return; const atk = G.E.some(e => e && e.st !== 'dead' && e.hp > 0 && !e.ally);
      for (const n of portNPC) { if (atk && n.x > -9000) { n._hx = n.x; n.x = -99999; } else if (!atk && n._hx !== undefined && n.x < -9000) { n.x = n._hx; n._hx = undefined; } } } catch (e) {} }, 400);
  G.GDROAM = { FOES, busy };
})();
